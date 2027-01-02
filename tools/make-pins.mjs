// Pinterest: a pin picture for every background (pins/<id>.jpg, 1000 × 1500, served by the site so
// Pinterest can fetch it) and the files for Pinterest's bulk upload (Create → Bulk create Pins):
// one CSV per category (Glass, Cosmic glow, Paper cut…, small ones paired up so each has 10 or
// more), in Pinterest's columns, every pin with a title people search for, a description, its
// board, keywords, a link to its background page (tagged utm_source=pinterest, so /stats shows
// the visits) and a publish date: the categories go out one after another, a few pins a day.
//
//   node tools/make-pins.mjs                    pictures (only the missing ones) and the CSVs
//   node tools/make-pins.mjs --start=2026-11-01 --per-day=12   from that day, that many a day
//   node tools/make-pins.mjs --force            draw every picture again
//   node tools/make-pins.mjs --csv-only         just the CSVs
//   node tools/make-pins.mjs --only=grunge --start=2026-10-27 --per-day=5   one category's CSV
//
// The boards must exist on the Pinterest account first, named exactly as BOARDS below. The CSVs
// go to tools/pins/out/ (not committed), numbered in the order to upload them; the pictures to
// pins/ (committed: the site serves them).

import { chromium } from 'playwright';
import http from 'http';
import fs from 'fs';
import path from 'path';

const root = path.resolve(path.dirname(new URL(import.meta.url).pathname), '..');
const arg = (k) => process.argv.find((a) => a.startsWith(`--${k}=`))?.slice(k.length + 3);
const has = (k) => process.argv.includes(`--${k}`);
const SITE = 'https://hueloop.app';
const PINS = path.join(root, 'pins');
const OUT = path.join(root, 'tools', 'pins', 'out');
/**
 * The categories, in the order they go out: the collections a background calls home (its first
 * collection that isn't a general one, as on its page), small ones paired with their neighbors.
 */
const GROUPS = [
  ['newyear', 'New Year'],
  ['halftone', 'Halftone'],
  ['afterbloom', 'Afterbloom'], ['afterlight', 'Afterlight'], ['storm', 'Storm'],
  ['dune', 'Dune'],
  ['coast', 'GTA 6'],
  ['holiday', 'Christmas & holiday'],
  ['glass', 'Glass'], ['cosmic', 'Cosmic glow'], ['aura', 'Aura'], ['horizon', 'Horizon gradient'], ['rings', 'Ring & eclipse'], ['fluted', 'Fluted glass'], ['space', 'Sun, moon & space'],
  ['lumen', 'Lumen glass'], ['petals', 'Floral watercolor'], ['longexp', 'Long exposure'], ['light', 'Light & chrome'],
  ['ocean', 'Ocean from above'], ['relief', 'Sculpted light'], ['paper', 'Paper cut'], ['crimson+neon+thermal', 'Neon, crimson & thermal'],
  ['moodboard', 'Moodboard'], ['chromatic', 'Chromatic'], ['garden-haze', 'Garden haze'], ['black', 'Black'], ['folds', 'Flowing folds'],
  ['autumn+botanical', 'Autumn & botanical'], ['lightgrid', 'Light grid'], ['terra', 'Moody botanical'], ['sheets', 'Paper texture'],
  ['dots+sparkle', 'Dots, bokeh & sparkle'], ['jewel+sorbet', 'Jewel & sorbet pastel'], ['waves', 'Pastel waves'], ['y2k+3d+bubbles', 'Y2K, 3D & bubbles'],
  ['ink', 'Watercolor ink'], ['coastal+sea', 'Coastal & sea'], ['ambience', 'Ambience'], ['rust', 'Rusted horizon'], ['earth', 'Earth tone'],
  ['neutrals+cafe', 'Neutral & café'], ['shadow', 'Shadow'], ['grid', 'Grid & line'], ['film', 'Film grain'], ['gradient', 'Gradient'],
  ['grunge', 'Grunge texture'], ['analog', 'Analog texture'], ['dither', 'Dither dots'], ['linefield', 'Line field'], ['blooms', 'Blurred flower'], ['flame', 'Velvet flame'], ['everyday+clean', 'Everyday & minimal'],
];
const GENERIC = new Set(['gradient', 'everyday', 'clean', 'styles', 'signature', 'type', 'film']);
const PER_DAY = Number(arg('per-day')) || 15;
const tomorrow = new Date(Date.now() + 86400000).toISOString().slice(0, 10);
const START = arg('start') || tomorrow;
const ONLY = arg('only');

