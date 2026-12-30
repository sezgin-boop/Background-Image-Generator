// Checks that everything that moves in Edit's Stylize closes its loop: for each style that moves on
// its own, each animation of the letter, tile and shape styles, the moving finishes and parallax, the
// step from the loop's last frame round to its first must be no bigger than an ordinary step from one
// frame to the next (no jump on the way round), while the middle of the loop differs (it moves).
// Drawn by Edit's own engine in a real browser, on a sample photo.
//
//   cd tools && npm ci && npx playwright install chromium     (once)
//   node tools/test-edit-loops.mjs [--loop=5] [--only=water]
//
// Noise that is new every frame or every tick (grain, static, glitch bands) has no "next frame" to
// lead into, and Reveal starts over by design: those are only checked for moving at all (NOISY).

import { chromium } from 'playwright';
import http from 'http';
import fs from 'fs';
import path from 'path';

const root = path.resolve(path.dirname(new URL(import.meta.url).pathname), '..');
const arg = (k) => process.argv.find((a) => a.startsWith(`--${k}=`))?.slice(k.length + 3);
const LOOP = Number(arg('loop')) || 5;
const only = arg('only');

const TYPES = { '.html': 'text/html; charset=utf-8', '.js': 'text/javascript', '.css': 'text/css', '.json': 'application/json', '.png': 'image/png', '.webp': 'image/webp', '.jpg': 'image/jpeg' };
const server = http.createServer((q, r) => {
  const c = decodeURIComponent(q.url.split('?')[0]);
  const p = path.join(root, c);
  if (c.includes('..') || !fs.existsSync(p) || !fs.statSync(p).isFile()) {
    r.writeHead(404);
    return r.end();
  }
  r.writeHead(200, { 'Content-Type': TYPES[path.extname(p)] || 'application/octet-stream' });
  fs.createReadStream(p).pipe(r);
});
await new Promise((r) => server.listen(0, '127.0.0.1', r));
const BASE = `http://127.0.0.1:${server.address().port}`;
const exe = ['/opt/pw-browsers/chromium', process.env.CHROMIUM_PATH].find((p) => p && fs.existsSync(p) && fs.statSync(p).isFile());
const browser = await chromium.launch({ ...(exe ? { executablePath: exe } : {}), args: ['--use-gl=angle', '--use-angle=swiftshader', '--enable-unsafe-swiftshader', '--ignore-gpu-blocklist'] });
const page = await browser.newPage({ viewport: { width: 600, height: 400 } });
const errors = [];
page.on('pageerror', (e) => errors.push(e.message));
page.on('console', (m) => m.type() === 'error' && !/Failed to load resource/.test(m.text()) && errors.push(m.text().slice(0, 300)));
await page.goto(`${BASE}/privacy.html`);

