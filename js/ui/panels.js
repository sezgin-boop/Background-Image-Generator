// Declarative sidebar layout: every section and control, bound to store paths.

import { h, icon, newBadge, fillOnChange, setHidden, setText, setOff } from './dom.js';
import { isNew } from '../new-badges.js';
import { slider, select, segmented, toggle, color, subhead, note, custom, section, choices, speedSlider, keyAllColors } from './controls.js';
import { defaultPatternLayer, MAX_PATTERN_LAYERS } from '../state.js';
import { remapTracks, copyTracks, trackJumps } from '../keyframes.js';
import { gradientEditor } from './gradient-editor.js';
import { curveEditor } from './curve-editor.js';
import { SIZE_PRESETS, ALL_SIZES } from '../presets.js';
import { Renderer } from '../renderer.js';
import { objectControls } from './objects.js';
import { shapeControls } from './shapes-panel.js';
import { shadowControls } from './shadows-panel.js';
import { customizeControls } from './customize.js';
import { styleControls } from './style-controls.js';
import { palettePicker, picturePalettes, oneColorPalettes } from './palette-picker.js';
import { imageLayerControls, textLayerControls, textBlockControls } from './layers-panel.js';
import { textureControls } from './texture-panel.js';
import { textureLabel } from '../textures.js';

export const BLEND_OPTIONS = [
  { value: 'normal', label: 'Normal' },
  { value: 'multiply', label: 'Multiply' },
  { value: 'screen', label: 'Screen' },
  { value: 'overlay', label: 'Overlay' },
  { value: 'darken', label: 'Darken' },
  { value: 'lighten', label: 'Lighten' },
  { value: 'colorDodge', label: 'Color dodge' },
  { value: 'colorBurn', label: 'Color burn' },
  { value: 'hardLight', label: 'Hard light' },
  { value: 'softLight', label: 'Soft light' },
  { value: 'difference', label: 'Difference' },
  { value: 'exclusion', label: 'Exclusion' },
  { value: 'add', label: 'Add' },
];

const MODES = [
  { value: 'curves', label: 'Curves', desc: 'Sculpt flow with X/Y curves' },
  { value: 'mesh', label: 'Mesh', desc: 'Free color points' },
  { value: 'linear', label: 'Linear', desc: 'Straight blend' },
  { value: 'radial', label: 'Radial', desc: 'From a focus point' },
  { value: 'conic', label: 'Conic', desc: 'Around a point' },
  { value: 'diamond', label: 'Diamond', desc: 'Four-sided' },
  { value: 'spiral', label: 'Spiral', desc: 'Twisting arms' },
  { value: 'noise', label: 'Fluid', desc: 'Organic noise field' },
  { value: 'pools', label: 'Pools', desc: 'Soft pools of color that run together where they meet', fresh: 'pools' },
  { value: 'sky', label: 'Sky', desc: 'Clouds drifting across a sky', fresh: 'styles' },
  { value: 'aurora', label: 'Aurora', desc: 'Northern lights over a starry night', fresh: 'styles' },
  { value: 'flow', label: 'Flow', desc: 'A soft fluid blend of color spots', fresh: 'styles' },
  { value: 'retro', label: 'Retro', desc: 'Grainy 70s color blobs', fresh: 'styles' },
  { value: 'mist', label: 'Mist', desc: 'Mountain ranges fading into haze', fresh: 'styles2' },
  { value: 'watercolor', label: 'Watercolor', desc: 'Washes of paint on paper', fresh: 'styles2' },
  { value: 'silk', label: 'Silk', desc: 'Draped fabric with a sheen', fresh: 'styles2' },
  { value: 'skyline', label: 'Skyline', desc: 'A city against the sky', fresh: 'styles2' },
  { value: 'ocean', label: 'Ocean', desc: 'The sea seen from high above', fresh: 'ocean-view' },
  { value: 'seascape', label: 'Seascape', desc: 'A misty sea in watercolor', fresh: 'sea' },
  { value: 'folds', label: 'Folds', desc: 'Smooth sheets folding over one another', fresh: 'folds' },
  { value: 'relief', label: 'Relief', desc: 'Sculpted dark metal lit along its curves', fresh: 'relief' },
  { value: 'paper', label: 'Paper', desc: 'Layers of cut paper with soft shadows', fresh: 'paper' },
  { value: 'sheet', label: 'Paper sheet', desc: 'Crumpled, folded or torn paper', fresh: 'sheet' },
  { value: 'grunge', label: 'Grunge', desc: 'Stained paper, concrete, plaster and grain', fresh: 'grunge' },
  { value: 'analog', label: 'Analog', desc: 'Cyanotype, film, photocopy and smeared paint', fresh: 'analog' },
  { value: 'dither', label: 'Dither dots', desc: 'Soft light through a screen of square dots', fresh: 'dither' },
  { value: 'linefield', label: 'Line field', desc: 'Short strokes along waves, a swirl or a flow, lit by a soft light', fresh: 'linefield' },
  { value: 'blooms', label: 'Flower blur', desc: 'Flowers through a soft, moving lens', fresh: 'blooms' },
  { value: 'flame', label: 'Soft flame', desc: 'A soft flame, ribbons or a wave of light, melted like smoke', fresh: 'flame' },
  { value: 'dune', label: 'Dune', desc: 'Sand under wind: waves, a crest against the sky, dunes in mist', fresh: 'dune' },
  { value: 'garden', label: 'Afterbloom', desc: 'Real flowers through a lens: bloom, prism ghosts, glass, a wet window', fresh: 'afterbloom' },
  { value: 'afterlight', label: 'Afterlight', desc: 'Soft light in space: a planet, an eclipse, a swirl, ridges, a tide, clouds', fresh: 'afterlight' },
  { value: 'storm', label: 'Storm', desc: 'Thunderclouds, lightning and rain, over a horizon or filling the sky', fresh: 'storm' },
];
const STYLE_ONLY = ['sky', 'aurora', 'flow', 'retro', 'mist', 'watercolor', 'silk', 'skyline', 'ocean', 'seascape', 'folds', 'relief', 'paper', 'sheet', 'grunge', 'analog', 'dither', 'linefield', 'blooms', 'flame', 'dune', 'storm', 'afterlight', 'garden'];
/** Modes whose colors are dots you place on the canvas. */
const SPOT_MODES = ['mesh', 'flow', 'retro', 'watercolor'];

const is = (...modes) => (s) => modes.includes(s.shape.mode);
const not = (...modes) => (s) => !modes.includes(s.shape.mode);

function modeGrid(store) {
  const btns = MODES.map((m) =>
    h('button', { type: 'button', class: 'mode-btn', title: m.desc, 'data-mode': m.value, onclick: () => store.set('shape.mode', m.value) },
      h('span', { class: `mode-glyph glyph-${m.value}` }), h('span', null, m.label), m.fresh && isNew(m.fresh) ? newBadge('corner') : null));
  return custom(h('div', { class: 'mode-grid' }, btns), {
    sync: (s) => btns.forEach((b, i) => b.classList.toggle('active', MODES[i].value === s.shape.mode)),
  });
}

const MAX_POOLS = 6;
/** Pools mode: add or remove pools, and place and size each one. */
function poolControls(store) {
  const count = (s) => (s.shape.pools || []).length;
  const add = h('button', { type: 'button', class: 'btn small grow', onclick: () => store.update((s) => {
    const n = count(s);
    if (n >= MAX_POOLS) return;
    s.shape.pools = [...(s.shape.pools || []), { x: [0.5, 0.25, 0.75, 0.4, 0.65, 0.15][n], y: [0.5, 0.3, 0.7, 0.75, 0.25, 0.6][n], size: 0.14 }];
  }, { path: 'shape.pools' }) }, '+ Add pool');
  const remove = h('button', { type: 'button', class: 'btn small grow', onclick: () => store.update((s) => {
    if (count(s) > 1) s.shape.pools = s.shape.pools.slice(0, -1);
  }, { path: 'shape.pools' }) }, 'Remove last');
  const row = custom(h('div', { class: 'ctl' }, h('div', { class: 'palette-tools' }, add, remove)), {
    when: is('pools'),
    sync: (s) => { setOff(add, count(s) >= MAX_POOLS); setOff(remove, count(s) <= 1); },
  });
  const per = [];
  for (let i = 0; i < MAX_POOLS; i++) {
    const has = (s) => is('pools')(s) && count(s) > i;
    per.push(
      subhead(`Pool ${i + 1}`, { when: has }),
      slider(store, { path: `shape.pools.${i}.x`, label: 'Across', min: -0.2, max: 1.2, step: 0.001, when: has }),
      slider(store, { path: `shape.pools.${i}.y`, label: 'Down', min: -0.2, max: 1.2, step: 0.001, when: has }),
      slider(store, { path: `shape.pools.${i}.size`, label: 'Size', min: 0.02, max: 0.8, step: 0.001, when: has }),
    );
  }
  return [row, ...per];
}

