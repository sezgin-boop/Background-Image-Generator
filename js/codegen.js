// Code export: turns a design into code (CSS, Tailwind, SVG, React, SwiftUI, Flutter, design tokens,
// a website embed) and into prompts for AI image and video models.
//
// Linear, radial and conic designs become real gradients whose colors are sampled from the design's
// own color mapping (blend space, tone curve, repeats and bands included), so they match the preview.
// Everything else (mesh, curves, noise, objects, glass...) becomes a "mesh" of soft color blobs: the
// design's own mesh points, or colors sampled from a small render of the design.

import { hexToRgb, rgbToHex, linearToOklab, toSrgb, toLinear, LUT_SIZE } from './color.js';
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

const smoothstep = (a, b, x) => { const t = clamp01((x - a) / (b - a)); return t * t * (3 - 2 * t); };

/**
 * A round, soft layer from a light profile: `at(r)` gives [r, g, b, alpha] (premultiplied, sRGB) at
 * distance r from the center (in the object's own radius), out to `outer` where it has faded out.
 * The profile is sampled finely (more finely at the radii in `marks`, where it changes fast), then
 * only the stops a browser needs to draw it within about 1/255 are kept. Returns { x, y, r (outer
 * radius, a fraction of the height), stops }.
 */
function profileLayer(x, y, R, outer, at, marks = []) {
  const rs = new Set();
  for (let k = 0; k <= 400; k++) rs.add((outer * k) / 400);
  for (const m of marks) if (m >= 0 && m <= outer) rs.add(m);
  const pts = [...rs].sort((a, b) => a - b).map((r) => ({ r, v: at(r) }));
  // Douglas–Peucker: keep a point only where straight-line interpolation would miss it.
  const keep = new Set([0, pts.length - 1]);
  const split = (i, j) => {
    let worst = -1;
    let at0 = 0;
    for (let k = i + 1; k < j; k++) {
      const f = (pts[k].r - pts[i].r) / (pts[j].r - pts[i].r || 1);
      const d = Math.max(...pts[k].v.map((v, c) => Math.abs(v - (pts[i].v[c] + (pts[j].v[c] - pts[i].v[c]) * f))));
      if (d > worst) { worst = d; at0 = k; }
    }
    if (worst > 0.004) { keep.add(at0); split(i, at0); split(at0, j); }
  };
  split(0, pts.length - 1);
  const stops = [...keep].sort((a, b) => a - b).map((k) => {
    const [pr, pg, pb, a] = pts[k].v;
    const inv = a > 1e-4 ? 1 / a : 0;
    return { color: rgbToHex([pr * inv, pg * inv, pb * inv]), a: clamp01(a), pos: pts[k].r / outer };
  });
  return { x, y, r: R * outer, stops };
}

/**
 * A sun, eclipse or ring of light, as the renderer draws it: the disc, its soft edge, its glow and
 * the bright rim. A partly lit rim (an arc) can't be drawn round, so it is drawn as bright as the
 * part of the ring that is in the picture is lit on average.
 */
function sunLayer(el, blur, aspect) {
  const R = Math.max(0.002, el.size);
  // The design's blur softens the edge as well.
  const soft = Math.min(0.9, Math.hypot(Math.max(0.002, el.softness ?? 0.02), blur / R));
  const gs = Math.max(0.01, el.glowSize ?? 0.3);
  const glow = Math.max(0, el.glow ?? 0);
  const rim = Math.max(0, el.rim ?? 0);
  const rw = Math.max(el.rimWidth ?? 0.01, 0.002) + soft * 0.5;
  const ring = el.style === 'ring';
  const eclipse = el.style === 'eclipse';
  const arc = el.arc ?? 1;
  const focus = el.focus ?? 0;
  // How lit the ring is (rim and glow), on average over the part of it inside the picture.
  let kM = 1;
  let kW = 1;
  if (arc < 0.999) {
    const a0 = ((el.rimAngle ?? -90) * Math.PI) / 180;
    let n = 0;
    let sm = 0;
    let sw = 0;
    for (let pass = 0; pass < 2 && !n; pass++) {
      for (let k = 0; k < 360; k++) {
        const th = (k * Math.PI) / 180;
        const u = el.x + (R * Math.cos(th)) / aspect;
        const v = el.y + R * Math.sin(th);
        if (pass === 0 && (u < 0 || u > 1 || v < 0 || v > 1)) continue;
        const da = Math.abs(((th - a0 + 3 * Math.PI) % (2 * Math.PI)) - Math.PI);
        sm += Math.exp(-((da / (Math.max(arc, 0.02) * Math.PI)) ** 2));
        const w = Math.exp(-((da / (Math.min(Math.max(arc, 0.02) * 2.2, 1) * Math.PI)) ** 2));
        sw += 1 + (0.25 + 0.75 * w - 1) * focus;
        n++;
      }
    }
    kM = sm / n;
    kW = sw / n;
  }
  const op = clamp01(el.opacity ?? 1);
  // The renderer adds the glow and the rim as light (in linear light), so a faint glow shows well
  // beyond where it would as a see-through color. Worked out over black, then given the opacity that
  // gives that color: exact over dark grounds, a close match over light ones.
  const lin = (hex) => hexToRgb(hex).map(toLinear);
  const c1 = lin(el.color);
  const c2 = lin(el.glowColor || el.color);
  const c3 = lin(el.rimColor || el.color);
  // A ring is only its light; the others' rim runs from the glow color to the rim color where lit.
  const rimC = ring ? c3 : c2.map((v, i) => v + (c3[i] - v) * kM);
  const glowAt = (r) => {
    const out = ring ? Math.abs(r - 1) : Math.max(r - 1, 0);
    return glow * (Math.exp(-out / gs) + 0.6 * Math.exp(-out / (gs * 0.18))) * kW;
  };
  const at = (r) => {
    const g = glowAt(r);
    const disc = ring ? 0 : 1 - smoothstep(1 - soft, 1 + soft, r);
    let rl = ring ? rim * Math.exp(-Math.abs(r - 1) / rw) * (0.35 + 0.95 * kM) : rim * (Math.exp(-Math.abs(r - 1) / rw) * 0.7 + (r >= 1 ? 0.3 * Math.exp(-(r - 1) / (rw * 4)) : 0)) * (0.3 + 1.3 * kM);
    if (eclipse && r < 1) rl *= 0.45;
    // Glow (under the disc for an eclipse, round it for a sun), the disc, the rim: in linear light, over black.
    const light = [0, 1, 2].map((i) => c2[i] * g * (1 - disc) + c1[i] * disc * (eclipse || ring ? 1 : 1 + 0.35 * Math.max(0, 1 - r * r)) + rimC[i] * rl);
    const P = light.map((v) => toSrgb(Math.min(1, v)));
    const a = Math.min(1, Math.max(disc, ...P));
    return P.map((v) => v * op).concat(a * op);
  };
  // Out to where the glow has faded to nothing you'd see (in linear light that is very faint).
  const reach = Math.max(1 + soft + (glow > 0 ? gs * Math.log(Math.max(1.01, (glow * 1.6) / 0.0008)) : 0.02), rim > 0 ? 1 + rw * 12 : 0);
  const marks = [1 - soft, 1 - soft / 2, 1, 1 + soft / 2, 1 + soft];
  for (const k of [0.25, 0.5, 1, 2, 3, 4, 6, 8, 12]) marks.push(1 - k * rw, 1 + k * rw, 1 - k * soft, 1 + k * soft);
  return profileLayer(el.x, el.y, R, reach, at, marks);
}

