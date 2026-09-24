// Declarative sidebar layout: every section and control, bound to store paths.

import { h, icon } from './dom.js';
import { slider, select, segmented, toggle, color, subhead, note, custom, section } from './controls.js';
import { gradientEditor } from './gradient-editor.js';
import { curveEditor } from './curve-editor.js';
import { SIZE_PRESETS, ALL_SIZES } from '../presets.js';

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
];

const is = (...modes) => (s) => modes.includes(s.shape.mode);
const not = (...modes) => (s) => !modes.includes(s.shape.mode);

function modeGrid(store) {
  const btns = MODES.map((m) =>
    h('button', { type: 'button', class: 'mode-btn', title: m.desc, 'data-mode': m.value, onclick: () => store.set('shape.mode', m.value) },
      h('span', { class: `mode-glyph glyph-${m.value}` }), h('span', null, m.label)));
  return custom(h('div', { class: 'mode-grid' }, btns), {
    sync: (s) => btns.forEach((b, i) => b.classList.toggle('active', MODES[i].value === s.shape.mode)),
  });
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
  const el = h('div', { class: 'ctl' },
    h('div', { class: 'select-wrap' }, sel, icon('chevron', 14)),
    h('div', { class: 'dims' }, h('span', { class: 'dim-label' }, 'W'), wIn, h('span', { class: 'dim-label' }, 'H'), hIn, swap, ratio));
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
      ratio.textContent = rw <= 64 && rh <= 64 ? `${rw}:${rh}` : `${(w / hh).toFixed(2)}:1`;
    },
  });
}

