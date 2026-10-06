// Records hueloop.app and the studio as frame-exact screen recordings for the Reel: animation runs
// on a virtual clock (requestAnimationFrame and performance.now are stepped 1/30 s per frame, while
// timers and idle work keep real time so thumbnails still fill in), a scripted cursor moves, clicks
// and drags, and every frame is captured, so the recording is perfectly smooth on a slow machine. The cursor is drawn into the video, and its path is saved
// as JSON (per frame x, y and clicks) so an editor can zoom or follow it.
//
//   node trailer/reel/record-site.mjs [--reel clean|earth] [--shots 01,02] [--dpr 2] [--site http://127.0.0.1:PORT]
//
// Output: trailer/reel/out/site/<shot>.mp4 + <shot>.cursor.json (1440×900 CSS px × dpr, 30 fps);
// the Earth Reel's shots go to out/earth/site/.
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
const DPR = Number(opt('dpr', 2));
const ONLY = opt('shots', '');
const MAX = Number(opt('max', Infinity)); // cap frames per shot, for quick tests
const REEL = opt('reel', 'clean');
const OUT = path.resolve(opt('out', REEL === 'clean' ? path.join(here, 'out', 'site') : path.join(here, 'out', REEL, 'site')));
const W = 1440;
const H = 900;
const FPS = 30;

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
    if (p === '/studio') p = '/studio.html';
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

// ---- The shots. Times are frames at 30 fps. Targets are [x, y] in CSS px or a function of the
// page (resolved when the move starts). Consecutive shots without a url continue the same page.

const card = (name) => async (page) => box(page, `#panel-left .preset-card:has-text("${name}")`);
const chip = (sel, name) => async (page) => box(page, `${sel}:has-text("${name}")`);
/** A spot relative to a text label (e.g. the middle of the card a name sits on). */
const near = (within, text, dx, dy) => async (page) => {
  const b = await page.locator(within).getByText(text, { exact: true }).first().boundingBox();
  if (!b) throw new Error(`Not on screen: ${text}`);
  return [b.x + dx, b.y + dy];
};
/** The center of the i-th draggable color point of a mesh design on the canvas. */
const meshPoint = (i) => async (page) => {
  const b = await page.locator('.mesh-handle').nth(i).boundingBox();
  if (!b) throw new Error(`Not on screen: color point ${i}`);
  return [b.x + b.width / 2, b.y + b.height / 2];
};
/** A spot relative to another target (for drags). */
const offset = (target, dx, dy) => async (page) => {
  const [x, y] = await target(page);
  return [x + dx, y + dy];
};
/** A setup step done in the page itself (no cursor), e.g. a filter chip scrolled out of view. */
const run = (fn, arg) => async (page) => {
  await page.evaluate(fn, arg);
  return null;
};
async function box(page, sel) {
  const b = await page.locator(sel).filter({ visible: true }).first().boundingBox();
  if (!b) throw new Error(`Not on screen: ${sel}`);
  return [b.x + b.width / 2, b.y + b.height / 2];
}

