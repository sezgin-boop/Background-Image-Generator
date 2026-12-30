// Edit: the page. Open one photo or one video, frame it for where it will be posted, fix its
// light and color, give it film looks (grain, halation, light leaks, textures, a color grade),
// turn it into ASCII, pixels, print, paint or glitch art (Stylize) and export a picture or an MP4
// with sound. Everything happens in the browser: nothing is uploaded.

import { showBoot } from '../ui/boot.js';
import { spacePlays } from '../ui/space-key.js';
import '../ui/no-zoom.js';
import '../theme.js';
import { themeButton } from '../ui/theme-picker.js';
import { offerBanner, rememberTool } from '../app-install.js';
import { Renderer } from '../renderer.js';
import { createPro, FREE_IMAGE_SIDE, FREE_EXPORTS_DAY } from '../pro.js';
import { createProDialog } from '../ui/pro-dialog.js';
import { createAccount } from '../account.js';
import { createAccountDialog } from '../ui/account-dialog.js';
import { createFeedback } from '../ui/feedback.js';
import { createFavorites } from '../favorites.js';
import { h, icon, toast, downloadBlob, slug } from '../ui/dom.js';
import { slider, segmented, select, toggle, color, subhead, note, custom, button, section } from '../ui/controls.js';
import { getPath, setPath } from '../state.js';
import { PALETTES, PALETTE_GROUPS, paletteCss } from '../palettes.js';
import { sheetGrip } from '../layout/sheet.js';
import { seek } from '../layout/media.js';
import { Develop, drawEdit } from './engine.js';
import { CAMERAS, STOCKS, PROFILES, lutList, addLut, removeLut, getLut, cachedLut } from './film.js';
import { FORMATS, TEXTURE_CHOICES, editDefaults, hydrateEdit, frameAspect, sizeFor } from './model.js';
import { exportPhoto, exportClip, exportLoop, exportSize, clipSpan, openClip, EDIT_VIDEO_MAX, ART_MAX_SIDE } from './export.js';
import { Stylize } from './art/stylize.js';
import { styleById, artOn, artMoves, artIsPro, withStyle } from './art/styles.js';
import { presetById, presetIsPro, withPreset } from './art/presets.js';
import { createBeforeAfter } from '../ui/before-after.js';
import { createPublishDialog } from '../ui/publish-dialog.js';
import { hydrateArt } from './art/data.js';
import { artDefaults } from './art/data.js';
import { createArtView } from './art/panel.js';
import { requestDepth, onDepth, depthFor } from './art/depth.js';
import { requestSelection, requestSubject, onSelect, selectUi, keepFor, parsePts, formatPts } from './art/select.js';
import { areaByDepth, needsDepth, auraFinds, lightPts } from './art/data.js';
import { paint } from './art/paint.js';
import { createUnlock } from '../ui/pro-unlock.js';
import { SAMPLES, sampleUrl, sampleThumb, sampleById } from './samples.js';
import { track } from '../track.js';

// Counted for the site's stats (js/track.js).
track('view_edit');

rememberTool('edit');

const KEY = 'hueloop:edit:v1';
// A photo's moving style loops: every motion makes whole turns in this many seconds, on screen as
// in the Loop (MP4) export, whose length it is (the export window sets it).
const artLoop = { seconds: 5 };
const VIEW_KEY = 'hueloop:edit:view';
const PHOTO_MAX_BYTES = 60 * 1024 * 1024;
const PHOTO_MAX_SIDE = 4096;
const VIDEO_MAX_BYTES = 800 * 1024 * 1024;
const VIDEO_MAX_SECONDS = 10 * 60;
const VIDEO_TYPES = /^video\/(mp4|quicktime|webm|x-m4v)$|\.(mp4|m4v|mov|webm)$/i;
const IMAGE_TYPES = /^image\/|\.(heic|heif|avif|webp|png|jpe?g|gif|bmp)$/i;
const $ = (id) => document.getElementById(id);
const read = (k) => {
  try {
    return localStorage.getItem(k);
  } catch {
    return null;
  }
};
const write = (k, v) => {
  try {
    localStorage.setItem(k, v);
  } catch {
    /* storage unavailable */
  }
};
const clock = (s) => {
  const t = Math.max(0, s || 0);
  const m = Math.floor(t / 60);
  const sec = t - m * 60;
  return `${m}:${sec < 10 ? '0' : ''}${sec.toFixed(1)}`;
};

/** The edit's settings with an undo history (the shared controls bind to it like the studio's). */
class EditStore {
  constructor(initial) {
    this.state = hydrateEdit(initial);
    this.listeners = new Set();
    this.past = [];
    this.future = [];
    this.lastSnapshot = JSON.stringify(this.state);
    this.timer = null;
  }
  view() {
    return this.state;
  }
  subscribe(fn) {
    this.listeners.add(fn);
  }
  emit(info) {
    for (const fn of this.listeners) fn(this.state, info);
  }
  set(path, value, { commit = true } = {}) {
    setPath(this.state, path, value);
    this.emit({ path });
    if (commit) this.scheduleCommit();
  }
  setMany(entries, { commit = true, path = '*' } = {}) {
    for (const [p, v] of Object.entries(entries)) setPath(this.state, p, v);
    this.emit({ path });
    if (commit) this.scheduleCommit();
  }
  update(fn, { commit = true, path = '*' } = {}) {
    fn(this.state);
    this.emit({ path });
    if (commit) this.commit();
  }
  scheduleCommit() {
    clearTimeout(this.timer);
    this.timer = setTimeout(() => this.commit(), 350);
  }
  commit() {
    clearTimeout(this.timer);
    const snap = JSON.stringify(this.state);
    if (snap === this.lastSnapshot) return;
    this.past.push(this.lastSnapshot);
    if (this.past.length > 120) this.past.shift();
    this.future = [];
    this.lastSnapshot = snap;
    this.emit({ path: '#history' });
  }
  undo() {
    this.commit();
    if (!this.past.length) return;
    this.future.push(this.lastSnapshot);
    this.lastSnapshot = this.past.pop();
    this.state = hydrateEdit(JSON.parse(this.lastSnapshot));
    this.emit({ path: '*' });
  }
  redo() {
    if (!this.future.length) return;
    this.past.push(this.lastSnapshot);
    this.lastSnapshot = this.future.pop();
    this.state = hydrateEdit(JSON.parse(this.lastSnapshot));
    this.emit({ path: '*' });
  }
  get canUndo() {
    return this.past.length > 0 || JSON.stringify(this.state) !== this.lastSnapshot;
  }
  get canRedo() {
    return this.future.length > 0;
  }
}

/** The settings with nothing but the framing: the original, for Before. */
function plain(e) {
  const d = editDefaults();
  // The camera's log is still decoded: Before shows the picture as shot, not its raw log.
  return { ...d, format: e.format, frame: e.frame, video: e.video, film: { ...d.film, camera: e.film.camera } };
}

function showFatal(message) {
  document.body.classList.add('ready');
  $('stage').replaceChildren(h('div', { class: 'fatal' },
    h('h2', null, 'Your browser can’t run the editor'),
    h('p', null, message),
    h('p', null, 'Hueloop needs WebGL 2: any recent Chrome, Edge, Firefox or Safari (15+) works. Check that hardware acceleration is on.')));
}

