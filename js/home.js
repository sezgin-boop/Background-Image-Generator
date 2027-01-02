// Hueloop home page: real presets running live in the hero and inside the sections, the scroll
// animations, the preset gallery, and pricing from the store settings. Without WebGL the page
// keeps its static colors and everything else still works.

import { Renderer } from './renderer.js';
import { renderFrame, frameReady } from './frame.js';
import { SCENE_PRESETS, PRESET_CATEGORIES, NEW_PRESETS } from './presets.js';
import { groupArt } from './ui/group-art.js';
import { hydrate, clone } from './state.js';
import { hueShifter } from './variations.js';
import { animate, normalizeTracks } from './keyframes.js';
import { PRO } from './config.js';
import { checkoutUrl, dealOn, onDeal, loadDeal, timeLeft, lastDeal, copyCode } from './deal.js';
import { PRO_PRESETS } from './pro.js';
import { markPro, savedPro } from './pro-mark.js';
import { createNudge } from './ui/nudge.js';
import { canInstall, install, onInstallChange, offerBanner } from './app-install.js';
import { icon } from './ui/dom.js';
import { staticThumb } from './preset-thumbs.js';
import { track } from './track.js';
import { createBeforeAfter } from './ui/before-after.js';
import { HERO_PHOTOS, heroPhoto, heroVideo, heroPoster, heroEditLink } from './hero-photos.js';

markPro(); // members don't see the PRO badges

const $ = (sel, root = document) => root.querySelector(sel);
const $$ = (sel, root = document) => [...root.querySelectorAll(sel)];
const clamp = (v, a, b) => Math.min(b, Math.max(a, v));
const reduced = matchMedia('(prefers-reduced-motion: reduce)').matches;
const canHover = matchMedia('(hover: hover)').matches;
const byId = new Map(SCENE_PRESETS.map((p) => [p.id, p]));
const studioLink = (id) => `/studio?preset=${encodeURIComponent(id)}&motion`;

function presetState(id) {
  const s = hydrate(clone(byId.get(id).state));
  s.preset = id;
  return s;
}

/** Calls fn(true/false) as the element comes into and goes out of view (at least `ratio` of it shown). */
function watch(el, fn, rootMargin = '0px', ratio = 0) {
  const io = new IntersectionObserver((entries) => entries.forEach((e) => fn(e.isIntersecting && e.intersectionRatio >= ratio - 0.001)), { rootMargin, threshold: [0, ratio] });
  io.observe(el);
}

/** A sleep that a newer run can cancel: resolves false once `run.gen` has moved on. */
const pause = (run, gen, ms) => new Promise((resolve) => setTimeout(() => resolve(run.gen === gen), ms));

// ---- Rendering: one shared renderer draws every box on the page (always at the same size, so it
// never has to reallocate), and each box copies the frames it needs onto its own canvas.

const TILE = { width: 720, height: 450 };

// Quality steps down on devices that can't keep up: 2 full, 1 lighter, 0 lightest (the hero then
// moves at a lower frame rate; it never stops). Measured from the time between frames while something is animating.
const LEVELS = [
  { tile: [400, 250], tileMs: 120, heroScale: 0.4, heroMs: 66 },
  { tile: [480, 300], tileMs: 50, heroScale: 0.6, heroMs: 33 },
  { tile: [720, 450], tileMs: 32, heroScale: 1, heroMs: 0 },
];
const perf = { level: 2, ema: 16, n: 0, last: 0 };
function measure(now) {
  if (perf.last) {
    perf.ema = perf.ema * 0.8 + Math.min(now - perf.last, 1000) * 0.2;
    perf.n++;
  }
  perf.last = now;
  if (perf.n >= 6 && perf.ema > 45 && perf.level > 0) {
    perf.level--;
    perf.n = 0;
    perf.ema = 20;
    [TILE.width, TILE.height] = LEVELS[perf.level].tile;
  }
}
const quality = () => LEVELS[perf.level];
let shared;
function tileRenderer() {
  if (shared === undefined) {
    try {
      shared = new Renderer(document.createElement('canvas'), { preserveDrawingBuffer: true });
      // Small tiles of many different presets: one build of the shaders with every feature serves
      // them all once it's ready (the hero and the big sections use smaller, faster ones).
      shared.preferAll = true;
    } catch {
      shared = null;
      document.documentElement.classList.add('no-gl');
    }
  }
  return shared;
}

/** Loop time at `now`; `speed` below 1 plays calmer than the design's own pace. */
const loopTime = (state, now, offset = 0, speed = 1) => (((now / 1000) * speed) / (state.anim.duration || 12) + offset) % 1;

/**
 * Whether box or background `o` can draw its design now. Its shaders are built in the background
 * first: drawing at once made the whole page wait for them (a second or more on some computers), in
 * the middle of opening or scrolling it. Should they never report back, it's drawn after 6 s anyway.
 */
function canDraw(o, r, state, t, size) {
  if (o.drawn) return true;
  o.waiting ||= performance.now();
  if (!frameReady(r, state, t, size) && performance.now() - o.waiting < 6000) return false;
  o.waiting = 0;
  return true;
}

/** Render a state at loop time t with the shared renderer; returns its canvas (or null). */
function drawTile(state, t) {
  const r = tileRenderer();
  if (!r) return null;
  state.canvas.width = TILE.width;
  state.canvas.height = TILE.height;
  try {
    renderFrame(r, state, t, TILE);
  } catch (e) {
    console.warn('Render failed', e);
    return null;
  }
  return r.canvas;
}

const cover = (canvas) => {
  const ctx = canvas.getContext('2d');
  return (src) => ctx.drawImage(src, 0, 0, canvas.width, canvas.height);
};

// Still frames for thumbnails, drawn a few at a time when the browser is idle.
const thumbs = new Map();
const thumbQueue = [];
const idle = (fn) => (window.requestIdleCallback ? requestIdleCallback(fn, { timeout: 400 }) : setTimeout(fn, 30));
function thumb(id) {
  if (!thumbs.has(id)) {
    const src = drawTile(presetState(id), 0.15);
    if (!src) return null;
    const c = document.createElement('canvas');
    c.width = 480;
    c.height = 300;
    c.getContext('2d').drawImage(src, 0, 0, c.width, c.height);
    thumbs.set(id, c);
  }
  return thumbs.get(id);
}
function whenThumb(id, fn) {
  if (thumbs.has(id)) return fn(thumbs.get(id));
  thumbQueue.push([id, fn]);
  if (thumbQueue.length === 1) idle(nextThumb);
}
function nextThumb() {
  const job = thumbQueue.shift();
  if (!job) return;
  const c = thumb(job[0]);
  if (c) job[1](c);
  if (thumbQueue.length) idle(nextThumb);
}

/** Paint a thumbnail (or, without WebGL, the preset's colors) onto a canvas. */
function paintThumb(canvas, id) {
  // Most presets have a ready-made picture: nothing to draw.
  const ready = !thumbs.has(id) && staticThumb(byId.get(id));
  if (ready) {
    const img = new Image();
    img.decoding = 'async';
    img.onload = () => {
      if (!thumbs.has(id)) thumbs.set(id, img);
      canvas.getContext('2d').drawImage(img, 0, 0, canvas.width, canvas.height);
    };
    img.onerror = () => paintDrawn(canvas, id);
    img.src = ready;
    return;
  }
  paintDrawn(canvas, id);
}
function paintDrawn(canvas, id) {
  if (!tileRenderer()) {
    const stops = byId.get(id).state.gradient?.stops || [];
    canvas.style.background = `linear-gradient(135deg, ${stops.map((s) => s.color).join(', ') || '#222, #111'})`;
    return;
  }
  whenThumb(id, (c) => canvas.getContext('2d').drawImage(c, 0, 0, canvas.width, canvas.height));
}

// Boxes that play a preset while they're on screen (about 30 frames a second each).
const lives = new Set();
function live(el, id, { paint, update, prepare = (s) => s, offset = 0, speed = 1, active = true, every = 0 } = {}) {
  const t = { id, state: prepare(presetState(id)), paint, update, offset, speed, active, every, visible: false, last: 0, drawn: false };
  t.setPreset = (next) => {
    t.id = next;
    t.state = prepare(presetState(next));
    t.drawn = false;
  };
  watch(el, (v) => {
    t.visible = v;
    wake();
  }, '120px');
  lives.add(t);
  return t;
}

function renderLive(t, now) {
  t.update?.(t.state, now);
  const lt = loopTime(t.state, now, t.offset, t.speed);
  const r = tileRenderer();
  if (r && !canDraw(t, r, t.state, lt, TILE)) return;
  const src = drawTile(t.state, lt);
  if (src) t.paint(src, lt);
  t.drawn = true;
  t.last = now;
}

// ---- Hero: a few showpiece presets, one after another

// Between them, photo slides: one of Edit's sample photos with an Edit look on it, moving (a video
// loop made ahead of time: js/hero-photos.js). Their ids in the lists start with "photo:".
const PHOTO = 'photo:';
const photoOf = (id) => (id.startsWith(PHOTO) ? heroPhoto(id.slice(PHOTO.length)) : null);
const slideName = (id) => photoOf(id)?.name || byId.get(id).name;
/** The presets with the photos (day or night ones) taking turns with them. */
function withPhotos(ids, day) {
  const photos = HERO_PHOTOS.filter((p) => !!p.day === day).map((p) => PHOTO + p.id);
  return ids.flatMap((id, i) => (photos[i] ? [id, photos[i]] : [id]));
}
// Day or night: the hero's backgrounds as light ones (and its words in ink), by a switch beside the dots.
const NIGHT_HERO = withPhotos(['storm-thunderhead', 'flame-opal-smoke', 'coast-heat-wave', 'flame-ember-signal', 'aura-neon-refraction'], false);
const DAY_HERO = withPhotos(['aqua-holo', 'butterfly-clip', 'holo-pearl', 'bubblegum', 'liquid-silver'].filter((id) => byId.has(id)), true);
const HERO = [...NIGHT_HERO];
// During a sale the hero shows warm black, crimson and gold ones instead (no photos then).
const SALE_HERO = ['hol-mulled-wine', 'molten-silk', 'ember-mirror', 'cosmic-molten-glow', 'hol-firework'].filter((id) => byId.has(id));
const saleHeroIds = () => (SALE_HERO.length >= 3 ? SALE_HERO : null);
// A sale already known about (this visit, or the last one): start in its look, before /api/deal answers.
const knownDeal = lastDeal();
if (knownDeal?.everyone && saleHeroIds()) HERO.splice(0, HERO.length, ...saleHeroIds());
const SLIDE_MS = 10000;
const HERO_SPEED = 0.6; // calmer than the presets' own pace
const heroEl = $('.hero');
const heroBg = $('#hero-bg');
const heroCanvas = $('#hero-canvas');
const heroVid = $('#hero-video');
const hero = { r: null, i: 0, state: null, photo: null, start: 0, last: 0, drawn: false, covered: false, fadeIn: false, dots: [] };
let heroReady;
const heroFirstFrame = new Promise((resolve) => (heroReady = resolve));

function setupHero() {
  try {
    hero.r = new Renderer(heroCanvas, { preserveDrawingBuffer: true });
  } catch {
    document.documentElement.classList.add('no-gl');
    return;
  }
  setHeroDots();
  $('#hero-now').hidden = false;
  setupHeroMode();
  showHero(0, true);
}

/** One dot for each background in the list (again when the list changes: day, night, a sale). */
function setHeroDots() {
  const dots = $('#hero-dots');
  dots.replaceChildren();
  hero.dots = HERO.map((id, i) => {
    const b = document.createElement('button');
    b.type = 'button';
    b.setAttribute('role', 'tab');
    b.setAttribute('aria-label', slideName(id));
    b.addEventListener('click', () => showHero(i));
    dots.append(b);
    return b;
  });
}