function canvasSize(store) {
  const sel = h('select', { 'aria-label': 'Canvas size' },
    SIZE_PRESETS.map((g) => h('optgroup', { label: g.group }, g.items.map((it) => h('option', { value: it.id }, `${it.label} — ${it.w}×${it.h}`)))),
    h('option', { value: 'custom' }, 'Custom size'));
  sel.addEventListener('change', () => {
    const p = ALL_SIZES.find((s) => s.id === sel.value);
    store.update((s) => {
      s.canvas.preset = sel.value;
      if (p) {
        s.canvas.width = p.w;
        s.canvas.height = p.h;
      }
    }, { path: 'canvas' });
  });
  const wIn = h('input', { type: 'text', inputmode: 'numeric', class: 'ctl-num dim', 'aria-label': 'Width' });
  const hIn = h('input', { type: 'text', inputmode: 'numeric', class: 'ctl-num dim', 'aria-label': 'Height' });
  const apply = () => {
    const w = Math.round(parseFloat(wIn.value));
    const hh = Math.round(parseFloat(hIn.value));
    if (w >= 16 && hh >= 16) {
      store.update((s) => {
        s.canvas.width = Math.min(8192, w);
        s.canvas.height = Math.min(8192, hh);
        s.canvas.preset = 'custom';
      }, { path: 'canvas' });
    }
  };
  [wIn, hIn].forEach((i) => {
    i.addEventListener('change', apply);
    i.addEventListener('keydown', (e) => e.key === 'Enter' && i.blur());
  });
  const swap = h('button', {
    type: 'button', class: 'icon-btn', title: 'Swap orientation',
    onclick: () => store.update((s) => {
      [s.canvas.width, s.canvas.height] = [s.canvas.height, s.canvas.width];
      s.canvas.preset = 'custom';
    }, { path: 'canvas' }),
  }, icon('swap', 15));
  const ratio = h('span', { class: 'ratio' });
  // On a tall canvas (a story, a phone): zoomed out as far as the design's content needs (Auto), the
  // whole design across the width (Fit), or its middle at the height it has on a wide canvas (Fill).
  // See Renderer.frameFit.
  const frameBtns = [['auto', 'Auto', 'Zoom out only as far as the design needs'], ['fit', 'Fit', 'See the whole design across the width'], ['fill', 'Fill', 'Fill the height, cropping the sides']].map(([v, label, title]) =>
    h('button', { type: 'button', class: 'seg-btn', 'data-v': v, title, onclick: () => store.update((s) => { s.canvas.frame = v; }, { path: 'canvas' }) }, label));
  const frameRow = h('div', { class: 'frame-row', hidden: true }, h('span', { class: 'dim-label' }, 'Tall canvas'), h('div', { class: 'segmented' }, frameBtns));
  const el = h('div', { class: 'ctl' },
    h('div', { class: 'select-wrap' }, sel, icon('chevron', 14)),
    h('div', { class: 'dims' }, h('span', { class: 'dim-label' }, 'W'), wIn, h('span', { class: 'dim-label' }, 'H'), hIn, swap, ratio),
    frameRow);
  const gcd = (a, b) => (b ? gcd(b, a % b) : a);
  return custom(el, {
    sync(s) {
      const { width: w, height: hh, preset } = s.canvas;
      const known = ALL_SIZES.find((p) => p.id === preset && p.w === w && p.h === hh);
      sel.value = known ? preset : 'custom';
      if (document.activeElement !== wIn) wIn.value = w;
      if (document.activeElement !== hIn) hIn.value = hh;
      const g = gcd(w, hh);
      const rw = w / g;
      const rh = hh / g;
      setText(ratio, rw <= 64 && rh <= 64 ? `${rw}:${rh}` : `${(w / hh).toFixed(2)}:1`);
      setHidden(frameRow, !(hh > w));
      const on = ['fit', 'fill'].includes(s.canvas.frame) ? s.canvas.frame : 'auto';
      frameBtns.forEach((b) => b.classList.toggle('active', b.dataset.v === on));
    },
  });
}

