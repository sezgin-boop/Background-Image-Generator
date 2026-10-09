// The Studio on phones: the preview fills the screen, a slim bar on top (back, Layouts, undo, redo,
// more, Export), a timeline under the preview (play, the moment shown, keyframes) and a row of tools
// at the bottom, each an icon with its name, like a photo editor. A tool opens a small sheet above
// the row: presets to swipe through, color looks, or a row of adjustments where tapping one shows a
// single slider with its keyframe button. "All settings" opens the full panels.

import { h, icon, toast } from './dom.js';
import { SCENE_PRESETS, PRESET_CATEGORIES, ALL_SIZES } from '../presets.js';
import { staticThumb } from '../preset-thumbs.js';
import { numberControls } from '../design-controls.js';
import { remix } from '../remix.js';
import { PALETTES, PALETTE_GROUPS, applyPalette, paletteCss } from '../palettes.js';
import { TEXTURES, applyTexture } from '../textures.js';
import { getPath, defaultState } from '../state.js';
import { keyTimes, keyablePath } from '../keyframes.js';
import { GLASS_STYLES } from './panels.js';

const PHONE = '(max-width: 760px)';
const PAGE = 48; // preset cards drawn at a time

/** The adjustments of the Effects tool: what they change and their usual range. */
const EFFECTS = [
  { label: 'Grain', icon: 'grain', path: 'effects.grain', min: 0, max: 1, step: 0.005 },
  { label: 'Blur', icon: 'drop', path: 'distort.blur', min: 0, max: 1, step: 0.005 },
  { label: 'Glow', icon: 'sun', path: 'effects.glow', min: 0, max: 2, step: 0.01 },
  { label: 'Soft', icon: 'soft', path: 'effects.soft', min: 0, max: 1, step: 0.01 },
  { label: 'Vignette', icon: 'vignette', path: 'effects.vignette', min: 0, max: 1, step: 0.01 },
  { label: 'Warp', icon: 'wave', path: 'distort.warp', min: 0, max: 1.5, step: 0.01 },
  { label: 'Prism', icon: 'prism', path: 'effects.chroma', min: 0, max: 1, step: 0.005 },
  { label: 'Stipple', icon: 'grain', path: 'effects.stipple', min: 0, max: 1, step: 0.01 },
  { label: 'Old TV', icon: 'monitor', path: 'effects.crt', min: 0, max: 1, step: 0.01 },
];

/** The Motion tool's adjustments. */
const MOTION = [
  { label: 'Loop', icon: 'gauge', path: 'anim.duration', min: 2, max: 60, step: 0.5, unit: 's' },
  { label: 'Pulse', icon: 'ebb', path: 'anim.pace', min: 0, max: 1, step: 0.01 },
  { label: 'Color flow', icon: 'palette', path: 'anim.cycle', min: -6, max: 6, step: 1, integer: true },
  { label: 'Drift', icon: 'wave', path: 'anim.drift', min: 0, max: 1.5, step: 0.01 },
  { label: 'Hue cycle', icon: 'aurora', path: 'anim.hueCycle', min: -3, max: 3, step: 1, integer: true },
];

/** The Light tool: the color grade, each shown the way photo apps show it (0 = untouched). */
const signed = (v) => `${v > 0 ? '+' : ''}${v}`;
const LIGHT = [
  { label: 'Exposure', icon: 'aperture', path: 'adjust.exposure', min: -3, max: 3, step: 0.01, fmt: (v) => signed(Number(v.toFixed(1))) },
  { label: 'Contrast', icon: 'contrast', path: 'adjust.contrast', min: 0.3, max: 2, step: 0.01, fmt: (v) => signed(Math.round((v - 1) * 100)) },
  { label: 'Bright', icon: 'sun', path: 'adjust.brightness', min: -0.5, max: 0.5, step: 0.005, fmt: (v) => signed(Math.round(v * 200)) },
  { label: 'Saturate', icon: 'drop', path: 'adjust.saturation', min: 0, max: 2.5, step: 0.01, fmt: (v) => signed(Math.round((v - 1) * 100)) },
  { label: 'Warmth', icon: 'bulb', path: 'adjust.temperature', min: -1, max: 1, step: 0.01, fmt: (v) => signed(Math.round(v * 100)) },
  { label: 'Hue', icon: 'palette', path: 'adjust.hue', min: -180, max: 180, step: 1, integer: true, fmt: (v) => `${Math.round(v)}°` },
  { label: 'Split tone', icon: 'swap', path: 'adjust.split', min: 0, max: 1.5, step: 0.01, fmt: (v) => String(Math.round((v / 1.5) * 100)) },
];

