// The page inside a pack's private file (tools/make-pack.mjs): makes every video and picture of the
// pack on this computer, packs them in three ZIP files, and has the covers and words for the shop
// page beside them. It works from a file on disk, with nothing uploaded.

import { SCENE_PRESETS } from '../../js/presets.js';
import { hydrate, clone } from '../../js/state.js';
import { renderFrame } from '../../js/frame.js';
import { fontsReady } from '../../js/layers.js';
import { nextTask, encoderRoom } from '../../js/yield.js';
import { exportImage, exportRenderer, pickEncoderConfig, videoSupport, frameI420, I420_COLOR_SPACE } from '../../js/export.js';
import { Muxer, ArrayBufferTarget } from '../../vendor/mp4-muxer.mjs';
import { CLIPS, FILM, SHAPES, FPS as RATE, PRODUCT, clipState, filmFrames } from './new-year.mjs';

const ASSETS = JSON.parse(document.getElementById('pack-assets').textContent);
const q = new URLSearchParams(location.search);
const SCALE = Math.min(1, Math.max(0.05, +(q.get('scale') || 1))); // for a quick try-out: ?scale=0.1&fps=3
const FPS = +(q.get('fps') || RATE);
const ONLY = q.get('only')?.split(',') || null;
const $ = (id) => document.getElementById(id);
const h = (tag, attrs = {}, ...kids) => {
  const el = document.createElement(tag);
  for (const [k, v] of Object.entries(attrs)) {
    if (k.startsWith('on')) el.addEventListener(k.slice(2), v);
    else if (v === true) el.setAttribute(k, '');
    else if (v !== false && v != null) el.setAttribute(k, v);
  }
  el.append(...kids.flat().filter((x) => x != null));
  return el;
};
const bytesOf = (b64) => Uint8Array.from(atob(b64), (c) => c.charCodeAt(0));
const tools = { byId: (id) => SCENE_PRESETS.find((p) => p.id === id), hydrate, clone };
const clips = CLIPS.filter((c) => !ONLY || ONLY.includes(c.preset));
const even = (n) => Math.round((n * SCALE) / 2) * 2;
const sizeOf = (shape) => ({ width: even(shape.w), height: even(shape.h) });
const num = (i) => String(i + 1).padStart(2, '0');

// ---------------------------------------------------------------- saving

function save(blob, name) {
  const a = h('a', { href: URL.createObjectURL(blob), download: name });
  document.body.append(a);
  a.click();
  a.remove();
  setTimeout(() => URL.revokeObjectURL(a.href), 6e5);
}

const CRC = Uint32Array.from({ length: 256 }, (_, n) => {
  let c = n;
  for (let k = 0; k < 8; k++) c = c & 1 ? 0xedb88320 ^ (c >>> 1) : c >>> 1;
  return c >>> 0;
});
function crc32(bytes) {
  let c = 0xffffffff;
  for (let i = 0; i < bytes.length; i++) c = CRC[(c ^ bytes[i]) & 255] ^ (c >>> 8);
  return (c ^ 0xffffffff) >>> 0;
}
/** A file for a ZIP: its bytes go to the browser's own storage at once, so a big pack doesn't fill the memory. */
const packed = (name, bytes, type = 'application/octet-stream') => ({ name, size: bytes.length, crc: crc32(bytes), blob: new Blob([bytes], { type }) });

function zip(files) {
  const enc = new TextEncoder();
  const d = new Date();
  const time = (d.getHours() << 11) | (d.getMinutes() << 5) | (d.getSeconds() >> 1);
  const date = ((d.getFullYear() - 1980) << 9) | ((d.getMonth() + 1) << 5) | d.getDate();
  const parts = [];
  const central = [];
  let at = 0;
  let centralSize = 0;
  const record = (sig, size, f, name, offset) => {
    const v = new DataView(new ArrayBuffer(size));
    const o = offset == null ? 0 : 2; // the central record has one more field before the shared ones
    v.setUint32(0, sig, true);
    if (o) v.setUint16(4, 20, true);
    v.setUint16(4 + o, 20, true);
    v.setUint16(6 + o, 0x0800, true);
    v.setUint16(10 + o, time, true);
    v.setUint16(12 + o, date, true);
    v.setUint32(14 + o, f.crc, true);
    v.setUint32(18 + o, f.size, true);
    v.setUint32(22 + o, f.size, true);
    v.setUint16(26 + o, name.length, true);
    if (o) v.setUint32(42, offset, true);
    return new Uint8Array(v.buffer);
  };
  for (const f of files) {
    const name = enc.encode(f.name);
    parts.push(record(0x04034b50, 30, f, name), name, f.blob);
    central.push(record(0x02014b50, 46, f, name, at), name);
    at += 30 + name.length + f.size;
    centralSize += 46 + name.length;
  }
  if (at + centralSize > 0xfffffffe) throw new Error('This file would be over 4 GB. Please tell Claude.');
  const end = new DataView(new ArrayBuffer(22));
  end.setUint32(0, 0x06054b50, true);
  end.setUint16(8, files.length, true);
  end.setUint16(10, files.length, true);
  end.setUint32(12, centralSize, true);
  end.setUint32(16, at, true);
  return new Blob([...parts, ...central, new Uint8Array(end.buffer)], { type: 'application/zip' });
}