async function main() {
  await showBoot();
  let saved = null;
  try {
    saved = JSON.parse(read(KEY) || 'null');
  } catch {
    saved = null;
  }
  const store = new EditStore(saved || editDefaults());

  // ---- Pro and accounts (exports count against the usual free allowance; Pro is unlimited).
  const pro = createPro();
  let accountDialog = null;
  createProDialog({ pro, me: () => accountDialog?.me });
  pro.refresh().catch(() => {});
  const favorites = createFavorites();
  const account = createAccount({ pro, favorites });
  accountDialog = createAccountDialog({ account, pro, button: $('account'), app: 'edit', onProfile: () => shareUi.editProfile() });
  account.onChange(() => {
    pro.linkToAccount = account.signedIn ? (key) => account.linkLicense(key) : null;
    pro.unlinkFromAccount = account.signedIn ? () => account.unlinkLicense() : null;
    pro.accountEmail = account.signedIn ? account.email : '';
    pro.checkPurchase = account.signedIn ? () => account.checkPurchase() : null;
    pro.signInHint = account.enabled && !account.signedIn ? () => account.requestSignIn('Sign in with the email you used to buy Pro, and Pro turns on by itself.') : null;
  });
  account.ready = account.init().catch(() => ({}));
  const proBtn = $('pro');
  proBtn.prepend(icon('sparkles', 16));
  proBtn.addEventListener('click', () => pro.upgrade());
  const isPro = () => !!pro.isPro();
  const unlock = createUnlock({ pro });
  const syncPro = () => {
    proBtn.classList.toggle('active', isPro());
    proBtn.querySelector('.label').textContent = isPro() ? 'Pro' : 'Go Pro';
    document.body.classList.toggle('is-pro', isPro());
    exportUi?.render();
  };
  pro.onChange(syncPro);

  // ---- The picture: the Studio renderer draws straight into the stage.
  const canvas = h('canvas', { class: 'ed-canvas', 'aria-label': 'Your photo or video' });
  let renderer;
  let develop;
  try {
    renderer = new Renderer(canvas);
    develop = new Develop();
  } catch (e) {
    console.error(e);
    showFatal(e.message);
    return;
  }
  renderer.prewarm?.();
  canvas.addEventListener('webglcontextlost', (e) => {
    e.preventDefault();
    toast('Graphics context lost: reload the page if the picture stays blank.', { error: true, ms: 6000 });
  });

  /** What is open: { kind: 'photo' | 'video', el, url, file, name, w, h, duration }. */
  let media = null;
  let comparing = false;
  let dirty = true;
  let playing = false;
  // Stylize draws over the finished picture on a canvas of its own, laid over the first.
  let sty = null;
  let styFailed = false;
  let artTime = 0;
  let artDrawn = 0;
  let mediaSerial = 0;
  const artT0 = performance.now();
  // The subject found (or lost): draw again.
  onDepth(() => {
    dirty = true;
  });
  onSelect(() => {
    dirty = true;
  });

  const frameBox = h('div', { class: 'ed-frame' }, canvas);
  const pick = h('input', { type: 'file', accept: 'image/*,video/mp4,video/quicktime,video/webm,.mov,.m4v,.heic,.heif', hidden: true });
  document.body.append(pick);
  // Edit is for accounts: anyone can look round, and the sign-in window opens when they pick a
  // photo (theirs or ours) or open a panel. Resolves true once signed in (at once if they are, or
  // when accounts aren't set up on this server).
  const SIGN_IN_WHY = 'Edit is free with a Hueloop account. Sign in with your email to edit your photos and videos.';
  async function needAccount() {
    await account.ready;
    if (account.enabled === false || account.signedIn) return true;
    return accountDialog.open(SIGN_IN_WHY);
  }
  async function openPicker() {
    if (account.signedIn || account.enabled === false) return pick.click();
    if (!(await needAccount())) return;
    // The file window opens only from a click: signing in took longer than a click lasts.
    toast('Signed in. Now choose your photo or video', { ms: 8000, action: { label: 'Choose', run: () => pick.click() } });
  }
  // The photos to start from: on the opening screen, and later in the Samples menu of the top bar.
  const sampleTiles = (onPick) => SAMPLES.map((sm) => h('button', { type: 'button', class: 'ed-sample', title: `Start with ${sm.name}`, onclick: () => onPick(sm.id) },
    h('img', { src: sampleThumb(sm.id), alt: sm.name, width: 360, height: 450, loading: 'lazy', decoding: 'async' }), h('span', null, sm.name)));
  // What a style does, before anything is open: a photo before and after, with a bar to drag.
  const startShow = createBeforeAfter({ tryLabel: 'Try this look', onTry: (it) => openSample(it.sample, it.preset ? { preset: it.preset } : { style: it.style }) });
  startShow.start();
  const empty = h('div', { class: 'ed-empty' },
    h('div', { class: 'ed-start' },
      h('div', { class: 'ed-start-head' },
        h('h1', null, 'Turn a photo into something else'),
        h('p', null, 'ASCII, glowing letters and dots, light trails, pixel art, halftone, glitch, paint and 180 more styles, plus film looks and color. It all happens on your device: nothing is uploaded.'),
        h('div', { class: 'ed-empty-actions' },
          h('button', { type: 'button', class: 'btn primary ed-start-open', onclick: openPicker }, icon('upload', 16), 'Open a photo or video'),
          h('span', { class: 'ed-empty-note' }, 'or drop a file anywhere'))),
      startShow.el,
      h('div', { class: 'ed-start-or' }, h('span', null, 'Or start with one of ours')),
      h('div', { class: 'ed-samples' }, sampleTiles((id) => openSample(id)))));
  const hintEl = h('div', { class: 'ed-hint' }, 'Drag to move · scroll or pinch to zoom · double-click to reset');
  $('stage').append(frameBox, empty, hintEl);

  // ---- Opening files
  async function loadPhoto(file, name) {
    if (file.size > PHOTO_MAX_BYTES) throw new Error(`${name} is over ${PHOTO_MAX_BYTES / 1024 / 1024} MB`);
    let bmp;
    try {
      bmp = await createImageBitmap(file, { imageOrientation: 'from-image' });
    } catch {
      // Older Safari: through an <img>.
      const url = URL.createObjectURL(file);
      try {
        const im = new Image();
        im.src = url;
        await im.decode();
        bmp = im;
      } catch {
        throw new Error(`${name} can’t be opened in this browser. JPG, PNG and WebP work everywhere.`);
      } finally {
        URL.revokeObjectURL(url);
      }
    }
    const w = bmp.width || bmp.naturalWidth;
    const hh = bmp.height || bmp.naturalHeight;
    // Kept at up to 4096 pixels on the long side: sharp in any export, and within every graphics chip.
    const k = Math.min(1, PHOTO_MAX_SIDE / Math.max(w, hh));
    const c = document.createElement('canvas');
    c.width = Math.max(1, Math.round(w * k));
    c.height = Math.max(1, Math.round(hh * k));
    const ctx = c.getContext('2d');
    ctx.imageSmoothingQuality = 'high';
    ctx.drawImage(bmp, 0, 0, c.width, c.height);
    bmp.close?.();
    return { kind: 'photo', el: c, file, name, w: c.width, h: c.height, duration: 0 };
  }

  async function loadVideo(file, name) {
    if (file.size > VIDEO_MAX_BYTES) throw new Error(`${name} is over ${VIDEO_MAX_BYTES / 1024 / 1024} MB`);
    const url = URL.createObjectURL(file);
    const v = await openClip(url);
    if (!v) {
      URL.revokeObjectURL(url);
      throw new Error(`${name} can’t be played in this browser. MP4 (H.264) works everywhere.`);
    }
    if (!(v.duration > 0) || v.duration > VIDEO_MAX_SECONDS + 0.5) {
      URL.revokeObjectURL(url);
      throw new Error(`${name} is ${clock(v.duration)} long: videos can be up to ${VIDEO_MAX_SECONDS / 60} minutes`);
    }
    return { kind: 'video', el: v, url, file, name, w: v.videoWidth, h: v.videoHeight, duration: v.duration };
  }

  async function openFile(file) {
    if (!file) return;
    if (!(await needAccount())) return;
    const name = file.name || 'Untitled';
    const isVid = VIDEO_TYPES.test(file.type) || VIDEO_TYPES.test(name);
    const isImg = !isVid && (IMAGE_TYPES.test(file.type) || IMAGE_TYPES.test(name));
    if (!isVid && !isImg) {
      toast('That file is not a photo or a video', { error: true });
      return;
    }
    if (isVid) toast('Opening your video…', { ms: 2000 });
    let next;
    try {
      next = isVid ? await loadVideo(file, name) : await loadPhoto(file, name);
    } catch (e) {
      toast(e.message || 'That file could not be opened', { error: true, ms: 5000 });
      return;
    }
    closeMedia();
    media = next;
    mediaSerial++;
    // A new file starts framed afresh (and a new clip plays whole); the look you made stays.
    store.update((s) => {
      const d = editDefaults();
      s.frame = { ...d.frame, fill: s.frame.fill };
      s.video = d.video;
      if (media.kind === 'video') s.video.end = Math.min(media.duration, EDIT_VIDEO_MAX);
    }, { path: 'open' });
    store.past = [];
    store.future = [];
    store.lastSnapshot = JSON.stringify(store.state);
    if (media.kind === 'video') {
      media.el.addEventListener('seeked', () => (dirty = true));
      media.el.muted = store.state.video.muted;
    }
    document.body.classList.add('has-media');
    document.body.classList.toggle('has-video', media.kind === 'video');
    $('file-name').textContent = name;
    panels.refresh();
    transport.refresh();
    layout();
    dirty = true;
    exportUi?.render();
  }

  function closeMedia() {
    if (!media) return;
    setPlaying(false);
    if (media.kind === 'video') {
      media.el.removeAttribute('src');
      media.el.load();
      URL.revokeObjectURL(media.url);
    }
    media = null;
  }

  /** One of our photos (js/edit/samples.js), opened on the styles: that is what they are for. */
  /** Open one of our photos; `look` ({ preset } or { style }) puts that look on it (free ones only). */
  async function openSample(id, look = null) {
    const sm = sampleById(id);
    try {
      const res = await fetch(sampleUrl(sm.id));
      if (!res.ok) throw new Error('missing');
      const blob = await res.blob();
      await openFile(new File([blob], `${sm.name}.webp`, { type: blob.type || 'image/webp' }));
      if (media) panels.setView('art');
      const pr = look?.preset ? presetById(look.preset) : null;
      const st = look?.style ? styleById(look.style) : null;
      if (media && pr && (isPro() || !presetIsPro(pr))) store.update((s) => { s.art = { ...withPreset(s.art, pr.id), keep: 0 }; }, { path: 'art.style' });
      else if (media && st && (isPro() || !st.pro)) store.update((s) => { s.art = { ...withStyle(s.art, st.id), keep: 0 }; }, { path: 'art.style' });
    } catch {
      toast('That photo could not be loaded', { error: true });
    }
  }
  // Samples, once something is open: a small window under its button in the top bar.
  const samplesBtn = $('samples');
  if (samplesBtn) {
    samplesBtn.prepend(icon('image', 15));
    const pop = h('div', { class: 'ed-samples-pop glass', hidden: true, role: 'dialog', 'aria-label': 'Photos to try' },
      h('div', { class: 'ed-samples-pop-head' }, 'Photos to try'),
      h('div', { class: 'ed-samples' }, sampleTiles((id) => {
        pop.hidden = true;
        openSample(id);
      })));
    document.body.append(pop);
    samplesBtn.addEventListener('click', () => {
      pop.hidden = !pop.hidden;
      if (pop.hidden) return;
      const r = samplesBtn.getBoundingClientRect();
      pop.style.top = `${Math.round(r.bottom + 8)}px`;
      pop.style.left = `${Math.round(Math.max(8, Math.min(window.innerWidth - pop.offsetWidth - 8, r.left)))}px`;
    });
    document.addEventListener('pointerdown', (e) => {
      if (!pop.hidden && !pop.contains(e.target) && !samplesBtn.contains(e.target)) pop.hidden = true;
    });
    document.addEventListener('keydown', (e) => e.key === 'Escape' && (pop.hidden = true));
  }

  pick.addEventListener('change', () => {
    openFile(pick.files[0]);
    pick.value = '';
  });
  $('open-file').prepend(icon('upload', 15));
  $('open-file').addEventListener('click', openPicker);
  const stageEl = $('stage');
  stageEl.addEventListener('dragover', (e) => {
    if (![...(e.dataTransfer?.types || [])].includes('Files')) return;
    e.preventDefault();
    stageEl.classList.add('drop-target');
  });
  stageEl.addEventListener('dragleave', () => stageEl.classList.remove('drop-target'));
  stageEl.addEventListener('drop', (e) => {
    e.preventDefault();
    stageEl.classList.remove('drop-target');
    const f = [...(e.dataTransfer?.files || [])][0];
    if (f) openFile(f);
  });
  window.addEventListener('paste', (e) => {
    const f = [...(e.clipboardData?.files || [])][0];
    if (f) openFile(f);
  });

  // ---- Size of the picture on screen: the frame's shape, as big as the stage allows.
  let view = { w: 1, h: 1, cssW: 1, cssH: 1 };
  function layout() {
    const cs = getComputedStyle(stageEl);
    const pad = window.matchMedia('(max-width: 1000px)').matches ? 14 : 28;
    const aw = Math.max(40, stageEl.clientWidth - parseFloat(cs.paddingLeft) - parseFloat(cs.paddingRight) - pad * 2);
    const ah = Math.max(40, stageEl.clientHeight - parseFloat(cs.paddingTop) - parseFloat(cs.paddingBottom) - pad * 2);
    const a = media ? frameAspect(store.state, media.w, media.h) : 1;
    let cssW = aw;
    let cssH = aw / a;
    if (cssH > ah) {
      cssH = ah;
      cssW = ah * a;
    }
    const dpr = Math.min(2, window.devicePixelRatio || 1);
    // Drawn sharp, but never more than ~1800 pixels across (it stays smooth while a video plays).
    const k = Math.min(dpr, 1800 / Math.max(cssW, cssH));
    const s = sizeFor(a, Math.round(Math.max(cssW, cssH) * k));
    view = { w: s.width, h: s.height, cssW: Math.round(cssW), cssH: Math.round(cssH) };
    frameBox.style.width = `${view.cssW}px`;
    frameBox.style.height = `${view.cssH}px`;
    dirty = true;
  }
  new ResizeObserver(layout).observe(stageEl);

  // ---- Drawing
  function span() {
    return media?.kind === 'video' ? clipSpan(store.state, media.duration) : null;
  }
  /** The picture as it is before any style, on the main canvas. Returns false when it couldn't be drawn. */
  function drawBase(e) {
    const sp = span();
    const t = sp ? Math.max(0, (media.el.currentTime - sp.start) / sp.speed) : 0;
    try {
      drawEdit(renderer, develop, media.el, e, { width: view.w, height: view.h, time: t, seconds: sp ? sp.length : 8, still: !sp });
      return true;
    } catch (err) {
      console.error(err);
      return false;
    }
  }
  /** The Stylize engine of the preview, made when first needed (and again after a lost graphics context). */
  function stylizer() {
    if (styFailed) return null;
    if (sty && !sty.gl.isContextLost()) return sty;
    try {
      const next = new Stylize();
      next.canvas.className = 'ed-art-canvas';
      next.canvas.setAttribute('aria-hidden', 'true');
      next.canvas.addEventListener('webglcontextlost', (ev) => {
        ev.preventDefault();
        dirty = true;
      });
      sty?.canvas.remove();
      frameBox.append(next.canvas);
      sty = next;
    } catch (err) {
      console.error(err);
      styFailed = true;
      sty = null;
      toast('Stylize can’t start in this browser: the picture is shown without it.', { error: true, ms: 6000 });
    }
    return sty;
  }
  /**
   * The style over the picture. `fresh` hands the engine the picture just drawn; without it the
   * one it already has is drawn again, a moment later (a photo whose style moves).
   */
  function drawArt(e, fresh) {
    const s = artOn(e.art) ? stylizer() : null;
    if (s) {
      const sp = span();
      // A video's style keeps time with the clip; a photo's runs on the clock, if it moves at all.
      // Still: held on the moment it was stopped at.
      artTime = !artMoves(e.art) ? e.art.freeze ?? 1.3 : sp ? Math.max(0, (media.el.currentTime - sp.start) / sp.speed) : (performance.now() - artT0) / 1000;
      // Subject or Background: how near each part is, worked out (once for this picture and framing)
      // from the picture just drawn. Until it is ready the style shows all over.
      // Selection: what was clicked, found by the selection model. Subject and Background: the
      // depth first, then the nearest thing traced exactly. (For this picture and framing only.)
      if (fresh && !comparing) {
        const key = `${mediaSerial}:${JSON.stringify(e.frame)}`;
        keepFor(key);
        // (Aura's own shape is what is near too, on a photo: a video's subject moves, one map would not.)
        if ((auraFinds(e.art) && media.kind !== 'video') || needsDepth({ ...e.art, style: '' })) requestDepth(canvas, key);
        if (areaByDepth(e.art)) {
          const dm = depthFor(key);
          if (dm) requestSubject(canvas, key, dm, dm.auto + (e.art.areaCut || 0));
        } else if (e.art.area === 'select') requestSelection(canvas, key, e.art.areaPts);
        else if (e.art.area === 'paint') paint.load(e.art.areaPaint, view.w / Math.max(1, view.h));
      }
      try {
        // (What is read from the picture once, its levels and a palette taken from it, is read again when its light or color changes.)
        s.render(fresh ? canvas : null, e.art, { width: view.w, height: view.h, time: artTime, loop: sp ? 0 : artLoop.seconds, showMask: selectUi.on && selectUi.kind !== 'light' && !comparing, id: `${mediaSerial}:${JSON.stringify([e.light, e.color, e.film.stock, e.film.lut, e.looks.map, e.frame.fit])}` });
      } catch (err) {
        console.error(err);
      }
    }
    frameBox.classList.toggle('art-on', !!s);
  }
  function draw() {
    if (!media) return;
    const e = comparing ? plain(store.state) : store.state;
    if (drawBase(e)) drawArt(e, true);
  }
  /** A small square copy of the picture before any style: what the style thumbnails are drawn from. */
  function snapshot(side) {
    if (!media || !drawBase(store.state)) return null;
    const c = document.createElement('canvas');
    c.width = side;
    c.height = side;
    const k = side / Math.min(view.w, view.h);
    c.getContext('2d').drawImage(canvas, (side - view.w * k) / 2, (side - view.h * k) / 2, view.w * k, view.h * k);
    dirty = true;
    return c;
  }
  /** The page of a text style as characters (see Stylize.text), from the picture as it is shown. */
  function artText(opts) {
    if (!media || !artOn(store.state.art)) return null;
    draw();
    return sty && !sty.gl.isContextLost() ? sty.text(opts) : null;
  }
  function frame(now) {
    requestAnimationFrame(frame);
    // Selecting ends when Stylize is left.
    if (selectUi.on && panels.view !== 'art') selectUi.set({ on: false });
    if (media?.kind === 'video' && playing) {
      const sp = span();
      const v = media.el;
      // Loops in the part you chose.
      if (v.currentTime >= sp.end - 0.02 || v.currentTime < sp.start - 0.05 || v.ended) {
        v.currentTime = sp.start;
        if (v.paused) v.play().catch(() => {});
      }
      dirty = true;
      transport.tick();
    }
    if (!dirty) {
      // A photo whose style moves (rain, shimmer, signal trouble): only the style is drawn again,
      // about thirty times a second.
      const a = store.state.art;
      if (media && media.kind !== 'video' && !comparing && !document.hidden && now - artDrawn > 30 && artMoves(a)) {
        artDrawn = now;
        drawArt(store.state, false);
      }
      return;
    }
    dirty = false;
    artDrawn = now;
    draw();
  }
  requestAnimationFrame(frame);

  function setPlaying(on) {
    if (!media || media.kind !== 'video') {
      playing = false;
      return;
    }
    playing = on;
    const v = media.el;
    if (on) {
      const sp = span();
      if (v.currentTime < sp.start || v.currentTime >= sp.end - 0.05) v.currentTime = sp.start;
      v.playbackRate = sp.speed;
      v.muted = store.state.video.muted;
      v.volume = Math.min(1, store.state.video.volume);
      v.play().catch(() => {
        // Sound may need a tap first; play silently instead.
        v.muted = true;
        v.play().catch(() => {});
      });
    } else v.pause();
    transport.sync();
  }

  // Selecting on the picture: picking Selection with nothing picked starts it; leaving Selection
  // or Stylize ends it. The points show as dots over the picture while it is on.
  const ptsLayer = h('div', { class: 'ed-pts', 'aria-hidden': 'true' });
  frameBox.append(ptsLayer);
  let lastArea = store.state.art.area;
  // (Selecting points for the AI, placing lights, or painting the brush mask: see selectUi.kind.)
  const picking = (a) => selectUi.on && panels.view === 'art' && !!media && (selectUi.kind === 'light' || a.area === (selectUi.kind === 'paint' ? 'paint' : 'select'));
  const syncPick = () => {
    const a = store.state.art;
    const on = picking(a);
    if (selectUi.on && !on) selectUi.set({ on: false });
    document.body.classList.toggle('ed-selecting', on);
    document.body.classList.toggle('ed-painting', on && selectUi.kind === 'paint');
    // The lights show as dots whenever Stylize is open (they can be seen and cleared); the AI's points only while selecting.
    const dots = [];
    if (on && selectUi.kind === 'select') dots.push(...parsePts(a.areaPts).map((p) => h('i', { class: p[2] ? 'add' : 'remove', style: `left:${p[0] * 100}%;top:${p[1] * 100}%` })));
    if (on && selectUi.kind === 'light') dots.push(...lightPts(a).map((p) => h('i', { class: 'light', style: `left:${p[0] * 100}%;top:${p[1] * 100}%` })));
    ptsLayer.hidden = !dots.length;
    ptsLayer.replaceChildren(...dots);
    dirty = true;
  };
  selectUi.subs.add(syncPick);
  paint.onChange(() => {
    dirty = true;
  });
  const spot = (e) => {
    const r = canvas.getBoundingClientRect();
    return [(e.clientX - r.left) / r.width, (e.clientY - r.top) / r.height];
  };
  canvas.addEventListener('click', (e) => {
    const a = store.state.art;
    if (!picking(a) || selectUi.kind === 'paint') return;
    const [x, y] = spot(e);
    if (x < 0 || x > 1 || y < 0 || y > 1) return;
    if (selectUi.kind === 'light') {
      // Up to four lights: a fifth takes the place of the first.
      const pts = [...lightPts(a), [x, y]].slice(-4);
      store.set('art.areaLights', pts.map((p) => `${p[0].toFixed(3)},${p[1].toFixed(3)}`).join(';'));
      return;
    }
    const take = selectUi.mode === 'remove' || e.altKey || e.shiftKey;
    store.set('art.areaPts', formatPts([...parsePts(a.areaPts), [x, y, take ? 0 : 1]]));
  });
  // The brush: drag on the picture to paint where the style shows (Erase, or Alt, takes it away).
  let brushAt = null;
  canvas.addEventListener('pointerdown', (e) => {
    if (!picking(store.state.art) || selectUi.kind !== 'paint') return;
    e.preventDefault();
    canvas.setPointerCapture(e.pointerId);
    paint.load(store.state.art.areaPaint, view.w / Math.max(1, view.h));
    brushAt = spot(e);
    paint.stroke(brushAt[0], brushAt[1], brushAt[0], brushAt[1], selectUi.brush, selectUi.mode === 'remove' || e.altKey);
  });
  canvas.addEventListener('pointermove', (e) => {
    if (!brushAt) return;
    const p = spot(e);
    paint.stroke(brushAt[0], brushAt[1], p[0], p[1], selectUi.brush, selectUi.mode === 'remove' || e.altKey);
    brushAt = p;
  });
  const endBrush = () => {
    if (!brushAt) return;
    brushAt = null;
    store.set('art.areaPaint', paint.url());
    store.commit?.();
  };
  canvas.addEventListener('pointerup', endBrush);
  canvas.addEventListener('pointercancel', endBrush);
  store.subscribe((s, info) => {
    dirty = true;
    if (s.art.area !== lastArea) {
      if (s.art.area === 'select' && !parsePts(s.art.areaPts).length) selectUi.set({ on: true, kind: 'select' });
      if (s.art.area === 'paint') selectUi.set({ on: true, kind: 'paint', mode: 'add' });
      lastArea = s.art.area;
    }
    if (s.art.area === 'paint') paint.load(s.art.areaPaint, view.w / Math.max(1, view.h));
    syncPick();
    if (info.path === '#history' || info.path === '*' || info.path === 'open') write(KEY, JSON.stringify(s));
    if (info.path === 'format' || info.path === '*' || info.path === 'frame.turn' || info.path === 'open') layout();
    if (media?.kind === 'video' && /^video\.|^\*$/.test(info.path)) {
      const v = media.el;
      v.playbackRate = clipSpan(s, media.duration).speed;
      v.muted = s.video.muted;
      v.volume = Math.min(1, s.video.volume);
      transport.refresh();
    }
    panels.sync();
    syncTop();
  });

  // ---- Moving and zooming the picture in its frame
  const pointers = new Map();
  let gesture = null;
  // The picture is moved and zoomed in its frame only with Frame open: anywhere else a drag or a
  // scroll over it would change the crop by accident.
  const framing = () => panels.view === 'frame';
  canvas.addEventListener('pointerdown', (e) => {
    if (!media || !framing()) return;
    canvas.setPointerCapture(e.pointerId);
    pointers.set(e.pointerId, { x: e.clientX, y: e.clientY });
    const f = store.state.frame;
    const pts = [...pointers.values()];
    gesture = pts.length === 2
      ? { kind: 'pinch', d0: Math.hypot(pts[0].x - pts[1].x, pts[0].y - pts[1].y), zoom0: f.zoom }
      : { kind: 'pan', x0: e.clientX, y0: e.clientY, fx: f.x, fy: f.y };
  });
  canvas.addEventListener('pointermove', (e) => {
    if (!pointers.has(e.pointerId) || !gesture) return;
    pointers.set(e.pointerId, { x: e.clientX, y: e.clientY });
    const pts = [...pointers.values()];
    if (gesture.kind === 'pinch' && pts.length >= 2) {
      const d = Math.hypot(pts[0].x - pts[1].x, pts[0].y - pts[1].y);
      store.set('frame.zoom', Math.min(5, Math.max(0.2, gesture.zoom0 * (d / Math.max(1, gesture.d0)))), { commit: false });
    } else if (gesture.kind === 'pan') {
      store.setMany({
        'frame.x': gesture.fx + (e.clientX - gesture.x0) / view.cssW,
        'frame.y': gesture.fy + (e.clientY - gesture.y0) / view.cssH,
      }, { commit: false, path: 'frame.x' });
    }
  });
  const endPointer = (e) => {
    if (!pointers.delete(e.pointerId)) return;
    if (!pointers.size) {
      gesture = null;
      store.commit();
    } else if (gesture?.kind === 'pinch') {
      const [p] = [...pointers.values()];
      const f = store.state.frame;
      gesture = { kind: 'pan', x0: p.x, y0: p.y, fx: f.x, fy: f.y };
    }
  };
  canvas.addEventListener('pointerup', endPointer);
  canvas.addEventListener('pointercancel', endPointer);
  canvas.addEventListener('wheel', (e) => {
    if (!media || !framing()) return;
    e.preventDefault();
    const z = store.state.frame.zoom * Math.exp(-e.deltaY * (e.ctrlKey ? 0.01 : 0.0015));
    store.set('frame.zoom', Math.min(5, Math.max(0.2, z)));
  }, { passive: false });
  canvas.addEventListener('dblclick', () => framing() && store.setMany({ 'frame.x': 0.5, 'frame.y': 0.5, 'frame.zoom': 1 }, { path: 'frame.x' }));

  // ---- Before: hold to see the original
  const compareBtn = $('compare');
  compareBtn.prepend(icon('eye', 15));
  const setCompare = (on) => {
    comparing = on;
    compareBtn.classList.toggle('active', on);
    document.body.classList.toggle('comparing', on);
    dirty = true;
  };
  compareBtn.addEventListener('pointerdown', (e) => {
    e.preventDefault();
    setCompare(true);
  });
  for (const ev of ['pointerup', 'pointerleave', 'pointercancel']) compareBtn.addEventListener(ev, () => comparing && setCompare(false));
  compareBtn.addEventListener('click', (e) => e.preventDefault());

  // ================================================================ panels

  const panels = createEditPanels({ store, host: $('panel-views'), rail: $('rail'), media: () => media, onOpen: openPicker, guard: needAccount, onReset: (sec) => resetSection(sec), redraw: () => (dirty = true), isPro, snapshot, artText, unlock, rightHost: $('panel-right'), artTime: () => artTime });

  function resetSection(sec) {
    const d = editDefaults();
    store.update((s) => {
      if (sec === 'frame') s.frame = { ...d.frame };
      if (sec === 'adjust') {
        s.light = d.light;
        s.color = d.color;
        s.detail = d.detail;
      }
      if (sec === 'looks') s.looks = { ...d.looks, map: s.looks.map, mapColors: s.looks.mapColors, mapAmount: s.looks.mapAmount };
      if (sec === 'film') s.film = { ...d.film, camera: s.film.camera };
      if (sec === 'art') s.art = artDefaults();
      if (sec === 'video') {
        s.video = d.video;
        if (media?.kind === 'video') s.video.end = Math.min(media.duration, EDIT_VIDEO_MAX);
      }
    });
  }

  // ---- Video: play, scrub and trim, under the picture
  const transport = createTransport({ host: $('transport'), store, media: () => media, isPlaying: () => playing, setPlaying, redraw: () => (dirty = true) });

  // ---- Top bar
  const fmtBtn = $('format');
  const syncTop = () => {
    const f = FORMATS.find((x) => x.id === store.state.format) || FORMATS[0];
    fmtBtn.replaceChildren(...[h('span', { class: 'lp-fmt-dot' }), h('span', { class: 'label' }, f.label), f.ratio ? h('span', { class: 'lp-fmt-size' }, `${f.ratio[0]}:${f.ratio[1]}`) : null].filter(Boolean));
    undoBtn.disabled = !store.canUndo;
    redoBtn.disabled = !store.canRedo;
  };
  fmtBtn.addEventListener('click', () => panels.setView('frame'));
  const undoBtn = $('undo');
  const redoBtn = $('redo');
  undoBtn.append(icon('undo', 16));
  redoBtn.append(icon('redo', 16));
  undoBtn.addEventListener('click', () => store.undo());
  redoBtn.addEventListener('click', () => store.redo());
  $('export').prepend(icon('download', 16));

  // ---- Export
  // ---- Sharing what was made on the community's wall (functions/api/community, kind "made"): the
  // picture as it is shown, and the look that made it, so others can try the look on their photo.
  const LOOK_SKIP = ['areaPts', 'areaPaint', 'areaLights', 'play', 'freeze', 'preset'];
  const encodeLook = (art) => {
    const out = {};
    const d = hydrateArt(null);
    // (Only what differs from a fresh start: short, and it grows with new settings by itself.)
    for (const k of Object.keys(d)) if (!LOOK_SKIP.includes(k) && JSON.stringify(art[k]) !== JSON.stringify(d[k])) out[k] = art[k];
    // A selection made by clicking belongs to this picture: the look goes out all over.
    if (out.area === 'select' || out.area === 'paint') delete out.area;
    const bytes = new TextEncoder().encode(JSON.stringify(out));
    let bin = '';
    for (const b of bytes) bin += String.fromCharCode(b);
    return `e=${btoa(bin).replace(/\+/g, '-').replace(/\//g, '_').replace(/=+$/, '')}`;
  };
  const decodeLook = (data) => {
    const m = /^e=([A-Za-z0-9_-]+)$/.exec(data || '');
    if (!m) return null;
    const bin = atob(m[1].replace(/-/g, '+').replace(/_/g, '/'));
    return hydrateArt(JSON.parse(new TextDecoder().decode(Uint8Array.from(bin, (c) => c.charCodeAt(0)))));
  };
  /** The picture as it is shown now, small enough to share: at most 1280 px, about 300 KB. */
  async function sharePicture() {
    if (!media) return null;
    draw();
    const src = artOn(store.state.art) && sty && !sty.gl.isContextLost() ? sty.canvas : canvas;
    const k = Math.min(1, 1280 / Math.max(src.width, src.height));
    const c = document.createElement('canvas');
    c.width = Math.max(64, Math.round(src.width * k));
    c.height = Math.max(64, Math.round(src.height * k));
    const g = c.getContext('2d');
    g.fillStyle = '#000';
    g.fillRect(0, 0, c.width, c.height);
    g.drawImage(src, 0, 0, c.width, c.height);
    for (const q of [0.86, 0.78, 0.68, 0.56, 0.44]) {
      const url = c.toDataURL('image/webp', q);
      const jpeg = url.startsWith('data:image/webp') ? url : c.toDataURL('image/jpeg', q);
      if (jpeg.length < 400 * 1024) return { url: jpeg, w: c.width, h: c.height };
    }
    return null;
  }
  const shareUi = createPublishDialog({
    account,
    made: {
      picture: sharePicture,
      data: () => encodeLook(store.state.art),
      name: () => presetById(store.state.art.preset)?.name || styleById(store.state.art.style)?.name || '',
      base: () => store.state.art.style || '',
      pro: () => artIsPro(store.state.art),
    },
  });
  function shareMade(from) {
    if (!media) return toast('Open a photo first, make something, then share it.');
    if (media.kind === 'video') setPlaying(false);
    track(`edit_share_${from}`);
    shareUi.open();
  }
  $('share-made')?.prepend(icon('upload', 15));
  $('share-made')?.addEventListener('click', () => shareMade('top'));
  // After a save: a small card offering to share it (at most once every few saves, never twice in a row dismissed).
  const shareCard = h('div', { class: 'ed-share-card glass', hidden: true });
  document.body.append(shareCard);
  let shareTimer = 0;
  function offerShare() {
    let off = 0;
    try {
      off = Number(localStorage.getItem('hueloop:edit:share-off') || 0);
    } catch { /* storage unavailable */ }
    if (Date.now() < off || !account.enabled || !artOn(store.state.art)) return;
    const closeCard = (later) => {
      shareCard.classList.remove('show');
      clearTimeout(shareTimer);
      setTimeout(() => (shareCard.hidden = true), 250);
      if (later) try { localStorage.setItem('hueloop:edit:share-off', String(Date.now() + 3 * 864e5)); } catch { /* storage unavailable */ }
    };
    const pic = h('span', { class: 'ed-share-pic' });
    sharePicture().then((t) => t && pic.append(h('img', { src: t.url, alt: '' }))).catch(() => {});
    shareCard.replaceChildren(pic,
      h('div', { class: 'ed-share-text' }, h('b', null, 'That looks great. Share it?'), h('span', null, 'Put it on the community wall with your name on it. Others can try your look.')),
      h('div', { class: 'ed-share-btns' },
        h('button', { type: 'button', class: 'btn primary small', onclick: () => { closeCard(false); shareMade('card'); } }, icon('upload', 14), 'Share to the community'),
        h('button', { type: 'button', class: 'btn small', onclick: () => closeCard(true) }, 'Not now')),
      h('button', { type: 'button', class: 'icon-btn ed-share-x', 'aria-label': 'Close', onclick: () => closeCard(false) }, icon('close', 14)));
    shareCard.hidden = false;
    requestAnimationFrame(() => shareCard.classList.add('show'));
    clearTimeout(shareTimer);
    shareTimer = setTimeout(() => closeCard(false), 16000);
  }
  /** A look from the wall (?look=<id>): put on the photo that is open, or on one of ours. */
  async function openLook(id) {
    try {
      const r = await fetch(`/api/community/p/${encodeURIComponent(id)}`);
      const d = await r.json();
      const art = r.ok && d.preset?.tag === 'made' ? decodeLook(d.data) : null;
      if (!art) throw new Error('none');
      const st = styleById(art.style);
      if (st?.pro && !isPro()) art.style = '';
      if (!media) await openSample('portrait');
      if (!media) return;
      store.update((s) => { s.art = { ...art, areaPts: '', play: true }; }, { path: 'art.style' });
      panels.setView('art');
      toast(`“${d.preset.name}” by @${d.preset.creator?.handle || 'someone'}: its look is on. Open your own photo to use it.`, { ms: 6000 });
      fetch(`/api/community/p/${encodeURIComponent(id)}/use`, { method: 'POST' }).catch(() => {});
    } catch {
      toast('That look could not be opened', { error: true });
    }
  }
  const exportUi = createEditExport({ store, media: () => media, isPro, pro, account, pause: () => setPlaying(false), artTime: () => artTime, onSaved: () => offerShare(), onShare: () => shareMade('export') });
  $('export').addEventListener('click', () => {
    if (!media) {
      toast('Open a photo or a video first');
      openPicker();
      return;
    }
    exportUi.open();
  });

  // ---- Rail extras: theme, contact
  const feedback = createFeedback({
    app: 'edit',
    account,
    context: () => (media ? `${media.kind} ${media.w} × ${media.h}${media.duration ? `, ${clock(media.duration)}` : ''}, format ${store.state.format}` : 'nothing open'),
  });
  const phoneAccount = () => (window.matchMedia('(max-width: 680px)').matches && account.enabled !== false ? accountDialog?.accountRow() : null);
  $('rail').append(themeButton({ label: 'Theme', extra: phoneAccount }), h('button', { type: 'button', class: 'rail-btn rail-contact', title: 'Contact us: share an idea, report a bug or ask a question', onclick: () => feedback.open() },
    icon('comment', 20), h('span', { class: 'rail-label' }, 'Contact')));
  offerBanner({ bottom: matchMedia('(max-width: 1000px)').matches ? '70px' : '12px' });
  sheetGrip($('panel-views'), { key: 'edit-panels', onClose: () => panels.setView('') });

  // ---- Keys
  // Space plays a video even when a button was just clicked (it never presses that button again).
  spacePlays(() => {
    if (media?.kind === 'video' && document.querySelector('.ed-x-back')?.hidden !== false) setPlaying(!playing);
  });
  window.addEventListener('keydown', (e) => {
    const t = e.target;
    // Typing in a text box keeps the box's own shortcuts; a slider, switch, color or menu you
    // just used still lets Ctrl+Z / Ctrl+Y undo and redo the edit.
    const typing = (t instanceof HTMLInputElement && !['range', 'checkbox', 'button', 'color', 'file'].includes(t.type)) || t instanceof HTMLTextAreaElement || t?.isContentEditable;
    if (typing) return;
    const mod = e.metaKey || e.ctrlKey;
    const control = t instanceof HTMLInputElement || t?.tagName === 'SELECT';
    if (control && !mod) return;
    if (mod && e.key.toLowerCase() === 'z') {
      e.preventDefault();
      if (e.shiftKey) store.redo();
      else store.undo();
    } else if (mod && e.key.toLowerCase() === 'y') {
      e.preventDefault();
      store.redo();
    } else if (mod && e.key.toLowerCase() === 'o') {
      e.preventDefault();
      openPicker();
    } else if (!mod && e.key === '\\') {
      if (!e.repeat) setCompare(true);
    } else if (!mod && e.key === ' ' && media?.kind === 'video') {
      e.preventDefault();
      setPlaying(!playing);
    } else if (!mod && e.key.toLowerCase() === 'e' && media) {
      exportUi.open();
    } else if (!mod && e.key.toLowerCase() === 'o') {
      openPicker();
    }
  });
  window.addEventListener('keyup', (e) => {
    if (e.key === '\\' && comparing) setCompare(false);
  });

  syncPro();
  syncTop();
  panels.setView(read(VIEW_KEY) || (window.matchMedia('(max-width: 1000px)').matches ? '' : 'adjust'));
  panels.sync();
  layout();
  document.body.classList.add('ready');
  // ?sample opens one of our photos (the home page's "Try it" link); ?sample=<id> a certain one.
  const wanted = new URLSearchParams(location.search);
  if (wanted.has('look')) openLook(wanted.get('look'));
  else if (wanted.has('sample')) openSample(wanted.get('sample'), wanted.has('preset') ? { preset: wanted.get('preset') } : wanted.has('style') ? { style: wanted.get('style') } : null);
}

