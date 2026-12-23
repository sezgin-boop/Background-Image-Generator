// App bootstrap: store, preview renderer, panels, stage, timeline, shortcuts and autosave.

import { showBoot } from './ui/boot.js';
import { createUnlock } from './ui/pro-unlock.js';
import { createCrumbs } from './ui/crumbs.js';
import { spacePlays } from './ui/space-key.js';
import './ui/no-zoom.js';
import './theme.js';
import { themeButton, themePicker } from './ui/theme-picker.js';
import { offerBanner, rememberTool } from './app-install.js';
import { Store, hydrate, clone, decodeShare, encodeShare, defaultState } from './state.js';
import { Renderer } from './renderer.js';
import { bakeLuts } from './luts.js';
import { SCENE_PRESETS, NEW_PRESETS, ALL_SIZES, PRESET_CATEGORIES } from './presets.js';
import { createFavorites } from './favorites.js';
import { createAccount } from './account.js';
import { createAccountDialog } from './ui/account-dialog.js';
import { createDesigns } from './designs.js';
import { createDesignsUi } from './ui/designs-ui.js';
import { randomScene } from './random.js';
import { CYCLE, PALETTES, applyPalette } from './palettes.js';
import { renderThumbnailAsync, holdThumbnails, releaseThumbnails, releaseThumbnailsAfter } from './export.js';
import { staticThumb } from './preset-thumbs.js';
import { h, icon, toast, setOff } from './ui/dom.js';
import { stageGrip } from './ui/stage-grip.js';
import { createPlayhead } from './ui/playhead.js';
import { buildPanels } from './ui/panels.js';
import { createStage } from './ui/stage.js';
import { createExportDialog } from './ui/export-dialog.js';
import { createPro, proContent, PRO_PRESETS } from './pro.js';
import { createProDialog } from './ui/pro-dialog.js';
import { createCurveOverlay } from './ui/curve-overlay.js';
import { createKeys } from './ui/keys.js';
import { createKeyEditor } from './ui/keyframe-editor.js';
import { prepareFrame } from './frame.js';
import { keyTimes } from './keyframes.js';
import { restoreAssets, usedAssets, onLayersChange, hasClock, isPresetPicture } from './layers.js';
import { addImageFile } from './ui/layers-panel.js';
import { createDevicePreview } from './ui/device-preview.js';
import { createColorCheck } from './ui/color-check.js';
import { createPresetBrowser } from './ui/preset-browser.js';
import { aiCreator } from './ui/ai-create.js';
import { createWhatsNewLater } from './ui/whats-new-later.js';
import { createLayoutsWidget } from './ui/layouts-widget.js';
import { createFeedback } from './ui/feedback.js';
import { createPhoneStudio, PHONE } from './ui/phone-studio.js';
import { createTour } from './ui/tour.js';
import { createCommunity } from './ui/community-view.js';
import { createPublishDialog } from './ui/publish-dialog.js';
import { track, trackPreset } from './track.js';
import { createNudge, nudgeSignal } from './ui/nudge.js';

// Counted for the site's stats (js/track.js).
track('view_studio');

// The installed app opens here next time (see app.html).
rememberTool('studio');

const AUTOSAVE_KEY = 'backdrop:autosave:v1';
const $ = (id) => document.getElementById(id);

function presetState(p, keepCanvas) {
  const s = hydrate(clone(p.state));
  s.name = p.name;
  s.preset = p.id;
  if (keepCanvas) s.canvas = clone(keepCanvas);
  return s;
}

// Layouts hand a background over to be edited here (see js/layout/app.js), and take it back.
const LAYOUT_EDIT = 'hueloop:layout:bg-edit';
const LAYOUT_DONE = 'hueloop:layout:bg-done';
const LAYOUT_FROM = 'hueloop:layout:from-studio';
const FIRST_PRESET = 'aura-phantom-arc';

async function initialState() {
  if (new URLSearchParams(location.search).has('layoutbg')) {
    try {
      const edit = JSON.parse(localStorage.getItem(LAYOUT_EDIT) || 'null');
      if (edit?.state) return { state: hydrate(edit.state), from: 'layout', layoutEdit: edit };
    } catch {
      /* nothing to edit: open as usual */
    }
  }
  if (location.hash.length > 3) {
    try {
      const shared = await decodeShare(location.hash);
      if (shared) {
        history.replaceState(null, '', location.pathname + location.search);
        return { state: hydrate(shared), from: 'link' };
      }
    } catch (e) {
      console.warn('Could not read share link', e);
    }
  }
  try {
    const saved = localStorage.getItem(AUTOSAVE_KEY);
    if (saved) return { state: hydrate(JSON.parse(saved)), from: 'autosave' };
  } catch {
    /* storage unavailable */
  }
  // A first visit opens on a showpiece that moves (the home page's first), not a quiet one; on a
  // phone, on the newest preset, and upright (9:16, a story), so it fills the screen.
  const phone = window.matchMedia(PHONE).matches;
  const first = (phone && NEW_PRESETS[0]) || SCENE_PRESETS.find((p) => p.id === FIRST_PRESET) || SCENE_PRESETS[0];
  const state = presetState(first);
  if (phone) state.canvas = { ...state.canvas, preset: 'story', width: 1080, height: 1920 };
  return { state, from: 'default' };
}

/**
 * A picture of the design's preset (its ready-made thumbnail) over the stage, at the canvas's
 * shape, until the first frame is drawn. Waits a moment for it to arrive, so it shows before the
 * renderer keeps the page busy. Null when there is no picture to show.
 */
async function showPoster(state) {
  const wanted = new URLSearchParams(location.search).get('preset');
  const src = staticThumb(SCENE_PRESETS.find((p) => p.id === wanted) || SCENE_PRESETS.find((p) => p.id === state.preset));
  const stage = $('stage-inner');
  if (!src || !stage) return null;
  const img = h('img', { class: 'stage-poster', src, alt: '', 'aria-hidden': 'true' });
  img.style.aspectRatio = `${state.canvas.width} / ${state.canvas.height}`;
  stage.append(img);
  await Promise.race([img.decode().catch(() => {}), new Promise((r) => setTimeout(r, 700))]);
  await new Promise((r) => requestAnimationFrame(() => setTimeout(r)));
  return img;
}

/**
 * The studio is shown (its start screen leaves) once the first frame of the design is drawn and the
 * page has settled: a few frames in a row that come quickly, so what's revealed already moves
 * smoothly and isn't still catching up on building its shaders. At most 2.5 s after the first frame.
 */
function readyWhenSettled() {
  if (document.body.classList.contains('ready')) return;
  const t0 = performance.now();
  let last = t0;
  let quick = 0;
  const step = (now) => {
    quick = now - last < 40 ? quick + 1 : 0;
    last = now;
    if (quick >= 4 || now - t0 > 2500) document.body.classList.add('ready');
    else requestAnimationFrame(step);
  };
  requestAnimationFrame(step);
}

function showFatal(message) {
  // (The app is hidden until it's ready: show it, or the message would never be seen.)
  document.body.classList.add('ready');
  releaseThumbnails();
  const stage = $('stage');
  stage.innerHTML = '';
  stage.append(h('div', { class: 'fatal' },
    h('h2', null, 'Your browser can’t run the renderer'),
    h('p', null, message),
    h('p', null, 'Hueloop needs WebGL 2 — any recent Chrome, Edge, Firefox or Safari (15+) works. Check that hardware acceleration is turned on.')));
}

