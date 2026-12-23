// Makes the template pages search engines can find: /templates/ (every kind), a page per line of
// work (/templates/fitness…) and per format (/templates/instagram-story…). Each shows pictures of
// the real templates (drawn by the app itself, templates/img/*.webp) that open in Layouts with one
// click, and has a picture for sharing (templates/og/*.jpg). Also writes sitemap-templates.xml
// (tools/sitemap.mjs).
//
//   python3 -m http.server 8123 &          (from the repository root; or any static server)
//   node tools/make-template-pages.mjs [http://127.0.0.1:8123] [--html-only] [--redraw]
//
// Pictures already drawn are kept (--redraw draws them all again); --html-only only writes the
// pages. The words are in tools/template-pages-copy.mjs. Needs Playwright with Chromium.

import { chromium } from 'playwright';
import fs from 'fs';
import path from 'path';
import { NICHE_PAGES, FORMAT_PAGES, FAQ } from './template-pages-copy.mjs';
import { writeSitemap } from './sitemap.mjs';

const root = path.resolve(path.dirname(new URL(import.meta.url).pathname), '..');
const args = process.argv.slice(2);
const base = args.find((a) => !a.startsWith('--')) || 'http://127.0.0.1:8123';
const htmlOnly = args.includes('--html-only');
const redraw = args.includes('--redraw');
const SITE = 'https://hueloop.app';
const OUT = path.join(root, 'templates');
const IMG = path.join(OUT, 'img');
const OG = path.join(OUT, 'og');
fs.mkdirSync(IMG, { recursive: true });
fs.mkdirSync(OG, { recursive: true });

const exe = ['/opt/pw-browsers/chromium', process.env.CHROMIUM_PATH].find((p) => p && fs.existsSync(p) && fs.statSync(p).isFile());
const browser = await chromium.launch({ ...(exe ? { executablePath: exe } : {}), args: ['--use-gl=angle', '--use-angle=swiftshader', '--enable-unsafe-swiftshader', '--ignore-gpu-blocklist'] });
const page = await browser.newPage({ viewport: { width: 1200, height: 800 } });
page.on('pageerror', (e) => console.warn('page error:', e.message));
await page.goto(`${base}/robots.txt`);

// ---------------------------------------------------------------- what there is

const data = await page.evaluate(async () => {
  const { TEMPLATES, CAROUSELS } = await import('/js/layout/templates.js');
  const { NICHES } = await import('/js/layout/niches.js');
  const { FORMATS } = await import('/js/layout/doc.js');
  return {
    niches: NICHES.map((n) => ({ id: n.id, name: n.name, tags: n.tags.filter((t) => t.id !== 'all').map((t) => ({ id: t.id, label: t.label })) })),
    templates: TEMPLATES.filter((t) => !t.hidden).map((t) => ({ id: t.id, name: t.name, niche: t.niche || '', tag: t.tag || '', cat: t.cat || '', story: t.story || 0, photos: t.photos || 0, kit: !!t.kit })),
    carousels: CAROUSELS.map((c) => ({ id: c.id, name: c.name, niche: c.niche || '', count: c.count || 5, seamless: !!c.seamless })),
    formats: FORMATS.map((f) => ({ id: f.id, app: f.app, name: f.name, w: f.w, h: f.h })),
  };
});
const fmt = (id) => data.formats.find((f) => f.id === id);
const nicheName = (id) => data.niches.find((n) => n.id === id)?.name || '';
const kitOf = (id) => data.templates.filter((t) => t.niche === id);
const carsOf = (id) => data.carousels.filter((c) => c.niche === id);

// ---------------------------------------------------------------- pictures

const STRIP = { page: 300, gap: 14 };
/** A card: a template (or a carousel's first three pages side by side) drawn in a format. */
function card(kind, t, format, word) {
  const f = fmt(format);
  const wide = f.w > f.h * 1.2;
  const file = `${format}-${t.id}.webp`;
  const w = kind === 'carousel' ? STRIP.page * 3 + STRIP.gap * 2 : wide ? 640 : 480;
  const h = Math.round(((kind === 'carousel' ? STRIP.page : w) * f.h) / f.w);
  const what = kind === 'carousel' ? `${f.app} carousel` : `${f.app} ${f.name.toLowerCase()}`;
  return {
    kind, id: t.id, name: t.name, format, file, w, h,
    href: `/layouts?${kind}=${t.id}&format=${format}`,
    alt: `${t.name}: ${word ? `${word} ` : ''}${what} template`,
  };
}

