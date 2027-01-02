// Layouts: the side panels. Templates (single pages and carousels, drawn on your own background),
// Photos (your uploads and sample pictures), Text (styles and your details), Elements (shapes,
// frames, icons and stickers), Background (every Hueloop preset, its colors and controls) and Layers.

import { h, icon, toast } from '../ui/dom.js';
import { Store, clone, getPath } from '../state.js';
import { SCENE_PRESETS } from '../presets.js';
import { FONTS, getAsset, loadFont } from '../layers.js';
import { staticThumb } from '../preset-thumbs.js';
import { presetVariations } from '../variations.js';
import { presetLooks } from '../looks.js';
import { designControls } from '../design-controls.js';
import { slider, segmented, toggle, color, colorInput, subhead, speedSlider } from '../ui/controls.js';
import { setPath } from '../state.js';
import { createPresetBrowser } from '../ui/preset-browser.js';
import { TEMPLATES, CAROUSELS, TEMPLATE_CATS, buildPage, carouselRoles, carouselById, templateById } from './templates.js';
import { GLYPHS, drawElement, drawPage, picturesReady, sideColor } from './draw.js';
import { makeElement, pageBg, presetBg, plainBg, plainColor, plainThumb, SOLID_SHAPES, brandKey } from './doc.js';
import { pageStill, bgKey, solidObject } from './bg.js';
import { renderThumbnailAsync, thumbnailsFree } from '../export.js';
import { trackPreset } from '../track.js';
import { isVideo, clipOf, clock, VIDEO_LIMITS } from './media.js';
import { fontsFor } from './actions.js';
import { NICHES, nicheById, kitCover } from './niches.js';
import { createBrandPanel } from './brand-panel.js';

const idle = (fn) => (window.requestIdleCallback ? window.requestIdleCallback(fn, { timeout: 250 }) : setTimeout(fn, 16));
const dpr = () => Math.min(2, window.devicePixelRatio || 1);

export const VIEWS = [
  { id: 'templates', label: 'Templates', icon: 'layout' },
  { id: 'brand', label: 'Brand', icon: 'brand' },
  { id: 'photos', label: 'Photos', icon: 'image' },
  { id: 'text', label: 'Text', icon: 'text' },
  { id: 'elements', label: 'Elements', icon: 'shapes' },
  { id: 'background', label: 'Background', icon: 'palette' },
  { id: 'layers', label: 'Layers', icon: 'layers' },
];

export const TEXT_STYLES = [
  { name: 'Bold sans', sample: 'Big idea', props: { font: 'inter', weight: 800, spacing: -0.03, lineHeight: 1.0, size: 96 } },
  { name: 'Elegant serif', sample: 'Soft light', props: { font: 'dmserif', weight: 400, lineHeight: 1.02, size: 96 } },
  { name: 'Editorial', sample: 'The quiet issue', props: { font: 'fraunces', weight: 700, italic: true, size: 84, lineHeight: 1.02 } },
  { name: 'Display', sample: 'Launch day', props: { font: 'unbounded', weight: 800, size: 88, lineHeight: 1.0, spacing: -0.02 } },
  { name: 'Condensed', sample: 'Sale 50%', props: { font: 'anton', weight: 400, upper: true, size: 124, lineHeight: 0.95 } },
  { name: 'Handwritten', sample: 'little moments', props: { font: 'caveat', weight: 700, size: 100 } },
  { name: 'Thin serif', sample: 'Begin again', props: { font: 'instrument', weight: 400, size: 116, lineHeight: 0.98 } },
  { name: 'Label', sample: 'New collection', props: { font: 'inter', weight: 650, upper: true, spacing: 0.18, size: 28 } },
  { name: 'Highlight', sample: 'Read this', props: { font: 'archivo', weight: 400, upper: true, size: 76, bgMode: 'line', bg: '#ffffff', color: '#15151a', bgRadius: 0.12, bgPad: 0.22, lineHeight: 1.1 } },
  { name: 'Pill', sample: 'Link in bio', props: { font: 'inter', weight: 700, size: 34, bgMode: 'box', bg: '#ffffff', color: '#15151a', bgRadius: 1, bgPad: 0.8, hug: true } },
  { name: 'Glow', sample: 'Neon nights', props: { font: 'poppins', weight: 700, size: 84, glow: 0.8, color: '#ffffff', glowColor: '#ff5ec8' } },
  { name: 'Body', sample: 'A short paragraph that tells the story.', props: { font: 'inter', weight: 400, size: 36, lineHeight: 1.42 } },
  { name: 'Modern', sample: 'Fresh start', props: { font: 'jakarta', weight: 800, size: 92, spacing: -0.03, lineHeight: 1.0 } },
  { name: 'Classic', sample: 'The Journal', props: { font: 'playfair', weight: 700, size: 92, lineHeight: 1.02 } },
  { name: 'Luxury', sample: 'Maison', props: { font: 'cinzel', weight: 500, upper: true, spacing: 0.2, size: 72 } },
  { name: 'Script', sample: 'with love', props: { font: 'greatvibes', weight: 400, size: 128, lineHeight: 1.1 } },
  { name: 'Signature', sample: 'Anna Lee', props: { font: 'delafield', weight: 400, size: 150, lineHeight: 1.1 } },
  { name: 'Marker', sample: 'Must see!', props: { font: 'marker', weight: 400, size: 84 } },
  { name: 'Retro', sample: 'Good vibes', props: { font: 'shrikhand', weight: 400, size: 96, lineHeight: 1.05 } },
  { name: 'Thumbnail', sample: 'I tried it', props: { font: 'luckiest', weight: 400, upper: true, size: 116, lineHeight: 1.0, shadow: 0.7 } },
  { name: 'Bubble', sample: 'Yay!', props: { font: 'fredoka', weight: 700, size: 104 } },
  { name: 'Typewriter', sample: 'Dear diary,', props: { font: 'courier', weight: 400, size: 48, lineHeight: 1.3 } },
  // 3D letters for backgrounds with shadows (a wall in the light): `wall` is the preview's backdrop.
  { name: 'Wall letters', sample: 'Because', wall: '#e9e8e4', ink: '#232427', props: { font: 'nunito', weight: 900, size: 132, spacing: -0.01, lineHeight: 1.0, depth: 0.35, cast: 0.85, castDist: 0.4 } },
  { name: 'Paper letters', sample: 'Hello', wall: '#d9d1c4', props: { font: 'fraunces', weight: 800, size: 120, lineHeight: 1.0, color: '#ffffff', depth: 0.3, depthColor: '#d6d0c6', cast: 0.7, castDist: 0.7 } },
  { name: 'Floating', sample: 'Still', wall: '#e3e4e6', ink: '#1b1c20', props: { font: 'dmserif', weight: 400, size: 128, lineHeight: 1.0, cast: 0.9, castDist: 0.9 } },
  { name: 'Retro 3D', sample: 'Pop!', wall: '#2a1f4a', props: { font: 'titan', weight: 400, size: 120, lineHeight: 1.0, color: '#ffd84d', depth: 0.9, depthColor: '#e8467c', cast: 0.45, castDist: 0.3, shadowAngle: 45 } },
];

const SHAPES = [
  { name: 'Rectangle', props: { kind: 'rect' } },
  { name: 'Rounded', props: { kind: 'rect', radius: 48 } },
  { name: 'Circle', props: { kind: 'ellipse' } },
  { name: 'Triangle', props: { kind: 'triangle' } },
  { name: 'Star', props: { kind: 'star' } },
  { name: 'Badge', props: { kind: 'burst' } },
  { name: 'Heart', props: { kind: 'heart' } },
  { name: 'Line', props: { kind: 'line' } },
  { name: 'Arrow', props: { kind: 'arrow' } },
  { name: 'Outline', props: { kind: 'rect', fill: 'none', stroke: 6, radius: 24 } },
  { name: 'Card', props: { kind: 'rect', fill: '#ffffff', radius: 40, shadow: 0.5 } },
  { name: 'Glass card', props: { kind: 'rect', fill: '#ffffff', alpha1: 0.18, radius: 40, stroke: 2, strokeColor: '#ffffff' } },
  { name: 'Fade', props: { kind: 'rect', fill: '#000000', fill2: '#000000', alpha1: 0, alpha2: 0.75, full: 'bottom' } },
  { name: 'Glow', props: { kind: 'ellipse', blur: 60 } },
];

const FRAMES = [
  { name: 'Photo', props: { shape: 'rect' } },
  { name: 'Rounded', props: { shape: 'rect', radius: 40 } },
  { name: 'Circle', props: { shape: 'circle' } },
  { name: 'Arch', props: { shape: 'arch' } },
  { name: 'Pill', props: { shape: 'pill' } },
  { name: 'Polaroid', props: { shape: 'rect', border: 26, borderColor: '#ffffff', shadow: 0.5 } },
  { name: 'Heart', props: { shape: 'heart' } },
];