// ================================================================ panels

const VIEWS = [
  { id: 'frame', label: 'Frame', icon: 'crop' },
  { id: 'adjust', label: 'Adjust', icon: 'sliders' },
  { id: 'film', label: 'Film', icon: 'aperture' },
  { id: 'looks', label: 'Looks', icon: 'sparkles' },
  { id: 'grade', label: 'Grade', icon: 'palette' },
  { id: 'art', label: 'Stylize', icon: 'brush' },
  { id: 'video', label: 'Video', icon: 'film' },
];

function createEditPanels({ store, host, rail, media, onOpen, guard = null, onReset, redraw, isPro, snapshot, artText, unlock, rightHost, artTime }) {
  const views = new Map();
  const controls = [];
  let current = '';
  let shown = '';
  const def = (path) => getPath(editDefaults(), path);
  const S = (path, label, min, max, step = 0.01, extra = {}) => slider(store, { path, label, min, max, step, def: def(path), ...extra });

  const railBtns = VIEWS.map((v) => h('button', {
    type: 'button', class: 'rail-btn', 'data-view': v.id, title: v.label,
    onclick: async () => {
      const closing = current === v.id && !document.body.classList.contains('left-collapsed');
      // Opening a panel is starting to edit: signed out, sign in first.
      if (!closing && guard && !(await guard())) return;
      setView(closing ? '' : v.id);
    },
  }, icon(v.icon, 20), h('span', { class: 'rail-label' }, v.label)));
  rail.prepend(...railBtns);

  function view(id, title, items) {
    // A section brings its own controls (already inside it); the rest are placed one by one.
    for (const c of items) controls.push(...(c.group || [c]));
    const body = h('div', { class: 'view-body ed-pad' }, items.map((c) => c.el));
    const head = h('header', { class: 'view-head' }, h('div', { class: 'view-title-row' }, h('h2', { class: 'view-title' }, title)));
    const el = h('section', { class: 'panel-view', 'data-view': id }, head, body);
    host.append(el);
    views.set(id, el);
  }
  const sec = (id, title, items, open = true) => {
    const s = section({ id: `edit-${id}`, title, items, open });
    return { el: s.el, group: s.controls };
  };
  const isVideo = () => media()?.kind === 'video';

  // ---- Frame
  const formatTiles = FORMATS.map((f) => {
    const r = f.ratio || [4, 3];
    const k = 22 / Math.max(r[0], r[1]);
    const shape = h('span', { class: `ed-fmt-shape${f.ratio ? '' : ' free'}`, style: { width: `${Math.round(r[0] * k)}px`, height: `${Math.round(r[1] * k)}px` } });
    return h('button', { type: 'button', class: 'ed-fmt', title: f.hint, 'data-id': f.id, onclick: () => store.set('format', f.id) }, shape, h('span', { class: 'ed-fmt-label' }, f.label), h('span', { class: 'ed-fmt-ratio' }, f.ratio ? `${f.ratio[0]}:${f.ratio[1]}` : 'own'));
  });
  const formatGrid = custom(h('div', { class: 'ed-fmt-grid' }, formatTiles), { sync: (s) => formatTiles.forEach((b) => b.classList.toggle('active', b.dataset.id === s.format)) });
  const turnRow = custom(h('div', { class: 'ed-tools' },
    h('button', { type: 'button', class: 'btn small', title: 'Turn left 90°', onclick: () => store.set('frame.turn', (store.state.frame.turn + 270) % 360) }, icon('undo', 15), 'Left'),
    h('button', { type: 'button', class: 'btn small', title: 'Turn right 90°', onclick: () => store.set('frame.turn', (store.state.frame.turn + 90) % 360) }, icon('redo', 15), 'Right'),
    h('button', { type: 'button', class: 'btn small', title: 'Mirror left to right', onclick: () => store.set('frame.flipX', !store.state.frame.flipX) }, icon('flip', 15), 'Flip'),
    h('button', { type: 'button', class: 'btn small', title: 'Mirror top to bottom', onclick: () => store.set('frame.flipY', !store.state.frame.flipY) }, h('span', { class: 'ed-rot90' }, icon('flip', 15)), 'Flip ↕')));
  view('frame', 'Frame', [
    subhead('Format'),
    formatGrid,
    segmented(store, { path: 'frame.fit', label: 'Photo', options: [{ value: 'cover', label: 'Fill the frame' }, { value: 'contain', label: 'Whole photo' }] }),
    color(store, { path: 'frame.fill', label: 'Around it', when: (s) => s.frame.fit === 'contain' }),
    subhead('Crop'),
    S('frame.zoom', 'Zoom', 0.2, 4, 0.01, { unit: '×' }),
    S('frame.straighten', 'Straighten', -45, 45, 0.1, { unit: '°' }),
    S('frame.x', 'Left · right', -0.5, 1.5, 0.001),
    S('frame.y', 'Up · down', -0.5, 1.5, 0.001),
    turnRow,
    note('Drag the picture to move it; scroll or pinch to zoom. Double-click it to center it again.'),
    button('Reset the frame', { iconName: 'reset', onClick: () => onReset('frame') }),
  ]);

  // ---- Adjust
  view('adjust', 'Adjust', [
    sec('light', 'Light', [
      S('light.exposure', 'Exposure', -2, 2, 0.01, { hint: 'Brighter or darker, like opening the lens' }),
      S('light.contrast', 'Contrast', -1, 1),
      S('light.highlights', 'Highlights', -1, 1, 0.01, { hint: 'Bring back a bright sky, or brighten the light parts' }),
      S('light.shadows', 'Shadows', -1, 1, 0.01, { hint: 'Open up the dark parts, or deepen them' }),
      S('light.whites', 'Whites', -1, 1),
      S('light.blacks', 'Blacks', -1, 1),
    ]),
    sec('color', 'Color', [
      S('color.warmth', 'Warmth', -1, 1, 0.01, { hint: 'Cooler (blue) or warmer (amber)' }),
      S('color.tint', 'Tint', -1, 1, 0.01, { hint: 'Greener or more magenta' }),
      S('color.vibrance', 'Vibrance', -1, 1, 0.01, { hint: 'Richer dull colors, gentle on skin' }),
      S('color.saturation', 'Saturation', -1, 1, 0.01, { hint: 'All colors richer, or all the way to black and white' }),
      S('color.hue', 'Hue', -180, 180, 1, { unit: '°' }),
    ]),
    sec('detail', 'Detail', [
      S('detail.sharpen', 'Sharpen', -1, 1, 0.01, { hint: 'Right: sharper. Left: softer' }),
      S('detail.blur', 'Soft focus', 0, 1, 0.005, { hint: 'Blur the whole picture' }),
    ]),
    button('Reset adjustments', { iconName: 'reset', onClick: () => onReset('adjust') }),
  ]);

  // ---- Film: camera, stock, LUT and what film itself does to light
  const film = createFilmView({ store, media, S, sec, redraw });
  view('film', 'Film', [
    sec('camera', 'Camera', [
      select(store, { path: 'film.camera', label: 'Shot in', options: CAMERAS, hint: 'Footage shot in a camera’s log profile looks flat and grey: pick the profile to turn it into a finished picture' }),
      note('Shot flat and grey in a log profile? Pick the camera’s log so it looks right before the film goes on.', { when: (st) => st.film.camera === 'rec709' }),
    ]),
    sec('profiles', 'Film profiles', [film.profiles]),
    sec('stock', 'Film stock', [
      film.stocks,
      S('film.stockAmount', 'Strength', 0, 1, 0.01, { when: (st) => !!st.film.stock }),
    ]),
    sec('lut', 'LUT', [
      film.luts,
      S('film.lutAmount', 'Strength', 0, 1, 0.01, { when: (st) => !!st.film.lut }),
      toggle(store, { path: 'film.lutLog', label: 'Made for camera log', when: (st) => !!st.film.lut, hint: 'On: the LUT turns your camera’s log into the picture (a “log to Rec.709” or a creative LUT for log). Off: it grades the finished picture.' }),
    ]),
    sec('grain', 'Grain', [
      S('film.grain', 'Amount', 0, 1, 0.005),
      S('film.grainSize', 'Size', 0.5, 3, 0.05, { when: (st) => st.film.grain > 0, hint: 'Fine like slow film, or coarse like fast film' }),
      S('film.grainRough', 'Roughness', 0, 1, 0.01, { when: (st) => st.film.grain > 0, hint: 'Soft clumps or crisp, sharp specks' }),
      S('film.grainColor', 'Color', 0, 1, 0.01, { when: (st) => st.film.grain > 0, hint: 'Grain of one tone, or of colors like color negative film' }),
    ]),
    sec('halation', 'Halation', [
      S('film.halation', 'Amount', 0, 1, 0.01, { hint: 'The red glow film gives around bright lights and edges' }),
      S('film.halRadius', 'Spread', 0, 1, 0.01, { when: (st) => st.film.halation > 0 }),
      color(store, { path: 'film.halColor', label: 'Color', when: (st) => st.film.halation > 0 }),
    ]),
    sec('bloom', 'Bloom', [
      S('film.bloom', 'Amount', 0, 1, 0.01, { hint: 'Bright parts glowing softly into the rest, like a lens with a little haze' }),
      S('film.bloomRadius', 'Spread', 0, 1, 0.01, { when: (st) => st.film.bloom > 0 }),
    ]),
    sec('gate', 'Projector', [
      S('film.breath', 'Breath', 0, 1, 0.01, { hint: 'Light flickering a little from frame to frame (in a video)' }),
      S('film.weave', 'Gate weave', 0, 1, 0.01, { hint: 'The frame drifting a hair in the projector gate (in a video)' }),
      S('film.damage', 'Damage', 0, 1, 0.01, { hint: 'Dust and fine scratches, new every frame in a video' }),
      S('film.overscan', 'Overscan', 0, 1, 0.01, { hint: 'Show the whole film frame with its rounded edges and the dark film around it' }),
    ], false),
    sec('response', 'Response', [
      S('film.compression', 'Compression', 0, 1, 0.01, { hint: 'Highlights roll off softly, the way negative film holds a bright sky' }),
      S('film.vignette', 'Vignette', 0, 1, 0.01, { hint: 'Darker corners, like an old lens' }),
    ]),
    button('Reset film', { iconName: 'reset', onClick: () => onReset('film') }),
  ]);

  // ---- Looks
  const textures = chipGrid(store, 'looks.texture', TEXTURE_CHOICES);
  view('looks', 'Looks', [
    sec('finish', 'Finish', [
      S('looks.fade', 'Fade', 0, 1, 0.01, { hint: 'A matte look: lifted blacks, softer whites' }),
      S('looks.chroma', 'Color fringe', 0, 1, 0.01, { hint: 'Red and blue edges, like an old lens' }),
    ]),
    sec('texture', 'Texture', [
      textures,
      S('looks.textureAmount', 'Amount', 0, 1, 0.01, { when: (st) => st.looks.texture !== 'none' }),
    ]),
    sec('leak', 'Light leak', [
      S('looks.leak', 'Light leak', 0, 1, 0.01, { hint: 'Warm light bleeding in from one edge (it drifts in a video)' }),
      color(store, { path: 'looks.leakColor', label: 'Color', when: (st) => st.looks.leak > 0 }),
      S('looks.leakAngle', 'From', 0, 360, 1, { unit: '°', when: (st) => st.looks.leak > 0 }),
      S('looks.leakSeed', 'Shape', 0, 20, 1, { when: (st) => st.looks.leak > 0, integer: true }),
    ], false),
    sec('motion', 'Motion and screen', [
      S('looks.motion', 'Motion blur', 0, 3, 0.01, { hint: 'Streak the picture along one direction, like a camera swept past it' }),
      S('looks.motionAngle', 'Direction', 0, 180, 1, { unit: '°', when: (st) => st.looks.motion > 0 }),
      S('looks.crt', 'CRT screen', 0, 1, 0.01, { hint: 'Show it on an old picture tube: phosphor lines and glow' }),
    ], false),
    button('Reset looks', { iconName: 'reset', onClick: () => onReset('looks') }),
  ]);

  // ---- Grade: a palette as a gradient map
  let group = 'film';
  const chips = PALETTE_GROUPS.map((g) => h('button', { type: 'button', class: 'filter-chip', 'data-g': g.id, onclick: () => { group = g.id; paintGrid(); } }, g.label));
  const grid = h('div', { class: 'ed-grade-grid' });
  const none = h('button', { type: 'button', class: 'ed-grade', title: 'No color grade', onclick: () => store.setMany({ 'looks.map': '', 'looks.mapColors': [] }, { path: 'looks.map' }) },
    h('span', { class: 'ed-grade-strip none' }), h('span', { class: 'ed-grade-name' }, 'None'));
  function paintGrid() {
    chips.forEach((c) => c.classList.toggle('active', c.dataset.g === group));
    grid.replaceChildren(none, ...PALETTES.filter((p) => p.group === group).map((p) => h('button', {
      type: 'button', class: 'ed-grade', 'data-id': p.id, title: p.name,
      onclick: () => store.setMany({ 'looks.map': p.id, 'looks.mapColors': [...p.colors], ...(store.state.looks.map ? {} : { 'looks.mapAmount': 0.6 }) }, { path: 'looks.map' }),
    }, h('span', { class: 'ed-grade-strip', style: { background: paletteCss(p) } }), h('span', { class: 'ed-grade-name' }, p.name))));
    syncGrid(store.state);
  }
  function syncGrid(s) {
    for (const b of grid.children) b.classList.toggle('active', (b.dataset.id || '') === s.looks.map);
  }
  view('grade', 'Color grade', [
    note('Read the picture’s light through a palette, from its shadows to its highlights: the colors of a film, a night in neon or a pastel morning.'),
    custom(h('div', { class: 'ed-chips' }, chips)),
    custom(grid, { sync: syncGrid }),
    S('looks.mapAmount', 'Strength', 0, 1, 0.01, { when: (s) => !!s.looks.map }),
  ]);
  paintGrid();

  // ---- Stylize: ASCII, pixels, print, drawing, glitch, glass and paint, shown on your own picture
  const art = createArtView({ store, media, isPro, upgrade: (r) => pro.upgrade(r), snapshot, getText: artText, unlock, rightHost, getTime: artTime });
  view('art', 'Stylize', art.items);

  // ---- Video
  const span = custom(h('p', { class: 'note ed-span' }), {
    sync: (s) => {
      const m = media();
      if (m?.kind !== 'video') return;
      const sp = clipSpan(s, m.duration);
      span.el.textContent = `Plays ${clock(sp.start)} → ${clock(sp.end)} of ${clock(m.duration)}: ${sp.length.toFixed(1)} s${sp.speed !== 1 ? ` at ${sp.speed}×` : ''}. Drag the ends of the bar under the video to trim it. An export is up to ${EDIT_VIDEO_MAX} seconds.`;
    },
  });
  view('video', 'Video', [
    custom(h('p', { class: 'note ed-novideo' }, 'Open a video to trim it, change its speed and its sound.', ' ', h('button', { type: 'button', class: 'link-btn', onclick: onOpen }, 'Open a video')), { when: () => !isVideo() }),
    span,
    segmented(store, { path: 'video.speed', label: 'Speed', options: [0.5, 1, 1.5, 2].map((v) => ({ value: v, label: `${v}×` })), when: isVideo }),
    S('video.speed', 'Speed', 0.25, 4, 0.05, { unit: '×', when: isVideo }),
    toggle(store, { path: 'video.muted', label: 'Mute', when: isVideo }),
    S('video.volume', 'Volume', 0, 2, 0.01, { when: (s) => isVideo() && !s.video.muted, hint: 'Up to twice as loud in the export' }),
    button('Reset trim, speed and sound', { iconName: 'reset', onClick: () => onReset('video'), when: isVideo }),
  ]);

  function setView(id) {
    const collapse = !id;
    document.body.classList.toggle('left-collapsed', collapse);
    railBtns.forEach((b) => b.classList.toggle('active', !collapse && b.dataset.view === id));
    document.body.classList.toggle('art-open', !collapse && id === 'art');
    document.body.classList.toggle('ed-framing', !collapse && id === 'frame');
    if (collapse) {
      shown = '';
      art.shown(false);
      return;
    }
    current = id;
    shown = id;
    for (const [k, el] of views) el.classList.toggle('active', k === id);
    write(VIEW_KEY, id);
    film.shown(id === 'film');
    art.shown(id === 'art');
  }
  function sync() {
    const s = store.state;
    for (const c of controls) {
      const show = !c.when || c.when(s);
      c.el.hidden = !show;
      if (show) c.sync?.(s);
    }
  }
  function refresh() {
    railBtns.forEach((b) => b.classList.toggle('dim', b.dataset.view === 'video' && !isVideo()));
    film.mediaChanged();
    art.mediaChanged();
    sync();
  }
  return {
    setView, sync, refresh,
    /** The view that is open ('' when the panel is closed). */
    get view() {
      return shown;
    },
  };
}

