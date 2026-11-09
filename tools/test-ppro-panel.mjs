// The Hueloop panel in Premiere Pro, end to end, without Premiere Pro: the installed panel page
// (integrations/after-effects/index.html, the same as in After Effects) loads its code and its Premiere
// Pro script (live/hueloop-ppro.jsx) from this site, with a stand-in for Premiere Pro in front
// (tools/ppro-mock.js). Every deploy updates everyone's panel, so this runs on every pull request.
//
//   node tools/test-ppro-panel.mjs        (after npx playwright install chromium, as for the smoke test)
//   NO_H264=1 node tools/test-ppro-panel.mjs   as a browser that can't make H.264 (JPEG frames)

import { chromium } from 'playwright';
import http from 'http';
import fs from 'fs';
import os from 'os';
import path from 'path';
import { spawn } from 'child_process';

const root = path.resolve(path.dirname(new URL(import.meta.url).pathname), '..');
const TYPES = { '.html': 'text/html; charset=utf-8', '.js': 'text/javascript', '.jsx': 'text/plain', '.css': 'text/css', '.json': 'application/json', '.png': 'image/png', '.webp': 'image/webp', '.jpg': 'image/jpeg', '.svg': 'image/svg+xml', '.woff2': 'font/woff2' };
const web = http.createServer((q, r) => {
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
  const live = c.startsWith('/integrations/after-effects/live/');
  r.writeHead(200, { 'Content-Type': TYPES[path.extname(f)] || 'application/octet-stream', ...(live ? { 'Access-Control-Allow-Origin': '*', 'Cache-Control': 'no-cache' } : {}) });
  fs.createReadStream(f).pipe(r);
});
await new Promise((r) => web.listen(0, '127.0.0.1', r));
const BASE = `http://127.0.0.1:${web.address().port}`;
const PORT = 46000 + Math.floor(Math.random() * 900);

// The panel as installed, pointed at this site, after the stand-in for Premiere Pro.
const dir = fs.mkdtempSync(path.join(os.tmpdir(), 'hueloop-ppro-'));
fs.copyFileSync(path.join(root, 'tools/ppro-mock.js'), path.join(dir, 'ppro-mock.js'));
const shell = fs.readFileSync(path.join(root, 'integrations/after-effects/index.html'), 'utf8');
fs.writeFileSync(path.join(dir, 'index.html'), shell
  .replace("window.HUELOOP_SITE = 'https://hueloop.app';", `window.HUELOOP_SITE = '${BASE}'; window.HUELOOP_CONNECTOR = 'ws://127.0.0.1:${PORT}/hueloop';`)
  .replace('<script>', '<script src="ppro-mock.js"></script>\n  <script>'));

// The Claude connector, as the Claude app runs it, and an MCP client in place of Claude.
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
const ctx = await browser.newContext({ viewport: { width: 380, height: 900 } });
// These tests add more backgrounds than the free plan's daily allowance (3): its count in the
// browser (no accounts here) always reads as a fresh day. The allowance isn't what they check.
await ctx.addInitScript(() => {
  const get = Storage.prototype.getItem;
  Storage.prototype.getItem = function (k) {
    return /^hueloop:usage/.test(k) ? null : get.call(this, k);
  };
});
// NO_H264=1: as a browser without an H.264 encoder (the way CI's Chromium is): JPEG frames.
if (process.env.NO_H264) await ctx.addInitScript(() => { delete window.VideoEncoder; });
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
const TICKS = 254016000000;
/** The video tracks of a sequence: per track, its clips (item name, start and end in seconds, scale). */
const tracks = (which = '__seq') => page.evaluate((which) => {
  const s = which === 'active' ? window.app.project.activeSequence : window[which];
  return { name: s.name, w: s.frameSizeHorizontal, h: s.frameSizeVertical, tracks: s._tracks.map((t) => t._clips.map((c) => ({ item: c.projectItem.name, start: Number(c.start.ticks) / 254016000000, end: Number(c.end.ticks) / 254016000000, scale: c._scale.value }))) };
}, which);
const seamless = (clips) => clips.every((c, i) => i === 0 || Math.abs(c.start - clips[i - 1].end) < 1e-6);

