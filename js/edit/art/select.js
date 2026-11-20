// Stylize › Where › Selection, and sharper Subject / Background: an object picked out exactly by
// an AI model in the browser (SlimSAM, a small Segment Anything, Apache-2.0, run by transformers.js
// in a worker). You click what you want (and, with Remove, what you don't) and it finds the whole
// thing with its edges. For Subject, the depth map (depth.js) says roughly where the nearest thing
// is, and this traces it exactly. Nothing is sent anywhere; the model (about 14 MB) is downloaded
// once and kept by the browser.
//
// The masks are of the finished frame (after Frame's crop and zoom), like the depth map: bytes,
// 255 inside. Points are kept in the edit as text: "x,y,l;x,y,l" (0..1 across and down; l is 1 to
// add, 0 to take away).
//
//   requestSelection(canvas, key, pts)       // the mask for these points on this picture
//   requestSubject(canvas, key, depth, cut)  // the subject, traced exactly
//   selectionMap() / subjectMap()            // the latest mask ready, or null
//   selectUi                                 // selecting on the picture now? adding or removing?

const LIB = 'https://cdn.jsdelivr.net/npm/@huggingface/transformers@4.3.2';
const MODEL = 'Xenova/slimsam-77-uniform';
const SIDE = 1024;

const WORKER = `
import { AutoModel, AutoProcessor, RawImage, Tensor, env } from '${LIB}';
env.allowLocalModels = false;
let model = null, processor = null, cur = null, last = null;
const post = (m, t) => self.postMessage(m, t || []);
async function load() {
  if (model) return;
  const progress = (p) => {
    if (p.status === 'progress' && p.total) post({ type: 'progress', loaded: p.loaded, total: p.total, file: p.file });
  };
  processor = await AutoProcessor.from_pretrained('${MODEL}');
  const tries = self.navigator && self.navigator.gpu ? [['webgpu', 'fp16'], ['wasm', 'q8']] : [['wasm', 'q8']];
  let err = null;
  for (const [device, dtype] of tries) {
    try {
      model = await AutoModel.from_pretrained('${MODEL}', { device, dtype, progress_callback: progress });
      return;
    } catch (e) {
      err = e;
      model = null;
    }
  }
  throw err;
}
async function handle(m) {
  try {
    await load();
    if (m.type === 'embed') {
      if (!cur || cur.key !== m.key) {
        const image = await RawImage.fromBlob(m.blob);
        const inputs = await processor(image);
        const emb = await model.get_image_embeddings(inputs);
        cur = { key: m.key, inputs, emb };
      }
      post({ type: 'embedded', key: m.key });
      return;
    }
    if (!cur || cur.key !== m.key) {
      post({ type: 'mask', id: m.id, stale: true });
      return;
    }
    const sz = cur.inputs.reshaped_input_sizes[0];
    const rh = Number(sz[0]), rw = Number(sz[1]);
    const pts = m.points;
    const args = { ...cur.emb };
    args.input_points = new Tensor('float32', Float32Array.from(pts.flatMap((p) => [p[0] * rw, p[1] * rh])), [1, 1, pts.length, 2]);
    args.input_labels = new Tensor('int64', BigInt64Array.from(pts.map((p) => BigInt(p[2]))), [1, 1, pts.length]);
    if (m.box) args.input_boxes = new Tensor('float32', Float32Array.from([m.box[0] * rw, m.box[1] * rh, m.box[2] * rw, m.box[3] * rh]), [1, 1, 4]);
    const out = await model(args);
    const masks = await processor.post_process_masks(out.pred_masks, cur.inputs.original_sizes, cur.inputs.reshaped_input_sizes);
    const mk = masks[0];
    const dims = mk.dims;
    const H = dims[dims.length - 2], W = dims[dims.length - 1];
    const n = dims[dims.length - 3] || 1;
    const scores = out.iou_scores.data;
    let best = 0;
    // One point says little about how much is wanted: the middle-sized mask is usually the thing
    // itself (not a part of it, nor everything round it). More points, a box: the best scored.
    if (pts.length === 1 && !m.box && n >= 3) best = 1;
    else for (let i = 1; i < n; i++) if (scores[i] > scores[best]) best = i;
    const size = W * H;
    const data = new Uint8Array(size);
    const src = mk.data;
    for (let i = 0; i < size; i++) data[i] = src[best * size + i] ? 255 : 0;
    post({ type: 'mask', id: m.id, data, w: W, h: H, score: Number(scores[best]) }, [data.buffer]);
  } catch (err) {
    post({ type: 'error', id: m.id, key: m.key, message: String((err && err.message) || err) });
  }
}
let chain = Promise.resolve();
self.onmessage = (e) => {
  chain = chain.then(() => handle(e.data));
};
`;

let worker = null;
let embeddedKey = '';
let nextId = 1;
let version = 0;
const listeners = new Set();
// Per kind (manual: your clicks; subject: from the depth map): what was last asked for (sig), what
// is in the worker (inflight), what waits (queued), and the mask ready.
const kinds = {
  manual: { sig: '', inflight: null, queued: null, map: null, status: 'none', error: '' },
  subject: { sig: '', inflight: null, queued: null, map: null, status: 'none', error: '' },
};
let progress = 0;

