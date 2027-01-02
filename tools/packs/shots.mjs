// A pack's shop pictures and preview video, drawn from its own backgrounds (run it before
// tools/make-pack.mjs, which puts them in the private file):
//
//   node tools/packs/shots.mjs covers          the covers and the thumbnail (about a minute)
//   node tools/packs/shots.mjs video [n/of]    the preview video's frames; run 1/2 and 2/2 side by side
//   node tools/packs/shots.mjs film            the frames made into preview.mp4 and preview.mov (ffmpeg)
//
// Needs Playwright with Chromium. Works in tools/packs/out/new-year/ (not committed).

import { chromium } from 'playwright';
import { execFileSync } from 'child_process';
import http from 'http';
import fs from 'fs';
import path from 'path';
import { CLIPS } from './new-year.mjs';

const root = path.resolve(path.dirname(new URL(import.meta.url).pathname), '../..');
const OUT = path.join(root, 'tools/packs/out/new-year');
const SHOTS = path.join(OUT, 'shots');
const FRAMES = path.join(OUT, 'frames');
const [what = 'covers', part = '1/1'] = process.argv.slice(2);
for (const d of [SHOTS, FRAMES, path.join(OUT, 'covers')]) fs.mkdirSync(d, { recursive: true });

const FPS = 24;
/** The preview video: [clip or 'film', where in the loop (the film: seconds), seconds, caption]. */
const CUT = [
  ['Golden Willows', 0.22, 2.6, 'title'], ['City at Midnight', 0.5, 2.2], ['Rose Peonies', 0.2, 1.8], ['Black Tie', 0.2, 1.4], ['Champagne Rise', 0.3, 1.6],
  ['Silver Night', 0.44, 1.8], ['Sparkler Trails', 0.2, 1.6], ['First Light', 0.2, 1.4], ['Grand Finale', 0.5, 2.4], ['film', 7, 6.6, ''],
];

// ---------------------------------------------------------------- drawing

const TYPES = { '.html': 'text/html', '.js': 'text/javascript', '.mjs': 'text/javascript', '.css': 'text/css', '.woff2': 'font/woff2', '.webp': 'image/webp' };
const exe = ['/opt/pw-browsers/chromium', process.env.CHROMIUM_PATH].find((p) => p && fs.existsSync(p) && fs.statSync(p).isFile());
const launch = () => chromium.launch({ ...(exe ? { executablePath: exe } : {}), args: ['--use-gl=angle', '--use-angle=swiftshader', '--enable-unsafe-swiftshader', '--ignore-gpu-blocklist'] });

/** Draw jobs: { kind: a clip's name or 'film', shape, t, w, out }. Pictures already there are kept. */
async function draw(jobs) {
  const todo = jobs.filter((j) => !fs.existsSync(j.out));
  if (!todo.length) return;
  const server = http.createServer((q, res) => {
    const f = path.join(root, decodeURIComponent(q.url.split('?')[0]));
    if (!f.startsWith(root) || !fs.existsSync(f) || !fs.statSync(f).isFile()) return res.writeHead(404).end();
    res.writeHead(200, { 'content-type': TYPES[path.extname(f)] || 'application/octet-stream' });
    fs.createReadStream(f).pipe(res);
  }).listen(0, '127.0.0.1');
  await new Promise((r) => server.once('listening', r));
  const browser = await launch();
  const page = await browser.newPage();
  await page.goto(`http://127.0.0.1:${server.address().port}/offline.html`);
  await page.evaluate(async () => {
    const [P, St, F, R, L, K] = await Promise.all(['/js/presets.js', '/js/state.js', '/js/frame.js', '/js/renderer.js', '/js/layers.js', '/tools/packs/new-year.mjs'].map((u) => import(u)));
    const tools = { byId: (id) => P.SCENE_PRESETS.find((x) => x.id === id), hydrate: St.hydrate, clone: St.clone };
    const r = new R.Renderer(document.createElement('canvas'), { preserveDrawingBuffer: true, exact: true });
    const memo = new Map();
    window.shot = async (j) => {
      const sh = K.SHAPES[j.shape];
      const key = j.kind + j.shape;
      if (!memo.has(key)) memo.set(key, j.kind === 'film' ? K.filmFrames(sh, tools) : K.clipState(K.CLIPS.find((c) => c.file === j.kind), sh, tools));
      const m = memo.get(key);
      const [s, t] = j.kind === 'film' ? m(j.t) : [m, j.t];
      await L.fontsReady(s);
      F.renderFrame(r, s, t, { width: j.w, height: Math.round((j.w * sh.h) / sh.w / 2) * 2 });
      return r.canvas.toDataURL('image/jpeg', 0.94);
    };
  });
  for (const j of todo) fs.writeFileSync(j.out, Buffer.from((await page.evaluate((x) => window.shot(x), j)).split(',')[1], 'base64'));
  await browser.close();
  server.close();
}