export function buildPanels({ store, ui, getLut, left, right }) {
  const all = [];
  const secById = new Map();
  const add = (container, sec) => {
    container.append(sec.el);
    all.push(...sec.controls);
    secById.set(sec.el.dataset.id, { sec, side: container === left ? 'left' : 'right' });
  };

  left.append(h('header', { class: 'view-head' }, h('div', { class: 'view-title-row' }, h('h2', { class: 'view-title' }, 'Design'))));
  add(left, section({ id: 'canvas', title: 'Canvas', items: [canvasSize(store)] }));

  const ge = gradientEditor(store, ui, getLut);
  add(left, section({
    id: 'colors', title: 'Colors', items: [
      keyAllColors(store, 'All colors', { hint: 'One keyframe for every color of the design' }),
      custom(ge.el, { sync: ge.sync }),
      select(store, {
        path: 'gradient.space', label: 'Blend space', hint: 'Color space used to mix between stops', options: [
          { value: 'oklab', label: 'OKLab (smooth)' },
          { value: 'oklch', label: 'OKLCH (vivid hues)' },
          { value: 'linear', label: 'Linear RGB (light)' },
          { value: 'srgb', label: 'sRGB (classic CSS)' },
        ],
      }),
      select(store, {
        path: 'gradient.easing', label: 'Easing', hint: 'Interpolation between neighbouring stops', options: [
          { value: 'linear', label: 'Linear' },
          { value: 'smooth', label: 'Smooth' },
          { value: 'smoother', label: 'Smoother' },
          { value: 'ease', label: 'Ease out' },
        ],
      }),
      keyAllColors(store, 'Cinematic palettes', { hint: 'Film-style color looks mapped onto your design by lightness. ◆ keyframes every color: then a palette picked at another moment animates the whole scene to it.' }),
      palettePicker(store, ui),
      keyAllColors(store, 'Colors from one color', { hint: 'Pick one color and get cinematic looks built around it, fitted to this design. ◆ keyframes every color first, so a look animates in.' }),
      oneColorPalettes(store),
      subhead('Colors from a picture', { hint: 'Take a palette from a photo, a screenshot or the image layer' }),
      picturePalettes(store),
    ],
  }));

  add(left, section({
    id: 'shape', title: 'Shape', items: [
      modeGrid(store),
      ...styleControls(store),
      slider(store, { path: 'shape.angle', label: 'Angle', min: 0, max: 360, step: 1, unit: '°', when: not('radial', 'mesh', 'noise', 'pools', ...STYLE_ONLY) }),
      slider(store, { path: 'shape.zoom', label: 'Scale', min: 0.1, max: 4, step: 0.01, when: not('mesh', 'pools', ...STYLE_ONLY) }),
      slider(store, { path: 'shape.twist', label: 'Twist', min: -8, max: 8, step: 0.05, when: is('spiral') }),
      slider(store, { path: 'shape.focalX', label: 'Focal X', min: -0.95, max: 0.95, step: 0.005, when: is('radial'), hint: 'Shifts the inner colors toward one side, like light falling on a ball' }),
      slider(store, { path: 'shape.focalY', label: 'Focal Y', min: -0.95, max: 0.95, step: 0.005, when: is('radial') }),
      select(store, {
        path: 'shape.combine', label: 'Combine X/Y', when: is('curves'), hint: 'How the X and Y curves blend into one gradient position', options: [
          { value: 'average', label: 'Mix' },
          { value: 'multiply', label: 'Multiply' },
          { value: 'screen', label: 'Screen' },
          { value: 'overlay', label: 'Overlay' },
          { value: 'hardLight', label: 'Hard light' },
          { value: 'softLight', label: 'Soft light' },
          { value: 'max', label: 'Lighten (max)' },
          { value: 'min', label: 'Darken (min)' },
          { value: 'difference', label: 'Difference' },
          { value: 'exclusion', label: 'Exclusion' },
          { value: 'add', label: 'Add' },
        ],
      }),
      slider(store, { path: 'shape.balance', label: 'X ↔ Y balance', min: 0, max: 1, step: 0.01, when: (s) => s.shape.mode === 'curves' && s.shape.combine === 'average' }),
      slider(store, { path: 'shape.meshSoftness', label: 'Point sharpness', min: 0.5, max: 4, step: 0.05, when: is('mesh'), hint: 'Low = creamy blends, high = defined cells' }),
      note('Drag the color dots on the canvas. Select a stop in Colors to recolor it.', { when: is('mesh') }),
      note('Each pool is a soft circle of the gradient: the last color at its middle, the first far from it. Where pools come close their colors run together.', { when: is('pools') }),
      ...poolControls(store),
      slider(store, { path: 'shape.noiseScale', label: 'Noise scale', min: 0.2, max: 6, step: 0.05, when: is('noise') }),
      slider(store, { path: 'shape.noiseDetail', label: 'Noise detail', min: 1, max: 8, step: 1, integer: true, when: is('noise') }),
      slider(store, { path: 'shape.cx', label: 'Focus X', min: 0, max: 1, step: 0.001, when: is('radial', 'conic', 'diamond', 'spiral') }),
      slider(store, { path: 'shape.cy', label: 'Focus Y', min: 0, max: 1, step: 0.001, when: is('radial', 'conic', 'diamond', 'spiral') }),
      subhead('Mapping', { when: not(...STYLE_ONLY) }),
      segmented(store, {
        path: 'shape.wrap', label: 'Edges', when: not(...STYLE_ONLY), hint: 'What happens past the ends of the gradient', options: [
          { value: 'clamp', label: 'Clamp' },
          { value: 'repeat', label: 'Repeat' },
          { value: 'mirror', label: 'Mirror' },
        ],
      }),
      slider(store, { path: 'shape.repeat', label: 'Repeat', min: 0.25, max: 10, step: 0.01, unit: '×', when: not('mesh', ...STYLE_ONLY) }),
      slider(store, { path: 'shape.offset', label: 'Offset', min: -1, max: 1, step: 0.001, when: not(...STYLE_ONLY) }),
      slider(store, { path: 'shape.bands', label: 'Bands', min: 0, max: 32, step: 1, integer: true, hint: 'Posterize into stripes (0 = off)', when: not(...SPOT_MODES), format: (v) => (v >= 2 ? String(v) : 'Off') }),
      slider(store, { path: 'shape.feather', label: 'Band feather', min: 0, max: 1, step: 0.01, when: (s) => !SPOT_MODES.includes(s.shape.mode) && s.shape.bands >= 2 }),
    ],
  }));

  const ce = curveEditor(store, getLut, ui);
  ui.curveEditor = ce;
  // X/Y curves shape Curves mode; in every other mode they bend the design by "Bend".
  const bends = (s) => s.shape.bendX > 0 || s.shape.bendY > 0;
  const cv = (s) => s.shape.mode === 'curves' || bends(s);
  const cvX = (s) => s.shape.mode === 'curves' || s.shape.bendX > 0;
  const cvY = (s) => s.shape.mode === 'curves' || s.shape.bendY > 0;
  add(left, section({
    id: 'curves', title: 'Curves', items: [
      custom(ce.el, { sync: ce.sync }),
      toggle(store, { path: 'shape.curveSmooth', label: 'Smooth curves', hint: 'Off: straight lines between points for sharper, graphic shapes' }),
      note('In this mode the X and Y curves bend the design: edit a curve (or raise its Bend) and the image follows it. The Tone curve recolors in every mode.', { when: (s) => s.shape.mode !== 'curves' && !bends(s) }),
      note('Press C (or Curves above the canvas) to drag the X and Y curves directly on the image.', { when: cv }),
      subhead('X curve'),
      slider(store, { path: 'shape.bendX', label: 'Bend', min: 0, max: 1, step: 0.005, when: not('curves'), hint: 'How strongly the X curve bends this design up and down. At 1 the image follows the curve exactly' }),
      slider(store, { path: 'shape.xAmount', label: 'Strength', min: 0, max: 2.5, step: 0.01, when: cvX, hint: 'Flattens (below 1) or exaggerates (above 1) the curve' }),
      slider(store, { path: 'shape.xRepeat', label: 'Repeat', min: 0.25, max: 8, step: 0.01, unit: '×', when: cvX, hint: 'Tiles the curve across the canvas (mirrored)' }),
      slider(store, { path: 'shape.xShift', label: 'Shift', min: -1, max: 1, step: 0.001, when: cvX }),
      subhead('Y curve'),
      slider(store, { path: 'shape.bendY', label: 'Bend', min: 0, max: 1, step: 0.005, when: not('curves'), hint: 'How strongly the Y curve bends this design sideways. At 1 the image follows the curve exactly' }),
      slider(store, { path: 'shape.yAmount', label: 'Strength', min: 0, max: 2.5, step: 0.01, when: cvY }),
      slider(store, { path: 'shape.yRepeat', label: 'Repeat', min: 0.25, max: 8, step: 0.01, unit: '×', when: cvY }),
      slider(store, { path: 'shape.yShift', label: 'Shift', min: -1, max: 1, step: 0.001, when: cvY }),
    ],
  }));

  // ---------------------------------------------------------------- right
  const rightSecs = [];
  const addR = (sec, chip) => {
    rightSecs.push({ sec, chip });
    add(right, sec);
    return sec;
  };

  addR(section({
    id: 'customize', title: 'Customize', hint: 'The most important controls for the current preset',
    badge: (s) => (s.preset ? 'Preset' : ''), items: customizeControls(store, ui),
  }), { label: 'Customize', active: (s) => !!s.preset });

  // Texture right under Customize, at the top of the right panel: one click from any preset.
  addR(section({
    id: 'texture', title: 'Texture', fresh: isNew('texture'),
    hint: 'Paper, crumpled paper, scratches, dust, old film, canvas or plaster over the whole design',
    badge: (s) => (s.texture.type !== 'none' && s.texture.amount > 0 ? textureLabel(s.texture.type) : 'Off'),
    items: textureControls(store),
  }), { label: 'Texture', active: (s) => s.texture.type !== 'none' && s.texture.amount > 0, fresh: isNew('texture') });

  addR(section({
    id: 'objects', title: 'Objects',
    badge: (s) => (s.elements.length ? `${s.elements.length}` : 'None'),
    items: objectControls(store, ui),
  }), { label: 'Objects', active: (s) => s.elements.some((e) => e.on) });

  addR(section({
    id: 'shapes', title: 'Shapes', fresh: isNew('shapes'),
    hint: 'Lines, boxes, circles, brackets and more, drawn over the background',
    badge: (s) => (s.shapes.length ? `${s.shapes.length}` : 'None'),
    items: shapeControls(store, ui),
  }), { label: 'Shapes', active: (s) => s.shapes.some((sh) => sh.on), fresh: isNew('shapes') });

  addR(section({
    id: 'shadows', title: 'Shadows', fresh: isNew('shadows'),
    hint: 'Soft shadows of leaves, a window or a shape, falling over the design',
    badge: (s) => (s.shadows.on && s.shadows.items.length ? `${s.shadows.items.length}` : 'Off'),
    items: shadowControls(store, ui),
  }), { label: 'Shadows', active: (s) => s.shadows.on && s.shadows.items.some((it) => it.on), fresh: isNew('shadows') });

  addR(section({
    id: 'image', title: 'Image',
    badge: (s) => (s.image.asset && s.image.on ? (s.image.place === 'over' ? 'On top' : 'Behind glass') : 'Off'),
    items: imageLayerControls(store),
  }), { label: 'Image', active: (s) => !!s.image.asset && s.image.on });

  addR(section({
    id: 'text', title: 'Text', fresh: isNew('more-text'),
    badge: (s) => (s.text.on ? (s.text.place === 'over' ? 'On top' : 'Behind glass') : 'Off'),
    items: [...textLayerControls(store), ...textBlockControls(store, ui)],
  }), { label: 'Text', active: (s) => s.text.on, fresh: isNew('more-text') });

  addR(section({
    id: 'warp', title: 'Warp', fresh: isNew('motion-blur'), badge: (s) => (s.distort.warp > 0 || s.distort.liquid > 0 ? 'On' : 'Off'), items: [
      slider(store, { path: 'distort.warp', label: 'Warp', min: 0, max: 1.5, step: 0.01, hint: 'Domain-warped fractal noise' }),
      slider(store, { path: 'distort.liquid', label: 'Liquid', min: 0, max: 1.5, step: 0.01, hint: 'Second warp pass for marbled, fluid folds' }),
      slider(store, { path: 'distort.warpScale', label: 'Scale', min: 0.2, max: 6, step: 0.01 }),
      slider(store, { path: 'distort.warpDetail', label: 'Detail', min: 1, max: 8, step: 1, integer: true, hint: 'Noise octaves' }),
      slider(store, { path: 'distort.flow', label: 'Flow', min: 0, max: 1.5, step: 0.01, hint: 'Advects fine detail along the larger currents' }),
      slider(store, { path: 'distort.warpStretch', label: 'Stretch', min: 0, max: 3, step: 0.01, when: (s) => s.distort.warp > 0 || s.distort.liquid > 0, hint: 'Pulls the folds into long strands, like silk, flames or smoke' }),
      slider(store, { path: 'distort.warpStretchAngle', label: 'Stretch direction', min: 0, max: 180, step: 1, unit: '°', when: (s) => (s.distort.warp > 0 || s.distort.liquid > 0) && s.distort.warpStretch > 0 }),
      slider(store, { path: 'distort.seed', label: 'Seed', min: 0, max: 999, step: 1, integer: true }),
      subhead('Blur'),
      slider(store, { path: 'distort.blur', label: 'Blur', min: 0, max: 1, step: 0.005, hint: 'Smooth, lens-like blur of the whole background (objects too). Patterns, dots and grain stay sharp' }),
      slider(store, { path: 'distort.blurFocus', label: 'Keep focus sharp', min: 0, max: 1, step: 0.01, when: (s) => s.distort.blur > 0, hint: 'Keeps the area around the focus point sharp, like a shallow depth of field' }),
      slider(store, { path: 'distort.motionBlur', label: 'Motion blur', min: 0, max: 1, step: 0.005, hint: 'Streaks the whole background along one direction, like a camera swept past it' }),
      segmented(store, {
        path: 'distort.motionMode', label: 'Camera move', when: (s) => s.distort.motionBlur > 0,
        hint: 'Swept along a line, zoomed in during the exposure, or turned around a point', options: [
          { value: 'line', label: 'Sweep' }, { value: 'zoom', label: 'Zoom' }, { value: 'spin', label: 'Spin' },
        ],
      }),
      slider(store, { path: 'distort.motionAngle', label: 'Motion direction', min: 0, max: 180, step: 1, unit: '°', when: (s) => s.distort.motionBlur > 0 && s.distort.motionMode === 'line' }),
      slider(store, { path: 'distort.motionX', label: 'Center X', min: 0, max: 1, step: 0.001, when: (s) => s.distort.motionBlur > 0 && s.distort.motionMode !== 'line' }),
      slider(store, { path: 'distort.motionY', label: 'Center Y', min: 0, max: 1, step: 0.001, when: (s) => s.distort.motionBlur > 0 && s.distort.motionMode !== 'line' }),
    ],
  }), { label: 'Warp', active: (s) => s.distort.warp > 0 || s.distort.liquid > 0 || s.distort.blur > 0 || s.distort.motionBlur > 0 });

  addR(section({
    id: 'distort', title: 'Distort', open: false,
    badge: (s) => { const d = s.distort; const n = [d.swirl !== 0, d.waves > 0, d.ripple > 0, d.burst > 0, d.kaleido >= 2, d.pixelate > 0, d.mirror !== 'off'].filter(Boolean).length; return n ? `${n} on` : 'Off'; },
    items: [
      subhead('Mirror'),
      select(store, {
        path: 'distort.mirror', label: 'Mirror', hint: 'Reflect one half of the image onto the other', options: [
          { value: 'off', label: 'Off' },
          { value: 'down', label: 'Top onto bottom' },
          { value: 'up', label: 'Bottom onto top' },
          { value: 'right', label: 'Left onto right' },
          { value: 'left', label: 'Right onto left' },
          { value: 'twin', label: 'Twin (opposite the focus)' },
        ],
      }),
      slider(store, { path: 'distort.mirrorPos', label: 'Mirror line', min: 0, max: 1, step: 0.001, when: (s) => s.distort.mirror !== 'off' }),
      slider(store, { path: 'distort.mirrorAngle', label: 'Mirror angle', min: -90, max: 90, step: 0.5, unit: '°', when: (s) => s.distort.mirror !== 'off', hint: 'Tilts the mirror line' }),
      note('Twin reflects the half that faces the focus point, so whatever sits at the focus reappears on the opposite side. Drag the focus point to move both.', { when: (s) => s.distort.mirror === 'twin' }),
      slider(store, { path: 'distort.mirrorStretch', label: 'Reflection scale', min: 0.3, max: 3, step: 0.01, when: (s) => s.distort.mirror !== 'off', hint: 'Above 1 compresses the reflection, below 1 stretches it' }),
      subhead('Swirl'),
      slider(store, { path: 'distort.swirl', label: 'Swirl', min: -1, max: 1, step: 0.005 }),
      slider(store, { path: 'distort.swirlRadius', label: 'Radius', min: 0.05, max: 1.5, step: 0.01, when: (s) => s.distort.swirl !== 0 }),
      subhead('Waves'),
      slider(store, { path: 'distort.waves', label: 'Waves', min: 0, max: 1.5, step: 0.01 }),
      slider(store, { path: 'distort.wavesFreq', label: 'Frequency', min: 0.2, max: 20, step: 0.05, when: (s) => s.distort.waves > 0 }),
      slider(store, { path: 'distort.wavesAngle', label: 'Direction', min: 0, max: 360, step: 1, unit: '°', when: (s) => s.distort.waves > 0 }),
      subhead('Ripple'),
      slider(store, { path: 'distort.ripple', label: 'Ripple', min: 0, max: 1.5, step: 0.01 }),
      slider(store, { path: 'distort.rippleFreq', label: 'Rings', min: 0.5, max: 30, step: 0.1, when: (s) => s.distort.ripple > 0 }),
      subhead('Burst'),
      slider(store, { path: 'distort.burst', label: 'Burst', min: 0, max: 2, step: 0.01, hint: 'Splashes the design outward in sharp spikes around the focus point, like ink on paper' }),
      slider(store, { path: 'distort.burstSpikes', label: 'Spikes', min: 2, max: 60, step: 1, integer: true, when: (s) => s.distort.burst > 0 }),
      slider(store, { path: 'distort.burstSharp', label: 'Sharpness', min: 0, max: 1, step: 0.01, when: (s) => s.distort.burst > 0, hint: 'Higher values make fewer, thinner spikes' }),
      subhead('Kaleidoscope'),
      slider(store, { path: 'distort.kaleido', label: 'Segments', min: 0, max: 24, step: 1, integer: true, format: (v) => (v >= 2 ? String(v) : 'Off') }),
      slider(store, { path: 'distort.kaleidoAngle', label: 'Rotation', min: 0, max: 360, step: 1, unit: '°', when: (s) => s.distort.kaleido >= 2 }),
      subhead('Pixelate'),
      slider(store, { path: 'distort.pixelate', label: 'Cell size', min: 0, max: 120, step: 1, unit: 'px', format: (v) => (v > 0 ? String(v) : 'Off') }),
      note('Swirl, ripple, burst and kaleidoscope use the focus point. Drag it on the canvas.'),
    ],
  }), { label: 'Distort', active: (s) => { const d = s.distort; return d.swirl !== 0 || d.waves > 0 || d.ripple > 0 || d.burst > 0 || d.kaleido >= 2 || d.pixelate > 0 || d.mirror !== 'off'; } });

  // ---- Glass
  const glassOn = (s) => s.glass.style !== 'none';
  const glassIs = (...st) => (s) => st.includes(s.glass.style);
  const masked = (s) => glassOn(s) && s.glass.maskShape !== 'none';
  const maskIs = (...shapes) => (s) => glassOn(s) && shapes.includes(s.glass.maskShape);
  addR(section({
    id: 'glass', title: 'Glass', badge: (s) => (glassOn(s) ? `${GLASS_STYLES.find((g) => g.value === s.glass.style)?.label}${masked(s) ? ` · ${MASK_SHAPES.find((m) => m.value === s.glass.maskShape)?.label}` : ''}` : 'Off'), items: [
      choices(store, {
        path: 'glass.style', columns: 4, options: GLASS_STYLES,
        onPick: (v) => store.update((s) => {
          s.glass.style = v;
          if (v !== 'none' && v !== 'clear' && s.glass.strength <= 0) s.glass.strength = 0.6;
          // A clear pane only shows through its mask: start it as a frosted card.
          if (v === 'clear' && s.glass.maskShape === 'none') {
            Object.assign(s.glass, { maskShape: 'card', maskBlur: Math.max(s.glass.maskBlur, 0.35), maskTint: Math.max(s.glass.maskTint, 0.08), maskRim: Math.max(s.glass.maskRim, 0.6), maskShadow: Math.max(s.glass.maskShadow, 0.3) });
          }
        }, { path: 'glass' }),
      }),
      note('Pick a glass style to place a glass pane over your background. Clear is a flat pane: combine it with a mask for a frosted glass card.', { when: (s) => !glassOn(s) }),

      subhead('Mask', { when: glassOn, hint: 'Limit the glass to a shape: a card, a circle, a band or one side of a line' }),
      segmented(store, { path: 'glass.maskShape', options: MASK_SHAPES, when: glassOn }),
      slider(store, { path: 'glass.maskX', label: 'Position X', min: -0.25, max: 1.25, step: 0.001, when: masked }),
      slider(store, { path: 'glass.maskY', label: 'Position Y', min: -0.25, max: 1.25, step: 0.001, when: masked }),
      slider(store, { path: 'glass.maskW', label: 'Width', min: 0.02, max: 4, step: 0.005, when: maskIs('card', 'circle'), hint: 'Relative to the canvas height' }),
      slider(store, { path: 'glass.maskH', label: 'Height', min: 0.02, max: 3, step: 0.005, when: maskIs('card', 'circle') }),
      slider(store, { path: 'glass.maskH', label: 'Band width', min: 0.01, max: 2, step: 0.005, when: maskIs('band') }),
      slider(store, { path: 'glass.maskRadius', label: 'Corner radius', min: 0, max: 1, step: 0.002, when: maskIs('card') }),
      slider(store, { path: 'glass.maskAngle', label: 'Rotation', min: -180, max: 180, step: 0.5, unit: '°', when: masked }),
      slider(store, { path: 'glass.maskFeather', label: 'Feather', min: 0, max: 1, step: 0.002, when: masked, hint: 'Soft edge. Large values on Split make a gradual fade into glass' }),
      toggle(store, { path: 'glass.maskInvert', label: 'Invert (glass outside the shape)', when: masked }),
      subhead('Pane', { when: glassOn, hint: 'The surface of the glass: blur, tint, lit edge and shadow' }),
      slider(store, { path: 'glass.maskBlur', label: 'Frosted blur', min: 0, max: 1, step: 0.005, when: glassOn, hint: 'Blurs the background behind the glass, like frosted glass' }),
      slider(store, { path: 'glass.maskTint', label: 'Tint', min: 0, max: 1, step: 0.005, when: glassOn }),
      color(store, { path: 'glass.maskTintColor', label: 'Tint color', when: (s) => glassOn(s) && s.glass.maskTint > 0 }),
      slider(store, { path: 'glass.maskRim', label: 'Rim light', min: 0, max: 3, step: 0.01, when: masked, hint: 'A thin lit edge, brighter where it faces the light (top left)' }),
      color(store, { path: 'glass.maskRimColor', label: 'Rim color', when: (s) => masked(s) && s.glass.maskRim > 0 }),
      slider(store, { path: 'glass.maskRefract', label: 'Edge refraction', min: 0, max: 1.5, step: 0.01, when: masked, hint: 'Bends the background along the inside of the edge, like thick liquid glass' }),
      slider(store, { path: 'glass.maskBevel', label: 'Edge width', min: 0.005, max: 0.3, step: 0.001, when: (s) => masked(s) && s.glass.maskRefract > 0 }),
      slider(store, { path: 'glass.maskShadow', label: 'Shadow', min: 0, max: 1, step: 0.01, when: (s) => masked(s) && !s.glass.maskInvert, hint: 'A soft shadow under the pane' }),
      slider(store, { path: 'glass.maskSheen', label: 'Top light', min: 0, max: 1.5, step: 0.01, when: masked, hint: 'Light from above: the pane glows in its tint along the top and darkens toward the bottom, like dark glass' }),
      note('Drag the square handle on the canvas to move the glass, and the round corner handle to resize it.', { when: masked }),

      subhead('Texture', { when: (s) => glassOn(s) && !glassIs('clear')(s) }),
      slider(store, { path: 'glass.strength', label: 'Refraction', min: 0, max: 2, step: 0.01, when: (s) => glassOn(s) && !glassIs('clear')(s), hint: 'How strongly the glass bends the image behind it' }),
      slider(store, { path: 'glass.count', label: 'Density', min: 1, max: 160, step: 1, integer: true, when: (s) => glassOn(s) && !glassIs('clear')(s), hint: 'Ribs, rings or cells per canvas height' }),
      slider(store, { path: 'glass.angle', label: 'Angle', min: 0, max: 180, step: 1, unit: '°', when: (s) => glassOn(s) && !glassIs('rings', 'frosted', 'clear')(s) }),
      slider(store, { path: 'glass.curve', label: 'Lens curve', min: 0, max: 1.5, step: 0.01, when: (s) => glassOn(s) && !glassIs('frosted', 'clear')(s), hint: 'Shape of each lens: flat to strongly curved (bubble size for Bubbles)' }),
      slider(store, { path: 'glass.wave', label: 'Wave', min: 0, max: 1.5, step: 0.01, when: glassIs('waves') }),
      slider(store, { path: 'glass.wave', label: 'Slide', min: 0, max: 1.5, step: 0.01, when: glassIs('reeded'), hint: 'Slides each reed along its length, so the picture steps from reed to reed' }),
      slider(store, { path: 'glass.irregular', label: 'Irregular', min: 0, max: 1, step: 0.01, when: glassIs('ribs', 'waves', 'rings', 'tiles', 'diamonds'), hint: 'Uneven, hand-made widths' }),
      slider(store, { path: 'glass.irregular', label: 'Uneven slide', min: 0, max: 1, step: 0.01, when: (s) => glassIs('reeded')(s) && s.glass.wave > 0, hint: 'Some reeds slide more than others' }),
      slider(store, { path: 'glass.tilt', label: 'View angle', min: -1, max: 1, step: 0.01, when: glassIs('reeded'), hint: 'Looks at the reeds from one side: one edge of each reed bends hard, the other gently' }),
      slider(store, { path: 'glass.spire', label: 'Spires', min: 0, max: 1.5, step: 0.01, when: glassIs('reeded'), hint: 'Draws soft edges behind the glass into tall thin spikes at each seam' }),
      subhead('Light', { when: (s) => glassOn(s) && !glassIs('clear')(s) }),
      slider(store, { path: 'glass.light', label: 'Highlight', min: -1, max: 1, step: 0.01, when: (s) => glassOn(s) && !glassIs('frosted', 'clear')(s) }),
      slider(store, { path: 'glass.shadow', label: 'Edge shadow', min: 0, max: 1, step: 0.01, when: (s) => glassOn(s) && !glassIs('frosted', 'clear')(s) }),
      slider(store, { path: 'glass.frost', label: 'Frost', min: 0, max: 1, step: 0.01, when: glassOn, hint: 'Frosted, sandblasted scatter' }),
      slider(store, { path: 'glass.dispersion', label: 'Dispersion', min: 0, max: 1, step: 0.01, when: glassOn, hint: 'Rainbow color fringes at the glass edges' }),
      slider(store, { path: 'glass.drift', label: 'Drift', min: -6, max: 6, step: 1, integer: true, unit: '/loop', when: (s) => glassOn(s) && !glassIs('frosted', 'clear')(s), hint: 'Glass slides (or shards shimmer) a whole number of times per loop' }),
      slider(store, { path: 'glass.slideSpeed', label: 'Slide motion', min: -4, max: 4, step: 1, integer: true, unit: '/loop', when: (s) => glassIs('reeded')(s) && s.output === 'motion' && s.glass.wave > 0, hint: 'The slide travels across the reeds as a wave, a whole number of times per loop' }),
      slider(store, { path: 'glass.sway', label: 'Sway', min: 0, max: 0.15, step: 0.001, when: (s) => glassIs('reeded')(s) && s.output === 'motion', hint: 'The light behind the glass sways in a figure of eight, so its lines roll through the reeds' }),
      slider(store, { path: 'glass.swayCycles', label: 'Sway cycles', min: 1, max: 4, step: 1, integer: true, unit: '/loop', when: (s) => glassIs('reeded')(s) && s.output === 'motion' && s.glass.sway > 0 }),
      note('Looking for a single glass ball? Add a Lens orb in Objects: it has its own position and motion.', { when: glassOn }),
    ],
  }), { label: 'Glass', active: glassOn });

  // ---- Pattern layers
  const L = (k) => () => `patterns.${ui.patternLayer}.${k}`;
  const lay = (s) => s.patterns[ui.patternLayer];
  const hasLayer = (s) => !!lay(s);
  const lt = (...types) => (s) => hasLayer(s) && types.includes(lay(s).type);
  const ltNot = (...types) => (s) => hasLayer(s) && !types.includes(lay(s).type);
  const LINE_TYPES = ['grid', 'lines', 'waves', 'hex', 'rings', 'perspective', 'crosshatch', 'zigzag', 'triangles', 'contours', 'marks'];
  const layerDef = (k) => defaultPatternLayer()[k];
  const LS = (k, o) => slider(store, { path: L(k), def: layerDef(k), ...o });
  addR(section({
    id: 'pattern', title: 'Pattern', fresh: isNew('grid-marks'), badge: (s) => (s.patterns.length ? `${s.patterns.length} layer${s.patterns.length > 1 ? 's' : ''}` : 'Off'), items: [
      patternLayers(store, ui),
      note('Stack up to 4 pattern layers (grids, dots, lines, contours and more) on any preset.', { when: (s) => !s.patterns.length }),
      select(store, { path: L('type'), label: 'Type', options: PATTERN_TYPES, when: hasLayer }),
      toggle(store, { path: L('on'), label: 'Visible', when: hasLayer }),
      color(store, { path: L('color'), label: 'Color', when: hasLayer }),
      select(store, { path: L('blend'), label: 'Blend', options: BLEND_OPTIONS, when: hasLayer }),
      LS('opacity', { label: 'Opacity', min: 0, max: 1, step: 0.01, when: hasLayer }),
      subhead('Size & position', { when: hasLayer }),
      LS('scale', { label: 'Cell size', min: 2, max: 240, step: 0.5, unit: 'px', when: ltNot('contours'), hint: 'Size of one grid cell / tile' }),
      LS('scale', { label: 'Line count', min: 2, max: 200, step: 1, when: lt('contours') }),
      LS('aspect', { label: 'Cell ratio', min: 0.2, max: 5, step: 0.01, when: ltNot('contours', 'rings', 'perspective', 'scanlines', 'halftone'), hint: 'Cell height ÷ width. Stretches cells into rectangles' }),
      LS('weight', { label: 'Line width', min: 0, max: 1, step: 0.005, when: lt(...LINE_TYPES) }),
      LS('weight', { label: 'Weight', min: 0, max: 1, step: 0.005, when: ltNot(...LINE_TYPES) }),
      LS('rotation', { label: 'Rotation', min: -180, max: 180, step: 0.5, unit: '°', when: ltNot('contours', 'rings') }),
      LS('offsetX', { label: 'Position X', min: -1200, max: 1200, step: 0.5, unit: 'px', when: ltNot('contours') }),
      LS('offsetY', { label: 'Position Y', min: -1200, max: 1200, step: 0.5, unit: 'px', when: ltNot('contours', 'perspective') }),
      LS('horizon', { label: 'Horizon', min: 0, max: 1, step: 0.005, when: lt('perspective'), hint: 'Height of the horizon line (0 = top)' }),
      segmented(store, { path: L('markShape'), label: 'Marks', options: MARK_SHAPES, when: lt('marks'), hint: 'What sits where the lines of a grid of this cell size cross' }),
      LS('markSize', { label: 'Mark size', min: 0.005, max: 0.5, step: 0.001, when: lt('marks'), hint: 'Length of each arm (or a dot\'s radius), as a share of a cell. Add a Grid layer with the same cell size for lines between them' }),
      subhead('Line details', { when: lt('grid', 'lines', 'perspective', 'hex', 'rings', 'crosshatch', 'zigzag', 'triangles', 'waves', 'contours') }),
      LS('subdiv', { label: 'Subdivisions', min: 0, max: 10, step: 1, integer: true, format: (v) => (v >= 2 ? String(v) : 'Off'), when: lt('grid', 'lines', 'perspective'), hint: 'Minor lines inside every cell' }),
      LS('minor', { label: 'Minor line opacity', min: 0, max: 1, step: 0.01, when: (s) => lt('grid', 'lines', 'perspective')(s) && lay(s).subdiv >= 2 }),
      LS('subdiv', { label: 'Ring count', min: 0, max: 60, step: 1, integer: true, format: (v) => (v >= 1 ? String(v) : 'Endless'), when: lt('rings'), hint: 'Draw only this many rings, as a band of arcs' }),
      LS('horizon', { label: 'First ring', min: 0, max: 60, step: 0.1, when: (s) => lt('rings')(s) && lay(s).subdiv >= 1, hint: 'How far from the center the band starts, in rings' }),
      LS('minor', { label: 'Fade outward', min: 0, max: 1, step: 0.01, when: (s) => lt('rings')(s) && lay(s).subdiv >= 1, hint: 'Outer rings of the band get fainter' }),
      LS('dash', { label: 'Dashes', min: 0, max: 0.9, step: 0.01, format: (v) => (v > 0 ? v.toFixed(2) : 'Solid'), when: lt('grid', 'lines', 'perspective') }),
      LS('glow', { label: 'Glow', min: 0, max: 1.5, step: 0.01, when: lt(...LINE_TYPES), hint: 'Soft neon halo around the lines' }),
      LS('fade', { label: 'Edge fade', min: 0, max: 1, step: 0.01, when: ltNot('perspective') }),
      LS('fade', { label: 'Horizon fade', min: 0, max: 1, step: 0.01, when: lt('perspective') }),
      subhead('Warp', { when: hasLayer }),
      LS('warp', { label: 'Warp', min: 0, max: 2, step: 0.01, when: hasLayer, hint: 'Bends the lines into smooth, flowing waves' }),
      LS('warpScale', { label: 'Warp size', min: 0.15, max: 4, step: 0.01, when: (s) => hasLayer(s) && lay(s).warp > 0, hint: 'Small values give tight ripples, large values slow, wide bends' }),
      LS('warpSpeed', { label: 'Warp motion', min: 0, max: 4, step: 1, integer: true, format: (v) => (v > 0 ? String(v) : 'Still'), when: (s) => hasLayer(s) && lay(s).warp > 0 && s.output === 'motion', hint: 'How fast the bends flow (loops seamlessly)' }),
      subhead('Animation', { when: (s) => hasLayer(s) && s.output === 'motion' }),
      LS('scrollX', { label: 'Scroll X', min: -8, max: 8, step: 1, integer: true, unit: 'cells', when: (s) => ltNot('contours', 'rings')(s) && s.output === 'motion' }),
      LS('scrollY', { label: 'Scroll Y', min: -8, max: 8, step: 1, integer: true, unit: 'cells', when: (s) => ltNot('rings', 'contours')(s) && s.output === 'motion' }),
      LS('scrollY', { label: 'Expand', min: -8, max: 8, step: 1, integer: true, when: (s) => lt('rings', 'contours')(s) && s.output === 'motion', hint: 'Rings or contour lines travel outward' }),
      LS('spin', { label: 'Spin', min: -4, max: 4, step: 1, integer: true, unit: 'turns', when: (s) => ltNot('contours', 'rings')(s) && s.output === 'motion' }),
      LS('pulse', { label: 'Pulse', min: 0, max: 1, step: 0.01, when: (s) => hasLayer(s) && s.output === 'motion', hint: 'Opacity breathes in and out' }),
      LS('pulseSpeed', { label: 'Pulse speed', min: 1, max: 8, step: 1, integer: true, when: (s) => hasLayer(s) && s.output === 'motion' && lay(s).pulse > 0 }),
    ],
  }), { label: 'Pattern', active: (s) => s.patterns.some((l) => l.on) });

  // ---- Dots
  const dotsOn = (s) => s.dots.on;
  const motion = (s) => s.output === 'motion';
  addR(section({
    id: 'dots', title: 'Dots', fresh: isNew('dot-wave'), badge: (s) => (s.dots.on ? DOT_LAYOUTS.find((d) => d.value === s.dots.layout)?.label : 'Off'), items: [
      toggle(store, { path: 'dots.on', label: 'Show dots' }),
      choices(store, { path: 'dots.layout', label: 'Layout', columns: 4, options: DOT_LAYOUTS, when: dotsOn }),
      choices(store, { path: 'dots.shape', label: 'Shape', columns: 3, options: DOT_SHAPES, when: dotsOn }),
      segmented(store, { path: 'dots.colorMode', label: 'Color', when: dotsOn, options: [{ value: 'solid', label: 'Solid color' }, { value: 'image', label: 'From background' }] }),
      color(store, { path: 'dots.color', label: 'Dot color', when: (s) => dotsOn(s) && s.dots.colorMode === 'solid' }),
      select(store, { path: 'dots.blend', label: 'Blend', options: BLEND_OPTIONS, when: dotsOn }),
      slider(store, { path: 'dots.opacity', label: 'Opacity', min: 0, max: 1, step: 0.01, when: dotsOn }),
      subhead('Size & position', { when: dotsOn }),
      slider(store, { path: 'dots.spacing', label: 'Spacing', min: 4, max: 200, step: 0.5, unit: 'px', when: dotsOn }),
      slider(store, { path: 'dots.aspect', label: 'Row spacing', min: 0.25, max: 4, step: 0.01, when: dotsOn, hint: 'Row spacing relative to column spacing (ring spacing for Radial)' }),
      slider(store, { path: 'dots.size', label: 'Dot size', min: 0.02, max: 1.4, step: 0.005, when: dotsOn }),
      slider(store, { path: 'dots.sizeVar', label: 'Size variation', min: 0, max: 1, step: 0.01, when: dotsOn }),
      slider(store, { path: 'dots.jitter', label: 'Position jitter', min: 0, max: 1, step: 0.01, when: dotsOn, hint: 'Random offset of each dot' }),
      slider(store, { path: 'dots.density', label: 'Density', min: 0.02, max: 1, step: 0.01, when: dotsOn, hint: 'Share of dots that are drawn' }),
      slider(store, { path: 'dots.rotation', label: 'Rotation', min: -180, max: 180, step: 0.5, unit: '°', when: dotsOn }),
      slider(store, { path: 'dots.offsetX', label: 'Position X', min: -400, max: 400, step: 0.5, unit: 'px', when: dotsOn }),
      slider(store, { path: 'dots.offsetY', label: 'Position Y', min: -400, max: 400, step: 0.5, unit: 'px', when: dotsOn }),
      subhead('Look', { when: dotsOn }),
      slider(store, { path: 'dots.softness', label: 'Softness', min: 0, max: 1, step: 0.01, when: dotsOn, hint: 'Blurry, glowing edges' }),
      slider(store, { path: 'dots.halftone', label: 'Halftone', min: 0, max: 1, step: 0.01, when: dotsOn, hint: 'Dot size follows the brightness of the background' }),
      toggle(store, { path: 'dots.invert', label: 'Bigger dots in light areas', when: (s) => dotsOn(s) && s.dots.halftone > 0 }),
      toggle(store, { path: 'dots.paper', label: 'On paper', when: dotsOn, hint: 'The space between the dots is a paper color, so the background shows only through the dots: a print. With Halftone and “From background” it prints your gradient in dots' }),
      color(store, { path: 'dots.paperColor', label: 'Paper', when: (s) => dotsOn(s) && s.dots.paper }),
      slider(store, { path: 'dots.matte', label: 'Background dim', min: 0, max: 1, step: 0.01, when: dotsOn, hint: 'Darkens the space between dots. With “From background” it makes an LED-screen look' }),
      slider(store, { path: 'dots.fade', label: 'Edge fade', min: 0, max: 1, step: 0.01, when: dotsOn }),
      subhead('Wave edge', { when: dotsOn }),
      segmented(store, { path: 'dots.edge', label: 'Edge', when: dotsOn, hint: 'Dots only below (or above) a wavy line that moves like a sound wave', options: [
        { value: 'none', label: 'Off' }, { value: 'below', label: 'Dots below' }, { value: 'above', label: 'Dots above' },
      ] }),
      slider(store, { path: 'dots.edgeLevel', label: 'Line height', min: 0, max: 1, step: 0.005, when: (s) => dotsOn(s) && s.dots.edge !== 'none', hint: 'Where the line sits: 0 is the top of the canvas, 1 the bottom' }),
      slider(store, { path: 'dots.edgeHeight', label: 'Wave height', min: 0, max: 0.4, step: 0.001, when: (s) => dotsOn(s) && s.dots.edge !== 'none' }),
      slider(store, { path: 'dots.edgeDetail', label: 'Wave detail', min: 0.3, max: 12, step: 0.1, when: (s) => dotsOn(s) && s.dots.edge !== 'none', hint: 'Few long swells or many small ripples' }),
      slider(store, { path: 'dots.edgeSoft', label: 'Edge softness', min: 0, max: 1, step: 0.01, when: (s) => dotsOn(s) && s.dots.edge !== 'none', hint: 'Dots grow smaller toward the line' }),
      slider(store, { path: 'dots.edgeSpeed', label: 'Wave motion', min: 0, max: 4, step: 1, integer: true, format: (v) => (v > 0 ? `${v}×` : 'Still'), when: (s) => dotsOn(s) && s.dots.edge !== 'none' && motion(s), hint: 'How many times the wave rolls per loop (loops seamlessly)' }),
      subhead('Warp', { when: dotsOn }),
      slider(store, { path: 'dots.warp', label: 'Warp', min: 0, max: 2, step: 0.01, when: dotsOn, hint: 'Bends the rows of dots into smooth, flowing waves' }),
      slider(store, { path: 'dots.warpScale', label: 'Warp size', min: 0.15, max: 4, step: 0.01, when: (s) => dotsOn(s) && s.dots.warp > 0, hint: 'Small values give tight ripples, large values slow, wide bends' }),
      slider(store, { path: 'dots.warpSpeed', label: 'Warp motion', min: 0, max: 4, step: 1, integer: true, format: (v) => (v > 0 ? String(v) : 'Still'), when: (s) => dotsOn(s) && s.dots.warp > 0 && motion(s), hint: 'How fast the bends flow (loops seamlessly)' }),
      subhead('Animation', { when: (s) => dotsOn(s) && motion(s) }),
      slider(store, { path: 'dots.flicker', label: 'Flicker', min: 0, max: 1, step: 0.01, when: (s) => dotsOn(s) && motion(s) }),
      slider(store, { path: 'dots.flickerSpeed', label: 'Flicker speed', min: 1, max: 10, step: 1, integer: true, when: (s) => dotsOn(s) && motion(s) && s.dots.flicker > 0 }),
      slider(store, { path: 'dots.wave', label: 'Wave', min: 0, max: 1, step: 0.01, when: (s) => dotsOn(s), hint: 'Rings of bigger and smaller dots around the focus point' }),
      slider(store, { path: 'dots.waveFreq', label: 'Wave rings', min: 0.5, max: 16, step: 0.1, when: (s) => dotsOn(s) && s.dots.wave > 0 }),
      slider(store, { path: 'dots.waveSpeed', label: 'Wave travel', min: -6, max: 6, step: 1, integer: true, when: (s) => dotsOn(s) && motion(s) && s.dots.wave > 0 }),
      slider(store, { path: 'dots.scrollX', label: 'Scroll X', min: -8, max: 8, step: 1, integer: true, unit: 'cells', when: (s) => dotsOn(s) && motion(s) && s.dots.layout !== 'radial' }),
      slider(store, { path: 'dots.scrollX', label: 'Orbit', min: -8, max: 8, step: 1, integer: true, when: (s) => dotsOn(s) && motion(s) && s.dots.layout === 'radial' }),
      slider(store, { path: 'dots.scrollY', label: 'Scroll Y', min: -8, max: 8, step: 1, integer: true, unit: 'cells', when: (s) => dotsOn(s) && motion(s) && s.dots.layout !== 'radial' }),
    ],
  }), { label: 'Dots', active: dotsOn, fresh: isNew('dot-wave') });

  // ---- Glitter
  const glitterOn = (s) => s.glitter.amount > 0;
  addR(section({
    id: 'glitter', title: 'Glitter', badge: (s) => (glitterOn(s) ? 'On' : 'Off'), items: [
      slider(store, { path: 'glitter.amount', label: 'Density', min: 0, max: 1, step: 0.005, format: (v) => (v > 0 ? v.toFixed(3) : 'Off') }),
      choices(store, { path: 'glitter.shape', label: 'Sparkle', columns: 3, options: GLITTER_SHAPES, when: glitterOn }),
      color(store, { path: 'glitter.color', label: 'Color', when: glitterOn }),
      slider(store, { path: 'glitter.tint', label: 'Pick up background', min: 0, max: 1, step: 0.01, when: glitterOn, hint: 'Mixes the sparkle color with the colors underneath' }),
      slider(store, { path: 'glitter.spacing', label: 'Spacing', min: 4, max: 200, step: 1, unit: 'px', when: glitterOn }),
      slider(store, { path: 'glitter.size', label: 'Size', min: 0.3, max: 12, step: 0.05, when: glitterOn }),
      slider(store, { path: 'glitter.variation', label: 'Size variation', min: 0, max: 1, step: 0.01, when: glitterOn }),
      slider(store, { path: 'glitter.rays', label: 'Ray length', min: 0, max: 2, step: 0.01, when: (s) => glitterOn(s) && ['star', 'star6', 'cross', 'diamond'].includes(s.glitter.shape) }),
      slider(store, { path: 'glitter.angle', label: 'Ray angle', min: 0, max: 90, step: 0.5, unit: '°', when: (s) => glitterOn(s) && ['star', 'star6', 'cross', 'diamond'].includes(s.glitter.shape) }),
      slider(store, { path: 'glitter.brightness', label: 'Brightness', min: 0, max: 4, step: 0.01, when: glitterOn }),
      slider(store, { path: 'glitter.twinkle', label: 'Twinkle speed', min: 0, max: 8, step: 1, integer: true, format: (v) => (v > 0 ? String(v) : 'Static'), when: (s) => glitterOn(s) && motion(s) }),
      slider(store, { path: 'glitter.flicker', label: 'Twinkle depth', min: 0, max: 1, step: 0.01, when: (s) => glitterOn(s) && motion(s) && s.glitter.twinkle > 0 }),
    ],
  }), { label: 'Glitter', active: glitterOn });

  addR(section({
    id: 'grain', title: 'Grain', badge: (s) => (s.effects.grain > 0 || s.effects.stipple > 0 ? 'On' : 'Off'), items: [
      slider(store, { path: 'effects.grain', label: 'Grain', min: 0, max: 1, step: 0.005 }),
      slider(store, { path: 'effects.grainSize', label: 'Grain size', min: 0.5, max: 8, step: 0.1, when: (s) => s.effects.grain > 0 }),
      select(store, { path: 'effects.grainBlend', label: 'Blend', options: BLEND_OPTIONS, when: (s) => s.effects.grain > 0 }),
      toggle(store, { path: 'effects.grainMono', label: 'Monochrome', when: (s) => s.effects.grain > 0 }),
      toggle(store, { path: 'effects.grainAnimated', label: 'Film grain (animated)', when: (s) => (s.effects.grain > 0 || s.effects.stipple > 0) && motion(s) }),
      slider(store, { path: 'effects.grainFps', label: 'Flicker speed', min: 1, max: 30, step: 1, integer: true, unit: 'fps', when: (s) => (s.effects.grain > 0 || s.effects.stipple > 0) && motion(s) && s.effects.grainAnimated, hint: 'How many times a second the grain and stipple specks change. Lower is calmer' }),
      subhead('Stipple'),
      slider(store, { path: 'effects.stipple', label: 'Stipple', min: 0, max: 1, step: 0.01, hint: 'Redraws the picture as fine random specks, like sand or smoke photographed on film' }),
      slider(store, { path: 'effects.stippleSize', label: 'Speck size', min: 0.5, max: 6, step: 0.1, when: (s) => s.effects.stipple > 0 }),
      slider(store, { path: 'effects.stippleContrast', label: 'Contrast', min: 0, max: 1, step: 0.01, when: (s) => s.effects.stipple > 0, hint: 'Fewer specks in the mid-tones, for a darker, crisper look' }),
    ],
  }), { label: 'Grain', active: (s) => s.effects.grain > 0 || s.effects.stipple > 0 });

  const crtOn = (s) => s.effects.crt > 0;
  addR(section({
    id: 'crt', title: 'CRT screen', fresh: isNew('crt'), badge: (s) => (crtOn(s) ? CRT_MASKS.find((m) => m.value === s.effects.crtMask)?.label || 'On' : 'Off'), items: [
      slider(store, { path: 'effects.crt', label: 'Amount', min: 0, max: 1, step: 0.01, format: (v) => (v > 0 ? v.toFixed(2) : 'Off'), hint: 'The design shown on a picture tube, seen up close: red, green and blue phosphors behind a mask' }),
      segmented(store, { path: 'effects.crtMask', label: 'Mask', when: crtOn, options: CRT_MASKS }),
      slider(store, { path: 'effects.crtSize', label: 'Mask size', min: 1.5, max: 16, step: 0.1, unit: 'px', when: crtOn, hint: 'One red, green and blue set, in pixels at 1080p (bigger exports scale it up)' }),
      slider(store, { path: 'effects.crtScan', label: 'Scanlines', min: 0, max: 1, step: 0.01, when: crtOn }),
      slider(store, { path: 'effects.crtGlow', label: 'Glow', min: 0, max: 1, step: 0.01, when: crtOn, hint: 'Bright parts glow over the mask, as phosphors do; dark parts keep crisp dots' }),
      slider(store, { path: 'effects.crtFringe', label: 'Color fringe', min: 0, max: 1, step: 0.01, when: crtOn, hint: 'Red, green and blue land slightly apart, like an old tube’s beams' }),
      slider(store, { path: 'effects.crtCurve', label: 'Curved glass', min: 0, max: 1, step: 0.01, when: crtOn, hint: 'The picture bulges and its corners round off into a dark frame' }),
      slider(store, { path: 'effects.crtMoire', label: 'Moiré', min: 0, max: 1, step: 0.01, when: crtOn, hint: 'The mask bends in slow waves, like a screen photographed up close' }),
      slider(store, { path: 'effects.crtRoll', label: 'Rolling bar', min: 0, max: 1, step: 0.01, when: (s) => crtOn(s) && motion(s), hint: 'A brighter band rolls down the screen once a loop' }),
    ],
  }), { label: 'CRT', active: crtOn, fresh: isNew('crt') });

  addR(section({
    id: 'light', title: 'Light & lens', open: false, items: [
      slider(store, { path: 'effects.glow', label: 'Glow', min: 0, max: 2, step: 0.01, hint: 'Bloom around bright areas' }),
      slider(store, { path: 'effects.glowThreshold', label: 'Glow threshold', min: 0, max: 1, step: 0.01, when: (s) => s.effects.glow > 0 }),
      slider(store, { path: 'effects.glowRadius', label: 'Glow radius', min: 0, max: 1, step: 0.01, when: (s) => s.effects.glow > 0 }),
      slider(store, { path: 'effects.soft', label: 'Soft focus', min: 0, max: 1, step: 0.01 }),
      slider(store, { path: 'effects.chroma', label: 'Chromatic aberration', min: 0, max: 1, step: 0.005 }),
      slider(store, { path: 'effects.vignette', label: 'Vignette', min: 0, max: 1, step: 0.01 }),
      slider(store, { path: 'effects.vignetteSoft', label: 'Vignette softness', min: 0, max: 1, step: 0.01, when: (s) => s.effects.vignette > 0 }),
      segmented(store, { path: 'effects.vignetteShape', label: 'Vignette shape', when: (s) => s.effects.vignette > 0, options: [
        { value: 'round', label: 'Round' },
        { value: 'frame', label: 'Frame', title: 'Follows the edges of the picture with rounded corners, like light through a film gate' },
      ] }),
      slider(store, { path: 'effects.vignetteRound', label: 'Corners', min: 0, max: 1, step: 0.01, when: (s) => s.effects.vignette > 0 && s.effects.vignetteShape === 'frame', hint: 'Low = round like an oval, high = square corners' }),
      subhead('Retro'),
      slider(store, { path: 'effects.dither', label: 'Dither levels', min: 0, max: 16, step: 1, integer: true, format: (v) => (v >= 2 ? String(v) : 'Off'), hint: 'Ordered (Bayer) dithering with N levels per channel' }),
      slider(store, { path: 'effects.ditherScale', label: 'Dither pixel', min: 1, max: 12, step: 0.5, when: (s) => s.effects.dither >= 2 }),
    ],
  }), { label: 'Light', active: (s) => s.effects.glow > 0 || s.effects.soft > 0 || s.effects.chroma > 0 || s.effects.vignette > 0 || s.effects.dither >= 2 });

  addR(section({
    id: 'adjust', title: 'Color grading', open: false, items: [
      slider(store, { path: 'adjust.exposure', label: 'Exposure', min: -3, max: 3, step: 0.01, unit: 'EV' }),
      slider(store, { path: 'adjust.contrast', label: 'Contrast', min: 0.3, max: 2, step: 0.01 }),
      slider(store, { path: 'adjust.brightness', label: 'Brightness', min: -0.5, max: 0.5, step: 0.005 }),
      slider(store, { path: 'adjust.saturation', label: 'Saturation', min: 0, max: 2.5, step: 0.01 }),
      slider(store, { path: 'adjust.hue', label: 'Hue shift', min: -180, max: 180, step: 1, unit: '°' }),
      slider(store, { path: 'adjust.temperature', label: 'Temperature', min: -1, max: 1, step: 0.01 }),
      subhead('Split toning', { hint: 'Tint the shadows and highlights separately, like a film grade' }),
      slider(store, { path: 'adjust.split', label: 'Amount', min: 0, max: 1.5, step: 0.01 }),
      color(store, { path: 'adjust.shadowTint', label: 'Shadows', when: (s) => s.adjust.split > 0 }),
      color(store, { path: 'adjust.highlightTint', label: 'Highlights', when: (s) => s.adjust.split > 0 }),
      slider(store, { path: 'adjust.splitBalance', label: 'Balance', min: -1, max: 1, step: 0.01, when: (s) => s.adjust.split > 0 }),
    ],
  }), { label: 'Color', active: (s) => { const a = s.adjust; return a.exposure !== 0 || a.contrast !== 1 || a.brightness !== 0 || a.saturation !== 1 || a.hue !== 0 || a.temperature !== 0 || a.split > 0; } });

  const motionSec = addR(section({
    id: 'motion', title: 'Motion', items: [
      note('Every motion is a whole number of cycles, so the animation loops seamlessly.'),
      speedSlider(store),
      slider(store, { path: 'anim.duration', label: 'Loop length', min: 2, max: 60, step: 0.5, unit: 's', hint: 'The same as Speed, in seconds' }),
      toggle(store, { path: 'anim.keyBounce', label: 'Keyframes go back and forth', when: (s) => s.tracks.some((tr) => tr.on !== false && trackJumps(tr)), hint: 'Your keyframes end on a different look than they start. On: every other loop plays them in reverse, so videos with several loops and live wallpapers never jump. Off: each loop starts over.' }),
      slider(store, { path: 'anim.evolve', label: 'Evolve', min: 0, max: 6, step: 1, integer: true, hint: 'Noise flow cycles per loop' }),
      slider(store, { path: 'anim.drift', label: 'Drift', min: 0, max: 1.5, step: 0.01, hint: 'Circular drift of the warp field' }),
      slider(store, { path: 'anim.cycle', label: 'Color flow', min: -6, max: 6, step: 1, integer: true, hint: 'How many times colors travel through the gradient per loop' }),
      slider(store, { path: 'anim.rotate', label: 'Rotation', min: -4, max: 4, step: 1, integer: true, unit: 'turns' }),
      slider(store, { path: 'anim.sway', label: 'Sway', min: 0, max: 45, step: 0.5, unit: '°', hint: 'Rocks the gradient angle back and forth (objects keep their own motion)' }),
      slider(store, { path: 'anim.swaySpeed', label: 'Sway cycles', min: 1, max: 8, step: 1, integer: true, when: (s) => s.anim.sway > 0 }),
      subhead('Curves', { when: cv }),
      slider(store, { path: 'anim.curveScrollX', label: 'Scroll X curve', min: -6, max: 6, step: 1, integer: true, when: cv, hint: 'The X curve slides across the canvas' }),
      slider(store, { path: 'anim.curveScrollY', label: 'Scroll Y curve', min: -6, max: 6, step: 1, integer: true, when: cv }),
      slider(store, { path: 'anim.curveWave', label: 'Curve wave', min: 0, max: 1, step: 0.01, when: cv, hint: 'A travelling wave that bends both curves' }),
      slider(store, { path: 'anim.curveWaveFreq', label: 'Wave count', min: 0.5, max: 8, step: 0.1, when: (s) => cv(s) && s.anim.curveWave > 0 }),
      slider(store, { path: 'anim.curveWaveSpeed', label: 'Wave cycles', min: -6, max: 6, step: 1, integer: true, when: (s) => cv(s) && s.anim.curveWave > 0 }),
      slider(store, { path: 'anim.meshMotion', label: 'Mesh orbit', min: 0, max: 1, step: 0.01, when: is(...SPOT_MODES) }),
      slider(store, { path: 'anim.wavesSpeed', label: 'Wave travel', min: -6, max: 6, step: 1, integer: true, when: (s) => s.distort.waves > 0 }),
      slider(store, { path: 'anim.rippleSpeed', label: 'Ripple travel', min: -8, max: 8, step: 1, integer: true, when: (s) => s.distort.ripple > 0 }),
      slider(store, { path: 'anim.hueCycle', label: 'Hue cycle', min: -3, max: 3, step: 1, integer: true, unit: 'turns' }),
      subhead('Pace', { hint: 'Speeds the built-in motion up and slows it down during the loop' }),
      slider(store, { path: 'anim.pace', label: 'Ebb & flow', min: 0, max: 1, step: 0.01, hint: '0 = steady speed. Higher values make the motion surge, then almost pause, like breathing' }),
      slider(store, { path: 'anim.paceCycles', label: 'Surges per loop', min: 1, max: 8, step: 1, integer: true, when: (s) => s.anim.pace > 0 }),
      subhead('Keyframes'),
      keyframeSummary(store, ui),
      note('Objects, pattern, dots, glass and glitter each have their own animation controls in their sections.'),
    ],
  }), { label: 'Motion', active: motion });

  // Quick navigation chips at the top of the right panel.
  const chips = rightSecs.map(({ sec, chip }) => {
    const b = h('button', {
      type: 'button', class: 'nav-chip',
      onclick: () => {
        sec.open();
        requestAnimationFrame(() => sec.el.scrollIntoView({ behavior: 'smooth', block: 'start' }));
      },
    }, h('span', { class: 'chip-dot' }), chip.label, chip.fresh ? newBadge('mini') : null);
    return { b, chip, sec };
  });
  const nav = h('nav', { class: 'panel-nav', 'aria-label': 'Effect sections' }, chips.map((c) => c.b));
  right.prepend(nav);
  // A section brought into view stops just below the chips (they stay on top as it scrolls), not
  // under them.
  const navHeight = () => right.style.setProperty('--nav-h', `${nav.offsetHeight}px`);
  if (typeof ResizeObserver !== 'undefined') new ResizeObserver(navHeight).observe(nav);
  navHeight();

  /** Open a section by id and bring it into view (the side it lives on is shown first). */
  ui.openSection = (id) => {
    const hit = secById.get(id);
    if (!hit) return;
    ui.revealPanel?.(hit.side);
    hit.sec.open();
    requestAnimationFrame(() => hit.sec.el.scrollIntoView({ behavior: 'smooth', block: 'start' }));
  };

  function sync(state) {
    for (const c of all) {
      if (c.when) {
        const show = !!c.when(state);
        setHidden(c.el, !show);
        if (!show) continue;
      }
      c.sync(state);
    }
    setHidden(motionSec.el, state.output === 'still');
    chips.forEach(({ b, chip, sec }) => {
      b.classList.toggle('on', !!chip.active(state));
      setHidden(b, sec.el.hidden);
    });
  }
  return { sync };
}

