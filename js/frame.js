// One rendered frame: applies keyframes and pacing, re-bakes the color/curve lookup tables when
// they changed, and renders. Shared by the preview, every export and the live wallpaper.

import { animate, pacedTime } from './keyframes.js';
import { bakeLuts } from './luts.js';
import { syncLayers, fitText } from './layers.js';

const lutKey = (s) => JSON.stringify([s.gradient.stops, s.gradient.space, s.gradient.easing, s.shape.curveX, s.shape.curveY, s.shape.tone, s.shape.curveSmooth]);

/**
 * The state and procedural time for loop time t, with the renderer's lookup tables and layer
 * pictures up to date. `height` is the output height in pixels (text is drawn to match it). `pass`
 * is how many loops have played (keyframes go back and forth, see animate).
 */
export function prepareFrame(renderer, state, loopT, height, pass = 0) {
  const s = fitText(animate(state, loopT, pass), loopT);
  const key = lutKey(s);
  if (renderer.lutKey !== key) {
    renderer.lutKey = key;
    const { grad, curves } = bakeLuts(s);
    renderer.setGradient(grad);
    renderer.setCurves(curves);
  }
  syncLayers(renderer, s, height, { loopT, pass });
  return { state: s, t: pacedTime(state, loopT) };
}

/** Whether this frame can be drawn without making the page wait for shaders (Renderer.ready). */
export function frameReady(renderer, state, loopT, size) {
  return renderer.ready(animate(state, loopT, 0), size.width / Math.max(1, size.height));
}

export function renderFrame(renderer, state, loopT, size, pass = 0) {
  const f = prepareFrame(renderer, state, loopT, size.height, pass);
  renderer.render(f.state, f.t, size);
  return f.state;
}
