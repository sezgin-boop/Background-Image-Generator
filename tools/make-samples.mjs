// Makes the sample pictures that layout templates start with: samples/<name>.webp, each a
// still of a Hueloop preset (so they are ours to use), square so they crop well into any frame.
//
//   python3 -m http.server 8123 &          (from the repository root)
//   node tools/make-samples.mjs [http://127.0.0.1:8123] [--only=samples|kits|showcase|walls] [--names=a,b]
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

// The niche kits' pictures (pearls, a cream jar, a donut, a kettlebell, a little house, wedding
// rings…): 3D shapes on presets. Shapes are placed in shares of the picture (x, y, w).
const clay = (color, o) => ({ material: 'clay', color, ...o });
const KITS = {
  'beauty-pearls': { bg: 'aura-sakura', solids: [clay('#f7e8ec', { shape: 'sphere', x: 0.1, y: 0.3, w: 0.42 }), clay('#f7e8ec', { shape: 'sphere', x: 0.5, y: 0.46, w: 0.3 }), clay('#f7e8ec', { shape: 'sphere', x: 0.62, y: 0.2, w: 0.2 })] },
  'beauty-jar': { bg: 'peach-mesh', solids: [clay('#f6ece4', { shape: 'cylinder', x: 0.22, y: 0.26, w: 0.56, tilt: 20, yaw: 0, thickness: 0.7 })] },
  'beauty-serum': { bg: 'champagne-drape', solids: [{ shape: 'blob', material: 'glass', color: '#ffe2c4', x: 0.2, y: 0.2, w: 0.6 }] },
  'beauty-bubbles': { bg: 'glossy-bubbles', keep: true, solids: [] },
  'beauty-nude': { bg: 'terracotta-dunes', solids: [clay('#e8c6ae', { shape: 'sphere', x: 0.16, y: 0.34, w: 0.4 }), clay('#d9a58a', { shape: 'cube', x: 0.5, y: 0.42, w: 0.32, yaw: 30 })] },
  'beauty-gold': { bg: 'champagne-drape', solids: [{ shape: 'torus', material: 'chrome', color: '#e2b872', x: 0.2, y: 0.2, w: 0.6, tilt: 55 }] },
  'beauty-blush': { bg: 'soft-pastel', solids: [clay('#f3c9cf', { shape: 'sphere', x: 0.16, y: 0.34, w: 0.4 }), clay('#e9b3a2', { shape: 'cylinder', x: 0.52, y: 0.36, w: 0.32, tilt: 14, yaw: 0 })] },
  'beauty-oil': { bg: 'quiet-gold', solids: [{ shape: 'sphere', material: 'glass', color: '#ffd9a0', x: 0.24, y: 0.24, w: 0.52 }] },
  'salon-drops': { bg: 'aura-sakura', solids: [{ shape: 'blob', material: 'glass', color: '#ff7fa8', x: 0.2, y: 0.2, w: 0.6 }] },
  'food-donut': { bg: 'peach-mesh', solids: [clay('#f29bb2', { shape: 'torus', x: 0.18, y: 0.2, w: 0.64, tilt: 38, thickness: 0.62 })] },
  'food-citrus': { bg: 'aura-golden-hour', solids: [clay('#f39a3b', { shape: 'sphere', x: 0.12, y: 0.34, w: 0.44 }), clay('#f4d24a', { shape: 'sphere', x: 0.5, y: 0.44, w: 0.34 })] },
  'food-berry': { bg: 'soft-pastel', solids: [clay('#c8243f', { shape: 'sphere', x: 0.2, y: 0.34, w: 0.3 }), clay('#b01d38', { shape: 'sphere', x: 0.44, y: 0.42, w: 0.26 }), clay('#d9334f', { shape: 'sphere', x: 0.36, y: 0.18, w: 0.24 })] },
  'food-bagel': { bg: 'cloud-dancer', solids: [clay('#d79a5a', { shape: 'torus', x: 0.18, y: 0.2, w: 0.64, tilt: 50, thickness: 0.7 })] },
  'fit-bell': { bg: 'stage-lights', keep: true, solids: [clay('#16161b', { shape: 'sphere', x: 0.22, y: 0.4, w: 0.56 }), clay('#16161b', { shape: 'torus', x: 0.32, y: 0.18, w: 0.36, tilt: 0, yaw: 0, thickness: 0.34 })] },
  'fit-plate': { bg: 'red-lens', solids: [clay('#18181c', { shape: 'torus', x: 0.14, y: 0.14, w: 0.72, tilt: 0, yaw: -22, thickness: 0.78 })] },
  'fit-crimson': { bg: 'crimson-wave', keep: true, solids: [] },
  'fit-ring': { bg: 'ring-of-fire', keep: true, solids: [] },
  // Older fitness pictures, kept for layouts made with them (fit-kettle is now the same as fit-bell).
  'fit-kettle': { bg: 'stage-lights', keep: true, solids: [clay('#16161b', { shape: 'sphere', x: 0.22, y: 0.4, w: 0.56 }), clay('#16161b', { shape: 'torus', x: 0.32, y: 0.18, w: 0.36, tilt: 0, yaw: 0, thickness: 0.34 })] },
  'fit-chrome': { bg: 'midnight-mesh', solids: [{ shape: 'blob', material: 'chrome', color: '#c7d3ff', x: 0.18, y: 0.18, w: 0.64 }] },
  'fit-neon': { bg: 'aura-neon-rain', keep: true, solids: [] },
  'home-house': { bg: 'soft-horizon', solids: [clay('#f5f2ec', { shape: 'cube', x: 0.28, y: 0.4, w: 0.44, yaw: 30, tilt: 15 }), clay('#c8694a', { shape: 'cone', x: 0.26, y: 0.12, w: 0.48, yaw: 30, tilt: 15 })] },
  'home-blocks': { bg: 'cloud-dancer', solids: [clay('#e9e4dc', { shape: 'cube', x: 0.14, y: 0.4, w: 0.3, yaw: 25 }), clay('#d7cfc4', { shape: 'cube', x: 0.4, y: 0.3, w: 0.36, yaw: 25 }), clay('#f2eee8', { shape: 'cube', x: 0.62, y: 0.46, w: 0.26, yaw: 25 })] },
  'fashion-chrome': { bg: 'studio-backdrop', solids: [{ shape: 'blob', material: 'chrome', color: '#e8e3dc', x: 0.2, y: 0.2, w: 0.6 }] },
  'fashion-noir': { bg: 'true-black', solids: [{ shape: 'gem', material: 'glass', color: '#ffffff', x: 0.24, y: 0.22, w: 0.52 }] },
  'fashion-satin': { bg: 'blue-satin', keep: true, solids: [] },
  'wedding-rings': { bg: 'champagne-drape', solids: [{ shape: 'torus', material: 'chrome', color: '#e6c07c', x: 0.12, y: 0.26, w: 0.5, tilt: 55, yaw: -20, thickness: 0.28 }, { shape: 'torus', material: 'chrome', color: '#e6c07c', x: 0.38, y: 0.24, w: 0.5, tilt: 55, yaw: 35, thickness: 0.28 }] },
  'wedding-pearl': { bg: 'cloud-dancer', solids: [{ shape: 'sphere', material: 'iridescent', color: '#fff6f0', x: 0.24, y: 0.24, w: 0.52 }] },
  'wedding-bubbles': { bg: 'glossy-bubbles', keep: true, solids: [] },
  'biz-desk': { bg: 'cloud-dancer', solids: [clay('#3050ff', { shape: 'cube', x: 0.2, y: 0.36, w: 0.3, yaw: 20 }), clay('#ffd66b', { shape: 'sphere', x: 0.52, y: 0.42, w: 0.26 })] },
  'biz-sphere': { bg: 'studio-gray', solids: [{ shape: 'sphere', material: 'glass', color: '#e6ecff', x: 0.24, y: 0.24, w: 0.52 }] },
  'biz-steps': { bg: 'aura-sapphire', solids: [0, 1, 2].map((i) => ({ shape: 'cube', material: 'glass', color: '#d6e4ff', x: 0.1 + i * 0.27, y: 0.5 - i * 0.12, w: 0.26 })) },
  'travel-globe': { bg: 'ocean-calm', solids: [{ shape: 'sphere', material: 'glass', color: '#e8f4ff', x: 0.24, y: 0.2, w: 0.52 }] },
};
const onlyNames = args.find((a) => a.startsWith('--names='))?.slice(8).split(',') || null;
const kits = wants('kits') || wants('beauty') ? Object.entries(KITS).filter(([n]) => !onlyNames || onlyNames.includes(n)) : [];
for (const [name, spec] of kits) {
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
console.log(`kit samples: ${kits.length} made in samples`);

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

// The walls the home page's "Make a post" scene puts its words on: 9:16 stills of the shadow
// presets (the scene crops them to each format).
const WALLS = ['palm-grid', 'window-light', 'golden-palms'];
for (const name of wants('walls') ? WALLS : []) {
  const url = await page.evaluate(async (name) => {
    const { presetBg } = await import('/js/layout/doc.js');
    const { renderPixels } = await import('/js/export.js');
    const [W, H] = [540, 960];
    const s = presetBg(name);
    s.canvas.width = W;
    s.canvas.height = H;
    const { data } = renderPixels(s, W, H, 0.2);
    const c = document.createElement('canvas');
    c.width = W;
    c.height = H;
    c.getContext('2d').putImageData(new ImageData(new Uint8ClampedArray(data), W, H), 0, 0);
    return c.toDataURL('image/webp', 0.8);
  }, name);
  fs.writeFileSync(path.join(out, `wall-${name}.webp`), Buffer.from(url.split(',')[1], 'base64'));
}
console.log(`walls: ${wants('walls') ? WALLS.length : 0} made in samples`);
await browser.close();
