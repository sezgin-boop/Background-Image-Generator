// Code export: turns a design into code (CSS, Tailwind, SVG, React, SwiftUI, Flutter, design tokens,
// a website embed) and into prompts for AI image and video models.
//
// Linear, radial and conic designs become real gradients whose colors are sampled from the design's
// own color mapping (blend space, tone curve, repeats and bands included), so they match the preview.
// Everything else (mesh, curves, noise, objects, glass...) becomes a "mesh" of soft color blobs: the
// design's own mesh points, or colors sampled from a small render of the design.

import { hexToRgb, rgbToHex, linearToOklab, toSrgb, LUT_SIZE } from './color.js';
import { bakeLuts } from './luts.js';

const r2 = (v) => Math.round(v * 100) / 100;
const r3 = (v) => Math.round(v * 1000) / 1000;
const pct = (v) => `${r2(v * 100)}%`;
const clamp01 = (v) => (v < 0 ? 0 : v > 1 ? 1 : v);

// ------------------------------------------------------------------ color mapping (as the shader does it)

function mapper(state) {
  const { grad, curves } = bakeLuts(state);
  const s = state.shape;
  const wrap = s.wrap === 'clamp' ? 0 : s.wrap === 'repeat' ? 1 : 2;
  const wrapT = (x) => (wrap === 0 ? clamp01(x) : wrap === 1 ? x - Math.floor(x) : 1 - Math.abs(1 - (((x % 2) + 2) % 2)));
  const lut = (arr, row, x) => arr[row * LUT_SIZE + Math.round(clamp01(x) * (LUT_SIZE - 1))];
  const bands = s.bands >= 2 ? Math.round(s.bands) : 0;
  const feather = Math.max(0.001, s.feather ?? 0.35);
  const smooth = (a, b, x) => { const t = clamp01((x - a) / (b - a)); return t * t * (3 - 2 * t); };
  /** Hex color for gradient parameter t (before repeat, offset, tone curve and bands). */
  return (t) => {
    let v = lut(curves, 2, wrapT(t * (s.repeat || 1) + (s.offset || 0)));
    if (bands) {
      const x = v * bands;
      const i = Math.floor(x);
      v = clamp01((i + smooth(1 - feather, 1, x - i)) / (bands - 1));
    }
    const k = Math.round(clamp01(v) * (LUT_SIZE - 1)) * 4;
    return rgbToHex([toSrgb(grad[k]), toSrgb(grad[k + 1]), toSrgb(grad[k + 2])]);
  };
}

/** Sample the color along 0..1 into CSS-style stops, dropping points that add nothing. */
function sampleStops(colorAt, from, to, n) {
  const pts = [];
  for (let i = 0; i < n; i++) {
    const p = from + ((to - from) * i) / (n - 1);
    pts.push({ pos: p, color: colorAt(p) });
  }
  // Remove middle samples whose color is the same as both neighbors.
  return pts.filter((q, i) => i === 0 || i === pts.length - 1 || !(q.color === pts[i - 1].color && q.color === pts[i + 1].color));
}

function averageHex(list) {
  if (!list.length) return '#000000';
  const acc = [0, 0, 0];
  list.forEach((c) => hexToRgb(c).forEach((v, i) => (acc[i] += v * v)));
  return rgbToHex(acc.map((v) => Math.sqrt(v / list.length)));
}

// ------------------------------------------------------------------ pattern layers as CSS

/**
 * Lines, grids and rings as CSS repeating gradients (sizes follow the element's height, like the
 * design). Returns [css layers (top first), whether every visible pattern layer was converted].
 */
function cssPatterns(state, aspect) {
  const out = [];
  let all = true;
  const u = 1 / 1080; // design px → fraction of the height
  for (const l of (state.patterns || []).slice().reverse()) {
    if (!l.on || l.type === 'none') continue;
    const col = hexA(l.color, Math.min(1, l.opacity * 1.15));
    const clear = hexA(l.color, 0);
    const lw = (0.35 + clamp01(l.weight) * 10) * u;
    if ((l.type === 'lines' || l.type === 'grid' || l.type === 'crosshatch') && !(l.warp > 0.05)) {
      const dirs = l.type === 'lines' ? [l.rotation + 90] : l.type === 'grid' ? [l.rotation + 90, l.rotation] : [l.rotation + 45, l.rotation - 45];
      const gaps = l.type === 'grid' ? [l.scale * (l.aspect || 1), l.scale] : [l.scale * (l.type === 'lines' ? l.aspect || 1 : 1), l.scale];
      dirs.forEach((deg, i) => {
        const th = (deg * Math.PI) / 180;
        const ext = Math.abs(aspect * Math.sin(th)) + Math.abs(Math.cos(th));
        const gap = (gaps[i] * u) / ext;
        const w = lw / ext;
        out.push(`repeating-linear-gradient(${r2(deg)}deg, ${col} 0 ${r3(w * 100)}%, ${clear} ${r3(w * 100)}% ${r3(gap * 100)}%)`);
      });
    } else if (l.type === 'rings' && !(l.warp > 0.05)) {
      const cx = (state.shape.cx || 0.5) + ((l.offsetX || 0) * u) / aspect;
      const cy = (state.shape.cy || 0.5) + (l.offsetY || 0) * u;
      const sc = Math.max(1, l.scale) * u;
      const first = l.subdiv >= 1 ? l.horizon || 0 : 0;
      const count = l.subdiv >= 1 ? Math.round(l.subdiv) : 0;
      if (count) {
        // A band of rings, fading outward: every ring gets its own stops.
        const outer = (first + count + 0.5) * sc;
        const stops = [`${clear} 0%`];
        for (let k = 0; k < count; k++) {
          const r = (first + k + 0.5) * sc;
          const a = Math.min(1, l.opacity * 1.15) * (1 - (l.minor || 0) * (k / count));
          const c = hexA(l.color, a);
          stops.push(`${clear} ${r3(((r - lw) / outer) * 100)}%`, `${c} ${r3((r / outer) * 100)}%`, `${clear} ${r3(((r + lw) / outer) * 100)}%`);
        }
        out.push(`radial-gradient(${r2((outer / aspect) * 100)}% ${r2(outer * 100)}% at ${pct(cx)} ${pct(cy)}, ${stops.join(', ')}, ${clear} 100%)`);
      } else {
        out.push(`repeating-radial-gradient(${r2((sc / aspect) * 100)}% ${r2(sc * 100)}% at ${pct(cx)} ${pct(cy)}, ${clear} 0%, ${clear} ${r2((1 - lw / sc) * 50)}%, ${col} 50%, ${clear} ${r2((1 + lw / sc) * 50)}%, ${clear} 100%)`);
      }
    } else {
      all = false;
    }
  }
  return [out, all];
}

// ------------------------------------------------------------------ the model every generator reads

/** Whether the design's shape is a plain gradient (objects are added as circle layers on top). */
function gradientOnly(state) {
  const d = state.distort;
  return state.glass.style === 'none' && (d.warp || 0) + (d.liquid || 0) <= 0.2
    && !(d.waves > 0.1) && !(d.ripple > 0.05) && !d.swirl && !(d.kaleido >= 2) && !(d.burst > 0.05) && d.mirror === 'off';
}

const hexA = (hex, a) => `${hex}${Math.round(clamp01(a) * 255).toString(16).padStart(2, '0')}`;
const mixHex = (h1, h2, t) => { const a = hexToRgb(h1); const b = hexToRgb(h2); return rgbToHex(a.map((v, i) => v + (b[i] - v) * t)); };

/**
 * Objects that can be drawn as soft circles: { x, y, r (radius as a fraction of the height),
 * stops: [{ color, a (opacity), pos (fraction of r) }] }. Returns [layers, names of objects left out].
 */
