// Renders the landing-page sketch animation (sketch.html) to MP4 with its sound, frame by frame.
//
//   node trailer/landing-sketch/render-sketch.mjs [--format landscape|vertical] [--out file.mp4]
//   node trailer/landing-sketch/render-sketch.mjs --from 0 --to 150     a chunk (no sound)
//   node trailer/landing-sketch/render-sketch.mjs --stills 120,230      single frames as PNG
//   node trailer/landing-sketch/render-sketch.mjs --sound-only video.mp4 [--format …]
//                                                 put the sound on an already rendered video
//
// landscape: laid out at 1600×900, captured at 1.2× → 1920×1080, 13 s.
// vertical:  the phone layout at 432×768, captured at 2.5× → 1080×1920, 14 s.
// The home page inside it runs on a virtual clock that the animation steps, so every frame is exact.
// Needs Playwright and ffmpeg (FFMPEG, ffmpeg-static or PATH); GL=swiftshader without a GPU.

import http from 'node:http';
import fs from 'node:fs';
import path from 'node:path';
import { spawn } from 'node:child_process';
import { fileURLToPath } from 'node:url';
import { createRequire } from 'node:module';
import { makeSound, wav } from './sound.mjs';

const here = path.dirname(fileURLToPath(import.meta.url));
const root = path.resolve(here, '../..');
const require = createRequire(import.meta.url);
const args = process.argv.slice(2);
const opt = (name, def) => {
  const i = args.indexOf(`--${name}`);
  return i < 0 ? def : args[i + 1];
};
const FORMATS = { landscape: { w: 1600, h: 900, scale: 1.2, duration: 13, name: 'hueloop-landing-sketch' }, vertical: { w: 432, h: 768, scale: 2.5, duration: 14, name: 'hueloop-landing-sketch-9x16' } };
const FORMAT = FORMATS[opt('format', 'landscape')] ? opt('format', 'landscape') : 'landscape';
const W = FORMATS[FORMAT].w;
const H = FORMATS[FORMAT].h;
const FPS = 30;
const SCALE = Number(opt('scale', FORMATS[FORMAT].scale));
const FROM = Number(opt('from', 0));
const TO = Number(opt('to', FORMATS[FORMAT].duration * FPS));
const FULL = FROM === 0 && TO === FORMATS[FORMAT].duration * FPS;
const SOUND_ONLY = opt('sound-only', '');
const OUT = path.resolve(opt('out', path.join(here, 'out', `${FORMATS[FORMAT].name}.mp4`)));
const STILLS = opt('stills', ''); // e.g. --stills 0,60,150,240,389 → PNGs instead of a video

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

const TYPES = { '.html': 'text/html', '.js': 'text/javascript', '.mjs': 'text/javascript', '.css': 'text/css', '.woff2': 'font/woff2', '.svg': 'image/svg+xml', '.png': 'image/png', '.jpg': 'image/jpeg', '.json': 'application/json', '.webp': 'image/webp', '.ico': 'image/x-icon' };
function serve() {
  const server = http.createServer((req, res) => {
    let p = decodeURIComponent(new URL(req.url, 'http://x').pathname);
    if (p === '/') p = '/index.html';
    const file = path.join(root, p);
    if (!file.startsWith(root) || !fs.existsSync(file) || fs.statSync(file).isDirectory()) {
      res.writeHead(404).end();
      return;
    }
    res.writeHead(200, { 'content-type': TYPES[path.extname(file)] || 'application/octet-stream' });
    fs.createReadStream(file).pipe(res);
  });
  return new Promise((resolve) => server.listen(0, '127.0.0.1', () => resolve(server)));
}


