// Edit: one finished frame. The photo (or the video's current frame) is developed on its own
// canvas, handed to the Studio renderer as its picture layer, then framed and finished there.

import { bakeLuts } from '../luts.js';
import { Develop } from './develop.js';
import { renderState, developSize } from './model.js';
import { cachedLut } from './film.js';

const lutKey = (s) => JSON.stringify([s.gradient.stops, s.shape.curveX, s.shape.curveY, s.shape.tone]);

/**
 * Draw `source` (a picture or a video, at its current frame) with the edit `edit` on `renderer`,
 * at width × height. `time` is seconds into the motion and `seconds` its length (grain, film and
 * the light leak move with it); `still` draws a picture that doesn't move; `fresh` uploads a
 * picture again even if it is the same canvas (a new video frame drawn into it).
 */
export function drawEdit(renderer, develop, source, edit, { width, height, time = 0, seconds = 8, still = false, fresh = false }) {
  develop.setSource(source, { force: fresh });
  const sw = source.videoWidth || source.naturalWidth || source.width || 1;
  const sh = source.videoHeight || source.naturalHeight || source.height || 1;
  // Developed at the size it will be shown at (more when zoomed in), never more than the source.
  const long = Math.min(4096, Math.max(width, height) * Math.max(1, edit.frame.zoom) * 1.15);
  const ds = developSize(edit, sw, sh, long);
  const phase = still ? 0 : ((time / Math.max(0.5, seconds)) % 1 + 1) % 1;
  // How many developed pixels make one final pixel (grain and dust are sized in final pixels).
  const pa = ds.width / ds.height;
  const fa = width / height;
  const cover = edit.frame.fit !== 'contain' && !(edit.film.overscan > 0);
  const shownH = ((cover ? pa > fa : pa < fa) ? height : width / pa) * Math.max(0.1, edit.frame.zoom);
  const px = ds.height / Math.max(1, shownH);
  const pic = develop.render(edit, ds.width, ds.height, { phase, time, still, px, lut: cachedLut(edit.film.lut) });
  renderer.setSprite(0, pic);
  const st = renderState(edit, { width, height, picAspect: ds.width / ds.height, seconds, still });
  const key = lutKey(st);
  if (renderer.lutKey !== key) {
    renderer.lutKey = key;
    const { grad, curves } = bakeLuts(st);
    renderer.setGradient(grad);
    renderer.setCurves(curves);
  }
  renderer.render(st, still ? 0.12 : phase, { width, height });
  return st;
}

export { Develop };