/** The switch between night and day backgrounds (kept for the next visit; not during a sale). */
function setupHeroMode() {
  const btn = $('#hero-mode');
  if (!btn || !DAY_HERO.length) {
    if (btn) btn.hidden = true;
    return;
  }
  const set = (day, show) => {
    if (document.documentElement.classList.contains('sale-on')) return;
    document.documentElement.classList.toggle('hero-day', day);
    btn.setAttribute('aria-pressed', String(day));
    btn.setAttribute('aria-label', day ? 'Night backgrounds' : 'Day backgrounds');
    HERO.splice(0, HERO.length, ...(day ? DAY_HERO : NIGHT_HERO));
    setHeroDots();
    if (show) showHero(0);
  };
  let day = false;
  try {
    day = localStorage.getItem('hl-hero-day') === '1';
  } catch { /* private mode */ }
  if (day && !knownDeal?.everyone) set(true, false);
  btn.addEventListener('click', () => {
    day = !document.documentElement.classList.contains('hero-day');
    try {
      localStorage.setItem('hl-hero-day', day ? '1' : '0');
    } catch { /* private mode */ }
    set(day, true);
  });
}


/** Show background i: the last frame stays underneath while the new one fades in over it. */
function showHero(i, first = false) {
  hero.i = (i + HERO.length) % HERO.length;
  const id = HERO[hero.i];
  const photo = photoOf(id);
  // From one live background to the next: the last frame stays underneath while the new one fades
  // in. (From a photo, the video fades out over the new one instead.)
  if (!first && hero.drawn && !hero.photo && !photo) {
    const prev = $('#hero-prev');
    prev.width = heroCanvas.width;
    prev.height = heroCanvas.height;
    prev.getContext('2d').drawImage(heroCanvas, 0, 0);
    heroBg.classList.add('swap');
  }
  hero.start = performance.now();
  hero.photo = photo;
  if (photo) {
    showHeroPhoto(photo);
  } else {
    hideHeroPhoto();
    hero.state = presetState(id);
    hero.drawn = false;
    hero.waiting = 0;
    hero.fadeIn = true;
  }
  $('#hero-label').textContent = photo ? `Made in Edit · ${photo.lookName}` : 'Live now';
  $('#hero-name').textContent = slideName(id);
  const open = $('#hero-open');
  open.href = photo ? heroEditLink(photo) : studioLink(id);
  open.firstChild.textContent = photo ? 'Try it in Edit ' : 'Open in the studio ';
  // "Start creating" opens the studio on the live background you are looking at (or saw last).
  const start = $('#hero-start');
  if (start && !photo) start.href = studioLink(id);
  hero.dots.forEach((d, j) => {
    d.setAttribute('aria-selected', String(j === hero.i));
    d.style.setProperty('--fill', j < hero.i ? 1 : 0);
  });
  // Meanwhile the next live one starts building its shaders, and the next photo's first frame
  // loads, so each change is smooth.
  if (!first) setTimeout(() => warmHero(hero.i + 1), 1500);
  wake();
}

/** Get background i ready: a live one's shaders, a photo's first frame. */
function warmHero(i) {
  const id = HERO[(i + HERO.length) % HERO.length];
  const photo = photoOf(id);
  if (photo) new Image().src = heroPoster(photo);
  else hero.r?.warm(presetState(id));
}

/** A photo slide: its video over the live background (which stops drawing meanwhile). */
let heroVidTimer = 0;
function showHeroPhoto(p) {
  if (!heroVid) return;
  clearTimeout(heroVidTimer);
  if (heroVid.dataset.id !== p.id) {
    heroVid.dataset.id = p.id;
    heroVid.poster = heroPoster(p);
    heroVid.src = heroVideo(p);
  }
  heroVid.currentTime = 0;
  heroBg.classList.add('photo');
  if (!reduced && !hero.covered) heroVid.play().catch(() => {});
}

function hideHeroPhoto() {
  if (!heroVid || !heroBg.classList.contains('photo')) return;
  heroBg.classList.remove('photo');
  // Stop it once it has faded out.
  clearTimeout(heroVidTimer);
  heroVidTimer = setTimeout(() => heroVid.pause(), 1600);
}

/** Render a full-screen background (`o`: the hero, or one of the big ones) at a resolution the device
    keeps up with; false if it isn't laid out, or its shaders aren't built yet. */
function renderFull(o, r, canvas, state, now, speed, offset, scale = 1) {
  const w = canvas.clientWidth || canvas.parentElement?.clientWidth || 0;
  const h = canvas.clientHeight || canvas.parentElement?.clientHeight || 0;
  if (w < 2 || h < 2) return false;
  let k = Math.min(1.5, window.devicePixelRatio || 1) * quality().heroScale * scale;
  k = Math.min(k, Math.sqrt(2.4e6 / (w * h)));
  const size = { width: Math.round(w * k), height: Math.round(h * k) };
  state.canvas.width = size.width;
  state.canvas.height = size.height;
  const t = loopTime(state, now, offset, speed);
  if (!canDraw(o, r, state, t, size)) return false;
  renderFrame(r, state, t, size);
  return true;
}

function drawHero(now) {
  if (!hero.r || !hero.state || hero.covered) return;
  if (hero.photo) return advanceHero(now);
  if (hero.drawn && now - hero.last < quality().heroMs) return advanceHero(now);
  try {
    if (!renderFull(hero, hero.r, heroCanvas, hero.state, now, HERO_SPEED, 0.1)) return;
  } catch (e) {
    console.warn('Hero render failed', e);
    hero.r = null;
    return;
  }
  heroBg.classList.add('live');
  if (!hero.drawn) {
    // Build the next background's shaders in the background (where the browser can), so it shows
    // at once. Only that one: building the versions with every feature made phones (and the first
    // visit, before the browser keeps built shaders) stutter.
    const r = hero.r;
    const next = HERO.slice(hero.i + 1).concat(HERO).find((x) => !photoOf(x));
    setTimeout(() => r?.warm(presetState(next)), 1200);
  }
  hero.drawn = true;
  hero.last = now;
  heroReady();
  if (hero.fadeIn) {
    hero.fadeIn = false;
    requestAnimationFrame(() => heroBg.classList.remove('swap'));
  }
  advanceHero(now);
}

/**
 * The headline's last word, filled with a live background: the word is drawn into a canvas laid
 * over it and the background kept only inside its letters. Without what it takes (letter spacing
 * on a canvas), the word keeps its moving gradient.
 */
const WORD_PRESET = 'holographic';
const WORD_PRESET_DAY = 'heat-map'; // (stronger, to stand on a light background)
function setupLiveWord() {
  const word = $('#hero-word');
  if (!word || reduced || !byId.has(WORD_PRESET)) return;
  const canvas = document.createElement('canvas');
  canvas.setAttribute('aria-hidden', 'true');
  const ctx = canvas.getContext('2d');
  if (!ctx || !('letterSpacing' in ctx)) return;
  // (Where the letters' baseline is: an empty box set on it.)
  const probe = document.createElement('i');
  probe.style.cssText = 'display:inline-block;width:0;height:0;vertical-align:baseline';
  const text = word.textContent;
  word.append(probe, canvas);
  let m = null;
  const lay = () => {
    const cs = getComputedStyle(word);
    const r = word.getBoundingClientRect();
    const size = parseFloat(cs.fontSize);
    if (r.width < 2 || !size) return;
    const pad = Math.ceil(size * 0.28);
    const k = Math.min(2, window.devicePixelRatio || 1);
    canvas.style.left = `${-pad}px`;
    canvas.style.top = `${-pad}px`;
    canvas.style.width = `${r.width + pad * 2}px`;
    canvas.style.height = `${r.height + pad * 2}px`;
    canvas.width = Math.round((r.width + pad * 2) * k);
    canvas.height = Math.round((r.height + pad * 2) * k);
    m = { k, x: (pad + parseFloat(cs.paddingLeft)) * k, y: (probe.getBoundingClientRect().top - r.top + pad) * k, font: `${cs.fontStyle} ${cs.fontWeight} ${size * k}px ${cs.fontFamily}`, spacing: `${(parseFloat(cs.letterSpacing) || 0) * k}px` };
  };
  lay();
  new ResizeObserver(lay).observe(word);
  document.fonts?.ready.then(lay);
  const day = () => document.documentElement.classList.contains('hero-day') && byId.has(WORD_PRESET_DAY);
  const t = live(word, day() ? WORD_PRESET_DAY : WORD_PRESET, {
    speed: 1.4,
    every: 50,
    paint: (src) => {
      if (!m) return;
      const w = canvas.width;
      const h = canvas.height;
      ctx.globalCompositeOperation = 'source-over';
      ctx.clearRect(0, 0, w, h);
      // (The background fills the word's box; then only what lies inside the letters is kept.)
      const s = Math.max(w / src.width, h / src.height);
      ctx.drawImage(src, (w - src.width * s) / 2, (h - src.height * s) / 2, src.width * s, src.height * s);
      ctx.globalCompositeOperation = 'destination-in';
      ctx.font = m.font;
      ctx.letterSpacing = m.spacing;
      ctx.textBaseline = 'alphabetic';
      ctx.fillStyle = '#000';
      ctx.fillText(text, m.x, m.y);
      word.classList.add('live');
    },
  });
  // (Day or night changes what fills it.)
  $('#hero-mode')?.addEventListener('click', () => setTimeout(() => t.setPreset(day() ? WORD_PRESET_DAY : WORD_PRESET), 0));
}

function advanceHero(now) {
  const fill = (now - hero.start) / SLIDE_MS;
  hero.dots[hero.i]?.style.setProperty('--fill', Math.min(1, fill));
  if (fill >= 1 && !reduced) showHero(hero.i + 1);
}

// ---- Large live backgrounds (the closing section, the Motion graphics card). Each has its own
// renderer, set up as it comes near, so it's as sharp as the hero.

const bigs = [];
function bigLive(section, canvas, id, { speed = 1, offset = 0 } = {}) {
  const b = { r: null, canvas, id, state: null, speed, offset, visible: false, drawn: false, last: 0 };
  watch(section, (v) => {
    b.visible = v;
    if (v && b.r === null) {
      try {
        b.r = new Renderer(canvas);
        b.state = presetState(id);
      } catch {
        b.r = false;
      }
    }
    wake();
  }, '600px');
  bigs.push(b);
  return b;
}
function drawBig(b, now) {
  if (b.drawn && now - b.last < quality().heroMs) return;
  try {
    if (!renderFull(b, b.r, b.canvas, b.state, now, b.speed, b.offset)) return;
  } catch (e) {
    console.warn('Render failed', e);
    b.r = false;
    return;
  }
  b.drawn = true;
  b.last = now;
  b.canvas.classList.add('live');
}

// ---- The animation loop (idle while nothing is on screen)

let raf = 0;
let wasBusy = false;
function wake() {
  if (!raf) raf = requestAnimationFrame(tick);
}
function tick(now) {
  raf = 0;
  if (!wasBusy) perf.last = 0; // the first frame after a pause isn't a slow frame
  let busy = false;
  if (hero.r && hero.state && !hero.covered) {
    drawHero(now);
    busy = !reduced || (!hero.photo && !hero.drawn);
  }
  for (const b of bigs) {
    if (!b.r || !b.visible) continue;
    drawBig(b, now);
    busy = busy || !reduced || !b.drawn;
  }
  for (const t of lives) {
    if (!t.visible || !t.active || !tileRenderer()) continue;
    if (reduced) {
      if (!t.drawn) renderLive(t, 4000);
      busy = busy || !t.drawn;
      continue;
    }
    busy = true;
    if (now - t.last >= Math.max(quality().tileMs, t.every)) renderLive(t, now);
  }
  if (busy) measure(now);
  wasBusy = busy;
  if (busy) wake();
}

// ---- Scroll: the hero sinks back as the page slides over it; nav and "How it works" follow

const nav = $('#nav');
const statsEl = $('.stats');
const howTrack = $('.how-track');
const pinned = matchMedia('(min-width: 1000px) and (min-height: 620px)');
let scrollQueued = false;
/**
 * Set a CSS variable, only when it changed: it's inherited, so writing it again (the hero's, with the
 * hero long gone from the screen) would restyle everything inside it on every frame of scrolling.
 */