/** Sizes people make most on a phone. */
const SIZES = ['story', 'igpost', 'square', 'iphone', 'fhd', '4k', 'youtube', 'linkedin']
  .map((id) => ALL_SIZES.find((s) => s.id === id)).filter(Boolean);
const SIZE_NAMES = { story: 'Story', igpost: 'Post', square: 'Square', iphone: 'Phone', fhd: 'Desktop', '4k': '4K', youtube: 'Thumbnail', linkedin: 'Banner' };

/** An icon for one of a preset's own Customize controls, guessed from its name. */
function controlIcon(label) {
  const l = label.toLowerCase();
  const rules = [
    [/grain|speck|dust|stipple/, 'grain'], [/blur|haze|mist|fog/, 'drop'], [/glow|light|bright|sun|shine/, 'sun'],
    [/vignette|frame|edge/, 'vignette'], [/soft/, 'soft'], [/color|hue|tint|warm/, 'palette'],
    [/speed|loop|motion|drift|flow|spin|orbit/, 'gauge'], [/warp|wave|ripple|bend|curve/, 'wave'],
    [/size|scale|zoom|radius|width|thick/, 'expand'], [/angle|rotat|turn|tilt/, 'reverse'],
    [/count|number|density|lines|rings|strips|stripes/, 'grid'], [/texture|paper/, 'paper'],
    [/shadow|depth|dark/, 'moon'], [/star|spark|glitter/, 'sparkles'], [/height|horizon|position|across|down|x|y/, 'target'],
  ];
  return rules.find(([re]) => re.test(l))?.[1] || 'sliders';
}

const thumbBg = (p) => {
  const u = staticThumb(p);
  if (u) return `center/cover no-repeat url("${u}")`;
  const stops = p.state?.gradient?.stops || [];
  return stops.length ? `linear-gradient(135deg, ${stops.map((s) => s.color).join(', ')})` : '#222';
};

