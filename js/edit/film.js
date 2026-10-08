// Edit: film. Camera log profiles (decoded to light and toned for the screen), film stocks (our own
// emulations: how each stock separates colors, its curve, its tints and its saturation), and LUTs
// you bring yourself (.cube files, kept in this browser).

/** Camera profiles: how the camera wrote its picture. Standard pictures need nothing done. */
export const CAMERAS = [
  { value: 'rec709', label: 'Standard (no log)' },
  { value: 'applelog', label: 'Apple Log (iPhone)' },
  { value: 'slog3', label: 'Sony S-Log3' },
  { value: 'vlog', label: 'Panasonic V-Log' },
  { value: 'clog3', label: 'Canon C-Log3' },
  { value: 'logc3', label: 'ARRI LogC3' },
  { value: 'flog', label: 'Fujifilm F-Log' },
  { value: 'dlog', label: 'DJI D-Log' },
];
export const CAMERA_IDS = { rec709: 0, applelog: 1, slog3: 2, vlog: 3, clog3: 4, logc3: 5, flog: 6, dlog: 7 };

const I = [1, 0, 0, 0, 1, 0, 0, 0, 1];
/**
 * Film stocks. xt: color crosstalk (rows: out r, g, b); gamma and lift/gain per channel; contrast
 * (an S-curve, negative flattens); tints added to the shadows and highlights; saturation overall,
 * in the shadows and in the highlights; mono: channel weights for black and white.
 */
