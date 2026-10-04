// Renders the landing-page sketch animation (sketch.html) to MP4, frame by frame (no sound).
//
//   node trailer/landing-sketch/render-sketch.mjs [--format landscape|story] [--out file.mp4]
//   node trailer/landing-sketch/render-sketch.mjs --from 0 --to 150     a chunk
//   node trailer/landing-sketch/render-sketch.mjs --stills 120,230      single frames as PNG
//   node trailer/landing-sketch/render-sketch.mjs --scene all            the six 16:9 teasers
//   node trailer/landing-sketch/render-sketch.mjs --scene curves --scale 2.4   one teaser in 4K
//
// landscape: laid out at 1600×900, captured at 1.2× → 1920×1080, 13 s.
// story:     the same desktop page in close shots with hard cuts, 1080×1920, 14 s.
// teaser:    --scene home|presets|curves|colors|motion|export|all, 1920×1080 (--scale 2.4 → 4K),
//            → out/teasers/hueloop-teaser-<n>-<scene>.mp4
// The home page inside it runs on a virtual clock that the animation steps, so every frame is exact.
// Needs Playwright and ffmpeg (FFMPEG, ffmpeg-static or PATH); GL=swiftshader without a GPU.

import http from 'node:http';
import fs from 'node:fs';
import path from 'node:path';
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
const FORMATS = {
  landscape: { w: 1600, h: 900, scale: 1.2, name: 'hueloop-landing-sketch' },
  story: { w: 1080, h: 1920, scale: 1, name: 'hueloop-landing-sketch-story' },
  teaser: { w: 1600, h: 900, scale: 1.2 },
};
const { ORDER, SCENES } = await import('./scenes.mjs');
// --covers: the carousel's cover (its first slide, out/covers/hueloop-teasers-cover.png), made from
// the home scene; with --scene, that teaser's own covers (3:4 and 16:9) instead.
const COVERS = args.includes('--covers');
const SERIES = COVERS && !opt('scene', '');
const SCENE_ARG = opt('scene', COVERS ? 'home' : '');
const SCENE_IDS = SCENE_ARG === 'all' ? ORDER : SCENE_ARG ? SCENE_ARG.split(',') : [];
for (const id of SCENE_IDS) if (!ORDER.includes(id)) throw new Error(`Unknown scene "${id}" (${ORDER.join(', ')})`);
const FORMAT = SCENE_IDS.length ? 'teaser' : FORMATS[opt('format', 'landscape')] ? opt('format', 'landscape') : 'landscape';
const W = FORMATS[FORMAT].w;
const H = FORMATS[FORMAT].h;
const FPS = 30;
const SCALE = Number(opt('scale', FORMATS[FORMAT].scale));
const FROM = Number(opt('from', 0));
const STILLS = opt('stills', ''); // e.g. --stills 0,60,150,240,389 → PNGs instead of a video
// Teasers: each shot is drawn with a still camera at 1.25× the resolution, and the moving camera's
// view is cut out of it with smooth resampling (a CSS zoom moves in whole-pixel jumps).
const POST = FORMAT === 'teaser' && !COVERS;
const OVERSAMPLE = 1.25;
const CAPTURE_SCALE = COVERS ? 1.5 : POST ? SCALE * OVERSAMPLE : SCALE;
const outFor = (id) => path.resolve(opt('out', FORMAT === 'teaser'
  ? path.join(here, 'out', 'teasers', `hueloop-teaser-${ORDER.indexOf(id) + 1}-${id}${SCALE >= 2.4 ? '-4k' : ''}.mp4`)
  : path.join(here, 'out', `${FORMATS[FORMAT].name}.mp4`)));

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