function objectLayers(state) {
  const layers = [];
  const skipped = new Set();
  for (const el of state.elements || []) {
    if (el.on === false) continue;
    const R = Math.max(0.002, el.size);
    if (el.type === 'sun') {
      const g = Math.max(0.05, el.glowSize || 0.3);
      const outer = R * (1 + g * 2.5);
      const k = R / outer;
      // A partly lit rim (eclipse arcs) glows less all the way around.
      const glowA = Math.min(1, 0.35 + (el.glow || 0) * 0.4) * (el.arc >= 0.999 ? 1 : 0.3 + 0.7 * (el.arc ?? 1));
      const stops = el.style === 'ring'
        ? [{ color: el.glowColor, a: 0, pos: 0 }, { color: el.glowColor, a: 0, pos: k * 0.8 }, { color: el.rimColor || el.color, a: 1, pos: k }, { color: el.glowColor, a: glowA * 0.6, pos: k * 1.1 }, { color: el.glowColor, a: 0, pos: 1 }]
        : [{ color: el.color, a: 1, pos: 0 }, { color: el.color, a: 1, pos: k * 0.97 }, { color: el.style === 'eclipse' ? el.rimColor || el.glowColor : el.glowColor, a: glowA, pos: k * 1.02 }, { color: el.glowColor, a: glowA * 0.35, pos: k * 1.4 }, { color: el.glowColor, a: 0, pos: 1 }];
      layers.push({ x: el.x, y: el.y, r: outer, stops });
    } else if (el.type === 'planet' || el.type === 'blob' || el.type === 'bubble') {
      const light = el.color || '#ffffff';
      const dark = el.shadowColor || mixHex(light, '#000000', 0.7);
      const rim = el.rimColor || light;
      const mid = el.type === 'planet' && el.lightSide > 1 ? dark : mixHex(light, dark, 0.45);
      layers.push({ x: el.x, y: el.y, r: R * 1.01, stops: [{ color: el.type === 'planet' && el.lightSide > 1 ? dark : light, a: 1, pos: 0 }, { color: mid, a: 1, pos: 0.7 }, { color: dark, a: 1, pos: 0.93 }, { color: rim, a: 1, pos: 0.975 }, { color: rim, a: 0, pos: 1 }] });
    } else if (el.type === 'halo') {
      layers.push({ x: el.x, y: el.y, r: R * 1.2, stops: [{ color: el.glowColor || el.color, a: 0, pos: 0 }, { color: el.glowColor || el.color, a: 0, pos: 0.7 }, { color: el.color, a: 1, pos: 0.83 }, { color: el.glowColor || el.color, a: 0, pos: 1 }] });
    } else if (el.type === 'streaks') {
      // A soft glow in the streaks' color; the streaks themselves need the live version.
      layers.push({ x: el.x, y: el.y, r: Math.max(0.2, (el.size || 1) * 0.6), stops: [{ color: el.glowColor, a: 0.35, pos: 0 }, { color: el.glowColor, a: 0, pos: 1 }] });
      skipped.add('light streaks');
    } else if (el.type === 'sparks') {
      // The warm glow the sparks rise from; the sparks themselves need the live version.
      if (el.haze > 0) layers.push({ x: el.x, y: el.y, r: Math.max(0.1, (el.rise || 0.8) * 0.45), stops: [{ color: el.glowColor, a: Math.min(0.7, el.haze * 0.35), pos: 0 }, { color: el.glowColor, a: 0, pos: 1 }] });
      skipped.add('sparks');
    } else {
      skipped.add({ orb: 'lens orbs', blackhole: 'black holes', line: 'light lines', particles: 'particles', beams: 'light beams', shape3d: '3D shapes', rings: 'light rings', pills: 'glass stacks', ribbon: 'light ribbons' }[el.type] || 'objects');
    }
  }
  // Stops must run from 0 to 1 in order (SwiftUI and Flutter reject anything else).
  for (const l of layers) {
    let prev = 0;
    for (const q of l.stops) {
      q.pos = Math.min(1, Math.max(prev, q.pos));
      prev = q.pos;
    }
  }
  return [layers, [...skipped]];
}

/**
 * Describe the design for code: { kind, ... , base, colors, notes, grain, duration, motion, aspect }.
 * `samples` (optional): { cols, rows, colors } averaged from a render of the design, used when the
 * design can't be written as a single gradient.
 */
export function buildModel(state, samples) {
  const s = state.shape;
  const W = state.canvas.width;
  const H = state.canvas.height;
  const aspect = W / H;
  const colorAt = mapper(state);
  const rep = Math.max(1, s.repeat || 1);
  const n = Math.min(64, 10 + Math.ceil(rep * (s.bands >= 2 ? s.bands : 3)) * 3);
  const rad = Math.PI / 180;
  const notes = [];
  const e = state.effects;
  const d = state.distort;
  if (state.glass.style !== 'none') notes.push('glass');
  if (state.dots.on) notes.push('dots');
  if (state.glitter.amount > 0) notes.push('glitter');
  if ((d.warp || 0) + (d.liquid || 0) > 0.2) notes.push('warp');
  if (state.text?.on) notes.push('text');
  if (state.image?.on && state.image.asset) notes.push('the image layer');
  if ((state.shapes || []).some((sh) => sh.on !== false)) notes.push('drawn shapes');
  let model;
  const native = gradientOnly(state) || !samples;
  const [layers, skipped] = native ? objectLayers(state) : [[], []];
  notes.push(...skipped);
  if (s.mode === 'linear' && native) {
    const a = s.angle * rad;
    const ext = Math.abs(aspect * Math.cos(a)) + Math.abs(Math.sin(a));
    const proj = Math.cos(a) * (s.cx - 0.5) * aspect + Math.sin(a) * (s.cy - 0.5);
    const zoom = Math.max(0.02, s.zoom);
    const tAt = (p) => 0.5 + ((p - 0.5) * ext - proj) / (ext * zoom);
    model = { kind: 'linear', angle: r2((((s.angle + 90) % 360) + 360) % 360), stops: sampleStops((p) => colorAt(tAt(p)), 0, 1, n) };
  } else if ((s.mode === 'radial' || s.mode === 'diamond') && native) {
    const R = Math.max(0.02, s.zoom) * 0.5 * Math.hypot(aspect, 1);
    const cx = s.cx;
    const cy = s.cy;
    // Farthest corner, in radii, so repeating designs keep going to the edges.
    const far = Math.max(...[[0, 0], [1, 0], [0, 1], [1, 1]].map(([x, y]) => Math.hypot((x - cx) * aspect, y - cy))) / R;
    const reach = s.wrap === 'clamp' ? Math.min(far, 1) : far;
    let fx = s.mode === 'radial' ? s.focalX || 0 : 0;
    let fy = s.mode === 'radial' ? s.focalY || 0 : 0;
    const fl = Math.hypot(fx, fy);
    if (fl > 0.95) { fx *= 0.95 / fl; fy *= 0.95 / fl; }
    model = { kind: 'radial', cx, cy, R, reach, fx, fy, aspect, stops: sampleStops((p) => colorAt(p), 0, reach, n) };
    if (s.mode === 'diamond') notes.push('the diamond shape (drawn as a circle)');
    if (fx || fy) notes.push('the focal point in CSS (SVG and Flutter keep it)');
  } else if ((s.mode === 'conic' || s.mode === 'spiral') && native) {
    const mirror = s.wrap === 'mirror';
    // Shader: t = angle / TAU + 0.5 from the direction `angle` (or |angle| / PI when mirrored).
    const tAt = (u) => {
      const ang = (u - 0.5) * 2 * Math.PI;
      return mirror ? Math.abs(ang) / Math.PI : u;
    };
    model = { kind: 'conic', from: r2((((s.angle + 270) % 360) + 360) % 360), cx: s.cx, cy: s.cy, stops: sampleStops((u) => colorAt(tAt(u)), 0, 1, n) };
    if (s.mode === 'spiral') notes.push('the spiral twist');
  } else if (s.mode === 'mesh' && (native || gradientOnly(state))) {
    const soft = s.meshSoftness || 1.6;
    const blobs = state.gradient.stops.map((st) => ({ x: st.x, y: st.y, color: colorAt(st.pos), sx: 0.45 + 0.18 * soft, sy: 0.45 + 0.18 * soft }));
    model = { kind: 'mesh', blobs, base: averageHex(blobs.map((b) => b.color)) };
  } else if (samples) {
    const { cols, rows, colors } = samples;
    const blobs = [];
    for (let j = 0; j < rows; j++) for (let i = 0; i < cols; i++) blobs.push({ x: (i + 0.5) / cols, y: (j + 0.5) / rows, color: colors[j * cols + i], sx: 1.3 / cols, sy: 1.3 / rows });
    model = { kind: 'mesh', blobs, base: averageHex(colors), sampled: true };
    notes.push('fine detail (this code is a soft approximation of the whole picture)');
  } else {
    // No render to sample (should not happen in the app): fall back to a vertical gradient.
    model = { kind: 'linear', angle: 180, stops: sampleStops(colorAt, 0, 1, n) };
    notes.push('the shape (drawn as a vertical gradient)');
  }
  const colors = model.kind === 'mesh' ? model.blobs.map((b) => b.color) : model.stops.map((q) => q.color);
  model.base ||= averageHex(colors);
  model.layers = layers;
  const [patterns, allPatterns] = cssPatterns(state, aspect);
  model.patterns = patterns;
  const anyPattern = (state.patterns || []).some((l) => l.on && l.type !== 'none');
  // CSS-based formats draw lines, grids and rings; the others (and any other pattern) leave them out.
  model.cssNotes = [...notes, ...(anyPattern && !allPatterns ? ['some pattern layers'] : [])];
  if (anyPattern) notes.push('pattern layers');
  model.palette = [...new Set(state.gradient.stops.slice().sort((a, b) => a.pos - b.pos).map((q) => q.color.toLowerCase()))];
  model.notes = notes;
  model.grain = e.grain > 0.02 ? Math.min(0.35, e.grain * 1.1) : 0;
  model.duration = state.anim.duration;
  model.motion = state.output === 'motion';
  model.aspect = aspect;
  model.width = W;
  model.height = H;
  model.name = state.name || 'Hueloop';
  return model;
}

/** Average colors of a rows × cols grid of an RGBA image (for sampled designs). */
export function sampleGrid(data, width, height, cols, rows) {
  const colors = [];
  for (let j = 0; j < rows; j++) {
    for (let i = 0; i < cols; i++) {
      const acc = [0, 0, 0];
      let count = 0;
      const x0 = Math.floor((i * width) / cols);
      const x1 = Math.floor(((i + 1) * width) / cols);
      const y0 = Math.floor((j * height) / rows);
      const y1 = Math.floor(((j + 1) * height) / rows);
      for (let y = y0; y < y1; y++) {
        for (let x = x0; x < x1; x++) {
          const k = (y * width + x) * 4;
          acc[0] += (data[k] / 255) ** 2;
          acc[1] += (data[k + 1] / 255) ** 2;
          acc[2] += (data[k + 2] / 255) ** 2;
          count++;
        }
      }
      colors.push(rgbToHex(acc.map((v) => Math.sqrt(v / Math.max(1, count)))));
    }
  }
  return { cols, rows, colors };
}

