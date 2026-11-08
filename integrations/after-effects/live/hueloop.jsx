// Hueloop for After Effects: the part that runs in After Effects itself (ExtendScript, so the old
// JavaScript of 1999: no let, no arrow functions, no JSON). The panel (../panel.js) calls these
// functions; each answers with a JSON string.
//
//   hlComp()     the comp that is open: its name, size, frame rate and length, and the Hueloop
//                layer selected in it, if any (with its design, so the panel can open it again);
//                its work area (when it isn't the whole comp), the time of the other layers selected,
//                and the playhead (with the end of the layer under it), for where the panel puts it
//   hlFolder()   where the loops are saved: "Hueloop Backgrounds" next to the project (in
//                Documents while the project hasn't been saved)
//   hlComps()    every comp, with the Hueloop layers in it (for Claude, through the connector)
//   hlLayer(o)   one Hueloop layer's design ({ compId, index })
//   hlImport(o)  import a saved loop (and its still) into the project's "Hueloop" folder, set it to
//                loop for the comp's whole length and put it in the comp as the bottom layer, scaled
//                to fill; or over just a stretch of time (o.range: the work area, the selected
//                layers' time, from the playhead), right above a layer (o.above, the selected one);
//                or replace a Hueloop layer's footage (the selected one, or o.layerIndex), keeping
//                its transforms
//   hlSwap(o)    put the full-quality loop in place of the quick draft the panel placed first:
//                every layer using it keeps its place and size on screen

var HL_TAG = 'hueloop:'; // a footage item's comment: the design it was made from
var HL_MAX_LOOPS = 9999;
// Text outside ASCII is written as \u escapes: After Effects may read this file in the system's own encoding.
var hlLastComp = 0;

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

/** The comp open in the viewer, or the last one that was (clicking the panel can leave none active). */
function hlActiveComp() {
  if (!app.project) return null;
  var c = app.project.activeItem;
  if (c && c instanceof CompItem) {
    hlLastComp = c.id;
    return c;
  }
  if (hlLastComp) {
    try {
      var last = app.project.itemByID(hlLastComp);
      if (last && last instanceof CompItem) return last;
    } catch (e) { /* it was deleted */ }
    hlLastComp = 0;
  }
  return null;
}

function hlShareOf(layer) {
  try {
    var src = layer.source;
    if (src && src.comment && src.comment.indexOf(HL_TAG) === 0) return src.comment.substring(HL_TAG.length);
  } catch (e) { /* not a footage layer */ }
  return '';
}

/** The selected layer that shows a Hueloop loop, if any. */
function hlSelectedLayer(comp) {
  var sel = comp.selectedLayers;
  for (var i = 0; i < sel.length; i++) {
    if (hlShareOf(sel[i])) return sel[i];
  }
  return null;
}

/** The Hueloop layers of a comp: { index, name, selected }. */
function hlLayersOf(comp) {
  var out = [];
  for (var i = 1; i <= comp.numLayers; i++) {
    var l = comp.layer(i);
    if (hlShareOf(l)) out.push({ index: i, name: l.name, selected: !!l.selected });
  }
  return out;
}

function hlComps() {
  try {
    var p = app.project;
    var active = hlActiveComp();
    var list = [];
    for (var i = 1; i <= p.numItems && list.length < 200; i++) {
      var c = p.item(i);
      if (!(c instanceof CompItem)) continue;
      list.push({ id: c.id, name: c.name, width: c.width, height: c.height, fps: c.frameRate, duration: c.duration, active: !!active && active.id === c.id, inOut: hlMarks(c), hueloopLayers: hlLayersOf(c) });
    }
    return hlJson({ comps: list, project: p.file ? p.file.name : '' });
  } catch (e) {
    return hlError(e);
  }
}

function hlCompById(id) {
  try {
    var c = app.project.itemByID(id);
    return c instanceof CompItem ? c : null;
  } catch (e) {
    return null;
  }
}

function hlLayer(o) {
  try {
    var c = hlCompById(o.compId);
    if (!c) throw new Error('That comp isn\u2019t in the project any more.');
    if (!(o.index >= 1 && o.index <= c.numLayers)) throw new Error('That layer isn\u2019t in the comp any more.');
    var l = c.layer(o.index);
    var share = hlShareOf(l);
    if (!share) throw new Error('\u201c' + l.name + '\u201d isn\u2019t a Hueloop background.');
    return hlJson({ name: l.name, share: share, compName: c.name });
  } catch (e) {
    return hlError(e);
  }
}

/** Seconds, to a thousandth (for the panel). */
function hlSecs(t) {
  return Math.round(Number(t) * 1000) / 1000;
}

