// Renders a collection carousel (collection.html): the cover and the last slide as PNGs, and each
// inner slide as a seamless 6-second MP4 plus a PNG poster of its first frame.
//
//   node render-collection.mjs [--c clean] [--slides cover,2,3,4,cta] [--workers 3] [--posters]
//
// Output, in posting order: out/collection-<c>/ 1-cover.png 2-slide.mp4 (2-slide.png) 3-slide.mp4 …
// <n>-make-one-yours.png
// Needs Playwright and ffmpeg (FFMPEG, ffmpeg-static or PATH); GL=swiftshader without a GPU.

import http from 'node:http';
import fs from 'node:fs';
import path from 'node:path';
import os from 'node:os';
import { spawn } from 'node:child_process';
import { fileURLToPath } from 'node:url';
import { createRequire } from 'node:module';

const here = path.dirname(fileURLToPath(import.meta.url));
const root = path.resolve(here, '../..');
const require = createRequire(import.meta.url);
const args = process.argv.slice(2);
const opt = (name, def) => {
  const i = args.indexOf(`--${name}`);
  return i < 0 ? def : args[i + 1];
};
const C = opt('c', 'clean');
const SLIDES = opt('slides', 'cover,2,3,4,cta').split(',').map((v) => (/^\d+$/.test(v) ? Number(v) : v));
const WORKERS = Number(opt('workers', Math.max(1, Math.min(3, os.cpus().length - 1))));
const FRAMES = 180;
const CHUNK = 30;
const OUT = path.resolve(opt('out', path.join(here, 'out', `collection-${C}`)));
const POSTERS = args.includes('--posters'); // stills only, to check a post before the videos

let FFMPEG = process.env.FFMPEG;
if (!FFMPEG) {
  try {
    FFMPEG = require('ffmpeg-static');
  } catch {
    FFMPEG = 'ffmpeg';
  }
}
async function loadPlaywright() {
  try {
    return require('playwright');
  } catch {
    const globalRoot = await new Promise((resolve) => {
      const p = spawn('npm', ['root', '-g']);
      let s = '';
      p.stdout.on('data', (d) => (s += d));
      p.on('close', () => resolve(s.trim()));
    });
    return createRequire(path.join(globalRoot, 'noop.js'))('playwright');
  }
}

const TYPES = { '.html': 'text/html', '.js': 'text/javascript', '.css': 'text/css', '.woff2': 'font/woff2' };
function serve() {
  const server = http.createServer((req, res) => {
    const file = path.join(root, decodeURIComponent(new URL(req.url, 'http://x').pathname));
    if (!file.startsWith(root) || !fs.existsSync(file) || fs.statSync(file).isDirectory()) {
      res.writeHead(404).end();
      return;
    }
    res.writeHead(200, { 'content-type': TYPES[path.extname(file)] || 'application/octet-stream' });
    fs.createReadStream(file).pipe(res);
  });
  return new Promise((resolve) => server.listen(0, '127.0.0.1', () => resolve(server)));
}
function ffmpeg(argv, stdin) {
  const ff = spawn(FFMPEG, argv, { stdio: [stdin ? 'pipe' : 'ignore', 'inherit', 'inherit'] });
  return { ff, done: new Promise((res, rej) => ff.on('close', (c) => (c ? rej(new Error(`ffmpeg exited ${c}`)) : res()))) };
}

fs.mkdirSync(OUT, { recursive: true });
const tmp = fs.mkdtempSync(path.join(os.tmpdir(), 'hueloop-collection-'));
const jobs = [];
const videos = [];
const last = Math.max(1, ...SLIDES.filter(Number.isFinite)) + 1;
for (const slide of SLIDES) {
  if (slide === 'cover' || slide === 'cta') {
    jobs.unshift({ slide, png: path.join(OUT, slide === 'cover' ? '1-cover.png' : `${last}-make-one-yours.png`) });
    continue;
  }
  jobs.push({ slide, png: path.join(OUT, `${slide}-slide.png`) });
  if (POSTERS) continue;
  const parts = [];
  for (let f = 0; f < FRAMES; f += CHUNK) {
    const part = path.join(tmp, `${slide}-${String(f).padStart(3, '0')}.mp4`);
    parts.push(part);
    jobs.push({ slide, from: f, to: Math.min(FRAMES, f + CHUNK), part });
  }
  videos.push({ parts, out: path.join(OUT, `${slide}-slide.mp4`) });
}

const { chromium } = await loadPlaywright();
const server = await serve();
const base = `http://127.0.0.1:${server.address().port}/trailer/carousel/collection.html?c=${C}`;
const gl = process.env.GL || (process.platform === 'darwin' ? 'metal' : '');
const started = Date.now();

async function worker(id) {
  const browser = await chromium.launch({ args: ['--ignore-gpu-blocklist', '--enable-gpu', '--enable-unsafe-swiftshader', ...(gl ? [`--use-angle=${gl}`] : [])] });
  const page = await browser.newPage({ viewport: { width: 1080, height: 1350 } });
  page.setDefaultTimeout(0);
  page.on('pageerror', (e) => console.error(`[${id}]`, e.message));
  let loaded = '';
  for (let job = jobs.shift(); job; job = jobs.shift()) {
    // The poster renders at full scale; video frames at the page's lighter default.
    const url = `${base}&slide=${job.slide}${job.png ? '&ss=2' : ''}`;
    if (loaded !== url) {
      await page.goto(url);
      await page.waitForFunction(() => document.title === 'ready');
      loaded = url;
    }
    if (job.png) {
      await page.screenshot({ path: job.png, type: 'png' });
    } else {
      const { ff, done: finished } = ffmpeg(['-loglevel', 'error', '-y', '-f', 'image2pipe', '-framerate', '30', '-c:v', 'png', '-i', '-',
        '-c:v', 'libx264', '-preset', 'slow', '-crf', '14', '-pix_fmt', 'yuv420p', job.part], true);
      for (let f = job.from; f < job.to; f++) {
        await page.evaluate((f) => window.collection.seek(f), f);
        const png = await page.screenshot({ type: 'png' });
        if (!ff.stdin.write(png)) await new Promise((r) => ff.stdin.once('drain', r));
      }
      ff.stdin.end();
      await finished;
    }
    console.log(`[${id}] ${job.png ? path.basename(job.png) : `slide ${job.slide} frames ${job.from}–${job.to - 1}`} · ${Math.round((Date.now() - started) / 1000)} s`);
  }
  await browser.close();
}
await Promise.all(Array.from({ length: WORKERS }, (_, w) => worker(w)));
server.close();

// Join each video's parts frame-exactly, sized for Instagram (H.264, 30 fps, no sound).
for (const v of videos) {
  const inputs = v.parts.flatMap((p) => ['-i', p]);
  const graph = `${v.parts.map((_, i) => `[${i}:v]`).join('')}concat=n=${v.parts.length}:v=1:a=0,fps=30[v]`;
  await ffmpeg(['-loglevel', 'error', '-y', ...inputs, '-filter_complex', graph, '-map', '[v]', '-r', '30',
    '-c:v', 'libx264', '-preset', 'slow', '-crf', '17', '-maxrate', '14M', '-bufsize', '28M', '-pix_fmt', 'yuv420p',
    '-colorspace', 'bt709', '-color_primaries', 'bt709', '-color_trc', 'bt709', '-movflags', '+faststart', v.out]).done;
}
fs.rmSync(tmp, { recursive: true, force: true });
console.log(`Done: ${OUT}`);
