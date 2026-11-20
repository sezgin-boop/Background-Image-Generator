// Layouts: the inspector. Everything about what is selected (text, a photo, a shape or an icon),
// its place and size, alignment and order; with nothing selected, the page and its format.

import { h, icon, toast } from '../ui/dom.js';
import { getPath, setPath } from '../state.js';
import { SCENE_PRESETS } from '../presets.js';
import { FONTS, loadFont } from '../layers.js';
import { staticThumb } from '../preset-thumbs.js';
import { slider, select, segmented, toggle, color, textField, choices } from '../ui/controls.js';
import { fitText, GLYPHS, sideColor, photoImage } from './draw.js';
import { fontPicker, nearestWeight } from './font-picker.js';
import { COLLAGE_LOOK, LOOK_RANGES } from './collages.js';
import { specOf, controlsOf, withCount, withEdge, variationsOf, specName, EDGE_OPTIONS, SHAPE_OPTIONS } from './collage-kit.js';
import { layoutCells, cellCount, cellSizing, makeCut, shapeRing } from './collage-geo.js';
import { clipOf, clipRange, clock, showAt, isVideo, VIDEO_LIMITS } from './media.js';
import { formatById, pageBg, plainColor, plainThumb, SOLID_SHAPES } from './doc.js';
import { IN_EFFECTS, OUT_EFFECTS, LOOP_EFFECTS, TEXT_ONLY, animOf } from './anim.js';
import { createPropKeys, propsAt } from './prop-keys.js';

const TEXT_FIT = new Set(['text', 'font', 'weight', 'italic', 'size', 'spacing', 'lineHeight', 'upper', 'bgMode', 'bgPad', 'hug']);
const WEIGHTS = [[300, 'Light'], [400, 'Regular'], [500, 'Medium'], [600, 'Semibold'], [700, 'Bold'], [800, 'Extra bold'], [900, 'Black']];
const WEIGHT_NAMES = { 100: 'Thin', 200: 'Extra light', ...Object.fromEntries(WEIGHTS) };