/** The comp's work area (B and N), when it isn't the whole comp: { start, end } in seconds, or null. */
function hlMarks(c) {
  var a = Number(c.workAreaStart) || 0;
  var b = a + (Number(c.workAreaDuration) || 0);
  var half = 0.5 / c.frameRate;
  if (!(b > a + 2 * half) || (a <= half && b >= c.duration - half)) return null;
  return { start: hlSecs(a), end: hlSecs(Math.min(b, c.duration)) };
}

/**
 * The time the selected layers cover (other than Hueloop's own), and the topmost of them (the
 * background goes right above it): { start, end, above, name }, or null.
 */
function hlPicked(c) {
  var sel = c.selectedLayers;
  var start = Infinity;
  var end = 0;
  var top = 0;
  var name = '';
  for (var i = 0; i < sel.length; i++) {
    var l = sel[i];
    if (hlShareOf(l)) continue;
    start = Math.min(start, l.inPoint);
    end = Math.max(end, l.outPoint);
    if (!top || l.index < top) {
      top = l.index;
      name = l.name;
    }
  }
  return end > start ? { start: hlSecs(Math.max(0, start)), end: hlSecs(Math.min(end, c.duration)), above: top, name: name } : null;
}

/** Where the playhead is, and where the topmost layer under it ends (other than Hueloop's own). */
function hlPlayhead(c) {
  var t = Number(c.time) || 0;
  var end = null;
  for (var i = 1; i <= c.numLayers; i++) {
    var l = c.layer(i);
    if (l.enabled === false || hlShareOf(l)) continue;
    if (l.inPoint <= t && l.outPoint > t) {
      end = hlSecs(Math.min(l.outPoint, c.duration));
      break;
    }
  }
  return { at: hlSecs(t), end: end };
}

function hlComp() {
  try {
    var c = hlActiveComp();
    if (!c) return hlJson({ comp: null });
    var l = hlSelectedLayer(c);
    var ph = hlPlayhead(c);
    return hlJson({
      comp: {
        id: c.id, name: c.name, width: c.width, height: c.height, fps: c.frameRate, duration: c.duration,
        selected: l ? { name: l.name, share: hlShareOf(l) } : null,
        marks: hlMarks(c), picked: hlPicked(c), playhead: ph.at, playheadEnd: ph.end
      }
    });
  } catch (e) {
    return hlError(e);
  }
}

function hlFolder() {
  try {
    var saved = !!(app.project && app.project.file);
    var base = saved ? app.project.file.parent : Folder.myDocuments;
    var sep = $.os.indexOf('Windows') >= 0 ? '\\' : '/';
    return hlJson({ path: base.fsName + sep + 'Hueloop Backgrounds', saved: saved });
  } catch (e) {
    return hlError(e);
  }
}

/** The project's "Hueloop" folder (made the first time). */
function hlBin() {
  var p = app.project;
  for (var i = 1; i <= p.numItems; i++) {
    var it = p.item(i);
    if (it instanceof FolderItem && it.name === 'Hueloop' && it.parentFolder.id === p.rootFolder.id) return it;
  }
  return p.items.addFolder('Hueloop');
}

function hlImportFile(path, sequence) {
  var f = new File(path);
  if (!f.exists) throw new Error('The saved file is missing: ' + path);
  var io = new ImportOptions(f);
  if (sequence) {
    io.sequence = true;
    io.forceAlphabetical = true;
  }
  return app.project.importFile(io);
}

/** Scale the layer to cover the comp (no edges showing), centered. */
function hlCover(layer, comp) {
  var src = layer.source;
  var k = Math.max((comp.width * comp.pixelAspect) / (src.width * src.pixelAspect), comp.height / src.height) * 100;
  var tr = layer.property('ADBE Transform Group');
  tr.property('ADBE Scale').setValue([k, k]);
  tr.property('ADBE Position').setValue([comp.width / 2, comp.height / 2]);
}

