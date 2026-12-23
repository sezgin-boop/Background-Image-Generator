// Makes a page search engines can find for every preset (/backgrounds/<id>), a page per collection
// (/backgrounds/collection/<id>) and the hub (/backgrounds/). Each preset page shows a picture of the
// background drawn by the app itself (backgrounds/img/<id>.jpg, also its picture for sharing), which
// comes alive on the page (js/preset-page.js), and says what it is made of, in words taken from the
// preset: its colors, its look, its loop and what you can change. Also writes sitemap-backgrounds.xml
// and the count of presets on the home page (tools/sync-preset-count.mjs).
//
//   python3 -m http.server 8123 &          (from the repository root; or any static server)
//   node tools/make-background-pages.mjs [http://127.0.0.1:8123] [--html-only] [--redraw]
//
// A picture is drawn again only when its preset changed (backgrounds/img/hashes.json); --redraw draws
// them all, --html-only none. The collections' words are in tools/background-pages-copy.mjs.

import { chromium } from 'playwright';
import fs from 'fs';
import path from 'path';
import { COLLECTIONS, FAQ } from './background-pages-copy.mjs';
import { writeSitemap, SITE } from './sitemap.mjs';
import { syncPresetCount } from './sync-preset-count.mjs';

const root = path.resolve(path.dirname(new URL(import.meta.url).pathname), '..');
const args = process.argv.slice(2);
const base = args.find((a) => !a.startsWith('--')) || 'http://127.0.0.1:8123';
const htmlOnly = args.includes('--html-only');
const redraw = args.includes('--redraw');
const OUT = path.join(root, 'backgrounds');
const IMG = path.join(OUT, 'img');
const COL = path.join(OUT, 'collection');
const IMG_W = 960;
const IMG_H = 540;
for (const d of [IMG, COL]) fs.mkdirSync(d, { recursive: true });

// A Chromium already on the machine when there is one (as the other tools do), else Playwright's.
const exe = ['/opt/pw-browsers/chromium', process.env.CHROMIUM_PATH].find((p) => p && fs.existsSync(p) && fs.statSync(p).isFile());
const browser = await chromium.launch({ ...(exe ? { executablePath: exe } : {}), args: ['--use-gl=angle', '--use-angle=swiftshader', '--enable-unsafe-swiftshader', '--ignore-gpu-blocklist'] });
const page = await browser.newPage({ viewport: { width: 1200, height: 800 } });
page.on('pageerror', (e) => console.warn('page error:', e.message));
await page.goto(`${base}/robots.txt`);

// ---------------------------------------------------------------- what there is

