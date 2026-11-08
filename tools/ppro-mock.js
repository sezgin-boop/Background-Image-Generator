// A stand-in for Premiere Pro and its panel runtime (CEP), for tools/test-ppro-panel.mjs: enough of
// both for the panel's code (integrations/after-effects/live/panel.js) and its Premiere Pro script
// (live/hueloop-ppro.jsx, run here as plain JavaScript) to do their work in a browser. Files are kept
// in memory. The project has one sequence, "Main edit", 800 × 450 at 10 fps and 30 s long, with a
// clip on V1, V2 and V3 empty, and no In or Out marks (window.__seq._marks = [in, out] sets them). A
// loop's length comes from window.__loopSecs (the test sets it), times the passes in its name; a still
// lasts 5 s, Premiere Pro's default.
(function () {
  var TICKS = 254016000000;
  var files = {};
  var text = {};
  var dirs = { '/Users/me/Documents': 1, '/Users/me/Work': 1 };
  window.__files = files;
  window.__clobbered = [];
  window.__loopSecs = 3;
  window.cep = {
    encoding: { Base64: 'Base64' },
    fs: {
      makedir: function (p) { if (dirs[p]) return { err: 17 }; dirs[p] = 1; return { err: 0 }; },
      readdir: function (p) { return dirs[p] ? { err: 0, data: [] } : { err: 3 }; },
      stat: function (p) { return files.hasOwnProperty(p) || dirs[p] ? { err: 0 } : { err: 3 }; },
      deleteFile: function (p) { delete files[p]; return { err: 0 }; },
      writeFile: function (p, data) {
        var dir = p.slice(0, p.lastIndexOf('/'));
        if (!dirs[dir]) return { err: 3 };
        files[p] = Math.floor(data.length * 3 / 4); return { err: 0 };
      },
    },
    util: { openURLInDefaultBrowser: function (u) { window.__opened = u; } },
  };

  // ExtendScript's own objects.
  window.File = function (p) {
    this.fsName = p;
    this.name = p.split('/').pop();
    this.parent = { fsName: p.slice(0, p.lastIndexOf('/')) };
    this.encoding = 'UTF-8';
    var self = this;
    Object.defineProperty(this, 'exists', { get: function () { return files.hasOwnProperty(self.fsName) || text.hasOwnProperty(self.fsName); } });
    var mode = '';
    var buf = '';
    this.open = function (m) { mode = m; buf = m === 'r' ? (text[self.fsName] || '') : ''; return true; };
    this.read = function () { return buf; };
    this.write = function (s) { buf += s; };
    this.close = function () { if (mode === 'w') text[self.fsName] = buf; mode = ''; };
  };
  window.Folder = { myDocuments: { fsName: '/Users/me/Documents' } };
  window.$ = { os: 'Macintosh OS 14.0' };
  window.Time = function () { this.ticks = '0'; };
  Object.defineProperty(Time.prototype, 'seconds', { get: function () { return Number(this.ticks) / TICKS; } });
  var at = function (ticks) { var t = new Time(); t.ticks = String(Math.round(ticks)); return t; };
  window.ProjectItemType = { CLIP: 1, BIN: 2, ROOT: 3, FILE: 4 };

  var nextId = 1;
  function Collection(list, key) {
    var c = {};
    Object.defineProperty(c, key, { get: function () { return list.length; } });
    for (var i = 0; i < 2000; i++) (function (i) { Object.defineProperty(c, i, { get: function () { return list[i]; } }); })(i);
    return c;
  }
  function Bin(name) {
    var kids = [];
    this.name = name; this.type = ProjectItemType.BIN; this.nodeId = 'n' + nextId++; this._kids = kids;
    this.children = Collection(kids, 'numItems');
    this.createBin = function (n) { var b = new Bin(n); kids.push(b); return b; };
  }
  function Media(path) {
    var self = this;
    this.name = path.split('/').pop(); this.type = ProjectItemType.CLIP; this.nodeId = 'n' + nextId++;
    // A loop file made to play n times over is named …-<n>x-loop.mp4 (or -draft.mp4).
    var times = /-(\d+)x-(loop|draft)\.mp4$/.exec(path);
    this._secs = /\.png$/.test(path) ? 5 : window.__loopSecs * (times ? +times[1] : 1);
    // Its size from its name; a quick version (-draft.mp4) is 360 pixels on its shorter side.
    function size(p) {
      var m = /-(\d+)x(\d+)-/.exec(p);
      var w = m ? +m[1] : 1920, h = m ? +m[2] : 1080;
      if (/-draft\.mp4$/.test(p)) { w = Math.round(w * 360 / Math.min(w, h) / 2) * 2; h = w === 360 ? Math.round(h * 360 / w) : 360; }
      self._path = p; self._w = w; self._h = h;
    }
    size(path);
    this.getMediaPath = function () { return self._path; };
    // Its In and Out (clips made from it are that long). Only a still can be made longer than its media.
    this._out = null;
    this.setOutPoint = function (secs, type) {
      if (typeof secs !== 'number' || type !== 4) throw new Error('Bad out point');
      if (/\.png$/.test(self._path)) self._secs = secs;
      else self._out = Math.min(secs, self._secs);
    };
    this.clearOutPoint = function () { self._out = null; };
    this.getInPoint = function () { return at(0); };
    this.getOutPoint = function () { return at((self._out == null ? self._secs : self._out) * TICKS); };
    this.changeMediaPath = function (p) { if (!files.hasOwnProperty(p)) return false; size(p); window.__swapped = p; return true; };
  }
  function Clip(item, start, track) {
    var scale = { value: 100, setValue: function (v) { this.value = v; } };
    this.name = item.name; this.nodeId = 'c' + nextId++; this.projectItem = item; this.mediaType = 'Video';
    this.start = at(start); this.end = at(start + (item._out == null ? item._secs : item._out) * TICKS);
    this.components = Collection([{ displayName: 'Opacity', matchName: 'AE.ADBE Opacity', properties: Collection([], 'numItems') }, { displayName: 'Motion', matchName: 'AE.ADBE Motion', properties: Collection([{}, scale], 'numItems') }], 'numItems');
    this._scale = scale;
    var self = this;
    this.remove = function () { var a = track._clips; a.splice(a.indexOf(self), 1); return 0; };
  }
  function Track(seq) {
    var clips = [];
    this._clips = clips;
    this.clips = Collection(clips, 'numItems');
    var self = this;
    this.overwriteClip = function (item, time) {
      var t = Number(time.ticks);
      var c = new Clip(item, t, self);
      // What it covers is overwritten: clips wholly under it go; one it covers part of is noted in
      // window.__clobbered (a background must never do that) and cut.
      var e = Number(c.end.ticks);
      for (var i = clips.length - 1; i >= 0; i--) {
        var a = Number(clips[i].start.ticks), b = Number(clips[i].end.ticks);
        if (a >= t && b <= e) clips.splice(i, 1);
        else if (a < e && b > t) {
          window.__clobbered.push(clips[i].name);
          if (a < t) clips[i].end = at(t); else clips[i].start = at(e);
        }
      }
      clips.push(c);
      clips.sort(function (a, b) { return Number(a.start.ticks) - Number(b.start.ticks); });
      return true;
    };
  }
  function Sequence(name, w, h, fps) {
    var tracks = [new Track(this), new Track(this), new Track(this)];
    this._tracks = tracks;
    this.sequenceID = 'seq-' + nextId++; this.name = name;
    this.frameSizeHorizontal = w; this.frameSizeVertical = h;
    this.timebase = String(Math.round(TICKS / fps));
    this.videoTracks = Collection(tracks, 'numTracks');
    var self = this;
    Object.defineProperty(this, 'end', { get: function () {
      var e = 0;
      for (var i = 0; i < tracks.length; i++) for (var j = 0; j < tracks[i]._clips.length; j++) e = Math.max(e, Number(tracks[i]._clips[j].end.ticks));
      return String(e || 0);
    } });
    this.getSelection = function () { return (window.__selection || []).filter(function (c) { return tracks.some(function (t) { return t._clips.indexOf(c) >= 0; }); }); };
    this._addTrack = function () { tracks.push(new Track(self)); };
    // In and Out marks (seconds; the test sets them). Unset: In at 0, Out at the end, as Premiere Pro says.
    this._marks = null;
    this.getInPointAsTime = function () { return at(self._marks ? self._marks[0] * TICKS : 0); };
    this.getOutPointAsTime = function () { return self._marks ? at(self._marks[1] * TICKS) : at(Number(self.end)); };
    // The playhead (seconds; the test sets window.__playhead).
    this.getPlayerPosition = function () { return at((window.__playhead || 0) * TICKS); };
  }

  var root = new Bin('Root');
  var seqs = [];
  var main = new Sequence('Main edit', 800, 450, 10);
  var footage = new Media('/Users/me/Work/interview.mov');
  footage._secs = 30; footage._w = 800; footage._h = 450;
  root._kids.push(footage);
  main._tracks[0].overwriteClip(footage, at(0));
  seqs.push(main);
  window.__seq = main;
  // For the test: footage of `secs` seconds, to put on a track (track._clips / overwriteClip).
  window.__footage = function (p, secs) { var m = new Media(p); m._secs = secs; return m; };
  window.__at = function (secs) { return at(secs * TICKS); };
  window.app = {
    project: {
      path: '/Users/me/Work/Promo.prproj',
      rootItem: root,
      activeSequence: main,
      sequences: Collection(seqs, 'numSequences'),
      openSequence: function (id) { for (var i = 0; i < seqs.length; i++) if (seqs[i].sequenceID === id) app.project.activeSequence = seqs[i]; return true; },
      importFiles: function (paths, quiet, bin, numbered) {
        for (var i = 0; i < paths.length; i++) {
          if (!files.hasOwnProperty(paths[i])) return false;
          // Numbered JPEG frames come in as one clip only when asked to.
          if (/_\d+\.jpg$/.test(paths[i]) && !numbered) throw new Error('A frame of a sequence was imported as a single still.');
          bin._kids.push(new Media(paths[i]));
        }
        return true;
      },
      createNewSequenceFromClips: function (name, items) {
        var it = items[0];
        var s = new Sequence(name, it._w, it._h, window.__newSeqFps || 24);
        s._tracks[0].overwriteClip(it, at(0));
        seqs.push(s);
        return s;
      },
    },
    enableQE: function () { window.qe = { project: { getActiveSequence: function () { return { addTracks: function (n) { for (var i = 0; i < n; i++) app.project.activeSequence._addTrack(); } }; } } }; },
  };
  // evalScript runs ExtendScript: here, the same code as JavaScript in the page.
  window.__adobe_cep__ = {
    getHostEnvironment: function () { return JSON.stringify({ appName: 'PPRO', appVersion: '25.0' }); },
    evalScript: function (s, cb) { var r; try { r = (0, eval)(s); } catch (e) { r = 'EvalScript error: ' + e.message; } setTimeout(function () { cb(String(r)); }, 5); },
  };
})();
