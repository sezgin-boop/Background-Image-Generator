// Hueloop trailer. A 48-second story, drawn frame by frame from a single time value, so it can be
// played live (?play), inspected at any moment (?t=12.5) or rendered to video (render.mjs calls
// window.trailer.seek(t) for every frame). Every background is a real Hueloop preset, rendered by
// the app's own WebGL engine.
//
// The story: a lone spark in the dark → "it all starts with a background" → the flat, static
// background everyone settles for → the spark ignites it → Hueloop's presets, cut on the beat →
// the four steps from the home page → the spark comes to rest in the logo's "o".

import { Renderer } from '../js/renderer.js';
import { renderFrame } from '../js/frame.js';
import { SCENE_PRESETS } from '../js/presets.js';
import { hydrate, clone } from '../js/state.js';
import { hueShifter } from '../js/variations.js';
import { animate, normalizeTracks } from '../js/keyframes.js';

export const DURATION = 48;
const W = 1920;
const H = 1080;
const params = new URLSearchParams(location.search);
// Presets render at this fraction of their on-screen size (1 = full quality, lower = faster drafts).
const SCALE = Number(params.get('scale')) || 0.75;
// ?plates hides the headlines, leaving the picture for compositing in After Effects (see trailer.css).
const setPlates = (on) => document.body.classList.toggle('plates', on);

const $ = (s) => document.querySelector(s);
const $$ = (s) => [...document.querySelectorAll(s)];

// ---- Timing helpers

const clamp01 = (x) => (x < 0 ? 0 : x > 1 ? 1 : x);
const lerp = (a, b, p) => a + (b - a) * p;
const E = {
  lin: (x) => x,
  outCubic: (x) => 1 - (1 - x) ** 3,
  inCubic: (x) => x ** 3,
  inOutCubic: (x) => (x < 0.5 ? 4 * x ** 3 : 1 - (-2 * x + 2) ** 3 / 2),
  outQuart: (x) => 1 - (1 - x) ** 4,
  outExpo: (x) => (x >= 1 ? 1 : 1 - 2 ** (-10 * x)),
  inOutExpo: (x) => (x <= 0 ? 0 : x >= 1 ? 1 : x < 0.5 ? 2 ** (20 * x - 10) / 2 : (2 - 2 ** (-20 * x + 10)) / 2),
  outBack: (x) => 1 + 2.70158 * (x - 1) ** 3 + 1.70158 * (x - 1) ** 2,
};
/** Progress of t through [a, b], eased. */
const P = (t, a, b, ease = E.lin) => {
  const x = (t - a) / (b - a); // NaN when a and b are Infinity ("never"): counts as not started
  return ease(x >= 1 ? 1 : x > 0 ? x : 0);
};

/** Piecewise keys [[time, value], ...], eased between neighbours. */
function track(t, keys, ease = E.inOutCubic) {
  if (t <= keys[0][0]) return keys[0][1];
  for (let i = 1; i < keys.length; i++) {
    if (t <= keys[i][0]) {
      const [t0, v0] = keys[i - 1];
      const [t1, v1] = keys[i];
      const p = ease((t - t0) / (t1 - t0));
      return Array.isArray(v0) ? v0.map((v, j) => lerp(v, v1[j], p)) : lerp(v0, v1, p);
    }
  }
  return keys[keys.length - 1][1];
}

// ---- Words: split headings into words that rise out of a mask

function split(el) {
  const words = [];
  const walk = (node, cls) => {
    for (const child of [...node.childNodes]) {
      if (child.nodeType === Node.TEXT_NODE) {
        const frag = document.createDocumentFragment();
        for (const part of child.textContent.split(/(\s+)/)) {
          if (!part) continue;
          if (/^\s+$/.test(part)) {
            frag.append(' ');
            continue;
          }
          const mask = document.createElement('span');
          mask.className = 'mask';
          const w = document.createElement('span');
          w.className = cls ? `w ${cls}` : 'w';
          w.textContent = part;
          mask.append(w);
          frag.append(mask);
          words.push(w);
        }
        child.replaceWith(frag);
      } else if (child.nodeType === Node.ELEMENT_NODE && child.tagName !== 'BR') {
        walk(child, child.className);
        child.replaceWith(...child.childNodes);
      }
    }
  };
  walk(el, '');
  return words;
}

/** Words rise in from `tin` (staggered) and leave upward from `tout`. */
function words(ws, t, tin, tout = Infinity, { st = 0.07, din = 0.85, dout = 0.4, stOut = 0.035, tilt = 5 } = {}) {
  ws.forEach((w, i) => {
    const a = P(t, tin + i * st, tin + i * st + din, E.outExpo);
    const b = P(t, tout + i * stOut, tout + i * stOut + dout, E.inCubic);
    const y = (1 - a) * 110 - b * 110;
    w.style.transform = `translate3d(0, ${y.toFixed(2)}%, 0) rotate(${((1 - a) * tilt).toFixed(2)}deg)`;
    w.style.visibility = a <= 0 || b >= 1 ? 'hidden' : 'visible';
  });
}

