// Stylize: the panel. Four parts under one tab: Styles (every style, shown on your own picture),
// Presets (whole looks), Tune (the settings of the style you picked) and Finish (what goes over
// any style: glow, scan lines, grain, signal trouble…).

import { h, icon, toast, downloadBlob, slug } from '../../ui/dom.js';
import { slider, select, segmented, toggle, color, textField, note, button, custom, section } from '../../ui/controls.js';
import { PALETTES, PALETTE_GROUPS, paletteCss } from '../../palettes.js';
import { Stylize } from './stylize.js';
import { STYLES, FAMILIES, styleById, withStyle, ANIM_PROGS, artCanMove } from './styles.js';
import { keepsColors, canKeep } from './keep.js';
import { ART_PRESETS, PRESET_GROUPS, presetById, withPreset, presetIsPro } from './presets.js';
import { artDefaults, CONTROLS, CHARSETS, FONTS, ART_PALETTES, ART_PALETTE_GROUPS, paletteColors, ANIMS, DITHER_ALGOS, BG_MODES, COLOR_MODES, FX_KEYS, fxOn, AREAS, areaOn, areaByDepth, needsDepth, lightPts, BLENDS } from './data.js';
import { depthState, onDepth, retryDepth } from './depth.js';
import { selectState, onSelect, selectUi, parsePts } from './select.js';

const TAB_KEY = 'hueloop:edit:art-tab';
const FAV_KEY = 'hueloop:edit:art-favs';
const KEEP_KEYS = { styles: 'hueloop:edit:keep-styles', presets: 'hueloop:edit:keep-presets' };
// A preset's finish that changes colors, left out when the photo keeps its own.
const COLOR_FX = ['fxTint', 'fxHue', 'fxSat', 'fxBright', 'fxContrast', 'fxInvert'];
const read = (k) => {
  try {
    return localStorage.getItem(k);
  } catch {
    return null;
  }
};
const write = (k, v) => {
  try {
    localStorage.setItem(k, v);
  } catch {
    /* storage unavailable */
  }
};

/** A palette as a strip: its colors side by side, each as wide as the next. */
const stripCss = (colors) => {
  const n = colors.length;
  return `linear-gradient(90deg, ${colors.map((c, i) => `${c} ${((i / n) * 100).toFixed(2)}% ${(((i + 1) / n) * 100).toFixed(2)}%`).join(', ')})`;
};

/** Controls kept in step with the edit together: each is shown or hidden, then told the settings. */
function group(controls, cls = 'ed-art-group') {
  const el = h('div', { class: cls }, controls.map((c) => c.el));
  return {
    el,
    controls,
    sync(s) {
      for (const c of controls) {
        const show = !c.when || c.when(s);
        c.el.hidden = !show;
        if (show) c.sync?.(s);
      }
    },
  };
}

/** What each family does, in a line (the unlock window says it). */
const FAMILY_BLURB = {
  text: 'Rebuilds your picture from letters and symbols, picked one by one to match its light and its shapes.',
  pixel: 'Rebuilds your picture from pixels, tiles, bricks or beads, in its own colors or a palette.',
  print: 'Prints your picture the way a press does: dots, lines and inks that build its tones.',
  lines: 'Draws your picture with lines and marks that swell where it is light.',
  sketch: 'Redraws your picture by hand: its edges as lines, its darks as shading.',
  color: 'Reads the light of your picture through new colors.',
  glitch: 'Breaks your picture up like a bad signal: shifted colors, torn lines, moving noise.',
  glass: 'Shows your picture through glass, water or mirrors that bend it.',
  blur: 'Puts part of your picture out of focus, the way a lens does.',
  paint: 'Paints your picture: brush marks, washes and paper.',
};
const PRO_PERKS = () => {
  const n = STYLES.filter((x) => x.pro).length;
  return [
    `All ${STYLES.length} styles and ${ART_PRESETS.length} presets: the ${n} Pro styles unlocked`,
    'Videos in 1440p and 4K, at 60 frames a second, and longer loops',
    'Unlimited exports: no daily limit',
    'Every Pro background in the studio, with no watermark',
    'Every style we add, included',
  ];
};

/**
 * The Stylize view. `snapshot(side)` gives a small square copy of the picture as it is before
 * any style (thumbnails and the unlock window are drawn from it), `getText(opts)` the page of a
 * text style as characters, `rightHost` the panel on the right that holds Tune and Finish on a
 * wide screen (on a narrow one they are tabs next to Styles and Presets), `unlock` the window
 * that offers Pro when someone on the free plan picks a Pro style.
 */