const STICKERS = [
  { name: 'New', props: { text: 'New', font: 'inter', weight: 700, upper: true, spacing: 0.14, size: 30, bgMode: 'box', bgRadius: 1, bgPad: 0.7, hug: true, accent: true } },
  { name: 'Swipe', props: { text: 'Swipe →', font: 'inter', weight: 700, size: 32, hug: true } },
  { name: 'Page number', props: { text: '{page}/{pages}', font: 'inter', weight: 600, size: 28, bgMode: 'box', bg: '#000000', bgOpacity: 0.35, color: '#ffffff', bgRadius: 1, bgPad: 0.6, hug: true } },
  { name: 'Handle', props: { text: '{handle}', font: 'inter', weight: 600, size: 30, hug: true } },
  { name: 'Link in bio', props: { text: 'Link in bio', font: 'inter', weight: 700, size: 32, bgMode: 'box', bg: '#ffffff', color: '#15151a', bgRadius: 1, bgPad: 0.8, hug: true } },
  { name: 'Sale', props: { text: 'Sale', font: 'anton', weight: 400, upper: true, size: 80, bgMode: 'box', bgRadius: 0.15, bgPad: 0.35, hug: true, accent: true, rot: -6 } },
  { name: 'Limited', props: { text: 'Limited time', font: 'inter', weight: 700, upper: true, spacing: 0.12, size: 26, bgMode: 'box', bg: '#15151a', color: '#ffffff', bgRadius: 0.3, bgPad: 0.6, hug: true } },
  { name: 'Quote', props: { text: '“', font: 'dmserif', size: 240, lineHeight: 0.8, hug: true, accent: 'color' } },
];