/** Grid size for sampling a design of this shape. */
export function gridFor(aspect) {
  return aspect >= 1
    ? { cols: Math.max(3, Math.min(9, Math.round(5 * aspect))), rows: 5 }
    : { cols: 5, rows: Math.max(3, Math.min(9, Math.round(5 / aspect))) };
}

// ------------------------------------------------------------------ CSS

const cssStops = (stops, scale = 1, unit = '%') => stops.map((q) => `${q.color} ${r2(q.pos * scale)}${unit}`).join(', ');

/** CSS background-image value(s). `vars` uses custom properties so the motion can animate them. */
function cssLayer(l, aspect) {
  const stops = l.stops.map((q) => `${hexA(q.color, q.a)} ${r2(q.pos * 100)}%`).join(', ');
  return `radial-gradient(${r2((l.r / aspect) * 100)}% ${r2(l.r * 100)}% at ${pct(l.x)} ${pct(l.y)}, ${stops})`;
}

function cssImage(m, vars = false) {
  const top = [...(m.patterns || []), ...(m.layers || []).map((l) => cssLayer(l, m.aspect))].map((x) => `${x},\n    `).join('');
  return top + cssBase(m, vars);
}

function cssBase(m, vars = false) {
  if (m.kind === 'linear') return `linear-gradient(${vars ? `calc(${m.angle}deg + var(--hl-angle, 0deg))` : `${m.angle}deg`}, ${cssStops(m.stops, 100)})`;
  if (m.kind === 'radial') {
    const size = `${r2((m.R / m.aspect) * 100)}% ${r2(m.R * 100)}%`;
    const at = vars ? `var(--hl-x, ${pct(m.cx)}) var(--hl-y, ${pct(m.cy)})` : `${pct(m.cx)} ${pct(m.cy)}`;
    return `radial-gradient(${size} at ${at}, ${cssStops(m.stops, 100)})`;
  }
  if (m.kind === 'conic') {
    return `conic-gradient(from ${vars ? `calc(${m.from}deg + var(--hl-angle, 0deg))` : `${m.from}deg`} at ${pct(m.cx)} ${pct(m.cy)}, ${cssStops(m.stops, 360, 'deg')})`;
  }
  return m.blobs.map((b) => `radial-gradient(${pct(b.sx)} ${pct(b.sy)} at ${pct(b.x)} ${pct(b.y)}, ${b.color} 0%, ${b.color}00 100%)`).join(',\n    ');
}

const GRAIN_SVG = "url(\"data:image/svg+xml;utf8,<svg xmlns='http://www.w3.org/2000/svg' width='220' height='220'><filter id='n'><feTurbulence type='fractalNoise' baseFrequency='0.85' numOctaves='2' stitchTiles='stitch'/></filter><rect width='100%' height='100%' filter='url(%23n)'/></svg>\")";

function cssMotion(m) {
  const d = r2(m.duration);
  if (m.kind === 'linear') {
    return {
      props: `  animation: hl-sway ${d}s ease-in-out infinite;\n`,
      extra: `@property --hl-angle { syntax: '<angle>'; inherits: false; initial-value: 0deg; }\n@keyframes hl-sway {\n  0%, 100% { --hl-angle: -10deg; }\n  50% { --hl-angle: 10deg; }\n}\n`,
    };
  }
  if (m.kind === 'conic') {
    return {
      props: `  animation: hl-turn ${d}s linear infinite;\n`,
      extra: `@property --hl-angle { syntax: '<angle>'; inherits: false; initial-value: 0deg; }\n@keyframes hl-turn { to { --hl-angle: 360deg; } }\n`,
    };
  }
  if (m.kind === 'radial') {
    const x = r2(m.cx * 100);
    const y = r2(m.cy * 100);
    return {
      props: `  animation: hl-drift ${d}s ease-in-out infinite;\n`,
      extra: `@property --hl-x { syntax: '<percentage>'; inherits: false; initial-value: ${x}%; }\n@property --hl-y { syntax: '<percentage>'; inherits: false; initial-value: ${y}%; }\n@keyframes hl-drift {\n  0%, 100% { --hl-x: ${x}%; --hl-y: ${y}%; }\n  25% { --hl-x: ${r2(x + 6)}%; --hl-y: ${r2(y - 4)}%; }\n  50% { --hl-x: ${x}%; --hl-y: ${r2(y + 5)}%; }\n  75% { --hl-x: ${r2(x - 6)}%; --hl-y: ${r2(y - 4)}%; }\n}\n`,
    };
  }
  return {
    props: `  background-size: 130% 130%;\n  animation: hl-drift ${d}s ease-in-out infinite;\n`,
    extra: `@keyframes hl-drift {\n  0%, 100% { background-position: 0% 0%; }\n  50% { background-position: 100% 100%; }\n}\n`,
  };
}

function header(m, lang = 'css', css = false) {
  const lines = [`Hueloop · “${m.name}” (${m.width}×${m.height}) · made with https://hueloop.app`];
  const notes = css ? m.cssNotes : m.notes;
  if (notes.length) lines.push(`Not included: ${notes.join(', ')}. For the exact look, export an image, video or live wallpaper.`);
  if (lang === 'css') return `/* ${lines.join('\n   ')} */\n`;
  if (lang === 'html') return `<!-- ${lines.join('\n     ')} -->\n`;
  return lines.map((l) => `// ${l}`).join('\n') + '\n';
}

export function toCSS(m, { animate = false, selector = '.hueloop-bg' } = {}) {
  const mo = animate && m.motion ? cssMotion(m) : null;
  const vars = !!mo && m.kind !== 'mesh';
  let out = header(m, 'css', true);
  out += `${selector} {\n  background-color: ${m.base};\n  background-image: ${cssImage(m, vars)};\n`;
  out += (m.kind === 'mesh' || m.layers.length || m.patterns.length) && !mo ? '  background-repeat: no-repeat;\n' : '';
  out += mo ? mo.props : '';
  if (m.grain) out += `  position: relative;\n  isolation: isolate;\n`;
  out += '}\n';
  if (m.grain) {
    out += `/* Film grain */\n${selector}::after {\n  content: "";\n  position: absolute;\n  inset: 0;\n  pointer-events: none;\n  opacity: ${r2(m.grain)};\n  mix-blend-mode: overlay;\n  background-image: ${GRAIN_SVG};\n}\n`;
  }
  if (mo) out += `${mo.extra}@media (prefers-reduced-motion: reduce) {\n  ${selector} { animation: none; }\n}\n`;
  return out;
}

// ------------------------------------------------------------------ Tailwind

export function toTailwind(m) {
  const img = cssImage(m).replace(/\n\s*/g, '').replace(/, /g, ',').replace(/ /g, '_');
  const cls = `min-h-screen bg-[${m.base}] bg-[${img}]${m.kind === 'mesh' || m.layers.length || m.patterns.length ? ' bg-no-repeat' : ''}`;
  const names = m.palette.map((c, i) => [`hueloop-${i + 1}`, c]);
  let out = header(m, 'html', true);
  out += `<div class="${cls}">\n  <!-- your content -->\n</div>\n\n`;
  out += `<!-- Your palette as theme colors (Tailwind v4, in your CSS) -->\n<style type="text/tailwindcss">\n@theme {\n${names.map(([k, v]) => `  --color-${k}: ${v};`).join('\n')}\n}\n</style>\n\n`;
  out += `<!-- Tailwind v3: tailwind.config.js → theme.extend.colors -->\n<!--\ncolors: {\n  hueloop: {\n${m.palette.map((c, i) => `    ${i + 1}: '${c}',`).join('\n')}\n  },\n},\n-->\n`;
  return out;
}

// ------------------------------------------------------------------ SVG

