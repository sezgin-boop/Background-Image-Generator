// Shapes panel: lines, arrows, boxes, circles, corner brackets, crosses, polygons, stars, squiggles
// and arcs drawn over the background, clean or hand-drawn. Add one to the middle of the canvas, or
// switch on "Draw on the canvas" and drag to draw it where it should go.

import { h, icon, fillOnChange, setHidden, setOff } from './dom.js';
import { slider, segmented, toggle, color, subhead, note, custom, choices } from './controls.js';
import { defaultShape, MAX_SHAPES } from '../state.js';
import { remapTracks, copyTracks } from '../keyframes.js';

export const SHAPE_TYPES = [
  { value: 'line', label: 'Line', char: '╱' },
  { value: 'arrow', label: 'Arrow', char: '➝' },
  { value: 'rect', label: 'Box', char: '▭' },
  { value: 'circle', label: 'Circle', char: '◯' },
  { value: 'corners', label: 'Brackets', char: '⌜' },
  { value: 'cross', label: 'Cross', char: '✛' },
  { value: 'polygon', label: 'Polygon', char: '⬡' },
  { value: 'star', label: 'Star', char: '☆' },
  { value: 'squiggle', label: 'Squiggle', char: '∿' },
  { value: 'arc', label: 'Arc', char: '◠' },
];
export const SHAPE_LABEL = Object.fromEntries(SHAPE_TYPES.map((t) => [t.value, t.label]));
export const SHAPE_CHAR = Object.fromEntries(SHAPE_TYPES.map((t) => [t.value, t.char]));

const ANIMS = [
  { value: 'none', label: 'Still' },
  { value: 'draw', label: 'Draw on', title: 'Draws itself in, holds, then fades before the next pass' },
  { value: 'pulse', label: 'Pulse', title: 'Fades softly in and out' },
  { value: 'blink', label: 'Blink', title: 'Flickers like a screen readout' },
  { value: 'drift', label: 'Drift', title: 'Floats around a small circle' },
  { value: 'spin', label: 'Spin', title: 'Turns around its center' },
  { value: 'dash', label: 'Dashes', title: 'Dashes run along the outline (set a dash length)' },
  { value: 'boil', label: 'Wiggle', title: 'Redraws a hand-drawn line a few times a second, like a cartoon' },
];

