// Makes the Hueloop reels (tools/reels/reels.js) as MP4 files for Instagram Reels, TikTok and
// YouTube Shorts (1080 × 1920, 30 fps, silent: add music in the app), with a cover picture each.
// Each opens on a hook that says what Hueloop is, and ends on a moving end card with the address.
// The native-looking ones (tools/reels/native-reels.js: a phone screen recording of the real studio,
// and quiet mood loops) are made the same way, each with its post caption in <name>-caption.txt; a
// phone reel first takes pictures of the studio on a phone (tools/reels/capture-phone.mjs), kept in
// tools/reels/out/screens/<name>/ (--recapture takes them again).
//
//   node tools/make-reels.mjs                         every reel, into tools/reels/out/
//   node tools/make-reels.mjs --only=showcase         one reel
//   node tools/make-reels.mjs --only=showcase --at=1.5,6,13   just those moments, as pictures
//   --out=<folder>                                    somewhere else
//   --art=<folder>                                    a picture a reel names under `art` (not Hueloop's,
//                                                     not kept in this repo): served from that folder
//   --repeat=<minutes>                                a wide 'wallpaper' reel played over and over into a
//                                                     <name>-<minutes>min.mp4 (needs ffmpeg; nothing redrawn)
//   --bg=0.67                                         backgrounds drawn smaller and scaled up: much
//                                                     quicker without a graphics chip (words stay sharp)

import { chromium } from 'playwright';
import http from 'http';
import fs from 'fs';
import path from 'path';
import { execFileSync } from 'child_process';

const root = path.resolve(path.dirname(new URL(import.meta.url).pathname), '..');
const arg = (k) => process.argv.find((a) => a.startsWith(`--${k}=`))?.slice(k.length + 3);
const OUT = path.resolve(arg('out') || path.join(root, 'tools', 'reels', 'out'));
const at = arg('at');
const bg = arg('bg');
const ART = arg('art') ? path.resolve(arg('art')) : null;
const { REELS } = await import(path.join(root, 'tools/reels/reels.js'));
const { NATIVE, automation } = await import(path.join(root, 'tools/reels/native-reels.js'));
const { capturePhone } = await import(path.join(root, 'tools/reels/capture-phone.mjs'));
const names = arg('only') ? arg('only').split(',') : [...Object.keys(REELS), ...Object.keys(NATIVE)];

const TYPES = { '.html': 'text/html; charset=utf-8', '.js': 'text/javascript', '.mjs': 'text/javascript', '.css': 'text/css', '.json': 'application/json', '.png': 'image/png', '.webp': 'image/webp', '.jpg': 'image/jpeg', '.svg': 'image/svg+xml' };
// The site as Cloudflare Pages serves it (clean addresses, so the studio opens for the phone
// pictures), without its server functions.
const server = http.createServer((q, r) => {
  const c = decodeURIComponent(q.url.split('?')[0]);
  const p = ART && c.startsWith('/art/') ? path.join(ART, c.slice(5)) : path.join(root, c);
  const file = c.includes('..') || q.url.startsWith('/api/') ? null : (c.endsWith('/') ? [path.join(p, 'index.html')] : [p, `${p}.html`, path.join(p, 'index.html')]).find((f) => fs.existsSync(f) && fs.statSync(f).isFile());
  if (!file) {
    r.writeHead(404);
    return r.end();
  }
  r.writeHead(200, { 'Content-Type': TYPES[path.extname(file)] || 'application/octet-stream' });
  fs.createReadStream(file).pipe(r);
});
await new Promise((r) => server.listen(0, '127.0.0.1', r));
const BASE = `http://127.0.0.1:${server.address().port}`;

const exe = ['/opt/pw-browsers/chromium', process.env.CHROMIUM_PATH].find((p) => p && fs.existsSync(p) && fs.statSync(p).isFile());
// A real graphics chip makes this much faster; without one, Chromium draws in software.
const browser = await chromium.launch({ ...(exe ? { executablePath: exe } : {}), args: ['--use-gl=angle', '--use-angle=swiftshader', '--enable-unsafe-swiftshader', '--ignore-gpu-blocklist'] });
fs.mkdirSync(OUT, { recursive: true });
for (const name of names) {
  const native = NATIVE[name];
  if (!REELS[name] && !native) throw new Error(`No reel called ${name}: ${[...Object.keys(REELS), ...Object.keys(NATIVE)].join(', ')}`);
  if (native?.kind === 'phone') {
    const dir = path.join(root, 'tools', 'reels', 'out', 'screens', name);
    if (process.argv.includes('--recapture') || !fs.existsSync(path.join(dir, 'screens.json'))) {
      console.log(`  ${name}: taking pictures of the studio on a phone…`);
      await capturePhone(browser, BASE, native.capture, dir);
    }
  }
  const ctx = await browser.newContext({ acceptDownloads: true, viewport: { width: 400, height: 600 } });
  const page = await ctx.newPage();
  page.on('pageerror', (e) => console.error(`  ${name}: ${e.message}`));
  const saved = [];
  page.on('download', async (d) => {
    const file = path.join(OUT, d.suggestedFilename());
    saved.push(d.saveAs(file).then(() => file));
  });
  await page.goto(`${BASE}/tools/reels/${native ? 'native' : 'reel'}.html?reel=${name}${at ? `&at=${at}` : ''}${bg ? `&bg=${bg}` : ''}${ART && native?.art ? '&art=1' : ''}`);
  await page.waitForFunction(() => window.__ready, null, { timeout: 60000 });
  const t0 = Date.now();
  const tick = setInterval(async () => {
    const p = await page.evaluate(() => window.__progress || 0).catch(() => 0);
    if (p) process.stdout.write(`\r  ${name}: ${Math.round(p * 100)}%`);
  }, 5000);
  const res = await page.evaluate(() => window.__run());
  clearInterval(tick);
  await page.waitForTimeout(500);
  const files = await Promise.all(saved);
  if (native?.comment && !at) fs.writeFileSync(path.join(OUT, `${name}-automation.txt`), automation(native));
  if (native?.caption && !at) {
    const file = path.join(OUT, `${name}-caption.txt`);
    fs.writeFileSync(file, `${native.caption}\n`);
    files.push(file);
  }
  // A long loop for YouTube: the one loop, played over and over, copied as it is (no new drawing).
  const minutes = Number(arg('repeat'));
  if (minutes > 0 && native?.kind === 'wallpaper' && native.wide && !at) {
    const one = files.find((f) => f.endsWith('.mp4'));
    const long = one.replace(/\.mp4$/, `-${minutes}min.mp4`);
    const times = Math.ceil((minutes * 60) / res.seconds);
    execFileSync('ffmpeg', ['-y', '-loglevel', 'error', '-stream_loop', String(times - 1), '-i', one, '-c', 'copy', '-movflags', '+faststart', long]);
    files.push(long);
  }
  console.log(`\r${name}: ${res.seconds.toFixed(1)} s reel, made in ${Math.round((Date.now() - t0) / 1000)} s\n  ${files.map((f) => path.relative(process.cwd(), f)).join('\n  ')}`);
  await ctx.close();
}
await browser.close();
server.close();
