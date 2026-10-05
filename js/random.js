// Tasteful randomization: palettes from color harmonies, and whole scenes.

import { HARMONIES, harmonyPalette } from './color.js';
import { CURVE_PRESETS } from './curves.js';
import { defaultPatternLayer } from './state.js';

const pick = (arr) => arr[Math.floor(Math.random() * arr.length)];
const range = (a, b) => a + Math.random() * (b - a);
const chance = (p) => Math.random() < p;
const round = (v, d = 2) => Math.round(v * 10 ** d) / 10 ** d;

/** New stop colors (keeps count and positions). */
export function randomizeColors(state, harmony) {
  const kind = harmony || pick(HARMONIES).id;
  const colors = harmonyPalette(kind, Math.random() * 360, state.gradient.stops.length);
  const order = [...state.gradient.stops].sort((a, b) => a.pos - b.pos);
  order.forEach((st, i) => {
    st.color = colors[i];
  });
}

export function evenStops(n) {
  return Array.from({ length: n }, (_, i) => ({
    pos: n === 1 ? 0 : round(i / (n - 1), 3),
    color: '#888888',
    x: round(range(0.1, 0.9)),
    y: round(range(0.1, 0.9)),
  }));
}

/** Randomize the whole scene while keeping canvas size and animation length. */
export function randomScene(state) {
  const s = state;
  const n = Math.floor(range(3, 7));
  s.gradient.stops = evenStops(n);
  s.gradient.space = pick(['oklab', 'oklab', 'oklch', 'linear']);
  s.gradient.easing = pick(['linear', 'linear', 'smooth']);
  randomizeColors(s);

  const sh = s.shape;
  sh.mode = pick(['curves', 'curves', 'mesh', 'mesh', 'linear', 'radial', 'noise', 'noise', 'conic', 'spiral', 'diamond', 'flow', 'retro', 'silk']);
  sh.angle = Math.round(range(0, 360));
  sh.cx = round(range(0.2, 0.8));
  sh.cy = round(range(0.2, 0.8));
  sh.zoom = round(range(0.8, 1.6));
  sh.twist = round(range(0.8, 3));
  sh.combine = pick(['average', 'average', 'multiply', 'screen', 'max', 'difference']);
  sh.balance = round(range(0.3, 0.7));
  sh.curveX = pick(CURVE_PRESETS).points.map((p) => [...p]);
  sh.curveY = pick(CURVE_PRESETS.filter((c) => c.id !== 'flat')).points.map((p) => [...p]);
  sh.tone = [[0, 0], [1, 1]];
  sh.wrap = pick(['mirror', 'mirror', 'clamp', 'repeat']);
  sh.repeat = round(chance(0.6) ? 1 : range(1.2, 3));
  sh.offset = 0;
  sh.bands = chance(0.12) ? Math.floor(range(5, 12)) : 0;
  sh.feather = round(range(0.05, 0.6));
  sh.meshSoftness = round(range(1.1, 2.2));
  sh.noiseScale = round(range(0.9, 2.2));
  sh.noiseDetail = Math.floor(range(2, 6));

  const d = s.distort;
  d.warp = round(range(0.05, 0.6));
  d.warpScale = round(range(0.8, 2.4));
  d.warpDetail = Math.floor(range(3, 6));
  d.liquid = round(chance(0.6) ? range(0, 0.5) : 0);
  d.flow = round(range(0.2, 0.8));
  d.swirl = round(chance(0.2) ? range(-0.4, 0.4) : 0);
  d.waves = round(chance(0.25) ? range(0.1, 0.5) : 0);
  d.wavesFreq = round(range(0.8, 4));
  d.wavesAngle = Math.round(range(0, 180));
  d.ripple = round(chance(0.12) ? range(0.1, 0.4) : 0);
  d.kaleido = chance(0.08) ? pick([4, 6, 8, 12]) : 0;
  d.pixelate = 0;
  d.seed = Math.floor(range(0, 1000));

  const g = s.glass;
  g.style = chance(0.22) ? pick(['ribs', 'ribs', 'waves', 'tiles', 'hex', 'rings', 'bubbles', 'shards', 'frosted']) : 'none';
  g.strength = round(range(0.4, 0.9));
  g.count = Math.round(range(10, 36));
  g.angle = pick([0, 0, 90, 45]);
  g.curve = round(range(0.3, 0.8));
  g.light = round(range(0.15, 0.5));
  g.shadow = round(range(0, 0.3));
  g.frost = chance(0.2) ? round(range(0.1, 0.5)) : 0;
  g.dispersion = chance(0.25) ? round(range(0.1, 0.5)) : 0;
  g.irregular = 0;
  g.drift = 0;

  const e = s.effects;
  e.grain = round(range(0.06, 0.25));
  e.grainBlend = pick(['overlay', 'overlay', 'softLight']);
  e.glow = round(chance(0.6) ? range(0.1, 0.5) : 0);
  e.glowThreshold = round(range(0.4, 0.7));
  e.chroma = round(chance(0.15) ? range(0.05, 0.3) : 0);
  e.vignette = round(range(0, 0.4));
  e.soft = 0;
  e.dither = 0;

  const gl = s.glitter;
  gl.amount = round(chance(0.18) ? range(0.1, 0.4) : 0);
  gl.shape = pick(['star', 'star', 'star6', 'cross', 'dot', 'bokeh']);
  gl.color = '#ffffff';

  s.patterns = chance(0.3)
    ? [Object.assign(defaultPatternLayer(pick(['dots', 'grid', 'lines', 'contours', 'halftone', 'scanlines', 'hex', 'waves', 'crosshatch', 'triangles'])), {
        scale: Math.round(range(10, 48)),
        weight: round(range(0.05, 0.4)),
        opacity: round(range(0.12, 0.35)),
        rotation: pick([0, 0, 45, 30]),
        blend: pick(['overlay', 'softLight', 'screen', 'multiply']),
        color: pick(['#ffffff', '#000000']),
      })]
    : [];

  const dt = s.dots;
  dt.on = chance(0.15);
  dt.layout = pick(['grid', 'hex', 'scatter', 'radial']);
  dt.shape = pick(['circle', 'circle', 'square', 'ring', 'sparkle']);
  dt.spacing = Math.round(range(14, 40));
  dt.size = round(range(0.15, 0.5));
  dt.opacity = round(range(0.3, 0.8));
  dt.flicker = chance(0.5) ? round(range(0.2, 0.8)) : 0;

  Object.assign(s.adjust, { exposure: 0, contrast: 1, brightness: 0, saturation: 1, hue: 0, temperature: 0 });

  const a = s.anim;
  a.cycle = chance(0.3) ? pick([1, -1]) : 0;
  a.rotate = chance(0.1) ? pick([1, -1]) : 0;
  a.evolve = chance(0.85) ? 1 : 2;
  a.drift = round(range(0.05, 0.35));
  a.meshMotion = round(range(0.1, 0.4));
  s.elements = [];
  s.tracks = [];
  s.preset = '';
  s.palette = '';
  s.name = 'Random';
}
