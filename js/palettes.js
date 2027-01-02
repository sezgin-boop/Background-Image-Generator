// Cinematic palettes. Colors are applied by lightness, so a palette recolors a design without
// changing its structure: dark areas stay dark, highlights stay bright.

import { hexToRgb, srgbToLinearRgb, linearToOklab, oklabToOklch, oklchToHex } from './color.js';

export const PALETTE_GROUPS = [
  { id: 'film', label: 'Film looks' },
  { id: 'neon', label: 'Neon & night' },
  { id: 'nature', label: 'Light & nature' },
  { id: 'aura', label: 'Aura' },
  { id: 'mono', label: 'Mono' },
  { id: 'thermal', label: 'Thermal' },
];

/** colors run from shadows to highlights. keep: how much of the design's own lightness survives. */
export const PALETTES = [
  { id: 'teal-orange', name: 'Teal & Orange', group: 'film', colors: ['#06141c', '#0e3440', '#1f6a73', '#c98a52', '#ffd2a0'], grade: ['#0e5a70', '#ffae63'] },
  { id: 'neon-noir', name: 'Neon Noir', group: 'film', colors: ['#07030f', '#2a0b3d', '#9a1f63', '#ff7a3d', '#ffd9a0'], grade: ['#3a1466', '#ff9a52'] },
  { id: 'desert-epic', name: 'Desert Epic', group: 'film', colors: ['#140d08', '#4a2f19', '#9c6636', '#dba56c', '#f6e2c2'], grade: ['#4a3020', '#ffcf8a'] },
  { id: 'digital-rain', name: 'Digital Rain', group: 'film', colors: ['#020805', '#07251a', '#1b5e36', '#63c47e', '#d6ffe0'], grade: ['#0b3a20', '#b8ffcc'] },
  { id: 'moonlit', name: 'Moonlit', group: 'film', colors: ['#04061a', '#15205c', '#2c6a9a', '#c35a9c', '#f5d6f0'], grade: ['#1a2a7a', '#ff9ad6'] },
  { id: 'pastel-symmetry', name: 'Pastel Symmetry', group: 'film', colors: ['#3a2b3d', '#a95f73', '#e59b86', '#f1cfa1', '#fbeee0'] },
  { id: 'tungsten', name: 'Tungsten 800', group: 'film', colors: ['#050d16', '#11324f', '#2f6d93', '#ee6446', '#ffe2c6'], grade: ['#123e66', '#ff7a5a'] },
  { id: 'bleach-bypass', name: 'Bleach Bypass', group: 'film', colors: ['#0d0e0f', '#35393a', '#727872', '#b2b6ab', '#eceee4'], keep: 0.75 },
  { id: 'golden-hour', name: 'Golden Hour', group: 'film', colors: ['#1b0b04', '#62260c', '#cc6428', '#f5b25a', '#fff2cc'], grade: ['#5a2a14', '#ffc06a'] },
  { id: 'blue-hour', name: 'Blue Hour', group: 'film', colors: ['#030814', '#0c2046', '#3a5ca3', '#9a8ed4', '#f2cadb'] },
  { id: 'nordic-noir', name: 'Nordic Noir', group: 'film', colors: ['#090d11', '#1d2830', '#465a64', '#8ca0a6', '#dde6e6'], keep: 0.7 },
  { id: 'portra', name: 'Portrait Film', group: 'film', colors: ['#241713', '#6e4535', '#c08869', '#e6c2a2', '#f9eee2'] },
  { id: 'velvia', name: 'Vivid Slide', group: 'film', colors: ['#07160c', '#1c5a2c', '#d34a26', '#ffae3a', '#fff2bd'] },
  { id: 'crimson-noir', name: 'Crimson Noir', group: 'film', colors: ['#050303', '#290508', '#710a14', '#d6281e', '#ffd8c9'] },
  { id: 'emerald-night', name: 'Emerald Night', group: 'film', colors: ['#020f0b', '#06342a', '#127c5c', '#69dcac', '#e6fff4'] },
  { id: 'sepia', name: 'Sepia', group: 'film', colors: ['#19110b', '#473222', '#8a684a', '#c7a883', '#f1e3cc'], keep: 0.7 },

  { id: 'nightcall', name: 'Nightcall', group: 'neon', colors: ['#0a0414', '#3a0e46', '#e0267f', '#3fcfff', '#fff0fa'], keep: 0.5 },
  { id: 'vaporwave', name: 'Vaporwave', group: 'neon', colors: ['#130a2b', '#46207a', '#ef4fae', '#55dcff', '#fff0ff'], keep: 0.5 },
  { id: 'cyber-lime', name: 'Cyber Lime', group: 'neon', colors: ['#030807', '#0c2a26', '#0f8a70', '#b8ff3a', '#f6ffe0'], keep: 0.5 },
  { id: 'synth-sunset', name: 'Synth Sunset', group: 'neon', colors: ['#12041e', '#4b0f58', '#e0355f', '#ff9a3c', '#ffe79a'], keep: 0.5 },
  { id: 'aurora-night', name: 'Aurora Night', group: 'neon', colors: ['#020612', '#0b2a4a', '#128a8f', '#7ef0a8', '#e2d6ff'], keep: 0.5 },
  { id: 'lavender-haze', name: 'Lavender Haze', group: 'neon', colors: ['#1c152e', '#574787', '#a18bd2', '#e3c7ee', '#fff5fb'], keep: 0.5 },

  { id: 'arctic', name: 'Arctic', group: 'nature', colors: ['#03101a', '#0c3350', '#3d8fbf', '#a9dcf2', '#f4fbff'] },
  { id: 'ember', name: 'Ember', group: 'nature', colors: ['#0a0303', '#3d0806', '#a3200c', '#ff6a1a', '#ffd08a'] },
  { id: 'forest-mist', name: 'Forest Mist', group: 'nature', colors: ['#0a1210', '#1f3a2f', '#4f7a5f', '#a7c4a0', '#eef3e6'] },
  { id: 'ocean-deep', name: 'Ocean Deep', group: 'nature', colors: ['#010812', '#032a4a', '#0a6c8c', '#48c1c9', '#d8fbf6'] },
  { id: 'rose-gold', name: 'Rose Gold', group: 'nature', colors: ['#1f1114', '#5c2f35', '#b56f6c', '#e9b8a2', '#fff0e6'] },
  { id: 'sahara-dusk', name: 'Sahara Dusk', group: 'nature', colors: ['#1a0f14', '#56243a', '#b8543e', '#eca25c', '#ffe7bf'] },

  // Aura: ambient palettes inspired by the Aura Gradients catalog (MIT).
  { id: 'aura-sunrise', name: 'Sunrise Drift', group: 'aura', colors: ['#5a1466', '#e942f7', '#f5a24a', '#c6dcef', '#fbf8f2'] },
  { id: 'aura-amber', name: 'Amber Melt', group: 'aura', colors: ['#4a1c00', '#b3420a', '#f36b1e', '#ffb46a', '#fff7ea'] },
  { id: 'aura-sapphire', name: 'Midnight Sapphire', group: 'aura', colors: ['#0b0e24', '#14193c', '#2d3787', '#8d95dc', '#eceefa'] },
  { id: 'aura-nova', name: 'Aurora Nova', group: 'aura', colors: ['#00064a', '#0a2ff0', '#e942f7', '#f7a442', '#fff4e8'], grade: ['#0a1a8a', '#ffb070'] },
  { id: 'aura-skyline', name: 'Neon Skyline', group: 'aura', colors: ['#0a0418', '#6d28d9', '#e879f9', '#22d3ee', '#eafcff'] },
  { id: 'aura-phantom', name: 'Phantom Arc', group: 'aura', colors: ['#000000', '#02041c', '#0c18d2', '#6f8bff', '#e4d2cf'], grade: ['#050a3a', '#a8b8ff'] },
  { id: 'aura-borealis', name: 'Aurora Borealis', group: 'aura', colors: ['#01050d', '#0f4c41', '#10b981', '#67e8f9', '#e0fff6'] },
  { id: 'aura-cotton', name: 'Cotton Candy', group: 'aura', colors: ['#5b2a86', '#c084fc', '#f472b6', '#fdba74', '#fff7ed'] },
  { id: 'aura-tokyo', name: 'Neon Tokyo', group: 'aura', colors: ['#0a0014', '#b0105e', '#ff00ff', '#00e5ff', '#ffff9e'] },
  { id: 'aura-cosmic', name: 'Cosmic Dust', group: 'aura', colors: ['#05030f', '#4c2e94', '#8b5cf6', '#0b8a96', '#e0f7ff'] },
  { id: 'aura-blood', name: 'Blood Aurora', group: 'aura', colors: ['#0a0000', '#9e140a', '#ff2800', '#ff8a3a', '#ffd9b0'], grade: ['#3a0505', '#ffb070'] },
  { id: 'aura-terracotta', name: 'Terracotta', group: 'aura', colors: ['#3a1206', '#b8390c', '#f26b10', '#fdc58a', '#ffedd5'] },
  { id: 'aura-jade', name: 'Frosted Jade', group: 'aura', colors: ['#063b33', '#10b981', '#06b6d4', '#6ee7b7', '#ecfdf5'] },
  { id: 'aura-rose', name: 'Rose Quartz', group: 'aura', colors: ['#6b1d3a', '#e11d48', '#fb7185', '#fda4af', '#ffe4e6'] },
  { id: 'aura-silver', name: 'Silver Mist', group: 'aura', colors: ['#2a2638', '#8278a0', '#a0a0b4', '#c8c8d2', '#f7f7fa'], keep: 0.7 },
  { id: 'aura-indigo', name: 'Midnight Film', group: 'aura', colors: ['#0b0a1f', '#231f6b', '#4338ca', '#6366f1', '#c7d2fe'] },

  { id: 'silver', name: 'Silver', group: 'mono', colors: ['#0b0b0c', '#2e3033', '#6d7176', '#b5b9bd', '#f2f3f5'], keep: 0.8 },
  { id: 'ink', name: 'Blue Ink', group: 'mono', colors: ['#050608', '#1a1d24', '#3c4250', '#8a90a0', '#e8eaf0'], keep: 0.8 },
  { id: 'warm-grey', name: 'Warm Grey', group: 'mono', colors: ['#100e0c', '#34302b', '#6f675d', '#b4ab9f', '#f3eee6'], keep: 0.8 },
  { id: 'noir-blue', name: 'Noir Blue', group: 'mono', colors: ['#03050a', '#0f1a2e', '#2b3f63', '#7d8fb3', '#e6ecf8'], keep: 0.8 },
  { id: 'film-noir', name: 'Film Noir', group: 'mono', colors: ['#000000', '#262626', '#6b6b6b', '#bdbdbd', '#ffffff'], keep: 0.8, isNew: true },
  { id: 'hard-mono', name: 'Hard Contrast', group: 'mono', colors: ['#000000', '#0d0d0d', '#454545', '#e3e3e3', '#ffffff'], keep: 0.45, isNew: true },
  { id: 'graphite', name: 'Graphite', group: 'mono', colors: ['#08090a', '#1c1d20', '#393c41', '#6f7379', '#c3c6ca'], keep: 0.75, isNew: true },
  { id: 'pearl', name: 'Pearl', group: 'mono', colors: ['#6e6c6a', '#a19e9a', '#cfccc7', '#ebe9e5', '#fbfaf8'], keep: 0.8, isNew: true },
  { id: 'selenium', name: 'Selenium', group: 'mono', colors: ['#050607', '#22262a', '#5a6066', '#aab0b4', '#f1f3f2'], keep: 0.8, isNew: true },
  { id: 'cyanotype', name: 'Cyanotype', group: 'mono', colors: ['#02101f', '#0a2d55', '#1f5c98', '#7da6cf', '#e8f1f8'], keep: 0.75, isNew: true },
  { id: 'charcoal-cream', name: 'Charcoal & Cream', group: 'mono', colors: ['#141210', '#2c2824', '#5e564d', '#cfc4b2', '#f7f1e6'], keep: 0.8, isNew: true },
  { id: 'mocha-mono', name: 'Mocha', group: 'mono', colors: ['#120c08', '#33241a', '#6b4e3a', '#b0937a', '#efe2d4'], keep: 0.8, isNew: true },
  { id: 'gold-mono', name: 'Gold Leaf', group: 'mono', colors: ['#120d05', '#3a2b10', '#7a5c24', '#c9a764', '#f7ecd0'], keep: 0.75, isNew: true },
  { id: 'sage-mono', name: 'Sage', group: 'mono', colors: ['#0c100d', '#232b25', '#4e5c51', '#96a497', '#e6ede6'], keep: 0.8, isNew: true },
  { id: 'slate-mono', name: 'Slate', group: 'mono', colors: ['#07090c', '#1c232b', '#44505d', '#8d99a6', '#e9eef2'], keep: 0.8, isNew: true },
  { id: 'teal-mono', name: 'Deep Teal', group: 'mono', colors: ['#030b0d', '#0d2a30', '#1f5a63', '#6fa3a9', '#dff0f1'], keep: 0.75, isNew: true },
  { id: 'rose-mono', name: 'Dusty Rose', group: 'mono', colors: ['#140c0e', '#382329', '#6e4a52', '#b6939a', '#f4e6e8'], keep: 0.8, isNew: true },
  { id: 'plum-mono', name: 'Plum', group: 'mono', colors: ['#0e0812', '#2a1a36', '#553a6b', '#9d86b0', '#efe6f5'], keep: 0.8, isNew: true },

  { id: 'ironbow', name: 'Ironbow', group: 'thermal', colors: ['#000000', '#1c0a6e', '#8f0f8a', '#e0301f', '#ff9b00', '#fff066', '#ffffff'], keep: 0 },
  { id: 'thermal-rainbow', name: 'Rainbow Heat', group: 'thermal', colors: ['#000030', '#0020ff', '#00d8ff', '#30ff40', '#ffff00', '#ff2400', '#ffffff'], keep: 0 },
  { id: 'lava-heat', name: 'Lava', group: 'thermal', colors: ['#000000', '#3a0000', '#b01000', '#ff6a00', '#ffe000', '#ffffff'], keep: 0 },
  { id: 'white-hot', name: 'White Hot', group: 'thermal', colors: ['#000000', '#3a3a3a', '#8c8c8c', '#d2d2d2', '#ffffff'], keep: 0 },
  { id: 'arctic-heat', name: 'Cold to Hot', group: 'thermal', colors: ['#00001a', '#00307a', '#00a8c8', '#e8f4ff', '#ffc83a', '#ff4a00'], keep: 0 },
];

