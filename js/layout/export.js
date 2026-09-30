// Layouts: export. Pictures (PNG or JPG, one per page, zipped for a carousel), a PDF for LinkedIn
// document posts, and MP4 videos with the background moving (one per page; in a seamless carousel
// every page is cut from the same moving strip, so they line up frame by frame). On phones the files
// can go straight to the share sheet.

import { h, icon, toast, downloadBlob, slug } from '../ui/dom.js';
import { exportRenderer, pickEncoderConfig, drawWatermark, videoSupport, videoBitrate } from '../export.js';
import { renderFrame } from '../frame.js';
import { fontsReady } from '../layers.js';
import { proContent, PRO_PRESETS, FREE_EXPORTS_DAY, FREE_EXPORTS_MONTH, FREE_MAX_FPS } from '../pro.js';
import { rgbaToI420, I420_COLOR_SPACE } from '../yuv.js';
import { zipStore } from '../zip.js';
import { formatById, pageBg, timelineLength } from './doc.js';
import { drawPage, picturesReady, fontsReadyFor, bounds } from './draw.js';
import { bgState } from './bg.js';
import { templateById, carouselById } from './templates.js';
import { jpegPdf } from './pdf.js';
import { beginExport as startVideos, exportAt, endExport as endVideos, videoLength, videoCount, pageSound, hasVideos, isVideo } from './media.js';
import { pageAnimated, docAnimated } from './anim.js';

const wait = (ms) => new Promise((r) => setTimeout(r, ms));
const MIME = { png: 'image/png', jpg: 'image/jpeg' };

/** What in a layout is Pro (free exports of it carry the watermark). */
export function layoutProContent(doc) {
  const out = new Set();
  const bgs = doc.seamless ? [doc.bg] : [doc.bg, ...doc.pages.map((p) => p.bg).filter(Boolean)];
  const used = doc.seamless ? bgs : doc.pages.map((p) => pageBg(doc, p));
  for (const s of used) {
    if (s.preset && PRO_PRESETS.has(s.preset)) out.add('a Pro background');
    for (const x of proContent(s)) if (x !== 'a Pro preset') out.add(`a background with ${x}`);
  }
  if (doc.pages.some((p) => templateById(p.template)?.pro) || carouselById(doc.carousel)?.pro) out.add('a Pro template');
  void bgs;
  return [...out];
}

/** Things worth fixing before posting: empty photo frames, text where the app puts its buttons. */
export function layoutChecks(doc) {
  const out = [];
  const empty = doc.pages.reduce((n, p) => n + p.elements.filter((el) => el.type === 'photo' && !el.src && !el.hidden).length, 0);
  if (empty) out.push(`${empty === 1 ? 'A photo frame is' : `${empty} photo frames are`} empty: they come out gray. Add a photo, or delete the frame.`);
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

async function pagePictures(doc, idx, { scale = 1, format = 'png', watermark, brand, onProgress, signal }) {
  await ready(doc);
  const W = Math.round(doc.w * scale);
  const H = Math.round(doc.h * scale);
  const bg = bgRenderer(doc, W, H);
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
      bg.draw(ctx, i, doc.bgTime);
      drawPage(ctx, doc, i, { scale: W / doc.w, brand });
      if (watermark) drawWatermark(ctx, W, H);
      const blob = await new Promise((resolve, reject) => c.toBlob((b) => (b ? resolve(b) : reject(new Error('The browser could not encode this picture.'))), MIME[format], 0.94));
      out.push({ blob, i, W, H });
      onProgress?.((k + 1) / idx.length);
      await wait(0);
    }
  } finally {
    endVideos();
  }
  return out;
}

/** An audio codec this browser can encode for MP4 (AAC where it can, else Opus), or null. */
async function pickAudio() {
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
async function encodeSound(muxer, buf, codec) {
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
    while (enc.encodeQueueSize > 8) await wait(1);
  }
  await enc.flush();
  enc.close();
  if (err) throw err;
}

/**
 * MP4 videos, one per page: `loops` loops of the background long, or (`loops` 'video') as long as
 * the longest video on them (60 s at most). All pages are encoded together, frame by frame, so a
 * seamless strip is drawn only once per frame. Videos in frames step along with the export, and
 * their sound (each page's own, mixed) goes into its file.
 */
