// Makes the ready-made preset thumbnails: thumbs/<id>.webp (240 × 150) and js/thumb-hashes.js
// (each preset's fingerprint when its picture was made). Run it after adding or changing presets:
//
//   python3 -m http.server 8123 &          (from the repository root)
//   node tools/make-thumbs.mjs [http://127.0.0.1:8123] [id,id,...]
//
// Needs Playwright with Chromium. Pictures of unchanged presets are kept; pass ids to redo some.

import { chromium } from 'playwright';
import fs from 'fs';
import path from 'path';

const root = path.resolve(path.dirname(new URL(import.meta.url).pathname), '..');
const base = process.argv[2] || 'http://127.0.0.1:8123';
const only = process.argv[3] ? new Set(process.argv[3].split(',')) : null;
const hashFile = path.join(root, 'js/thumb-hashes.js');
const old = fs.existsSync(hashFile) ? JSON.parse(fs.readFileSync(hashFile, 'utf8').match(/=\s*(\{[\s\S]*\});/)[1]) : {};

const exe = ['/opt/pw-browsers/chromium', process.env.CHROMIUM_PATH].find((p) => p && fs.existsSync(p) && fs.statSync(p).isFile());
const browser = await chromium.launch({ ...(exe ? { executablePath: exe } : {}), args: ['--use-gl=angle', '--use-angle=swiftshader', '--enable-unsafe-swiftshader', '--ignore-gpu-blocklist'] });
const page = await browser.newPage({ viewport: { width: 900, height: 600 } });
await page.goto(`${base}/studio.html`);
await page.waitForTimeout(2000);
const ids = await page.evaluate(async () => (await import('/js/presets.js')).SCENE_PRESETS.map((p) => p.id));
const hashes = {};
let made = 0;
for (const id of ids) {
  const hash = await page.evaluate(async (id) => {
    const { SCENE_PRESETS } = await import('/js/presets.js');
    const { presetHash } = await import('/js/preset-thumbs.js');
    return presetHash(SCENE_PRESETS.find((x) => x.id === id));
  }, id);
  hashes[id] = hash;
  const file = path.join(root, 'thumbs', `${id}.webp`);
  if (!only?.has(id) && old[id] === hash && fs.existsSync(file)) continue;
  // A countdown is pictured ten seconds before midnight.
  if (id === 'ny-countdown') await page.clock.setFixedTime(new Date('2026-12-31T23:59:50'));
  const url = await page.evaluate(async (id) => {
    const { SCENE_PRESETS } = await import('/js/presets.js');
    const { hydrate, clone } = await import('/js/state.js');
    const { fontsReady } = await import('/js/layers.js');
    const { renderPixels } = await import('/js/export.js');
    const p = SCENE_PRESETS.find((x) => x.id === id);
    const s = hydrate(clone(p.state));
    s.name = p.name;
    s.preset = p.id;
    await fontsReady(s);
    const { data } = renderPixels(s, 240, 150, 0.12);
    const c = document.createElement('canvas');
    c.width = 240;
    c.height = 150;
    c.getContext('2d').putImageData(new ImageData(new Uint8ClampedArray(data), 240, 150), 0, 0);
    return c.toDataURL('image/webp', 0.86);
  }, id);
  fs.writeFileSync(file, Buffer.from(url.split(',')[1], 'base64'));
  made++;
}
// Pictures of presets that no longer exist.
for (const f of fs.readdirSync(path.join(root, 'thumbs'))) {
  if (f.endsWith('.webp') && !hashes[f.slice(0, -5)]) fs.unlinkSync(path.join(root, 'thumbs', f));
}
fs.writeFileSync(hashFile, `// Made by tools/make-thumbs.mjs: each preset's fingerprint when its thumbnail in thumbs/ was made.\nexport const THUMB_HASHES = ${JSON.stringify(hashes, null, 2)};\n`);
console.log(`thumbnails: ${ids.length} presets, ${made} made`);
await browser.close();
