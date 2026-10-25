// The plugin panels' Customize tab: the background's own controls (the same as the studio's
// Customize section, from js/design-controls.js, and the general ones like grain): its colors and
// sliders, and its loop length.
// Every change shows in the preview at once; Ctrl+Z steps back through them.

import { controlsOf } from './agent.js';
import { getPath, setPath, clone } from '../state.js';
import { h, icon } from '../ui/dom.js';

const LOOP = { kind: 'slider', path: 'anim.duration', label: 'Loop length', min: 2, max: 60, step: 0.5, unit: 's' };

const pathsOf = (c, s) => (c.paths || [typeof c.path === 'function' ? c.path(s) : c.path]).filter((p) => p && getPath(s, p) !== undefined);
const fmt = (v, c) => `${Math.abs(v) >= 100 || c.step >= 1 ? Math.round(v) : Number(v).toFixed(c.step < 0.1 ? 2 : 1).replace(/\.?0+$/, '')}${c.unit || ''}`;

/** The controls for `state`, built into `body`. `ctx`: { getState, setDesign, reset }. */
export function paintCustomize(body, { getState, setDesign, reset }) {
  const s0 = getState();
  const { preset, controls } = controlsOf(s0);
  const list = [...controls.filter((c) => (c.kind === 'color' || c.kind === 'slider' || !c.kind) && (!c.when || c.when(s0))), LOOP];
  // A drag is one Undo step: the first change of it is recorded, the rest replace it.
  let dragging = false;
  const change = (paths, v) => {
    const s = clone(getState());
    for (const p of paths) setPath(s, p, v);
    setDesign(s, { record: !dragging });
    dragging = true;
  };
  const end = () => {
    dragging = false;
  };

  const colors = [];
  const sliders = [];
  for (const c of list) {
    const paths = pathsOf(c, s0);
    if (!paths.length) continue;
    const value = getPath(s0, paths[0]);
    if (c.kind === 'color') {
      if (typeof value !== 'string') continue;
      const inp = h('input', { type: 'color', value, 'aria-label': c.label });
      inp.addEventListener('input', () => change(paths, inp.value));
      inp.addEventListener('change', end);
      colors.push(h('label', { class: 'pl-cz-color', title: c.label }, inp, h('span', null, c.label)));
    } else {
      if (typeof value !== 'number') continue;
      const out = h('span', { class: 'pl-dim' }, fmt(value, c));
      const step = c.step || (c.integer ? 1 : (c.max - c.min) / 100);
      const range = h('input', { type: 'range', min: c.min, max: c.max, step, value, 'aria-label': c.label });
      range.addEventListener('input', () => {
        const v = Number(range.value);
        out.textContent = fmt(v, c);
        change(paths, v);
      });
      range.addEventListener('change', end);
      sliders.push(h('label', { class: 'pl-cz-slider' }, h('span', { class: 'pl-cz-head' }, h('span', null, c.label), out), range));
    }
  }
  body.replaceChildren(
    h('p', { class: 'pl-hint' }, preset ? `${preset.name}’s own controls. Changes show in the preview.` : 'Its main controls. Changes show in the preview.'),
    colors.length ? h('div', { class: 'pl-cz-colors' }, colors) : null,
    h('div', { class: 'pl-cz-sliders' }, sliders),
    preset ? h('button', { type: 'button', class: 'link-btn pl-cz-reset', onclick: reset }, icon('reset', 13), `Back to ${preset.name} as it was`) : null,
  );
}
