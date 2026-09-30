// Shadows panel: shadows cast over the design as if the light came through leaves or a window: palm
// fronds, a leafy branch, monstera leaves, window panes, blinds, an arched window or an arcade, a
// garden trellis or a shape. Each can be moved,
// turned, made softer (as if it were farther from the wall) or darker, and sways in the breeze.

import { h, icon } from './dom.js';
import { slider, toggle, color, subhead, note, custom, choices } from './controls.js';
import { defaultShadow, MAX_SHADOWS } from '../state.js';

export const SHADOW_TYPES = [
  { value: 'palm', label: 'Palm', char: '✺' },
  { value: 'branch', label: 'Branch', char: '❦' },
  { value: 'monstera', label: 'Monstera', char: '❧' },
  { value: 'window', label: 'Window', char: '⊞' },
  { value: 'blinds', label: 'Blinds', char: '☰' },
  { value: 'arch', label: 'Arch', char: '⌓' },
  { value: 'lattice', label: 'Trellis', char: '⋄' },
  { value: 'shape', label: 'Shape', char: '#' },
];
const LABEL = Object.fromEntries(SHADOW_TYPES.map((t) => [t.value, t.label]));
const CHAR = Object.fromEntries(SHADOW_TYPES.map((t) => [t.value, t.char]));
const SHAPES = [
  { value: 'hash', label: 'Hash', char: '#' },
  { value: 'plus', label: 'Plus', char: '+' },
  { value: 'circle', label: 'Circle', char: '●' },
  { value: 'ring', label: 'Ring', char: '○' },
  { value: 'star', label: 'Star', char: '★' },
  { value: 'bar', label: 'Bar', char: '│' },
  { value: 'asterisk', label: 'Asterisk', char: '✱' },
  { value: 'triangle', label: 'Triangle', char: '▲' },
  { value: 'pill', label: 'Pill', char: '⬬' },
  { value: 'arch', label: 'Arch', char: '∩' },
];