export function createPhoneStudio({ store, ui, applyPreset, presetState, isPlaying, setPlaying, setOutput, openLayouts, startTour }) {
  const mq = window.matchMedia(PHONE);
  const $ = (id) => document.getElementById(id);
  const click = (id) => $(id)?.click();
  const DEFAULTS = defaultState();

  // ---------------------------------------------------------------- top bar
  const undoBtn = h('button', { type: 'button', class: 'ph-ibtn', 'aria-label': 'Undo', onclick: () => store.undo() }, icon('undo', 20));
  const redoBtn = h('button', { type: 'button', class: 'ph-ibtn', 'aria-label': 'Redo', onclick: () => store.redo() }, icon('redo', 20));
  const menu = h('div', { class: 'ph-menu', hidden: true, role: 'menu' });
  const moreBtn = h('button', { type: 'button', class: 'ph-ibtn', 'aria-label': 'More', 'aria-haspopup': 'menu', onclick: (e) => { e.stopPropagation(); toggleMenu(); } }, icon('more', 20));
  const doneBtn = h('button', { type: 'button', class: 'ph-done', hidden: true, onclick: () => setAdvanced(false) }, icon('check', 16), h('span', null, 'Done'));
  const layoutsBtn = h('button', {
    type: 'button', class: 'ph-layouts', 'aria-haspopup': 'dialog', 'aria-label': 'Layouts: posts and stories with this design',
    onclick: (e) => (openLayouts ? openLayouts(e.currentTarget) : click('to-layouts')),
  }, icon('layout', 16), h('span', { class: 'ph-layouts-label' }, 'Layouts'));
  const top = h('header', { class: 'ph-top', id: 'ph-top' },
    h('a', { class: 'ph-ibtn', href: '/', 'aria-label': 'Hueloop home' }, icon('chevron', 20)),
    doneBtn, layoutsBtn,
    h('span', { class: 'ph-grow' }),
    undoBtn, redoBtn, moreBtn,
    h('button', { type: 'button', class: 'ph-export', onclick: () => click('export') }, icon('download', 17), h('span', null, 'Export')));
  // The two things people come for first, as colored tiles; then the rest, each with its color.
  const FEATURED = [
    ['phone', 'Make a post', 'Instagram, TikTok…', 'tone-pink', () => click('post')],
    ['image', 'Edit a photo or video', 'Film looks, light', 'tone-amber', () => { location.href = '/edit'; }],
  ];
  const MENU = [
    ['save', 'Save to My designs', 'tone-mint', () => click('save')],
    ['share', 'Copy a link', 'tone-blue', () => click('share')],
    ['eye', 'Preview on a device', 'tone-blue', () => click('device')],
    ['sparkles', 'Hueloop Pro', 'tone-violet', () => click('pro')],
    ['user', 'Account', 'tone-mono', () => ($('account') && !$('account').hidden ? click('account') : click('pro'))],
    ['bulb', 'Take the tour', 'tone-mint', () => startTour?.()],
    ['bell', 'What’s new', 'tone-pink', () => click('whatsnew')],
    ['comment', 'Contact us', 'tone-amber', () => click('contact')],
  ];
  const pickFrom = (run) => () => { toggleMenu(false); run(); };
  menu.append(
    h('div', { class: 'ph-menu-feature' }, FEATURED.map(([ic, label, sub, tone, run]) => h('button', { type: 'button', role: 'menuitem', class: `ph-feature ${tone}`, onclick: pickFrom(run) },
      h('span', { class: 'ph-feature-ic' }, icon(ic, 20)), h('b', null, label), h('span', null, sub)))),
    ...MENU.map(([ic, label, tone, run]) => h('button', { type: 'button', role: 'menuitem', class: 'ph-menu-item', onclick: pickFrom(run) },
      h('span', { class: `ph-menu-ic ${tone}` }, icon(ic, 16)), h('span', null, label))));
  function toggleMenu(open = menu.hidden) {
    menu.hidden = !open;
    moreBtn.setAttribute('aria-expanded', String(open));
  }
  document.addEventListener('click', (e) => { if (!menu.hidden && !menu.contains(e.target)) toggleMenu(false); });

  // ---------------------------------------------------------------- the timeline under the preview
  // Play, the moment shown, and every keyframe as a diamond (the picked adjustment's in color).
  // Drag along it to move the playhead; the arrows jump between keyframes.
  const playBtn = h('button', { type: 'button', class: 'ph-play', 'aria-label': 'Play or pause', onclick: () => setPlaying(!isPlaying()) });
  const timeLabel = h('span', { class: 'ph-time-label' });
  const rail = h('span', { class: 'ph-rail' });
  const marks = h('span', { class: 'ph-marks' });
  const playhead = h('span', { class: 'ph-head' });
  const track = h('div', { class: 'ph-track', 'aria-label': 'Timeline: drag to move through the loop' }, rail, h('span', { class: 'ph-inner' }, marks, playhead));
  const keyPrev = h('button', { type: 'button', class: 'ph-ibtn small', 'aria-label': 'Previous keyframe', onclick: () => store.keys?.jump(-1) }, icon('keyPrev', 16));
  const keyNext = h('button', { type: 'button', class: 'ph-ibtn small', 'aria-label': 'Next keyframe', onclick: () => store.keys?.jump(1) }, icon('keyNext', 16));
  const timeRow = h('div', { class: 'ph-time' }, playBtn, timeLabel, track, keyPrev, keyNext);
  track.addEventListener('pointerdown', (e) => {
    e.preventDefault();
    track.setPointerCapture(e.pointerId);
    const at = (ev) => {
      const r = rail.getBoundingClientRect();
      ui.seek?.(Math.min(1, Math.max(0, (ev.clientX - r.left) / (r.width || 1))));
    };
    at(e);
    const up = () => {
      track.removeEventListener('pointermove', at);
      track.removeEventListener('pointerup', up);
      track.removeEventListener('pointercancel', up);
    };
    track.addEventListener('pointermove', at);
    track.addEventListener('pointerup', up);
    track.addEventListener('pointercancel', up);
  });
  const syncPlay = () => {
    playBtn.replaceChildren(icon(isPlaying() ? 'pause' : 'play', 18));
    timeRow.hidden = store.state.output === 'still';
  };
  /** The path of the adjustment picked in the open sheet (its keyframes show in color). */
  let selPath = null;
  let marksKey = '';
  function renderMarks() {
    const all = keyTimes(store.state);
    const tr = selPath ? store.keys?.find(selPath) : null;
    const mine = tr && tr.mode === 'keys' && tr.on !== false ? tr.keys.map((k) => k.t) : [];
    const key = `${all.join(',')}|${mine.join(',')}`;
    if (key === marksKey) return;
    marksKey = key;
    marks.replaceChildren(...all.map((t) => h('span', {
      class: `ph-mark${mine.some((m) => Math.abs(m - t) < 1e-3) ? ' mine' : ''}`, style: { left: `${t * 100}%` },
    })));
    keyPrev.hidden = keyNext.hidden = !all.length;
  }
  // Each frame: move the playhead (only when it moved), and keep the open slider on the value of
  // the moment shown when settings are animated.
  let shownT = -1;
  let lastSliderSync = 0;
  let looping = false;
  function tick(now) {
    if (!mq.matches) {
      looping = false;
      return;
    }
    requestAnimationFrame(tick);
    if (document.body.classList.contains('ph-more') || timeRow.hidden) return;
    const t = ui.loopT || 0;
    if (t === shownT) return;
    shownT = t;
    playhead.style.left = `${t * 100}%`;
    const label = `${(t * store.state.anim.duration).toFixed(1)}s`;
    if (timeLabel.textContent !== label) timeLabel.textContent = label;
    if (store.state.tracks.length && sliderSync && now - lastSliderSync > 120) {
      lastSliderSync = now;
      sliderSync();
    }
  }

  // ---------------------------------------------------------------- tools and the sheet
  const sheetTitle = h('span', { class: 'ph-sheet-title' });
  const sheetBody = h('div', { class: 'ph-sheet-body' });
  const sheet = h('section', { class: 'ph-sheet', hidden: true },
    h('div', { class: 'ph-sheet-head' }, sheetTitle, h('button', { type: 'button', class: 'ph-ibtn small', 'aria-label': 'Close', onclick: () => openTool(null) }, icon('chevron', 18))),
    sheetBody);
  // Tools with a `section` open that part of All settings (they need more than a slider).
  const TOOLS = [
    { id: 'presets', label: 'Presets', icon: 'grid' },
    { id: 'adjust', label: 'Adjust', icon: 'sliders' },
    { id: 'colors', label: 'Colors', icon: 'palette' },
    { id: 'light', label: 'Light', icon: 'sun' },
    { id: 'effects', label: 'Effects', icon: 'sparkles' },
    { id: 'texture', label: 'Texture', icon: 'paper' },
    { id: 'glass', label: 'Glass', icon: 'aperture' },
    { id: 'motion', label: 'Motion', icon: 'motion' },
    { id: 'text', label: 'Text', icon: 'text', section: 'text' },
    { id: 'objects', label: 'Objects', icon: 'cube', section: 'objects' },
    { id: 'photo', label: 'Photo', icon: 'image', section: 'image' },
    { id: 'size', label: 'Size', icon: 'ratio' },
    { id: 'all', label: 'All settings', icon: 'more' },
  ];
  const toolBtns = TOOLS.map((t) => h('button', { type: 'button', class: 'ph-tool', 'data-tool': t.id, onclick: () => onTool(t.id) },
    h('span', { class: 'ph-tool-icon' }, icon(t.icon, 23)), h('span', { class: 'ph-tool-label' }, t.label)));
  const tools = h('nav', { class: 'ph-tools', 'aria-label': 'Tools' }, toolBtns);
  const bottom = h('div', { class: 'ph-bottom', id: 'ph-bottom' }, timeRow, sheet, tools);

  let tool = null;
  function doRemix() {
    store.update((s) => remix(s), { path: '*' });
    store.commit();
    toast('Remixed · tap Remix again for another, Undo to go back');
  }
  function onTool(id) {
    if (id === 'all') {
      setAdvanced(true);
      return;
    }
    const t = TOOLS.find((x) => x.id === id);
    if (t.section) {
      setAdvanced(true);
      setTimeout(() => ui.openSection?.(t.section), 60);
      return;
    }
    openTool(tool === id ? null : id);
  }
  function openTool(id) {
    tool = id;
    toolBtns.forEach((b) => b.classList.toggle('active', b.dataset.tool === id));
    sheet.hidden = !id;
    sheetBody.replaceChildren();
    sliderSync = null;
    selPath = null;
    renderMarks();
    if (!id) return;
    sheetTitle.textContent = TOOLS.find((t) => t.id === id).label;
    if (id === 'presets') buildPresets();
    else if (id === 'adjust') buildAdjust(() => adjustItems(), 'This design has nothing to adjust here. Try Effects.');
    else if (id === 'colors') buildColors();
    else if (id === 'light') buildAdjust(() => LIGHT);
    else if (id === 'glass') buildGlass();
    else if (id === 'effects') buildAdjust(() => EFFECTS.map((it) => ({ ...it, dot: 'on' })));
    else if (id === 'texture') buildTexture();
    else if (id === 'motion') buildMotion();
    else if (id === 'size') buildSize();
  }

  // ---- One row of adjustments and a single slider for the one picked.
  let sliderSync = null;
  function buildAdjust(itemsOf, empty, before = null) {
    const items = itemsOf();
    if (!items.length) {
      sheetBody.append(h('p', { class: 'ph-empty' }, empty));
      return;
    }
    let cur = 0;
    const chips = h('div', { class: 'ph-chips' });
    const value = h('span', { class: 'ph-val' });
    const range = h('input', { type: 'range', class: 'ph-range', 'aria-label': 'Amount' });
    const reset = h('button', { type: 'button', class: 'ph-reset', 'aria-label': 'Reset', onclick: () => {
      const it = items[cur];
      const def = it.def !== undefined ? it.def : getPath(DEFAULTS, it.path);
      if (typeof def === 'number') store.set(it.path, def);
    } }, icon('reset', 16));
    // Keyframe: add one for this adjustment at the playhead (or remove the one there). Then move
    // the playhead and change the value: it animates between them.
    const keyBtn = h('button', {
      type: 'button', class: 'ph-key', 'aria-label': 'Keyframe at this moment',
      onclick: () => {
        const it = items[cur];
        store.keys?.toggle(it.path, { label: it.label, min: it.min, max: it.max, step: it.step });
      },
    }, icon('key', 17));
    let dragging = false;
    range.addEventListener('pointerdown', () => (dragging = true));
    for (const ev of ['pointerup', 'pointercancel', 'blur']) range.addEventListener(ev, () => (dragging = false));
    range.addEventListener('input', () => {
      const it = items[cur];
      let v = parseFloat(range.value);
      if (it.integer) v = Math.round(v);
      store.set(it.path, v, { commit: false });
      show(v);
    });
    range.addEventListener('change', () => store.commit());
    const fmt = (it, v) => {
      if (it.fmt) return it.fmt(v);
      return (it.integer || it.step >= 1 ? String(Math.round(v)) : it.max <= 2 ? `${Math.round((v / it.max) * 100)}` : v.toFixed(1)) + (it.unit || '');
    };
    const show = (v) => { value.textContent = fmt(items[cur], v); };
    function pick(i) {
      cur = i;
      [...chips.children].forEach((c, j) => c.classList.toggle('active', j === i));
      const it = items[i];
      range.step = String(it.step || (it.integer ? 1 : (it.max - it.min) / 200));
      selPath = it.path;
      renderMarks();
      sync(true);
    }
    function sync(force = false) {
      const st = store.view();
      [...chips.children].forEach((c, j) => {
        const it = items[j];
        const v = getPath(st, it.path);
        // Effects are on or off (a dot when on); other adjustments get one when moved from their usual value.
        const def = it.dot === 'on' ? it.min : it.def !== undefined ? it.def : getPath(DEFAULTS, it.path);
        c.classList.toggle('changed', typeof v === 'number' && typeof def === 'number' && Math.abs(v - def) > 1e-6);
        c.classList.toggle('keyed', !!store.keys?.find(it.path));
      });
      const it = items[cur];
      const ks = store.keys && keyablePath(it.path) ? store.keys.status(it.path) : null;
      keyBtn.hidden = !ks || store.state.output === 'still';
      keyBtn.dataset.st = ks || 'none';
      keyBtn.setAttribute('aria-pressed', String(ks === 'key'));
      if (dragging && !force) return;
      const v = getPath(st, it.path);
      if (typeof v !== 'number') return;
      range.min = String(Math.min(it.min, v));
      range.max = String(Math.max(it.max, v));
      range.value = String(v);
      show(v);
      const pct = ((v - parseFloat(range.min)) / (parseFloat(range.max) - parseFloat(range.min) || 1)) * 100;
      range.style.setProperty('--p', `${pct}%`);
    }
    range.addEventListener('input', () => {
      const pct = ((parseFloat(range.value) - parseFloat(range.min)) / (parseFloat(range.max) - parseFloat(range.min) || 1)) * 100;
      range.style.setProperty('--p', `${pct}%`);
    });
    chips.append(...items.map((it, i) => h('button', { type: 'button', class: 'ph-chip', onclick: () => pick(i) },
      h('span', { class: 'ph-chip-icon' }, icon(it.icon || controlIcon(it.label), 22)), h('span', { class: 'ph-chip-label' }, it.label))));
    if (before) sheetBody.append(before);
    sheetBody.append(chips, h('div', { class: 'ph-slider' }, reset, range, value, keyBtn));
    sliderSync = sync;
    pick(0);
  }
  /** The current preset's own Customize controls (or general ones), with the preset's values to reset to. */
  function adjustItems() {
    const preset = SCENE_PRESETS.find((p) => p.id === store.state.preset);
    const base = preset ? presetState(preset) : null;
    return numberControls(store.view()).map((c) => ({
      label: c.label, path: c.path, min: c.min, max: c.max, integer: c.integer,
      step: c.integer ? 1 : (c.max - c.min) / 200,
      def: base ? getPath(base, c.path) : undefined,
    }));
  }

  // ---- Presets: categories, then a strip of pictures to swipe through.
  let presetCat = 'all';
  function buildPresets() {
    const cats = PRESET_CATEGORIES.filter((c) => c.id === 'all' || SCENE_PRESETS.some((p) => (p.tags || []).includes(c.id)));
    const strip = h('div', { class: 'ph-strip' });
    const search = h('input', { type: 'search', class: 'ph-search', placeholder: 'Search presets', 'aria-label': 'Search presets' });
    const chipRow = h('div', { class: 'ph-pills' }, cats.map((c) => h('button', {
      type: 'button', class: `ph-pill${c.id === presetCat ? ' active' : ''}`,
      onclick: (e) => {
        presetCat = c.id;
        search.value = '';
        [...chipRow.children].forEach((b) => b.classList.toggle('active', b === e.currentTarget));
        fill();
      },
    }, c.label)));
    let list = [];
    let shown = 0;
    const more = () => {
      const next = list.slice(shown, shown + PAGE);
      shown += next.length;
      strip.append(...next.map((p) => h('button', {
        type: 'button', class: `ph-preset${p.id === store.state.preset ? ' active' : ''}`, 'data-id': p.id, title: p.name,
        onclick: () => {
          applyPreset(p);
          strip.querySelectorAll('.ph-preset').forEach((b) => b.classList.toggle('active', b.dataset.id === p.id));
        },
      }, h('span', { class: 'ph-preset-pic', style: { background: thumbBg(p) } }, p.pro ? h('span', { class: 'ph-pro' }, 'PRO') : null), h('span', { class: 'ph-preset-name' }, p.name))));
    };
    function fill() {
      const q = search.value.trim().toLowerCase();
      list = q
        ? SCENE_PRESETS.filter((p) => q.split(/\s+/).every((w) => `${p.name} ${(p.tags || []).join(' ')}`.toLowerCase().includes(w)))
        : presetCat === 'all' ? SCENE_PRESETS : SCENE_PRESETS.filter((p) => (p.tags || []).includes(presetCat));
      strip.replaceChildren();
      shown = 0;
      strip.scrollLeft = 0;
      more();
      if (!list.length) strip.append(h('p', { class: 'ph-empty' }, 'No presets match.'));
    }
    strip.addEventListener('scroll', () => {
      if (strip.scrollLeft + strip.clientWidth > strip.scrollWidth - 300 && shown < list.length) more();
    }, { passive: true });
    search.addEventListener('input', fill);
    sheetBody.append(h('div', { class: 'ph-row' }, h('span', { class: 'ph-search-wrap' }, icon('search', 16), search)), chipRow, strip);
    fill();
  }

  // ---- Colors: color looks by group, and the original colors back.
  let palGroup = 'film';
  function buildColors() {
    const strip = h('div', { class: 'ph-swatches' });
    const groups = h('div', { class: 'ph-pills' }, PALETTE_GROUPS.map((g) => h('button', {
      type: 'button', class: `ph-pill${g.id === palGroup ? ' active' : ''}`,
      onclick: (e) => {
        palGroup = g.id;
        [...groups.children].forEach((b) => b.classList.toggle('active', b === e.currentTarget));
        fill();
      },
    }, g.label)));
    function fill() {
      strip.replaceChildren(...PALETTES.filter((p) => p.group === palGroup).map((p) => h('button', {
        type: 'button', class: 'ph-swatch', title: p.name,
        onclick: () => {
          (store.keys?.applyMany ?? store.update.bind(store))((s) => applyPalette(s, p), { path: 'gradient.stops' });
          toast(`Colors · ${p.name}`);
        },
      }, h('span', { class: 'ph-swatch-strip', style: { background: paletteCss(p) } }), h('span', { class: 'ph-swatch-name' }, p.name))));
    }
    const original = h('button', {
      type: 'button', class: 'ph-pill strong',
      onclick: () => {
        const preset = SCENE_PRESETS.find((p) => p.id === store.state.preset);
        if (!preset) return toast('Pick a preset first to go back to its colors');
        const base = presetState(preset);
        store.update((s) => { s.gradient.stops = base.gradient.stops; s.palette = base.palette; }, { path: 'gradient.stops' });
        store.commit();
        toast('Original colors');
      },
    }, icon('reset', 14), 'Original');
    const remixBtn = h('button', { type: 'button', class: 'ph-pill strong accent', onclick: doRemix }, icon('dice', 14), 'Remix');
    const shuffle = h('button', { type: 'button', class: 'ph-pill strong', onclick: () => click('shuffle') }, icon('sparkles', 14), 'Surprise me');
    sheetBody.append(h('div', { class: 'ph-pills' }, remixBtn, original, shuffle), groups, strip);
    fill();
  }

  // ---- Texture: pick one (or none), then its amount.
  function buildTexture() {
    const row = h('div', { class: 'ph-chips' }, [{ value: 'none', label: 'None' }, ...TEXTURES].map((t) => h('button', {
      type: 'button', class: 'ph-chip', 'data-v': t.value,
      onclick: () => {
        store.update((s) => applyTexture(s, t.value), { path: 'texture' });
        store.commit();
      },
    }, h('span', { class: 'ph-chip-icon' }, icon(t.value === 'none' ? 'close' : 'paper', 22)), h('span', { class: 'ph-chip-label' }, t.label))));
    const amount = singleSlider({ label: 'Amount', path: 'texture.amount', min: 0, max: 1, step: 0.01 });
    sheetBody.append(row, amount.el);
    textureSync = () => {
      [...row.children].forEach((b) => b.classList.toggle('active', b.dataset.v === store.state.texture.type));
      amount.el.hidden = store.state.texture.type === 'none';
      amount.sync();
    };
    textureSync();
  }
  let textureSync = null;

  /** One labelled slider (no chips), showing 0–100. */
  function singleSlider(it) {
    const value = h('span', { class: 'ph-val' });
    const range = h('input', { type: 'range', class: 'ph-range', min: it.min, max: it.max, step: it.step, 'aria-label': it.label });
    let dragging = false;
    range.addEventListener('pointerdown', () => (dragging = true));
    for (const ev of ['pointerup', 'pointercancel', 'blur']) range.addEventListener(ev, () => (dragging = false));
    const paint = (v) => {
      const pct = ((v - it.min) / (it.max - it.min)) * 100;
      value.textContent = String(Math.round(pct));
      range.style.setProperty('--p', `${pct}%`);
    };
    range.addEventListener('input', () => {
      const v = parseFloat(range.value);
      store.set(it.path, v, { commit: false });
      paint(v);
    });
    range.addEventListener('change', () => store.commit());
    const sync = () => {
      if (dragging) return;
      const v = getPath(store.view(), it.path);
      if (typeof v !== 'number') return;
      range.value = String(v);
      paint(v);
    };
    sync();
    return { el: h('div', { class: 'ph-slider' }, h('span', { class: 'ph-slider-label' }, it.label), range, value), sync };
  }

  // ---- Glass: a pane over the design (its style), and how strongly it bends or frosts.
  function buildGlass() {
    const glassOn = () => store.state.glass.style !== 'none';
    const row = h('div', { class: 'ph-chips' }, GLASS_STYLES.map((g) => h('button', {
      type: 'button', class: 'ph-chip', 'data-v': g.value,
      onclick: () => {
        // As in the Glass panel: a pane starts visible, and a clear one as a frosted card.
        store.update((s) => {
          s.glass.style = g.value;
          if (g.value !== 'none' && g.value !== 'clear' && s.glass.strength <= 0) s.glass.strength = 0.6;
          if (g.value === 'clear' && s.glass.maskShape === 'none') {
            Object.assign(s.glass, { maskShape: 'card', maskBlur: Math.max(s.glass.maskBlur, 0.35), maskTint: Math.max(s.glass.maskTint, 0.08), maskRim: Math.max(s.glass.maskRim, 0.6), maskShadow: Math.max(s.glass.maskShadow, 0.3) });
          }
        }, { path: 'glass' });
        store.commit();
      },
    }, h('span', { class: 'ph-chip-icon' }, g.value === 'none' ? icon('close', 20) : h('span', { class: `ph-glyph ${g.glyph || ''}` })), h('span', { class: 'ph-chip-label' }, g.label))));
    const bend = singleSlider({ label: 'Strength', path: 'glass.strength', min: 0, max: 2, step: 0.01 });
    const frost = singleSlider({ label: 'Frost', path: 'glass.maskBlur', min: 0, max: 1, step: 0.005 });
    const more = h('button', { type: 'button', class: 'ph-pill strong ph-more-link', onclick: () => { setAdvanced(true); setTimeout(() => ui.openSection?.('glass'), 60); } }, icon('sliders', 14), 'Shape, tint and more');
    sheetBody.append(row, bend.el, frost.el, h('div', { class: 'ph-pills' }, more));
    glassSync = () => {
      const v = store.state.glass.style;
      [...row.children].forEach((b) => b.classList.toggle('active', b.dataset.v === v));
      bend.el.hidden = !glassOn() || v === 'clear';
      frost.el.hidden = !glassOn() || store.state.glass.maskShape === 'none';
      more.hidden = !glassOn();
      bend.sync();
      frost.sync();
    };
    glassSync();
  }
  let glassSync = null;

  // ---- Motion: still or moving, play, and how it moves.
  function buildMotion() {
    const seg = h('div', { class: 'ph-seg' },
      ['still', 'motion'].map((v) => h('button', { type: 'button', 'data-v': v, onclick: () => { setOutput(v); syncSeg(); } }, icon(v, 16), h('span', null, v === 'still' ? 'Still image' : 'Moving'))));
    const syncSeg = () => [...seg.children].forEach((b) => b.classList.toggle('active', b.dataset.v === store.state.output));
    motionSync = syncSeg;
    syncSeg();
    buildAdjust(() => MOTION, '', seg);
  }
  let motionSync = null;

  // ---- Size: the shapes people make most.
  function buildSize() {
    const row = h('div', { class: 'ph-chips' }, SIZES.map((sz) => {
      const r = sz.w / sz.h;
      const box = h('span', { class: 'ph-ratio', style: { width: `${Math.round(r >= 1 ? 26 : 26 * r)}px`, height: `${Math.round(r >= 1 ? 26 / r : 26)}px` } });
      return h('button', {
        type: 'button', class: 'ph-chip', 'data-id': sz.id,
        onclick: () => {
          store.update((s) => { s.canvas.preset = sz.id; s.canvas.width = sz.w; s.canvas.height = sz.h; }, { path: 'canvas' });
          store.commit();
        },
      }, h('span', { class: 'ph-chip-icon' }, box), h('span', { class: 'ph-chip-label' }, SIZE_NAMES[sz.id] || sz.label));
    }));
    const dims = h('p', { class: 'ph-note' });
    sizeSync = () => {
      [...row.children].forEach((b) => b.classList.toggle('active', b.dataset.id === store.state.canvas.preset));
      dims.textContent = `${store.state.canvas.width} × ${store.state.canvas.height} pixels. More sizes in All settings.`;
    };
    sheetBody.append(row, dims);
    sizeSync();
  }
  let sizeSync = null;

  // ---------------------------------------------------------------- the full panels
  // All settings is a step in the browser's history, so the phone's back gesture (or the Done and
  // Simple tools buttons) brings the simple tools back.
  const backPill = h('button', { type: 'button', class: 'ph-back-pill', onclick: () => setAdvanced(false) }, icon('grid', 16), h('span', null, 'Simple tools'));
  function setAdvanced(on, fromHistory = false) {
    const was = document.body.classList.contains('ph-more');
    if (!on && was && !fromHistory && history.state?.phMore) {
      history.back(); // popstate comes back here
      return;
    }
    document.body.classList.toggle('ph-more', on);
    doneBtn.hidden = !on;
    if (on && !was) {
      openTool(null);
      window.scrollTo(0, 0);
      if (!fromHistory) history.pushState({ ...(history.state || {}), phMore: true }, '');
    }
    if (!on && was) window.scrollTo(0, 0);
    layout();
  }
  window.addEventListener('popstate', () => {
    const more = !!history.state?.phMore && mq.matches;
    if (more !== document.body.classList.contains('ph-more')) setAdvanced(more, true);
  });

  // ---------------------------------------------------------------- layout
  function layout() {
    const r = document.documentElement.style;
    r.setProperty('--ph-bottom', `${bottom.getBoundingClientRect().height}px`);
    r.setProperty('--hl-app-bottom', document.body.classList.contains('ph') && !document.body.classList.contains('ph-more') ? `${bottom.getBoundingClientRect().height + 10}px` : '');
  }
  new ResizeObserver(layout).observe(bottom);

  let built = false;
  function apply() {
    const on = mq.matches;
    document.body.classList.toggle('ph', on);
    if (on && !built) {
      built = true;
      document.body.append(top, menu, bottom, backPill);
    }
    if (!on && document.body.classList.contains('ph-more')) setAdvanced(false, true);
    if (on && !looping) {
      looping = true;
      requestAnimationFrame(tick);
    }
    layout();
  }
  mq.addEventListener('change', apply);
  apply();

  store.subscribe(() => {
    if (!document.body.classList.contains('ph')) return;
    undoBtn.disabled = !store.canUndo;
    redoBtn.disabled = !store.canRedo;
    syncPlay();
    renderMarks();
    if (tool === 'adjust' || tool === 'effects' || tool === 'motion' || tool === 'light') sliderSync?.();
    if (tool === 'glass') glassSync?.();
    if (tool === 'motion') motionSync?.();
    if (tool === 'texture') textureSync?.();
    if (tool === 'size') sizeSync?.();
  });
  ui.on?.('playing', syncPlay);
  syncPlay();
  renderMarks();
  undoBtn.disabled = !store.canUndo;
  redoBtn.disabled = !store.canRedo;

  return {
    syncPlay,
    get active() { return mq.matches; },
    /** Open a tool's sheet (or close it with null), from the simple tools. */
    open(id) {
      if (document.body.classList.contains('ph-more')) setAdvanced(false);
      openTool(id);
    },
    /** A new preset was opened: the Adjust tool shows its own controls. */
    refresh() { if (tool === 'adjust') openTool('adjust'); },
  };
}