const slug = (s) => s.toLowerCase().replace(/ /g, '-');
const shot = (kind, shape, t, w) => ({ kind, shape, t, w, out: path.join(SHOTS, `${slug(kind)}-${t}-${shape}-${w}.jpg`) });
const src = (f) => `data:image/jpeg;base64,${fs.readFileSync(f).toString('base64')}`;

// ---------------------------------------------------------------- covers

const fontFace = () => {
  const own = fs.readdirSync(OUT).find((f) => f.startsWith('font-Instrument'));
  if (!own) throw new Error('Run tools/make-pack.mjs once first: it fetches the fonts.');
  return `${fs.readFileSync(path.join(OUT, own), 'utf8')}@font-face{font-family:Inter;font-weight:300 900;src:url(data:font/woff2;base64,${fs.readFileSync(path.join(root, 'fonts/inter-latin.woff2')).toString('base64')})}`;
};
const CSS = () => `${fontFace()}*{box-sizing:border-box;margin:0}body{width:1280px;height:720px;overflow:hidden;position:relative;color:#fff8ea;background:#07060d;font:500 22px/1.4 Inter,sans-serif}
h1,h2{font-family:'Instrument Serif',serif;font-weight:400;letter-spacing:-.02em;line-height:.9}img{display:block}.bg{position:absolute;inset:0;width:100%;height:100%;object-fit:cover}.shade{position:absolute;inset:0}
.f{border-radius:14px;box-shadow:0 0 0 1px rgba(255,255,255,.14),0 24px 60px rgba(0,0,0,.55);object-fit:cover}.muted{color:rgba(255,248,234,.74)}`;

