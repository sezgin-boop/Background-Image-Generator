// Hueloop for After Effects: the code of the panel's own page. The installed panel is only its
// index.html, which loads this file from hueloop.app each time it opens; this file loads the After
// Effects script (hueloop.jsx, beside it) into After Effects, so a deploy of the site updates the
// whole panel. The panel shows the Hueloop page itself (hueloop.app/ae), which draws the
// backgrounds and signs people in; this code does what only the panel can: it tells that page
// which comp is open, saves the loops it renders next to the project (in "Hueloop Backgrounds"),
// and has After Effects import them. It answers only the Hueloop page, writes only into the
// folders it handed out, and opens links in the browser.
//
// It also carries out what Claude asks through the Hueloop connector for the Claude desktop app
// (integrations/claude), which listens on this computer only: it finds the comp and the layer
// Claude means, and has the page make and put in the background.
//
// The same panel opens in Premiere Pro: there it loads hueloop-ppro.jsx instead, which does the same
// with sequences (the page says sequence, track and Add to sequence), and it connects to Claude too,
// as "premiere-pro" (the connector keeps one panel per app).

(function () {
  'use strict';

  // The site the installed page names (index.html), and its version of the panel's page.
  var SITE = window.HUELOOP_SITE || 'https://hueloop.app';
  var SHELL = window.HUELOOP_SHELL || 0;
  var VERSION = '2.3.0';
  // The Hueloop connector (integrations/claude/server/index.js), when the Claude app runs it.
  var CONNECTOR = window.HUELOOP_CONNECTOR || 'ws://127.0.0.1:47613/hueloop';
  var TOKEN_KEY = 'hueloop:session';
  var NAME = /^[A-Za-z0-9_][A-Za-z0-9_.-]{0,119}$/;

  var cep = window.__adobe_cep__;
  // Which app the panel is in: After Effects (AEFT) or Premiere Pro (PPRO).
  var PPRO = false;
  try {
    PPRO = !!cep && JSON.parse(cep.getHostEnvironment()).appName === 'PPRO';
  } catch (e) { /* After Effects */ }
  var APP_NAME = PPRO ? 'Premiere Pro' : 'After Effects';
  var COMP = PPRO ? 'sequence' : 'comp';
  var frame = document.getElementById('app');
  var offline = document.getElementById('offline');
  var folders = {}; // the folders handed to the page: it may write only into these
  var ready = false;
  var lastComp = '';
  // When the person last worked in this app: the playhead moved, something was selected or marked,
  // the app came to the front, or the panel was used. With the panel open in both apps, Claude and
  // the connector use the one worked in last (status says so; the connector is told as it changes).
  var lastActive = 0;
  var lastActiveSent = 0;
  function touched() {
    lastActive = Date.now();
    if (ws && ws.readyState === 1 && lastActive - lastActiveSent > 2000) {
      lastActiveSent = lastActive;
      try { ws.send(JSON.stringify({ type: 'active', at: lastActive })); } catch (e) { /* sent next time */ }
    }
  }
  window.addEventListener('focus', touched);
  document.addEventListener('pointerdown', touched, true);
  if (cep && cep.addEventListener) {
    try { cep.addEventListener('com.adobe.csxs.events.ApplicationActivate', touched); } catch (e) { /* older host */ }
  }
  var timer = 0;

  function load() {
    ready = false;
    offline.hidden = true;
    frame.src = SITE + '/ae?host=ae' + (PPRO ? '&app=ppro' : '');
    clearTimeout(timer);
    timer = setTimeout(function () {
      if (!ready) offline.hidden = false;
    }, 20000);
  }
  if (!SHELL) document.getElementById('retry').addEventListener('click', load);

  // The app's script, from beside this file: loaded into the app before anything asks it.
  var hostReady = fetch(SITE + '/integrations/after-effects/live/' + (PPRO ? 'hueloop-ppro.jsx' : 'hueloop.jsx') + '?t=' + Date.now(), { cache: 'no-store' })
    .then(function (r) {
      if (!r.ok) throw new Error('The Hueloop script couldn’t be loaded (' + r.status + ').');
      return r.text();
    })
    .then(function (code) {
      return new Promise(function (resolve, reject) {
        if (!cep) return resolve();
        cep.evalScript(code + '\n"hueloop-ready";', function (res) {
          if (res === 'hueloop-ready') resolve();
          else reject(new Error(APP_NAME + ' couldn’t load the Hueloop script (' + String(res).slice(0, 120) + ').'));
        });
      });
    });
  hostReady.catch(function (e) {
    console.error(e);
    offline.hidden = false;
  });

  function post(msg) {
    msg.hueloop = 1;
    frame.contentWindow.postMessage(msg, SITE);
  }

  // After Effects on a Mac draws its panels off screen, and that way its browser doesn't pass the
  // mouse wheel on to a page from another site inside the panel (clicks do get through): the wheel
  // reaches this page instead. So it is handed to the Hueloop page, which scrolls what's under the
  // pointer. Where the wheel does reach the Hueloop page, this page never sees it.
  window.addEventListener('wheel', function (e) {
    if (!frame.contentWindow) return;
    var r = frame.getBoundingClientRect();
    var k = e.deltaMode === 1 ? 16 : e.deltaMode === 2 ? r.height : 1;
    post({ type: 'wheel', x: e.clientX - r.left, y: e.clientY - r.top, dx: e.deltaX * k, dy: e.deltaY * k });
    e.preventDefault();
  }, { passive: false });

  /** Run a function of hueloop.jsx; it answers with JSON ({ error } when it couldn't). */
  function host(fn, arg) {
    return hostReady.then(function () {
      return hostCall(fn, arg);
    });
  }
  function hostCall(fn, arg) {
    return new Promise(function (resolve, reject) {
      if (!cep) return reject(new Error('This only works inside ' + APP_NAME + '.'));
      // JSON is also a valid ExtendScript literal; everything outside ASCII goes as \u escapes.
      var call = fn + '(' + (arg === undefined ? '' : JSON.stringify(arg).replace(/[\u007f-\uffff]/g, function (c) {
        return '\\u' + ('000' + c.charCodeAt(0).toString(16)).slice(-4);
      })) + ')';
      cep.evalScript(call, function (res) {
        var out;
        try {
          out = JSON.parse(res);
        } catch (e) {
          return reject(new Error(APP_NAME + ' could not do that (' + String(res).slice(0, 120) + ').'));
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
      // Working here: the open comp (sequence), its selection, marks or playhead changed.
      if (lastComp && comp) touched();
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
        post({ type: 'hello', token: token, comp: comp, shell: SHELL, panel: VERSION, app: PPRO ? 'ppro' : 'ae' });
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
    span: function (m) {
      // Premiere Pro: how long the loop has to play where it's going.
      if (!PPRO) return { seconds: 0 };
      return host('hlSpan', {
        compId: String(m.compId || '').slice(0, 80), replace: !!m.replace,
        replaceItem: String(m.replaceItem || '').slice(0, 80), track: Math.max(-1, Math.min(99, Math.floor(Number(m.track)))) || 0,
      });
    },
    swap: function (m) {
      return host('hlSwap', {
        itemId: PPRO ? String(m.itemId || '').slice(0, 80) : Math.floor(Number(m.itemId) || 0), file: inside(m.folder, m.file), sequence: !!m.sequence,
        fps: Number(m.fps) || 30, loopSecs: Number(m.loopSecs) || 12,
        still: m.still ? inside(m.folder, m.still) : '', name: String(m.name || 'Hueloop').slice(0, 80), share: String(m.share || '').slice(0, 20000),
        width: Math.floor(Number(m.width) || 0), height: Math.floor(Number(m.height) || 0),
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
        image: !!m.image,
        fps: num(m.fps, 1, 120),
        loopSecs: Number(m.loopSecs) || 0,
        layerIndex: Math.floor(Number(m.layerIndex) || 0),
        name: String(m.name || 'Hueloop').slice(0, 80),
        share: String(m.share || '').slice(0, 20000),
        replace: !!m.replace,
        // Premiere Pro: sequences have text ids, and the loop goes on a video track (-1: a new one).
        compId: PPRO ? String(m.compId || '').slice(0, 80) : Math.floor(Number(m.compId) || 0),
        track: Math.max(-1, Math.min(99, Math.floor(Number(m.track)))) || 0,
        width: Math.floor(Number(m.width) || 0),
        height: Math.floor(Number(m.height) || 0),
        replaceItem: PPRO ? String(m.replaceItem || '').slice(0, 80) : '',
        // After Effects: the layer it goes right above (the one selected), else the bottom.
        above: PPRO ? 0 : Math.max(0, Math.min(9999, Math.floor(Number(m.above) || 0))),
        range: m.range && !nc ? { from: num(m.range.from, 0, 86400), until: num(m.range.until, 0, 86400) } : null,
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

  // ---- What Claude can do: the tools the connector shows Claude, sent to it when the panel connects
  // (so new tools come with the site). Each is carried out by `ops` below; `wait`: seconds it may take.
  var DESIGN = {
    preset: { type: 'string', description: 'A Hueloop background by id or name (from hueloop_find_backgrounds), e.g. "phantom-arc" or "Aurora Veil".' },
    describe: { type: 'string', description: 'A new background described in words ("calm teal ocean at dusk, soft light"): Hueloop’s AI starts from the closest preset and reshapes it. Uses one AI design of the person’s daily allowance.' },
    change: { type: 'string', description: 'A change in words to the background ("darker, warmer, slower, less grain"), done by Hueloop’s AI. Uses one AI design of the daily allowance. Prefer colors/settings/loop_seconds when they say it exactly.' },
    colors: {
      description: 'New colors: a list of 2 to 8 hex colors (e.g. brand colors ["#0b1d3a", "#1e6091", "#f2a65a"]), or the name of a Hueloop color look (hueloop_background_options lists them).',
      anyOf: [{ type: 'array', items: { type: 'string' }, minItems: 2, maxItems: 8 }, { type: 'string' }],
    },
    loop_seconds: { type: 'number', minimum: 2, maximum: 60, description: 'Loop length in seconds: longer is slower, calmer motion.' },
    settings: { type: 'object', additionalProperties: { type: ['number', 'string'] }, description: 'The background’s own settings by name, as hueloop_background_options lists them, e.g. {"Grain": 0.1, "Softness": 2}. Colors as hex.' },
    name: { type: 'string', description: 'A name for the background (the layer is called "Hueloop · <name>").' },
  };

  var TOOLS = [
    {
      name: 'hueloop_status',
      description: 'Check that the Hueloop panel is open (in After Effects, Premiere Pro or both), and see the project, the open comp or sequence, the design in the panel, the person’s plan and what’s left today. Call this first. With the panel open in both apps it answers for each: the person is working in the one with the smallest lastWorkedInSecondsAgo (and an open comp or sequence); use that app in the calls that follow unless they name the other. Never assume After Effects.',
      inputSchema: { type: 'object', properties: {} },
      op: 'status', wait: 20,
    },
    {
      name: 'hueloop_list_comps',
      description: 'List the comps of the After Effects project, or the sequences of the Premiere Pro project (name, size, frame rate, length, whether it’s the open one, and in Premiere Pro its video tracks), and the Hueloop backgrounds already in each.',
      inputSchema: { type: 'object', properties: {} },
      op: 'list_comps', wait: 20,
    },
    {
      name: 'hueloop_find_backgrounds',
      description: 'Search Hueloop’s 500+ animated backgrounds by words (colors, moods, styles: "blue glass", "warm sunset", "minimal dark", "aurora"). Returns preset ids, names, tags, whether they need Pro, and their colors.',
      inputSchema: { type: 'object', properties: { query: { type: 'string' }, limit: { type: 'integer', minimum: 1, maximum: 40, default: 12 } }, required: ['query'] },
      op: 'find', wait: 20,
    },
    {
      name: 'hueloop_background_options',
      description: 'The settings a background can change (names, ranges and values now), its colors, and the names of Hueloop’s color looks. For the background open in the panel, or a preset.',
      inputSchema: { type: 'object', properties: { preset: { type: 'string', description: 'A preset id or name; leave out for the background open in the panel.' } } },
      op: 'options', wait: 20,
    },
    {
      name: 'hueloop_add_background',
      description: 'Put a Hueloop background into an After Effects comp as its bottom layer, or a Premiere Pro sequence on a video track (one clip for the whole sequence, or for a stretch of it: its In and Out marks, or from and to a time): rendered at its size and frame rate as a seamless loop, saved next to the project. Start from a preset, words (describe), or the background open in the panel, then optionally change, recolor, retime and set settings. Large ones get a quick version at once that is swapped for full quality when ready. Returns where it went, and a brief with the colors and which text color reads on it, to design what goes on top.',
      inputSchema: {
        type: 'object',
        properties: {
          comp: { type: 'string', description: 'The comp or sequence by name (or id); leave out for the one open in the app.' },
          track: { type: 'integer', minimum: 1, description: 'Premiere Pro only: the video track (1 = V1); it must be empty where the background goes. Leave out to put it on top: the first empty track above every track with clips there (or a new track).' },
          in_out: { type: 'boolean', description: 'Just between the sequence\u2019s In and Out marks (Premiere Pro), or the comp\u2019s work area (After Effects); list_comps shows them as inOut.' },
          from_seconds: { type: 'number', minimum: 0, description: 'Where on the timeline it starts, in seconds (default 0).' },
          to_seconds: { type: 'number', description: 'Where it ends, in seconds (default: the end of the sequence or comp).' },
          new_comp: {
            type: 'object', description: 'Make a new comp or sequence instead.',
            properties: { name: { type: 'string' }, width: { type: 'integer', default: 1920 }, height: { type: 'integer', default: 1080 }, fps: { type: 'number', default: 30 }, duration: { type: 'number', description: 'Seconds; default: at least 10 s, whole loops.' } },
          },
        },
      },
      op: 'add', wait: 900,
    },
    {
      name: 'hueloop_change_background',
      description: 'Change a Hueloop background that is already in a comp or sequence. After Effects: its footage is replaced and the layer keeps its place, size, timing and effects. Premiere Pro: its copies on that track are replaced over the same stretch. Pick it by name; otherwise the selected one, or the only one. Change it in words, with colors, loop_seconds or settings, or swap in another preset.',
      inputSchema: {
        type: 'object',
        properties: {
          comp: { type: 'string', description: 'The comp or sequence by name (or id); leave out for the open one.' },
          layer: { type: 'string', description: 'The Hueloop background by name or number, as hueloop_list_comps lists them.' },
        },
      },
      op: 'change', wait: 900,
    },
  ];
  // Adding and changing take the same description of a design.
  TOOLS.forEach(function (t) {
    if (t.op === 'add' || t.op === 'change') Object.assign(t.inputSchema.properties, DESIGN);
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
      if (!hit) throw new Error('There’s no ' + COMP + ' called “' + want + '”. The ' + COMP + 's: ' + comps.map(function (c) { return c.name; }).join(', ') + '.');
      return hit;
    }
    var active = comps.filter(function (c) { return c.active; })[0];
    if (!active) throw new Error('No ' + COMP + ' is open in ' + APP_NAME + '. If the person is working in ' + (PPRO ? 'After Effects' : 'Premiere Pro') + ', call again with app: "' + (PPRO ? 'after-effects' : 'premiere-pro') + '" (hueloop_status shows which app they worked in last). Otherwise name a ' + COMP + ' (' + comps.map(function (c) { return c.name; }).join(', ') + ') or ask for a new one.');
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

  /** Premiere Pro: the video track Claude named (1 = V1), which must be empty; else the first empty one above the clips there, else a new one (-1). */
  function trackFor(seq, want, range) {
    var tracks = seq.tracks || [];
    // Free: no clips in the stretch it goes in (or, for the whole sequence, none at all).
    var busy = function (t) {
      if (!range || !t.spans) return t.clips > 0;
      return t.spans.some(function (x) { return x[0] < range.until - 0.001 && x[1] > range.from + 0.001; });
    };
    if (want) {
      var t = tracks[Math.floor(want) - 1];
      if (!t) throw new Error('“' + seq.name + '” has no V' + Math.floor(want) + '. Its video tracks: ' + tracks.map(function (x) { return x.name; }).join(', ') + '.');
      if (busy(t)) throw new Error(t.name + ' in “' + seq.name + '” has clips' + (range ? ' in that stretch' : '') + ': a background never goes over them. Pick an empty track or leave track out.');
      return t.index;
    }
    // On top: the first free track above every track with clips there (clips on V2 and V1 free: V3,
    // not V1, where the clips would hide it), else a new track.
    var top = -1;
    tracks.forEach(function (x) { if (busy(x)) top = Math.max(top, x.index); });
    var empty = tracks.filter(function (x) { return x.index > top && !busy(x); })[0];
    return empty ? empty.index : -1;
  }

  /** The stretch of the sequence (comp) Claude asked for, { from, until } in seconds, or null for all of it. */
  function rangeFor(seq, a) {
    if (a.in_out) {
      if (!seq.inOut) throw new Error(PPRO ? '“' + seq.name + '” has no In and Out marks. Ask the person to mark them (I and O on the timeline), or give from_seconds and to_seconds.' : '“' + seq.name + '” has no work area set (it covers the whole comp). Ask the person to set it (B and N), or give from_seconds and to_seconds.');
      return { from: seq.inOut.start, until: seq.inOut.end };
    }
    if (a.from_seconds == null && a.to_seconds == null) return null;
    var from = Math.max(0, Number(a.from_seconds) || 0);
    var until = a.to_seconds != null ? Number(a.to_seconds) : Math.max(seq.duration || 0, from + 10);
    if (!(until > from)) throw new Error('to_seconds has to come after from_seconds.');
    return { from: from, until: until };
  }

  /** What Claude asked to change, in the page's words. */
  function designArgs(a) {
    return { preset: a.preset, describe: a.describe, change: a.change, colors: a.colors, loopSeconds: a.loop_seconds, settings: a.settings, name: a.name };
  }

  var ops = {
    status: function () {
      return Promise.all([listComps(), toPage('status', {})]).then(function (r) {
        var active = (r[0].comps || []).filter(function (c) { return c.active; })[0];
        return Object.assign({
          app: APP_NAME, panel: 'open', panelVersion: VERSION, project: r[0].project || '(not saved yet)', activeComp: active ? active.name : null, comps: (r[0].comps || []).length,
          // Seconds since the person last worked in this app (null: not since the panel opened).
          lastWorkedInSecondsAgo: lastActive ? Math.round((Date.now() - lastActive) / 1000) : null,
        }, r[1]);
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
        var range = rangeFor(c, a);
        return toPage('add', Object.assign(designArgs(a), { comp: { id: c.id, width: c.width, height: c.height, fps: c.fps }, track: PPRO ? trackFor(c, a.track, range) : 0, range: range }), 900000);
      });
    },
    change: function (a) {
      return listComps().then(function (list) {
        var c = findComp(list, a.comp);
        var l = findLayer(c, a.layer);
        return host('hlLayer', { compId: c.id, index: l.index }).then(function (got) {
          // Premiere Pro: that loop's copies on its track are replaced (layerIndex means nothing there).
          var where = PPRO ? { replaceItem: l.item, track: l.track } : { layerIndex: l.index };
          return toPage('add', Object.assign(designArgs(a), { share: got.share, comp: { id: c.id, width: c.width, height: c.height, fps: c.fps } }, where), 900000);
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
      sock.send(JSON.stringify({ type: 'hello', app: PPRO ? 'premiere-pro' : 'after-effects', version: VERSION, tools: TOOLS, active: lastActive }));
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