/** Fade + lift an element in at `tin` and out at `tout`. */
function rise(el, t, tin, tout = Infinity, { dy = 30, din = 0.8, dout = 0.35, blur = 0 } = {}) {
  const a = P(t, tin, tin + din, E.outExpo);
  const b = P(t, tout, tout + dout, E.inCubic);
  el.style.opacity = (a * (1 - b)).toFixed(3);
  el.style.transform = `translate3d(0, ${((1 - a) * dy - b * dy * 0.6).toFixed(2)}px, 0)`;
  if (blur) el.style.filter = `blur(${((1 - a) * blur + b * blur).toFixed(2)}px)`;
}

const shown = new Map();
function show(el, on) {
  if (shown.get(el) === on) return;
  shown.set(el, on);
  el.style.display = on ? 'block' : 'none';
}

// ---- Presets, rendered by the app's own engine

const byId = new Map(SCENE_PRESETS.map((p) => [p.id, p]));
const presetName = (id) => byId.get(id)?.name || id;
function presetState(id) {
  const s = hydrate(clone(byId.get(id).state));
  s.preset = id;
  return s;
}

let R;
/** Render `state` at loop time `lt` and paint it over a 2D canvas (at SCALE of its size). */
function paint(canvas, state, lt, scale = SCALE) {
  const w = Math.max(2, Math.round(canvas.width * scale));
  const h = Math.max(2, Math.round(canvas.height * scale));
  state.canvas.width = w;
  state.canvas.height = h;
  renderFrame(R, state, lt, { width: w, height: h });
  const ctx = canvas.getContext('2d');
  ctx.imageSmoothingQuality = 'high';
  ctx.drawImage(R.canvas, 0, 0, w, h, 0, 0, canvas.width, canvas.height);
}
/** A preset's loop time at trailer time t (speed 1 = the design's own pace). */
const loopT = (state, t, speed = 1, offset = 0.15) => {
  const x = (t * speed) / (state.anim.duration || 12) + offset;
  return x - Math.floor(x);
};

// ---- The storyboard (seconds). The edit sits on a 120 BPM grid: a beat is 0.5 s.

const SCENES = {
  void: [0, 5],
  flat: [5, 7.95],
  title: [7.45, 13.5],
  montage: [13.5, 22],
  wall: [22, 25.7],
  studio: [25.62, 32],
  life: [32, 37],
  export: [37, 42.75],
  final: [42.3, DURATION + 1],
};

const CUTS = [
  [13.5, 'aura-nova', 'Auroras.'],
  [14.5, 'liquid-glass', 'Glass.'],
  [15.5, 'chrome-ribbons', 'Chrome.'],
  [16.5, 'black-hole', 'Space.'],
  [17.5, 'sparko', 'Sparkles.'],
  [18.5, 'molten-silk'],
  [19.0, 'soap-bubbles'],
  [19.5, 'thermal-body'],
  [20.0, 'galaxy'],
  [20.5, 'synthwave'],
  [21.0, 'rainbow-flame'],
  [21.5, 'kaleido-bloom'],
];
const MONTAGE_SPEED = 1.6;
const FLASHES = [[7.5, 0.9], [13.5, 0.5], ...CUTS.slice(1).map(([at]) => [at, at < 18.5 ? 0.45 : 0.25]), [22, 0.25], [32, 0.45], [37, 0.35], [43.75, 0.8]];

// ---- Scene state (filled in by setup)

const S = {};

async function setup() {
  await Promise.all(['700 100px Outfit', '900 100px Outfit', '500 20px Inter', '600 20px Inter', '500 20px "JetBrains Mono"'].map((f) => document.fonts.load(f)));
  await document.fonts.ready;
  R = new Renderer(document.createElement('canvas'), { preserveDrawingBuffer: true });

  setPlates(params.has('plates'));

  // Words
  for (const id of ['v1', 'v2', 'v3', 'v4', 'f1', 'th1', 'th2', 'wall-h', 'studio-h', 'life-h', 'export-h', 'tagline']) S[id] = split($(`#${id}`));

  // Grain: one noise tile, shifted every frame.
  const tile = document.createElement('canvas');
  tile.width = tile.height = 256;
  const g = tile.getContext('2d');
  const img = g.createImageData(256, 256);
  let seed = 7;
  const rand = () => ((seed = (seed * 16807) % 2147483647) / 2147483647);
  for (let i = 0; i < img.data.length; i += 4) {
    const v = 128 + (rand() - 0.5) * 255;
    img.data[i] = img.data[i + 1] = img.data[i + 2] = v;
    img.data[i + 3] = 255;
  }
  g.putImageData(img, 0, 0);
  $('#grain').style.backgroundImage = `url(${tile.toDataURL()})`;

  // Presets used across the story
  S.title = presetState('aura-phantom-arc');
  S.cuts = CUTS.map(([at, id, word]) => ({ at, id, word, state: presetState(id), name: presetName(id) }));
  S.final = presetState('aura-galactic-bloom');
  S.laptop = presetState('aura-nova');
  S.phone = presetState('molten-silk');

  setupWall();
  setupStudio();
  setupLife();

  // Measure the finished layouts (every scene visible, nothing transformed).
  for (const el of $$('.scene')) el.style.display = 'block';
  const r = (el) => el.getBoundingClientRect();
  const star = r($('#wm-star'));
  S.star = { x: star.left, y: star.top, size: 250 * 0.17 };
  S.swatchXY = $$('#swatches i').map((el) => { const b = r(el); return [b.left + b.width / 2, b.top + b.height / 2]; });
  const sl = r($('#warp-knob').parentElement);
  S.warpSlider = { x: sl.left, y: sl.top + sl.height / 2, w: sl.width };
  const tab = r($('#tabs [data-tab="curves"]'));
  S.tabXY = [tab.left + tab.width / 2, tab.top + tab.height / 2];
  const cv = r($('#studio-canvas'));
  S.studioCanvas = { x: cv.left, y: cv.top, w: cv.width, h: cv.height };
  const lt = $('.lane-track');
  S.laneTrack = { x: lt.offsetLeft, w: lt.offsetWidth };
  for (const el of $$('.scene')) el.style.display = 'none';
}

