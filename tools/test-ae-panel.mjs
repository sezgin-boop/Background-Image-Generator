// The After Effects panel, end to end, without After Effects: the installed panel page
// (integrations/after-effects/index.html) loads its code and its After Effects script from this
// site, as it does from hueloop.app, with a stand-in for After Effects in front (tools/ae-mock.js);
// Claude's requests go through the real connector (integrations/claude/server/index.js). Every
// deploy updates everyone's panel, so this runs on every pull request.
//
//   node tools/test-ae-panel.mjs        (after npx playwright install chromium, as for the smoke test)
//   NO_H264=1 node tools/test-ae-panel.mjs   as a browser that can't make H.264 (JPEG sequences)

import { chromium } from 'playwright';
import http from 'http';
import fs from 'fs';
import os from 'os';
import path from 'path';
import { spawn } from 'child_process';

const root = path.resolve(path.dirname(new URL(import.meta.url).pathname), '..');
const OUT = path.join(root, 'tools', 'smoke-results');
const TYPES = { '.html': 'text/html; charset=utf-8', '.js': 'text/javascript', '.jsx': 'text/plain', '.css': 'text/css', '.json': 'application/json', '.png': 'image/png', '.webp': 'image/webp', '.jpg': 'image/jpeg', '.svg': 'image/svg+xml', '.woff2': 'font/woff2' };
// A design sent from the Studio (Send to After Effects): the account says who is signed in, and
// send/ae hands over a still design, compressed as the website does (deflate-raw), once it is set.
let sentDesign = null;
let signedIn = false; // (only for that step: signed in, the panel counts backgrounds on the server)
let guest = false; // accounts on and nobody signed in (the sign-in step)
const web = http.createServer((q, r) => {
  if (guest && q.url.startsWith('/api/account/me')) {
    r.writeHead(200, { 'Content-Type': 'application/json' });
    return r.end(JSON.stringify({ ok: true, signedIn: false }));
  }
  if (signedIn && q.url.startsWith('/api/account/me')) {
    r.writeHead(200, { 'Content-Type': 'application/json' });
    return r.end(JSON.stringify({ ok: true, signedIn: true, email: 'test@example.com', plan: 'free' }));
  }
  if (q.url.startsWith('/api/account/send/ae')) {
    const after = Number(new URL(q.url, 'http://x').searchParams.get('after')) || 0;
    r.writeHead(200, { 'Content-Type': 'application/json' });
    return r.end(JSON.stringify({ ok: true, send: sentDesign && sentDesign.sent > after ? sentDesign : null }));
  }
  if (q.url.startsWith('/api/')) {
    r.writeHead(404, { 'Content-Type': 'text/plain' });
    return r.end('no');
  }
  const c = decodeURIComponent(q.url.split('?')[0]);
  const p = path.join(root, c);
  const f = !c.includes('..') && [p, `${p}.html`, path.join(p, 'index.html')].find((x) => fs.existsSync(x) && fs.statSync(x).isFile());
  if (!f) {
    r.writeHead(404);
    return r.end();
  }
  // As _headers says for the panel's live code: any page (the panel is a local file) may fetch it.
  const live = c.startsWith('/integrations/after-effects/live/');
  r.writeHead(200, { 'Content-Type': TYPES[path.extname(f)] || 'application/octet-stream', ...(live ? { 'Access-Control-Allow-Origin': '*', 'Cache-Control': 'no-cache' } : {}) });
  fs.createReadStream(f).pipe(r);
});
await new Promise((r) => web.listen(0, '127.0.0.1', r));
const BASE = `http://127.0.0.1:${web.address().port}`;
const PORT = 46000 + Math.floor(Math.random() * 900);

// The panel as installed: its one page, pointed at this site and this connector, after the mock.
const dir = fs.mkdtempSync(path.join(os.tmpdir(), 'hueloop-ae-'));
fs.copyFileSync(path.join(root, 'tools/ae-mock.js'), path.join(dir, 'ae-mock.js'));
const shell = fs.readFileSync(path.join(root, 'integrations/after-effects/index.html'), 'utf8');
if (!shell.includes("window.HUELOOP_SITE = 'https://hueloop.app';")) throw new Error('index.html no longer names the site the way this test expects');
fs.writeFileSync(path.join(dir, 'index.html'), shell
  .replace("window.HUELOOP_SITE = 'https://hueloop.app';", `window.HUELOOP_SITE = '${BASE}'; window.HUELOOP_CONNECTOR = 'ws://127.0.0.1:${PORT}/hueloop';`)
  .replace('<script>', '<script src="ae-mock.js"></script>\n  <script>'));

