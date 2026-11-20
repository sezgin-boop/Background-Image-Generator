// Layouts: the page. Social media layouts and carousels on Hueloop backgrounds: pick a format and a
// template, add your photos and text, change anything, and export pictures, videos or a PDF.

import { showBoot } from '../ui/boot.js';
import { spacePlays } from '../ui/space-key.js';
import '../ui/no-zoom.js';
import '../theme.js';
import { themeButton } from '../ui/theme-picker.js';
import { offerBanner, rememberTool } from '../app-install.js';
import { Renderer } from '../renderer.js';
import { createPro } from '../pro.js';
import { createProDialog } from '../ui/pro-dialog.js';
import { createAccount } from '../account.js';
import { createAccountDialog } from '../ui/account-dialog.js';
import { createFeedback } from '../ui/feedback.js';
import { createFavorites } from '../favorites.js';
import { h, icon, toast } from '../ui/dom.js';
import { restoreAssets, addAsset, persistAsset, fileToDataUrl, onLayersChange, getAsset } from '../layers.js';
import { isVideo, addVideoFile, restoreVideos, playerStates, syncPlayers, tickPlayers, hasVideos, videoCount, VIDEO_LIMITS, VIDEO_TYPES } from './media.js';
import { hydrate } from '../state.js';
import { SCENE_PRESETS } from '../presets.js';
import { newDoc, hydrateDoc, docAssets, docVideos, pageBg, formatById, presetBg, timelineLength, brandKey } from './doc.js';
import { LayoutStore } from './store.js';
import { createBoard } from './board.js';
import { createActions, templateFonts } from './actions.js';
import { createBrandKit } from './brand-kit.js';
import { createPanels, VIEWS } from './panels.js';
import { createInspector } from './inspector.js';
import { sheetGrip, fitBoardAbove } from './sheet.js';
import { drawPage, fitText } from './draw.js';
import { pageStill, bgKey } from './bg.js';
import { holdThumbnails, releaseThumbnails, releaseThumbnailsAfter } from '../export.js';
import { createFormatDialog } from './formats.js';
import { createTimeline } from './timeline.js';
import { docAnimated } from './anim.js';
import { nicheById } from './niches.js';
import { templateById, carouselById } from './templates.js';
import { createLayoutExport } from './export.js';
import { createPreview } from './preview.js';
import { createOpenDialog } from './open-dialog.js';
import { saveLayout, loadLayout } from './library.js';
import { composePage } from './bg.js';
import { createLayoutsPhone } from './phone.js';
import { track } from '../track.js';

// Counted for the site's stats (js/track.js).
track('view_layouts');

// The installed app opens here next time (see app.html).
rememberTool('layouts');

const DOC_KEY = 'hueloop:layout:v1';
/** Photos: up to this many at a time, each up to this big, kept at up to this many pixels wide or high. */
const MAX_UPLOAD = 30;
const MAX_PHOTO_BYTES = 50 * 1024 * 1024;
const PHOTO_MAX_SIDE = 3840;
const UPLOADS_KEY = 'hueloop:layout:uploads';
export const HANDOFF = { fromStudio: 'hueloop:layout:from-studio', editBg: 'hueloop:layout:bg-edit', bgDone: 'hueloop:layout:bg-done' };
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
    if (v == null) localStorage.removeItem(k);
    else localStorage.setItem(k, v);
    return true;
  } catch {
    return false;
  }
};

function showFatal(message) {
  document.body.classList.add('ready');
  releaseThumbnails();
  $('stage').replaceChildren(h('div', { class: 'fatal' },
    h('h2', null, 'Your browser can’t run the renderer'),
    h('p', null, message),
    h('p', null, 'Hueloop needs WebGL 2: any recent Chrome, Edge, Firefox or Safari (15+) works. Check that hardware acceleration is on.')));
}

