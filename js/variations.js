// Color variations: every preset in other color moods, made from the preset's own colors. In OKLCH,
// all hues turn together (so a two-color design stays two colors, just in another family) and
// lightness stays, so dark designs stay dark and bright ones stay bright. Designs that are mostly
// gray get a gentle tint instead. Text and pictures keep their colors.
//
// Presets of the styles (Sky, Aurora, Flow, Retro, Mist, Watercolor, Silk, Skyline) use the style's
// own palettes instead: Blue Sky at golden hour, at night, in a storm…

import { hexToOklch, oklchToHex } from './color.js';
import { getPath, setPath } from './state.js';
import { STYLE_MODES, STYLE_PALETTES, styleStops } from './styles.js';

const HEX = /^#[0-9a-f]{6}$/i;
const SKIP = new Set(['text', 'image', 'canvas', 'tracks']);

// Color families, by OKLCH hue (degrees), in the order of the color wheel.
const MOODS = [
  { id: 'ember', name: 'Ember', hue: 38 },
  { id: 'gold', name: 'Gold', hue: 85 },
  { id: 'forest', name: 'Forest', hue: 148 },
  { id: 'teal', name: 'Teal', hue: 195 },
  { id: 'ocean', name: 'Ocean', hue: 252 },
  { id: 'violet', name: 'Violet', hue: 298 },
  { id: 'rose', name: 'Rose', hue: 350 },
];
const SHOWN = 6;

/** Paths of every color in a design (not the text or picture layers; animated colors apart). */
export function colorPaths(state) {
  const out = [];
  const walk = (v, path) => {
    if (typeof v === 'string') {
      if (HEX.test(v)) out.push(path);
      return;
    }
    if (!v || typeof v !== 'object') return;
    for (const k of Object.keys(v)) {
      if (!path && SKIP.has(k)) continue;
      walk(v[k], path ? `${path}.${k}` : k);
    }
  };
  walk(state, '');
  return out;
}

const angle = (a, b) => Math.abs(((a - b + 540) % 360) - 180);

/** The design's main hue (saturated colors count most) and how colorful it is. */
function profile(state) {
  let x = 0;
  let y = 0;
  let sum = 0;
  let n = 0;
  for (const path of colorPaths(state)) {
    if (!path.startsWith('gradient.') && !path.startsWith('elements.')) continue;
    const [, C, h] = hexToOklch(getPath(state, path));
    const w = C * C;
    x += Math.cos((h * Math.PI) / 180) * w;
    y += Math.sin((h * Math.PI) / 180) * w;
    sum += C;
    n++;
  }
  const hue = ((Math.atan2(y, x) * 180) / Math.PI + 360) % 360;
  return { hue, chroma: n ? sum / n : 0 };
}

/** Turn every hue by `delta` degrees (grays stay gray). */
const rotate = (delta) => (hex) => {
  const [L, C, h] = hexToOklch(hex);
  return C < 0.012 ? hex : oklchToHex(L, C, (h + delta + 360) % 360);
};
/** Tint a mostly gray design: strongest in the mid tones, gentler in blacks and whites (pure white turns pale). */
const tint = (hue) => (hex) => {
  const [L0, C] = hexToOklch(hex);
  const L = Math.min(0.93, L0);
  const k = Math.sqrt(Math.sin(Math.PI * Math.min(1, Math.max(0, L))));
  return oklchToHex(L, Math.max(C, 0.07 * k), hue);
};
const mono = (hex) => {
  const [L, C] = hexToOklch(hex);
  return oklchToHex(L, Math.min(C, 0.01), 255);
};

/** Recolor `state` with the colors of `base` passed through `fn` (only where the paths still exist). */
function recolor(state, base, fn) {
  for (const path of colorPaths(base)) {
    if (typeof getPath(state, path) === 'string') setPath(state, path, fn(getPath(base, path)));
  }
  // Animated colors: the same change for every key and wave color.
  const map = (v) => (typeof v === 'string' && HEX.test(v) ? fn(v) : v);
  for (const bt of base.tracks || []) {
    const tr = (state.tracks || []).find((t) => t.path === bt.path);
    if (!tr) continue;
    bt.keys?.forEach((k, i) => {
      if (tr.keys?.[i]) tr.keys[i].v = map(k.v);
    });
    if (bt.wave && tr.wave) {
      tr.wave.from = map(bt.wave.from);
      tr.wave.to = map(bt.wave.to);
    }
  }
  state.palette = '';
}

/**
 * Turn all of a design's hues by any angle (for smooth color sweeps, e.g. on the home page). `hue`
 * is the design's main hue; apply(state, delta) recolors a state from `base` in place.
 */
export function hueShifter(base) {
  return { hue: profile(base).hue, apply: (state, delta) => recolor(state, base, rotate(delta)) };
}

/**
 * The color variations of a preset, from its own (unedited) state: "Original" plus up to six color
 * families (skipping the one it already has) and, for colorful designs, a near-monochrome one.
 * Each has { id, name, apply(state) }; apply recolors a state in place.
 */
export function presetVariations(base) {
  if (STYLE_MODES.includes(base.shape?.mode)) return styleVariations(base);
  const { hue, chroma } = profile(base);
  const neutral = chroma < 0.035;
  const out = [{ id: 'original', name: 'Original', apply: (s) => recolor(s, base, (x) => x) }];
  // Around the color wheel, starting after the design's own hue.
  const start = neutral ? 0 : MOODS.findIndex((m) => m.hue > hue);
  const ordered = [...MOODS.slice(Math.max(0, start)), ...MOODS.slice(0, Math.max(0, start))];
  const picks = ordered.filter((m) => neutral || angle(m.hue, hue) > 30).slice(0, SHOWN);
  for (const m of picks) {
    const fn = neutral ? tint(m.hue) : rotate(m.hue - hue);
    out.push({ id: m.id, name: m.name, apply: (s) => recolor(s, base, fn) });
  }
  if (!neutral) out.push({ id: 'mono', name: 'Mono', apply: (s) => recolor(s, base, mono) });
  return out;
}

/** A style preset in each of its style's other palettes (its settings and color spots stay). */
function styleVariations(base) {
  const mode = base.shape.mode;
  const own = base.gradient.stops.map((st) => st.color.toLowerCase()).join();
  const out = [{ id: 'original', name: 'Original', apply: (s) => recolor(s, base, (x) => x) }];
  for (const pal of STYLE_PALETTES[mode]) {
    if (pal.colors.map((c) => c.toLowerCase()).join() === own) continue;
    out.push({
      id: `pal-${pal.name.toLowerCase().replace(/[^a-z0-9]+/g, '-')}`,
      name: pal.name,
      apply: (s) => {
        recolor(s, base, (x) => x);
        s.gradient.stops = styleStops(mode, pal.colors, base.gradient.stops);
      },
    });
  }
  return out;
}