const { chromium } = await loadPlaywright();
const server = await serve();
const port = server.address().port;
// Google Fonts → the bundled copies (absolute URLs: the stylesheet is served as if from Google).
const FONT_CSS = `
@font-face{font-family:Outfit;src:url(http://127.0.0.1:${port}/trailer/fonts/Outfit.woff2) format("woff2");font-weight:100 900}
@font-face{font-family:Inter;src:url(http://127.0.0.1:${port}/trailer/fonts/Inter.woff2) format("woff2");font-weight:100 900}
`;
const gl = process.env.GL || (process.platform === 'darwin' ? 'metal' : '');
// Without a GPU, raster on the CPU: SwiftShader's GPU raster can leave stale tiles in long renders.
const extra = [...(gl === 'swiftshader' ? ['--disable-gpu-rasterization', '--disable-partial-raster'] : []), ...(process.env.CHROME_ARGS || '').split(' ').filter(Boolean)];
const browser = await chromium.launch({ args: ['--ignore-gpu-blocklist', '--enable-gpu', '--enable-unsafe-swiftshader', '--hide-scrollbars', ...(gl ? [`--use-angle=${gl}`] : []), ...extra] });

/** The cover layouts (cover.html) from the pictures in out/covers/src. */
async function composeCovers(sceneId) {
  for (const [fmt, size] of SERIES ? [['series', [1920, 1080]]] : [['grid', [1080, 1440]], ['wide', [1920, 1080]]]) {
    const cc = await browser.newContext({ viewport: { width: size[0], height: size[1] }, deviceScaleFactor: 1 });
    const cp = await cc.newPage();
    cp.on('pageerror', (e) => console.error('cover error:', e.message));
    await cp.goto(`http://127.0.0.1:${port}/trailer/landing-sketch/cover.html?scene=${sceneId}&fmt=${fmt}`);
    await cp.waitForFunction(() => document.title === 'ready', null, { polling: 200 });
    const file = path.join(here, 'out', 'covers', fmt === 'series' ? 'hueloop-teasers-cover.png' : `hueloop-cover-${ORDER.indexOf(sceneId) + 1}-${sceneId}${fmt === 'wide' ? '-16x9' : ''}.png`);
    await cp.screenshot({ path: file });
    console.log(`cover → ${path.relative(process.cwd(), file)}`);
    await cc.close();
  }
}

