// Hueloop for Premiere Pro: the part that runs in Premiere Pro itself (ExtendScript, so the old
// JavaScript of 1999: no let, no arrow functions, no JSON). The same panel runs in After Effects and
// in Premiere Pro (../panel.js loads this file instead of hueloop.jsx when Premiere Pro opens it), and
// calls the same functions, with sequences in place of comps. Each answers with a JSON string.
//
//   hlComp()     the sequence that is open: its name, size, frame rate and length, its video tracks
//                (which are empty), and the Hueloop clip selected in it, if any (with its design);
//                its In and Out marks, the time of the other clips selected (and the highest track
//                they're on), and the playhead (with the end of the clip under it)
//   hlFolder()   where the loops are saved: "Hueloop Backgrounds" next to the project
//   hlImport(o)  import a saved loop (or still) into the project's "Hueloop" bin and lay it on a video
//                track from the start of the sequence to its end, copy after copy with no gap (footage
//                can't be set to loop in Premiere Pro), scaled to fill the frame; or put it in place of
//                the selected Hueloop clips (or a loop Claude named); or make a new sequence from it
//   hlSwap(o)    put the full-quality loop in place of the quick version laid first: the loop's media
//                is changed, so every copy of it on every track shows the new one
//   hlComps()    every sequence, with its video tracks and the Hueloop loops on them (for Claude)
//   hlLayer(o)   one of those loops' design ({ compId, index })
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

/** Seconds from ticks, to a thousandth (for the panel). */
function hlSecs(ticks) {
  return Math.round(Number(ticks) / HL_TICKS * 1000) / 1000;
}

/** Ticks on the frame nearest to `ticks`. */
function hlSnap(seq, ticks) {
  var tb = hlTimebase(seq);
  return Math.round(ticks / tb) * tb;
}

/** The sequence's In and Out marks (I and O), in ticks: { start, end }, or null when none are set. */
function hlMarks(seq) {
  var end = Number(seq.end);
  var half = hlTimebase(seq) / 2;
  var a = NaN;
  var b = NaN;
  try { a = seq.getInPointAsTime ? Number(seq.getInPointAsTime().ticks) : parseFloat(seq.getInPoint()) * HL_TICKS; } catch (e) { /* none */ }
  try { b = seq.getOutPointAsTime ? Number(seq.getOutPointAsTime().ticks) : parseFloat(seq.getOutPoint()) * HL_TICKS; } catch (e) { /* none */ }
  if (!(a > 0)) a = 0;
  if (!(b > a && b <= end + half)) b = end;
  if ((a <= half && b >= end - half) || b - a < 2 * half) return null;
  return { start: a, end: b };
}

/**
 * The time the selected clips cover (other than Hueloop's own): { start, end } in ticks, and the
 * highest video track they're on (the background goes on a free track above it), or null.
 */
function hlPicked(seq) {
  var sel;
  try {
    sel = seq.getSelection();
  } catch (e) {
    return null;
  }
  if (!sel || !sel.length) return null;
  var start = Infinity;
  var end = 0;
  var top = -1;
  var name = '';
  for (var i = 0; i < sel.length; i++) {
    var c = sel[i];
    if (!c || !c.start || hlShareOf(c)) continue;
    start = Math.min(start, Number(c.start.ticks));
    end = Math.max(end, Number(c.end.ticks));
    if (!c.mediaType || c.mediaType === 'Video') top = Math.max(top, hlTrackOf(seq, c));
    if (!name) name = String(c.name || '');
  }
  return end > start ? { start: start, end: end, track: top, name: name } : null;
}

/** Where the playhead is (ticks), and where the clip under it on the highest track ends (or null). */
function hlPlayhead(seq) {
  var t = 0;
  try { t = Number(seq.getPlayerPosition().ticks) || 0; } catch (e) { /* at the start */ }
  var vt = seq.videoTracks;
  for (var i = vt.numTracks - 1; i >= 0; i--) {
    var cl = vt[i].clips;
    for (var j = 0; j < cl.numItems; j++) {
      var c = cl[j];
      if (Number(c.start.ticks) <= t && Number(c.end.ticks) > t && !hlShareOf(c)) return { at: t, end: Number(c.end.ticks) };
    }
  }
  return { at: t, end: null };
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
  for (var i = 0; i < vt.numTracks; i++) {
    // Where its clips are (seconds), so the panel knows which tracks are free for a stretch of time.
    var cl = vt[i].clips;
    var spans = [];
    for (var j = 0; j < cl.numItems && j < 300; j++) spans.push([hlSecs(cl[j].start.ticks), hlSecs(cl[j].end.ticks)]);
    out.push({ index: i, name: 'V' + (i + 1), clips: cl.numItems, spans: spans });
  }
  return out;
}