const DEFAULT_KEEP = { film: 0.6, neon: 0.5, nature: 0.55, aura: 0.5, mono: 0.8, thermal: 0 };

const lab = (hex) => linearToOklab(srgbToLinearRgb(hexToRgb(hex)));

/** Sample a palette ramp (OKLab, linear between colors) at t in 0..1. */
function ramp(labs, t) {
  const x = Math.min(1, Math.max(0, t)) * (labs.length - 1);
  const i = Math.min(labs.length - 2, Math.floor(x));
  const f = x - i;
  return labs[i].map((v, k) => v + (labs[i + 1][k] - v) * f);
}

function toHex([L, a, b]) {
  const [, C, h] = oklabToOklch([L, a, b]);
  return oklchToHex(Math.min(1, Math.max(0, L)), C, h);
}

/** Every color in an object's color fields (element colors live under these keys). */
const ELEMENT_COLOR_KEYS = ['color', 'glowColor', 'rimColor', 'midColor', 'coolColor', 'shadowColor', 'accent', 'hazeColor', 'tailColor'];

// Palettes applied one after another all start from the design's own colors (the ones it had
// before the first of them), so they replace each other instead of stacking up and drifting
// darker. Once a color is changed by hand, the colors as they are become the new starting point.
let paletteChain = null; // { base: snapshot, after: JSON of the colors the last palette left }
function colorSnapshot(state) {
  const a = state.adjust || {};
  return {
    stops: state.gradient.stops.map((s) => s.color),
    els: (state.elements || []).map((el) => ELEMENT_COLOR_KEYS.map((k) => el[k])),
    shapes: (state.shapes || []).map((s) => s.color),
    tracks: (state.tracks || []).map((tr) => ({ keys: (tr.keys || []).map((k) => (typeof k.v === 'string' ? k.v : null)), from: tr.wave?.from, to: tr.wave?.to })),
    grade: [a.split, a.shadowTint, a.highlightTint],
    recolor: state.recolor ? [state.recolor.flower, state.recolor.ground] : null,
  };
}
function restoreSnapshot(state, snap) {
  if (state.recolor && snap.recolor) [state.recolor.flower, state.recolor.ground] = snap.recolor;
  state.gradient.stops.forEach((s, i) => (s.color = snap.stops[i]));
  (state.elements || []).forEach((el, i) => ELEMENT_COLOR_KEYS.forEach((k, j) => {
    if (typeof snap.els[i]?.[j] === 'string') el[k] = snap.els[i][j];
  }));
  (state.shapes || []).forEach((s, i) => {
    if (typeof snap.shapes[i] === 'string') s.color = snap.shapes[i];
  });
  (state.tracks || []).forEach((tr, i) => {
    const t = snap.tracks[i];
    if (!t) return;
    (tr.keys || []).forEach((k, j) => {
      if (typeof t.keys[j] === 'string') k.v = t.keys[j];
    });
    if (tr.wave) {
      if (typeof t.from === 'string') tr.wave.from = t.from;
      if (typeof t.to === 'string') tr.wave.to = t.to;
    }
  });
  if (state.adjust) [state.adjust.split, state.adjust.shadowTint, state.adjust.highlightTint] = snap.grade;
}

