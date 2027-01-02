// Export: still images, frame-exact looping video (WebCodecs + MP4/WebM muxers), self-contained
// live-wallpaper and web-page HTML files, Figma-ready SVG with named layers, and palette cards.

import { Renderer } from './renderer.js';
import { bakeLuts } from './luts.js';
import { renderFrame } from './frame.js';
import { usedAssets, assetUrls, fontStylesheet, FONTS, resolveText, fitText, fontsReady } from './layers.js';
import { clone } from './state.js';
import { svgParts } from './codegen.js';
import { colorName, textContrast } from './color-names.js';
import { hexToRgb } from './color.js';
import { GifWriter, buildPalette } from './gif.js';
import { zipStore } from './zip.js';
import { rgbaToI420, I420_COLOR_SPACE } from './yuv.js';
import { nextTask, encoderRoom } from './yield.js';

let shared = null;

export function exportRenderer() {
  // Phones may drop a canvas that is never shown when memory runs short: start a fresh one then.
  if (!shared || shared.gl.isContextLost()) shared = new Renderer(document.createElement('canvas'), { preserveDrawingBuffer: true });
  // Exports (here, in Edit and in Layouts) draw each frame exactly; only thumbnails may not (prepareThumb).
  shared.exact = true;
  return shared;
}

/**
 * Render frame i of a loop animation. The loop time and the number of loops already played come
 * from the same number, so rounding can never put a frame on the wrong side of the loop point.
 */
function renderAt(r, state, i, fps, duration, size) {
  const x = i / fps / duration;
  const pass = Math.floor(x + 1e-9);
  return renderFrame(r, state, Math.max(0, x - pass), size, pass);
}

/** The export renderer. Lookup tables are baked per frame by renderFrame (keyframes may change them). */
/** The renderer for an export: each frame exactly the design (see Renderer's `exact`). */
function prepare() {
  const r = exportRenderer();
  r.clockFrom = 0;
  return r;
}
/** The same renderer for a thumbnail, which may show a stand-in for a frame while shaders build. */
function prepareThumb() {
  const r = exportRenderer();
  r.exact = false;
  return r;
}

export function maxOutputSide() {
  return exportRenderer().maxSize;
}

export function outputSize(state, scale, { even = false, max } = {}) {
  let w = Math.round(state.canvas.width * scale);
  let h = Math.round(state.canvas.height * scale);
  const limit = Math.min(max || Infinity, exportRenderer().maxSize);
  const clamped = w > limit || h > limit;
  if (clamped) {
    const k = limit / Math.max(w, h);
    w = Math.floor(w * k);
    h = Math.floor(h * k);
  }
  if (even) {
    w -= w % 2;
    h -= h % 2;
  }
  return { width: w, height: h, clamped };
}

/** Output size whose shorter side is `short` px, keeping the canvas aspect ratio. */
export function sizeForShortSide(state, short, { even = true, max = 4096 } = {}) {
  const { width: w, height: h } = state.canvas;
  const k = short / Math.min(w, h);
  let ow = Math.round(w * k);
  let oh = Math.round(h * k);
  const limit = Math.min(max, exportRenderer().maxSize);
  if (ow > limit || oh > limit) {
    const f = limit / Math.max(ow, oh);
    ow = Math.floor(ow * f);
    oh = Math.floor(oh * f);
  }
  if (even) {
    ow -= ow % 2;
    oh -= oh % 2;
  }
  return { width: ow, height: oh };
}

// ---- Watermark: "Made with hueloop.app" in the bottom-right corner (a guest's exports, and Pro
// content exported on the free plan).

export function drawWatermark(ctx, w, h) {
  const px = Math.max(11, Math.round(Math.min(w, h) * 0.024));
  const pad = Math.round(px * 1.1);
  ctx.save();
  ctx.font = `600 ${px}px ui-sans-serif, system-ui, -apple-system, "Segoe UI", Roboto, Arial, sans-serif`;
  ctx.textAlign = 'right';
  ctx.textBaseline = 'alphabetic';
  // The address, so anyone who sees the picture can find the site.
  const text = 'Made with hueloop.app';
  const tw = ctx.measureText(text).width;
  const r = px * 0.55;
  const cx = w - pad - tw - r - px * 0.45;
  const cy = h - pad - px * 0.34;
  ctx.shadowColor = 'rgba(0, 0, 0, 0.45)';
  ctx.shadowBlur = px * 0.5;
  const cols = ['#ff3d77', '#ffb300', '#2ee6a6', '#3d7dff', '#a45cff', '#ff3d77'];
  let g;
  if (ctx.createConicGradient) {
    g = ctx.createConicGradient((200 - 90) * Math.PI / 180, cx, cy);
    cols.forEach((c, i) => g.addColorStop(i / (cols.length - 1), c));
  } else {
    g = ctx.createLinearGradient(cx - r, cy - r, cx + r, cy + r);
    cols.forEach((c, i) => g.addColorStop(i / (cols.length - 1), c));
  }
  ctx.fillStyle = g;
  ctx.beginPath();
  ctx.arc(cx, cy, r, 0, Math.PI * 2);
  ctx.arc(cx, cy, r * 0.42, 0, Math.PI * 2, true);
  ctx.fill();
  // The sparkle in the middle of the ring.
  const sr = r * 0.34;
  ctx.shadowBlur = 0;
  ctx.fillStyle = 'rgba(255, 255, 255, 0.95)';
  ctx.beginPath();
  ctx.moveTo(cx, cy - sr);
  ctx.quadraticCurveTo(cx + sr * 0.12, cy - sr * 0.12, cx + sr, cy);
  ctx.quadraticCurveTo(cx + sr * 0.12, cy + sr * 0.12, cx, cy + sr);
  ctx.quadraticCurveTo(cx - sr * 0.12, cy + sr * 0.12, cx - sr, cy);
  ctx.quadraticCurveTo(cx - sr * 0.12, cy - sr * 0.12, cx, cy - sr);
  ctx.fill();
  ctx.shadowBlur = px * 0.5;
  ctx.fillStyle = 'rgba(255, 255, 255, 0.88)';
  ctx.fillText(text, w - pad, h - pad);
  ctx.restore();
}

/** The finished frame: the renderer's canvas, or a copy with the watermark on it. */
function finished(r, watermark) {
  if (!watermark) return r.canvas;
  const c = finished.c || (finished.c = document.createElement('canvas'));
  const { width: w, height: hh } = r.canvas;
  if (c.width !== w) c.width = w;
  if (c.height !== hh) c.height = hh;
  // Read back every frame for video, so keep it in memory rather than on the GPU.
  const ctx = c.getContext('2d', { willReadFrequently: true });
  ctx.clearRect(0, 0, w, hh);
  ctx.drawImage(r.canvas, 0, 0);
  drawWatermark(ctx, w, hh);
  return c;
}

