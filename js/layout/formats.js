// Layouts: choosing a format (Instagram post, story, carousel, TikTok, LinkedIn…), also the start
// screen of a new layout.

import { h, icon } from '../ui/dom.js';
import { brandMark, BRAND_BG, ratioLabel } from '../social.js';
import { FORMATS } from './doc.js';
import { NICHES, kitCover } from './niches.js';

export function createFormatDialog({ onPick }) {
  const titleEl = h('h2', { id: 'lp-fmt-title' });
  const sub = h('p', { class: 'lead lp-fmt-sub' });
  const grid = h('div', { class: 'lp-fmt-grid' });
  const cw = h('input', { type: 'number', class: 'lp-input', min: 200, max: 4096, value: 1080, 'aria-label': 'Width' });
  const ch = h('input', { type: 'number', class: 'lp-input', min: 200, max: 4096, value: 1080, 'aria-label': 'Height' });
  const customGo = h('button', { type: 'button', class: 'btn small', onclick: () => {
    const w = Math.round(Math.min(4096, Math.max(200, Number(cw.value) || 1080)));
    const hh = Math.round(Math.min(4096, Math.max(200, Number(ch.value) || 1080)));
    pick(FORMATS.find((f) => f.id === 'custom'), { w, h: hh });
  } }, 'Use this size');
  const custom = h('div', { class: 'lp-fmt-custom' }, h('b', null, 'Custom size'), cw, h('span', null, '×'), ch, h('span', { class: 'note' }, 'px'), customGo);
  const closeBtn = h('button', { class: 'icon-btn', type: 'button', 'aria-label': 'Close', onclick: () => close() }, icon('close', 16));
  // How a new layout starts: a template made for the format, a photo collage, or a blank page.
  let mode = 'template';
  const modes = h('div', { class: 'segmented lp-fmt-modes' }, [['template', 'layout', 'Template'], ['collage', 'grid', 'Photo collage'], ['blank', 'plus', 'Blank page']].map(([v, ic, l]) =>
    h('button', { type: 'button', class: 'seg-btn', 'data-v': v, onclick: () => {
      mode = v;
      syncModes();
    } }, icon(ic, 14), l)));
  const modeRow = h('div', { class: 'lp-fmt-mode' }, h('span', { class: 'lp-fmt-mode-label' }, 'Start with'), modes);
  // Who it is for: everyone, or a niche kit (its templates, backgrounds and fonts).
  let niche = '';
  const niches = h('div', { class: 'lp-fmt-niches' }, [['', 'layout', 'Everyone'], ...NICHES.map((n) => [n.id, n.icon, n.name])].map(([v, ic, l]) =>
    h('button', { type: 'button', class: 'lp-fmt-niche', 'data-v': v, onclick: () => {
      niche = v;
      syncModes();
    } }, v ? h('img', { class: 'lp-fmt-niche-pic', src: kitCover(v), alt: '', loading: 'lazy' }) : icon(ic, 14), l)));
  const nicheRow = h('div', { class: 'lp-fmt-mode' }, h('span', { class: 'lp-fmt-mode-label' }, 'Made for'), niches);
  const syncModes = () => {
    modes.querySelectorAll('.seg-btn').forEach((b) => b.classList.toggle('active', b.dataset.v === mode));
    niches.querySelectorAll('.lp-fmt-niche').forEach((b) => b.classList.toggle('active', b.dataset.v === niche));
  };
  syncModes();
  const modal = h('div', { class: 'modal lp-fmt-modal', role: 'dialog', 'aria-modal': 'true', 'aria-labelledby': 'lp-fmt-title' },
    h('header', { class: 'modal-head' }, titleEl, closeBtn),
    h('div', { class: 'lp-fmt-body' }, sub, modeRow, nicheRow, grid, custom));
  const backdrop = h('div', { class: 'modal-backdrop', hidden: true }, modal);
  document.body.append(backdrop);
  backdrop.addEventListener('pointerdown', (e) => e.target === backdrop && !start && close());
  document.addEventListener('keydown', (e) => {
    if (!backdrop.hidden && e.key === 'Escape' && !start) close();
  });

  let start = false;
  const groups = [...new Set(FORMATS.filter((f) => f.id !== 'custom').map((f) => f.app))];
  // Each format's shape shows a picture (our sample photos, one after another), not a plain block.
  const PICS = ['sunset-glow', 'beauty-pearls', 'fit-ring', 'city-dusk', 'blue-sky', 'food-berry', 'travel-globe', 'wedding-rings', 'fashion-noir', 'garden-wash', 'home-house', 'salon-drops', 'biz-sphere', 'misty-mountains', 'olive-grove', 'clay-pair'];
  let pic = 0;
  for (const app of groups) {
    const list = FORMATS.filter((f) => f.app === app);
    grid.append(h('div', { class: 'lp-fmt-group' },
      h('div', { class: 'lp-fmt-app' }, h('span', { class: 'post-badge', style: { background: BRAND_BG[list[0].brand] || '#333' }, html: brandMark(list[0].brand) }), app),
      h('div', { class: 'lp-fmt-cards' }, list.map((f) => {
        const r = f.w / f.h;
        const bw = r >= 1 ? 40 : Math.round(40 * r);
        const bh = r >= 1 ? Math.round(40 / r) : 40;
        const shape = h('span', { class: 'lp-fmt-shape', style: { width: `${bw}px`, height: `${bh}px`, backgroundImage: `url(/samples/${PICS[pic++ % PICS.length]}.webp)` } });
        if (f.pages) {
          shape.classList.add('multi');
        }
        return h('button', { type: 'button', class: 'lp-fmt-card', onclick: () => pick(f, { w: f.w, h: f.h }) },
          h('span', { class: 'lp-fmt-shape-wrap' }, shape),
          h('span', { class: 'lp-fmt-text' }, h('b', null, f.name), h('small', null, `${ratioLabel(f.w, f.h)} · ${f.w} × ${f.h}`),
            f.pages ? h('small', { class: 'lp-fmt-tag' }, f.pdf ? `${f.pages} pages · PDF` : `${f.pages} pages`) : f.safe ? h('small', { class: 'lp-fmt-tag soft' }, 'Safe areas shown') : null));
      }))));
  }

  function pick(f, size) {
    const s = start;
    close();
    onPick(f, size, { start: s, mode, niche });
  }
  function open({ start: isStart = false, mode: m } = {}) {
    start = isStart;
    if (m) mode = m;
    syncModes();
    modeRow.hidden = !start;
    nicheRow.hidden = !start;
    titleEl.textContent = start ? 'What are you making?' : 'Format';
    sub.textContent = start
      ? 'Pick where it will be posted. You get a template made for it, on a Hueloop background you can change, and you can switch formats any time.'
      : 'Pages made from a template are laid out again for the new shape. Your text, photos and colors stay.';
    closeBtn.hidden = start;
    backdrop.hidden = false;
    requestAnimationFrame(() => backdrop.classList.add('show'));
  }
  function close() {
    backdrop.classList.remove('show');
    backdrop.hidden = true;
    start = false;
  }
  return { open, close };
}
