// Layouts: export. Pictures (PNG or JPG, one per page, zipped for a carousel; PNGs can leave the
// background out, see-through), a PDF for LinkedIn
// document posts, and MP4 videos with the background moving (one per page; in a seamless carousel
// every page is cut from the same moving strip, so they line up frame by frame). On phones the files
// can go straight to the share sheet. Everything in Layouts is free, with no mark: free accounts get
// LAYOUT_EXPORTS_DAY exports a day (a whole carousel is one), Pro unlimited.

import { h, icon, toast, downloadBlob, slug, saveSheet, photosFiles } from '../ui/dom.js';
import { exportRenderer, pickEncoderConfig, videoSupport, videoBitrate, drawWatermark } from '../export.js';
import { renderFrame } from '../frame.js';
import { fontsReady } from '../layers.js';
import { LAYOUT_EXPORTS_DAY } from '../pro.js';
import { rgbaToI420, I420_COLOR_SPACE } from '../yuv.js';
import { nextTask, encoderRoom } from '../yield.js';
import { startJob } from '../ui/background-job.js';
import { offerShowcase } from '../showcase.js';
import { offerSignIn, PRO_ADDS } from '../ui/guest-export.js';
import { trackPreset } from '../track.js';
import { zipStore } from '../zip.js';
import { formatById, pageBg, timelineLength } from './doc.js';
import { drawPage, picturesReady, fontsReadyFor, bounds } from './draw.js';
import { bgState } from './bg.js';
import { jpegPdf } from './pdf.js';
import { beginExport as startVideos, exportAt, endExport as endVideos, videoLength, videoCount, pageSound, hasVideos, isVideo } from './media.js';
import { pageAnimated, docAnimated } from './anim.js';

const MIME = { png: 'image/png', jpg: 'image/jpeg' };


/** The squares that stand for "see-through" (mid grays, so white text and dark text both show). */
function checker(W, H, cell = 8) {
  const c = document.createElement('canvas');
  c.width = W;
  c.height = H;
  const x = c.getContext('2d');
  x.fillStyle = '#9b9ba3';
  x.fillRect(0, 0, W, H);
  x.fillStyle = '#7d7d86';
  for (let y = 0; y < H; y += cell) for (let i = (y / cell) % 2 ? cell : 0; i < W; i += cell * 2) x.fillRect(i, y, cell, cell);
  return c;
}

/** Things worth fixing before posting: empty photo frames, text where the app puts its buttons. */
export function layoutChecks(doc) {
  const out = [];
  const empty = doc.pages.reduce((n, p) => n + p.elements.filter((el) => el.type === 'photo' && (!el.src || el.src.startsWith('sample:')) && !el.hidden).length, 0);
  if (empty) out.push(`${empty === 1 ? 'A photo frame is' : `${empty} photo frames are`} still empty: they come out black. Add your photos, or delete the frames.`);
  const f = formatById(doc.format);
  if (f.safe && f.w === doc.w && f.h === doc.h) {
    const bad = doc.pages.filter((p) => p.elements.some((el) => {
      if (el.type !== 'text' || el.hidden) return false;
      const b = bounds([el]);
      return b.y < f.safe.top - 4 || b.y + b.h > doc.h - f.safe.bottom + 4;
    })).length;
    if (bad) out.push(`Some text sits where ${f.app} shows its own buttons and captions (${bad === 1 ? 'one page' : `${bad} pages`}). Turn on “Show app areas” to see them.`);
  }
  return out;
}

// ---------------------------------------------------------------- rendering

/**
 * Backgrounds for export, at full quality. In a seamless carousel the whole strip is drawn once per
 * moment and each page is cut from it; a strip wider than the GPU allows is drawn smaller.
 */
function bgRenderer(doc, W, H) {
  const r = exportRenderer();
  const n = doc.seamless ? doc.pages.length : 1;
  const k = Math.min(1, r.maxSize / (W * n), r.maxSize / H);
  const sw = Math.max(2, Math.floor(W * n * k));
  const sh = Math.max(2, Math.floor(H * k));
  const strip = document.createElement('canvas');
  strip.width = sw;
  strip.height = sh;
  const sctx = strip.getContext('2d');
  let cachedFor = '';
  return {
    /** Draw page i's background at moment t (and loop pass) onto ctx at W × H. */
    draw(ctx, i, t, pass = 0) {
      const key = doc.seamless ? `${t}|${pass}` : '';
      if (!doc.seamless || cachedFor !== key) {
        renderFrame(r, bgState(doc, doc.seamless ? 0 : i), t, { width: sw, height: sh }, pass);
        sctx.clearRect(0, 0, sw, sh);
        sctx.drawImage(r.canvas, 0, 0);
        cachedFor = key;
      }
      const col = doc.seamless ? i : 0;
      ctx.drawImage(strip, (col * sw) / n, 0, sw / n, sh, 0, 0, W, H);
    },
  };
}

/** Each page's elements drawn once (they don't move), for putting over every video frame. */
function overlays(doc, idx, W, H, brand) {
  return idx.map((i) => {
    const c = document.createElement('canvas');
    c.width = W;
    c.height = H;
    drawPage(c.getContext('2d'), doc, i, { scale: W / doc.w, brand });
    return c;
  });
}

async function ready(doc) {
  await Promise.all([picturesReady(doc.pages), fontsReadyFor(doc.pages), ...[doc.bg, ...doc.pages.map((p) => p.bg).filter(Boolean)].map((s) => fontsReady(s))]);
}

