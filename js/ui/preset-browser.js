// Preset browser: search, a category strip, and either shelves (one scrolling row per category)
// or a grid. Favorites come first; the preset in use is outlined. Thumbnails are drawn once per
// preset, the ones on screen first, and shared by every card that shows that preset.

import { h, icon, toast, newBadge } from './dom.js';
import { SCENE_PRESETS, PRESET_CATEGORIES } from '../presets.js';
import { PRO_PRESETS } from '../pro.js';
import { renderThumbnailAsync } from '../export.js';
import { staticThumb } from '../preset-thumbs.js';
import { fontsReady } from '../layers.js';
import { textureCards } from './texture-panel.js';

const THUMB_W = 240;
const THUMB_H = 150;
const SHELF_MAX = 12;
const VIEW_KEY = 'backdrop:presetLayout';
const FILTER_KEY = 'backdrop:presetFilter';
const idle = (fn) => (window.requestIdleCallback ? window.requestIdleCallback(fn, { timeout: 300 }) : setTimeout(fn, 16));
const norm = (t) => String(t || '').toLowerCase().normalize('NFD').replace(/[̀-ͯ]/g, '');
const read = (k, d) => {
  try {
    return localStorage.getItem(k) || d;
  } catch {
    return d;
  }
};
const write = (k, v) => {
  try {
    localStorage.setItem(k, v);
  } catch {
    /* storage unavailable */
  }
};