const vars = new Map();
function setVar(el, name, v) {
  let m = vars.get(el);
  if (!m) vars.set(el, (m = {}));
  if (m[name] === v) return;
  m[name] = v;
  el.style.setProperty(name, v);
}
function onScroll() {
  scrollQueued = false;
  // Measured first, written after: a measurement after a change makes the browser lay out at once.
  const stats = reduced ? null : statsEl.getBoundingClientRect();
  const track = pinned.matches ? howTrack.getBoundingClientRect() : null;
  const hp = clamp(scrollY / innerHeight, 0, 1);
  if (!reduced) setVar(heroEl, '--hp', hp.toFixed(3));
  nav.classList.toggle('scrolled', scrollY > 24);
  const covered = hp >= 0.995;
  if (covered !== hero.covered) {
    hero.covered = covered;
    if (hero.photo && heroVid && !reduced) covered ? heroVid.pause() : heroVid.play().catch(() => {});
    wake();
  }
  if (stats) setVar(statsEl, '--sx', clamp((innerHeight - stats.top) / (innerHeight + stats.height), 0, 1).toFixed(4));
  if (track) howScroll(track);
}
addEventListener('scroll', () => {
  if (!scrollQueued) {
    scrollQueued = true;
    requestAnimationFrame(onScroll);
  }
}, { passive: true });
addEventListener('resize', onScroll);

// Mobile menu
$('#nav-menu').addEventListener('click', () => {
  const open = nav.classList.toggle('open');
  $('#nav-menu').setAttribute('aria-expanded', String(open));
});
$$('#nav-links a').forEach((a) => a.addEventListener('click', () => {
  nav.classList.remove('open');
  $('#nav-menu').setAttribute('aria-expanded', 'false');
}));

// ---- Hueloop as an app: "Get the app" (menu, FAQ, footer) where this browser can add it

function setupApp() {
  const links = $$('[data-get-app]');
  const sync = (ok) => links.forEach((a) => (a.hidden = !ok));
  links.forEach((a) => ['pointerenter', 'focus', 'touchstart'].forEach((ev) => a.addEventListener(ev, () => prepare().catch(() => {}), { passive: true, once: true })));
  links.forEach((a) => a.addEventListener('click', (e) => {
    e.preventDefault();
    install();
  }));
  sync(canInstall());
  onInstallChange(sync);
  offerBanner();
}

// ---- On a phone: backgrounds to tap right under the hero (each opens in the studio, upright),
// and the features cut to four until "Show all features".
const TAP_PICKS = ['analog-pink-toner', 'lx-neon-rain', 'paper-lavender-dream', 'aura-phantom-arc', 'grunge-sunset-spray', 'lx-gold-sparkler'];

function setupPhone() {
  const grid = $('#tap-grid');
  if (grid) {
    grid.replaceChildren(...TAP_PICKS.map((id) => SCENE_PRESETS.find((p) => p.id === id)).filter((p) => p && staticThumb(p)).map((p) => {
      const a = document.createElement('a');
      a.href = `/studio?preset=${encodeURIComponent(p.id)}&motion&from=homepick`;
      const img = document.createElement('img');
      img.src = staticThumb(p);
      img.alt = '';
      img.loading = 'lazy';
      const name = document.createElement('span');
      name.textContent = p.name;
      a.append(img, name);
      a.addEventListener('click', () => track('home_pick'));
      return a;
    }));
  }
  const more = $('#bento-more');
  const bento = $('.bento');
  if (more && bento) {
    more.textContent = `Show all ${bento.querySelectorAll(':scope > .tile').length} features`;
    more.addEventListener('click', () => bento.classList.add('all'));
  }
  // The people it's for are a row to swipe on a phone: cards off to the side show as they are.
  if (window.matchMedia('(max-width: 640px)').matches) $$('.persona').forEach((el) => el.classList.add('in'));
  for (const a of $$('[data-track]')) a.addEventListener('click', () => track(a.dataset.track));
}

// ---- Reveal on scroll, with a small stagger inside each group

function setupReveal() {
  for (const group of ['.stats', '.bento', '.personas', '.road', '.plans', '.faq-list']) {
    $$(`${group} > .reveal`).forEach((el, i) => el.style.setProperty('--d', `${Math.min(i, 8) * 0.07}s`));
  }
  if (reduced) {
    $$('.reveal').forEach((el) => el.classList.add('in'));
    return;
  }
  const io = new IntersectionObserver((entries) => {
    for (const e of entries) {
      if (!e.isIntersecting) continue;
      e.target.classList.add('in');
      io.unobserve(e.target);
      $$('[data-count]', e.target).concat(e.target.matches('[data-count]') ? [e.target] : []).forEach(countUp);
    }
  }, { rootMargin: '0px 0px -8% 0px', threshold: 0.12 });
  $$('.reveal').forEach((el) => io.observe(el));
}

/**
 * Sections away from the screen hold their decorations still (css: .away). Their endless animations
 * (shines, rings, moving keys, the marquee) otherwise run for the whole visit, seen or not, and the
 * browser restyles every one of them on each frame, also while scrolling somewhere else.
 */
function setupAway() {
  if (!('IntersectionObserver' in window)) return;
  const io = new IntersectionObserver((entries) => {
    for (const e of entries) e.target.classList.toggle('away', !e.isIntersecting);
  }, { rootMargin: '160px 0px' });
  $$('main section, .footer').filter((el) => !el.parentElement.closest('section')).forEach((el) => io.observe(el));
}

function countUp(el) {
  const to = Number(el.dataset.count);
  if (!to || reduced) return;
  const t0 = performance.now();
  const step = (now) => {
    const p = clamp((now - t0) / 1300, 0, 1);
    el.textContent = String(Math.round(to * (1 - (1 - p) ** 3)));
    if (p < 1) requestAnimationFrame(step);
  };
  requestAnimationFrame(step);
}

// ---- How it works: five steps. On large screens the section is pinned and scrolling moves
// through the steps; on small screens each step has its own box.

const steps = $$('.step');
const scenes = $$('.scene');
const how = { active: -1, stageVisible: false, sceneVisible: scenes.map(() => false), controllers: [] };

function howScroll(r = howTrack.getBoundingClientRect()) {
  if (!pinned.matches) return;
  const total = Math.max(1, r.height - innerHeight);
  const p = clamp(-r.top / total, 0, 0.9999);
  const i = Math.floor(p * steps.length);
  const sp = p * steps.length - i;
  steps.forEach((s, j) => setVar(s, '--sp', j < i ? '1' : j === i ? sp.toFixed(3) : '0'));
  setStep(i);
}

function setStep(i) {
  if (i === how.active) return;
  how.active = i;
  steps.forEach((s, j) => s.classList.toggle('on', j === i));
  scenes.forEach((s, j) => s.classList.toggle('on', j === i));
  syncScenes();
}

function syncScenes() {
  how.controllers.forEach((c, j) => {
    const on = pinned.matches ? how.stageVisible && how.active === j : how.sceneVisible[j];
    if (on !== c.on) {
      c.on = on;
      if (on) c.start();
      else c.stop();
    }
  });
}

function setupHow() {
  steps.forEach((s, i) => $('.step-btn', s).addEventListener('click', () => {
    if (!pinned.matches) return;
    const top = howTrack.getBoundingClientRect().top + scrollY;
    const total = howTrack.offsetHeight - innerHeight;
    scrollTo({ top: top + total * ((i + 0.35) / steps.length), behavior: reduced ? 'auto' : 'smooth' });
  }));
  watch($('#how-stage'), (v) => {
    how.stageVisible = v;
    syncScenes();
  });
  // On phones each box starts once most of it is on screen, so its opening is seen.
  scenes.forEach((s, i) => watch(s, (v) => {
    how.sceneVisible[i] = v;
    syncScenes();
  }, '0px', 0.6));
  how.controllers = [pickScene(), tuneScene(), playScene(), postScene(), exportScene()];
  const onLayout = () => {
    if (pinned.matches) howScroll();
    else {
      how.active = -1;
      steps.forEach((s) => s.classList.add('on'));
      scenes.forEach((s) => s.classList.add('on'));
    }
    syncScenes();
  };
  pinned.addEventListener('change', onLayout);
  onLayout();
}

// Scene 1: a cursor picks presets from a grid; each one grows to fill the preview.
function pickScene() {
  // Free favorites and Pro presets, mixed.
  const PICKS = ['aura-rainbow-flare', 'chrome-ribbons', 'aurora-night', 'deep-spotlight', 'ring-of-fire', 'crimson-wave'];
  const scene = $('.scene-pick');
  const grid = $('#pick-grid');
  const liveEl = $('#pick-live');
  const liveCanvas = $('canvas', liveEl);
  const nameEl = $('.pick-name', liveEl);
  const cursor = $('#pick-cursor');
  nameEl.className = 'pick-name pill';
  const cells = PICKS.map((id) => {
    const cell = document.createElement('div');
    cell.className = 'pick-thumb';
    const c = document.createElement('canvas');
    c.width = 240;
    c.height = 150;
    const name = document.createElement('span');
    name.textContent = byId.get(id).name;
    cell.append(c, name);
    if (PRO_PRESETS.has(id)) {
      const pro = document.createElement('b');
      pro.className = 'card-pro';
      pro.textContent = 'PRO';
      cell.append(pro);
    }
    grid.append(cell);
    return { id, cell, canvas: c };
  });
  const tile = live(liveEl, PICKS[0], { paint: cover(liveCanvas), active: false });
  const run = { gen: 0, on: false };
  let painted = false;
  if (reduced) cursor.style.display = 'none';

  const rectIn = (el) => {
    const a = el.getBoundingClientRect();
    const b = scene.getBoundingClientRect();
    return { x: a.left - b.left, y: a.top - b.top, w: a.width, h: a.height, W: b.width, H: b.height };
  };
  const moveCursor = (x, y) => (cursor.style.transform = `translate(${x}px, ${y}px)`);
  const flipTo = (r) => (liveEl.style.transform = `translate(${r.x}px, ${r.y}px) scale(${r.w / r.W}, ${r.h / r.H})`);

  async function play(gen) {
    for (let k = 0; ; k++) {
      const { id, cell } = cells[k % cells.length];
      const r = rectIn(cell);
      moveCursor(r.x + r.w * 0.55, r.y + r.h * 0.5);
      if (!(await pause(run, gen, 950))) return;
      cell.classList.add('hot');
      cursor.classList.remove('tap');
      void cursor.offsetWidth;
      cursor.classList.add('tap');
      if (!(await pause(run, gen, 320))) return;
      tile.setPreset(id);
      nameEl.textContent = `${byId.get(id).name}${PRO_PRESETS.has(id) && !document.documentElement.classList.contains('is-pro') ? ' · Pro' : ''}`;
      liveEl.classList.remove('grow', 'back');
      flipTo(rectIn(cell));
      liveEl.classList.add('show');
      tile.active = true;
      wake();
      void liveEl.offsetWidth;
      liveEl.classList.add('grow');
      liveEl.style.transform = 'none';
      moveCursor(r.W * 0.9, r.H * 0.86);
      if (!(await pause(run, gen, 3000))) return;
      liveEl.classList.remove('grow');
      liveEl.classList.add('back');
      flipTo(rectIn(cell));
      if (!(await pause(run, gen, 650))) return;
      liveEl.classList.remove('show', 'back');
      tile.active = false;
      cell.classList.remove('hot');
    }
  }
  return {
    on: false,
    start() {
      if (!painted) {
        cells.forEach((c) => paintThumb(c.canvas, c.id));
        painted = true;
      }
      if (!tileRenderer() || reduced) return;
      const r = rectIn(grid);
      moveCursor(r.x + r.w * 0.5, r.y + r.h * 0.5);
      run.gen++;
      play(run.gen);
    },
    stop() {
      run.gen++;
      tile.active = false;
      liveEl.classList.remove('show', 'grow', 'back');
      cells.forEach((c) => c.cell.classList.remove('hot'));
    },
  };
}

