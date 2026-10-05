// Renders the moving background plates for the Reel (plate.html): seamless 6 s loops at 30 fps.
//
//   node trailer/reel/render-plates.mjs [--reel clean|earth] [--only bg-] [--workers 3]
//
// Output: trailer/reel/out/plates/<name>.mp4 (the Earth Reel's: out/earth/plates/)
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
const ONLY = opt('only', '');
const WORKERS = Number(opt('workers', Math.max(1, Math.min(3, os.cpus().length - 1))));
const REEL = opt('reel', 'clean');
const OUT = path.resolve(opt('out', REEL === 'clean' ? path.join(here, 'out', 'plates') : path.join(here, 'out', REEL, 'plates')));
const FRAMES = 180;

// Backgrounds behind the recordings (Arctic Frost, then turned lilac, aqua and coral like the
// carousel), the hook's slide background, and the nine Clean presets full screen.
const V = { w: 1080, h: 1920 };
const CLEAN_PLATES = [
  { name: 'bg-arctic', preset: 'aura-arctic', ...V },
  { name: 'bg-lilac', preset: 'aura-arctic', hue: 300, ...V },
  { name: 'bg-aqua', preset: 'aura-arctic', hue: 195, ...V },
  { name: 'bg-coral', preset: 'aura-arctic', hue: 40, ...V },
  { name: 'slide-deck-16x9', preset: 'slide-deck', w: 1920, h: 1080 },
  ...[
    ['01', 'cloud-dancer'], ['02', 'soft-pastel'], ['03', 'mint-fog'], ['04', 'aura-cotton-candy'], ['05', 'aura-arctic'],
    ['06', 'aura-sakura'], ['07', 'ocean-calm'], ['08', 'peach-mesh'], ['09', 'slide-deck'],
  ].map(([n, preset]) => ({ name: `clean-${n}-${preset.replace('aura-', '')}`, preset, ...V })),
];
// Earth: Desert Sand as it is and turned blush, sage and teal (like the Earth carousel), Terracotta
// Clay for the hook's slide, and the ten Earth backgrounds full screen.
const EARTH_PLATES = [
  { name: 'bg-sand', preset: 'desert-sand', ...V },
  { name: 'bg-blush', preset: 'desert-sand', hue: 40, ...V },
  { name: 'bg-sage', preset: 'desert-sand', hue: 120, ...V },
  { name: 'bg-teal', preset: 'desert-sand', hue: 175, ...V },
  { name: 'slide-terracotta-16x9', preset: 'terracotta-clay', w: 1920, h: 1080 },
  ...[
    ['01', 'stone'], ['02', 'blush-clay'], ['03', 'sage-mist'], ['04', 'dusty-mauve'], ['05', 'desert-sand'],
    ['06', 'terracotta-clay'], ['07', 'driftwood'], ['08', 'slate'], ['09', 'teal-clay'], ['10', 'cocoa'],
  ].map(([n, preset]) => ({ name: `earth-${n}-${preset}`, preset, ...V })),
];
const PLATES = (REEL === 'earth' ? EARTH_PLATES : CLEAN_PLATES).filter((p) => !ONLY || p.name.startsWith(ONLY));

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
const TYPES = { '.html': 'text/html', '.js': 'text/javascript', '.css': 'text/css' };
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

fs.mkdirSync(OUT, { recursive: true });
const { chromium } = await loadPlaywright();
const server = await serve();
const base = `http://127.0.0.1:${server.address().port}/trailer/reel/plate.html`;
const gl = process.env.GL || (process.platform === 'darwin' ? 'metal' : '');
const jobs = [...PLATES];
const started = Date.now();

async function worker(id) {
  const browser = await chromium.launch({ args: ['--ignore-gpu-blocklist', '--enable-gpu', '--enable-unsafe-swiftshader', ...(gl ? [`--use-angle=${gl}`] : [])] });
  for (let p = jobs.shift(); p; p = jobs.shift()) {
    const page = await browser.newPage({ viewport: { width: p.w, height: p.h } });
    page.setDefaultTimeout(0);
    page.on('pageerror', (e) => console.error(`[${id}]`, e.message));
    const q = new URLSearchParams({ preset: p.preset, w: p.w, h: p.h, frames: FRAMES, ...(p.hue != null ? { hue: p.hue } : {}) });
    await page.goto(`${base}?${q}`);
    await page.waitForFunction(() => document.title === 'ready');
    const ff = spawn(FFMPEG, ['-loglevel', 'error', '-y', '-f', 'image2pipe', '-framerate', '30', '-c:v', 'png', '-i', '-',
      '-c:v', 'libx264', '-preset', 'slow', '-crf', '15', '-pix_fmt', 'yuv420p', '-colorspace', 'bt709', '-color_primaries', 'bt709',
      '-color_trc', 'bt709', '-movflags', '+faststart', path.join(OUT, `${p.name}.mp4`)], { stdio: ['pipe', 'inherit', 'inherit'] });
    const done = new Promise((res, rej) => ff.on('close', (c) => (c ? rej(new Error(`ffmpeg exited ${c}`)) : res())));
    for (let f = 0; f < FRAMES; f++) {
      await page.evaluate((f) => window.plate.seek(f), f);
      const png = await page.locator('#c').screenshot({ type: 'png' });
      if (!ff.stdin.write(png)) await new Promise((r) => ff.stdin.once('drain', r));
    }
    ff.stdin.end();
    await done;
    await page.close();
    console.log(`[${id}] ${p.name} · ${Math.round((Date.now() - started) / 1000)} s`);
  }
  await browser.close();
}
await Promise.all(Array.from({ length: WORKERS }, (_, w) => worker(w)));
server.close();
console.log(`Done: ${OUT}`);
