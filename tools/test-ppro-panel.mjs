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

// The panel as installed, pointed at this site, after the stand-in for Premiere Pro.
const dir = fs.mkdtempSync(path.join(os.tmpdir(), 'hueloop-ppro-'));
fs.copyFileSync(path.join(root, 'tools/ppro-mock.js'), path.join(dir, 'ppro-mock.js'));
const shell = fs.readFileSync(path.join(root, 'integrations/after-effects/index.html'), 'utf8');
fs.writeFileSync(path.join(dir, 'index.html'), shell
  .replace("window.HUELOOP_SITE = 'https://hueloop.app';", `window.HUELOOP_SITE = '${BASE}';`)
  .replace('<script>', '<script src="ppro-mock.js"></script>\n  <script>'));

const exe = ['/opt/pw-browsers/chromium', process.env.CHROMIUM_PATH].find((p) => p && fs.existsSync(p) && fs.statSync(p).isFile());
const browser = await chromium.launch({ ...(exe ? { executablePath: exe } : {}), args: ['--use-gl=angle', '--use-angle=swiftshader', '--enable-unsafe-swiftshader', '--ignore-gpu-blocklist'] });
const ctx = await browser.newContext({ viewport: { width: 380, height: 900 } });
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

  // A 3-second loop, added to the sequence: copies on V2 from the start to the end, no gaps.
  await fr.locator('.pl-tab[data-tab="customize"]').click();
  await fr.locator('.pl-cz-slider', { hasText: 'Loop length' }).locator('input').fill('3');
  await fr.locator('#insert').click();
  await fr.locator('#toast', { hasText: /Added to Main edit · V2/ }).waitFor({ timeout: 600000 });
  let s = await tracks();
  const v2 = s.tracks[1];
  check(v2.length === 10 && seamless(v2) && v2[0].start === 0 && Math.abs(v2[9].end - 30) < 1e-6, `Add to sequence: 10 copies of the 3 s loop on V2, end to end over the 30 s (${v2.length})`);
  check(s.tracks[0].length === 1 && s.tracks[0][0].item === 'interview.mov', 'the clip on V1 is untouched');
  check(v2.every((c) => c.scale === 100), 'at the sequence’s own size: no scaling');
  // (A browser without an H.264 encoder, like CI's, saves JPEG frames, imported as one clip.)
  check(await page.evaluate(() => Object.keys(window.__files).some((f) => /^\/Users\/me\/Work\/Hueloop Backgrounds\/.*(-loop\.mp4|_00000\.jpg)$/.test(f))), 'the loop is saved in “Hueloop Backgrounds” next to the project');

  // Select one of its clips: the panel knows it (from the design saved beside the loop) and replaces it.
  await page.evaluate(() => { window.__selection = [window.__seq._tracks[1]._clips[4]]; });
  await fr.locator('.pl-edit-row', { hasText: 'is a Hueloop background' }).waitFor({ timeout: 10000 });
  check(true, 'a selected Hueloop clip is recognized');
  await fr.locator('#insert:has-text("Replace it")').waitFor({ timeout: 5000 });
  await fr.locator('.pl-tab[data-tab="presets"]').click();
  await fr.locator('.pl-card[data-id="grunge-moss"]').click();
  await fr.locator('.pl-tab[data-tab="customize"]').click();
  await fr.locator('.pl-cz-slider', { hasText: 'Loop length' }).locator('input').fill('3');
  await fr.locator('#insert').click();
  await fr.locator('#toast', { hasText: /Replaced in Main edit/ }).waitFor({ timeout: 600000 });
  s = await tracks();
  check(s.tracks[1].length === 10 && s.tracks[1].every((c) => /Moss Grunge/.test(c.item)) && seamless(s.tracks[1]), 'Replace it: the same stretch of V2, now Moss Grunge');
  await page.evaluate(() => { window.__selection = []; });

  // A still on a new track on top.
  await fr.locator('.seg-btn', { hasText: 'Still image' }).click();
  await fr.locator('.pl-track').selectOption('-1');
  await fr.locator('#insert:has-text("Add still to sequence")').click();
  await fr.locator('#toast', { hasText: /Still added to Main edit · V4/ }).waitFor({ timeout: 120000 });
  s = await tracks();
  check(s.tracks.length === 4 && s.tracks[3].length === 6 && seamless(s.tracks[3]) && Math.abs(s.tracks[3][5].end - 30) < 1e-6, 'Still image on a new track: it covers the whole sequence');
  await fr.locator('.seg-btn', { hasText: 'Video loop' }).click();

  // A new sequence: made from the loop, at its size and frame rate, at least 10 s long.
  await page.evaluate(() => { window.__newSeqFps = 24; });
  await fr.locator('.seg-btn', { hasText: 'New sequence' }).click();
  await fr.locator('.pl-select:not(.pl-fps):not(.pl-track)').selectOption('720');
  await fr.locator('.pl-fps').selectOption('24');
  await fr.locator('#insert:has-text("Create sequence and add")').click();
  await fr.locator('#toast', { hasText: /Added to/ }).waitFor({ timeout: 600000 });
  s = await tracks('active');
  check(s.name !== 'Main edit' && s.w === 1280 && s.h === 720, `New sequence: made and opened at 1280 × 720 (${s.name}, ${s.w} × ${s.h})`);
  check(s.tracks[0].length === 4 && seamless(s.tracks[0]) && s.tracks[0][3].end >= 12 - 1e-6, `it holds whole loops, at least 10 s (${s.tracks[0].length} copies)`);

  check(!errors.length, `no errors on the page${errors.length ? `: ${errors.join(' | ')}` : ''}`);
} catch (e) {
  console.log(`FAIL  ${e.message.split('\n')[0]}`);
  failed++;
  await page.screenshot({ path: path.join(root, 'tools', 'smoke-results', 'ppro-panel-failure.png') }).catch(() => {});
}
await browser.close();
web.close();
console.log(failed ? `\n${failed} failed` : '\nthe Premiere Pro panel works');
process.exit(failed ? 1 : 0);