// ---------------------------------------------------------------- data & helpers

/** Motion panel: what is animated, with shortcuts into the keyframe editor. */
function keyframeSummary(store, ui) {
  const text = h('p', { class: 'note' });
  const openBtn = h('button', { type: 'button', class: 'btn small grow', onclick: () => ui.openKeyEditor?.() }, icon('keys', 14), 'Open keyframe editor');
  const clearBtn = h('button', { type: 'button', class: 'btn small', title: 'Remove every animation (settings keep their current values)', onclick: () => store.keys?.clearAll() }, 'Clear');
  const el = h('div', { class: 'ctl' }, text, h('div', { class: 'palette-tools' }, openBtn, clearBtn));
  return custom(el, {
    sync(state) {
      const n = state.tracks.length;
      const waves = state.tracks.filter((t) => t.mode === 'wave').length;
      const keysN = state.tracks.reduce((a, t) => a + (t.mode === 'keys' ? t.keys.length : 0), 0);
      setText(text, n
        ? `${n} animated setting${n === 1 ? '' : 's'}: ${keysN} keyframe${keysN === 1 ? '' : 's'}${waves ? `, ${waves} wave${waves === 1 ? '' : 's'}` : ''}.`
        : 'Animate any setting: click the ◆ next to it to add a keyframe at the playhead, move the playhead, then change the value. Right-click a ◆ for a looping wave. Colors, curves, object positions and line shapes can be keyframed too.');
      setOff(clearBtn, !n);
    },
  });
}

