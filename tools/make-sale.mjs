// Makes the sale posts (tools/posts/sale.html): seven slides for a sale (Black Friday) that show what
// people get: the offer, 4K loops for edits, wallpapers for every screen, the Pro looks, any color,
// Free vs Pro, and the prices with the code to type at checkout. 1080 × 1350 for Instagram and
// 1080 × 1920 for TikTok's photo mode, with the caption, into tools/posts/out/sale-<code>/ and
// sale-<code>-tiktok/, each with a zip. --duration is how long Monthly keeps the discount
// (once, repeating or forever, as set on the code in Lemon Squeezy).
//
//   node tools/make-sale.mjs --name="Black Friday" --percent=30 --code=BLACKFRIDAY --ends=2026-11-27T00:00:00Z --duration=once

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
const DURATION = arg('duration') || 'once';
const until = ENDS ? new Date(ENDS).toLocaleDateString('en', { month: 'long', day: 'numeric', timeZone: 'UTC' }) : '';
const caption = `${NAME}: ${PERCENT}% off Hueloop Pro 🖤 Here's what you get:

∞ Unlimited exports
🎬 4K video loops at 60 fps for your edits, Reels and streams
🖥 8K wallpapers for every screen, and live ones that move
✨ Every Pro background, in any color
🚫 No watermark

Type ${CODE} at checkout${until ? `, until ${until}` : ''}. Link in bio: hueloop.app

Save this for your next edit 📌

#blackfriday #blackfridaydeals #motionbackground #videoediting #hueloop`;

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
  const qs = new URLSearchParams({ name: NAME, percent: String(PERCENT), code: CODE, ends: ENDS, duration: DURATION, ...(TT ? { size: 'tiktok' } : {}) });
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
  await page.close();
  fs.writeFileSync(path.join(dir, 'CAPTION.txt'), `${caption}\n`);
  files.push('CAPTION.txt');
  const base = `Hueloop-${NAME.replace(/[^A-Za-z0-9]+/g, '-')}-${TT ? 'TikTok' : 'Instagram'}`;
  const zip = zipStore(files.map((f) => ({ name: `${base}/${f}`, data: new Uint8Array(fs.readFileSync(path.join(dir, f))) })));
  fs.writeFileSync(path.join(dir, `${base}.zip`), Buffer.from(await zip.arrayBuffer()));
  console.log(`${key}: ${count} slides → ${path.relative(process.cwd(), path.join(dir, `${base}.zip`))}`);
}
await browser.close();
server.close();
