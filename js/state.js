// Document state: defaults, merging, a small store with undo/redo, and share-link encoding.

export const STATE_VERSION = 1;

export function defaultState() {
  return {
    version: STATE_VERSION,
    name: 'Untitled',
    canvas: { preset: 'fhd', width: 1920, height: 1080 },
    gradient: {
      space: 'oklab',
      easing: 'linear',
      stops: [
        { pos: 0, color: '#0b0620', x: 0.12, y: 0.18 },
        { pos: 0.34, color: '#3a1c8c', x: 0.82, y: 0.2 },
        { pos: 0.66, color: '#ff5e8a', x: 0.28, y: 0.82 },
        { pos: 1, color: '#ffd7a8', x: 0.86, y: 0.84 },
      ],
    },
    shape: {
      mode: 'curves',
      angle: 0,
      cx: 0.5,
      cy: 0.5,
      zoom: 1,
      twist: 1.5,
      combine: 'average',
      balance: 0.5,
      curveX: [[0, 0], [0.55, 0.75], [1, 1]],
      curveY: [[0, 0.1], [0.45, 0.9], [1, 0.35]],
      tone: [[0, 0], [1, 1]],
      wrap: 'mirror',
      repeat: 1,
      offset: 0,
      bands: 0,
      feather: 0.35,
      meshSoftness: 1.6,
      noiseScale: 1.6,
      noiseDetail: 4,
    },
    distort: {
      warp: 0.32,
      warpScale: 1.2,
      warpDetail: 3,
      liquid: 0.12,
      flow: 0.35,
      swirl: 0,
      swirlRadius: 0.45,
      waves: 0,
      wavesFreq: 3,
      wavesAngle: 0,
      ripple: 0,
      rippleFreq: 6,
      glass: 0,
      glassCount: 24,
      glassAngle: 0,
      glassLight: 0.25,
      kaleido: 0,
      kaleidoAngle: 0,
      pixelate: 0,
      seed: 7,
    },
    effects: {
      grain: 0.14,
      grainSize: 1,
      grainMono: true,
      grainBlend: 'overlay',
      grainAnimated: true,
      glitter: 0,
      glitterScale: 36,
      glitterSize: 1.4,
      glitterRays: 0.6,
      glitterTint: 0.35,
      glitterBrightness: 1,
      soft: 0,
      glow: 0.15,
      glowThreshold: 0.55,
      glowRadius: 0.5,
      chroma: 0,
      vignette: 0.2,
      vignetteSoft: 0.6,
      dither: 0,
      ditherScale: 2,
    },
    pattern: {
      type: 'none',
      scale: 24,
      width: 0.3,
      opacity: 0.25,
      rotation: 0,
      blend: 'overlay',
      color: '#ffffff',
    },
    adjust: {
      exposure: 0,
      contrast: 1,
      brightness: 0,
      saturation: 1,
      hue: 0,
      temperature: 0,
    },
    anim: {
      duration: 12,
      cycle: 0,
      rotate: 0,
      evolve: 1,
      drift: 0.25,
      meshMotion: 0.2,
      wavesSpeed: 1,
      rippleSpeed: 1,
      twinkle: 2,
      hueCycle: 0,
    },
  };
}

export const clone = (v) => (typeof structuredClone === 'function' ? structuredClone(v) : JSON.parse(JSON.stringify(v)));

const isObj = (v) => v && typeof v === 'object' && !Array.isArray(v);

/** Deep-merge `patch` onto `base` (arrays replace). Unknown keys are dropped. */
export function mergeInto(base, patch) {
  if (!isObj(patch)) return base;
  for (const key of Object.keys(base)) {
    if (!(key in patch)) continue;
    const pv = patch[key];
    if (isObj(base[key]) && isObj(pv)) mergeInto(base[key], pv);
    else if (Array.isArray(base[key]) && Array.isArray(pv)) base[key] = clone(pv);
    else if (typeof pv === typeof base[key]) base[key] = pv;
  }
  return base;
}

/** Build a complete, valid state from any partial object (presets, imports, share links). */
export function hydrate(partial) {
  const s = mergeInto(defaultState(), partial || {});
  const stops = (s.gradient.stops || []).filter((st) => st && typeof st.color === 'string').slice(0, 16);
  s.gradient.stops = stops.length >= 2 ? stops : defaultState().gradient.stops;
  s.gradient.stops.forEach((st, i, arr) => {
    st.pos = Number.isFinite(st.pos) ? Math.min(1, Math.max(0, st.pos)) : i / (arr.length - 1);
    st.x = Number.isFinite(st.x) ? st.x : 0.2 + 0.6 * ((i * 0.618) % 1);
    st.y = Number.isFinite(st.y) ? st.y : 0.2 + 0.6 * ((i * 0.382 + 0.3) % 1);
  });
  s.canvas.width = Math.max(16, Math.min(8192, Math.round(s.canvas.width)));
  s.canvas.height = Math.max(16, Math.min(8192, Math.round(s.canvas.height)));
  return s;
}

