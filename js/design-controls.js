// The controls that shape a design: each preset's own Customize controls (defined in presets.js),
// or general ones for custom designs. The Customize section shows them; Remix and AI variations
// change a design through them, within their ranges.

import { getPath, setPath } from './state.js';
import { SCENE_PRESETS } from './presets.js';

export const GENERIC_CONTROLS = [
  { kind: 'color', path: 'gradient.stops.0.color', label: 'First color' },
  { kind: 'color', path: (s) => `gradient.stops.${s.gradient.stops.length - 1}.color`, label: 'Last color' },
  { kind: 'slider', path: 'shape.zoom', label: 'Scale', min: 0.1, max: 4, step: 0.01 },
  { kind: 'slider', path: 'shape.angle', label: 'Angle', min: 0, max: 360, step: 1, unit: '°' },
  { kind: 'slider', path: 'distort.warp', label: 'Warp', min: 0, max: 1.5, step: 0.01 },
  { kind: 'slider', path: 'distort.blur', label: 'Blur', min: 0, max: 1, step: 0.005 },
  { kind: 'slider', path: 'effects.grain', label: 'Grain', min: 0, max: 1, step: 0.005 },
];

/** The design's preset (if it is one) and its control list: the Customize controls, or general ones. */
export function designControls(state) {
  const preset = SCENE_PRESETS.find((p) => p.id === state.preset) || null;
  return { preset, controls: preset?.controls?.length ? preset.controls : GENERIC_CONTROLS };
}

/**
 * The number controls a design has right now, resolved: { label, path, paths, min, max, integer,
 * value }. A control can move several settings together (`paths`, like Customize's linked sliders):
 * `path` is the first, and its value the control's. Controls that don't apply (hidden, or for
 * settings the design doesn't have) are left out.
 */
export function numberControls(state) {
  const out = [];
  for (const c of designControls(state).controls) {
    if (c.kind && c.kind !== 'slider') continue;
    if (c.when && !c.when(state)) continue;
    const paths = (c.paths || [typeof c.path === 'function' ? c.path(state) : c.path]).filter((p) => typeof p === 'string' && typeof getPath(state, p) === 'number');
    if (!paths.length) continue;
    const value = getPath(state, paths[0]);
    if (!Number.isFinite(value)) continue;
    out.push({ label: c.label, path: paths[0], paths, min: c.min, max: c.max, integer: !!c.integer, value });
  }
  return out;
}

/** Set a control (one from numberControls) to v: every setting it moves. */
export function setControl(state, c, v) {
  for (const p of c.paths || [c.path]) setPath(state, p, v);
}