export function createPanels({ host, rail, store, actions, board, getBrand, brandKit, account, favorites, onUpload, getUploads, removeUpload, onEditStudio, onChange, onCollageSettings }) {
  const views = new Map();
  let current = '';
  let lastKind = '';

  const railBtns = VIEWS.map((v) => {
    const b = h('button', { type: 'button', class: 'rail-btn', 'data-view': v.id, title: v.label, onclick: () => setView(current === v.id && !document.body.classList.contains('left-collapsed') ? '' : v.id) },
      icon(v.icon, 20), h('span', { class: 'rail-label' }, v.label));
    return b;
  });
  rail.prepend(...railBtns);

  function view(id, title, ...body) {
    const head = h('header', { class: 'view-head' }, h('div', { class: 'view-title-row' }, h('h2', { class: 'view-title' }, title)));
    const el = h('section', { class: 'panel-view', 'data-view': id }, head, ...body);
    host.append(el);
    views.set(id, { el, head });
    return { el, head };
  }

  function setView(id) {
    const collapse = !id;
    document.body.classList.toggle('left-collapsed', collapse);
    if (collapse) {
      railBtns.forEach((b) => b.classList.remove('active'));
      onChange?.('view');
      return;
    }
    current = id;
    document.body.dataset.lview = id;
    railBtns.forEach((b) => b.classList.toggle('active', b.dataset.view === id));
    for (const [k, v] of views) v.el.classList.toggle('active', k === id);
    if (id === 'templates') templatesUi.show();
    if (id === 'text') textUi.show();
    if (id === 'elements') elementsUi.show();
    if (id === 'background') bgUi.show();
    if (id === 'layers') layersUi.sync();
    if (id === 'brand') brandUi.sync();
    try {
      localStorage.setItem('hueloop:layout:view', id);
    } catch {
      /* storage unavailable */
    }
    onChange?.('view');
  }

  // ================================================================ templates

  const templatesUi = (() => {
    let tab = 'single';
    let cat = 'all';
    let count = 'all';
    // A kind of collage (shapes, with words, for stories), on top of the number of photos.
    let kind = '';
    // A niche kit (Beauty & makeup…): its own templates and carousels, shown on their own
    // backgrounds unless you'd rather see them on yours.
    let niche = '';
    let tag = 'all';
    let ownBg = true;
    // "All" and a button that opens a grid of every kit (with how many templates each has).
    const kitCount = (id) => TEMPLATES.filter((t) => t.niche === id).length + CAROUSELS.filter((c) => c.niche === id).length;
    const kitName = h('span', null, 'Kits for your business');
    const kitBtn = h('button', { type: 'button', class: 'lp-niche lp-kit-btn', 'aria-expanded': 'false', onclick: () => toggleKits() }, icon('sparkles', 14), kitName, h('span', { class: 'lp-niche-new' }, 'New'), icon('chevron', 12));
    const kitMenu = h('div', { class: 'lp-kit-menu', hidden: true, role: 'menu' }, NICHES.map((n) => h('button', { type: 'button', class: 'lp-kit', role: 'menuitem', 'data-niche': n.id, onclick: () => {
      toggleKits(false);
      setNiche(n.id);
    } }, h('img', { class: 'lp-kit-img', src: kitCover(n.id), alt: '', loading: 'lazy', decoding: 'async' }),
    h('span', { class: 'lp-kit-ic' }, icon(n.icon, 13)),
    h('span', { class: 'lp-kit-check', 'aria-hidden': 'true' }, icon('check', 11)),
    h('span', { class: 'lp-kit-t' }, h('b', null, n.name), h('small', null, `${kitCount(n.id)} designs`)))));
    function toggleKits(v = kitMenu.hidden) {
      kitMenu.hidden = !v;
      kitBtn.setAttribute('aria-expanded', String(v));
      // On a phone the open list takes the sheet and scrolls in it (the rest waits underneath).
      viewEl.classList.toggle('kits-open', v);
      if (v) kitMenu.scrollTop = 0;
    }
    const nicheRow = h('div', { class: 'lp-niches', role: 'group', 'aria-label': 'Templates for' },
      h('button', { type: 'button', class: 'lp-niche', 'data-niche': '', onclick: () => {
        toggleKits(false);
        setNiche('');
      }, title: 'All templates' }, icon('layout', 14), 'All'), kitBtn);
    const tagChips = h('div', { class: 'cat-strip lp-cats' });
    const ownIn = h('input', { type: 'checkbox', role: 'switch', checked: true });
    ownIn.addEventListener('change', () => {
      ownBg = ownIn.checked;
      render();
    });
    const ownRow = h('label', { class: 'ctl ctl-inline ctl-toggle lp-own-bg', title: 'Off: see and use these templates on your own background' },
      h('span', { class: 'ctl-label' }, 'With their backgrounds'), h('span', { class: 'switch' }, ownIn, h('span', { class: 'switch-knob' })));
    const nicheBgs = h('div', { class: 'lp-niche-bgs' });
    // The kit picked: its picture as a header, with what it's for and how much is in it.
    const heroImg = h('img', { class: 'lp-kit-hero-img', alt: '' });
    const heroName = h('b');
    const heroText = h('span');
    const heroCount = h('small');
    const hero = h('div', { class: 'lp-kit-hero', hidden: true }, heroImg, h('div', { class: 'lp-kit-hero-t' }, heroCount, heroName, heroText));
    const nicheBox = h('div', { class: 'lp-niche-box' }, h('div', { class: 'subhead' }, 'Backgrounds for this kit'), nicheBgs, ownRow);
    const tabs = h('div', { class: 'segmented lp-tabs' },
      ...[['single', 'Single page'], ['collage', 'Collages'], ['carousel', 'Carousels']].map(([v, l]) => h('button', { type: 'button', class: 'seg-btn', 'data-v': v, onclick: () => setTab(v) }, l)));
    const chips = h('div', { class: 'cat-strip lp-cats' }, TEMPLATE_CATS.map((c) => h('button', { type: 'button', class: 'filter-chip', 'data-cat': c.id, onclick: () => setCat(c.id) }, c.label)));
    // Collages made for stories, and by how many photos they hold.
    const pc = (t) => t.photos || 0;
    const COUNTS = [['all', 'All', () => true], ['2', '2 photos', (t) => pc(t) === 2], ['3', '3', (t) => pc(t) === 3], ['4', '4', (t) => pc(t) === 4], ['5', '5', (t) => pc(t) === 5], ['6', '6', (t) => pc(t) === 6], ['7', '7+', (t) => pc(t) >= 7]];
    // These go with a number: 3 then Shapes shows the shaped collages for 3 photos.
    const KINDS = [['shapes', 'Shapes', (t) => !!t.shaped], ['words', 'With words', (t) => !t.kit], ['story', 'For stories', (t) => !!t.story]];
    // With all of them shown, the library's collages come in sections by how many photos they
    // hold, then the ones with words, frames and stickers.
    const SECTIONS = [['2 photos', (t) => pc(t) === 2], ['3 photos', (t) => pc(t) === 3], ['4 photos', (t) => pc(t) === 4], ['5 photos', (t) => pc(t) === 5], ['6 photos', (t) => pc(t) === 6], ['7 to 9 photos', (t) => pc(t) >= 7 && pc(t) <= 9], ['10 photos or more', (t) => pc(t) >= 10]];
    const counts = h('div', { class: 'cat-strip lp-cats' },
      COUNTS.map(([id, label]) => h('button', { type: 'button', class: 'filter-chip', 'data-count': id, onclick: () => {
        count = id;
        // "All" is all of them: no kind either.
        if (id === 'all') kind = '';
        render();
      } }, label)),
      h('span', { class: 'lp-cats-sep', 'aria-hidden': 'true' }),
      KINDS.map(([id, label]) => h('button', { type: 'button', class: 'filter-chip', 'data-kind': id, 'aria-pressed': 'false', onclick: () => {
        kind = kind === id ? '' : id;
        render();
      } }, label)));
    const fillBtn = h('button', { type: 'button', class: 'btn small lp-fill', onclick: () => photosUi.pick() }, icon('upload', 14), 'Add photos to fill the frames');
    // Phones and tablets: the collage's own settings (photos, edges, shape, spacing, variations)
    // are a sheet of their own; this opens it. (Computers show them on the right all along.)
    const editBtn = h('button', { type: 'button', class: 'btn small lp-coll-edit', onclick: () => onCollageSettings?.() }, icon('sliders', 14), 'Customize this collage');
    const collActs = h('div', { class: 'lp-coll-acts' }, editBtn, fillBtn);
    const hint = h('p', { class: 'note lp-hint' });
    const grid = h('div', { class: 'lp-tpl-grid' });
    const body = h('div', { class: 'view-body lp-pad' }, hero, hint, nicheBox, collActs, grid);
    const { el: viewEl, head } = view('templates', 'Templates', body);
    function syncEdit() {
      editBtn.hidden = tab !== 'collage' || !!niche || !actions.collageOf(store.doc, store.page);
    }
    head.append(nicheRow, kitMenu, tabs, chips, tagChips, counts);

    const cache = new Map(); // key -> object URL of the thumbnail
    let queue = [];
    let busy = false;
    const io = new IntersectionObserver((entries) => {
      for (const e of entries) if (e.isIntersecting) enqueue(e.target);
    }, { root: body, rootMargin: '200px' });

    function setTab(v) {
      tab = v;
      render();
    }
    function setCat(v) {
      cat = v;
      render();
    }
    function setNiche(id, tabV = '') {
      niche = id;
      tag = 'all';
      if (tabV) tab = tabV;
      if (niche && tab === 'collage') tab = 'single';
      const n = nicheById(niche);
      tagChips.replaceChildren(...(n ? n.tags : []).map((t) => h('button', { type: 'button', class: 'filter-chip', 'data-tag': t.id, onclick: () => {
        tag = t.id;
        render();
      } }, t.label)));
      nicheBgs.replaceChildren(...(n ? n.bgs : []).map((id) => {
        const p = SCENE_PRESETS.find((x) => x.id === id);
        if (!p) return null;
        return h('button', { type: 'button', class: 'lp-sug', title: `Use ${p.name} on every page`, onclick: () => { actions.setBackground(presetBg(p.id), 'all'); trackPreset('pick', p.id); } },
          h('img', { src: staticThumb(p) || '', alt: '', loading: 'lazy' }), h('span', null, p.name));
      }).filter(Boolean));
      render();
    }
    /** Is this tile shown (and used) on its own background? */
    const onOwn = (t) => !!(t.bgs?.length && (t.own || (niche && ownBg && t.niche)));
    const ownDoc = (t, d, pages) => ({ ...d, bg: presetBg(t.bgs[0]), seamless: !!t.seamless, pages: pages.map((p) => ({ ...p, bg: null })) });
    function tileSize() {
      const d = store.doc;
      const w = 150;
      return { w, h: Math.round((w * d.h) / d.w) };
    }
    function keyFor(t) {
      const d = store.doc;
      const i = store.page;
      const bg = onOwn(t) ? `own:${t.bgs[0]}` : bgKey(pageBg(d, d.pages[i]));
      return [t.id, tab, d.w, d.h, bg, d.seamless, brandKey(getBrand()), JSON.stringify(d.pages[i].collage)].join('|');
    }
    /** Collages that pass the filter; on a story, the ones made for stories come first. */
    function collageList(fits) {
      const list = TEMPLATES.filter((t) => t.cat === 'collage' && !t.hidden && fits(t));
      return store.doc.h / store.doc.w > 1.6 ? [2, 1, 0].flatMap((r) => list.filter((t) => (t.story || 0) === r)) : list;
    }
    function render() {
      queue = [];
      const n = nicheById(niche);
      tabs.querySelectorAll('.seg-btn').forEach((b) => {
        b.classList.toggle('active', b.dataset.v === tab);
        b.hidden = !!n && b.dataset.v === 'collage';
      });
      nicheRow.querySelector('.lp-niche[data-niche=""]').classList.toggle('active', !niche);
      kitBtn.classList.toggle('active', !!niche);
      kitName.textContent = n ? n.name : 'Kits for your business';
      kitMenu.querySelectorAll('.lp-kit').forEach((b) => b.classList.toggle('active', b.dataset.niche === niche));
      chips.hidden = tab !== 'single' || !!n;
      tagChips.hidden = !n;
      nicheBox.hidden = !n;
      hero.hidden = !n;
      hint.hidden = !!n;
      if (n) {
        if (heroImg.dataset.kit !== n.id) {
          heroImg.src = kitCover(n.id);
          heroImg.dataset.kit = n.id;
        }
        heroName.textContent = n.name;
        heroText.textContent = n.blurb;
        const t = TEMPLATES.filter((x) => x.niche === n.id).length;
        const c = CAROUSELS.filter((x) => x.niche === n.id).length;
        heroCount.textContent = `${t} templates${c ? ` · ${c} carousels` : ''}`;
      }
      counts.hidden = tab !== 'collage';
      fillBtn.hidden = tab !== 'collage';
      collActs.hidden = tab !== 'collage' || !!n;
      syncEdit();
      chips.querySelectorAll('.filter-chip').forEach((b) => b.classList.toggle('active', b.dataset.cat === cat));
      tagChips.querySelectorAll('.filter-chip').forEach((b) => b.classList.toggle('active', b.dataset.tag === tag));
      counts.querySelectorAll('.filter-chip[data-count]').forEach((b) => b.classList.toggle('active', b.dataset.count === count && !(count === 'all' && kind)));
      counts.querySelectorAll('.filter-chip[data-kind]').forEach((b) => {
        b.classList.toggle('active', b.dataset.kind === kind);
        b.setAttribute('aria-pressed', String(b.dataset.kind === kind));
      });
      const byCount = COUNTS.find((c) => c[0] === count)?.[2] || (() => true);
      const byKind = KINDS.find((c) => c[0] === kind)?.[2] || (() => true);
      const fits = (t) => byCount(t) && byKind(t);
      const inKit = (t) => t.niche === niche && (tag === 'all' || t.tag === tag);
      const list = n ? (tab === 'carousel' ? CAROUSELS : TEMPLATES).filter(inKit)
        : tab === 'single' ? TEMPLATES.filter((t) => t.cat !== 'collage' && !t.niche && (cat === 'all' || t.cat === cat))
          : tab === 'collage' ? collageList(fits) : CAROUSELS.filter((c) => !c.niche);
      hint.textContent = n
        ? n.blurb
        : tab === 'single'
          ? 'Templates are drawn on your background and pick readable text colors for it. Click one to use it on this page.'
          : tab === 'collage'
            ? 'Photo collages on your background. Add several photos at once and they fill the frames in order; drag one photo onto another to swap them. Pick one, then change it: more or fewer photos, the edges, the shape, spacing and corners, or one of its variations.'
            : 'A whole carousel: a cover, content pages and an end page. Set how many pages below the board.';
      if (!list.length) {
        const what = tab === 'collage' && kind ? `${KINDS.find((c) => c[0] === kind)[1].toLowerCase()} collages` : '';
        const many = tab === 'collage' && count !== 'all' ? ` for ${COUNTS.find((c) => c[0] === count)[1].replace(' photos', '')} photos` : '';
        grid.replaceChildren(h('p', { class: 'note' }, what ? `No ${what}${many} yet: try another number of photos.` : 'Nothing here yet.'));
        return;
      }
      const { w, h: th } = tileSize();
      grid.classList.toggle('carousel', tab === 'carousel');
      grid.classList.toggle('collages', tab === 'collage');
      grid.classList.toggle('tall', store.doc.h / store.doc.w > 1.6);
      const current = store.doc.pages[store.page]?.template;
      const tile = (t) => {
        const img = h('img', { alt: '', width: tab === 'carousel' ? w * 2 : w, height: th, decoding: 'async' });
        img.dataset.tid = t.id;
        const k = keyFor(t);
        if (cache.has(k)) img.src = cache.get(k);
        else io.observe(img);
        const n = tab === 'carousel' ? (store.doc.pages.length > 1 ? store.doc.pages.length : t.count) : 0;
        const note = n ? `${n} pages` : tab === 'collage' && t.photos ? `${t.photos} photos` : '';
        return h('button', {
          type: 'button', class: `lp-tpl${tab === 'collage' && t.id === current ? ' active' : ''}`, title: t.name,
          onclick: () => {
            const opts = onOwn(t) ? { bg: presetBg(t.bgs[0]) } : {};
            if (tab === 'carousel') actions.applyCarousel(t.id, undefined, opts);
            else actions.applyTemplate(t.id, opts);
          },
        },
        h('span', { class: 'lp-tpl-img' }, img, t.seamless ? h('span', { class: 'lp-chip-seam' }, 'Seamless') : null),
        h('span', { class: 'lp-tpl-name' }, t.name, note ? h('span', { class: 'lp-tpl-n' }, note) : null));
      };
      if (tab === 'collage' && !n && count === 'all' && !kind) {
        const head = (label, k) => h('div', { class: 'lp-tpl-sec' }, h('span', null, label), h('span', { class: 'lp-tpl-n' }, String(k)));
        const parts = [];
        for (const [label, fits] of SECTIONS) {
          const ts = list.filter((t) => t.kit && fits(t));
          if (ts.length) parts.push(head(label, ts.length), ...ts.map(tile));
        }
        const words = list.filter((t) => !t.kit);
        if (words.length) parts.push(head('With words and frames', words.length), ...words.map(tile));
        grid.replaceChildren(...parts);
      } else grid.replaceChildren(...list.map(tile));
    }
    function enqueue(img) {
      io.unobserve(img);
      queue.push(img);
      if (!busy) pump();
    }
    function pump() {
      const img = queue.shift();
      if (!img) {
        busy = false;
        return;
      }
      busy = true;
      // Always go on to the next one: the queue only holds tiles of the current list (render()
      // empties it), and tiles queued while an old one was drawing are waiting for this.
      draw(img).catch((e) => console.warn('Template thumbnail', e)).finally(() => idle(pump));
    }
    async function draw(img) {
      const id = img.dataset.tid;
      const t = tab === 'carousel' ? carouselById(id) : templateById(id);
      if (!t) return;
      await fontsFor(t);
      await thumbnailsFree(); // not while the page you work on is still starting
      const d0 = store.doc;
      const own = onOwn(t);
      const { w, h: th } = tileSize();
      const k = keyFor(t);
      const c = document.createElement('canvas');
      const s = dpr();
      if (tab === 'carousel') {
        // The cover and the first content page side by side.
        const d = d0;
        const pages = carouselRoles(Math.max(3, t.count)).slice(0, 2).map((r, i) => ({ ...d.pages[0], id: `t${i}`, bg: d.seamless ? null : d.pages[store.page].bg, role: r.role, k: r.k || 0, elements: [] }));
        const tmp = own ? ownDoc(t, d, pages) : { ...d, seamless: !!t.seamless, pages };
        tmp.pages.forEach((p, i) => (p.elements = buildPage(actions.themeFor(i, tmp), { carousel: t.id, role: p.role, k: p.k })));
        await picturesReady(tmp.pages);
        c.width = w * 2 * s;
        c.height = th * s;
        const ctx = c.getContext('2d', { willReadFrequently: true });
        for (let i = 0; i < 2; i++) {
          ctx.save();
          ctx.translate(i * w * s, 0);
          ctx.drawImage(await pageStill(tmp, i, w * s, th * s), 0, 0);
          drawPage(ctx, tmp, i, { scale: (w * s) / d.w, brand: getBrand(), frames: true, labels: true, pxRatio: s });
          ctx.restore();
        }
      } else {
        const d = own ? ownDoc(t, d0, [d0.pages[store.page]]) : d0;
        const i = own ? 0 : store.page;
        const els = buildPage(actions.themeFor(i, d), { template: t.id });
        const tmp = { ...d, seamless: false, pages: [{ ...d.pages[i], elements: els }] };
        await picturesReady(tmp.pages);
        c.width = w * s;
        c.height = th * s;
        const ctx = c.getContext('2d', { willReadFrequently: true });
        ctx.drawImage(await pageStill(d, i, w * s, th * s), 0, 0);
        drawPage(ctx, tmp, 0, { scale: (w * s) / d.w, brand: getBrand(), frames: true, labels: true, pxRatio: s });
      }
      // The canvas is kept in memory (not on the GPU), so encoding it doesn't wait for the live
      // background's frames, and toBlob encodes off the main thread.
      const blob = await new Promise((resolve) => c.toBlob(resolve, 'image/jpeg', 0.85));
      if (!blob) return;
      const url = URL.createObjectURL(blob);
      cache.set(k, url);
      if (cache.size > 300) {
        const old = cache.keys().next().value;
        URL.revokeObjectURL(cache.get(old));
        cache.delete(old);
      }
      img.src = url;
    }
    let refreshTimer = 0;
    return {
      show() {
        if (!grid.childElementCount) {
          const d = store.doc;
          const kit = (d.carousel && carouselById(d.carousel)?.niche) || (d.pages[store.page]?.template && templateById(d.pages[store.page].template)?.niche) || '';
          if (d.pages.length > 1) tab = 'carousel';
          else if (actions.collageOf(d, store.page)) tab = 'collage';
          if (kit) {
            setNiche(kit);
            return;
          }
        }
        render();
      },
      /** The background, format or your details changed: draw the thumbnails again. */
      refresh() {
        clearTimeout(refreshTimer);
        refreshTimer = setTimeout(() => current === 'templates' && render(), 400);
      },
      setTab,
      setNiche,
      syncEdit,
    };
  })();

  // ================================================================ photos

  const photosUi = (() => {
    const input = h('input', { type: 'file', accept: 'image/*,video/mp4,video/quicktime,video/webm,.mov,.m4v', multiple: true, hidden: true });
    input.addEventListener('change', () => {
      onUpload([...input.files]);
      input.value = '';
    });
    const drop = h('button', { type: 'button', class: 'lp-drop', onclick: () => input.click() },
      icon('upload', 22), h('b', null, 'Upload photos or videos'), h('span', null, 'or drop them anywhere on the page'));
    const limits = h('details', { class: 'lp-limits' },
      h('summary', null, 'What you can upload'),
      h('ul', null,
        h('li', null, h('b', null, 'Photos: '), 'JPG, PNG, WebP, AVIF, GIF or HEIC (where your browser opens it), up to 50 MB each, 30 at a time. Big ones are kept at 3840 px on the long side, sharp enough for any export.'),
        h('li', null, h('b', null, 'Videos: '), `MP4, MOV or WebM, up to ${VIDEO_LIMITS.bytes / 1024 / 1024} MB and ${VIDEO_LIMITS.seconds / 60} minutes each. A frame plays up to ${VIDEO_LIMITS.use} seconds of a clip (you choose which part), and a layout up to ${VIDEO_LIMITS.perLayout} videos.`),
        h('li', null, 'Everything stays in this browser: nothing is uploaded to a server.')));
    const mine = h('div', { class: 'lp-photo-grid' });
    const mineHead = h('div', { class: 'subhead' }, 'Your photos and videos');
    const body = h('div', { class: 'view-body lp-pad' },
      input, drop, limits,
      h('p', { class: 'note' }, 'Click a photo or video to add it, or to put it in the frame you selected. Drag one onto a frame to fill it. Double-click one on the page to move it inside its frame. Template frames are black until your photo goes in.'),
      mineHead, mine);
    view('photos', 'Photos', body);

    function photoTile(src, url, removable) {
      const img = h('img', { src: url, alt: '', loading: 'lazy', draggable: 'false' });
      const clip = isVideo(src) ? clipOf(src) : null;
      const b = h('button', { type: 'button', class: 'lp-photo', draggable: 'true', title: clip ? `Add this video (${clip.name})` : 'Add this photo', onclick: () => actions.addPhoto(src) },
        img, clip ? h('span', { class: 'lp-vid-badge' }, icon('play', 10), clock(clip.duration)) : null);
      b.addEventListener('dragstart', (e) => {
        e.dataTransfer.setData('text/x-hueloop-src', src);
        e.dataTransfer.effectAllowed = 'copy';
      });
      const wrap = h('div', { class: 'lp-photo-wrap' }, b);
      if (removable) {
        wrap.append(h('button', { type: 'button', class: 'lp-photo-x', title: 'Remove from your photos', 'aria-label': 'Remove', onclick: () => removeUpload(src) }, icon('close', 12)));
      }
      return wrap;
    }
    function sync() {
      const ids = getUploads().filter((id) => (isVideo(id) ? clipOf(id) : getAsset(id)));
      mine.replaceChildren(...ids.map((id) => photoTile(id, isVideo(id) ? clipOf(id).poster : getAsset(id).url, true)));
      mineHead.hidden = !ids.length;
      mine.hidden = !ids.length;
    }
    sync();
    return { sync, pick: () => input.click() };
  })();

  // ================================================================ text

  const textUi = (() => {
    const quick = [
      ['Add a heading', { text: 'Add a heading', size: 96, weight: 800, spacing: -0.02, lineHeight: 1.02 }],
      ['Add a subheading', { text: 'Add a subheading', size: 54, weight: 600, lineHeight: 1.1 }],
      ['Add body text', { text: 'Add a little bit of body text', size: 36, weight: 400, lineHeight: 1.42 }],
      ['Add a label', { text: 'Label', size: 26, weight: 650, upper: true, spacing: 0.18 }],
    ].map(([label, props], i) => h('button', { type: 'button', class: `lp-addtext t${i}`, onclick: () => actions.addText(props) }, label));
    const styles = h('div', { class: 'lp-styles' }, TEXT_STYLES.map((s) => {
      const f = FONTS.find((x) => x.id === s.props.font);
      const p = s.props;
      const prev = h('span', { class: 'lp-style-prev' }, p.upper ? s.sample.toUpperCase() : s.sample);
      Object.assign(prev.style, {
        fontFamily: f?.css, fontWeight: String(p.weight), fontStyle: p.italic ? 'italic' : 'normal',
        letterSpacing: p.spacing ? `${p.spacing}em` : '', fontSize: p.size > 90 ? '22px' : p.size < 40 ? '14px' : '19px',
      });
      if (p.bgMode === 'line' || p.bgMode === 'box') Object.assign(prev.style, { background: p.bg || '#fff', color: p.color || '#15151a', padding: '2px 8px', borderRadius: p.bgRadius >= 1 ? '99px' : '4px' });
      if (p.glow) prev.style.textShadow = `0 0 10px ${p.glowColor}`;
      if (s.wall) {
        // 3D letters: their sides and their shadow, drawn with text shadows on a little wall.
        const a = ((p.shadowAngle ?? 50) * Math.PI) / 180;
        const [dx, dy] = [Math.cos(a), Math.sin(a)];
        const color = p.color || s.ink;
        const side = p.depthColor || sideColor(color);
        const n = Math.round((p.depth || 0) * 6);
        const at = (d) => `${(dx * d).toFixed(2)}px ${(dy * d).toFixed(2)}px`;
        const layers = Array.from({ length: n }, (_, i) => `${at((i + 1) * 0.5)} 0 ${side}`);
        if (p.cast) layers.push(`${at(n * 0.5 + 1.5 + 4 * (p.castDist ?? 0.5))} ${(1.5 + 4 * (p.castDist ?? 0.5)).toFixed(1)}px rgba(0, 0, 0, ${(0.4 * p.cast).toFixed(2)})`);
        Object.assign(prev.style, { color, background: s.wall, padding: '2px 12px 4px 8px', borderRadius: '6px', textShadow: layers.join(', ') });
      }
      return h('button', { type: 'button', class: 'lp-style', title: s.name, onclick: () => addStyled(s) }, prev, h('span', { class: 'lp-style-name' }, s.name));
    }));
    const who = h('b');
    const brandBox = h('div', { class: 'lp-brand' },
      h('p', { class: 'note' }, 'Templates fill in your details from your brand kit. In any text, {name}, {handle} and {site} become them, and {page}/{pages} the page number.'),
      h('div', { class: 'lp-token-row' },
        ...[['{handle}', 'Handle'], ['{name}', 'Name'], ['{site}', 'Website'], ['{page}/{pages}', 'Page number']].map(([t, l]) =>
          h('button', { type: 'button', class: 'filter-chip', onclick: () => actions.addText({ text: t, size: 30, weight: 600, hug: true }) }, `+ ${l}`))),
      h('button', { type: 'button', class: 'btn small lp-brand-edit', onclick: () => setView('brand') }, icon('brand', 14), h('span', null, 'Brand kit: '), who));
    const body = h('div', { class: 'view-body lp-pad' },
      h('div', { class: 'lp-addtexts' }, quick),
      h('div', { class: 'subhead' }, 'Text styles'),
      styles,
      h('div', { class: 'subhead' }, 'Your details'),
      brandBox);
    view('text', 'Text', body);
    function addStyled(s) {
      const p = { ...s.props };
      const T = actions.themeFor(store.page);
      if (p.accent) {
        p.bg = T.accent;
        p.color = T.onAccent;
        if (p.accent === 'color') p.color = T.accent;
      }
      delete p.accent;
      actions.addText({ text: s.sample, ...p });
    }
    function sync() {
      const b = getBrand();
      who.textContent = [b.name, b.handle].filter(Boolean).join(' · ') || 'add your details';
    }
    sync();
    let fontsAsked = false;
    return {
      sync,
      addStyled,
      /** The styles' fonts are loaded the first time the Text panel is opened. */
      show() {
        if (fontsAsked) return;
        fontsAsked = true;
        TEXT_STYLES.forEach((st) => loadFont(st.props.font, st.props.weight, st.props.italic));
      },
    };
  })();

  // ================================================================ elements

  const elementsUi = (() => {
    function tile(def, draw, onPick, cls = '') {
      const c = h('canvas', { width: 64 * dpr(), height: 64 * dpr() });
      const ctx = c.getContext('2d');
      ctx.scale(dpr(), dpr());
      draw(ctx);
      return h('button', { type: 'button', class: `lp-el ${cls}`, title: def.name, onclick: onPick }, c, h('span', null, def.name));
    }
    const shapeTiles = SHAPES.map((s) => tile(s, (ctx) => {
      const p = { ...s.props };
      const el = makeElement('shape', { ...p, fill: p.fill ?? '#ffffff', x: 10, y: 10, w: 44, h: 44 });
      if (p.kind === 'line') Object.assign(el, { y: 29, h: 6 });
      if (p.kind === 'arrow') Object.assign(el, { y: 20, h: 24 });
      if (p.stroke) el.stroke = 3;
      if (p.radius) el.radius = 10;
      if (p.blur) el.blur = 8;
      if (p.full) Object.assign(el, { x: 8, y: 8, w: 48, h: 48, fill: '#ffffff', fill2: '#ffffff' });
      drawElement(ctx, el);
    }, () => addShape(s.props)));
    const drawFrame = (f) => (ctx) => {
      const el = makeElement('photo', { ...f.props, src: 'sample:sunset-glow', x: 12, y: 10, w: 40, h: 44, radius: f.props.radius ? 9 : 0, border: f.props.border ? 4 : 0 });
      if (f.props.shape === 'circle' || f.props.shape === 'heart') Object.assign(el, { y: 12, h: 40 });
      drawElement(ctx, el, { editor: true });
    };
    const frameTiles = FRAMES.map((f) => tile(f, drawFrame(f), () => addFrame(f.props), 'lp-el-frame'));
    // The sample picture loads after the tiles are first drawn: draw them again once it's in.
    getAsset('sample:sunset-glow')?.promise.then(() => frameTiles.forEach((t, i) => {
      const c = t.querySelector('canvas');
      const ctx = c.getContext('2d');
      ctx.setTransform(dpr(), 0, 0, dpr(), 0, 0);
      ctx.clearRect(0, 0, 64, 64);
      drawFrame(FRAMES[i])(ctx);
    }));
    const iconTiles = Object.entries(GLYPHS).map(([k, g]) => tile({ name: g.label }, (ctx) => {
      drawElement(ctx, makeElement('icon', { glyph: k, x: 14, y: 14, w: 36, h: 36, color: '#ffffff', weight: 1.8, filled: !!g.fill }));
    }, () => actions.addIcon(k, { filled: !!g.fill }), 'lp-el-icon'));
    const stickerTiles = STICKERS.map((s) => {
      const b = h('button', { type: 'button', class: 'lp-sticker', onclick: () => textUi.addStyled({ sample: s.props.text, props: { ...s.props } }) }, s.name);
      return b;
    });
    // 3D shapes: real renders of each, made the first time the panel is opened.
    const solidTiles = SOLID_SHAPES.map(([shape, label, ch]) => {
      const img = h('img', { alt: '', width: 64, height: 64, hidden: true });
      const b = h('button', { type: 'button', class: 'lp-el lp-el-solid', title: `3D ${label.toLowerCase()}: bends and reflects the background`, onclick: () => actions.addSolid(shape) },
        h('span', { class: 'lp-solid-img' }, h('span', { class: 'lp-solid-ch' }, ch), img), h('span', null, label));
      return { b, img, shape };
    });
    let solidsAsked = false;
    async function drawSolids() {
      if (solidsAsked) return;
      solidsAsked = true;
      const base = presetBg('aura-cotton-candy');
      for (const t of solidTiles) {
        try {
          const S = 128;
          const s = { ...base, elements: [solidObject(makeElement('solid', { shape: t.shape, material: t.shape === 'cube' || t.shape === 'star' ? 'chrome' : 'glass', x: 10, y: 10, w: S - 20, h: S - 20 }), 0, S, S)] };
          s.canvas = { ...s.canvas, width: S, height: S };
          t.img.src = await renderThumbnailAsync(s, S, S, 0.12);
          t.img.hidden = false;
        } catch (e) {
          console.warn('3D shape tile', e);
        }
        await new Promise((r) => idle(r));
      }
    }
    const body = h('div', { class: 'view-body lp-pad' },
      h('div', { class: 'subhead' }, 'Shapes'), h('div', { class: 'lp-el-grid' }, shapeTiles),
      h('div', { class: 'subhead' }, '3D shapes'),
      h('p', { class: 'note' }, 'Glass, chrome, clay or rainbow: they bend and mirror your background, and turn when it plays. They sit in the background, behind photos and text.'),
      h('div', { class: 'lp-el-grid' }, solidTiles.map((t) => t.b)),
      h('div', { class: 'subhead' }, 'Photo frames'), h('div', { class: 'lp-el-grid' }, frameTiles),
      h('div', { class: 'subhead' }, 'Stickers'), h('div', { class: 'lp-sticker-grid' }, stickerTiles),
      h('div', { class: 'subhead' }, 'Icons'), h('div', { class: 'lp-el-grid icons' }, iconTiles));
    view('elements', 'Elements', body);

    function addShape(p) {
      const d = store.doc;
      const u = Math.min(d.w, d.h) / 1080;
      const props = { ...p };
      if (props.radius) props.radius *= u;
      if (props.stroke) props.stroke *= u;
      if (props.blur) props.blur *= u;
      if (props.full === 'bottom') {
        delete props.full;
        return actions.addShape({ ...props, x: 0, y: d.h * 0.45, w: d.w, h: d.h * 0.55 });
      }
      if (props.kind === 'rect' && props.fill === '#ffffff' && props.radius) return actions.addShape({ ...props, w: Math.round(d.w * 0.8), h: Math.round(d.h * 0.4) });
      if (props.blur) return actions.addShape({ ...props, fill: actions.themeFor(store.page).accent, w: Math.round(d.w * 0.6), h: Math.round(d.w * 0.6) });
      return actions.addShape(props);
    }
    function addFrame(p) {
      const d = store.doc;
      const u = Math.min(d.w, d.h) / 1080;
      const round = p.shape === 'circle' || p.shape === 'heart';
      const w = Math.round(d.w * (round ? 0.46 : 0.6));
      const hh = round ? w : Math.round(w * 1.2);
      actions.add('photo', { ...p, src: '', w, h: hh, radius: (p.radius || 0) * u, border: (p.border || 0) * u });
    }
    return { show: drawSolids };
  })();
  void elementsUi;

  // ================================================================ background

  const bgUi = (() => {
    let tab = 'presets';
    let scope = 'all';
    const tabs = h('div', { class: 'segmented lp-tabs' },
      ...[['presets', 'Backgrounds'], ['adjust', 'Adjust']].map(([v, l]) => h('button', { type: 'button', class: 'seg-btn', 'data-v': v, onclick: () => setTab(v) }, l)));
    const presetHost = h('div', { class: 'lp-bg-presets' });
    const adjust = h('div', { class: 'view-body lp-pad lp-bg-adjust' });

    // ---- no design: a plain color (white, black, any color)
    const PLAIN = [['#ffffff', 'White'], ['#f4efe6', 'Cream'], ['#e6e6eb', 'Light gray'], ['#1b1b21', 'Charcoal'], ['#000000', 'Black']];
    const undoable = { action: { label: 'Undo', run: () => store.undo() } };
    const plainPick = h('input', { type: 'color', value: '#ffffff', 'aria-label': 'Any plain color', title: 'Any color' });
    plainPick.addEventListener('input', () => livePlain(plainPick.value));
    plainPick.addEventListener('change', () => donePlain());
    const plainSw = PLAIN.map(([c, name]) => h('button', { type: 'button', class: 'lp-plain-sw', 'data-c': c, title: name, 'aria-label': `Plain ${name.toLowerCase()}`, style: { background: c },
      onclick: () => applyBg(plainBg(c, `Plain ${name.toLowerCase()}`), undoable) }));
    const plainAny = h('label', { class: 'lp-plain-sw any', title: 'Any color' }, icon('plus', 14), plainPick);
    const plainBox = h('div', { class: 'lp-plain' },
      h('div', { class: 'lp-plain-head' }, h('b', null, 'No background'), h('small', null, 'A plain color instead')),
      h('div', { class: 'lp-plain-row' }, ...plainSw, plainAny));
    const { head } = view('background', 'Background', plainBox, presetHost, adjust);
    head.append(tabs);
    /** A plain color as you pick it: the first change is one undo step, the rest follow live. */
    function livePlain(c) {
      const t = target().state;
      if (!plainColor(t)) {
        actions.setBackground(plainBg(c), scope);
        return;
      }
      // The color field being dragged stays as it is (not built again for the new color).
      writing = true;
      try {
        store.update(() => {
          t.gradient.stops.forEach((st) => (st.color = c));
          t.name = 'Plain color';
        }, { kind: 'bg', commit: false });
      } finally {
        writing = false;
      }
      bound = `${target().key}|${bgKey(target().state)}`;
    }
    function donePlain() {
      actions.recolorPages(scope === 'page' && !store.doc.seamless ? [store.page] : null);
      store.commit();
    }

    // ---- presets: the studio's preset browser
    // A photo that covers the whole page hides the background: say so, or it looks like nothing happened.
    function applyBg(state, o = {}) {
      const r = actions.setBackground(state, scope);
      if (r?.covered) toast(`Background · ${state.name}. A photo covers this page, so it doesn’t show: make the photo smaller, or pick a template with room for the background.`, { ms: 5200, ...o });
      else toast(`Background · ${state.name}`, o);
    }
    // Every background is free in Layouts: no Pro badges.
    const browser = createPresetBrowser({
      host: presetHost,
      proBadges: false,
      favorites,
      designs: { list: () => [] },
      presetState: (p) => presetBg(p.id),
      onApply: (p) => {
        applyBg(presetBg(p.id), undoable);
        trackPreset('pick', p.id);
      },
      onSurprise: () => applyBg(presetBg(SCENE_PRESETS[Math.floor(Math.random() * SCENE_PRESETS.length)].id)),
      onShowSaved: () => {},
    });

    // ---- adjust: scope, seamless, colors, the preset's own controls, motion
    const scopeSeg = h('div', { class: 'segmented' }, ...[['all', 'All pages'], ['page', 'This page']].map(([v, l]) => h('button', { type: 'button', class: 'seg-btn', 'data-v': v, onclick: () => setScope(v) }, l)));
    const scopeRow = h('div', { class: 'ctl ctl-seg' }, h('label', { class: 'ctl-label' }, 'Change the background of'), scopeSeg);
    const seamIn = h('input', { type: 'checkbox' });
    seamIn.addEventListener('change', () => actions.setSeamless(seamIn.checked));
    const seamRow = h('label', { class: 'lp-switch' }, seamIn, h('span', { class: 'lp-switch-ui' }), h('span', null, h('b', null, 'Seamless'), h('small', null, 'One background runs across every page, so the carousel reads as one wide picture.')));
    const curImg = h('img', { alt: '' });
    const curName = h('b');
    const curCard = h('div', { class: 'lp-bg-card' }, curImg, h('div', null, curName, h('button', { type: 'button', class: 'btn small', onclick: () => onEditStudio(scope) }, icon('sliders', 14), 'Edit in the studio')));
    const ownBtn = h('button', { type: 'button', class: 'link-btn', onclick: () => {
      store.update((doc) => (doc.pages[store.page].bg = null), { kind: 'bg' });
      actions.recolorPages([store.page]);
      store.commit();
    } }, 'Use the same background as the other pages');
    const suggest = h('div', { class: 'lp-suggest' });
    const vars = h('div', { class: 'lp-vars' });
    const ctlBox = h('div', { class: 'lp-ctls' });
    const ctlHead = h('div', { class: 'subhead' }, 'Adjust');
    const motionIn = h('input', { type: 'checkbox' });
    motionIn.addEventListener('change', () => {
      store.update((doc) => (doc.motion = motionIn.checked), { kind: 'motion' });
      store.commit();
    });
    const motionRow = h('label', { class: 'lp-switch' }, motionIn, h('span', { class: 'lp-switch-ui' }), h('span', null, h('b', null, 'Animated'), h('small', null, 'Export videos that loop, for stories, reels and posts.')));
    const momentIn = h('input', { type: 'range', min: 0, max: 0.999, step: 0.001, 'aria-label': 'Moment' });
    momentIn.addEventListener('input', () => store.update((doc) => (doc.bgTime = parseFloat(momentIn.value)), { kind: 'moment', commit: false }));
    momentIn.addEventListener('change', () => store.commit());
    const momentRow = h('div', { class: 'ctl ctl-slider' }, h('div', { class: 'ctl-head' }, h('label', { class: 'ctl-label' }, 'Moment for pictures')), momentIn);
    adjust.append(scopeRow, seamRow, curCard, ownBtn,
      h('div', { class: 'subhead' }, 'Suggested for this template'), suggest,
      h('div', { class: 'subhead' }, 'Colors'), vars,
      ctlHead, ctlBox,
      h('div', { class: 'subhead' }, 'Motion'), motionRow, momentRow);

    // A studio store for the background being adjusted, so the preset's own controls work here.
    let bgStore = null;
    let bound = '';
    let writing = false;
    let controls = [];
    function target() {
      const d = store.doc;
      const page = d.pages[store.page];
      return scope === 'page' && !d.seamless && page.bg ? { state: page.bg, key: `page:${page.id}` } : { state: d.bg, key: 'doc' };
    }
    function bind() {
      if (writing) return;
      const t = target();
      const key = `${t.key}|${bgKey(t.state)}`;
      if (bound === key && bgStore) return;
      bound = key;
      bgStore = new Store(clone(t.state));
      bgStore.subscribe((s, info) => {
        if (info.path === '#history') {
          actions.recolorPages(scope === 'page' ? [store.page] : null);
          store.commit();
          return;
        }
        writing = true;
        try {
          store.update((doc) => {
            const page = doc.pages[store.page];
            if (scope === 'page' && !doc.seamless) page.bg = clone(s);
            else doc.bg = clone(s);
          }, { kind: 'bg', commit: false });
        } finally {
          writing = false;
        }
        bound = `${target().key}|${bgKey(target().state)}`;
        syncControls();
      });
      const { controls: spec } = designControls(bgStore.state);
      controls = spec.map((c) => {
        const path = typeof c.path === 'function' ? () => c.path(bgStore.state) : c.path;
        const exists = (s) => getPath(s, typeof path === 'function' ? path() : path) !== undefined;
        const when = (s) => exists(s) && (!c.when || c.when(s));
        if (c.kind === 'color' && c.paths) {
          // One color for several settings (both edges of a beam…).
          const ci = colorInput({
            value: getPath(bgStore.state, c.paths[0]) || '#ffffff',
            label: c.label,
            onInput: (v) => bgStore.update((st) => c.paths.forEach((pp) => getPath(st, pp) !== undefined && setPath(st, pp, v)), { commit: false, path: 'gradient.stops' }),
            onChange: () => bgStore.commit(),
          });
          const row = h('div', { class: 'ctl ctl-inline' }, h('label', { class: 'ctl-label' }, c.label), ci.el);
          return { el: row, when: (st) => getPath(st, c.paths[0]) !== undefined, sync: (st) => ci.set(getPath(st, c.paths[0]) || '#ffffff') };
        }
        if (c.kind === 'color') return color(bgStore, { path, label: c.label, when });
        if (c.kind === 'toggle') return toggle(bgStore, { path, label: c.label, when });
        if (c.kind === 'segmented') return segmented(bgStore, { path, label: c.label, options: c.options, when });
        if (c.kind === 'head') return subhead(c.label, { when: c.when });
        return slider(bgStore, { ...c, path, when });
      });
      controls.push(speedSlider(bgStore, { when: () => store.doc.motion }));
      ctlBox.replaceChildren(...controls.map((c) => c.el));
      syncControls();
      buildVars();
    }
    function syncControls() {
      for (const c of controls) {
        const show = !c.when || c.when(bgStore.state);
        c.el.hidden = !show;
        if (show) c.sync(bgStore.state);
      }
    }
    function buildVars() {
      const st = target().state;
      const p = SCENE_PRESETS.find((x) => x.id === st.preset);
      vars.replaceChildren();
      const pc = plainColor(st);
      // A plain color has one color to change, and nothing else to adjust.
      ctlHead.hidden = ctlBox.hidden = !!pc;
      if (pc) {
        const ci = colorInput({ value: pc, label: 'Color', onInput: livePlain, onChange: donePlain });
        vars.append(h('div', { class: 'ctl ctl-inline ctl-color lp-plain-color' }, h('label', { class: 'ctl-label' }, 'Color'), ci.el));
        return;
      }
      if (!p) {
        vars.append(h('p', { class: 'note' }, 'Pick a preset to get its color variations.'));
        return;
      }
      for (const v of presetVariations(presetBg(p.id), presetLooks(p.id))) {
        const s = clone(st);
        v.apply(s);
        const cols = s.gradient.stops.slice(0, 4).map((x) => x.color);
        const b = h('button', { type: 'button', class: 'lp-var', title: v.name, onclick: () => {
          const next = clone(target().state);
          v.apply(next);
          next.variation = v.id;
          actions.setBackground(next, scope);
        } }, h('span', { class: 'lp-var-sw', style: { background: `linear-gradient(135deg, ${cols.join(', ')})` } }), h('span', null, v.name));
        b.classList.toggle('active', (st.variation || 'original') === v.id);
        vars.append(b);
      }
    }
    function syncSuggest() {
      const d = store.doc;
      const page = d.pages[store.page];
      const t = page?.template ? templateById(page.template) : d.carousel ? carouselById(d.carousel) : null;
      suggest.replaceChildren(...(t?.bgs || ['cloud-dancer', 'soft-pastel', 'aura-sapphire', 'velvet-dusk']).map((id) => {
        const p = SCENE_PRESETS.find((x) => x.id === id);
        if (!p) return null;
        return h('button', { type: 'button', class: 'lp-sug', title: p.name, onclick: () => actions.setBackground(presetBg(p.id), scope) },
          h('img', { src: staticThumb(p) || '', alt: '' }), h('span', null, p.name));
      }).filter(Boolean));
    }
    function setTab(v) {
      tab = v;
      tabs.querySelectorAll('.seg-btn').forEach((b) => b.classList.toggle('active', b.dataset.v === tab));
      presetHost.hidden = plainBox.hidden = tab !== 'presets';
      adjust.hidden = tab !== 'adjust';
      if (tab === 'adjust') sync();
    }
    function setScope(v) {
      scope = v;
      sync();
    }
    function sync() {
      const d = store.doc;
      const multi = d.pages.length > 1;
      if (!multi || d.seamless) scope = 'all';
      scopeRow.hidden = !multi || d.seamless;
      scopeSeg.querySelectorAll('.seg-btn').forEach((b) => b.classList.toggle('active', b.dataset.v === scope));
      seamRow.hidden = !multi;
      seamIn.checked = d.seamless;
      motionIn.checked = d.motion;
      momentIn.value = d.bgTime;
      momentIn.style.setProperty('--p', `${d.bgTime * 100}%`);
      const st = target().state;
      const p = SCENE_PRESETS.find((x) => x.id === st.preset);
      const pc = plainColor(st);
      curName.textContent = p ? p.name : st.name || 'Your design';
      curImg.src = (p && staticThumb(p)) || (pc ? plainThumb(pc) : '');
      plainSw.forEach((b) => b.classList.toggle('active', b.dataset.c === pc));
      plainAny.classList.toggle('active', !!pc && !PLAIN.some(([c]) => c === pc));
      if (pc && document.activeElement !== plainPick) plainPick.value = pc;
      ownBtn.hidden = scope !== 'page' || !d.pages[store.page].bg;
      browser.sync(st);
      if (tab === 'adjust') {
        bind();
        syncSuggest();
      }
    }
    setTab('presets');
    return {
      show: sync,
      sync,
      setTab,
      get scope() {
        return scope;
      },
    };
  })();

  // ================================================================ layers

  const layersUi = (() => {
    const list = h('div', { class: 'lp-layers' });
    const hint = h('p', { class: 'lp-layers-hint' }, icon('grip', 12), 'Drag a layer up to bring it in front, down to send it behind');
    const empty = h('p', { class: 'note lp-pad' }, 'Nothing on this page yet. Add text, photos or shapes, or start from a template.');
    const body = h('div', { class: 'view-body' }, hint, list, empty);
    view('layers', 'Layers', body);
    const labelOf = (el) => el.name || (el.type === 'text' ? el.text.replace(/\s+/g, ' ').slice(0, 40) || 'Text'
      : el.type === 'photo' ? (el.src ? 'Photo' : 'Photo frame') : el.type === 'icon' ? `Icon · ${GLYPHS[el.glyph]?.label || ''}`
        : el.type === 'solid' ? `3D ${(SOLID_SHAPES.find((x) => x[0] === el.shape)?.[1] || 'shape').toLowerCase()} · in the background` : `${(el.kind || 'shape').replace(/^\w/, (c) => c.toUpperCase())}`);
    const iconOf = (el) => (el.type === 'text' ? 'text' : el.type === 'photo' ? 'image' : el.type === 'icon' ? 'sparkles' : el.type === 'solid' ? 'cube' : 'shapes');

    // Moving a layer: hold its dots (or, with a mouse, the whole row) and drag it up or down. The
    // list shows the front first, so higher up is further in front. Works with touch, unlike the
    // browser's own drag and drop.
    let drag = null;
    let dragged = false;
    function dragStart(e, row, from) {
      if (drag || e.button > 0) return;
      const grip = !!e.target.closest('.lp-layer-grip');
      if (!grip && e.pointerType !== 'mouse') return; // a finger on the row scrolls the list
      if (e.target.closest('.lp-mini')) return;
      if (grip) e.preventDefault();
      const rows = [...list.children];
      drag = {
        row, from, to: from, y0: e.clientY, scroll0: body.scrollTop, maxScroll: body.scrollHeight - body.clientHeight, id: e.pointerId, on: grip, rows,
        step: row.offsetHeight + (parseFloat(getComputedStyle(list).rowGap) || 0),
      };
      row.setPointerCapture(e.pointerId);
      if (grip) begin();
    }
    function begin() {
      drag.on = true;
      dragged = true;
      drag.row.classList.add('lifted');
      list.classList.add('sorting');
    }
    function dragMove(e) {
      if (!drag || e.pointerId !== drag.id) return;
      // Near the top or bottom of the sheet the list scrolls along.
      const r = body.getBoundingClientRect();
      if (drag.on && drag.maxScroll > 0) {
        if (e.clientY < r.top + 28) body.scrollTop = Math.max(0, body.scrollTop - 8);
        else if (e.clientY > r.bottom - 28) body.scrollTop = Math.min(drag.maxScroll, body.scrollTop + 8);
      }
      const n = drag.rows.length;
      // The lifted row stays within the list.
      const dy = Math.max(-drag.from * drag.step, Math.min((n - 1 - drag.from) * drag.step, e.clientY - drag.y0 + (body.scrollTop - drag.scroll0)));
      if (!drag.on) {
        if (Math.abs(dy) < 5) return;
        begin();
      }
      e.preventDefault();
      const to = Math.max(0, Math.min(n - 1, drag.from + Math.round(dy / drag.step)));
      drag.to = to;
      drag.row.style.transform = `translateY(${dy}px)`;
      drag.rows.forEach((x, i) => {
        if (x === drag.row) return;
        const shift = drag.from < to && i > drag.from && i <= to ? -1 : drag.from > to && i < drag.from && i >= to ? 1 : 0;
        x.style.transform = shift ? `translateY(${shift * drag.step}px)` : '';
      });
    }
    function dragEnd(e) {
      if (!drag || e.pointerId !== drag.id) return;
      const { from, to, on, rows } = drag;
      drag = null;
      rows.forEach((x) => (x.style.transform = ''));
      list.classList.remove('sorting');
      rows[from]?.classList.remove('lifted');
      if (!on || from === to) {
        setTimeout(() => (dragged = false));
        return;
      }
      setTimeout(() => (dragged = false));
      store.update((doc) => {
        const els = doc.pages[store.page].elements;
        const n = els.length;
        // Row i shows element n - 1 - i (the front first).
        const [moved] = els.splice(n - 1 - from, 1);
        els.splice(n - 1 - to, 0, moved);
      });
    }

    function sync() {
      const page = store.activePage;
      if (!page || drag) return;
      const els = [...page.elements].reverse();
      empty.hidden = els.length > 0;
      hint.hidden = els.length < 2;
      list.replaceChildren(...els.map((el, i) => {
        const row = h('div', { class: `lp-layer${store.sel.includes(el.id) ? ' active' : ''}${el.hidden ? ' off' : ''}` },
          h('span', { class: 'lp-layer-grip', title: 'Drag to move in front or behind', 'aria-hidden': 'true' }, icon('grip', 16)),
          h('span', { class: 'lp-layer-ic' }, icon(iconOf(el), 14)),
          h('span', { class: 'lp-layer-name' }, labelOf(el)),
          h('button', { type: 'button', class: 'icon-btn lp-mini', title: el.hidden ? 'Show' : 'Hide', 'aria-label': el.hidden ? 'Show' : 'Hide', onclick: (e) => {
            e.stopPropagation();
            store.update(() => (el.hidden = !el.hidden));
          } }, icon(el.hidden ? 'eyeOff' : 'eye', 14)),
          h('button', { type: 'button', class: `icon-btn lp-mini${el.locked ? ' on' : ''}`, title: el.locked ? 'Unlock' : 'Lock', 'aria-label': el.locked ? 'Unlock' : 'Lock', onclick: (e) => {
            e.stopPropagation();
            store.update(() => (el.locked = !el.locked));
          } }, icon(el.locked ? 'lock' : 'unlock', 14)));
        row.addEventListener('click', (e) => !dragged && store.select([el.id], { add: e.shiftKey }));
        row.addEventListener('dblclick', () => el.type === 'text' && board.startEditing(el.id));
        row.addEventListener('pointerdown', (e) => dragStart(e, row, i));
        row.addEventListener('pointermove', dragMove);
        row.addEventListener('pointerup', dragEnd);
        row.addEventListener('pointercancel', dragEnd);
        return row;
      }));
    }
    return { sync };
  })();

  // ================================================================ brand

  const brandUi = (() => {
    const ui = createBrandPanel({ getBrand, brandKit, actions, store, account, setView });
    view('brand', 'Brand kit', ui.body);
    return ui;
  })();

  // ================================================================ sync

  return {
    setView,
    get view() {
      return current;
    },
    /** Something changed in the layout: refresh what shows it. */
    sync(kind) {
      lastKind = kind;
      if (current === 'templates') templatesUi.syncEdit();
      if (current === 'layers' && ['elements', 'sel', 'page', 'doc', 'pages'].includes(kind)) layersUi.sync();
      if (current === 'background' && ['bg', 'page', 'doc', 'pages', 'motion', 'moment'].includes(kind)) bgUi.sync();
      if (['bg', 'format', 'doc', 'pages', 'brand', 'moment', 'collage'].includes(kind) || (kind === 'page' && current === 'templates')) templatesUi.refresh();
      if (kind === 'uploads') photosUi.sync();
      if (kind === 'brand') textUi.sync();
      if (kind === 'brand' || (current === 'brand' && ['doc', 'pages'].includes(kind))) brandUi.sync();
      if (kind === 'brand-status') brandUi.syncStatus();
    },
    pickPhotos: () => photosUi.pick(),
    showCarousels() {
      setView('templates');
      templatesUi.setTab('carousel');
    },
    showCollages() {
      setView('templates');
      templatesUi.setTab('collage');
    },
    /** The Templates panel on a niche kit's templates (or carousels). */
    showNiche(id, tab = 'single') {
      setView('templates');
      templatesUi.setNiche(id, tab);
    },
    showBackgroundAdjust() {
      setView('background');
      bgUi.setTab('adjust');
    },
    get bgScope() {
      return bgUi.scope;
    },
    get lastKind() {
      return lastKind;
    },
  };
}
