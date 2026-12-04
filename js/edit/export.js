// Edit: export. The photo as a PNG or JPG at full size, or the video as an MP4 (H.264, or VP9
// where H.264 can't) frame by frame: every frame is found in the clip, developed and finished like
// the preview, and its sound (trimmed, sped up or slowed down, louder or softer) goes with it.

import { exportRenderer, pickEncoderConfig, videoSupport, videoBitrate } from '../export.js';
import { rgbaToI420, I420_COLOR_SPACE } from '../yuv.js';
import { nextTask, encoderRoom } from '../yield.js';
import { pickAudio, encodeSound } from '../layout/export.js';
import { seek } from '../layout/media.js';
import { Develop, drawEdit } from './engine.js';
import { frameAspect, sizeFor, sizeForShort } from './model.js';
import { getLut } from './film.js';
import { Stylize } from './art/stylize.js';
import { artOn } from './art/styles.js';

/** The longest video Edit exports, in seconds. */
export const EDIT_VIDEO_MAX = 60;
/** The longest side of a picture exported with a Stylize style on. */
export const ART_MAX_SIDE = 4096;

let develop = null;
const exportDevelop = () => {
  if (!develop || develop.gl.isContextLost()) develop = new Develop();
  return develop;
};
let stylize = null;
let artSerial = 0;
const exportStylize = () => {
  if (!stylize || stylize.gl.isContextLost()) stylize = new Stylize();
  return stylize;
};

/**
 * A muted <video> of the clip at `url`, its first frame ready and its length known; null when the
 * browser can't play it. Clips recorded in a browser (WebM) often don't say how long they are, and
 * can't be sought through until they do: seeking far past the end makes the browser find out.
 */
export async function openClip(url) {
  const v = document.createElement('video');
  v.muted = true;
  v.playsInline = true;
  v.preload = 'auto';
  v.src = url;
  const ok = await new Promise((resolve) => {
    if (v.readyState >= 2) return resolve(true);
    v.addEventListener('loadeddata', () => resolve(true), { once: true });
    v.addEventListener('error', () => resolve(false), { once: true });
  });
  if (!ok || !v.videoWidth) return null;
  if (!Number.isFinite(v.duration)) {
    await new Promise((resolve) => {
      const done = () => {
        if (!Number.isFinite(v.duration)) return;
        v.removeEventListener('durationchange', done);
        clearTimeout(timer);
        resolve();
      };
      const timer = setTimeout(resolve, 8000);
      v.addEventListener('durationchange', done);
      v.currentTime = 1e7;
    });
    await seek(v, 0);
  }
  return v;
}

/** Seconds of the clip that play (from start to end), and how long the export runs at its speed. */
export function clipSpan(edit, duration) {
  const v = edit.video;
  const start = Math.max(0, Math.min(v.start || 0, duration));
  const end = v.end > start ? Math.min(v.end, duration) : duration;
  const speed = Math.min(4, Math.max(0.25, v.speed || 1));
  const length = Math.min(EDIT_VIDEO_MAX, (end - start) / speed);
  return { start, end: start + length * speed, speed, length };
}

/** A picture: the photo developed and finished at width × height. */
export async function exportPhoto(img, edit, { width, height, format = 'png', quality = 0.94, artTime = 0, artLoop = 0 }) {
  await getLut(edit.film.lut);
  const r = exportRenderer();
  const styled = artOn(edit.art);
  const sty = styled ? exportStylize() : null;
  const max = styled ? Math.min(r.maxSize, ART_MAX_SIDE, sty.gl.getParameter(sty.gl.MAX_TEXTURE_SIZE)) : r.maxSize;
  if (width > max || height > max) {
    const k = max / Math.max(width, height);
    width = Math.floor(width * k);
    height = Math.floor(height * k);
  }
  drawEdit(r, exportDevelop(), img, edit, { width, height, still: true });
  // The style is drawn from the finished picture, on its own canvas.
  const canvas = styled ? sty.render(r.canvas, edit.art, { width, height, time: artTime, loop: artLoop, id: `x${++artSerial}` }) : r.canvas;
  const type = format === 'jpg' ? 'image/jpeg' : 'image/png';
  const blob = await new Promise((resolve, reject) => canvas.toBlob((b) => (b ? resolve(b) : reject(new Error('The browser could not encode this picture.'))), type, quality));
  return { blob, ext: format === 'jpg' ? 'jpg' : 'png', width, height };
}

/** The picture's size for an export whose long side is `long` (a photo) or short side `short` (a video). */
export function exportSize(edit, srcW, srcH, { long, short }) {
  const a = frameAspect(edit, srcW, srcH);
  return short ? sizeForShort(a, short) : sizeFor(a, long);
}