// Scene 2: a light's curve is dragged into new shapes, then the colors sweep through the moods.
function tuneScene() {
  const scene = $('.scene-tune');
  const paint = cover($('.scene-canvas', scene));
  const tabs = $$('.tune-tabs span', scene);
  const run = { gen: 0 };

  // Colors: every hue turns together while warp and grain move.
  const COLOR_ID = 'aurora';
  const base = presetState(COLOR_ID);
  const shift = hueShifter(base);
  const MOODS = [38, 85, 148, 195, 252, 298, 350];
  const dots = MOODS.map((h) => {
    const i = document.createElement('i');
    i.style.background = `oklch(0.72 0.16 ${h})`;
    $('#tune-swatches').append(i);
    return i;
  });
  const warpEl = $('#tune-warp');
  const grainEl = $('#tune-grain');
  let lit = -1;
  function colors(state, now) {
    const t = now / 1000;
    const delta = (((now - phase.start) / 1000) * 75) % 360;
    shift.apply(state, delta);
    const wv = 0.5 + 0.5 * Math.sin(t * 0.9);
    const gv = 0.5 + 0.5 * Math.sin(t * 0.63 + 1.3);
    state.distort.warp = base.distort.warp * (0.45 + 1.1 * wv);
    state.effects.grain = 0.03 + 0.32 * gv;
    warpEl.style.setProperty('--v', wv.toFixed(3));
    grainEl.style.setProperty('--v', gv.toFixed(3));
    const hue = (shift.hue + delta) % 360;
    const dist = (h) => Math.abs(((h - hue + 540) % 360) - 180);
    const best = MOODS.reduce((b, h, i) => (dist(h) < dist(MOODS[b]) ? i : b), 0);
    if (best !== lit) {
      dots[lit]?.classList.remove('on');
      dots[best].classList.add('on');
      lit = best;
    }
  }

  // Curves: Comet Light's path, with one point dragged around by a cursor.
  const CURVE_ID = 'comet-light';
  const svg = $('#curve-edit');
  const pathEl = $('.ce-path', svg);
  const cursor = $('#tune-cursor');
  const start = presetState(CURVE_ID).elements[0].points;
  const handles = start.map(() => {
    const c = document.createElementNS('http://www.w3.org/2000/svg', 'circle');
    c.setAttribute('r', '6');
    $('.ce-handles', svg).append(c);
    return c;
  });
  /** The dashed path and its points, over the picture (720 × 450 view box). */
  function drawGuide(pts) {
    const px = pts.map(([x, y]) => [x * 720, y * 450]);
    handles.forEach((c, j) => {
      c.setAttribute('cx', px[j][0].toFixed(1));
      c.setAttribute('cy', px[j][1].toFixed(1));
    });
    pathEl.setAttribute('d', throughPoints(px));
  }
  drawGuide(start);
  const DRAG = 3;
  handles[DRAG].classList.add('hot');
  const ROUTE = [start[DRAG], [0.66, 0.2], [0.27, 0.3], [0.58, 0.58], start[DRAG]];
  const SEG = 1.9; // seconds per move, including a short rest at the end
  const smooth = (x) => x * x * (3 - 2 * x);
  function curves(state, now) {
    const k = (now - phase.start) / 1000 / SEG;
    const i = Math.floor(k) % (ROUTE.length - 1);
    const f = smooth(clamp((k % 1) * 1.3, 0, 1));
    const [a, b] = [ROUTE[i], ROUTE[i + 1]];
    const pts = state.elements[0].points;
    pts[DRAG] = [a[0] + (b[0] - a[0]) * f, a[1] + (b[1] - a[1]) * f];
    drawGuide(pts);
    const r = scene.getBoundingClientRect();
    cursor.style.transform = `translate(${(pts[DRAG][0] * r.width).toFixed(1)}px, ${(pts[DRAG][1] * r.height).toFixed(1)}px)`;
  }

  const phase = { name: 'curves', start: 0 };
  const tile = live(scene, CURVE_ID, {
    active: false,
    paint,
    update: (state, now) => (phase.name === 'colors' ? colors(state, now) : curves(state, now)),
  });
  function setPhase(name) {
    phase.name = name;
    phase.start = performance.now();
    tile.setPreset(name === 'colors' ? COLOR_ID : CURVE_ID);
    scene.classList.toggle('curves', name === 'curves');
    tabs.forEach((t) => t.classList.toggle('on', t.dataset.tab === name));
  }
  async function play(gen) {
    for (;;) {
      for (const [name, ms] of [['curves', 7600], ['colors', 3800]]) {
        setPhase(name);
        scene.classList.remove('fading');
        if (!(await pause(run, gen, ms))) return;
        scene.classList.add('fading');
        if (!(await pause(run, gen, 500))) return;
      }
    }
  }
  return {
    on: false,
    start() {
      tile.active = true;
      wake();
      run.gen++;
      if (!reduced) play(run.gen);
    },
    stop() {
      tile.active = false;
      run.gen++;
      scene.classList.remove('fading');
    },
  };
}

/** A smooth SVG path through points (Catmull-Rom). */
function throughPoints(p) {
  const f = (v) => v.toFixed(1);
  let d = `M${f(p[0][0])} ${f(p[0][1])}`;
  for (let i = 0; i < p.length - 1; i++) {
    const [p0, p1, p2, p3] = [p[i - 1] || p[i], p[i], p[i + 1], p[i + 2] || p[i + 1]];
    d += ` C${f(p1[0] + (p2[0] - p0[0]) / 6)} ${f(p1[1] + (p2[1] - p0[1]) / 6)} ${f(p2[0] - (p3[0] - p1[0]) / 6)} ${f(p2[1] - (p3[1] - p1[1]) / 6)} ${f(p2[0])} ${f(p2[1])}`;
  }
  return d;
}

// Scene 3: real keyframes. Teal Eclipse's beam turns and changes color and its lens grows, on a
// timeline with a lane for each setting; the loop is seamless.
function playScene() {
  const scene = $('.scene-play');
  const paint = cover($('.scene-canvas', scene));
  const LANES = [
    { path: 'shape.angle', label: 'Beam angle', keys: [[0, 30], [0.5, 76], [1, 30]] },
    { path: 'gradient.stops.4.color', label: 'Beam color', keys: [[0, '#ff8a3a'], [0.34, '#ff4fd8'], [0.67, '#5fe0ff'], [1, '#ff8a3a']] },
    { path: 'elements.0.size', label: 'Lens size', keys: [[0, 0.12], [0.5, 0.2], [1, 0.12]] },
  ];
  const EDGE = [[0, '#e2451a'], [0.34, '#a3208f'], [0.67, '#1a7fa8'], [1, '#e2451a']];
  const toKeys = (keys) => keys.map(([t, v]) => ({ t, v, ease: 'smooth' }));
  const tracks = normalizeTracks([
    ...LANES.map((l) => ({ path: l.path, label: l.label, keys: toKeys(l.keys) })),
    { path: 'gradient.stops.3.color', keys: toKeys(EDGE) },
    { path: 'gradient.stops.5.color', keys: toKeys(EDGE) },
  ]);
  const lanesEl = $('#tl-lanes');
  const head = $('#tl-head');
  const colorDot = document.createElement('i');
  const kfs = [];
  for (const l of LANES) {
    const lane = document.createElement('div');
    lane.className = 'lane';
    const name = document.createElement('span');
    name.className = 'lane-name';
    const dot = l.path.endsWith('color') ? colorDot : document.createElement('i');
    dot.className = 'lane-dot';
    name.append(dot, l.label);
    const track = document.createElement('div');
    track.className = 'lane-track';
    for (const [t] of l.keys) {
      const k = document.createElement('i');
      k.className = 'kf';
      k.style.left = `${t * 100}%`;
      track.append(k);
      kfs.push([k, t]);
    }
    lane.append(name, track);
    lanesEl.insertBefore(lane, head);
  }
  const time = $('#tl-time');
  const loopEl = $('#tl-loop');
  const loopPill = loopEl.parentElement;
  let loops = 1;
  let prev = 0;
  const tile = live(scene, 'teal-eclipse', {
    active: false,
    prepare(state) {
      state.tracks = tracks;
      state.anim.duration = 8;
      // Only the keyframes move it: no floating lens or swaying beam.
      state.anim.sway = 0;
      state.elements[0].floatX = 0;
      state.elements[0].floatY = 0;
      return state;
    },
    paint(src, t) {
      paint(src);
      lanesEl.style.setProperty('--t', t.toFixed(4));
      time.textContent = `${(t * tile.state.anim.duration).toFixed(1).padStart(4, '0')} s`;
      kfs.forEach(([k, at]) => k.classList.toggle('lit', Math.abs(t - at) < 0.035 || Math.abs(t - at) > 0.965));
      colorDot.style.background = animate(tile.state, t).gradient.stops[4].color;
      if (t < prev - 0.5) {
        loopEl.textContent = String(++loops);
        loopPill.classList.remove('tick');
        void loopPill.offsetWidth;
        loopPill.classList.add('tick');
      }
      prev = t;
    },
  });
  $('#tl-end').textContent = `${tile.state.anim.duration.toFixed(1)} s`;
  return { on: false, start: () => { tile.active = true; wake(); }, stop: () => { tile.active = false; } };
}

// Scene 4: a post in Layouts. 3D letters on a sunlit wall get deeper, other templates are picked,
// and the page turns into a story and a square. The walls are stills of shadow presets and the
// words are the page's own, so this scene costs no rendering at all.
const el = (tag, cls = '', text = '') => {
  const e = document.createElement(tag);
  if (cls) e.className = cls;
  if (text) e.textContent = text;
  return e;
};
const POST_LOOKS = [
  { wall: 'palm-grid', cls: 'pw-wall-letters', words: ['Because'], depth: 0.1, side: '#141519' },
  { wall: 'window-light', cls: 'pw-paper', label: 'Sunday notes', words: ['Slow', 'mornings'], depth: 0.35, side: '#d6d0c6' },
  { wall: 'golden-palms', cls: 'pw-floating', words: ['Hello', 'summer'], depth: 0 },
];
/**
 * Letters standing off the wall: their sides stacked away from the light, then their shadow.
 * Always the same number of layers, so a change of depth is a smooth CSS transition.
 */