const CLEAN_SHOTS = [
  {
    id: '01-home-hero',
    note: 'hueloop.app hero: the cursor glides to "Start creating — free" and rests on it',
    url: '/index.html',
    frames: 105,
    cursor: [1180, 830],
    steps: [
      { at: 8, move: chip('.hero a', 'Start creating'), dur: 60 },
    ],
  },
  {
    id: '02-home-templates',
    note: 'Templates section: pick the "Everyday" filter, scroll a little, hover Cloud Dancer so it moves',
    url: '/index.html',
    scrollTo: '#templates',
    scrollOffset: -40,
    frames: 165,
    cursor: [980, 640],
    steps: [
      { at: 6, move: chip('#templates button', 'Everyday'), dur: 38 },
      { at: 48, click: true },
      { at: 58, scroll: 230, dur: 48 },
      { at: 106, move: near('#templates', 'Cloud Dancer', 120, -60), dur: 36 },
      { at: 145, move: near('#templates', 'Cloud Dancer', 140, -70), dur: 18 },
    ],
  },
  {
    id: '03-studio-presets',
    note: 'The studio: click Soft Pastel, then the Aura filter, then Arctic Frost',
    url: '/studio.html?preset=cloud-dancer&motion',
    frames: 150,
    cursor: [720, 620],
    steps: [
      { at: 6, move: card('Soft Pastel'), dur: 30 },
      { at: 38, click: true },
      { at: 52, move: chip('#panel-left .filter-chip', 'Aura'), dur: 28 },
      { at: 82, click: true },
      { at: 92, move: card('Arctic Frost'), dur: 28 },
      { at: 122, click: true },
    ],
  },
  {
    id: '04-studio-curves',
    note: 'Curves on the canvas: drag a point of the X curve and the light bends with it',
    frames: 190,
    steps: [
      { at: 4, move: chip('#curves-toggle', 'Curves'), dur: 28 },
      { at: 34, click: true },
      { at: 44, move: [759, 391], dur: 24 },
      { at: 70, down: true },
      { at: 72, move: [620, 300], dur: 36 },
      { at: 110, move: [820, 540], dur: 44 },
      { at: 156, up: true },
      { at: 162, move: chip('#curves-toggle', 'Curves'), dur: 20 },
      { at: 184, click: true },
    ],
  },
  {
    id: '05-studio-colors',
    note: 'Color variations: Violet, Rose, Teal, one click each',
    frames: 150,
    steps: [
      { at: 4, move: chip('.var-chip', 'Violet'), dur: 30 },
      { at: 36, click: true },
      { at: 50, move: chip('.var-chip', 'Rose'), dur: 22 },
      { at: 74, click: true },
      { at: 88, move: chip('.var-chip', 'Teal'), dur: 26 },
      { at: 116, click: true },
    ],
  },
  {
    id: '06-studio-export',
    note: 'Export: open the dialog, switch to Video, rest on 4K',
    // Starts on its own page, set up like the end of the colors shot (Arctic Frost in Teal).
    url: '/studio.html?preset=aura-arctic&motion',
    setup: [chip('.var-chip', 'Teal')],
    frames: 135,
    steps: [
      { at: 4, move: chip('#export', 'Export'), dur: 28 },
      { at: 34, click: true },
      { at: 48, move: chip('[role=tab]', 'Video'), dur: 24 },
      { at: 74, click: true },
      { at: 86, move: chip('button', '4K'), dur: 30 },
    ],
  },
];

