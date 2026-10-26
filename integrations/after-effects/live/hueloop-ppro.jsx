// Hueloop for Premiere Pro: the part that runs in Premiere Pro itself (ExtendScript, so the old
// JavaScript of 1999: no let, no arrow functions, no JSON). The same panel runs in After Effects and
// in Premiere Pro (../panel.js loads this file instead of hueloop.jsx when Premiere Pro opens it), and
// calls the same functions, with sequences in place of comps. Each answers with a JSON string.
//
//   hlComp()     the sequence that is open: its name, size, frame rate and length, its video tracks
//                (which are empty), and the Hueloop clip selected in it, if any (with its design)
//   hlFolder()   where the loops are saved: "Hueloop Backgrounds" next to the project
//   hlImport(o)  import a saved loop (or still) into the project's "Hueloop" bin and lay it on a video
//                track from the start of the sequence to its end, copy after copy with no gap (footage
//                can't be set to loop in Premiere Pro), scaled to fill the frame; or put it in place of
//                the selected Hueloop clips; or make a new sequence from it
//
// Premiere Pro keeps no notes on a clip that a script can write, so the design each loop was made from
// is kept in a small file beside it ("<loop>.hueloop"), and read back when one of its clips is selected.

var HL_TICKS = 254016000000; // Premiere Pro's time unit: ticks per second
var HL_EXT = '.hueloop';
var HL_MAX_COPIES = 2000;
var hlLastSeq = '';

function hlQuote(s) {
  s = String(s);
  var out = '"';
  for (var i = 0; i < s.length; i++) {
    var c = s.charAt(i);
    var n = s.charCodeAt(i);
    if (c === '"' || c === '\\') out += '\\' + c;
    else if (n < 32 || n > 126) out += '\\u' + ('000' + n.toString(16)).slice(-4);
    else out += c;
  }
  return out + '"';
}

function hlJson(v) {
  if (v === null || v === undefined) return 'null';
  if (typeof v === 'number') return isFinite(v) ? String(v) : 'null';
  if (typeof v === 'boolean') return v ? 'true' : 'false';
  if (typeof v === 'string') return hlQuote(v);
  var parts = [];
  if (v instanceof Array) {
    for (var i = 0; i < v.length; i++) parts.push(hlJson(v[i]));
    return '[' + parts.join(',') + ']';
  }
  for (var k in v) {
    if (v.hasOwnProperty(k)) parts.push(hlQuote(k) + ':' + hlJson(v[k]));
  }
  return '{' + parts.join(',') + '}';
}

function hlError(e) {
  return hlJson({ error: String(e && e.message ? e.message : e) });
}

function hlTime(ticks) {
  var t = new Time();
  t.ticks = String(Math.round(ticks));
  return t;
}

/** Ticks per frame, frames per second and length of a sequence. */
function hlTimebase(seq) {
  var tb = Number(seq.timebase);
  return tb > 0 ? tb : HL_TICKS / 30;
}
function hlFps(seq) {
  return Math.round((HL_TICKS / hlTimebase(seq)) * 1000) / 1000;
}

function hlSeqById(id) {
  var list = app.project.sequences;
  for (var i = 0; i < list.numSequences; i++) {
    if (list[i].sequenceID === id) return list[i];
  }
  return null;
}

/** The sequence open in the timeline, or the last one that was (clicking the panel can leave none active). */
function hlActiveSeq() {
  if (!app.project) return null;
  var s = app.project.activeSequence;
  if (s) {
    hlLastSeq = s.sequenceID;
    return s;
  }
  if (hlLastSeq) {
    var last = hlSeqById(hlLastSeq);
    if (last) return last;
    hlLastSeq = '';
  }
  return null;
}

function hlReadShare(path) {
  try {
    var f = new File(path + HL_EXT);
    if (!f.exists) return '';
    f.encoding = 'UTF-8';
    f.open('r');
    var s = f.read();
    f.close();
    return String(s).replace(/\s+$/, '');
  } catch (e) {
    return '';
  }
}

function hlWriteShare(path, share) {
  if (!share) return;
  var f = new File(path + HL_EXT);
  f.encoding = 'UTF-8';
  f.open('w');
  f.write(share);
  f.close();
}

function hlShareOf(clip) {
  try {
    var pi = clip.projectItem;
    return pi ? hlReadShare(pi.getMediaPath()) : '';
  } catch (e) {
    return '';
  }
}

/** The selected clips that show a Hueloop loop, with the video track each is on. */
function hlSelected(seq) {
  var out = [];
  var sel;
  try {
    sel = seq.getSelection();
  } catch (e) {
    return out;
  }
  if (!sel) return out;
  for (var i = 0; i < sel.length; i++) {
    var c = sel[i];
    if (c.mediaType && c.mediaType !== 'Video') continue;
    var share = hlShareOf(c);
    if (share) out.push({ clip: c, share: share, track: hlTrackOf(seq, c) });
  }
  return out;
}