async function draw(c) {
  const file = path.join(IMG, c.file);
  if (!redraw && fs.existsSync(file)) return;
  const url = await page.evaluate(async ({ kind, id, format, strip }) => {
    const { miniPages } = await import('/js/layout/mini.js');
    const { presetBg } = await import('/js/layout/doc.js');
    const { templateById, carouselById } = await import('/js/layout/templates.js');
    const t = kind === 'carousel' ? carouselById(id) : templateById(id);
    const bg = presetBg(t.bgs?.[0] || 'cloud-dancer');
    if (kind === 'template') {
      const { formatById } = await import('/js/layout/doc.js');
      const f = formatById(format);
      const [c] = await miniPages(bg, { format, template: id, width: f.w > f.h * 1.2 ? 640 : 480, mock: true });
      return c.toDataURL('image/webp', 0.82);
    }
    const cs = await miniPages(bg, { format, carousel: id, pages: Math.max(4, Math.min(6, t.count || 5)), width: strip.page, mock: true });
    const out = document.createElement('canvas');
    out.width = strip.page * 3 + strip.gap * 2;
    out.height = cs[0].height;
    const ctx = out.getContext('2d');
    cs.slice(0, 3).forEach((c, i) => {
      const x = i * (strip.page + strip.gap);
      ctx.save();
      ctx.beginPath();
      ctx.roundRect(x, 0, strip.page, c.height, 10);
      ctx.clip();
      ctx.drawImage(c, x, 0);
      ctx.restore();
    });
    return out.toDataURL('image/webp', 0.82);
  }, { kind: c.kind, id: c.id, format: c.format, strip: STRIP });
  fs.writeFileSync(file, Buffer.from(url.split(',')[1], 'base64'));
  process.stdout.write('.');
}

/** A 1200 × 630 picture for links shared on social media: the title and three templates. */
async function drawOg(slug, title, cards) {
  const file = path.join(OG, `${slug}.jpg`);
  if (!redraw && fs.existsSync(file)) return;
  const url = await page.evaluate(async ({ title, imgs }) => {
    const { loadFont } = await import('/js/layers.js');
    await Promise.all([loadFont('inter', 800), loadFont('inter', 600)]);
    const load = (src) => new Promise((resolve) => {
      const im = new Image();
      im.onload = () => resolve(im);
      im.onerror = () => resolve(null);
      im.src = src;
    });
    const pics = (await Promise.all(imgs.map(load))).filter(Boolean);
    const c = document.createElement('canvas');
    c.width = 1200;
    c.height = 630;
    const x = c.getContext('2d');
    const g = x.createLinearGradient(0, 0, 1200, 630);
    g.addColorStop(0, '#0c0b12');
    g.addColorStop(1, '#17111f');
    x.fillStyle = g;
    x.fillRect(0, 0, 1200, 630);
    for (const [cx, cy, col] of [[180, 80, 'rgba(124, 92, 255, 0.45)'], [1080, 600, 'rgba(255, 94, 138, 0.35)'], [820, 120, 'rgba(46, 230, 166, 0.18)']]) {
      const r = x.createRadialGradient(cx, cy, 0, cx, cy, 520);
      r.addColorStop(0, col);
      r.addColorStop(1, 'rgba(0, 0, 0, 0)');
      x.fillStyle = r;
      x.fillRect(0, 0, 1200, 630);
    }
    // Three templates, fanned out on the right.
    const slots = [[-7, 700, 330], [0, 880, 300], [7, 1060, 330]];
    pics.slice(0, 3).forEach((im, i) => {
      const [deg, cx, cy] = slots[i];
      const H = im.width > im.height * 1.2 ? 200 : 400;
      const W = (im.width / im.height) * H;
      x.save();
      x.translate(cx, cy);
      x.rotate((deg * Math.PI) / 180);
      x.shadowColor = 'rgba(0, 0, 0, 0.55)';
      x.shadowBlur = 40;
      x.shadowOffsetY = 18;
      x.beginPath();
      x.roundRect(-W / 2, -H / 2, W, H, 16);
      x.fillStyle = '#111';
      x.fill();
      x.shadowColor = 'transparent';
      x.clip();
      x.drawImage(im, -W / 2, -H / 2, W, H);
      x.restore();
    });
    // The words, on the left.
    x.fillStyle = 'rgba(245, 243, 239, 0.62)';
    x.font = '600 22px Inter, sans-serif';
    x.letterSpacing = '3px';
    x.fillText('HUELOOP · FREE TEMPLATES', 64, 150);
    x.letterSpacing = '0px';
    x.fillStyle = '#f5f3ef';
    let size = 66;
    x.font = `800 ${size}px Inter, sans-serif`;
    const words = title.split(' ');
    const lines = [];
    let cur = '';
    for (const w of words) {
      const next = cur ? `${cur} ${w}` : w;
      if (x.measureText(next).width > 500 && cur) {
        lines.push(cur);
        cur = w;
      } else cur = next;
    }
    lines.push(cur);
    if (lines.length > 3) {
      size = 54;
      x.font = `800 ${size}px Inter, sans-serif`;
    }
    lines.forEach((l, i) => x.fillText(l, 64, 240 + i * size * 1.08));
    x.fillStyle = 'rgba(245, 243, 239, 0.7)';
    x.font = '600 26px Inter, sans-serif';
    x.fillText('Edit free in your browser · hueloop.app', 64, 240 + lines.length * size * 1.08 + 40);
    return c.toDataURL('image/jpeg', 0.86);
  }, { title, imgs: cards.slice(0, 3).map((cd) => `${base}/templates/img/${cd.file}`) });
  fs.writeFileSync(file, Buffer.from(url.split(',')[1], 'base64'));
  process.stdout.write('o');
}

