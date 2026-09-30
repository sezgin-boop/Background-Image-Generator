// Layouts: videos. A video you add is kept in this browser (IndexedDB) and referenced by an id
// (vid-…) the way a photo is, so it goes into any frame: shapes, crops, filters and collages work
// the same. Each frame showing a video has its own player, looping the part of the clip you chose;
// exports use players of their own and step through the clip frame by frame, with its sound.

/** What a video can be (the answer to "how big can it be?" in one place). */
export const VIDEO_LIMITS = {
  bytes: 250 * 1024 * 1024, // one file
  seconds: 180, // one clip you add
  use: 60, // the part of a clip a frame plays, and the longest video export
  perLayout: 4, // videos in one layout
};
export const VIDEO_TYPES = /^video\/(mp4|quicktime|webm|x-m4v)$|\.(mp4|m4v|mov|webm)$/i;

const DB = 'hueloop-layout-media';
const STORE = 'videos';

const clips = new Map(); // id -> { id, url, name, duration, w, h, poster }
const players = new Map(); // element id -> { v, ready, src, el }
let exportPlayers = null; // element id -> video element, while exporting
let playing = false;

export const isVideo = (src) => typeof src === 'string' && src.startsWith('vid-');
export const clipOf = (id) => clips.get(id) || null;

/** 0:07, 1:32 */
export const clock = (s) => `${Math.floor(s / 60)}:${String(Math.floor(s % 60)).padStart(2, '0')}`;

// ---------------------------------------------------------------- storage

function db() {
  return new Promise((resolve, reject) => {
    if (typeof indexedDB === 'undefined') return reject(new Error('no IndexedDB'));
    const req = indexedDB.open(DB, 1);
    req.onupgradeneeded = () => req.result.createObjectStore(STORE, { keyPath: 'id' });
    req.onsuccess = () => resolve(req.result);
    req.onerror = () => reject(req.error);
  });
}

async function put(rec) {
  const d = await db();
  await new Promise((resolve, reject) => {
    const t = d.transaction(STORE, 'readwrite');
    t.objectStore(STORE).put(rec);
    t.oncomplete = resolve;
    t.onerror = () => reject(t.error);
  });
}

async function get(id) {
  const d = await db();
  return new Promise((resolve) => {
    const req = d.transaction(STORE).objectStore(STORE).get(id);
    req.onsuccess = () => resolve(req.result || null);
    req.onerror = () => resolve(null);
  });
}

function idFor(file) {
  const s = `${file.name}|${file.size}|${file.lastModified}`;
  let h = 0x811c9dc5;
  for (let i = 0; i < s.length; i++) {
    h ^= s.charCodeAt(i);
    h = Math.imul(h, 0x01000193) >>> 0;
  }
  return `vid-${h.toString(36)}-${file.size.toString(36)}`;
}

// ---------------------------------------------------------------- adding and restoring

function makeVideo(url) {
  const v = document.createElement('video');
  v.muted = true;
  v.playsInline = true;
  v.preload = 'auto';
  v.src = url;
  const ready = new Promise((resolve) => {
    if (v.readyState >= 2) return resolve(true);
    v.addEventListener('loadeddata', () => resolve(true), { once: true });
    v.addEventListener('error', () => resolve(false), { once: true });
  });
  return { v, ready };
}

/** Move a video to a moment and wait until that picture is there (or a few seconds pass). */
export function seek(v, t) {
  return new Promise((resolve) => {
    if (Math.abs(v.currentTime - t) < 1e-4 && v.readyState >= 2) return resolve();
    const done = () => {
      clearTimeout(timer);
      v.removeEventListener('seeked', done);
      resolve();
    };
    const timer = setTimeout(done, 4000);
    v.addEventListener('seeked', done);
    v.currentTime = t;
  });
}

