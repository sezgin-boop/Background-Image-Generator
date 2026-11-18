// Makes the sale ad (tools/posts/sale.html): seven slides for a sale (Black Friday) made to run as a
// paid ad, each saying plainly what Hueloop is and what people get: the offer, all the backgrounds,
// what you get with Pro, who it's for and why, the plugins (Premiere Pro, After Effects, Claude,
// Figma), any color, and three steps to start free (the sale is on hueloop.app). No prices and no
// code: the site shows both. 1080 × 1350 for Instagram / Facebook and 1080 × 1920 for TikTok, with
// the ad text (AD.txt: primary text, headline, a headline per card, TikTok's text, the link), into
// tools/posts/out/sale-<code>/ and sale-<code>-tiktok/, each with a zip.
//
//   node tools/make-sale.mjs --name="Black Friday" --percent=30 --code=BLACKFRIDAY --ends=2026-11-27T00:00:00Z

import { chromium } from 'playwright';
import http from 'http';
import fs from 'fs';
import path from 'path';

const root = path.resolve(path.dirname(new URL(import.meta.url).pathname), '..');
const arg = (k) => process.argv.find((a) => a.startsWith(`--${k}=`))?.slice(k.length + 3);
const OUT = path.resolve(arg('out') || path.join(root, 'tools', 'posts', 'out'));
const { zipStore } = await import(path.join(root, 'js/zip.js'));

const TYPES = { '.html': 'text/html; charset=utf-8', '.js': 'text/javascript', '.css': 'text/css', '.json': 'application/json', '.png': 'image/png', '.webp': 'image/webp', '.jpg': 'image/jpeg', '.svg': 'image/svg+xml' };
const server = http.createServer((q, r) => {
  const c = decodeURIComponent(q.url.split('?')[0]);
  const p = path.join(root, c);
  if (c.includes('..') || !fs.existsSync(p) || !fs.statSync(p).isFile()) {
    r.writeHead(404);
    return r.end();
  }
  r.writeHead(200, { 'Content-Type': TYPES[path.extname(p)] || 'application/octet-stream' });
  fs.createReadStream(p).pipe(r);
});
await new Promise((r) => server.listen(0, '127.0.0.1', r));
const BASE = `http://127.0.0.1:${server.address().port}`;

const NAME = arg('name') || 'Black Friday';
const PERCENT = Number(arg('percent') || 30);
const CODE = arg('code') || 'BLACKFRIDAY';
const ENDS = arg('ends') || '';
// The last day the code works (it stops at the start of --ends).
const until = ENDS ? new Date(Date.parse(ENDS) - 1).toLocaleDateString('en', { month: 'long', day: 'numeric', timeZone: 'UTC' }) : '';
const caption = `AD TEXT (${NAME})

Link: https://hueloop.app/?utm_source=ads&utm_campaign=${CODE.toLowerCase()}#sale
Button: Learn more

Primary text (Instagram / Facebook):
${'${ALL}'}+ moving backgrounds for your videos, Reels and screens 🎬
Hueloop Pro is ${PERCENT}% off for ${NAME}${until ? `, until ${until}` : ''}.

∞ Unlimited exports
🎬 4K loops at 60 fps for your edits
🖥 8K and live wallpapers
✨ ${'${PRO}'}+ Pro looks, in any color
🧩 Free plugins for Premiere Pro, After Effects (with Claude) and Figma

Start free on hueloop.app

Headline: Hueloop Pro · ${PERCENT}% off
Description: ${NAME}${until ? `, until ${until}` : ''}

Card headlines (one per slide, carousel ads):
1  ${PERCENT}% off Hueloop Pro
2  ${'${ALL}'}+ moving backgrounds
3  What you get with Pro
4  Made for creators
5  Plugins for Premiere, AE & Figma
6  Any color, in one tap
7  Try it free on hueloop.app

TikTok ad text:
Moving backgrounds for your edits and screens. Hueloop Pro is ${PERCENT}% off${until ? ` until ${until.replace(/^(\w{3})\w*/, '$1')}` : ''} 🖤
`;

const exe = ['/opt/pw-browsers/chromium', process.env.CHROMIUM_PATH].find((p) => p && fs.existsSync(p) && fs.statSync(p).isFile());
const browser = await chromium.launch({ ...(exe ? { executablePath: exe } : {}), args: ['--use-gl=angle', '--use-angle=swiftshader', '--enable-unsafe-swiftshader', '--ignore-gpu-blocklist'] });
for (const TT of [false, true]) {
  const H = TT ? 1920 : 1350;
  const key = `sale-${CODE.toLowerCase()}${TT ? '-tiktok' : ''}`;
  const dir = path.join(OUT, key);
  fs.rmSync(dir, { recursive: true, force: true });
  fs.mkdirSync(dir, { recursive: true });
  const page = await browser.newPage({ viewport: { width: 1080, height: H } });
  page.on('pageerror', (e) => console.error(`  ${key}: ${e.message}`));
  const qs = new URLSearchParams({ name: NAME, percent: String(PERCENT), ends: ENDS, ...(TT ? { size: 'tiktok' } : {}) });
  await page.goto(`${BASE}/tools/posts/sale.html?${qs}`);
  await page.waitForFunction(() => window.__ready, null, { timeout: 600000 });
  const count = await page.evaluate(() => window.__slides);
  const files = [];
  for (let i = 0; i < count; i++) {
    await page.evaluate((k) => document.querySelectorAll('.slide').forEach((s, j) => s.classList.toggle('off', j !== k)), i);
    const file = `${key}-${String(i + 1).padStart(2, '0')}.jpg`;
    await page.screenshot({ path: path.join(dir, file), type: 'jpeg', quality: 94, timeout: 300000 });
    files.push(file);
  }
  const [pro, all] = (await page.evaluate(() => [window.__pro, window.__all])).map(String);
  await page.close();
  fs.writeFileSync(path.join(dir, 'AD.txt'), caption.replaceAll('${PRO}', pro).replaceAll('${ALL}', all));
  files.push('AD.txt');
  const base = `Hueloop-${NAME.replace(/[^A-Za-z0-9]+/g, '-')}-${TT ? 'TikTok' : 'Instagram'}`;
  const zip = zipStore(files.map((f) => ({ name: `${base}/${f}`, data: new Uint8Array(fs.readFileSync(path.join(dir, f))) })));
  fs.writeFileSync(path.join(dir, `${base}.zip`), Buffer.from(await zip.arrayBuffer()));
  console.log(`${key}: ${count} slides → ${path.relative(process.cwd(), path.join(dir, `${base}.zip`))}`);
}
await browser.close();
server.close();
