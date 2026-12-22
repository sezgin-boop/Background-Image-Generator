// The wallpapers page (/wallpapers, where phone ads land): a phone with a background moving behind
// its lock screen, a grid of backgrounds to pick from, and for the one picked, a sheet with its two
// downloads: a wallpaper (the studio opens at the phone's size with Export on Image) or a story
// video (9:16, Export on Video; js/main.js ?size, ?export). Counts the page and its buttons.

import { track } from './track.js';
import { SCENE_PRESETS } from './presets.js';
import { staticThumb } from './preset-thumbs.js';

track('view_wallpapers');
for (const a of document.querySelectorAll('[data-track]')) a.addEventListener('click', () => track(a.dataset.track));

/** The backgrounds offered, in order: ones that look good upright, free to download. */
const PICKS = ['analog-pink-toner', 'lx-neon-rain', 'paper-lavender-dream', 'aura-phantom-arc', 'grunge-sunset-spray', 'lx-gold-sparkler',
  'analog-cyanotype', 'liquid-aurora', 'sheet-torn-sunset', 'paper-teal-portal', 'lumen-violet-reeds', 'analog-teal-film',
  'fluted-red', 'lx-city-pan', 'teal-silk', 'analog-magenta-stroke', 'deep-sea-silk', 'paper-sunset-paper',
  'liquid-neon', 'cosmic-solar-flare', 'sheet-torn-forest', 'analog-gold-stroke', 'paper-ocean-paper', 'lx-light-trails'];
const picks = PICKS.map((id) => SCENE_PRESETS.find((p) => p.id === id)).filter((p) => p && !p.pro && staticThumb(p));
const SIZE = /Android/i.test(navigator.userAgent) ? 'android' : 'iphone';
const $ = (id) => document.getElementById(id);

// ---- The lock screen's clock, at the visitor's own time.
function clock() {
  const now = new Date();
  $('wp-time').textContent = now.toLocaleTimeString([], { hour: 'numeric', minute: '2-digit' }).replace(/\s?[AP]M$/i, '');
  $('wp-date').textContent = now.toLocaleDateString([], { weekday: 'long', day: 'numeric', month: 'long' });
}
clock();
setInterval(clock, 15000);

// ---- The phone: the background moving on its screen (a picture until it can).
const screen = $('wp-screen');
const canvas = $('wp-canvas');
const live = { r: null, draw: null, hydrate: null, clone: null, state: null, start: 0, raf: 0, seen: true, loading: null, chosen: false };
const calm = window.matchMedia('(prefers-reduced-motion: reduce)').matches || navigator.connection?.saveData;

async function load() {
  live.loading ||= (async () => {
    const [{ Renderer }, { renderFrame, frameReady }, { hydrate, clone }] = await Promise.all([import('./renderer.js'), import('./frame.js'), import('./state.js')]);
    live.r = new Renderer(canvas, { preserveDrawingBuffer: true });
    Object.assign(live, { draw: renderFrame, ready: frameReady, hydrate, clone });
  })();
  return live.loading;
}

function frame(now) {
  live.raf = 0;
  if (!live.state || !live.seen || document.hidden) return;
  const w = canvas.clientWidth;
  const h = canvas.clientHeight;
  const k = Math.min(1.5, window.devicePixelRatio || 1);
  const size = { width: Math.round(w * k), height: Math.round(h * k) };
  live.state.canvas.width = size.width;
  live.state.canvas.height = size.height;
  const t = ((now - live.start) / 1000 / (live.state.anim.duration || 12) + 0.15) % 1;
  try {
    // Its shaders are built in the background first, with the picture showing (6 s at most).
    if (!screen.classList.contains('live') && now - live.start < 6000 && !live.ready(live.r, live.state, t, size)) {
      live.raf = requestAnimationFrame(frame);
      return;
    }
    live.draw(live.r, live.state, t, size);
  } catch (e) {
    console.warn('No live preview', e);
    live.state = null;
    screen.classList.remove('live');
    return;
  }
  screen.classList.add('live');
  live.raf = requestAnimationFrame(frame);
}

function wake() {
  if (live.state && live.seen && !document.hidden && !live.raf) live.raf = requestAnimationFrame(frame);
}

/** Show a background on the phone: its picture at once, then moving. */
async function show(p) {
  $('wp-still').src = staticThumb(p);
  $('wp-name').textContent = p.name;
  screen.classList.remove('live');
  if (calm) return;
  try {
    await load();
  } catch (e) {
    console.warn('No live preview', e);
    return;
  }
  live.state = live.hydrate(live.clone(p.state));
  live.state.preset = p.id;
  live.start = performance.now();
  wake();
}

new IntersectionObserver(([e]) => {
  live.seen = e.isIntersecting;
  wake();
}).observe(screen);
document.addEventListener('visibilitychange', wake);

// Until one is picked, the phone goes through the first few.
let turn = 0;
const cycle = setInterval(() => {
  if (live.chosen || document.hidden || !live.seen) return;
  turn = (turn + 1) % Math.min(6, picks.length);
  show(picks[turn]);
}, 6000);
if (picks[0]) {
  const go = () => show(picks[0]);
  if (window.requestIdleCallback) requestIdleCallback(go, { timeout: 1200 });
  else setTimeout(go, 300);
}

// ---- The grid, and the sheet for the one picked.
const sheet = $('wp-sheet');
const tiles = picks.map((p) => {
  const b = document.createElement('button');
  b.type = 'button';
  b.className = 'wp-tile';
  b.setAttribute('aria-pressed', 'false');
  const img = document.createElement('img');
  img.src = staticThumb(p);
  img.alt = '';
  img.loading = 'lazy';
  const name = document.createElement('span');
  name.textContent = p.name;
  b.append(img, name);
  b.addEventListener('click', () => pick(p, b));
  const li = document.createElement('li');
  li.append(b);
  return li;
});
$('wp-grid').replaceChildren(...tiles);

function pick(p, tile) {
  live.chosen = true;
  clearInterval(cycle);
  for (const t of document.querySelectorAll('.wp-tile')) t.setAttribute('aria-pressed', String(t === tile));
  track('wallpapers_pick');
  show(p);
  const id = encodeURIComponent(p.id);
  $('wp-sheet-name').textContent = p.name;
  $('wp-get-wall').href = `/studio?preset=${id}&size=${SIZE}&export=image&from=wallpapers`;
  $('wp-get-story').href = `/studio?preset=${id}&motion&size=story&export=video&from=wallpapers`;
  $('wp-more').href = `/backgrounds/${id}`;
  sheet.hidden = false;
  requestAnimationFrame(() => requestAnimationFrame(() => sheet.classList.add('open')));
  // On a phone, bring the phone into view so the background is seen moving.
  if (window.matchMedia('(max-width: 860px)').matches) screen.scrollIntoView({ behavior: calm ? 'auto' : 'smooth', block: 'center' });
}

$('wp-x').addEventListener('click', () => {
  sheet.classList.remove('open');
  setTimeout(() => (sheet.hidden = true), 350);
});
