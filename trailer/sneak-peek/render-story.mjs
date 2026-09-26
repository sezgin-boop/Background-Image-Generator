// Renders the finished sneak peek (story.html) to video, frame by frame, with the music.
//
//   node render-story.mjs [--out out/hueloop-sneak-peek.mp4] [--scale 1] [--workers 3]
//
// Same tools as render-plates.mjs: Playwright's Chromium and ffmpeg (FFMPEG, ffmpeg-static or PATH).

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
const OUT = path.resolve(opt('out', path.join(here, 'out', 'hueloop-sneak-peek.mp4')));
const SCALE = Number(opt('scale', 1));
const WORKERS = Number(opt('workers', Math.max(1, Math.min(3, os.cpus().length - 1))));
const FRAMES = 390;
const CHUNK = 30;
const AUDIO = path.join(here, 'hueloop-sneak-peek.wav');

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

const TYPES = { '.html': 'text/html', '.js': 'text/javascript', '.css': 'text/css', '.woff2': 'font/woff2', '.json': 'application/json' };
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

function run(argv, stdin) {
  const ff = spawn(FFMPEG, argv, { stdio: [stdin ? 'pipe' : 'ignore', 'inherit', 'inherit'] });
  const done = new Promise((resolve, reject) => ff.on('close', (c) => (c ? reject(new Error(`ffmpeg exited ${c}`)) : resolve())));
  return { ff, done };
}

const { chromium } = await loadPlaywright();
const server = await serve();
const url = `http://127.0.0.1:${server.address().port}/trailer/sneak-peek/story.html?scale=${SCALE}`;
const gl = process.env.GL || (process.platform === 'darwin' ? 'metal' : '');
const tmp = fs.mkdtempSync(path.join(os.tmpdir(), 'hueloop-story-'));
const jobs = [];
for (let f = 0; f < FRAMES; f += CHUNK) jobs.push({ i: jobs.length, from: f, to: Math.min(FRAMES, f + CHUNK) });
const queue = [...jobs];
let done = 0;
const started = Date.now();

async function worker(id) {
  const browser = await chromium.launch({ args: ['--ignore-gpu-blocklist', '--enable-gpu', '--enable-unsafe-swiftshader', ...(gl ? [`--use-angle=${gl}`] : [])] });
  const page = await browser.newPage({ viewport: { width: 1080, height: 1920 } });
  page.setDefaultTimeout(0);
  page.on('pageerror', (e) => console.error(`[${id}]`, e.message));
  await page.goto(url);
  await page.waitForFunction(() => window.story);
  await page.evaluate(() => window.story.ready);
  for (let job = queue.shift(); job; job = queue.shift()) {
    const { ff, done: finished } = run(['-loglevel', 'error', '-y', '-f', 'image2pipe', '-framerate', '30', '-c:v', 'png', '-i', '-',
      '-c:v', 'libx264', '-preset', 'slow', '-crf', '14', '-pix_fmt', 'yuv420p', path.join(tmp, `part-${String(job.i).padStart(2, '0')}.mp4`)], true);
    for (let f = job.from; f < job.to; f++) {
      await page.evaluate((f) => window.story.seek(f), f);
      const png = await page.screenshot({ type: 'png' });
      if (!ff.stdin.write(png)) await new Promise((r) => ff.stdin.once('drain', r));
      done++;
    }
    ff.stdin.end();
    await finished;
    const s = (Date.now() - started) / 1000;
    console.log(`[${id}] frames ${job.from}–${job.to - 1} · ${done}/${FRAMES} · ~${Math.round(((FRAMES - done) * s) / done / 60)} min left`);
  }
  await browser.close();
}

console.log(`Rendering ${FRAMES} frames with ${WORKERS} workers → ${OUT}`);
await Promise.all(Array.from({ length: WORKERS }, (_, w) => worker(w)));
server.close();

// Join the parts frame-exactly (re-encoded once, at 30 fps), with the music, for phones and socials.
fs.mkdirSync(path.dirname(OUT), { recursive: true });
const inputs = jobs.flatMap((j) => ['-i', path.join(tmp, `part-${String(j.i).padStart(2, '0')}.mp4`)]);
const graph = `${jobs.map((j) => `[${j.i}:v]`).join('')}concat=n=${jobs.length}:v=1:a=0,fps=30[v]`;
await run(['-loglevel', 'error', '-y', ...inputs, '-i', AUDIO, '-filter_complex', graph, '-map', '[v]', '-map', `${jobs.length}:a`,
  '-r', '30', '-c:v', 'libx264', '-preset', 'slow', '-crf', '17', '-maxrate', '16M', '-bufsize', '32M', '-pix_fmt', 'yuv420p',
  '-colorspace', 'bt709', '-color_primaries', 'bt709', '-color_trc', 'bt709', '-c:a', 'aac', '-b:a', '256k', '-shortest', '-movflags', '+faststart', OUT]).done;
fs.rmSync(tmp, { recursive: true, force: true });
console.log(`Done: ${OUT}`);
