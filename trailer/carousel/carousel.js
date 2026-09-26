// Hueloop carousel: a 4-slide Instagram post (1080×1350) for one preset, drawn with the app's own
// engine. The same layout comes in two looks: ?style=ui (the studio's smoked chips) or
// ?style=glass (liquid glass).
//
//   carousel.html?preset=molten-silk&drop=1&slide=1&style=glass     one slide
//   …&slide=3&f=90                                                   frame 90 of the curve video
//
//   1  Cover: the preset, its name and a hook line
//   2  What's inside: callouts to what makes it (colors, warp, glow, grain…), found on the image
//   3  Curves (video, 6 s loop): a cursor drags a point of the Y curve and the design bends with it
//   4  Make it yours: six color variations, "Which one's yours? Comment 1–6"
//
// render-carousel.mjs renders slides 1, 2 and 4 as PNG and slide 3 as a seamless MP4.

import { Renderer } from '../../js/renderer.js';
import { renderFrame } from '../../js/frame.js';
import { SCENE_PRESETS } from '../../js/presets.js';
import { hydrate, clone } from '../../js/state.js';
import { presetVariations } from '../../js/variations.js';
import { curveFn } from '../../js/curves.js';

export const W = 1080;
export const H = 1350;
export const FPS = 30;
export const LOOP_FRAMES = 180; // slide 3 (and a moving cover): 6 s, seamless

// Copy for each drop. Anything missing falls back to the preset's own name and generic lines.
const DROPS = {
  'molten-silk': {
    hook: 'Fire, but make it soft.',
    curveTitle: 'Drag one point.<br>The silk follows.',
  },
};

const q = new URLSearchParams(location.search);
const PRESET = q.get('preset') || 'molten-silk';
const DROP = Number(q.get('drop') || 1);
const SLIDE = Number(q.get('slide') || 1);
const STYLE = q.get('style') === 'glass' ? 'glass' : 'ui';
const LOOP_AT = Number(q.get('t') || 0.3); // where in the preset's loop the still slides sit
const SS = Number(q.get('ss') || 1.5); // supersampling for the stills

const $ = (s, r = document) => r.querySelector(s);
const $$ = (s, r = document) => [...r.querySelectorAll(s)];
const preset = SCENE_PRESETS.find((p) => p.id === PRESET);
const copy = { name: preset.name, hook: 'A new background, ready to move.', curveTitle: 'Drag one point.<br>The design follows.', ...DROPS[PRESET] };
const fresh = () => {
  const s = hydrate(clone(preset.state));
  s.preset = PRESET;
  return s;
};

let R;
const bg = $('#bg');
const bgCtx = bg.getContext('2d');

/** Render a state at loop time lt onto a 2D canvas (supersampled by k). */
function paint(ctx, state, lt, k = 1) {
  const w = Math.round(ctx.canvas.width * k);
  const h = Math.round(ctx.canvas.height * k);
  state.canvas.width = w;
  state.canvas.height = h;
  renderFrame(R, state, lt, { width: w, height: h });
  ctx.imageSmoothingQuality = 'high';
  ctx.drawImage(R.canvas, 0, 0, w, h, 0, 0, ctx.canvas.width, ctx.canvas.height);
}
/** Loop time for video frame f: one full loop of the design (at 2× speed) every 6 s. */
const loopAt = (state, f) => {
  const x = LOOP_AT + ((f / FPS) * 2) / (state.anim.duration || 12);
  return x - Math.floor(x);
};

// ---- The curve drag (slide 3): one point of the Y curve, as [position down, value] per frame

const smooth = (x) => x * x * (3 - 2 * x);
const DRAG_KEYS = [
  [0, [0.5, 0.5]],
  [18, [0.5, 0.5]],
  [55, [0.42, 0.83]],
  [95, [0.6, 0.18]],
  [135, [0.5, 0.7]],
  [162, [0.5, 0.5]],
  [LOOP_FRAMES, [0.5, 0.5]],
];
function dragAt(f) {
  for (let i = 1; i < DRAG_KEYS.length; i++) {
    const [f0, a] = DRAG_KEYS[i - 1];
    const [f1, b] = DRAG_KEYS[i];
    if (f <= f1) {
      const k = smooth(Math.min(1, Math.max(0, (f - f0) / (f1 - f0))));
      return [a[0] + (b[0] - a[0]) * k, a[1] + (b[1] - a[1]) * k];
    }
  }
  return DRAG_KEYS[0][1];
}
const curveAt = (f) => [[0, 0.5], [0.25, 0.5], dragAt(f), [0.75, 0.5], [1, 0.5]];

// ---- Slides