/**
 * Recolor a state with a palette (mutates). Gradient stops and object colors are mapped by their
 * lightness onto the palette, keeping a share of the original lightness so the design holds.
 */
export function applyPalette(state, palette, { grade = true } = {}) {
  const now = JSON.stringify(colorSnapshot(state));
  if (paletteChain && paletteChain.after === now) restoreSnapshot(state, paletteChain.base);
  else paletteChain = { base: colorSnapshot(state), after: '' };
  recolor(state, palette, grade);
  paletteChain.after = JSON.stringify(colorSnapshot(state));
}

/** A palette applied to `state` (mutates it) for a preview: no chain kept, so it never affects the next palette applied for real. */
export function previewPalette(state, palette, { grade = true } = {}) {
  recolor(state, palette, grade);
  return state;
}

// Styles whose stops are parts, not steps from dark to light: where each part sits on a palette
// (Afterlight: space, haze, body, glow, the white-hot core, warm, ember, accent. Afterbloom: shadow,
// sky, middle, petals, second petals, light, heart, leaves).
const PARTS = { afterlight: [0, 0.2, 0.42, 0.68, 1, 0.84, 0.58, 0.5], garden: [0, 0.72, 0.3, 0.86, 0.6, 1, 0.5, 0.18] };

function recolor(state, palette, grade) {
  const labs = palette.colors.map(lab);
  const keep = palette.keep ?? DEFAULT_KEEP[palette.group] ?? 0.6;
  const stops = [...state.gradient.stops].sort((a, b) => a.pos - b.pos);
  const parts = PARTS[state.shape?.mode]?.length === stops.length ? PARTS[state.shape.mode] : null;
  const posOf = (s) => (parts ? parts[stops.indexOf(s)] : s?.pos);
  const Ls = stops.map((s) => lab(s.color)[0]);
  let lo = Math.min(...Ls);
  let hi = Math.max(...Ls);
  const flat = hi - lo < 0.08;
  if (flat) {
    lo = 0;
    hi = 1;
  }
  const byLight = palette.group === 'thermal';
  // t: where a color sits on the palette. Gradient order carries most of the structure (two hues
  // of equal brightness must stay apart); lightness decides the rest. Thermal maps pure brightness.
  const map = (hex, pos) => {
    const [L] = lab(hex);
    const ln = flat ? pos ?? 0.5 : (L - lo) / (hi - lo || 1);
    const t = byLight || pos == null ? ln : pos * 0.8 + ln * 0.2;
    const p = ramp(labs, t);
    return toHex([L * keep + p[0] * (1 - keep), p[1], p[2]]);
  };
  // A recolorable picture's colors (its flowers, its background) take the palette color of the
  // gradient stop nearest them, so the flowers land where the design's accent goes.
  const nearestPos = (hex) => {
    const c = lab(hex);
    let best = stops[0];
    let bd = Infinity;
    for (const st of stops) {
      const d = lab(st.color).reduce((a, v, j) => a + (v - c[j]) ** 2, 0);
      if (d < bd) {
        bd = d;
        best = st;
      }
    }
    return posOf(best);
  };
  const rc = state.recolor;
  const rcPos = rc ? { flower: rc.flower && nearestPos(rc.flower), ground: rc.ground && nearestPos(rc.ground) } : {};
  stops.forEach((s) => {
    s.color = map(s.color, posOf(s));
  });
  if (rc) for (const k of ['flower', 'ground']) if (rc[k]) rc[k] = map(rc[k], rcPos[k]);
  for (const el of state.elements || []) {
    for (const k of ELEMENT_COLOR_KEYS) if (typeof el[k] === 'string') el[k] = map(el[k]);
  }
  for (const sh of state.shapes || []) if (typeof sh.color === 'string') sh.color = map(sh.color);
  // Animated colors: recolor every key and wave color the same way.
  for (const tr of state.tracks || []) {
    const m = tr.path.match(/^gradient\.stops\.(\d+)\.color$/);
    const isEl = /^elements\.\d+\.(\w+)$/.test(tr.path) && ELEMENT_COLOR_KEYS.includes(tr.path.split('.')[2]);
    const isShape = /^shapes\.\d+\.color$/.test(tr.path);
    if (!m && !isEl && !isShape) continue;
    const pos = m ? posOf(state.gradient.stops[+m[1]]) : undefined;
    const re = (v) => (typeof v === 'string' && v.startsWith('#') ? map(v, pos) : v);
    tr.keys.forEach((k) => (k.v = re(k.v)));
    if (tr.wave) {
      tr.wave.from = re(tr.wave.from);
      tr.wave.to = re(tr.wave.to);
    }
  }
  if (grade) {
    const adj = state.adjust;
    if (palette.grade) {
      adj.shadowTint = palette.grade[0];
      adj.highlightTint = palette.grade[1];
      adj.split = 0.35;
    } else {
      adj.split = 0;
    }
  }
  state.palette = palette.id;
  state.variation = '';
}