const data = await page.evaluate(async () => {
  const { SCENE_PRESETS, PRESET_CATEGORIES } = await import('/js/presets.js');
  const { hydrate, clone } = await import('/js/state.js');
  const { hexToRgb, srgbToLinearRgb, linearToOklab } = await import('/js/color.js');
  const { colorName } = await import('/js/color-names.js');
  const { presetHash } = await import('/js/preset-thumbs.js');
  const { THUMB_HASHES } = await import('/js/thumb-hashes.js');
  // A plain word for a color, judged in OKLCH (so a warm cream is white, not orange).
  const hueWord = (hex) => {
    const [L, a, b] = linearToOklab(srgbToLinearRgb(hexToRgb(hex)));
    const C = Math.hypot(a, b);
    if (C < 0.035) return L > 0.88 ? 'white' : L < 0.3 ? 'black' : 'gray';
    if (L < 0.18) return 'black';
    const h = ((Math.atan2(b, a) * 180) / Math.PI + 360) % 360;
    if (h < 20 || h >= 345) return L > 0.72 ? 'pink' : 'red';
    if (h < 45) return L > 0.7 ? 'pink' : 'red';
    if (h < 75) return L < 0.55 ? 'brown' : 'orange';
    if (h < 110) return L < 0.6 ? 'brown' : 'yellow';
    if (h < 165) return 'green';
    if (h < 220) return 'teal';
    if (h < 280) return 'blue';
    if (h < 320) return 'purple';
    return 'pink';
  };
  const lum = (hex) => {
    const c = [1, 3, 5].map((i) => parseInt(hex.slice(i, i + 2), 16) / 255).map((v) => (v <= 0.04045 ? v / 12.92 : ((v + 0.055) / 1.055) ** 2.4));
    return 0.2126 * c[0] + 0.7152 * c[1] + 0.0722 * c[2];
  };
  const presets = SCENE_PRESETS.map((p) => {
    const s = hydrate(clone(p.state));
    // The colors you see: the gradient's, then those of the objects and layers that are on (a layer
    // that is off still holds its default colors, which say nothing about this design).
    const isHex = (h) => typeof h === 'string' && /^#[0-9a-f]{6}$/i.test(h);
    const colorsOf = (o) => Object.entries(o || {}).filter(([k, v]) => /color/i.test(k) && isHex(v)).map(([, v]) => v);
    const hexes = (s.gradient?.stops || []).map((st) => st.color).filter(isHex);
    const shown = [
      ...hexes,
      ...(s.elements || []).filter((e) => e.on !== false).flatMap(colorsOf),
      ...(s.patterns || []).filter((e) => e.on !== false).flatMap(colorsOf),
      ...(s.shapes || []).flatMap(colorsOf),
      ...(s.dots?.on ? colorsOf(s.dots) : []),
      ...colorsOf(s.style?.[s.shape.mode]),
    ];
    const colors = [];
    for (const hex of shown) {
      const name = colorName(hex);
      if (!colors.some((c) => c.name === name)) colors.push({ hex: hex.toLowerCase(), name });
    }
    const count = new Map();
    for (const h of shown) count.set(hueWord(h), (count.get(hueWord(h)) || 0) + 1);
    const shares = [...count].map(([w, c]) => [w, c / shown.length]).sort((a, b) => b[1] - a[1]);
    return {
      id: p.id,
      name: p.name,
      pro: !!p.pro,
      tags: (p.tags || []).filter((t) => t !== 'new'),
      isNew: (p.tags || []).includes('new'),
      hash: presetHash(p),
      thumb: THUMB_HASHES[p.id] === presetHash(p) ? `/thumbs/${p.id}.webp?v=${THUMB_HASHES[p.id]}` : '',
      duration: s.anim.duration || 12,
      mode: s.shape.mode,
      glass: s.glass.style,
      texture: s.texture.type,
      elements: [...new Set((s.elements || []).filter((e) => e.on !== false).map((e) => e.type))],
      patterns: [...new Set((s.patterns || []).filter((e) => e.on !== false).map((e) => e.type || e.kind))],
      shapes: (s.shapes || []).length,
      dots: !!s.dots?.on,
      shadows: !!s.shadows?.on,
      glitter: (s.glitter?.amount || 0) > 0,
      crt: (s.effects?.crt || 0) > 0,
      grain: (s.effects?.grain || 0) >= 0.12,
      text: !!s.text?.on,
      colors: colors.slice(0, 6),
      words: shares.map(([w, v]) => [w, Math.round(v * 100) / 100]),
      colorCount: shown.length,
      light: hexes.length ? hexes.reduce((a, h) => a + lum(h), 0) / hexes.length : 0.2,
      controls: (p.controls || []).filter((c) => c.label && c.kind !== 'head').map((c) => ({ kind: c.kind, label: c.label })),
    };
  });
  return { presets, categories: PRESET_CATEGORIES.map((c) => ({ id: c.id, label: c.label })) };
});
const presets = data.presets;
const byId = new Map(presets.map((p) => [p.id, p]));
const catLabel = new Map(data.categories.map((c) => [c.id, c.label]));
for (const p of presets) if (['index', 'collection', 'img'].includes(p.id)) throw new Error(`A preset id can't be "${p.id}"`);

// ---------------------------------------------------------------- pictures

const hashFile = path.join(IMG, 'hashes.json');
const hashes = fs.existsSync(hashFile) ? JSON.parse(fs.readFileSync(hashFile, 'utf8')) : {};
if (!htmlOnly) {
  const todo = presets.filter((p) => redraw || hashes[p.id] !== p.hash || !fs.existsSync(path.join(IMG, `${p.id}.jpg`)));
  console.log(`Drawing ${todo.length} of ${presets.length} pictures`);
  for (const p of todo) {
    // A countdown is pictured ten seconds before midnight.
    if (p.id === 'ny-countdown') await page.clock.setFixedTime(new Date('2026-12-31T23:59:50'));
    const url = await page.evaluate(async ({ id, w, h }) => {
      const { SCENE_PRESETS } = await import('/js/presets.js');
      const { hydrate, clone } = await import('/js/state.js');
      const { renderThumbnailAsync } = await import('/js/export.js');
      const { fontsReady } = await import('/js/layers.js');
      const s = hydrate(clone(SCENE_PRESETS.find((x) => x.id === id).state));
      s.preset = id;
      await fontsReady(s);
      s.canvas.width = w;
      s.canvas.height = h;
      return renderThumbnailAsync(s, w, h, 0.15);
    }, { id: p.id, w: IMG_W, h: IMG_H });
    fs.writeFileSync(path.join(IMG, `${p.id}.jpg`), Buffer.from(url.split(',')[1], 'base64'));
    hashes[p.id] = p.hash;
    fs.writeFileSync(hashFile, `${JSON.stringify(hashes, null, 1)}\n`);
    process.stdout.write('.');
  }
  console.log('');
}
// Pictures of presets that are gone go too.
for (const f of fs.readdirSync(IMG)) {
  const id = f.replace(/\.jpg$/, '');
  if (f.endsWith('.jpg') && !byId.has(id)) {
    fs.rmSync(path.join(IMG, f));
    delete hashes[id];
  }
}
fs.writeFileSync(hashFile, `${JSON.stringify(hashes, null, 1)}\n`);
const imgOf = (p) => `/backgrounds/img/${p.id}.jpg?v=${hashes[p.id] || p.hash}`;
// Its tall Pinterest picture (pins/<id>.jpg, tools/make-pins.mjs), when there is one: Pinterest saves
// that one instead of the wide picture, from the Save button or its own Save from a URL.
const pinOf = (p) => (fs.existsSync(path.join(root, 'pins', `${p.id}.jpg`)) ? `${SITE}/pins/${p.id}.jpg?v=${fs.statSync(path.join(root, 'pins', `${p.id}.jpg`)).size.toString(36)}` : '');
const PIN_ICON = '<svg viewBox="0 0 24 24" aria-hidden="true"><path fill="currentColor" d="M12 2a10 10 0 0 0-3.64 19.31c-.09-.79-.17-2 .03-2.86l1.18-5s-.3-.6-.3-1.49c0-1.4.81-2.44 1.82-2.44.86 0 1.27.64 1.27 1.41 0 .86-.55 2.15-.83 3.34-.24 1 .5 1.81 1.48 1.81 1.78 0 3.15-1.88 3.15-4.58 0-2.39-1.72-4.07-4.18-4.07-2.85 0-4.52 2.14-4.52 4.35 0 .86.33 1.78.74 2.28.08.1.1.19.07.29l-.27 1.13c-.05.18-.15.22-.34.13-1.25-.58-2.03-2.42-2.03-3.89 0-3.17 2.3-6.08 6.64-6.08 3.48 0 6.19 2.48 6.19 5.8 0 3.46-2.18 6.24-5.21 6.24-1.02 0-1.97-.53-2.3-1.15l-.62 2.38c-.23.87-.84 1.97-1.25 2.63A10 10 0 1 0 12 2Z"/></svg>';