export const STOCKS = [
  { id: 'portrait400', name: 'Portrait 400', group: 'Color negative', xt: [1.02, -0.01, -0.01, -0.01, 1.02, -0.01, 0, -0.03, 1.03], gamma: [0.97, 1, 1.03], contrast: 0.12, lift: [0.035, 0.03, 0.028], gain: [1, 0.975, 0.93], sh: [0.01, 0.004, -0.004], hi: [0.02, 0.008, -0.012], sat: 0.9, satLo: 0.85, satHi: 0.92 },
  { id: 'gold200', name: 'Gold 200', group: 'Color negative', xt: [1.05, -0.03, -0.02, -0.02, 1.04, -0.02, -0.02, -0.04, 1.06], gamma: [0.95, 0.99, 1.08], contrast: 0.28, lift: [0.025, 0.02, 0.008], gain: [1.02, 0.98, 0.85], sh: [0.012, 0.006, -0.01], hi: [0.035, 0.02, -0.03], sat: 1.12, satLo: 0.95, satHi: 1.05 },
  { id: 'vivid100', name: 'Vivid 100', group: 'Color negative', xt: [1.1, -0.06, -0.04, -0.04, 1.08, -0.04, -0.03, -0.07, 1.1], gamma: [1, 1, 1], contrast: 0.34, lift: [0.012, 0.012, 0.016], gain: [1, 0.99, 0.98], sh: [0, 0, 0.008], hi: [0.01, 0.005, -0.005], sat: 1.3, satLo: 1.05, satHi: 1.1 },
  { id: 'green400', name: 'Green 400', group: 'Color negative', xt: [1.02, -0.02, 0, -0.03, 1.06, -0.03, 0, -0.05, 1.05], gamma: [1.02, 0.98, 1], contrast: 0.22, lift: [0.02, 0.032, 0.026], gain: [0.97, 1, 0.96], sh: [-0.01, 0.014, 0.004], hi: [0.016, 0.004, 0.004], sat: 1.04, satLo: 0.9, satHi: 1 },
  { id: 'instant', name: 'Instant', group: 'Color negative', xt: [1, 0, 0, 0, 1, 0, 0.02, -0.02, 1], gamma: [1, 1.02, 1.05], contrast: 0.08, lift: [0.07, 0.065, 0.075], gain: [0.96, 0.94, 0.88], sh: [-0.01, 0.01, 0.02], hi: [0.03, 0.02, -0.01], sat: 0.85, satLo: 0.8, satHi: 0.9 },
  { id: 'cinema500t', name: 'Cinema 500T', group: 'Cinema', xt: [1.03, -0.02, -0.01, -0.02, 1.03, -0.01, -0.02, -0.02, 1.04], gamma: [1.02, 1, 0.98], contrast: 0.24, lift: [0.016, 0.022, 0.032], gain: [1, 0.98, 0.94], sh: [-0.018, 0.006, 0.028], hi: [0.03, 0.012, -0.02], sat: 0.98, satLo: 0.9, satHi: 0.95 },
  { id: 'cinema250d', name: 'Cinema 250D', group: 'Cinema', xt: [1.02, -0.01, -0.01, -0.01, 1.02, -0.01, -0.01, -0.02, 1.03], gamma: [1, 1, 1], contrast: 0.16, lift: [0.018, 0.018, 0.02], gain: [1, 0.985, 0.96], sh: [-0.004, 0.002, 0.008], hi: [0.012, 0.006, -0.006], sat: 0.95, satLo: 0.9, satHi: 0.95 },
  { id: 'tealnights', name: 'Teal Nights', group: 'Cinema', xt: [1.04, -0.02, -0.02, -0.03, 1.04, -0.01, -0.02, -0.01, 1.03], gamma: [1, 0.99, 0.97], contrast: 0.3, lift: [0.01, 0.026, 0.034], gain: [1.02, 0.97, 0.9], sh: [-0.03, 0.012, 0.03], hi: [0.04, 0.012, -0.03], sat: 1.05, satLo: 1, satHi: 0.95 },
  { id: 'bleach', name: 'Bleach Bypass', group: 'Cinema', xt: I, gamma: [1, 1, 1], contrast: 0.55, lift: [0.01, 0.01, 0.012], gain: [0.98, 0.98, 0.98], sh: [0, 0, 0.004], hi: [0, 0, 0], sat: 0.45, satLo: 0.6, satHi: 0.5 },
  { id: 'slide50', name: 'Slide 50', group: 'Slide', xt: [1.14, -0.09, -0.05, -0.06, 1.13, -0.07, -0.04, -0.1, 1.14], gamma: [1.02, 1, 0.98], contrast: 0.48, lift: [0, 0, 0.006], gain: [1, 1, 1], sh: [0, -0.004, 0.01], hi: [0.008, 0.006, -0.004], sat: 1.42, satLo: 1.15, satHi: 1.1 },
  { id: 'chrome64', name: 'Chrome 64', group: 'Slide', xt: [1.1, -0.06, -0.04, -0.03, 1.06, -0.03, -0.02, -0.06, 1.08], gamma: [0.96, 1, 1.02], contrast: 0.42, lift: [0.012, 0.008, 0.004], gain: [1.02, 0.99, 0.95], sh: [0.012, 0.004, -0.004], hi: [0.012, 0.008, -0.01], sat: 1.2, satLo: 1, satHi: 1.05 },
  { id: 'mutedchrome', name: 'Muted Chrome', group: 'Slide', xt: [1.03, -0.02, -0.01, -0.04, 1.06, -0.02, -0.02, -0.03, 1.05], gamma: [1, 1, 1], contrast: 0.36, lift: [0.016, 0.018, 0.022], gain: [0.99, 0.98, 0.96], sh: [-0.006, 0, 0.012], hi: [0.01, 0.008, -0.002], sat: 0.75, satLo: 0.7, satHi: 0.8 },
  { id: 'cross', name: 'Cross Process', group: 'Creative', xt: [1.06, -0.04, -0.02, -0.02, 1.08, -0.06, 0, -0.06, 1.06], gamma: [0.9, 0.98, 1.25], contrast: 0.42, lift: [0.01, 0.02, 0.06], gain: [1.02, 1.02, 0.86], sh: [-0.02, 0, 0.05], hi: [0.04, 0.06, -0.08], sat: 1.28, satLo: 1.1, satHi: 1.1 },
  { id: 'expired98', name: 'Expired 98', group: 'Creative', xt: [1, 0.02, -0.02, 0.01, 0.98, 0.01, 0.02, 0.02, 0.96], gamma: [0.98, 1, 1.06], contrast: -0.08, lift: [0.08, 0.06, 0.075], gain: [0.96, 0.92, 0.84], sh: [0.018, -0.004, 0.02], hi: [0.03, 0.022, -0.03], sat: 0.8, satLo: 0.75, satHi: 0.85 },
  { id: 'mono400', name: 'Mono 400', group: 'Black & white', mono: [0.3, 0.59, 0.11], gamma: [1, 1, 1], contrast: 0.42, lift: [0.02, 0.02, 0.02], gain: [0.98, 0.98, 0.98], sh: [0, 0, 0], hi: [0, 0, 0], sat: 0, satLo: 0, satHi: 0 },
  { id: 'mono100', name: 'Mono 100', group: 'Black & white', mono: [0.25, 0.6, 0.15], gamma: [1, 1, 1], contrast: 0.24, lift: [0.03, 0.03, 0.03], gain: [0.99, 0.99, 0.99], sh: [0, 0, 0], hi: [0, 0, 0], sat: 0, satLo: 0, satHi: 0 },
  { id: 'mono3200', name: 'Mono 3200', group: 'Black & white', mono: [0.42, 0.48, 0.1], gamma: [1, 1, 1], contrast: 0.62, lift: [0.055, 0.055, 0.055], gain: [0.97, 0.97, 0.97], sh: [0, 0, 0], hi: [0, 0, 0], sat: 0, satLo: 0, satHi: 0 },
  { id: 'sepia', name: 'Sepia Print', group: 'Black & white', mono: [0.3, 0.59, 0.11], gamma: [1, 1, 1], contrast: 0.3, lift: [0.05, 0.035, 0.02], gain: [0.98, 0.93, 0.82], sh: [0.02, 0.006, -0.012], hi: [0.03, 0.016, -0.02], sat: 0, satLo: 0, satHi: 0 },
];
export const stockById = (id) => STOCKS.find((s) => s.id === id) || null;

