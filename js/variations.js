// Color variations: every preset in other color moods, made from the preset's own colors. In OKLCH,
// all hues turn together (so a two-color design stays two colors, just in another family) and
// lightness stays, so dark designs stay dark and bright ones stay bright. Designs that are mostly
// gray get a tint instead (a stronger one for light on black, so a white glow turns colored), and
// rainbow designs gather their hues around the family's (a turned rainbow is the same rainbow).
// Text and pictures keep their colors.
//
// Presets of the styles (Sky, Aurora, Flow, Retro, Mist, Watercolor, Silk, Skyline…) use the style's
// own palettes instead, when they fit the preset: Blue Sky at golden hour, at night, in a storm…
// And a preset with looks made for it by hand (js/looks.js) shows those.

import { hexToOklch, oklchToHex, bakeGradient, linearToOklab, hexToRgb, srgbToLinearRgb } from './color.js';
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

/**
 * The design's main hue (saturated colors count most), how colorful and how light it is, and
 * whether its hues go all around the wheel (no gap of 150° without a clear color: a rainbow).
 */
function profile(state) {
  let x = 0;
  let y = 0;
  let sum = 0;
  let light = 0;
  let n = 0;
  const hues = [];
  for (const path of colorPaths(state)) {
    if (!path.startsWith('gradient.') && !path.startsWith('elements.')) continue;
    const [L, C, h] = hexToOklch(getPath(state, path));
    const w = C * C;
    x += Math.cos((h * Math.PI) / 180) * w;
    y += Math.sin((h * Math.PI) / 180) * w;
    sum += C;
    if (path.startsWith('gradient.')) light += L;
    if (C > 0.03) hues.push(h);
    n++;
  }
  const stops = state.gradient?.stops?.length || 0;
  hues.sort((a, b) => a - b);
  let gap = hues.length ? 360 - hues[hues.length - 1] + hues[0] : 360;
  for (let i = 1; i < hues.length; i++) gap = Math.max(gap, hues[i] - hues[i - 1]);
  const hue = ((Math.atan2(y, x) * 180) / Math.PI + 360) % 360;
  return { hue, chroma: n ? sum / n : 0, light: stops ? light / stops : 0.5, rainbow: hues.length >= 4 && gap < 150 };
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
/** Tint light on black (a white ring, sparks, a glow): the lights take the color, the black stays black. */
const glowTint = (hue) => (hex) => {
  const [L0, C] = hexToOklch(hex);
  const L = Math.min(0.86, L0);
  return oklchToHex(L, Math.max(C, 0.13 * Math.min(1, L / 0.6)), hue);
};
/** Gather a rainbow's hues within ±32° of the family's hue (smoothly: neighbors stay neighbors). */
const gather = (center, hue) => (hex) => {
  const [L, C, h] = hexToOklch(hex);
  return C < 0.012 ? hex : oklchToHex(L, C, (hue + 32 * Math.sin(((h - center) * Math.PI) / 180) + 360) % 360);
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
/** Whether a design is near-neutral (blacks, greys, whites): turning its hue would change nothing. */
export function isNeutral(state) {
  return profile(state).chroma < 0.035;
}

export function hueShifter(base) {
  return { hue: profile(base).hue, apply: (state, delta) => recolor(state, base, rotate(delta)) };
}

/**
 * The color variations of a preset, from its own (unedited) state: "Original" plus up to six color
 * families (skipping the one it already has) and, for colorful designs, a near-monochrome one.
 * Each has { id, name, apply(state) }; apply recolors a state in place. `looks`: the preset's own,
 * made by hand ([{ id, name, colors }], one color per gradient stop; see js/looks.js).
 */
export function presetVariations(base, looks = null) {
  if (looks?.length) {
    return [{ id: 'original', name: 'Original', apply: (s) => recolor(s, base, (x) => x) }, ...looks.map((l) => ({
      id: l.id,
      name: l.name,
      apply: (s) => {
        recolor(s, base, (x) => x);
        s.gradient.stops = base.gradient.stops.map((st, i) => ({ ...st, color: l.colors[i] ?? st.color }));
      },
    }))];
  }
  if (STYLE_MODES.includes(base.shape?.mode)) {
    const own = styleVariations(base);
    if (own) return own;
  }
  const { hue, chroma, light, rainbow } = profile(base);
  const neutral = chroma < 0.035;
  const out = [{ id: 'original', name: 'Original', apply: (s) => recolor(s, base, (x) => x) }];
  // Around the color wheel, starting after the design's own hue.
  const start = neutral ? 0 : MOODS.findIndex((m) => m.hue > hue);
  const ordered = [...MOODS.slice(Math.max(0, start)), ...MOODS.slice(0, Math.max(0, start))];
  // (A faintly colored design, like espresso browns, skips its own family too.)
  const own = (m) => angle(m.hue, hue) <= 30 && !rainbow && (!neutral || chroma >= 0.02);
  const picks = ordered.filter((m) => !own(m)).slice(0, SHOWN);
  for (const m of picks) {
    const fn = neutral ? (light < 0.3 ? glowTint(m.hue) : tint(m.hue)) : rainbow ? gather(hue, m.hue) : rotate(m.hue - hue);
    out.push({ id: m.id, name: m.name, apply: (s) => recolor(s, base, fn) });
  }
  if (!neutral) out.push({ id: 'mono', name: 'Mono', apply: (s) => recolor(s, base, mono) });
  return out;
}

const lab = (hex) => linearToOklab(srgbToLinearRgb(hexToRgb(hex)));
const dist = (a, b) => Math.hypot(a[0] - b[0], a[1] - b[1], a[2] - b[2]);
/** How far a set of colors spreads (mean OKLab distance from their average). */
function spread(colors) {
  const p = colors.map(lab);
  const m = [0, 1, 2].map((i) => p.reduce((s, v) => s + v[i], 0) / p.length);
  return p.reduce((s, v) => s + dist(v, m), 0) / p.length;
}
/** Which way lightness runs along the colors: +1 dark → light, -1 light → dark, 0 neither clearly. */
function direction(colors) {
  const L = colors.map((c) => hexToOklch(c)[0]);
  const n = L.length;
  const mi = (n - 1) / 2;
  const ml = L.reduce((a, b) => a + b, 0) / n;
  let sxy = 0;
  let sxx = 0;
  let syy = 0;
  L.forEach((l, i) => {
    sxy += (i - mi) * (l - ml);
    sxx += (i - mi) ** 2;
    syy += (l - ml) ** 2;
  });
  const r = n > 1 && syy > 1e-4 ? sxy / Math.sqrt(sxx * syy) : 0;
  return r > 0.7 ? 1 : r < -0.7 ? -1 : 0;
}
/** A gradient's look, 24 OKLab samples (to tell palettes that would look the same). */
function look(stops, space) {
  const lut = bakeGradient(stops, { space: space || 'oklab' }, 24);
  const out = [];
  for (let i = 0; i < 24; i++) out.push(linearToOklab([lut[i * 4], lut[i * 4 + 1], lut[i * 4 + 2]]));
  return out;
}
const lookDiff = (a, b) => a.reduce((s, v, i) => s + dist(v, b[i]), 0) / a.length;
/** How far apart two sets of colors are, whatever their order and count (each to the other's nearest). */
function setDiff(a, b) {
  const near = (from, to) => from.reduce((s, v) => s + Math.min(...to.map((w) => dist(v, w))), 0) / from.length;
  const pa = a.map(lab);
  const pb = b.map(lab);
  return (near(pa, pb) + near(pb, pa)) / 2;
}

// Styles whose stops are only depth (sheets of paper, back to front): a palette may run either way.
const EITHER_WAY = new Set(['paper', 'flame']);

/**
 * A style preset in each of its style's other palettes (its settings and color spots stay), or null
 * when the palettes don't fit it (a preset of many colors, or sheets of very different papers): then
 * it gets color families like any other design. Palettes that would look like the original or like
 * one already shown are left out.
 */
function styleVariations(base) {
  const mode = base.shape.mode;
  const sorted = [...base.gradient.stops].sort((a, b) => a.pos - b.pos);
  const own = sorted.map((st) => st.color);
  const ownSpread = spread(own);
  const ownWay = direction(own);
  const fits = (colors) => Math.abs(colors.length - own.length) <= 1 && !(ownSpread > 0.12 && spread(colors) < ownSpread * 0.35);
  const palettes = STYLE_PALETTES[mode].filter((pal) => fits(pal.colors));
  if (palettes.length < 3) return null;
  const stopsFor = (pal) => {
    let colors = pal.colors;
    if (EITHER_WAY.has(mode) && ownWay && direction(colors) === -ownWay) colors = [...colors].reverse();
    return styleStops(mode, colors, base.gradient.stops);
  };
  const out = [{ id: 'original', name: 'Original', apply: (s) => recolor(s, base, (x) => x) }];
  // Each shown look: its gradient, and its colors (sheets of paper show each color, not a blend).
  const seen = [{ l: look(base.gradient.stops, base.gradient.space), c: own }];
  for (const pal of palettes) {
    const stops = stopsFor(pal);
    const l = look(stops, base.gradient.space);
    if (seen.some((o) => lookDiff(o.l, l) < 0.03 || setDiff(o.c, pal.colors) < 0.03)) continue;
    seen.push({ l, c: pal.colors });
    out.push({
      id: `pal-${pal.name.toLowerCase().replace(/[^a-z0-9]+/g, '-')}`,
      name: pal.name,
      apply: (s) => {
        recolor(s, base, (x) => x);
        s.gradient.stops = stopsFor(pal);
      },
    });
  }
  return out;
}
