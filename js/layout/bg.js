// Layouts: the backgrounds behind the pages. Stills of them for pages that aren't live, thumbnails
// and previews, the small pixel reads templates use to pick text colors, and whole pages (background
// and elements) as pictures. In a seamless carousel one background runs across every page.

import { renderThumbnailAsync, renderPixels } from '../export.js';
import { fontsReady } from '../layers.js';
import { pageBg } from './doc.js';
import { drawPage, picturesReady, fontsReadyFor } from './draw.js';

/** A short fingerprint of a background (FNV-1a over its JSON). */
export function bgKey(state) {
  const s = JSON.stringify(state);
  let h = 0x811c9dc5;
  for (let i = 0; i < s.length; i++) {
    h ^= s.charCodeAt(i);
    h = Math.imul(h, 0x01000193) >>> 0;
  }
  return `${h.toString(36)}${s.length.toString(36)}`;
}

/**
 * The design to render behind page i, sized to the page, or to the whole strip of pages when the
 * carousel is seamless (then `strip` is true and the page is one slice of it).
 */
export function bgState(doc, i) {
  const s = { ...pageBg(doc, doc.pages[i]) };
  const n = doc.seamless ? doc.pages.length : 1;
  s.canvas = { ...s.canvas, width: doc.w * n, height: doc.h };
  return s;
}

const cache = new Map(); // key -> Promise of an ImageBitmap-like canvas
const MAX_CACHE = 80;

function remember(key, make) {
  if (cache.has(key)) {
    const v = cache.get(key);
    cache.delete(key);
    cache.set(key, v);
    return v;
  }
  const p = make();
  cache.set(key, p);
  if (cache.size > MAX_CACHE) cache.delete(cache.keys().next().value);
  p.catch(() => cache.delete(key));
  return p;
}

function loadImage(src) {
  return new Promise((resolve, reject) => {
    const im = new Image();
    im.onload = () => resolve(im);
    im.onerror = () => reject(new Error('Could not draw the background'));
    im.src = src;
  });
}

/**
 * A still of page i's background, w × h pixels, at loop time t, as a canvas. Stills are read back
 * without making the page wait for the GPU, and kept, so pages that don't change aren't drawn again.
 */
export function pageStill(doc, i, w, h, t = doc.bgTime) {
  const st = bgState(doc, i);
  const n = doc.seamless ? doc.pages.length : 1;
  const key = `${bgKey(st)}|${w * n}x${h}|${t.toFixed(4)}`;
  const strip = remember(key, async () => {
    await fontsReady(st);
    return loadImage(await renderThumbnailAsync(st, w * n, h, t));
  });
  if (n === 1) return strip.then((im) => toCanvas(im, 0, w, h));
  const col = i;
  return strip.then((im) => toCanvas(im, col * w, w, h));
}

// Kept in memory, not on the GPU: stills are drawn into thumbnails that are then encoded, and
// reading a GPU canvas back would wait for the live background's frames.
function toCanvas(im, sx, w, h) {
  const c = document.createElement('canvas');
  c.width = w;
  c.height = h;
  c.getContext('2d', { willReadFrequently: true }).drawImage(im, sx, 0, w, h, 0, 0, w, h);
  return c;
}

const pxCache = new Map();

/**
 * A small read of the background under page i ({ data, w, h }, top row first), for choosing text
 * colors that read on it. Cached per background.
 */
export function pagePixels(doc, i, w = 48) {
  const st = bgState(doc, i);
  const n = doc.seamless ? doc.pages.length : 1;
  const h = Math.max(8, Math.round((w * doc.h) / doc.w));
  const key = `${bgKey(st)}|${w}|${n}|${doc.bgTime}`;
  let full = pxCache.get(key);
  if (!full) {
    full = renderPixels(st, w * n, h, doc.bgTime);
    pxCache.set(key, full);
    if (pxCache.size > 40) pxCache.delete(pxCache.keys().next().value);
  }
  if (n === 1) return { data: full.data, w, h };
  const data = new Uint8Array(w * h * 4);
  for (let y = 0; y < h; y++) data.set(full.data.subarray((y * w * n + i * w) * 4, (y * w * n + i * w + w) * 4), y * w * 4);
  return { data, w, h };
}

/**
 * Page i as a finished picture, W × H: its background (a still at time t, or a canvas already
 * drawn, `bgCanvas`) and its elements. For exports and previews. `cpu` keeps a small picture that
 * will be encoded in memory, so encoding it doesn't wait for the GPU.
 */
export async function composePage(doc, i, W, H, { t = doc.bgTime, brand, bgCanvas = null, editor = false, cpu = false } = {}) {
  await Promise.all([picturesReady(doc.pages), fontsReadyFor(doc.pages)]);
  const c = document.createElement('canvas');
  c.width = W;
  c.height = H;
  const ctx = c.getContext('2d', cpu ? { willReadFrequently: true } : undefined);
  ctx.drawImage(bgCanvas || (await pageStill(doc, i, W, H, t)), 0, 0, W, H);
  drawPage(ctx, doc, i, { scale: W / doc.w, brand, editor });
  return c;
}