/** The SVG version of a design model: its <defs> entries and its drawing, as lines of markup. */
export function svgParts(m) {
  const W = m.width;
  const H = m.height;
  const stops = (list, scale = 1) => list.map((q) => `      <stop offset="${r3(clamp01(q.pos / scale))}" stop-color="${q.color}"/>`).join('\n');
  const oval = (id, b) => {
    const cx = b.x * W;
    const cy = b.y * H;
    const rx = b.sx * W;
    const ry = b.sy * H;
    return `    <radialGradient id="${id}" gradientUnits="userSpaceOnUse" cx="${r2(cx)}" cy="${r2(cy)}" r="${r2(ry)}" gradientTransform="translate(${r2(cx)} ${r2(cy)}) scale(${r3(rx / ry)} 1) translate(${r2(-cx)} ${r2(-cy)})">\n      <stop offset="0" stop-color="${b.color}"/>\n      <stop offset="1" stop-color="${b.color}" stop-opacity="0"/>\n    </radialGradient>`;
  };
  const defs = [];
  const body = [];
  if (m.kind === 'linear') {
    const th = (m.angle * Math.PI) / 180;
    const dx = Math.sin(th);
    const dy = -Math.cos(th);
    const L = Math.abs(W * dx) + Math.abs(H * dy);
    const x1 = W / 2 - (dx * L) / 2;
    const y1 = H / 2 - (dy * L) / 2;
    defs.push(`    <linearGradient id="hl" gradientUnits="userSpaceOnUse" x1="${r2(x1)}" y1="${r2(y1)}" x2="${r2(W - x1)}" y2="${r2(H - y1)}">\n${stops(m.stops)}\n    </linearGradient>`);
    body.push(`  <rect width="${W}" height="${H}" fill="url(#hl)"/>`);
  } else if (m.kind === 'radial') {
    const cx = m.cx * W;
    const cy = m.cy * H;
    defs.push(`    <radialGradient id="hl" gradientUnits="userSpaceOnUse" cx="${r2(cx)}" cy="${r2(cy)}" r="${r2(m.R * m.reach * H)}" fx="${r2(cx + m.fx * m.R * H)}" fy="${r2(cy + m.fy * m.R * H)}">\n${stops(m.stops, m.reach)}\n    </radialGradient>`);
    body.push(`  <rect width="${W}" height="${H}" fill="url(#hl)"/>`);
  } else {
    // SVG has no conic gradient: conic designs are drawn as soft color blobs around the center.
    const blobs = m.kind === 'mesh' ? m.blobs : m.stops.filter((_, i, a) => i % Math.max(1, Math.floor(a.length / 8)) === 0).map((q) => {
      const ang = ((m.from + q.pos * 360 - 90) * Math.PI) / 180;
      return { x: m.cx + (0.35 * Math.cos(ang)) / m.aspect, y: m.cy + 0.35 * Math.sin(ang), color: q.color, sx: 0.5 / m.aspect, sy: 0.5 };
    });
    body.push(`  <rect width="${W}" height="${H}" fill="${m.base}"/>`);
    blobs.forEach((b, i) => {
      defs.push(oval(`b${i}`, b));
      body.push(`  <rect width="${W}" height="${H}" fill="url(#b${i})"/>`);
    });
  }
  // Objects, drawn on top (the last layer of the CSS list is the bottom one, so go in reverse).
  (m.layers || []).slice().reverse().forEach((l, i) => {
    const st = l.stops.map((q) => `      <stop offset="${r3(q.pos)}" stop-color="${q.color}" stop-opacity="${r3(q.a)}"/>`).join('\n');
    defs.push(`    <radialGradient id="o${i}" gradientUnits="userSpaceOnUse" cx="${r2(l.x * W)}" cy="${r2(l.y * H)}" r="${r2(l.r * H)}">\n${st}\n    </radialGradient>`);
    body.push(`  <rect width="${W}" height="${H}" fill="url(#o${i})"/>`);
  });
  if (m.grain) {
    defs.push('    <filter id="grain"><feTurbulence type="fractalNoise" baseFrequency="0.85" numOctaves="2" stitchTiles="stitch"/><feColorMatrix type="saturate" values="0"/></filter>');
    body.push(`  <rect width="${W}" height="${H}" filter="url(#grain)" opacity="${r2(m.grain * 0.6)}" style="mix-blend-mode:overlay"/>`);
  }
  return { defs, body };
}

export function toSVG(m) {
  const W = m.width;
  const H = m.height;
  const { defs, body } = svgParts(m);
  return `${header(m, 'html')}<svg xmlns="http://www.w3.org/2000/svg" viewBox="0 0 ${W} ${H}" width="${W}" height="${H}" preserveAspectRatio="xMidYMid slice">\n  <defs>\n${defs.join('\n')}\n  </defs>\n${body.join('\n')}\n</svg>\n`;
}

// ------------------------------------------------------------------ React

export function toReact(m, { animate = false } = {}) {
  const mo = animate && m.motion ? cssMotion(m) : null;
  const img = cssImage(m, !!mo && m.kind !== 'mesh').replace(/\n\s*/g, ' ');
  let css = '';
  if (mo) css += `.hueloop-bg {\n${mo.props}}\n${mo.extra}@media (prefers-reduced-motion: reduce) { .hueloop-bg { animation: none; } }\n`;
  if (m.grain) css += `.hueloop-bg::after { content: ""; position: absolute; inset: 0; pointer-events: none; opacity: ${r2(m.grain)}; mix-blend-mode: overlay; background-image: ${GRAIN_SVG}; }\n`;
  let out = header(m, 'js', true);
  out += `// HueloopBackground.jsx: a full-screen background. Put your page inside it.\n`;
  out += css ? `const css = \`\n${css.replace(/`/g, '\\`')}\`;\n\n` : '';
  out += `export default function HueloopBackground({ children, style }) {\n  return (\n    <div\n      className="hueloop-bg"\n      style={{\n        position: 'relative',\n        isolation: 'isolate',\n        minHeight: '100vh',\n        backgroundColor: '${m.base}',\n        backgroundImage: \`${img}\`,\n${m.kind === 'mesh' || m.layers.length || m.patterns.length ? "        backgroundRepeat: 'no-repeat',\n" : ''}        ...style,\n      }}\n    >\n${css ? '      <style>{css}</style>\n' : ''}      {children}\n    </div>\n  );\n}\n`;
  return out;
}

// ------------------------------------------------------------------ SwiftUI

const swiftColor = (hex) => {
  const [r, g, b] = hexToRgb(hex);
  return `Color(red: ${r3(r)}, green: ${r3(g)}, blue: ${r3(b)})`;
};

export function toSwiftUI(m) {
  const stops = (list, scale = 1, ind = '              ') => list.map((q) => `${ind}.init(color: ${swiftColor(q.color)}, location: ${r3(clamp01(q.pos / scale))})`).join(',\n');
  let base;
  if (m.kind === 'linear') {
    const th = (m.angle * Math.PI) / 180;
    const dx = Math.sin(th);
    const dy = -Math.cos(th);
    const L = Math.abs(m.aspect * dx) + Math.abs(dy);
    const sx = 0.5 - (dx * L) / (2 * m.aspect);
    const sy = 0.5 - (dy * L) / 2;
    base = `            LinearGradient(\n              stops: [\n${stops(m.stops, 1, '                ')}\n              ],\n              startPoint: UnitPoint(x: ${r3(sx)}, y: ${r3(sy)}),\n              endPoint: UnitPoint(x: ${r3(1 - sx)}, y: ${r3(1 - sy)})\n            )`;
  } else if (m.kind === 'radial') {
    base = `            RadialGradient(\n              stops: [\n${stops(m.stops, m.reach, '                ')}\n              ],\n              center: UnitPoint(x: ${r3(m.cx)}, y: ${r3(m.cy)}),\n              startRadius: 0,\n              endRadius: geo.size.height * ${r3(m.R * m.reach)}\n            )`;
  } else if (m.kind === 'conic') {
    base = `            AngularGradient(\n              stops: [\n${stops(m.stops, 1, '                ')}\n              ],\n              center: UnitPoint(x: ${r3(m.cx)}, y: ${r3(m.cy)}),\n              angle: .degrees(${r2(m.from - 90)})\n            )`;
  } else {
    base = `            ${swiftColor(m.base)}\n` + m.blobs.map((b) => `            RadialGradient(colors: [${swiftColor(b.color)}, ${swiftColor(b.color)}.opacity(0)], center: UnitPoint(x: ${r3(b.x)}, y: ${r3(b.y)}), startRadius: 0, endRadius: max(geo.size.width * ${r3(b.sx)}, geo.size.height * ${r3(b.sy)}))`).join('\n');
  }
  const objects = (m.layers || []).slice().reverse().map((l) => `            RadialGradient(\n              stops: [\n${l.stops.map((q) => `                .init(color: ${swiftColor(q.color)}.opacity(${r3(q.a)}), location: ${r3(q.pos)})`).join(',\n')}\n              ],\n              center: UnitPoint(x: ${r3(l.x)}, y: ${r3(l.y)}),\n              startRadius: 0,\n              endRadius: geo.size.height * ${r3(l.r)}\n            )`).join('\n');
  return `${header(m, 'js')}import SwiftUI\n\nstruct HueloopBackground: View {\n    var body: some View {\n        GeometryReader { geo in\n          ZStack {\n${base}\n${objects ? `${objects}\n` : ''}          }\n        }\n        .ignoresSafeArea()\n    }\n}\n\n#Preview { HueloopBackground() }\n`;
}

// ------------------------------------------------------------------ Flutter

const dartColor = (hex) => `Color(0xFF${hex.replace('#', '').toUpperCase()})`;