/** Pictures of pages. `clear`: no background, so a PNG is see-through around what is on the page. */
async function pagePictures(doc, idx, { scale = 1, format = 'png', clear = false, brand, mark = false, onProgress, signal }) {
  await ready(doc);
  const W = Math.round(doc.w * scale);
  const H = Math.round(doc.h * scale);
  const bg = clear ? null : bgRenderer(doc, W, H);
  const out = [];
  // Videos show the first frame of the part they play.
  await startVideos(doc.seamless ? doc.pages : idx.map((i) => doc.pages[i]));
  try {
    for (let k = 0; k < idx.length; k++) {
      if (signal?.aborted) throw new DOMException('Export cancelled', 'AbortError');
      const i = idx[k];
      const c = document.createElement('canvas');
      c.width = W;
      c.height = H;
      const ctx = c.getContext('2d');
      bg?.draw(ctx, i, doc.bgTime);
      drawPage(ctx, doc, i, { scale: W / doc.w, brand });
      // Exported without an account: the small "Made with hueloop.app" mark.
      if (mark) drawWatermark(ctx, W, H);
      const blob = await new Promise((resolve, reject) => c.toBlob((b) => (b ? resolve(b) : reject(new Error('The browser could not encode this picture.'))), MIME[format], 0.94));
      out.push({ blob, i, W, H });
      onProgress?.((k + 1) / idx.length);
      await nextTask();
    }
  } finally {
    endVideos();
  }
  return out;
}

/** An audio codec this browser can encode for MP4 (AAC where it can, else Opus), or null. */
export async function pickAudio() {
  if (typeof AudioEncoder === 'undefined' || typeof AudioData === 'undefined') return null;
  for (const [codec, mux] of [['mp4a.40.2', 'aac'], ['opus', 'opus']]) {
    try {
      if ((await AudioEncoder.isConfigSupported({ codec, sampleRate: 48000, numberOfChannels: 2, bitrate: 192000 })).supported) return { codec, mux };
    } catch {
      /* not this one */
    }
  }
  return null;
}

/** Encode a sound (an AudioBuffer) into a muxer's audio track. */
export async function encodeSound(muxer, buf, codec) {
  let err = null;
  const enc = new AudioEncoder({ output: (chunk, meta) => muxer.addAudioChunk(chunk, meta), error: (e) => (err = e) });
  enc.configure({ codec, sampleRate: buf.sampleRate, numberOfChannels: 2, bitrate: 192000 });
  const L = buf.getChannelData(0);
  const R = buf.numberOfChannels > 1 ? buf.getChannelData(1) : L;
  const n = 4800;
  for (let i = 0; i < buf.length; i += n) {
    if (err) throw err;
    const len = Math.min(n, buf.length - i);
    const data = new Float32Array(len * 2);
    data.set(L.subarray(i, i + len), 0);
    data.set(R.subarray(i, i + len), len);
    const ad = new AudioData({ format: 'f32-planar', sampleRate: buf.sampleRate, numberOfFrames: len, numberOfChannels: 2, timestamp: Math.round((i / buf.sampleRate) * 1e6), data });
    enc.encode(ad);
    ad.close();
    await encoderRoom(enc, 8);
  }
  await enc.flush();
  enc.close();
  if (err) throw err;
}

// ---------------------------------------------------------------- where video frames go

/** An MP4 (H.264, or VP9 where H.264 can't) with the page's sound, if it has any. */
async function mp4Sink(W, H, fps, sound, audio) {
  const picked = await pickEncoderConfig('mp4', W, H, fps, videoBitrate(W, H, fps, 'high'));
  if (!picked) throw new Error('This browser cannot encode MP4 at this size.');
  const mod = await import('../../vendor/mp4-muxer.mjs');
  const target = new mod.ArrayBufferTarget();
  const muxer = new mod.Muxer({
    target, video: { codec: picked.mux, width: W, height: H, frameRate: fps }, firstTimestampBehavior: 'offset', fastStart: 'in-memory',
    ...(sound && audio ? { audio: { codec: audio.mux, numberOfChannels: 2, sampleRate: sound.sampleRate } } : {}),
  });
  let error = null;
  let yuv = null;
  const enc = new VideoEncoder({ output: (chunk, meta) => muxer.addVideoChunk(chunk, meta), error: (e) => (error = e) });
  enc.configure(picked.config);
  return {
    async add(rgba, f, key) {
      if (error) throw error;
      yuv = rgbaToI420(rgba, W, H, { out: yuv });
      const frame = new VideoFrame(yuv, { format: 'I420', codedWidth: W, codedHeight: H, colorSpace: I420_COLOR_SPACE, timestamp: Math.round((f * 1e6) / fps), duration: Math.round(1e6 / fps) });
      enc.encode(frame, { keyFrame: key });
      frame.close();
      await encoderRoom(enc, 4);
    },
    async finish() {
      await enc.flush();
      if (error) throw error;
      if (sound && audio) await encodeSound(muxer, sound, audio.codec);
      enc.close();
      muxer.finalize();
      return { blob: new Blob([target.buffer], { type: 'video/mp4' }), ext: 'mp4', codec: picked.config.codec };
    },
    close() {
      if (enc.state !== 'closed') enc.close();
    },
  };
}

/** VP9 (or VP8) settings this browser can encode at W × H, for a see-through WebM; or null. */
export async function alphaWebmConfig(W, H, fps) {
  if (typeof VideoEncoder !== 'function') return null;
  return pickEncoderConfig('webm', W - (W % 2), H - (H % 2), fps, videoBitrate(W, H, fps, 'high'));
}