/** Color words for a preset ("blue", "pink", "pastel"…) with the share of its colors that have them. */
function colorShares(state) {
  const counts = new Map();
  let n = 0;
  const add = (words) => words.split(' ').forEach((w) => counts.set(w, (counts.get(w) || 0) + 1));
  for (const hex of JSON.stringify(state).match(/#[0-9a-f]{6}\b/gi) || []) {
    n++;
    const r = parseInt(hex.slice(1, 3), 16) / 255;
    const g = parseInt(hex.slice(3, 5), 16) / 255;
    const b = parseInt(hex.slice(5, 7), 16) / 255;
    const max = Math.max(r, g, b);
    const min = Math.min(r, g, b);
    const l = (max + min) / 2;
    const d = max - min;
    const sat = d === 0 ? 0 : d / (1 - Math.abs(2 * l - 1));
    if (l < 0.1) {
      add('black dark');
      continue;
    }
    if (sat < 0.16 || d < 0.06) {
      add(l > 0.85 ? 'white light' : 'gray grey neutral mono');
      continue;
    }
    let hue = max === r ? ((g - b) / d) % 6 : max === g ? (b - r) / d + 2 : (r - g) / d + 4;
    hue = (hue * 60 + 360) % 360;
    add(hue < 14 || hue >= 338 ? 'red' : hue < 42 ? (l < 0.42 ? 'brown orange warm' : 'orange warm') : hue < 66 ? 'yellow gold warm'
      : hue < 160 ? 'green' : hue < 196 ? 'teal cyan aqua' : hue < 252 ? 'blue cool' : hue < 290 ? 'purple violet' : 'pink magenta');
    if (l > 0.78) add('pastel light');
  }
  return new Map([...counts].map(([w, c]) => [w, c / Math.max(1, n)]));
}

export function createPresetBrowser({ host, favorites, designs, presetState, onApply, onSurprise, onShowSaved, onTexture, proBadges = true }) {
  const CATS = PRESET_CATEGORIES.filter((c) => c.id !== 'all');
  const catLabel = Object.fromEntries(PRESET_CATEGORIES.map((c) => [c.id, c.label]));
  const inCat = (p, id) => (p.tags || []).includes(id);
  // Words each preset can be found by: its name, id and category names.
  // What each preset can be found by: its name, its categories, and the colors it is made of.
  const index = new Map(SCENE_PRESETS.map((p) => [p.id, {
    name: norm(`${p.name} ${p.id.replace(/-/g, ' ')}`),
    tags: norm([...(p.tags || []).map((t) => catLabel[t] || t), PRO_PRESETS.has(p.id) ? 'pro' : ''].join(' ')),
    colors: colorShares(p.state),
  }]));
  /** How well a preset matches every search word (0: not at all). A color counts when it is a real part of the design. */
  const score = (p, terms) => {
    const ix = index.get(p.id);
    let total = 0;
    for (const t of terms) {
      let best = ix.name.includes(t) ? (ix.name.split(' ').some((w) => w.startsWith(t)) ? 100 : 60) : ix.tags.includes(t) ? 40 : 0;
      for (const [w, share] of ix.colors) {
        if (share >= 0.2 && w.startsWith(t)) best = Math.max(best, 10 + share * 25);
      }
      if (!best) return 0;
      total += best;
    }
    return total;
  };

  // ---- Thumbnails
  const thumbs = new Map(); // preset id -> data URL
  const imgs = new Map(); // preset id -> Set of <img>
  const queued = new Set();
  let queue = [];
  let drawing = false;
  const io = 'IntersectionObserver' in window ? new IntersectionObserver((entries) => {
    const seen = entries.filter((e) => e.isIntersecting).map((e) => e.target.dataset.pid);
    if (seen.length) {
      // Cards on screen jump the queue.
      queue = [...new Set([...seen.filter((id) => !thumbs.has(id)), ...queue])];
      pump();
    }
  }, { rootMargin: '120px' }) : null;
  function pump() {
    if (drawing) return;
    drawing = true;
    idle(drawNext);
  }
  function drawNext() {
    const id = queue.shift();
    if (!id) {
      drawing = false;
      return;
    }
    if (!thumbs.has(id)) {
      const p = SCENE_PRESETS.find((x) => x.id === id);
      const st = presetState(p);
      // Typography needs its web fonts before it is drawn. The picture is read back in the
      // background, so drawing thumbnails never makes the playing preview stutter.
      fontsReady(st)
        .then(() => renderThumbnailAsync(st, THUMB_W, THUMB_H))
        .then((src) => {
          thumbs.set(id, src);
          imgs.get(id)?.forEach((im) => (im.src = src));
        })
        .catch((e) => {
          console.warn('Thumbnail failed', e);
          thumbs.set(id, '');
        })
        .finally(() => idle(drawNext));
      return;
    }
    idle(drawNext);
  }
  function thumbImg(id) {
    const img = h('img', { alt: '', width: THUMB_W / 2, height: THUMB_H / 2, decoding: 'async' });
    img.dataset.pid = id;
    if (!imgs.has(id)) imgs.set(id, new Set());
    imgs.get(id).add(img);
    // Thumbnails are drawn when their card comes near the screen, not all at once on load.
    const draw = () => {
      if (io) io.observe(img);
      else if (!queued.has(id)) {
        queued.add(id);
        queue.push(id);
      }
    };
    if (thumbs.get(id)) {
      img.src = thumbs.get(id);
      return img;
    }
    // Most presets have a ready-made picture (loaded like any image, nothing to draw); the rest,
    // or one that fails to load, are drawn here.
    const ready = staticThumb(SCENE_PRESETS.find((x) => x.id === id));
    if (ready) {
      img.loading = 'lazy';
      img.src = ready;
      img.addEventListener('error', () => {
        img.removeAttribute('src');
        draw();
      }, { once: true });
      return img;
    }
    draw();
    return img;
  }
  function dropImgs(root) {
    root.querySelectorAll('img[data-pid]').forEach((im) => {
      imgs.get(im.dataset.pid)?.delete(im);
      io?.unobserve(im);
    });
  }

  // ---- Cards
  let currentId = '';
  const cardSets = new Map(); // preset id -> Set of card items
  function card(p) {
    // Layouts passes proBadges: false (every background is free there).
    const isPro = proBadges && PRO_PRESETS.has(p.id);
    const btn = h('button', {
      type: 'button', class: 'preset-card',
      title: isPro ? `${p.name} · Pro preset (try it free; free exports carry a watermark)` : p.name,
      onclick: () => onApply(p),
    },
    h('span', { class: 'preset-thumb' }, thumbImg(p.id), isPro ? h('span', { class: 'pro-chip on-thumb' }, 'PRO') : null, (p.tags || []).includes('new') ? newBadge('on-thumb') : null),
    h('span', { class: 'preset-name' }, p.name));
    const fav = h('button', {
      type: 'button', class: 'fav-btn', 'aria-label': `Favorite ${p.name}`,
      onclick: () => toast(favorites.toggle(p.id) ? `${p.name} added to your favorites` : `${p.name} removed from your favorites`),
    }, icon('heart', 13));
    const item = h('div', { class: 'preset-item' }, btn, fav);
    item.dataset.id = p.id;
    if (!cardSets.has(p.id)) cardSets.set(p.id, new Set());
    cardSets.get(p.id).add(item);
    paintCard(item);
    return item;
  }
  function paintCard(item) {
    const id = item.dataset.id;
    const on = favorites.has(id);
    item.classList.toggle('is-fav', on);
    item.classList.toggle('is-current', id === currentId);
    const fav = item.querySelector('.fav-btn');
    fav.setAttribute('aria-pressed', String(on));
    fav.title = on ? 'Remove from favorites' : 'Add to favorites (shown first)';
  }
  function forget(root) {
    dropImgs(root);
    root.querySelectorAll('.preset-item[data-id]').forEach((it) => cardSets.get(it.dataset.id)?.delete(it));
  }
  /** Favorites first (newest first), then the rest in their usual order. */
  // New: the latest additions first (presets carry the day they were added), then the rest as listed.
  const newestFirst = (list) => list.map((p, i) => [p, i]).sort((x, y) => (y[0].added || '').localeCompare(x[0].added || '') || x[1] - y[1]).map(([p]) => p);
  const inCatSorted = (id) => {
    const list = SCENE_PRESETS.filter((p) => inCat(p, id));
    return id === 'new' ? newestFirst(list) : list;
  };
  const ordered = (list) => {
    const favs = favorites.list.filter((id) => list.some((p) => p.id === id));
    const first = favs.map((id) => list.find((p) => p.id === id));
    return [...first, ...list.filter((p) => !favorites.has(p.id))];
  };

  // ---- Header: title, search, categories
  const countEl = h('span', { class: 'view-count' }, String(SCENE_PRESETS.length));
  const layoutBtns = [
    { v: 'shelves', ic: 'rows', t: 'Rows by category' },
    { v: 'grid', ic: 'grid', t: 'Grid' },
  ].map((o) => h('button', { type: 'button', class: 'seg-btn', title: o.t, 'aria-label': o.t, 'data-v': o.v, onclick: () => setLayout(o.v) }, icon(o.ic, 14)));
  const surpriseBtn = h('button', { type: 'button', class: 'icon-btn glass-icon', title: 'Surprise me: a random scene (Shift+R)', 'aria-label': 'Surprise me', onclick: () => onSurprise() }, icon('dice', 16));
  const search = h('input', { type: 'search', class: 'search-input', placeholder: `Search ${SCENE_PRESETS.length} presets`, 'aria-label': 'Search presets', spellcheck: 'false', autocomplete: 'off' });
  const clearBtn = h('button', { type: 'button', class: 'search-clear', title: 'Clear', 'aria-label': 'Clear search', hidden: true, onclick: () => { search.value = ''; onSearch(); search.focus(); } }, icon('close', 13));
  const searchBox = h('label', { class: 'search' }, icon('search', 15), search, clearBtn, h('kbd', { class: 'search-kbd', 'aria-hidden': 'true' }, '/'));

  const chip = (id, label, extra, ic) => h('button', { type: 'button', class: `filter-chip${extra ? ` ${extra}` : ''}`, 'data-cat': id, onclick: () => setFilter(id) }, ic ? icon(ic, 11) : null, label);
  const allChip = chip('all', 'All');
  const favChip = chip('favorites', 'Favorites', 'fav-chip', 'heart');
  const mineChip = h('button', { type: 'button', class: 'filter-chip mine-chip', onclick: () => onShowSaved() }, icon('folder', 11), 'My designs');
  const catChips = CATS.map((c) => (c.id === 'new' ? chip(c.id, c.label, 'new-chip', 'sparkles') : chip(c.id, c.label)));
  const strip = h('div', { class: 'cat-strip', role: 'tablist', 'aria-label': 'Categories' }, allChip, favChip, mineChip, ...catChips);
  const arrow = (dir) => h('button', { type: 'button', class: `strip-arrow ${dir}`, 'aria-label': dir === 'left' ? 'Scroll left' : 'Scroll right', tabindex: '-1', onclick: () => strip.scrollBy({ left: (dir === 'left' ? -1 : 1) * strip.clientWidth * 0.7, behavior: 'smooth' }) }, icon(dir === 'left' ? 'prev' : 'next', 14));
  const leftArrow = arrow('left');
  const rightArrow = arrow('right');
  const stripWrap = h('div', { class: 'cat-strip-wrap' }, leftArrow, strip, rightArrow);
  const syncArrows = () => {
    const max = strip.scrollWidth - strip.clientWidth - 2;
    stripWrap.classList.toggle('at-start', strip.scrollLeft <= 2);
    stripWrap.classList.toggle('at-end', strip.scrollLeft >= max);
  };
  strip.addEventListener('scroll', syncArrows, { passive: true });
  new ResizeObserver(syncArrows).observe(strip);

  // Texture over any preset: paper, scratches, dust, film… (kept as you switch presets).
  const texCards = onTexture ? textureCards((t) => onTexture(t), { cls: 'tex-row' }) : null;
  const texStrip = texCards
    ? h('div', { class: 'tex-strip' }, h('div', { class: 'tex-strip-head' }, 'Texture', h('span', { class: 'tex-hint' }, 'over any preset')), texCards.el)
    : null;

  const head = h('header', { class: 'view-head' },
    h('div', { class: 'view-title-row' },
      h('h2', { class: 'view-title' }, 'Presets', countEl),
      h('div', { class: 'segmented compact layout-toggle' }, layoutBtns),
      surpriseBtn),
    searchBox,
    stripWrap,
    texStrip);

  // ---- Body
  const shelves = h('div', { class: 'shelves' });
  const gridHead = h('div', { class: 'grid-head' });
  const grid = h('div', { class: 'preset-grid' });
  const empty = h('div', { class: 'view-empty', hidden: true });
  const body = h('div', { class: 'view-body' }, shelves, gridHead, grid, empty);
  host.append(head, body);

  let layout = read(VIEW_KEY, 'shelves') === 'grid' ? 'grid' : 'shelves';
  let filter = read(FILTER_KEY, 'all');
  if (filter !== 'all' && filter !== 'favorites' && !CATS.some((c) => c.id === filter)) filter = 'all';

  function shelf(title, list, id, opts = {}) {
    const row = h('div', { class: 'shelf-row' }, list.slice(0, SHELF_MAX).map(card));
    if (list.length > SHELF_MAX) {
      row.append(h('button', { type: 'button', class: 'shelf-more', onclick: () => setFilter(id) },
        h('span', { class: 'shelf-more-num' }, `+${list.length - SHELF_MAX}`), h('span', null, 'See all')));
    }
    const nav = (d) => h('button', { type: 'button', class: 'icon-btn shelf-nav', 'aria-label': d < 0 ? 'Scroll left' : 'Scroll right', onclick: () => row.scrollBy({ left: d * row.clientWidth * 0.8, behavior: 'smooth' }) }, icon(d < 0 ? 'prev' : 'next', 14));
    return h('section', { class: `shelf${opts.cls ? ` ${opts.cls}` : ''}` },
      h('div', { class: 'shelf-head' },
        h('button', { type: 'button', class: 'shelf-title', onclick: () => setFilter(id) }, opts.icon ? icon(opts.icon, 13) : null, title, h('span', { class: 'shelf-count' }, String(list.length))),
        h('span', { class: 'grow' }),
        list.length > 2 ? nav(-1) : null, list.length > 2 ? nav(1) : null,
        h('button', { type: 'button', class: 'link-btn shelf-all', onclick: () => setFilter(id) }, 'See all')),
      row);
  }
  function buildShelves() {
    forget(shelves);
    const favList = favorites.list.map((id) => SCENE_PRESETS.find((p) => p.id === id)).filter(Boolean);
    shelves.replaceChildren(
      ...(favList.length ? [shelf('Favorites', favList, 'favorites', { icon: 'heart', cls: 'fav-shelf' })] : []),
      ...CATS.map((c) => shelf(c.label, ordered(inCatSorted(c.id)), c.id, c.id === 'new' ? { icon: 'sparkles', cls: 'new-shelf' } : {})),
    );
  }
  let shelvesBuilt = false;
  let shelvesFavKey = '';

  function results() {
    const q = norm(search.value.trim());
    let list = SCENE_PRESETS;
    if (filter === 'favorites') list = favorites.list.map((id) => SCENE_PRESETS.find((p) => p.id === id)).filter(Boolean);
    else if (filter !== 'all') list = ordered(inCatSorted(filter));
    else list = ordered(list);
    if (q) {
      const terms = q.split(/\s+/);
      list = list.map((p, i) => ({ p, i, sc: score(p, terms) })).filter((x) => x.sc > 0)
        .sort((a, b) => b.sc - a.sc || a.i - b.i).map((x) => x.p);
    }
    return { q, list };
  }

  function render() {
    if (filter === 'favorites' && !favorites.list.length) filter = 'all';
    const { q, list } = results();
    const useShelves = !q && filter === 'all' && layout === 'shelves';
    [allChip, favChip, ...catChips].forEach((b) => {
      const on = b.dataset.cat === filter;
      b.classList.toggle('active', on);
      b.setAttribute('aria-selected', String(on));
    });
    favChip.hidden = !favorites.list.length;
    mineChip.hidden = !designs.list().length;
    layoutBtns.forEach((b) => b.classList.toggle('active', b.dataset.v === layout));
    clearBtn.hidden = !search.value;
    shelves.hidden = !useShelves;
    grid.hidden = useShelves || !list.length;
    gridHead.hidden = useShelves || (!q && filter === 'all');
    empty.hidden = useShelves || list.length > 0;
    countEl.textContent = String(useShelves ? SCENE_PRESETS.length : list.length);
    if (useShelves) {
      forget(grid);
      grid.replaceChildren();
      const favKey = favorites.list.join(',');
      if (!shelvesBuilt || favKey !== shelvesFavKey) {
        buildShelves();
        shelvesBuilt = true;
        shelvesFavKey = favKey;
      }
    } else {
      forget(grid);
      grid.replaceChildren(...list.map(card));
      const where = filter === 'all' ? 'all presets' : filter === 'favorites' ? 'your favorites' : catLabel[filter];
      gridHead.replaceChildren(
        h('button', { type: 'button', class: 'link-btn grid-back', onclick: () => { search.value = ''; setFilter('all'); } }, icon('prev', 13), 'All'),
        h('span', { class: 'grid-where' }, q ? `${list.length} result${list.length === 1 ? '' : 's'} in ${where}` : `${catLabel[filter] || 'Favorites'} · ${list.length}`));
      empty.replaceChildren(
        h('b', null, `No presets match “${search.value.trim()}”`),
        h('span', null, filter === 'all' ? 'Try a color, a mood or a style: “blue”, “glass”, “sunset”.' : 'Search every category instead.'),
        filter !== 'all' ? h('button', { type: 'button', class: 'btn small', onclick: () => setFilter('all') }, 'Search all presets') : null);
    }
    pump();
  }

  function setFilter(id) {
    filter = id;
    write(FILTER_KEY, id);
    render();
    body.scrollTop = 0;
    strip.querySelector(`[data-cat="${id}"]`)?.scrollIntoView({ block: 'nearest', inline: 'nearest', behavior: 'smooth' });
  }
  function setLayout(v) {
    layout = v;
    write(VIEW_KEY, v);
    render();
  }
  let searchTimer = 0;
  function onSearch() {
    clearTimeout(searchTimer);
    searchTimer = setTimeout(() => {
      render();
      body.scrollTop = 0;
    }, 90);
  }
  search.addEventListener('input', onSearch);
  search.addEventListener('keydown', (e) => {
    if (e.key === 'Escape' && search.value) {
      e.stopPropagation();
      search.value = '';
      onSearch();
    } else if (e.key === 'Enter') {
      const first = results().list[0];
      if (first) onApply(first);
    }
  });

  favorites.onChange(() => {
    cardSets.forEach((set) => set.forEach(paintCard));
    render();
  });
  render();
  requestAnimationFrame(syncArrows);

  return {
    /** Outline the preset that is in use. */
    sync(state) {
      texCards?.sync(state.texture?.type);
      if (state.preset === currentId) return;
      const prev = currentId;
      currentId = state.preset || '';
      cardSets.get(prev)?.forEach(paintCard);
      cardSets.get(currentId)?.forEach(paintCard);
    },
    focusSearch() {
      search.focus();
      search.select();
    },
    setFilter(id) {
      search.value = '';
      setFilter(id);
    },
    refresh: render,
  };
}