/**
 * The finished frame as dithered BT.709 video pixels (I420). Converting here instead of handing the
 * canvas to the encoder keeps dark gradients free of banding and the colors the same in every browser.
 */
function frameI420(r, watermark, { width: w, height: hh }, bufs) {
  let px;
  let flipY = false;
  if (watermark) {
    const c = finished(r, true);
    px = c.getContext('2d', { willReadFrequently: true }).getImageData(0, 0, w, hh).data;
  } else {
    const gl = r.gl;
    if (!bufs.rgba || bufs.rgba.length !== w * hh * 4) bufs.rgba = new Uint8Array(w * hh * 4);
    gl.readPixels(0, 0, w, hh, gl.RGBA, gl.UNSIGNED_BYTE, bufs.rgba);
    px = bufs.rgba;
    flipY = true; // WebGL rows start at the bottom
  }
  bufs.yuv = rgbaToI420(px, w, hh, { flipY, out: bufs.yuv });
  return bufs.yuv;
}

/** Small preview image for preset cards. */
export function renderThumbnail(state, width, height, loopT = 0.12) {
  const r = prepareThumb(state);
  r.preferAll = true; // one shader build for every thumbnail once it's ready (see Renderer.allReady)
  try {
    renderFrame(r, state, loopT, { width, height });
  } finally {
    r.preferAll = false;
  }
  return r.canvas.toDataURL('image/jpeg', 0.86);
}

// Thumbnails drawn in the background (color variations, palettes, saved designs) use a renderer of
// their own, and starting it is costly: a second WebGL context and its shaders. Started while the
// page's preview is still building its own, it made the page wait for seconds on a slow computer or
// phone. A page that opens with a preview holds them until its first frame is on screen
// (releaseThumbnails), or at most `ms`.
//
// And they wait while someone is busy with the page (a slider held, a list scrolled, a preset just
// picked): they are drawn on the same graphics card as the preview, and seven of them after every
// step of a slider made both stutter. A quarter of a second of quiet lets them go on; 6 s at most.
let handsOn = false;
let lastTouch = -1e9;
if (typeof document !== 'undefined') {
  const touched = () => (lastTouch = performance.now());
  const opts = { capture: true, passive: true };
  addEventListener('pointerdown', () => ((handsOn = true), touched()), opts);
  for (const ev of ['pointerup', 'pointercancel']) addEventListener(ev, () => ((handsOn = false), touched()), opts);
  addEventListener('blur', (e) => e.target === window && (handsOn = false)); // (let go outside the window)
  for (const ev of ['wheel', 'keydown', 'touchmove']) addEventListener(ev, touched, opts);
}
async function quiet() {
  const t0 = performance.now();
  while ((handsOn || performance.now() - lastTouch < 260) && performance.now() - t0 < 6000) await new Promise((r) => setTimeout(r, 90));
}
let held = null;
let letGo = null;
export function holdThumbnails(ms = 8000) {
  if (held) return;
  held = new Promise((resolve) => (letGo = resolve));
  setTimeout(releaseThumbnails, ms);
}
export function releaseThumbnails() {
  letGo?.();
  letGo = null;
  held = null;
}
/**
 * Let them go once `renderer` has really finished the frame it just drew (the graphics card, not
 * only the page: a frame is handed over long before it's done on a slow one) and the page has a
 * quiet moment.
 */
export function releaseThumbnailsAfter(renderer) {
  const gl = renderer.gl;
  let sync = null;
  try {
    sync = gl.fenceSync(gl.SYNC_GPU_COMMANDS_COMPLETE, 0);
    gl.flush();
  } catch {
    sync = null;
  }
  const go = () => setTimeout(releaseThumbnails, 250);
  const poll = () => {
    if (!held) return;
    if (sync) {
      let st;
      try {
        st = gl.clientWaitSync(sync, 0, 0);
      } catch {
        st = gl.WAIT_FAILED;
      }
      if (st === gl.TIMEOUT_EXPIRED) return void requestAnimationFrame(poll);
      gl.deleteSync(sync);
    }
    if (window.requestIdleCallback) window.requestIdleCallback(go, { timeout: 1500 });
    else go();
  };
  requestAnimationFrame(poll);
}
/** Resolves once thumbnails may be drawn (at once when nothing holds them). */
export const thumbnailsFree = () => held || Promise.resolve();

/**
 * Like renderThumbnail, but without making the page wait for the GPU: the pixels are read back once
 * it is done, then encoded from memory. Resolves to a data URL. Use this for thumbnails drawn while
 * the preview plays (variations, palettes, saved designs).
 */
export async function renderThumbnailAsync(state, width, height, loopT = 0.12) {
  await thumbnailsFree(); // not while the page's own preview is still starting (see holdThumbnails)
  await quiet(); // nor while someone is moving something
  await fontsReady(state); // its fonts and a preset's own picture
  let r = prepareThumb(state);
  const draw = () => {
    r.preferAll = true; // one shader build for every thumbnail once it's ready (see Renderer.allReady)
    try {
      renderFrame(r, state, loopT, { width, height });
    } finally {
      r.preferAll = false;
    }
  };
  draw();
  let px = await r.readPixelsAsync(width, height);
  if (!px || !Renderer.allOpaque(px)) {
    // The background read came back empty, or a phone dropped the canvas meanwhile: draw it again
    // (on a new canvas if need be) and read it straight back.
    r = prepareThumb(state);
    draw();
    px = r.readPixelsNow(width, height);
  }
  const c = document.createElement('canvas');
  c.width = width;
  c.height = height;
  // A canvas kept in memory (not on the GPU): encoding this small picture takes about a millisecond.
  const ctx = c.getContext('2d', { willReadFrequently: true });
  ctx.putImageData(new ImageData(px, width, height), 0, 0);
  return c.toDataURL('image/jpeg', 0.86);
}

/** Render a small frame and return its pixels, top row first (for code export color sampling). */
export function renderPixels(state, width, height, loopT = 0) {
  const r = prepare(state);
  renderFrame(r, state, loopT, { width, height });
  const gl = r.gl;
  const raw = new Uint8Array(width * height * 4);
  gl.readPixels(0, 0, width, height, gl.RGBA, gl.UNSIGNED_BYTE, raw);
  const data = new Uint8Array(raw.length);
  const row = width * 4;
  for (let y = 0; y < height; y++) data.set(raw.subarray((height - 1 - y) * row, (height - y) * row), y * row);
  return { data, width, height };
}

const MIME = { png: 'image/png', jpeg: 'image/jpeg', webp: 'image/webp' };

