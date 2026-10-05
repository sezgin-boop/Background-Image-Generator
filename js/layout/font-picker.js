// Layouts: the font picker. Every font is written in itself, grouped the way people look for them
// (sans serif, serif, display, handwritten, mono), with a search and the fonts you used last on
// top. A font is only downloaded when its row scrolls into view.

import { h, icon } from '../ui/dom.js';
import { FONTS, FONT_CATS, loadFont } from '../layers.js';

const RECENT_KEY = 'hueloop:layout:fonts';
const MAX_RECENT = 6;
const byLabel = (a, b) => a.label.localeCompare(b.label);

function readRecent() {
  try {
    const v = JSON.parse(localStorage.getItem(RECENT_KEY) || '[]');
    return Array.isArray(v) ? v.filter((id) => FONTS.some((f) => f.id === id)).slice(0, MAX_RECENT) : [];
  } catch {
    return [];
  }
}

function remember(id) {
  const list = [id, ...readRecent().filter((x) => x !== id)].slice(0, MAX_RECENT);
  try {
    localStorage.setItem(RECENT_KEY, JSON.stringify(list));
  } catch {
    /* storage unavailable */
  }
}

/** The nearest weight a font has to the one asked for. */
export function nearestWeight(fontId, w) {
  const f = FONTS.find((x) => x.id === fontId);
  const ws = f?.weights?.length ? f.weights : [400, 700];
  return ws.reduce((best, x) => (Math.abs(x - w) < Math.abs(best - w) ? x : best), ws[0]);
}

/**
 * A "Font" row whose button opens the picker. `get()` is the current font id, `set(id)` applies
 * one. Returns a control like the studio's ({ el, sync }).
 */