/** EBML for a block's alpha: BlockMore { BlockAddID 1, BlockAdditional <alpha frame> }. */
function alphaAddition(data) {
  const size8 = (n) => {
    const b = new Uint8Array(8);
    b[0] = 0x01;
    let v = n;
    for (let i = 7; i >= 1; i--) {
      b[i] = v & 0xff;
      v = Math.floor(v / 256);
    }
    return b;
  };
  const addId = Uint8Array.of(0xee, 0x81, 0x01);
  const add = [Uint8Array.of(0xa5), size8(data.length), data];
  const inner = addId.length + 1 + 8 + data.length;
  const parts = [Uint8Array.of(0xa6), size8(inner), addId, ...add];
  const out = new Uint8Array(parts.reduce((a, p) => a + p.length, 0));
  let o = 0;
  for (const p of parts) {
    out.set(p, o);
    o += p.length;
  }
  return out;
}

/**
 * A see-through WebM: the colors in one VP9 stream and the see-through-ness in a second one, kept
 * with each frame (how WebM carries alpha). Chrome, Edge and Firefox play it with its alpha, and
 * so do websites, Canva and OBS.
 */
async function webmAlphaSink(W, H, fps, sound) {
  const picked = await alphaWebmConfig(W, H, fps);
  if (!picked) throw new Error('This browser cannot encode WebM video. Choose PNG frames instead.');
  const mod = await import('../../vendor/webm-muxer.mjs');
  let audio = null;
  if (sound && typeof AudioEncoder === 'function') {
    try {
      if ((await AudioEncoder.isConfigSupported({ codec: 'opus', sampleRate: 48000, numberOfChannels: 2, bitrate: 160000 })).supported) audio = { codec: 'opus' };
    } catch {
      /* no sound then */
    }
  }
  const color = [];
  const alpha = [];
  let error = null;
  const keep = (list) => (chunk, meta) => {
    const data = new Uint8Array(chunk.byteLength);
    chunk.copyTo(data);
    list.push({ data, type: chunk.type, ts: chunk.timestamp, meta });
  };
  const encC = new VideoEncoder({ output: keep(color), error: (e) => (error = e) });
  const encA = new VideoEncoder({ output: keep(alpha), error: (e) => (error = e) });
  encC.configure(picked.config);
  // The see-through-ness is simpler than the picture: fewer bits do.
  encA.configure({ ...picked.config, bitrate: Math.round((picked.config.bitrate || 8e6) * 0.4) });
  let yuv = null;
  let ayuv = null;
  return {
    async add(rgba, f, key) {
      if (error) throw error;
      bleedEdges(rgba, W, H);
      yuv = rgbaToI420(rgba, W, H, { out: yuv });
      ayuv = alphaI420(rgba, W, H, ayuv);
      const ts = Math.round((f * 1e6) / fps);
      const dur = Math.round(1e6 / fps);
      const a = new VideoFrame(yuv, { format: 'I420', codedWidth: W, codedHeight: H, colorSpace: I420_COLOR_SPACE, timestamp: ts, duration: dur });
      const b = new VideoFrame(ayuv, { format: 'I420', codedWidth: W, codedHeight: H, colorSpace: { ...I420_COLOR_SPACE, fullRange: true }, timestamp: ts, duration: dur });
      encC.encode(a, { keyFrame: key });
      encA.encode(b, { keyFrame: key });
      a.close();
      b.close();
      await encoderRoom(encC, 4);
      await encoderRoom(encA, 4);
    },
    async finish() {
      await Promise.all([encC.flush(), encA.flush()]);
      if (error) throw error;
      encC.close();
      encA.close();
      const target = new mod.ArrayBufferTarget();
      const muxer = new mod.Muxer({
        target, video: { codec: picked.mux, width: W, height: H, frameRate: fps, alpha: true }, firstTimestampBehavior: 'offset',
        ...(audio ? { audio: { codec: 'A_OPUS', numberOfChannels: 2, sampleRate: sound.sampleRate } } : {}),
      });
      const byTs = new Map(alpha.map((c) => [c.ts, c]));
      for (const c of color) {
        const al = byTs.get(c.ts);
        muxer.addVideoChunkRaw(c.data, c.type, c.ts, c.meta, al ? alphaAddition(al.data) : undefined);
      }
      if (audio) await encodeSound(muxer, sound, audio.codec);
      muxer.finalize();
      return { blob: new Blob([target.buffer], { type: 'video/webm' }), ext: 'webm', codec: picked.config.codec };
    },
    close() {
      for (const e of [encC, encA]) if (e.state !== 'closed') e.close();
    },
  };
}

/** Every frame as a see-through PNG, for video apps that take an image sequence. */
function framesSink(W, H) {
  const c = document.createElement('canvas');
  c.width = W;
  c.height = H;
  const x = c.getContext('2d');
  const frames = [];
  return {
    async add(rgba) {
      x.putImageData(new ImageData(rgba, W, H), 0, 0);
      frames.push(await new Promise((resolve, reject) => c.toBlob((b) => (b ? resolve(b) : reject(new Error('The browser could not encode a frame.'))), 'image/png')));
    },
    async finish() {
      return { frames, ext: 'png' };
    },
    close() {},
  };
}

/**
 * Where a picture is see-through, its colors are taken from what is next to it: the encoder blurs
 * colors a little, and black there would show as a dark rim around everything.
 */
