// Cinematic palette picker: grouped swatches that recolor the design by lightness.

import { h, icon, toast } from './dom.js';
import { custom } from './controls.js';
import { PALETTES, PALETTE_GROUPS, applyPalette, paletteCss, palettesFromImage, useAsGradient } from '../palettes.js';
import { getAsset, loadImageFile } from '../layers.js';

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

/**
 * Palettes taken from a picture: pick a photo (or use the image layer), then apply its colors to
 * the design (keeping its lights and darks) or use them as the gradient directly.
 */
export function picturePalettes(store) {
  const input = h('input', { type: 'file', accept: 'image/*', hidden: true });
  const thumb = h('img', { class: 'pic-thumb', alt: '', hidden: true });
  const grid = h('div', { class: 'palette-grid pic-grid' });
  const layerBtn = h('button', { type: 'button', class: 'btn small grow', title: 'Take the colors of the picture in the Image section' }, 'Image layer');
  const fileBtn = h('button', { type: 'button', class: 'btn small grow', title: 'Pick a photo or screenshot' }, icon('upload', 14), 'Open picture…');
  fileBtn.addEventListener('click', () => input.click());

  function show(img, name) {
    const pals = palettesFromImage(img, name);
    thumb.src = img.src;
    thumb.hidden = false;
    grid.replaceChildren(...pals.map((p) => h('div', { class: 'palette-card pic-card' },
      h('button', {
        type: 'button', class: 'pic-apply', title: 'Recolor the design with these colors (keeps its lights and darks)',
        onclick: () => store.update((s) => applyPalette(s, p, { grade: false }), { path: 'gradient.stops' }),
      }, h('span', { class: 'palette-strip', style: { background: paletteCss(p) } }), p.name.split(' · ')[1]),
      h('button', {
        type: 'button', class: 'pic-use', title: 'Use these colors as the gradient, dark to light',
        onclick: () => store.update((s) => useAsGradient(s, p), { path: 'gradient.stops' }),
      }, 'As gradient'))));
  }

  input.addEventListener('change', () => {
    const f = input.files?.[0];
    input.value = '';
    if (!f) return;
    loadImageFile(f).then((img) => show(img, 'Picture')).catch((e) => toast(e.message, { error: true }));
  });
  layerBtn.addEventListener('click', () => {
    const a = getAsset(store.state.image.asset);
    if (a?.ready) show(a.img, 'Image layer');
  });

  const el = h('div', { class: 'ctl palette-groups' },
    h('div', { class: 'palette-tools' }, fileBtn, layerBtn, input),
    thumb,
    grid,
    h('p', { class: 'note' }, 'Colors are found by grouping similar pixels. Click a strip to recolor your design, or “As gradient” to use the colors as they are.'));
  return custom(el, {
    sync(state) {
      layerBtn.disabled = !(state.image.asset && getAsset(state.image.asset)?.ready);
    },
  });
}
