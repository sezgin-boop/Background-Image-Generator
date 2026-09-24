// Export: still images, frame-exact looping video (WebCodecs + MP4/WebM muxers),
// and self-contained live-wallpaper HTML files.

import { Renderer } from './renderer.js';
import { bakeLuts } from './luts.js';

let shared = null;

function exportRenderer() {
  if (!shared) shared = new Renderer(document.createElement('canvas'), { preserveDrawingBuffer: true });
  return shared;
}

function prepare(state) {
  const r = exportRenderer();
  const { grad, curves } = bakeLuts(state);
  r.setGradient(grad);
  r.setCurves(curves);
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

/** Small preview image for preset cards. */
export function renderThumbnail(state, width, height, loopT = 0.12) {
  const r = prepare(state);
  r.render(state, loopT, { width, height });
  return r.canvas.toDataURL('image/jpeg', 0.86);
}

const MIME = { png: 'image/png', jpeg: 'image/jpeg', webp: 'image/webp' };

export async function exportImage(state, loopT, { format = 'png', scale = 1, quality = 0.92 } = {}) {
  const r = prepare(state);
  const size = outputSize(state, scale);
  r.render(state, loopT, size);
  const blob = await new Promise((resolve, reject) =>
    r.canvas.toBlob((b) => (b ? resolve(b) : reject(new Error('The browser could not encode this image.'))), MIME[format], quality));
  const ext = blob.type === 'image/jpeg' ? 'jpg' : blob.type.split('/')[1] || 'png';
  return { blob, ext, ...size };
}

// ---------------------------------------------------------------------------- video

const AVC = ['avc1.640034', 'avc1.640033', 'avc1.64002a', 'avc1.4d0034', 'avc1.4d0033', 'avc1.42e034', 'avc1.42e01f'];
const VP9 = ['vp09.00.51.08', 'vp09.00.41.08', 'vp09.00.31.08', 'vp09.00.10.08'];
const QUALITY_BPP = { standard: 0.06, high: 0.12, ultra: 0.25 };

export function videoSupport() {
  return {
    webcodecs: typeof VideoEncoder === 'function' && typeof VideoFrame === 'function',
    recorder: typeof MediaRecorder === 'function' && typeof HTMLCanvasElement.prototype.captureStream === 'function',
  };
}

async function pickEncoderConfig(container, width, height, fps, bitrate) {
  const list = container === 'mp4'
    ? [...AVC.map((c) => ({ codec: c, mux: 'avc' })), ...VP9.map((c) => ({ codec: c, mux: 'vp9' }))]
    : [...VP9.map((c) => ({ codec: c, mux: 'V_VP9' })), { codec: 'vp8', mux: 'V_VP8' }];
  for (const cand of list) {
    const config = { codec: cand.codec, width, height, bitrate, framerate: fps, latencyMode: 'quality' };
    if (cand.codec.startsWith('avc1')) config.avc = { format: 'avc' };
    try {
      const res = await VideoEncoder.isConfigSupported(config);
      if (res.supported) return { config: res.config || config, mux: cand.mux };
    } catch {
      /* try the next candidate */
    }
  }
  return null;
}

const wait = (ms) => new Promise((r) => setTimeout(r, ms));

/**
 * Render the loop frame by frame and encode it. Always frame-exact and seamless.
 * Returns { blob, ext, width, height, codec, frames }.
 */
export async function exportVideo(state, { container = 'mp4', scale = 1, fps = 30, loops = 1, quality = 'high', onProgress, signal } = {}) {
  const size = outputSize(state, scale, { even: true, max: 4096 });
  const bitrate = Math.min(150e6, Math.round(size.width * size.height * fps * (QUALITY_BPP[quality] || 0.12)));
  const duration = state.anim.duration;
  const total = Math.max(1, Math.round(duration * loops * fps));
  const support = videoSupport();

  if (!support.webcodecs) {
    if (!support.recorder) throw new Error('Video export needs a browser with WebCodecs or MediaRecorder (Chrome, Edge, Firefox or Safari 17+).');
    return recordRealtime(state, size, { fps, total, bitrate, onProgress, signal });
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
  const frameDur = 1e6 / fps;
  const keyEvery = Math.max(1, Math.round(fps * 2));
  try {
    for (let i = 0; i < total; i++) {
      if (signal?.aborted) throw new DOMException('Export cancelled', 'AbortError');
      if (encodeError) throw encodeError;
      const loopT = ((i / fps) / duration) % 1;
      r.render(state, loopT, size);
      const frame = new VideoFrame(r.canvas, { timestamp: Math.round(i * frameDur), duration: Math.round(frameDur) });
      encoder.encode(frame, { keyFrame: i % keyEvery === 0 });
      frame.close();
      while (encoder.encodeQueueSize > 4) await wait(2);
      if (i % 2 === 0) {
        onProgress?.((i + 1) / total);
        await wait(0);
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

async function recordRealtime(state, size, { fps, total, bitrate, onProgress, signal }) {
  const r = prepare(state);
  r.render(state, 0, size);
  const stream = r.canvas.captureStream(0);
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
      r.render(state, ((i / fps) / duration) % 1, size);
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

// ---------------------------------------------------------------------------- live wallpaper

function f32ToBase64(f32) {
  const bytes = new Uint8Array(f32.buffer, f32.byteOffset, f32.byteLength);
  let bin = '';
  for (let i = 0; i < bytes.length; i += 0x8000) bin += String.fromCharCode.apply(null, bytes.subarray(i, i + 0x8000));
  return btoa(bin);
}

/** A single self-contained HTML file that plays the animated background full screen. */
export function exportHTML(state, { maxSide = 2560, fps = 60 } = {}) {
  const { grad, curves } = bakeLuts(state);
  const json = JSON.stringify(state).replace(/</g, '\\u003c');
  const title = String(state.name || 'Backdrop').replace(/[<>&"]/g, '');
  const html = `<!doctype html>
<html lang="en">
<head>
<meta charset="utf-8">
<meta name="viewport" content="width=device-width, initial-scale=1">
<title>${title} · Backdrop live wallpaper</title>
<style>
  html, body { margin: 0; height: 100%; overflow: hidden; background: #000; }
  canvas { position: fixed; inset: 0; width: 100vw; height: 100vh; object-fit: cover; display: block; }
  .err { color: #ccc; font: 14px system-ui, sans-serif; padding: 24px; }
</style>
</head>
<body>
<canvas id="c"></canvas>
<script>
"use strict";
// Generated by Backdrop. Options via URL: ?fps=30&max=1920&paused
const Renderer = ${Renderer.toString()};
const STATE = ${json};
const GRAD = "${f32ToBase64(grad)}";
const CURVES = "${f32ToBase64(curves)}";
(function () {
  const dec = (b) => { const s = atob(b); const u = new Uint8Array(s.length); for (let i = 0; i < s.length; i++) u[i] = s.charCodeAt(i); return new Float32Array(u.buffer); };
  const q = new URLSearchParams(location.search);
  const FPS = Math.max(1, +(q.get('fps') || ${fps}));
  const MAX = Math.max(256, +(q.get('max') || ${maxSide}));
  const paused = q.has('paused');
  const canvas = document.getElementById('c');
  let r;
  try { r = new Renderer(canvas); } catch (e) { document.body.innerHTML = '<p class="err">' + e.message + '</p>'; return; }
  r.setGradient(dec(GRAD));
  r.setCurves(dec(CURVES));
  const aspect = STATE.canvas.width / STATE.canvas.height;
  const measure = () => {
    const dpr = Math.min(window.devicePixelRatio || 1, 2);
    const vw = innerWidth * dpr, vh = innerHeight * dpr;
    const w = Math.max(vw, vh * aspect), h = w / aspect;
    const k = Math.min(1, MAX / Math.max(w, h));
    return { width: Math.max(2, Math.round(w * k)), height: Math.max(2, Math.round(h * k)) };
  };
  let size = measure();
  addEventListener('resize', () => { size = measure(); if (paused) r.render(STATE, 0, size); });
  if (paused) { r.render(STATE, 0, size); return; }
  const t0 = performance.now();
  let last = -1e9;
  const tick = (now) => {
    requestAnimationFrame(tick);
    if (document.hidden || now - last < 1000 / FPS - 1.5) return;
    last = now;
    r.render(STATE, (((now - t0) / 1000) / STATE.anim.duration) % 1, size);
  };
  requestAnimationFrame(tick);
})();
</script>
</body>
</html>
`;
  return new Blob([html], { type: 'text/html' });
}