async function render(sceneId) {
  // --covers --recompose: only the layouts again (the pictures are already in out/covers/src)
  if (COVERS && args.includes('--recompose')) return composeCovers(sceneId);
  const OUT = outFor(sceneId);
  fs.mkdirSync(path.dirname(OUT), { recursive: true });
  // A fresh context for each video (nothing saved by the studio carries over).
  const context = await browser.newContext({ viewport: { width: W, height: H }, deviceScaleFactor: CAPTURE_SCALE });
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
        // In long steps, run frames every 1/30 s (or `sub` ms) so the page sees a steady frame rate.
        const sub = this.sub || 1000 / 30;
        for (let left = ms; left > 0; left -= sub) {
          vt += Math.min(left, sub);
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
  await cdp.send('Emulation.setDeviceMetricsOverride', { width: W, height: H, deviceScaleFactor: CAPTURE_SCALE, mobile: false });
  const shoot = async () => Buffer.from((await cdp.send('Page.captureScreenshot', { format: 'png' })).data, 'base64');

  // The resampler: a canvas the size of the video that draws the camera's part of each picture.
  let capture = shoot;
  let rs;
  if (POST) {
    rs = await browser.newContext({ viewport: { width: W, height: H }, deviceScaleFactor: SCALE });
    let picture = null;
    await rs.route('http://resample.local/**', (r) => (r.request().url().includes('/frame')
      ? r.fulfill({ contentType: 'image/png', body: picture })
      : r.fulfill({ contentType: 'text/html', body: `<!doctype html><style>html,body{margin:0;background:#060609;overflow:hidden}canvas{display:block;width:${W}px;height:${H}px}</style>
<canvas id="c" width="${Math.round(W * SCALE)}" height="${Math.round(H * SCALE)}"></canvas>
<script>
const cv = document.getElementById('c');
const ctx = cv.getContext('2d');
ctx.imageSmoothingEnabled = true;
ctx.imageSmoothingQuality = 'high';
let n = 0;
window.draw = async (c, k) => {
  const img = await createImageBitmap(await (await fetch('/frame?' + n++)).blob());
  ctx.drawImage(img, c.x * k, c.y * k, c.w * k, c.h * k, 0, 0, cv.width, cv.height);
  img.close();
};
</script>` })));
    const rpage = await rs.newPage();
    const rcdp = await rs.newCDPSession(rpage);
    await rcdp.send('Emulation.setDeviceMetricsOverride', { width: W, height: H, deviceScaleFactor: SCALE, mobile: false });
    await rpage.goto('http://resample.local/');
    capture = async (t) => {
      picture = await shoot();
      const crop = await page.evaluate((t) => window.sketch.crop(t), t);
      await rpage.evaluate(([c, k]) => window.draw(c, k), [crop, CAPTURE_SCALE]);
      return Buffer.from((await rcdp.send('Page.captureScreenshot', { format: 'png' })).data, 'base64');
    };
  }

  await page.goto(`http://127.0.0.1:${port}/trailer/landing-sketch/sketch.html?render&format=${FORMAT}${sceneId ? `&scene=${sceneId}` : ''}${POST ? '&post' : ''}${COVERS ? '&cover' : ''}`);
  await page.waitForFunction(() => document.title === 'ready', null, { polling: 500 });
  const duration = await page.evaluate(() => window.sketch.duration);
  const TO = Number(opt('to', Math.round(duration * FPS)));
  const started = Date.now();
  if (!COVERS) console.log(`${sceneId || FORMAT}: ${TO - FROM} frames → ${path.relative(process.cwd(), OUT)}`);

  if (COVERS) {
    // The finished sketch and the real page, the whole page at 1.5×, then the cover layouts
    const src = path.join(here, 'out', 'covers', 'src');
    fs.mkdirSync(src, { recursive: true });
    const seek = (t) => page.evaluate((t) => window.sketch.seek(t), t);
    await page.evaluate(() => window.sketch.cover('sketch'));
    await seek(6);
    fs.writeFileSync(path.join(src, `${sceneId}-sketch.png`), await shoot());
    await page.evaluate(() => window.sketch.cover('real'));
    const at = SCENES[sceneId].cover.at;
    for (const t of [at - 0.3, at - 0.15, at]) await seek(t);
    fs.writeFileSync(path.join(src, `${sceneId}-real.png`), await shoot());
    await composeCovers(sceneId);
  } else if (STILLS) {
    for (const f of STILLS.split(',').map(Number)) {
      await page.evaluate((t) => window.sketch.seek(t), f / FPS);
      const file = OUT.replace(/\.mp4$/, `-${String(f).padStart(3, '0')}.png`);
      fs.writeFileSync(file, await capture(f / FPS));
      console.log(`still ${f} → ${path.basename(file)}`);
    }
  } else {
    const ff = spawn(FFMPEG, ['-loglevel', 'error', '-y', '-f', 'image2pipe', '-framerate', String(FPS), '-c:v', 'png', '-i', '-',
      '-c:v', 'libx264', '-preset', 'slow', '-crf', '14', '-pix_fmt', 'yuv420p', '-colorspace', 'bt709', '-color_primaries', 'bt709',
      '-color_trc', 'bt709', '-movflags', '+faststart', OUT], { stdio: ['pipe', 'inherit', 'inherit'] });
    const done = new Promise((res, rej) => ff.on('close', (c) => (c ? rej(new Error(`ffmpeg exited ${c}`)) : res())));
    for (let f = FROM; f < TO; f++) {
      await page.evaluate((t) => window.sketch.seek(t), f / FPS);
      const png = await capture(f / FPS);
      if (!ff.stdin.write(png)) await new Promise((r) => ff.stdin.once('drain', r));
      if (f % 30 === 29) console.log(`frame ${f + 1}/${TO} · ${Math.round((Date.now() - started) / 1000)} s`);
    }
    ff.stdin.end();
    await done;
    console.log(`Done: ${OUT}`);
  }
  await context.close();
  await rs?.close();
}

for (const id of SCENE_IDS.length ? SCENE_IDS : [null]) await render(id);
await browser.close();
server.close();