// ---------------------------------------------------------------- video

const bitrate = ({ width, height }) => Math.max(1e6, Math.round(width * height * FPS * 0.2));
const encoderFor = (size) => (videoSupport().webcodecs ? pickEncoderConfig('mp4', size.width, size.height, FPS, bitrate(size)) : null);

let stop = false;
const stopped = () => {
  if (stop) throw new DOMException('Stopped', 'AbortError');
};

/** An MP4 of `total` frames. frame(i) gives [state, loop time]. */
async function video(size, total, frame, tick) {
  const picked = await encoderFor(size);
  if (!picked || picked.mux !== 'avc') throw new Error('This browser can’t make an MP4 at this size. Please open this file in Google Chrome or Microsoft Edge.');
  const target = new ArrayBufferTarget();
  const muxer = new Muxer({ target, video: { codec: 'avc', width: size.width, height: size.height, frameRate: FPS }, firstTimestampBehavior: 'offset', fastStart: 'in-memory' });
  const r = exportRenderer();
  r.clockFrom = 0;
  let failed = null;
  const step = 1e6 / FPS;
  const encoder = new VideoEncoder({ output: (chunk, meta) => muxer.addVideoChunk(chunk, meta), error: (e) => { failed = e; } });
  encoder.configure(picked.config);
  const bufs = {};
  let yuv = true;
  try {
    for (let i = 0; i < total; i++) {
      stopped();
      if (failed) throw failed;
      const [state, t] = frame(i);
      renderFrame(r, state, t, size);
      if (r.gl.isContextLost()) throw new Error('The graphics card stopped the render. Close other heavy programs, reload this page and try again.');
      const timing = { timestamp: Math.round(i * step), duration: Math.round(step) };
      let f = null;
      if (yuv) {
        try {
          f = new VideoFrame(frameI420(r, false, size, bufs), { format: 'I420', codedWidth: size.width, codedHeight: size.height, colorSpace: I420_COLOR_SPACE, ...timing });
        } catch {
          yuv = false;
        }
      }
      f ||= new VideoFrame(r.canvas, timing);
      encoder.encode(f, { keyFrame: i % FPS === 0 });
      f.close();
      await encoderRoom(encoder, 4);
      tick(1);
      if (i % 2 === 0) await nextTask();
    }
    await encoder.flush();
    if (failed) throw failed;
  } finally {
    if (encoder.state !== 'closed') encoder.close();
  }
  muxer.finalize();
  return new Uint8Array(target.buffer);
}

// ---------------------------------------------------------------- the three files

const filmTotal = (FILM.count + FILM.finale) * FPS;
const framesOf = (clip) => Math.round((tools.byId(clip.preset).state.anim?.duration || 12) * FPS);
const videoFrames = clips.reduce((n, c) => n + framesOf(c), 0) + filmTotal;
const STILL = 6; // a picture takes about as long as this many frames

