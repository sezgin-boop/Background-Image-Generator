// Image and Text sections: a picture (photo, logo, screenshot) and a line of type placed in the
// scene, either behind the glass (refracted by it) or over everything.

import { h, icon, toast } from './dom.js';
import { slider, select, segmented, toggle, color, subhead, note, custom } from './controls.js';
import { FONTS, addAsset, getAsset, persistAsset, fileToDataUrl, onLayersChange } from '../layers.js';
import { BLEND_OPTIONS } from './panels.js';

const PLACES = [
  { value: 'behind', label: 'Behind glass', title: 'Part of the scene: glass, lens objects and blur act on it' },
  { value: 'over', label: 'On top', title: 'Over everything, before grain' },
];

/** Put a picked or dropped picture into the image layer. */
export async function addImageFile(store, file) {
  if (!file || !/^image\//.test(file.type)) {
    toast('Pick an image file (PNG, JPEG, WebP, GIF or SVG).', { error: true });
    return false;
  }
  try {
    const url = await fileToDataUrl(file);
    const id = addAsset(url);
    await getAsset(id).promise;
    persistAsset(id);
    const name = file.name.replace(/\.[a-z0-9]+$/i, '').slice(0, 80);
    store.update((s) => {
      Object.assign(s.image, { on: true, asset: id, name });
    }, { path: 'image' });
    return true;
  } catch (e) {
    toast(e.message || 'That picture could not be opened.', { error: true });
    return false;
  }
}

export function imageLayerControls(store) {
  const input = h('input', { type: 'file', accept: 'image/*', hidden: true });
  input.addEventListener('change', () => {
    const f = input.files?.[0];
    input.value = '';
    if (f) addImageFile(store, f);
  });
  const thumb = h('img', { class: 'layer-thumb', alt: '' });
  const thumbBox = h('div', { class: 'layer-thumb-box' }, thumb);
  const name = h('span', { class: 'layer-name' });
  const status = h('span', { class: 'layer-status' });
  const pick = h('button', { type: 'button', class: 'btn small grow', onclick: () => input.click() }, icon('upload', 14), h('span', { class: 'pick-label' }, 'Add picture…'));
  const remove = h('button', {
    type: 'button', class: 'icon-btn small', title: 'Remove the picture', 'aria-label': 'Remove the picture',
    onclick: () => store.update((s) => Object.assign(s.image, { on: false, asset: '', name: '' }), { path: 'image' }),
  }, icon('trash', 14));
  const el = h('div', { class: 'ctl layer-pick' },
    h('div', { class: 'layer-row' }, thumbBox, h('div', { class: 'layer-meta' }, name, status)),
    h('div', { class: 'palette-tools' }, pick, remove, input));
  // Re-sync when the picture finishes loading (after a reload it comes back from storage).
  let last = null;
  onLayersChange(() => last && picker.sync(last));

  const picker = custom(el, {
    sync(state) {
      last = state;
      const im = state.image;
      const a = im.asset ? getAsset(im.asset) : null;
      const has = !!im.asset;
      thumbBox.hidden = !a;
      if (a && thumb.src !== a.url) thumb.src = a.url;
      name.textContent = has ? im.name || 'Picture' : 'No picture';
      status.textContent = !has
        ? 'A photo, logo or screenshot. You can also drop one on the canvas.'
        : !a ? 'This picture isn’t stored on this device. Add it again.'
          : a.ready ? `${a.img.naturalWidth} × ${a.img.naturalHeight}` : 'Loading…';
      pick.querySelector('.pick-label').textContent = has ? 'Replace…' : 'Add picture…';
      remove.hidden = !has;
    },
  });

  const on = (s) => !!s.image.asset;
  const shown = (s) => on(s) && s.image.on;
  return [
    picker,
    toggle(store, { path: 'image.on', label: 'Show picture', when: on }),
    segmented(store, { path: 'image.place', label: 'Place', options: PLACES, when: shown }),
    segmented(store, {
      path: 'image.fit', label: 'Fit', when: shown, options: [
        { value: 'cover', label: 'Fill', title: 'Fill the canvas (crops the picture)' },
        { value: 'contain', label: 'Fit', title: 'Show the whole picture' },
      ],
    }),
    slider(store, { path: 'image.scale', label: 'Scale', min: 0.05, max: 4, step: 0.005, when: shown }),
    slider(store, { path: 'image.x', label: 'Position X', min: -0.5, max: 1.5, step: 0.001, when: shown }),
    slider(store, { path: 'image.y', label: 'Position Y', min: -0.5, max: 1.5, step: 0.001, when: shown }),
    slider(store, { path: 'image.rotation', label: 'Rotation', min: -180, max: 180, step: 0.5, unit: '°', when: shown }),
    slider(store, { path: 'image.opacity', label: 'Opacity', min: 0, max: 1, step: 0.01, when: shown }),
    select(store, { path: 'image.blend', label: 'Blend', options: BLEND_OPTIONS, when: shown, hint: 'How the picture mixes with the colors under it' }),
    subhead('Color', { when: shown }),
    toggle(store, { path: 'image.fill', label: 'Solid color', when: shown, hint: 'Paints the whole picture in one color and keeps its shape. Made for logos and icons with a transparent background' }),
    slider(store, { path: 'image.colorize', label: 'Colorize', min: 0, max: 1, step: 0.01, when: (s) => shown(s) && !s.image.fill, hint: 'Tints the picture by its lightness, like a duotone photo' }),
    color(store, { path: 'image.tint', label: 'Color', when: (s) => shown(s) && (s.image.fill || s.image.colorize > 0) }),
    toggle(store, { path: 'image.distort', label: 'Bend with warp & distort', when: (s) => shown(s) && s.image.place === 'behind', hint: 'The picture follows the warp, swirl, waves and other distortions' }),
    note('Drag the ▣ handle on the canvas to move the picture. With a glass card over it, the picture is frosted like the background.', { when: shown }),
  ];
}