export function toFlutter(m) {
  const colors = (list) => list.map((q) => dartColor(q.color)).join(', ');
  const stopsOf = (list, scale = 1) => list.map((q) => r3(clamp01(q.pos / scale))).join(', ');
  // Flutter measures a RadialGradient's radius against the shorter side of the box.
  const short = Math.min(1, m.aspect);
  let deco;
  if (m.kind === 'linear') {
    const th = (m.angle * Math.PI) / 180;
    const dx = Math.sin(th);
    const dy = -Math.cos(th);
    const L = Math.abs(m.aspect * dx) + Math.abs(dy);
    const sx = (0.5 - (dx * L) / (2 * m.aspect)) * 2 - 1;
    const sy = (0.5 - (dy * L) / 2) * 2 - 1;
    deco = `LinearGradient(\n              begin: Alignment(${r3(sx)}, ${r3(sy)}),\n              end: Alignment(${r3(-sx)}, ${r3(-sy)}),\n              colors: [${colors(m.stops)}],\n              stops: [${stopsOf(m.stops)}],\n            )`;
  } else if (m.kind === 'radial') {
    deco = `RadialGradient(\n              center: Alignment(${r3(m.cx * 2 - 1)}, ${r3(m.cy * 2 - 1)}),\n              radius: ${r3((m.R * m.reach) / short)},\n              focal: Alignment(${r3((m.cx + (m.fx * m.R) / m.aspect) * 2 - 1)}, ${r3((m.cy + m.fy * m.R) * 2 - 1)}),\n              colors: [${colors(m.stops)}],\n              stops: [${stopsOf(m.stops, m.reach)}],\n            )`;
  } else if (m.kind === 'conic') {
    deco = `SweepGradient(\n              center: Alignment(${r3(m.cx * 2 - 1)}, ${r3(m.cy * 2 - 1)}),\n              transform: const GradientRotation(${r3(((m.from - 90) * Math.PI) / 180)}),\n              colors: [${colors(m.stops)}],\n              stops: [${stopsOf(m.stops)}],\n            )`;
  }
  const layer = (g) => `        Positioned.fill(\n          child: DecoratedBox(\n            decoration: BoxDecoration(\n              gradient: ${g},\n            ),\n          ),\n        ),`;
  const children = [];
  if (deco) children.push(layer(deco));
  else {
    children.push(`        Positioned.fill(child: ColoredBox(color: ${dartColor(m.base)})),`);
    m.blobs.forEach((b) => children.push(`        Positioned.fill(child: DecoratedBox(decoration: BoxDecoration(gradient: RadialGradient(center: Alignment(${r3(b.x * 2 - 1)}, ${r3(b.y * 2 - 1)}), radius: ${r3(Math.max(b.sx * m.aspect, b.sy) / short)}, colors: [${dartColor(b.color)}, ${dartColor(b.color)}.withValues(alpha: 0)])))),`));
  }
  (m.layers || []).slice().reverse().forEach((l) => {
    children.push(layer(`RadialGradient(\n              center: Alignment(${r3(l.x * 2 - 1)}, ${r3(l.y * 2 - 1)}),\n              radius: ${r3(l.r / short)},\n              colors: [${l.stops.map((q) => `${dartColor(q.color)}.withValues(alpha: ${r3(q.a)})`).join(', ')}],\n              stops: [${l.stops.map((q) => r3(q.pos)).join(', ')}],\n            )`));
  });
  const body = `    return Stack(\n      children: [\n${children.join('\n')}\n        if (child != null) Positioned.fill(child: child!),\n      ],\n    );`;
  return `${header(m, 'js')}import 'package:flutter/material.dart';\n\nclass HueloopBackground extends StatelessWidget {\n  const HueloopBackground({super.key, this.child});\n  final Widget? child;\n\n  @override\n  Widget build(BuildContext context) {\n${body}\n  }\n}\n`;
}

// ------------------------------------------------------------------ design tokens

export function toTokens(m) {
  const color = {};
  m.palette.forEach((c, i) => { color[`hueloop-${i + 1}`] = { $type: 'color', $value: c }; });
  const tokens = {
    hueloop: {
      $description: `Colors of “${m.name}”, made with https://hueloop.app`,
      color: { ...color, background: { $type: 'color', $value: m.base } },
      ...(m.kind !== 'mesh' ? { gradient: { $type: 'gradient', $value: m.stops.filter((_, i, a) => a.length <= 12 || i % Math.ceil(a.length / 12) === 0 || i === a.length - 1).map((q) => ({ color: q.color, position: r3(clamp01(m.kind === 'radial' ? q.pos / m.reach : q.pos)) })) } } : {}),
    },
  };
  const vars = [...m.palette.map((c, i) => `  --hueloop-${i + 1}: ${c};`), `  --hueloop-background: ${m.base};`, `  --hueloop-gradient: ${cssImage(m).replace(/\n\s*/g, ' ')};`];
  return `/* Design tokens (W3C format), for Figma Tokens Studio, Style Dictionary and friends */\n${JSON.stringify(tokens, null, 2)}\n\n/* The same as CSS custom properties */\n:root {\n${vars.join('\n')}\n}\n`;
}

// ------------------------------------------------------------------ website embed

export function toEmbed(m, slugName) {
  const file = `${slugName || 'hueloop'}-live.html`;
  const fallback = cssImage(m).replace(/\n\s*/g, ' ');
  return `${header(m, 'html')}<!--
  Animated website background, two ways:
  1. Live wallpaper: Export → Live wallpaper → Download .html, and upload it next to your page as "${file}".
     It renders live on the GPU at any screen size (about 150 KB).
  2. Video: Export → Video → MP4, and upload it as "${slugName || 'hueloop'}.mp4".
  Both fall back to a CSS gradient of your design, and people who ask for less motion get the still gradient.
-->
<section class="hero">
  <iframe class="hero-bg" src="${file}" title="" aria-hidden="true" tabindex="-1" loading="lazy"></iframe>
  <!-- or: <video class="hero-bg" src="${slugName || 'hueloop'}.mp4" autoplay muted loop playsinline aria-hidden="true"></video> -->
  <div class="hero-content">
    <h1>Your headline</h1>
    <p>A short line about what you do.</p>
  </div>
</section>

<style>
  .hero {
    position: relative;
    min-height: 100vh;
    overflow: hidden;
    display: grid;
    place-items: center;
    background-color: ${m.base};
    background-image: ${fallback};
  }
  .hero-bg {
    position: absolute;
    inset: 0;
    width: 100%;
    height: 100%;
    border: 0;
    object-fit: cover;
    pointer-events: none;
  }
  .hero-content { position: relative; z-index: 1; text-align: center; color: #fff; }
  @media (prefers-reduced-motion: reduce) {
    .hero-bg { display: none; }
  }
</style>
`;
}

// ------------------------------------------------------------------ AI prompts

const NAMED = [
  ['black', '#000000'], ['jet black', '#0b0b0f'], ['charcoal', '#2a2b2e'], ['graphite', '#4a4d52'], ['slate gray', '#6b7280'], ['silver', '#c0c4cc'],
  ['pale gray', '#e5e7eb'], ['white', '#ffffff'], ['warm white', '#f6f1e9'], ['cream', '#f3e7cf'], ['beige', '#dccbb0'], ['sand', '#d8b98c'],
  ['taupe', '#8b7d6b'], ['mocha brown', '#6b4a3a'], ['chocolate', '#3d2419'], ['caramel', '#b8733a'], ['terracotta', '#c2603f'], ['rust', '#a3421f'],
  ['burnt orange', '#cc5500'], ['orange', '#ff7a1a'], ['amber', '#ffb020'], ['gold', '#d4a53a'], ['champagne', '#f1ddb0'], ['butter yellow', '#f8e58c'],
  ['lemon yellow', '#fff44f'], ['olive green', '#6b7a3a'], ['sage green', '#a3b18a'], ['moss green', '#4f6b36'], ['forest green', '#1f4d2b'], ['emerald', '#14a06a'],
  ['mint', '#9fe6c8'], ['lime', '#a3e635'], ['neon green', '#39ff14'], ['teal', '#127c7c'], ['aqua', '#3ad8e0'], ['turquoise', '#30c8b8'],
  ['sky blue', '#8ecbf0'], ['baby blue', '#bfe0f8'], ['azure', '#2f8ce0'], ['cobalt blue', '#1f4fd0'], ['electric blue', '#2a6aff'], ['royal blue', '#2a3fb0'],
  ['navy', '#0f1d4a'], ['midnight blue', '#0a1230'], ['indigo', '#3b2a8a'], ['periwinkle', '#9aa4f0'], ['lavender', '#c6b8ff'], ['lilac', '#c8a2e0'],
  ['violet', '#7a3cf0'], ['purple', '#6a1fa0'], ['plum', '#5a2350'], ['deep purple', '#2a0f4a'], ['magenta', '#e0249a'], ['hot pink', '#ff3d9a'],
  ['pink', '#ff9ec4'], ['blush pink', '#f4c6cf'], ['peach', '#ffc2a0'], ['coral', '#ff6f61'], ['salmon', '#f08c76'], ['red', '#e0142a'],
  ['crimson', '#b0102a'], ['deep red', '#7a0a14'], ['burgundy', '#5a0f24'], ['maroon', '#3f0d12'], ['rose gold', '#d8a08a'], ['bronze', '#8c5e2a'],
  ['copper', '#b8683a'], ['ivory', '#fbf7ec'], ['icy blue', '#dcebf5'], ['steel blue', '#4a6a8a'], ['denim blue', '#3a5a8c'], ['cyan', '#18d0ff'],
];
const NAMED_LAB = NAMED.map(([n, h]) => [n, linearToOklab(hexToRgb(h).map((c) => (c <= 0.04045 ? c / 12.92 : ((c + 0.055) / 1.055) ** 2.4)))]);

function labOf(hex) {
  return linearToOklab(hexToRgb(hex).map((c) => (c <= 0.04045 ? c / 12.92 : ((c + 0.055) / 1.055) ** 2.4)));
}

/** A plain-English name for a color ("electric blue", "warm white"...). */
export function colorName(hex) {
  const [L, a, b] = labOf(hex);
  let best = NAMED_LAB[0];
  let bd = Infinity;
  for (const e of NAMED_LAB) {
    const [L2, a2, b2] = e[1];
    const dist = (L - L2) ** 2 * 0.8 + (a - a2) ** 2 + (b - b2) ** 2;
    if (dist < bd) { bd = dist; best = e; }
  }
  return best[0];
}