async function pageVideos(doc, idx, { fps = 30, loops = 1, watermark, brand, onProgress, signal }) {
  const support = videoSupport();
  if (!support.webcodecs) throw new Error('Video export needs a browser with WebCodecs: Chrome, Edge or Safari 17+.');
  await ready(doc);
  const W = doc.w - (doc.w % 2);
  const H = doc.h - (doc.h % 2);
  const dur = timelineLength(doc, idx[0]);
  const pages = idx.map((i) => doc.pages[i]);
  const vlen = videoLength(pages);
  const seconds = loops === 'video' && vlen ? vlen : dur * (Number(loops) || 1);
  const total = Math.max(1, Math.round(seconds * fps));
  const bitrate = videoBitrate(W, H, fps, 'high');
  const picked = await pickEncoderConfig('mp4', W, H, fps, bitrate);
  if (!picked) throw new Error('This browser cannot encode MP4 at this size.');
  const mod = await import('../../vendor/mp4-muxer.mjs');
  // Each page's sound (its videos', mixed), where it has any and the browser can encode it.
  const sounds = await Promise.all(pages.map((p) => pageSound([p], total / fps).catch(() => null)));
  const audio = sounds.some(Boolean) ? await pickAudio() : null;
  const outs = idx.map((_, k) => {
    const target = new mod.ArrayBufferTarget();
    const withSound = audio && sounds[k];
    const muxer = new mod.Muxer({
      target, video: { codec: picked.mux, width: W, height: H, frameRate: fps }, firstTimestampBehavior: 'offset', fastStart: 'in-memory',
      ...(withSound ? { audio: { codec: audio.mux, numberOfChannels: 2, sampleRate: sounds[k].sampleRate } } : {}),
    });
    const o = { target, muxer, error: null, sound: withSound ? sounds[k] : null };
    o.encoder = new VideoEncoder({ output: (chunk, meta) => muxer.addVideoChunk(chunk, meta), error: (e) => (o.error = e) });
    o.encoder.configure(picked.config);
    return o;
  });
  // Pages with a video or animations on them are drawn again every frame; the others' elements once.
  const hasVid = (i) => [i - 1, i, i + 1].some((j) => (j === i || doc.seamless) && doc.pages[j]?.elements.some((el) => el.type === 'photo' && isVideo(el.src)));
  const animated = (i) => [i - 1, i, i + 1].some((j) => (j === i || doc.seamless) && pageAnimated(doc.pages[j]));
  const moving = idx.map((i) => hasVid(i) || animated(i));
  const lens = idx.map((i) => timelineLength(doc, i));
  const vids = moving.some(Boolean) ? await startVideos(doc.seamless ? doc.pages : pages) : [];
  const ovs = overlays(doc, idx, W, H, brand);
  const bg = bgRenderer(doc, W, H);
  // A still background is drawn once.
  const stills = doc.motion ? null : idx.map((i) => {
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
  const frameDur = 1e6 / fps;
  const keyEvery = Math.max(1, Math.round(fps * 2));
  let yuv = null;
  try {
    for (let f = 0; f < total; f++) {
      if (signal?.aborted) throw new DOMException('Export cancelled', 'AbortError');
      if (vids.length) await exportAt(vids, f / fps);
      const x = f / fps / dur;
      const pass = Math.floor(x + 1e-9);
      const t = Math.max(0, x - pass);
      for (let k = 0; k < idx.length; k++) {
        const o = outs[k];
        if (o.error) throw o.error;
        if (stills) ctx.drawImage(stills[k], 0, 0);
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
        if (watermark) drawWatermark(ctx, W, H);
        yuv = rgbaToI420(ctx.getImageData(0, 0, W, H).data, W, H, { out: yuv });
        const frame = new VideoFrame(yuv, { format: 'I420', codedWidth: W, codedHeight: H, colorSpace: I420_COLOR_SPACE, timestamp: Math.round(f * frameDur), duration: Math.round(frameDur) });
        o.encoder.encode(frame, { keyFrame: f % keyEvery === 0 });
        frame.close();
        while (o.encoder.encodeQueueSize > 4) await wait(2);
      }
      if (f % 2 === 0) {
        onProgress?.(((f + 1) / total) * (audio ? 0.95 : 1));
        await wait(0);
      }
    }
    for (const o of outs) {
      await o.encoder.flush();
      if (o.error) throw o.error;
      if (o.sound) await encodeSound(o.muxer, o.sound, audio.codec);
    }
  } finally {
    for (const o of outs) if (o.encoder.state !== 'closed') o.encoder.close();
    if (vids.length) endVideos();
  }
  return outs.map((o, k) => {
    o.muxer.finalize();
    return { blob: new Blob([o.target.buffer], { type: 'video/mp4' }), i: idx[k], W, H, codec: picked.config.codec, seconds: total / fps, sound: !!o.sound };
  });
}

// ---------------------------------------------------------------- the window

export function createLayoutExport({ store, pro, account, getBrand, setBusy }) {
  const isPro = () => !!pro?.isPro();
  const prefs = { kind: 'png', pages: 'all', scale: 1, loops: 1, fps: 30 };

  const kindSeg = h('div', { class: 'segmented lp-kinds' });
  const pagesSeg = h('div', { class: 'segmented' });
  const scaleSeg = h('div', { class: 'segmented' });
  const loopsSel = h('select', { 'aria-label': 'Length' });
  const fpsSeg = h('div', { class: 'segmented' });
  const pagesRow = h('div', { class: 'ctl ctl-seg' }, h('label', { class: 'ctl-label' }, 'Pages'), pagesSeg);
  const scaleRow = h('div', { class: 'ctl ctl-seg' }, h('label', { class: 'ctl-label' }, 'Size'), scaleSeg);
  const loopsRow = h('div', { class: 'ctl ctl-inline' }, h('label', { class: 'ctl-label' }, 'Length'), h('div', { class: 'select-wrap' }, loopsSel, icon('chevron', 14)));
  const fpsRow = h('div', { class: 'ctl ctl-seg' }, h('label', { class: 'ctl-label' }, 'Frame rate'), fpsSeg);
  const how = h('p', { class: 'lead lp-how' });
  const checks = h('ul', { class: 'lp-checks' });
  const proNote = h('p', { class: 'note' });
  const quotaNote = h('p', { class: 'note quota-note' });
  const strip = h('div', { class: 'lp-exp-strip' });
  const progress = h('div', { class: 'progress', hidden: true }, h('div', { class: 'progress-track' }, h('div', { class: 'progress-bar' })), h('span', { class: 'progress-text' }));
  const goBtn = h('button', { type: 'button', class: 'btn primary wide', onclick: () => run('download') });
  const shareBtn = h('button', { type: 'button', class: 'btn wide', onclick: () => run('share') }, icon('send', 16), 'Share');
  const cancelBtn = h('button', { type: 'button', class: 'btn wide', hidden: true, onclick: () => abort?.abort() }, 'Cancel');
  const closeBtn = h('button', { class: 'icon-btn', type: 'button', 'aria-label': 'Close', onclick: () => close() }, icon('close', 16));
  const modal = h('div', { class: 'modal lp-exp-modal', role: 'dialog', 'aria-modal': 'true', 'aria-labelledby': 'lp-exp-title' },
    h('header', { class: 'modal-head' }, h('h2', { id: 'lp-exp-title' }, 'Export'), closeBtn),
    h('div', { class: 'tab-pane' }, strip, kindSeg, how, pagesRow, scaleRow, loopsRow, fpsRow, checks, proNote, quotaNote, progress,
      h('div', { class: 'btn-row lp-exp-btns' }, goBtn, shareBtn, cancelBtn)));
  const backdrop = h('div', { class: 'modal-backdrop', hidden: true }, modal);
  document.body.append(backdrop);
  backdrop.addEventListener('pointerdown', (e) => e.target === backdrop && !busy && close());
  document.addEventListener('keydown', (e) => !backdrop.hidden && e.key === 'Escape' && !busy && close());

  const canShareFiles = (() => {
    try {
      return !!navigator.canShare && navigator.canShare({ files: [new File([new Blob(['x'], { type: 'image/png' })], 'x.png', { type: 'image/png' })] });
    } catch {
      return false;
    }
  })();

  let busy = false;
  let abort = null;

  function seg(el, options, key, onSet) {
    el.replaceChildren(...options.map((o) => h('button', {
      type: 'button', class: `seg-btn${prefs[key] === o.value ? ' active' : ''}`, disabled: o.disabled || null, title: o.title || '',
      onclick: () => {
        if (o.pro && !isPro()) return pro?.upgrade(o.pro);
        prefs[key] = o.value;
        onSet?.();
        render();
      },
    }, o.icon ? icon(o.icon, 14) : null, o.label, o.pro && !isPro() ? h('span', { class: 'pro-chip' }, 'PRO') : null)));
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
    seg(fpsSeg, [{ value: 30, label: '30 fps' }, { value: 60, label: '60 fps', pro: `Free videos are up to ${FREE_MAX_FPS} fps. Pro exports 60 fps.` }], 'fps');
    if (!isPro() && prefs.fps > FREE_MAX_FPS) prefs.fps = 30;
    const video = prefs.kind === 'mp4';
    scaleRow.hidden = video;
    loopsRow.hidden = !video;
    fpsRow.hidden = !video;
    pagesRow.hidden = n < 2 || prefs.kind === 'pdf';
    const many = prefs.kind === 'pdf' || (n > 1 && prefs.pages === 'all');
    how.textContent = prefs.kind === 'pdf'
      ? `One PDF with ${n} pages. On LinkedIn, add it as a document: every page becomes a slide.`
      : video ? `${many ? `${n} MP4 videos in a ZIP, numbered in order` : 'An MP4 video'}, ${d.w} × ${d.h}${withVideos ? ', with your videos playing and their sound' : ''}${withAnims ? `${withVideos ? ' and' : ','} with your animations` : ''}${withVideos ? '' : ', looping seamlessly'}. ${f.app === 'Instagram' && many ? 'Instagram takes videos in carousels too.' : ''}`
        : many ? `${n} ${prefs.kind.toUpperCase()} pictures in a ZIP, numbered in order. ${f.app === 'Instagram' || f.app === 'TikTok' ? `Pick them in that order when you post the carousel on ${f.app}.` : ''}`
          : `A ${prefs.kind.toUpperCase()} picture, ${d.w * prefs.scale} × ${d.h * prefs.scale}.`;
    goBtn.replaceChildren(icon('download', 16), many ? (prefs.kind === 'pdf' ? 'Download PDF' : 'Download ZIP') : 'Download');
    shareBtn.hidden = !canShareFiles || prefs.kind === 'pdf';
    const list = layoutChecks(d);
    checks.replaceChildren(...list.map((c) => h('li', null, icon('eye', 13), c)));
    checks.hidden = !list.length;
    const uses = layoutProContent(d);
    proNote.hidden = isPro() || !uses.length;
    proNote.replaceChildren(`This layout uses ${uses.join(' and ')}, so free exports carry a small “Made with Hueloop” mark. `,
      h('button', { type: 'button', class: 'link-btn', onclick: () => pro?.upgrade('Pro exports Pro backgrounds and templates without the watermark.') }, 'Remove it with Pro'));
    const free = !isPro() && account;
    let q = '';
    if (free && account.enabled && !account.signedIn) q = `Sign in to export. Free accounts get ${FREE_EXPORTS_DAY} exports a day and ${FREE_EXPORTS_MONTH} a month; a whole carousel counts as one.`;
    else if (free) {
      const left = account.remaining?.();
      if (left) q = `${left.day} of ${FREE_EXPORTS_DAY} free exports left today (${left.month} of ${FREE_EXPORTS_MONTH} this month). A whole carousel counts as one.`;
    }
    quotaNote.textContent = q;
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
    const key = JSON.stringify([d.pages.map((p) => p.id), d.w, d.h, store.page, prefs.pages]);
    if (key === stripKey) return;
    stripKey = key;
    const { composePage } = await import('./bg.js');
    const idx = prefs.pages === 'one' ? [store.page] : d.pages.map((_, i) => i);
    const th = 96;
    const tw = Math.round((th * d.w) / d.h);
    strip.replaceChildren();
    for (const i of idx.slice(0, 20)) {
      const c = await composePage(d, i, tw * 2, th * 2, { brand: getBrand() }).catch(() => null);
      if (!c || stripKey !== key) return;
      c.style.width = `${tw}px`;
      c.style.height = `${th}px`;
      strip.append(c);
    }
  }

  async function beginExport(kind) {
    if (!account || isPro()) return { ok: true, pro: true };
    let r;
    try {
      r = await account.reserveExport(kind);
      if (r.reason === 'signin') {
        const ok = await account.requestSignIn(`Sign in to export. It’s free: ${FREE_EXPORTS_DAY} exports a day, ${FREE_EXPORTS_MONTH} a month.`);
        if (!ok) return null;
        if (isPro()) return { ok: true, pro: true };
        r = await account.reserveExport(kind);
      }
    } catch (e) {
      toast(e.message || 'Couldn’t start the export', { error: true });
      return null;
    }
    if (r.ok) return r;
    pro?.upgrade(r.reason === 'month' ? `You’ve used this month’s ${FREE_EXPORTS_MONTH} free exports. Pro exports are unlimited.` : `You’ve used today’s ${FREE_EXPORTS_DAY} free exports. Pro exports are unlimited.`);
    return null;
  }

  function setProgress(v) {
    progress.hidden = v == null;
    if (v == null) return;
    progress.querySelector('.progress-bar').style.width = `${Math.round(v * 100)}%`;
    progress.querySelector('.progress-text').textContent = `${Math.round(v * 100)}%`;
  }

  async function run(mode) {
    if (busy) return;
    const d = JSON.parse(JSON.stringify(store.doc));
    const kind = prefs.kind;
    const idx = kind === 'pdf' || prefs.pages === 'all' ? d.pages.map((_, i) => i) : [store.page];
    const ticket = await beginExport(kind === 'mp4' ? 'video' : 'image');
    if (!ticket) return;
    busy = true;
    setBusy?.(true);
    abort = new AbortController();
    goBtn.hidden = true;
    shareBtn.hidden = true;
    cancelBtn.hidden = false;
    setProgress(0);
    const watermark = !isPro() && layoutProContent(d).length > 0;
    const name = slug(d.name || 'layout');
    const brand = getBrand();
    let saved = false;
    try {
      const opts = { watermark, brand, onProgress: setProgress, signal: abort.signal };
      let files;
      if (kind === 'mp4') {
        const vids = await pageVideos(d, idx, { ...opts, fps: prefs.fps, loops: prefs.loops });
        files = vids.map((v) => ({ name: `${name}-${String(v.i + 1).padStart(2, '0')}.mp4`, blob: v.blob }));
      } else {
        const pics = await pagePictures(d, idx, { ...opts, scale: kind === 'pdf' ? 1 : prefs.scale, format: kind === 'pdf' ? 'jpg' : kind });
        if (kind === 'pdf') {
          const pages = await Promise.all(pics.map(async (p) => ({ jpeg: new Uint8Array(await p.blob.arrayBuffer()), width: p.W, height: p.H })));
          files = [{ name: `${name}.pdf`, blob: jpegPdf(pages, { title: d.name }) }];
        } else files = pics.map((p) => ({ name: idx.length > 1 ? `${name}-${String(p.i + 1).padStart(2, '0')}.${kind}` : `${name}.${kind}`, blob: p.blob }));
      }
      if (mode === 'share' && canShareFiles) {
        const list = files.map((f) => new File([f.blob], f.name, { type: f.blob.type }));
        try {
          await navigator.share({ files: list, title: d.name });
          saved = true;
        } catch (e) {
          if (e.name !== 'AbortError') throw e;
        }
      } else if (files.length === 1) {
        saved = await downloadBlob(files[0].blob, files[0].name);
      } else {
        const zip = zipStore(await Promise.all(files.map(async (f) => ({ name: f.name, data: new Uint8Array(await f.blob.arrayBuffer()) }))));
        saved = await downloadBlob(zip, `${name}.zip`);
      }
      if (saved) {
        const mb = (files.reduce((s, f) => s + f.blob.size, 0) / 1048576).toFixed(1);
        toast(`${files.length > 1 ? `${files.length} files` : kind === 'pdf' ? 'PDF' : kind === 'mp4' ? 'Video' : 'Picture'} ready · ${mb} MB${watermark ? ' · with the free mark' : ''}`);
      }
    } catch (e) {
      if (e.name === 'AbortError') toast('Export cancelled');
      else {
        console.error(e);
        toast(e.message || 'Export failed', { error: true, ms: 5000 });
      }
    } finally {
      busy = false;
      setBusy?.(false);
      abort = null;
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
    backdrop.hidden = false;
    requestAnimationFrame(() => backdrop.classList.add('show'));
  }
  function close() {
    backdrop.classList.remove('show');
    backdrop.hidden = true;
  }
  pro?.onChange?.(() => !backdrop.hidden && render());
  return { open, close, get isOpen() {
    return !backdrop.hidden;
  } };
}

export { pagePictures, pageVideos };
