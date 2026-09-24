// One rendered frame: applies keyframes and pacing, re-bakes the color/curve lookup tables when
// they changed, and renders. Shared by the preview, every export and the live wallpaper.

import { animate, pacedTime } from './keyframes.js';
import { bakeLuts } from './luts.js';
import { syncLayers } from './layers.js';

const lutKey = (s) => JSON.stringify([s.gradient.stops, s.gradient.space, s.gradient.easing, s.shape.curveX, s.shape.curveY, s.shape.tone, s.shape.curveSmooth]);

/**
 * The state and procedural time for loop time t, with the renderer's lookup tables and layer
 * pictures up to date. `height` is the output height in pixels (text is drawn to match it).
 */
export function prepareFrame(renderer, state, loopT, height) {
  const s = animate(state, loopT);
  const key = lutKey(s);
  if (renderer.lutKey !== key) {
    renderer.lutKey = key;
    const { grad, curves } = bakeLuts(s);
    renderer.setGradient(grad);
    renderer.setCurves(curves);
  }
  syncLayers(renderer, s, height);
  return { state: s, t: pacedTime(state, loopT) };
}

export function renderFrame(renderer, state, loopT, size) {
  const f = prepareFrame(renderer, state, loopT, size.height);
  renderer.render(f.state, f.t, size);
  return f.state;
}