// The connector, as Claude runs it, and an MCP client in place of Claude.
const srv = spawn(process.execPath, [path.join(root, 'integrations/claude/server/index.js')], { env: { ...process.env, HUELOOP_PORT: String(PORT) }, stdio: ['pipe', 'pipe', 'ignore'] });
let buf = '';
const replies = new Map();
let seq = 0;
srv.stdout.on('data', (d) => {
  buf += d;
  let i;
  while ((i = buf.indexOf('\n')) >= 0) {
    const m = JSON.parse(buf.slice(0, i));
    buf = buf.slice(i + 1);
    if (m.id) replies.get(m.id)?.(m);
  }
});
const rpc = (method, params) => new Promise((res) => {
  const id = ++seq;
  replies.set(id, res);
  srv.stdin.write(`${JSON.stringify({ jsonrpc: '2.0', id, method, params })}\n`);
});
const call = async (name, args = {}) => {
  const t0 = Date.now();
  const r = (await rpc('tools/call', { name, arguments: args })).result;
  console.log(`      ${name} ${JSON.stringify(args)} · ${((Date.now() - t0) / 1000).toFixed(0)} s${r.isError ? ` · error: ${r.content[0].text.slice(0, 160)}` : ''}`);
  return { ...r, json: r.isError ? null : JSON.parse(r.content[0].text) };
};
await rpc('initialize', { protocolVersion: '2025-06-18', capabilities: {}, clientInfo: { name: 'test', version: '1' } });
srv.stdin.write(`${JSON.stringify({ jsonrpc: '2.0', method: 'notifications/initialized' })}\n`);

const exe = ['/opt/pw-browsers/chromium', process.env.CHROMIUM_PATH].find((p) => p && fs.existsSync(p) && fs.statSync(p).isFile());
const browser = await chromium.launch({ ...(exe ? { executablePath: exe } : {}), args: ['--use-gl=angle', '--use-angle=swiftshader', '--enable-unsafe-swiftshader', '--ignore-gpu-blocklist'] });
const ctx = await browser.newContext({ viewport: { width: 360, height: 900 } });
// These tests add more backgrounds than the free plan's daily allowance (3): its count in the
// browser (no accounts here) always reads as a fresh day. The allowance isn't what they check.
await ctx.addInitScript(() => {
  const get = Storage.prototype.getItem;
  Storage.prototype.getItem = function (k) {
    return /^hueloop:usage/.test(k) ? null : get.call(this, k);
  };
});
await ctx.grantPermissions(['clipboard-read', 'clipboard-write'], { origin: BASE });
// NO_H264=1: as a browser without an H.264 encoder (the way CI's Chromium is).
if (process.env.NO_H264) await ctx.addInitScript(() => { delete window.VideoEncoder; });
// As the panels' own Chromium (88–99): DecompressionStream has no 'deflate-raw' (it came in 103).
await ctx.addInitScript(() => {
  const D = window.DecompressionStream;
  if (D) window.DecompressionStream = function (f) { if (f === 'deflate-raw') throw new TypeError('Unsupported compression format'); return new D(f); };
});
const page = await ctx.newPage();
const errors = [];
page.on('pageerror', (e) => errors.push(e.message));
page.on('console', (m) => {
  if (m.type() === 'error' && !/Failed to load resource|WebSocket|clipboard/i.test(m.text())) errors.push(m.text());
});
let failed = 0;
const check = (c, m) => {
  console.log(`${c ? 'ok  ' : 'FAIL'}  ${m}`);
  if (!c) failed++;
};
const ae = () => page.evaluate(() => ({
  layers: window.__comp.layers.list.map((l) => ({ name: l.name, src: l.source.file, w: l.source.width, scale: l.property('ADBE Transform Group').property('ADBE Scale').value[0], loop: l.source.mainSource.loop, fps: l.source.mainSource.conformFrameRate, in: l.inPoint, out: l.outPoint, start: l.startTime })),
  swapped: window.__swapped, deleted: window.__deleted || [], undo: window.__undo, files: Object.keys(window.__files),
}));