export function createInspector({ host, store, actions, board, getBrand, onFormat, onBackground, onReplacePhoto, onCollages, onAddPhotos, animation }) {
  const title = h('h2', { class: 'lp-insp-title' });
  const quick = h('div', { class: 'lp-quick' });
  const body = h('div', { class: 'lp-insp-body' });
  // On phones the settings are tabs (Font, Color, Outline…), one group at a time, like a photo app.
  const ctx = h('div', { class: 'lp-ctx', role: 'tablist', hidden: true });
  host.append(h('header', { class: 'lp-insp-head' }, title, quick), ctx, body);

  // A store-like view of the selection, so the studio's controls can edit elements.
  const tokens = () => ({ brand: getBrand(), page: store.page + 1, pages: store.doc.pages.length });
  const elStore = {
    get state() {
      // Its animation filled in with the defaults, so the animation controls read it too.
      const el = store.selected()[0];
      if (!el) return {};
      // With the timeline open, keyframed settings show what they are at its playhead.
      const over = animation?.isOpen?.() && el.anim?.props ? propsAt(el, animation.time()) : null;
      const v = { ...el, ...(over || {}), anim: animOf(el) };
      // 3D letters' sides follow the text color until they get their own.
      if (el.type === 'text' && !el.depthColor) v.depthColor = sideColor(el.color);
      return v;
    },
    view() {
      return this.state;
    },
    set(path, value, { commit = true } = {}) {
      const els = store.selected();
      if (!els.length) return;
      store.update(() => {
        for (const el of els) {
          if (getPath(el, path) === undefined) continue;
          // A setting with keyframes: the change is a keyframe at the playhead.
          if (elStore.keys.keyEdit(el, path, value)) continue;
          setPath(el, path, value);
          if (path === 'color' || path === 'fill') el.auto = '';
          if (path === 'bg') el.autoBg = '';
          if (path === 'strokeColor') el.autoStroke = '';
          if (path === 'outlineColor') el.autoOutline = '';
          if (path === 'mono') el.autoMono = false;
          if (el.type === 'text' && TEXT_FIT.has(path)) {
            if (path === 'font' || path === 'weight' || path === 'italic') loadFont(el.font, el.weight, el.italic);
            fitText(el, tokens());
          }
        }
      }, { commit: false });
      if (commit) store.scheduleCommit();
    },
    update(fn, { commit = true } = {}) {
      store.update(() => store.selected().forEach(fn), { commit: false });
      if (commit) store.scheduleCommit();
    },
    commit() {
      store.commit();
    },
    keys: null,
  };
  // The ◆ next to a setting: keyframes for it at the timeline's playhead.
  elStore.keys = createPropKeys({
    selected: () => store.selected(),
    time: () => animation?.time() ?? 0,
    update: (fn) => store.update(() => store.selected().forEach(fn), { commit: false }),
    commit: () => store.commit(),
    openTimeline: () => animation?.open(),
  });

  // ---------------------------------------------------------------- small parts

  function numbers(fields) {
    const inputs = fields.map(([key, label, opts = {}]) => {
      const inp = h('input', { type: 'text', inputmode: 'decimal', class: 'lp-num', 'aria-label': label, spellcheck: 'false' });
      const apply = () => {
        const v = parseFloat(inp.value);
        if (!Number.isFinite(v)) return sync();
        const els = store.selected();
        store.update(() => {
          for (const el of els) {
            if (key === 'w' && el.type === 'text') {
              el.w = Math.max(8, v);
              fitText(el, tokens());
            } else if ((key === 'w' || key === 'h') && opts.lock && el.type !== 'shape') {
              const k = v / Math.max(1, el[key]);
              el.w = Math.max(4, el.w * k);
              el.h = Math.max(4, el.h * k);
            } else el[key] = key === 'rot' ? ((v + 540) % 360) - 180 : key === 'w' || key === 'h' ? Math.max(1, v) : v;
          }
        });
        store.commit();
      };
      inp.addEventListener('change', apply);
      inp.addEventListener('keydown', (e) => {
        if (e.key === 'Enter') {
          apply();
          inp.blur();
        }
        if (e.key === 'ArrowUp' || e.key === 'ArrowDown') {
          e.preventDefault();
          const v = (parseFloat(inp.value) || 0) + (e.key === 'ArrowUp' ? 1 : -1) * (e.shiftKey ? 10 : 1);
          inp.value = String(Math.round(v));
          apply();
        }
      });
      const wrap = h('label', { class: 'lp-numf' }, h('span', null, label), inp);
      return { key, inp, wrap, opts };
    });
    const el = h('div', { class: 'lp-nums' }, inputs.map((x) => x.wrap));
    function sync() {
      const s = store.selected()[0];
      if (!s) return;
      for (const x of inputs) {
        if (document.activeElement === x.inp) continue;
        // Runs every frame while the timeline plays: change only what differs.
        const v = x.key === 'rot' ? String(Math.round(s.rot || 0)) : String(Math.round(s[x.key] * 10) / 10);
        if (x.inp.value !== v) x.inp.value = v;
        const off = x.key === 'h' && s.type === 'text';
        if (x.inp.disabled !== off) x.inp.disabled = off;
      }
    }
    return { el, sync };
  }

  function iconRow(items) {
    return h('div', { class: 'lp-iconrow' }, items.map(([ic, tip, fn]) => h('button', { type: 'button', class: 'icon-btn', title: tip, 'aria-label': tip, onclick: fn }, icon(ic, 16))));
  }

  /** Your brand's colors, then the background's (and white, black and the accent), one click each. */
  function swatches(path) {
    const row = h('div', { class: 'lp-swatches' });
    return {
      el: row,
      sync() {
        const d = store.doc;
        const bg = pageBg(d, d.pages[store.page]);
        const T = actions.themeFor(store.page);
        const mine = getBrand()?.colors || [];
        const list = [...new Set([...mine, '#ffffff', '#15151a', T.accent, ...bg.gradient.stops.map((s) => s.color.toLowerCase())])].slice(0, 9 + mine.length);
        const key = list.join();
        if (row.dataset.key === key) return;
        row.dataset.key = key;
        row.replaceChildren(...list.map((c) => h('button', { type: 'button', class: `lp-sw${mine.includes(c) ? ' brand' : ''}`, title: mine.includes(c) ? `${c} · your brand` : c, style: { background: c }, onclick: () => {
          elStore.set(path, c);
          store.commit();
        } })));
      },
    };
  }

  // The collage look of the page you are on, as a store the sliders can edit.
  const lookStore = {
    get state() {
      const t = actions.collageOf(store.doc, store.page);
      return { ...COLLAGE_LOOK, ...(t?.look || {}), ...(store.doc.pages[store.page]?.collage || {}) };
    },
    view() {
      return this.state;
    },
    set(path, value, { commit = true } = {}) {
      actions.setCollage({ [path]: value }, { live: !commit });
      // Live changes don't refresh the inspector: keep the sliders' fill and numbers in step.
      syncCollageBoxes();
    },
    commit() {
      store.commit();
      store.emit('collage');
      syncCollageBoxes();
    },
    keys: null,
  };
  const syncCollageBoxes = () => [pageCollage, photoCollage].forEach((b) => b && !b.el.hidden && b.sync());
  const LOOK_LABELS = { gap: ['Spacing', 'Room between the photos'], radius: ['Corners', 'How round the photos’ corners are'], pad: ['Margin', 'Room around the whole collage'] };

  // The layout of a library collage (how many photos, the edges, the shape…), as a store the
  // controls can edit: each change lays the frames out again and keeps the photos.
  const kitOf = () => {
    const t = actions.collageOf(store.doc, store.page);
    return t?.kit ? t : null;
  };
  const specStore = {
    get state() {
      const t = kitOf();
      return t ? specOf(t, { collage: store.doc.pages[store.page]?.collage }) : {};
    },
    view() {
      return this.state;
    },
    set(path, value, { commit = true } = {}) {
      if (!kitOf()) return;
      actions.setCollageLayout({ ...this.state, [path]: value }, { live: !commit });
      syncCollageBoxes();
    },
    commit() {
      store.commit();
      store.emit('collage');
      syncCollageBoxes();
    },
    keys: null,
  };
  const setSpec = (spec) => {
    actions.setCollageLayout(spec);
    syncCollageBoxes();
  };

  // The selected photo's own width and height in a library collage (rows, columns, strips and
  // grids): it takes room from the photos beside it, or gives it back.
  const FRAME_ROLE = /^photo(\d*)$/;
  const cellIndex = () => {
    const el = store.selected()[0];
    const m = el?.type === 'photo' && store.sel.length === 1 && el.role?.match(FRAME_ROLE);
    return m && kitOf() ? Number(m[1] || 1) - 1 : -1;
  };
  const groupMean = (arr, grp) => (grp ? grp.reduce((a, j) => a + (arr?.[j] ?? 1), 0) / grp.length : 1);
  const cellStore = {
    get state() {
      const sp = specStore.state;
      const z = cellSizing(sp, cellIndex());
      return { cw: groupMean(sp.cw, z.w), ch: groupMean(sp.ch, z.h) };
    },
    view() {
      return this.state;
    },
    set(path, value, { commit = true } = {}) {
      const sp = specStore.state;
      const z = cellSizing(sp, cellIndex());
      const grp = path === 'cw' ? z.w : z.h;
      if (!grp) return;
      const n = cellCount(sp);
      const arr = Array.from({ length: n }, (_, j) => sp[path]?.[j] ?? 1);
      for (const j of grp) arr[j] = Math.round(value * 100) / 100;
      actions.setCollageLayout({ ...sp, [path]: arr.every((v) => v === 1) ? undefined : arr }, { live: !commit });
      syncCollageBoxes();
    },
    commit() {
      specStore.commit();
    },
    keys: null,
  };
  const AMT_LABELS = { slant: 'Slant', wave: 'Wave height', zigzag: 'Tooth size', chevron: 'Point', arc: 'Curve' };

  /** A small drawing of a layout on the page's shape: its frames in light gray. */
  function drawLayout(canvas, spec, W, H) {
    const s = Math.min(2, window.devicePixelRatio || 1);
    const tw = canvas.clientWidth || 64;
    const th = Math.round((tw * H) / W);
    canvas.width = Math.round(tw * s);
    canvas.height = Math.round(th * s);
    canvas.style.height = `${th}px`;
    const ctx = canvas.getContext('2d');
    ctx.scale(s, s);
    const cells = layoutCells(spec, { x: 0, y: 0, w: tw, h: th }, { gap: Math.max(2, tw * 0.035) });
    ctx.fillStyle = 'rgba(232, 232, 240, 0.86)';
    for (const c of cells) {
      ctx.beginPath();
      if (c.rect) ctx.rect(c.x, c.y, c.w, c.h);
      else {
        for (const ring of [c.pts, ...(c.holes || [])]) {
          ring.forEach(([x, y], i) => (i ? ctx.lineTo(c.x + x * c.w, c.y + y * c.h) : ctx.moveTo(c.x + x * c.w, c.y + y * c.h)));
          ctx.closePath();
        }
      }
      ctx.fill('evenodd');
    }
  }

  // Little drawings for the edge and shape pickers, made with the collages' own geometry.
  const svgPath = (pts, close) => `M${pts.map(([x, y]) => `${x.toFixed(1)},${y.toFixed(1)}`).join('L')}${close ? 'Z' : ''}`;
  const svgIcon = (d, fill) => {
    const svg = document.createElementNS('http://www.w3.org/2000/svg', 'svg');
    svg.setAttribute('viewBox', '0 0 28 18');
    svg.setAttribute('width', '28');
    svg.setAttribute('height', '18');
    svg.innerHTML = `<path d="${d}" fill="${fill ? 'currentColor' : 'none'}" stroke="currentColor" stroke-width="${fill ? 0 : 1.8}" stroke-linecap="round" stroke-linejoin="round"/>`;
    return svg;
  };
  const edgeIcon = (edge) => {
    const cut = makeCut(edge, 9, edge === 'slant' ? 10 : 9, [2, 26], edge === 'zigzag' ? 3 : 1);
    const us = [2, ...cut.us.filter((u) => u > 2 && u < 26), 26];
    return svgIcon(svgPath(us.map((u) => [u, cut.f(u)])), false);
  };
  const shapeIcon = (shape) => svgIcon(svgPath(shapeRing(shape, [14, 9], 16), true), true);

  /** A page made from a collage: its layout, spacing, corners and margin, variations of it, and ways to fill and change it. */
  function collageBox() {
    const name = h('b');
    const sliders = Object.entries(LOOK_LABELS).map(([key, [label, hint]]) => ({
      key,
      ctl: slider(lookStore, { path: key, label, hint, min: LOOK_RANGES[key][0], max: LOOK_RANGES[key][1], step: 1, unit: 'px' }),
    }));
    const btn = (ic, label, title, fn) => h('button', { type: 'button', class: 'btn small', title, onclick: fn }, icon(ic, 14), label);

    // How many photos.
    const countN = h('b', { class: 'lp-count-n' });
    const step = (d) => {
      const spec = specStore.state;
      setSpec(withCount(spec, cellCount(spec) + d));
    };
    const minus = h('button', { type: 'button', class: 'icon-btn small', title: 'One photo fewer', 'aria-label': 'One photo fewer', onclick: () => step(-1) }, '−');
    const plus = h('button', { type: 'button', class: 'icon-btn small', title: 'One photo more', 'aria-label': 'One photo more', onclick: () => step(1) }, icon('plus', 14));
    const countRow = h('div', { class: 'ctl lp-count' }, h('span', { class: 'ctl-label' }, 'Photos'), h('div', { class: 'lp-count-step' }, minus, countN, plus));
    // The edges between the photos.
    const pickBtn = (v, label, glyph, fn) => h('button', { type: 'button', class: 'choice-btn', 'data-v': v, title: label, onclick: fn }, h('span', { class: 'choice-glyph' }, glyph), h('span', { class: 'choice-label' }, label));
    const edgeBtns = EDGE_OPTIONS.map(([v, label]) => pickBtn(v, label, edgeIcon(v), () => setSpec(withEdge(specStore.state, v))));
    const edgeRow = h('div', { class: 'ctl ctl-seg' }, h('label', { class: 'ctl-label' }, 'Edges'), h('div', { class: 'choice-grid lp-pick-3' }, edgeBtns));
    const amt = slider(specStore, { path: 'amt', label: 'Bend', min: 0.02, max: 1.2, step: 0.01 });
    const waves = slider(specStore, { path: 'waves', label: 'Waves', min: 0.5, max: 6, step: 0.5 });
    const teeth = slider(specStore, { path: 'waves', label: 'Teeth', min: 1, max: 10, step: 1, integer: true });
    // The shape in the middle.
    const shapeBtns = SHAPE_OPTIONS.map(([v, label]) => pickBtn(v, label, shapeIcon(v), () => specStore.set('shape', v)));
    const shapeRow = h('div', { class: 'ctl ctl-seg' }, h('label', { class: 'ctl-label' }, 'Shape'), h('div', { class: 'choice-grid lp-pick-5' }, shapeBtns));
    const size = slider(specStore, { path: 'size', label: 'Shape size', min: 0.2, max: 0.9, step: 0.01 });
    const bal = slider(specStore, { path: 'bal', label: 'Balance', min: 0.2, max: 0.8, step: 0.01, hint: 'How much room the first part takes' });
    const cx = slider(specStore, { path: 'cx', label: 'Middle across', min: 0.15, max: 0.85, step: 0.01 });
    const cy = slider(specStore, { path: 'cy', label: 'Middle down', min: 0.15, max: 0.85, step: 0.01 });
    const rot = slider(specStore, { path: 'rot', label: 'Turn the lines', min: -180, max: 180, step: 1, unit: '°' });
    // Mirrored, flipped, turned.
    const flipBtn = (key, ic, label, title) => h('button', { type: 'button', class: 'btn small', 'data-k': key, title, onclick: () => specStore.set(key, !specStore.state[key]) }, icon(ic, 14), label);
    const flips = [flipBtn('mx', 'reverse', 'Mirror', 'Mirror it left to right'), flipBtn('my', 'swap', 'Flip', 'Flip it top to bottom'), flipBtn('turn', 'reset', 'Turn', 'Rows become columns')];
    const flipRow = h('div', { class: 'lp-collage-btns lp-flips' }, ...flips);
    // Variations of this collage.
    const varGrid = h('div', { class: 'lp-vars' });
    let varKey = '';
    const varsHead = h('div', { class: 'subhead lp-vars-head' }, 'Variations');
    // This photo's size in the collage.
    const times = (v) => `${Number(v).toFixed(2)}`;
    const cellW = slider(cellStore, { path: 'cw', label: 'Photo width', min: 0.4, max: 3, step: 0.05, unit: '×', format: times, def: 1, hint: 'This photo wider or narrower: the photos beside it make room' });
    const cellH = slider(cellStore, { path: 'ch', label: 'Photo height', min: 0.4, max: 3, step: 0.05, unit: '×', format: times, def: 1, hint: 'This photo taller or shorter: the photos above or below it make room' });
    const evenBtn = h('button', { type: 'button', class: 'btn small', title: 'Every photo back to its usual size', onclick: () => setSpec({ ...specStore.state, cw: undefined, ch: undefined }) }, icon('reset', 14), 'Even sizes');
    const cellHead = h('div', { class: 'subhead' }, 'This photo');
    const cellEls = [cellHead, cellW.el, cellH.el, h('div', { class: 'lp-collage-btns' }, evenBtn)];
    const kitEls = [countRow, varsHead, varGrid, ...cellEls, edgeRow, amt.el, waves.el, teeth.el, shapeRow, size.el, bal.el, flipRow, cx.el, cy.el, rot.el];

    // The variations come first: picking one is the quickest way to a different look.
    const el = h('div', { class: 'lp-collage' },
      h('div', { class: 'lp-collage-head' }, icon('grid', 15), name),
      ...kitEls,
      ...sliders.map((s) => s.ctl.el),
      h('div', { class: 'lp-collage-btns' },
        btn('upload', 'Add photos', 'Add several photos: they fill the frames in order', () => onAddPhotos?.()),
        btn('dice', 'Shuffle', 'Move the photos around the frames', () => actions.shufflePhotos()),
        btn('layout', 'Other layouts', 'Collages for the same photos', () => onCollages?.())),
      h('p', { class: 'note' }, 'Drag a photo onto another to swap them.'));

    function syncVariations(spec) {
      const d = store.doc;
      const key = JSON.stringify([spec, d.w, d.h]);
      if (key === varKey) return;
      varKey = key;
      const cur = JSON.stringify(spec);
      const tiles = variationsOf(spec, { max: 12 }).map((v) => {
        const c = h('canvas', { class: 'lp-var-c' });
        const b = h('button', { type: 'button', class: `lp-var${JSON.stringify(v.spec) === cur ? ' active' : ''}`, title: `${v.label} · ${cellCount(v.spec)} photos`, onclick: () => setSpec(v.spec) }, c);
        return { b, c, spec: v.spec };
      });
      varGrid.replaceChildren(...tiles.map((x) => x.b));
      // Drawn once they are laid out (their width decides the drawing's size).
      requestAnimationFrame(() => tiles.forEach((x) => drawLayout(x.c, x.spec, d.w, d.h)));
    }

    return {
      el,
      sync() {
        const t = actions.collageOf(store.doc, store.page);
        el.hidden = !t;
        if (el.parentElement) el.parentElement.hidden = !t;
        if (!t) return;
        const kit = !!t.kit;
        const spec = kit ? specStore.state : null;
        name.textContent = `Collage · ${kit ? specName(t, spec) : t.name}`;
        for (const k of kitEls) k.hidden = !kit;
        if (kit) {
          const c = controlsOf(spec);
          const edge = spec.edge || 'straight';
          const n = cellCount(spec);
          countRow.hidden = !c.count;
          countN.textContent = `${n}`;
          minus.disabled = n <= (spec.fam === 'center' ? 1 : 2);
          plus.disabled = n >= (spec.fam === 'strips' || spec.fam === 'burst' ? 12 : spec.fam === 'center' ? 9 : 16);
          edgeRow.hidden = !c.edges;
          edgeBtns.forEach((b) => b.classList.toggle('active', b.dataset.v === edge));
          amt.el.hidden = !c.edges || edge === 'straight';
          amt.el.querySelector('.ctl-label').textContent = AMT_LABELS[edge] || 'Bend';
          waves.el.hidden = !c.edges || edge !== 'wave';
          teeth.el.hidden = !c.edges || edge !== 'zigzag';
          shapeRow.hidden = !c.shape;
          shapeBtns.forEach((b) => b.classList.toggle('active', b.dataset.v === spec.shape));
          size.el.hidden = !c.size;
          bal.el.hidden = !c.balance;
          cx.el.hidden = !c.middle;
          cy.el.hidden = !c.middle;
          rot.el.hidden = !c.middle;
          flips.forEach((b) => b.classList.toggle('active', !!spec[b.dataset.k]));
          // The selected photo's width and height, where its layout lets them change.
          const ci = cellIndex();
          const z = ci >= 0 ? cellSizing(spec, ci) : { w: null, h: null };
          cellW.el.hidden = !z.w;
          cellH.el.hidden = !z.h;
          cellHead.hidden = !z.w && !z.h;
          evenBtn.parentElement.hidden = cellHead.hidden || !(spec.cw || spec.ch);
          if (!cellHead.hidden) {
            const cs = cellStore.state;
            if (z.w) cellW.sync(cs);
            if (z.h) cellH.sync(cs);
          }
          const full = { ...spec, amt: spec.amt ?? 0.12, waves: spec.waves ?? (edge === 'zigzag' ? 3 : 1), size: spec.size ?? 0.5, bal: spec.bal ?? 0.5, cx: spec.cx ?? 0.5, cy: spec.cy ?? 0.5, rot: spec.rot ?? -90 };
          for (const ctl of [amt, waves, teeth, size, bal, cx, cy, rot]) if (!ctl.el.hidden) ctl.sync(full);
          syncVariations(spec);
        }
        const adjust = t.adjust ?? ['gap', 'radius', 'pad'];
        const st = lookStore.state;
        for (const s of sliders) {
          s.ctl.el.hidden = !adjust.includes(s.key);
          if (!s.ctl.el.hidden) s.ctl.sync(st);
        }
      },
    };
  }

  // A day on a booking page (Now booking): open or booked, with one switch. Any part of the day
  // (its tile, its name or its date) shows it.
  const DAY = /^(day-bg|day|date)(\d+)$/;
  function dayOf() {
    const el = store.sel.length === 1 ? store.selected()[0] : null;
    const m = el?.role?.match(DAY);
    const page = store.doc.pages[store.page];
    const tile = m && page?.elements.find((e) => e.role === `day-bg${m[2]}`);
    return tile ? { n: m[2], tile, name: page.elements.find((e) => e.role === `day${m[2]}`)?.text || '', date: page.elements.find((e) => e.role === `date${m[2]}`)?.text || '' } : null;
  }
  const dayIn = h('input', { type: 'checkbox' });
  dayIn.addEventListener('change', () => {
    const d = dayOf();
    if (d) actions.setDayOpen(d.n, dayIn.checked);
  });
  const dayName = h('b');
  const dayBox = {
    el: h('div', { class: 'lp-collage lp-day' },
      h('div', { class: 'lp-collage-head' }, icon('calendar', 15), dayName),
      h('label', { class: 'lp-switch' }, dayIn, h('span', { class: 'lp-switch-ui' }), h('span', null, h('b', null, 'Open for booking'), h('small', null, 'Open days are filled with your accent color; booked days are faded. Click the date to change it.')))),
    sync() {
      const d = dayOf();
      dayBox.el.hidden = !d;
      if (dayBox.el.parentElement) dayBox.el.parentElement.hidden = !d;
      if (!d) return;
      dayName.textContent = `${d.name} ${d.date}`.trim() || 'Day';
      dayIn.checked = d.tile.fill !== 'none';
    },
  };

  // Animation: how it comes in, goes out, moves while the page plays, and its keyframes.
  const animCtls = [];
  const animSet = {
    get state() {
      return elStore.state;
    },
    view() {
      return this.state;
    },
    set(path, value, { commit = true } = {}) {
      actions.setAnim({ [path.replace(/^anim\./, '')]: value }, { live: !commit });
      if (!commit) board.redraw();
      // Live changes don't refresh the inspector: keep these controls in step.
      const st = elStore.state;
      for (const c of animCtls) if (!c.el.hidden) c.sync(st);
    },
    commit() {
      store.commit();
    },
    keys: null,
  };
  function animGroup(isText) {
    const ins = IN_EFFECTS.filter(([id]) => isText || !TEXT_ONLY.has(id)).map(([value, label]) => ({ value, label }));
    const opts = (list) => list.map(([value, label]) => ({ value, label }));
    const secs = (v) => `${Number(v).toFixed(2)} s`;
    const keyInfo = h('span', { class: 'lp-keys-n' });
    const addKey = h('button', { type: 'button', class: 'btn small', onclick: () => {
      actions.addKeyframe(animation?.time() ?? 0);
      animation?.open();
    } }, h('span', { class: 'lp-diamond' }), 'Add keyframe');
    const clearKeys = h('button', { type: 'button', class: 'icon-btn', title: 'Remove its keyframes', 'aria-label': 'Remove its keyframes', onclick: () => {
      const el = store.selected()[0];
      if (el) actions.removeKeyframe(el.id, -1);
    } }, icon('trash', 14));
    const tlBtn = h('button', { type: 'button', class: 'btn small', onclick: () => animation?.open() }, icon('motion', 14), 'Timeline');
    const keysBox = {
      el: h('div', { class: 'lp-keys' }, h('div', { class: 'lp-keys-row' }, keyInfo, clearKeys), h('div', { class: 'btn-row' }, addKey, tlBtn),
        h('p', { class: 'note' }, 'To move it over time: add a keyframe, move the timeline’s playhead, then move, turn or size it on the page. Each change adds a keyframe.')),
      sync(st) {
        const n = st.anim?.keys?.length || 0;
        keyInfo.textContent = n ? `${n} keyframe${n > 1 ? 's' : ''}` : 'No keyframes';
        clearKeys.hidden = !n;
        const t = animation?.time() ?? 0;
        addKey.lastChild.textContent = `Add keyframe at ${t.toFixed(1)} s`;
      },
    };
    const items = [
      select(animSet, { path: 'anim.in', label: 'Comes in', options: ins }),
      slider(animSet, { path: 'anim.inAt', label: 'Starts at', min: 0, max: 20, step: 0.05, format: secs, def: 0, when: (s) => s.anim?.in !== 'none' }),
      slider(animSet, { path: 'anim.inFor', label: 'Takes', min: 0.1, max: 4, step: 0.05, format: secs, def: 0.8, when: (s) => s.anim?.in !== 'none' }),
      select(animSet, { path: 'anim.out', label: 'Goes out', options: opts(OUT_EFFECTS) }),
      slider(animSet, { path: 'anim.outFor', label: 'Takes', min: 0.1, max: 4, step: 0.05, format: secs, def: 0.6, when: (s) => s.anim?.out !== 'none' }),
      select(animSet, { path: 'anim.loop', label: 'While it plays', options: opts(LOOP_EFFECTS) }),
      slider(animSet, { path: 'anim.amount', label: 'Strength', min: 0, max: 3, step: 0.05, def: 1, when: (s) => s.anim?.loop !== 'none' && s.anim?.loop !== 'spin' }),
      keysBox,
    ];
    animCtls.push(...items.filter((c) => c.sync));
    return group('Animation', items);
  }

  /** Settings under a title. `tab` makes it a tab of its own on phones (without a title on computers). */
  function group(label, items, tab = '') {
    const el = h('div', { class: 'lp-group' }, label ? h('div', { class: 'subhead' }, label) : null, ...items.map((c) => c.el || c));
    if (tab) el.dataset.tab = tab;
    return { el, items: items.filter((c) => c.sync) };
  }

  // ---------------------------------------------------------------- panes

  const pos = numbers([['x', 'X'], ['y', 'Y'], ['w', 'W', { lock: true }], ['h', 'H', { lock: true }], ['rot', '°']]);
  const opacity = slider(elStore, { path: 'opacity', label: 'Opacity', min: 0, max: 1, step: 0.01, format: (v) => `${Math.round(v * 100)}%`, def: 1 });
  const alignRow = iconRow([
    ['alignL', 'Align left', () => actions.align('left')], ['alignC', 'Align center', () => actions.align('center')], ['alignR', 'Align right', () => actions.align('right')],
    ['alignT', 'Align top', () => actions.align('top')], ['alignM', 'Align middle', () => actions.align('middle')], ['alignB', 'Align bottom', () => actions.align('bottom')],
  ]);
  const arrangeRow = iconRow([
    ['front', 'Bring to front', () => actions.arrange('front')], ['arrowUp', 'Bring forward (])', () => actions.arrange(1)],
    ['back', 'Send to back', () => actions.arrange('back')],
  ]);
  const backStep = h('button', { type: 'button', class: 'icon-btn', title: 'Send backward ([)', 'aria-label': 'Send backward', onclick: () => actions.arrange(-1) }, icon('arrowUp', 16));
  backStep.style.transform = 'rotate(180deg)';
  arrangeRow.insertBefore(backStep, arrangeRow.children[2]);
  const distRow = iconRow([['distH', 'Space evenly across', () => actions.distribute('h')], ['distV', 'Space evenly down', () => actions.distribute('v')]]);
  const placeGroup = () => group('Position', [pos, h('div', { class: 'lp-row-label' }, 'Align'), alignRow, h('div', { class: 'lp-row-label' }, 'Order'), arrangeRow, opacity]);

  // Text
  const fontSel = fontPicker({
    get: () => elStore.state.font,
    set: (id) => {
      // A font keeps the weight you chose where it has it, else the nearest one it has.
      elStore.update((el) => {
        if (el.type !== 'text') return;
        el.font = id;
        el.weight = nearestWeight(id, el.weight || 400);
        loadFont(el.font, el.weight, el.italic);
        fitText(el, tokens());
      }, { commit: false });
      store.commit();
    },
  });
  const weightSel = select(elStore, { path: 'weight', label: 'Weight', options: WEIGHTS.map(([v, l]) => ({ value: String(v), label: l })), onChange: (v) => elStore.set('weight', Number(v)) });
  weightSel.sync = (st) => {
    // Only the weights the font has.
    const f = FONTS.find((x) => x.id === st.font);
    const ws = (f?.weights || [400, 700]).filter((w) => w >= 100);
    const key = ws.join();
    if (weightSel.select.dataset.key !== key) {
      weightSel.select.dataset.key = key;
      weightSel.select.replaceChildren(...ws.map((w) => h('option', { value: String(w) }, WEIGHT_NAMES[w] || String(w))));
    }
    weightSel.el.hidden = ws.length < 2;
    if (document.activeElement !== weightSel.select) weightSel.select.value = String(nearestWeight(st.font, st.weight || 400));
  };
  const textPane = [
    group('', [textField(elStore, { path: 'text', label: 'Text', rows: 3, max: 2000 })]),
    group('Font', [
      fontSel, weightSel,
      slider(elStore, { path: 'size', label: 'Size', min: 8, max: 400, step: 1, unit: 'px' }),
      segmented(elStore, { path: 'align', label: 'Align', options: [{ value: 'left', label: '', icon: 'alignL', title: 'Left' }, { value: 'center', label: '', icon: 'alignC', title: 'Center' }, { value: 'right', label: '', icon: 'alignR', title: 'Right' }] }),
      toggle(elStore, { path: 'italic', label: 'Italic' }),
      toggle(elStore, { path: 'upper', label: 'Uppercase' }),
      toggle(elStore, { path: 'strike', label: 'Strikethrough', hint: 'A line through the text' }),
      slider(elStore, { path: 'slant', label: 'Slant', min: -20, max: 20, step: 0.5, def: 0, unit: '°', hint: 'Leans the letters, like italic, in any font' }),
      slider(elStore, { path: 'spacing', label: 'Letter spacing', min: -0.1, max: 0.5, step: 0.005, def: 0 }),
      slider(elStore, { path: 'lineHeight', label: 'Line height', min: 0.7, max: 2.2, step: 0.01, def: 1.15 }),
      toggle(elStore, { path: 'hug', label: 'Box fits the text' }),
    ]),
    group('Color', [color(elStore, { path: 'color', label: 'Text color' }), swatches('color')]),
    group('Background', [
      segmented(elStore, { path: 'bgMode', label: '', options: [{ value: 'none', label: 'None' }, { value: 'box', label: 'Box' }, { value: 'line', label: 'Highlight' }] }),
      color(elStore, { path: 'bg', label: 'Color', when: (s) => s.bgMode !== 'none' }),
      slider(elStore, { path: 'bgOpacity', label: 'Opacity', min: 0, max: 1, step: 0.01, def: 1, when: (s) => s.bgMode !== 'none' }),
      slider(elStore, { path: 'bgRadius', label: 'Roundness', min: 0, max: 1, step: 0.01, def: 0.3, when: (s) => s.bgMode !== 'none' }),
      slider(elStore, { path: 'bgPad', label: 'Padding', min: 0, max: 1.5, step: 0.01, def: 0.35, when: (s) => s.bgMode !== 'none' }),
    ]),
    group('Outline', [
      toggle(elStore, { path: 'hollow', label: 'Hollow letters', hint: 'Only the outline, in the text color' }),
      slider(elStore, { path: 'outline', label: 'Outline', min: 0, max: 0.12, step: 0.002, def: 0 }),
      color(elStore, { path: 'outlineColor', label: 'Outline color', when: (s) => s.outline > 0 && !s.hollow }),
    ]),
    group('Effects', [
      slider(elStore, { path: 'shadow', label: 'Shadow', min: 0, max: 1, step: 0.01, def: 0 }),
      slider(elStore, { path: 'glow', label: 'Glow', min: 0, max: 2, step: 0.01, def: 0 }),
      color(elStore, { path: 'glowColor', label: 'Glow color', when: (s) => s.glow > 0 }),
    ]),
    group('3D', [
      slider(elStore, { path: 'depth', label: '3D depth', min: 0, max: 1, step: 0.01, def: 0, hint: 'Letters that stand off the page, like letters on a wall' }),
      color(elStore, { path: 'depthColor', label: 'Side color', when: (s) => s.depth > 0 }),
      slider(elStore, { path: 'cast', label: 'Wall shadow', min: 0, max: 1, step: 0.01, def: 0, hint: 'Their shadow on the background: close and crisp, then long and soft' }),
      slider(elStore, { path: 'castDist', label: 'Shadow length', min: 0, max: 1, step: 0.01, def: 0.5, when: (s) => s.cast > 0 }),
      color(elStore, { path: 'castColor', label: 'Shadow color', when: (s) => s.cast > 0 }),
      slider(elStore, { path: 'shadowAngle', label: 'Shadow direction', min: -180, max: 180, step: 1, def: 50, unit: '°', integer: true, when: (s) => s.depth > 0 || s.cast > 0, hint: 'Which way the sides and the shadow fall (the light is on the other side)' }),
    ]),
    animGroup(true),
  ];

  // Photo
  const replaceBtn = h('button', { type: 'button', class: 'btn small', onclick: () => onReplacePhoto() }, icon('replace', 14), 'Replace');
  const cropBtn = h('button', { type: 'button', class: 'btn small', onclick: () => {
    const el = store.selected()[0];
    if (el?.src) board.setCrop(board.cropId === el.id ? '' : el.id);
    else onReplacePhoto();
  } }, icon('crop', 14), 'Move in frame');
  const clearBtn = h('button', { type: 'button', class: 'icon-btn', title: 'Remove the photo (keep the frame)', 'aria-label': 'Remove the photo', onclick: () => {
    elStore.set('src', '');
    store.commit();
  } }, icon('trash', 15));
  // A video in the frame: which part plays, and its sound.
  const vidStore = {
    get state() {
      return elStore.state;
    },
    view() {
      return this.state;
    },
    set(path, value, opts) {
      const el = store.selected()[0];
      const dur = clipOf(el?.src)?.duration || 0;
      if (!el || !dur) return;
      let v = value;
      if (path === 'trimStart') v = Math.max(0, Math.min(v, dur - 0.5));
      if (path === 'trimEnd') v = Math.min(dur, Math.max(v, (el.trimStart || 0) + 0.5));
      elStore.set(path, v, opts);
      const r = clipRange(el);
      if (path === 'trimStart' && r.end - v > VIDEO_LIMITS.use) elStore.set('trimEnd', v + VIDEO_LIMITS.use, opts);
      if (path === 'trimEnd' && v - (el.trimStart || 0) > VIDEO_LIMITS.use) elStore.set('trimStart', v - VIDEO_LIMITS.use, opts);
      if (path === 'trimStart' || path === 'trimEnd') showAt(el, path === 'trimStart' ? el.trimStart : Math.max(0, el.trimEnd - 0.05));
    },
    commit: () => elStore.commit(),
    keys: null,
  };
  const secs = (v) => `${clock(v)}.${Math.floor((v % 1) * 10)}`;
  const startCtl = slider(vidStore, { path: 'trimStart', label: 'Starts at', min: 0, max: VIDEO_LIMITS.seconds, step: 0.1, format: secs });
  const endCtl = slider(vidStore, { path: 'trimEnd', label: 'Ends at', min: 0, max: VIDEO_LIMITS.seconds, step: 0.1, format: secs });
  const soundCtl = toggle(vidStore, { path: 'sound', label: 'Sound in video exports' });
  const volumeCtl = slider(vidStore, { path: 'volume', label: 'Volume', min: 0, max: 1, step: 0.01, format: (v) => `${Math.round(v * 100)}%`, def: 1 });
  const vidInfo = h('p', { class: 'note' });
  const vidTitle = h('div', { class: 'lp-collage-head' });
  const videoBox = {
    el: h('div', { class: 'lp-collage lp-video' }, vidTitle, startCtl.el, endCtl.el, vidInfo, soundCtl.el, volumeCtl.el),
    sync(st) {
      const clip = clipOf(st.src);
      videoBox.el.hidden = !clip;
      videoBox.el.parentElement.hidden = !clip;
      if (!clip) return;
      vidTitle.replaceChildren(icon('video', 15), h('b', null, `Video · ${clock(clip.duration)}`), h('small', null, clip.name));
      for (const c of [startCtl, endCtl]) c.el.querySelector('input[type=range]').max = String(clip.duration);
      const r = clipRange(st);
      startCtl.sync({ trimStart: r.start });
      endCtl.sync({ trimEnd: r.end });
      vidInfo.textContent = `Plays ${clock(r.start)} to ${clock(r.end)} (${Math.round(r.length * 10) / 10} s), again and again. Pictures and PDFs show its first frame; video exports play it${st.sound !== false ? ', with its sound' : ''}. Up to ${VIDEO_LIMITS.use} s of a clip.`;
      soundCtl.sync(st);
      volumeCtl.sync(st);
      volumeCtl.el.hidden = st.sound === false;
    },
  };
  const photoCollage = collageBox();
  const FRAME_SHAPES = [{ value: 'rect', label: 'Box' }, { value: 'circle', label: 'Circle' }, { value: 'arch', label: 'Arch' }, { value: 'pill', label: 'Pill' }, { value: 'heart', label: 'Heart' }, { value: 'stamp', label: 'Stamp' }];
  // The frame shaped like the picture (as wide, as tall as it needs): the whole photo, no bars.
  const pictureSize = (el) => {
    if (isVideo(el.src)) {
      const c = clipOf(el.src);
      return c ? [c.w, c.h] : null;
    }
    const img = photoImage(el.src);
    return img ? [img.naturalWidth, img.naturalHeight] : null;
  };
  const shapeToPhotoBtn = h('button', { type: 'button', class: 'btn small', title: 'Make the frame the photo’s shape, so all of it shows', onclick: () => {
    elStore.update((el) => {
      const sz = pictureSize(el);
      if (!sz || !sz[0] || !sz[1]) return;
      const cy = el.y + el.h / 2;
      el.h = Math.round((el.w * sz[1]) / sz[0] * 10) / 10;
      el.y = Math.round((cy - el.h / 2) * 10) / 10;
      Object.assign(el, { fit: 'cover', zoom: 1, fx: 0.5, fy: 0.5 });
    });
    store.commit();
  } }, icon('image', 14), 'Frame to photo');
  const showSeg = segmented(elStore, { path: 'fit', label: 'Show', options: [{ value: 'cover', label: 'Fill the frame' }, { value: 'contain', label: 'Whole photo' }], when: (s) => !!s.src && !s.src.startsWith('sample:') });
  const photoPane = [
    group('', [{
      el: h('div', { class: 'btn-row lp-photo-btns' }, replaceBtn, cropBtn, clearBtn),
      // A frame with a sample picture (or none) asks for your photo.
      sync: (st) => (replaceBtn.lastChild.textContent = !st.src || st.src.startsWith('sample:') ? 'Upload photo' : 'Replace'),
    }, showSeg, {
      el: h('div', { class: 'lp-collage-btns' }, shapeToPhotoBtn),
      // A frame of its own (not a collage's, not shaped by one) can take the photo's shape.
      when: (st) => !!st.src && !st.src.startsWith('sample:') && st.shape !== 'poly' && !(FRAME_ROLE.test(st.role || '') && kitOf()) && !!pictureSize(st),
      sync: () => {},
    }]),
    group('', [videoBox]),
    group('', [photoCollage], 'Collage'),
    group('', [segmented(elStore, { path: 'mono', label: 'Logo color', options: [{ value: '', label: 'Its own' }, { value: '#ffffff', label: 'White' }, { value: '#15151a', label: 'Black' }], when: (s) => s.role === 'logo' })]),
    group('Frame', [
      segmented(elStore, { path: 'shape', label: 'Shape', options: FRAME_SHAPES, when: (s) => !s.pts }),
      // A collage's slanted or shaped frame can go back to its own outline after trying another shape.
      segmented(elStore, { path: 'shape', label: 'Shape', options: [...FRAME_SHAPES, { value: 'poly', label: 'Collage' }], when: (s) => !!s.pts }),
      slider(elStore, { path: 'radius', label: 'Corners', min: 0, max: 400, step: 1, unit: 'px', def: 0, when: (s) => s.shape === 'rect' }),
      slider(elStore, { path: 'zoom', label: 'Zoom', min: 1, max: 5, step: 0.01, def: 1 }),
      toggle(elStore, { path: 'flipX', label: 'Mirror' }),
      slider(elStore, { path: 'border', label: 'Border', min: 0, max: 80, step: 1, unit: 'px', def: 0 }),
      color(elStore, { path: 'borderColor', label: 'Border color', when: (s) => s.border > 0 }),
      slider(elStore, { path: 'shadow', label: 'Shadow', min: 0, max: 1, step: 0.01, def: 0 }),
    ]),
    group('Adjust', [
      slider(elStore, { path: 'bright', label: 'Brightness', min: -0.6, max: 0.6, step: 0.01, def: 0 }),
      slider(elStore, { path: 'contrast', label: 'Contrast', min: -0.6, max: 0.8, step: 0.01, def: 0 }),
      slider(elStore, { path: 'sat', label: 'Saturation', min: -1, max: 1, step: 0.01, def: 0 }),
      slider(elStore, { path: 'warmth', label: 'Warmth', min: -1, max: 1, step: 0.01, def: 0 }),
      slider(elStore, { path: 'blur', label: 'Blur', min: 0, max: 40, step: 0.5, unit: 'px', def: 0 }),
      toggle(elStore, { path: 'bw', label: 'Black and white' }),
      slider(elStore, { path: 'hue', label: 'Hue', min: -180, max: 180, step: 1, unit: '°', def: 0, hint: 'Turn every color around the color wheel' }),
      slider(elStore, { path: 'tintAmount', label: 'Color wash', min: 0, max: 1, step: 0.01, def: 0 }),
      color(elStore, { path: 'tint', label: 'Wash color', when: (s) => s.tintAmount > 0 }),
      slider(elStore, { path: 'fade', label: 'Fade', min: 0, max: 1, step: 0.01, def: 0, hint: 'Soft, lifted blacks, like a faded print' }),
      slider(elStore, { path: 'vignette', label: 'Vignette', min: 0, max: 1, step: 0.01, def: 0, hint: 'Darker edges' }),
      slider(elStore, { path: 'grain', label: 'Grain', min: 0, max: 1, step: 0.01, def: 0, hint: 'Film grain' }),
      {
        el: h('div', { class: 'lp-collage-btns' }, h('button', { type: 'button', class: 'btn small', title: 'Undo every adjustment of this photo', onclick: () => {
          elStore.update((el) => Object.assign(el, { bright: 0, contrast: 0, sat: 0, warmth: 0, blur: 0, bw: false, tintAmount: 0, hue: 0, fade: 0, vignette: 0, grain: 0 }));
          store.commit();
        } }, icon('reset', 14), 'Reset adjustments')),
        when: (st) => !!(st.bright || st.contrast || st.sat || st.warmth || st.blur || st.bw || st.tintAmount || st.hue || st.fade || st.vignette || st.grain),
        sync: () => {},
      },
    ]),
    animGroup(false),
  ];

  // Shape
  const shapePane = [
    group('Shape', [
      select(elStore, { path: 'kind', label: 'Shape', options: [['rect', 'Rectangle'], ['ellipse', 'Ellipse'], ['triangle', 'Triangle'], ['star', 'Star'], ['burst', 'Badge'], ['heart', 'Heart'], ['line', 'Line'], ['arrow', 'Arrow']].map(([value, label]) => ({ value, label })) }),
      slider(elStore, { path: 'radius', label: 'Corners', min: 0, max: 400, step: 1, unit: 'px', def: 0, when: (s) => s.kind === 'rect' }),
    ]),
    group('Fill', [
      color(elStore, { path: 'fill', label: 'Color', when: (s) => s.fill !== 'none' }),
      swatches('fill'),
      slider(elStore, { path: 'alpha1', label: 'Opacity', min: 0, max: 1, step: 0.01, def: 1, when: (s) => s.fill !== 'none' }),
      toggle(elStore, { path: 'gradOn', label: 'Gradient' }),
      color(elStore, { path: 'fill2', label: 'Second color', when: (s) => !!s.fill2 }),
      slider(elStore, { path: 'alpha2', label: 'Second opacity', min: 0, max: 1, step: 0.01, def: 1, when: (s) => !!s.fill2 }),
      slider(elStore, { path: 'angle', label: 'Direction', min: 0, max: 360, step: 1, unit: '°', def: 180, when: (s) => !!s.fill2 }),
    ]),
    group('Outline & effects', [
      slider(elStore, { path: 'stroke', label: 'Outline', min: 0, max: 60, step: 0.5, unit: 'px', def: 0 }),
      color(elStore, { path: 'strokeColor', label: 'Outline color', when: (s) => s.stroke > 0 }),
      slider(elStore, { path: 'shadow', label: 'Shadow', min: 0, max: 1, step: 0.01, def: 0 }),
      slider(elStore, { path: 'blur', label: 'Soften', min: 0, max: 200, step: 1, unit: 'px', def: 0 }),
    ]),
    animGroup(false),
  ];
  // "Gradient" is a switch over whether there is a second color.
  const gradCtl = shapePane[1].items.find((c) => c.el.textContent.includes('Gradient'));
  if (gradCtl) {
    const input = gradCtl.el.querySelector('input');
    input.addEventListener('change', (e) => {
      e.stopImmediatePropagation();
      const on = input.checked;
      elStore.update((el) => {
        el.fill2 = on ? (el.fill2 || (el.fill === '#ffffff' ? '#8b6cff' : '#ffffff')) : '';
        if (el.fill === 'none') el.fill = '#ffffff';
        el.auto = '';
      });
    }, { capture: true });
    gradCtl.sync = (st) => (input.checked = !!st.fill2);
  }

  // Icon
  const iconPane = [
    group('Icon', [
      select(elStore, { path: 'glyph', label: 'Icon', options: Object.entries(GLYPHS).map(([value, g]) => ({ value, label: g.label })) }),
      color(elStore, { path: 'color', label: 'Color' }),
      swatches('color'),
      slider(elStore, { path: 'weight', label: 'Line width', min: 0.5, max: 4, step: 0.1, def: 2, when: (s) => !s.filled }),
      toggle(elStore, { path: 'filled', label: 'Filled', when: (s) => !!GLYPHS[s.glyph]?.fill }),
    ]),
    animGroup(false),
  ];

  // 3D shape
  const S3 = (keys) => (s) => keys.includes(s.material);
  const solidPane = [
    group('3D shape', [
      choices(elStore, { path: 'shape', label: '', options: SOLID_SHAPES.map(([value, label, char]) => ({ value, label, char })), columns: 4 }),
      segmented(elStore, { path: 'material', label: 'Material', options: [
        { value: 'glass', label: 'Glass', title: 'Clear glass: bends the background behind it' },
        { value: 'chrome', label: 'Chrome', title: 'Polished metal: mirrors the background around it' },
        { value: 'clay', label: 'Clay', title: 'Matte, softly lit in the background’s colors' },
        { value: 'iridescent', label: 'Rainbow', title: 'Glass with a rainbow film, like a soap bubble' },
      ] }),
      color(elStore, { path: 'color', label: 'Tint' }),
      swatches('color'),
      color(elStore, { path: 'rimColor', label: 'Highlight' }),
      color(elStore, { path: 'accent', label: 'Rim light' }),
    ]),
    group('Surface', [
      slider(elStore, { path: 'refraction', label: 'Refraction', min: 0, max: 2, step: 0.01, def: 0.85, when: S3(['glass', 'iridescent']), hint: 'How strongly the glass bends what is behind it' }),
      slider(elStore, { path: 'reflection', label: 'Reflection', min: 0, max: 1.5, step: 0.01, def: 0.6, when: (s) => s.material !== 'clay' }),
      slider(elStore, { path: 'absorb', label: 'Tint depth', min: 0, max: 2, step: 0.01, def: 0.25, when: S3(['glass', 'iridescent']) }),
      slider(elStore, { path: 'frost', label: 'Frost', min: 0, max: 1, step: 0.01, def: 0.04, when: S3(['glass', 'iridescent']) }),
      slider(elStore, { path: 'frost', label: 'Roughness', min: 0, max: 1, step: 0.01, def: 0.04, when: S3(['chrome', 'clay']) }),
      slider(elStore, { path: 'iridescence', label: 'Rainbow film', min: 0, max: 1, step: 0.01, def: 0, when: S3(['glass', 'iridescent']) }),
      slider(elStore, { path: 'thickness', label: 'Thickness', min: 0.05, max: 1, step: 0.01, def: 0.42, when: (s) => ['torus', 'pill'].includes(s.shape) }),
      slider(elStore, { path: 'thickness', label: 'Roundness', min: 0, max: 1, step: 0.01, def: 0.42, when: (s) => ['cube', 'cylinder', 'gem', 'cone', 'plus', 'asterisk', 'hash', 'star'].includes(s.shape) }),
      slider(elStore, { path: 'twist', label: 'Twist', min: -2, max: 2, step: 0.01, def: 0, when: (s) => s.shape !== 'sphere' }),
      slider(elStore, { path: 'bumps', label: 'Bumps', min: 0, max: 1.5, step: 0.01, def: 0 }),
    ]),
    group('Angle & light', [
      slider(elStore, { path: 'yaw', label: 'Turn', min: -180, max: 180, step: 0.5, unit: '°', def: 25 }),
      slider(elStore, { path: 'tilt', label: 'Tilt', min: -90, max: 90, step: 0.5, unit: '°', def: 18, hint: 'Tips the top toward you' }),
      slider(elStore, { path: 'perspective', label: 'Depth', min: 0, max: 1, step: 0.01, def: 0.45, hint: '0: flat, like a far-away lens. 1: close to the camera' }),
      slider(elStore, { path: 'lightAngle', label: 'Light from', min: -180, max: 180, step: 1, unit: '°', def: 135 }),
      slider(elStore, { path: 'specular', label: 'Shine', min: 0, max: 3, step: 0.01, def: 1.2 }),
      slider(elStore, { path: 'rim', label: 'Rim light', min: 0, max: 3, step: 0.01, def: 0.5 }),
      slider(elStore, { path: 'shadow', label: 'Shadow', min: 0, max: 1, step: 0.01, def: 0.3, hint: 'A soft shadow on the background under it' }),
    ]),
    group('Motion', [
      slider(elStore, { path: 'spin', label: 'Spin', min: -6, max: 6, step: 1, integer: true, unit: 'turns', def: 1, hint: 'Turns around itself each time the background loops' }),
      slider(elStore, { path: 'tumble', label: 'Tumble', min: -4, max: 4, step: 1, integer: true, unit: 'turns', def: 0, hint: 'Rolls over, face over face, each loop' }),
      h('p', { class: 'note' }, 'It is drawn with the background, so it stays behind photos and text. The round handle rolls it; Turn and Tilt turn it in 3D.'),
    ]),
  ];

  // Several selected
  const multiPane = [group('Align', [alignRow.cloneNode(true)]), group('Space evenly', [distRow]), group('Order', [arrangeRow.cloneNode(true)]), group('', [opacity])];
  // The clones need their own click handlers.
  const wire = (row, fns) => [...row.querySelectorAll('button')].forEach((b, i) => b.addEventListener('click', fns[i]));
  wire(multiPane[0].el.querySelector('.lp-iconrow'), ['left', 'center', 'right', 'top', 'middle', 'bottom'].map((w) => () => actions.align(w)));
  wire(multiPane[2].el.querySelector('.lp-iconrow'), [() => actions.arrange('front'), () => actions.arrange(1), () => actions.arrange(-1), () => actions.arrange('back')]);

  // Page
  const pageInfo = h('div', { class: 'lp-page-info' });
  const safeIn = h('input', { type: 'checkbox' });
  safeIn.addEventListener('change', () => (board.showSafe = safeIn.checked));
  const safeRow = h('label', { class: 'lp-switch' }, safeIn, h('span', { class: 'lp-switch-ui' }), h('span', null, h('b', null, 'Show app areas'), h('small', null, 'Where the app’s own buttons and captions sit. Keep text out of them.')));
  const bgCard = h('button', { type: 'button', class: 'lp-bg-mini', onclick: () => onBackground() });
  const pageCollage = collageBox();
  const pagePane = [
    group('', [pageInfo]),
    group('', [pageCollage], 'Collage'),
    group('Background', [bgCard]),
    group('', [safeRow]),
    group('Tips', [h('ul', { class: 'lp-tips' },
      h('li', null, 'Double-click text to type, a photo to move it in its frame.'),
      h('li', null, 'Drop photos straight onto a frame to fill it.'),
      h('li', null, 'Hold Alt while dragging to turn snapping off, Shift to keep proportions.'),
      h('li', null, 'Drag things onto another page to move them there.'))]),
  ];

  // ---------------------------------------------------------------- showing

  let shown = '';
  let active = [];
  function paneFor(kind) {
    return { text: textPane, photo: photoPane, shape: shapePane, icon: iconPane, solid: solidPane, multi: multiPane, page: pagePane }[kind];
  }
  function show(kind) {
    if (shown === kind) return;
    shown = kind;
    const pane = paneFor(kind);
    const withPlace = ['text', 'photo', 'shape', 'icon', 'solid'].includes(kind);
    const place = withPlace ? placeGroup() : null;
    // A booking day's switch comes first, on its tile and on its texts.
    const day = kind === 'text' || kind === 'shape' ? group('', [dayBox]) : null;
    body.replaceChildren(...(day ? [day.el] : []), ...pane.map((g) => g.el), ...(place ? [place.el] : []));
    active = [...(day ? day.items : []), ...pane.flatMap((g) => g.items), ...(place ? place.items : [])];
    buildTabs(kind);
  }

  // ---------------------------------------------------------------- tabs on phones
  const phoneTabs = window.matchMedia('(max-width: 760px)');
  const MAIN_TAB = { text: 'Edit', photo: 'Photo', shape: 'Shape', icon: 'Icon', solid: 'Shape', page: 'Page', multi: 'Arrange' };
  const TAB_ICONS = {
    Edit: 'pencil', Photo: 'image', Shape: 'shapes', Icon: 'sparkles', Page: 'file', Arrange: 'layers',
    Font: 'text', Color: 'palette', Background: 'layout', Outline: 'shapes', Effects: 'sparkles', '3D': 'cube',
    Animation: 'motion', Position: 'target', Frame: 'crop', Adjust: 'sliders', Fill: 'palette', 'Outline & effects': 'sparkles',
    '3D shape': 'cube', Surface: 'aperture', 'Angle & light': 'sun', Motion: 'motion', Align: 'alignC', 'Space evenly': 'distH',
    Order: 'front', Tips: 'bulb', Collage: 'grid',
  };
  const lastTab = {};
  // Which tabs of their own are showing (a collage's only on a collage page): when that changes,
  // the tabs are made again.
  let tabSig = '';
  const sigOf = () => [...body.children].filter((g) => g.dataset.tab).map((g) => (g.hidden ? 0 : 1)).join('');
  function buildTabs(kind) {
    const on = phoneTabs.matches;
    body.classList.toggle('lp-ctx-on', on);
    ctx.hidden = !on;
    const groups = [...body.children].filter((g) => g.classList.contains('lp-group'));
    groups.forEach((g) => g.classList.remove('ctx-off'));
    if (!on) return;
    // Each labelled group is a tab; groups without a label belong to the tab before them (the
    // first ones to the element's own tab: Edit, Photo, Shape…).
    tabSig = sigOf();
    const tabs = [];
    for (const g of groups) {
      // A tab of its own that has nothing to show right now is no tab.
      const label = g.querySelector(':scope > .subhead')?.textContent.trim() || (g.hidden ? '' : g.dataset.tab);
      if (label || !tabs.length) tabs.push({ label: label || MAIN_TAB[kind] || 'Edit', groups: [g] });
      else tabs[tabs.length - 1].groups.push(g);
    }
    const pickTab = (label) => {
      lastTab[kind] = label;
      for (const t of tabs) t.groups.forEach((g) => g.classList.toggle('ctx-off', t.label !== label));
      [...ctx.children].forEach((b) => {
        const is = b.dataset.tab === label;
        b.classList.toggle('active', is);
        b.setAttribute('aria-selected', String(is));
      });
      body.scrollTop = 0;
    };
    ctx.replaceChildren(...tabs.map((t) => h('button', {
      type: 'button', class: 'lp-ctx-tab', role: 'tab', 'data-tab': t.label, onclick: () => pickTab(t.label),
    }, icon(TAB_ICONS[t.label] || 'sliders', 18), h('span', null, t.label))));
    pickTab(tabs.some((t) => t.label === lastTab[kind]) ? lastTab[kind] : tabs[0]?.label);
  }
  phoneTabs.addEventListener('change', () => {
    shown = '';
    sync();
  });

  const TITLES = { text: 'Text', photo: 'Photo', shape: 'Shape', icon: 'Icon', solid: '3D shape' };
  function sync() {
    const els = store.selected();
    const kind = !els.length ? 'page' : els.length > 1 ? 'multi' : els[0].type;
    if (kind !== 'text') fontSel.close();
    show(kind);
    if (kind === 'page') {
      const d = store.doc;
      const f = formatById(d.format);
      title.textContent = d.pages.length > 1 ? `Page ${store.page + 1} of ${d.pages.length}` : 'Page';
      quick.replaceChildren(
        h('button', { type: 'button', class: 'icon-btn', title: 'Duplicate page', 'aria-label': 'Duplicate page', onclick: () => actions.duplicatePage() }, icon('copy', 16)),
        h('button', { type: 'button', class: 'icon-btn', title: 'Delete page', 'aria-label': 'Delete page', onclick: () => actions.deletePage() }, icon('trash', 16)));
      pageInfo.replaceChildren(
        h('div', { class: 'lp-fmt' }, h('b', null, f.app === 'Custom' ? 'Custom size' : `${f.app} ${f.name.toLowerCase()}`), h('span', null, `${d.w} × ${d.h} px${d.pages.length > 1 ? ` · ${d.pages.length} pages` : ''}`)),
        h('button', { type: 'button', class: 'btn small', onclick: () => onFormat() }, icon('layout', 14), 'Change format'));
      const bg = pageBg(d, d.pages[store.page]);
      const p = SCENE_PRESETS.find((x) => x.id === bg.preset);
      const pc = plainColor(bg);
      bgCard.replaceChildren(h('img', { src: (p && staticThumb(p)) || (pc && plainThumb(pc)) || '', alt: '' }), h('span', null, h('b', null, p ? p.name : bg.name || 'Your design'), h('small', null, d.seamless ? 'Seamless across all pages' : d.pages[store.page].bg ? 'This page only' : d.pages.length > 1 ? 'All pages' : 'Change or adjust')));
      safeIn.checked = board.showSafe;
      safeRow.hidden = !(f.safe && f.w === d.w && f.h === d.h);
      pageCollage.sync();
    } else {
      title.textContent = kind === 'multi' ? `${els.length} selected` : TITLES[kind];
      const locked = els.every((el) => el.locked);
      quick.replaceChildren(...[
        kind === 'text' ? h('button', { type: 'button', class: 'icon-btn', title: 'Edit the text (Enter)', 'aria-label': 'Edit the text', onclick: () => board.startEditing(els[0].id) }, icon('pencil', 16)) : null,
        h('button', { type: 'button', class: 'icon-btn', title: 'Duplicate (Ctrl+D)', 'aria-label': 'Duplicate', onclick: () => actions.duplicate() }, icon('copy', 16)),
        h('button', { type: 'button', class: `icon-btn${locked ? ' active' : ''}`, title: locked ? 'Unlock' : 'Lock', 'aria-label': locked ? 'Unlock' : 'Lock', onclick: () => actions.toggle('locked') }, icon(locked ? 'lock' : 'unlock', 16)),
        h('button', { type: 'button', class: 'icon-btn', title: 'Delete (Del)', 'aria-label': 'Delete', onclick: () => actions.remove() }, icon('trash', 16)),
      ].filter(Boolean));
      const st = elStore.state;
      for (const c of active) {
        if (c.when) {
          const vis = !!c.when(st);
          c.el.hidden = !vis;
          if (!vis) continue;
        }
        c.sync(st);
      }
    }
    if (phoneTabs.matches && sigOf() !== tabSig) buildTabs(kind);
  }

  return {
    sync,
    /** On phones: show this tab (e.g. 'Collage') when `kind`'s settings show, now or next. */
    prefer(kind, label) {
      lastTab[kind] = label;
      if (shown === kind) buildTabs(kind);
    },
    /** Only the numbers change while something is dragged. */
    syncLive() {
      if (store.sel.length === 1) pos.sync();
    },
    toastLocked: () => toast('Locked: unlock it to move it'),
  };
}
