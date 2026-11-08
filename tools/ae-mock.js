// A stand-in for After Effects and its panel runtime (CEP), for tools/test-ae-panel.mjs: enough of
// both for the panel's code (integrations/after-effects/live/panel.js) and its After Effects script
// (live/hueloop.jsx, run here as plain JavaScript) to do their work in a browser. Files are kept in
// memory (window.__files: their sizes), and the project has one comp, "Main title", 800 × 450 at 10 fps,
// 30 s long; its work area, playhead (time) and selected layers are set by the test.
(function () {
  var files = {};
  var dirs = { '/Users/me/Documents': 1, '/Users/me/Work': 1 };
  window.__files = files;
  window.cep = {
    encoding: { Base64: 'Base64' },
    fs: {
      makedir: function (p) { if (dirs[p]) return { err: 17 }; dirs[p] = 1; return { err: 0 }; },
      readdir: function (p) { return dirs[p] ? { err: 0, data: [] } : { err: 3 }; },
      stat: function (p) { return files.hasOwnProperty(p) || dirs[p] ? { err: 0 } : { err: 3 }; },
      deleteFile: function (p) { delete files[p]; window.__deleted = (window.__deleted || []).concat(p); return { err: 0 }; },
      writeFile: function (p, data, enc) {
        var dir = p.slice(0, p.lastIndexOf('/'));
        if (!dirs[dir]) return { err: 3 };
        files[p] = Math.floor(data.length * 3 / 4); return { err: 0 };
      },
    },
    util: { openURLInDefaultBrowser: function (u) { window.__opened = u; } },
  };
  var nextId = 1;
  function Item(kind, props) { this.id = nextId++; for (var k in props) this[k] = props[k]; }
  window.CompItem = function (props) {
    Item.call(this, 'comp', props); this.layers = new Layers(this); this.selectedLayers = [];
    // The work area (the whole comp to start with) and the playhead, in seconds.
    this.workAreaStart = 0; this.workAreaDuration = this.duration; this.time = 0;
    var self = this;
    Object.defineProperty(this, 'numLayers', { get: function () { return self.layers.list.length; } });
    this.layer = function (i) { var l = self.layers.list[i - 1]; l.index = i; l.selected = self.selectedLayers.indexOf(l) >= 0; return l; };
  };
  window.FolderItem = function (props) { Item.call(this, 'folder', props); };
  window.FootageItem = function (props) { Item.call(this, 'footage', props); };
  function Prop(v) { this.value = v; this.numKeys = 0; }
  Prop.prototype.setValue = function (v) { this.value = v; };
  function Layer(src, comp) {
    this.source = src; this.name = src.name; this.startTime = 0; this.inPoint = 0; this.outPoint = src.duration; this.index = 1;
    var t = { 'ADBE Scale': new Prop([100, 100]), 'ADBE Position': new Prop([comp.width / 2, comp.height / 2]) };
    this.property = function (n) { return n === 'ADBE Transform Group' ? { property: function (k) { return t[k]; } } : null; };
    this.moveToEnd = function () { var a = comp.layers.list; a.splice(a.indexOf(this), 1); a.push(this); };
    this.moveBefore = function (other) { var a = comp.layers.list; a.splice(a.indexOf(this), 1); a.splice(a.indexOf(other), 0, this); };
    this.enabled = true;
    this.replaceSource = function (s) { this.source = s; };
    Object.defineProperty(this, 'index', { get: function () { return comp.layers.list.indexOf(this) + 1; }, set: function () {} });
  }
  function Layers(comp) { this.list = []; this.add = function (src) { var l = new Layer(src, comp); this.list.unshift(l); if (src.usedIn.indexOf(comp) < 0) src.usedIn.push(comp); return l; }; }
  var root = new FolderItem({ name: 'Root' });
  var items = [];
  window.ImportOptions = function (f) { this.file = f; this.sequence = false; };
  window.File = function (p) { this.fsName = p; this.exists = files.hasOwnProperty(p); };
  window.Folder = { myDocuments: { fsName: '/Users/me/Documents' } };
  window.$ = { os: 'Macintosh OS 14.0' };
  var comp = new CompItem({ name: 'Main title', width: 800, height: 450, frameRate: 10, duration: 30, pixelAspect: 1, parentFolder: root });
  items.push(comp);
  window.__comp = comp;
  // For the test: a clip (not Hueloop's) from `inSecs` to `outSecs`, on top of the comp's layers.
  window.__clipLayer = function (name, inSecs, outSecs) {
    var src = new FootageItem({ name: name, width: 800, height: 450, pixelAspect: 1, duration: 60, comment: '', parentFolder: root, usedIn: [], file: '/Users/me/Work/' + name, mainSource: { loop: 1, conformFrameRate: 0 } });
    var l = comp.layers.add(src);
    l.inPoint = inSecs; l.outPoint = outSecs;
    return l;
  };
  window.app = {
    beginUndoGroup: function (n) { window.__undo = (window.__undo || 0) + 1; },
    endUndoGroup: function () { window.__undo--; },
    project: {
      file: { parent: { fsName: '/Users/me/Work' }, name: 'Promo.aep' },
      activeItem: comp,
      rootFolder: root,
      get numItems() { return items.length; },
      item: function (i) { return items[i - 1]; },
      itemByID: function (id) { for (var i = 0; i < items.length; i++) if (items[i].id === id) return items[i]; throw new Error('no item'); },
      items: {
        addFolder: function (n) { var f = new FolderItem({ name: n, parentFolder: root }); items.push(f); return f; },
        addComp: function (n, w, h, pa, d, fps) { var c = new CompItem({ name: n, width: w, height: h, pixelAspect: pa, duration: d, frameRate: fps, parentFolder: root }); c.openInViewer = function () { app.project.activeItem = c; }; items.push(c); return c; },
      },
      importFile: function (io) {
        if (!io.file.exists) throw new Error('missing');
        var m = /-(\d+)x(\d+)-/.exec(io.file.fsName);
        var frames = 0;
        if (io.sequence) for (var k in files) if (k.indexOf(io.file.fsName.replace(/_\d+\.jpg$/, '_')) === 0) frames++;
        var dm = /-draft\.mp4$/.test(io.file.fsName);
        var it = new FootageItem({ name: io.file.fsName.split('/').pop(), width: dm ? Math.round(+m[1] * 360 / Math.min(+m[1], +m[2]) / 2) * 2 : +m[1], height: dm ? 360 : +m[2], pixelAspect: 1, duration: 0, comment: '', parentFolder: root, sequence: io.sequence, frames: frames, usedIn: [], file: io.file.fsName });
        it.replace = function (f) { if (!f.exists) throw new Error('missing'); var mm = /-(\d+)x(\d+)-/.exec(f.fsName); it.width = +mm[1]; it.height = +mm[2]; it.file = f.fsName; it.sequence = false; window.__swapped = f.fsName; };
        it.replaceWithSequence = function (f) { it.replace(f); it.sequence = true; };
        var src = { _fps: 0, _loop: 1 };
        Object.defineProperty(src, 'conformFrameRate', { set: function (f) { this._fps = f; it.duration = (it.frames || Math.round(12 * f)) / f; }, get: function () { return this._fps; } });
        Object.defineProperty(src, 'loop', { set: function (n) { if (n < 1 || n > 9999) throw new Error('loop out of range'); this._loop = n; }, get: function () { return this._loop; } });
        it.mainSource = src;
        items.push(it);
        return it;
      },
    },
  };
  // evalScript runs ExtendScript: here, the same code as JavaScript in the page (the After Effects
  // script arrives this way too, from the site, when the panel opens).
  window.__adobe_cep__ = { evalScript: function (s, cb) { var r; try { r = (0, eval)(s); } catch (e) { r = 'EvalScript error.'; } setTimeout(function () { cb(String(r)); }, 5); } };
})();