// ---------------------------------------------------------------- words from the preset

const MODE = {
  mesh: ['soft mesh gradient', 'gradient'], radial: ['radial glow gradient', 'gradient'], linear: ['linear gradient', 'gradient'],
  noise: ['flowing noise gradient', 'gradient'], sky: ['sky of drifting clouds', 'sky'], aurora: ['aurora', 'aurora'],
  flow: ['liquid flow gradient', 'liquid gradient'], retro: ['retro sunset gradient', 'retro gradient'], mist: ['misty mountain landscape', 'landscape'],
  watercolor: ['watercolor painting', 'watercolor'], silk: ['silk drape', 'silk'], skyline: ['city skyline at dusk', 'skyline'],
  seascape: ['seascape', 'sea'], sheet: ['paper sheet', 'paper texture'], grunge: ['grunge texture', 'grunge texture'], analog: ['analog texture', 'analog texture'], dither: ['dither dot pattern', 'dither dots'], linefield: ['field of fine line strokes', 'line field'], blooms: ['dreamy photograph of blurred flowers', 'flower'], flame: ['soft grainy flame gradient', 'flame gradient'], paper: ['layered paper cut scene', 'paper cut'],
  relief: ['sculpted light relief', '3D'], folds: ['gradient of flowing folds', 'gradient'], ocean: ['view of the ocean from above', 'ocean'],
  curves: ['gradient of curved bands', 'gradient'], pools: ['gradient of pooling light', 'gradient'], spiral: ['spiral gradient', 'gradient'],
  conic: ['conic gradient', 'gradient'],
};
const GLASS = {
  reeded: 'fluted glass ribs', ribs: 'ribbed glass', clear: 'a pane of clear glass', rings: 'rings of glass', waves: 'wavy glass',
  tiles: 'glass tiles', frosted: 'frosted glass', shards: 'shards of glass', bubbles: 'glass bubbles',
};
const ELEMENT = {
  sun: 'a glowing sun', sparks: 'sparks', fireworks: 'fireworks bursting one after another', pills: 'glass pills', rings: 'rings of light', line: 'a fine line of light', ribbon: 'a flowing ribbon of light',
  planet: 'a planet', streaks: 'light streaks', orb: 'a glass orb', blackhole: 'a black hole', particles: 'drifting particles',
  shape3d: 'a floating 3D glass shape', halo: 'a halo of light', beams: 'light beams', bubble: 'a bubble', blob: 'a chrome blob',
};
const TEXTURE = { paper: 'a paper texture', dusty: 'a dusty texture', crumpled: 'a crumpled paper texture', folded: 'folded paper creases', film: 'a film texture', scratched: 'a scratched texture' };
const PATTERN = { grid: 'a grid', marks: 'small marks', contours: 'contour lines', scanlines: 'scan lines', rings: 'thin rings', halftone: 'halftone dots', lines: 'fine lines', perspective: 'a perspective grid' };
// The color words hueWord() gives (in the page script above).
const HUES = ['red', 'orange', 'yellow', 'green', 'teal', 'blue', 'purple', 'pink', 'brown', 'black', 'white', 'gray'];
const cap = (s) => s.charAt(0).toUpperCase() + s.slice(1);
const list = (xs) => (xs.length < 2 ? xs.join('') : `${xs.slice(0, -1).join(', ')} and ${xs[xs.length - 1]}`);
const an = (w) => (/^[aeiou]/i.test(w) ? 'an' : 'a');

