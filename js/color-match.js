// Colors from one color: cinematic palettes built around a color the person picks, fitted to the
// design they're on. applyPalette (js/palettes.js) maps a design's colors onto a palette by their
// place in the gradient and their lightness, so the design keeps its lights and darks; here the
// picked color is put where the design's own accent is (its most colorful color), so it is the
// color that shows, and the looks around it (tonal, a complementary film grade, analogous, split,
// neon night, pastel, a golden or silver accent, muted film) are the shadows and highlights.

import { hexToRgb, srgbToLinearRgb, linearToOklab, oklabToOklch, oklchToOklab, oklchToHex, hexToOklch, normalizeHex } from './color.js';
import { colorName } from './color-names.js';

const lab = (hex) => linearToOklab(srgbToLinearRgb(hexToRgb(hex)));
const clamp = (v, a, b) => Math.min(b, Math.max(a, v));
const hue = (h) => ((h % 360) + 360) % 360;
/** The shorter way round from hue a to hue b, t of the way. */
const mixHue = (a, b, t) => hue(a + ((((b - a) % 360) + 540) % 360 - 180) * t);

/**
 * Where the design's accent sits on a palette (0..1, as applyPalette reads a gradient: mostly its
 * place in the gradient, a little its lightness), how light the design is overall, and whether it
 * has any color at all.
 */
export function designProfile(state) {
  const stops = [...(state?.gradient?.stops || [])].sort((a, b) => a.pos - b.pos);
  if (!stops.length) return { accent: 0.55, light: 0.5, colorful: false };
  const L = stops.map((s) => lab(s.color));
  const Ls = L.map((x) => x[0]);
  const lo = Math.min(...Ls);
  const hi = Math.max(...Ls);
  const flat = hi - lo < 0.08;
  const tOf = (i) => {
    const ln = flat ? stops[i].pos : (Ls[i] - lo) / (hi - lo || 1);
    return stops[i].pos * 0.8 + ln * 0.2;
  };
  const chroma = L.map(([, a, b]) => Math.hypot(a, b));
  const most = chroma.indexOf(Math.max(...chroma));
  const light = Ls.reduce((a, b) => a + b, 0) / Ls.length;
  // A design with no real color: the picked color goes where its middle tones are.
  const colorful = chroma[most] > 0.03;
  let accent;
  if (colorful) accent = tOf(most);
  else {
    let best = 0;
    Ls.forEach((v, i) => {
      if (Math.abs(v - light) < Math.abs(Ls[best] - light)) best = i;
    });
    accent = tOf(best);
  }
  // Keep a little room on both sides, so there are shadows and highlights around it.
  return { accent: clamp(accent, 0.15, 0.85), light, colorful };
}

/**
 * A palette of n colors (dark to light) through anchors [t, [L, C, h]]: OKLCH between them, the
 * hue the short way round, so the picked color is exactly where its anchor is.
 */
function rampThrough(anchors, n = 9) {
  const pts = [...anchors].sort((a, b) => a[0] - b[0]);
  return Array.from({ length: n }, (_, i) => {
    const t = i / (n - 1);
    let k = 0;
    while (k < pts.length - 2 && t > pts[k + 1][0]) k++;
    const [t0, a] = pts[k];
    const [t1, b] = pts[k + 1];
    const f = clamp((t - t0) / (t1 - t0 || 1), 0, 1);
    // Mixed in OKLab where both have color (smooth), with the hue kept when one side is grey.
    const A = oklchToOklab(a);
    const B = oklchToOklab(b);
    let [Lm, Cm, hm] = oklabToOklch(A.map((v, j) => v + (B[j] - v) * f));
    const apart = Math.abs((((b[2] - a[2]) % 360) + 540) % 360 - 180);
    if (a[1] < 0.02 || b[1] < 0.02) hm = a[1] < 0.02 ? b[2] : a[2];
    else if (apart <= 100) {
      // Near hues go round the wheel (no grey dip); far ones (teal under orange) through neutral,
      // as a film grade does, never through the hues in between.
      hm = mixHue(a[2], b[2], f);
      Cm = Math.max(Cm, a[1] + (b[1] - a[1]) * f * 0.85);
    }
    return oklchToHex(clamp(Lm, 0, 1), Math.max(0, Cm), hm);
  });
}

