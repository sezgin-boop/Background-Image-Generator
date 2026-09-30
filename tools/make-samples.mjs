// Makes the sample pictures that layout templates start with: samples/<name>.webp, each a
// still of a Hueloop preset (so they are ours to use), square so they crop well into any frame.
//
//   python3 -m http.server 8123 &          (from the repository root)
//   node tools/make-samples.mjs [http://127.0.0.1:8123]
//
// Needs Playwright with Chromium. The list of samples is SAMPLES in js/layout/draw.js.

import { chromium } from 'playwright';
import fs from 'fs';
import path from 'path';

const root = path.resolve(path.dirname(new URL(import.meta.url).pathname), '..');
const base = process.argv[2] || 'http://127.0.0.1:8123';
const SIZE = 1200;
const out = path.join(root, 'samples');
fs.mkdirSync(out, { recursive: true });

const browser = await chromium.launch({ args: ['--use-gl=angle', '--use-angle=swiftshader', '--enable-unsafe-swiftshader', '--ignore-gpu-blocklist'] });
const page = await browser.newPage({ viewport: { width: 900, height: 600 } });
await page.goto(`${base}/robots.txt`);
const names = await page.evaluate(async () => (await import('/js/layout/draw.js')).SAMPLES);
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

// Showcase pictures for the home page: real layouts, drawn by the layout code itself.
const SHOWCASE = [
  { name: 'showcase-story', format: 'ig-story', bg: 'aura-cosmic-dust', template: 'new-post', width: 540 },
  { name: 'showcase-post', format: 'ig-post', bg: 'soft-pastel', template: 'photo-card', width: 540 },
  { name: 'showcase-quote', format: 'li-post', bg: 'aura-sapphire', template: 'big-number', width: 540 },
  { name: 'showcase-carousel', format: 'ig-post', bg: 'moonstone-flow', carousel: 'panorama', pages: 4, show: 3, width: 432 },
];
for (const sc of SHOWCASE) {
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
console.log(`showcase: ${SHOWCASE.length} made in samples`);
await browser.close();