export function createArtView({ store, media, isPro, upgrade = null, snapshot, getText, onReset, rightHost = null, unlock = null, getTime = null }) {
  const A = (s) => s.art;
  // What the AI is doing (finding depth, tracing the subject or a selection), shown in Where; the
  // box shown is the current style's (Tune is made again for each style).
  let showAi = null;
  let pickSub = null;
  onDepth(() => showAi?.());
  onSelect(() => showAi?.());
  const cur = () => styleById(store.state.art.style);
  const styleDef = (k) => () => cur()?.set[k] ?? artDefaults()[k];
  const S = (k, label, min, max, step = 0.01, extra = {}) => slider(store, { path: `art.${k}`, label, min, max, step, def: styleDef(k), ...extra });

  // ------------------------------------------------------------------ saved styles and presets
  let favs = new Set();
  try {
    favs = new Set(JSON.parse(read(FAV_KEY) || '[]').filter((x) => typeof x === 'string'));
  } catch {
    favs = new Set();
  }
  const saveFavs = () => write(FAV_KEY, JSON.stringify([...favs]));

  // ----------------------------------------------------------------------- the photo's own colors
  // Original colors: on for styles (a photo keeps its colors under any of them), off for presets
  // (each is a whole look, its colors with it), each remembered. Styles that are themselves a change
  // of color (Duotone, Thermal…) keep theirs.
  const keepOn = { styles: read(KEEP_KEYS.styles) !== '0', presets: read(KEEP_KEYS.presets) === '1' };
  function dress(art, kind) {
    const on = keepOn[kind] && keepsColors(styleById(art.style));
    const plain = on && art.preset ? Object.fromEntries(COLOR_FX.map((k) => [k, artDefaults()[k]])) : null;
    return { ...art, ...plain, keep: on ? 1 : 0 };
  }
  const styleArt = (base, id) => dress(withStyle(base, id), 'styles');
  const presetArt = (base, id) => dress(withPreset(base, id), 'presets');

  // --------------------------------------------------------------------------------- thumbnails
  const thumbs = { sty: null, failed: false, snap: null, key: '', queue: [], raf: 0, serial: 0, base: '', timer: 0 };
  let visible = false;
  const byEl = new Map();
  const io = typeof IntersectionObserver === 'function' ? new IntersectionObserver((entries) => {
    for (const e of entries) {
      const t = byEl.get(e.target);
      if (!t) continue;
      t.seen = e.isIntersecting;
      if (t.seen) enqueue(t);
      else if (t.painted) {
        // Out of view: its picture is let go (hundreds of big tiles would hold a lot of memory).
        t.cv.width = 2;
        t.cv.height = 2;
        t.painted = '';
        t.el.classList.remove('has-pic');
      }
    }
  }, { rootMargin: '500px' }) : null;

  function enqueue(t) {
    if (!thumbs.snap || t.painted === thumbs.key || t.queued) return;
    t.queued = true;
    thumbs.queue.push(t);
    if (!thumbs.raf) thumbs.raf = requestAnimationFrame(pump);
  }
  function pump() {
    thumbs.raf = 0;
    const t0 = performance.now();
    while (thumbs.queue.length && performance.now() - t0 < 12) {
      const t = thumbs.queue.shift();
      t.queued = false;
      if (!visible || (io && !t.seen) || t.painted === thumbs.key) continue;
      paint(t);
    }
    if (thumbs.queue.length) thumbs.raf = requestAnimationFrame(pump);
  }
  function engine() {
    if (thumbs.failed) return null;
    if (thumbs.sty && !thumbs.sty.gl.isContextLost()) return thumbs.sty;
    try {
      thumbs.sty = new Stylize();
    } catch {
      thumbs.failed = true;
      thumbs.sty = null;
    }
    return thumbs.sty;
  }
  function paint(t) {
    const snap = thumbs.snap;
    const sty = engine();
    if (!snap || !sty) return;
    const side = snap.width;
    try {
      // Drawn with bigger marks than the full picture would have, so a small tile still shows the style
      // (bigger yet in the photo's own colors, where the marks are all that tells one from another).
      sty.render(snap, t.art, { width: side, height: side, time: 1.3, scale: side / (t.art.keep > 0 ? 190 : 300), id: thumbs.key });
      if (t.cv.width !== side) {
        t.cv.width = side;
        t.cv.height = side;
      }
      const ctx = t.cv.getContext('2d');
      ctx.clearRect(0, 0, side, side);
      ctx.drawImage(sty.canvas, 0, 0, side, side);
      t.painted = thumbs.key;
      t.el.classList.add('has-pic');
    } catch (e) {
      console.error(e);
    }
  }
  /** A new small copy of the picture, and every thumbnail in view drawn again from it. */
  function refreshSnap() {
    clearTimeout(thumbs.timer);
    if (!visible || !media()) return;
    const side = Math.round(150 * Math.min(2, window.devicePixelRatio || 1));
    const snap = snapshot(side);
    if (!snap) return;
    thumbs.snap = snap;
    thumbs.key = `t${++thumbs.serial}`;
    thumbs.base = baseKey(store.state);
    for (const t of byEl.values()) if (!io || t.seen) enqueue(t);
  }
  // What the thumbnails are drawn from: everything about the picture but Stylize itself.
  const baseKey = (s) => JSON.stringify({ ...s, art: 0, video: 0 });
  function snapLater(s) {
    if (!visible || !media()) return;
    if (thumbs.snap && baseKey(s) === thumbs.base) return;
    clearTimeout(thumbs.timer);
    thumbs.timer = setTimeout(refreshSnap, thumbs.snap ? 500 : 0);
  }

  // -------------------------------------------------------------------------------------- tiles
  function tile({ key, name, pro, art, title, onPick }) {
    const cv = h('canvas', { class: 'ed-art-pic', width: 2, height: 2 });
    const pickBtn = h('button', { type: 'button', class: 'ed-art-pick', title: title || name, onclick: onPick },
      cv, h('span', { class: 'ed-art-name' }, h('span', { class: 'ed-art-label' }, name), pro ? h('span', { class: 'ed-pro-tag' }, 'Pro') : null));
    const favBtn = key ? h('button', { type: 'button', class: 'ed-art-fav', title: 'Save to your list', 'aria-label': `Save ${name}`, onclick: () => {
      if (favs.has(key)) favs.delete(key);
      else favs.add(key);
      saveFavs();
      favBtn.classList.toggle('on', favs.has(key));
      filter();
    } }, icon('bookmark', 13)) : null;
    favBtn?.classList.toggle('on', favs.has(key));
    const el = h('div', { class: 'ed-art-tile' }, pickBtn, favBtn);
    const t = { el, cv, art: art(), make: art, key, name: name.toLowerCase(), seen: false, queued: false, painted: '' };
    byEl.set(el, t);
    io?.observe(el);
    return t;
  }

  const pickStyle = (id) => store.update((s) => {
    s.art = styleArt(s.art, id);
  }, { path: 'art.style' });
  const pickPreset = (id) => store.update((s) => {
    s.art = presetArt(s.art, id);
  }, { path: 'art.style' });

  /** The picture before and after a style, side × side (for the unlock window). */
  function pair(art, side) {
    const before = snapshot(side);
    const sty = engine();
    if (!before || !sty) return null;
    const after = document.createElement('canvas');
    after.width = side;
    after.height = side;
    try {
      sty.render(before, art, { width: side, height: side, time: 1.3, scale: side / 620, id: `u${++thumbs.serial}` });
      after.getContext('2d').drawImage(sty.canvas, 0, 0, side, side);
    } catch {
      return null;
    }
    return { before, after };
  }
  // Someone on the free plan picking a Pro style sees what it does to their picture and what Pro
  // is, with one way on: Go Pro. The style isn't put on for them.
  function choose(kind, id) {
    const preset = kind === 'preset' ? presetById(id) : null;
    const st = styleById(preset ? preset.style : id);
    const apply = () => (kind === 'preset' ? pickPreset : pickStyle)(id);
    const locked = !!st && (preset ? presetIsPro(preset) : !!st.pro) && !isPro();
    if (!locked) return apply();
    const art = kind === 'preset' ? presetArt(artDefaults(), id) : styleArt(artDefaults(), id);
    const side = Math.round(Math.min(720, 520 * Math.min(2, window.devicePixelRatio || 1)));
    const pics = media() ? pair(art, side) : null;
    const name0 = preset ? preset.name : st.name;
    if (!pics || !unlock) return upgrade?.(`“${name0}” is a Pro style.`);
    const fam = FAMILIES.find((f) => f.id === st.fam);
    const name = preset ? preset.name : st.name;
    const others = STYLES.filter((x) => x.pro).length - 1;
    unlock.open({
      kind: 'style',
      name,
      tags: [fam?.label, preset ? st.name : null, 'Pro'].filter(Boolean),
      title: `Unlock ${name} and ${others} other Pro styles`,
      text: `${FAMILY_BLURB[st.fam] || ''} This is your own picture: drag the bar to compare.`,
      before: pics.before,
      after: pics.after,
      perks: PRO_PERKS(),
      reason: `“${name}” is a Pro style.`,
    });
  }

  const noneTile = tile({ key: '', name: 'None', art: artDefaults, title: 'Your picture without a style', onPick: () => store.update((s) => {
    s.art = { ...withStyle(s.art, ''), ...Object.fromEntries(FX_KEYS.map((k) => [k, artDefaults()[k]])) };
  }, { path: 'art.style' }) });
  noneTile.fam = '*';
  const styleTiles = STYLES.map((st) => {
    const t = tile({ key: `s:${st.id}`, name: st.name, pro: !!st.pro, art: () => styleArt(artDefaults(), st.id), onPick: () => choose('style', st.id) });
    t.id = st.id;
    t.fam = st.fam;
    t.search = `${st.name} ${FAMILIES.find((f) => f.id === st.fam)?.label || ''}`.toLowerCase();
    return t;
  });
  const presetTiles = ART_PRESETS.map((p) => {
    const t = tile({ key: `p:${p.id}`, name: p.name, pro: presetIsPro(p), art: () => presetArt(artDefaults(), p.id), onPick: () => choose('preset', p.id) });
    t.id = p.id;
    t.fam = p.group;
    t.search = `${p.name} ${styleById(p.style)?.name || ''} ${PRESET_GROUPS.find((g) => g.id === p.group)?.label || ''}`.toLowerCase();
    return t;
  });

  // ----------------------------------------------------------------------- styles and presets
  const filters = { styles: { fam: 'all', q: '' }, presets: { fam: 'all', q: '' } };
  /** The Original colors switch over the tiles: what is on the picture follows it, and so does every tile. */
  function keepSwitch(kind) {
    const input = h('input', { type: 'checkbox', role: 'switch' });
    input.checked = keepOn[kind];
    input.addEventListener('change', () => {
      keepOn[kind] = input.checked;
      write(KEEP_KEYS[kind], input.checked ? '1' : '0');
      const a = store.state.art;
      if (a.style && (a.preset ? 'presets' : 'styles') === kind) {
        store.update((s) => {
          const own = a.preset ? presetArt(artDefaults(), a.preset) : styleArt(artDefaults(), a.style);
          s.art = { ...s.art, keep: own.keep };
          if (a.preset) for (const k of COLOR_FX) s.art[k] = own[k];
        }, { path: 'art.style' });
      }
      for (const t of kind === 'styles' ? styleTiles : presetTiles) {
        t.art = t.make();
        t.painted = '';
        if (!io || t.seen) enqueue(t);
      }
    });
    return h('label', { class: 'ed-art-keep', title: 'The picture keeps its own colors and light: the style only adds its marks. Styles that are about color, like Duotone, keep theirs.' },
      h('span', { class: 'ed-art-keep-ic' }, icon('palette', 15)),
      h('span', { class: 'ed-art-keep-t' }, h('strong', null, 'Original colors'), h('small', null, kind === 'styles' ? 'Your photo keeps its own colors' : 'Your photo’s colors, not the preset’s')),
      h('span', { class: 'switch' }, input, h('span', { class: 'switch-knob' })));
  }
  function browser(kind, tiles, families, placeholder) {
    const f = filters[kind];
    const input = h('input', { type: 'search', class: 'ed-art-search', placeholder, 'aria-label': placeholder, spellcheck: 'false' });
    input.addEventListener('input', () => {
      f.q = input.value.trim().toLowerCase();
      // A search looks through every family, not only the one that was open.
      if (f.q && f.fam !== 'saved') f.fam = 'all';
      filter();
    });
    const chip = (id, label, ic) => h('button', { type: 'button', class: `filter-chip${ic ? ' fav-chip' : ''}`, 'data-f': id, onclick: () => {
      f.fam = id;
      filter();
    } }, ic ? icon(ic, 12) : null, label);
    const chips = [chip('all', 'All'), chip('saved', 'Saved', 'bookmark'), ...families.map((x) => chip(x.id, x.label))];
    const empty = h('p', { class: 'note ed-art-empty', hidden: true });
    const grid = h('div', { class: 'ed-art-grid' }, kind === 'styles' ? noneTile.el : null, tiles.map((t) => t.el));
    const lucky = h('button', { type: 'button', class: 'btn small ed-art-lucky', title: 'Pick one at random', onclick: () => {
      const shown = tiles.filter((t) => !t.el.hidden);
      const t = shown[Math.floor(Math.random() * shown.length)];
      if (!t) return;
      choose(kind === 'styles' ? 'style' : 'preset', t.id);
      t.el.scrollIntoView({ block: 'nearest', behavior: 'smooth' });
    } }, icon('dice', 15), 'Surprise me');
    const el = h('div', { class: 'ed-art-browser' }, keepSwitch(kind), h('div', { class: 'ed-art-find' }, input, lucky), h('div', { class: 'ed-chips ed-art-chips' }, chips), empty, grid);
    return { el, chips, empty, tiles, f };
  }
  const stylesPane = browser('styles', styleTiles, FAMILIES, `Search ${STYLES.length} styles`);
  const presetsPane = browser('presets', presetTiles, PRESET_GROUPS, `Search ${ART_PRESETS.length} presets`);

  function filter() {
    for (const pane of [stylesPane, presetsPane]) {
      const { f } = pane;
      let n = 0;
      for (const t of pane.tiles) {
        const ok = (f.fam === 'all' || (f.fam === 'saved' ? favs.has(t.key) : t.fam === f.fam)) && (!f.q || t.search.includes(f.q));
        t.el.hidden = !ok;
        if (ok) n++;
      }
      if (pane === stylesPane) noneTile.el.hidden = f.fam !== 'all' || !!f.q;
      pane.chips.forEach((c) => c.classList.toggle('active', c.dataset.f === f.fam));
      pane.empty.hidden = n > 0;
      pane.empty.textContent = f.fam === 'saved' && !f.q ? 'Nothing saved yet: tap the bookmark on any tile to keep it here.' : 'Nothing matches that search.';
    }
  }
  function markTiles(s) {
    const a = A(s);
    noneTile.el.classList.toggle('active', !a.style && !fxOn(a));
    for (const t of styleTiles) t.el.classList.toggle('active', t.id === a.style);
    for (const t of presetTiles) t.el.classList.toggle('active', t.id === a.preset);
  }

  // ---------------------------------------------------------------------- palettes and gradients
  function paletteBlock(when) {
    const groups = [...ART_PALETTE_GROUPS, { id: 'hl', label: 'Hueloop' }, { id: 'custom', label: 'Your own' }];
    let grp = '';
    const groupOf = (id) => (id === 'auto' ? 'auto' : id === 'custom' ? 'custom' : id.startsWith('hl:') ? 'hl' : ART_PALETTES.find((p) => p.id === id)?.group || 'retro');
    const chips = groups.map((g) => h('button', { type: 'button', class: 'filter-chip', 'data-g': g.id, onclick: () => {
      grp = g.id;
      if (g.id === 'auto') store.set('art.palette', 'auto');
      if (g.id === 'custom') makeOwn();
      paintGrid();
    } }, g.label));
    const grid = h('div', { class: 'ed-grade-grid' });
    const swatches = h('div', { class: 'ed-art-swatches' });
    const makeOwn = () => {
      const a = store.state.art;
      if (a.palette === 'custom' && a.paletteColors.length >= 2) return;
      const from = paletteColors(a, thumbs.sty?.auto).slice(0, 12);
      store.setMany({ 'art.palette': 'custom', 'art.paletteColors': from.length >= 2 ? [...from] : ['#000000', '#ffffff'] }, { path: 'art.palette' });
    };
    function paintGrid() {
      chips.forEach((c) => c.classList.toggle('active', c.dataset.g === grp));
      const list = grp === 'hl' ? PALETTES.map((p) => ({ id: `hl:${p.id}`, name: p.name, colors: p.colors }))
        : grp === 'auto' || grp === 'custom' ? [] : ART_PALETTES.filter((p) => p.group === grp);
      grid.replaceChildren(...list.map((p) => h('button', { type: 'button', class: 'ed-grade', 'data-id': p.id, title: `${p.name}: ${p.colors.length} colors`, onclick: () => store.set('art.palette', p.id) },
        h('span', { class: 'ed-grade-strip', style: { background: stripCss(p.colors) } }), h('span', { class: 'ed-grade-name' }, p.name))));
      grid.hidden = !list.length;
      mark(store.state);
    }
    function mark(s) {
      for (const b of grid.children) b.classList.toggle('active', b.dataset.id === A(s).palette);
    }
    function paintSwatches(s) {
      const cols = A(s).paletteColors;
      const own = A(s).palette === 'custom';
      swatches.hidden = !own;
      if (!own) return;
      const setAt = (i, v, commit) => {
        const next = [...store.state.art.paletteColors];
        next[i] = v;
        store.set('art.paletteColors', next, { commit });
      };
      // Rebuilt only when a color is added or removed, so an open color picker stays open.
      if (swatches.children.length !== cols.length + 1) {
        swatches.replaceChildren(...cols.map((c, i) => {
          const inp = h('input', { type: 'color', value: c, 'aria-label': `Color ${i + 1}` });
          inp.addEventListener('input', () => setAt(i, inp.value, false));
          inp.addEventListener('change', () => store.commit());
          const x = cols.length > 2 ? h('button', { type: 'button', class: 'ed-art-swatch-x', title: 'Remove this color', 'aria-label': `Remove color ${i + 1}`, onclick: () => store.set('art.paletteColors', store.state.art.paletteColors.filter((_, k) => k !== i)) }, icon('close', 9)) : null;
          return h('span', { class: 'ed-art-swatch' }, inp, x);
        }), h('button', { type: 'button', class: 'ed-art-swatch-add', title: 'Add a color', 'aria-label': 'Add a color', disabled: cols.length >= 16, onclick: () => store.set('art.paletteColors', [...store.state.art.paletteColors, '#808080']) }, icon('plus', 13)));
      } else {
        cols.forEach((c, i) => {
          const inp = swatches.children[i].querySelector('input');
          if (inp && document.activeElement !== inp && inp.value !== c) inp.value = c;
        });
      }
    }
    const count = S('autoN', CONTROLS.autoN[0], 2, 16, 1, { hint: CONTROLS.autoN[4], when: (s) => A(s).palette === 'auto' });
    const autoNote = note('The colors are taken from your own picture.', { when: (s) => A(s).palette === 'auto' });
    const edit = button('Change these colors', { iconName: 'pencil', onClick: () => {
      grp = 'custom';
      makeOwn();
      paintGrid();
    }, when: (s) => A(s).palette !== 'custom' && A(s).palette !== 'auto' });
    const inner = group([custom(h('div', { class: 'ed-chips' }, chips)), custom(grid), autoNote, count, custom(swatches), edit], 'ed-art-palette');
    return {
      el: inner.el,
      when,
      sync(s) {
        const g = groupOf(A(s).palette);
        if (!grp || (g !== grp && (g === 'custom' || g === 'auto' || grp === 'custom' || grp === 'auto'))) {
          grp = g;
          paintGrid();
        }
        inner.sync(s);
        grid.hidden = grp === 'auto' || grp === 'custom';
        mark(s);
        paintSwatches(s);
      },
    };
  }

  function mapBlock(when) {
    let grp = '';
    const chips = PALETTE_GROUPS.map((g) => h('button', { type: 'button', class: 'filter-chip', 'data-g': g.id, onclick: () => {
      grp = g.id;
      paintGrid();
    } }, g.label));
    const grid = h('div', { class: 'ed-grade-grid' });
    function paintGrid() {
      chips.forEach((c) => c.classList.toggle('active', c.dataset.g === grp));
      grid.replaceChildren(...PALETTES.filter((p) => p.group === grp).map((p) => h('button', { type: 'button', class: 'ed-grade', 'data-id': p.id, title: p.name, onclick: () => store.setMany({ 'art.map': p.id, 'art.mapColors': [] }, { path: 'art.map' }) },
        h('span', { class: 'ed-grade-strip', style: { background: paletteCss(p) } }), h('span', { class: 'ed-grade-name' }, p.name))));
      for (const b of grid.children) b.classList.toggle('active', b.dataset.id === store.state.art.map);
    }
    return {
      el: h('div', { class: 'ed-art-palette' }, h('div', { class: 'ed-chips' }, chips), grid),
      when,
      sync(s) {
        if (!grp) {
          grp = PALETTES.find((p) => p.id === A(s).map)?.group || PALETTE_GROUPS[0].id;
          paintGrid();
        }
        for (const b of grid.children) b.classList.toggle('active', b.dataset.id === A(s).map);
      },
    };
  }

  // --------------------------------------------------------------------------------------- tune
  /** The controls one entry of a style's `ui` list stands for. */
  /**
   * A row of ready sets of colors for a style ({ looks: [{ name, set }] }): one click sets them all
   * (a light, its ground and the shape, say); each can still be changed by its own swatch below.
   */
  function looksRow(item) {
    const keys = [...new Set(item.looks.flatMap((l) => Object.keys(l.set)))];
    const btns = item.looks.map((l) => {
      const b = h('button', {
        type: 'button', class: 'ed-art-look', title: l.name, 'aria-label': l.name,
        onclick: () => store.setMany(Object.fromEntries(Object.entries(l.set).map(([k, v]) => [`art.${k}`, v])), { path: 'art.colors' }),
      }, h('span', { class: 'ed-art-look-light' }), h('span', { class: 'ed-art-look-shape' }));
      b.style.background = l.set.paper || '#111';
      b.style.setProperty('--light', l.set.ink2 || l.set.ink || '#fff');
      b.style.setProperty('--shape', l.set.ink || '#000');
      return b;
    });
    const el = h('div', { class: 'ed-art-looks-wrap' }, h('div', { class: 'ctl-label' }, item.label || 'Colors'), h('div', { class: 'ed-art-looks' }, btns));
    return custom(el, {
      sync: (s) => {
        const a = A(s);
        item.looks.forEach((l, i) => btns[i].classList.toggle('active', keys.every((k) => l.set[k] === undefined || String(a[k]).toLowerCase() === String(l.set[k]).toLowerCase())));
      },
    });
  }

  function controlsFor(item, st) {
    if (typeof item === 'object') {
      if (item.looks) return [looksRow(item)];
      if (item.min === undefined) return [color(store, { path: `art.${item.k}`, label: item.label })];
      // A few named choices (Forward, Back, Both ways) stored as the numbers 0, 1, 2…
      if (item.options) return [segmented(store, { path: `art.${item.k}`, label: item.label, hint: item.hint, options: item.options.map((label, i) => ({ value: item.min + i * (item.step || 1), label })) })];
      return [S(item.k, item.label, item.min, item.max, item.step ?? 0.01, { hint: item.hint })];
    }
    if (CONTROLS[item]) {
      const [label, min, max, step, hint] = CONTROLS[item];
      return [S(item, label, min, max, step, { hint, center: item === 'sat' ? 1 : undefined })];
    }
    if (item === 'chars') {
      return [
        select(store, { path: 'art.chars', label: 'Characters', options: CHARSETS.map((c) => ({ value: c.id, label: c.label })) }),
        textField(store, { path: 'art.text', label: 'Your characters, from light to dark', max: 200, when: (s) => A(s).chars === 'custom' }),
      ];
    }
    if (item === 'text') return [textField(store, { path: 'art.text', label: 'Your words', rows: 2, max: 600 })];
    if (item === 'font') return [select(store, { path: 'art.font', label: 'Font', options: FONTS })];
    if (item === 'algo') return [select(store, { path: 'art.algo', label: 'Pattern', options: DITHER_ALGOS, hint: 'How the steps between colors are made' })];
    if (item === 'palette') return [paletteBlock()];
    if (item === 'map') return [mapBlock()];
    if (item === 'bg') {
      return [
        select(store, { path: 'art.bg', label: 'Behind', options: BG_MODES, hint: 'What shows between the marks' }),
        S('bgAmount', CONTROLS.bgAmount[0], 0, 1, 0.01, { when: (s) => A(s).bg === 'dim' || A(s).bg === 'blur' }),
        S('bgSoft', CONTROLS.bgSoft[0], 0, 1, 0.01, { when: (s) => A(s).bg === 'blur' }),
        S('markGlow', CONTROLS.markGlow[0], 0, 1, 0.01, { hint: CONTROLS.markGlow[4] }),
        S('markSplit', CONTROLS.markSplit[0], 0, 1, 0.01, { hint: CONTROLS.markSplit[4] }),
        select(store, { path: 'art.blend', label: 'Blend', options: BLENDS, hint: 'How the marks are laid over what is behind: Screen, Lighter and Color dodge make them glow over a picture' }),
        S('markOpacity', CONTROLS.markOpacity[0], 0, 1, 0.01, { hint: CONTROLS.markOpacity[4] }),
        S('coverage', CONTROLS.coverage[0], 0.05, 1, 0.01, { hint: CONTROLS.coverage[4], when: () => ['glyph', 'cell', 'shape'].includes(st.prog) }),
      ];
    }
    if (item === 'colors') {
      const hasBg = st.ui.includes('bg');
      return [
        segmented(store, { path: 'art.colorMode', label: 'Colors', options: COLOR_MODES }),
        color(store, { path: 'art.ink', label: 'Ink', when: (s) => A(s).colorMode === 'mono' }),
        paletteBlock((s) => A(s).colorMode === 'palette'),
        mapBlock((s) => A(s).colorMode === 'map'),
        S('lift', CONTROLS.lift[0], 0, 1, 0.01, { hint: CONTROLS.lift[4], when: (s) => A(s).colorMode === 'source' && st.prog !== 'glyph' && hasBg }),
        color(store, { path: 'art.paper', label: 'Paper', when: (s) => !hasBg || A(s).bg === 'paper' }),
        toggle(store, { path: 'art.invert', label: 'Invert', hint: 'Swap light and dark: marks where the picture is dark' }),
      ];
    }
    return [];
  }

  function shuffle() {
    const st = cur();
    if (!st) return;
    const skip = ['size', 'amount', 'bright', 'contrast', 'sat', 'bgAmount', 'aspect', 'cover', 'autoN', 'animSpeed', 'animAmount'];
    const out = {};
    for (const item of st.ui) {
      const m = typeof item === 'object' ? (item.min === undefined ? null : item) : CONTROLS[item] ? { k: item, min: CONTROLS[item][1], max: CONTROLS[item][2], step: CONTROLS[item][3] } : null;
      if (!m || skip.includes(m.k) || m.k === 'seed') continue;
      const base = st.set[m.k] ?? artDefaults()[m.k];
      const span = m.max - m.min;
      const step = m.step || 0.01;
      const v = Math.min(m.max, Math.max(m.min, base + (Math.random() - 0.5) * span * 0.7));
      out[`art.${m.k}`] = +(Math.round(v / step) * step).toFixed(4);
    }
    out['art.seed'] = Math.floor(Math.random() * 50);
    store.setMany(out, { path: 'art.shuffle' });
    store.commit();
  }

  // The page of a text style as real characters: copied, or saved as a .txt or an .html file.
  const esc = (t) => t.replace(/&/g, '&amp;').replace(/</g, '&lt;').replace(/>/g, '&gt;');
  const fileName = () => slug((media()?.name || 'picture').replace(/\.\w+$/, '')) || 'picture';
  function page(colors) {
    const t = getText({ colors });
    if (!t || !t.lines.some((l) => l.trim())) {
      toast('There is no text to copy from this style', { error: true });
      return null;
    }
    return t;
  }
  async function copyText() {
    const t = page(false);
    if (!t) return;
    try {
      await navigator.clipboard.writeText(t.lines.join('\n'));
      toast(`Copied: ${t.cols} × ${t.rows} characters`);
    } catch {
      toast('The browser did not allow copying: save it as a file instead', { error: true });
    }
  }
  async function saveText() {
    const t = page(false);
    if (t && (await downloadBlob(new Blob([`${t.lines.join('\n')}\n`], { type: 'text/plain;charset=utf-8' }), `${fileName()}-hueloop.txt`))) toast('Text saved');
  }
  async function saveHtml() {
    const a = store.state.art;
    const own = a.keep > 0 || a.colorMode === 'source' || a.colorMode === 'palette';
    const t = page(own);
    if (!t) return;
    const rows = t.lines.map((line, y) => {
      if (!t.rgb) return esc(line);
      const chars = Array.from(line);
      let out = '';
      let run = '';
      let last = '';
      const flush = () => {
        if (run) out += last ? `<span style="color:${last}">${esc(run)}</span>` : esc(run);
        run = '';
      };
      chars.forEach((ch, x) => {
        const k = (y * t.cols + x) * 3;
        // Colors in steps of 16 keep the file small: neighbors of nearly one color share a span.
        const q = (v) => Math.min(255, Math.round(v / 17) * 17).toString(16).padStart(2, '0');
        const c = ch === ' ' || x >= t.cols ? last : `#${q(t.rgb[k])}${q(t.rgb[k + 1])}${q(t.rgb[k + 2])}`;
        if (c !== last) flush();
        last = c;
        run += ch;
      });
      flush();
      return out;
    });
    const font = (FONTS.find((f) => f.value === a.font) || FONTS[0]).css.replace('SIZEpx', '10px');
    const paper = a.bg === 'paper' ? a.paper : '#000000';
    const html = `<!doctype html>\n<html lang="en">\n<head>\n<meta charset="utf-8">\n<meta name="viewport" content="width=device-width, initial-scale=1">\n<title>${esc(fileName())}</title>\n<style>\n  body { margin: 0; min-height: 100vh; display: grid; place-items: center; background: ${paper}; }\n  pre { margin: 0; padding: 16px; font: ${font}; line-height: ${(0.6 / Math.max(0.35, a.aspect)).toFixed(3)}; color: ${a.ink}; white-space: pre; }\n</style>\n</head>\n<body>\n<pre>${rows.join('\n')}</pre>\n</body>\n</html>\n`;
    if (await downloadBlob(new Blob([html], { type: 'text/html;charset=utf-8' }), `${fileName()}-hueloop.html`)) toast('Web page saved');
  }

  const tuneHost = h('div', { class: 'ed-art-tune' });
  let tuneFor = null;
  let tune = null;
  function buildTune(st) {
    if (!st) {
      const go = h('button', { type: 'button', class: 'btn small ed-art-choose', onclick: () => setTab('styles') }, icon('grid', 15), 'Choose a style');
      tuneHost.replaceChildren(h('div', { class: 'ed-art-none' }, h('span', { class: 'ed-art-none-ic' }, icon('brush', 22)), h('strong', null, 'No style yet'), h('p', { class: 'note' }, 'Pick a style or a preset on the left: its settings show here, and change the picture as you move them.')), go);
      tune = null;
      return;
    }
    const fam = FAMILIES.find((f) => f.id === st.fam)?.label || '';
    // Still or Motion: a style that moves can be held on one moment (a picture), or left moving
    // (a loop). Motion on a style that has none of its own gives its marks a gentle wave.
    const setMotion = (on) => {
      const a = store.state.art;
      if (!on) {
        store.setMany({ 'art.play': false, 'art.freeze': Math.round((getTime?.() ?? 1.3) * 100) / 100 }, { path: 'art.play' });
        return;
      }
      if (artCanMove(a)) store.set('art.play', true);
      // A style with no motion of its own gets a gentle shimmer, so it looks the same, just alive;
      // Animation (right under this) changes the kind and how much.
      else if (ANIM_PROGS.includes(st.prog)) store.setMany({ 'art.play': true, 'art.anim': 'shimmer', 'art.animAmount': 0.25, 'art.animSpeed': 1 }, { path: 'art.play' });
      else toast('This style has no motion of its own. In Finish, Glitch, Jitter, Rolling band or Flicker make it move.', { ms: 5200 });
    };
    const motionBtns = [['still', 'Still', 'still'], ['motion', 'Motion', 'motion']].map(([id, label, ic]) => h('button', { type: 'button', class: 'seg-btn', 'data-m': id, title: id === 'still' ? 'A picture: the style holds still' : 'The style moves: export it as a video loop', onclick: () => setMotion(id === 'motion') }, icon(ic, 13), label));
    const motionSeg = h('div', { class: 'segmented ed-art-motion', role: 'group', 'aria-label': 'Still or motion' }, motionBtns);
    const motionCtl = { el: motionSeg, sync: (s) => {
      const moving = A(s).play !== false && artCanMove(A(s));
      motionBtns[0].classList.toggle('active', !moving);
      motionBtns[1].classList.toggle('active', moving);
    } };
    const head = h('div', { class: 'ed-art-head' },
      h('div', { class: 'ed-art-title' }, h('strong', null, st.name), h('span', { class: 'ed-art-fam' }, fam), st.pro ? h('span', { class: 'ed-pro-tag' }, 'Pro') : null),
      motionSeg,
      h('div', { class: 'ed-tools' },
        h('button', { type: 'button', class: 'btn small', title: 'Another take on this style', onclick: shuffle }, icon('dice', 15), 'Shuffle'),
        h('button', { type: 'button', class: 'btn small', title: 'This style as it started', onclick: () => pickStyle(st.id) }, icon('reset', 15), 'Reset')));
    const list = [];
    const inside = [motionCtl];
    if (st.pro) list.push(note('A Pro style: saving with it needs Pro.', { when: () => !isPro() }));
    const moving = (x) => A(x).play !== false && artCanMove(A(x));
    // Motion: how it moves, right under Still | Motion, as soon as it moves.
    if (ANIM_PROGS.includes(st.prog)) {
      const s = section({ id: 'art-anim', title: 'Motion', open: true, items: [
        select(store, { path: 'art.anim', label: 'Kind', options: ANIMS, hint: 'How the marks move: export it as a video' }),
        S('animAmount', CONTROLS.animAmount[0], 0, 1, 0.01, { when: (x) => A(x).anim !== 'none', hint: 'A touch keeps the picture as it is; more makes the motion stronger' }),
        S('animSpeed', CONTROLS.animSpeed[0], 0.1, 4, 0.05, { when: (x) => A(x).anim !== 'none' }),
        note('On a photo, export “Loop (MP4)” to keep the motion.', { when: (x) => A(x).anim !== 'none' && media()?.kind !== 'video' }),
      ] });
      s.el.classList.add('ed-motion-sec');
      list.push({ el: s.el, when: moving });
      inside.push(...s.controls);
    }
    // Where the style shows: all over, on the subject or behind it, on what you select, or in a shape.
    {
      const on = (x) => A(x).area !== 'all';
      const shaped = (x) => ['side', 'circle', 'band'].includes(A(x).area);
      const lined = (x) => A(x).area === 'side' || A(x).area === 'band';
      const sel = (x) => A(x).area === 'select';
      const AS = (k, label, min, max, step, extra = {}) => slider(store, { path: `art.${k}`, label, min, max, step, def: artDefaults()[k], ...extra });
      // What the AI is doing: downloading its model, working, done, or what went wrong.
      const statusEl = h('p', { class: 'note ed-depth-note' });
      const bar = h('i', { class: 'ed-depth-bar' });
      const retry = h('button', { type: 'button', class: 'btn small', hidden: true, onclick: () => retryDepth() }, 'Try again');
      const aiBox = h('div', { class: 'ed-depth' }, h('div', { class: 'ed-depth-track' }, bar), statusEl, retry);
      showAi = () => {
        const a = A(store.state);
        const d = depthState();
        const sl = selectState();
        let status;
        let text;
        let prog = Math.max(d.status === 'working' ? d.progress : 0, sl.progress < 1 ? sl.progress : 0);
        if (a.area === 'select') {
          const k = sl.manual;
          status = k.status === 'working' ? 'working' : k.status === 'error' ? 'error' : k.status === 'ready' ? 'ready' : 'none';
          text = k.status === 'working' ? (sl.progress > 0 && sl.progress < 0.99 ? `Downloading the AI model, ${Math.round(sl.progress * 100)}% (about 14 MB, once)…` : 'Finding what you picked…')
            : k.status === 'error' ? `The AI couldn’t run here: ${k.error}`
              : k.status === 'ready' ? 'Selected. Click more to add, or Remove and click to take parts away.'
                : 'Click what you want on the picture: the AI finds all of it, with its edges.';
        } else {
          const k = sl.subject;
          const traced = k.status === 'ready';
          status = d.status === 'error' ? 'error' : d.status === 'working' || k.status === 'working' ? 'working' : d.status === 'ready' ? 'ready' : 'none';
          if (!areaByDepth(a)) {
            status = d.status === 'error' ? 'error' : d.status === 'working' ? 'working' : d.status === 'ready' ? 'ready' : 'none';
            text = d.status === 'working' ? (d.progress > 0 && d.progress < 0.99 ? `Downloading the AI model, ${Math.round(d.progress * 100)}% (about 27 MB, once)…` : 'Finding what is near and what is far…')
              : d.status === 'error' ? `The AI couldn’t run here: ${d.error}` : d.status === 'ready' ? 'Depth found.' : 'The AI works out the depth of your picture, in your browser.';
          } else text = d.status === 'working' ? (d.progress > 0 && d.progress < 0.99 ? `Downloading the AI model, ${Math.round(d.progress * 100)}% (about 27 MB, once)…` : 'Finding what is near and what is far…')
            : d.status === 'error' ? `The AI couldn’t run here: ${d.error}`
              : k.status === 'working' ? (sl.progress > 0 && sl.progress < 0.99 ? `Tracing its edges: downloading, ${Math.round(sl.progress * 100)}% (about 14 MB, once)…` : 'Tracing its edges…')
                : d.status === 'ready' ? (traced ? 'Found and traced. Depth cut takes in more or less. Not right? Use Selection and click what you want.' : 'Found by depth. Depth cut takes in more or less; for exact edges, use Selection and click what you want.')
                  : 'The AI finds the subject on your picture, in your browser.';
          if (k.status === 'working') prog = Math.max(prog, 0.6);
        }
        aiBox.dataset.status = status;
        retry.hidden = status !== 'error' || a.area === 'select';
        bar.style.transform = `scaleX(${status === 'ready' ? 1 : Math.max(0.05, prog || 0)})`;
        statusEl.textContent = text;
      };
      // Selecting on the picture: on or off, adding or taking away, and starting over.
      const pickLabel = h('span', null, 'Select on the picture');
      const pickBtn = h('button', { type: 'button', class: 'btn ed-pick-btn', onclick: () => selectUi.set({ on: !(selectUi.on && selectUi.kind === 'select'), kind: 'select' }) }, icon('target', 15), pickLabel);
      const modeBtns = [['add', 'Add'], ['remove', 'Remove']].map(([m, label]) => h('button', { type: 'button', class: 'seg-btn', 'data-sm': m, onclick: () => selectUi.set({ mode: m, on: true, kind: 'select' }) }, label));
      const modeSeg = h('div', { class: 'segmented ed-pick-mode' }, modeBtns);
      const undoPt = h('button', { type: 'button', class: 'btn small', title: 'Take back the last click', onclick: () => {
        const pts = parsePts(A(store.state).areaPts);
        pts.pop();
        store.set('art.areaPts', pts.map((p) => `${p[0].toFixed(3)},${p[1].toFixed(3)},${p[2]}`).join(';'));
      } }, icon('undo', 14), 'Last click');
      const clearPts = h('button', { type: 'button', class: 'btn small', onclick: () => store.set('art.areaPts', '') }, icon('close', 14), 'Clear');
      const pickBox = h('div', { class: 'ed-pick' }, pickBtn, modeSeg, h('div', { class: 'ed-pick-row' }, undoPt, clearPts),
        h('p', { class: 'note' }, 'Click the picture to pick a thing; click again to add more. Remove, or Alt-click, takes parts away.'));
      // Brush: paint where the style shows.
      const brushLabel = h('span', null, 'Paint on the picture');
      const brushBtn = h('button', { type: 'button', class: 'btn ed-pick-btn', onclick: () => selectUi.set({ on: !(selectUi.on && selectUi.kind === 'paint'), kind: 'paint' }) }, icon('brush', 15), brushLabel);
      const brushModes = [['add', 'Paint'], ['remove', 'Erase']].map(([m, label]) => h('button', { type: 'button', class: 'seg-btn', 'data-bm': m, onclick: () => selectUi.set({ mode: m, on: true, kind: 'paint' }) }, label));
      const brushSize = h('input', { type: 'range', min: '0.02', max: '0.5', step: '0.01', value: String(selectUi.brush), class: 'ed-brush-size', 'aria-label': 'Brush size' });
      brushSize.addEventListener('input', () => {
        selectUi.brush = Number(brushSize.value);
      });
      const clearBrush = h('button', { type: 'button', class: 'btn small', onclick: () => {
        store.set('art.areaPaint', '');
        store.commit?.();
      } }, icon('close', 14), 'Clear');
      const brushBox = h('div', { class: 'ed-pick' }, brushBtn, h('div', { class: 'segmented ed-pick-mode' }, brushModes),
        h('label', { class: 'ed-brush-row' }, h('span', null, 'Brush size'), brushSize), h('div', { class: 'ed-pick-row' }, clearBrush),
        h('p', { class: 'note' }, 'Drag on the picture to paint where the style shows. Erase, or hold Alt, takes it away.'));
      // Lights: placed on the picture, they brighten it there before the style reads it.
      const lightLabel = h('span', null, 'Add a light');
      const lightBtn = h('button', { type: 'button', class: 'btn ed-pick-btn', onclick: () => selectUi.set({ on: !(selectUi.on && selectUi.kind === 'light'), kind: 'light' }) }, icon('sun', 15), lightLabel);
      const clearLights = h('button', { type: 'button', class: 'btn small', onclick: () => {
        store.set('art.areaLights', '');
        store.commit?.();
      } }, icon('close', 14), 'Remove the lights');
      const lightBox = h('div', { class: 'ed-pick' }, lightBtn, h('div', { class: 'ed-pick-row' }, clearLights),
        h('p', { class: 'note' }, 'Click the picture to place a light, up to 4. The style reads the brighter picture, so letters and dots gather round each light.'));
      const showPick = () => {
        const selecting = selectUi.on && selectUi.kind === 'select';
        pickBtn.classList.toggle('active', selecting);
        pickLabel.textContent = selecting ? 'Done selecting' : 'Select on the picture';
        modeBtns.forEach((b) => b.classList.toggle('active', b.dataset.sm === selectUi.mode));
        // The brush.
        const painting = selectUi.on && selectUi.kind === 'paint';
        brushBtn.classList.toggle('active', painting);
        brushLabel.textContent = painting ? 'Done painting' : 'Paint on the picture';
        brushModes.forEach((b) => b.classList.toggle('active', b.dataset.bm === selectUi.mode));
        clearBrush.disabled = !A(store.state).areaPaint;
        // The lights.
        const lighting = selectUi.on && selectUi.kind === 'light';
        lightBtn.classList.toggle('active', lighting);
        const nl = lightPts(A(store.state)).length;
        lightLabel.textContent = lighting ? 'Done placing lights' : nl ? `Add a light (${nl} of 4)` : 'Add a light';
        clearLights.disabled = !nl;
        const n = parsePts(A(store.state).areaPts).length;
        undoPt.disabled = !n;
        clearPts.disabled = !n;
      };
      if (pickSub) selectUi.subs.delete(pickSub);
      pickSub = showPick;
      selectUi.subs.add(showPick);
      const onSeg = segmented(store, { path: 'art.area', label: 'On', options: AREAS.slice(0, 5), hint: 'All over the picture, on the subject or behind it (found by AI), on what you select, or where you paint' });
      const shapeSeg = segmented(store, { path: 'art.area', label: 'In a shape', options: AREAS.slice(5), hint: 'Only on one side of a line, in a circle or in a band' });
      onSeg.el.classList.add('ed-where-on');
      // By light: everywhere, or only where the picture is light (the look of light itself turning
      // into letters or dots while the rest of the photo stays), or only in its shadows.
      const lightBtns = [['all', 'Everything'], ['lights', 'Lights'], ['shadows', 'Shadows']].map(([v, label]) => h('button', { type: 'button', class: 'seg-btn', 'data-lv': v, onclick: () => {
        const a = A(store.state);
        if (v === 'all') store.setMany({ 'art.lights': 0, 'art.lightsFlip': false }, { path: 'art.lights' });
        else {
          const out = { 'art.lights': a.lights > 0 ? a.lights : 0.45, 'art.lightsFlip': v === 'shadows' };
          // Marks over the picture itself, not over paper: that is what makes this look.
          if (st.ui.includes('bg') && a.bg === 'paper') out['art.bg'] = 'picture';
          store.setMany(out, { path: 'art.lights' });
        }
        store.commit?.();
      } }, label));
      const lightSeg = { el: h('div', { class: 'ctl ctl-seg' }, h('label', { class: 'ctl-label', title: 'Show the style only on the bright parts of the picture, or only on the dark ones' }, 'By light'), h('div', { class: 'segmented' }, lightBtns)), sync: (x) => {
        const cur2 = A(x).lights > 0 ? (A(x).lightsFlip ? 'shadows' : 'lights') : 'all';
        lightBtns.forEach((b) => b.classList.toggle('active', b.dataset.lv === cur2));
      } };
      const s = section({ id: 'art-where', title: 'Where it shows', open: true, items: [
        onSeg,
        shapeSeg,
        lightSeg,
        S('lights', 'Brighter than', 0.05, 0.95, 0.01, { when: (x) => A(x).lights > 0, hint: 'How bright a part must be for the style to show there (darker than, for Shadows)' }),
        S('lightsSoft', 'Soft edge', 0, 1, 0.01, { when: (x) => A(x).lights > 0 }),
        custom(aiBox, { when: (x) => needsDepth(A(x)) || sel(x), sync: () => showAi?.() }),
        custom(pickBox, { when: sel, sync: showPick }),
        custom(brushBox, { when: (x) => A(x).area === 'paint', sync: showPick }),
        AS('areaCut', 'Depth cut', -0.45, 0.45, 0.01, { when: (x) => areaByDepth(A(x)), hint: 'Move the cut nearer (less is the subject) or farther (more is the subject)' }),
        AS('areaX', 'Across', 0, 1, 0.01, { when: shaped, hint: 'Where it is, from left to right' }),
        AS('areaY', 'Down', 0, 1, 0.01, { when: shaped, hint: 'Where it is, from top to bottom' }),
        AS('areaAngle', 'Angle', -180, 180, 1, { when: lined }),
        AS('areaSize', 'Size', 0, 1, 0.01, { when: (x) => A(x).area === 'circle' || A(x).area === 'band' }),
        AS('areaSoft', 'Soft edge', 0, 1, 0.01, { when: on }),
        toggle(store, { path: 'art.areaFlip', label: 'Flip', hint: 'The other side of the line, or outside the area', when: shaped }),
        S('rest', 'Darken the rest', 0, 1, 0.01, { when: (x) => on(x) || A(x).lights > 0, hint: 'Where the style doesn’t show, the picture goes darker, so the style stands out' }),
        S('restSoft', 'Blur the rest', 0, 1, 0.01, { when: (x) => on(x) || A(x).lights > 0, hint: 'Where the style doesn’t show, the picture goes out of focus, so the style is the only sharp thing' }),
        toggle(store, { path: 'art.areaFlip', label: 'Outside the selection', hint: 'The style on everything but what you picked', when: sel }),
        toggle(store, { path: 'art.areaFlip', label: 'Outside the painted part', hint: 'The style on everything but what you painted', when: (x) => A(x).area === 'paint' }),
      ] });
      list.push({ el: s.el });
      inside.push(...s.controls);
      // Depth: fog, the style fading with distance, and a sway as if the picture had depth.
      const ds = section({ id: 'art-depth', title: 'Depth', open: false, items: [
        note('The AI works out how near each part of your picture is (in your browser), then:'),
        AS('areaFall', 'Fade with distance', 0, 1, 0.01, { hint: 'The style is strongest on what is near, and fades on what is far' }),
        AS('areaFog', 'Fog', 0, 1, 0.01, { hint: 'What is far fades into a color' }),
        color(store, { path: 'art.areaFogColor', label: 'Fog color', when: (x) => A(x).areaFog > 0 }),
        AS('areaPara', 'Parallax', 0, 1, 0.01, { hint: 'Near things sway more than far ones, as if the picture had depth. It moves: switch to Motion and export a loop' }),
        note('Parallax moves: pick Motion at the top, and export “Loop (MP4)” to keep it.', { when: (x) => A(x).areaPara > 0 }),
      ] });
      list.push({ el: ds.el });
      inside.push(...ds.controls);
      // Lights.
      const ls = section({ id: 'art-lights', title: 'Lights', open: false, items: [
        custom(lightBox, { sync: showPick }),
        AS('areaLightSize', 'Size', 0, 1, 0.01, { when: (x) => lightPts(A(x)).length > 0 }),
        AS('areaLightAmount', 'Brightness', 0, 2, 0.01, { when: (x) => lightPts(A(x)).length > 0 }),
        color(store, { path: 'art.areaLightColor', label: 'Color', when: (x) => lightPts(A(x)).length > 0 }),
      ] });
      list.push({ el: ls.el });
      inside.push(...ls.controls);
    }
    // The photo's colors or the style's own; the style's inks, paper and palette only while they show.
    const kept = (x) => canKeep(st) && A(x).keep >= 0.999;
    if (canKeep(st)) list.unshift(S('keep', 'Original colors', 0, 1, 0.01, { def: () => (keepOn.styles && keepsColors(st) ? 1 : 0), hint: 'All the way up, the photo keeps its own colors and light. Turn it down for the style’s own inks and paper' }));
    const COLOR_ITEMS = ['colors', 'bg', 'palette', 'map', 'sat', 'ink', 'ink2', 'paper'];
    for (const item of st.ui) {
      for (const c of controlsFor(item, st)) {
        const own = c.when;
        list.push(COLOR_ITEMS.includes(item.k || item) ? { ...c, when: (x) => !kept(x) && (!own || own(x)) } : c);
      }
    }
    if (st.prog === 'glyph') {
      list.push(custom(h('div', { class: 'ed-art-text' },
        h('div', { class: 'subhead' }, 'As real text'),
        h('div', { class: 'ed-tools' },
          h('button', { type: 'button', class: 'btn small', title: 'Copy the characters, to paste anywhere', onclick: copyText }, icon('text', 15), 'Copy'),
          h('button', { type: 'button', class: 'btn small', title: 'Save a plain text file', onclick: saveText }, icon('save', 15), '.txt'),
          h('button', { type: 'button', class: 'btn small', title: 'Save a web page, with its colors', onclick: saveHtml }, icon('globe', 15), '.html')),
        h('p', { class: 'note' }, 'The same picture as characters you can paste into a message, a README or a web page.'))));
    }
    list.push(button('Remove the style', { iconName: 'close', onClick: () => store.update((s) => {
      s.art = withStyle(s.art, '');
    }, { path: 'art.style' }) }));
    // The controls inside a section are kept in step like the rest.
    const all = [...list, ...inside];
    tune = {
      sync(s) {
        for (const c of all) {
          const show = !c.when || c.when(s);
          c.el.hidden = !show;
          if (show) c.sync?.(s);
        }
      },
    };
    tuneHost.replaceChildren(head, ...list.map((c) => c.el));
  }

  // ------------------------------------------------------------------------------------- finish
  const F = (k, label, min, max, step = 0.01, extra = {}) => slider(store, { path: `art.${k}`, label, min, max, step, def: artDefaults()[k], ...extra });
  const fsec = (id, title, items, open = false) => section({ id: `art-fx-${id}`, title, items, open });
  const finishSecs = [
    fsec('light', 'Light', [
      F('fxStreak', 'Light streaks', 0, 1, 0.01, { hint: 'The lights of the picture smear one way, like a long exposure' }),
      F('fxStreakLen', 'Streak length', 0, 1, 0.01, { when: (s) => A(s).fxStreak > 0 }),
      F('fxStreakAngle', 'Streak angle', -180, 180, 1, { when: (s) => A(s).fxStreak > 0 }),
      F('fxStreakColor', 'Streak colors', 0, 1, 0.01, { when: (s) => A(s).fxStreak > 0, hint: 'The colors of the streaks pulled a little apart' }),
      F('fxBloom', 'Bloom', -1, 1, 0.01, { hint: 'Right: bright parts glow into the rest. Left: bright parts toned down' }),
      F('fxBloomSize', 'Bloom size', 0, 1, 0.01, { when: (s) => A(s).fxBloom > 0 }),
      F('fxGlow', 'Soft glow', -1, 1, 0.01, { hint: 'Right: a dreamy haze over everything. Left: crisper, with more punch in the details' }),
      F('fxSharpen', 'Sharpen', -1, 1, 0.01, { hint: 'Right: sharper. Left: softer' }),
      F('fxBlur', 'Blur', -1, 1, 0.01, { hint: 'Right: blurred. Left: sharper' }),
      F('fxVignette', 'Corners', -1, 1, 0.01, { hint: 'Right: dark corners. Left: light corners' }),
    ], true),
    fsec('screen', 'Screen', [
      F('fxScan', 'Scan lines', 0, 1, 0.01, { hint: 'The lines of an old picture tube' }),
      F('fxScanSize', 'Line size', 0, 1, 0.01, { when: (s) => A(s).fxScan > 0 }),
      F('fxCurve', 'Curved glass', -1, 1, 0.01, { hint: 'Right: bent like the front of an old TV. Left: bulging out, like a fisheye' }),
      F('fxMask', 'Color mask', 0, 1, 0.01, { hint: 'The red, green and blue stripes of a tube' }),
      F('fxDots', 'Dot grid', 0, 1),
      F('fxInterlace', 'Interlace', 0, 1),
      F('fxHalftone', 'Print dots', 0, 1),
      F('fxPixel', 'Pixelate', 0, 1),
    ]),
    fsec('signal', 'Signal', [
      F('fxChroma', 'Color fringe', -1, 1, 0.01, { hint: 'Red and blue edges, stronger toward the corners (left: the other way round)' }),
      F('fxSplit', 'RGB split', -1, 1, 0.01, { hint: 'The colors pulled apart sideways (left: the other way)' }),
      F('fxGlitch', 'Glitch', 0, 1, 0.01, { hint: 'Bands that jump sideways (it moves in a video)' }),
      F('fxJitter', 'Jitter', 0, 1),
      F('fxRoll', 'Rolling band', 0, 1),
      F('fxFlicker', 'Flicker', 0, 1),
    ]),
    fsec('texture', 'Texture', [
      F('fxGrain', 'Grain', 0, 1),
      F('fxNoise', 'Static', 0, 1),
      F('fxDust', 'Dust and scratches', 0, 1),
      F('fxDiffuse', 'Diffuse', 0, 1, 0.01, { hint: 'Pixels scattered a little, like ground glass' }),
      F('fxFragment', 'Fragment', 0, 1, 0.01, { hint: 'Four copies of the picture, a little apart' }),
      F('fxThreshold', 'Threshold', 0, 0.95, 0.01, { hint: 'Black or white, nothing between (0: off)' }),
      F('fxFrame', 'White border', 0, 1),
    ]),
    fsec('color', 'Color', [
      F('fxBright', 'Brightness', -1, 1),
      F('fxContrast', 'Contrast', -1, 1),
      F('fxSat', 'Saturation', 0, 2, 0.01, { center: 1 }),
      F('fxHue', 'Hue', -180, 180, 1, { unit: '°' }),
      F('fxTint', 'Tint', 0, 1),
      color(store, { path: 'art.fxTintColor', label: 'Tint color', when: (s) => A(s).fxTint > 0 }),
      F('fxPoster', 'Posterize', 0, 1),
      toggle(store, { path: 'art.fxInvert', label: 'Invert' }),
      segmented(store, { path: 'art.fxMirror', label: 'Mirror', options: [{ value: 'none', label: 'Off' }, { value: 'h', label: 'Across' }, { value: 'v', label: 'Down' }, { value: 'quad', label: 'Both' }] }),
    ]),
  ];
  const finishCtl = finishSecs.flatMap((s) => s.controls);
  const finishReset = button('Reset the finish', { iconName: 'reset', onClick: () => store.setMany(Object.fromEntries(FX_KEYS.map((k) => [`art.${k}`, artDefaults()[k]])), { path: 'art.fx' }) });
  const finishPane = h('div', { class: 'ed-art-finish' },
    h('p', { class: 'note' }, 'What goes over the picture last: on top of any style, or on its own.'),
    finishSecs.map((s) => s.el), finishReset.el);

  // --------------------------------------------------------------------------------------- tabs
  // Wide screens: Styles and Presets on the left, Tune and Finish in the panel on the right, so
  // a style and its settings are in view together. Narrow ones: four tabs in one sheet.
  const TABS = [{ id: 'styles', label: 'Styles' }, { id: 'presets', label: 'Presets' }, { id: 'tune', label: 'Tune' }, { id: 'finish', label: 'Finish' }];
  let tab = TABS.some((t) => t.id === read(TAB_KEY)) ? read(TAB_KEY) : 'styles';
  let rtab = 'tune';
  let two = false;
  const tabBtns = TABS.map((t) => h('button', { type: 'button', class: 'seg-btn', 'data-t': t.id, onclick: () => setTab(t.id) }, t.label));
  const empty = h('p', { class: 'note ed-art-nomedia' }, 'Open a photo or a video to see every style on it.');
  const root = h('div', { class: 'ed-art' }, h('div', { class: 'segmented ed-art-tabs' }, tabBtns), empty, stylesPane.el, presetsPane.el, tuneHost, finishPane);
  const rBtns = [['tune', 'Tune'], ['finish', 'Finish']].map(([id, label]) => h('button', { type: 'button', class: 'seg-btn', 'data-t': id, onclick: () => setRight(id) }, label));
  const rBody = h('div', { class: 'ed-art-rbody' });
  const rightEl = h('div', { class: 'ed-art ed-art-right' }, h('div', { class: 'segmented ed-art-tabs' }, rBtns), rBody);
  rightHost?.append(rightEl);
  const wide = window.matchMedia('(min-width: 1181px)');
  function show() {
    tabBtns.forEach((b) => b.classList.toggle('active', b.dataset.t === tab));
    rBtns.forEach((b) => b.classList.toggle('active', b.dataset.t === rtab));
    stylesPane.el.hidden = tab !== 'styles';
    presetsPane.el.hidden = tab !== 'presets';
    tuneHost.hidden = two ? rtab !== 'tune' : tab !== 'tune';
    finishPane.hidden = two ? rtab !== 'finish' : tab !== 'finish';
  }
  function place() {
    two = !!rightHost && wide.matches;
    if (two) {
      rBody.append(tuneHost, finishPane);
      if (tab === 'tune' || tab === 'finish') {
        rtab = tab;
        tab = 'styles';
      }
    } else root.append(tuneHost, finishPane);
    tabBtns[2].hidden = two;
    tabBtns[3].hidden = two;
    document.body.classList.toggle('art-two', two);
    show();
    sync(store.state);
  }
  wide.addEventListener('change', place);
  function setTab(id) {
    // "Choose a style" (from Tune) with both panels up: the styles are already there.
    if (two && (id === 'tune' || id === 'finish')) return setRight(id);
    tab = id;
    write(TAB_KEY, id);
    show();
    sync(store.state);
  }
  function setRight(id) {
    rtab = id;
    show();
    sync(store.state);
  }

  function sync(s) {
    const a = A(s);
    empty.hidden = !!media();
    tabBtns[2].classList.toggle('dot', !!a.style);
    tabBtns[3].classList.toggle('dot', fxOn(a));
    rBtns[1].classList.toggle('dot', fxOn(a));
    markTiles(s);
    const st = styleById(a.style);
    if (tuneFor !== (st ? st.id : '')) {
      tuneFor = st ? st.id : '';
      buildTune(st);
    }
    if (two ? rtab === 'tune' : tab === 'tune') tune?.sync(s);
    if (two ? rtab === 'finish' : tab === 'finish') {
      for (const c of finishCtl) {
        const show = !c.when || c.when(s);
        c.el.hidden = !show;
        if (show) c.sync?.(s);
      }
    }
    snapLater(s);
  }

  filter();
  place();

  return {
    items: [custom(root, { sync })],
    shown(on) {
      visible = on;
      if (on) {
        if (!thumbs.snap || baseKey(store.state) !== thumbs.base) refreshSnap();
        else for (const t of byEl.values()) if (!io || t.seen) enqueue(t);
      }
    },
    mediaChanged() {
      thumbs.snap = null;
      thumbs.base = '';
      for (const t of byEl.values()) t.painted = '';
      if (visible) refreshSnap();
      sync(store.state);
    },
    reset: onReset,
    presetName: () => presetById(store.state.art.preset)?.name || '',
  };
}
