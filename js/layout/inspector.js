// Layouts: the inspector. Everything about what is selected (text, a photo, a shape or an icon),
// its place and size, alignment and order; with nothing selected, the page and its format.

import { h, icon, toast } from '../ui/dom.js';
import { getPath, setPath } from '../state.js';
import { SCENE_PRESETS } from '../presets.js';
import { FONTS, loadFont } from '../layers.js';
import { staticThumb } from '../preset-thumbs.js';
import { slider, select, segmented, toggle, color, textField } from '../ui/controls.js';
import { fitText, GLYPHS } from './draw.js';
import { formatById, pageBg } from './doc.js';

const TEXT_FIT = new Set(['text', 'font', 'weight', 'italic', 'size', 'spacing', 'lineHeight', 'upper', 'bgMode', 'bgPad', 'hug']);
const WEIGHTS = [[300, 'Light'], [400, 'Regular'], [500, 'Medium'], [600, 'Semibold'], [700, 'Bold'], [800, 'Extra bold'], [900, 'Black']];

export function createInspector({ host, store, actions, board, getBrand, onFormat, onBackground, onReplacePhoto }) {
  const title = h('h2', { class: 'lp-insp-title' });
  const quick = h('div', { class: 'lp-quick' });
  const body = h('div', { class: 'lp-insp-body' });
  host.append(h('header', { class: 'lp-insp-head' }, title, quick), body);

  // A store-like view of the selection, so the studio's controls can edit elements.
  const tokens = () => ({ brand: getBrand(), page: store.page + 1, pages: store.doc.pages.length });
  const elStore = {
    get state() {
      return store.selected()[0] || {};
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
          setPath(el, path, value);
          if (path === 'color' || path === 'fill') el.auto = '';
          if (path === 'bg') el.autoBg = '';
          if (path === 'strokeColor') el.autoStroke = '';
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
        x.inp.value = x.key === 'rot' ? String(Math.round(s.rot || 0)) : String(Math.round(s[x.key] * 10) / 10);
        x.inp.disabled = x.key === 'h' && s.type === 'text';
      }
    }
    return { el, sync };
  }

  function iconRow(items) {
    return h('div', { class: 'lp-iconrow' }, items.map(([ic, tip, fn]) => h('button', { type: 'button', class: 'icon-btn', title: tip, 'aria-label': tip, onclick: fn }, icon(ic, 16))));
  }

  /** Colors from the background (and white, black and the accent), one click each. */
  function swatches(path) {
    const row = h('div', { class: 'lp-swatches' });
    return {
      el: row,
      sync() {
        const d = store.doc;
        const bg = pageBg(d, d.pages[store.page]);
        const T = actions.themeFor(store.page);
        const list = [...new Set(['#ffffff', '#15151a', T.accent, ...bg.gradient.stops.map((s) => s.color.toLowerCase())])].slice(0, 9);
        const key = list.join();
        if (row.dataset.key === key) return;
        row.dataset.key = key;
        row.replaceChildren(...list.map((c) => h('button', { type: 'button', class: 'lp-sw', title: c, style: { background: c }, onclick: () => {
          elStore.set(path, c);
          store.commit();
        } })));
      },
    };
  }

  function group(label, items) {
    const el = h('div', { class: 'lp-group' }, label ? h('div', { class: 'subhead' }, label) : null, ...items.map((c) => c.el || c));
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
  const fontSel = select(elStore, { path: 'font', label: 'Font', options: FONTS.map((f) => ({ value: f.id, label: f.label })) });
  const weightSel = select(elStore, { path: 'weight', label: 'Weight', options: WEIGHTS.map(([v, l]) => ({ value: String(v), label: l })), onChange: (v) => elStore.set('weight', Number(v)) });
  const weightSync = weightSel.sync;
  weightSel.sync = (st) => {
    if (document.activeElement !== weightSel.select) {
      const w = Math.round((st.weight || 400) / 100) * 100;
      weightSel.select.value = String(Math.min(900, Math.max(300, w)));
    }
    void weightSync;
  };
  const textPane = [
    group('', [textField(elStore, { path: 'text', label: 'Text', rows: 3, max: 2000 })]),
    group('Font', [
      fontSel, weightSel,
      slider(elStore, { path: 'size', label: 'Size', min: 8, max: 400, step: 1, unit: 'px' }),
      segmented(elStore, { path: 'align', label: 'Align', options: [{ value: 'left', label: '', icon: 'alignL', title: 'Left' }, { value: 'center', label: '', icon: 'alignC', title: 'Center' }, { value: 'right', label: '', icon: 'alignR', title: 'Right' }] }),
      toggle(elStore, { path: 'italic', label: 'Italic' }),
      toggle(elStore, { path: 'upper', label: 'Uppercase' }),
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
    group('Effects', [
      slider(elStore, { path: 'shadow', label: 'Shadow', min: 0, max: 1, step: 0.01, def: 0 }),
      slider(elStore, { path: 'glow', label: 'Glow', min: 0, max: 2, step: 0.01, def: 0 }),
      color(elStore, { path: 'glowColor', label: 'Glow color', when: (s) => s.glow > 0 }),
    ]),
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
  const photoPane = [
    group('', [h('div', { class: 'btn-row lp-photo-btns' }, replaceBtn, cropBtn, clearBtn)]),
    group('Frame', [
      segmented(elStore, { path: 'shape', label: 'Shape', options: [{ value: 'rect', label: 'Box' }, { value: 'circle', label: 'Circle' }, { value: 'arch', label: 'Arch' }, { value: 'pill', label: 'Pill' }] }),
      slider(elStore, { path: 'radius', label: 'Corners', min: 0, max: 400, step: 1, unit: 'px', def: 0, when: (s) => s.shape === 'rect' }),
      slider(elStore, { path: 'zoom', label: 'Zoom', min: 1, max: 5, step: 0.01, def: 1 }),
      segmented(elStore, { path: 'fit', label: 'Fit', options: [{ value: 'cover', label: 'Fill the frame' }, { value: 'contain', label: 'Whole photo' }] }),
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
      slider(elStore, { path: 'tintAmount', label: 'Color wash', min: 0, max: 1, step: 0.01, def: 0 }),
      color(elStore, { path: 'tint', label: 'Wash color', when: (s) => s.tintAmount > 0 }),
    ]),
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
  const pagePane = [
    group('', [pageInfo]),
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
    return { text: textPane, photo: photoPane, shape: shapePane, icon: iconPane, multi: multiPane, page: pagePane }[kind];
  }
  function show(kind) {
    if (shown === kind) return;
    shown = kind;
    const pane = paneFor(kind);
    const withPlace = ['text', 'photo', 'shape', 'icon'].includes(kind);
    const place = withPlace ? placeGroup() : null;
    body.replaceChildren(...pane.map((g) => g.el), ...(place ? [place.el] : []));
    active = [...pane.flatMap((g) => g.items), ...(place ? place.items : [])];
  }

  const TITLES = { text: 'Text', photo: 'Photo', shape: 'Shape', icon: 'Icon' };
  function sync() {
    const els = store.selected();
    const kind = !els.length ? 'page' : els.length > 1 ? 'multi' : els[0].type;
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
      bgCard.replaceChildren(h('img', { src: (p && staticThumb(p)) || '', alt: '' }), h('span', null, h('b', null, p ? p.name : bg.name || 'Your design'), h('small', null, d.seamless ? 'Seamless across all pages' : d.pages[store.page].bg ? 'This page only' : d.pages.length > 1 ? 'All pages' : 'Change or adjust')));
      safeIn.checked = board.showSafe;
      safeRow.hidden = !(f.safe && f.w === d.w && f.h === d.h);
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
  }

  return {
    sync,
    /** Only the numbers change while something is dragged. */
    syncLive() {
      if (store.sel.length === 1) pos.sync();
    },
    toastLocked: () => toast('Locked: unlock it to move it'),
  };
}
