// Checks the Hueloop connector for Claude (integrations/claude/server/index.js) without Claude or
// After Effects: it answers MCP (initialize, tools/list, tools/call), turns away a website that
// tries to connect as the panel, says so when the panel isn't open, passes a tool call to a
// stand-in panel and its answer back, and with panels in After Effects and Premiere Pro at once,
// sends each call to the app it names, else to the one the person worked in last.
//
//   node tools/test-connector.mjs

import { spawn } from 'child_process';
import http from 'http';
import crypto from 'crypto';
import path from 'path';

const root = path.resolve(path.dirname(new URL(import.meta.url).pathname), '..');
const PORT = 47000 + Math.floor(Math.random() * 900);
const srv = spawn(process.execPath, [path.join(root, 'integrations/claude/server/index.js')], { env: { ...process.env, HUELOOP_PORT: String(PORT), HUELOOP_PANEL_WAIT: '1500' }, stdio: ['pipe', 'pipe', 'inherit'] });
let out = '';
const replies = new Map();
const notes = [];
srv.stdout.on('data', (d) => {
  out += d;
  let i;
  while ((i = out.indexOf('\n')) >= 0) {
    const line = out.slice(0, i);
    out = out.slice(i + 1);
    const m = JSON.parse(line);
    if (m.method) notes.push(m.method);
    else replies.get(m.id)?.(m);
  }
});
let seq = 0;
const rpc = (method, params) => new Promise((resolve, reject) => {
  const id = ++seq;
  const t = setTimeout(() => reject(new Error(`no answer to ${method}`)), 10000);
  replies.set(id, (m) => {
    clearTimeout(t);
    resolve(m);
  });
  srv.stdin.write(`${JSON.stringify({ jsonrpc: '2.0', id, method, params })}\n`);
});
const fail = (m) => {
  console.error(`FAIL ${m}`);
  srv.kill();
  process.exit(1);
};
const ok = (m) => console.log(`ok    ${m}`);

/** Open a WebSocket to the connector as `origin`; resolves { status, socket }. */
function connectAs(origin) {
  return new Promise((resolve, reject) => {
    const req = http.request({ host: '127.0.0.1', port: PORT, path: '/hueloop', headers: { Connection: 'Upgrade', Upgrade: 'websocket', 'Sec-WebSocket-Version': '13', 'Sec-WebSocket-Key': crypto.randomBytes(16).toString('base64'), ...(origin ? { Origin: origin } : {}) } });
    req.on('upgrade', (res, socket) => resolve({ status: 101, socket }));
    req.on('response', (res) => resolve({ status: res.statusCode }));
    req.on('error', (e) => (/socket hang up|ECONNRESET/.test(e.message) ? resolve({ status: 403 }) : reject(e)));
    req.end();
  });
}
/** A masked client text frame. */
function clientFrame(text) {
  const payload = Buffer.from(text);
  const mask = crypto.randomBytes(4);
  const len = payload.length;
  const head = len < 126 ? Buffer.from([0x81, 0x80 | len]) : Buffer.from([0x81, 0x80 | 126, len >> 8, len & 255]);
  return Buffer.concat([head, mask, Buffer.from(payload.map((b, i) => b ^ mask[i % 4]))]);
}
function readFrames(socket, onText) {
  let buf = Buffer.alloc(0);
  socket.on('data', (c) => {
    buf = Buffer.concat([buf, c]);
    while (buf.length >= 2) {
      let len = buf[1] & 0x7f;
      let at = 2;
      if (len === 126) {
        len = buf.readUInt16BE(2);
        at = 4;
      }
      if (buf.length < at + len) return;
      const op = buf[0] & 0x0f;
      const data = buf.subarray(at, at + len);
      buf = buf.subarray(at + len);
      if (op === 1) onText(data.toString());
    }
  });
}

await new Promise((r) => setTimeout(r, 400));
const init = await rpc('initialize', { protocolVersion: '2025-06-18', capabilities: {}, clientInfo: { name: 'test', version: '1' } });
if (init.result?.serverInfo?.name !== 'hueloop' || !init.result.capabilities.tools) fail('initialize');
ok('initialize');
srv.stdin.write(`${JSON.stringify({ jsonrpc: '2.0', method: 'notifications/initialized' })}\n`);
const list = await rpc('tools/list', {});
const names = list.result.tools.map((t) => t.name);
for (const n of ['hueloop_status', 'hueloop_add_background', 'hueloop_change_background', 'hueloop_find_backgrounds']) if (!names.includes(n)) fail(`tools/list lacks ${n}`);
ok(`tools/list: ${names.join(', ')}`);

const none = await rpc('tools/call', { name: 'hueloop_status', arguments: {} });
if (!none.result?.isError || !/panel isn’t open/.test(none.result.content[0].text)) fail(`no panel: ${JSON.stringify(none)}`);
ok('no panel: says to open it');

const evil = await connectAs('https://evil.example');
if (evil.status === 101) fail('a website was let in');
ok(`a website is turned away (${evil.status})`);