function chrome() {
  document.body.dataset.slide = SLIDE;
  document.body.classList.add(STYLE);
  const drop = `Drop ${String(DROP).padStart(3, '0')}`;
  $$('[data-drop]').forEach((el) => (el.textContent = drop));
  $$('[data-name]').forEach((el) => (el.textContent = copy.name));
  $('[data-hook]').textContent = copy.hook;
  $('[data-count]').textContent = `${SLIDE}/4`;
  $('[data-slide="3"] h2').innerHTML = copy.curveTitle;
  // The spark sits across the edge between slides 1 and 2, so swiping carries it over.
  const spark = $('.spark');
  if (SLIDE <= 2) {
    spark.style.display = 'block';
    spark.style.transform = `translate(${SLIDE === 1 ? W : 0}px, 560px)`;
  }
  // Legibility: a soft shade where the text sits.
  const shades = {
    1: 'linear-gradient(0deg, rgba(4,2,2,0.7), rgba(4,2,2,0) 50%), linear-gradient(180deg, rgba(4,2,2,0.35), rgba(4,2,2,0) 16%)',
    2: 'linear-gradient(180deg, rgba(4,2,2,0.55), rgba(4,2,2,0) 30%), linear-gradient(0deg, rgba(4,2,2,0.45), rgba(4,2,2,0) 16%)',
    3: 'linear-gradient(180deg, rgba(4,2,2,0.6), rgba(4,2,2,0) 32%), linear-gradient(0deg, rgba(4,2,2,0.5), rgba(4,2,2,0) 22%)',
    4: 'rgba(6,4,4,0.35)',
  };
  $('.shade').style.background = shades[SLIDE];
}

function grain() {
  const tile = document.createElement('canvas');
  tile.width = tile.height = 256;
  const g = tile.getContext('2d');
  const img = g.createImageData(256, 256);
  let seed = 11;
  for (let i = 0; i < img.data.length; i += 4) {
    seed = (seed * 16807) % 2147483647;
    img.data[i] = img.data[i + 1] = img.data[i + 2] = (seed / 2147483647) * 255;
    img.data[i + 3] = 255;
  }
  g.putImageData(img, 0, 0);
  $('.grain').style.backgroundImage = `url(${tile.toDataURL()})`;
}

/** Slide 2: find the parts of the image each feature is about, and label them. */
function callouts(state) {
  const px = bgCtx.getImageData(0, 0, W, H).data;
  const lum = (x, y) => {
    const i = (Math.round(y) * W + Math.round(x)) * 4;
    return 0.2126 * px[i] + 0.7152 * px[i + 1] + 0.0722 * px[i + 2];
  };
  const samples = [];
  for (let y = 380; y <= 1130; y += 18) for (let x = 110; x <= 970; x += 18) samples.push({ x, y, l: lum(x, y) });
  const max = Math.max(...samples.map((s) => s.l));
  const far = (p, others, d) => others.every((o) => Math.hypot(p.x - o.x, p.y - o.y) >= d);
  const pick = (score, taken, d) => samples.filter((s) => far(s, taken, d)).sort((a, b) => score(a) - score(b))[0];
  const core = samples.reduce((a, b) => (b.l > a.l ? b : a));
  const glow = pick((s) => Math.abs(s.l - max * 0.55) + Math.abs(Math.hypot(s.x - core.x, s.y - core.y) - 200) * 0.3, [core], 150);
  const warp = pick((s) => Math.abs(s.l - max * 0.3) - Math.hypot(s.x - core.x, s.y - core.y) * 0.05, [core, glow], 260);
  const grainPt = pick((s) => s.l + (s.x > W / 2 ? 30 : 0) + (s.y < 760 ? 40 : 0), [core, glow, warp], 260);

  const stops = state.gradient.stops;
  const hot = stops.reduce((a, b) => (lumHex(b.color) > lumHex(a.color) ? b : a)).color;
  const d = state.distort;
  const e = state.effects;
  const pct = (v) => `${Math.round(v * 100)}%`;
  const items = [
    { p: core, title: 'Hot core', value: hot.toUpperCase(), swatch: hot },
    e.glow ? { p: glow, title: 'Glow', value: `${pct(e.glow)} · soft bloom` } : null,
    d.warp ? { p: warp, title: 'Liquid warp', value: d.warpStretch ? `stretch ${d.warpStretch} · ${d.warpStretchAngle === 90 ? 'vertical' : `${d.warpStretchAngle}°`}` : `${pct(d.warp)}` } : null,
    e.grain ? { p: grainPt, title: 'Film grain', value: `${pct(e.grain)} · animated` } : null,
  ].filter(Boolean);

  // Labels in evenly spaced rows between the title and the specs, in the order of their points.
  items.sort((a, b) => a.p.y - b.p.y);
  const svg = $('.callouts');
  const box = $('.labels');
  items.forEach((it, k) => {
    const left = it.p.x > W / 2; // label on the side with more room
    const ly = 380 + k * (items.length > 1 ? 700 / (items.length - 1) : 0);
    const el = document.createElement('div');
    el.className = 'label glass-pill';
    el.innerHTML = `<b>${it.title}</b><small>${it.swatch ? `<i class="sw" style="background:${it.swatch}"></i>` : ''}${it.value}</small>`;
    box.append(el);
    const w = el.offsetWidth;
    const lx = left ? Math.max(40, it.p.x - 90 - w) : Math.min(W - 40 - w, it.p.x + 90);
    el.style.left = `${lx}px`;
    el.style.top = `${ly}px`;
    const ex = left ? lx + w : lx;
    const ey = ly + el.offsetHeight / 2;
    svg.insertAdjacentHTML('beforeend', `<line x1="${it.p.x}" y1="${it.p.y}" x2="${ex}" y2="${ey}"/><circle class="ring" cx="${it.p.x}" cy="${it.p.y}" r="16"/><circle class="core" cx="${it.p.x}" cy="${it.p.y}" r="6"/>`);
  });
  const s = state.shape;
  $('[data-specs]').textContent = `${s.mode[0].toUpperCase()}${s.mode.slice(1)} · ${stops.length} colors · ${state.anim.duration || 12} s seamless loop · 4K`;
}
function lumHex(hex) {
  const n = parseInt(hex.slice(1), 16);
  return 0.2126 * (n >> 16) + 0.7152 * ((n >> 8) & 255) + 0.0722 * (n & 255);
}