export const GLASS_STYLES = [
  { value: 'none', label: 'Off', glyph: 'g-off' },
  { value: 'ribs', label: 'Ribs', glyph: 'g-ribs' },
  { value: 'reeded', label: 'Reeded', glyph: 'g-reeded', title: 'Reeded glass: each reed magnifies its middle and stretches the light toward its edges' },
  { value: 'waves', label: 'Waves', glyph: 'g-waves' },
  { value: 'rings', label: 'Rings', glyph: 'g-rings' },
  { value: 'tiles', label: 'Tiles', glyph: 'g-tiles' },
  { value: 'hex', label: 'Hex', glyph: 'g-hex' },
  { value: 'diamonds', label: 'Prism', glyph: 'g-diamonds' },
  { value: 'bubbles', label: 'Bubble', glyph: 'g-bubbles' },
  { value: 'shards', label: 'Shards', glyph: 'g-shards' },
  { value: 'frosted', label: 'Frost', glyph: 'g-frosted' },
  { value: 'clear', label: 'Clear', glyph: 'g-clear' },
];

const MASK_SHAPES = [
  { value: 'none', label: 'Full', title: 'Glass over the whole canvas' },
  { value: 'card', label: 'Card', title: 'A rectangle with rounded corners' },
  { value: 'circle', label: 'Circle', title: 'A circle or ellipse' },
  { value: 'band', label: 'Band', title: 'A strip across the canvas' },
  { value: 'split', label: 'Split', title: 'One side of a line (feather it for a fade)' },
];