function bleedEdges(px, W, H) {
  for (let pass = 0; pass < 2; pass++) {
    for (let y = 0; y < H; y++) {
      const row = y * W * 4;
      for (let x = 0; x < W; x++) {
        const i = row + x * 4;
        if (px[i + 3] > 8) continue;
        // The first neighbour that shows: right, left, below, above.
        const n = x + 1 < W && px[i + 7] > 8 ? i + 4 : x > 0 && px[i - 1] > 8 ? i - 4 : y + 1 < H && px[i + W * 4 + 3] > 8 ? i + W * 4 : y > 0 && px[i - W * 4 + 3] > 8 ? i - W * 4 : -1;
        if (n < 0) continue;
        px[i] = px[n];
        px[i + 1] = px[n + 1];
        px[i + 2] = px[n + 2];
        px[i + 3] = 9; // shows nothing still (the alpha stream has it), but lends its color on
      }
    }
  }
}

/** An I420 frame whose brightness is the alpha (how a WebM's alpha stream is made). */
function alphaI420(px, W, H, out) {
  const ySize = W * H;
  const cSize = (W >> 1) * (H >> 1);
  const buf = out && out.length === ySize + 2 * cSize ? out : new Uint8ClampedArray(ySize + 2 * cSize);
  for (let i = 0; i < ySize; i++) {
    const a = px[i * 4 + 3];
    buf[i] = a <= 9 ? 0 : a; // the colors lent to see-through edges stay see-through
  }
  buf.fill(128, ySize);
  return buf;
}

/**
 * Videos, one per page: `loops` loops of the background long, or (`loops` 'video') as long as the
 * longest video on them (60 s at most). All pages are encoded together, frame by frame, so a
 * seamless strip is drawn only once per frame. Videos in frames step along with the export, and
 * their sound (each page's own, mixed) goes into its file. `clear`: no background, see-through
 * around everything: a WebM, or (`frames`) every frame as a PNG.
 */
async function pageVideos(doc, idx, { fps = 30, loops = 1, brand, mark = false, onProgress, signal, clear = false, frames = false }) {
  const support = videoSupport();
  if (!support.webcodecs && !(clear && frames)) throw new Error('Video export needs a browser with WebCodecs: Chrome, Edge or Safari 17+.');
  await ready(doc);
  const W = doc.w - (doc.w % 2);
  const H = doc.h - (doc.h % 2);
  const dur = timelineLength(doc, idx[0]);
  const pages = idx.map((i) => doc.pages[i]);
  const vlen = videoLength(pages);
  const seconds = loops === 'video' && vlen ? vlen : dur * (Number(loops) || 1);
  const total = Math.max(1, Math.round(seconds * fps));
  // Each page's sound (its videos', mixed), where it has any and the browser can encode it.
  if (frames && total * idx.length > 900) throw new Error(`That is ${total * idx.length} frames: PNG frames go up to 900 (30 seconds at 30 fps). Pick a shorter length, fewer pages or 30 fps.`);
  const sounds = frames ? pages.map(() => null) : await Promise.all(pages.map((p) => pageSound([p], total / fps).catch(() => null)));
  const audio = !clear && sounds.some(Boolean) ? await pickAudio() : null;
  const outs = [];
  try {
    for (let k = 0; k < idx.length; k++) {
      outs.push(clear ? (frames ? framesSink(W, H) : await webmAlphaSink(W, H, fps, sounds[k])) : await mp4Sink(W, H, fps, sounds[k], audio));
    }
  } catch (e) {
    outs.forEach((o) => o.close());
    throw e;
  }
  // Pages with a video or animations on them are drawn again every frame; the others' elements once.
  const hasVid = (i) => [i - 1, i, i + 1].some((j) => (j === i || doc.seamless) && doc.pages[j]?.elements.some((el) => el.type === 'photo' && isVideo(el.src)));
  const animated = (i) => [i - 1, i, i + 1].some((j) => (j === i || doc.seamless) && pageAnimated(doc.pages[j]));
  const moving = idx.map((i) => hasVid(i) || animated(i));
  const lens = idx.map((i) => timelineLength(doc, i));
  const vids = moving.some(Boolean) ? await startVideos(doc.seamless ? doc.pages : pages) : [];
  const ovs = overlays(doc, idx, W, H, brand);
  const bg = clear ? null : bgRenderer(doc, W, H);
  // A still background is drawn once.
  const stills = clear || doc.motion ? null : idx.map((i) => {
    const c = document.createElement('canvas');
    c.width = W;
    c.height = H;
    bg.draw(c.getContext('2d'), i, doc.bgTime);
    return c;
  });
  const c = document.createElement('canvas');
  c.width = W;
  c.height = H;
  const ctx = c.getContext('2d', { willReadFrequently: true });
  const keyEvery = Math.max(1, Math.round(fps * 2));
  try {
    for (let f = 0; f < total; f++) {
      if (signal?.aborted) throw new DOMException('Export cancelled', 'AbortError');
      if (vids.length) await exportAt(vids, f / fps);
      const x = f / fps / dur;
      const pass = Math.floor(x + 1e-9);
      const t = Math.max(0, x - pass);
      for (let k = 0; k < idx.length; k++) {
        if (clear) ctx.clearRect(0, 0, W, H);
        else if (stills) ctx.drawImage(stills[k], 0, 0);
        else {
          // Pages with their own backgrounds are drawn at their own loop length.
          const own = !doc.seamless && pageBg(doc, doc.pages[idx[k]]).anim?.duration;
          let tt = t;
          let pp = pass;
          if (own && own !== dur) {
            const xx = f / fps / own;
            pp = Math.floor(xx + 1e-9);
            tt = Math.max(0, xx - pp);
          }
          bg.draw(ctx, idx[k], tt, pp);
        }
        if (moving[k]) drawPage(ctx, doc, idx[k], { scale: W / doc.w, brand, time: (f / fps) % lens[k], dur: lens[k] });
        else ctx.drawImage(ovs[k], 0, 0);
        if (mark) drawWatermark(ctx, W, H);
        await outs[k].add(ctx.getImageData(0, 0, W, H).data, f, f % keyEvery === 0);
      }
      if (f % 2 === 0) {
        onProgress?.(((f + 1) / total) * 0.95);
        await nextTask();
      }
    }
    const done = [];
    for (let k = 0; k < outs.length; k++) done.push({ ...(await outs[k].finish()), i: idx[k], W, H, seconds: total / fps, sound: !!sounds[k] });
    return done;
  } finally {
    outs.forEach((o) => o.close());
    if (vids.length) endVideos();
  }
}