try {
  await page.goto(`file://${dir}/index.html`);
  const fr = page.frameLocator('#app');
  await fr.locator('#insert:has-text("Add to sequence")').waitFor({ timeout: 90000 });
  check(true, 'the installed page loaded the panel’s code and its Premiere Pro script from the site');
  check((await fr.locator('#host-label').textContent()) === 'for Premiere Pro', 'it says it’s the panel for Premiere Pro');
  check(await fr.locator('.seg-btn', { hasText: 'Active sequence' }).count() === 1, 'sequences, not comps');
  check((await fr.locator('.pl-track').inputValue()) === '1', 'the first empty track (V2) is picked');
  check(/above V1/.test(await fr.locator('.pl-track-row').textContent()), 'it warns that V1’s clips are under it');

  // The presets open on the newest; after going through a lot of them, the mouse wheel still
  // scrolls the list: straight in, and handed over by the panel's own page (as on a Mac).
  const NEWEST = await fr.locator('.pl-card').first().getAttribute('data-id');
  const { NEW_PRESETS } = await import('../js/presets.js');
  check(NEWEST === NEW_PRESETS[0].id, `the presets open on the newest (${NEWEST})`);
  for (let i = 0; i < 14; i++) await fr.locator('.pl-card').nth(i).click();
  const list = fr.locator('#body');
  const top = () => list.evaluate((b) => b.scrollTop);
  const at = await list.boundingBox(); // the visible part of the list
  // As someone would: a moment after the last pick, then the wheel; it has 3 s to land (CI's
  // machines draw slowly).
  const moved = (from) => list.evaluate((b, from) => new Promise((done) => {
    const t0 = performance.now();
    const look = () => (b.scrollTop > from + 100 || performance.now() - t0 > 3000 ? done(b.scrollTop) : setTimeout(look, 50));
    look();
  }), from);
  await page.waitForTimeout(1000);
  await page.mouse.move(at.x + 40, at.y + 60);
  const y0 = await top();
  await page.mouse.wheel(0, 500);
  const y1 = await moved(y0);
  check(y1 > y0 + 100, `after picking 14 presets, the wheel scrolls the list (${y0} → ${y1} px)`);
  await page.evaluate(({ x, y }) => window.dispatchEvent(new WheelEvent('wheel', { clientX: x, clientY: y, deltaY: 400, cancelable: true })), { x: at.x + 40, y: at.y + 60 });
  const y2 = await moved(y1);
  check(y2 > y1 + 100, `and a wheel handed over by the panel’s page scrolls it too (${y1} → ${y2} px)`);
  await list.evaluate((b) => { b.scrollTop = 0; });
  await fr.locator('.pl-card').first().click();
  // Customize › Color: the preset's color variations, one click each.
  await fr.locator('.pl-tab[data-tab="customize"]').click();
  const chips = fr.locator('.pl-cz-vars .var-chip');
  check(await chips.count() >= 4, `Customize › Color has the color variations (${await chips.count()})`);
  await chips.nth(1).click();
  check(await fr.locator('.pl-cz-vars .var-chip.active').count() === 1 && !(await chips.first().getAttribute('class')).includes('active'), 'picking one recolors the design');
  check(await fr.locator('.pl-onecolor .var-chip').count() >= 6, `Customize › Color has looks from one color (${await fr.locator('.pl-onecolor .var-chip').count()})`);
  // Colors: every color story as a picture of this background in it, with its colors under it.
  await fr.locator('.pl-tab[data-tab="colors"]').click();
  // Colors: the website's palette cards, each strip drawn on a canvas in the color story's colors.
  const strips = await fr.locator('.pl-pal canvas.pl-pal-strip').evaluateAll((cs) => cs.map((c) => {
    const d = c.getContext('2d').getImageData(0, 0, c.width, c.height).data;
    let lit = 0;
    for (let i = 0; i < d.length; i += 4) lit += d[i + 3] > 200 && d[i] + d[i + 1] + d[i + 2] > 30 ? 1 : 0;
    return lit / (d.length / 4);
  }));
  check(strips.length > 5 && strips.slice(1).every((f) => f > 0.5), `Colors shows each color story as a card with a strip of its colors (${strips.length} cards)`);
  await fr.locator('.pl-pal').nth(2).click();
  check(await fr.locator('.pl-pal.active').count() === 1 && (await fr.locator('.pl-pal').nth(2).getAttribute('class')).includes('active'), 'the color story picked is marked');
  // Your color: one color, and looks built around it for this background.
  await fr.locator('.pl-chips .filter-chip', { hasText: 'Your color' }).click();
  check(await fr.locator('.onecolor-pick input[type="color"]').count() === 1 && await fr.locator('.pl-pal').count() >= 7, `Colors › Your color: a color to pick and looks built around it (${await fr.locator('.pl-pal').count() - 1})`);
  await fr.locator('.pl-pal').nth(1).click();
  check((await fr.locator('.pl-pal').nth(1).getAttribute('class')).includes('active'), 'picking one recolors the background');
  await fr.locator('.pl-chips .filter-chip', { hasText: 'Film looks' }).click();
  await fr.locator('.pl-tab[data-tab="presets"]').click();

  // A 3-second loop, added to the sequence: one clip on V2 from the start to the end (its file plays
  // the loop 10 times over). Without H.264 (JPEG frames): copies, end to end.
  await fr.locator('.pl-tab[data-tab="customize"]').click();
  await fr.locator('.pl-cz-slider', { hasText: 'Loop length' }).locator('input').fill('3');
  // Browsers that make H.264 lay a quick version first, then swap the full-quality loop into every copy.
  const avc = await page.evaluate(async () => typeof VideoEncoder === 'function' && (await VideoEncoder.isConfigSupported({ codec: 'avc1.42e01f', width: 640, height: 360, bitrate: 2e6, framerate: 10 })).supported);
  console.log(`      this browser makes ${avc ? 'H.264 MP4 (quick version, then full quality)' : 'JPEG frames (no H.264 encoder)'}`);
  const n = (copies) => (avc ? 1 : copies); // clips the loop takes
  await fr.locator('#insert').click();
  if (avc) {
    await fr.locator('#toast', { hasText: /Added in Main edit · finishing full quality/ }).waitFor({ timeout: 600000 });
    const q = await tracks();
    check(q.tracks[1].length === 1 && Math.abs(q.tracks[1][0].end - 30) < 1e-6 && q.tracks[1].every((c) => Math.abs(c.scale - 125) < 0.01), 'the quick version is laid at once, scaled up to fill (360p in a 450p sequence)');
    await page.waitForFunction(() => !!window.__swapped, null, { timeout: 600000 });
  } else await fr.locator('#toast', { hasText: /Added to Main edit · V2/ }).waitFor({ timeout: 600000 });
  await fr.locator('#insert:not(.busy)').waitFor({ timeout: 600000 });
  let s = await tracks();
  const v2 = s.tracks[1];
  check(v2.length === n(10) && seamless(v2) && v2[0].start === 0 && Math.abs(v2.at(-1).end - 30) < 1e-6, `Add to sequence: ${avc ? 'one clip, the 3 s loop 10 times over,' : '10 copies of the 3 s loop'} on V2 over the 30 s (${v2.length})`);
  check(s.tracks[0].length === 1 && s.tracks[0][0].item === 'interview.mov', 'the clip on V1 is untouched');
  check(v2.every((c) => Math.abs(c.scale - 100) < 0.01), avc ? 'full quality swapped in, back to 100%' : 'at the sequence’s own size: no scaling');
  // (A browser without an H.264 encoder, like CI's, saves JPEG frames, imported as one clip.)
  check(await page.evaluate(() => Object.keys(window.__files).some((f) => /^\/Users\/me\/Work\/Hueloop Backgrounds\/.*(-10x-loop\.mp4|_00000\.jpg)$/.test(f))), 'the loop is saved in “Hueloop Backgrounds” next to the project');

  // Select one of its clips: the panel knows it (from the design saved beside the loop) and replaces it.
  await page.evaluate(() => { window.__selection = [window.__seq._tracks[1]._clips.at(-1)]; });
  await fr.locator('.pl-edit-row', { hasText: 'is a Hueloop background' }).waitFor({ timeout: 10000 });
  check(true, 'a selected Hueloop clip is recognized');
  await fr.locator('#insert:has-text("Replace it")').waitFor({ timeout: 5000 });
  await fr.locator('.pl-tab[data-tab="presets"]').click();
  // (Searched for: the presets come a batch at a time, newest first, so it may not be in the first.)
  await fr.locator('input.pl-search[type="search"]').fill('moss');
  await fr.locator('.pl-card[data-id="grunge-moss"]').click();
  await fr.locator('input.pl-search[type="search"]').fill('');
  await fr.locator('.pl-tab[data-tab="customize"]').click();
  await fr.locator('.pl-cz-slider', { hasText: 'Loop length' }).locator('input').fill('3');
  await fr.locator('#insert').click();
  await fr.locator('#toast', { hasText: /Replaced in Main edit/ }).waitFor({ timeout: 600000 });
  await fr.locator('#insert:not(.busy)').waitFor({ timeout: 600000 });
  s = await tracks();
  check(s.tracks[1].length === n(10) && s.tracks[1].every((c) => /Moss Grunge/.test(c.item)) && seamless(s.tracks[1]) && Math.abs(s.tracks[1].at(-1).end - 30) < 1e-6, 'Replace it: the same stretch of V2, now Moss Grunge');
  await page.evaluate(() => { window.__selection = []; });

  // Claude, through the connector: the panel in Premiere Pro connects as "premiere-pro".
  let r = await call('hueloop_status');
  check(!r.isError && r.json.app === 'Premiere Pro' && r.json.activeComp === 'Main edit', 'Claude: status (the Premiere Pro panel connected)');
  const tools = (await rpc('tools/list', {})).result.tools;
  check(tools.find((t) => t.name === 'hueloop_add_background')?.inputSchema.properties.app && /sequence/.test(tools.find((t) => t.name === 'hueloop_add_background').description), 'Claude: the tools speak of sequences, and can name the app');
  r = await call('hueloop_list_comps');
  const mainSeq = r.json?.comps?.find((c) => c.name === 'Main edit');
  check(mainSeq?.hueloopLayers.length === 1 && mainSeq.hueloopLayers[0].trackName === 'V2' && mainSeq.tracks.length === 3, 'Claude: list sequences, their tracks and the Hueloop loop on V2');
  // (A 4 s loop: 8 passes are 32 s, so it's cut to end with the sequence.)
  await page.evaluate(() => { window.__loopSecs = 4; });
  r = await call('hueloop_add_background', { preset: 'aurora', loop_seconds: 4, name: 'Brand Aurora' });
  await fr.locator('#insert:not(.busy)').waitFor({ timeout: 600000 });
  s = await tracks();
  check(!r.isError && r.json.comp === 'Main edit' && s.tracks[2].length === n(8) && seamless(s.tracks[2]) && Math.abs(s.tracks[2].at(-1).end - 30) < 1e-6 && s.tracks[2].every((c) => /Brand Aurora/.test(c.item)), `Claude: add lays it on the empty V3, ending with the sequence (${r.json?.quality})`);
  check(/already in the Premiere Pro project/.test(r.content[1]?.text || ''), 'Claude: the brief says where it is in Premiere Pro');
  r = await call('hueloop_add_background', { preset: 'aurora', track: 1 });
  check(r.isError && /has clips/.test(r.content[0].text), 'Claude: a track with clips is refused');
  await page.evaluate(() => { window.__loopSecs = 3; });
  r = await call('hueloop_change_background', { layer: 'Brand Aurora', colors: ['#0B1D3A', '#F2A65A'], loop_seconds: 3 });
  await fr.locator('#insert:not(.busy)').waitFor({ timeout: 600000 });
  s = await tracks();
  check(!r.isError && r.json.replaced && s.tracks[2].length === n(10) && seamless(s.tracks[2]) && Math.abs(s.tracks[2].at(-1).end - 30) < 1e-6 && s.tracks[1].every((c) => /Moss Grunge/.test(c.item)), 'Claude: change replaces the loop on V3 only, over the same stretch');

  // A still on a new track on top.
  await fr.locator('.seg-btn', { hasText: 'Still image' }).click();
  await fr.locator('.pl-track').selectOption('-1');
  await fr.locator('#insert:has-text("Add still to sequence")').click();
  await fr.locator('#toast', { hasText: /Still added to Main edit · V4/ }).waitFor({ timeout: 120000 });
  s = await tracks();
  check(s.tracks.length === 4 && s.tracks[3].length === 1 && Math.abs(s.tracks[3][0].end - 30) < 1e-6, 'Still image on a new track: one clip over the whole sequence (not 5 s ones)');
  await fr.locator('.seg-btn', { hasText: 'Video loop' }).click();

  // Just a stretch of the timeline. A title on a new V5 from 20 to 30 s; V1 to V4 are full.
  await page.evaluate(() => {
    const s = window.__seq;
    s._addTrack();
    s._tracks[4].overwriteClip(window.__footage('/Users/me/Work/title.mov', 10), window.__at(20));
    s._marks = [5, 15];
  });
  // In to Out (5 to 15 s): V5 is free there, so it's picked; the loop is cut to end at 15 s.
  await fr.locator('.pl-span option[value="marks"]:not([disabled])', { hasText: '0:05–0:15' }).waitFor({ state: 'attached', timeout: 10000 });
  await fr.locator('.pl-span').selectOption('marks');
  check((await fr.locator('.pl-track').inputValue()) === '4', 'In to Out: V5 is free there (its clip is later), so it’s picked');
  await fr.locator('#insert').click();
  await fr.locator('#toast', { hasText: /(Added to|Full quality is in) Main edit/ }).waitFor({ timeout: 600000 });
  await fr.locator('#insert:not(.busy)').waitFor({ timeout: 600000 });
  s = await tracks();
  let bg = s.tracks[4].filter((c) => /Hueloop/.test(c.item));
  check(bg.length === n(4) && seamless(bg) && Math.abs(bg[0].start - 5) < 1e-6 && Math.abs(bg.at(-1).end - 15) < 1e-6 && s.tracks[4].some((c) => c.item === 'title.mov' && c.start === 20 && c.end === 30),
    `In to Out: ${avc ? 'one clip' : 'copies'} from 0:05 to 0:15 on V5, the title after it untouched (${JSON.stringify(bg.map((c) => [c.start, c.end]))})`);

  // The selected clips' time: the title (20 to 30 s). V5 has it there, so a new track on top.
  await page.evaluate(() => { window.__selection = [window.__seq._tracks[4]._clips.find((c) => c.name === 'title.mov')]; });
  await fr.locator('.pl-span option[value="picked"]:not([disabled])', { hasText: '0:20–0:30' }).waitFor({ state: 'attached', timeout: 10000 });
  await fr.locator('.pl-span').selectOption('picked');
  check((await fr.locator('.pl-track').inputValue()) === '-1', 'Selected clips: every track has clips there, so a new track on top');
  await fr.locator('#insert').click();
  await fr.locator('#toast', { hasText: /(Added to|Full quality is in) Main edit/ }).waitFor({ timeout: 600000 });
  await fr.locator('#insert:not(.busy)').waitFor({ timeout: 600000 });
  await page.evaluate(() => { window.__selection = []; });
  // As a person would: the panel sees the selection go (it looks about once a second) before the
  // next choice is made.
  await page.waitForTimeout(2500);
  s = await tracks();
  check(s.tracks.length === 6 && s.tracks[5].length >= 1 && Math.abs(s.tracks[5][0].start - 20) < 1e-6 && Math.abs(s.tracks[5].at(-1).end - 30) < 1e-6, 'Selected clips: on a new V6, from 0:20 to 0:30, under the title’s time exactly');

  // Custom, as a still: from 0:16 for 3 s, in the gap on V5.
  await fr.locator('.seg-btn', { hasText: 'Still image' }).click();
  await fr.locator('.pl-span').selectOption('custom');
  await fr.locator('.pl-span-custom input[type="text"]').fill('0:16');
  await fr.locator('.pl-span-custom input[type="number"]').fill('3');
  check((await fr.locator('.pl-track').inputValue()) === '4', 'Custom: V5 is free from 0:16 to 0:19');
  await fr.locator('#insert:has-text("Add still to sequence")').click();
  await fr.locator('#toast', { hasText: /Still added to Main edit · V5/ }).waitFor({ timeout: 120000 });
  s = await tracks();
  const still = s.tracks[4].filter((c) => c.start === 16);
  check(still.length === 1 && Math.abs(still[0].end - 19) < 1e-6, 'Custom: a still from 0:16 to 0:19 on V5, one clip');
  await fr.locator('.seg-btn', { hasText: 'Video loop' }).click();
  await fr.locator('.pl-span').selectOption('all');

  // A clip selected: its time is chosen for you, said so, and it goes on a free track above it.
  await page.evaluate(() => { window.__selection = [window.__seq._tracks[4]._clips.find((c) => c.name === 'title.mov')]; });
  await fr.locator('.pl-span option[value="picked"]:not([disabled])', { hasText: '0:20–0:30' }).waitFor({ state: 'attached', timeout: 10000 });
  // The panel reads the selection from Premiere Pro every second or so.
  await fr.locator('.pl-span-note', { hasText: 'title.mov' }).waitFor({ timeout: 10000 }).catch(() => {});
  const pv = await fr.locator('.pl-span').inputValue();
  const pn = await fr.locator('.pl-span-note').textContent();
  check(pv === 'picked' && /title\.mov/.test(pn), `a clip selected: its time is chosen for you, and said so (${pv}: ${pn})`);
  check(Number(await fr.locator('.pl-track').inputValue()) === -1 || Number(await fr.locator('.pl-track').inputValue()) > 4, 'and the track is one above it (V5)');
  await page.evaluate(() => { window.__selection = []; });
  // From the playhead (0:21): to the end of the clip under it on the highest track (the title, 0:30).
  await page.evaluate(() => { window.__playhead = 21; });
  await fr.locator('.pl-span option[value="playhead"]', { hasText: '0:21–0:30' }).waitFor({ state: 'attached', timeout: 10000 });
  await fr.locator('.pl-span').selectOption('playhead');
  check((await fr.locator('.pl-track').inputValue()) === '-1', 'From the playhead: every track has clips there, so a new track');
  await fr.locator('.seg-btn', { hasText: 'Still image' }).click();
  await fr.locator('#insert:has-text("Add still to sequence")').click();
  await fr.locator('#toast', { hasText: /Still added to Main edit · V7/ }).waitFor({ timeout: 120000 });
  s = await tracks();
  check(s.tracks[6]?.length === 1 && Math.abs(s.tracks[6][0].start - 21) < 1e-6 && Math.abs(s.tracks[6][0].end - 30) < 1e-6, `From the playhead: a still on V7 from 0:21 to 0:30 (${JSON.stringify(s.tracks[6])})`);
  await fr.locator('.seg-btn', { hasText: 'Video loop' }).click();
  await page.evaluate(() => { window.__playhead = 0; });
  await fr.locator('.pl-span').selectOption('all');

  // Claude: between the In and Out marks. V5 has a background there now; V6 is free.
  r = await call('hueloop_add_background', { preset: 'aurora', loop_seconds: 3, in_out: true, name: 'Marked Aurora' });
  await fr.locator('#insert:not(.busy)').waitFor({ timeout: 600000 });
  s = await tracks();
  bg = s.tracks[5].filter((c) => /Marked Aurora/.test(c.item));
  check(!r.isError && bg.length >= 1 && Math.abs(bg[0].start - 5) < 1e-6 && Math.abs(bg.at(-1).end - 15) < 1e-6, `Claude: in_out puts it on V6 from 0:05 to 0:15 (${r.isError ? r.content[0].text : bg.length})`);
  r = await call('hueloop_add_background', { preset: 'aurora', from_seconds: 18, to_seconds: 25, track: 5 });
  check(r.isError && /has clips in that stretch/.test(r.content[0].text), 'Claude: a track with clips in that stretch is refused');
  check(await page.evaluate(() => window.__clobbered.length === 0), `no clip was ever partly covered (${await page.evaluate(() => window.__clobbered.join(', '))})`);
  await page.evaluate(() => { window.__seq._marks = null; });

  // A new sequence: made from the loop, at its size and frame rate, at least 10 s long.
  await page.evaluate(() => { window.__newSeqFps = 24; });
  await fr.locator('.seg-btn', { hasText: 'New sequence' }).click();
  await fr.locator('.pl-target-info .pl-select:not(.pl-fps)').selectOption('720');
  await fr.locator('.pl-fps').selectOption('24');
  await fr.locator('#insert:has-text("Create sequence and add")').click();
  await fr.locator('#toast', { hasText: /Added to (?!Main edit)/ }).waitFor({ timeout: 600000 });
  s = await tracks('active');
  check(s.name !== 'Main edit' && s.w === 1280 && s.h === 720, `New sequence: made and opened at 1280 × 720 (${s.name}, ${s.w} × ${s.h})`);
  check(s.tracks[0].length === n(4) && seamless(s.tracks[0]) && Math.abs(s.tracks[0].at(-1).end - 12) < 1e-6, `it holds whole loops, at least 10 s (${s.tracks[0].length} clip(s))`);

  // Clips on V2 and V1 free: it goes on top of them (V3), never under them on V1, in the panel and for Claude.
  await page.evaluate(() => {
    const q = window.app.project.activeSequence;
    q._tracks[0]._clips.length = 0;
    q._tracks[1].overwriteClip(window.__footage('/Users/me/Work/broll.mov', 12), window.__at(0));
  });
  await fr.locator('.seg-btn', { hasText: 'Active sequence' }).click();
  // (Once the panel has read it: this sequence's three tracks, V1 free and V2 not.)
  for (let i = 0; i < 60; i++) {
    const o = await fr.locator('.pl-track option').evaluateAll((els) => els.map((e) => e.disabled));
    if (o.length === 4 && !o[0] && o[1]) break;
    await page.waitForTimeout(250);
  }
  check((await fr.locator('.pl-track').inputValue()) === '2', `clips on V2, V1 free: V3 is picked, on top of them (${await fr.locator('.pl-track').inputValue()})`);
  r = await call('hueloop_add_background', { preset: 'aurora', loop_seconds: 3, name: 'Top Aurora' });
  await fr.locator('#insert:not(.busy)').waitFor({ timeout: 600000 });
  s = await tracks('active');
  check(!r.isError && s.tracks[0].length === 0 && s.tracks[2].some((c) => /Top Aurora/.test(c.item)), `Claude: on V3 too, not V1 (${r.isError ? r.content[0].text : s.tracks.map((t) => t.length).join('/')})`);

  // A panel whose browser gets the wheel but doesn't scroll (Premiere Pro's; a made-up wheel event
  // never scrolls by itself), opened afresh: the panel scrolls the list itself, once per turn, at
  // once after the first; and the row of categories scrolls sideways under the wheel and with its arrows.
  const page2 = await ctx.newPage();
  page2.on('pageerror', (e) => errors.push(e.message));
  await page2.goto(`file://${dir}/index.html`);
  const fr2 = page2.frameLocator('#app');
  await fr2.locator('.pl-card').first().waitFor({ timeout: 90000 });
  const list2 = fr2.locator('#body');
  // A wheel at `at` (0 top, 1 bottom) down `sel`, sent to what's under the pointer there.
  const spin = (sel, dy, at) => fr2.locator(sel).first().evaluate((el, [dy, at]) => {
    const r = el.getBoundingClientRect();
    const x = r.left + 60;
    const y = r.top + r.height * at;
    document.elementFromPoint(x, y).dispatchEvent(new WheelEvent('wheel', { clientX: x, clientY: y, deltaY: dy, bubbles: true, cancelable: true }));
  }, [dy, at]);
  const settle = (loc, prop) => loc.evaluate((el, prop) => new Promise((done) => {
    let last = -1;
    const look = () => (el[prop] === last ? done(el[prop]) : ((last = el[prop]), setTimeout(look, 150)));
    setTimeout(look, 300);
  }), prop);
  await spin('#body', 300, 0.75);
  const z1 = await settle(list2, 'scrollTop');
  await spin('#body', 300, 0.75);
  const z2 = await settle(list2, 'scrollTop');
  check(z1 > 200 && z1 < 400 && z2 - z1 > 200 && z2 - z1 < 400, `a wheel that reaches the panel without scrolling it: the panel scrolls the list, once per turn (0 → ${z1} → ${z2} px)`);
  // As someone did in Premiere Pro: over to Colors and back to Presets, where the list must still
  // scroll; and a turn that seemed to scroll by itself (the list moved for another reason) doesn't
  // stop the panel helping on the next one.
  await fr2.locator('.pl-tab[data-tab="colors"]').click();
  await spin('#body', 300, 0.75);
  await page2.waitForTimeout(400);
  await fr2.locator('.pl-tab[data-tab="presets"]').click();
  await fr2.locator('.pl-card').first().waitFor();
  await spin('#body', 300, 0.75);
  const z3 = await settle(list2, 'scrollTop');
  await spin('#body', 300, 0.75);
  await list2.evaluate((b) => { b.scrollTop += 7; }); // moved for another reason while it is being checked
  const z4 = await settle(list2, 'scrollTop');
  await spin('#body', 300, 0.75);
  const z5 = await settle(list2, 'scrollTop');
  check(z3 > 200 && z5 - z4 > 200, `after Colors, the presets still scroll, and keep scrolling after a turn that seemed to scroll by itself (${z3}, ${z4} → ${z5} px)`);
  const row = fr2.locator('.pl-chips').first();
  await list2.evaluate((b) => { b.scrollTop = 0; }); // the row sits at the top of the list
  await spin('.pl-chips', 300, 0.4);
  const r1 = await settle(row, 'scrollLeft');
  await fr2.locator('.pl-chips-arrow.next').first().click();
  const r2 = await settle(row, 'scrollLeft');
  check(r1 > 100 && r2 > r1 + 100, `the row of categories scrolls sideways under the wheel and with its arrow (${r1} → ${r2} px)`);
  check(await fr2.locator('.pl-card').count() <= 60, 'the presets come a batch at a time');
  await page2.close();

  // Your own sizes: a new sequence of a size typed in, and a loop rendered at a size typed in.
  await fr.locator('.seg-btn', { hasText: 'New sequence' }).click();
  await fr.locator('.pl-target-info .pl-select:not(.pl-fps)').selectOption('custom');
  const typeSize = async (where, w, hh) => {
    const f = fr.locator(`${where} .pl-size-fields input`);
    await f.nth(0).fill(String(w));
    await f.nth(0).dispatchEvent('change');
    await f.nth(1).fill(String(hh));
    await f.nth(1).dispatchEvent('change');
  };
  await typeSize('.pl-target-info', 1000, 500);
  const rendersAt = () => fr.locator('.pl-renders').textContent();
  check(/^1000×500/.test(await rendersAt()), `a new sequence of a size typed in (${await rendersAt()})`);
  await fr.locator('.pl-ressel').selectOption('half');
  check(/^500×250/.test(await rendersAt()), `rendered at half size (${await rendersAt()})`);
  await fr.locator('.pl-ressel').selectOption('custom');
  await typeSize('.pl-res', 640, 360);
  check(/^640×360/.test(await rendersAt()), `rendered at a size typed in (${await rendersAt()})`);
  await fr.locator('.pl-ressel').selectOption('full');

  // The Studio, opened from the panel in After Effects and then in Premiere Pro: its Send button
  // names both (the same send reaches either).
  const studioCtx = await browser.newContext({ viewport: { width: 1400, height: 900 } }); // a computer's Studio
  const studio = await studioCtx.newPage();
  await studio.goto(`${BASE}/studio?from=ae`);
  await studio.locator('#send-ae:not([hidden])').waitFor({ timeout: 60000 });
  const aeLabel = await studio.locator('#send-ae .label').textContent();
  await studio.goto(`${BASE}/studio?from=ppro`);
  await studio.locator('#send-ae:not([hidden])').waitFor({ timeout: 60000 });
  const bothLabel = await studio.locator('#send-ae .label').textContent();
  check(aeLabel === 'Send to AE' && bothLabel === 'Send to Pr / Ae', `the Studio's Send button names the app, then both (${aeLabel}, ${bothLabel})`);
  await studioCtx.close();

  check(!errors.length, `no errors on the page${errors.length ? `: ${errors.join(' | ')}` : ''}`);
} catch (e) {
  console.log(`FAIL  ${e.message.split('\n')[0]}`);
  failed++;
  await page.screenshot({ path: path.join(root, 'tools', 'smoke-results', 'ppro-panel-failure.png') }).catch(() => {});
}
await browser.close();
web.close();
srv.kill();
console.log(failed ? `\n${failed} failed` : '\nthe Premiere Pro panel works');
process.exit(failed ? 1 : 0);