/** CSS gradient for a palette swatch. */
export function paletteCss(p) {
  return `linear-gradient(90deg, ${p.colors.map((c, i) => `${c} ${((i / (p.colors.length - 1)) * 100).toFixed(1)}%`).join(', ')})`;
}

/** Palettes the top-bar button cycles through (thermal and mono are opt-in from the panel). */
export const CYCLE = PALETTES.filter((p) => ['film', 'neon', 'nature', 'aura'].includes(p.group));

// ---------------------------------------------------------------- palettes from pictures

/**
 * The main colors of a picture: k-means in OKLab over a small copy of it, weighted by how much of
 * the picture each color covers. Returns palettes (dark to light) ready for applyPalette.
 */
export function palettesFromImage(img, name = 'Picture') {
  const S = 72;
  const c = document.createElement('canvas');
  const k = S / Math.max(img.naturalWidth || img.width, img.naturalHeight || img.height);
  c.width = Math.max(1, Math.round((img.naturalWidth || img.width) * k));
  c.height = Math.max(1, Math.round((img.naturalHeight || img.height) * k));
  const ctx = c.getContext('2d', { willReadFrequently: true });
  ctx.drawImage(img, 0, 0, c.width, c.height);
  const data = ctx.getImageData(0, 0, c.width, c.height).data;
  const pts = [];
  for (let i = 0; i < data.length; i += 4) {
    if (data[i + 3] < 128) continue;
    pts.push(linearToOklab(srgbToLinearRgb([data[i] / 255, data[i + 1] / 255, data[i + 2] / 255])));
  }
  if (pts.length < 8) return [];
  const K = 7;
  // k-means++ start: spread the first centers apart (deterministic pseudo-random picks).
  let seed = 12345;
  const rnd = () => ((seed = (seed * 1103515245 + 12345) & 0x7fffffff) / 0x7fffffff);
  const d2 = (a, b) => (a[0] - b[0]) ** 2 + (a[1] - b[1]) ** 2 + (a[2] - b[2]) ** 2;
  const centers = [pts[Math.floor(rnd() * pts.length)]];
  while (centers.length < K) {
    const w = pts.map((p) => Math.min(...centers.map((cc) => d2(p, cc))));
    const sum = w.reduce((a, b) => a + b, 0) || 1;
    let r = rnd() * sum;
    let idx = 0;
    while (idx < w.length - 1 && (r -= w[idx]) > 0) idx++;
    centers.push(pts[idx]);
  }
  let counts = new Array(K).fill(0);
  for (let iter = 0; iter < 12; iter++) {
    const acc = centers.map(() => [0, 0, 0]);
    counts = new Array(K).fill(0);
    for (const p of pts) {
      let best = 0;
      let bd = Infinity;
      centers.forEach((cc, j) => {
        const d = d2(p, cc);
        if (d < bd) {
          bd = d;
          best = j;
        }
      });
      acc[best][0] += p[0];
      acc[best][1] += p[1];
      acc[best][2] += p[2];
      counts[best]++;
    }
    centers.forEach((cc, j) => {
      if (counts[j]) centers[j] = acc[j].map((v) => v / counts[j]);
    });
  }
  // Keep the 5 biggest clusters that differ enough, then order them dark to light.
  const order = centers.map((cc, j) => ({ lab: cc, n: counts[j] })).filter((x) => x.n > 0).sort((a, b) => b.n - a.n);
  const picked = [];
  for (const x of order) {
    if (picked.every((p) => d2(p.lab, x.lab) > 0.0025)) picked.push(x);
    if (picked.length === 5) break;
  }
  while (picked.length < 3 && order[picked.length]) picked.push(order[picked.length]);
  picked.sort((a, b) => a.lab[0] - b.lab[0]);
  const natural = picked.map((x) => toHex(x.lab));
  const vivid = picked.map((x) => {
    const [L, a, b] = x.lab;
    const chroma = Math.hypot(a, b);
    const boost = chroma > 1e-4 ? Math.min(0.2, chroma * 1.6) / chroma : 1;
    return toHex([Math.min(0.97, Math.max(0.04, 0.5 + (L - 0.5) * 1.15)), a * boost, b * boost]);
  });
  const deep = picked.map((x, i) => toHex([Math.max(0.03, x.lab[0] * (0.55 + 0.1 * i)), x.lab[1] * 1.2, x.lab[2] * 1.2]));
  return [
    { id: 'picture-natural', name: `${name} · natural`, group: 'picture', colors: natural, keep: 0.35 },
    { id: 'picture-vivid', name: `${name} · vivid`, group: 'picture', colors: vivid, keep: 0.35 },
    { id: 'picture-deep', name: `${name} · night`, group: 'picture', colors: deep, keep: 0.3 },
  ];
}

/** Replace the gradient with a palette's colors (dark to light), keeping the stop positions. */
export function useAsGradient(state, palette) {
  const stops = [...state.gradient.stops].sort((a, b) => a.pos - b.pos);
  const labs = palette.colors.map(lab);
  stops.forEach((st, i) => {
    const t = stops.length === 1 ? 0 : i / (stops.length - 1);
    st.color = toHex(ramp(labs, t));
  });
  state.palette = palette.id;
  state.variation = '';
}