function hlComp() {
  try {
    var s = hlActiveSeq();
    if (!s) return hlJson({ comp: null });
    var sel = hlSelected(s);
    var picked = hlPicked(s);
    var ph = hlPlayhead(s);
    return hlJson({
      comp: {
        id: s.sequenceID, name: s.name, width: s.frameSizeHorizontal, height: s.frameSizeVertical, fps: hlFps(s),
        duration: Number(s.end) / HL_TICKS, tracks: hlTracksOf(s),
        selected: sel.length ? { name: sel[0].clip.name, share: sel[0].share, track: sel[0].track } : null,
        marks: hlMarksSecs(s),
        picked: picked ? { start: hlSecs(picked.start), end: hlSecs(picked.end), track: picked.track, name: picked.name } : null,
        playhead: hlSecs(ph.at), playheadEnd: ph.end === null ? null : hlSecs(ph.end)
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
 * Lay `item` on `track` from `from` to `until` (ticks). The panel makes the loop's file that long
 * (one clip); a shorter one is laid copy after copy, each starting where the one before ends, so a
 * seamless loop plays on with no seam. Returns the clips.
 */
function hlLay(seq, track, item, from, until) {
  var half = hlTimebase(seq) / 2;
  var at = from;
  var out = [];
  for (var n = 0; n < HL_MAX_COPIES; n++) {
    // The last one is cut to end on time before it goes in, so it never covers a clip after it.
    var rest = until - at;
    var cut = hlLength(item) > rest + half;
    if (cut && !hlSetOut(item, rest)) {
      if (hlBusy(track, until, at + hlLength(item))) throw new Error('Premiere Pro couldn\u2019t cut the loop to fit before the clip after it. Pick an empty track, or New track.');
      cut = false;
    }
    track.overwriteClip(item, hlTime(at));
    if (cut) {
      try { item.clearOutPoint(); } catch (e) { /* stays cut: only new clips of it are */ }
    }
    var c = hlClipAt(track, item, at, half);
    if (!c) throw new Error('Premiere Pro didn’t place the clip.');
    out.push(c);
    var end = Number(c.end.ticks);
    if (end >= until - half || end <= at) break;
    at = end;
  }
  // The last one ends where it should, not part-way into its next pass.
  var last = out[out.length - 1];
  if (Number(last.end.ticks) > until + half) {
    try { last.end = hlTime(until); } catch (e) { /* left whole */ }
  }
  return out;
}

/** A project item's length in ticks (its In to its Out), or 0 if Premiere Pro won't say. */
function hlLength(item) {
  try {
    return Number(item.getOutPoint(4).ticks) - Number(item.getInPoint(4).ticks);
  } catch (e) {
    return 0;
  }
}

/** Set a project item's Out point `ticks` after its In (clips made from it then end there). */
function hlSetOut(item, ticks) {
  try {
    item.setOutPoint(ticks / HL_TICKS, 4);
  } catch (e) {
    try { item.setOutPoint(hlTime(ticks), 4); } catch (e2) { return false; }
  }
  var len = hlLength(item);
  return !len || Math.abs(len - ticks) < HL_TICKS / 100;
}

/**
 * A still comes in at Premiere Pro's default length (5 s): it's made `ticks` long instead, so it's
 * one clip over the whole stretch (if this Premiere Pro won't, it's laid copy after copy).
 */
function hlStillLength(item, ticks) {
  hlSetOut(item, ticks);
}

/** The Hueloop loop a change is for: the one Claude named ({ replaceItem, track }), or the selected one. */
function hlTargetOf(seq, o) {
  if (o.replaceItem) {
    if (!(o.track >= 0 && o.track < seq.videoTracks.numTracks)) throw new Error('That video track isn\u2019t in the sequence any more.');
    return { item: o.replaceItem, track: o.track };
  }
  if (o.replace) {
    var sel = hlSelected(seq);
    if (sel.length) return { item: sel[0].clip.projectItem.nodeId, track: sel[0].track };
  }
  return null;
}

/** Where `target`'s clips are on its track: { start, stop } in ticks, or null. */
function hlStretchOf(seq, target) {
  var cl = seq.videoTracks[target.track].clips;
  var start = Infinity;
  var stop = 0;
  for (var i = 0; i < cl.numItems; i++) {
    if (!cl[i].projectItem || cl[i].projectItem.nodeId !== target.item) continue;
    start = Math.min(start, Number(cl[i].start.ticks));
    stop = Math.max(stop, Number(cl[i].end.ticks));
  }
  return start === Infinity ? null : { start: start, stop: stop };
}

/**
 * How long the loop has to play where it's going, in seconds: the stretch of the one it replaces,
 * or the whole sequence (10 s at least). The panel makes one file that long.
 */
function hlSpan(o) {
  try {
    var seq = o.compId ? hlSeqById(o.compId) : null;
    if (!seq) seq = hlActiveSeq();
    if (!seq) return hlJson({ seconds: 0 });
    var target = hlTargetOf(seq, o);
    var r = target ? hlStretchOf(seq, target) : null;
    return hlJson({ seconds: r ? (r.stop - r.start) / HL_TICKS : Math.max(Number(seq.end) / HL_TICKS, 10) });
  } catch (e) {
    return hlError(e);
  }
}

/** Scale clips so footage of w × h covers the sequence's frame (a free loop is at most 1080p). */
function hlCover(seq, clips, w, h) {
  if (!w || !h) return;
  var k = Math.max(seq.frameSizeHorizontal / w, seq.frameSizeVertical / h) * 100;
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
      // A new sequence with the loop's own settings, as long as asked (copies, if the file is shorter).
      var want = o.newComp.duration * HL_TICKS;
      if (o.image) hlStillLength(item, want);
      seq = app.project.createNewSequenceFromClips(o.newComp.name, [item], bin);
      if (!seq) throw new Error('Premiere Pro couldn’t make the sequence.');
      app.project.openSequence(seq.sequenceID);
      var v1 = seq.videoTracks[0];
      var first = v1.clips[0];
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
      // In place of a Hueloop loop (the one Claude named, or the selected clips'): every clip of it
      // on its track goes, and the new one is laid over the same stretch of time.
      var target = hlTargetOf(seq, o);
      if (target) {
        trackIndex = target.track;
        var stretch = hlStretchOf(seq, target);
        if (!stretch) throw new Error('That Hueloop background isn\u2019t on V' + (trackIndex + 1) + ' any more.');
        var tr = vt[trackIndex];
        for (var i = tr.clips.numItems - 1; i >= 0; i--) {
          var c = tr.clips[i];
          if (c.projectItem && c.projectItem.nodeId === target.item) c.remove(false, false);
        }
        from = stretch.start;
        until = stretch.stop || from + Math.max(o.loopSecs || 10, 10) * HL_TICKS;
        replaced = true;
      } else {
        // A stretch of the timeline (In to Out, the selected clips', or one typed in), or all of it.
        if (o.range) {
          from = hlSnap(seq, o.range.from * HL_TICKS);
          until = hlSnap(seq, o.range.until * HL_TICKS);
          if (!(until > from)) throw new Error('That stretch of the timeline is empty: its end has to come after its start.');
        } else until = Math.max(Number(seq.end), Math.max(o.loopSecs || 0, 10) * HL_TICKS);
        trackIndex = o.track >= 0 ? o.track : hlNewTrack(seq);
        if (trackIndex >= vt.numTracks) throw new Error('That video track isn’t in the sequence any more.');
        if (hlBusy(vt[trackIndex], from, until)) throw new Error('V' + (trackIndex + 1) + ' has clips ' + (o.range ? 'in that stretch' : 'there') + '. Pick an empty track, or New track.');
      }
      if (o.image) hlStillLength(item, until - from);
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

/** A project item anywhere in the project, by its id. */
function hlItemById(id, bin) {
  bin = bin || app.project.rootItem;
  for (var i = 0; i < bin.children.numItems; i++) {
    var c = bin.children[i];
    if (c.nodeId === id) return c;
    if (c.type === ProjectItemType.BIN) {
      var hit = hlItemById(id, c);
      if (hit) return hit;
    }
  }
  return null;
}

/** Every clip of `item` on every video track of every sequence: { seq, clip }. */
function hlUsesOf(item) {
  var out = [];
  var list = app.project.sequences;
  for (var s = 0; s < list.numSequences; s++) {
    var vt = list[s].videoTracks;
    for (var t = 0; t < vt.numTracks; t++) {
      var cl = vt[t].clips;
      for (var i = 0; i < cl.numItems; i++) {
        if (cl[i].projectItem && cl[i].projectItem.nodeId === item.nodeId) out.push({ seq: list[s], clip: cl[i] });
      }
    }
  }
  return out;
}

function hlSwap(o) {
  try {
    var item = hlItemById(o.itemId);
    if (!item) throw new Error('The quick version was removed from the project.');
    var f = new File(o.file);
    if (!f.exists) throw new Error('The saved file is missing: ' + o.file);
    // The same length (frames at the same rate), so every copy stays exactly where it is.
    if (!item.changeMediaPath(f.fsName, true)) throw new Error('Premiere Pro couldn’t switch to the full-quality loop.');
    item.name = 'Hueloop · ' + o.name + ' (loop)';
    hlWriteShare(f.fsName, o.share);
    if (o.still) {
      var still = hlImportFile(o.still, hlBin());
      still.name = 'Hueloop · ' + o.name + ' (still)';
      hlWriteShare(o.still, o.share);
    }
    var uses = hlUsesOf(item);
    for (var i = 0; i < uses.length; i++) hlCover(uses[i].seq, [uses[i].clip], o.width, o.height);
    return hlJson({ ok: true, width: o.width, height: o.height, clips: uses.length });
  } catch (e) {
    return hlError(e);
  }
}

/** The Hueloop loops of a sequence, one per loop and track: { index, name, track, trackName, item, selected }. */
function hlLoopsOf(seq) {
  var out = [];
  var seen = {};
  var shares = {};
  var picked = {};
  var sel = hlSelected(seq);
  for (var k = 0; k < sel.length; k++) picked[sel[k].clip.projectItem.nodeId + '@' + sel[k].track] = true;
  var vt = seq.videoTracks;
  for (var t = 0; t < vt.numTracks; t++) {
    var cl = vt[t].clips;
    for (var i = 0; i < cl.numItems; i++) {
      var pi = cl[i].projectItem;
      if (!pi) continue;
      var key = pi.nodeId + '@' + t;
      if (seen[key]) continue;
      seen[key] = true;
      if (!shares.hasOwnProperty(pi.nodeId)) shares[pi.nodeId] = hlShareOf(cl[i]);
      if (!shares[pi.nodeId]) continue;
      out.push({ index: out.length + 1, name: pi.name, track: t, trackName: 'V' + (t + 1), item: pi.nodeId, selected: !!picked[key] });
    }
  }
  return out;
}

function hlMarksSecs(seq) {
  var m = hlMarks(seq);
  return m ? { start: hlSecs(m.start), end: hlSecs(m.end) } : null;
}

function hlComps() {
  try {
    var list = app.project.sequences;
    var active = hlActiveSeq();
    var out = [];
    for (var i = 0; i < list.numSequences && out.length < 200; i++) {
      var s = list[i];
      out.push({
        id: s.sequenceID, name: s.name, width: s.frameSizeHorizontal, height: s.frameSizeVertical, fps: hlFps(s),
        duration: Number(s.end) / HL_TICKS, active: !!active && active.sequenceID === s.sequenceID, inOut: hlMarksSecs(s),
        tracks: hlTracksOf(s), hueloopLayers: hlLoopsOf(s)
      });
    }
    var p = String(app.project.path || '');
    return hlJson({ comps: out, project: p ? p.replace(/^.*[\/\\]/, '') : '' });
  } catch (e) {
    return hlError(e);
  }
}

function hlLayer(o) {
  try {
    var s = hlSeqById(o.compId);
    if (!s) throw new Error('That sequence isn’t in the project any more.');
    var l = hlLoopsOf(s)[o.index - 1];
    if (!l) throw new Error('That Hueloop background isn’t in the sequence any more.');
    var share = hlReadShare(hlItemById(l.item).getMediaPath());
    return hlJson({ name: l.name, share: share, compName: s.name, track: l.trackName });
  } catch (e) {
    return hlError(e);
  }
}
