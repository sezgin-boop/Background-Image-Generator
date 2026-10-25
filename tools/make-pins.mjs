// Pinterest: a pin picture for every background (pins/<id>.jpg, 1000 × 1500, served by the site so
// Pinterest can fetch it) and the files for Pinterest's bulk upload (Create → Bulk create Pins):
// CSVs of 150 pins each, in Pinterest's columns, every pin with a title people search for, a
// description, its board, keywords, a link to its background page (tagged utm_source=pinterest,
// so /stats shows the visits) and a publish date, a few a day so they go out over weeks.
//
//   node tools/make-pins.mjs                    pictures (only the missing ones) and the CSVs
//   node tools/make-pins.mjs --start=2026-11-01 --per-day=12   from that day, that many a day
//   node tools/make-pins.mjs --force            draw every picture again
//   node tools/make-pins.mjs --csv-only         just the CSVs
//
// The boards must exist on the Pinterest account first, named exactly as BOARDS below. The CSVs
// go to tools/pins/out/ (not committed); the pictures to pins/ (committed: the site serves them).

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
const PER_FILE = 150;
const PER_DAY = Number(arg('per-day')) || 15;
const tomorrow = new Date(Date.now() + 86400000).toISOString().slice(0, 10);
const START = arg('start') || tomorrow;

/** The boards (create them on Pinterest with exactly these names), and which tags go to each, first match wins. */
const BOARDS = [
  { name: 'Glass & 3D Backgrounds', tags: ['glass', 'fluted', 'lumen', 'relief', '3d', 'bubbles', 'chromatic', 'sheets'], title: (n) => `${n} 3D Glass Background · Free Animated Wallpaper`, words: ['3d background', 'glass aesthetic', 'abstract wallpaper', 'animated background', '3d wallpaper'] },
  { name: 'Dark & Cosmic Backgrounds', tags: ['cosmic', 'space', 'black', 'neon', 'crimson', 'longexp', 'dark', 'thermal'], title: (n) => `${n} Dark Aesthetic Background · Free Animated Wallpaper`, words: ['dark aesthetic wallpaper', 'space background', 'neon background', 'dark wallpaper', 'animated background'] },
  { name: 'Animated Backgrounds', tags: ['lightgrid', 'grid', 'dots', 'sparkle', 'waves', 'shadow', 'film', 'y2k'], title: (n) => `${n} Animated Background Loop · Free 4K Video for Edits`, words: ['animated background', 'motion background', 'video background loop', 'background for edits', '4k background'] },
  { name: 'Gradient Backgrounds', tags: ['aura', 'light', 'ambience', 'sorbet', 'clean', 'gradient'], title: (n) => `${n} Gradient Background · Free Animated Wallpaper`, words: ['gradient background', 'gradient wallpaper', 'aura aesthetic', 'pastel background', 'aesthetic background'] },
  { name: 'Aesthetic Wallpapers', tags: [], title: (n) => `${n} Aesthetic Wallpaper · Free Animated Phone & Desktop Background`, words: ['aesthetic wallpaper', 'phone wallpaper', 'iphone wallpaper aesthetic', 'desktop wallpaper', 'live wallpaper'] },
];
const ORDER = ['Aesthetic Wallpapers', 'Gradient Backgrounds', 'Dark & Cosmic Backgrounds', 'Glass & 3D Backgrounds', 'Animated Backgrounds'];
// Collections that are about a look more than a technique go to Aesthetic Wallpapers before the rest.
const AESTHETIC = ['petals', 'garden-haze', 'botanical', 'paper', 'folds', 'terra', 'earth', 'rust', 'ink', 'autumn', 'neutrals', 'jewel', 'coastal', 'cafe', 'sea', 'ocean', 'moodboard', 'warm'];

const { SCENE_PRESETS } = await import(path.join(root, 'js/presets.js'));
const presets = SCENE_PRESETS.filter((p) => fs.existsSync(path.join(root, 'backgrounds', `${p.id}.html`)));

function boardOf(p) {
  const tags = p.tags || [];
  if (tags.some((t) => AESTHETIC.includes(t)) && !tags.some((t) => ['glass', 'cosmic', 'space', 'neon', 'black'].includes(t))) return BOARDS[4];
  return BOARDS.find((b) => b.tags.some((t) => tags.includes(t))) || BOARDS[4];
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
  let title = board.title(p.name);
  if (title.length > 100) title = `${p.name} · Free Animated Background`.slice(0, 100);
  const tail = ' Free to download as a 4K video loop, a live wallpaper or an image at any size, or change its colors first at hueloop.app.';
  const description = `${lede}${tail}`.slice(0, 500);
  const keywords = [...new Set([...board.words, ...colors.slice(0, 3).map((c) => `${c} background`), 'hueloop'])].join(', ');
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
  const rows = presets.map(pinRow);
  // Take turns between the boards, so every day has some of each.
  const queues = ORDER.map((name) => rows.filter((r) => r.board === name));
  const ordered = [];
  while (queues.some((q) => q.length)) for (const q of queues) if (q.length) ordered.push(q.shift());
  // A few a day, on the hour from 08:00 UTC.
  const hours = Array.from({ length: PER_DAY }, (_, i) => 8 + Math.floor((i * 14) / PER_DAY));
  ordered.forEach((r, i) => {
    const day = new Date(`${START}T00:00:00Z`);
    day.setUTCDate(day.getUTCDate() + Math.floor(i / PER_DAY));
    const hh = String(hours[i % PER_DAY]).padStart(2, '0');
    const mm = String((i % PER_DAY) % 2 ? 30 : 0).padStart(2, '0');
    r['Publish date'] = `${day.toISOString().slice(0, 10)}T${hh}:${mm}:00`;
  });
  const HEAD = ['Title', 'Media URL', 'Pinterest board', 'Thumbnail', 'Description', 'Link', 'Publish date', 'Keywords'];
  const cell = (v) => (/[",\n]/.test(v) ? `"${String(v).replace(/"/g, '""')}"` : String(v));
  fs.mkdirSync(OUT, { recursive: true });
  for (const f of fs.readdirSync(OUT)) if (/^hueloop-pins-\d+\.csv$/.test(f)) fs.rmSync(path.join(OUT, f));
  const files = [];
  for (let i = 0; i < ordered.length; i += PER_FILE) {
    const part = ordered.slice(i, i + PER_FILE);
    const file = path.join(OUT, `hueloop-pins-${files.length + 1}.csv`);
    fs.writeFileSync(file, `${[HEAD.join(','), ...part.map((r) => HEAD.map((h) => cell(r[h])).join(','))].join('\r\n')}\r\n`);
    files.push(`${path.relative(process.cwd(), file)} · ${part.length} pins, ${part[0]['Publish date'].slice(0, 10)} to ${part[part.length - 1]['Publish date'].slice(0, 10)}`);
  }
  const per = Object.fromEntries(ORDER.map((n) => [n, rows.filter((r) => r.board === n).length]));
  console.log(`${rows.length} pins, ${PER_DAY} a day from ${START}\n  ${Object.entries(per).map(([k, v]) => `${k}: ${v}`).join('\n  ')}\n${files.map((f) => `  ${f}`).join('\n')}`);
}

if (!has('csv-only')) await drawPictures();
writeCsvs();