// The Earth Reel (the Earth backgrounds collection). Earth designs are soft color meshes, so the
// hero shot drags one of their color points instead of a curve.
const earthCard = (name) => card(name);
const EARTH_SHOTS = [
  CLEAN_SHOTS[0],
  {
    id: '03-studio-presets',
    note: 'The studio with the Earth backgrounds filter: click Terracotta Clay, Sage Mist, then Teal Clay',
    url: '/studio.html?preset=stone&motion',
    setup: [run(() => [...document.querySelectorAll('#panel-left .filter-chip')].find((b) => /Earth/.test(b.textContent))?.click())],
    frames: 150,
    cursor: [760, 640],
    steps: [
      { at: 6, move: earthCard('Terracotta Clay'), dur: 30 },
      { at: 38, click: true },
      { at: 52, move: earthCard('Sage Mist'), dur: 28 },
      { at: 82, click: true },
      { at: 92, move: earthCard('Teal Clay'), dur: 28 },
      { at: 122, click: true },
    ],
  },
  {
    id: '04-studio-move-color',
    note: 'Teal Clay: drag its light, warm color point into the teal and the tones flow with it',
    frames: 190,
    steps: [
      // the light, warm point (bottom right) pulled into the teal, so the color visibly flows
      { at: 4, move: meshPoint(4), dur: 30 },
      // the points breathe (drift slowly), so aim again just before pressing
      { at: 35, move: meshPoint(4), dur: 4 },
      { at: 40, down: true },
      { at: 42, move: offset(meshPoint(4), -340, -170), dur: 50 },
      { at: 98, move: offset(meshPoint(4), 150, -40), dur: 44 },
      { at: 148, up: true },
      { at: 156, move: offset(meshPoint(4), 90, 110), dur: 26 },
    ],
  },
  {
    id: '05-studio-colors',
    note: 'Terracotta Clay in other moods: Forest, Ocean, Gold, one click each',
    url: '/studio.html?preset=terracotta-clay&motion',
    frames: 150,
    cursor: [900, 650],
    steps: [
      { at: 4, move: chip('.var-chip', 'Forest'), dur: 30 },
      { at: 36, click: true },
      { at: 50, move: chip('.var-chip', 'Ocean'), dur: 22 },
      { at: 74, click: true },
      { at: 88, move: chip('.var-chip', 'Gold'), dur: 26 },
      { at: 116, click: true },
    ],
  },
  {
    id: '06-studio-export',
    note: 'Export: open the dialog, switch to Video, rest on 4K',
    url: '/studio.html?preset=terracotta-clay&motion',
    frames: 135,
    steps: [
      { at: 4, move: chip('#export', 'Export'), dur: 28 },
      { at: 34, click: true },
      { at: 48, move: chip('[role=tab]', 'Video'), dur: 24 },
      { at: 74, click: true },
      { at: 86, move: chip('button', '4K'), dur: 30 },
    ],
  },
];
const SHOTS = REEL === 'earth' ? EARTH_SHOTS : CLEAN_SHOTS;

// ---- Recording

const ease = (x) => (x < 0.5 ? 4 * x * x * x : 1 - Math.pow(-2 * x + 2, 3) / 2);

const CURSOR_CSS = `
#rec-cursor{position:fixed;left:0;top:0;width:40px;height:40px;z-index:2147483647;pointer-events:none;transform-origin:5px 3px;filter:drop-shadow(0 2px 3px rgba(0,0,0,.35))}
#rec-ring{position:fixed;left:0;top:0;width:56px;height:56px;margin:-28px 0 0 -28px;border-radius:50%;z-index:2147483646;pointer-events:none;border:2px solid rgba(255,255,255,.9);background:rgba(255,255,255,.18);opacity:0}
`;
const CURSOR_SVG = '<svg viewBox="0 0 24 24" width="40" height="40"><path d="M3.5 2.2l15.3 8.6-6.6 1.6-3.3 6.3z" fill="#fff" stroke="#0b0b10" stroke-width="1.3" stroke-linejoin="round"/></svg>';
// Studio UI text uses the system font on a Mac (SF); Inter is the closest one we can bundle.
const FONT_CSS = `
@font-face{font-family:Outfit;src:url(/trailer/fonts/Outfit.woff2) format("woff2");font-weight:100 900}
@font-face{font-family:Inter;src:url(/trailer/fonts/Inter.woff2) format("woff2");font-weight:100 900}
@font-face{font-family:"JetBrains Mono";src:url(/trailer/fonts/JetBrainsMono.woff2) format("woff2");font-weight:100 900}
:root{--font:Inter,system-ui,sans-serif!important;--mono:"JetBrains Mono",monospace!important}
`;

function ffmpeg(file) {
  const ff = spawn(FFMPEG, ['-loglevel', 'error', '-y', '-f', 'image2pipe', '-framerate', String(FPS), '-c:v', 'png', '-i', '-',
    '-c:v', 'libx264', '-preset', 'slow', '-crf', '12', '-pix_fmt', 'yuv420p', '-colorspace', 'bt709', '-color_primaries', 'bt709',
    '-color_trc', 'bt709', '-movflags', '+faststart', file], { stdio: ['pipe', 'inherit', 'inherit'] });
  return { ff, done: new Promise((res, rej) => ff.on('close', (c) => (c ? rej(new Error(`ffmpeg exited ${c}`)) : res()))) };
}