/** The boards (create them on Pinterest with exactly these names), and which tags go to each, first match wins. */
const BOARDS = [
  { name: 'New Year Wallpapers', tags: ['newyear'], title: (n) => `${n} New Year Wallpaper · Fireworks Background (Animated)`, words: ['new year wallpaper', 'fireworks background', 'happy new year 2027', 'new year countdown', 'new years eve aesthetic'] },
  { name: 'GTA 6 Wallpapers', tags: ['coast'], title: (n) => `${n} GTA 6 Live Wallpaper · Vice City Sunset Background (Animated)`, words: ['gta 6 wallpaper', 'gta 6 live wallpaper', 'gta 6 background', 'vice city wallpaper', 'gta 6 aesthetic', 'synthwave sunset wallpaper'] },
  { name: 'Christmas & Holiday Backgrounds', tags: ['holiday'], title: (n) => `${n} Christmas Background · Free Animated Holiday Wallpaper`, words: ['christmas background', 'holiday wallpaper', 'christmas aesthetic', 'winter aesthetic wallpaper', 'new years eve background'] },
  { name: 'Grunge Texture Backgrounds', tags: ['grunge', 'analog'], title: (n, tags = []) => `${n} ${tags.includes('analog') ? 'Analog' : 'Grunge'} Texture Background · Free Animated Wallpaper`, words: ['grunge texture', 'texture background', 'grunge aesthetic', 'paper texture background', 'textured wallpaper'], analogWords: ['analog texture', 'film texture', 'cyanotype aesthetic', 'photocopy texture', 'texture background'] },
  { name: 'Glass & 3D Backgrounds', tags: ['glass', 'fluted', 'lumen', 'relief', '3d', 'bubbles', 'chromatic', 'sheets'], title: (n) => `${n} 3D Glass Background · Free Animated Wallpaper`, words: ['3d background', 'glass aesthetic', 'abstract wallpaper', 'animated background', '3d wallpaper'] },
  { name: 'Dark & Cosmic Backgrounds', tags: ['cosmic', 'space', 'black', 'neon', 'crimson', 'longexp', 'dark', 'thermal'], title: (n) => `${n} Dark Aesthetic Background · Free Animated Wallpaper`, words: ['dark aesthetic wallpaper', 'space background', 'neon background', 'dark wallpaper', 'animated background'] },
  { name: 'Animated Backgrounds', tags: ['dither', 'linefield', 'lightgrid', 'grid', 'dots', 'sparkle', 'waves', 'shadow', 'film', 'y2k'], title: (n) => `${n} Animated Background Loop · Free 4K Video for Edits`, words: ['animated background', 'motion background', 'video background loop', 'background for edits', '4k background'] },
  { name: 'Gradient Backgrounds', tags: ['aura', 'light', 'ambience', 'sorbet', 'clean', 'gradient'], title: (n) => `${n} Gradient Background · Free Animated Wallpaper`, words: ['gradient background', 'gradient wallpaper', 'aura aesthetic', 'pastel background', 'aesthetic background'] },
  { name: 'Aesthetic Wallpapers', tags: [], title: (n) => `${n} Aesthetic Wallpaper · Free Animated Phone & Desktop Background`, words: ['aesthetic wallpaper', 'phone wallpaper', 'iphone wallpaper aesthetic', 'desktop wallpaper', 'live wallpaper'] },
];
const ORDER = ['New Year Wallpapers', 'GTA 6 Wallpapers', 'Christmas & Holiday Backgrounds', 'Grunge Texture Backgrounds', 'Aesthetic Wallpapers', 'Gradient Backgrounds', 'Dark & Cosmic Backgrounds', 'Glass & 3D Backgrounds', 'Animated Backgrounds'];
// Collections that are about a look more than a technique go to Aesthetic Wallpapers before the rest.
const AESTHETIC = ['dune', 'petals', 'blooms', 'garden-haze', 'botanical', 'paper', 'folds', 'terra', 'earth', 'rust', 'ink', 'autumn', 'neutrals', 'jewel', 'coastal', 'cafe', 'sea', 'ocean', 'moodboard', 'warm'];

const { SCENE_PRESETS } = await import(path.join(root, 'js/presets.js'));
const { COLLECTIONS } = await import(path.join(root, 'tools/background-pages-copy.mjs'));
/** The collection a background calls home, as its page does (tools/make-background-pages.mjs). */
const homeOf = (p) => (p.tags || []).find((t) => !GENERIC.has(t) && COLLECTIONS[t]) || (p.tags || []).find((t) => COLLECTIONS[t]) || 'everyday';
const presets = SCENE_PRESETS.filter((p) => fs.existsSync(path.join(root, 'backgrounds', `${p.id}.html`)));