const DOT_LAYOUTS = [
  { value: 'grid', label: 'Grid', char: '▦' },
  { value: 'hex', label: 'Hex', char: '⬡' },
  { value: 'scatter', label: 'Scatter', char: '⁘' },
  { value: 'radial', label: 'Radial', char: '◎' },
];

const DOT_SHAPES = [
  { value: 'circle', label: 'Circle', char: '●' },
  { value: 'square', label: 'Square', char: '■' },
  { value: 'diamond', label: 'Diamond', char: '◆' },
  { value: 'ring', label: 'Ring', char: '○' },
  { value: 'sparkle', label: 'Sparkle', char: '✦' },
  { value: 'plus', label: 'Plus', char: '✚' },
  { value: 'line', label: 'Line', char: '━' },
  { value: 'triangle', label: 'Triangle', char: '▲' },
];

const CRT_MASKS = [
  { value: 'dots', label: 'Dots', title: 'Shadow mask: red, green and blue dots in triangles, like most TVs' },
  { value: 'grille', label: 'Grille', title: 'Aperture grille: unbroken upright stripes, like a Trinitron' },
  { value: 'slot', label: 'Slot', title: 'Slot mask: stripes cut into staggered slots, like an arcade monitor' },
  { value: 'lcd', label: 'LCD', title: 'A flat screen up close: square pixels of three upright bars' },
];
const GLITTER_SHAPES = [
  { value: 'star', label: 'Star', char: '✦' },
  { value: 'star6', label: '6-ray', char: '✶' },
  { value: 'cross', label: 'Cross', char: '✛' },
  { value: 'dot', label: 'Dot', char: '•' },
  { value: 'diamond', label: 'Gem', char: '◆' },
  { value: 'bokeh', label: 'Bokeh', char: '◯' },
];

