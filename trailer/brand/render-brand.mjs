// The Hueloop brand kit: the logo (vector SVG and big transparent PNGs), the app icon, an Instagram
// profile picture, and banners for the website's share image, X, LinkedIn, YouTube and the Lemon
// Squeezy store, plus the fonts and a short brand sheet (colors, fonts, tagline).
//
//   node trailer/brand/render-brand.mjs
//
// Output: trailer/brand/out/Hueloop Brand Kit/ (Logo, Banners, Fonts, Hueloop brand.txt)
// Needs Playwright (and the opentype.js package, in trailer/package.json); GL=swiftshader without a GPU.

import http from 'node:http';
import fs from 'node:fs';
import path from 'node:path';
import { spawn } from 'node:child_process';
import { fileURLToPath } from 'node:url';
import { createRequire } from 'node:module';
import { wordmark, mark, INK, PAPER } from './logo.mjs';

const here = path.dirname(fileURLToPath(import.meta.url));
const root = path.resolve(here, '../..');
const require = createRequire(import.meta.url);
const OUT = path.join(here, 'out', 'Hueloop Brand Kit');

// Banners: size, text sizes, how far the text moves up (out of a profile picture's way).
const PRESET = 'aura-phantom-arc'; // the home page's hero
const BANNERS = [
  { file: 'Website share image 1200x630.png', w: 1200, h: 630, wm: 150, tag: 46, fine: 18 },
  { file: 'X header 1500x500.png', w: 1500, h: 500, wm: 130, tag: 40, fine: 17, dy: -24 },
  { file: 'LinkedIn banner 1584x396.png', w: 1584, h: 396, wm: 104, tag: 32, fine: 0, dy: -10 },
  { file: 'YouTube banner 2560x1440.png', w: 2560, h: 1440, wm: 190, tag: 58, fine: 24 },
  { file: 'Lemon Squeezy store header 1600x300.png', w: 1600, h: 300, wm: 116, tag: 34, fine: 17 },
  { file: 'Facebook cover 1640x624.png', w: 1640, h: 624, wm: 140, tag: 42, fine: 18, dy: -10 },
];

async function loadPlaywright() {
  try {
    return require('playwright');
  } catch {
    const globalRoot = await new Promise((resolve) => {
      const p = spawn('npm', ['root', '-g']);
      let s = '';
      p.stdout.on('data', (d) => (s += d));
      p.on('close', () => resolve(s.trim()));
    });
    return createRequire(path.join(globalRoot, 'noop.js'))('playwright');
  }
}
const TYPES = { '.html': 'text/html', '.js': 'text/javascript', '.mjs': 'text/javascript', '.css': 'text/css', '.woff2': 'font/woff2', '.svg': 'image/svg+xml', '.png': 'image/png', '.json': 'application/json', '.webp': 'image/webp' };
function serve() {
  const server = http.createServer((req, res) => {
    const file = path.join(root, decodeURIComponent(new URL(req.url, 'http://x').pathname));
    if (!file.startsWith(root) || !fs.existsSync(file) || fs.statSync(file).isDirectory()) {
      res.writeHead(404).end();
      return;
    }
    res.writeHead(200, { 'content-type': TYPES[path.extname(file)] || 'application/octet-stream' });
    fs.createReadStream(file).pipe(res);
  });
  return new Promise((resolve) => server.listen(0, '127.0.0.1', () => resolve(server)));
}

fs.rmSync(OUT, { recursive: true, force: true });
const dir = (d) => {
  fs.mkdirSync(path.join(OUT, d), { recursive: true });
  return path.join(OUT, d);
};
const logoDir = dir('Logo');
const bannerDir = dir('Banners');
const fontDir = dir('Fonts');

// ---- Logo: vector SVGs
const dark = wordmark(INK);
const light = wordmark(PAPER);
const svgs = {
  'hueloop logo - dark.svg': dark.svg,
  'hueloop logo - white.svg': light.svg,
  'hueloop mark.svg': mark(),
  'hueloop app icon.svg': mark({ tile: true }),
};
for (const [f, svg] of Object.entries(svgs)) fs.writeFileSync(path.join(logoDir, f), svg);

const { chromium } = await loadPlaywright();
const server = await serve();
const base = `http://127.0.0.1:${server.address().port}`;
const gl = process.env.GL || (process.platform === 'darwin' ? 'metal' : '');
const browser = await chromium.launch({ args: ['--ignore-gpu-blocklist', '--enable-gpu', '--enable-unsafe-swiftshader', ...(gl ? [`--use-angle=${gl}`] : [])] });