async function covers() {
  const big = {
    finale: shot('Grand Finale', 'wide', 0.62, 2560), city: shot('City at Midnight', 'wide', 0.62, 1920), willows: shot('Golden Willows', 'wide', 0.3, 1920),
    year: shot('film', 'wide', 11.6, 1920), three: shot('film', 'wide', 7.5, 960), two: shot('film', 'wide', 8.5, 960), one: shot('film', 'wide', 9.4, 960),
    roseTall: shot('Rose Peonies', 'tall', 0.28, 720), yearTall: shot('film', 'tall', 11.6, 720), willowsTall: shot('Golden Willows', 'tall', 0.3, 720),
  };
  const grid = [...CLIPS.map((c) => [c.file, shot(c.file, 'wide', c.still, 640)]), ['Countdown film', shot('film', 'wide', 11.5, 640)]];
  await draw([...Object.values(big), ...grid.map((g) => g[1])]);
  const im = Object.fromEntries(Object.entries(big).map(([k, j]) => [k, src(j.out)]));
  const box = (img, x, y, w, h, r = 14) => `<img class="f" style="position:absolute;left:${x}px;top:${y}px;width:${w}px;height:${h}px;border-radius:${r}px" src="${img}">`;
  const pages = {
    'cover-1': `<img class="bg" src="${im.finale}" style="object-position:50% 30%"><div class="shade" style="background:linear-gradient(180deg,rgba(7,6,13,0) 34%,rgba(7,6,13,.86) 82%,#07060d)"></div>
      <div style="position:absolute;left:64px;right:64px;bottom:54px"><h1 style="font-size:138px">New Year Fireworks</h1><p style="margin-top:22px;font-size:29px" class="muted">${CLIPS.length} moving 4K backgrounds, wide and tall, and a countdown to 2027</p></div>`,
    'cover-2': `<div style="padding:46px 56px"><h2 style="font-size:54px">Every background in the pack</h2><div style="display:grid;grid-template-columns:repeat(5,1fr);gap:26px 16px;margin-top:34px">${grid.map(([n, j]) => `<div><img class="f" style="width:100%;aspect-ratio:16/9;border-radius:10px;box-shadow:0 0 0 1px rgba(255,255,255,.12)" src="${src(j.out)}"><p style="margin-top:8px;font-size:18px" class="muted">${n}</p></div>`).join('')}</div></div>`,
    'cover-3': `<div class="shade" style="background:radial-gradient(900px 600px at 70% 30%,#33183f,transparent 70%),#07060d"></div><div style="position:absolute;left:64px;top:56px"><h2 style="font-size:92px">Wide for<br>screens</h2></div><div style="position:absolute;right:64px;bottom:56px;text-align:right"><h2 style="font-size:92px">Tall for<br>phones</h2></div>
      ${box(im.city, 64, 290, 664, 374)}${box(im.willowsTall, 580, 56, 200, 356, 24)}${box(im.roseTall, 798, 56, 200, 356, 24)}${box(im.yearTall, 1016, 56, 200, 356, 24)}`,
    'cover-4': `${box(im.year, 350, 56, 874, 492)}${[im.three, im.two, im.one].map((x, i) => box(x, 56, 56 + i * 170, 270, 152)).join('')}
      <div style="position:absolute;left:56px;right:56px;bottom:46px;display:flex;justify-content:space-between;align-items:flex-end"><h2 style="font-size:70px">Ten to one, then 2027</h2><p class="muted" style="text-align:right">A finished 20-second film.<br>Press play at 23:59:50.</p></div>`,
    'cover-5': `<img class="bg" src="${im.willows}" style="filter:brightness(.42) blur(3px);transform:scale(1.03)"><div style="position:absolute;inset:56px 64px"><h2 style="font-size:84px">What you get</h2><div style="display:grid;grid-template-columns:1fr 1fr;gap:0 56px;margin-top:34px">${[[CLIPS.length, 'seamless loops, in 4K'], [2, 'shapes for each: wide and tall'], [1, 'countdown film, 20 seconds'], [CLIPS.length * 2, 'still images'], [1, 'live countdown that ticks to midnight'], [0, 'watermarks. MP4, ready to use']].map(([n, t]) => `<div style="display:flex;align-items:center;gap:24px;padding:29px 0;border-top:1px solid rgba(255,248,234,.28)"><b style="flex:none;width:104px;font:400 92px/.9 'Instrument Serif',serif;color:#ffd890">${n}</b><span style="font-size:26px;line-height:1.3">${t}</span></div>`).join('')}</div></div>`,
    thumbnail: `<img class="bg" src="${im.year}">`,
  };
  const css = CSS();
  const browser = await launch();
  for (const [name, html] of Object.entries(pages)) {
    const size = name === 'thumbnail' ? { width: 600, height: 600 } : { width: 1280, height: 720 };
    const page = await browser.newPage({ viewport: size, deviceScaleFactor: 2 });
    await page.setContent(`<style>${css}body{width:${size.width}px;height:${size.height}px}</style>${html}`, { waitUntil: 'load' });
    await page.evaluate(() => document.fonts.ready);
    await page.screenshot({ path: path.join(OUT, 'covers', `${name}.jpg`), type: 'jpeg', quality: 92 });
    await page.close();
  }
  await browser.close();
  console.log(`${Object.keys(pages).length} pictures in tools/packs/out/new-year/covers`);
}

