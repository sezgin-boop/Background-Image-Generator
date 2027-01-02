// "Customize" section: the handful of controls that matter most for the current preset,
// defined per preset in presets.js (falls back to general controls for custom designs).

import { h } from './dom.js';
import { slider, segmented, toggle, color, colorInput, subhead, note, custom, speedSlider, keyButtonMany, keyAllColors } from './controls.js';
import { getPath, hydrate, clone } from '../state.js';
import { SCENE_PRESETS } from '../presets.js';
import { presetVariations } from '../variations.js';
import { presetLooks } from '../looks.js';
import { renderThumbnailAsync } from '../export.js';
import { designControls } from '../design-controls.js';
import { variationMaker } from './variation-maker.js';
import { oneColorPalettes } from './palette-picker.js';


/**
 * One color picker driving several paths (e.g. both edges of a beam), with one keyframe diamond for
 * them all: once animated, picking a color at another time keys every one of them there.
 */
function multiColor(store, { paths, label, when }) {
  const live = () => paths.filter((p) => getPath(store.state, p) !== undefined);
  const ci = colorInput({
    value: getPath(store.state, paths[0]) || '#ffffff',
    label,
    onInput: (v) => store.setMany(Object.fromEntries(live().map((p) => [p, v])), { commit: false, path: 'gradient.stops' }),
    onChange: () => store.commit(),
    onOpen: () => store.keys?.hold(live()),
  });
  const kb = keyButtonMany(store, live, () => ({ label }));
  const row = h('div', { class: 'ctl ctl-inline ctl-color' }, h('label', { class: 'ctl-label' }, label), kb.el, ci.el);
  return {
    el: row,
    when,
    sync: (state) => {
      row.classList.toggle('animated', kb.sync() !== 'none');
      ci.set(getPath(state, paths[0]) || '#ffffff');
    },
  };
}

/** A store for one slider that moves several paths together (e.g. two objects' sizes). */
function linkedStore(store, paths) {
  const set = (p, v, { commit = true } = {}) => store.setMany(Object.fromEntries(paths.filter((pp) => getPath(store.state, pp) !== undefined).map((pp) => [pp, v])), { commit, path: paths[0] });
  return new Proxy(store, { get: (t, k) => (k === 'set' ? set : typeof t[k] === 'function' ? t[k].bind(t) : t[k]) });
}

