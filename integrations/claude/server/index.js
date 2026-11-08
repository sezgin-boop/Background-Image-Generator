#!/usr/bin/env node
// The Hueloop connector for Claude: an MCP server (the Claude desktop app runs it, from
// integrations/claude/manifest.json) that lets Claude put Hueloop backgrounds into After Effects
// comps and Premiere Pro sequences and change them. It does nothing itself: the Hueloop panel does
// the work. The panel connects to this server on this computer (ws://127.0.0.1:47613/hueloop), once
// from each app it is open in; each tool Claude calls is sent to the panel of the app it names (or
// the only one open), and its answer goes back to Claude. The panel also sends the list of
// tools (it loads from hueloop.app, so new tools arrive with the site, without updating this).
//
// No packages: MCP is JSON-RPC, one message per line on stdin and stdout, and the WebSocket the
// panel connects with is a few frames read and written here. Messages for people go to stderr.
//
//   node integrations/claude/server/index.js     (Claude runs this; to try it, see ../README.md)

'use strict';

const http = require('http');
const crypto = require('crypto');
const readline = require('readline');

const VERSION = '1.3.0';
const PORT = Number(process.env.HUELOOP_PORT) || 47613;
const PANEL_WAIT_MS = Number(process.env.HUELOOP_PANEL_WAIT) || 8000; // how long a tool waits for the panel to connect
const log = (...a) => console.error('[hueloop]', ...a);

// ------------------------------------------------------------------ the panel's connection

// One panel per app: the Hueloop panel can be open in After Effects and in Premiere Pro at once.
const APPS = { 'after-effects': 'After Effects', 'premiere-pro': 'Premiere Pro' };
const panels = new Map(); // app → { conn, version }
const waiting = new Map(); // request id → { resolve, reject, timer, conn }
let seq = 0;
let listenError = null;

const server = http.createServer((req, res) => {
  res.writeHead(200, { 'Content-Type': 'text/plain' });
  res.end('The Hueloop connector for Claude. The Hueloop panel in After Effects and Premiere Pro connects here.\n');
});

server.on('upgrade', (req, socket) => {
  // Only the panel: a page on this computer (no web address). Websites are turned away.
  const origin = req.headers.origin;
  const okOrigin = !origin || origin === 'null' || origin.startsWith('file://');
  const key = req.headers['sec-websocket-key'];
  if (req.url !== '/hueloop' || !okOrigin || !key || String(req.headers.upgrade).toLowerCase() !== 'websocket') {
    socket.end('HTTP/1.1 403 Forbidden\r\n\r\n');
    return;
  }
  const accept = crypto.createHash('sha1').update(`${key}258EAFA5-E914-47DA-95CA-C5AB0DC85B11`).digest('base64');
  socket.write(`HTTP/1.1 101 Switching Protocols\r\nUpgrade: websocket\r\nConnection: Upgrade\r\nSec-WebSocket-Accept: ${accept}\r\n\r\n`);
  socket.setNoDelay(true);
  attach(socket);
});

/** Write one WebSocket frame (from a server: not masked). */
function frame(opcode, payload) {
  const len = payload.length;
  const head = len < 126 ? Buffer.from([0x80 | opcode, len])
    : len < 65536 ? Buffer.from([0x80 | opcode, 126, len >> 8, len & 255])
      : Buffer.concat([Buffer.from([0x80 | opcode, 127]), (() => {
        const b = Buffer.alloc(8);
        b.writeBigUInt64BE(BigInt(len));
        return b;
      })()]);
  return Buffer.concat([head, payload]);
}

