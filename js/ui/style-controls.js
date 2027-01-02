// Controls for the style modes (Sky, Aurora, Flow, Retro, Mist, Watercolor, Silk, Skyline): the
// style's own palettes as small live previews, and a few plain sliders for how it looks and moves.

import { h, icon, toast } from './dom.js';
import { slider, segmented, note, custom, color } from './controls.js';
import { STYLE_MODES, STYLE_INFO, STYLE_PALETTES, applyStylePalette, surpriseStyle } from '../styles.js';
import { clone } from '../state.js';
import { renderThumbnailAsync } from '../export.js';

const is = (...modes) => (s) => modes.includes(s.shape.mode);
const motion = (s) => s.output === 'motion';

/** Until its preview is drawn, a palette shows as a soft blend of its colors. */
export function swatchCss(colors) {
  return `linear-gradient(135deg, ${colors.map((c, i) => `${c} ${Math.round((i / Math.max(1, colors.length - 1)) * 100)}%`).join(', ')})`;
}

const idle = (fn) => (window.requestIdleCallback ? window.requestIdleCallback(fn, { timeout: 500 }) : setTimeout(fn, 30));
const cancelIdle = (id) => (window.cancelIdleCallback ? window.cancelIdleCallback(id) : clearTimeout(id));
// Previews kept while the page is open, by style, palette and the style's settings (the newest
// few hundred; older ones are let go).
const previewCache = new Map();
function cachePreview(key, url) {
  previewCache.set(key, url);
  if (previewCache.size > 240) previewCache.delete(previewCache.keys().next().value);
}

/**
 * The style's palettes, each as a small preview of the design in those colors (what a click
 * gives). Previews are drawn one at a time when the browser is idle, only while they are on
 * screen, and again a moment after the style's settings change.
 */
function paletteChips(store, mode) {
  const list = STYLE_PALETTES[mode];
  const imgs = [];
  const btns = list.map((p) => {
    const img = h('img', { alt: '', decoding: 'async', draggable: 'false' });
    img.addEventListener('load', () => img.classList.add('ready'));
    imgs.push(img);
    return h('button', {
      type: 'button', class: 'style-chip', title: `${p.name}: use these colors`,
      onclick: () => store.update((s) => applyStylePalette(s, mode, p), { path: 'gradient.stops' }),
    }, h('span', { class: 'style-thumb', style: { background: swatchCss(p.colors) } }, img, h('span', { class: 'style-check' }, icon('check', 11))),
    h('span', { class: 'style-chip-name' }, p.name));
  });
  const el = h('div', { class: 'ctl style-chips' }, btns);

  let drawnKey = '';
  let queue = [];
  let job = 0;
  let wait = 0;
  // What the previews depend on besides the colors: the style's settings, the color spots and seed.
  const lookKey = (st) => JSON.stringify([st.style?.[mode], st.gradient.stops.map((x) => [x.pos, x.x, x.y]), st.distort.seed, st.canvas.width / st.canvas.height > 1]);
  const onScreen = () => el.isConnected && el.offsetParent !== null;

  let gen = 0;
  function drawNext() {
    job = 0;
    const next = queue.shift();
    if (!next || !onScreen()) return;
    const { i, key, base } = next;
    const mine = gen;
    const show = (url) => {
      if (url && mine === gen && imgs[i].getAttribute('src') !== url) imgs[i].src = url;
      if (mine === gen && queue.length) job = idle(drawNext);
    };
    if (previewCache.has(key)) {
      show(previewCache.get(key));
      return;
    }
    let pending;
    try {
      const st = clone(base);
      applyStylePalette(st, mode, list[i]);
      pending = renderThumbnailAsync(st, 160, 100);
    } catch (e) {
      pending = Promise.reject(e);
    }
    pending
      .then((url) => {
        cachePreview(key, url);
        show(url);
      })
      .catch(() => show(''));
  }
  function refresh() {
    wait = 0;
    const state = store.state;
    if (!onScreen() || state.shape.mode !== mode) return;
    const look = lookKey(state);
    if (look === drawnKey) return;
    drawnKey = look;
    // A light copy: just the style and its colors, without objects, marks, text or pictures.
    const base = clone(state);
    base.elements = [];
    base.shapes = [];
    base.tracks = [];
    base.text.on = false;
    base.image.on = false;
    base.canvas.width = 1600;
    base.canvas.height = 1000;
    queue = list.map((p, i) => ({ i, key: `${mode}:${p.name}:${look}`, base }));
    gen++;
    if (job) cancelIdle(job);
    job = idle(drawNext);
  }
  const later = (ms) => {
    clearTimeout(wait);
    wait = setTimeout(refresh, ms);
  };
  if (window.IntersectionObserver) new IntersectionObserver((es) => es.some((e) => e.isIntersecting) && later(120)).observe(el);

  return custom(el, {
    when: is(mode),
    sync(state) {
      const now = state.gradient.stops.map((st) => st.color.toLowerCase()).join();
      btns.forEach((b, i) => b.classList.toggle('active', list[i].colors.map((c) => c.toLowerCase()).join() === now));
      if (lookKey(store.state) !== drawnKey) later(drawnKey ? 700 : 150);
    },
  });
}

const cycles = (off) => (v) => (v > 0 ? `${v}×` : off);
const offOr = (v) => (v > 0 ? v.toFixed(2) : 'Off');
const stClouds = (s) => s.style.storm.layout !== 'horizon';
const stBolt = (s) => s.style.storm.bolt > 0;
const wcFlowers = (s) => ['flower', 'sprig', 'garden', 'pond'].includes(s.style.watercolor.form);

/** "New Sky": another of the style's palettes with new settings and a new seed. */
function surpriseButton(store, mode) {
  const el = h('div', { class: 'ctl style-surprise' },
    h('button', { type: 'button', class: 'btn small', title: `A new ${STYLE_INFO[mode].label.toLowerCase()}: another palette, new settings and a new seed`, onclick: () => {
      let pal = null;
      store.update((s) => { pal = surpriseStyle(s); }, { path: '*' });
      store.commit();
      if (pal) toast(`${STYLE_INFO[mode].label} · ${pal.name}`);
    } }, icon('dice', 14), `Surprise: a new ${STYLE_INFO[mode].label.toLowerCase()}`));
  return custom(el, { when: is(mode) });
}

const DIRECTIONS = [
  { value: 'up', label: 'Up' }, { value: 'right', label: 'Right' }, { value: 'down', label: 'Down' }, { value: 'left', label: 'Left' },
];