const panel = await connectAs('file://');
if (panel.status !== 101) fail(`the panel couldn't connect (${panel.status})`);
readFrames(panel.socket, (text) => {
  const m = JSON.parse(text);
  const result = /^add/.test(m.op) ? { comp: 'Main title', layer: 'Hueloop · Aurora', brief: 'BRIEF TEXT' } : { echo: m.op, args: m.args };
  panel.socket.write(clientFrame(JSON.stringify({ re: m.id, ok: true, result })));
});
// The panel brings its own tool list (from the site): Claude is told, and the new tool works.
const panelTools = [...list.result.tools.map((t) => ({ ...t, op: t.name.replace('hueloop_', ''), wait: 30 })), { name: 'hueloop_brand_kit', op: 'brand_kit', wait: 10, description: 'A tool only the newer panel has.', inputSchema: { type: 'object', properties: {} } }];
panel.socket.write(clientFrame(JSON.stringify({ type: 'hello', app: 'after-effects', version: 'test', tools: panelTools })));
await new Promise((r) => setTimeout(r, 300));
if (!notes.includes('notifications/tools/list_changed')) fail('Claude wasn’t told the tools changed');
const list2 = await rpc('tools/list', {});
if (!list2.result.tools.some((t) => t.name === 'hueloop_brand_kit')) fail('the panel’s new tool isn’t listed');
const kit = await rpc('tools/call', { name: 'hueloop_brand_kit', arguments: {} });
if (JSON.parse(kit.result.content[0].text).echo !== 'brand_kit') fail(`the new tool: ${JSON.stringify(kit)}`);
ok('tools from the panel: Claude is told, and a new one works');
const found = await rpc('tools/call', { name: 'hueloop_find_backgrounds', arguments: { query: 'blue glass', limit: 3 } });
const body = JSON.parse(found.result.content[0].text);
if (found.result.isError || body.echo !== 'find_backgrounds' || body.args.query !== 'blue glass') fail(`find: ${JSON.stringify(found)}`);
ok('a tool call goes to the panel and its answer comes back');
const added = await rpc('tools/call', { name: 'hueloop_add_background', arguments: { preset: 'aurora', colors: ['#000000', '#ffffff'] } });
if (added.result.content.length !== 2 || !/BRIEF TEXT/.test(added.result.content[1].text)) fail(`add: ${JSON.stringify(added)}`);
ok('add: the result and the brief come back separately');

// A second panel, in Premiere Pro: both stay connected, and each call goes to the app it names.
const ppro = await connectAs('file://');
readFrames(ppro.socket, (text) => {
  const m = JSON.parse(text);
  ppro.socket.write(clientFrame(JSON.stringify({ re: m.id, ok: true, result: { from: 'premiere', echo: m.op } })));
});
ppro.socket.write(clientFrame(JSON.stringify({ type: 'hello', app: 'premiere-pro', version: 'test', tools: panelTools })));
await new Promise((r) => setTimeout(r, 300));
const both = await rpc('tools/call', { name: 'hueloop_status', arguments: {} });
const bothBody = JSON.parse(both.result.content[0].text);
if (both.result.isError || bothBody.apps?.length !== 2 || !bothBody.apps.some((a) => a.app === 'Premiere Pro') || !bothBody.apps.some((a) => a.app === 'After Effects')) fail(`status with both: ${JSON.stringify(both)}`);
ok('both apps open: status answers for each');
const which = await rpc('tools/call', { name: 'hueloop_add_background', arguments: { preset: 'aurora' } });
if (!which.result.isError || !/both After Effects and Premiere Pro/.test(which.result.content[0].text)) fail(`no app named: ${JSON.stringify(which)}`);
ok('both open, no app named and no work seen yet: Claude is asked to say which');
// The person works in Premiere Pro: calls that don't name an app go there, and status says so.
ppro.socket.write(clientFrame(JSON.stringify({ type: 'active', at: Date.now() })));
await new Promise((r) => setTimeout(r, 200));
const toWorked = await rpc('tools/call', { name: 'hueloop_add_background', arguments: { preset: 'aurora' } });
if (toWorked.result.isError || JSON.parse(toWorked.result.content[0].text).from !== 'premiere') fail(`not to the app worked in: ${JSON.stringify(toWorked)}`);
const said = JSON.parse((await rpc('tools/call', { name: 'hueloop_status', arguments: {} })).result.content[0].text);
if (said.workingIn !== 'Premiere Pro' || !/working in Premiere Pro/.test(said.note)) fail(`status didn’t say where: ${JSON.stringify(said)}`);
ok('both open: a call that names no app goes to the one worked in last (Premiere Pro), and status says so');
panel.socket.write(clientFrame(JSON.stringify({ type: 'active', at: Date.now() })));
await new Promise((r) => setTimeout(r, 200));
const backToAe = await rpc('tools/call', { name: 'hueloop_find_backgrounds', arguments: { query: 'teal' } });
if (JSON.parse(backToAe.result.content[0].text).from === 'premiere') fail('didn’t follow the person back to After Effects');
ok('back in After Effects: calls follow');
const toPr = await rpc('tools/call', { name: 'hueloop_find_backgrounds', arguments: { query: 'teal', app: 'premiere-pro' } });
const toAe = await rpc('tools/call', { name: 'hueloop_find_backgrounds', arguments: { query: 'teal', app: 'after-effects' } });
if (JSON.parse(toPr.result.content[0].text).from !== 'premiere' || JSON.parse(toAe.result.content[0].text).from === 'premiere') fail('calls didn’t go to the app they named');
ok('each call goes to the app it names');
const listed = (await rpc('tools/list', {})).result.tools;
if (!listed.every((t) => t.inputSchema.properties.app)) fail('the tools can’t name the app');
ok('every tool can name the app');
ppro.socket.destroy();
await new Promise((r) => setTimeout(r, 300));
const onlyAe = await rpc('tools/call', { name: 'hueloop_find_backgrounds', arguments: { query: 'teal' } });
if (onlyAe.result.isError) fail(`after Premiere Pro closed: ${JSON.stringify(onlyAe)}`);
ok('Premiere Pro closed: After Effects’ panel answers alone again');
panel.socket.destroy();
srv.kill();
console.log('the connector works');
process.exit(0);