function build(store, spec, getState) {
  return spec.map((c) => {
    if (c.kind === 'color' && c.paths) return multiColor(store, { paths: c.paths, label: c.label, when: (s) => getPath(s, c.paths[0]) !== undefined });
    if (c.kind === 'slider' && c.paths) {
      const { paths, ...rest } = c;
      return slider(linkedStore(store, paths), { ...rest, path: paths[0], when: (s) => getPath(s, paths[0]) !== undefined && (!c.when || c.when(s)) });
    }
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

// The colors each preset's variations change (its stops, objects' colors...), kept per preset.
const variationPathsCache = new Map();

/**
 * "Color variations": the preset in other color families, one click each (with a live thumbnail).
 * Its diamond keys every color the variations change: then a variation picked at another time
 * becomes keys there, and the design fades from one set of colors to the other.
 */
function variationRow(store) {
  const grid = h('div', { class: 'variations', role: 'group', 'aria-label': 'Color variations' });
  let variationPaths = [];
  const livePaths = () => {
    const s = store.state;
    const own = variationPaths.filter((p) => getPath(s, p) !== undefined);
    return own.length ? own : store.keys?.colorPaths(s) || [];
  };
  const kb = keyButtonMany(store, livePaths, () => ({
    label: 'Colors',
    hint: 'Colors keyframed here. Move the playhead, then pick another variation (or change a color): the design fades from one to the other.',
  }));
  const el = h('div', { class: 'ctl' }, h('div', { class: 'ctl-head var-head' }, h('div', { class: 'ctl-label var-label' }, 'Color variations'), kb.el), grid);
  let builtFor = null;
  let chips = [];
  let queue = [];
  // The next thumbnail: in idle time, but not later than 300 ms (a playing preview may leave the
  // page no idle time at all).
  let timer = null;
  const schedule = (fn, wait) => {
    timer = wait || !window.requestIdleCallback ? { t: setTimeout(fn, wait || 16) } : { i: window.requestIdleCallback(fn, { timeout: 300 }) };
  };
  const cancel = () => {
    if (timer?.t) clearTimeout(timer.t);
    if (timer?.i) window.cancelIdleCallback(timer.i);
    timer = null;
  };

  // Each thumbnail is read back in the background (see renderThumbnailAsync), one after another.
  let gen = 0;
  function drawNext() {
    timer = null;
    const job = queue.shift();
    if (!job) return;
    if (!job.img.isConnected) {
      queue = [];
      return;
    }
    const mine = gen;
    let pending;
    try {
      const s = clone(job.base);
      job.v.apply(s);
      pending = renderThumbnailAsync(s, 144, 90);
    } catch (e) {
      pending = Promise.reject(e);
    }
    pending
      .then((url) => {
        thumbCache.set(job.key, url);
        job.img.src = url;
      })
      .catch(() => { /* no WebGL: the name alone still works */ })
      .finally(() => {
        if (mine === gen) schedule(drawNext);
      });
  }

  function rebuild(state) {
    builtFor = state.preset || '';
    queue = [];
    gen++;
    cancel();
    const preset = SCENE_PRESETS.find((p) => p.id === state.preset);
    if (!preset) {
      chips = [];
      grid.replaceChildren();
      return;
    }
    const base = hydrate(clone(preset.state));
    const variations = presetVariations(base, presetLooks(preset.id));
    if (!variationPathsCache.has(preset.id)) {
      const keys = store.keys;
      const before = keys ? keys.colorPaths(base) : [];
      const changed = new Set();
      for (const v of variations) {
        const s = clone(base);
        v.apply(s);
        for (const p of keys ? keys.colorPaths(s) : []) if (getPath(s, p) !== getPath(base, p) || !before.includes(p)) changed.add(p);
      }
      variationPathsCache.set(preset.id, [...changed]);
    }
    variationPaths = variationPathsCache.get(preset.id);
    chips = variations.map((v) => {
      const key = `${preset.id}:${v.id}`;
      const img = h('img', { alt: '', width: 72, height: 45, decoding: 'async' });
      if (thumbCache.has(key)) img.src = thumbCache.get(key);
      else queue.push({ key, img, base, v });
      const btn = h('button', {
        type: 'button', class: 'var-chip', title: v.id === 'original' ? 'The preset’s own colors' : `${preset.name} in ${v.name.toLowerCase()} colors`,
        onclick: () => {
          // With the colors keyframed, the variation becomes keys at the playhead.
          const apply = (s) => {
            v.apply(s);
            s.variation = v.id;
          };
          if (store.keys) store.keys.applyMany(apply, { path: '*', commit: false });
          else store.update(apply, { path: '*', commit: false });
          store.commit();
        },
      }, h('span', { class: 'var-thumb' }, img), h('span', { class: 'var-name' }, v.name));
      return { btn, v };
    });
    grid.replaceChildren(...chips.map((c) => c.btn));
    if (queue.length) schedule(drawNext, 60);
  }

  return custom(el, {
    when: (s) => !!SCENE_PRESETS.find((p) => p.id === s.preset),
    sync(state) {
      if (builtFor !== (state.preset || '')) rebuild(state);
      const cur = state.variation || 'original';
      for (const c of chips) c.btn.classList.toggle('active', c.v.id === cur);
      el.classList.toggle('animated', kb.sync() !== 'none');
    },
  });
}

export function customizeControls(store, ui) {
  const title = h('p', { class: 'note' });
  const body = h('div', { class: 'customize-body' });
  let builtFor = null;
  let children = [];

  function rebuild(state) {
    const { preset, controls: spec } = designControls(state);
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
    variationMaker(store, ui),
    keyAllColors(store, 'From your color', { hint: 'Pick one color: cinematic looks built around it, fitted to this background. ◆ keyframes every color first, so a look picked at another moment animates in.' }),
    oneColorPalettes(store, { compact: true }),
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