/** The clip's sound, trimmed to what plays, at its speed and volume; null when it has none. */
async function clipSound(file, edit, span) {
  if (edit.video.muted || !(edit.video.volume > 0) || !file) return null;
  const OAC = window.OfflineAudioContext || window.webkitOfflineAudioContext;
  if (!OAC) return null;
  let decoded;
  try {
    decoded = await new OAC(2, 1, 48000).decodeAudioData(await file.arrayBuffer());
  } catch {
    return null; // a clip with no sound, or one this browser can't read
  }
  const rate = 48000;
  const ctx = new OAC(2, Math.max(1, Math.ceil(span.length * rate)), rate);
  const src = ctx.createBufferSource();
  src.buffer = decoded;
  src.playbackRate.value = span.speed;
  const gain = ctx.createGain();
  gain.gain.value = Math.min(2, edit.video.volume);
  src.connect(gain).connect(ctx.destination);
  src.start(0, span.start, span.length * span.speed);
  return ctx.startRendering();
}

/**
 * The edited video as an MP4. `url` is the clip, `file` the file it came from (for its sound).
 * Resolves to { blob, ext, width, height, seconds, sound }.
 */
export async function exportClip(url, file, edit, { width, height, fps = 30, onProgress, signal }) {
  if (!videoSupport().webcodecs) throw new Error('Video export needs a browser with WebCodecs: Chrome, Edge or Safari 17+.');
  const v = await openClip(url);
  if (!v) throw new Error('This video can’t be read in this browser.');
  await getLut(edit.film.lut);
  const span = clipSpan(edit, v.duration);
  const total = Math.max(1, Math.round(span.length * fps));
  const W = width - (width % 2);
  const H = height - (height % 2);

  const picked = await pickEncoderConfig('mp4', W, H, fps, videoBitrate(W, H, fps, 'high'));
  if (!picked) throw new Error(`This browser cannot encode MP4 at ${W} × ${H}. Try a smaller size.`);
  const sound = await clipSound(file, edit, span).catch(() => null);
  const audio = sound ? await pickAudio() : null;
  const mod = await import('../../vendor/mp4-muxer.mjs');
  const target = new mod.ArrayBufferTarget();
  const muxer = new mod.Muxer({
    target, video: { codec: picked.mux, width: W, height: H, frameRate: fps }, firstTimestampBehavior: 'offset', fastStart: 'in-memory',
    ...(sound && audio ? { audio: { codec: audio.mux, numberOfChannels: 2, sampleRate: sound.sampleRate } } : {}),
  });
  let error = null;
  const enc = new VideoEncoder({ output: (chunk, meta) => muxer.addVideoChunk(chunk, meta), error: (e) => (error = e) });
  enc.configure(picked.config);

  const r = exportRenderer();
  const dev = exportDevelop();
  const gl = r.gl;
  const sty = artOn(edit.art) ? exportStylize() : null;
  const artId = `x${++artSerial}`;
  // Each frame is copied out of the video first: a paused video handed straight to the graphics
  // card can keep showing an earlier frame after a seek in some browsers.
  const fk = Math.min(1, 4096 / Math.max(v.videoWidth, v.videoHeight));
  const still = document.createElement('canvas');
  still.width = Math.max(2, Math.round(v.videoWidth * fk));
  still.height = Math.max(2, Math.round(v.videoHeight * fk));
  const sctx = still.getContext('2d', { alpha: false });
  const raw = new Uint8Array(W * H * 4);
  let yuv = null;
  const keyEvery = Math.max(1, Math.round(fps * 2));
  try {
    for (let f = 0; f < total; f++) {
      if (signal?.aborted) throw new DOMException('Export cancelled', 'AbortError');
      if (error) throw error;
      const t = f / fps;
      await seek(v, Math.min(span.start + t * span.speed, Math.max(0, v.duration - 0.001)));
      sctx.drawImage(v, 0, 0, still.width, still.height);
      drawEdit(r, dev, still, edit, { width: W, height: H, time: t, seconds: span.length, fresh: true });
      if (sty) {
        sty.render(r.canvas, edit.art, { width: W, height: H, time: t, id: artId });
        sty.gl.bindFramebuffer(sty.gl.FRAMEBUFFER, null);
        sty.gl.readPixels(0, 0, W, H, sty.gl.RGBA, sty.gl.UNSIGNED_BYTE, raw);
      } else gl.readPixels(0, 0, W, H, gl.RGBA, gl.UNSIGNED_BYTE, raw);
      yuv = rgbaToI420(raw, W, H, { flipY: true, out: yuv });
      const frame = new VideoFrame(yuv, { format: 'I420', codedWidth: W, codedHeight: H, colorSpace: I420_COLOR_SPACE, timestamp: Math.round((f * 1e6) / fps), duration: Math.round(1e6 / fps) });
      enc.encode(frame, { keyFrame: f % keyEvery === 0 });
      frame.close();
      await encoderRoom(enc, 4);
      if (f % 2 === 0) {
        onProgress?.(((f + 1) / total) * 0.95);
        await nextTask();
      }
    }
    await enc.flush();
    if (error) throw error;
    if (sound && audio) await encodeSound(muxer, sound, audio.codec);
    muxer.finalize();
    onProgress?.(1);
    return { blob: new Blob([target.buffer], { type: 'video/mp4' }), ext: 'mp4', width: W, height: H, seconds: total / fps, sound: !!(sound && audio) };
  } finally {
    if (enc.state !== 'closed') enc.close();
    v.removeAttribute('src');
    v.load();
  }
}

