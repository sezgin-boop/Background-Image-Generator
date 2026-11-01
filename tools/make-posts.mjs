// Makes the carousel posts for the groups of new presets (tools/posts/groups.js): six 1080 × 1350
// slides each, the captions, and one zip with them and the group's reel (made first by
// `node tools/make-reels.mjs --only=new-<group>`, which has a reel for each group).
//
//   node tools/make-posts.mjs --only=analog          one group, into tools/posts/out/analog/
//   node tools/make-posts.mjs                         every group
//   --out=<folder>                                    somewhere else
//   --reels=<folder>                                  where the reels are (tools/reels/out/)
//
// Each group's folder ends up with carousel/, reel/, CAPTIONS.txt and Hueloop-New-<Group>.zip.

import { chromium } from 'playwright';
import http from 'http';
import fs from 'fs';
import path from 'path';

const root = path.resolve(path.dirname(new URL(import.meta.url).pathname), '..');
const arg = (k) => process.argv.find((a) => a.startsWith(`--${k}=`))?.slice(k.length + 3);
const OUT = path.resolve(arg('out') || path.join(root, 'tools', 'posts', 'out'));
const REELS = path.resolve(arg('reels') || path.join(root, 'tools', 'reels', 'out'));
const { GROUPS, captions } = await import(path.join(root, 'tools/posts/groups.js'));
const { SCENE_PRESETS } = await import(path.join(root, 'js/presets.js'));
const { zipStore } = await import(path.join(root, 'js/zip.js'));
const names = Object.fromEntries(SCENE_PRESETS.map((p) => [p.id, p.name]));
const keys = arg('only') ? arg('only').split(',') : Object.keys(GROUPS);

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

const exe = ['/opt/pw-browsers/chromium', process.env.CHROMIUM_PATH].find((p) => p && fs.existsSync(p) && fs.statSync(p).isFile());
const browser = await chromium.launch({ ...(exe ? { executablePath: exe } : {}), args: ['--use-gl=angle', '--use-angle=swiftshader', '--enable-unsafe-swiftshader', '--ignore-gpu-blocklist'] });
for (const key of keys) {
  if (!GROUPS[key]) throw new Error(`No group called ${key}: ${Object.keys(GROUPS).join(', ')}`);
  const dir = path.join(OUT, key);
  fs.rmSync(dir, { recursive: true, force: true });
  fs.mkdirSync(path.join(dir, 'carousel'), { recursive: true });
  const page = await browser.newPage({ viewport: { width: 1080, height: 1350 } });
  page.on('pageerror', (e) => console.error(`  ${key}: ${e.message}`));
  await page.goto(`${BASE}/tools/posts/carousel.html?group=${key}`);
  await page.waitForFunction(() => window.__ready, null, { timeout: 600000 });
  const files = [];
  const count = await page.evaluate(() => window.__slides);
  // One slide shown at a time, the page's size: a screenshot of the window, no scrolling.
  for (let i = 0; i < count; i++) {
    await page.evaluate((k) => document.querySelectorAll('.slide').forEach((s, j) => s.classList.toggle('off', j !== k)), i);
    const name = `carousel/new-${key}-${String(i + 1).padStart(2, '0')}.png`;
    await page.screenshot({ path: path.join(dir, name), timeout: 300000 });
    files.push(name);
  }
  await page.close();
  fs.writeFileSync(path.join(dir, 'CAPTIONS.txt'), captions(key, names));
  files.unshift('CAPTIONS.txt');
  // The group's reel, once it's been made (its cover is saved first, the video at the end).
  for (const [from, to] of fs.existsSync(path.join(REELS, `hueloop-reel-new-${key}.mp4`)) ? [[`hueloop-reel-new-${key}.mp4`, `reel/new-${key}-reel.mp4`], [`hueloop-reel-new-${key}-cover.jpg`, `reel/new-${key}-reel-cover.jpg`]] : []) {
    if (!fs.existsSync(path.join(REELS, from))) continue;
    fs.mkdirSync(path.join(dir, 'reel'), { recursive: true });
    fs.copyFileSync(path.join(REELS, from), path.join(dir, to));
    files.push(to);
  }
  const base = `Hueloop-New-${key.split('-').map((w) => w[0].toUpperCase() + w.slice(1)).join('-')}`;
  const zip = zipStore(files.map((f) => ({ name: `${base}/${f}`, data: new Uint8Array(fs.readFileSync(path.join(dir, f))) })));
  fs.writeFileSync(path.join(dir, `${base}.zip`), Buffer.from(await zip.arrayBuffer()));
  console.log(`${key}: ${count} slides${files.some((f) => f.startsWith('reel/')) ? ' + reel' : ' (no reel yet)'} → ${path.relative(process.cwd(), path.join(dir, `${base}.zip`))}`);
}
await browser.close();
server.close();