// ---- 5. Wall: 11 × 9 thumbnails on a tilted plane, the camera pulling back from one of them

const COLS = 11;
const ROWS = 9;
const PITCH_X = 348;
const PITCH_Y = 208;
const CENTER = [4, 5]; // kaleido-bloom: the montage's last shot
const TARGET = [3, 7]; // aurora: the next scene's design
const tileCenter = ([row, col]) => [col * PITCH_X + 160, row * PITCH_Y + 90];

function setupWall() {
  const skip = new Set(['kaleido-bloom', 'aurora', 'true-black', 'slide-deck', 'cloud-dancer', 'studio-backdrop', 'brand-wall', 'graph-paper', 'paper', 'midnight-blue', 'lock-screen', 'frosted-title']);
  const pool = SCENE_PRESETS.map((p) => p.id).filter((id) => !skip.has(id));
  // A fixed shuffle, so neighbouring tiles differ.
  let seed = 11;
  const rand = () => ((seed = (seed * 48271) % 2147483647) / 2147483647);
  for (let i = pool.length - 1; i > 0; i--) {
    const j = Math.floor(rand() * (i + 1));
    [pool[i], pool[j]] = [pool[j], pool[i]];
  }
  const plane = $('#plane');
  S.wallLive = {};
  let k = 0;
  for (let row = 0; row < ROWS; row++) {
    for (let col = 0; col < COLS; col++) {
      const c = document.createElement('canvas');
      const live = row === CENTER[0] && col === CENTER[1] ? 'kaleido-bloom' : row === TARGET[0] && col === TARGET[1] ? 'aurora' : null;
      if (live) {
        c.width = 1280;
        c.height = 720;
        S.wallLive[live] = { canvas: c, state: live === 'kaleido-bloom' ? S.cuts.at(-1).state : presetState('aurora') };
      } else {
        c.width = 320;
        c.height = 180;
        const st = presetState(pool[k++ % pool.length]);
        paint(c, st, 0.3, 1);
      }
      plane.append(c);
    }
  }
  paint(S.wallLive.aurora.canvas, S.wallLive.aurora.state, loopT(S.wallLive.aurora.state, 24.4), 0.5);
}

function wall(t) {
  const [kx, ky] = tileCenter(CENTER);
  const [ax, ay] = tileCenter(TARGET);
  let s;
  let rx;
  let rz;
  let cx = kx;
  let cy = ky;
  if (t < 23.8) {
    const p = P(t, 22, 23.8, E.outExpo);
    const q = P(t, 22, 23.8, E.inOutCubic);
    s = Math.exp(lerp(Math.log(6), Math.log(0.62), p));
    rx = 34 * q;
    rz = -12 * q;
  } else if (t < 24.85) {
    const p = P(t, 23.8, 24.85);
    s = lerp(0.62, 0.58, p);
    rx = 34;
    rz = lerp(-12, -14, p);
  } else {
    const p = P(t, 24.85, 25.7, E.inOutCubic);
    s = Math.exp(lerp(Math.log(0.58), Math.log(6), E.inOutExpo(clamp01((t - 24.85) / 0.85))));
    rx = lerp(34, 0, p);
    rz = lerp(-14, 0, p);
    cx = lerp(kx, ax, p);
    cy = lerp(ky, ay, p);
  }
  $('#plane').style.transform = `translate(960px, 540px) rotateX(${rx.toFixed(3)}deg) rotateZ(${rz.toFixed(3)}deg) scale(${s.toFixed(4)}) translate(${(-cx).toFixed(2)}px, ${(-cy).toFixed(2)}px)`;

  if (t < 23.9) {
    const L = S.wallLive['kaleido-bloom'];
    paint(L.canvas, L.state, loopT(L.state, t, MONTAGE_SPEED, 0.2), t < 22.4 ? SCALE : 0.4);
  }
  if (t > 24.6) {
    const L = S.wallLive.aurora;
    paint(L.canvas, L.state, loopT(L.state, t), t > 25.2 ? SCALE : 0.4);
  }

  const scrim = P(t, 23, 23.6) * (1 - P(t, 24.6, 25));
  $('#wall-scrim').style.opacity = scrim.toFixed(3);
  rise($('#wall-eyebrow'), t, 23.05, 24.6);
  words(S['wall-h'], t, 23.15, 24.62);
  rise($('#wall-p'), t, 23.45, 24.65);
}