/** Buttons for a few choices, wrapping onto more rows as needed (labels never squeeze together). */
function chipGrid(store, path, options) {
  const btns = options.map((o) => h('button', { type: 'button', class: 'ed-chip', title: o.label, onclick: () => store.set(path, o.value) }, o.label));
  return custom(h('div', { class: 'ed-chip-grid' }, btns), {
    sync: (s) => btns.forEach((b, i) => b.classList.toggle('active', options[i].value === getPath(s, path))),
  });
}

// ================================================================ film panel parts

/**
 * The Film panel's own parts: one-click profiles, film stocks shown on your own picture, and your
 * LUTs (imported .cube files, kept in this browser).
 */
function createFilmView({ store, media, redraw }) {
  // ---- Profiles: a stock with the grain, halation and bloom that go with it.
  const profBtns = PROFILES.map((p) => h('button', {
    type: 'button', class: 'ed-prof', title: p.hint,
    onclick: () => {
      const d = editDefaults().film;
      const next = { ...d, camera: store.state.film.camera, lut: store.state.film.lut, lutAmount: store.state.film.lutAmount, lutLog: store.state.film.lutLog, ...p.film };
      store.setMany(Object.fromEntries(Object.entries(next).map(([k, v]) => [`film.${k}`, v])), { path: 'film.profile' });
    },
  }, h('span', { class: 'ed-prof-name' }, p.name), h('span', { class: 'ed-prof-hint' }, p.short)));
  const profiles = custom(h('div', { class: 'ed-prof-grid' }, profBtns), {
    sync: (s) => profBtns.forEach((b, i) => b.classList.toggle('active', Object.entries(PROFILES[i].film).every(([k, v]) => s.film[k] === v))),
  });

  // ---- Stocks, each shown on a small copy of your picture.
  const tiles = [{ id: '', name: 'None' }, ...STOCKS].map((st) => {
    const cv = h('canvas', { class: 'ed-stock-pic', width: 96, height: 96 });
    const b = h('button', { type: 'button', class: 'ed-stock', 'data-id': st.id, title: st.name, onclick: () => store.setMany({ 'film.stock': st.id, ...(store.state.film.stock ? {} : { 'film.stockAmount': 1 }) }, { path: 'film.stock' }) },
      cv, h('span', { class: 'ed-stock-name' }, st.name));
    return { b, cv, id: st.id };
  });
  const stocks = custom(h('div', { class: 'ed-stock-grid' }, tiles.map((t) => t.b)), {
    sync: (s) => {
      tiles.forEach((t) => t.b.classList.toggle('active', t.id === s.film.stock));
      queueThumbs(s);
    },
  });
  let thumbDev = null;
  let thumbKey = '';
  let mediaId = 0;
  let visible = false;
  let timer = 0;
  const thumbStateKey = (s) => JSON.stringify([mediaId, s.light, s.color, s.frame.turn, s.frame.flipX, s.frame.flipY, s.film.camera, s.film.lut, s.film.lutAmount, s.film.lutLog, s.film.compression, s.looks.fade]);
  function queueThumbs(s) {
    if (!visible || !media()) return;
    const key = thumbStateKey(s);
    if (key === thumbKey) return;
    clearTimeout(timer);
    timer = setTimeout(() => paintThumbs(key), thumbKey ? 220 : 0);
  }
  function paintThumbs(key) {
    const m = media();
    if (!m || !visible) return;
    try {
      if (!thumbDev || thumbDev.gl.isContextLost()) thumbDev = new Develop();
    } catch {
      return;
    }
    thumbKey = key;
    const s = store.state;
    thumbDev.setSource(m.el, { force: true });
    const turned = (s.frame.turn / 90) % 2 === 1;
    const sw = turned ? m.h : m.w;
    const sh = turned ? m.w : m.h;
    // A square from the middle of the picture, 96 pixels a side (192 on sharp screens).
    const side = Math.round(96 * Math.min(2, window.devicePixelRatio || 1));
    const k = side / Math.min(sw, sh);
    const w = Math.max(side, Math.round(sw * k));
    const hh = Math.max(side, Math.round(sw === sh ? side : sh * k));
    const lut = cachedLut(s.film.lut);
    for (const t of tiles) {
      const e = { ...s, film: { ...s.film, stock: t.id, stockAmount: 1, grain: 0, halation: 0, bloom: 0, damage: 0, overscan: 0 }, looks: { ...s.looks, leak: 0 } };
      const pic = thumbDev.render(e, w, hh, { still: true, px: 1, lut });
      if (t.cv.width !== side) {
        t.cv.width = side;
        t.cv.height = side;
      }
      const ctx = t.cv.getContext('2d');
      ctx.drawImage(pic, (w - side) / 2, (hh - side) / 2, side, side, 0, 0, side, side);
    }
  }

  // ---- LUTs
  const input = h('input', { type: 'file', accept: '.cube', multiple: true, hidden: true });
  const list = h('div', { class: 'ed-lut-list' });
  const importBtn = h('button', { type: 'button', class: 'btn small ed-lut-add', onclick: () => input.click() }, icon('plus', 15), 'Import a .cube LUT');
  input.addEventListener('change', async () => {
    const files = [...input.files];
    input.value = '';
    let last = null;
    for (const f of files) {
      try {
        last = await addLut(f);
      } catch (e) {
        toast(e.message || `${f.name} could not be read`, { error: true, ms: 5000 });
      }
    }
    if (last) {
      store.setMany({ 'film.lut': last.id, ...(store.state.film.lut ? {} : { 'film.lutAmount': 1 }) }, { path: 'film.lut' });
      toast(`${last.name} added`);
    }
    paintLuts();
  });
  function paintLuts() {
    const cur = store.state.film.lut;
    const items = lutList();
    list.replaceChildren(...items.map((l) => h('div', { class: `ed-lut${l.id === cur ? ' active' : ''}` },
      h('button', { type: 'button', class: 'ed-lut-pick', title: `Use ${l.name}`, onclick: () => pick(l.id === cur ? '' : l.id) },
        h('span', { class: 'ed-lut-dot' }), h('span', { class: 'ed-lut-name' }, l.name), h('span', { class: 'ed-lut-size' }, `${l.size}³`)),
      h('button', { type: 'button', class: 'icon-btn ed-lut-x', title: `Remove ${l.name}`, 'aria-label': `Remove ${l.name}`, onclick: async () => {
        await removeLut(l.id);
        if (store.state.film.lut === l.id) store.set('film.lut', '');
        paintLuts();
      } }, icon('close', 13)))));
    if (!items.length) list.append(h('p', { class: 'note' }, 'Bring your own look: a .cube LUT from Resolve, Premiere, After Effects or your camera maker. It stays in this browser.'));
  }
  function pick(id) {
    store.set('film.lut', id);
  }
  let lutShown = '';
  const luts = custom(h('div', { class: 'ed-luts' }, importBtn, input, list), {
    sync: (s) => {
      if (lutShown !== s.film.lut) {
        lutShown = s.film.lut;
        paintLuts();
        // A LUT kept from last time is read back from this browser before it can be drawn.
        if (s.film.lut && !cachedLut(s.film.lut)) {
          getLut(s.film.lut).then((l) => {
            if (!l && store.state.film.lut === s.film.lut) {
              toast('That LUT is no longer in this browser', { error: true });
              store.set('film.lut', '');
            }
            thumbKey = '';
            queueThumbs(store.state);
            redraw();
          });
        }
      }
    },
  });
  paintLuts();

  return {
    profiles, stocks, luts,
    shown(on) {
      visible = on;
      if (on) queueThumbs(store.state);
    },
    mediaChanged() {
      mediaId++;
      thumbKey = '';
      queueThumbs(store.state);
    },
  };
}