function ratio(w, h) {
  const g = (a, b) => (b ? g(b, a % b) : a);
  const k = g(w, h);
  if (w / k <= 32 && h / k <= 32) return `${w / k}:${h / k}`;
  const common = [[16, 9], [9, 16], [4, 3], [3, 4], [1, 1], [3, 2], [2, 3], [4, 5], [5, 4], [21, 9], [9, 21], [2, 1], [1, 2], [9, 19], [19, 9], [4, 1], [3, 1]];
  const r = w / h;
  const best = common.reduce((p, c) => (Math.abs(Math.log(c[0] / c[1] / r)) < Math.abs(Math.log(p[0] / p[1] / r)) ? c : p));
  return `${best[0]}:${best[1]}`;
}

function where(x, y) {
  const v = y < 0.35 ? 'top' : y > 0.65 ? 'bottom' : '';
  const hz = x < 0.35 ? 'left' : x > 0.65 ? 'right' : '';
  return v || hz ? `at the ${[v, hz].filter(Boolean).join('-')}` : 'in the center';
}

const PATTERN_WORDS = {
  grid: 'a thin grid', perspective: 'a glowing perspective grid floor', lines: 'fine parallel lines', crosshatch: 'crosshatched lines', waves: 'wavy lines',
  zigzag: 'zigzag lines', dots: 'a dot pattern', halftone: 'a halftone dot texture', checker: 'a checkerboard', diamonds: 'a diamond pattern',
  hex: 'a hexagon grid', triangles: 'a triangle grid', cross: 'small plus signs', marks: 'small marks where the lines of a grid cross', scanlines: 'CRT scanlines', rings: 'glowing concentric arcs', contours: 'topographic contour lines',
};
const GLASS_WORDS = {
  ribs: 'seen through vertical fluted (reeded) glass', reeded: 'seen through tall reeded glass slats that stretch the light into stepped, curving bands', waves: 'seen through wavy glass', rings: 'seen through concentric ring glass', tiles: 'seen through glass tiles',
  hex: 'seen through hexagonal glass cells', diamonds: 'seen through prismatic faceted glass', bubbles: 'seen through bubbled glass', shards: 'seen through shattered glass shards',
  frosted: 'behind frosted glass', clear: 'behind a clear glass pane', orb: 'with a glass lens sphere',
};

const SHAPE_WORDS = {
  line: 'lines', arrow: 'arrows', rect: 'rectangles', circle: 'circles', corners: 'corner brackets', cross: 'small crosses',
  polygon: 'polygons', star: 'stars', squiggle: 'squiggles', arc: 'arcs',
};

/** names: the main color(s) in words, when several objects of a kind are described together. */
function objectWords(el, names) {
  switch (el.type) {
    case 'sun': {
      const base = el.style === 'eclipse' ? 'a solar eclipse with a thin bright rim' : el.style === 'ring' ? 'a glowing ring of light'
        : el.style === 'window' ? `a round window onto the gradient, ringed by a soft ${colorName(el.glowColor)} halo in a dark sky` : `a glowing ${colorName(el.color)} sun`;
      return base + (el.flare > 0.2 ? ' and a diamond-ring flare' : '') + (el.streak > 0.2 ? ', with an anamorphic lens-flare streak' : '');
    }
    case 'orb': return el.edge > 0.4 ? 'a clear crystal ball that curls the horizon light around its rim' : 'a clear glass lens sphere refracting the background';
    case 'blackhole': return 'a black hole with a glowing, lensed accretion disk';
    case 'bubble': return el.style === 'soap' ? 'iridescent soap bubbles' : el.style === 'bowl' ? 'a glossy Apple-style glass bowl' : 'a glossy glass sphere';
    case 'line':
      if (el.fill > 0.5) return `${names ? 'glowing curved edges' : 'a glowing curved edge'} of ${names || colorName(el.color)} light, like the lit rim of a planet, dividing the colors`;
      return el.rainbow > 0.2 ? 'a curving streak of prismatic rainbow light' : `a thin curving line of ${colorName(el.color)} light with a soft glow`;
    case 'halo': return 'a thin elliptical ring of light fading into a smoky trail';
    case 'particles': return el.layout === 'globe' && el.wave > 0.2 ? `a sphere of tiny ${colorName(el.color)} dots rippling like cloth, its folds glowing ${colorName(el.accent)}` : el.layout === 'slab' ? 'a glowing 3D block made of columns of tiny particles, with dust streaming off it' : el.layout === 'globe' ? 'a 3D globe made of tiny white dots' : el.layout === 'sphere' ? 'a sphere made of tiny glowing particles' : el.layout === 'spiral' ? 'a spiral galaxy of glowing particles' : el.layout === 'rays' ? 'bursts of glowing particles' : el.layout === 'disc' ? 'a disc of glowing particles' : 'a ring of glowing particles';
    case 'beams': return el.soften > 0.5 && el.spread < 20 ? `a narrow ${colorName(el.color)} spotlight shining down from a small bright source` : `soft ${colorName(el.color)} light rays shining through haze`;
    case 'blob': return 'a liquid chrome blob with mirror reflections';
    case 'planet': {
      if (el.style === 'voice') return `a dark glass orb with ribbons of ${colorName(el.color)} and ${colorName(el.shadowColor)} light flowing through its middle, like a voice assistant`;
      const surf = el.style === 'dots' ? 'a surface of tiny dots' : el.style === 'chrome' ? 'a mirror-chrome surface' : el.style === 'plain' ? 'a smooth matte surface' : el.style === 'prism' ? 'wedges of light fanning out like a crystal ball splitting light' : 'swirling marbled bands';
      return `a 3D sphere with ${surf}${el.lightSide > 1 ? ', lit from behind as a thin crescent' : ''}${el.gap > 0 ? ', sliced by a thin gap' : ''}`;
    }
    case 'streaks': {
      const a = ((el.angle % 180) + 180) % 180;
      const dir = a < 20 || a > 160 ? 'horizontal' : a > 82 && a < 98 ? 'vertical' : a > 60 && a < 120 ? 'steep diagonal' : 'diagonal';
      return `${el.fan > 12 ? 'a fan of ' : ''}${el.count > 30 ? 'many fine' : 'sharp'} ${dir} streaks of ${names || colorName(el.glowColor)} light with ${colorName(el.color)} cores${el.dispersion > 0.3 ? ` and ${colorName(el.accent)} prism edges` : ''}`;
    }
    case 'sparks': return `${el.feather > 0.6 ? 'soft, out-of-focus' : 'tiny glowing'} ${colorName(el.color)} sparks rising from the bottom${el.flare > 0.3 ? ', glinting like little stars' : ''}${el.haze > 0.3 ? ` above a warm ${colorName(el.glowColor)} glow` : ''}`;
    case 'shape3d': {
      const solid = { sphere: 'sphere', torus: 'torus (donut)', cube: 'rounded cube', pill: 'capsule', cylinder: 'cylinder', gem: 'faceted gem', cone: 'cone', blob: 'organic blob', plus: 'plus sign', asterisk: 'asterisk', hash: 'hash sign (#)', star: 'five-pointed star' }[el.shape] || 'shape';
      const mat = { glass: 'clear glass 3D', chrome: 'mirror-chrome 3D', clay: `matte ${colorName(el.color)} clay 3D`, iridescent: 'iridescent pearly 3D' }[el.material] || '3D';
      return `a floating ${mat} ${solid}${el.material === 'glass' ? ' refracting the background' : ''}${el.shadow > 0.2 ? ' with a soft contact shadow' : ''}`;
    }
    case 'rings': return el.count > 1
      ? `${el.count} nested ${el.arc < 1 || el.nest > 0.5 ? 'arches' : 'rings'} of thin ${colorName(el.color)} light, each glowing ${colorName(el.glowColor)} toward the middle`
      : `a large circle with a thin ${colorName(el.color)} rim of light glowing ${colorName(el.glowColor)} inward`;
    case 'ribbon':
      if (el.mode !== 'ring' && el.head > 0.5) return `comet-like light trails: bright ${colorName(el.color)} heads trailing fine strands of ${names || colorName(el.glowColor)} light that fade and spread out behind them`;
      return `${el.mode === 'ring' ? (names ? 'rings' : 'a ring') : names ? 'flowing waves' : 'a flowing wave'} of fine ${names || colorName(el.glowColor)} strands of light twisting around one another, brightening to ${colorName(el.color)} where they cross${el.dots > 0.3 ? ', drawn as fine particles' : ''}${el.haze > 0.2 ? ` in a soft ${colorName(el.accent)} haze` : ''}`;
    case 'pills': return `a stack of ${el.count} glossy glass pills seen from slightly above, lit from one side in ${colorName(el.color)} fading into ${colorName(el.accent)} and black, with bright thin rims${el.glow > 0.2 ? ` and a ${colorName(el.glowColor)} glow` : ''}`;
    default: return '';
  }
}

const andList = (xs) => (xs.length > 1 ? `${xs.slice(0, -1).join(', ')} and ${xs[xs.length - 1]}` : xs[0] || '');

