// Renders the sneak peek's background footage with Hueloop's own engine, frame by frame, into
// <out>/footage/*.mp4 plus clips.json (where each clip goes, and the curve's points on every frame).
//
//   node render-plates.mjs [--out "Hueloop Sneak Peek"] [--scale 1] [--only curve,final]
//
// Uses Playwright's Chromium (on a Mac it renders on the GPU through Metal) and ffmpeg: FFMPEG, or
// ffmpeg-static from package.json, or ffmpeg on PATH. GL=swiftshader forces software rendering.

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
const OUT = path.resolve(opt('out', path.join(here, 'Hueloop Sneak Peek')));
const SCALE = Number(opt('scale', 1));
const ONLY = opt('only', '') ? opt('only', '').split(',') : null;

function ffmpegPath() {
  if (process.env.FFMPEG) return process.env.FFMPEG;
  try {
    return require('ffmpeg-static');
  } catch {
    return 'ffmpeg';
  }
}
const FFMPEG = ffmpegPath();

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

function encoder(file) {
  const ff = spawn(FFMPEG, [
    '-loglevel', 'error', '-y',
    '-f', 'image2pipe', '-framerate', '30', '-c:v', 'png', '-i', '-',
    '-c:v', 'libx264', '-preset', 'slow', '-crf', '12', '-tune', 'grain',
    '-pix_fmt', 'yuv420p', '-colorspace', 'bt709', '-color_primaries', 'bt709', '-color_trc', 'bt709',
    '-movflags', '+faststart', file,
  ], { stdio: ['pipe', 'inherit', 'inherit'] });
  const done = new Promise((resolve, reject) => ff.on('close', (c) => (c ? reject(new Error(`ffmpeg exited ${c}`)) : resolve())));
  return {
    write: async (buf) => {
      if (!ff.stdin.write(buf)) await new Promise((r) => ff.stdin.once('drain', r));
    },
    end: () => (ff.stdin.end(), done),
  };
}

const { chromium } = await loadPlaywright();
const server = await serve();
const gl = process.env.GL || (process.platform === 'darwin' ? 'metal' : '');
const browser = await chromium.launch({ args: ['--ignore-gpu-blocklist', '--enable-gpu', '--enable-unsafe-swiftshader', ...(gl ? [`--use-angle=${gl}`] : [])] });
const page = await browser.newPage({ viewport: { width: 1080, height: 1920 } });
page.setDefaultTimeout(0);
page.on('pageerror', (e) => console.error(e.message));
await page.goto(`http://127.0.0.1:${server.address().port}/trailer/sneak-peek/plates.html?scale=${SCALE}`);
await page.waitForFunction(() => window.plates);
await page.evaluate(() => window.plates.ready);

fs.mkdirSync(path.join(OUT, 'footage'), { recursive: true });
const edit = await page.evaluate(() => window.plates.edit());
fs.writeFileSync(path.join(OUT, 'footage', 'clips.json'), JSON.stringify(edit));

const clips = await page.evaluate(() => window.plates.clips);
const started = Date.now();
let frames = 0;
for (const clip of clips) {
  if (ONLY && !ONLY.includes(clip.name)) continue;
  const enc = encoder(path.join(OUT, 'footage', `${clip.name}.mp4`));
  for (let i = 0; i < clip.len; i++) {
    await page.evaluate(([n, i]) => window.plates.seek(n, i), [clip.name, i]);
    await enc.write(await page.locator('#out').screenshot({ type: 'png' }));
    frames++;
  }
  await enc.end();
  console.log(`${clip.name}.mp4 · ${clip.len} frames · ${((Date.now() - started) / 1000 / frames).toFixed(2)} s/frame`);
}
await browser.close();
server.close();
console.log(`Footage ready in ${path.join(OUT, 'footage')}`);
