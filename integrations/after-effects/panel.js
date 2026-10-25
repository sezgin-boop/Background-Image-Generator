// Hueloop for After Effects: the panel's own page. The panel shows the Hueloop page itself
// (hueloop.app/ae), which draws the backgrounds and signs people in; this page does what only the
// panel can: it tells that page which comp is open, saves the loops it renders next to the project
// (in "Hueloop Backgrounds"), and has After Effects import them (host/hueloop.jsx). It answers only
// the Hueloop page, writes only into the folders it handed out, and opens links in the browser.
//
// It also carries out what Claude asks through the Hueloop connector for the Claude desktop app
// (integrations/claude), which listens on this computer only: it finds the comp and the layer
// Claude means, and has the page make and put in the background.

(function () {
  'use strict';

  // For testing against a local server (npx wrangler pages dev), set this to 'http://localhost:8788'.
  var SITE = 'https://hueloop.app';
  var VERSION = '1.1.0';
  // The Hueloop connector (integrations/claude/server/index.js), when the Claude app runs it.
  var CONNECTOR = 'ws://127.0.0.1:47613/hueloop';
  var TOKEN_KEY = 'hueloop:session';
  var NAME = /^[A-Za-z0-9_][A-Za-z0-9_.-]{0,119}$/;

  var cep = window.__adobe_cep__;
  var frame = document.getElementById('app');
  var offline = document.getElementById('offline');
  var folders = {}; // the folders handed to the page: it may write only into these
  var ready = false;
  var lastComp = '';
  var timer = 0;

  function load() {
    ready = false;
    offline.hidden = true;
    frame.src = SITE + '/ae?host=ae';
    clearTimeout(timer);
    timer = setTimeout(function () {
      if (!ready) offline.hidden = false;
    }, 20000);
  }
  document.getElementById('retry').addEventListener('click', load);

  function post(msg) {
    msg.hueloop = 1;
    frame.contentWindow.postMessage(msg, SITE);
  }

  /** Run a function of host/hueloop.jsx; it answers with JSON ({ error } when it couldn't). */
  function host(fn, arg) {
    return new Promise(function (resolve, reject) {
      if (!cep) return reject(new Error('This only works inside After Effects.'));
      // JSON is also a valid ExtendScript literal; everything outside ASCII goes as \u escapes.
      var call = fn + '(' + (arg === undefined ? '' : JSON.stringify(arg).replace(/[\u007f-\uffff]/g, function (c) {
        return '\\u' + ('000' + c.charCodeAt(0).toString(16)).slice(-4);
      })) + ')';
      cep.evalScript(call, function (res) {
        var out;
        try {
          out = JSON.parse(res);
        } catch (e) {
          return reject(new Error('After Effects could not do that (' + String(res).slice(0, 120) + ').'));
        }
        if (out && out.error) reject(new Error(out.error));
        else resolve(out);
      });
    });
  }

  function sepOf(folder) {
    return folder.indexOf('\\') >= 0 ? '\\' : '/';
  }

  /** A file the page names inside a folder it was given: "name" or "sub/name", nothing else. */
  function inside(folder, rel) {
    if (!folders[folder]) throw new Error('That folder wasn’t made by Hueloop.');
    var parts = String(rel || '').split('/');
    if (!parts.length || parts.length > 2 || !parts.every(function (p) { return NAME.test(p); })) throw new Error('That file name isn’t allowed.');
    return folder + sepOf(folder) + parts.join(sepOf(folder));
  }

  function makeDir(path) {
    var r = window.cep.fs.makedir(path);
    // Already there is fine (checked by reading it).
    if (r.err && window.cep.fs.readdir(path).err) throw new Error('Couldn’t make the folder ' + path);
  }

  function toBase64(bytes) {
    return new Promise(function (resolve, reject) {
      var fr = new FileReader();
      fr.onload = function () {
        var s = String(fr.result);
        resolve(s.slice(s.indexOf(',') + 1));
      };
      fr.onerror = function () {
        reject(new Error('Couldn’t read the file to save it.'));
      };
      fr.readAsDataURL(new Blob([bytes]));
    });
  }

  function readComp() {
    return host('hlComp').then(function (o) {
      return o.comp || null;
    }, function () {
      return null;
    });
  }

  // The comp open in After Effects, sent to the page whenever it changes.
  function watch() {
    if (!ready || document.hidden) return;
    readComp().then(function (comp) {
      var key = JSON.stringify(comp);
      if (key === lastComp) return;
      lastComp = key;
      post({ type: 'comp', comp: comp });
    });
  }
  setInterval(watch, 1200);

  var handlers = {
    ready: function () {
      ready = true;
      clearTimeout(timer);
      offline.hidden = true;
      return readComp().then(function (comp) {
        lastComp = ''; // sent again a moment later, in case the page stopped waiting for this
        var token = '';
        try {
          token = localStorage.getItem(TOKEN_KEY) || '';
        } catch (e) { /* no storage */ }
        post({ type: 'hello', token: token, comp: comp });
      });
    },
    token: function (m) {
      try {
        if (typeof m.token === 'string' && m.token.length < 600 && m.token) localStorage.setItem(TOKEN_KEY, m.token);
        else localStorage.removeItem(TOKEN_KEY);
      } catch (e) { /* no storage */ }
    },
    comp: function () {
      return readComp().then(function (comp) {
        return { comp: comp };
      });
    },
    folder: function () {
      return host('hlFolder').then(function (o) {
        makeDir(o.path);
        folders[o.path] = true;
        return { folder: o.path, saved: o.saved };
      });
    },
    write: function (m) {
      if (!(m.bytes instanceof ArrayBuffer)) throw new Error('Nothing to save.');
      if (m.sub) makeDir(inside(m.folder, m.sub));
      var path = inside(m.folder, m.sub ? m.sub + '/' + m.name : m.name);
      return toBase64(m.bytes).then(function (b64) {
        var r = window.cep.fs.writeFile(path, b64, window.cep.encoding.Base64);
        if (r.err) throw new Error('Couldn’t save ' + path + ' (error ' + r.err + '). Is the disk full, or the folder read-only?');
        return {};
      });
    },
    exists: function (m) {
      return {
        exists: (m.names || []).slice(0, 10).map(function (n) {
          try {
            return window.cep.fs.stat(inside(m.folder, n)).err === 0;
          } catch (e) {
            return false;
          }
        }),
      };
    },
    remove: function (m) {
      // Only the quick versions the full-quality loop replaced.
      if (!/-draft\.mp4$/.test(String(m.name))) throw new Error('Only quick versions are removed.');
      window.cep.fs.deleteFile(inside(m.folder, m.name));
      return {};
    },
    swap: function (m) {
      return host('hlSwap', {
        itemId: Math.floor(Number(m.itemId) || 0), file: inside(m.folder, m.file), sequence: !!m.sequence,
        fps: Number(m.fps) || 30, loopSecs: Number(m.loopSecs) || 12,
        still: m.still ? inside(m.folder, m.still) : '', name: String(m.name || 'Hueloop').slice(0, 80), share: String(m.share || '').slice(0, 20000),
      });
    },
    'agent-result': function (m) {
      var w = agentWaiting[m.aid];
      if (!w) return;
      delete agentWaiting[m.aid];
      clearTimeout(w.timer);
      if (m.ok) w.resolve(m.result);
      else w.reject(new Error(m.error || 'Hueloop couldn’t do that.'));
    },
    import: function (m) {
      var num = function (x, lo, hi) {
        x = Number(x);
        if (!(x >= lo && x <= hi)) throw new Error('That size or frame rate isn’t possible.');
        return x;
      };
      var nc = m.newComp;
      return host('hlImport', {
        file: inside(m.folder, m.file),
        still: m.still ? inside(m.folder, m.still) : '',
        sequence: !!m.sequence,
        fps: num(m.fps, 1, 120),
        loopSecs: Number(m.loopSecs) || 0,
        layerIndex: Math.floor(Number(m.layerIndex) || 0),
        name: String(m.name || 'Hueloop').slice(0, 80),
        share: String(m.share || '').slice(0, 20000),
        replace: !!m.replace,
        compId: Math.floor(Number(m.compId) || 0),
        newComp: nc ? { name: String(nc.name || 'Hueloop').slice(0, 80), width: num(nc.width, 4, 30000), height: num(nc.height, 4, 30000), fps: num(nc.fps, 1, 120), duration: num(nc.duration, 0.1, 10800) } : null,
      });
    },
    copy: function (m) {
      var box = document.createElement('textarea');
      box.value = String(m.text || '');
      document.body.appendChild(box);
      box.select();
      var ok = document.execCommand('copy');
      box.remove();
      if (!ok) throw new Error('Couldn’t copy.');
      return {};
    },
    open: function (m) {
      var url = String(m.url || '');
      if (!/^https:\/\//.test(url)) throw new Error('Only web links open.');
      if (window.cep && window.cep.util) window.cep.util.openURLInDefaultBrowser(url);
      return {};
    },
  };

  window.addEventListener('message', function (e) {
    if (e.source !== frame.contentWindow || e.origin !== SITE) return;
    var m = e.data;
    if (!m || !m.hueloop || typeof m.type !== 'string' || !handlers.hasOwnProperty(m.type)) return;
    Promise.resolve().then(function () {
      return handlers[m.type](m);
    }).then(function (out) {
      if (m.id) post(Object.assign({ re: m.id, type: 'ok' }, out || {}));
    }, function (err) {
      if (m.id) post({ re: m.id, type: 'error', error: (err && err.message) || String(err) });
    });
  });

  // ---- Claude, through the Hueloop connector. It listens on this computer (only the panel's page, a
  // local file, may connect: it turns websites away), sends what Claude asks, and gets the answers.
  var agentWaiting = {};
  var agentSeq = 0;
  var ws = null;

  /** Ask the Hueloop page (it makes the designs and renders them). */
  function toPage(op, args, ms) {
    if (!ready) return Promise.reject(new Error('The Hueloop panel is still loading. Try again in a moment.'));
    return new Promise(function (resolve, reject) {
      var aid = 'a' + (++agentSeq);
      agentWaiting[aid] = {
        resolve: resolve, reject: reject,
        timer: setTimeout(function () {
          delete agentWaiting[aid];
          reject(new Error('The Hueloop panel didn’t answer in time. It may still be rendering: check the panel.'));
        }, ms || 60000),
      };
      post({ type: 'agent', aid: aid, op: op, args: args });
    });
  }

  function listComps() {
    return host('hlComps');
  }

  /** The comp Claude means: by name (or id), else the active one. */
  function findComp(list, want) {
    var comps = list.comps || [];
    if (want !== undefined && want !== null && want !== '') {
      var w = String(want).toLowerCase();
      var hit = comps.filter(function (c) { return String(c.id) === w || c.name.toLowerCase() === w; })[0]
        || comps.filter(function (c) { return c.name.toLowerCase().indexOf(w) >= 0; })[0];
      if (!hit) throw new Error('There’s no comp called “' + want + '”. The comps: ' + comps.map(function (c) { return c.name; }).join(', ') + '.');
      return hit;
    }
    var active = comps.filter(function (c) { return c.active; })[0];
    if (!active) throw new Error('No comp is open in After Effects. Name one (' + comps.map(function (c) { return c.name; }).join(', ') + ') or ask for a new comp.');
    return active;
  }

  /** The Hueloop layer Claude means in a comp: by name or number, else the selected one, else the only one. */
  function findLayer(comp, want) {
    var ls = comp.hueloopLayers || [];
    if (!ls.length) throw new Error('“' + comp.name + '” has no Hueloop background yet. Add one first.');
    if (want !== undefined && want !== null && want !== '') {
      var w = String(want).toLowerCase();
      var hit = ls.filter(function (l) { return String(l.index) === w || l.name.toLowerCase() === w; })[0]
        || ls.filter(function (l) { return l.name.toLowerCase().indexOf(w) >= 0; })[0];
      if (!hit) throw new Error('“' + comp.name + '” has no Hueloop layer called “' + want + '”. Its Hueloop layers: ' + ls.map(function (l) { return l.name; }).join(', ') + '.');
      return hit;
    }
    var sel = ls.filter(function (l) { return l.selected; });
    if (sel.length) return sel[0];
    if (ls.length === 1) return ls[0];
    throw new Error('“' + comp.name + '” has several Hueloop backgrounds: ' + ls.map(function (l) { return l.name; }).join(', ') + '. Say which one.');
  }

  /** What Claude asked to change, in the page's words. */
  function designArgs(a) {
    return { preset: a.preset, describe: a.describe, change: a.change, colors: a.colors, loopSeconds: a.loop_seconds, settings: a.settings, name: a.name };
  }

  var ops = {
    status: function () {
      return Promise.all([listComps(), toPage('status', {})]).then(function (r) {
        var active = (r[0].comps || []).filter(function (c) { return c.active; })[0];
        return Object.assign({ panel: 'open', panelVersion: VERSION, project: r[0].project || '(not saved yet)', activeComp: active ? active.name : null, comps: (r[0].comps || []).length }, r[1]);
      });
    },
    list_comps: function () {
      return listComps();
    },
    find: function (a) {
      return toPage('find', { query: a.query, limit: a.limit });
    },
    options: function (a) {
      return toPage('options', { preset: a.preset });
    },
    add: function (a) {
      if (a.new_comp) {
        var n = a.new_comp;
        return toPage('add', Object.assign(designArgs(a), { newComp: { name: n.name, width: Math.round(n.width) || 1920, height: Math.round(n.height) || 1080, fps: Number(n.fps) || 30, duration: Number(n.duration) || 0 } }), 900000);
      }
      return listComps().then(function (list) {
        var c = findComp(list, a.comp);
        return toPage('add', Object.assign(designArgs(a), { comp: { id: c.id, width: c.width, height: c.height, fps: c.fps } }), 900000);
      });
    },
    change: function (a) {
      return listComps().then(function (list) {
        var c = findComp(list, a.comp);
        var l = findLayer(c, a.layer);
        return host('hlLayer', { compId: c.id, index: l.index }).then(function (got) {
          return toPage('add', Object.assign(designArgs(a), { share: got.share, comp: { id: c.id, width: c.width, height: c.height, fps: c.fps }, layerIndex: l.index }), 900000);
        });
      });
    },
  };

  function connect() {
    if (ws || !ready || !window.WebSocket) return;
    try {
      ws = new WebSocket(CONNECTOR);
    } catch (e) {
      ws = null;
      return;
    }
    var sock = ws;
    sock.onopen = function () {
      sock.send(JSON.stringify({ type: 'hello', app: 'after-effects', version: VERSION }));
    };
    sock.onmessage = function (e) {
      var m;
      try {
        m = JSON.parse(e.data);
      } catch (err) {
        return;
      }
      if (!m || !m.id || typeof m.op !== 'string') return;
      var reply = function (ok, data) {
        if (sock.readyState === 1) sock.send(JSON.stringify(ok ? { re: m.id, ok: true, result: data } : { re: m.id, ok: false, error: data }));
      };
      if (!ops.hasOwnProperty(m.op)) return reply(false, 'Unknown request: ' + m.op);
      Promise.resolve().then(function () {
        return ops[m.op](m.args || {});
      }).then(function (r) {
        reply(true, r);
      }, function (err) {
        reply(false, (err && err.message) || String(err));
      });
    };
    sock.onclose = function () {
      if (ws === sock) ws = null;
    };
  }
  setInterval(connect, 4000);

  load();
}());
