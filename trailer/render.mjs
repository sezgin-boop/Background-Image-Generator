// Renders trailer.html to video, frame by frame (not screen-recorded, so every frame is exact).
//
//   node trailer/render.mjs [--out trailer/out] [--fps 30] [--scale 0.75] [--workers 3]
//                           [--from 0] [--to 48] [--audio trailer/out/hueloop-trailer.wav]
//
// Writes two videos from one pass (each frame is rendered once and captured twice):
//   hueloop-trailer.mp4         the finished trailer (with --audio, the soundtrack too)
//   hueloop-trailer-plates.mp4  the same picture without the headlines, for After Effects
//
// Needs Playwright (npm i -g playwright) and ffmpeg (on PATH, or FFMPEG=/path/to/ffmpeg). The page
// is served from the repository root by a small built-in server. The timeline is cut into short
// chunks that the workers take from a queue; the chunks are joined without re-encoding.
// GL=swiftshader forces software rendering (for machines without a GPU).

import http from 'node:http';
import fs from 'node:fs';
import path from 'node:path';
import os from 'node:os';
import { spawn } from 'node:child_process';
import { fileURLToPath } from 'node:url';
import { createRequire } from 'node:module';

const here = path.dirname(fileURLToPath(import.meta.url));
const root = path.resolve(here, '..');

const args = process.argv.slice(2);
const opt = (name, def) => {
  const i = args.indexOf(`--${name}`);
  return i < 0 ? def : args[i + 1];
};
const FPS = Number(opt('fps', 30));
const SCALE = Number(opt('scale', 0.75));
const WORKERS = Number(opt('workers', Math.max(1, Math.min(3, os.cpus().length - 1))));
const FROM = Number(opt('from', 0));
const TO = Number(opt('to', 48));
const CHUNK = Number(opt('chunk', 2)); // seconds per queued job
const AUDIO = opt('audio', '');
const OUT = path.resolve(opt('out', path.join(here, 'out')));
const FFMPEG = process.env.FFMPEG || 'ffmpeg';
const OUTPUTS = [
  { name: 'hueloop-trailer.mp4', plates: false },
  { name: 'hueloop-trailer-plates.mp4', plates: true },
];

async function loadPlaywright() {
  try {
    return await import('playwright');
  } catch {
    // A global install (npm i -g playwright) isn't visible to plain imports.
    const globalRoot = await new Promise((resolve) => {
      const p = spawn('npm', ['root', '-g']);
      let s = '';
      p.stdout.on('data', (d) => (s += d));
      p.on('close', () => resolve(s.trim()));
    });
    return createRequire(path.join(globalRoot, 'noop.js'))('playwright');
  }
}

const TYPES = { '.html': 'text/html', '.js': 'text/javascript', '.css': 'text/css', '.woff2': 'font/woff2', '.json': 'application/json', '.png': 'image/png', '.jpg': 'image/jpeg' };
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

function run(argv) {
  return new Promise((resolve, reject) => spawn(FFMPEG, argv, { stdio: ['ignore', 'inherit', 'inherit'] }).on('close', (c) => (c ? reject(new Error(`ffmpeg exited ${c}`)) : resolve())));
}

function encoder(file) {
  const ff = spawn(FFMPEG, [
    '-loglevel', 'error', '-y',
    '-f', 'image2pipe', '-framerate', String(FPS), '-c:v', 'png', '-i', '-',
    '-c:v', 'libx264', '-preset', 'slow', '-crf', '14', '-tune', 'grain',
    '-pix_fmt', 'yuv420p', '-colorspace', 'bt709', '-color_primaries', 'bt709', '-color_trc', 'bt709',
    file,
  ], { stdio: ['pipe', 'inherit', 'inherit'] });
  const done = new Promise((resolve, reject) => ff.on('close', (code) => (code ? reject(new Error(`ffmpeg exited ${code}`)) : resolve())));
  const write = async (buf) => {
    if (!ff.stdin.write(buf)) await new Promise((r) => ff.stdin.once('drain', r));
  };
  return { write, end: () => (ff.stdin.end(), done) };
}

const { chromium } = await loadPlaywright();
const server = await serve();
const url = `http://127.0.0.1:${server.address().port}/trailer/trailer.html?scale=${SCALE}`;
const tmp = fs.mkdtempSync(path.join(os.tmpdir(), 'hueloop-trailer-'));

const first = Math.round(FROM * FPS);
const last = Math.round(TO * FPS);
const per = Math.round(CHUNK * FPS);
const jobs = [];
for (let f = first; f < last; f += per) jobs.push({ i: jobs.length, frames: Array.from({ length: Math.min(per, last - f) }, (_, k) => f + k) });
const queue = [...jobs];
const total = last - first;
let rendered = 0;
const started = Date.now();

async function worker(id) {
  // A browser per worker: with software GL, each renders on its own GPU process.
  const browser = await chromium.launch({ args: ['--ignore-gpu-blocklist', '--enable-unsafe-swiftshader', ...(process.env.GL ? [`--use-angle=${process.env.GL}`] : [])] });
  const page = await browser.newPage({ viewport: { width: 1920, height: 1080 } });
  page.setDefaultTimeout(0);
  page.on('pageerror', (e) => console.error(`[${id}]`, e.message));
  await page.goto(url);
  await page.waitForFunction(() => window.trailer);
  await page.evaluate(() => window.trailer.ready);
  for (let job = queue.shift(); job; job = queue.shift()) {
    const encs = OUTPUTS.map((o) => encoder(path.join(tmp, `${o.plates ? 'plates' : 'main'}-${String(job.i).padStart(3, '0')}.mp4`)));
    for (const f of job.frames) {
      await page.evaluate((t) => window.trailer.seek(t), f / FPS);
      for (let o = 0; o < OUTPUTS.length; o++) {
        await page.evaluate((on) => window.trailer.setPlates(on), OUTPUTS[o].plates);
        await encs[o].write(await page.screenshot({ type: 'png' }));
      }
      rendered++;
    }
    await Promise.all(encs.map((e) => e.end()));
    const s = (Date.now() - started) / 1000;
    console.log(`[${id}] chunk ${job.i + 1}/${jobs.length} done · ${rendered}/${total} frames · ${(s / rendered).toFixed(1)} s/frame overall · ~${Math.round(((total - rendered) * s) / rendered / 60)} min left`);
  }
  await browser.close();
}

console.log(`Rendering ${total} frames at ${FPS} fps in ${jobs.length} chunks with ${WORKERS} workers → ${OUT}`);
await Promise.all(Array.from({ length: WORKERS }, (_, w) => worker(w)));
server.close();

fs.mkdirSync(OUT, { recursive: true });
for (const o of OUTPUTS) {
  const list = path.join(tmp, `${o.plates ? 'plates' : 'main'}.txt`);
  fs.writeFileSync(list, jobs.map((j) => `file '${path.join(tmp, `${o.plates ? 'plates' : 'main'}-${String(j.i).padStart(3, '0')}.mp4`)}'`).join('\n'));
  const argv = ['-loglevel', 'error', '-y', '-f', 'concat', '-safe', '0', '-i', list];
  if (AUDIO && !o.plates) argv.push('-i', AUDIO, '-map', '0:v', '-map', '1:a', '-c:a', 'aac', '-b:a', '256k', '-shortest');
  argv.push('-c:v', 'copy', '-movflags', '+faststart', path.join(OUT, o.name));
  await run(argv);
  console.log(`Wrote ${path.join(OUT, o.name)}`);
}
fs.rmSync(tmp, { recursive: true, force: true });