export function buildPanels({ store, ui, getLut, presetsEl, left, right }) {
  const all = [];
  const add = (container, sec) => {
    container.append(sec.el);
    all.push(...sec.controls);
  };

  const presets = custom(presetsEl);
  add(left, section({ id: 'presets', title: 'Presets', items: [presets] }));

  add(left, section({ id: 'canvas', title: 'Canvas', items: [canvasSize(store)] }));

  const ge = gradientEditor(store, ui, getLut);
  add(left, section({
    id: 'colors', title: 'Colors', items: [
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
    ],
  }));

  add(left, section({
    id: 'shape', title: 'Shape', items: [
      modeGrid(store),
      slider(store, { path: 'shape.angle', label: 'Angle', min: 0, max: 360, step: 1, unit: '°', when: not('radial', 'mesh', 'noise') }),
      slider(store, { path: 'shape.zoom', label: 'Scale', min: 0.1, max: 4, step: 0.01, when: not('mesh') }),
      slider(store, { path: 'shape.twist', label: 'Twist', min: -8, max: 8, step: 0.05, when: is('spiral') }),
      segmented(store, {
        path: 'shape.combine', label: 'Combine X/Y', when: is('curves'), options: [
          { value: 'average', label: 'Mix' },
          { value: 'multiply', label: 'Mult' },
          { value: 'screen', label: 'Screen' },
          { value: 'max', label: 'Max' },
          { value: 'difference', label: 'Diff' },
          { value: 'add', label: 'Add' },
        ],
      }),
      slider(store, { path: 'shape.balance', label: 'X ↔ Y balance', min: 0, max: 1, step: 0.01, when: (s) => s.shape.mode === 'curves' && s.shape.combine === 'average' }),
      slider(store, { path: 'shape.meshSoftness', label: 'Point sharpness', min: 0.5, max: 4, step: 0.05, when: is('mesh'), hint: 'Low = creamy blends, high = defined cells' }),
      note('Drag the color dots on the canvas. Select a stop in Colors to recolor it.', { when: is('mesh') }),
      slider(store, { path: 'shape.noiseScale', label: 'Noise scale', min: 0.2, max: 6, step: 0.05, when: is('noise') }),
      slider(store, { path: 'shape.noiseDetail', label: 'Noise detail', min: 1, max: 8, step: 1, integer: true, when: is('noise') }),
      slider(store, { path: 'shape.cx', label: 'Focus X', min: 0, max: 1, step: 0.001, when: is('radial', 'conic', 'diamond', 'spiral') }),
      slider(store, { path: 'shape.cy', label: 'Focus Y', min: 0, max: 1, step: 0.001, when: is('radial', 'conic', 'diamond', 'spiral') }),
      subhead('Mapping'),
      segmented(store, {
        path: 'shape.wrap', label: 'Edges', hint: 'What happens past the ends of the gradient', options: [
          { value: 'clamp', label: 'Clamp' },
          { value: 'repeat', label: 'Repeat' },
          { value: 'mirror', label: 'Mirror' },
        ],
      }),
      slider(store, { path: 'shape.repeat', label: 'Repeat', min: 0.25, max: 10, step: 0.01, unit: '×', when: not('mesh') }),
      slider(store, { path: 'shape.offset', label: 'Offset', min: -1, max: 1, step: 0.001 }),
      slider(store, { path: 'shape.bands', label: 'Bands', min: 0, max: 32, step: 1, integer: true, hint: 'Posterize into stripes (0 = off)', when: not('mesh'), format: (v) => (v >= 2 ? String(v) : 'Off') }),
      slider(store, { path: 'shape.feather', label: 'Band feather', min: 0, max: 1, step: 0.01, when: (s) => s.shape.mode !== 'mesh' && s.shape.bands >= 2 }),
    ],
  }));

  const ce = curveEditor(store, getLut);
  ui.curveEditor = ce;
  add(left, section({ id: 'curves', title: 'Curves', items: [custom(ce.el, { sync: ce.sync })] }));

  // ---------------------------------------------------------------- right
  add(right, section({
    id: 'warp', title: 'Warp', items: [
      slider(store, { path: 'distort.warp', label: 'Warp', min: 0, max: 1.5, step: 0.01, hint: 'Domain-warped fractal noise' }),
      slider(store, { path: 'distort.liquid', label: 'Liquid', min: 0, max: 1.5, step: 0.01, hint: 'Second warp pass for marbled, fluid folds' }),
      slider(store, { path: 'distort.warpScale', label: 'Scale', min: 0.2, max: 6, step: 0.01 }),
      slider(store, { path: 'distort.warpDetail', label: 'Detail', min: 1, max: 8, step: 1, integer: true, hint: 'Noise octaves' }),
      slider(store, { path: 'distort.flow', label: 'Flow', min: 0, max: 1.5, step: 0.01, hint: 'Advects fine detail along the larger currents' }),
      slider(store, { path: 'distort.seed', label: 'Seed', min: 0, max: 999, step: 1, integer: true }),
    ],
  }));

  add(right, section({
    id: 'distort', title: 'Distort', open: false, items: [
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
      subhead('Kaleidoscope'),
      slider(store, { path: 'distort.kaleido', label: 'Segments', min: 0, max: 24, step: 1, integer: true, format: (v) => (v >= 2 ? String(v) : 'Off') }),
      slider(store, { path: 'distort.kaleidoAngle', label: 'Rotation', min: 0, max: 360, step: 1, unit: '°', when: (s) => s.distort.kaleido >= 2 }),
      subhead('Pixelate'),
      slider(store, { path: 'distort.pixelate', label: 'Cell size', min: 0, max: 120, step: 1, unit: 'px', format: (v) => (v > 0 ? String(v) : 'Off') }),
      note('Swirl, ripple and kaleidoscope use the focus point — drag it on the canvas.'),
    ],
  }));

  add(right, section({
    id: 'glass', title: 'Fluted glass', open: false, items: [
      slider(store, { path: 'distort.glass', label: 'Refraction', min: 0, max: 2, step: 0.01, hint: 'Reeded-glass lens strength (0 = off)' }),
      slider(store, { path: 'distort.glassCount', label: 'Ribs', min: 2, max: 160, step: 1, integer: true, when: (s) => s.distort.glass > 0 }),
      slider(store, { path: 'distort.glassAngle', label: 'Angle', min: 0, max: 180, step: 1, unit: '°', when: (s) => s.distort.glass > 0 }),
      slider(store, { path: 'distort.glassLight', label: 'Rib light', min: -1, max: 1, step: 0.01, when: (s) => s.distort.glass > 0 }),
    ],
  }));

  add(right, section({
    id: 'texture', title: 'Texture', items: [
      subhead('Grain'),
      slider(store, { path: 'effects.grain', label: 'Grain', min: 0, max: 1, step: 0.005 }),
      slider(store, { path: 'effects.grainSize', label: 'Grain size', min: 0.5, max: 8, step: 0.1, when: (s) => s.effects.grain > 0 }),
      select(store, { path: 'effects.grainBlend', label: 'Blend', options: BLEND_OPTIONS, when: (s) => s.effects.grain > 0 }),
      toggle(store, { path: 'effects.grainMono', label: 'Monochrome', when: (s) => s.effects.grain > 0 }),
      toggle(store, { path: 'effects.grainAnimated', label: 'Film grain (animated)', when: (s) => s.effects.grain > 0 }),
      subhead('Glitter'),
      slider(store, { path: 'effects.glitter', label: 'Density', min: 0, max: 1, step: 0.005 }),
      slider(store, { path: 'effects.glitterScale', label: 'Spacing', min: 4, max: 200, step: 1, when: (s) => s.effects.glitter > 0 }),
      slider(store, { path: 'effects.glitterSize', label: 'Size', min: 0.3, max: 10, step: 0.05, when: (s) => s.effects.glitter > 0 }),
      slider(store, { path: 'effects.glitterRays', label: 'Star rays', min: 0, max: 2, step: 0.01, when: (s) => s.effects.glitter > 0 }),
      slider(store, { path: 'effects.glitterBrightness', label: 'Brightness', min: 0, max: 4, step: 0.01, when: (s) => s.effects.glitter > 0 }),
      slider(store, { path: 'effects.glitterTint', label: 'Tint', min: 0, max: 1, step: 0.01, when: (s) => s.effects.glitter > 0, hint: 'White sparkle ↔ picks up the colors below' }),
    ],
  }));

  add(right, section({
    id: 'pattern', title: 'Pattern', open: false, items: [
      select(store, {
        path: 'pattern.type', label: 'Pattern', options: [
          { value: 'none', label: 'None' },
          { value: 'dots', label: 'Dots' },
          { value: 'grid', label: 'Grid' },
          { value: 'lines', label: 'Lines' },
          { value: 'waves', label: 'Wavy lines' },
          { value: 'checker', label: 'Checker' },
          { value: 'hex', label: 'Hexagons' },
          { value: 'cross', label: 'Plus signs' },
          { value: 'halftone', label: 'Halftone' },
          { value: 'scanlines', label: 'Scanlines' },
          { value: 'contours', label: 'Contour lines' },
          { value: 'rings', label: 'Rings' },
        ],
      }),
      color(store, { path: 'pattern.color', label: 'Color', when: (s) => s.pattern.type !== 'none' }),
      select(store, { path: 'pattern.blend', label: 'Blend', options: BLEND_OPTIONS, when: (s) => s.pattern.type !== 'none' }),
      slider(store, { path: 'pattern.opacity', label: 'Opacity', min: 0, max: 1, step: 0.01, when: (s) => s.pattern.type !== 'none' }),
      slider(store, { path: 'pattern.scale', label: 'Scale', min: 2, max: 200, step: 0.5, when: (s) => s.pattern.type !== 'none', hint: 'Cell size (for contours: line count)' }),
      slider(store, { path: 'pattern.width', label: 'Weight', min: 0, max: 1, step: 0.01, when: (s) => s.pattern.type !== 'none' }),
      slider(store, { path: 'pattern.rotation', label: 'Rotation', min: 0, max: 180, step: 1, unit: '°', when: (s) => !['none', 'contours', 'rings'].includes(s.pattern.type) }),
    ],
  }));

  add(right, section({
    id: 'light', title: 'Light & lens', open: false, items: [
      slider(store, { path: 'effects.glow', label: 'Glow', min: 0, max: 2, step: 0.01, hint: 'Bloom around bright areas' }),
      slider(store, { path: 'effects.glowThreshold', label: 'Glow threshold', min: 0, max: 1, step: 0.01, when: (s) => s.effects.glow > 0 }),
      slider(store, { path: 'effects.glowRadius', label: 'Glow radius', min: 0, max: 1, step: 0.01, when: (s) => s.effects.glow > 0 }),
      slider(store, { path: 'effects.soft', label: 'Soft focus', min: 0, max: 1, step: 0.01 }),
      slider(store, { path: 'effects.chroma', label: 'Chromatic aberration', min: 0, max: 1, step: 0.005 }),
      slider(store, { path: 'effects.vignette', label: 'Vignette', min: 0, max: 1, step: 0.01 }),
      slider(store, { path: 'effects.vignetteSoft', label: 'Vignette softness', min: 0, max: 1, step: 0.01, when: (s) => s.effects.vignette > 0 }),
      subhead('Retro'),
      slider(store, { path: 'effects.dither', label: 'Dither levels', min: 0, max: 16, step: 1, integer: true, format: (v) => (v >= 2 ? String(v) : 'Off'), hint: 'Ordered (Bayer) dithering with N levels per channel' }),
      slider(store, { path: 'effects.ditherScale', label: 'Dither pixel', min: 1, max: 12, step: 0.5, when: (s) => s.effects.dither >= 2 }),
    ],
  }));

  add(right, section({
    id: 'adjust', title: 'Color grading', open: false, items: [
      slider(store, { path: 'adjust.exposure', label: 'Exposure', min: -3, max: 3, step: 0.01, unit: 'EV' }),
      slider(store, { path: 'adjust.contrast', label: 'Contrast', min: 0.3, max: 2, step: 0.01 }),
      slider(store, { path: 'adjust.brightness', label: 'Brightness', min: -0.5, max: 0.5, step: 0.005 }),
      slider(store, { path: 'adjust.saturation', label: 'Saturation', min: 0, max: 2.5, step: 0.01 }),
      slider(store, { path: 'adjust.hue', label: 'Hue shift', min: -180, max: 180, step: 1, unit: '°' }),
      slider(store, { path: 'adjust.temperature', label: 'Temperature', min: -1, max: 1, step: 0.01 }),
    ],
  }));

  add(right, section({
    id: 'motion', title: 'Motion', items: [
      note('Every motion is a whole number of cycles, so the animation loops seamlessly.'),
      slider(store, { path: 'anim.duration', label: 'Loop length', min: 2, max: 60, step: 0.5, unit: 's' }),
      slider(store, { path: 'anim.evolve', label: 'Evolve', min: 0, max: 6, step: 1, integer: true, hint: 'Noise flow cycles per loop' }),
      slider(store, { path: 'anim.drift', label: 'Drift', min: 0, max: 1.5, step: 0.01, hint: 'Circular drift of the warp field' }),
      slider(store, { path: 'anim.cycle', label: 'Color flow', min: -6, max: 6, step: 1, integer: true, hint: 'How many times colors travel through the gradient per loop' }),
      slider(store, { path: 'anim.rotate', label: 'Rotation', min: -4, max: 4, step: 1, integer: true, unit: 'turns' }),
      slider(store, { path: 'anim.meshMotion', label: 'Mesh orbit', min: 0, max: 1, step: 0.01, when: is('mesh') }),
      slider(store, { path: 'anim.wavesSpeed', label: 'Wave travel', min: -6, max: 6, step: 1, integer: true, when: (s) => s.distort.waves > 0 }),
      slider(store, { path: 'anim.rippleSpeed', label: 'Ripple travel', min: -8, max: 8, step: 1, integer: true, when: (s) => s.distort.ripple > 0 }),
      slider(store, { path: 'anim.twinkle', label: 'Twinkle', min: 0, max: 8, step: 1, integer: true, when: (s) => s.effects.glitter > 0 }),
      slider(store, { path: 'anim.hueCycle', label: 'Hue cycle', min: -3, max: 3, step: 1, integer: true, unit: 'turns' }),
    ],
  }));

  function sync(state) {
    for (const c of all) {
      if (c.when) {
        const show = !!c.when(state);
        c.el.hidden = !show;
        if (!show) continue;
      }
      c.sync(state);
    }
  }
  return { sync };
}
