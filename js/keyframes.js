// Keyframes, waves and music: any number, color, curve or line shape in the document can change
// over the loop (or with the music). Tracks live in state.tracks; `animate` returns the state as it
// looks at loop time t. Key times are fractions of the loop (0..1), so changing the loop length keeps
// the timing.

import { hexToRgb, rgbToHex, srgbToLinearRgb, linearToSrgbRgb, linearToOklab, oklabToLinear, isHex } from './color.js';

export const MAX_TRACKS = 64;
export const MAX_KEYS = 48;

export const EASES = [
  { id: 'smooth', label: 'Smooth', title: 'Eases in and out of the key' },
  { id: 'linear', label: 'Linear', title: 'Constant speed' },
  { id: 'in', label: 'Ease in', title: 'Starts slow, ends fast' },
  { id: 'out', label: 'Ease out', title: 'Starts fast, ends slow' },
  { id: 'strong', label: 'Strong', title: 'Long, slow ends with a fast middle' },
  { id: 'back', label: 'Overshoot', title: 'Goes a little past the next value and settles' },
  { id: 'elastic', label: 'Elastic', title: 'Springs into the next value' },
  { id: 'bounce', label: 'Bounce', title: 'Bounces into the next value' },
  { id: 'hold', label: 'Hold', title: 'Keeps the value, then jumps at the next key' },
];

export const WAVES = [
  { id: 'sine', label: 'Sine', title: 'Smooth back and forth' },
  { id: 'triangle', label: 'Triangle', title: 'Even back and forth' },
  { id: 'saw', label: 'Ramp up', title: 'Rises, then jumps back' },
  { id: 'sawDown', label: 'Ramp down', title: 'Falls, then jumps back' },
  { id: 'square', label: 'Square', title: 'Switches between the two values' },
  { id: 'pulse', label: 'Pulse', title: 'Short flash, then fades' },
  { id: 'bounce', label: 'Bounce', title: 'Hops like a ball' },
  { id: 'noise', label: 'Random', title: 'Smooth random wandering' },
];

export const AUDIO_BANDS = [
  { id: 'bass', label: 'Bass', title: 'Kick drums and low notes' },
  { id: 'mid', label: 'Mids', title: 'Voices and most instruments' },
  { id: 'high', label: 'Highs', title: 'Hi-hats, cymbals and other bright sounds' },
  { id: 'level', label: 'Volume', title: 'Overall loudness' },
];

// Current loudness per band (0..1), fed by the audio input. Silent (0) when nothing is listening,
// so music tracks rest at their "quiet" value in exports and live wallpapers.
const audioLevels = { bass: 0, mid: 0, high: 0, level: 0 };

export function setAudioLevels(levels) {
  for (const k in audioLevels) audioLevels[k] = Number.isFinite(levels?.[k]) ? Math.min(1, Math.max(0, levels[k])) : 0;
}

const TAU = Math.PI * 2;
const clamp01 = (v) => (v < 0 ? 0 : v > 1 ? 1 : v);
const frac = (v) => v - Math.floor(v);
const smoothstep = (a, b, x) => {
  const t = clamp01((x - a) / (b - a));
  return t * t * (3 - 2 * t);
};

function bounceOut(x) {
  const n = 7.5625;
  const d = 2.75;
  if (x < 1 / d) return n * x * x;
  if (x < 2 / d) return n * (x -= 1.5 / d) * x + 0.75;
  if (x < 2.5 / d) return n * (x -= 2.25 / d) * x + 0.9375;
  return n * (x -= 2.625 / d) * x + 0.984375;
}

const EASE_FN = {
  linear: (x) => x,
  smooth: (x) => x * x * (3 - 2 * x),
  in: (x) => x * x * x,
  out: (x) => 1 - (1 - x) ** 3,
  strong: (x) => (x <= 0 ? 0 : x >= 1 ? 1 : x < 0.5 ? 2 ** (20 * x - 10) / 2 : (2 - 2 ** (-20 * x + 10)) / 2),
  back: (x) => {
    const c1 = 1.70158;
    return 1 + (c1 + 1) * (x - 1) ** 3 + c1 * (x - 1) ** 2;
  },
  elastic: (x) => (x <= 0 ? 0 : x >= 1 ? 1 : 2 ** (-10 * x) * Math.sin((x * 10 - 0.75) * (TAU / 3)) + 1),
  bounce: bounceOut,
  hold: () => 0,
};

export const ease = (id, x) => (EASE_FN[id] || EASE_FN.smooth)(clamp01(x));

/** Small integer hash → 0..1, used by the random wave. */
function hash01(i, seed) {
  let h = (Math.imul(i | 0, 0x27d4eb2d) ^ Math.imul(seed | 0, 0x165667b1)) >>> 0;
  h = Math.imul(h ^ (h >>> 15), 0x85ebca6b) >>> 0;
  h = Math.imul(h ^ (h >>> 13), 0xc2b2ae35) >>> 0;
  return ((h ^ (h >>> 16)) >>> 0) / 4294967295;
}