/** Length, size and a small picture of a clip; fails for videos the browser can't play. */
async function readClip(url) {
  const { v, ready } = makeVideo(url);
  if (!(await ready) || !v.videoWidth) throw new Error('This video can’t be played in this browser. MP4 (H.264) works everywhere.');
  await seek(v, Math.min(0.5, v.duration / 10 || 0));
  const k = 240 / Math.max(v.videoWidth, v.videoHeight);
  const c = document.createElement('canvas');
  c.width = Math.max(1, Math.round(v.videoWidth * k));
  c.height = Math.max(1, Math.round(v.videoHeight * k));
  c.getContext('2d', { willReadFrequently: true }).drawImage(v, 0, 0, c.width, c.height);
  const out = { duration: v.duration, w: v.videoWidth, h: v.videoHeight, poster: c.toDataURL('image/jpeg', 0.8) };
  v.removeAttribute('src');
  v.load();
  return out;
}

/** Add a video file (checked against VIDEO_LIMITS); resolves to its id. */
export async function addVideoFile(file) {
  if (file.size > VIDEO_LIMITS.bytes) throw new Error(`${file.name} is over ${VIDEO_LIMITS.bytes / 1024 / 1024} MB`);
  const id = idFor(file);
  if (clips.has(id)) return id;
  const url = URL.createObjectURL(file);
  let meta;
  try {
    meta = await readClip(url);
  } catch (e) {
    URL.revokeObjectURL(url);
    throw e;
  }
  if (!(meta.duration > 0) || meta.duration > VIDEO_LIMITS.seconds + 0.5) {
    URL.revokeObjectURL(url);
    throw new Error(`${file.name} is ${clock(meta.duration || 0)} long: videos can be up to ${VIDEO_LIMITS.seconds / 60} minutes`);
  }
  clips.set(id, { id, url, name: file.name, ...meta });
  try {
    await put({ id, blob: file, name: file.name, type: file.type, ...meta });
  } catch {
    /* storage full or unavailable: the video lasts until the page closes */
  }
  return id;
}

/** Load saved videos (by id) back from this browser. */
export async function restoreVideos(ids) {
  for (const id of new Set(ids)) {
    if (!isVideo(id) || clips.has(id)) continue;
    try {
      const rec = await get(id);
      if (rec?.blob) clips.set(id, { id, url: URL.createObjectURL(rec.blob), name: rec.name, duration: rec.duration, w: rec.w, h: rec.h, poster: rec.poster });
    } catch {
      /* not in this browser */
    }
  }
}

// ---------------------------------------------------------------- playing in frames

/** The part of the clip a frame plays: { start, end, length } in seconds (60 s at most). */
export function clipRange(el) {
  const dur = clips.get(el.src)?.duration || 0;
  const start = Math.min(Math.max(0, el.trimStart || 0), Math.max(0, dur - 0.1));
  let end = el.trimEnd > 0 ? Math.min(el.trimEnd, dur) : dur;
  end = Math.min(end, start + VIDEO_LIMITS.use);
  if (end <= start + 0.05) end = Math.min(dur, start + 0.1);
  return { start, end, length: Math.max(0.05, end - start) };
}

function dropPlayer(id) {
  const p = players.get(id);
  if (!p) return;
  p.v.pause();
  p.v.removeAttribute('src');
  p.v.load();
  players.delete(id);
}

function playerFor(el) {
  const c = clips.get(el.src);
  if (!c) return null;
  let p = players.get(el.id);
  if (p && p.src !== el.src) {
    dropPlayer(el.id);
    p = null;
  }
  if (!p) {
    const { v, ready } = makeVideo(c.url);
    p = { v, ready, src: el.src, el };
    players.set(el.id, p);
    ready.then(() => {
      v.currentTime = clipRange(p.el).start;
      if (playing) v.play().catch(() => {});
    });
  }
  p.el = el;
  return p;
}

/** What to draw in a frame showing a video: its player's picture, once there is one. */
export function videoFrame(el) {
  if (exportPlayers) {
    const v = exportPlayers.get(el.id);
    return v && v.readyState >= 2 ? v : null;
  }
  const p = playerFor(el);
  return p && p.v.readyState >= 2 ? p.v : null;
}

const videoEls = (pages) => pages.flatMap((p) => p.elements.filter((el) => el.type === 'photo' && isVideo(el.src) && !el.hidden));

/** Resolves when the videos on these pages can be drawn. */
export function videosReady(pages) {
  return Promise.all(videoEls(pages).map((el) => playerFor(el)?.ready));
}

export const hasVideos = (doc) => videoEls(doc.pages).length > 0;
export const videoCount = (doc) => videoEls(doc.pages).length;

