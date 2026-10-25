// Hueloop for After Effects: the panel's own page. The panel shows the Hueloop page itself
// (hueloop.app/ae), which draws the backgrounds and signs people in; this page does what only the
// panel can: it tells that page which comp is open, saves the loops it renders next to the project
// (in "Hueloop Backgrounds"), and has After Effects import them (host/hueloop.jsx). It answers only
// the Hueloop page, writes only into the folders it handed out, and opens links in the browser.

(function () {
  'use strict';

  // For testing against a local server (npx wrangler pages dev), set this to 'http://localhost:8788'.
  var SITE = 'https://hueloop.app';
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
      // JSON is also a valid ExtendScript literal, once these two line breaks are escaped.
      var call = fn + '(' + (arg === undefined ? '' : JSON.stringify(arg).replace(/\u2028/g, '\\u2028').replace(/\u2029/g, '\\u2029')) + ')';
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

  load();
}());
