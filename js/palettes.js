// Cinematic palettes. Colors are applied by lightness, so a palette recolors a design without
// changing its structure: dark areas stay dark, highlights stay bright.

import { hexToRgb, srgbToLinearRgb, linearToOklab, oklabToOklch, oklchToHex } from './color.js';

export const PALETTE_GROUPS = [
  { id: 'film', label: 'Film looks' },
  { id: 'neon', label: 'Neon & night' },
  { id: 'nature', label: 'Light & nature' },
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

  { id: 'silver', name: 'Silver', group: 'mono', colors: ['#0b0b0c', '#2e3033', '#6d7176', '#b5b9bd', '#f2f3f5'], keep: 0.8 },
  { id: 'ink', name: 'Blue Ink', group: 'mono', colors: ['#050608', '#1a1d24', '#3c4250', '#8a90a0', '#e8eaf0'], keep: 0.8 },
  { id: 'warm-grey', name: 'Warm Grey', group: 'mono', colors: ['#100e0c', '#34302b', '#6f675d', '#b4ab9f', '#f3eee6'], keep: 0.8 },
  { id: 'noir-blue', name: 'Noir Blue', group: 'mono', colors: ['#03050a', '#0f1a2e', '#2b3f63', '#7d8fb3', '#e6ecf8'], keep: 0.8 },

  { id: 'ironbow', name: 'Ironbow', group: 'thermal', colors: ['#000000', '#1c0a6e', '#8f0f8a', '#e0301f', '#ff9b00', '#fff066', '#ffffff'], keep: 0 },
  { id: 'thermal-rainbow', name: 'Rainbow Heat', group: 'thermal', colors: ['#000030', '#0020ff', '#00d8ff', '#30ff40', '#ffff00', '#ff2400', '#ffffff'], keep: 0 },
  { id: 'lava-heat', name: 'Lava', group: 'thermal', colors: ['#000000', '#3a0000', '#b01000', '#ff6a00', '#ffe000', '#ffffff'], keep: 0 },
  { id: 'white-hot', name: 'White Hot', group: 'thermal', colors: ['#000000', '#3a3a3a', '#8c8c8c', '#d2d2d2', '#ffffff'], keep: 0 },
  { id: 'arctic-heat', name: 'Cold to Hot', group: 'thermal', colors: ['#00001a', '#00307a', '#00a8c8', '#e8f4ff', '#ffc83a', '#ff4a00'], keep: 0 },
];

const DEFAULT_KEEP = { film: 0.6, neon: 0.5, nature: 0.55, mono: 0.8, thermal: 0 };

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
const ELEMENT_COLOR_KEYS = ['color', 'glowColor', 'rimColor', 'midColor', 'coolColor', 'shadowColor', 'accent', 'hazeColor'];

/**
 * Recolor a state with a palette (mutates). Gradient stops and object colors are mapped by their
 * lightness onto the palette, keeping a share of the original lightness so the design holds.
 */
export function applyPalette(state, palette, { grade = true } = {}) {
  const labs = palette.colors.map(lab);
  const keep = palette.keep ?? DEFAULT_KEEP[palette.group] ?? 0.6;
  const stops = [...state.gradient.stops].sort((a, b) => a.pos - b.pos);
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
  stops.forEach((s) => {
    s.color = map(s.color, s.pos);
  });
  for (const el of state.elements || []) {
    for (const k of ELEMENT_COLOR_KEYS) if (typeof el[k] === 'string') el[k] = map(el[k]);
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
}

/** CSS gradient for a palette swatch. */
export function paletteCss(p) {
  return `linear-gradient(90deg, ${p.colors.map((c, i) => `${c} ${((i / (p.colors.length - 1)) * 100).toFixed(1)}%`).join(', ')})`;
}

/** Palettes the top-bar button cycles through (thermal and mono are opt-in from the panel). */
export const CYCLE = PALETTES.filter((p) => ['film', 'neon', 'nature'].includes(p.group));
