// Makes the home hero's photo slides (js/hero-photos.js): each photo with its Edit look, moving,
// drawn frame by frame by Edit's own engine in a real browser, then made into a short video that
// loops without a seam (the looks close their loop: tools/test-edit-loops.mjs), and its first frame
// as the poster. Needs ffmpeg.
//
//   cd tools && npm ci                       (once)
//   node tools/make-hero-loops.mjs           all of them → pictures/hero/<id>.mp4, <id>.webm and <id>.webp
//   node tools/make-hero-loops.mjs --only=whale,door

import { chromium } from 'playwright';
import http from 'http';
import fs from 'fs';
import os from 'os';
import path from 'path';
import { execFileSync } from 'child_process';

const root = path.resolve(path.dirname(new URL(import.meta.url).pathname), '..');
const arg = (k) => process.argv.find((a) => a.startsWith(`--${k}=`))?.slice(k.length + 3);
const only = arg('only')?.split(',');
const OUT = path.join(root, 'pictures', 'hero');
const W = 1280;
const H = 720;
const FPS = 30;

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
const page = await browser.newPage({ viewport: { width: 400, height: 300 } });
page.on('pageerror', (e) => console.error(`  ${e.message}`));
await page.goto(`${BASE}/privacy.html`);
fs.mkdirSync(OUT, { recursive: true });

const { HERO_PHOTOS, HERO_LOOP } = await import(path.join(root, 'js', 'hero-photos.js'));
for (const p of HERO_PHOTOS) {
  if (only && !only.includes(p.id)) continue;
  const frames = fs.mkdtempSync(path.join(os.tmpdir(), `hero-${p.id}-`));
  await page.evaluate(async ({ p, W, H, loop }) => {
    const { Stylize } = await import('/js/edit/art/stylize.js');
    const { artDefaults } = await import('/js/edit/art/data.js');
    const { withPreset } = await import('/js/edit/art/presets.js');
    const im = new Image();
    im.src = p.src || `/samples/edit/${p.id}.webp`;
    await im.decode();
    // The photo covering W × H.
    const src = document.createElement('canvas');
    src.width = W;
    src.height = H;
    const k = Math.max(W / im.naturalWidth, H / im.naturalHeight);
    src.getContext('2d').drawImage(im, (W - im.naturalWidth * k) / 2, (H - im.naturalHeight * k) / 2, im.naturalWidth * k, im.naturalHeight * k);
    const art = { ...withPreset(artDefaults(), p.look), ...p.set };
    const sty = new Stylize();
    const out = document.createElement('canvas');
    out.width = W;
    out.height = H;
    const g = out.getContext('2d');
    window.__frame = (t) => {
      const c = sty.render(src, art, { width: W, height: H, time: t, loop, scale: 0, id: p.id });
      g.fillStyle = '#050508';
      g.fillRect(0, 0, W, H);
      g.drawImage(c, 0, 0);
      return out.toDataURL('image/jpeg', 0.95);
    };
  }, { p, W, H, loop: HERO_LOOP });
  const count = Math.round(HERO_LOOP * FPS);
  for (let i = 0; i < count; i++) {
    const url = await page.evaluate((t) => window.__frame(t), i / FPS);
    fs.writeFileSync(path.join(frames, `f${String(i).padStart(4, '0')}.jpg`), Buffer.from(url.split(',')[1], 'base64'));
    if (i % 30 === 0) process.stdout.write(`  ${p.id}: ${Math.round((i / count) * 100)}%\r`);
  }
  const mp4 = path.join(OUT, `${p.id}.mp4`);
  // Small enough to start at once on a phone, sharp enough full screen; no sound track.
  execFileSync('ffmpeg', ['-y', '-loglevel', 'error', '-framerate', String(FPS), '-i', path.join(frames, 'f%04d.jpg'), '-an', '-c:v', 'libx264', '-preset', 'slow', '-crf', '25', '-pix_fmt', 'yuv420p', '-profile:v', 'high', '-movflags', '+faststart', mp4]);
  // The same as WebM (VP9), for browsers without H.264 (some Linux builds of Chromium and Firefox).
  execFileSync('ffmpeg', ['-y', '-loglevel', 'error', '-framerate', String(FPS), '-i', path.join(frames, 'f%04d.jpg'), '-an', '-c:v', 'libvpx-vp9', '-b:v', '0', '-crf', '38', '-row-mt', '1', '-deadline', 'good', '-cpu-used', '2', '-pix_fmt', 'yuv420p', path.join(OUT, `${p.id}.webm`)]);
  execFileSync('ffmpeg', ['-y', '-loglevel', 'error', '-i', path.join(frames, 'f0000.jpg'), '-q:v', '80', path.join(OUT, `${p.id}.webp`)]);
  fs.rmSync(frames, { recursive: true, force: true });
  console.log(`  ${p.id}: ${(fs.statSync(mp4).size / 1e6).toFixed(2)} MB (WebM ${(fs.statSync(mp4.replace(/mp4$/, 'webm')).size / 1e6).toFixed(2)} MB) → ${path.relative(root, mp4)}`);
}
await browser.close();
server.close();