function describe(p) {
  const [mode, kind0] = MODE[p.mode] || ['gradient', 'gradient'];
  const tone = p.light > 0.55 ? 'light' : p.light < 0.06 ? 'dark' : p.light < 0.2 ? 'deep' : '';
  // Colors first (up to two), then black, white or gray when it is a large part of the design.
  const NEUTRAL = ['black', 'white', 'gray'];
  const main = p.words.filter(([w, v]) => !NEUTRAL.includes(w) && v >= 0.15).slice(0, 2).map(([w]) => w);
  const neutral = p.words.find(([w]) => NEUTRAL.includes(w));
  if (main.length < 2 && neutral && (neutral[1] >= 0.3 || !main.length)) main.push(neutral[0]);
  const kind = p.glass !== 'none' ? 'glass' : kind0 === 'gradient' && p.elements.some((e) => ['sun', 'planet', 'blackhole', 'halo'].includes(e)) ? 'glow' : kind0;
  const colorWord = main.map(cap).join(' & ') || 'Soft';
  const extras = [
    ...p.elements.map((e) => ELEMENT[e]).filter(Boolean),
    ...(GLASS[p.glass] ? [GLASS[p.glass]] : []),
    ...p.patterns.map((t) => PATTERN[t]).filter(Boolean),
    ...(p.shapes ? ['drawn shapes'] : []),
    ...(p.dots ? ['a layer of dots'] : []),
    ...(p.shadows ? ['soft cast shadows'] : []),
    ...(p.glitter ? ['glitter'] : []),
    ...(TEXTURE[p.texture] ? [TEXTURE[p.texture]] : []),
    ...(p.crt ? ['a CRT screen effect'] : []),
  ];
  const names = p.colors.slice(0, 4).map((c) => c.name.toLowerCase());
  const look = `${tone ? `${tone}, ` : ''}${mode}`;
  let about = `${p.name} is ${an(look)} ${look}${names.length ? ` in ${list(names)}` : ''}`;
  about += extras.length ? `, with ${list([...new Set(extras)].slice(0, 4))}.` : '.';
  if (p.grain && p.texture === 'none') about += ' A fine film grain keeps it soft.';
  const loop = `It moves in a seamless ${p.duration}-second loop, so it plays forever with no jump.`;
  return { about, loop, tone, kind, colorWord, title: `${p.name}: ${colorWord} ${kind} animated background` };
}

function usesOf(p, d) {
  const dark = d.tone === 'dark' || d.tone === 'deep';
  const u = dark
    ? ['A desktop or phone wallpaper that moves', 'An intro, title card or end screen for YouTube and Reels', 'A stream background or OBS scene', 'Slides for a launch or a keynote, with white text']
    : ['A calm phone or desktop wallpaper', 'Slides and documents, with dark text on top', 'A website hero or a landing page background', 'Instagram stories and posts with your words over it'];
  if (p.elements.length || p.glass !== 'none') u.push('A product shot or app mockup background');
  u.push('A video call or Zoom background');
  return u;
}

// ---------------------------------------------------------------- related and collections

const GENERIC = new Set(['gradient', 'everyday', 'clean', 'styles', 'signature', 'type', 'film']);
const pages = Object.keys(COLLECTIONS).filter((id) => catLabel.has(id));
const colPresets = (id) => presets.filter((p) => p.tags.includes(id));
/** The collection a preset is best known by: its first specific one, else its first one with a page. */
const home = (p) => p.tags.find((t) => !GENERIC.has(t) && COLLECTIONS[t]) || p.tags.find((t) => COLLECTIONS[t]) || '';

function related(p, n = 8) {
  const own = home(p);
  const score = (q) => {
    let s = q.tags.filter((t) => p.tags.includes(t)).length + (own && q.tags.includes(own) ? 3 : 0);
    if (q.mode === p.mode) s += 0.5;
    const hq = q.words.find(([w]) => HUES.includes(w))?.[0];
    if (hq && hq === p.words.find(([w]) => HUES.includes(w))?.[0]) s += 1;
    return s;
  };
  const i = presets.indexOf(p);
  return presets
    .filter((q) => q !== p)
    .map((q) => [q, score(q) - Math.abs(presets.indexOf(q) - i) / 2000])
    .sort((a, b) => b[1] - a[1])
    .slice(0, n)
    .map(([q]) => q);
}

// ---------------------------------------------------------------- HTML