const RELIEF_WORDS = {
  channels: 'glowing outlines of winding channels cut into a smooth surface, with light pooled inside them',
  arcs: 'nested arcs raised from a smooth surface, each edge catching a thin line of light',
  ribbons: 'smooth raised ribbons on a matte surface, their edges catching thin lines of light',
  liquid: 'liquid metal with thin neon reflections running along its ripples',
  wells: 'round wells sunk into a smooth surface, each rimmed with a thin line of light',
  slabs: 'interlocking slabs separated by hairline seams of light',
  crest: 'the crest of a smooth wave, a thin line of light along its edge',
};
const SHADOW_WORDS = {
  palm: 'palm leaves', branch: 'leafy branches', monstera: 'monstera leaves', window: 'a sunlit window frame', blinds: 'window blinds',
  shape: 'simple geometric shapes', arch: 'an arched window', lattice: 'a lattice screen', picture: 'a cut-out silhouette',
};

/** How the motion blur moves the picture, or '' when there is (almost) none. */
function motionWords(d) {
  if (!(d.motionBlur > 0.25)) return '';
  if (d.motionMode === 'zoom') return `zoom-burst blur: everything streaks outward from a point ${where(d.motionX ?? 0.5, d.motionY ?? 0.5)}, as if the lens zoomed during a long exposure`;
  if (d.motionMode === 'spin') return `spin blur: everything swirls around a point ${where(d.motionX ?? 0.5, d.motionY ?? 0.5)}, as if the camera turned during a long exposure`;
  const a = (((d.motionAngle ?? 30) % 180) + 180) % 180;
  const dir = a < 20 || a > 160 ? 'horizontal' : a > 82 && a < 98 ? 'vertical' : a > 60 && a < 120 ? 'steep diagonal' : 'diagonal';
  return `smeared into long ${dir} streaks by camera motion blur, like an intentional-camera-movement long-exposure photo`;
}

/**
 * A prompt that describes the design for AI image or video models.
 * target: 'midjourney' | 'image' | 'video'
 */