/** Keep the players in step with the layout: play or pause them all, drop the unused ones. */
export function syncPlayers(doc, play) {
  playing = play;
  const live = new Set(videoEls(doc.pages).map((el) => el.id));
  for (const [id, p] of players) {
    if (!live.has(id)) {
      dropPlayer(id);
      continue;
    }
    if (play && p.v.paused && p.v.readyState >= 2) p.v.play().catch(() => {});
    if (!play && !p.v.paused) p.v.pause();
  }
}

/** Every frame while videos play: keep each looping in its part. */
export function tickPlayers() {
  for (const p of players.values()) {
    const r = clipRange(p.el);
    if (p.v.currentTime >= r.end - 0.02 || p.v.currentTime < r.start - 0.3) p.v.currentTime = r.start;
    if (playing && p.v.paused && p.v.readyState >= 2 && !p.v.seeking) p.v.play().catch(() => {});
  }
}

/** Show a frame's video at a moment (while its start or end is being set). */
export function showAt(el, t) {
  const p = playerFor(el);
  if (!p) return;
  p.v.pause();
  p.v.currentTime = t;
}

// ---------------------------------------------------------------- export

/** Players for an export, one per frame showing a video on these pages, at the start of its part. */
export async function beginExport(pages) {
  exportPlayers = new Map();
  const els = videoEls(pages).filter((el) => clips.has(el.src));
  await Promise.all(els.map(async (el) => {
    const { v, ready } = makeVideo(clips.get(el.src).url);
    exportPlayers.set(el.id, v);
    await ready;
    await seek(v, clipRange(el).start);
  }));
  return els;
}

/** Move the export players to moment t (seconds) of the export: each loops in its part. */
export async function exportAt(els, t) {
  await Promise.all(els.map((el) => {
    const v = exportPlayers?.get(el.id);
    if (!v) return null;
    const r = clipRange(el);
    const target = r.start + (t % r.length);
    return Math.abs(v.currentTime - target) > 1 / 240 ? seek(v, target) : null;
  }));
}

export function endExport() {
  for (const v of exportPlayers?.values() || []) {
    v.removeAttribute('src');
    v.load();
  }
  exportPlayers = null;
}

/** How long a video export of these pages is, by its videos (the longest part, 60 s at most). */
export function videoLength(pages) {
  const els = videoEls(pages).filter((el) => clips.has(el.src));
  return els.length ? Math.min(VIDEO_LIMITS.use, Math.max(...els.map((el) => clipRange(el).length))) : 0;
}

const decoded = new Map(); // id -> Promise of an AudioBuffer (or null: no sound)

/**
 * The sound of a page's videos for `seconds`, each looping its part at its volume, mixed to
 * stereo; null when none of them has sound (or it is off).
 */
export async function pageSound(pages, seconds, rate = 48000) {
  const els = videoEls(pages).filter((el) => el.sound !== false && (el.volume ?? 1) > 0 && clips.has(el.src));
  if (!els.length || typeof OfflineAudioContext === 'undefined') return null;
  const ctx = new OfflineAudioContext(2, Math.max(1, Math.ceil(seconds * rate)), rate);
  let any = false;
  for (const el of els) {
    if (!decoded.has(el.src)) {
      decoded.set(el.src, fetch(clips.get(el.src).url).then((r) => r.arrayBuffer()).then((b) => ctx.decodeAudioData(b)).catch(() => null));
    }
    const buf = await decoded.get(el.src);
    if (!buf) continue;
    const r = clipRange(el);
    const src = ctx.createBufferSource();
    src.buffer = buf;
    src.loop = true;
    src.loopStart = Math.min(r.start, buf.duration);
    src.loopEnd = Math.min(r.end, buf.duration);
    const g = ctx.createGain();
    g.gain.value = el.volume ?? 1;
    src.connect(g).connect(ctx.destination);
    src.start(0, src.loopStart);
    any = true;
  }
  return any ? ctx.startRendering() : null;
}

/** For automated checks: each player's time, whether it is paused, and how ready it is. */
export const playerStates = () => [...players.values()].map((p) => ({ t: Math.round(p.v.currentTime * 100) / 100, paused: p.v.paused, ready: p.v.readyState }));