export async function exportImage(state, loopT, { format = 'png', scale = 1, quality = 0.92, maxSide, watermark = false, size: exact } = {}) {
  await fontsReady(state); // its fonts and a preset's own picture
  const r = prepare(state);
  // `size`: exactly this many pixels (a video's frame size), instead of the canvas times `scale`.
  const size = exact || outputSize(state, scale, { max: maxSide });
  renderFrame(r, state, loopT, size);
  const out = finished(r, watermark);
  const blob = await new Promise((resolve, reject) =>
    out.toBlob((b) => (b ? resolve(b) : reject(new Error('The browser could not encode this image.'))), MIME[format], quality));
  const ext = blob.type === 'image/jpeg' ? 'jpg' : blob.type.split('/')[1] || 'png';
  return { blob, ext, ...size };
}

// ---------------------------------------------------------------------------- video

const AVC = ['avc1.640034', 'avc1.640033', 'avc1.64002a', 'avc1.4d0034', 'avc1.4d0033', 'avc1.42e034', 'avc1.42e01f'];
const VP9 = ['vp09.00.51.08', 'vp09.00.41.08', 'vp09.00.31.08', 'vp09.00.10.08'];
// Bits per pixel per frame. Soft gradients and film grain need far more than typical footage:
// below about 0.25 the encoder smooths the grain away and flat areas turn into blocks.
const QUALITY_BPP = { standard: 0.12, high: 0.3, ultra: 0.6 };
const MAX_BITRATE = 200e6;

/** Target bitrate (bits per second) for a video export. */
export function videoBitrate(width, height, fps, quality) {
  return Math.min(MAX_BITRATE, Math.round(width * height * fps * (QUALITY_BPP[quality] || QUALITY_BPP.high)));
}

export function videoSupport() {
  return {
    webcodecs: typeof VideoEncoder === 'function' && typeof VideoFrame === 'function',
    recorder: typeof MediaRecorder === 'function' && typeof HTMLCanvasElement.prototype.captureStream === 'function',
  };
}

// Encoders. Codecs in order of quality (H.264 High, then Main, then Baseline; VP9 for WebM), each
// first as the browser likes best (usually the graphics chip's encoder: on a Mac or most PCs a
// better H.264 encoder than the software one, which only makes Baseline), then in software.
// Constant bitrate comes first: a hardware encoder left to vary its bitrate spends far less than
// asked on calm footage like a soft gradient, and it comes out blocky; held to the bitrate it
// doesn't. Some encoders cap the bitrate, so it steps down before a codec is given up.
export async function pickEncoderConfig(container, width, height, fps, bitrate) {
  const list = container === 'mp4'
    ? [...AVC.map((c) => ({ codec: c, mux: 'avc' })), ...VP9.map((c) => ({ codec: c, mux: 'vp9' }))]
    : [...VP9.map((c) => ({ codec: c, mux: 'V_VP9' })), { codec: 'vp8', mux: 'V_VP8' }];
  const rates = [bitrate, Math.round(bitrate * 0.6), Math.round(bitrate * 0.35)];
  for (const cand of list) {
    for (const accel of ['no-preference', 'prefer-software']) {
      for (const mode of ['constant', 'variable']) {
        for (const rate of rates) {
          const config = { codec: cand.codec, width, height, bitrate: rate, bitrateMode: mode, framerate: fps, latencyMode: 'quality', hardwareAcceleration: accel };
          if (cand.codec.startsWith('avc1')) config.avc = { format: 'avc' };
          try {
            const res = await VideoEncoder.isConfigSupported(config);
            if (res.supported) return { config: { ...config, ...(res.config || {}) }, mux: cand.mux };
          } catch {
            /* try the next candidate */
          }
        }
      }
    }
  }
  return null;
}

const wait = (ms) => new Promise((r) => setTimeout(r, ms));

/**
 * Render the loop frame by frame and encode it. Always frame-exact and seamless.
 * Returns { blob, ext, width, height, codec, frames }.
 */
export async function exportVideo(state, { container = 'mp4', short = 1080, fps = 30, loops = 1, quality = 'high', watermark = false, onProgress, signal } = {}) {
  await fontsReady(state); // its fonts and a preset's own picture
  const size = sizeForShortSide(state, short);
  const bitrate = videoBitrate(size.width, size.height, fps, quality);
  const duration = state.anim.duration;
  const total = Math.max(1, Math.round(duration * loops * fps));
  const support = videoSupport();

  if (!support.webcodecs) {
    if (!support.recorder) throw new Error('Video export needs a browser with WebCodecs or MediaRecorder (Chrome, Edge, Firefox or Safari 17+).');
    return recordRealtime(state, size, { fps, total, bitrate, watermark, onProgress, signal });
  }

  const picked = await pickEncoderConfig(container, size.width, size.height, fps, bitrate);
  if (!picked) {
    if (container === 'mp4') throw new Error('This browser cannot encode MP4 at this size. Try WebM or a smaller resolution.');
    throw new Error('This browser cannot encode WebM at this size. Try a smaller resolution.');
  }

  const mod = container === 'mp4' ? await import('../vendor/mp4-muxer.mjs') : await import('../vendor/webm-muxer.mjs');
  const target = new mod.ArrayBufferTarget();
  const muxer = new mod.Muxer({
    target,
    video: { codec: picked.mux, width: size.width, height: size.height, frameRate: fps },
    firstTimestampBehavior: 'offset',
    ...(container === 'mp4' ? { fastStart: 'in-memory' } : {}),
  });

  let encodeError = null;
  const encoder = new VideoEncoder({
    output: (chunk, meta) => muxer.addVideoChunk(chunk, meta),
    error: (e) => {
      encodeError = e;
    },
  });
  encoder.configure(picked.config);

  const r = prepare(state);
  r.clockFrom = Date.now(); // a clock in the text runs on with the video, one second per second
  const frameDur = 1e6 / fps;
  const keyEvery = Math.max(1, Math.round(fps * 2));
  const bufs = {};
  let yuv = true;
  try {
    for (let i = 0; i < total; i++) {
      if (signal?.aborted) throw new DOMException('Export cancelled', 'AbortError');
      if (encodeError) throw encodeError;
      renderAt(r, state, i, fps, duration, size);
      const timing = { timestamp: Math.round(i * frameDur), duration: Math.round(frameDur) };
      let frame = null;
      if (yuv) {
        try {
          frame = new VideoFrame(frameI420(r, watermark, size, bufs), {
            format: 'I420', codedWidth: size.width, codedHeight: size.height, colorSpace: I420_COLOR_SPACE, ...timing,
          });
        } catch {
          yuv = false; // this browser only takes canvas frames
        }
      }
      if (!frame) frame = new VideoFrame(finished(r, watermark), timing);
      encoder.encode(frame, { keyFrame: i % keyEvery === 0 });
      frame.close();
      if (r.gl.isContextLost()) throw new Error('The render was interrupted: the browser took back the graphics memory. Please export again.');
      await encoderRoom(encoder, 4);
      if (i % 2 === 0) {
        onProgress?.((i + 1) / total);
        await nextTask();
      }
    }
    await encoder.flush();
    if (encodeError) throw encodeError;
  } finally {
    if (encoder.state !== 'closed') encoder.close();
  }
  muxer.finalize();
  onProgress?.(1);
  return {
    blob: new Blob([target.buffer], { type: container === 'mp4' ? 'video/mp4' : 'video/webm' }),
    ext: container,
    codec: picked.config.codec,
    frames: total,
    ...size,
  };
}

