// Texture section: pick a texture to lay over the whole design (paper, crumpled paper, scratches,
// dust, old film, canvas, plaster) and set how strong and how big it is.

import { h } from './dom.js';
import { slider, segmented, color, custom, note, subhead } from './controls.js';
import { TEXTURES, applyTexture, textureSwatches } from '../textures.js';

/** A row of texture cards (None first); `onPick(type)` picks one. Shared with the preset browser. */
export function textureCards(onPick, { cls = '' } = {}) {
  const opts = [{ value: 'none', label: 'None', title: 'No texture' }, ...TEXTURES];
  const imgs = {};
  const btns = opts.map((t) => {
    const thumb = h('span', { class: `tex-thumb${t.value === 'none' ? ' tex-none' : ''}` });
    if (t.value !== 'none') thumb.append((imgs[t.value] = h('img', { alt: '', width: 66, height: 42, decoding: 'async' })));
    return h('button', { type: 'button', class: 'tex-card', 'data-v': t.value, title: t.title, onclick: () => onPick(t.value) },
      thumb, h('span', { class: 'tex-label' }, t.label));
  });
  const el = h('div', { class: `tex-cards${cls ? ` ${cls}` : ''}` }, btns);
  // The swatches are drawn the first time the cards come into view.
  const io = new IntersectionObserver((entries) => {
    if (!entries.some((e) => e.isIntersecting)) return;
    io.disconnect();
    textureSwatches().then((map) => {
      for (const [k, src] of Object.entries(map)) if (imgs[k]) imgs[k].src = src;
    }).catch(() => {});
  });
  io.observe(el);
  return {
    el,
    /** Mark the texture in use. */
    sync(type) {
      btns.forEach((b, i) => b.classList.toggle('active', opts[i].value === (type || 'none')));
    },
  };
}

export function textureControls(store) {
  const on = (s) => s.texture.type !== 'none';
  const is = (...types) => (s) => types.includes(s.texture.type);
  const motion = (s) => s.output === 'motion';
  const cards = textureCards((type) => {
    store.update((s) => applyTexture(s, type), { path: 'texture' });
  });
  return [
    custom(cards.el, { sync: (state) => cards.sync(state.texture.type) }),
    note('Lay a texture over the whole design, as if it were printed on paper, or on an old film. It stays when you switch presets.', { when: (s) => !on(s) }),
    slider(store, { path: 'texture.amount', label: 'Amount', min: 0, max: 1, step: 0.01, when: on }),
    slider(store, { path: 'texture.scale', label: 'Scale', min: 0.25, max: 4, step: 0.01, when: on, hint: 'How big the grain, creases, scratches and specks are' }),
    segmented(store, { path: 'texture.marks', label: 'Marks', when: is('scratched', 'dusty', 'film', 'plaster', 'crumpled', 'paper'), options: [
      { value: 'light', label: 'Light', title: 'Only light scratches and specks (best on dark designs)' },
      { value: 'dark', label: 'Dark', title: 'Only dark scratches and specks (best on light designs)' },
      { value: 'both', label: 'Both' },
    ] }),
    slider(store, { path: 'texture.light', label: 'Light from', min: -180, max: 180, step: 1, unit: '°', when: is('crumpled', 'canvas'), hint: 'Which way the light falls on creases and threads' }),
    slider(store, { path: 'texture.flicker', label: 'Flicker', min: 0, max: 24, step: 1, integer: true, unit: 'fps', when: (s) => on(s) && motion(s) && !is('canvas', 'plaster', 'crumpled')(s), hint: 'How many times a second the scratches and specks jump (0 keeps them still)', format: (v) => (v > 0 ? `${v} fps` : 'Still') }),
    subhead('Paper tone', { when: on }),
    slider(store, { path: 'texture.tint', label: 'Tone', min: 0, max: 1, step: 0.01, when: on, hint: 'How much the design takes the paper’s color' }),
    color(store, { path: 'texture.color', label: 'Paper color', when: (s) => on(s) && s.texture.tint > 0 }),
    slider(store, { path: 'texture.seed', label: 'Seed', min: 0, max: 99, step: 1, integer: true, when: on, hint: 'Another arrangement of the same texture' }),
  ];
}
