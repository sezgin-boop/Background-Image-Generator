// Canvas size presets and curated scene presets (partial states merged onto defaults).

import { STYLE_PALETTES, styleStops } from './styles.js';

// The sizes people make most come first (a vertical one among them), then the rest by where it's used.
export const SIZE_PRESETS = [
  { group: 'Most used', items: [
    { id: 'fhd', label: 'Full HD 16:9', w: 1920, h: 1080 },
    { id: 'story', label: 'Story / Reel / TikTok 9:16', w: 1080, h: 1920 },
    { id: 'igpost', label: 'Instagram post 4:5', w: 1080, h: 1350 },
    { id: 'square', label: 'Square 1:1', w: 2048, h: 2048 },
    { id: 'youtube', label: 'YouTube thumbnail', w: 1280, h: 720 },
    { id: '4k', label: '4K UHD', w: 3840, h: 2160 },
    { id: 'iphone', label: 'iPhone wallpaper', w: 1179, h: 2556 },
  ] },
  { group: 'Desktop', items: [
    { id: 'qhd', label: 'QHD 1440p', w: 2560, h: 1440 },
    { id: '5k', label: '5K', w: 5120, h: 2880 },
    { id: 'ultrawide', label: 'Ultrawide 21:9', w: 3440, h: 1440 },
    { id: 'macbook', label: 'MacBook Pro 14″', w: 3024, h: 1964 },
    { id: 'imac', label: 'iMac 24″', w: 4480, h: 2520 },
  ] },
  { group: 'Phone & tablet', items: [
    { id: 'android', label: 'Android QHD+', w: 1440, h: 3120 },
    { id: 'ipad', label: 'iPad Pro 12.9″', w: 2048, h: 2732 },
  ] },
  { group: 'Work', items: [
    { id: 'call', label: 'Zoom / Teams / Meet', w: 1920, h: 1080 },
    { id: 'slides', label: 'Slides 16:9 (4K)', w: 3840, h: 2160 },
    { id: 'linkedin', label: 'LinkedIn banner', w: 1584, h: 396 },
    { id: 'twitter', label: 'X / Twitter header', w: 1500, h: 500 },
    { id: 'a4', label: 'A4 portrait (150 dpi)', w: 1754, h: 2480 },
  ] },
];

export const ALL_SIZES = SIZE_PRESETS.flatMap((g) => g.items);

const stops = (list) =>
  list.map(([pos, color, x = 0.5, y = 0.5]) => ({ pos, color, x, y }));

/** Pattern layer shorthand: only the fields that differ from the layer defaults. */
const layer = (type, o = {}) => ({ type, ...o });

/** Keyframe shorthands: a looping wave, or keys as [t (0..1 of the loop), value, ease]. */
const wave = (path, from, to, o = {}) => ({ path, mode: 'wave', label: o.label, min: o.min, max: o.max, wave: { shape: o.shape || 'sine', from, to, cycles: o.cycles || 1, phase: o.phase || 0 } });
const keyed = (path, list, o = {}) => ({ path, mode: 'keys', label: o.label, min: o.min, max: o.max, keys: list.map(([t, v, ease = 'smooth']) => ({ t, v, ease })) });

// ---- Per-preset "Customize" controls (paths into the document state).
const C = {
  stop: (i, label) => ({ kind: 'color', path: `gradient.stops.${i}.color`, label }),
  stops: (list, label) => ({ kind: 'color', paths: list.map((i) => `gradient.stops.${i}.color`), label }),
  colors: (paths, label) => ({ kind: 'color', paths, label }),
  color: (path, label) => ({ kind: 'color', path, label }),
  num: (path, label, min, max, step = 0.01, o = {}) => ({ kind: 'slider', path, label, min, max, step, ...o }),
  int: (path, label, min, max, o = {}) => ({ kind: 'slider', path, label, min, max, step: 1, integer: true, ...o }),
  seg: (path, label, options) => ({ kind: 'segmented', path, label, options }),
  head: (label, when) => ({ kind: 'head', label, when }),
  el: (i, key, label, min, max, step = 0.01, o = {}) => ({ kind: 'slider', path: `elements.${i}.${key}`, label, min, max, step, ...o }),
  elColor: (i, key, label) => ({ kind: 'color', path: `elements.${i}.${key}`, label }),
  point: (curve, i, label, o = {}) => ({ kind: 'slider', path: `shape.${curve}.${i}.1`, label, min: 0, max: 1, step: 0.005, ...o }),
  pointX: (curve, i, label, o = {}) => ({ kind: 'slider', path: `shape.${curve}.${i}.0`, label, min: 0.02, max: 0.98, step: 0.005, ...o }),
};
const onMotion = (s) => s.output === 'motion';
const SOLID_OPTIONS = [['sphere', 'Ball'], ['torus', 'Donut'], ['cube', 'Cube'], ['pill', 'Pill'], ['gem', 'Gem'], ['plus', '+'], ['asterisk', '*'], ['hash', '#'], ['star', '★']].map(([value, label]) => ({ value, label }));
const MATERIAL_OPTIONS = [['glass', 'Glass'], ['chrome', 'Chrome'], ['clay', 'Clay'], ['iridescent', 'Pearl']].map(([value, label]) => ({ value, label }));
/**
 * Customize for the grid presets: a Grid layer (0) and a Grid marks layer (1) of the same cell size.
 * fine: the grid has fine lines inside each cell; shapes: the marks can be plus signs, dots or
 * crosses; scroll: the grid can travel up the screen.
 */
const GRID_CONTROLS = ({ ground, lines, marks, fine = false, shapes = false, scroll = false }) => [
  C.stops([0, 1, 2], ground), C.color('patterns.0.color', lines), C.num('patterns.0.opacity', `${lines} strength`, 0, 1),
  ...(fine ? [C.num('patterns.0.minor', 'Fine lines', 0, 1)] : []),
  C.color('patterns.1.color', marks), C.num('patterns.1.markSize', marks === 'Dots' ? 'Dot size' : 'Mark size', 0.005, 0.3, 0.001),
  ...(shapes ? [C.seg('patterns.1.markShape', 'Mark', [['plus', '+ Plus'], ['dot', '• Dot'], ['x', '× Cross']].map(([value, label]) => ({ value, label })))] : []),
  { kind: 'slider', paths: ['patterns.0.scale', 'patterns.1.scale'], label: 'Grid size', min: 20, max: 600, step: 0.5, unit: 'px' },
  ...(scroll ? [{ kind: 'slider', paths: ['patterns.0.scrollY', 'patterns.1.scrollY'], label: 'Scroll', min: -6, max: 6, step: 1, integer: true, unit: 'cells', when: onMotion }] : []),
  ctl.grain,
];
const ctl = {
  grain: C.num('effects.grain', 'Grain', 0, 1, 0.005),
  blur: C.num('distort.blur', 'Blur', 0, 1, 0.005),
  glow: C.num('effects.glow', 'Glow', 0, 2),
  warp: C.num('distort.warp', 'Warp', 0, 1.5),
  liquid: C.num('distort.liquid', 'Liquid', 0, 1.5),
  zoom: C.num('shape.zoom', 'Scale', 0.1, 4),
  angle: C.num('shape.angle', 'Angle', 0, 360, 1, { unit: '°' }),
  cx: C.num('shape.cx', 'Focus X', 0, 1, 0.001),
  cy: C.num('shape.cy', 'Focus Y', 0, 1, 0.001),
  soft: C.num('effects.soft', 'Soft focus', 0, 1),
  vignette: C.num('effects.vignette', 'Vignette', 0, 1),
  speed: C.num('anim.duration', 'Loop length', 2, 60, 0.5, { unit: 's', when: onMotion }),
  sway: C.num('anim.sway', 'Sway', 0, 45, 0.5, { unit: '°', when: onMotion }),
  glassCount: C.int('glass.count', 'Glass density', 1, 160),
  glassStrength: C.num('glass.strength', 'Refraction', 0, 2),
  orb: (i = 0) => [
    C.el(i, 'x', 'Ball X', 0, 1, 0.001),
    C.el(i, 'y', 'Ball Y', 0, 1, 0.001),
    C.el(i, 'size', 'Ball size', 0.02, 0.6, 0.001),
    C.el(i, 'strength', 'Refraction', -1, 3),
    C.el(i, 'floatX', 'Ball float X', 0, 0.3, 0.001, { when: onMotion }),
    C.el(i, 'floatY', 'Ball float Y', 0, 0.3, 0.001, { when: onMotion }),
  ],
};

// Ribbon halos: a particle band (element 0) around a solid core ring (element 1). Size, wobble and
// motion are set on both together.
const both = (key) => ['elements.0.' + key, 'elements.1.' + key];
const ribbonHaloControls = [
  C.elColor(1, 'color', 'Core'), C.elColor(0, 'glowColor', 'Band'), C.colors(['elements.0.accent', 'elements.1.accent'], 'Haze'), C.stop(0, 'Background'),
  { kind: 'slider', path: 'elements.0.size', paths: both('size'), label: 'Size', min: 0.05, max: 0.5, step: 0.001 },
  C.el(0, 'spread', 'Band width', 0, 0.15, 0.001), C.el(0, 'offset', 'Open side', 0, 0.3, 0.001), C.el(0, 'strands', 'Strands', 1, 48, 1, { integer: true }),
  C.el(0, 'arc', 'Band drawn', 0.2, 1, 0.01, { hint: 'How much of the circle the band goes round (1 closes it)' }),
  C.el(1, 'arc', 'Core drawn', 0.2, 1, 0.01, { hint: 'How much of the circle the core ring goes round (1 closes it)' }),
  { kind: 'slider', path: 'elements.0.spiral', paths: both('spiral'), label: 'Spiral', min: -0.6, max: 0.6, step: 0.01, hint: 'An open ring winds outward, so its ends pass each other' },
  C.el(0, 'dust', 'Particles', 0, 1), C.el(0, 'haze', 'Haze', 0, 2), C.el(1, 'brightness', 'Core', 0, 2),
  C.head('Motion', onMotion),
  C.el(0, 'spin', 'Band turns', -4, 4, 1, { integer: true, when: onMotion }), C.el(1, 'spin', 'Core turns', -4, 4, 1, { integer: true, when: onMotion }),
  C.el(0, 'orbit', 'Particle orbit', -3, 3, 1, { integer: true, when: onMotion, hint: 'Turns the particles make round the ring per loop' }),
  C.el(0, 'twinkle', 'Twinkle', 0, 1, 0.01, { when: onMotion }),
  { kind: 'slider', path: 'elements.0.flow', paths: both('flow'), label: 'Twist flow', min: -4, max: 4, step: 1, integer: true, when: onMotion },
  ctl.speed,
];

// ---- Film grain: soft, out-of-focus color shapes under heavy grain, each slowly breathing. Four
// shapes (a licking flame, a glowing wave, a chevron stroke, a moon in static) in several looks.
// They move by a slow drift of the warp round a small circle (no swirl), so a 12-second loop stays calm.
const filmDistort = (o) => ({ warp: 0, warpScale: 1, warpDetail: 2, liquid: 0, flow: 0.4, warpStretch: 0, warpStretchAngle: 90, blur: 0, ...o });
const filmEffects = (o) => ({ grain: 0.22, grainSize: 1, grainMono: true, grainBlend: 'overlay', grainFps: 12, glow: 0, vignette: 0, ...o });
const filmAnim = (o) => ({ evolve: 0, drift: 0.05, duration: 12, meshMotion: 0, ...o });
const filmMotion = [
  C.num('anim.drift', 'Drift', 0, 0.3, 0.005, { when: onMotion, hint: 'How far the shapes drift round per loop (0 keeps them still)' }),
  C.int('anim.evolve', 'Swirl', 0, 4, { when: onMotion, hint: 'How many times the shapes swirl and settle per loop, on top of the drift' }),
  ctl.speed,
];
const filmFlame = (list, seed) => ({
  gradient: { space: 'oklab', stops: stops(list) },
  shape: { mode: 'linear', angle: 90, zoom: 1 },
  distort: filmDistort({ warp: 0.6, warpScale: 0.5, liquid: 0.5, warpStretch: 0.3, warpStretchAngle: 80, blur: 0.4, seed }),
  effects: filmEffects(),
  anim: filmAnim({ drift: 0.05 }),
});
const filmFlameControls = [
  C.stop(1, 'Light'), C.stop(2, 'Flame'), C.stop(3, 'Ember'), C.stops([4, 5, 6], 'Shadow'), C.stop(0, 'Haze'),
  ctl.warp, ctl.liquid, ctl.blur, ctl.grain, C.int('distort.seed', 'Seed', 0, 999), ...filmMotion,
];
const filmWave = (list, seed) => ({
  gradient: { space: 'oklab', stops: stops(list) },
  shape: { mode: 'linear', angle: 100, zoom: 1 },
  distort: filmDistort({ warp: 0.85, warpScale: 0.35, warpDetail: 1, liquid: 0.3, blur: 0.45, seed }),
  effects: filmEffects(),
  anim: filmAnim({ drift: 0.04 }),
});
const filmWaveControls = [
  C.stop(3, 'Glow'), C.stops([2, 4], 'Edge'), C.stops([0, 1, 5, 6], 'Deep'), ctl.angle,
  ctl.warp, ctl.blur, ctl.grain, C.int('distort.seed', 'Seed', 0, 999), ...filmMotion,
];
// The chevron: two curves added together, so one gradient band bends into a "<" with a soft apex.
const filmChevron = ([bg, glow, color, core], o = {}) => {
  const T = 0.55, w = o.core ?? 0.04, lo = 0.15, hi = 0.1;
  return {
    gradient: { space: 'oklab', stops: stops([[0, bg], [T - w - lo, bg], [T - w - lo * 0.55, glow], [T - w - lo * 0.18, color], [T - w, core], [T + w, core],
      [T + w + hi * 0.18, color], [T + w + hi * 0.55, glow], [T + w + hi, bg], [1, bg]]) },
    shape: { mode: 'curves', angle: 0, cx: 0.5, cy: 0.5, zoom: 1, combine: 'average', balance: 0.5, curveSmooth: true, wrap: 'clamp', tone: [[0, 0], [1, 1]],
      curveX: [[0, 0], [0.12, 0.12], [0.38, 0.22], [0.65, 0.42], [1, 0.6]], curveY: [[0, 0.6], [0.28, 0.8], [0.5, 0.94], [0.64, 0.69], [0.79, 0.49], [1, 0.12]] },
    distort: filmDistort({ warp: 0.04, warpScale: 0.15, warpDetail: 1, liquid: 0.04, blur: 0.55, seed: 5 }),
    effects: filmEffects({ grain: o.grain ?? 0.42 }),
    anim: filmAnim({ drift: 0.06, sway: 3 }),
  };
};
const filmChevronControls = [
  C.stops([4, 5], 'Stroke'), C.stops([3, 6], 'Color'), C.stops([2, 7], 'Glow'), C.stops([0, 1, 8, 9], 'Background'),
  C.point('curveY', 2, 'Apex reach'), C.pointX('curveY', 2, 'Apex height'), ctl.blur, ctl.grain,
  C.num('anim.sway', 'Sway', 0, 15, 0.5, { unit: '°', when: onMotion }), ...filmMotion,
];
const filmMoon = (list) => ({
  gradient: { space: 'oklab', stops: stops(list) },
  shape: { mode: 'radial', cx: 0.45, cy: 0.5, zoom: 1 },
  distort: filmDistort({ warp: 0.03, warpScale: 0.6, liquid: 0.04, blur: 0.3, seed: 9 }),
  effects: filmEffects({ grain: 0.9, grainSize: 1.2 }),
  anim: filmAnim(),
});
const filmMoonControls = (n) => [
  C.stop(0, 'Moon'), C.stops(range(1, n - 1), 'Glow'), C.stop(n - 1, 'Background'),
  C.num('shape.zoom', 'Size', 0.3, 3), ctl.cx, ctl.cy, C.num('effects.grain', 'Static', 0, 1, 0.005), C.num('effects.grainSize', 'Static size', 0.5, 4),
  ...filmMotion,
];

// Pools (the Pools gradient mode): soft round pools of color that run together where they meet, on
// folded, pebbled paper. Ten stops each: background, haze, glow, ring, middle (two of each).
const filmPools = (list, pools, o = {}) => ({
  gradient: { space: 'oklab', stops: stops(list) },
  shape: { mode: 'pools', pools },
  distort: filmDistort({ warp: 0.03, warpScale: 0.6, blur: 0.2 }),
  effects: filmEffects({ grain: 0.12, ...o.e }),
  texture: { type: 'folded', amount: 0.42, marks: 'light', scale: 0.8, light: -120, tint: 0, seed: 0, flicker: 0, ...o.t },
  anim: { evolve: 0, drift: 0, meshMotion: 0.3, duration: 12 },
  // Laid out as a phone wallpaper; on a wider canvas the pools stay together in the middle.
  objectFrame: 0.52,
});
const filmPoolsControls = [
  C.stops([8, 9], 'Middle'), C.stops([6, 7], 'Ring'), C.stops([4, 5], 'Glow'), C.stops([2, 3], 'Haze'), C.stops([0, 1], 'Background'),
  C.num('shape.pools.0.size', 'Pool 1', 0.03, 0.6, 0.001), C.num('shape.pools.1.size', 'Pool 2', 0.03, 0.6, 0.001), C.num('shape.pools.2.size', 'Pool 3', 0.03, 0.6, 0.001),
  C.num('texture.amount', 'Paper', 0, 1), ctl.grain,
  C.num('anim.meshMotion', 'Wander', 0, 1, 0.01, { when: onMotion, hint: 'How far the pools drift and breathe per loop' }), ctl.speed,
];
// ---- Crimson Haze: bold sweeps of black, white and red smeared like light on a long exposure, under
// fine grain; some seen on a CRT screen. Mesh points [x, y, color, role] are placed per design and
// the warp streaks them along the sweep (angle). Customize groups the colors by role.
const crimsonHaze = (pts, o = {}) => ({
  gradient: { space: 'oklab', stops: pts.map(([x, y, color], i) => ({ pos: i / (pts.length - 1), color, x, y })) },
  shape: { mode: 'mesh', meshSoftness: o.soft ?? 2.2, zoom: 1 },
  distort: filmDistort({ warp: 0.55, warpScale: 0.35, warpDetail: 1, liquid: 0.35, warpStretch: o.stretch ?? 0.5, warpStretchAngle: o.angle ?? 135, blur: 0.32, seed: o.seed ?? 1 }),
  effects: filmEffects({ grain: 0.2, ...o.crt }),
  anim: filmAnim({ drift: 0.05, meshMotion: 0.25 }),
});
const CRT_MASK_OPTIONS = [['dots', 'Dots'], ['grille', 'Grille'], ['slot', 'Slot'], ['lcd', 'LCD']].map(([value, label]) => ({ value, label }));
const crtOn = (s) => s.effects.crt > 0;
/** Colors grouped by role (in order of first use), then the look and a CRT screen. */
const roleColors = (pts) => {
  const roles = [];
  pts.forEach(([, , , role], i) => {
    const r = roles.find((x) => x[0] === role);
    if (r) r[1].push(i);
    else roles.push([role, [i]]);
  });
  return roles.map(([label, idx]) => (idx.length > 1 ? C.stops(idx, label) : C.stop(idx[0], label)));
};
const crimsonControls = (pts) => [
  ...roleColors(pts),
  C.num('distort.warpStretch', 'Streaks', 0, 1, 0.01, { hint: 'How far the colors smear along the sweep' }), ctl.liquid, ctl.blur, ctl.grain,
  C.num('effects.crt', 'CRT screen', 0, 1, 0.01, { hint: 'Shows the design on a picture tube: red, green and blue phosphors behind a mask' }),
  { kind: 'segmented', path: 'effects.crtMask', label: 'Mask', options: CRT_MASK_OPTIONS, when: crtOn },
  C.num('effects.crtSize', 'Mask size', 1.5, 16, 0.1, { unit: 'px', when: crtOn }), C.num('effects.crtScan', 'Scanlines', 0, 1, 0.01, { when: crtOn }),
  C.num('effects.crtMoire', 'Moiré', 0, 1, 0.01, { when: crtOn }),
  C.int('distort.seed', 'Seed', 0, 999), ...filmMotion,
];
// ---- Earth backgrounds: calm earth-tone gradients (stone, clay, sage, sand, slate, teal, cocoa)
// with a subtle grain, softly breathing. Mesh points [x, y, color, role] like Crimson Haze.
const earthTone = (pts, o = {}) => ({
  gradient: { space: 'oklab', stops: pts.map(([x, y, color], i) => ({ pos: i / (pts.length - 1), color, x, y })) },
  shape: { mode: 'mesh', meshSoftness: o.soft ?? 1.3, zoom: 1 },
  distort: filmDistort({ warp: 0.06, warpScale: 0.6, warpDetail: 1, liquid: 0.04, blur: 0.3, seed: o.seed ?? 3 }),
  effects: filmEffects({ grain: 0.07, grainBlend: 'softLight', grainFps: 10 }),
  anim: filmAnim({ drift: 0.03, duration: 14, meshMotion: 0.2 }),
});
const earthControls = (pts) => [
  ...roleColors(pts),
  C.num('shape.meshSoftness', 'Blend', 0.6, 4, 0.01, { hint: 'Lower blends the colors more evenly' }), ctl.grain,
  C.num('anim.meshMotion', 'Breathing', 0, 1, 0.01, { when: onMotion, hint: 'How far the tones drift and breathe per loop' }), ctl.speed,
];

// Crimson Haze and Earth backgrounds: the mesh points of each design ([x, y, color, role]).
const K = '#070506';
const W = '#f6f1ed';
const CRIMSON = {
  CRIMSON_HAZE: [[0.05, 0.08, '#ff5a1f', 'Flare'], [0.25, 0.28, '#e8141e', 'Red'], [0.7, 0.15, K, 'Black'], [0.9, 0.45, K, 'Black'], [0.55, 0.5, K, 'Black'], [0.15, 0.75, W, 'White'], [0.45, 0.95, W, 'White'], [0.85, 0.95, '#f2eeec', 'White']],
  RED_SHUTTER: [[0.1, 0.15, K, 'Black'], [0.4, 0.05, K, 'Black'], [0.08, 0.55, K, 'Black'], [0.42, 0.5, W, 'White'], [0.22, 0.92, W, 'White'], [0.72, 0.25, '#ffd5c8', 'Blush'], [0.8, 0.55, '#e8141e', 'Red'], [0.6, 0.9, '#ff2f6a', 'Pink'], [0.98, 0.85, K, 'Black']],
  PINK_STATIC: [[0.08, 0.1, '#ff2a7a', 'Pink'], [0.3, 0.2, '#c4103e', 'Red'], [0.2, 0.6, K, 'Black'], [0.45, 0.75, K, 'Black'], [0.85, 0.2, W, 'White'], [0.75, 0.6, W, 'White'], [0.95, 0.95, '#f0f2f5', 'White'], [0.55, 0.95, '#b8cbe0', 'Ice']],
  SIGNAL_FLARE: [[0.15, 0.1, K, 'Black'], [0.5, 0.2, K, 'Black'], [0.9, 0.1, '#ff3a14', 'Flare'], [0.95, 0.45, '#ff7a3a', 'Orange'], [0.3, 0.55, K, 'Black'], [0.15, 0.9, W, 'White'], [0.55, 0.85, W, 'White'], [0.8, 0.75, '#ffe1d2', 'Glow']],
  COLD_BURN: [[0.05, 0.15, K, 'Black'], [0.1, 0.8, K, 'Black'], [0.3, 0.6, W, 'White'], [0.55, 0.3, W, 'White'], [0.97, 0.03, '#d6ecf4', 'Ice'], [0.92, 0.55, K, 'Black'], [0.7, 0.85, '#e8141e', 'Red'], [0.5, 0.95, '#ff3f7f', 'Pink'], [0.8, 0.25, W, 'White']],
  BLUSH_EXPOSURE: [[0.08, 0.12, '#ffe6dd', 'Blush'], [0.35, 0.1, W, 'White'], [0.1, 0.55, W, 'White'], [0.45, 0.4, '#ff5a46', 'Coral'], [0.6, 0.62, '#e8141e', 'Red'], [0.85, 0.8, K, 'Black'], [0.4, 0.95, K, 'Black'], [0.95, 0.2, K, 'Black'], [0.7, 0.3, '#ff2f6a', 'Pink']],
  NIGHT_TRANSMISSION: [[0.1, 0.1, K, 'Black'], [0.5, 0.1, K, 'Black'], [0.95, 0.3, K, 'Black'], [0.1, 0.6, '#d4101c', 'Red'], [0.42, 0.62, '#ff2f6a', 'Pink'], [0.2, 0.98, '#8a0a14', 'Deep red'], [0.72, 0.88, W, 'White'], [0.98, 0.7, '#f3f3f1', 'White'], [0.55, 0.4, K, 'Black']],
  SCARLET_DRIFT: [[0.05, 0.1, '#ff4a14', 'Flare'], [0.3, 0.2, '#ffb19a', 'Glow'], [0.6, 0.1, W, 'White'], [0.95, 0.2, W, 'White'], [0.2, 0.6, '#e8141e', 'Red'], [0.45, 0.85, '#2a0508', 'Black'], [0.75, 0.7, K, 'Black'], [0.95, 0.95, W, 'White']],
};
const EARTH = {
  STONE: [[0.1, 0.1, '#d2c6bc', 'Shade'], [0.85, 0.2, '#ddd2c9', 'Light'], [0.2, 0.85, '#e3d9d2', 'Light'], [0.9, 0.9, '#ebe2dc', 'Glow'], [0.5, 0.45, '#d8cdc3', 'Light']],
  BLUSH_CLAY: [[0.1, 0.1, '#fdeee2', 'Light'], [0.9, 0.15, '#fbe0d2', 'Light'], [0.15, 0.9, '#fad8c8', 'Mid'], [0.88, 0.88, '#f6c2ad', 'Deep'], [0.55, 0.5, '#fbdfd1', 'Mid']],
  SAGE_MIST: [[0.1, 0.1, '#d8d9b6', 'Light'], [0.9, 0.1, '#c7c9a5', 'Mid'], [0.2, 0.9, '#b7b995', 'Mid'], [0.85, 0.85, '#a8ab8a', 'Deep'], [0.5, 0.55, '#c9caa6', 'Mid']],
  DUSTY_MAUVE: [[0.1, 0.1, '#a88a82', 'Deep'], [0.9, 0.15, '#b49b92', 'Mid'], [0.45, 0.4, '#d7cbc3', 'Light'], [0.15, 0.88, '#b8a59c', 'Mid'], [0.88, 0.85, '#c5b5ab', 'Light']],
  DESERT_SAND: [[0.1, 0.1, '#e1cfa9', 'Deep'], [0.9, 0.1, '#eadfc4', 'Mid'], [0.2, 0.9, '#efe5cf', 'Light'], [0.85, 0.85, '#f5eedd', 'Light'], [0.55, 0.45, '#e9dcbe', 'Mid']],
  TERRACOTTA_CLAY: [[0.1, 0.1, '#bd5228', 'Deep'], [0.9, 0.1, '#d27a4f', 'Mid'], [0.15, 0.9, '#d98a63', 'Mid'], [0.85, 0.85, '#e8a681', 'Light'], [0.6, 0.7, '#cf6c3f', 'Deep']],
  DRIFTWOOD: [[0.05, 0.08, '#3d3532', 'Deep'], [0.45, 0.4, '#5f544e', 'Mid'], [0.95, 0.95, '#a3958a', 'Light'], [0.9, 0.3, '#7a6c63', 'Mid'], [0.3, 0.92, '#6e625b', 'Mid']],
  SLATE: [[0.1, 0.1, '#76817f', 'Mid'], [0.4, 0.35, '#a2a6a1', 'Light'], [0.9, 0.15, '#6d7978', 'Deep'], [0.15, 0.88, '#6f7a79', 'Deep'], [0.9, 0.9, '#c4bdb6', 'Light']],
  TEAL_CLAY: [[0.05, 0.05, '#0f5e61', 'Deep'], [0.45, 0.3, '#3b7471', 'Mid'], [0.95, 0.15, '#6f8681', 'Mid'], [0.15, 0.9, '#557d79', 'Mid'], [0.92, 0.92, '#a58f87', 'Light']],
  COCOA: [[0.05, 0.05, '#5a3923', 'Deep'], [0.5, 0.42, '#7d6150', 'Mid'], [0.95, 0.95, '#b4a59d', 'Light'], [0.92, 0.25, '#94827a', 'Light'], [0.25, 0.92, '#8a6e5c', 'Mid']],
  // Two trend colors for the Layouts kits (creators, finance): soft butter yellow and deep burgundy.
  BUTTER_YELLOW: [[0.1, 0.1, '#f9eeb8', 'Light'], [0.9, 0.15, '#f4e29a', 'Mid'], [0.2, 0.9, '#f7e8a8', 'Mid'], [0.88, 0.88, '#efd57f', 'Deep'], [0.5, 0.5, '#faf1c8', 'Light']],
  BURGUNDY_VELVET: [[0.05, 0.05, '#3d0d16', 'Deep'], [0.5, 0.35, '#5e1622', 'Mid'], [0.95, 0.15, '#7a2232', 'Mid'], [0.2, 0.9, '#4a111c', 'Deep'], [0.92, 0.92, '#9a4a52', 'Light']],
};

// ---- Color stories: more calm tone groups like Earth backgrounds, each with a feel of its own.
// Jewel tones: deep, rich color folded like satin, a soft sheen along each fold, darker at the edges.
// Sorbet: airy pastels (Earth's recipe, lighter). Coastal: sky, water and sand in soft bands with a
// gentle wave between them. Café: coffee and milk folding into each other, like a latte being poured.
// Jewel tones and Café share one fold; each design's seed and angle give it its own.
const meshStops = (pts) => ({ space: 'oklab', stops: pts.map(([x, y, color], i) => ({ pos: i / (pts.length - 1), color, x, y })) });
const jewelTone = (pts, o = {}) => ({
  gradient: meshStops(pts),
  shape: { mode: 'mesh', meshSoftness: o.soft ?? 1.6, zoom: 1 },
  distort: filmDistort({ warp: 0.35, warpScale: 0.3, warpDetail: 1, liquid: 0.7, warpStretch: 0.3, warpStretchAngle: o.angle ?? 150, blur: 0.3, seed: o.seed ?? 21 }),
  effects: filmEffects({ grain: 0.06, grainBlend: 'softLight', grainFps: 10, vignette: 0.3, vignetteSoft: 0.7, vignetteShape: 'round', vignetteRound: 0.35 }),
  anim: filmAnim({ drift: 0.03, duration: 14, meshMotion: 0.22 }),
});
const coastal = (pts, o = {}) => ({
  gradient: meshStops(pts),
  shape: { mode: 'mesh', meshSoftness: o.soft ?? 1.9, zoom: 1 },
  distort: filmDistort({ warp: o.waves ?? 0.22, warpScale: 0.45, warpDetail: 1, liquid: 0.08, warpStretch: 0.55, warpStretchAngle: 0, blur: 0.3, seed: o.seed ?? 11 }),
  effects: filmEffects({ grain: 0.06, grainBlend: 'softLight', grainFps: 10 }),
  anim: filmAnim({ drift: 0.04, duration: 14, meshMotion: 0.22 }),
});
const cafe = (pts, o = {}) => ({
  gradient: meshStops(pts),
  shape: { mode: 'mesh', meshSoftness: o.soft ?? 1.5, zoom: 1 },
  distort: filmDistort({ warp: o.swirl ?? 0.35, warpScale: 0.3, warpDetail: 1, liquid: 0.7, warpStretch: 0.3, warpStretchAngle: o.angle ?? 30, blur: 0.3, seed: o.seed ?? 21 }),
  effects: filmEffects({ grain: 0.07, grainBlend: 'softLight', grainFps: 10 }),
  anim: filmAnim({ drift: 0.03, duration: 14, meshMotion: 0.2 }),
});
const toneControls = (pts, extra = []) => [
  ...roleColors(pts),
  C.num('shape.meshSoftness', 'Blend', 0.6, 4, 0.01, { hint: 'Lower blends the colors more evenly' }), ...extra, ctl.grain,
  C.num('anim.meshMotion', 'Breathing', 0, 1, 0.01, { when: onMotion, hint: 'How far the tones drift and breathe per loop' }), ctl.speed,
];
const jewelControls = (pts) => toneControls(pts, [C.num('effects.vignette', 'Velvet edge', 0, 1, 0.01, { hint: 'How much darker the edges are' })]);
const coastalControls = (pts) => toneControls(pts, [C.num('distort.warp', 'Waves', 0, 1, 0.01, { hint: 'How much the bands of sky, water and sand wave' })]);
const cafeControls = (pts) => toneControls(pts, [C.num('distort.warp', 'Swirl', 0, 1, 0.01, { hint: 'How far the milk swirls into the coffee' })]);
const JEWEL = {
  EMERALD: [[0.08, 0.1, '#04291f', 'Deep'], [0.85, 0.12, '#0b5a43', 'Mid'], [0.35, 0.42, '#2f8a66', 'Sheen'], [0.15, 0.88, '#0a4c39', 'Mid'], [0.9, 0.85, '#031d16', 'Deep']],
  SAPPHIRE: [[0.1, 0.08, '#06123a', 'Deep'], [0.12, 0.85, '#15307a', 'Mid'], [0.62, 0.38, '#4069c2', 'Sheen'], [0.88, 0.12, '#102766', 'Mid'], [0.9, 0.9, '#050d2b', 'Deep']],
  AMETHYST: [[0.9, 0.08, '#1d0b30', 'Deep'], [0.1, 0.12, '#46226e', 'Mid'], [0.4, 0.58, '#8a5fc0', 'Sheen'], [0.85, 0.85, '#3a1a5c', 'Mid'], [0.1, 0.92, '#140721', 'Deep']],
  RUBY: [[0.08, 0.08, '#33040c', 'Deep'], [0.9, 0.2, '#7a0d20', 'Mid'], [0.55, 0.45, '#c4354a', 'Sheen'], [0.15, 0.7, '#640a1a', 'Mid'], [0.85, 0.92, '#24030a', 'Deep']],
  TOPAZ: [[0.1, 0.1, '#4a2804', 'Deep'], [0.85, 0.1, '#94590c', 'Mid'], [0.45, 0.35, '#e3a447', 'Sheen'], [0.2, 0.85, '#7c4808', 'Mid'], [0.88, 0.9, '#341c03', 'Deep']],
  PEACOCK: [[0.9, 0.1, '#022327', 'Deep'], [0.12, 0.15, '#075a62', 'Mid'], [0.35, 0.55, '#2f9a98', 'Sheen'], [0.88, 0.75, '#064a52', 'Mid'], [0.15, 0.92, '#01181b', 'Deep']],
  TANZANITE: [[0.08, 0.1, '#120e3a', 'Deep'], [0.9, 0.15, '#2e2580', 'Mid'], [0.6, 0.6, '#6c62cc', 'Sheen'], [0.12, 0.8, '#251e6a', 'Mid'], [0.88, 0.92, '#0b0827', 'Deep']],
  ONYX: [[0.1, 0.1, '#060607', 'Deep'], [0.88, 0.15, '#16181d', 'Mid'], [0.4, 0.4, '#3c414c', 'Sheen'], [0.15, 0.85, '#111317', 'Mid'], [0.9, 0.9, '#030304', 'Deep']],
};
const SORBET = {
  STRAWBERRY_MILK: [[0.1, 0.1, '#fff1f4', 'Light'], [0.9, 0.15, '#ffd9e3', 'Mid'], [0.15, 0.9, '#ffd0dc', 'Mid'], [0.88, 0.88, '#fbbccd', 'Deep'], [0.5, 0.5, '#ffe4eb', 'Light']],
  PEACH_SORBET: [[0.1, 0.1, '#fff0e6', 'Light'], [0.9, 0.15, '#ffdcc8', 'Mid'], [0.15, 0.9, '#ffd3bd', 'Mid'], [0.88, 0.88, '#ffc0a2', 'Deep'], [0.5, 0.5, '#ffe5d6', 'Light']],
  PISTACHIO: [[0.1, 0.1, '#f3f8e6', 'Light'], [0.9, 0.15, '#e0eecb', 'Mid'], [0.15, 0.9, '#d7e9c0', 'Mid'], [0.88, 0.88, '#c6dfa8', 'Deep'], [0.5, 0.5, '#e8f2d6', 'Light']],
  LAVENDER_MILK: [[0.1, 0.1, '#f6f2fd', 'Light'], [0.9, 0.15, '#e5dcf7', 'Mid'], [0.15, 0.9, '#ddd2f4', 'Mid'], [0.88, 0.88, '#cdbdee', 'Deep'], [0.5, 0.5, '#ece5fa', 'Light']],
  BABY_BLUE: [[0.1, 0.1, '#f0f7fe', 'Light'], [0.9, 0.15, '#d9e9fa', 'Mid'], [0.15, 0.9, '#d1e4f8', 'Mid'], [0.88, 0.88, '#bcd6f3', 'Deep'], [0.5, 0.5, '#e3eefb', 'Light']],
  MINT_CHIP: [[0.1, 0.1, '#effbf5', 'Light'], [0.9, 0.15, '#d3f2e3', 'Mid'], [0.15, 0.9, '#c8eedc', 'Mid'], [0.88, 0.88, '#b2e5cd', 'Deep'], [0.5, 0.5, '#def6ea', 'Light']],
  CANDY_CLOUD: [[0.1, 0.1, '#ffd6e7', 'Pink'], [0.9, 0.12, '#d8e6ff', 'Blue'], [0.12, 0.88, '#e4dcff', 'Lilac'], [0.88, 0.88, '#ffcfe2', 'Pink'], [0.5, 0.5, '#f6ecff', 'Light']],
  RAINBOW_SHERBET: [[0.1, 0.1, '#ffd4c4', 'Peach'], [0.9, 0.1, '#ffd3e2', 'Pink'], [0.5, 0.45, '#fff3c4', 'Lemon'], [0.12, 0.9, '#d6f2e4', 'Mint'], [0.9, 0.9, '#e2dbfb', 'Lavender']],
};
const COASTAL = {
  SEA_GLASS: [[0.1, 0.06, '#eef4f1', 'Mist'], [0.85, 0.1, '#dbeae5', 'Mist'], [0.25, 0.5, '#a9cfc3', 'Glass'], [0.8, 0.55, '#bcdcd2', 'Glass'], [0.5, 0.95, '#e3eee9', 'Mist']],
  LAGOON: [[0.1, 0.06, '#d9f1f0', 'Sky'], [0.85, 0.1, '#bfe7e6', 'Sky'], [0.2, 0.5, '#2aa3ad', 'Lagoon'], [0.8, 0.55, '#0f7f8c', 'Deep'], [0.5, 0.95, '#7cc9c8', 'Shallows']],
  SANDBAR: [[0.1, 0.08, '#d9ebee', 'Water'], [0.85, 0.1, '#c6e2e6', 'Water'], [0.3, 0.5, '#efe6d3', 'Sand'], [0.8, 0.6, '#e6d7bb', 'Sand'], [0.45, 0.95, '#f4ecdc', 'Sand']],
  TIDE: [[0.1, 0.06, '#dfe6ea', 'Sky'], [0.85, 0.1, '#c8d4db', 'Sky'], [0.2, 0.5, '#8ea3b0', 'Tide'], [0.8, 0.58, '#7a91a0', 'Tide'], [0.5, 0.95, '#b3c3cc', 'Foam']],
  CORAL_REEF: [[0.1, 0.06, '#ffd9cc', 'Coral'], [0.85, 0.1, '#ffc2ae', 'Coral'], [0.2, 0.52, '#ff9f87', 'Reef'], [0.8, 0.55, '#8fd4cf', 'Water'], [0.5, 0.95, '#6cc2c0', 'Water']],
  HARBOR: [[0.1, 0.06, '#c9d5df', 'Sky'], [0.85, 0.1, '#a8b9c8', 'Sky'], [0.2, 0.5, '#2e4b6b', 'Harbor'], [0.8, 0.55, '#1f3550', 'Deep'], [0.5, 0.95, '#142539', 'Deep']],
  SALT_AIR: [[0.1, 0.06, '#f8faf9', 'Salt'], [0.85, 0.1, '#eef3f4', 'Salt'], [0.2, 0.5, '#dde7eb', 'Air'], [0.8, 0.55, '#d2dfe4', 'Air'], [0.5, 0.95, '#e9eff1', 'Salt']],
  SUNSET_SHORE: [[0.1, 0.06, '#ffe0c4', 'Sun'], [0.85, 0.1, '#ffcfae', 'Sun'], [0.2, 0.5, '#f5b3b4', 'Rose'], [0.8, 0.55, '#d9b4d4', 'Dusk'], [0.5, 0.95, '#b9aed6', 'Dusk']],
};
const CAFE = {
  LATTE: [[0.1, 0.1, '#f3e6d6', 'Milk'], [0.85, 0.15, '#e2c9ab', 'Latte'], [0.4, 0.5, '#cfa883', 'Coffee'], [0.15, 0.88, '#e9d5bd', 'Latte'], [0.9, 0.9, '#b88e66', 'Coffee']],
  MOCHA_MOUSSE: [[0.1, 0.1, '#dcc2b4', 'Cream'], [0.85, 0.15, '#b48b77', 'Mocha'], [0.4, 0.5, '#a47864', 'Mocha'], [0.15, 0.88, '#c9a594', 'Cream'], [0.9, 0.9, '#8e6553', 'Deep']],
  ESPRESSO: [[0.1, 0.1, '#1e120c', 'Deep'], [0.85, 0.15, '#3d261b', 'Roast'], [0.4, 0.5, '#6e4a38', 'Crema'], [0.15, 0.88, '#2b1a12', 'Roast'], [0.9, 0.9, '#150c08', 'Deep']],
  CARAMEL: [[0.1, 0.1, '#f1d3a8', 'Cream'], [0.85, 0.15, '#d9a463', 'Caramel'], [0.4, 0.5, '#c07a35', 'Caramel'], [0.15, 0.88, '#e6bd85', 'Cream'], [0.9, 0.9, '#9c5d24', 'Deep']],
  CHAI: [[0.1, 0.1, '#efdcc4', 'Milk'], [0.85, 0.15, '#d8b48c', 'Chai'], [0.4, 0.5, '#c49a6c', 'Chai'], [0.15, 0.88, '#e4c9a7', 'Milk'], [0.9, 0.9, '#a8774e', 'Spice']],
  MATCHA_LATTE: [[0.1, 0.1, '#f1f2e0', 'Milk'], [0.85, 0.15, '#cdd9a6', 'Matcha'], [0.4, 0.5, '#a9bd78', 'Matcha'], [0.15, 0.88, '#e2e8c8', 'Milk'], [0.9, 0.9, '#8aa25c', 'Deep']],
  CINNAMON: [[0.1, 0.1, '#e8c4a6', 'Cream'], [0.85, 0.15, '#b9744b', 'Cinnamon'], [0.4, 0.5, '#a35d38', 'Cinnamon'], [0.15, 0.88, '#d29a72', 'Cream'], [0.9, 0.9, '#773d22', 'Deep']],
  PUMPKIN_SPICE: [[0.1, 0.1, '#f7d9b8', 'Cream'], [0.85, 0.15, '#e89c5d', 'Pumpkin'], [0.4, 0.5, '#d9803f', 'Pumpkin'], [0.15, 0.88, '#f0c08f', 'Cream'], [0.9, 0.9, '#a9532a', 'Spice']],
};

// ---- Watercolor ink: washes of teal, indigo and slate on white paper, from the user's first two
// ocean references: dark dry edges where a wash stopped, blooms, pigment settling into the paper's grain
// and specks of it (a dusty texture with dark marks, or the paper's own tooth on the pale ones).
// Points [x, y, color, role]; the first is the paper.
const oceanInk = (pts, o = {}) => ({
  gradient: meshStops(pts),
  shape: { mode: 'watercolor', zoom: 1 },
  style: { watercolor: { size: 0.4, wetness: 0.6, pigment: 0.85, speed: 1, edges: 1.1, blooms: 0.25, granulation: 0.8, wash: 'wet', tooth: 0.6, warmth: 0, ...o.wc } },
  distort: { warp: 0, liquid: 0, seed: o.seed ?? 3 },
  effects: { grain: 0.06, grainBlend: 'softLight', glow: 0, vignette: 0 },
  texture: o.paper ? { type: 'paper', amount: 0.48, marks: 'both' } : { type: 'dusty', amount: o.specks ?? 0.4, marks: 'dark' },
  anim: { evolve: 0, drift: 0, duration: 16, meshMotion: 0.15 },
});
const oceanControls = (pts) => [
  ...roleColors(pts),
  C.seg('style.watercolor.wash', 'Wash', WASHES), C.num('style.watercolor.size', 'Wash size', 0, 1), C.num('style.watercolor.wetness', 'Wetness', 0, 1),
  C.num('style.watercolor.edges', 'Dry edges', 0, 1.5), C.num('style.watercolor.blooms', 'Blooms', 0, 1), C.num('style.watercolor.granulation', 'Granulation', 0, 1),
  C.num('texture.amount', 'Specks & paper', 0, 1), C.int('distort.seed', 'Seed', 0, 999),
  C.num('anim.meshMotion', 'Drift', 0, 1, 0.01, { when: onMotion, hint: 'How far the washes drift per loop' }), ctl.speed,
];
// ---- Rusted Horizons, from the user's textured-gradient references: a cream-to-rust bleed whose
// colors run softly into each other, and soft bands of color like a painted horizon, their edges
// feathered the same way but barely. Clean, without the paper (its Texture slider brings it back),
// except Magenta Line, which keeps it. Stops [pos, color, role], top to bottom.
const rustStops = (list) => stops(list.map(([pos, color]) => [pos, color]));
const rustBleed = (list, o = {}) => ({
  gradient: { space: 'oklab', stops: rustStops(list) },
  shape: { mode: 'linear', angle: 90, zoom: 1 },
  distort: filmDistort({ warp: o.warp ?? 0.12, warpScale: 3, warpDetail: 4, warpStretch: 0, warpStretchAngle: 90, blur: 0.12, seed: o.seed ?? 3 }),
  effects: filmEffects({ grain: 0.07 }),
  texture: { type: 'paper', amount: 0, marks: 'both' },
  anim: filmAnim({ drift: 0.03, duration: 14 }),
});
const rustBands = (list, o = {}) => ({
  gradient: { space: 'oklab', stops: rustStops(list) },
  shape: { mode: 'linear', angle: 90, zoom: 1 },
  distort: filmDistort({ warp: o.warp ?? 0.05, warpScale: 3, warpDetail: 4, warpStretch: 1, warpStretchAngle: 90, blur: 0.25, seed: o.seed ?? 3 }),
  effects: filmEffects({ grain: 0.06 }),
  texture: { type: 'paper', amount: o.paper ?? 0, marks: 'both' },
  anim: filmAnim({ drift: 0.03, duration: 14 }),
});
const OCEAN = {
  INK_TIDE: [[0.5, 0.5, '#f3f6f6', 'Paper'], [0.62, 0.18, '#3d6f84', 'Teal'], [0.85, 0.55, '#2b5568', 'Slate'], [0.3, 0.88, '#24404f', 'Deep'], [0.12, 0.45, '#5f8ea2', 'Mist']],
  SALT_COAST: [[0.5, 0.5, '#f3f6f6', 'Paper'], [0.3, 0.75, '#4f7f94', 'Mist'], [0.8, 0.85, '#2f5d70', 'Deep'], [0.1, 0.3, '#6e98aa', 'Pale']],
  SEA_FOAM: [[0.5, 0.5, '#f3f6f6', 'Paper'], [0.5, 0.55, '#a9c2cf', 'Foam'], [0.5, 0.0, '#5c7f92', 'Ink']],
  LOW_TIDE: [[0.5, 0.5, '#f3f6f6', 'Paper'], [0.4, 0.4, '#b4c8d2', 'Pale'], [0.7, 0.72, '#aab3c2', 'Grey'], [0.65, 0.28, '#86a0ae', 'Slate'], [0.25, 0.8, '#c3b6c0', 'Mauve']],
  DEEP_WATER: [[0.5, 0.5, '#f3f6f6', 'Paper'], [0.3, 0.3, '#2d6378', 'Teal'], [0.75, 0.7, '#2a5a6e', 'Teal'], [0.5, 0.5, '#1d3d4d', 'Deep'], [0.2, 0.8, '#4e8299', 'Mist'], [0.85, 0.2, '#5d8fa5', 'Mist']],
  ABYSS: [[0.5, 0.5, '#f3f6f6', 'Paper'], [0.25, 0.2, '#1f4a5e', 'Deep'], [0.75, 0.3, '#203e50', 'Deep'], [0.5, 0.65, '#162c3a', 'Ink'], [0.2, 0.9, '#2a5568', 'Teal'], [0.85, 0.85, '#1b3646', 'Deep']],
  RAIN_FRONT: [[0.5, 0.5, '#f3f6f6', 'Paper'], [0.3, 0.95, '#7393a4', 'Rain'], [0.75, 1.0, '#5a7b8d', 'Rain']],
  GLACIER: [[0.5, 0.5, '#f3f6f6', 'Paper'], [0.35, 0.35, '#c9dbe3', 'Ice'], [0.7, 0.6, '#b3cdd9', 'Ice'], [0.2, 0.8, '#d3e2e8', 'Ice'], [0.85, 0.15, '#9fbecc', 'Blue']],
  STORM_SWELL: [[0.5, 0.5, '#f3f6f6', 'Paper'], [0.3, 0.3, '#6f8796', 'Slate'], [0.7, 0.6, '#8a8394', 'Mauve'], [0.4, 0.85, '#4c6273', 'Deep'], [0.85, 0.2, '#5d7787', 'Slate']],
  NIGHT_HARBOR: [[0.5, 0.5, '#f3f6f6', 'Paper'], [0.75, 0.2, '#203a52', 'Indigo'], [0.3, 0.15, '#2f5d70', 'Teal'], [0.2, 0.7, '#1c2f45', 'Ink'], [0.75, 0.85, '#264a5e', 'Indigo']],
};
// ---- Sea, from the user's misty watercolor sea references: the Seascape style (a soft horizon in
// haze and strokes of light on the waves, or the sea seen from above with the strokes slanting in
// the wind) on paper with fine grain, and grainy curtains of sea mist (fluid noise stretched tall,
// blurred, under heavy grain). Colors: sky, light, haze, sea, deep.
const SEA = {
  SHORE: ['#f7f2ea', '#ece4d6', '#d3ddd9', '#a8c3c3', '#7a9c9f'],
};
function seaPreset(id, name, colors, seed, sc = {}, o = {}) {
  return {
    id, name, tags: ['new', 'sea', 'gradient'],
    state: {
      gradient: { space: 'oklab', stops: stops(colors.map((c, i) => [i / (colors.length - 1), c])) },
      shape: { mode: 'seascape', zoom: 1 },
      style: { seascape: { horizon: 0.32, haze: 0.5, waves: 0.5, glints: 0, length: 0.5, angle: -25, softness: 0.55, washes: 0.6, speed: 1, ...sc } },
      distort: { warp: 0, liquid: 0, seed, blur: o.blur ?? 0.06 },
      effects: { grain: o.grain ?? 0.16, grainBlend: 'softLight', glow: 0, vignette: 0 },
      texture: { type: 'paper', amount: o.paper ?? 0.4, marks: 'both' },
      anim: { evolve: 0, drift: 0, duration: 14 },
    },
    controls: [
      C.stop(0, 'Sky'), C.stop(1, 'Light'), C.stop(2, 'Haze'), C.stop(3, 'Sea'), C.stop(4, 'Deep'),
      C.num('style.seascape.horizon', 'Horizon', 0, 0.8, 0.01, { hint: 'How much of the picture is sky; at 0 the sea is seen from above' }),
      C.num('style.seascape.haze', 'Haze', 0, 1), C.num('style.seascape.waves', 'Foam', 0, 1), C.num('style.seascape.glints', 'Glints', 0, 1), C.num('style.seascape.length', 'Stroke length', 0, 1),
      C.num('style.seascape.softness', 'Softness', 0, 1), C.num('style.seascape.washes', 'Washes', 0, 1),
      C.num('style.seascape.angle', 'Wind', -80, 80, 1, { unit: '°', when: (st) => st.style.seascape.horizon < 0.02 }),
      C.num('texture.amount', 'Paper', 0, 1), ctl.grain, ctl.blur, C.int('distort.seed', 'Seed', 0, 999),
      C.int('style.seascape.speed', 'Glimmer', 0, 4, { when: onMotion, hint: 'How many times the light on the waves comes and goes per loop' }), ctl.speed,
    ],
  };
}
/** Grainy curtains of sea mist: [pos, color, role] stops, soft folds hanging down. */
function seaMist(id, name, list, seed, o = {}) {
  const roles = [];
  list.forEach(([, , role], i) => {
    const r = roles.find((x) => x[0] === role);
    if (r) r[1].push(i);
    else roles.push([role, [i]]);
  });
  return {
    id, name, tags: ['new', 'sea', 'gradient'],
    state: {
      gradient: { space: 'oklab', stops: stops(list.map(([pos, color]) => [pos, color])) },
      shape: { mode: 'noise', zoom: 1, noiseScale: o.scale ?? 0.5, noiseDetail: 2, wrap: 'mirror', repeat: 1.1 },
      distort: { warp: o.warp ?? 0.12, warpScale: 1.2, warpDetail: 2, liquid: o.liquid ?? 0.1, flow: 0.1, warpStretch: o.stretch ?? 1, warpStretchAngle: 90, blur: o.blur ?? 0.3, seed },
      effects: { grain: o.grain ?? 0.42, grainSize: 1, grainMono: true, grainBlend: 'overlay', glow: 0, vignette: 0 },
      anim: { evolve: 1, drift: 0.05, duration: 16 },
    },
    controls: [
      ...roles.map(([label, idx]) => (idx.length > 1 ? C.stops(idx, label) : C.stop(idx[0], label))),
      C.num('shape.noiseScale', 'Fold size', 0.2, 2), C.num('distort.warpStretch', 'Hang', 0, 2), ctl.warp, ctl.blur, ctl.grain, C.int('distort.seed', 'Seed', 0, 999), ctl.speed,
    ],
  };
}
/** A pearly wash between teal, like an opal: mesh points [x, y, color, role] dragged down in soft
 * streaks, blurred, with grain and a few dark specks of pigment. */
function seaOpal(id, name, pts, seed) {
  return {
    id, name, tags: ['new', 'sea', 'gradient'],
    state: {
      gradient: meshStops(pts),
      shape: { mode: 'mesh', meshSoftness: 1.6, zoom: 1 },
      distort: { warp: 0.45, warpScale: 0.7, warpDetail: 3, liquid: 0.2, warpStretch: 0.55, warpStretchAngle: 15, blur: 0.42, seed },
      effects: { grain: 0.14, grainBlend: 'softLight', glow: 0, vignette: 0 },
      texture: { type: 'dusty', amount: 0.3, marks: 'dark' },
      anim: { evolve: 1, drift: 0.04, duration: 16, meshMotion: 0.12 },
    },
    controls: [
      ...roleColors(pts), C.num('distort.warpStretch', 'Streaks', 0, 2), ctl.warp, ctl.blur, C.num('texture.amount', 'Specks', 0, 1), ctl.grain,
      C.int('distort.seed', 'Seed', 0, 999), C.num('anim.meshMotion', 'Drift', 0, 1, 0.01, { when: onMotion }), ctl.speed,
    ],
  };
}
// ---- Petals, from the user's pressed-flower watercolor references: loose watercolor flowers (the
// Watercolor style with its Flowers, On stems, Leaves and Garden shapes) on soft paper, some light
// paint on a dark or colored paper, in blush, lilac, peach, sage and ink. Points [x, y, color, role];
// the first is the paper, each other point a flower (in Garden every third one is a leaf).
const PETAL_SHAPES = [['flower', 'Flowers'], ['sprig', 'On stems'], ['leaf', 'Leaves'], ['garden', 'Garden']].map(([value, label]) => ({ value, label }));
function petalsPreset(id, name, pts, seed, wc = {}, o = {}) {
  return {
    id, name, tags: ['new', 'petals', 'gradient'],
    state: {
      gradient: meshStops(pts),
      shape: { mode: 'watercolor', zoom: 1 },
      style: { watercolor: { size: 0.3, wetness: 0.55, pigment: 0.8, speed: 1, edges: 0.7, blooms: 0.15, granulation: 0.5, wash: 'wet', tooth: 0.6, warmth: 0.1, form: 'flower', petals: 5, ...wc } },
      distort: { warp: 0, liquid: 0, seed, blur: o.blur ?? 0.12 },
      effects: { grain: o.grain ?? 0.08, grainBlend: 'softLight', glow: 0, vignette: o.vignette ?? 0.08 },
      texture: { type: 'paper', amount: o.paper ?? 0.45, marks: 'both' },
      anim: { evolve: 0, drift: 0, duration: 16, meshMotion: 0.08 },
    },
    controls: [
      ...roleColors(pts),
      C.seg('style.watercolor.form', 'Shape', PETAL_SHAPES),
      C.int('style.watercolor.petals', 'Petals', 3, 9, { when: (st) => st.style.watercolor.form !== 'leaf' }),
      C.num('style.watercolor.size', 'Flower size', 0, 1), C.num('style.watercolor.wetness', 'Wetness', 0, 1),
      C.num('style.watercolor.pigment', 'Pigment', 0.2, 1.6), C.num('style.watercolor.edges', 'Dry edges', 0, 1.5),
      C.num('style.watercolor.granulation', 'Granulation', 0, 1),
      C.num('texture.amount', 'Paper', 0, 1), ctl.blur, C.int('distort.seed', 'Seed', 0, 999),
      C.num('anim.meshMotion', 'Drift', 0, 1, 0.01, { when: onMotion, hint: 'How far the flowers drift per loop' }), ctl.speed,
    ],
  };
}
// ---- Flowing folds, from the user's phone wallpaper reference: the Folds style, smooth sheets curving
// over one another with crisp edges catching the light, deep soft shade and shadow, and a thin bright
// filament, softened a touch and under fine grain. Colors run from the darkest shade to the light.
const FOLDS = {
  SLATE: ['#1b252b', '#22323a', '#3a5d64', '#7f9f9b', '#c9d0c2', '#e9e7da'],
  MIDNIGHT: ['#11151f', '#1a2233', '#34466a', '#7286ad', '#bcc6dc', '#eef0f6'],
  PLUM: ['#1d1419', '#2c1d26', '#5a3a4c', '#9a6f86', '#d6b9c4', '#f3e6ea'],
  FOREST: ['#141c16', '#1d2a21', '#3a5644', '#7a9682', '#c8d3bf', '#eeeedf'],
  MOCHA: ['#1e1714', '#2c221d', '#5a4538', '#9b8170', '#d6c6b4', '#f3ece2'],
  GRAPHITE: ['#141414', '#1e1e20', '#3b3c40', '#7c7d82', '#c4c4c6', '#f0efec'],
  ROSE: ['#1f1416', '#2e1c20', '#6a3b45', '#b07a84', '#e6c3c4', '#f7ebe8'],
};
function foldsPreset(id, name, colors, seed, f = {}, o = {}) {
  return {
    id, name, tags: ['new', 'folds', 'gradient'],
    state: {
      gradient: { space: 'oklab', stops: stops(colors.map((c, i) => [i / (colors.length - 1), c])) },
      shape: { mode: 'folds', zoom: 1, wrap: 'clamp', repeat: 1 },
      style: { folds: { sheets: 2, bend: 0.5, wave: 0.4, angle: -30, softness: 0.4, rim: 0.6, shadow: 0.7, sheen: 0.9, depth: 0.82, spacing: 0.4, offset: 0, speed: 1, ...f } },
      distort: { warp: 0, liquid: 0, seed, blur: o.blur ?? 0.08 },
      effects: { grain: o.grain ?? 0.07, grainBlend: 'softLight', glow: 0, vignette: 0.12 },
      anim: { evolve: 0, drift: 0, duration: 16 },
    },
    controls: [
      C.stop(0, 'Background'), C.stop(1, 'Shade'), C.stop(2, 'Deep'), C.stop(3, 'Mid'), C.stop(4, 'Light'), C.stop(5, 'Highlight'),
      C.int('style.folds.sheets', 'Sheets', 1, 4), C.num('style.folds.angle', 'Angle', -90, 90, 1, { unit: '°' }), C.num('style.folds.bend', 'Bend', 0, 1.5),
      C.num('style.folds.wave', 'Wave', 0, 1), C.num('style.folds.spacing', 'Spacing', 0, 1), C.num('style.folds.offset', 'Position', -0.6, 0.6),
      C.num('style.folds.sheen', 'Light', 0, 1), C.num('style.folds.softness', 'Light width', 0, 1), C.num('style.folds.depth', 'Depth', 0, 1),
      C.num('style.folds.shadow', 'Shadow', 0, 1), C.num('style.folds.rim', 'Filament', 0, 1), ctl.blur, ctl.grain, C.int('distort.seed', 'Seed', 0, 999),
      C.int('style.folds.speed', 'Sway', 0, 4, { when: onMotion, hint: 'How many times the sheets sway per loop' }), ctl.speed,
    ],
  };
}
// ---- Sculpted light: dark, Apple-style surfaces in the Relief style, sculpted into channels, arcs,
// waves, rings, a halo or liquid metal, lit by two low lights (cool from one side, warm from the
// other) so only their curves catch the light. Colors: surface, body, warm light, cool light, highlight.
const RELIEF = {
  NAVY: ['#010206', '#18203c', '#7a5236', '#a2b0e6', '#f4f6ff'],
  COPPER: ['#030101', '#341a0c', '#1a2848', '#e8925a', '#ffe4cc'],
  SILVER: ['#020203', '#1e2128', '#34466a', '#c4c8d4', '#ffffff'],
  GRAPHITE: ['#0b0b0b', '#2a2a2b', '#56565a', '#a6a6aa', '#ffffff'],
  ONYX: ['#050505', '#232323', '#444444', '#8f8f8f', '#f4f4f4'],
  DESERT: ['#100d0a', '#3a3128', '#6e5d4a', '#d8c4a8', '#fff8ee'],
  MIDNIGHT: ['#070a12', '#1f2638', '#3a4a70', '#9fb0d8', '#eef2ff'],
  TITANIUM: ['#0e0d0b', '#2f2b26', '#6a5a48', '#c9bfae', '#fff8ee'],
  NEON: ['#000000', '#0a0f1c', '#ffa21a', '#1e78ff', '#fff4c8'],
  EMBER: ['#000000', '#140806', '#ffc23a', '#ff4a1e', '#fff0d0'],
  AURORA: ['#000000', '#0a0816', '#ff5fb4', '#22d3c5', '#f2fff8'],
  CREST: ['#030407', '#262b38', '#ff8a3c', '#a9b8ff', '#ffffff'],
  VIOLET: ['#040309', '#2a2440', '#ff6aa8', '#a27cff', '#fff4fb'],
  ICE: ['#020509', '#1c2a36', '#7ad8ff', '#9ec8ff', '#ffffff'],
};
const RELIEF_SLABS = [['interlock', 'Interlock'], ['steps', 'Steps'], ['arches', 'Arches'], ['capsules', 'Capsules']].map(([value, label]) => ({ value, label }));
const RELIEF_SHAPES = [['wells', 'Wells'], ['slabs', 'Slabs'], ['liquid', 'Liquid'], ['crest', 'Crest'], ['channels', 'Channel'], ['arcs', 'Arcs'], ['ribbons', 'Waves']].map(([value, label]) => ({ value, label }));
/**
 * Fluted glass: soft glows of color laid out as a mesh behind reeded glass, every rib with a
 * bright sweep and a dark seam. points: [color, x, y] (the light where the picture has it; just
 * [color] with o.shape a radial or linear gradient);
 * groups: [label, [stop indexes]] for the Customize colors.
 */
/**
 * Light grids: a soft gradient of light with clean lines, marks or dots over it (no textures).
 * points: [pos, color, x, y]; state: the rest of the design (shape, patterns, shadows, dots…);
 * groups: [label, [stop indexes]] for the Customize colors. The controls follow what it has.
 */
function gridPreset(id, name, points, state, groups) {
  const controls = groups.map(([label, idx]) => C.stops(idx, label));
  if (state.patterns?.length) {
    const marks = state.patterns[0].type === 'marks';
    controls.push(C.color('patterns.0.color', marks ? 'Marks' : 'Lines'), C.num('patterns.0.opacity', marks ? 'Marks strength' : 'Grid strength', 0, 1), C.num('patterns.0.scale', marks ? 'Marks spacing' : 'Grid size', 10, 220, 1));
  }
  if (state.shadows) {
    controls.push(C.num('shadows.strength', 'Light stripes', 0, 1), C.num('shadows.items.0.rotation', 'Stripes angle', -90, 90, 0.5, { unit: '°' }), C.int('shadows.items.0.count', 'Stripes', 1, 10), C.num('shadows.items.0.blur', 'Stripes softness', 0, 0.12, 0.001));
  }
  if (state.dots) controls.push(C.color('dots.color', 'Dots'), C.num('dots.opacity', 'Dots strength', 0, 1), C.num('dots.spacing', 'Dot spacing', 4, 60, 1));
  controls.push(ctl.glow);
  return { id, name, tags: ['new', 'lightgrid', 'grid'], added: '2026-10-13', state: { gradient: { space: 'oklab', stops: stops(points) }, ...state }, controls };
}

/**
 * Cosmic: grainy glows split by a curve of light, like the lit edge of a planet. points: [pos,
 * color, x, y]; state: the rest of the design (shape, light-edge line, rings…); groups: [label,
 * [stop indexes]] for the Customize colors. The controls follow what it has.
 */
/** A soft filled ellipse of light (a closed line with only its fill): center, radii, color, edge softness, amount. */
function softBlob(cx, cy, rx, ry, color, soft = 0.15, fill = 1, sway = 0.022) {
  // Seven points round and the first again (a line holds 8): the curve through them is a smooth ellipse.
  const points = Array.from({ length: 8 }, (_, i) => {
    const a = ((i % 7) / 7) * Math.PI * 2;
    return [+(cx + rx * Math.cos(a)).toFixed(4), +(cy + ry * Math.sin(a)).toFixed(4)];
  });
  return { type: 'line', points, size: 0.006, core: 0, glow: 0.02, rimWidth: 0.03, haze: 0.2, hazeSide: 1, hazeFalloff: 1.6, reach: 0.9, peak: 0.5, fadeIn: 2, fadeOut: 2, intensity: 1, rimAmount: 0, hazeAmount: 0, sway, swaySpeed: 1, color, rimColor: color, hazeColor: color, fill, fillColor: color, fillSide: 1, fillSoft: soft, fillReach: 0 };
}
function cosmicPreset(id, name, points, state, groups, o = {}) {
  const controls = groups.map(([label, idx]) => C.stops(idx, label));
  const added = o.added || '2026-10-13';
  if (o.only) return { id, name, tags: ['new', 'cosmic', 'gradient'], added, state: { gradient: { space: 'oklab', stops: stops(points) }, ...state }, controls: [...o.only, ctl.grain, ctl.glow] };
  const li = (state.elements || []).findIndex((e) => e.type === 'line');
  if (li >= 0) {
    controls.push(C.elColor(li, 'color', 'Light edge'), C.elColor(li, 'hazeColor', 'Edge glow'), C.el(li, 'intensity', 'Edge brightness', 0, 3),
      C.el(li, 'haze', 'Glow spread', 0, 0.6, 0.005), C.el(li, 'hazeAmount', 'Glow strength', 0, 3), C.el(li, 'sway', 'Sway', 0, 0.1, 0.001, { when: onMotion }));
  }
  if (state.elements?.[li]?.fill > 0) controls.push(C.elColor(li, 'fillColor', 'Shadow side'), C.el(li, 'fillSoft', 'Edge softness', 0.001, 0.4, 0.001));
  if (state.shape.mode === 'pools') controls.push(...state.shape.pools.map((_, i) => C.num(`shape.pools.${i}.size`, `Glow ${i + 1} size`, 0.03, 0.6, 0.001)));
  if (state.shape.mode === 'radial') controls.push(C.num('shape.zoom', 'Rings size', 0.3, 4), ctl.cx, ctl.cy);
  controls.push(...(o.extra || []), ctl.grain, ctl.glow);
  return { id, name, tags: ['new', 'cosmic', 'gradient'], added, state: { gradient: { space: 'oklab', stops: stops(points) }, ...state }, controls };
}

// ---- Long exposure: photographs taken while the camera moves, from the user's references. Mesh
// points [x, y, color, role] are warped and stretched along the sweep, then dragged further by the
// motion blur (along motionAngle when it differs from the stretch), under film grain and a soft
// bloom. Light objects ride in the same sweep: blades of light (lxStreaks), bundles of fine light
// strands (lxRibbon) and light trails with a bright head (lxTrail).
const lxStreaks = (o) => ({
  type: 'streaks', x: 0.5, y: 0.5, size: 1.1, count: 26, length: 0.7, width: 0.05, angle: 72, fan: 6, jitter: 8, bend: 0.02, sharpness: 0.5,
  dispersion: 1, haze: 0.4, brightness: 2, depth: 0.6, speed: 1, travel: 0.4, gap: 0.02, shimmer: 0.2, seed: 4,
  color: '#f4f8ff', glowColor: '#ff2a3a', accent: '#38c8ff', ...o,
});
const lxRibbon = (o) => ({
  type: 'ribbon', x: 0.45, y: 0.5, size: 0.12, mode: 'wave', strands: 8, spread: 0.016, twist: 0.5, width: 0.0016, wave: 0.035, waves: 1.2,
  haze: 0.45, hazeSize: 0.03, brightness: 1.3, rotation: -8, fade: 0.9, wander: 0.4, depth: 0.5,
  color: '#fff1dc', glowColor: '#ffb07a', accent: '#ff7a3c', ...o,
});
// A light trail from head to end (canvas shares, laid out on a 9:16 frame): a light ribbon whose
// fine strands start at a bright head and fade, spreading, along an S-curve behind it.
const lxTrail = ([x0, y0], [x1, y1], o) => {
  const dx = (x1 - x0) * (9 / 16), dy = y1 - y0;
  return lxRibbon({
    x: (x0 + x1) / 2, y: (y0 + y1) / 2, size: Math.hypot(dx, dy) / 2, rotation: (Math.atan2(dy, dx) * 180) / Math.PI, head: 1,
    strands: 7, spread: 0.026, twist: 0.1, width: 0.0008, wave: 0.01, waves: 1, haze: 0.22, hazeSize: 0.02, brightness: 2.2, wander: 0.35, seed: 3,
    color: '#fff4dc', glowColor: '#ffd09a', accent: '#ffa060', ...o,
  });
};
const SPARKLER = { twist: 0.3, wander: 0.4, haze: 0.25, color: '#fff3d0', glowColor: '#ffcf6a', accent: '#e89a2a' };
/** d: the warp and blur (filmDistort); o: soft (mesh softness), grain, glow, vignette, elements. */
function longExposure(id, name, pts, d, o = {}) {
  const els = o.elements || [];
  const all = (type) => els.flatMap((e, i) => (e.type === type ? [i] : []));
  const lights = [['streaks', 'Light streaks'], ['ribbon', 'Light trails']].flatMap(([type, label]) => {
    const idx = all(type);
    if (!idx.length) return [];
    const paths = (key) => idx.map((i) => `elements.${i}.${key}`);
    return [C.colors(paths('color'), label), C.colors(paths('glowColor'), `${label} glow`),
      { kind: 'slider', paths: paths('brightness'), label: `${label} brightness`, min: 0, max: 4, step: 0.01 }];
  });
  return {
    id, name, tags: ['new', 'longexp', 'gradient'], added: '2026-10-19',
    state: {
      gradient: meshStops(pts),
      shape: { mode: 'mesh', meshSoftness: o.soft ?? 1.4, zoom: 1 },
      distort: filmDistort({ ...d, motionAngle: d.motionAngle ?? d.warpStretchAngle }),
      effects: filmEffects({ grain: o.grain ?? 0.18, glow: o.glow ?? 0.3, glowThreshold: 0.55, glowRadius: 0.6, vignette: o.vignette ?? 0.15 }),
      anim: filmAnim({ meshMotion: 0.2 }),
      ...(els.length ? { elements: els } : {}),
    },
    controls: [
      ...roleColors(pts), ...lights,
      C.num('distort.motionBlur', 'Motion blur', 0, 3, 0.01, { hint: 'How far the camera drags the light' }),
      { kind: 'slider', paths: ['distort.motionAngle', 'distort.warpStretchAngle'], label: 'Direction', min: 0, max: 180, step: 1, unit: '°' },
      C.num('distort.warpStretch', 'Streaks', 0, 5, 0.01, { hint: 'How far the colors smear into streaks' }),
      ctl.blur, ctl.warp, ctl.grain, ctl.glow, ctl.vignette,
      C.num('anim.meshMotion', 'Wander', 0, 1, 0.01, { when: onMotion, hint: 'How far the colors wander over a loop' }), ctl.speed,
    ],
  };
}

// ---- Paper cut: sheets of cut paper stacked one in front of another with soft shadows between
// them (the Paper style), under a paper texture. colors: the back sheet first, the front one last,
// one sheet per color. p: the Paper settings that differ from these; o.paper: the texture amount.
function paperPreset(id, name, colors, p = {}, o = {}) {
  const n = colors.length;
  return {
    id, name, tags: ['new', 'paper', 'gradient'], added: '2026-10-21',
    state: {
      gradient: { space: 'oklab', stops: stops(colors.map((c, i) => [i / (n - 1), c])) },
      shape: { mode: 'paper', zoom: 1 },
      style: { paper: { layout: 'waves', sheets: n, wave: 0.6, detail: 0.3, angle: 0, shadow: 0.7, softness: 0.4, depth: 0.5, light: -90, edge: 0.7, fibres: 0.5, rough: 0.25, spread: 0.8, position: 0, variety: 0.5, speed: 1, ...p } },
      distort: { warp: 0, liquid: 0, seed: 7 },
      effects: { grain: 0.03 },
      texture: { type: 'paper', amount: o.paper ?? 0.35, marks: 'both' },
    },
    controls: [
      ...colors.map((_, i) => C.stop(i, i === 0 ? 'Back sheet' : i === n - 1 ? 'Front sheet' : `Sheet ${i + 1}`)),
      C.seg('style.paper.layout', 'Layout', [['waves', 'Waves'], ['rings', 'Rings'], ['arches', 'Arches']].map(([value, label]) => ({ value, label }))),
      C.int('style.paper.sheets', 'Sheets', 2, 9), C.num('style.paper.wave', 'Wave', 0, 1.5), C.num('style.paper.detail', 'Detail', 0, 1),
      C.num('style.paper.variety', 'Variety', 0, 1), C.num('style.paper.spread', 'Spread', 0, 1), C.num('style.paper.angle', 'Angle', -180, 180, 1, { unit: '°' }),
      C.num('style.paper.shadow', 'Shadow', 0, 1), C.num('style.paper.depth', 'Depth', 0, 1), C.num('style.paper.softness', 'Shadow softness', 0, 1),
      C.num('style.paper.light', 'Light from', -180, 180, 1, { unit: '°' }), C.num('style.paper.edge', 'Edge light', 0, 1), C.num('style.paper.rough', 'Hand cut', 0, 1),
      C.num('texture.amount', 'Paper texture', 0, 1), C.int('distort.seed', 'Seed', 0, 999),
      C.int('style.paper.speed', 'Breathe', 0, 4, { when: onMotion, hint: 'How many times the sheets breathe and drift per loop' }), ctl.speed,
    ],
  };
}

// Paper sheet presets: one sheet of paper, crumpled, folded or torn into strips, on smooth,
// watercolor, kraft, handmade or laid paper. Colors run across the sheet (torn: from the bottom
// strip to the top one; handmade: the paper, then its flecks).
const SHEET_FORMS = [['flat', 'Flat'], ['crumpled', 'Crumpled'], ['folded', 'Folded'], ['torn', 'Torn']].map(([value, label]) => ({ value, label }));
const SHEET_PAPERS = [['smooth', 'Smooth'], ['watercolor', 'Watercolor'], ['kraft', 'Kraft'], ['handmade', 'Handmade'], ['laid', 'Laid']].map(([value, label]) => ({ value, label }));
function sheetPreset(id, name, colors, p = {}) {
  const n = colors.length;
  const k = { form: 'crumpled', paper: 'smooth', wrinkles: 0.6, size: 0.5, folds: 3, sheets: n, tear: 0.6, edges: 0.6, light: 120, contrast: 0.5, grain: 0.5, fibres: 0.4, specks: 0.2, age: 0, angle: 90, spread: 0.8, position: 0, shadow: 0.6, variety: 0.5, speed: 1, ...p };
  const torn = k.form === 'torn';
  const label = (i) => (torn ? (i === 0 ? 'Back sheet' : `Strip ${i}`) : k.paper === 'handmade' ? (i === 0 ? 'Paper' : `Fleck ${i}`) : n === 2 ? (i === 0 ? 'Paper' : 'Shade') : `Color ${i + 1}`);
  return {
    id, name, tags: ['new', 'sheets', 'gradient'], added: '2026-10-21',
    state: {
      gradient: { space: 'oklab', stops: stops(colors.map((c, i) => [i / (n - 1), c])) },
      shape: { mode: 'sheet', zoom: 1 },
      style: { sheet: k },
      distort: { warp: 0, liquid: 0, seed: p.seed ?? 7 },
      effects: { grain: 0.02, glow: 0, vignette: 0 },
      anim: { evolve: 0, drift: 0, duration: 12 },
    },
    controls: [
      ...colors.map((_, i) => C.stop(i, label(i))),
      C.seg('style.sheet.form', 'Form', SHEET_FORMS), C.seg('style.sheet.paper', 'Paper', SHEET_PAPERS),
      ...(k.form === 'flat' ? [] : [C.num('style.sheet.wrinkles', 'Wrinkles', 0, 1), C.num('style.sheet.size', 'Crease size', 0, 1)]),
      ...(k.form === 'folded' ? [C.int('style.sheet.folds', 'Folds', 1, 8), C.num('style.sheet.edges', 'Worn folds', 0, 1)] : []),
      ...(torn ? [C.int('style.sheet.sheets', 'Strips', 2, 8), C.num('style.sheet.tear', 'Tear', 0, 1), C.num('style.sheet.edges', 'White edges', 0, 1), C.num('style.sheet.shadow', 'Shadow', 0, 1), C.num('style.sheet.spread', 'Spread', 0, 1), C.num('style.sheet.position', 'Position', -0.5, 0.5)] : []),
      C.num('style.sheet.angle', 'Angle', -180, 180, 1, { unit: '°' }), C.num('style.sheet.light', 'Light from', -180, 180, 1, { unit: '°' }), C.num('style.sheet.contrast', 'Contrast', 0, 1),
      C.num('style.sheet.grain', 'Grain', 0, 1), C.num('style.sheet.fibres', 'Fibres', 0, 1), C.num('style.sheet.specks', 'Specks', 0, 1), C.num('style.sheet.age', 'Age', 0, 1),
      C.int('distort.seed', 'Seed', 0, 999),
      C.int('style.sheet.speed', 'Light sway', 0, 4, { when: onMotion, hint: 'How many times the light sways across the paper per loop' }), ctl.speed,
    ],
  };
}

// Grunge presets: worn, stained surfaces like scanned paper, concrete and plaster textures.
// Colors run from the lightest tone to the darkest.
const GRUNGE_SURFACES = [['stained', 'Stained'], ['wash', 'Wash'], ['speckle', 'Speckle'], ['plaster', 'Plaster'], ['ribbed', 'Ribbed'], ['spray', 'Spray'], ['glow', 'Glow']].map(([value, label]) => ({ value, label }));
const grungeIs = (...list) => (s) => list.includes(s.style.grunge.surface);
function grungePreset(id, name, colors, p = {}) {
  const n = colors.length;
  const k = { surface: 'stained', scale: 0.5, contrast: 0.5, grain: 0.4, grit: 0.4, specks: 0.15, scratches: 0, relief: 0.3, light: 120, fade: 0, angle: 90, position: 0, burn: 0.2, detail: 0.5, warp: 0.4, speed: 1, glow: 0, lines: 0.5, turn: 0, spots: 0.3, drift: 1, ...p };
  const label = (i) => (i === 0 ? 'Lightest' : i === n - 1 ? 'Darkest' : `Tone ${i + 1}`);
  return {
    id, name, tags: ['new', 'grunge', 'gradient'], added: '2026-10-26',
    state: {
      gradient: { space: 'oklab', stops: stops(colors.map((c, i) => [i / (n - 1), c])) },
      shape: { mode: 'grunge', zoom: 1 },
      style: { grunge: k },
      distort: { warp: 0, liquid: 0, seed: p.seed ?? 7 },
      effects: { grain: 0, glow: 0, vignette: 0 },
      anim: { evolve: 0, drift: 0, duration: 16 },
    },
    controls: [
      ...colors.map((_, i) => C.stop(i, label(i))),
      C.seg('style.grunge.surface', 'Surface', GRUNGE_SURFACES),
      C.num('style.grunge.scale', 'Size', 0, 1), C.num('style.grunge.contrast', 'Contrast', 0, 1), C.num('style.grunge.detail', 'Roughness', 0, 1), C.num('style.grunge.warp', 'Warp', 0, 1),
      C.num('style.grunge.grain', 'Grain', 0, 1), C.num('style.grunge.grit', 'Speck size', 0, 1, 0.01, { when: grungeIs('speckle', 'spray', 'glow', 'ribbed') }),
      C.num('style.grunge.spots', 'Drops', 0, 1, 0.01, { when: grungeIs('wash') }),
      C.num('style.grunge.lines', 'Lines', 0, 1, 0.01, { when: grungeIs('plaster', 'ribbed', 'spray') }),
      C.num('style.grunge.turn', 'Turn', -90, 90, 1, { unit: '°', when: (s) => grungeIs('plaster', 'ribbed', 'glow')(s) || s.style.grunge.glow > 0 }),
      C.num('style.grunge.fade', 'Fade', 0, 1), C.num('style.grunge.angle', 'Fade angle', -180, 180, 1, { unit: '°', when: (s) => s.style.grunge.fade > 0 }), C.num('style.grunge.position', 'Fade position', -0.5, 0.5, 0.01, { when: (s) => s.style.grunge.fade > 0 }),
      C.num('style.grunge.glow', 'Light', 0, 1, 0.01, { when: (s) => s.style.grunge.surface !== 'glow' }), C.num('style.grunge.burn', 'Burnt edges', 0, 1),
      C.num('style.grunge.specks', 'Specks', 0, 1), C.num('style.grunge.scratches', 'Scratches', 0, 1), C.num('style.grunge.relief', 'Relief', 0, 1),
      C.int('distort.seed', 'Seed', 0, 999),
      C.int('style.grunge.speed', 'Stains shift', 0, 4, { when: onMotion, hint: 'How many times the stains shift and come back per loop' }),
      C.int('style.grunge.drift', 'Light drift', 0, 4, { when: (s) => onMotion(s) && (s.style.grunge.surface === 'glow' || s.style.grunge.glow > 0), hint: 'How many times the light drifts round per loop' }),
      ctl.speed,
    ],
  };
}

// Analog presets: photographic and print textures, after cyanotypes, damaged film, photocopies,
// smeared paint and dry brush strokes. Colors run from the lightest tone to the darkest.
const ANALOG_SURFACES = [['cyanotype', 'Cyanotype'], ['film', 'Film'], ['copy', 'Photocopy'], ['smear', 'Smear'], ['brush', 'Brush']].map(([value, label]) => ({ value, label }));
const analogIs = (...list) => (s) => list.includes(s.style.analog.surface);
function analogPreset(id, name, colors, p = {}) {
  const n = colors.length;
  const { seed = 7, ...rest } = p;
  const k = { surface: 'cyanotype', scale: 0.5, contrast: 0.6, grain: 0.5, detail: 0.5, warp: 0.4, streaks: 0.5, dust: 0.3, scratches: 0.2, leak: 0, border: 0, turn: 0, spread: 0.5, position: 0, angle: -90, speed: 1, flicker: 1, specks: 0, tape: 0, ...rest };
  const label = (i) => (i === 0 ? 'Lightest' : i === n - 1 ? 'Darkest' : `Tone ${i + 1}`);
  return {
    id, name, tags: ['new', 'analog', 'gradient'], added: '2026-10-27',
    state: {
      gradient: { space: 'oklab', stops: stops(colors.map((c, i) => [i / (n - 1), c])) },
      shape: { mode: 'analog', zoom: 1 },
      style: { analog: k },
      distort: { warp: 0, liquid: 0, seed },
      effects: { grain: 0, glow: 0, vignette: 0 },
      anim: { evolve: 0, drift: 0, duration: 16 },
    },
    controls: [
      ...colors.map((_, i) => C.stop(i, label(i))),
      C.seg('style.analog.surface', 'Surface', ANALOG_SURFACES),
      C.num('style.analog.scale', 'Size', 0, 1), C.num('style.analog.contrast', 'Contrast', 0, 1), C.num('style.analog.detail', 'Roughness', 0, 1), C.num('style.analog.warp', 'Warp', 0, 1),
      C.num('style.analog.streaks', 'Streaks', 0, 1), C.num('style.analog.turn', 'Turn', -90, 90, 1, { unit: '°' }),
      C.num('style.analog.spread', 'Amount', 0, 1, 0.01, { when: (s) => !analogIs('film')(s) }),
      C.num('style.analog.angle', 'Angle', -180, 180, 1, { unit: '°', when: (s) => !analogIs('brush')(s) }), C.num('style.analog.position', 'Position', -0.5, 0.5),
      C.num('style.analog.grain', 'Grain', 0, 1), C.num('style.analog.dust', 'Dust', 0, 1), C.num('style.analog.scratches', 'Scratches', 0, 1), C.num('style.analog.specks', 'Specks', 0, 1),
      C.num('style.analog.leak', 'Light leak', 0, 1), C.num('style.analog.tape', 'Tape', 0, 1), C.num('style.analog.border', 'Torn border', 0, 1),
      C.int('distort.seed', 'Seed', 0, 999),
      C.int('style.analog.speed', 'Drift', 0, 4, { when: onMotion, hint: 'How many times the texture drifts round per loop' }),
      C.int('style.analog.flicker', 'Flicker', 0, 4, { when: onMotion, hint: 'Film grain boiling and the leak flickering; on Photocopy, the scanner light passing' }),
      ctl.speed,
    ],
  };
}

// Dither dots: a soft light read through a screen of square dots (ordered dithering). Colors: the
// ground, then the dots from the dimmest light (shadow) through the middle to the highlight.
const DITHER_LIGHTS = [['ribbon', 'Ribbon'], ['glows', 'Glows'], ['waves', 'Waves'], ['ripples', 'Ripples'], ['orb', 'Orb']].map(([value, label]) => ({ value, label }));
const ditherIs = (...list) => (s) => list.includes(s.style.dither.layout);
function ditherPreset(id, name, colors, p = {}, o = {}) {
  const k = { layout: 'ribbon', cell: 3, matrix: 8, intensity: 1, drift: 1, shiftX: 0, shiftY: 0, size: 1, width: 1, glow: 1, third: 0, waves: 4, speed: 1, pulses: 0, pulse: 0.38, pulseX: 0.75, pulseY: 0.8, ...p };
  const light = (colors[0].match(/\w\w/g) || []).reduce((a, h) => a + parseInt(h, 16), 0) > 600;
  return {
    id, name, tags: ['new', 'dither', 'gradient', ...(o.tags || [])], added: '2026-11-02',
    state: {
      gradient: { space: 'oklab', stops: stops(colors.map((c, i) => [i / (colors.length - 1), c])) },
      shape: { mode: 'dither', zoom: 1 },
      style: { dither: k },
      distort: { warp: 0, liquid: 0 },
      // Fine monochrome grain; on a dark ground, a soft vignette. No glow or blur: the dots stay crisp.
      effects: { grain: light ? 0.02 : 0.025, grainSize: 1, grainMono: true, glow: 0, soft: 0, chroma: 0, vignette: o.vignette ?? (light ? 0 : 0.55), vignetteSoft: 0.8 },
      anim: { evolve: 0, drift: 0, duration: o.duration ?? 12 },
    },
    controls: [
      C.stop(0, 'Ground'), C.stop(1, 'Shadow dots'), C.stop(2, 'Middle dots'), C.stop(3, 'Bright dots'),
      C.seg('style.dither.layout', 'Light', DITHER_LIGHTS),
      C.int('style.dither.cell', 'Dot size', 2, 8, { unit: ' px', hint: 'At 1080p; it scales with the size. Bigger dots survive social media compression better' }),
      C.seg('style.dither.matrix', 'Screen', [{ value: 8, label: 'Fine' }, { value: 4, label: 'Coarse' }]),
      C.num('style.dither.intensity', 'Light', 0.3, 1.6), C.num('style.dither.size', 'Zoom', 0.5, 2),
      C.num('style.dither.width', 'Width', 0.4, 2, 0.01, { when: (s) => !ditherIs('glows')(s) }), C.num('style.dither.glow', 'Glow size', 0.5, 1.8),
      C.num('style.dither.third', 'Third glow', 0, 1, 0.01, { when: ditherIs('glows') }), C.int('style.dither.waves', 'Waves', 2, 6, { when: ditherIs('waves') }),
      C.num('style.dither.shiftX', 'Move across', -600, 600, 10), C.num('style.dither.shiftY', 'Move up', -400, 400, 10),
      C.num('style.dither.drift', 'Drift', 0, 2, 0.01, { when: onMotion }),
      C.int('style.dither.speed', 'Roll', 0, 4, { when: (s) => onMotion(s) && ditherIs('waves', 'ripples')(s), hint: 'How many times the waves or rings roll on per loop' }),
      C.int('style.dither.pulses', 'Pulses', 0, 4, { when: onMotion, hint: 'Rings of light spreading through the dots, this many per loop' }),
      C.num('style.dither.pulse', 'Pulse strength', 0.1, 0.7, 0.01, { when: (s) => onMotion(s) && s.style.dither.pulses > 0 }),
      C.num('style.dither.pulseX', 'Pulse across', 0, 1, 0.01, { when: (s) => onMotion(s) && s.style.dither.pulses > 0 }),
      C.num('style.dither.pulseY', 'Pulse down', 0, 1, 0.01, { when: (s) => onMotion(s) && s.style.dither.pulses > 0 }),
      C.num('effects.grain', 'Grain', 0, 0.1, 0.005), C.num('effects.vignette', 'Vignette', 0, 0.8),
      ctl.speed,
    ],
  };
}

// Line field: a screen of short strokes laid along a flowing field and lit by a soft light (after the
// user's references: strokes following waves and a swirl, with a soft moiré). Colors: the ground,
// then the strokes from the dimmest light to the brightest.
const LINEFIELD_LAYOUTS = [['waves', 'Waves'], ['swirl', 'Swirl'], ['flow', 'Flow'], ['burst', 'Burst']].map(([value, label]) => ({ value, label }));
const lfIs = (...list) => (s) => list.includes(s.style.linefield.layout);
function linefieldPreset(id, name, colors, p = {}, o = {}) {
  const k = { layout: 'waves', cell: 22, length: 0.75, weight: 2.2, intensity: 1, drift: 1, shiftX: 0, shiftY: 0, size: 1, bands: 3, bend: 1, contrast: 1, follow: 0.3, width: 1, glow: 1, cx: 0.5, cy: 0.5, rows: 1, jitter: 0, speed: 1, ...p };
  const light = (colors[0].match(/\w\w/g) || []).reduce((a, h) => a + parseInt(h, 16), 0) > 600;
  return {
    id, name, tags: ['new', 'linefield', 'gradient', ...(o.tags || [])], added: '2026-11-08',
    state: {
      gradient: { space: 'oklab', stops: stops(colors.map((c, i) => [i / (colors.length - 1), c])) },
      shape: { mode: 'linefield', zoom: 1 },
      style: { linefield: k },
      distort: { warp: 0, liquid: 0 },
      // Crisp strokes: no blur; a little glow on the brightest, fine grain and, on a dark ground, a vignette.
      effects: { grain: light ? 0.02 : 0.03, grainSize: 1, grainMono: true, glow: o.glow ?? (light ? 0 : 0.18), glowThreshold: 0.6, glowRadius: 0.4, soft: 0, chroma: 0, vignette: o.vignette ?? (light ? 0 : 0.45), vignetteSoft: 0.8 },
      anim: { evolve: 0, drift: 0, duration: o.duration ?? 12 },
    },
    controls: [
      C.stop(0, 'Ground'), C.stop(1, 'Dim strokes'), C.stop(2, 'Middle strokes'), C.stop(3, 'Bright strokes'),
      C.seg('style.linefield.layout', 'Field', LINEFIELD_LAYOUTS),
      C.int('style.linefield.cell', 'Spacing', 6, 30, { unit: ' px', hint: 'The grid at 1080p; it scales with the size' }),
      C.num('style.linefield.length', 'Stroke length', 0.2, 1.6), C.num('style.linefield.weight', 'Stroke weight', 0.6, 4, 0.05),
      C.num('style.linefield.rows', 'Row spacing', 0.4, 1.6), C.num('style.linefield.follow', 'Length follows light', 0, 1),
      C.num('style.linefield.intensity', 'Light', 0.3, 2), C.num('style.linefield.contrast', 'Contrast', 0.4, 3),
      C.int('style.linefield.bands', 'Bands', 1, 8, { hint: 'Bands of light (Waves), arms (Swirl) or rays (Burst)', when: (s) => !lfIs('flow')(s) }),
      C.num('style.linefield.bend', 'Bend', 0, 2.5), C.num('style.linefield.width', 'Width', 0.3, 2.5), C.num('style.linefield.glow', 'Glow size', 0.4, 2.5),
      C.num('style.linefield.cx', 'Center across', 0, 1, 0.01, { when: lfIs('swirl', 'burst') }), C.num('style.linefield.cy', 'Center down', 0, 1, 0.01, { when: lfIs('swirl', 'burst') }),
      C.num('style.linefield.jitter', 'Jitter', 0, 1), C.num('style.linefield.size', 'Zoom', 0.4, 2.5),
      C.num('style.linefield.shiftX', 'Move across', -800, 800, 10), C.num('style.linefield.shiftY', 'Move up', -500, 500, 10),
      C.num('style.linefield.drift', 'Drift', 0, 2, 0.01, { when: onMotion }),
      C.int('style.linefield.speed', 'Roll', 0, 4, { when: onMotion, hint: 'How many times the light rolls on along the strokes per loop' }),
      C.num('effects.glow', 'Glow', 0, 1), C.num('effects.grain', 'Grain', 0, 0.1, 0.005), C.num('effects.vignette', 'Vignette', 0, 0.8),
      ctl.speed,
    ],
  };
}

// Soft flames ("Velvet flames"): one soft shape of light melted into smoke by a slow warp, under
// heavy film grain (after the user's references: a pink flame on indigo, pastel smoke on black, red
// tongues under a cream sky, teal marbling, a cream wave, a blue limb of light). The Soft flame
// style draws it soft, so there is no blur pass. list: [place in the gradient, color, name], from
// the ground to the core; k: the style's settings.
const FLAME_LAYOUTS = [['plume', 'Plume'], ['ribbons', 'Ribbons'], ['wave', 'Wave'], ['bloom', 'Bloom'], ['tongues', 'Tongues']].map(([value, label]) => ({ value, label }));
const flIs = (...list) => (s) => list.includes(s.style.flame.layout);
function flamePreset(id, name, list, k = {}, o = {}) {
  return {
    id, name, tags: ['new', o.group || 'flame', 'gradient', ...(o.tags || [])], added: '2026-11-12',
    state: {
      gradient: { space: 'oklab', stops: stops(list.map(([pos, c]) => [pos, c])) },
      shape: { mode: 'flame', zoom: 1 },
      style: { flame: { layout: 'plume', size: 1, softness: 0.5, turbulence: 1, detail: 1.2, stretch: 2, lean: 0, width: 0.3, seed: 3, cx: 0.5, cy: 0.5, contrast: 1, vary: 0.3, count: 3, reach: 1, sway: 1, flow: 1, spray: 0, ...k } },
      distort: { warp: 0, liquid: 0 },
      effects: { grain: o.grain ?? 0.2, grainSize: o.grainSize ?? 1.4, grainMono: true, glow: o.glow ?? 0, glowThreshold: 0.6, soft: 0, chroma: 0, vignette: o.vignette ?? 0, ...(o.effects || {}) },
      anim: { evolve: 0, drift: 0, duration: o.duration ?? 14 },
      ...(o.state || {}),
    },
    controls: [
      ...list.map(([, , label], i) => C.stop(i, label)),
      C.seg('style.flame.layout', 'Shape', FLAME_LAYOUTS),
      C.num('style.flame.size', 'Size', 0.3, 3), C.num('style.flame.width', 'Width', 0.03, 1.5), C.num('style.flame.reach', 'Reach', 0.05, 3, 0.01, { hint: 'How long the plume is, how high the wave or the tongues go, how tall the bloom is', when: (s) => !flIs('ribbons')(s) }),
      C.num('style.flame.count', 'Count', 0, 8, 0.05, { hint: 'Ribbons, waves across, lobes or tongues', when: (s) => !flIs('plume')(s) }),
      C.num('style.flame.softness', 'Softness', 0, 1.5), C.num('style.flame.contrast', 'Core', 0.2, 3, 0.01, { hint: 'Lower lets the core spread; higher keeps it small in a wide halo' }),
      C.num('style.flame.turbulence', 'Turbulence', 0, 3, 0.01, { hint: 'How far the flow bends the shape' }),
      C.num('style.flame.detail', 'Wisp size', 0.3, 4, 0.01, { hint: 'Higher makes smaller, busier wisps' }), C.num('style.flame.stretch', 'Wisp height', 0.3, 5),
      C.num('style.flame.vary', 'Color drift', 0, 1), C.num('style.flame.spray', 'Spray', 0, 1, 0.01, { hint: 'Dissolves the light into fine specks, like spray paint' }), C.num('style.flame.lean', 'Lean', -180, 180, 1, { unit: '°' }),
      C.num('style.flame.cx', 'Move across', -0.2, 1.2), C.num('style.flame.cy', 'Move down', -0.4, 1.4),
      C.int('style.flame.seed', 'Seed', 0, 60), ctl.grain, C.num('effects.grainSize', 'Grain size', 0.5, 3),
      C.head('Motion', onMotion),
      C.num('style.flame.flow', 'Flow', 0, 3, 0.01, { when: onMotion, hint: 'How far the smoke moves over the loop' }),
      C.num('style.flame.sway', 'Sway', 0, 3, 0.01, { when: onMotion }),
      ctl.speed,
    ],
  };
}

// Dune: sand under wind (the Dune style, duneView in js/renderer.js). A preset is its colors (from
// the deepest shadow to the lightest sand; with a sky, the last third is the sky) and its settings.
const DUNE_LAYOUTS = [['waves', 'Waves'], ['crest', 'Crest'], ['layers', 'Layers'], ['ripples', 'Ripples']].map(([value, label]) => ({ value, label }));
const duIs = (...list) => (s) => list.includes(s.style.dune.layout);
function dunePreset(id, name, list, k = {}, o = {}) {
  return {
    id, name, tags: ['new', 'dune', ...(o.tags || [])], added: '2026-11-19', ...(o.pro ? { pro: true } : {}),
    state: {
      gradient: { space: 'oklab', stops: stops(list.map(([pos, c]) => [pos, c])) },
      shape: { mode: 'dune', zoom: 1 },
      style: { dune: { layout: 'waves', size: 1, softness: 0.6, drift: 1, wind: 60, lines: 0.6, fine: 1, light: 60, seed: 3, height: 0.5, contrast: 1, sharp: 0.5, tone: 1, creep: 0, sand: 0, gust: 1, haze: 0, count: 2.2, bend: 1, flow: 1, veins: 0, shift: 0, sun: 0, sunX: 0.5, sunY: 0.3, sunSize: 0.12, faces: 0, spine: 0, valley: 0, ...k } },
      distort: { warp: 0, liquid: 0 },
      effects: { grain: o.grain ?? 0.2, grainSize: o.grainSize ?? 1.2, grainMono: true, glow: 0, soft: 0, chroma: 0, vignette: o.vignette ?? 0, ...(o.effects || {}) },
      anim: { evolve: 0, drift: 0, duration: o.duration ?? 16 },
      ...(o.state || {}),
    },
    controls: [
      ...list.map(([, , label], i) => C.stop(i, label)),
      C.seg('style.dune.layout', 'Scene', DUNE_LAYOUTS),
      C.num('style.dune.size', 'Size', 0.3, 3),
      C.num('style.dune.count', 'Count', 0.5, 8, 0.05, { hint: 'Waves of sand, dunes one behind another, or ripples', when: (s) => !duIs('crest')(s) }),
      C.num('style.dune.bend', 'Winding', 0, 3, 0.01, { hint: 'How far the sand winds instead of running straight' }),
      C.num('style.dune.sharp', 'Crest', 0, 1, 0.01, { hint: 'A soft even swell, or a long slope up to a crest with a steep face behind it', when: duIs('waves', 'ripples') }),
      C.num('style.dune.spine', 'Spine', 0, 1, 0.01, { hint: 'The dune\'s lit side and its shaded side meet in a sharp edge that winds down from the peak', when: duIs('crest') }),
      C.num('style.dune.valley', 'Valley', 0, 1, 0.01, { hint: 'Two dunes, one either side, with a dip between them', when: duIs('crest') }),
      C.num('style.dune.faces', 'Faces', 0, 1.5, 0.01, { hint: 'Each dune gets a side in the light and a side in the shade', when: duIs('layers') }),
      C.num('style.dune.softness', 'Softness', 0, 1),
      C.num('style.dune.contrast', 'Light and shade', 0, 2.5),
      C.num('style.dune.tone', 'Light to dark', -1.5, 1.5, 0.01, { hint: 'How far the picture runs from light at the top to dark at the bottom', when: duIs('waves', 'ripples') }),
      C.num('style.dune.height', 'Height', 0, 1, 0.01, { hint: 'Where the crest sits, or how light the whole picture is' }),
      C.num('style.dune.lines', 'Wind lines', 0, 2, 0.01, { hint: 'Fine lines and ripples combed into the sand by the wind' }),
      C.num('style.dune.fine', 'Line fineness', 0.3, 3),
      C.num('style.dune.veins', 'Crest light', 0, 1.5, 0.01, { hint: 'A line of light along each crest', when: duIs('waves', 'ripples') }),
      C.num('style.dune.haze', 'Haze', 0, 1.5, 0.01, { hint: 'Dust in the troughs, haze on the horizon, or mist between the dunes' }),
      C.num('style.dune.sun', 'Sun', 0, 1, 0.01, { hint: 'A sun (or a moon) in the sky, behind the dunes', when: duIs('crest', 'layers') }),
      C.num('style.dune.sunSize', 'Sun size', 0.02, 0.5, 0.005, { when: (s) => duIs('crest', 'layers')(s) && s.style.dune.sun > 0 }),
      C.num('style.dune.sunX', 'Sun across', 0, 1, 0.01, { when: (s) => duIs('crest', 'layers')(s) && s.style.dune.sun > 0 }),
      C.num('style.dune.sunY', 'Sun down', 0, 1, 0.01, { when: (s) => duIs('crest', 'layers')(s) && s.style.dune.sun > 0 }),
      C.num('style.dune.sand', 'Blowing sand', 0, 3, 0.01, { hint: 'Sand flying in the wind' }),
      C.num('style.dune.wind', 'Wind direction', -180, 180, 1, { unit: '°', hint: 'The way the wind blows: the waves and the ripples lie across it and the sand flies along it' }),
      C.num('style.dune.light', 'Light from', -180, 180, 1, { unit: '°', hint: 'The side the light comes from' }),
      C.num('style.dune.shift', 'Move across', -0.6, 0.6),
      C.int('style.dune.seed', 'Seed', 0, 60), ctl.grain, C.num('effects.grainSize', 'Grain size', 0.5, 3),
      C.head('Motion', onMotion),
      C.num('style.dune.flow', 'Breathe', 0, 3, 0.01, { when: onMotion, hint: 'How far the sand shifts shape over the loop' }),
      C.int('style.dune.drift', 'Travel', 0, 3, { when: (s) => onMotion(s) && duIs('waves')(s), hint: 'How many waves the dunes travel with the wind per loop' }),
      C.int('style.dune.creep', 'Ripples creep', 0, 4, { when: (s) => onMotion(s) && duIs('crest', 'ripples')(s), hint: 'How many ripples creep with the wind per loop' }),
      C.int('style.dune.gust', 'Gust', 0, 3, { when: (s) => onMotion(s) && s.style.dune.sand > 0, hint: 'How fast the sand flies' }),
      ctl.speed,
    ],
  };
}

// Afterlight: soft light in space (the Afterlight style, afterlightView in js/renderer.js). A preset is
// its eight colors, by part (see AF_STOPS), and its settings; every scene places itself, and cx, cy,
// tilt and squash move it from there.
const AF_LAYOUTS = [['planet', 'Planet'], ['eclipse', 'Eclipse'], ['swirl', 'Swirl'], ['ridges', 'Ridges'], ['crossing', 'Crossing'], ['tide', 'Tide'], ['clouds', 'Clouds'], ['veil', 'Veil']].map(([value, label]) => ({ value, label }));
const AF_STOPS = ['Space', 'Haze', 'Body', 'Glow', 'Core', 'Warm', 'Ember', 'Accent'];
const afIs = (...l) => (s) => l.includes(s.style.afterlight.layout);
const afStar = (s) => s.style.afterlight.star > 0;
function afterlightPreset(id, name, colors, k = {}, o = {}) {
  return {
    id, name, tags: ['new', 'afterlight', 'dark', ...(o.tags || [])].filter((t) => !(o.light && t === 'dark')), added: '2027-01-02', ...(o.pro ? { pro: true } : {}),
    state: {
      gradient: { space: 'oklab', stops: stops(colors.map((c, i) => [i / (colors.length - 1), c])) },
      shape: { mode: 'afterlight', zoom: 1, wrap: 'clamp', repeat: 1, offset: 0 },
      style: { afterlight: { layout: 'planet', size: 1, spread: 1, softness: 0.5, cx: 0.5, cy: 0.5, tilt: 0, squash: 1, light: 1, core: 1, warm: 1, ember: 1, accent: 1, haze: 0.6, stars: 0.3, dust: 0, star: 0, starX: 0.5, starY: 0.3, starSize: 1, flow: 1, twinkle: 1, bend: 1, count: 2, height: 1, echo: 0, sweep: 0, seed: 3, ...k } },
      distort: { warp: 0, liquid: 0 },
      effects: { grain: o.grain ?? 0.3, grainSize: o.grainSize ?? 1.2, grainMono: true, glow: o.glow ?? 0.25, glowThreshold: 0.72, soft: 0, chroma: 0, vignette: o.vignette ?? 0, ...(o.effects || {}) },
      anim: { evolve: 0, drift: 0, duration: o.duration ?? 16 },
      ...(o.state || {}),
    },
    controls: [
      ...AF_STOPS.map((label, i) => C.stop(i, label)),
      C.seg('style.afterlight.layout', 'Scene', AF_LAYOUTS),
      C.num('style.afterlight.size', 'Size', 0.3, 3),
      C.num('style.afterlight.spread', 'Spread', 0.3, 2.5, 0.01, { hint: 'How far the light falls off from its edge' }),
      C.num('style.afterlight.softness', 'Edge', 0, 2, 0.01, { hint: 'A crisp line of light, or a soft one' }),
      C.num('style.afterlight.bend', 'Bend', 0, 2, 0.01, { when: (s) => !afIs('planet')(s), hint: 'How far the light curves, opens or winds' }),
      C.int('style.afterlight.count', 'Count', 1, 5, { when: afIs('swirl', 'ridges', 'veil'), hint: 'Arms, ridges or threads' }),
      C.num('style.afterlight.height', 'Height', 0, 2, 0.01, { when: afIs('ridges', 'clouds', 'veil') }),
      C.num('style.afterlight.echo', 'Second light', 0, 1, 0.01, { when: afIs('planet', 'eclipse', 'ridges'), hint: 'A glow round the planet, a second sheet of light round the eclipse, or a fold inside the first ridge' }),
      C.num('style.afterlight.sweep', 'One side', 0, 1, 0.01, { when: afIs('planet'), hint: 'Lights the planet from one side only; Lean turns that side' }),
      C.head('Light'),
      C.num('style.afterlight.light', 'Light', 0, 1.5),
      C.num('style.afterlight.core', 'Core', 0, 1.5, 0.01, { hint: 'The white-hot line' }),
      C.num('style.afterlight.warm', 'Warm', 0, 1.5),
      C.num('style.afterlight.ember', 'Ember', 0, 1.5),
      C.num('style.afterlight.accent', 'Accent', 0, 1.5),
      C.num('style.afterlight.haze', 'Haze', 0, 1.5, 0.01, { hint: 'The second color, lying in the dark' }),
      ctl.grain,
      C.head('Place'),
      C.num('style.afterlight.cx', 'Move across', -1, 2),
      C.num('style.afterlight.cy', 'Move down', -0.5, 1.5),
      C.num('style.afterlight.tilt', 'Lean', -180, 180, 1, { unit: '°' }),
      C.num('style.afterlight.squash', 'Roundness', 0.2, 2, 0.01, { when: afIs('eclipse', 'ridges') }),
      C.head('Stars'),
      C.num('style.afterlight.stars', 'Stars', 0, 1.3),
      C.num('style.afterlight.dust', 'Dust', 0, 1.5, 0.01, { hint: 'Fine points that catch the light' }),
      C.num('style.afterlight.star', 'Bright star', 0, 1.5),
      C.num('style.afterlight.starSize', 'Star size', 0.2, 5, 0.01, { when: afStar }),
      C.num('style.afterlight.starX', 'Star across', 0, 1, 0.005, { when: afStar }),
      C.num('style.afterlight.starY', 'Star down', 0, 1, 0.005, { when: afStar }),
      C.int('style.afterlight.seed', 'Seed', 0, 60, { hint: 'Other stars, ridges and clouds of the same kind' }),
      C.head('Motion', onMotion),
      C.num('style.afterlight.flow', 'Breathe', 0, 3, 0.01, { when: onMotion, hint: 'How far the light moves over the loop' }),
      C.int('style.afterlight.twinkle', 'Twinkle', 0, 6, { when: onMotion, hint: 'How many times the stars twinkle per loop' }),
      ctl.speed,
    ],
  };
}

// Afterbloom: real flowers through a lens (the Afterbloom style, mode `garden`, gardenView in
// js/renderer.js). The petals are real (petal maps in /pictures), everything else is made: a preset is
// its eight colors, by part (see AB_STOPS), a scene, and how the lens and the light treat it.
const AB_SCENES = [['memory', 'Faded photo'], ['glass', 'Glass petals'], ['hillside', 'Hillside'], ['dusk', 'Dusk'], ['prism', 'Prism'], ['orchid', 'Spray'], ['buds', 'Dark room'], ['crystal', 'Crystal'], ['rain', 'Wet window']].map(([value, label]) => ({ value, label }));
const AB_FLOWERS = [['own', 'Its own'], ['daisy', 'Daisy'], ['anemone', 'Windflower'], ['crocus', 'Crocus'], ['mum', 'Chrysanthemum'], ['orchid', 'Orchid'], ['lisianthus', 'Lisianthus']].map(([value, label]) => ({ value, label }));
const AB_STOPS = ['Shadow', 'Sky', 'Middle', 'Petals', 'Second petals', 'Light', 'Heart', 'Leaves'];
function afterbloomPreset(id, name, colors, k = {}, o = {}) {
  return {
    id, name, tags: ['new', 'afterbloom', ...(o.tags || [])], added: '2027-01-02', ...(o.pro ? { pro: true } : {}),
    state: {
      gradient: { space: 'oklab', stops: stops(colors.map((c, i) => [i / (colors.length - 1), c])) },
      shape: { mode: 'garden', zoom: 1, wrap: 'clamp', repeat: 1, offset: 0 },
      style: { garden: { layout: 'memory', flower: 'own', size: 1, focus: 1, bloom: 1, camera: 1, cx: 0.5, cy: 0.5, through: 1, shade: 1, turn: 0, fringe: 1, sway: 1, drops: 1, dust: 0, seed: 3, ...k } },
      distort: { warp: 0, liquid: 0, motionBlur: o.swirl ?? 0, motionMode: o.motion || 'spin', motionX: 0.5, motionY: 0.5, motionAngle: o.angle ?? 60 },
      effects: { grain: o.grain ?? 0.12, grainSize: 1.1, grainMono: true, glow: o.glow ?? 0.45, glowThreshold: o.from ?? 0.6, glowRadius: 0.7, soft: 0, chroma: 0, vignette: o.vignette ?? 0 },
      anim: { evolve: 0, drift: 0, duration: o.duration ?? 14 },
    },
    controls: [
      ...AB_STOPS.map((label, i) => C.stop(i, label)),
      C.seg('style.garden.flower', 'Flower', AB_FLOWERS, { hint: 'Puts other real flowers in the same place and light' }),
      C.seg('style.garden.layout', 'Scene', AB_SCENES),
      C.head('Lens'),
      C.num('style.garden.bloom', 'Bloom', 0, 3, 0.01, { hint: 'How far the light of the petals spills over everything round them' }),
      C.num('style.garden.focus', 'Out of focus', 0, 4, 0.01, { hint: 'Zero is sharp from front to back' }),
      C.num('style.garden.camera', 'Ghosts', 0, 4, 0.01, { hint: 'How far the doubled flowers are smeared' }),
      C.num('style.garden.fringe', 'Color fringe', 0, 5, 0.01, { hint: 'Edges that split into warm and blue, as in old lenses and prisms' }),
      C.num('distort.motionBlur', 'Camera movement', 0, 1, 0.005, { hint: 'Smears the whole picture, as if the camera moved' }),
      C.seg('distort.motionMode', 'Movement', MOTION_KINDS, { when: (s) => s.distort.motionBlur > 0 }),
      C.num('effects.glow', 'Glow', 0, 1),
      ctl.grain,
      C.head('Light'),
      C.num('style.garden.through', 'Light through petals', 0, 3, 0.01, { hint: 'Light from behind, burning on the edges that face it' }),
      C.num('style.garden.turn', 'Where it comes from', -180, 180, 1, { unit: '°' }),
      C.num('style.garden.shade', 'Patches of light', 0, 2, 0.01, { hint: 'Light that falls through leaves, in patches' }),
      C.head('Place'),
      C.num('style.garden.size', 'Size', 0.4, 3),
      C.num('style.garden.cx', 'Move across', -0.5, 1.5),
      C.num('style.garden.cy', 'Move down', -0.5, 1.5),
      C.int('style.garden.seed', 'Arrangement', 0, 60, { hint: 'Other places and turns for the small flowers' }),
      C.num('style.garden.drops', 'Drops', 0, 1.5, 0.01, { when: (s) => s.style.garden.layout === 'rain' }),
      C.num('style.garden.dust', 'Dust', 0, 1.5, 0.01, { hint: 'Fine white points, as on old film' }),
      C.head('Motion', onMotion),
      C.num('style.garden.sway', 'Sway', 0, 4, 0.01, { when: onMotion, hint: 'How far the flowers lean and breathe over the loop' }),
      ctl.speed,
    ],
  };
}

// Storm: thunderclouds, lightning and rain (the Storm style, stormView in js/renderer.js). A preset
// is its colors (from the darkest cloud to the lightning; the fifth is the light on the horizon)
// and its settings.
const STORM_LAYOUTS = [['clouds', 'Clouds'], ['horizon', 'Horizon']].map(([value, label]) => ({ value, label }));
const STORM_BOLTS = [['strike', 'Strike'], ['crawl', 'Crawl']].map(([value, label]) => ({ value, label }));
const STORM_STOPS = ['Night', 'Deep cloud', 'Cloud', 'Lit cloud', 'Glow', 'Lightning'];
const stK = (s) => s.style.storm;
const stClouds = (s) => stK(s).layout !== 'horizon';
const stBolt = (s) => stK(s).bolt > 0;
const stStrike = (s) => stBolt(s) && stK(s).boltKind !== 'crawl';
const stMoon = (s) => stK(s).moon > 0 || (stClouds(s) && stK(s).swirl !== 0);
const stLit = (s) => stK(s).flash > 0 || stBolt(s);
function stormPreset(id, name, colors, k = {}, o = {}) {
  return {
    id, name, tags: ['new', 'storm', 'dark', ...(o.tags || [])], added: '2026-11-19', ...(o.pro ? { pro: true } : {}),
    state: {
      gradient: { space: 'oklab', stops: stops(colors.map((c, i) => [i / (colors.length - 1), c])) },
      shape: { mode: 'storm', zoom: 1 },
      style: { storm: { layout: 'clouds', size: 1, turbulence: 1, boil: 1, wind: 20, drift: 0.5, cover: 0.6, contrast: 1, seed: 3, horizon: 0.72, glow: 0.8, mist: 0, strikes: 3, flash: 1, flashSize: 0.3, hold: 0, bolt: 0, boltX: 0.5, forks: 3, jag: 1, boltWidth: 1, wander: 0.3, timing: 0.985, rain: 0, rainSpeed: 1, rainLength: 1, slant: 12, tone: 0, boltKind: 'strike', live: 1, writhe: 0.3, moon: 0, moonX: 0.5, moonY: 0.3, moonSize: 0.06, swirl: 0, shafts: 0, funnel: 0, funnelX: 0.5, ...k } },
      distort: { warp: 0, liquid: 0 },
      effects: { grain: o.grain ?? 0.16, grainSize: 1.1, grainMono: true, glow: o.glow ?? 0.3, glowThreshold: 0.7, soft: 0, chroma: 0, vignette: o.vignette ?? 0.35 },
      anim: { evolve: 0, drift: 0, duration: 16 },
      ...(o.state || {}),
    },
    controls: [
      ...STORM_STOPS.map((label, i) => C.stop(i, label)),
      C.seg('style.storm.layout', 'Scene', STORM_LAYOUTS),
      C.num('style.storm.size', 'Cloud size', 0.3, 3),
      C.num('style.storm.cover', 'Cover', 0, 1, 0.01, { hint: 'How dark and thick the clouds are' }),
      C.num('style.storm.contrast', 'Contrast', 0.2, 2),
      C.num('style.storm.turbulence', 'Turbulence', 0, 3, 0.01, { hint: 'How torn the clouds are' }),
      C.num('style.storm.swirl', 'Swirl', -3, 3, 0.01, { when: stClouds, hint: 'The clouds wind round the moon\'s place and open there in an eye' }),
      C.num('style.storm.horizon', 'Horizon', 0.3, 0.95, 0.005, { when: (s) => !stClouds(s) }),
      C.num('style.storm.glow', 'Horizon light', 0, 1.5, 0.01, { when: (s) => !stClouds(s), hint: 'The band of pale light between the cloud deck and the ground' }),
      C.num('style.storm.mist', 'Mist', 0, 1.5, 0.01, { when: (s) => !stClouds(s) }),
      C.num('style.storm.shafts', 'Rain shafts', 0, 1.5, 0.01, { when: (s) => !stClouds(s), hint: 'Dark curtains of rain hanging from the deck across the light' }),
      C.num('style.storm.funnel', 'Twister', 0, 1, 0.01, { when: (s) => !stClouds(s), hint: 'A funnel that hangs from the deck down to the ground' }),
      C.num('style.storm.funnelX', 'Twister across', 0, 1, 0.01, { when: (s) => !stClouds(s) && stK(s).funnel > 0 }),
      C.head('Moon'),
      C.num('style.storm.moon', 'Moon', 0, 1.5, 0.01, { hint: 'A moon (or a low sun) behind the clouds' }),
      C.num('style.storm.moonX', 'Moon across', 0, 1, 0.01, { when: stMoon, hint: 'Move the moon left or right' }),
      C.num('style.storm.moonY', 'Moon down', 0, 1, 0.01, { when: stMoon, hint: 'Move the moon up or down' }),
      C.num('style.storm.moonSize', 'Moon size', 0.01, 0.3, 0.005, { when: stMoon }),
      C.head('Lightning'),
      C.num('style.storm.flash', 'Flash', 0, 2, 0.01, { hint: 'How brightly the lightning lights the clouds from inside' }),
      C.num('style.storm.flashSize', 'Flash size', 0.05, 1, 0.01, { when: (s) => stK(s).flash > 0 }),
      C.num('style.storm.bolt', 'Bolt', 0, 1.5, 0.01, { hint: 'A lightning bolt you can see, not only its light in the clouds' }),
      { ...C.seg('style.storm.boltKind', 'Bolt kind', STORM_BOLTS), when: stBolt },
      C.num('style.storm.boltX', 'Bolt across', 0, 1, 0.01, { when: stStrike, hint: 'Where the bolt comes down' }),
      C.num('style.storm.wander', 'Wander', 0, 1, 0.01, { when: stStrike, hint: 'How far from that place each new strike may fall' }),
      C.int('style.storm.forks', 'Forks', 0, 6, { when: stBolt }),
      C.num('style.storm.jag', 'Jagged', 0, 2, 0.01, { when: stBolt }),
      C.num('style.storm.boltWidth', 'Bolt width', 0.3, 3, 0.01, { when: stBolt }),
      C.num('style.storm.live', 'Life', 0, 1, 0.01, { when: stBolt, hint: 'The bolt grows from the cloud, flickers, and its forks come and go' }),
      C.num('style.storm.writhe', 'Squirm', 0, 2, 0.01, { when: stBolt, hint: 'How far the bolt\'s path squirms while it is lit' }),
      C.int('style.storm.strikes', 'Strikes', 0, 8, { when: stLit, hint: 'How many times the lightning strikes per loop (0: it stays lit all the time)' }),
      C.num('style.storm.hold', 'Stays lit', 0, 1, 0.01, { when: stLit, hint: 'How brightly the lightning stays on after it strikes' }),
      C.num('style.storm.timing', 'First strike', 0, 1, 0.005, { when: (s) => stLit(s) && stK(s).strikes > 0, hint: 'When in the loop the first strike falls' }),
      C.head('Rain'),
      C.num('style.storm.rain', 'Rain', 0, 2),
      C.num('style.storm.slant', 'Rain slant', -45, 45, 1, { unit: '°', when: (s) => stK(s).rain > 0 || stK(s).shafts > 0 }),
      C.num('style.storm.rainLength', 'Rain streaks', 0.3, 3, 0.01, { when: (s) => stK(s).rain > 0 }),
      C.int('style.storm.seed', 'Seed', 0, 60), ctl.grain, C.num('effects.glow', 'Bloom', 0, 1),
      C.head('Motion', onMotion),
      C.num('style.storm.boil', 'Breathe', 0, 3, 0.01, { when: onMotion, hint: 'How far the clouds turn over as they move' }),
      C.num('style.storm.drift', 'Travel', 0, 2, 0.01, { when: onMotion, hint: 'How far the clouds travel over the loop (in a swirl, how far they turn)' }),
      C.int('style.storm.rainSpeed', 'Rain speed', 1, 4, { when: (s) => onMotion(s) && stK(s).rain > 0 }),
      ctl.speed,
    ],
  };
}

// Flower blur: real-looking photographs of flowers shot with intentional camera movement (made for
// Hueloop to match the user's references: blurred cosmos and dahlias), each the preset's own picture
// (pictures/flower-*.webp, js/layers.js), brought to life by Hueloop: a gentle breathing zoom and
// motion blur (a spin, a sweep or a zoom) that swells and eases over the loop, like the camera
// moving. The flowers and the background can take any color: each picture's own colors are measured
// (image.recolorFrom) and the renderer turns them into the ones picked (state.recolor), keeping the
// photo's light and petals, so palettes, variations and colors from one color recolor it too.
const MOTION_KINDS = [['line', 'Sweep'], ['spin', 'Spin'], ['zoom', 'Zoom']].map(([value, label]) => ({ value, label }));
// The colors to recolor in each picture: its flowers, and its background (or a meadow, or more
// flowers), where it has one that can change on its own.
const PICTURE_COLORS = {
  'flower-cosmos': ['#d78099', '#bcb2af'],
  'flower-peach': ['#de7e54', ''],
  'flower-red': ['#88322e', '#d0b8ae'],
  'flower-lilac': ['#9f72ad', ''],
  'flower-daisy': ['#d7d9cd', '#8c9f53'],
  'flower-magenta': ['#811839', '#160604'],
  'flower-golden': ['#cb5a00', '#c99414'],
  'flower-blush': ['#b87472', ''],
};
function bloomPhoto(id, name, pic, colors, o = {}) {
  const motion = o.motion ?? 0.18;
  const [flower, ground] = PICTURE_COLORS[pic];
  return {
    id, name, tags: ['new', 'blooms', 'gradient', ...(o.tags || [])], added: '2026-11-08',
    state: {
      gradient: { space: 'oklab', stops: stops(colors.map((c, i) => [i / (colors.length - 1), c])) },
      shape: { mode: 'mesh', meshSoftness: 1.4 },
      image: { on: true, asset: `img-pic-${pic}`, name, fit: 'cover', x: 0.5, y: 0.5, scale: 1.1, rotation: 0, opacity: 1, blend: 'normal', place: 'behind', distort: true, recolorFrom: [flower, ground] },
      recolor: { flower, ground },
      distort: { warp: 0, liquid: 0, blur: o.blur ?? 0.04, motionBlur: motion, motionAngle: o.angle ?? 30, motionMode: o.kind || 'spin', motionX: o.mx ?? 0.5, motionY: o.my ?? 0.5 },
      effects: { grain: o.grain ?? 0.05, grainSize: 1, glow: o.glow ?? 0.3, glowThreshold: o.threshold ?? 0.45, glowRadius: 0.8, vignette: o.vignette ?? 0.04 },
      anim: { evolve: 0, drift: 0, duration: o.duration ?? 12 },
      tracks: [
        wave('image.scale', 1.08, 1.14, { label: 'Breathing zoom', min: 0.5, max: 3 }),
        wave('image.rotation', -1.5, 1.5, { label: 'Sway', min: -45, max: 45 }),
        wave('distort.motionBlur', motion * 0.6, motion * 1.4, { label: 'Camera movement', min: 0, max: 1 }),
      ],
    },
    controls: [
      C.color('recolor.flower', o.flowerLabel || 'Flowers'),
      ...(ground ? [C.color('recolor.ground', o.groundLabel || 'Background')] : []),
      C.num('distort.motionBlur', 'Camera movement', 0, 1, 0.005, { hint: 'How much the picture smears, as if the camera moved' }),
      C.seg('distort.motionMode', 'Movement', MOTION_KINDS),
      C.num('distort.motionAngle', 'Movement angle', 0, 360, 1, { when: (s) => s.distort.motionMode === 'line' }),
      C.num('distort.blur', 'Soft focus', 0, 1, 0.005),
      C.num('image.scale', 'Zoom', 1, 2.5), C.num('image.x', 'Move across', 0, 1), C.num('image.y', 'Move up', 0, 1),
      C.num('adjust.brightness', 'Brightness', -0.5, 0.5, 0.005), C.num('adjust.saturation', 'Saturation', 0, 2), C.num('adjust.temperature', 'Warmth', -1, 1),
      C.num('effects.glow', 'Glow', 0, 1), C.num('effects.glowThreshold', 'Glow from', 0, 1, 0.01, { hint: 'Lower lets more of the picture glow' }),
      ctl.grain, ctl.vignette,
      ctl.speed,
    ],
  };
}

function flutedPreset(id, name, points, groups, g = {}, o = {}) {
  return {
    id, name, tags: ['new', 'fluted', 'glass', ...(o.tags || [])], added: o.added || '2026-10-13',
    state: {
      gradient: { space: 'oklab', stops: stops(points.map(([c, x, y], i) => [o.at ? o.at[i] : i / (points.length - 1), c, x, y])) },
      shape: o.shape || { mode: 'mesh', meshSoftness: o.soft ?? 1.5, zoom: 1, wrap: 'clamp', repeat: 1, cx: 0.5, cy: 0.5 },
      distort: { warp: 0, liquid: 0, ...(o.distort || {}) },
      glass: { style: 'reeded', count: 30, strength: 4, curve: 0.1, light: 2, shadow: 1, angle: 0, wave: 0, irregular: 0.2, sway: 0.02, swayCycles: 1, ...g },
      effects: { grain: o.grain ?? 0.03, ...(o.grainSize ? { grainSize: o.grainSize } : {}), glow: o.glow ?? 0.25, glowThreshold: 0.5, vignette: o.vignette ?? 0.05 },
      anim: { evolve: 0, drift: 0, duration: 12 },
    },
    controls: [
      ...groups.map(([label, idx]) => C.stops(idx, label)),
      C.int('glass.count', 'Ribs', 4, 90), C.num('glass.strength', 'Stretch', 0, 8), C.num('glass.light', 'Rib light', 0, 3),
      C.num('glass.shadow', 'Rib shadow', 0, 1), C.num('glass.curve', 'Rib roundness', 0, 1.5), C.num('glass.wave', 'Slide', 0, 1.5),
      ...(o.extra || []),
      ctl.glow, ctl.grain,
      ...reedMotion.filter((c) => c.path !== 'elements.0.floatY'),
    ],
  };
}

function reliefPreset(id, name, colors, seed, r = {}, o = {}) {
  return {
    id, name, tags: ['new', 'relief', 'gradient'], added: '2026-10-10',
    state: {
      gradient: { space: 'oklab', stops: stops(colors.map((c, i) => [i / (colors.length - 1), c])) },
      shape: { mode: 'relief', zoom: 1, wrap: 'clamp', repeat: 1, cx: o.cx ?? 0.5, cy: o.cy ?? 0.5 },
      style: { relief: { layout: 'channels', form: 'raised', scale: 0.6, angle: 0, width: 0.6, depth: 0.5, round: 1, light: 90, height: 0.15, gloss: 0.75, warm: 0.5, falloff: 0.4, sweep: 0, glow: 0, swing: 0.35, flow: 0, speed: 1, ...r } },
      distort: { warp: 0, liquid: 0, seed, blur: o.blur ?? 0 },
      effects: { grain: o.grain ?? 0.025, grainBlend: 'softLight', glow: o.glow ?? 0.15, glowThreshold: 0.6, vignette: o.vignette ?? 0.18 },
      anim: { evolve: 0, drift: 0, duration: o.duration ?? 14 },
    },
    controls: [
      C.stop(0, 'Surface'), C.stop(1, 'Body'), C.stop(2, 'Warm light'), C.stop(3, 'Cool light'), C.stop(4, 'Highlight'),
      C.seg('style.relief.layout', 'Shape', RELIEF_SHAPES), C.seg('style.relief.slab', 'Slabs', RELIEF_SLABS),
      C.num('style.relief.scale', 'Size', 0, 1), C.num('style.relief.width', 'Width', 0, 1), C.num('style.relief.depth', 'Depth', 0, 1),
      C.num('style.relief.round', 'Roundness', 0, 1), C.num('style.relief.angle', 'Angle', -180, 180, 1, { unit: '°' }),
      C.num('style.relief.light', 'Light from', -180, 180, 1, { unit: '°' }), C.num('style.relief.height', 'Light height', 0, 1),
      C.num('style.relief.gloss', 'Gloss', 0, 1), C.num('style.relief.warm', 'Warm light', 0, 1), C.num('style.relief.falloff', 'Falloff', 0, 1),
      C.num('style.relief.glow', 'Edge glow', 0, 1), ctl.glow, ctl.grain, C.int('distort.seed', 'Seed', 0, 999),
      C.num('style.relief.swing', 'Light swing', 0, 1, 0.01, { when: onMotion }), C.num('style.relief.flow', 'Flow', 0, 1, 0.01, { when: onMotion }),
      C.num('style.relief.sweep', 'Sweep', 0, 1, 0.01, { when: onMotion }), C.int('style.relief.speed', 'Motion', 0, 4, { when: onMotion, hint: 'How many times the light swings and the shapes move per loop' }), ctl.speed,
    ],
  };
}
// ---- Garden Haze, from the user's motion-blurred flower references: petals and leaves swept past the
// lens, like a photo taken while moving. Mesh points [x, y, color, role] are smeared into long streaks
// (warp stretched along one direction, then a motion blur along the same direction), softly blurred,
// under fine film grain. o.broad gives wide, smooth bands instead of fine streaks.
function gardenHaze(id, name, pts, seed, o = {}) {
  const broad = !!o.broad;
  const angle = o.angle ?? 120;
  return {
    id, name, tags: ['new', 'garden-haze', 'gradient'],
    state: {
      gradient: meshStops(pts),
      shape: { mode: 'mesh', meshSoftness: o.soft ?? 1.35, zoom: 1 },
      distort: filmDistort({ warp: o.warp ?? (broad ? 0.5 : 0.9), warpScale: o.scale ?? (broad ? 0.35 : 1.5), warpDetail: 2, liquid: o.liquid ?? (broad ? 0.25 : 0.4), warpStretch: o.stretch ?? (broad ? 1.6 : 2), warpStretchAngle: angle, blur: o.blur ?? (broad ? 0.34 : 0.3), motionBlur: o.motion ?? (broad ? 0.95 : 0.85), motionAngle: angle, seed }),
      effects: filmEffects({ grain: o.grain ?? 0.24 }),
      anim: filmAnim({ drift: 0.04, meshMotion: 0.2 }),
    },
    controls: [
      ...roleColors(pts),
      C.num('distort.motionBlur', 'Motion blur', 0, 1, 0.005, { hint: 'How far the colors are swept along the direction' }),
      { kind: 'slider', paths: ['distort.motionAngle', 'distort.warpStretchAngle'], label: 'Direction', min: 0, max: 180, step: 1, unit: '°' },
      C.num('distort.warpStretch', 'Streaks', 0, 3), C.num('distort.warpScale', 'Streak size', 0.2, 3, 0.01, { hint: 'Wide bands at the left, fine petal-like streaks at the right' }),
      ctl.warp, ctl.blur, ctl.grain, C.int('distort.seed', 'Seed', 0, 999), ...filmMotion,
    ],
  };
}
// ---- Ambience: muted blur backgrounds, from the user's references. Soft spots of color on a dark
// ground (Retro mode: the first color is the ground) are swept along a rising diagonal by the motion
// blur and blurred well past the slider range, under fine film grain. A layout is a list of [x, y,
// tone]; a palette gives each tone its color, and tones with the same label share one Customize color.
// AMB_BANDS lays the spots out in diagonal bands with dark corners, AMB_GLOW as one soft glow that
// runs from a pale heart to a hot corner.
const AMB_BANDS = [[0.27, 0.2, 'warm'], [0.38, 0.03, 'blush'], [0.42, 0.26, 'pale'], [0.6, 0.1, 'mid'], [0.95, 0.06, 'light'], [0.82, 0.26, 'accent'], [0.62, 0.38, 'main'], [0.04, 0.58, 'main'], [0.3, 0.58, 'pale'], [0.86, 0.52, 'shade'], [0.12, 0.9, 'cream'], [0.38, 0.86, 'main'], [0.6, 0.72, 'sand'], [0.78, 0.8, 'dusk'], [0.98, 0.66, 'deep']];
const AMB_GLOW = [[0.2, 0.2, 'night'], [0.3, 0.45, 'halo'], [0.42, 0.6, 'core'], [0.55, 0.45, 'core2'], [0.5, 0.75, 'warm'], [0.65, 0.3, 'glow'], [0.78, 0.2, 'flare'], [0.95, 0.1, 'hot'], [0.98, 0.4, 'hot2'], [0.8, 0.6, 'ember'], [0.95, 0.8, 'shade'], [0.5, 0.95, 'low']];
const AMB_LABELS = {
  ground: 'Shadow', dusk: 'Shadow', night: 'Shadow', low: 'Shadow', shade: 'Shade', warm: 'Warm', blush: 'Warm', sand: 'Warm', ember: 'Warm',
  pale: 'Light', cream: 'Light', light: 'Light', core: 'Light', core2: 'Light', main: 'Main', mid: 'Main', accent: 'Accent', deep: 'Accent',
  halo: 'Halo', glow: 'Glow', flare: 'Glow', hot: 'Flare', hot2: 'Flare',
};
const AMB = {
  // Bands: ground, dusk, warm, blush, sand, pale, cream, light, main, mid, accent, deep, shade.
  TIDE: ['#121311', '#2f322a', '#5e5444', '#9d8780', '#a49c8a', '#b6b7aa', '#cdc4b6', '#a6cdd3', '#5e9393', '#86a09a', '#4f93a6', '#1f4c63', '#465a52'],
  SAGE: ['#141611', '#2c3226', '#6b6a4a', '#9a9a7a', '#b3aa8c', '#c3c6b2', '#d8d2bf', '#c9d6b8', '#7b8f6c', '#9aa88a', '#5c7550', '#2b3d26', '#4b5a40'],
  MOCHA: ['#140f0c', '#2e231c', '#6b4c36', '#a77d64', '#b9987a', '#cdb8a2', '#e0cdb6', '#e8d6c0', '#8a6a52', '#a3866c', '#6d4530', '#3a2418', '#4e3a2c'],
  MIDNIGHT: ['#0b0e15', '#1a2030', '#3c4660', '#6d7894', '#8590a8', '#a8b4c8', '#c3cbd8', '#b8d2e8', '#4a6488', '#6e84a4', '#3f6fa8', '#1b3460', '#2c3a54'],
  PEARL: ['#4d4f4f', '#6f7272', '#a59a90', '#d0bfb8', '#cfc6b8', '#e3e1da', '#efe9df', '#dfe9ec', '#a9b7b8', '#c2cbc8', '#9fb7c4', '#6f8590', '#8c9694'],
  LAGOON: ['#0e1514', '#20302d', '#5a6a5a', '#8fb0a5', '#c6c0a8', '#c9d8d2', '#e0e0d0', '#b6e4e6', '#3f9a98', '#78b5ae', '#2c8ca8', '#124a5a', '#2f5b56'],
  // Glows: ground, night, low, shade, halo, core, core2, warm, ember, glow, flare, hot, hot2.
  QUIET: ['#1c1f26', '#262b34', '#2b2a2c', '#3a2724', '#7b8796', '#e4ddd2', '#e6d7c8', '#c8ad95', '#a8705a', '#e3b296', '#de7b5c', '#c9482f', '#c4573c'],
  GOLDEN: ['#1a1c22', '#252a33', '#2a2826', '#3a2c1c', '#7f8592', '#ece2cf', '#efdcbc', '#cfae84', '#a77a45', '#e9c27e', '#e0a043', '#c97a1e', '#c58a35'],
  ROSE: ['#1d1a1e', '#2a2530', '#2b2629', '#3a2630', '#857a8c', '#eadad6', '#ecd0cc', '#c9a3a0', '#a5707a', '#e2b0b4', '#d48492', '#b5566e', '#b86478'],
  LILAC: ['#16141f', '#221f30', '#262230', '#2f2440', '#6f6c96', '#e6e0ec', '#e2d6ea', '#b8a6c8', '#8f74a8', '#c9b2e0', '#a98ad0', '#7d5cb8', '#8a6cc0'],
  EMBER: ['#110f0f', '#1c1818', '#221a17', '#2e1712', '#6a5c56', '#f0dcc0', '#f2cfa6', '#d29a6a', '#a5502c', '#ef9a5a', '#e86a2c', '#c9361a', '#b83a1e'],
  BLUE_HOUR: ['#0f141d', '#1b2433', '#1d2430', '#232c3c', '#5a7090', '#dfe6ee', '#d2dfec', '#a8b4c4', '#6f8aa8', '#a9c4e0', '#7fa6d4', '#4f7cc0', '#5c86c4'],
  // Black and grey, for the Black group.
  ONYX: ['#070708', '#161617', '#2c2c2d', '#4a4a4b', '#5c5c5c', '#8a8a8a', '#a6a6a6', '#c2c2c2', '#3a3a3b', '#525253', '#6a6a6b', '#1e1e20', '#242425'],
  GRAPHITE: ['#0b0b0c', '#141416', '#151516', '#1c1c1d', '#4a4b4e', '#c8c8c6', '#b8b8b6', '#8a8a88', '#5a5a5a', '#9c9c9c', '#7a7a7a', '#5e5e5f', '#505051'],
};
const AMB_BAND_TONES = ['ground', 'dusk', 'warm', 'blush', 'sand', 'pale', 'cream', 'light', 'main', 'mid', 'accent', 'deep', 'shade'];
const AMB_GLOW_TONES = ['ground', 'night', 'low', 'shade', 'halo', 'core', 'core2', 'warm', 'ember', 'glow', 'flare', 'hot', 'hot2'];
/** o.glow uses the glow layout; o.flip mirrors it left to right (the sweep then falls to the right);
 * o.group files it in another group (Black). */
function ambience(id, name, palette, seed, o = {}) {
  const glow = !!o.glow;
  const tones = Object.fromEntries((glow ? AMB_GLOW_TONES : AMB_BAND_TONES).map((t, i) => [t, palette[i]]));
  const layout = glow ? AMB_GLOW : AMB_BANDS;
  const pts = [[0.5, 0.5, tones.ground, AMB_LABELS.ground], ...layout.map(([x, y, t]) => [o.flip ? 1 - x : x, y, tones[t], AMB_LABELS[t]])];
  const angle = o.angle ?? (o.flip ? 40 : 140);
  return {
    id, name, tags: ['new', o.group || 'ambience', 'gradient'],
    state: {
      gradient: meshStops(pts),
      shape: { mode: 'retro', zoom: 1 },
      style: { retro: { size: o.size ?? (glow ? 0.26 : 0.18), softness: 0.6 } },
      distort: filmDistort({ warp: o.warp ?? (glow ? 0.15 : 0.2), warpScale: 0.3, liquid: 0.15, warpStretch: 1.2, warpStretchAngle: angle, blur: o.blur ?? (glow ? 2 : 1.2), motionBlur: o.motion ?? (glow ? 2 : 2.5), motionAngle: angle, seed }),
      effects: filmEffects({ grain: o.grain ?? 0.14, vignette: o.vignette ?? 0.25 }),
      anim: filmAnim({ drift: 0.04, duration: 14, meshMotion: 0.15 }),
    },
    controls: [
      ...roleColors(pts),
      C.num('distort.motionBlur', 'Motion blur', 0, 4, 0.01, { hint: 'How far the colors are swept along the direction' }),
      { kind: 'slider', paths: ['distort.motionAngle', 'distort.warpStretchAngle'], label: 'Direction', min: 0, max: 180, step: 1, unit: '°' },
      C.num('distort.blur', 'Softness', 0, 3, 0.01, { hint: 'How far the colors melt into each other' }),
      C.num('style.retro.size', 'Spot size', 0, 1), ctl.warp, ctl.grain, C.num('effects.vignette', 'Dark corners', 0, 1),
      C.num('anim.meshMotion', 'Wander', 0, 1, 0.01, { when: onMotion, hint: 'How far the color spots wander over a loop' }), ctl.speed,
    ],
  };
}
// Ambience after a second set of references (a burnt orange glow between pale light and a dark
// corner, a peach lantern on grey): soft spots of color as a mesh under film grain. No blur (the
// mesh is soft already), so they draw quickly. pts: [x, y, color, role].
function ambGlow(id, name, pts, o = {}) {
  return {
    id, name, tags: ['new', 'ambience', 'gradient'], added: '2026-11-12',
    state: {
      gradient: meshStops(pts),
      shape: { mode: 'mesh', meshSoftness: o.soft ?? 1.5, zoom: 1 },
      distort: filmDistort({ warp: o.warp ?? 0, warpScale: 0.35, warpDetail: 1, liquid: 0, flow: 0, seed: o.seed ?? 5 }),
      effects: filmEffects({ grain: o.grain ?? 0.2, grainSize: 1.3, vignette: o.vignette ?? 0 }),
      anim: filmAnim({ drift: 0.04, duration: 14, meshMotion: 0.25 }),
    },
    controls: [
      ...roleColors(pts),
      C.num('shape.meshSoftness', 'Softness', 0.5, 3, 0.01, { hint: 'How far the colors melt into each other' }), ctl.warp, ctl.grain, C.num('effects.vignette', 'Dark corners', 0, 1),
      C.num('anim.meshMotion', 'Wander', 0, 1, 0.01, { when: onMotion, hint: 'How far the color spots wander over a loop' }), ctl.speed,
    ],
  };
}
// ---- Black: black and grey backgrounds, from the user's reference tiles: smoke drifting on black,
// soft vertical light, a grey sky melting into black through a cloudy edge, ragged curtains of smoke.
// Plain gradients (noise clouds, or linear bands) shaped by the warp and blurred; a vertical motion
// blur draws light and smoke down in curtains. Only a whisper of grain. list: [pos, color, role].
function blackPreset(id, name, list, seed, shape, d = {}, o = {}) {
  const roles = [];
  list.forEach(([, , role], i) => {
    const r = roles.find((x) => x[0] === role);
    if (r) r[1].push(i);
    else roles.push([role, [i]]);
  });
  const clouds = shape.mode === 'noise';
  return {
    id, name, tags: ['new', 'black', 'gradient'],
    state: {
      gradient: { space: 'oklab', stops: stops(list.map(([pos, color]) => [pos, color])) },
      shape: { zoom: 1, ...(clouds ? { noiseDetail: 3, wrap: 'clamp' } : {}), ...shape },
      distort: filmDistort({ warpScale: 0.5, motionBlur: 0, motionAngle: 90, seed, ...d }),
      effects: filmEffects({ grain: o.grain ?? 0.06, vignette: o.vignette ?? 0.2 }),
      anim: filmAnim({ evolve: 1, drift: 0.03, duration: 16 }),
    },
    controls: [
      ...roles.map(([label, idx]) => (idx.length > 1 ? C.stops(idx, label) : C.stop(idx[0], label))),
      ...(clouds ? [C.num('shape.noiseScale', 'Cloud size', 0.1, 2)] : []),
      C.num('distort.warp', 'Smoke', 0, 1.5, 0.01, { hint: 'How far the edges drift and curl like smoke' }), ctl.liquid,
      C.num('distort.blur', 'Softness', 0, 3, 0.01), C.num('distort.motionBlur', 'Fall', 0, 3, 0.01, { hint: 'How far the light and smoke are drawn down in curtains' }),
      ctl.grain, C.num('effects.vignette', 'Dark corners', 0, 1), C.int('distort.seed', 'Seed', 0, 999), ctl.speed,
    ],
  };
}
// ---- Moody botanicals, from the user's nature references (soft-focus flowers, foliage and
// pressed plants in sage, moss, navy, amber and ink, on paper): the Watercolor style with its round
// translucent petals (each petal its own layer, darker where they overlap), flower hearts of their
// own color with stamens, slender blades, sponge-dab foliage, lily pads and buds on the stems, and a
// few soft-focus gradients, streaks, bokeh and marbling. Points [x, y, color, role]; the first is the
// paper. o.zoom makes everything smaller without moving the points.
const TERRA_SHAPES = [['flower', 'Flowers'], ['sprig', 'On stems'], ['leaf', 'Leaves'], ['foliage', 'Foliage'], ['pond', 'Lily pads'], ['garden', 'Garden'], ['wash', 'Washes']].map(([value, label]) => ({ value, label }));
const PETAL_KINDS = [['round', 'Round'], ['pointed', 'Pointed']].map(([value, label]) => ({ value, label }));
const flowerForm = (st) => ['flower', 'sprig', 'garden', 'pond'].includes(st.style.watercolor.form);
function terraWash(id, name, pts, seed, wc = {}, o = {}) {
  return {
    id, name, tags: ['new', 'terra', ...(o.petals ? ['petals'] : []), 'gradient'],
    state: {
      gradient: meshStops(pts),
      shape: { mode: 'watercolor', zoom: o.zoom ?? 1 },
      style: { watercolor: { size: 0.4, wetness: 0.55, pigment: 0.8, speed: 1, edges: 0.7, blooms: 0.15, granulation: 0.5, wash: 'wet', tooth: 0.6, warmth: 0.1, form: 'flower', petals: 5, petal: 'round', center: '#4d4a30', centerMix: 0, stamens: 0, slender: 0, under: 0, buds: 0, spread: 0, ...wc } },
      distort: { warp: 0, liquid: 0, seed, blur: o.blur ?? 0.12 },
      effects: { grain: o.grain ?? 0.08, grainBlend: 'softLight', glow: 0, vignette: o.vignette ?? 0.08 },
      texture: { type: 'paper', amount: o.paper ?? 0.45, marks: 'both' },
      anim: { evolve: 0, drift: 0, duration: 16, meshMotion: 0.06 },
    },
    controls: [
      ...roleColors(pts),
      C.seg('style.watercolor.form', 'Shape', TERRA_SHAPES),
      { kind: 'segmented', path: 'style.watercolor.petal', label: 'Petals', options: PETAL_KINDS, when: flowerForm },
      C.int('style.watercolor.petals', 'Petal count', 3, 9, { when: flowerForm }),
      { kind: 'color', path: 'style.watercolor.center', label: 'Heart', when: flowerForm },
      C.num('style.watercolor.centerMix', 'Heart color', 0, 1, 0.01, { when: flowerForm, hint: 'How much the flowers\' hearts take the Heart color' }),
      C.num('style.watercolor.stamens', 'Stamens', 0, 1, 0.01, { when: flowerForm }),
      C.num('style.watercolor.buds', 'Buds', 0, 1, 0.01, { when: (st) => ['sprig', 'pond'].includes(st.style.watercolor.form) }),
      C.num('style.watercolor.slender', 'Slender', 0, 1, 0.01, { when: (st) => ['leaf', 'garden'].includes(st.style.watercolor.form) }),
      C.num('style.watercolor.spread', 'Sparse', 0, 1, 0.01, { when: (st) => st.style.watercolor.form === 'foliage' }),
      C.num('style.watercolor.size', 'Size', 0, 1), C.num('shape.zoom', 'Scale', 0.5, 5, 0.01, { hint: 'Makes everything smaller (or larger) where it is' }),
      C.num('style.watercolor.wetness', 'Wetness', 0, 1), C.num('style.watercolor.pigment', 'Pigment', 0.2, 1.6), C.num('style.watercolor.edges', 'Dry edges', 0, 1.5),
      C.num('texture.amount', 'Paper', 0, 1), ctl.blur, C.int('distort.seed', 'Seed', 0, 999),
      C.num('anim.meshMotion', 'Drift', 0, 1, 0.01, { when: onMotion }), ctl.speed,
    ],
  };
}
/** Soft-focus gradients for the same group: mesh points blurred like a photo out of focus, on paper. */
function terraBlur(id, name, pts, seed, o = {}) {
  return {
    id, name, tags: ['new', 'terra', 'gradient'],
    state: {
      gradient: meshStops(pts),
      shape: { mode: 'mesh', meshSoftness: o.soft ?? 1.3, zoom: 1 },
      distort: { warp: o.warp ?? 0.18, warpScale: o.warpScale ?? 0.7, warpDetail: 2, liquid: o.liquid ?? 0.1, warpStretch: o.stretch ?? 0, warpStretchAngle: o.angle ?? 0, blur: o.blur ?? 0.42, seed },
      effects: { grain: o.grain ?? 0.12, grainBlend: 'softLight', glow: 0, vignette: o.vignette ?? 0.12, ...o.fx },
      texture: { type: 'paper', amount: o.paper ?? 0.5, marks: 'both' },
      ...(o.glitter ? { glitter: o.glitter } : {}),
      anim: { evolve: 1, drift: 0.03, duration: 16, meshMotion: 0.12 },
    },
    controls: [
      ...roleColors(pts), ...(o.glitter ? [C.num('glitter.amount', 'Bokeh', 0, 0.5), C.num('glitter.size', 'Bokeh size', 0.5, 6)] : []),
      ...(o.stretch ? [C.num('distort.warpStretch', 'Streaks', 0, 2)] : []), ctl.warp, ctl.blur, C.num('texture.amount', 'Paper', 0, 1), ctl.grain,
      C.int('distort.seed', 'Seed', 0, 999), C.num('anim.meshMotion', 'Drift', 0, 1, 0.01, { when: onMotion }), ctl.speed,
    ],
  };
}
// ---- Pastel waves, from the user's soft-silk reference: wide, gentle waves of matte satin (the Silk
// style with little sheen) on paper with fine grain, in deep teal and in pastels. Colors run from
// the light on the crests to the deepest hollow.
function silkWaves(id, name, colors, seed, sk = {}, o = {}) {
  return {
    id, name, tags: ['new', 'waves', 'gradient'],
    state: {
      gradient: { space: 'oklab', stops: stops(colors.map((c, i) => [i / (colors.length - 1), c])) },
      shape: { mode: 'silk', zoom: 1 },
      style: { silk: { folds: 0.1, depth: 0.5, drape: 0.55, speed: 1, angle: 25, gather: 0, closeup: 0.1, light: -50, lustre: 0.12, highlights: 0.25, weave: 0, ...sk } },
      distort: { warp: 0, liquid: 0, seed, blur: o.blur ?? 0.14 },
      effects: { grain: o.grain ?? 0.1, grainBlend: 'softLight', glow: 0, vignette: 0 },
      texture: { type: 'paper', amount: o.paper ?? 0.5, marks: 'both' },
      anim: { evolve: 0, drift: 0, duration: 18 },
    },
    controls: [
      C.stop(0, 'Light'), ...(colors.length > 3 ? [C.stops(colors.slice(1, -1).map((_, i) => i + 1), 'Silk')] : [C.stop(1, 'Silk')]), C.stop(colors.length - 1, 'Shadow'),
      C.num('style.silk.folds', 'Waves', 0, 1, 0.01, { hint: 'Fewer, wider waves or many fine ones' }), C.num('style.silk.depth', 'Depth', 0, 1),
      C.num('style.silk.drape', 'Drape', 0, 1), C.num('style.silk.angle', 'Angle', -90, 90, 1, { unit: '°' }),
      C.num('style.silk.light', 'Light angle', -180, 180, 1, { unit: '°' }), C.num('style.silk.lustre', 'Sheen', 0, 1),
      C.num('texture.amount', 'Paper', 0, 1), ctl.grain, ctl.blur, C.int('distort.seed', 'Seed', 0, 999),
      C.int('style.silk.speed', 'Ripple', 0, 4, { when: onMotion, hint: 'How many times the waves roll past per loop' }), ctl.speed,
    ],
  };
}
// ---- Ocean: the sea seen from high above (the Ocean style), from the user's references of the sea
// as from orbit: coasts, islands and atolls with turquoise shallows, surf and waves rolling in, sand
// banks cut by channels, and clouds drifting over. Like the references, the water is mottled like a
// wash, with grain and flecks of pigment and spray by the shore; Sea Chart shows the depth in bands.
// Colors: land, surf, shallows, sea, deep.
const OCEAN_VIEW = {
  TROPIC: ['#efe2c4', '#ffffff', '#62d8cf', '#1b8db4', '#0a2c57'],
  LAGOON: ['#ebdfc3', '#ffffff', '#7fe9dc', '#20a6c1', '#09396a'],
  BANKS: ['#f4ead2', '#ffffff', '#7fe8dc', '#1aa3c4', '#082f63'],
  COLD: ['#f1f4f4', '#ffffff', '#6f9fb0', '#2d5a6c', '#12293a'],
  NORTH: ['#3d4a40', '#f3f6f7', '#7ea7b0', '#2d5d70', '#0e2331'],
  ARCTIC: ['#f3f7fa', '#ffffff', '#a2cddb', '#3b6e8b', '#0e283d'],
  VOLCANIC: ['#2b2624', '#f2f2ee', '#52b3b9', '#16607a', '#061f2d'],
  DESERT: ['#d6a26c', '#fff6ea', '#6fd1c8', '#1c7e99', '#0b2e48'],
  SWELL: ['#1d2a3a', '#dfe9f2', '#2f6f99', '#123f66', '#061a33'],
  INK: ['#f3f5f4', '#ffffff', '#9ab9c4', '#3d6b7c', '#172f3b'],
  SLATE: ['#eef0ef', '#ffffff', '#a9bcc4', '#5b7584', '#24343f'],
  SURF: ['#1f2b35', '#ffffff', '#86aebd', '#3a6577', '#162d3a'],
};
const SHORES = [{ value: 'coast', label: 'Coast' }, { value: 'islands', label: 'Islands' }, { value: 'atoll', label: 'Atoll' }, { value: 'open', label: 'Open sea' }];
function oceanPreset(id, name, colors, seed, oc = {}) {
  const open = oc.layout === 'open';
  return {
    id, name, tags: ['new', 'ocean', 'gradient'],
    state: {
      gradient: { space: 'oklab', stops: stops(colors.map((c, i) => [i / (colors.length - 1), c])) },
      shape: { mode: 'ocean', zoom: 1 },
      style: { ocean: { layout: 'coast', scale: 0.5, land: 0.45, detail: 0.6, angle: -30, shallows: 0.45, surf: 0.6, waves: 0.4, sparkle: 0.2, relief: 0.4, clouds: 0, mottle: 0.45, specks: 0.35, contours: 0, speed: 1, ...oc } },
      distort: { warp: 0, liquid: 0, seed },
      effects: { grain: 0.05, grainBlend: 'softLight', glow: 0.06, glowThreshold: 0.75, vignette: 0.12 },
      anim: { evolve: 0, drift: 0, duration: 14 },
    },
    controls: [
      ...(open ? [] : [C.stop(0, 'Land')]), C.stop(1, 'Surf'), C.stop(2, 'Shallows'), C.stop(3, 'Sea'), C.stop(4, 'Deep'),
      C.seg('style.ocean.layout', 'Shore', SHORES), C.num('style.ocean.scale', 'Zoom', 0, 1),
      C.num('style.ocean.land', open ? 'Sand banks' : 'Land', 0, 1), C.num('style.ocean.detail', 'Coast detail', 0, 1),
      C.num('style.ocean.shallows', 'Shallows', 0, 1), C.num('style.ocean.surf', 'Surf', 0, 1), C.num('style.ocean.waves', 'Waves', 0, 1),
      C.num('style.ocean.sparkle', 'Sun glint', 0, 1), C.num('style.ocean.clouds', 'Clouds', 0, 1),
      C.num('style.ocean.mottle', 'Mottle', 0, 1), C.num('style.ocean.specks', 'Specks', 0, 1), C.num('style.ocean.contours', 'Contours', 0, 1), C.int('distort.seed', 'Seed', 0, 999),
      C.int('style.ocean.speed', 'Swell', 0, 4, { when: onMotion, hint: 'How many times the waves roll in per loop' }), ctl.speed,
    ],
  };
}
const RUST = {
  RUST_BLEED: [[0, '#f4eddf', 'Cream'], [0.3, '#efe3cf', 'Cream'], [0.42, '#e6b98a', 'Peach'], [0.52, '#d27a45', 'Orange'], [0.66, '#c25e31', 'Rust'], [0.82, '#a8492d', 'Rust'], [1, '#8f3d26', 'Deep rust']],
  COPPER_DRIP: [[0, '#2f2620', 'Dark'], [0.22, '#3b2e25', 'Dark'], [0.36, '#5e4a3c', 'Bleed'], [0.46, '#c98f73', 'Bleed'], [0.6, '#f0b294', 'Peach'], [1, '#f6c5aa', 'Peach']],
  EMBER_DYE: [[0, '#f3e0d6', 'Blush'], [0.25, '#f0cfc2', 'Blush'], [0.42, '#e98a74', 'Coral'], [0.56, '#c9434a', 'Red'], [0.75, '#8f2233', 'Burgundy'], [1, '#5e1626', 'Burgundy']],
  MAGENTA_LINE: [[0, '#b77b8c', 'Mauve'], [0.28, '#b06a82', 'Mauve'], [0.4, '#a0225a', 'Magenta'], [0.47, '#8e1d4c', 'Magenta'], [0.5, '#e8c7c4', 'Line'], [0.53, '#7d1a3e', 'Burgundy'], [0.75, '#6d1630', 'Burgundy'], [1, '#a46a7c', 'Mauve']],
  OCHRE_LINE: [[0, '#d39a3c', 'Ochre'], [0.4, '#c9782f', 'Orange'], [0.7, '#b55e27', 'Rust'], [0.78, '#a9542a', 'Rust'], [0.81, '#f0d27a', 'Line'], [0.835, '#b05a27', 'Rust'], [1, '#9b4a26', 'Rust']],
  GOLDEN_DUSK: [[0, '#e9b84f', 'Gold'], [0.3, '#eab445', 'Gold'], [0.5, '#d98a2e', 'Amber'], [0.7, '#a8521f', 'Rust'], [0.86, '#5a2a1a', 'Brown'], [1, '#3e1f16', 'Brown']],
  DESERT_MIRAGE: [[0, '#d1ad7c', 'Sand'], [0.35, '#c9a57e', 'Sand'], [0.55, '#a98585', 'Haze'], [0.72, '#b9675a', 'Coral'], [0.86, '#d8553c', 'Red'], [1, '#c94a33', 'Red']],
  BURGUNDY_TIDE: [[0, '#6e1630', 'Burgundy'], [0.2, '#8a2a3f', 'Burgundy'], [0.42, '#c27a6f', 'Rose'], [0.6, '#e2b49a', 'Peach'], [0.8, '#efd9c3', 'Cream'], [1, '#f1e3d0', 'Cream']],
  OLIVE_FOG: [[0, '#bfbab0', 'Fog'], [0.3, '#a9a698', 'Fog'], [0.5, '#8e8f74', 'Sage'], [0.68, '#5e6146', 'Olive'], [0.85, '#46492f', 'Olive'], [1, '#3a3c28', 'Olive']],
  LAVENDER_ASH: [[0, '#c8c2cb', 'Lavender'], [0.35, '#bdb3c3', 'Lavender'], [0.52, '#a58fab', 'Mauve'], [0.66, '#7d3f63', 'Plum'], [0.82, '#6a2a4e', 'Plum'], [1, '#8a4a6a', 'Plum']],
  SIENNA_FIELD: [[0, '#d9c39e', 'Sand'], [0.38, '#cfb48d', 'Sand'], [0.46, '#7a1f2c', 'Line'], [0.5, '#6b1a28', 'Line'], [0.56, '#b8603e', 'Sienna'], [0.8, '#b4573a', 'Sienna'], [1, '#a64c33', 'Sienna']],
  PEACH_MIST: [[0, '#f2b48f', 'Peach'], [0.25, '#d9a48a', 'Peach'], [0.45, '#8e8a85', 'Mist'], [0.6, '#7b7a68', 'Olive'], [0.75, '#c79a7c', 'Peach'], [1, '#e9b493', 'Peach']],
};
// ---- Four more groups. Autumn and Quiet neutrals: Earth's recipe on fine paper (Autumn blends more
// loosely). Botanical: green tones with a big leaf shadow falling across them, swaying in motion.
// Y2K chrome: mirrored flowing bands (Liquid Chrome's recipe), pastel and holographic with a glow
// and a color fringe.
const paperTone = (pts, o = {}) => ({ ...earthTone(pts, o), texture: { type: 'paper', amount: o.paper ?? 0.42, marks: 'both' } });
const paperControls = (pts) => [...earthControls(pts).slice(0, -2), C.num('texture.amount', 'Paper', 0, 1), ...earthControls(pts).slice(-2)];
const botanical = (pts, leaf, o = {}) => ({
  ...earthTone(pts, { soft: 1.4, ...o }),
  shadows: { on: true, color: leaf.color, strength: leaf.strength ?? 0.5, light: '#fff8ec', glow: 0.2, items: [
    { type: leaf.type, x: leaf.x, y: leaf.y, size: leaf.size, rotation: leaf.rot, blur: leaf.blur ?? 0.025, opacity: 0.9, count: 2, spread: 0.55, sway: 0.35, seed: leaf.seed ?? 2 },
  ] },
});
const botanicalControls = (pts) => [
  ...roleColors(pts), C.color('shadows.color', 'Leaf shadow'), C.num('shadows.strength', 'Shadow strength', 0, 1),
  C.num('shadows.items.0.size', 'Leaf size', 0.2, 1.6), C.num('shadows.items.0.blur', 'Leaf softness', 0, 0.12, 0.001),
  C.num('shape.meshSoftness', 'Blend', 0.6, 4, 0.01, { hint: 'Lower blends the colors more evenly' }), ctl.grain,
  C.num('shadows.items.0.sway', 'Breeze', 0, 1.5, 0.01, { when: onMotion }), ctl.speed,
];
const chromeFlow = (list, o = {}) => ({
  gradient: { space: 'oklab', stops: stops(list.map(([pos, color]) => [pos, color])) },
  shape: { mode: 'noise', zoom: 1, noiseScale: o.scale ?? 0.75, noiseDetail: 2, wrap: 'mirror', repeat: o.repeat ?? 1.8 },
  distort: { warp: o.warp ?? 0.35, warpScale: 0.9, warpDetail: 2, liquid: o.liquid ?? 0.35, flow: 0.1, seed: o.seed ?? 3 },
  effects: { grain: 0.05, glow: o.glow ?? 0.3, glowThreshold: 0.72, chroma: o.chroma ?? 0.2, vignette: 0.1 },
  anim: { evolve: 1, drift: o.drift ?? 0.15, duration: 14 },
});
const chromeControls = (list) => {
  const roles = [];
  list.forEach(([, , role], i) => {
    const r = roles.find((x) => x[0] === role);
    if (r) r[1].push(i);
    else roles.push([role, [i]]);
  });
  return [
    ...roles.map(([label, idx]) => (idx.length > 1 ? C.stops(idx, label) : C.stop(idx[0], label))),
    C.num('shape.noiseScale', 'Flow size', 0.2, 4), C.num('shape.repeat', 'Bands', 0.5, 4), ctl.warp, ctl.liquid,
    ctl.glow, C.num('effects.chroma', 'Color fringe', 0, 1, 0.005), C.int('distort.seed', 'Seed', 0, 999), ctl.speed,
  ];
};
// Five points (light, two mids, deep, glow) in one of four layouts, so a group's designs differ in shape too.
const LAYOUTS5 = [
  [[0.1, 0.1], [0.9, 0.15], [0.5, 0.5], [0.15, 0.9], [0.88, 0.88]],
  [[0.9, 0.1], [0.1, 0.2], [0.5, 0.55], [0.85, 0.9], [0.12, 0.85]],
  [[0.5, 0.05], [0.05, 0.5], [0.55, 0.55], [0.95, 0.6], [0.5, 0.95]],
  [[0.15, 0.85], [0.85, 0.85], [0.45, 0.45], [0.85, 0.1], [0.1, 0.1]],
];
const pts5 = (a, b, c, d, e, lay = 0) => [a, b, c, d, e].map((color, i) => [...LAYOUTS5[lay][i], color, ['Light', 'Mid', 'Mid', 'Deep', 'Glow'][i]]);
const AUTUMN = {
  PUMPKIN_PATCH: pts5('#f2a65a', '#e07b33', '#f6c27f', '#c75c22', '#f9d29b'),
  MAPLE_LEAF: pts5('#e9a35b', '#c8552d', '#d97a3e', '#9e3b22', '#f2c27a', 1),
  OCHRE_GROVE: pts5('#d9a441', '#c08a2e', '#e6bf6a', '#9c6b24', '#f0d391', 2),
  CRANBERRY: pts5('#c45a5a', '#a8343f', '#d98b84', '#5e1622', '#7f1f2e', 3),
  CHESTNUT: pts5('#a8724e', '#8a5636', '#c2946f', '#4f2c1c', '#6e3f26'),
  HARVEST_GOLD: pts5('#e8b84a', '#d39a2f', '#f2d27e', '#b9781f', '#f7e2a6', 1),
  RUST_ORCHARD: pts5('#d07a4a', '#b5532c', '#e2a27a', '#6a2c1a', '#8f3d22', 2),
  SPICED_CIDER: pts5('#c9783d', '#a85a2e', '#e3a466', '#7d3f22', '#f0c08c', 3),
};
const NEUTRALS = {
  IVORY: pts5('#f6f1e7', '#efe8da', '#f9f5ee', '#e8dfcf', '#fbf8f2', 1),
  OAT: pts5('#e9dfcc', '#ddd0b8', '#efe7d8', '#d1c2a7', '#f4eee3', 2),
  LINEN: pts5('#efe8dd', '#e6ddd0', '#ece4d8', '#ddd2c3', '#f4efe7', 3),
  GREIGE: pts5('#d6d1c8', '#c8c2b7', '#dfdbd3', '#b9b2a5', '#e8e5df'),
  MUSHROOM: pts5('#c9bdb0', '#b8aa9b', '#d4cabf', '#a39383', '#e0d8cf', 1),
  CASHMERE: pts5('#e2d3c4', '#d5c2ae', '#eadfd3', '#c4ad96', '#f1e8df', 2),
  TAUPE: pts5('#a8998b', '#958677', '#b8aa9d', '#807164', '#c7bbaf', 3),
  ALABASTER: pts5('#f2f0eb', '#e9e6df', '#f6f5f1', '#dfdbd2', '#faf9f6'),
};
const BOTANICAL = {
  MOSS: pts5('#a6ad86', '#8b9468', '#9aa278', '#6f7a52', '#b8bd98'),
  FERN_SHADE: pts5('#c6cfb2', '#a3b08a', '#b9c4a3', '#8a9a72', '#d3dac3'),
  EUCALYPTUS: pts5('#c9d6ce', '#9fb3a8', '#b7c7bd', '#87a092', '#dbe4de'),
  OLIVE_LEAF: pts5('#bdb98f', '#8f8c62', '#a9a67c', '#76734d', '#cfcca8'),
  PINE: pts5('#3e5c48', '#1f3529', '#2f4a3a', '#162a20', '#567562'),
  MONSTERA: pts5('#c9d2b8', '#b4c0a0', '#bfc9ad', '#9fae88', '#d6dcc8'),
  JADE: pts5('#9cc7b1', '#5f9a80', '#7fb39a', '#4a8068', '#b7d8c7'),
  LICHEN: pts5('#d2d6bb', '#aeb48d', '#c4c9a8', '#979e74', '#e0e3cf'),
};
const Y2K = {
  HOLO_PEARL: [[0, '#b9c2da', 'Shade'], [0.2, '#f6f7ff', 'Shine'], [0.38, '#d5b9f4', 'Lilac'], [0.55, '#a7e3f2', 'Aqua'], [0.72, '#ffd0ea', 'Pink'], [0.88, '#ffffff', 'Shine'], [1, '#aeb7d2', 'Shade']],
  CHROME_LILAC: [[0, '#9d94c4', 'Shade'], [0.2, '#efeaff', 'Shine'], [0.38, '#c3b1f0', 'Lilac'], [0.55, '#ffffff', 'Shine'], [0.72, '#b9a6e6', 'Lilac'], [0.88, '#e8e2ff', 'Shine'], [1, '#8e86b8', 'Shade']],
  CYBER_PINK: [[0, '#e070b5', 'Hot pink'], [0.2, '#ffe3f4', 'Shine'], [0.38, '#ff9fd6', 'Pink'], [0.55, '#ffffff', 'Shine'], [0.72, '#f3b6e0', 'Pink'], [0.88, '#c95aa0', 'Hot pink'], [1, '#ffd9ef', 'Shine']],
  ICE_CHROME: [[0, '#8fa6c2', 'Shade'], [0.2, '#f2f7ff', 'Shine'], [0.38, '#bcd7f2', 'Ice'], [0.55, '#ffffff', 'Shine'], [0.72, '#a3c4e8', 'Ice'], [0.88, '#dfeaf7', 'Shine'], [1, '#7f95b3', 'Shade']],
  LIQUID_SILVER: [[0, '#6f7684', 'Shade'], [0.2, '#e9edf3', 'Shine'], [0.38, '#b9c0cb', 'Silver'], [0.55, '#ffffff', 'Shine'], [0.72, '#8e96a3', 'Silver'], [0.88, '#d8dde5', 'Shine'], [1, '#5c6370', 'Shade']],
  BUBBLEGUM: [[0, '#ff9ccf', 'Pink'], [0.2, '#fff0f8', 'Shine'], [0.38, '#b9e6ff', 'Blue'], [0.55, '#ffffff', 'Shine'], [0.72, '#ffc3e3', 'Pink'], [0.88, '#c6b9ff', 'Lilac'], [1, '#ff86c0', 'Pink']],
  AQUA_HOLO: [[0, '#6fc9d6', 'Aqua'], [0.2, '#eafcff', 'Shine'], [0.38, '#a6f0e8', 'Mint'], [0.55, '#ffffff', 'Shine'], [0.72, '#c6c2ff', 'Lilac'], [0.88, '#d9fbf6', 'Shine'], [1, '#58b3c4', 'Aqua']],
  BUTTERFLY_CLIP: [[0, '#c7a6ff', 'Lilac'], [0.2, '#fff3c7', 'Butter'], [0.38, '#ffb8e0', 'Pink'], [0.55, '#ffffff', 'Shine'], [0.72, '#a8e8ff', 'Blue'], [0.88, '#e6d9ff', 'Shine'], [1, '#b48df0', 'Lilac']],
};
const rustControls = (list) => {
  const roles = [];
  list.forEach(([, , role], i) => {
    const r = roles.find((x) => x[0] === role);
    if (r) r[1].push(i);
    else roles.push([role, [i]]);
  });
  return [
    ...roles.map(([label, idx]) => (idx.length > 1 ? C.stops(idx, label) : C.stop(idx[0], label))),
    C.num('distort.warp', 'Bleed', 0, 0.5, 0.005, { hint: 'How far the colors run into each other' }), C.num('distort.warpStretch', 'Drips', 0, 1, 0.01, { hint: 'Longer, thinner streaks' }),
    ctl.blur, C.num('texture.amount', 'Texture', 0, 1), ctl.grain, C.int('distort.seed', 'Seed', 0, 999),
    C.num('anim.drift', 'Drift', 0, 0.3, 0.005, { when: onMotion, hint: 'How far the drips shift per loop' }), ctl.speed,
  ];
};

// Light leak: a spectrum running down the frame, seen through a rounded film gate, in color grain.
// Thirteen stops: top, blue, light, warm, bottom.
const filmLeak = (list) => ({
  gradient: { space: 'oklab', stops: stops(list) },
  shape: { mode: 'linear', angle: 90, zoom: 1 },
  distort: filmDistort({ warp: 0.04, warpScale: 0.6, blur: 0.25 }),
  effects: filmEffects({ grain: 0.32, grainMono: false, grainSize: 1.2, vignette: 1, vignetteSoft: 0.1, vignetteShape: 'frame', vignetteRound: 0.05 }),
  anim: { evolve: 0, drift: 0.05, duration: 12, sway: 2 },
  tracks: [wave('shape.offset', -0.025, 0.025, { label: 'Light shift', min: -0.5, max: 0.5 })],
});
const filmLeakControls = [
  C.stops([0, 1, 2], 'Top'), C.stops([3, 4], 'Cool'), C.stops([5, 6], 'Light'), C.stops([7, 8, 9], 'Warm'), C.stops([10, 11, 12], 'Bottom'),
  C.num('effects.vignetteRound', 'Corners', 0, 1), C.num('effects.vignetteSoft', 'Edge', 0, 0.6), ctl.blur, ctl.grain, ctl.speed,
];
// Horizon arc: the lit limb of a dark planet, brightest where the light comes from, which glides
// along it.
const horizonArc = (el, sky = ['#000000', '#000000']) => ({
  gradient: { space: 'oklab', stops: stops([[0, sky[0]], [1, sky[1]]]) },
  shape: { mode: 'linear', angle: 90, zoom: 1 },
  distort: filmDistort({}),
  elements: [{ type: 'sun', style: 'eclipse', x: 0.5, y: 1.22, size: 0.75, glowSize: 0.03, glow: 0.15, softness: 0.002, rim: 1.2, rimWidth: 0.0012, arc: 0.12, rimAngle: -90, focus: 1,
    floatY: 0.008, floatSpeed: 1, color: '#000000', glowColor: '#9ea6b8', rimColor: '#ffffff', ...el }],
  effects: filmEffects({ grain: 0.02, glow: 0.35, glowThreshold: 0.6, glowRadius: 0.4 }),
  anim: { evolve: 0, drift: 0, duration: 12 },
  tracks: [wave('elements.0.rimAngle', -100, -80, { label: 'Light along the arc', min: -180, max: 180 })],
});
const horizonArcControls = [
  C.elColor(0, 'rimColor', 'Line'), C.elColor(0, 'glowColor', 'Glow'), C.stops([0, 1], 'Sky'),
  C.el(0, 'y', 'Horizon', 0.6, 4, 0.001, { hint: 'Where the planet sits (its middle, below the frame)' }), C.el(0, 'size', 'Planet size', 0.2, 3, 0.001),
  C.el(0, 'rimWidth', 'Line width', 0.0005, 0.01, 0.0001), C.el(0, 'arc', 'Light spread', 0.02, 1), C.el(0, 'glow', 'Glow', 0, 2), C.el(0, 'flare', 'Flare', 0, 3), ctl.speed,
];
// Prism ring: a thin ring pressed into a soft surface, catching the light with rainbow edges as the
// light goes round it.
const prismRing = (surface, el = {}, o = {}) => ({
  gradient: { space: 'oklab', stops: stops(surface) },
  shape: { mode: 'linear', angle: -25, zoom: 1 },
  distort: filmDistort({}),
  elements: [{ type: 'sun', style: 'prism', x: 0.5, y: 0.5, size: 0.22, glowSize: 0.18, glow: 0.18, softness: 0.002, rim: 1.8, rimWidth: 0.007, rimAngle: -120, prism: 1.2, spin: 1,
    color: '#000000', glowColor: '#ffffff', rimColor: '#fff4e2', ...el }],
  effects: filmEffects({ grain: 0.03, glow: 0.5, glowThreshold: 0.62, glowRadius: 0.35, ...o.e }),
  anim: { evolve: 0, drift: 0, duration: 12 },
});
const prismRingControls = [
  C.stops([0, 1, 2], 'Surface'), C.elColor(0, 'rimColor', 'Highlight'), C.el(0, 'size', 'Size', 0.05, 0.6, 0.001), C.el(0, 'rimWidth', 'Ring width', 0.002, 0.03, 0.0005),
  C.el(0, 'prism', 'Prism', 0, 3), C.el(0, 'rim', 'Light', 0, 3), C.el(0, 'rimAngle', 'Light from', -180, 180, 1, { unit: '°' }),
  C.el(0, 'spin', 'Light turns', -4, 4, 1, { integer: true, when: onMotion }), ctl.speed,
];

// Reeded-glass lumen presets: one glowing ring behind the reeds, in each look.
const lumenRing = (look) => (x, y, size, o = {}) => ({ type: 'rings', x, y, size, count: 1, arc: 1, ...look, ...o });
const violetRing = lumenRing({ width: 0.0014, inner: 0.025, outer: 0.006, innerGlow: 1.15, outerGlow: 0.3, line: 1, color: '#ffd9f2', glowColor: '#8a3cc4' });
const steelRing = lumenRing({ width: 0.0016, inner: 0.035, outer: 0.03, innerGlow: 1.2, outerGlow: 0.25, line: 1.1, color: '#eef4fa', glowColor: '#5d7f9e' });
// Customize for them: the reeds, then how they move.
// A smooth band through fluted glass (the ribs fade out toward it): where it is, how wide, how softly.
const FLUTE_VEIL = [
  C.num('glass.maskX', 'Smooth band', 0, 1, 0.005, { hint: 'Where the ribs fade into smooth glass' }),
  C.num('glass.maskH', 'Band width', 0, 1, 0.005), C.num('glass.maskFeather', 'Band softness', 0.02, 1.2, 0.005),
];
// A peak of light behind fluted glass: bands of color (stops, top to bottom) lifted in the middle.
const PEAK_AT = [0, 0.3, 0.42, 0.52, 0.62, 0.7, 0.77, 0.85, 0.93, 1];
const PEAK_SHAPE = { mode: 'curves', combine: 'add', angle: 0, zoom: 1, wrap: 'clamp', curveSmooth: true, tone: [[0, 0], [1, 1]], curveX: [[0, 0], [0.24, 0.05], [0.5, 0.32], [0.76, 0.05], [1, 0]], curveY: [[0, 0], [1, 1]] };
const SPIRE_CTL = [C.num('glass.spire', 'Spires', 0, 1.5, 0.01, { hint: 'Draws the soft edges behind the glass into tall thin spikes at each seam' })];
const reedMotion = [
  C.head('Motion', onMotion),
  C.num('glass.sway', 'Sway', 0, 0.15, 0.001, { when: onMotion, hint: 'The light behind the glass sways in a figure of eight, so its lines roll through the reeds' }),
  C.int('glass.swayCycles', 'Sway cycles', 1, 4, { when: onMotion }),
  C.int('glass.slideSpeed', 'Slide motion', -4, 4, { when: (s) => onMotion(s) && s.glass.wave > 0, hint: 'The slide travels across the reeds as a wave' }),
  C.int('glass.drift', 'Reeds drift', -6, 6, { when: onMotion, hint: 'The reeds glide sideways a whole number of times per loop' }),
  C.el(0, 'floatY', 'Ring float', 0, 0.1, 0.001, { when: onMotion }),
  ctl.speed,
];
const reedControls = (n) => [
  C.colors(range(0, n).map((i) => `elements.${i}.glowColor`), 'Glow'), C.colors(range(0, n).map((i) => `elements.${i}.color`), 'Light'),
  C.stops([0, 1], 'Background'), C.int('glass.count', 'Reeds', 2, 80), C.num('glass.strength', 'Stretch', 0, 3), C.num('glass.curve', 'Edge pull', 0.1, 1.45),
  C.num('glass.tilt', 'View angle', -1, 1), C.num('glass.wave', 'Slide', 0, 1.5),
  ...reedMotion,
];

// ---- Style presets (Sky, Aurora, Flow, Retro, Mist, Watercolor, Silk, Skyline): a style, one of its
// palettes and a few settings.
const range = (a, b) => Array.from({ length: Math.max(0, b - a) }, (_, i) => a + i);
const DIRS = [{ value: 'up', label: 'Up' }, { value: 'right', label: 'Right' }, { value: 'down', label: 'Down' }, { value: 'left', label: 'Left' }];
const WASHES = [{ value: 'wet', label: 'Wet wash' }, { value: 'pools', label: 'Pools' }, { value: 'glaze', label: 'Glaze' }];
const CITIES = [{ value: 'downtown', label: 'Downtown' }, { value: 'towers', label: 'Towers' }, { value: 'oldtown', label: 'Old town' }];
const STYLE_CONTROLS = {
  sky: (n) => [
    C.stop(0, 'Clouds'), C.stops(range(1, n - 1), 'Haze'), C.stop(n - 1, 'Sky'),
    C.num('style.sky.scale', 'Cloud size', 0, 1), C.num('style.sky.cover', 'Cloud cover', 0, 1), C.num('style.sky.warp', 'Billow', 0, 1.5),
    C.num('style.sky.wind', 'Wind', 0, 1, 0.01, { when: onMotion }), C.seg('style.sky.direction', 'Direction', DIRS),
  ],
  aurora: (n) => [
    C.stop(0, 'Light'), C.stop(1, 'Glow'), C.stops(range(2, n - 1), 'Haze'), C.stop(n - 1, 'Night'),
    C.num('style.aurora.fold', 'Fold', 0, 1.5), C.num('style.aurora.height', 'Curtain height', 0, 1), C.num('style.aurora.position', 'Band height', 0, 1),
    C.num('style.aurora.stars', 'Stars', 0, 1), C.num('style.aurora.drift', 'Drift', 0, 1, 0.01, { when: onMotion }),
  ],
  flow: (n) => [
    ...range(0, n).map((i) => C.stop(i, `Color ${i + 1}`)),
    C.num('style.flow.scale', 'Scale', 0, 1), C.num('style.flow.distortion', 'Distortion', 0, 1.5), C.num('style.flow.swirl', 'Swirl', -1, 1),
    C.num('anim.meshMotion', 'Drift', 0, 1, 0.01, { when: onMotion }),
  ],
  retro: (n) => [
    C.stop(0, 'Ground'), ...range(1, n).map((i) => C.stop(i, `Blob ${i}`)),
    C.num('style.retro.size', 'Blob size', 0, 1), C.num('style.retro.softness', 'Softness', 0, 1), ctl.grain,
    C.num('anim.meshMotion', 'Drift', 0, 1, 0.01, { when: onMotion }),
  ],
  mist: (n) => [
    C.stop(0, 'Sun'), C.stop(1, 'Haze'), C.stops(range(2, n - 1), 'Far ranges'), C.stop(n - 1, 'Near range'),
    C.num('style.mist.ranges', 'Ranges', 1, 8, 1, { integer: true }), C.num('style.mist.peaks', 'Peaks', 0, 1), C.num('style.mist.sharpness', 'Sharp peaks', 0, 1),
    C.num('style.mist.haze', 'Haze', 0, 1), C.num('style.mist.sun', 'Sun', 0, 1), C.num('style.mist.sunX', 'Sun position', 0, 1),
    C.num('style.mist.drift', 'Drift', 0, 1, 0.01, { when: onMotion }),
  ],
  watercolor: (n) => [
    C.stop(0, 'Paper'), ...range(1, n).map((i) => C.stop(i, `Paint ${i}`)),
    C.seg('style.watercolor.wash', 'Wash', WASHES), C.num('style.watercolor.size', 'Wash size', 0, 1), C.num('style.watercolor.wetness', 'Wetness', 0, 1),
    C.num('style.watercolor.edges', 'Dry edges', 0, 1.5), C.num('style.watercolor.blooms', 'Blooms', 0, 1), C.num('style.watercolor.granulation', 'Granulation', 0, 1),
    C.num('anim.meshMotion', 'Drift', 0, 1, 0.01, { when: onMotion }),
  ],
  silk: (n) => [
    C.stop(0, 'Highlight'), C.stops(range(1, n - 1), 'Fabric'), C.stop(n - 1, 'Shadow'),
    C.num('style.silk.folds', 'Folds', 0, 1), C.num('style.silk.depth', 'Depth', 0, 1), C.num('style.silk.drape', 'Drape', 0, 1),
    C.num('style.silk.angle', 'Angle', -90, 90, 1), C.num('style.silk.light', 'Light angle', -180, 180, 1), C.num('style.silk.lustre', 'Lustre', 0, 1),
    C.num('style.silk.speed', 'Ripple', 0, 4, 1, { integer: true, when: onMotion }),
  ],
  skyline: (n) => [
    C.stop(0, 'Lights'), C.stop(1, 'Horizon'), C.stops(range(2, n - 1), 'Sky & far rows'), C.stop(n - 1, 'Buildings'),
    C.seg('style.skyline.city', 'City', CITIES), C.num('style.skyline.height', 'Height', 0, 1), C.num('style.skyline.windows', 'Lit windows', 0, 1),
    C.num('style.skyline.haze', 'Haze', 0, 1), C.num('style.skyline.sun', 'Sun', 0, 1), C.num('style.skyline.water', 'Reflection', 0, 1),
    C.num('style.skyline.twinkle', 'Twinkle', 0, 4, 1, { integer: true, when: onMotion }),
  ],
};
function styled(id, name, mode, paletteName, style, extra = {}) {
  const pal = STYLE_PALETTES[mode].find((p) => p.name === paletteName);
  const { tags = [], effects = {}, shape = {}, anim = {}, seed = 7, spots } = extra;
  const stops = styleStops(mode, pal.colors).map((st, i) => (spots?.[i] ? { ...st, x: spots[i][0], y: spots[i][1] } : st));
  return {
    id, name, tags: ['new', 'styles', ...tags],
    state: {
      gradient: { space: 'oklab', stops },
      shape: { mode, ...shape },
      style,
      distort: { warp: 0, liquid: 0, seed },
      effects: { grain: 0.05, glow: 0.12, glowThreshold: 0.65, vignette: 0.05, ...effects },
      anim: { evolve: 0, drift: 0, ...anim },
    },
    controls: STYLE_CONTROLS[mode](pal.colors.length),
  };
}

export const PRESET_CATEGORIES = [
  { id: 'all', label: 'All' },
  { id: 'new', label: 'New' },
  { id: 'afterbloom', label: 'Afterbloom' },
  { id: 'afterlight', label: 'Afterlight' },
  { id: 'newyear', label: 'New Year' },
  { id: 'halftone', label: 'Halftone' },
  { id: 'storm', label: 'Storm' },
  { id: 'dune', label: 'Dune' },
  { id: 'coast', label: 'GTA 6' },
  { id: 'holiday', label: 'Holiday glow' },
  { id: 'flame', label: 'Velvet flames' },
  { id: 'blooms', label: 'Flower blur' },
  { id: 'linefield', label: 'Line fields' },
  { id: 'dither', label: 'Dither dots' },
  { id: 'analog', label: 'Analog' },
  { id: 'grunge', label: 'Grunge' },
  { id: 'sheets', label: 'Paper' },
  { id: 'paper', label: 'Paper cut' },
  { id: 'longexp', label: 'Long exposure' },
  { id: 'fluted', label: 'Fluted glass' },
  { id: 'lightgrid', label: 'Light grids' },
  { id: 'cosmic', label: 'Cosmic glow' },
  { id: 'relief', label: 'Sculpted light' },
  { id: 'ambience', label: 'Ambience' },
  { id: 'black', label: 'Black' },
  { id: 'sea', label: 'Sea' },
  { id: 'petals', label: 'Petals' },
  { id: 'waves', label: 'Pastel waves' },
  { id: 'garden-haze', label: 'Garden Haze' },
  { id: 'folds', label: 'Flowing folds' },
  { id: 'terra', label: 'Moody botanicals' },
  { id: 'ocean', label: 'Ocean' },
  { id: 'ink', label: 'Watercolor ink' },
  { id: 'rust', label: 'Rusted Horizons' },
  { id: 'crimson', label: 'Crimson Haze' },
  { id: 'earth', label: 'Earth' },
  { id: 'jewel', label: 'Jewel tones' },
  { id: 'sorbet', label: 'Sorbet' },
  { id: 'coastal', label: 'Coastal' },
  { id: 'cafe', label: 'Café' },
  { id: 'autumn', label: 'Autumn' },
  { id: 'botanical', label: 'Botanical' },
  { id: 'neutrals', label: 'Quiet neutrals' },
  { id: 'y2k', label: 'Y2K chrome' },
  { id: 'film', label: 'Film grain' },
  { id: 'lumen', label: 'Lumen glass' },
  { id: 'everyday', label: 'Everyday' },
  { id: 'clean', label: 'Clean' },
  { id: 'shadow', label: 'Shadow play' },
  { id: '3d', label: '3D' },
  { id: 'styles', label: 'Styles' },
  { id: 'signature', label: 'Signature' },
  { id: 'moodboard', label: 'Moodboard' },
  { id: 'chromatic', label: 'Chromatic' },
  { id: 'aura', label: 'Aura' },
  { id: 'horizon', label: 'Horizons' },
  { id: 'rings', label: 'Rings & eclipses' },
  { id: 'space', label: 'Sun & space' },
  { id: 'light', label: 'Light & chrome' },
  { id: 'type', label: 'Type' },
  { id: 'bubbles', label: 'Bubbles' },
  { id: 'thermal', label: 'Thermal & warp' },
  { id: 'gradient', label: 'Gradients' },
  { id: 'glass', label: 'Glass' },
  { id: 'grid', label: 'Grids & lines' },
  { id: 'neon', label: 'Neon' },
  { id: 'dots', label: 'Dots' },
  { id: 'sparkle', label: 'Sparkle' },
];

export const SCENE_PRESETS = [
  // ---- Everyday: calm, useful backgrounds for phones, desktops, video calls and slides
  {
    id: 'cloud-dancer',
    name: 'Cloud Dancer',
    tags: ['everyday', 'gradient', 'clean'],
    state: {
      gradient: { space: 'oklab', stops: stops([[0, '#f5f2eb', 0.2, 0.15], [0.3, '#eee7dc', 0.82, 0.22], [0.55, '#e6edf1', 0.3, 0.78], [0.8, '#f7efe5', 0.85, 0.82], [1, '#ece7f1', 0.55, 0.45]]) },
      shape: { mode: 'mesh', meshSoftness: 1.5 },
      distort: { warp: 0.12, warpScale: 0.8, warpDetail: 2, liquid: 0.05 },
      effects: { grain: 0.05, grainBlend: 'softLight', glow: 0, vignette: 0 },
      anim: { meshMotion: 0.3, evolve: 1, drift: 0.1 },
    },
    controls: [C.stop(0, 'Cloud'), C.stop(1, 'Warm'), C.stop(2, 'Cool'), C.stop(4, 'Lilac'), C.num('shape.meshSoftness', 'Softness', 0.5, 3), ctl.grain],
  },
  {
    id: 'soft-pastel',
    name: 'Soft Pastel',
    tags: ['everyday', 'gradient', 'clean'],
    state: {
      gradient: { space: 'oklab', stops: stops([[0, '#ffd1dc', 0.15, 0.2], [0.33, '#cfc6ff', 0.85, 0.25], [0.66, '#b9e6ff', 0.25, 0.85], [1, '#ffe7c7', 0.8, 0.8]]) },
      shape: { mode: 'mesh', meshSoftness: 1.3 },
      distort: { warp: 0.12, warpScale: 0.6, warpDetail: 2, liquid: 0 },
      effects: { grain: 0.05, grainBlend: 'softLight', glow: 0, vignette: 0 },
      anim: { meshMotion: 0.4, evolve: 1, drift: 0.1 },
    },
    controls: [C.stop(0, 'Pink'), C.stop(1, 'Lilac'), C.stop(2, 'Sky'), C.stop(3, 'Peach'), C.num('shape.meshSoftness', 'Softness', 0.5, 3), ctl.warp, ctl.grain],
  },
  {
    id: 'midnight-blue',
    name: 'Midnight Blue',
    tags: ['everyday', 'gradient'],
    state: {
      gradient: { space: 'oklab', stops: stops([[0, '#2a56b8'], [0.3, '#0f2256'], [0.65, '#050b1f'], [1, '#02040b']]) },
      shape: { mode: 'radial', cx: 0.5, cy: 1.15, zoom: 2.4, wrap: 'clamp' },
      distort: { warp: 0.08, warpScale: 0.8, warpDetail: 2, liquid: 0 },
      effects: { grain: 0.06, glow: 0, vignette: 0.2 },
      anim: { evolve: 1, drift: 0.1 },
    },
    controls: [C.stop(0, 'Glow'), C.stop(1, 'Blue'), C.stops([2, 3], 'Night'), C.num('shape.zoom', 'Glow size', 0.5, 5), ctl.cx, ctl.cy, ctl.grain],
  },
  {
    id: 'true-black',
    name: 'True Black',
    tags: ['everyday', 'gradient'],
    state: {
      gradient: { space: 'oklab', stops: stops([[0, '#3a2a6a'], [0.12, '#171230'], [0.35, '#040308'], [1, '#000000']]) },
      shape: { mode: 'radial', cx: 0.5, cy: 1.02, zoom: 1.5, wrap: 'clamp' },
      distort: { warp: 0, liquid: 0 },
      effects: { grain: 0.03, glow: 0, vignette: 0 },
      anim: { evolve: 0, drift: 0 },
    },
    controls: [C.stop(0, 'Glow'), C.stop(1, 'Glow edge'), C.num('shape.zoom', 'Glow size', 0.2, 4), ctl.cx, ctl.cy],
  },
  {
    id: 'quiet-gold',
    name: 'Quiet Gold',
    tags: ['everyday', 'gradient'],
    state: {
      gradient: { space: 'oklab', stops: stops([[0, '#5a3f18', 0.1, 0.92], [0.35, '#94702e', 0.3, 0.6], [0.65, '#d2ad63', 0.72, 0.3], [1, '#f6e4b8', 0.92, 0.08]]) },
      shape: { mode: 'mesh', meshSoftness: 1.2 },
      distort: { warp: 0.08, warpScale: 0.6, warpDetail: 2, liquid: 0 },
      effects: { grain: 0.08, glow: 0.2, glowThreshold: 0.7, vignette: 0.15 },
      anim: { meshMotion: 0.3, evolve: 1, drift: 0.1 },
    },
    controls: [C.stop(3, 'Champagne'), C.stop(2, 'Gold'), C.stop(1, 'Bronze'), C.stop(0, 'Shadow'), C.num('shape.meshSoftness', 'Softness', 0.5, 3), ctl.glow, ctl.grain],
  },
  {
    id: 'terracotta-dunes',
    name: 'Terracotta Dunes',
    tags: ['everyday', 'gradient'],
    state: {
      gradient: { space: 'oklab', stops: stops([[0, '#f4dcc6'], [0.25, '#eab08c'], [0.45, '#d4835c'], [0.65, '#b25d3c'], [0.82, '#86402a'], [1, '#5a2a1c']]) },
      shape: { mode: 'linear', angle: 90, wrap: 'clamp', bands: 7, feather: 0.45 },
      distort: { warp: 0.06, warpScale: 0.6, warpDetail: 2, liquid: 0, waves: 0.9, wavesFreq: 0.7, wavesAngle: 0 },
      effects: { grain: 0.1, glow: 0, vignette: 0.1 },
      anim: { evolve: 1, drift: 0.1, wavesSpeed: 1 },
    },
    controls: [C.stop(0, 'Sky'), C.stop(2, 'Clay'), C.stop(4, 'Terracotta'), C.stop(5, 'Earth'), C.int('shape.bands', 'Dunes', 2, 16), C.num('shape.feather', 'Soft edges', 0, 1), C.num('distort.waves', 'Wave height', 0, 1.5), C.num('distort.wavesFreq', 'Wave length', 0.2, 3)],
  },
  {
    id: 'olive-grove',
    name: 'Olive Grove',
    tags: ['everyday', 'gradient'],
    state: {
      gradient: { space: 'oklab', stops: stops([[0, '#e6e8d4', 0.2, 0.18], [0.35, '#bcc49a', 0.82, 0.3], [0.7, '#80905c', 0.28, 0.8], [1, '#4c5836', 0.85, 0.88]]) },
      shape: { mode: 'mesh', meshSoftness: 1.4 },
      distort: { warp: 0.08, warpScale: 0.6, warpDetail: 2, liquid: 0 },
      effects: { grain: 0.07, grainBlend: 'softLight', glow: 0, vignette: 0.1 },
      anim: { meshMotion: 0.3, evolve: 1, drift: 0.1 },
    },
    controls: [C.stop(0, 'Light'), C.stop(1, 'Sage'), C.stop(2, 'Olive'), C.stop(3, 'Deep olive'), C.num('shape.meshSoftness', 'Softness', 0.5, 3), ctl.grain],
  },
  {
    id: 'misty-mountains',
    name: 'Misty Mountains',
    tags: ['everyday', 'gradient'],
    state: {
      gradient: { space: 'oklab', stops: stops([[0, '#e3ebf1'], [0.3, '#b3c4d3'], [0.5, '#8098b0'], [0.68, '#566f8a'], [0.85, '#34485f'], [1, '#1b2739']]) },
      shape: { mode: 'linear', angle: 90, wrap: 'clamp', bands: 6, feather: 0.12 },
      distort: { warp: 0.3, warpScale: 1.6, warpDetail: 6, liquid: 0, warpStretch: 1.2, warpStretchAngle: 0, seed: 8 },
      effects: { grain: 0.06, glow: 0.1, glowThreshold: 0.7, soft: 0.15, vignette: 0.1 },
      anim: { evolve: 0, drift: 0.15 },
    },
    controls: [C.stop(0, 'Sky'), C.stop(2, 'Far hills'), C.stop(4, 'Near hills'), C.stop(5, 'Valley'), C.int('shape.bands', 'Ridges', 2, 16), C.num('distort.warp', 'Peaks', 0, 1.5), C.int('distort.seed', 'Seed', 0, 999), ctl.soft],
  },
  {
    id: 'ocean-calm',
    name: 'Ocean Calm',
    tags: ['everyday', 'gradient'],
    state: {
      gradient: { space: 'oklab', stops: stops([[0, '#dcebf4'], [0.42, '#bcdcec'], [0.5, '#f6f0e2'], [0.53, '#78b6d2'], [0.75, '#357fa6'], [1, '#1c5779']]) },
      shape: { mode: 'linear', angle: 90, wrap: 'clamp' },
      distort: { warp: 0.03, warpScale: 1, liquid: 0, waves: 0.08, wavesFreq: 6, wavesAngle: 90 },
      effects: { grain: 0.05, glow: 0.15, glowThreshold: 0.7, soft: 0.2, vignette: 0.05 },
      anim: { evolve: 1, drift: 0.1, wavesSpeed: 1 },
    },
    controls: [C.stop(0, 'Sky'), C.stop(2, 'Horizon'), C.stop(3, 'Sea'), C.stop(5, 'Deep sea'), C.num('gradient.stops.2.pos', 'Horizon height', 0.05, 0.95, 0.005), C.num('distort.waves', 'Swell', 0, 0.6), ctl.soft],
  },
  {
    id: 'sunset-glow',
    name: 'Sunset Glow',
    tags: ['everyday', 'gradient'],
    state: {
      gradient: { space: 'oklab', stops: stops([[0, '#2b1a4a'], [0.35, '#773a78'], [0.6, '#e6647a'], [0.78, '#ffa35e'], [0.9, '#ffd28a'], [1, '#fff0c8']]) },
      shape: { mode: 'linear', angle: 90, wrap: 'clamp' },
      distort: { warp: 0.05, warpScale: 0.8, liquid: 0 },
      elements: [{ type: 'sun', style: 'sun', x: 0.5, y: 0.74, size: 0.08, glowSize: 0.5, glow: 0.7, rim: 0, softness: 0.02, color: '#fff5dc', glowColor: '#ff8a4a' }],
      effects: { grain: 0.05, glow: 0.2, glowThreshold: 0.7, vignette: 0.1 },
      anim: { evolve: 1, drift: 0.1 },
    },
    controls: [C.stop(0, 'Dusk'), C.stop(2, 'Pink'), C.stop(3, 'Orange'), C.stop(5, 'Horizon'), C.elColor(0, 'color', 'Sun'), C.el(0, 'y', 'Sun height', 0, 1.2, 0.001), C.el(0, 'size', 'Sun size', 0.01, 0.4, 0.001), C.el(0, 'glow', 'Sun glow', 0, 3)],
  },
  {
    id: 'aurora-night',
    name: 'Aurora Night',
    tags: ['space'],
    state: {
      gradient: { space: 'oklab', stops: stops([[0, '#020611'], [0.44, '#03101f'], [0.51, '#0e6656'], [0.555, '#40f0aa'], [0.6, '#1a8a86'], [0.66, '#35287a'], [0.72, '#050b1a'], [1, '#020611']]) },
      shape: { mode: 'noise', zoom: 1, noiseScale: 0.55, noiseDetail: 2, wrap: 'clamp' },
      distort: { warp: 0.35, warpScale: 0.6, warpDetail: 2, liquid: 0.2, warpStretch: 1.4, warpStretchAngle: 90, seed: 3 },
      glitter: { amount: 0.05, shape: 'dot', size: 0.9, spacing: 38, brightness: 1.2, twinkle: 2, flicker: 0.6, tint: 0 },
      effects: { grain: 0.05, glow: 0.4, glowThreshold: 0.45, vignette: 0.3 },
      anim: { evolve: 1, drift: 0.15 },
    },
    controls: [C.stop(3, 'Aurora'), C.stop(4, 'Aurora edge'), C.stop(5, 'Violet'), C.stops([0, 1, 7], 'Night'), ctl.warp, C.num('distort.warpStretch', 'Curtains', 0, 1.5), C.int('distort.seed', 'Seed', 0, 999), C.num('glitter.amount', 'Stars', 0, 0.4)],
  },
  {
    id: 'starry-night',
    name: 'Starry Night',
    tags: ['everyday', 'space', 'sparkle'],
    state: {
      gradient: { space: 'oklab', stops: stops([[0, '#2c2060'], [0.35, '#17123c'], [0.7, '#0a0a23'], [1, '#040412']]) },
      shape: { mode: 'radial', cx: 0.62, cy: 0.35, zoom: 1.9, wrap: 'clamp' },
      distort: { warp: 0.35, warpScale: 1, warpDetail: 4, liquid: 0.25 },
      glitter: { amount: 0.16, shape: 'star', size: 1.5, spacing: 30, brightness: 2.2, twinkle: 2, flicker: 0.7, tint: 0.2, rays: 0.4 },
      effects: { grain: 0.04, glow: 0.3, glowThreshold: 0.5, vignette: 0.3 },
      anim: { evolve: 1, drift: 0.1 },
    },
    controls: [C.stop(0, 'Nebula'), C.stop(1, 'Violet'), C.stops([2, 3], 'Night'), C.num('glitter.amount', 'Stars', 0, 0.5), C.num('glitter.size', 'Star size', 0.3, 4), ctl.cx, ctl.cy],
  },
  {
    id: 'sparko',
    name: 'Sparko',
    tags: ['sparkle'],
    state: {
      gradient: { space: 'oklab', stops: stops([[0, '#1d130b'], [0.4, '#0b0806'], [1, '#000000']]) },
      shape: { mode: 'radial', cx: 0.5, cy: 1.08, zoom: 2.2, wrap: 'clamp' },
      distort: { warp: 0, liquid: 0 },
      elements: [{ type: 'sparks', x: 0.5, y: 1.02, size: 1.05, count: 150, rise: 0.9, speed: 1, dotSize: 1.1, feather: 0.45, glow: 0.8, flare: 0.25, brightness: 1.3, sway: 0.02, depth: 0.6, haze: 0.3, shrink: 0.45, fade: 0.35, twinkle: 3, flicker: 0.45, seed: 3, color: '#fff2c8', glowColor: '#ff7a1c', accent: '#ffd08a' }],
      effects: { grain: 0.04, glow: 0.35, glowThreshold: 0.4, vignette: 0.3 },
      anim: { evolve: 0, drift: 0 },
    },
    controls: [
      C.elColor(0, 'color', 'Sparks'), C.elColor(0, 'glowColor', 'Fading to'), C.stops([0, 1], 'Background'),
      C.int('elements.0.count', 'Amount', 10, 800), C.el(0, 'dotSize', 'Spark size', 0.1, 4), C.el(0, 'feather', 'Feather', 0, 1),
      C.el(0, 'glow', 'Glow', 0, 3), C.el(0, 'flare', 'Star flare', 0, 1.5), C.el(0, 'brightness', 'Brightness', 0, 5),
      C.el(0, 'rise', 'Rise height', 0.1, 1.6, 0.005), C.el(0, 'haze', 'Bottom glow', 0, 3), C.el(0, 'wind', 'Wind', -1, 1, 0.005),
      C.int('elements.0.speed', 'Speed', 1, 8, { when: onMotion }), C.el(0, 'sway', 'Sway', 0, 0.12, 0.001, { when: onMotion }),
    ],
  },
  {
    id: 'studio-backdrop',
    name: 'Studio Backdrop',
    tags: ['everyday', 'gradient'],
    state: {
      gradient: { space: 'oklab', stops: stops([[0, '#9a9ea2'], [0.35, '#74787d'], [0.7, '#43464a'], [1, '#26282b']]) },
      shape: { mode: 'radial', cx: 0.5, cy: 0.4, zoom: 2, wrap: 'clamp' },
      distort: { warp: 0.05, warpScale: 0.6, liquid: 0 },
      effects: { grain: 0.1, glow: 0, vignette: 0.25 },
      anim: { evolve: 0, drift: 0 },
    },
    controls: [C.stop(0, 'Light'), C.stop(1, 'Backdrop'), C.stops([2, 3], 'Edges'), ctl.cx, ctl.cy, C.num('shape.zoom', 'Light size', 0.3, 5), ctl.vignette, ctl.grain],
  },
  {
    id: 'office-bokeh',
    name: 'Office Bokeh',
    tags: ['everyday', 'dots'],
    state: {
      gradient: { space: 'oklab', stops: stops([[0, '#3a2d24', 0.2, 0.3], [0.4, '#6b5444', 0.78, 0.35], [0.7, '#2b2521', 0.3, 0.82], [1, '#8a6b4d', 0.88, 0.8]]) },
      shape: { mode: 'mesh', meshSoftness: 1.3 },
      distort: { warp: 0.1, warpScale: 0.6, liquid: 0, blur: 0.1 },
      dots: { on: true, layout: 'scatter', shape: 'circle', colorMode: 'solid', color: '#ffd8a0', blend: 'screen', opacity: 0.4, spacing: 150, size: 0.5, sizeVar: 0.8, jitter: 1, density: 0.35, softness: 0.7, scrollX: 1 },
      effects: { grain: 0.06, glow: 0.2, glowThreshold: 0.6, vignette: 0.2 },
      anim: { meshMotion: 0.2, evolve: 0, drift: 0 },
    },
    controls: [C.color('dots.color', 'Lights'), C.stops([0, 2], 'Shadows'), C.stops([1, 3], 'Warm light'), C.num('dots.opacity', 'Lights', 0, 1), C.num('dots.size', 'Light size', 0.05, 1.4, 0.005), C.num('dots.density', 'How many', 0.02, 1), ctl.blur],
  },
  {
    id: 'brand-wall',
    name: 'Brand Wall',
    tags: ['everyday', 'gradient'],
    state: {
      gradient: { space: 'oklab', stops: stops([[0, '#081634'], [0.5, '#16357d'], [1, '#2f6ae0']]) },
      shape: { mode: 'linear', angle: 135, wrap: 'clamp' },
      distort: { warp: 0.1, warpScale: 0.6, liquid: 0 },
      patterns: [{ type: 'lines', color: '#ffffff', blend: 'screen', opacity: 0.05, scale: 26, weight: 0.05, rotation: 45, fade: 0.5 }],
      effects: { grain: 0.04, glow: 0.2, glowThreshold: 0.6, vignette: 0.25 },
      anim: { evolve: 1, drift: 0.1 },
    },
    controls: [C.stop(2, 'Brand color'), C.stop(1, 'Mid'), C.stop(0, 'Dark'), C.num('shape.angle', 'Angle', 0, 360, 1, { unit: '°' }), C.num('patterns.0.opacity', 'Lines', 0, 0.5), ctl.vignette],
  },
  {
    id: 'slide-deck',
    name: 'Slide Deck',
    tags: ['everyday', 'gradient', 'clean'],
    state: {
      gradient: { space: 'oklab', stops: stops([[0, '#ffffff', 0.25, 0.4], [0.4, '#f4f6fb', 0.55, 0.75], [0.75, '#dbe5ff', 0.92, 0.12], [1, '#bccfff', 1.02, -0.02]]) },
      shape: { mode: 'mesh', meshSoftness: 1.7 },
      distort: { warp: 0, liquid: 0 },
      effects: { grain: 0.02, glow: 0, vignette: 0 },
      anim: { meshMotion: 0.2, evolve: 0, drift: 0 },
    },
    controls: [C.stop(3, 'Accent'), C.stop(2, 'Accent light'), C.stops([0, 1], 'Background'), C.num('gradient.stops.3.x', 'Accent X', -0.2, 1.2, 0.005), C.num('gradient.stops.3.y', 'Accent Y', -0.2, 1.2, 0.005), C.num('shape.meshSoftness', 'Softness', 0.5, 3)],
  },
  {
    id: 'snowfall',
    name: 'Snowfall',
    tags: ['everyday', 'dots'],
    state: {
      gradient: { space: 'oklab', stops: stops([[0, '#0d1b31'], [0.55, '#28476a'], [1, '#89adc9']]) },
      shape: { mode: 'linear', angle: 90, wrap: 'clamp' },
      distort: { warp: 0.05, liquid: 0 },
      dots: { on: true, layout: 'scatter', shape: 'circle', colorMode: 'solid', color: '#ffffff', blend: 'screen', opacity: 0.85, spacing: 34, size: 0.14, sizeVar: 0.8, jitter: 1, density: 0.45, softness: 0.45, scrollY: -2, warp: 0.4, warpScale: 1.4 },
      effects: { grain: 0.04, glow: 0.2, glowThreshold: 0.6, vignette: 0.2 },
      anim: { evolve: 0, drift: 0 },
    },
    controls: [C.stop(0, 'Night sky'), C.stop(1, 'Sky'), C.stop(2, 'Horizon'), C.color('dots.color', 'Snow'), C.num('dots.density', 'How much snow', 0.02, 1), C.num('dots.size', 'Flake size', 0.02, 1, 0.005), C.int('dots.scrollY', 'Fall speed', -8, 8, { when: onMotion })],
  },
  {
    id: 'holiday-lights',
    name: 'Holiday Lights',
    tags: ['dots', 'sparkle'],
    state: {
      gradient: { space: 'oklab', stops: stops([[0, '#d6283a', 0.18, 0.3], [0.33, '#f2b544', 0.7, 0.2], [0.66, '#1f8a52', 0.3, 0.78], [1, '#f06a3a', 0.82, 0.75]]) },
      shape: { mode: 'mesh', meshSoftness: 1.2 },
      distort: { warp: 0.2, warpScale: 0.7, liquid: 0.1 },
      dots: { on: true, layout: 'scatter', shape: 'circle', colorMode: 'image', blend: 'normal', opacity: 1, spacing: 90, size: 0.55, sizeVar: 0.7, jitter: 1, density: 0.6, softness: 0.55, matte: 0.93, flicker: 0.35, flickerSpeed: 2 },
      effects: { grain: 0.05, glow: 0.5, glowThreshold: 0.4, vignette: 0.3 },
      anim: { meshMotion: 0.3, evolve: 1, drift: 0 },
    },
    controls: [C.stop(0, 'Red'), C.stop(1, 'Gold'), C.stop(2, 'Green'), C.stop(3, 'Orange'), C.num('dots.size', 'Light size', 0.05, 1.4, 0.005), C.num('dots.density', 'How many', 0.02, 1), C.num('dots.flicker', 'Twinkle', 0, 1, 0.01, { when: onMotion })],
  },
  // ---- Styles: one preset each; their other palettes are its color variations
  styled('blue-sky', 'Blue Sky', 'sky', 'Blue sky', { sky: { scale: 0.5, cover: 0.5, warp: 0.5, wind: 0.35 } }, { tags: ['everyday'] }),
  styled('northern-lights', 'Northern Lights', 'aurora', 'Northern lights', { aurora: { scale: 0.45, fold: 0.6, height: 0.5, stars: 0.6, drift: 0.4 } }, { tags: ['space'], effects: { grain: 0.05, glow: 0.35, glowThreshold: 0.5 } }),
  styled('moonstone-flow', 'Moonstone Flow', 'flow', 'Moonstone', { flow: { scale: 0.5, distortion: 0.6, swirl: 0.1, speed: 1 } }, { shape: { meshSoftness: 1.6 }, anim: { meshMotion: 0.25 } }),
  styled('sunset-pop', 'Sunset Pop', 'retro', 'Sunset pop', { retro: { size: 0.55, softness: 0.6 } }, { anim: { meshMotion: 0.2 }, effects: { grain: 0.28 } }),
  styled('blue-ridge', 'Blue Ridge', 'mist', 'Blue ridge', { mist: { ranges: 5, horizon: 0.42, peaks: 0.55, sharpness: 0.35, haze: 0.6, sun: 0.5, sunX: 0.68, drift: 0.3 } }, { tags: ['everyday'] }),
  styled('garden-wash', 'Garden Wash', 'watercolor', 'Garden', { watercolor: { size: 0.35, wetness: 0.5, pigment: 0.8, speed: 1, edges: 0.5, blooms: 0.3, granulation: 0.3, wash: 'wet', tooth: 0.5, warmth: 0.3 } }, { tags: ['everyday'], effects: { grain: 0.02, glow: 0 }, anim: { meshMotion: 0.15 } }),
  styled('champagne-drape', 'Champagne Drape', 'silk', 'Champagne', { silk: { folds: 0.3, depth: 0.55, drape: 0.4, speed: 1, angle: 20, gather: 0.25, closeup: 0.2, light: -40, lustre: 0.6, highlights: 0.6, weave: 0.15 } }, { tags: ['everyday'] }),
  styled('city-dusk', 'City Dusk', 'skyline', 'Dusk', { skyline: { height: 0.5, density: 0.5, windows: 0.4, twinkle: 1, horizon: 0.7, haze: 0.5, sun: 0.4, sunX: 0.3, water: 0.6, rows: 3, city: 'downtown' } }, { tags: ['everyday'] }),
  // ---- Lumen glass: glass lit from within. Stacked glass pills, reeded glass over glowing circles
  // and nested arches of light (the user's references), and more in the same family.
  {
    id: 'lumen-pill-stack',
    name: 'Pill Stack',
    tags: ['new', 'lumen', 'glass', 'clean'],
    state: {
      gradient: { space: 'oklab', stops: stops([[0, '#000000'], [1, '#020203']]) },
      shape: { mode: 'linear', angle: 90 },
      distort: { warp: 0, liquid: 0 },
      elements: [{ type: 'pills', x: 0.5, y: 0.511, size: 0.376, sweep: 0.08, sweepSpeed: 1 }],
      effects: { grain: 0.03, glow: 0, vignette: 0 },
      anim: { evolve: 0, drift: 0 },
    },
    controls: [
      C.elColor(0, 'color', 'Light'), C.elColor(0, 'accent', 'Glass'), C.el(0, 'count', 'Pills', 1, 12, 1, { integer: true }), C.el(0, 'size', 'Pill width', 0.05, 1.2, 0.001),
      C.el(0, 'height', 'Pill height', 0.1, 1, 0.005), C.el(0, 'step', 'Spacing', 0.3, 2, 0.005), C.el(0, 'lightPos', 'Light reaches', -0.3, 1.3, 0.005), C.el(0, 'slant', 'Light slant', -1, 1),
      C.el(0, 'rim', 'Rims', 0, 3), C.el(0, 'rotation', 'Rotation', -180, 180, 0.5, { unit: '°' }),
    ],
  },
  {
    id: 'lumen-ember-pills',
    name: 'Ember Pills',
    tags: ['new', 'lumen', 'glass'],
    state: {
      gradient: { space: 'oklab', stops: stops([[0, '#000000'], [1, '#030000']]) },
      shape: { mode: 'linear', angle: 90 },
      distort: { warp: 0, liquid: 0 },
      elements: [{
        type: 'pills', x: 0.506, y: 0.506, size: 0.2625, height: 0.41, depth: 0.04, step: 0.84, color: '#ffe3d6', glowColor: '#ff2a12', accent: '#fa2b03',
        core: 0.3, shade: 0.02, pale: 0.9, fall: 0.04, lightPos: 0.39, lightSoft: 0.28, glow: 0.5, glowSize: 0.004, reflections: 0.7, sweep: 0.1, sweepSpeed: 1,
      }],
      effects: { grain: 0.03, glow: 0.18, glowThreshold: 0.55, glowRadius: 0.3, vignette: 0 },
      anim: { evolve: 0, drift: 0 },
    },
    controls: [
      C.elColor(0, 'color', 'Light'), C.elColor(0, 'accent', 'Glass'), C.elColor(0, 'glowColor', 'Glow'), C.el(0, 'count', 'Pills', 1, 12, 1, { integer: true }),
      C.el(0, 'size', 'Pill width', 0.05, 1.2, 0.001), C.el(0, 'step', 'Spacing', 0.3, 2, 0.005), C.el(0, 'lightPos', 'Light reaches', -0.3, 1.3, 0.005), C.el(0, 'pale', 'Paler top', 0, 1),
      C.el(0, 'glow', 'Glow', 0, 3), ctl.glow,
    ],
  },
  {
    id: 'lumen-violet-reeds',
    name: 'Violet Reeds',
    tags: ['new', 'lumen', 'glass'],
    state: {
      gradient: { space: 'oklab', stops: stops([[0, '#0c0112'], [1, '#16071f']]) },
      shape: { mode: 'linear', angle: 90 },
      distort: { warp: 0, liquid: 0 },
      // Laid out on a 1:2 phone frame, like the reference, and kept centred on wider canvases.
      objectFrame: 0.5,
      elements: [
        violetRing(0.06, 0.584, 0.296, { floatY: 0.006 }),
        violetRing(0.9, 0.039, 0.357, { floatX: 0.008 }),
        violetRing(0.92, 0.5165, 0.1035, { floatY: 0.012 }),
        violetRing(1.032, 0.877, 0.257, { floatX: 0.006 }),
        violetRing(0.198, 1.033, 0.15),
        violetRing(0.06, -0.15, 0.15, { outer: 0.08, outerGlow: 0.8 }),
      ],
      // Wide reeds that magnify a slice of what is behind them, seen a little from one side.
      glass: { style: 'reeded', strength: 0.55, count: 24, angle: 0, curve: 1.2, tilt: 0.35, light: 0.18, shadow: 0.3, wave: 0.1, slideSpeed: 1, sway: 0.03, swayCycles: 1 },
      effects: { grain: 0.04, glow: 0.2, glowThreshold: 0.45, vignette: 0 },
      anim: { evolve: 0, drift: 0 },
    },
    controls: reedControls(6),
  },
  {
    id: 'lumen-steel-reeds',
    name: 'Steel Reeds',
    tags: ['new', 'lumen', 'glass'],
    state: {
      gradient: { space: 'oklab', stops: stops([[0, '#020a14'], [1, '#06111d']]) },
      shape: { mode: 'linear', angle: 90 },
      distort: { warp: 0, liquid: 0 },
      objectFrame: 0.571,
      elements: [
        steelRing(0.072, 0.162, 0.339, { floatY: 0.006 }),
        steelRing(-0.346, 0.18, 0.308, { floatX: 0.008 }),
        steelRing(0.883, 0.838, 0.3375, { squash: 1.47, floatY: 0.008 }),
        steelRing(1.073, 0.892, 0.14, { squash: 2.44, floatX: 0.01 }),
        steelRing(0.448, 0.97, 0.089, { squash: 4.87 }),
      ],
      glass: { style: 'reeded', strength: 0.55, count: 21, angle: 0, curve: 1.2, tilt: 0.35, light: 0.18, shadow: 0.3, wave: 0.1, slideSpeed: 1, sway: 0.03, swayCycles: 1 },
      effects: { grain: 0.04, glow: 0.2, glowThreshold: 0.45, vignette: 0 },
      anim: { evolve: 0, drift: 0 },
    },
    controls: reedControls(5),
  },
  {
    id: 'lumen-blue-arches',
    name: 'Blue Arches',
    tags: ['new', 'lumen', 'neon', 'rings'],
    state: {
      gradient: { space: 'oklab', stops: stops([[0, '#000006'], [1, '#0a1430']]) },
      shape: { mode: 'linear', angle: 90 },
      distort: { warp: 0, liquid: 0 },
      elements: [{
        type: 'rings', x: 0.5, y: 0.78, size: 0.631, count: 12, gap: 0.129, shrink: 0.14, squash: 1, arc: 1, width: 0.0013,
        inner: 0.012, outer: 0.011, innerGlow: 1.8, outerGlow: 1.3, line: 1.6, brightness: 1, ramp: 0.6, ends: 1.3, warm: 0.9, flow: 1,
        color: '#e6fbff', glowColor: '#0a62ee', accent: '#f4f4ff',
      }],
      effects: { grain: 0.03, glow: 0.2, glowThreshold: 0.55, vignette: 0 },
      anim: { evolve: 0, drift: 0 },
    },
    controls: [
      C.elColor(0, 'color', 'Lines'), C.elColor(0, 'glowColor', 'Glow'), C.elColor(0, 'accent', 'Ends'), C.el(0, 'count', 'Arches', 1, 24, 1, { integer: true }),
      C.el(0, 'gap', 'Spacing', 0.01, 0.4, 0.001), C.el(0, 'shrink', 'Shrink', 0, 0.6, 0.005), C.el(0, 'y', 'Height', -0.5, 1.5, 0.001), C.el(0, 'size', 'Size', 0.05, 2, 0.001),
      C.el(0, 'innerGlow', 'Glow', 0, 3), C.el(0, 'ends', 'Bright ends', 0, 3), C.el(0, 'flow', 'Flow', -6, 6, 1, { integer: true, when: onMotion }),
    ],
  },
  {
    id: 'lumen-halo-tunnel',
    name: 'Halo Tunnel',
    tags: ['new', 'lumen', 'neon', 'rings'],
    state: {
      gradient: { space: 'oklab', stops: stops([[0, '#06121a', 0.5, 0.5], [1, '#000000', 0.5, 0.5]]) },
      shape: { mode: 'radial', cx: 0.5, cy: 0.5, zoom: 1.2 },
      distort: { warp: 0, liquid: 0 },
      elements: [{
        type: 'rings', x: 0.5, y: 0.5, size: 0.95, count: 16, gap: 0.058, squash: 1, nest: 0, arc: 1, width: 0.0012,
        inner: 0.014, outer: 0.009, innerGlow: 1.0, outerGlow: 0.6, line: 1.3, brightness: 0.9, ramp: 0.85, ends: 0.5, warm: 0.6, flow: 2,
        color: '#e9fffb', glowColor: '#0fa3b8', accent: '#7f6bff',
      }],
      effects: { grain: 0.03, glow: 0.3, glowThreshold: 0.5, vignette: 0.25 },
      anim: { evolve: 0, drift: 0 },
    },
    controls: [
      C.elColor(0, 'color', 'Lines'), C.elColor(0, 'glowColor', 'Glow'), C.elColor(0, 'accent', 'Lower color'), C.el(0, 'count', 'Rings', 1, 24, 1, { integer: true }),
      C.el(0, 'gap', 'Gap', 0.01, 0.4, 0.001), C.el(0, 'squash', 'Squash', 0.2, 3), C.el(0, 'innerGlow', 'Glow', 0, 3), C.el(0, 'flow', 'Flow', -6, 6, 1, { integer: true, when: onMotion }),
    ],
  },
  {
    id: 'lumen-amber-arches',
    name: 'Amber Arches',
    tags: ['new', 'lumen', 'rings'],
    state: {
      gradient: { space: 'oklab', stops: stops([[0, '#050200'], [1, '#1c0d03']]) },
      shape: { mode: 'linear', angle: 90 },
      distort: { warp: 0, liquid: 0 },
      elements: [{
        type: 'rings', x: 0.5, y: 0.86, size: 0.7, count: 10, gap: 0.12, shrink: 0.12, squash: 1.2, arc: 1, width: 0.0015,
        inner: 0.02, outer: 0.012, innerGlow: 1.4, outerGlow: 0.9, line: 1.4, brightness: 1, ramp: 0.7, ends: 1, warm: 0.8, flow: 1,
        color: '#fff4dc', glowColor: '#e0660f', accent: '#ffd38a',
      }],
      effects: { grain: 0.03, glow: 0.25, glowThreshold: 0.55, vignette: 0.1 },
      texture: { type: 'paper', amount: 0.45, marks: 'both', tint: 0 },
      anim: { evolve: 0, drift: 0 },
    },
    controls: [
      C.elColor(0, 'color', 'Lines'), C.elColor(0, 'glowColor', 'Glow'), C.elColor(0, 'accent', 'Ends'), C.el(0, 'count', 'Arches', 1, 24, 1, { integer: true }),
      C.el(0, 'gap', 'Gap', 0.01, 0.4, 0.001), C.el(0, 'squash', 'Tall', 0.2, 3), C.el(0, 'innerGlow', 'Glow', 0, 3), C.num('texture.amount', 'Paper', 0, 1),
    ],
  },
  {
    id: 'lumen-mint-pills',
    name: 'Mint Pills',
    tags: ['new', 'lumen', 'glass', 'clean'],
    state: {
      gradient: { space: 'oklab', stops: stops([[0, '#010605', 0.5, 0.3], [1, '#000000', 0.5, 0.8]]) },
      shape: { mode: 'radial', cx: 0.5, cy: 0.45, zoom: 1.3 },
      distort: { warp: 0, liquid: 0 },
      elements: [{
        type: 'pills', x: 0.5, y: 0.5, size: 0.3, count: 5, height: 0.42, depth: 0.04, step: 0.86, taper: -0.06, color: '#e9fff6', glowColor: '#3dffc4', accent: '#18c793',
        core: 0.35, shade: 0.015, pale: 0.6, lightPos: 0.45, lightSoft: 0.3, slant: 0.3, glow: 0.35, glowSize: 0.006, reflections: 0.6, sweep: 0.25, sweepSpeed: 1, sway: 0.01, swaySpeed: 1,
      }],
      effects: { grain: 0.03, glow: 0.3, glowThreshold: 0.5, vignette: 0.1 },
      anim: { evolve: 0, drift: 0 },
    },
    controls: [
      C.elColor(0, 'color', 'Light'), C.elColor(0, 'accent', 'Glass'), C.elColor(0, 'glowColor', 'Glow'), C.el(0, 'count', 'Pills', 1, 12, 1, { integer: true }),
      C.el(0, 'size', 'Pill width', 0.05, 1.2, 0.001), C.el(0, 'step', 'Spacing', 0.3, 2, 0.005), C.el(0, 'sweep', 'Light sweep', 0, 1.5, 0.01, { when: onMotion }), C.el(0, 'sway', 'Sway', 0, 0.2, 0.001, { when: onMotion }),
    ],
  },
  {
    id: 'lumen-frost-columns',
    name: 'Frost Columns',
    tags: ['new', 'lumen', 'glass', 'clean'],
    state: {
      gradient: { space: 'oklab', stops: stops([[0, '#020611'], [1, '#0a1530']]) },
      shape: { mode: 'linear', angle: 90 },
      distort: { warp: 0, liquid: 0 },
      elements: [{
        type: 'pills', x: 0.5, y: 0.5, size: 0.62, count: 6, height: 0.19, depth: 0.02, shelf: 0.22, step: 0.92, taper: 0, rotation: 90, color: '#d9e8ff', glowColor: '#8fbcff', accent: '#3d5f9c',
        core: 0.4, lightPos: 0.38, lightSoft: 0.3, slant: 0.25, glow: 0.2, glowSize: 0.006, reflections: 0.4, sweep: 0.15, sweepSpeed: 1,
      }],
      effects: { grain: 0.03, glow: 0.25, glowThreshold: 0.55, vignette: 0.15 },
      anim: { evolve: 0, drift: 0 },
    },
    controls: [
      C.elColor(0, 'color', 'Light'), C.elColor(0, 'accent', 'Glass'), C.elColor(0, 'glowColor', 'Glow'), C.el(0, 'count', 'Columns', 1, 12, 1, { integer: true }),
      C.el(0, 'size', 'Height', 0.05, 1.2, 0.001), C.el(0, 'step', 'Spacing', 0.3, 2, 0.005), C.el(0, 'rotation', 'Rotation', -180, 180, 0.5, { unit: '°' }), C.el(0, 'sweep', 'Light sweep', 0, 1.5, 0.01, { when: onMotion }),
    ],
  },
  {
    id: 'lumen-rose-reeds',
    name: 'Rose Reeds',
    tags: ['new', 'lumen', 'glass'],
    state: {
      gradient: { space: 'oklab', stops: stops([[0, '#12030a'], [1, '#22070f']]) },
      shape: { mode: 'linear', angle: 90 },
      distort: { warp: 0, liquid: 0 },
      elements: [
        { type: 'rings', x: 0.3, y: 1.05, size: 0.55, count: 1, width: 0.0016, inner: 0.05, outer: 0.008, innerGlow: 1.4, outerGlow: 0.6, line: 1.1, color: '#fff0ea', glowColor: '#ff6f86', floatX: 0.02 },
        { type: 'rings', x: 0.75, y: -0.05, size: 0.45, count: 1, width: 0.0016, inner: 0.05, outer: 0.008, innerGlow: 1.4, outerGlow: 0.6, line: 1.1, color: '#fff0ea', glowColor: '#ffa06a', floatY: 0.015 },
        { type: 'rings', x: 0.12, y: 0.3, size: 0.1, count: 1, width: 0.0016, inner: 0.03, outer: 0.008, innerGlow: 1.4, outerGlow: 0.6, line: 1.1, color: '#fff0ea', glowColor: '#ff6f86', floatX: 0.03 },
      ],
      glass: { style: 'reeded', strength: 4, count: 18, angle: 0, curve: 1.0, light: 0.2, shadow: 0.3, wave: 0.15, irregular: 0.4, slideSpeed: 1, sway: 0.02 },
      effects: { grain: 0.04, glow: 0.3, glowThreshold: 0.45, vignette: 0.05 },
      anim: { evolve: 0, drift: 0 },
    },
    controls: [
      C.colors(['elements.0.glowColor', 'elements.2.glowColor'], 'Rose'), C.elColor(1, 'glowColor', 'Peach'), C.colors(['elements.0.color', 'elements.1.color', 'elements.2.color'], 'Light'),
      C.stops([0, 1], 'Background'), C.int('glass.count', 'Reeds', 2, 80), C.num('glass.strength', 'Stretch', 0, 8), C.num('glass.tilt', 'View angle', -1, 1), C.num('glass.wave', 'Slide', 0, 1.5),
      ...reedMotion,
    ],
  },
  {
    id: 'lumen-noir-reeds',
    name: 'Noir Reeds',
    tags: ['new', 'lumen', 'glass'],
    state: {
      gradient: { space: 'oklab', stops: stops([[0, '#020202'], [1, '#0b0b0b']]) },
      shape: { mode: 'linear', angle: 90 },
      distort: { warp: 0, liquid: 0 },
      elements: [
        { type: 'rings', x: 0.6, y: 1.1, size: 0.62, count: 1, width: 0.0016, inner: 0.07, outer: 0.008, innerGlow: 1.3, outerGlow: 0.5, line: 1.1, color: '#ffffff', glowColor: '#9a9a9a', floatY: 0.015 },
        { type: 'rings', x: 0.3, y: -0.1, size: 0.5, count: 1, width: 0.0016, inner: 0.07, outer: 0.008, innerGlow: 1.3, outerGlow: 0.5, line: 1.1, color: '#ffffff', glowColor: '#9a9a9a', floatX: 0.02 },
      ],
      glass: { style: 'reeded', strength: 4, count: 18, angle: 0, curve: 1.0, light: 0.25, shadow: 0.35, drift: 1, sway: 0.015 },
      effects: { grain: 0.06, glow: 0.2, glowThreshold: 0.5, vignette: 0.2 },
      texture: { type: 'film', amount: 0.6, marks: 'light', flicker: 12, shake: 0.3 },
      anim: { evolve: 0, drift: 0 },
    },
    controls: [
      C.colors(['elements.0.glowColor', 'elements.1.glowColor'], 'Glow'), C.colors(['elements.0.color', 'elements.1.color'], 'Light'), C.int('glass.count', 'Reeds', 2, 80),
      C.num('glass.strength', 'Stretch', 0, 8), C.num('glass.tilt', 'View angle', -1, 1), C.num('texture.amount', 'Film', 0, 1),
      ...reedMotion,
      C.num('texture.flicker', 'Film flicker', 0, 24, 1, { integer: true, when: onMotion }),
    ],
  },
  {
    id: 'lumen-clay-arches',
    name: 'Clay Arches',
    tags: ['new', 'lumen', 'everyday'],
    state: {
      gradient: { space: 'oklab', stops: stops([[0, '#3a1d14'], [1, '#7a3b26']]) },
      shape: { mode: 'linear', angle: 90 },
      distort: { warp: 0, liquid: 0 },
      elements: [{
        type: 'rings', x: 0.5, y: 0.95, size: 0.75, count: 7, gap: 0.12, squash: 1.1, nest: 1, arc: 1, width: 0.0018,
        inner: 0.03, outer: 0.006, innerGlow: 0.45, outerGlow: 0.2, line: 1.1, brightness: 0.9, ramp: 0.3, ends: 0, warm: 0,
        color: '#ffe5cf', glowColor: '#d9714a', accent: '#ffd8b8',
      }],
      effects: { grain: 0.02, glow: 0, vignette: 0.1 },
      texture: { type: 'crumpled', amount: 0.22, marks: 'light', tint: 0, scale: 1.4 },
      anim: { evolve: 0, drift: 0 },
    },
    controls: [
      C.stops([0, 1], 'Clay'), C.elColor(0, 'color', 'Lines'), C.elColor(0, 'glowColor', 'Glow'), C.el(0, 'count', 'Arches', 1, 24, 1, { integer: true }),
      C.el(0, 'gap', 'Gap', 0.01, 0.4, 0.001), C.el(0, 'nest', 'Nest', 0, 1), C.num('texture.amount', 'Crumple', 0, 1),
    ],
  },
  // ---- Light & particles, from the user's references: blue beams crossing in grainy light, a
  // ring of twisting light strands, a violet wave of fine strands, a stippled planet on crosshairs
  // and a ring of grain. Portrait ones keep their layout on wide canvases (objectFrame).
  {
    id: 'blue-crossing',
    name: 'Blue Crossing',
    tags: ['new', 'light'],
    state: {
      gradient: { space: 'oklab', stops: [{ pos: 0, color: '#081a42', x: 0.5, y: 0.5 }, { pos: 0.22, color: '#010614', x: 0.5, y: 0.5 }, { pos: 1, color: '#000000', x: 0.5, y: 0.5 }] },
      shape: { mode: 'radial', cx: 0.47, cy: 0.56, zoom: 1 },
      distort: { warp: 0, liquid: 0, blur: 0.3 },
      objectFrame: 0.5627,
      elements: [
        // A wide soft fan rising to the upper left, then the main beam (a curve through the crossing)
        // and a thinner one to the right, all blurred into soft light; a warm glow where they cross.
        { type: 'line', x: 0, y: 0, size: 0.01, core: 1, points: [[0.44, 0.555], [0.36, 0.4], [0.28, 0.2], [0.2, -0.05]], glow: 0.02, rimWidth: 0.04, haze: 0.25, hazeSide: -1, hazeFalloff: 1, reach: 0.6,
          peak: 0, fadeIn: 0.05, fadeOut: 0.9, intensity: 0.45, rimAmount: 0.5, hazeAmount: 0.5, sway: 0.012, swaySpeed: 1, color: '#a9c8ff', rimColor: '#3f7fec', hazeColor: '#1747b0' },
        { type: 'line', x: 0, y: 0, size: 0.004, core: 1, points: [[-1.3, 0.88], [-0.05, 0.66], [0.2, 0.61], [0.42, 0.55], [0.56, 0.38], [0.66, 0.12], [0.72, -0.05]], glow: 0.02, rimWidth: 0.02, haze: 0.12, hazeSide: -1, hazeFalloff: 1, reach: 0.6,
          peak: 0.72, fadeIn: 0.74, fadeOut: 0.4, intensity: 1, rimAmount: 0.6, hazeAmount: 0.5, sway: 0.008, swaySpeed: 1, peakSwing: 0.04, color: '#eaf3ff', rimColor: '#4a8cff', hazeColor: '#1b56d0' },
        { type: 'line', x: 0, y: 0, size: 0.003, core: 1, points: [[0.4, 0.57], [0.6, 0.47], [0.8, 0.4], [1.05, 0.33], [2.2, 0.08]], glow: 0.02, rimWidth: 0.015, haze: 0.1, hazeSide: 1, hazeFalloff: 1, reach: 0.6,
          peak: 0.04, fadeIn: 0.08, fadeOut: 0.97, intensity: 0.8, rimAmount: 0.6, hazeAmount: 0.4, sway: 0.014, swaySpeed: 1, color: '#eaf3ff', rimColor: '#4a8cff', hazeColor: '#1b56d0' },
        { type: 'sun', x: 0.44, y: 0.555, size: 0.004, style: 'sun', glowSize: 0.08, glow: 0.55, softness: 0.01, rim: 0, pulse: 0.15, color: '#fff1e2', glowColor: '#ffc59a', rimColor: '#ffffff' },
      ],
      effects: { grain: 0.14, grainFps: 12, glow: 0.35, glowThreshold: 0.5, vignette: 0.3 },
      anim: { evolve: 0, drift: 0, duration: 12 },
    },
    controls: [
      C.colors(['elements.1.rimColor', 'elements.2.rimColor', 'elements.0.rimColor'], 'Beams'), C.colors(['elements.0.hazeColor', 'elements.1.hazeColor', 'elements.2.hazeColor'], 'Haze'),
      C.elColor(3, 'glowColor', 'Crossing'), C.stops([0, 1], 'Background'), C.num('distort.blur', 'Softness', 0, 1), C.num('effects.grain', 'Grain', 0, 0.5, 0.005),
      C.el(1, 'intensity', 'Main beam', 0, 3), C.el(0, 'intensity', 'Fan', 0, 3), C.el(1, 'sway', 'Sway', 0, 0.1, 0.001, { when: onMotion }), ctl.speed,
    ],
  },
  {
    id: 'ribbon-halo',
    name: 'Ribbon Halo',
    tags: ['new', 'rings'],
    state: {
      gradient: { space: 'oklab', stops: [{ pos: 0, color: '#06073a', x: 0.5, y: 0.5 }, { pos: 0.6, color: '#020214', x: 0.5, y: 0.5 }, { pos: 1, color: '#000000', x: 0.5, y: 0.5 }] },
      shape: { mode: 'radial', cx: 0.5, cy: 0.5, zoom: 1 },
      distort: { warp: 0, liquid: 0 },
      // An open white core ring, and around it a twisting band of see-through strands, shifted to
      // one side like a tube seen at an angle. Neither closes: each winds a little outward, its ends
      // fraying, and they turn at different speeds while the particles orbit and twinkle.
      elements: [
        { type: 'ribbon', x: 0.5, y: 0.5, size: 0.2, mode: 'ring', strands: 28, spread: 0.04, twist: 2, width: 0.0018, wobble: 0.05, wobbleCount: 3, haze: 0.3, hazeSize: 0.06,
          offset: 0.13, offsetAngle: 45, brightness: 0.25, depth: 0.6, wander: 0.4, dust: 0.9, flow: 2, waveSpeed: 2, spin: 1,
          arc: 0.68, spiral: 0.3, fray: 1, orbit: 1, twinkle: 0.6, color: '#e8e8ff', glowColor: '#5a5aff', accent: '#2e24d8' },
        { type: 'ribbon', x: 0.5, y: 0.5, size: 0.2, mode: 'ring', strands: 3, spread: 0.003, twist: 2, width: 0.0035, wobble: 0.03, wobbleCount: 3, haze: 0.45, hazeSize: 0.03,
          offset: 0, brightness: 0.75, depth: 0, wander: 0.2, dust: 0, flow: 2, waveSpeed: 2, spin: 2,
          arc: 0.78, gapAngle: 180, spiral: 0.15, color: '#ffffff', glowColor: '#d6d6ff', accent: '#3c34e6' },
      ],
      effects: { grain: 0, glow: 0.25, glowThreshold: 0.5, glowRadius: 0.5, vignette: 0 },
      anim: { evolve: 0, drift: 0, duration: 10 },
    },
    controls: ribbonHaloControls,
  },
  {
    id: 'violet-strands',
    name: 'Violet Strands',
    tags: ['new', 'light'],
    state: {
      gradient: { space: 'oklab', stops: stops([[0, '#000000'], [1, '#000000']]) },
      shape: { mode: 'linear', angle: 90 },
      distort: { warp: 0, liquid: 0 },
      elements: [
        { type: 'ribbon', x: 0.5, y: 0.5, size: 0.85, mode: 'wave', strands: 44, spread: 0.12, twist: 0.6, phase: 30, width: 0.0012, wave: 0.04, waves: 1.3, haze: 0.28, hazeSize: 0.04,
          brightness: 0.13, depth: 0.6, fade: 0.95, wander: 0.2, dots: 0, dotCount: 900, flow: 1, waveSpeed: 1, color: '#cdb0ff', glowColor: '#8f5cf5', accent: '#5a22d6' },
        { type: 'ribbon', x: 0.5, y: 0.53, size: 0.85, mode: 'wave', strands: 44, spread: 0.08, twist: 0.9, phase: 160, width: 0.0012, wave: 0.05, waves: 1.1, haze: 0.12, hazeSize: 0.04,
          brightness: 0.09, depth: 0.6, fade: 0.95, wander: 0.2, dots: 0, dotCount: 900, flow: -1, waveSpeed: 1, color: '#cdb0ff', glowColor: '#8f5cf5', accent: '#5a22d6' },
      ],
      effects: { grain: 0.015, glow: 0.5, glowThreshold: 0.35, glowRadius: 0.6, vignette: 0 },
      anim: { evolve: 0, drift: 0, duration: 12 },
    },
    controls: [
      C.colors(['elements.0.color', 'elements.1.color'], 'Light'), C.colors(['elements.0.glowColor', 'elements.1.glowColor'], 'Strands'), C.colors(['elements.0.accent', 'elements.1.accent'], 'Haze'),
      C.el(0, 'spread', 'Thickness', 0, 0.4, 0.001), C.el(0, 'wave', 'Wave height', 0, 0.3, 0.001), C.el(0, 'twist', 'Twists', 0, 4, 0.05), C.el(0, 'strands', 'Strands', 1, 48, 1, { integer: true }),
      C.el(0, 'dots', 'Particles', 0, 1), C.num('effects.glow', 'Glow', 0, 2), C.el(0, 'waveSpeed', 'Wave motion', -4, 4, 1, { integer: true, when: onMotion }), ctl.speed,
    ],
  },
  {
    id: 'stipple-planet',
    name: 'Stipple Planet',
    tags: ['new', 'space', 'dots'],
    state: {
      gradient: { space: 'oklab', stops: stops([[0, '#070b0f'], [1, '#030507']]) },
      shape: { mode: 'radial', cx: 0.5, cy: 0.5, zoom: 1 },
      distort: { warp: 0, liquid: 0 },
      objectFrame: 0.8,
      elements: [{ type: 'planet', x: 0.505, y: 0.505, size: 0.325, style: 'plain', lightAngle: -135, lightSide: 0.62, rim: 0.9, atmosphere: 0.3, gloss: 0, tilt: 0, pulse: 0.02,
        color: '#aaa696', shadowColor: '#000000', rimColor: '#ffffff' }],
      // Crosshair lines through the middle, long enough for any canvas.
      shapes: [
        { kind: 'line', x: 0.5, y: 0.5, w: 1.2, rotation: 90, width: 1.2, color: '#c9ced6', opacity: 0.55, glow: 0 },
        { kind: 'line', x: 0.5, y: 0.5, w: 4, rotation: 0, width: 1.2, color: '#c9ced6', opacity: 0.55, glow: 0 },
      ],
      effects: { grain: 0.03, glow: 0.2, glowThreshold: 0.6, stipple: 0.9, stippleSize: 1, stippleContrast: 0.7, grainFps: 8, vignette: 0.2 },
      anim: { evolve: 0, drift: 0, duration: 10 },
    },
    controls: [
      C.elColor(0, 'color', 'Lit side'), C.elColor(0, 'rimColor', 'Rim'), C.stops([0, 1], 'Background'), C.colors(['shapes.0.color', 'shapes.1.color'], 'Crosshair'),
      C.el(0, 'size', 'Size', 0.05, 0.6, 0.001), C.el(0, 'lightAngle', 'Light from', -180, 180, 1, { unit: '°' }), C.el(0, 'atmosphere', 'Dust halo', 0, 2),
      C.num('effects.stipple', 'Stipple', 0, 1), C.num('effects.stippleContrast', 'Contrast', 0, 1), C.num('shapes.0.opacity', 'Crosshair', 0, 1),
      C.int('effects.grainFps', 'Speck flicker', 1, 30, { when: onMotion, unit: 'fps' }),
    ],
  },
  {
    id: 'grain-ring',
    name: 'Grain Ring',
    tags: ['new', 'dots', 'clean', 'rings'],
    state: {
      gradient: { space: 'oklab', stops: stops([[0, '#000000'], [1, '#000000']]) },
      shape: { mode: 'linear', angle: 90 },
      distort: { warp: 0, liquid: 0 },
      objectFrame: 0.707,
      // Seven soft rings close together make one broad band; the light gathers at the top (ends),
      // and spin carries it slowly around.
      elements: [{ type: 'rings', x: 0.5, y: 0.475, size: 0.275, count: 7, gap: 0.06, arc: 1, arcAngle: 90, width: 0.0001, line: 0, inner: 0.02, outer: 0.02, innerGlow: 0.23, outerGlow: 0.23,
        brightness: 1, ramp: 0, ends: 3, warm: 0, spin: 1, color: '#ffffff', glowColor: '#9a9a9a', accent: '#ffffff' }],
      effects: { grain: 0, glow: 0, stipple: 1, stippleSize: 1.3, stippleContrast: 0.45, grainFps: 10, vignette: 0 },
      anim: { evolve: 0, drift: 0, duration: 12 },
    },
    controls: [
      C.elColor(0, 'glowColor', 'Grain'), C.stops([0, 1], 'Background'), C.el(0, 'size', 'Size', 0.05, 0.6, 0.001), C.el(0, 'gap', 'Band width', 0.01, 0.15, 0.001),
      C.el(0, 'ends', 'Lit top', 0, 4), C.num('effects.stippleSize', 'Grain size', 0.5, 6, 0.1), C.num('effects.stippleContrast', 'Contrast', 0, 1),
      C.el(0, 'spin', 'Light turns', -4, 4, 1, { integer: true, when: onMotion }), C.int('effects.grainFps', 'Grain flicker', 1, 30, { when: onMotion, unit: 'fps' }),
    ],
  },
  {
    id: 'aqua-strands',
    name: 'Aqua Strands',
    tags: ['new', 'light'],
    state: {
      gradient: { space: 'oklab', stops: stops([[0, '#000a0d'], [1, '#00161c']]) },
      shape: { mode: 'linear', angle: 90 },
      distort: { warp: 0, liquid: 0 },
      elements: [
        { type: 'ribbon', x: 0.5, y: 0.52, size: 0.9, mode: 'wave', strands: 40, spread: 0.1, twist: 1.1, phase: -20, width: 0.0011, wave: 0.07, waves: 1.6, haze: 0.25, hazeSize: 0.05,
          brightness: 0.14, depth: 0.7, fade: 0.9, wander: 0.3, dots: 0.3, dotCount: 700, flow: 1, waveSpeed: 1, color: '#d9fff8', glowColor: '#2fd6c2', accent: '#06657a' },
      ],
      effects: { grain: 0.015, glow: 0.5, glowThreshold: 0.35, glowRadius: 0.6, vignette: 0.2 },
      anim: { evolve: 0, drift: 0, duration: 12 },
    },
    controls: [
      C.elColor(0, 'color', 'Light'), C.elColor(0, 'glowColor', 'Strands'), C.elColor(0, 'accent', 'Haze'), C.stops([0, 1], 'Background'),
      C.el(0, 'spread', 'Thickness', 0, 0.4, 0.001), C.el(0, 'twist', 'Twists', 0, 4, 0.05), C.el(0, 'dots', 'Particles', 0, 1), C.el(0, 'waveSpeed', 'Wave motion', -4, 4, 1, { integer: true, when: onMotion }), ctl.speed,
    ],
  },
  {
    id: 'ember-halo',
    name: 'Ember Halo',
    tags: ['new', 'rings'],
    state: {
      gradient: { space: 'oklab', stops: [{ pos: 0, color: '#2a0c02', x: 0.5, y: 0.5 }, { pos: 0.6, color: '#0d0300', x: 0.5, y: 0.5 }, { pos: 1, color: '#000000', x: 0.5, y: 0.5 }] },
      shape: { mode: 'radial', cx: 0.5, cy: 0.5, zoom: 1 },
      distort: { warp: 0, liquid: 0 },
      elements: [
        { type: 'ribbon', x: 0.5, y: 0.5, size: 0.21, mode: 'ring', strands: 28, spread: 0.04, twist: 3, width: 0.0018, wobble: 0.05, wobbleCount: 4, haze: 0.3, hazeSize: 0.06,
          offset: 0.12, offsetAngle: -120, brightness: 0.25, depth: 0.6, wander: 0.5, dust: 0.9, flow: -2, waveSpeed: 2, spin: -1,
          arc: 0.7, gapAngle: 90, spiral: -0.3, fray: 1, orbit: -1, twinkle: 0.7, color: '#fff3dc', glowColor: '#ff7a1a', accent: '#b8400a' },
        { type: 'ribbon', x: 0.5, y: 0.5, size: 0.21, mode: 'ring', strands: 3, spread: 0.003, twist: 3, width: 0.0035, wobble: 0.03, wobbleCount: 4, haze: 0.45, hazeSize: 0.03,
          offset: 0, brightness: 0.75, depth: 0, wander: 0.2, dust: 0, flow: -2, waveSpeed: 2, spin: -2,
          arc: 0.8, gapAngle: 270, spiral: -0.15, color: '#fff3dc', glowColor: '#ffd2a0', accent: '#b8400a' },
      ],
      effects: { grain: 0, glow: 0.3, glowThreshold: 0.45, glowRadius: 0.5, vignette: 0.1 },
      anim: { evolve: 0, drift: 0, duration: 10 },
    },
    controls: ribbonHaloControls,
  },
  // ---- Crimson Haze: the user's red, black and white long-exposure grid (eight looks, four of them
  // on a CRT screen).
  {
    id: 'crimson-haze',
    name: 'Crimson Haze',
    tags: ['new', 'crimson', 'film', 'gradient'],
    state: crimsonHaze(CRIMSON.CRIMSON_HAZE, { angle: 130, seed: 4, stretch: 0.6 }),
    controls: crimsonControls(CRIMSON.CRIMSON_HAZE),
  },
  {
    id: 'red-shutter',
    name: 'Red Shutter',
    tags: ['new', 'crimson', 'film', 'gradient'],
    state: crimsonHaze(CRIMSON.RED_SHUTTER, { angle: 40, seed: 19, stretch: 0.6 }),
    controls: crimsonControls(CRIMSON.RED_SHUTTER),
  },
  {
    id: 'pink-static',
    name: 'Pink Static',
    tags: ['new', 'crimson', 'film', 'gradient'],
    state: crimsonHaze(CRIMSON.PINK_STATIC, { angle: 150, seed: 23, crt: { crt: 0.75, crtMask: 'dots', crtMoire: 0.35 } }),
    controls: crimsonControls(CRIMSON.PINK_STATIC),
  },
  {
    id: 'signal-flare',
    name: 'Signal Flare',
    tags: ['new', 'crimson', 'film', 'gradient'],
    state: crimsonHaze(CRIMSON.SIGNAL_FLARE, { angle: 20, seed: 37, crt: { crt: 0.75, crtMask: 'grille', crtScan: 0.25 } }),
    controls: crimsonControls(CRIMSON.SIGNAL_FLARE),
  },
  {
    id: 'cold-burn',
    name: 'Cold Burn',
    tags: ['new', 'crimson', 'film', 'gradient'],
    state: crimsonHaze(CRIMSON.COLD_BURN, { angle: 140, seed: 7, stretch: 0.6 }),
    controls: crimsonControls(CRIMSON.COLD_BURN),
  },
  {
    id: 'blush-exposure',
    name: 'Blush Exposure',
    tags: ['new', 'crimson', 'film', 'gradient'],
    state: crimsonHaze(CRIMSON.BLUSH_EXPOSURE, { angle: 35, seed: 52, stretch: 0.6, soft: 2.6 }),
    controls: crimsonControls(CRIMSON.BLUSH_EXPOSURE),
  },
  {
    id: 'night-transmission',
    name: 'Night Transmission',
    tags: ['new', 'crimson', 'film', 'gradient'],
    state: crimsonHaze(CRIMSON.NIGHT_TRANSMISSION, { angle: 165, seed: 61, stretch: 0.55, crt: { crt: 0.85, crtMask: 'slot', crtScan: 0.45, crtCurve: 0.35, crtRoll: 0.4 } }),
    controls: crimsonControls(CRIMSON.NIGHT_TRANSMISSION),
  },
  {
    id: 'scarlet-drift',
    name: 'Scarlet Drift',
    tags: ['new', 'crimson', 'film', 'gradient'],
    state: crimsonHaze(CRIMSON.SCARLET_DRIFT, { angle: 20, seed: 88, crt: { crt: 0.7, crtMask: 'dots', crtMoire: 0.5 } }),
    controls: crimsonControls(CRIMSON.SCARLET_DRIFT),
  },
  // ---- Earth backgrounds: calm earth tones with a subtle grain (the user's reference set of ten).
  {
    id: 'stone',
    name: 'Stone',
    tags: ['new', 'earth', 'everyday', 'gradient'],
    state: earthTone(EARTH.STONE),
    controls: earthControls(EARTH.STONE),
  },
  {
    id: 'blush-clay',
    name: 'Blush Clay',
    tags: ['new', 'earth', 'everyday', 'gradient'],
    state: earthTone(EARTH.BLUSH_CLAY),
    controls: earthControls(EARTH.BLUSH_CLAY),
  },
  {
    id: 'sage-mist',
    name: 'Sage Valley',
    tags: ['new', 'earth', 'everyday', 'gradient'],
    state: earthTone(EARTH.SAGE_MIST),
    controls: earthControls(EARTH.SAGE_MIST),
  },
  {
    id: 'dusty-mauve',
    name: 'Dusty Mauve',
    tags: ['new', 'earth', 'everyday', 'gradient'],
    state: earthTone(EARTH.DUSTY_MAUVE),
    controls: earthControls(EARTH.DUSTY_MAUVE),
  },
  {
    id: 'desert-sand',
    name: 'Desert Sand',
    tags: ['new', 'earth', 'everyday', 'gradient'],
    state: earthTone(EARTH.DESERT_SAND),
    controls: earthControls(EARTH.DESERT_SAND),
  },
  {
    id: 'terracotta-clay',
    name: 'Terracotta Clay',
    tags: ['new', 'earth', 'everyday', 'gradient'],
    state: earthTone(EARTH.TERRACOTTA_CLAY),
    controls: earthControls(EARTH.TERRACOTTA_CLAY),
  },
  {
    id: 'driftwood',
    name: 'Driftwood',
    tags: ['new', 'earth', 'everyday', 'gradient'],
    state: earthTone(EARTH.DRIFTWOOD),
    controls: earthControls(EARTH.DRIFTWOOD),
  },
  {
    id: 'slate',
    name: 'Slate',
    tags: ['new', 'earth', 'everyday', 'gradient'],
    state: earthTone(EARTH.SLATE),
    controls: earthControls(EARTH.SLATE),
  },
  {
    id: 'teal-clay',
    name: 'Teal Clay',
    tags: ['new', 'earth', 'everyday', 'gradient'],
    state: earthTone(EARTH.TEAL_CLAY),
    controls: earthControls(EARTH.TEAL_CLAY),
  },
  {
    id: 'cocoa',
    name: 'Cocoa',
    tags: ['new', 'earth', 'everyday', 'gradient'],
    state: earthTone(EARTH.COCOA),
    controls: earthControls(EARTH.COCOA),
  },
  {
    id: 'butter-yellow',
    name: 'Butter Yellow',
    tags: ['new', 'everyday', 'gradient'],
    state: earthTone(EARTH.BUTTER_YELLOW),
    controls: earthControls(EARTH.BUTTER_YELLOW),
  },
  {
    id: 'burgundy-velvet',
    name: 'Burgundy Velvet',
    tags: ['new', 'everyday', 'gradient'],
    state: earthTone(EARTH.BURGUNDY_VELVET),
    controls: earthControls(EARTH.BURGUNDY_VELVET),
  },
  // ---- Sea: grainy sea mist and a hazy shore, from the user's references.
  seaPreset('shore-haze', 'Shore Haze', SEA.SHORE, 7, { horizon: 0.42, haze: 0.85, waves: 0.16, softness: 0.75, washes: 0.8 }, { paper: 0.5 }),
  seaOpal('opal-tide', 'Opal Tide', [[0.05, 0.08, '#2f777e', 'Teal'], [0.92, 0.4, '#2e7980', 'Teal'], [0.88, 0.95, '#245f66', 'Deep'], [0.38, 0.32, '#c9dcdf', 'Pearl'], [0.3, 0.58, '#ddd5d8', 'Blush'], [0.26, 0.8, '#e2dccb', 'Sand'], [0.55, 0.85, '#cfe0e1', 'Pearl'], [0.6, 0.15, '#86b5b7', 'Mist'], [0.68, 0.6, '#5f9ea2', 'Mist']], 4),
  seaMist('grain-mist', 'Grain Mist', [[0, '#9fb6b8', 'Mist'], [0.3, '#d9e2e0', 'Light'], [0.5, '#b4c6c6', 'Mist'], [0.7, '#e8e6e8', 'Light'], [1, '#8fa9ad', 'Shade']], 3),
  seaMist('pearl-mist', 'Pearl Mist', [[0, '#b7c3c9', 'Mist'], [0.3, '#e4e2ea', 'Light'], [0.5, '#c3cdd3', 'Mist'], [0.7, '#ece7e9', 'Light'], [1, '#a3b5bb', 'Shade']], 21),
  seaMist('sea-veil', 'Sea Veil', [[0, '#2f7f86', 'Teal'], [0.35, '#7fb4b7', 'Mist'], [0.55, '#d8cdd6', 'Pearl'], [0.7, '#e9e2d4', 'Light'], [1, '#3d8a90', 'Teal']], 8, { scale: 0.55, grain: 0.2, blur: 0.35, warp: 0.25 }),
  seaMist('rain-light', 'Rain Light', [[0, '#eef1ef', 'Light'], [0.4, '#d7e2e1', 'Haze'], [0.7, '#7fa9ab', 'Sea'], [1, '#4f8287', 'Deep']], 12, { scale: 0.9, stretch: 1.6, grain: 0.16, blur: 0.3, warp: 0.3, liquid: 0.15 }),
  // ---- Petals: watercolor flowers, from the user's pressed-flower references.
  petalsPreset('sage-bloom', 'Sage Bloom', [[0.5, 0.5, '#9fb1a3', 'Paper'], [0.35, 0.3, '#eef1ea', 'Petals'], [0.7, 0.55, '#e6ebe2', 'Petals'], [0.4, 0.78, '#f2f4ef', 'Petals'], [0.85, 0.2, '#dfe6dc', 'Petals']], 3, { size: 0.26, pigment: 0.85 }),
  petalsPreset('blush-peony', 'Blush Peony', [[0.5, 0.5, '#f7efe9', 'Paper'], [0.36, 0.32, '#e7a2ad', 'Blush'], [0.72, 0.5, '#efbcc2', 'Pink'], [0.42, 0.76, '#d98a99', 'Blush'], [0.86, 0.86, '#f3cdd0', 'Pink']], 4, { size: 0.34, petals: 7, pigment: 0.75, wetness: 0.6 }),
  petalsPreset('pressed-sprigs', 'Pressed Sprigs', [[0.5, 0.5, '#e7dcc6', 'Paper'], [0.3, 0.25, '#6f7a5c', 'Olive'], [0.72, 0.4, '#7c8763', 'Olive'], [0.45, 0.62, '#68744f', 'Olive'], [0.25, 0.85, '#7a8562', 'Olive'], [0.8, 0.8, '#6d7858', 'Olive']], 5, { form: 'sprig', size: 0.16, pigment: 0.7 }),
  petalsPreset('lilac-dream', 'Lilac Dream', [[0.5, 0.5, '#f2eef4', 'Paper'], [0.28, 0.22, '#b7a0d2', 'Lilac'], [0.7, 0.32, '#cbbbe2', 'Lavender'], [0.46, 0.56, '#a58cc4', 'Lilac'], [0.22, 0.84, '#c3b1dc', 'Lavender'], [0.78, 0.76, '#9d86bc', 'Lilac']], 6, { form: 'sprig', size: 0.19, petals: 5, pigment: 0.7 }),
  petalsPreset('midnight-iris', 'Midnight Iris', [[0.5, 0.5, '#c9ccc6', 'Paper'], [0.45, 0.35, '#2a3256', 'Ink'], [0.7, 0.7, '#55607e', 'Indigo'], [0.2, 0.75, '#7f8aa0', 'Mist']], 7, { size: 0.4, petals: 6, pigment: 1, wetness: 0.6 }),
  petalsPreset('peach-blossom', 'Peach Blossom', [[0.5, 0.5, '#f8f0e6', 'Paper'], [0.3, 0.28, '#f0b090', 'Peach'], [0.74, 0.36, '#f4c6aa', 'Apricot'], [0.52, 0.6, '#a9b48e', 'Leaf'], [0.26, 0.8, '#eba487', 'Peach'], [0.8, 0.82, '#f2bea0', 'Apricot']], 8, { form: 'garden', size: 0.21, petals: 5, pigment: 0.75 }),
  petalsPreset('wild-garden', 'Wild Garden', [[0.5, 0.5, '#efe7d6', 'Paper'], [0.3, 0.3, '#8a9a74', 'Sage'], [0.65, 0.35, '#d9a35b', 'Amber'], [0.5, 0.6, '#7a8f86', 'Leaf'], [0.25, 0.78, '#c88f4a', 'Amber'], [0.75, 0.75, '#6e8469', 'Sage']], 9, { form: 'garden', size: 0.24 }),
  petalsPreset('rose-sprigs', 'Rose Sprigs', [[0.5, 0.5, '#efe3dc', 'Paper'], [0.26, 0.2, '#c97b8a', 'Rose'], [0.66, 0.3, '#d995a1', 'Rose'], [0.4, 0.55, '#b9697b', 'Berry'], [0.8, 0.62, '#dda2ac', 'Rose'], [0.3, 0.86, '#c7808e', 'Rose']], 10, { form: 'sprig', size: 0.15, petals: 6, pigment: 0.75 }),
  petalsPreset('moonlit-daisies', 'Moonlit Daisies', [[0.5, 0.5, '#2e3a2a', 'Paper'], [0.3, 0.25, '#e8ece0', 'Petals'], [0.7, 0.35, '#dfe6d6', 'Petals'], [0.45, 0.6, '#eef0e6', 'Petals'], [0.22, 0.8, '#e2e8da', 'Petals'], [0.78, 0.78, '#e8ebe0', 'Petals']], 11, { form: 'sprig', size: 0.14, petals: 8, pigment: 0.9 }),
  petalsPreset('amber-poppies', 'Amber Poppies', [[0.5, 0.5, '#f0e6d4', 'Paper'], [0.34, 0.3, '#d9a35b', 'Amber'], [0.72, 0.46, '#e2b678', 'Honey'], [0.38, 0.74, '#c88a45', 'Amber']], 12, { size: 0.3, petals: 5, pigment: 0.85, wetness: 0.65 }),
  petalsPreset('sage-leaves', 'Sage Leaves', [[0.5, 0.5, '#eee8da', 'Paper'], [0.3, 0.25, '#8a9a74', 'Sage'], [0.7, 0.3, '#a3b08a', 'Pale'], [0.5, 0.55, '#7a8f86', 'Grey'], [0.22, 0.78, '#9aa983', 'Pale'], [0.76, 0.8, '#6e8469', 'Sage']], 13, { form: 'leaf', size: 0.28, pigment: 0.75 }),
  petalsPreset('single-bloom', 'Single Bloom', [[0.5, 0.5, '#f5ede6', 'Paper'], [0.5, 0.47, '#e39aa8', 'Bloom']], 14, { size: 0.38, petals: 5, pigment: 0.8, wetness: 0.6 }, { vignette: 0.12 }),
  // ---- Sculpted light: dark Apple-style wallpapers drawn in lines of light (the Relief style).
  // ---- Light grids: clean grids, marks and dots over soft light (from the user's references; no textures).
  gridPreset('lg-ember-marks', 'Ember Marks', [[0.0, '#c8401a', 0.2, 0.1], [0.25, '#e8642a', 0.7, 0.3], [0.5, '#b83414', 0.3, 0.6], [0.75, '#d65524', 0.8, 0.8], [1.0, '#a82a10', 0.2, 0.95]], {shape: {mode: 'mesh', meshSoftness: 1.5, cx: 0.5, cy: 0.5}, distort: {warp: 0, liquid: 0}, effects: {grain: 0, glow: 0.1, vignette: 0.15}, patterns: [{type: 'marks', color: '#ffd9c4', blend: 'normal', opacity: 0.7, scale: 44, weight: 0.06, markShape: 'plus', markSize: 0.16}], anim: {duration: 12}, shadows: {on: true, color: '#7a1a06', strength: 0.7, light: '#ffb07a', glow: 0.35, items: [{type: 'blinds', x: 0.5, y: 0.45, size: 1.8, rotation: -35, blur: 0.035, opacity: 1.0, count: 5, skew: 0.2, sway: 0.1}]}, shapes: [{kind: 'line', x: 0.6, y: 0.72, w: 1.1, rotation: -48, color: '#ffe0cc', width: 1, opacity: 0.55, glow: 0}]}, [['Light', [1, 3]], ['Red', [0, 2, 4]]]),
  gridPreset('lg-teal-blinds', 'Teal Blinds', [[0.0, '#3c9c7c', 0.2, 0.05], [0.25, '#2e8a6a', 0.8, 0.3], [0.5, '#1e6e52', 0.3, 0.6], [0.75, '#145a42', 0.7, 0.85], [1.0, '#0c3e2c', 0.4, 1.0]], {shape: {mode: 'mesh', meshSoftness: 1.5, cx: 0.5, cy: 0.5}, distort: {warp: 0, liquid: 0}, effects: {grain: 0, glow: 0.1, vignette: 0.15}, patterns: [{type: 'grid', color: '#e8fff4', blend: 'normal', opacity: 0.55, scale: 110, weight: 0.025}], anim: {duration: 12}, shadows: {on: true, color: '#05261a', strength: 0.6, light: '#bfffe4', glow: 0.2, items: [{type: 'blinds', x: 0.5, y: 0.4, size: 1.8, rotation: -40, blur: 0.05, opacity: 0.9, count: 4, skew: 0.2, sway: 0.1}]}}, [['Teal', [0, 1]], ['Deep', [2, 3, 4]]]),
  gridPreset('lg-lime-grid', 'Lime Glow Grid', [[0.0, '#2e6a2e', 0.1, 0.1], [0.16666666666666666, '#a8d860', 0.2, 0.25], [0.3333333333333333, '#3a7a34', 0.6, 0.15], [0.5, '#2a5e2a', 0.8, 0.5], [0.6666666666666666, '#b4e070', 0.55, 0.62], [0.8333333333333334, '#3c7c34', 0.2, 0.8], [1.0, '#2a5a28', 0.8, 0.95]], {shape: {mode: 'mesh', meshSoftness: 1.5, cx: 0.5, cy: 0.5}, distort: {warp: 0, liquid: 0}, effects: {grain: 0, glow: 0.1, vignette: 0.1}, patterns: [{type: 'grid', color: '#eef4c8', blend: 'normal', opacity: 0.35, scale: 34, weight: 0.05}], anim: {duration: 12}}, [['Glow', [1, 4]], ['Green', [0, 2, 3, 5, 6]]]),
  gridPreset('lg-graphite-grid', 'Graphite Grid', [[0.0, '#2a2a2c', 0.5, 0.4], [0.25, '#1a1a1c', 0.1, 0.1], [0.5, '#1c1c1e', 0.9, 0.9], [0.75, '#202022', 0.1, 0.9], [1.0, '#1e1e20', 0.9, 0.1]], {shape: {mode: 'mesh', meshSoftness: 1.5, cx: 0.5, cy: 0.5}, distort: {warp: 0, liquid: 0}, effects: {grain: 0, glow: 0.1, vignette: 0.35}, patterns: [{type: 'grid', color: '#8a8a8e', blend: 'screen', opacity: 0.35, scale: 120, weight: 0.03, subdiv: 4, minor: 0.4}], anim: {duration: 12}}, [['Center', [0]], ['Edges', [1, 2, 3, 4]]]),
  gridPreset('lg-mint-halftone', 'Mint Halftone', [[0.0, '#d8f2e6', 0.5, 0], [0.25, '#9ab8aa', 0.5, 0.35], [0.5, '#28403a', 0.5, 0.6], [0.75, '#0c1a18', 0.5, 0.82], [1.0, '#050808', 0.5, 1]], {shape: {mode: 'linear', angle: 90, cx: 0.5, cy: 0.5}, distort: {warp: 0, liquid: 0}, effects: {grain: 0, glow: 0.1, vignette: 0.15}, patterns: [], anim: {duration: 12}, dots: {on: true, layout: 'grid', shape: 'circle', color: '#000000', blend: 'multiply', opacity: 0.55, spacing: 7, size: 0.45, halftone: 1, softness: 0.15}}, [['Mint', [0, 1]], ['Deep', [2, 3, 4]]]),
  gridPreset('lg-amber-edge', 'Amber Edge', [[0.0, '#120806', 0, 0], [0.25, '#140a06', 0.42, 0], [0.5, '#5a2a10', 0.7, 0], [0.75, '#a8602e', 0.88, 0], [1.0, '#e8c8a4', 1, 0]], {shape: {mode: 'radial', cx: 0.5, cy: 0.4, scale: 0.95, aspect: 0.75}, distort: {warp: 0, liquid: 0}, effects: {grain: 0, glow: 0.1, vignette: 0}, patterns: [{type: 'marks', color: '#f0c8a0', blend: 'screen', opacity: 0.4, scale: 40, weight: 0.05, markShape: 'dot', markSize: 0.07}], anim: {duration: 12}}, [['Center', [0, 1]], ['Amber', [2, 3]], ['Light', [4]]]),
  gridPreset('lg-violet-edge', 'Violet Edge', [[0.0, '#020104', 0, 0], [0.25, '#030106', 0.42, 0], [0.5, '#3a1248', 0.7, 0], [0.75, '#843494', 0.88, 0], [1.0, '#ecc8f6', 1, 0]], {shape: {mode: 'radial', cx: 0.5, cy: 0.4, scale: 0.95, aspect: 0.75}, distort: {warp: 0, liquid: 0}, effects: {grain: 0, glow: 0.1, vignette: 0}, patterns: [], anim: {duration: 12}, dots: {on: true, layout: 'grid', shape: 'circle', color: '#f0d0ff', blend: 'screen', opacity: 0.5, spacing: 18, size: 0.12, softness: 0.2}}, [['Center', [0, 1]], ['Violet', [2, 3]], ['Light', [4]]]),
  gridPreset('lg-olive-grid', 'Olive Grid', [[0.0, '#3a4220', 0.1, 0.1], [0.2, '#8a9a4a', 0.7, 0.25], [0.4, '#4a5428', 0.3, 0.55], [0.6, '#b8c070', 0.6, 0.7], [0.8, '#363e1c', 0.85, 0.9], [1.0, '#2c3218', 0.15, 0.95]], {shape: {mode: 'mesh', meshSoftness: 1.5, cx: 0.5, cy: 0.5}, distort: {warp: 0, liquid: 0}, effects: {grain: 0, glow: 0.1, vignette: 0.2}, patterns: [{type: 'grid', color: '#eef0d0', blend: 'normal', opacity: 0.3, scale: 40, weight: 0.05}, {type: 'marks', color: '#f6f8e0', blend: 'normal', opacity: 0.7, scale: 160, weight: 0.05, markShape: 'plus', markSize: 0.06}], anim: {duration: 12}}, [['Glow', [1, 3]], ['Olive', [0, 2, 4, 5]]]),
  gridPreset('lg-cobalt-blinds', 'Cobalt Blinds', [[0.0, '#1a3aa8', 0.2, 0.1], [0.25, '#2e5ae0', 0.7, 0.3], [0.5, '#14308c', 0.3, 0.6], [0.75, '#2a52d0', 0.8, 0.8], [1.0, '#0e2470', 0.2, 0.95]], {shape: {mode: 'mesh', meshSoftness: 1.5, cx: 0.5, cy: 0.5}, distort: {warp: 0, liquid: 0}, effects: {grain: 0, glow: 0.1, vignette: 0.15}, patterns: [{type: 'marks', color: '#dfe8ff', blend: 'normal', opacity: 0.6, scale: 44, weight: 0.06, markShape: 'plus', markSize: 0.14}], anim: {duration: 12}, shadows: {on: true, color: '#081a5a', strength: 0.65, light: '#9ab8ff', glow: 0.3, items: [{type: 'blinds', x: 0.5, y: 0.45, size: 1.8, rotation: 35, blur: 0.035, opacity: 1.0, count: 5, skew: 0.2, sway: 0.1}]}}, [['Light', [1, 3]], ['Cobalt', [0, 2, 4]]]),
  gridPreset('lg-amber-halftone', 'Amber Halftone', [[0.0, '#120806', 0, 0], [0.25, '#140a06', 0, 0], [0.5, '#5a2a10', 0, 0], [0.75, '#a8602e', 0, 0], [1.0, '#e8c8a4', 0, 0]], {shape: {mode: 'radial', cx: 0.5, cy: 0.4, scale: 0.95}, distort: {warp: 0, liquid: 0}, effects: {grain: 0, glow: 0.1, vignette: 0}, patterns: [], anim: {duration: 12}, dots: {on: true, layout: 'grid', shape: 'circle', color: '#000000', blend: 'multiply', opacity: 0.6, spacing: 8, size: 0.45, halftone: 1, softness: 0.15}}, [['Center', [0, 1]], ['Amber', [2, 3]], ['Light', [4]]]),
  gridPreset('lg-violet-marks', 'Violet Marks', [[0.0, '#020104', 0, 0], [0.25, '#030106', 0, 0], [0.5, '#3a1248', 0, 0], [0.75, '#843494', 0, 0], [1.0, '#ecc8f6', 0, 0]], {shape: {mode: 'radial', cx: 0.5, cy: 0.4, scale: 0.95}, distort: {warp: 0, liquid: 0}, effects: {grain: 0, glow: 0.1, vignette: 0}, patterns: [{type: 'marks', color: '#f4dcff', blend: 'screen', opacity: 0.55, scale: 46, weight: 0.05, markShape: 'plus', markSize: 0.12}], anim: {duration: 12}}, [['Center', [0, 1]], ['Violet', [2, 3]], ['Light', [4]]]),
  // ---- Grunge textures: stained paper and concrete, washes, sponged and suede specks, plaster, ribs, spray and grain.
  grungePreset('grunge-powder-blue', 'Powder Blue', ['#e6f1f4', '#c4dde6', '#9fc4d2', '#7aa8ba'], { scale: 0.45, contrast: 0.22, grain: 0.7, detail: 0.8, specks: 0.15, relief: 0.3 }),
  grungePreset('grunge-mist-wash', 'Mist Wash', ['#eef2f6', '#d6e0ea', '#bccbdb', '#9eb2c8'], { surface: 'wash', scale: 0.65, contrast: 0.3, detail: 0.1, spots: 0.4, grain: 0.3, specks: 0, relief: 0.15, seed: 11 }),
  grungePreset('grunge-maroon-suede', 'Maroon Suede', ['#d39aa8', '#b56b7f', '#97506a', '#6c3048'], { surface: 'speckle', scale: 0.55, contrast: 0.3, grain: 0.5, grit: 0.6, specks: 0.1, relief: 0.2, seed: 4 }),
  grungePreset('grunge-sea-salt', 'Sea Salt', ['#f4f6f5', '#d9ebee', '#a9d3dc', '#6fb3c4'], { surface: 'speckle', fade: 1, angle: 90, contrast: 0.2, grain: 0.5, grit: 0.35, specks: 0, relief: 0.25, burn: 0, seed: 23 }),
  grungePreset('grunge-moss', 'Moss Grunge', ['#c4d2a4', '#97aa70', '#728650', '#4c5d31'], { contrast: 0.5, grain: 0.6, scratches: 0.6, burn: 0.35, specks: 0.2, detail: 0.8, relief: 0.4, seed: 9 }),
  grungePreset('grunge-lime-cord', 'Lime Corduroy', ['#e6ebbf', '#cfd894', '#b6c272', '#97a352'], { surface: 'ribbed', scale: 0.7, contrast: 0.4, grain: 0.5, lines: 0.3, turn: 90, relief: 0.5, specks: 0, burn: 0, seed: 14 }),
  grungePreset('grunge-sage-plaster', 'Sage Plaster', ['#f2f5ef', '#dbe5d6', '#c1d2bb', '#a3b99c'], { surface: 'plaster', contrast: 0.5, lines: 0.5, turn: 80, grain: 0.3, specks: 0, relief: 0.3, burn: 0, seed: 2 }),
  grungePreset('grunge-spray-fade', 'Spray Fade', ['#e4e4e2', '#1c1c1e'], { surface: 'spray', fade: 1, angle: 90, position: 0.05, contrast: 0.3, grain: 0.9, grit: 0.35, specks: 0, relief: 0, burn: 0, seed: 5 }),
  grungePreset('grunge-cobalt-grain', 'Cobalt Grain', ['#d4ecff', '#5aa8e6', '#1d5fae', '#0b2c62', '#040e24'], { surface: 'glow', scale: 0.55, contrast: 0.5, grain: 0.55, grit: 0.3, turn: -60, specks: 0, relief: 0, burn: 0.2, seed: 3 }),
  grungePreset('grunge-kraft-stain', 'Kraft Stain', ['#e6cfa8', '#cdaa7a', '#ab8452', '#7a5a34'], { contrast: 0.4, grain: 0.7, detail: 0.7, specks: 0.45, scratches: 0.25, burn: 0.3, relief: 0.4, seed: 31 }),
  grungePreset('grunge-concrete', 'Concrete', ['#dcdbd7', '#bdbbb6', '#97958f', '#6a6864'], { scale: 0.4, contrast: 0.35, grain: 0.8, detail: 0.9, specks: 0.5, scratches: 0.45, relief: 0.7, burn: 0.15, seed: 17 }),
  grungePreset('grunge-charcoal', 'Charcoal Grunge', ['#6a6a6d', '#444447', '#29292b', '#121213'], { contrast: 0.55, grain: 0.7, detail: 0.8, specks: 0.35, scratches: 0.5, burn: 0.5, relief: 0.4, seed: 44 }),
  grungePreset('grunge-rust', 'Rust Grunge', ['#e8b48a', '#c47440', '#934620', '#56230f'], { contrast: 0.65, grain: 0.7, detail: 0.9, specks: 0.4, scratches: 0.4, burn: 0.55, relief: 0.5, warp: 0.6, seed: 27 }),
  grungePreset('grunge-lavender', 'Lavender Stain', ['#f1ecf6', '#dcd2ea', '#bfb0da', '#9a88bf'], { scale: 0.5, contrast: 0.3, grain: 0.6, detail: 0.6, specks: 0.1, relief: 0.25, burn: 0.1, seed: 52 }),
  grungePreset('grunge-blush-wash', 'Blush Wash', ['#fbf0ee', '#f4d8d4', '#e8b9b4', '#d29690'], { surface: 'wash', scale: 0.6, contrast: 0.35, detail: 0.2, spots: 0.45, grain: 0.3, specks: 0, relief: 0.15, burn: 0, seed: 8 }),
  grungePreset('grunge-mint-wash', 'Mint Wash', ['#eff7f2', '#d3ebdf', '#afd8c5', '#86bfa6'], { surface: 'wash', scale: 0.5, contrast: 0.35, detail: 0.3, spots: 0.3, grain: 0.3, specks: 0, relief: 0.15, burn: 0, fade: 0.4, angle: 120, seed: 36 }),
  grungePreset('grunge-mustard-suede', 'Mustard Suede', ['#f0d27c', '#d9b04a', '#b88a26', '#83600f'], { surface: 'speckle', scale: 0.5, contrast: 0.35, grain: 0.5, grit: 0.6, specks: 0.1, relief: 0.2, burn: 0.2, seed: 13 }),
  grungePreset('grunge-forest-suede', 'Forest Suede', ['#7fa38b', '#557a63', '#365744', '#1c3326'], { surface: 'speckle', scale: 0.55, contrast: 0.35, grain: 0.55, grit: 0.55, specks: 0.05, relief: 0.2, burn: 0.3, seed: 48 }),
  grungePreset('grunge-terracotta-plaster', 'Terracotta Plaster', ['#f6e3d6', '#e8c0a6', '#d39978', '#b5734f'], { surface: 'plaster', contrast: 0.55, lines: 0.4, turn: -60, grain: 0.4, specks: 0.1, relief: 0.35, burn: 0.1, seed: 19 }),
  grungePreset('grunge-stone-plaster', 'Stone Plaster', ['#f3f1ec', '#dedad2', '#c4bfb4', '#a39d90'], { surface: 'plaster', contrast: 0.5, lines: 0.6, turn: 20, grain: 0.4, specks: 0.15, relief: 0.4, burn: 0, seed: 58 }),
  grungePreset('grunge-navy-cord', 'Navy Corduroy', ['#5d7598', '#3e5578', '#283c5c', '#15233a'], { surface: 'ribbed', scale: 0.6, contrast: 0.4, grain: 0.5, lines: 0.35, turn: 90, relief: 0.6, specks: 0, burn: 0.3, seed: 22 }),
  grungePreset('grunge-sunset-spray', 'Sunset Spray', ['#ffe3b8', '#f7a65e', '#d9524c', '#5a2160'], { surface: 'spray', fade: 1, angle: 90, position: 0, contrast: 0.4, grain: 0.75, grit: 0.4, specks: 0, relief: 0, burn: 0, seed: 29 }),
  grungePreset('grunge-ink-spray', 'Ink Spray', ['#f2efe8', '#1d2a4a'], { surface: 'spray', fade: 1, angle: -60, position: 0.1, contrast: 0.5, grain: 0.95, grit: 0.45, specks: 0, relief: 0, burn: 0, seed: 41 }),
  grungePreset('grunge-ember-grain', 'Ember Grain', ['#ffe0b0', '#ff8a3c', '#c2341c', '#4a0d0a', '#120403'], { surface: 'glow', scale: 0.5, contrast: 0.5, grain: 0.55, grit: 0.3, turn: 50, specks: 0, relief: 0, burn: 0.25, seed: 15 }),
  grungePreset('grunge-violet-grain', 'Violet Grain', ['#f0dcff', '#b67ef0', '#6a32c0', '#2a0f5c', '#0b0420'], { surface: 'glow', scale: 0.6, contrast: 0.5, grain: 0.5, grit: 0.3, turn: -30, specks: 0, relief: 0, burn: 0.2, seed: 33 }),
  // Dither dots
  bloomPhoto('blooms-cosmos-blur', 'Cosmos Blur', 'flower-cosmos', ['#c9d4da', '#e9c8d2', '#f7e8ec', '#e2508a', '#f2b23e'], { kind: 'spin' }),
  bloomPhoto('blooms-peach-dahlia', 'Peach Dahlias', 'flower-peach', ['#e8a070', '#f6c8a4', '#fbe6d4', '#f08a4c', '#d85a24'], { kind: 'line', angle: 35 }),
  bloomPhoto('blooms-red-swirl', 'Red Swirl', 'flower-red', ['#e8d0d0', '#f4ecec', '#e86a5a', '#a8141e', '#f2c23a'], { kind: 'spin', motion: 0.22, groundLabel: 'White flowers' }),
  bloomPhoto('blooms-lilac', 'Lilac Blooms', 'flower-lilac', ['#b8bcd0', '#d8c8ec', '#f0e8f8', '#a070d8', '#c42a8a'], { kind: 'spin' }),
  bloomPhoto('blooms-daisy-sweep', 'Daisy Sweep', 'flower-daisy', ['#7aa04a', '#b8d08a', '#f4f6ee', '#ffffff', '#f2c020'], { kind: 'line', angle: 15, motion: 0.2, groundLabel: 'Meadow' }),
  bloomPhoto('blooms-magenta-night', 'Magenta Night', 'flower-magenta', ['#14060e', '#4a0e2e', '#a8145e', '#f03a9a', '#f6a03a'], { kind: 'spin', glow: 0.4, vignette: 0.2 }),
  bloomPhoto('blooms-golden-field', 'Golden Field', 'flower-golden', ['#6a7a2a', '#c8b84a', '#f8d040', '#f0901a', '#c45a10'], { kind: 'zoom', motion: 0.2, flowerLabel: 'Orange flowers', groundLabel: 'Yellow flowers' }),
  bloomPhoto('blooms-blush-close', 'Blush Close-up', 'flower-blush', ['#d8b8b8', '#ecd2d0', '#f8e8e6', '#e88a9a', '#f4c4a0'], { kind: 'spin' }),
  linefieldPreset('lines-silver-wave', 'Silver Wave', ['#000000', '#3a3a3a', '#b4b4b4', '#ffffff'], { bands: 2, intensity: 1.25 }),
  linefieldPreset('lines-mono-swirl', 'Mono Swirl', ['#000000', '#383838', '#b0b0b0', '#ffffff'], { layout: 'swirl', cx: 0.82, cy: 0.46, bands: 2, glow: 1.5, intensity: 1.3, cell: 26 }),
  linefieldPreset('lines-copper-swirl', 'Copper Swirl', ['#060403', '#4a2a18', '#c87e50', '#ffe0c4'], { layout: 'swirl', cx: 0.32, cy: 0.58, bands: 3, bend: 1.4, intensity: 1.3 }),
  linefieldPreset('lines-ice-flow', 'Ice Flow', ['#03060c', '#163050', '#5a9ae0', '#e4f2ff'], { layout: 'flow', intensity: 1.2, cell: 20 }),
  linefieldPreset('lines-ember-burst', 'Ember Burst', ['#070302', '#4a160a', '#e8682e', '#ffe6bc'], { layout: 'burst', bands: 9, cx: 0.5, cy: 0.62, intensity: 1.3, follow: 0.6 }),
  linefieldPreset('lines-violet-waves', 'Violet Waves', ['#06040c', '#2c1a58', '#9470f0', '#f0e6ff'], { bands: 4, rows: 0.7, bend: 1.3, intensity: 1.3, cell: 18 }),
  linefieldPreset('lines-paper-wave', 'Ink Lines', ['#f2efe8', '#d8d2c4', '#7a7266', '#151310'], { bands: 2, bend: 0.8, intensity: 1.2, weight: 2 }),
  linefieldPreset('lines-acid-swirl', 'Acid Swirl', ['#040604', '#1e3212', '#86dc46', '#f0ffd0'], { layout: 'swirl', cx: 0.5, cy: 0.5, bands: 4, bend: 2, intensity: 1.35, cell: 18 }),
  linefieldPreset('lines-rose-flow', 'Rose Flow', ['#0a0507', '#46182c', '#e0708e', '#ffe2ea'], { layout: 'flow', bend: 1.4, intensity: 1.25, follow: 0.5 }),
  linefieldPreset('lines-teal-burst', 'Teal Burst', ['#020807', '#0e3a36', '#30c0ae', '#d4fff6'], { layout: 'burst', bands: 6, cx: 0.85, cy: 0.2, glow: 1.6, intensity: 1.3, bend: 1.2 }),
  ditherPreset('dither-copper-dots', 'Copper Dots', ['#050403', '#3a271c', '#9c6b4e', '#dfc1aa']),
  ditherPreset('dither-cream-dots', 'Cream Dots', ['#f2e8df', '#e9dacb', '#d2b59c', '#b98c6c'], { layout: 'glows', intensity: 1.2 }),
  ditherPreset('dither-sage-waves', 'Sage Waves', ['#060806', '#26321f', '#6f8a5c', '#cfe0bf'], { layout: 'waves', waves: 5, width: 1.1, intensity: 1.45 }),
  ditherPreset('dither-ink-ripples', 'Ink Ripples', ['#04060c', '#16223f', '#3f63a8', '#b9cdf5'], { layout: 'ripples', width: 1, glow: 1 }),
  ditherPreset('dither-ember-orb', 'Ember Orb', ['#070302', '#3d150a', '#c4502a', '#ffc49a'], { layout: 'orb', intensity: 1.05 }),
  ditherPreset('dither-lilac-ribbon', 'Lilac Ribbon', ['#08060c', '#2b2140', '#8a6cc2', '#e7dbff'], { shiftX: 220, shiftY: -40, cell: 4, matrix: 4, width: 1.2 }),
  ditherPreset('dither-mono-glow', 'Mono Glow', ['#050505', '#2a2a2a', '#8c8c8c', '#f2f2f2'], { layout: 'glows', third: 0.8, cell: 4, intensity: 1.3 }),
  ditherPreset('dither-paper-waves', 'Paper Waves', ['#f4f1ea', '#e4ddd0', '#a99f8f', '#3b3631'], { layout: 'waves', waves: 4, intensity: 1.5 }),
  ditherPreset('dither-rose-orb', 'Rose Orb', ['#fbefee', '#f1d6d4', '#d79b9b', '#9c4f5a'], { layout: 'orb', glow: 1.15 }),
  ditherPreset('dither-copper-pixel', 'Copper Pixel', ['#050403', '#3a271c', '#9c6b4e', '#dfc1aa'], { cell: 6, matrix: 4, shiftX: -120, shiftY: 120 }),
  // Analog
  analogPreset('analog-cyanotype', 'Cyanotype', ['#ece4cb', '#c3c8c6', '#6f84a3', '#2b3f72', '#1d2d5a'], { spread: 0.55, contrast: 0.8, streaks: 0.9, detail: 0.12, scale: 0.55, warp: 0.5, grain: 0.75, scratches: 0.35, dust: 0.1, turn: -6, angle: -90, seed: 7 }),
  analogPreset('analog-blue-smoke', 'Blue Smoke', ['#cbd8e0', '#8fa8bb', '#5f7c97', '#34496b', '#212b46'], { spread: 0.78, contrast: 0.3, streaks: 0.4, detail: 0.05, scale: 0.2, warp: 0.9, grain: 0.9, turn: 85, angle: -90, scratches: 0, dust: 0.05, seed: 31 }),
  analogPreset('analog-rose-print', 'Rose Print', ['#f4eae3', '#e4c6c1', '#b5707a', '#7a2f45', '#4d1a2c'], { spread: 0.55, contrast: 0.8, streaks: 0.9, detail: 0.12, scale: 0.55, warp: 0.5, grain: 0.75, scratches: 0.35, dust: 0.1, turn: -6, angle: -90, seed: 41 }),
  analogPreset('analog-scanner-glass', 'Scanner Glass', ['#dde4de', '#8f9a93', '#4d5650', '#363c38', '#1d211f'], { surface: 'film', streaks: 0, dust: 0.85, scratches: 0.45, contrast: 0.8, angle: 0, grain: 0.9, tape: 0.7, warp: 0.5, scale: 0.25, seed: 12 }),
  analogPreset('analog-teal-film', 'Teal Film', ['#dcf2e2', '#ff4a1c', '#3f8592', '#10222c', '#060b10'], { surface: 'film', streaks: 0.5, leak: 0.75, dust: 0.35, scratches: 0.3, contrast: 0.9, angle: 180, position: 0.05, grain: 0.6, seed: 5 }),
  analogPreset('analog-black-film', 'Black Film', ['#f2f2f0', '#9a9a98', '#2c2c2e', '#141415', '#070707'], { surface: 'film', streaks: 0, border: 0.35, dust: 0.25, scratches: 1, contrast: 1, angle: 135, position: -0.15, grain: 0.6, warp: 0.3, seed: 4 }),
  analogPreset('analog-amber-leak', 'Amber Leak', ['#fff1d6', '#ff8a2a', '#9a4a2a', '#2a120c', '#0a0504'], { surface: 'film', streaks: 0.4, leak: 0.9, dust: 0.35, scratches: 0.3, contrast: 0.9, angle: 180, position: 0.05, grain: 0.6, seed: 23 }),
  analogPreset('analog-photocopy', 'Photocopy', ['#f8f8f8', '#c9d0da', '#6c7482', '#1d1f25', '#08090b'], { surface: 'copy', contrast: 0.3, grain: 0, scale: 0.85, streaks: 1, turn: -58, angle: 135, spread: 0.5, detail: 0, dust: 0.1, scratches: 0, seed: 9 }),
  analogPreset('analog-blue-scan', 'Blue Scan', ['#d7ecea', '#8fb0b2', '#45657a', '#1d2e44', '#0f1828'], { surface: 'copy', contrast: 0.1, grain: 0, scale: 0.95, streaks: 0, turn: -22, angle: 135, spread: 0.95, leak: 0.85, detail: 0, dust: 0.15, scratches: 0, seed: 2 }),
  analogPreset('analog-pink-toner', 'Pink Toner', ['#ffe3ef', '#ff8fbd', '#d63a7c', '#3a1a4a', '#1a0d26'], { surface: 'copy', turn: 30, streaks: 0.6, contrast: 0.55, grain: 0.7, spread: 0.55, dust: 0.2, scratches: 0, seed: 17 }),
  analogPreset('analog-red-smear', 'Red Smear', ['#e0603a', '#b42a1e', '#741711', '#260b09', '#0c0606'], { surface: 'smear', turn: 0, streaks: 0.85, contrast: 0.35, detail: 0.9, spread: 0.38, angle: 0, dust: 0.15, scratches: 0, grain: 0.4, specks: 0, scale: 0.5, seed: 22 }),
  analogPreset('analog-glitch-smear', 'Glitch Smear', ['#ff6a2c', '#cfe9f0', '#3fb2cc', '#0e3f50', '#030607'], { surface: 'smear', turn: 0, streaks: 0.75, contrast: 0.7, detail: 0.9, specks: 1, spread: 0.42, angle: 90, dust: 0.1, scratches: 0.2, grain: 0.4, scale: 0.45, seed: 21 }),
  // (Ink Roll and Magenta Spray are drawn by the Grunge style's Speckle and Spray surfaces.)
  { ...grungePreset('analog-ink-roll', 'Ink Roll', ['#d9ebe4', '#4c9a8e', '#2c7d84', '#1e5f7e', '#11395a'], { surface: 'speckle', fade: 0.8, angle: 0, position: 0.05, contrast: 0.3, grain: 0.6, grit: 0.3, scratches: 0.35, burn: 0.35, specks: 0.1, relief: 0.15, scale: 0.5, detail: 0.6, warp: 0.3, seed: 30 }), tags: ['new', 'analog', 'gradient'], added: '2026-10-27' },
  { ...grungePreset('analog-magenta-stroke', 'Magenta Spray', ['#e8327c', '#c92768', '#3a2550', '#211c36'], { surface: 'spray', fade: 1, angle: 60, position: 0, contrast: 0.25, grain: 0.95, grit: 0.55, specks: 0.6, lines: 0.72, scratches: 0, relief: 0, burn: 0, scale: 0.45, detail: 0.8, warp: 0.5, seed: 4 }), tags: ['new', 'analog', 'gradient'], added: '2026-10-27' },
  analogPreset('analog-gold-stroke', 'Gold Stroke', ['#f3d58a', '#d9a441', '#3a2a1c', '#14100c'], { surface: 'brush', turn: 20, spread: 0.3, position: -0.05, detail: 0.7, specks: 0.5, contrast: 0.5, dust: 0.2, scratches: 0, seed: 12 }),
  analogPreset('analog-chalk-stroke', 'Chalk Stroke', ['#f4f2ee', '#d8d4cc', '#3b3d44', '#1d1f24'], { surface: 'brush', turn: -55, spread: 0.35, position: 0, detail: 0.85, specks: 0.4, contrast: 0.45, grain: 0.7, dust: 0.3, scratches: 0.2, seed: 37 }),
  { ...grungePreset('grunge-acid-denim', 'Acid Denim', ['#e4eaef', '#b6c7d8', '#86a3c0', '#52779f'], { surface: 'ribbed', turn: 45, lines: 0.45, contrast: 0.45, scale: 0.2, grain: 0.8, relief: 1, specks: 0.05, burn: 0, detail: 0.8, warp: 0.4, seed: 8 }), added: '2026-10-27' },
  { ...grungePreset('grunge-patina', 'Patina Wall', ['#c3d4c0', '#84a596', '#4c6f7c', '#2e3d5a', '#121a2b'], { scale: 0.6, contrast: 0.25, burn: 0.75, fade: 0.9, angle: 200, position: 0.22, glow: 0.3, turn: -70, scratches: 0.9, specks: 0.4, relief: 0.6, detail: 1, warp: 0.4, grain: 0.95, seed: 52 }), added: '2026-10-27' },
  // ---- Paper textures: crumpled, folded and torn paper, and fine papers (watercolor, kraft, handmade, laid).
  sheetPreset('sheet-crumpled-white', 'Crumpled White', ['#f4f2ee', '#e9e7e1'], { wrinkles: 0.7, contrast: 0.55, fibres: 0.3, specks: 0.1 }),
  sheetPreset('sheet-crumpled-kraft', 'Crumpled Kraft', ['#c99f70', '#a97d51'], { paper: 'kraft', wrinkles: 0.75, size: 0.55, contrast: 0.6, fibres: 0.7, specks: 0.45, angle: 120 }),
  sheetPreset('sheet-black-crumple', 'Black Crumple', ['#3c3c41', '#232327'], { wrinkles: 0.85, size: 0.45, contrast: 0.75, light: 135, fibres: 0.15, specks: 0, seed: 21 }),
  sheetPreset('sheet-blush-crumple', 'Blush Crumple', ['#f7ddd5', '#e8b9b0'], { wrinkles: 0.65, size: 0.65, contrast: 0.55, fibres: 0.3, angle: 60, seed: 4 }),
  sheetPreset('sheet-old-letter', 'Old Letter', ['#f1e4c6', '#e2cfa6'], { form: 'folded', paper: 'laid', folds: 2, wrinkles: 0.35, edges: 0.7, age: 0.75, contrast: 0.55, specks: 0.3, fibres: 0.3 }),
  sheetPreset('sheet-folded-map', 'Folded Note', ['#f5f4f0', '#eae8e2'], { form: 'folded', folds: 4, wrinkles: 0.25, edges: 0.4, contrast: 0.6, light: 110, fibres: 0.3, specks: 0.05 }),
  sheetPreset('sheet-folded-navy', 'Navy Fold', ['#253a5e', '#1a2a46'], { form: 'folded', folds: 3, wrinkles: 0.45, edges: 0.7, contrast: 0.7, light: 130, fibres: 0.2, specks: 0, seed: 12 }),
  sheetPreset('sheet-torn-pastels', 'Torn Pastels', ['#f6efe4', '#f4c7b8', '#bcd6cf', '#9fb5d9'], { form: 'torn', wrinkles: 0.2, tear: 0.6, edges: 0.7, shadow: 0.6, contrast: 0.45, specks: 0.1 }),
  sheetPreset('sheet-torn-collage', 'Torn Collage', ['#b48a5e', '#1f1f23', '#f3efe6'], { form: 'torn', paper: 'kraft', wrinkles: 0.3, tear: 0.8, edges: 0.8, shadow: 0.7, spread: 0.55, angle: 80, variety: 0.8, fibres: 0.5, specks: 0.3, seed: 9 }),
  sheetPreset('sheet-torn-sunset', 'Torn Sunset', ['#fbe7c2', '#f7b98a', '#ee8a7a', '#c96584', '#3f3368'], { form: 'torn', wrinkles: 0.15, tear: 0.55, edges: 0.6, shadow: 0.65, spread: 0.95, variety: 0.6, seed: 3 }),
  sheetPreset('sheet-torn-forest', 'Torn Forest', ['#dfe5cf', '#86a77f', '#3f6b4f', '#1e3a2f'], { form: 'torn', paper: 'handmade', wrinkles: 0.2, tear: 0.7, edges: 0.7, shadow: 0.7, angle: 100, fibres: 0.25, specks: 0, seed: 15 }),
  sheetPreset('sheet-watercolor-paper', 'Watercolor Paper', ['#f8f5ee', '#efeadf'], { form: 'flat', paper: 'watercolor', grain: 0.75, contrast: 0.55, fibres: 0.2, specks: 0.05 }),
  sheetPreset('sheet-kraft-paper', 'Kraft Paper', ['#c89c6c', '#b8895a'], { form: 'flat', paper: 'kraft', grain: 0.85, fibres: 0.9, specks: 0.6, angle: 30, contrast: 0.6 }),
  sheetPreset('sheet-petal-paper', 'Petal Paper', ['#f3ede2', '#e7a3a3', '#f0c66f', '#9cb88f', '#b39bd0'], { form: 'flat', paper: 'handmade', grain: 0.6, fibres: 0.75, specks: 0.7, seed: 5 }),
  sheetPreset('sheet-parchment', 'Parchment', ['#efdcb3', '#dcc08e'], { form: 'flat', paper: 'laid', grain: 0.7, fibres: 0.4, specks: 0.35, age: 0.7, angle: 45, seed: 18 }),
  // ---- Paper cut: stacked sheets of cut paper with soft shadows between them.
  paperPreset('paper-teal-portal', 'Teal Portal', ['#0f2a3a', '#1d4a5e', '#2f7486', '#4fa3a5', '#8fcfbf', '#e3f2e4', '#f6fbf3'], { layout: 'rings', wave: 0.5, detail: 0.35, shadow: 0.85, depth: 0.6, light: 90 }),
  paperPreset('paper-peach-hills', 'Peach Hills', ['#f6e7d8', '#f2c9b0', '#e9a487', '#d77c63', '#b5554a', '#7e3438'], {}),
  paperPreset('paper-white-paper', 'White Paper', ['#f3f2ee', '#f1f0eb', '#eeede8', '#ecebe5', '#e9e8e2', '#e6e5de', '#e3e2db'], { wave: 0.7, detail: 0.35, shadow: 0.8, softness: 0.45, depth: 0.7, edge: 0.9 }, { paper: 0.45 }),
  paperPreset('paper-midnight-ridge', 'Midnight Ridge', ['#f2d7b6', '#c98f8a', '#7b5f86', '#4a4677', '#2b2f5c', '#171b3b', '#0b0e24'], { wave: 1.1, detail: 0.6, shadow: 0.8, variety: 0.7 }),
  paperPreset('paper-rose-portal', 'Rose Portal', ['#2a0f2e', '#4a1d4f', '#7a3270', '#b0508a', '#e08aa8', '#f8d2d6', '#fdeef0'], { layout: 'rings', wave: 0.7, detail: 0.2, shadow: 0.85, depth: 0.6, light: 90, variety: 0.8 }),
  paperPreset('paper-desert-arches', 'Desert Arches', ['#fbf3e6', '#f3d9b8', '#e8b98d', '#d5946a', '#b5704f', '#874b37'], { layout: 'arches', wave: 0.12, shadow: 0.75, depth: 0.6, spread: 1 }),
  paperPreset('paper-sunset-paper', 'Sunset Paper', ['#fbe7c2', '#f7b98a', '#ee8a7a', '#c96584', '#874f86', '#3f3368', '#221d45'], { wave: 0.7, detail: 0.35, variety: 0.6 }),
  paperPreset('paper-sage-layers', 'Sage Layers', ['#f1f2ea', '#d8e0cb', '#b6c7a3', '#8fa883', '#668563', '#425e48'], { wave: 0.45, detail: 0.2 }),
  paperPreset('paper-ocean-paper', 'Ocean Paper', ['#eef3f7', '#c9dbea', '#9cbfdd', '#6e9ccb', '#4775b0', '#2b4f8c', '#172f5e'], { wave: 0.8, detail: 0.45, angle: -8 }),
  paperPreset('paper-lavender-dream', 'Lavender Dream', ['#fff7f4', '#f7e1ea', '#e9c8e2', '#d2b0dc', '#b597d0', '#9180c0', '#6f69a8'], { layout: 'rings', wave: 0.4, detail: 0.5, shadow: 0.6, softness: 0.5, light: 90 }),
  paperPreset('paper-mint-arches', 'Mint Arches', ['#f2faf6', '#d2efe3', '#a6dcc9', '#74c2ad', '#4aa093', '#2c7a73', '#1b5355'], { layout: 'arches', wave: 0.1, shadow: 0.75, depth: 0.6, spread: 1 }),
  paperPreset('paper-autumn-cut', 'Autumn Cut', ['#f7ecd6', '#e9c98d', '#d59a4c', '#b8692f', '#8a4626', '#5a2f22'], { wave: 0.65, detail: 0.45, angle: 6 }),
  // ---- Long exposure: light and color dragged by a moving camera (from the user's references, plus four of our own).
  longExposure('lx-meadow-pan', 'Meadow Pan', [[0.3, 0.04, '#b9cbc8', 'Main'], [0.85, 0.12, '#e6eeea', 'Light'], [0.15, 0.3, '#d9dccb', 'Light'], [0.55, 0.34, '#fbf4dc', 'Light'], [0.35, 0.4, '#3c4636', 'Shadow'], [0.8, 0.43, '#e8dcbc', 'Light'], [0.15, 0.5, '#262f22', 'Shadow'], [0.6, 0.52, '#8a8e6a', 'Main'], [0.4, 0.64, '#5d7a40', 'Main'], [0.85, 0.7, '#2a3c1e', 'Shadow'], [0.2, 0.8, '#41612c', 'Main'], [0.7, 0.9, '#16220f', 'Shadow'], [0.1, 0.97, '#2e4a20', 'Shadow']],
    { warp: 0.7, warpScale: 1.6, warpDetail: 3, liquid: 0.3, warpStretch: 3.2, warpStretchAngle: 6, blur: 0.04, motionBlur: 1, seed: 7 },
    { soft: 1.4, grain: 0.16, glow: 0.45, vignette: 0.15, elements: [
    lxStreaks({ y: 0.42, size: 0.12, count: 18, length: 1.2, width: 0.004, angle: 4, fan: 3, jitter: 3, bend: 0.05, sharpness: 0.6, dispersion: 0, haze: 0.3, brightness: 1.1, seed: 6, color: '#fff8e8', glowColor: '#e8dcb0', accent: '#ffffff' }),
  ] }),
  longExposure('lx-neon-rain', 'Neon Streak', [[0.3, 0.3, '#c8202c', 'Main'], [0.55, 0.35, '#2ab0ff', 'Light'], [0.65, 0.42, '#fff4d8', 'Light'], [0.8, 0.45, '#e02a38', 'Main'], [0.4, 0.6, '#e83040', 'Light'], [0.5, 0.72, '#1e7ad8', 'Light'], [0.72, 0.76, '#b01a28', 'Main'], [0.1, 0.12, '#060609', 'Shadow'], [0.9, 0.08, '#08070a', 'Shadow'], [0.08, 0.86, '#050508', 'Shadow'], [0.92, 0.95, '#08070b', 'Shadow'], [0.2, 0.5, '#0c0c12', 'Shadow'], [0.95, 0.6, '#100c12', 'Main']],
    { warp: 0.6, warpScale: 3, warpDetail: 2, liquid: 0.3, warpStretch: 4, warpStretchAngle: 74, blur: 0.02, motionBlur: 1, seed: 7 },
    { soft: 2.4, grain: 0.14, glow: 0.55, vignette: 0.35, elements: [
    lxStreaks({ size: 0.8, count: 24, width: 0.01, angle: 74, jitter: 10, sharpness: 0.6, haze: 0.2, brightness: 1 }),
  ] }),
  longExposure('lx-gold-sparkler', 'Gold Sparkler', [[0.5, 0.55, '#2a1a08', 'Main'], [0.15, 0.15, '#080605', 'Shadow'], [0.85, 0.2, '#100a05', 'Shadow'], [0.2, 0.88, '#070504', 'Shadow'], [0.82, 0.85, '#0c0806', 'Shadow'], [0.42, 0.38, '#1c1206', 'Main'], [0.7, 0.65, '#221406', 'Main']],
    { warp: 0, warpScale: 1, warpDetail: 2, liquid: 0, warpStretch: 0, warpStretchAngle: 0, blur: 0.005, motionBlur: 0.04, seed: 7 },
    { soft: 1.6, grain: 0.16, glow: 0.85, vignette: 0.3, elements: [
    lxTrail([0.18, 0.8], [0.92, 0.22], { ...SPARKLER, brightness: 2.4, strands: 8, spread: 0.03, wave: 0.1, waves: 0.5, seed: 2 }),
    lxTrail([0.9, 0.84], [0.08, 0.34], { ...SPARKLER, brightness: 1.3, strands: 6, spread: 0.025, wave: -0.07, waves: 0.5, seed: 4 }),
    lxTrail([0.28, 0.2], [0.96, 0.58], { ...SPARKLER, brightness: 0.9, strands: 5, spread: 0.02, wave: 0.05, waves: 0.6, seed: 6 }),
    lxTrail([0.55, 0.97], [0.62, 0.08], { ...SPARKLER, brightness: 1.1, strands: 6, spread: 0.025, wave: 0.06, waves: 1, seed: 8 }),
    lxTrail([0.04, 0.52], [0.62, 0.64], { ...SPARKLER, brightness: 0.8, strands: 4, spread: 0.018, wave: 0.03, waves: 0.7, seed: 10 }),
  ] }),
  longExposure('lx-light-trails', 'Light Trails', [[0.15, 0.12, '#b0301a', 'Main'], [0.85, 0.18, '#c03c1e', 'Main'], [0.45, 0.47, '#e8703e', 'Light'], [0.45, 0.3, '#cc4e26', 'Light'], [0.12, 0.55, '#b03218', 'Main'], [0.88, 0.6, '#b43418', 'Main'], [0.2, 0.9, '#982612', 'Shadow'], [0.8, 0.9, '#a42c14', 'Shadow'], [0.5, 0.72, '#c84a22', 'Light']],
    { warp: 0, warpScale: 1, warpDetail: 2, liquid: 0, warpStretch: 0, warpStretchAngle: 100, blur: 0.006, motionBlur: 0.06, seed: 7 },
    { soft: 1.6, grain: 0.14, glow: 0.8, vignette: 0.15, elements: [
    lxTrail([0.24, 0.31], [0.75, 0.15]),
    lxTrail([0.14, 0.355], [0.62, 0.29], { brightness: 0.8, strands: 5 }),
    lxTrail([0.22, 0.56], [0.8, 0.37], { brightness: 2.2, strands: 12, spread: 0.04, seed: 5 }),
    lxTrail([0.17, 0.65], [0.68, 0.55], { brightness: 0.9, strands: 6, seed: 7 }),
    lxTrail([0.38, 0.745], [0.86, 0.56], { brightness: 1.6, seed: 9 }),
    lxTrail([0.4, 0.8], [0.8, 0.68], { brightness: 1.2, strands: 6, seed: 11 }),
  ] }),
  longExposure('lx-ember-smear', 'Ember Smear', [[0.2, 0.1, '#1a0c05', 'Main'], [0.7, 0.08, '#c87040', 'Main'], [0.92, 0.22, '#07080a', 'Shadow'], [0.42, 0.3, '#f4a86a', 'Light'], [0.08, 0.42, '#3a1206', 'Main'], [0.6, 0.5, '#ff8a3a', 'Light'], [0.86, 0.6, '#ffd8b4', 'Light'], [0.3, 0.68, '#f0661a', 'Main'], [0.62, 0.85, '#ff7a24', 'Light'], [0.15, 0.9, '#0c0603', 'Shadow'], [0.9, 0.95, '#1c0a04', 'Shadow'], [0.05, 0.2, '#060505', 'Shadow']],
    { warp: 0.9, warpScale: 1.3, warpDetail: 3, liquid: 0.3, warpStretch: 3, warpStretchAngle: 160, blur: 0.04, motionBlur: 1, seed: 7 },
    { soft: 3.2, grain: 0.2, glow: 0.55, vignette: 0.4 }),
  longExposure('lx-green-sweep', 'Green Sweep', [[0.1, 0.15, '#0b200d', 'Shadow'], [0.35, 0.08, '#b4d2a2', 'Light'], [0.85, 0.05, '#081408', 'Shadow'], [0.6, 0.3, '#3f7a32', 'Main'], [0.25, 0.45, '#eef4ea', 'Light'], [0.55, 0.55, '#163c14', 'Shadow'], [0.85, 0.45, '#7fb066', 'Main'], [0.3, 0.7, '#5b8f48', 'Main'], [0.7, 0.78, '#f2f6ee', 'Light'], [0.1, 0.9, '#c8dcb8', 'Light'], [0.9, 0.92, '#0d260c', 'Shadow'], [0.6, 0.12, '#4c9a2c', 'Main']],
    { warp: 1.5, warpScale: 1.2, warpDetail: 3, liquid: 0.9, warpStretch: 1.7, warpStretchAngle: 118, blur: 0.15, motionBlur: 0.65, seed: 7 },
    { soft: 1.7, grain: 0.18, glow: 0.35, vignette: 0.15 }),
  longExposure('lx-gold-flare', 'Gold Flare', [[0, 0.4, '#fff4c0', 'Light'], [0.06, 0.52, '#e8c040', 'Light'], [0.25, 0.2, '#6a5408', 'Main'], [0.7, 0.15, '#5c4a06', 'Main'], [0.5, 0.5, '#6e5a0a', 'Main'], [0.85, 0.6, '#4a3c04', 'Shadow'], [0.3, 0.8, '#57460a', 'Shadow'], [0.8, 0.92, '#3c3004', 'Shadow']],
    { warp: 0.4, warpScale: 1.4, warpDetail: 2, liquid: 0.3, warpStretch: 2, warpStretchAngle: 4, blur: 0.06, motionBlur: 0.4, seed: 7 },
    { soft: 2.4, grain: 0.42, glow: 0.7, vignette: 0.15, elements: [
    lxRibbon({ x: 0.3, y: 0.42, size: 0.3, strands: 7, spread: 0.05, twist: 1.2, width: 0.0009, wave: 0.05, waves: 1.4, haze: 0.3, hazeSize: 0.05, brightness: 1.8, rotation: 2, color: '#fff6d0', glowColor: '#ffe070', accent: '#fff0a0', seed: 3 }),
    lxRibbon({ x: 0.2, y: 0.3, size: 0.18, strands: 4, spread: 0.03, wave: 0.04, brightness: 1.2, rotation: -14, color: '#fff0b0', glowColor: '#ffe070', accent: '#fff0a0', seed: 8 }),
  ] }),
  longExposure('lx-amber-room', 'Amber Room', [[0.2, 0.08, '#c48e30', 'Light'], [0.72, 0.14, '#8a6418', 'Main'], [0.5, 0.36, '#2c220e', 'Shadow'], [0.28, 0.42, '#3c2c12', 'Shadow'], [0.82, 0.44, '#d9a842', 'Light'], [0.14, 0.62, '#e8c45c', 'Light'], [0.52, 0.7, '#a87a22', 'Main'], [0.82, 0.84, '#4a3410', 'Shadow'], [0.3, 0.93, '#6c4c16', 'Main']],
    { warp: 0.15, warpScale: 0.6, warpDetail: 1, liquid: 0.3, warpStretch: 0, warpStretchAngle: 104, blur: 0.12, motionBlur: 1.1, seed: 7, motionAngle: 60 },
    { soft: 3.6, grain: 0.2, glow: 0.35, vignette: 0.15 }),
  longExposure('lx-pine-haze', 'Pine Haze', [[0.06, 0.1, '#f2d6aa', 'Light'], [0.5, 0.05, '#dedacb', 'Light'], [0.92, 0.18, '#d0d4c8', 'Light'], [0.3, 0.3, '#e4d8be', 'Light'], [0.75, 0.36, '#d8ccb0', 'Main'], [0.15, 0.5, '#a88864', 'Main'], [0.6, 0.52, '#8a6a4a', 'Main'], [0.9, 0.6, '#6e4c30', 'Main'], [0.3, 0.7, '#4a2e1c', 'Shadow'], [0.7, 0.8, '#3a2416', 'Shadow'], [0.2, 0.94, '#22130a', 'Shadow'], [0.85, 0.96, '#1c1008', 'Shadow']],
    { warp: 0.25, warpScale: 7, warpDetail: 3, liquid: 0.1, warpStretch: 0.8, warpStretchAngle: 84, blur: 0.18, motionBlur: 0.25, seed: 7 },
    { soft: 2.2, grain: 0.36, glow: 0.3, vignette: 0.15 }),
  longExposure('lx-city-pan', 'City Pan', [[0.5, 0.5, '#0a0814', 'Main'], [0.1, 0.1, '#060410', 'Shadow'], [0.9, 0.9, '#08060e', 'Shadow'], [0.2, 0.55, '#2a0a3a', 'Main'], [0.8, 0.42, '#0c1a3c', 'Light']],
    { warp: 0.3, warpScale: 2, warpDetail: 2, liquid: 0.3, warpStretch: 3, warpStretchAngle: 0, blur: 0.02, motionBlur: 0.8, seed: 7 },
    { soft: 1.4, grain: 0.16, glow: 0.6, vignette: 0.3, elements: [
    lxStreaks({ y: 0.38, size: 0.22, count: 30, length: 1.3, width: 0.012, angle: 0, fan: 2, jitter: 2, bend: 0.03, dispersion: 0.6, haze: 0.35, seed: 2, color: '#fff0fa', glowColor: '#ff2aa8', accent: '#3a7aff' }),
    lxStreaks({ y: 0.62, size: 0.18, count: 22, length: 1.3, width: 0.01, angle: 0, fan: 2, jitter: 2, bend: 0.03, dispersion: 0.6, haze: 0.35, brightness: 1.6, seed: 7, color: '#f0f8ff', glowColor: '#20d0ff', accent: '#ffb040' }),
  ] }),
  longExposure('lx-dusk-drive', 'Dusk Drive', [[0.3, 0.04, '#3a2a5a', 'Main'], [0.85, 0.1, '#6a4a7a', 'Main'], [0.15, 0.28, '#e88a6a', 'Light'], [0.55, 0.33, '#ffd2a0', 'Light'], [0.35, 0.4, '#3a1e2e', 'Main'], [0.82, 0.43, '#ffb070', 'Light'], [0.15, 0.5, '#1c1020', 'Shadow'], [0.6, 0.52, '#a8546a', 'Light'], [0.4, 0.64, '#3a2040', 'Main'], [0.85, 0.7, '#1a1028', 'Shadow'], [0.2, 0.8, '#2a1838', 'Shadow'], [0.7, 0.9, '#0c0814', 'Shadow'], [0.1, 0.97, '#1a1024', 'Shadow']],
    { warp: 0.7, warpScale: 1.6, warpDetail: 3, liquid: 0.3, warpStretch: 3.2, warpStretchAngle: 6, blur: 0.04, motionBlur: 1, seed: 7 },
    { soft: 1.4, grain: 0.16, glow: 0.5, vignette: 0.15 }),
  longExposure('lx-moon-tide', 'Moon Tide', [[0.3, 0.04, '#c8d4e0', 'Light'], [0.85, 0.12, '#eef2f6', 'Light'], [0.15, 0.3, '#9fb2c8', 'Light'], [0.55, 0.36, '#f4f6f8', 'Light'], [0.35, 0.42, '#2a3a52', 'Main'], [0.8, 0.46, '#7a90ac', 'Main'], [0.15, 0.54, '#18243a', 'Shadow'], [0.6, 0.58, '#4a6488', 'Main'], [0.4, 0.7, '#1c2c46', 'Shadow'], [0.85, 0.76, '#0e1a2e', 'Shadow'], [0.2, 0.86, '#2a4060', 'Main'], [0.7, 0.95, '#0a1222', 'Shadow']],
    { warp: 0.6, warpScale: 1.8, warpDetail: 3, liquid: 0.3, warpStretch: 3.6, warpStretchAngle: 2, blur: 0.04, motionBlur: 1, seed: 7 },
    { soft: 1.4, grain: 0.16, glow: 0.45, vignette: 0.15, elements: [
    lxStreaks({ y: 0.39, size: 0.08, count: 14, length: 1.3, width: 0.004, angle: 2, fan: 2, jitter: 2, dispersion: 0, haze: 0.3, brightness: 1.2, seed: 6, color: '#ffffff', glowColor: '#cfe0ff', accent: '#ffffff' }),
  ] }),
  longExposure('lx-champagne-trail', 'Champagne Trail', [[0.5, 0.5, '#120c04', 'Shadow'], [0.15, 0.2, '#2a1c08', 'Light'], [0.85, 0.8, '#080502', 'Shadow'], [0.3, 0.75, '#1e1406', 'Main']],
    { warp: 0.2, warpScale: 1, warpDetail: 2, liquid: 0.3, warpStretch: 2.5, warpStretchAngle: 95, blur: 0.02, motionBlur: 0.25, seed: 7 },
    { soft: 1.4, grain: 0.22, glow: 0.65, vignette: 0.35, elements: [
    lxRibbon({ x: 0.5, size: 0.65, strands: 34, spread: 0.12, twist: 1.4, width: 0.0009, wave: 0.09, waves: 1.3, haze: 0.35, hazeSize: 0.05, brightness: 1.4, rotation: -58, color: '#fff3d6', glowColor: '#e8b048', accent: '#a8681a', seed: 4 }),
    lxRibbon({ x: 0.62, y: 0.3, size: 0.35, strands: 14, spread: 0.05, twist: 2, width: 0.0007, wave: 0.06, waves: 1.1, haze: 0.25, brightness: 0.9, rotation: -40, color: '#fff3d6', glowColor: '#e8b048', accent: '#a8681a', seed: 9 }),
  ] }),
  // ---- Cosmic: grainy glows split by a curve of light (from the user's references).
  cosmicPreset('cosmic-ember-arc', 'Ember Arc', [[0, '#2a2410', 0.05, 0.1], [0.167, '#3a2a10', 0.1, 0.7], [0.333, '#7a3010', 0.45, 0.55], [0.5, '#c85418', 0.7, 0.95], [0.667, '#3a1a0a', 0.95, 0.1], [0.833, '#22140a', 0.98, 0.6], [1, '#2a1a0a', 0.05, 1]],
    {shape: {mode: 'mesh', zoom: 1, wrap: 'clamp', repeat: 1, cx: 0.5, cy: 0.5, meshSoftness: 1.6}, distort: {warp: 0.04, liquid: 0}, elements: [{type: 'line', points: [[0.4, -0.05], [0.52, 0.2], [0.63, 0.45], [0.7, 0.7], [0.74, 1.05]], size: 0.008, core: 0.3, glow: 0.02, rimWidth: 0.05, haze: 0.35, hazeSide: -1, hazeFalloff: 1.6, reach: 0.9, peak: 0.5, fadeIn: 2, fadeOut: 2, intensity: 1, rimAmount: 0.7, hazeAmount: 0.9, sway: 0.015, swaySpeed: 1, color: '#ffb060', rimColor: '#ff7a20', hazeColor: '#d84a10'}], effects: {grain: 0.1, glow: 0.35, glowThreshold: 0.5, glowRadius: 0.7, vignette: 0.15}, anim: {evolve: 1, drift: 0, duration: 12}},
    [['Glow', [2, 3]], ['Shadow', [0, 1, 4, 5, 6]]]),
  cosmicPreset('cosmic-solar-flare', 'Solar Flare', [[0, '#f6b270', 0.18, 0.3], [0.125, '#f0a050', 0.12, 0.05], [0.25, '#ee9444', 0.42, 0.1], [0.375, '#c4481a', 0.78, 0.1], [0.5, '#8a1c0e', 0.97, 0.45], [0.625, '#a8341a', 0.95, 0.97], [0.75, '#dc6a30', 0.1, 0.62], [0.875, '#c04a22', 0.05, 0.97], [1, '#e8723a', 0.42, 0.8]],
    {shape: {mode: 'mesh', zoom: 1, wrap: 'clamp', repeat: 1, cx: 0.5, cy: 0.5, meshSoftness: 1.1}, distort: {warp: 0.04, liquid: 0, blur: 0.35}, elements: [{type: 'line', points: [[0.42, -0.05], [0.44, 0.2], [0.46, 0.38], [0.5, 0.55], [0.58, 0.7], [0.68, 0.85], [0.8, 1.05]], size: 0.006, core: 0, glow: 0.02, rimWidth: 0.03, haze: 0.1, hazeSide: -1, hazeFalloff: 1.6, reach: 0.9, peak: 0.5, fadeIn: 2, fadeOut: 2, intensity: 1, rimAmount: 0, hazeAmount: 0.35, sway: 0.01, swaySpeed: 1, color: '#ff9a5a', rimColor: '#ff8a3a', hazeColor: '#ff7a3a', fill: 1, fillColor: '#a02a14', fillSide: 1, fillSoft: 0.1, fillReach: 0.45}, {type: 'line', points: [[0.754, 0.032], [0.671, 0.123], [0.399, 0.198], [0.143, 0.198], [0.095, 0.125], [0.292, 0.033], [0.586, -0.009], [0.754, 0.032]], size: 0.006, core: 0, glow: 0.02, rimWidth: 0.03, haze: 0.2, hazeSide: 1, hazeFalloff: 1.6, reach: 0.9, peak: 0.5, fadeIn: 2, fadeOut: 2, intensity: 1, rimAmount: 0, hazeAmount: 0, sway: 0.004, swaySpeed: 1, color: '#ffe0b0', rimColor: '#ff8a3a', hazeColor: '#ff5a10', fill: 0.55, fillColor: '#ffb47a', fillSide: 1, fillSoft: 0.16, fillReach: 0}], effects: {grain: 0.08, glow: 0.15, glowThreshold: 0.5, glowRadius: 0.7, vignette: 0.08}, anim: {evolve: 1, drift: 0, duration: 12}},
    [['Light', [0, 1, 2, 6, 7, 8]], ['Red', [3, 4, 5]]], { extra: [C.elColor(1, 'fillColor', 'Light leak'), C.el(1, 'fill', 'Light leak strength', 0, 1)] }),
  cosmicPreset('cosmic-olive-eclipse', 'Olive Eclipse', [[0, '#5a4420', 0.04, 0.04], [0.125, '#2a2610', 0.05, 0.6], [0.25, '#30280f', 0.2, 0.97], [0.375, '#dc9a4c', 0.5, 0.08], [0.5, '#eab272', 0.92, 0.05], [0.625, '#ecc898', 0.9, 0.5], [0.75, '#f2dab4', 0.7, 0.62], [0.875, '#d6a676', 0.92, 0.97], [1, '#e4c090', 0.72, 0.95]],
    {shape: {mode: 'mesh', zoom: 1, wrap: 'clamp', repeat: 1, cx: 0.5, cy: 0.5, meshSoftness: 1.4}, distort: {warp: 0.04, liquid: 0, blur: 0.35}, elements: [{type: 'line', points: [[0.08, -0.05], [0.2, 0.15], [0.33, 0.3], [0.45, 0.45], [0.55, 0.6], [0.6, 0.72], [0.62, 0.85], [0.63, 1.05]], size: 0.006, core: 0, glow: 0.02, rimWidth: 0.03, haze: 0.12, hazeSide: 1, hazeFalloff: 1.6, reach: 0.9, peak: 0.5, fadeIn: 2, fadeOut: 2, intensity: 1, rimAmount: 0, hazeAmount: 0.45, sway: 0.01, swaySpeed: 1, color: '#e8b468', rimColor: '#ff8a3a', hazeColor: '#d89c50', fill: 1, fillColor: '#2a2610', fillSide: -1, fillSoft: 0.1, fillReach: 0.55}, {type: 'line', points: [[1.045, 0.042], [0.919, 0.118], [0.598, 0.165], [0.324, 0.149], [0.302, 0.08], [0.55, 0.012], [0.881, -0.005], [1.045, 0.042]], size: 0.006, core: 0, glow: 0.02, rimWidth: 0.03, haze: 0.2, hazeSide: 1, hazeFalloff: 1.6, reach: 0.9, peak: 0.5, fadeIn: 2, fadeOut: 2, intensity: 1, rimAmount: 0, hazeAmount: 0, sway: 0.004, swaySpeed: 1, color: '#ffe0b0', rimColor: '#ff8a3a', hazeColor: '#ff5a10', fill: 0.75, fillColor: '#f6b25c', fillSide: 1, fillSoft: 0.16, fillReach: 0}], effects: {grain: 0.08, glow: 0.15, glowThreshold: 0.5, glowRadius: 0.7, vignette: 0.1}, anim: {evolve: 1, drift: 0, duration: 12}},
    [['Cream', [5, 6, 7, 8]], ['Amber', [3, 4]], ['Olive', [0, 1, 2]]], { extra: [C.elColor(1, 'fillColor', 'Light leak'), C.el(1, 'fill', 'Light leak strength', 0, 1)] }),
  cosmicPreset('cosmic-red-giant', 'Red Giant', [[0, '#c8401a', 0.05, 0.1], [0.2, '#d85a28', 0.1, 0.6], [0.4, '#e07a40', 0.2, 1], [0.6, '#f0b898', 0.85, 0.2], [0.8, '#e8c0a8', 0.9, 0.7], [1, '#d8a080', 0.6, 0.95]],
    {shape: {mode: 'mesh', zoom: 1, wrap: 'clamp', repeat: 1, cx: 0.5, cy: 0.5, meshSoftness: 1.6}, distort: {warp: 0.04, liquid: 0}, elements: [{type: 'line', points: [[0.55, -0.05], [0.6, 0.3], [0.58, 0.6], [0.65, 0.85], [0.8, 1.05]], size: 0.01, core: 0.1, glow: 0.02, rimWidth: 0.03, haze: 0.25, hazeSide: -1, hazeFalloff: 1.6, reach: 0.9, peak: 0.5, fadeIn: 2, fadeOut: 2, intensity: 1, rimAmount: 0.7, hazeAmount: 0.5, sway: 0.015, swaySpeed: 1, color: '#ffd0b0', rimColor: '#ff9a70', hazeColor: '#ff7a4a'}], effects: {grain: 0.1, glow: 0.35, glowThreshold: 0.5, glowRadius: 0.7, vignette: 0.15}, anim: {evolve: 1, drift: 0, duration: 12}},
    [['Red', [0, 1, 2]], ['Peach', [3, 4, 5]]]),
  cosmicPreset('cosmic-green-aurora', 'Green Aurora', [[0, '#c4de9c', 0.08, 0.48], [0.111, '#a8cc84', 0.22, 0.56], [0.222, '#7aa85a', 0.38, 0.3], [0.333, '#567c3c', 0.1, 0.05], [0.444, '#1c3814', 0.62, 0.08], [0.556, '#22401a', 0.8, 0.22], [0.667, '#3e6028', 0.97, 0.12], [0.778, '#80a85e', 0.93, 0.42], [0.889, '#1c3814', 0.3, 0.97], [1, '#284820', 0.85, 0.95]],
    {shape: {mode: 'mesh', zoom: 1, wrap: 'clamp', repeat: 1, cx: 0.5, cy: 0.5, meshSoftness: 1.8}, distort: {warp: 0.04, liquid: 0}, elements: [{type: 'line', points: [[1.05, 0.13], [0.9, 0.22], [0.78, 0.35], [0.66, 0.49], [0.52, 0.59], [0.35, 0.63], [0.15, 0.66], [-0.05, 0.7]], size: 0.002, core: 0.55, glow: 0.004, rimWidth: 0.008, haze: 0.05, hazeSide: 1, hazeFalloff: 1.6, reach: 0.9, peak: 0.5, fadeIn: 2, fadeOut: 2, intensity: 1, rimAmount: 0.2, hazeAmount: 0.3, sway: 0.01, swaySpeed: 1, color: '#eaffd8', rimColor: '#c8f0a8', hazeColor: '#b8e090', fill: 1, fillColor: '#0d260b', fillSide: -1, fillSoft: 0.09, fillReach: 0.5}], effects: {grain: 0.08, glow: 0.1, glowThreshold: 0.5, glowRadius: 0.7, vignette: 0.12}, anim: {evolve: 1, drift: 0, duration: 12}},
    [['Light', [0, 1, 2, 7]], ['Deep green', [3, 4, 5, 6, 8, 9]]]),
  cosmicPreset('cosmic-event-horizon', 'Event Horizon', [[0, '#ff8418', 0.06, 0.08], [0.143, '#f8a040', 0.24, 0.16], [0.286, '#ecbe88', 0.45, 0.24], [0.429, '#3a6a98', 0.5, 0], [0.571, '#145ea8', 0.88, 0.04], [0.714, '#2a8ac6', 0.98, 0.4], [0.857, '#c8c4b0', 1, 1], [1, '#3a1e0e', 0, 0.42]],
    {shape: {mode: 'mesh', zoom: 1, wrap: 'clamp', repeat: 1, cx: 0.5, cy: 0.5, meshSoftness: 1.6}, distort: {warp: 0.04, liquid: 0}, elements: [{type: 'line', points: [[-0.05, 0.58], [0.15, 0.47], [0.32, 0.36], [0.48, 0.29], [0.6, 0.31], [0.71, 0.45], [0.83, 0.65], [1.05, 0.84]], size: 0.06, core: 0, glow: 0.02, rimWidth: 0.03, haze: 0.16, hazeSide: 1, hazeFalloff: 2.2, reach: 0.9, peak: 0.5, fadeIn: 2, fadeOut: 2, intensity: 1, rimAmount: 0, hazeAmount: 0.45, sway: 0.01, swaySpeed: 1, color: '#f4dcb0', rimColor: '#ff8a3a', hazeColor: '#9cc8dc', fill: 1, fillColor: '#050913', fillSide: -1, fillSoft: 0.1, fillReach: 0}], effects: {grain: 0.08, glow: 0.15, glowThreshold: 0.5, glowRadius: 0.7, vignette: 0.05}, anim: {evolve: 1, drift: 0, duration: 12}},
    [['Glow', [0, 1, 2, 7]], ['Sky', [3, 4, 5, 6]]]),
  cosmicPreset('cosmic-crimson-nebula', 'Crimson Nebula', [[0, '#ffc890', 0, 0], [0.25, '#ff8a3a', 0, 0], [0.5, '#f05a20', 0, 0], [0.75, '#c42018', 0, 0], [1, '#8a0a16', 0, 0]],
    {shape: {mode: 'radial', cx: 0.5, cy: 0.08, scale: 1.25, aspect: 0.55}, distort: {warp: 0.04, liquid: 0}, elements: [], effects: {grain: 0.1, glow: 0.4, glowThreshold: 0.5, glowRadius: 0.7, vignette: 0.15}, anim: {evolve: 1, drift: 0, duration: 12}},
    [['Core', [0, 1]], ['Orange', [2]], ['Crimson', [3, 4]]]),
  cosmicPreset('cosmic-golden-orbit', 'Golden Orbit', [[0, '#d86a20', 0.3, 0.03], [0.167, '#f09a48', 0.85, 0.12], [0.333, '#f0d0a0', 0.1, 0.55], [0.5, '#e8c898', 0.25, 0.8], [0.667, '#4a3a18', 0.85, 0.75], [0.833, '#3a3014', 0.9, 1], [1, '#6a5020', 0.55, 1]],
    {shape: {mode: 'mesh', zoom: 1, wrap: 'clamp', repeat: 1, cx: 0.5, cy: 0.5, meshSoftness: 1.6}, distort: {warp: 0.04, liquid: 0}, elements: [{type: 'line', points: [[1.05, 0.3], [0.78, 0.42], [0.6, 0.6], [0.5, 0.82], [0.48, 1.05]], size: 0.01, core: 0.12, glow: 0.02, rimWidth: 0.03, haze: 0.3, hazeSide: 1, hazeFalloff: 1.6, reach: 0.9, peak: 0.5, fadeIn: 2, fadeOut: 2, intensity: 1, rimAmount: 0.4, hazeAmount: 0.6, sway: 0.015, swaySpeed: 1, color: '#fff0d0', rimColor: '#ffc070', hazeColor: '#f0c890'}], effects: {grain: 0.1, glow: 0.35, glowThreshold: 0.5, glowRadius: 0.7, vignette: 0.15}, anim: {evolve: 1, drift: 0, duration: 12}},
    [['Amber', [0, 1]], ['Cream', [2, 3]], ['Olive', [4, 5, 6]]]),
  cosmicPreset('cosmic-saturn-rings', 'Saturn Rings', [[0, '#000000', 0.5, 0.5], [0.3, '#060402', 0.5, 0.5], [0.36, '#2a1806', 0.5, 0.5], [0.39, '#0e0804', 0.5, 0.5], [0.43, '#5a3a12', 0.5, 0.5], [0.46, '#140c05', 0.5, 0.5], [0.5, '#8a6022', 0.5, 0.5], [0.53, '#24160a', 0.5, 0.5], [0.57, '#b8883e', 0.5, 0.5], [0.62, '#f2dcae', 0.5, 0.5], [0.68, '#ead0a0', 0.5, 0.5], [0.74, '#8a6838', 0.5, 0.5], [0.8, '#1e140a', 0.5, 0.5], [0.88, '#030201', 0.5, 0.5], [1, '#000000', 0.5, 0.5]],
    {shape: {mode: 'radial', cx: 0.9, cy: 1, zoom: 1.6}, distort: {warp: 0.08, warpScale: 0.5, liquid: 0, blur: 0.15}, elements: [], effects: {grain: 0.1, glow: 0.3, glowThreshold: 0.5, glowRadius: 0.7, vignette: 0.2}, anim: {evolve: 1, drift: 0, duration: 12}},
    [['Ring light', [9, 10, 11]], ['Rings', [2, 4, 6, 8]], ['Space', [0, 1, 3, 5, 7, 12, 13, 14]]]),
  cosmicPreset('cosmic-rose-planet', 'Rose Planet', [[0, '#f8a890', 0.15, 0.55], [0.2, '#f09a88', 0.1, 0.1], [0.4, '#e88878', 0.1, 0.95], [0.6, '#d06a60', 0.95, 0.15], [0.8, '#b85850', 0.95, 0.6], [1, '#a04a44', 0.9, 0.98]],
    {shape: {mode: 'mesh', zoom: 1, wrap: 'clamp', repeat: 1, cx: 0.5, cy: 0.5, meshSoftness: 1.6}, distort: {warp: 0.04, liquid: 0}, elements: [{type: 'line', points: [[0.1, -0.05], [0.4, 0.2], [0.58, 0.4], [0.63, 0.55], [0.58, 0.72], [0.4, 0.9], [0.25, 1.05]], size: 0.004, core: 1, glow: 0.02, rimWidth: 0.03, haze: 0.45, hazeSide: 1, hazeFalloff: 1.6, reach: 0.9, peak: 0.5, fadeIn: 0.35, fadeOut: 0.35, intensity: 1, rimAmount: 0.5, hazeAmount: 0.55, sway: 0.015, swaySpeed: 1, color: '#fffaf0', rimColor: '#ffd0b0', hazeColor: '#ffc0a0'}], effects: {grain: 0.1, glow: 0.35, glowThreshold: 0.5, glowRadius: 0.7, vignette: 0.15}, anim: {evolve: 1, drift: 0, duration: 12}},
    [['Planet', [0, 1, 2]], ['Rose', [3, 4, 5]]]),
  cosmicPreset('cosmic-deep-space-flare', 'Deep Space Flare', [[0, '#04060c', 0.1, 0.1], [0.143, '#05080f', 0.35, 0.3], [0.286, '#060a14', 0.25, 0.6], [0.429, '#060a18', 0.1, 0.9], [0.571, '#ff8a1a', 0.95, 0.03], [0.714, '#e08038', 0.8, 0.3], [0.857, '#1a5aa8', 0.85, 0.75], [1, '#2a7ad0', 0.75, 1]],
    {shape: {mode: 'mesh', zoom: 1, wrap: 'clamp', repeat: 1, cx: 0.5, cy: 0.5, meshSoftness: 2.6}, distort: {warp: 0.04, liquid: 0}, elements: [{type: 'line', points: [[0.8, -0.05], [0.72, 0.2], [0.58, 0.42], [0.5, 0.62], [0.58, 0.82], [0.62, 1.05]], size: 0.01, core: 0.15, glow: 0.02, rimWidth: 0.05, haze: 0.2, hazeSide: 1, hazeFalloff: 3, reach: 0.9, peak: 0.4, fadeIn: 2, fadeOut: 2, intensity: 1, rimAmount: 0.7, hazeAmount: 0.7, sway: 0.015, swaySpeed: 1, color: '#ffd8a0', rimColor: '#ffa040', hazeColor: '#f0b070'}], effects: {grain: 0.1, glow: 0.35, glowThreshold: 0.5, glowRadius: 0.7, vignette: 0.15}, anim: {evolve: 1, drift: 0, duration: 12}},
    [['Flare', [4, 5]], ['Blue', [6, 7]], ['Space', [0, 1, 2, 3]]]),
  cosmicPreset('cosmic-stellar-arc', 'Stellar Arc', [[0, '#020104', 0.2, 0.2], [0.167, '#030206', 0.8, 0.15], [0.333, '#030208', 0.1, 0.75], [0.5, '#04030a', 0.5, 0.55], [0.667, '#3a2468', 0.92, 0.8], [0.833, '#f0b8c8', 1, 1], [1, '#0e0818', 0.55, 1]],
    {shape: {mode: 'mesh', zoom: 1, wrap: 'clamp', repeat: 1, cx: 0.5, cy: 0.5, meshSoftness: 2.4}, distort: {warp: 0.04, liquid: 0}, elements: [{type: 'line', points: [[0.3, 1.05], [0.52, 0.88], [0.72, 0.72], [0.9, 0.62], [1.05, 0.56]], size: 0.006, core: 0.6, glow: 0.02, rimWidth: 0.015, haze: 0.2, hazeSide: -1, hazeFalloff: 3, reach: 0.9, peak: 0.7, fadeIn: 0.6, fadeOut: 2, intensity: 1, rimAmount: 0.5, hazeAmount: 0.9, sway: 0.015, swaySpeed: 1, color: '#fff0f4', rimColor: '#c890f0', hazeColor: '#f0a0c0'}], effects: {grain: 0.1, glow: 0.35, glowThreshold: 0.5, glowRadius: 0.7, vignette: 0.15}, anim: {evolve: 1, drift: 0, duration: 12}, patterns: [{type: 'grid', color: '#b8a8d8', blend: 'screen', opacity: 0.1, scale: 240, weight: 0.02}]},
    [['Glow', [4, 5]], ['Space', [0, 1, 2, 3, 6]]]),
  cosmicPreset('cosmic-green-nova', 'Green Nova', [[0, '#040604', 0.5, 0.5], [0.5, '#060a06', 0.1, 0.1], [1, '#050805', 0.9, 0.9]],
    {shape: {mode: 'mesh', zoom: 1, wrap: 'clamp', repeat: 1, cx: 0.5, cy: 0.5, meshSoftness: 1.5}, distort: {warp: 0.04, liquid: 0}, elements: [{type: 'line', points: [[0.705, 0.133], [0.817, 0.318], [0.638, 0.625], [0.302, 0.823], [0.063, 0.763], [0.1, 0.49], [0.386, 0.209], [0.705, 0.133]], size: 0.006, core: 0, glow: 0.02, rimWidth: 0.03, haze: 0.2, hazeSide: 1, hazeFalloff: 1.6, reach: 0.9, peak: 0.5, fadeIn: 2, fadeOut: 2, intensity: 1, rimAmount: 0, hazeAmount: 0, sway: 0.004, swaySpeed: 1, color: '#ffe0b0', rimColor: '#ff8a3a', hazeColor: '#ff5a10', fill: 1, fillColor: '#2c5e26', fillSide: 1, fillSoft: 0.17, fillReach: 0}, {type: 'line', points: [[0.542, 0.228], [0.58, 0.324], [0.475, 0.492], [0.306, 0.606], [0.2, 0.58], [0.237, 0.433], [0.389, 0.277], [0.542, 0.228]], size: 0.006, core: 0, glow: 0.02, rimWidth: 0.03, haze: 0.2, hazeSide: 1, hazeFalloff: 1.6, reach: 0.9, peak: 0.5, fadeIn: 2, fadeOut: 2, intensity: 1, rimAmount: 0, hazeAmount: 0, sway: 0.004, swaySpeed: 1, color: '#ffe0b0', rimColor: '#ff8a3a', hazeColor: '#ff5a10', fill: 1, fillColor: '#def9c4', fillSide: 1, fillSoft: 0.13, fillReach: 0}], effects: {grain: 0.22, glow: 0.2, glowThreshold: 0.5, glowRadius: 0.7, vignette: 0.3}, anim: {evolve: 1, drift: 0, duration: 12}, objectFrame: 0.52},
    [], { only: [C.elColor(1, 'fillColor', 'Core'), C.elColor(0, 'fillColor', 'Glow'), C.stops([0, 1, 2], 'Space'), C.el(0, 'fillSoft', 'Glow softness', 0.01, 0.4, 0.001), C.el(1, 'fillSoft', 'Core softness', 0.01, 0.4, 0.001)] }),
  // ---- Cosmic glow, 2026-11-08: light leaks (a soft arc of light on black) and molten glows.
  cosmicPreset('cosmic-halo-leak', 'Halo Leak', [[0, '#0c0b10', 0.5, 0.5], [1, '#0c0b10', 0.5, 0.5]],
    {shape: {mode: 'mesh', zoom: 1, wrap: 'clamp', repeat: 1, cx: 0.5, cy: 0.5, meshSoftness: 1.5}, distort: {warp: 0.05, warpScale: 0.6, liquid: 0, blur: 0.25}, elements: [
      softBlob(0.66, 0.44, 0.2, 0.22, '#a89c8a', 0.14, 0.85), softBlob(0.42, 0.44, 0.28, 0.25, '#c25a1c', 0.14, 0.95), softBlob(0.48, 0.27, 0.15, 0.07, '#e07a2a', 0.1, 0.75),
      softBlob(0.5, 0.63, 0.33, 0.32, '#0c0b10', 0.12, 1)], effects: {grain: 0.06, glow: 0.3, glowThreshold: 0.45, glowRadius: 0.8, vignette: 0.1}, anim: {evolve: 1, drift: 0, duration: 12}},
    [], { added: '2026-11-08', only: [C.elColor(1, 'fillColor', 'Leak'), C.elColor(2, 'fillColor', 'Hot spot'), C.elColor(0, 'fillColor', 'Far end'), C.colors(['gradient.stops.0.color', 'gradient.stops.1.color', 'elements.3.fillColor'], 'Dark'), C.el(1, 'fillSoft', 'Softness', 0.01, 0.4, 0.001)] }),
  cosmicPreset('cosmic-molten-glow', 'Molten Glow', [[0, '#f08a1c', 0.04, 0.12], [0.1, '#f5a238', 0.06, 0.45], [0.2, '#fbeed0', 0.28, 0.5], [0.3, '#f8f2d8', 0.4, 0.6], [0.4, '#c8400e', 0.48, 0.2], [0.5, '#8a1a06', 0.8, 0.22], [0.6, '#2a0604', 0.96, 0.03], [0.7, '#e2701c', 0.72, 0.36], [0.8, '#8a2006', 0.5, 0.95], [0.9, '#b8400c', 0.08, 0.95], [1, '#6a1404', 0.94, 0.9]],
    {shape: {mode: 'mesh', zoom: 1, wrap: 'clamp', repeat: 1, cx: 0.5, cy: 0.5, meshSoftness: 1.6}, distort: {warp: 0.05, warpScale: 0.6, liquid: 0, blur: 0.2}, elements: [{type: 'line', points: [[-0.05, 0.56], [0.15, 0.6], [0.34, 0.67], [0.5, 0.63], [0.56, 0.5], [0.62, 0.4], [0.78, 0.38], [0.94, 0.42], [1.05, 0.46]], size: 0.006, core: 0, glow: 0.02, rimWidth: 0.04, haze: 0.12, hazeSide: 1, hazeFalloff: 1.6, reach: 0.9, peak: 0.5, fadeIn: 2, fadeOut: 2, intensity: 1, rimAmount: 0.65, hazeAmount: 0, sway: 0.015, swaySpeed: 1, color: '#ff8a30', rimColor: '#e0501a', hazeColor: '#c8380a', fill: 1, fillColor: '#030101', fillSide: -1, fillSoft: 0.05, fillReach: 0}], effects: {grain: 0.04, glow: 0.25, glowThreshold: 0.6, glowRadius: 0.8, vignette: 0.05}, anim: {evolve: 1, drift: 0, meshMotion: 0.2, duration: 12}},
    [['Hot core', [2, 3]], ['Orange', [0, 1, 7]], ['Red', [4, 5, 6]], ['Edge', [8, 9, 10]]], { added: '2026-11-08', extra: [C.elColor(0, 'fillColor', 'Black'), C.elColor(0, 'rimColor', 'Rim light'), C.el(0, 'rimAmount', 'Rim brightness', 0, 2)] }),
  cosmicPreset('cosmic-violet-leak', 'Violet Leak', [[0, '#09080f', 0.5, 0.5], [1, '#09080f', 0.5, 0.5]],
    {shape: {mode: 'mesh', zoom: 1, wrap: 'clamp', repeat: 1, cx: 0.5, cy: 0.5, meshSoftness: 1.5}, distort: {warp: 0.05, warpScale: 0.6, liquid: 0, blur: 0.25}, elements: [
      softBlob(0.34, 0.46, 0.2, 0.22, '#e89ac8', 0.14, 0.8), softBlob(0.56, 0.42, 0.28, 0.25, '#6a3ad0', 0.14, 0.95), softBlob(0.5, 0.26, 0.15, 0.07, '#9a6af0', 0.1, 0.75),
      softBlob(0.5, 0.64, 0.34, 0.32, '#09080f', 0.12, 1)], effects: {grain: 0.07, glow: 0.3, glowThreshold: 0.45, glowRadius: 0.8, vignette: 0.1}, anim: {evolve: 1, drift: 0, duration: 12}},
    [], { added: '2026-11-08', only: [C.elColor(1, 'fillColor', 'Leak'), C.elColor(2, 'fillColor', 'Hot spot'), C.elColor(0, 'fillColor', 'Far end'), C.colors(['gradient.stops.0.color', 'gradient.stops.1.color', 'elements.3.fillColor'], 'Dark'), C.el(1, 'fillSoft', 'Softness', 0.01, 0.4, 0.001)] }),
  cosmicPreset('cosmic-molten-gold', 'Molten Gold', [[0, '#e8b04a', 0.04, 0.12], [0.1, '#f0c870', 0.06, 0.45], [0.2, '#fdf4dc', 0.62, 0.5], [0.3, '#fbf6e4', 0.7, 0.42], [0.4, '#b8781c', 0.4, 0.2], [0.5, '#6a3e0c', 0.15, 0.22], [0.6, '#5a340a', 0.04, 0.03], [0.7, '#d8a040', 0.3, 0.36], [0.8, '#8a5410', 0.5, 0.95], [0.9, '#6a3e0c', 0.92, 0.95], [1, '#a8701a', 0.06, 0.9]],
    {shape: {mode: 'mesh', zoom: 1, wrap: 'clamp', repeat: 1, cx: 0.5, cy: 0.5, meshSoftness: 1.6}, distort: {warp: 0.05, warpScale: 0.6, liquid: 0, blur: 0.2}, elements: [{type: 'line', points: [[-0.05, 0.44], [0.08, 0.4], [0.24, 0.42], [0.4, 0.5], [0.46, 0.62], [0.6, 0.68], [0.82, 0.62], [1.05, 0.58]], size: 0.006, core: 0, glow: 0.02, rimWidth: 0.04, haze: 0.12, hazeSide: 1, hazeFalloff: 1.6, reach: 0.9, peak: 0.5, fadeIn: 2, fadeOut: 2, intensity: 1, rimAmount: 0.55, hazeAmount: 0, sway: 0.015, swaySpeed: 1, color: '#ffd080', rimColor: '#e0a030', hazeColor: '#c88a20', fill: 1, fillColor: '#030201', fillSide: -1, fillSoft: 0.05, fillReach: 0}], effects: {grain: 0.04, glow: 0.25, glowThreshold: 0.6, glowRadius: 0.8, vignette: 0.05}, anim: {evolve: 1, drift: 0, meshMotion: 0.2, duration: 12}},
    [['Hot core', [2, 3]], ['Gold', [0, 1, 7]], ['Bronze', [4, 5, 6]], ['Edge', [8, 9, 10]]], { added: '2026-11-08', extra: [C.elColor(0, 'fillColor', 'Black'), C.elColor(0, 'rimColor', 'Rim light'), C.el(0, 'rimAmount', 'Rim brightness', 0, 2)] }),
  // ---- Fluted glass: premium glows behind reeded glass (from the user's references).
  flutedPreset('fluted-red', 'Red Flute', [['#2a0606', 0.02, 0.5], ['#ff2410', 0.28, 0.42], ['#ff3a10', 0.45, 0.22], ['#ff9a1c', 0.62, 0.55], ['#ff6a10', 0.8, 0.66], ['#22202e', 0.98, 0.12], ['#2c1c26', 0.97, 0.95], ['#26141e', 0.35, 0.96]],
    [['Red', [1, 2]], ['Orange', [3, 4]], ['Shadow', [0, 5, 6, 7]]], { count: 24, light: 2.2 }, { soft: 1.5 }),
  flutedPreset('fluted-navy', 'Navy Amber', [['#060912', 0.1, 0.15], ['#0b0f1c', 0.38, 0.1], ['#1c2632', 0.97, 0.12], ['#d8c3a8', 0.62, 0.22], ['#ffc43c', 0.64, 0.66], ['#ff6a12', 0.5, 0.95], ['#e8300c', 0.2, 0.97], ['#3a0a08', 0.03, 0.7]],
    [['Night', [0, 1, 2]], ['Haze', [3]], ['Amber', [4, 5]], ['Ember', [6, 7]]], { count: 30, light: 1.6, shadow: 0.9 }),
  flutedPreset('fluted-orchid', 'Orchid Glass', [['#ffffff', 0.5, 0.5], ['#f7f3fb', 0.5, 0.12], ['#f9f5fc', 0.5, 0.88], ['#a85cff', 0.02, 0.03], ['#ff6ab8', 0.98, 0.05], ['#ff7ac8', 0.03, 0.97], ['#9060ff', 0.97, 0.96]],
    [['White', [0, 1, 2]], ['Purple', [3, 6]], ['Pink', [4, 5]]], { count: 30, light: 0.6, shadow: 0.35 }, { glow: 0.1, vignette: 0 }),
  flutedPreset('fluted-silver', 'Silver Flute', [['#000000', 0.15, 0.04], ['#050505', 0.9, 0.1], ['#f0f0f0', 0.03, 0.45], ['#8a8a8a', 0.6, 0.24], ['#5a5a5a', 0.92, 0.36], ['#030303', 0.42, 0.58], ['#000000', 0.2, 0.92], ['#0a0a0a', 0.85, 0.88]],
    [['Light', [2, 3, 4]], ['Black', [0, 1, 5, 6, 7]]], { count: 52, light: 1.8 }),
  flutedPreset('fluted-violet', 'Violet Flute', [['#000000', 0.2, 0.04], ['#000000', 0.8, 0.2], ['#000000', 0.5, 0.32], ['#3c2ad8', 0.1, 0.48], ['#4a3ae8', 0.9, 0.47], ['#b4c4ff', 0.45, 0.72], ['#7e98ff', 0.5, 0.98]],
    [['Violet', [3, 4]], ['Glow', [5, 6]], ['Black', [0, 1, 2]]], { count: 11, strength: 2.5, light: 1, shadow: 0.6, curve: 0.3, irregular: 0.1 }),
  flutedPreset('fluted-ember', 'Ember Column', [['#020204', 0.1, 0.08], ['#04040a', 0.92, 0.3], ['#a82814', 0.4, 0.28], ['#c8401e', 0.46, 0.45], ['#7a2a18', 0.95, 0.08], ['#3a0e0a', 0.46, 0.66], ['#030306', 0.3, 0.92], ['#020204', 0.1, 0.5]],
    [['Ember', [2, 3]], ['Edge', [4, 5]], ['Black', [0, 1, 6, 7]]], { count: 64 }),
  flutedPreset('fluted-amber', 'Amber Dusk', [['#000000', 0.2, 0.04], ['#000000', 0.8, 0.3], ['#000000', 0.15, 0.4], ['#8a8a8a', 0.8, 0.48], ['#ffa000', 0.6, 0.64], ['#f07800', 0.1, 0.68], ['#6c6c6c', 0.35, 0.9], ['#929292', 0.85, 0.95]],
    [['Amber', [4, 5]], ['Silver', [3, 6, 7]], ['Black', [0, 1, 2]]], { count: 40 }),
  flutedPreset('fluted-crimson', 'Crimson Band', [['#1a1a1a', 0.25, 0.02], ['#9c9c9c', 0.7, 0.22], ['#ff1450', 0.1, 0.62], ['#c8083a', 0.8, 0.68], ['#16181c', 0.42, 0.86], ['#2a3038', 0.9, 0.98]],
    [['Crimson', [2, 3]], ['Silver', [1]], ['Shadow', [0, 4, 5]]], { count: 44 }),
  flutedPreset('fluted-pearl', 'Pearl Flute', [['#a6aec0', 0.1, 0.08], ['#d4dae6', 0.8, 0.05], ['#4c5a7a', 0.3, 0.45], ['#ffffff', 0.84, 0.52], ['#9aa6bc', 0.55, 0.5], ['#bcc4d6', 0.2, 0.92], ['#eef1f8', 0.9, 0.96]],
    [['Pearl', [0, 1, 5, 6]], ['Steel', [2, 4]], ['Shine', [3]]], { count: 44, light: 0.9, shadow: 0.5, dispersion: 0.5 }, { glow: 0.15 }),
  flutedPreset('fluted-olive', 'Olive Flute', [['#1a1e0c', 0.1, 0.08], ['#2a3014', 0.9, 0.15], ['#9aa858', 0.35, 0.4], ['#c8d080', 0.6, 0.55], ['#5a6630', 0.85, 0.6], ['#20260e', 0.2, 0.9], ['#3a4220', 0.8, 0.95]],
    [['Olive light', [2, 3]], ['Olive', [4, 6]], ['Shadow', [0, 1, 5]]], { count: 36, light: 1.8 }),
  flutedPreset('fluted-hourglass', 'Indigo Hourglass', [['#f2eee6', 0.08, 0.08], ['#f2eee6', 0.92, 0.92], ['#f2eee6', 0.5, 0.1], ['#f2eee6', 0.5, 0.9], ['#0a1878', 0.5, 0.4], ['#f4f2ee', 0.24, 0.5], ['#0a1878', 0.5, 0.6], ['#f4f2ee', 0.76, 0.5]],
    [['Indigo', [4, 6]], ['Paper', [0, 1, 2, 3, 5, 7]]], { count: 36, strength: 1.5, light: 0.4, shadow: 0.2 }, { soft: 2.2, glow: 0, vignette: 0 }),
  flutedPreset('fluted-amber-halo', 'Amber Halo', [['#120806'], ['#140a06'], ['#5a2a10'], ['#a8602e'], ['#e8c8a4']],
    [['Center', [0, 1]], ['Amber', [2, 3]], ['Light', [4]]], { count: 30, light: 1.6, shadow: 0.9 }, { shape: { mode: 'radial', cx: 0.5, cy: 0.4, scale: 0.95 }, vignette: 0 }),
  flutedPreset('fluted-violet-halo', 'Violet Halo', [['#020104'], ['#030106'], ['#3a1248'], ['#843494'], ['#ecc8f6']],
    [['Center', [0, 1]], ['Violet', [2, 3]], ['Light', [4]]], { count: 30, light: 1.6, shadow: 0.9 }, { shape: { mode: 'radial', cx: 0.5, cy: 0.4, scale: 0.95 }, vignette: 0 }),
  flutedPreset('fluted-tiger', 'Tiger Flute', [['#ff6a00', 0.3, 0.02], ['#ff7a10', 0.8, 0.12], ['#f0f0f0', 0.62, 0.32], ['#0e1216', 0.22, 0.4], ['#c4c4c4', 0.18, 0.6], ['#3a3e44', 0.72, 0.58], ['#ff6a00', 0.5, 0.86], ['#e64e00', 0.5, 1.0]],
    [['Orange', [0, 1, 6, 7]], ['White', [2, 4]], ['Black', [3, 5]]], { count: 64, wave: 0.18, slideSpeed: 1 }),
  // (After the user's second set of references: fine ribs fading into a smooth grainy middle, a
  // peak of light, a pink pane, wide ribs that draw the light into tall spikes.)
  flutedPreset('fluted-crimson-veil', 'Crimson Veil', [['#160505', 0.08, 0.1], ['#ee3c26', 0.86, 0.1], ['#f4483c', 0.1, 0.42], ['#b21c2a', 0.5, 0.32], ['#120707', 0.88, 0.46], ['#f78c7c', 0.06, 0.92], ['#d62e46', 0.5, 0.86], ['#3a0a10', 0.94, 0.88]],
    [['Red', [1, 2, 6]], ['Blush', [5]], ['Deep red', [3]], ['Black', [0, 4, 7]]], { count: 64, strength: 3.2, light: 2.4, shadow: 1, curve: 0.25, irregular: 0, maskShape: 'band', maskAngle: 90, maskInvert: true, maskX: 0.54, maskH: 0.16, maskFeather: 0.3, maskBevel: 0 },
    { added: '2026-11-12', soft: 1.6, grain: 0.16, grainSize: 1.5, glow: 0.12, vignette: 0, extra: FLUTE_VEIL }),
  flutedPreset('fluted-blue-peak', 'Blue Peak', [['#000000'], ['#000000'], ['#041c58'], ['#0a58c4'], ['#2c9fe2'], ['#9ccdf0'], ['#ecd6e4'], ['#f58a96'], ['#f04452'], ['#b81c34']],
    [['Night', [0, 1]], ['Blue', [2, 3]], ['Sky', [4, 5]], ['Light', [6]], ['Red', [7, 8, 9]]], { count: 64, strength: 2.4, light: 1, shadow: 0.6, curve: 0.2, irregular: 0 },
    { added: '2026-11-12', at: PEAK_AT, shape: PEAK_SHAPE, grain: 0.07, glow: 0.1, vignette: 0 }),
  flutedPreset('fluted-pink-pane', 'Pink Pane', [['#ff62a6', 0.1, 0.06], ['#ff8cbc', 0.8, 0.08], ['#ff9cc8', 0.3, 0.3], ['#c23c68', 0.72, 0.4], ['#f26a9c', 0.2, 0.56], ['#ffe6cc', 0.9, 0.62], ['#e8467e', 0.14, 0.9], ['#ffd8c0', 0.62, 0.9], ['#fff0dc', 0.95, 0.95]],
    [['Pink', [0, 1, 2, 4]], ['Rose', [3, 6]], ['Cream', [5, 7, 8]]], { count: 56, strength: 3.4, light: 1.1, shadow: 0.6, curve: 0.3, irregular: 0.1, wave: 0.7, tilt: 0.6 },
    { added: '2026-11-12', soft: 1.5, grain: 0.06, glow: 0.12, vignette: 0 }),
  flutedPreset('fluted-periwinkle', 'Periwinkle Spires', [['#aeb6d4', 0.1, 0.04], ['#f6e6d2', 0.74, 0.1], ['#f8ecd8', 0.95, 0.22], ['#6c80cc', 0.2, 0.3], ['#586e9c', 0.6, 0.34], ['#5a72c8', 0.3, 0.52], ['#f2e6da', 0.9, 0.5], ['#8494d4', 0.1, 0.72], ['#cce8e6', 0.6, 0.66], ['#566a86', 0.72, 0.78], ['#b4a4e4', 0.2, 0.96], ['#d2ecea', 0.9, 0.92]],
    [['Periwinkle', [3, 5, 7]], ['Slate', [0, 4, 9]], ['Cream', [1, 2, 6]], ['Aqua', [8, 11]], ['Lilac', [10]]], { count: 26, strength: 5, light: 0.25, shadow: 0.3, curve: 0.9, irregular: 0.3, wave: 0.35, spire: 0.9 },
    { added: '2026-11-12', soft: 1.2, grain: 0.07, glow: 0.1, vignette: 0, tags: ['lightgrid'], extra: SPIRE_CTL }),
  flutedPreset('fluted-aurora-peak', 'Aurora Peak', [['#000000'], ['#000000'], ['#042e2a'], ['#0a8a6a'], ['#3cd8a8'], ['#a8f0d0'], ['#f4fbe4'], ['#d0b0f8'], ['#9a5cf0'], ['#4a1aa8']],
    [['Night', [0, 1]], ['Green', [2, 3]], ['Mint', [4, 5]], ['Light', [6]], ['Violet', [7, 8, 9]]], { count: 64, strength: 2.4, light: 1, shadow: 0.6, curve: 0.2, irregular: 0 },
    { added: '2026-11-12', at: PEAK_AT, shape: PEAK_SHAPE, grain: 0.07, glow: 0.1, vignette: 0 }),
  flutedPreset('fluted-solar-veil', 'Solar Veil', [['#0e0803', 0.08, 0.1], ['#f29a1c', 0.86, 0.1], ['#f6ae2c', 0.1, 0.42], ['#b8540c', 0.5, 0.32], ['#0c0703', 0.88, 0.46], ['#fbe2a0', 0.06, 0.92], ['#e87a14', 0.5, 0.86], ['#2e1404', 0.94, 0.88]],
    [['Amber', [1, 2, 6]], ['Glow', [5]], ['Copper', [3]], ['Black', [0, 4, 7]]], { count: 64, strength: 3.2, light: 2.4, shadow: 1, curve: 0.25, irregular: 0, maskShape: 'band', maskAngle: 90, maskInvert: true, maskX: 0.54, maskH: 0.16, maskFeather: 0.3, maskBevel: 0 },
    { added: '2026-11-12', soft: 1.6, grain: 0.16, grainSize: 1.5, glow: 0.12, vignette: 0, extra: FLUTE_VEIL }),
  flutedPreset('fluted-mint-spires', 'Mint Spires', [['#0c2a26', 0.1, 0.04], ['#e8f6d8', 0.74, 0.1], ['#f2fae0', 0.95, 0.22], ['#1c8a72', 0.2, 0.3], ['#0e4a44', 0.6, 0.34], ['#16a080', 0.3, 0.52], ['#eaf6dc', 0.9, 0.5], ['#3ab89a', 0.1, 0.72], ['#f4dcc0', 0.6, 0.66], ['#0c3a36', 0.72, 0.78], ['#f0b890', 0.2, 0.96], ['#fae8cc', 0.9, 0.92]],
    [['Mint', [3, 5, 7]], ['Deep green', [0, 4, 9]], ['Light', [1, 2, 6]], ['Sand', [8, 11]], ['Peach', [10]]], { count: 26, strength: 5, light: 0.25, shadow: 0.3, curve: 0.9, irregular: 0.3, wave: 0.35, spire: 0.9 },
    { added: '2026-11-12', soft: 1.2, grain: 0.07, glow: 0.1, vignette: 0, extra: SPIRE_CTL }),
  // ---- Velvet flames: soft flames, smoke and liquid light under film grain (the Soft flame style).
  flamePreset('flame-orchid', 'Orchid Flame', [[0, '#05031a', 'Night'], [0.3, '#1c1456', 'Indigo'], [0.55, '#6c3a9c', 'Violet'], [0.76, '#c45aa2', 'Magenta'], [0.92, '#f08cb2', 'Pink'], [1, '#f9c4cc', 'Core']],
    { layout: 'plume', lean: -30, width: 0.24, reach: 1.2, size: 0.85, softness: 1, turbulence: 1.8, detail: 1.4, stretch: 2.6, cx: 0.47, cy: 0.5, contrast: 0.85, vary: 0.5, seed: 5 }),
  flamePreset('flame-opal-smoke', 'Opal Smoke', [[0, '#030304', 'Black'], [0.3, '#141e4a', 'Deep blue'], [0.5, '#5a9ad8', 'Blue'], [0.68, '#c48ad2', 'Lilac'], [0.86, '#f09aa2', 'Pink'], [1, '#f6b496', 'Salmon']],
    { layout: 'bloom', count: 0, lean: 35, width: 0.4, reach: 0.8, softness: 1, turbulence: 2.4, detail: 0.9, stretch: 1.2, cx: 0.52, cy: 0.5, contrast: 0.85, vary: 0.8, seed: 12 }),
  flamePreset('flame-ember-signal', 'Ember Signal', [[0, '#060607', 'Black'], [0.3, '#7a1612', 'Deep red'], [0.54, '#e23c1a', 'Red'], [0.72, '#f28a4c', 'Orange'], [0.9, '#9a96e0', 'Periwinkle'], [1, '#b6c0f6', 'Core']],
    { layout: 'plume', lean: 8, width: 0.3, reach: 1.6, softness: 0.8, turbulence: 1.3, detail: 1.3, stretch: 3, cx: 0.5, cy: 0.58, contrast: 1.3, vary: 0.6, seed: 21 }),
  flamePreset('flame-solar-tongues', 'Solar Tongues', [[0, '#f7df9e', 'Sky'], [0.24, '#f5a85c', 'Glow'], [0.42, '#ea432b', 'Flame'], [0.6, '#b62a22', 'Ember'], [0.8, '#5c1a30', 'Plum'], [1, '#371836', 'Shade']],
    { layout: 'tongues', count: 2.6, reach: 0.36, width: 0.22, softness: 0.7, turbulence: 1.4, detail: 1.4, stretch: 3, cy: 0.56, contrast: 1, vary: 0.3, seed: 7 }),
  flamePreset('flame-teal-marble', 'Tidal Marble', [[0, '#0b1a32', 'Deep'], [0.36, '#165068', 'Teal'], [0.62, '#5a9aa2', 'Sea'], [0.84, '#b9cdb9', 'Foam'], [1, '#eedfb2', 'Cream']],
    { layout: 'ribbons', count: 1.1, width: 0.22, softness: 0.55, turbulence: 2.2, detail: 1.1, stretch: 1.4, lean: 20, contrast: 1.25, vary: 0.25, seed: 9 }),
  flamePreset('flame-moon-wave', 'Moon Wave', [[0, '#12161c', 'Night'], [0.15, '#34424f', 'Slate'], [0.4, '#8fb0cc', 'Haze'], [0.66, '#b9d0de', 'Mist'], [0.9, '#e9e2bc', 'Pale'], [1, '#f7e7a2', 'Light']],
    { layout: 'wave', count: 1.7, reach: 0.46, width: 0.08, softness: 1.5, turbulence: 0.25, detail: 0.9, stretch: 1.5, cy: 0.46, contrast: 1.6, vary: 0.15, seed: 2 }),
  flamePreset('flame-indigo-drift', 'Indigo Drift', [[0, '#3b1d27', 'Maroon'], [0.36, '#46284a', 'Plum'], [0.62, '#5a48a6', 'Violet'], [0.84, '#6878e0', 'Periwinkle'], [1, '#7e8ef4', 'Core']],
    { layout: 'plume', lean: 162, width: 0.28, reach: 1.2, size: 1, softness: 0.9, turbulence: 1.4, detail: 1.1, stretch: 2.2, cx: 0.6, cy: 0.34, contrast: 1, vary: 0.35, seed: 14 }),
  flamePreset('flame-blue-limb', 'Blue Limb', [[0, '#bcbcb6', 'Haze'], [0.2, '#7f9cc4', 'Sky'], [0.36, '#1f56ae', 'Blue'], [0.48, '#0a1a52', 'Navy'], [0.545, '#1c50b0', 'Rim blue'], [0.6, '#ece2cc', 'Light'], [0.655, '#f28c1c', 'Fire'], [0.7, '#3a0c06', 'Shadow'], [1, '#120303', 'Planet']],
    { layout: 'bloom', count: 0, width: 1, reach: 1, softness: 0.3, turbulence: 0.04, detail: 0.8, stretch: 1, cx: 0.12, cy: 1.2, contrast: 1, vary: 0, seed: 4, sway: 0.5 }, { grain: 0.26 }),
  flamePreset('flame-rust-tulip', 'Rust Tulip', [[0, '#a9d2e2', 'Sky'], [0.16, '#f3f3f1', 'Paper'], [0.36, '#f1ece8', 'Paper light'], [0.58, '#d8a294', 'Blush'], [0.78, '#a2432f', 'Rust'], [1, '#7c2618', 'Core']],
    { layout: 'bloom', count: 3, width: 0.17, reach: 1.5, softness: 1, turbulence: 0.5, detail: 1.1, stretch: 1.6, cy: 0.52, contrast: 0.75, vary: 0.3, seed: 6 }, { grain: 0.28 }),
  flamePreset('flame-emerald-plume', 'Emerald Plume', [[0, '#020605', 'Black'], [0.3, '#06302a', 'Pine'], [0.55, '#0e8a64', 'Emerald'], [0.78, '#5adca0', 'Mint'], [0.93, '#c8f4c4', 'Pale'], [1, '#f6fbdc', 'Core']],
    { layout: 'plume', lean: 24, width: 0.22, reach: 1.3, size: 0.85, softness: 1, turbulence: 1.7, detail: 1.5, stretch: 2.8, cx: 0.5, cy: 0.52, contrast: 1.1, vary: 0.45, seed: 31 }),
  flamePreset('flame-gilded-ribbons', 'Gilded Ribbons', [[0, '#070504', 'Black'], [0.36, '#3a2208', 'Bronze'], [0.62, '#a86a14', 'Amber'], [0.84, '#f0bc4a', 'Gold'], [1, '#fdf0c0', 'Light']],
    { layout: 'ribbons', count: 1.3, width: 0.2, softness: 0.5, turbulence: 2.4, detail: 1, stretch: 1.8, lean: -25, contrast: 1.6, vary: 0.3, seed: 17 }),
  flamePreset('flame-rose-wave', 'Rose Wave', [[0, '#1c0a1c', 'Plum'], [0.3, '#5a1c44', 'Wine'], [0.58, '#d0527a', 'Rose'], [0.84, '#f6a48c', 'Peach'], [1, '#fde6c4', 'Light']],
    { layout: 'wave', count: 2, reach: 0.4, width: 0.1, softness: 1.1, turbulence: 0.9, detail: 1, stretch: 1.6, lean: -12, cy: 0.5, contrast: 1, vary: 0.3, seed: 8 }),
  flamePreset('flame-cobalt-tongues', 'Cobalt Tongues', [[0, '#e4ecf4', 'Sky'], [0.24, '#9ec4f0', 'Ice'], [0.44, '#2a6ae0', 'Cobalt'], [0.62, '#1430a0', 'Deep blue'], [0.82, '#0a0e3a', 'Night'], [1, '#04040e', 'Shade']],
    { layout: 'tongues', count: 2.2, reach: 0.4, width: 0.22, softness: 0.7, turbulence: 1.6, detail: 1.3, stretch: 3.2, cy: 0.72, contrast: 1, vary: 0.3, seed: 25 }),
  reliefPreset('navy-wells', 'Navy Wells', RELIEF.NAVY, 1, { layout: 'wells', scale: 0.5, depth: 0.6, warm: 0.9, gloss: 0.6, glow: 0.5, height: 0.5, swing: 0.5, flow: 0.5 }, { glow: 0.12 }),
  reliefPreset('copper-wells', 'Copper Wells', RELIEF.COPPER, 5, { layout: 'wells', scale: 0.5, depth: 0.6, warm: 0.9, gloss: 0.6, glow: 0.5, height: 0.5, swing: 0.5, flow: 0.5 }, { glow: 0.12 }),
  reliefPreset('silver-wells', 'Silver Wells', RELIEF.SILVER, 2, { layout: 'wells', scale: 0.55, depth: 0.55, warm: 0.8, gloss: 0.65, glow: 0.4, height: 0.45, swing: 0.5, flow: 0.5 }, { glow: 0.12 }),
  reliefPreset('graphite-slabs', 'Graphite Slabs', RELIEF.GRAPHITE, 0, { layout: 'slabs', slab: 'interlock', scale: 0.5, depth: 0.4, gloss: 0.8, glow: 0.4, light: 60, falloff: 0.5, swing: 0.5 }, { glow: 0.1, vignette: 0.1 }),
  reliefPreset('desert-slabs', 'Desert Slabs', RELIEF.DESERT, 1, { layout: 'slabs', slab: 'interlock', scale: 0.5, depth: 0.45, gloss: 0.8, glow: 0.4, light: 120, falloff: 0.5, swing: 0.5 }, { glow: 0.1, vignette: 0.1 }),
  reliefPreset('midnight-steps', 'Midnight Steps', RELIEF.MIDNIGHT, 1, { layout: 'slabs', slab: 'steps', scale: 0.5, depth: 0.45, gloss: 0.8, glow: 0.5, light: 60, falloff: 0.5, swing: 0.5 }, { glow: 0.15, vignette: 0.1 }),
  reliefPreset('titanium-arches', 'Titanium Arches', RELIEF.TITANIUM, 1, { layout: 'slabs', slab: 'arches', scale: 0.5, depth: 0.45, gloss: 0.8, glow: 0.4, light: 120, falloff: 0.5, swing: 0.5 }, { glow: 0.1, vignette: 0.1 }),
  reliefPreset('onyx-capsules', 'Onyx Capsules', RELIEF.ONYX, 3, { layout: 'slabs', slab: 'capsules', scale: 0.5, depth: 0.4, gloss: 0.8, glow: 0.35, light: 60, falloff: 0.45, swing: 0.5 }, { glow: 0.1, vignette: 0.12 }),
  reliefPreset('liquid-neon', 'Liquid Neon', RELIEF.NEON, 21, { layout: 'liquid', scale: 1, width: 0.5, depth: 1, gloss: 0.7, warm: 0.9, light: 120, height: 0.05, falloff: 0.1, swing: 0.2 }, { glow: 0.3, vignette: 0.05 }),
  reliefPreset('liquid-ember', 'Liquid Ember', RELIEF.EMBER, 9, { layout: 'liquid', scale: 1, width: 0.6, depth: 1, gloss: 0.72, warm: 0.9, light: 40, height: 0.05, falloff: 0.1, swing: 0.2 }, { glow: 0.3, vignette: 0.05 }),
  reliefPreset('liquid-aurora', 'Liquid Aurora', RELIEF.AURORA, 33, { layout: 'liquid', scale: 0.95, width: 0.55, depth: 1, gloss: 0.72, warm: 0.8, light: 150, height: 0.05, falloff: 0.1, swing: 0.2 }, { glow: 0.3, vignette: 0.05 }),
  reliefPreset('ember-crest', 'Ember Crest', RELIEF.CREST, 3, { layout: 'crest', scale: 0.9, width: 0.55, depth: 0.45, warm: 0.85, gloss: 0.8, glow: 0.6, light: 80, swing: 0.4, flow: 0.5 }, { glow: 0.4, vignette: 0.2 }),
  reliefPreset('violet-crest', 'Violet Crest', RELIEF.VIOLET, 5, { layout: 'crest', scale: 0.8, width: 0.5, depth: 0.4, warm: 0.8, gloss: 0.8, glow: 0.7, light: 100, swing: 0.4, flow: 0.5 }, { glow: 0.45, vignette: 0.2 }),
  reliefPreset('ice-crest', 'Ice Crest', RELIEF.ICE, 8, { layout: 'crest', scale: 0.7, width: 0.45, depth: 0.5, warm: 0.6, gloss: 0.8, glow: 0.6, light: 60, swing: 0.4, flow: 0.5 }, { glow: 0.4, vignette: 0.2 }),
  // ---- Flowing folds: smooth sheets of light, from the user's phone wallpaper reference.
  foldsPreset('slate-fold', 'Slate Fold', FOLDS.SLATE, 19, { sheets: 2, angle: -55, bend: 0.7, wave: 0.3 }),
  foldsPreset('sage-curve', 'Sage Curve', FOLDS.SLATE, 8, { sheets: 1, angle: 40, bend: 0.8, wave: 0.2 }),
  foldsPreset('teal-ribbon', 'Teal Ribbon', FOLDS.SLATE, 69, { sheets: 1, angle: -20, bend: 1, wave: 0.1 }),
  foldsPreset('mist-layers', 'Mist Layers', FOLDS.SLATE, 80, { sheets: 3, angle: -45, bend: 0.4, wave: 0.6 }),
  foldsPreset('night-fold', 'Night Fold', FOLDS.MIDNIGHT, 63, { sheets: 2, angle: 60, bend: 0.9, wave: 0.2 }),
  foldsPreset('plum-fold', 'Plum Fold', FOLDS.PLUM, 107, { sheets: 2, angle: -80, bend: 0.5, wave: 0.3 }),
  foldsPreset('forest-fold', 'Forest Fold', FOLDS.FOREST, 129, { sheets: 3, angle: 35, bend: 0.8, wave: 0.3 }),
  foldsPreset('mocha-fold', 'Mocha Fold', FOLDS.MOCHA, 52, { sheets: 2, angle: -70, bend: 0.3, wave: 0.7 }),
  foldsPreset('graphite-fold', 'Graphite Fold', FOLDS.GRAPHITE, 36, { sheets: 3, angle: 20, bend: 0.6, wave: 0.5 }),
  foldsPreset('rose-gold-fold', 'Rose Gold Fold', FOLDS.ROSE, 96, { sheets: 2, angle: 15, bend: 0.6, wave: 0.4 }),
  // ---- Ambience: muted blurs swept along a diagonal, from the user's references.
  ambGlow('amb-burnt-glow', 'Burnt Glow', [[0.2, 0.04, '#f1efee', 'Light'], [0.52, 0.02, '#eeebe9', 'Light'], [0.82, 0.06, '#e9e4e1', 'Light'], [0.04, 0.42, '#a39a95', 'Haze'], [0.62, 0.42, '#dd8130', 'Glow'], [0.86, 0.62, '#c25a1c', 'Ember'], [0.5, 0.7, '#8a3a16', 'Ember'], [0.72, 0.94, '#5a2410', 'Shade'], [0.16, 0.9, '#170d0b', 'Dark'], [0.02, 0.98, '#0e0808', 'Dark']], { seed: 5, soft: 1.5 }),
  ambGlow('amb-peach-lantern', 'Peach Lantern', [[0.1, 0.06, '#74726c', 'Grey'], [0.92, 0.1, '#6a6862', 'Grey'], [0.62, 0.2, '#e9984c', 'Flame'], [0.46, 0.32, '#eba75e', 'Flame'], [0.03, 0.37, '#d2c9b8', 'Pale light'], [0.97, 0.39, '#d6cdbc', 'Pale light'], [0.5, 0.48, '#f2c08e', 'Peach'], [0.56, 0.62, '#f4cba0', 'Peach'], [0.42, 0.76, '#f6d9ba', 'Cream'], [0.08, 0.72, '#6c6a62', 'Grey'], [0.9, 0.78, '#5c5a54', 'Shade'], [0.2, 0.97, '#56544e', 'Shade'], [0.8, 0.98, '#56544e', 'Shade']], { seed: 11, soft: 1.4 }),
  flamePreset('amb-crimson-spray', 'Crimson Spray', [[0, '#a8242e', 'Spray'], [0.5, '#c8525a', 'Mist'], [1, '#ffffff', 'Paper']],
    { layout: 'bloom', count: 0, lean: -40, width: 0.25, reach: 3, softness: 0.7, turbulence: 0.6, detail: 0.9, stretch: 1.2, cx: 0.5, cy: 0.5, contrast: 0.8, vary: 0.2, spray: 1, seed: 8, flow: 0.8 }, { group: 'ambience', grain: 0.04, grainSize: 1 }),
  ambience('muted-tide', 'Muted Tide', AMB.TIDE, 3),
  ambience('quiet-mood', 'Quiet Mood', AMB.QUIET, 5, { glow: true }),
  ambience('sage-ambience', 'Sage Ambience', AMB.SAGE, 7, { flip: true }),
  ambience('honey-dusk', 'Honey Dusk', AMB.GOLDEN, 9, { glow: true }),
  ambience('mocha-ambience', 'Mocha Ambience', AMB.MOCHA, 11),
  ambience('rose-smoke', 'Rose Smoke', AMB.ROSE, 13, { glow: true, flip: true }),
  ambience('midnight-ambience', 'Midnight Ambience', AMB.MIDNIGHT, 15, { flip: true }),
  ambience('lilac-dusk', 'Lilac Dusk', AMB.LILAC, 17, { glow: true }),
  ambience('pearl-ambience', 'Pearl Ambience', AMB.PEARL, 19, { vignette: 0.15 }),
  ambience('ember-mood', 'Ember Mood', AMB.EMBER, 21, { glow: true, flip: true }),
  ambience('lagoon-ambience', 'Lagoon Ambience', AMB.LAGOON, 23),
  ambience('blue-hour-haze', 'Blue Hour Haze', AMB.BLUE_HOUR, 25, { glow: true }),
  // ---- Black: black and grey smoke, light and fog, from the user's reference tiles.
  blackPreset('black-smoke', 'Black Smoke', [[0, '#0a0a0c', 'Black'], [0.3, '#131315', 'Black'], [0.6, '#1e1e20', 'Smoke'], [1, '#2e2e30', 'Smoke']], 8, { mode: 'noise', noiseScale: 0.4 }, { warp: 0.3, liquid: 0.2, blur: 0.7 }),
  blackPreset('charcoal-veil', 'Charcoal Veil', [[0, '#0e0f11', 'Edge'], [0.3, '#2c2c2d', 'Light'], [0.47, '#202022', 'Shade'], [0.66, '#2b2b2d', 'Light'], [0.86, '#151617', 'Edge'], [1, '#0d0e10', 'Edge']], 3, { mode: 'linear', angle: 0 }, { warp: 0.3, warpScale: 0.4, warpStretch: 2, blur: 1.4, motionBlur: 1.5 }),
  blackPreset('ash-fade', 'Ash Fade', [[0, '#5c5c5c', 'Sky'], [0.25, '#4a4a4a', 'Sky'], [0.45, '#262626', 'Smoke'], [0.6, '#141414', 'Black'], [0.8, '#1a1a1a', 'Black'], [1, '#222222', 'Ground']], 5, { mode: 'linear', angle: 90 }, { warp: 0.4, warpScale: 0.45, warpDetail: 3, liquid: 0.25, blur: 0.8 }),
  blackPreset('smoke-curtain', 'Smoke Curtain', [[0, '#0c0c0d', 'Black'], [0.18, '#121213', 'Black'], [0.32, '#3a3a3a', 'Smoke'], [0.42, '#5c5c5c', 'Light'], [0.54, '#2e2e2e', 'Smoke'], [0.66, '#1c1c1c', 'Black'], [0.8, '#3c3c3c', 'Smoke'], [0.92, '#5e5e5e', 'Light'], [1, '#4a4a4a', 'Smoke']], 4, { mode: 'linear', angle: 0 }, { warp: 0.4, warpScale: 0.6, warpDetail: 4, liquid: 0.3, blur: 0.7, motionBlur: 0.8 }),
  ambience('graphite-glow', 'Graphite Glow', AMB.GRAPHITE, 27, { glow: true, group: 'black', grain: 0.1 }),
  blackPreset('ink-fog', 'Ink Fog', [[0, '#07090c', 'Ink'], [0.35, '#0f1318', 'Ink'], [0.65, '#1b222a', 'Fog'], [1, '#2c343e', 'Fog']], 14, { mode: 'noise', noiseScale: 0.35 }, { warp: 0.35, liquid: 0.25, blur: 0.8 }),
  blackPreset('shadow-beam', 'Shadow Beam', [[0, '#060607', 'Black'], [0.3, '#0a0a0b', 'Black'], [0.46, '#2e2e30', 'Beam'], [0.52, '#444446', 'Light'], [0.6, '#141415', 'Black'], [1, '#050506', 'Black']], 19, { mode: 'linear', angle: 8 }, { warp: 0.2, warpStretch: 2, warpStretchAngle: 98, blur: 1.2, motionBlur: 1.8, motionAngle: 98 }, { vignette: 0.3 }),
  ambience('onyx-bands', 'Onyx Bands', AMB.ONYX, 29, { group: 'black', grain: 0.1 }),
  blackPreset('storm-grey', 'Storm Grey', [[0, '#0e0f10', 'Shadow'], [0.35, '#232528', 'Cloud'], [0.62, '#404347', 'Cloud'], [0.85, '#63666a', 'Light'], [1, '#7c7f83', 'Light']], 17, { mode: 'noise', noiseScale: 0.4 }, { warp: 0.25, warpScale: 0.45, liquid: 0.25, blur: 0.7 }),
  blackPreset('carbon-grain', 'Carbon Grain', [[0, '#555557', 'Light'], [0.3, '#262628', 'Carbon'], [0.65, '#0d0d0e', 'Black'], [1, '#050505', 'Black']], 23, { mode: 'linear', angle: 45 }, { warp: 0.25, liquid: 0.15, blur: 0.4 }, { grain: 0.28, vignette: 0.25 }),
  blackPreset('obsidian-glow', 'Obsidian Glow', [[0, '#6a6a6d', 'Glow'], [0.25, '#343436', 'Glow'], [0.55, '#111112', 'Black'], [1, '#050506', 'Black']], 31, { mode: 'radial', cx: 0.5, cy: 1, zoom: 1.6 }, { warp: 0.12, liquid: 0.1, blur: 0.5 }),
  { ...foldsPreset('black-silk', 'Black Silk', ['#070708', '#0d0d0e', '#1c1c1e', '#3e3e42', '#7a7a7e', '#b4b4b6'], 37, { sheets: 2, angle: 50, bend: 0.7, wave: 0.3 }), tags: ['new', 'black', 'gradient'] },
  // ---- Garden Haze: flowers swept past the lens, from the user's references.
  gardenHaze('garden-light', 'Garden Light', [[0, 0.62, '#e3a83c', 'Gold'], [0.1, 0.78, '#d8b46a', 'Gold'], [0.3, 0.2, '#c6cbec', 'Haze'], [0.45, 0.45, '#a8b1dc', 'Blue'], [0.62, 0.12, '#4f5d9e', 'Deep'], [0.78, 0.5, '#7e8bc8', 'Blue'], [0.6, 0.82, '#5f6caa', 'Deep'], [0.35, 0.95, '#dadcf0', 'Haze'], [0.95, 0.04, '#b8834e', 'Amber'], [0.95, 0.9, '#909ad2', 'Blue']], 3, { broad: true, angle: 40 }),
  gardenHaze('lilac-motion', 'Lilac Motion', [[0.1, 0.1, '#9d7cb8', 'Purple'], [0.45, 0.15, '#d8a7d9', 'Lilac'], [0.85, 0.2, '#c99bd0', 'Lilac'], [0.7, 0.45, '#2e2b27', 'Shadow'], [0.3, 0.5, '#c590c2', 'Pink'], [0.95, 0.55, '#3a3a2c', 'Shadow'], [0.15, 0.82, '#8f6aa8', 'Purple'], [0.5, 0.85, '#34362a', 'Shadow'], [0.85, 0.9, '#b67bb9', 'Pink'], [0.05, 0.45, '#8a70b0', 'Purple']], 5, { broad: true, angle: 150 }),
  gardenHaze('rose-color', 'Rose Color', [[0.05, 0.1, '#2a1a18', 'Shadow'], [0.4, 0.15, '#c4555c', 'Rose'], [0.75, 0.2, '#e2858c', 'Pink'], [0.95, 0.05, '#3a2220', 'Shadow'], [0.2, 0.5, '#8c2128', 'Red'], [0.55, 0.45, '#d36572', 'Pink'], [0.85, 0.6, '#c24b51', 'Rose'], [0.15, 0.9, '#1a2412', 'Leaf'], [0.6, 0.85, '#b93b45', 'Red'], [0.95, 0.95, '#2f5b1f', 'Leaf']], 7, { broad: true, angle: 165 }),
  gardenHaze('peony-streaks', 'Peony Streaks', [[0.1, 0.1, '#d9637a', 'Pink'], [0.5, 0.15, '#2d3e26', 'Leaf'], [0.85, 0.25, '#e07a8c', 'Pink'], [0.3, 0.45, '#1e2a18', 'Shadow'], [0.65, 0.5, '#c95a70', 'Pink'], [0.15, 0.75, '#5a7040', 'Leaf'], [0.5, 0.85, '#e88a9a', 'Pink'], [0.9, 0.8, '#2a3a22', 'Leaf']], 9, { angle: 120 }),
  gardenHaze('blush-sweep', 'Blush Sweep', [[0.1, 0.1, '#d8bfa6', 'Cream'], [0.6, 0.1, '#f2cddb', 'Blush'], [0.3, 0.4, '#8a8a4a', 'Olive'], [0.75, 0.45, '#f0c6d6', 'Blush'], [0.2, 0.8, '#e9b4c6', 'Pink'], [0.6, 0.85, '#f5d6e2', 'Blush'], [0.95, 0.7, '#d998b0', 'Pink'], [0.45, 0.6, '#a89a70', 'Olive']], 11, { angle: 125, scale: 1, stretch: 1.6 }),
  gardenHaze('fern-light', 'Fern Light', [[0.2, 0.15, '#a9b982', 'Sage'], [0.6, 0.1, '#2b4a2b', 'Leaf'], [0.5, 0.4, '#dce6bc', 'Light'], [0.85, 0.5, '#4b6b3b', 'Leaf'], [0.2, 0.65, '#c9d9a9', 'Light'], [0.6, 0.85, '#0f1b10', 'Shadow'], [0.9, 0.9, '#1b2b19', 'Shadow'], [0.05, 0.95, '#8ba171', 'Sage']], 13, { angle: 95, scale: 0.9, stretch: 1.4 }),
  gardenHaze('lavender-field', 'Lavender Field', [[0.1, 0.1, '#9f9ec0', 'Lavender'], [0.45, 0.2, '#4f5d4c', 'Leaf'], [0.8, 0.15, '#b4b2d6', 'Lavender'], [0.3, 0.5, '#8486a8', 'Blue'], [0.7, 0.55, '#5f735f', 'Leaf'], [0.15, 0.85, '#adabcd', 'Lavender'], [0.55, 0.85, '#7d8ab0', 'Blue'], [0.95, 0.85, '#3e4a3a', 'Shadow']], 15, { angle: 110 }),
  gardenHaze('indigo-night', 'Indigo Night', [[0.1, 0.1, '#191823', 'Night'], [0.45, 0.2, '#5a578a', 'Indigo'], [0.85, 0.15, '#2a2838', 'Night'], [0.3, 0.5, '#8e8bb8', 'Lavender'], [0.7, 0.55, '#3d3a56', 'Indigo'], [0.15, 0.85, '#4a4766', 'Indigo'], [0.6, 0.85, '#a9a6cc', 'Lavender'], [0.95, 0.75, '#14131c', 'Night']], 17, { angle: 75 }),
  gardenHaze('apricot-bloom', 'Apricot Bloom', [[0.1, 0.1, '#f2a066', 'Apricot'], [0.5, 0.1, '#fbd2b2', 'Peach'], [0.9, 0.2, '#e9853f', 'Orange'], [0.3, 0.5, '#f7c296', 'Peach'], [0.7, 0.5, '#c8803f', 'Amber'], [0.15, 0.85, '#ef8a45', 'Orange'], [0.6, 0.85, '#fde0c6', 'Peach'], [0.95, 0.85, '#f1b081', 'Apricot']], 19, { angle: 135, scale: 0.9 }),
  gardenHaze('red-dahlia', 'Red Dahlia', [[0.1, 0.1, '#2a120d', 'Shadow'], [0.45, 0.15, '#b03a3e', 'Red'], [0.8, 0.2, '#5b2721', 'Wine'], [0.3, 0.5, '#c2575a', 'Red'], [0.7, 0.55, '#1c1812', 'Shadow'], [0.15, 0.85, '#862a29', 'Wine'], [0.6, 0.85, '#d06a68', 'Red'], [0.95, 0.85, '#2f3a1c', 'Leaf']], 21, { angle: 100 }),
  gardenHaze('crocus-glow', 'Crocus Glow', [[0.1, 0.1, '#b39fcd', 'Lilac'], [0.45, 0.05, '#f0a640', 'Saffron'], [0.85, 0.2, '#d4bbd8', 'Lilac'], [0.3, 0.5, '#9a82a8', 'Violet'], [0.7, 0.5, '#dcc4de', 'Lilac'], [0.15, 0.85, '#c8a2a6', 'Rose'], [0.6, 0.88, '#b79fca', 'Lilac'], [0.95, 0.8, '#e8b04a', 'Saffron']], 23, { broad: true, angle: 60, scale: 0.7 }),
  gardenHaze('sage-meadow', 'Sage Meadow', [[0.1, 0.1, '#3f4226', 'Moss'], [0.5, 0.15, '#8d9265', 'Sage'], [0.85, 0.2, '#5b5d39', 'Moss'], [0.3, 0.5, '#a8a07e', 'Straw'], [0.7, 0.55, '#6d673d', 'Moss'], [0.15, 0.85, '#2a3018', 'Shadow'], [0.55, 0.85, '#9b9b74', 'Sage'], [0.95, 0.85, '#c2b79a', 'Straw']], 25, { angle: 80 }),
  // ---- Moody botanicals: soft-focus flowers, foliage and pressed plants, from the user's nature references.
  terraWash('pale-bloom', 'Pale Bloom', [[0.5, 0.5, '#d9d3c3', 'Paper'], [0.4, 0.52, '#ebe9e2', 'Petals']], 3, { size: 0.95, pigment: 0.8, edges: 1.2, wetness: 0.55, centerMix: 1, center: '#57492a', stamens: 0.4, granulation: 0.6 }, { paper: 0.55, petals: true }),
  terraWash('ink-anemone', 'Ink Anemone', [[0.5, 0.5, '#6f7d6a', 'Paper'], [0.3, 0.78, '#5d7559', 'Leaf'], [0.45, 0.32, '#c9d0d8', 'Petals']], 5, { size: 0.95, petals: 6, pigment: 0.9, under: 1, centerMix: 1, center: '#1c2240', stamens: 1, wetness: 0.7 }, { blur: 0.3, paper: 0.4, petals: true }),
  terraWash('blue-petals', 'Blue Petals', [[0.5, 0.5, '#7d8d9e', 'Paper'], [0.66, 0.4, '#e3eaee', 'Petals'], [0.15, 0.88, '#b9c7d3', 'Shade']], 7, { size: 1, petals: 5, pigment: 0.85, wetness: 0.7, edges: 1.1, centerMix: 1, center: '#f2f4ef', stamens: 0.4 }, { blur: 0.3, paper: 0.35, petals: true }),
  terraWash('watercolor-canopy', 'Watercolor Canopy', [[0.5, 0.5, '#ece6d6', 'Paper'], [0.3, 0.2, '#8d9a6d', 'Sage'], [0.72, 0.18, '#d4a046', 'Ochre'], [0.5, 0.45, '#6f8e7a', 'Green'], [0.25, 0.6, '#5b7f95', 'Blue'], [0.75, 0.62, '#86a17a', 'Sage'], [0.4, 0.85, '#4f7591', 'Blue'], [0.85, 0.88, '#9aa877', 'Sage']], 9, { form: 'foliage', size: 0.34, pigment: 0.75, edges: 0.15, wetness: 0.75, blooms: 0.35 }, { blur: 0.14, paper: 0.5 }),
  terraWash('babys-breath', 'Baby\'s Breath', [[0.5, 0.5, '#1f2a1b', 'Paper'], [0.25, 0.2, '#e8ebe0', 'Flowers'], [0.8, 0.15, '#dfe4d8', 'Flowers'], [0.62, 0.38, '#e4e8dc', 'Flowers'], [0.18, 0.5, '#e8ebe2', 'Flowers'], [0.85, 0.55, '#dde2d4', 'Flowers'], [0.45, 0.62, '#e6e9de', 'Flowers'], [0.2, 0.85, '#e2e6da', 'Flowers'], [0.7, 0.82, '#e8ebe0', 'Flowers'], [0.5, 0.1, '#dfe4d8', 'Flowers'], [0.35, 0.32, '#e4e8dc', 'Flowers'], [0.9, 0.3, '#e8ebe2', 'Flowers'], [0.08, 0.68, '#dde2d4', 'Flowers']], 11, { form: 'foliage', size: 0.3, pigment: 0.95, wetness: 0.4, spread: 0.55 }, { blur: 0.08, paper: 0.35, zoom: 3.4, petals: true }),
  terraWash('amber-dusk', 'Amber Dusk', [[0.5, 0.5, '#131913', 'Paper'], [0.35, 0.3, '#a5772d', 'Amber'], [0.7, 0.2, '#7a4f33', 'Rust'], [0.25, 0.75, '#b08433', 'Amber'], [0.75, 0.7, '#2f4434', 'Moss'], [0.55, 0.5, '#46583f', 'Moss']], 13, { form: 'wash', size: 0.22, pigment: 0.85, wetness: 0.8, blooms: 0.3, edges: 0.4 }, { blur: 0.25, paper: 0.35 }),
  terraWash('fern-shadows', 'Fern Shadows', [[0.5, 0.5, '#17211a', 'Paper'], [0.3, 0.3, '#3f5a42', 'Green'], [0.6, 0.2, '#4d6a4c', 'Green'], [0.5, 0.6, '#36513b', 'Green'], [0.8, 0.55, '#557253', 'Light'], [0.25, 0.8, '#41603f', 'Green'], [0.7, 0.9, '#2f4a34', 'Green']], 15, { form: 'leaf', slender: 1, size: 0.5, pigment: 0.75, wetness: 0.6 }, { blur: 0.42, paper: 0.3 }),
  terraWash('sage-poppies', 'Sage Poppies', [[0.5, 0.5, '#a7b5a6', 'Paper'], [0.6, 0.2, '#eef1ea', 'Petals'], [0.45, 0.45, '#e9eee6', 'Petals'], [0.7, 0.68, '#f1f3ee', 'Petals'], [0.3, 0.85, '#e6ebe2', 'Petals']], 17, { form: 'sprig', size: 0.22, pigment: 0.6, buds: 1, edges: 0.9, centerMix: 1, center: '#c7cfc3' }, { petals: true }),
  terraWash('lily-pond', 'Lily Pond', [[0.5, 0.5, '#c6cec8', 'Paper'], [0.3, 0.3, '#aab9b6', 'Pads'], [0.7, 0.35, '#b1beba', 'Pads'], [0.45, 0.62, '#8e9a6c', 'Flowers'], [0.75, 0.75, '#a9b8b3', 'Pads'], [0.2, 0.8, '#b5c2bd', 'Pads'], [0.55, 0.15, '#8d9a6e', 'Flowers']], 19, { form: 'pond', size: 0.45, pigment: 0.35, edges: 0.8, centerMix: 1, center: '#5f6142', buds: 1 }, { paper: 0.5, petals: true }),
  terraWash('peach-veil', 'Peach Veil', [[0.5, 0.5, '#a9b3a6', 'Paper'], [0.95, 0.95, '#e6bfa8', 'Peach'], [0.05, 0.1, '#dcc0ac', 'Peach']], 21, { petals: 4, size: 1, pigment: 0.55, wetness: 0.6, edges: 0.9 }, { blur: 0.12, paper: 0.45, petals: true }),
  terraWash('ink-sprigs', 'Ink Sprigs', [[0.5, 0.5, '#e2d9c0', 'Paper'], [0.25, 0.15, '#7d8566', 'Ink'], [0.7, 0.12, '#78805f', 'Ink'], [0.5, 0.35, '#7d8566', 'Ink'], [0.2, 0.5, '#737b5b', 'Ink'], [0.8, 0.45, '#7a8263', 'Ink'], [0.4, 0.7, '#78805f', 'Ink'], [0.75, 0.78, '#727a5a', 'Ink'], [0.15, 0.9, '#7d8566', 'Ink']], 23, { form: 'sprig', size: 0.25, pigment: 0.6, buds: 1, edges: 0.8, centerMix: 1, center: '#5c6145' }, { blur: 0.06, paper: 0.5, zoom: 3.2, petals: true }),
  terraBlur('moss-focus', 'Moss Focus', [[0.15, 0.1, '#6f7a3e', 'Olive'], [0.8, 0.15, '#4c5a31', 'Moss'], [0.45, 0.45, '#9a6a2a', 'Amber'], [0.3, 0.7, '#6b4a2a', 'Bark'], [0.78, 0.68, '#4c6a80', 'Blue'], [0.1, 0.95, '#2a2f22', 'Shade'], [0.9, 0.95, '#3a4a3a', 'Shade']], 25, { blur: 0.48, warp: 0.25 }),
  terraBlur('tidal-blur', 'Tidal Blur', [[0.1, 0.1, '#16303a', 'Deep'], [0.7, 0.2, '#2c5a63', 'Teal'], [0.35, 0.42, '#5d7f80', 'Mist'], [0.8, 0.5, '#8a7b55', 'Ochre'], [0.2, 0.65, '#24444e', 'Teal'], [0.6, 0.8, '#0f2229', 'Deep'], [0.9, 0.95, '#3d6a70', 'Teal']], 27, { stretch: 3, angle: 0, warp: 1.2, liquid: 0.3, blur: 0.08, soft: 1.6, warpScale: 4 }),
  terraWash('dew-bokeh', 'Dew Bokeh', [[0.5, 0.5, '#24331f', 'Paper'], [0.5, 0.5, '#4a6340', 'Glow'], [0.15, 0.85, '#304529', 'Moss'], [0.3, 0.25, '#b9d2a2', 'Dew'], [0.72, 0.3, '#c3d9ad', 'Dew'], [0.55, 0.65, '#b4cc9c', 'Dew'], [0.25, 0.75, '#bdd4a5', 'Dew'], [0.8, 0.8, '#b9d2a2', 'Dew']], 29, { form: 'foliage', size: 0.3, pigment: 0.7, wetness: 0.6, edges: 0.1, under: 2, spread: 0.85 }, { blur: 0.32, paper: 0.35 }),
  {
    id: 'moss-marble',
    name: 'Moss Marble',
    tags: ['new', 'terra', 'gradient'],
    state: {
      gradient: { space: 'oklab', stops: stops([[0, '#0f2219'], [0.32, '#1f3d2c'], [0.47, '#335841'], [0.53, '#5d7f62'], [0.58, '#28493a'], [0.8, '#173430'], [1, '#0c1c24']]) },
      shape: { mode: 'noise', noiseScale: 0.35, noiseDetail: 2, wrap: 'mirror', repeat: 1.4, zoom: 1 },
      distort: { warp: 0.6, warpScale: 0.45, warpDetail: 2, liquid: 0.5, flow: 0.1, blur: 0.14, seed: 31 },
      effects: { grain: 0.1, grainBlend: 'softLight', glow: 0, vignette: 0.15 },
      texture: { type: 'paper', amount: 0.35, marks: 'both' },
      anim: { evolve: 1, drift: 0.04, duration: 18 },
    },
    controls: [C.stops([0, 6], 'Deep'), C.stops([1, 5], 'Green'), C.stop(2, 'Moss'), C.stop(3, 'Vein'), C.stop(4, 'Shade'), C.num('shape.noiseScale', 'Swirl size', 0.2, 2), ctl.warp, ctl.liquid, ctl.blur, ctl.grain, C.int('distort.seed', 'Seed', 0, 999), ctl.speed],
  },
  { ...silkWaves('deep-sea-silk', 'Deep Sea Silk', ['#7fa6ae', '#3e6b78', '#20485a', '#0d2633'], 33, { folds: 0.06, depth: 0.8, drape: 0.6, highlights: 0.5, lustre: 0.25, angle: 35, light: -70 }, { paper: 0.6, blur: 0.2 }), tags: ['new', 'terra', 'waves', 'gradient'] },
  // ---- Pastel waves: soft matte silk on paper, from the user's reference, and pastels.
  silkWaves('teal-silk', 'Teal Silk', ['#6fa3a3', '#3f7c7e', '#2a6164', '#143c40'], 3, { folds: 0.14, depth: 0.68, highlights: 0.35 }),
  silkWaves('lavender-silk', 'Lavender Silk', ['#f1ecf6', '#d9cdea', '#c2b2dc', '#9e8bbf'], 5),
  silkWaves('peach-silk', 'Peach Silk', ['#fdf1e8', '#f8d8c4', '#f0bfa3', '#d99a7c'], 7, { angle: -20, light: -130 }),
  silkWaves('mint-silk', 'Mint Silk', ['#eff8f3', '#d3ecdf', '#b5dcc9', '#89bfa5'], 9, { angle: 40 }),
  silkWaves('baby-blue-silk', 'Baby Blue Silk', ['#eff5fb', '#d4e4f4', '#b8d1ec', '#8fb1d8'], 11, { angle: 10, drape: 0.7 }),
  silkWaves('rose-silk', 'Rose Silk', ['#fbeff1', '#f3d3da', '#e8b7c3', '#cf8fa1'], 13, { angle: -35, light: -120, depth: 0.62 }),
  silkWaves('butter-silk', 'Butter Silk', ['#fdf8e8', '#f7ebc4', '#efdc9f', '#d6bd74'], 15, { angle: 30, folds: 0.16 }),
  silkWaves('lilac-haze-silk', 'Lilac Haze', ['#f6eef6', '#e3d0e6', '#cfb5d6', '#a98bb5'], 17, { folds: 0.06, depth: 0.4, angle: 55, drape: 0.7 }, { blur: 0.25 }),
  silkWaves('sage-silk', 'Sage Silk', ['#eef1e8', '#d5ddc9', '#bac7aa', '#8e9f7d'], 19, { angle: -15 }),
  silkWaves('cotton-candy-silk', 'Candy Silk', ['#fdf0f5', '#f2d6ec', '#d9d0f2', '#a9b9e6'], 21, { angle: 20, drape: 0.65 }),
  // ---- Ocean: the sea seen from high above, thirteen views.
  oceanPreset('turquoise-coast', 'Turquoise Coast', OCEAN_VIEW.TROPIC, 3, { angle: -35, shallows: 0.5, mottle: 0.4, specks: 0.25 }),
  oceanPreset('coral-atoll', 'Coral Atoll', OCEAN_VIEW.LAGOON, 15, { layout: 'atoll', land: 0.45, shallows: 0.4, sparkle: 0.3, scale: 0.55, mottle: 0.35, specks: 0.2 }),
  oceanPreset('cold-coast', 'Cold Coast', OCEAN_VIEW.COLD, 8, { angle: -120, detail: 0.7, shallows: 0.35, surf: 0.8, waves: 0.25, relief: 0, clouds: 0, sparkle: 0.1, mottle: 0.6, specks: 0.6 }),
  oceanPreset('sea-chart', 'Sea Chart', OCEAN_VIEW.INK, 8, { angle: -120, detail: 0.7, shallows: 0.9, surf: 0.5, waves: 0.15, relief: 0, sparkle: 0, mottle: 0.5, specks: 0.5, contours: 0.55 }),
  oceanPreset('ice-fjords', 'Ice Fjords', OCEAN_VIEW.SLATE, 30, { layout: 'islands', land: 0.5, detail: 1, scale: 0.35, shallows: 0.35, waves: 0.2, relief: 0, sparkle: 0.05, mottle: 0.6, specks: 0.6 }),
  oceanPreset('white-surf', 'White Surf', OCEAN_VIEW.SURF, 41, { angle: 145, land: 0.42, detail: 0.85, shallows: 0.4, surf: 1, waves: 0.55, relief: 0.15, sparkle: 0.1, mottle: 0.6, specks: 0.55 }),
  oceanPreset('sand-banks', 'Sand Banks', OCEAN_VIEW.BANKS, 31, { layout: 'open', land: 0.42, shallows: 0.35, waves: 0.6, sparkle: 0.35, scale: 0.45, mottle: 0.3, specks: 0.2 }),
  oceanPreset('archipelago', 'Archipelago', OCEAN_VIEW.TROPIC, 4, { layout: 'islands', scale: 0.18, land: 0.32, detail: 0.7, relief: 0.3, mottle: 0.35, specks: 0.3 }),
  oceanPreset('fjords', 'Fjords', OCEAN_VIEW.NORTH, 21, { angle: 160, detail: 0.8, land: 0.55, shallows: 0.25, relief: 0.7, clouds: 0.15, scale: 0.35, waves: 0.3, mottle: 0.4, specks: 0.3 }),
  oceanPreset('polar-sea', 'Polar Sea', OCEAN_VIEW.ARCTIC, 11, { layout: 'islands', land: 0.55, detail: 0.6, shallows: 0.3, relief: 0.15, clouds: 0, sparkle: 0.15, mottle: 0.5, specks: 0.4 }),
  oceanPreset('volcanic-isle', 'Volcanic Isle', OCEAN_VIEW.VOLCANIC, 13, { angle: 110, land: 0.45, detail: 0.55, relief: 0.6, shallows: 0.45, scale: 0.6, surf: 0.5, waves: 0.4, clouds: 0, mottle: 0.4, specks: 0.3 }),
  oceanPreset('desert-shore', 'Desert Shore', OCEAN_VIEW.DESERT, 27, { angle: 20, land: 0.5, detail: 0.75, relief: 0.55, shallows: 0.4, mottle: 0.4, specks: 0.25 }),
  oceanPreset('open-swell', 'Open Swell', OCEAN_VIEW.SWELL, 17, { layout: 'open', land: 0.2, shallows: 0.2, waves: 0.9, sparkle: 0.55, clouds: 0, angle: 60, mottle: 0.5, specks: 0.3 }),
  // ---- Watercolor ink: the user's two watercolor ocean references, ten looks.
  {
    id: 'ink-tide',
    name: 'Ink Tide',
    tags: ['new', 'ink', 'gradient'],
    state: oceanInk(OCEAN.INK_TIDE, { wc: { size: 0.38 } }),
    controls: oceanControls(OCEAN.INK_TIDE),
  },
  {
    id: 'salt-coast',
    name: 'Salt Coast',
    tags: ['new', 'ink', 'gradient'],
    state: oceanInk(OCEAN.SALT_COAST, { wc: { size: 0.42, pigment: 0.9, edges: 1.3, blooms: 0.2, granulation: 0.7, wash: 'pools' } }),
    controls: oceanControls(OCEAN.SALT_COAST),
  },
  {
    id: 'sea-foam',
    name: 'Sea Foam',
    tags: ['new', 'ink', 'gradient'],
    state: oceanInk(OCEAN.SEA_FOAM, { wc: { size: 0.62, wetness: 0.9, pigment: 0.75, edges: 1.4, blooms: 0.0, granulation: 0.6 }, seed: 7 }),
    controls: oceanControls(OCEAN.SEA_FOAM),
  },
  {
    id: 'low-tide',
    name: 'Low Tide',
    tags: ['new', 'ink', 'gradient'],
    state: oceanInk(OCEAN.LOW_TIDE, { wc: { size: 0.5, pigment: 0.6, edges: 0.6, granulation: 0.9 }, seed: 5, specks: 0.35 }),
    controls: oceanControls(OCEAN.LOW_TIDE),
  },
  {
    id: 'deep-water',
    name: 'Deep Water',
    tags: ['new', 'ink', 'gradient'],
    state: oceanInk(OCEAN.DEEP_WATER, { wc: { size: 0.35, pigment: 0.8, edges: 0.9, blooms: 0.2 } }),
    controls: oceanControls(OCEAN.DEEP_WATER),
  },
  {
    id: 'abyss',
    name: 'Abyss',
    tags: ['new', 'ink', 'gradient'],
    state: oceanInk(OCEAN.ABYSS, { wc: { size: 0.42, pigment: 0.9, edges: 0.8, blooms: 0.15, granulation: 0.9 }, seed: 11 }),
    controls: oceanControls(OCEAN.ABYSS),
  },
  {
    id: 'rain-front',
    name: 'Rain Front',
    tags: ['new', 'ink', 'gradient'],
    state: oceanInk(OCEAN.RAIN_FRONT, { wc: { size: 0.5, pigment: 0.8, edges: 1.0, blooms: 0.3 }, seed: 14 }),
    controls: oceanControls(OCEAN.RAIN_FRONT),
  },
  {
    id: 'glacier',
    name: 'Glacier',
    tags: ['new', 'ink', 'gradient'],
    state: oceanInk(OCEAN.GLACIER, { wc: { size: 0.45, pigment: 0.7, edges: 1.0, blooms: 0.4, granulation: 0.6 }, seed: 13, paper: true }),
    controls: oceanControls(OCEAN.GLACIER),
  },
  {
    id: 'storm-swell',
    name: 'Storm Swell',
    tags: ['new', 'ink', 'gradient'],
    state: oceanInk(OCEAN.STORM_SWELL, { wc: { blooms: 0.3 }, seed: 17 }),
    controls: oceanControls(OCEAN.STORM_SWELL),
  },
  {
    id: 'night-harbor',
    name: 'Night Harbor',
    tags: ['new', 'ink', 'gradient'],
    state: oceanInk(OCEAN.NIGHT_HARBOR, { wc: { pigment: 0.9, edges: 1.2, blooms: 0.2, granulation: 0.85 }, seed: 21 }),
    controls: oceanControls(OCEAN.NIGHT_HARBOR),
  },
  // ---- Rusted Horizons: the user's textured-gradient references, a vertical bleed and horizon bands.
  {
    id: 'magenta-line',
    name: 'Magenta Line',
    tags: ['new', 'rust', 'film', 'gradient'],
    state: rustBands(RUST.MAGENTA_LINE, { paper: 0.45 }),
    controls: rustControls(RUST.MAGENTA_LINE),
  },
  {
    id: 'rust-bleed',
    name: 'Rust Bleed',
    tags: ['new', 'rust', 'film', 'gradient'],
    state: rustBleed(RUST.RUST_BLEED),
    controls: rustControls(RUST.RUST_BLEED),
  },
  {
    id: 'copper-drip',
    name: 'Copper Drip',
    tags: ['new', 'rust', 'film', 'gradient'],
    state: rustBleed(RUST.COPPER_DRIP, { seed: 8 }),
    controls: rustControls(RUST.COPPER_DRIP),
  },
  {
    id: 'ember-dye',
    name: 'Ember Dye',
    tags: ['new', 'rust', 'film', 'gradient'],
    state: rustBleed(RUST.EMBER_DYE, { seed: 12 }),
    controls: rustControls(RUST.EMBER_DYE),
  },
  {
    id: 'ochre-line',
    name: 'Ochre Line',
    tags: ['new', 'rust', 'film', 'gradient'],
    state: rustBands(RUST.OCHRE_LINE, { seed: 5 }),
    controls: rustControls(RUST.OCHRE_LINE),
  },
  {
    id: 'golden-dusk',
    name: 'Golden Dusk',
    tags: ['new', 'rust', 'film', 'gradient'],
    state: rustBands(RUST.GOLDEN_DUSK, { seed: 6 }),
    controls: rustControls(RUST.GOLDEN_DUSK),
  },
  {
    id: 'desert-mirage',
    name: 'Desert Mirage',
    tags: ['new', 'rust', 'film', 'gradient'],
    state: rustBands(RUST.DESERT_MIRAGE, { seed: 7 }),
    controls: rustControls(RUST.DESERT_MIRAGE),
  },
  {
    id: 'burgundy-tide',
    name: 'Burgundy Tide',
    tags: ['new', 'rust', 'film', 'gradient'],
    state: rustBands(RUST.BURGUNDY_TIDE, { seed: 9, warp: 0.07 }),
    controls: rustControls(RUST.BURGUNDY_TIDE),
  },
  {
    id: 'olive-fog',
    name: 'Olive Fog',
    tags: ['new', 'rust', 'film', 'gradient'],
    state: rustBands(RUST.OLIVE_FOG, { seed: 10 }),
    controls: rustControls(RUST.OLIVE_FOG),
  },
  {
    id: 'lavender-ash',
    name: 'Lavender Ash',
    tags: ['new', 'rust', 'film', 'gradient'],
    state: rustBleed(RUST.LAVENDER_ASH, { seed: 11 }),
    controls: rustControls(RUST.LAVENDER_ASH),
  },
  {
    id: 'sienna-field',
    name: 'Sienna Field',
    tags: ['new', 'rust', 'film', 'gradient'],
    state: rustBands(RUST.SIENNA_FIELD, { seed: 13 }),
    controls: rustControls(RUST.SIENNA_FIELD),
  },
  {
    id: 'peach-mist',
    name: 'Peach Mist',
    tags: ['new', 'rust', 'film', 'gradient'],
    state: rustBands(RUST.PEACH_MIST, { seed: 14 }),
    controls: rustControls(RUST.PEACH_MIST),
  },
  // ---- Autumn: warm blends of pumpkin, maple, ochre and cranberry on fine paper.
  {
    id: 'pumpkin-patch',
    name: 'Pumpkin Patch',
    tags: ['new', 'autumn', 'everyday', 'gradient'],
    state: paperTone(AUTUMN.PUMPKIN_PATCH, { soft: 1.6 }),
    controls: paperControls(AUTUMN.PUMPKIN_PATCH),
  },
  {
    id: 'maple-leaf',
    name: 'Maple Leaf',
    tags: ['new', 'autumn', 'everyday', 'gradient'],
    state: paperTone(AUTUMN.MAPLE_LEAF, { soft: 1.6 }),
    controls: paperControls(AUTUMN.MAPLE_LEAF),
  },
  {
    id: 'ochre-grove',
    name: 'Ochre Grove',
    tags: ['new', 'autumn', 'everyday', 'gradient'],
    state: paperTone(AUTUMN.OCHRE_GROVE, { soft: 1.6 }),
    controls: paperControls(AUTUMN.OCHRE_GROVE),
  },
  {
    id: 'cranberry',
    name: 'Cranberry',
    tags: ['new', 'autumn', 'everyday', 'gradient'],
    state: paperTone(AUTUMN.CRANBERRY, { soft: 1.6 }),
    controls: paperControls(AUTUMN.CRANBERRY),
  },
  {
    id: 'chestnut',
    name: 'Chestnut',
    tags: ['new', 'autumn', 'everyday', 'gradient'],
    state: paperTone(AUTUMN.CHESTNUT, { soft: 1.6 }),
    controls: paperControls(AUTUMN.CHESTNUT),
  },
  {
    id: 'harvest-gold',
    name: 'Harvest Gold',
    tags: ['new', 'autumn', 'everyday', 'gradient'],
    state: paperTone(AUTUMN.HARVEST_GOLD, { soft: 1.6 }),
    controls: paperControls(AUTUMN.HARVEST_GOLD),
  },
  {
    id: 'rust-orchard',
    name: 'Rust Orchard',
    tags: ['new', 'autumn', 'everyday', 'gradient'],
    state: paperTone(AUTUMN.RUST_ORCHARD, { soft: 1.6 }),
    controls: paperControls(AUTUMN.RUST_ORCHARD),
  },
  {
    id: 'spiced-cider',
    name: 'Spiced Cider',
    tags: ['new', 'autumn', 'everyday', 'gradient'],
    state: paperTone(AUTUMN.SPICED_CIDER, { soft: 1.6 }),
    controls: paperControls(AUTUMN.SPICED_CIDER),
  },
  // ---- Botanical greens: green tones under a big leaf shadow that sways in motion.
  {
    id: 'moss',
    name: 'Moss',
    tags: ['new', 'botanical', 'everyday', 'gradient'],
    state: botanical(BOTANICAL.MOSS, { type: 'palm', x: 0.95, y: 0.05, size: 1.15, rot: 135, color: '#25301d', strength: 0.5 }),
    controls: botanicalControls(BOTANICAL.MOSS),
  },
  {
    id: 'fern-shade',
    name: 'Fern Shade',
    tags: ['new', 'botanical', 'everyday', 'gradient'],
    state: botanical(BOTANICAL.FERN_SHADE, { type: 'branch', x: 0.05, y: 0.02, size: 1.0, rot: 160, color: '#2d3a25', strength: 0.45, seed: 4 }),
    controls: botanicalControls(BOTANICAL.FERN_SHADE),
  },
  {
    id: 'eucalyptus-shade',
    name: 'Eucalyptus Shade',
    tags: ['new', 'botanical', 'everyday', 'gradient'],
    state: botanical(BOTANICAL.EUCALYPTUS, { type: 'branch', x: 1.0, y: 0.95, size: 0.95, rot: -40, color: '#2c3d35', strength: 0.42, seed: 7 }),
    controls: botanicalControls(BOTANICAL.EUCALYPTUS),
  },
  {
    id: 'olive-leaf',
    name: 'Olive Leaf',
    tags: ['new', 'botanical', 'everyday', 'gradient'],
    state: botanical(BOTANICAL.OLIVE_LEAF, { type: 'branch', x: 0.02, y: 0.92, size: 1.05, rot: 25, color: '#33321c', strength: 0.45, seed: 2 }),
    controls: botanicalControls(BOTANICAL.OLIVE_LEAF),
  },
  {
    id: 'pine',
    name: 'Pine',
    tags: ['new', 'botanical', 'everyday', 'gradient'],
    state: botanical(BOTANICAL.PINE, { type: 'palm', x: 0.05, y: 0.0, size: 1.2, rot: 150, color: '#07110b', strength: 0.55, seed: 6 }),
    controls: botanicalControls(BOTANICAL.PINE),
  },
  {
    id: 'monstera',
    name: 'Monstera',
    tags: ['new', 'botanical', 'everyday', 'gradient'],
    state: botanical(BOTANICAL.MONSTERA, { type: 'monstera', x: 0.92, y: 0.95, size: 0.85, rot: -30, color: '#2a3a26', strength: 0.5, seed: 3 }),
    controls: botanicalControls(BOTANICAL.MONSTERA),
  },
  {
    id: 'jade',
    name: 'Jade',
    tags: ['new', 'botanical', 'everyday', 'gradient'],
    state: botanical(BOTANICAL.JADE, { type: 'monstera', x: 0.08, y: 0.05, size: 0.8, rot: 150, color: '#1d3a2c', strength: 0.45, seed: 5 }),
    controls: botanicalControls(BOTANICAL.JADE),
  },
  {
    id: 'lichen',
    name: 'Lichen',
    tags: ['new', 'botanical', 'everyday', 'gradient'],
    state: botanical(BOTANICAL.LICHEN, { type: 'palm', x: 0.02, y: 0.98, size: 1.1, rot: 30, color: '#3a3d24', strength: 0.42, seed: 9 }),
    controls: botanicalControls(BOTANICAL.LICHEN),
  },
  // ---- Quiet neutrals: ivory, oat, linen, greige and taupe on fine paper.
  {
    id: 'ivory',
    name: 'Ivory',
    tags: ['new', 'neutrals', 'everyday', 'gradient', 'clean'],
    state: paperTone(NEUTRALS.IVORY),
    controls: paperControls(NEUTRALS.IVORY),
  },
  {
    id: 'oat',
    name: 'Oat',
    tags: ['new', 'neutrals', 'everyday', 'gradient', 'clean'],
    state: paperTone(NEUTRALS.OAT),
    controls: paperControls(NEUTRALS.OAT),
  },
  {
    id: 'linen',
    name: 'Linen',
    tags: ['new', 'neutrals', 'everyday', 'gradient', 'clean'],
    state: paperTone(NEUTRALS.LINEN),
    controls: paperControls(NEUTRALS.LINEN),
  },
  {
    id: 'greige',
    name: 'Greige',
    tags: ['new', 'neutrals', 'everyday', 'gradient', 'clean'],
    state: paperTone(NEUTRALS.GREIGE),
    controls: paperControls(NEUTRALS.GREIGE),
  },
  {
    id: 'mushroom',
    name: 'Mushroom',
    tags: ['new', 'neutrals', 'everyday', 'gradient', 'clean'],
    state: paperTone(NEUTRALS.MUSHROOM),
    controls: paperControls(NEUTRALS.MUSHROOM),
  },
  {
    id: 'cashmere',
    name: 'Cashmere',
    tags: ['new', 'neutrals', 'everyday', 'gradient', 'clean'],
    state: paperTone(NEUTRALS.CASHMERE),
    controls: paperControls(NEUTRALS.CASHMERE),
  },
  {
    id: 'taupe',
    name: 'Taupe',
    tags: ['new', 'neutrals', 'everyday', 'gradient', 'clean'],
    state: paperTone(NEUTRALS.TAUPE),
    controls: paperControls(NEUTRALS.TAUPE),
  },
  {
    id: 'alabaster',
    name: 'Alabaster',
    tags: ['new', 'neutrals', 'everyday', 'gradient', 'clean'],
    state: paperTone(NEUTRALS.ALABASTER),
    controls: paperControls(NEUTRALS.ALABASTER),
  },
  // ---- Y2K chrome: pastel, holographic liquid chrome with a glow and a color fringe.
  {
    id: 'holo-pearl',
    name: 'Holo Pearl',
    tags: ['new', 'y2k', 'gradient'],
    state: chromeFlow(Y2K.HOLO_PEARL, { seed: 3 }),
    controls: chromeControls(Y2K.HOLO_PEARL),
  },
  {
    id: 'chrome-lilac',
    name: 'Chrome Lilac',
    tags: ['new', 'y2k', 'gradient'],
    state: chromeFlow(Y2K.CHROME_LILAC, { seed: 10 }),
    controls: chromeControls(Y2K.CHROME_LILAC),
  },
  {
    id: 'cyber-pink',
    name: 'Cyber Pink',
    tags: ['new', 'y2k', 'gradient'],
    state: chromeFlow(Y2K.CYBER_PINK, { seed: 17 }),
    controls: chromeControls(Y2K.CYBER_PINK),
  },
  {
    id: 'ice-chrome',
    name: 'Ice Chrome',
    tags: ['new', 'y2k', 'gradient'],
    state: chromeFlow(Y2K.ICE_CHROME, { seed: 24 }),
    controls: chromeControls(Y2K.ICE_CHROME),
  },
  {
    id: 'liquid-silver',
    name: 'Liquid Silver',
    tags: ['new', 'y2k', 'gradient'],
    state: chromeFlow(Y2K.LIQUID_SILVER, { seed: 31 }),
    controls: chromeControls(Y2K.LIQUID_SILVER),
  },
  {
    id: 'bubblegum',
    name: 'Bubblegum',
    tags: ['new', 'y2k', 'gradient'],
    state: chromeFlow(Y2K.BUBBLEGUM, { seed: 38 }),
    controls: chromeControls(Y2K.BUBBLEGUM),
  },
  {
    id: 'aqua-holo',
    name: 'Aqua Holo',
    tags: ['new', 'y2k', 'gradient'],
    state: chromeFlow(Y2K.AQUA_HOLO, { seed: 45 }),
    controls: chromeControls(Y2K.AQUA_HOLO),
  },
  {
    id: 'butterfly-clip',
    name: 'Butterfly Clip',
    tags: ['new', 'y2k', 'gradient'],
    state: chromeFlow(Y2K.BUTTERFLY_CLIP, { seed: 52 }),
    controls: chromeControls(Y2K.BUTTERFLY_CLIP),
  },
  // ---- Jewel tones: deep, rich color with a sheen of light, like velvet.
  {
    id: 'emerald',
    name: 'Emerald',
    tags: ['new', 'jewel', 'everyday', 'gradient'],
    state: jewelTone(JEWEL.EMERALD, { seed: 33 }),
    controls: jewelControls(JEWEL.EMERALD),
  },
  {
    id: 'sapphire',
    name: 'Sapphire',
    tags: ['new', 'jewel', 'everyday', 'gradient'],
    state: jewelTone(JEWEL.SAPPHIRE, { seed: 64, angle: 30 }),
    controls: jewelControls(JEWEL.SAPPHIRE),
  },
  {
    id: 'amethyst',
    name: 'Amethyst',
    tags: ['new', 'jewel', 'everyday', 'gradient'],
    state: jewelTone(JEWEL.AMETHYST, { seed: 52 }),
    controls: jewelControls(JEWEL.AMETHYST),
  },
  {
    id: 'ruby',
    name: 'Ruby',
    tags: ['new', 'jewel', 'everyday', 'gradient'],
    state: jewelTone(JEWEL.RUBY, { seed: 33, angle: 30 }),
    controls: jewelControls(JEWEL.RUBY),
  },
  {
    id: 'topaz',
    name: 'Topaz',
    tags: ['new', 'jewel', 'everyday', 'gradient'],
    state: jewelTone(JEWEL.TOPAZ, { seed: 52, angle: 30 }),
    controls: jewelControls(JEWEL.TOPAZ),
  },
  {
    id: 'peacock',
    name: 'Peacock',
    tags: ['new', 'jewel', 'everyday', 'gradient'],
    state: jewelTone(JEWEL.PEACOCK, { seed: 64 }),
    controls: jewelControls(JEWEL.PEACOCK),
  },
  {
    id: 'tanzanite',
    name: 'Tanzanite',
    tags: ['new', 'jewel', 'everyday', 'gradient'],
    state: jewelTone(JEWEL.TANZANITE, { seed: 33 }),
    controls: jewelControls(JEWEL.TANZANITE),
  },
  {
    id: 'onyx',
    name: 'Onyx',
    tags: ['new', 'jewel', 'everyday', 'gradient'],
    state: jewelTone(JEWEL.ONYX, { seed: 64, angle: 30 }),
    controls: jewelControls(JEWEL.ONYX),
  },
  // ---- Sorbet: airy pastels, soft as ice cream.
  {
    id: 'strawberry-milk',
    name: 'Strawberry Milk',
    tags: ['new', 'sorbet', 'everyday', 'gradient'],
    state: earthTone(SORBET.STRAWBERRY_MILK),
    controls: earthControls(SORBET.STRAWBERRY_MILK),
  },
  {
    id: 'peach-sorbet',
    name: 'Peach Sorbet',
    tags: ['new', 'sorbet', 'everyday', 'gradient'],
    state: earthTone(SORBET.PEACH_SORBET),
    controls: earthControls(SORBET.PEACH_SORBET),
  },
  {
    id: 'pistachio',
    name: 'Pistachio',
    tags: ['new', 'sorbet', 'everyday', 'gradient'],
    state: earthTone(SORBET.PISTACHIO),
    controls: earthControls(SORBET.PISTACHIO),
  },
  {
    id: 'lavender-milk',
    name: 'Lavender Milk',
    tags: ['new', 'sorbet', 'everyday', 'gradient'],
    state: earthTone(SORBET.LAVENDER_MILK),
    controls: earthControls(SORBET.LAVENDER_MILK),
  },
  {
    id: 'baby-blue',
    name: 'Baby Blue',
    tags: ['new', 'sorbet', 'everyday', 'gradient'],
    state: earthTone(SORBET.BABY_BLUE),
    controls: earthControls(SORBET.BABY_BLUE),
  },
  {
    id: 'mint-chip',
    name: 'Mint Chip',
    tags: ['new', 'sorbet', 'everyday', 'gradient'],
    state: earthTone(SORBET.MINT_CHIP),
    controls: earthControls(SORBET.MINT_CHIP),
  },
  {
    id: 'candy-cloud',
    name: 'Candy Cloud',
    tags: ['new', 'sorbet', 'everyday', 'gradient'],
    state: earthTone(SORBET.CANDY_CLOUD),
    controls: earthControls(SORBET.CANDY_CLOUD),
  },
  {
    id: 'rainbow-sherbet',
    name: 'Rainbow Sherbet',
    tags: ['new', 'sorbet', 'everyday', 'gradient'],
    state: earthTone(SORBET.RAINBOW_SHERBET),
    controls: earthControls(SORBET.RAINBOW_SHERBET),
  },
  // ---- Coastal: sky, water and sand in soft waving bands.
  {
    id: 'sea-glass',
    name: 'Sea Glass',
    tags: ['new', 'coastal', 'everyday', 'gradient'],
    state: coastal(COASTAL.SEA_GLASS),
    controls: coastalControls(COASTAL.SEA_GLASS),
  },
  {
    id: 'lagoon',
    name: 'Lagoon',
    tags: ['new', 'coastal', 'everyday', 'gradient'],
    state: coastal(COASTAL.LAGOON),
    controls: coastalControls(COASTAL.LAGOON),
  },
  {
    id: 'sandbar',
    name: 'Sandbar',
    tags: ['new', 'coastal', 'everyday', 'gradient'],
    state: coastal(COASTAL.SANDBAR),
    controls: coastalControls(COASTAL.SANDBAR),
  },
  {
    id: 'tide',
    name: 'Tide',
    tags: ['new', 'coastal', 'everyday', 'gradient'],
    state: coastal(COASTAL.TIDE),
    controls: coastalControls(COASTAL.TIDE),
  },
  {
    id: 'coral-reef',
    name: 'Coral Reef',
    tags: ['new', 'coastal', 'everyday', 'gradient'],
    state: coastal(COASTAL.CORAL_REEF),
    controls: coastalControls(COASTAL.CORAL_REEF),
  },
  {
    id: 'harbor',
    name: 'Harbor',
    tags: ['new', 'coastal', 'everyday', 'gradient'],
    state: coastal(COASTAL.HARBOR),
    controls: coastalControls(COASTAL.HARBOR),
  },
  {
    id: 'salt-air',
    name: 'Salt Air',
    tags: ['new', 'coastal', 'everyday', 'gradient'],
    state: coastal(COASTAL.SALT_AIR),
    controls: coastalControls(COASTAL.SALT_AIR),
  },
  {
    id: 'sunset-shore',
    name: 'Sunset Shore',
    tags: ['new', 'coastal', 'everyday', 'gradient'],
    state: coastal(COASTAL.SUNSET_SHORE),
    controls: coastalControls(COASTAL.SUNSET_SHORE),
  },
  // ---- Café: coffee and milk swirled together.
  {
    id: 'latte',
    name: 'Latte',
    tags: ['new', 'cafe', 'everyday', 'gradient'],
    state: cafe(CAFE.LATTE, { seed: 7 }),
    controls: cafeControls(CAFE.LATTE),
  },
  {
    id: 'mocha-mousse',
    name: 'Mocha Mousse',
    tags: ['new', 'cafe', 'everyday', 'gradient'],
    state: cafe(CAFE.MOCHA_MOUSSE, { seed: 33 }),
    controls: cafeControls(CAFE.MOCHA_MOUSSE),
  },
  {
    id: 'espresso',
    name: 'Espresso',
    tags: ['new', 'cafe', 'everyday', 'gradient'],
    state: cafe(CAFE.ESPRESSO, { seed: 64, angle: 30 }),
    controls: cafeControls(CAFE.ESPRESSO),
  },
  {
    id: 'caramel',
    name: 'Caramel',
    tags: ['new', 'cafe', 'everyday', 'gradient'],
    state: cafe(CAFE.CARAMEL, { seed: 52 }),
    controls: cafeControls(CAFE.CARAMEL),
  },
  {
    id: 'chai',
    name: 'Chai',
    tags: ['new', 'cafe', 'everyday', 'gradient'],
    state: cafe(CAFE.CHAI, { seed: 52 }),
    controls: cafeControls(CAFE.CHAI),
  },
  {
    id: 'matcha-latte',
    name: 'Matcha Latte',
    tags: ['new', 'cafe', 'everyday', 'gradient'],
    state: cafe(CAFE.MATCHA_LATTE, { seed: 33, angle: 150 }),
    controls: cafeControls(CAFE.MATCHA_LATTE),
  },
  {
    id: 'cinnamon',
    name: 'Cinnamon',
    tags: ['new', 'cafe', 'everyday', 'gradient'],
    state: cafe(CAFE.CINNAMON, { seed: 52, angle: 150 }),
    controls: cafeControls(CAFE.CINNAMON),
  },
  {
    id: 'pumpkin-spice',
    name: 'Pumpkin Spice',
    tags: ['new', 'cafe', 'everyday', 'gradient'],
    state: cafe(CAFE.PUMPKIN_SPICE, { seed: 33, angle: 150 }),
    controls: cafeControls(CAFE.PUMPKIN_SPICE),
  },
  // ---- Film grain: the user's four references (a flame, a teal wave, a rose chevron, a moon in
  // static) and cinematic looks of each.
  {
    id: 'ember-veil',
    name: 'Ember Veil',
    tags: ['new', 'film', 'gradient'],
    state: filmFlame([[0, '#8e8b98'], [0.2, '#eedc9a'], [0.38, '#e98a52'], [0.52, '#c7432f'], [0.68, '#4a1a2c'], [0.85, '#2b2448'], [1, '#2e2f63']], 16),
    controls: filmFlameControls,
  },
  {
    id: 'tidal-glow',
    name: 'Tidal Glow',
    tags: ['new', 'film', 'gradient'],
    state: filmWave([[0, '#13254a'], [0.3, '#16405e'], [0.42, '#2a6f85'], [0.5, '#e3dfb0'], [0.6, '#2a6f85'], [0.75, '#173f5f'], [1, '#13254a']], 3),
    controls: filmWaveControls,
  },
  {
    id: 'rose-chevron',
    name: 'Rose Chevron',
    tags: ['new', 'film', 'gradient'],
    state: filmChevron(['#d8d4d2', '#e8a7b7', '#e04a78', '#2c1f36']),
    controls: filmChevronControls,
  },
  {
    id: 'static-moon',
    name: 'Static Moon',
    tags: ['new', 'film', 'gradient'],
    state: filmMoon([[0, '#050505'], [0.22, '#262626'], [0.5, '#8f8f8f'], [1, '#a8a8a8']]),
    controls: filmMoonControls(4),
  },
  {
    id: 'teal-amber',
    name: 'Teal & Amber',
    tags: ['new', 'film', 'gradient'],
    state: filmFlame([[0, '#0e2f38'], [0.22, '#1f6a72'], [0.4, '#f0b066'], [0.52, '#ffe2b0'], [0.64, '#d9772f'], [0.8, '#40200f'], [1, '#120c0a']], 23),
    controls: filmFlameControls,
  },
  {
    id: 'neon-noir',
    name: 'Neon Noir',
    tags: ['new', 'film', 'gradient', 'neon'],
    state: filmWave([[0, '#06050c'], [0.3, '#1a0b2e'], [0.42, '#a3206e'], [0.5, '#ffd6ec'], [0.58, '#1f8fa6'], [0.74, '#0a2230'], [1, '#06050c']], 3),
    controls: filmWaveControls,
  },
  {
    id: 'amber-chevron',
    name: 'Amber Chevron',
    tags: ['new', 'film', 'gradient'],
    state: filmChevron(['#e7dfd2', '#f0bf8c', '#dd6a2a', '#2b1913']),
    controls: filmChevronControls,
  },
  {
    id: 'midnight-chevron',
    name: 'Midnight Chevron',
    tags: ['new', 'film', 'gradient'],
    state: filmChevron(['#0b0e1c', '#1d3566', '#4a86e0', '#e6f2ff'], { core: 0.025, grain: 0.35 }),
    controls: filmChevronControls,
  },
  {
    id: 'blood-moon',
    name: 'Blood Moon',
    tags: ['new', 'film', 'gradient', 'space'],
    state: filmMoon([[0, '#050101'], [0.2, '#1c0504'], [0.32, '#b23420'], [0.55, '#6e1a0f'], [1, '#2a0806']]),
    controls: filmMoonControls(5),
  },
  {
    id: 'dune-haze',
    name: 'Dune Haze',
    tags: ['new', 'film', 'gradient'],
    state: filmFlame([[0, '#3a2416'], [0.2, '#8a5a33'], [0.38, '#d9a066'], [0.5, '#f3d7a6'], [0.64, '#c96f3b'], [0.82, '#4a2a1d'], [1, '#1d120c']], 31),
    controls: filmFlameControls,
  },
  {
    id: 'moss-film',
    name: 'Moss Film',
    tags: ['new', 'film', 'gradient'],
    state: filmWave([[0, '#0c130f'], [0.3, '#1d2c21'], [0.42, '#4d6a45'], [0.5, '#dcdfb9'], [0.6, '#3d5a3a'], [0.76, '#16211a'], [1, '#0c130f']], 3),
    controls: filmWaveControls,
  },
  {
    id: 'violet-hour',
    name: 'Violet Hour',
    tags: ['new', 'film', 'gradient'],
    state: filmFlame([[0, '#9a94b6'], [0.2, '#f1d9ea'], [0.38, '#c86fc2'], [0.52, '#7a2f98'], [0.68, '#2c1748'], [0.85, '#161133'], [1, '#1b1b4a']], 17),
    controls: filmFlameControls,
  },
  // ---- The user's next references: soft pools of color on folded paper, a light leak, the lit
  // limb of a dark planet and a prism ring, each with cinematic looks of its own.
  {
    id: 'eclipse-pools',
    name: 'Eclipse Pools',
    tags: ['new', 'film', 'gradient'],
    state: filmPools([[0, '#262431'], [0.03, '#29343f'], [0.11, '#2b5862'], [0.22, '#33615f'], [0.37, '#e8a465'], [0.5, '#f29a57'], [0.66, '#e4523a'], [0.78, '#b4343b'], [0.89, '#3c2537'], [1, '#272336']], [{ x: -0.02, y: 0.27, size: 0.15 }, { x: 0.9, y: 0.57, size: 0.21 }, { x: 0.24, y: 0.7, size: 0.095 }]),
    controls: filmPoolsControls,
  },
  {
    id: 'sodium-pools',
    name: 'Sodium Pools',
    tags: ['new', 'film', 'gradient'],
    state: filmPools([[0, '#111410'], [0.03, '#171c15'], [0.11, '#2c3626'], [0.22, '#4a5233'], [0.37, '#e3b358'], [0.5, '#f0c46a'], [0.66, '#d2702a'], [0.78, '#9a3e1a'], [0.89, '#2a1a12'], [1, '#1a120d']], [{ x: 0.22, y: 0.28, size: 0.13 }, { x: 0.8, y: 0.58, size: 0.17 }, { x: 0.2, y: 0.83, size: 0.08 }], { t: { type: 'paper', amount: 0.5, marks: 'both' } }),
    controls: filmPoolsControls,
  },
  {
    id: 'ultraviolet-pools',
    name: 'Ultraviolet Pools',
    tags: ['new', 'film', 'gradient', 'neon'],
    state: filmPools([[0, '#0d0a1d'], [0.03, '#120f2a'], [0.11, '#1d3460'], [0.22, '#2b4f86'], [0.37, '#e27ab6'], [0.5, '#ff9cc8'], [0.66, '#b43aa8'], [0.78, '#6a1f8e'], [0.89, '#1a0c2c'], [1, '#120a22']], [{ x: 0.76, y: 0.27, size: 0.17 }, { x: 0.24, y: 0.55, size: 0.21 }, { x: 0.72, y: 0.82, size: 0.1 }], { t: { type: 'scratched', amount: 0.5, marks: 'light' } }),
    controls: filmPoolsControls,
  },
  {
    id: 'paper-moons',
    name: 'Paper Moons',
    tags: ['new', 'film', 'gradient'],
    state: filmPools([[0, '#ece4d4'], [0.03, '#e6dccb'], [0.11, '#c8cfc2'], [0.22, '#aebfb8'], [0.37, '#f2b58c'], [0.5, '#ef9168'], [0.66, '#d6533f'], [0.78, '#a63a3a'], [0.89, '#3a2a33'], [1, '#2a2430']], [{ x: 0.22, y: 0.3, size: 0.14 }, { x: 0.7, y: 0.5, size: 0.19 }, { x: 0.36, y: 0.76, size: 0.1 }], { t: { type: 'folded', amount: 0.5, marks: 'both' } }),
    controls: filmPoolsControls,
  },
  {
    id: 'light-leak',
    name: 'Light Leak',
    tags: ['new', 'film', 'gradient'],
    state: filmLeak([[0, '#1a1733'], [0.08, '#2c2a5a'], [0.18, '#36407a'], [0.27, '#3d5ea0'], [0.35, '#3a9cc0'], [0.43, '#80c7d1'], [0.51, '#d6d0d4'], [0.6, '#ecc9c6'], [0.68, '#f1b98a'], [0.76, '#f2a02c'], [0.84, '#c06512'], [0.91, '#5a2208'], [1, '#22100a']]),
    controls: filmLeakControls,
  },
  {
    id: 'ember-leak',
    name: 'Ember Leak',
    tags: ['new', 'film', 'gradient'],
    state: filmLeak([[0, '#1a0a0a'], [0.08, '#3a1010'], [0.18, '#6a1a14'], [0.27, '#a8301c'], [0.35, '#e2602a'], [0.43, '#ffa25a'], [0.51, '#ffe0b0'], [0.6, '#fff1dc'], [0.68, '#ffc98a'], [0.76, '#ff9a3c'], [0.84, '#c4481a'], [0.91, '#5a160a'], [1, '#1a0806']]),
    controls: filmLeakControls,
  },
  {
    id: 'lagoon-leak',
    name: 'Lagoon Leak',
    tags: ['new', 'film', 'gradient'],
    state: filmLeak([[0, '#0c1414'], [0.08, '#12302e'], [0.18, '#1d4a4a'], [0.27, '#2a7a72'], [0.35, '#3fb5a0'], [0.43, '#9fe0c8'], [0.51, '#e2f2e6'], [0.6, '#f4d6e2'], [0.68, '#efa8c8'], [0.76, '#d0508a'], [0.84, '#8a2a5a'], [0.91, '#3a1028'], [1, '#120810']]),
    controls: filmLeakControls,
  },
  {
    id: 'horizon-arc',
    name: 'Horizon Arc',
    tags: ['new', 'space', 'rings'],
    state: horizonArc({}),
    controls: horizonArcControls,
  },
  {
    id: 'blue-limb',
    name: 'Blue Limb',
    tags: ['new', 'space', 'rings'],
    state: horizonArc({ rimColor: '#dff2ff', glowColor: '#2f6bff', glow: 0.5, glowSize: 0.06, arc: 0.2, rim: 1.1 }, ['#03050c', '#000000']),
    controls: horizonArcControls,
  },
  {
    id: 'solar-rise',
    name: 'Solar Rise',
    tags: ['new', 'space', 'rings'],
    state: horizonArc({ rimColor: '#fff0d0', glowColor: '#ff7a1f', glow: 0.5, glowSize: 0.07, arc: 0.16, flare: 0.45, streak: 0.3, streakLength: 0.5, color: '#050302' }, ['#0a0503', '#000000']),
    controls: horizonArcControls,
  },
  {
    id: 'prism-ring',
    name: 'Prism Ring',
    tags: ['new', 'clean', 'rings', 'chromatic'],
    state: prismRing([[0, '#bdb6ae'], [0.5, '#aaa9a8'], [1, '#949ba6']]),
    controls: prismRingControls,
  },
  {
    id: 'prism-noir',
    name: 'Prism Noir',
    tags: ['new', 'clean', 'rings', 'chromatic'],
    state: prismRing([[0, '#38373d'], [0.5, '#25252a'], [1, '#141418']], { glow: 0.25, rimColor: '#ffffff', prism: 1.5 }),
    controls: prismRingControls,
  },
  {
    id: 'prism-sand',
    name: 'Prism Sand',
    tags: ['new', 'clean', 'rings', 'chromatic'],
    state: prismRing([[0, '#ece0cf'], [0.5, '#dccdb8'], [1, '#c4b5a3']], { rimColor: '#fff1dc', prism: 1.0, glow: 0.16 }, { e: { glow: 0.2, glowThreshold: 0.9 } }),
    controls: prismRingControls,
  },
  // ---- The user's latest references: a glass ball at dusk, a voice orb, a spectrum eclipse, an
  // edge-on black hole in grainy light and a wavy sphere of dots
  {
    id: 'dusk-lens',
    name: 'Dusk Lens',
    tags: ['new', 'glass'],
    state: {
      gradient: { space: 'oklab', stops: stops([[0, '#283050'], [0.28, '#2f3a5e'], [0.43, '#3f5075'], [0.49, '#62759a'], [0.518, '#aeb3bf'], [0.53, '#d9987a'], [0.536, '#1c1a25'], [0.6, '#16151d'], [1, '#111015']]) },
      shape: { mode: 'linear', angle: 90, wrap: 'clamp' },
      distort: { warp: 0, liquid: 0 },
      elements: [
        { type: 'orb', x: 0.5, y: 0.5, size: 0.4, strength: 0.1, curve: 0.5, edge: 0.9, squash: 1, light: 0, shadow: 0, rim: 0.9, rimColor: '#ffe2cf', floatY: 0.012, floatSpeed: 1 },
      ],
      effects: { grain: 0.04, glow: 0.12, glowThreshold: 0.6, vignette: 0 },
      anim: { evolve: 0, drift: 0 },
    },
    controls: [
      C.stops([0, 1, 2], 'Sky'), C.stops([3, 4], 'Horizon light'), C.stop(5, 'Sunset line'), C.stops([6, 7, 8], 'Ground'),
      C.el(0, 'size', 'Ball size', 0.05, 0.6, 0.001), C.el(0, 'y', 'Ball height', 0, 1, 0.001), C.el(0, 'edge', 'Edge bend', 0, 2), C.el(0, 'strength', 'Magnify', -1, 1.5),
      C.el(0, 'rim', 'Rim light', 0, 2), C.elColor(0, 'rimColor', 'Rim'),
    ],
  },
  {
    id: 'voice-orb',
    name: 'Voice Orb',
    tags: ['new', 'chromatic'],
    pro: true,
    state: {
      gradient: { space: 'oklab', stops: stops([[0, '#030306'], [1, '#000000']]) },
      shape: { mode: 'radial', cx: 0.5, cy: 0.5, zoom: 1.2, wrap: 'clamp' },
      distort: { warp: 0, liquid: 0 },
      elements: [
        { type: 'planet', style: 'voice', x: 0.5, y: 0.5, size: 0.3, color: '#ff3d14', shadowColor: '#1a5cff', rimColor: '#ffffff', swirl: 0.8, scale: 1.4, rim: 1, atmosphere: 0, flow: 1, spin: 0, tilt: 0, ribbons: 1, pulse: 0.04, seed: 1 },
      ],
      effects: { grain: 0.04, glow: 0.3, glowThreshold: 0.45, vignette: 0 },
      anim: { evolve: 0, drift: 0 },
    },
    controls: [
      C.elColor(0, 'color', 'Warm light'), C.elColor(0, 'shadowColor', 'Cool light'), C.elColor(0, 'rimColor', 'Edge light'),
      C.el(0, 'swirl', 'Wave height', 0, 1), C.el(0, 'scale', 'Ribbon width', 0.2, 2), C.el(0, 'ribbons', 'Brightness', 0, 2), C.el(0, 'rim', 'Rim light', 0, 2),
      C.el(0, 'size', 'Size', 0.05, 0.6, 0.001), C.int('elements.0.flow', 'Flow', 0, 4, { when: onMotion }),
    ],
  },
  {
    id: 'spectrum-eclipse',
    name: 'Spectrum Eclipse',
    tags: ['new', 'chromatic', 'space', 'rings'],
    pro: true,
    state: {
      gradient: { space: 'oklab', stops: stops([[0, '#000000'], [0.2, '#02030a'], [0.32, '#0a1f6e'], [0.42, '#1552d4'], [0.52, '#3aa0f0'], [0.6, '#9fd0f4'], [0.7, '#d8c8f4'], [0.8, '#f0b6e6'], [0.9, '#ffc0a8'], [1, '#ff9a70']]) },
      shape: { mode: 'linear', angle: 90, cx: 0.5, cy: 0.52, zoom: 0.78, wrap: 'clamp' },
      distort: { warp: 0.1, warpScale: 0.8, warpDetail: 2, liquid: 0.04 },
      elements: [
        { type: 'sun', style: 'window', x: 0.5, y: 0.52, size: 0.36, color: '#000000', glowColor: '#ff5a1a', rimColor: '#ffe6c8', glow: 1, glowSize: 0.16, softness: 0.02, rim: 0.9, rimWidth: 0.006, arc: 0.22, rimAngle: -90, focus: 0.5, pulse: 0.06 },
      ],
      effects: { grain: 0.2, glow: 0.4, glowThreshold: 0.5, chroma: 0.35, soft: 0.15, vignette: 0 },
      anim: { evolve: 1, drift: 0.05 },
    },
    controls: [
      C.stops([0, 1], 'Top'), C.stops([2, 3], 'Blue'), C.stops([4, 5], 'Sky blue'), C.stops([6, 7], 'Lilac'), C.stops([8, 9], 'Peach'),
      C.elColor(0, 'glowColor', 'Glow'), C.elColor(0, 'rimColor', 'Rim'), C.el(0, 'glow', 'Glow', 0, 3), C.el(0, 'glowSize', 'Glow size', 0.02, 0.6, 0.005),
      C.el(0, 'size', 'Size', 0.05, 0.6, 0.001), ctl.grain,
    ],
  },
  {
    id: 'event-horizon',
    name: 'Event Horizon',
    tags: ['new', 'space', 'rings'],
    state: {
      gradient: { space: 'oklab', stops: stops([[0, '#000000'], [1, '#000000']]) },
      shape: { mode: 'linear', angle: 90 },
      distort: { warp: 0, liquid: 0 },
      elements: [
        { type: 'blackhole', x: 0.46, y: 0.52, size: 0.07, angle: 90, tilt: 0.05, extent: 14, ring: 2.6, arcWidth: 0.12, lens: 0.25, brightness: 1.3, photon: 0.3, streaks: 9, doppler: 0.25, heat: 0.9, spin: 1, color: '#ffa630', midColor: '#e8420c', coolColor: '#3a0500' },
      ],
      effects: { grain: 0.1, stipple: 0.75, glow: 0.35, glowThreshold: 0.4, vignette: 0 },
      anim: { evolve: 0, drift: 0 },
    },
    controls: [
      C.elColor(0, 'color', 'Hot'), C.elColor(0, 'midColor', 'Glow'), C.elColor(0, 'coolColor', 'Edge'),
      C.el(0, 'size', 'Size', 0.01, 0.3, 0.001), C.el(0, 'ring', 'Loop size', 1.3, 3.5), C.el(0, 'arcWidth', 'Loop width', 0.02, 0.4, 0.005), C.el(0, 'extent', 'Disk length', 2, 20, 0.1),
      C.el(0, 'angle', 'Angle', -180, 180, 1, { unit: '°' }), C.num('effects.stipple', 'Speckle', 0, 1),
    ],
  },
  {
    id: 'wave-sphere',
    name: 'Wave Sphere',
    tags: ['new', 'dots'],
    state: {
      gradient: { space: 'oklab', stops: stops([[0, '#000000'], [1, '#000000']]) },
      shape: { mode: 'linear', angle: 90 },
      distort: { warp: 0, liquid: 0 },
      elements: [
        { type: 'particles', layout: 'globe', x: 0.5, y: 0.5, size: 0.3, density: 62, spread: 0, dotSize: 0.5, thickness: 0, wave: 1, waveSize: 2.4, edgeTint: 1, color: '#8a4dff', glowColor: '#3b1aa8', accent: '#ff9a1f', backFade: 0.95, rim: 0, brightness: 1.8, spin: 1, speed: 1, twinkle: 0, flicker: 0, lean: 0, tilt: 0, haze: 0 },
      ],
      effects: { grain: 0.03, glow: 0.45, glowThreshold: 0.3, vignette: 0 },
      anim: { evolve: 0, drift: 0 },
    },
    controls: [
      C.elColor(0, 'color', 'Front'), C.elColor(0, 'accent', 'Folds'), C.elColor(0, 'glowColor', 'Back'),
      C.el(0, 'wave', 'Waves', 0, 2), C.el(0, 'waveSize', 'Wave size', 0.5, 6, 0.05), C.int('elements.0.density', 'Rows of dots', 10, 120),
      C.el(0, 'dotSize', 'Dot size', 0.05, 2), C.el(0, 'size', 'Size', 0.05, 0.6, 0.001), C.int('elements.0.speed', 'Wave speed', 0, 4, { when: onMotion }),
    ],
  },
  // ---- The user's four newest references: a ribbon of fine lines, a grainy green glow, a beam bent
  // by a glass disc and a quiet field of dots with a moving wave edge
  {
    id: 'ember-ribbon',
    name: 'Ember Ribbon',
    added: '2026-09-29',
    tags: ['new', 'moodboard', 'grid'],
    pro: true,
    state: {
      gradient: { space: 'oklab', stops: stops([[0, '#070504'], [0.36, '#0a0605'], [0.42, '#3a0d04'], [0.47, '#c2330a'], [0.5, '#ff6a1a'], [0.53, '#ffb02e'], [0.56, '#ffe28a'], [0.585, '#ffb347'], [0.62, '#5a2206'], [0.68, '#0a0605'], [1, '#070504']]) },
      shape: { mode: 'linear', angle: 90, wrap: 'clamp', zoom: 1, bendX: 1, curveX: [[0, 0.3], [0.3, 0.72], [0.68, 0.28], [1, 0.62]] },
      distort: { warp: 0.06, warpScale: 0.5, warpDetail: 1, liquid: 0 },
      patterns: [layer('contours', { color: '#1a0802', blend: 'multiply', opacity: 0.6, scale: 150, weight: 0.3 })],
      elements: [
        { type: 'sparks', x: 0.5, y: 1.02, size: 1, count: 110, rise: 1, speed: 1, dotSize: 0.45, feather: 0.3, glow: 0.3, flare: 0, brightness: 0.7, depth: 0.9, haze: 0, shrink: 0.2, fade: 0.1, twinkle: 2, flicker: 0.5, sway: 0.03, color: '#ffe2b0', glowColor: '#ff8a3a', accent: '#ffd08a' },
      ],
      tracks: [
        wave('shape.curveX.1.1', 0.66, 0.8, { label: 'Ribbon crest', min: 0, max: 1 }),
        wave('shape.curveX.2.1', 0.34, 0.2, { label: 'Ribbon dip', min: 0, max: 1, phase: 0.25 }),
      ],
      effects: { grain: 0.3, glow: 0.35, glowThreshold: 0.5, vignette: 0.3 },
      anim: { evolve: 0.5, drift: 0 },
    },
    controls: [
      C.stops([4, 5], 'Ribbon'), C.stops([6, 7], 'Ribbon light'), C.stops([2, 3, 8], 'Ribbon edge'), C.stops([0, 1, 9, 10], 'Background'),
      C.num('patterns.0.scale', 'Lines', 20, 200, 1), C.num('patterns.0.opacity', 'Line depth', 0, 1), C.num('shape.bendX', 'Curve', 0, 2),
      C.elColor(0, 'color', 'Dust'), C.int('elements.0.count', 'Dust amount', 0, 300), ctl.grain,
    ],
  },
  {
    id: 'green-glow',
    name: 'Green Glow',
    added: '2026-09-29',
    tags: ['new', 'moodboard', 'aura'],
    pro: true,
    state: {
      gradient: { space: 'oklab', stops: stops([[0, '#f4ffd8'], [0.08, '#c6ff9a'], [0.2, '#6fe36a'], [0.38, '#2a9a3c'], [0.6, '#0e3a17'], [0.85, '#050a06'], [1, '#030503']]) },
      shape: {
        mode: 'curves', combine: 'add', angle: -10, wrap: 'clamp', zoom: 1,
        curveX: [[0, 1], [0.2, 0.36], [0.5, 0], [0.8, 0.36], [1, 1]],
        curveY: [[0, 1], [0.15, 1], [0.25, 0.55], [0.35, 0.2], [0.5, 0], [0.65, 0.2], [0.75, 0.55], [0.85, 1], [1, 1]],
      },
      distort: { warp: 0.05, warpScale: 0.6, warpDetail: 2, liquid: 0 },
      tracks: [wave('shape.angle', -14, -6, { label: 'Tilt', min: -180, max: 180 })],
      effects: { grain: 0.45, glow: 0.3, glowThreshold: 0.5, vignette: 0.2 },
      anim: { evolve: 1, drift: 0.05 },
    },
    controls: [
      C.stops([0, 1], 'Core'), C.stop(2, 'Glow'), C.stop(3, 'Outer glow'), C.stops([4, 5, 6], 'Background'),
      C.num('shape.zoom', 'Glow size', 0.3, 2.5), ctl.angle, ctl.warp, ctl.grain,
    ],
  },
  {
    id: 'glass-beam',
    name: 'Glass Beam',
    added: '2026-09-29',
    tags: ['new', 'moodboard', 'glass'],
    pro: true,
    state: {
      gradient: { space: 'oklab', stops: stops([[0, '#2a2928'], [0.3, '#4a2418'], [0.6, '#d23c18'], [0.85, '#ff5e24'], [1, '#ff8a4a']]) },
      shape: {
        mode: 'curves', combine: 'multiply', angle: 35, wrap: 'clamp', zoom: 1,
        curveX: [[0, 0], [0.3, 0.03], [0.42, 0.55], [0.5, 1], [0.58, 0.6], [0.7, 0.03], [1, 0]],
        curveY: [[0, 1], [0.62, 1], [0.68, 0.15], [0.8, 0.1], [0.86, 1], [1, 1]],
      },
      distort: { warp: 0, liquid: 0 },
      elements: [
        { type: 'orb', x: 0.56, y: 0.48, size: 0.26, squash: 1, strength: 0.45, curve: 0.1, edge: 2.2, light: 0, shadow: 0, rim: 0.25, rimColor: '#ffd2b8', floatY: 0.02, floatSpeed: 1 },
      ],
      effects: { grain: 0.32, glow: 0.4, glowThreshold: 0.45, vignette: 0.1 },
      anim: { evolve: 0, drift: 0, sway: 4, swaySpeed: 1 },
    },
    controls: [
      C.stops([3, 4], 'Beam'), C.stop(2, 'Beam edge'), C.stops([0, 1], 'Background'), ctl.angle,
      C.el(0, 'size', 'Disc size', 0.05, 0.6, 0.001), C.el(0, 'edge', 'Edge bend', 0, 4), C.el(0, 'strength', 'Refraction', -1, 2),
      C.el(0, 'x', 'Disc X', 0, 1, 0.001), C.el(0, 'y', 'Disc Y', 0, 1, 0.001), C.el(0, 'rim', 'Rim light', 0, 2), ctl.grain, ctl.sway,
    ],
  },
  {
    id: 'dot-horizon',
    name: 'Dot Horizon',
    added: '2026-09-29',
    tags: ['new', 'clean', 'dots', 'everyday'],
    state: {
      gradient: { space: 'oklab', stops: stops([[0, '#f2f1ea'], [1, '#ecebe4']]) },
      shape: { mode: 'linear', angle: 90, wrap: 'clamp' },
      distort: { warp: 0, liquid: 0 },
      dots: { on: true, layout: 'grid', shape: 'circle', colorMode: 'solid', color: '#8a887f', blend: 'normal', opacity: 0.9, spacing: 12, size: 0.42, softness: 0.05, edge: 'below', edgeLevel: 0.52, edgeHeight: 0.07, edgeDetail: 2.4, edgeSpeed: 1, edgeSoft: 0.12 },
      effects: { grain: 0.02, glow: 0, vignette: 0 },
      anim: { evolve: 0, drift: 0 },
    },
    controls: [
      C.color('dots.color', 'Dots'), C.stops([0, 1], 'Background'),
      C.seg('dots.edge', 'Dots', [{ value: 'below', label: 'Below the wave' }, { value: 'above', label: 'Above the wave' }]),
      C.num('dots.edgeLevel', 'Line height', 0, 1, 0.005), C.num('dots.edgeHeight', 'Wave height', 0, 0.4, 0.005), C.num('dots.edgeDetail', 'Wave detail', 0.3, 12, 0.05),
      C.num('dots.edgeSoft', 'Edge softness', 0, 1), C.int('dots.edgeSpeed', 'Wave motion', 0, 4, { when: onMotion }),
      C.num('dots.spacing', 'Dot spacing', 4, 60, 0.5, { unit: 'px' }), C.num('dots.size', 'Dot size', 0.05, 1.2, 0.005),
    ],
  },
  // ---- Shadow play: a calm wall with soft shadows falling over it, as if the light came through
  // palm fronds, leaves, a window or blinds. The shadows sway and loop; their softness gives depth.
  {
    id: 'palm-grid',
    name: 'Palm Grid',
    added: '2026-09-30',
    tags: ['new', 'shadow', 'clean', 'grid'],
    state: {
      gradient: { space: 'oklab', stops: stops([[0, '#ffffff'], [0.55, '#f1f1f0'], [1, '#d4d4d3']]) },
      shape: { mode: 'radial', cx: 0.5, cy: 0.42, scale: 1.15 },
      distort: { warp: 0, liquid: 0 },
      effects: { grain: 0.035, grainBlend: 'softLight', glow: 0, vignette: 0.28, vignetteSoft: 0.75 },
      patterns: [{ type: 'grid', color: '#a0a0a0', blend: 'multiply', opacity: 0.55, scale: 82, weight: 0.05, dash: 0.6, fade: 0.95 }],
      dots: { on: true, layout: 'grid', color: '#a6a6a6', blend: 'normal', opacity: 0.9, spacing: 82, size: 0.13, offsetX: 41, offsetY: 41, fade: 0.95 },
      shadows: { on: true, color: '#16181c', strength: 0.62, items: [
        { type: 'window', x: 0.62, y: 0.42, size: 2.0, rotation: -16, blur: 0.12, opacity: 0.32, count: 2, spread: 0.35, skew: 0.4, sway: 0 },
        { type: 'palm', x: -0.03, y: -0.05, size: 0.66, rotation: 132, blur: 0.02, opacity: 0.8, sway: 0.45, count: 2, spread: 0.55, seed: 2 },
        { type: 'palm', x: 1.05, y: 1.02, size: 0.6, rotation: -45, blur: 0.034, opacity: 0.7, sway: 0.5, count: 2, spread: 0.6, seed: 5 },
        { type: 'shape', shape: 'hash', x: 0.1, y: 0.87, size: 0.5, rotation: -4, blur: 0.04, opacity: 1.45, sway: 0.1 },
      ] },
      anim: { evolve: 0, drift: 0, duration: 12 },
    },
    controls: [
      C.stops([0, 1, 2], 'Wall'), C.color('shadows.color', 'Shadow'), C.num('shadows.strength', 'Shadow strength', 0, 1),
      C.seg('shadows.items.3.shape', 'In front', [['hash', '#'], ['plus', '+'], ['circle', '●'], ['star', '★'], ['ring', '○']].map(([value, label]) => ({ value, label }))),
      C.num('shadows.items.3.blur', 'Front softness', 0, 0.15, 0.001), C.num('shadows.items.1.blur', 'Palm softness', 0, 0.12, 0.001),
      C.num('shadows.items.1.sway', 'Breeze', 0, 1.5, 0.01, { when: onMotion }),
      C.colors(['patterns.0.color', 'dots.color'], 'Grid'), C.num('patterns.0.opacity', 'Grid', 0, 1), ctl.grain,
    ],
  },
  {
    id: 'window-light',
    name: 'Window Light',
    added: '2026-09-30',
    tags: ['new', 'shadow', 'clean', 'everyday'],
    state: {
      gradient: { space: 'oklab', stops: stops([[0, '#f6ede2'], [0.6, '#eadccb'], [1, '#d3c1ac']]) },
      shape: { mode: 'radial', cx: 0.62, cy: 0.35, scale: 1.2 },
      distort: { warp: 0, liquid: 0 },
      effects: { grain: 0.05, grainBlend: 'softLight', glow: 0, vignette: 0.3, vignetteSoft: 0.8 },
      shadows: { on: true, color: '#5a4636', strength: 0.7, light: '#ffe9c9', glow: 0.35, items: [
        { type: 'window', x: 0.6, y: 0.4, size: 1.05, rotation: -12, blur: 0.03, opacity: 0.9, count: 2, spread: 0.35, skew: 0.45, sway: 0 },
        { type: 'branch', x: 1.02, y: -0.02, size: 0.75, rotation: -140, blur: 0.012, opacity: 0.85, count: 2, spread: 0.45, sway: 0.6, seed: 4 },
      ] },
      anim: { evolve: 0, drift: 0, duration: 12 },
    },
    controls: [
      C.stops([0, 1, 2], 'Wall'), C.color('shadows.color', 'Shadow'), C.color('shadows.light', 'Sunlight'), C.num('shadows.glow', 'Warmth', 0, 1),
      C.num('shadows.strength', 'Shadow strength', 0, 1), C.num('shadows.items.0.skew', 'Slant of the light', -1, 1), C.num('shadows.items.0.blur', 'Window softness', 0, 0.15, 0.001),
      C.int('shadows.items.0.count', 'Panes', 1, 4), C.num('shadows.items.1.sway', 'Breeze', 0, 1.5, 0.01, { when: onMotion }), ctl.grain,
    ],
  },
  {
    id: 'monstera-blinds',
    name: 'Monstera Blinds',
    added: '2026-09-30',
    tags: ['new', 'shadow', 'clean'],
    state: {
      gradient: { space: 'oklab', stops: stops([[0, '#f1f3ec'], [0.6, '#e3e8dc'], [1, '#c9d1c0']]) },
      shape: { mode: 'radial', cx: 0.4, cy: 0.4, scale: 1.2 },
      distort: { warp: 0, liquid: 0 },
      effects: { grain: 0.04, grainBlend: 'softLight', glow: 0, vignette: 0.25, vignetteSoft: 0.8 },
      shadows: { on: true, color: '#26302a', strength: 0.55, light: '#fff8e8', glow: 0.25, items: [
        { type: 'blinds', x: 0.45, y: 0.42, size: 1.6, rotation: -20, blur: 0.018, opacity: 0.75, count: 5, skew: 0.35, sway: 0 },
        { type: 'monstera', x: 0.96, y: 1.05, size: 0.72, rotation: -30, blur: 0.01, opacity: 1.1, count: 2, spread: 0.55, sway: 0.35, seed: 3 },
      ] },
      anim: { evolve: 0, drift: 0, duration: 14 },
    },
    controls: [
      C.stops([0, 1, 2], 'Wall'), C.color('shadows.color', 'Shadow'), C.num('shadows.strength', 'Shadow strength', 0, 1),
      C.int('shadows.items.0.count', 'Slats', 1, 10), C.num('shadows.items.0.rotation', 'Blinds angle', -90, 90, 0.5, { unit: '°' }),
      C.num('shadows.items.1.blur', 'Leaf softness', 0, 0.12, 0.001), C.num('shadows.items.1.size', 'Leaf size', 0.2, 1.5),
      C.num('shadows.items.1.sway', 'Breeze', 0, 1.5, 0.01, { when: onMotion }), ctl.grain,
    ],
  },
  {
    id: 'noir-blinds',
    name: 'Noir Blinds',
    added: '2026-09-30',
    tags: ['new', 'shadow'],
    state: {
      gradient: { space: 'oklab', stops: stops([[0, '#8a8680'], [0.6, '#5d5a57'], [1, '#2a2927']]) },
      shape: { mode: 'radial', cx: 0.55, cy: 0.38, scale: 1.1 },
      distort: { warp: 0, liquid: 0 },
      effects: { grain: 0.1, grainBlend: 'overlay', glow: 0.15, glowThreshold: 0.6, vignette: 0.45, vignetteSoft: 0.7 },
      shadows: { on: true, color: '#070708', strength: 0.88, light: '#ffcf8f', glow: 0.55, items: [
        { type: 'blinds', x: 0.55, y: 0.45, size: 1.25, rotation: -24, blur: 0.012, opacity: 1, count: 6, skew: 0.5, sway: 0 },
        { type: 'palm', x: 0.02, y: 1.06, size: 0.7, rotation: 20, blur: 0.02, opacity: 1, count: 3, spread: 0.5, sway: 0.5, seed: 8 },
      ] },
      anim: { evolve: 0, drift: 0, duration: 12 },
    },
    controls: [
      C.stops([0, 1, 2], 'Wall'), C.color('shadows.light', 'Light'), C.num('shadows.glow', 'Warmth', 0, 1), C.num('shadows.strength', 'Darkness', 0, 1),
      C.int('shadows.items.0.count', 'Slats', 1, 10), C.num('shadows.items.0.skew', 'Slant of the light', -1, 1),
      C.num('shadows.items.1.blur', 'Palm softness', 0, 0.12, 0.001), C.num('shadows.items.1.sway', 'Breeze', 0, 1.5, 0.01, { when: onMotion }), ctl.grain,
    ],
  },
  {
    id: 'golden-palms',
    name: 'Golden Palms',
    added: '2026-09-30',
    tags: ['new', 'shadow', 'everyday'],
    state: {
      gradient: { space: 'oklab', stops: stops([[0, '#ffe3c4'], [0.5, '#f6c69a'], [1, '#e39a6e']]) },
      shape: { mode: 'radial', cx: 0.7, cy: 0.25, scale: 1.3 },
      distort: { warp: 0, liquid: 0 },
      effects: { grain: 0.05, grainBlend: 'softLight', glow: 0.1, glowThreshold: 0.7, vignette: 0.3, vignetteSoft: 0.8 },
      shadows: { on: true, color: '#6a3322', strength: 0.55, light: '#fff0d8', glow: 0.2, items: [
        { type: 'palm', x: 1.03, y: -0.05, size: 0.82, rotation: -128, blur: 0.018, opacity: 0.9, count: 2, spread: 0.6, sway: 0.5, seed: 11 },
        { type: 'palm', x: -0.05, y: 0.62, size: 0.65, rotation: 70, blur: 0.04, opacity: 0.7, count: 2, spread: 0.5, sway: 0.4, seed: 6 },
        { type: 'window', x: 0.5, y: 0.55, size: 2.2, rotation: -20, blur: 0.12, opacity: 0.35, count: 1, spread: 0.3, skew: 0.35, sway: 0 },
      ] },
      anim: { evolve: 0, drift: 0, duration: 12 },
    },
    controls: [
      C.stops([0, 1, 2], 'Sunset'), C.color('shadows.color', 'Shadow'), C.num('shadows.strength', 'Shadow strength', 0, 1),
      C.num('shadows.items.0.blur', 'Near palm softness', 0, 0.12, 0.001), C.num('shadows.items.1.blur', 'Far palm softness', 0, 0.12, 0.001),
      C.num('shadows.items.0.sway', 'Breeze', 0, 1.5, 0.01, { when: onMotion }), ctl.grain,
    ],
  },
  {
    id: 'shadow-geometry',
    name: 'Shadow Geometry',
    added: '2026-09-30',
    tags: ['new', 'shadow', 'clean'],
    state: {
      gradient: { space: 'oklab', stops: stops([[0, '#f7f7f7'], [0.6, '#ececed'], [1, '#d5d6d9']]) },
      shape: { mode: 'radial', cx: 0.5, cy: 0.45, scale: 1.2 },
      distort: { warp: 0, liquid: 0 },
      effects: { grain: 0.035, grainBlend: 'softLight', glow: 0, vignette: 0.25, vignetteSoft: 0.8 },
      dots: { on: true, layout: 'grid', color: '#b4b5b9', blend: 'normal', opacity: 0.9, spacing: 36, size: 0.1, fade: 0.8 },
      shadows: { on: true, color: '#1a1c22', strength: 0.6, items: [
        { type: 'shape', shape: 'plus', x: 0.8, y: 0.2, size: 0.34, rotation: 12, blur: 0.012, opacity: 0.9, sway: 0.3, seed: 1 },
        { type: 'shape', shape: 'ring', x: 0.18, y: 0.35, size: 0.42, rotation: 0, blur: 0.05, opacity: 0.7, sway: 0.2, seed: 3 },
        { type: 'shape', shape: 'circle', x: 0.72, y: 0.82, size: 0.5, rotation: 0, blur: 0.08, opacity: 0.6, sway: 0.2, seed: 5 },
        { type: 'shape', shape: 'star', x: 0.28, y: 0.78, size: 0.24, rotation: -10, blur: 0.022, opacity: 1.2, sway: 0.4, seed: 7 },
      ] },
      anim: { evolve: 0, drift: 0, duration: 12 },
    },
    controls: [
      C.stops([0, 1, 2], 'Wall'), C.color('shadows.color', 'Shadow'), C.num('shadows.strength', 'Shadow strength', 0, 1),
      ...[0, 1, 2, 3].map((i) => C.seg(`shadows.items.${i}.shape`, `Shape ${i + 1}`, [['plus', '+'], ['ring', '○'], ['circle', '●'], ['star', '★'], ['hash', '#'], ['bar', '│']].map(([value, label]) => ({ value, label })))),
      C.color('dots.color', 'Dots'), ctl.grain,
    ],
  },
  {
    id: 'arch-light',
    name: 'Arch Light',
    added: '2026-09-30',
    tags: ['new', 'shadow', 'clean', 'warm'],
    state: {
      gradient: { space: 'oklab', stops: stops([[0, '#f7eee2'], [0.55, '#ecdcc7'], [1, '#cfb699']]) },
      shape: { mode: 'radial', cx: 0.6, cy: 0.36, scale: 1.2 },
      distort: { warp: 0, liquid: 0 },
      effects: { grain: 0.04, grainBlend: 'softLight', glow: 0, vignette: 0.28, vignetteSoft: 0.8 },
      shadows: { on: true, color: '#5b4330', strength: 0.7, light: '#ffe6c2', glow: 0.35, items: [
        { type: 'arch', x: 0.54, y: 0.5, size: 0.46, rotation: -10, blur: 0.03, opacity: 0.75, count: 1, spread: 0.3, skew: 0.3, sway: 0 },
        { type: 'branch', x: 1.02, y: -0.03, size: 0.72, rotation: -135, blur: 0.014, opacity: 0.85, count: 2, spread: 0.4, sway: 0.5, seed: 6 },
      ] },
      anim: { evolve: 0, drift: 0, duration: 12 },
    },
    controls: [
      C.stops([0, 1, 2], 'Wall'), C.color('shadows.color', 'Shadow'), C.color('shadows.light', 'Sunlight'), C.num('shadows.strength', 'Shadow strength', 0, 1),
      C.int('shadows.items.0.count', 'Arches', 1, 4), C.num('shadows.items.0.size', 'Window size', 0.2, 1.2), C.num('shadows.items.0.skew', 'Slant of the light', -1, 1),
      C.num('shadows.items.0.blur', 'Window softness', 0, 0.12, 0.001), C.num('shadows.items.1.sway', 'Breeze', 0, 1.5, 0.01, { when: onMotion }), ctl.grain,
    ],
  },
  {
    id: 'sun-arcade',
    name: 'Sun Arcade',
    added: '2026-09-30',
    tags: ['new', 'shadow', 'warm'],
    state: {
      gradient: { space: 'oklab', stops: stops([[0, '#f8dcc8'], [0.55, '#ecbd9f'], [1, '#c98c6c']]) },
      shape: { mode: 'radial', cx: 0.42, cy: 0.3, scale: 1.2 },
      distort: { warp: 0, liquid: 0 },
      effects: { grain: 0.04, grainBlend: 'softLight', glow: 0, vignette: 0.28, vignetteSoft: 0.8 },
      shadows: { on: true, color: '#6a2f1e', strength: 0.72, light: '#ffe2bd', glow: 0.4, items: [
        { type: 'arch', x: 0.52, y: 0.48, size: 0.58, rotation: -18, blur: 0.028, opacity: 0.95, count: 3, spread: 0.5, skew: 0.5, sway: 0 },
        { type: 'palm', x: -0.05, y: 1.05, size: 0.62, rotation: 40, blur: 0.02, opacity: 0.75, count: 3, spread: 0.6, sway: 0.45, seed: 3 },
      ] },
      anim: { evolve: 0, drift: 0, duration: 12 },
    },
    controls: [
      C.stops([0, 1, 2], 'Wall'), C.color('shadows.color', 'Shadow'), C.color('shadows.light', 'Sunlight'), C.num('shadows.strength', 'Shadow strength', 0, 1),
      C.int('shadows.items.0.count', 'Arches', 1, 4), C.num('shadows.items.0.spread', 'Pillars', 0, 1), C.num('shadows.items.0.skew', 'Slant of the light', -1, 1),
      C.num('shadows.items.0.rotation', 'Angle', -60, 60, 0.5, { unit: '°' }), C.num('shadows.items.1.sway', 'Breeze', 0, 1.5, 0.01, { when: onMotion }), ctl.grain,
    ],
  },
  {
    id: 'garden-trellis',
    name: 'Garden Trellis',
    added: '2026-09-30',
    tags: ['new', 'shadow', 'clean'],
    state: {
      gradient: { space: 'oklab', stops: stops([[0, '#f4f6f0'], [0.55, '#e5eadf'], [1, '#c8d0be']]) },
      shape: { mode: 'radial', cx: 0.55, cy: 0.4, scale: 1.2 },
      distort: { warp: 0, liquid: 0 },
      effects: { grain: 0.04, grainBlend: 'softLight', glow: 0, vignette: 0.28, vignetteSoft: 0.8 },
      shadows: { on: true, color: '#2c3828', strength: 0.6, light: '#fff8e6', glow: 0.2, items: [
        { type: 'window', x: 0.6, y: 0.42, size: 2.0, rotation: -12, blur: 0.12, opacity: 0.3, count: 2, spread: 0.35, skew: 0.35, sway: 0 },
        { type: 'lattice', x: 0.42, y: 0.6, size: 0.58, rotation: 6, blur: 0.03, opacity: 0.65, count: 4, spread: 0.45, sway: 0.1 },
        { type: 'branch', x: -0.02, y: 0.12, size: 0.62, rotation: 120, blur: 0.01, opacity: 0.9, count: 3, spread: 0.5, sway: 0.5, seed: 9 },
        { type: 'branch', x: 1.02, y: 0.98, size: 0.5, rotation: -60, blur: 0.03, opacity: 0.6, count: 2, spread: 0.45, sway: 0.5, seed: 3 },
      ] },
      anim: { evolve: 0, drift: 0, duration: 12 },
    },
    controls: [
      C.stops([0, 1, 2], 'Wall'), C.color('shadows.color', 'Shadow'), C.num('shadows.strength', 'Shadow strength', 0, 1),
      C.int('shadows.items.1.count', 'Trellis slats', 2, 10), C.num('shadows.items.1.size', 'Trellis size', 0.2, 1.2), C.num('shadows.items.1.blur', 'Trellis softness', 0, 0.12, 0.001),
      C.num('shadows.items.2.size', 'Vine', 0.2, 1.2), C.num('shadows.items.2.sway', 'Breeze', 0, 1.5, 0.01, { when: onMotion }), ctl.grain,
    ],
  },
  {
    id: 'moon-arch',
    name: 'Moon Arch',
    added: '2026-09-30',
    tags: ['new', 'shadow', 'dark'],
    state: {
      gradient: { space: 'oklab', stops: stops([[0, '#6d86b8'], [0.55, '#4b628f'], [1, '#2a3858']]) },
      shape: { mode: 'radial', cx: 0.55, cy: 0.42, scale: 1.1 },
      distort: { warp: 0, liquid: 0 },
      effects: { grain: 0.04, grainBlend: 'softLight', glow: 0, vignette: 0.45, vignetteSoft: 0.8 },
      dots: { on: true, layout: 'grid', color: '#9fb4dc', blend: 'normal', opacity: 0.5, spacing: 40, size: 0.09, fade: 0.8 },
      shadows: { on: true, color: '#070a12', strength: 0.8, light: '#dbe7ff', glow: 0.3, items: [
        { type: 'arch', x: 0.54, y: 0.5, size: 0.48, rotation: -10, blur: 0.028, opacity: 1.3, count: 1, spread: 0.3, skew: 0.3, sway: 0 },
        { type: 'palm', x: 1.03, y: -0.02, size: 0.6, rotation: -130, blur: 0.02, opacity: 0.9, count: 2, spread: 0.55, sway: 0.4, seed: 2 },
      ] },
      anim: { evolve: 0, drift: 0, duration: 12 },
    },
    controls: [
      C.stops([0, 1, 2], 'Moonlight'), C.color('shadows.color', 'Night'), C.num('shadows.items.0.opacity', 'Darkness', 0, 1.5),
      C.int('shadows.items.0.count', 'Arches', 1, 4), C.num('shadows.items.0.size', 'Window size', 0.2, 1.2), C.num('shadows.items.0.skew', 'Slant of the light', -1, 1),
      C.color('dots.color', 'Dots'), C.num('shadows.items.1.sway', 'Breeze', 0, 1.5, 0.01, { when: onMotion }), ctl.grain,
    ],
  },
  {
    id: 'blush-shapes',
    name: 'Blush Shapes',
    added: '2026-09-30',
    tags: ['new', 'shadow', 'clean'],
    state: {
      gradient: { space: 'oklab', stops: stops([[0, '#fcf1ee'], [0.55, '#f5ddd9'], [1, '#e3bdb8']]) },
      shape: { mode: 'radial', cx: 0.5, cy: 0.45, scale: 1.2 },
      distort: { warp: 0, liquid: 0 },
      effects: { grain: 0.04, grainBlend: 'softLight', glow: 0, vignette: 0.22, vignetteSoft: 0.8 },
      dots: { on: true, layout: 'grid', color: '#d8a8a2', blend: 'normal', opacity: 0.85, spacing: 34, size: 0.1, fade: 0.8 },
      shadows: { on: true, color: '#5a2230', strength: 0.5, items: [
        { type: 'shape', shape: 'asterisk', x: 0.74, y: 0.22, size: 0.22, rotation: 10, blur: 0.008, opacity: 1.0, sway: 0.35, seed: 1 },
        { type: 'shape', shape: 'circle', x: 0.22, y: 0.36, size: 0.4, rotation: 0, blur: 0.09, opacity: 0.6, sway: 0.2, seed: 3 },
        { type: 'shape', shape: 'pill', x: 0.3, y: 0.82, size: 0.3, rotation: -25, blur: 0.018, opacity: 0.9, sway: 0.3, seed: 5 },
        { type: 'shape', shape: 'triangle', x: 0.8, y: 0.6, size: 0.26, rotation: 8, blur: 0.035, opacity: 0.8, sway: 0.25, seed: 7 },
      ] },
      anim: { evolve: 0, drift: 0, duration: 12 },
    },
    controls: [
      C.stops([0, 1, 2], 'Wall'), C.color('shadows.color', 'Shadow'), C.num('shadows.strength', 'Shadow strength', 0, 1),
      ...[0, 1, 2, 3].map((i) => C.seg(`shadows.items.${i}.shape`, `Shape ${i + 1}`, [['asterisk', '✱'], ['triangle', '▲'], ['pill', '⬬'], ['circle', '●'], ['plus', '+'], ['star', '★']].map(([value, label]) => ({ value, label })))),
      C.color('dots.color', 'Dots'), ctl.grain,
    ],
  },
  {
    id: 'depth-marks',
    name: 'Depth Marks',
    added: '2026-09-30',
    tags: ['new', 'shadow', 'clean', 'grid'],
    state: {
      gradient: { space: 'oklab', stops: stops([[0, '#ffffff'], [0.55, '#f1f1f0'], [1, '#d6d6d5']]) },
      shape: { mode: 'radial', cx: 0.5, cy: 0.42, scale: 1.15 },
      distort: { warp: 0, liquid: 0 },
      effects: { grain: 0.04, grainBlend: 'softLight', glow: 0, vignette: 0.28, vignetteSoft: 0.8 },
      patterns: [{ type: 'grid', color: '#a0a0a0', blend: 'multiply', opacity: 0.5, scale: 82, weight: 0.05, dash: 0.6, fade: 0.95 }],
      shadows: { on: true, color: '#16181c', strength: 0.62, items: [
        { type: 'shape', shape: 'hash', x: 0.8, y: 0.2, size: 0.2, rotation: 6, blur: 0.004, opacity: 1.2, sway: 0.2, seed: 1 },
        { type: 'shape', shape: 'hash', x: 0.25, y: 0.42, size: 0.34, rotation: -8, blur: 0.022, opacity: 1.0, sway: 0.2, seed: 3 },
        { type: 'shape', shape: 'hash', x: 0.72, y: 0.86, size: 0.66, rotation: 12, blur: 0.06, opacity: 0.8, sway: 0.15, seed: 5 },
      ] },
      anim: { evolve: 0, drift: 0, duration: 12 },
    },
    controls: [
      C.stops([0, 1, 2], 'Wall'), C.color('shadows.color', 'Shadow'), C.num('shadows.strength', 'Shadow strength', 0, 1),
      ...[['0', 'Near'], ['1', 'Middle'], ['2', 'Far']].map(([i, label]) => C.seg(`shadows.items.${i}.shape`, label, [['hash', '#'], ['plus', '+'], ['asterisk', '✱'], ['star', '★'], ['ring', '○']].map(([value, l]) => ({ value, label: l })))),
      C.num('shadows.items.2.blur', 'Far softness', 0, 0.15, 0.001), C.colors(['patterns.0.color'], 'Grid'), C.num('patterns.0.opacity', 'Grid', 0, 1), ctl.grain,
    ],
  },
  {
    id: 'blueprint-palms',
    name: 'Blueprint Palms',
    added: '2026-09-30',
    tags: ['new', 'shadow', 'grid'],
    state: {
      gradient: { space: 'oklab', stops: stops([[0, '#6b93e6'], [0.55, '#4a74cf'], [1, '#2a4f9f']]) },
      shape: { mode: 'radial', cx: 0.5, cy: 0.4, scale: 1.2 },
      distort: { warp: 0, liquid: 0 },
      effects: { grain: 0.04, grainBlend: 'softLight', glow: 0, vignette: 0.35, vignetteSoft: 0.8 },
      patterns: [{ type: 'grid', color: '#e3ecff', blend: 'normal', opacity: 0.4, scale: 150, weight: 0.03, subdiv: 5, minor: 0.4, fade: 0.9 }],
      shadows: { on: true, color: '#0c1d52', strength: 0.5, items: [
        { type: 'palm', x: -0.03, y: -0.04, size: 0.6, rotation: 128, blur: 0.008, opacity: 0.75, count: 2, spread: 0.5, sway: 0.45, seed: 4 },
        { type: 'palm', x: 1.04, y: 1.04, size: 0.66, rotation: -48, blur: 0.05, opacity: 0.75, count: 3, spread: 0.6, sway: 0.5, seed: 8 },
      ] },
      anim: { evolve: 0, drift: 0, duration: 12 },
    },
    controls: [
      C.stops([0, 1, 2], 'Paper'), C.color('patterns.0.color', 'Lines'), C.num('patterns.0.opacity', 'Grid', 0, 1),
      C.color('shadows.color', 'Shadow'), C.num('shadows.strength', 'Shadow strength', 0, 1),
      C.num('shadows.items.1.blur', 'Far palm softness', 0, 0.12, 0.001), C.num('shadows.items.0.sway', 'Breeze', 0, 1.5, 0.01, { when: onMotion }), ctl.grain,
    ],
  },
  // Detailed silhouettes (ferns, pampas, tulips, a wine glass…) and objects floating over grid paper.
  {
    id: 'fern-depth',
    name: 'Fern Depth',
    added: '2026-09-30',
    tags: ['new', 'shadow', 'clean', 'grid'],
    state: {
      gradient: { space: 'oklab', stops: stops([[0, '#fbfbf7'], [0.55, '#eef0e8'], [1, '#d3d8c8']]) },
      shape: { mode: 'radial', cx: 0.5, cy: 0.42, scale: 1.2 },
      distort: { warp: 0, liquid: 0 },
      effects: { grain: 0.04, grainBlend: 'softLight', glow: 0, vignette: 0.26, vignetteSoft: 0.8 },
      patterns: [{ type: 'grid', color: '#9aa38d', blend: 'multiply', opacity: 0.4, scale: 120, weight: 0.03, subdiv: 4, minor: 0.35, fade: 0.9 }],
      shadows: { on: true, color: '#1c2418', strength: 0.6, items: [
        { type: 'stamp', stamp: 'fern', x: 0.78, y: 0.42, size: 1.25, rotation: -14, blur: 0.075, opacity: 0.55, sway: 0.3 },
        { type: 'stamp', stamp: 'fern', x: 0.3, y: 0.66, size: 0.85, rotation: 16, blur: 0.03, opacity: 0.8, sway: 0.4 },
        { type: 'stamp', stamp: 'fern', x: 0.62, y: 0.86, size: 0.5, rotation: -6, blur: 0.006, opacity: 1.1, sway: 0.5 },
      ] },
      anim: { evolve: 0, drift: 0, duration: 12 },
    },
    controls: [
      C.stops([0, 1, 2], 'Paper'), C.color('shadows.color', 'Shadow'), C.num('shadows.strength', 'Shadow strength', 0, 1),
      C.seg('shadows.items.2.stamp', 'Near plant', [['fern', 'Fern'], ['eucalyptus', 'Eucalyptus'], ['olive', 'Olive'], ['grass', 'Grass']].map(([value, label]) => ({ value, label }))),
      C.num('shadows.items.0.blur', 'Far softness', 0, 0.15, 0.001), C.color('patterns.0.color', 'Grid'), C.num('patterns.0.opacity', 'Grid strength', 0, 1),
      C.num('shadows.items.1.sway', 'Breeze', 0, 1.5, 0.01, { when: onMotion }), ctl.grain,
    ],
  },
  {
    id: 'floating-plus',
    name: 'Floating Plus',
    added: '2026-09-30',
    tags: ['new', 'shadow', 'clean', 'grid', '3d'],
    state: {
      gradient: { space: 'oklab', stops: stops([[0, '#ffffff'], [0.55, '#f2f2f0'], [1, '#d8d8d6']]) },
      shape: { mode: 'radial', cx: 0.5, cy: 0.42, scale: 1.2 },
      distort: { warp: 0, liquid: 0 },
      effects: { grain: 0.04, grainBlend: 'softLight', glow: 0, vignette: 0.26, vignetteSoft: 0.8 },
      patterns: [{ type: 'grid', color: '#a8a8a8', blend: 'multiply', opacity: 0.45, scale: 60, weight: 0.04, fade: 0.9 }],
      elements: [
        { type: 'shape3d', shape: 'plus', material: 'clay', x: 0.44, y: 0.44, size: 0.17, yaw: 18, tilt: 16, roll: 10, spin: 0, rock: 8, rockSpeed: 1, floatY: 0.012, floatSpeed: 1, perspective: 0.45, lightAngle: 135, specular: 0.6, rim: 0.3, shadow: 0.5, thickness: 0.5, color: '#3456f5', rimColor: '#eef2ff', accent: '#9fb2ff' },
      ],
      // Its own shadow on the paper, and two more plus marks farther off: bigger and softer.
      shadows: { on: true, color: '#141a33', strength: 0.55, items: [
        { type: 'shape', shape: 'plus', x: 0.52, y: 0.555, size: 0.3, rotation: 10, blur: 0.035, opacity: 0.8, sway: 0.1, seed: 1 },
        { type: 'shape', shape: 'plus', x: 0.84, y: 0.14, size: 0.46, rotation: -14, blur: 0.055, opacity: 0.45, sway: 0.2, seed: 3 },
        { type: 'shape', shape: 'plus', x: 0.14, y: 0.88, size: 0.66, rotation: 22, blur: 0.075, opacity: 0.4, sway: 0.15, seed: 5 },
      ] },
      anim: { evolve: 0, drift: 0, duration: 12 },
    },
    controls: [
      C.elColor(0, 'color', 'Object'), C.seg('elements.0.material', 'Material', MATERIAL_OPTIONS), C.stops([0, 1, 2], 'Paper'),
      C.color('shadows.color', 'Shadow'), C.num('shadows.strength', 'Shadow strength', 0, 1),
      C.color('patterns.0.color', 'Grid'), C.num('patterns.0.opacity', 'Grid strength', 0, 1), ctl.grain,
    ],
  },
  {
    id: 'glass-ring',
    name: 'Glass Ring',
    added: '2026-09-30',
    tags: ['new', 'shadow', 'clean', 'grid', '3d'],
    state: {
      gradient: { space: 'oklab', stops: stops([[0, '#f7f9fc'], [0.55, '#eaeef4'], [1, '#c9d2de']]) },
      shape: { mode: 'radial', cx: 0.5, cy: 0.42, scale: 1.2 },
      distort: { warp: 0, liquid: 0 },
      effects: { grain: 0.04, grainBlend: 'softLight', glow: 0, vignette: 0.26, vignetteSoft: 0.8 },
      patterns: [{ type: 'grid', color: '#8fa0b8', blend: 'multiply', opacity: 0.4, scale: 96, weight: 0.03, subdiv: 4, minor: 0.35, fade: 0.9 }],
      elements: [
        { type: 'shape3d', shape: 'torus', material: 'glass', x: 0.46, y: 0.43, size: 0.24, yaw: 0, tilt: 10, roll: 0, spin: 0, rock: 5, rockSpeed: 1, perspective: 0.5, refraction: 0.95, reflection: 0.55, frost: 0.03, absorb: 0.18, thickness: 0.4, iridescence: 0.25, specular: 1.2, rim: 0.5, shadow: 0.2, color: '#eef2ff', rimColor: '#ffffff', accent: '#9fc4ff' },
      ],
      // Glass lets some light through, so its shadow on the paper is a light one.
      shadows: { on: true, color: '#1a2440', strength: 0.5, items: [
        { type: 'shape', shape: 'ring', x: 0.555, y: 0.57, size: 0.44, rotation: 0, blur: 0.045, opacity: 0.42, sway: 0, seed: 1 },
      ] },
      anim: { evolve: 0, drift: 0, duration: 12 },
    },
    controls: [
      C.el(0, 'iridescence', 'Rainbow', 0, 1), C.elColor(0, 'accent', 'Glass tint'), C.stops([0, 1, 2], 'Paper'),
      C.color('shadows.color', 'Shadow'), C.num('shadows.items.0.opacity', 'Shadow', 0, 1.5),
      C.color('patterns.0.color', 'Grid'), C.num('patterns.0.opacity', 'Grid strength', 0, 1), ctl.grain,
    ],
  },
  {
    id: 'eucalyptus-calm',
    name: 'Eucalyptus',
    added: '2026-09-30',
    tags: ['new', 'shadow', 'clean'],
    state: {
      gradient: { space: 'oklab', stops: stops([[0, '#f1f4ef'], [0.55, '#dde5dc'], [1, '#b3c1b2']]) },
      shape: { mode: 'radial', cx: 0.5, cy: 0.42, scale: 1.2 },
      distort: { warp: 0, liquid: 0 },
      effects: { grain: 0.04, grainBlend: 'softLight', glow: 0, vignette: 0.26, vignetteSoft: 0.8 },
      dots: { on: true, layout: 'grid', color: '#9aab99', blend: 'normal', opacity: 0.8, spacing: 34, size: 0.1, fade: 0.8 },
      shadows: { on: true, color: '#18241c', strength: 0.55, light: '#fbfff4', glow: 0.2, items: [
        { type: 'stamp', stamp: 'eucalyptus', x: 0.1, y: 0.2, size: 0.85, rotation: 150, blur: 0.008, opacity: 1, sway: 0.5 },
        { type: 'stamp', stamp: 'eucalyptus', x: 0.62, y: 0.5, size: 1.3, rotation: -160, blur: 0.08, opacity: 0.45, sway: 0.3 },
        { type: 'stamp', stamp: 'eucalyptus', x: 0.9, y: 0.86, size: 0.9, rotation: -30, blur: 0.03, opacity: 0.75, sway: 0.45 },
      ] },
      anim: { evolve: 0, drift: 0, duration: 12 },
    },
    controls: [
      C.stops([0, 1, 2], 'Wall'), C.color('shadows.color', 'Shadow'), C.num('shadows.strength', 'Shadow strength', 0, 1),
      C.seg('shadows.items.0.stamp', 'Near sprig', [['eucalyptus', 'Eucalyptus'], ['olive', 'Olive'], ['ginkgo', 'Ginkgo'], ['fern', 'Fern']].map(([value, label]) => ({ value, label }))),
      C.num('shadows.items.1.blur', 'Far softness', 0, 0.15, 0.001), C.color('dots.color', 'Dots'), C.num('dots.opacity', 'Dots strength', 0, 1),
      C.num('shadows.items.0.sway', 'Breeze', 0, 1.5, 0.01, { when: onMotion }), ctl.grain,
    ],
  },
  {
    id: 'pampas-hour',
    name: 'Pampas Hour',
    added: '2026-09-30',
    tags: ['new', 'shadow', 'warm', 'everyday'],
    state: {
      gradient: { space: 'oklab', stops: stops([[0, '#ffe9d2'], [0.5, '#f7c9a2'], [1, '#d99470']]) },
      shape: { mode: 'radial', cx: 0.5, cy: 0.42, scale: 1.2 },
      distort: { warp: 0, liquid: 0 },
      effects: { grain: 0.04, grainBlend: 'softLight', glow: 0, vignette: 0.26, vignetteSoft: 0.8 },
      // Low golden-hour sun through blinds, pampas plumes in a vase near the wall.
      shadows: { on: true, color: '#5a2c16', strength: 0.55, light: '#ffd9a8', glow: 0.4, items: [
        { type: 'blinds', x: 0.55, y: 0.42, size: 1.7, rotation: -24, blur: 0.04, opacity: 0.6, count: 7, spread: 0.45, skew: 0.35, sway: 0 },
        { type: 'stamp', stamp: 'pampas', x: 0.3, y: 0.62, size: 1.0, rotation: 8, blur: 0.012, opacity: 0.9, sway: 0.5 },
        { type: 'stamp', stamp: 'pampas', x: 0.82, y: 0.7, size: 0.9, rotation: -12, blur: 0.06, opacity: 0.55, sway: 0.4 },
      ] },
      anim: { evolve: 0, drift: 0, duration: 12 },
    },
    controls: [
      C.stops([0, 1, 2], 'Wall'), C.color('shadows.color', 'Shadow'), C.num('shadows.strength', 'Shadow strength', 0, 1),
      C.color('shadows.light', 'Sunlight'), C.num('shadows.glow', 'Warm light', 0, 1), C.num('shadows.items.0.opacity', 'Blinds', 0, 1.5),
      C.seg('shadows.items.1.stamp', 'Near plant', [['pampas', 'Pampas'], ['grass', 'Grass'], ['bouquet', 'Bouquet'], ['fern', 'Fern']].map(([value, label]) => ({ value, label }))),
      C.num('shadows.items.1.sway', 'Breeze', 0, 1.5, 0.01, { when: onMotion }), ctl.grain,
    ],
  },
  {
    id: 'tulip-still',
    name: 'Tulip Still Life',
    added: '2026-09-30',
    tags: ['new', 'shadow', 'clean', 'everyday'],
    state: {
      gradient: { space: 'oklab', stops: stops([[0, '#fdeeee'], [0.55, '#f5d9d8'], [1, '#dcb2b0']]) },
      shape: { mode: 'radial', cx: 0.5, cy: 0.42, scale: 1.2 },
      distort: { warp: 0, liquid: 0 },
      effects: { grain: 0.04, grainBlend: 'softLight', glow: 0, vignette: 0.26, vignetteSoft: 0.8 },
      shadows: { on: true, color: '#4a1e24', strength: 0.5, light: '#fff1e8', glow: 0.25, items: [
        { type: 'window', x: 0.6, y: 0.4, size: 1.9, rotation: -14, blur: 0.1, opacity: 0.35, count: 2, spread: 0.35, skew: 0.4, sway: 0 },
        { type: 'stamp', stamp: 'tulips', x: 0.42, y: 0.66, size: 0.7, rotation: 4, blur: 0.01, opacity: 0.9, sway: 0.3 },
      ] },
      anim: { evolve: 0, drift: 0, duration: 12 },
    },
    controls: [
      C.stops([0, 1, 2], 'Wall'), C.color('shadows.color', 'Shadow'), C.num('shadows.strength', 'Shadow strength', 0, 1),
      C.seg('shadows.items.1.stamp', 'Vase', [['tulips', 'Tulips'], ['bouquet', 'Bouquet'], ['pampas', 'Pampas']].map(([value, label]) => ({ value, label }))),
      C.num('shadows.items.1.blur', 'Softness', 0, 0.1, 0.001), C.num('shadows.items.0.opacity', 'Window', 0, 1.5), C.color('shadows.light', 'Sunlight'), ctl.grain,
    ],
  },
  {
    id: 'vine-wall',
    name: 'Vine Wall',
    added: '2026-09-30',
    tags: ['new', 'shadow', 'clean'],
    state: {
      gradient: { space: 'oklab', stops: stops([[0, '#f2f5ec'], [0.55, '#dfe7d4'], [1, '#b9c7a8']]) },
      shape: { mode: 'radial', cx: 0.5, cy: 0.42, scale: 1.2 },
      distort: { warp: 0, liquid: 0 },
      effects: { grain: 0.04, grainBlend: 'softLight', glow: 0, vignette: 0.26, vignetteSoft: 0.8 },
      // Trailing vines hang from the top at three depths.
      shadows: { on: true, color: '#1c2a16', strength: 0.55, light: '#f6ffe0', glow: 0.2, items: [
        { type: 'stamp', stamp: 'pothos', x: 0.18, y: 0.3, size: 0.7, rotation: 0, blur: 0.008, opacity: 1, sway: 0.4 },
        { type: 'stamp', stamp: 'pothos', x: 0.55, y: 0.38, size: 0.9, rotation: 4, blur: 0.035, opacity: 0.75, sway: 0.35 },
        { type: 'stamp', stamp: 'pothos', x: 0.88, y: 0.3, size: 1.2, rotation: -5, blur: 0.08, opacity: 0.5, sway: 0.3 },
      ] },
      anim: { evolve: 0, drift: 0, duration: 12 },
    },
    controls: [
      C.stops([0, 1, 2], 'Wall'), C.color('shadows.color', 'Shadow'), C.num('shadows.strength', 'Shadow strength', 0, 1),
      C.num('shadows.items.2.blur', 'Far softness', 0, 0.15, 0.001), C.color('shadows.light', 'Light'), C.num('shadows.glow', 'Tint the light', 0, 1),
      C.num('shadows.items.0.sway', 'Breeze', 0, 1.5, 0.01, { when: onMotion }), ctl.grain,
    ],
  },
  {
    id: 'meadow-dusk',
    name: 'Meadow Dusk',
    added: '2026-09-30',
    tags: ['new', 'shadow', 'warm'],
    state: {
      gradient: { space: 'oklab', stops: stops([[0, '#ffd9b8', 0.5, 0.1], [0.5, '#f6a88e'], [1, '#b8648a', 0.5, 0.95]]) },
      shape: { mode: 'linear', angle: 90, wrap: 'clamp' },
      distort: { warp: 0, liquid: 0 },
      effects: { grain: 0.04, grainBlend: 'softLight', glow: 0, vignette: 0.26, vignetteSoft: 0.8 },
      shadows: { on: true, color: '#3a1030', strength: 0.6, light: '#ffe6c0', glow: 0.3, items: [
        { type: 'stamp', stamp: 'grass', x: 0.7, y: 0.74, size: 1.1, rotation: -4, blur: 0.06, opacity: 0.55, sway: 0.5 },
        { type: 'stamp', stamp: 'grass', x: 0.26, y: 0.84, size: 0.8, rotation: 6, blur: 0.01, opacity: 0.95, sway: 0.7 },
      ] },
      anim: { evolve: 0, drift: 0, duration: 12 },
    },
    controls: [
      C.stop(0, 'Sky'), C.stop(1, 'Glow'), C.stop(2, 'Ground'), C.color('shadows.color', 'Shadow'), C.num('shadows.strength', 'Shadow strength', 0, 1),
      C.num('shadows.items.0.blur', 'Far softness', 0, 0.15, 0.001), C.num('shadows.items.1.sway', 'Breeze', 0, 1.5, 0.01, { when: onMotion }), ctl.grain,
    ],
  },
  {
    id: 'fan-palm-noon',
    name: 'Fan Palm Noon',
    added: '2026-09-30',
    tags: ['new', 'shadow', 'warm'],
    state: {
      gradient: { space: 'oklab', stops: stops([[0, '#f6c7a8'], [0.5, '#e7a07a'], [1, '#b8674a']]) },
      shape: { mode: 'radial', cx: 0.5, cy: 0.42, scale: 1.2 },
      distort: { warp: 0, liquid: 0 },
      effects: { grain: 0.04, grainBlend: 'softLight', glow: 0, vignette: 0.26, vignetteSoft: 0.8 },
      // Noon sun on terracotta: a sharp fan palm close to the wall and a soft one behind it.
      shadows: { on: true, color: '#3e150a', strength: 0.55, light: '#ffe0b8', glow: 0.3, items: [
        { type: 'stamp', stamp: 'fanpalm', x: 0.78, y: 0.34, size: 1.3, rotation: -20, blur: 0.07, opacity: 0.55, sway: 0.3 },
        { type: 'stamp', stamp: 'fanpalm', x: 0.26, y: 0.62, size: 0.9, rotation: 18, blur: 0.008, opacity: 0.95, sway: 0.45 },
      ] },
      anim: { evolve: 0, drift: 0, duration: 12 },
    },
    controls: [
      C.stops([0, 1, 2], 'Wall'), C.color('shadows.color', 'Shadow'), C.num('shadows.strength', 'Shadow strength', 0, 1), C.color('shadows.light', 'Sunlight'),
      C.seg('shadows.items.1.stamp', 'Near leaf', [['fanpalm', 'Fan palm'], ['banana', 'Banana'], ['monstera', 'Monstera']].map(([value, label]) => ({ value, label }))),
      C.num('shadows.items.0.blur', 'Far softness', 0, 0.15, 0.001), C.num('shadows.items.1.sway', 'Breeze', 0, 1.5, 0.01, { when: onMotion }), ctl.grain,
    ],
  },
  {
    id: 'wine-hour',
    name: 'Wine Hour',
    added: '2026-09-30',
    tags: ['new', 'shadow'],
    state: {
      gradient: { space: 'oklab', stops: stops([[0, '#ecdfec'], [0.55, '#cfb9d3'], [1, '#8d7398']]) },
      shape: { mode: 'radial', cx: 0.5, cy: 0.42, scale: 1.2 },
      distort: { warp: 0, liquid: 0 },
      effects: { grain: 0.04, grainBlend: 'softLight', glow: 0, vignette: 0.26, vignetteSoft: 0.8 },
      // Evening light through a window: one glass close to the wall, one farther off.
      shadows: { on: true, color: '#26122e', strength: 0.55, light: '#ffe2c4', glow: 0.4, items: [
        { type: 'window', x: 0.66, y: 0.36, size: 2.2, rotation: -18, blur: 0.09, opacity: 0.45, count: 2, spread: 0.3, skew: 0.5, sway: 0 },
        { type: 'stamp', stamp: 'glass', x: 0.38, y: 0.62, size: 0.62, rotation: 4, blur: 0.006, opacity: 0.95, sway: 0.08 },
        { type: 'stamp', stamp: 'glass', x: 0.66, y: 0.58, size: 0.8, rotation: -10, blur: 0.05, opacity: 0.55, sway: 0.08 },
      ] },
      anim: { evolve: 0, drift: 0, duration: 12 },
    },
    controls: [
      C.stops([0, 1, 2], 'Wall'), C.color('shadows.color', 'Shadow'), C.num('shadows.strength', 'Shadow strength', 0, 1),
      C.color('shadows.light', 'Evening light'), C.num('shadows.glow', 'Warm light', 0, 1), C.num('shadows.items.0.opacity', 'Window', 0, 1.5),
      C.num('shadows.items.2.blur', 'Far glass softness', 0, 0.15, 0.001), ctl.grain,
    ],
  },
  // ---- Grid paper and spec sheets (the user's references: a light dot-grid canvas and a dark
  // technical grid with plus marks and a lit panel). A Grid layer and a Grid marks layer share one
  // cell size, so the marks sit where its lines cross; "Grid size" moves both.
  {
    id: 'dot-grid',
    name: 'Dot Grid',
    added: '2026-10-05',
    tags: ['new', 'clean', 'grid', 'dots'],
    state: {
      gradient: { space: 'oklab', stops: stops([[0, '#f4f4f4'], [0.6, '#f2f2f2'], [1, '#e9e9e9']]) },
      shape: { mode: 'radial', cx: 0.5, cy: 0.5, scale: 1.3 },
      distort: { warp: 0, liquid: 0 },
      effects: { grain: 0.03, grainBlend: 'softLight', glow: 0, vignette: 0.1, vignetteSoft: 0.8 },
      patterns: [
        layer('grid', { color: '#7a7a7a', blend: 'multiply', opacity: 0.1, scale: 80.5, subdiv: 14, minor: 0.6, weight: 0.03 }),
        layer('marks', { markShape: 'dot', markSize: 0.022, color: '#a3a3a3', blend: 'normal', opacity: 0.85, scale: 80.5, weight: 0.05, glow: 0.12 }),
      ],
      anim: { evolve: 0, drift: 0, duration: 12 },
    },
    controls: GRID_CONTROLS({ ground: 'Paper', lines: 'Lines', marks: 'Dots', fine: true }),
  },
  {
    id: 'engineer-paper',
    name: 'Engineer Paper',
    added: '2026-10-05',
    tags: ['new', 'clean', 'grid'],
    state: {
      gradient: { space: 'oklab', stops: stops([[0, '#fbfdfd'], [0.6, '#f7fafa'], [1, '#e9f0f1']]) },
      shape: { mode: 'radial', cx: 0.5, cy: 0.5, scale: 1.3 },
      distort: { warp: 0, liquid: 0 },
      effects: { grain: 0.03, grainBlend: 'softLight', glow: 0, vignette: 0.12, vignetteSoft: 0.8 },
      patterns: [
        layer('grid', { color: '#5d9fbd', blend: 'multiply', opacity: 0.32, scale: 100, subdiv: 5, minor: 0.42, weight: 0.05 }),
        layer('marks', { markShape: 'plus', markSize: 0.05, color: '#3f86a8', blend: 'multiply', opacity: 0.55, scale: 100, weight: 0.08 }),
      ],
      anim: { evolve: 0, drift: 0, duration: 12 },
    },
    controls: GRID_CONTROLS({ ground: 'Paper', lines: 'Ink', marks: 'Marks', fine: true, shapes: true }),
  },
  {
    id: 'dot-journal',
    name: 'Dot Journal',
    added: '2026-10-05',
    tags: ['new', 'clean', 'dots', 'everyday'],
    state: {
      gradient: { space: 'oklab', stops: stops([[0, '#f8f4ec'], [0.6, '#f4efe4'], [1, '#e8e0d0']]) },
      shape: { mode: 'radial', cx: 0.5, cy: 0.45, scale: 1.3 },
      distort: { warp: 0, liquid: 0 },
      effects: { grain: 0.05, grainBlend: 'softLight', glow: 0, vignette: 0.14, vignetteSoft: 0.8 },
      texture: { type: 'paper', amount: 0.35, scale: 1, marks: 'light', tint: 0 },
      patterns: [
        layer('marks', { markShape: 'dot', markSize: 0.045, color: '#8f8576', blend: 'multiply', opacity: 0.7, scale: 48, weight: 0.05 }),
      ],
      anim: { evolve: 0, drift: 0, duration: 12 },
    },
    controls: [
      C.stops([0, 1, 2], 'Paper'), C.color('patterns.0.color', 'Dots'), C.num('patterns.0.opacity', 'Dot strength', 0, 1),
      C.num('patterns.0.markSize', 'Dot size', 0.005, 0.2, 0.001), C.num('patterns.0.scale', 'Spacing', 16, 200, 0.5, { unit: 'px' }),
      C.num('texture.amount', 'Paper texture', 0, 1), ctl.grain,
    ],
  },
  {
    id: 'plus-grid',
    name: 'Plus Grid',
    added: '2026-10-05',
    tags: ['new', 'clean', 'grid'],
    state: {
      gradient: { space: 'oklab', stops: stops([[0, '#f6f6f7'], [0.6, '#f1f1f3'], [1, '#e2e2e6']]) },
      shape: { mode: 'radial', cx: 0.5, cy: 0.5, scale: 1.3 },
      distort: { warp: 0, liquid: 0 },
      effects: { grain: 0.03, grainBlend: 'softLight', glow: 0, vignette: 0.16, vignetteSoft: 0.8 },
      patterns: [
        layer('grid', { color: '#8a8a94', blend: 'multiply', opacity: 0.08, scale: 120, subdiv: 6, minor: 0.7, weight: 0.03 }),
        layer('marks', { markShape: 'plus', markSize: 0.045, color: '#6e6e78', blend: 'multiply', opacity: 0.75, scale: 120, weight: 0.1 }),
      ],
      anim: { evolve: 0, drift: 0, duration: 12 },
    },
    controls: GRID_CONTROLS({ ground: 'Paper', lines: 'Lines', marks: 'Marks', fine: true, shapes: true }),
  },
  {
    id: 'spec-sheet',
    name: 'Spec Sheet',
    added: '2026-10-05',
    tags: ['new', 'grid'],
    state: {
      gradient: { space: 'oklab', stops: stops([[0, '#151515'], [1, '#121212']]) },
      shape: { mode: 'radial', cx: 0.5, cy: 0.5, scale: 1.2 },
      distort: { warp: 0, liquid: 0 },
      effects: { grain: 0.05, grainBlend: 'overlay', glow: 0, vignette: 0.12, vignetteSoft: 0.8 },
      patterns: [
        layer('grid', { color: '#ffffff', blend: 'normal', opacity: 0.07, scale: 326.7, weight: 0.1 }),
        layer('marks', { markShape: 'plus', markSize: 0.033, color: '#c8c8c8', blend: 'normal', opacity: 0.9, scale: 326.7, weight: 0.12 }),
      ],
      // The sheet: dark glass lit from above, with a fine light edge and a dark line around it.
      glass: { style: 'clear', maskShape: 'card', maskW: 0.5, maskH: 0.707, maskRadius: 0.001, maskTint: 0, maskTintColor: '#ffffff', maskRim: 0, maskShadow: 0.35, maskSheen: 0.7, maskRefract: 0, dispersion: 0 },
      shapes: [
        { kind: 'rect', x: 0.5, y: 0.5, w: 0.5038, h: 0.7108, color: '#000000', width: 1.8, opacity: 0.7, glow: 0 },
        { kind: 'rect', x: 0.5, y: 0.5, w: 0.5, h: 0.707, color: '#8c8c8c', width: 1.8, opacity: 1, glow: 0 },
      ],
      anim: { evolve: 0, drift: 0, duration: 12 },
    },
    controls: [
      ...GRID_CONTROLS({ ground: 'Background', lines: 'Lines', marks: 'Marks', shapes: true }),
      C.color('shapes.1.color', 'Sheet edge'), C.num('glass.maskSheen', 'Top light', 0, 1.5), C.num('glass.maskShadow', 'Sheet shadow', 0, 1),
    ],
  },
  {
    id: 'crosshair-grid',
    name: 'Crosshair Grid',
    added: '2026-10-05',
    tags: ['new', 'grid'],
    state: {
      gradient: { space: 'oklab', stops: stops([[0, '#181818'], [0.6, '#131313'], [1, '#0c0c0c']]) },
      shape: { mode: 'radial', cx: 0.5, cy: 0.5, scale: 1.2 },
      distort: { warp: 0, liquid: 0 },
      effects: { grain: 0.05, grainBlend: 'overlay', glow: 0, vignette: 0.25, vignetteSoft: 0.8 },
      patterns: [
        layer('grid', { color: '#ffffff', blend: 'normal', opacity: 0.07, scale: 216, subdiv: 4, minor: 0.35, weight: 0.1, scrollY: -1 }),
        layer('marks', { markShape: 'plus', markSize: 0.045, color: '#cfcfcf', blend: 'normal', opacity: 0.85, scale: 216, weight: 0.12, scrollY: -1 }),
      ],
      anim: { evolve: 0, drift: 0, duration: 16 },
    },
    controls: GRID_CONTROLS({ ground: 'Background', lines: 'Lines', marks: 'Marks', fine: true, shapes: true, scroll: true }),
  },
  {
    id: 'night-blueprint',
    name: 'Night Blueprint',
    added: '2026-10-05',
    tags: ['new', 'grid'],
    state: {
      gradient: { space: 'oklab', stops: stops([[0, '#10233f'], [0.6, '#0b1a31'], [1, '#060f1f']]) },
      shape: { mode: 'radial', cx: 0.5, cy: 0.45, scale: 1.25 },
      distort: { warp: 0, liquid: 0 },
      effects: { grain: 0.05, grainBlend: 'overlay', glow: 0.25, glowThreshold: 0.55, vignette: 0.3, vignetteSoft: 0.8 },
      patterns: [
        layer('grid', { color: '#6fa8ff', blend: 'screen', opacity: 0.16, scale: 180, subdiv: 6, minor: 0.35, weight: 0.08 }),
        layer('marks', { markShape: 'plus', markSize: 0.05, color: '#9cd0ff', blend: 'screen', opacity: 0.9, scale: 180, weight: 0.12, glow: 0.15 }),
      ],
      anim: { evolve: 0, drift: 0, duration: 12 },
    },
    controls: GRID_CONTROLS({ ground: 'Paper', lines: 'Lines', marks: 'Marks', fine: true, shapes: true, scroll: true }),
  },
  {
    id: 'white-spec-sheet',
    name: 'White Spec Sheet',
    added: '2026-10-05',
    tags: ['new', 'clean', 'grid', 'glass'],
    state: {
      gradient: { space: 'oklab', stops: stops([[0, '#efefef'], [0.6, '#ebebeb'], [1, '#dcdcdc']]) },
      shape: { mode: 'radial', cx: 0.5, cy: 0.45, scale: 1.25 },
      distort: { warp: 0, liquid: 0 },
      effects: { grain: 0.03, grainBlend: 'softLight', glow: 0, vignette: 0.12, vignetteSoft: 0.8 },
      patterns: [
        layer('grid', { color: '#7c7c7c', blend: 'multiply', opacity: 0.16, scale: 326.7, weight: 0.08 }),
        layer('marks', { markShape: 'plus', markSize: 0.033, color: '#555555', blend: 'multiply', opacity: 0.85, scale: 326.7, weight: 0.12 }),
      ],
      // A white card resting on the grey page, with a soft shadow and a fine grey edge.
      glass: { style: 'clear', maskShape: 'card', maskW: 0.5, maskH: 0.707, maskRadius: 0.001, maskTint: 0.55, maskTintColor: '#ffffff', maskRim: 0, maskShadow: 0.22, maskSheen: 0, maskRefract: 0, dispersion: 0 },
      shapes: [{ kind: 'rect', x: 0.5, y: 0.5, w: 0.5, h: 0.707, color: '#c9c9c9', width: 1.8, opacity: 1, glow: 0 }],
      anim: { evolve: 0, drift: 0, duration: 12 },
    },
    controls: [
      ...GRID_CONTROLS({ ground: 'Background', lines: 'Lines', marks: 'Marks', shapes: true }),
      C.color('shapes.0.color', 'Sheet edge'), C.num('glass.maskTint', 'Sheet', 0, 1), C.num('glass.maskShadow', 'Sheet shadow', 0, 1),
    ],
  },
  {
    id: 'dark-dot-grid',
    name: 'Dark Dot Grid',
    added: '2026-10-05',
    tags: ['new', 'grid', 'dots'],
    state: {
      gradient: { space: 'oklab', stops: stops([[0, '#1a1a1c'], [0.6, '#151517'], [1, '#0d0d0f']]) },
      shape: { mode: 'radial', cx: 0.5, cy: 0.5, scale: 1.3 },
      distort: { warp: 0, liquid: 0 },
      effects: { grain: 0.04, grainBlend: 'overlay', glow: 0, vignette: 0.2, vignetteSoft: 0.8 },
      patterns: [
        layer('grid', { color: '#ffffff', blend: 'normal', opacity: 0.035, scale: 80.5, subdiv: 14, minor: 0.6, weight: 0.03 }),
        layer('marks', { markShape: 'dot', markSize: 0.024, color: '#8a8a8e', blend: 'normal', opacity: 0.85, scale: 80.5, weight: 0.05, glow: 0.12 }),
      ],
      anim: { evolve: 0, drift: 0, duration: 12 },
    },
    controls: GRID_CONTROLS({ ground: 'Background', lines: 'Lines', marks: 'Dots', fine: true }),
  },
  // ---- Clean: calm backgrounds with drawn lines and marks, and 3D objects that catch the light
  {
    id: 'blue-signal',
    name: 'Blue Signal',
    tags: ['new', 'space'],
    state: {
      gradient: { space: 'oklab', stops: stops([
        [0, '#000000', 0.53, 0.64], [0.07, '#000000', 0.53, 0.98], [0.13, '#000000', 0.3, 0.84], [0.2, '#000000', 0.74, 0.8],
        [0.27, '#000000', 0, 0.98], [0.33, '#000000', 0, 0.08], [0.4, '#15171d', 0.36, -0.02], [0.47, '#040509', 0.82, -0.03],
        [0.53, '#01020a', 1.02, 0.2], [0.6, '#15181f', 0.1, 0.6], [0.67, '#2c313c', 0.24, 0.3], [0.73, '#2a3350', 0.44, 0.19],
        [0.8, '#11308a', 0.64, 0.19], [0.87, '#0e2f99', 0.82, 0.36], [0.93, '#123aa8', 0.91, 0.63], [1, '#061c66', 0.96, 0.92],
      ]) },
      shape: { mode: 'mesh', meshSoftness: 1.6 },
      distort: { warp: 0.05, warpScale: 0.6, warpDetail: 2, liquid: 0 },
      elements: [
        { type: 'halo', x: 0.53, y: 1, size: 0.72, squash: 1, tilt: 0, head: 20, direction: -1, trail: 0.55, lead: 0.1, width: 0.07, spread: 0.06, glow: 1.1, brightness: 0.25, tailLevel: 0.55, drift: 0, outward: 0.4, pulse: 0.08, color: '#6f9bff', glowColor: '#1f5cff', tailColor: '#8a92a6' },
      ],
      shapes: [
        { kind: 'line', x: 0.215, y: 0.395, w: 0.1, width: 1, opacity: 0.55, glow: 0.3, anim: 'pulse', animAmount: 0.35 },
        { kind: 'cross', x: 0.165, y: 0.395, w: 0.014, h: 0.014, width: 1, opacity: 0.7, glow: 0.4, gap: 0 },
        { kind: 'line', x: 0.855, y: 0.5, w: 0.08, width: 1, opacity: 0.5, glow: 0.3, anim: 'pulse', animAmount: 0.35, animCycles: 2 },
        { kind: 'cross', x: 0.9, y: 0.5, w: 0.012, h: 0.012, width: 1, opacity: 0.7, glow: 0.4, gap: 0, anim: 'blink', animAmount: 0.05, seed: 4 },
        { kind: 'corners', x: 0.73, y: 0.27, w: 0.24, h: 0.16, width: 1, opacity: 0.35, glow: 0.2, corner: 0.12 },
        { kind: 'line', x: 0.36, y: 0.815, w: 0.13, width: 1, opacity: 0.3, glow: 0.2 },
        { kind: 'corners', x: 0.6, y: 0.76, w: 0.16, h: 0.1, width: 1, opacity: 0.28, glow: 0.2, corner: 0.15 },
      ],
      effects: { grain: 0.12, glow: 0.2, glowThreshold: 0.55, vignette: 0.2 },
      anim: { meshMotion: 0.12, evolve: 0.6, drift: 0.05 },
    },
    controls: [
      C.elColor(0, 'glowColor', 'Arc'), C.elColor(0, 'tailColor', 'Arc fade'), C.stops([10, 11], 'Haze'), C.stops([12, 13, 14], 'Blue haze'),
      C.el(0, 'size', 'Arc size', 0.1, 1.5, 0.001), C.el(0, 'x', 'Arc X', 0, 1, 0.001), C.el(0, 'glow', 'Arc light', 0, 3), C.el(0, 'width', 'Arc width', 0.005, 0.2, 0.001),
      C.colors([0, 1, 2, 3, 4, 5, 6].map((i) => `shapes.${i}.color`), 'Marks'), ctl.grain,
    ],
  },
  // More in the spirit of Blue Signal: a calm background with its own set of marks and objects
  {
    id: 'radar-sweep',
    name: 'Radar Sweep',
    added: '2026-09-29',
    tags: ['new', 'grid', 'neon'],
    state: {
      gradient: { space: 'oklab', stops: stops([[0, '#0c2e29'], [0.5, '#061715'], [1, '#020807']]) },
      shape: { mode: 'radial', cx: 0.5, cy: 0.5, zoom: 1.4, wrap: 'clamp' },
      distort: { warp: 0, liquid: 0 },
      shapes: [
        { kind: 'circle', x: 0.5, y: 0.5, w: 0.28, h: 0.28, color: '#7dffd6', width: 1, opacity: 0.4, glow: 0.3 },
        { kind: 'circle', x: 0.5, y: 0.5, w: 0.56, h: 0.56, color: '#7dffd6', width: 1, opacity: 0.28, glow: 0.2, dash: 5 },
        { kind: 'circle', x: 0.5, y: 0.5, w: 0.84, h: 0.84, color: '#7dffd6', width: 1, opacity: 0.18, glow: 0.2 },
        { kind: 'line', x: 0.5, y: 0.5, w: 1.1, h: 0.02, color: '#7dffd6', width: 1, opacity: 0.14, glow: 0 },
        { kind: 'line', x: 0.5, y: 0.5, w: 1.1, h: 0.02, rotation: 90, color: '#7dffd6', width: 1, opacity: 0.14, glow: 0 },
        { kind: 'arc', x: 0.5, y: 0.5, w: 0.84, h: 0.84, span: 50, color: '#7dffd6', width: 2, opacity: 0.85, glow: 1, anim: 'spin', animAmount: 1 },
        { kind: 'cross', x: 0.64, y: 0.36, w: 0.022, h: 0.022, color: '#c8fff0', width: 1.4, opacity: 0.9, glow: 0.35, gap: 0, anim: 'blink', animAmount: 0.3, seed: 3 },
        { kind: 'cross', x: 0.37, y: 0.64, w: 0.016, h: 0.016, color: '#c8fff0', width: 1.2, opacity: 0.8, glow: 0.35, gap: 0, anim: 'blink', animAmount: 0.4, seed: 8 },
        { kind: 'corners', x: 0.5, y: 0.5, w: 1.5, h: 0.9, color: '#7dffd6', width: 1, opacity: 0.22, glow: 0.2, corner: 0.05 },
        { kind: 'line', x: 0.14, y: 0.12, w: 0.1, color: '#7dffd6', width: 1, opacity: 0.4, glow: 0.2, anim: 'pulse', animAmount: 0.5 },
      ],
      effects: { grain: 0.1, glow: 0.3, glowThreshold: 0.5, vignette: 0.35 },
      anim: { evolve: 0, drift: 0, duration: 8 },
    },
    controls: [
      C.colors([0, 1, 2, 3, 4, 5, 8, 9].map((i) => `shapes.${i}.color`), 'Lines'), C.colors([6, 7].map((i) => `shapes.${i}.color`), 'Targets'),
      C.stop(0, 'Center'), C.stops([1, 2], 'Background'), C.num('shapes.5.span', 'Sweep width', 5, 180, 1, { unit: '°' }), C.num('shapes.5.glow', 'Sweep glow', 0, 2), ctl.speed, ctl.grain,
    ],
  },
  {
    id: 'plus-field',
    name: 'Plus Field',
    added: '2026-09-29',
    tags: ['new', 'clean', 'glass', '3d'],
    state: {
      gradient: { space: 'oklab', stops: stops([[0, '#ebe7ff', 0.15, 0.2], [0.33, '#cfdaff', 0.85, 0.15], [0.66, '#f4e4f6', 0.2, 0.85], [1, '#dbe9ff', 0.85, 0.85]]) },
      shape: { mode: 'mesh', meshSoftness: 1.4 },
      distort: { warp: 0.08, warpScale: 0.7, warpDetail: 2, liquid: 0 },
      elements: [
        { type: 'shape3d', shape: 'plus', material: 'glass', x: 0.5, y: 0.5, size: 0.2, yaw: 0, tilt: 14, roll: 8, spin: 0, rock: 10, rockSpeed: 1, perspective: 0.45, refraction: 0.9, reflection: 0.5, frost: 0.03, absorb: 0.15, thickness: 0.45, iridescence: 0.3, specular: 1.2, rim: 0.5, shadow: 0.25, color: '#f2f4ff', rimColor: '#ffffff', accent: '#b9c4ff' },
      ],
      shapes: [
        { kind: 'cross', x: 0.16, y: 0.22, w: 0.03, h: 0.03, color: '#6d6fb8', width: 1.6, opacity: 0.55, glow: 0, gap: 0, anim: 'drift', animAmount: 0.4 },
        { kind: 'cross', x: 0.3, y: 0.7, w: 0.022, h: 0.022, color: '#6d6fb8', width: 1.4, opacity: 0.45, glow: 0, gap: 0, anim: 'drift', animAmount: 0.4 },
        { kind: 'cross', x: 0.78, y: 0.2, w: 0.026, h: 0.026, color: '#6d6fb8', width: 1.4, opacity: 0.5, glow: 0, gap: 0, anim: 'drift', animAmount: 0.4 },
        { kind: 'cross', x: 0.86, y: 0.62, w: 0.034, h: 0.034, color: '#6d6fb8', width: 1.6, opacity: 0.55, glow: 0, gap: 0, anim: 'drift', animAmount: 0.4 },
        { kind: 'cross', x: 0.66, y: 0.84, w: 0.018, h: 0.018, color: '#6d6fb8', width: 1.2, opacity: 0.4, glow: 0, gap: 0, anim: 'drift', animAmount: 0.4 },
        { kind: 'cross', x: 0.1, y: 0.52, w: 0.018, h: 0.018, color: '#6d6fb8', width: 1.2, opacity: 0.4, glow: 0, gap: 0, anim: 'drift', animAmount: 0.4 },
        { kind: 'cross', x: 0.42, y: 0.12, w: 0.016, h: 0.016, color: '#6d6fb8', width: 1.2, opacity: 0.35, glow: 0, gap: 0, anim: 'drift', animAmount: 0.4 },
        { kind: 'line', x: 0.2, y: 0.88, w: 0.14, color: '#6d6fb8', width: 1, opacity: 0.35, glow: 0 },
        { kind: 'line', x: 0.82, y: 0.1, w: 0.1, color: '#6d6fb8', width: 1, opacity: 0.35, glow: 0 },
      ],
      tracks: [wave('elements.0.yaw', -28, 28, { label: 'Turn', min: -180, max: 180 })],
      effects: { grain: 0.05, grainBlend: 'softLight', glow: 0.12, glowThreshold: 0.7, vignette: 0 },
      anim: { meshMotion: 0.25, evolve: 1, drift: 0.08 },
    },
    controls: [
      C.seg('elements.0.shape', 'Shape', SOLID_OPTIONS), C.seg('elements.0.material', 'Material', MATERIAL_OPTIONS),
      C.el(0, 'size', 'Size', 0.05, 0.5, 0.001), C.el(0, 'iridescence', 'Rainbow', 0, 1),
      C.colors(range(0, 9).map((i) => `shapes.${i}.color`), 'Marks'), C.stop(0, 'Lilac'), C.stop(1, 'Sky'), C.stop(2, 'Pink'), C.stop(3, 'Blue'),
    ],
  },
  {
    id: 'asterisk-pop',
    name: 'Asterisk Pop',
    added: '2026-09-29',
    tags: ['new', 'clean', '3d'],
    state: {
      gradient: { space: 'oklab', stops: stops([[0, '#fff6ea'], [0.6, '#fbe8d4'], [1, '#f2d7bd']]) },
      shape: { mode: 'radial', cx: 0.5, cy: 0.45, zoom: 1.6, wrap: 'clamp' },
      distort: { warp: 0, liquid: 0 },
      elements: [
        { type: 'shape3d', shape: 'asterisk', material: 'clay', x: 0.55, y: 0.5, size: 0.2, yaw: 0, tilt: 14, roll: 0, spin: 0, rock: 10, rockSpeed: 1, lightAngle: 135, specular: 0.6, rim: 0.3, shadow: 0.5, thickness: 0.5, color: '#ff7a45', rimColor: '#fff1e6', accent: '#ffc2a3' },
      ],
      shapes: [
        { kind: 'squiggle', x: 0.22, y: 0.8, w: 0.3, h: 0.05, waves: 4, color: '#2d2a32', width: 2.4, glow: 0, sketch: 1, opacity: 0.85, anim: 'boil', animAmount: 0.2, seed: 3 },
        { kind: 'arrow', x: 0.27, y: 0.3, w: 0.2, h: 0.08, rotation: 22, color: '#2d2a32', width: 2.2, glow: 0, sketch: 1, opacity: 0.85, anim: 'draw', animAmount: 1, seed: 5 },
        { kind: 'star', x: 0.82, y: 0.24, w: 0.09, h: 0.09, sides: 5, color: '#ffb627', width: 2.2, glow: 0, sketch: 1, opacity: 0.95, anim: 'boil', animAmount: 0.2, seed: 9 },
        { kind: 'star', x: 0.13, y: 0.5, w: 0.05, h: 0.05, sides: 4, color: '#4a7dff', width: 2, glow: 0, sketch: 1, opacity: 0.9, anim: 'boil', animAmount: 0.2, seed: 2 },
        { kind: 'circle', x: 0.84, y: 0.74, w: 0.12, h: 0.12, color: '#4a7dff', width: 2.2, glow: 0, sketch: 1, opacity: 0.85, anim: 'boil', animAmount: 0.2, seed: 7 },
        { kind: 'cross', x: 0.7, y: 0.14, w: 0.03, h: 0.03, rotation: 45, color: '#2d2a32', width: 2, glow: 0, sketch: 1, opacity: 0.8, gap: 0, anim: 'boil', animAmount: 0.2, seed: 11 },
      ],
      tracks: [wave('elements.0.yaw', -28, 28, { label: 'Turn', min: -180, max: 180 })],
      effects: { grain: 0.14, grainBlend: 'softLight', glow: 0, vignette: 0.06 },
      anim: { evolve: 0, drift: 0, duration: 8 },
    },
    controls: [
      C.elColor(0, 'color', 'Asterisk'), C.seg('elements.0.shape', 'Shape', SOLID_OPTIONS), C.el(0, 'size', 'Size', 0.05, 0.5, 0.001),
      C.stops([0, 1, 2], 'Paper'), C.colors([0, 1, 5].map((i) => `shapes.${i}.color`), 'Ink'), C.color('shapes.2.color', 'Yellow pen'), C.colors([3, 4].map((i) => `shapes.${i}.color`), 'Blue pen'),
      C.el(0, 'lightAngle', 'Light angle', 0, 360, 1, { unit: '°' }), ctl.grain,
    ],
  },
  {
    id: 'hash-night',
    name: 'Hash Night',
    added: '2026-09-29',
    tags: ['new', '3d', 'neon'],
    state: {
      gradient: { space: 'oklab', stops: stops([[0, '#0a0614', 0.2, 0.2], [0.33, '#1c0c3a', 0.8, 0.25], [0.66, '#07040f', 0.3, 0.85], [1, '#2c1050', 0.85, 0.85]]) },
      shape: { mode: 'mesh', meshSoftness: 1.5 },
      distort: { warp: 0.05, warpScale: 0.6, warpDetail: 2, liquid: 0 },
      elements: [
        { type: 'shape3d', shape: 'hash', material: 'chrome', x: 0.5, y: 0.5, size: 0.22, yaw: 0, tilt: 16, roll: 0, spin: 0, rock: 8, rockSpeed: 1, perspective: 0.45, reflection: 0.9, specular: 1.4, rim: 0.7, shadow: 0.3, thickness: 0.5, color: '#e9e3ff', rimColor: '#9ff3ff', accent: '#ff5ad1' },
      ],
      shapes: [
        { kind: 'line', x: 0.18, y: 0.3, w: 0.16, color: '#ff4fd8', width: 1.5, opacity: 0.8, glow: 0.9, anim: 'pulse', animAmount: 0.4 },
        { kind: 'line', x: 0.82, y: 0.7, w: 0.16, color: '#4ff3ff', width: 1.5, opacity: 0.8, glow: 0.9, anim: 'pulse', animAmount: 0.4, animCycles: 2 },
        { kind: 'corners', x: 0.5, y: 0.5, w: 0.6, h: 0.6, color: '#ffffff', width: 1, opacity: 0.25, glow: 0.2, corner: 0.1 },
        { kind: 'cross', x: 0.22, y: 0.74, w: 0.02, h: 0.02, color: '#4ff3ff', width: 1.4, opacity: 0.9, glow: 0.7, gap: 0, anim: 'blink', animAmount: 0.2, seed: 2 },
        { kind: 'cross', x: 0.8, y: 0.26, w: 0.02, h: 0.02, color: '#ff4fd8', width: 1.4, opacity: 0.9, glow: 0.7, gap: 0, anim: 'blink', animAmount: 0.2, seed: 5 },
        { kind: 'line', x: 0.5, y: 0.92, w: 0.3, color: '#ffffff', width: 1, opacity: 0.18, glow: 0, dash: 4, anim: 'dash' },
      ],
      tracks: [wave('elements.0.yaw', -28, 28, { label: 'Turn', min: -180, max: 180 })],
      effects: { grain: 0.1, glow: 0.45, glowThreshold: 0.5, vignette: 0.3 },
      anim: { meshMotion: 0.15, evolve: 0.6, drift: 0.05 },
    },
    controls: [
      C.seg('elements.0.shape', 'Shape', SOLID_OPTIONS), C.seg('elements.0.material', 'Material', MATERIAL_OPTIONS), C.el(0, 'size', 'Size', 0.05, 0.5, 0.001),
      C.elColor(0, 'accent', 'Reflection'), C.elColor(0, 'rimColor', 'Edge light'),
      C.colors(['shapes.0.color', 'shapes.4.color'], 'Pink neon'), C.colors(['shapes.1.color', 'shapes.3.color'], 'Cyan neon'), C.stops([1, 3], 'Glow'), C.stops([0, 2], 'Background'),
    ],
  },
  {
    id: 'star-drift',
    name: 'Star Drift',
    added: '2026-09-29',
    tags: ['new', '3d'],
    state: {
      gradient: { space: 'oklab', stops: stops([[0, '#22306a'], [0.5, '#0e1638'], [1, '#05081a']]) },
      shape: { mode: 'radial', cx: 0.5, cy: 0.45, zoom: 1.5, wrap: 'clamp' },
      distort: { warp: 0.06, warpScale: 0.7, warpDetail: 2, liquid: 0 },
      elements: [
        { type: 'shape3d', shape: 'star', material: 'clay', x: 0.5, y: 0.5, size: 0.21, yaw: 0, tilt: 12, roll: 0, spin: 0, rock: 10, rockSpeed: 1, perspective: 0.4, thickness: 0.5, specular: 0.9, rim: 0.7, shadow: 0, lightAngle: 130, color: '#ffc94d', rimColor: '#fff6d8', accent: '#fff0b0', floatY: 0.015 },
      ],
      shapes: [
        { kind: 'star', x: 0.16, y: 0.22, w: 0.04, h: 0.04, sides: 4, color: '#ffe9b0', width: 1.2, opacity: 0.85, glow: 0.8, anim: 'blink', animAmount: 0.25, seed: 1 },
        { kind: 'star', x: 0.84, y: 0.3, w: 0.05, h: 0.05, sides: 4, color: '#ffe9b0', width: 1.2, opacity: 0.85, glow: 0.8, anim: 'blink', animAmount: 0.25, seed: 4 },
        { kind: 'star', x: 0.26, y: 0.78, w: 0.03, h: 0.03, sides: 4, color: '#ffe9b0', width: 1, opacity: 0.8, glow: 0.8, anim: 'blink', animAmount: 0.25, seed: 7 },
        { kind: 'star', x: 0.74, y: 0.82, w: 0.035, h: 0.035, sides: 4, color: '#ffe9b0', width: 1, opacity: 0.8, glow: 0.8, anim: 'blink', animAmount: 0.25, seed: 9 },
        { kind: 'star', x: 0.62, y: 0.12, w: 0.025, h: 0.025, sides: 4, color: '#ffe9b0', width: 1, opacity: 0.7, glow: 0.8, anim: 'blink', animAmount: 0.25, seed: 12 },
        { kind: 'star', x: 0.08, y: 0.56, w: 0.025, h: 0.025, sides: 4, color: '#ffe9b0', width: 1, opacity: 0.7, glow: 0.8, anim: 'blink', animAmount: 0.25, seed: 15 },
        { kind: 'arc', x: 0.5, y: 0.5, w: 0.62, h: 0.62, span: 120, color: '#c9d4ff', width: 1, opacity: 0.35, glow: 0.4, anim: 'spin', animAmount: 1 },
      ],
      tracks: [wave('elements.0.yaw', -28, 28, { label: 'Turn', min: -180, max: 180 })],
      effects: { grain: 0.06, glow: 0.35, glowThreshold: 0.5, vignette: 0.25 },
      anim: { evolve: 1, drift: 0.1 },
    },
    controls: [
      C.seg('elements.0.shape', 'Shape', SOLID_OPTIONS), C.seg('elements.0.material', 'Material', MATERIAL_OPTIONS), C.el(0, 'size', 'Size', 0.05, 0.5, 0.001),
      C.elColor(0, 'color', 'Star'), C.elColor(0, 'rimColor', 'Edge light'),
      C.colors(range(0, 6).map((i) => `shapes.${i}.color`), 'Stars'), C.color('shapes.6.color', 'Orbit'), C.stop(0, 'Glow'), C.stops([1, 2], 'Night'),
    ],
  },
  {
    id: 'swiss-grid',
    name: 'Swiss Grid',
    added: '2026-09-29',
    tags: ['new', 'clean', 'grid', 'everyday', '3d'],
    state: {
      gradient: { space: 'oklab', stops: stops([[0, '#f5f4ef'], [1, '#eceae4']]) },
      shape: { mode: 'linear', angle: 90, wrap: 'clamp' },
      distort: { warp: 0, liquid: 0 },
      patterns: [layer('grid', { scale: 60, weight: 0.04, opacity: 0.4, blend: 'multiply', color: '#c4c1b6' })],
      elements: [
        { type: 'shape3d', shape: 'sphere', material: 'clay', x: 0.72, y: 0.62, size: 0.075, spin: 0, floatY: 0.012, floatSpeed: 1, lightAngle: 135, specular: 0.5, rim: 0.2, shadow: 0.5, color: '#e8412c', rimColor: '#ffe6df', accent: '#ff9b86' },
      ],
      shapes: [
        { kind: 'rect', x: 0.3, y: 0.44, w: 0.34, h: 0.52, color: '#141414', width: 1.5, opacity: 0.9, glow: 0 },
        { kind: 'line', x: 0.66, y: 0.24, w: 0.4, color: '#141414', width: 1.5, opacity: 0.9, glow: 0, anim: 'draw', animAmount: 0.6 },
        { kind: 'line', x: 0.6, y: 0.29, w: 0.28, color: '#141414', width: 1.5, opacity: 0.45, glow: 0, anim: 'draw', animAmount: 0.4 },
        { kind: 'circle', x: 0.72, y: 0.62, w: 0.3, h: 0.3, color: '#e8412c', width: 2.5, opacity: 0.95, glow: 0 },
        { kind: 'cross', x: 0.9, y: 0.12, w: 0.03, h: 0.03, color: '#141414', width: 1.4, opacity: 0.8, glow: 0, gap: 0 },
        { kind: 'cross', x: 0.1, y: 0.9, w: 0.03, h: 0.03, color: '#141414', width: 1.4, opacity: 0.8, glow: 0, gap: 0 },
        { kind: 'line', x: 0.3, y: 0.78, w: 0.34, color: '#e8412c', width: 3, opacity: 0.95, glow: 0 },
      ],
      effects: { grain: 0.06, grainBlend: 'softLight', glow: 0, vignette: 0 },
      anim: { evolve: 0, drift: 0, duration: 10 },
    },
    controls: [
      C.colors([0, 1, 2, 4, 5].map((i) => `shapes.${i}.color`), 'Ink'), C.colors(['shapes.3.color', 'shapes.6.color', 'elements.0.color'], 'Accent'),
      C.stops([0, 1], 'Paper'), C.color('patterns.0.color', 'Grid'), C.num('patterns.0.scale', 'Grid size', 10, 200, 1, { unit: 'px' }), C.num('patterns.0.opacity', 'Grid strength', 0, 1),
      C.seg('elements.0.shape', 'Object', SOLID_OPTIONS), ctl.grain,
    ],
  },
  {
    id: 'orbit-lines',
    name: 'Orbit Lines',
    added: '2026-09-29',
    tags: ['new', 'space'],
    state: {
      gradient: { space: 'oklab', stops: stops([[0, '#05070f', 0.2, 0.2], [0.33, '#0b1330', 0.8, 0.2], [0.66, '#150d1c', 0.2, 0.85], [1, '#3a1d0c', 0.85, 0.9]]) },
      shape: { mode: 'mesh', meshSoftness: 1.6 },
      distort: { warp: 0.04, warpScale: 0.6, warpDetail: 2, liquid: 0 },
      elements: [
        { type: 'sun', style: 'sun', x: 0.5, y: 0.5, size: 0.035, glowSize: 0.3, glow: 0.9, softness: 0.01, rim: 0, color: '#fff1d0', glowColor: '#ff8a2a', rimColor: '#ffd9a8', pulse: 0.05 },
      ],
      shapes: [
        { kind: 'circle', x: 0.5, y: 0.5, w: 0.5, h: 0.16, rotation: -14, color: '#ffd9a8', width: 1, opacity: 0.45, glow: 0.2 },
        { kind: 'circle', x: 0.5, y: 0.5, w: 0.92, h: 0.28, rotation: -14, color: '#ffd9a8', width: 1, opacity: 0.32, glow: 0.2 },
        { kind: 'circle', x: 0.5, y: 0.5, w: 1.36, h: 0.42, rotation: -14, color: '#ffd9a8', width: 1, opacity: 0.18, glow: 0.2 },
        { kind: 'circle', x: 0.745, y: 0.44, w: 0.014, h: 0.014, color: '#ffe8c8', width: 7, opacity: 0.95, glow: 0.8, anim: 'drift', animAmount: 0.3 },
        { kind: 'circle', x: 0.14, y: 0.69, w: 0.02, h: 0.02, color: '#9fc0ff', width: 9, opacity: 0.9, glow: 0.8, anim: 'drift', animAmount: 0.3 },
        { kind: 'circle', x: 0.36, y: 0.552, w: 0.011, h: 0.011, color: '#ffe8c8', width: 6, opacity: 0.9, glow: 0.8, anim: 'drift', animAmount: 0.3 },
        { kind: 'cross', x: 0.14, y: 0.18, w: 0.016, h: 0.016, color: '#ffd9a8', width: 1.2, opacity: 0.8, glow: 0.5, gap: 0, anim: 'blink', animAmount: 0.3, seed: 6 },
        { kind: 'cross', x: 0.88, y: 0.84, w: 0.016, h: 0.016, color: '#ffd9a8', width: 1.2, opacity: 0.8, glow: 0.5, gap: 0, anim: 'blink', animAmount: 0.3, seed: 10 },
      ],
      effects: { grain: 0.12, glow: 0.3, glowThreshold: 0.5, vignette: 0.25 },
      anim: { meshMotion: 0.12, evolve: 0.6, drift: 0.05 },
    },
    controls: [
      C.elColor(0, 'glowColor', 'Sun'), C.el(0, 'glowSize', 'Sun glow', 0.02, 0.6, 0.005),
      C.colors([0, 1, 2, 6, 7].map((i) => `shapes.${i}.color`), 'Orbits'), C.colors([3, 5].map((i) => `shapes.${i}.color`), 'Moons'), C.color('shapes.4.color', 'Blue moon'),
      C.stops([0, 1], 'Night'), C.stop(3, 'Warm corner'), ctl.grain,
    ],
  },
  {
    id: 'hud-frame',
    name: 'HUD Frame',
    added: '2026-09-29',
    tags: ['new', 'grid', '3d', 'neon'],
    state: {
      gradient: { space: 'oklab', stops: stops([[0, '#0f3038'], [0.55, '#071a20'], [1, '#030a0d']]) },
      shape: { mode: 'radial', cx: 0.5, cy: 0.5, zoom: 1.5, wrap: 'clamp' },
      distort: { warp: 0, liquid: 0 },
      patterns: [layer('scanlines', { scale: 6, weight: 0.3, opacity: 0.08, blend: 'overlay', color: '#000000' })],
      elements: [
        { type: 'shape3d', shape: 'cube', material: 'glass', x: 0.5, y: 0.5, size: 0.13, yaw: 35, tilt: 25, roll: 0, spin: 1, perspective: 0.45, refraction: 0.9, reflection: 0.6, frost: 0.02, absorb: 0.2, thickness: 0.35, specular: 1.3, rim: 0.8, shadow: 0, color: '#c8f7ff', rimColor: '#b0fbff', accent: '#6fe8ff' },
      ],
      shapes: [
        { kind: 'corners', x: 0.5, y: 0.5, w: 0.46, h: 0.46, color: '#7fe9ff', width: 1.3, opacity: 0.7, glow: 0.5, corner: 0.14 },
        { kind: 'corners', x: 0.5, y: 0.5, w: 1.62, h: 0.86, color: '#7fe9ff', width: 1, opacity: 0.3, glow: 0.2, corner: 0.05 },
        { kind: 'arc', x: 0.5, y: 0.5, w: 0.34, h: 0.34, span: 90, color: '#7fe9ff', width: 1.5, opacity: 0.6, glow: 0.6, anim: 'spin', animAmount: 1 },
        { kind: 'arc', x: 0.5, y: 0.5, w: 0.62, h: 0.62, span: 40, color: '#7fe9ff', width: 1, opacity: 0.35, glow: 0.4, anim: 'spin', animAmount: -1 },
        { kind: 'line', x: 0.16, y: 0.16, w: 0.12, color: '#7fe9ff', width: 1, opacity: 0.5, glow: 0.3, dash: 3, anim: 'dash' },
        { kind: 'line', x: 0.84, y: 0.84, w: 0.12, color: '#7fe9ff', width: 1, opacity: 0.5, glow: 0.3, dash: 3, anim: 'dash' },
        { kind: 'rect', x: 0.86, y: 0.16, w: 0.08, h: 0.035, color: '#7fe9ff', width: 1, opacity: 0.45, glow: 0.3, anim: 'pulse', animAmount: 0.5 },
        { kind: 'cross', x: 0.14, y: 0.84, w: 0.02, h: 0.02, color: '#c8fbff', width: 1.2, opacity: 0.9, glow: 0.3, gap: 0, anim: 'blink', animAmount: 0.3, seed: 4 },
      ],
      effects: { grain: 0.08, glow: 0.35, glowThreshold: 0.5, vignette: 0.35 },
      anim: { evolve: 0.5, drift: 0, duration: 10 },
    },
    controls: [
      C.colors(range(0, 7).map((i) => `shapes.${i}.color`), 'Lines'), C.color('shapes.7.color', 'Target'),
      C.seg('elements.0.shape', 'Object', SOLID_OPTIONS), C.seg('elements.0.material', 'Material', MATERIAL_OPTIONS), C.el(0, 'size', 'Object size', 0.03, 0.4, 0.001),
      C.stop(0, 'Center'), C.stops([1, 2], 'Background'), C.num('patterns.0.opacity', 'Scanlines', 0, 0.5), ctl.grain,
    ],
  },
  {
    id: 'sketchbook',
    name: 'Sketchbook',
    tags: ['new', 'clean'],
    state: {
      gradient: { space: 'oklab', stops: stops([[0, '#fbf8f1'], [0.6, '#f3eee3'], [1, '#e7e0d1']]) },
      shape: { mode: 'radial', cx: 0.45, cy: 0.35, zoom: 1.8, wrap: 'clamp' },
      distort: { warp: 0, liquid: 0 },
      shapes: [
        { kind: 'circle', x: 0.3, y: 0.36, w: 0.3, h: 0.27, color: '#26262e', width: 2.4, glow: 0, sketch: 1, opacity: 0.9, anim: 'boil', animAmount: 0.2, seed: 2 },
        { kind: 'arrow', x: 0.6, y: 0.34, w: 0.24, h: 0.08, rotation: -18, color: '#26262e', width: 2.2, glow: 0, sketch: 1, opacity: 0.9, anim: 'draw', animAmount: 1, seed: 5 },
        { kind: 'star', x: 0.82, y: 0.26, w: 0.11, h: 0.11, sides: 5, color: '#e0a526', width: 2.2, glow: 0, sketch: 1, opacity: 0.95, anim: 'boil', animAmount: 0.2, seed: 9 },
        { kind: 'squiggle', x: 0.66, y: 0.72, w: 0.44, h: 0.06, waves: 4, color: '#e2553d', width: 2.6, glow: 0, sketch: 1, opacity: 0.9, anim: 'draw', animAmount: 1, seed: 3 },
        { kind: 'rect', x: 0.24, y: 0.74, w: 0.3, h: 0.16, rotation: -4, radius: 0.01, color: '#26262e', width: 2, glow: 0, sketch: 1, opacity: 0.85, anim: 'boil', animAmount: 0.2, seed: 7 },
        { kind: 'cross', x: 0.47, y: 0.56, w: 0.035, h: 0.035, rotation: 45, color: '#2f6fdf', width: 2.4, glow: 0, sketch: 1, opacity: 0.9, gap: 0, anim: 'boil', animAmount: 0.2, seed: 11 },
        { kind: 'line', x: 0.3, y: 0.55, w: 0.18, h: 0.02, color: '#26262e', width: 1.8, glow: 0, sketch: 1, opacity: 0.7, anim: 'boil', animAmount: 0.2, seed: 13 },
      ],
      effects: { grain: 0.16, grainBlend: 'softLight', glow: 0, vignette: 0.08 },
      anim: { evolve: 0, drift: 0, duration: 8 },
    },
    controls: [
      C.stops([0, 1], 'Paper'), C.colors([0, 1, 4, 6].map((i) => `shapes.${i}.color`), 'Ink'), C.color('shapes.3.color', 'Red pen'), C.color('shapes.2.color', 'Yellow pen'), C.color('shapes.5.color', 'Blue pen'),
      C.num('shapes.0.sketch', 'Hand-drawn', 0, 2), C.num('shapes.0.width', 'Line width', 0.5, 8, 0.1, { unit: 'px' }), ctl.grain,
    ],
  },
  {
    id: 'glass-donut',
    name: 'Glass Donut',
    tags: ['new', 'clean', 'glass', '3d'],
    state: {
      gradient: { space: 'oklab', stops: stops([[0, '#f6dff5', 0.12, 0.18], [0.33, '#cfe0ff', 0.85, 0.2], [0.66, '#ffe2c9', 0.2, 0.85], [1, '#d6f3ea', 0.86, 0.82]]) },
      shape: { mode: 'mesh', meshSoftness: 1.4 },
      distort: { warp: 0.12, warpScale: 0.7, warpDetail: 2, liquid: 0 },
      elements: [
        { type: 'shape3d', shape: 'torus', material: 'glass', x: 0.5, y: 0.5, size: 0.24, yaw: -40, tilt: 30, roll: 0, spin: 1, perspective: 0.5, refraction: 0.95, reflection: 0.55, frost: 0.03, absorb: 0.18, thickness: 0.4, iridescence: 0.25, specular: 1.2, rim: 0.5, shadow: 0.25, color: '#eef2ff', rimColor: '#ffffff', accent: '#b9c8ff' },
      ],
      effects: { grain: 0.05, grainBlend: 'softLight', glow: 0.15, glowThreshold: 0.7, vignette: 0 },
      anim: { meshMotion: 0.3, evolve: 1, drift: 0.1 },
    },
    controls: [
      C.seg('elements.0.shape', 'Shape', SOLID_OPTIONS), C.seg('elements.0.material', 'Material', MATERIAL_OPTIONS),
      C.el(0, 'size', 'Size', 0.05, 0.5, 0.001), C.el(0, 'thickness', 'Thickness', 0.1, 0.9), C.el(0, 'refraction', 'Refraction', 0, 2), C.el(0, 'iridescence', 'Rainbow', 0, 1),
      C.stop(0, 'Pink'), C.stop(1, 'Sky'), C.stop(2, 'Peach'), C.stop(3, 'Mint'),
    ],
  },
  {
    id: 'chrome-pill',
    name: 'Chrome Pill',
    tags: ['new', 'clean', '3d'],
    state: {
      gradient: { space: 'oklab', stops: stops([[0, '#f4f6f9'], [0.45, '#d5dbe3'], [0.7, '#9aa4b2'], [1, '#4d5563']]) },
      shape: { mode: 'linear', angle: 90, wrap: 'clamp' },
      distort: { warp: 0.04, warpScale: 0.6, warpDetail: 2, liquid: 0 },
      elements: [
        { type: 'shape3d', shape: 'pill', material: 'chrome', x: 0.5, y: 0.5, size: 0.26, yaw: 30, tilt: 0, roll: 55, spin: 1, tumble: 0, perspective: 0.45, reflection: 0.9, specular: 1.4, rim: 0.4, shadow: 0.35, thickness: 0.42, color: '#e9eef5', rimColor: '#ffffff', accent: '#a9c4ff' },
      ],
      effects: { grain: 0.04, glow: 0.12, glowThreshold: 0.75, vignette: 0.12 },
      anim: { evolve: 0.5, drift: 0.05 },
    },
    controls: [
      C.seg('elements.0.shape', 'Shape', SOLID_OPTIONS), C.seg('elements.0.material', 'Material', MATERIAL_OPTIONS),
      C.el(0, 'size', 'Size', 0.05, 0.5, 0.001), C.el(0, 'tilt', 'Tilt', -90, 90, 1, { unit: '°' }), C.el(0, 'roll', 'Roll', -90, 90, 1, { unit: '°' }), C.el(0, 'tumble', 'Tumble', 0, 2, 1, { integer: true, when: onMotion }),
      C.stop(0, 'Sky'), C.stop(2, 'Floor'), C.stop(3, 'Ground'), C.elColor(0, 'color', 'Tint'),
    ],
  },
  {
    id: 'clay-pair',
    name: 'Clay Pair',
    tags: ['new', 'clean', '3d'],
    state: {
      gradient: { space: 'oklab', stops: stops([[0, '#f4ebdf', 0.2, 0.2], [0.5, '#ecdfcf', 0.8, 0.3], [1, '#e2d2bf', 0.5, 0.9]]) },
      shape: { mode: 'mesh', meshSoftness: 1.3 },
      distort: { warp: 0, liquid: 0 },
      elements: [
        { type: 'shape3d', shape: 'sphere', material: 'clay', x: 0.42, y: 0.56, size: 0.15, spin: 0, floatY: 0.02, floatSpeed: 1, lightAngle: 135, specular: 0.6, rim: 0.3, shadow: 0.55, color: '#f0a489', rimColor: '#fff3ea', accent: '#ffd3c2' },
        { type: 'shape3d', shape: 'cube', material: 'clay', x: 0.6, y: 0.5, size: 0.12, yaw: 35, tilt: 24, roll: 8, spin: 1, lightAngle: 135, specular: 0.6, rim: 0.3, shadow: 0.55, color: '#8fb6d9', rimColor: '#f1f7ff', accent: '#c6dcf0' },
      ],
      effects: { grain: 0.06, grainBlend: 'softLight', glow: 0, vignette: 0.06 },
      anim: { meshMotion: 0.2, evolve: 0.5, drift: 0.05 },
    },
    controls: [
      C.elColor(0, 'color', 'Ball'), C.elColor(1, 'color', 'Cube'), C.stops([0, 1, 2], 'Background'),
      C.seg('elements.1.shape', 'Second shape', SOLID_OPTIONS), C.el(0, 'size', 'Ball size', 0.03, 0.4, 0.001), C.el(1, 'size', 'Cube size', 0.03, 0.4, 0.001),
      C.el(0, 'shadow', 'Shadows', 0, 1), C.el(0, 'lightAngle', 'Light angle', 0, 360, 1, { unit: '°' }),
    ],
  },
  {
    id: 'soap-orb',
    name: 'Soap Orb',
    tags: ['new', 'bubbles', '3d'],
    state: {
      gradient: { space: 'oklab', stops: stops([[0, '#2b1f52'], [0.35, '#120d26'], [0.7, '#07060f'], [1, '#030307']]) },
      shape: { mode: 'radial', cx: 0.5, cy: 0.5, zoom: 1.4, wrap: 'clamp' },
      distort: { warp: 0.1, warpScale: 0.7, warpDetail: 2, liquid: 0.04 },
      elements: [
        { type: 'shape3d', shape: 'sphere', material: 'iridescent', x: 0.5, y: 0.5, size: 0.27, spin: 1, perspective: 0.4, refraction: 0.5, reflection: 0.8, iridescence: 1, thickness: 0.42, specular: 1.3, rim: 0.8, shadow: 0, lightAngle: 130, color: '#ffffff', rimColor: '#e6dcff', accent: '#8ff0ff', floatY: 0.015 },
      ],
      effects: { grain: 0.06, glow: 0.35, glowThreshold: 0.5, vignette: 0.25 },
      anim: { evolve: 1, drift: 0.1 },
    },
    controls: [
      C.el(0, 'size', 'Size', 0.05, 0.5, 0.001), C.el(0, 'iridescence', 'Rainbow', 0, 1), C.el(0, 'reflection', 'Reflection', 0, 1.5), C.el(0, 'rim', 'Edge light', 0, 2),
      C.elColor(0, 'accent', 'Film'), C.elColor(0, 'rimColor', 'Edge'), C.stop(0, 'Glow'), C.stops([2, 3], 'Background'),
    ],
  },
  {
    id: 'gem-light',
    name: 'Gem Light',
    tags: ['new', 'glass', '3d'],
    state: {
      gradient: { space: 'oklab', stops: stops([[0, '#5d8bff'], [0.22, '#2542b8'], [0.55, '#0b1238'], [1, '#03040b']]) },
      shape: { mode: 'radial', cx: 0.5, cy: 0.42, zoom: 1.5, wrap: 'clamp' },
      distort: { warp: 0.06, warpScale: 0.6, warpDetail: 2, liquid: 0 },
      elements: [
        { type: 'shape3d', shape: 'gem', material: 'glass', x: 0.5, y: 0.5, size: 0.23, yaw: 10, tilt: 12, roll: 0, spin: 1, perspective: 0.5, refraction: 1.3, reflection: 0.7, frost: 0.02, absorb: 0.3, specular: 1.6, rim: 0.7, shadow: 0, iridescence: 0.15, color: '#d8e4ff', rimColor: '#ffffff', accent: '#9fc0ff' },
      ],
      effects: { grain: 0.06, glow: 0.4, glowThreshold: 0.55, chroma: 0.1, vignette: 0.3 },
      anim: { evolve: 0.6, drift: 0.05 },
    },
    controls: [
      C.seg('elements.0.shape', 'Shape', SOLID_OPTIONS), C.el(0, 'size', 'Size', 0.05, 0.5, 0.001), C.el(0, 'refraction', 'Refraction', 0, 2), C.el(0, 'absorb', 'Color depth', 0, 1),
      C.elColor(0, 'color', 'Glass'), C.stop(0, 'Light'), C.stop(1, 'Glow'), C.stops([2, 3], 'Background'), ctl.glow,
    ],
  },
  {
    id: 'editorial-circle',
    name: 'Editorial',
    tags: ['new', 'clean'],
    state: {
      gradient: { space: 'oklab', stops: stops([[0, '#efe9df'], [0.55, '#e4dccf'], [1, '#cfc4b3']]) },
      shape: { mode: 'linear', angle: 90, wrap: 'clamp' },
      distort: { warp: 0.05, warpScale: 0.6, warpDetail: 2, liquid: 0 },
      shapes: [
        { kind: 'circle', x: 0.5, y: 0.5, w: 0.56, h: 0.56, color: '#3a342c', width: 1.5, glow: 0, opacity: 0.75 },
        { kind: 'line', x: 0.5, y: 0.5, w: 1.1, h: 0.02, color: '#3a342c', width: 1, glow: 0, opacity: 0.45 },
        { kind: 'cross', x: 0.5, y: 0.5, w: 0.03, h: 0.03, color: '#3a342c', width: 1.2, glow: 0, opacity: 0.7, gap: 0 },
        { kind: 'arc', x: 0.5, y: 0.5, w: 0.72, h: 0.72, span: 80, rotation: -130, color: '#b8573a', width: 2, glow: 0, opacity: 0.85, anim: 'spin', animAmount: 0.5 },
        { kind: 'cross', x: 0.14, y: 0.16, w: 0.024, h: 0.024, color: '#3a342c', width: 1.2, glow: 0, opacity: 0.65, gap: 0 },
        { kind: 'cross', x: 0.86, y: 0.84, w: 0.024, h: 0.024, color: '#3a342c', width: 1.2, glow: 0, opacity: 0.65, gap: 0 },
      ],
      effects: { grain: 0.12, grainBlend: 'softLight', glow: 0, vignette: 0.1 },
      anim: { evolve: 0.5, drift: 0.05 },
    },
    controls: [
      C.stops([0, 1], 'Paper'), C.stop(2, 'Shade'), C.colors([0, 1, 2, 4, 5].map((i) => `shapes.${i}.color`), 'Lines'), C.color('shapes.3.color', 'Accent'),
      C.num('shapes.0.w', 'Circle size', 0.05, 1.2, 0.001), C.num('shapes.3.span', 'Accent length', 10, 360, 1, { unit: '°' }), ctl.grain,
    ],
  },
  {
    id: 'neon-outline',
    name: 'Neon Outline',
    tags: ['new', 'neon'],
    state: {
      gradient: { space: 'oklab', stops: stops([[0, '#1a0f2e'], [0.5, '#0a0714'], [1, '#040308']]) },
      shape: { mode: 'radial', cx: 0.5, cy: 0.5, zoom: 1.6, wrap: 'clamp' },
      distort: { warp: 0, liquid: 0 },
      shapes: [
        { kind: 'rect', x: 0.44, y: 0.47, w: 0.34, h: 0.34, radius: 0.04, rotation: 12, color: '#ff3db8', width: 3, glow: 1, opacity: 1, anim: 'drift', animAmount: 0.6 },
        { kind: 'circle', x: 0.58, y: 0.54, w: 0.3, h: 0.3, color: '#3de0ff', width: 3, glow: 1, opacity: 1, anim: 'drift', animAmount: 0.6 },
        { kind: 'cross', x: 0.76, y: 0.3, w: 0.03, h: 0.03, rotation: 45, color: '#ffe45c', width: 2.4, glow: 0.8, opacity: 0.9, gap: 0, anim: 'pulse', animAmount: 0.6, animCycles: 2 },
      ],
      effects: { grain: 0.06, glow: 0.6, glowThreshold: 0.3, glowRadius: 0.6, vignette: 0.3 },
      anim: { evolve: 0, drift: 0 },
    },
    controls: [
      C.color('shapes.0.color', 'Square'), C.color('shapes.1.color', 'Circle'), C.color('shapes.2.color', 'Spark'), C.stops([0, 1, 2], 'Background'),
      C.num('shapes.0.width', 'Line width', 0.5, 12, 0.1, { unit: 'px' }), C.num('shapes.0.glow', 'Neon glow', 0, 2), ctl.glow,
    ],
  },
  {
    id: 'soft-horizon',
    name: 'Soft Horizon',
    tags: ['new', 'clean', 'gradient'],
    state: {
      gradient: { space: 'oklab', stops: stops([[0, '#f6d7c3'], [0.45, '#f2b9a6'], [0.62, '#e7a9a8'], [0.63, '#aebbd8'], [1, '#8c9dc6']]) },
      shape: { mode: 'linear', angle: 90, wrap: 'clamp' },
      distort: { warp: 0.04, warpScale: 0.6, warpDetail: 2, liquid: 0 },
      shapes: [
        { kind: 'circle', x: 0.5, y: 0.47, w: 0.24, h: 0.24, color: '#ffffff', width: 1.4, glow: 0.3, opacity: 0.85, anim: 'pulse', animAmount: 0.3 },
        { kind: 'line', x: 0.5, y: 0.625, w: 2.4, h: 0.02, color: '#ffffff', width: 1.2, glow: 0.2, opacity: 0.7 },
      ],
      effects: { grain: 0.08, grainBlend: 'softLight', glow: 0.1, glowThreshold: 0.7, vignette: 0.05 },
      anim: { evolve: 0.6, drift: 0.05 },
    },
    controls: [
      C.stop(0, 'Sky'), C.stop(1, 'Sunset'), C.stops([3, 4], 'Water'), C.colors(['shapes.0.color', 'shapes.1.color'], 'Lines'),
      C.num('shapes.0.w', 'Sun size', 0.02, 0.8, 0.001), C.num('shapes.0.y', 'Sun height', 0, 1, 0.001), C.num('shapes.1.y', 'Horizon', 0, 1, 0.001), ctl.grain,
    ],
  },
  {
    id: 'studio-gray',
    name: 'Studio Gray',
    tags: ['new', 'clean', 'everyday'],
    state: {
      gradient: { space: 'oklab', stops: stops([[0, '#e4e5e7'], [0.35, '#c9cbcf'], [0.7, '#9a9da3'], [1, '#62656c']]) },
      shape: { mode: 'radial', cx: 0.5, cy: 0.3, zoom: 2.2, wrap: 'clamp' },
      distort: { warp: 0, liquid: 0 },
      effects: { grain: 0.07, grainBlend: 'softLight', glow: 0, vignette: 0.15 },
      anim: { evolve: 0, drift: 0 },
    },
    controls: [C.stop(0, 'Light'), C.stop(1, 'Backdrop'), C.stop(3, 'Floor'), C.num('shape.zoom', 'Light size', 0.4, 5), ctl.cx, ctl.cy, ctl.vignette, ctl.grain],
  },
  {
    id: 'blueprint-lines',
    name: 'Blueprint',
    tags: ['new', 'grid'],
    state: {
      gradient: { space: 'oklab', stops: stops([[0, '#1a5ab8'], [0.55, '#0e3f8f'], [1, '#0a2c68']]) },
      shape: { mode: 'radial', cx: 0.4, cy: 0.35, zoom: 2, wrap: 'clamp' },
      distort: { warp: 0, liquid: 0 },
      patterns: [{ type: 'grid', color: '#ffffff', blend: 'screen', opacity: 0.1, scale: 44, weight: 0.05, subdiv: 4, minor: 0.35 }],
      shapes: [
        { kind: 'circle', x: 0.62, y: 0.46, w: 0.42, h: 0.42, color: '#ffffff', width: 1.4, glow: 0.1, opacity: 0.85 },
        { kind: 'circle', x: 0.62, y: 0.46, w: 0.24, h: 0.24, color: '#ffffff', width: 1, glow: 0, opacity: 0.6, dash: 6, anim: 'spin', animAmount: 0.3 },
        { kind: 'cross', x: 0.62, y: 0.46, w: 0.05, h: 0.05, color: '#ffffff', width: 1, glow: 0, opacity: 0.8, gap: 0.3 },
        { kind: 'line', x: 0.62, y: 0.73, w: 0.42, h: 0.02, color: '#ffffff', width: 1, glow: 0, opacity: 0.6, dash: 4 },
        { kind: 'rect', x: 0.24, y: 0.62, w: 0.22, h: 0.3, color: '#ffffff', width: 1.2, glow: 0, opacity: 0.7, anim: 'draw', animAmount: 1 },
        { kind: 'polygon', x: 0.24, y: 0.62, w: 0.12, h: 0.12, sides: 6, color: '#ffffff', width: 1, glow: 0, opacity: 0.55 },
        { kind: 'corners', x: 0.5, y: 0.5, w: 1.5, h: 0.86, corner: 0.06, color: '#ffffff', width: 1, glow: 0, opacity: 0.5 },
      ],
      effects: { grain: 0.08, glow: 0.1, glowThreshold: 0.7, vignette: 0.25 },
      anim: { evolve: 0, drift: 0 },
    },
    controls: [
      C.stops([0, 1], 'Paper'), C.stop(2, 'Edge'), C.colors([0, 1, 2, 3, 4, 5, 6].map((i) => `shapes.${i}.color`), 'Lines'), C.color('patterns.0.color', 'Grid'),
      C.num('patterns.0.opacity', 'Grid strength', 0, 0.5), C.num('patterns.0.scale', 'Grid size', 8, 160, 1, { unit: 'px' }),
    ],
  },
  // ---- Signature set: curve-driven designs that show off the X/Y curve engine
  {
    id: 'friday',
    name: 'Horizon Burn',
    tags: ['signature', 'gradient', 'horizon'],
    state: {
      gradient: { space: 'oklab', stops: stops([[0, '#1a7fd9'], [0.3, '#2196f0'], [0.43, '#43aef4'], [0.485, '#f4d593'], [0.53, '#ff4a1a'], [0.6, '#e5330d'], [0.7, '#bd2809'], [0.82, '#962005'], [1, '#6e1a00']]) },
      shape: { mode: 'curves', combine: 'average', balance: 0.5, wrap: 'clamp', curveX: [[0, 0.72], [0.6, 0.12], [1, 0.6]], curveY: [[0, 0], [1, 1]] },
      distort: { warp: 0.04, warpScale: 0.8, warpDetail: 2, liquid: 0, flow: 0, seed: 3 },
      effects: { grain: 0.08, glow: 0, vignette: 0 },
      anim: { evolve: 1, drift: 0.2 },
    },
    controls: [C.stop(1, 'Sky'), C.stop(3, 'Horizon glow'), C.stop(5, 'Ground'), C.point('curveX', 1, 'Valley depth'), C.pointX('curveX', 1, 'Valley position'), C.point('curveX', 0, 'Left rim'), C.point('curveX', 2, 'Right rim'), C.num('anim.curveWave', 'Wave motion', 0, 1, 0.01, { when: onMotion }), ctl.grain],
  },
  {
    id: 'lau',
    name: 'Sage Mist',
    tags: ['signature', 'gradient', 'aura'],
    state: {
      gradient: { space: 'oklab', stops: stops([[0, '#0f1a15'], [0.55, '#111e19'], [0.65, '#2a3b36'], [0.8, '#6f8781'], [0.92, '#93aaa4'], [1, '#a9beb8']]) },
      shape: { mode: 'curves', combine: 'average', balance: 0.5, wrap: 'clamp', curveX: [[0, 0], [0.2, 0.45], [0.5, 1], [0.8, 0.45], [1, 0]], curveY: [[0, 1], [0.03, 0.8], [0.08, 0.1], [0.28, 0], [0.42, 0.62], [0.6, 1], [0.72, 0.85], [0.86, 0.3], [1, 0.1]] },
      distort: { warp: 0, liquid: 0 },
      effects: { soft: 0.3, grain: 0.1, glow: 0, vignette: 0 },
      anim: { evolve: 0, drift: 0, cycle: 0 },
    },
    controls: [C.stops([4, 5], 'Glow color'), C.stops([0, 1], 'Background'), C.num('shape.xAmount', 'Lens width', 0.2, 2), C.num('shape.yAmount', 'Lens height', 0.2, 2), ctl.cx, ctl.cy, ctl.soft, ctl.grain],
  },
  {
    id: 'promin',
    name: 'Amber Pillar',
    tags: ['signature', 'gradient'],
    state: {
      gradient: { space: 'oklab', stops: stops([[0, '#1b1a1a'], [0.15, '#221c1a'], [0.35, '#4a2512'], [0.55, '#a8401a'], [0.62, '#c7361c'], [0.72, '#dd6a1d'], [0.85, '#eea040'], [1, '#f5d375']]) },
      shape: { mode: 'curves', combine: 'max', wrap: 'clamp', curveX: [[0, 0.12], [0.15, 0.22], [0.3, 0.3], [0.325, 0.32], [0.335, 0.98], [0.385, 1], [0.395, 0.62], [0.405, 0.62], [0.415, 0.82], [0.47, 0.75], [0.55, 0.45], [0.63, 0.2], [0.75, 0.1], [1, 0.08]], curveY: [[0, 0.8], [0.03, 0.55], [0.08, 0.1], [1, 0.1]] },
      distort: { warp: 0, liquid: 0 },
      effects: { grain: 0.22, glow: 0, vignette: 0.3, vignetteSoft: 0.8 },
      anim: { evolve: 0, drift: 0 },
    },
    controls: [C.stop(6, 'Pillar'), C.stop(7, 'Core'), C.stops([0, 1], 'Background'), ctl.cx, C.point('curveY', 0, 'Top glow'), ctl.zoom, ctl.vignette, ctl.grain],
  },
  {
    id: 'vertex',
    name: 'Violet Seam',
    tags: ['signature', 'gradient'],
    state: {
      gradient: { space: 'oklab', easing: 'smooth', stops: stops([[0, '#07052a'], [0.2, '#140f5a'], [0.35, '#2a1a9a'], [0.5, '#5a2be0'], [0.65, '#a040e0'], [0.8, '#f05ab0'], [1, '#ff86b8']]) },
      shape: { mode: 'curves', combine: 'multiply', wrap: 'clamp', curveX: [[0, 0.95], [0.12, 0.6], [0.3, 0.45], [0.335, 1], [0.37, 0.45], [0.6, 0.5], [0.85, 0.85], [1, 1]], curveY: [[0, 0.45], [0.35, 0.6], [0.62, 0.85], [0.72, 0.6], [0.8, 0.02], [0.86, 0.45], [1, 1]] },
      distort: { warp: 0, liquid: 0 },
      effects: { grain: 0.08, glow: 0.3, glowThreshold: 0.5, vignette: 0 },
      anim: { evolve: 0, drift: 0 },
    },
    controls: [C.stop(5, 'Cross'), C.stop(2, 'Field'), C.stop(0, 'Deep'), ctl.cx, ctl.cy, ctl.zoom, ctl.glow],
  },
  {
    id: 'giger',
    name: 'Chrome Swirl',
    tags: ['signature', 'gradient'],
    state: {
      gradient: { space: 'oklab', stops: stops([[0, '#0a0b0c'], [0.125, '#1b1f1f'], [0.25, '#262c28'], [0.375, '#2c322f'], [0.5, '#383e3b'], [0.625, '#474d49'], [0.75, '#515a52'], [0.875, '#6e7572'], [1, '#d8dcd9']]) },
      shape: {
        mode: 'curves', combine: 'softLight', wrap: 'clamp', cx: 0.5, cy: 0.4,
        curveX: [[0, 0.02], [0.31, 0.92], [0.79, 0.43], [1, 0.63]],
        curveY: [[0, 0.01], [0.22, 0.94], [0.29, 0.2], [0.36, 0.69], [0.4, 0.19], [0.43, 0.8], [0.5, 0.59], [0.62, 0.21], [1, 0.73]],
        tone: [[0, 0.15], [0.55, 0.5], [0.86, 0.6], [0.97, 1], [1, 1]],
      },
      distort: { warp: 0.14, warpScale: 0.5, warpDetail: 2, liquid: 0.05, flow: 0.1, seed: 7, swirl: -0.5, swirlRadius: 0.4, blur: 0.015 },
      effects: { grain: 0.05, glow: 0.35, glowThreshold: 0.6, vignette: 0.3 },
      adjust: { contrast: 1.1 },
      anim: { evolve: 1, drift: 0.1, sway: 6, swaySpeed: 1 },
    },
    controls: [C.stop(8, 'Highlight'), C.stops([5, 6], 'Metal'), C.stop(0, 'Shadow'), C.num('distort.swirl', 'Vortex', -1, 1, 0.005), C.num('distort.swirlRadius', 'Vortex size', 0.05, 1.5), ctl.cx, ctl.cy, ctl.warp, ctl.blur, ctl.sway],
  },

  // ---- Moodboard: recreations of the user's Pinterest references
  {
    id: 'aqua-chrome',
    name: 'Aqua Chrome',
    tags: ['moodboard', 'gradient'],
    pro: true,
    state: {
      gradient: { space: 'oklab', stops: stops([[0, '#3c4b56'], [0.15, '#7d8e9a'], [0.32, '#d0dde6'], [0.45, '#f7fafc'], [0.5, '#3b4952'], [0.54, '#f7fafc'], [0.68, '#dde7ee'], [0.85, '#9eb0bd'], [1, '#6f808c']]) },
      shape: { mode: 'curves', combine: 'average', balance: 0.5, wrap: 'clamp', curveX: [[0, 1], [0.25, 0.5], [0.5, 0], [0.75, 0.5], [1, 1]], curveY: [[0, 0.4], [0.25, 0.1], [0.5, 1], [0.75, 0.1], [1, 0.4]] },
      distort: { warp: 0.05, warpScale: 0.7, warpDetail: 2, liquid: 0, flow: 0, seed: 12 },
      effects: { grain: 0.05, soft: 0.1, glow: 0.2, glowThreshold: 0.7, vignette: 0 },
      anim: { evolve: 1, drift: 0.1 },
    },
    controls: [C.stops([3, 5], 'Highlights'), C.stop(4, 'Crease'), C.stop(0, 'Shadow'), C.num('shape.xAmount', 'X depth', 0, 2), C.num('shape.yAmount', 'Y depth', 0, 2), ctl.warp, ctl.blur],
  },
  {
    id: 'black-ribbons',
    name: 'Black Ribbons',
    tags: ['moodboard', 'glass'],
    pro: true,
    state: {
      gradient: { space: 'oklab', stops: stops([[0, '#030303'], [0.35, '#141416'], [0.55, '#5a4630'], [0.62, '#e8c890'], [0.68, '#fff8e8'], [0.72, '#a8d4f8'], [0.76, '#4a4a52'], [0.85, '#141416'], [1, '#030303']]) },
      shape: { mode: 'spiral', cx: 1.3, cy: 1.05, zoom: 1, twist: 6, wrap: 'mirror', repeat: 1 },
      distort: { warp: 0, liquid: 0 },
      glass: { style: 'rings', strength: 0.3, count: 12, curve: 0.8, light: 0.35, shadow: 0.5, dispersion: 0.08 },
      effects: { grain: 0.04, glow: 0.5, glowThreshold: 0.45, vignette: 0 },
      anim: { rotate: 1, evolve: 0, drift: 0 },
    },
    controls: [C.stop(4, 'Ribbon light'), C.stop(5, 'Accent'), C.stop(3, 'Warm edge'), C.num('shape.twist', 'Twist', -8, 8, 0.05), ctl.cx, ctl.cy, C.int('glass.count', 'Ripples', 1, 60), C.int('anim.rotate', 'Turns per loop', -4, 4, { when: onMotion })],
  },
  {
    id: 'light-flutes',
    name: 'Light Flutes',
    tags: ['moodboard', 'glass'],
    pro: true,
    state: {
      gradient: { space: 'oklab', stops: stops([[0, '#05080f'], [0.42, '#0b1422'], [0.47, '#6f96bb'], [0.5, '#ffffff'], [0.53, '#6f96bb'], [0.58, '#0b1422'], [1, '#05080f']]) },
      shape: { mode: 'linear', angle: 90, wrap: 'clamp', zoom: 1 },
      distort: { warp: 0, liquid: 0, waves: 2.5, wavesFreq: 0.45, wavesAngle: 0 },
      glass: { style: 'ribs', strength: 1.2, count: 14, angle: 0, curve: 1.2, irregular: 1, light: 1, shadow: 0.5 },
      effects: { grain: 0.05, glow: 0.7, glowThreshold: 0.35, vignette: 0 },
      anim: { wavesSpeed: 1, evolve: 0, drift: 0 },
    },
    controls: [C.stop(3, 'Light'), C.stops([2, 4], 'Glow'), C.stops([0, 6], 'Background'), ctl.glassCount, ctl.glassStrength, C.num('distort.waves', 'Wave', 0, 3), C.num('distort.wavesFreq', 'Wave length', 0.1, 4)],
  },
  {
    id: 'blue-satin',
    name: 'Blue Satin',
    tags: ['moodboard', 'gradient'],
    pro: true,
    state: {
      gradient: { space: 'oklab', stops: stops([[0, '#02050a'], [0.3, '#0a1a2c'], [0.45, '#1c4a75'], [0.55, '#5da3d6'], [0.61, '#b4def7'], [0.67, '#4f95cc'], [0.8, '#12304c'], [1, '#02050a']]) },
      shape: { mode: 'linear', angle: 10, wrap: 'clamp', zoom: 1 },
      distort: { warp: 0, liquid: 0, waves: 2.5, wavesFreq: 0.75, wavesAngle: 90 },
      effects: { grain: 0.45, grainSize: 1.3, grainBlend: 'overlay', glow: 0, vignette: 0 },
      anim: { wavesSpeed: 1, evolve: 0, drift: 0 },
    },
    controls: [C.stop(4, 'Sheen'), C.stop(3, 'Satin'), C.stops([0, 7], 'Shadow'), C.num('distort.waves', 'Folds', 0, 3), C.num('distort.wavesFreq', 'Fold size', 0.1, 4), ctl.angle, ctl.grain],
  },
  {
    id: 'aura-ring',
    name: 'Aura Ring',
    tags: ['moodboard', 'glass'],
    pro: true,
    state: {
      gradient: { space: 'oklab', stops: stops([[0, '#050505'], [0.55, '#070707'], [0.62, '#8a1a10'], [0.68, '#ff3a1c'], [0.74, '#ff6a1c'], [0.8, '#e0401a'], [0.88, '#1b9aa6'], [1, '#0a4750']]) },
      shape: { mode: 'curves', combine: 'average', balance: 0.5, wrap: 'clamp', curveX: [[0, 0], [0.15, 0.55], [0.5, 1], [0.85, 0.55], [1, 0]], curveY: [[0, 0], [0.18, 0.2], [0.42, 1], [0.66, 0.2], [0.8, 0], [1, 0]] },
      distort: { warp: 0.12, warpScale: 1.2, warpDetail: 2, liquid: 0, flow: 0.2, seed: 5 },
      glass: { style: 'ribs', strength: 0.7, count: 50, angle: 0, curve: 1.5, irregular: 1, light: 0.2, shadow: 0.1, drift: 1 },
      effects: { grain: 0.2, soft: 0.2, glow: 0.4, glowThreshold: 0.5, vignette: 0 },
      anim: { evolve: 1, drift: 0.1 },
    },
    controls: [C.stop(4, 'Ring'), C.stop(6, 'Outer'), C.stop(0, 'Background'), C.int('glass.count', 'Ribs', 4, 120), C.num('glass.strength', 'Rib depth', 0, 2), C.num('shape.xAmount', 'Ring width', 0.2, 2), C.num('shape.yAmount', 'Ring height', 0.2, 2), ctl.soft],
  },
  {
    id: 'teal-eclipse',
    name: 'Teal Eclipse',
    tags: ['moodboard', 'glass'],
    pro: true,
    state: {
      gradient: { space: 'oklab', stops: stops([[0, '#101a1e'], [0.38, '#16242a'], [0.45, '#2e3f3f'], [0.48, '#e2451a'], [0.5, '#ff8a3a'], [0.52, '#e2451a'], [0.55, '#2e3f3f'], [0.62, '#16242a'], [1, '#0e1618']]) },
      shape: { mode: 'linear', angle: 30, cx: 0.42, cy: 0.47, wrap: 'clamp', zoom: 1, offset: -0.035 },
      distort: { warp: 0, liquid: 0 },
      elements: [{ type: 'orb', x: 0.42, y: 0.47, size: 0.12, strength: 1.4, curve: 0.8, light: 0.35, shadow: 0.5, rim: 0.15, floatX: 0.05, floatY: 0.035, floatSpeed: 1 }],
      effects: { grain: 0.25, glow: 0.8, glowThreshold: 0.4, vignette: 0.3 },
      anim: { evolve: 0, drift: 0, sway: 5, swaySpeed: 1 },
    },
    controls: [C.stop(4, 'Beam'), C.stops([3, 5], 'Beam edge'), C.stops([0, 8], 'Background'), ctl.angle, C.num('shape.offset', 'Beam position', -0.5, 0.5, 0.001), ...ctl.orb(0), ctl.sway],
  },
  {
    id: 'sliced-sun',
    name: 'Sliced Sun',
    tags: ['moodboard', 'glass'],
    pro: true,
    state: {
      gradient: { space: 'oklab', stops: stops([[0, '#fff6e6'], [0.3, '#ffc48f'], [0.6, '#f47a2c'], [0.78, '#b8481a'], [0.84, '#1d1716'], [1, '#161212']]) },
      shape: { mode: 'radial', cx: 0.5, cy: 0.45, zoom: 0.62, wrap: 'clamp' },
      distort: { warp: 0, liquid: 0 },
      glass: { style: 'ribs', strength: 1.6, count: 28, angle: 90, curve: 0.6, irregular: 0.9, light: 0.2, shadow: 0.5, drift: 1 },
      effects: { grain: 0.1, glow: 0, vignette: 0 },
      anim: { evolve: 0, drift: 0 },
    },
    controls: [C.stop(2, 'Sun'), C.stop(0, 'Core'), C.stops([4, 5], 'Background'), C.int('glass.count', 'Slices', 2, 80), C.num('glass.strength', 'Slice shift', 0, 2.5), ctl.zoom, ctl.cy],
  },
  {
    id: 'red-lens',
    name: 'Red Lens',
    tags: ['moodboard', 'glass'],
    pro: true,
    state: {
      gradient: { space: 'oklab', stops: stops([[0, '#2a2624'], [0.4, '#2d2825'], [0.46, '#6a2212'], [0.5, '#ff4a1c'], [0.54, '#6a2212'], [0.6, '#2d2825'], [1, '#262220']]) },
      shape: { mode: 'linear', angle: 35, cx: 0.5, cy: 0.5, wrap: 'clamp', zoom: 1, offset: 0.04 },
      distort: { warp: 0, liquid: 0 },
      elements: [{ type: 'orb', x: 0.5, y: 0.5, size: 0.2, strength: 1.4, curve: 0.8, light: 0.1, shadow: 0.6, rim: 0.1, floatX: 0, floatY: 0.06, floatSpeed: 1 }],
      effects: { grain: 0.2, glow: 0.6, glowThreshold: 0.35, vignette: 0 },
      anim: { evolve: 0, drift: 0, sway: 8, swaySpeed: 1 },
    },
    controls: [C.stop(3, 'Beam'), C.stops([2, 4], 'Beam edge'), C.stops([0, 6], 'Background'), ctl.angle, C.num('shape.offset', 'Beam position', -0.5, 0.5, 0.001), ...ctl.orb(0), ctl.sway],
  },
  {
    id: 'led-waves',
    name: 'LED Waves',
    tags: ['moodboard', 'dots'],
    pro: true,
    state: {
      gradient: { space: 'oklab', stops: stops([[0, '#000000'], [0.6, '#030406'], [0.75, '#1d2a40'], [0.86, '#8e98a6'], [0.94, '#ece6dc'], [1, '#fff8ee']]) },
      shape: { mode: 'linear', angle: 110, wrap: 'mirror', repeat: 4.5, zoom: 1 },
      distort: { warp: 0, liquid: 0, waves: 0.8, wavesFreq: 0.9, wavesAngle: 0 },
      dots: { on: true, layout: 'grid', shape: 'square', colorMode: 'image', blend: 'normal', opacity: 1, spacing: 6, size: 0.9, softness: 0.05, matte: 0.85, flicker: 0.1, flickerSpeed: 3 },
      effects: { grain: 0.03, glow: 0, vignette: 0 },
      anim: { wavesSpeed: 1, evolve: 0, drift: 0 },
    },
    controls: [C.stop(4, 'Light'), C.stop(3, 'Mid'), C.num('dots.spacing', 'LED size', 3, 40, 0.5, { unit: 'px' }), C.seg('dots.shape', 'LED shape', [{ value: 'square', label: 'Square' }, { value: 'circle', label: 'Round' }, { value: 'diamond', label: 'Diamond' }]), C.num('shape.repeat', 'Waves', 1, 10), C.num('distort.waves', 'Bend', 0, 2), C.num('dots.flicker', 'Flicker', 0, 1)],
  },


  // Two more Pinterest references: grainy ember lobes, and a ring of light with a smoky trail.
  {
    id: 'ember-mirror',
    name: 'Ember Mirror',
    tags: ['moodboard', 'gradient'],
    pro: true,
    state: {
      gradient: { easing: 'smooth', stops: stops([[0, '#e8ad6e'], [0.12, '#f2923f'], [0.26, '#ee5f25'], [0.36, '#dc3419'], [0.45, '#7a140c'], [0.52, '#260808'], [0.62, '#170405'], [0.65, '#8a2012'], [0.672, '#ee7a44'], [0.69, '#f5b070'], [0.72, '#5e7468'], [0.75, '#285558'], [0.82, '#163a40'], [0.92, '#0e262c'], [1, '#0b1d22']]) },
      shape: { mode: 'radial', cx: -0.106, cy: 0.034, zoom: 1.22, wrap: 'clamp' },
      distort: { warp: 0, liquid: 0, mirror: 'twin', blur: 0.08 },
      effects: { grain: 0.48, grainSize: 1.3, grainBlend: 'overlay', grainMono: true, glow: 0, vignette: 0 },
      anim: { evolve: 0, drift: 0 },
      tracks: [wave('shape.zoom', 1.17, 1.27, { label: 'Lobe size', min: 0.1, max: 4 })],
    },
    controls: [
      C.stop(0, 'Outer glow'), C.stop(2, 'Ember'), C.stop(3, 'Red'), C.stops([5, 6], 'Shadow'), C.stop(9, 'Rim glow'), C.stops([11, 12], 'Band'),
      C.num('shape.zoom', 'Lobe size', 0.3, 3), ctl.cx, ctl.cy, C.num('distort.mirrorAngle', 'Mirror angle', -90, 90, 0.5, { unit: '°' }), ctl.grain, ctl.blur,
    ],
  },
  {
    id: 'silver-halo',
    name: 'Silver Halo',
    tags: ['moodboard', 'space', 'rings'],
    pro: true,
    state: {
      gradient: { stops: stops([[0, '#000000'], [1, '#030303']]) },
      shape: { mode: 'linear', angle: 90, wrap: 'clamp' },
      distort: { warp: 0, liquid: 0 },
      elements: [{
        type: 'halo', x: 0.52, y: 0.55, size: 0.205, squash: 0.66, tilt: 18, head: -30, direction: 1, trail: 0.86, lead: 0.07,
        width: 0.006, spread: 0.3, outward: 0.9, glow: 0.9, brightness: 2.4, tailLevel: 0.5, drift: 0.1,
        color: '#ffffff', glowColor: '#dfe3ea', tailColor: '#9aa1ad',
      }],
      effects: { grain: 0.04, glow: 0.15, glowThreshold: 0.7, vignette: 0.2 },
      anim: { evolve: 0, drift: 0 },
      tracks: [wave('elements.0.head', -44, -16, { label: 'Light angle', min: -180, max: 180 })],
    },
    controls: [
      C.elColor(0, 'color', 'Core'), C.elColor(0, 'glowColor', 'Glow'), C.elColor(0, 'tailColor', 'Tail'),
      C.el(0, 'size', 'Size', 0.02, 1, 0.001), C.el(0, 'squash', 'Squash', 0.1, 1.5, 0.005), C.el(0, 'tilt', 'Tilt', -180, 180, 0.5, { unit: '°' }),
      C.el(0, 'head', 'Light angle', -180, 180, 0.5, { unit: '°' }), C.el(0, 'trail', 'Trail length', 0.05, 1, 0.005), C.el(0, 'spread', 'Trail spread', 0, 1.5, 0.005),
      C.el(0, 'brightness', 'Core brightness', 0, 5), C.int('elements.0.spin', 'Spin', -6, 6, { when: onMotion }),
    ],
  },

  // ---- Moodboard, set 3: the user's latest references (silk, arcs, ember edge, stipple smoke and more)
  {
    id: 'crimson-wave',
    name: 'Crimson Wave',
    tags: ['moodboard', 'gradient'],
    pro: true,
    state: {
      gradient: { space: 'oklab', stops: stops([[0, '#000000'], [0.26, '#000000'], [0.38, '#2a0006'], [0.5, '#9c0014'], [0.64, '#cc001a'], [1, '#d8041e']]) },
      shape: {
        mode: 'curves', combine: 'exclusion', wrap: 'clamp', angle: -14,
        curveX: [[0, 0], [0.3, 0.06], [0.48, 0.4], [0.62, 0.85], [1, 1]],
        curveY: [[0, 0.22], [0.2, 0.02], [0.42, 0.1], [0.55, 0.55], [0.67, 0.96], [0.86, 0.94], [1, 0.6]],
      },
      distort: { warp: 0.1, warpScale: 0.5, warpDetail: 2, liquid: 0.05, warpStretch: 1, warpStretchAngle: 20, waves: 0.5, wavesFreq: 0.45, wavesAngle: 90, seed: 4 },
      elements: [{
        type: 'line', points: [[-0.05, 0.64], [0.2, 0.6], [0.45, 0.53], [0.7, 0.49], [1.05, 0.47]],
        size: 0.02, core: 0.5, glow: 0.05, rimWidth: 0.04, haze: 0.12, hazeSide: 1, hazeFalloff: 1.2, reach: 0.8,
        peak: 0.3, fadeIn: 1.2, fadeOut: 0.9, intensity: 1, rimAmount: 0.6, hazeAmount: 0.8,
        color: '#ff2236', rimColor: '#e0001c', hazeColor: '#b00016', sway: 0.02, swaySpeed: 1,
      }],
      effects: { grain: 0.06, glow: 0.2, glowThreshold: 0.6, soft: 0.7, vignette: 0 },
      anim: { evolve: 1, drift: 0.1 },
    },
    controls: [
      C.stops([4, 5], 'Silk'), C.elColor(0, 'color', 'Fold light'), C.stops([0, 1], 'Shadow'),
      C.el(0, 'intensity', 'Fold brightness', 0, 3), C.num('effects.soft', 'Softness', 0, 1), C.num('distort.warpStretch', 'Silk stretch', 0, 1.5),
      C.num('distort.warp', 'Warp', 0, 1.5), ctl.grain,
    ],
  },
  {
    id: 'neon-arcs',
    name: 'Neon Arcs',
    tags: ['moodboard', 'grid'],
    pro: true,
    state: {
      gradient: { space: 'oklab', stops: stops([[0, '#180904'], [0.6, '#241008'], [1, '#2d150b']]) },
      shape: { mode: 'radial', cx: 0.5, cy: 0.5, zoom: 1.6 },
      distort: { warp: 0, liquid: 0 },
      patterns: [
        layer('rings', { color: '#ff5a48', blend: 'screen', opacity: 1, scale: 24, weight: 0.22, glow: 1.3, offsetX: -792, offsetY: -432, subdiv: 13, horizon: 20, minor: 0.75, scrollY: 1 }),
        layer('rings', { color: '#ff5a48', blend: 'screen', opacity: 1, scale: 24, weight: 0.22, glow: 1.3, offsetX: 792, offsetY: 432, subdiv: 12, horizon: 20, minor: 0.75, scrollY: 1 }),
      ],
      effects: { grain: 0.08, glow: 0.5, glowThreshold: 0.35, glowRadius: 0.4, vignette: 0.35 },
      anim: { evolve: 0, drift: 0 },
    },
    controls: [
      C.color('patterns.0.color', 'Top arcs'), C.color('patterns.1.color', 'Bottom arcs'), C.stop(1, 'Background'),
      C.num('patterns.0.glow', 'Top glow', 0, 1.5), C.num('patterns.1.glow', 'Bottom glow', 0, 1.5),
      C.int('patterns.0.subdiv', 'Top arc count', 1, 60), C.int('patterns.1.subdiv', 'Bottom arc count', 1, 60),
      C.num('patterns.0.scale', 'Arc spacing', 4, 120, 0.5, { unit: 'px' }), C.int('patterns.0.scrollY', 'Top flow', -8, 8, { when: onMotion }), C.int('patterns.1.scrollY', 'Bottom flow', -8, 8, { when: onMotion }),
    ],
  },
  {
    id: 'ember-edge',
    name: 'Ember Edge',
    tags: ['moodboard', 'cosmic'],
    pro: true,
    state: {
      gradient: { space: 'oklab', stops: stops([[0, '#24220f'], [0.3, '#1a160a'], [0.55, '#170b06'], [1, '#120705']]) },
      shape: { mode: 'linear', angle: 0, cx: 0.5, cy: 0.5, zoom: 1 },
      distort: { warp: 0.05, liquid: 0 },
      elements: [{
        type: 'line', points: [[0.2, -0.05], [0.24, 0.22], [0.3, 0.45], [0.48, 0.65], [0.56, 0.75], [0.6, 0.86], [0.8, 1.05]],
        size: 0.012, core: 0.35, glow: 0.02, rimWidth: 0.04, haze: 0.13, hazeSide: 1, hazeFalloff: 1.8, reach: 0.9,
        peak: 0.75, fadeIn: 2, fadeOut: 2, intensity: 1, rimAmount: 0.8, hazeAmount: 1.25,
        color: '#ff8a2a', rimColor: '#9c9a52', hazeColor: '#ff4a0a', sway: 0.01, swaySpeed: 1,
      }],
      effects: { grain: 0.12, glow: 0.4, glowThreshold: 0.5, glowRadius: 0.7, vignette: 0.2 },
      anim: { evolve: 1, drift: 0 },
    },
    controls: [
      C.elColor(0, 'hazeColor', 'Ember'), C.elColor(0, 'rimColor', 'Olive light'), C.elColor(0, 'color', 'Edge'),
      C.el(0, 'haze', 'Ember spread', 0, 0.6, 0.005), C.el(0, 'hazeAmount', 'Ember brightness', 0, 3), C.el(0, 'rimWidth', 'Olive spread', 0, 0.2, 0.001),
      ctl.grain,
    ],
  },
  {
    id: 'stipple-smoke',
    name: 'Stipple Smoke',
    tags: ['moodboard', 'dots'],
    pro: true,
    state: {
      gradient: { space: 'oklab', stops: stops([[0, '#060606'], [0.3, '#080808'], [0.42, '#262626'], [0.49, '#d0d0d0'], [0.5, '#ffffff'], [0.56, '#626262'], [0.72, '#161616'], [1, '#060606']]) },
      shape: { mode: 'noise', zoom: 1, noiseScale: 0.5, noiseDetail: 2, wrap: 'clamp' },
      distort: { warp: 0.45, warpScale: 0.5, warpDetail: 2, liquid: 0.5, flow: 0.3, blur: 0.12, seed: 33 },
      effects: { grain: 0, glow: 0.8, glowThreshold: 0.45, glowRadius: 0.7, stipple: 1, stippleSize: 1, stippleContrast: 0.3, vignette: 0.15, grainFps: 6 },
      anim: { evolve: 1, drift: 0.1, duration: 24 },
    },
    controls: [
      C.stop(4, 'Smoke'), C.stops([0, 1, 7], 'Background'), C.num('effects.stipple', 'Stipple', 0, 1), C.num('effects.stippleSize', 'Speck size', 0.5, 6, 0.1),
      C.num('effects.stippleContrast', 'Contrast', 0, 1), C.num('effects.glow', 'Haze', 0, 2), ctl.warp, ctl.liquid, C.int('distort.seed', 'Seed', 0, 999),
      C.int('effects.grainFps', 'Speck flicker', 1, 30, { when: onMotion, unit: 'fps', hint: 'How many times a second the specks change. Lower is calmer' }),
    ],
  },
  {
    id: 'molten-silk',
    name: 'Molten Silk',
    tags: ['moodboard'],
    pro: true,
    state: {
      gradient: { space: 'oklab', stops: stops([[0, '#030000'], [0.3, '#140100'], [0.4, '#7a1000'], [0.46, '#dc3a08'], [0.5, '#ffb050'], [0.54, '#ff7418'], [0.6, '#a81c00'], [0.7, '#250300'], [1, '#030000']]) },
      shape: { mode: 'linear', angle: 0, cx: 0.5, cy: 0.5, zoom: 1.3, wrap: 'clamp' },
      distort: { warp: 0.3, warpScale: 0.9, warpDetail: 3, liquid: 0.3, flow: 0.3, warpStretch: 1.3, warpStretchAngle: 90, seed: 14 },
      effects: { grain: 0.06, glow: 0.45, glowThreshold: 0.5, soft: 0.15, vignette: 0.25 },
      anim: { evolve: 1, drift: 0.2 },
    },
    controls: [
      C.stop(4, 'Hot core'), C.stops([3, 5], 'Flame'), C.stops([2, 6], 'Embers'), C.num('distort.warpStretch', 'Stretch', 0, 1.5),
      C.num('distort.warpStretchAngle', 'Direction', 0, 180, 1, { unit: '°' }), ctl.warp, ctl.liquid, C.num('shape.zoom', 'Width', 0.2, 4), ctl.glow,
    ],
  },
  {
    id: 'particle-sphere',
    name: 'Particle Sphere',
    tags: ['moodboard', 'space'],
    pro: true,
    state: {
      gradient: { stops: stops([[0, '#000000'], [1, '#000000']]) },
      shape: { mode: 'radial', cx: 0.5, cy: 0.5, zoom: 1.5 },
      distort: { warp: 0, liquid: 0 },
      // A 3D shell of white dots turning around its vertical axis: rows from pole to pole hold the
      // same number of dots, so they crowd at the poles and the rim, and the far side shows through.
      elements: [{
        type: 'particles', x: 0.5, y: 0.5, size: 0.27, layout: 'globe', density: 80, spread: 0.85, dotSize: 0.42, thickness: 0.1,
        backFade: 0.15, rim: 1, lean: 12, squash: 1, tilt: 0, brightness: 1.65, haze: 0, twinkle: 0, flicker: 0, spin: 1, seed: 3,
        color: '#ffffff', glowColor: '#c9ccd4', accent: '#ffffff',
      }],
      effects: { glow: 0, grain: 0, vignette: 0 },
      anim: { duration: 30, evolve: 0, drift: 0 },
    },
    controls: [
      C.elColor(0, 'color', 'Dots'), C.elColor(0, 'glowColor', 'Far side'), C.stops([0, 1], 'Background'),
      C.el(0, 'size', 'Size', 0.05, 0.6, 0.001), C.int('elements.0.density', 'Rows', 12, 120), C.el(0, 'spread', 'Scatter', 0.02, 1, 0.005),
      C.el(0, 'dotSize', 'Dot size', 0.05, 1.5), C.el(0, 'thickness', 'Shell depth', 0, 0.6, 0.005), C.el(0, 'rim', 'Rim light', 0, 1),
      C.el(0, 'backFade', 'Back fade', 0, 1), C.el(0, 'brightness', 'Brightness', 0, 4), C.el(0, 'lean', 'Lean', -90, 90, 0.5, { unit: '°' }),
      C.int('elements.0.spin', 'Turns per loop', -6, 6, { when: onMotion }),
    ],
  },
  {
    id: 'deep-spotlight',
    name: 'Deep Spotlight',
    tags: ['moodboard', 'light'],
    pro: true,
    state: {
      gradient: { stops: stops([[0, '#0a1a33'], [0.35, '#061022'], [0.7, '#030914'], [1, '#02060d']]) },
      shape: { mode: 'radial', cx: 0.5, cy: 0, zoom: 2.2 },
      distort: { warp: 0, liquid: 0, blur: 0.2 },
      // A narrow, soft-edged cone from a small source: white-hot near it, deep blue below, fading out.
      elements: [{
        type: 'beams', x: 0.5, y: -0.02, size: 0.5, angle: 90, spread: 10, soften: 1, count: 18, sharpness: 0, fog: 0.3, fogScale: 2,
        brightness: 7, falloff: 2.6, dust: 0.15, glow: 0.5, speed: 1, seed: 2, color: '#5aa8ff', hazeColor: '#1f5fe0', glowColor: '#e6f3ff',
      }],
      effects: { glow: 0.55, glowThreshold: 0.45, grain: 0.16, vignette: 0.35 },
      anim: { evolve: 1, drift: 0.1 },
    },
    controls: [
      C.elColor(0, 'color', 'Light'), C.elColor(0, 'hazeColor', 'Fog color'), C.elColor(0, 'glowColor', 'Source'), C.stops([0, 1], 'Glow'), C.stops([2, 3], 'Background'),
      C.el(0, 'spread', 'Beam width', 2, 60, 0.5, { unit: '°' }), C.el(0, 'size', 'Reach', 0.1, 2, 0.005), C.el(0, 'soften', 'Soft edges', 0, 1),
      C.el(0, 'x', 'Source X', 0, 1, 0.001), C.el(0, 'brightness', 'Brightness', 0, 10), C.el(0, 'fog', 'Fog', 0, 1), C.el(0, 'dust', 'Dust', 0, 2),
    ],
  },
  {
    id: 'ink-bloom',
    name: 'Ink Bloom',
    tags: ['moodboard', 'gradient'],
    pro: true,
    state: {
      gradient: { space: 'oklab', stops: stops([[0, '#050505'], [0.3, '#0b0b0b'], [0.42, '#2e2e2e'], [0.5, '#a8a8a8'], [0.58, '#cfcfcf'], [1, '#dadada']]) },
      shape: { mode: 'radial', cx: 0.5, cy: 0.5, zoom: 0.62, wrap: 'clamp' },
      distort: { warp: 0.05, warpScale: 1.5, liquid: 0, burst: 0.55, burstSpikes: 30, burstSharp: 0.45, seed: 5 },
      effects: { grain: 0.1, grainBlend: 'overlay', soft: 0.45, glow: 0, vignette: 0.12 },
      anim: { evolve: 1, drift: 0 },
    },
    controls: [
      C.stops([0, 1], 'Ink'), C.stops([4, 5], 'Paper'), C.num('distort.burst', 'Splash', 0, 2), C.int('distort.burstSpikes', 'Spikes', 2, 60),
      C.num('distort.burstSharp', 'Spike sharpness', 0, 1), C.num('shape.zoom', 'Size', 0.1, 4), ctl.cx, ctl.cy, ctl.soft, ctl.grain,
    ],
  },
  {
    id: 'light-prism',
    name: 'Light Prism',
    tags: ['moodboard', 'light'],
    pro: true,
    state: {
      gradient: { stops: stops([[0, '#07080c'], [0.6, '#040508'], [1, '#020203']]) },
      shape: { mode: 'radial', cx: 0.5, cy: 0.35, zoom: 1.6 },
      distort: { warp: 0, liquid: 0 },
      elements: [
        { type: 'line', points: [[0.12, 0.34], [0.88, 0.34]], size: 0.002, core: 1, glow: 0.02, rimWidth: 0.008, haze: 0.12, hazeSide: 1, hazeFalloff: 1.4, reach: 0.5, peak: 0.5, fadeIn: 0.4, fadeOut: 0.4, intensity: 1.3, rimAmount: 0, hazeAmount: 0, pulse: 0.25, pulseSpeed: 1, color: '#ffffff', rimColor: '#9fc2ff', hazeColor: '#3a5fb8' },
        { type: 'line', points: [[0.2, 0.68], [0.8, 0.68]], size: 0.0015, core: 1, glow: 0.01, rimWidth: 0.004, haze: 0.08, hazeSide: 1, hazeFalloff: 1, reach: 0.3, peak: 0.5, fadeIn: 0.4, fadeOut: 0.4, intensity: 0.6, rimAmount: 0, hazeAmount: 0, color: '#dfe8ff', rimColor: '#7f9ccf', hazeColor: '#26324f' },
        { type: 'line', points: [[0.12, 0.34], [0.5, 0.68]], size: 0.001, core: 1, glow: 0.003, rimWidth: 0.003, haze: 0.05, hazeSide: 1, hazeFalloff: 1, reach: 0.3, peak: 0.1, fadeIn: 0.2, fadeOut: 0.6, intensity: 0.35, rimAmount: 0, hazeAmount: 0, color: '#cfdcff', rimColor: '#6f86b8', hazeColor: '#1c2640' },
        { type: 'line', points: [[0.88, 0.34], [0.5, 0.68]], size: 0.001, core: 1, glow: 0.003, rimWidth: 0.003, haze: 0.05, hazeSide: -1, hazeFalloff: 1, reach: 0.3, peak: 0.1, fadeIn: 0.2, fadeOut: 0.6, intensity: 0.35, rimAmount: 0, hazeAmount: 0, color: '#cfdcff', rimColor: '#6f86b8', hazeColor: '#1c2640' },
      ],
      effects: { glow: 0.35, glowThreshold: 0.5, glowRadius: 0.5, grain: 0.05, vignette: 0.3 },
      anim: { evolve: 0, drift: 0 },
    },
    controls: [
      C.elColor(0, 'color', 'Top line'), C.elColor(1, 'color', 'Bottom line'), C.elColor(2, 'color', 'Left edge'), C.elColor(3, 'color', 'Right edge'),
      C.el(0, 'intensity', 'Top brightness', 0, 3), C.el(0, 'glow', 'Top glow', 0, 0.1, 0.001), C.el(1, 'intensity', 'Bottom brightness', 0, 3),
      C.el(2, 'intensity', 'Edge brightness', 0, 3), C.num('effects.glow', 'Glow', 0, 2),
    ],
  },

  // ---- Glowing objects from the user's GIFs: prism orb, light slab, ember vortex, blue moon, prism streaks
  {
    id: 'prism-orb',
    name: 'Prism Orb',
    tags: ['chromatic', 'space'],
    pro: true,
    state: {
      // The gradient's first color is the background; the rest colors the wedges of light in the orb.
      gradient: { space: 'oklab', stops: stops([[0, '#020203'], [0.28, '#1a2a45'], [0.33, '#a9b9cc'], [0.5, '#ece6d8'], [0.64, '#f7f3ea'], [0.76, '#cdd6e2'], [0.88, '#f5eddc'], [0.925, '#f2a53c'], [0.955, '#ffc766'], [0.975, '#faf2e2'], [1, '#fff8ea']]) },
      shape: { mode: 'radial', cx: 0.5, cy: 0.5, zoom: 60, wrap: 'clamp' },
      distort: { warp: 0, liquid: 0, blur: 0.05 },
      // A crystal ball: a fan of light fills its upper part (the side facing the light) and turns
      // slowly; the lower part is dark glass.
      elements: [{
        type: 'planet', x: 0.5, y: 0.5, size: 0.36, style: 'prism', scale: 0.55, swirl: 0.5, lightAngle: -100, lightSide: 0.35, rim: 0.7, atmosphere: 0.04,
        gloss: 0.05, reflect: 1, tilt: 0, flow: 1, spin: 1, seed: 5, fan: 0.5, color: '#f2efe6', shadowColor: '#0e2146', rimColor: '#9fc2ee',
      }],
      effects: { grain: 0.08, glow: 0.45, glowThreshold: 0.6, vignette: 0.2, chroma: 0.15 },
      anim: { duration: 40, evolve: 0, drift: 0 },
    },
    controls: [
      C.stops([3, 4, 6, 9, 10], 'Prism light'), C.stops([2, 5], 'Cool light'), C.stops([7, 8], 'Amber flare'), C.elColor(0, 'shadowColor', 'Dark glass'), C.elColor(0, 'rimColor', 'Rim'), C.stop(0, 'Background'),
      C.el(0, 'size', 'Size', 0.05, 0.8, 0.001), C.el(0, 'fan', 'Lit part', 0.05, 1), C.el(0, 'lightAngle', 'Light direction', -180, 180, 1, { unit: '°' }), C.el(0, 'scale', 'Wedges', 0.1, 2),
      C.int('elements.0.seed', 'Pattern', 0, 99), C.el(0, 'swirl', 'Ripple', 0, 1), C.el(0, 'rim', 'Rim light', 0, 3), C.num('effects.chroma', 'Chromatic edge', 0, 1, 0.005),
      C.int('elements.0.spin', 'Turns per loop', -6, 6, { when: onMotion }),
    ],
  },
  {
    id: 'light-slab',
    name: 'Light Slab',
    tags: ['light'],
    pro: true,
    state: {
      gradient: { stops: stops([[0, '#030a10'], [1, '#010306']]) },
      shape: { mode: 'radial', cx: 0.5, cy: 0.5, zoom: 1.4 },
      distort: { warp: 0, liquid: 0 },
      // A 3D block of dots in vertical columns (the particles' Slab layout): glowing edges, hollow
      // faces that fold gently, and dust streaming off it.
      elements: [{
        type: 'particles', layout: 'slab', x: 0.49, y: 0.47, size: 0.25, density: 160, spread: 0.55, dotSize: 0.3, boxW: 0.8, boxH: 1.2, boxD: 0.45, yaw: 34,
        fold: 0.22, stream: 2.4, speed: 1, rim: 1, backFade: 0.5, lean: 10, squash: 1, tilt: 0, brightness: 3.4, haze: 0, twinkle: 0, flicker: 0, spin: 0, seed: 3,
        color: '#e4f6ff', glowColor: '#4d9fd6', accent: '#c8ecff',
      }],
      effects: { grain: 0.06, glow: 1, glowThreshold: 0.3, vignette: 0.3, chroma: 0.5 },
      anim: { duration: 30, evolve: 0, drift: 0 },
    },
    controls: [
      C.elColor(0, 'color', 'Front'), C.elColor(0, 'glowColor', 'Back'), C.elColor(0, 'accent', 'Edge sparkle'), C.stop(0, 'Background'),
      C.el(0, 'size', 'Size', 0.05, 0.8, 0.001), C.el(0, 'yaw', 'Turn', -180, 180, 0.5, { unit: '°' }), C.el(0, 'fold', 'Fold', 0, 0.6, 0.005),
      C.el(0, 'spread', 'Streaming dots', 0, 1, 0.005), C.el(0, 'stream', 'Stream distance', 0, 4), C.el(0, 'rim', 'Edge light', 0, 1), C.el(0, 'brightness', 'Brightness', 0, 5),
      C.num('effects.chroma', 'Chromatic edge', 0, 1, 0.005), C.int('elements.0.spin', 'Turns per loop', -6, 6, { when: onMotion }),
    ],
  },
  {
    id: 'ember-vortex',
    name: 'Ember Vortex',
    tags: ['moodboard', 'space'],
    pro: true,
    state: {
      gradient: { stops: stops([[0, '#000000'], [0.1, '#050101'], [0.2, '#3d0804'], [0.3, '#1c0302'], [0.5, '#030000'], [1, '#000000']]) },
      shape: { mode: 'radial', cx: 0.485, cy: 0.49, zoom: 1, wrap: 'clamp' },
      distort: { warp: 0, liquid: 0 },
      // Six comet rings of fire around one center, each spiraling inward as its trail fades.
      elements: [0, 1, 2, 3, 4, 5].map((i) => ({
        type: 'halo', x: 0.485, y: 0.49, size: [0.22, 0.18, 0.245, 0.155, 0.205, 0.13][i], squash: [0.95, 0.9, 0.97, 0.92, 0.93, 0.96][i],
        tilt: [0, 20, -15, 40, -30, 10][i], head: [20, 140, 260, 80, 200, 320][i], direction: 1,
        trail: 0.75, lead: 0.05, width: 0.003, spread: 0.3, glow: 1.25, brightness: 1.35, tailLevel: 0.6, drift: [-0.5, -0.42, -0.55, -0.35, -0.48, -0.3][i], outward: 0.4,
        color: i === 5 ? '#f4e6ff' : '#fff0c2', glowColor: i === 3 ? '#ffb43c' : '#ff6414', tailColor: '#a3140a', spin: 1,
      })),
      effects: { grain: 0.08, glow: 0.35, glowThreshold: 0.4, vignette: 0.3 },
      anim: { duration: 14, evolve: 0, drift: 0 },
    },
    controls: [
      { kind: 'color', paths: [0, 1, 2, 3, 4, 5].map((i) => `elements.${i}.color`), label: 'Core' },
      { kind: 'color', paths: [0, 1, 2, 4, 5].map((i) => `elements.${i}.glowColor`), label: 'Flame' },
      C.elColor(3, 'glowColor', 'Gold ring'),
      { kind: 'color', paths: [0, 1, 2, 3, 4, 5].map((i) => `elements.${i}.tailColor`), label: 'Embers' },
      C.stops([2, 3], 'Red haze'),
      C.el(2, 'size', 'Outer ring', 0.05, 0.5, 0.001), C.el(0, 'spread', 'Trail spread', 0, 1.5, 0.005), C.el(0, 'brightness', 'Brightness', 0, 5),
      C.num('effects.glow', 'Glow', 0, 2),
    ],
  },
  {
    id: 'blue-moon',
    name: 'Blue Moon',
    tags: ['space'],
    pro: true,
    state: {
      gradient: { stops: stops([[0, '#02080b'], [1, '#000000']]) },
      shape: { mode: 'radial', cx: 0.5, cy: 0.5, zoom: 1.3, wrap: 'clamp' },
      distort: { warp: 0, liquid: 0, blur: 0.2 },
      elements: [
        { type: 'sun', style: 'ring', x: 0.5, y: 0.51, size: 0.34, glowColor: '#062a33', rimColor: '#0c4652', glow: 0.3, glowSize: 0.09, rim: 0.2, rimWidth: 0.06, arc: 1, softness: 0.05 },
        // One broad band, tilted, so the moon is ice-white on one side and deep blue on the other; it drifts as the surface turns.
        {
          type: 'planet', x: 0.5, y: 0.51, size: 0.22, style: 'swirl', scale: 0.1, swirl: 0.5, lightAngle: -135, lightSide: 0.2, rim: 0.3, atmosphere: 0.35,
          gloss: 0, tilt: -40, flow: 1, spin: 1, seed: 4, color: '#d8fbff', shadowColor: '#2458e0', rimColor: '#48c8ff',
        },
      ],
      effects: { grain: 0.12, glow: 0.5, glowThreshold: 0.5, vignette: 0.2 },
      anim: { duration: 20, evolve: 0, drift: 0 },
    },
    controls: [
      C.elColor(1, 'color', 'Ice'), C.elColor(1, 'shadowColor', 'Deep blue'), C.elColor(1, 'rimColor', 'Edge glow'), C.elColor(0, 'rimColor', 'Halo ring'), C.stop(0, 'Background'),
      C.el(1, 'size', 'Moon size', 0.05, 0.6, 0.001), C.el(0, 'size', 'Ring size', 0.05, 0.8, 0.001), C.el(1, 'swirl', 'Swirl', 0, 3), C.int('elements.1.seed', 'Pattern', 0, 99),
      C.el(1, 'atmosphere', 'Atmosphere', 0, 1), C.num('distort.blur', 'Softness', 0, 1, 0.005), C.int('elements.1.spin', 'Turns per loop', -6, 6, { when: onMotion }),
    ],
  },
  {
    id: 'prism-streaks',
    name: 'Prism Streaks',
    tags: ['chromatic', 'light'],
    pro: true,
    state: {
      gradient: { stops: stops([[0, '#02050f'], [0.6, '#010208'], [1, '#000000']]) },
      shape: { mode: 'radial', cx: 0.5, cy: 0.5, zoom: 1.4, wrap: 'clamp' },
      distort: { warp: 0, liquid: 0 },
      // Sharp blades of prism light reaching out from a dark center line, steeper toward the right.
      elements: [{
        type: 'streaks', x: 0.5, y: 0.45, size: 0.92, count: 22, length: 0.46, width: 0.038, angle: 10, fan: 20, jitter: 10, bend: 0.1,
        sharpness: 0.7, dispersion: 1, haze: 0.3, brightness: 3, depth: 0.7, speed: 1, travel: 0.5, gap: 0.02, shimmer: 0.25, seed: 13,
        color: '#fff4e6', glowColor: '#2a6bff', accent: '#ffa23f',
      }],
      effects: { grain: 0.1, glow: 0.5, glowThreshold: 0.5, vignette: 0.35 },
      anim: { duration: 16, evolve: 0, drift: 0 },
    },
    controls: [
      C.elColor(0, 'glowColor', 'Blue'), C.elColor(0, 'color', 'Core'), C.elColor(0, 'accent', 'Prism edge'), C.stops([0, 1], 'Background'),
      C.el(0, 'angle', 'Angle', -60, 60, 0.5, { unit: '°' }), C.el(0, 'fan', 'Fan', -60, 60, 0.5, { unit: '°' }), C.int('elements.0.count', 'Amount', 1, 48),
      C.el(0, 'length', 'Length', 0.05, 1.2, 0.005), C.el(0, 'width', 'Thickness', 0.003, 0.12, 0.001), C.el(0, 'sharpness', 'Sharpness', 0, 1),
      C.el(0, 'dispersion', 'Prism split', 0, 1), C.el(0, 'depth', 'Focus depth', 0, 1), C.el(0, 'brightness', 'Brightness', 0, 5),
      C.int('elements.0.seed', 'Pattern', 0, 99), C.int('elements.0.speed', 'Passes per loop', 0, 6, { when: onMotion }),
    ],
  },

  // ---- Chromatic: prism light, chrome and lit spheres (the user's chromatic references)
  {
    id: 'marble-planet',
    name: 'Marble Planet',
    tags: ['space'],
    pro: true,
    state: {
      gradient: { stops: stops([[0, '#101428'], [1, '#05060d']]) },
      shape: { mode: 'radial', cx: 0.5, cy: 0.5, zoom: 1.6 },
      distort: { warp: 0, liquid: 0 },
      elements: [{ type: 'planet', x: 0.49, y: 0.5, size: 0.27, style: 'swirl', scale: 0.6, swirl: 1, lightAngle: -120, lightSide: 0.12, rim: 1.2, atmosphere: 0, gloss: 0.25, tilt: -8, flow: 1, spin: 1, seed: 4, color: '#e2ebf3', shadowColor: '#1d1f17', rimColor: '#f6efe6' }],
      effects: { grain: 0.22, grainSize: 1.4, glow: 0.2, glowThreshold: 0.6, chroma: 0.6, vignette: 0.2 },
      anim: { evolve: 0, drift: 0 },
    },
    controls: [C.elColor(0, 'color', 'Light marble'), C.elColor(0, 'shadowColor', 'Dark marble'), C.elColor(0, 'rimColor', 'Rim'), C.stop(0, 'Background'), C.el(0, 'size', 'Size', 0.05, 0.8, 0.001), C.el(0, 'swirl', 'Swirl', 0, 3), C.el(0, 'scale', 'Bands', 0.2, 4), C.el(0, 'rim', 'Rim light', 0, 3), C.num('effects.chroma', 'Chromatic edge', 0, 1, 0.005), C.int('elements.0.spin', 'Spin', -6, 6, { when: onMotion })],
  },
  {
    id: 'smoke-contour',
    name: 'Smoke Contour',
    tags: ['moodboard'],
    pro: true,
    state: {
      gradient: { space: 'oklab', stops: stops([[0, '#8a8a8a'], [0.2, '#6a6a6a'], [0.3, '#a8a8a8'], [0.335, '#0a0a0a'], [0.37, '#2e2e2e'], [0.48, '#101010'], [0.62, '#030303'], [1, '#000000']]) },
      shape: { mode: 'radial', cx: 0.5, cy: 0.48, zoom: 0.85, wrap: 'clamp' },
      distort: { warp: 0.14, warpScale: 0.6, warpDetail: 1, liquid: 0.08, seed: 12 },
      patterns: [{ type: 'contours', color: '#ffffff', blend: 'screen', opacity: 0.05, scale: 44, weight: 0.01, fade: 0.8 }],
      effects: { grain: 0.05, soft: 0.2, glow: 0.2, glowThreshold: 0.5, vignette: 0.4 },
      anim: { evolve: 1, drift: 0.1 },
    },
    controls: [C.stops([0, 1, 2], 'Smoke'), C.stop(3, 'Outline'), C.num('shape.zoom', 'Size', 0.2, 3), ctl.warp, ctl.liquid, C.num('patterns.0.opacity', 'Contour lines', 0, 1), C.int('distort.seed', 'Seed', 0, 999), ctl.soft],
  },
  {
    id: 'dot-sphere',
    name: 'Dot Sphere',
    tags: ['space'],
    pro: true,
    state: {
      gradient: { stops: stops([[0, '#000000'], [1, '#020202']]) },
      shape: { mode: 'radial', zoom: 1.5 },
      distort: { warp: 0, liquid: 0 },
      elements: [{ type: 'planet', x: 0.5, y: 0.5, size: 0.27, style: 'dots', scale: 4.5, dotSize: 0.3, swirl: 0, wobble: 0.9, lightAngle: 150, lightSide: 0.95, rim: 0.3, atmosphere: 0, gloss: 0, tilt: 10, flow: 1, spin: 1, seed: 6, color: '#7c848f', shadowColor: '#000000', rimColor: '#8d9aac' }],
      effects: { grain: 0.04, glow: 0.2, glowThreshold: 0.5, vignette: 0.2 },
      anim: { evolve: 0, drift: 0 },
    },
    controls: [C.elColor(0, 'color', 'Dots'), C.elColor(0, 'rimColor', 'Rim'), C.el(0, 'size', 'Size', 0.05, 0.8, 0.001), C.el(0, 'scale', 'Dot rows', 0.2, 6), C.el(0, 'dotSize', 'Dot size', 0, 1), C.el(0, 'wobble', 'Wobble', 0, 2), C.el(0, 'lightAngle', 'Light direction', -180, 180, 1, { unit: '°' }), C.int('elements.0.flow', 'Wobble motion', 0, 6, { when: onMotion }), C.int('elements.0.spin', 'Spin', -6, 6, { when: onMotion })],
  },
  {
    id: 'blue-ring-smear',
    name: 'Frosted Ring',
    tags: ['glass', 'rings'],
    pro: true,
    state: {
      gradient: { stops: stops([[0, '#051224'], [1, '#01060d']]) },
      shape: { mode: 'radial', cx: 0.5, cy: 0.5, zoom: 1.4 },
      distort: { warp: 0, liquid: 0 },
      // A dim ring of light with two bright spots, top and bottom, seen through fluted glass.
      elements: [
        { type: 'sun', style: 'ring', x: 0.5, y: 0.5, size: 0.215, glowSize: 0.2, glow: 0.16, rim: 0.5, rimWidth: 0.075, arc: 1, rimAngle: -90, focus: 0.6, softness: 0.15, color: '#d8f2ff', glowColor: '#12476e', rimColor: '#5fb2e0' },
        { type: 'sun', style: 'sun', x: 0.468, y: 0.29, size: 0.02, glowSize: 1.8, glow: 0.85, softness: 0.8, rim: 0, color: '#e6f8ff', glowColor: '#8fd2f2', rimColor: '#e6f8ff' },
        { type: 'sun', style: 'sun', x: 0.482, y: 0.708, size: 0.02, glowSize: 1.8, glow: 0.72, softness: 0.8, rim: 0, color: '#e6f8ff', glowColor: '#8fd2f2', rimColor: '#e6f8ff' },
      ],
      glass: { style: 'ribs', strength: 2.4, count: 34, angle: 0, curve: 1.2, irregular: 1, light: 0.03, shadow: 0.03, frost: 0.3, drift: 1 },
      effects: { grain: 0.12, glow: 0.4, glowThreshold: 0.45, soft: 0.25, vignette: 0.45 },
      anim: { evolve: 0, drift: 0 },
    },
    controls: [
      C.elColor(0, 'rimColor', 'Ring'), { kind: 'color', paths: ['elements.1.glowColor', 'elements.2.glowColor'], label: 'Light spots' }, C.stop(0, 'Background'),
      C.el(0, 'size', 'Ring size', 0.05, 0.6, 0.001), C.el(0, 'rim', 'Ring brightness', 0, 3), C.el(1, 'glow', 'Top spot', 0, 3), C.el(2, 'glow', 'Bottom spot', 0, 3),
      C.num('glass.strength', 'Smear', 0, 4), C.int('glass.count', 'Streaks', 4, 80), C.num('glass.frost', 'Frost', 0, 1), C.int('glass.drift', 'Drift', -4, 4, { when: onMotion }),
    ],
  },
  {
    id: 'sliced-moon',
    name: 'Sliced Moon',
    tags: ['space'],
    pro: true,
    state: {
      gradient: { stops: stops([[0, '#000000'], [1, '#030307']]) },
      shape: { mode: 'radial', zoom: 1.5 },
      distort: { warp: 0, liquid: 0 },
      elements: [{ type: 'planet', x: 0.5, y: 0.5, size: 0.24, style: 'plain', scale: 1, swirl: 0, lightAngle: 90, lightSide: 1.4, rim: 0.12, atmosphere: 0.04, gloss: 0, gap: 0.025, gapPos: 0.42, tilt: 0, flow: 1, spin: 1, seed: 2, color: '#9d94ff', shadowColor: '#07060e', rimColor: '#6d5dff' }],
      effects: { grain: 0.12, glow: 0.15, glowThreshold: 0.6, vignette: 0.3 },
      anim: { evolve: 0, drift: 0 },
    },
    controls: [C.elColor(0, 'color', 'Moonlight'), C.elColor(0, 'rimColor', 'Rim'), C.el(0, 'size', 'Size', 0.05, 0.8, 0.001), C.el(0, 'lightSide', 'Crescent', 0, 1.6), C.el(0, 'lightAngle', 'Light direction', -180, 180, 1, { unit: '°' }), C.el(0, 'gap', 'Slice', 0, 0.5, 0.005), C.el(0, 'gapPos', 'Slice position', -0.95, 0.95, 0.005), C.el(0, 'atmosphere', 'Atmosphere', 0, 3)],
  },
  {
    id: 'chromatic-eclipse',
    name: 'Chromatic Eclipse',
    tags: ['chromatic', 'gradient', 'rings'],
    pro: true,
    state: {
      gradient: { space: 'oklab', stops: stops([[0, '#000000'], [0.6, '#000000'], [0.7, '#1c0a52'], [0.8, '#3a24e0'], [0.87, '#2a86ff'], [0.93, '#46dcff'], [0.985, '#ffffff'], [1, '#ffffff']]) },
      shape: { mode: 'radial', cx: 0.5, cy: 0.52, zoom: 0.5, wrap: 'clamp', focalX: 0, focalY: -0.85 },
      distort: { warp: 0, liquid: 0 },
      elements: [{ type: 'sun', style: 'sun', x: 0.5, y: 0.47, size: 0.115, glowSize: 0.05, glow: 1.4, rim: 1, rimWidth: 0.03, arc: 0.35, rimAngle: 90, focus: 1, softness: 0.012, color: '#fffbea', glowColor: '#ff4a00', rimColor: '#ff8a1a' }],
      effects: { grain: 0.03, soft: 0.15, glow: 0, chroma: 0.5, vignette: 0 },
      anim: { evolve: 0, drift: 0 },
    },
    controls: [C.stops([6, 7], 'Paper'), C.stop(5, 'Cyan'), C.stop(4, 'Blue'), C.stop(3, 'Violet'), C.elColor(0, 'color', 'Core'), C.elColor(0, 'glowColor', 'Core glow'), C.num('shape.focalY', 'Offset', -0.95, 0.95, 0.005), C.num('shape.zoom', 'Size', 0.1, 3), C.el(0, 'size', 'Core size', 0.02, 0.5, 0.001)],
  },
  {
    id: 'chrome-ribbons',
    name: 'Chrome Ribbons',
    tags: ['chromatic', 'light'],
    pro: true,
    state: {
      gradient: { space: 'oklab', stops: stops([[0, '#000000'], [0.3, '#08080a'], [0.55, '#34363e'], [0.68, '#7c8292'], [0.75, '#ffb676'], [0.79, '#ffffff'], [0.82, '#8ab8ff'], [0.86, '#3a3e4a'], [0.93, '#060608'], [1, '#000000']]) },
      shape: { mode: 'radial', cx: 1.35, cy: 1.1, zoom: 1.2, wrap: 'mirror', repeat: 4.5 },
      distort: { warp: 0.04, warpScale: 0.5, warpDetail: 2, liquid: 0 },
      effects: { grain: 0.04, glow: 0.4, glowThreshold: 0.55, chroma: 0.9, vignette: 0.2 },
      anim: { evolve: 0, drift: 0, cycle: 1 },
    },
    controls: [C.stop(5, 'Highlight'), C.stop(4, 'Warm edge'), C.stop(6, 'Cool edge'), C.num('shape.repeat', 'Ribbons', 1, 12, 0.1), C.num('effects.chroma', 'Chromatic edge', 0, 1, 0.005), ctl.cx, ctl.cy, ctl.warp, C.num('anim.cycle', 'Flow', -4, 4, 1, { when: onMotion, integer: true })],
  },
  {
    id: 'liquid-prism',
    name: 'Liquid Prism',
    tags: ['chromatic', 'light'],
    pro: true,
    state: {
      gradient: { space: 'oklab', stops: stops([[0, '#000000'], [0.2, '#07070a'], [0.34, '#2a2e3a'], [0.44, '#7a8090'], [0.475, '#ffa050'], [0.49, '#fff4e0'], [0.5, '#ffffff'], [0.51, '#9ad6ff'], [0.525, '#6a5aff'], [0.56, '#2a2c38'], [0.68, '#08080b'], [1, '#000000']]) },
      shape: { mode: 'noise', zoom: 1, noiseScale: 0.6, noiseDetail: 2, wrap: 'mirror', repeat: 3 },
      distort: { warp: 0.45, warpScale: 0.45, warpDetail: 2, liquid: 0.8, flow: 0.4, warpStretch: 0.6, warpStretchAngle: 70, seed: 17 },
      effects: { grain: 0.04, glow: 0.5, glowThreshold: 0.5, chroma: 0.7, vignette: 0.2 },
      anim: { evolve: 1, drift: 0.2 },
    },
    controls: [C.stop(5, 'Highlight'), C.stop(4, 'Warm edge'), C.stop(7, 'Cool edge'), C.num('shape.repeat', 'Folds', 1, 8, 0.1), C.num('effects.chroma', 'Chromatic edge', 0, 1, 0.005), ctl.warp, ctl.liquid, C.int('distort.seed', 'Seed', 0, 999)],
  },
  {
    id: 'prism-leak',
    name: 'Prism Leak',
    tags: ['chromatic', 'light'],
    pro: true,
    state: {
      gradient: { space: 'oklab', stops: stops([[0, '#23262a'], [0.38, '#23262a'], [0.43, '#1c2c8a'], [0.46, '#2a60ff'], [0.49, '#48dcff'], [0.51, '#eaffda'], [0.53, '#ffd24a'], [0.56, '#ff7a1a'], [0.6, '#3a2418'], [0.66, '#262724'], [1, '#262724']]) },
      shape: { mode: 'linear', angle: 45, cx: 0.55, cy: 0.55, zoom: 0.9, wrap: 'clamp' },
      distort: { warp: 0.05, warpScale: 0.5, warpDetail: 1, liquid: 0 },
      effects: { grain: 0.18, soft: 0.5, glow: 0.3, glowThreshold: 0.5, vignette: 0.6, vignetteSoft: 0.3 },
      anim: { evolve: 1, drift: 0.1 },
    },
    controls: [C.stops([0, 1, 10], 'Background'), C.stop(4, 'Cyan'), C.stop(6, 'Yellow'), C.stop(7, 'Orange'), C.num('shape.angle', 'Angle', 0, 360, 1, { unit: '°' }), C.num('shape.zoom', 'Width', 0.2, 4), ctl.cx, ctl.cy, ctl.soft, ctl.grain],
  },
  {
    id: 'diamond-eclipse',
    name: 'Diamond Eclipse',
    tags: ['space', 'rings'],
    pro: true,
    state: {
      gradient: { stops: stops([[0, '#050912'], [1, '#010204']]) },
      shape: { mode: 'radial', cx: 0.4, cy: 0.52, zoom: 1.4 },
      distort: { warp: 0, liquid: 0 },
      elements: [
        { type: 'sun', style: 'eclipse', x: 0.7, y: 0.5, size: 0.3, glowSize: 0.05, glow: 0.1, rim: 0.6, rimWidth: 0.006, arc: 0.28, rimAngle: 180, flare: 1.2, focus: 1, softness: 0.002, streak: 1.2, streakLength: 0.3, pulse: 0.04, color: '#010203', glowColor: '#3a4f86', rimColor: '#ffffff' },
      ],
      effects: { grain: 0.08, glow: 0.6, glowThreshold: 0.45, glowRadius: 0.6, vignette: 0.3 },
      anim: { evolve: 0, drift: 0 },
    },
    controls: [C.elColor(0, 'rimColor', 'Light'), C.elColor(0, 'glowColor', 'Streak'), C.el(0, 'streak', 'Lens streak', 0, 3), C.el(0, 'streakLength', 'Streak length', 0.02, 1.5, 0.005), C.el(0, 'flare', 'Flare', 0, 3), C.el(0, 'arc', 'Lit arc', 0.02, 1, 0.005), C.el(0, 'size', 'Moon size', 0.05, 0.8, 0.001), C.el(0, 'x', 'Moon X', -0.5, 1.5, 0.001)],
  },
  {
    id: 'rainbow-flame',
    name: 'Rainbow Flame',
    tags: ['chromatic', 'light'],
    pro: true,
    state: {
      gradient: { stops: stops([[0, '#000000'], [1, '#000000']]) },
      shape: { mode: 'linear', angle: 90 },
      distort: { warp: 0, liquid: 0 },
      elements: [
        { type: 'line', points: [[0.02, 0.7], [0.3, 0.58], [0.6, 0.38], [0.8, 0.2], [0.96, 0.08]], size: 0.002, core: 0, glow: 0.004, rimWidth: 0.004, haze: 0.045, hazeSide: -1, hazeFalloff: 3, reach: 0.9, peak: 0.6, fadeIn: 0.4, fadeOut: 0.5, intensity: 1.2, rimAmount: 0, hazeAmount: 1.5, rainbow: 1, sway: 0.01, swaySpeed: 1, color: '#ffffff', rimColor: '#8fb6ff', hazeColor: '#ff3a1a' },
        { type: 'line', points: [[0.2, 0.88], [0.45, 0.8], [0.66, 0.6], [0.8, 0.4], [0.9, 0.24]], size: 0.05, core: 2.2, glow: 0.004, rimWidth: 0.008, haze: 0.02, hazeSide: 1, hazeFalloff: 2.5, reach: 0.4, peak: 0.52, fadeIn: 0.2, fadeOut: 0.22, intensity: 1.3, rimAmount: 1.2, hazeAmount: 0.3, color: '#fff6c8', rimColor: '#ffb020', hazeColor: '#ff5a0a' },
      ],
      effects: { grain: 0.03, glow: 0.25, glowThreshold: 0.6, vignette: 0.1 },
      anim: { evolve: 0, drift: 0 },
    },
    controls: [C.elColor(1, 'color', 'Flame core'), C.elColor(1, 'rimColor', 'Flame edge'), C.el(0, 'hazeAmount', 'Rainbow', 0, 3), C.el(0, 'haze', 'Rainbow width', 0.005, 0.3, 0.001), C.el(1, 'size', 'Flame width', 0.005, 0.1, 0.0005), C.el(1, 'intensity', 'Flame brightness', 0, 4), C.num('effects.glow', 'Glow', 0, 2)],
  },

  // ---- Sun & space
  {
    id: 'comet-light',
    name: 'Comet Light',
    tags: ['space', 'moodboard'],
    pro: true,
    state: {
      gradient: { stops: stops([[0, '#000000'], [1, '#020306']]) },
      shape: { mode: 'linear', angle: 90, wrap: 'clamp' },
      distort: { warp: 0, liquid: 0 },
      elements: [{
        type: 'line', points: [[-0.03, 0.05], [0.25, 0.14], [0.42, 0.3], [0.41, 0.44], [0.165, 0.573], [0.4, 0.628], [0.7, 0.7], [1.05, 0.815]],
        size: 0.004, core: 0.3, glow: 0.01, rimWidth: 0.007, haze: 0.2, hazeSide: 1, hazeFalloff: 1.6, reach: 0.4,
        peak: 0.5, fadeIn: 0.08, fadeOut: 1.6, intensity: 1.2, rimAmount: 0.9, hazeAmount: 1.3,
        color: '#fff8f0', rimColor: '#ff7a3a', hazeColor: '#5f9fe6', sway: 0.015, swaySpeed: 1, peakSwing: 0.04,
      }],
      effects: { grain: 0.35, grainSize: 1, glow: 0.25, glowThreshold: 0.6, vignette: 0 },
      anim: { evolve: 0, drift: 0 },
    },
    controls: [
      C.elColor(0, 'color', 'Core'), C.elColor(0, 'rimColor', 'Rim'), C.elColor(0, 'hazeColor', 'Haze'),
      C.el(0, 'intensity', 'Intensity', 0, 4), C.el(0, 'hazeAmount', 'Haze', 0, 3), C.el(0, 'haze', 'Haze spread', 0.01, 1, 0.005),
      C.el(0, 'rimAmount', 'Rim', 0, 3), C.el(0, 'peak', 'Brightest point', -0.2, 1.2, 0.005), C.el(0, 'fadeIn', 'Fade before', 0.01, 2),
      C.el(0, 'fadeOut', 'Fade after', 0.01, 2), C.el(0, 'x', 'Move X', -1, 1, 0.001), C.el(0, 'y', 'Move Y', -1, 1, 0.001),
      C.seg('elements.0.hazeSide', 'Haze side', [{ value: 1, label: 'Side A' }, { value: -1, label: 'Side B' }]),
      C.el(0, 'sway', 'Sway', 0, 0.2, 0.001, { when: onMotion }), ctl.grain,
    ],
  },
  {
    id: 'eclipse',
    name: 'Eclipse',
    tags: ['space', 'moodboard', 'rings'],
    pro: true,
    state: {
      gradient: { stops: stops([[0, '#000000'], [1, '#050202']]) },
      shape: { mode: 'linear', angle: 90, wrap: 'clamp' },
      distort: { warp: 0, liquid: 0 },
      elements: [{
        type: 'sun', style: 'eclipse', x: 0.5, y: 0.47, size: 0.28, glowSize: 0.2, glow: 1.1, rim: 1.2, rimWidth: 0.05, arc: 0.3,
        rimAngle: -90, flare: 0.4, focus: 0.75, softness: 0.004, color: '#030202', glowColor: '#ff3c10', rimColor: '#ffe2d0', pulse: 0.03,
      }],
      effects: { grain: 0.15, glow: 0.3, glowThreshold: 0.6, vignette: 0.45 },
      anim: { evolve: 0, drift: 0 },
    },
    controls: [
      C.elColor(0, 'glowColor', 'Corona'), C.elColor(0, 'rimColor', 'Bright arc'), C.elColor(0, 'color', 'Moon'),
      C.el(0, 'size', 'Size', 0.05, 0.6, 0.001), C.el(0, 'x', 'Position X', 0, 1, 0.001), C.el(0, 'y', 'Position Y', 0, 1, 0.001),
      C.el(0, 'glow', 'Corona', 0, 3), C.el(0, 'glowSize', 'Corona size', 0.02, 2), C.el(0, 'arc', 'Bright arc', 0.02, 1),
      C.el(0, 'rimAngle', 'Arc angle', -180, 180, 1, { unit: '°' }), C.el(0, 'flare', 'Flare', 0, 3), ctl.grain,
    ],
  },
  {
    id: 'black-hole',
    name: 'Black Hole',
    tags: ['space', 'rings'],
    state: {
      gradient: { stops: stops([[0, '#000000'], [1, '#000000']]) },
      shape: { mode: 'linear', wrap: 'clamp' },
      distort: { warp: 0, liquid: 0 },
      elements: [{ type: 'blackhole', x: 0.5, y: 0.5, size: 0.1, tilt: 0.04, extent: 5.5, ring: 2.3, brightness: 1.1, heat: 0.85, streaks: 8, doppler: 0.15, photon: 0.8, spin: 1 }],
      effects: { grain: 0.03, glow: 0.3, glowThreshold: 0.5, vignette: 0 },
      anim: { evolve: 0, drift: 0 },
    },
    controls: [
      C.elColor(0, 'color', 'Hot'), C.elColor(0, 'midColor', 'Disk'), C.elColor(0, 'coolColor', 'Cool'),
      C.el(0, 'size', 'Size', 0.02, 0.4, 0.001), C.el(0, 'brightness', 'Brightness', 0, 4), C.el(0, 'tilt', 'Disk tilt', 0.005, 0.4, 0.001),
      C.el(0, 'extent', 'Disk length', 1.8, 12), C.el(0, 'ring', 'Ring size', 1.3, 4), C.el(0, 'streaks', 'Streaks', 0, 30, 0.1),
      C.el(0, 'angle', 'Angle', -180, 180, 0.5, { unit: '°' }), C.el(0, 'doppler', 'Doppler', -1, 1),
    ],
  },
  {
    id: 'red-giant',
    name: 'Red Giant',
    tags: ['space'],
    state: {
      gradient: { stops: stops([[0, '#2a0806'], [0.5, '#0e0303'], [1, '#050101']]) },
      shape: { mode: 'radial', cx: 0.5, cy: 0.46, zoom: 1.4, wrap: 'clamp' },
      distort: { warp: 0.05, liquid: 0 },
      elements: [{
        type: 'sun', style: 'sun', x: 0.5, y: 0.46, size: 0.2, color: '#ff7a44', glowColor: '#ff3814', rimColor: '#ffc890',
        glow: 1.1, glowSize: 0.55, rim: 0.5, rimWidth: 0.02, softness: 0.004, rays: 28, raysAmount: 0.07, spin: 1, pulse: 0.04,
      }],
      effects: { grain: 0.3, grainSize: 1.2, glow: 0.4, glowThreshold: 0.5, vignette: 0.4 },
      anim: { evolve: 0, drift: 0 },
    },
    controls: [
      C.elColor(0, 'color', 'Sun'), C.elColor(0, 'glowColor', 'Glow'), C.stop(0, 'Sky'),
      C.el(0, 'size', 'Size', 0.03, 0.6, 0.001), C.el(0, 'x', 'Position X', 0, 1, 0.001), C.el(0, 'y', 'Position Y', 0, 1, 0.001),
      C.el(0, 'glow', 'Glow', 0, 3), C.el(0, 'glowSize', 'Glow size', 0.02, 2), C.int('elements.0.rays', 'Ray count', 0, 48), C.el(0, 'raysAmount', 'Rays', 0, 2), ctl.grain,
    ],
  },
  {
    id: 'ring-of-fire',
    name: 'Ring of Fire',
    tags: ['space', 'rings'],
    state: {
      gradient: { stops: stops([[0, '#0b0a16'], [0.6, '#030308'], [1, '#000000']]) },
      shape: { mode: 'radial', cx: 0.5, cy: 0.5, zoom: 1.5, wrap: 'clamp' },
      distort: { warp: 0, liquid: 0 },
      elements: [{
        type: 'sun', style: 'ring', x: 0.5, y: 0.5, size: 0.26, glowColor: '#ff5a14', rimColor: '#ffe6c0',
        glow: 0.9, glowSize: 0.14, rim: 1.5, rimWidth: 0.008, arc: 0.45, rimAngle: -120, focus: 0.35, flare: 0.3, spin: 1, pulse: 0.05,
      }],
      effects: { grain: 0.12, glow: 0.5, glowThreshold: 0.45, vignette: 0.3 },
      anim: { evolve: 0, drift: 0 },
    },
    controls: [
      C.elColor(0, 'rimColor', 'Ring'), C.elColor(0, 'glowColor', 'Glow'), C.stop(0, 'Background'),
      C.el(0, 'size', 'Size', 0.03, 0.7, 0.001), C.el(0, 'rim', 'Ring brightness', 0, 3), C.el(0, 'rimWidth', 'Ring width', 0.002, 0.2, 0.001),
      C.el(0, 'glow', 'Glow', 0, 3), C.el(0, 'arc', 'Bright arc', 0.02, 1), C.el(0, 'flare', 'Flare', 0, 3),
      C.int('elements.0.spin', 'Spin', -6, 6, { when: onMotion }),
    ],
  },
  {
    id: 'sunset-mirror',
    name: 'Sunset Mirror',
    tags: ['gradient', 'horizon'],
    state: {
      gradient: { space: 'oklch', stops: stops([[0, '#14082e'], [0.35, '#5a1f5c'], [0.62, '#e0485a'], [0.82, '#ff9a4a'], [1, '#ffd98a']]) },
      shape: { mode: 'linear', angle: 90, zoom: 0.62, cy: 0.31, wrap: 'clamp' },
      distort: { warp: 0.03, liquid: 0, waves: 0.03, wavesFreq: 7, wavesAngle: 90, mirror: 'down', mirrorPos: 0.62, mirrorStretch: 1.5 },
      elements: [{ type: 'sun', style: 'sun', x: 0.5, y: 0.56, size: 0.11, color: '#fff2cc', glowColor: '#ff7a3a', rimColor: '#ffe0a0', glow: 1.1, glowSize: 0.7, rim: 0.3, softness: 0.004, floatY: 0.02, floatSpeed: 1 }],
      effects: { grain: 0.15, glow: 0.35, glowThreshold: 0.55, vignette: 0.3 },
      anim: { wavesSpeed: 2, evolve: 0, drift: 0 },
    },
    controls: [
      C.elColor(0, 'color', 'Sun'), C.elColor(0, 'glowColor', 'Sun glow'), C.stop(0, 'Night sky'), C.stop(2, 'Dusk'), C.stop(4, 'Horizon'),
      C.num('distort.mirrorPos', 'Water line', 0.2, 0.95, 0.001), C.num('distort.mirrorStretch', 'Reflection depth', 0.3, 3),
      C.el(0, 'y', 'Sun height', 0, 1, 0.001), C.el(0, 'size', 'Sun size', 0.02, 0.5, 0.001), C.num('distort.waves', 'Water ripples', 0, 0.3, 0.005),
    ],
  },

  // ---- Bubbles (Apple-style bowls, glossy spheres, soap bubbles)
  {
    id: 'apple-silver',
    name: 'Apple Silver',
    tags: ['bubbles', 'moodboard'],
    pro: true,
    state: {
      gradient: { stops: stops([[0, '#7d878f'], [1, '#d7dce0']]) },
      shape: { mode: 'linear', angle: 90, wrap: 'clamp' },
      distort: { warp: 0, liquid: 0, mirror: 'down', mirrorPos: 0.5, mirrorStretch: 1, blur: 0.04 },
      elements: [{
        type: 'bubble', style: 'bowl', x: 0.5, y: 0.265, size: 0.205, lightAngle: -90, ball: 0.76, ballY: 0.5, ballShadow: 0.95, highlight: 0.9,
        surround: 0.34, wing: 0.75, wingWidth: 0.4, rimLight: 0.85, shade: 0.8, softness: 0.05, color: '#f2f4f5', shadowColor: '#26343c', floatY: 0.012,
      }],
      effects: { grain: 0.02, glow: 0, vignette: 0 },
      anim: { evolve: 0, drift: 0 },
    },
    controls: [
      C.elColor(0, 'color', 'Light'), C.elColor(0, 'shadowColor', 'Shadow'),
      C.el(0, 'size', 'Bowl size', 0.05, 0.6, 0.001), C.el(0, 'y', 'Bowl height', -0.2, 0.6, 0.001), C.el(0, 'ball', 'Ball size', 0.05, 1.2),
      C.el(0, 'ballY', 'Ball position', -1, 1.2), C.el(0, 'ballShadow', 'Ball shadow', 0, 1), C.el(0, 'wingWidth', 'Lip width', 0, 2),
      C.el(0, 'surround', 'Surround', 0, 1), C.num('distort.mirrorPos', 'Mirror line', 0.2, 0.8, 0.001), ctl.blur,
    ],
  },
  {
    id: 'apple-white',
    name: 'Apple White',
    tags: ['bubbles', 'moodboard'],
    pro: true,
    state: {
      gradient: { stops: stops([[0, '#bbbbbb'], [1, '#eeeeee']]) },
      shape: { mode: 'linear', angle: 90, wrap: 'clamp' },
      distort: { warp: 0, liquid: 0, mirror: 'down', mirrorPos: 0.5, mirrorStretch: 1, blur: 0.08 },
      elements: [{
        type: 'bubble', style: 'bowl', x: 0.5, y: 0.235, size: 0.22, lightAngle: 90, ball: 0.4, ballY: 0.74, ballShadow: 0.75, highlight: 0.4,
        surround: 0.85, wing: 0.35, wingWidth: 0.5, rimLight: -0.75, shade: 1, softness: 0.12, color: '#f8f8f8', shadowColor: '#3c3c3c', floatY: 0.012,
      }],
      effects: { grain: 0.03, glow: 0, vignette: 0 },
      anim: { evolve: 0, drift: 0 },
    },
    controls: [
      C.elColor(0, 'color', 'Light'), C.elColor(0, 'shadowColor', 'Shadow'),
      C.el(0, 'size', 'Bowl size', 0.05, 0.6, 0.001), C.el(0, 'y', 'Bowl height', -0.2, 0.6, 0.001), C.el(0, 'ball', 'Ball size', 0.05, 1.2),
      C.el(0, 'ballY', 'Ball position', -1, 1.2), C.el(0, 'rimLight', 'Crease', -1, 1), C.el(0, 'softness', 'Softness', 0, 1),
      C.num('distort.mirrorPos', 'Mirror line', 0.2, 0.8, 0.001), ctl.blur,
    ],
  },
  {
    id: 'apple-magnify',
    name: 'Bubble Magnifier',
    tags: ['bubbles', 'glass'],
    state: {
      gradient: { stops: stops([[0, '#7d878f'], [1, '#d7dce0']]) },
      shape: { mode: 'linear', angle: 90, wrap: 'clamp' },
      distort: { warp: 0, liquid: 0, mirror: 'down', mirrorPos: 0.5, mirrorStretch: 1, blur: 0.03 },
      elements: [
        {
          type: 'bubble', style: 'bowl', x: 0.5, y: 0.265, size: 0.205, lightAngle: -90, ball: 0.76, ballY: 0.5, ballShadow: 0.9, highlight: 0.9,
          surround: 0.45, wing: 0.7, wingWidth: 0.45, rimLight: 0.85, shade: 0.75, softness: 0.05, color: '#f3f5f7', shadowColor: '#2a3640',
        },
        { type: 'orb', x: 0.5, y: 0.5, size: 0.1, strength: 0.55, curve: 0.3, light: 0.3, shadow: 0.25, rim: 0.6, dispersion: 0.15, floatX: 0.18, floatSpeed: 1 },
      ],
      effects: { grain: 0.02, glow: 0.1, glowThreshold: 0.8, vignette: 0 },
      anim: { evolve: 0, drift: 0 },
    },
    controls: [
      C.head('Magnifier'),
      C.el(1, 'size', 'Lens size', 0.02, 0.5, 0.001), C.el(1, 'strength', 'Magnify', -1, 3), C.el(1, 'x', 'Lens X', 0, 1, 0.001), C.el(1, 'y', 'Lens Y', 0, 1, 0.001),
      C.el(1, 'floatX', 'Glide', 0, 0.4, 0.001, { when: onMotion }), C.el(1, 'dispersion', 'Rainbow edge', 0, 1),
      C.head('Bubbles'),
      C.el(0, 'size', 'Bowl size', 0.05, 0.6, 0.001), C.el(0, 'ball', 'Ball size', 0.05, 1.2), C.elColor(0, 'shadowColor', 'Shadow'), ctl.blur,
    ],
  },
  {
    id: 'glossy-bubbles',
    name: 'Glossy Bubbles',
    tags: ['bubbles'],
    state: {
      gradient: { stops: stops([[0, '#ffd6e8', 0.15, 0.2], [0.35, '#c9b8ff', 0.8, 0.25], [0.7, '#a8e6ff', 0.3, 0.85], [1, '#fff1d6', 0.85, 0.8]]) },
      shape: { mode: 'mesh', meshSoftness: 1.4 },
      distort: { warp: 0.1, liquid: 0, seed: 12 },
      elements: [
        { type: 'bubble', style: 'sphere', x: 0.32, y: 0.56, size: 0.24, lightAngle: -130, shade: 0.55, highlight: 0.7, rimLight: 0.5, softness: 0.02, color: '#ffffff', shadowColor: '#b7a6e0', accent: '#ffd1f0', floatY: 0.03, floatSpeed: 1 },
        { type: 'bubble', style: 'sphere', x: 0.66, y: 0.36, size: 0.14, lightAngle: -130, shade: 0.55, highlight: 0.7, rimLight: 0.5, softness: 0.02, color: '#ffffff', shadowColor: '#a6c8ea', accent: '#d6f3ff', floatX: 0.02, floatY: 0.04, floatSpeed: 1 },
        { type: 'bubble', style: 'sphere', x: 0.78, y: 0.72, size: 0.08, lightAngle: -130, shade: 0.55, highlight: 0.7, rimLight: 0.5, softness: 0.02, color: '#ffffff', shadowColor: '#e6b8cf', accent: '#fff1d6', floatY: 0.05, floatSpeed: 2 },
      ],
      effects: { grain: 0.1, grainBlend: 'softLight', glow: 0.1, vignette: 0 },
      anim: { meshMotion: 0.2, evolve: 1, drift: 0.1 },
    },
    controls: [
      C.el(0, 'size', 'Big bubble', 0.02, 0.6, 0.001), C.el(1, 'size', 'Middle bubble', 0.02, 0.6, 0.001), C.el(2, 'size', 'Small bubble', 0.02, 0.6, 0.001),
      C.el(0, 'lightAngle', 'Light angle', -180, 180, 1, { unit: '°' }), C.el(0, 'shade', 'Shading', 0, 1),
      C.stop(0, 'Pink'), C.stop(1, 'Lilac'), C.stop(2, 'Sky'),
    ],
  },
  {
    id: 'soap-bubbles',
    name: 'Soap Bubbles',
    tags: ['bubbles'],
    state: {
      gradient: { stops: stops([[0, '#12203a'], [0.5, '#0a1224'], [1, '#04070f']]) },
      shape: { mode: 'radial', cx: 0.4, cy: 0.35, zoom: 1.3, wrap: 'clamp' },
      distort: { warp: 0.1, liquid: 0, seed: 5 },
      elements: [
        { type: 'bubble', style: 'soap', x: 0.35, y: 0.5, size: 0.26, lightAngle: -135, highlight: 0.9, rimLight: 1.1, softness: 0.01, color: '#ffffff', accent: '#ffffff', floatY: 0.03, floatSpeed: 1, spin: 1 },
        { type: 'bubble', style: 'soap', x: 0.68, y: 0.32, size: 0.15, lightAngle: -135, highlight: 0.9, rimLight: 1.1, softness: 0.01, color: '#ffffff', accent: '#ffffff', floatX: 0.03, floatY: 0.04, floatSpeed: 1, spin: -1 },
        { type: 'bubble', style: 'soap', x: 0.72, y: 0.72, size: 0.09, lightAngle: -135, highlight: 0.9, rimLight: 1.1, softness: 0.01, color: '#ffffff', accent: '#ffffff', floatY: 0.05, floatSpeed: 2, spin: 1 },
      ],
      effects: { grain: 0.08, glow: 0.3, glowThreshold: 0.6, vignette: 0.3 },
      anim: { evolve: 1, drift: 0.1 },
    },
    controls: [
      C.el(0, 'size', 'Big bubble', 0.02, 0.6, 0.001), C.el(1, 'size', 'Middle bubble', 0.02, 0.6, 0.001), C.el(2, 'size', 'Small bubble', 0.02, 0.6, 0.001),
      C.el(0, 'rimLight', 'Iridescence', 0, 2), C.el(0, 'highlight', 'Highlight', 0, 2), C.stop(0, 'Background glow'), C.stop(2, 'Background'),
    ],
  },

  // ---- Thermal & blurred warps
  {
    id: 'thermal-body',
    name: 'Thermal',
    tags: ['thermal'],
    state: {
      gradient: { space: 'oklab', stops: stops([[0, '#ffffff'], [0.12, '#fff066'], [0.28, '#ff9b00'], [0.45, '#e0301f'], [0.62, '#8f0f8a'], [0.8, '#1c0a6e'], [1, '#000000']]) },
      shape: { mode: 'radial', cx: 0.5, cy: 0.55, zoom: 1.15, wrap: 'clamp' },
      distort: { warp: 0.45, warpScale: 0.9, warpDetail: 3, liquid: 0.35, flow: 0.2, seed: 33, blur: 0.02 },
      effects: { grain: 0.08, glow: 0.2, glowThreshold: 0.6, vignette: 0.2 },
      anim: { evolve: 1, drift: 0.25 },
    },
    controls: [
      C.num('shape.zoom', 'Heat size', 0.2, 3), ctl.cx, ctl.cy, C.num('distort.warp', 'Shape', 0, 1.5), ctl.liquid,
      C.int('shape.bands', 'Heat steps', 0, 32), ctl.blur, C.stop(3, 'Warm'), C.stop(5, 'Cool'),
    ],
  },
  {
    id: 'heat-map',
    name: 'Heat Map',
    tags: ['thermal'],
    state: {
      gradient: { space: 'oklab', stops: stops([[0, '#000030'], [0.17, '#0020ff'], [0.33, '#00d8ff'], [0.5, '#30ff40'], [0.67, '#ffff00'], [0.83, '#ff2400'], [1, '#ffffff']]) },
      shape: { mode: 'noise', noiseScale: 1.1, noiseDetail: 3, wrap: 'clamp', bands: 16, feather: 0.3 },
      distort: { warp: 0.25, warpScale: 1, warpDetail: 2, liquid: 0.1, flow: 0.2, seed: 61 },
      patterns: [layer('contours', { scale: 16, weight: 0.12, opacity: 0.25, blend: 'overlay', color: '#ffffff' })],
      effects: { grain: 0.05, glow: 0.15, vignette: 0.1 },
      anim: { evolve: 1, drift: 0.2 },
    },
    controls: [
      C.num('shape.noiseScale', 'Blob size', 0.2, 6), C.int('shape.bands', 'Heat steps', 0, 32), C.num('shape.feather', 'Step softness', 0, 1),
      ctl.warp, C.num('patterns.0.opacity', 'Isolines', 0, 1), ctl.blur,
    ],
  },
  {
    id: 'infrared',
    name: 'Infrared',
    tags: ['thermal', 'grid'],
    state: {
      gradient: { stops: stops([[0, '#000000', 0.1, 0.1], [0.3, '#2e2e2e', 0.85, 0.2], [0.6, '#8a8a8a', 0.3, 0.8], [0.85, '#dcdcdc', 0.55, 0.45], [1, '#ffffff', 0.62, 0.52]]) },
      shape: { mode: 'mesh', meshSoftness: 1.3 },
      distort: { warp: 0.3, warpScale: 1, warpDetail: 3, liquid: 0.2, seed: 18, blur: 0.03 },
      patterns: [layer('scanlines', { scale: 4, weight: 0.5, opacity: 0.25, blend: 'multiply', color: '#000000' })],
      effects: { grain: 0.25, grainAnimated: true, glow: 0.35, glowThreshold: 0.6, vignette: 0.55, vignetteSoft: 0.4 },
      adjust: { contrast: 1.15 },
      anim: { meshMotion: 0.35, evolve: 1 },
    },
    controls: [C.stop(4, 'Hot'), C.stop(2, 'Warm'), C.stop(0, 'Cold'), C.num('shape.meshSoftness', 'Sharpness', 0.5, 4, 0.05), C.num('patterns.0.opacity', 'Scanlines', 0, 1), ctl.grain, ctl.vignette],
  },
  {
    id: 'warp-haze',
    name: 'Warp Haze',
    tags: ['thermal', 'gradient'],
    state: {
      gradient: { space: 'oklch', stops: stops([[0, '#2b1f5c'], [0.3, '#7b6cf0'], [0.55, '#ffb3c7'], [0.78, '#ffe0b8'], [1, '#bfe9ff']]) },
      shape: { mode: 'noise', noiseScale: 0.7, noiseDetail: 2, wrap: 'mirror', repeat: 1.4 },
      distort: { warp: 0.9, warpScale: 0.8, warpDetail: 3, liquid: 0.9, flow: 0.3, seed: 27, blur: 0.35 },
      effects: { grain: 0.12, glow: 0.2, glowThreshold: 0.7, vignette: 0.1 },
      anim: { evolve: 1, drift: 0.3 },
    },
    controls: [C.stop(1, 'Violet'), C.stop(2, 'Pink'), C.stop(3, 'Peach'), C.stop(4, 'Sky'), ctl.warp, ctl.liquid, ctl.blur, C.num('shape.repeat', 'Folds', 0.5, 6), ctl.grain],
  },
  {
    id: 'liquid-focus',
    name: 'Liquid Focus',
    tags: ['thermal', 'gradient'],
    state: {
      gradient: { space: 'oklab', stops: stops([[0, '#0b0710'], [0.3, '#3a1030'], [0.55, '#ff5a3c'], [0.78, '#ffc27a'], [1, '#fff2df']]) },
      shape: { mode: 'linear', angle: 35, wrap: 'mirror', repeat: 3 },
      distort: { warp: 0.7, warpScale: 0.9, warpDetail: 3, liquid: 0.7, flow: 0.25, seed: 91, blur: 0.25, blurFocus: 0.85 },
      effects: { grain: 0.1, glow: 0.3, glowThreshold: 0.6, vignette: 0.25 },
      anim: { evolve: 1, drift: 0.2 },
    },
    controls: [C.stop(2, 'Flame'), C.stop(3, 'Glow'), C.stop(1, 'Deep'), ctl.warp, ctl.liquid, ctl.blur, C.num('distort.blurFocus', 'Sharp center', 0, 1), ctl.cx, ctl.cy, C.num('shape.repeat', 'Stripes', 0.5, 8)],
  },
  {
    id: 'ember-warp',
    name: 'Ember Warp',
    tags: ['thermal', 'gradient'],
    state: {
      gradient: { space: 'oklab', stops: stops([[0, '#050101'], [0.35, '#3d0806'], [0.6, '#a3200c'], [0.82, '#ff6a1a'], [1, '#ffd08a']]) },
      shape: { mode: 'noise', noiseScale: 1.2, noiseDetail: 3, wrap: 'clamp', tone: [[0, 0], [0.5, 0.3], [1, 1]] },
      distort: { warp: 0.6, warpScale: 1.1, warpDetail: 4, liquid: 0.6, flow: 0.4, seed: 44, blur: 0.12 },
      effects: { grain: 0.18, glow: 0.6, glowThreshold: 0.45, vignette: 0.4 },
      anim: { evolve: 1, drift: 0.3 },
    },
    controls: [C.stop(3, 'Flame'), C.stop(4, 'Hot'), C.stop(1, 'Embers'), C.num('shape.noiseScale', 'Size', 0.2, 4), ctl.warp, ctl.liquid, ctl.blur, ctl.glow],
  },

  // ---- Aura: ambient layered-light gradients, inspired by the Aura Gradients catalog (MIT)
  {
    id: 'aura-sunrise',
    name: 'Sunrise Drift',
    tags: ['horizon'],
    state: {
      gradient: { space: 'oklab', easing: 'smooth', stops: stops([[0, '#c6dcef'], [0.32, '#eef0ee'], [0.5, '#f6e3c8'], [0.7, '#f5a24a'], [0.86, '#ef6a8e'], [1, '#e942f7']]) },
      shape: { mode: 'linear', angle: 90, zoom: 1.05, wrap: 'clamp' },
      distort: { warp: 0.035, warpScale: 0.5, warpDetail: 2, liquid: 0, flow: 0.1, blur: 0.4, seed: 5 },
      effects: { grain: 0.1, grainBlend: 'softLight', glow: 0.08, glowThreshold: 0.85, vignette: 0 },
      anim: { evolve: 1, drift: 0.12 },
      tracks: [wave('shape.offset', -0.05, 0.05, { label: 'Horizon' })],
    },
    controls: [C.stop(0, 'Sky'), C.stop(3, 'Glow'), C.stop(5, 'Edge'), C.num('shape.offset', 'Horizon', -0.5, 0.5, 0.001), ctl.blur, ctl.grain],
  },
  {
    id: 'aura-golden-hour',
    name: 'Golden Hour',
    tags: ['horizon'],
    state: {
      gradient: { easing: 'smooth', stops: stops([[0, '#fff7ea'], [0.32, '#ffe2b8'], [0.56, '#ffb46a'], [0.75, '#f36b1e'], [0.92, '#b3420a'], [1, '#8a3008']]) },
      shape: { mode: 'linear', angle: 90, zoom: 1.05, wrap: 'clamp' },
      distort: { warp: 0.035, warpScale: 0.5, warpDetail: 2, liquid: 0, blur: 0.4, seed: 8 },
      effects: { grain: 0.1, grainBlend: 'softLight', glow: 0.1, glowThreshold: 0.8, vignette: 0 },
      anim: { evolve: 1, drift: 0.1 },
      tracks: [keyed('gradient.stops.3.color', [[0, '#f36b1e'], [0.5, '#ff4a2a'], [1, '#f36b1e']], { label: 'Sun' })],
    },
    controls: [C.stop(0, 'Sky'), C.stop(2, 'Amber'), C.stop(4, 'Sienna'), C.num('shape.offset', 'Horizon', -0.5, 0.5, 0.001), ctl.blur, ctl.grain],
  },
  {
    id: 'aura-sapphire',
    name: 'Midnight Sapphire',
    tags: ['horizon'],
    state: {
      gradient: { easing: 'smooth', stops: stops([[0, '#eceefa'], [0.3, '#cfd3f3'], [0.5, '#8d95dc'], [0.72, '#2d3787'], [1, '#0e1230']]) },
      shape: { mode: 'linear', angle: 90, zoom: 1.05, wrap: 'clamp' },
      distort: { warp: 0.03, warpScale: 0.5, warpDetail: 2, liquid: 0, blur: 0.4, seed: 12 },
      effects: { grain: 0.08, grainBlend: 'softLight', glow: 0, vignette: 0 },
      anim: { evolve: 1, drift: 0.1 },
      tracks: [wave('gradient.stops.2.pos', 0.5, 0.6, { label: 'Ink line', min: 0, max: 1 })],
    },
    controls: [C.stop(0, 'Mist'), C.stop(2, 'Periwinkle'), C.stop(3, 'Cobalt'), C.stop(4, 'Ink'), ctl.blur, ctl.grain],
  },
  {
    id: 'aura-arctic',
    name: 'Arctic Frost',
    tags: ['clean', 'everyday', 'horizon'],
    state: {
      gradient: { easing: 'smooth', stops: stops([[0, '#f7fbff'], [0.35, '#d4ecff'], [0.62, '#96c8ff'], [0.85, '#5a82d8'], [1, '#3f64b8']]) },
      shape: { mode: 'linear', angle: 100, zoom: 1.05, wrap: 'clamp' },
      distort: { warp: 0.04, warpScale: 0.5, warpDetail: 2, liquid: 0, blur: 0.4, seed: 16 },
      effects: { grain: 0.08, grainBlend: 'softLight', glow: 0, vignette: 0 },
      anim: { evolve: 1, drift: 0.12 },
    },
    controls: [C.stop(0, 'Frost'), C.stop(2, 'Ice'), C.stop(4, 'Periwinkle'), ctl.angle, ctl.blur, ctl.grain],
  },
  {
    id: 'aura-nova',
    name: 'Aurora Nova',
    tags: ['horizon'],
    state: {
      gradient: { easing: 'smooth', stops: stops([[0, '#00064a'], [0.3, '#0a2ff0'], [0.47, '#3d7dff'], [0.56, '#cfe6ff'], [0.62, '#fff4e8'], [0.7, '#f7a442'], [0.82, '#e942f7'], [1, '#3a0848']]) },
      shape: { mode: 'linear', angle: 90, zoom: 1.05, wrap: 'clamp' },
      distort: { warp: 0.03, warpScale: 0.5, warpDetail: 2, liquid: 0, blur: 0.35, seed: 21 },
      effects: { grain: 0.1, glow: 0.3, glowThreshold: 0.7, vignette: 0.15 },
      anim: { evolve: 1, drift: 0.1 },
      tracks: [
        wave('gradient.stops.4.pos', 0.59, 0.65, { label: 'Horizon', min: 0, max: 1 }),
        wave('gradient.stops.6.color', '#e942f7', '#8b5cf6', { label: 'Neon', cycles: 1, phase: 0.25 }),
      ],
    },
    controls: [C.stop(1, 'Cosmic blue'), C.stop(4, 'Horizon'), C.stop(5, 'Sunrise'), C.stop(6, 'Neon'), ctl.blur, ctl.glow, ctl.grain],
  },
  {
    id: 'aura-neon-skyline',
    name: 'Neon Skyline',
    tags: ['horizon'],
    state: {
      gradient: { easing: 'smooth', stops: stops([[0, '#0a3444'], [0.35, '#0e7490'], [0.58, '#22d3ee'], [0.68, '#eafcff'], [0.76, '#e879f9'], [0.9, '#6d28d9'], [1, '#1a0a3a']]) },
      shape: { mode: 'linear', angle: 90, zoom: 1.05, wrap: 'clamp' },
      distort: { warp: 0.03, warpScale: 0.5, warpDetail: 2, liquid: 0, blur: 0.35, seed: 26 },
      effects: { grain: 0.1, glow: 0.45, glowThreshold: 0.6, vignette: 0.2 },
      anim: { evolve: 1, drift: 0.1 },
      tracks: [wave('shape.offset', -0.04, 0.04, { label: 'Skyline', shape: 'sine', cycles: 2 })],
    },
    controls: [C.stop(1, 'Teal'), C.stop(3, 'Horizon'), C.stop(4, 'Magenta'), C.stop(5, 'Violet'), C.num('shape.offset', 'Horizon', -0.5, 0.5, 0.001), ctl.glow, ctl.blur],
  },
  {
    id: 'aura-crimson-veil',
    name: 'Crimson Veil',
    tags: ['horizon'],
    state: {
      gradient: { easing: 'smooth', stops: stops([[0, '#2a0203'], [0.35, '#8f0f0f'], [0.54, '#dc2626'], [0.66, '#f6b8a4'], [0.8, '#fb923c'], [1, '#b45309']]) },
      shape: { mode: 'linear', angle: 90, zoom: 1.05, wrap: 'clamp' },
      distort: { warp: 0.035, warpScale: 0.5, warpDetail: 2, liquid: 0, blur: 0.35, seed: 27 },
      effects: { grain: 0.12, glow: 0.4, glowThreshold: 0.6, vignette: 0.25 },
      anim: { evolve: 1, drift: 0.12 },
    },
    controls: [C.stop(1, 'Crimson'), C.stop(3, 'Horizon'), C.stop(4, 'Amber'), C.stop(0, 'Night'), C.num('shape.offset', 'Horizon', -0.5, 0.5, 0.001), ctl.glow, ctl.blur],
  },
  {
    id: 'aura-phantom-arc',
    name: 'Phantom Arc',
    tags: ['rings', 'space'],
    state: {
      gradient: { stops: stops([[0, '#000000'], [0.7, '#01020a'], [1, '#040614']]) },
      shape: { mode: 'linear', angle: 90, wrap: 'clamp' },
      distort: { warp: 0, liquid: 0, blur: 0.2, seed: 12 },
      elements: [
        { type: 'sun', style: 'ring', x: 0.5, y: 1.42, size: 1.06, glowSize: 0.12, glow: 1.3, rim: 0.9, rimWidth: 0.008, arc: 1, softness: 0.01, color: '#000000', glowColor: '#0c18d2', rimColor: '#7f96ff' },
        { type: 'sun', style: 'ring', x: 0.5, y: 1.42, size: 1.46, glowSize: 0.02, glow: 0.35, rim: 0.35, rimWidth: 0.004, arc: 1, softness: 0.01, color: '#000000', glowColor: '#6b3a3a', rimColor: '#c8a8a6' },
      ],
      effects: { grain: 0.1, glow: 0.5, glowThreshold: 0.35, glowRadius: 0.6, vignette: 0.2 },
      anim: { evolve: 0, drift: 0 },
      tracks: [wave('elements.0.glow', 1, 1.6, { label: 'Arc glow', min: 0, max: 3 }), wave('elements.0.y', 1.4, 1.46, { label: 'Arc height', phase: 0.25 })],
    },
    controls: [C.elColor(0, 'glowColor', 'Arc'), C.elColor(0, 'rimColor', 'Arc core'), C.elColor(1, 'rimColor', 'Edge'), C.el(0, 'size', 'Arc size', 0.2, 2.5, 0.001), C.el(0, 'y', 'Arc height', 0.5, 2.5, 0.001), C.el(0, 'glow', 'Glow', 0, 3), C.el(0, 'glowSize', 'Glow width', 0.01, 0.5, 0.001), ctl.blur],
  },
  {
    id: 'aura-silver-edge',
    name: 'Silver Edge',
    tags: ['rings', 'space'],
    state: {
      gradient: { stops: stops([[0, '#000000'], [0.6, '#020104'], [1, '#07030c']]) },
      shape: { mode: 'linear', angle: 90, wrap: 'clamp' },
      distort: { warp: 0, liquid: 0, blur: 0.3, seed: 13 },
      elements: [
        { type: 'sun', style: 'ring', x: 0.5, y: 1.3, size: 1.0, glowSize: 0.12, glow: 0.9, rim: 1.1, rimWidth: 0.02, arc: 1, softness: 0.01, color: '#000000', glowColor: '#b9b9c8', rimColor: '#f0f0f5' },
        { type: 'sun', style: 'ring', x: 0.5, y: 1.3, size: 0.9, glowSize: 0.05, glow: 0.5, rim: 0.3, rimWidth: 0.01, arc: 1, softness: 0.01, color: '#000000', glowColor: '#792af2', rimColor: '#ff007a' },
      ],
      effects: { grain: 0.1, glow: 0.45, glowThreshold: 0.4, vignette: 0.25 },
      anim: { evolve: 0, drift: 0 },
      tracks: [wave('elements.1.size', 0.88, 0.94, { label: 'Violet edge', min: 0.2, max: 2.5 })],
    },
    controls: [C.elColor(0, 'rimColor', 'Silver'), C.elColor(0, 'glowColor', 'Silver glow'), C.elColor(1, 'glowColor', 'Violet'), C.elColor(1, 'rimColor', 'Edge'), C.el(0, 'size', 'Arc size', 0.2, 2.5, 0.001), C.el(0, 'y', 'Arc height', 0.5, 2.5, 0.001), ctl.blur],
  },
  {
    id: 'aura-eclipse-bloom',
    name: 'Eclipse Bloom',
    tags: ['space', 'rings'],
    state: {
      gradient: { stops: stops([[0, '#0b1716'], [0.6, '#050807'], [1, '#020303']]) },
      shape: { mode: 'radial', cx: 0.5, cy: 0.45, zoom: 1.6, wrap: 'clamp' },
      distort: { warp: 0, liquid: 0, blur: 0.25, seed: 29 },
      elements: [{
        type: 'sun', style: 'eclipse', x: 0.5, y: 0.45, size: 0.15, glowSize: 0.6, glow: 0.3, rim: 0.25, rimWidth: 0.03, arc: 0.55,
        rimAngle: -60, flare: 0, focus: 0.35, softness: 0.08, color: '#020303', glowColor: '#377a77', rimColor: '#9fe0da', pulse: 0.04,
      }],
      effects: { grain: 0.14, glow: 0.3, glowThreshold: 0.5, vignette: 0.45 },
      anim: { evolve: 0, drift: 0 },
      tracks: [keyed('elements.0.rimAngle', [[0, -60], [0.5, 30], [1, -60]], { label: 'Light angle', min: -180, max: 180 })],
    },
    controls: [C.elColor(0, 'glowColor', 'Bloom'), C.elColor(0, 'rimColor', 'Rim'), C.el(0, 'size', 'Size', 0.05, 0.6, 0.001), C.el(0, 'glow', 'Bloom', 0, 3), C.el(0, 'glowSize', 'Bloom size', 0.02, 2), C.el(0, 'rimAngle', 'Light angle', -180, 180, 1, { unit: '°' }), ctl.grain],
  },
  {
    id: 'aura-aurora-mesh',
    name: 'Aurora Mesh',
    tags: ['aura'],
    state: {
      gradient: { stops: stops([[0, '#07080e', 0.04, 0.04], [0.14, '#0f7a5a', 0.26, 0.32], [0.28, '#07080e', 0.96, 0.05], [0.42, '#1f8a6a', 0.62, 0.2], [0.56, '#5b3fa8', 0.78, 0.7], [0.7, '#0a6f86', 0.3, 0.72], [0.85, '#07080e', 0.05, 0.96], [1, '#07080e', 0.95, 0.96]]) },
      shape: { mode: 'mesh', meshSoftness: 1.3 },
      distort: { warp: 0.04, warpScale: 0.6, warpDetail: 2, liquid: 0, blur: 0.5, seed: 40 },
      effects: { grain: 0.12, glow: 0.25, glowThreshold: 0.55, vignette: 0.3 },
      anim: { meshMotion: 0.35, evolve: 1, drift: 0.15 },
    },
    controls: [C.stop(1, 'Emerald'), C.stop(3, 'Mint'), C.stop(4, 'Violet'), C.stop(5, 'Cyan'), C.stops([0, 2, 6, 7], 'Night'), C.num('shape.meshSoftness', 'Sharpness', 0.5, 4, 0.05), ctl.blur, C.num('anim.meshMotion', 'Orbit', 0, 1, 0.01, { when: onMotion })],
  },
  {
    id: 'aura-cotton-candy',
    name: 'Cotton Candy',
    tags: ['aura'],
    state: {
      gradient: { stops: stops([[0, '#faf6f2', 0.03, 0.03], [0.2, '#f472b6', 0.24, 0.3], [0.4, '#a78bfa', 0.74, 0.3], [0.55, '#faf6f2', 0.97, 0.05], [0.7, '#fdba74', 0.34, 0.76], [0.85, '#c084fc', 0.8, 0.8], [1, '#faf6f2', 0.5, 0.52]]) },
      shape: { mode: 'mesh', meshSoftness: 1.2 },
      distort: { warp: 0.04, warpScale: 0.6, warpDetail: 2, liquid: 0, blur: 0.5, seed: 65 },
      effects: { grain: 0.14, grainBlend: 'softLight', glow: 0, vignette: 0 },
      anim: { meshMotion: 0.3, evolve: 1, drift: 0.12 },
    },
    controls: [C.stop(1, 'Pink'), C.stop(2, 'Lilac'), C.stop(4, 'Peach'), C.stop(5, 'Violet'), C.stops([0, 3, 6], 'Cream'), ctl.blur, C.num('anim.meshMotion', 'Orbit', 0, 1, 0.01, { when: onMotion })],
  },
  {
    id: 'aura-neon-rain',
    name: 'Neon Rain',
    tags: ['aura'],
    state: {
      gradient: { stops: stops([[0, '#07050c', 0.04, 0.04], [0.16, '#b0105e', 0.28, 0.32], [0.32, '#0a8a8f', 0.78, 0.26], [0.48, '#07050c', 0.96, 0.96], [0.64, '#8a168f', 0.68, 0.74], [0.8, '#8a8a12', 0.24, 0.84], [1, '#07050c', 0.52, 0.55]]) },
      shape: { mode: 'mesh', meshSoftness: 1.4 },
      distort: { warp: 0.04, warpScale: 0.6, warpDetail: 2, liquid: 0, blur: 0.5, seed: 45 },
      effects: { grain: 0.12, glow: 0.4, glowThreshold: 0.45, vignette: 0.35 },
      patterns: [layer('scanlines', { scale: 4, weight: 0.4, opacity: 0.06, blend: 'multiply', color: '#000000' })],
      anim: { meshMotion: 0.4, evolve: 1, drift: 0.15 },
    },
    controls: [C.stop(1, 'Pink'), C.stop(2, 'Cyan'), C.stop(4, 'Magenta'), C.stop(5, 'Yellow'), ctl.blur, ctl.glow, C.num('patterns.0.opacity', 'Scanlines', 0, 1)],
  },
  {
    id: 'aura-sakura',
    name: 'Sakura Fields',
    tags: ['aura'],
    state: {
      gradient: { stops: stops([[0, '#fbf5f2', 0.04, 0.04], [0.2, '#fb7185', 0.3, 0.36], [0.4, '#f9a8d4', 0.74, 0.26], [0.55, '#fbf5f2', 0.96, 0.96], [0.7, '#fda4af', 0.62, 0.74], [0.85, '#fed7aa', 0.24, 0.8], [1, '#fbf5f2', 0.5, 0.5]]) },
      shape: { mode: 'mesh', meshSoftness: 1.2 },
      distort: { warp: 0.04, warpScale: 0.6, warpDetail: 2, liquid: 0, blur: 0.5, seed: 57 },
      effects: { grain: 0.14, grainBlend: 'softLight', glow: 0, vignette: 0 },
      anim: { meshMotion: 0.3, evolve: 1, drift: 0.1 },
    },
    controls: [C.stop(1, 'Blossom'), C.stop(2, 'Pink'), C.stop(4, 'Rose'), C.stop(5, 'Peach'), C.stops([0, 3, 6], 'Cream'), ctl.blur, ctl.grain],
  },
  {
    id: 'aura-cosmic-dust',
    name: 'Cosmic Dust',
    tags: ['aura', 'space'],
    state: {
      gradient: { stops: stops([[0, '#08070e'], [1, '#040308']]) },
      shape: { mode: 'radial', cx: 0.5, cy: 0.5, zoom: 1.4, wrap: 'clamp' },
      distort: { warp: 0, liquid: 0, blur: 0.45, seed: 67 },
      elements: [
        { type: 'sun', style: 'sun', x: 0.34, y: 0.3, size: 0.2, glowSize: 0.6, glow: 0.35, rim: 0, softness: 0.55, color: '#4c2e94', glowColor: '#4c2e94', rimColor: '#4c2e94', floatX: 0.05, floatY: 0.04, floatSpeed: 1 },
        { type: 'sun', style: 'sun', x: 0.7, y: 0.62, size: 0.17, glowSize: 0.6, glow: 0.35, rim: 0, softness: 0.55, color: '#0b6f7c', glowColor: '#0b6f7c', rimColor: '#0b6f7c', floatX: 0.04, floatY: 0.05, floatSpeed: 1 },
      ],
      dots: { on: true, layout: 'scatter', shape: 'circle', color: '#ffffff', blend: 'screen', opacity: 0.9, spacing: 40, size: 0.12, sizeVar: 0.8, density: 0.1, softness: 0.4, flicker: 0.6, flickerSpeed: 2 },
      effects: { grain: 0.12, glow: 0.3, glowThreshold: 0.45, vignette: 0.35 },
      anim: { evolve: 0, drift: 0 },
    },
    controls: [C.elColor(0, 'color', 'Violet orb'), C.elColor(1, 'color', 'Teal orb'), C.el(0, 'size', 'Violet size', 0.02, 0.6, 0.001), C.el(1, 'size', 'Teal size', 0.02, 0.6, 0.001), C.num('dots.density', 'Stars', 0.02, 1), C.el(0, 'floatX', 'Orb drift', 0, 0.3, 0.001, { when: onMotion }), ctl.blur],
  },
  {
    id: 'aura-stardust-halo',
    name: 'Stardust Halo',
    tags: ['aura', 'space'],
    state: {
      gradient: { easing: 'smooth', stops: stops([[0, '#b04aa8'], [0.3, '#6a1f6a'], [0.62, '#2a0c32'], [1, '#0c0612']]) },
      shape: { mode: 'radial', cx: 0.5, cy: 1.0, zoom: 1.7, wrap: 'clamp' },
      distort: { warp: 0.03, warpScale: 0.5, warpDetail: 2, liquid: 0, blur: 0.4, seed: 80 },
      dots: { on: true, layout: 'scatter', shape: 'circle', color: '#ffffff', blend: 'screen', opacity: 0.9, spacing: 44, size: 0.12, sizeVar: 0.8, density: 0.08, softness: 0.4, flicker: 0.6, flickerSpeed: 2 },
      glitter: { amount: 0.05, shape: 'star', spacing: 90, size: 1.6, rays: 1, brightness: 1.4, tint: 0.3, twinkle: 1 },
      effects: { grain: 0.12, glow: 0.35, glowThreshold: 0.5, vignette: 0.3 },
      anim: { evolve: 1, drift: 0.1 },
      tracks: [wave('shape.zoom', 1.6, 1.85, { label: 'Halo size', min: 0.1, max: 4 })],
    },
    controls: [C.stop(1, 'Halo'), C.stop(2, 'Magenta'), C.stop(3, 'Space'), C.num('shape.zoom', 'Halo size', 0.3, 4), ctl.cx, ctl.cy, C.num('dots.density', 'Stars', 0.02, 1)],
  },
  {
    id: 'aura-galactic-bloom',
    name: 'Galactic Bloom',
    tags: ['aura', 'space'],
    state: {
      gradient: { stops: stops([[0, '#0a0912'], [1, '#050409']]) },
      shape: { mode: 'radial', cx: 0.5, cy: 0.5, zoom: 1.4, wrap: 'clamp' },
      distort: { warp: 0, liquid: 0, blur: 0.45, seed: 81 },
      elements: [
        { type: 'sun', style: 'sun', x: 0.32, y: 0.36, size: 0.18, glowSize: 0.6, glow: 0.35, rim: 0, softness: 0.55, color: '#0f6a60', glowColor: '#0f6a60', rimColor: '#0f6a60', floatX: 0.04, floatY: 0.05, floatSpeed: 1 },
        { type: 'sun', style: 'sun', x: 0.68, y: 0.58, size: 0.16, glowSize: 0.6, glow: 0.35, rim: 0, softness: 0.55, color: '#6a2a78', glowColor: '#6a2a78', rimColor: '#6a2a78', floatX: 0.05, floatY: 0.03, floatSpeed: 1 },
        { type: 'sun', style: 'sun', x: 0.52, y: 0.8, size: 0.1, glowSize: 0.6, glow: 0.35, rim: 0, softness: 0.55, color: '#1e2a6a', glowColor: '#1e2a6a', rimColor: '#1e2a6a', floatX: 0.03, floatY: 0.03, floatSpeed: 2 },
      ],
      dots: { on: true, layout: 'scatter', shape: 'circle', color: '#ffffff', blend: 'screen', opacity: 0.9, spacing: 40, size: 0.12, sizeVar: 0.8, density: 0.1, softness: 0.4, flicker: 0.5, flickerSpeed: 2 },
      effects: { grain: 0.12, glow: 0.3, glowThreshold: 0.45, vignette: 0.3 },
      anim: { evolve: 0, drift: 0 },
    },
    controls: [C.elColor(0, 'color', 'Teal cloud'), C.elColor(1, 'color', 'Magenta cloud'), C.elColor(2, 'color', 'Indigo cloud'), C.el(0, 'size', 'Teal size', 0.02, 0.6, 0.001), C.el(1, 'size', 'Magenta size', 0.02, 0.6, 0.001), C.num('dots.density', 'Stars', 0.02, 1), ctl.blur],
  },
  {
    id: 'aura-rainbow-flare',
    name: 'Rainbow Flare',
    tags: ['chromatic'],
    state: {
      gradient: { space: 'oklch', stops: stops([[0, '#f43f5e'], [0.2, '#f59e0b'], [0.4, '#34d399'], [0.6, '#3b82f6'], [0.8, '#8b5cf6'], [1, '#ec4899']]) },
      shape: { mode: 'conic', angle: 200, cx: 0.55, cy: 0.62, wrap: 'repeat' },
      distort: { warp: 0.03, warpScale: 0.6, warpDetail: 2, liquid: 0, blur: 0.6, seed: 113 },
      effects: { grain: 0.08, grainBlend: 'softLight', soft: 0.3, glow: 0.2, glowThreshold: 0.7, vignette: 0 },
      elements: [{ type: 'sun', style: 'sun', x: 0.55, y: 0.62, size: 0.09, glowSize: 1.2, glow: 0.25, rim: 0, softness: 0.7, opacity: 0.55, color: '#fff8f4', glowColor: '#fff4f0', rimColor: '#ffffff' }],
      adjust: { brightness: 0.06, saturation: 0.9 },
      anim: { evolve: 1, drift: 0.1 },
      tracks: [wave('shape.angle', 180, 220, { label: 'Spread', min: 0, max: 360 })],
    },
    controls: [C.stop(0, 'Red'), C.stop(2, 'Green'), C.stop(3, 'Blue'), C.stop(5, 'Pink'), ctl.angle, ctl.cx, ctl.cy, C.el(0, 'glow', 'Core glow', 0, 3), ctl.blur],
  },
  {
    id: 'aura-iris-halo',
    name: 'Iris Halo',
    tags: ['rings', 'space', 'chromatic'],
    state: {
      gradient: { space: 'oklch', stops: stops([[0, '#06b6d4'], [0.2, '#6366f1'], [0.4, '#d946ef'], [0.6, '#f43f5e'], [0.8, '#f59e0b'], [1, '#22c55e']]) },
      shape: { mode: 'conic', angle: 0, cx: 0.5, cy: 0.5, wrap: 'mirror' },
      distort: { warp: 0.03, warpScale: 0.6, warpDetail: 2, liquid: 0, blur: 0.6, seed: 112 },
      elements: [{
        type: 'sun', style: 'eclipse', x: 0.5, y: 0.5, size: 0.2, glowSize: 0.25, glow: 0, rim: 0, rimWidth: 0.02, arc: 1,
        rimAngle: -90, flare: 0, focus: 0, softness: 0.35, color: '#050507', glowColor: '#000000', rimColor: '#ffffff',
      }],
      effects: { grain: 0.1, glow: 0.3, glowThreshold: 0.6, vignette: 0.55, vignetteSoft: 0.8 },
      adjust: { saturation: 0.8 },
      anim: { rotate: 1, evolve: 1, drift: 0.05 },
    },
    controls: [C.stop(0, 'Cyan'), C.stop(2, 'Magenta'), C.stop(4, 'Amber'), C.el(0, 'size', 'Pupil', 0.02, 0.5, 0.001), C.el(0, 'softness', 'Pupil softness', 0, 0.5, 0.001), ctl.vignette, ctl.blur],
  },
  {
    id: 'aura-splitlight',
    name: 'Splitlight',
    tags: ['light'],
    state: {
      gradient: { space: 'oklch', stops: stops([[0, '#070708'], [0.38, '#070708'], [0.44, '#10303a'], [0.48, '#28406a'], [0.5, '#8d93a3'], [0.52, '#4a3070'], [0.56, '#3a1428'], [0.62, '#070708'], [1, '#070708']]) },
      shape: { mode: 'linear', angle: 12, zoom: 1, wrap: 'clamp' },
      distort: { warp: 0.02, warpScale: 0.5, warpDetail: 2, liquid: 0, blur: 0.45, seed: 104 },
      effects: { grain: 0.1, glow: 0.5, glowThreshold: 0.3, glowRadius: 0.6, chroma: 0.25, vignette: 0.35 },
      anim: { evolve: 0, drift: 0 },
      tracks: [wave('shape.offset', -0.1, 0.1, { label: 'Beam', min: -1, max: 1 })],
    },
    controls: [C.stop(4, 'Core'), C.stop(2, 'Cyan'), C.stop(6, 'Pink'), ctl.angle, C.num('shape.offset', 'Beam position', -1, 1, 0.001), ctl.glow, ctl.blur],
  },
  {
    id: 'aura-midnight-film',
    name: 'Midnight Film',
    tags: ['film'],
    state: {
      gradient: { easing: 'smooth', stops: stops([[0, '#8b93fa'], [0.3, '#6366f1'], [0.62, '#4338ca'], [1, '#231f6b']]) },
      shape: { mode: 'radial', cx: 0.85, cy: 1.05, zoom: 2.3, wrap: 'clamp' },
      distort: { warp: 0.03, warpScale: 0.6, warpDetail: 2, liquid: 0, blur: 0.3, seed: 116 },
      effects: { grain: 0.26, grainSize: 1, grainBlend: 'overlay', grainMono: true, glow: 0.15, vignette: 0.25 },
      anim: { evolve: 1, drift: 0.1 },
    },
    controls: [C.stop(0, 'Light'), C.stop(1, 'Indigo'), C.stop(3, 'Shadow'), ctl.cx, ctl.cy, ctl.grain, C.num('effects.grainSize', 'Grain size', 0.5, 8, 0.1)],
  },
  {
    id: 'aura-terracotta',
    name: 'Terracotta',
    tags: ['film'],
    state: {
      gradient: { easing: 'smooth', stops: stops([[0, '#fdc58a'], [0.35, '#fb923c'], [0.65, '#f26b10'], [0.85, '#d9480f'], [1, '#b8390c']]) },
      shape: { mode: 'linear', angle: 70, zoom: 1.1, wrap: 'clamp' },
      distort: { warp: 0.03, warpScale: 0.6, warpDetail: 2, liquid: 0, blur: 0.3, seed: 135 },
      effects: { grain: 0.3, grainSize: 1, grainBlend: 'overlay', glow: 0, vignette: 0.1 },
      anim: { evolve: 1, drift: 0.1 },
    },
    controls: [C.stop(0, 'Clay light'), C.stop(2, 'Terracotta'), C.stop(4, 'Burnt'), ctl.angle, ctl.grain, C.num('effects.grainSize', 'Grain size', 0.5, 8, 0.1)],
  },
  {
    id: 'aura-neon-refraction',
    name: 'Neon Refraction',
    tags: ['aura', 'glass'],
    state: {
      gradient: { stops: stops([[0, '#0c1122', 0.05, 0.05], [0.2, '#0e6a86', 0.26, 0.3], [0.4, '#0c1122', 0.95, 0.06], [0.55, '#4b2a8a', 0.72, 0.42], [0.75, '#7a2070', 0.4, 0.82], [1, '#0c1122', 0.92, 0.95]]) },
      shape: { mode: 'mesh', meshSoftness: 1.5 },
      distort: { warp: 0.03, warpScale: 0.6, warpDetail: 2, liquid: 0, blur: 0.4, seed: 155 },
      glass: { style: 'ribs', strength: 0.22, count: 9, angle: 20, curve: 0.6, light: 0.1, shadow: 0.12, frost: 0.4, dispersion: 0.45, irregular: 0.3, drift: 1 },
      effects: { grain: 0.1, glow: 0.35, glowThreshold: 0.5, vignette: 0.3 },
      anim: { meshMotion: 0.3, evolve: 1, drift: 0.1 },
    },
    controls: [C.stop(1, 'Cyan'), C.stop(3, 'Violet'), C.stop(4, 'Pink'), ctl.glassCount, ctl.glassStrength, C.num('glass.frost', 'Frost', 0, 1), C.num('glass.dispersion', 'Dispersion', 0, 1)],
  },
  {
    id: 'aura-jellyfish',
    name: 'Jellyfish',
    tags: ['aura'],
    state: {
      gradient: { stops: stops([[0, '#08070f', 0.05, 0.05], [0.16, '#0b6a7a', 0.36, 0.34], [0.32, '#08070f', 0.95, 0.05], [0.48, '#4a2a8a', 0.7, 0.62], [0.64, '#08070f', 0.05, 0.95], [0.8, '#0b5a6a', 0.3, 0.75], [1, '#08070f', 0.95, 0.95]]) },
      shape: { mode: 'mesh', meshSoftness: 1.7 },
      distort: { warp: 0.12, warpScale: 0.7, warpDetail: 2, liquid: 0.08, flow: 0.1, blur: 0.45, seed: 160 },
      effects: { grain: 0.1, glow: 0.3, glowThreshold: 0.4, vignette: 0.3 },
      anim: { meshMotion: 0.5, evolve: 1, drift: 0.2 },
      tracks: [wave('gradient.stops.3.color', '#4a2a8a', '#2a4a9a', { label: 'Violet' })],
    },
    controls: [C.stop(1, 'Cyan'), C.stop(3, 'Violet'), C.stop(5, 'Teal'), C.num('shape.meshSoftness', 'Blob sharpness', 0.5, 4, 0.05), ctl.warp, ctl.blur, C.num('anim.meshMotion', 'Drift', 0, 1, 0.01, { when: onMotion })],
  },
  {
    id: 'aura-oil-spill',
    name: 'Oil Spill',
    tags: ['aura'],
    state: {
      gradient: { space: 'oklch', stops: stops([[0, '#060608', 0.05, 0.05], [0.16, '#1a3a4a', 0.3, 0.3], [0.32, '#060608', 0.94, 0.06], [0.48, '#2a1a3a', 0.65, 0.5], [0.64, '#3a2a0a', 0.8, 0.8], [0.8, '#060608', 0.06, 0.94], [1, '#12302a', 0.3, 0.72]]) },
      shape: { mode: 'mesh', meshSoftness: 1.8 },
      distort: { warp: 0.15, warpScale: 0.7, warpDetail: 2, liquid: 0.1, blur: 0.4, seed: 161 },
      effects: { grain: 0.08, glow: 0.2, glowThreshold: 0.5, chroma: 0.2, vignette: 0.35 },
      adjust: { saturation: 1.3 },
      anim: { meshMotion: 0.45, evolve: 1, drift: 0.2, hueCycle: 1 },
    },
    controls: [C.stop(1, 'Teal'), C.stop(3, 'Plum'), C.stop(4, 'Amber'), C.stop(6, 'Green'), C.num('adjust.saturation', 'Sheen', 0, 2.5), ctl.blur, C.num('anim.meshMotion', 'Drift', 0, 1, 0.01, { when: onMotion })],
  },
  {
    id: 'aura-neon-grid',
    name: 'Neon Grid',
    tags: ['grid', 'neon'],
    state: {
      gradient: { easing: 'smooth', stops: stops([[0, '#5b2a9e'], [0.25, '#2a1450'], [0.6, '#0e0a18'], [1, '#0a0810']]) },
      shape: { mode: 'radial', cx: 0.45, cy: 0.62, zoom: 1.5, wrap: 'clamp' },
      distort: { warp: 0.03, warpScale: 0.6, warpDetail: 2, liquid: 0, blur: 0.3, seed: 182 },
      patterns: [layer('grid', { scale: 80, weight: 0.05, opacity: 0.22, blend: 'screen', color: '#a78bfa', glow: 0.35, fade: 0.3 })],
      effects: { grain: 0.1, glow: 0.4, glowThreshold: 0.45, vignette: 0.35 },
      anim: { evolve: 1, drift: 0.1 },
      tracks: [wave('patterns.0.opacity', 0.14, 0.3, { label: 'Grid', min: 0, max: 1, cycles: 2 })],
    },
    controls: [C.stop(0, 'Glow'), C.stop(1, 'Violet'), C.stop(3, 'Night'), C.color('patterns.0.color', 'Grid'), C.num('patterns.0.scale', 'Grid size', 8, 200, 0.5, { unit: 'px' }), C.num('patterns.0.glow', 'Line glow', 0, 1.5), ctl.cx, ctl.cy],
  },
  {
    id: 'aura-radar',
    name: 'Radar',
    tags: ['grid'],
    state: {
      gradient: { easing: 'smooth', stops: stops([[0, '#1f6b50'], [0.2, '#0f3d2e'], [0.55, '#06140f'], [1, '#040806']]) },
      shape: { mode: 'radial', cx: 0.62, cy: 0.35, zoom: 1.6, wrap: 'clamp' },
      distort: { warp: 0, liquid: 0, blur: 0.12, seed: 194 },
      patterns: [
        layer('rings', { scale: 44, weight: 0.05, opacity: 0.2, blend: 'screen', color: '#6ee7b7', glow: 0.35, fade: 0.4, scrollY: 2 }),
        layer('grid', { scale: 64, weight: 0.04, opacity: 0.08, blend: 'screen', color: '#34d399', fade: 0.6 }),
      ],
      effects: { grain: 0.1, glow: 0.4, glowThreshold: 0.45, vignette: 0.45 },
      anim: { evolve: 0, drift: 0 },
      tracks: [wave('gradient.stops.1.pos', 0.14, 0.26, { label: 'Pulse', min: 0, max: 1, shape: 'pulse', cycles: 2 })],
    },
    controls: [C.stop(0, 'Core'), C.stop(1, 'Glow'), C.color('patterns.0.color', 'Rings'), C.num('patterns.0.scale', 'Ring spacing', 8, 200, 0.5, { unit: 'px' }), C.int('patterns.0.scrollY', 'Expand', -8, 8, { when: onMotion }), ctl.cx, ctl.cy],
  },

  // ---- Gradients
  {
    id: 'velvet-dusk',
    name: 'Velvet Dusk',
    tags: ['gradient'],
    state: {},
    controls: [C.stop(0, 'Shadow'), C.stop(1, 'Violet'), C.stop(2, 'Pink'), C.stop(3, 'Light'), C.num('shape.xAmount', 'X curve', 0, 2), C.num('shape.yAmount', 'Y curve', 0, 2), ctl.warp, ctl.blur],
  },
  {
    id: 'grain-orb',
    name: 'Grain Orb',
    tags: ['gradient'],
    state: {
      gradient: { stops: stops([[0, '#ffd3a1'], [0.18, '#ff4f1f'], [0.45, '#3b0f5c'], [0.75, '#0a0612'], [1, '#000000']]) },
      shape: { mode: 'radial', cx: 0.5, cy: 0.62, zoom: 0.9, wrap: 'clamp' },
      distort: { warp: 0.12, warpScale: 1.4, warpDetail: 2, liquid: 0, seed: 17 },
      effects: { grain: 0.38, grainSize: 1.2, grainBlend: 'overlay', glow: 0.35, glowThreshold: 0.5, vignette: 0.2 },
      anim: { evolve: 1, drift: 0.15 },
    },
    controls: [C.stop(1, 'Orb'), C.stop(0, 'Core'), C.stop(2, 'Halo'), ctl.cx, ctl.cy, C.num('shape.zoom', 'Orb size', 0.2, 3), ctl.grain],
  },
  {
    id: 'aurora',
    name: 'Aurora',
    tags: ['gradient'],
    state: {
      gradient: { space: 'oklch', stops: stops([[0, '#030a1a'], [0.35, '#0b3b5c'], [0.6, '#19c8a3'], [0.8, '#8cf2a8'], [1, '#b89cff']]) },
      shape: { mode: 'linear', angle: 100, zoom: 1.1, wrap: 'mirror', repeat: 1.3, tone: [[0, 0], [0.5, 0.35], [1, 1]] },
      distort: { warp: 0.4, warpScale: 0.9, warpDetail: 3, liquid: 0.3, flow: 0.25, waves: 0.4, wavesFreq: 1.2, wavesAngle: 0, seed: 21 },
      effects: { grain: 0.12, glow: 0.45, glowThreshold: 0.45, vignette: 0.35 },
      anim: { evolve: 1, drift: 0.2, cycle: 0, wavesSpeed: 1 },
    },
    controls: [C.stop(2, 'Aurora'), C.stop(3, 'Glow'), C.stop(4, 'Tip'), C.stop(0, 'Night'), C.num('distort.waves', 'Curtain waves', 0, 1.5), ctl.warp, ctl.blur],
  },
  {
    id: 'liquid-chrome',
    name: 'Liquid Chrome',
    tags: ['gradient'],
    state: {
      gradient: { space: 'oklab', stops: stops([[0, '#0c0d10'], [0.25, '#5a5f6b'], [0.45, '#f4f6fb'], [0.62, '#8f96a6'], [0.8, '#1d2027'], [1, '#d7dbe4']]) },
      shape: { mode: 'noise', zoom: 1, noiseScale: 0.75, noiseDetail: 2, wrap: 'mirror', repeat: 1.8 },
      distort: { warp: 0.35, warpScale: 0.9, warpDetail: 2, liquid: 0.35, flow: 0.1, seed: 3 },
      effects: { grain: 0.08, glow: 0.35, glowThreshold: 0.7, chroma: 0.15, vignette: 0.3 },
      adjust: { contrast: 1.1 },
      anim: { evolve: 1, drift: 0.3 },
    },
    controls: [C.stop(2, 'Highlight'), C.stops([0, 4], 'Shadow'), C.num('shape.noiseScale', 'Flow size', 0.2, 4), ctl.warp, ctl.liquid, C.num('effects.chroma', 'Color fringe', 0, 1, 0.005), ctl.blur],
  },
  {
    id: 'peach-mesh',
    name: 'Peach Mesh',
    tags: ['gradient', 'clean', 'everyday'],
    state: {
      gradient: { stops: stops([[0, '#ffcfb3', 0.1, 0.15], [0.3, '#ff9eaa', 0.85, 0.2], [0.55, '#c9b6ff', 0.6, 0.55], [0.8, '#ffe8c2', 0.15, 0.85], [1, '#ff8f7a', 0.9, 0.9]]) },
      shape: { mode: 'mesh', meshSoftness: 1.4 },
      distort: { warp: 0.2, warpScale: 1.2, liquid: 0, seed: 11 },
      effects: { grain: 0.2, grainBlend: 'softLight', glow: 0, vignette: 0 },
      anim: { meshMotion: 0.35, evolve: 1, drift: 0.2 },
    },
    controls: [C.stop(0, 'Color 1'), C.stop(1, 'Color 2'), C.stop(2, 'Color 3'), C.stop(3, 'Color 4'), C.stop(4, 'Color 5'), C.num('shape.meshSoftness', 'Sharpness', 0.5, 4, 0.05), C.num('anim.meshMotion', 'Orbit', 0, 1, 0.01, { when: onMotion })],
  },
  {
    id: 'midnight-mesh',
    name: 'Midnight Mesh',
    tags: ['gradient'],
    state: {
      gradient: { stops: stops([[0, '#05030f', 0.15, 0.2], [0.25, '#1b0f4d', 0.7, 0.1], [0.5, '#5b21b6', 0.3, 0.7], [0.75, '#db2777', 0.85, 0.65], [1, '#0e1b4d', 0.55, 0.95]]) },
      shape: { mode: 'mesh', meshSoftness: 1.8 },
      distort: { warp: 0.3, warpScale: 1.3, warpDetail: 3, liquid: 0.15, flow: 0.2, seed: 42 },
      effects: { grain: 0.16, glow: 0.3, glowThreshold: 0.4, vignette: 0.35 },
      anim: { meshMotion: 0.3, evolve: 1 },
    },
    controls: [C.stop(0, 'Night'), C.stop(2, 'Violet'), C.stop(3, 'Magenta'), C.stop(4, 'Blue'), C.num('shape.meshSoftness', 'Sharpness', 0.5, 4, 0.05), ctl.warp, C.num('anim.meshMotion', 'Orbit', 0, 1, 0.01, { when: onMotion })],
  },
  {
    id: 'lava',
    name: 'Lava Lamp',
    tags: ['gradient'],
    state: {
      gradient: { stops: stops([[0, '#1a0000'], [0.4, '#b3160b'], [0.65, '#ff6a00'], [0.85, '#ffc93c'], [1, '#fff4d6']]) },
      shape: { mode: 'noise', noiseScale: 1.3, noiseDetail: 2, wrap: 'clamp', repeat: 1.2, tone: [[0, 0], [0.45, 0.2], [0.6, 0.8], [1, 1]] },
      distort: { warp: 0.5, warpScale: 0.8, warpDetail: 3, liquid: 0.5, flow: 0.2, seed: 13 },
      effects: { grain: 0.12, glow: 0.55, glowThreshold: 0.5, vignette: 0.4 },
      anim: { evolve: 1, drift: 0.35 },
    },
    controls: [C.stop(1, 'Lava'), C.stop(3, 'Hot'), C.stop(0, 'Crust'), C.num('shape.noiseScale', 'Blob size', 0.2, 4), ctl.warp, ctl.liquid, ctl.glow],
  },
  {
    id: 'silk',
    name: 'Champagne Silk',
    tags: ['gradient'],
    state: {
      gradient: { stops: stops([[0, '#3b2a1e'], [0.3, '#a8805a'], [0.5, '#f7e3c6'], [0.7, '#b8906a'], [1, '#2a1d14']]) },
      shape: { mode: 'linear', angle: 35, wrap: 'mirror', repeat: 2.2 },
      distort: { warp: 0.3, warpScale: 0.7, warpDetail: 2, liquid: 0.3, flow: 0.05, waves: 0.5, wavesFreq: 1.2, wavesAngle: 20, seed: 31 },
      effects: { grain: 0.08, glow: 0.35, glowThreshold: 0.6, vignette: 0.3 },
      anim: { evolve: 1, wavesSpeed: 1, drift: 0.15 },
    },
    controls: [C.stop(2, 'Sheen'), C.stops([1, 3], 'Silk'), C.stops([0, 4], 'Shadow'), C.num('shape.repeat', 'Folds', 0.5, 6), ctl.angle, C.num('distort.waves', 'Ripples', 0, 1.5), ctl.warp],
  },
  {
    id: 'mint-fog',
    name: 'Mint Fog',
    tags: ['gradient', 'clean', 'everyday'],
    state: {
      gradient: { stops: stops([[0, '#e8fff5', 0.2, 0.25], [0.35, '#9ee6cf', 0.8, 0.3], [0.7, '#c9e4ff', 0.35, 0.75], [1, '#f6f3ff', 0.85, 0.85]]) },
      shape: { mode: 'mesh', meshSoftness: 1.2 },
      distort: { warp: 0.15, liquid: 0, seed: 4 },
      effects: { grain: 0.22, grainBlend: 'softLight', soft: 0.3, glow: 0, vignette: 0 },
      anim: { meshMotion: 0.3 },
    },
    controls: [C.stop(0, 'Mist'), C.stop(1, 'Mint'), C.stop(2, 'Sky'), C.stop(3, 'Light'), C.num('shape.meshSoftness', 'Sharpness', 0.5, 4, 0.05), ctl.soft, ctl.grain],
  },
  {
    id: 'kaleido-bloom',
    name: 'Kaleido Bloom',
    tags: ['gradient'],
    state: {
      gradient: { space: 'oklch', stops: stops([[0, '#12002b'], [0.3, '#ff3cac'], [0.55, '#784ba0'], [0.8, '#2b86c5'], [1, '#e0f7ff']]) },
      shape: { mode: 'noise', noiseScale: 2.2, noiseDetail: 3, wrap: 'mirror', repeat: 1.6 },
      distort: { kaleido: 8, warp: 0.2, warpDetail: 3, liquid: 0.3, flow: 0.2, seed: 17 },
      effects: { grain: 0.1, glow: 0.35, vignette: 0.5 },
      anim: { evolve: 1, drift: 0.25 },
    },
    controls: [C.stop(1, 'Petal'), C.stop(3, 'Accent'), C.stop(0, 'Core'), C.int('distort.kaleido', 'Segments', 2, 24), C.num('distort.kaleidoAngle', 'Rotation', 0, 360, 1, { unit: '°' }), C.num('shape.noiseScale', 'Detail size', 0.2, 6), ctl.warp],
  },
  {
    id: 'candy-swirl',
    name: 'Candy Swirl',
    tags: ['gradient'],
    state: {
      gradient: { space: 'oklch', stops: stops([[0, '#ff9a9e'], [0.25, '#fecfef'], [0.5, '#a18cd1'], [0.75, '#84fab0'], [1, '#ff9a9e']]) },
      shape: { mode: 'spiral', twist: 2.2, wrap: 'repeat', repeat: 1 },
      distort: { swirl: 0.35, swirlRadius: 0.6, warp: 0.12, liquid: 0, seed: 8 },
      effects: { grain: 0.12, glow: 0.1, vignette: 0.15 },
      anim: { cycle: 1, rotate: 0 },
    },
    controls: [C.stop(0, 'Candy 1'), C.stop(1, 'Candy 2'), C.stop(2, 'Candy 3'), C.stop(3, 'Candy 4'), C.num('shape.twist', 'Twist', -8, 8, 0.05), C.num('distort.swirl', 'Swirl', -1, 1, 0.005), ctl.cx, ctl.cy],
  },

  // ---- Glass
  {
    id: 'reeded-glass',
    name: 'Reeded Glass',
    tags: ['glass'],
    state: {
      gradient: { stops: stops([[0, '#ff4d00', 0.2, 0.3], [0.35, '#ff2e93', 0.75, 0.25], [0.7, '#5b2eff', 0.35, 0.8], [1, '#00d4ff', 0.85, 0.85]]) },
      shape: { mode: 'mesh', meshSoftness: 1.5 },
      distort: { warp: 0.2, warpDetail: 2, liquid: 0, seed: 5 },
      glass: { style: 'ribs', strength: 0.6, count: 18, angle: 0, curve: 0.5, light: 0.45, shadow: 0.15 },
      effects: { grain: 0.1, glow: 0.2, vignette: 0.15 },
      anim: { meshMotion: 0.3 },
    },
    controls: [C.stop(0, 'Color 1'), C.stop(1, 'Color 2'), C.stop(2, 'Color 3'), C.stop(3, 'Color 4'), C.int('glass.count', 'Reeds', 2, 120), ctl.glassStrength, C.num('glass.angle', 'Reed angle', 0, 180, 1, { unit: '°' }), C.num('glass.light', 'Highlight', -1, 1)],
  },
  {
    id: 'wavy-glass',
    name: 'Wavy Glass',
    tags: ['glass'],
    state: {
      gradient: { space: 'oklch', stops: stops([[0, '#0f172a', 0.15, 0.8], [0.35, '#6366f1', 0.3, 0.2], [0.65, '#f472b6', 0.8, 0.35], [1, '#fde68a', 0.75, 0.9]]) },
      shape: { mode: 'mesh', meshSoftness: 1.6 },
      distort: { warp: 0.15, warpDetail: 2, liquid: 0, seed: 71 },
      glass: { style: 'waves', strength: 0.7, count: 22, angle: 0, curve: 0.6, wave: 0.7, light: 0.4, shadow: 0.2, dispersion: 0.25 },
      effects: { grain: 0.1, glow: 0.2, vignette: 0.2 },
      anim: { meshMotion: 0.3 },
    },
    controls: [C.stop(1, 'Color 1'), C.stop(2, 'Color 2'), C.stop(3, 'Color 3'), C.int('glass.count', 'Waves', 2, 120), C.num('glass.wave', 'Wave depth', 0, 1.5), ctl.glassStrength, C.num('glass.dispersion', 'Rainbow edges', 0, 1)],
  },
  {
    id: 'glass-blocks',
    name: 'Glass Blocks',
    tags: ['glass'],
    state: {
      gradient: { stops: stops([[0, '#00c6ff', 0.2, 0.25], [0.35, '#0072ff', 0.8, 0.2], [0.7, '#f7797d', 0.3, 0.8], [1, '#fbd786', 0.85, 0.85]]) },
      shape: { mode: 'mesh', meshSoftness: 1.4 },
      distort: { warp: 0.12, liquid: 0, seed: 23 },
      glass: { style: 'tiles', strength: 0.75, count: 7, curve: 0.9, light: 0.45, shadow: 0.35 },
      effects: { grain: 0.08, glow: 0.2, vignette: 0.1 },
      anim: { meshMotion: 0.35 },
    },
    controls: [C.stop(0, 'Color 1'), C.stop(1, 'Color 2'), C.stop(2, 'Color 3'), C.stop(3, 'Color 4'), C.int('glass.count', 'Blocks', 1, 40), C.num('glass.curve', 'Lens curve', 0, 1.5), ctl.glassStrength],
  },
  {
    id: 'frosted-orbs',
    name: 'Frosted Orbs',
    tags: ['glass'],
    state: {
      gradient: { stops: stops([[0, '#f8f5ff', 0.5, 0.5], [0.3, '#7c3aed', 0.25, 0.35], [0.6, '#ec4899', 0.72, 0.62], [1, '#f59e0b', 0.85, 0.2]]) },
      shape: { mode: 'mesh', meshSoftness: 2.2 },
      distort: { warp: 0.1, liquid: 0, seed: 60 },
      glass: { style: 'frosted', strength: 0.8, count: 24, frost: 0.45 },
      effects: { grain: 0.14, grainBlend: 'softLight', soft: 0.15, glow: 0.2, vignette: 0 },
      anim: { meshMotion: 0.45 },
    },
    controls: [C.stop(1, 'Violet'), C.stop(2, 'Pink'), C.stop(3, 'Amber'), C.num('glass.frost', 'Frost', 0, 1), C.num('shape.meshSoftness', 'Orb sharpness', 0.5, 4, 0.05), ctl.soft],
  },
  {
    id: 'crystal-shards',
    name: 'Crystal Shards',
    tags: ['glass', 'sparkle'],
    state: {
      gradient: { space: 'oklch', stops: stops([[0, '#ffc6f0'], [0.2, '#b5c7ff'], [0.4, '#a8fff0'], [0.6, '#fffab0'], [0.8, '#ffc4a8'], [1, '#d7b3ff']]) },
      shape: { mode: 'noise', noiseScale: 0.8, noiseDetail: 2, wrap: 'mirror', repeat: 2 },
      distort: { warp: 0.3, warpDetail: 2, liquid: 0.2, flow: 0.1, seed: 77 },
      glass: { style: 'shards', strength: 0.9, count: 22, curve: 0.5, light: 0.5, shadow: 0.25, dispersion: 0.6, drift: 1 },
      glitter: { amount: 0.18, shape: 'star', spacing: 34, size: 1.2, brightness: 1.2, twinkle: 2 },
      effects: { grain: 0.08, glow: 0.2, glowThreshold: 0.8, vignette: 0 },
      anim: { cycle: 1, evolve: 1 },
    },
    controls: [C.int('glass.count', 'Shards', 2, 80), C.num('glass.dispersion', 'Dispersion', 0, 1), ctl.glassStrength, C.num('glitter.amount', 'Sparkle', 0, 1, 0.005), C.num('glitter.size', 'Sparkle size', 0.3, 12, 0.05), ctl.warp],
  },
  {
    id: 'bubble-lens',
    name: 'Bubble Lens',
    tags: ['glass'],
    state: {
      gradient: { stops: stops([[0, '#12c2e9'], [0.5, '#c471ed'], [1, '#f64f59']]) },
      shape: { mode: 'linear', angle: 35, wrap: 'mirror', repeat: 1.2 },
      distort: { warp: 0.2, warpDetail: 2, liquid: 0.1, seed: 9 },
      glass: { style: 'bubbles', strength: 0.85, count: 8, curve: 0.8, light: 0.45, shadow: 0.35, dispersion: 0.3, drift: 1 },
      effects: { grain: 0.1, glow: 0.25, vignette: 0.2 },
      anim: { evolve: 1, drift: 0.2 },
    },
    controls: [C.stop(0, 'Color 1'), C.stop(1, 'Color 2'), C.stop(2, 'Color 3'), C.int('glass.count', 'Bubbles', 1, 40), C.num('glass.curve', 'Bubble size', 0, 1.5), ctl.glassStrength, C.num('glass.dispersion', 'Rainbow edges', 0, 1)],
  },
  {
    id: 'ring-lens',
    name: 'Ring Lens',
    tags: ['glass'],
    state: {
      gradient: { stops: stops([[0, '#fff1c1'], [0.3, '#ff8c42'], [0.6, '#b0306a'], [1, '#1b1035']]) },
      shape: { mode: 'radial', cx: 0.5, cy: 0.5, zoom: 1.2, wrap: 'clamp' },
      distort: { warp: 0.2, warpDetail: 2, liquid: 0.1, seed: 19 },
      glass: { style: 'rings', strength: 0.65, count: 20, curve: 0.6, light: 0.4, shadow: 0.2, drift: 1 },
      effects: { grain: 0.12, glow: 0.35, vignette: 0.35 },
      anim: { evolve: 1 },
    },
    controls: [C.stop(0, 'Center'), C.stop(1, 'Glow'), C.stop(3, 'Outside'), C.int('glass.count', 'Rings', 2, 120), ctl.glassStrength, ctl.cx, ctl.cy],
  },

  // Glass with a mask: the pane covers only a card, circle, band or one side of the canvas.
  {
    id: 'glass-card',
    name: 'Glass Card',
    tags: ['glass'],
    state: {
      gradient: { stops: stops([[0, '#12072e', 0.08, 0.1], [0.25, '#ff4f8b', 0.3, 0.3], [0.45, '#6a3df0', 0.78, 0.22], [0.65, '#ffb35c', 0.68, 0.8], [0.85, '#23c8d8', 0.2, 0.82], [1, '#12072e', 0.93, 0.95]]) },
      shape: { mode: 'mesh', meshSoftness: 1.7 },
      distort: { warp: 0.15, warpScale: 0.9, warpDetail: 2, liquid: 0.05, seed: 3 },
      glass: { style: 'clear', maskShape: 'card', maskX: 0.5, maskY: 0.5, maskW: 1.05, maskH: 0.62, maskRadius: 0.06, maskBlur: 0.45, maskTint: 0.1, maskRim: 0.9, maskShadow: 0.4, maskRefract: 0.35, maskBevel: 0.035, dispersion: 0.25 },
      effects: { grain: 0.06, grainBlend: 'softLight', glow: 0, vignette: 0.1 },
      anim: { meshMotion: 0.4, evolve: 1, drift: 0.1 },
    },
    controls: [
      C.num('glass.maskW', 'Card width', 0.05, 3, 0.005), C.num('glass.maskH', 'Card height', 0.05, 2, 0.005), C.num('glass.maskRadius', 'Corners', 0, 0.5, 0.002),
      C.num('glass.maskBlur', 'Frost', 0, 1, 0.005), C.num('glass.maskTint', 'Tint', 0, 1, 0.005), C.num('glass.maskRim', 'Rim light', 0, 3), C.num('glass.maskShadow', 'Shadow', 0, 1),
      C.stop(1, 'Pink'), C.stop(2, 'Violet'), C.stop(3, 'Amber'), C.stop(4, 'Cyan'),
    ],
  },
  {
    id: 'liquid-glass',
    name: 'Liquid Glass',
    tags: ['glass'],
    state: {
      gradient: { space: 'oklch', stops: stops([[0, '#ff3d77'], [0.25, '#ffb300'], [0.5, '#2ee6a6'], [0.75, '#3d7dff'], [1, '#ff3d77']]) },
      shape: { mode: 'linear', angle: 60, zoom: 1, wrap: 'repeat', repeat: 2.2 },
      distort: { warp: 0.08, warpScale: 0.6, warpDetail: 2, liquid: 0, seed: 9 },
      glass: { style: 'clear', maskShape: 'card', maskX: 0.5, maskY: 0.5, maskW: 1.2, maskH: 0.42, maskRadius: 0.21, maskBlur: 0.05, maskTint: 0.05, maskRim: 1.3, maskShadow: 0.25, maskRefract: 1.1, maskBevel: 0.09, dispersion: 0.6 },
      effects: { grain: 0.05, glow: 0.1, glowThreshold: 0.8, vignette: 0.1 },
      anim: { cycle: 1, evolve: 1, drift: 0.1 },
      tracks: [wave('glass.maskY', 0.44, 0.56, { label: 'Glass height', min: -0.25, max: 1.25 })],
    },
    controls: [
      C.num('glass.maskRefract', 'Edge refraction', 0, 1.5), C.num('glass.maskBevel', 'Edge width', 0.005, 0.3, 0.001), C.num('glass.dispersion', 'Rainbow edge', 0, 1),
      C.num('glass.maskW', 'Width', 0.05, 3, 0.005), C.num('glass.maskH', 'Height', 0.05, 2, 0.005), C.num('glass.maskRadius', 'Corners', 0, 0.5, 0.002),
      C.num('glass.maskRim', 'Rim light', 0, 3), C.stop(0, 'Pink'), C.stop(1, 'Amber'), C.stop(2, 'Mint'), C.stop(3, 'Blue'),
    ],
  },
  {
    id: 'fluted-panel',
    name: 'Fluted Panel',
    tags: ['glass'],
    state: {
      gradient: { stops: stops([[0, '#fff0d6'], [0.2, '#ffc36e'], [0.45, '#ff6b3d'], [0.7, '#8a1d4f'], [1, '#1b0b2e']]) },
      shape: { mode: 'radial', cx: 0.5, cy: 0.78, zoom: 1.35, wrap: 'clamp' },
      distort: { warp: 0.12, warpScale: 0.9, warpDetail: 2, liquid: 0, seed: 21 },
      glass: { style: 'ribs', strength: 0.9, count: 36, angle: 0, curve: 0.8, light: 0.25, shadow: 0.3, irregular: 0.1, dispersion: 0.3, maskShape: 'card', maskX: 0.5, maskY: 0.5, maskW: 0.72, maskH: 0.84, maskRadius: 0.025, maskRim: 0.8, maskShadow: 0.5 },
      effects: { grain: 0.08, glow: 0.25, glowThreshold: 0.6, vignette: 0.2 },
      anim: { evolve: 1, drift: 0.12 },
    },
    controls: [C.stop(1, 'Glow'), C.stop(2, 'Orange'), C.stop(3, 'Plum'), ctl.glassCount, ctl.glassStrength, C.num('glass.maskW', 'Panel width', 0.05, 3, 0.005), C.num('glass.maskH', 'Panel height', 0.05, 2, 0.005), C.num('glass.maskShadow', 'Shadow', 0, 1)],
  },
  {
    id: 'porthole',
    name: 'Porthole',
    tags: ['glass'],
    state: {
      gradient: { stops: stops([[0, '#0c1a3a'], [0.35, '#2b5fa8'], [0.6, '#f07a5a'], [0.8, '#ffc27a'], [1, '#fff1d8']]) },
      shape: { mode: 'linear', angle: 90, cx: 0.5, cy: 0.5, zoom: 1.1, wrap: 'clamp' },
      distort: { warp: 0.2, warpScale: 0.8, warpDetail: 2, liquid: 0.05, seed: 34 },
      glass: { style: 'rings', strength: 0.8, count: 18, curve: 0.7, light: 0.3, shadow: 0.25, dispersion: 0.35, maskShape: 'circle', maskX: 0.5, maskY: 0.5, maskW: 0.62, maskH: 0.62, maskRim: 1.1, maskShadow: 0.45, maskRefract: 0.5, maskBevel: 0.05 },
      effects: { grain: 0.07, glow: 0.2, glowThreshold: 0.6, vignette: 0.25 },
      anim: { evolve: 1, drift: 0.15 },
    },
    controls: [C.stop(1, 'Sea'), C.stop(2, 'Sunset'), C.stop(3, 'Glow'), C.num('glass.maskW', 'Window size', 0.05, 2, 0.005), C.int('glass.count', 'Rings', 2, 80), ctl.glassStrength, C.num('glass.maskRim', 'Rim light', 0, 3)],
  },
  {
    id: 'frosted-window',
    name: 'Frosted Window',
    tags: ['glass'],
    state: {
      gradient: { stops: stops([[0, '#0a1024', 0.1, 0.12], [0.3, '#1fa2ff', 0.75, 0.25], [0.55, '#12d8a8', 0.3, 0.55], [0.8, '#ffd166', 0.8, 0.8], [1, '#ef476f', 0.2, 0.9]]) },
      shape: { mode: 'mesh', meshSoftness: 2 },
      distort: { warp: 0.3, warpScale: 1.1, warpDetail: 3, liquid: 0.15, seed: 55 },
      glass: { style: 'frosted', strength: 0.6, frost: 0.55, maskShape: 'split', maskX: 0.5, maskY: 0.5, maskAngle: 35, maskFeather: 0.35, maskBlur: 0.65, maskTint: 0.12, maskTintColor: '#eef6ff' },
      effects: { grain: 0.08, glow: 0, vignette: 0.15 },
      anim: { meshMotion: 0.45, evolve: 1, drift: 0.2 },
      tracks: [wave('glass.maskAngle', 25, 45, { label: 'Frost edge', min: -180, max: 180 })],
    },
    controls: [C.num('glass.maskAngle', 'Frost edge angle', -180, 180, 0.5, { unit: '°' }), C.num('glass.maskFeather', 'Fade', 0, 1, 0.002), C.num('glass.maskBlur', 'Frost', 0, 1, 0.005), C.num('glass.maskTint', 'Mist', 0, 1, 0.005), C.stop(1, 'Blue'), C.stop(2, 'Mint'), C.stop(3, 'Gold'), C.stop(4, 'Rose')],
  },
  {
    id: 'glass-band',
    name: 'Glass Band',
    tags: ['glass'],
    state: {
      gradient: { easing: 'smooth', stops: stops([[0, '#c6dcef'], [0.32, '#eef0ee'], [0.5, '#f6e3c8'], [0.7, '#f5a24a'], [0.86, '#ef6a8e'], [1, '#e942f7']]) },
      shape: { mode: 'linear', angle: 90, zoom: 1.05, wrap: 'clamp' },
      distort: { warp: 0.05, warpScale: 0.5, warpDetail: 2, liquid: 0, blur: 0.2, seed: 5 },
      glass: { style: 'ribs', strength: 0.9, count: 46, angle: 90, curve: 0.8, light: 0.2, shadow: 0.25, dispersion: 0.4, maskShape: 'band', maskX: 0.5, maskY: 0.5, maskAngle: 90, maskH: 0.34, maskRim: 0.7, maskShadow: 0.25 },
      effects: { grain: 0.08, grainBlend: 'softLight', glow: 0, vignette: 0 },
      anim: { evolve: 1, drift: 0.1 },
      tracks: [wave('glass.maskX', 0.38, 0.62, { label: 'Band position', min: -0.25, max: 1.25 })],
    },
    controls: [C.num('glass.maskX', 'Band position', -0.25, 1.25, 0.001), C.num('glass.maskH', 'Band width', 0.01, 2, 0.005), C.num('glass.maskAngle', 'Band angle', -180, 180, 0.5, { unit: '°' }), ctl.glassCount, ctl.glassStrength, C.stop(0, 'Sky'), C.stop(3, 'Glow'), C.stop(5, 'Edge')],
  },

  // ---- Grids & lines
  {
    id: 'blueprint',
    name: 'Blueprint Grid',
    tags: ['grid'],
    state: {
      gradient: { stops: stops([[0, '#0b1f3a'], [0.5, '#123d6b'], [1, '#1f6fb2']]) },
      shape: { mode: 'radial', cx: 0.3, cy: 0.3, zoom: 1.6, wrap: 'clamp' },
      distort: { warp: 0.1, liquid: 0, seed: 12 },
      effects: { grain: 0.08, glow: 0.2, vignette: 0.4 },
      patterns: [layer('grid', { scale: 96, weight: 0.12, opacity: 0.5, blend: 'screen', color: '#8fc9ff', subdiv: 5, minor: 0.35, glow: 0.15 })],
      anim: { evolve: 1, drift: 0.1 },
    },
    controls: [C.stop(1, 'Paper'), C.color('patterns.0.color', 'Lines'), C.num('patterns.0.scale', 'Grid size', 8, 240, 0.5, { unit: 'px' }), C.int('patterns.0.subdiv', 'Subdivisions', 0, 10), C.num('patterns.0.weight', 'Line width', 0, 1, 0.005), C.num('patterns.0.glow', 'Line glow', 0, 1.5), C.num('patterns.0.opacity', 'Grid opacity', 0, 1)],
  },
  {
    id: 'synthwave',
    name: 'Synthwave Grid',
    tags: ['grid', 'neon'],
    state: {
      gradient: { easing: 'smooth', stops: stops([[0, '#0d0221'], [0.35, '#2a0a4a'], [0.6, '#ff2a6d'], [0.78, '#ff9e3d'], [1, '#ffe66d']]) },
      shape: { mode: 'linear', angle: 270, wrap: 'clamp', zoom: 1.3, bands: 0 },
      distort: { warp: 0.05, warpDetail: 2, liquid: 0, seed: 2 },
      patterns: [
        layer('perspective', { scale: 40, weight: 0.12, opacity: 0.9, blend: 'screen', color: '#ff3cf2', horizon: 0.58, glow: 0.7, fade: 0.35, scrollY: -4 }),
        layer('scanlines', { scale: 5, weight: 0.4, opacity: 0.25, blend: 'multiply', color: '#000000' }),
      ],
      effects: { grain: 0.1, glow: 0.6, glowThreshold: 0.45, vignette: 0.45 },
      anim: { evolve: 0, drift: 0 },
    },
    controls: [C.stop(2, 'Sun pink'), C.stop(4, 'Sky glow'), C.color('patterns.0.color', 'Grid'), C.num('patterns.0.horizon', 'Horizon', 0, 1, 0.005), C.num('patterns.0.scale', 'Grid size', 8, 200, 0.5), C.num('patterns.0.glow', 'Grid glow', 0, 1.5), C.int('patterns.0.scrollY', 'Speed', -8, 8, { when: onMotion })],
  },
  {
    id: 'tech-grid',
    name: 'Tech Grid',
    tags: ['grid', 'dots'],
    state: {
      gradient: { stops: stops([[0, '#7df9ff'], [0.15, '#2563eb'], [0.45, '#0b1437'], [1, '#03050d']]) },
      shape: { mode: 'radial', cx: 0.68, cy: 0.42, zoom: 1.1, wrap: 'clamp' },
      distort: { warp: 0.12, warpDetail: 2, liquid: 0, seed: 31 },
      patterns: [layer('grid', { scale: 48, weight: 0.05, opacity: 0.35, blend: 'screen', color: '#6ea8ff', fade: 0.7, dash: 0 })],
      dots: { on: true, layout: 'grid', shape: 'plus', spacing: 48, size: 0.28, opacity: 0.7, color: '#bfe3ff', blend: 'screen', fade: 0.6, flicker: 0.6, flickerSpeed: 2, density: 0.45 },
      effects: { grain: 0.08, glow: 0.5, glowThreshold: 0.5, vignette: 0.35 },
      anim: { evolve: 1, drift: 0.1 },
    },
    controls: [C.stop(0, 'Glow'), C.stop(1, 'Blue'), C.color('patterns.0.color', 'Grid'), C.num('patterns.0.scale', 'Grid size', 8, 200, 0.5, { unit: 'px' }), C.num('dots.spacing', 'Marker spacing', 8, 200, 0.5, { unit: 'px' }), C.num('dots.flicker', 'Flicker', 0, 1), ctl.cx, ctl.cy],
  },
  {
    id: 'graph-paper',
    name: 'Graph Paper',
    tags: ['grid', 'clean'],
    state: {
      gradient: { stops: stops([[0, '#fbfaf6'], [0.6, '#f3efe4'], [1, '#e9e2d0']]) },
      shape: { mode: 'radial', cx: 0.5, cy: 0.4, zoom: 1.6, wrap: 'clamp' },
      distort: { warp: 0, liquid: 0, seed: 1 },
      patterns: [layer('grid', { scale: 80, weight: 0.14, opacity: 0.8, blend: 'multiply', color: '#6b9bd4', subdiv: 5, minor: 0.45 })],
      effects: { grain: 0.1, grainBlend: 'multiply', glow: 0, vignette: 0.1 },
      anim: { evolve: 0, drift: 0 },
    },
    controls: [C.stop(0, 'Paper'), C.color('patterns.0.color', 'Ink'), C.num('patterns.0.scale', 'Grid size', 8, 240, 0.5, { unit: 'px' }), C.int('patterns.0.subdiv', 'Subdivisions', 0, 10), C.num('patterns.0.weight', 'Line width', 0, 1, 0.005), ctl.grain],
  },
  {
    id: 'topographic',
    name: 'Topographic',
    tags: ['grid'],
    state: {
      gradient: { stops: stops([[0, '#1e3a2f'], [0.35, '#4f7a52'], [0.6, '#c9b77a'], [0.85, '#e8dcc0'], [1, '#fbf7ee']]) },
      shape: { mode: 'noise', noiseScale: 1.0, noiseDetail: 3 },
      distort: { warp: 0.2, warpScale: 1, warpDetail: 2, liquid: 0.15, flow: 0.1, seed: 58 },
      effects: { grain: 0.12, glow: 0, vignette: 0.2 },
      patterns: [layer('contours', { scale: 40, weight: 0.2, opacity: 0.6, blend: 'softLight', color: '#ffffff' })],
      anim: { evolve: 1, drift: 0.1 },
    },
    controls: [C.stop(1, 'Valley'), C.stop(2, 'Slope'), C.stop(4, 'Peak'), C.num('patterns.0.scale', 'Contour lines', 2, 200, 1), C.color('patterns.0.color', 'Line color'), C.num('shape.noiseScale', 'Terrain size', 0.2, 6), ctl.warp],
  },
  {
    id: 'neon-tokyo',
    name: 'Neon Tokyo',
    tags: ['grid', 'gradient', 'neon'],
    state: {
      gradient: { stops: stops([[0, '#07010f'], [0.3, '#ff1f8e'], [0.55, '#1a0540'], [0.8, '#00f0ff'], [1, '#07010f']]) },
      shape: { mode: 'conic', angle: -90, cy: 0.62, wrap: 'mirror', repeat: 2 },
      distort: { warp: 0.15, liquid: 0, swirl: 0.12, swirlRadius: 0.6, seed: 9 },
      effects: { grain: 0.1, glow: 0.6, glowThreshold: 0.35, glowRadius: 0.7, vignette: 0.45 },
      patterns: [layer('scanlines', { scale: 5, weight: 0.35, opacity: 0.35, blend: 'multiply', color: '#000000' })],
      anim: { rotate: 1, evolve: 1 },
    },
    controls: [C.stop(1, 'Neon pink'), C.stop(3, 'Neon cyan'), C.stop(2, 'Deep'), C.num('shape.repeat', 'Beams', 0.5, 8), C.num('patterns.0.opacity', 'Scanlines', 0, 1), ctl.glow, ctl.cy],
  },
  {
    id: 'ocean',
    name: 'Ocean Depth',
    tags: ['grid', 'gradient'],
    state: {
      gradient: { stops: stops([[0, '#9ff3ff'], [0.25, '#1fa2c7'], [0.55, '#0a4a74'], [1, '#020c1f']]) },
      shape: { mode: 'radial', cx: 0.5, cy: 0.05, zoom: 1.4, wrap: 'clamp' },
      distort: { ripple: 0.35, rippleFreq: 4, warp: 0.25, warpScale: 1.6, warpDetail: 2, liquid: 0.15, flow: 0.1, seed: 64 },
      effects: { grain: 0.1, glow: 0.35, glowThreshold: 0.55, vignette: 0.3 },
      patterns: [layer('contours', { scale: 50, weight: 0.05, opacity: 0.18, blend: 'screen', color: '#bff8ff', scrollY: 1 })],
      anim: { rippleSpeed: 1, evolve: 1 },
    },
    controls: [C.stop(0, 'Surface'), C.stop(1, 'Water'), C.stop(3, 'Deep'), C.num('distort.ripple', 'Ripples', 0, 1.5), C.num('distort.rippleFreq', 'Ripple rings', 0.5, 30, 0.1), ctl.cx, ctl.cy],
  },

  // ---- Dots
  {
    id: 'led-matrix',
    name: 'LED Matrix',
    tags: ['dots'],
    state: {
      gradient: { space: 'oklch', stops: stops([[0, '#ff006e', 0.15, 0.25], [0.35, '#8338ec', 0.75, 0.2], [0.7, '#3a86ff', 0.35, 0.8], [1, '#ffbe0b', 0.85, 0.8]]) },
      shape: { mode: 'mesh', meshSoftness: 1.5 },
      distort: { warp: 0.25, warpDetail: 2, liquid: 0.1, seed: 44 },
      dots: { on: true, layout: 'grid', shape: 'circle', colorMode: 'image', blend: 'normal', opacity: 1, spacing: 14, size: 0.72, softness: 0.25, matte: 0.93, flicker: 0.25, flickerSpeed: 3 },
      effects: { grain: 0.05, glow: 0.8, glowThreshold: 0.25, glowRadius: 0.3, vignette: 0.3 },
      anim: { meshMotion: 0.4, evolve: 1 },
    },
    controls: [C.stop(0, 'Color 1'), C.stop(1, 'Color 2'), C.stop(2, 'Color 3'), C.stop(3, 'Color 4'), C.num('dots.spacing', 'LED spacing', 4, 60, 0.5, { unit: 'px' }), C.num('dots.size', 'LED size', 0.1, 1.2, 0.005), C.num('dots.matte', 'Dark gaps', 0, 1), C.num('dots.flicker', 'Flicker', 0, 1)],
  },
  {
    id: 'halftone-bloom',
    name: 'Halftone Bloom',
    tags: ['dots'],
    state: {
      gradient: { stops: stops([[0, '#fff4e6'], [0.35, '#ffb199'], [0.7, '#ff4f6d'], [1, '#6b0f3a']]) },
      shape: { mode: 'radial', cx: 0.62, cy: 0.45, zoom: 1.3, wrap: 'clamp' },
      distort: { warp: 0.15, warpDetail: 2, liquid: 0, seed: 7 },
      dots: { on: true, layout: 'grid', shape: 'circle', colorMode: 'solid', color: '#2b0a1f', blend: 'multiply', opacity: 0.85, spacing: 18, size: 1.1, halftone: 1, rotation: 45, softness: 0.05 },
      effects: { grain: 0.12, glow: 0, vignette: 0 },
      anim: { evolve: 1, drift: 0.2 },
    },
    controls: [C.color('dots.color', 'Ink'), C.stop(0, 'Paper'), C.stop(2, 'Bloom'), C.num('dots.spacing', 'Dot spacing', 4, 60, 0.5, { unit: 'px' }), C.num('dots.rotation', 'Screen angle', -180, 180, 0.5, { unit: '°' }), ctl.cx, ctl.cy],
  },
  {
    id: 'dot-wave',
    name: 'Dot Wave',
    tags: ['dots'],
    state: {
      gradient: { stops: stops([[0, '#1d1b4b'], [0.5, '#0c0b24'], [1, '#050510']]) },
      shape: { mode: 'radial', cx: 0.5, cy: 0.5, zoom: 1.2, wrap: 'clamp' },
      distort: { warp: 0.05, liquid: 0, seed: 3 },
      dots: { on: true, layout: 'radial', shape: 'circle', colorMode: 'solid', color: '#c7d2fe', blend: 'screen', opacity: 0.9, spacing: 22, size: 0.4, wave: 0.85, waveFreq: 4, waveSpeed: 2, fade: 0.55, scrollX: 1 },
      effects: { grain: 0.08, glow: 0.4, glowThreshold: 0.4, vignette: 0.3 },
      anim: { evolve: 0, drift: 0 },
    },
    controls: [C.color('dots.color', 'Dots'), C.stop(0, 'Center'), C.num('dots.spacing', 'Ring spacing', 6, 80, 0.5, { unit: 'px' }), C.num('dots.size', 'Dot size', 0.05, 1.2, 0.005), C.num('dots.wave', 'Wave', 0, 1), C.num('dots.waveFreq', 'Wave rings', 0.5, 16, 0.1), ctl.cx, ctl.cy],
  },
  {
    id: 'retro-sunset',
    name: 'Retro Sunset',
    tags: ['dots', 'gradient'],
    state: {
      gradient: { easing: 'smooth', stops: stops([[0, '#2b1055'], [0.35, '#7c2a7a'], [0.6, '#ff5f6d'], [0.8, '#ffa36c'], [1, '#ffe29a']]) },
      shape: { mode: 'linear', angle: 90, wrap: 'clamp', bands: 9, feather: 0.12 },
      distort: { warp: 0.05, liquid: 0, waves: 0.12, wavesFreq: 1.5, wavesAngle: 0, seed: 1 },
      effects: { grain: 0.18, glow: 0.1, vignette: 0.3 },
      patterns: [layer('halftone', { scale: 9, weight: 0.45, opacity: 0.3, blend: 'softLight', color: '#1a0633' })],
      anim: { wavesSpeed: 1, evolve: 0, drift: 0 },
    },
    controls: [C.stop(0, 'Sky'), C.stop(2, 'Sun'), C.stop(4, 'Glow'), C.int('shape.bands', 'Bands', 0, 32), C.num('shape.feather', 'Band softness', 0, 1), C.num('patterns.0.scale', 'Halftone size', 2, 40, 0.5)],
  },
  {
    id: 'paper',
    name: 'Risograph',
    tags: ['dots'],
    state: {
      gradient: { easing: 'smooth', stops: stops([[0, '#f4efe6'], [0.4, '#ffb4a2'], [0.7, '#3d5afe'], [1, '#1b1b3a']]) },
      shape: { mode: 'curves', curveX: [[0, 0.2], [0.5, 0.7], [1, 0.4]], curveY: [[0, 0], [1, 1]], balance: 0.6 },
      distort: { warp: 0.15, liquid: 0, seed: 2 },
      effects: { grain: 0.22, grainSize: 1.5, grainBlend: 'overlay', grainMono: true, glow: 0, vignette: 0 },
      patterns: [layer('halftone', { scale: 7, weight: 0.6, opacity: 0.35, blend: 'multiply', color: '#1b1b3a', rotation: 15 })],
      adjust: { contrast: 1.05 },
    },
    controls: [C.stop(0, 'Paper'), C.stop(2, 'Blue ink'), C.stop(1, 'Pink ink'), C.color('patterns.0.color', 'Halftone ink'), C.num('patterns.0.scale', 'Halftone size', 2, 40, 0.5), ctl.grain],
  },

  // ---- Sparkle
  {
    id: 'cosmic-glitter',
    name: 'Cosmic Glitter',
    tags: ['sparkle'],
    state: {
      gradient: { stops: stops([[0, '#f3b8ff'], [0.15, '#6a3df0'], [0.45, '#140b3c'], [1, '#02010a']]) },
      shape: { mode: 'radial', cx: 0.62, cy: 0.38, zoom: 1.1, wrap: 'clamp' },
      distort: { warp: 0.3, warpScale: 1.6, warpDetail: 4, liquid: 0.25, flow: 0.3, seed: 99 },
      effects: { grain: 0.15, glow: 0.4, glowThreshold: 0.4, vignette: 0.35 },
      glitter: { amount: 0.35, spacing: 26, size: 1.2, rays: 0.8, tint: 0.4, brightness: 1.4, twinkle: 2 },
      anim: { evolve: 1, drift: 0.15 },
    },
    controls: [C.stop(1, 'Nebula'), C.stop(0, 'Glow'), C.stop(2, 'Space'), C.num('glitter.amount', 'Glitter', 0, 1, 0.005), C.num('glitter.size', 'Sparkle size', 0.3, 12, 0.05), C.int('glitter.twinkle', 'Twinkle', 0, 8, { when: onMotion }), ctl.warp],
  },
  {
    id: 'starfield',
    name: 'Starfield',
    tags: ['sparkle', 'dots'],
    state: {
      gradient: { stops: stops([[0, '#4a2f9e'], [0.3, '#1a1f5c'], [0.65, '#080b26'], [1, '#010208']]) },
      shape: { mode: 'radial', cx: 0.32, cy: 0.7, zoom: 1.3, wrap: 'clamp' },
      distort: { warp: 0.35, warpScale: 1.2, warpDetail: 3, liquid: 0.3, flow: 0.2, seed: 140 },
      dots: { on: true, layout: 'scatter', shape: 'circle', color: '#ffffff', blend: 'screen', opacity: 1, spacing: 16, size: 0.2, sizeVar: 0.9, density: 0.55, softness: 0.35, flicker: 0.7, flickerSpeed: 3 },
      glitter: { amount: 0.3, shape: 'star6', spacing: 56, size: 2.2, rays: 1.2, brightness: 1.7, tint: 0.2, twinkle: 2 },
      effects: { grain: 0.1, glow: 0.35, glowThreshold: 0.5, vignette: 0.3 },
      anim: { evolve: 1, drift: 0.1 },
    },
    controls: [C.stop(0, 'Nebula'), C.stop(1, 'Deep'), C.num('dots.density', 'Stars', 0.02, 1), C.num('dots.flicker', 'Twinkle', 0, 1), C.num('glitter.amount', 'Bright stars', 0, 1, 0.005), ctl.warp, ctl.cx, ctl.cy],
  },
  {
    id: 'holographic',
    name: 'Holographic',
    tags: ['sparkle', 'gradient', 'chromatic'],
    state: {
      gradient: { space: 'oklch', stops: stops([[0, '#ffc6f0'], [0.2, '#b5c7ff'], [0.4, '#a8fff0'], [0.6, '#fffab0'], [0.8, '#ffc4a8'], [1, '#d7b3ff']]) },
      shape: { mode: 'noise', noiseScale: 0.8, noiseDetail: 2, wrap: 'mirror', repeat: 2.2 },
      distort: { warp: 0.35, warpScale: 1, warpDetail: 2, liquid: 0.3, flow: 0.15, seed: 77 },
      effects: { grain: 0.1, chroma: 0.35, glow: 0.2, glowThreshold: 0.8, vignette: 0 },
      glitter: { amount: 0.25, spacing: 30, size: 1.1, brightness: 1.2 },
      anim: { cycle: 1, evolve: 1 },
    },
    controls: [C.stop(0, 'Pink'), C.stop(2, 'Mint'), C.stop(4, 'Peach'), C.num('shape.repeat', 'Bands', 0.5, 8), C.num('effects.chroma', 'Color fringe', 0, 1, 0.005), C.num('glitter.amount', 'Glitter', 0, 1, 0.005), ctl.warp],
  },

  // ---- Particles, light beams and chrome
  {
    id: 'stardust-ring',
    name: 'Stardust Ring',
    tags: ['space'],
    pro: true,
    state: {
      gradient: { stops: stops([[0, '#020308'], [0.6, '#0a0f24'], [1, '#1b1542']]) },
      shape: { mode: 'radial', cx: 0.5, cy: 0.55, zoom: 1.7 },
      distort: { warp: 0.12, warpScale: 1.1, warpDetail: 3, liquid: 0 },
      elements: [
        {
          type: 'particles', x: 0.5, y: 0.52, size: 0.38, layout: 'ring', density: 72, spread: 0.1, dotSize: 0.26, squash: 0.34, tilt: -14,
          brightness: 1.8, haze: 0.9, twinkle: 3, flicker: 0.6, spin: 1, seed: 4, color: '#ffffff', glowColor: '#7fa8ff', accent: '#ffb86b',
        },
        { type: 'sun', style: 'sun', x: 0.5, y: 0.52, size: 0.03, glow: 1.1, glowSize: 0.45, softness: 0.01, rim: 0, color: '#fff6e8', glowColor: '#5f7fff', rimColor: '#ffffff' },
      ],
      effects: { glow: 0.45, glowThreshold: 0.6, grain: 0.05, vignette: 0.35 },
      anim: { evolve: 1, drift: 0.15 },
    },
    controls: [
      C.elColor(0, 'color', 'Specks'), C.elColor(0, 'glowColor', 'Outer specks'), C.elColor(0, 'accent', 'Accent'), C.elColor(1, 'glowColor', 'Star glow'),
      C.el(0, 'size', 'Ring size', 0.05, 1, 0.001), C.el(0, 'squash', 'Tip back', 0.2, 1, 0.005), C.el(0, 'tilt', 'Tilt', -180, 180, 0.5, { unit: '°' }),
      C.el(0, 'density', 'Density', 6, 120, 1, { integer: true }), C.el(0, 'spread', 'Ring width', 0.02, 1, 0.005), C.el(0, 'haze', 'Haze', 0, 3),
      C.int('elements.0.spin', 'Spin', -6, 6, { when: onMotion }),
    ],
  },
  {
    id: 'galaxy',
    name: 'Galaxy',
    tags: ['space'],
    pro: true,
    state: {
      gradient: { stops: stops([[0, '#010105'], [0.55, '#0b0820'], [1, '#221036']]) },
      shape: { mode: 'radial', cx: 0.5, cy: 0.5, zoom: 1.5 },
      elements: [{
        type: 'particles', x: 0.5, y: 0.5, size: 0.46, layout: 'spiral', density: 96, spread: 0.42, dotSize: 0.24, arms: 2, twist: 1.6,
        squash: 0.55, tilt: 22, brightness: 1.5, haze: 1.4, twinkle: 2, flicker: 0.4, spin: 1, seed: 11, color: '#fff1d6', glowColor: '#6f9dff', accent: '#ff8fc0',
      }],
      glitter: { amount: 0.05, shape: 'star', size: 1.2, brightness: 1.5, twinkle: 2, flicker: 0.6, spacing: 60 },
      effects: { glow: 0.55, glowThreshold: 0.55, grain: 0.05, vignette: 0.3 },
      anim: { evolve: 0, drift: 0 },
    },
    controls: [
      C.elColor(0, 'color', 'Core'), C.elColor(0, 'glowColor', 'Arms'), C.elColor(0, 'accent', 'Accent'),
      C.el(0, 'arms', 'Arms', 1, 12, 1, { integer: true }), C.el(0, 'twist', 'Twist', -4, 4), C.el(0, 'spread', 'Arm width', 0.02, 1, 0.005),
      C.el(0, 'size', 'Size', 0.05, 1.2, 0.001), C.el(0, 'squash', 'Tip back', 0.2, 1, 0.005), C.el(0, 'haze', 'Haze', 0, 3),
      C.int('elements.0.spin', 'Spin', -6, 6, { when: onMotion }),
    ],
  },
  {
    id: 'god-rays',
    name: 'God Rays',
    tags: ['light'],
    pro: true,
    state: {
      gradient: { stops: stops([[0, '#02080b'], [0.5, '#0b2530'], [1, '#1f4c52']]) },
      shape: { mode: 'linear', angle: 90 },
      distort: { warp: 0.25, warpScale: 1.4, warpDetail: 4, liquid: 0.1 },
      elements: [{
        type: 'beams', x: 0.22, y: -0.12, size: 1.5, angle: 68, spread: 26, count: 8, sharpness: 0.75, fog: 0.75, fogScale: 2.4,
        brightness: 1.1, falloff: 1.1, dust: 0.7, glow: 0.5, speed: 1, seed: 3, color: '#fff0c8', hazeColor: '#6fb6c8', glowColor: '#fff6dd',
      }],
      effects: { glow: 0.3, glowThreshold: 0.6, grain: 0.07, grainBlend: 'softLight', vignette: 0.3 },
      anim: { evolve: 1, drift: 0.2 },
    },
    controls: [
      C.elColor(0, 'color', 'Light'), C.elColor(0, 'hazeColor', 'Fog'), C.stop(0, 'Shadows'), C.stop(2, 'Background'),
      C.el(0, 'x', 'Source X', -0.5, 1.5, 0.001), C.el(0, 'angle', 'Direction', -180, 180, 0.5, { unit: '°' }), C.el(0, 'spread', 'Spread', 2, 120, 0.5, { unit: '°' }),
      C.el(0, 'count', 'Shafts', 1, 30, 0.1), C.el(0, 'fog', 'Fog', 0, 1), C.el(0, 'dust', 'Dust', 0, 2), C.el(0, 'brightness', 'Brightness', 0, 4),
    ],
  },
  {
    id: 'stage-lights',
    name: 'Stage Lights',
    tags: ['light', 'neon'],
    pro: true,
    state: {
      gradient: { stops: stops([[0, '#050208'], [0.6, '#12061f'], [1, '#2a0b35']]) },
      shape: { mode: 'linear', angle: 90 },
      distort: { warp: 0.2, warpScale: 1.2 },
      elements: [
        {
          type: 'beams', x: 0.08, y: -0.06, size: 1.3, angle: 58, spread: 9, count: 4, sharpness: 0.3, fog: 0.8, fogScale: 3,
          brightness: 1.4, falloff: 1.4, dust: 0.5, glow: 0.8, speed: 1, seed: 5, color: '#ff4fd8', hazeColor: '#7a2cff', glowColor: '#ffd0f4',
        },
        {
          type: 'beams', x: 0.92, y: -0.06, size: 1.3, angle: 122, spread: 9, count: 4, sharpness: 0.3, fog: 0.8, fogScale: 3,
          brightness: 1.4, falloff: 1.4, dust: 0.5, glow: 0.8, speed: 1, seed: 8, color: '#39d5ff', hazeColor: '#2c5bff', glowColor: '#d0f4ff',
        },
      ],
      effects: { glow: 0.5, glowThreshold: 0.5, grain: 0.06, vignette: 0.35 },
      anim: { evolve: 1, drift: 0.2 },
      tracks: [
        wave('elements.0.angle', 48, 70, { label: 'Direction', min: -180, max: 180 }),
        wave('elements.1.angle', 132, 110, { label: 'Direction', min: -180, max: 180 }),
      ],
    },
    controls: [
      C.elColor(0, 'color', 'Left light'), C.elColor(1, 'color', 'Right light'), C.elColor(0, 'hazeColor', 'Left fog'), C.elColor(1, 'hazeColor', 'Right fog'),
      C.el(0, 'spread', 'Beam width', 2, 60, 0.5, { unit: '°' }), C.el(1, 'spread', 'Right beam width', 2, 60, 0.5, { unit: '°' }), C.num('effects.glow', 'Glow', 0, 2),
    ],
  },
  {
    id: 'chrome-drop',
    name: 'Chrome Drop',
    tags: ['3d'],
    pro: true,
    state: {
      gradient: { space: 'oklch', stops: stops([[0, '#2a1450', 0.15, 0.15], [0.35, '#ff6fb1', 0.8, 0.25], [0.7, '#ffb08a', 0.25, 0.8], [1, '#b9a6ff', 0.85, 0.85]]) },
      shape: { mode: 'mesh', meshSoftness: 1.1 },
      distort: { warp: 0.2, warpScale: 0.8, warpDetail: 3 },
      elements: [{
        type: 'blob', x: 0.5, y: 0.5, size: 0.26, blobs: 3, gooey: 0.4, wobble: 0.35, orbit: 0.6, reflect: 0.7, bands: 1.4, horizon: 0.05,
        highlight: 1.2, rim: 0.8, shadow: 0.35, depth: 0.7, morph: 1, seed: 2, color: '#fff2fb', shadowColor: '#3a1f5c', rimColor: '#ffd2ec',
      }],
      effects: { grain: 0.06, grainBlend: 'softLight', vignette: 0.15 },
      anim: { meshMotion: 0.35, evolve: 1, drift: 0.1 },
    },
    controls: [
      C.elColor(0, 'color', 'Sky'), C.elColor(0, 'shadowColor', 'Ground'), C.elColor(0, 'rimColor', 'Rim'), C.stop(1, 'Pink'), C.stop(2, 'Peach'), C.stop(3, 'Lilac'),
      C.el(0, 'size', 'Size', 0.02, 0.8, 0.001), C.el(0, 'reflect', 'Reflect gradient', 0, 1), C.el(0, 'blobs', 'Drops', 1, 5, 1, { integer: true }),
      C.el(0, 'wobble', 'Wobble', 0, 1.5), C.int('elements.0.morph', 'Morph', 0, 6, { when: onMotion }),
    ],
  },
  {
    id: 'liquid-metal',
    name: 'Liquid Metal',
    tags: ['3d'],
    pro: true,
    state: {
      gradient: { stops: stops([[0, '#08080a'], [0.6, '#17171b'], [1, '#2c2c33']]) },
      shape: { mode: 'radial', cx: 0.5, cy: 0.45, zoom: 1.4 },
      elements: [{
        type: 'blob', x: 0.5, y: 0.5, size: 0.25, blobs: 4, gooey: 0.5, wobble: 0.2, orbit: 0.65, reflect: 0, bands: 1.6, horizon: -0.1,
        highlight: 1.6, rim: 0.7, shadow: 0.5, depth: 0.85, morph: 1, seed: 6, color: '#f4f6fa', shadowColor: '#15171c', rimColor: '#c9d6ff',
      }],
      effects: { grain: 0.05, vignette: 0.3 },
      anim: { evolve: 0, drift: 0 },
    },
    controls: [
      C.elColor(0, 'color', 'Sky'), C.elColor(0, 'shadowColor', 'Ground'), C.elColor(0, 'rimColor', 'Rim'), C.stop(2, 'Background'),
      C.el(0, 'size', 'Size', 0.02, 0.8, 0.001), C.el(0, 'blobs', 'Drops', 1, 5, 1, { integer: true }), C.el(0, 'orbit', 'Spread', 0, 1.2),
      C.el(0, 'bands', 'Reflections', 1, 8, 0.1), C.el(0, 'gooey', 'Gooeyness', 0.02, 1), C.int('elements.0.morph', 'Morph', 0, 6, { when: onMotion }),
    ],
  },

  // ---- Type
  {
    id: 'frosted-title',
    name: 'Frosted Title',
    tags: ['type', 'glass'],
    pro: true,
    state: {
      gradient: { stops: stops([[0, '#12072e', 0.08, 0.1], [0.25, '#ff4f8b', 0.3, 0.3], [0.45, '#6a3df0', 0.78, 0.22], [0.65, '#ffb35c', 0.68, 0.8], [0.85, '#23c8d8', 0.2, 0.82], [1, '#12072e', 0.93, 0.95]]) },
      shape: { mode: 'mesh', meshSoftness: 1.7 },
      distort: { warp: 0.15, warpScale: 0.9, warpDetail: 2, liquid: 0.05, seed: 3 },
      glass: { style: 'clear', maskShape: 'card', maskX: 0.5, maskY: 0.5, maskW: 0.95, maskH: 0.56, maskRadius: 0.06, maskBlur: 0.45, maskTint: 0.1, maskRim: 0.9, maskShadow: 0.35, maskRefract: 0.35, maskBevel: 0.035, dispersion: 0.25 },
      text: { on: true, content: 'HUELOOP', font: 'sans', weight: 900, size: 0.28, spacing: 0.02, color: '#ffffff', x: 0.5, y: 0.5, place: 'behind' },
      effects: { grain: 0.06, grainBlend: 'softLight', vignette: 0.1 },
      anim: { meshMotion: 0.4, evolve: 1, drift: 0.1 },
    },
    controls: [
      C.color('text.color', 'Text'), C.num('text.size', 'Text size', 0.02, 0.6, 0.001), C.num('text.spacing', 'Letter spacing', -0.1, 1, 0.005),
      C.num('glass.maskW', 'Card width', 0.05, 3, 0.005), C.num('glass.maskH', 'Card height', 0.05, 2, 0.005), C.num('glass.maskBlur', 'Frost', 0, 1, 0.005),
      C.stop(1, 'Pink'), C.stop(2, 'Violet'), C.stop(3, 'Amber'), C.stop(4, 'Cyan'),
    ],
  },
  {
    id: 'lock-screen',
    name: 'Lock Screen',
    tags: ['type'],
    pro: true,
    state: {
      // Laid out for a phone: on a story it fills the screen as made (Renderer.frameFit).
      objectFrame: 0.5625,
      gradient: { space: 'oklch', stops: stops([[0, '#1a0b3d', 0.2, 0.12], [0.4, '#6d4bff', 0.85, 0.3], [0.7, '#ff7eb3', 0.2, 0.75], [1, '#ffd2a1', 0.8, 0.9]]) },
      shape: { mode: 'mesh', meshSoftness: 1.3 },
      distort: { warp: 0.3, warpScale: 0.7, warpDetail: 3, liquid: 0.15, blur: 0.2 },
      text: { on: true, content: '{time}', font: 'sans', weight: 200, size: 0.3, spacing: -0.02, color: '#ffffff', glow: 0.25, glowColor: '#ffffff', x: 0.5, y: 0.34, opacity: 0.92, place: 'over' },
      effects: { grain: 0.07, grainBlend: 'softLight', vignette: 0.12 },
      anim: { meshMotion: 0.4, evolve: 1, drift: 0.15 },
    },
    controls: [
      C.color('text.color', 'Clock'), C.num('text.size', 'Clock size', 0.02, 0.6, 0.001), C.num('text.y', 'Clock height', 0, 1, 0.001), C.num('text.weight', 'Weight', 100, 900, 100, { integer: true }),
      C.stop(0, 'Night'), C.stop(1, 'Violet'), C.stop(2, 'Pink'), C.stop(3, 'Peach'),
    ],
  },
];

// ---- Holiday glow, 2026-11-17: a limited holiday drop. The holidays brought in only through color
// and light (candlelight, fairy lights, gold, pine, wine, frost), in Hueloop's own styles: velvet
// flames, fluted and frosted glass, bokeh, dither dots, light leaks, sparkler trails, lumen columns
// and line fields. Each starts from a preset of that style (its controls too) with its colors and a
// few settings changed. They're listed until HOLIDAY.ends; after that they leave the preset lists
// (a design or a link made with one still opens, since a design carries its whole state).
export const HOLIDAY = { id: 'holiday', label: 'Holiday glow', ends: '2027-01-07T00:00:00+02:00' };
/** True while the holiday drop is on. */
export const holidayOn = (now = Date.now()) => now < Date.parse(HOLIDAY.ends);
{
  const base = (id) => SCENE_PRESETS.find((p) => p.id === id);
  const jclone = (o) => JSON.parse(JSON.stringify(o));
  const hol = (id, name, from, edit, o = {}) => {
    const b = base(from);
    const state = jclone(b.state);
    edit(state);
    return { id, name, tags: ['new', 'holiday', ...(o.tags || [])], added: '2026-11-17', limited: HOLIDAY.ends, ...(o.pro ? { pro: true } : {}), state, controls: o.controls || b.controls };
  };
  const recolor = (s, cols) => s.gradient.stops.forEach((st, i) => { st.color = cols[i % cols.length]; });
  const grainy = (s, o = {}) => { s.effects = { ...s.effects, grain: 0.14, grainSize: 1.2, grainMono: true, ...o }; };
  const HOLIDAY_PRESETS = [
    // Fairy lights seen through ribbed glass, like a lit window at night.
    hol('hol-window-lights', 'Window Lights', 'holiday-lights', (s) => {
      recolor(s, ['#8a1020', '#e8a848', '#0f4a2c', '#d0502c']);
      s.dots = { ...s.dots, size: 0.8, density: 0.55, matte: 0.9 };
      s.glass = { style: 'reeded', count: 46, strength: 2.6, curve: 0.25, light: 2.2, shadow: 1, angle: 0, wave: 0, irregular: 0, sway: 0.02, swayCycles: 1, maskShape: 'none' };
      grainy(s, { glow: 0.6, vignette: 0.35 });
    }, { pro: true, tags: ['glass', 'dots'] }),
    // Velvet flames in evergreen and gold, and in burgundy with a gold tip.
    hol('hol-velvet-pine', 'Velvet Pine', 'flame-orchid', (s) => recolor(s, ['#010604', '#04241a', '#0b4a30', '#2f7a45', '#c9a54e', '#f6e6b4']), { tags: ['flame'] }),
    hol('hol-mulled-wine', 'Mulled Wine', 'flame-orchid', (s) => {
      recolor(s, ['#070102', '#2a0408', '#6e0d1a', '#b0222c', '#e88a4a', '#fbd9a0']);
      Object.assign(s.style.flame, { lean: 20, seed: 9 });
    }, { tags: ['flame'] }),
    hol('hol-silver-tinsel', 'Silver Tinsel', 'flame-gilded-ribbons', (s) => recolor(s, ['#020308', '#141a2c', '#4a5a7a', '#b8c6e0', '#f4f8ff']), { tags: ['flame'] }),
    // Ribbed glass over ruby and gold.
    hol('hol-ruby-glass', 'Ruby Glass', 'fluted-crimson-veil', (s) => recolor(s, ['#120405', '#c8202a', '#e0a040', '#8a1020', '#0e0506', '#f2c070', '#b01c2c', '#2a0a0c']), { tags: ['fluted', 'glass'] }),
    // Snow falling behind frosted glass.
    hol('hol-frosted-window', 'Frosted Window', 'snowfall', (s) => {
      recolor(s, ['#071226', '#1d3c66', '#9cc0e6']);
      s.dots = { ...s.dots, size: 0.22, density: 0.6, opacity: 0.95 };
      s.glass = { style: 'frosted', strength: 0.45, count: 20, frost: 0.3 };
      grainy(s, { glow: 0.3, vignette: 0.35 });
    }, { tags: ['dots', 'glass'] }),
    // Gold lights out of focus: champagne on black, and warm lights over pine green.
    hol('hol-champagne', 'Champagne Bokeh', 'holiday-lights', (s) => {
      s.gradient.stops.forEach((st, i) => { st.color = ['#e8c27a', '#fff1cf', '#b8862e', '#f4d9a0'][i]; });
      s.dots = { ...s.dots, size: 0.4, density: 0.75, matte: 0.97 };
      grainy(s, { glow: 0.7, vignette: 0.6 });
    }, { tags: ['dots', 'sparkle'] }),
    hol('hol-pine-lights', 'Pine Lights', 'holiday-lights', (s) => {
      recolor(s, ['#03140c', '#0b3a22', '#062818', '#124a2c']);
      s.dots = { ...s.dots, colorMode: 'solid', color: '#ffd690', blend: 'screen', matte: 0, size: 0.5, density: 0.6, softness: 0.6 };
      grainy(s, { glow: 0.55, vignette: 0.45 });
    }, { tags: ['dots'] }),
    // A glowing ornament made of dots, in red and gold, and an icy snow globe.
    hol('hol-dither-bauble', 'Dither Bauble', 'dither-ember-orb', (s) => {
      recolor(s, ['#050102', '#3a0610', '#c8202e', '#ffd28a']);
      Object.assign(s.style.dither, { size: 1.1 });
    }, { tags: ['dither'] }),
    hol('hol-snow-globe', 'Snow Globe', 'dither-ember-orb', (s) => {
      recolor(s, ['#02040a', '#0e2240', '#5a8ac8', '#eaf4ff']);
      Object.assign(s.style.dither, { size: 1.1, glow: 1.3 });
    }, { pro: true, tags: ['dither'] }),
    // A light leak tuned to a candle flame in the dark.
    hol('hol-candlelight', 'Candlelight', 'cosmic-molten-glow', (s) => grainy(s, { grain: 0.18, vignette: 0.6 }), { tags: ['cosmic'] }),
    // The northern lights over a winter night.
    hol('hol-polar-aurora', 'Polar Aurora', 'cosmic-green-aurora', (s) => {
      recolor(s, ['#bff5e0', '#8ee6c8', '#4fb89a', '#2a6e74', '#06142a', '#0a1c38', '#1c3e5a', '#6fd0b4', '#050e22', '#0c2040']);
      Object.assign(s.elements[0], { color: '#eafff6', rimColor: '#a8f0d8', hazeColor: '#7ee0c0', fillColor: '#04102a' });
    }, { tags: ['cosmic'] }),
    // Sparkler trails in silver.
    hol('hol-silver-sparkler', 'Silver Sparkler', 'lx-gold-sparkler', (s) => {
      recolor(s, ['#0a1020', '#030407', '#05070c', '#030406', '#06080e', '#0c1222', '#0e1426']);
      for (const e of s.elements || []) Object.assign(e, { color: '#ffffff', glowColor: '#bcd4ff', accent: '#7a9ae0' });
    }, { tags: ['longexp'] }),
    // Glass columns lit like candles, on burgundy.
    hol('hol-golden-candles', 'Golden Candles', 'lumen-frost-columns', (s) => {
      recolor(s, ['#0c0204', '#2a0810']);
      Object.assign(s.elements[0], { count: 5, size: 0.5, color: '#fff0c8', glowColor: '#ffc46a', accent: '#b8642a' });
    }, { pro: true, tags: ['lumen'] }),
    // Fine strokes bursting out like a firework, gold on a midnight blue.
    hol('hol-firework', 'Gold Firework', 'lines-ember-burst', (s) => {
      recolor(s, ['#02040c', '#1a1a3a', '#e8b850', '#fff4d6']);
      Object.assign(s.style.linefield, { intensity: 1.5, cy: 0.45 });
      s.effects = { ...s.effects, glow: 0.3 };
    }, { pro: true, tags: ['linefield'] }),
    // Gold dust and twinkling stars on a warm night.
    hol('hol-stardust', 'Gold Stardust', 'starfield', (s) => {
      recolor(s, ['#a87a30', '#4a3212', '#140d05', '#030201']);
      s.dots = { ...s.dots, color: '#ffe6b0', density: 0.65 };
      s.glitter = { ...s.glitter, tint: 0.7, amount: 0.45 };
      s.effects = { ...s.effects, glow: 0.5 };
    }, { tags: ['sparkle', 'dots'] }),
  ];
  if (holidayOn()) {
    // Two older presets join them while it's on (they stay where they are when it ends).
    for (const id of ['holiday-lights', 'lx-gold-sparkler']) base(id).tags.push('holiday');
    SCENE_PRESETS.push(...HOLIDAY_PRESETS);
  } else PRESET_CATEGORIES.splice(PRESET_CATEGORIES.findIndex((c) => c.id === HOLIDAY.id), 1);
}

// ---- GTA 6 style ("Neon coast"), 2026-11-18: a sunset coast after dark. Hot pink and orange skies over the sea,
// palm silhouettes, pink clouds, a neon skyline, light trails, pool light through wavy glass and
// blinds at dusk. The palms are Hueloop's own pictures (pictures/coast-*.webp: silhouettes with a
// clear sky, drawn in one color over the design, so they take any color).
// It came out the week a much-awaited game set on such a coast did, and carries that game's name the
// way people search for it ("GTA 6 style": a look, not Rockstar's own work; the pages say so).
// `out` is the game's day: the pop-up card says so from then (js/ui/nudge.js), until `until`.
export const COAST = { id: 'coast', label: 'GTA 6', out: '2026-11-19', until: '2026-12-10T00:00:00Z' };
/** True while the pop-up card for the collection is on. */
export const coastTrendOn = (now = Date.now()) => now < Date.parse(COAST.until);
{
  const base = (id) => SCENE_PRESETS.find((p) => p.id === id);
  const jclone = (o) => JSON.parse(JSON.stringify(o));
  const tagsOf = (o) => ['new', 'coast', 'sunset', 'miami', 'vice', ...(o.tags || [])];
  const meta = (o) => ({ added: '2026-11-18', ...(o.pro ? { pro: true } : {}) });
  /** A preset built on an existing one: its state, edited. */
  const coast = (id, name, from, edit, o = {}) => {
    const b = base(from);
    const state = jclone(b.state);
    edit(state);
    return { id, name, tags: tagsOf(o), ...meta(o), state, controls: o.controls || b.controls };
  };
  /** A preset made from scratch. */
  const scene = (id, name, state, controls, o = {}) => ({ id, name, tags: tagsOf(o), ...meta(o), state, controls });
  const recolor = (s, cols) => s.gradient.stops.forEach((st, i) => { st.color = cols[i % cols.length]; });
  const sky = (list) => ({ space: 'oklab', stops: stops(list) });
  /** Palm silhouettes over the design, in one color. */
  const palms = (pic, tint = '#140620', o = {}) => ({ on: true, asset: `img-pic-coast-${pic}`, name: 'Palms', fit: 'cover', x: 0.5, y: 0.5, scale: 1, rotation: 0, opacity: 1, blend: 'normal', place: 'over', distort: false, fill: true, tint, ...o });
  const sun = (o = {}) => ({ type: 'sun', style: 'sun', x: 0.5, y: 0.7, size: 0.11, glowSize: 0.55, glow: 0.8, rim: 0, softness: 0.015, color: '#fff6d8', glowColor: '#ff7a3a', ...o });
  // The sun breathes: its glow swells and settles once a loop.
  const breathe = (lo, hi) => [wave('elements.0.glow', lo, hi, { label: 'Sun glow', min: 0, max: 2 })];
  const film = (o = {}) => ({ grain: 0.1, grainSize: 1.1, grainMono: true, glow: 0.3, glowThreshold: 0.6, vignette: 0.22, ...o });
  const SUNSET = [[0, '#170a3d'], [0.28, '#4a1a7a'], [0.5, '#c2287e'], [0.66, '#ff5a5a'], [0.8, '#ff9a3c'], [0.92, '#ffd070'], [1, '#fff0b8']];
  const skyControls = (n, extra = []) => [
    C.stops([0, 1], 'Night sky'), C.stops([2, 3], 'Pink'), C.stops(Array.from({ length: n - 4 }, (_, i) => i + 4), 'Horizon'),
    C.elColor(0, 'color', 'Sun'), C.elColor(0, 'glowColor', 'Sun glow'), C.el(0, 'size', 'Sun size', 0.02, 0.4, 0.001), C.el(0, 'y', 'Sun height', 0, 1, 0.001),
    C.color('image.tint', 'Palms'), ...extra, C.num('effects.grain', 'Grain', 0, 0.5),
  ];
  const COAST_PRESETS = [
    // The sun going down behind a row of palms.
    scene('coast-ocean-drive', 'Ocean Drive', {
      gradient: sky(SUNSET),
      shape: { mode: 'linear', angle: 90, wrap: 'clamp' },
      distort: { warp: 0.04, warpScale: 0.8, liquid: 0 },
      elements: [sun()],
      image: palms('palms'),
      effects: film(),
      anim: { evolve: 1, drift: 0.1 },
      tracks: breathe(0.65, 0.95),
    }, skyControls(7), { tags: ['palm'], pro: true }),
    // Two leaning palms in front of a huge low sun, teal above.
    scene('coast-twin-palms', 'Twin Palms', {
      gradient: sky([[0, '#06203a'], [0.25, '#1d3a7a'], [0.45, '#7a3aa8'], [0.62, '#f0508c'], [0.78, '#ff8a5a'], [0.92, '#ffc870'], [1, '#ffe9a8']]),
      shape: { mode: 'linear', angle: 90, wrap: 'clamp' },
      distort: { warp: 0.05, warpScale: 0.8, liquid: 0 },
      elements: [sun({ y: 0.66, size: 0.26, glowSize: 0.5, glow: 0.55, softness: 0.01, color: '#ffe9a0', glowColor: '#ff4d8a' })],
      image: palms('pair', '#0d0518'),
      effects: film({ glow: 0.25 }),
      anim: { evolve: 1, drift: 0.1 },
      tracks: breathe(0.42, 0.68),
    }, skyControls(7), { tags: ['palm'], pro: true }),
    // Palms framing an empty sky: room for a title.
    scene('coast-palm-frame', 'Palm Frame', {
      gradient: sky([[0, '#2a0f5a'], [0.3, '#8a2a9a'], [0.52, '#ff4f8a'], [0.72, '#ff8f5a'], [0.9, '#ffd07a'], [1, '#fff2c0']]),
      shape: { mode: 'linear', angle: 90, wrap: 'clamp' },
      distort: { warp: 0.06, warpScale: 0.7, liquid: 0 },
      elements: [sun({ y: 0.8, size: 0.07, glowSize: 0.7, glow: 0.9 })],
      image: palms('frame', '#16071f'),
      effects: film({ glow: 0.35 }),
      anim: { evolve: 1, drift: 0.1 },
      tracks: breathe(0.75, 1.05),
    }, skyControls(6), { tags: ['palm'] }),
    // The sun on the water: a hot sky, a glinting sea and the palms in front.
    scene('coast-sun-on-water', 'Sun on the Water', {
      gradient: sky([[0, '#ffe7a8'], [0.25, '#ff9a5a'], [0.5, '#e8407a'], [0.75, '#6a2a8a'], [1, '#1a0f3d']]),
      shape: { mode: 'seascape', zoom: 1 },
      style: { seascape: { horizon: 0.6, haze: 0.35, waves: 0.55, glints: 0.7, length: 0.6, angle: 0, softness: 0.45, washes: 0.4, speed: 1 } },
      distort: { warp: 0, liquid: 0, seed: 7 },
      elements: [sun({ y: 0.5, size: 0.09, glowSize: 0.6, glow: 0.9 })],
      image: palms('pair', '#12051c'),
      effects: film({ grain: 0.12 }),
      anim: { evolve: 0, drift: 0, duration: 14 },
      tracks: breathe(0.75, 1.05),
    }, [C.stop(0, 'Light'), C.stop(1, 'Orange'), C.stop(2, 'Pink'), C.stop(3, 'Violet'), C.stop(4, 'Deep'), C.num('style.seascape.horizon', 'Horizon', 0.1, 0.9), C.num('style.seascape.glints', 'Glints', 0, 1), C.num('style.seascape.waves', 'Waves', 0, 1), C.elColor(0, 'color', 'Sun'), C.el(0, 'size', 'Sun size', 0.02, 0.4, 0.001), C.color('image.tint', 'Palms')], { tags: ['palm', 'sea'], pro: true }),
    // Cumulus clouds lit pink and orange from below.
    coast('coast-pink-clouds', 'Pink Clouds', 'blue-sky', (s) => {
      recolor(s, ['#fff1c9', '#ffb38a', '#ff6fa3', '#8a5cd0', '#1e2a78']);
      s.style.sky = { ...s.style.sky, scale: 0.55, cover: 0.55, warp: 0.6, wind: 0.3 };
      s.effects = film({ grain: 0.07, glow: 0.2, vignette: 0.1 });
    }, { tags: ['clouds'] }),
    // The city after dark, lit pink and violet, mirrored in the bay.
    coast('coast-neon-skyline', 'Neon Skyline', 'city-dusk', (s) => {
      recolor(s, ['#ffc0e8', '#ff3d9a', '#7a2bd0', '#241060', '#07041a']);
      s.style.skyline = { ...s.style.skyline, city: 'towers', height: 0.55, density: 0.6, windows: 0.7, sun: 0, water: 0.8, haze: 0.6, horizon: 0.68 };
      s.effects = film({ grain: 0.08, glow: 0.45, glowThreshold: 0.5 });
    }, { tags: ['city', 'neon'], pro: true }),
    // The skyline at sunset behind the palms.
    coast('coast-bayfront', 'Bayfront', 'city-dusk', (s) => {
      recolor(s, ['#fff0b0', '#ff9a4a', '#e8487a', '#5a2a7a', '#1a0c2e']);
      s.style.skyline = { ...s.style.skyline, city: 'downtown', height: 0.42, density: 0.55, windows: 0.3, sun: 0.7, sunX: 0.5, water: 0.5, haze: 0.6, horizon: 0.74 };
      s.image = palms('sides', '#110518');
      s.effects = film({ grain: 0.08 });
    }, { tags: ['city', 'palm'], pro: true, controls: [...base('city-dusk').controls, C.color('image.tint', 'Palms')] }),
    // Light trails on the causeway: hot pink, amber and teal.
    coast('coast-night-drive', 'Night Drive', 'lx-city-pan', (s) => {
      recolor(s, ['#0a0616', '#06030e', '#0c0514', '#3a0a4a', '#0a2a4a']);
      Object.assign(s.elements[0], { y: 0.44, color: '#fff0fa', glowColor: '#ff2a8a', accent: '#ffb040', count: 34, brightness: 2.2 });
      Object.assign(s.elements[1], { y: 0.66, color: '#eafcff', glowColor: '#18e0d0', accent: '#ff5aa8', count: 26 });
    }, { tags: ['neon', 'light'] }),
    // Velvet flames in sunset colors: the heat coming off the road.
    coast('coast-heat-wave', 'Heat Wave', 'flame-orchid', (s) => {
      recolor(s, ['#12041f', '#4a0f6e', '#c8246e', '#ff5a3c', '#ffb347', '#fff0b0']);
      Object.assign(s.style.flame, { lean: -12, seed: 5 });
    }, { tags: ['flame'] }),
    // Pool water through wavy glass: aqua with a pink towel of light.
    coast('coast-poolside', 'Poolside', 'wavy-glass', (s) => {
      recolor(s, ['#063a5a', '#0fa8c8', '#7af0e0', '#ff7ab8', '#ffe08a']);
      s.effects = { ...s.effects, grain: 0.08, glow: 0.25 };
    }, { tags: ['glass', 'pool'] }),
    // Glass blocks, as in a deco hallway, with the sunset behind them.
    coast('coast-glass-blocks', 'Deco Glass', 'glass-blocks', (s) => {
      recolor(s, ['#2a1466', '#ff4f9a', '#ff9a4a', '#18c8c0', '#ffe08a']);
      s.effects = { ...s.effects, grain: 0.07 };
    }, { tags: ['glass'], pro: true }),
    // Fluted glass over a peak of magenta and orange light.
    coast('coast-neon-flutes', 'Neon Flutes', 'fluted-aurora-peak', (s) => {
      recolor(s, ['#07030f', '#3a0a5a', '#ff2a8a', '#ff8a3a', '#ffe9a0', '#ff4fa0', '#2a0a4a', '#07030f']);
    }, { tags: ['fluted', 'glass', 'neon'], pro: true }),
    // Evening sun through the blinds, with a palm outside the window.
    coast('coast-blinds', 'Blinds at Dusk', 'noir-blinds', (s) => {
      recolor(s, ['#ff7aa8', '#c8387a', '#3a0f4a']);
      s.shadows = { ...s.shadows, color: '#1a0626', strength: 0.86, light: '#ffb060', glow: 0.7 };
      s.effects = { ...s.effects, grain: 0.12, glow: 0.3, vignette: 0.4 };
    }, { tags: ['shadow', 'palm'] }),
    // Palm shadows on a pink stucco wall.
    coast('coast-palm-shade', 'Pink Stucco', 'golden-palms', (s) => {
      recolor(s, ['#ffc0c8', '#ff8fa8', '#e86a8a', '#ffb090']);
      s.shadows = { ...s.shadows, color: '#4a1450', light: '#ffe0b0' };
    }, { tags: ['shadow', 'palm'] }),
    // The sun as a ball of dots.
    coast('coast-dotted-sun', 'Dotted Sun', 'dither-ember-orb', (s) => {
      recolor(s, ['#0c0418', '#5a1470', '#ff3d8a', '#ff9a3c', '#ffe9a0']);
    }, { tags: ['dither'], pro: true }),
    // The sun sliced by ribbed glass, pink into gold on a violet night.
    coast('coast-sliced-sunset', 'Sliced Sunset', 'sliced-sun', (s) => {
      recolor(s, ['#fff6c8', '#ffd060', '#ff7a4a', '#f0308a', '#2a0f55', '#140a33']);
    }, { tags: ['glass', 'sun'], pro: true }),
  ];
  SCENE_PRESETS.push(...COAST_PRESETS);
}

// ---- Dune: desert sand under wind (the Dune style), after the user's references: soft sand waves
// from cream to deep brown with fine wind lines, a dark dune with a sharp crest under a pale sky, a
// dusk sky over a plum dune, dunes fading into mist. Only dunes: the references of other things
// (wood, satin, light on a wall) gave their colors, not their subjects. All drawn by Hueloop (no
// pictures), so every color can change.
export const DUNE_PRESETS = [
  // Soft swells of sand from cream to deep brown, combed with fine wind lines.
  dunePreset('dune-sand-sea', 'Sand Sea', [[0, '#3f1806', 'Deep shade'], [0.22, '#86400f', 'Shade'], [0.45, '#c47a2c', 'Sand'], [0.66, '#dba55e', 'Light sand'], [0.85, '#efd3a0', 'Pale sand'], [1, '#f9eed6', 'Highlight']],
    { layout: 'waves', wind: 66, count: 2.1, bend: 0.85, sharp: 0.45, softness: 0.85, contrast: 1, lines: 0.9, fine: 1, tone: 0.95, height: 0.52, seed: 3 }),
  // One dark dune with a sharp crest against a pale sky, ripples down its slope, sand lifting off it.
  dunePreset('dune-ember-crest', 'Ember Crest', [[0, '#0e0a09', 'Deep shade'], [0.2, '#2c1c15', 'Shade'], [0.42, '#6e3a12', 'Sand'], [0.62, '#bb7a30', 'Crest light'], [0.72, '#ecd6b8', 'Horizon'], [1, '#f5eada', 'Sky']],
    { layout: 'crest', wind: 0, light: 180, height: 0.4, size: 1.1, softness: 0.25, contrast: 1.1, lines: 1.1, fine: 1, sand: 1.1, gust: 1, haze: 0.6, creep: 1, bend: 1, seed: 5 }, { pro: true, tags: ['dark'] }),
  // A peach dusk sky over a plum dune, haze lying on the horizon.
  dunePreset('dune-desert-dusk', 'Desert Dusk', [[0, '#170a10', 'Deep shade'], [0.22, '#31151d', 'Shade'], [0.44, '#532529', 'Sand'], [0.62, '#8e4a38', 'Crest light'], [0.72, '#f7c2a0', 'Horizon'], [1, '#ea9368', 'Sky']],
    { layout: 'crest', wind: 0, light: 0, height: 0.5, size: 1.5, softness: 0.55, contrast: 0.9, lines: 0.7, fine: 1.2, sand: 0.6, gust: 1, haze: 1, creep: 1, bend: 0.8, seed: 11, shift: -0.08 }, { tags: ['sunset'] }),
  // Dunes one behind another, fading into warm mist.
  dunePreset('dune-mist-valley', 'Mist Valley', [[0, '#231512', 'Near dunes'], [0.24, '#573629', 'Shade'], [0.46, '#8a6350', 'Sand'], [0.66, '#b99785', 'Far dunes'], [0.84, '#dac8b9', 'Mist'], [1, '#f0e8df', 'Sky']],
    { layout: 'layers', wind: 0, count: 6, size: 1.1, softness: 0.75, contrast: 1, haze: 1.1, lines: 0.5, height: 0.48, bend: 1.2, seed: 7, sand: 0 }, { pro: true }),
  // A red dune at dusk: its crest winds down in an S, one side in the last light, the other in deep shade.
  dunePreset('dune-red', 'Red Dune', [[0, '#170302', 'Deep shade'], [0.2, '#4c0c04', 'Shade'], [0.42, '#d25c22', 'Lit sand'], [0.62, '#f6a65c', 'Crest light'], [0.72, '#8a3214', 'Horizon'], [1, '#210604', 'Sky']],
    { layout: 'crest', wind: 0, light: 180, height: 0.34, size: 1.5, softness: 0.08, contrast: 1.25, lines: 0.8, fine: 1.1, sand: 0.8, gust: 1, haze: 0.5, creep: 1, bend: 1, seed: 8, spine: 1, flow: 0.35 }, { pro: true, tags: ['dark', 'sunset'] }),
  // Wind ripples in gold sand, seen low and close, creeping with the wind.
  dunePreset('dune-gold-ripples', 'Gold Ripples', [[0, '#2c1a06', 'Deep shade'], [0.22, '#6a4410', 'Shade'], [0.45, '#a0701f', 'Sand'], [0.66, '#c99a3c', 'Light sand'], [0.85, '#e6c063', 'Gold'], [1, '#f8e29a', 'Highlight']],
    { layout: 'ripples', wind: 82, light: 82, count: 2.2, bend: 1, sharp: 0.65, softness: 0.3, contrast: 1.5, lines: 0.6, tone: 0.7, height: 0.5, haze: 0.7, creep: 1, sand: 0, seed: 12, flow: 0.8 }),
  // A field of copper dunes, each with a side in the light and a side in the shade, under a pale sky.
  dunePreset('dune-copper', 'Copper Dunes', [[0, '#120805', 'Near dunes'], [0.24, '#45200f', 'Shade'], [0.46, '#864626', 'Sand'], [0.66, '#b97048', 'Far dunes'], [0.84, '#dda67e', 'Haze'], [1, '#f4dfc9', 'Sky']],
    { layout: 'layers', wind: 0, light: 0, count: 5, size: 1.3, softness: 0.35, contrast: 1.2, haze: 0.7, lines: 0.6, height: 0.5, bend: 1.3, seed: 52, faces: 1, sand: 0, flow: 0.6 }),
  // The sun going down in the dip between two dunes.
  dunePreset('dune-pass', 'Dune Pass', [[0, '#120904', 'Deep shade'], [0.2, '#37200d', 'Shade'], [0.42, '#6f4520', 'Sand'], [0.62, '#c8914a', 'Crest light'], [0.72, '#f6d9a0', 'Horizon'], [1, '#e2a455', 'Sky']],
    { layout: 'crest', wind: 0, light: 0, height: 0.56, size: 1.2, softness: 0.3, contrast: 1.1, lines: 0.9, fine: 1.1, sand: 0.7, gust: 1, haze: 1, creep: 1, bend: 1, seed: 29, valley: 1, sun: 1, sunX: 0.5, sunY: 0.5, sunSize: 0.11 }, { tags: ['sunset'] }),
  // A storm of sand: the wind lifts it off the dunes and carries it across.
  dunePreset('dune-sandstorm', 'Sandstorm', [[0, '#3c1c08', 'Near dunes'], [0.24, '#7c4a1a', 'Shade'], [0.46, '#b47c34', 'Sand'], [0.66, '#d5a55c', 'Far dunes'], [0.85, '#e8c98e', 'Dust'], [1, '#f3dfb6', 'Sky']],
    { layout: 'layers', wind: 4, count: 4, size: 1.3, softness: 0.9, contrast: 1.1, haze: 0.9, lines: 0.6, height: 0.56, bend: 1.3, sand: 2.4, gust: 2, seed: 26 }, { pro: true }),
  // A pale dune under a white sun, the color of bone.
  dunePreset('dune-bone', 'Bone Dunes', [[0, '#4a4034', 'Deep shade'], [0.22, '#857562', 'Shade'], [0.44, '#b8a892', 'Sand'], [0.62, '#e6dccb', 'Crest light'], [0.72, '#f1ece3', 'Horizon'], [1, '#c9d1d6', 'Sky']],
    { layout: 'crest', wind: 180, light: 180, height: 0.56, size: 1.3, softness: 0.4, contrast: 0.85, lines: 0.9, fine: 1.2, sand: 0.8, gust: 1, haze: 1, creep: 1, bend: 1, seed: 23, shift: 0.06, sun: 0.9, sunX: 0.3, sunY: 0.24, sunSize: 0.075 }, { tags: ['minimal'], grain: 0.16 }),
  // A dune under the moon: a silver crest against a deep blue night.
  dunePreset('dune-moon', 'Moon Dune', [[0, '#020308', 'Deep shade'], [0.22, '#0a1122', 'Shade'], [0.44, '#1b2944', 'Sand'], [0.62, '#8494b6', 'Crest light'], [0.72, '#34466a', 'Horizon'], [1, '#080f22', 'Sky']],
    { layout: 'crest', wind: 180, light: 0, height: 0.46, size: 1.2, softness: 0.3, contrast: 1.2, lines: 0.9, fine: 1.1, sand: 0.9, gust: 1, haze: 0.9, creep: 1, bend: 1, seed: 19 }, { pro: true, tags: ['dark', 'night'] }),
  // A huge pale sun sinking into the haze behind red dunes.
  dunePreset('dune-sun', 'Desert Sun', [[0, '#1a0604', 'Near dunes'], [0.24, '#5e1808', 'Shade'], [0.46, '#a53c12', 'Sand'], [0.66, '#d8702a', 'Far dunes'], [0.84, '#f0a35a', 'Haze'], [1, '#f8c98a', 'Sky']],
    { layout: 'layers', wind: 0, count: 5, size: 1.2, softness: 0.7, contrast: 1.15, haze: 0.9, lines: 0.5, height: 0.6, bend: 1.2, seed: 41, sand: 0.8, gust: 1, sun: 1, sunX: 0.5, sunY: 0.36, sunSize: 0.2 }, { tags: ['sunset'] }),
];
// (The scenes first, then the close-ups.)
{
  const order = ['dune-sand-sea', 'dune-ember-crest', 'dune-red', 'dune-desert-dusk', 'dune-mist-valley', 'dune-pass', 'dune-sandstorm', 'dune-moon', 'dune-copper', 'dune-sun', 'dune-gold-ripples', 'dune-bone'];
  DUNE_PRESETS.sort((a, b) => order.indexOf(a.id) - order.indexOf(b.id));
}
SCENE_PRESETS.push(...DUNE_PRESETS);

// ---- Storm: real weather (the Storm style), from the owner's own idea of a storm rather than from
// references: thunderclouds lit from inside, forked bolts that grow, flicker and change with every
// strike, lightning crawling across the sky, a cloud deck over a band of light on the horizon,
// rain, a moon behind the clouds, a swirl with an eye, a twister. All drawn by Hueloop (no
// pictures), so every color and every part can change.
const STORM_COLORS = {
  night: ['#02040a', '#0a1322', '#1a2a40', '#3b536e', '#8fa6bd', '#e8f0ff'],
  violet: ['#03030a', '#0d0c22', '#231c44', '#4a3f7a', '#a493d6', '#f4eeff'],
  steel: ['#05080c', '#131b24', '#2a3644', '#566676', '#a9b6c0', '#f2f6fa'],
  green: ['#020605', '#08160f', '#16301f', '#3a5c3c', '#9db48a', '#f1f7dc'],
  silver: ['#030304', '#0e0f12', '#1f2126', '#44474f', '#a3a7b0', '#f6f7fa'],
  gold: ['#030202', '#0e0a06', '#22170b', '#5a3d14', '#d9a441', '#fff3cf'],
  sunset: ['#05030a', '#150c22', '#3a1840', '#a13a52', '#f08a4b', '#ffe9c2'],
  ice: ['#01060a', '#051820', '#0c3440', '#1f6f7c', '#7fd6d8', '#effdfb'],
  crimson: ['#050202', '#160607', '#3a0b0e', '#8a1a1a', '#f0603a', '#ffe6d0'],
  dust: ['#050403', '#14100b', '#2c2418', '#5e4f36', '#b9a47c', '#f6ecd4'],
};
export const STORM_PRESETS = [
  // Dark clouds that fill the picture, lit from inside by lightning, no bolt.
  stormPreset('storm-thunderhead', 'Thunderhead', STORM_COLORS.night, { size: 1.1, strikes: 4, flash: 1.2, flashSize: 0.36, hold: 0.75, wind: 15 }, { tags: ['night'] }),
  // A white bolt through gold clouds on black.
  stormPreset('storm-gilded-strike', 'Gilded Strike', STORM_COLORS.gold, { bolt: 1, forks: 5, strikes: 4, flash: 1.2, flashSize: 0.36, hold: 0.85, cover: 0.62, wander: 0.5, writhe: 0.5, seed: 5, boltWidth: 1.3 }, { pro: true, glow: 0.45 }),
  // A dark cloud deck with a band of pale light on the horizon, far lightning and thin rain.
  stormPreset('storm-front', 'Storm Front', STORM_COLORS.steel, { layout: 'horizon', strikes: 4, flash: 0.9, flashSize: 0.28, hold: 0.4, glow: 1.1, rain: 0.5, drift: 0.6, horizon: 0.7, cover: 0.7 }),
  // A moon behind black and silver clouds, under heavy grain.
  stormPreset('storm-silver-lining', 'Silver Lining', STORM_COLORS.silver, { size: 1.2, cover: 0.62, moon: 1, moonX: 0.6, moonY: 0.3, moonSize: 0.07, strikes: 3, flash: 0.5, flashSize: 0.3, timing: 0.5, wind: 10 }, { pro: true, grain: 0.22, tags: ['night'] }),
  // A violet bolt striking the horizon in the rain, a new one in a new place every time.
  stormPreset('storm-violet', 'Violet Storm', STORM_COLORS.violet, { layout: 'horizon', bolt: 1, boltX: 0.58, forks: 4, strikes: 4, flash: 0.75, hold: 0.8, glow: 0.7, rain: 0.8, wander: 0.6, horizon: 0.74, writhe: 0.5 }, { pro: true, tags: ['night'] }),
  // A dark deck over an orange horizon, with shafts of rain hanging from it.
  stormPreset('storm-sunset-front', 'Sunset Front', STORM_COLORS.sunset, { layout: 'horizon', glow: 1.4, shafts: 1, horizon: 0.7, cover: 0.66, strikes: 4, flash: 0.6, flashSize: 0.25, hold: 0.3, drift: 0.6, slant: 14 }, { pro: true, tags: ['sunset'] }),
  // Clouds winding in a swirl round a bright eye.
  stormPreset('storm-eye', 'Eye of the Storm', STORM_COLORS.night, { swirl: 1.6, moon: 0.9, moonX: 0.5, moonY: 0.42, moonSize: 0.06, size: 1.1, strikes: 4, flash: 0.6, flashSize: 0.22, timing: 0.5 }, { pro: true }),
  // A green storm sky over a horizon, mist on the ground.
  stormPreset('storm-supercell', 'Supercell', STORM_COLORS.green, { layout: 'horizon', size: 1.3, strikes: 3, flash: 1, flashSize: 0.4, hold: 0.6, glow: 1.3, mist: 0.6, rain: 0.3, horizon: 0.78, cover: 0.65, seed: 11 }),
  // Lightning that crawls across the sky under a teal deck.
  stormPreset('storm-anvil-crawler', 'Anvil Crawler', STORM_COLORS.ice, { layout: 'horizon', bolt: 1, boltKind: 'crawl', forks: 6, strikes: 4, flash: 0.4, flashSize: 0.3, hold: 0.85, glow: 0.7, horizon: 0.76, writhe: 0.6, cover: 0.7, boltWidth: 1.3 }, { glow: 0.45 }),
  // A funnel hanging from the deck to the ground, swaying, against dusty light.
  stormPreset('storm-twister', 'Twister', STORM_COLORS.dust, { layout: 'horizon', funnel: 1, funnelX: 0.55, glow: 1.5, horizon: 0.76, cover: 0.42, contrast: 0.8, strikes: 3, flash: 0.5, flashSize: 0.3, timing: 0.5, shafts: 0.4 }, { pro: true }),
  // A forked bolt through night clouds, with rain.
  stormPreset('storm-strike', 'Strike', STORM_COLORS.night, { bolt: 1, forks: 4, strikes: 3, flash: 1, hold: 0.85, rain: 0.7, cover: 0.7, wander: 0.5, seed: 5 }, { tags: ['night'] }),
  // A red storm over water.
  stormPreset('storm-crimson-sky', 'Crimson Sky', STORM_COLORS.crimson, { layout: 'horizon', moon: 1, moonX: 0.5, moonY: 0.5, moonSize: 0.09, glow: 0.9, horizon: 0.72, strikes: 2, flash: 0.4, timing: 0.5 }, { tags: ['sunset'] }),
  // A strike seen through fluted glass.
  stormPreset('storm-glass', 'Storm Glass', STORM_COLORS.steel, { size: 1.2, strikes: 4, flash: 1, flashSize: 0.35, hold: 0.8, bolt: 1, boltX: 0.45, forks: 4 }, { state: { glass: { style: 'reeded', count: 12, strength: 0.35, curve: 0.8, light: 0.16, shadow: 0.25 } } }),
  // Heavy slanted rain under a grey sky, with a far flicker now and then.
  stormPreset('storm-downpour', 'Downpour', STORM_COLORS.steel, { size: 1.8, cover: 0.45, contrast: 0.7, strikes: 2, flash: 0.5, flashSize: 0.6, timing: 0.5, rain: 2, rainSpeed: 2, rainLength: 1.2, slant: 16, tone: 0.5, drift: 0.4 }, { glow: 0.1 }),
];
SCENE_PRESETS.push(...STORM_PRESETS);

// Halftone: a soft field of color printed through a screen, on paper (the Dots layer with On paper,
// Halftone and "From background": js/renderer.js, dotEval). A preset is its paper and four inks
// (`list`, from the paper to the deepest ink; on dark paper, to the lightest), the screen (`d`: the
// mark's shape, the cell in px, the angle) and where the color lies (`o`).
const HT_SHAPES = [['circle', 'Dot'], ['line', 'Line'], ['square', 'Square'], ['diamond', 'Diamond'], ['ring', 'Ring'], ['plus', 'Plus'], ['triangle', 'Triangle']].map(([value, label]) => ({ value, label }));
function halftonePreset(id, name, list, d = {}, o = {}) {
  return {
    id, name, tags: ['new', 'halftone', 'dots'], added: '2026-12-04', ...(o.pro ? { pro: true } : {}),
    state: {
      gradient: { space: 'oklab', stops: stops(list.map(([pos, c]) => [pos, c])) },
      // The tone curve keeps the deepest ink to the heart of each pool, so the screen shows nearly everywhere.
      shape: { mode: 'noise', zoom: 1, noiseScale: o.scale ?? 0.62, noiseDetail: 1, wrap: 'clamp', repeat: 0.62, offset: 0.17, tone: [[0, 0], [0.26, 0.04], [0.62, 0.5], [1, 0.96]], curveSmooth: true },
      distort: { warp: o.warp ?? 0.3, warpScale: 0.6, warpDetail: 1, liquid: 0, blur: 0.5, warpStretch: o.stretch ?? 1, warpStretchAngle: o.lean ?? 35, seed: o.seed ?? 1 },
      dots: {
        on: true, layout: 'grid', shape: 'circle', colorMode: 'image', blend: 'normal', opacity: 1, spacing: 30, size: 1.08, rotation: 45,
        softness: 0.02, halftone: 1, invert: !!o.dark, paper: true, paperColor: list[0][1], matte: 0, ...d,
      },
      effects: { grain: o.grain ?? 0.07, grainSize: 1, grainMono: true, glow: 0, soft: 0, chroma: 0, vignette: 0 },
      anim: { evolve: 0, drift: o.drift ?? 0.8, duration: 14 },
    },
    controls: [
      C.colors(['gradient.stops.0.color', 'dots.paperColor'], 'Paper'),
      ...list.slice(1).map(([, , label], i) => C.stop(i + 1, label || `Ink ${i + 1}`)),
      C.seg('dots.shape', 'Mark', HT_SHAPES),
      C.num('dots.spacing', 'Screen size', 8, 120, 0.5, { unit: 'px' }),
      C.num('dots.rotation', 'Screen angle', -90, 90, 0.5, { unit: '°' }),
      C.num('dots.size', 'Ink', 0.4, 1.4, 0.005, { hint: 'How much ink the marks carry' }),
      C.num('shape.noiseScale', 'Color size', 0.3, 3, 0.01, { hint: 'Wide pools of color, or many small ones (higher)' }),
      C.int('distort.seed', 'Seed', 0, 999),
      ctl.grain, ctl.speed,
    ],
  };
}
const HALFTONE_PRESETS = [
  // Round dots at 45°, red ink on warm paper: the classic screen.
  halftonePreset('ht-ember-dots', 'Ember Dots', [[0, '#fbf1e8'], [0.3, '#f6c4a4'], [0.52, '#f08a52'], [0.74, '#e8431a'], [1, '#3d1108']], { shape: 'circle', rotation: 45, spacing: 28 }, { seed: 20 }),
  // A line screen: level lines that swell where the green deepens.
  halftonePreset('ht-sage-lines', 'Sage Lines', [[0, '#eef3ea'], [0.3, '#cfdcc4'], [0.52, '#8eab86'], [0.74, '#3f6a4a'], [1, '#14251b']], { shape: 'line', rotation: 0, spacing: 30, size: 0.94 }, { seed: 17, lean: 80 }),
  // Square dots on a tilted grid.
  halftonePreset('ht-indigo-squares', 'Indigo Squares', [[0, '#f1f1fa'], [0.3, '#c5c6f0'], [0.52, '#7b7ee6'], [0.74, '#3b3fb5'], [1, '#11143a']], { shape: 'square', rotation: 15, spacing: 30, size: 0.96 }, { seed: 18 }),
  // Plus signs in black ink that close up into a grid.
  halftonePreset('ht-ink-plus', 'Ink Plus', [[0, '#f5f3ee'], [0.3, '#dedbd3'], [0.52, '#9a9892'], [0.74, '#3e3d3b'], [1, '#121212']], { shape: 'plus', rotation: 0, spacing: 34, size: 1.02 }, { seed: 16, grain: 0.1 }),
  // Open rings in rose.
  halftonePreset('ht-rose-rings', 'Rose Rings', [[0, '#fcf0f1'], [0.3, '#f3c5cb'], [0.52, '#de7a8a'], [0.74, '#9e3550'], [1, '#380f1b']], { shape: 'ring', rotation: 30, spacing: 36, size: 1.18 }, { seed: 7, pro: true }),
  // Diamonds in sunset inks.
  halftonePreset('ht-amber-diamonds', 'Amber Diamonds', [[0, '#fff5e2'], [0.3, '#ffd287'], [0.52, '#f29a38'], [0.74, '#bf430f'], [1, '#3a1406']], { shape: 'diamond', rotation: 0, spacing: 34, size: 1.16 }, { seed: 5 }),
  // On dark paper the dots are the light: they grow where it is bright.
  halftonePreset('ht-night-dots', 'Night Dots', [[0, '#0b0e1a'], [0.3, '#1d2a5c'], [0.52, '#3a69e0'], [0.74, '#8cd0ff'], [1, '#e8f6ff']], { shape: 'circle', rotation: 30, spacing: 26 }, { seed: 9, dark: true }),
  // A diagonal hatch in violet.
  halftonePreset('ht-lilac-hatch', 'Lilac Hatch', [[0, '#f6f1fb'], [0.3, '#dbc7ee'], [0.52, '#a885d6'], [0.74, '#693fa8'], [1, '#24123e']], { shape: 'line', rotation: 45, spacing: 28, size: 0.94 }, { seed: 22, lean: 120, pro: true }),
  // Triangles in moss and olive.
  halftonePreset('ht-moss-triangles', 'Moss Triangles', [[0, '#f2f0e6'], [0.3, '#d6d1ab'], [0.52, '#a69f52'], [0.74, '#5c5a25'], [1, '#1e1d0c']], { shape: 'triangle', rotation: 0, spacing: 36, size: 1.12 }, { seed: 26, pro: true }),
  // Dots packed like a honeycomb, in sea colors.
  halftonePreset('ht-tide-dots', 'Tide Dots', [[0, '#eef8f9'], [0.3, '#b6e1e5'], [0.52, '#4cb2bd'], [0.74, '#1a6c7c'], [1, '#0a2a33']], { shape: 'circle', layout: 'hex', rotation: 0, spacing: 28, aspect: 0.866, size: 1.04 }, { seed: 3 }),
  // Lines of light on black: magenta into peach.
  halftonePreset('ht-neon-lines', 'Neon Lines', [[0, '#0d0714'], [0.3, '#3a1260'], [0.52, '#a82ad8'], [0.74, '#ff5fa8'], [1, '#ffe1c4']], { shape: 'line', rotation: -20, spacing: 28, size: 0.94 }, { seed: 24, dark: true, lean: 60, pro: true }),
  // Gold rings on black.
  halftonePreset('ht-gold-rings', 'Gold Rings', [[0, '#0c0a08'], [0.3, '#3d2a10'], [0.52, '#a8701e'], [0.74, '#f0b848'], [1, '#fff0c8']], { shape: 'ring', rotation: 45, spacing: 36, size: 1.18 }, { seed: 14, dark: true, pro: true }),
];
SCENE_PRESETS.push(...HALFTONE_PRESETS);

// ---- Afterlight, 2027-01-02: soft light in space, after the owner's nine references (pastel, cosmic,
// grainy): a planet's lit edge, an eclipse, a horizon that bends, a swirl, ridges, two curves that
// touch, a river of light under a star, clouds with a spectrum, a warm veil. The first nine keep close
// to them; the rest take the same light to other colors and scenes. All move slowly and close their loop.
export const AFTERLIGHT_PRESETS = [
  // A river of light winding over a dark sea to one bright star.
  afterlightPreset('af-lodestar', 'Lodestar', ['#302d29', '#46566b', '#6a9fc4', '#b9c4d4', '#fbe9da', '#f8ae6c', '#e0622a', '#7fa890'], { layout: 'tide', flow: 1.3, seed: 5, softness: 0.4, haze: 0.9, stars: 0.12, dust: 1, star: 1, starX: 0.5, starY: 0.325, starSize: 0.8 }, { grain: 0.34 }),
  // Two ridges of folded light under the stars, one more far behind.
  afterlightPreset('af-skyfold', 'Skyfold', ['#161a22', '#1a2b58', '#4f84da', '#a6c5f1', '#eef1f7', '#f6b65e', '#8c4c50', '#bfe6e0'], { layout: 'ridges', seed: 7, softness: 0.5, bend: 0.3, haze: 0.55, stars: 0.6, echo: 1 }, { grain: 0.24, glow: 0.3 }),
  // Two fans of blue light that meet in one white point.
  afterlightPreset('af-twin-comets', 'Twin Comets', ['#131414', '#1c2430', '#3f74c4', '#9cc2e8', '#fdf6ef', '#ecc6b6', '#e0602c', '#4a6560'], { layout: 'swirl', flow: 1.7, seed: 12, bend: 1.05, haze: 0.3, stars: 0.15, dust: 0.3 }, { grain: 0.32 }),
  // A horizon that bends round a black lake, pink over it and lilac beside it.
  afterlightPreset('af-lilac-horizon', 'Lilac Horizon', ['#15131f', '#383e98', '#4454b8', '#a5a0e4', '#fbe3ea', '#f29a74', '#e89cc4', '#5f92cc'], { layout: 'eclipse', flow: 1.4, seed: 21, size: 1.39, softness: 0.3, cx: 0.736, cy: 0.683, tilt: -28, squash: 0.574, echo: 1, bend: 0.25, haze: 0.95, stars: 0.2, dust: 0.3 }, { pro: true }),
  // A dark hollow in a blue glow, burning orange where it opens.
  afterlightPreset('af-soft-eclipse', 'Soft Eclipse', ['#171626', '#3a3fa0', '#4a68cc', '#98bcf2', '#f9e4f0', '#f97c40', '#de4c70', '#74a060'], { layout: 'eclipse', flow: 1.8, seed: 17, haze: 1, stars: 0.4, dust: 0.3 }),
  // Two great curves that touch, and the fire between them.
  afterlightPreset('af-conjunction', 'Conjunction', ['#090909', '#101528', '#4f74d0', '#a6b2ee', '#ece4f4', '#f2b468', '#dc4a2c', '#4aa890'], { layout: 'crossing', flow: 1.8, seed: 2, softness: 0.45, bend: 0, haze: 0.3, stars: 0 }, { pro: true, grain: 0.36 }),
  // The lit edge of a cobalt planet.
  afterlightPreset('af-blue-giant', 'Blue Giant', ['#010101', '#0d1a96', '#0a62fa', '#98a4fa', '#e6f8ff', '#ffc4c8', '#e02050', '#7fe0ff'], { layout: 'planet', flow: 1.2, haze: 1, stars: 0 }, { glow: 0.35, grain: 0.34 }),
  // A thread of amber with red light falling away from it, on an old screen.
  afterlightPreset('af-solar-thread', 'Solar Thread', ['#1a1c2a', '#2c2436', '#2a2438', '#5a2434', '#f0a040', '#e08a30', '#dc4026', '#242e3e'], { layout: 'veil', flow: 1.8, seed: 4, softness: 1.3, bend: 0.55, height: 1.15, core: 0, haze: 0.7, stars: 0 }, { grain: 0.16, effects: { crt: 0.13, crtMask: 'lcd', crtSize: 4, crtScan: 1, crtGlow: 0.3, crtFringe: 0 } }),
  // Lit clouds over the night with a spectrum along their tops.
  afterlightPreset('af-prism-clouds', 'Prism Clouds', ['#333336', '#5c6380', '#8fa2c8', '#c8cde0', '#f6efea', '#f8b460', '#e8492f', '#a6cc80'], { layout: 'clouds', flow: 1.3, seed: 3, softness: 0.6, haze: 0.8, stars: 0.5, dust: 1, star: 1, starX: 0.74, starY: 0.235, starSize: 0.9 }, { grain: 0.42, glow: 0.12 }),
  // A rose planet rising from below, lit from above.
  afterlightPreset('af-rose-giant', 'Rose Giant', ['#120810', '#4a1838', '#d8488c', '#f6aecb', '#fff3ec', '#ffcb9a', '#ff7a58', '#ffd0e6'], { layout: 'planet', flow: 1.3, seed: 26, size: 1.25, cx: 1.03, cy: 1.06, tilt: -90, sweep: 0.8, echo: 0.6, haze: 1, stars: 0.5, spread: 1.15 }, { glow: 0.35, tags: ['pink'] }),
  // Three arms of mint light.
  afterlightPreset('af-mint-comet', 'Mint Comet', ['#071211', '#0e3134', '#2f9a94', '#a3e6d4', '#fbfff2', '#ffd9b0', '#f08a5a', '#5a7fb0'], { layout: 'swirl', seed: 31, count: 3, spread: 0.95, bend: 1.1, haze: 0.6, stars: 0.3, dust: 0.4, size: 1.1 }, { pro: true, tags: ['green'] }),
  // The eclipse in peach and mauve.
  afterlightPreset('af-peach-eclipse', 'Peach Eclipse', ['#1d1420', '#5a3560', '#c87aa0', '#f6c3c0', '#fff6e8', '#ffb27a', '#f2667a', '#a6c8a0'], { layout: 'eclipse', flow: 1.8, seed: 14, size: 1.1, cy: 0.46, tilt: -14, haze: 1, stars: 0.35, dust: 0.5 }, { tags: ['pink'] }),
  // Northern lights folded into three ridges.
  afterlightPreset('af-borealis-fold', 'Borealis Fold', ['#071018', '#0d2a40', '#1f9a86', '#8af0c8', '#f2fff6', '#5cc8c0', '#6a3fc0', '#b48cf0'], { layout: 'ridges', flow: 0.9, count: 3, softness: 0.75, bend: 0.6, height: 0.9, cy: 0.42, haze: 0.9, stars: 0.6, accent: 1, echo: 0.6, spread: 1.25, seed: 8 }, { pro: true, glow: 0.35, tags: ['green'] }),
  // A bright one: candy clouds at dawn.
  afterlightPreset('af-sugar-clouds', 'Sugar Clouds', ['#a7a4d8', '#d6b6dc', '#f0b4cc', '#fad6de', '#fffaf2', '#ffd9a0', '#ff9fb0', '#b8e4d8'], { layout: 'clouds', flow: 1.8, softness: 0.7, height: 1.2, haze: 1, stars: 0.35, dust: 0.3, star: 1, starX: 0.28, starY: 0.2, starSize: 0.8, seed: 9 }, { light: true, grain: 0.3, glow: 0.1, tags: ['pink', 'pastel'] }),
  // The tide at sunset, in gold and rose.
  afterlightPreset('af-amber-tide', 'Amber Tide', ['#1c1013', '#5a3038', '#d8806c', '#f4c6a8', '#fff2dc', '#ffb64f', '#e0503a', '#c88aa8'], { layout: 'tide', flow: 1.3, seed: 19, softness: 0.5, haze: 1, stars: 0.3, dust: 0.9, star: 1.1, starY: 0.28, starSize: 1.3, spread: 1.15 }, { pro: true, grain: 0.34, tags: ['gold', 'sunset'] }),
  // A violet thread in the dark.
  afterlightPreset('af-violet-thread', 'Violet Thread', ['#110e20', '#221a44', '#3a3a9a', '#6446b4', '#fbeaff', '#c0a6ff', '#6a48e8', '#2a6a9c'], { layout: 'veil', flow: 1.2, seed: 6, softness: 0.9, bend: 0.8, height: 1, count: 3, core: 0.5, haze: 0.9, stars: 0.3, dust: 0.3 }, { tags: ['purple'] }),
  // A pearl moon, half in shade.
  afterlightPreset('af-pearl-moon', 'Pearl Moon', ['#0c0d12', '#1c2030', '#7f8fb4', '#c9cfe4', '#ffffff', '#ffe2cf', '#f2b6c0', '#bfe6ea'], { layout: 'planet', flow: 2, seed: 23, size: 0.56, cx: 1.03, cy: 0.48, tilt: -35, sweep: 1, echo: 0.9, haze: 1, stars: 0.8, spread: 1.3, softness: 0.25 }, { glow: 0.3, tags: ['silver'] }),
  // The two curves again, gold over teal.
  afterlightPreset('af-gold-crossing', 'Gold Crossing', ['#0a0c0e', '#0f2630', '#1f7f8c', '#9ad8d2', '#fff8e6', '#ffc65a', '#e8702a', '#f2e0a0'], { layout: 'crossing', flow: 1.8, seed: 28, softness: 0.45, bend: 0.25, haze: 0.5, stars: 0.35, dust: 0.3, tilt: 12 }, { pro: true, tags: ['gold'] }),
];
SCENE_PRESETS.push(...AFTERLIGHT_PRESETS);

// ---- Afterbloom, 2027-01-02: real flowers through a lens, after the owner's nine references (flowers
// photographed on expired film, in long exposures, through prisms, old lenses, crystal and wet glass).
// The first nine keep close to them; the rest put other flowers and other light in the same scenes.
export const AFTERBLOOM_PRESETS = [
  // One flower out of focus on old film, the sky going from black to lilac behind it.
  afterbloomPreset('ab-faded-polaroid', 'Faded Polaroid', ['#020206', '#0a34a8', '#a89ad0', '#e4def4', '#e6a0b4', '#e8642c', '#f6ae38', '#c89a6a'], { layout: 'memory' }, { glow: 0.35, from: 0.55 }),
  // A windflower with sky in its petals, dragged by a long exposure.
  afterbloomPreset('ab-glass-petals', 'Glass Petals', ['#204a94', '#2f66c0', '#9cc0ee', '#d4e4fb', '#7aa8ec', '#ff9a80', '#2c6a3a', '#28405c'], { layout: 'glass', dust: 0.7 }, { grain: 0.18, glow: 0.55, from: 0.65 }),
  // Chrysanthemums on a slope, melting into pink haze above and shade below.
  afterbloomPreset('ab-hillside-haze', 'Hillside Haze', ['#0d0a08', '#a6d4f2', '#f0bfd6', '#f6543a', '#fcc658', '#ffe8ea', '#c487cc', '#4a4a22'], { layout: 'hillside' }, { grain: 0.15, glow: 0.3, from: 0.7 }),
  // Crocuses at blue hour, coral flowers behind them and a warm one close to the lens.
  afterbloomPreset('ab-dusk-garden', 'Dusk Garden', ['#192226', '#88bfea', '#37727f', '#e6c8e2', '#f07f68', '#ffe0b0', '#f59430', '#4c5c46'], { layout: 'dusk' }),
  // Daisies doubled and ghosted at the edge of a prism.
  afterbloomPreset('ab-prism-daisies', 'Prism Daisies', ['#08222e', '#86d6de', '#2a3270', '#f2ac98', '#cc96b8', '#fff2d4', '#f6a81e', '#74701e'], { layout: 'prism' }, { grain: 0.1, glow: 0.6, from: 0.55 }),
  // Blue orchids with low sun burning on their edges.
  afterbloomPreset('ab-ember-orchid', 'Ember Orchid', ['#060e1e', '#6cc4d8', '#163468', '#1f4ad0', '#8f8cf0', '#ffe0a0', '#ff6420', '#c01a2c'], { layout: 'orchid' }, { grain: 0.1, glow: 0.6, from: 0.5 }),
  // Closed buds and one open flower in a dark room.
  afterbloomPreset('ab-quiet-buds', 'Quiet Buds', ['#090b10', '#26282c', '#433d37', '#d2c0b8', '#8f9060', '#f2ecda', '#b8c07c', '#56702c'], { layout: 'buds' }, { glow: 0.2, from: 0.7, tags: ['dark'] }),
  // Petals of ice, one over another, with a spectrum on their rims.
  afterbloomPreset('ab-crystal-bloom', 'Crystal Bloom', ['#173a4a', '#9fd0e2', '#4787a2', '#eaf8fc', '#7fb6ca', '#ffffff', '#ff9450', '#3ec4f6'], { layout: 'crystal' }, { grain: 0.1, glow: 0.5, from: 0.65 }),
  // Flowers pressed behind a cold wet window.
  afterbloomPreset('ab-rain-window', 'Rain Window', ['#0c2529', '#e6dacc', '#a6aaa2', '#3f8486', '#a5222a', '#faecda', '#dd6c42', '#b0aca4'], { layout: 'rain', drops: 0.8 }, { grain: 0.08, glow: 0.15, from: 0.8 }),
  // White crocuses in mint and lilac air.
  afterbloomPreset('ab-mint-crocus', 'Mint Crocus', ['#1c1a2e', '#c9f0e2', '#5f7fa0', '#d9c2ff', '#8fb8ff', '#f4ffe8', '#b48cff', '#3f5a58'], { layout: 'dusk', flower: 'crocus', size: 1.25, cx: 0.56, cy: 0.52, bloom: 1.3, seed: 9 }, { pro: true }),
  // Peach chrysanthemums on a warm morning.
  afterbloomPreset('ab-peach-morning', 'Peach Morning', ['#5a3038', '#ffe3cf', '#e2a294', '#fff0e6', '#ff9a86', '#fff6df', '#ffb25c', '#7a7350'], { layout: 'prism', flower: 'mum', bloom: 1.2, seed: 12, turn: 30 }, { glow: 0.5, from: 0.65, tags: ['light'] }),
  // Rose windflowers in the prism.
  afterbloomPreset('ab-rose-prism', 'Rose Prism', ['#1d0f22', '#f2b8d0', '#5c2f78', '#ff9cb8', '#c48cf0', '#fff0e0', '#ffc24a', '#5a7a58'], { layout: 'prism', flower: 'anemone', camera: 1.6, fringe: 1.6 }, { glow: 0.6, from: 0.6, pro: true }),
  // White orchids, gold light, a dark room.
  afterbloomPreset('ab-gold-orchid', 'Gold Orchid', ['#0e0b08', '#a89878', '#3a2f20', '#f0e6d8', '#ffdcae', '#fff0cc', '#e89a30', '#7a4a22'], { layout: 'orchid', bloom: 1.2, seed: 5, turn: -20 }, { glow: 0.45, from: 0.65, tags: ['dark'], pro: true }),
  // A daisy under the moon, its petals full of night.
  afterbloomPreset('ab-moon-daisy', 'Moon Daisy', ['#04060f', '#0c1738', '#2a4474', '#dfe8ff', '#8fa8e8', '#fff6e0', '#f0c860', '#24382f'], { layout: 'glass', flower: 'daisy', dust: 1.1, bloom: 1.3, cy: 0.53 }, { grain: 0.2, glow: 0.5, from: 0.6, tags: ['dark'] }),
  // A slope of pink windflowers under a pale sky.
  afterbloomPreset('ab-sakura-hill', 'Sakura Hill', ['#2c1a2a', '#cfe6f6', '#fbd6e4', '#ff9ec0', '#ffd8e6', '#fff6f2', '#e6a0e0', '#6a7a5a'], { layout: 'hillside', flower: 'anemone', seed: 14, bloom: 1.2 }, { glow: 0.35, from: 0.7, tags: ['light'] }),
  // A lilac crocus on old film, sunset behind it.
  afterbloomPreset('ab-sunset-crocus', 'Sunset Crocus', ['#1a0a24', '#5a2470', '#f08a70', '#ecd2ff', '#ff9ac0', '#ffc46a', '#ff8a2a', '#8a6a4a'], { layout: 'memory', flower: 'crocus', focus: 0.8, bloom: 1.3, size: 1.45, cy: 0.63 }, { glow: 0.45, from: 0.55, pro: true }),
  // Rose quartz petals.
  afterbloomPreset('ab-rose-quartz', 'Rose Quartz', ['#4a1f34', '#f6c4d4', '#b06a8a', '#fff0f4', '#e8a0bc', '#ffffff', '#ffb070', '#a890ff'], { layout: 'crystal', seed: 21, flower: 'anemone' }, { grain: 0.1, glow: 0.45, from: 0.7, pro: true }),
  // Violet flowers behind the rain.
  afterbloomPreset('ab-violet-rain', 'Violet Rain', ['#100c22', '#b4b8e0', '#5a5c9a', '#7a5ce0', '#d04a9a', '#eee8ff', '#ff8ac0', '#a8a4d0'], { layout: 'rain', seed: 8, drops: 1 }, { grain: 0.08, glow: 0.25, from: 0.7, pro: true }),
];
SCENE_PRESETS.push(...AFTERBLOOM_PRESETS);

// ---- New Year, 2026-12-23: the last night of the year. Fireworks (the object: golden willows, peonies,
// rings, a grand finale, over a city and its reflection), champagne, silk and sparklers in midnight
// blue and gold, the calm first sunrise, and three with words that keep themselves up to date: the
// year, a live countdown to midnight and a loop that counts ten to one.
export const NEWYEAR = { id: 'newyear', label: 'New Year', until: '2027-01-03T00:00:00Z' };
/** True while the pop-up card for the collection is on. */
export const newYearOn = (now = Date.now()) => now < Date.parse(NEWYEAR.until);
{
  const base = (id) => SCENE_PRESETS.find((p) => p.id === id);
  const jclone = (o) => JSON.parse(JSON.stringify(o));
  const meta = (o) => ({ tags: [NEWYEAR.id, 'celebration', ...(o.tags || [])], added: '2026-12-23', ...(o.pro ? { pro: true } : {}) });
  /** A preset built on an existing one: its state, edited. */
  const from = (id, name, src, edit, o = {}) => {
    const state = jclone(base(src).state);
    edit(state);
    return { id, name, ...meta(o), state, controls: o.controls || base(src).controls };
  };
  const scene = (id, name, state, controls, o = {}) => ({ id, name, ...meta(o), state, controls });
  const recolor = (s, cols) => s.gradient.stops.forEach((st, i) => { st.color = cols[i % cols.length]; });
  const night = (...cols) => ({ space: 'oklab', stops: stops(cols.map((c, i) => [i / (cols.length - 1), c])) });
  const fx = (o = {}) => ({ grain: 0.05, grainMono: true, glow: 0.35, glowThreshold: 0.5, vignette: 0.2, ...o });
  const shells = (o = {}) => ({ type: 'fireworks', ...o });
  /** A night sky with fireworks. `sky`: from the top down. */
  const show = (id, name, sky, els, o = {}) => scene(id, name, {
    gradient: night(...sky),
    shape: { mode: 'linear', angle: 90, wrap: 'clamp' },
    distort: { warp: 0.05, warpScale: 0.8, liquid: 0 },
    elements: [].concat(els),
    effects: fx(o.fx),
    anim: { evolve: 1, drift: 0, duration: 12, ...o.anim },
    ...(o.text ? { text: o.text } : {}),
  }, [...(o.controls || []), ...fireworkControls(sky.length)], { ...o, tags: ['fireworks', 'sparkle', ...(o.tags || [])] });
  const fireworkControls = (n) => [
    C.elColor(0, 'color', 'Sparks 1'), C.elColor(0, 'glowColor', 'Sparks 2'), C.elColor(0, 'accent', 'Sparks 3'),
    C.stops(Array.from({ length: Math.ceil(n / 2) }, (_, i) => i), 'Sky'), C.stops(Array.from({ length: Math.floor(n / 2) }, (_, i) => i + Math.ceil(n / 2)), 'Horizon'),
    C.seg('elements.0.style', 'Shells', [['peony', 'Round'], ['willow', 'Willow'], ['ring', 'Ring'], ['mixed', 'Mixed']].map(([value, label]) => ({ value, label }))),
    C.int('elements.0.count', 'How many', 1, 16), C.el(0, 'size', 'Size', 0.05, 0.8, 0.005), C.el(0, 'rays', 'Sparks', 20, 220, 1, { integer: true }),
    C.el(0, 'trail', 'Trails', 0.03, 1), C.el(0, 'fall', 'Fall', 0, 1.5), C.el(0, 'glitter', 'Glitter', 0, 1), C.el(0, 'y', 'Height', 0, 1, 0.005),
    { kind: 'slider', path: 'elements.0.seed', label: 'Variation', min: 1, max: 99, step: 1, integer: true },
  ];
  const words = (content, o = {}) => ({ on: true, content, font: 'instrument', weight: 400, size: 0.3, spacing: -0.03, color: '#fff6e0', glow: 0.35, glowColor: '#ffcf8a', x: 0.5, y: 0.5, place: 'over', fit: true, ...o });

  const NEWYEAR_PRESETS = [
    // Golden willows, hanging in the air like weeping branches.
    show('ny-golden-willows', 'Golden Willows', ['#02030a', '#060a1c', '#141433', '#2a1c34'], shells({ style: 'willow', count: 6, size: 0.4, y: 0.38, life: 0.5, rays: 130, trail: 0.6, fall: 0.75, glitter: 0.35, brightness: 1.7, spread: 0.72, spreadY: 0.24, seed: 3, color: '#ffd890', glowColor: '#ffb04a', accent: '#fff0c4' }), { tags: ['gold'] }),
    // The end of the show: everything at once.
    show('ny-grand-finale', 'Grand Finale', ['#03030b', '#0a0a22', '#1c1440', '#4a1e4a'], [
      shells({ style: 'mixed', count: 14, size: 0.3, y: 0.36, life: 0.4, rays: 120, spread: 0.85, spreadY: 0.36, brightness: 1.6, seed: 11, color: '#ffd27a', glowColor: '#ff4f86', accent: '#74c0ff' }),
      shells({ style: 'willow', count: 3, size: 0.46, y: 0.32, life: 0.55, rays: 140, trail: 0.6, fall: 0.8, glitter: 0.4, rockets: 0, spread: 0.5, spreadY: 0.1, brightness: 1.3, seed: 6, color: '#ffe0a0', glowColor: '#ffc060', accent: '#fff2cc' }),
    ], { pro: true }),
    // Midnight over the city, with the show mirrored in the bay.
    from('ny-city-midnight', 'City at Midnight', 'city-dusk', (s) => {
      recolor(s, ['#ffcf8e', '#6a3260', '#2a2058', '#0f1238', '#03040f']);
      s.style.skyline = { ...s.style.skyline, city: 'towers', height: 0.4, density: 0.6, windows: 0.75, sun: 0, water: 0.8, haze: 0.45, horizon: 0.76, twinkle: 2 };
      s.elements = [shells({ style: 'peony', count: 9, size: 0.29, y: 0.27, life: 0.42, rays: 120, trail: 0.55, fall: 0.65, spread: 0.85, spreadY: 0.18, brightness: 1.7, seed: 7, color: '#ffd27a', glowColor: '#ff5e8a', accent: '#8ac8ff' })];
      s.effects = fx({ grain: 0.06, glow: 0.4 });
      s.anim = { ...s.anim, duration: 12 };
    }, { pro: true, tags: ['fireworks', 'city'], controls: [...fireworkControls(5), C.num('style.skyline.windows', 'Lit windows', 0, 1), C.num('style.skyline.water', 'Reflection', 0, 1)] }),
    // Pink and rose peonies over plum.
    show('ny-rose-peonies', 'Rose Peonies', ['#0a0312', '#1c0826', '#3c1038', '#7a2850'], shells({ style: 'peony', count: 8, size: 0.29, y: 0.4, life: 0.4, rays: 130, trail: 0.5, fall: 0.45, spread: 0.78, spreadY: 0.34, brightness: 1.6, seed: 4, color: '#ff8ab8', glowColor: '#ffd0a0', accent: '#ff5a9a' }), { tags: ['pink'] }),
    // Silver and ice, almost no color at all.
    show('ny-silver-night', 'Silver Night', ['#020306', '#070a12', '#101623', '#1c2536'], shells({ style: 'peony', count: 6, size: 0.36, y: 0.42, life: 0.46, rays: 170, trail: 0.7, fall: 0.6, glitter: 0.5, spread: 0.72, spreadY: 0.28, brightness: 1.5, seed: 15, color: '#f4f8ff', glowColor: '#b8d0f4', accent: '#ffffff' }), { tags: ['silver', 'black'], pro: true }),
    // Bubbles rising through a glass of champagne.
    scene('ny-champagne-rise', 'Champagne Rise', {
      gradient: night('#f7e9c8', '#f0d49a', '#dcae66', '#ab7a3c', '#5e3d1a'),
      shape: { mode: 'linear', angle: 90, wrap: 'clamp' },
      distort: { warp: 0.16, warpScale: 0.6, warpDetail: 2, liquid: 0.08 },
      elements: [
        { type: 'sparks', x: 0.5, y: 1.03, size: 1.1, count: 220, rise: 1.25, speed: 1, dotSize: 1.15, feather: 0.1, glow: 0.2, flare: 0, brightness: 0.8, sway: 0.01, depth: 0.9, haze: 0.05, shrink: 0, fade: 0.1, twinkle: 1, flicker: 0.1, seed: 5, color: '#fffbee', glowColor: '#ffe2a0', accent: '#fff4d0' },
      ],
      effects: fx({ grain: 0.05, glow: 0.15, vignette: 0.08 }),
      anim: { evolve: 1, drift: 0.1, duration: 12 },
    }, [
      C.stops([0, 1], 'Light'), C.stops([2], 'Gold'), C.stops([3, 4], 'Glass'), C.elColor(0, 'color', 'Bubbles'),
      C.int('elements.0.count', 'How many', 10, 400), C.el(0, 'dotSize', 'Bubble size', 0.3, 4), C.el(0, 'speed', 'Speed', 1, 4, 1, { integer: true, when: onMotion }), C.el(0, 'sway', 'Sway', 0, 0.1, 0.001), ctl.grain,
    ], { tags: ['gold', 'champagne'] }),
    // Black satin with gold light along the folds.
    from('ny-black-tie', 'Black Tie', 'champagne-drape', (s) => {
      recolor(s, ['#fff6e0', '#f2c878', '#8a5a20', '#1e1408', '#050403']);
      Object.assign(s.style.silk, { folds: 0.4, depth: 0.85, angle: 32, lustre: 1, highlights: 1, weave: 0.06 });
      s.effects = fx({ grain: 0.06, glow: 0.25, vignette: 0.25 });
    }, { tags: ['silk', 'gold'] }),
    // Sparklers waved in the dark.
    from('ny-sparkler-trails', 'Sparkler Trails', 'lx-gold-sparkler', (s) => {
      recolor(s, ['#1c1630', '#05060f', '#0a0c1c', '#04050c', '#080a18', '#141028', '#181430']);
    }, { tags: ['gold', 'light'] }),
    // The first morning of the year.
    scene('ny-first-light', 'First Light', {
      gradient: night('#2c3f78', '#6a78b4', '#c49cc0', '#f6b8a4', '#ffd8a8', '#fff0d0'),
      shape: { mode: 'linear', angle: 90, wrap: 'clamp' },
      distort: { warp: 0.12, warpScale: 0.7, warpDetail: 3, liquid: 0.05 },
      elements: [{ type: 'sun', style: 'sun', x: 0.5, y: 0.72, size: 0.09, glowSize: 0.6, glow: 0.7, rim: 0, softness: 0.02, color: '#fffaf0', glowColor: '#ffb478' }],
      effects: fx({ grain: 0.09, glow: 0.25, vignette: 0.08 }),
      anim: { evolve: 1, drift: 0.12, duration: 12 },
      tracks: [wave('elements.0.glow', 0.55, 0.85, { label: 'Sun glow', min: 0, max: 2 })],
    }, [
      C.stops([0, 1], 'Sky'), C.stops([2, 3], 'Blush'), C.stops([4, 5], 'Horizon'), C.elColor(0, 'color', 'Sun'), C.elColor(0, 'glowColor', 'Sun glow'),
      C.el(0, 'size', 'Sun size', 0.02, 0.4, 0.001), C.el(0, 'y', 'Sun height', 0, 1, 0.001), ctl.grain,
    ], { tags: ['sunrise', 'calm'] }),
    // The year in light: it always shows the one being counted down to.
    show('ny-hello-year', 'Hello, New Year', ['#02030a', '#080a1e', '#16163a', '#2e2044'], shells({ style: 'peony', count: 8, size: 0.4, y: 0.42, life: 0.46, rays: 130, trail: 0.6, glitter: 0.35, fall: 0.6, spread: 0.9, spreadY: 0.34, brightness: 1.3, seed: 9, color: '#ffd890', glowColor: '#ff9a6a', accent: '#fff0c4' }),
      { text: words('{newyear}', { size: 0.42 }), controls: [C.color('text.color', 'Text'), C.num('text.size', 'Text size', 0.02, 0.8, 0.001)], tags: ['text', 'gold'] }),
    // The time left to midnight, ticking.
    show('ny-countdown', 'Live Countdown', ['#02040c', '#081030', '#142050', '#30306a'], shells({ style: 'willow', count: 4, size: 0.36, y: 0.3, life: 0.5, rays: 110, trail: 0.6, fall: 0.7, glitter: 0.3, rockets: 0.4, spread: 0.85, spreadY: 0.16, brightness: 0.9, seed: 12, color: '#ffe2a8', glowColor: '#a8c0ff', accent: '#ffd080' }),
      { text: words('{countdown}', { font: 'mono', weight: 300, size: 0.15, spacing: -0.04, y: 0.52, glow: 0.2, blocks: [{ content: 'to the New Year', font: 'instrument', weight: 400, italic: true, size: 0.06, color: '#e6ddc8', align: 'center', x: 0.5, y: 0.65 }] }), controls: [C.color('text.color', 'Text'), C.num('text.size', 'Text size', 0.02, 0.6, 0.001)], tags: ['text', 'clock'], pro: true }),
    // Ten to one, a shell for every second. Loop it straight into midnight.
    show('ny-ten-to-one', 'Ten to One', ['#050208', '#180616', '#40102c', '#8a2a3a'], shells({ style: 'peony', count: 10, size: 0.42, y: 0.5, life: 0.2, rays: 150, trail: 0.7, fall: 0.35, rockets: 0, spread: 0.55, spreadY: 0.4, brightness: 1.1, seed: 21, color: '#ffcf80', glowColor: '#ff7a5a', accent: '#ffe8c0' }),
      { text: words('{count}', { font: 'bebas', size: 0.6, spacing: 0, glow: 0.4 }), anim: { duration: 10 }, controls: [C.color('text.color', 'Number'), C.num('text.size', 'Number size', 0.02, 1, 0.001)], tags: ['text', 'countdown'] }),
  ];
  SCENE_PRESETS.push(...NEWYEAR_PRESETS);
}

// "New": presets added in the last two weeks (and always the dozen newest, so the New shelf is
// never empty), worked out from each preset's `added` date rather than kept as a tag that
// never comes off. Every other "new" tag is dropped.
export const NEW_PRESET_DAYS = 14;
{
  const now = Date.now();
  const dated = SCENE_PRESETS.filter((p) => p.added).sort((a, b) => b.added.localeCompare(a.added));
  const newest = new Set(dated.slice(0, 12));
  for (const p of SCENE_PRESETS) {
    const recent = !!p.added && now - Date.parse(`${p.added}T00:00:00Z`) < NEW_PRESET_DAYS * 864e5;
    const tags = (p.tags || []).filter((t) => t !== 'new');
    p.tags = recent || newest.has(p) ? [...tags, 'new'] : tags;
  }
}

// Pro picks from every collection (besides the presets marked `pro: true` where they're made):
// free to open, change and try, and exported without the watermark with Pro.
const PRO_PICKS = new Set([
  'analog-blue-smoke', 'analog-photocopy', 'analog-blue-scan', 'analog-ink-roll',
  'grunge-cobalt-grain', 'grunge-ember-grain', 'grunge-violet-grain', 'grunge-sea-salt',
  'grunge-patina', 'sheet-folded-navy', 'paper-autumn-cut', 'paper-rose-portal',
  'paper-midnight-ridge', 'lx-moon-tide', 'lx-dusk-drive', 'lx-meadow-pan', 'lx-ember-smear',
  'fluted-violet-halo', 'fluted-hourglass', 'fluted-ember', 'fluted-navy', 'fluted-orchid',
  'fluted-violet', 'lg-teal-blinds', 'lg-mint-halftone', 'lg-violet-marks', 'lg-olive-grid',
  'cosmic-event-horizon', 'cosmic-stellar-arc', 'cosmic-ember-arc', 'violet-crest', 'ember-crest',
  'sage-ambience', 'honey-dusk', 'muted-tide', 'lagoon-ambience', 'lilac-dusk', 'blue-hour-haze',
  'black-silk', 'graphite-glow', 'onyx-bands', 'storm-grey', 'grain-mist', 'ink-anemone',
  'single-bloom', 'moonlit-daisies', 'garden-light', 'lilac-motion', 'indigo-night', 'red-dahlia',
  'crocus-glow', 'tidal-blur', 'sage-poppies', 'white-surf', 'desert-shore', 'polar-sea',
  'magenta-line', 'ember-dye', 'burgundy-tide', 'lavender-ash', 'crimson-haze', 'scarlet-drift',
  'signal-flare', 'pink-static', 'terracotta-clay', 'teal-clay', 'espresso', 'matcha-latte',
  'pumpkin-spice', 'cranberry', 'chestnut', 'lumen-noir-reeds', 'lumen-rose-reeds',
  'lumen-steel-reeds', 'promin', 'friday', 'aura-silver-edge', 'solar-rise', 'blue-signal',
  'aurora-night',
  // 2026-11-20: picked from Dither dots, Holiday glow, Storm, Blooms, Line fields and Velvet flames.
  'dither-sage-waves', 'dither-rose-orb', 'hol-dither-bauble', 'storm-strike', 'storm-glass',
  'hol-mulled-wine', 'hol-ruby-glass', 'blooms-red-swirl', 'blooms-cosmos-blur', 'lines-mono-swirl',
  'lines-violet-waves', 'flame-orchid', 'flame-solar-tongues', 'flame-blue-limb', 'flame-rose-wave',
  'hol-silver-tinsel', 'flame-cobalt-tongues',
]);
for (const p of SCENE_PRESETS) if (PRO_PICKS.has(p.id)) p.pro = true;

/** The presets tagged New, newest first (on phones the preset lists open on them). */
export const NEW_PRESETS = SCENE_PRESETS.filter((p) => p.tags?.includes('new')).sort((a, b) => (b.added || '').localeCompare(a.added || ''));
