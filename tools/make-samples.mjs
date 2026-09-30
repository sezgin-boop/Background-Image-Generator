// Makes the sample pictures that layout templates start with: samples/<name>.webp, each a
// still of a Hueloop preset (so they are ours to use), square so they crop well into any frame.
//
//   python3 -m http.server 8123 &          (from the repository root)
//   node tools/make-samples.mjs [http://127.0.0.1:8123] [--only=samples|beauty|showcase]
//
// Needs Playwright with Chromium. The list of samples is SAMPLES in js/layout/draw.js; the niche
// kits' own pictures (a preset with 3D shapes on it) are listed below.

import { chromium } from 'playwright';
import fs from 'fs';
import path from 'path';

const root = path.resolve(path.dirname(new URL(import.meta.url).pathname), '..');
const args = process.argv.slice(2);
const base = args.find((a) => !a.startsWith('--')) || 'http://127.0.0.1:8123';
const only = args.find((a) => a.startsWith('--only='))?.slice(7).split(',') || null;
const wants = (part) => !only || only.includes(part);
const SIZE = 1200;
const out = path.join(root, 'samples');
fs.mkdirSync(out, { recursive: true });

const browser = await chromium.launch({ args: ['--use-gl=angle', '--use-angle=swiftshader', '--enable-unsafe-swiftshader', '--ignore-gpu-blocklist'] });
const page = await browser.newPage({ viewport: { width: 900, height: 600 } });
await page.goto(`${base}/robots.txt`);
const names = wants('samples') ? await page.evaluate(async () => (await import('/js/layout/draw.js')).SAMPLES) : [];
for (const name of names) {
  const url = await page.evaluate(async ({ name, SIZE }) => {
    const { presetBg } = await import('/js/layout/doc.js');
    const { fontsReady } = await import('/js/layers.js');
    const { renderPixels } = await import('/js/export.js');
    const s = presetBg(name);
    s.canvas.width = SIZE;
    s.canvas.height = SIZE;
    await fontsReady(s);
    const { data } = renderPixels(s, SIZE, SIZE, 0.2);
    const c = document.createElement('canvas');
    c.width = SIZE;
    c.height = SIZE;
    c.getContext('2d').putImageData(new ImageData(new Uint8ClampedArray(data), SIZE, SIZE), 0, 0);
    return c.toDataURL('image/webp', 0.82);
  }, { name, SIZE });
  fs.writeFileSync(path.join(out, `${name}.webp`), Buffer.from(url.split(',')[1], 'base64'));
}
console.log(`samples: ${names.length} made in samples`);

// The Beauty & makeup kit's pictures: pearls, a cream jar, a serum drop… as 3D shapes on presets.
// Shapes are placed in shares of the picture (x, y, w).
const clay = (color, o) => ({ material: 'clay', color, ...o });
const BEAUTY = {
  'beauty-pearls': { bg: 'aura-sakura', solids: [clay('#f7e8ec', { shape: 'sphere', x: 0.1, y: 0.3, w: 0.42 }), clay('#f7e8ec', { shape: 'sphere', x: 0.5, y: 0.46, w: 0.3 }), clay('#f7e8ec', { shape: 'sphere', x: 0.62, y: 0.2, w: 0.2 })] },
  'beauty-jar': { bg: 'peach-mesh', solids: [clay('#f6ece4', { shape: 'cylinder', x: 0.22, y: 0.26, w: 0.56, tilt: 20, yaw: 0, thickness: 0.7 })] },
  'beauty-serum': { bg: 'champagne-drape', solids: [{ shape: 'blob', material: 'glass', color: '#ffe2c4', x: 0.2, y: 0.2, w: 0.6 }] },
  'beauty-bubbles': { bg: 'glossy-bubbles', keep: true, solids: [] },
  'beauty-nude': { bg: 'terracotta-dunes', solids: [clay('#e8c6ae', { shape: 'sphere', x: 0.16, y: 0.34, w: 0.4 }), clay('#d9a58a', { shape: 'cube', x: 0.5, y: 0.42, w: 0.32, yaw: 30 })] },
  'beauty-gold': { bg: 'champagne-drape', solids: [{ shape: 'torus', material: 'chrome', color: '#e2b872', x: 0.2, y: 0.2, w: 0.6, tilt: 55 }] },
  'beauty-blush': { bg: 'soft-pastel', solids: [clay('#f3c9cf', { shape: 'sphere', x: 0.16, y: 0.34, w: 0.4 }), clay('#e9b3a2', { shape: 'cylinder', x: 0.52, y: 0.36, w: 0.32, tilt: 14, yaw: 0 })] },
  'beauty-oil': { bg: 'quiet-gold', solids: [{ shape: 'sphere', material: 'glass', color: '#ffd9a0', x: 0.24, y: 0.24, w: 0.52 }] },
};
const beauty = wants('beauty') ? Object.entries(BEAUTY) : [];
for (const [name, spec] of beauty) {
  const url = await page.evaluate(async ({ spec, SIZE }) => {
    const D = await import('/js/layout/doc.js');
    const { solidObject } = await import('/js/layout/bg.js');
    const { renderPixels } = await import('/js/export.js');
    const base = D.presetBg(spec.bg);
    const S = SIZE;
    const solids = spec.solids.map((o) => solidObject(D.makeElement('solid', { ...o, x: o.x * S, y: o.y * S, w: o.w * S, h: o.w * S }), 0, S, S));
    const s = { ...base, elements: [...(spec.keep ? base.elements || [] : []), ...solids] };
    s.canvas = { ...s.canvas, width: S, height: S };
    const { data } = renderPixels(s, S, S, 0.2);
    const c = document.createElement('canvas');
    c.width = S;
    c.height = S;
    c.getContext('2d').putImageData(new ImageData(new Uint8ClampedArray(data), S, S), 0, 0);
    return c.toDataURL('image/webp', 0.82);
  }, { spec, SIZE });
  fs.writeFileSync(path.join(out, `${name}.webp`), Buffer.from(url.split(',')[1], 'base64'));
}
console.log(`beauty samples: ${beauty.length} made in samples`);