const jobs = [
  ...Object.entries(SHAPES).map(([key, shape], i) => ({
    key, name: `${i + 1} ${shape.label} loops`, work: videoFrames,
    about: () => { const s = sizeOf(shape); return `${clips.length} loops and the countdown film, ${s.width} × ${s.height}`; },
    async make(tick, say) {
      const size = sizeOf(shape);
      const out = [];
      for (const [n, clip] of clips.entries()) {
        say(`${clip.file}, ${shape.label.toLowerCase()}`);
        const s = clipState(clip, shape, tools);
        await fontsReady(s);
        const total = framesOf(clip);
        out.push(packed(`${shape.label}/${num(n)} ${clip.file} ${key}.mp4`, await video(size, total, (f) => [s, f / total], tick), 'video/mp4'));
      }
      say(`${FILM.file}, ${shape.label.toLowerCase()}`);
      const film = filmFrames(shape, tools);
      await fontsReady(film(0)[0]);
      await fontsReady(film(FILM.count + 1)[0]);
      out.push(packed(`${shape.label}/${num(clips.length)} ${FILM.file} ${key}.mp4`, await video(size, filmTotal, (f) => film(f / FPS), tick), 'video/mp4'));
      return out;
    },
  })),
  {
    key: 'extras', name: '3 Images and extras', work: clips.length * 2 * STILL,
    about: () => `${clips.length * 2} pictures, the live countdown, the guide and the license`,
    async make(tick, say) {
      const out = [
        packed('Start here.pdf', bytesOf(ASSETS.guide), 'application/pdf'),
        packed('License.txt', new TextEncoder().encode(ASSETS.license)),
        packed('Live countdown.html', new TextEncoder().encode(ASSETS.live)),
      ];
      for (const shape of Object.values(SHAPES)) {
        for (const [n, clip] of clips.entries()) {
          stopped();
          say(`Picture of ${clip.file}`);
          const s = clipState(clip, shape, tools);
          const res = await exportImage(s, clip.still, { format: 'jpeg', quality: 0.95, size: sizeOf(shape) });
          out.push(packed(`Images ${shape.label.toLowerCase()}/${num(n)} ${clip.file}.jpg`, new Uint8Array(await res.blob.arrayBuffer())));
          tick(STILL);
          await nextTask();
        }
      }
      return out;
    },
  },
];

const fileName = (job) => `Hueloop New Year ${job.name}.zip`;
const mb = (n) => (n > 9.5e8 ? `${(n / 1e9).toFixed(1)} GB` : `${Math.max(1, Math.round(n / 1e6))} MB`);
const clock = (s) => (s < 90 ? `${Math.max(5, Math.round(s / 5) * 5)} seconds` : `${Math.round(s / 60)} minutes`);

const rows = new Map();
function drawJobs() {
  $('jobs').replaceChildren(...jobs.map((job) => {
    const bar = h('i');
    const note = h('span', { class: 'note' }, job.about());
    const btn = h('button', { type: 'button', class: 'small', hidden: true, onclick: () => save(job.blob, fileName(job)) }, 'Save again');
    rows.set(job.key, { bar, note, btn });
    return h('li', {}, h('div', { class: 'job-top' }, h('b', {}, fileName(job)), btn), note, h('div', { class: 'bar' }, bar));
  }));
}

let running = false;
async function makeAll() {
  if (running) {
    stop = true;
    return;
  }
  running = true;
  stop = false;
  const go = $('go');
  go.textContent = 'Stop';
  go.classList.add('stop');
  $('error').hidden = true;
  let lock = null;
  try {
    lock = await navigator.wakeLock?.request('screen').catch(() => null);
    const left = jobs.filter((j) => !j.blob);
    const all = left.reduce((n, j) => n + j.work, 0);
    let done = 0;
    const t0 = performance.now();
    let last = 0;
    for (const job of left) {
      const row = rows.get(job.key);
      let mine = 0;
      let what = '';
      const show = () => {
        row.bar.style.width = `${Math.min(100, (mine / job.work) * 100)}%`;
        if (performance.now() - last < 400) return;
        last = performance.now();
        row.note.textContent = `Making ${what}`;
        const spent = (last - t0) / 1000;
        $('eta').textContent = done > 40 ? `About ${clock((spent / done) * (all - done))} left. Keep this tab open; you can use other programs.` : 'Working out how long it takes…';
        document.title = `${Math.round((done / all) * 100)}% · New Year pack`;
      };
      const files = await job.make((n) => { mine += n; done += n; show(); }, (s) => { what = s; last = 0; show(); });
      job.blob = zip(files);
      job.files = files.map((f) => ({ name: f.name, size: f.size }));
      row.bar.style.width = '100%';
      row.note.textContent = `Done: ${files.length} files, ${mb(job.blob.size)}. Saved in your Downloads.`;
      row.btn.hidden = false;
      save(job.blob, fileName(job));
    }
    $('eta').textContent = `All three files are in your Downloads (made in ${clock((performance.now() - t0) / 1000)}). Next: step 2.`;
    document.title = 'Done · New Year pack';
  } catch (e) {
    const byHand = e.name === 'AbortError';
    $('eta').textContent = byHand ? 'Stopped. Press Make the files to go on: finished files are kept.' : '';
    for (const j of jobs) if (!j.blob) { rows.get(j.key).bar.style.width = '0'; rows.get(j.key).note.textContent = j.about(); }
    if (!byHand) {
      $('error').textContent = e.message;
      $('error').hidden = false;
    }
    document.title = 'New Year pack';
  } finally {
    running = false;
    go.classList.remove('stop');
    go.textContent = jobs.every((j) => j.blob) ? 'Save all three again' : 'Make the files';
    go.onclick = jobs.every((j) => j.blob) ? () => jobs.forEach((j, i) => setTimeout(() => save(j.blob, fileName(j)), i * 800)) : makeAll;
    lock?.release?.();
  }
}