export function getPath(obj, path) {
  return path.split('.').reduce((o, k) => (o == null ? o : o[k]), obj);
}

export function setPath(obj, path, value) {
  const keys = path.split('.');
  const last = keys.pop();
  const target = keys.reduce((o, k) => o[k], obj);
  target[last] = value;
}

/**
 * Store: holds the current state, notifies listeners and keeps an undo history.
 * `set` mutates live (for smooth dragging); `commit` snapshots into history.
 */
export class Store {
  constructor(initial) {
    this.state = hydrate(initial);
    this.listeners = new Set();
    this.past = [];
    this.future = [];
    this.lastSnapshot = JSON.stringify(this.state);
    this.commitTimer = null;
  }

  subscribe(fn) {
    this.listeners.add(fn);
    return () => this.listeners.delete(fn);
  }

  emit(info) {
    for (const fn of this.listeners) fn(this.state, info);
  }

  /** Update one path. `commit` = true stores an undo step (debounced). */
  set(path, value, { commit = true } = {}) {
    setPath(this.state, path, value);
    this.emit({ path });
    if (commit) this.scheduleCommit();
  }

  /** Apply a mutation function to the state. */
  update(fn, { commit = true, path = '*' } = {}) {
    fn(this.state);
    this.emit({ path });
    if (commit) this.scheduleCommit();
  }

  /** Replace the whole document (preset, import, undo). */
  replace(next, { commit = true } = {}) {
    this.state = hydrate(next);
    this.emit({ path: '*' });
    if (commit) this.commit();
  }

  scheduleCommit() {
    clearTimeout(this.commitTimer);
    this.commitTimer = setTimeout(() => this.commit(), 350);
  }

  commit() {
    clearTimeout(this.commitTimer);
    const snap = JSON.stringify(this.state);
    if (snap === this.lastSnapshot) return;
    this.past.push(this.lastSnapshot);
    if (this.past.length > 120) this.past.shift();
    this.future = [];
    this.lastSnapshot = snap;
    this.emit({ path: '#history' });
  }

  undo() {
    this.commit();
    if (!this.past.length) return;
    this.future.push(this.lastSnapshot);
    this.lastSnapshot = this.past.pop();
    this.state = hydrate(JSON.parse(this.lastSnapshot));
    this.emit({ path: '*' });
  }

  redo() {
    if (!this.future.length) return;
    this.past.push(this.lastSnapshot);
    this.lastSnapshot = this.future.pop();
    this.state = hydrate(JSON.parse(this.lastSnapshot));
    this.emit({ path: '*' });
  }

  get canUndo() {
    return this.past.length > 0 || JSON.stringify(this.state) !== this.lastSnapshot;
  }

  get canRedo() {
    return this.future.length > 0;
  }
}

// ---------------------------------------------------------------------------
// Share links: #s=<base64url(deflate(json))>, with an uncompressed fallback (#j=).

const b64url = (bytes) => {
  let bin = '';
  for (let i = 0; i < bytes.length; i++) bin += String.fromCharCode(bytes[i]);
  return btoa(bin).replace(/\+/g, '-').replace(/\//g, '_').replace(/=+$/, '');
};

const fromB64url = (str) => {
  const bin = atob(str.replace(/-/g, '+').replace(/_/g, '/'));
  const out = new Uint8Array(bin.length);
  for (let i = 0; i < bin.length; i++) out[i] = bin.charCodeAt(i);
  return out;
};

async function pipe(bytes, stream) {
  const res = new Response(new Blob([bytes]).stream().pipeThrough(stream));
  return new Uint8Array(await res.arrayBuffer());
}

export async function encodeShare(state) {
  const json = new TextEncoder().encode(JSON.stringify(state));
  if (typeof CompressionStream === 'function') {
    try {
      return 's=' + b64url(await pipe(json, new CompressionStream('deflate-raw')));
    } catch {
      /* fall through */
    }
  }
  return 'j=' + b64url(json);
}

export async function decodeShare(hash) {
  const h = hash.replace(/^#/, '');
  if (h.startsWith('s=') && typeof DecompressionStream === 'function') {
    const bytes = await pipe(fromB64url(h.slice(2)), new DecompressionStream('deflate-raw'));
    return JSON.parse(new TextDecoder().decode(bytes));
  }
  if (h.startsWith('j=')) return JSON.parse(new TextDecoder().decode(fromB64url(h.slice(2))));
  return null;
}