// ---------------------------------------------------------------- the pages' contents

const pages = [];
const nicheList = data.niches.filter((n) => NICHE_PAGES[n.id]);
for (const n of nicheList) {
  const P = NICHE_PAGES[n.id];
  const tpls = kitOf(n.id);
  const groups = n.tags.map((tg) => ({ id: tg.id, title: tg.label, cards: tpls.filter((t) => t.tag === tg.id).map((t) => card('template', t, 'ig-post', P.word)) })).filter((g) => g.cards.length);
  const loose = tpls.filter((t) => !n.tags.some((tg) => tg.id === t.tag));
  if (loose.length) groups.push({ id: 'more', title: 'More', cards: loose.map((t) => card('template', t, 'ig-post', P.word)) });
  const cars = carsOf(n.id).map((c) => card('carousel', c, 'ig-carousel', P.word));
  if (cars.length) groups.push({ id: 'carousels', title: 'Carousels', cards: cars, wide: true });
  pages.push({ type: 'niche', key: n.id, P, groups, count: tpls.length, cars: cars.length });
}
const general = data.templates.filter((t) => !t.niche && t.cat !== 'collage');
const CAT_NAMES = { photo: 'Photo posts', text: 'Text posts', promo: 'Promos & products', event: 'Events', quote: 'Quotes', story: 'Stories' };
for (const P of FORMAT_PAGES) {
  let groups = [];
  const f = fmt(P.format);
  const word = '';
  if (P.pick === 'general') {
    groups = Object.entries(CAT_NAMES).map(([cat, title]) => ({ id: cat, title, cards: general.filter((t) => t.cat === cat).map((t) => card('template', t, P.format, word)) })).filter((g) => g.cards.length);
  } else if (P.pick === 'carousels') {
    groups = [{ id: 'everyday', title: 'Everyday carousels', wide: true, cards: data.carousels.filter((c) => !c.niche).map((c) => card('carousel', c, P.format, word)) }];
    for (const n of nicheList) groups.push({ id: n.id, title: `For ${NICHE_PAGES[n.id].short.toLowerCase()}`, wide: true, cards: carsOf(n.id).map((c) => card('carousel', c, P.format, NICHE_PAGES[n.id].word)) });
  } else if (P.pick === 'linkedin') {
    groups = [{ id: 'carousels', title: 'Document carousels', wide: true, cards: [...data.carousels.filter((c) => !c.niche && !/dump|collage/.test(c.id)), ...carsOf('business')].map((c) => card('carousel', c, P.format, word)) }];
  } else if (P.pick === 'mix' || P.pick === 'mix2' || P.pick === 'wide') {
    const at = P.pick === 'mix2' ? [2, 3] : P.pick === 'wide' ? [0] : [0, 1];
    const extra = P.pick === 'wide' ? ['thumbnail', 'split', 'minimal', 'big-number'] : P.pick === 'mix2' ? ['big-quote', 'announce'] : ['new-post', 'announce'];
    groups = [
      { id: 'everyday', title: 'Everyday', cards: extra.map((id) => general.find((t) => t.id === id)).filter(Boolean).map((t) => card('template', t, P.format, word)) },
      { id: 'business', title: 'For your business', cards: nicheList.flatMap((n) => at.map((i) => kitOf(n.id)[i]).filter(Boolean).map((t) => card('template', t, P.format, NICHE_PAGES[n.id].word))) },
    ];
  } else if (P.pick === 'collages') {
    const col = data.templates.filter((t) => t.cat === 'collage');
    // The collage library by how many photos each holds, then the story collages and the ones with words.
    const by = [['two', '2 photos', (t) => t.kit && t.photos === 2], ['three', '3 photos', (t) => t.kit && t.photos === 3], ['four', '4 photos', (t) => t.kit && t.photos === 4], ['five', '5 photos', (t) => t.kit && t.photos === 5], ['six', '6 photos', (t) => t.kit && t.photos === 6], ['more', '7 photos or more', (t) => t.kit && t.photos >= 7], ['story', 'Made for stories', (t) => !t.kit && !!t.story, 'ig-story'], ['other', 'With words and frames', (t) => !t.kit && !t.story]];
    groups = by.map(([id, title, fits, format]) => ({ id, title, cards: col.filter(fits).map((t) => card('template', t, format || P.format, 'photo collage')) })).filter((g) => g.cards.length);
  }
  const count = groups.reduce((s, g) => s + g.cards.length, 0);
  pages.push({ type: 'format', key: P.slug, P, f, groups, count });
}

