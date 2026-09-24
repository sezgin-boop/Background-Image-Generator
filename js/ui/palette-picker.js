// Cinematic palette picker: grouped swatches that recolor the design by lightness.

import { h } from './dom.js';
import { custom } from './controls.js';
import { PALETTES, PALETTE_GROUPS, applyPalette, paletteCss } from '../palettes.js';

export function palettePicker(store) {
  let group = 'film';
  try {
    group = localStorage.getItem('backdrop:paletteGroup') || 'film';
  } catch {
    /* storage unavailable */
  }
  const chips = PALETTE_GROUPS.map((g) =>
    h('button', { type: 'button', class: 'filter-chip', 'data-g': g.id, onclick: () => setGroup(g.id) }, g.label));
  const grid = h('div', { class: 'palette-grid' });
  const cards = PALETTES.map((p) => {
    const card = h('button', {
      type: 'button', class: 'palette-card', title: `Apply ${p.name}`, 'data-id': p.id,
      onclick: () => {
        store.update((s) => applyPalette(s, p), { path: 'gradient.stops' });
      },
    }, h('span', { class: 'palette-strip', style: { background: paletteCss(p) } }), p.name);
    card.dataset.group = p.group;
    return card;
  });
  grid.append(...cards);

  function setGroup(id) {
    group = PALETTE_GROUPS.some((g) => g.id === id) ? id : 'film';
    chips.forEach((c) => c.classList.toggle('active', c.dataset.g === group));
    cards.forEach((c) => (c.hidden = c.dataset.group !== group));
    try {
      localStorage.setItem('backdrop:paletteGroup', group);
    } catch {
      /* storage unavailable */
    }
  }
  setGroup(group);

  const el = h('div', { class: 'ctl palette-groups' },
    h('div', { class: 'preset-filters' }, chips),
    grid,
    h('p', { class: 'note' }, 'Palettes keep your design’s lights and darks and only change the colors, including the colors of objects. Undo with Ctrl+Z.'));
  return custom(el, {
    sync(state) {
      cards.forEach((c) => c.classList.toggle('active', c.dataset.id === state.palette));
    },
  });
}