// ================================================================ video transport

function createTransport({ host, store, media, isPlaying, setPlaying, redraw }) {
  const playBtn = h('button', { type: 'button', class: 'icon-btn ed-play', 'aria-label': 'Play or pause (space)', onclick: () => setPlaying(!isPlaying()) });
  const time = h('span', { class: 'ed-time' });
  const track = h('div', { class: 'ed-track' });
  const sel = h('div', { class: 'ed-track-sel' });
  const hA = h('div', { class: 'ed-handle start', title: 'Start: drag to trim', 'aria-label': 'Start' });
  const hB = h('div', { class: 'ed-handle end', title: 'End: drag to trim', 'aria-label': 'End' });
  const head = h('div', { class: 'ed-playhead' });
  track.append(sel, head, hA, hB);
  const muteBtn = h('button', { type: 'button', class: 'icon-btn ed-mute', 'aria-label': 'Sound on or off', onclick: () => store.set('video.muted', !store.state.video.muted) });
  host.append(playBtn, time, track, muteBtn);

  const dur = () => media()?.duration || 1;
  const pct = (t) => `${(Math.max(0, Math.min(1, t / dur())) * 100).toFixed(3)}%`;
  const at = (clientX) => {
    const r = track.getBoundingClientRect();
    return Math.max(0, Math.min(1, (clientX - r.left) / Math.max(1, r.width))) * dur();
  };
  let drag = null;
  const begin = (kind) => (e) => {
    if (!media()) return;
    e.preventDefault();
    e.stopPropagation();
    drag = kind;
    track.setPointerCapture(e.pointerId);
    move(e);
  };
  const move = (e) => {
    if (!drag) return;
    const m = media();
    const t = at(e.clientX);
    const v = store.state.video;
    if (drag === 'start') {
      const end = v.end > 0 ? v.end : m.duration;
      const start = Math.max(0, Math.min(t, end - 0.2));
      store.set('video.start', start, { commit: false });
      seek(m.el, start).then(redraw);
    } else if (drag === 'end') {
      const end = Math.min(m.duration, Math.max(t, v.start + 0.2));
      store.set('video.end', end, { commit: false });
      seek(m.el, Math.max(v.start, end - 0.04)).then(redraw);
    } else {
      seek(m.el, t).then(() => {
        redraw();
        tick();
      });
    }
  };
  hA.addEventListener('pointerdown', begin('start'));
  hB.addEventListener('pointerdown', begin('end'));
  track.addEventListener('pointerdown', (e) => {
    if (e.target === hA || e.target === hB) return;
    if (isPlaying()) setPlaying(false);
    begin('seek')(e);
  });
  track.addEventListener('pointermove', move);
  const end = () => {
    if (!drag) return;
    drag = null;
    store.commit();
  };
  track.addEventListener('pointerup', end);
  track.addEventListener('pointercancel', end);

  function tick() {
    const m = media();
    if (m?.kind !== 'video') return;
    head.style.left = pct(m.el.currentTime);
    time.textContent = `${clock(m.el.currentTime)} / ${clock(m.duration)}`;
  }
  function sync() {
    playBtn.replaceChildren(icon(isPlaying() ? 'pause' : 'play', 18));
    const muted = store.state.video.muted;
    muteBtn.replaceChildren(icon(muted ? 'eyeOff' : 'music', 17));
    muteBtn.classList.toggle('off', muted);
    muteBtn.title = muted ? 'Sound off: turn it on' : 'Sound on: turn it off';
  }
  function refresh() {
    const m = media();
    host.hidden = m?.kind !== 'video';
    if (host.hidden) return;
    const sp = clipSpan(store.state, m.duration);
    sel.style.left = pct(sp.start);
    sel.style.width = `calc(${pct(sp.end)} - ${pct(sp.start)})`;
    hA.style.left = pct(sp.start);
    hB.style.left = pct(sp.end);
    sync();
    tick();
  }
  return { refresh, tick, sync };
}