/**
 * One seamless loop for an editing app (the After Effects panel): exactly `size`, at any frame rate
 * (29.97 too), its frames spread evenly over the loop so the last leads straight back into the first.
 * H.264 MP4 when the browser can make it (editing apps don't take VP9); otherwise, with `onFrame`,
 * each frame as a JPEG handed to onFrame(i, blob) in turn (an image sequence). `loops`: passes of
 * the animation (2 when its keyframes bounce back, so it ends where it starts). `repeat` (MP4
 * only): the file plays the loop that many times, back to back, for an app that can't loop a clip
 * (Premiere Pro: one long clip, not many short copies). It's still drawn and encoded once: the same
 * compressed frames are written again at later times.
 * Returns { blob, ext: 'mp4', frames, codec, repeat, ...size } or { ext: 'jpg', frames, ...size }.
 */
export async function exportLoop(state, { size, fps, loops = 1, repeat = 1, watermark = false, quality = 'high', onFrame, onProgress, signal }) {
  await fontsReady(state); // its fonts and a preset's own picture
  const total = Math.max(2, Math.round(state.anim.duration * loops * fps));
  const cancelled = () => {
    if (signal?.aborted) throw new DOMException('Export cancelled', 'AbortError');
  };
  const picked = videoSupport().webcodecs
    ? await pickEncoderConfig('mp4', size.width, size.height, fps, videoBitrate(size.width, size.height, fps, quality))
    : null;
  const r = prepare(state);
  r.clockFrom = Date.now();
  const draw = (i) => {
    const x = (i / total) * loops;
    const pass = Math.floor(x + 1e-9);
    renderFrame(r, state, Math.max(0, x - pass), size, pass);
    if (r.gl.isContextLost()) throw new Error('The render was interrupted: the browser took back the graphics memory. Please try again.');
  };

  if (!picked || picked.mux !== 'avc') {
    if (!onFrame) throw new Error('This browser cannot make H.264 video.');
    for (let i = 0; i < total; i++) {
      cancelled();
      draw(i);
      const out = finished(r, watermark);
      const blob = await new Promise((resolve, reject) =>
        out.toBlob((b) => (b ? resolve(b) : reject(new Error('The browser could not encode this frame.'))), 'image/jpeg', 0.95));
      await onFrame(i, blob);
      onProgress?.((i + 1) / total);
    }
    return { ext: 'jpg', frames: total, ...size };
  }

  const mod = await import('../vendor/mp4-muxer.mjs');
  const target = new mod.ArrayBufferTarget();
  // The file's time scale: the frame rate, or 30000 for 29.97 (so every frame is exactly 1001 ticks).
  const timescale = Number.isInteger(fps) ? fps : Math.round(fps * 1001);
  const muxer = new mod.Muxer({ target, video: { codec: 'avc', width: size.width, height: size.height, frameRate: timescale }, firstTimestampBehavior: 'offset', fastStart: 'in-memory' });
  let encodeError = null;
  const frameDur = 1e6 / fps;
  const again = repeat > 1 ? [] : null; // the encoded loop, kept to write it again
  const output = (chunk, meta) => {
    const data = new Uint8Array(chunk.byteLength);
    chunk.copyTo(data);
    const duration = chunk.duration ?? Math.round(frameDur);
    muxer.addVideoChunkRaw(data, chunk.type, chunk.timestamp, duration, meta);
    again?.push({ data, type: chunk.type, timestamp: chunk.timestamp, duration });
  };
  const encoder = new VideoEncoder({ output, error: (e) => { encodeError = e; } });
  encoder.configure(picked.config);
  const keyEvery = Math.max(1, Math.round(fps * 2));
  const bufs = {};
  let yuv = true;
  try {
    for (let i = 0; i < total; i++) {
      cancelled();
      if (encodeError) throw encodeError;
      draw(i);
      const timing = { timestamp: Math.round(i * frameDur), duration: Math.round(frameDur) };
      let frame = null;
      if (yuv) {
        try {
          frame = new VideoFrame(frameI420(r, watermark, size, bufs), { format: 'I420', codedWidth: size.width, codedHeight: size.height, colorSpace: I420_COLOR_SPACE, ...timing });
        } catch {
          yuv = false; // this browser only takes canvas frames
        }
      }
      if (!frame) frame = new VideoFrame(finished(r, watermark), timing);
      encoder.encode(frame, { keyFrame: i % keyEvery === 0 });
      frame.close();
      await encoderRoom(encoder, 4);
      if (i % 2 === 0) {
        onProgress?.((i + 1) / total);
        await nextTask();
      }
    }
    await encoder.flush();
    if (encodeError) throw encodeError;
  } finally {
    if (encoder.state !== 'closed') encoder.close();
  }
  // Again and again: it starts on a key frame, so each pass plays on from the one before.
  for (let k = 1; k < repeat; k++) {
    const shift = k * total * frameDur;
    for (const c of again) muxer.addVideoChunkRaw(c.data, c.type, Math.round(c.timestamp + shift), c.duration);
  }
  muxer.finalize();
  onProgress?.(1);
  return { blob: new Blob([target.buffer], { type: 'video/mp4' }), ext: 'mp4', codec: picked.config.codec, frames: total, repeat: again ? repeat : 1, ...size };
}

async function recordRealtime(state, size, { fps, total, bitrate, watermark, onProgress, signal }) {
  const r = prepare(state);
  renderFrame(r, state, 0, size);
  const stream = finished(r, watermark).captureStream(0);
  const track = stream.getVideoTracks()[0];
  const types = ['video/webm;codecs=vp9', 'video/webm;codecs=vp8', 'video/webm', 'video/mp4;codecs=avc1', 'video/mp4'];
  const mimeType = types.find((t) => MediaRecorder.isTypeSupported(t));
  if (!mimeType) throw new Error('Video recording is not supported in this browser.');
  const rec = new MediaRecorder(stream, { mimeType, videoBitsPerSecond: bitrate });
  const chunks = [];
  rec.ondataavailable = (e) => e.data.size && chunks.push(e.data);
  const stopped = new Promise((res) => (rec.onstop = res));
  rec.start(1000);
  const duration = state.anim.duration;
  const start = performance.now();
  try {
    for (let i = 0; i < total; i++) {
      if (signal?.aborted) throw new DOMException('Export cancelled', 'AbortError');
      renderAt(r, state, i, fps, duration, size);
      finished(r, watermark);
      track.requestFrame?.();
      onProgress?.((i + 1) / total);
      await wait(Math.max(0, start + ((i + 1) * 1000) / fps - performance.now()));
    }
  } finally {
    rec.stop();
    await stopped;
    track.stop();
  }
  const type = mimeType.split(';')[0];
  return { blob: new Blob(chunks, { type }), ext: type.split('/')[1], codec: mimeType, frames: total, realtime: true, ...size };
}