async function main() {
  holdThumbnails(); // until the preview's first frame is on screen (below)
  await showBoot();
  const { state, from, layoutEdit } = await initialState();
  const store = new Store(state);
  // Pictures used by the image layer live in IndexedDB; bring them back for this document.
  restoreAssets(usedAssets(state));
  let dirty = true;
  const requestRender = () => {
    dirty = true;
  };
  onLayersChange(requestRender);

  // ---- Hueloop Pro (license in this browser, upgrade dialog)
  const pro = createPro();
  let accountDialog = null;
  createProDialog({ pro, me: () => accountDialog?.me });
  pro.refresh().catch(() => {});

  // ---- UI state shared between components
  const listeners = new Map();
  const ui = {
    selectedStop: 0,
    patternLayer: 0,
    element: 0,
    loopT: 0,
    motionT: 0,
    fullscreen: false,
    on(evt, fn) {
      if (!listeners.has(evt)) listeners.set(evt, new Set());
      listeners.get(evt).add(fn);
    },
    emit(evt, data) {
      listeners.get(evt)?.forEach((fn) => fn(data));
    },
    select(i) {
      ui.selectedStop = i;
      panels?.sync(store.state);
      requestRender();
    },
  };

  // ---- Renderer
  const view = $('view');
  // While the editor starts (on a phone, building its shaders takes a moment), a picture of the
  // design shows where the preview goes, and fades once the first frame is drawn.
  let firstFrame = false;
  let poster = await showPoster(state);
  let renderer;
  try {
    renderer = new Renderer(view);
  } catch (e) {
    console.error(e);
    showFatal(e.message);
    return;
  }
  // Lookup tables for the UI (gradient bar, curve editor); the renderer bakes its own per frame.
  let luts = bakeLuts(store.state);
  const getLut = () => luts.grad;

  view.addEventListener('webglcontextlost', (e) => {
    e.preventDefault();
    toast('Graphics context lost — reload the page if the preview stays blank.', { error: true, ms: 6000 });
  });

  // ---- Presets grid (thumbnails rendered lazily). Favorites come first, with a filled heart.
  const favorites = createFavorites();
  ui.favorites = favorites;

  // ---- Account: email sign-in keeps favorites, free export counts and Pro on every device.
  const account = createAccount({ pro, favorites });
  ui.account = account;
  // "Your profile" in the account menu: the creator profile (Community), in the publish window.
  accountDialog = createAccountDialog({ account, pro, button: $('account'), onProfile: () => publishDialog.editProfile() });
  account.onChange(() => {
    // While signed in, a pasted key is kept with the account (so every device gets Pro).
    pro.linkToAccount = account.signedIn ? (key) => account.linkLicense(key) : null;
    pro.unlinkFromAccount = account.signedIn ? () => account.unlinkLicense() : null;
    // Checkout opens with the account's email filled in, and the purchase is picked up on return.
    pro.accountEmail = account.signedIn ? account.email : '';
    pro.checkPurchase = account.signedIn ? () => account.checkPurchase() : null;
    pro.signInHint = account.enabled && !account.signedIn
      ? () => account.requestSignIn('Sign in with the email you used to buy Pro, and Pro turns on by itself.')
      : null;
  });
  // ---- Saved designs ("My designs"), in this browser or with the account.
  const designs = createDesigns(account);
  const designsUi = createDesignsUi({
    store,
    designs,
    account,
    button: $('save'),
    showDesigns: () => setLeftView('saved', true),
    onOpen: (s) => openDocument(s),
    onListChange: () => {
      syncSaved();
      ui.presets?.refresh();
    },
  });
  ui.designs = designsUi;
  if (from !== 'autosave') designsUi.detach();
  account.ready = account.init().then(({ signedInByLink, linkError }) => {
    if (signedInByLink) toast(`Signed in as ${account.email}${pro.isPro() ? ' · Pro' : ''}`);
    if (linkError) toast(linkError, { error: true, ms: 5000 });
  });
  // Create with AI: at the top of the presets (and of the phone's Presets tool).
  const aiCreate = () => aiCreator({ store, account, pro, applyPreset: (p, o) => applyPreset(p, o), saveDesign: () => designsUi.quickSave() });
  const presetBrowser = createPresetBrowser({
    host: $('view-presets'),
    favorites,
    designs,
    presetState: (p) => presetState(p),
    onApply: (p) => pickPreset(p),
    onSurprise: () => surprise(),
    onShowSaved: () => setLeftView('saved'),
    headExtra: aiCreate().el,
  });
  ui.presets = presetBrowser;

  // Someone on the free plan picking a Pro background sees it big, and what Pro is, with one way
  // on: Go Pro. The background isn't opened for them.
  const unlock = createUnlock({ pro });
  function pickPreset(p) {
    if (!p.pro || pro.isPro()) return applyPreset(p);
    const picture = h('img', { src: staticThumb(p) || '', alt: p.name });
    renderThumbnailAsync(presetState(p), 640, 800).then((url) => {
      if (url) picture.src = url;
    }).catch(() => {});
    const group = PRESET_CATEGORIES.find((c) => c.id !== 'all' && c.id !== 'new' && p.tags?.includes(c.id));
    unlock.open({
      kind: 'preset',
      name: p.name,
      tags: [group?.label, 'animated background', 'Pro'].filter(Boolean),
      title: `Unlock ${p.name} and ${PRO_PRESETS.size - 1} other Pro backgrounds`,
      text: 'A Pro background. Like every background here it loops seamlessly, and its colors, motion and every other setting are yours to change.',
      picture,
      perks: [
        `All ${PRO_PRESETS.size} Pro backgrounds, with no watermark`,
        'Unlimited exports: no daily limit',
        'Videos in 1440p and 4K, at 60 frames a second, in Best quality',
        'Animated website backgrounds and the wallpaper pack',
        'Every Pro style in Edit, and everything we add',
      ],
      reason: `“${p.name}” is a Pro background.`,
    });
  }

  function applyPreset(p, { quiet = false } = {}) {
    // Trying a Pro look is a reason to mention a Pro deal (the pop-up card, js/ui/nudge.js).
    if (p.pro && !pro.isPro()) nudgeSignal('pro-preset', { name: p.name });
    const output = store.state.output;
    const next = presetState(p, store.state.canvas);
    next.output = output;
    // Your picture and text stay when the preset has none of its own; a preset's own text
    // (left as the preset made it) goes away with that preset.
    const cur = SCENE_PRESETS.find((x) => x.id === store.state.preset);
    const presetsOwn = (key) => !!cur?.state[key] && JSON.stringify(presetState(cur)[key]) === JSON.stringify(store.state[key]);
    // A preset's own photo (Flower blur) is never yours, even once you've zoomed or moved it.
    const yourPicture = !presetsOwn('image') && !isPresetPicture(store.state.image?.asset);
    if (!p.state.image && yourPicture) next.image = clone(store.state.image);
    if (!p.state.text && !presetsOwn('text')) next.text = clone(store.state.text);
    // A texture picked over the presets stays as you browse them (unless the preset has its own).
    if (!p.state.texture && !presetsOwn('texture')) next.texture = clone(store.state.texture);
    store.replace(next);
    trackPreset('pick', p.id);
    ui.previewFresh = true;
    ui.selectedStop = 0;
    ui.patternLayer = 0;
    ui.element = 0;
    time = output === 'still' ? time : 0;
    designsUi.detach();
    ui.phone?.refresh();
    if (!quiet) toast(`Preset · ${p.name}`);
  }

  /** Open a saved design (Undo brings back what was open before). */
  function openDocument(s) {
    store.replace(s);
    ui.selectedStop = 0;
    ui.patternLayer = 0;
    ui.element = 0;
    time = 0;
    setPlaying(s.output === 'motion' && !window.matchMedia('(prefers-reduced-motion: reduce)').matches);
  }

  function surprise() {
    store.update((s) => randomScene(s), { path: '*' });
    store.commit();
  }

  ui.pro = pro;

  // ---- Keyframes (before the panels, so every control can register itself)
  const keys = createKeys({ store, ui });

  // ---- Panels
  let panels = null;
  panels = buildPanels({ store, ui, getLut, left: $('view-design'), right: $('panel-right') });

  // ---- Stage
  const stage = createStage({ store, ui, frame: $('frame'), overlay: $('overlay'), host: $('stage-inner') });
  const curveOverlay = createCurveOverlay({ store, ui, frame: $('frame'), beforeEl: $('overlay') });
  ui.on('layout', () => {
    curveOverlay.draw();
    requestRender();
  });

  // ---- Side panel: the rail switches between Presets, Design and My designs. Clicking the open
  // one (or pressing \) hides the panel for a bigger canvas. On phones, tabs under the pinned
  // preview switch between presets, design and effect controls.
  const savedView = $('view-saved');
  const savedEmpty = h('div', { class: 'view-empty saved-empty' },
    h('span', { class: 'empty-icon' }, icon('folder', 22)),
    h('b', null, 'Nothing saved yet'),
    h('span', null, 'Press Save (Ctrl+S) to keep your own version of any design. Signed in, your designs follow you to every device.'));
  const savedCount = h('span', { class: 'view-count' });
  designsUi.grid.hidden = false;
  savedView.append(
    h('header', { class: 'view-head' }, h('div', { class: 'view-title-row' },
      h('button', { type: 'button', class: 'link-btn view-back', onclick: () => setLeftView('presets') }, icon('prev', 14), 'Presets'),
      h('h2', { class: 'view-title' }, 'My designs', savedCount))),
    h('div', { class: 'view-body' }, designsUi.grid, savedEmpty));
  function syncSaved() {
    const n = designs.list().length;
    savedCount.textContent = n ? String(n) : '';
    savedEmpty.hidden = n > 0;
  }
  syncSaved();
  // Layouts: this design behind posts, stories and carousels with your photos and text. A card
  // under the top bar's button and a panel in the rail, both with real templates on this design.
  const layoutsWidget = createLayoutsWidget({
    store,
    open: (pick) => {
      try {
        localStorage.setItem(LAYOUT_FROM, JSON.stringify({ state: store.state, ...pick }));
      } catch {
        /* storage full: Layouts opens with its own background */
      }
      location.href = '/layouts?from=studio';
    },
    onPost: () => exportDialog.open('post'),
  });
  layoutsWidget.mountPanel($('view-layouts'));
  // Community: presets people published, and publishing your own (with your creator profile). A
  // community preset opens as it was made (its own canvas and output), with its creator's bar.
  const publishDialog = createPublishDialog({ store, account, onPublished: () => community.reload(), onProfile: () => community.reload() });
  const community = createCommunity({
    store,
    account,
    publish: publishDialog,
    openDesign: (s) => {
      store.replace(s);
      ui.previewFresh = true;
      ui.selectedStop = 0;
      ui.patternLayer = 0;
      ui.element = 0;
      time = 0;
      designsUi.detach();
      ui.phone?.refresh();
      setPlaying(s.output === 'motion' && !window.matchMedia('(prefers-reduced-motion: reduce)').matches);
    },
  });
  community.mountView($('view-community'));
  community.mountBar($('stage-inner'));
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
  const VIEWS = ['presets', 'design', 'saved', 'community', 'layouts'];
  const RAIL_ICONS = { presets: 'grid', design: 'sliders', saved: 'folder', community: 'people', layouts: 'layout' };
  const railBtns = [...document.querySelectorAll('#rail [data-view]')];
  railBtns.forEach((b) => b.prepend(icon(RAIL_ICONS[b.dataset.view], 20)));
  const collapseBtn = $('collapse');
  collapseBtn.append(icon('sidebar', 18));
  let leftView = VIEWS.includes(read('backdrop:leftView')) ? read('backdrop:leftView') : 'presets';
  const setCollapsed = (v) => {
    document.body.classList.toggle('left-collapsed', v);
    collapseBtn.title = v ? 'Show the side panel (\\)' : 'Hide the side panel (\\)';
    collapseBtn.setAttribute('aria-label', v ? 'Show the side panel' : 'Hide the side panel');
    collapseBtn.classList.toggle('active', v);
    write('backdrop:leftCollapsed', v ? '1' : '0');
  };
  function setLeftView(v, reveal) {
    leftView = VIEWS.includes(v) ? v : 'presets';
    document.body.dataset.lview = leftView;
    railBtns.forEach((b) => {
      const on = b.dataset.view === leftView;
      b.classList.toggle('active', on);
      b.setAttribute('aria-current', on ? 'page' : 'false');
    });
    write('backdrop:leftView', leftView);
    if (leftView === 'layouts') layoutsWidget.panelShown();
    if (leftView === 'community') community.shownView();
    if (reveal) {
      setCollapsed(false);
      if (window.matchMedia('(max-width: 1000px)').matches) setMobileTab(leftView === 'design' ? 'design' : 'presets', true);
    }
    syncMobileTabs();
  }
  railBtns.forEach((b) => b.addEventListener('click', () => {
    if (b.dataset.view === leftView) setCollapsed(!document.body.classList.contains('left-collapsed'));
    else {
      setLeftView(b.dataset.view);
      setCollapsed(false);
    }
  }));
  collapseBtn.addEventListener('click', () => setCollapsed(!document.body.classList.contains('left-collapsed')));
  setCollapsed(read('backdrop:leftCollapsed') === '1');

  const mobileTabs = [...document.querySelectorAll('#mobile-tabs [data-tab]')];
  let mobileTab = 'presets';
  function syncMobileTabs() {
    mobileTabs.forEach((b) => {
      b.classList.toggle('active', b.dataset.tab === mobileTab);
      b.setAttribute('aria-selected', String(b.dataset.tab === mobileTab));
    });
  }
  function setMobileTab(tab, scroll) {
    mobileTab = ['presets', 'design', 'effects'].includes(tab) ? tab : 'presets';
    document.body.dataset.mtab = mobileTab;
    // "Presets" shows the preset browser (or My designs, reached from it); "Design" the design controls.
    if (mobileTab === 'design' && leftView !== 'design') setLeftView('design');
    if (mobileTab === 'presets' && leftView === 'design') setLeftView('presets');
    syncMobileTabs();
    write('backdrop:mtab', mobileTab);
    if (scroll) window.scrollTo({ top: 0, behavior: 'smooth' });
  }
  mobileTabs.forEach((b) => b.addEventListener('click', () => {
    if (b.dataset.tab === 'presets') setLeftView('presets');
    setMobileTab(b.dataset.tab, true);
  }));
  /** Show the side a section lives on: the Design view on the left, or the effects on phones. */
  ui.revealPanel = (side) => {
    if (side === 'left') setLeftView('design', true);
    else if (window.matchMedia('(max-width: 1000px)').matches) setMobileTab('effects');
  };
  setLeftView(leftView);
  if (window.matchMedia('(max-width: 1000px)').matches) setMobileTab(read('backdrop:mtab') || 'presets', false);
  else {
    mobileTab = leftView === 'design' ? 'design' : 'presets';
    document.body.dataset.mtab = mobileTab;
    syncMobileTabs();
  }

  // Drop a picture on the canvas to use it as the image layer.
  const stageEl = $('stage');
  // On phones a grab bar under the preview makes it bigger or smaller.
  stageGrip(stageEl);
  stageEl.addEventListener('dragover', (e) => {
    if (![...(e.dataTransfer?.items || [])].some((it) => it.kind === 'file')) return;
    e.preventDefault();
    stageEl.classList.add('drop-target');
  });
  stageEl.addEventListener('dragleave', (e) => {
    if (!stageEl.contains(e.relatedTarget)) stageEl.classList.remove('drop-target');
  });
  stageEl.addEventListener('drop', async (e) => {
    stageEl.classList.remove('drop-target');
    const f = [...(e.dataTransfer?.files || [])].find((x) => /^image\//.test(x.type));
    if (!f) return;
    e.preventDefault();
    if (await addImageFile(store, f)) toast(`Picture added · ${f.name}`);
  });
  // A clock in the text layer: redraw when the minute changes.
  setInterval(() => hasClock(store.state) && requestRender(), 1000);

  // ---- Keyframe editor (opens under the timeline)
  const keysBtn = $('keys-toggle');
  keysBtn.prepend(icon('keys', 14));
  const keyEditor = createKeyEditor({ store, ui, keys, host: $('dock'), before: null, toggleBtn: keysBtn });
  keysBtn.addEventListener('click', () => keyEditor.toggle());
  // ---- Motion bar: keyframe marks and a seconds ruler on the timeline, and a loop-length picker.
  const scrubKeys = $('scrub-keys');
  const ruler = $('scrub-ruler');
  const keyPrev = $('key-prev');
  const keyNext = $('key-next');
  keyPrev.append(icon('keyPrev', 16));
  keyNext.append(icon('keyNext', 16));
  keyPrev.addEventListener('click', () => keys.jump(-1));
  keyNext.addEventListener('click', () => keys.jump(1));
  let rulerKey = '';
  // The ruler's width, kept by a ResizeObserver (-1: not measured yet). Measuring it here, on every
  // change to the design, made the browser lay the whole page out again each time: with the panels'
  // many controls that was a third of the cost of moving a slider.
  let rulerW = -1;
  let scrubKey = null;
  const renderScrubKeys = (s) => {
    const times = keyTimes(s);
    const k = times.join(',');
    if (k !== scrubKey) {
      scrubKey = k;
      scrubKeys.replaceChildren(...times.map((t) => h('span', { style: { left: `${t * 100}%` } })));
      keyPrev.disabled = keyNext.disabled = !times.length;
    }
    renderRuler(s.anim.duration);
  };
  /** Second marks on the timeline: labels as close as the width allows, the loop's end always labelled. */
  function renderRuler(d) {
    if (rulerW < 0) rulerW = ruler.clientWidth;
    const w = rulerW || 400;
    const key = `${d}|${Math.round(w / 20)}`;
    if (rulerKey === key) return;
    rulerKey = key;
    const STEPS = [0.5, 1, 2, 5, 10, 15, 30];
    const label = STEPS.find((v) => (v / d) * w >= 48) || 60;
    const minor = STEPS.slice().reverse().find((v) => v < label && (v / d) * w >= 9 && Math.abs(label / v - Math.round(label / v)) < 1e-6) || label;
    const ticks = [];
    const n = Math.floor(d / minor + 1e-6);
    for (let i = 0; i <= n; i++) {
      const t = i * minor;
      const major = Math.abs(t / label - Math.round(t / label)) < 1e-6;
      // A label too close to the end mark would run into it.
      const room = ((d - t) / d) * w >= 54;
      ticks.push(h('span', { class: `tick${major ? ' major' : ''}`, style: { left: `${(t / d) * 100}%` } }, major && room ? `${Number(t.toFixed(1))}s` : ''));
    }
    ticks.push(h('span', { class: 'tick major end', style: { left: '100%' } }, `${Number(d.toFixed(1))}s`));
    ruler.replaceChildren(...ticks);
  }
  new ResizeObserver((entries) => {
    rulerW = entries[0].contentRect.width;
    renderRuler(store.state.anim.duration);
  }).observe(ruler);
  // Click or drag on the ruler to move the playhead.
  ruler.addEventListener('pointerdown', (e) => {
    e.preventDefault();
    ruler.setPointerCapture(e.pointerId);
    const at = (ev) => {
      const r = ruler.getBoundingClientRect();
      ui.seek?.(Math.min(1, Math.max(0, (ev.clientX - r.left) / r.width)));
    };
    at(e);
    const up = () => {
      ruler.removeEventListener('pointermove', at);
      ruler.removeEventListener('pointerup', up);
    };
    ruler.addEventListener('pointermove', at);
    ruler.addEventListener('pointerup', up);
  });
  const loopSel = $('loop-len');
  const LOOPS = [3, 4, 5, 6, 8, 10, 12, 15, 20, 24, 30, 45, 60];
  const syncLoopSel = (d) => {
    const list = LOOPS.includes(d) ? LOOPS : [...LOOPS, d].sort((a, b) => a - b);
    const key = list.join(',');
    if (loopSel.dataset.key !== key) {
      loopSel.dataset.key = key;
      loopSel.replaceChildren(...list.map((v) => h('option', { value: String(v) }, `${Number(v.toFixed(1))} s`)));
    }
    loopSel.value = String(d);
  };
  loopSel.addEventListener('change', () => {
    const v = parseFloat(loopSel.value);
    if (v > 0) store.set('anim.duration', v);
  });

  // ---- Export dialog
  let exporting = false;
  const exportDialog = createExportDialog({
    store,
    pro,
    account,
    getLoopT: () => ui.loopT,
    onSwitchToMotion: () => setOutput('motion'),
    setBusy: (on) => {
      exporting = on;
    },
  });

  // ---- Timeline
  let playing = true;
  let time = 0;
  // Loops played since playback started: keyframes that don't end where they start play backward
  // on every other loop, like the exports. Pausing, scrubbing or editing starts over going forward.
  ui.loopPass = 0;
  let shownPos = '';
  const playBtn = $('play');
  const scrub = $('scrub');
  const playhead = createPlayhead(scrub);
  const timeLabel = $('time');
  const setPlaying = (v) => {
    playing = v;
    if (!v) ui.loopPass = 0;
    playBtn.innerHTML = '';
    playBtn.append(icon(playing ? 'pause' : 'play', 16));
    playBtn.title = playing ? 'Pause (Space)' : 'Play (Space)';
    playBtn.setAttribute('aria-label', playBtn.title);
    ui.emit('playing', playing);
    requestRender();
  };
  setPlaying(!window.matchMedia('(prefers-reduced-motion: reduce)').matches);
  playBtn.addEventListener('click', () => setPlaying(!playing));
  const toStart = () => {
    ui.loopPass = 0;
    time = 0;
    requestRender();
  };
  $('to-start').append(icon('toStart', 16));
  $('to-start').addEventListener('click', toStart);

  // Still / Motion output switch.
  const outputBtns = [
    { value: 'still', label: 'Still', icon: 'still', title: 'Still image: animation off, export pictures' },
    { value: 'motion', label: 'Motion', icon: 'motion', title: 'Motion: animated, export video, GIF or live wallpaper' },
  ].map((o) => {
    const b = h('button', { type: 'button', class: 'seg-btn', title: o.title, 'data-v': o.value, onclick: () => setOutput(o.value) }, icon(o.icon, 14), h('span', { class: 'label' }, o.label));
    return b;
  });
  $('output').append(...outputBtns);
  function setOutput(v) {
    if (store.state.output === v) return;
    store.set('output', v);
    setPlaying(v === 'motion');
  }
  function syncOutput(s) {
    keysBtn.hidden = s.output === 'still' && !s.tracks.length;
    syncLoopSel(s.anim.duration);
    outputBtns.forEach((b) => b.classList.toggle('active', b.dataset.v === s.output));
    // (Only when it changes: the page's rules look at it, so writing it restyles the whole page, and
    // this runs for every step a slider moves.)
    if (document.body.dataset.output !== s.output) document.body.dataset.output = s.output;
    document.body.classList.toggle('pro-content', proContent(s).length > 0);
    const tip = s.output === 'still' ? 'Choose the moment of the still image' : 'Timeline';
    if (scrub.title !== tip) scrub.title = tip;
    if (s.output === 'still' && playing) setPlaying(false);
  }
  scrub.addEventListener('input', () => {
    ui.loopPass = 0;
    time = parseFloat(scrub.value) * store.state.anim.duration;
    requestRender();
  });
  scrub.addEventListener('pointerdown', () => setPlaying(false));
  ui.seek = (loopT) => {
    setPlaying(false);
    time = Math.min(0.99999, Math.max(0, loopT)) * store.state.anim.duration;
    // Update right away so an edit straight after seeking keys the new time.
    ui.loopT = time / store.state.anim.duration;
    panels.sync(store.view());
    keyEditor.sync();
    requestRender();
  };
  // Changing an animated setting (or tapping its ◆) while the preview plays stops on the moment
  // shown, the way the pause button does: the key lands there, not wherever the playhead has moved
  // on to (or the mirrored moment of a loop playing backward), and the panels stop showing other
  // moments while a color is being picked.
  ui.hold = () => {
    if (!playing) return;
    setPlaying(false);
    time = ui.loopT * store.state.anim.duration;
  };

  const handlesBtn = $('handles');
  handlesBtn.append(icon('target', 16));
  const syncHandlesBtn = () => handlesBtn.classList.toggle('active', stage.handlesVisible);
  handlesBtn.addEventListener('click', () => {
    stage.handlesVisible = !stage.handlesVisible;
    syncHandlesBtn();
    requestRender();
  });
  syncHandlesBtn();

  const fsBtn = $('fullscreen');
  fsBtn.append(icon('expand', 16));
  // iPhone can't show a page's own element fullscreen (only videos), so there the preview fills the
  // window over everything instead, with a button to close it (as does Escape or F).
  const fsElement = () => document.fullscreenElement || document.webkitFullscreenElement;
  const fsExit = h('button', { type: 'button', class: 'fs-exit', title: 'Close (Esc)', 'aria-label': 'Close fullscreen' }, icon('close', 18));
  const setWindowFull = (on) => {
    document.body.classList.toggle('window-full', on);
    ui.fullscreen = on;
    requestRender();
  };
  const toggleFullscreen = () => {
    const el = $('frame');
    if (document.body.classList.contains('window-full')) return setWindowFull(false);
    if (fsElement()) return (document.exitFullscreen || document.webkitExitFullscreen).call(document);
    const req = el.requestFullscreen || el.webkitRequestFullscreen;
    if (!req) return setWindowFull(true);
    Promise.resolve(req.call(el)).catch(() => setWindowFull(true));
  };
  fsExit.addEventListener('click', (e) => {
    e.stopPropagation();
    setWindowFull(false);
  });
  $('frame').append(fsExit);
  fsBtn.addEventListener('click', toggleFullscreen);
  // Free users see the "Made with Hueloop" mark in fullscreen when the design uses Pro content (as on
  // its free exports), and can't save the preview with a right-click: exports are where the
  // full-quality files come from.
  $('frame').append(h('div', { class: 'fs-mark', 'aria-hidden': 'true' }, h('span', { class: 'fs-mark-ring' }), 'Made with Hueloop'));
  view.addEventListener('contextmenu', (e) => {
    if (!pro.isPro()) e.preventDefault();
  });
  const onFullscreen = () => {
    ui.fullscreen = !!fsElement() || document.body.classList.contains('window-full');
    requestRender();
  };
  document.addEventListener('fullscreenchange', onFullscreen);
  document.addEventListener('webkitfullscreenchange', onFullscreen);

  // ---- Top bar
  const undoBtn = $('undo');
  const redoBtn = $('redo');
  undoBtn.append(icon('undo', 16));
  redoBtn.append(icon('redo', 16));
  undoBtn.addEventListener('click', () => store.undo());
  redoBtn.addEventListener('click', () => store.redo());
  $('shuffle').prepend(icon('film', 16));
  let cycleAt = -1;
  const nextPalette = () => {
    const cur = CYCLE.findIndex((p) => p.id === store.state.palette);
    if (cur >= 0) cycleAt = cur;
    let i;
    do {
      i = Math.floor(Math.random() * CYCLE.length);
    } while (CYCLE.length > 1 && i === cycleAt);
    cycleAt = i;
    const p = CYCLE[i];
    store.keys.applyMany((s) => applyPalette(s, p), { path: 'gradient.stops' });
    toast(`Palette · ${p.name}`);
  };
  $('shuffle').addEventListener('click', nextPalette);

  const deviceBtn = $('device');
  deviceBtn.prepend(icon('phone', 14));
  ui.device = createDevicePreview({ store, frame: $('frame'), button: deviceBtn });
  $('labels').prepend(icon('tag', 14));
  $('contrast').prepend(icon('contrast', 14));
  ui.colorCheck = createColorCheck({ store, ui, frame: $('frame'), labelsBtn: $('labels'), contrastBtn: $('contrast') });

  const curvesBtn = $('curves-toggle');
  curvesBtn.prepend(icon('curve', 14));
  const setCurvesOnCanvas = (v) => {
    curveOverlay.active = v;
    curvesBtn.classList.toggle('active', curveOverlay.active);
    curvesBtn.setAttribute('aria-pressed', String(curveOverlay.active));
  };
  curvesBtn.addEventListener('click', () => setCurvesOnCanvas(!curveOverlay.active));
  $('surprise').prepend(icon('sparkles', 16));
  $('surprise').addEventListener('click', surprise);
  $('share').prepend(icon('share', 16));
  $('share').addEventListener('click', () => exportDialog.copyLink());
  // Send to After Effects / Premiere Pro: shown when the studio was opened from the Hueloop panel in
  // one of them (and from then on in this browser), named for that app, or for both once it was
  // opened from each. The design goes to the panel signed in to the same account (in either app),
  // which opens it in a second or two (js/plugin/app.js).
  const sendAe = $('send-ae');
  const AE_KEY = 'hueloop:ae:studio';
  const opened = new URLSearchParams(location.search).get('from');
  let sentFrom = '';
  try {
    const was = { 1: 'ae', ae: 'ae', ppro: 'ppro', both: 'both' }[localStorage.getItem(AE_KEY)] || '';
    sentFrom = opened === 'ae' || opened === 'ppro' ? (was && was !== opened ? 'both' : opened) : was;
    if (sentFrom) localStorage.setItem(AE_KEY, sentFrom);
  } catch {
    sentFrom = opened === 'ae' || opened === 'ppro' ? opened : '';
  }
  // Opened from one of them this time: that one first in the words.
  const appName = { ae: 'After Effects', ppro: 'Premiere Pro', both: opened === 'ppro' ? 'Premiere Pro or After Effects' : 'After Effects or Premiere Pro' }[sentFrom] || 'After Effects';
  sendAe.querySelector('.label').textContent = { ae: 'Send to AE', ppro: 'Send to Premiere', both: 'Send to Pr / Ae' }[sentFrom] || 'Send to AE';
  sendAe.querySelector('.short').textContent = { ae: 'Ae', ppro: 'Pr', both: 'Pr/Ae' }[sentFrom] || 'Ae';
  sendAe.title = `Send this design to the Hueloop panel in ${appName} (signed in with the same email). A still goes in as a still image, a design in motion as a video loop.`;
  sendAe.hidden = !sentFrom;
  sendAe.closest('.top-actions')?.classList.toggle('with-send', !!sentFrom);
  sendAe.prepend(icon('send', 16));
  sendAe.addEventListener('click', async () => {
    await account.ready;
    if (!account.enabled) return toast(`Sending to ${appName} needs Hueloop accounts, which aren’t on yet.`, { error: true });
    if (!account.signedIn && !(await account.requestSignIn(`Sign in with the same email as in the ${appName} panel, and your design goes straight to it.`))) return;
    sendAe.disabled = true;
    try {
      await account.sendTo('ae', { name: store.state.name || 'Hueloop', data: await encodeShare(store.state) });
      toast(`Sent. It opens in the Hueloop panel in ${appName} in a second or two.`, { ms: 5000 });
    } catch (e) {
      toast(e.message || 'Couldn’t send it.', { error: true });
    } finally {
      sendAe.disabled = false;
    }
  });
  // Top-bar Pro button: "Go Pro" for free users, a Pro badge once a license is active.
  const proBtn = $('pro');
  proBtn.prepend(icon('sparkles', 16));
  proBtn.addEventListener('click', () => pro.upgrade());
  const syncPro = () => {
    const on = pro.isPro();
    proBtn.classList.toggle('active', on);
    proBtn.querySelector('.label').textContent = on ? 'Pro' : 'Go Pro';
    proBtn.title = on ? 'Hueloop Pro · manage your membership' : 'Upgrade to Hueloop Pro';
    document.body.classList.toggle('is-pro', on);
  };
  pro.onChange(syncPro);
  syncPro();
  // Links from the home page, posts and emails: ?preset=<id> opens a preset (Undo brings your own
  // design back) and ?motion plays it, ?upgrade opens the Pro dialog, ?login the sign-in window.
  const params = new URLSearchParams(location.search);
  // Old links: renamed presets, and the Winter frost group (removed) opens Polar Sea.
  const RENAMED = { 'navy-channel': 'navy-wells', 'bronze-channel': 'copper-wells', 'obsidian-coil': 'silver-wells', 'graphite-arcs': 'graphite-slabs', 'midnight-ripple': 'midnight-steps', 'titanium-waves': 'titanium-arches', 'desert-titanium': 'desert-slabs', 'midnight-slabs': 'midnight-steps', 'titanium-slabs': 'titanium-arches', 'liquid-gold': 'liquid-ember', 'ultramarine-flow': 'liquid-aurora', 'halo-horizon': 'ember-crest', 'glow-ring': 'violet-crest', afterimage: 'crimson-haze', 'sea-mist': 'pearl-mist', 'sea-glimmer': 'pearl-mist', 'pearl-glimmer': 'pearl-mist', 'silver-tide': 'shore-haze', 'foam-lines': 'shore-haze', 'glass-tide': 'shore-haze', 'dawn-sea': 'shore-haze', 'wind-drift': 'sea-veil', 'wind-lines': 'sea-veil', 'teal-depths': 'sea-veil', 'storm-sea': 'opal-tide', 'analog-sun-print': 'analog-cyanotype', 'dither-copper-pulse': 'dither-copper-dots', 'dither-mint-signal': 'dither-ink-ripples', ...Object.fromEntries(['hoarfrost', 'silver-mist', 'polar-night', 'icicle', 'nordic-dawn', 'first-snow', 'frozen-lake', 'moonlit-snow'].map((id) => [id, 'polar-sea'])) };
  // ?c=<id>: a community preset (from its page on /community), on the canvas with its creator's bar.
  if (/^[a-f0-9]{12}$/.test(params.get('c') || '')) {
    community.openPreset(params.get('c'), { fromLink: true }).then((ok) => {
      if (ok) setLeftView('community');
    });
  }
  // ?community opens the Community view, and ?community=publish the Publish window (from /community).
  if (params.has('community')) {
    setLeftView('community', true);
    if (params.get('community') === 'publish') account.ready.then(() => setTimeout(() => publishDialog.open(), 400));
    if (params.get('community') === 'profile') account.ready.then(() => setTimeout(() => publishDialog.editProfile(), 400));
  }
  // ?collection=<id> opens the presets on that collection (the pop-up card on the home page).
  if (PRESET_CATEGORIES.some((c) => c.id === params.get('collection'))) {
    setLeftView('presets', true);
    presetBrowser.setFilter(params.get('collection'));
    // and puts its first free preset on the canvas (unless the link names one).
    const first = !params.get('preset') && SCENE_PRESETS.find((p) => p.tags?.includes(params.get('collection')) && !p.pro && p.added);
    if (first) applyPreset(first);
  }
  // The pop-up card: the holiday drop, a Pro deal for those who tried Pro looks (js/ui/nudge.js).
  createNudge({
    where: 'studio',
    isPro: () => pro.isPro(),
    open: {
      newyear: () => {
        setLeftView('presets', true);
        presetBrowser.setFilter('newyear');
      },
      trend: () => {
        setLeftView('presets', true);
        presetBrowser.setFilter('coast');
      },
      holiday: () => {
        setLeftView('presets', true);
        presetBrowser.setFilter('holiday');
      },
      deal: () => pro.upgrade(),
    },
  });
  const wanted = params.get('preset');
  const linked = SCENE_PRESETS.find((p) => p.id === (RENAMED[wanted] || wanted));
  if (linked) {
    applyPreset(linked);
    if (params.has('motion')) setOutput('motion');
  }
  // ?size=<id> sets the canvas (story, iphone…), and ?export=<tab> opens Export on that tab (video,
  // image, post): a phone's "Get it for your phone" lands ready to download.
  const sized = ALL_SIZES.find((z) => z.id === params.get('size'));
  if (sized) {
    store.update((s) => {
      s.canvas.preset = sized.id;
      s.canvas.width = sized.w;
      s.canvas.height = sized.h;
    }, { path: 'canvas' });
  }
  const exportTab = ['video', 'image', 'post'].find((t) => t === params.get('export'));
  if (exportTab) setTimeout(() => exportDialog.open(exportTab), 700);
  if (params.get('from')) track(`studio_from_${params.get('from').replace(/[^a-z0-9]/g, '').slice(0, 20)}`, { once: true });
  // A short link whose code isn't known (functions/d/[code].js).
  if (params.get('link') === 'gone') setTimeout(() => toast('That share link doesn’t open a design. Ask for a new one, or start from a preset.', { ms: 6000 }), 600);
  if (params.has('upgrade')) setTimeout(() => pro.upgrade(), 400);
  if (params.has('login')) {
    account.ready.then(() => account.enabled && !account.signedIn && account.requestSignIn());
  }
  if (['preset', 'motion', 'login', 'size', 'export', 'link', 'c', 'community', 'collection'].some((k) => params.has(k))) {
    ['preset', 'motion', 'login', 'size', 'export', 'link', 'c', 'community', 'collection'].forEach((k) => params.delete(k));
    history.replaceState(null, '', `${location.pathname}${params.toString() ? `?${params}` : ''}${location.hash}`);
  }
  // ---- Layouts: this design behind posts, stories and carousels with your photos and text.
  $('to-edit')?.prepend(icon('image', 16));
  $('to-layouts').prepend(icon('layout', 16));
  $('to-layouts').append(icon('chevron', 12));
  $('to-layouts').addEventListener('click', (e) => layoutsWidget.openPop(e.currentTarget));
  if (layoutEdit) {
    const back = (done) => {
      try {
        if (done) localStorage.setItem(LAYOUT_DONE, JSON.stringify({ doc: layoutEdit.doc, target: layoutEdit.target, state: store.state }));
        localStorage.removeItem(LAYOUT_EDIT);
      } catch {
        /* storage unavailable */
      }
      location.href = '/layouts';
    };
    document.body.classList.add('layout-edit');
    $('stage').append(h('div', { class: 'layout-edit-bar glass' },
      icon('layout', 16),
      h('span', null, 'Editing the background of ', h('b', null, `“${layoutEdit.name || 'your layout'}”`)),
      h('button', { type: 'button', class: 'btn small', onclick: () => back(false) }, 'Cancel'),
      h('button', { type: 'button', class: 'btn small primary', onclick: () => back(true) }, icon('check', 14), 'Use in layout')));
  }
  $('post').prepend(icon('send', 16));
  $('post').addEventListener('click', () => exportDialog.open('post'));
  $('export').prepend(icon('download', 16));
  $('export').addEventListener('click', () => exportDialog.open(store.state.output === 'still' ? 'image' : null));
  // Contact us: an idea, a bug report or a question, from the bottom of the rail.
  const feedback = createFeedback({
    app: 'studio',
    account,
    context: () => `${store.state.name || 'Untitled'}${store.state.preset ? ` (preset ${store.state.preset})` : ''}, ${store.state.output === 'still' ? 'still' : 'motion'}, ${store.state.canvas?.width || '?'} × ${store.state.canvas?.height || '?'}`,
  });
  ui.feedback = feedback;
  // Phones: a big preview with a row of tools at the bottom (the full panels stay one tap away).
  ui.phone = createPhoneStudio({
    store, ui, applyPreset, presetState: (p) => presetState(p),
    aiCreate: () => aiCreate().el,
    isPlaying: () => playing, setPlaying, setOutput,
    openLayouts: (btn) => layoutsWidget.openPop(btn),
    startTour: () => tour.start(),
    publish: () => publishDialog.open(),
    profile: () => publishDialog.editProfile(),
  });
  // First visit: a small card next to the presets offers a quick tour (Take the tour runs it again).
  const section = (id) => () => document.querySelector(`.section[data-id="${id}"]`);
  const tour = createTour({
    desktopSteps: () => [
      {
        target: () => $('panel-left'), prepare: async () => setLeftView('presets', true),
        title: 'Start from a preset',
        text: 'Hundreds of backgrounds to start from. Search, browse the groups, or tap the heart to keep favorites at the top. Click one to open it.',
      },
      {
        target: section('colors'), prepare: async () => ui.openSection('colors'),
        title: 'Colors',
        text: 'Change any color, pick a ready-made color look, or drop a photo to take its colors. Remix gives you a fresh variation in one click.',
      },
      {
        target: () => $('panel-right'), prepare: async () => ui.revealPanel('right'),
        title: 'Effects',
        text: 'Everything else lives here: glow, grain, glass, warp, light and more. The chips at the top jump straight to a section.',
      },
      {
        target: section('texture'), prepare: async () => ui.openSection('texture'),
        title: 'Texture',
        text: 'Lay paper, film, dust or canvas over your design, and set how strong it is.',
      },
      {
        target: () => $('dock'),
        title: 'Keyframes',
        text: 'Every setting can move. Press ◆ next to a setting to add a keyframe, move the playhead along this timeline, change the value, and it animates between them.',
      },
      {
        target: () => $('export'),
        title: 'Export',
        text: 'Save it as a video, a GIF, a picture up to 8K, a live wallpaper or code. Have fun!',
      },
    ],
    phoneSteps: () => [
      {
        target: () => document.querySelector('.ph-sheet'), prepare: async () => ui.phone.open('presets'),
        title: 'Start from a preset',
        text: 'Swipe through hundreds of backgrounds, or search. Tap one to open it.',
      },
      {
        target: () => document.querySelector('.ph-sheet'), prepare: async () => ui.phone.open('colors'),
        title: 'Colors',
        text: 'Pick a color look, go back to the Original, or tap Remix for a fresh variation.',
      },
      {
        target: () => document.querySelector('.ph-sheet'), prepare: async () => ui.phone.open('effects'),
        title: 'Effects',
        text: 'Tap an effect, then drag the slider. A dot shows the ones that are on.',
      },
      {
        target: () => document.querySelector('.ph-sheet'), prepare: async () => ui.phone.open('texture'),
        title: 'Texture',
        text: 'Lay paper, film, dust or canvas over your design.',
      },
      {
        target: () => document.querySelector('.ph-time'), prepare: async () => ui.phone.open('effects'),
        title: 'Keyframes',
        text: 'Tap ◆ next to a slider to add a keyframe, drag along this timeline, change the value, and it animates.',
      },
      {
        target: () => document.querySelector('.ph-export'), prepare: async () => ui.phone.open(null),
        title: 'Export',
        text: 'Save it as a video, a picture or a wallpaper. Everything else is under ⋯. Have fun!',
      },
    ],
    onEnd: (skipped) => {
      if (ui.phone?.active) ui.phone.open(null);
      else setLeftView('presets', true);
      if (skipped) toast(`You can take the tour any time: ${ui.phone?.active ? 'Take the tour, under ⋯' : 'the bulb in the left rail'}`);
    },
  });
  ui.tour = tour;
  setTimeout(() => tour.maybeInvite(), 2500);
  $('tour').append(icon('bulb', 17));
  $('tour').addEventListener('click', () => tour.start());
  // Hueloop as an app: phones are offered it once in a while.
  offerBanner();
  $('contact').prepend(icon('comment', 20));
  $('contact').addEventListener('click', () => feedback.open());
  // Dark or light: in the rail (and in What's New on phones, which have no rail).
  $('help').before(themeButton({ className: 'rail-btn rail-mini' }));
  $('help').append(icon('keyboard', 17));
  $('help').addEventListener('click', () => toggleHelp());

  // ---- What's new: release notes with a "Try it" for each change
  $('whatsnew').prepend(icon('sparkles', 19));
  $('whatsnew-m').append(icon('sparkles', 17));
  const presetById = (id) => SCENE_PRESETS.find((p) => p.id === id);
  const whatsNew = createWhatsNewLater({
    buttons: [$('whatsnew'), $('whatsnew-m')],
    onContact: () => ui.feedback?.open(),
    theme: themePicker(),
    name: (id) => presetById(id)?.name || id,
    thumb: (id) => {
      const p = presetById(id);
      if (!p) return '';
      return staticThumb(p) || renderThumbnailAsync(presetState(p), 192, 120).catch(() => '');
    },
    run: (a) => {
      if (a.type === 'preset' && presetById(a.id)) {
        applyPreset(presetById(a.id));
      } else if (a.type === 'filter') {
        setLeftView('presets', true);
        presetBrowser.setFilter(a.id);
      } else if (a.type === 'tool') {
        if (a.id === 'layouts') setLeftView('layouts', true);
        if (a.id === 'contact') ui.feedback?.open();
        if (a.id === 'labels' && !ui.colorCheck.labels) ui.colorCheck.setLabels(true);
        if (a.id === 'contrast' && !ui.colorCheck.contrast) ui.colorCheck.setContrast(true);
      } else if (a.type === 'section') {
        ui.openSection?.(a.id);
        if (a.add) ui.addElement?.(a.add);
      } else if (a.type === 'palettes') {
        ui.openSection?.('colors');
        ui.setPaletteGroup?.(a.group);
      } else if (a.type === 'export') {
        exportDialog.open(a.tab);
      } else if (a.type === 'link') {
        // Another site (the Figma Community) opens in a new tab; Hueloop's own pages here.
        if (/^https?:/.test(a.href)) window.open(a.href, '_blank', 'noopener');
        else location.href = a.href;
      }
    },
  }, new Promise((r) => setTimeout(() => (window.requestIdleCallback ? requestIdleCallback(r, { timeout: 4000 }) : r()), 5000)));

  const nameEl = $('doc-name');
  // Where you are: Hueloop / the preset's group (a button: every preset of it) / the name.
  const crumbs = createCrumbs({
    nameEl,
    presets: SCENE_PRESETS,
    categories: PRESET_CATEGORIES,
    thumb: (p) => staticThumb(p),
    isPro: () => pro.isPro(),
    onPick: (p) => pickPreset(p),
    onSeeAll: (id) => {
      setLeftView('presets', true);
      presetBrowser.setFilter(id);
    },
  });
  nameEl.addEventListener('change', () => store.set('name', nameEl.value.trim() || 'Untitled'));
  nameEl.addEventListener('keydown', (e) => e.key === 'Enter' && nameEl.blur());

  // ---- Help / shortcuts
  const helpEl = $('help-modal');
  const toggleHelp = (force) => {
    const show = force ?? helpEl.hidden;
    helpEl.hidden = !show;
  };
  helpEl.addEventListener('pointerdown', (e) => e.target === helpEl && toggleHelp(false));
  helpEl.querySelector('.icon-btn')?.addEventListener('click', () => toggleHelp(false));

  // ---- State changes
  let lastBakeKey = '';
  let saveTimer = null;
  store.subscribe((s, info) => {
    const p = info.path;
    if (leftView === 'layouts' && !document.body.classList.contains('left-collapsed')) layoutsWidget.panelShown(900);
    // An edit keys the timeline going forward, so show it going forward too.
    ui.loopPass = 0;
    // Outside Curves mode a curve only acts through its Bend: switch it on at the first edit.
    if ((p === 'shape.curveX' || p === 'shape.curveY') && s.shape.mode !== 'curves') {
      const k = p === 'shape.curveX' ? 'bendX' : 'bendY';
      if (!(s.shape[k] > 0)) {
        s.shape[k] = 0.5;
        toast(`The ${k === 'bendX' ? 'X' : 'Y'} curve now bends this design. Adjust its “Bend” in Curves.`, { ms: 3800 });
      }
    }
    if (p === '*' || p === 'tracks' || p.startsWith('gradient') || p.startsWith('shape.curve') || p.startsWith('shape.tone')) {
      const v = store.view();
      const key = JSON.stringify([v.gradient, v.shape.curveX, v.shape.curveY, v.shape.tone, v.shape.curveSmooth]);
      if (key !== lastBakeKey) {
        lastBakeKey = key;
        luts = bakeLuts(v);
      }
    }
    if (p === '*' || p.startsWith('canvas')) stage.layout();
    if (time > s.anim.duration) time %= s.anim.duration;
    panels.sync(store.view());
    keyEditor.sync();
    renderScrubKeys(s);
    syncOutput(s);
    presetBrowser.sync(s);
    crumbs.sync(s);
    curveOverlay.draw();
    setOff(undoBtn, !store.canUndo);
    setOff(redoBtn, !store.canRedo);
    if (document.activeElement !== nameEl && nameEl.value !== s.name) nameEl.value = s.name;
    requestRender();
    clearTimeout(saveTimer);
    // Editing a layout's background leaves your own studio design where it was.
    if (layoutEdit) return;
    saveTimer = setTimeout(() => {
      try {
        localStorage.setItem(AUTOSAVE_KEY, JSON.stringify(store.state));
      } catch {
        /* storage full or unavailable */
      }
    }, 600);
  });
  lastBakeKey = JSON.stringify([store.view().gradient, store.view().shape.curveX, store.view().shape.curveY, store.view().shape.tone, store.view().shape.curveSmooth]);

  // ---- Keyboard
  // Space plays even when a button was just clicked (it never presses that button again).
  spacePlays(() => {
    if (exportDialog.isOpen || document.querySelector('.modal-backdrop:not([hidden])')) return;
    if (store.state.output === 'still') setOutput('motion');
    else setPlaying(!playing);
  });
  document.addEventListener('keydown', (e) => {
    const t = e.target;
    const typing = t instanceof HTMLInputElement && !['range', 'checkbox', 'button', 'color'].includes(t.type) || t instanceof HTMLTextAreaElement || t instanceof HTMLSelectElement;
    const mod = e.metaKey || e.ctrlKey;
    if (mod && !e.altKey && e.key.toLowerCase() === 's') {
      e.preventDefault();
      if (!exportDialog.isOpen && !document.querySelector('.modal-backdrop:not([hidden])')) designsUi.quickSave();
      return;
    }
    if (mod && e.key.toLowerCase() === 'z') {
      if (typing) return;
      e.preventDefault();
      if (e.shiftKey) store.redo();
      else store.undo();
      return;
    }
    if (mod && e.key.toLowerCase() === 'y') {
      if (typing) return;
      e.preventDefault();
      store.redo();
      return;
    }
    if (mod && e.shiftKey && !e.altKey && e.key.toLowerCase() === 'c') {
      if (typing || document.querySelector('.modal-backdrop:not([hidden])')) return;
      e.preventDefault();
      exportDialog.copyImage();
      return;
    }
    if (typing || mod || e.altKey || exportDialog.isOpen) return;
    // Another window (Pro, sign-in) is open: keys stay with it. The shortcuts list closes with ? or Esc.
    if ([...document.querySelectorAll('.modal-backdrop:not([hidden])')].some((m) => m !== helpEl)) return;
    if (!helpEl.hidden && e.key !== '?' && e.key !== 'Escape') return;
    switch (e.key) {
      case ' ':
        e.preventDefault();
        if (store.state.output === 'still') setOutput('motion');
        else setPlaying(!playing);
        break;
      case 'r':
        nextPalette();
        break;
      case 'c':
      case 'C':
        setCurvesOnCanvas(!curveOverlay.active);
        break;
      case 'R':
        surprise();
        break;
      case 'e':
      case 'E':
        exportDialog.open(store.state.output === 'still' ? 'image' : null);
        break;
      case 'p':
      case 'P':
        exportDialog.open('post');
        break;
      case 'f':
      case 'F':
        toggleFullscreen();
        break;
      case 'h':
      case 'H':
        handlesBtn.click();
        break;
      case 'k':
      case 'K':
        keyEditor.toggle();
        break;
      case '[':
        keys.jump(-1);
        break;
      case 'Home':
        e.preventDefault();
        toStart();
        break;
      case ']':
        keys.jump(1);
        break;
      case 'Delete':
      case 'Backspace':
        ui.removeSelectedStop?.();
        break;
      case '?':
        toggleHelp();
        break;
      case 'n':
      case 'N':
        whatsNew.open();
        break;
      case '/':
        e.preventDefault();
        setLeftView('presets', true);
        presetBrowser.focusSearch();
        break;
      case '\\':
        setCollapsed(!document.body.classList.contains('left-collapsed'));
        break;
      case 'Escape':
        if (document.body.classList.contains('window-full')) toggleFullscreen();
        toggleHelp(false);
        if (ui.drawMode) ui.setDrawMode?.(false);
        break;
      case 'ArrowRight':
      case 'ArrowLeft': {
        if (t instanceof HTMLInputElement) return;
        setPlaying(false);
        const step = (e.shiftKey ? 1 : 1 / 30) * (e.key === 'ArrowRight' ? 1 : -1);
        const d = store.state.anim.duration;
        time = (((time + step) % d) + d) % d;
        requestRender();
        break;
      }
      default:
    }
  });

  // ---- Render loop with adaptive preview resolution
  // While a design plays, the preview gives up some resolution only when its frames really come
  // late: later than the display's own pace, learned from the quickest frames seen. A laptop saving
  // power may hold every page to 30 frames a second, and that says nothing about the design being
  // slow, so it no longer blurs the preview. Paused or still, the preview is always drawn at full
  // resolution. Frames are measured about every half second (not every 30 frames, which on a slow
  // machine meant seconds of stutter before anything changed), the slowest frame of each measure
  // (a hitch: a shader being built, the tab coming back) isn't counted, and a new preset starts from a little above the
  // last one's resolution instead of from full: on a computer that needed a smaller preview, every
  // preset opened at full size used to stutter until it was measured again.
  const QUALITY_MIN = 0.4;
  let quality = 1;
  let pace = 0; // the display's frame interval (seconds), 0 until measured
  let lastPanelSync = 0;
  let last = performance.now();
  let acc = 0;
  let frames = 0;
  let fastest = 1;
  let slowest = 0;
  // After a drop it waits before trying more again, and longer each time that didn't last: every
  // change of size sets the renderer's pictures up again, which is a hitch of its own.
  let raiseAt = 0;
  let raiseWait = 8000;
  let raisedAt = -1e9;
  // A panel being scrolled, while the preview already needs all the graphics card has: it gives way.
  let scrolledAt = -1e9;
  for (const ev of ['wheel', 'touchmove']) document.addEventListener(ev, (e) => !e.target.closest?.('#stage') && (scrolledAt = performance.now()), { capture: true, passive: true });
  const qualityEl = $('quality');

  // Ambient light: a tiny copy of the preview, blurred behind the glass panels. Bright designs
  // glow more softly so text on the panels stays easy to read. The glow drifts toward each new
  // copy instead of jumping to it, so a new palette or preset doesn't flash the whole studio.
  // Everything here is cheap on purpose, because it runs while the preview plays:
  // - the copy comes from the renderer as a tiny image read in the background (grabSmall), never
  //   by drawing the WebGL canvas into a 2D canvas (that reads back the whole full-size frame and
  //   makes the page wait for the GPU);
  // - the blur and the extra color are applied to that 64 × 40 image here, not with CSS filters,
  //   and the panels don't blur what is behind them, so updating the glow only uploads a tiny
  //   picture instead of blurring the whole screen again.
  const ambient = $('ambient');
  const actx = ambient.getContext('2d');
  const AW = ambient.width;
  const AH = ambient.height;
  const target = document.createElement('canvas');
  target.width = AW;
  target.height = AH;
  const tctx = target.getContext('2d', { willReadFrequently: true });
  const glowImg = tctx.createImageData(AW, AH);
  const calm = window.matchMedia('(prefers-reduced-transparency: reduce)');
  const AMBIENT_EASE = 0.5; // seconds: time constant of the drift toward new colors
  const AMBIENT_SAT = 1.6; // extra color, like the frosted glass used to add
  // Gaussian weights for the blur (sigma of about 2.3 of the 64 × 40 pixels, like a 64 px CSS blur).
  const KERNEL = (() => {
    const r = 7;
    const k = Array.from({ length: 2 * r + 1 }, (_, i) => Math.exp(-((i - r) ** 2) / (2 * 2.3 * 2.3)));
    const sum = k.reduce((a, b) => a + b, 0);
    return k.map((v) => v / sum);
  })();
  const blurA = new Float32Array(AW * AH * 3);
  const blurB = new Float32Array(AW * AH * 3);
  /**
   * The tiny frame (w × h, bottom row first) resized to the glow's 64 × 40, blurred and given
   * extra color, into the target canvas. Plain arrays only: reading pixels back from a canvas can
   * make the page wait for the GPU. Returns the design's average brightness (0..1).
   */
  function softenAmbient(src, w, h) {
    for (let y = 0; y < AH; y++) {
      // Bilinear sample, flipping rows (WebGL's rows start at the bottom).
      const fy = Math.min(h - 1, Math.max(0, (1 - (y + 0.5) / AH) * h - 0.5));
      const y0 = Math.floor(fy);
      const y1 = Math.min(h - 1, y0 + 1);
      const ty = fy - y0;
      for (let x = 0; x < AW; x++) {
        const fx = Math.min(w - 1, Math.max(0, ((x + 0.5) / AW) * w - 0.5));
        const x0 = Math.floor(fx);
        const x1 = Math.min(w - 1, x0 + 1);
        const tx = fx - x0;
        const a = (y0 * w + x0) * 4;
        const b = (y0 * w + x1) * 4;
        const c = (y1 * w + x0) * 4;
        const e = (y1 * w + x1) * 4;
        const o = (y * AW + x) * 3;
        for (let ch = 0; ch < 3; ch++) {
          const top = src[a + ch] + (src[b + ch] - src[a + ch]) * tx;
          const bot = src[c + ch] + (src[e + ch] - src[c + ch]) * tx;
          blurA[o + ch] = top + (bot - top) * ty;
        }
      }
    }
    const r = (KERNEL.length - 1) / 2;
    const pass = (src, dst, horizontal) => {
      for (let y = 0; y < AH; y++) {
        for (let x = 0; x < AW; x++) {
          let a = 0;
          let b = 0;
          let c = 0;
          for (let k = -r; k <= r; k++) {
            const xx = horizontal ? Math.min(AW - 1, Math.max(0, x + k)) : x;
            const yy = horizontal ? y : Math.min(AH - 1, Math.max(0, y + k));
            const o = (yy * AW + xx) * 3;
            const w = KERNEL[k + r];
            a += src[o] * w;
            b += src[o + 1] * w;
            c += src[o + 2] * w;
          }
          const o = (y * AW + x) * 3;
          dst[o] = a;
          dst[o + 1] = b;
          dst[o + 2] = c;
        }
      }
    };
    pass(blurA, blurB, true);
    pass(blurB, blurA, false);
    let sum = 0;
    const d = glowImg.data;
    for (let i = 0, j = 0; i < d.length; i += 4, j += 3) {
      const l = 0.2126 * blurA[j] + 0.7152 * blurA[j + 1] + 0.0722 * blurA[j + 2];
      sum += l;
      d[i] = l + (blurA[j] - l) * AMBIENT_SAT;
      d[i + 1] = l + (blurA[j + 1] - l) * AMBIENT_SAT;
      d[i + 2] = l + (blurA[j + 2] - l) * AMBIENT_SAT;
      d[i + 3] = 255;
    }
    tctx.putImageData(glowImg, 0, 0);
    return sum / (AW * AH) / 255;
  }
  let prewarmed = false;
  let ambientAt = -1e9;
  let ambientStale = false;
  let ambientFirst = true;
  let ambientBlendAt = 0;
  let ambientEaseUntil = 0;
  let ambientO = -1;
  /** After a frame is drawn: ask the renderer for a tiny copy (every 100 ms while playing). */
  function paintAmbient(now) {
    if (calm.matches || !actx) return;
    if (now - ambientAt < (playing ? 100 : 50)) {
      ambientStale = true;
      return;
    }
    if (renderer.grabSmall()) {
      ambientAt = now;
      ambientStale = false;
    } else ambientStale = true;
  }
  /** Each animation frame: take the tiny copy once it has arrived, and drift the glow toward it. */
  function tickAmbient(now) {
    if (!actx) return;
    // A copy that had to wait (one was still on its way): the last frame is still there to read.
    if (ambientStale && now - ambientAt >= (playing ? 100 : 50)) paintAmbient(now);
    const px = renderer.pollSmall();
    if (px) {
      const lum = softenAmbient(px.data, px.w, px.h);
      if (ambientFirst) {
        ambientFirst = false;
        actx.drawImage(target, 0, 0);
      }
      if (now > ambientEaseUntil) ambientBlendAt = now;
      ambientEaseUntil = now + AMBIENT_EASE * 5000;
      // Bright designs glow more softly. Only a real change restarts the fade.
      const o = Math.max(0.24, Math.min(0.66, 0.74 - 0.56 * lum));
      if (Math.abs(o - ambientO) >= 0.03) {
        ambientO = o;
        ambient.style.setProperty('--amb-o', o.toFixed(2));
      }
    }
    // Drift toward the latest copy, a little every frame, until it has arrived.
    if (now <= ambientEaseUntil && !ambientFirst) {
      const dt = Math.min(0.1, Math.max(0, (now - ambientBlendAt) / 1000));
      ambientBlendAt = now;
      if (dt > 0) {
        actx.globalAlpha = 1 - Math.exp(-dt / AMBIENT_EASE);
        actx.drawImage(target, 0, 0);
        actx.globalAlpha = 1;
      }
    }
  }

  function frame(now) {
    requestAnimationFrame(frame);
    // On a 120 Hz display every second frame is enough while it plays: that many drawings of a design
    // are twice the work for the graphics card, and scrolling and buttons have to share it. (Displays
    // up to about 100 Hz draw on every frame.)
    const easing = quality < 0.99 && now - scrolledAt < 160;
    if (playing && !exporting && now - last < (easing ? 28 : 9.5)) return;
    // A frame's timestamp can be a little earlier than the clock read at start-up: never step back.
    const dt = Math.min(0.1, Math.max(0, (now - last) / 1000));
    last = now;
    const s = store.state;
    const duration = s.anim.duration;
    if (ui.previewFresh) {
      ui.previewFresh = false;
      quality = Math.min(1, quality * 1.25);
      raiseWait = 8000;
      raiseAt = now + 2000;
      acc = 0;
      frames = 0;
      fastest = 1;
      slowest = 0;
    }
    const live = playing && !exporting && s.output === 'motion';
    if (live) {
      if (time + dt >= duration) ui.loopPass++;
      time = (time + dt) % duration;
      dirty = true;
      if (easing) {
        acc = 0;
        frames = -1;
        fastest = 1;
        slowest = 0;
      } else acc += dt;
      frames++;
      if (!easing) {
        fastest = Math.min(fastest, dt);
        slowest = Math.max(slowest, dt);
      }
      if (frames >= 30 || (frames >= 6 && acc >= 0.45)) {
        // Leaving out the slowest frame: one hitch isn't the design being slow.
        const avg = (acc - slowest) / (frames - 1);
        // The pace follows the quickest frames, and slowly lets go of an old quicker one (a
        // display that has started saving power).
        pace = pace ? Math.min(Math.max(fastest, 1 / 240), pace * 1.04) : Math.max(fastest, 1 / 240);
        if (avg > Math.max(0.0195, pace * 1.3) && quality > QUALITY_MIN) {
          // The work grows with the pixels (quality squared): aim straight for the pace.
          quality = Math.max(QUALITY_MIN, quality * Math.min(0.92, Math.max(0.7, Math.sqrt((pace * 1.2) / avg))));
          if (now - raisedAt < 5000) raiseWait = Math.min(120000, raiseWait * 2);
          raiseAt = now + raiseWait;
        } else if (avg < Math.max(0.0174, pace * 1.06) && quality < 1 && now > raiseAt) {
          quality = Math.min(1, quality * 1.12);
          raisedAt = now;
          raiseAt = now + 1500;
        }
        acc = 0;
        frames = 0;
        fastest = 1;
        slowest = 0;
      }
    }
    tickAmbient(now);
    if (!dirty || document.hidden) return;
    dirty = false;
    const prevT = ui.loopT;
    ui.loopT = time / duration;

    const fit = stage.fit;
    const fsScale = ui.fullscreen ? Math.max(window.screen.width / fit.w, window.screen.height / fit.h) : 1;
    const dpr = Math.min(2, window.devicePixelRatio || 1);
    const q = live ? quality : 1;
    let w = fit.w * fsScale * dpr * q;
    let hgt = fit.h * fsScale * dpr * q;
    const cap = Math.min(2560, renderer.maxSize) / Math.max(w, hgt);
    if (cap < 1) {
      w *= cap;
      hgt *= cap;
    }
    // Never render the preview larger than the real canvas.
    const over = Math.max(w / s.canvas.width, hgt / s.canvas.height);
    if (over > 1) {
      w /= over;
      hgt /= over;
    }
    const size = { width: Math.max(2, Math.round(w)), height: Math.max(2, Math.round(hgt)) };
    const f = prepareFrame(renderer, s, ui.loopT, size.height, ui.loopPass);
    ui.motionT = f.t;
    renderer.render(f.state, f.t, size);
    if (poster) {
      const p = poster;
      poster = null;
      requestAnimationFrame(() => {
        p.classList.add('gone');
        setTimeout(() => p.remove(), 400);
      });
    }
    if (!firstFrame) {
      // The preview is on screen: now the small pictures (color variations, palettes) may start,
      // once the page has a quiet moment.
      firstFrame = true;
      releaseThumbnailsAfter(renderer);
      readyWhenSettled();
    }
    if (!prewarmed) {
      // Build, in the background, the shaders with every feature, so switching to any preset shows
      // at once while its own faster shaders are built (see Renderer.prewarm).
      prewarmed = true;
      // Not on phones (building them there stutters the preview), and on computers only once
      // the page has settled: on a first visit the browser has no built shaders kept yet.
      if (!window.matchMedia('(pointer: coarse)').matches) {
        const go = () => renderer.prewarm();
        setTimeout(() => (window.requestIdleCallback ? requestIdleCallback(go, { timeout: 4000 }) : go()), 6000);
      }
    }
    paintAmbient(now);
    stage.updateHandles(f.state, f.t, live);
    if (curveOverlay.active) curveOverlay.draw();
    keyEditor.tick(ui.loopT);
    // Animated settings: keep the panels showing the values of this moment.
    if (s.tracks.length && prevT !== ui.loopT && (!playing || now - lastPanelSync > 120)) {
      lastPanelSync = now;
      panels.sync(store.view());
    }

    // Only what changed: rewriting the same text or style every frame still restyles the page.
    // (While it plays the browser moves the playhead: see js/ui/playhead.js.)
    playhead.update(live, time, duration);
    const pos = ui.loopT.toFixed(4);
    if (!live && document.activeElement !== scrub && scrub.value !== pos) scrub.value = pos;
    if (!live && pos !== shownPos) {
      shownPos = pos;
      scrub.style.setProperty('--p', `${ui.loopT * 100}%`);
    }
    const tl = s.output === 'still' ? `Frame at ${time.toFixed(1)} s` : `${time.toFixed(1)} s`;
    if (timeLabel.textContent !== tl) timeLabel.textContent = tl;
    const ql = `${s.canvas.width} × ${s.canvas.height}${q < 0.99 ? ` · preview ${Math.round(q * 100)}%` : ''}`;
    if (qualityEl.textContent !== ql) qualityEl.textContent = ql;
  }

  // ---- Go
  panels.sync(store.view());
  keyEditor.sync();
  renderScrubKeys(store.state);
  syncOutput(store.state);
  presetBrowser.sync(store.state);
  stage.layout();
  nameEl.value = store.state.name;
  crumbs.sync(store.state);
  undoBtn.disabled = true;
  redoBtn.disabled = true;
  requestAnimationFrame(frame);
  // The start screen stays until the design's first frame is drawn (readyWhenSettled); never longer
  // than this, whatever happens.
  setTimeout(() => document.body.classList.add('ready'), 12000);
  if (from === 'layout') toast('Change anything, then press “Use in layout” to take it back', { ms: 5000 });
  else if (from === 'link') toast('Loaded shared design');
  else if (from === 'autosave') toast('Restored your last session');

  // Expose for debugging and automated checks, on a local copy only (not on the live site).
  if (['localhost', '127.0.0.1'].includes(location.hostname)) window.backdrop = { store, renderer, ui, defaultState, setPlaying, PALETTES, curveOverlay, keys, keyEditor, seek: (t) => { time = t; requestRender(); } };
}

main().catch((e) => {
  // Never leave the page hidden behind its start screen.
  document.body.classList.add('ready');
  releaseThumbnails();
  throw e;
});