export function textLayerControls(store) {
  const area = h('textarea', { class: 'text-content', rows: 2, maxlength: 400, spellcheck: 'false', 'aria-label': 'Text' });
  area.addEventListener('input', () => store.set('text.content', area.value, { commit: false }));
  area.addEventListener('change', () => store.commit());
  const insert = (token) => {
    const a = area.selectionStart ?? area.value.length;
    const b = area.selectionEnd ?? a;
    area.value = area.value.slice(0, a) + token + area.value.slice(b);
    area.focus();
    area.selectionStart = area.selectionEnd = a + token.length;
    store.set('text.content', area.value);
  };
  const tokens = [
    ['Time', '{time}', 'The current time, e.g. 09:41'],
    ['Date', '{date}', 'The current date, e.g. Tuesday, June 9'],
    ['Day', '{day}', 'The day of the week'],
    ['Year', '{year}', 'The current year'],
  ].map(([label, token, title]) => h('button', { type: 'button', class: 'filter-chip', title, onclick: () => insert(token) }, label));
  const on = (s) => s.text.on;
  const content = custom(h('div', { class: 'ctl' }, area, h('div', { class: 'token-row' }, h('span', { class: 'token-hint' }, 'Insert'), tokens)), {
    when: on,
    sync(state) {
      if (document.activeElement !== area) area.value = state.text.content;
    },
  });

  const lines = (s) => on(s) && s.text.content.includes('\n');
  return [
    toggle(store, { path: 'text.on', label: 'Show text' }),
    content,
    select(store, {
      path: 'text.font', label: 'Font', when: on, options: [
        { group: 'System', items: FONTS.filter((f) => !f.google) },
        { group: 'Web fonts', items: FONTS.filter((f) => f.google) },
      ],
    }),
    slider(store, { path: 'text.size', label: 'Size', min: 0.02, max: 0.6, step: 0.001, when: on, hint: 'Letter height relative to the canvas height' }),
    slider(store, { path: 'text.weight', label: 'Weight', min: 100, max: 900, step: 100, integer: true, when: on }),
    toggle(store, { path: 'text.italic', label: 'Italic', when: on }),
    toggle(store, { path: 'text.upper', label: 'Uppercase', when: on }),
    slider(store, { path: 'text.spacing', label: 'Letter spacing', min: -0.1, max: 1, step: 0.005, when: on }),
    slider(store, { path: 'text.lineHeight', label: 'Line height', min: 0.6, max: 2.5, step: 0.01, when: lines }),
    segmented(store, {
      path: 'text.align', label: 'Align', when: lines, options: [
        { value: 'left', label: 'Left' },
        { value: 'center', label: 'Center' },
        { value: 'right', label: 'Right' },
      ],
    }),
    color(store, { path: 'text.color', label: 'Color', when: on }),
    slider(store, { path: 'text.glow', label: 'Glow', min: 0, max: 2, step: 0.01, when: on }),
    color(store, { path: 'text.glowColor', label: 'Glow color', when: (s) => on(s) && s.text.glow > 0 }),
    subhead('Placement', { when: on }),
    segmented(store, { path: 'text.place', label: 'Place', options: PLACES, when: on }),
    slider(store, { path: 'text.x', label: 'Position X', min: -0.25, max: 1.25, step: 0.001, when: on }),
    slider(store, { path: 'text.y', label: 'Position Y', min: -0.25, max: 1.25, step: 0.001, when: on }),
    slider(store, { path: 'text.rotation', label: 'Rotation', min: -180, max: 180, step: 0.5, unit: '°', when: on }),
    slider(store, { path: 'text.opacity', label: 'Opacity', min: 0, max: 1, step: 0.01, when: on }),
    select(store, { path: 'text.blend', label: 'Blend', options: BLEND_OPTIONS, when: on }),
    toggle(store, { path: 'text.distort', label: 'Bend with warp & distort', when: (s) => on(s) && s.text.place === 'behind' }),
    note('Drag the T handle on the canvas to move the text. {time} and {date} update live, also in the live wallpaper.', { when: on }),
  ];
}