function boardOf(p) {
  const tags = p.tags || [];
  const aesthetic = BOARDS.find((b) => b.name === 'Aesthetic Wallpapers');
  const named = (name) => BOARDS.find((b) => b.name === name);
  if (tags.includes('newyear')) return named('New Year Wallpapers');
  if (tags.includes('coast')) return named('GTA 6 Wallpapers');
  if (tags.includes('holiday')) return named('Christmas & Holiday Backgrounds');
  if (tags.includes('grunge') || tags.includes('analog')) return named('Grunge Texture Backgrounds');
  if (tags.some((t) => AESTHETIC.includes(t)) && !tags.some((t) => ['glass', 'cosmic', 'space', 'neon', 'black'].includes(t))) return aesthetic;
  return BOARDS.find((b) => b.tags.some((t) => tags.includes(t))) || aesthetic;
}

const unescape = (s) => s.replace(/&amp;/g, '&').replace(/&quot;/g, '"').replace(/&#39;/g, "'").replace(/&lt;/g, '<').replace(/&gt;/g, '>');

/** What the background page says about it: its lede and its colors by name. */
function pageFacts(id) {
  const html = fs.readFileSync(path.join(root, 'backgrounds', `${id}.html`), 'utf8');
  const lede = unescape((html.match(/<p class="tp-lede">([\s\S]*?)<\/p>/) || [])[1] || '').replace(/<[^>]+>/g, '').trim();
  const colors = [...html.matchAll(/<li><i style="background:#[0-9a-f]{6}"><\/i><b>([^<]+)<\/b>/gi)].map((m) => unescape(m[1]).toLowerCase());
  return { lede, colors: [...new Set(colors)] };
}

function pinRow(p) {
  const board = boardOf(p);
  const { lede, colors } = pageFacts(p.id);
  let title = board.title(p.name, p.tags);
  if (title.length > 100) title = `${p.name} · Free Animated Background`.slice(0, 100);
  const tail = (p.tags || []).includes('coast')
    ? ' A GTA 6 style background by Hueloop (not affiliated with Rockstar Games): download it as a video loop for your phone, PC, edits or stream, or change its colors first at hueloop.app.'
    : ' Free to download as a 4K video loop, a live wallpaper or an image at any size, or change its colors first at hueloop.app.';
  const description = `${lede}${tail}`.slice(0, 500);
  const words = (p.tags || []).includes('analog') && board.analogWords ? board.analogWords : board.words;
  const keywords = [...new Set([...words, ...colors.slice(0, 3).map((c) => `${c} background`), 'hueloop'])].join(', ');
  const v = fs.existsSync(path.join(PINS, `${p.id}.jpg`)) ? `?v=${fs.statSync(path.join(PINS, `${p.id}.jpg`)).size.toString(36)}` : '';
  return {
    board: board.name,
    Title: title,
    'Media URL': `${SITE}/pins/${p.id}.jpg${v}`,
    'Pinterest board': board.name,
    Thumbnail: '',
    Description: description,
    Link: `${SITE}/backgrounds/${p.id}?utm_source=pinterest&utm_medium=pin`,
    'Publish date': '',
    Keywords: keywords,
  };
}

// ---------------------------------------------------------------- the pictures

async function drawPictures() {
  const todo = presets.filter((p) => has('force') || !fs.existsSync(path.join(PINS, `${p.id}.jpg`)));
  if (!todo.length) return console.log('pictures: all there');
  const TYPES = { '.html': 'text/html; charset=utf-8', '.js': 'text/javascript', '.mjs': 'text/javascript', '.json': 'application/json', '.png': 'image/png', '.webp': 'image/webp', '.jpg': 'image/jpeg' };
  const server = http.createServer((q, r) => {
    const c = decodeURIComponent(q.url.split('?')[0]);
    const f = path.join(root, c);
    if (c.includes('..') || !fs.existsSync(f) || !fs.statSync(f).isFile()) {
      r.writeHead(404);
      return r.end();
    }
    r.writeHead(200, { 'Content-Type': TYPES[path.extname(f)] || 'application/octet-stream' });
    fs.createReadStream(f).pipe(r);
  });
  await new Promise((r) => server.listen(0, '127.0.0.1', r));
  const exe = ['/opt/pw-browsers/chromium', process.env.CHROMIUM_PATH].find((p) => p && fs.existsSync(p) && fs.statSync(p).isFile());
  const browser = await chromium.launch({ ...(exe ? { executablePath: exe } : {}), args: ['--use-gl=angle', '--use-angle=swiftshader', '--enable-unsafe-swiftshader', '--ignore-gpu-blocklist'] });
  const page = await browser.newPage();
  page.on('pageerror', (e) => console.error(`  ${e.message}`));
  await page.goto(`http://127.0.0.1:${server.address().port}/tools/pins/pin.html`);
  await page.waitForFunction(() => window.__ready, null, { timeout: 60000 });
  fs.mkdirSync(PINS, { recursive: true });
  const t0 = Date.now();
  for (const [i, p] of todo.entries()) {
    const b64 = await page.evaluate((id) => window.__pin(id), p.id);
    fs.writeFileSync(path.join(PINS, `${p.id}.jpg`), Buffer.from(b64, 'base64'));
    if (i % 10 === 9 || i === todo.length - 1) process.stdout.write(`\r  pictures: ${i + 1} of ${todo.length} (${Math.round((Date.now() - t0) / 1000)} s)`);
  }
  console.log();
  await browser.close();
  server.close();
}

// ---------------------------------------------------------------- the CSVs

function writeCsvs() {
  const rows = presets.map((p) => ({ ...pinRow(p), home: homeOf(p) }));
  const groups = GROUPS.map(([ids, label]) => ({ ids, label, rows: rows.filter((r) => ids.split('+').includes(r.home)) }));
  const placed = new Set(groups.flatMap((g) => g.rows));
  const left = rows.filter((r) => !placed.has(r));
  if (left.length) groups[groups.length - 1].rows.push(...left); // a category not listed: with the last
  // --only=<ids>: just that category (say one added later), its dates starting at --start.
  if (ONLY) groups.forEach((g) => { if (g.ids !== ONLY) g.rows = []; });
  // One category after another, a few pins a day on the hour from 08:00 UTC.
  const hours = Array.from({ length: PER_DAY }, (_, i) => 8 + Math.floor((i * 14) / PER_DAY));
  let n = 0;
  for (const g of groups) {
    for (const r of g.rows) {
      const day = new Date(`${START}T00:00:00Z`);
      day.setUTCDate(day.getUTCDate() + Math.floor(n / PER_DAY));
      const hh = String(hours[n % PER_DAY]).padStart(2, '0');
      const mm = (n % PER_DAY) % 2 ? '30' : '00';
      r['Publish date'] = `${day.toISOString().slice(0, 10)}T${hh}:${mm}:00`;
      n++;
    }
  }
  const HEAD = ['Title', 'Media URL', 'Pinterest board', 'Thumbnail', 'Description', 'Link', 'Publish date', 'Keywords'];
  const cell = (v) => (/[",\n]/.test(v) ? `"${String(v).replace(/"/g, '""')}"` : String(v));
  const slug = (t) => t.normalize('NFD').replace(/[\u0300-\u036f]/g, '').toLowerCase().replace(/&/g, 'and').replace(/[^a-z0-9]+/g, '-').replace(/^-|-$/g, '');
  fs.rmSync(OUT, { recursive: true, force: true });
  fs.mkdirSync(OUT, { recursive: true });
  const lines = [];
  groups.forEach((g, i) => {
    if (!g.rows.length) return;
    const name = `${String(i + 1).padStart(2, '0')}-${slug(g.label)}.csv`;
    fs.writeFileSync(path.join(OUT, name), `${[HEAD.join(','), ...g.rows.map((r) => HEAD.map((h) => cell(r[h])).join(','))].join('\r\n')}\r\n`);
    lines.push(`${name.padEnd(36)} ${String(g.rows.length).padStart(3)} pins · ${g.rows[0]['Publish date'].slice(0, 10)} to ${g.rows[g.rows.length - 1]['Publish date'].slice(0, 10)}`);
  });
  const per = Object.fromEntries(ORDER.map((b) => [b, rows.filter((r) => r.board === b).length]));
  console.log(`${rows.length} pins in ${lines.length} categories, ${PER_DAY} a day from ${START}, into ${path.relative(process.cwd(), OUT)}/\n  ${lines.join('\n  ')}\nboards:\n  ${Object.entries(per).map(([k, v]) => `${k}: ${v}`).join('\n  ')}`);
}

if (!has('csv-only')) await drawPictures();
writeCsvs();