/** One-click film profiles: a stock with the grain, halation, bloom and projector that go with it. */
export const PROFILES = [
  { id: 'cine35', name: '35mm cinema', short: 'Tungsten stock, soft halation', hint: 'A night-balanced cinema stock: fine grain, red halation around lights, highlights that roll off',
    film: { stock: 'cinema500t', grain: 0.22, grainSize: 1, grainRough: 0.4, grainColor: 0.2, halation: 0.5, halRadius: 0.5, bloom: 0.25, breath: 0.15, weave: 0.15, compression: 0.6, vignette: 0.2 } },
  { id: 'cine16', name: '16mm', short: 'Daylight, bigger grain', hint: 'A daylight stock on the smaller gauge: more grain, a little weave and breath',
    film: { stock: 'cinema250d', grain: 0.4, grainSize: 1.6, grainRough: 0.5, grainColor: 0.3, halation: 0.4, halRadius: 0.5, bloom: 0.15, breath: 0.3, weave: 0.35, damage: 0.1, compression: 0.5, vignette: 0.3 } },
  { id: 'super8', name: 'Super 8', short: 'Home movie, warm and weaving', hint: 'Warm home-movie film: coarse grain, gate weave, flicker, dust and dark corners',
    film: { stock: 'gold200', grain: 0.55, grainSize: 2.2, grainRough: 0.6, grainColor: 0.4, halation: 0.45, halRadius: 0.6, bloom: 0.2, breath: 0.5, weave: 0.6, damage: 0.35, compression: 0.4, vignette: 0.45 } },
  { id: 'portrait', name: 'Portrait', short: 'Soft skin, gentle grain', hint: 'A portrait negative: kind to skin, soft contrast, a whisper of grain',
    film: { stock: 'portrait400', grain: 0.18, grainSize: 1, grainRough: 0.35, grainColor: 0.2, halation: 0.25, halRadius: 0.5, bloom: 0.2, compression: 0.5, vignette: 0.1 } },
  { id: 'night', name: 'Night city', short: 'Teal shadows, glowing lights', hint: 'Teal nights with lights that glow and halate',
    film: { stock: 'tealnights', grain: 0.3, grainSize: 1.2, grainRough: 0.45, grainColor: 0.25, halation: 0.7, halRadius: 0.6, bloom: 0.4, compression: 0.4, vignette: 0.25 } },
  { id: 'slide', name: 'Slide', short: 'Rich color, deep blacks', hint: 'Reversal film: rich color, deep contrast and fine grain',
    film: { stock: 'chrome64', grain: 0.15, grainSize: 0.8, grainRough: 0.4, halation: 0.2, halRadius: 0.4, compression: 0.2, vignette: 0.15 } },
  { id: 'expired', name: 'Expired', short: 'Faded, shifted, dusty', hint: 'Film long past its date: shifted colors, colored grain, a little dust',
    film: { stock: 'expired98', grain: 0.45, grainSize: 1.6, grainRough: 0.5, grainColor: 0.5, halation: 0.3, halRadius: 0.5, bloom: 0.2, damage: 0.25, compression: 0.5, vignette: 0.35 } },
  { id: 'noir', name: 'Noir', short: 'Black and white, gritty', hint: 'Fast black-and-white film: gritty grain and dark corners',
    film: { stock: 'mono400', grain: 0.4, grainSize: 1.4, grainRough: 0.6, bloom: 0.2, compression: 0.3, vignette: 0.4 } },
];

// ---------------------------------------------------------------- LUTs (.cube)

/**
 * Parse a .cube file: a 3D LUT (LUT_3D_SIZE) or a 1D one (LUT_1D_SIZE, turned into a 3D table).
 * Returns { size, data: Float32Array(size³ × 4), title } with red changing fastest.
 */