const esc = (s) => String(s).replace(/&/g, '&amp;').replace(/</g, '&lt;').replace(/>/g, '&gt;').replace(/"/g, '&quot;');
const WORDMARK = 'huelo<span class="wm-o">o<svg viewBox="-10 -10 20 20" aria-hidden="true"><path d="M0-10C1-2 2-1 10 0 2 1 1 2 0 10-1 2-2 1-10 0-2-1-1-2 0-10Z"/></svg></span>p';
const studio = (p) => `/studio?preset=${encodeURIComponent(p.id)}&amp;motion`;
// On a phone, a way straight to a download for it: a wallpaper (an image at the phone's size) or a
// 9:16 video for stories (the studio opens on that size with Export open: js/main.js ?size, ?export).
const PHONE_ICON = '<svg viewBox="0 0 24 24" aria-hidden="true"><rect x="6" y="2.5" width="12" height="19" rx="3" fill="none" stroke="currentColor" stroke-width="1.8"/><path d="M11 18.5h2" stroke="currentColor" stroke-width="1.8" stroke-linecap="round"/></svg>';
const PLAY_ICON = '<svg viewBox="0 0 24 24" aria-hidden="true"><path d="M8 5.5v13l11-6.5z" fill="currentColor"/></svg>';

function head({ title, desc, url, og, ld, type = 'website' }) {
  return `<!doctype html>
<html lang="en">
<head>
  <meta charset="utf-8">
  <meta name="viewport" content="width=device-width, initial-scale=1, viewport-fit=cover">
  <title>${esc(title)}</title>
  <meta name="description" content="${esc(desc)}">
  <link rel="canonical" href="${url}">
  <meta name="theme-color" content="#060609">
  <meta property="og:type" content="${type}">
  <meta property="og:site_name" content="Hueloop">
  <meta property="og:url" content="${url}">
  <meta property="og:title" content="${esc(title)}">
  <meta property="og:description" content="${esc(desc)}">
  <meta property="og:image" content="${og.src}">
  <meta property="og:image:width" content="${og.w}">
  <meta property="og:image:height" content="${og.h}">
  <meta name="twitter:card" content="summary_large_image">
  <meta name="twitter:image" content="${og.src}">
  <link rel="icon" type="image/png" sizes="32x32" href="/icons/favicon-32.png">
  <link rel="apple-touch-icon" href="/icons/apple-touch-icon.png">
  <link rel="preload" href="/fonts/inter-latin.woff2" as="font" type="font/woff2" crossorigin>
  <link rel="preload" href="/fonts/outfit-latin.woff2" as="font" type="font/woff2" crossorigin>
  <link rel="stylesheet" href="/css/fonts.css">
  <link rel="stylesheet" href="/css/templates.css">
  <link rel="stylesheet" href="/css/backgrounds.css">
  <script type="application/ld+json">${JSON.stringify(ld).replace(/</g, '\\u003c')}</script>
  <script type="module" src="/build/app/preset-page.js"></script>
</head>
<body>
  <a class="skip" href="#main">Skip to content</a>
  <header class="nav">
    <a class="wordmark" href="/" aria-label="Hueloop home">${WORDMARK}</a>
    <nav class="nav-links" aria-label="Site">
      <a href="/backgrounds/">Backgrounds</a>
      <a href="/templates/">Templates</a>
      <a href="/studio">Studio</a>
      <a href="/#pricing">Pricing</a>
    </nav>
    <a class="btn btn-light btn-sm" href="/studio">Open Studio</a>
  </header>
`;
}

const FEATURED = ['gradient', 'glass', 'cosmic', 'aura', 'shadow', 'petals', 'black', 'neutrals', 'y2k', 'film'];
function foot() {
  return `  <footer class="footer">
    <div class="foot-brand">
      <a class="wordmark" href="/" aria-label="Hueloop home">${WORDMARK}</a>
      <p>Animated backgrounds and social posts, made in your browser.</p>
    </div>
    <nav class="foot-cols" aria-label="Footer">
      <div><h4>Backgrounds</h4><a href="/backgrounds/">All backgrounds</a>${FEATURED.filter((id) => pages.includes(id)).map((id) => `<a href="/backgrounds/collection/${id}">${esc(catLabel.get(id))}</a>`).join('')}</div>
      <div><h4>Hueloop</h4><a href="/studio">Studio</a><a href="/layouts">Layouts</a><a href="/edit">Edit</a><a href="/templates/">Post templates</a><a href="/#pricing">Pricing</a><a href="/terms.html">Terms</a><a href="/privacy.html">Privacy</a></div>
    </nav>
    <p class="copy">© 2026 Hueloop. All rights reserved.</p>
  </footer>
</body>
</html>
`;
}

const crumbs = (items) => `    <nav class="crumbs" aria-label="Breadcrumb"><ol>${items.map(([name, href], i) => `<li>${href && i < items.length - 1 ? `<a href="${href}">${esc(name)}</a>` : `<span aria-current="page">${esc(name)}</span>`}</li>`).join('')}</ol></nav>\n`;
const crumbsLd = (items) => ({ '@type': 'BreadcrumbList', itemListElement: items.map(([name, href], i) => ({ '@type': 'ListItem', position: i + 1, name, ...(href ? { item: `${SITE}${href}` } : {}) })) });
const faqLd = (qs) => ({ '@type': 'FAQPage', mainEntity: qs.map(([q, a]) => ({ '@type': 'Question', name: q, acceptedAnswer: { '@type': 'Answer', text: a } })) });
const faqHtml = (qs) => `    <section class="tp-faq">
      <h2>Questions</h2>
      ${qs.map(([q, a]) => `<details><summary>${esc(q)}</summary><p>${esc(a)}</p></details>`).join('\n      ')}
    </section>\n`;
const badge = (p) => (p.pro ? '<span class="bg-badge pro">Pro</span>' : p.isNew ? '<span class="bg-badge">New</span>' : '');

let eager = 0;
function cardHtml(p, { small = false } = {}) {
  const lazy = eager++ < 3 ? 'loading="eager"' : 'loading="lazy"';
  const src = small && p.thumb ? p.thumb : imgOf(p);
  const [w, h] = small && p.thumb ? [240, 150] : [IMG_W, IMG_H];
  return `<a class="bg-card" href="/backgrounds/${p.id}"><span class="bg-card-img"><img src="${src}" width="${w}" height="${h}" alt="${esc(`${p.name} animated background`)}" ${lazy} decoding="async">${badge(p)}</span><span class="bg-card-name">${esc(p.name)}</span></a>`;
}
const collectionLinks = (skip = '') => `    <section class="tp-related">
      <h2>More backgrounds</h2>
      <div class="tp-links">
        ${pages.filter((id) => id !== skip).map((id) => `<a href="/backgrounds/collection/${id}">${esc(catLabel.get(id))}</a>`).join('')}
      </div>
    </section>\n`;

const written = [];
function write(rel, html) {
  fs.writeFileSync(path.join(root, rel), html);
  written.push(rel);
}

// ---- one page per preset

for (const p of presets) {
  eager = 3;
  const d = describe(p);
  const own = home(p);
  const url = `${SITE}/backgrounds/${p.id}`;
  const trail = [['Home', '/'], ['Backgrounds', '/backgrounds/'], ...(own ? [[catLabel.get(own), `/backgrounds/collection/${own}`]] : []), [p.name, '']];
  const price = p.pro
    ? 'A Pro background: open it and change it free in your browser, and download it with Hueloop Pro.'
    : 'Free to open, change and download in your browser.';
  const desc = `${d.about} ${d.loop.split(',')[0]}. ${p.pro ? 'Change it free; download with Pro' : 'Change it and download it free'}: video loop, wallpaper or image.`;
  const freeQ = p.pro
    ? ['Is it free?', `${p.name} is a Pro background. You can open it in the studio and change everything free; downloading it needs Hueloop Pro, which also gives you 4K video, 8K images and no "Made with Hueloop" mark.`]
    : ['Is it free?', `Yes. Open ${p.name} in the studio and download it free as an image or an HD video after a free sign-in; free downloads carry a small "Made with Hueloop" mark. Pro adds 4K video, 8K images and removes the mark.`];
  const faqs = [freeQ, ...FAQ.map(([q, a]) => [q, a.replaceAll('{name}', p.name)])];
  // A collection named the way people search for it names its backgrounds that way too.
  if (own && COLLECTIONS[own]?.presetTitle) d.title = COLLECTIONS[own].presetTitle(p.name);
  const colors = p.controls.filter((c) => c.kind === 'color').map((c) => c.label);
  const settings = p.controls.filter((c) => c.kind !== 'color').map((c) => c.label);
  const rel = related(p);
  const cols = p.tags.filter((t) => COLLECTIONS[t]);
  const ld = { '@context': 'https://schema.org', '@graph': [
    { '@type': 'WebPage', name: d.title, url, description: desc, isPartOf: { '@type': 'WebSite', name: 'Hueloop', url: `${SITE}/` },
      primaryImageOfPage: { '@type': 'ImageObject', contentUrl: `${SITE}${imgOf(p)}`, width: IMG_W, height: IMG_H, caption: `${p.name} animated background` } },
    crumbsLd(trail), faqLd(faqs),
  ] };
  const facts = [
    ['Look', cap(MODE[p.mode]?.[0] || 'gradient')],
    ['Loop', `${p.duration} seconds, seamless`],
    ['Sizes', 'Any: phone, desktop, square, story, slides or your own'],
    ['Downloads', 'MP4 video, GIF, PNG or JPG, wallpapers and code'],
    ['Price', p.pro ? 'Pro' : 'Free'],
  ];
  const html = `${head({ title: `${d.title} | Hueloop`, desc, url, og: { src: `${SITE}${imgOf(p)}`, w: IMG_W, h: IMG_H }, ld, type: 'article' })}  <main id="main" class="tp bg">
${crumbs(trail)}    <header class="bg-hero">
      <figure class="bg-stage" data-preset="${p.id}">
        <img src="${imgOf(p)}" width="${IMG_W}" height="${IMG_H}" alt="${esc(`${p.name}: ${d.colorWord.toLowerCase()} ${d.kind} animated background`)}" fetchpriority="high"${pinOf(p) ? ` data-pin-media="${pinOf(p)}"` : ''}>
        <canvas aria-hidden="true"></canvas>
        <button class="bg-play" type="button" aria-label="Play"><svg viewBox="0 0 24 24" aria-hidden="true"><path class="i-play" d="M8 5.5v13l11-6.5z"/><path class="i-pause" d="M7 5h3.5v14H7zM13.5 5H17v14h-3.5z"/></svg></button>
      </figure>
      <div class="bg-head">
        <p class="eyebrow">Animated background · ${p.duration} s loop · ${p.pro ? 'Pro' : 'Free'}</p>
        <h1>${esc(p.name)} <span>animated background</span></h1>
        <p class="tp-lede">${esc(d.about)} ${esc(d.loop)}</p>
        <div class="bg-phone"><p><b>On your phone?</b> Make it your wallpaper or a story background.</p><div class="bg-phone-btns"><a class="btn btn-light" href="/studio?preset=${encodeURIComponent(p.id)}&amp;size=iphone&amp;export=image&amp;from=bgphone" data-track="phone_wallpaper" data-phone-size>${PHONE_ICON}Wallpaper</a><a class="btn btn-glass" href="/studio?preset=${encodeURIComponent(p.id)}&amp;motion&amp;size=story&amp;export=video&amp;from=bgphone" data-track="phone_story">${PLAY_ICON}Story video</a></div></div>
        <div class="tp-ctas"><a class="btn btn-light" href="${studio(p)}" data-track="cta_background">Open in the studio <span class="arrow" aria-hidden="true">→</span></a><a class="btn btn-glass" href="/layouts?bg=${encodeURIComponent(p.id)}" data-track="cta_background_layouts">Use it in a post</a>${pinOf(p) ? `<a class="btn btn-glass bg-pin" href="https://www.pinterest.com/pin/create/button/?url=${encodeURIComponent(`${SITE}/backgrounds/${p.id}?utm_source=pinterest&utm_medium=save`)}&amp;media=${encodeURIComponent(pinOf(p))}&amp;description=${encodeURIComponent(`${p.name} animated background · free 4K loop and wallpaper at hueloop.app`)}" target="_blank" rel="noopener" data-track="pin_background" aria-label="Save to Pinterest">${PIN_ICON}Save</a>` : ''}</div>
        <p class="bg-price">${esc(price)}</p>
      </div>
    </header>
    <div class="bg-body">
      <section class="bg-colors" aria-label="Colors">
        <h2>Colors</h2>
        <ul class="bg-swatches">${p.colors.map((c) => `<li><i style="background:${c.hex}"></i><b>${esc(c.name)}</b><code>${c.hex}</code></li>`).join('')}</ul>
      </section>
      <section class="bg-facts" aria-label="Details">
        <h2>Details</h2>
        <dl>${facts.map(([k, v]) => `<div><dt>${esc(k)}</dt><dd>${esc(v)}</dd></div>`).join('')}${cols.length ? `<div><dt>Collections</dt><dd>${cols.map((t) => `<a href="/backgrounds/collection/${t}">${esc(catLabel.get(t))}</a>`).join(', ')}</dd></div>` : ''}</dl>
      </section>
      <section class="bg-make">
        <h2>Make it yours</h2>
        <p>Open it in the studio and change anything. ${colors.length || settings.length ? `The Customize panel puts the settings that matter most for ${esc(p.name)} first:` : 'Change the colors, the speed, the grain and the size, or add glass, objects and text.'}</p>
        ${colors.length ? `<p class="bg-chips"><span>Colors</span>${colors.map((c) => `<em>${esc(c)}</em>`).join('')}</p>` : ''}
        ${settings.length ? `<p class="bg-chips"><span>Settings</span>${settings.map((c) => `<em>${esc(c)}</em>`).join('')}</p>` : ''}
        <p>Then download it at any size, as a video loop, a wallpaper or an image, or put it behind a post in Layouts.</p>
      </section>
      <section class="bg-uses">
        <h2>Ways to use it</h2>
        <ul>${usesOf(p, d).map((u) => `<li>${esc(u)}</li>`).join('')}</ul>
      </section>
    </div>
    <section class="tp-group bg-related">
      <h2>Backgrounds like this</h2>
      <div class="bg-grid">
        ${rel.map((q) => cardHtml(q)).join('\n        ')}
      </div>
    </section>
${faqHtml(faqs)}${collectionLinks()}  </main>
${foot()}`;
  write(`backgrounds/${p.id}.html`, html);
}

// ---- a page per collection

for (const id of pages) {
  eager = 0;
  const C = COLLECTIONS[id];
  const ps = colPresets(id);
  const url = `${SITE}/backgrounds/collection/${id}`;
  const trail = [['Home', '/'], ['Backgrounds', '/backgrounds/'], [catLabel.get(id), '']];
  const free = ps.filter((p) => !p.pro).length;
  const desc = C.desc || `${ps.length} ${C.h1.toLowerCase().replace(/ backgrounds$/, '')} backgrounds that move: ${C.lede.charAt(0).toLowerCase()}${C.lede.slice(1)}`.slice(0, 300);
  const faqs = [
    ...(C.faq || []),
    ['Are these backgrounds free?', `${free === ps.length ? 'All of them are' : `${free} of the ${ps.length} are`} free to download as an image or an HD video after a free sign-in. ${free === ps.length ? '' : 'The ones marked Pro can be opened and changed free, and downloaded with Hueloop Pro. '}Free downloads carry a small "Made with Hueloop" mark.`],
    ...FAQ.slice(1).map(([q, a]) => [q, a.replace('{name}', 'each background')]),
  ];
  const ld = { '@context': 'https://schema.org', '@graph': [
    { '@type': 'CollectionPage', name: C.h1, url, description: desc, isPartOf: { '@type': 'WebSite', name: 'Hueloop', url: `${SITE}/` },
      mainEntity: { '@type': 'ItemList', numberOfItems: ps.length, itemListElement: ps.map((p, i) => ({ '@type': 'ListItem', position: i + 1, name: p.name, url: `${SITE}/backgrounds/${p.id}` })) } },
    crumbsLd(trail), faqLd(faqs),
  ] };
  const html = `${head({ title: `${C.title || `${C.h1}: ${ps.length} animated, free to customize`} | Hueloop`, desc, url, og: { src: `${SITE}${imgOf(ps[0])}`, w: IMG_W, h: IMG_H }, ld })}  <main id="main" class="tp bg">
${crumbs(trail)}    <header class="tp-hero">
      <p class="eyebrow">${ps.length} backgrounds · all animated</p>
      <h1>${esc(C.h1)}</h1>
      <p class="tp-lede">${esc(C.lede)}</p>
      <div class="tp-ctas"><a class="btn btn-light" href="${studio(ps[0])}" data-track="cta_background">Start with ${esc(ps[0].name)} <span class="arrow" aria-hidden="true">→</span></a><a class="btn btn-glass" href="/backgrounds/">All backgrounds</a></div>
    </header>
    <section class="tp-group">
      <div class="bg-grid">
        ${ps.map((p) => cardHtml(p)).join('\n        ')}
      </div>
    </section>
${faqHtml(faqs)}${collectionLinks(id)}  </main>
${foot()}`;
  write(`backgrounds/collection/${id}.html`, html);
}
for (const f of fs.readdirSync(COL)) if (!pages.includes(f.replace(/\.html$/, ''))) fs.rmSync(path.join(COL, f));

// ---- the hub

{
  eager = 0;
  const url = `${SITE}/backgrounds/`;
  const trail = [['Home', '/'], ['Backgrounds', '']];
  const desc = `${presets.length} animated backgrounds: gradients, glass, cosmic glow, florals, paper and more. Change the colors and download a seamless video loop, a wallpaper or an image.`;
  const faqs = [
    ['Are these backgrounds free?', `${presets.filter((p) => !p.pro).length} of the ${presets.length} are free to download as an image or an HD video after a free sign-in (free downloads carry a small "Made with Hueloop" mark). The ones marked Pro can be opened and changed free, and downloaded with Hueloop Pro.`],
    ...FAQ.slice(1).map(([q, a]) => [q, a.replace('{name}', 'each background')]),
  ];
  const ld = { '@context': 'https://schema.org', '@graph': [
    { '@type': 'CollectionPage', name: 'Animated backgrounds', url, description: desc, isPartOf: { '@type': 'WebSite', name: 'Hueloop', url: `${SITE}/` },
      hasPart: pages.map((id) => ({ '@type': 'CollectionPage', name: COLLECTIONS[id].h1, url: `${SITE}/backgrounds/collection/${id}` })) },
    crumbsLd(trail), faqLd(faqs),
  ] };
  const colCard = (id) => {
    const ps = colPresets(id);
    return `<a class="bg-col" href="/backgrounds/collection/${id}"><span class="bg-col-imgs">${ps.slice(0, 3).map((p) => `<img src="${p.thumb || imgOf(p)}" width="240" height="150" alt="" loading="${eager++ < 9 ? 'eager' : 'lazy'}" decoding="async">`).join('')}</span><span class="tp-kit-t"><b>${esc(catLabel.get(id))}</b><small>${ps.length} backgrounds</small></span></a>`;
  };
  eager = 0;
  const html = `${head({ title: `${presets.length} Animated Backgrounds: Gradients, Glass & More | Hueloop`, desc, url, og: { src: `${SITE}/og.jpg`, w: 1200, h: 630 }, ld })}  <main id="main" class="tp bg">
${crumbs(trail)}    <header class="tp-hero">
      <p class="eyebrow">${presets.length} backgrounds · all animated</p>
      <h1>Animated backgrounds</h1>
      <p class="tp-lede">Every Hueloop background moves in a seamless loop. Pick one, change its colors, and download a video, a wallpaper or an image at any size, free in your browser.</p>
      <div class="tp-ctas"><a class="btn btn-light" href="/studio" data-track="cta_background">Open the studio <span class="arrow" aria-hidden="true">→</span></a><a class="btn btn-glass" href="#all">See all ${presets.length}</a></div>
    </header>
    <section class="tp-group" id="collections">
      <h2>Collections</h2>
      <div class="bg-cols">
        ${pages.map(colCard).join('\n        ')}
      </div>
    </section>
    <section class="tp-group" id="all">
      <h2>Every background <span class="tp-count">${presets.length}</span></h2>
      <div class="bg-grid small">
        ${presets.map((p) => cardHtml(p, { small: true })).join('\n        ')}
      </div>
    </section>
${faqHtml(faqs)}  </main>
${foot()}`;
  write('backgrounds/index.html', html);
}
// Pages of presets that are gone go too.
for (const f of fs.readdirSync(OUT)) if (f.endsWith('.html') && f !== 'index.html' && !byId.has(f.replace(/\.html$/, ''))) fs.rmSync(path.join(OUT, f));

// ---------------------------------------------------------------- sitemap and counts

writeSitemap(root, 'backgrounds', ['/backgrounds/', ...pages.map((id) => `/backgrounds/collection/${id}`), ...presets.map((p) => `/backgrounds/${p.id}`)]);
syncPresetCount(presets.length);

await browser.close();
console.log(`${written.length} pages, sitemap-backgrounds.xml with ${1 + pages.length + presets.length} addresses`);