async function main() {
  holdThumbnails(); // the other pages' stills wait for the live page's first frame (below)
  await showBoot();
  // ---- The document: the last one you worked on, or a new one.
  let saved = null;
  try {
    saved = JSON.parse(read(DOC_KEY) || 'null');
  } catch {
    saved = null;
  }
  const fresh = !saved;
  const store = new LayoutStore(saved ? hydrateDoc(saved) : newDoc());
  let uploads = (() => {
    try {
      const v = JSON.parse(read(UPLOADS_KEY) || '[]');
      return Array.isArray(v) ? v.filter((x) => typeof x === 'string').slice(0, 80) : [];
    } catch {
      return [];
    }
  })();

  // ---- Pro and accounts (Layouts is free; its exports are counted with the account: a few a day).
  const pro = createPro();
  let accountDialog = null;
  createProDialog({ pro, me: () => accountDialog?.me });
  pro.refresh().catch(() => {});
  const favorites = createFavorites();
  const account = createAccount({ pro, favorites });
  accountDialog = createAccountDialog({ account, pro, button: $('account'), app: 'layouts', onProfile: () => { location.href = '/studio?community=profile'; } });
  account.onChange(() => {
    pro.linkToAccount = account.signedIn ? (key) => account.linkLicense(key) : null;
    pro.unlinkFromAccount = account.signedIn ? () => account.unlinkLicense() : null;
    pro.accountEmail = account.signedIn ? account.email : '';
    pro.checkPurchase = account.signedIn ? () => account.checkPurchase() : null;
    pro.signInHint = account.enabled && !account.signedIn ? () => account.requestSignIn('Sign in with the email you used to buy Pro, and Pro turns on by itself.') : null;
  });
  account.ready = account.init().catch(() => ({}));
  // ---- Your brand kit: details, logo, colors and fonts (kept with the account once you sign in).
  const brandKit = createBrandKit({ account });
  const getBrand = () => brandKit.get();
  const proBtn = $('pro');
  proBtn.prepend(icon('sparkles', 16));
  proBtn.addEventListener('click', () => pro.upgrade());
  const syncPro = () => {
    const on = pro.isPro();
    proBtn.classList.toggle('active', on);
    proBtn.querySelector('.label').textContent = on ? 'Pro' : 'Go Pro';
    document.body.classList.toggle('is-pro', on);
  };
  pro.onChange(syncPro);
  syncPro();

  // ---- The live background
  let renderer;
  try {
    renderer = new Renderer(document.createElement('canvas'));
  } catch (e) {
    console.error(e);
    showFatal(e.message);
    return;
  }
  renderer.canvas.addEventListener('webglcontextlost', (e) => {
    e.preventDefault();
    toast('Graphics context lost: reload the page if the background stays blank.', { error: true, ms: 6000 });
  });

  restoreAssets([...docAssets(store.doc), ...uploads.filter((id) => !isVideo(id))]).then(() => panels?.sync('uploads'));
  // Videos come back from this browser's storage; frames showing one are drawn again once it's in.
  const videosBack = () => restoreVideos([...docVideos(store.doc), ...uploads.filter(isVideo)]).then(() => {
    board?.redraw();
    panels?.sync('uploads');
    syncTop?.();
  });

  // ---- Board, actions, panels, inspector
  let inspector = null;
  let panels = null;
  const board = createBoard({
    store, host: $('stage'), renderer, getBrand,
    onChange: (what) => {
      if (what === 'selection-drawn') inspector?.syncLive();
      if (what === 'zoom') syncZoom();
      if (what === 'crop') {
        // "Move in frame" on a phone: the sheets make way, so the photo is big.
        document.body.classList.toggle('cropping', !!board.cropId);
        if (board.cropId && window.matchMedia('(max-width: 1000px)').matches) panels?.setView('');
      }
    },
    onContext: (c) => {
      if (c.type === 'page') {
        if (c.what === 'dup') actions.duplicatePage(c.i);
        if (c.what === 'del') actions.deletePage(c.i);
        if (c.what === 'left') actions.movePage(c.i, -1);
        if (c.what === 'right') actions.movePage(c.i, 1);
      } else if (c.type === 'replace-photo') {
        replaceTarget = c.id;
        filePick.click();
      } else if (c.type === 'menu') openMenu(c.x, c.y);
    },
  });
  const actions = createActions({ store, board, getBrand });
  board.setCanSwap((i) => !!actions.collageOf(store.doc, i));

  brandKit.onChange((what) => {
    if (!panels) return;
    if (what === 'status') {
      panels.sync('brand-status');
      return;
    }
    // Your details are filled in everywhere at once; a new look shows in the templates, and on
    // this layout once you apply it.
    if (what === 'details' || what === 'account') {
      const brand = getBrand();
      store.update((doc) => doc.pages.forEach((p, i) => p.elements.forEach((el) => el.type === 'text' && fitText(el, { brand, page: i + 1, pages: doc.pages.length }))), { kind: 'elements' });
    }
    panels.sync('brand');
    if (what === 'details') toast('Your details are updated everywhere');
    if (what === 'account') toast('Your brand kit is here from your account');
  });

  // Files: uploads, drops and pastes all come here.
  async function importFiles(files, { at = null, into = null, pageI = null } = {}) {
    const isImg = (f) => /^image\//.test(f.type) || /\.(heic|heif|avif|webp|png|jpe?g|gif)$/i.test(f.name);
    const isVid = (f) => VIDEO_TYPES.test(f.type) || VIDEO_TYPES.test(f.name);
    const media = [...files].filter((f) => isImg(f) || isVid(f));
    if (!media.length) {
      if (files.length) toast('That file is not a photo or a video', { error: true });
      return;
    }
    const ids = [];
    if (media.length > MAX_UPLOAD) toast(`${MAX_UPLOAD} files at a time: the first ${MAX_UPLOAD} are added`);
    let busyToast = media.some(isVid);
    for (const f of media.slice(0, MAX_UPLOAD)) {
      try {
        let id;
        if (isVid(f)) {
          if (busyToast) toast('Adding your video…', { ms: 2500 });
          busyToast = false;
          id = await addVideoFile(f);
        } else {
          if (f.size > MAX_PHOTO_BYTES) throw new Error(`${f.name} is over ${MAX_PHOTO_BYTES / 1024 / 1024} MB`);
          // Kept up to 3840 px on the long side: sharp in any export, even a story at 2×.
          const url = await fileToDataUrl(f, PHOTO_MAX_SIDE);
          id = addAsset(url);
          await getAsset(id).promise;
          persistAsset(id);
        }
        uploads = [id, ...uploads.filter((x) => x !== id)].slice(0, 80);
        write(UPLOADS_KEY, JSON.stringify(uploads));
        ids.push(id);
      } catch (e) {
        toast(e.message || 'That file could not be opened', { error: true, ms: 5000 });
      }
    }
    panels.sync('uploads');
    if (!ids.length) return;
    if (pageI != null && pageI !== store.page) store.setPage(pageI);
    // A layout plays up to four videos: more stay in Your photos.
    let room = VIDEO_LIMITS.perLayout - videoCount(store.doc) + (into && isVideo(store.find(into)?.el?.src) ? 1 : 0);
    const place = ids.filter((id) => !isVideo(id) || room-- > 0);
    if (place.length < ids.length) toast(`A layout plays up to ${VIDEO_LIMITS.perLayout} videos: the others are in Your photos`, { ms: 5000 });
    if (!place.length) return;
    const one = place.length === 1;
    const what = (n) => (place.every(isVideo) ? (n === 1 ? 'Video' : 'videos') : place.some(isVideo) ? (n === 1 ? 'File' : 'photos and videos') : n === 1 ? 'Photo' : 'photos');
    if (into || at) actions.addPhoto(place[0], { at, into });
    else if (one && store.selected().some((el) => el.type === 'photo')) actions.addPhoto(place[0]);
    else {
      // They fill the empty (or sample) frames in order, from the page you are on: a collage in one go.
      const placed = actions.fillFrames(place);
      if (placed) toast(placed === place.length ? (one ? `${what(1)} placed in the frame` : `${placed} ${what(2)} placed in the frames`) : `${placed} placed in the frames, the rest are in Your photos`);
      else if (one) actions.addPhoto(place[0]);
      else toast(`${place.length} ${what(2)} added to Your photos`);
    }
  }
  let replaceTarget = '';
  const filePick = h('input', { type: 'file', accept: 'image/*,video/mp4,video/quicktime,video/webm,.mov,.m4v', multiple: true, hidden: true });
  document.body.append(filePick);
  filePick.addEventListener('change', () => {
    importFiles([...filePick.files], { into: replaceTarget || null });
    replaceTarget = '';
    filePick.value = '';
  });

  panels = createPanels({
    host: $('panel-views'), rail: $('rail'), store, actions, board, getBrand, brandKit, account, favorites,
    onUpload: (files) => importFiles(files),
    getUploads: () => uploads,
    removeUpload: (id) => {
      uploads = uploads.filter((x) => x !== id);
      write(UPLOADS_KEY, JSON.stringify(uploads));
      panels.sync('uploads');
    },
    onEditStudio: (scope) => editInStudio(scope),
    onCollageSettings: () => openCollageSettings(),
    onChange: () => {
      // A panel put away gives the selected photo or text its settings back.
      if (document.body.classList.contains('left-collapsed')) document.body.classList.remove('panel-over');
      // A panel opened puts the page's settings sheet away (phones).
      else document.body.classList.remove('page-insp');
      requestAnimationFrame(() => board.layout());
    },
  });
  // Contact us: an idea, a bug report or a question, from the bottom of the rail.
  const feedback = createFeedback({
    app: 'layouts',
    account,
    context: () => {
      const d = store.doc;
      const p = d.pages[store.page];
      return `${d.format} ${d.w} × ${d.h}, page ${store.page + 1} of ${d.pages.length}, ${p?.template || d.carousel || 'no template'}, background ${pageBg(d, p)?.preset || 'custom'}`;
    },
  });
  // Dark or light, then Contact us: an idea, a bug report or a question, from the bottom of the rail.
  // On phones the account button makes way: who is signed in shows under the theme choices.
  const phoneAccount = () => (window.matchMedia('(max-width: 680px)').matches && account.enabled !== false ? accountDialog?.accountRow() : null);
  $('rail').append(themeButton({ label: 'Theme', extra: phoneAccount }), h('button', { type: 'button', class: 'rail-btn rail-contact', title: 'Contact us: share an idea, report a bug or ask a question', onclick: () => feedback.open() },
    icon('comment', 20), h('span', { class: 'rail-label' }, 'Contact')));
  // Hueloop as an app: phones are offered it once in a while (above the tab bar, where there is
  // one at the bottom).
  offerBanner({ bottom: matchMedia('(max-width: 1000px)').matches ? '70px' : '12px' });
  inspector = createInspector({
    host: $('panel-right'), store, actions, board, getBrand,
    onFormat: () => formats.open(),
    onBackground: () => panels.showBackgroundAdjust(),
    onReplacePhoto: () => {
      replaceTarget = store.sel[0] || '';
      filePick.click();
    },
    onCollages: () => panels.showCollages(),
    onAddPhotos: () => panels.pickPhotos(),
    animation: {
      time: () => clock.time,
      open: () => !timeline.open && setTimelineOpen(true),
      // (Asked for while the page is still starting, before the timeline exists.)
      isOpen: () => {
        try {
          return timeline.open;
        } catch {
          return false;
        }
      },
    },
  });
  // On phones both are sheets from the bottom with a grab bar: drag them taller or shorter, or away.
  sheetGrip($('panel-views'), { key: 'panels', onClose: () => panels.setView('') });
  sheetGrip($('panel-right'), {
    key: 'inspector',
    onClose: () => {
      document.body.classList.remove('page-insp');
      store.select([]);
    },
    gripHost: $('panel-right').querySelector('.lp-insp-head'),
  });
  // ...and the page fits above whichever is open, so what you change in it shows as you change it.
  fitBoardAbove($('stage'), board.el, [$('panel-views'), $('panel-right')]);
  // Phones: a slim top bar with a ⋯ menu, and the tools along the bottom like the Studio's.
  createLayoutsPhone();

  // ---- Pages bar under the board
  // ---- The timeline under the board: element animation and keyframes.
  let atime = 0; // the playhead, in seconds on the page's timeline
  const clock = {
    get time() {
      return atime;
    },
    set time(t) {
      atime = Math.max(0, Math.min(t, timelineLength(store.doc, store.page)));
      // A moving background goes to the same moment.
      if (store.doc.motion) {
        time = atime;
        board.liveDirty = true;
      }
      board.setAnimTime(timeline.open ? atime : null);
      timeline.tick();
      if (store.sel.length) inspector.sync();
    },
    get playing() {
      return playing;
    },
    toggle() {
      setPlaying(!playing);
    },
  };
  const animBtn = h('button', { type: 'button', class: 'btn small lp-anim-btn', title: 'Animate: how things come in and move, on a timeline', onclick: () => setTimelineOpen(!timeline.open) }, icon('motion', 14), h('span', { class: 'label' }, 'Animate'));
  const timeline = createTimeline({ store, actions, board, clock, onClose: () => setTimelineOpen(false), onSettings: () => document.body.classList.add('tl-insp') });
  $('main').insertBefore(timeline.el, $('pagesbar'));
  function setTimelineOpen(v) {
    timeline.show(v);
    // On phones the timeline keeps its place: the settings sheet stays down until asked for.
    document.body.classList.toggle('tl-open', v);
    document.body.classList.remove('tl-insp');
    animBtn.classList.toggle('active', v);
    board.setAnimTime(v ? atime : null);
    requestAnimationFrame(() => board.layout());
    if (v && !playing && docAnimated(store.doc)) setPlaying(true);
  }

  const pagesBar = createPagesBar({ store, actions, board, getBrand, panels, extra: animBtn });

  // ---- Dialogs
  const formats = createFormatDialog({
    onPick: async (f, size, { start, mode, niche }) => {
      if (start) await startNew(f, size, mode, niche);
      else await actions.setFormat(f.id, size.w, size.h);
      board.zoomFit();
    },
  });
  let exporting = false;
  const exporter = createLayoutExport({
    store, pro, account, getBrand, renderer,
    setBusy: (v) => {
      exporting = v;
      syncPlayers(store.doc, playing && !v);
    },
  });
  const preview = createPreview({ store, getBrand });

  /**
   * A new layout in a format, started from a template made for it, or (`mode` 'collage') from a
   * photo collage made for it, or blank. A niche kit (`niche`) starts it from the kit's own
   * template (or carousel) on the kit's background.
   */
  async function startNew(f, size, mode = 'template', niche = '', { template = '', carousel = '' } = {}) {
    await saveNow();
    const kit = nicheById(niche);
    const picked = carousel && f.pages ? carouselById(carousel) : template && !f.pages ? templateById(template) : null;
    const kitStart = picked || (kit && mode === 'template' ? (f.pages ? carouselById(kit.start.carousel) : templateById(size.w > size.h * 1.3 ? kit.start.wide : kit.start.single)) : null);
    const kitBg = kit ? presetBg(kitStart?.bgs?.[0] || kit.start.bg) : null;
    // A design sent from the studio is the background, whichever kit you start from.
    const d = newDoc({ format: f.id, bg: pendingBg || kitBg || store.doc.bg, name: f.app === 'Custom' ? 'Custom layout' : `${f.app} ${f.name.toLowerCase()}` });
    pendingBg = null;
    d.w = size.w;
    d.h = size.h;
    if (f.pages && mode !== 'blank') d.pages = d.pages.slice(0, 1);
    store.replace(d);
    await templateFonts();
    const tall = size.h / size.w >= 1.6;
    if (kitStart) {
      if (f.pages) await actions.applyCarousel(kitStart.id, f.pages);
      else await actions.applyTemplate(kitStart.id);
    } else if (mode === 'collage') {
      if (f.pages) await actions.applyCarousel('collage-dump', f.pages);
      else await actions.applyTemplate(tall ? 'k3-rows' : size.w > size.h * 1.3 ? 'k3-left' : 'k4-grid');
    } else if (mode === 'template') {
      if (f.pages) await actions.applyCarousel(f.id === 'li-carousel' ? 'linkedin' : f.id === 'tiktok-carousel' ? 'photo-dump' : 'tips', f.pages);
      else if (f.id !== 'custom') await actions.applyTemplate(f.id === 'yt-thumb' ? 'thumbnail' : tall ? 'new-post' : 'photo-card');
    }
    store.commit();
    panels.setView('templates');
    if ((mode === 'collage' || picked?.cat === 'collage') && !f.pages) panels.showCollages();
    else if (kit || kitStart?.niche) panels.showNiche(kit?.id || kitStart.niche, f.pages ? 'carousel' : 'single');
    else if (f.pages) panels.showCarousels();
  }

  // ---- Top bar
  const undoBtn = $('undo');
  const redoBtn = $('redo');
  undoBtn.append(icon('undo', 16));
  redoBtn.append(icon('redo', 16));
  undoBtn.addEventListener('click', () => store.undo());
  redoBtn.addEventListener('click', () => store.redo());
  const nameEl = $('doc-name');
  nameEl.addEventListener('change', () => {
    store.update((doc) => (doc.name = nameEl.value.trim() || 'Untitled layout'), { kind: 'name' });
    store.commit();
  });
  nameEl.addEventListener('keydown', (e) => e.key === 'Enter' && nameEl.blur());
  const fmtBtn = $('format');
  fmtBtn.addEventListener('click', () => formats.open());
  const zoomLabel = $('zoom-label');
  $('zoom-out').append(icon('minus', 15));
  $('zoom-in').append(icon('plus', 15));
  $('zoom-out').addEventListener('click', () => board.zoomOut());
  $('zoom-in').addEventListener('click', () => board.zoomIn());
  zoomLabel.addEventListener('click', () => board.zoomFit());
  function syncZoom() {
    zoomLabel.textContent = `${Math.round(board.zoom * 100)}%`;
    zoomLabel.title = board.fitted ? 'Fitted to the window' : 'Fit to the window';
  }
  const playBtn = $('play');
  let playing = !window.matchMedia('(prefers-reduced-motion: reduce)').matches;
  const setPlaying = (v) => {
    playing = v;
    playBtn.replaceChildren(icon(playing ? 'pause' : 'play', 15));
    playBtn.title = playing ? 'Pause (Space)' : 'Play the background and videos (Space)';
    board.liveDirty = true;
    syncPlayers(store.doc, playing && !exporting);
  };
  setPlaying(playing);
  playBtn.addEventListener('click', () => setPlaying(!playing));
  document.querySelector('.lp-studio-link')?.prepend(icon('brush', 16));
  $('preview').prepend(icon('phone', 15));
  $('preview').addEventListener('click', () => preview.open(store.page));
  $('export').prepend(icon('download', 16));
  $('export').addEventListener('click', () => exporter.open());
  $('new-layout').prepend(icon('plus', 15));
  $('new-layout').addEventListener('click', () => formats.open({ start: true }));
  const library = createOpenDialog({
    currentId: () => store.doc.id,
    onNew: () => formats.open({ start: true }),
    onOpen: async (id) => {
      await saveNow();
      const d = await loadLayout(id);
      if (!d) return toast('That layout could not be opened', { error: true });
      store.replace(hydrateDoc(d));
      await restoreAssets(docAssets(store.doc));
      await videosBack();
      board.zoomFit();
      toast(`Opened “${store.doc.name}”`);
    },
  });
  $('open-layouts').prepend(icon('folder', 15));
  $('open-layouts').addEventListener('click', () => library.open());

  function syncTop() {
    const d = store.doc;
    const f = formatById(d.format);
    fmtBtn.replaceChildren(h('span', { class: 'lp-fmt-dot', 'data-brand': f.brand || 'custom' }), h('span', { class: 'label' }, `${f.app === 'Custom' ? 'Custom' : `${f.app} ${f.name.toLowerCase()}`}`), h('span', { class: 'lp-fmt-size' }, `${d.w}×${d.h}`), icon('chevron', 13));
    undoBtn.disabled = !store.canUndo;
    redoBtn.disabled = !store.canRedo;
    if (document.activeElement !== nameEl) nameEl.value = d.name;
    playBtn.hidden = !d.motion && !hasVideos(d);
  }

  // ---- Changes: saved in this browser as you work (the layout, and a copy in Your layouts).
  let saveTimer = 0;
  let libTimer = 0;
  let lastSel = '';
  let pendingBg = null;
  async function saveNow() {
    clearTimeout(libTimer);
    const d = JSON.parse(JSON.stringify(store.doc));
    // An empty page isn't worth keeping in the list.
    if (!d.pages.some((p) => p.elements.length)) return;
    let thumb = '';
    try {
      const w = 180;
      const c = await composePage(d, 0, w, Math.round((w * d.h) / d.w), { brand: getBrand(), cpu: true });
      thumb = c.toDataURL('image/jpeg', 0.8);
    } catch {
      /* no picture: the list shows an icon */
    }
    await saveLayout(d, thumb);
  }
  // Pages with videos on them (drawn again every frame while they play).
  let videoPages = [];
  store.subscribe((kind, info = {}) => {
    const live = info.live;
    timeline.sync();
    if (!live) {
      videoPages = store.doc.pages.map((p, i) => (p.elements.some((el) => el.type === 'photo' && isVideo(el.src)) ? i : -1)).filter((i) => i >= 0);
      syncPlayers(store.doc, playing && !exporting);
    }
    switch (kind) {
      case 'elements':
        // 3D shapes are drawn with the background: it is drawn again when they change.
        if (store.doc.pages.some((p) => p.elements.some((el) => el.type === 'solid'))) {
          board.liveDirty = true;
          if (!live) board.requestStills();
        }
        // Live changes from the board's own drags are drawn by the board; ones from a slider
        // (a collage's spacing, corners, margin or layout) ask for a redraw, frames and selection.
        if (!live || info.redraw) board.redraw();
        if (live && info.redraw) board.drawSelection();
        inspector.syncLive();
        if (!live) inspector.sync();
        pagesBar.schedule();
        panels.sync('elements');
        break;
      case 'sel':
        board.drawSelection();
        inspector.sync();
        panels.sync('sel');
        break;
      case 'page':
        board.syncActive();
        board.redraw();
        board.reveal(store.page);
        inspector.sync();
        panels.sync('page');
        pagesBar.sync();
        break;
      case 'bg':
      case 'moment':
        board.liveDirty = true;
        board.requestStills();
        pagesBar.schedule();
        panels.sync(kind);
        if (!store.sel.length) inspector.sync();
        break;
      case 'motion':
        board.liveDirty = true;
        panels.sync('motion');
        break;
      case 'collage':
        panels.sync('collage');
        break;
      case 'pages':
      case 'format':
      case 'doc':
        board.layout();
        board.reveal(store.page, false);
        inspector.sync();
        panels.sync(kind);
        pagesBar.sync();
        syncZoom();
        break;
      default:
    }
    syncTop();
    document.body.classList.toggle('has-sel', store.sel.length > 0);
    const selKey = store.sel.join(',');
    if (selKey !== lastSel) {
      lastSel = selKey;
      document.body.classList.remove('panel-over', 'tl-insp');
    }
    if (kind === 'sel' || kind === 'history') return;
    clearTimeout(saveTimer);
    saveTimer = setTimeout(() => {
      if (!write(DOC_KEY, JSON.stringify(store.doc))) console.warn('Could not save the layout in this browser');
    }, 700);
    clearTimeout(libTimer);
    libTimer = setTimeout(saveNow, 2500);
  });

  // Fonts and pictures arrive after they are first drawn: measure the text again and redraw.
  let layersTimer = 0;
  onLayersChange(() => {
    clearTimeout(layersTimer);
    layersTimer = setTimeout(() => {
      let changed = false;
      store.doc.pages.forEach((p, i) => p.elements.forEach((el) => {
        if (el.type === 'text' && fitText(el, { brand: getBrand(), page: i + 1, pages: store.doc.pages.length })) changed = true;
      }));
      board.redraw();
      pagesBar.schedule();
      if (changed) board.drawSelection();
    }, 30);
  });

  // ---- Drop photos on the board, paste them
  const stage = $('stage');
  // On phones the panels are sheets over the board: touching the board puts them away.
  const narrow = window.matchMedia('(max-width: 1000px)');
  stage.addEventListener('pointerdown', () => {
    if (!narrow.matches) return;
    if (!document.body.classList.contains('left-collapsed')) panels.setView('');
    document.body.classList.remove('page-insp');
  }, true);
  /**
   * Phones and tablets: the page's settings as a sheet, on the collage's own tab (photos, edges,
   * shape, spacing, variations). On a computer they are on the right all along.
   */
  function openCollageSettings() {
    if (store.sel.length) store.select([]);
    panels.setView('');
    inspector.prefer('page', 'Collage');
    document.body.classList.add('page-insp');
    inspector.sync();
  }
  // A tab tapped while something is selected opens its panel over that one's settings. The
  // selection stays, so a photo picked in Photos still goes into the selected frame.
  $('rail').addEventListener('click', (e) => {
    const b = e.target.closest('.rail-btn[data-view]');
    if (!b || !narrow.matches) return;
    document.body.classList.remove('page-insp');
    if (board.cropId) board.setCrop('');
    if (!store.sel.length || document.body.classList.contains('panel-over')) return;
    e.stopPropagation();
    document.body.classList.add('panel-over');
    panels.setView(b.dataset.view);
  }, true);
  stage.addEventListener('dragover', (e) => {
    const types = [...(e.dataTransfer?.types || [])];
    if (!types.includes('Files') && !types.includes('text/x-hueloop-src')) return;
    e.preventDefault();
    e.dataTransfer.dropEffect = 'copy';
    stage.classList.add('drop-target');
  });
  stage.addEventListener('dragleave', (e) => {
    if (!stage.contains(e.relatedTarget)) stage.classList.remove('drop-target');
  });
  stage.addEventListener('drop', (e) => {
    stage.classList.remove('drop-target');
    const pt = board.pointAt(e.clientX, e.clientY);
    const hit = pt.inside ? board.hitAt(pt.i, pt.x, pt.y) : null;
    const into = hit && hit.el.type === 'photo' ? hit.el.id : null;
    const at = pt.inside ? { x: pt.x, y: pt.y } : null;
    const src = e.dataTransfer.getData('text/x-hueloop-src');
    e.preventDefault();
    if (src) {
      if (pt.inside && pt.i !== store.page) store.setPage(pt.i);
      actions.addPhoto(src, { at, into });
      return;
    }
    // One file lands where it is dropped (or in the frame under it); several fill the frames.
    const files = [...(e.dataTransfer?.files || [])];
    importFiles(files, files.length > 1 ? { pageI: pt.inside ? pt.i : null } : { at, into, pageI: pt.inside ? pt.i : null });
  });
  document.addEventListener('paste', (e) => {
    if (e.target instanceof HTMLInputElement || e.target instanceof HTMLTextAreaElement) return;
    const files = [...(e.clipboardData?.files || [])].filter((f) => /^image\//.test(f.type));
    if (files.length) {
      e.preventDefault();
      importFiles(files);
    } else if (actions.paste()) e.preventDefault();
  });

  // ---- Right-click menu
  const menu = h('div', { class: 'lp-menu glass', hidden: true, role: 'menu' });
  document.body.append(menu);
  function openMenu(x, y) {
    const els = store.selected();
    const locked = els.every((el) => el.locked);
    const item = (label, key, fn) => h('button', { type: 'button', role: 'menuitem', onclick: () => {
      menu.hidden = true;
      fn();
    } }, h('span', null, label), key ? h('kbd', null, key) : null);
    menu.replaceChildren(
      els.length === 1 && els[0].type === 'text' ? item('Edit text', 'Enter', () => board.startEditing(els[0].id)) : null,
      els.length === 1 && els[0].type === 'photo' ? item('Replace photo', '', () => {
        replaceTarget = els[0].id;
        filePick.click();
      }) : null,
      item('Duplicate', 'Ctrl D', () => actions.duplicate()),
      item('Copy', 'Ctrl C', () => actions.copy()),
      item('Bring to front', '', () => actions.arrange('front')),
      item('Bring forward', ']', () => actions.arrange(1)),
      item('Send backward', '[', () => actions.arrange(-1)),
      item('Send to back', '', () => actions.arrange('back')),
      item(locked ? 'Unlock' : 'Lock', '', () => actions.toggle('locked')),
      item('Delete', 'Del', () => actions.remove()),
    );
    menu.hidden = false;
    const r = menu.getBoundingClientRect();
    menu.style.left = `${Math.min(x, window.innerWidth - r.width - 8)}px`;
    menu.style.top = `${Math.min(y, window.innerHeight - r.height - 8)}px`;
  }
  document.addEventListener('pointerdown', (e) => {
    if (!menu.hidden && !menu.contains(e.target)) menu.hidden = true;
  });

  // ---- Keyboard
  const playKey = () => {
    if (store.doc.motion || hasVideos(store.doc) || timeline.open || docAnimated(store.doc)) setPlaying(!playing);
  };
  // Space plays even when a button was just clicked (it never presses that button again).
  spacePlays(() => {
    if (!document.querySelector('.modal-backdrop:not([hidden])')) playKey();
  });
  document.addEventListener('keydown', (e) => {
    const t = e.target;
    const typing = (t instanceof HTMLInputElement && !['range', 'checkbox', 'button', 'color'].includes(t.type)) || t instanceof HTMLTextAreaElement || t instanceof HTMLSelectElement || t?.isContentEditable;
    if (document.querySelector('.modal-backdrop:not([hidden])')) return;
    const mod = e.metaKey || e.ctrlKey;
    const k = e.key.toLowerCase();
    if (mod && k === 'z' && !typing) {
      e.preventDefault();
      if (e.shiftKey) store.redo();
      else store.undo();
      return;
    }
    if (mod && k === 'y' && !typing) {
      e.preventDefault();
      store.redo();
      return;
    }
    if (typing) return;
    if (mod && k === 'd') {
      e.preventDefault();
      actions.duplicate();
      return;
    }
    if (mod && k === 'c') {
      if (store.sel.length) actions.copy();
      return;
    }
    if (mod && k === 'a') {
      e.preventDefault();
      store.select(store.activePage.elements.filter((el) => !el.hidden && !el.locked).map((el) => el.id));
      return;
    }
    if (mod) return;
    const step = e.shiftKey ? 10 : 1;
    switch (e.key) {
      case 'Delete':
      case 'Backspace':
        if (store.sel.length) {
          e.preventDefault();
          actions.remove();
        }
        break;
      case 'ArrowLeft':
      case 'ArrowRight':
      case 'ArrowUp':
      case 'ArrowDown':
        if (!store.sel.length) {
          if (e.key === 'ArrowLeft' || e.key === 'ArrowRight') {
            e.preventDefault();
            store.setPage(store.page + (e.key === 'ArrowRight' ? 1 : -1));
          }
          break;
        }
        e.preventDefault();
        actions.nudge(e.key === 'ArrowLeft' ? -step : e.key === 'ArrowRight' ? step : 0, e.key === 'ArrowUp' ? -step : e.key === 'ArrowDown' ? step : 0);
        break;
      case 'Enter': {
        if (board.cropId) {
          board.setCrop('');
          break;
        }
        const el = store.selected()[0];
        if (el?.type === 'text') {
          e.preventDefault();
          board.startEditing(el.id);
        } else if (el?.type === 'photo' && el.src) board.setCrop(el.id);
        break;
      }
      case 'Escape':
        if (board.cropId) board.setCrop('');
        else if (!menu.hidden) menu.hidden = true;
        else store.select([]);
        break;
      case '[':
        actions.arrange(-1);
        break;
      case ']':
        actions.arrange(1);
        break;
      case ' ':
        e.preventDefault();
        playKey();
        break;
      case '+':
      case '=':
        board.zoomIn();
        break;
      case '-':
        board.zoomOut();
        break;
      case '0':
        board.zoomFit();
        break;
      case 'e':
      case 'E':
        exporter.open();
        break;
      case 'p':
      case 'P':
        preview.open(store.page);
        break;
      case 't':
      case 'T':
        actions.addText({ text: 'Add a heading', size: 96, weight: 800, lineHeight: 1.02 });
        break;
      default:
    }
  });

  // ---- The live background: plays the page you work on; quality adapts to keep it smooth.
  let time = 0;
  let pass = 0;
  let firstLive = false;
  let last = performance.now();
  let quality = 1;
  let acc = 0;
  let frames = 0;
  function frame(now) {
    requestAnimationFrame(frame);
    const dt = Math.min(0.1, (now - last) / 1000);
    last = now;
    const d = store.doc;
    const bg = pageBg(d, d.pages[d.seamless ? 0 : store.page]);
    const dur = bg.anim?.duration || 12;
    const animate = playing && d.motion && !exporting && !document.hidden && !board.dragging;
    if (animate) {
      time += dt;
      if (time >= dur) {
        time %= dur;
        pass++;
      }
      board.liveDirty = true;
      acc += dt;
      frames++;
      if (frames >= 30) {
        const avg = acc / frames;
        if (avg > 0.028 && quality > 0.4) quality = Math.max(0.4, quality * 0.85);
        else if (avg < 0.019 && quality < 1) quality = Math.min(1, quality * 1.08);
        acc = 0;
        frames = 0;
      }
    }
    // Videos in frames: each loops in its part, and the pages showing one are drawn again.
    if (videoPages.length && playing && !exporting && !document.hidden) {
      tickPlayers();
      board.redraw(videoPages);
    }
    // The timeline's playhead: with a moving background it keeps its time, else its own.
    if (timeline.open && playing && !exporting && !document.hidden && !board.dragging) {
      const tl = timelineLength(d, store.page);
      atime = d.motion ? Math.min(time, tl) : (atime + dt) % tl;
      board.setAnimTime(atime);
      timeline.tick();
    }
    if (!board.liveDirty || document.hidden || exporting) return;
    board.renderLive(d.motion ? time / dur : d.bgTime, d.motion ? pass : 0, animate ? quality : 1);
    if (!firstLive) {
      // The page you work on is on screen: now the other pages' stills and the small pictures may
      // start (they use a renderer of their own, costly to start: see holdThumbnails).
      firstLive = true;
      releaseThumbnailsAfter(renderer);
    }
  }

  // ---- The studio: edit a background there, or bring the studio's design here.
  function editInStudio(scope) {
    const d = store.doc;
    const page = d.pages[store.page];
    const pageOnly = scope === 'page' && !d.seamless && page.bg;
    const st = { ...(pageOnly ? page.bg : d.bg) };
    const n = d.seamless ? d.pages.length : 1;
    // The studio's canvas is at most 8192 px wide: a long seamless strip keeps its shape, smaller.
    const k = Math.min(1, 8192 / (d.w * n));
    st.canvas = { ...st.canvas, width: Math.round(d.w * n * k), height: Math.round(d.h * k), preset: 'custom' };
    st.output = d.motion ? 'motion' : 'still';
    write(HANDOFF.editBg, JSON.stringify({ doc: d.id, target: pageOnly ? `page:${page.id}` : 'doc', name: d.name, state: st }));
    write(DOC_KEY, JSON.stringify(d));
    location.href = '/studio?layoutbg=1';
  }
  function takeHandoffs() {
    // Back from the studio with an edited background.
    const done = read(HANDOFF.bgDone);
    if (done) {
      write(HANDOFF.bgDone, null);
      try {
        const v = JSON.parse(done);
        if (v.doc === store.doc.id && v.state) {
          const st = hydrate(v.state);
          if (v.target.startsWith('page:')) {
            const i = store.doc.pages.findIndex((p) => `page:${p.id}` === v.target);
            if (i >= 0) {
              store.setPage(i);
              actions.setBackground(st, 'page');
            }
          } else actions.setBackground(st, 'all');
          toast('Background updated from the studio', { action: { label: 'Undo', run: () => store.undo() } });
          return true;
        }
      } catch (e) {
        console.warn(e);
      }
    }
    // Sent from the studio: its design becomes the background.
    const from = read(HANDOFF.fromStudio);
    if (from && new URLSearchParams(location.search).has('from')) {
      write(HANDOFF.fromStudio, null);
      try {
        const v = JSON.parse(from);
        if (v.state) {
          pendingBg = hydrate(v.state);
          // The studio's Layouts card can say where to start: a format, a kit, a template.
          const f = v.format && formatById(v.format).id === v.format ? formatById(v.format) : null;
          return f ? { format: f, niche: String(v.niche || ''), template: String(v.template || ''), carousel: String(v.carousel || '') } : 'studio';
        }
      } catch (e) {
        console.warn(e);
      }
    }
    return false;
  }

  // ---- Go
  videosBack().then(() => store.emit('videos'));
  const view = read('hueloop:layout:view');
  panels.setView(VIEWS.some((v) => v.id === view) ? view : 'templates');
  if (narrow.matches) panels.setView('');
  board.layout();
  syncTop();
  syncZoom();
  inspector.sync();
  pagesBar.sync();
  requestAnimationFrame(frame);
  document.body.classList.add('ready');
  // Not on phones (it stutters there), and on computers once the page has settled.
  if (!window.matchMedia('(pointer: coarse)').matches) {
    setTimeout(() => (window.requestIdleCallback ? requestIdleCallback(() => renderer.prewarm(), { timeout: 4000 }) : renderer.prewarm()), 6000);
  }
  const handoff = takeHandoffs();
  const params = new URLSearchParams(location.search);
  // A link from a template page (hueloop.app/templates/…): ?template=<id> or ?carousel=<id>, in
  // ?format=<id> when it says (else an Instagram post, or carousel).
  const linkTpl = templateById(params.get('template') || '');
  const linkCar = linkTpl ? null : carouselById(params.get('carousel') || '');
  // A link from a background's page (hueloop.app/backgrounds/…): ?bg=<preset id> starts a new
  // layout on that background.
  const linkBg = SCENE_PRESETS.find((p) => p.id === params.get('bg'));
  if (params.has('from') || params.has('new') || params.has('bg') || linkTpl || linkCar) history.replaceState(null, '', location.pathname);
  if (!handoff && (linkTpl || linkCar)) {
    const t = linkTpl || linkCar;
    const asked = formatById(params.get('format') || '');
    const f = asked.id === params.get('format') && !!asked.pages === !!linkCar ? asked : formatById(linkCar ? 'ig-carousel' : 'ig-post');
    pendingBg = t.bgs?.[0] ? presetBg(t.bgs[0]) : null;
    startNew(f, { w: f.w, h: f.h }, 'template', t.niche || '', linkTpl ? { template: t.id } : { carousel: t.id })
      .then(() => toast(t.cat === 'collage' ? `${t.name}: add your photos, then change it on the right` : `${t.name}: tap a photo to add yours, tap text to write`, { ms: 4200 }));
  } else if (handoff?.format) {
    const f = handoff.format;
    startNew(f, { w: f.w, h: f.h }, 'template', handoff.niche, handoff).then(() => toast('Your studio design is the background. Tap a photo to add yours, tap text to write.', { ms: 4200 }));
  } else if (handoff === 'studio') {
    formats.open({ start: true });
    toast('Pick a format: your studio design becomes its background');
  } else if (linkBg) {
    pendingBg = presetBg(linkBg.id);
    formats.open({ start: true });
    toast(`Pick a format: ${linkBg.name} becomes its background`);
  } else if ((fresh && handoff !== true) || params.has('new')) formats.open({ start: true });
  templateFonts();
  void presetBg;
  void drawPage;
  void pageStill;

  // For automated checks on a local copy.
  if (['localhost', '127.0.0.1'].includes(location.hostname)) window.layouts = { store, board, actions, panels, renderer, exporter, preview, formats, playerStates };
}

// ---------------------------------------------------------------- pages bar

function createPagesBar({ store, actions, board, getBrand, panels, extra }) {
  const host = document.getElementById('pagesbar');
  const count = h('span', { class: 'lp-count-n' });
  const minus = h('button', { type: 'button', class: 'icon-btn', title: 'One page fewer', 'aria-label': 'One page fewer', onclick: () => actions.setPageCount(store.doc.pages.length - 1) }, icon('minus', 14));
  const plus = h('button', { type: 'button', class: 'icon-btn', title: 'One more page', 'aria-label': 'One more page', onclick: () => actions.setPageCount(store.doc.pages.length + 1) }, icon('plus', 14));
  const stepper = h('div', { class: 'lp-count' }, h('span', { class: 'lp-count-label' }, 'Pages'), minus, count, plus);
  const thumbs = h('div', { class: 'lp-thumbs' });
  const addBtn = h('button', { type: 'button', class: 'lp-thumb-add', title: 'Add a page', 'aria-label': 'Add a page', onclick: () => actions.addPage() }, icon('plus', 16));
  const seamIn = h('input', { type: 'checkbox' });
  seamIn.addEventListener('change', () => actions.setSeamless(seamIn.checked));
  const seam = h('label', { class: 'lp-switch small', title: 'One background runs across every page' }, seamIn, h('span', { class: 'lp-switch-ui' }), h('span', null, 'Seamless'));
  const carBtn = h('button', { type: 'button', class: 'btn small', title: 'Carousel templates', onclick: () => panels.showCarousels() }, icon('pages', 14), h('span', { class: 'label' }, 'Carousel templates'));
  host.append(stepper, h('div', { class: 'lp-thumbs-wrap' }, thumbs, addBtn), seam, ...(extra ? [extra] : []), carBtn);

  let items = [];
  let dragFrom = -1;
  function sync() {
    const d = store.doc;
    const n = d.pages.length;
    count.textContent = String(n);
    minus.disabled = n <= 1;
    plus.disabled = n >= 20;
    seam.hidden = n < 2;
    seamIn.checked = d.seamless;
    carBtn.hidden = n > 1;
    while (items.length > n) items.pop().el.remove();
    while (items.length < n) {
      const c = h('canvas', { class: 'lp-thumb-c' });
      const num = h('span', { class: 'lp-thumb-n' });
      const el = h('button', { type: 'button', class: 'lp-thumb', draggable: 'true' }, c, num);
      const it = { el, c, num, key: '' };
      el.addEventListener('click', () => {
        const i = items.indexOf(it);
        store.select([]);
        store.setPage(i);
        board.reveal(i);
      });
      el.addEventListener('dragstart', (e) => {
        dragFrom = items.indexOf(it);
        e.dataTransfer.effectAllowed = 'move';
        e.dataTransfer.setData('text/plain', String(dragFrom));
      });
      el.addEventListener('dragover', (e) => {
        if (dragFrom < 0) return;
        e.preventDefault();
        el.classList.add('drop');
      });
      el.addEventListener('dragleave', () => el.classList.remove('drop'));
      el.addEventListener('drop', (e) => {
        e.preventDefault();
        el.classList.remove('drop');
        const to = items.indexOf(it);
        const from = dragFrom;
        dragFrom = -1;
        if (from < 0 || from === to) return;
        store.update((doc) => {
          const [p] = doc.pages.splice(from, 1);
          doc.pages.splice(to, 0, p);
        }, { kind: 'pages' });
        store.page = to;
        store.emit('page');
      });
      el.addEventListener('dragend', () => (dragFrom = -1));
      thumbs.append(el);
      items.push(it);
    }
    items.forEach((it, i) => {
      it.num.textContent = String(i + 1);
      it.el.classList.toggle('active', i === store.page);
      it.el.title = `Page ${i + 1}`;
    });
    host.classList.toggle('seamless', d.seamless && n > 1);
    schedule();
  }
  let timer = 0;
  function schedule() {
    clearTimeout(timer);
    timer = setTimeout(paint, 250);
  }
  async function paint() {
    const d = store.doc;
    const th = 56;
    const tw = Math.max(20, Math.round((th * d.w) / d.h));
    const s = Math.min(2, window.devicePixelRatio || 1);
    for (let i = 0; i < items.length && i < d.pages.length; i++) {
      const it = items[i];
      const w = Math.round(tw * s);
      const hh = Math.round(th * s);
      const key = JSON.stringify([d.pages[i].elements, d.w, d.h, d.seamless, d.seamless ? d.pages.length : 1, d.bgTime, brandKey(getBrand()), bgKey(pageBg(d, d.pages[i]))]);
      if (it.key === key && it.c.width === w) continue;
      it.key = key;
      it.c.style.width = `${tw}px`;
      it.c.style.height = `${th}px`;
      try {
        const still = await pageStill(d, i, w, hh);
        if (it.key !== key) continue;
        it.c.width = w;
        it.c.height = hh;
        const ctx = it.c.getContext('2d');
        ctx.drawImage(still, 0, 0);
        drawPage(ctx, d, i, { scale: w / d.w, brand: getBrand(), frames: true, labels: true, pxRatio: s });
      } catch {
        it.key = '';
      }
    }
  }
  return { sync, schedule };
}

main().catch((e) => {
  // Never leave the page hidden behind its start screen.
  document.body.classList.add('ready');
  releaseThumbnails();
  throw e;
});
