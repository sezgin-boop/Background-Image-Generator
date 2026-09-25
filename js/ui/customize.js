// "Customize" section: the handful of controls that matter most for the current preset,
// defined per preset in presets.js (falls back to general controls for custom designs).

import { h } from './dom.js';
import { slider, segmented, toggle, color, colorInput, subhead, note, custom, speedSlider } from './controls.js';
import { getPath, setPath, hydrate, clone } from '../state.js';
import { SCENE_PRESETS } from '../presets.js';
import { presetVariations } from '../variations.js';
import { renderThumbnail } from '../export.js';

const GENERIC = [
  { kind: 'color', path: 'gradient.stops.0.color', label: 'First color' },
  { kind: 'color', path: (s) => `gradient.stops.${s.gradient.stops.length - 1}.color`, label: 'Last color' },
  { kind: 'slider', path: 'shape.zoom', label: 'Scale', min: 0.1, max: 4, step: 0.01 },
  { kind: 'slider', path: 'shape.angle', label: 'Angle', min: 0, max: 360, step: 1, unit: '°' },
  { kind: 'slider', path: 'distort.warp', label: 'Warp', min: 0, max: 1.5, step: 0.01 },
  { kind: 'slider', path: 'distort.blur', label: 'Blur', min: 0, max: 1, step: 0.005 },
  { kind: 'slider', path: 'effects.grain', label: 'Grain', min: 0, max: 1, step: 0.005 },
];

/** One color picker driving several paths (e.g. both edges of a beam). */
function multiColor(store, { paths, label, when }) {
  const ci = colorInput({
    value: getPath(store.state, paths[0]) || '#ffffff',
    label,
    onInput: (v) => store.update((s) => paths.forEach((p) => getPath(s, p) !== undefined && setPath(s, p, v)), { commit: false, path: 'gradient.stops' }),
    onChange: () => store.commit(),
  });
  const row = h('div', { class: 'ctl ctl-inline' }, h('label', { class: 'ctl-label' }, label), ci.el);
  return { el: row, when, sync: (state) => ci.set(getPath(state, paths[0]) || '#ffffff') };
}

function build(store, spec, getState) {
  return spec.map((c) => {
    if (c.kind === 'color' && c.paths) return multiColor(store, { paths: c.paths, label: c.label, when: (s) => getPath(s, c.paths[0]) !== undefined });
    const path = typeof c.path === 'function' ? () => c.path(getState()) : c.path;
    const exists = (s) => getPath(s, typeof path === 'function' ? path() : path) !== undefined;
    const when = (s) => exists(s) && (!c.when || c.when(s));
    switch (c.kind) {
      case 'color':
        return color(store, { path, label: c.label, when });
      case 'toggle':
        return toggle(store, { path, label: c.label, when, hint: c.hint });
      case 'segmented':
        return segmented(store, { path, label: c.label, options: c.options, when, hint: c.hint });
      case 'head':
        return subhead(c.label, { when: c.when });
      default:
        return slider(store, { ...c, path, when });
    }
  });
}

// Thumbnails of each preset's variations, kept while the page is open.
const thumbCache = new Map();

/** "Color variations": the preset in other color families, one click each (with a live thumbnail). */
function variationRow(store) {
  const grid = h('div', { class: 'variations', role: 'group', 'aria-label': 'Color variations' });
  const el = h('div', { class: 'ctl' }, h('div', { class: 'ctl-label var-label' }, 'Color variations'), grid);
  let builtFor = null;
  let chips = [];
  let queue = [];
  let timer = 0;

  function drawNext() {
    const job = queue.shift();
    if (!job) return;
    if (!job.img.isConnected) {
      queue = [];
      return;
    }
    try {
      const s = clone(job.base);
      job.v.apply(s);
      const url = renderThumbnail(s, 144, 90);
      thumbCache.set(job.key, url);
      job.img.src = url;
    } catch {
      /* no WebGL: the name alone still works */
    }
    timer = (window.requestIdleCallback || ((fn) => setTimeout(fn, 16)))(drawNext);
  }

  function rebuild(state) {
    builtFor = state.preset || '';
    queue = [];
    (window.cancelIdleCallback || clearTimeout)(timer);
    const preset = SCENE_PRESETS.find((p) => p.id === state.preset);
    if (!preset) {
      chips = [];
      grid.replaceChildren();
      return;
    }
    const base = hydrate(clone(preset.state));
    chips = presetVariations(base).map((v) => {
      const key = `${preset.id}:${v.id}`;
      const img = h('img', { alt: '', width: 72, height: 45, decoding: 'async' });
      if (thumbCache.has(key)) img.src = thumbCache.get(key);
      else queue.push({ key, img, base, v });
      const btn = h('button', {
        type: 'button', class: 'var-chip', title: v.id === 'original' ? 'The preset’s own colors' : `${preset.name} in ${v.name.toLowerCase()} colors`,
        onclick: () => {
          store.update((s) => {
            v.apply(s);
            s.variation = v.id;
          }, { path: '*' });
          store.commit();
        },
      }, h('span', { class: 'var-thumb' }, img), h('span', { class: 'var-name' }, v.name));
      return { btn, v };
    });
    grid.replaceChildren(...chips.map((c) => c.btn));
    if (queue.length) timer = setTimeout(drawNext, 60);
  }

  return custom(el, {
    when: (s) => !!SCENE_PRESETS.find((p) => p.id === s.preset),
    sync(state) {
      if (builtFor !== (state.preset || '')) rebuild(state);
      const cur = state.variation || 'original';
      for (const c of chips) c.btn.classList.toggle('active', c.v.id === cur);
    },
  });
}

export function customizeControls(store) {
  const title = h('p', { class: 'note' });
  const body = h('div', { class: 'customize-body' });
  let builtFor = null;
  let children = [];

  function rebuild(state) {
    const preset = SCENE_PRESETS.find((p) => p.id === state.preset);
    const spec = preset?.controls?.length ? preset.controls : GENERIC;
    title.textContent = preset
      ? `The key settings of ${preset.name}. Everything else is in the sections below.`
      : 'Quick controls for your design. Pick a preset to get controls made for it.';
    // Every animated design gets a Speed control at the end.
    children = [...build(store, spec, () => store.state), speedSlider(store, { when: (s) => s.output === 'motion' })];
    body.replaceChildren(...children.map((c) => c.el));
    builtFor = state.preset || '';
  }

  return [
    variationRow(store),
    custom(h('div', { class: 'ctl' }, title, body), {
      sync(state) {
        if (builtFor !== (state.preset || '')) rebuild(state);
        for (const c of children) {
          if (c.when) {
            const show = !!c.when(state);
            c.el.hidden = !show;
            if (!show) continue;
          }
          c.sync(state);
        }
      },
    }),
    note('Tip: drag objects and the focus point directly on the canvas.', { when: (s) => s.elements.length > 0 }),
  ];
}