const notify = () => {
  for (const fn of listeners) fn(selectState());
};
export function onSelect(fn) {
  listeners.add(fn);
  return () => listeners.delete(fn);
}
export const selectState = () => ({ manual: kinds.manual, subject: kinds.subject, progress });
export const selectionMap = () => (kinds.manual.status === 'ready' ? kinds.manual.map : null);
/** Let go of masks made for another picture or framing (they would be laid in the wrong place). */
export function keepFor(key) {
  for (const k of Object.values(kinds)) {
    if (k.map && k.map.key !== key) {
      k.map = null;
      k.status = 'none';
      k.sig = '';
    }
  }
}
export const subjectMap = () => (kinds.subject.status === 'ready' ? kinds.subject.map : null);

/** Selecting on the picture now (clicks add points), and whether a click adds or takes away. */
export const selectUi = {
  on: false,
  // What a click or a drag on the picture does while it is on: 'select' (points for the AI),
  // 'light' (places a light), 'paint' (paints the brush mask).
  kind: 'select',
  mode: 'add',
  brush: 0.12,
  subs: new Set(),
  set(patch) {
    Object.assign(this, patch);
    for (const fn of this.subs) fn(this);
  },
};

/** The points kept in the edit, as [[x, y, label]]. */
export function parsePts(s) {
  if (!s) return [];
  return s.split(';').map((p) => p.split(',').map(Number)).filter((p) => p.length === 3 && p.every(Number.isFinite)).slice(0, 40);
}
export const formatPts = (pts) => pts.map((p) => `${p[0].toFixed(3)},${p[1].toFixed(3)},${p[2] ? 1 : 0}`).join(';');

function start() {
  if (worker) return worker;
  const url = URL.createObjectURL(new Blob([WORKER], { type: 'text/javascript' }));
  worker = new Worker(url, { type: 'module' });
  worker.onmessage = (e) => {
    const m = e.data;
    if (m.type === 'progress') {
      progress = Math.min(0.99, m.loaded / m.total);
      notify();
      return;
    }
    if (m.type === 'embedded') {
      progress = 1;
      return;
    }
    for (const name of Object.keys(kinds)) {
      const k = kinds[name];
      if (!k.inflight || k.inflight.id !== m.id) continue;
      const job = k.inflight;
      k.inflight = null;
      if (m.type === 'mask' && !m.stale && job.sig === k.sig) {
        const map = { data: m.data, w: m.w, h: m.h, id: `s${++version}`, score: m.score, key: job.key };
        const ok = job.check ? job.check(map) : true;
        k.map = ok ? map : null;
        k.status = ok ? 'ready' : 'fallback';
        k.error = '';
      } else if (m.type === 'error' && job.sig === k.sig) {
        k.status = 'error';
        k.error = m.message;
        k.map = null;
      }
      if (k.queued) send(name);
      notify();
    }
  };
  worker.onerror = (e) => {
    console.error('AI worker', e.message, e.filename, e.lineno);
    for (const k of Object.values(kinds)) {
      k.inflight = null;
      k.queued = null;
      k.status = 'error';
      k.error = e.message || 'The AI model could not start in this browser.';
    }
    worker?.terminate();
    worker = null;
    embeddedKey = '';
    notify();
  };
  return worker;
}

/** The picture, small enough for the model, as a PNG (the model reads it at 1024 px at most). */
function blobOf(source) {
  const sw = source.videoWidth || source.naturalWidth || source.width;
  const sh = source.videoHeight || source.naturalHeight || source.height;
  if (!sw || !sh) return null;
  const k = Math.min(1, SIDE / Math.max(sw, sh));
  const c = document.createElement('canvas');
  c.width = Math.max(1, Math.round(sw * k));
  c.height = Math.max(1, Math.round(sh * k));
  c.getContext('2d').drawImage(source, 0, 0, c.width, c.height);
  return new Promise((resolve) => c.toBlob(resolve, 'image/png'));
}

let embedding = null; // { key, promise }
function ensureEmbedded(source, key) {
  if (embeddedKey === key) return Promise.resolve(true);
  if (embedding?.key === key) return embedding.promise;
  const p = blobOf(source);
  if (!p) return Promise.resolve(false);
  const promise = p.then((blob) => {
    if (!blob) return false;
    start().postMessage({ type: 'embed', key, blob });
    embeddedKey = key;
    return true;
  });
  embedding = { key, promise };
  return promise;
}

function send(name) {
  const k = kinds[name];
  const job = k.queued;
  k.queued = null;
  if (!job) return;
  k.inflight = { ...job, id: nextId++ };
  start().postMessage({ type: 'decode', id: k.inflight.id, key: job.key, points: job.points, box: job.box || null });
}