/** An SVG as a PNG of the given size, on transparent (or a color). */
async function png(svg, w, h, file, bg = 'transparent', inset = 0) {
  const page = await browser.newPage({ viewport: { width: w, height: h } });
  const src = `data:image/svg+xml;base64,${Buffer.from(svg).toString('base64')}`;
  await page.setContent(`<html><body style="margin:0;background:${bg}"><img src="${src}" style="position:absolute;left:${inset}px;top:${inset}px;width:${w - 2 * inset}px;height:${h - 2 * inset}px"></body></html>`);
  await page.waitForFunction(() => document.images[0].complete);
  await page.screenshot({ path: file, omitBackground: bg === 'transparent' });
  await page.close();
  console.log(`made ${path.basename(file)}`);
}
const H = (w, logo) => Math.round((w * logo.h) / logo.w);
await png(dark.svg, 3000, H(3000, dark), path.join(logoDir, 'hueloop logo - dark.png'));
await png(light.svg, 3000, H(3000, light), path.join(logoDir, 'hueloop logo - white.png'));
await png(svgs['hueloop mark.svg'], 2048, 2048, path.join(logoDir, 'hueloop mark.png'));
await png(svgs['hueloop app icon.svg'], 1024, 1024, path.join(logoDir, 'hueloop app icon 1024.png'));
// a profile picture is shown as a circle: the mark on the icon's dark ground, with room around it
await png(svgs['hueloop mark.svg'], 1080, 1080, path.join(logoDir, 'Instagram profile picture 1080.png'), '#111111', 170);

// ---- Banners
for (const b of BANNERS) {
  const page = await browser.newPage({ viewport: { width: b.w, height: b.h } });
  page.on('pageerror', (e) => console.error('banner error:', e.message));
  const q = new URLSearchParams({ w: b.w, h: b.h, wm: b.wm, tag: b.tag, fine: b.fine, dy: b.dy || 0, preset: PRESET, t: 0.3 });
  await page.goto(`${base}/trailer/brand/banner.html?${q}`);
  await page.waitForFunction(() => document.title === 'ready', null, { polling: 200 });
  await page.screenshot({ path: path.join(bannerDir, b.file) });
  await page.close();
  console.log(`made ${b.file}`);
}
await browser.close();
server.close();

// ---- Fonts and the brand sheet
const fonts = path.join(here, '..', 'reel', 'fonts');
for (const f of fs.readdirSync(fonts)) fs.copyFileSync(path.join(fonts, f), path.join(fontDir, f));
fs.writeFileSync(path.join(OUT, 'Hueloop brand.txt'), `HUELOOP — BRAND

Name        hueloop (always lowercase in the logo; "Hueloop" in sentences)
Website     hueloop.app
Tagline     Backgrounds that come alive.
One line    Animated backgrounds, made in your browser.

LOGO
The word "hueloop" in Outfit Black (900), letters set tight (−4% tracking). The second "o" is a
color wheel with a small four-point sparkle in its middle. Never recolor the wheel.
  Logo/hueloop logo - dark      on light backgrounds
  Logo/hueloop logo - white     on dark backgrounds or photos
  Logo/hueloop mark             the wheel on its own (small spaces, watermarks)
  Logo/hueloop app icon         the app icon (dark rounded square)
  Logo/Instagram profile picture
SVG files are vectors (any size, Canva, Figma, Illustrator); PNG files have a transparent background.

COLORS
  Ink            #1D1D1F   text on light
  Ink 2          #3A3A3F   secondary text
  Muted          #6E6E73
  Paper          #F5F3EF   off-white, text on dark
  Night          #060609   dark background
  Icon ground    #111111
  Brand gradient #7C5CFF → #C55CF0 → #FF5E8A (135°), for buttons and accents
  Color wheel    #FF3D77 → #FFB300 → #2EE6A6 → #3D7DFF → #A45CFF (the "o" only)

FONTS (in Fonts/; double-click a .ttf and click Install)
  Outfit   headlines: SemiBold 600 (tight, −5%); Black 900 for the logo
  Inter    small text and labels: Regular 400, Medium 500, SemiBold 600

BANNERS (Banners/; made with the Phantom Arc preset, the home page's hero)
  Website share image 1200x630, X header 1500x500, LinkedIn banner 1584x396,
  YouTube banner 2560x1440, Facebook cover 1640x624, Lemon Squeezy store header 1600x300.
`);
console.log(`Done: ${OUT}`);