function hlImport(o) {
  app.beginUndoGroup('Hueloop background');
  try {
    var comp;
    if (o.newComp) {
      var n = o.newComp;
      comp = app.project.items.addComp(n.name, Math.round(n.width), Math.round(n.height), 1, n.duration, n.fps);
    } else {
      comp = null;
      if (o.compId) {
        try {
          comp = app.project.itemByID(o.compId);
        } catch (e) { /* closed meanwhile */ }
      }
      if (!comp || !(comp instanceof CompItem)) comp = hlActiveComp();
      if (!comp) throw new Error('Open a comp first, or choose New comp.');
    }
    var bin = hlBin();

    var item = hlImportFile(o.file, o.sequence);
    // A still image is held for the comp's length; a loop is set to repeat.
    if (!o.image) hlLoop(item, o.fps, o.loopSecs || item.duration, comp.duration);
    item.name = 'Hueloop \u00b7 ' + o.name + (o.image ? ' (still)' : ' (loop)');
    item.comment = HL_TAG + o.share;
    item.parentFolder = bin;
    if (o.still) {
      var still = hlImportFile(o.still, false);
      still.name = 'Hueloop \u00b7 ' + o.name + ' (still)';
      still.comment = HL_TAG + o.share;
      still.parentFolder = bin;
    }

    var layer = null;
    if (o.layerIndex) {
      if (o.layerIndex > comp.numLayers || !hlShareOf(comp.layer(o.layerIndex))) throw new Error('That Hueloop layer isn\u2019t in the comp any more.');
      layer = comp.layer(o.layerIndex);
    } else if (o.replace) layer = hlSelectedLayer(comp);
    var replaced = !!layer;
    if (layer) {
      // Its transforms, timing and effects stay; only a change of resolution is made up for.
      var before = layer.source.width;
      layer.replaceSource(item, false);
      if (before && before !== item.width) {
        var sc = layer.property('ADBE Transform Group').property('ADBE Scale');
        var v = sc.value;
        var f = before / item.width;
        if (sc.numKeys === 0) sc.setValue(v.length > 2 ? [v[0] * f, v[1] * f, v[2]] : [v[0] * f, v[1] * f]);
      }
    } else {
      // Right above a layer (the one selected), or at the bottom as the comp's background.
      var above = o.above >= 1 && o.above <= comp.numLayers ? comp.layer(o.above) : null;
      layer = comp.layers.add(item);
      if (above) layer.moveBefore(above);
      else layer.moveToEnd();
      if (o.range && o.range.until > o.range.from) {
        // Just a stretch: the loop starts from its first frame there, and ends on time.
        var from = Math.max(0, Math.min(o.range.from, comp.duration));
        var until = Math.max(from + 1 / comp.frameRate, Math.min(o.range.until, comp.duration));
        layer.startTime = from;
        layer.inPoint = from;
        layer.outPoint = until;
      } else {
        layer.startTime = 0;
        if (o.image || layer.outPoint > comp.duration) layer.outPoint = comp.duration;
      }
      hlCover(layer, comp);
    }
    layer.name = 'Hueloop \u00b7 ' + o.name;
    if (o.newComp) comp.openInViewer();
    app.endUndoGroup();
    return hlJson({ comp: comp.name, compId: comp.id, layer: layer.name, layerIndex: layer.index, itemId: item.id, replaced: replaced });
  } catch (e) {
    app.endUndoGroup();
    return hlError(e);
  }
}

/** Conform the footage to the loop's frame rate and repeat it for the comp's length (10 minutes at least, so the comp can grow). */
function hlLoop(item, fps, loopSecs, compSecs) {
  item.mainSource.conformFrameRate = fps;
  var loops = Math.ceil(Math.max(compSecs, 600) / loopSecs);
  item.mainSource.loop = Math.max(1, Math.min(HL_MAX_LOOPS, loops));
}

function hlSwap(o) {
  app.beginUndoGroup('Hueloop background: full quality');
  try {
    var item = app.project.itemByID(o.itemId);
    if (!item || !item.mainSource) throw new Error('The quick version was removed from the project.');
    var f = new File(o.file);
    if (!f.exists) throw new Error('The saved file is missing: ' + o.file);
    var before = item.width;
    if (o.sequence) item.replaceWithSequence(f, true);
    else item.replace(f);
    var longest = 0;
    var comps = item.usedIn;
    for (var i = 0; i < comps.length; i++) longest = Math.max(longest, comps[i].duration);
    hlLoop(item, o.fps, o.loopSecs, longest);
    if (o.still) {
      var still = hlImportFile(o.still, false);
      still.name = 'Hueloop \u00b7 ' + o.name + ' (still)';
      still.comment = HL_TAG + o.share;
      still.parentFolder = hlBin();
    }
    // Bigger footage: every layer showing it is scaled down by as much, so it covers the same area.
    var k = before / item.width;
    if (k !== 1) {
      for (var c = 0; c < comps.length; c++) {
        for (var j = 1; j <= comps[c].numLayers; j++) {
          var l = comps[c].layer(j);
          if (!l.source || l.source.id !== item.id) continue;
          var sc = l.property('ADBE Transform Group').property('ADBE Scale');
          if (sc.numKeys) continue;
          var v = sc.value;
          sc.setValue(v.length > 2 ? [v[0] * k, v[1] * k, v[2]] : [v[0] * k, v[1] * k]);
        }
      }
    }
    app.endUndoGroup();
    return hlJson({ ok: true, width: item.width, height: item.height });
  } catch (e) {
    app.endUndoGroup();
    return hlError(e);
  }
}
