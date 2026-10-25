// Hueloop for After Effects: the part that runs in After Effects itself (ExtendScript, so the old
// JavaScript of 1999: no let, no arrow functions, no JSON). The panel (../panel.js) calls these
// functions; each answers with a JSON string.
//
//   hlComp()     the comp that is open: its name, size, frame rate and length, and the Hueloop
//                layer selected in it, if any (with its design, so the panel can open it again)
//   hlFolder()   where the loops are saved: "Hueloop Backgrounds" next to the project (in
//                Documents while the project hasn't been saved)
//   hlImport(o)  import a saved loop (and its still) into the project's "Hueloop" folder, set it to
//                loop for the comp's whole length and put it in the comp as the bottom layer, scaled
//                to fill; or replace the selected Hueloop layer's footage, keeping its transforms

var HL_TAG = 'hueloop:'; // a footage item's comment: the design it was made from
var HL_MAX_LOOPS = 9999;
var hlLastComp = 0;

function hlQuote(s) {
  s = String(s);
  var out = '"';
  for (var i = 0; i < s.length; i++) {
    var c = s.charAt(i);
    var n = s.charCodeAt(i);
    if (c === '"' || c === '\\') out += '\\' + c;
    else if (n < 32 || n === 0x2028 || n === 0x2029) out += '\\u' + ('000' + n.toString(16)).slice(-4);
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

function hlComp() {
  try {
    var c = hlActiveComp();
    if (!c) return hlJson({ comp: null });
    var l = hlSelectedLayer(c);
    return hlJson({
      comp: {
        id: c.id, name: c.name, width: c.width, height: c.height, fps: c.frameRate, duration: c.duration,
        selected: l ? { name: l.name, share: hlShareOf(l) } : null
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
    item.mainSource.conformFrameRate = o.fps;
    // One loop is item.duration long: repeat it for the comp's length, and for 10 minutes at least,
    // so the comp can be made longer later.
    var loops = Math.ceil(Math.max(comp.duration, 600) / item.duration);
    item.mainSource.loop = Math.max(1, Math.min(HL_MAX_LOOPS, loops));
    item.name = 'Hueloop · ' + o.name + ' (loop)';
    item.comment = HL_TAG + o.share;
    item.parentFolder = bin;
    if (o.still) {
      var still = hlImportFile(o.still, false);
      still.name = 'Hueloop · ' + o.name + ' (still)';
      still.comment = HL_TAG + o.share;
      still.parentFolder = bin;
    }

    var layer = o.replace ? hlSelectedLayer(comp) : null;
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
      layer = comp.layers.add(item);
      layer.moveToEnd();
      layer.startTime = 0;
      if (layer.outPoint > comp.duration) layer.outPoint = comp.duration;
      hlCover(layer, comp);
    }
    layer.name = 'Hueloop · ' + o.name;
    if (o.newComp) comp.openInViewer();
    app.endUndoGroup();
    return hlJson({ comp: comp.name, layer: layer.name, replaced: replaced });
  } catch (e) {
    app.endUndoGroup();
    return hlError(e);
  }
}
