// Color math: sRGB <-> linear <-> OKLab/OKLCH, gradient baking and palette generation.

export const LUT_SIZE = 1024;

const clamp01 = (v) => (v < 0 ? 0 : v > 1 ? 1 : v);

export function hexToRgb(hex) {
  let h = String(hex).trim().replace(/^#/, '');
  if (h.length === 3) h = h.split('').map((c) => c + c).join('');
  const n = parseInt(h.slice(0, 6), 16);
  if (Number.isNaN(n)) return [0, 0, 0];
  return [((n >> 16) & 255) / 255, ((n >> 8) & 255) / 255, (n & 255) / 255];
}

export function rgbToHex([r, g, b]) {
  const to = (v) => Math.round(clamp01(v) * 255).toString(16).padStart(2, '0');
  return `#${to(r)}${to(g)}${to(b)}`;
}

export function isHex(str) {
  return /^#?([0-9a-f]{3}|[0-9a-f]{6})$/i.test(String(str).trim());
}

export function normalizeHex(str) {
  return rgbToHex(hexToRgb(str));
}

export const toLinear = (c) => (c <= 0.04045 ? c / 12.92 : Math.pow((c + 0.055) / 1.055, 2.4));
export const toSrgb = (c) => (c <= 0.0031308 ? c * 12.92 : 1.055 * Math.pow(c, 1 / 2.4) - 0.055);

export function srgbToLinearRgb(rgb) {
  return rgb.map(toLinear);
}

export function linearToSrgbRgb(rgb) {
  return rgb.map((c) => toSrgb(Math.max(0, c)));
}

export function linearToOklab([r, g, b]) {
  const l = Math.cbrt(0.4122214708 * r + 0.5363325363 * g + 0.0514459929 * b);
  const m = Math.cbrt(0.2119034982 * r + 0.6806995451 * g + 0.1073969566 * b);
  const s = Math.cbrt(0.0883024619 * r + 0.2817188376 * g + 0.6299787005 * b);
  return [
    0.2104542553 * l + 0.793617785 * m - 0.0040720468 * s,
    1.9779984951 * l - 2.428592205 * m + 0.4505937099 * s,
    0.0259040371 * l + 0.7827717662 * m - 0.808675766 * s,
  ];
}

export function oklabToLinear([L, a, b]) {
  const l = (L + 0.3963377774 * a + 0.2158037573 * b) ** 3;
  const m = (L - 0.1055613458 * a - 0.0638541728 * b) ** 3;
  const s = (L - 0.0894841775 * a - 1.291485548 * b) ** 3;
  return [
    4.0767416621 * l - 3.3077115913 * m + 0.2309699292 * s,
    -1.2684380046 * l + 2.6097574011 * m - 0.3413193965 * s,
    -0.0041960863 * l - 0.7034186147 * m + 1.707614701 * s,
  ];
}

export function oklabToOklch([L, a, b]) {
  const C = Math.hypot(a, b);
  let h = (Math.atan2(b, a) * 180) / Math.PI;
  if (h < 0) h += 360;
  return [L, C, h];
}

export function oklchToOklab([L, C, h]) {
  const r = (h * Math.PI) / 180;
  return [L, C * Math.cos(r), C * Math.sin(r)];
}

const inGamut = (rgb) => rgb.every((c) => c >= -1e-4 && c <= 1 + 1e-4);

/** OKLCH -> hex, reducing chroma until the color fits in sRGB. */
export function oklchToHex(L, C, h) {
  let lo = 0;
  let hi = C;
  let rgb = oklabToLinear(oklchToOklab([L, C, h]));
  if (!inGamut(rgb)) {
    for (let i = 0; i < 18; i++) {
      const mid = (lo + hi) / 2;
      if (inGamut(oklabToLinear(oklchToOklab([L, mid, h])))) lo = mid;
      else hi = mid;
    }
    rgb = oklabToLinear(oklchToOklab([L, lo, h]));
  }
  return rgbToHex(linearToSrgbRgb(rgb));
}

export function hexToOklch(hex) {
  return oklabToOklch(linearToOklab(srgbToLinearRgb(hexToRgb(hex))));
}

const lerp = (a, b, t) => a + (b - a) * t;

function toSpace(hex, space) {
  const srgb = hexToRgb(hex);
  if (space === 'srgb') return srgb;
  const lin = srgbToLinearRgb(srgb);
  if (space === 'linear') return lin;
  const lab = linearToOklab(lin);
  if (space === 'oklch') return oklabToOklch(lab);
  return lab;
}

function fromSpace(v, space) {
  if (space === 'srgb') return srgbToLinearRgb(v.map(clamp01));
  if (space === 'linear') return v;
  const lab = space === 'oklch' ? oklchToOklab(v) : v;
  return oklabToLinear(lab);
}

function mixInSpace(a, b, t, space) {
  if (space === 'oklch') {
    // Shortest hue path; achromatic ends borrow the other hue so greys don't swing.
    let ha = a[2];
    let hb = b[2];
    if (a[1] < 0.002) ha = hb;
    if (b[1] < 0.002) hb = ha;
    let dh = hb - ha;
    if (dh > 180) dh -= 360;
    if (dh < -180) dh += 360;
    return [lerp(a[0], b[0], t), lerp(a[1], b[1], t), ha + dh * t];
  }
  return [lerp(a[0], b[0], t), lerp(a[1], b[1], t), lerp(a[2], b[2], t)];
}

const EASINGS = {
  linear: (t) => t,
  smooth: (t) => t * t * (3 - 2 * t),
  smoother: (t) => t * t * t * (t * (t * 6 - 15) + 10),
  ease: (t) => 1 - Math.pow(1 - t, 2.2),
};

export function sortedStops(stops) {
  return [...stops].sort((a, b) => a.pos - b.pos);
}

/**
 * Bake a gradient into a Float32Array (RGBA, linear sRGB) of LUT_SIZE texels.
 */
export function bakeGradient(stops, { space = 'oklab', easing = 'linear' } = {}, size = LUT_SIZE) {
  const sorted = sortedStops(stops);
  const conv = sorted.map((s) => ({ pos: clamp01(s.pos), v: toSpace(s.color, space) }));
  const ease = EASINGS[easing] || EASINGS.linear;
  const out = new Float32Array(size * 4);
  let seg = 0;
  for (let i = 0; i < size; i++) {
    const t = i / (size - 1);
    let rgb;
    if (t <= conv[0].pos) rgb = fromSpace(conv[0].v, space);
    else if (t >= conv[conv.length - 1].pos) rgb = fromSpace(conv[conv.length - 1].v, space);
    else {
      while (seg < conv.length - 2 && t > conv[seg + 1].pos) seg++;
      const a = conv[seg];
      const b = conv[seg + 1];
      const span = b.pos - a.pos;
      const local = span <= 1e-6 ? 1 : ease((t - a.pos) / span);
      rgb = fromSpace(mixInSpace(a.v, b.v, local, space), space);
    }
    out[i * 4] = Math.max(0, Math.min(1, rgb[0]));
    out[i * 4 + 1] = Math.max(0, Math.min(1, rgb[1]));
    out[i * 4 + 2] = Math.max(0, Math.min(1, rgb[2]));
    out[i * 4 + 3] = 1;
  }
  return out;
}

/** Sample a baked LUT at t (0..1) and return a hex color. */
export function sampleLut(lut, t) {
  const size = lut.length / 4;
  const i = Math.round(clamp01(t) * (size - 1)) * 4;
  return rgbToHex(linearToSrgbRgb([lut[i], lut[i + 1], lut[i + 2]]));
}

/** CSS linear-gradient string approximating the baked LUT (for UI swatches). */
export function lutToCss(lut, steps = 24, angle = '90deg') {
  const parts = [];
  for (let i = 0; i <= steps; i++) {
    const t = i / steps;
    parts.push(`${sampleLut(lut, t)} ${(t * 100).toFixed(2)}%`);
  }
  return `linear-gradient(${angle}, ${parts.join(', ')})`;
}

// ---------------------------------------------------------------------------
// Palettes (generated in OKLCH so lightness steps look even)

export const HARMONIES = [
  { id: 'analogous', label: 'Analogous' },
  { id: 'complementary', label: 'Complementary' },
  { id: 'split', label: 'Split complementary' },
  { id: 'triadic', label: 'Triadic' },
  { id: 'tetradic', label: 'Tetradic' },
  { id: 'monochrome', label: 'Monochrome' },
  { id: 'vibrant', label: 'Vibrant' },
  { id: 'pastel', label: 'Pastel' },
  { id: 'neon', label: 'Neon night' },
  { id: 'warm', label: 'Warm' },
  { id: 'cool', label: 'Cool' },
  { id: 'earth', label: 'Earthy' },
  { id: 'midnight', label: 'Midnight' },
];

const HUE_OFFSETS = {
  analogous: [-40, -20, 0, 20, 40],
  complementary: [0, 15, 180, 195, -10],
  split: [0, 150, 210, 20, 170],
  triadic: [0, 120, 240, 20, 140],
  tetradic: [0, 90, 180, 270, 45],
  monochrome: [0, 0, 0, 0, 0],
  vibrant: [0, 60, 150, 220, 300],
  pastel: [0, 50, 120, 200, 280],
  neon: [0, 40, 180, 280, 320],
  warm: [0, 15, 30, 45, -15],
  cool: [0, 25, 50, -25, 75],
  earth: [0, 10, 25, 40, -10],
  midnight: [0, 30, 60, -30, 90],
};

/** Build `n` colors for a harmony starting from a base hue. Returns hex strings, dark → light. */
export function harmonyPalette(kind, baseHue, n, rand = Math.random) {
  const offsets = HUE_OFFSETS[kind] || HUE_OFFSETS.analogous;
  const colors = [];
  for (let i = 0; i < n; i++) {
    const k = n === 1 ? 0.5 : i / (n - 1);
    const h = (baseHue + offsets[i % offsets.length] + (rand() - 0.5) * 12 + 360) % 360;
    let L;
    let C;
    switch (kind) {
      case 'pastel':
        L = 0.78 + k * 0.17;
        C = 0.06 + rand() * 0.05;
        break;
      case 'neon':
        L = i === 0 ? 0.16 : 0.55 + k * 0.3;
        C = i === 0 ? 0.05 : 0.2 + rand() * 0.1;
        break;
      case 'midnight':
        L = 0.12 + k * 0.55;
        C = 0.05 + k * 0.12;
        break;
      case 'earth':
        L = 0.3 + k * 0.55;
        C = 0.04 + rand() * 0.06;
        break;
      case 'monochrome':
        L = 0.18 + k * 0.75;
        C = 0.03 + Math.sin(k * Math.PI) * 0.14;
        break;
      case 'vibrant':
        L = 0.45 + k * 0.4;
        C = 0.18 + rand() * 0.08;
        break;
      default:
        L = 0.25 + k * 0.65;
        C = 0.09 + Math.sin(k * Math.PI) * 0.1 + rand() * 0.03;
    }
    colors.push(oklchToHex(L, C, h));
  }
  return colors;
}