/** Looks around a color: each gives the anchors below and above it, a grade, and how much of the design's own lightness stays. */
const LOOKS = [
  {
    id: 'tonal', name: 'Tonal',
    make: ([L, C, h]) => [[0, [0.1, C * 0.45, h]], [1, [0.96, C * 0.22, hue(h + 6)]]],
    keep: 0.5,
  },
  {
    id: 'contrast', name: 'Cinematic',
    // Shadows in the opposite hue (teal under orange, green under pink), highlights warm and pale.
    make: ([L, C, h]) => [[0, [0.1, 0.045, hue(h + 180)]], [0.35, [0.3, 0.07, hue(h + 175)]], [1, [0.95, 0.04, mixHue(h, 70, 0.4)]]],
    grade: ([L, C, h]) => [oklchToHex(0.42, 0.08, hue(h + 180)), oklchToHex(0.78, Math.min(0.14, C), h)],
    keep: 0.55,
  },
  {
    id: 'analogous', name: 'Glow',
    make: ([L, C, h]) => [[0, [0.12, C * 0.6, hue(h - 35)]], [0.4, [0.35, C * 0.85, hue(h - 18)]], [1, [0.95, C * 0.3, hue(h + 30)]]],
    keep: 0.5,
  },
  {
    id: 'split', name: 'Split tone',
    make: ([L, C, h]) => [[0, [0.13, 0.05, hue(h + 150)]], [1, [0.93, 0.06, hue(h + 210)]]],
    grade: ([, , h]) => [oklchToHex(0.4, 0.07, hue(h + 150)), oklchToHex(0.8, 0.08, hue(h + 210))],
    keep: 0.55,
  },
  {
    id: 'neon', name: 'Neon night',
    make: ([L, C, h]) => [[0, [0.06, 0.035, hue(h - 60)]], [0.3, [0.2, Math.max(0.1, C), hue(h - 25)]], [1, [0.97, 0.03, h]]],
    vivid: true,
    keep: 0.45,
  },
  {
    id: 'pastel', name: 'Pastel',
    make: ([L, C, h]) => [[0, [0.58, C * 0.35, hue(h + 25)]], [1, [0.98, 0.015, hue(h - 15)]]],
    pastel: true,
    keep: 0.3,
  },
  {
    id: 'accent', name: 'Golden',
    // A warm (or, for a warm color, a cool silver) neutral frame, so the color stands out alone.
    make: ([L, C, h], warm) => (warm
      ? [[0, [0.09, 0.008, 250]], [0.3, [0.28, 0.015, 240]], [1, [0.95, 0.012, 230]]]
      : [[0, [0.1, 0.02, 60]], [0.3, [0.28, 0.035, 65]], [1, [0.95, 0.05, 85]]]),
    name2: (warm) => (warm ? 'Silver' : 'Golden'),
    keep: 0.55,
  },
  {
    id: 'muted', name: 'Muted film',
    make: ([L, C, h]) => [[0, [0.12, 0.02, hue(h + 180)]], [1, [0.9, 0.02, h]]],
    muted: true,
    keep: 0.65,
  },
];

/**
 * Cinematic palettes from one color, fitted to `state` (the design they'll be applied to): one per
 * look, each with the color at the design's accent. Ready for applyPalette.
 */
export function palettesFromColor(input, state) {
  const hex = normalizeHex(String(input || '')) || '#ff7aa8';
  const [L0, C0, h0] = hexToOklch(hex);
  const { accent, light } = designProfile(state);
  const grey = C0 < 0.025;
  const warm = !grey && (h0 < 110 || h0 > 330);
  const name = colorName(hex);
  // A grey has no opposite or neighbors; a dark design turns muddy in pastel.
  const skip = (look) => (grey && ['contrast', 'split', 'analogous'].includes(look.id)) || (look.pastel && light < 0.3);
  return LOOKS.filter((look) => !skip(look)).map((look) => {
    // The color itself, a little brighter on a dark design (so it glows) and softer on a light one.
    let C = C0;
    let Lb = L0;
    if (look.vivid) C = Math.max(C0, 0.16);
    if (look.pastel) {
      C = Math.min(C0, 0.09);
      Lb = Math.max(L0, 0.82);
    }
    if (look.muted) C = C0 * 0.55;
    if (light < 0.35) Lb = Math.max(Lb, 0.42);
    if (light > 0.75 && !look.pastel) Lb = Math.min(Lb, 0.8);
    const base = [Lb, C, h0];
    const anchors = [...look.make([L0, C0, h0], warm), [accent, base]];
    // Keep the order of lightness: below the color darker, above it lighter.
    for (const a of anchors) {
      if (a[0] < accent && a[1][0] > Lb) a[1] = [Lb * 0.5, a[1][1], a[1][2]];
      if (a[0] > accent && a[1][0] < Lb) a[1] = [Math.min(0.98, Lb + (1 - Lb) * 0.7), a[1][1], a[1][2]];
    }
    const lookName = look.name2 ? look.name2(warm) : look.name;
    return {
      id: `color-${look.id}`,
      name: `${name} · ${lookName}`,
      look: lookName,
      group: 'color',
      colors: rampThrough(anchors),
      keep: look.keep,
      ...(look.grade ? { grade: look.grade([L0, C0, h0]) } : {}),
      from: hex,
    };
  });
}