function attach(socket) {
  let buf = Buffer.alloc(0);
  let parts = [];
  const conn = {
    app: '', // known once it says hello
    send: (obj) => socket.write(frame(1, Buffer.from(JSON.stringify(obj)))),
    close: () => socket.destroy(),
  };
  const ping = setInterval(() => socket.write(frame(9, Buffer.alloc(0))), 20000);

  socket.on('data', (chunk) => {
    buf = Buffer.concat([buf, chunk]);
    for (;;) {
      if (buf.length < 2) return;
      const fin = buf[0] & 0x80;
      const op = buf[0] & 0x0f;
      const masked = buf[1] & 0x80;
      let len = buf[1] & 0x7f;
      let at = 2;
      if (len === 126) {
        if (buf.length < 4) return;
        len = buf.readUInt16BE(2);
        at = 4;
      } else if (len === 127) {
        if (buf.length < 10) return;
        len = Number(buf.readBigUInt64BE(2));
        at = 10;
      }
      if (len > 64 * 1024 * 1024) return socket.destroy();
      const maskAt = at;
      if (masked) at += 4;
      if (buf.length < at + len) return;
      let data = buf.subarray(at, at + len);
      if (masked) {
        const mask = buf.subarray(maskAt, maskAt + 4);
        data = Buffer.from(data.map((b, i) => b ^ mask[i % 4]));
      }
      buf = buf.subarray(at + len);
      if (op === 8) return socket.end(frame(8, Buffer.alloc(0)));
      if (op === 9) socket.write(frame(10, data));
      if (op === 1 || op === 0) {
        parts.push(data);
        if (fin) {
          const text = Buffer.concat(parts).toString('utf8');
          parts = [];
          onPanelMessage(conn, text);
        }
      }
    }
  });
  const gone = () => {
    clearInterval(ping);
    if (panels.get(conn.app)?.conn === conn) panels.delete(conn.app);
    for (const [id, w] of waiting) {
      if (w.conn !== conn) continue;
      clearTimeout(w.timer);
      w.reject(new Error(`The Hueloop panel closed before it answered (was ${APPS[conn.app] || 'the app'} closed?).`));
      waiting.delete(id);
    }
  };
  // (A panel that goes away may only end its side: that counts too.)
  socket.on('end', gone);
  socket.on('close', gone);
  socket.on('error', gone);
}

function onPanelMessage(conn, text) {
  let m;
  try {
    m = JSON.parse(text);
  } catch {
    return;
  }
  if (m.type === 'hello') {
    const app = APPS[m.app] ? m.app : 'after-effects';
    // The newest panel of an app wins (After Effects reopened, say); the other app's stays.
    const before = panels.get(app);
    if (before && before.conn !== conn) before.conn.close();
    conn.app = app;
    panels.set(app, { conn, version: m.version, active: Number(m.active) || 0 });
    const next = cleanTools(m.tools);
    if (next && JSON.stringify(next) !== JSON.stringify(panelTools)) {
      panelTools = next;
      if (initialized) write({ jsonrpc: '2.0', method: 'notifications/tools/list_changed' });
    }
    log(`panel connected (${m.app} ${m.version})`);
    return;
  }
  // The person worked in this app just now (the panel says so as it happens).
  if (m.type === 'active') {
    const p = panels.get(conn.app);
    if (p?.conn === conn) p.active = Date.now();
    return;
  }
  const w = m.re && waiting.get(m.re);
  if (!w) return;
  waiting.delete(m.re);
  clearTimeout(w.timer);
  if (m.ok) w.resolve(m.result);
  else w.reject(new Error(m.error || 'The Hueloop panel couldn’t do that.'));
}

/** The app a tool call names ("premiere", "Premiere Pro", "ae"…), or '' for none. */
function appOf(v) {
  const t = String(v || '').toLowerCase();
  if (/premiere|ppro|^pr$/.test(t)) return 'premiere-pro';
  if (/after|aeft|^ae$/.test(t)) return 'after-effects';
  return '';
}

/**
 * The panels a call could be for: the app it names, or every one open (ask picks among them).
 */
async function panelFor(app) {
  const until = Date.now() + PANEL_WAIT_MS;
  for (;;) {
    if (app && panels.has(app)) return [panels.get(app)];
    if (!app && panels.size) return [...panels.values()];
    if (Date.now() >= until) break;
    await new Promise((r) => setTimeout(r, 250));
  }
  if (listenError) throw new Error(`The Hueloop connector couldn't listen on port ${PORT} (${listenError}). Another copy may be running: quit and reopen the Claude app.`);
  const where = app ? APPS[app] : 'After Effects or Premiere Pro';
  throw new Error(`The Hueloop panel isn’t open in ${where}. Ask the person to open ${app ? APPS[app] : 'the app'} and Window → Extensions → Hueloop (it connects by itself within a few seconds), or to get it at https://hueloop.app/plugins.`);
}

/** Send a request to one panel and wait for its answer. */
function askPanel(p, op, args, ms) {
  const id = `r${++seq}`;
  const name = APPS[p.conn.app] || 'the app';
  return new Promise((resolve, reject) => {
    const timer = setTimeout(() => {
      waiting.delete(id);
      reject(new Error(`The Hueloop panel didn’t answer in time. It may still be rendering: check the panel in ${name}.`));
    }, ms);
    waiting.set(id, { resolve, reject, timer, conn: p.conn });
    p.conn.send({ id, op, args });
  });
}