function letters3d(look, depth) {
  const at = (x, y) => `${x.toFixed(4)}em ${y.toFixed(4)}em`;
  const d = depth * 0.1;
  const layers = [];
  for (let i = 1; i <= 8; i++) layers.push(`${at((d * i * 0.84) / 8, (d * i) / 8)} 0 ${look.side || 'transparent'}`);
  if (look.side) layers.push(`${at(d * 0.84 + 0.012, d + 0.015)} 0.03em rgba(0, 0, 0, 0.34)`, `${at(d * 0.84 + 0.05, d + 0.06)} 0.1em rgba(0, 0, 0, 0.2)`);
  else layers.push(`${at(0.02, 0.025)} 0.02em rgba(60, 20, 0, 0.28)`, `${at(0.12, 0.15)} 0.14em rgba(60, 20, 0, 0.22)`);
  return layers.join(', ');
}
function postWords(look) {
  const w = el('div', `pw-words ${look.cls}`);
  if (look.label) w.append(el('small', '', look.label));
  const b = el('b');
  look.words.forEach((t, i) => b.append(...(i ? [el('br'), t] : [t])));
  b.style.textShadow = letters3d(look, look.depth);
  w.append(b);
  return w;
}
function postScene() {
  const scene = $('.scene-post');
  const rail = $('#post-rail');
  const board = $('#post-board');
  const page = $('#post-page');
  const cursor = $('#post-cursor');
  const fmts = $$('#post-fmts span');
  const knob = $('#post-depth');
  const RATIO = { post: 4 / 5, story: 9 / 16, square: 1 };
  const walls = POST_LOOKS.map(() => el('img', 'pw-wall'));
  const blocks = POST_LOOKS.map(postWords);
  page.append(...walls, ...blocks);
  const minis = POST_LOOKS.map((look) => {
    const m = el('div', 'post-mini');
    const img = el('img', 'pw-wall on');
    const w = postWords(look);
    w.classList.add('on');
    m.append(img, w);
    rail.append(m);
    return m;
  });
  const run = { gen: 0 };
  let look = 0;
  let fmt = 'post';
  let loaded = false;
  if (reduced) cursor.style.display = 'none';

  function load() {
    loaded = true;
    POST_LOOKS.forEach((l, i) => {
      walls[i].src = `/samples/wall-${l.wall}.webp`;
      $('img', minis[i]).src = walls[i].src;
    });
    // Only the letters these words need, from the fonts of the Layouts text styles.
    const text = [...new Set(POST_LOOKS.flatMap((l) => l.words).join(''))].join('');
    const link = el('link');
    link.rel = 'stylesheet';
    link.href = `https://fonts.googleapis.com/css2?family=Nunito:wght@900&family=Fraunces:wght@800&family=DM+Serif+Display&display=swap&text=${encodeURIComponent(text)}`;
    document.head.append(link);
  }
  function setLook(i) {
    look = i;
    walls.forEach((w, j) => w.classList.toggle('on', j === i));
    blocks.forEach((b, j) => b.classList.toggle('on', j === i));
    minis.forEach((m, j) => m.classList.toggle('picked', j === i));
    setDepth(POST_LOOKS[i].depth);
  }
  function setDepth(v) {
    knob.style.setProperty('--v', v);
    $('b', blocks[look]).style.textShadow = letters3d(POST_LOOKS[look], v);
  }
  function setFormat(f) {
    fmt = f;
    const r = board.getBoundingClientRect();
    let hh = r.height * 0.96;
    let w = hh * RATIO[f];
    if (w > r.width * 0.96) {
      w = r.width * 0.96;
      hh = w / RATIO[f];
    }
    page.style.width = `${Math.round(w)}px`;
    page.style.height = `${Math.round(hh)}px`;
    fmts.forEach((s) => s.classList.toggle('on', s.dataset.f === f));
  }
  addEventListener('resize', () => loaded && setFormat(fmt));

  const shown = (e) => e.offsetParent !== null;
  const rectIn = (e) => {
    const a = e.getBoundingClientRect();
    const b = scene.getBoundingClientRect();
    return { x: a.left - b.left, y: a.top - b.top, w: a.width, h: a.height };
  };
  const moveCursor = (x, y) => (cursor.style.transform = `translate(${x}px, ${y}px)`);
  // Point at something and click it (things hidden on small screens are clicked unseen).
  async function tap(gen, target) {
    if (shown(target)) {
      const r = rectIn(target);
      moveCursor(r.x + r.w * 0.6, r.y + r.h * 0.55);
      if (!(await pause(run, gen, 950))) return false;
      target.classList.add('hot');
      cursor.classList.remove('tap');
      void cursor.offsetWidth;
      cursor.classList.add('tap');
      setTimeout(() => target.classList.remove('hot'), 380);
    }
    return pause(run, gen, 250);
  }
  // Drag the 3D depth slider: the letters come off the wall. The cursor, the slider and the
  // letters' sides all move by CSS transitions of the same length.
  async function deepen(gen, from, to) {
    const r = rectIn(knob.parentElement);
    const at = (v) => shown(knob) && moveCursor(r.x + r.w * v - 4, r.y + r.h / 2 - 4);
    at(from);
    if (!(await pause(run, gen, 950))) return false;
    scene.classList.add('deepen');
    at(to);
    setDepth(to);
    const ok = await pause(run, gen, 1400);
    scene.classList.remove('deepen');
    return ok;
  }
  async function play(gen) {
    for (;;) {
      setLook(0);
      setFormat('post');
      if (!(await pause(run, gen, 1100))) return;
      if (!(await deepen(gen, 0.1, 0.6))) return;
      if (!(await pause(run, gen, 900))) return;
      const steps = [[minis[1], () => setLook(1)], [fmts[1], () => setFormat('story')], [minis[2], () => setLook(2)], [fmts[2], () => setFormat('square')]];
      for (const [target, act] of steps) {
        if (!(await tap(gen, target))) return;
        act();
        if (!(await pause(run, gen, 1700))) return;
      }
      if (!(await tap(gen, minis[0]))) return;
    }
  }
  return {
    on: false,
    start() {
      if (!loaded) load();
      run.gen++;
      if (reduced) {
        setLook(0);
        setFormat('post');
        setDepth(0.6);
        return;
      }
      const r = rectIn(board);
      moveCursor(r.x + r.w * 0.7, r.y + r.h * 0.8);
      play(run.gen);
    },
    stop() {
      run.gen++;
    },
  };
}

// Scene 5: a cinematic eclipse on a laptop that opens and a phone that rises, while the exports
// finish one by one.
function exportScene() {
  const scene = $('.scene-export');
  const laptop = cover($('.laptop canvas', scene));
  const phoneCanvas = $('.phone canvas', scene);
  const phone = phoneCanvas.getContext('2d');
  const rows = $$('#export-list li');
  const tile = live(scene, 'eclipse', {
    active: false,
    speed: 0.7,
    paint(src) {
      laptop(src);
      // The phone shows the middle of the frame.
      const sw = (src.height * phoneCanvas.width) / phoneCanvas.height;
      phone.drawImage(src, (src.width - sw) / 2, 0, sw, src.height, 0, 0, phoneCanvas.width, phoneCanvas.height);
    },
  });
  const run = { gen: 0 };
  const reset = () => rows.forEach((r) => {
    r.classList.remove('on', 'done');
    $('.ex-bar i', r).style.transition = 'none';
    r.style.setProperty('--p', 0);
  });
  async function play(gen) {
    // Wait for the lid to open.
    if (!(await pause(run, gen, 2200))) return;
    for (;;) {
      for (const r of rows) {
        r.classList.add('on');
        $('.ex-bar i', r).style.transition = 'width 1.2s cubic-bezier(0.4, 0, 0.2, 1)';
        r.style.setProperty('--p', 1);
        if (!(await pause(run, gen, 1250))) return;
        r.classList.remove('on');
        r.classList.add('done');
      }
      if (!(await pause(run, gen, 2400))) return;
      reset();
      if (!(await pause(run, gen, 500))) return;
    }
  }
  return {
    on: false,
    start() {
      tile.active = true;
      wake();
      run.gen++;
      reset();
      scene.classList.remove('opened');
      void scene.offsetWidth;
      if (reduced) {
        scene.classList.add('opened');
        rows.forEach((r) => r.classList.add('done'));
        return;
      }
      requestAnimationFrame(() => scene.classList.add('opened'));
      play(run.gen);
    },
    stop() {
      tile.active = false;
      run.gen++;
      scene.classList.remove('opened');
    },
  };
}

// ---- Features: a live tile, and code that types itself

// Layouts: a story, a post and a thumbnail (pictures of real templates) on a sunlit wall that
// moves, trading their templates every few seconds.
function setupPostsTile() {
  const fan = $('#posts-fan');
  if (!fan) return;
  if (byId.has('window-light')) live($('#feature-posts'), 'window-light', { paint: cover($('#feature-posts')), speed: 0.6 });
  const SETS = [
    ['ig-story-shadow-word', 'ig-post-paper-letters', 'yt-thumb-big-number'],
    ['ig-story-announce', 'ig-post-big-quote', 'yt-thumb-wd-big-date'],
    ['ig-story-paper-letters', 'ig-post-shadow-word', 'yt-thumb-minimal'],
  ];
  const cards = ['pf-story', 'pf-post', 'pf-wide'].map((cls, j) => {
    const f = el('figure', `pf ${cls}`);
    const imgs = SETS.map((set) => {
      const img = el('img');
      img.alt = '';
      img.decoding = 'async';
      img.dataset.src = `/templates/img/${set[j]}.webp`;
      f.append(img);
      return img;
    });
    fan.append(f);
    return imgs;
  });
  let k = 0;
  let timer = 0;
  let loaded = false;
  const show = (n) => cards.forEach((imgs, j) => setTimeout(() => imgs.forEach((img, q) => img.classList.toggle('on', q === n)), j * 380));
  watch(fan, (v) => {
    clearInterval(timer);
    if (!v) return;
    if (!loaded) {
      loaded = true;
      cards.flat().forEach((img) => (img.src = img.dataset.src));
      show(k);
    }
    if (!reduced) timer = setInterval(() => show((k = (k + 1) % SETS.length)), 3800);
  }, '100px');
}

function setupFeatures() {
  live($('#feature-canvas'), 'liquid-prism', { paint: cover($('#feature-canvas')), speed: 0.3 });
  setupPostsTile();
  // The 3D tile keeps its object to the right of the words.
  if (byId.has('gem-light')) {
    live($('#feature-3d'), 'gem-light', {
      paint: cover($('#feature-3d')), speed: 0.5,
      prepare: (st) => {
        st.elements.forEach((el) => (el.x = 0.72));
        st.shape.cx = 0.72;
        return st;
      },
    });
  }

  const SNIPPETS = [
    ['CSS', '.hero {\n  background:\n    radial-gradient(at 22% 30%, #7c5cff 0, transparent 55%),\n    radial-gradient(at 80% 70%, #ff5e8a 0, transparent 50%),\n    #0b0b12;\n}'],
    ['Tailwind', '<div class="min-h-screen bg-[#0b0b12]\n  bg-[radial-gradient(at_22%_30%,#7c5cff,transparent_55%),\n      radial-gradient(at_80%_70%,#ff5e8a,transparent_50%)]">\n</div>'],
    ['React', 'export function Backdrop() {\n  return <HueloopBackground preset="aurora" loop />;\n}'],
    ['SwiftUI', 'MeshGradient(width: 2, height: 2, points: points,\n  colors: [.indigo, .purple, .pink, .black])\n  .ignoresSafeArea()'],
    ['Flutter', 'DecoratedBox(\n  decoration: BoxDecoration(\n    gradient: RadialGradient(\n      colors: [Color(0xFF7C5CFF), Color(0xFF0B0B12)]),\n  ),\n)'],
    ['SVG', '<svg viewBox="0 0 1920 1080">\n  <radialGradient id="a" cx=".22" cy=".3">\n    <stop stop-color="#7c5cff"/>\n  </radialGradient>\n</svg>'],
    ['AI prompt', 'Abstract background, violet and rose light blooming\non deep black, soft film grain, 16:9, ultra detailed'],
  ];
  const pre = $('#code-typing');
  const tabs = $$('.code-tabs span');
  const run = { gen: 0 };
  async function type(gen) {
    for (let k = 0; ; k = (k + 1) % SNIPPETS.length) {
      const [label, text] = SNIPPETS[k];
      tabs.forEach((t) => t.classList.toggle('on', t.textContent === label));
      for (let n = 0; n <= text.length; n += 2) {
        pre.textContent = text.slice(0, n);
        if (!(await pause(run, gen, 22))) return;
      }
      if (!(await pause(run, gen, 2400))) return;
    }
  }
  if (!reduced) watch(pre, (v) => {
    run.gen++;
    if (v) type(run.gen);
  });

  // Roadmap: a prompt that types itself.
  const PROMPTS = ['calm blue aurora with rising sparkles', 'warm sunset glass with soft grain', 'neon city rain in purple and teal', 'black chrome ribbons in slow motion'];
  const out = $('#prompt-typing');
  const run2 = { gen: 0 };
  async function prompt(gen) {
    for (let k = 0; ; k = (k + 1) % PROMPTS.length) {
      const text = PROMPTS[k];
      for (let n = 0; n <= text.length; n++) {
        out.textContent = text.slice(0, n);
        if (!(await pause(run2, gen, 45))) return;
      }
      if (!(await pause(run2, gen, 1800))) return;
      for (let n = text.length; n >= 0; n -= 2) {
        out.textContent = text.slice(0, n);
        if (!(await pause(run2, gen, 18))) return;
      }
    }
  }
  if (!reduced) watch(out, (v) => {
    run2.gen++;
    if (v) prompt(run2.gen);
  });
}

// ---- Templates gallery

