// One rendered frame: applies keyframes and pacing, re-bakes the color/curve lookup tables when
// they changed, and renders. Shared by the preview, every export and the live wallpaper.

import { animate, pacedTime } from './keyframes.js';
import { bakeLuts } from './luts.js';
import { syncLayers } from './layers.js';

const lutKey = (s) => JSON.stringify([s.gradient.stops, s.gradient.space, s.gradient.easing, s.shape.curveX, s.shape.curveY, s.shape.tone, s.shape.curveSmooth]);

// Smooth color changes (the preview only): a new palette fades in over this long instead of
// switching in one frame. Small changes (dragging a color, animated colors) stay instant.
const FADE_MS = 1100;
const BIG_CHANGE = 0.07;

function bigChange(a, b) {
  for (let i = 0; i < a.length; i += 32) if (Math.abs(a[i] - b[i]) > BIG_CHANGE) return true;
  return false;
}

/** Upload the gradient, or start fading to it from the one on screen. */
function showGradient(renderer, grad, smooth) {
  const shown = renderer.lutShown;
  if (smooth && shown && shown.length === grad.length && bigChange(shown, grad)) {
    renderer.lutFade = { from: shown.slice(), to: grad, t0: performance.now(), buf: new Float32Array(grad.length) };
    return;
  }
  renderer.lutFade = null;
  renderer.lutShown = grad;
  renderer.setGradient(grad);
}

/** One step of a gradient fade. Returns true while it is still running. */
function stepFade(renderer) {
  const f = renderer.lutFade;
  if (!f) return false;
  const x = Math.min(1, (performance.now() - f.t0) / FADE_MS);
  const k = x * x * (3 - 2 * x);
  for (let i = 0; i < f.buf.length; i++) f.buf[i] = f.from[i] + (f.to[i] - f.from[i]) * k;
  renderer.setGradient(f.buf);
  renderer.lutShown = f.buf.slice();
  if (x >= 1) renderer.lutFade = null;
  return x < 1;
}

/**
 * The state and procedural time for loop time t, with the renderer's lookup tables and layer
 * pictures up to date. `height` is the output height in pixels (text is drawn to match it). `pass`
 * is how many loops have played (keyframes go back and forth, see animate). With `smooth`, big
 * color changes fade in; `fading` says the preview should keep drawing until the fade is done.
 */
export function prepareFrame(renderer, state, loopT, height, pass = 0, { smooth = false } = {}) {
  const s = animate(state, loopT, pass);
  const key = lutKey(s);
  if (renderer.lutKey !== key) {
    renderer.lutKey = key;
    const { grad, curves } = bakeLuts(s);
    showGradient(renderer, grad, smooth);
    renderer.setCurves(curves);
  }
  const fading = smooth ? stepFade(renderer) : false;
  syncLayers(renderer, s, height);
  return { state: s, t: pacedTime(state, loopT), fading };
}

export function renderFrame(renderer, state, loopT, size, pass = 0) {
  const f = prepareFrame(renderer, state, loopT, size.height, pass);
  renderer.render(f.state, f.t, size);
  return f.state;
}