fs.mkdirSync(OUT, { recursive: true });
const { chromium } = await loadPlaywright();
const server = await serve();
const site = opt('site', `http://127.0.0.1:${server.address().port}`);
const gl = process.env.GL || (process.platform === 'darwin' ? 'metal' : '');
const browser = await chromium.launch({ args: ['--ignore-gpu-blocklist', '--enable-gpu', '--enable-unsafe-swiftshader', '--hide-scrollbars', ...(gl ? [`--use-angle=${gl}`] : [])] });
const context = await browser.newContext({ viewport: { width: W, height: H }, deviceScaleFactor: DPR });
// Google Fonts → the bundled copies (the recorder may run offline).
await context.route('https://fonts.googleapis.com/**', (r) => r.fulfill({ contentType: 'text/css', body: FONT_CSS }));
await context.route('https://fonts.gstatic.com/**', (r) => r.abort());
await context.addInitScript(({ css, svg }) => {
  addEventListener('DOMContentLoaded', () => {
    const st = document.createElement('style');
    st.textContent = css;
    document.head.append(st);
    const c = document.createElement('div');
    c.id = 'rec-cursor';
    c.innerHTML = svg;
    const r = document.createElement('div');
    r.id = 'rec-ring';
    document.body.append(r, c);
  });
}, { css: CURSOR_CSS + FONT_CSS, svg: CURSOR_SVG });

// The virtual clock: animation frames only run when the recorder steps time.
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
    step(ms) {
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
      // CSS animations and transitions (the NEW badges' shine, a dialog opening) run on the real
      // clock, which would show them at a random moment in every frame: they follow this clock too.
      for (const a of document.getAnimations()) {
        if (a.__t0 == null) a.__t0 = vt - (a.currentTime || 0);
        a.pause();
        a.currentTime = vt - a.__t0;
      }
    },
  };
});

const page = await context.newPage();
page.setDefaultTimeout(0);
page.on('pageerror', (e) => console.error('page error:', e.message));
const cdp = await context.newCDPSession(page);
// Captures through this session reset the device scale unless it is set here too.
await cdp.send('Emulation.setDeviceMetricsOverride', { width: W, height: H, deviceScaleFactor: DPR, mobile: false });
const step = (ms) => page.evaluate((ms) => window.__rec.step(ms), ms);
const capture = async () => Buffer.from((await cdp.send('Page.captureScreenshot', { format: 'png' })).data, 'base64');

/** Let the page load and settle: frames run while real time lets network, idle and GPU work finish. */
async function settle(ms) {
  for (let t = 0; t < ms; t += 100) {
    await step(100);
    await page.waitForTimeout(40);
  }
}