/** Of the open panels, the one in the app the person worked in last (null when no panel knows). */
function lastWorked(list) {
  const best = list.reduce((a, p) => (!a || (p.active || 0) > (a.active || 0) ? p : a), null);
  return best?.active ? best : null;
}

/**
 * Send a tool's request to the panel it's for: the app the call names, else the only one open,
 * else the one the person worked in last (both open). Status and the list of comps answer for both.
 */
async function ask(op, args, ms = 120000) {
  const app = appOf(args.app);
  const list = await panelFor(app);
  if (list.length === 1) return askPanel(list[0], op, args, ms);
  const recent = lastWorked(list);
  if (op === 'status' || op === 'list_comps') {
    const out = await Promise.all(list.map((p) => askPanel(p, op, args, ms).then((r) => ({ app: APPS[p.conn.app], ...r }), (e) => ({ app: APPS[p.conn.app], error: e.message }))));
    const note = recent
      ? `The Hueloop panel is open in both apps. The person is working in ${APPS[recent.conn.app]} (worked in last): calls go there unless they name the other app with app ("after-effects" or "premiere-pro").`
      : 'The Hueloop panel is open in both apps: name one with app ("after-effects" or "premiere-pro") when adding or changing a background, the one with an open comp or sequence and the smallest lastWorkedInSecondsAgo.';
    return { note, workingIn: recent ? APPS[recent.conn.app] : null, apps: out };
  }
  if (recent) return askPanel(recent, op, args, ms);
  throw new Error('The Hueloop panel is open in both After Effects and Premiere Pro, and it isn’t clear which the person is working in. Ask them, or call hueloop_status, then say which with app: "after-effects" or "premiere-pro".');
}

server.on('error', (e) => {
  listenError = e.code || e.message;
  log(`can't listen on 127.0.0.1:${PORT}: ${listenError}`);
});
server.listen(PORT, '127.0.0.1', () => log(`waiting for the Hueloop panel on ws://127.0.0.1:${PORT}/hueloop`));

// ------------------------------------------------------------------ the tools