export function shadowControls(store, ui) {
  if (ui.shadow == null) ui.shadow = 0;
  const P = (k) => () => `shadows.items.${ui.shadow}.${k}`;
  const cur = (s) => s.shadows.items[ui.shadow];
  const has = (s) => !!cur(s);
  const is = (...types) => (s) => has(s) && types.includes(cur(s).type);
  const on = (s) => s.shadows.on;
  const motion = (s) => s.output === 'motion';
  const def = (k) => {
    const it = cur(store.state);
    return it ? defaultShadow(it.type)[k] : undefined;
  };
  const R = (k, o) => slider(store, { path: P(k), def: () => def(k), ...o });

  function add(type) {
    const s = store.state;
    if (s.shadows.items.length >= MAX_SHADOWS) return;
    store.update((st) => {
      st.shadows.on = true;
      st.shadows.items.push(defaultShadow(type));
    }, { path: 'shadows' });
    ui.shadow = store.state.shadows.items.length - 1;
    store.emit({ path: 'shadows' });
  }
  const addBtns = SHADOW_TYPES.map((t) => h('button', {
    type: 'button', class: 'choice-btn', title: `Add ${t.label.toLowerCase()} shadow`, onclick: () => add(t.value),
  }, h('span', { class: 'choice-glyph' }, t.char), h('span', { class: 'choice-label' }, t.label)));
  const addGrid = h('div', { class: 'add-grid add-grid-4' }, addBtns);

  const tabs = h('div', { class: 'layer-tabs', role: 'tablist' });
  const act = (fn) => () => {
    if (store.state.shadows.items[ui.shadow]) fn(ui.shadow);
  };
  const dupBtn = h('button', {
    type: 'button', class: 'icon-btn', title: 'Duplicate',
    onclick: act((i) => {
      if (store.state.shadows.items.length >= MAX_SHADOWS) return;
      store.update((st) => {
        const copy = JSON.parse(JSON.stringify(st.shadows.items[i]));
        copy.x += 0.06;
        copy.seed = (copy.seed || 0) + 3;
        st.shadows.items.splice(i + 1, 0, copy);
      }, { path: 'shadows' });
      ui.shadow = i + 1;
      store.emit({ path: 'shadows' });
    }),
  }, icon('copy', 15));
  const delBtn = h('button', {
    type: 'button', class: 'icon-btn', title: 'Delete',
    onclick: act((i) => {
      store.update((st) => st.shadows.items.splice(i, 1), { path: 'shadows' });
      ui.shadow = Math.max(0, Math.min(i, store.state.shadows.items.length - 1));
      store.emit({ path: 'shadows' });
    }),
  }, icon('trash', 15));
  const tools = h('div', { class: 'layer-tools' }, dupBtn, delBtn);
  const header = custom(h('div', { class: 'ctl ctl-layers' }, h('div', { class: 'layer-row' }, tabs), tools), {
    sync(state) {
      const items = state.shadows.items;
      if (ui.shadow >= items.length) ui.shadow = Math.max(0, items.length - 1);
      tabs.innerHTML = '';
      items.forEach((it, i) => {
        tabs.append(h('button', {
          type: 'button', role: 'tab', class: `layer-tab${i === ui.shadow ? ' active' : ''}${it.on ? '' : ' muted'}`,
          onclick: () => {
            ui.shadow = i;
            store.emit({ path: 'shadows' });
          },
        }, h('span', { class: 'layer-num' }, CHAR[it.type] || '•'), `${LABEL[it.type] || it.type} ${i + 1}`));
      });
      tools.hidden = !items.length;
      dupBtn.disabled = items.length >= MAX_SHADOWS;
      addBtns.forEach((b) => (b.disabled = items.length >= MAX_SHADOWS));
    },
  });

  return [
    toggle(store, { path: 'shadows.on', label: 'Cast shadows' }),
    note('Soft shadows over your design, as if the light came through leaves or a window: palm fronds, a branch, monstera leaves, window panes, blinds, an arched window, a trellis or a shape. They sway in the breeze and loop seamlessly.', { when: (s) => !s.shadows.items.length }),
    custom(addGrid),
    header,
    color(store, { path: 'shadows.color', label: 'Shadow color', when: on }),
    slider(store, { path: 'shadows.strength', label: 'Strength', min: 0, max: 1, step: 0.01, def: 0.55, when: on, hint: 'How dark the shadows are' }),
    color(store, { path: 'shadows.light', label: 'Light color', when: on }),
    slider(store, { path: 'shadows.glow', label: 'Tint the light', min: 0, max: 1, step: 0.01, def: 0, when: on, hint: 'Colors the lit parts, like warm sunlight' }),
    subhead('Selected', { when: (s) => on(s) && has(s) }),
    toggle(store, { path: P('on'), label: 'Visible', when: (s) => on(s) && has(s) }),
    choices(store, { path: P('shape'), label: 'Shape', columns: 5, options: SHAPES, when: (s) => on(s) && is('shape')(s) }),
    R('x', { label: 'Position X', min: -0.4, max: 1.4, step: 0.001, when: (s) => on(s) && has(s), hint: 'Leaves: where they grow from. Windows and shapes: their middle' }),
    R('y', { label: 'Position Y', min: -0.4, max: 1.4, step: 0.001, when: (s) => on(s) && has(s) }),
    R('size', { label: 'Size', min: 0.1, max: 3, step: 0.01, when: (s) => on(s) && has(s) }),
    R('rotation', { label: 'Rotation', min: -180, max: 180, step: 0.5, unit: '°', when: (s) => on(s) && has(s) }),
    R('blur', { label: 'Softness', min: 0, max: 0.2, step: 0.001, when: (s) => on(s) && has(s), hint: 'Far from the wall: soft. Close to it: sharp. Mix both for depth', format: (v) => (v * 100).toFixed(1) }),
    R('opacity', { label: 'Darkness', min: 0, max: 1.5, step: 0.01, when: (s) => on(s) && has(s), hint: 'Above 1: darker than the other shadows, like something close to the wall' }),
    R('count', { label: 'Fronds', min: 1, max: 5, step: 1, integer: true, when: (s) => on(s) && is('palm')(s) }),
    R('count', { label: 'Stems', min: 1, max: 5, step: 1, integer: true, when: (s) => on(s) && is('branch')(s) }),
    R('count', { label: 'Leaves', min: 1, max: 3, step: 1, integer: true, when: (s) => on(s) && is('monstera')(s) }),
    R('count', { label: 'Panes across', min: 1, max: 4, step: 1, integer: true, when: (s) => on(s) && is('window')(s) }),
    R('count', { label: 'Slats', min: 1, max: 10, step: 1, integer: true, when: (s) => on(s) && is('blinds', 'lattice')(s) }),
    R('count', { label: 'Arches', min: 1, max: 4, step: 1, integer: true, when: (s) => on(s) && is('arch')(s), hint: 'One: an arched window. More: an arcade' }),
    R('spread', { label: 'Spread', min: 0, max: 1, step: 0.01, when: (s) => on(s) && is('palm', 'branch', 'monstera')(s), hint: 'How far the fronds or leaves fan out' }),
    R('spread', { label: 'Frame width', min: 0, max: 1, step: 0.01, when: (s) => on(s) && is('window', 'arch')(s) }),
    R('spread', { label: 'Slat width', min: 0, max: 1, step: 0.01, when: (s) => on(s) && is('lattice')(s) }),
    R('leaf', { label: 'Leaf width', min: 0.4, max: 2.2, step: 0.01, when: (s) => on(s) && is('palm', 'branch')(s) }),
    R('skew', { label: 'Slant of the light', min: -1, max: 1, step: 0.01, when: (s) => on(s) && is('window', 'blinds', 'arch')(s), hint: 'Light through a window falls at an angle' }),
    R('seed', { label: 'Variation', min: 0, max: 99, step: 1, integer: true, when: (s) => on(s) && is('palm', 'branch', 'monstera')(s) }),
    subhead('In the breeze', { when: (s) => on(s) && has(s) && motion(s) }),
    R('sway', { label: 'Sway', min: 0, max: 1.5, step: 0.01, when: (s) => on(s) && has(s) && motion(s) }),
    R('speed', { label: 'Gusts per loop', min: 0, max: 4, step: 1, integer: true, when: (s) => on(s) && has(s) && motion(s) && cur(s).sway > 0, format: (v) => (v > 0 ? String(v) : 'Still') }),
  ];
}