function hlTrackOf(seq, clip) {
  var vt = seq.videoTracks;
  for (var t = 0; t < vt.numTracks; t++) {
    var cl = vt[t].clips;
    for (var i = 0; i < cl.numItems; i++) {
      if (cl[i].nodeId === clip.nodeId) return t;
    }
  }
  return -1;
}

/** Whether a track has a clip anywhere between `from` and `until` (ticks). */
function hlBusy(track, from, until) {
  var cl = track.clips;
  for (var i = 0; i < cl.numItems; i++) {
    if (Number(cl[i].start.ticks) < until && Number(cl[i].end.ticks) > from) return true;
  }
  return false;
}

function hlTracksOf(seq) {
  var out = [];
  var vt = seq.videoTracks;
  for (var i = 0; i < vt.numTracks; i++) out.push({ index: i, name: 'V' + (i + 1), clips: vt[i].clips.numItems });
  return out;
}

function hlComp() {
  try {
    var s = hlActiveSeq();
    if (!s) return hlJson({ comp: null });
    var sel = hlSelected(s);
    return hlJson({
      comp: {
        id: s.sequenceID, name: s.name, width: s.frameSizeHorizontal, height: s.frameSizeVertical, fps: hlFps(s),
        duration: Number(s.end) / HL_TICKS, tracks: hlTracksOf(s),
        selected: sel.length ? { name: sel[0].clip.name, share: sel[0].share, track: sel[0].track } : null
      }
    });
  } catch (e) {
    return hlError(e);
  }
}

function hlFolder() {
  try {
    var p = app.project ? String(app.project.path || '') : '';
    var saved = /\.prproj$/i.test(p);
    var base = saved ? new File(p).parent : Folder.myDocuments;
    var sep = $.os.indexOf('Windows') >= 0 ? '\\' : '/';
    return hlJson({ path: base.fsName + sep + 'Hueloop Backgrounds', saved: saved });
  } catch (e) {
    return hlError(e);
  }
}

/** The project's "Hueloop" bin (made the first time). */
function hlBin() {
  var root = app.project.rootItem;
  var find = function () {
    for (var i = 0; i < root.children.numItems; i++) {
      var c = root.children[i];
      if (c.type === ProjectItemType.BIN && c.name === 'Hueloop') return c;
    }
    return null;
  };
  var bin = find();
  if (bin) return bin;
  root.createBin('Hueloop');
  return find() || root;
}

function hlSamePath(a, b) {
  return String(a).replace(/\\/g, '/').toLowerCase() === String(b).replace(/\\/g, '/').toLowerCase();
}

function hlFindItem(bin, path) {
  for (var i = 0; i < bin.children.numItems; i++) {
    var c = bin.children[i];
    try {
      if (c.type !== ProjectItemType.BIN && hlSamePath(c.getMediaPath(), path)) return c;
    } catch (e) { /* not a media item */ }
  }
  return null;
}

/**
 * The file's item in the bin: imported now, or the one imported before. `frames`: it is the first of
 * numbered JPEG frames (where the panel can't make H.264), imported as one clip.
 */
function hlImportFile(path, bin, frames) {
  var f = new File(path);
  if (!f.exists) throw new Error('The saved file is missing: ' + path);
  var item = hlFindItem(bin, f.fsName);
  if (item) return item;
  if (!app.project.importFiles([f.fsName], true, bin, !!frames)) throw new Error('Premiere Pro couldn’t import ' + f.fsName);
  item = hlFindItem(bin, f.fsName);
  if (!item) throw new Error('Premiere Pro imported ' + f.name + ' but it isn’t in the Hueloop bin.');
  return item;
}

/** The clip of `item` on `track` that starts at `at` (ticks, within half a frame). */
function hlClipAt(track, item, at, half) {
  var cl = track.clips;
  for (var i = cl.numItems - 1; i >= 0; i--) {
    var c = cl[i];
    if (c.projectItem && c.projectItem.nodeId === item.nodeId && Math.abs(Number(c.start.ticks) - at) <= half) return c;
  }
  return null;
}

/**
 * Lay `item` on `track` from `from` to at least `until` (ticks): copy after copy, each starting where
 * the one before ends, so a seamless loop plays on with no seam. Returns the clips.
 */
function hlLay(seq, track, item, from, until) {
  var half = hlTimebase(seq) / 2;
  var at = from;
  var out = [];
  for (var n = 0; n < HL_MAX_COPIES; n++) {
    track.overwriteClip(item, hlTime(at));
    var c = hlClipAt(track, item, at, half);
    if (!c) throw new Error('Premiere Pro didn’t place the clip.');
    out.push(c);
    var end = Number(c.end.ticks);
    if (end >= until - half || end <= at) break;
    at = end;
  }
  return out;
}