export function shapeControls(store, ui) {
  if (ui.shape == null) ui.shape = 0;
  const P = (k) => () => `shapes.${ui.shape}.${k}`;
  const cur = (s) => s.shapes[ui.shape];
  const has = (s) => !!cur(s);
  const is = (...kinds) => (s) => has(s) && kinds.includes(cur(s).kind);
  const motion = (s) => s.output === 'motion';
  const def = (k) => {
    const sh = cur(store.state);
    return sh ? defaultShape(sh.kind)[k] : undefined;
  };
  const R = (k, o) => slider(store, { path: P(k), def: () => def(k), ...o });

  // ---- Add or draw
  const drawBtn = h('button', { type: 'button', class: 'btn small draw-toggle', title: 'Pick a shape, then drag on the canvas to draw it (Esc to stop)' }, icon('pencil', 14), h('span', null, 'Draw on the canvas'));
  const drawHint = h('p', { class: 'note draw-hint', hidden: true });
  const addBtns = SHAPE_TYPES.map((t) => h('button', {
    type: 'button', class: 'choice-btn', title: `${t.label}`, 'data-kind': t.value,
    onclick: () => {
      if (ui.drawMode) setTool(t.value);
      else addShape(t.value);
    },
  }, h('span', { class: 'choice-glyph' }, t.char), h('span', { class: 'choice-label' }, t.label)));
  const addGrid = h('div', { class: 'add-grid shape-grid' }, addBtns);

  function setTool(kind) {
    ui.drawTool = kind;
    syncDraw();
  }
  function setDrawMode(on) {
    ui.drawMode = !!on;
    if (on && !ui.drawTool) ui.drawTool = store.state.shapes[ui.shape]?.kind || 'rect';
    if (!on) ui.drawTool = null;
    syncDraw();
  }
  function syncDraw() {
    drawBtn.classList.toggle('active', !!ui.drawMode);
    drawBtn.setAttribute('aria-pressed', String(!!ui.drawMode));
    addBtns.forEach((b) => b.classList.toggle('armed', !!ui.drawMode && b.dataset.kind === ui.drawTool));
    setHidden(drawHint, !ui.drawMode);
    drawHint.textContent = ui.drawMode ? `Drag on the canvas to draw ${articled(SHAPE_LABEL[ui.drawTool] || 'a shape')}. Pick another shape above, or press Esc to stop.` : '';
    ui.emit('drawmode', ui.drawMode ? ui.drawTool : null);
  }
  drawBtn.addEventListener('click', () => setDrawMode(!ui.drawMode));
  ui.setDrawMode = setDrawMode;

  /** Add a shape; `init` (from a drag on the canvas) sets where it goes. */
  function addShape(kind, init) {
    const s = store.state;
    if (s.shapes.length >= MAX_SHAPES) return false;
    const sh = { ...defaultShape(kind), ...(init || {}) };
    if (!init) {
      const n = s.shapes.length;
      sh.x = 0.5 + ((n % 3) - 1) * 0.12 * (n % 2 ? 1 : 0);
      sh.y = 0.5 + ((n % 4) - 1.5) * 0.06 * (n ? 1 : 0);
    }
    store.update((st) => st.shapes.push(sh), { path: 'shapes' });
    ui.shape = store.state.shapes.length - 1;
    store.emit({ path: 'shapes' });
    return true;
  }
  ui.addShape = addShape;

  // ---- Shape tabs and tools
  const tabs = h('div', { class: 'layer-tabs', role: 'tablist' });
  const act = (fn) => () => {
    if (store.state.shapes[ui.shape]) fn(ui.shape);
  };
  const dupBtn = h('button', {
    type: 'button', class: 'icon-btn', title: 'Duplicate shape',
    onclick: act((i) => {
      if (store.state.shapes.length >= MAX_SHAPES) return;
      store.update((st) => {
        const copy = JSON.parse(JSON.stringify(st.shapes[i]));
        copy.x = Math.min(1.2, copy.x + 0.04);
        copy.y = Math.min(1.2, copy.y + 0.04);
        st.shapes.splice(i + 1, 0, copy);
        remapTracks(st, 'shapes', (j) => (j > i ? j + 1 : j));
        copyTracks(st, 'shapes', i, i + 1);
      }, { path: 'shapes' });
      ui.shape = i + 1;
      store.emit({ path: 'shapes' });
    }),
  }, icon('copy', 15));
  const upBtn = h('button', {
    type: 'button', class: 'icon-btn', title: 'Bring forward (drawn later)',
    onclick: act((i) => {
      if (i >= store.state.shapes.length - 1) return;
      store.update((st) => {
        st.shapes.splice(i, 2, st.shapes[i + 1], st.shapes[i]);
        remapTracks(st, 'shapes', (j) => (j === i ? i + 1 : j === i + 1 ? i : j));
      }, { path: 'shapes' });
      ui.shape = i + 1;
      store.emit({ path: 'shapes' });
    }),
  }, icon('arrowUp', 15));
  const delBtn = h('button', {
    type: 'button', class: 'icon-btn', title: 'Delete shape',
    onclick: act((i) => {
      store.update((st) => {
        st.shapes.splice(i, 1);
        remapTracks(st, 'shapes', (j) => (j === i ? -1 : j > i ? j - 1 : j));
      }, { path: 'shapes' });
      ui.shape = Math.max(0, Math.min(i, store.state.shapes.length - 1));
      store.emit({ path: 'shapes' });
    }),
  }, icon('trash', 15));
  const tools = h('div', { class: 'layer-tools' }, dupBtn, upBtn, delBtn);
  const header = custom(h('div', { class: 'ctl ctl-layers' }, h('div', { class: 'layer-row' }, tabs), tools), {
    sync(state) {
      const n = state.shapes.length;
      if (ui.shape >= n) ui.shape = Math.max(0, n - 1);
      fillOnChange(tabs, JSON.stringify([ui.shape, state.shapes.map((sh) => [sh.kind, sh.on])]), () => state.shapes.map((sh, i) =>
        h('button', {
          type: 'button', role: 'tab', class: `layer-tab${i === ui.shape ? ' active' : ''}${sh.on ? '' : ' muted'}`,
          onclick: () => {
            ui.shape = i;
            store.emit({ path: 'shapes' });
          },
        }, h('span', { class: 'layer-num' }, SHAPE_CHAR[sh.kind] || '•'), `${SHAPE_LABEL[sh.kind] || sh.kind} ${i + 1}`)));
      setHidden(tools, n === 0);
      setOff(dupBtn, n >= MAX_SHAPES);
      setOff(upBtn, ui.shape >= n - 1);
      addBtns.forEach((b) => (setOff(b, n >= MAX_SHAPES)));
    },
  });

  return [
    header,
    note('Lines, boxes, circles, brackets and more, drawn over the background. Add one to the middle, or draw it where you want it. Hand-drawn makes the lines wobble like a pen sketch.', { when: (s) => !s.shapes.length }),
    custom(addGrid),
    custom(h('div', { class: 'ctl draw-row' }, drawBtn, drawHint)),
    subhead('Selected shape', { when: has }),
    toggle(store, { path: P('on'), label: 'Visible', when: has }),
    R('sketch', { label: 'Hand-drawn', min: 0, max: 1.5, step: 0.01, when: has, hint: 'Makes the lines wobble and double up, like a pen sketch', format: (v) => (v > 0 ? v.toFixed(2) : 'Clean') }),
    color(store, { path: P('color'), label: 'Color', when: has }),
    R('opacity', { label: 'Opacity', min: 0, max: 1, step: 0.01, when: has }),
    R('width', { label: 'Line width', min: 0.2, max: 24, step: 0.1, unit: 'px', when: has, hint: 'In pixels at 1080p; it scales with the export size' }),
    R('glow', { label: 'Glow', min: 0, max: 2, step: 0.01, when: has }),
    R('dash', { label: 'Dashes', min: 0, max: 80, step: 0.5, unit: 'px', when: has, format: (v) => (v > 0 ? v.toFixed(1) : 'Solid'), hint: 'Length of each dash' }),
    R('x', { label: 'Position X', min: -0.3, max: 1.3, step: 0.001, when: has }),
    R('y', { label: 'Position Y', min: -0.3, max: 1.3, step: 0.001, when: has }),
    R('w', { label: 'Width', min: 0.005, max: 2.5, step: 0.001, when: (s) => has(s) && !is('line', 'arrow')(s) }),
    R('w', { label: 'Length', min: 0.005, max: 2.5, step: 0.001, when: is('line', 'arrow') }),
    R('h', { label: 'Height', min: 0.005, max: 2, step: 0.001, when: (s) => has(s) && !is('line', 'arrow')(s), hint: 'For a squiggle: how high its waves are' }),
    R('rotation', { label: 'Rotation', min: -180, max: 180, step: 0.5, unit: '°', when: has }),
    R('radius', { label: 'Rounded corners', min: 0, max: 1, step: 0.01, when: is('rect'), hint: 'Clean boxes only' }),
    R('corner', { label: 'Bracket length', min: 0.03, max: 0.5, step: 0.005, when: is('corners') }),
    R('corner', { label: 'Arrow head', min: 0.04, max: 0.6, step: 0.005, when: is('arrow') }),
    R('gap', { label: 'Center gap', min: 0, max: 0.9, step: 0.01, when: is('cross') }),
    R('sides', { label: 'Sides', min: 3, max: 12, step: 1, integer: true, when: is('polygon') }),
    R('sides', { label: 'Points', min: 3, max: 12, step: 1, integer: true, when: is('star') }),
    R('waves', { label: 'Waves', min: 0.5, max: 12, step: 0.5, when: is('squiggle') }),
    R('span', { label: 'Arc length', min: 10, max: 360, step: 1, unit: '°', when: is('arc') }),
    R('seed', { label: 'Seed', min: 0, max: 99, step: 1, integer: true, when: (s) => has(s) && (cur(s).sketch > 0 || cur(s).anim === 'blink') }),
    subhead('Motion', { when: (s) => has(s) && motion(s) }),
    choices(store, { path: P('anim'), when: (s) => has(s) && motion(s), options: ANIMS.map((a) => ({ ...a, glyph: 'no-glyph' })), columns: 4 }),
    R('animCycles', { label: 'Times per loop', min: 1, max: 8, step: 1, integer: true, when: (s) => has(s) && motion(s) && cur(s).anim !== 'none' }),
    R('animAmount', { label: 'Amount', min: 0, max: 1, step: 0.01, when: (s) => has(s) && motion(s) && ['pulse', 'blink', 'drift', 'draw', 'boil'].includes(cur(s).anim) }),
    note('Wiggle shows on hand-drawn lines: raise Hand-drawn above.', { when: (s) => has(s) && motion(s) && cur(s).anim === 'boil' && !(cur(s).sketch > 0) }),
    note('Dashes run along the outline: set a dash length above.', { when: (s) => has(s) && motion(s) && cur(s).anim === 'dash' && !(cur(s).dash > 0) }),
  ];
}

function articled(word) {
  return /^[aeiou]/i.test(word) ? `an ${word.toLowerCase()}` : `a ${word.toLowerCase()}`;
}
