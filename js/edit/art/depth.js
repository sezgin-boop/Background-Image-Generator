// Stylize › Where › Subject or Background: how near each part of the picture is, worked out by an
// AI model in the browser (Depth Anything V2 Small, Apache-2.0, run by transformers.js in a worker
// so the page doesn't stop). Nothing is sent anywhere: the model (about 27 MB) is downloaded once
// and kept by the browser; the picture stays on the device.
//
// The depth map is of the finished frame (after Frame's crop and zoom), so it lines up with what
// Stylize draws. Bytes 0..255 per pixel, larger is nearer; `auto` is where the subject and what is
// behind it part (Otsu's split of the depth's histogram).
//
//   requestDepth(canvas, key)  // work it out for this picture (the latest asked for wins)
//   depthFor(key)              // the map when it is ready for this key, else null
//   onDepth(fn)                // called when the state changes (to draw again, or show progress)

const LIB = 'https://cdn.jsdelivr.net/npm/@huggingface/transformers@4.3.2';
const MODEL = 'onnx-community/depth-anything-v2-small';
const SIDE = 640;

const WORKER = `
import { pipeline, RawImage, env } from '${LIB}';
env.allowLocalModels = false;
let pipe = null;
async function load() {
  if (pipe) return pipe;
  const progress = (p) => {
    if (p.status === 'progress' && p.total) self.postMessage({ type: 'progress', loaded: p.loaded, total: p.total, file: p.file });
  };
  if (self.navigator && self.navigator.gpu) {
    try {
      pipe = await pipeline('depth-estimation', '${MODEL}', { device: 'webgpu', dtype: 'fp16', progress_callback: progress });
      return pipe;
    } catch (e) {
      pipe = null;
    }
  }
  pipe = await pipeline('depth-estimation', '${MODEL}', { device: 'wasm', dtype: 'q8', progress_callback: progress });
  return pipe;
}
self.onmessage = async (e) => {
  const { id, blob } = e.data;
  try {
    const p = await load();
    const img = await RawImage.fromBlob(blob);
    const out = await p(img);
    const d = out.depth;
    const data = d.channels === 1 ? d.data : d.grayscale().data;
    self.postMessage({ type: 'done', id, data, w: d.width, h: d.height });
  } catch (err) {
    self.postMessage({ type: 'error', id, message: String((err && err.message) || err) });
  }
};
`;

let worker = null;
let state = { status: 'none', key: '', map: null, progress: 0, error: '' };
let busy = null; // { id, key }
let queued = null; // { blob, key }
let nextId = 1;
let version = 0;
const listeners = new Set();

const set = (patch) => {
  state = { ...state, ...patch };
  for (const fn of listeners) fn(state);
};

export const depthState = () => state;
export function onDepth(fn) {
  listeners.add(fn);
  return () => listeners.delete(fn);
}

/** The depth map of the picture `key`, once it is ready. */
export const depthFor = (key) => (state.status === 'ready' && state.key === key ? state.map : null);

/** Where near and far part: the threshold that splits the histogram best (Otsu). 0..1. */
function otsu(data) {
  const hist = new Float64Array(256);
  for (let i = 0; i < data.length; i++) hist[data[i]]++;
  const n = data.length;
  let sum = 0;
  for (let i = 0; i < 256; i++) sum += i * hist[i];
  let sumB = 0;
  let wB = 0;
  let best = 0;
  let at = 128;
  for (let t = 0; t < 256; t++) {
    wB += hist[t];
    if (!wB) continue;
    const wF = n - wB;
    if (!wF) break;
    sumB += t * hist[t];
    const mB = sumB / wB;
    const mF = (sum - sumB) / wF;
    const between = wB * wF * (mB - mF) * (mB - mF);
    if (between > best) {
      best = between;
      at = t;
    }
  }
  return (at + 0.5) / 255;
}

function start() {
  if (worker) return worker;
  const url = URL.createObjectURL(new Blob([WORKER], { type: 'text/javascript' }));
  worker = new Worker(url, { type: 'module' });
  worker.onmessage = (e) => {
    const m = e.data;
    if (m.type === 'progress') {
      set({ progress: Math.min(0.99, m.loaded / m.total) });
      return;
    }
    const job = busy;
    busy = null;
    if (!job || m.id !== job.id) return;
    if (m.type === 'done') {
      const data = m.data instanceof Uint8Array ? m.data : Uint8Array.from(m.data);
      if (!queued) set({ status: 'ready', key: job.key, map: { data, w: m.w, h: m.h, auto: otsu(data), version: ++version, id: `d${version}` }, progress: 1, error: '' });
    } else if (!queued) set({ status: 'error', key: job.key, map: null, error: m.message });
    if (queued?.blob) run();
  };
  worker.onerror = (e) => {
    console.error('AI worker', e.message, e.filename, e.lineno);
    busy = null;
    queued = null;
    set({ status: 'error', map: null, error: e.message || 'The AI model could not start in this browser.' });
    worker?.terminate();
    worker = null;
  };
  return worker;
}

function run() {
  const job = queued;
  queued = null;
  if (!job) return;
  busy = { id: nextId++, key: job.key };
  set({ status: 'working', key: job.key, map: null, error: '' });
  start().postMessage({ id: busy.id, blob: job.blob });
}

/**
 * Work out the depth of this picture (a canvas or anything drawImage takes), unless it is ready
 * or on its way already. What is asked for while the model is busy waits; only the latest does.
 */
export function requestDepth(source, key) {
  if (state.key === key && (state.status === 'ready' || state.status === 'working')) return;
  if (queued?.key === key || busy?.key === key) return;
  if (state.status === 'error' && state.key === key) return;
  const sw = source.videoWidth || source.naturalWidth || source.width;
  const sh = source.videoHeight || source.naturalHeight || source.height;
  if (!sw || !sh) return;
  const k = Math.min(1, SIDE / Math.max(sw, sh));
  const c = document.createElement('canvas');
  c.width = Math.max(1, Math.round(sw * k));
  c.height = Math.max(1, Math.round(sh * k));
  c.getContext('2d').drawImage(source, 0, 0, c.width, c.height);
  const pending = { key, blob: null };
  queued = pending;
  if (!busy) set({ status: 'working', key, map: null, error: '', progress: state.progress });
  c.toBlob((blob) => {
    if (queued !== pending) return;
    if (!blob) {
      queued = null;
      set({ status: 'error', key, error: 'The picture could not be read.' });
      return;
    }
    pending.blob = blob;
    if (!busy) run();
  }, 'image/png');
}

/** Try again after an error (a lost connection while downloading the model, say). */
export function retryDepth() {
  if (state.status === 'error') set({ status: 'none', key: '', error: '' });
}
