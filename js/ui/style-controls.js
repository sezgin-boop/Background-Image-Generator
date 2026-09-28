// Controls for the style modes (Sky, Aurora, Flow, Retro): the style's own palettes as round
// swatches, and a few plain sliders for how it looks and moves.

import { h } from './dom.js';
import { slider, segmented, note, custom } from './controls.js';
import { STYLE_MODES, STYLE_INFO, STYLE_PALETTES, applyStylePalette } from '../styles.js';

const is = (...modes) => (s) => modes.includes(s.shape.mode);
const motion = (s) => s.output === 'motion';

/** A round swatch split into the palette's colors, like a small pie. */
export function swatchCss(colors) {
  const n = colors.length;
  return `conic-gradient(from -45deg, ${colors.map((c, i) => `${c} ${(i / n) * 100}% ${((i + 1) / n) * 100}%`).join(', ')})`;
}

function paletteChips(store, mode) {
  const list = STYLE_PALETTES[mode];
  const btns = list.map((p) => h('button', {
    type: 'button', class: 'style-chip', title: `${p.name}: use these colors`,
    onclick: () => store.update((s) => applyStylePalette(s, mode, p), { path: 'gradient.stops' }),
  }, h('span', { class: 'style-swatch', style: { background: swatchCss(p.colors) } }), h('span', { class: 'style-chip-name' }, p.name)));
  const el = h('div', { class: 'ctl style-chips' }, btns);
  return custom(el, {
    when: is(mode),
    sync(state) {
      const now = state.gradient.stops.map((st) => st.color.toLowerCase()).join();
      btns.forEach((b, i) => b.classList.toggle('active', list[i].colors.map((c) => c.toLowerCase()).join() === now));
    },
  });
}

const DIRECTIONS = [
  { value: 'up', label: 'Up' }, { value: 'right', label: 'Right' }, { value: 'down', label: 'Down' }, { value: 'left', label: 'Left' },
];

export function styleControls(store) {
  const R = (mode, key, o) => slider(store, { path: `style.${mode}.${key}`, when: is(mode), ...o });
  return [
    ...STYLE_MODES.map((m) => note(STYLE_INFO[m].hint, { when: is(m) })),
    ...STYLE_MODES.map((m) => paletteChips(store, m)),
    // Sky
    R('sky', 'scale', { label: 'Cloud size', min: 0, max: 1, step: 0.01 }),
    R('sky', 'cover', { label: 'Cloud cover', min: 0, max: 1, step: 0.01, hint: 'How much of the sky the clouds fill' }),
    R('sky', 'warp', { label: 'Billow', min: 0, max: 1.5, step: 0.01, hint: 'How much the clouds curl and billow' }),
    R('sky', 'softness', { label: 'Softness', min: 0, max: 1, step: 0.01 }),
    R('sky', 'horizon', { label: 'Horizon light', min: 0, max: 1, step: 0.01, hint: 'Where the sky turns lighter toward the bottom' }),
    R('sky', 'wind', { label: 'Wind', min: 0, max: 1, step: 0.01, when: (s) => is('sky')(s) && motion(s), hint: 'How far the clouds drift in one loop' }),
    segmented(store, { path: 'style.sky.direction', label: 'Direction', when: (s) => is('sky')(s) && motion(s), options: DIRECTIONS }),
    R('sky', 'speed', { label: 'Change', min: 0, max: 4, step: 1, integer: true, when: (s) => is('sky')(s) && motion(s), hint: 'How many times the clouds change shape per loop', format: (v) => (v > 0 ? `${v}×` : 'Off') }),
    // Aurora
    R('aurora', 'scale', { label: 'Size', min: 0, max: 1, step: 0.01 }),
    R('aurora', 'fold', { label: 'Fold', min: 0, max: 1.5, step: 0.01, hint: 'How much the band of light curves' }),
    R('aurora', 'height', { label: 'Curtain height', min: 0, max: 1, step: 0.01 }),
    R('aurora', 'position', { label: 'Band height', min: 0, max: 1, step: 0.01, hint: 'Where the band of light sits' }),
    R('aurora', 'stars', { label: 'Stars', min: 0, max: 1, step: 0.01 }),
    segmented(store, { path: 'style.aurora.direction', label: 'Rises', when: is('aurora'), options: DIRECTIONS }),
    R('aurora', 'drift', { label: 'Drift', min: 0, max: 1, step: 0.01, when: (s) => is('aurora')(s) && motion(s), hint: 'How far the curtains travel along the band in one loop' }),
    R('aurora', 'speed', { label: 'Dance', min: 0, max: 4, step: 1, integer: true, when: (s) => is('aurora')(s) && motion(s), hint: 'How many times the rays shimmer and change per loop', format: (v) => (v > 0 ? `${v}×` : 'Off') }),
    // Flow
    R('flow', 'scale', { label: 'Scale', min: 0, max: 1, step: 0.01 }),
    R('flow', 'distortion', { label: 'Distortion', min: 0, max: 1.5, step: 0.01 }),
    R('flow', 'swirl', { label: 'Swirl', min: -1, max: 1, step: 0.01, hint: 'Twists the colors around the focus point' }),
    slider(store, { path: 'shape.meshSoftness', label: 'Blend', min: 0.5, max: 4, step: 0.05, when: is('flow'), hint: 'Low = creamy blends, high = more defined spots' }),
    R('flow', 'speed', { label: 'Speed', min: 0, max: 4, step: 1, integer: true, when: (s) => is('flow')(s) && motion(s), hint: 'How many times the flow changes per loop', format: (v) => (v > 0 ? `${v}×` : 'Still') }),
    // Retro
    R('retro', 'size', { label: 'Blob size', min: 0, max: 1, step: 0.01 }),
    R('retro', 'softness', { label: 'Softness', min: 0, max: 1, step: 0.01 }),
    // Flow and Retro: the spots drift around
    slider(store, { path: 'anim.meshMotion', label: 'Drift', min: 0, max: 1, step: 0.01, when: (s) => is('flow', 'retro')(s) && motion(s), hint: 'How far the color spots wander over a loop' }),
    slider(store, { path: 'effects.grain', label: 'Grain', min: 0, max: 1, step: 0.005, when: is('retro') }),
  ];
}