/**
 * Objects that can be drawn as soft circles: { x, y, r (radius as a fraction of the height),
 * stops: [{ color, a (opacity), pos (fraction of r) }] }. Returns [layers, names of objects left out].
 */
function objectLayers(state, aspect) {
  const layers = [];
  const skipped = new Set();
  const blur = (state.distort.blur || 0) * 0.1;
  for (const el of state.elements || []) {
    if (el.on === false) continue;
    const R = Math.max(0.002, el.size);
    const op = clamp01(el.opacity ?? 1);
    if (el.type === 'sun' && (el.style === 'sun' || el.style === 'eclipse' || el.style === 'ring' || !el.style)) {
      layers.push(sunLayer(el, blur, aspect));
    } else if (el.type === 'planet' || el.type === 'blob' || el.type === 'bubble') {
      const light = el.color || '#ffffff';
      const dark = el.shadowColor || mixHex(light, '#000000', 0.7);
      const rim = el.rimColor || light;
      const mid = el.type === 'planet' && el.lightSide > 1 ? dark : mixHex(light, dark, 0.45);
      const edge = Math.min(0.3, 0.025 + blur / R);
      layers.push({ x: el.x, y: el.y, r: R * (1 + edge), stops: [{ color: el.type === 'planet' && el.lightSide > 1 ? dark : light, a: op, pos: 0 }, { color: mid, a: op, pos: 0.7 / (1 + edge) }, { color: dark, a: op, pos: 0.93 / (1 + edge) }, { color: rim, a: op, pos: (1 - edge / 2) / (1 + edge) }, { color: rim, a: 0, pos: 1 }] });
    } else if (el.type === 'halo') {
      layers.push({ x: el.x, y: el.y, r: R * 1.2, stops: [{ color: el.glowColor || el.color, a: 0, pos: 0 }, { color: el.glowColor || el.color, a: 0, pos: 0.7 }, { color: el.color, a: op, pos: 0.83 }, { color: el.glowColor || el.color, a: 0, pos: 1 }] });
    } else if (el.type === 'streaks') {
      // A soft glow in the streaks' color; the streaks themselves need the live version.
      layers.push({ x: el.x, y: el.y, r: Math.max(0.2, (el.size || 1) * 0.6), stops: [{ color: el.glowColor, a: 0.35 * op, pos: 0 }, { color: el.glowColor, a: 0, pos: 1 }] });
      skipped.add('light streaks');
    } else if (el.type === 'fireworks') {
      // The light the shells throw on the sky; the shells themselves need the live version.
      layers.push({ x: el.x, y: el.y, r: Math.max(0.15, (el.size || 0.3) * 1.2), stops: [{ color: el.color, a: 0.3 * op, pos: 0 }, { color: el.glowColor, a: 0.12 * op, pos: 0.5 }, { color: el.glowColor, a: 0, pos: 1 }] });
      skipped.add('fireworks');
    } else if (el.type === 'sparks') {
      // The warm glow the sparks rise from; the sparks themselves need the live version.
      if (el.haze > 0) layers.push({ x: el.x, y: el.y, r: Math.max(0.1, (el.rise || 0.8) * 0.45), stops: [{ color: el.glowColor, a: Math.min(0.7, el.haze * 0.35) * op, pos: 0 }, { color: el.glowColor, a: 0, pos: 1 }] });
      skipped.add('sparks');
    } else {
      skipped.add({ sun: 'light rings', orb: 'lens orbs', blackhole: 'black holes', line: 'light lines', particles: 'particles', beams: 'light beams', shape3d: '3D shapes', rings: 'light rings', pills: 'glass stacks', ribbon: 'light ribbons' }[el.type] || 'objects');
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

/** A round vignette as a layer of black that thickens toward the corners (null for none). */
function vignetteLayer(state, aspect) {
  const e = state.effects;
  if (!(e.vignette > 0) || e.vignetteShape === 'frame') return null;
  // The renderer darkens the light itself; over the finished colors that is a little more black.
  const inner = 0.85 + (0.05 - 0.85) * (e.vignetteSoft ?? 0.6);
  const at = (r) => [0, 0, 0, 1 - (1 - smoothstep(inner, 1.3, r) * Math.min(1, e.vignette)) ** (1 / 2.2)];
  return profileLayer(0.5, 0.5, 0.5 * Math.hypot(aspect, 1), 1.3, at, [inner]);
}

// ------------------------------------------------------------------ checking a gradient against the render

const rgba = (q) => { const c = hexToRgb(q.color); const a = q.a ?? 1; return [c[0] * a, c[1] * a, c[2] * a, a]; };
/** The color (premultiplied) of a list of CSS-style stops at t, as a browser interpolates it. */
function stopAt(stops, t) {
  if (t <= stops[0].pos) return rgba(stops[0]);
  for (let i = 1; i < stops.length; i++) {
    if (t <= stops[i].pos) {
      const a = rgba(stops[i - 1]);
      const b = rgba(stops[i]);
      const f = (t - stops[i - 1].pos) / (stops[i].pos - stops[i - 1].pos || 1);
      return a.map((v, k) => v + (b[k] - v) * f);
    }
  }
  return rgba(stops[stops.length - 1]);
}
const over = (dst, src) => [0, 1, 2].map((i) => src[i] + dst[i] * (1 - src[3]));

/** The color a gradient model draws at (u, v) (fractions of the width and height), as sRGB 0..1. */
function modelColorAt(m, u, v) {
  const W = m.aspect;
  let c = hexToRgb(m.base);
  if (m.kind === 'linear') {
    const th = (m.angle * Math.PI) / 180;
    const dx = Math.sin(th);
    const dy = -Math.cos(th);
    const L = Math.abs(W * dx) + Math.abs(dy);
    c = over(c, stopAt(m.stops, ((u - 0.5) * W * dx + (v - 0.5) * dy) / L + 0.5));
  } else if (m.kind === 'radial') {
    c = over(c, stopAt(m.stops, Math.hypot((u - m.cx) * W, v - m.cy) / m.R));
  } else if (m.kind === 'conic') {
    const a = (Math.atan2((u - m.cx) * W, -(v - m.cy)) * 180) / Math.PI;
    c = over(c, stopAt(m.stops, ((((a - m.from) % 360) + 360) % 360) / 360));
  } else if (m.kind === 'mesh') {
    for (let i = m.blobs.length - 1; i >= 0; i--) {
      const b = m.blobs[i];
      const k = clamp01(1 - Math.hypot((u - b.x) / b.sx, (v - b.y) / b.sy));
      const bc = hexToRgb(b.color);
      c = c.map((x, j) => x + (bc[j] - x) * k);
    }
  }
  for (let i = (m.layers || []).length - 1; i >= 0; i--) {
    const l = m.layers[i];
    c = over(c, stopAt(l.stops, Math.hypot((u - l.x) * W, v - l.y) / l.r));
  }
  return c;
}

/** How far a gradient model is from the render: the mean difference over a grid of samples (0..255). */
function modelError(m, fine) {
  const { cols, rows, colors } = fine;
  let sum = 0;
  for (let j = 0; j < rows; j++) {
    for (let i = 0; i < cols; i++) {
      // Each sample is the average of its cell, so average the model over the cell too.
      const acc = [0, 0, 0];
      for (let sy = 0; sy < 2; sy++) for (let sx = 0; sx < 2; sx++) {
        const c = modelColorAt(m, (i + 0.25 + sx * 0.5) / cols, (j + 0.25 + sy * 0.5) / rows);
        for (let k = 0; k < 3; k++) acc[k] += c[k] / 4;
      }
      const s = hexToRgb(colors[j * cols + i]);
      sum += (Math.abs(acc[0] - s[0]) + Math.abs(acc[1] - s[1]) + Math.abs(acc[2] - s[2])) / 3;
    }
  }
  return (sum / (cols * rows)) * 255;
}

/** How far the smooth sampled version is from the render (0..255): its grid, interpolated, against the finer samples. */
function gridError(samples) {
  const { cols, rows, colors } = samples;
  const { fine } = samples;
  const c = colors.map(hexToRgb);
  const at = (x, y) => c[Math.min(rows - 1, Math.max(0, y)) * cols + Math.min(cols - 1, Math.max(0, x))];
  let sum = 0;
  for (let j = 0; j < fine.rows; j++) {
    for (let i = 0; i < fine.cols; i++) {
      const gx = ((i + 0.5) / fine.cols) * cols - 0.5;
      const gy = ((j + 0.5) / fine.rows) * rows - 0.5;
      const x0 = Math.floor(gx);
      const y0 = Math.floor(gy);
      const fx = gx - x0;
      const fy = gy - y0;
      const s = hexToRgb(fine.colors[j * fine.cols + i]);
      for (let k = 0; k < 3; k++) {
        const v = (at(x0, y0)[k] * (1 - fx) + at(x0 + 1, y0)[k] * fx) * (1 - fy) + (at(x0, y0 + 1)[k] * (1 - fx) + at(x0 + 1, y0 + 1)[k] * fx) * fy;
        sum += Math.abs(v - s[k]) / 3;
      }
    }
  }
  return (sum / (fine.cols * fine.rows)) * 255;
}

/**
 * A gradient model is used when it looks like the design (up to this mean difference, 0..255), or
 * when it is at least as close as the smooth sampled version.
 */
const MAX_MODEL_ERROR = 7;

/**
 * Describe the design for code: { kind, ... , base, colors, notes, grain, duration, motion, aspect }.
 * `samples` ({ cols, rows, colors, fine }, from sampleGrid) are averaged from a render of the
 * design. A plain gradient (linear, radial, conic or mesh, with round objects and a vignette on top)
 * is written as real gradients when it matches the render; anything else, or a gradient that
 * doesn't match (shadows, textures, objects that can't be drawn as circles...), becomes a smooth
 * version of the sampled picture (kind 'grid').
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
  // The design as gradients, when its shape is one (or when there is no render to sample).
  let model = null;
  const own = [];
  if (gradientOnly(state) || !samples) {
    if (s.mode === 'linear') {
      const a = s.angle * rad;
      const ext = Math.abs(aspect * Math.cos(a)) + Math.abs(Math.sin(a));
      const proj = Math.cos(a) * (s.cx - 0.5) * aspect + Math.sin(a) * (s.cy - 0.5);
      const zoom = Math.max(0.02, s.zoom);
      const tAt = (p) => 0.5 + ((p - 0.5) * ext - proj) / (ext * zoom);
      model = { kind: 'linear', angle: r2((((s.angle + 90) % 360) + 360) % 360), stops: sampleStops((p) => colorAt(tAt(p)), 0, 1, n) };
    } else if (s.mode === 'radial' || s.mode === 'diamond') {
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
      if (s.mode === 'diamond') own.push('the diamond shape (drawn as a circle)');
      if (fx || fy) own.push('the focal point in CSS (SVG and Flutter keep it)');
    } else if (s.mode === 'conic' || s.mode === 'spiral') {
      const mirror = s.wrap === 'mirror';
      // Shader: t = angle / TAU + 0.5 from the direction `angle` (or |angle| / PI when mirrored).
      const tAt = (u) => (mirror ? Math.abs((u - 0.5) * 2 * Math.PI) / Math.PI : u);
      model = { kind: 'conic', from: r2((((s.angle + 270) % 360) + 360) % 360), cx: s.cx, cy: s.cy, stops: sampleStops((u) => colorAt(tAt(u)), 0, 1, n) };
      if (s.mode === 'spiral') own.push('the spiral twist');
    } else if (s.mode === 'mesh') {
      const soft = s.meshSoftness || 1.6;
      const blobs = state.gradient.stops.map((st) => ({ x: st.x, y: st.y, color: colorAt(st.pos), sx: 0.45 + 0.18 * soft, sy: 0.45 + 0.18 * soft }));
      model = { kind: 'mesh', blobs, base: averageHex(blobs.map((b) => b.color)) };
    }
  }
  if (model) {
    const [layers, skipped] = objectLayers(state, aspect);
    const vig = vignetteLayer(state, aspect);
    model.layers = vig ? [vig, ...layers] : layers;
    model.aspect = aspect;
    model.base ||= averageHex(model.kind === 'mesh' ? model.blobs.map((b) => b.color) : model.stops.map((q) => q.color));
    own.push(...skipped);
    // Checked against the render: a gradient that doesn't look like the design isn't used.
    if (samples?.fine) {
      const err = modelError(model, samples.fine);
      if (err > MAX_MODEL_ERROR && err > gridError(samples)) model = null;
    }
  }
  if (model) {
    notes.push(...own);
  } else if (samples) {
    const { cols, rows, colors } = samples;
    model = { kind: 'grid', cols, rows, colors, base: averageHex(colors), layers: [], sampled: true };
    notes.push('fine detail (this code is a smooth version of the whole picture)');
  } else {
    // No render to sample (should not happen in the app): fall back to a vertical gradient.
    model = { kind: 'linear', angle: 180, stops: sampleStops(colorAt, 0, 1, n), layers: [] };
    model.base = averageHex(model.stops.map((q) => q.color));
    notes.push('the shape (drawn as a vertical gradient)');
  }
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
function averageGrid(data, width, height, cols, rows) {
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
  return colors;
}

/**
 * The grid the code draws a sampled design from, and a grid twice as fine to check a gradient
 * version against the render.
 */
export function sampleGrid(data, width, height, cols, rows) {
  return { cols, rows, colors: averageGrid(data, width, height, cols, rows), fine: { cols: cols * 2, rows: rows * 2, colors: averageGrid(data, width, height, cols * 2, rows * 2) } };
}

/** Grid size for sampling a design of this shape (render it at 16 pixels a cell). */
export function gridFor(aspect) {
  const long = (k) => Math.max(12, Math.min(30, Math.round(12 * k)));
  return aspect >= 1 ? { cols: long(aspect), rows: 12 } : { cols: 12, rows: long(1 / aspect) };
}

// ------------------------------------------------------------------ sampled designs
// A sampled design is drawn as one horizontal gradient per row of samples (through the row's
// colors, so it runs smoothly across), blurred down the rows so they run into one another. It is
// measured in cells, so it stretches to any size.

const GRID_BLUR = 0.6;

/** The rows as SVG: { defs, body } in cells. `id` prefixes the ids, `q` is the attribute quote. */
function gridSvg(m, id, q = '"') {
  const { cols: C, rows: R, colors } = m;
  const at = (k, v) => `${k}=${q}${v}${q}`;
  const off = (v) => String(Math.round(v * 1000) / 1000).replace(/^0\./, '.');
  const defs = [`<filter ${at('id', `${id}f`)} ${at('filterUnits', 'userSpaceOnUse')} ${at('x', 0)} ${at('y', -1)} ${at('width', C)} ${at('height', R + 2)} ${at('color-interpolation-filters', 'sRGB')}><feGaussianBlur ${at('stdDeviation', `0 ${GRID_BLUR}`)}/></filter>`];
  const rects = [];
  for (let j = 0; j < R; j++) {
    const stops = [];
    for (let i = 0; i < C; i++) stops.push(`<stop ${at('offset', off((i + 0.5) / C))} ${at('stop-color', colors[j * C + i])}/>`);
    defs.push(`<linearGradient ${at('id', `${id}${j}`)}>${stops.join('')}</linearGradient>`);
    // The first and last rows reach past the edges, so the blur has no empty border to fade into.
    const y0 = j === 0 ? -1 : j;
    const y1 = j === R - 1 ? R + 1 : j + 1;
    rects.push(`<rect ${at('y', y0)} ${at('width', C)} ${at('height', y1 - y0)} ${at('fill', `url(#${id}${j})`)}/>`);
  }
  return { defs, body: `<g ${at('filter', `url(#${id}f)`)} ${at('shape-rendering', 'crispEdges')}>${rects.join('')}</g>` };
}

/**
 * The sampled design as an SVG data URL for CSS (stretched to the element: background-size 100% 100%).
 * `bare`: encoded so it needs no quotes, spaces or brackets (for a Tailwind class).
 */
function gridDataUrl(m, bare = false) {
  const { defs, body } = gridSvg(m, 'r', "'");
  const svg = `<svg xmlns='http://www.w3.org/2000/svg' viewBox='0 0 ${m.cols} ${m.rows}' preserveAspectRatio='none'><defs>${defs.join('')}</defs>${body}</svg>`;
  if (!bare) return `url("data:image/svg+xml,${svg.replace(/%/g, '%25').replace(/#/g, '%23')}")`;
  return `url(data:image/svg+xml,${svg.replace(/%/g, '%25').replace(/#/g, '%23').replace(/</g, '%3C').replace(/>/g, '%3E').replace(/'/g, '%27').replace(/\(/g, '%28').replace(/\)/g, '%29').replace(/ /g, '%20')})`;
}

// ------------------------------------------------------------------ CSS

const cssStops = (stops, scale = 1, unit = '%') => stops.map((q) => `${q.color} ${r2(q.pos * scale)}${unit}`).join(', ');

/** An object (or the vignette) as a CSS radial gradient: a circle `r` heights across. */
function cssLayer(l, aspect) {
  const stops = l.stops.map((q) => `${hexA(q.color, q.a)} ${r2(q.pos * 100)}%`).join(', ');
  return `radial-gradient(${r2((l.r / aspect) * 100)}% ${r2(l.r * 100)}% at ${pct(l.x)} ${pct(l.y)}, ${stops})`;
}

/** CSS background-image value(s), top layer first. `vars` uses custom properties so the motion can animate them. */
function cssImage(m, vars = false, bare = false) {
  const top = [...(m.patterns || []), ...(m.layers || []).map((l) => cssLayer(l, m.aspect))].map((x) => `${x},\n    `).join('');
  return top + cssBase(m, vars, bare);
}

function cssBase(m, vars = false, bare = false) {
  if (m.kind === 'linear') return `linear-gradient(${vars ? `calc(${m.angle}deg + var(--hl-angle, 0deg))` : `${m.angle}deg`}, ${cssStops(m.stops, 100)})`;
  if (m.kind === 'radial') {
    const size = `${r2((m.R / m.aspect) * 100)}% ${r2(m.R * 100)}%`;
    const at = vars ? `var(--hl-x, ${pct(m.cx)}) var(--hl-y, ${pct(m.cy)})` : `${pct(m.cx)} ${pct(m.cy)}`;
    return `radial-gradient(${size} at ${at}, ${cssStops(m.stops, 100)})`;
  }
  if (m.kind === 'conic') {
    return `conic-gradient(from ${vars ? `calc(${m.from}deg + var(--hl-angle, 0deg))` : `${m.from}deg`} at ${pct(m.cx)} ${pct(m.cy)}, ${cssStops(m.stops, 360, 'deg')})`;
  }
  if (m.kind === 'grid') return gridDataUrl(m, bare);
  return m.blobs.map((b) => `radial-gradient(${pct(b.sx)} ${pct(b.sy)} at ${pct(b.x)} ${pct(b.y)}, ${b.color} 0%, ${b.color}00 100%)`).join(',\n    ');
}

/** Whether the layers must not tile (they don't fill the element on their own). */
const noRepeat = (m) => m.kind === 'mesh' || m.kind === 'grid' || m.layers.length > 0 || m.patterns.length > 0;

// Film grain: fractal noise, laid over the background (under the content) in overlay.
const GRAIN_MARKUP = "<svg xmlns='http://www.w3.org/2000/svg' width='220' height='220'><filter id='n'><feTurbulence type='fractalNoise' baseFrequency='0.85' numOctaves='2' stitchTiles='stitch'/></filter><rect width='100%' height='100%' filter='url(#n)'/></svg>";
const GRAIN_SVG = `url("data:image/svg+xml;utf8,${GRAIN_MARKUP.replace(/#/g, '%23')}")`;
// The same with nothing that needs quoting, for a Tailwind class.
const GRAIN_URL = `url(data:image/svg+xml,${GRAIN_MARKUP.replace(/%/g, '%25').replace(/#/g, '%23').replace(/</g, '%3C').replace(/>/g, '%3E').replace(/'/g, '%27').replace(/\(/g, '%28').replace(/\)/g, '%29').replace(/ /g, '%20')})`;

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
  // Mesh and sampled designs: the whole picture, a little larger than the element, drifts slowly.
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
  const vars = !!mo && m.kind !== 'mesh' && m.kind !== 'grid';
  let out = header(m, 'css', true);
  out += `${selector} {\n  background-color: ${m.base};\n  background-image: ${cssImage(m, vars)};\n`;
  out += noRepeat(m) && !mo ? '  background-repeat: no-repeat;\n' : '';
  out += m.kind === 'grid' && !mo ? '  background-size: 100% 100%;\n' : '';
  out += mo ? mo.props : '';
  if (m.grain) out += `  position: relative;\n  isolation: isolate;\n`;
  out += '}\n';
  if (m.grain) {
    out += `/* Film grain, over the background and under your content */\n${selector}::after {\n  content: "";\n  position: absolute;\n  inset: 0;\n  z-index: -1;\n  pointer-events: none;\n  opacity: ${r2(m.grain)};\n  mix-blend-mode: overlay;\n  background-image: ${GRAIN_SVG};\n}\n`;
  }
  if (mo) out += `${mo.extra}@media (prefers-reduced-motion: reduce) {\n  ${selector} { animation: none; }\n}\n`;
  return out;
}

// ------------------------------------------------------------------ Tailwind

/** A CSS value as a Tailwind arbitrary value: no spaces (underscores stand for them). */
const twValue = (v) => v.replace(/\n\s*/g, '').replace(/, /g, ',').replace(/ /g, '_');

export function toTailwind(m) {
  const cls = ['min-h-screen', `bg-[${m.base}]`, `bg-[${twValue(cssImage(m, false, true))}]`];
  if (noRepeat(m)) cls.push('bg-no-repeat');
  if (m.kind === 'grid') cls.push('bg-[length:100%_100%]');
  if (m.grain) cls.push('relative', 'isolate', 'after:pointer-events-none', 'after:absolute', 'after:inset-0', 'after:-z-10', `after:opacity-[${r2(m.grain)}]`, 'after:mix-blend-overlay', `after:bg-[${GRAIN_URL}]`);
  let out = header(m, 'html', true);
  out += `<div class="${cls.join(' ')}">\n  <!-- your content -->\n</div>\n\n`;
  out += `<!-- Your palette as theme colors (bg-hueloop-1, text-hueloop-2…).\n\n  Tailwind v4, in your CSS:\n  @theme {\n${m.palette.map((c, i) => `    --color-hueloop-${i + 1}: ${c};`).join('\n')}\n  }\n\n  Tailwind v3, in tailwind.config.js → theme.extend.colors:\n  hueloop: {\n${m.palette.map((c, i) => `    ${i + 1}: '${c}',`).join('\n')}\n  },\n-->\n`;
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
  } else if (m.kind === 'conic') {
    // SVG has no conic gradient: thin wedges round the center, each in the color at its middle
    // (each reaching a little into the next, so no seams show).
    const cx = m.cx * W;
    const cy = m.cy * H;
    const far = Math.max(...[[0, 0], [W, 0], [0, H], [W, H]].map(([x, y]) => Math.hypot(x - cx, y - cy))) + 2;
    const N = 120;
    const pt = (deg) => { const a = ((deg - 90) * Math.PI) / 180; return `${r2(cx + far * Math.cos(a))} ${r2(cy + far * Math.sin(a))}`; };
    body.push(`  <rect width="${W}" height="${H}" fill="${m.base}"/>`, '  <g shape-rendering="crispEdges">');
    for (let i = 0; i < N; i++) {
      const c = stopAt(m.stops, (i + 0.5) / N);
      const a0 = m.from + (i * 360) / N;
      body.push(`    <path d="M${r2(cx)} ${r2(cy)}L${pt(a0)}L${pt(a0 + 360 / N + 0.6)}Z" fill="${rgbToHex(c)}"/>`);
    }
    body.push('  </g>');
  } else if (m.kind === 'grid') {
    const g = gridSvg(m, 'hlr');
    defs.push(...g.defs.map((x) => `    ${x}`));
    body.push(`  <rect width="${W}" height="${H}" fill="${m.base}"/>`, `  <svg width="${W}" height="${H}" viewBox="0 0 ${m.cols} ${m.rows}" preserveAspectRatio="none">\n    ${g.body}\n  </svg>`);
  } else {
    body.push(`  <rect width="${W}" height="${H}" fill="${m.base}"/>`);
    // The first blob is the top layer in CSS, so draw them in reverse.
    m.blobs.slice().reverse().forEach((b, i) => {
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
  const img = cssImage(m, !!mo && m.kind !== 'mesh' && m.kind !== 'grid').replace(/\n\s*/g, ' ');
  let css = '';
  if (mo) css += `.hueloop-bg {\n${mo.props}}\n${mo.extra}@media (prefers-reduced-motion: reduce) { .hueloop-bg { animation: none; } }\n`;
  if (m.grain) css += `.hueloop-bg::after { content: ""; position: absolute; inset: 0; z-index: -1; pointer-events: none; opacity: ${r2(m.grain)}; mix-blend-mode: overlay; background-image: ${GRAIN_SVG}; }\n`;
  const style = [
    "        position: 'relative',",
    "        isolation: 'isolate',",
    "        minHeight: '100vh',",
    `        backgroundColor: '${m.base}',`,
    `        backgroundImage: \`${img}\`,`,
    ...(noRepeat(m) && !mo ? ["        backgroundRepeat: 'no-repeat',"] : []),
    ...(m.kind === 'grid' && !mo ? ["        backgroundSize: '100% 100%',"] : []),
    '        ...style,',
  ];
  let out = header(m, 'js', true);
  out += `// HueloopBackground.jsx: a full-screen background. Put your page inside it.\n`;
  out += css ? `const css = \`\n${css.replace(/\\/g, '\\\\').replace(/`/g, '\\`').replace(/\$\{/g, '\\${')}\`;\n\n` : '';
  out += `export default function HueloopBackground({ children, style }) {\n  return (\n    <div\n      className="hueloop-bg"\n      style={{\n${style.join('\n')}\n      }}\n    >\n${css ? '      <style>{css}</style>\n' : ''}      {children}\n    </div>\n  );\n}\n`;
  return out;
}

// ------------------------------------------------------------------ SwiftUI

const swiftColor = (hex) => `Color(hueloop: 0x${hex.replace('#', '').toUpperCase()})`;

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
  } else if (m.kind === 'grid') {
    // One gradient per row of samples, blurred into one another.
    const rows = [];
    for (let j = 0; j < m.rows; j++) {
      const row = [];
      for (let i = 0; i < m.cols; i++) row.push(`.init(color: ${swiftColor(m.colors[j * m.cols + i])}, location: ${r3((i + 0.5) / m.cols)})`);
      rows.push(`              LinearGradient(stops: [${row.join(', ')}], startPoint: .leading, endPoint: .trailing)`);
    }
    base = `            VStack(spacing: 0) {\n${rows.join('\n')}\n            }\n            .blur(radius: geo.size.height * ${r3(GRID_BLUR / m.rows)}, opaque: true)`;
  } else {
    // Soft blobs, each an ellipse fitted to the view like the CSS version.
    base = `            ${swiftColor(m.base)}\n` + m.blobs.slice().reverse().map((b) => `            EllipticalGradient(colors: [${swiftColor(b.color)}, ${swiftColor(b.color)}.opacity(0)], center: UnitPoint(x: ${r3(b.x)}, y: ${r3(b.y)}), startRadiusFraction: 0, endRadiusFraction: ${r3(b.sx)})`).join('\n');
  }
  const objects = (m.layers || []).slice().reverse().map((l) => `            RadialGradient(\n              stops: [\n${l.stops.map((q) => `                .init(color: ${swiftColor(q.color)}.opacity(${r3(q.a)}), location: ${r3(q.pos)})`).join(',\n')}\n              ],\n              center: UnitPoint(x: ${r3(l.x)}, y: ${r3(l.y)}),\n              startRadius: 0,\n              endRadius: geo.size.height * ${r3(l.r)}\n            )`).join('\n');
  return `${header(m, 'js')}import SwiftUI\n\nstruct HueloopBackground: View {\n    var body: some View {\n        GeometryReader { geo in\n          ZStack {\n${base}\n${objects ? `${objects}\n` : ''}          }\n        }\n        .ignoresSafeArea()\n    }\n}\n\nstruct HueloopBackground_Previews: PreviewProvider {\n    static var previews: some View { HueloopBackground() }\n}\n\n// sRGB colors written as hex, like 0xE5CEBA.\nfileprivate extension Color {\n    init(hueloop hex: UInt32) {\n        self.init(red: Double((hex >> 16) & 0xFF) / 255, green: Double((hex >> 8) & 0xFF) / 255, blue: Double(hex & 0xFF) / 255)\n    }\n}\n`;
}

// ------------------------------------------------------------------ Flutter

const dartColor = (hex) => `Color(0xFF${hex.replace('#', '').toUpperCase()})`;

export function toFlutter(m) {
  const colors = (list) => list.map((q) => dartColor(q.color)).join(', ');
  const stopsOf = (list, scale = 1) => list.map((q) => r3(clamp01(q.pos / scale))).join(', ');
  // Flutter measures a RadialGradient's radius against the shorter side of the box.
  const short = Math.min(1, m.aspect);
  const I = '                '; // inside a gradient
  let deco;
  if (m.kind === 'linear') {
    const th = (m.angle * Math.PI) / 180;
    const dx = Math.sin(th);
    const dy = -Math.cos(th);
    const L = Math.abs(m.aspect * dx) + Math.abs(dy);
    const sx = (0.5 - (dx * L) / (2 * m.aspect)) * 2 - 1;
    const sy = (0.5 - (dy * L) / 2) * 2 - 1;
    deco = `LinearGradient(\n${I}begin: Alignment(${r3(sx)}, ${r3(sy)}),\n${I}end: Alignment(${r3(-sx)}, ${r3(-sy)}),\n${I}colors: [${colors(m.stops)}],\n${I}stops: [${stopsOf(m.stops)}],\n              )`;
  } else if (m.kind === 'radial') {
    const focal = m.fx || m.fy ? `${I}focal: Alignment(${r3((m.cx + (m.fx * m.R) / m.aspect) * 2 - 1)}, ${r3((m.cy + m.fy * m.R) * 2 - 1)}),\n` : '';
    deco = `RadialGradient(\n${I}center: Alignment(${r3(m.cx * 2 - 1)}, ${r3(m.cy * 2 - 1)}),\n${I}radius: ${r3((m.R * m.reach) / short)},\n${focal}${I}colors: [${colors(m.stops)}],\n${I}stops: [${stopsOf(m.stops, m.reach)}],\n              )`;
  } else if (m.kind === 'conic') {
    deco = `SweepGradient(\n${I}center: Alignment(${r3(m.cx * 2 - 1)}, ${r3(m.cy * 2 - 1)}),\n${I}transform: const GradientRotation(${r3(((m.from - 90) * Math.PI) / 180)}),\n${I}colors: [${colors(m.stops)}],\n${I}stops: [${stopsOf(m.stops)}],\n              )`;
  }
  const layer = (g) => `        Positioned.fill(\n          child: DecoratedBox(\n            decoration: BoxDecoration(\n              gradient: ${g},\n            ),\n          ),\n        ),`;
  const children = [];
  let extra = '';
  let uiImport = '';
  if (deco) children.push(layer(deco));
  else if (m.kind === 'grid') {
    // One gradient per row of samples, blurred into one another.
    uiImport = "import 'dart:ui' show ImageFilter, TileMode;\n";
    const rows = [];
    for (let j = 0; j < m.rows; j++) rows.push(`    [${m.colors.slice(j * m.cols, (j + 1) * m.cols).map(dartColor).join(', ')}],`);
    const stopsList = Array.from({ length: m.cols }, (_, i) => r3((i + 0.5) / m.cols)).join(', ');
    extra = `\n  static const _rows = <List<Color>>[\n${rows.join('\n')}\n  ];\n  static const _stops = <double>[${stopsList}];\n`;
    children.push(`        Positioned.fill(\n          child: LayoutBuilder(\n            builder: (context, box) => ImageFiltered(\n              imageFilter: ImageFilter.blur(sigmaX: 0, sigmaY: box.maxHeight * ${r3(GRID_BLUR / m.rows)}, tileMode: TileMode.clamp),\n              child: Column(\n                children: [\n                  for (final row in _rows)\n                    Expanded(child: DecoratedBox(decoration: BoxDecoration(gradient: LinearGradient(colors: row, stops: _stops)))),\n                ],\n              ),\n            ),\n          ),\n        ),`);
  } else {
    // Soft blobs, each an ellipse fitted to the box like the CSS version.
    children.push(`        Positioned.fill(child: ColoredBox(color: ${dartColor(m.base)})),`);
    m.blobs.slice().reverse().forEach((b) => children.push(`        Positioned.fill(child: DecoratedBox(decoration: BoxDecoration(gradient: RadialGradient(center: Alignment(${r3(b.x * 2 - 1)}, ${r3(b.y * 2 - 1)}), radius: ${r3(b.sy / short)}, transform: const _Fit(), colors: [${dartColor(b.color)}, ${dartColor(b.color)}.withAlpha(0)])))),`));
    extra = '';
  }
  (m.layers || []).slice().reverse().forEach((l) => {
    children.push(layer(`RadialGradient(\n${I}center: Alignment(${r3(l.x * 2 - 1)}, ${r3(l.y * 2 - 1)}),\n${I}radius: ${r3(l.r / short)},\n${I}colors: [${l.stops.map((q) => `${dartColor(q.color)}.withAlpha(${Math.round(clamp01(q.a) * 255)})`).join(', ')}],\n${I}stops: [${l.stops.map((q) => r3(q.pos)).join(', ')}],\n              )`));
  });
  const fit = m.kind === 'mesh' ? `\n/// Stretches a round gradient across the box (around its center), so each blob is an ellipse\n/// the shape of the box, as in CSS.\nclass _Fit extends GradientTransform {\n  const _Fit();\n\n  @override\n  Matrix4 transform(Rect bounds, {TextDirection? textDirection}) {\n    final c = bounds.center;\n    return Matrix4.translationValues(c.dx, c.dy, 0)\n      ..multiply(Matrix4.diagonal3Values(bounds.width / bounds.height, 1, 1))\n      ..multiply(Matrix4.translationValues(-c.dx, -c.dy, 0));\n  }\n}\n` : '';
  const body = `    return Stack(\n      children: [\n${children.join('\n')}\n        if (child != null) Positioned.fill(child: child!),\n      ],\n    );`;
  return `${header(m, 'js')}${uiImport}import 'package:flutter/material.dart';\n\nclass HueloopBackground extends StatelessWidget {\n  const HueloopBackground({super.key, this.child});\n  final Widget? child;\n${extra}\n  @override\n  Widget build(BuildContext context) {\n${body}\n  }\n}\n${fit}`;
}

// ------------------------------------------------------------------ design tokens

export function toTokens(m) {
  const color = {};
  m.palette.forEach((c, i) => { color[`hueloop-${i + 1}`] = { $type: 'color', $value: c }; });
  const tokens = {
    hueloop: {
      $description: `Colors of “${m.name}”, made with https://hueloop.app`,
      color: { ...color, background: { $type: 'color', $value: m.base } },
      ...(m.stops ? { gradient: { $type: 'gradient', $value: m.stops.filter((_, i, a) => a.length <= 12 || i % Math.ceil(a.length / 12) === 0 || i === a.length - 1).map((q) => ({ color: q.color, position: r3(clamp01(m.kind === 'radial' ? q.pos / m.reach : q.pos)) })) } } : {}),
    },
  };
  const vars = [...m.palette.map((c, i) => `  --hueloop-${i + 1}: ${c};`), `  --hueloop-background: ${m.base};`, `  --hueloop-${m.kind === 'grid' ? 'image' : 'gradient'}: ${cssImage(m).replace(/\n\s*/g, ' ')};`];
  const use = m.kind === 'grid' ? '\n/* Use: background: var(--hueloop-background) var(--hueloop-image) no-repeat center / 100% 100%; */\n' : '';
  return `/* Design tokens (W3C format), for Figma Tokens Studio, Style Dictionary and friends */\n${JSON.stringify(tokens, null, 2)}\n\n/* The same as CSS custom properties */\n:root {\n${vars.join('\n')}\n}\n${use}`;
}

// ------------------------------------------------------------------ website embed

/** Black or white text, whichever reads better on this color. */
function inkOn(hex) {
  const lum = hexToRgb(hex).map((c) => (c <= 0.04045 ? c / 12.92 : ((c + 0.055) / 1.055) ** 2.4));
  const L = 0.2126 * lum[0] + 0.7152 * lum[1] + 0.0722 * lum[2];
  return (L + 0.05) / 0.05 >= 1.05 / (L + 0.05) ? '#111111' : '#ffffff';
}

export function toEmbed(m, slugName) {
  const file = `${slugName || 'hueloop'}-live.html`;
  const fallback = cssImage(m).replace(/\n\s*/g, ' ');
  return `${header(m, 'html', true)}<!--
  Animated website background, two ways:
  1. Live wallpaper: Export → Live wallpaper → Download .html, and upload it next to your page as "${file}".
     It renders live on the GPU at any screen size (about 150 KB).
  2. Video: Export → Video → MP4, and upload it as "${slugName || 'hueloop'}.mp4".
  Both fall back to a CSS version of your design, and people who ask for less motion get the still one.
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
    background-image: ${fallback};${noRepeat(m) ? '\n    background-repeat: no-repeat;' : ''}${m.kind === 'grid' ? '\n    background-size: 100% 100%;' : ''}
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
  .hero-content { position: relative; z-index: 1; text-align: center; color: ${inkOn(m.base)}; }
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
    case 'fireworks': return `${{ willow: 'golden willow fireworks with long glittering trails that droop', ring: 'fireworks bursting into rings of sparks', peony: 'round firework bursts of fine sparks' }[el.style] || 'fireworks bursting one after another, some round, some drooping like willows'} in ${names || andList([...new Set([el.color, el.glowColor, el.accent].map(colorName))])}`;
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
    grunge: (() => {
      const k = state.style?.grunge || {};
      const surface = { stained: 'a subtle grunge texture: old stained paper or concrete with soft mottled clouds of tone and fine grain', wash: 'a soft watercolor wash texture: blotches of pigment dried with slightly darker edges, a few round drops, on paper', speckle: 'a speckled grunge texture, like a sponge print or suede: fine specks of two tones gathering in soft clouds', plaster: 'a hand-troweled plaster wall texture: broad brush strokes and chalky pale patches, dry-brushed streaks', ribbed: 'a ribbed fabric texture like corduroy, fine ribs over soft mottled tone', spray: 'a spray-paint gradient in fine stippled specks, fading from one tone to the other', glow: 'a grainy gradient: soft bands of light coming out of the dark, in heavy speckled grain' }[k.surface] || 'a subtle grunge texture';
      const extra = [(k.scratches ?? 0) > 0.2 && 'faint cracks and scratches', (k.burn ?? 0) > 0.3 && 'darker, burnt edges', (k.specks ?? 0) > 0.3 && 'specks of dirt'].filter(Boolean);
      return `${surface}${extra.length ? `, with ${extra.join(' and ')}` : ''}, a scanned texture, flat and evenly lit`;
    })(),
    analog: (() => {
      const k = state.style?.analog || {};
      const surface = { cyanotype: 'a cyanotype sun print: paper turned deep Prussian blue where the light fell, in soft blooms with smoky, wispy edges and faint brush marks', film: 'a close-up of old film: a dark frame with long fine scratches, dust and stray hairs', copy: 'a photocopy texture: smeared toner pressed into hard tones in coarse grain, with faint scanner lines', smear: 'abstract paint dragged across the canvas with a squeegee: long straight streaks, broad bands and skipped gaps', brush: 'one broad dry-brush stroke of paint across a dark ground, its edges broken into bristle streaks, with a spray of fine specks' }[k.surface] || 'an analog print texture';
      const extra = [(k.leak ?? 0) > 0.2 && (k.surface === 'copy' ? 'a scanner light flare' : 'light leaking in from the edges'), (k.border ?? 0) > 0.2 && 'a dark torn border', (k.scratches ?? 0) > 0.3 && 'fine scratches', (k.dust ?? 0) > 0.3 && 'dust', (k.tape ?? 0) > 0.1 && 'pieces of clear tape stuck on'].filter(Boolean);
      return `${surface}${extra.length ? `, with ${extra.join(' and ')}` : ''}, a scanned analog texture`;
    })(),
    blooms: (() => {
      const k = state.style?.blooms || {};
      const where = { meadow: 'a few flowers scattered across', bouquet: 'a bouquet of flowers', close: 'one or two flowers close to the lens' }[k.layout] || 'flowers';
      return `a dreamy photograph of ${where}, cosmos and dahlias with soft layered petals and warm centers on long stems, shot with intentional camera movement so they swirl and blur, pastel light background, soft focus, film grain`;
    })(),
    garden: (() => {
      const k = state.style?.garden || {};
      const flower = { daisy: 'daisies', anemone: 'windflowers with silky petals', crocus: 'crocuses', mum: 'chrysanthemums', orchid: 'a spray of orchids', lisianthus: 'lisianthus buds and blossoms' }[k.flower];
      const own = { memory: 'one windflower', glass: 'one windflower with translucent petals', hillside: 'chrysanthemums', dusk: 'crocuses with coral windflowers behind them', prism: 'daisies', orchid: 'a hanging spray of orchids', buds: 'lisianthus buds and one open blossom', crystal: 'flowers of ice and cut glass', rain: 'windflowers and dark red chrysanthemums' }[k.layout];
      const scene = { memory: 'against a deep evening sky, wholly out of focus, like a faded instant photo', glass: 'against a clear sky, its petals dragged by a long exposure, light in every vein', hillside: 'on a hillside melting into pale haze, one side in deep shade', dusk: 'in a garden at dusk, big soft blossoms close to the lens', prism: 'ghosted and doubled at the edge of a prism', orchid: 'its edges burning with low sunlight, in the swirl of an old lens', buds: 'in a dark room with light from one side', crystal: 'overlapping, with spectrum edges and glints', rain: 'behind a cold wet window covered in drops' }[k.layout] || 'through a soft lens';
      return `${flower || own || 'flowers'} ${scene}, dreamy bloom and halation, shallow focus, light through the petals, faint color fringing, fine film grain, analog flower photograph`;
    })(),
    afterlight: (() => {
      const k = state.style?.afterlight || {};
      const scene = { planet: 'the glowing rim of a great dark planet, its light falling inward from a white edge through pale blue to black', eclipse: 'a dark hollow with soft light around it, pale on one side and warm where it opens', swirl: 'curved fans of light that meet in one bright point', ridges: 'folded sheets of light like mountain ridges, with a white edge and a warm glow under each', crossing: 'two great curves of light that touch in one point, warm light escaping between them', tide: 'a winding river of light on a dark sea under one bright star at dusk', clouds: 'softly lit clouds over the night with a prism spectrum along their tops', veil: 'a thread of warm light with a soft glow falling away from one side' }[k.layout] || 'soft light in space';
      return `${scene}, prismatic gradient with a thin white-hot line, a wide soft cool body and a short warm fringe${k.stars > 0 || k.star > 0 ? ', small stars' : ''}${k.dust > 0 ? ', fine dust' : ''}, heavy analog film grain, calm pastel cosmic wallpaper`;
    })(),
    storm: (() => {
      const k = state.style?.storm || {};
      const scene = k.layout === 'horizon' ? 'a dark storm cloud deck over a low horizon with a band of pale light under it' : k.swirl ? 'storm clouds winding in a swirl round a bright eye' : 'heavy dark thunderclouds filling the frame';
      return `${scene}${k.bolt > 0 ? (k.boltKind === 'crawl' ? ', lightning crawling across the sky under the clouds' : ', a forked lightning bolt striking down') : k.flash > 0 ? ', lit from inside by lightning' : ''}${k.moon > 0 ? ', a moon glowing behind the clouds' : ''}${k.layout === 'horizon' && k.funnel > 0 ? ', a tornado funnel hanging from the clouds to the ground' : ''}${k.layout === 'horizon' && k.shafts > 0 ? ', dark shafts of rain on the horizon' : ''}${k.rain > 0 ? ', slanted rain' : ''}, dramatic low light, film grain, moody premium wallpaper`;
    })(),
    dune: (() => {
      const k = state.style?.dune || {};
      const scene = { waves: 'long soft swells of desert sand seen close, with fine wind lines combed along them', crest: k.valley > 0.5 ? 'two sand dunes with a dip between them against a hazy sky, fine ripples down their slopes' : k.spine > 0.5 ? 'one sand dune against the sky, its sharp crest winding down in an S, one side in the light and the other in deep shade' : 'one sand dune with a sharp crest against a pale hazy sky, fine ripples down its slope', layers: k.faces > 0.3 ? 'a field of sand dunes one behind another, each with a lit side and a shaded side, fading into warm haze' : 'sand dunes one behind another fading into warm mist', ripples: 'wind ripples in sand seen low and close under raking light, small far off and wide apart near' }[k.layout] || 'desert sand';
      return `${scene}${k.sand > 0 ? ', sand blowing in the wind' : ''}${k.sun > 0 && ['crest', 'layers'].includes(k.layout) ? ', a pale sun low in the haze behind the dunes' : ''}, soft light and deep shade, fine sand grain, calm minimal premium wallpaper`;
    })(),
    flame: (() => {
      const k = state.style?.flame || {};
      const shape = { plume: 'a soft flame rising like smoke', ribbons: 'liquid ribbons of light folding like marbled ink', wave: 'one glowing band of light along a slow wave', bloom: 'a soft glowing bloom of color', tongues: 'a glow rising in soft tongues of flame' }[k.layout] || 'a soft flame';
      return `an abstract blurred gradient: ${shape}, heavily out of focus with a bright core, a colored body and a wide halo melting into the ground, strong film grain, moody premium wallpaper`;
    })(),
    linefield: (() => {
      const k = state.style?.linefield || {};
      const field = { waves: 'flowing along slow S-shaped waves, lit in broad diagonal bands', swirl: 'curving round a swirl like a vortex, lit in spiral arms', flow: 'following a soft noise flow field, lit in drifting clouds', burst: 'pointing out from a center like rays, lit in turning beams' }[k.layout] || 'following a flowing field';
      return `a field of short thin strokes on a regular grid, ${field}, bright where the light is and fading to nothing in the dark, with a soft moiré, minimal generative line art on a plain ground`;
    })(),
    dither: (() => {
      const k = state.style?.dither || {};
      const layout = { ribbon: 'a wide soft ribbon of light rising from the bottom left and a glowing dome at the bottom edge', glows: 'two soft glows in opposite corners', waves: 'soft bands of light rolling across', ripples: 'rings of light spreading from a point low on the right', orb: 'a softly lit sphere with a halo' }[k.layout] || 'soft light';
      return `an ordered-dither (Bayer) dot screen: ${layout}, rendered as tiny square dots that are dense where the light is bright and sparse where it fades, on a plain ground, crisp pixel dots with lots of empty space`;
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
  if (state.dots.on) parts.push(state.dots.layout === 'scatter' && state.dots.softness > 0.4 ? 'with soft round bokeh lights' : state.dots.paper && state.dots.halftone > 0 ? `printed as a halftone screen of ${({ line: 'lines', triangle: 'triangles', square: 'square dots', diamond: 'diamonds', ring: 'rings', plus: 'plus signs' })[state.dots.shape] || 'round dots'} on ${colorName(state.dots.paperColor)} paper, the marks growing where the picture is ${state.dots.invert ? 'light' : 'dark'}` : state.dots.colorMode === 'image' ? 'as an LED dot-matrix screen' : 'with a fine dot pattern');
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
