// Makes the pictures Hueloop needs as an installed app (see manifest.webmanifest):
//   icons/icon-maskable-512.png   the app icon on a full square, for Android's shaped icons (the
//                                 ring sits well inside the middle 80%, which is all a mask keeps)
//   icons/splash/*.png            the screens iPhone and iPad show while the app opens (one per
//                                 screen size, named by its pixels), and the <link> tags for them
//   icons/screens/*.jpg           pictures of the app for the install window on Android and
//                                 computers (needs the site served, see below)
//
//   python3 -m http.server 8123 &          (from the repository root; or any static server)
//   node tools/make-app-icons.mjs [http://127.0.0.1:8123] [--no-screens]
//
// Prints the <link rel="apple-touch-startup-image"> tags to paste into the pages' <head>.
// Needs Playwright with Chromium.

import { chromium } from 'playwright';
import fs from 'fs';
import path from 'path';

const root = path.resolve(path.dirname(new URL(import.meta.url).pathname), '..');
const args = process.argv.slice(2);
const base = args.find((a) => !a.startsWith('--')) || 'http://127.0.0.1:8123';
const screens = !args.includes('--no-screens');
const BG = '#0a0a0d';

// Portrait screens: CSS width × height and pixel ratio.
export const SPLASH = [
  // iPhones
  [440, 956, 3], [420, 912, 3], [402, 874, 3], [430, 932, 3], [393, 852, 3], [428, 926, 3],
  [390, 844, 3], [375, 812, 3], [414, 896, 3], [414, 896, 2], [414, 736, 3], [375, 667, 2],
  // iPads
  [1032, 1376, 2], [1024, 1366, 2], [834, 1210, 2], [834, 1194, 2], [820, 1180, 2], [834, 1112, 2],
  [810, 1080, 2], [744, 1133, 2],
];

const icon = `data:image/png;base64,${fs.readFileSync(path.join(root, 'icons/icon-512.png')).toString('base64')}`;
const browser = await chromium.launch();
const page = await browser.newPage();
await page.setContent('<body style="margin:0"></body>');

/** Draw on a w × h canvas in the page and return it as PNG bytes. */
async function draw(w, h, kind) {
  const url = await page.evaluate(async ({ w, h, kind, icon, BG }) => {
    const im = new Image();
    im.src = icon;
    await im.decode();
    const c = document.createElement('canvas');
    c.width = w;
    c.height = h;
    const g = c.getContext('2d');
    g.imageSmoothingQuality = 'high';
    if (kind === 'maskable') {
      g.fillStyle = '#111111'; // the icon's own square, to its edges
      g.fillRect(0, 0, w, h);
      g.drawImage(im, 0, 0, w, h);
    } else {
      g.fillStyle = BG;
      g.fillRect(0, 0, w, h);
      const s = Math.round(Math.min(w, h) * 0.26);
      g.drawImage(im, Math.round((w - s) / 2), Math.round((h - s) / 2), s, s);
    }
    return c.toDataURL('image/png');
  }, { w, h, kind, icon, BG });
  return Buffer.from(url.split(',')[1], 'base64');
}

fs.writeFileSync(path.join(root, 'icons/icon-maskable-512.png'), await draw(512, 512, 'maskable'));
fs.mkdirSync(path.join(root, 'icons/splash'), { recursive: true });
const links = [];
for (const [cw, ch, dpr] of SPLASH) {
  const w = cw * dpr;
  const h = ch * dpr;
  const name = `splash-${w}x${h}.png`;
  fs.writeFileSync(path.join(root, 'icons/splash', name), await draw(w, h, 'splash'));
  links.push(`  <link rel="apple-touch-startup-image" href="/icons/splash/${name}" media="(device-width: ${cw}px) and (device-height: ${ch}px) and (-webkit-device-pixel-ratio: ${dpr}) and (orientation: portrait)">`);
}
await browser.close();

if (screens) {
  // Pictures of the app as it is, for the richer install window (Android, Chrome and Edge).
  const b = await chromium.launch({ args: ['--use-gl=angle', '--use-angle=swiftshader', '--enable-unsafe-swiftshader', '--ignore-gpu-blocklist'] });
  fs.mkdirSync(path.join(root, 'icons/screens'), { recursive: true });
  const shots = [
    ['phone-layouts.jpg', '/layouts?template=b-launch&format=ig-post', { width: 390, height: 844 }, 2, true],
    ['phone-studio.jpg', '/studio?preset=ember-veil', { width: 390, height: 844 }, 2, true],
    ['wide-studio.jpg', '/studio?preset=tidal-glow', { width: 1280, height: 800 }, 1, false],
  ];
  for (const [file, url, viewport, deviceScaleFactor, mobile] of shots) {
    const ctx = await b.newContext({ viewport, deviceScaleFactor, isMobile: mobile, hasTouch: mobile });
    // No banners or first-visit tips in the pictures.
    await ctx.addInitScript(() => {
      try {
        localStorage.setItem('hueloop:app-banner', String(Date.now()));
      } catch {}
    });
    const p = await ctx.newPage();
    await p.goto(base + url);
    await p.waitForTimeout(9000);
    await p.screenshot({ path: path.join(root, 'icons/screens', file), type: 'jpeg', quality: 82 });
    await ctx.close();
  }
  await b.close();
}

console.log(links.join('\n'));