/** Slide 3: the curve, its points and the cursor, drawn where the design actually bends. */
function curveOverlay(f) {
  const pts = curveAt(f);
  const fn = curveFn(pts, true);
  const mean = (R.curveMean || [0.5, 0.5])[1];
  const toX = (v) => W * (0.5 + (v - mean));
  let d = '';
  for (let i = 0; i <= 120; i++) {
    const y = i / 120;
    d += `${i ? 'L' : 'M'}${toX(fn(y)).toFixed(1)} ${(y * H).toFixed(1)}`;
  }
  $('.curve-line').setAttribute('d', d);
  $('.curve-points').innerHTML = pts
    .map(([y, v], i) => `<circle class="${i === 2 ? 'hot' : ''}" cx="${toX(v).toFixed(1)}" cy="${(y * H).toFixed(1)}" r="${i === 2 ? 17 : 12}"/>`)
    .join('');
  const [y, v] = pts[2];
  const dragging = f > 18 && f < 162;
  $('.cursor').style.transform = `translate(${toX(v).toFixed(1)}px, ${(y * H).toFixed(1)}px) scale(${dragging ? 0.88 : 1})`;
}

/** Slide 4: six color variations of the preset, numbered for the comments. */
function variations() {
  const base = fresh();
  const vars = presetVariations(base).slice(0, 6);
  const grid = $('.grid');
  vars.forEach((v, i) => {
    const tile = document.createElement('div');
    tile.className = 'tile';
    const c = document.createElement('canvas');
    c.width = 476;
    c.height = 250;
    tile.append(c);
    tile.insertAdjacentHTML('beforeend', `<span class="num glass-pill">${i + 1}</span><span class="mood glass-pill">${v.name}</span>`);
    grid.append(tile);
    const s = fresh();
    v.apply(s);
    paint(c.getContext('2d'), s, LOOP_AT, 2);
  });
  $$('.tile').forEach((t) => (t.style.height = '250px'));
}

// ---- Frames

let slideState;

function frame(f) {
  if (SLIDE === 3) {
    slideState.shape.curveY = curveAt(f);
    paint(bgCtx, slideState, loopAt(slideState, f));
    curveOverlay(f);
  } else if (SLIDE === 1) {
    paint(bgCtx, slideState, loopAt(slideState, f), f === 0 ? SS : 1);
  }
  $('.grain').style.backgroundPosition = `${(f * 97) % 256}px ${(f * 61) % 256}px`;
}

async function setup() {
  await Promise.all(['700 100px Outfit', '900 30px Outfit', '500 40px Outfit', '600 20px Inter', '500 20px "JetBrains Mono"'].map((f) => document.fonts.load(f)));
  R = new Renderer(document.createElement('canvas'), { preserveDrawingBuffer: true });
  chrome();
  grain();
  slideState = fresh();
  if (SLIDE === 3) {
    slideState.shape.bendY = 1;
    slideState.shape.curveY = curveAt(0);
  }
  if (SLIDE === 2 || SLIDE === 4) paint(bgCtx, slideState, LOOP_AT, SS);
  if (SLIDE === 2) callouts(slideState);
  if (SLIDE === 4) {
    bg.style.filter = 'blur(50px) saturate(1.2) brightness(0.55)';
    bg.style.transform = 'scale(1.2)';
    variations();
  }
  frame(Number(q.get('f') || 0));
}

const ready = setup();
window.carousel = { ready, frames: LOOP_FRAMES, async seek(f) { await ready; frame(f); } };
ready.then(() => (document.title = 'ready'));
