// The studio's way into Layouts, made to explain itself: real templates drawn on the design you are
// making, the formats you can start in and kits made for a line of work, with one button to open
// it all in Layouts. A card under the top bar's Layouts button, and a fuller panel in the side rail.
// The layout code is loaded the first time either is shown.

import { h, icon } from './dom.js';
import { clone } from '../state.js';

/** Where a layout can start: the format and the shape of its preview. */
const FORMATS = [
  { id: 'ig-post', name: 'Post', note: '4:5', w: 4, h: 5 },
  { id: 'ig-story', name: 'Story', note: '9:16', w: 9, h: 16 },
  { id: 'ig-carousel', name: 'Carousel', note: 'swipe', w: 4, h: 5, pages: true },
  { id: 'ig-square', name: 'Square', note: '1:1', w: 1, h: 1 },
  { id: 'yt-thumb', name: 'Thumbnail', note: '16:9', w: 16, h: 9 },
  { id: 'pin', name: 'Pin', note: '2:3', w: 2, h: 3 },
];

/**
 * `open(payload)` goes to Layouts with the design ({ format, niche, template | carousel });
 * `onPost()` opens the export's "Make a post" (the design alone, sized for an app).
 */
export function createLayoutsWidget({ store, open, onPost }) {
  let mods = null;
  const load = () => (mods ||= import('../layout/mini.js'));
  const bgState = () => clone(store.state);

  /** A card with previews, formats and kits; `big` lays it out for the side panel. */
  function card({ big = false, onGo = () => {} } = {}) {
    let fmt = 'ig-post';
    let niche = '';
    let token = 0;
    let shownKey = '';
    const go = (extra = {}) => {
      onGo();
      open({ format: fmt, niche, ...extra });
    };

    const previews = h('div', { class: 'lw-previews', 'aria-live': 'polite' });
    const fmtBtns = FORMATS.map((f) => h('button', {
      type: 'button', class: 'lw-fmt', role: 'radio', 'aria-checked': 'false', title: `Start with ${f.name.toLowerCase()} (${f.note})`,
      onclick: () => {
        fmt = f.id;
        sync();
        refresh();
      },
    }, h('span', { class: 'lw-shape', style: { aspectRatio: `${f.w} / ${f.h}` } }, f.pages ? h('span', { class: 'lw-shape-more' }) : null), h('span', { class: 'lw-fmt-name' }, f.name), h('span', { class: 'lw-fmt-note' }, f.note)));
    const kitRow = h('div', { class: 'lw-kits' }, h('span', { class: 'lw-kit-wait' }, 'Loading kits…'));
    const kitBtns = [];
    const openBtn = h('button', { type: 'button', class: 'btn primary lw-open', onclick: () => go() }, icon('layout', 15), h('span', { class: 'lw-open-label' }, 'Open in Layouts'));

    function sync() {
      fmtBtns.forEach((b, i) => {
        const on = FORMATS[i].id === fmt;
        b.classList.toggle('active', on);
        b.setAttribute('aria-checked', String(on));
      });
      kitBtns.forEach((b) => {
        const on = b.dataset.niche === niche;
        b.classList.toggle('active', on);
        b.setAttribute('aria-pressed', String(on));
      });
      const f = FORMATS.find((x) => x.id === fmt);
      const kit = niche && kitBtns.find((b) => b.dataset.niche === niche);
      openBtn.lastChild.textContent = `Open ${f.name.toLowerCase()}${kit ? ` · ${kit.dataset.name}` : ''} in Layouts`;
    }

    async function fillKits() {
      const { NICHES } = await load();
      const all = h('button', { type: 'button', class: 'lw-kit', 'data-niche': '', 'data-name': '', 'aria-pressed': 'false', onclick: () => pickKit('') }, icon('sparkles', 14), h('span', null, 'Any'));
      kitBtns.push(all);
      for (const n of NICHES) {
        const b = h('button', { type: 'button', class: 'lw-kit', 'data-niche': n.id, 'data-name': n.name, 'aria-pressed': 'false', title: n.blurb, onclick: () => pickKit(n.id) },
          icon(n.icon, 14), h('span', null, n.name));
        kitBtns.push(b);
      }
      kitRow.replaceChildren(...kitBtns);
      sync();
    }
    function pickKit(id) {
      niche = niche === id ? '' : id;
      sync();
      refresh();
    }

    /** Draw the previews for the format and kit on the design as it is now (skipped if nothing changed). */
    async function refresh(force = false) {
      const key = `${fmt}|${niche}|${JSON.stringify(store.state).length}|${store.state.preset || ''}|${store.state.name || ''}`;
      if (!force && key === shownKey) return;
      shownKey = key;
      const my = ++token;
      const f = FORMATS.find((x) => x.id === fmt);
      const wide = f.w > f.h;
      // How many previews, in how many columns: a carousel's pages side by side; wide pages two
      // across (one in the panel); the others three across (two in the panel, two rows).
      const n = f.pages ? 1 : wide ? 2 : big ? 4 : 3;
      const cols = f.pages ? 3 : wide ? (big ? 1 : 2) : big ? 2 : 3;
      previews.className = `lw-previews ${f.pages ? 'is-carousel' : wide ? 'is-wide' : 'is-tall'}${big ? ' big' : ''}`;
      previews.style.setProperty('--cols', String(f.pages ? 1 : cols));
      previews.replaceChildren(...Array.from({ length: n }, () => h('div', { class: 'lw-tile skeleton', style: { aspectRatio: f.pages ? `${3 * f.w} / ${f.h}` : `${f.w} / ${f.h}` } })));
      let m;
      try {
        m = await load();
      } catch (e) {
        console.warn(e);
        previews.replaceChildren(h('p', { class: 'lw-note' }, 'Previews could not load. Open Layouts to see every template.'));
        return;
      }
      if (my !== token) return;
      const picks = m.picksFor(fmt, niche, n);
      const tiles = [];
      const dpr = Math.min(2, window.devicePixelRatio || 1);
      const full = previews.clientWidth || (big ? 260 : 400);
      const width = Math.max(90, Math.min(560, Math.round(((full - (cols - 1) * 8) / cols) * dpr)));
      for (const p of picks) {
        let canvases;
        try {
          canvases = await m.miniPages(bgState(), { format: fmt, template: p.template, carousel: p.carousel, pages: 3, width });
        } catch (e) {
          console.warn(e);
          continue;
        }
        if (my !== token) return;
        const pagesEl = canvases.map((c) => {
          c.className = 'lw-page';
          return c;
        });
        tiles.push(h('button', {
          type: 'button', class: `lw-tile${p.carousel ? ' lw-car' : ''}`, title: `Open “${p.name}” with your design`,
          onclick: () => go(p.carousel ? { carousel: p.carousel } : { template: p.template }),
        }, ...pagesEl, h('span', { class: 'lw-tile-name' }, p.name, p.pro ? h('span', { class: 'lw-pro' }, 'Pro') : null)));
      }
      if (my !== token) return;
      previews.replaceChildren(...tiles);
    }

    const intro = h('div', { class: 'lw-intro' },
      h('span', { class: 'lw-badge' }, icon('layout', big ? 20 : 18)),
      h('div', null,
        h('h2', { class: 'lw-title' }, 'Layouts'),
        h('p', { class: 'lw-sub' }, 'Turn this design into posts, stories and carousels: add your photos and text on top, then post. Here are real templates on your design.')));
    const postRow = h('button', { type: 'button', class: 'menu-item lw-post', onclick: () => {
      onGo();
      onPost();
    } }, icon('send', 14), h('span', null, h('b', null, 'Only the background? '), 'Size it for Instagram, TikTok or YouTube'), icon('next', 12));

    const el = h('div', { class: `lw-card${big ? ' big' : ''}` },
      intro,
      previews,
      h('div', { class: 'lw-label' }, 'Start with'),
      h('div', { class: 'lw-formats', role: 'radiogroup', 'aria-label': 'Format' }, ...fmtBtns),
      h('div', { class: 'lw-label' }, 'Made for your work ', h('span', { class: 'lw-label-note' }, 'kits with their own looks')),
      kitRow,
      openBtn,
      postRow);
    sync();
    fillKits().catch((e) => console.warn(e));
    return { el, refresh };
  }

  // ---- The card under the top bar's button
  let pop = null;
  let button = null;
  const outside = (e) => {
    if (pop && !pop.contains(e.target) && !button.contains(e.target)) closePop();
  };
  function closePop() {
    if (!pop) return;
    pop.remove();
    pop = null;
    button?.setAttribute('aria-expanded', 'false');
    document.removeEventListener('pointerdown', outside, true);
  }
  function place() {
    if (!pop) return;
    if (window.matchMedia('(max-width: 680px)').matches) {
      pop.style.left = '';
      pop.style.top = '';
      return;
    }
    const r = button.getBoundingClientRect();
    const pr = pop.getBoundingClientRect();
    pop.style.left = `${Math.max(8, Math.min(window.innerWidth - pr.width - 8, r.right - pr.width))}px`;
    pop.style.top = `${r.bottom + 8}px`;
  }
  function openPop(btn) {
    button = btn;
    if (pop) {
      closePop();
      return;
    }
    const c = card({ onGo: closePop });
    pop = h('div', { class: 'key-menu lw-pop', role: 'dialog', 'aria-label': 'Layouts' },
      h('button', { type: 'button', class: 'icon-btn lw-close', 'aria-label': 'Close', onclick: () => closePop() }, icon('close', 14)),
      c.el);
    pop.addEventListener('keydown', (e) => {
      if (e.key === 'Escape') {
        e.stopPropagation();
        closePop();
        button.focus();
      }
    });
    document.body.append(pop);
    button.setAttribute('aria-expanded', 'true');
    place();
    document.addEventListener('pointerdown', outside, true);
    c.refresh(true);
  }
  window.addEventListener('resize', place);

  // ---- The panel in the side rail
  let panel = null;
  function mountPanel(host) {
    panel = card({ big: true });
    host.append(h('div', { class: 'view-body lw-panel' }, panel.el));
  }
  let timer = 0;
  /** The panel is showing (or the design changed while it shows): draw its previews, a moment later. */
  function panelShown(delay = 0) {
    if (!panel) return;
    clearTimeout(timer);
    timer = setTimeout(() => panel.refresh(), delay);
  }

  return { openPop, closePop, mountPanel, panelShown };
}