const results = await page.evaluate(async ({ LOOP, only }) => {
  const { Stylize } = await import('/js/edit/art/stylize.js');
  const { STYLES, withStyle, artCanMove, ANIM_PROGS } = await import('/js/edit/art/styles.js');
  const { artDefaults, ANIMS } = await import('/js/edit/art/data.js');
  const im = new Image();
  im.src = '/samples/edit/tokyo.webp';
  await im.decode();
  const W = 240;
  const H = 300;
  const src = document.createElement('canvas');
  src.width = W;
  src.height = H;
  src.getContext('2d').drawImage(im, 0, 0, W, H);
  const sty = new Stylize();
  const pixels = (art, time, id) => {
    const c = sty.render(src, art, { width: W, height: H, time, loop: LOOP, scale: 0.35, id });
    const t = document.createElement('canvas');
    t.width = W;
    t.height = H;
    const g = t.getContext('2d');
    g.drawImage(c, 0, 0);
    return g.getImageData(0, 0, W, H).data;
  };
  // Mean difference per channel, 0..255.
  const diff = (a, b) => {
    let s = 0;
    for (let i = 0; i < a.length; i += 4) s += Math.abs(a[i] - b[i]) + Math.abs(a[i + 1] - b[i + 1]) + Math.abs(a[i + 2] - b[i + 2]);
    return s / ((a.length / 4) * 3);
  };
  const cases = [];
  for (const st of STYLES) {
    // (Bit crush moves only with "Noise moves" on.)
    if (st.moves) cases.push([`style ${st.id}`, { ...withStyle(artDefaults(), st.id), animSpeed: 1, ...(st.id === 'bitcrush' ? { p3: 1 } : {}) }]);
  }
  // The animations of the letter, tile and shape styles, on one style of each kind.
  for (const prog of ANIM_PROGS) {
    const st = STYLES.find((x) => x.prog === prog);
    if (!st) continue;
    for (const a of ANIMS) if (a.value !== 'none') cases.push([`${st.id} · ${a.value}`, { ...withStyle(artDefaults(), st.id), anim: a.value, animSpeed: 1, animAmount: 1 }]);
  }
  // And in the photo's own colors (one more pass over each kind of style).
  for (const [id, anim] of [['ascii', 'wave'], ['pixel-photo', 'sweep'], ['halftone', 'pulse']]) cases.push([`${id} · ${anim} · original colors`, { ...withStyle(artDefaults(), id), keep: 1, anim, animSpeed: 1, animAmount: 1 }]);
  // The finishes that move, on the plain picture's first style.
  const plain = STYLES.find((x) => x.id === 'duotone') || STYLES[0];
  // Aura's other ways of moving, and its sparks.
  for (const [n, set] of [['orbits', { p12: 1 }], ['pulses', { p12: 2 }], ['sweeps', { p12: 3 }], ['sparks', { p13: 1, p9: 0.6 }]]) cases.push([`aura · ${n}`, { ...withStyle(artDefaults(), 'aura'), animSpeed: 1, ...set }]);
  for (const k of ['fxRoll', 'fxGlitch', 'fxJitter', 'fxFlicker']) cases.push([`finish ${k}`, { ...withStyle(artDefaults(), plain.id), [k]: 0.8 }]);
  const out = [];
  let n = 0;
  for (const [name, art] of cases) {
    if (only && !name.includes(only)) continue;
    if (!artCanMove(art)) { out.push({ name, skip: 'does not move' }); continue; }
    const id = `c${++n}`;
    const f = 1 / 30;
    const a0 = pixels(art, 0, id);
    const last = pixels(art, LOOP - f, id);
    const second = pixels(art, f, id);
    const mid = pixels(art, LOOP * 0.37, id);
    out.push({ name, seam: diff(last, a0), step: diff(a0, second), moved: diff(a0, mid) });
  }
  return out;
}, { LOOP, only });
await browser.close();
server.close();

// Made of noise that is new every frame (or every tick): one frame doesn't lead into the next.
const NOISY = /lightcode|shimmer|reveal|static|vhs|badtv|hologram|nightvision|datamosh|brokenblocks|rgbsplit|slices|bitcrush|fxGlitch|fxJitter|fxFlicker/;
let failed = errors.length;
for (const e of errors) console.log(`FAIL  ${e}`);
for (const r of results) {
  if (r.skip) { console.log(`skip  ${r.name}: ${r.skip}`); continue; }
  const problems = [];
  // The step over the seam should be no bigger than an ordinary step (with room for rounding).
  if (!NOISY.test(r.name) && r.seam > Math.max(r.step * 2.5, 0.6)) problems.push(`a jump at the seam (${r.seam.toFixed(2)} against ${r.step.toFixed(2)} a frame)`);
  if (r.moved < 0.05) problems.push('it does not move');
  if (problems.length) failed++;
  console.log(`${problems.length ? 'FAIL' : 'ok  '}  ${r.name.padEnd(28)} seam=${r.seam.toFixed(2)} step=${r.step.toFixed(2)} moved=${r.moved.toFixed(2)}${problems.length ? `  ← ${problems.join('; ')}` : ''}`);
}
console.log(failed ? `\n${failed} failed` : `\nall ${results.filter((r) => !r.skip).length} loops close (${LOOP} s)`);
process.exit(failed ? 1 : 0);