export function fontPicker({ label = 'Font', get, set, empty = '' }) {
  const name = h('span', { class: 'lp-font-name' });
  const btn = h('button', { type: 'button', class: 'lp-font-btn', 'aria-haspopup': 'listbox', onclick: () => (pop.isConnected ? close() : open()) },
    name, icon('chevron', 14));
  const el = h('div', { class: 'ctl ctl-inline lp-font-ctl' }, h('label', { class: 'ctl-label' }, label), btn);

  const search = h('input', { type: 'search', class: 'lp-input lp-font-search', placeholder: `Search ${FONTS.length} fonts`, 'aria-label': 'Search fonts', spellcheck: 'false' });
  const chips = h('div', { class: 'lp-font-cats' });
  const list = h('div', { class: 'lp-font-list', role: 'listbox', 'aria-label': 'Fonts' });
  const pop = h('div', { class: 'lp-font-pop', role: 'dialog', 'aria-label': 'Fonts' }, search, chips, list);
  let cat = 'all';
  let rows = [];
  let hi = -1;

  // Rows load their font once they are close to being seen.
  const io = new IntersectionObserver((entries) => {
    for (const e of entries) {
      if (!e.isIntersecting) continue;
      io.unobserve(e.target);
      const f = FONTS.find((x) => x.id === e.target.dataset.font);
      if (f) loadFont(f.id, nearestWeight(f.id, 500));
    }
  }, { root: list, rootMargin: '120px' });

  function row(f) {
    const b = h('button', { type: 'button', class: 'lp-font-row', role: 'option', 'data-font': f.id, onclick: () => pick(f.id) },
      h('span', { class: 'lp-font-sample', style: { fontFamily: f.css, fontWeight: String(nearestWeight(f.id, 500)) } }, f.label),
      f.weights?.length > 1 ? h('small', null, `${f.weights.length} weights`) : null);
    if (f.id === get()) b.classList.add('current');
    io.observe(b);
    return b;
  }

  function render() {
    const q = search.value.trim().toLowerCase();
    chips.replaceChildren(...[['all', 'All'], ...FONT_CATS].map(([id, l]) => h('button', {
      type: 'button', class: `filter-chip${cat === id ? ' active' : ''}`, onclick: () => {
        cat = id;
        render();
      },
    }, l)));
    const match = (f) => (cat === 'all' || f.cat === cat) && (!q || f.label.toLowerCase().includes(q));
    const parts = [];
    // "None of mine" (a brand kit's font left to each template).
    if (empty && !q && cat === 'all') {
      const b = h('button', { type: 'button', class: `lp-font-row lp-font-empty${get() ? '' : ' current'}`, role: 'option', 'data-font': '', onclick: () => pick('') }, h('span', { class: 'lp-font-sample' }, empty));
      parts.push(b);
    }
    if (!q && cat === 'all') {
      const recent = readRecent().map((id) => FONTS.find((f) => f.id === id));
      if (recent.length) parts.push(h('div', { class: 'lp-font-group' }, 'Recently used'), ...recent.map(row));
    }
    const cats = cat === 'all' ? FONT_CATS : FONT_CATS.filter(([id]) => id === cat);
    for (const [id, l] of cats) {
      const fonts = FONTS.filter((f) => f.cat === id && match(f)).sort((a, b) => (!a.google - !b.google) || byLabel(a, b));
      if (fonts.length) parts.push(h('div', { class: 'lp-font-group' }, l), ...fonts.map(row));
    }
    if (!parts.length) parts.push(h('p', { class: 'note lp-font-none' }, 'No font by that name.'));
    list.replaceChildren(...parts);
    rows = [...list.querySelectorAll('.lp-font-row')];
    hi = -1;
  }

  function place() {
    const r = btn.getBoundingClientRect();
    const w = Math.min(320, window.innerWidth - 16);
    const left = Math.max(8, Math.min(r.right - w, window.innerWidth - w - 8));
    const below = window.innerHeight - r.bottom - 12;
    const hgt = Math.min(460, Math.max(below, r.top - 12));
    Object.assign(pop.style, { width: `${w}px`, left: `${left}px`, maxHeight: `${hgt}px` });
    if (below >= Math.min(300, hgt)) Object.assign(pop.style, { top: `${r.bottom + 6}px`, bottom: '' });
    else Object.assign(pop.style, { top: '', bottom: `${window.innerHeight - r.top + 6}px` });
  }

  function open() {
    search.value = '';
    cat = 'all';
    render();
    document.body.append(pop);
    place();
    btn.setAttribute('aria-expanded', 'true');
    list.querySelector('.current')?.scrollIntoView({ block: 'center' });
    if (matchMedia('(pointer: fine)').matches) search.focus();
    setTimeout(() => {
      document.addEventListener('pointerdown', outside, true);
      window.addEventListener('resize', close);
    });
  }
  function close() {
    pop.remove();
    btn.setAttribute('aria-expanded', 'false');
    document.removeEventListener('pointerdown', outside, true);
    window.removeEventListener('resize', close);
  }
  function outside(e) {
    if (!pop.contains(e.target) && !btn.contains(e.target)) close();
  }
  function pick(id) {
    if (id) remember(id);
    set(id);
    close();
    btn.focus();
  }
  function move(d) {
    if (!rows.length) return;
    rows[hi]?.classList.remove('hi');
    hi = (hi + d + rows.length) % rows.length;
    rows[hi].classList.add('hi');
    rows[hi].scrollIntoView({ block: 'nearest' });
  }

  search.addEventListener('input', render);
  pop.addEventListener('keydown', (e) => {
    if (e.key === 'ArrowDown' || e.key === 'ArrowUp') {
      e.preventDefault();
      move(e.key === 'ArrowDown' ? 1 : -1);
    } else if (e.key === 'Enter' && rows[hi]) {
      e.preventDefault();
      pick(rows[hi].dataset.font);
    } else if (e.key === 'Escape') {
      e.stopPropagation();
      close();
      btn.focus();
    }
  });

  return {
    el,
    close,
    sync() {
      if (empty && !get()) {
        if (name.dataset.font === '') return;
        name.dataset.font = '';
        name.textContent = empty;
        name.style.fontFamily = '';
        return;
      }
      const f = FONTS.find((x) => x.id === get()) || FONTS[0];
      if (name.dataset.font === f.id) return;
      name.dataset.font = f.id;
      name.textContent = f.label;
      name.style.fontFamily = f.css;
      loadFont(f.id, nearestWeight(f.id, 500));
    },
  };
}