// ---------------------------------------------------------------------------- GIF

function readPixels(canvas, w, h) {
  const c = readPixels.c || (readPixels.c = document.createElement('canvas'));
  if (c.width !== w) c.width = w;
  if (c.height !== h) c.height = h;
  const ctx = c.getContext('2d', { willReadFrequently: true });
  ctx.drawImage(canvas, 0, 0, w, h);
  return ctx.getImageData(0, 0, w, h).data;
}

/** Animated GIF of the loop. `width` is the output width; height follows the canvas aspect. */
export async function exportGif(state, { width = 640, fps = 20, loops = 1, watermark = false, onProgress, signal } = {}) {
  await fontsReady(state); // its fonts and a preset's own picture
  const w = Math.max(16, Math.round(width));
  const h = Math.max(16, Math.round((w * state.canvas.height) / state.canvas.width));
  const size = { width: w, height: h };
  const duration = state.anim.duration;
  const total = Math.max(1, Math.round(duration * loops * fps));
  const delayCs = Math.max(2, Math.round(100 / fps));
  const r = prepare(state);

  // Palette from a handful of frames spread over the loop.
  const samples = [];
  for (let i = 0; i < 8; i++) {
    renderFrame(r, state, i / 8, size);
    samples.push(readPixels(finished(r, watermark), w, h).slice());
  }
  const writer = new GifWriter(w, h, buildPalette(samples), { delayCs });
  for (let i = 0; i < total; i++) {
    if (signal?.aborted) throw new DOMException('Export cancelled', 'AbortError');
    renderAt(r, state, i, fps, duration, size);
    writer.addFrame(readPixels(finished(r, watermark), w, h));
    onProgress?.((i + 1) / total);
    await nextTask();
  }
  return { blob: writer.finish(), ext: 'gif', frames: total, codec: 'gif', ...size };
}

// ---------------------------------------------------------------------------- wallpaper pack

export const PACK_SIZES = [
  { id: 'desktop4k', label: 'Desktop 4K', w: 3840, h: 2160 },
  { id: 'desktop', label: 'Desktop Full HD', w: 1920, h: 1080 },
  { id: 'ultrawide', label: 'Ultrawide', w: 3440, h: 1440 },
  { id: 'laptop', label: 'MacBook', w: 3024, h: 1964 },
  { id: 'phone', label: 'Phone', w: 1179, h: 2556 },
  { id: 'tablet', label: 'Tablet', w: 2048, h: 2732 },
  { id: 'square', label: 'Square', w: 2048, h: 2048 },
  { id: 'call', label: 'Video call', w: 1920, h: 1080 },
];

/** Render the same design at several device sizes and zip the images. */
export async function exportPack(state, loopT, { ids, format = 'png', quality = 0.92, onProgress, signal } = {}) {
  await fontsReady(state); // its fonts and a preset's own picture
  const chosen = PACK_SIZES.filter((p) => ids.includes(p.id));
  const files = [];
  const base = String(state.name || 'backdrop').toLowerCase().replace(/[^a-z0-9]+/g, '-').replace(/^-|-$/g, '') || 'backdrop';
  for (let i = 0; i < chosen.length; i++) {
    if (signal?.aborted) throw new DOMException('Export cancelled', 'AbortError');
    const p = chosen[i];
    const s = { ...state, canvas: { preset: 'custom', width: p.w, height: p.h } };
    const res = await exportImage(s, loopT, { format, scale: 1, quality });
    files.push({ name: `${base}-${p.id}-${res.width}x${res.height}.${res.ext}`, data: new Uint8Array(await res.blob.arrayBuffer()) });
    onProgress?.((i + 1) / chosen.length);
    await nextTask();
  }
  return { blob: zipStore(files), ext: 'zip', count: files.length };
}

// ---------------------------------------------------------------------------- live wallpaper

function f32ToBase64(f32) {
  const bytes = new Uint8Array(f32.buffer, f32.byteOffset, f32.byteLength);
  let bin = '';
  for (let i = 0; i < bytes.length; i += 0x8000) bin += String.fromCharCode.apply(null, bytes.subarray(i, i + 0x8000));
  return btoa(bin);
}

// Keyframes and pacing need the same frame code as the app. The modules are inlined as plain
// scripts (each in its own scope) so the file keeps working offline.
const FRAME_MODULES = ['color', 'curves', 'keyframes', 'luts', 'layers', 'frame'];
// Where those source files are: next to this file, or in /js/ when this runs from the bundled
// build (/build/, made by tools/build.mjs), which keeps no separate files.
const SOURCE_DIR = /\/build\//.test(import.meta.url) ? new URL('/js/', import.meta.url) : import.meta.url;
let bundlePromise = null;

function inlineModule(name, src) {
  const exported = [...src.matchAll(/^export\s+(?:async\s+)?(?:function\*?|const|let|class)\s+([A-Za-z_$][\w$]*)/gm)].map((m) => m[1]);
  const body = src
    .replace(/^import\s*\{([^}]*)\}\s*from\s*'\.\/([\w-]+)\.js';?\s*$/gm, (_, names, mod) => `const { ${names.replace(/\s+as\s+/g, ': ').trim()} } = M_${mod.replace(/-/g, '_')};`)
    .replace(/^export\s+(?=(?:async\s+)?(?:function|const|let|class)\b)/gm, '');
  return `const M_${name} = (() => {\n${body}\nreturn { ${exported.join(', ')} };\n})();`;
}

function frameBundle() {
  if (!bundlePromise) {
    bundlePromise = Promise.all(FRAME_MODULES.map(async (name) => {
      const res = await fetch(new URL(`./${name}.js`, SOURCE_DIR));
      if (!res.ok) throw new Error(`Could not load ${name}.js for the live wallpaper`);
      return inlineModule(name, await res.text());
    })).then((parts) => parts.join('\n')).catch((e) => {
      bundlePromise = null;
      throw e;
    });
  }
  return bundlePromise;
}

const needsFrameCode = (state) => (state.tracks?.length || 0) > 0 || (state.anim?.pace || 0) > 0 || !!state.image?.on || state.shape?.mode === 'garden' || !!state.text?.on
  || !!state.shadows?.items?.some((it) => it.type === 'picture' && it.asset);