// ================================================================ export window

function createEditExport({ store, media, isPro, pro, account, pause, artTime, onSaved, onShare }) {
  const prefs = { kind: 'png', long: 0, short: 1080, fps: 30, seconds: 5 };
  let busy = false;
  let abort = null;
  const kindSeg = h('div', { class: 'segmented' });
  const sizeSeg = h('div', { class: 'segmented wrap' });
  const fpsSeg = h('div', { class: 'segmented' });
  const lenSeg = h('div', { class: 'segmented' });
  const lenRow = h('div', { class: 'ctl ctl-seg' }, h('label', { class: 'ctl-label' }, 'Length'), lenSeg);
  const sizeRow = h('div', { class: 'ctl ctl-seg' }, h('label', { class: 'ctl-label' }, 'Size'), sizeSeg);
  const fpsRow = h('div', { class: 'ctl ctl-seg' }, h('label', { class: 'ctl-label' }, 'Frames a second'), fpsSeg);
  const how = h('p', { class: 'note' });
  const quota = h('p', { class: 'note quota-note' });
  const bar = h('div', { class: 'progress', hidden: true }, h('div', { class: 'progress-track' }, h('div', { class: 'progress-bar' })), h('span', { class: 'progress-text' }, '0%'));
  const goBtn = h('button', { type: 'button', class: 'btn primary wide' });
  // Or show it to everyone: the community's wall (it needn't be exported first).
  const shareRow = h('button', { type: 'button', class: 'btn wide ed-ex-share', onclick: () => {
    close();
    onShare?.();
  } }, icon('upload', 15), 'Share to the community');
  const cancelBtn = h('button', { type: 'button', class: 'btn wide', hidden: true, onclick: () => abort?.abort() }, 'Cancel');
  const closeBtn = h('button', { type: 'button', class: 'icon-btn ed-x-close', 'aria-label': 'Close', onclick: () => close() }, icon('close', 16));
  const dlg = h('div', { class: 'ed-x glass', role: 'dialog', 'aria-modal': 'true', 'aria-label': 'Export' },
    closeBtn, h('h2', { class: 'ed-x-title' }, 'Export'),
    h('div', { class: 'ctl ctl-seg' }, h('label', { class: 'ctl-label' }, 'As'), kindSeg), sizeRow, fpsRow, lenRow, how, quota, bar, goBtn, cancelBtn, shareRow);
  const back = h('div', { class: 'ed-x-back', hidden: true, onclick: (e) => e.target === back && !busy && close() }, dlg);
  document.body.append(back);
  goBtn.addEventListener('click', () => run());

  const seg = (host, items, value, onPick) => {
    host.replaceChildren(...items.map((it) => h('button', {
      type: 'button', class: `seg-btn${it.value === value ? ' active' : ''}${it.locked ? ' locked' : ''}`, title: it.title || it.label,
      onclick: () => (it.locked ? pro?.upgrade(it.why) : onPick(it.value)),
    }, it.label, it.locked ? h('span', { class: 'ed-pro-tag' }, 'Pro') : null)));
  };

  function render() {
    const m = media();
    if (!m || back.hidden) return;
    const video = m.kind === 'video';
    const e = store.state;
    const styled = artOn(e.art);
    // A photo whose style moves can be kept moving: a short MP4 that loops.
    const moving = !video && styled && artMoves(e.art);
    if (video && prefs.kind !== 'mp4' && !prefs.kindChosen) prefs.kind = 'mp4';
    if (!video && prefs.kind === 'mp4') prefs.kind = 'png';
    if (prefs.kind === 'loop' && !moving) prefs.kind = 'png';
    seg(kindSeg, [
      ...(video ? [{ value: 'mp4', label: 'Video (MP4)' }] : []),
      ...(moving ? [{ value: 'loop', label: 'Loop (MP4)', title: 'A short video of the style moving' }] : []),
      { value: 'png', label: video ? 'Picture (PNG)' : 'PNG' },
      { value: 'jpg', label: video ? 'Picture (JPG)' : 'JPG' },
    ], prefs.kind, (v) => {
      prefs.kind = v;
      prefs.kindChosen = true;
      render();
    });
    lenRow.hidden = prefs.kind !== 'loop';
    if (prefs.kind === 'mp4' || prefs.kind === 'loop') {
      const loop = prefs.kind === 'loop';
      const opts = [720, 1080, 1440, 2160].map((s) => ({ value: s, label: s === 2160 ? '4K' : `${s}p`, locked: s > 1080 && !isPro(), why: 'Pro exports videos at 1440p and 4K.' }));
      // At most the clip's own size unless you pick bigger (a 720p phone clip isn't blown up).
      if (!prefs.shortChosen) prefs.short = [720, 1080, 1440, 2160].filter((s) => s <= Math.max(720, Math.min(m.w, m.h)) && (isPro() || s <= 1080)).pop();
      if (!isPro() && prefs.short > 1080) prefs.short = 1080;
      seg(sizeSeg, opts, prefs.short, (v) => { prefs.short = v; prefs.shortChosen = true; render(); });
      seg(fpsSeg, [24, 30, 60].map((f) => ({ value: f, label: String(f), locked: f > 30 && !isPro(), why: 'Pro exports videos at 60 frames a second.' })), prefs.fps, (v) => { prefs.fps = v; render(); });
      fpsRow.hidden = false;
      const s = exportSize(e, m.w, m.h, { short: prefs.short });
      if (loop) {
        if (!isPro() && prefs.seconds > 8) prefs.seconds = 8;
        artLoop.seconds = prefs.seconds;
        seg(lenSeg, [3, 5, 8, 12, 20].map((n) => ({ value: n, label: `${n} s`, locked: n > 8 && !isPro(), why: 'Pro exports loops of 12 and 20 seconds.' })), prefs.seconds, (v) => { prefs.seconds = v; artLoop.seconds = v; render(); });
        how.textContent = `An MP4 of your photo with the style moving, ${s.width} × ${s.height}, ${prefs.seconds} seconds at ${prefs.fps} frames a second. It is made frame by frame, so it can take a little while.`;
      } else {
        const sp = clipSpan(e, m.duration);
        const sound = !e.video.muted && e.video.volume > 0;
        how.textContent = `An MP4, ${s.width} × ${s.height}, ${sp.length.toFixed(1)} seconds at ${prefs.fps} frames a second${sound ? ', with its sound' : ', without sound'}. It is made frame by frame, so it can take a little while.`;
      }
    } else {
      const own = Math.max(m.w, m.h);
      // With a style on, pictures go up to 4096 pixels a side: more asks too much of a phone's graphics chip.
      const cap = Math.min(isPro() ? 8192 : FREE_IMAGE_SIDE, styled ? ART_MAX_SIDE : 8192);
      const full = Math.min(cap, Math.max(1080, own));
      const sizes = [...new Set([1080, 2160, full].filter((x) => x <= full))].sort((a, b) => a - b);
      if (!prefs.long || !sizes.includes(prefs.long)) prefs.long = full;
      seg(sizeSeg, sizes.map((v) => ({ value: v, label: v === full ? `Full (${v})` : `${v}` })), prefs.long, (v) => { prefs.long = v; render(); });
      fpsRow.hidden = true;
      const s = exportSize(e, m.w, m.h, { long: prefs.long });
      how.textContent = `A ${prefs.kind.toUpperCase()} picture, ${s.width} × ${s.height}${video ? ', of the frame you are on' : ''}${styled && e.art.bg === 'clear' && prefs.kind === 'png' ? ', see-through where the style leaves it empty' : ''}.`;
    }
    if (styled && artIsPro(e.art) && !isPro()) how.textContent += ` “${styleById(e.art.style).name}” is a Pro style: exporting with it needs Pro.`;
    let q = '';
    if (!isPro() && account) {
      if (account.enabled && !account.signedIn) q = `Sign in to export: ${FREE_EXPORTS_DAY} free exports a day, no watermark.`;
      else {
        const left = account.remaining?.();
        if (left) q = `${left.day} of ${FREE_EXPORTS_DAY} free exports left today.`;
      }
    }
    quota.textContent = q;
    quota.hidden = !q;
    goBtn.replaceChildren(icon('download', 16), busy ? 'Exporting…' : 'Download');
    goBtn.hidden = busy;
    cancelBtn.hidden = !busy;
  }

  function open() {
    pause();
    back.hidden = false;
    render();
  }
  function close() {
    back.hidden = true;
  }
  function setProgress(v) {
    bar.hidden = v == null;
    if (v == null) return;
    bar.querySelector('.progress-bar').style.width = `${Math.round(v * 100)}%`;
    bar.querySelector('.progress-text').textContent = `${Math.round(v * 100)}%`;
  }

  async function reserve(kind) {
    if (!account || isPro()) return { ok: true, pro: true };
    let r;
    try {
      // Edit is for signed-in people (the Studio and Layouts let guests export with a mark).
      r = account.guest ? { ok: false, reason: 'signin' } : await account.reserveExport(kind);
      if (r.reason === 'signin') {
        const ok = await account.requestSignIn(`Sign in to export. ${FREE_EXPORTS_DAY} free exports a day, no watermark.`);
        if (!ok) return null;
        if (isPro()) return { ok: true, pro: true };
        r = await account.reserveExport(kind);
      }
    } catch (e) {
      toast(e.message || 'Couldn’t start the export', { error: true });
      return null;
    }
    if (r.ok) return r;
    pro?.upgrade(r.reason === 'month' ? 'You’ve used this month’s free exports. Pro exports are unlimited.' : 'You’ve used today’s free exports: they come back tomorrow. Pro exports are unlimited.');
    return null;
  }

  async function run() {
    const m = media();
    if (!m || busy) return;
    const e = JSON.parse(JSON.stringify(store.state));
    const video = prefs.kind === 'mp4' || prefs.kind === 'loop';
    if (artOn(e.art) && artIsPro(e.art) && !isPro()) {
      pro?.upgrade(`“${styleById(e.art.style).name}” is a Pro style. Go Pro to export with it, or pick another style.`);
      return;
    }
    const ticket = await reserve(video ? 'video' : 'image');
    if (!ticket) return;
    busy = true;
    abort = new AbortController();
    render();
    setProgress(0);
    const name = slug((m.name || 'edit').replace(/\.\w+$/, '')) || 'edit';
    let saved = false;
    try {
      let out;
      if (prefs.kind === 'loop') {
        const s = exportSize(e, m.w, m.h, { short: prefs.short });
        out = await exportLoop(m.el, e, { ...s, fps: prefs.fps, seconds: prefs.seconds, onProgress: setProgress, signal: abort.signal });
      } else if (video) {
        const s = exportSize(e, m.w, m.h, { short: prefs.short });
        out = await exportClip(m.url, m.file, e, { ...s, fps: prefs.fps, onProgress: setProgress, signal: abort.signal });
      } else {
        const s = exportSize(e, m.w, m.h, { long: prefs.long });
        out = await exportPhoto(m.el, e, { ...s, format: prefs.kind, artTime: artTime(), artLoop: m.kind === 'video' ? 0 : artLoop.seconds });
        setProgress(1);
      }
      saved = await downloadBlob(out.blob, `${name}-hueloop.${out.ext}`);
      if (saved) toast(video ? `Video saved: ${out.width} × ${out.height}${out.sound ? ', with sound' : ''}` : `Picture saved: ${out.width} × ${out.height}`);
      if (saved) close();
      if (saved) setTimeout(() => onSaved?.(), 900);
    } catch (err) {
      if (err.name !== 'AbortError') {
        console.error(err);
        toast(err.message || 'The export failed', { error: true, ms: 6000 });
      } else toast('Export cancelled');
    } finally {
      if (!saved) await account?.releaseExport?.(ticket);
      busy = false;
      abort = null;
      setProgress(null);
      render();
    }
  }
  window.addEventListener('keydown', (ev) => {
    if (ev.key === 'Escape' && !back.hidden && !busy) close();
  });
  return { open, render };
}

main().catch((e) => {
  // Never leave the page hidden behind its start screen.
  document.body.classList.add('ready');
  throw e;
});
