// Cinematic palette picker: grouped swatches that recolor the design by lightness.

import { h, icon, toast, newBadge, setHidden } from './dom.js';
import { isNew } from '../new-badges.js';
import { custom } from './controls.js';
import { PALETTES, PALETTE_GROUPS, applyPalette, previewPalette, paletteCss, palettesFromImage, useAsGradient } from '../palettes.js';
import { palettesFromColor } from '../color-match.js';
import { clone } from '../state.js';
import { renderThumbnailAsync } from '../export.js';
import { getAsset, loadImageFile } from '../layers.js';

export function palettePicker(store, ui) {
  let group = 'film';
  try {
    group = localStorage.getItem('backdrop:paletteGroup') || 'film';
  } catch {
    /* storage unavailable */
  }
  const chips = PALETTE_GROUPS.map((g) =>
    h('button', { type: 'button', class: 'filter-chip', 'data-g': g.id, onclick: () => setGroup(g.id) }, g.label, g.id === 'mono' && isNew('mono') ? newBadge('mini') : null));
  const grid = h('div', { class: 'palette-grid' });
  const cards = PALETTES.map((p) => {
    const card = h('button', {
      type: 'button', class: 'palette-card', title: `Apply ${p.name}`, 'data-id': p.id,
      onclick: () => {
        (store.keys?.applyMany ?? store.update.bind(store))((s) => applyPalette(s, p), { path: 'gradient.stops' });
      },
    }, h('span', { class: 'palette-strip', style: { background: paletteCss(p) } }), p.name, p.isNew && isNew('mono') ? newBadge('mini') : null);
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
  if (ui) ui.setPaletteGroup = setGroup;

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
    setHidden(thumb, false);
    grid.replaceChildren(...pals.map((p) => h('div', { class: 'palette-card pic-card' },
      h('button', {
        type: 'button', class: 'pic-apply', title: 'Recolor the design with these colors (keeps its lights and darks)',
        onclick: () => (store.keys?.applyMany ?? store.update.bind(store))((s) => applyPalette(s, p, { grade: false }), { path: 'gradient.stops' }),
      }, h('span', { class: 'palette-strip', style: { background: paletteCss(p) } }), p.name.split(' · ')[1]),
      h('button', {
        type: 'button', class: 'pic-use', title: 'Use these colors as the gradient, dark to light',
        onclick: () => store.update((s) => useAsGradient(s, p), { path: 'gradient.stops' }),
      }, 'As gradient'))));
  }

  const open = (f) => {
    if (!f) return;
    if (!/^image\//.test(f.type)) {
      toast('That isn’t a picture. Drop a JPG, PNG, WebP or GIF.', { error: true });
      return;
    }
    loadImageFile(f).then((img) => show(img, 'Picture')).catch((e) => toast(e.message, { error: true }));
  };
  input.addEventListener('change', () => {
    const f = input.files?.[0];
    input.value = '';
    open(f);
  });
  layerBtn.addEventListener('click', () => {
    const a = getAsset(store.state.image.asset);
    if (a?.ready) show(a.img, 'Image layer');
  });

  // Drop a photo on the box (or anywhere on this control) to take its colors.
  const drop = h('div', { class: 'pic-drop', role: 'button', tabindex: '0', title: 'Drop a photo here, or click to pick one', onclick: () => input.click() },
    icon('image', 20),
    h('span', { class: 'pic-drop-text' }, h('b', null, 'Drop a photo here'), h('span', null, 'or click to pick one')));
  drop.addEventListener('keydown', (e) => {
    if (e.key === 'Enter' || e.key === ' ') {
      e.preventDefault();
      input.click();
    }
  });
  const el = h('div', { class: 'ctl palette-groups pic-palettes' },
    drop,
    h('div', { class: 'palette-tools' }, fileBtn, layerBtn, input),
    thumb,
    grid,
    h('p', { class: 'note' }, 'Colors are found by grouping similar pixels. Click a strip to recolor your design, or “As gradient” to use the colors as they are.'));
  const hasFile = (e) => [...(e.dataTransfer?.items || [])].some((it) => it.kind === 'file');
  el.addEventListener('dragover', (e) => {
    if (!hasFile(e)) return;
    e.preventDefault();
    e.stopPropagation();
    e.dataTransfer.dropEffect = 'copy';
    drop.classList.add('over');
  });
  el.addEventListener('dragleave', (e) => {
    if (!el.contains(e.relatedTarget)) drop.classList.remove('over');
  });
  el.addEventListener('drop', (e) => {
    drop.classList.remove('over');
    if (!hasFile(e)) return;
    e.preventDefault();
    e.stopPropagation();
    open([...(e.dataTransfer.files || [])].find((f) => /^image\//.test(f.type)) || e.dataTransfer.files?.[0]);
  });
  return custom(el, {
    sync(state) {
      layerBtn.disabled = !(state.image.asset && getAsset(state.image.asset)?.ready);
    },
  });
}

/**
 * Colors from one color: pick a color and get cinematic looks built around it, each shown as a
 * thumbnail of the design itself in those colors (js/color-match.js puts the color where the
 * design's accent is, so it's the color that shows). Click one to apply it; Undo steps back.
 */
export function oneColorPalettes(store, { compact = false } = {}) {
  let color = '#ff6fa8';
  try {
    color = localStorage.getItem('hueloop:oneColor') || color;
  } catch {
    /* storage unavailable */
  }
  const input = h('input', { type: 'color', value: color, 'aria-label': 'Your color', title: 'Pick the color to build the looks around' });
  const label = h('span', { class: 'onecolor-hex' }, color.toUpperCase());
  const grid = h('div', { class: 'variations onecolor-grid', role: 'group', 'aria-label': 'Looks from your color' });
  let builtFor = '';
  let gen = 0;
  let base = null;
  // Thumbnails are drawn in idle time (but within 300 ms), so a busy page isn't held up.
  const later = (fn) => (window.requestIdleCallback ? window.requestIdleCallback(fn, { timeout: 300 }) : setTimeout(fn, 30));
  // Built only once it's on screen (the studio has it in two panels, most often hidden), and again
  // for another preset while it is.
  let shown = false;
  const want = () => `${store.state.preset || ''}|${color}`;
  // In Customize (compact), which is on screen as the studio opens, the looks show as color swatches
  // at once and their pictures are drawn only once the pointer comes over them or a color is picked,
  // so opening the studio doesn't wait on eight renders.
  let thumbsOn = !compact;
  let startThumbs = null;
  const wantThumbs = () => {
    if (thumbsOn) return;
    thumbsOn = true;
    startThumbs?.();
  };

  function build() {
    const mine = ++gen;
    // The looks are fitted to the design as it is now (its colors before any of these is applied).
    base = clone(store.state);
    builtFor = `${store.state.preset || ''}|${color}`;
    const pals = palettesFromColor(color, base);
    const jobs = [];
    grid.replaceChildren(...pals.map((p) => {
      const img = h('img', { alt: '', width: 72, height: 45, decoding: 'async' });
      jobs.push({ img, p });
      const btn = h('button', {
        type: 'button', class: 'var-chip', title: `${p.name}: apply to the design (keeps its lights and darks)`,
        onclick: () => {
          (store.keys?.applyMany ?? store.update.bind(store))((s) => applyPalette(s, p), { path: 'gradient.stops' });
          grid.querySelectorAll('.var-chip').forEach((b) => b.classList.toggle('active', b === btn));
        },
      }, h('span', { class: 'var-thumb', style: { background: paletteCss(p) } }, img), h('span', { class: 'var-name' }, p.look), h('span', { class: 'palette-strip onecolor-strip', style: { background: paletteCss(p) } }));
      return btn;
    }));
    // Thumbnails one after another, in the background.
    const next = () => {
      const job = jobs.shift();
      if (!job || mine !== gen || !job.img.isConnected) return;
      let pending;
      try {
        pending = renderThumbnailAsync(previewPalette(clone(base), job.p), 144, 90);
      } catch (e) {
        pending = Promise.reject(e);
      }
      pending.then((url) => (job.img.src = url)).catch(() => { /* no WebGL: the strip still shows the colors */ }).finally(() => later(next));
    };
    startThumbs = () => later(next);
    if (thumbsOn) startThumbs();
  }
  let timer = 0;
  input.addEventListener('input', () => {
    thumbsOn = true;
    color = input.value;
    label.textContent = color.toUpperCase();
    clearTimeout(timer);
    timer = setTimeout(() => {
      try {
        localStorage.setItem('hueloop:oneColor', color);
      } catch {
        /* storage unavailable */
      }
      build();
    }, 250);
  });
  const el = h('div', { class: 'ctl palette-groups onecolor' },
    h('label', { class: 'onecolor-pick' }, input, h('span', null, h('b', null, 'Your color'), label)),
    grid,
    compact ? null : h('p', { class: 'note' }, 'Looks built around your color and fitted to this design: your color goes where its main color is, with shadows and highlights that suit it. Pick another background and the looks follow it.'));
  if (compact) ['pointerenter', 'focusin', 'touchstart'].forEach((ev) => el.addEventListener(ev, wantThumbs, { passive: true }));
  if (window.IntersectionObserver) {
    new IntersectionObserver((entries) => {
      shown = entries.some((e) => e.isIntersecting);
      if (shown && builtFor !== want()) build();
    }).observe(el);
  } else shown = true;
  return custom(el, {
    sync() {
      if (shown && builtFor !== want()) build();
    },
  });
}