let cur = [W / 2, H / 2];
const started = Date.now();
const isWanted = (shot) => !ONLY || ONLY.split(',').some((s) => shot.id.startsWith(s));
// A shot is needed if it is wanted, or if a needed shot continues from it (same page, no url).
const needed = SHOTS.map(isWanted);
for (let i = SHOTS.length - 2; i >= 0; i--) needed[i] ||= !SHOTS[i + 1].url && needed[i + 1];
for (const [i, shot] of SHOTS.entries()) {
  const wanted = isWanted(shot);
  if (!needed[i]) continue;
  if (shot.url) {
    await page.goto(site + shot.url, { waitUntil: 'load' });
    await settle(2500);
    if (shot.scrollTo) {
      // Visit the section first so its thumbnails render, then start from there.
      await page.evaluate(([sel, off]) => scrollTo({ top: document.querySelector(sel).getBoundingClientRect().top + scrollY + off, behavior: 'instant' }), [shot.scrollTo, shot.scrollOffset || 0]);
      await settle(3000);
    }
    await page.evaluate(() => document.fonts.ready);
    // Clicks made before recording starts (not in the video); the cursor starts where they end.
    for (const target of shot.setup || []) {
      const at = await target(page);
      if (!at) {
        await settle(1500);
        continue;
      }
      cur = at;
      await page.mouse.move(cur[0], cur[1]);
      await page.mouse.down();
      await page.mouse.up();
      await settle(800);
    }
  }
  if (shot.cursor) cur = shot.cursor;
  await page.mouse.move(cur[0], cur[1]);

  const steps = shot.steps.map((s) => ({ ...s }));
  const track = [];
  const clicks = [];
  let ring = -99;
  let move = null;
  let scroll = null;
  const enc = wanted ? ffmpeg(path.join(OUT, `${shot.id}.mp4`)) : null;
  for (let f = 0; f < Math.min(shot.frames, MAX); f++) {
    for (const s of steps.filter((s) => s.at === f)) {
      if (s.move) {
        const to = typeof s.move === 'function' ? await s.move(page) : s.move;
        move = { from: cur, to, f0: f, dur: s.dur };
      }
      if (s.scroll) scroll = { from: await page.evaluate(() => scrollY), by: s.scroll, f0: f, dur: s.dur };
      if (s.click) {
        await page.mouse.down();
        await page.mouse.up();
        ring = f;
        clicks.push(f);
      }
      if (s.down) {
        await page.mouse.down();
        ring = f;
        clicks.push(f);
      }
      if (s.up) await page.mouse.up();
    }
    if (move) {
      const k = Math.min(1, (f - move.f0) / move.dur);
      const e = ease(k);
      cur = [move.from[0] + (move.to[0] - move.from[0]) * e, move.from[1] + (move.to[1] - move.from[1]) * e];
      await page.mouse.move(cur[0], cur[1]);
      if (k >= 1) move = null;
    }
    if (scroll) {
      const k = Math.min(1, (f - scroll.f0) / scroll.dur);
      await page.evaluate((y) => scrollTo({ top: y, behavior: 'instant' }), scroll.from + scroll.by * ease(k));
      if (k >= 1) scroll = null;
    }
    const rk = (f - ring) / 12; // click ring: grows and fades over 12 frames
    await page.evaluate(([x, y, rk]) => {
      const c = document.getElementById('rec-cursor');
      const r = document.getElementById('rec-ring');
      if (!c) return;
      c.style.transform = `translate(${x - 5}px, ${y - 3}px) scale(${rk >= 0 && rk < 0.4 ? 0.9 : 1})`;
      const on = rk >= 0 && rk <= 1;
      r.style.opacity = on ? String(1 - rk) : '0';
      r.style.transform = `translate(${x}px, ${y}px) scale(${on ? 0.4 + rk * 0.8 : 1})`;
    }, [cur[0], cur[1], rk]);
    track.push([Math.round(cur[0] * 10) / 10, Math.round(cur[1] * 10) / 10]);
    await step(1000 / FPS);
    if (enc) {
      const png = await capture();
      if (!enc.ff.stdin.write(png)) await new Promise((r) => enc.ff.stdin.once('drain', r));
    } else {
      await page.waitForTimeout(5);
    }
  }
  if (enc) {
    enc.ff.stdin.end();
    await enc.done;
    fs.writeFileSync(path.join(OUT, `${shot.id}.cursor.json`), JSON.stringify({
      shot: shot.id, note: shot.note, fps: FPS, size: [W * DPR, H * DPR], scale: DPR,
      about: 'cursor tip per frame in video pixels ([x, y] = CSS px × scale); clicks = frames where the mouse was pressed',
      clicks, frames: track.map(([x, y]) => [Math.round(x * DPR), Math.round(y * DPR)]),
    }));
  }
  console.log(`${wanted ? 'recorded' : 'skipped '} ${shot.id} (${shot.frames} frames) · ${Math.round((Date.now() - started) / 1000)} s`);
}
await browser.close();
server.close();
console.log(`Done: ${OUT}`);