const PATTERN_TYPES = [
  { value: 'grid', label: 'Grid' },
  { value: 'perspective', label: 'Perspective grid' },
  { value: 'lines', label: 'Lines' },
  { value: 'crosshatch', label: 'Crosshatch' },
  { value: 'waves', label: 'Wavy lines' },
  { value: 'zigzag', label: 'Zigzag' },
  { value: 'dots', label: 'Dots' },
  { value: 'halftone', label: 'Halftone' },
  { value: 'checker', label: 'Checker' },
  { value: 'diamonds', label: 'Diamonds' },
  { value: 'hex', label: 'Hexagons' },
  { value: 'triangles', label: 'Triangles' },
  { value: 'cross', label: 'Plus signs' },
  { value: 'marks', label: 'Grid marks' },
  { value: 'scanlines', label: 'Scanlines' },
  { value: 'contours', label: 'Contour lines' },
  { value: 'rings', label: 'Rings' },
];

const MARK_SHAPES = [
  { value: 'plus', label: '+ Plus' },
  { value: 'dot', label: '• Dot' },
  { value: 'x', label: '× Cross' },
];

const TYPE_LABEL = Object.fromEntries(PATTERN_TYPES.map((t) => [t.value, t.label]));

/** Layer tabs for the pattern stack: select, add, duplicate, reorder, delete. */
function patternLayers(store, ui) {
  const tabs = h('div', { class: 'layer-tabs', role: 'tablist' });
  const addBtn = h('button', {
    type: 'button', class: 'layer-add', title: 'Add a pattern layer',
    onclick: () => {
      if (store.state.patterns.length >= MAX_PATTERN_LAYERS) return;
      store.update((s) => s.patterns.push(defaultPatternLayer('grid')), { path: 'patterns' });
      ui.patternLayer = store.state.patterns.length - 1;
      store.emit({ path: 'patterns' });
    },
  }, icon('plus', 14), 'Add layer');
  const act = (fn) => () => {
    if (!store.state.patterns[ui.patternLayer]) return;
    fn();
  };
  const dupBtn = h('button', {
    type: 'button', class: 'icon-btn', title: 'Duplicate layer',
    onclick: act(() => {
      if (store.state.patterns.length >= MAX_PATTERN_LAYERS) return;
      const i = ui.patternLayer;
      store.update((s) => {
        s.patterns.splice(i + 1, 0, JSON.parse(JSON.stringify(s.patterns[i])));
        remapTracks(s, 'patterns', (j) => (j > i ? j + 1 : j));
        copyTracks(s, 'patterns', i, i + 1);
      }, { path: 'patterns' });
      ui.patternLayer = i + 1;
      store.emit({ path: 'patterns' });
    }),
  }, icon('copy', 15));
  const upBtn = h('button', {
    type: 'button', class: 'icon-btn', title: 'Move layer up (drawn later)',
    onclick: act(() => {
      const i = ui.patternLayer;
      if (i >= store.state.patterns.length - 1) return;
      store.update((s) => {
        s.patterns.splice(i, 2, s.patterns[i + 1], s.patterns[i]);
        remapTracks(s, 'patterns', (j) => (j === i ? i + 1 : j === i + 1 ? i : j));
      }, { path: 'patterns' });
      ui.patternLayer = i + 1;
      store.emit({ path: 'patterns' });
    }),
  }, icon('arrowUp', 15));
  const delBtn = h('button', {
    type: 'button', class: 'icon-btn', title: 'Delete layer',
    onclick: act(() => {
      const i = ui.patternLayer;
      store.update((s) => {
        s.patterns.splice(i, 1);
        remapTracks(s, 'patterns', (j) => (j === i ? -1 : j > i ? j - 1 : j));
      }, { path: 'patterns' });
      ui.patternLayer = Math.max(0, Math.min(i, store.state.patterns.length - 1));
      store.emit({ path: 'patterns' });
    }),
  }, icon('trash', 15));
  const tools = h('div', { class: 'layer-tools' }, dupBtn, upBtn, delBtn);
  const el = h('div', { class: 'ctl ctl-layers' }, h('div', { class: 'layer-row' }, tabs, addBtn), tools);

  return custom(el, {
    sync(state) {
      const n = state.patterns.length;
      if (ui.patternLayer >= n) ui.patternLayer = Math.max(0, n - 1);
      fillOnChange(tabs, JSON.stringify([ui.patternLayer, state.patterns.map((l) => [l.type, l.on])]), () => state.patterns.map((l, i) =>
        h('button', {
          type: 'button', role: 'tab', class: `layer-tab${i === ui.patternLayer ? ' active' : ''}${l.on ? '' : ' muted'}`,
          title: `${TYPE_LABEL[l.type] || l.type}${l.on ? '' : ' (hidden)'}`,
          onclick: () => {
            ui.patternLayer = i;
            store.emit({ path: 'patterns' });
          },
        }, h('span', { class: 'layer-num' }, String(i + 1)), TYPE_LABEL[l.type] || l.type)));
      setOff(addBtn, n >= MAX_PATTERN_LAYERS);
      setHidden(tools, n === 0);
      setOff(dupBtn, n >= MAX_PATTERN_LAYERS);
      setOff(upBtn, ui.patternLayer >= n - 1);
    },
  });
}
