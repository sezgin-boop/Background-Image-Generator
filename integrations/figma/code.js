/* global figma */
// Hueloop for Figma: the plugin's own code, which runs in Figma's sandbox. Its panel is the Hueloop
// page itself (hueloop.app/plugin), which draws the backgrounds and signs people in; this part
// tells the panel what is selected and puts the pictures it makes into the document: as the fill
// of the selected frames and shapes, or as a new frame. Every filled layer remembers its design
// (plugin data), so selecting it again lets the panel open that design to change it.

// For testing against a local server (npx wrangler pages dev), set this to 'http://localhost:8788'.
var SITE = 'https://hueloop.app';
var DATA_KEY = 'hueloop';
var TOKEN_KEY = 'session';
var MAX_TARGETS = 12;
var FILLABLE = ['FRAME', 'COMPONENT', 'COMPONENT_SET', 'INSTANCE', 'RECTANGLE', 'ELLIPSE', 'POLYGON', 'STAR', 'VECTOR', 'BOOLEAN_OPERATION', 'SECTION'];

function readData(node) {
  try {
    var raw = node.getPluginData(DATA_KEY);
    return raw ? JSON.parse(raw) : null;
  } catch (e) {
    return null;
  }
}

/** What the panel needs to know about a selected layer. */
function describe(node) {
  var data = readData(node);
  return {
    id: node.id,
    name: node.name,
    type: node.type,
    width: 'width' in node ? node.width : 0,
    height: 'height' in node ? node.height : 0,
    canFill: FILLABLE.indexOf(node.type) >= 0 && 'fills' in node && node.width > 0 && node.height > 0,
    hueloop: data && typeof data.share === 'string' ? data.share : '',
  };
}

function selectionInfo() {
  return figma.currentPage.selection.slice(0, 50).map(describe);
}

function post(msg) {
  figma.ui.postMessage(msg);
}

/** The picture as an image fill; the layer's earlier Hueloop fill is replaced, its other fills stay. */
function fillWith(node, bytes, data) {
  var image = figma.createImage(bytes);
  var paint = { type: 'IMAGE', imageHash: image.hash, scaleMode: 'FILL' };
  var before = readData(node);
  var fills = node.fills === figma.mixed ? [] : node.fills.slice();
  var at = -1;
  if (before && before.hash) {
    for (var i = 0; i < fills.length; i++) {
      if (fills[i].type === 'IMAGE' && fills[i].imageHash === before.hash) at = i;
    }
  }
  if (at >= 0) fills[at] = paint;
  else fills.push(paint);
  node.fills = fills;
  node.setPluginData(DATA_KEY, JSON.stringify({ share: data.share, preset: data.preset, name: data.name, hash: image.hash }));
  node.setRelaunchData({ edit: 'Change this Hueloop background' });
}

async function insert(msg) {
  var data = msg.data || {};
  var count = 0;
  if (msg.mode === 'fill') {
    var items = (msg.items || []).slice(0, MAX_TARGETS);
    for (var i = 0; i < items.length; i++) {
      var node = await figma.getNodeByIdAsync(items[i].nodeId);
      if (!node || !('fills' in node) || node.removed) continue;
      fillWith(node, items[i].bytes, data);
      count++;
    }
    if (!count) throw new Error('The selected layers are gone. Select frames or shapes and try again.');
  } else {
    var size = msg.frame || { width: 1440, height: 1024 };
    var frame = figma.createFrame();
    frame.name = 'Hueloop · ' + (data.name || 'Background');
    frame.resize(Math.max(1, size.width), Math.max(1, size.height));
    var center = figma.viewport.center;
    frame.x = Math.round(center.x - size.width / 2);
    frame.y = Math.round(center.y - size.height / 2);
    frame.fills = [];
    fillWith(frame, msg.items[0].bytes, data);
    figma.currentPage.appendChild(frame);
    figma.currentPage.selection = [frame];
    figma.viewport.scrollAndZoomIntoView([frame]);
    count = 1;
  }
  figma.commitUndo();
  return count;
}

figma.showUI(
  '<script>window.location.href = ' + JSON.stringify(SITE + '/plugin?host=figma&pid=' + encodeURIComponent(figma.pluginId || '') + (figma.command === 'edit' ? '&edit=1' : '')) + '</script>',
  { width: 360, height: 660, title: 'Hueloop' }
);

figma.on('selectionchange', function () {
  post({ type: 'selection', selection: selectionInfo() });
});

figma.ui.onmessage = async function (msg) {
  if (!msg || typeof msg !== 'object') return;
  try {
    if (msg.type === 'ready') {
      var token = await figma.clientStorage.getAsync(TOKEN_KEY);
      post({ type: 'hello', selection: selectionInfo(), token: typeof token === 'string' ? token : '', command: figma.command || '' });
    } else if (msg.type === 'token') {
      if (msg.token) await figma.clientStorage.setAsync(TOKEN_KEY, String(msg.token));
      else await figma.clientStorage.deleteAsync(TOKEN_KEY);
    } else if (msg.type === 'open') {
      if (typeof msg.url === 'string' && /^https:\/\//.test(msg.url)) figma.openExternal(msg.url);
    } else if (msg.type === 'notify') {
      figma.notify(String(msg.text || '').slice(0, 200));
    } else if (msg.type === 'insert') {
      var n = await insert(msg);
      post({ type: 'done', re: msg.id, count: n });
    }
  } catch (e) {
    if (msg.id) post({ type: 'error', re: msg.id, error: (e && e.message) || 'Figma couldn’t do that.' });
    else figma.notify((e && e.message) || 'Something went wrong', { error: true });
  }
};