export function parseCube(text) {
  let size3 = 0;
  let size1 = 0;
  let title = '';
  let min = [0, 0, 0];
  let max = [1, 1, 1];
  const vals = [];
  for (const raw of text.split(/\r?\n/)) {
    const line = raw.trim();
    if (!line || line[0] === '#') continue;
    const up = line.toUpperCase();
    if (up.startsWith('TITLE')) title = line.replace(/^TITLE\s*/i, '').replace(/^"|"$/g, '');
    else if (up.startsWith('LUT_3D_SIZE')) size3 = parseInt(line.split(/\s+/)[1], 10);
    else if (up.startsWith('LUT_1D_SIZE')) size1 = parseInt(line.split(/\s+/)[1], 10);
    else if (up.startsWith('DOMAIN_MIN')) min = line.split(/\s+/).slice(1, 4).map(Number);
    else if (up.startsWith('DOMAIN_MAX')) max = line.split(/\s+/).slice(1, 4).map(Number);
    else if (/^[-+.\d]/.test(line)) {
      const p = line.split(/\s+/);
      if (p.length >= 3) vals.push(+p[0], +p[1], +p[2]);
    }
  }
  if (size3 >= 2) {
    if (size3 > 128) throw new Error('This LUT is too big (more than 128 points a side).');
    const n = size3 * size3 * size3;
    if (vals.length < n * 3) throw new Error('This .cube file is cut short.');
    const data = new Float32Array(n * 4);
    for (let i = 0; i < n; i++) {
      data[i * 4] = vals[i * 3];
      data[i * 4 + 1] = vals[i * 3 + 1];
      data[i * 4 + 2] = vals[i * 3 + 2];
      data[i * 4 + 3] = 1;
    }
    return { size: size3, data, title, domain: [min, max] };
  }
  if (size1 >= 2) {
    if (vals.length < size1 * 3) throw new Error('This .cube file is cut short.');
    const s = 33;
    const data = new Float32Array(s * s * s * 4);
    const at = (t, k) => {
      const x = Math.min(1, Math.max(0, t)) * (size1 - 1);
      const i0 = Math.floor(x);
      const i1 = Math.min(size1 - 1, i0 + 1);
      const f = x - i0;
      return vals[i0 * 3 + k] * (1 - f) + vals[i1 * 3 + k] * f;
    };
    let o = 0;
    for (let b = 0; b < s; b++) for (let g = 0; g < s; g++) for (let r = 0; r < s; r++) {
      data[o++] = at(r / (s - 1), 0);
      data[o++] = at(g / (s - 1), 1);
      data[o++] = at(b / (s - 1), 2);
      data[o++] = 1;
    }
    return { size: s, data, title, domain: [min, max] };
  }
  throw new Error('That is not a .cube LUT (no LUT_3D_SIZE or LUT_1D_SIZE).');
}

// Your LUTs are kept in this browser (IndexedDB): the file's text, by id; the list in localStorage.
const DB = 'hueloop-edit';
const STORE = 'luts';
const LIST_KEY = 'hueloop:edit:luts';
function db() {
  return new Promise((resolve, reject) => {
    const r = indexedDB.open(DB, 1);
    r.onupgradeneeded = () => r.result.createObjectStore(STORE);
    r.onsuccess = () => resolve(r.result);
    r.onerror = () => reject(r.error);
  });
}
async function idb(mode, fn) {
  const d = await db();
  return new Promise((resolve, reject) => {
    const tx = d.transaction(STORE, mode);
    const req = fn(tx.objectStore(STORE));
    tx.oncomplete = () => resolve(req?.result);
    tx.onerror = () => reject(tx.error);
  });
}
export function lutList() {
  try {
    const v = JSON.parse(localStorage.getItem(LIST_KEY) || '[]');
    return Array.isArray(v) ? v.filter((x) => x && typeof x.id === 'string') : [];
  } catch {
    return [];
  }
}
function saveList(list) {
  try {
    localStorage.setItem(LIST_KEY, JSON.stringify(list));
  } catch {
    /* storage unavailable */
  }
}
const cache = new Map();
/** Add a .cube file; resolves to its entry { id, name, size }. */
export async function addLut(file) {
  if (file.size > 12 * 1024 * 1024) throw new Error(`${file.name} is over 12 MB`);
  const text = await file.text();
  const lut = parseCube(text);
  const id = `lut-${Date.now().toString(36)}-${Math.random().toString(36).slice(2, 6)}`;
  const name = (lut.title || file.name.replace(/\.cube$/i, '')).slice(0, 40);
  try {
    await idb('readwrite', (s) => s.put(text, id));
  } catch {
    /* not kept (private window): it still works until the page closes */
  }
  cache.set(id, lut);
  const entry = { id, name, size: lut.size };
  saveList([entry, ...lutList()].slice(0, 40));
  return entry;
}
export async function removeLut(id) {
  cache.delete(id);
  saveList(lutList().filter((x) => x.id !== id));
  try {
    await idb('readwrite', (s) => s.delete(id));
  } catch {
    /* nothing to remove */
  }
}
/** A LUT by id, read back from this browser if needed; null when it is gone. */
export async function getLut(id) {
  if (!id) return null;
  if (cache.has(id)) return cache.get(id);
  try {
    const text = await idb('readonly', (s) => s.get(id));
    if (!text) return null;
    const lut = parseCube(text);
    cache.set(id, lut);
    return lut;
  } catch {
    return null;
  }
}
export const cachedLut = (id) => cache.get(id) || null;