export function pathSeed(path) {
  let s = 17;
  for (let i = 0; i < path.length; i++) s = (Math.imul(s, 31) + path.charCodeAt(i)) | 0;
  return s;
}

/**
 * Wave shape at u (cycles elapsed, may exceed 1). Returns 0..1 (bounce/elastic eases aside).
 * `period` is the number of cycles in one loop, so the random wave repeats exactly once per loop.
 */
export function waveShape(id, u, period = 1, seed = 0) {
  const x = frac(u);
  switch (id) {
    case 'triangle':
      return 1 - Math.abs(2 * x - 1);
    case 'saw':
      return x;
    case 'sawDown':
      return 1 - x;
    case 'square':
      return smoothstep(0, 0.03, x) - smoothstep(0.5, 0.53, x);
    case 'pulse':
      return x < 0.04 ? x / 0.04 : Math.exp(-(x - 0.04) * 7);
    case 'bounce':
      return 1 - (2 * x - 1) ** 2;
    case 'noise': {
      const steps = 5;
      const n = Math.max(1, Math.round(period)) * steps;
      const p = u * steps;
      const i = Math.floor(p);
      const f = p - i;
      const a = hash01(((i % n) + n) % n, seed);
      const b = hash01((((i + 1) % n) + n) % n, seed);
      return a + (b - a) * (0.5 - 0.5 * Math.cos(Math.PI * f));
    }
    default:
      return 0.5 - 0.5 * Math.cos(TAU * x);
  }
}

// ---------------------------------------------------------------- values

/** 'num' | 'color' | 'points' | 'other' */
export function kindOf(v) {
  if (typeof v === 'number') return Number.isFinite(v) ? 'num' : 'other';
  if (typeof v === 'string' && isHex(v)) return 'color';
  if (Array.isArray(v) && v.length && v.every((p) => Array.isArray(p) && p.length >= 2 && Number.isFinite(p[0]) && Number.isFinite(p[1]))) return 'points';
  return 'other';
}

const labCache = new Map();
function toLab(hex) {
  let v = labCache.get(hex);
  if (!v) {
    v = linearToOklab(srgbToLinearRgb(hexToRgb(hex)));
    if (labCache.size > 512) labCache.clear();
    labCache.set(hex, v);
  }
  return v;
}

function mixColor(a, b, f) {
  const A = toLab(a);
  const B = toLab(b);
  const lab = [A[0] + (B[0] - A[0]) * f, A[1] + (B[1] - A[1]) * f, A[2] + (B[2] - A[2]) * f];
  const rgb = linearToSrgbRgb(oklabToLinear(lab)).map(clamp01);
  return rgbToHex(rgb);
}

/** Resample a polyline to n points, evenly in index space (keeps curve points sorted by x). */
function resample(pts, n) {
  if (pts.length === n) return pts;
  const out = [];
  for (let j = 0; j < n; j++) {
    const p = (j / (n - 1)) * (pts.length - 1);
    const i = Math.min(pts.length - 2, Math.floor(p));
    const f = p - i;
    out.push([pts[i][0] + (pts[i + 1][0] - pts[i][0]) * f, pts[i][1] + (pts[i + 1][1] - pts[i][1]) * f]);
  }
  return out;
}

function mixPoints(a, b, f) {
  const n = Math.max(a.length, b.length);
  const A = resample(a, n);
  const B = resample(b, n);
  return A.map((p, i) => [p[0] + (B[i][0] - p[0]) * f, p[1] + (B[i][1] - p[1]) * f]);
}

/** Interpolate two values of the same kind. f may leave 0..1 (overshoot eases). */
export function mix(a, b, f) {
  const ka = kindOf(a);
  if (ka !== kindOf(b)) return f < 1 ? a : b;
  switch (ka) {
    case 'num':
      return a + (b - a) * f;
    case 'color':
      return mixColor(a, b, Math.max(-0.5, Math.min(1.5, f)));
    case 'points':
      return mixPoints(a, b, f);
    default:
      return f < 1 ? a : b;
  }
}

// ---------------------------------------------------------------- tracks