// ---------------------------------------------------------------- drawing

const allCards = [...new Map(pages.flatMap((p) => p.groups.flatMap((g) => g.cards)).map((c) => [c.file, c])).values()];
if (!htmlOnly) {
  console.log(`Drawing ${allCards.length} pictures (kept: ${allCards.filter((c) => fs.existsSync(path.join(IMG, c.file))).length})`);
  for (const c of allCards) await draw(c);
  console.log('');
}
// Pictures no page uses any more go.
const used = new Set(allCards.map((c) => c.file));
for (const f of fs.readdirSync(IMG)) if (!used.has(f)) fs.rmSync(path.join(IMG, f));

// ---------------------------------------------------------------- HTML

const esc = (s) => String(s).replace(/&/g, '&amp;').replace(/</g, '&lt;').replace(/>/g, '&gt;').replace(/"/g, '&quot;');
const urlOf = (p) => `${SITE}/templates/${p.P.slug}`;
const hrefOf = (p) => `/templates/${p.P.slug}`;
const WORDMARK = 'huelo<span class="wm-o">o<svg viewBox="-10 -10 20 20" aria-hidden="true"><path d="M0-10C1-2 2-1 10 0 2 1 1 2 0 10-1 2-2 1-10 0-2-1-1-2 0-10Z"/></svg></span>p';

function head({ title, desc, url, og, ld }) {
  return `<!doctype html>
<html lang="en">
<head>
  <meta charset="utf-8">
  <meta name="viewport" content="width=device-width, initial-scale=1, viewport-fit=cover">
  <title>${esc(title)}</title>
  <meta name="description" content="${esc(desc)}">
  <link rel="canonical" href="${url}">
  <meta name="theme-color" content="#060609">
  <meta property="og:type" content="website">
  <meta property="og:site_name" content="Hueloop">
  <meta property="og:url" content="${url}">
  <meta property="og:title" content="${esc(title)}">
  <meta property="og:description" content="${esc(desc)}">
  <meta property="og:image" content="${og}">
  <meta property="og:image:width" content="1200">
  <meta property="og:image:height" content="630">
  <meta name="twitter:card" content="summary_large_image">
  <meta name="twitter:image" content="${og}">
  <link rel="icon" type="image/png" sizes="32x32" href="/icons/favicon-32.png">
  <link rel="apple-touch-icon" href="/icons/apple-touch-icon.png">
  <link rel="preload" href="/fonts/inter-latin.woff2" as="font" type="font/woff2" crossorigin>
  <link rel="preload" href="/fonts/outfit-latin.woff2" as="font" type="font/woff2" crossorigin>
  <link rel="stylesheet" href="/css/fonts.css">
  <link rel="stylesheet" href="/css/templates.css">
  <script type="application/ld+json">${JSON.stringify(ld)}</script>
  <script type="module">import { track } from '/js/track.js'; track('view_templates');</script>
</head>
<body>
  <a class="skip" href="#main">Skip to content</a>
  <header class="nav">
    <a class="wordmark" href="/" aria-label="Hueloop home">${WORDMARK}</a>
    <nav class="nav-links" aria-label="Site">
      <a href="/templates/">Templates</a>
      <a href="/backgrounds/">Backgrounds</a>
      <a href="/layouts">Layouts</a>
      <a href="/studio">Studio</a>
      <a href="/#pricing">Pricing</a>
    </nav>
    <a class="btn btn-light btn-sm" href="/layouts">Open Layouts</a>
  </header>
`;
}

function foot() {
  return `  <footer class="footer">
    <div class="foot-brand">
      <a class="wordmark" href="/" aria-label="Hueloop home">${WORDMARK}</a>
      <p>Animated backgrounds and social posts, made in your browser.</p>
    </div>
    <nav class="foot-cols" aria-label="Footer">
      <div><h4>Templates</h4>${nicheList.map((n) => `<a href="/templates/${NICHE_PAGES[n.id].slug}">${esc(NICHE_PAGES[n.id].short)}</a>`).join('')}</div>
      <div><h4>Formats</h4>${FORMAT_PAGES.map((P) => `<a href="/templates/${P.slug}">${esc(P.short)}</a>`).join('')}</div>
      <div><h4>Hueloop</h4><a href="/layouts">Layouts</a><a href="/studio">Studio</a><a href="/backgrounds/">Backgrounds</a><a href="/#pricing">Pricing</a><a href="/terms.html">Terms</a><a href="/privacy.html">Privacy</a></div>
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
const listLd = (cards) => ({ '@type': 'ItemList', numberOfItems: cards.length, itemListElement: cards.map((c, i) => ({ '@type': 'ListItem', position: i + 1, name: c.name, url: `${SITE}${c.href}`, image: `${SITE}/templates/img/${c.file}` })) });

let eager = 0;
function cardHtml(c) {
  const lazy = eager++ < 4 ? `loading="eager"${eager === 1 ? ' fetchpriority="high"' : ''}` : 'loading="lazy"';
  return `<a class="tp-card${c.kind === 'carousel' ? ' tp-strip' : ''}" href="${esc(c.href)}"><span class="tp-img"><img src="/templates/img/${c.file}" width="${c.w}" height="${c.h}" alt="${esc(c.alt)}" ${lazy} decoding="async"></span><span class="tp-meta"><span class="tp-name">${esc(c.name)}</span><span class="tp-edit">Edit free <span aria-hidden="true">→</span></span></span></a>`;
}
function groupsHtml(groups) {
  return groups.map((g) => `    <section class="tp-group" id="${g.id}">
      <h2>${esc(g.title)} <span class="tp-count">${g.cards.length}</span></h2>
      <div class="tp-grid${g.wide ? ' wide' : ''}${g.cards[0] && fmt(g.cards[0].format).w > fmt(g.cards[0].format).h * 1.2 ? ' landscape' : ''}${g.cards[0] && fmt(g.cards[0].format).h / fmt(g.cards[0].format).w > 1.6 ? ' tall' : ''}">
        ${g.cards.map(cardHtml).join('\n        ')}
      </div>
    </section>\n`).join('');
}
const chipsHtml = (groups) => (groups.length > 1 ? `    <nav class="tp-chips" aria-label="On this page">${groups.map((g) => `<a href="#${g.id}">${esc(g.title)}</a>`).join('')}</nav>\n` : '');
const faqHtml = (qs) => `    <section class="tp-faq">
      <h2>Questions</h2>
      ${qs.map(([q, a]) => `<details><summary>${esc(q)}</summary><p>${esc(a)}</p></details>`).join('\n      ')}
    </section>\n`;
const stepsHtml = () => `    <section class="tp-steps">
      <h2>Make it yours in three steps</h2>
      <ol>
        <li><b>Pick a template.</b> It opens in Hueloop Layouts, free, in your browser. Change the format any time: the layout follows.</li>
        <li><b>Add your photos and words.</b> Drop photos into the frames, tap any text to write your own, and pick a background that can move.</li>
        <li><b>Post it.</b> Download a picture, a ZIP for carousels, a PDF for LinkedIn or an MP4 video, or share it straight to the app on your phone.</li>
      </ol>
      <p class="tp-brand"><b>Your brand, everywhere.</b> Add your logo, colors and fonts once in the brand kit and every template uses them, with your name and handle filled in.</p>
    </section>\n`;
function relatedHtml(skip) {
  return `    <section class="tp-related">
      <h2>More templates</h2>
      <div class="tp-links">
        ${nicheList.filter((n) => n.id !== skip).map((n) => `<a href="/templates/${NICHE_PAGES[n.id].slug}">${esc(NICHE_PAGES[n.id].short)}</a>`).join('')}
        ${FORMAT_PAGES.filter((P) => P.slug !== skip).map((P) => `<a href="/templates/${P.slug}">${esc(P.short)}</a>`).join('')}
      </div>
    </section>\n`;
}

const written = [];
function write(rel, html) {
  fs.writeFileSync(path.join(root, rel), html);
  written.push(rel);
}

for (const p of pages) {
  eager = 0;
  const P = p.P;
  const cards = p.groups.flatMap((g) => g.cards);
  const url = urlOf(p);
  const og = `${SITE}/templates/og/${P.slug}.jpg`;
  if (!htmlOnly) await drawOg(P.slug, P.h1, cards.filter((c) => c.kind === 'template').length >= 3 ? cards.filter((c) => c.kind === 'template') : cards);
  const trail = [['Home', '/'], ['Templates', '/templates/'], [P.short, '']];
  let lede;
  let faqs;
  let desc;
  if (p.type === 'niche') {
    desc = P.desc.replace('{n}', p.count + p.cars);
    faqs = [[`What can I make with these ${P.word} templates?`, P.make], ...FAQ];
    lede = `${p.count} templates${p.cars ? ` · ${p.cars} carousels` : ''} · free`;
  } else {
    const f = p.f;
    desc = P.desc.replace('{n}', p.count);
    faqs = [[`What size is ${/^[aeiou]/i.test(P.word) ? 'an' : 'a'} ${P.word}?`, P.slug === 'photo-collage' ? 'Collages come as 1080 × 1350 posts and 1080 × 1920 stories, and change to any other format in one click.' : `${f.w} × ${f.h} pixels. Hueloop exports it at that size (or twice as big for extra sharpness), and every template can switch to another format in one click.`], ...FAQ];
    lede = `${p.count} templates · ${P.slug === 'photo-collage' ? 'posts and stories' : `${f.w} × ${f.h}`} · free`;
  }
  const ld = { '@context': 'https://schema.org', '@graph': [
    { '@type': 'CollectionPage', name: P.h1, url, description: desc, isPartOf: { '@type': 'WebSite', name: 'Hueloop', url: `${SITE}/` }, mainEntity: listLd(cards) },
    crumbsLd(trail), faqLd(faqs),
  ] };
  const first = cards[0];
  const html = `${head({ title: `${P.title} | Hueloop`, desc, url, og, ld })}  <main id="main" class="tp">
${crumbs(trail)}    <header class="tp-hero">
      <p class="eyebrow">${esc(lede)}</p>
      <h1>${esc(P.h1)}</h1>
      <p class="tp-lede">${esc(P.lede)}</p>
      <div class="tp-ctas"><a class="btn btn-light" href="${esc(first.href)}">Start with “${esc(first.name)}” <span class="arrow" aria-hidden="true">→</span></a><a class="btn btn-glass" href="#${p.groups[0].id}">See all ${p.count}</a></div>
    </header>
    <div class="tp-intro">${P.intro.map((t) => `<p>${esc(t)}</p>`).join('')}</div>
    <div class="tp-list">
${chipsHtml(p.groups)}${groupsHtml(p.groups)}    </div>
${stepsHtml()}${faqHtml(faqs)}${relatedHtml(p.type === 'niche' ? p.key : P.slug)}  </main>
${foot()}`;
  write(`templates/${P.slug}.html`, html);
}

// The hub: every line of work and every format.
{
  eager = 0;
  const trail = [['Home', '/'], ['Templates', '']];
  const nichePages = pages.filter((p) => p.type === 'niche');
  const formatPages = pages.filter((p) => p.type === 'format');
  const total = new Set(pages.flatMap((p) => p.groups.flatMap((g) => g.cards.map((c) => c.id)))).size;
  const title = 'Free Social Media Templates for Instagram & TikTok';
  const desc = `${total}+ free social media templates for Instagram, TikTok, LinkedIn, Pinterest and YouTube, with kits for your business. Edit online.`;
  const url = `${SITE}/templates/`;
  if (!htmlOnly) await drawOg('index', 'Free social media templates', [nichePages[0], nichePages[1], nichePages[3]].map((p) => p.groups[0].cards[0]));
  const faqs = FAQ;
  const ld = { '@context': 'https://schema.org', '@graph': [
    { '@type': 'CollectionPage', name: 'Social media templates', url, description: desc, isPartOf: { '@type': 'WebSite', name: 'Hueloop', url: `${SITE}/` }, hasPart: pages.map((p) => ({ '@type': 'CollectionPage', name: p.P.h1, url: urlOf(p) })) },
    crumbsLd(trail), faqLd(faqs),
  ] };
  const kitCard = (p) => {
    const cs = p.groups.flatMap((g) => g.cards).filter((c) => c.kind === 'template').slice(0, 3);
    return `<a class="tp-kit" href="${hrefOf(p)}"><span class="tp-kit-imgs">${cs.map((c, i) => `<img src="/templates/img/${c.file}" width="${c.w}" height="${c.h}" alt="${esc(c.alt)}" ${eager++ < 6 ? 'loading="eager"' : 'loading="lazy"'} decoding="async" style="--i:${i}">`).join('')}</span><span class="tp-kit-t"><b>${esc(p.P.h1)}</b><small>${p.count} templates${p.cars ? ` · ${p.cars} carousels` : ''}</small></span></a>`;
  };
  const fmtCard = (p) => {
    const c = p.groups.flatMap((g) => g.cards)[0];
    return `<a class="tp-fmt" href="${hrefOf(p)}"><span class="tp-fmt-img"><img src="/templates/img/${c.file}" width="${c.w}" height="${c.h}" alt="${esc(c.alt)}" loading="lazy" decoding="async"></span><span class="tp-kit-t"><b>${esc(p.P.short)}</b><small>${p.P.slug === 'photo-collage' ? 'Posts and stories' : `${p.f.w} × ${p.f.h}`} · ${p.count} templates</small></span></a>`;
  };
  const html = `${head({ title: `${title} | Hueloop`, desc, url, og: `${SITE}/templates/og/index.jpg`, ld })}  <main id="main" class="tp">
${crumbs(trail)}    <header class="tp-hero">
      <p class="eyebrow">${total}+ templates · free</p>
      <h1>Free social media templates</h1>
      <p class="tp-lede">Posts, stories, carousels and thumbnails for your business, on backgrounds that can move. Pick one, add your photos and words, and post it in minutes.</p>
      <div class="tp-ctas"><a class="btn btn-light" href="/layouts?new">Open Layouts, it’s free <span class="arrow" aria-hidden="true">→</span></a><a class="btn btn-glass" href="#business">Browse by business</a></div>
    </header>
    <section class="tp-group" id="business">
      <h2>Templates for your business</h2>
      <div class="tp-kits">
        ${nichePages.map(kitCard).join('\n        ')}
      </div>
    </section>
    <section class="tp-group" id="formats">
      <h2>Templates by format</h2>
      <div class="tp-fmts">
        ${formatPages.map(fmtCard).join('\n        ')}
      </div>
    </section>
${stepsHtml()}${faqHtml(faqs)}  </main>
${foot()}`;
  write('templates/index.html', html);
}

// ---------------------------------------------------------------- sitemap

const urls = pages.map(urlOf);
writeSitemap(root, 'templates', urls);

await browser.close();
console.log(`${written.length} pages, ${allCards.length} pictures, sitemap-templates.xml with ${urls.length} addresses`);
