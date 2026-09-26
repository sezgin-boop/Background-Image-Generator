// Remix: a new take on the current design in one click, free and instant. It moves the design's own
// controls within their ranges (around their current values, so it keeps its character), often
// turns its colors to another family, and reshuffles the random seeds that place its sparks, dots
// and folds, so the result looks related but new.

import { setPath, hydrate, clone } from './state.js';
import { designControls, numberControls } from './design-controls.js';
import { hueShifter, presetVariations } from './variations.js';

const SEEDED = ['elements', 'distort', 'dots', 'glitter', 'patterns', 'glass'];
// Loop length and positions stay: a remix changes the look, not the timing or the layout.
const KEEP = /^anim\.duration$|\.(x|y|cx|cy)$|^shape\.(cx|cy)$/;

/** A number between -1 and 1, mostly near 0. */
const nudge = () => (Math.random() + Math.random() - 1);

function reseed(state) {
  const walk = (v) => {
    if (!v || typeof v !== 'object') return;
    for (const k of Object.keys(v)) {
      if (k === 'seed' && typeof v[k] === 'number') v[k] = Math.floor(Math.random() * 1000);
      else walk(v[k]);
    }
  };
  for (const k of SEEDED) walk(state[k]);
}

/** Remix `state` in place. */
export function remix(state) {
  const { preset } = designControls(state);
  for (const c of numberControls(state)) {
    if (KEEP.test(c.path) || Math.random() < 0.25) continue;
    // Moves scale with the value itself (and the range), so a bright design doesn't go dark and
    // nothing drops to near zero: at most 70% down.
    const span = c.max - c.min;
    const reach = Math.min(span * 0.3, Math.max(Math.abs(c.value) * 0.7, span * 0.08));
    let v = c.value + nudge() * reach;
    v = Math.min(c.max, Math.max(c.min, v));
    // A whole-number setting that is on (1 or more) stays on: 0 often switches it off.
    if (c.integer) v = Math.max(Math.round(v), c.value >= 1 ? 1 : c.min);
    setPath(state, c.path, c.integer ? v : Math.round(v * 1000) / 1000);
  }
  const r = Math.random();
  if (r < 0.55) {
    // Every hue turns together, by a clear amount.
    hueShifter(clone(state)).apply(state, 45 + Math.random() * 270);
  } else if (r < 0.8 && preset) {
    const options = presetVariations(hydrate(clone(preset.state))).filter((v) => v.id !== 'original');
    options[Math.floor(Math.random() * options.length)]?.apply(state);
  }
  state.variation = '';
  reseed(state);
  return state;
}