/** Scale clips so footage of w × h covers the sequence's frame (a free loop is at most 1080p). */
function hlCover(seq, clips, w, h) {
  if (!w || !h) return;
  var k = Math.max(seq.frameSizeHorizontal / w, seq.frameSizeVertical / h) * 100;
  if (Math.abs(k - 100) < 0.01) return;
  for (var i = 0; i < clips.length; i++) {
    try {
      var comps = clips[i].components;
      for (var j = 0; j < comps.numItems; j++) {
        var cp = comps[j];
        if (cp.matchName === 'AE.ADBE Motion' || cp.displayName === 'Motion') {
          cp.properties[1].setValue(k, true); // Scale
          break;
        }
      }
    } catch (e) { /* left at 100% */ }
  }
}

/** A new video track on top (Premiere Pro's scripting has no other way to add one). */
function hlNewTrack(seq) {
  var before = seq.videoTracks.numTracks;
  try {
    app.enableQE();
    qe.project.getActiveSequence().addTracks(1, before, 0);
  } catch (e) { /* checked below */ }
  if (seq.videoTracks.numTracks > before) return seq.videoTracks.numTracks - 1;
  throw new Error('Premiere Pro couldn’t add a video track. Add one (Sequence › Add Tracks), then try again.');
}

function hlImport(o) {
  try {
    var bin = hlBin();
    var label = 'Hueloop · ' + o.name + (o.image ? ' (still)' : ' (loop)');
    var item = hlImportFile(o.file, bin, o.sequence);
    item.name = label;
    hlWriteShare(o.file, o.share);
    if (o.still) {
      var still = hlImportFile(o.still, bin);
      still.name = 'Hueloop · ' + o.name + ' (still)';
      hlWriteShare(o.still, o.share);
    }

    var seq;
    var clips = [];
    var replaced = false;
    var trackIndex = 0;
    if (o.newComp) {
      // A new sequence with the loop's own settings, then copies up to the length asked for.
      seq = app.project.createNewSequenceFromClips(o.newComp.name, [item], bin);
      if (!seq) throw new Error('Premiere Pro couldn’t make the sequence.');
      app.project.openSequence(seq.sequenceID);
      var v1 = seq.videoTracks[0];
      var first = v1.clips[0];
      var want = o.newComp.duration * HL_TICKS;
      clips = [first];
      if (Number(first.end.ticks) < want - hlTimebase(seq) / 2) clips = clips.concat(hlLay(seq, v1, item, Number(first.end.ticks), want));
    } else {
      seq = o.compId ? hlSeqById(o.compId) : null;
      if (!seq) seq = hlActiveSeq();
      if (!seq) throw new Error('Open a sequence first, or choose New sequence.');
      if (!app.project.activeSequence || app.project.activeSequence.sequenceID !== seq.sequenceID) app.project.openSequence(seq.sequenceID);
      var vt = seq.videoTracks;
      var from = 0;
      var until;
      var sel = o.replace ? hlSelected(seq) : [];
      if (sel.length) {
        // In place of the selected Hueloop clips: every copy of that loop on its track goes, and the
        // new one is laid over the same stretch of time.
        var old = sel[0].clip.projectItem;
        trackIndex = sel[0].track;
        var tr = vt[trackIndex];
        var start = Infinity;
        var stop = 0;
        for (var i = tr.clips.numItems - 1; i >= 0; i--) {
          var c = tr.clips[i];
          if (!c.projectItem || c.projectItem.nodeId !== old.nodeId) continue;
          start = Math.min(start, Number(c.start.ticks));
          stop = Math.max(stop, Number(c.end.ticks));
          c.remove(false, false);
        }
        from = start === Infinity ? 0 : start;
        until = stop || from + Math.max(o.loopSecs || 10, 10) * HL_TICKS;
        replaced = true;
      } else {
        until = Math.max(Number(seq.end), Math.max(o.loopSecs || 0, 10) * HL_TICKS);
        trackIndex = o.track >= 0 ? o.track : hlNewTrack(seq);
        if (trackIndex >= vt.numTracks) throw new Error('That video track isn’t in the sequence any more.');
        if (hlBusy(vt[trackIndex], from, until)) throw new Error('V' + (trackIndex + 1) + ' has clips. Pick an empty track, or New track.');
      }
      clips = hlLay(seq, vt[trackIndex], item, from, until);
    }
    hlCover(seq, clips, o.width, o.height);
    return hlJson({
      comp: seq.name, compId: seq.sequenceID, layer: label, layerIndex: 0, itemId: item.nodeId,
      replaced: replaced, track: 'V' + (trackIndex + 1), copies: clips.length
    });
  } catch (e) {
    return hlError(e);
  }
}

// After Effects' other functions have no use here yet (the panel makes no quick version in Premiere
// Pro, and Claude works with After Effects): they say so instead of failing quietly.
function hlSwap() {
  return hlError('Premiere Pro has no quick version to swap.');
}
function hlComps() {
  return hlError('Claude works with Hueloop in After Effects.');
}
function hlLayer() {
  return hlError('Claude works with Hueloop in After Effects.');
}
