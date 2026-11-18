// Makes the carousel drops (tools/posts/drops.js): image posts made to stop the scroll and be swiped.
// 1080 × 1350 slides (the hook, the best presets clean, what they can do, the ask to comment), the
// caption and the comment automation sheet, and one zip with them all.
//
//   node tools/make-drops.mjs --only=velvet-flames    one drop, into tools/posts/out/drop-velvet-flames/
//   node tools/make-drops.mjs                          every drop
//   --out=<folder>                                     somewhere else
//   --art=<folder>                                     pictures a drop names under `art` (a game's own
//                                                      art, for a post about its look) that aren't kept
//                                                      in this repo: served from that folder for the post
//   --size=tiktok                                      1080 × 1920 for TikTok's photo mode (the words kept
//                                                      clear of its tabs, caption and buttons), into drop-<name>-tiktok/

import { chromium } from 'playwright';
import http from 'http';
import fs from 'fs';
import path from 'path';

const root = path.resolve(path.dirname(new URL(import.meta.url).pathname), '..');
const arg = (k) => process.argv.find((a) => a.startsWith(`--${k}=`))?.slice(k.length + 3);
const OUT = path.resolve(arg('out') || path.join(root, 'tools', 'posts', 'out'));
const { DROPS, dropCaption, dropAutomation } = await import(path.join(root, 'tools/posts/drops.js'));
const { zipStore } = await import(path.join(root, 'js/zip.js'));
const keys = arg('only') ? arg('only').split(',') : Object.keys(DROPS);
const TT = arg('size') === 'tiktok';
const H = TT ? 1920 : 1350;
const ART = arg('art') ? path.resolve(arg('art')) : null;

const TYPES = { '.html': 'text/html; charset=utf-8', '.js': 'text/javascript', '.css': 'text/css', '.json': 'application/json', '.png': 'image/png', '.webp': 'image/webp', '.jpg': 'image/jpeg', '.svg': 'image/svg+xml' };
const server = http.createServer((q, r) => {
  const c = decodeURIComponent(q.url.split('?')[0]);
  const p = ART && c.startsWith('/art/') ? path.join(ART, c.slice(5)) : path.join(root, c);
  if (c.includes('..') || !fs.existsSync(p) || !fs.statSync(p).isFile()) {
    r.writeHead(404);
    return r.end();
  }
  r.writeHead(200, { 'Content-Type': TYPES[path.extname(p)] || 'application/octet-stream' });
  fs.createReadStream(p).pipe(r);
});
await new Promise((r) => server.listen(0, '127.0.0.1', r));
const BASE = `http://127.0.0.1:${server.address().port}`;

const exe = ['/opt/pw-browsers/chromium', process.env.CHROMIUM_PATH].find((p) => p && fs.existsSync(p) && fs.statSync(p).isFile());
const browser = await chromium.launch({ ...(exe ? { executablePath: exe } : {}), args: ['--use-gl=angle', '--use-angle=swiftshader', '--enable-unsafe-swiftshader', '--ignore-gpu-blocklist'] });
for (const key of keys) {
  const d = DROPS[key];
  if (!d) throw new Error(`No drop called ${key}: ${Object.keys(DROPS).join(', ')}`);
  const dir = path.join(OUT, `drop-${key}${TT ? '-tiktok' : ''}`);
  fs.rmSync(dir, { recursive: true, force: true });
  fs.mkdirSync(dir, { recursive: true });
  const page = await browser.newPage({ viewport: { width: 1080, height: H } });
  page.on('pageerror', (e) => console.error(`  ${key}: ${e.message}`));
  await page.goto(`${BASE}/tools/posts/drop.html?drop=${key}${TT ? '&size=tiktok' : ''}${ART && d.art ? '&art=1' : ''}`);
  await page.waitForFunction(() => window.__ready, null, { timeout: 600000 });
  const count = await page.evaluate(() => window.__slides);
  const files = [];
  for (let i = 0; i < count; i++) {
    await page.evaluate((k) => document.querySelectorAll('.slide').forEach((s, j) => s.classList.toggle('off', j !== k)), i);
    const name = `${key}-${String(i + 1).padStart(2, '0')}.jpg`;
    await page.screenshot({ path: path.join(dir, name), type: 'jpeg', quality: 94, timeout: 300000 });
    files.push(name);
  }
  await page.close();
  fs.writeFileSync(path.join(dir, 'CAPTION.txt'), `${dropCaption(d)}\n`);
  fs.writeFileSync(path.join(dir, 'AUTOMATION.txt'), dropAutomation(d));
  files.push('CAPTION.txt', 'AUTOMATION.txt');
  const base = `Hueloop-${key.split('-').map((w) => w[0].toUpperCase() + w.slice(1)).join('-')}-${TT ? 'TikTok' : 'Carousel'}`;
  const zip = zipStore(files.map((f) => ({ name: `${base}/${f}`, data: new Uint8Array(fs.readFileSync(path.join(dir, f))) })));
  fs.writeFileSync(path.join(dir, `${base}.zip`), Buffer.from(await zip.arrayBuffer()));
  console.log(`${key}: ${count} slides → ${path.relative(process.cwd(), path.join(dir, `${base}.zip`))}`);
}
await browser.close();
server.close();
