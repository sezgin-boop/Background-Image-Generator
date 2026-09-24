import { bakeGradient } from './color.js';
import { bakeCurves } from './curves.js';

/** Bake the lookup textures a state needs. */
export function bakeLuts(state) {
  return {
    grad: bakeGradient(state.gradient.stops, state.gradient),
    curves: bakeCurves([state.shape.curveX, state.shape.curveY, state.shape.tone], undefined, state.shape.curveSmooth !== false),
  };
}