function ask(name, source, key, job) {
  const k = kinds[name];
  if (k.sig === job.sig && k.status !== 'error') return;
  k.sig = job.sig;
  k.status = 'working';
  k.error = '';
  k.map = null;
  notify();
  ensureEmbedded(source, key).then((ok) => {
    if (!ok || k.sig !== job.sig) return;
    k.queued = { ...job, key };
    if (!k.inflight) send(name);
  });
}

/** The selection made by these points on this picture (none: nothing is selected). */
export function requestSelection(source, key, ptsText) {
  const pts = parsePts(ptsText);
  const k = kinds.manual;
  if (!pts.length) {
    if (k.sig !== `${key}|`) {
      k.sig = `${key}|`;
      k.status = 'empty';
      k.map = null;
      notify();
    }
    return;
  }
  ask('manual', source, key, { sig: `${key}|${ptsText}`, points: pts });
}

/**
 * The nearest thing, traced exactly: the largest part of the picture nearer than the cut gives a
 * box and a point inside it; the model finds the object there. If what it finds hardly overlaps
 * what the depth said, the depth is used after all (status 'fallback').
 */
export function requestSubject(source, key, depth, cut) {
  const c = Math.round(cut * 100) / 100;
  const sig = `${key}|${depth.id ?? depth.version}|${c}`;
  if (kinds.subject.sig === sig) return;
  const pr = subjectPrompt(depth, c);
  if (!pr) {
    kinds.subject.sig = sig;
    kinds.subject.status = 'fallback';
    kinds.subject.map = null;
    notify();
    return;
  }
  ask('subject', source, key, { sig, points: pr.points, box: pr.box, check: (map) => overlap(map, pr) > 0.35 });
}

/** The largest part nearer than the cut: its box, a point well inside it, and it, on a small grid. */
function subjectPrompt(depth, cut) {
  const { data, w, h } = depth;
  const s = Math.max(1, Math.ceil(Math.max(w, h) / 160));
  const gw = Math.ceil(w / s);
  const gh = Math.ceil(h / s);
  const t = cut * 255;
  const near = new Uint8Array(gw * gh);
  for (let y = 0; y < gh; y++) for (let x = 0; x < gw; x++) near[y * gw + x] = data[Math.min(h - 1, y * s) * w + Math.min(w - 1, x * s)] >= t ? 1 : 0;
  const label = new Int32Array(gw * gh);
  const stack = new Int32Array(gw * gh);
  let best = 0;
  let bestSize = 0;
  let id = 0;
  for (let i = 0; i < near.length; i++) {
    if (!near[i] || label[i]) continue;
    id++;
    let n = 0;
    let top = 0;
    stack[top++] = i;
    label[i] = id;
    while (top) {
      const j = stack[--top];
      n++;
      const x = j % gw;
      const y = (j / gw) | 0;
      const nb = [x > 0 ? j - 1 : -1, x < gw - 1 ? j + 1 : -1, y > 0 ? j - gw : -1, y < gh - 1 ? j + gw : -1];
      for (const q of nb) if (q >= 0 && near[q] && !label[q]) {
        label[q] = id;
        stack[top++] = q;
      }
    }
    if (n > bestSize) {
      bestSize = n;
      best = id;
    }
  }
  if (!best || bestSize < gw * gh * 0.01 || bestSize > gw * gh * 0.92) return null;
  let x0 = gw, y0 = gh, x1 = 0, y1 = 0, sx = 0, sy = 0;
  for (let i = 0; i < label.length; i++) {
    if (label[i] !== best) continue;
    const x = i % gw;
    const y = (i / gw) | 0;
    x0 = Math.min(x0, x);
    y0 = Math.min(y0, y);
    x1 = Math.max(x1, x);
    y1 = Math.max(y1, y);
    sx += x;
    sy += y;
  }
  // A point inside the part, near its middle: the part's own pixel nearest its center of mass.
  const cx = sx / bestSize;
  const cy = sy / bestSize;
  let pi = -1;
  let pd = Infinity;
  for (let i = 0; i < label.length; i++) {
    if (label[i] !== best) continue;
    const d = (i % gw - cx) ** 2 + (((i / gw) | 0) - cy) ** 2;
    if (d < pd) {
      pd = d;
      pi = i;
    }
  }
  return {
    box: [x0 / gw, y0 / gh, (x1 + 1) / gw, (y1 + 1) / gh],
    points: [[((pi % gw) + 0.5) / gw, ((((pi / gw) | 0)) + 0.5) / gh, 1]],
    part: { label, best, gw, gh },
  };
}

/** How much a traced mask and the part the depth found overlap (intersection over union). */
function overlap(map, pr) {
  const { label, best, gw, gh } = pr.part;
  let inter = 0;
  let uni = 0;
  for (let y = 0; y < gh; y++) for (let x = 0; x < gw; x++) {
    const a = label[y * gw + x] === best;
    const b = map.data[Math.min(map.h - 1, Math.floor(((y + 0.5) / gh) * map.h)) * map.w + Math.min(map.w - 1, Math.floor(((x + 0.5) / gw) * map.w))] > 127;
    if (a && b) inter++;
    if (a || b) uni++;
  }
  return uni ? inter / uni : 0;
}