export function styleControls(store) {
  const R = (mode, key, o) => slider(store, { path: `style.${mode}.${key}`, when: is(mode), ...o });
  return [
    ...STYLE_MODES.map((m) => note(STYLE_INFO[m].hint, { when: is(m) })),
    ...STYLE_MODES.map((m) => paletteChips(store, m)),
    ...STYLE_MODES.map((m) => surpriseButton(store, m)),
    // Sky
    R('sky', 'scale', { label: 'Cloud size', min: 0, max: 1, step: 0.01 }),
    R('sky', 'cover', { label: 'Cloud cover', min: 0, max: 1, step: 0.01, hint: 'How much of the sky the clouds fill' }),
    R('sky', 'warp', { label: 'Billow', min: 0, max: 1.5, step: 0.01, hint: 'How much the clouds curl and billow' }),
    R('sky', 'softness', { label: 'Softness', min: 0, max: 1, step: 0.01 }),
    R('sky', 'horizon', { label: 'Horizon light', min: 0, max: 1, step: 0.01, hint: 'Where the sky turns lighter toward the bottom' }),
    R('sky', 'wind', { label: 'Wind', min: 0, max: 1, step: 0.01, when: (s) => is('sky')(s) && motion(s), hint: 'How far the clouds drift in one loop' }),
    segmented(store, { path: 'style.sky.direction', label: 'Direction', when: (s) => is('sky')(s) && motion(s), options: DIRECTIONS }),
    R('sky', 'speed', { label: 'Change', min: 0, max: 4, step: 1, integer: true, when: (s) => is('sky')(s) && motion(s), hint: 'How many times the clouds change shape per loop', format: (v) => (v > 0 ? `${v}×` : 'Off') }),
    // Aurora
    R('aurora', 'scale', { label: 'Size', min: 0, max: 1, step: 0.01 }),
    R('aurora', 'fold', { label: 'Fold', min: 0, max: 1.5, step: 0.01, hint: 'How much the band of light curves' }),
    R('aurora', 'height', { label: 'Curtain height', min: 0, max: 1, step: 0.01 }),
    R('aurora', 'position', { label: 'Band height', min: 0, max: 1, step: 0.01, hint: 'Where the band of light sits' }),
    R('aurora', 'stars', { label: 'Stars', min: 0, max: 1, step: 0.01 }),
    segmented(store, { path: 'style.aurora.direction', label: 'Rises', when: is('aurora'), options: DIRECTIONS }),
    R('aurora', 'drift', { label: 'Drift', min: 0, max: 1, step: 0.01, when: (s) => is('aurora')(s) && motion(s), hint: 'How far the curtains travel along the band in one loop' }),
    R('aurora', 'speed', { label: 'Dance', min: 0, max: 4, step: 1, integer: true, when: (s) => is('aurora')(s) && motion(s), hint: 'How many times the rays shimmer and change per loop', format: (v) => (v > 0 ? `${v}×` : 'Off') }),
    // Flow
    R('flow', 'scale', { label: 'Scale', min: 0, max: 1, step: 0.01 }),
    R('flow', 'distortion', { label: 'Distortion', min: 0, max: 1.5, step: 0.01 }),
    R('flow', 'swirl', { label: 'Swirl', min: -1, max: 1, step: 0.01, hint: 'Twists the colors around the focus point' }),
    slider(store, { path: 'shape.meshSoftness', label: 'Blend', min: 0.5, max: 4, step: 0.05, when: is('flow'), hint: 'Low = creamy blends, high = more defined spots' }),
    R('flow', 'speed', { label: 'Speed', min: 0, max: 4, step: 1, integer: true, when: (s) => is('flow')(s) && motion(s), hint: 'How many times the flow changes per loop', format: (v) => (v > 0 ? `${v}×` : 'Still') }),
    // Retro
    R('retro', 'size', { label: 'Blob size', min: 0, max: 1, step: 0.01 }),
    R('retro', 'softness', { label: 'Softness', min: 0, max: 1, step: 0.01 }),
    // Flow and Retro: the spots drift around
    slider(store, { path: 'anim.meshMotion', label: 'Drift', min: 0, max: 1, step: 0.01, when: (s) => is('flow', 'retro')(s) && motion(s), hint: 'How far the color spots wander over a loop' }),
    slider(store, { path: 'effects.grain', label: 'Grain', min: 0, max: 1, step: 0.005, when: is('retro') }),
    // Mist
    R('mist', 'ranges', { label: 'Ranges', min: 1, max: 8, step: 1, integer: true, hint: 'How many mountain ranges, one behind another' }),
    R('mist', 'horizon', { label: 'Horizon', min: 0.1, max: 0.9, step: 0.01, hint: 'How much of the picture is sky' }),
    R('mist', 'peaks', { label: 'Peaks', min: 0, max: 1, step: 0.01, hint: 'How tall the mountains rise' }),
    R('mist', 'sharpness', { label: 'Sharp peaks', min: 0, max: 1, step: 0.01, hint: 'Rolling hills at 0, jagged peaks at 1' }),
    R('mist', 'haze', { label: 'Haze', min: 0, max: 1, step: 0.01, hint: 'Mist between the ranges; far ranges fade into it' }),
    R('mist', 'sun', { label: 'Sun', min: 0, max: 1, step: 0.01, format: offOr, hint: 'The size of the sun (or moon)' }),
    R('mist', 'sunX', { label: 'Sun position', min: 0, max: 1, step: 0.01, when: (s) => is('mist')(s) && s.style.mist.sun > 0 }),
    R('mist', 'drift', { label: 'Drift', min: 0, max: 1, step: 0.01, when: (s) => is('mist')(s) && motion(s), hint: 'How far the ranges and the mist drift in one loop; nearer ranges move faster' }),
    // Watercolor
    segmented(store, { path: 'style.watercolor.wash', label: 'Wash', when: is('watercolor'), hint: 'Wet wash bleeds softly, Pools dries with dark edges, Glaze lays smooth, even color', options: [
      { value: 'wet', label: 'Wet wash' }, { value: 'pools', label: 'Pools' }, { value: 'glaze', label: 'Glaze' },
    ] }),
    segmented(store, { path: 'style.watercolor.form', label: 'Shape', when: is('watercolor'), hint: 'Each wash as a loose patch, a flower, a flower on a stem, a leaf, flowers among leaves, a cluster of small dabs like foliage, or lily pads with little flowers', options: [
      { value: 'wash', label: 'Washes' }, { value: 'flower', label: 'Flowers' }, { value: 'sprig', label: 'On stems' }, { value: 'leaf', label: 'Leaves' }, { value: 'garden', label: 'Garden' }, { value: 'foliage', label: 'Foliage' }, { value: 'pond', label: 'Lily pads' },
    ] }),
    segmented(store, { path: 'style.watercolor.petal', label: 'Petals', when: (s) => is('watercolor')(s) && wcFlowers(s), hint: 'Round petals are each a translucent layer, darker where they overlap', options: [
      { value: 'pointed', label: 'Pointed' }, { value: 'round', label: 'Round' },
    ] }),
    R('watercolor', 'petals', { label: 'Petal count', min: 3, max: 9, step: 1, integer: true, when: (s) => is('watercolor')(s) && wcFlowers(s) }),
    color(store, { path: 'style.watercolor.center', label: 'Heart', when: (s) => is('watercolor')(s) && wcFlowers(s) }),
    R('watercolor', 'centerMix', { label: 'Heart color', min: 0, max: 1, step: 0.01, format: offOr, when: (s) => is('watercolor')(s) && wcFlowers(s), hint: 'How much the flowers\' hearts take the Heart color instead of their own paint' }),
    R('watercolor', 'stamens', { label: 'Stamens', min: 0, max: 1, step: 0.01, format: offOr, when: (s) => is('watercolor')(s) && wcFlowers(s), hint: 'A dark heart bursting out in bristly spikes' }),
    R('watercolor', 'buds', { label: 'Buds', min: 0, max: 1, step: 0.01, format: offOr, when: (s) => is('watercolor')(s) && ['sprig', 'pond'].includes(s.style.watercolor.form) }),
    R('watercolor', 'slender', { label: 'Slender', min: 0, max: 1, step: 0.01, when: (s) => is('watercolor')(s) && ['leaf', 'garden'].includes(s.style.watercolor.form), hint: 'Long, narrow blades that bend a little' }),
    R('watercolor', 'spread', { label: 'Sparse', min: 0, max: 1, step: 0.01, when: (s) => is('watercolor')(s) && s.style.watercolor.form === 'foliage', hint: 'Fewer dabs, scattered more loosely' }),
    R('watercolor', 'under', { label: 'Backdrop washes', min: 0, max: 6, step: 1, integer: true, format: (v) => (v > 0 ? String(v) : 'None'), when: (s) => is('watercolor')(s) && s.style.watercolor.form !== 'wash', hint: 'The first colors after the paper are painted as plain washes behind the shapes' }),
    R('watercolor', 'size', { label: 'Wash size', min: 0, max: 1, step: 0.01 }),
    R('watercolor', 'wetness', { label: 'Wetness', min: 0, max: 1, step: 0.01, hint: 'How far the paint bleeds and how ragged its edges are' }),
    R('watercolor', 'pigment', { label: 'Pigment', min: 0.2, max: 1.6, step: 0.01, hint: 'How strong the paint is' }),
    R('watercolor', 'edges', { label: 'Dry edges', min: 0, max: 1.5, step: 0.01, hint: 'Darker paint where each wash dried' }),
    R('watercolor', 'blooms', { label: 'Blooms', min: 0, max: 1, step: 0.01, hint: 'Pale flowers where water ran back into the paint' }),
    R('watercolor', 'granulation', { label: 'Granulation', min: 0, max: 1, step: 0.01, hint: 'Pigment settling into the grain of the paper' }),
    R('watercolor', 'tooth', { label: 'Paper tooth', min: 0, max: 1, step: 0.01, hint: 'The paper\'s texture' }),
    R('watercolor', 'warmth', { label: 'Paper warmth', min: 0, max: 1, step: 0.01 }),
    R('watercolor', 'speed', { label: 'Bleed', min: 0, max: 4, step: 1, integer: true, when: (s) => is('watercolor')(s) && motion(s), hint: 'How many times the paint shifts per loop', format: cycles('Still') }),
    slider(store, { path: 'anim.meshMotion', label: 'Drift', min: 0, max: 1, step: 0.01, when: (s) => is('watercolor')(s) && motion(s), hint: 'How far the washes wander over a loop' }),
    // Silk
    R('silk', 'folds', { label: 'Folds', min: 0, max: 1, step: 0.01, hint: 'Fewer, wider folds or many fine ones' }),
    R('silk', 'depth', { label: 'Depth', min: 0, max: 1, step: 0.01, hint: 'How deep the folds are' }),
    R('silk', 'drape', { label: 'Drape', min: 0, max: 1, step: 0.01, hint: 'How much the folds bend and billow' }),
    R('silk', 'gather', { label: 'Gather', min: 0, max: 1, step: 0.01, hint: 'The folds gather together toward the top' }),
    R('silk', 'angle', { label: 'Angle', min: -90, max: 90, step: 1, unit: '°' }),
    R('silk', 'closeup', { label: 'Close-up', min: 0, max: 1, step: 0.01 }),
    R('silk', 'light', { label: 'Light angle', min: -180, max: 180, step: 1, unit: '°' }),
    R('silk', 'lustre', { label: 'Lustre', min: 0, max: 1, step: 0.01, hint: 'Soft satin at 0, glossy silk at 1' }),
    R('silk', 'highlights', { label: 'Highlights', min: 0, max: 1.5, step: 0.01 }),
    R('silk', 'weave', { label: 'Weave', min: 0, max: 1, step: 0.01, hint: 'A fine woven texture' }),
    R('silk', 'speed', { label: 'Ripple', min: 0, max: 4, step: 1, integer: true, when: (s) => is('silk')(s) && motion(s), hint: 'How many times the folds roll past per loop', format: cycles('Still') }),
    // Skyline
    segmented(store, { path: 'style.skyline.city', label: 'City', when: is('skyline'), options: [
      { value: 'downtown', label: 'Downtown' }, { value: 'towers', label: 'Towers' }, { value: 'oldtown', label: 'Old town' },
    ] }),
    R('skyline', 'rows', { label: 'Rows', min: 1, max: 3, step: 1, integer: true, hint: 'Rows of buildings, the far ones fading into haze' }),
    R('skyline', 'height', { label: 'Height', min: 0, max: 1, step: 0.01 }),
    R('skyline', 'density', { label: 'Density', min: 0, max: 1, step: 0.01, hint: 'Fewer, wider buildings or many narrow ones' }),
    R('skyline', 'windows', { label: 'Lit windows', min: 0, max: 1, step: 0.01, format: offOr }),
    R('skyline', 'horizon', { label: 'Ground line', min: 0.3, max: 0.95, step: 0.01, hint: 'Where the city stands' }),
    R('skyline', 'haze', { label: 'Haze', min: 0, max: 1, step: 0.01 }),
    R('skyline', 'sun', { label: 'Sun', min: 0, max: 1, step: 0.01, format: offOr, hint: 'The size of the sun (or moon)' }),
    R('skyline', 'sunX', { label: 'Sun position', min: 0, max: 1, step: 0.01, when: (s) => is('skyline')(s) && s.style.skyline.sun > 0 }),
    R('skyline', 'water', { label: 'Reflection', min: 0, max: 1, step: 0.01, format: offOr, hint: 'Water under the city that mirrors it' }),
    R('skyline', 'twinkle', { label: 'Twinkle', min: 0, max: 4, step: 1, integer: true, when: (s) => is('skyline')(s) && motion(s), hint: 'How many times some windows switch on and off per loop', format: cycles('Off') }),
    // Seascape
    R('seascape', 'horizon', { label: 'Horizon', min: 0, max: 0.8, step: 0.01, format: (v) => (v >= 0.02 ? v.toFixed(2) : 'From above'), hint: 'How much of the picture is sky; at 0 the sea is seen from above' }),
    R('seascape', 'haze', { label: 'Haze', min: 0, max: 1, step: 0.01, hint: 'Mist where the sea meets the sky' }),
    R('seascape', 'waves', { label: 'Foam', min: 0, max: 1, step: 0.01, format: offOr, hint: 'Thin, broken lines of white foam on the waves' }),
    R('seascape', 'glints', { label: 'Glints', min: 0, max: 1, step: 0.01, format: offOr, hint: 'Patches where the light breaks on the water into short dashes and sparkles' }),
    R('seascape', 'length', { label: 'Stroke length', min: 0, max: 1, step: 0.01 }),
    R('seascape', 'angle', { label: 'Wind', min: -80, max: 80, step: 1, unit: '°', when: (s) => is('seascape')(s) && s.style.seascape.horizon < 0.02, hint: 'Which way the strokes slant, seen from above' }),
    R('seascape', 'softness', { label: 'Softness', min: 0, max: 1, step: 0.01, hint: 'Crisp dry-brush lines at 0, wet and soft at 1' }),
    R('seascape', 'washes', { label: 'Washes', min: 0, max: 1, step: 0.01, hint: 'Uneven patches of lighter and darker paint' }),
    R('seascape', 'speed', { label: 'Glimmer', min: 0, max: 4, step: 1, integer: true, when: (s) => is('seascape')(s) && motion(s), hint: 'How many times the light on the waves comes and goes per loop', format: cycles('Still') }),
    // Folds
    R('folds', 'sheets', { label: 'Sheets', min: 1, max: 4, step: 1, integer: true }),
    R('folds', 'angle', { label: 'Angle', min: -90, max: 90, step: 1, unit: '°' }),
    R('folds', 'bend', { label: 'Bend', min: 0, max: 1.5, step: 0.01, hint: 'How strongly the sheets curve' }),
    R('folds', 'wave', { label: 'Wave', min: 0, max: 1, step: 0.01, hint: 'An S-shaped ripple along each edge' }),
    R('folds', 'spacing', { label: 'Spacing', min: 0, max: 1, step: 0.01 }),
    R('folds', 'offset', { label: 'Position', min: -0.6, max: 0.6, step: 0.01 }),
    R('folds', 'sheen', { label: 'Light', min: 0, max: 1, step: 0.01, hint: 'How bright the light rolling along the edges is' }),
    R('folds', 'softness', { label: 'Light width', min: 0, max: 1, step: 0.01, hint: 'How far the light spreads from each edge before the shade' }),
    R('folds', 'depth', { label: 'Depth', min: 0, max: 1, step: 0.01, hint: 'How deep the shade is away from the light' }),
    R('folds', 'shadow', { label: 'Shadow', min: 0, max: 1, step: 0.01, format: offOr, hint: 'The soft shadow each sheet casts on what lies beneath' }),
    R('folds', 'rim', { label: 'Filament', min: 0, max: 1, step: 0.01, format: offOr, hint: 'A thin bright line running alongside the front sheet' }),
    R('folds', 'speed', { label: 'Sway', min: 0, max: 4, step: 1, integer: true, when: (s) => is('folds')(s) && motion(s), hint: 'How many times the sheets sway per loop', format: cycles('Still') }),
    // Paper
    segmented(store, { path: 'style.paper.layout', label: 'Layout', when: is('paper'), hint: 'Layered hills across the picture, a tunnel of frames around the center, or nested arches rising from the bottom', options: [
      { value: 'waves', label: 'Waves' }, { value: 'rings', label: 'Rings' }, { value: 'arches', label: 'Arches' },
    ] }),
    R('paper', 'sheets', { label: 'Sheets', min: 2, max: 9, step: 1, integer: true }),
    R('paper', 'wave', { label: 'Wave', min: 0, max: 1.5, step: 0.01, hint: 'How far the cut edges curve' }),
    R('paper', 'detail', { label: 'Detail', min: 0, max: 1, step: 0.01, hint: 'Few broad curves or many small ones' }),
    R('paper', 'variety', { label: 'Variety', min: 0, max: 1, step: 0.01, hint: 'How different the sheets are from one another' }),
    R('paper', 'spread', { label: 'Spread', min: 0, max: 1, step: 0.01, hint: 'How much of the picture the stack fills' }),
    R('paper', 'position', { label: 'Position', min: -0.5, max: 0.5, step: 0.01 }),
    R('paper', 'angle', { label: 'Angle', min: -180, max: 180, step: 1, unit: '°' }),
    R('paper', 'shadow', { label: 'Shadow', min: 0, max: 1, step: 0.01, format: offOr, hint: 'The soft shadow each sheet casts on the sheets behind it' }),
    R('paper', 'softness', { label: 'Shadow softness', min: 0, max: 1, step: 0.01, when: (s) => is('paper')(s) && s.style.paper.shadow > 0 }),
    R('paper', 'depth', { label: 'Depth', min: 0, max: 1, step: 0.01, when: (s) => is('paper')(s) && s.style.paper.shadow > 0, hint: 'How far the sheets stand apart, so how far the shadows reach' }),
    R('paper', 'light', { label: 'Light from', min: -180, max: 180, step: 1, unit: '°', when: (s) => is('paper')(s) && s.style.paper.shadow > 0, hint: 'Where the light comes from (90° is the top); from below, each sheet\'s shadow falls on the sheet above it' }),
    R('paper', 'edge', { label: 'Edge light', min: 0, max: 1, step: 0.01, format: offOr, hint: 'The cut edges catching the light, and a slight curl in each sheet' }),
    R('paper', 'rough', { label: 'Hand cut', min: 0, max: 1, step: 0.01, format: offOr, hint: 'Little wobbles along the edges, as if cut by hand' }),
    R('paper', 'fibres', { label: 'Fibres', min: 0, max: 1, step: 0.01, format: offOr, hint: 'Fine paper fibres through every sheet' }),
    R('paper', 'speed', { label: 'Breathe', min: 0, max: 4, step: 1, integer: true, when: (s) => is('paper')(s) && motion(s), hint: 'How many times the sheets breathe and drift per loop', format: cycles('Still') }),
    // Paper sheet
    segmented(store, { path: 'style.sheet.form', label: 'Form', when: is('sheet'), hint: 'A flat sheet, crumpled and smoothed out again, folded like a letter or a map, or torn into strips laid one over another', options: [
      { value: 'flat', label: 'Flat' }, { value: 'crumpled', label: 'Crumpled' }, { value: 'folded', label: 'Folded' }, { value: 'torn', label: 'Torn' },
    ] }),
    segmented(store, { path: 'style.sheet.paper', label: 'Paper', when: is('sheet'), hint: 'Smooth, cold-pressed watercolor paper, kraft, handmade (cloudy, with flecks in your colors) or laid paper with the fine lines of old paper', options: [
      { value: 'smooth', label: 'Smooth' }, { value: 'watercolor', label: 'Watercolor' }, { value: 'kraft', label: 'Kraft' }, { value: 'handmade', label: 'Handmade' }, { value: 'laid', label: 'Laid' },
    ] }),
    R('sheet', 'wrinkles', { label: 'Wrinkles', min: 0, max: 1, step: 0.01, format: offOr, when: (s) => is('sheet')(s) && s.style.sheet.form !== 'flat', hint: 'How crumpled the paper is' }),
    R('sheet', 'size', { label: 'Crease size', min: 0, max: 1, step: 0.01, when: (s) => is('sheet')(s) && s.style.sheet.form !== 'flat' && s.style.sheet.wrinkles > 0, hint: 'Many small creases or a few big ones' }),
    R('sheet', 'folds', { label: 'Folds', min: 1, max: 8, step: 1, integer: true, when: (s) => is('sheet')(s) && s.style.sheet.form === 'folded', hint: 'Folds across the sheet first, like a letter, then down it, like a map' }),
    R('sheet', 'sheets', { label: 'Strips', min: 2, max: 8, step: 1, integer: true, when: (s) => is('sheet')(s) && s.style.sheet.form === 'torn' }),
    R('sheet', 'tear', { label: 'Tear', min: 0, max: 1, step: 0.01, when: (s) => is('sheet')(s) && s.style.sheet.form === 'torn', hint: 'How rough and wandering the torn edges are' }),
    R('sheet', 'edges', { label: 'White edges', min: 0, max: 1, step: 0.01, format: offOr, when: (s) => is('sheet')(s) && (s.style.sheet.form === 'torn' || s.style.sheet.form === 'folded'), hint: 'The paper\'s white core showing along the tears, or worn along the folds' }),
    R('sheet', 'shadow', { label: 'Shadow', min: 0, max: 1, step: 0.01, format: offOr, when: (s) => is('sheet')(s) && s.style.sheet.form === 'torn', hint: 'The soft shadow each strip casts on the one under it' }),
    R('sheet', 'spread', { label: 'Spread', min: 0, max: 1, step: 0.01, hint: 'How far the colors (or the strips) spread across the sheet' }),
    R('sheet', 'position', { label: 'Position', min: -0.5, max: 0.5, step: 0.01 }),
    R('sheet', 'angle', { label: 'Angle', min: -180, max: 180, step: 1, unit: '°' }),
    R('sheet', 'variety', { label: 'Variety', min: 0, max: 1, step: 0.01, when: (s) => is('sheet')(s) && s.style.sheet.form !== 'flat' && s.style.sheet.form !== 'crumpled', hint: 'How uneven the folds or the strips are' }),
    R('sheet', 'light', { label: 'Light from', min: -180, max: 180, step: 1, unit: '°', hint: 'Where the light comes from (90° is the top)' }),
    R('sheet', 'contrast', { label: 'Contrast', min: 0, max: 1, step: 0.01, hint: 'A high light (soft) or a low, raking one that shows every crease' }),
    R('sheet', 'grain', { label: 'Grain', min: 0, max: 1, step: 0.01, format: offOr, hint: 'The paper\'s tooth' }),
    R('sheet', 'fibres', { label: 'Fibres', min: 0, max: 1, step: 0.01, format: offOr }),
    R('sheet', 'specks', { label: 'Specks', min: 0, max: 1, step: 0.01, format: offOr, hint: 'Flecks in the paper (in your colors on handmade paper)' }),
    R('sheet', 'age', { label: 'Age', min: 0, max: 1, step: 0.01, format: offOr, hint: 'Yellowed toward the edges, with stains and foxing' }),
    R('sheet', 'speed', { label: 'Light sway', min: 0, max: 4, step: 1, integer: true, when: (s) => is('sheet')(s) && motion(s), hint: 'How many times the light sways across the paper per loop', format: cycles('Still') }),
    // Grunge
    segmented(store, { path: 'style.grunge.surface', label: 'Surface', when: is('grunge'), hint: 'Stained paper or concrete, a watercolor wash, sponged or suede specks, brushed plaster, ribs like corduroy, a sprayed fade, or bands of light in grain', options: [
      { value: 'stained', label: 'Stained' }, { value: 'wash', label: 'Wash' }, { value: 'speckle', label: 'Speckle' }, { value: 'plaster', label: 'Plaster' }, { value: 'ribbed', label: 'Ribbed' }, { value: 'spray', label: 'Spray' }, { value: 'glow', label: 'Glow' },
    ] }),
    R('grunge', 'scale', { label: 'Size', min: 0, max: 1, step: 0.01, hint: 'Small, busy stains or big, soft ones' }),
    R('grunge', 'contrast', { label: 'Contrast', min: 0, max: 1, step: 0.01, hint: 'How far the stains reach toward the lightest and darkest colors' }),
    R('grunge', 'detail', { label: 'Roughness', min: 0, max: 1, step: 0.01, hint: 'Smooth clouds, or rough, broken ones' }),
    R('grunge', 'warp', { label: 'Warp', min: 0, max: 1, step: 0.01, format: offOr, hint: 'How much the stains wander and swirl' }),
    R('grunge', 'grain', { label: 'Grain', min: 0, max: 1, step: 0.01, format: offOr, hint: 'Fine grain (on Speckle, Spray and Glow, how strong the specks are)' }),
    R('grunge', 'grit', { label: 'Speck size', min: 0, max: 1, step: 0.01, when: (s) => is('grunge')(s) && ['speckle', 'spray', 'glow', 'ribbed'].includes(s.style.grunge.surface), hint: 'Fine specks, like spray paint, or coarse ones, like a sponge' }),
    R('grunge', 'spots', { label: 'Drops', min: 0, max: 1, step: 0.01, format: offOr, when: (s) => is('grunge')(s) && s.style.grunge.surface === 'wash', hint: 'Round drops of paint, some darker and some lifted out lighter' }),
    R('grunge', 'lines', { label: 'Lines', min: 0, max: 1, step: 0.01, when: (s) => is('grunge')(s) && ['plaster', 'ribbed', 'spray'].includes(s.style.grunge.surface), hint: 'Broad brush strokes or narrow ones; few ribs or many; on Spray, past the middle, a sharper edge to the fade' }),
    R('grunge', 'turn', { label: 'Turn', min: -90, max: 90, step: 1, unit: '°', when: (s) => is('grunge')(s) && (['plaster', 'ribbed', 'glow'].includes(s.style.grunge.surface) || s.style.grunge.glow > 0), hint: 'Which way the strokes, ribs or light run' }),
    R('grunge', 'fade', { label: 'Fade', min: 0, max: 1, step: 0.01, format: offOr, hint: 'Colors running from one side to the other, as well as in stains' }),
    R('grunge', 'angle', { label: 'Fade angle', min: -180, max: 180, step: 1, unit: '°', when: (s) => is('grunge')(s) && s.style.grunge.fade > 0, hint: '90° runs from light at the top to dark at the bottom' }),
    R('grunge', 'position', { label: 'Fade position', min: -0.5, max: 0.5, step: 0.01, when: (s) => is('grunge')(s) && s.style.grunge.fade > 0 }),
    R('grunge', 'glow', { label: 'Light', min: 0, max: 1, step: 0.01, format: offOr, when: (s) => is('grunge')(s) && s.style.grunge.surface !== 'glow', hint: 'A soft band of light across the texture' }),
    R('grunge', 'burn', { label: 'Burnt edges', min: 0, max: 1, step: 0.01, format: offOr, hint: 'Darker toward the edges and corners' }),
    R('grunge', 'specks', { label: 'Specks', min: 0, max: 1, step: 0.01, format: offOr, hint: 'Flecks of dirt, and a few light ones' }),
    R('grunge', 'scratches', { label: 'Scratches', min: 0, max: 1, step: 0.01, format: offOr, hint: 'Fine cracks and scratches' }),
    R('grunge', 'relief', { label: 'Relief', min: 0, max: 1, step: 0.01, format: offOr, hint: 'The bumps of the surface catching a low light' }),
    R('grunge', 'light', { label: 'Light from', min: -180, max: 180, step: 1, unit: '°', when: (s) => is('grunge')(s) && s.style.grunge.relief > 0, hint: 'Where the light on the bumps comes from (90° is the top)' }),
    R('grunge', 'speed', { label: 'Stains shift', min: 0, max: 4, step: 1, integer: true, when: (s) => is('grunge')(s) && motion(s), hint: 'How many times the stains shift and come back per loop', format: cycles('Still') }),
    R('grunge', 'drift', { label: 'Light drift', min: 0, max: 4, step: 1, integer: true, when: (s) => is('grunge')(s) && motion(s) && (s.style.grunge.surface === 'glow' || s.style.grunge.glow > 0), hint: 'How many times the light drifts round per loop', format: cycles('Still') }),
    // Analog
    segmented(store, { path: 'style.analog.surface', label: 'Surface', when: is('analog'), hint: 'A cyanotype blooming blue over paper, scratched film, smeared photocopy toner, paint dragged with a squeegee, or one dry brush stroke', options: [
      { value: 'cyanotype', label: 'Cyanotype' }, { value: 'film', label: 'Film' }, { value: 'copy', label: 'Photocopy' }, { value: 'smear', label: 'Smear' }, { value: 'brush', label: 'Brush' },
    ] }),
    R('analog', 'scale', { label: 'Size', min: 0, max: 1, step: 0.01, hint: 'Small, busy shapes or big, soft ones' }),
    R('analog', 'contrast', { label: 'Contrast', min: 0, max: 1, step: 0.01, hint: 'Soft and even, or hard and dramatic' }),
    R('analog', 'detail', { label: 'Roughness', min: 0, max: 1, step: 0.01, hint: 'Smooth, or broken and dry' }),
    R('analog', 'warp', { label: 'Warp', min: 0, max: 1, step: 0.01, format: offOr, hint: 'How much the shapes wander' }),
    R('analog', 'streaks', { label: 'Streaks', min: 0, max: 1, step: 0.01, hint: 'How long and fine the streaks are (on film, how many long scratches)' }),
    R('analog', 'turn', { label: 'Turn', min: -90, max: 90, step: 1, unit: '°', hint: 'Which way the streaks, the smear or the stroke run' }),
    R('analog', 'spread', { label: 'Amount', min: 0, max: 1, step: 0.01, when: (s) => is('analog')(s) && s.style.analog.surface !== 'film', hint: 'How much of the picture is ink or paint (on Brush, how wide the stroke is)' }),
    R('analog', 'angle', { label: 'Angle', min: -180, max: 180, step: 1, unit: '°', when: (s) => is('analog')(s) && s.style.analog.surface !== 'brush', hint: 'Which way the tone deepens: -90° is darkest at the top' }),
    R('analog', 'position', { label: 'Position', min: -0.5, max: 0.5, step: 0.01, hint: 'Moves the tone (or the stroke) across' }),
    R('analog', 'grain', { label: 'Grain', min: 0, max: 1, step: 0.01, format: offOr, hint: 'Film grain (on Photocopy, how coarse the toner is)' }),
    R('analog', 'dust', { label: 'Dust', min: 0, max: 1, step: 0.01, format: offOr, hint: 'Specks of dust and stray hairs' }),
    R('analog', 'scratches', { label: 'Scratches', min: 0, max: 1, step: 0.01, format: offOr, hint: 'Fine, light scratches' }),
    R('analog', 'specks', { label: 'Specks', min: 0, max: 1, step: 0.01, format: offOr, hint: 'Flecks of the lightest color (on Brush, the spray around the stroke)' }),
    R('analog', 'leak', { label: 'Light leak', min: 0, max: 1, step: 0.01, format: offOr, hint: 'Light leaking in from the edges (on Photocopy, the scanner\'s light and its flare)' }),
    R('analog', 'tape', { label: 'Tape', min: 0, max: 1, step: 0.01, format: offOr, hint: 'Pieces of clear tape stuck on, as on a scanner\'s glass (more, the further it goes)' }),
    R('analog', 'border', { label: 'Torn border', min: 0, max: 1, step: 0.01, format: offOr, hint: 'A dark, torn frame with a bright, ragged rim' }),
    R('analog', 'speed', { label: 'Drift', min: 0, max: 4, step: 1, integer: true, when: (s) => is('analog')(s) && motion(s), hint: 'How many times the texture drifts round per loop', format: cycles('Still') }),
    R('analog', 'flicker', { label: 'Flicker', min: 0, max: 4, step: 1, integer: true, when: (s) => is('analog')(s) && motion(s), hint: 'Film grain boiling and the leak flickering; on Photocopy, how many times the scanner\'s light passes per loop', format: cycles('Still') }),
    // Flower blur
    segmented(store, { path: 'style.blooms.layout', label: 'Flowers', when: is('blooms'), hint: 'Scattered across a meadow, gathered in a bouquet, or one or two close to the lens', options: [
      { value: 'meadow', label: 'Meadow' }, { value: 'bouquet', label: 'Bouquet' }, { value: 'close', label: 'Close up' },
    ] }),
    R('blooms', 'count', { label: 'How many', min: 1, max: 9, step: 1, integer: true }),
    R('blooms', 'size', { label: 'Size', min: 0.4, max: 2, step: 0.01 }),
    R('blooms', 'petals', { label: 'Petals', min: 3, max: 16, step: 1, integer: true, hint: 'Petals per flower (each one has a few more or less)' }),
    R('blooms', 'swirl', { label: 'Swirl', min: 0, max: 1, step: 0.01, hint: 'Curls the petals round, as if each flower turned while the shutter was open' }),
    R('blooms', 'softness', { label: 'Softness', min: 0, max: 1, step: 0.01, hint: 'How soft the petals\' edges are (Distort\'s blur and motion blur soften the whole picture)' }),
    R('blooms', 'tilt', { label: 'Tilt', min: 0, max: 1, step: 0.01, hint: 'How much the flowers lean away, seen at a slant' }),
    R('blooms', 'heart', { label: 'Center size', min: 0, max: 2, step: 0.01 }),
    R('blooms', 'variety', { label: 'Color variety', min: 0, max: 1, step: 0.01, hint: 'From all alike to pale and deep flowers mixed' }),
    R('blooms', 'stems', { label: 'Stems', min: 0, max: 1, step: 0.01, format: offOr }),
    R('blooms', 'bokeh', { label: 'Bokeh', min: 0, max: 1, step: 0.01, format: offOr, hint: 'Soft discs of color out of focus behind' }),
    R('blooms', 'spread', { label: 'Spread', min: 0.3, max: 1.5, step: 0.01, hint: 'How far apart the flowers are' }),
    R('blooms', 'seed', { label: 'Arrangement', min: 1, max: 40, step: 1, integer: true, hint: 'Another arrangement of the same flowers' }),
    R('blooms', 'shiftX', { label: 'Move across', min: -1, max: 1, step: 0.01 }),
    R('blooms', 'shiftY', { label: 'Move up', min: -0.6, max: 0.6, step: 0.01 }),
    R('blooms', 'drift', { label: 'Drift', min: 0, max: 2, step: 0.01, format: offOr, when: (s) => is('blooms')(s) && motion(s), hint: 'How far the light behind drifts over the loop' }),
    R('blooms', 'sway', { label: 'Sway', min: 0, max: 2, step: 0.01, format: offOr, when: (s) => is('blooms')(s) && motion(s), hint: 'How far the flowers sway on their stems' }),
    R('blooms', 'speed', { label: 'Turn', min: 0, max: 3, step: 1, integer: true, when: (s) => is('blooms')(s) && motion(s), hint: 'How many times the flowers turn per loop', format: cycles('Still') }),
    // Afterbloom
    segmented(store, { path: 'style.garden.layout', label: 'Scene', when: is('garden'), hint: 'Where the flowers are and what they are seen through', options: [
      { value: 'memory', label: 'Faded photo' }, { value: 'glass', label: 'Glass petals' }, { value: 'hillside', label: 'Hillside' }, { value: 'dusk', label: 'Dusk' }, { value: 'prism', label: 'Prism' },
      { value: 'orchid', label: 'Spray' }, { value: 'buds', label: 'Dark room' }, { value: 'crystal', label: 'Crystal' }, { value: 'rain', label: 'Wet window' },
    ] }),
    segmented(store, { path: 'style.garden.flower', label: 'Flower', when: is('garden'), hint: 'Puts other real flowers in the same place and light', options: [
      { value: 'own', label: 'Its own' }, { value: 'daisy', label: 'Daisy' }, { value: 'anemone', label: 'Windflower' }, { value: 'crocus', label: 'Crocus' }, { value: 'mum', label: 'Chrysanthemum' }, { value: 'orchid', label: 'Orchid' }, { value: 'lisianthus', label: 'Lisianthus' },
    ] }),
    R('garden', 'bloom', { label: 'Bloom', min: 0, max: 3, step: 0.01, format: offOr, hint: 'How far the light of the petals spills over everything round them' }),
    R('garden', 'focus', { label: 'Out of focus', min: 0, max: 4, step: 0.01, hint: 'Zero is sharp from front to back' }),
    R('garden', 'camera', { label: 'Ghosts', min: 0, max: 4, step: 0.01, format: offOr, hint: 'How far the doubled flowers are smeared' }),
    R('garden', 'fringe', { label: 'Color fringe', min: 0, max: 5, step: 0.01, format: offOr, hint: 'Edges that split into warm and blue, as in old lenses and prisms' }),
    R('garden', 'through', { label: 'Light through petals', min: 0, max: 3, step: 0.01, format: offOr, hint: 'Light from behind, burning on the edges that face it' }),
    R('garden', 'turn', { label: 'Where it comes from', min: -180, max: 180, step: 1, unit: '°' }),
    R('garden', 'shade', { label: 'Patches of light', min: 0, max: 2, step: 0.01, format: offOr, hint: 'Light that falls through leaves, in patches' }),
    R('garden', 'size', { label: 'Size', min: 0.4, max: 3, step: 0.01 }),
    R('garden', 'cx', { label: 'Move across', min: -0.5, max: 1.5, step: 0.01 }),
    R('garden', 'cy', { label: 'Move down', min: -0.5, max: 1.5, step: 0.01 }),
    R('garden', 'drops', { label: 'Drops', min: 0, max: 1.5, step: 0.01, format: offOr, when: (s) => is('garden')(s) && s.style.garden.layout === 'rain' }),
    R('garden', 'dust', { label: 'Dust', min: 0, max: 1.5, step: 0.01, format: offOr, hint: 'Fine white points, as on old film' }),
    R('garden', 'seed', { label: 'Arrangement', min: 0, max: 60, step: 1, integer: true, hint: 'Other places and turns for the small flowers' }),
    R('garden', 'sway', { label: 'Sway', min: 0, max: 4, step: 0.01, format: offOr, when: (s) => is('garden')(s) && motion(s), hint: 'How far the flowers lean and breathe over the loop' }),
    // Afterlight
    segmented(store, { path: 'style.afterlight.layout', label: 'Scene', when: is('afterlight'), hint: 'What the light falls on', options: [
      { value: 'planet', label: 'Planet' }, { value: 'eclipse', label: 'Eclipse' }, { value: 'swirl', label: 'Swirl' }, { value: 'ridges', label: 'Ridges' },
      { value: 'crossing', label: 'Crossing' }, { value: 'tide', label: 'Tide' }, { value: 'clouds', label: 'Clouds' }, { value: 'veil', label: 'Veil' },
    ] }),
    R('afterlight', 'size', { label: 'Size', min: 0.3, max: 3, step: 0.01 }),
    R('afterlight', 'spread', { label: 'Spread', min: 0.3, max: 2.5, step: 0.01, hint: 'How far the light falls off from its edge' }),
    R('afterlight', 'softness', { label: 'Edge', min: 0, max: 2, step: 0.01, hint: 'A crisp line of light, or a soft one' }),
    R('afterlight', 'bend', { label: 'Bend', min: 0, max: 2, step: 0.01, when: (s) => is('afterlight')(s) && s.style.afterlight.layout !== 'planet', hint: 'How far the light curves, opens or winds' }),
    R('afterlight', 'count', { label: 'Count', min: 1, max: 5, step: 1, integer: true, when: (s) => is('afterlight')(s) && ['swirl', 'ridges', 'veil'].includes(s.style.afterlight.layout), hint: 'Arms, ridges or threads' }),
    R('afterlight', 'height', { label: 'Height', min: 0, max: 2, step: 0.01, when: (s) => is('afterlight')(s) && ['ridges', 'clouds', 'veil'].includes(s.style.afterlight.layout), hint: 'How high the ridges or the clouds rise, or how far apart the threads are' }),
    R('afterlight', 'echo', { label: 'Second light', min: 0, max: 1, step: 0.01, format: offOr, when: (s) => is('afterlight')(s) && ['planet', 'eclipse', 'ridges'].includes(s.style.afterlight.layout), hint: 'A glow round the planet, a second sheet of light round the eclipse, or a fold inside the first ridge' }),
    R('afterlight', 'sweep', { label: 'One side', min: 0, max: 1, step: 0.01, format: offOr, when: (s) => is('afterlight')(s) && s.style.afterlight.layout === 'planet', hint: 'Lights the planet from one side only; Lean turns that side' }),
    R('afterlight', 'light', { label: 'Light', min: 0, max: 1.5, step: 0.01 }),
    R('afterlight', 'core', { label: 'Core', min: 0, max: 1.5, step: 0.01, format: offOr, hint: 'The white-hot line' }),
    R('afterlight', 'warm', { label: 'Warm', min: 0, max: 1.5, step: 0.01, format: offOr }),
    R('afterlight', 'ember', { label: 'Ember', min: 0, max: 1.5, step: 0.01, format: offOr }),
    R('afterlight', 'accent', { label: 'Accent', min: 0, max: 1.5, step: 0.01, format: offOr }),
    R('afterlight', 'haze', { label: 'Haze', min: 0, max: 1.5, step: 0.01, format: offOr, hint: 'The second color, lying in the dark' }),
    R('afterlight', 'tilt', { label: 'Lean', min: -180, max: 180, step: 1, unit: '°' }),
    R('afterlight', 'squash', { label: 'Roundness', min: 0.2, max: 2, step: 0.01, when: (s) => is('afterlight')(s) && ['eclipse', 'ridges'].includes(s.style.afterlight.layout), hint: 'A flat hollow or a round one; narrow ridges or wide ones' }),
    R('afterlight', 'cx', { label: 'Move across', min: -1, max: 2, step: 0.01 }),
    R('afterlight', 'cy', { label: 'Move down', min: -0.5, max: 1.5, step: 0.01 }),
    R('afterlight', 'stars', { label: 'Stars', min: 0, max: 1.3, step: 0.01, format: offOr }),
    R('afterlight', 'dust', { label: 'Dust', min: 0, max: 1.5, step: 0.01, format: offOr, hint: 'Fine points that catch the light' }),
    R('afterlight', 'star', { label: 'Bright star', min: 0, max: 1.5, step: 0.01, format: offOr }),
    R('afterlight', 'starSize', { label: 'Star size', min: 0.2, max: 5, step: 0.01, when: (s) => is('afterlight')(s) && s.style.afterlight.star > 0 }),
    R('afterlight', 'starX', { label: 'Star across', min: 0, max: 1, step: 0.005, when: (s) => is('afterlight')(s) && s.style.afterlight.star > 0 }),
    R('afterlight', 'starY', { label: 'Star down', min: 0, max: 1, step: 0.005, when: (s) => is('afterlight')(s) && s.style.afterlight.star > 0 }),
    R('afterlight', 'seed', { label: 'Seed', min: 0, max: 60, step: 1, integer: true, hint: 'Other stars, ridges and clouds of the same kind' }),
    R('afterlight', 'flow', { label: 'Breathe', min: 0, max: 3, step: 0.01, format: offOr, when: (s) => is('afterlight')(s) && motion(s), hint: 'How far the light moves over the loop' }),
    R('afterlight', 'twinkle', { label: 'Twinkle', min: 0, max: 6, step: 1, integer: true, when: (s) => is('afterlight')(s) && motion(s), hint: 'How many times the stars twinkle per loop', format: cycles('Still') }),
    // Dune
    segmented(store, { path: 'style.dune.layout', label: 'Scene', when: is('dune'), hint: 'Long swells of sand, one dune against the sky, dunes one behind another in mist, or wind ripples close up', options: [
      { value: 'waves', label: 'Waves' }, { value: 'crest', label: 'Crest' }, { value: 'layers', label: 'Layers' }, { value: 'ripples', label: 'Ripples' },
    ] }),
    R('dune', 'size', { label: 'Size', min: 0.3, max: 3, step: 0.01 }),
    R('dune', 'count', { label: 'Count', min: 0.5, max: 8, step: 0.05, when: (s) => is('dune')(s) && s.style.dune.layout !== 'crest', hint: 'Waves of sand, dunes one behind another, or ripples' }),
    R('dune', 'bend', { label: 'Winding', min: 0, max: 3, step: 0.01, hint: 'How far the sand winds instead of running straight' }),
    R('dune', 'sharp', { label: 'Crest', min: 0, max: 1, step: 0.01, when: (s) => is('dune')(s) && ['waves', 'ripples'].includes(s.style.dune.layout), hint: 'A soft even swell, or a long slope up to a crest with a steep face behind it' }),
    R('dune', 'spine', { label: 'Spine', min: 0, max: 1, step: 0.01, format: offOr, when: (s) => is('dune')(s) && s.style.dune.layout === 'crest', hint: 'The dune\'s lit side and its shaded side meet in a sharp edge that winds down from the peak' }),
    R('dune', 'valley', { label: 'Valley', min: 0, max: 1, step: 0.01, format: offOr, when: (s) => is('dune')(s) && s.style.dune.layout === 'crest', hint: 'Two dunes, one either side, with a dip between them' }),
    R('dune', 'faces', { label: 'Faces', min: 0, max: 1.5, step: 0.01, format: offOr, when: (s) => is('dune')(s) && s.style.dune.layout === 'layers', hint: 'Each dune gets a side in the light and a side in the shade' }),
    R('dune', 'softness', { label: 'Softness', min: 0, max: 1, step: 0.01, hint: 'How soft the crests are' }),
    R('dune', 'contrast', { label: 'Light and shade', min: 0, max: 2.5, step: 0.01, hint: 'How deep the shade behind each crest is' }),
    R('dune', 'tone', { label: 'Light to dark', min: -1.5, max: 1.5, step: 0.01, when: (s) => is('dune')(s) && ['waves', 'ripples'].includes(s.style.dune.layout), hint: 'How far the picture runs from light at the top to dark at the bottom (or the other way)' }),
    R('dune', 'height', { label: 'Height', min: 0, max: 1, step: 0.01, hint: 'Where the crest sits, or how light the whole picture is' }),
    R('dune', 'lines', { label: 'Wind lines', min: 0, max: 2, step: 0.01, format: offOr, hint: 'Fine lines and ripples combed into the sand by the wind' }),
    R('dune', 'fine', { label: 'Line fineness', min: 0.3, max: 3, step: 0.01, when: (s) => is('dune')(s) && s.style.dune.lines > 0 }),
    R('dune', 'veins', { label: 'Crest light', min: 0, max: 1.5, step: 0.01, format: offOr, when: (s) => is('dune')(s) && ['waves', 'ripples'].includes(s.style.dune.layout), hint: 'A line of light along each crest' }),
    R('dune', 'haze', { label: 'Haze', min: 0, max: 1.5, step: 0.01, format: offOr, hint: 'Dust in the troughs, haze on the horizon, or mist between the dunes' }),
    R('dune', 'sun', { label: 'Sun', min: 0, max: 1, step: 0.01, format: offOr, when: (s) => is('dune')(s) && ['crest', 'layers'].includes(s.style.dune.layout), hint: 'A sun (or a moon) in the sky, behind the dunes' }),
    R('dune', 'sunSize', { label: 'Sun size', min: 0.02, max: 0.5, step: 0.005, when: (s) => is('dune')(s) && ['crest', 'layers'].includes(s.style.dune.layout) && s.style.dune.sun > 0 }),
    R('dune', 'sunX', { label: 'Sun across', min: 0, max: 1, step: 0.01, when: (s) => is('dune')(s) && ['crest', 'layers'].includes(s.style.dune.layout) && s.style.dune.sun > 0 }),
    R('dune', 'sunY', { label: 'Sun down', min: 0, max: 1, step: 0.01, when: (s) => is('dune')(s) && ['crest', 'layers'].includes(s.style.dune.layout) && s.style.dune.sun > 0 }),
    R('dune', 'sand', { label: 'Blowing sand', min: 0, max: 3, step: 0.01, format: offOr, hint: 'Sand flying in the wind' }),
    R('dune', 'wind', { label: 'Wind direction', min: -180, max: 180, step: 1, unit: '°', hint: 'The way the wind blows: the waves and the ripples lie across it and the sand flies along it' }),
    R('dune', 'light', { label: 'Light from', min: -180, max: 180, step: 1, unit: '°', hint: 'The side the light comes from' }),
    R('dune', 'shift', { label: 'Move across', min: -0.6, max: 0.6, step: 0.01 }),
    R('dune', 'seed', { label: 'Seed', min: 0, max: 60, step: 1, integer: true, hint: 'Another desert of the same kind' }),
    R('dune', 'flow', { label: 'Breathe', min: 0, max: 3, step: 0.01, format: offOr, when: (s) => is('dune')(s) && motion(s), hint: 'How far the sand shifts shape over the loop' }),
    R('dune', 'drift', { label: 'Travel', min: 0, max: 3, step: 1, integer: true, when: (s) => is('dune')(s) && motion(s) && s.style.dune.layout === 'waves', hint: 'How many waves the dunes travel with the wind per loop', format: cycles('Still') }),
    R('dune', 'creep', { label: 'Ripples creep', min: 0, max: 4, step: 1, integer: true, when: (s) => is('dune')(s) && motion(s) && ['crest', 'ripples'].includes(s.style.dune.layout), hint: 'How many ripples creep with the wind per loop', format: cycles('Still') }),
    R('dune', 'gust', { label: 'Gust', min: 0, max: 3, step: 1, integer: true, when: (s) => is('dune')(s) && motion(s) && s.style.dune.sand > 0, hint: 'How fast the sand flies', format: cycles('Still') }),
    // Storm
    segmented(store, { path: 'style.storm.layout', label: 'Scene', when: is('storm'), hint: 'Clouds that fill the picture, or a dark cloud deck over a horizon', options: [
      { value: 'clouds', label: 'Clouds' }, { value: 'horizon', label: 'Horizon' },
    ] }),
    R('storm', 'size', { label: 'Cloud size', min: 0.3, max: 3, step: 0.01 }),
    R('storm', 'cover', { label: 'Cover', min: 0, max: 1, step: 0.01, hint: 'How dark and thick the clouds are' }),
    R('storm', 'contrast', { label: 'Contrast', min: 0.2, max: 2, step: 0.01, hint: 'From an even grey sky to hard light and dark' }),
    R('storm', 'turbulence', { label: 'Turbulence', min: 0, max: 3, step: 0.01, hint: 'How torn the clouds are' }),
    R('storm', 'tone', { label: 'Light to dark', min: -1.5, max: 1.5, step: 0.01, hint: 'Lighter toward the bottom of the picture, or toward the top' }),
    R('storm', 'seed', { label: 'Seed', min: 0, max: 60, step: 1, integer: true, hint: 'Another sky of the same kind' }),
    R('storm', 'swirl', { label: 'Swirl', min: -3, max: 3, step: 0.01, format: (v) => (v ? v.toFixed(2) : 'Off'), when: (s) => is('storm')(s) && stClouds(s), hint: 'The clouds wind round the moon\'s place and open there in an eye (either way round)' }),
    R('storm', 'horizon', { label: 'Horizon', min: 0.3, max: 0.95, step: 0.005, when: (s) => is('storm')(s) && !stClouds(s), hint: 'How far down the picture the horizon lies' }),
    R('storm', 'glow', { label: 'Horizon light', min: 0, max: 1.5, step: 0.01, format: offOr, when: (s) => is('storm')(s) && !stClouds(s), hint: 'The band of pale light between the cloud deck and the ground' }),
    R('storm', 'mist', { label: 'Mist', min: 0, max: 1.5, step: 0.01, format: offOr, when: (s) => is('storm')(s) && !stClouds(s), hint: 'Haze lying on the horizon' }),
    R('storm', 'shafts', { label: 'Rain shafts', min: 0, max: 1.5, step: 0.01, format: offOr, when: (s) => is('storm')(s) && !stClouds(s), hint: 'Dark curtains of rain hanging from the deck across the light' }),
    R('storm', 'funnel', { label: 'Twister', min: 0, max: 1, step: 0.01, format: offOr, when: (s) => is('storm')(s) && !stClouds(s), hint: 'A funnel that hangs from the deck down to the ground' }),
    R('storm', 'funnelX', { label: 'Twister across', min: 0, max: 1, step: 0.01, when: (s) => is('storm')(s) && !stClouds(s) && s.style.storm.funnel > 0 }),
    R('storm', 'moon', { label: 'Moon', min: 0, max: 1.5, step: 0.01, format: offOr, hint: 'A moon (or a low sun) behind the clouds: its disc shows where they are thin, its light comes through them' }),
    R('storm', 'moonSize', { label: 'Moon size', min: 0.01, max: 0.3, step: 0.005, when: (s) => is('storm')(s) && (s.style.storm.moon > 0 || (stClouds(s) && s.style.storm.swirl !== 0)), hint: 'The moon\'s size (and the size of a swirl\'s eye)' }),
    R('storm', 'moonX', { label: 'Moon across', min: 0, max: 1, step: 0.01, when: (s) => is('storm')(s) && (s.style.storm.moon > 0 || (stClouds(s) && s.style.storm.swirl !== 0)), hint: 'Move the moon (and the center of a swirl) left or right' }),
    R('storm', 'moonY', { label: 'Moon down', min: 0, max: 1, step: 0.01, when: (s) => is('storm')(s) && (s.style.storm.moon > 0 || (stClouds(s) && s.style.storm.swirl !== 0)), hint: 'Move the moon (and the center of a swirl) up or down' }),
    R('storm', 'flash', { label: 'Flash', min: 0, max: 2, step: 0.01, format: offOr, hint: 'How brightly the lightning lights the clouds from inside' }),
    R('storm', 'flashSize', { label: 'Flash size', min: 0.05, max: 1, step: 0.01, when: (s) => is('storm')(s) && s.style.storm.flash > 0, hint: 'How much of the sky a flash lights' }),
    R('storm', 'bolt', { label: 'Bolt', min: 0, max: 1.5, step: 0.01, format: offOr, hint: 'A lightning bolt you can see, not only its light in the clouds' }),
    segmented(store, { path: 'style.storm.boltKind', label: 'Bolt kind', when: (s) => is('storm')(s) && stBolt(s), hint: 'It strikes down to the ground, or crawls across the sky under the clouds', options: [
      { value: 'strike', label: 'Strike' }, { value: 'crawl', label: 'Crawl' },
    ] }),
    R('storm', 'boltX', { label: 'Bolt across', min: 0, max: 1, step: 0.01, when: (s) => is('storm')(s) && stBolt(s) && s.style.storm.boltKind !== 'crawl', hint: 'Where the bolt comes down' }),
    R('storm', 'wander', { label: 'Wander', min: 0, max: 1, step: 0.01, when: (s) => is('storm')(s) && stBolt(s) && s.style.storm.boltKind !== 'crawl', hint: 'How far from that place each new strike may fall' }),
    R('storm', 'forks', { label: 'Forks', min: 0, max: 6, step: 1, integer: true, when: (s) => is('storm')(s) && stBolt(s) }),
    R('storm', 'jag', { label: 'Jagged', min: 0, max: 2, step: 0.01, when: (s) => is('storm')(s) && stBolt(s), hint: 'From a nearly straight bolt to a wild zigzag' }),
    R('storm', 'boltWidth', { label: 'Bolt width', min: 0.3, max: 3, step: 0.01, when: (s) => is('storm')(s) && stBolt(s) }),
    R('storm', 'live', { label: 'Life', min: 0, max: 1, step: 0.01, format: offOr, when: (s) => is('storm')(s) && stBolt(s), hint: 'The bolt grows from the cloud, flickers, and its forks come and go' }),
    R('storm', 'writhe', { label: 'Squirm', min: 0, max: 2, step: 0.01, format: offOr, when: (s) => is('storm')(s) && stBolt(s) && s.style.storm.live > 0, hint: 'How far the bolt\'s path squirms while it is lit' }),
    R('storm', 'rain', { label: 'Rain', min: 0, max: 2, step: 0.01, format: offOr }),
    R('storm', 'slant', { label: 'Rain slant', min: -45, max: 45, step: 1, unit: '°', when: (s) => is('storm')(s) && (s.style.storm.rain > 0 || s.style.storm.shafts > 0), hint: 'How far the wind leans the rain' }),
    R('storm', 'rainLength', { label: 'Rain streaks', min: 0.3, max: 3, step: 0.01, when: (s) => is('storm')(s) && s.style.storm.rain > 0, hint: 'How long each streak of rain is' }),
    R('storm', 'strikes', { label: 'Strikes', min: 0, max: 8, step: 1, integer: true, when: (s) => is('storm')(s) && (s.style.storm.flash > 0 || stBolt(s)), hint: 'How many times the lightning strikes per loop (0: it stays lit all the time)', format: (v) => (v > 0 ? `${v}×` : 'Always lit') }),
    R('storm', 'hold', { label: 'Stays lit', min: 0, max: 1, step: 0.01, when: (s) => is('storm')(s) && (s.style.storm.flash > 0 || stBolt(s)), hint: 'How brightly the lightning stays on after it strikes (0: only a flash)' }),
    R('storm', 'timing', { label: 'First strike', min: 0, max: 1, step: 0.005, when: (s) => is('storm')(s) && (s.style.storm.flash > 0 || stBolt(s)) && s.style.storm.strikes > 0, hint: 'When in the loop the first strike falls: move it so the still image or the first frame catches the lightning' }),
    R('storm', 'boil', { label: 'Breathe', min: 0, max: 3, step: 0.01, format: offOr, when: (s) => is('storm')(s) && motion(s), hint: 'How far the clouds turn over as they move' }),
    R('storm', 'drift', { label: 'Travel', min: 0, max: 2, step: 0.01, format: offOr, when: (s) => is('storm')(s) && motion(s), hint: 'How far the clouds travel over the loop (in a swirl, how far they turn)' }),
    R('storm', 'wind', { label: 'Cloud direction', min: -180, max: 180, step: 1, unit: '°', when: (s) => is('storm')(s) && motion(s) && stClouds(s) && s.style.storm.swirl === 0 && s.style.storm.drift > 0, hint: 'The way the clouds travel' }),
    R('storm', 'rainSpeed', { label: 'Rain speed', min: 1, max: 4, step: 1, integer: true, when: (s) => is('storm')(s) && motion(s) && s.style.storm.rain > 0, format: cycles('Still') }),
    // Soft flame
    segmented(store, { path: 'style.flame.layout', label: 'Shape', when: is('flame'), hint: 'A rising plume, liquid ribbons, one wave of light, a round bloom, or a glow with tongues along its top', options: [
      { value: 'plume', label: 'Plume' }, { value: 'ribbons', label: 'Ribbons' }, { value: 'wave', label: 'Wave' }, { value: 'bloom', label: 'Bloom' }, { value: 'tongues', label: 'Tongues' },
    ] }),
    R('flame', 'size', { label: 'Size', min: 0.3, max: 3, step: 0.01 }),
    R('flame', 'width', { label: 'Width', min: 0.03, max: 1.5, step: 0.01 }),
    R('flame', 'reach', { label: 'Reach', min: 0.05, max: 3, step: 0.01, when: (s) => is('flame')(s) && s.style.flame.layout !== 'ribbons', hint: 'How long the plume is, how high the wave or the tongues go, how tall the bloom is' }),
    R('flame', 'count', { label: 'Count', min: 0, max: 8, step: 0.05, when: (s) => is('flame')(s) && s.style.flame.layout !== 'plume', hint: 'Ribbons, waves across, lobes round the bloom, or tongues' }),
    R('flame', 'softness', { label: 'Softness', min: 0, max: 1.5, step: 0.01, hint: 'How far the light falls off round the shape' }),
    R('flame', 'contrast', { label: 'Core', min: 0.2, max: 3, step: 0.01, hint: 'Lower lets the core spread; higher keeps it small in a wide halo' }),
    R('flame', 'turbulence', { label: 'Turbulence', min: 0, max: 3, step: 0.01, hint: 'How far the flow bends the shape' }),
    R('flame', 'detail', { label: 'Wisp size', min: 0.3, max: 4, step: 0.01, hint: 'Higher makes smaller, busier wisps' }),
    R('flame', 'stretch', { label: 'Wisp height', min: 0.3, max: 5, step: 0.01, hint: 'How tall the wisps are against their width' }),
    R('flame', 'vary', { label: 'Color drift', min: 0, max: 1, step: 0.01, format: offOr, hint: 'Lets the colors wander across the shape' }),
    R('flame', 'spray', { label: 'Spray', min: 0, max: 1, step: 0.01, format: offOr, hint: 'Dissolves the light into fine specks, like spray paint' }),
    R('flame', 'lean', { label: 'Lean', min: -180, max: 180, step: 1, unit: '°' }),
    R('flame', 'cx', { label: 'Move across', min: -0.2, max: 1.2, step: 0.01 }),
    R('flame', 'cy', { label: 'Move down', min: -0.4, max: 1.4, step: 0.01 }),
    R('flame', 'seed', { label: 'Seed', min: 0, max: 60, step: 1, integer: true, hint: 'Another flow for the same shape' }),
    R('flame', 'flow', { label: 'Flow', min: 0, max: 3, step: 0.01, format: offOr, when: (s) => is('flame')(s) && motion(s), hint: 'How far the smoke moves over the loop' }),
    R('flame', 'sway', { label: 'Sway', min: 0, max: 3, step: 0.01, format: offOr, when: (s) => is('flame')(s) && motion(s), hint: 'How far the whole shape sways over the loop' }),
    // Line field
    segmented(store, { path: 'style.linefield.layout', label: 'Field', when: is('linefield'), hint: 'What the strokes follow: waves, a swirl round a point, a soft noise flow, or rays bursting from a point', options: [
      { value: 'waves', label: 'Waves' }, { value: 'swirl', label: 'Swirl' }, { value: 'flow', label: 'Flow' }, { value: 'burst', label: 'Burst' },
    ] }),
    R('linefield', 'cell', { label: 'Spacing', min: 6, max: 30, step: 1, integer: true, unit: ' px', hint: 'The grid at 1080p (it scales with the size, so 4K has the same look). Wider spacing reads better on phones and after social media compression' }),
    R('linefield', 'length', { label: 'Stroke length', min: 0.2, max: 1.6, step: 0.01, hint: 'How long each stroke is, in cells: past 1 they overlap into lines' }),
    R('linefield', 'weight', { label: 'Stroke weight', min: 0.6, max: 4, step: 0.05, unit: ' px', hint: 'How thick the strokes are at 1080p' }),
    R('linefield', 'rows', { label: 'Row spacing', min: 0.4, max: 1.6, step: 0.01, hint: 'The rows\' spacing against the columns\': below 1 the rows sit closer, for a finer hatch' }),
    R('linefield', 'intensity', { label: 'Light', min: 0.3, max: 2, step: 0.01, hint: 'How strong the light is: more strokes lit, and brighter' }),
    R('linefield', 'contrast', { label: 'Contrast', min: 0.4, max: 3, step: 0.01, hint: 'How sharply the light falls off: higher leaves only the brightest strokes' }),
    R('linefield', 'follow', { label: 'Length follows light', min: 0, max: 1, step: 0.01, hint: 'Dim strokes get shorter, so the light also shows in their length' }),
    R('linefield', 'bands', { label: 'Bands', min: 1, max: 8, step: 1, integer: true, when: (s) => is('linefield')(s) && s.style.linefield.layout !== 'flow', hint: 'Bands of light (Waves), arms (Swirl) or rays (Burst)' }),
    R('linefield', 'bend', { label: 'Bend', min: 0, max: 2.5, step: 0.01, hint: 'How much the strokes curve: the waves\' swell, the swirl\'s spiral, the flow\'s turns, the rays\' wobble' }),
    R('linefield', 'width', { label: 'Width', min: 0.3, max: 2.5, step: 0.01, hint: 'How wide the bands, rings or rays of light are' }),
    R('linefield', 'glow', { label: 'Glow size', min: 0.4, max: 2.5, step: 0.01, hint: 'How far the light reaches' }),
    R('linefield', 'cx', { label: 'Center across', min: 0, max: 1, step: 0.01, when: (s) => is('linefield')(s) && ['swirl', 'burst'].includes(s.style.linefield.layout), hint: 'Where the swirl or burst is, from left to right' }),
    R('linefield', 'cy', { label: 'Center down', min: 0, max: 1, step: 0.01, when: (s) => is('linefield')(s) && ['swirl', 'burst'].includes(s.style.linefield.layout), hint: 'Where the swirl or burst is, from top to bottom' }),
    R('linefield', 'jitter', { label: 'Jitter', min: 0, max: 1, step: 0.01, format: offOr, hint: 'Moves each stroke a little off the grid, for a hand-drawn look and less moiré' }),
    R('linefield', 'shiftX', { label: 'Move across', min: -800, max: 800, step: 10, hint: 'Moves the field and the light left or right (the grid stays put)' }),
    R('linefield', 'shiftY', { label: 'Move up', min: -500, max: 500, step: 10, hint: 'Moves the field and the light down or up' }),
    R('linefield', 'size', { label: 'Zoom', min: 0.4, max: 2.5, step: 0.01, hint: 'Makes the field and its light bigger or smaller' }),
    R('linefield', 'drift', { label: 'Drift', min: 0, max: 2, step: 0.01, format: offOr, when: (s) => is('linefield')(s) && motion(s), hint: 'How far the field sways over the loop' }),
    R('linefield', 'speed', { label: 'Roll', min: 0, max: 4, step: 1, integer: true, when: (s) => is('linefield')(s) && motion(s), hint: 'How many times the light rolls on along the strokes per loop', format: cycles('Still') }),
    // Dither dots
    segmented(store, { path: 'style.dither.layout', label: 'Light', when: is('dither'), hint: 'What the light under the dots is: a ribbon rising over a dome, glows in two corners, waves rolling across, rings spreading from a point, or a lit orb', options: [
      { value: 'ribbon', label: 'Ribbon' }, { value: 'glows', label: 'Glows' }, { value: 'waves', label: 'Waves' }, { value: 'ripples', label: 'Ripples' }, { value: 'orb', label: 'Orb' },
    ] }),
    R('dither', 'cell', { label: 'Dot size', min: 2, max: 8, step: 1, integer: true, unit: ' px', hint: 'The size of a dot at 1080p (it scales with the size, so 4K has the same look). Bigger dots look more like pixels and survive social media compression better' }),
    segmented(store, { path: 'style.dither.matrix', label: 'Screen', when: is('dither'), hint: 'The pattern of thresholds: 8 × 8 gives fine, even steps; 4 × 4 a coarser crosshatch', options: [
      { value: 8, label: 'Fine 8×8' }, { value: 4, label: 'Coarse 4×4' },
    ] }),
    R('dither', 'intensity', { label: 'Light', min: 0.3, max: 1.6, step: 0.01, hint: 'How strong the light is: more dots everywhere, or fewer. Keep the brightest parts below solid so the tiny holes stay' }),
    R('dither', 'width', { label: 'Width', min: 0.4, max: 2, step: 0.01, when: (s) => is('dither')(s) && s.style.dither.layout !== 'glows', hint: 'How wide the ribbon, the waves, the rings or the orb\'s halo are' }),
    R('dither', 'glow', { label: 'Glow size', min: 0.5, max: 1.8, step: 0.01, hint: 'How big the dome, the glows, the rings or the orb are' }),
    R('dither', 'third', { label: 'Third glow', min: 0, max: 1, step: 0.01, format: offOr, when: (s) => is('dither')(s) && s.style.dither.layout === 'glows', hint: 'A smaller glow in the top right' }),
    R('dither', 'waves', { label: 'Waves', min: 2, max: 6, step: 1, integer: true, when: (s) => is('dither')(s) && s.style.dither.layout === 'waves', hint: 'How many bands of light' }),
    R('dither', 'shiftX', { label: 'Move across', min: -600, max: 600, step: 10, hint: 'Moves the light left or right (the dots stay put)' }),
    R('dither', 'shiftY', { label: 'Move up', min: -400, max: 400, step: 10, hint: 'Moves the light down or up' }),
    R('dither', 'size', { label: 'Zoom', min: 0.5, max: 2, step: 0.01, hint: 'Makes the whole light bigger or smaller' }),
    R('dither', 'drift', { label: 'Drift', min: 0, max: 2, step: 0.01, format: offOr, when: (s) => is('dither')(s) && motion(s), hint: 'How far the light drifts and breathes over the loop' }),
    R('dither', 'speed', { label: 'Roll', min: 0, max: 4, step: 1, integer: true, when: (s) => is('dither')(s) && motion(s) && ['waves', 'ripples'].includes(s.style.dither.layout), hint: 'How many times the waves or rings roll on per loop', format: cycles('Still') }),
    R('dither', 'pulses', { label: 'Pulses', min: 0, max: 4, step: 1, integer: true, when: (s) => is('dither')(s) && motion(s), hint: 'Rings of light spreading from a point through the dots, this many per loop. Keep them rare', format: cycles('Off') }),
    R('dither', 'pulse', { label: 'Pulse strength', min: 0.1, max: 0.7, step: 0.01, when: (s) => is('dither')(s) && motion(s) && s.style.dither.pulses > 0, hint: 'Soft (0.3–0.4) looks best; strong pulses make the field busy' }),
    R('dither', 'pulseX', { label: 'Pulse across', min: 0, max: 1, step: 0.01, when: (s) => is('dither')(s) && motion(s) && s.style.dither.pulses > 0, hint: 'Where the pulses start, from left to right' }),
    R('dither', 'pulseY', { label: 'Pulse down', min: 0, max: 1, step: 0.01, when: (s) => is('dither')(s) && motion(s) && s.style.dither.pulses > 0, hint: 'Where the pulses start, from top to bottom' }),
    // Relief
    segmented(store, { path: 'style.relief.layout', label: 'Shape', when: is('relief'), hint: 'Glowing channels with light pooled in their wells, interlocking slabs with hairline edges, liquid metal, a glowing wave crest, or sculpted channels, arcs and waves', options: [
      { value: 'wells', label: 'Wells' }, { value: 'slabs', label: 'Slabs' }, { value: 'liquid', label: 'Liquid' }, { value: 'crest', label: 'Crest' }, { value: 'channels', label: 'Channel' }, { value: 'arcs', label: 'Arcs' }, { value: 'ribbons', label: 'Waves' },
    ] }),
    segmented(store, { path: 'style.relief.form', label: 'Form', when: (s) => is('relief')(s) && ['channels', 'arcs', 'ribbons', 'liquid'].includes(s.style.relief.layout), hint: 'Shapes standing out of the surface, or pressed into it', options: [
      { value: 'raised', label: 'Raised' }, { value: 'carved', label: 'Carved' },
    ] }),
    segmented(store, { path: 'style.relief.slab', label: 'Slabs', when: (s) => is('relief')(s) && s.style.relief.layout === 'slabs', hint: 'Interlocking S shapes, terraced steps, arches or rows of capsules', options: [
      { value: 'interlock', label: 'Interlock' }, { value: 'steps', label: 'Steps' }, { value: 'arches', label: 'Arches' }, { value: 'capsules', label: 'Capsules' },
    ] }),
    R('relief', 'scale', { label: 'Size', min: 0, max: 1, step: 0.01 }),
    R('relief', 'width', { label: 'Width', min: 0, max: 1, step: 0.01, hint: 'How wide the shapes are (for liquid metal, how much it swirls)' }),
    R('relief', 'depth', { label: 'Depth', min: 0, max: 1, step: 0.01, hint: 'How steeply the shapes rise' }),
    R('relief', 'round', { label: 'Roundness', min: 0, max: 1, step: 0.01, when: (s) => is('relief')(s) && s.style.relief.layout !== 'liquid', hint: 'Crisp edges with a fine line of light at 0, soft pillowy curves at 1' }),
    R('relief', 'angle', { label: 'Angle', min: -180, max: 180, step: 1, unit: '°' }),
    R('relief', 'light', { label: 'Light from', min: -180, max: 180, step: 1, unit: '°', hint: 'Where the cool light comes from (90° is the top); the warm one faces it' }),
    R('relief', 'height', { label: 'Light height', min: 0, max: 1, step: 0.01, hint: 'Low, grazing light that only catches the edges at 0; light from higher up at 1' }),
    R('relief', 'gloss', { label: 'Gloss', min: 0, max: 1, step: 0.01, hint: 'Matte at 0, polished metal with crisp highlights at 1' }),
    R('relief', 'warm', { label: 'Warm light', min: 0, max: 1, step: 0.01, format: offOr, hint: 'The second light, from the other side, in the third color' }),
    R('relief', 'falloff', { label: 'Falloff', min: 0, max: 1, step: 0.01, hint: 'How much the light fades across the picture' }),
    R('relief', 'glow', { label: 'Glow', min: 0, max: 1, step: 0.01, format: offOr, when: (s) => is('relief')(s) && s.style.relief.layout !== 'liquid', hint: 'Light spilling from the edges into the dark around them' }),
    R('relief', 'swing', { label: 'Light swing', min: 0, max: 1, step: 0.01, format: offOr, when: (s) => is('relief')(s) && motion(s), hint: 'How far the light swings to and fro over the loop' }),
    R('relief', 'flow', { label: 'Flow', min: 0, max: 1, step: 0.01, format: offOr, when: (s) => is('relief')(s) && motion(s), hint: 'How much the shapes themselves move' }),
    R('relief', 'sweep', { label: 'Sweep', min: 0, max: 1, step: 0.01, format: offOr, when: (s) => is('relief')(s) && motion(s), hint: 'A band of brighter light gliding across once per loop' }),
    R('relief', 'speed', { label: 'Motion', min: 0, max: 4, step: 1, integer: true, when: (s) => is('relief')(s) && motion(s), hint: 'How many times the light swings and the shapes move per loop', format: cycles('Still') }),
    // Ocean
    segmented(store, { path: 'style.ocean.layout', label: 'Shore', when: is('ocean'), hint: 'A coastline, scattered islands, a ring of reef around a lagoon, or open sea with swell', options: [
      { value: 'coast', label: 'Coast' }, { value: 'islands', label: 'Islands' }, { value: 'atoll', label: 'Atoll' }, { value: 'open', label: 'Open sea' },
    ] }),
    R('ocean', 'scale', { label: 'Zoom', min: 0, max: 1, step: 0.01, hint: 'A wide view from orbit at 0, a close one at 1' }),
    R('ocean', 'land', { label: 'Land', min: 0, max: 1, step: 0.01, when: (s) => is('ocean')(s) && s.style.ocean.layout !== 'open', hint: 'How much of the view is land' }),
    R('ocean', 'detail', { label: 'Coast detail', min: 0, max: 1, step: 0.01, hint: 'Smooth shores at 0, ragged rocky ones at 1' }),
    R('ocean', 'angle', { label: 'Direction', min: -180, max: 180, step: 1, unit: '°', when: (s) => is('ocean')(s) && ['coast', 'open'].includes(s.style.ocean.layout), hint: 'Where the land lies (or which way the swell runs)' }),
    R('ocean', 'shallows', { label: 'Shallows', min: 0, max: 1, step: 0.01, hint: 'How far the light, shallow water reaches before the deep' }),
    R('ocean', 'surf', { label: 'Surf', min: 0, max: 1, step: 0.01, format: offOr, hint: 'White water breaking on the shore' }),
    R('ocean', 'waves', { label: 'Waves', min: 0, max: 1, step: 0.01, format: offOr, hint: 'Lines of waves rolling in' }),
    R('ocean', 'sparkle', { label: 'Sun glint', min: 0, max: 1, step: 0.01, format: offOr, hint: 'The sun sparkling on the water' }),
    R('ocean', 'relief', { label: 'Relief', min: 0, max: 1, step: 0.01, when: (s) => is('ocean')(s) && s.style.ocean.layout !== 'open', hint: 'Hills and ridges on the land, lit from one side' }),
    R('ocean', 'clouds', { label: 'Clouds', min: 0, max: 1, step: 0.01, format: offOr, hint: 'Wisps of cloud drifting over, with their shadows below' }),
    R('ocean', 'mottle', { label: 'Mottle', min: 0, max: 1, step: 0.01, format: offOr, hint: 'Soft, cloudy patches of darker and lighter water, like paint pooling' }),
    R('ocean', 'specks', { label: 'Specks', min: 0, max: 1, step: 0.01, format: offOr, hint: 'Grain and flecks of pigment in the water, and spray by the shore' }),
    R('ocean', 'contours', { label: 'Contours', min: 0, max: 1, step: 0.01, format: offOr, hint: 'The depth in bands with fine edges, like a chart of the sea' }),
    R('ocean', 'speed', { label: 'Swell', min: 0, max: 4, step: 1, integer: true, when: (s) => is('ocean')(s) && motion(s), hint: 'How many times the waves roll in per loop (the clouds drift with them)', format: cycles('Still') }),
  ];
}