// Showcase pictures for the home page: real layouts, drawn by the layout code itself.
const SHOWCASE = [
  { name: 'showcase-story', format: 'ig-story', bg: 'aura-cosmic-dust', template: 'new-post', width: 540 },
  { name: 'showcase-post', format: 'ig-post', bg: 'soft-pastel', template: 'photo-card', width: 540 },
  { name: 'showcase-quote', format: 'li-post', bg: 'aura-sapphire', template: 'big-number', width: 540 },
  { name: 'showcase-carousel', format: 'ig-post', bg: 'moonstone-flow', carousel: 'panorama', pages: 4, show: 3, width: 432 },
];
for (const sc of wants('showcase') ? SHOWCASE : []) {
  const url = await page.evaluate(async (sc) => {
    const D = await import('/js/layout/doc.js');
    const TP = await import('/js/layout/templates.js');
    const B = await import('/js/layout/bg.js');
    const { templateFonts } = await import('/js/layout/actions.js');
    await templateFonts();
    const f = D.formatById(sc.format);
    const doc = D.newDoc({ format: f.id, bg: D.presetBg(sc.bg), pages: sc.pages || 1 });
    doc.seamless = !!sc.carousel && !!TP.carouselById(sc.carousel)?.seamless;
    const roles = sc.carousel ? TP.carouselRoles(doc.pages.length) : [{}];
    doc.pages.forEach((p, i) => {
      const px = B.pagePixels(doc, i);
      const look = TP.bgLook(D.pageBg(doc, p), px.data);
      const T = TP.makeTheme(doc.w, doc.h, { ...look, safe: f.safe, seed: i * 3, page: i + 1, pages: doc.pages.length, bgPx: px });
      p.role = roles[i].role || '';
      p.elements = TP.buildPage(T, sc.carousel ? { carousel: sc.carousel, role: roles[i].role, k: roles[i].k } : { template: sc.template });
    });
    const n = sc.show || 1;
    const w = sc.width;
    const h = Math.round((w * doc.h) / doc.w);
    const c = document.createElement('canvas');
    c.width = w * n;
    c.height = h;
    const ctx = c.getContext('2d');
    for (let i = 0; i < n; i++) ctx.drawImage(await B.composePage(doc, i, w, h), i * w, 0);
    return c.toDataURL('image/webp', 0.86);
  }, sc);
  fs.writeFileSync(path.join(out, `${sc.name}.webp`), Buffer.from(url.split(',')[1], 'base64'));
}
console.log(`showcase: ${wants('showcase') ? SHOWCASE.length : 0} made in samples`);
await browser.close();