const FEATURED = [
  'voice-orb', 'dusk-lens', 'spectrum-eclipse', 'wave-sphere', 'aura-phantom-arc', 'kaleido-bloom', 'black-hole', 'liquid-chrome', 'aurora-night', 'candy-swirl',
  'ring-of-fire', 'teal-eclipse', 'lava', 'aura-iris-halo', 'sparko', 'blue-satin', 'prism-leak',
  'rainbow-flame', 'molten-silk', 'particle-sphere', 'liquid-prism', 'chromatic-eclipse',
  'aura-galactic-bloom', 'aura-sakura', 'aura-rainbow-flare', 'aurora', 'aura-neon-rain', 'apple-magnify',
];
function setupGallery() {
  const order = [...FEATURED.filter((id) => byId.has(id)), ...SCENE_PRESETS.map((p) => p.id).filter((id) => !FEATURED.includes(id))];
  const gallery = $('#gallery');
  const more = $('#gallery-more');
  const filters = $('#filters');
  const phone = matchMedia('(max-width: 640px)').matches;
  const PAGE = phone ? 8 : 12;
  // On a phone the gallery opens on the new presets, newest first.
  const newest = NEW_PRESETS.map((p) => p.id);
  let filter = phone && newest.length ? 'new' : 'all';
  let shown = PAGE;
  const cards = new Map();
  const hoverCanvas = { el: null };
  const hover = live(gallery, order[0], { active: false, paint: (src) => hoverCanvas.el && cover(hoverCanvas.el)(src) });

  const SHOWN_FIRST = 19;
  const SHOWN_CATEGORIES = ['all', 'new', 'afterbloom', 'afterlight', 'newyear', 'halftone', 'storm', 'dune', 'coast', 'holiday', 'flame', 'blooms', 'linefield', 'dither', 'analog', 'grunge', 'sheets', 'paper', 'longexp', 'cosmic', 'fluted', 'lightgrid', 'relief', 'ambience', 'black', 'garden-haze', 'folds', 'sea', 'petals', 'terra', 'waves', 'ocean', 'ink', 'rust', 'crimson', 'earth', 'jewel', 'sorbet', 'coastal', 'cafe', 'autumn', 'botanical', 'neutrals', 'y2k', 'everyday', 'clean', '3d', 'neon', 'aura', 'horizon', 'rings', 'chromatic', 'space', 'glass', 'light', 'sparkle', 'thermal', 'moodboard'];
  const cats = PRESET_CATEGORIES.filter((c) => SHOWN_CATEGORIES.includes(c.id) && (c.id === 'all' || SCENE_PRESETS.some((p) => p.tags?.includes(c.id))));
  cats.forEach((c) => {
    const b = document.createElement('button');
    b.type = 'button';
    b.className = 'filter';
    b.textContent = c.label;
    groupArt(b, c.id);
    b.setAttribute('aria-pressed', String(c.id === filter));
    b.addEventListener('click', () => {
      filter = c.id;
      shown = PAGE;
      $$('.filter', filters).forEach((x) => x.setAttribute('aria-pressed', String(x === b)));
      render({ all: true });
    });
    if (filters.children.length >= SHOWN_FIRST) b.classList.add('later');
    filters.append(b);
  });
  // On a computer two rows of groups; the rest come with "More" (a phone scrolls them sideways).
  const later = cats.length - SHOWN_FIRST;
  if (later > 0) {
    const b = document.createElement('button');
    b.type = 'button';
    b.className = 'filter filter-more';
    b.textContent = `+${later} more`;
    b.setAttribute('aria-expanded', 'false');
    b.addEventListener('click', () => {
      const all = filters.classList.toggle('all');
      b.textContent = all ? 'Show fewer' : `+${later} more`;
      b.setAttribute('aria-expanded', String(all));
    });
    filters.append(b);
  }

  function card(id) {
    if (cards.has(id)) return cards.get(id);
    const p = byId.get(id);
    const a = document.createElement('a');
    a.className = 'card';
    a.href = studioLink(id);
    a.setAttribute('aria-label', `${p.name}: open in the studio`);
    const c = document.createElement('canvas');
    c.width = 480;
    c.height = 300;
    const name = document.createElement('span');
    name.className = 'card-name';
    name.textContent = p.name;
    const open = document.createElement('span');
    open.className = 'card-open';
    open.textContent = 'Open in studio →';
    a.append(c, name, open);
    if (PRO_PRESETS.has(id)) {
      const pro = document.createElement('span');
      pro.className = 'card-pro';
      pro.textContent = 'PRO';
      a.append(pro);
    }
    if (p.tags?.includes('new')) {
      const fresh = document.createElement('span');
      fresh.className = 'card-new';
      fresh.textContent = 'NEW';
      a.append(fresh);
    }
    let painted = false;
    watch(a, (v) => {
      if (v && !painted) {
        painted = true;
        paintThumb(c, id);
      }
    }, '300px');
    if (canHover && !reduced) {
      a.addEventListener('pointerenter', () => {
        if (!tileRenderer()) return;
        hover.setPreset(id);
        hoverCanvas.el = c;
        hover.active = true;
        wake();
      });
      a.addEventListener('pointerleave', () => {
        if (hoverCanvas.el !== c) return;
        hover.active = false;
        hoverCanvas.el = null;
        const t = thumbs.get(id);
        if (t) c.getContext('2d').drawImage(t, 0, 0, c.width, c.height);
      });
    }
    cards.set(id, a);
    return a;
  }

  function render(animate) {
    const list = filter === 'new' ? newest : order.filter((id) => filter === 'all' || byId.get(id).tags?.includes(filter));
    const visible = list.slice(0, shown);
    const before = new Set(gallery.children);
    gallery.replaceChildren(...visible.map(card));
    if (animate && !reduced) {
      let n = 0;
      for (const el of gallery.children) {
        if (before.has(el) && !animate.all) continue;
        el.classList.remove('enter');
        void el.offsetWidth;
        el.style.setProperty('--d', `${Math.min(n++, 11) * 0.05}s`);
        el.classList.add('enter');
      }
    }
    more.hidden = visible.length >= list.length;
  }
  more.addEventListener('click', () => {
    shown += PAGE;
    render({ all: false });
  });
  render(false);
  // The first cards come in with a stagger when the gallery scrolls into view.
  let entered = false;
  watch(gallery, (v) => {
    if (v && !entered) {
      entered = true;
      render({ all: true });
    }
  });
}

// ---- What's new: the latest presets playing on a stage (pick one, or let them take turns), and
// the changelog from js/whats-new.js: the latest release's highlights (its first items), the rest
// of it and the older releases behind Show more. The older releases open in a box of their own
// height that scrolls, so the section grows by about a screen, not by all of them.

const NEWS_PICKS = 5; // with the "+N more" tile, three even rows of two
const NEWS_HIGHLIGHTS = 6;
/** The page keeps each change to a line: its short text, or its first sentence. */
const firstSentence = (t) => (String(t).match(/^.*?[.!?](?=\s|$)/) || [t])[0];

/**
 * The What's new links (top bar, footer) open the What's New window, as in the studio, instead of
 * gliding down the whole page to the section (which drew every moving section on the way and
 * stuttered). Its code and styles load on the first click; the section stays where it is.
 */
function setupNewsDialog() {
  const links = [...document.querySelectorAll('a[href="#whats-new"]')];
  if (!links.length) return;
  let dialog = null;
  const byId = new Map(SCENE_PRESETS.map((p) => [p.id, p]));
  // Its code and styles start loading as the pointer comes over a link, so the click opens it at once.
  let ready = null;
  const prepare = () => {
    if (ready) return ready;
    const css = document.createElement('link');
    css.rel = 'stylesheet';
    css.href = '/css/whats-new.css';
    const loaded = new Promise((r) => {
      css.onload = r;
      css.onerror = r;
    });
    document.head.append(css);
    ready = Promise.all([import('./ui/whats-new-dialog.js'), loaded]);
    return ready;
  };
  async function open() {
    if (!dialog) {
      const [{ createWhatsNew }] = await prepare();
      dialog = createWhatsNew({
        thumb: (id) => staticThumb(byId.get(id)),
        name: (id) => byId.get(id)?.name || id,
        run: (a) => {
          if (a.type === 'preset' && byId.has(a.id)) location.href = `/studio?preset=${encodeURIComponent(a.id)}&motion`;
          else if (a.type === 'link') location.href = a.href;
          else location.href = '/studio';
        },
      });
      if (document.documentElement.dataset.theme === 'light') document.querySelector('.wn-backdrop')?.classList.add('light');
    }
    dialog.open();
  }
  links.forEach((a) => ['pointerenter', 'focus', 'touchstart'].forEach((ev) => a.addEventListener(ev, () => prepare().catch(() => {}), { passive: true, once: true })));
  links.forEach((a) => a.addEventListener('click', (e) => {
    if (e.metaKey || e.ctrlKey || e.shiftKey || e.button) return;
    e.preventDefault();
    open().catch(() => document.getElementById('whats-new')?.scrollIntoView({ block: 'start' }));
  }));
}

async function setupNews() {
  const stage = $('#news-canvas');
  const picksEl = $('#news-picks');
  const list = $('#news-list');
  if (!stage || !list) return;
  // (The release notes are long: they come once the top of the page is up.)
  const { RELEASES, formatDate } = await import('./whats-new.js');
  const ids = (RELEASES.find((r) => r.items.some((it) => it.presets?.length))?.items.find((it) => it.presets?.length)?.presets || []).filter((id) => byId.has(id)).slice(0, NEWS_PICKS);
  const nameEl = $('#news-name');
  const openEl = $('#news-open');
  let current = 0;
  let timer = 0;
  const player = ids.length ? live(stage, ids[0], { paint: cover(stage), speed: 0.7 }) : null;
  const picks = ids.map((id, i) => {
    const b = document.createElement('button');
    b.type = 'button';
    b.className = 'news-pick';
    b.setAttribute('role', 'tab');
    const c = document.createElement('canvas');
    c.width = 240;
    c.height = 150;
    const label = document.createElement('span');
    label.textContent = byId.get(id).name;
    b.append(c, label);
    b.addEventListener('click', () => {
      show(i);
      restart();
    });
    let painted = false;
    watch(b, (v) => {
      if (v && !painted) {
        painted = true;
        paintThumb(c, id);
      }
    }, '200px');
    picksEl.append(b);
    return b;
  });
  const fresh = SCENE_PRESETS.filter((p) => p.tags?.includes('new')).length;
  if (fresh > ids.length) {
    const all = document.createElement('a');
    all.className = 'news-pick news-all';
    all.href = '#templates';
    all.innerHTML = `<b>+${fresh - ids.length}</b><span>more new presets</span>`;
    all.addEventListener('click', () => $$('#filters .filter').find((b) => b.textContent === 'New')?.click());
    picksEl.append(all);
  }
  function show(i) {
    current = (i + ids.length) % ids.length;
    const id = ids[current];
    player?.setPreset(id);
    nameEl.textContent = byId.get(id).name;
    openEl.href = studioLink(id);
    picks.forEach((b, k) => {
      b.classList.toggle('on', k === current);
      b.setAttribute('aria-selected', String(k === current));
    });
    wake();
  }
  function restart() {
    clearInterval(timer);
    if (!reduced) timer = setInterval(() => show(current + 1), 7000);
  }
  if (ids.length) {
    show(0);
    watch(stage, (v) => (v ? restart() : clearInterval(timer)));
  }

  const extra = [];
  const archive = document.createElement('div');
  archive.className = 'news-archive';
  archive.tabIndex = 0;
  archive.setAttribute('role', 'region');
  archive.setAttribute('aria-label', 'Earlier updates');
  archive.hidden = true;
  const release = (r, ri) => {
    const rel = document.createElement('article');
    rel.className = `news-release${ri === 0 ? ' latest' : ''}`;
    const head = document.createElement('header');
    head.innerHTML = `<time datetime="${r.date}">${formatDate(r.date)}</time>${ri === 0 ? '<span class="news-latest">Latest</span>' : ''}`;
    const h3 = document.createElement('h3');
    h3.textContent = r.title;
    const grid = document.createElement('div');
    grid.className = 'news-items';
    r.items.forEach((it, k) => {
      const item = document.createElement('div');
      item.className = `news-item tone-${it.tone || 'violet'}`;
      if (ri === 0 && k >= NEWS_HIGHLIGHTS) {
        item.hidden = true;
        extra.push(item);
      }
      const ic = document.createElement('span');
      ic.className = 'news-icon';
      ic.append(icon(it.icon || 'sparkles', 18));
      const body = document.createElement('div');
      const t = document.createElement('h4');
      t.textContent = it.title;
      const d = document.createElement('p');
      d.textContent = it.short || firstSentence(it.text);
      body.append(t, d);
      item.append(ic, body);
      grid.append(item);
    });
    rel.append(head, h3, grid);
    return rel;
  };
  list.append(release(RELEASES[0], 0));
  if (RELEASES.length > 1) {
    list.append(archive);
    extra.push(archive);
  }
  const more = $('#news-more');
  more.hidden = !extra.length;
  more.addEventListener('click', () => {
    const open = more.getAttribute('aria-expanded') !== 'true';
    // The earlier ones (dozens) are made the first time they're asked for.
    if (open && !archive.children.length) archive.append(...RELEASES.slice(1).map((r, i) => release(r, i + 1)));
    extra.forEach((el) => (el.hidden = !open));
    more.setAttribute('aria-expanded', String(open));
    more.textContent = open ? 'Show less' : 'Show more';
    if (open) archive.scrollTop = 0;
    // Closing brings the section's top back into view if it went above the screen.
    else if (list.getBoundingClientRect().top < 0) list.scrollIntoView({ block: 'start', behavior: reduced ? 'auto' : 'smooth' });
  });
}