/** Value of a track at loop time t (0..1), or undefined for an empty track. */
export function trackValue(tr, t) {
  if (tr.mode === 'audio') {
    const a = tr.audio;
    return a ? mix(a.from, a.to, audioLevels[a.band] || 0) : undefined;
  }
  if (tr.mode === 'wave') {
    const w = tr.wave;
    if (!w) return undefined;
    const cycles = Math.max(1, Math.round(w.cycles || 1));
    const k = waveShape(w.shape, t * cycles + (w.phase || 0), cycles, pathSeed(tr.path) + (w.seed || 0));
    return mix(w.from, w.to, k);
  }
  const keys = tr.keys;
  if (!keys || !keys.length) return undefined;
  if (keys.length === 1) return keys[0].v;
  const n = keys.length;
  const first = keys[0];
  const last = keys[n - 1];
  let a;
  let b;
  let ta;
  let tb;
  if (t < first.t || t >= last.t) {
    if (tr.loop === false) return t < first.t ? first.v : last.v;
    // Wrap from the last key back to the first one across the loop point.
    a = last;
    b = first;
    ta = last.t;
    tb = first.t + 1;
    if (t < first.t) t += 1;
  } else {
    let i = 0;
    while (i < n - 2 && t >= keys[i + 1].t) i++;
    a = keys[i];
    b = keys[i + 1];
    ta = a.t;
    tb = b.t;
  }
  const span = tb - ta;
  const f = span <= 1e-6 ? 1 : ease(a.ease, (t - ta) / span);
  return mix(a.v, b.v, f);
}

const TOP_BLOCKED = new Set(['tracks', 'anim', 'canvas', 'output', 'name', 'version', 'preset', 'palette']);

/** Whether a document path may carry a track. */
export function keyablePath(path) {
  if (typeof path !== 'string' || !/^[A-Za-z0-9_.]+$/.test(path)) return false;
  return !TOP_BLOCKED.has(path.split('.')[0]);
}

function getIn(obj, keys) {
  let o = obj;
  for (const k of keys) {
    if (o == null) return undefined;
    o = o[k];
  }
  return o;
}

function near(a, b) {
  if (typeof a === 'number' && typeof b === 'number') return Math.abs(a - b) <= 1e-4 * Math.max(1, Math.abs(a), Math.abs(b));
  if (Array.isArray(a) && Array.isArray(b)) return a.length === b.length && a.every((x, i) => near(x, b[i]));
  return a === b;
}

/** Whether a keyframe track ends somewhere else than it starts, so repeating it would jump. */
export function trackJumps(tr) {
  if (tr.mode === 'audio' || tr.mode === 'wave' || !tr.keys || tr.keys.length < 2) return false;
  return !near(trackValue(tr, 0), trackValue(tr, 1 - 1e-6));
}

/** Loop time for keyframes on the given pass: every other pass runs backward ("back and forth"). */
export function bounceTime(t, pass) {
  return pass % 2 === 1 ? Math.min(1 - 1e-6, Math.max(0, 1 - t)) : t;
}

/**
 * The state as it looks at loop time t. Returns the same object when nothing is animated;
 * otherwise a copy that shares every branch no track touches. `pass` counts the loops played so
 * far: keyframes that don't end where they start play backward on odd passes, so nothing jumps.
 */
export function animate(state, t, pass = 0) {
  const tracks = state.tracks;
  if (!tracks || !tracks.length) return state;
  const out = { ...state };
  const copied = new Set();
  const bounce = pass % 2 === 1 && state.anim?.keyBounce !== false;
  for (const tr of tracks) {
    if (tr.on === false) continue;
    const keys = tr.path.split('.');
    const current = getIn(state, keys);
    if (current === undefined) continue;
    const v = trackValue(tr, bounce && trackJumps(tr) ? bounceTime(t, pass) : t);
    if (v === undefined || kindOf(v) !== kindOf(current)) continue;
    let node = out;
    let prefix = '';
    for (let i = 0; i < keys.length - 1; i++) {
      prefix += `${keys[i]}.`;
      const child = node[keys[i]];
      if (!copied.has(prefix)) {
        node[keys[i]] = Array.isArray(child) ? child.slice() : { ...child };
        copied.add(prefix);
      }
      node = node[keys[i]];
    }
    node[keys[keys.length - 1]] = v;
  }
  return out;
}

/**
 * Time for the built-in (procedural) motion with pacing applied: "ebb & flow" slows the motion
 * down and speeds it up `paceCycles` times per loop. The mapping keeps the loop seamless.
 */
export function pacedTime(state, t) {
  const a = Math.min(1, Math.max(0, state.anim?.pace || 0));
  if (!a) return t;
  const n = Math.max(1, Math.round(state.anim.paceCycles || 1));
  const f = t - (a * Math.sin(TAU * n * t)) / (TAU * n);
  return ((f % 1) + 1) % 1;
}

// ---------------------------------------------------------------- validation & editing helpers

function cleanValue(v) {
  const k = kindOf(v);
  if (k === 'num' || k === 'color') return v;
  if (k === 'points') return v.slice(0, 16).map((p) => [p[0], p[1]]);
  return undefined;
}