// ---------------------------------------------------------------- pictures and words for the shop page

function drawPictures() {
  const pics = ASSETS.pictures.map((p) => {
    const url = `data:${p.type};base64,${p.data}`;
    return h('figure', { class: p.square ? 'square' : '' }, h('img', { src: url, alt: p.label }), h('figcaption', {}, p.label));
  });
  $('pics').replaceChildren(...pics);
  const vid = ASSETS.videos[0];
  if (vid) {
    const first = ASSETS.pictures[0];
    const v = h('video', { controls: true, loop: true, muted: true, playsinline: true, poster: first && `data:${first.type};base64,${first.data}` });
    v.src = URL.createObjectURL(new Blob([bytesOf(vid.data)], { type: 'video/mp4' }));
    $('film').replaceChildren(v);
  }
  $('save-pics').onclick = () => {
    const files = [...ASSETS.pictures, ...ASSETS.videos].map((p) => packed(p.name, bytesOf(p.data)));
    save(zip(files), 'Hueloop New Year shop pictures.zip');
  };
}

function drawWords(tall) {
  const field = (label, text, big) => {
    const btn = h('button', { type: 'button', class: 'small', onclick: async () => {
      try {
        await navigator.clipboard.writeText(text);
      } catch {
        const t = h('textarea', { style: 'position:fixed;opacity:0' });
        t.value = text;
        document.body.append(t);
        t.select();
        document.execCommand('copy');
        t.remove();
      }
      btn.textContent = 'Copied';
      setTimeout(() => { btn.textContent = 'Copy'; }, 1500);
    } }, 'Copy');
    return h('div', { class: `field${big ? ' big' : ''}` }, h('div', { class: 'field-top' }, h('span', {}, label), btn), h('p', {}, text));
  };
  $('words').replaceChildren(
    field('Name', PRODUCT.name), field('Price (US dollars)', PRODUCT.price), field('URL ending', PRODUCT.url), field('Summary', PRODUCT.summary),
    field('Description', PRODUCT.description(tall), true), field('Tags (add them one by one)', PRODUCT.tags.join(', ')), field('Message on the receipt', PRODUCT.receipt, true),
  );
}

(async function start() {
  // Not every computer's encoder takes a tall 4K picture; tall Full HD works everywhere.
  const can = await encoderFor(sizeOf(SHAPES.wide));
  let tall = await encoderFor(sizeOf(SHAPES.tall));
  if (can?.mux === 'avc' && tall?.mux !== 'avc') {
    Object.assign(SHAPES.tall, { w: 1080, h: 1920 });
    tall = await encoderFor(sizeOf(SHAPES.tall));
    $('tall-note').hidden = false;
  }
  drawJobs();
  drawPictures();
  drawWords(`${SHAPES.tall.w} × ${SHAPES.tall.h}`);
  if (can?.mux === 'avc' && tall?.mux === 'avc') {
    $('go').onclick = makeAll;
    $('go').disabled = false;
  } else {
    $('error').textContent = 'This browser can’t make 4K MP4 videos. Please open this file in Google Chrome or Microsoft Edge, on a computer.';
    $('error').hidden = false;
  }
  window.pack = { jobs, makeAll };
  document.body.classList.add('ready');
})();