// ---- What's next: the Motion graphics card is drawn onto the page like a frame in a design tool
// (a cursor drags it out, with its size shown), then its content animates in like motion graphics.

/**
 * The composition in the motion graphics card: four UI scenes (a kinetic title, a message thread,
 * a Dynamic Island export and a lower third) play one after another, like clips on the timeline
 * under them. Runs only while the card is on screen.
 */
function mographReel(card) {
  const comp = $('.mg-comp', card);
  const scenes = $$('.mg-scene', comp);
  const clips = $$('.tl-clip', comp);
  const head = $('.tl-head', comp);
  const pct = $('.isl-pct', comp);
  const LENGTHS = [4.4, 5.8, 5.4, 4.6];
  const OUT = 0.55;
  clips.forEach((c, i) => c.style.setProperty('--d', LENGTHS[i]));
  const smooth = (x) => x * x * (3 - 2 * x);
  let i = -1;
  let sceneStart = 0;
  let pausedAt = 0;
  let raf = 0;
  let running = false;
  function show(n, now) {
    scenes.forEach((s, k) => k !== n && s.classList.remove('on', 'play', 'out'));
    clips.forEach((c, k) => c.classList.toggle('on', k === n));
    const s = scenes[n];
    s.classList.remove('play', 'out');
    void s.offsetWidth; // restart its animations
    s.classList.add('on', 'play');
    i = n;
    sceneStart = now;
  }
  function tick(now) {
    raf = requestAnimationFrame(tick);
    let t = (now - sceneStart) / 1000;
    if (t >= LENGTHS[i]) {
      show((i + 1) % scenes.length, now);
      t = 0;
    } else if (t >= LENGTHS[i] - OUT) scenes[i].classList.add('out');
    const c = clips[i];
    head.style.transform = `translateX(${c.offsetLeft + c.offsetWidth * Math.min(1, t / LENGTHS[i]) - 1}px)`;
    // The island's percentage follows its progress bar (1.2 s to 3.1 s into the scene).
    if (i === 2) pct.textContent = `${Math.round(smooth(Math.min(1, Math.max(0, (t - 1.2) / 1.9))) * 100)}%`;
  }
  if (reduced) {
    // One still frame: the message thread, finished.
    scenes[1].classList.add('on', 'play');
    clips[1].classList.add('on');
    requestAnimationFrame(() => (head.style.transform = `translateX(${clips[1].offsetLeft + clips[1].offsetWidth * 0.8}px)`));
    return { start() {}, stop() {} };
  }
  return {
    start() {
      if (running) return;
      running = true;
      comp.classList.remove('paused');
      const now = performance.now();
      if (i < 0) show(0, now);
      else sceneStart += now - pausedAt;
      raf = requestAnimationFrame(tick);
    },
    stop() {
      if (!running) return;
      running = false;
      cancelAnimationFrame(raf);
      pausedAt = performance.now();
      comp.classList.add('paused');
    },
  };
}

function setupMograph() {
  const card = $('#mograph');
  const reel = mographReel(card);
  // For automated checks, on a local copy only.
  if (['localhost', '127.0.0.1'].includes(location.hostname)) window.hueloopHome = { reel };
  bigLive(card, $('.mg-bg', card), 'aura-aurora-mesh', { speed: 0.5 });
  // Letters of the title, for the kinetic type
  const title = $('.mg-title', card);
  const text = title.textContent;
  title.setAttribute('aria-label', text);
  title.textContent = '';
  [...text].forEach((c, i) => {
    const span = document.createElement('span');
    span.className = 'ch';
    span.setAttribute('aria-hidden', 'true');
    span.textContent = c;
    span.style.setProperty('--i', i);
    title.append(span);
  });
  $$('.mg-chips span', card).forEach((el, i) => el.style.setProperty('--i', i));
  if (reduced) {
    card.classList.add('live');
    return;
  }
  // The reel plays while the card is on screen, once the frame has been drawn.
  let onScreen = false;
  watch(card, (v) => {
    onScreen = v;
    if (card.classList.contains('live')) (v ? reel.start() : reel.stop());
  }, '80px');
  card.classList.add('armed');
  const marquee = $('.mg-marquee', card);
  const size = $('.mg-size', card);
  const cursor = $('.mg-cursor', card);
  const ease = (x) => (x < 0.5 ? 4 * x * x * x : 1 - (-2 * x + 2) ** 3 / 2);
  const wait = (ms) => new Promise((r) => setTimeout(r, ms));
  const frames = (ms, fn) => new Promise((resolve) => {
    const t0 = performance.now();
    const step = (now) => {
      const k = Math.min(1, (now - t0) / ms);
      fn(k);
      if (k < 1) requestAnimationFrame(step);
      else resolve();
    };
    requestAnimationFrame(step);
  });
  const at = (x, y) => (cursor.style.transform = `translate(${x}px, ${y}px)`);
  let played = false;
  async function play() {
    played = true;
    const W = card.offsetWidth;
    const H = card.offsetHeight;
    // The cursor comes in to the top-left corner...
    await frames(600, (k) => {
      const e = ease(k);
      at(-60 + 60 * e, -50 + 50 * e);
      cursor.style.opacity = String(k);
    });
    await wait(150);
    card.classList.add('dragging');
    // ...and drags out the frame, its size counting up beside it.
    await frames(1400, (k) => {
      const e = ease(k);
      marquee.style.setProperty('--w', `${W * e}px`);
      marquee.style.setProperty('--h', `${H * e}px`);
      size.textContent = `${Math.round(W * e)} × ${Math.round(H * e)}`;
      at(W * e, H * e);
    });
    card.classList.add('placed');
    await wait(450);
    card.classList.add('live');
    if (onScreen) reel.start();
    await frames(700, (k) => at(W - 60 * ease(k), H + 24 * ease(k)));
    cursor.style.opacity = '0';
    await wait(700);
    card.classList.add('settled');
  }
  watch(card, (v) => {
    if (v && !played) play();
  }, '0px', 0.55);
}

// ---- The sale's hero: while a deal for everyone is on, the hero turns to it: warm backgrounds, the
// headline's shine in gold, a glass "%" floating beside it, the sale's name outlined along the bottom,
// and a "Get Pro −30%" button in place of "See how it works". It goes back when the sale ends.
function saleHero(deal) {
  const on = !!deal?.everyone; // shown to everyone, members too
  document.documentElement.classList.toggle('sale-on', on);
  for (const el of $$('.hero-sale-art, .hero-sale-word, .hero-sale-cta')) el.hidden = !on;
  if (!on) return;
  for (const el of $$('.hero [data-sale-name]')) el.textContent = deal.name;
  const off = $('[data-hero-off]');
  if (off) off.textContent = `−${deal.percent}%`;
  // Switch the slideshow to the sale's backgrounds if it started on the usual ones.
  const ids = saleHeroIds();
  if (ids && HERO[0] !== ids[0]) {
    HERO.splice(0, HERO.length, ...ids);
    if (hero.r) {
      setHeroDots();
      showHero(0);
    }
  }
}

// ---- The sale: a section after the hero while a deal for everyone is on (Black Friday): a live
// Hueloop background, the offer in big type, a countdown to its end, both plans with their prices
// with the code, the code to copy (people paste it at checkout themselves), six Pro looks, and what
// Pro gives next to what Free gives. The pricing section gets a banner and each plan its sale price.
const SALE_LOOK = ['hol-mulled-wine', 'flame-orchid'];
function setupSale() {
  const sec = $('#sale');
  if (!sec) return;
  const banner = $('.pricing-sale');
  let tick = 0;
  let started = false;
  const two = (n) => String(n).padStart(2, '0');
  const priceOf = (s) => parseFloat(String(s).replace(/[^0-9.,]/g, '').replace(',', '.'));
  const symbol = String(PRO.priceLifetime).replace(/[0-9.,\s]/g, '') || '€';
  const less = (price, pct) => {
    const n = priceOf(price);
    return n ? `${symbol}${(Math.round(n * (100 - pct)) / 100).toFixed(2)}` : '';
  };
  const proCount = SCENE_PRESETS.filter((p) => p.pro).length;
  $$('[data-pro-count]', sec).forEach((el) => (el.textContent = `${Math.floor(proCount / 10) * 10}+`));
  $$('[data-sale-buy]', sec).forEach((a) => a.addEventListener('click', () => {
    track(`checkout_${a.dataset.saleBuy}`);
    track('sale_buy');
  }));
  let code = '';
  $$('[data-sale-copy]').forEach((b) => b.addEventListener('click', () => {
    if (!code) return;
    copyCode(code, b);
    track('deal_copy');
  }));
  const safe = (c) => String(c).replace(/[^A-Za-z0-9_-]/g, '');
  onDeal((deal) => {
    saleHero(deal);
    clearInterval(tick);
    const on = !!deal?.everyone; // shown to everyone, members too
    sec.hidden = !on;
    if (banner) banner.hidden = !on;
    $$('[data-plan-sale]').forEach((el) => (el.hidden = !on));
    if (!on) return;
    code = deal.code;
    $$('[data-sale-name]').forEach((el) => (el.textContent = deal.name));
    $$('[data-sale-percent]').forEach((el) => (el.textContent = deal.percent));
    $$('[data-sale-code]').forEach((el) => (el.textContent = deal.code));
    // How long a subscription keeps the discount, in words for the Monthly plan.
    const monthlyFor = deal.duration === 'forever' ? 'a month, for good' : deal.duration === 'repeating' ? `a month for ${deal.months} months` : 'for your first month';
    const prices = { lifetime: [PRO.priceLifetime, less(PRO.priceLifetime, deal.percent)], monthly: [PRO.priceMonthly, less(PRO.priceMonthly, deal.percent)] };
    for (const kind of ['lifetime', 'monthly']) {
      const [was, now] = prices[kind];
      $(`[data-sale-was="${kind}"]`, sec).textContent = now ? was : '';
      $(`[data-sale-now="${kind}"]`, sec).textContent = now || `−${deal.percent}%`;
      const line = $(`[data-plan-sale="${kind}"]`);
      if (line) {
        line.innerHTML = now
          ? `<b>${now}</b> ${kind === 'monthly' ? monthlyFor : 'once'} with the code <code>${safe(deal.code)}</code>`
          : `−${deal.percent}% with the code <code>${safe(deal.code)}</code>`;
      }
    }
    $('[data-sale-note="monthly"]', sec).textContent = `${monthlyFor}, cancel any time`;
    $$('[data-sale-buy]', sec).forEach((a) => (a.href = checkoutUrl(a.dataset.saleBuy) || '#pricing'));
    $('[data-sale-until]', sec).textContent = deal.ends ? `ends ${new Date(deal.ends).toLocaleString('en', { month: 'short', day: 'numeric', hour: 'numeric', minute: '2-digit' })}` : 'for a short time';
    const clock = Object.fromEntries($$('[data-clock]', sec).map((el) => [el.dataset.clock, el]));
    const left = $('[data-sale-left]');
    const tickClock = () => {
      const ms = Math.max(0, (deal.ends || 0) - Date.now());
      if (deal.ends && !ms) {
        clearInterval(tick);
        sec.hidden = true;
        if (banner) banner.hidden = true;
        return;
      }
      const secs = Math.floor(ms / 1000);
      clock.d.textContent = two(Math.floor(secs / 86400));
      clock.h.textContent = two(Math.floor((secs % 86400) / 3600));
      clock.m.textContent = two(Math.floor((secs % 3600) / 60));
      clock.s.textContent = two(secs % 60);
      if (left) left.textContent = `ends in ${timeLeft(deal.ends)}`;
    };
    $('.sale-clock', sec).hidden = !deal.ends;
    if (left) left.textContent = deal.ends ? '' : 'for a short time';
    if (deal.ends) {
      tickClock();
      tick = setInterval(tickClock, 1000);
    }
    if (!started) {
      started = true;
      const look = SALE_LOOK.find((id) => SCENE_PRESETS.some((p) => p.id === id));
      if (look) live($('.sale-card', sec), look, { paint: cover($('.sale-bg', sec)), speed: 0.7 });
      watch(sec, (v) => v && sec.classList.add('in'));
      track('sale_view', { once: true });
    }
  });
}