/** A single self-contained HTML file that plays the animated background full screen. */
const esc = (v) => String(v ?? '').replace(/[<>&"]/g, (c) => ({ '<': '&lt;', '>': '&gt;', '&': '&amp;', '"': '&quot;' })[c]);

/** A web page's hero: a headline, a line of text and a button over the live design. */
function pageHero(page) {
  const dark = page.ink === 'dark';
  const ink = dark ? '#111114' : '#ffffff';
  const css = `
  .hero { position: fixed; inset: 0; display: grid; place-content: center; gap: 0; padding: 24px; text-align: center; color: ${ink}; font-family: ui-sans-serif, system-ui, -apple-system, "Segoe UI", Roboto, sans-serif; text-shadow: 0 1px 24px ${dark ? 'rgba(255,255,255,0.25)' : 'rgba(0,0,0,0.25)'}; }
  .hero h1 { margin: 0 auto 16px; max-width: 16ch; font-size: clamp(38px, 7vw, 92px); font-weight: 750; line-height: 1.02; letter-spacing: -0.035em; }
  .hero p { margin: 0 auto 30px; max-width: 40ch; font-size: clamp(16px, 2vw, 21px); line-height: 1.5; opacity: 0.86; }
  .hero a { justify-self: center; padding: 14px 28px; border-radius: 999px; background: ${ink}; color: ${dark ? '#ffffff' : '#111114'}; font-weight: 650; text-decoration: none; text-shadow: none; box-shadow: 0 10px 30px -10px rgba(0,0,0,0.45); transition: transform 0.2s; }
  .hero a:hover { transform: translateY(-2px); }`;
  const html = `<main class="hero">
  ${page.headline ? `<h1>${esc(page.headline)}</h1>` : ''}
  ${page.text ? `<p>${esc(page.text)}</p>` : ''}
  ${page.button ? `<a href="${esc(page.link || '#')}">${esc(page.button)}</a>` : ''}
</main>
`;
  return { css, html };
}

export async function exportHTML(state, { maxSide = 2560, fps = 60, loopT = 0, page = null } = {}) {
  // A web page brings its own words, so the design's text layer stays out of it.
  if (page && state.text?.on) {
    state = clone(state);
    state.text.on = false;
  }
  const animated = needsFrameCode(state);
  const bundle = animated ? await frameBundle() : '';
  const { grad, curves } = animated ? { grad: new Float32Array(4), curves: new Float32Array(4) } : bakeLuts(state);
  const json = JSON.stringify(state).replace(/</g, '\\u003c');
  // A preset's own pictures are files on the site: they go into the page itself, so it works offline,
  // as a file and at a live wallpaper link alike.
  const assetMap = assetUrls(usedAssets(state));
  for (const [id, url] of Object.entries(assetMap)) {
    if (!url.startsWith('/')) continue;
    try {
      const blob = await (await fetch(url)).blob();
      assetMap[id] = await new Promise((res, rej) => {
        const r = new FileReader();
        r.onload = () => res(r.result);
        r.onerror = rej;
        r.readAsDataURL(blob);
      });
    } catch {
      /* leave the address: it still works on the site */
    }
  }
  const assetsJson = JSON.stringify(assetMap).replace(/</g, '\\u003c');
  const fontCss = fontStylesheet(state);
  const title = String(state.name || 'Hueloop').replace(/[<>&"]/g, '');
  const hero = page ? pageHero(page) : null;
  const html = `<!doctype html>
<html lang="en">
<head>
<meta charset="utf-8">
<meta name="viewport" content="width=device-width, initial-scale=1">
<title>${page?.headline ? esc(page.headline) : `${title} · Hueloop live wallpaper`}</title>
${fontCss ? `<link rel="stylesheet" href="${fontCss}">\n` : ''}<style>
  html, body { margin: 0; height: 100%; overflow: hidden; background: #000; }
  canvas { position: fixed; inset: 0; width: 100vw; height: 100vh; object-fit: cover; display: block; }
  .err { color: #ccc; font: 14px system-ui, sans-serif; padding: 24px; }${hero ? hero.css : ''}
</style>
</head>
<body>
<canvas id="c"></canvas>
${hero ? hero.html : ''}<script>
"use strict";
// Generated by Hueloop. Options via URL: ?fps=30&max=1920&paused
const Renderer = ${Renderer.toString()};
${bundle}
const STATE = ${json};
const ASSETS = ${assetsJson};
const GRAD = "${f32ToBase64(grad)}";
const CURVES = "${f32ToBase64(curves)}";
(async function () {
  const dec = (b) => { const s = atob(b); const u = new Uint8Array(s.length); for (let i = 0; i < s.length; i++) u[i] = s.charCodeAt(i); return new Float32Array(u.buffer); };
  const q = new URLSearchParams(location.search);
  const FPS = Math.max(1, +(q.get('fps') || ${fps}));
  const MAX = Math.max(256, +(q.get('max') || ${maxSide}));
  const paused = q.has('paused') || STATE.output === 'still';
  const canvas = document.getElementById('c');
  let r;
  try { r = new Renderer(canvas); } catch (e) { document.body.innerHTML = '<p class="err">' + e.message + '</p>'; return; }
  const draw = ${animated
    ? '(t, pass = 0) => { const f = M_frame.prepareFrame(r, STATE, t, size.height, pass); r.render(f.state, f.t, size); }'
    : '(t) => r.render(STATE, t, size)'};
  ${animated ? '' : 'r.setGradient(dec(GRAD));\n  r.setCurves(dec(CURVES));'}
  // Words that must stay whole (Fit to canvas): the design takes the screen's own shape. Any other
  // design keeps its shape and covers the screen.
  const whole = !!(STATE.text && STATE.text.on && STATE.text.fit);
  let aspect = STATE.canvas.width / STATE.canvas.height;
  const measure = () => {
    if (whole) {
      STATE.canvas.width = Math.max(16, Math.round(STATE.canvas.height * innerWidth / Math.max(1, innerHeight)));
      aspect = STATE.canvas.width / STATE.canvas.height;
    }
    const dpr = Math.min(window.devicePixelRatio || 1, 2);
    const vw = innerWidth * dpr, vh = innerHeight * dpr;
    const w = Math.max(vw, vh * aspect), h = w / aspect;
    const k = Math.min(1, MAX / Math.max(w, h));
    return { width: Math.max(2, Math.round(w * k)), height: Math.max(2, Math.round(h * k)) };
  };
  let size = measure();
  ${animated ? `for (const id in ASSETS) M_layers.addAsset(ASSETS[id], id);
  M_layers.onLayersChange(() => paused && draw(${loopT}));
  await M_layers.whenAssetsReady(Object.keys(ASSETS));
  if (document.fonts) await document.fonts.ready;` : ''}
  addEventListener('resize', () => { size = measure(); if (paused) draw(${loopT}); });
  if (paused) { draw(${loopT});${animated ? ` if (M_layers.hasClock(STATE)) setInterval(() => draw(${loopT}), 1000);` : ''} return; }
  const t0 = performance.now();
  let last = -1e9;
  const tick = (now) => {
    requestAnimationFrame(tick);
    if (document.hidden || now - last < 1000 / FPS - 1.5) return;
    last = now;
    const loops = ((now - t0) / 1000) / STATE.anim.duration;
    draw(loops % 1, Math.floor(loops));
  };
  requestAnimationFrame(tick);
})();
</script>
</body>
</html>
`;
  return new Blob([html], { type: 'text/html' });
}

// ---------------------------------------------------------------------------- Figma and palette card

const toPng = (canvas) => new Promise((resolve, reject) =>
  canvas.toBlob((b) => (b ? resolve(b) : reject(new Error('The browser could not encode this image.'))), 'image/png'));
const toDataUrl = (blob) => new Promise((resolve, reject) => {
  const fr = new FileReader();
  fr.onload = () => resolve(fr.result);
  fr.onerror = () => reject(fr.error);
  fr.readAsDataURL(blob);
});
const xml = (v) => String(v ?? '').replace(/[<>&"']/g, (c) => ({ '<': '&lt;', '>': '&gt;', '&': '&amp;', '"': '&quot;', "'": '&apos;' })[c]);

/** One piece of text as real, editable SVG text, placed like the studio draws it. */
function svgTextItem(t, W, H, centered, name, loop) {
  const font = FONTS.find((f) => f.id === t.font) || FONTS[0];
  const content = resolveText(t.content, undefined, loop);
  if (!content) return '';
  const lines = (t.upper ? content.toUpperCase() : content).split('\n');
  const px = (t.size || 0.1) * H;
  const lineH = px * (t.lineHeight || 1.1);
  const weight = Math.round(t.weight || 600);
  const ctx = document.createElement('canvas').getContext('2d');
  ctx.font = `${t.italic ? 'italic ' : ''}${weight} ${px}px ${font.css}`;
  if ('letterSpacing' in ctx) ctx.letterSpacing = `${(t.spacing || 0) * px}px`;
  const maxW = Math.max(...lines.map((l) => ctx.measureText(l).width));
  const cx = (t.x ?? 0.5) * W;
  const cy = (t.y ?? 0.5) * H;
  const r2 = (v) => Math.round(v * 100) / 100;
  // The main text is placed by its middle; text blocks by the edge they are aligned to.
  const left = centered || !t.align || t.align === 'center' ? cx - maxW / 2 : t.align === 'right' ? cx - maxW : cx;
  const blockH = lineH * (lines.length - 1) + px * (centered ? 1.25 : 1.2);
  const top = cy - blockH / 2 + px * (centered ? 0.95 : 0.93);
  const anchor = t.align === 'left' ? 'start' : t.align === 'right' ? 'end' : 'middle';
  const x = t.align === 'left' ? left : t.align === 'right' ? left + maxW : left + maxW / 2;
  const spans = lines.map((l, i) => `      <tspan x="${r2(x)}" y="${r2(top + i * lineH)}">${xml(l)}</tspan>`).join('\n');
  const rotate = t.rotation ? ` transform="rotate(${r2(t.rotation)} ${r2(cx)} ${r2(cy)})"` : '';
  const pill = t.pill ? `    <rect x="${r2(left - px * 0.55)}" y="${r2(cy - blockH / 2 - px * 0.32)}" width="${r2(maxW + px * 1.1)}" height="${r2(blockH + px * 0.64)}" rx="${r2(Math.min((blockH + px * 0.64) / 2, px * 0.7))}" fill="${xml(t.bg || '#111111')}"/>\n` : '';
  return `  <g id="${xml(name)}"${rotate}${t.opacity < 1 ? ` opacity="${r2(t.opacity)}"` : ''}>
${pill}    <text font-family="${xml(font.css)}" font-size="${r2(px)}" font-weight="${weight}"${t.italic ? ' font-style="italic"' : ''} letter-spacing="${r2((t.spacing || 0) * px)}" text-anchor="${anchor}" fill="${xml(t.color || '#ffffff')}">
${spans}
    </text>
  </g>
`;
}

/** The text layer and its text blocks, each as its own named layer. */
function svgText(design, W, H, loopT = 0) {
  const state = fitText(design, loopT);
  const t = state.text;
  if (!t?.on) return '';
  const loop = { t: loopT, duration: state.anim?.duration };
  const label = (b) => `Text: ${String(resolveText(b.content, undefined, loop)).split('\n')[0].slice(0, 40)}`;
  return (t.content ? svgTextItem(t, W, H, true, t.blocks?.length ? label(t) : 'Text', loop) : '')
    + (t.blocks || []).map((b) => svgTextItem(b, W, H, false, label(b), loop)).join('');
}

/**
 * Figma-ready SVG: separate named layers that Figma, Illustrator and other editors keep when they
 * open it. "Design" is the picture (rendered without the text), "Text" is the text layer as real
 * editable text on top, and, when a design model is given, "Gradient (editable)" is a vector version
 * of the gradient under the picture: hide the picture to edit its colors.
 */
export async function exportFigmaSVG(state, loopT, { scale = 1, maxSide, watermark = false, model = null } = {}) {
  await fontsReady(state); // its fonts and a preset's own picture
  const r = prepare(state);
  const size = outputSize(state, scale, { max: maxSide });
  const bare = clone(state);
  if (bare.text) bare.text.on = false;
  renderFrame(r, bare, loopT, size);
  const png = await toPng(finished(r, watermark));
  const href = await toDataUrl(png);
  const { width: W, height: H } = size;
  let vector = '';
  let defs = '';
  if (model) {
    const parts = svgParts(model);
    const k = W / model.width;
    defs = parts.defs.join('\n');
    vector = `  <g id="Gradient (editable)" transform="scale(${Math.round(k * 10000) / 10000})">\n${parts.body.join('\n')}\n  </g>\n`;
  }
  const svg = `<?xml version="1.0" encoding="UTF-8"?>
<!-- ${xml(state.name || 'Hueloop')} · made with https://hueloop.app -->
<svg xmlns="http://www.w3.org/2000/svg" xmlns:xlink="http://www.w3.org/1999/xlink" viewBox="0 0 ${W} ${H}" width="${W}" height="${H}">
  <title>${xml(state.name || 'Hueloop')}</title>
${defs ? `  <defs>\n${defs}\n  </defs>\n` : ''}${vector}  <g id="Design">
    <image width="${W}" height="${H}" preserveAspectRatio="none" href="${href}" xlink:href="${href}"/>
  </g>
${svgText(state, W, H, loopT)}</svg>
`;
  return { blob: new Blob([svg], { type: 'image/svg+xml' }), width: W, height: H };
}

function roundRect(ctx, x, y, w, h, r) {
  ctx.beginPath();
  ctx.moveTo(x + r, y);
  ctx.arcTo(x + w, y, x + w, y + h, r);
  ctx.arcTo(x + w, y + h, x, y + h, r);
  ctx.arcTo(x, y + h, x, y, r);
  ctx.arcTo(x, y, x + w, y, r);
  ctx.closePath();
}

/** Shorten text with an ellipsis until it fits. */
function fit(ctx, text, max) {
  if (ctx.measureText(text).width <= max) return text;
  let s = text;
  while (s.length > 1 && ctx.measureText(`${s}…`).width > max) s = s.slice(0, -1);
  return `${s}…`;
}

/**
 * A palette card to share: the design on top, then every color as a swatch with its name, hex code,
 * RGB values and how white and black text read on it.
 */
export async function exportPaletteCard(state, loopT, { theme = 'light', watermark = false } = {}) {
  const colors = [];
  state.gradient.stops.slice().sort((a, b) => a.pos - b.pos).forEach((st) => {
    const hex = st.color.toLowerCase();
    if (!colors.includes(hex)) colors.push(hex);
  });
  const list = colors.slice(0, 10);
  const n = list.length;
  const W = 1600;
  const pad = 72;
  const inner = W - pad * 2;
  const imgH = 560;
  const gap = n > 6 ? 14 : 20;
  const sw = (inner - gap * (n - 1)) / n;
  const blockH = 190;
  // Image, title and count, swatches, then name, hex, RGB and the contrast pills under them.
  const H = pad + imgH + 84 + 38 + 44 + blockH + 129 + pad;
  const dark = theme === 'dark';
  const ink = dark ? '#f4f4f6' : '#16161a';
  const muted = dark ? '#9a9aa6' : '#6b6b76';
  const sans = 'ui-sans-serif, system-ui, -apple-system, "Segoe UI", Roboto, "Helvetica Neue", Arial, sans-serif';
  const mono = 'ui-monospace, "SF Mono", Menlo, Consolas, monospace';

  // The design, cropped to fill the top of the card.
  const aspect = state.canvas.width / state.canvas.height;
  const cover = aspect > inner / imgH ? { width: Math.round(imgH * aspect), height: imgH } : { width: inner, height: Math.round(inner / aspect) };
  const r = prepare(state);
  renderFrame(r, state, loopT, cover);
  const art = finished(r, watermark);

  const c = document.createElement('canvas');
  c.width = W;
  c.height = H;
  const ctx = c.getContext('2d');
  ctx.fillStyle = dark ? '#0e0e12' : '#f6f5f2';
  ctx.fillRect(0, 0, W, H);
  ctx.save();
  roundRect(ctx, pad, pad, inner, imgH, 28);
  ctx.clip();
  ctx.drawImage(art, (cover.width - inner) / 2, (cover.height - imgH) / 2, inner, imgH, pad, pad, inner, imgH);
  ctx.restore();

  let y = pad + imgH + 44 + 40;
  ctx.textBaseline = 'alphabetic';
  ctx.fillStyle = ink;
  ctx.font = `700 42px ${sans}`;
  ctx.fillText(fit(ctx, state.name || 'Untitled', inner - 320), pad, y);
  ctx.fillStyle = muted;
  ctx.font = `500 22px ${sans}`;
  ctx.textAlign = 'right';
  ctx.fillText('hueloop.app', W - pad, y);
  ctx.textAlign = 'left';
  y += 38;
  ctx.fillText(`${n} color${n === 1 ? '' : 's'}${colors.length > n ? ` (of ${colors.length})` : ''}`, pad, y);
  y += 44;

  list.forEach((hex, i) => {
    const x = pad + i * (sw + gap);
    ctx.fillStyle = hex;
    roundRect(ctx, x, y, sw, blockH, 20);
    ctx.fill();
    ctx.strokeStyle = dark ? 'rgba(255,255,255,0.12)' : 'rgba(0,0,0,0.08)';
    ctx.lineWidth = 2;
    ctx.stroke();
    const c2 = textContrast(hex);
    // "Aa" in the better text color, right on the swatch.
    ctx.fillStyle = c2.best === 'white' ? '#ffffff' : '#000000';
    ctx.font = `700 ${Math.min(30, sw * 0.18)}px ${sans}`;
    ctx.fillText('Aa', x + 16, y + blockH - 18);
    let ty = y + blockH + 38;
    ctx.fillStyle = ink;
    ctx.font = `700 ${n > 7 ? 19 : 23}px ${sans}`;
    ctx.fillText(fit(ctx, colorName(hex), sw), x, ty);
    ty += 28;
    ctx.fillStyle = ink;
    ctx.font = `500 ${n > 7 ? 16 : 19}px ${mono}`;
    ctx.fillText(hex.toUpperCase(), x, ty);
    ty += 25;
    const [rr, gg, bb] = hexToRgb(hex).map((v) => Math.round(v * 255));
    ctx.fillStyle = muted;
    ctx.font = `500 ${n > 7 ? 13 : 15}px ${mono}`;
    ctx.fillText(fit(ctx, `RGB ${rr} ${gg} ${bb}`, sw), x, ty);
    ty += 30;
    // Contrast pills: white text and black text on this color.
    let px = x;
    [['white', c2.white], ['black', c2.black]].forEach(([on, g]) => {
      const label = g.grade === 'AA Large' ? 'AA+' : g.grade;
      ctx.font = `700 ${n > 7 ? 12 : 14}px ${sans}`;
      const lw = ctx.measureText(label).width;
      const pw = 30 + 8 + lw + 10;
      if (px + pw > x + sw + 1) return;
      ctx.fillStyle = dark ? 'rgba(255,255,255,0.08)' : 'rgba(0,0,0,0.05)';
      roundRect(ctx, px, ty - 18, pw, 26, 8);
      ctx.fill();
      ctx.fillStyle = hex;
      roundRect(ctx, px + 3, ty - 15, 30, 20, 6);
      ctx.fill();
      ctx.fillStyle = on === 'white' ? '#ffffff' : '#000000';
      ctx.font = `700 ${n > 7 ? 11 : 12}px ${sans}`;
      ctx.fillText('Aa', px + 9, ty);
      ctx.fillStyle = g.grade === 'Fail' ? '#e5484d' : g.grade === 'AA Large' ? '#d9920a' : '#2f9e5b';
      ctx.font = `700 ${n > 7 ? 12 : 14}px ${sans}`;
      ctx.fillText(label, px + 38, ty);
      px += pw + 6;
    });
  });
  return { blob: await toPng(c), width: W, height: H };
}