/**
 * A photo whose style moves, as an MP4 that runs `seconds` long. The photo is developed and
 * finished once; only the style is drawn again for every frame.
 * Resolves to { blob, ext, width, height, seconds, sound: false }.
 */
export async function exportLoop(img, edit, { width, height, fps = 30, seconds = 5, onProgress, signal }) {
  if (!videoSupport().webcodecs) throw new Error('Video export needs a browser with WebCodecs: Chrome, Edge or Safari 17+.');
  await getLut(edit.film.lut);
  const W = width - (width % 2);
  const H = height - (height % 2);
  const total = Math.max(1, Math.round(seconds * fps));
  const picked = await pickEncoderConfig('mp4', W, H, fps, videoBitrate(W, H, fps, 'high'));
  if (!picked) throw new Error(`This browser cannot encode MP4 at ${W} × ${H}. Try a smaller size.`);
  const mod = await import('../../vendor/mp4-muxer.mjs');
  const target = new mod.ArrayBufferTarget();
  const muxer = new mod.Muxer({ target, video: { codec: picked.mux, width: W, height: H, frameRate: fps }, firstTimestampBehavior: 'offset', fastStart: 'in-memory' });
  let error = null;
  const enc = new VideoEncoder({ output: (chunk, meta) => muxer.addVideoChunk(chunk, meta), error: (e) => (error = e) });
  enc.configure(picked.config);
  const r = exportRenderer();
  drawEdit(r, exportDevelop(), img, edit, { width: W, height: H, still: true });
  // Kept as a plain picture: the renderer's own canvas may be cleared between frames.
  const base = document.createElement('canvas');
  base.width = W;
  base.height = H;
  base.getContext('2d', { alpha: false }).drawImage(r.canvas, 0, 0, W, H);
  const sty = exportStylize();
  const sgl = sty.gl;
  const artId = `x${++artSerial}`;
  const raw = new Uint8Array(W * H * 4);
  let yuv = null;
  const keyEvery = Math.max(1, Math.round(fps * 2));
  try {
    for (let f = 0; f < total; f++) {
      if (signal?.aborted) throw new DOMException('Export cancelled', 'AbortError');
      if (error) throw error;
      // The loop is as long as the video: its last frame leads into its first.
      sty.render(f === 0 ? base : null, edit.art, { width: W, height: H, time: f / fps, loop: total / fps, id: artId });
      sgl.bindFramebuffer(sgl.FRAMEBUFFER, null);
      sgl.readPixels(0, 0, W, H, sgl.RGBA, sgl.UNSIGNED_BYTE, raw);
      yuv = rgbaToI420(raw, W, H, { flipY: true, out: yuv });
      const frame = new VideoFrame(yuv, { format: 'I420', codedWidth: W, codedHeight: H, colorSpace: I420_COLOR_SPACE, timestamp: Math.round((f * 1e6) / fps), duration: Math.round(1e6 / fps) });
      enc.encode(frame, { keyFrame: f % keyEvery === 0 });
      frame.close();
      await encoderRoom(enc, 4);
      if (f % 2 === 0) {
        onProgress?.(((f + 1) / total) * 0.97);
        await nextTask();
      }
    }
    await enc.flush();
    if (error) throw error;
    muxer.finalize();
    onProgress?.(1);
    return { blob: new Blob([target.buffer], { type: 'video/mp4' }), ext: 'mp4', width: W, height: H, seconds: total / fps, sound: false };
  } finally {
    if (enc.state !== 'closed') enc.close();
  }
}
