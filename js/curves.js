// Curves: monotone cubic interpolation (Fritsch–Carlson) so shapes never overshoot 0..1.

import { LUT_SIZE } from './color.js';

export function normalizeCurve(points) {
  const pts = points
    .map(([x, y]) => [Math.min(1, Math.max(0, x)), Math.min(1, Math.max(0, y))])
    .sort((a, b) => a[0] - b[0]);
  if (pts.length === 0) return [[0, 0], [1, 1]];
  if (pts[0][0] > 0) pts.unshift([0, pts[0][1]]);
  if (pts[pts.length - 1][0] < 1) pts.push([1, pts[pts.length - 1][1]]);
  return pts;
}

/** Returns f(x) for the given control points (sorted by x). `smooth` false = straight segments. */
export function curveFn(points, smooth = true) {
  const pts = normalizeCurve(points);
  const n = pts.length;
  if (n === 1) return () => pts[0][1];
  const xs = pts.map((p) => p[0]);
  const ys = pts.map((p) => p[1]);
  if (!smooth) {
    return (x) => {
      if (x <= xs[0]) return ys[0];
      if (x >= xs[n - 1]) return ys[n - 1];
      let i = 0;
      while (i < n - 2 && x > xs[i + 1]) i++;
      const span = xs[i + 1] - xs[i];
      return span <= 1e-9 ? ys[i + 1] : ys[i] + ((ys[i + 1] - ys[i]) * (x - xs[i])) / span;
    };
  }
  const d = [];
  const m = new Array(n);
  for (let i = 0; i < n - 1; i++) {
    const dx = xs[i + 1] - xs[i];
    d.push(dx <= 1e-9 ? 0 : (ys[i + 1] - ys[i]) / dx);
  }
  m[0] = d[0];
  m[n - 1] = d[n - 2];
  for (let i = 1; i < n - 1; i++) {
    m[i] = d[i - 1] * d[i] <= 0 ? 0 : (d[i - 1] + d[i]) / 2;
  }
  for (let i = 0; i < n - 1; i++) {
    if (d[i] === 0) {
      m[i] = 0;
      m[i + 1] = 0;
      continue;
    }
    const a = m[i] / d[i];
    const b = m[i + 1] / d[i];
    const s = a * a + b * b;
    if (s > 9) {
      const t = 3 / Math.sqrt(s);
      m[i] = t * a * d[i];
      m[i + 1] = t * b * d[i];
    }
  }
  return (x) => {
    if (x <= xs[0]) return ys[0];
    if (x >= xs[n - 1]) return ys[n - 1];
    let i = 0;
    while (i < n - 2 && x > xs[i + 1]) i++;
    const h = xs[i + 1] - xs[i];
    if (h <= 1e-9) return ys[i + 1];
    const t = (x - xs[i]) / h;
    const t2 = t * t;
    const t3 = t2 * t;
    const y =
      (2 * t3 - 3 * t2 + 1) * ys[i] +
      (t3 - 2 * t2 + t) * h * m[i] +
      (-2 * t3 + 3 * t2) * ys[i + 1] +
      (t3 - t2) * h * m[i + 1];
    return Math.min(1, Math.max(0, y));
  };
}

/** Bake several curves into one Float32Array (one row of LUT_SIZE per curve). */
export function bakeCurves(curves, size = LUT_SIZE, smooth = true) {
  const out = new Float32Array(size * curves.length);
  curves.forEach((points, row) => {
    const f = curveFn(points, row === 2 || smooth);
    for (let i = 0; i < size; i++) out[row * size + i] = f(i / (size - 1));
  });
  return out;
}

export const CURVE_PRESETS = [
  { id: 'linear', label: 'Linear', points: [[0, 0], [1, 1]] },
  { id: 'reverse', label: 'Reverse', points: [[0, 1], [1, 0]] },
  { id: 'easeIn', label: 'Ease in', points: [[0, 0], [0.6, 0.18], [1, 1]] },
  { id: 'easeOut', label: 'Ease out', points: [[0, 0], [0.4, 0.82], [1, 1]] },
  { id: 's', label: 'S-curve', points: [[0, 0], [0.3, 0.1], [0.7, 0.9], [1, 1]] },
  { id: 'hill', label: 'Hill', points: [[0, 0], [0.5, 1], [1, 0]] },
  { id: 'valley', label: 'Valley', points: [[0, 1], [0.5, 0], [1, 1]] },
  { id: 'doubleHill', label: 'Double hill', points: [[0, 0.1], [0.25, 0.9], [0.5, 0.2], [0.75, 0.95], [1, 0.1]] },
  { id: 'wave', label: 'Wave', points: [[0, 0.5], [0.2, 0.95], [0.45, 0.1], [0.7, 0.85], [1, 0.3]] },
  { id: 'plateau', label: 'Plateau', points: [[0, 0], [0.3, 0.85], [0.7, 0.85], [1, 1]] },
  { id: 'steps', label: 'Terraces', points: [[0, 0], [0.22, 0.25], [0.3, 0.3], [0.48, 0.55], [0.56, 0.6], [0.74, 0.85], [0.82, 0.9], [1, 1]] },
  { id: 'flat', label: 'Flat', points: [[0, 0.5], [1, 0.5]] },
];