fs.mkdirSync(path.dirname(OUT), { recursive: true });
const { chromium } = await loadPlaywright();
const server = await serve();
const port = server.address().port;
// Google Fonts → the bundled copies (absolute URLs: the stylesheet is served as if from Google).
const FONT_CSS = `
@font-face{font-family:Outfit;src:url(http://127.0.0.1:${port}/trailer/fonts/Outfit.woff2) format("woff2");font-weight:100 900}
@font-face{font-family:Inter;src:url(http://127.0.0.1:${port}/trailer/fonts/Inter.woff2) format("woff2");font-weight:100 900}
`;
const gl = process.env.GL || (process.platform === 'darwin' ? 'metal' : '');
const browser = await chromium.launch({ args: ['--ignore-gpu-blocklist', '--enable-gpu', '--enable-unsafe-swiftshader', '--hide-scrollbars', ...(gl ? [`--use-angle=${gl}`] : [])] });
const context = await browser.newContext({ viewport: { width: W, height: H }, deviceScaleFactor: SCALE });
await context.route('https://fonts.googleapis.com/**', (r) => r.fulfill({ contentType: 'text/css', body: FONT_CSS }));
await context.route('https://fonts.gstatic.com/**', (r) => r.abort());
// The virtual clock (in every frame): animation frames only run when the animation steps time.
await context.addInitScript(() => {
  let vt = 0;
  const d0 = Date.now();
  let queue = [];
  let id = 0;
  performance.now = () => vt;
  Date.now = () => d0 + vt;
  window.requestAnimationFrame = (cb) => {
    queue.push([++id, cb]);
    return id;
  };
  window.cancelAnimationFrame = (i) => {
    queue = queue.filter(([j]) => j !== i);
  };
  window.__rec = {
    step(ms, jump = false) {
      if (jump) {
        // Straight to a later time with one frame (a render chunk starting mid-video).
        vt += ms;
        const q = queue;
        queue = [];
        for (const [, cb] of q) {
          try {
            cb(vt);
          } catch (e) {
            console.error(e);
          }
        }
        return;
      }
      // In long steps, run frames every 1/30 s so the page sees a steady frame rate.
      for (let left = ms; left > 0; left -= 1000 / 30) {
        vt += Math.min(left, 1000 / 30);
        const q = queue;
        queue = [];
        for (const [, cb] of q) {
          try {
            cb(vt);
          } catch (e) {
            console.error(e);
          }
        }
      }
    },
  };
});
const page = await context.newPage();
page.setDefaultTimeout(0);
page.on('pageerror', (e) => console.error('page error:', e.message));
const cdp = await context.newCDPSession(page);
await cdp.send('Emulation.setDeviceMetricsOverride', { width: W, height: H, deviceScaleFactor: SCALE, mobile: false });
const capture = async () => Buffer.from((await cdp.send('Page.captureScreenshot', { format: 'png' })).data, 'base64');

await page.goto(`http://127.0.0.1:${port}/trailer/landing-sketch/sketch.html?render&format=${FORMAT}`);
await page.waitForFunction(() => document.title === 'ready', null, { polling: 500 });
const started = Date.now();
const timeline = await page.evaluate(() => window.sketch.timeline());

/** Make the sound from the timeline and put it on a video (copies the picture, adds AAC audio). */
async function addSound(video, out) {
  const wavFile = out.replace(/\.mp4$/, '.wav');
  fs.writeFileSync(wavFile, wav(makeSound(timeline)));
  const tmp = `${out}.tmp.mp4`;
  await new Promise((res, rej) => spawn(FFMPEG, ['-loglevel', 'error', '-y', '-i', video, '-i', wavFile, '-map', '0:v', '-map', '1:a',
    '-c:v', 'copy', '-c:a', 'aac', '-b:a', '192k', '-shortest', '-movflags', '+faststart', tmp], { stdio: 'inherit' })
    .on('close', (c) => (c ? rej(new Error(`ffmpeg exited ${c}`)) : res())));
  fs.renameSync(tmp, out);
  console.log(`Sound: ${path.basename(wavFile)} → ${path.basename(out)}`);
}

if (SOUND_ONLY) {
  await addSound(path.resolve(SOUND_ONLY), OUT);
  await browser.close();
  server.close();
  process.exit(0);
}

if (STILLS) {
  for (const f of STILLS.split(',').map(Number)) {
    await page.evaluate((t) => window.sketch.seek(t), f / FPS);
    const file = OUT.replace(/\.mp4$/, `-${String(f).padStart(3, '0')}.png`);
    fs.writeFileSync(file, await capture());
    console.log(`still ${f} → ${path.basename(file)}`);
  }
} else {
  const ff = spawn(FFMPEG, ['-loglevel', 'error', '-y', '-f', 'image2pipe', '-framerate', String(FPS), '-c:v', 'png', '-i', '-',
    '-c:v', 'libx264', '-preset', 'slow', '-crf', '14', '-pix_fmt', 'yuv420p', '-colorspace', 'bt709', '-color_primaries', 'bt709',
    '-color_trc', 'bt709', '-movflags', '+faststart', OUT], { stdio: ['pipe', 'inherit', 'inherit'] });
  const done = new Promise((res, rej) => ff.on('close', (c) => (c ? rej(new Error(`ffmpeg exited ${c}`)) : res())));
  for (let f = FROM; f < TO; f++) {
    await page.evaluate((t) => window.sketch.seek(t), f / FPS);
    const png = await capture();
    if (!ff.stdin.write(png)) await new Promise((r) => ff.stdin.once('drain', r));
    if (f % 30 === 29) console.log(`frame ${f + 1}/${TO} · ${Math.round((Date.now() - started) / 1000)} s`);
  }
  ff.stdin.end();
  await done;
  if (FULL && !args.includes('--no-sound')) await addSound(OUT, OUT);
  console.log(`Done: ${OUT}`);
}
await browser.close();
server.close();