export function aiPrompt(state, m, target = 'image') {
  const s = state.shape;
  const d = state.distort;
  const e = state.effects;
  const stops = state.gradient.stops.slice().sort((a, b) => a.pos - b.pos);
  // The colors the design uses most (blacks counted as one), in the order they first appear.
  const tally = new Map();
  stops.forEach((q) => { const n = colorName(q.color).replace(/^jet black$/, 'black'); tally.set(n, (tally.get(n) || 0) + 1); });
  const top = [...tally.entries()].map(([n, c], i) => [n, c, i]).sort((x, y) => y[1] - x[1] || x[2] - y[2]).slice(0, 5).sort((x, y) => x[2] - y[2]).map((e) => e[0]);
  const colors = andList(top);
  const labs = stops.map((q) => labOf(q.color));
  const L = labs.reduce((acc, l) => acc + l[0], 0) / labs.length;
  // Vivid patterns and objects count toward how colorful the design feels.
  const accents = [...(state.patterns || []).filter((l) => l.on).map((l) => l.color), ...(state.elements || []).filter((el) => el.on !== false).map((el) => el.glowColor || el.color).filter(Boolean)];
  const chroma = [...labs, ...accents.map(labOf)].map((l) => Math.hypot(l[1], l[2]));
  const C = Math.max(labs.reduce((acc, l) => acc + Math.hypot(l[1], l[2]), 0) / labs.length, accents.length ? Math.max(...chroma) * 0.7 : 0);
  const mood = [L < 0.35 ? 'dark and moody' : L > 0.78 ? 'bright and airy' : '', C > 0.13 ? 'vibrant' : C < 0.04 ? 'muted, almost monochrome' : 'soft'].filter(Boolean).join(', ');

  const WC_WORDS = {
    wash: 'loose watercolor washes on textured paper, with soft bleeding edges, darker dried edges and pigment granulation',
    flower: 'loose watercolor flowers with soft translucent petals and darker hearts, on textured paper',
    sprig: 'delicate watercolor flowers on thin stems with buds, like pressed flowers, on textured paper',
    leaf: 'soft watercolor leaves with darker veins, on textured paper',
    garden: 'loose watercolor flowers among leaves, on textured paper',
    foliage: 'watercolor foliage dabbed with a sponge in small overlapping marks, on textured paper',
    pond: 'translucent watercolor lily pads with fine veins and little pressed flowers on stems, on textured paper',
  };
  const shapeWords = {
    linear: `a smooth ${Math.abs(Math.sin((s.angle * Math.PI) / 180)) > 0.85 ? 'vertical' : Math.abs(Math.cos((s.angle * Math.PI) / 180)) > 0.85 ? 'horizontal' : 'diagonal'} gradient`,
    radial: `a soft radial glow ${where(s.cx, s.cy)}`,
    conic: `a conic color sweep ${where(s.cx, s.cy)}`,
    diamond: 'a diamond-shaped glow',
    spiral: 'a swirling spiral of color',
    curves: 'sweeping curved bands of light',
    mesh: 'a soft mesh gradient of blurred color blobs',
    noise: 'flowing, organic shapes',
    sky: 'a bright sky with soft, fluffy clouds drifting across it, lighter toward the horizon',
    aurora: 'northern lights: curtains of glowing light rising from a folding band over a dark, starry night sky',
    flow: 'a soft, flowing fluid blend of colors, like silk in water',
    retro: (d.blur || 0) > 0.5 || (d.motionBlur || 0) > 0.8 ? 'soft spots of color melted into a deep, hazy blur' : 'big soft retro color blobs on a plain ground, 1970s poster style',
    pools: 'soft pools of glowing color merging into one another, like blurred eclipses',
    mist: 'layered mountain ranges one behind another, fading into soft mist and haze toward a glowing sky with a low sun',
    watercolor: WC_WORDS[state.style?.watercolor?.form] || WC_WORDS.wash,
    silk: 'draped silk fabric in soft flowing folds, with a glossy sheen and bright highlights along the folds',
    folds: 'smooth abstract sheets curving over one another like soft fabric, with crisp edges catching the light, deep soft shadows and a thin bright filament, an elegant minimal wallpaper',
    paper: `layered cut-paper art: ${{ waves: 'sheets of paper cut into rolling hills, stacked one in front of another', rings: 'a tunnel of cut-paper frames around a deep center, each hole a little smaller than the one in front', arches: 'nested cut-paper arches rising from the bottom' }[state.style?.paper?.layout] || 'stacked sheets of cut paper'}, each sheet casting a soft shadow on the ones behind it, with crisp cut edges and fine paper fibres`,
    sheet: (() => {
      const k = state.style?.sheet || {};
      const paper = { smooth: 'smooth paper', watercolor: 'cold-pressed watercolor paper with a soft bumpy tooth', kraft: 'brown kraft paper with fine fibres and specks', handmade: 'handmade paper with long fibres and pressed bits of petals and threads', laid: 'laid paper with fine laid lines' }[k.paper] || 'paper';
      const form = { flat: `a flat sheet of ${paper}, lit from the side`, crumpled: `a sheet of ${paper}, crumpled and smoothed out again, with sharp creases and flat facets catching the light`, folded: `a sheet of ${paper}, ${(k.folds ?? 3) <= 2 ? 'folded in thirds like a letter' : 'folded into panels like a map'}, with soft ridges and valleys${(k.edges ?? 0) > 0.2 ? ' worn pale along the folds' : ''}`, torn: `strips of ${paper} torn across and layered like a collage, with rough torn edges showing the white paper core and a fringe of fibres, each strip casting a soft shadow` }[k.form] || `a sheet of ${paper}`;
      return `a paper texture, a close-up of ${form}${(k.age ?? 0) > 0.3 ? ', aged and yellowed toward the edges, with faint stains and foxing' : ''}, a flat lay photograph`;
    })(),
    relief: `a premium minimal wallpaper: ${RELIEF_WORDS[state.style?.relief?.layout] || RELIEF_WORDS.wells}`,
    seascape: 'a misty sea painted in soft watercolor, a hazy horizon and thin broken lines of white foam and glints on the waves, on textured paper with fine grain',
    ocean: 'an aerial satellite view of the ocean from high above, with a coastline, turquoise shallows over sand, white surf breaking on the shore, lines of waves rolling in and wisps of cloud',
    skyline: 'a city skyline silhouette against the sky, with rows of buildings fading into haze, lit windows and a reflection in the water',
  };
  const parts = [`${shapeWords[s.mode] || 'an abstract gradient'} in ${colors}`];
  if (s.bands >= 2) parts.push(`posterized into ${Math.round(s.bands)} soft layered bands`);
  const blurMove = motionWords(d);
  if ((d.warp || 0) + (d.liquid || 0) > 0.35 && !(blurMove && d.warpStretch > 0.3)) parts.push(d.warpStretch > 0.3 ? 'stretched into long silky strands' : 'with liquid, marbled flow');
  if (blurMove) parts.push(blurMove);
  if (d.waves > 0.2) parts.push('rippling in gentle waves');
  if (d.ripple > 0.2) parts.push('with concentric ripples');
  if (d.swirl) parts.push('twisted into a swirl');
  if (d.kaleido >= 2) parts.push(`in ${Math.round(d.kaleido)}-fold kaleidoscopic symmetry`);
  if (d.burst > 0.2) parts.push('splashed outward like an ink burst');
  if (d.mirror !== 'off') parts.push('mirrored symmetrically');
  const live = (state.elements || []).filter((el) => el.on !== false);
  const plainLines = live.filter((el) => el.type === 'line' && !(el.fill > 0.5) && !(el.rainbow > 0.2));
  // Objects of the same kind are described once, with all their colors.
  const byKind = new Map();
  live.filter((el) => !plainLines.includes(el)).forEach((el) => {
    const k = `${el.type}:${el.mode || el.style || el.layout || ''}:${el.head > 0.5}:${el.fill > 0.5}`;
    if (!byKind.has(k)) byKind.set(k, []);
    byKind.get(k).push(el);
  });
  const mainColor = (el) => colorName(el.type === 'line' ? el.color : el.glowColor || el.color);
  const objs = [...byKind.values()].map((g) => {
    const cs = [...new Set(g.map(mainColor))];
    return g.length > 1 && ['streaks', 'ribbon', 'line'].includes(g[0].type) ? objectWords(g[0], andList(cs)) : objectWords(g[0]);
  }).filter(Boolean);
  if (plainLines.length === 1) objs.push(objectWords(plainLines[0]));
  else if (plainLines.length) objs.push(`thin curving lines of ${andList([...new Set(plainLines.map((el) => colorName(el.color)))])} light with a soft glow`);
  if (objs.length) parts.push(`featuring ${andList([...new Set(objs)])}`);
  const drawn = (state.shapes || []).filter((sh) => sh.on !== false);
  if (drawn.length) {
    const kinds = [...new Set(drawn.map((sh) => SHAPE_WORDS[sh.kind]).filter(Boolean))].slice(0, 4);
    const hand = drawn.some((sh) => sh.sketch > 0.3);
    const glow = drawn.some((sh) => sh.glow > 0.6);
    parts.push(`with ${hand ? 'hand-drawn' : glow ? 'glowing neon' : 'thin minimal'} ${andList(kinds)} drawn in ${andList([...new Set(drawn.map((sh) => colorName(sh.color)))].slice(0, 2))}`);
  }
  const sh = state.shadows?.on ? (state.shadows.items || []).filter((it) => it.opacity !== 0) : [];
  if (sh.length) {
    const what = [...new Set(sh.map((it) => (it.type === 'stamp' ? `${it.stamp || 'plant'} silhouettes` : SHADOW_WORDS[it.type])).filter(Boolean))].slice(0, 3);
    parts.push(`with soft natural shadows of ${andList(what)} falling across it, as if lit by sunlight`);
  }
  if (state.glass.style !== 'none') parts.push(state.glass.maskShape === 'card' ? 'with a frosted glass card in the middle' : GLASS_WORDS[state.glass.style] || 'behind glass');
  const pats = (state.patterns || []).filter((l) => l.on && PATTERN_WORDS[l.type]).map((l) => `${PATTERN_WORDS[l.type]} in ${colorName(l.color)}`);
  if (pats.length) parts.push(`overlaid with ${[...new Set(pats)].join(' and ')}${(state.patterns || []).some((l) => l.on && l.warp > 0.2) ? ' that bend and flow' : ''}`);
  if (state.dots.on) parts.push(state.dots.layout === 'scatter' && state.dots.softness > 0.4 ? 'with soft round bokeh lights' : state.dots.colorMode === 'image' ? 'as an LED dot-matrix screen' : 'with a fine dot pattern');
  if (state.glitter.amount > 0) parts.push('sprinkled with tiny sparkling stars');
  const fx = [];
  const tex = state.texture?.type !== 'none' && state.texture?.amount > 0.15 ? {
    paper: 'printed on fine textured paper', crumpled: 'printed on crumpled, creased paper', scratched: 'a scratched, worn surface texture',
    dusty: 'dust specks and hairs like an old scan', film: 'old film scratches, dust and flicker', canvas: 'woven canvas texture', plaster: 'rough plaster wall texture',
    folded: 'printed on pebbled paper folded into soft creases', frost: 'frost creeping in from the edges, with ice crystals and glints',
  }[state.texture.type] : '';
  if (tex) fx.push(tex);
  if (e.stipple > 0.3) fx.push('stippled, grainy speck texture');
  else if (e.grain > 0.05) fx.push('fine film grain');
  if (e.glow > 0.3) fx.push('soft bloom');
  if (e.chroma > 0.2) fx.push('chromatic aberration with prismatic rainbow edges');
  if (e.soft > 0.3 || d.blur > 0.1) fx.push('dreamy soft focus');
  if (e.vignette > 0.3) fx.push('subtle vignette');
  if (e.dither >= 2) fx.push('retro dithering');
  if (e.crt > 0.15) fx.push('shown on an old CRT screen, with a visible phosphor mask and scanlines');
  const text = state.text?.on && state.text.content
    ? (state.text.content.includes('{time}') ? 'a large, minimal clock showing the time' : `the text "${state.text.content.replace(/\n/g, ' ')}" in ${['serif', 'playfair', 'instrument'].includes(state.text.font) ? 'elegant serif' : 'clean sans-serif'} lettering`)
    : '';
  const size = `${m.width}×${m.height}`;
  const ar = ratio(m.width, m.height);

  let prompt = `Abstract background: ${parts.join(', ')}.${fx.length ? ` ${fx[0][0].toUpperCase()}${fx.join(', ').slice(1)}.` : ''} ${mood[0].toUpperCase()}${mood.slice(1)}; minimal, premium look.${text ? ` With ${text}.` : ''}`;
  if (target === 'midjourney') {
    return `${prompt} --ar ${ar} --style raw${text ? '' : ' --no text, watermark, logo'}\n`;
  }
  if (target === 'video') {
    const a = state.anim;
    const mv = [];
    if (a.evolve > 0 || a.drift > 0) mv.push('the colors slowly flow and morph');
    if (s.mode === 'mesh' && a.meshMotion > 0) mv.push('the color blobs drift and orbit');
    if (s.mode === 'pools' && a.meshMotion > 0) mv.push('the pools of color wander and breathe');
    if (a.cycle) mv.push('colors travel through the gradient');
    if (a.rotate) mv.push('the whole gradient slowly rotates');
    if (a.sway) mv.push('the light sways gently');
    (state.elements || []).filter((el) => el.on !== false).forEach((el) => {
      if (el.spin) mv.push(`the ${el.type === 'planet' ? 'sphere' : el.type === 'particles' ? 'particles' : 'object'} slowly spins`);
      if (el.floatX || el.floatY) mv.push('objects float slowly');
      if (el.pulse) mv.push('the light breathes softly');
      if (el.type === 'streaks' && el.speed > 0) mv.push('streaks of light slide outward and fade in and out');
      if (el.type === 'sparks') mv.push(`sparks drift upward${el.sway > 0.01 ? ', swaying gently' : ''} and fade out as they rise`);
      if (el.type === 'ribbon') mv.push(el.head > 0.5 ? 'the light trails drift and flicker slowly' : 'the strands of light flow slowly');
    });
    if (state.tracks?.some((tr) => tr.on !== false)) mv.push('the scene gradually changes over the loop');
    if (state.glitter.amount > 0) mv.push('stars twinkle');
    if ((e.grain > 0.05 || e.stipple > 0.3) && e.grainAnimated) mv.push('film grain flickers');
    const motion = mv.length ? [...new Set(mv)].join(', ') : 'very slow, subtle movement';
    prompt += ` Motion: ${motion}. A seamless ${r2(a.duration)}-second loop that ends exactly where it starts; static camera, no cuts, no people${text ? '' : ', no text'}. Aspect ratio ${ar}, ${size}.`;
    return `${prompt}\n`;
  }
  return `${prompt} High resolution ${size} (${ar}), clean, no people${text ? '' : ', no text, no watermark'}.\n\nNegative prompt (for Stable Diffusion, Flux and similar): text, watermark, logo, signature, people, frame, border, jpeg artifacts, low resolution\n`;
}

export const CODE_FORMATS = [
  { value: 'css', label: 'CSS', ext: 'css', mime: 'text/css' },
  { value: 'tailwind', label: 'Tailwind', ext: 'html', mime: 'text/html' },
  { value: 'svg', label: 'SVG', ext: 'svg', mime: 'image/svg+xml' },
  { value: 'react', label: 'React', ext: 'jsx', mime: 'text/javascript' },
  { value: 'swiftui', label: 'SwiftUI', ext: 'swift', mime: 'text/plain' },
  { value: 'flutter', label: 'Flutter', ext: 'dart', mime: 'text/plain' },
  { value: 'tokens', label: 'Tokens', ext: 'json.txt', mime: 'text/plain' },
  { value: 'embed', label: 'Website embed', ext: 'html', mime: 'text/html' },
  { value: 'ai', label: 'AI prompt', ext: 'txt', mime: 'text/plain' },
];

/** The code for one format. */
export function generate(format, state, m, { animate = true, aiTarget = 'image', slugName = 'hueloop' } = {}) {
  switch (format) {
    case 'tailwind': return toTailwind(m);
    case 'svg': return toSVG(m);
    case 'react': return toReact(m, { animate });
    case 'swiftui': return toSwiftUI(m);
    case 'flutter': return toFlutter(m);
    case 'tokens': return toTokens(m);
    case 'embed': return toEmbed(m, slugName);
    case 'ai': return aiPrompt(state, m, aiTarget);
    default: return toCSS(m, { animate });
  }
}