try {
  await page.goto(`file://${dir}/index.html`);
  const fr = page.frameLocator('#app');
  await fr.locator('#insert:has-text("Add to comp")').waitFor({ timeout: 90000 });
  check(true, 'the installed page loaded the panel’s code and its After Effects script from the site');
  check(!(await fr.locator('.pl-update').count()), 'an up-to-date panel isn’t asked to reinstall');
  // A tall, narrow panel: the bar between the preview and the presets drags the presets bigger,
  // keeps the Add button in reach and the preview no smaller than a third of the panel's height
  // (it used to shrink to a strip), and a click puts it back (another makes the presets big).
  {
    const bodyH = () => fr.locator('#body').evaluate((el) => el.getBoundingClientRect().height);
    const h0 = await bodyH();
    const bar = await fr.locator('#split').boundingBox();
    await page.mouse.move(bar.x + bar.width / 2, bar.y + bar.height / 2);
    await page.mouse.down();
    for (let i = 1; i <= 8; i++) await page.mouse.move(bar.x + bar.width / 2, bar.y + bar.height / 2 - 40 * i);
    await page.mouse.up();
    await page.waitForTimeout(300);
    const h1 = await bodyH();
    const btn = await fr.locator('#insert').boundingBox();
    const tabs = await fr.locator('.pl-tabs').boundingBox();
    // (As tall as the panel's width allows, or a third of its height: whichever is less.)
    const pv = await fr.locator('#preview').evaluate((el) => {
      const r = el.getBoundingClientRect();
      const box = el.parentElement;
      const cs = getComputedStyle(box);
      const full = (box.clientWidth - parseFloat(cs.paddingLeft) - parseFloat(cs.paddingRight) - 2) * (r.height / r.width);
      return { h: r.height, floor: Math.min(full, Math.max(150, innerHeight * 0.33)) - 2 };
    });
    const pvH = pv.h;
    const floor = pv.floor;
    check(h1 > h0 + 40 && btn && btn.y + btn.height <= tabs.y + 1, `the bar drags the presets bigger (${Math.round(h0)} → ${Math.round(h1)} px), Add to comp still in view`);
    check(pvH >= floor, `and the preview stays big (${Math.round(pvH)} px high, at least ${Math.round(floor)})`);
    await fr.locator('#split').click();
    await page.waitForTimeout(300);
    check(Math.abs((await bodyH()) - h0) < 2, 'a click on the bar puts it back');
    await fr.locator('#split').click();
    await page.waitForTimeout(300);
    check((await bodyH()) > h0 + 40, 'another click makes the presets big');
    await fr.locator('#split').click();
    await page.waitForTimeout(300);
  }
  // Browsers without an H.264 encoder (Playwright's own Chromium) make JPEG sequences instead, with
  // no quick version first: both ways are checked, whichever this browser does.
  const avc = await page.evaluate(async () => typeof VideoEncoder === 'function' && (await VideoEncoder.isConfigSupported({ codec: 'avc1.42e01f', width: 640, height: 360, bitrate: 2e6, framerate: 10 })).supported);
  console.log(`      this browser makes ${avc ? 'H.264 MP4 (quick version, then full quality)' : 'JPEG sequences (no H.264 encoder)'}`);

  // By hand: Add to comp, then the brief.
  await fr.locator('.pl-cz-slider').count();
  await fr.locator('.pl-tab[data-tab="customize"]').click();
  await fr.locator('.pl-cz-slider', { hasText: 'Loop length' }).locator('input').fill('3');
  await fr.locator('#insert').click();
  await fr.locator('#toast', { hasText: /Full quality is in|Added to Main title/ }).waitFor({ timeout: 600000 });
  let s = await ae();
  check(s.layers.length === 1 && s.layers[0].name.startsWith('Hueloop · '), `Add to comp: a layer in Main title (${s.layers[0]?.name})`);
  await fr.locator('.pl-after button:has-text("Copy brief")').waitFor({ timeout: 600000 });
  if (avc) await page.waitForFunction(() => !!window.__swapped, null, { timeout: 600000 });
  else await fr.locator('#insert:has-text("Add to comp")').waitFor({ timeout: 600000 });

  // Claude.
  let r = await call('hueloop_status');
  check(!r.isError && r.json.activeComp === 'Main title' && r.json.panelVersion, 'Claude: status (the panel connected to the connector)');
  const tools = (await rpc('tools/list', {})).result.tools.map((t) => t.name);
  check(tools.includes('hueloop_change_background'), 'Claude: the panel’s tools are listed');
  r = await call('hueloop_find_backgrounds', { query: 'blue', limit: 3 });
  check(r.json?.backgrounds?.length === 3, 'Claude: find backgrounds');
  r = await call('hueloop_background_options', { preset: 'phantom-arc' });
  check(r.json?.settings?.some((x) => x.setting === 'Grain') && r.json.colorLooks.length > 5, 'Claude: options include general settings and color looks');
  const look = r.json.colorLooks[3];
  r = await call('hueloop_add_background', { preset: 'phantom-arc', colors: ['#0b1d3a', '#1e6091', '#f2a65a'], loop_seconds: 4, name: 'Brand Arc' });
  check(!r.isError && r.json.layer === 'Hueloop · Brand Arc' && (avc ? /quick/.test(r.json.quality) : r.json.quality === 'full'), `Claude: add puts it in (${r.json?.quality})`);
  check(/#0B1D3A/i.test(r.content[1]?.text || '') && /#F2A65A/i.test(r.content[1]?.text || ''), 'Claude: brand colors are exact, and the brief has them');
  s = await ae();
  if (avc) {
    const draft = s.layers.find((l) => /-draft\.mp4$/.test(l.src));
    check(draft && Math.abs(draft.scale - (800 / draft.w) * 100) < 0.01, `the quick version covers the comp (${draft?.scale}%)`);
    await page.waitForFunction(() => window.__comp.layers.list.every((l) => !/-draft\.mp4$/.test(l.source.file)), null, { timeout: 600000 });
    s = await ae();
  }
  const arc = s.layers.find((l) => l.name === 'Hueloop · Brand Arc');
  check(arc && arc.w === 800 && Math.abs(arc.scale - 100) < 0.01, `${avc ? 'full quality replaced it' : 'the image sequence is in'} at the comp’s size (${arc?.scale}%)`);
  if (avc) check(s.deleted.some((f) => /-draft\.mp4$/.test(f)), 'the quick version’s file was removed');
  else check(/_00000\.jpg$/.test(arc?.src || ''), 'a JPEG sequence was imported');
  check(arc?.fps === 10 && arc.loop >= 100, `conformed to 10 fps, looping ${arc?.loop}×`);
  r = await call('hueloop_add_background', { comp: 'main', preset: 'phantom-arc', colors: ['#0b1d3a', '#1e6091', '#f2a65a'], loop_seconds: 4, name: 'Brand Arc' });
  check(!r.isError && /made before/.test(r.json.quality), 'Claude: the same background again goes in without rendering');
  r = await call('hueloop_change_background', { comp: 'Main title' });
  check(r.isError && /several Hueloop backgrounds/.test(r.content[0].text), 'Claude: change asks which layer when there are several');
  r = await call('hueloop_change_background', { comp: 'Main title', layer: '1', colors: look, settings: { 'Loop length': 3, Grain: 0.1 } });
  check(!r.isError && r.json.replaced, `Claude: change recolors layer 1 (“${look}”), 3 s loop, grain`);
  s = await ae();
  check(s.layers.length === 3, 'Claude: change keeps the number of layers');
  r = await call('hueloop_change_background', { comp: 'Main title', layer: '1', settings: { Nonsense: 3 } });
  check(r.isError && /no setting called "Nonsense"/.test(r.content[0].text), 'Claude: an unknown setting is named back');
  r = await call('hueloop_add_background', { describe: 'calm ocean at dusk' });
  check(r.isError && /sign-in|switched on/.test(r.content[0].text), 'Claude: describe without a sign-in says what to do');
  r = await call('hueloop_add_background', { new_comp: { name: 'Teaser', width: 640, height: 360, fps: 10, duration: 6 }, preset: 'aurora', loop_seconds: 3 });
  check(!r.isError && r.json.comp === 'Teaser' && r.json.quality === 'full', 'Claude: a new small comp, no quick version needed');
  if (!avc) {
    s = await ae();
    check(s.files.filter((f) => f.endsWith('.jpg')).length > 30, 'the sequences’ frames were all saved');
  }
  r = await call('hueloop_list_comps');
  check(r.json?.comps?.length === 2 && r.json.comps.find((c) => c.name === 'Teaser')?.hueloopLayers.length === 1, 'Claude: list comps with their Hueloop layers');
  // A still image instead of a loop: one PNG, held for the comp's length.
  await fr.locator('.seg-btn', { hasText: 'Still image' }).click();
  await fr.locator('#insert:has-text("still")').click();
  await fr.locator('#toast', { hasText: /Still added to/ }).waitFor({ timeout: 120000 });
  s = await ae();
  check(s.files.some((f) => /-image\.png$/.test(f)), 'Still image: a PNG saved and added to the comp');
  await fr.locator('.seg-btn', { hasText: 'Video loop' }).click();

  // Just a stretch of the comp. A clip from 4 to 9 s, selected: the length is chosen for you (its
  // time), and the background goes right above it, from 4 to 9 s.
  await page.evaluate(() => { app.project.activeItem = window.__comp; const l = window.__clipLayer('interview.mov', 4, 9); window.__comp.selectedLayers = [l]; window.__comp.time = 6; });
  await fr.locator('.pl-span option[value="picked"]:not([disabled])', { hasText: '0:04–0:09' }).waitFor({ state: 'attached', timeout: 10000 });
  await fr.locator('.pl-span-note', { hasText: 'interview.mov' }).waitFor({ timeout: 10000 }).catch(() => {});
  check((await fr.locator('.pl-span').inputValue()) === 'picked' && /interview\.mov/.test(await fr.locator('.pl-span-note').textContent()), 'a layer selected: its time is chosen for you, and said so');
  await fr.locator('#insert').click();
  await fr.locator('#toast', { hasText: /(Added to|Full quality is in) Main title/ }).waitFor({ timeout: 600000 });
  await fr.locator('#insert:not(.busy)').waitFor({ timeout: 600000 });
  s = await ae();
  let iv = s.layers.findIndex((l) => l.name === 'interview.mov');
  let bgl = s.layers[iv - 1];
  check(iv > 0 && /^Hueloop · /.test(bgl.name) && bgl.in === 4 && bgl.out === 9 && bgl.start === 4, `Selected layer: right above it, from 0:04 to 0:09, the loop starting there (${JSON.stringify(bgl && [bgl.name, bgl.in, bgl.out, bgl.start])})`);

  // Nothing selected, a work area from 12 to 16 s: chosen for you, at the bottom, as a still.
  await page.evaluate(() => { window.__comp.selectedLayers = []; window.__comp.workAreaStart = 12; window.__comp.workAreaDuration = 4; });
  await fr.locator('.pl-span option[value="marks"]:not([disabled])', { hasText: '0:12–0:16' }).waitFor({ state: 'attached', timeout: 10000 });
  check((await fr.locator('.pl-span').inputValue()) === 'marks', 'a work area set: it’s chosen for you');
  await fr.locator('.seg-btn', { hasText: 'Still image' }).click();
  await fr.locator('#insert:has-text("still")').click();
  await fr.locator('#toast', { hasText: /Still added to/ }).waitFor({ timeout: 120000 });
  s = await ae();
  bgl = s.layers.at(-1);
  check(/^Hueloop · /.test(bgl.name) && bgl.in === 12 && bgl.out === 16, `Work area: the bottom layer, from 0:12 to 0:16 (${JSON.stringify([bgl.name, bgl.in, bgl.out])})`);

  // From the playhead: 6 s, to the end of the clip under it (9 s).
  await fr.locator('.pl-span').selectOption('playhead');
  check(/0:06–0:09/.test(await fr.locator('.pl-span option[value="playhead"]').textContent()), 'From the playhead: to the end of the clip under it');
  const count = (await ae()).layers.length;
  await fr.locator('#insert:has-text("still")').click();
  await page.waitForFunction((n) => window.__comp.layers.list.length > n, count, { timeout: 120000 });
  s = await ae();
  bgl = s.layers.at(-1);
  check(bgl.in === 6 && bgl.out === 9, `From the playhead: from 0:06 to 0:09 (${JSON.stringify([bgl.in, bgl.out])})`);
  await fr.locator('.seg-btn', { hasText: 'Video loop' }).click();
  await page.evaluate(() => { window.__comp.workAreaStart = 0; window.__comp.workAreaDuration = 30; });
  s = await ae();
  check(s.undo === 0, 'every undo group was closed');

  // Nobody signed in (accounts on): Add asks to sign in first, and nothing goes into the comp.
  guest = true;
  await page.reload();
  await fr.locator('#insert:has-text("Add to comp")').waitFor({ timeout: 90000 });
  const before = (await ae()).layers.length;
  await fr.locator('#insert').click();
  await fr.locator('text=Sign in to add backgrounds').first().waitFor({ timeout: 30000 });
  await page.waitForTimeout(1500);
  check((await ae()).layers.length === before, 'not signed in: Add asks to sign in, and nothing goes into the comp');
  guest = false;

  // Send to After Effects from the Studio: a still design, compressed as the website does it, opens
  // in the panel (which can't unpack 'deflate-raw' itself), as a still image, and holds still.
  const { encodeShare, defaultState, clone } = await import(path.join(root, 'js/state.js'));
  const { SCENE_PRESETS } = await import(path.join(root, 'js/presets.js'));
  const stillDesign = { ...clone(SCENE_PRESETS.find((p) => p.id === 'aurora').state), output: 'still', name: 'Sent Still' };
  const data = await encodeShare(stillDesign);
  check(data.startsWith('s='), 'the Studio’s design is compressed (deflate-raw)');
  sentDesign = { name: 'Sent Still', data, sent: Date.now() + 1000 };
  // Signed in (the panel opened again, as after signing in): it looks for sent designs at once.
  signedIn = true;
  await page.reload();
  await fr.locator('#insert:has-text("Add to comp")').waitFor({ timeout: 90000 });
  await fr.locator('#toast', { hasText: /From the Studio: Sent Still/ }).waitFor({ timeout: 70000 });
  check(true, 'a design sent from the Studio opened in the panel, which unpacked it itself');
  check((await fr.locator('.seg-btn.active', { hasText: 'Still image' }).count()) === 1, 'a still from the Studio switches the panel to Still image');
  const pic = () => fr.locator('#preview canvas').first().screenshot().then((b) => b.toString('base64'));
  const p1 = await pic();
  await page.waitForTimeout(1500);
  check(p1 === (await pic()), 'with Still image, the preview holds still (the first frame)');
  await fr.locator('.seg-btn', { hasText: 'Video loop' }).click();
  const p2 = await pic();
  await page.waitForTimeout(1500);
  check(p2 !== (await pic()), 'with Video loop, the preview moves again');
  // A design pasted from the website (the Saved tab) unpacks the same way.
  const { decodeShare } = await import(path.join(root, 'js/state.js'));
  check((await decodeShare(data)).name === 'Sent Still', 'the same link decodes outside the panel too');
  check(!errors.length, `no errors on the page${errors.length ? `: ${errors.join(' | ')}` : ''}`);
  if (failed) {
    fs.mkdirSync(OUT, { recursive: true });
    await page.screenshot({ path: path.join(OUT, 'after-effects-panel.png') });
  }
} catch (e) {
  failed++;
  console.log(`FAIL  ${e.message.split('\n')[0]}`);
  fs.mkdirSync(OUT, { recursive: true });
  await page.screenshot({ path: path.join(OUT, 'after-effects-panel.png') }).catch(() => {});
} finally {
  await browser.close();
  web.close();
  srv.kill();
  fs.rmSync(dir, { recursive: true, force: true });
}
console.log(failed ? `\n${failed} failed` : '\nthe After Effects panel works');
process.exit(failed ? 1 : 0);