/** Validate one track from any source (presets, imports, share links). Returns null if unusable. */
export function normalizeTrack(tr) {
  if (!tr || typeof tr !== 'object' || !keyablePath(tr.path)) return null;
  const out = {
    path: tr.path,
    mode: tr.mode === 'wave' || tr.mode === 'audio' ? tr.mode : 'keys',
    on: tr.on !== false,
    loop: tr.loop !== false,
    label: typeof tr.label === 'string' ? tr.label.slice(0, 60) : '',
    keys: [],
  };
  for (const k of ['min', 'max', 'step']) if (Number.isFinite(tr[k])) out[k] = tr[k];
  if (typeof tr.unit === 'string') out.unit = tr.unit.slice(0, 8);
  if (Array.isArray(tr.keys)) {
    // Every key of a track holds the same kind of value (the kind of the first valid key).
    const valid = tr.keys.filter((k) => k && Number.isFinite(k.t) && cleanValue(k.v) !== undefined);
    const kind = valid.length ? kindOf(valid[0].v) : null;
    out.keys = valid
      .filter((k) => kindOf(k.v) === kind)
      .slice(0, MAX_KEYS)
      .map((k) => ({ t: clamp01(k.t), v: cleanValue(k.v), ease: EASE_FN[k.ease] ? k.ease : 'smooth' }))
      .sort((a, b) => a.t - b.t);
  }
  if (tr.wave && typeof tr.wave === 'object') {
    const w = tr.wave;
    const from = cleanValue(w.from);
    const to = cleanValue(w.to);
    if (from !== undefined && to !== undefined && kindOf(from) === kindOf(to) && ['num', 'color'].includes(kindOf(from))) {
      out.wave = {
        shape: WAVES.some((x) => x.id === w.shape) ? w.shape : 'sine',
        from,
        to,
        cycles: Math.max(1, Math.min(16, Math.round(w.cycles || 1))),
        phase: Number.isFinite(w.phase) ? frac(w.phase) : 0,
      };
    }
  }
  if (tr.audio && typeof tr.audio === 'object') {
    const a = tr.audio;
    const from = cleanValue(a.from);
    const to = cleanValue(a.to);
    if (from !== undefined && to !== undefined && kindOf(from) === kindOf(to) && ['num', 'color'].includes(kindOf(from))) {
      out.audio = { band: AUDIO_BANDS.some((b) => b.id === a.band) ? a.band : 'bass', from, to };
    }
  }
  if (out.mode === 'wave' && !out.wave) out.mode = 'keys';
  if (out.mode === 'audio' && !out.audio) out.mode = 'keys';
  if (out.mode === 'keys' && !out.keys.length && !out.wave && !out.audio) return null;
  return out;
}

export function normalizeTracks(list) {
  if (!Array.isArray(list)) return [];
  const seen = new Set();
  const out = [];
  for (const tr of list) {
    const n = normalizeTrack(tr);
    if (!n || seen.has(n.path)) continue;
    seen.add(n.path);
    out.push(n);
    if (out.length >= MAX_TRACKS) break;
  }
  return out;
}

/**
 * Keep tracks attached to the right items after a list changes (objects, gradient stops, pattern
 * layers). `map(oldIndex)` returns the new index, or -1 when the item was removed.
 */
export function remapTracks(state, listPath, map) {
  if (!state.tracks?.length) return;
  const prefix = `${listPath}.`;
  const next = [];
  for (const tr of state.tracks) {
    if (!tr.path.startsWith(prefix)) {
      next.push(tr);
      continue;
    }
    const rest = tr.path.slice(prefix.length);
    const dot = rest.indexOf('.');
    const idx = parseInt(dot < 0 ? rest : rest.slice(0, dot), 10);
    if (!Number.isFinite(idx)) {
      next.push(tr);
      continue;
    }
    const ni = map(idx);
    if (ni < 0) continue;
    next.push({ ...tr, path: `${prefix}${ni}${dot < 0 ? '' : rest.slice(dot)}` });
  }
  state.tracks = next;
}

/** Copy the tracks of list item `from` onto item `to` (used when duplicating). */
export function copyTracks(state, listPath, from, to) {
  if (!state.tracks?.length) return;
  const prefix = `${listPath}.${from}.`;
  const copies = state.tracks
    .filter((tr) => tr.path.startsWith(prefix))
    .map((tr) => ({ ...JSON.parse(JSON.stringify(tr)), path: `${listPath}.${to}.${tr.path.slice(prefix.length)}` }));
  state.tracks.push(...copies);
}

/** Every key time used by any track (for the timeline ticks). */
export function keyTimes(state) {
  const set = new Set();
  for (const tr of state.tracks || []) if (tr.mode === 'keys' && tr.on !== false) tr.keys.forEach((k) => set.add(Math.round(k.t * 1e4) / 1e4));
  return [...set].sort((a, b) => a - b);
}