// ---------------------------------------------------------------- the window

export function createLayoutExport({ store, pro, account, getBrand, setBusy }) {
  const isPro = () => !!pro?.isPro();
  const prefs = { kind: 'png', pages: 'all', scale: 1, loops: 1, fps: 30, clear: false, clearAs: 'webm' };
  let webmOk = null; // can this browser make a see-through WebM (null: not asked yet)

  const kindSeg = h('div', { class: 'segmented lp-kinds' });
  const pagesSeg = h('div', { class: 'segmented' });
  const scaleSeg = h('div', { class: 'segmented' });
  const loopsSel = h('select', { 'aria-label': 'Length' });
  const fpsSeg = h('div', { class: 'segmented' });
  const pagesRow = h('div', { class: 'ctl ctl-seg' }, h('label', { class: 'ctl-label' }, 'Pages'), pagesSeg);
  const scaleRow = h('div', { class: 'ctl ctl-seg' }, h('label', { class: 'ctl-label' }, 'Size'), scaleSeg);
  const loopsRow = h('div', { class: 'ctl ctl-inline' }, h('label', { class: 'ctl-label' }, 'Length'), h('div', { class: 'select-wrap' }, loopsSel, icon('chevron', 14)));
  const fpsRow = h('div', { class: 'ctl ctl-seg' }, h('label', { class: 'ctl-label' }, 'Frame rate'), fpsSeg);
  // PNG and video: leave the background out (see-through), for a sticker, a logo or a layer elsewhere.
  const clearIn = h('input', { type: 'checkbox' });
  clearIn.addEventListener('change', () => {
    prefs.clear = clearIn.checked;
    render();
  });
  const clearNote = h('small');
  const clearRow = h('label', { class: 'lp-switch lp-exp-clear' }, clearIn, h('span', { class: 'lp-switch-ui' }), h('span', null, h('b', null, 'Transparent background'), clearNote));
  const clearAsSeg = h('div', { class: 'segmented' });
  const clearAsRow = h('div', { class: 'ctl ctl-seg' }, h('label', { class: 'ctl-label' }, 'As'), clearAsSeg);
  const how = h('p', { class: 'lead lp-how' });
  const checks = h('ul', { class: 'lp-checks' });
  const quotaNote = h('p', { class: 'note quota-note' });
  const strip = h('div', { class: 'lp-exp-strip' });
  const progress = h('div', { class: 'progress', hidden: true }, h('div', { class: 'progress-track' }, h('div', { class: 'progress-bar' })), h('span', { class: 'progress-text' }));
  const goBtn = h('button', { type: 'button', class: 'btn primary wide', onclick: () => run('download') });
  const shareBtn = h('button', { type: 'button', class: 'btn wide', onclick: () => run('share') }, icon('send', 16), 'Share');
  const cancelBtn = h('button', { type: 'button', class: 'btn wide', hidden: true, onclick: () => abort?.abort() }, 'Cancel');
  const closeBtn = h('button', { class: 'icon-btn', type: 'button', 'aria-label': 'Close', onclick: () => close() }, icon('close', 16));
  const modal = h('div', { class: 'modal lp-exp-modal', role: 'dialog', 'aria-modal': 'true', 'aria-labelledby': 'lp-exp-title' },
    h('header', { class: 'modal-head' }, h('h2', { id: 'lp-exp-title' }, 'Export'), closeBtn),
    h('div', { class: 'tab-pane' }, strip, kindSeg, how, pagesRow, scaleRow, clearRow, clearAsRow, loopsRow, fpsRow, checks, quotaNote, progress,
      h('div', { class: 'btn-row lp-exp-btns' }, goBtn, shareBtn, cancelBtn)));
  const backdrop = h('div', { class: 'modal-backdrop', hidden: true }, modal);
  document.body.append(backdrop);
  // Closing while it exports leaves it running in the background (see background-job.js).
  backdrop.addEventListener('pointerdown', (e) => e.target === backdrop && close());
  document.addEventListener('keydown', (e) => !backdrop.hidden && e.key === 'Escape' && close());

  const canShareFiles = (() => {
    try {
      return !!navigator.canShare && navigator.canShare({ files: [new File([new Blob(['x'], { type: 'image/png' })], 'x.png', { type: 'image/png' })] });
    } catch {
      return false;
    }
  })();

  let busy = false;
  let abort = null;
  let job = null;
  // The board rests while this window is open on an export and plays again once it's closed: the
  // export goes on behind while you work (it has its own renderer and video players).
  const syncBusy = () => setBusy?.(busy && !backdrop.hidden);

  function seg(el, options, key, onSet) {
    el.replaceChildren(...options.map((o) => h('button', {
      type: 'button', class: `seg-btn${prefs[key] === o.value ? ' active' : ''}`, disabled: o.disabled || null, title: o.title || '',
      onclick: () => {
        prefs[key] = o.value;
        onSet?.();
        render();
      },
    }, o.icon ? icon(o.icon, 14) : null, o.label)));
  }

  function render() {
    const d = store.doc;
    const f = formatById(d.format);
    const n = d.pages.length;
    const withVideos = hasVideos(d);
    const withAnims = docAnimated(d);
    const canVideo = d.motion || withVideos || withAnims;
    if (!canVideo && prefs.kind === 'mp4') prefs.kind = 'png';
    if (n < 2 && prefs.kind === 'pdf') prefs.kind = 'png';
    seg(kindSeg, [
      { value: 'png', label: 'PNG', icon: 'image', title: 'Pictures, best quality' },
      { value: 'jpg', label: 'JPG', icon: 'image', title: 'Pictures, smaller files' },
      { value: 'mp4', label: 'Video', icon: 'film', title: canVideo ? 'MP4 with the background, your animations and your videos moving' : 'Turn on Animated in Background, animate something, or add a video to export video', disabled: !canVideo },
      { value: 'pdf', label: 'PDF', icon: 'file', title: n > 1 ? 'One PDF, a page per slide (LinkedIn carousels)' : 'For layouts with several pages', disabled: n < 2 },
    ], 'kind');
    seg(pagesSeg, [{ value: 'all', label: n > 1 ? `All ${n} pages` : 'This page' }, ...(n > 1 ? [{ value: 'one', label: `Page ${store.page + 1}` }] : [])], 'pages');
    if (n < 2) prefs.pages = 'all';
    seg(scaleSeg, [{ value: 1, label: `${d.w} × ${d.h}` }, { value: 2, label: `${d.w * 2} × ${d.h * 2}`, title: 'Twice as sharp' }], 'scale');
    const dur = timelineLength(d, store.page);
    const maxLoops = Math.max(1, Math.floor(60 / dur));
    // With videos, a video export can last as long as they do (the longest, 60 s at most).
    const expPages = prefs.pages === 'all' ? d.pages : [d.pages[store.page]];
    const vlen = videoLength(expPages);
    loopsSel.replaceChildren(
      ...(vlen ? [h('option', { value: 'video' }, `${Math.round(vlen * 10) / 10} s (as long as your video${videoCount(d) > 1 ? 's' : ''})`)] : []),
      ...(d.motion || withAnims ? Array.from({ length: Math.min(6, maxLoops) }, (_, i) => h('option', { value: String(i + 1) }, `${Math.round(dur * (i + 1) * 10) / 10} s${i ? ` (${i + 1} loops)` : ' (one loop)'}`)) : []));
    if (vlen && (prefs.loops === 'video' || !prefs.loopsChosen || !(d.motion || withAnims))) prefs.loops = 'video';
    else if (prefs.loops === 'video') prefs.loops = 1;
    if (prefs.loops !== 'video') prefs.loops = Math.min(prefs.loops, maxLoops);
    loopsSel.value = String(prefs.loops);
    seg(fpsSeg, [{ value: 30, label: '30 fps' }, { value: 60, label: '60 fps' }], 'fps');
    const video = prefs.kind === 'mp4';
    const clear = (prefs.kind === 'png' || video) && prefs.clear;
    clearRow.hidden = prefs.kind !== 'png' && !video;
    clearIn.checked = prefs.clear;
    const solids = d.pages.some((p) => p.elements.some((el) => el.type === 'solid' && !el.hidden));
    clearNote.textContent = `No background: only your photos, text, shapes and icons, see-through around them.${solids ? ' 3D shapes are part of the background, so they stay out too.' : ''}`;
    // A see-through video: a WebM where the browser can make one, or every frame as a PNG.
    if (webmOk === false) prefs.clearAs = 'frames';
    seg(clearAsSeg, [
      { value: 'webm', label: 'WebM video', disabled: webmOk === false, title: webmOk === false ? 'This browser can’t make WebM videos: use Chrome or Edge, or take PNG frames' : 'Plays see-through in Chrome, Edge and Firefox, on websites, in Canva and OBS' },
      { value: 'frames', label: 'PNG frames', title: 'Every frame as a see-through PNG, for Premiere, After Effects, DaVinci Resolve or Final Cut' },
    ], 'clearAs');
    clearAsRow.hidden = !(video && prefs.clear);
    const frames = video && prefs.clear && prefs.clearAs === 'frames';
    scaleRow.hidden = video;
    loopsRow.hidden = !video;
    fpsRow.hidden = !video;
    pagesRow.hidden = n < 2 || prefs.kind === 'pdf';
    const many = prefs.kind === 'pdf' || (n > 1 && prefs.pages === 'all');
    how.textContent = prefs.kind === 'pdf'
      ? `One PDF with ${n} pages. On LinkedIn, add it as a document: every page becomes a slide.`
      : video && clear ? (frames
        ? `Every frame as a see-through PNG (${prefs.fps} a second), numbered, in a ZIP${many ? ', a set per page' : ''}. Video apps (Premiere, After Effects, DaVinci Resolve, Final Cut) take them as an image sequence.`
        : `${many ? `${n} see-through WebM videos in a ZIP` : 'A see-through WebM video'}, ${d.w} × ${d.h}${withAnims ? ', with your animations' : ''}. It plays see-through in Chrome, Edge and Firefox, on websites, in Canva and OBS (Safari and iPhones show it on black).`)
      : video ? `${many ? `${n} MP4 videos in a ZIP, numbered in order` : 'An MP4 video'}, ${d.w} × ${d.h}${withVideos ? ', with your videos playing and their sound' : ''}${withAnims ? `${withVideos ? ' and' : ','} with your animations` : ''}${withVideos ? '' : ', looping seamlessly'}. ${f.app === 'Instagram' && many ? 'Instagram takes videos in carousels too.' : ''}`
        : many ? `${n} ${prefs.kind.toUpperCase()} pictures in a ZIP, numbered in order${clear ? ', with see-through backgrounds' : ''}. ${f.app === 'Instagram' || f.app === 'TikTok' ? `Pick them in that order when you post the carousel on ${f.app}.` : ''}`
          : `A ${prefs.kind.toUpperCase()} picture, ${d.w * prefs.scale} × ${d.h * prefs.scale}${clear ? ', with a see-through background' : ''}.`;
    goBtn.replaceChildren(icon('download', 16), many || frames ? (prefs.kind === 'pdf' ? 'Download PDF' : 'Download ZIP') : 'Download');
    shareBtn.hidden = busy || !canShareFiles || prefs.kind === 'pdf' || frames;
    const list = layoutChecks(d);
    checks.replaceChildren(...list.map((c) => h('li', null, icon('eye', 13), c)));
    checks.hidden = !list.length;
    const free = !isPro() && account;
    let q = '';
    const left = free ? account.remaining?.('layouts') : null;
    if (free && account.guest) q = `No account needed: export now${left ? ` (${left.day} of ${LAYOUT_EXPORTS_DAY} left today)` : ''}, with a small “Made with hueloop.app” mark. Sign in free to export without it.`;
    else if (free && left) q = `${left.day} of ${LAYOUT_EXPORTS_DAY} free exports left today. A whole carousel counts as one.`;
    quotaNote.textContent = q ? `${q} ${PRO_ADDS}` : '';
    quotaNote.hidden = !q;
    paintStrip();
  }
  loopsSel.addEventListener('change', () => {
    prefs.loops = loopsSel.value === 'video' ? 'video' : Number(loopsSel.value) || 1;
    prefs.loopsChosen = true;
    render();
  });

  let stripKey = '';
  async function paintStrip() {
    const d = store.doc;
    const clear = (prefs.kind === 'png' || prefs.kind === 'mp4') && prefs.clear;
    const key = JSON.stringify([d.pages.map((p) => p.id), d.w, d.h, store.page, prefs.pages, clear]);
    if (key === stripKey) return;
    stripKey = key;
    const { composePage } = await import('./bg.js');
    const idx = prefs.pages === 'one' ? [store.page] : d.pages.map((_, i) => i);
    const th = 96;
    const tw = Math.round((th * d.w) / d.h);
    strip.replaceChildren();
    for (const i of idx.slice(0, 20)) {
      // See-through: the usual checkerboard behind the page instead of its background.
      const c = await composePage(d, i, tw * 2, th * 2, { brand: getBrand(), frames: true, bgCanvas: clear ? checker(tw * 2, th * 2) : null }).catch(() => null);
      if (!c || stripKey !== key) return;
      c.style.width = `${tw}px`;
      c.style.height = `${th}px`;
      strip.append(c);
    }
  }

  async function beginExport(kind, pages = []) {
    const ticket = await reserveExport(kind);
    // Counted for /stats: the presets behind the exported pages' backgrounds (free and Pro alike).
    if (ticket) for (const id of new Set(pages.map((p) => pageBg(store.doc, p)?.preset))) trackPreset('export', id);
    return ticket;
  }
  async function reserveExport(kind) {
    if (!account || isPro()) return { ok: true, pro: true };
    let r;
    try {
      r = await account.reserveExport(kind, { app: 'layouts' });
      if (r.reason === 'signin') {
        const ok = await account.requestSignIn(`Sign in to export. Everything in Layouts is free, with ${LAYOUT_EXPORTS_DAY} exports a day.`);
        if (!ok) return null;
        if (isPro()) return { ok: true, pro: true };
        r = await account.reserveExport(kind, { app: 'layouts' });
      }
    } catch (e) {
      toast(e.message || 'Couldn’t start the export', { error: true });
      return null;
    }
    if (r.ok) return r;
    pro?.upgrade(`You’ve used today’s ${LAYOUT_EXPORTS_DAY} free Layouts exports: they come back tomorrow. Pro exports are unlimited.`);
    return null;
  }

  function setProgress(v) {
    progress.hidden = v == null;
    if (v == null) return;
    job?.set(v);
    progress.querySelector('.progress-bar').style.width = `${Math.round(v * 100)}%`;
    progress.querySelector('.progress-text').textContent = `${Math.round(v * 100)}%`;
  }

  async function run(mode) {
    if (busy) return;
    const d = JSON.parse(JSON.stringify(store.doc));
    const kind = prefs.kind;
    const idx = kind === 'pdf' || prefs.pages === 'all' ? d.pages.map((_, i) => i) : [store.page];
    const ticket = await beginExport(kind === 'mp4' ? 'video' : 'image', idx.map((i) => d.pages[i]));
    if (!ticket) return;
    busy = true;
    syncBusy();
    abort = new AbortController();
    goBtn.hidden = true;
    shareBtn.hidden = true;
    cancelBtn.hidden = false;
    job = startJob({
      label: kind === 'mp4' ? 'Rendering video' : kind === 'pdf' ? 'Making the PDF' : idx.length > 1 ? 'Exporting pictures' : 'Exporting the picture',
      onShow: () => open(),
      onCancel: () => abort?.abort(),
    });
    if (backdrop.hidden) job.pill(true);
    setProgress(0);
    const name = slug(d.name || 'layout');
    const brand = getBrand();
    let saved = false;
    try {
      const opts = { brand, mark: !!ticket.guest, onProgress: setProgress, signal: abort.signal };
      let files;
      if (kind === 'mp4') {
        const clear = !!prefs.clear;
        const vids = await pageVideos(d, idx, { ...opts, fps: prefs.fps, loops: prefs.loops, clear, frames: clear && prefs.clearAs === 'frames' });
        files = vids.flatMap((v) => {
          const pg = String(v.i + 1).padStart(2, '0');
          if (v.frames) return v.frames.map((b, j) => ({ name: `${name}${idx.length > 1 ? `-${pg}` : ''}-${String(j + 1).padStart(4, '0')}.png`, blob: b }));
          return [{ name: `${name}-${pg}.${v.ext}`, blob: v.blob }];
        });
      } else {
        const pics = await pagePictures(d, idx, { ...opts, scale: kind === 'pdf' ? 1 : prefs.scale, format: kind === 'pdf' ? 'jpg' : kind, clear: kind === 'png' && prefs.clear });
        if (kind === 'pdf') {
          const pages = await Promise.all(pics.map(async (p) => ({ jpeg: new Uint8Array(await p.blob.arrayBuffer()), width: p.W, height: p.H })));
          files = [{ name: `${name}.pdf`, blob: jpegPdf(pages, { title: d.name }) }];
        } else files = pics.map((p) => ({ name: idx.length > 1 ? `${name}-${String(p.i + 1).padStart(2, '0')}.${kind}` : `${name}.${kind}`, blob: p.blob }));
      }
      const list = files.map((f) => new File([f.blob], f.name, { type: f.blob.type }));
      const download = async () => {
        if (files.length === 1) return downloadBlob(files[0].blob, files[0].name);
        // iPhone and iPad: a carousel's pictures go to Photos one by one, not in a ZIP.
        if (files.length <= 20 && photosFiles(list)) return saveSheet(list);
        const zip = zipStore(await Promise.all(files.map(async (f) => ({ name: f.name, data: new Uint8Array(await f.blob.arrayBuffer()) }))));
        return downloadBlob(zip, `${name}.zip`);
      };
      if (mode === 'share' && canShareFiles) {
        try {
          await navigator.share({ files: list, title: d.name });
          saved = true;
        } catch (e) {
          // After a long export (or one left running in the background) the share window may no
          // longer open: it needs a fresh tap. Then the files are saved instead (on iPhone and iPad,
          // with a button to tap that sends them to Photos).
          if (e.name === 'NotAllowedError') saved = photosFiles(list) ? await saveSheet(list) : await download();
          else if (e.name !== 'AbortError') throw e;
        }
      } else saved = await download();
      if (saved) {
        const mb = (files.reduce((s, f) => s + f.blob.size, 0) / 1048576).toFixed(1);
        toast(`${files.length > 1 ? `${files.length} files` : kind === 'pdf' ? 'PDF' : kind === 'mp4' ? 'Video' : 'Picture'} ready · ${mb} MB`);
        // Maybe share it in the showcase: the picture just made, or one of the page for a video or PDF.
        const page = idx.includes(store.page) ? store.page : idx[0];
        offerShowcase({
          account, app: 'layouts', name: d.name || '',
          picture: async () => (files[0].blob.type.startsWith('image/') ? files[0].blob : (await pagePictures(d, [page], { brand, scale: 1, format: 'jpg' }))[0].blob),
        });
        if (ticket.guest) offerSignIn({ account, app: 'layouts' });
      }
    } catch (e) {
      if (e.name === 'AbortError') toast('Export cancelled');
      else {
        console.error(e);
        toast(e.message || 'Export failed', { error: true, ms: 5000 });
      }
    } finally {
      busy = false;
      syncBusy();
      abort = null;
      job?.end(saved ? (kind === 'mp4' ? 'Video saved' : kind === 'pdf' ? 'PDF saved' : 'Saved') : null);
      job = null;
      setProgress(null);
      goBtn.hidden = false;
      cancelBtn.hidden = true;
      if (!saved) await account?.releaseExport?.(ticket);
      render();
    }
  }

  function open() {
    stripKey = '';
    render();
    if (webmOk == null) {
      alphaWebmConfig(store.doc.w, store.doc.h, 30).then((c) => {
        webmOk = !!c;
        if (!backdrop.hidden) render();
      }).catch(() => (webmOk = false));
    }
    backdrop.hidden = false;
    syncBusy();
    job?.pill(false);
    requestAnimationFrame(() => backdrop.classList.add('show'));
  }
  function close() {
    backdrop.classList.remove('show');
    backdrop.hidden = true;
    syncBusy();
    job?.pill(true);
  }
  pro?.onChange?.(() => !backdrop.hidden && render());
  return { open, close, get isOpen() {
    return !backdrop.hidden;
  } };
}

export { pagePictures, pageVideos };
