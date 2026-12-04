// Makes the posts for Edit (photos turned into art), each look drawn by Edit's own engine:
//   the carousel for Instagram (1080 × 1350) and the same for TikTok's photo mode (1080 × 1920:
//   a 4:5 picture there shows black bars above and below), from tools/posts/edit.html, and
//   the reel for Instagram and TikTok (1080 × 1920, 30 fps, silent: add music in the app), from
//   tools/reels/edit-reel.html (needs ffmpeg). Each with its caption. And a second reel, before and
//   after (tools/reels/edit-reel-2.html, about 23 s), which opens on a video clip of your own.
//
//   node tools/make-edit-posts.mjs                 all three, into tools/posts/out/edit/
//   node tools/make-edit-posts.mjs --only=reel     just one: carousel, tiktok or reel
//   --out=<folder>                                 somewhere else
//   node tools/make-edit-posts.mjs --only=reel2 --video=clip.mp4   the before-and-after reel, opening
//                                                  on that clip (9:16 is best; without one, a photo)

import { chromium } from 'playwright';
import http from 'http';
import fs from 'fs';
import path from 'path';
import { execFileSync } from 'child_process';

const root = path.resolve(path.dirname(new URL(import.meta.url).pathname), '..');
const arg = (k) => process.argv.find((a) => a.startsWith(`--${k}=`))?.slice(k.length + 3);
const OUT = path.resolve(arg('out') || path.join(root, 'tools', 'posts', 'out', 'edit'));
const only = arg('only') ? arg('only').split(',') : ['carousel', 'tiktok', 'reel'];

const TYPES = { '.html': 'text/html; charset=utf-8', '.js': 'text/javascript', '.css': 'text/css', '.json': 'application/json', '.png': 'image/png', '.webp': 'image/webp', '.jpg': 'image/jpeg', '.svg': 'image/svg+xml' };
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
fs.mkdirSync(OUT, { recursive: true });

async function carousel(tiktok) {
  const H = tiktok ? 1920 : 1350;
  const dir = path.join(OUT, tiktok ? 'tiktok' : 'instagram');
  fs.mkdirSync(dir, { recursive: true });
  const page = await browser.newPage({ viewport: { width: 1080, height: H } });
  page.on('pageerror', (e) => console.error(`  ${e.message}`));
  await page.goto(`${BASE}/tools/posts/edit.html${tiktok ? '?size=tiktok' : ''}`);
  await page.waitForFunction(() => window.__ready, null, { timeout: 120000 });
  const n = await page.evaluate(() => window.__slides);
  for (let i = 0; i < n; i++) {
    const el = (await page.$$('.slide'))[i];
    await el.screenshot({ path: path.join(dir, `edit-${String(i + 1).padStart(2, '0')}.jpg`), type: 'jpeg', quality: 93 });
  }
  await page.close();
  console.log(`  ${tiktok ? 'TikTok' : 'Instagram'} carousel: ${n} slides (1080 × ${H}) → ${path.relative(root, dir)}`);
}

async function reel(name = 'reel', page_ = 'edit-reel.html', file = 'hueloop-edit-reel', coverAt = 1.9) {
  const dir = path.join(OUT, name);
  const frames = path.join(dir, 'frames');
  fs.rmSync(frames, { recursive: true, force: true });
  fs.mkdirSync(frames, { recursive: true });
  const page = await browser.newPage({ viewport: { width: 1080, height: 1920 } });
  page.on('pageerror', (e) => console.error(`  ${e.message}`));
  await page.goto(`${BASE}/tools/reels/${page_}`);
  await page.waitForFunction(() => window.__ready, null, { timeout: 300000 });
  const { duration, fps } = await page.evaluate(() => ({ duration: window.__duration, fps: 30 }));
  const count = Math.round(duration * fps);
  for (let i = 0; i < count; i++) {
    await page.evaluate((t) => window.__seek(t), i / fps);
    await page.screenshot({ path: path.join(frames, `f${String(i).padStart(4, '0')}.jpg`), type: 'jpeg', quality: 92 });
    if (i % 60 === 0) process.stdout.write(`  ${name}: ${Math.round((i / count) * 100)}%\r`);
  }
  await page.close();
  const mp4 = path.join(dir, `${file}.mp4`);
  execFileSync('ffmpeg', ['-y', '-loglevel', 'error', '-framerate', String(fps), '-i', path.join(frames, 'f%04d.jpg'), '-c:v', 'libx264', '-preset', 'slow', '-crf', '17', '-pix_fmt', 'yuv420p', '-profile:v', 'high', '-movflags', '+faststart', mp4]);
  fs.copyFileSync(path.join(frames, `f${String(Math.round(coverAt * fps)).padStart(4, '0')}.jpg`), path.join(dir, `${file}-cover.jpg`));
  fs.rmSync(frames, { recursive: true, force: true });
  console.log(`  ${name}: ${duration.toFixed(1)} s → ${path.relative(root, mp4)}`);
}

if (only.includes('carousel')) await carousel(false);
if (only.includes('tiktok')) await carousel(true);
if (only.includes('reel')) await reel();
if (only.includes('reel2')) {
  // The clip's frames, where the reel reads them (tools/reels/out/night/f001.jpg…).
  const night = path.join(root, 'tools', 'reels', 'out', 'night');
  if (arg('video')) {
    fs.rmSync(night, { recursive: true, force: true });
    fs.mkdirSync(night, { recursive: true });
    execFileSync('ffmpeg', ['-y', '-loglevel', 'error', '-i', path.resolve(arg('video')), '-vf', 'scale=1080:1920:force_original_aspect_ratio=increase,crop=1080:1920,fps=30', '-q:v', '2', path.join(night, 'f%03d.jpg')]);
  }
  await reel('reel2', 'edit-reel-2.html', 'hueloop-edit-before-after', 2.6);
}
const caption = fs.readFileSync(path.join(root, 'tools/posts/edit-caption.txt'), 'utf8');
fs.writeFileSync(path.join(OUT, 'CAPTION.txt'), caption);
await browser.close();
server.close();