// ---- Pricing, from the store settings in js/config.js

/** The hero's deal badge while a sale is on (a deal for everyone): its name, how much off, and how long is left. */
let badgeTick = 0;
function dealBadge(deal) {
  const el = $('#deal-chip');
  if (!el) return;
  clearInterval(badgeTick);
  el.hidden = !deal?.everyone;
  if (el.hidden) return;
  el.querySelector('[data-deal-name]').textContent = deal.name;
  el.querySelector('[data-deal-off]').textContent = `${deal.percent}% off Pro`;
  const left = el.querySelector('[data-deal-left]');
  const tick = () => (left.textContent = deal.ends ? `ends in ${timeLeft(deal.ends)}` : `code ${deal.code}`);
  tick();
  if (deal.ends) badgeTick = setInterval(tick, 1000);
  if (!el.dataset.wired) {
    el.dataset.wired = '1';
    el.addEventListener('click', () => track('deal_badge'));
  }
}

function setupPricing() {
  $$('[data-price="monthly"]').forEach((el) => (el.textContent = PRO.priceMonthly));
  // The monthly plan's tag ("Launch price") and, if set, an earlier price crossed out.
  $$('[data-price-was="monthly"]').forEach((el) => {
    el.textContent = PRO.priceMonthlyWas || '';
    el.hidden = !PRO.priceMonthlyWas;
  });
  $$('[data-price="lifetime"]').forEach((el) => (el.textContent = PRO.priceLifetime));
  $$('[data-checkout]').forEach((a) => a.addEventListener('click', () => track(`checkout_${a.dataset.checkout === 'monthly' ? 'monthly' : 'lifetime'}`)));
  // The plans' tags say the deal while one is on (Lemon Squeezy's, js/deal.js), and the checkout
  // links carry its code; the hero gets a badge with a countdown to its end.
  const showDeal = () => {
    const deal = dealOn();
    $$('[data-price-deal]').forEach((el) => {
      const monthly = el.dataset.priceDeal !== 'lifetime';
      el.textContent = deal ? `${deal.name}: −${deal.percent}%` : monthly ? PRO.priceMonthlyTag || '' : '';
      el.hidden = !el.textContent;
    });
    $$('[data-checkout]').forEach((a) => (a.href = checkoutUrl(a.dataset.checkout === 'monthly' ? 'monthly' : 'lifetime') || '/studio?upgrade'));
    dealBadge(deal);
  };
  showDeal();
  onDeal(showDeal);
  const num = (s) => parseFloat(String(s).replace(/[^0-9.,]/g, '').replace(',', '.'));
  const months = Math.round(num(PRO.priceLifetime) / num(PRO.priceMonthly));
  if (months > 1) $('#life-payback').textContent = `Pays for itself in about ${months} months.`;
}

// ---- Hero intro: once the renderer is set up, the first frame is drawn and the fonts are in, so
// nothing competes with it and it plays smoothly.

async function heroIntro() {
  const within = (ms, p) => Promise.race([p, new Promise((r) => setTimeout(r, ms))]);
  await within(1500, heroFirstFrame);
  await within(1000, document.fonts?.ready || Promise.resolve());
  await new Promise((r) => requestAnimationFrame(() => requestAnimationFrame(r)));
  const els = $$('.intro');
  // Late (a slow phone or connection): the words have started coming in by themselves
  // (intro-late in css/home.css). Leave them to it: starting again would blink.
  if (els.some((el) => !el.matches('.hero-title') && getComputedStyle(el).opacity !== '0')) return;
  els.forEach((el, i) => {
    el.style.setProperty('--d', `${[0, 0.12, 0.32, 0.5, 0.66][i] ?? 0.7}s`);
    el.classList.add('in');
  });
}

// ---- Made with Hueloop: approved work people shared (functions/api/showcase). The section stays
// hidden until there are a few, so it never looks empty.

const SHOWCASE_MIN = 4;
async function setupShowcase() {
  const section = $('#showcase');
  if (!section) return;
  let items = [];
  try {
    const res = await fetch('/api/showcase');
    if (res.ok) items = (await res.json()).items || [];
  } catch {
    return;
  }
  if (items.length < SHOWCASE_MIN) return;
  const known = new Set(SCENE_PRESETS.map((p) => p.id));
  $('#showcase-grid').replaceChildren(...items.slice(0, 12).map((it) => {
    const link = it.app === 'studio' && known.has(it.preset) ? `/backgrounds/${it.preset}` : '';
    const el = document.createElement(link ? 'a' : 'figure');
    el.className = 'sc-item';
    if (link) el.href = link;
    const img = document.createElement('img');
    img.src = `/api/showcase/img/${it.id}`;
    img.width = it.w;
    img.height = it.h;
    img.loading = 'lazy';
    img.decoding = 'async';
    img.alt = it.name ? `${it.name}, made with Hueloop` : 'Made with Hueloop';
    const cap = document.createElement('figcaption');
    const who = document.createElement('span');
    who.textContent = it.credit || 'Made with Hueloop';
    const what = document.createElement('small');
    what.textContent = it.app === 'layouts' ? 'Layouts' : 'Studio';
    cap.append(who, what);
    el.append(img, cap);
    return el;
  }));
  section.hidden = false;
}

// ---- From the community: presets people published (functions/api/community), once there are a
// few. Asked for when the section comes near, so the top of the page loads as fast as before.

// ---- Edit › Stylize: a photo before and after a style, with a bar to drag and a chip for each
// look. Made when the section comes near (its pictures are not asked for before); "Try it" opens
// Edit on that photo with that look.
function setupEditShow() {
  const host = $('#edit-show');
  if (!host) return;
  const go = () => {
    const show = createBeforeAfter({
      more: '195 styles · 98 looks',
      tryLabel: 'Try it in Edit',
      onTry: (it) => {
        track('home_editshow_try');
        location.href = `/edit?sample=${it.sample}&${it.preset ? `preset=${it.preset}` : `style=${it.style}`}`;
      },
    });
    host.append(show.el);
    show.start();
  };
  if (!('IntersectionObserver' in window)) return go();
  const io = new IntersectionObserver((entries) => {
    if (!entries.some((e) => e.isIntersecting)) return;
    io.disconnect();
    go();
  }, { rootMargin: '600px' });
  io.observe(host);
}

const COMMUNITY_MIN = 4;
function setupCommunity() {
  const section = $('#community-home');
  if (!section) return;
  const go = async () => {
    let items = [];
    try {
      const res = await fetch('/api/community?sort=trending');
      if (res.ok) items = (await res.json()).items || [];
    } catch {
      return;
    }
    if (items.length < COMMUNITY_MIN) return;
    const esc = (s) => String(s ?? '').replace(/[&<>"']/g, (c) => ({ '&': '&amp;', '<': '&lt;', '>': '&gt;', '"': '&quot;', "'": '&#39;' })[c]);
    const initials = (n) => (String(n || '?').trim().split(/\s+/).slice(0, 2).map((w) => w[0]).join('') || '?').toUpperCase();
    $('#community-home-grid').innerHTML = items.slice(0, 8).map((p) => {
      const c = p.creator || {};
      const av = c.avatar ? `<img src="/api/community/avatar/${encodeURIComponent(c.handle)}?v=${c.v || 0}" alt="" loading="lazy">` : esc(initials(c.name));
      return `<a class="cmh-card" href="/community/p/${encodeURIComponent(p.id)}"><span class="cmh-img"><img class="cmh-pic" src="/api/community/img/${encodeURIComponent(p.id)}?v=${p.updated || p.created}" alt="" loading="lazy" decoding="async"></span>
        <span class="cmh-meta"><span class="cmh-av" style="--hue:${Number(c.hue) || 0}">${av}</span><span class="cmh-text"><b>${esc(p.name)}</b><span>by ${esc(c.name)}</span></span></span></a>`;
    }).join('');
    section.hidden = false;
  };
  if (!('IntersectionObserver' in window)) return void go();
  const io = new IntersectionObserver((entries) => {
    if (!entries.some((e) => e.isIntersecting)) return;
    io.disconnect();
    go();
  }, { rootMargin: '1200px 0px' });
  // The section is hidden until it has something, and the ones around it may be too (phones skip
  // some): an empty marker where it is is watched instead.
  const spot = document.createElement('div');
  spot.setAttribute('aria-hidden', 'true');
  section.before(spot);
  io.observe(spot);
}

// ---- Start

function start() {
  const count = String(SCENE_PRESETS.length);
  $$('[data-count-presets]').forEach((el) => {
    el.textContent = count;
    if (el.hasAttribute('data-count')) el.dataset.count = count;
  });
  $('#year').textContent = String(new Date().getFullYear());
  $$('.marquee-row').forEach((row) => row.append(...[...row.children].map((c) => c.cloneNode(true))));
  setupReveal();
  setupAway();
  // The top of the page opens in the sale's look if one is on. A return visit knows from last time
  // (and is corrected if that changed); a first visit waits a moment for the answer, which was asked
  // for with the page, so it doesn't open in the usual look and change to the sale's a second later.
  if (knownDeal?.everyone) saleHero(knownDeal);
  const dealKnown = knownDeal !== undefined ? Promise.resolve()
    : Promise.race([loadDeal().then(saleHero), new Promise((r) => setTimeout(r, 900))]).catch(() => {});
  setupPricing();
  dealKnown.then(setupHero);
  // The small tiles' renderer: set up before they're needed, so their first animated frame isn't a
  // slow one, but after the top of the page has drawn its first frame (two renderers starting at
  // once hold a slow phone for seconds).
  Promise.race([heroFirstFrame, new Promise((r) => setTimeout(r, 2500))]).then(() => idle(() => {
    tileRenderer();
    // (And then the live word in the headline.)
    if (!document.documentElement.classList.contains('sale-on')) setupLiveWord();
    idle(() => setupNews().catch((e) => console.warn('What’s new didn’t load', e)));
  }));
  heroIntro();
  setupHow();
  setupFeatures();
  setupNewsDialog();
  setupGallery();
  setupShowcase();
  setupEditShow();
  setupCommunity();
  setupSale();
  // The pop-up card once they've scrolled a while: New Year, the holiday drop, a Pro deal, or "there are more".
  createNudge({
    where: 'home',
    isPro: savedPro,
    open: {
      newyear: () => (location.href = '/studio?collection=newyear&from=nudge'),
      trend: () => (location.href = '/studio?collection=coast&from=nudge'),
      holiday: () => (location.href = '/studio?collection=holiday&from=nudge'),
      deal: () => (document.querySelector('#sale:not([hidden])') || document.getElementById('pricing'))?.scrollIntoView({ behavior: 'smooth', block: 'center' }),
      more: () => (location.href = '/studio?from=nudge'),
    },
  });
  bigLive($('.final'), $('#final-canvas'), 'ring-of-fire', { speed: 0.55, offset: 0.3 });
  setupMograph();
  setupApp();
  setupPhone();
  onScroll();
  wake();
}

start();

// Counted for the site's stats (js/track.js): this visit, and "Start creating".
track('view_home');
document.getElementById('hero-start')?.addEventListener('click', () => track('cta_start'));