// ---- 6. Studio: colors in one click, a slider drag, then a curve drag

const MOODS = [38, 85, 148, 195, 252, 298, 350];
const CLICKS = [[26.4, 5], [27.0, 0], [27.6, 4]]; // [time, mood index]
const CURVE_DRAG = 3;

function setupStudio() {
  S.aurora = presetState('aurora');
  S.shift = hueShifter(S.aurora);
  S.auroraBase = presetState('aurora');
  S.comet = presetState('comet-light');
  S.cometStart = S.comet.elements[0].points.map((p) => [...p]);
  const sw = $('#swatches');
  S.swatches = MOODS.map((h) => {
    const i = document.createElement('i');
    i.style.background = `oklch(0.72 0.16 ${h})`;
    sw.append(i);
    return i;
  });
  S.handles = S.cometStart.map((_, j) => {
    const c = document.createElementNS('http://www.w3.org/2000/svg', 'circle');
    c.setAttribute('r', '9');
    if (j === CURVE_DRAG) c.classList.add('hot');
    $('#ce-handles').append(c);
    return c;
  });
  // Hue targets, unwrapped so each change takes the short way round.
  let prev = 0;
  S.hueKeys = [[0, 0]];
  for (const [at, m] of CLICKS) {
    let d = MOODS[m] - S.shift.hue;
    while (d - prev > 180) d -= 360;
    while (d - prev < -180) d += 360;
    S.hueKeys.push([at, prev], [at + 0.6, d]);
    prev = d;
  }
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

function studio(t) {
  const scene = $('#s-studio');
  scene.style.opacity = P(t, 25.62, 25.72).toFixed(3);

  // The window flies from full screen (the wall's tile) to its place.
  const p = P(t, 25.62, 26.4, E.outExpo);
  const s = lerp(1920 / 1100, 1, p);
  const tx = lerp(260 - 550 * (1920 / 1100), 0, p);
  const ty = lerp(390 - 394 * (1920 / 1100), 0, p);
  $('#win').style.transform = `translate(${tx.toFixed(2)}px, ${ty.toFixed(2)}px) scale(${s.toFixed(4)})`;
  $('#win').style.borderRadius = `${(22 / s).toFixed(1)}px`;

  rise($('#studio-eyebrow'), t, 26.1);
  words(S['studio-h'], t, 26.2);
  rise($('#studio-p'), t, 26.6);

  const curves = t >= 29.3;
  const canvas = $('#studio-canvas');
  const warpV = track(t, [[28.15, 0.35], [28.75, 0.85]]);
  const grainV = 0.3 + 0.12 * Math.sin(t * 1.7);
  if (!curves) {
    const st = S.aurora;
    S.shift.apply(st, track(t, S.hueKeys, E.outCubic));
    st.distort.warp = S.auroraBase.distort.warp * (0.45 + 1.1 * warpV);
    st.effects.grain = 0.03 + 0.32 * grainV;
    paint(canvas, st, loopT(st, t));
  } else {
    const st = S.comet;
    const route = [S.cometStart[CURVE_DRAG], [0.66, 0.2], [0.27, 0.3], [0.58, 0.58], S.cometStart[CURVE_DRAG]];
    const keys = route.map((pt, i) => [29.75 + i * 0.55, pt]);
    const pts = st.elements[0].points;
    pts[CURVE_DRAG] = track(t, keys);
    paint(canvas, st, loopT(st, t));
    const px = pts.map(([x, y]) => [x * 1100, y * 700]);
    S.handles.forEach((c, j) => {
      c.setAttribute('cx', px[j][0].toFixed(1));
      c.setAttribute('cy', px[j][1].toFixed(1));
    });
    $('#ce-path').setAttribute('d', throughPoints(px));
  }
  $('#win-title').textContent = curves ? 'Hueloop Studio — Comet Light' : 'Hueloop Studio — Aurora';
  $$('#tabs span').forEach((el) => el.classList.toggle('on', (el.dataset.tab === 'curves') === t >= 29.25));
  $('#panel').style.opacity = (1 - P(t, 29.3, 29.45)).toFixed(3);
  $('#curve-edit').style.opacity = P(t, 29.35, 29.6).toFixed(3);
  $('#hint').style.opacity = (P(t, 29.7, 30.0) * (1 - P(t, 31.6, 31.9))).toFixed(3);

  // Panel state
  let lit = 3; // the swatch nearest aurora's own hue before any click
  for (const [at, m] of CLICKS) if (t >= at) lit = m;
  S.swatches.forEach((el, i) => el.classList.toggle('on', i === lit));
  $('#warp-fill').style.width = `${warpV * 100}%`;
  $('#warp-knob').style.left = `${warpV * 100}%`;
  $('#grain-fill').style.width = `${grainV * 100}%`;
  $('#grain-knob').style.left = `${grainV * 100}%`;
}

/** The cursor's path through the studio, in stage pixels, and its clicks. */
function studioCursor(t) {
  const sw = S.swatchXY;
  const knob = (v) => [S.warpSlider.x + v * S.warpSlider.w, S.warpSlider.y];
  const c = S.studioCanvas;
  const handle = (pt) => [c.x + pt[0] * c.w, c.y + pt[1] * c.h];
  if (t < 29.6) {
    const keys = [
      [25.9, [1700, 1120]],
      [26.3, sw[5]], [26.45, sw[5]],
      [26.9, sw[0]], [27.05, sw[0]],
      [27.5, sw[4]], [27.65, sw[4]],
      [28.1, knob(0.35)], [28.15, knob(0.35)],
      [28.75, knob(0.85)], [28.8, knob(0.85)],
      [29.2, S.tabXY], [29.35, S.tabXY],
      [29.6, handle(S.cometStart[CURVE_DRAG])],
    ];
    return { xy: track(t, keys), clicks: [...CLICKS.map(([at]) => at), 28.15, 29.25] };
  }
  const pts = S.comet.elements[0].points;
  const from = handle(S.cometStart[CURVE_DRAG]);
  const at = t < 29.75 ? track(t, [[29.6, from], [29.75, from]]) : handle(pts[CURVE_DRAG]);
  return { xy: at, clicks: [29.75] };
}

// ---- 7. Life: Teal Eclipse on real keyframes, with the timeline

const LIFE_START = 32.2;
const LIFE_LOOP = 4.5;
const LANES = [
  { path: 'shape.angle', label: 'Beam angle', keys: [[0, 30], [0.5, 76], [1, 30]] },
  { path: 'gradient.stops.4.color', label: 'Beam color', keys: [[0, '#ff8a3a'], [0.34, '#ff4fd8'], [0.67, '#5fe0ff'], [1, '#ff8a3a']] },
  { path: 'elements.0.size', label: 'Lens size', keys: [[0, 0.12], [0.5, 0.2], [1, 0.12]] },
];

function setupLife() {
  const EDGE = [[0, '#e2451a'], [0.34, '#a3208f'], [0.67, '#1a7fa8'], [1, '#e2451a']];
  const toKeys = (keys) => keys.map(([t, v]) => ({ t, v, ease: 'smooth' }));
  const st = presetState('teal-eclipse');
  st.tracks = normalizeTracks([
    ...LANES.map((l) => ({ path: l.path, label: l.label, keys: toKeys(l.keys) })),
    { path: 'gradient.stops.3.color', keys: toKeys(EDGE) },
    { path: 'gradient.stops.5.color', keys: toKeys(EDGE) },
  ]);
  st.anim.duration = LIFE_LOOP;
  st.anim.sway = 0;
  st.elements[0].floatX = 0;
  st.elements[0].floatY = 0;
  S.life = st;
  const lanes = $('#tl-lanes');
  const head = $('#tl-head');
  S.kfs = [];
  for (const l of LANES) {
    const lane = document.createElement('div');
    lane.className = 'lane';
    const name = document.createElement('span');
    name.className = 'lane-name';
    const dot = document.createElement('i');
    dot.className = 'lane-dot';
    if (l.path.endsWith('color')) S.colorDot = dot;
    name.append(dot, l.label);
    const tr = document.createElement('div');
    tr.className = 'lane-track';
    for (const [at] of l.keys) {
      const k = document.createElement('i');
      k.className = 'kf';
      k.style.left = `${at * 100}%`;
      tr.append(k);
      S.kfs.push([k, at]);
    }
    lane.append(name, tr);
    lanes.insertBefore(lane, head);
  }
}

function life(t) {
  const x = (t - LIFE_START) / LIFE_LOOP;
  const lt = x - Math.floor(x);
  const canvas = $('#life-canvas');
  paint(canvas, S.life, lt);
  canvas.style.transform = `scale(${lerp(1.08, 1, P(t, 32, 37, E.outCubic)).toFixed(4)})`;

  rise($('#life-eyebrow'), t, 32.15);
  words(S['life-h'], t, 32.25);
  rise($('#life-p'), t, 32.6);
  rise($('#play-chips'), t, 32.5, Infinity, { dy: -20 });
  rise($('#timeline'), t, 32.35, Infinity, { dy: 80, din: 1 });

  $('#tl-head').style.left = `${(S.laneTrack.x + lt * S.laneTrack.w).toFixed(1)}px`;
  $('#tl-time').textContent = `${(lt * LIFE_LOOP).toFixed(1).padStart(4, '0')} s`;
  S.kfs.forEach(([k, at]) => k.classList.toggle('lit', Math.abs(lt - at) < 0.04 || Math.abs(lt - at) > 0.96));
  S.colorDot.style.background = animate(S.life, lt).gradient.stops[4].color;
  const loops = t >= LIFE_START + LIFE_LOOP ? 2 : 1;
  $('#loop-n').textContent = String(loops);
  const pop = P(t, LIFE_START + LIFE_LOOP, LIFE_START + LIFE_LOOP + 0.4);
  $('#loop-pill').style.transform = `scale(${(1 + 0.18 * Math.sin(Math.PI * pop)).toFixed(3)})`;
}

// ---- 8. Export

function exportScene(t) {
  const out = P(t, 42.3, 42.75, E.inCubic);
  const scene = $('#s-export');
  scene.style.opacity = (1 - out).toFixed(3);
  scene.style.transform = `scale(${(1 - 0.03 * out).toFixed(4)})`;

  rise($('#export-eyebrow'), t, 37.1);
  words(S['export-h'], t, 37.2);

  const lap = P(t, 37.3, 38.2, E.outExpo);
  $('#laptop').style.opacity = lap.toFixed(3);
  $('#laptop').style.transform = `translateY(${((1 - lap) * 140).toFixed(1)}px)`;
  const ph = P(t, 37.6, 38.5, E.outExpo);
  $('#phone').style.opacity = ph.toFixed(3);
  $('#phone').style.transform = `translateY(${((1 - ph) * 200).toFixed(1)}px) rotate(${((1 - ph) * 8).toFixed(2)}deg)`;
  if (lap > 0) paint($('#laptop-canvas'), S.laptop, loopT(S.laptop, t, 1.3));
  if (ph > 0) paint($('#phone-canvas'), S.phone, loopT(S.phone, t, 1.3), Math.min(1, SCALE * 1.3));

  $$('#export-list li').forEach((li, i) => {
    const a = P(t, 37.75 + i * 0.12, 38.55 + i * 0.12, E.outExpo);
    li.style.opacity = a.toFixed(3);
    li.style.transform = `translateX(${((1 - a) * 80).toFixed(1)}px)`;
    const done = P(t, 38.3 + i * 0.7, 39.5 + i * 0.7, E.inOutCubic);
    li.querySelector('.bar i').style.width = `${(done * 100).toFixed(2)}%`;
    const ck = P(t, 39.5 + i * 0.7, 39.85 + i * 0.7, E.outBack);
    li.querySelector('.check').style.transform = `scale(${ck.toFixed(3)})`;
  });
}

// ---- 9. Finale

function finale(t) {
  const canvas = $('#final-canvas');
  const fin = P(t, 42.4, 43.4, E.outCubic);
  canvas.style.opacity = fin.toFixed(3);
  canvas.style.transform = `scale(${lerp(1.12, 1, P(t, 42.4, 48, E.outCubic)).toFixed(4)})`;
  paint(canvas, S.final, loopT(S.final, t, 0.8, 0.05));

  $$('#wordmark .l').forEach((el, i) => {
    const a = P(t, 43.1 + i * 0.04, 43.9 + i * 0.04, E.outExpo);
    el.style.transform = `translate3d(0, ${((1 - a) * 110).toFixed(2)}%, 0)`;
  });
  const spin = 360 * (1 - P(t, 43.2, 44.6, E.outCubic)) + (t - 43) * 12;
  $('#wm-o').style.backgroundImage = `conic-gradient(from ${(200 + spin).toFixed(2)}deg at 49.2% 62%, #ff3d77, #ffb300, #2ee6a6, #3d7dff, #a45cff, #ff3d77)`;
  words(S.tagline, t, 44.35, Infinity, { st: 0.06 });
  const shine = `${(-((t * 0.18) % 1) * 220).toFixed(2)}% 0`;
  S.tagline.forEach((w) => w.classList.contains('shine') && (w.style.backgroundPosition = shine));
  const cta = P(t, 45.0, 45.9, E.outExpo);
  $('#cta .btn').style.opacity = cta.toFixed(3);
  $('#cta .btn').style.transform = `translateY(${((1 - cta) * 30).toFixed(1)}px) scale(${lerp(0.92, 1, cta).toFixed(4)})`;
  rise($('#cta .url'), t, 45.3);
}

// ---- The spark: the thread through the story

function spark(t) {
  const tw = 1 + 0.14 * Math.sin(t * 6.3) + 0.06 * Math.sin(t * 17);
  if (t < 5) {
    const a = P(t, 0.25, 1.2, E.outCubic) * (1 - P(t, 4.6, 4.95, E.inCubic));
    return { x: 960, y: 690, size: 30 * a * tw, rot: t * 18, glow: 0.8 * a };
  }
  if (t >= 6.9 && t < 8.3) {
    const a = P(t, 6.95, 7.25, E.outBack);
    const flare = P(t, 7.2, 7.5, E.inCubic);
    const gone = P(t, 7.5, 8.1, E.outCubic);
    return { x: 960, y: 540, size: (22 * a + 150 * flare) * (1 - gone) * tw, rot: t * 30 + 90 * flare, glow: (0.8 + 2 * flare) * (1 - gone) };
  }
  if (t >= 42.8) {
    const { x: ox, y: oy, size } = S.star;
    const p = P(t, 42.9, 43.75, E.outCubic);
    // A curved flight from below the frame into the "o".
    const [x0, y0, x1, y1] = [260, 1180, 520, 360];
    const x = (1 - p) ** 2 * x0 + 2 * (1 - p) * p * x1 + p * p * ox;
    const y = (1 - p) ** 2 * y0 + 2 * (1 - p) * p * y1 + p * p * oy;
    const land = Math.exp(-Math.max(0, t - 43.75) / 0.12) * (t >= 43.75 ? 1 : 0);
    const endFlare = P(t, 47.35, 47.6, E.outCubic) * (1 - P(t, 47.6, 47.97, E.inCubic));
    const out = P(t, 47.6, 47.97, E.inCubic);
    const inFlight = p < 1 ? 1.4 : 1;
    const sz = (size * inFlight * (1 + 2.2 * land) + 60 * endFlare) * (1 - out) * (p < 1 ? 1 : 1 + 0.08 * Math.sin(t * 5));
    return { x, y, size: sz * P(t, 42.8, 43.0), rot: p < 1 ? 360 * p : 0, glow: (0.5 + 2.5 * land + 1.5 * endFlare) * (1 - out) };
  }
  return null;
}

// ---- One frame

function frame(t) {
  const on = (k) => t >= SCENES[k][0] && t < SCENES[k][1];

  // 1. Void
  show($('#s-void'), on('void'));
  if (on('void')) {
    const swap = { dout: 0.25, stOut: 0.02 };
    words(S.v1, t, 1.0, 1.55, swap);
    words(S.v2, t, 1.8, 2.35, swap);
    words(S.v3, t, 2.6, 3.15, swap);
    words(S.v4, t, 3.4, 4.55, { st: 0.06 });
  }

  // 2. Flat
  show($('#s-flat'), on('flat'));
  if (on('flat')) {
    $('#flat-bg').style.transform = `scale(${lerp(1, 1.05, P(t, 5, 8)).toFixed(4)})`;
    rise($('#file-tag'), t, 5.15, 6.9, { dy: 16 });
    words(S.f1, t, 5.35, 6.85, { st: 0.09 });
  }

  // 3. Ignition and title
  const ring = $('#ignite-ring');
  show($('#s-title'), on('title'));
  if (on('title')) {
    const p = P(t, 7.45, 8.4, E.outQuart);
    const radius = 2300 * p;
    $('#s-title').style.clipPath = p < 1 ? `circle(${radius.toFixed(1)}px at 960px 540px)` : 'none';
    ring.style.display = p > 0 && p < 1 ? 'block' : 'none';
    ring.style.width = ring.style.height = `${(radius * 2).toFixed(1)}px`;
    ring.style.transform = `translate(-50%, -50%)`;
    ring.style.opacity = (1 - p).toFixed(3);
    const canvas = $('#title-canvas');
    canvas.style.transform = `scale(${lerp(1.14, 1, P(t, 7.45, 13.5, E.outCubic)).toFixed(4)})`;
    paint(canvas, S.title, loopT(S.title, t, 1.2, 0.1));
    rise($('#title-chip'), t, 9.2, 12.85, { dy: 20 });
    $('#title-dot').style.transform = `rotate(${(t * 60).toFixed(1)}deg)`;
    words(S.th1, t, 8.35, Infinity, { st: 0.09, din: 0.95 });
    words(S.th2, t, 8.7, Infinity, { st: 0.09, din: 0.95 });
    const shine = `${(-((t * 0.2) % 1) * 220).toFixed(2)}% 0`;
    S.th2.forEach((w) => (w.style.backgroundPosition = shine));
    const out = P(t, 12.85, 13.45, E.inCubic);
    const block = $('.hero-block');
    block.style.opacity = (1 - out).toFixed(3);
    block.style.filter = `blur(${(out * 24).toFixed(2)}px)`;
    block.style.transform = `scale(${(1 + out * 0.06).toFixed(4)})`;
  } else {
    ring.style.display = 'none';
  }

  // 4. Montage
  show($('#s-montage'), on('montage'));
  if (on('montage')) {
    let i = 0;
    while (i + 1 < S.cuts.length && t >= S.cuts[i + 1].at) i++;
    const cut = S.cuts[i];
    const next = S.cuts[i + 1]?.at ?? 22;
    const canvas = $('#montage-canvas');
    paint(canvas, cut.state, loopT(cut.state, t, MONTAGE_SPEED, 0.2));
    canvas.style.transform = `scale(${lerp(1.07, 1, P(t, cut.at, next, E.outCubic)).toFixed(4)})`;
    const mega = $('#mega');
    if (mega.textContent !== (cut.word || '')) mega.textContent = cut.word || '';
    const a = P(t, cut.at, cut.at + 0.35, E.outExpo);
    const b = P(t, next - 0.12, next);
    mega.style.opacity = (a * (1 - b)).toFixed(3);
    mega.style.filter = `blur(${((1 - a) * 18).toFixed(2)}px)`;
    mega.style.transform = `translateY(-50%) scale(${lerp(1.18, 1, a).toFixed(4)})`;
    $('#live-name').textContent = cut.name;
    rise($('#live-pill'), t, 13.6, Infinity, { dy: 20, din: 0.6 });
    rise($('#counter'), t, 13.6, Infinity, { dy: -20, din: 0.6 });
    const n = Math.round(1 + 145 * P(t, 13.5, 21.9, E.inCubic));
    $('#counter-n').textContent = String(n).padStart(3, '0');
  }

  // 5–9
  show($('#s-wall'), on('wall'));
  if (on('wall')) wall(t);
  show($('#s-studio'), on('studio'));
  if (on('studio')) studio(t);
  show($('#s-life'), on('life'));
  if (on('life')) life(t);
  show($('#s-export'), on('export'));
  if (on('export')) exportScene(t);
  show($('#s-final'), on('final'));
  if (on('final')) finale(t);

  // Cursor (studio only)
  const cursor = $('#cursor');
  const click = $('#click');
  const cur = t >= 25.9 && t < 32 ? studioCursor(t) : null;
  show(cursor, !!cur);
  let ripple = null;
  if (cur) {
    const recent = cur.clicks.filter((c) => t >= c && t < c + 0.4).pop();
    const press = cur.clicks.some((c) => Math.abs(t - c) < 0.06) ? 0.85 : 1;
    const enter = P(t, 25.9, 26.1);
    cursor.style.opacity = (enter * (1 - P(t, 31.85, 32))).toFixed(3);
    cursor.style.transform = `translate(${(cur.xy[0] - 8).toFixed(1)}px, ${(cur.xy[1] - 4).toFixed(1)}px) scale(${press})`;
    if (recent !== undefined) ripple = { x: cur.xy[0], y: cur.xy[1], p: (t - recent) / 0.4 };
  }
  show(click, !!ripple);
  if (ripple) {
    const r = 10 + 46 * E.outCubic(ripple.p);
    click.style.width = click.style.height = `${(r * 2).toFixed(1)}px`;
    click.style.transform = `translate(${(ripple.x - r).toFixed(1)}px, ${(ripple.y - r).toFixed(1)}px)`;
    click.style.opacity = (1 - ripple.p).toFixed(3);
  }

  // The spark
  const sp = spark(t);
  const sparkEl = $('#spark');
  show(sparkEl, !!sp && sp.size > 0.2);
  if (sp && sp.size > 0.2) {
    sparkEl.style.transform = `translate(${sp.x.toFixed(2)}px, ${sp.y.toFixed(2)}px)`;
    sparkEl.querySelector('svg').style.transform = `scale(${(sp.size / 100).toFixed(4)}) rotate(${sp.rot.toFixed(2)}deg)`;
    const glow = sparkEl.querySelector('.spark-glow');
    glow.style.opacity = Math.min(1, sp.glow).toFixed(3);
    glow.style.transform = `scale(${(0.25 + (sp.size / 100) * 1.6 * Math.max(1, sp.glow)).toFixed(4)})`;
  }

  // Flashes on the cuts, the final fade, and grain
  let flash = 0;
  for (const [at, k] of FLASHES) if (t >= at) flash += k * Math.exp(-(t - at) / 0.09);
  $('#flash').style.opacity = Math.min(1, flash).toFixed(3);
  $('#fade').style.opacity = P(t, 47.15, 47.75, E.inOutCubic).toFixed(3);
  const f = Math.floor(t * 30);
  $('#grain').style.backgroundPosition = `${(f * 97) % 256}px ${(f * 61) % 256}px`;
}

// ---- Controls

const ready = setup();
window.trailer = {
  duration: DURATION,
  ready,
  async seek(t) {
    await ready;
    frame(t);
  },
  setPlates,
};

ready.then(() => {
  if (params.has('play')) {
    const start = performance.now() - (Number(params.get('t')) || 0) * 1000;
    const loop = (now) => {
      frame(((now - start) / 1000) % DURATION);
      requestAnimationFrame(loop);
    };
    requestAnimationFrame(loop);
  } else {
    frame(Number(params.get('t')) || 0);
  }
  document.title = 'Hueloop trailer · ready';
});