// The tools Claude sees until the panel connects; the panel then sends its own list (the newest,
// with the site), and Claude is told it changed. Each is passed to the panel as `op`; `wait` is how
// many seconds the panel may take.
const DESIGN = {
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

const DEFAULT_TOOLS = [
  {
    name: 'hueloop_status',
    description: 'Check that the Hueloop panel is open in After Effects, and see the project, the open comp, the design in the panel, the person’s plan and what’s left today. Call this first.',
    inputSchema: { type: 'object', properties: {} },
    op: 'status', wait: 20,
  },
  {
    name: 'hueloop_list_comps',
    description: 'List the comps in the After Effects project (name, size, frame rate, length, whether it’s the open one) and the Hueloop background layers already in each.',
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
    description: 'Put a Hueloop background into an After Effects comp as its bottom layer: rendered at the comp’s size and frame rate as a seamless loop, saved next to the project, looping for the whole comp. Start from a preset, words (describe), or the background open in the panel, then optionally change, recolor, retime and set settings. Large comps get a quick version at once that is swapped for full quality when ready. Returns the layer, and a brief with the colors and which text color reads on it, to design the layers on top.',
    inputSchema: {
      type: 'object',
      properties: {
        comp: { type: 'string', description: 'The comp by name (or id); leave out for the comp open in After Effects.' },
        new_comp: {
          type: 'object', description: 'Make a new comp instead.',
          properties: { name: { type: 'string' }, width: { type: 'integer', default: 1920 }, height: { type: 'integer', default: 1080 }, fps: { type: 'number', default: 30 }, duration: { type: 'number', description: 'Seconds; default: at least 10 s, whole loops.' } },
        },
        ...DESIGN,
      },
    },
    op: 'add', wait: 900,
  },
  {
    name: 'hueloop_change_background',
    description: 'Change a Hueloop background that is already in a comp: its footage is replaced and the layer keeps its place, size, timing and effects. Pick the layer by name; otherwise the selected Hueloop layer, or the comp’s only one. Change it in words, with colors, loop_seconds or settings, or swap in another preset.',
    inputSchema: {
      type: 'object',
      properties: {
        comp: { type: 'string', description: 'The comp by name (or id); leave out for the open comp.' },
        layer: { type: 'string', description: 'The Hueloop layer by name or layer number.' },
        ...DESIGN,
      },
    },
    op: 'change', wait: 900,
  },
];

const INSTRUCTIONS = 'Hueloop puts animated, seamlessly looping backgrounds into the person’s After Effects comps and Premiere Pro sequences through the Hueloop panel. Call hueloop_status first. When the panel is open in both apps, calls go to the app the person worked in last (status says which); name the other with app only when they ask for it, and never assume After Effects. To pick a background, search with hueloop_find_backgrounds, or describe one in words; set exact colors (brand colors) with colors and the pace with loop_seconds. A background is always the bottom layer: build titles and graphics above it, using the colors and text advice in the brief that hueloop_add_background returns. Free accounts get 3 new backgrounds a day (re-adding one made before is free) and one AI design (describe/change) a day; Pro has more.';

/** The panel's tools, checked: names Claude can call, a description and a schema each. */
function cleanTools(list) {
  if (!Array.isArray(list) || !list.length || list.length > 40) return null;
  const out = list.filter((t) => t && /^hueloop_[a-z_]{2,40}$/.test(t.name) && typeof t.op === 'string' && /^[a-z_]{2,40}$/.test(t.op)
    && typeof t.description === 'string' && t.description.length < 4000 && t.inputSchema && t.inputSchema.type === 'object')
    .map((t) => ({ name: t.name, op: t.op, wait: Math.min(3600, Math.max(5, Number(t.wait) || 120)), description: t.description, inputSchema: withApp(t.inputSchema) }));
  return out.length ? out : null;
}
/** Every tool can name the app (when the panel is open in both). */
function withApp(schema) {
  return { ...schema, properties: { ...(schema.properties || {}), app: APP_PROP } };
}
const APP_PROP = { type: 'string', enum: ['after-effects', 'premiere-pro'], description: 'Which app: After Effects or Premiere Pro. Leave out unless the person names one: with the panel open in both, the call goes to the app they worked in last.' };
let panelTools = null;
const tools = () => panelTools || DEFAULT_TOOLS.map((t) => ({ ...t, inputSchema: withApp(t.inputSchema) }));
let initialized = false;

// ------------------------------------------------------------------ MCP over stdio

function write(msg) {
  process.stdout.write(`${JSON.stringify(msg)}\n`);
}

async function handle(msg) {
  const { id, method, params } = msg;
  if (method === 'notifications/initialized') initialized = true;
  if (id === undefined || id === null) return; // a notification (initialized, cancelled…)
  try {
    if (method === 'initialize') {
      return write({
        jsonrpc: '2.0', id,
        result: { protocolVersion: params?.protocolVersion || '2025-06-18', capabilities: { tools: { listChanged: true } }, serverInfo: { name: 'hueloop', title: 'Hueloop', version: VERSION }, instructions: INSTRUCTIONS },
      });
    }
    if (method === 'ping') return write({ jsonrpc: '2.0', id, result: {} });
    if (method === 'tools/list') {
      return write({ jsonrpc: '2.0', id, result: { tools: tools().map(({ name, description, inputSchema }) => ({ name, description, inputSchema })) } });
    }
    if (method === 'tools/call') {
      const tool = tools().find((t) => t.name === params?.name);
      if (!tool) return write({ jsonrpc: '2.0', id, error: { code: -32602, message: `Unknown tool: ${params?.name}` } });
      try {
        const out = await ask(tool.op, params.arguments || {}, tool.wait * 1000);
        const { brief, ...rest } = out && typeof out === 'object' ? out : { result: out };
        const content = [{ type: 'text', text: JSON.stringify(rest, null, 2) }];
        if (brief) content.push({ type: 'text', text: `Brief for building on this background:\n${brief}` });
        return write({ jsonrpc: '2.0', id, result: { content } });
      } catch (e) {
        return write({ jsonrpc: '2.0', id, result: { content: [{ type: 'text', text: e.message || String(e) }], isError: true } });
      }
    }
    if (method === 'resources/list') return write({ jsonrpc: '2.0', id, result: { resources: [] } });
    if (method === 'prompts/list') return write({ jsonrpc: '2.0', id, result: { prompts: [] } });
    write({ jsonrpc: '2.0', id, error: { code: -32601, message: `Method not found: ${method}` } });
  } catch (e) {
    write({ jsonrpc: '2.0', id, error: { code: -32603, message: e.message || String(e) } });
  }
}

const rl = readline.createInterface({ input: process.stdin });
rl.on('line', (line) => {
  if (!line.trim()) return;
  let msg;
  try {
    msg = JSON.parse(line);
  } catch {
    return write({ jsonrpc: '2.0', id: null, error: { code: -32700, message: 'Parse error' } });
  }
  handle(msg);
});
rl.on('close', () => process.exit(0));