// ---------------------------------------------------------------- the preview video

const segments = [];
for (const [kind, from, seconds, caption] of CUT) {
  const at = segments.reduce((n, s) => n + s.count, 0);
  segments.push({ kind, from, at, count: Math.round(seconds * FPS), caption: caption ?? kind });
}
const frameFile = (n) => path.join(FRAMES, `${String(n).padStart(4, '0')}.jpg`);

async function video() {
  const [n, of] = part.split('/').map(Number);
  const jobs = segments.flatMap((s) => Array.from({ length: s.count }, (_, i) => ({
    kind: s.kind, shape: 'wide', w: 1280, t: s.kind === 'film' ? s.from + i / FPS : (s.from + i / FPS / 12) % 1, out: frameFile(s.at + i),
  })));
  await draw(jobs.filter((_, i) => i % of === n - 1));
}

async function film() {
  const total = segments.at(-1).at + segments.at(-1).count;
  for (let i = 0; i < total; i++) if (!fs.existsSync(frameFile(i))) throw new Error(`Frame ${i} is missing: run "video" first.`);
  // The captions, as see-through pictures laid over their part of the video.
  const css = CSS();
  const browser = await launch();
  const page = await browser.newPage({ viewport: { width: 1280, height: 720 } });
  const caps = [];
  for (const s of segments.filter((x) => x.caption)) {
    const html = s.caption === 'title'
      ? '<div class="shade" style="background:linear-gradient(180deg,transparent 45%,rgba(7,6,13,.8))"></div><div style="position:absolute;left:56px;bottom:48px"><h1 style="font-size:122px">New Year Fireworks</h1><p style="margin-top:16px;font-size:27px" class="muted">14 moving 4K backgrounds</p></div>'
      : `<div style="position:absolute;left:44px;bottom:38px;padding:10px 20px 11px;border-radius:99px;background:rgba(7,6,13,.55);font-size:24px">${s.caption}</div>`;
    await page.setContent(`<style>${css}body{background:transparent}</style>${html}`, { waitUntil: 'load' });
    await page.evaluate(() => document.fonts.ready);
    const file = path.join(SHOTS, `caption-${caps.length}.png`);
    await page.screenshot({ path: file, omitBackground: true });
    caps.push({ file, from: s.at / FPS, to: (s.at + s.count) / FPS });
  }
  await browser.close();
  const inputs = caps.flatMap((c) => ['-i', c.file]);
  const chain = caps.map((c, i) => `${i ? `[v${i}]` : '[0:v]'}[${i + 1}:v]overlay=enable='gte(t,${c.from.toFixed(3)})*lt(t,${(c.to - 0.01).toFixed(3)})'[v${i + 1}]`).join(';');
  const mp4 = path.join(OUT, 'preview.mp4');
  execFileSync('ffmpeg', ['-v', 'error', '-y', '-framerate', String(FPS), '-i', path.join(FRAMES, '%04d.jpg'), ...inputs, '-filter_complex', `${chain};[v${caps.length}]scale=out_color_matrix=bt709:out_range=tv,format=yuv420p[out]`, '-map', '[out]',
    '-c:v', 'libx264', '-preset', 'slow', '-crf', '23', '-colorspace', 'bt709', '-color_primaries', 'bt709', '-color_trc', 'bt709', '-movflags', '+faststart', mp4]);
  // Gumroad's covers take a .mov: the same video in the other wrapper.
  execFileSync('ffmpeg', ['-v', 'error', '-y', '-i', mp4, '-c', 'copy', '-movflags', '+faststart', path.join(OUT, 'preview.mov')]);
  console.log(`preview.mp4  ${(total / FPS).toFixed(1)} s  ${(fs.statSync(mp4).size / 1e6).toFixed(1)} MB`);
}

await { covers, video, film }[what]();
