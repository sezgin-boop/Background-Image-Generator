// Layouts: the geometry of photo collages. A collage is a list of cells (photo frames) in an
// area, made by cutting it with straight or shaped lines (slanted, wavy, zigzag, a chevron, an
// arc), by rays from a point (a pie, a starburst), or around a shape in the middle (a circle, a
// heart, a diamond, a hexagon, a star). The spacing between photos comes from moving every
// cell's outline in by half of it (the area is first grown by as much, so the outer edges stay on
// the margin), and polygon corners can be rounded, so every collage follows the Spacing and
// Corners sliders like a plain grid does.
//
// A layout is described by a spec (plain data, kept on the page so it can be changed later):
//   fam    'tree' (rows and columns inside each other), 'strips', 'grid', 'burst' or 'center'
//   tree   for 'tree': a node { d: 'h' (rows) | 'v' (columns), w: [weights], k: [children] } or
//          { d, n } for n equal parts; a child is 0 (a photo) or another node
//   n      strips: how many; burst: how many slices; center: how many rays around the shape
//   rows, cols  grid size
//   dir    strips: 'h' (one under another) or 'v' (side by side)
//   edge   how the cuts look: straight, slant, wave, zigzag, chevron or arc; amt how much (a
//          share of the area's short side); waves: how many waves (wave) or teeth (zigzag)
//   bal    tree: the first part's share when the top split has two parts
//   shape, size, cx, cy, rot   center/burst: the shape, its size (share of the short side),
//          where the middle is (shares of the area) and how the rays are turned (degrees)
//   mx, my, turn   mirrored left to right, top to bottom, turned a quarter (rows become columns)
//   cw, ch  tree, strips and grid: each photo's own width and height (by photo, in reading
//          order), times its usual share; a photo's width takes room from the photos beside it

const TAU = Math.PI * 2;
export const EDGES = ['straight', 'slant', 'wave', 'zigzag', 'chevron', 'arc'];
export const SHAPES = ['circle', 'heart', 'diamond', 'hexagon', 'star'];

const sum = (a) => a.reduce((s, v) => s + v, 0);
const lerp = (a, b, t) => [a[0] + (b[0] - a[0]) * t, a[1] + (b[1] - a[1]) * t];

// ---------------------------------------------------------------- cuts

/**
 * A cut across the area: v = f(u), where u runs along the cut and v across it (for a row cut u
 * is x and v is y). `at` is where its middle line is, `amp` how far it bends (px), `span` the
 * stretch of u its shape is laid over. `us` are the points to follow it by.
 */
export function makeCut(edge, at, amp, span, waves = 1) {
  const [u0, u1] = span;
  const L = u1 - u0 || 1;
  let prof = () => 0;
  let ts = [];
  if (edge === 'slant') prof = (s) => s - 0.5;
  else if (edge === 'wave') {
    const k = Math.max(0.5, waves);
    prof = (s) => 0.5 * Math.sin(TAU * k * s);
    ts = Array.from({ length: Math.ceil(36 * k) + 1 }, (_, i) => i / Math.ceil(36 * k));
  } else if (edge === 'zigzag') {
    const k = Math.max(1, Math.round(waves));
    prof = (s) => Math.abs(((((s * k) % 1) + 1) % 1) * 2 - 1) - 0.5;
    ts = Array.from({ length: 2 * k + 1 }, (_, i) => i / (2 * k));
  } else if (edge === 'chevron') {
    prof = (s) => 0.5 - Math.abs(2 * s - 1);
    ts = [0, 0.5, 1];
  } else if (edge === 'arc') {
    prof = (s) => 0.5 - (2 * s - 1) ** 2;
    ts = Array.from({ length: 33 }, (_, i) => i / 32);
  }
  return { f: (u) => at + amp * prof((u - u0) / L), us: ts.map((s) => u0 + s * L) };
}

/**
 * The part of a polygon on one side of a cut (`less`: the side with the smaller v). Where the
 * polygon's outline leaves that side and comes back, the new outline follows the cut.
 */
export function clipSide(poly, axis, cut, less) {
  if (poly.length < 3) return [];
  const U = axis === 'y' ? 0 : 1;
  const V = 1 - U;
  const side = (p) => (p[V] - cut.f(p[U])) * (less ? 1 : -1);
  const pts = [];
  const n = poly.length;
  for (let i = 0; i < n; i++) {
    const a = poly[i];
    const b = poly[(i + 1) % n];
    const ina = side(a) <= 0;
    const inb = side(b) <= 0;
    if (ina) pts.push({ p: a });
    if (ina !== inb) {
      let lo = 0;
      let hi = 1;
      for (let k = 0; k < 32; k++) {
        const m = (lo + hi) / 2;
        if ((side(lerp(a, b, m)) <= 0) === ina) lo = m;
        else hi = m;
      }
      pts.push({ p: lerp(a, b, (lo + hi) / 2), cross: ina ? 'exit' : 'enter' });
    }
  }
  if (pts.length < 3) return [];
  const out = [];
  for (let i = 0; i < pts.length; i++) {
    out.push(pts[i].p);
    if (pts[i].cross !== 'exit') continue;
    const next = pts[(i + 1) % pts.length];
    if (next.cross !== 'enter') continue;
    const a = pts[i].p[U];
    const b = next.p[U];
    const us = a < b ? cut.us.filter((u) => u > a && u < b) : cut.us.filter((u) => u < a && u > b).reverse();
    for (const u of us) {
      const q = [0, 0];
      q[U] = u;
      q[V] = cut.f(u);
      out.push(q);
    }
  }
  return out;
}

// ---------------------------------------------------------------- the layouts

const rectPoly = (r) => [[r.x, r.y], [r.x + r.w, r.y], [r.x + r.w, r.y + r.h], [r.x, r.y + r.h]];

/** A tree node in its long form: weights and children. */
function nodeOf(node) {
  if (!node || typeof node !== 'object') return null;
  const w = node.w || (node.k ? node.k.map(() => 1) : Array.from({ length: Math.max(1, node.n || 1) }, () => 1));
  const k = node.k || w.map(() => 0);
  return { d: node.d === 'v' ? 'v' : 'h', w, k };
}

/** Cells of a tree of rows and columns; every cut has the spec's edge. */
function treeCells(node, rect, poly, ctx, depth = 0) {
  const nd = nodeOf(node);
  if (!nd) return [{ outer: poly }];
  const id = ctx.sid++;
  const w = nd.w.slice();
  if (depth === 0 && ctx.bal != null && w.length === 2) {
    const b = Math.min(0.85, Math.max(0.15, ctx.bal));
    w[0] = b;
    w[1] = 1 - b;
  }
  // Photos made wider or taller take more of this split (see cellSplits).
  if (ctx.mult) for (let i = 0; i < w.length; i++) w[i] *= ctx.mult(id, i);
  const tot = sum(w) || 1;
  const rows = nd.d === 'h';
  const axis = rows ? 'y' : 'x';
  const cells = [];
  let rest = poly;
  let acc = 0;
  w.forEach((wt, i) => {
    const r0 = acc / tot;
    acc += wt;
    const r1 = acc / tot;
    const sub = rows ? { x: rect.x, y: rect.y + r0 * rect.h, w: rect.w, h: (r1 - r0) * rect.h } : { x: rect.x + r0 * rect.w, y: rect.y, w: (r1 - r0) * rect.w, h: rect.h };
    let piece = rest;
    if (i < w.length - 1) {
      const cut = ctx.cut(axis, rows ? rect.y + r1 * rect.h : rect.x + r1 * rect.w, ctx.n++);
      piece = clipSide(rest, axis, cut, true);
      rest = clipSide(rest, axis, cut, false);
    }
    cells.push(...treeCells(nd.k[i], sub, piece.length >= 3 ? piece : rectPoly({ ...sub, w: 1, h: 1 }), ctx, depth + 1));
  });
  return cells;
}

/** Where a ray from c at angle a leaves the rectangle. */
function hitRect(A, c, a) {
  const dx = Math.cos(a);
  const dy = Math.sin(a);
  let t = Infinity;
  if (dx > 1e-9) t = Math.min(t, (A.x + A.w - c[0]) / dx);
  if (dx < -1e-9) t = Math.min(t, (A.x - c[0]) / dx);
  if (dy > 1e-9) t = Math.min(t, (A.y + A.h - c[1]) / dy);
  if (dy < -1e-9) t = Math.min(t, (A.y - c[1]) / dy);
  return [c[0] + dx * t, c[1] + dy * t];
}

const wrap = (a) => ((a % TAU) + TAU) % TAU;

/** The rectangle's corners seen from c between angles a0 and a1 (a1 > a0), in order. */
function cornersBetween(A, c, a0, a1) {
  return rectPoly(A)
    .map((p) => ({ p, d: wrap(Math.atan2(p[1] - c[1], p[0] - c[0]) - a0) }))
    .filter((q) => q.d > 1e-9 && q.d < a1 - a0 - 1e-9)
    .sort((q, r) => q.d - r.d)
    .map((q) => q.p);
}

/** A shape's outline around c, `s` px across, its points in order of growing angle. */
export function shapeRing(shape, c, s) {
  const [cx, cy] = c;
  const r = s / 2;
  let pts;
  if (shape === 'heart') {
    // Two lobes and a point, traced from the dip at the top.
    pts = [];
    const bz = (p0, p1, p2, p3, n) => {
      for (let i = 1; i <= n; i++) {
        const t = i / n;
        const m = 1 - t;
        pts.push([m * m * m * p0[0] + 3 * m * m * t * p1[0] + 3 * m * t * t * p2[0] + t * t * t * p3[0], m * m * m * p0[1] + 3 * m * m * t * p1[1] + 3 * m * t * t * p2[1] + t * t * t * p3[1]]);
      }
    };
    const H = (x, y) => [cx + (x - 0.5) * s, cy + (y - 0.54) * s * 1.04];
    const top = H(0.5, 0.26);
    pts.push(top);
    bz(top, H(0.62, 0.02), H(1.02, 0.04), H(1, 0.34), 14);
    bz(H(1, 0.34), H(0.98, 0.62), H(0.7, 0.8), H(0.5, 1), 14);
    bz(H(0.5, 1), H(0.3, 0.8), H(0.02, 0.62), H(0, 0.34), 14);
    bz(H(0, 0.34), H(-0.02, 0.04), H(0.38, 0.02), top, 14);
    pts.pop();
  } else {
    const k = shape === 'diamond' ? 4 : shape === 'hexagon' ? 6 : shape === 'star' ? 10 : 72;
    const a0 = shape === 'diamond' || shape === 'star' ? -Math.PI / 2 : shape === 'hexagon' ? 0 : 0;
    pts = Array.from({ length: k }, (_, i) => {
      const a = a0 + (i / k) * TAU;
      const rr = shape === 'star' && i % 2 ? r * 0.48 : r;
      return [cx + Math.cos(a) * rr, cy + Math.sin(a) * rr];
    });
  }
  // Points in order of growing angle (atan2) around c.
  let turn = 0;
  for (let i = 0; i < pts.length; i++) {
    const a = Math.atan2(pts[i][1] - cy, pts[i][0] - cx);
    const b = Math.atan2(pts[(i + 1) % pts.length][1] - cy, pts[(i + 1) % pts.length][0] - cx);
    let d = b - a;
    if (d > Math.PI) d -= TAU;
    if (d < -Math.PI) d += TAU;
    turn += d;
  }
  return turn < 0 ? pts.reverse() : pts;
}

/** Where a ray from c at angle a crosses a ring around c: the point and the edge it is on. */
function hitRing(ring, c, a) {
  const dx = Math.cos(a);
  const dy = Math.sin(a);
  let best = null;
  for (let i = 0; i < ring.length; i++) {
    const p = ring[i];
    const q = ring[(i + 1) % ring.length];
    const ex = q[0] - p[0];
    const ey = q[1] - p[1];
    const den = dx * ey - dy * ex;
    if (Math.abs(den) < 1e-12) continue;
    const t = ((p[0] - c[0]) * ey - (p[1] - c[1]) * ex) / den;
    const s = ((p[0] - c[0]) * dy - (p[1] - c[1]) * dx) / den;
    if (t > 0 && s >= -1e-9 && s <= 1 + 1e-9 && (!best || t < best.t)) best = { t, e: i, p: [c[0] + dx * t, c[1] + dy * t] };
  }
  return best;
}

/** Slices of the area between rays from c, around an optional shape (a ring) in the middle. */
function rayCells(A, c, n, rot, ring) {
  const cells = [];
  if (ring && n === 0) return [{ outer: rectPoly(A), holes: [ring] }];
  for (let i = 0; i < n; i++) {
    const a0 = rot + (i / n) * TAU;
    const a1 = rot + ((i + 1) / n) * TAU;
    const pts = [];
    const h0 = ring && hitRing(ring, c, a0);
    const h1 = ring && hitRing(ring, c, a1);
    pts.push(h0 ? h0.p : c, hitRect(A, c, a0), ...cornersBetween(A, c, a0, a1), hitRect(A, c, a1));
    if (h0 && h1) {
      pts.push(h1.p);
      // Back along the shape's outline, from the second ray to the first.
      const m = ring.length;
      let e = h1.e;
      const stop = h0.e;
      for (let k = 0; k < m && !(e === stop && (n > 1 || k > 0)); k++) {
        pts.push(ring[e]);
        e = (e - 1 + m) % m;
      }
    }
    cells.push({ outer: pts });
  }
  return cells;
}

/** The cells of a spec in an area (before spacing), each { outer, holes }. */
function rawCells(spec, A) {
  const S = Math.min(A.w, A.h);
  const amp = Math.max(0, spec.amt ?? 0.12) * S;
  const edge = EDGES.includes(spec.edge) ? spec.edge : 'straight';
  const waves = spec.waves || (edge === 'zigzag' ? 3 : 1);
  const ctx = {
    n: 0,
    sid: 0,
    mult: splitMult(spec),
    bal: spec.bal,
    // Every cut is laid over the whole area, so cuts that line up (a grid) join into one line.
    cut: (axis, at) => makeCut(edge === 'straight' ? 'straight' : edge, at, amp, axis === 'y' ? [A.x, A.x + A.w] : [A.y, A.y + A.h], waves),
  };
  const fam = spec.fam;
  if (fam === 'strips') {
    const n = Math.max(1, Math.min(16, Math.round(spec.n || 3)));
    return treeCells({ d: spec.dir === 'v' ? 'v' : 'h', n }, A, rectPoly(A), { ...ctx, bal: null });
  }
  if (fam === 'grid') {
    const rows = Math.max(1, Math.round(spec.rows || 2));
    const cols = Math.max(1, Math.round(spec.cols || 2));
    return treeCells({ d: 'h', n: rows, k: Array.from({ length: rows }, () => ({ d: 'v', n: cols })) }, A, rectPoly(A), { ...ctx, bal: null });
  }
  const c = [A.x + (spec.cx ?? 0.5) * A.w, A.y + (spec.cy ?? 0.5) * A.h];
  const rot = ((spec.rot ?? -90) * Math.PI) / 180;
  // Slices in reading order: by rows (thirds of the area), then left to right.
  const reading = (cells) => cells
    .map((cell) => {
      const n = cell.outer.length || 1;
      const mx = cell.outer.reduce((a, p) => a + p[0], 0) / n;
      const my = cell.outer.reduce((a, p) => a + p[1], 0) / n;
      return { cell, row: Math.round(((my - A.y) / A.h) * 3), mx };
    })
    .sort((p, q) => p.row - q.row || p.mx - q.mx)
    .map((q) => q.cell);
  if (fam === 'burst') return reading(rayCells(A, c, Math.max(2, Math.min(12, Math.round(spec.n || 4))), rot, null));
  if (fam === 'center') {
    const ring = shapeRing(SHAPES.includes(spec.shape) ? spec.shape : 'circle', c, Math.max(0.1, spec.size ?? 0.5) * S);
    return [{ outer: ring }, ...reading(rayCells(A, c, Math.max(0, Math.min(8, Math.round(spec.n ?? 4))), rot, ring))];
  }
  return treeCells(spec.tree || { d: 'h', n: 2 }, A, rectPoly(A), ctx);
}

// ---------------------------------------------------------------- each photo's size

/** The tree a layout is cut by (tree, strips and grid layouts), or null (slices, a shape). */
function treeOf(spec) {
  if (spec.fam === 'strips') return { d: spec.dir === 'v' ? 'v' : 'h', n: Math.max(1, Math.min(16, Math.round(spec.n || 3))) };
  if (spec.fam === 'grid') {
    const rows = Math.max(1, Math.round(spec.rows || 2));
    const cols = Math.max(1, Math.round(spec.cols || 2));
    return { d: 'h', n: rows, k: Array.from({ length: rows }, () => ({ d: 'v', n: cols })) };
  }
  if (spec.fam === 'burst' || spec.fam === 'center') return null;
  return spec.tree || { d: 'h', n: 2 };
}

/**
 * For each photo of a tree layout, the nearest split across (x) and down (y) it is in, as
 * [split, part]: its width is shared out at the first, its height at the second. Splits are
 * numbered as the layout is cut (the same order treeCells goes in).
 */
export function cellSplits(spec) {
  const root = treeOf(spec);
  const out = [];
  if (!root) return out;
  let sid = 0;
  const walk = (node, near) => {
    const nd = nodeOf(node);
    if (!nd) {
      out.push(near);
      return;
    }
    const id = sid++;
    const axis = nd.d === 'h' ? 'y' : 'x';
    nd.k.forEach((k, i) => walk(k, nd.w.length > 1 ? { ...near, [axis]: [id, i] } : near));
  };
  walk(root, {});
  return out;
}

/** (split, part) -> how much more room that part takes, from the photos' widths and heights. */
function splitMult(spec) {
  if (!spec.cw && !spec.ch) return null;
  // Made in a turned area when `turn`: a photo's width is then shared out down the tree.
  const along = { x: spec.turn ? spec.ch : spec.cw, y: spec.turn ? spec.cw : spec.ch };
  const acc = new Map();
  cellSplits(spec).forEach((near, leaf) => {
    for (const axis of ['x', 'y']) {
      if (!near[axis]) continue;
      const v = along[axis]?.[leaf];
      const key = near[axis].join(':');
      const a = acc.get(key) || [0, 0];
      a[0] += Number.isFinite(v) ? v : 1;
      a[1] += 1;
      acc.set(key, a);
    }
  });
  return (id, i) => {
    const a = acc.get(`${id}:${i}`);
    return a ? Math.min(4, Math.max(0.25, a[0] / a[1])) : 1;
  };
}

/**
 * Photo `i` of a layout: whether its width and its height can change (`w`, `h`), and the photos
 * that change with it (the ones in the same part of the same split), as indexes.
 */
export function cellSizing(spec, i) {
  const splits = cellSplits(spec);
  const me = splits[i];
  if (!me) return { w: null, h: null };
  const axisOf = (visual) => (spec.turn ? (visual === 'w' ? 'y' : 'x') : visual === 'w' ? 'x' : 'y');
  const group = (axis) => {
    if (!me[axis]) return null;
    const key = me[axis].join(':');
    return splits.map((s, j) => (s[axis] && s[axis].join(':') === key ? j : -1)).filter((j) => j >= 0);
  };
  return { w: group(axisOf('w')), h: group(axisOf('h')) };
}

// ---------------------------------------------------------------- spacing and corners

function area2(ring) {
  let s = 0;
  for (let i = 0; i < ring.length; i++) {
    const p = ring[i];
    const q = ring[(i + 1) % ring.length];
    s += p[0] * q[1] - q[0] * p[1];
  }
  return s / 2;
}

/** Drop points that sit on the one before (or on the first). */
function tidy(ring, eps = 0.05) {
  const out = [];
  for (const p of ring) {
    const q = out[out.length - 1];
    if (!q || Math.hypot(p[0] - q[0], p[1] - q[1]) > eps) out.push(p);
  }
  while (out.length > 2 && Math.hypot(out[0][0] - out[out.length - 1][0], out[0][1] - out[out.length - 1][1]) <= eps) out.pop();
  return out;
}

/** Move a ring's outline by d toward its inside (a negative d moves it out). */
export function insetRing(ring, d) {
  const r = tidy(ring);
  const n = r.length;
  if (n < 3 || !d) return r;
  const s = area2(r) > 0 ? 1 : -1;
  const normal = (p, q) => {
    const L = Math.hypot(q[0] - p[0], q[1] - p[1]) || 1;
    return [(-(q[1] - p[1]) / L) * s, ((q[0] - p[0]) / L) * s];
  };
  return r.map((p, i) => {
    const n1 = normal(r[(i - 1 + n) % n], p);
    const n2 = normal(p, r[(i + 1) % n]);
    const k = 1 + n1[0] * n2[0] + n1[1] * n2[1];
    let mx = (n1[0] + n2[0]) / Math.max(k, 1e-6);
    let my = (n1[1] + n2[1]) / Math.max(k, 1e-6);
    // A very sharp corner would push its point far away: keep it near.
    const len = Math.hypot(mx, my);
    if (len > 4) {
      mx = (mx / len) * 4;
      my = (my / len) * 4;
    }
    return [p[0] + mx * d, p[1] + my * d];
  });
}

/** Round a ring's corners (turns sharper than about 20°) to radius r. */
export function roundRing(ring, r) {
  const n = ring.length;
  if (!r || n < 3) return ring;
  const out = [];
  for (let i = 0; i < n; i++) {
    const p = ring[i];
    const a = ring[(i - 1 + n) % n];
    const b = ring[(i + 1) % n];
    const l1 = Math.hypot(p[0] - a[0], p[1] - a[1]);
    const l2 = Math.hypot(b[0] - p[0], b[1] - p[1]);
    if (l1 < 1e-6 || l2 < 1e-6) continue;
    const u1 = [(p[0] - a[0]) / l1, (p[1] - a[1]) / l1];
    const u2 = [(b[0] - p[0]) / l2, (b[1] - p[1]) / l2];
    const cos = Math.max(-1, Math.min(1, u1[0] * u2[0] + u1[1] * u2[1]));
    const turn = Math.acos(cos);
    if (turn < 0.35) {
      out.push(p);
      continue;
    }
    // The corner's own angle, and how far back along each side the curve starts.
    const inner = Math.PI - turn;
    const t = Math.min(r / Math.tan(inner / 2), l1 * 0.48, l2 * 0.48);
    const p1 = [p[0] - u1[0] * t, p[1] - u1[1] * t];
    const p2 = [p[0] + u2[0] * t, p[1] + u2[1] * t];
    const steps = 6;
    for (let k = 0; k <= steps; k++) {
      const s = k / steps;
      const m = 1 - s;
      out.push([m * m * p1[0] + 2 * m * s * p[0] + s * s * p2[0], m * m * p1[1] + 2 * m * s * p[1] + s * s * p2[1]]);
    }
  }
  return out;
}

const isRect = (ring) => ring.length === 4 && ring.every((p, i) => {
  const q = ring[(i + 1) % 4];
  return Math.abs(p[0] - q[0]) < 0.01 || Math.abs(p[1] - q[1]) < 0.01;
});

/** Mirror and turn a layout's points (made in an area that is turned when `turn`) back into A. */
function placer(spec, A) {
  return (p) => {
    let [x, y] = p;
    if (spec.turn) [x, y] = [A.x + (y - A.y), A.y + (x - A.x)];
    if (spec.mx) x = 2 * A.x + A.w - x;
    if (spec.my) y = 2 * A.y + A.h - y;
    return [x, y];
  };
}

/**
 * The photo frames of a layout in area A (page px) with spacing `gap` and corner radius
 * `radius` (px): each { x, y, w, h } and, for a frame that isn't a plain rectangle, `pts` (and
 * `holes`) as shares of that box.
 */
export function layoutCells(spec, A, { gap = 0, radius = 0 } = {}) {
  // Made in an area grown by half the spacing, then moved in by as much: the outer edges land on A.
  const g = gap / 2;
  const B = { x: A.x - g, y: A.y - g, w: A.w + 2 * g, h: A.h + 2 * g };
  const Bt = spec.turn ? { x: B.x, y: B.y, w: B.h, h: B.w } : B;
  const place = placer(spec, B);
  return rawCells(spec, Bt).map((cell) => {
    let outer = insetRing(cell.outer.map(place), g);
    let holes = (cell.holes || []).map((hl) => insetRing(hl.map(place), -g));
    if (isRect(outer) && !holes.length) {
      const xs = outer.map((p) => p[0]);
      const ys = outer.map((p) => p[1]);
      const x = Math.min(...xs);
      const y = Math.min(...ys);
      return { x, y, w: Math.max(1, Math.max(...xs) - x), h: Math.max(1, Math.max(...ys) - y), rect: true };
    }
    if (radius) {
      outer = roundRing(outer, radius);
      holes = holes.map((hl) => roundRing(hl, radius));
    }
    if (outer.length < 3) outer = [[A.x, A.y], [A.x + 1, A.y], [A.x + 1, A.y + 1]];
    const xs = outer.map((p) => p[0]);
    const ys = outer.map((p) => p[1]);
    const x = Math.min(...xs);
    const y = Math.min(...ys);
    const w = Math.max(1, Math.max(...xs) - x);
    const h = Math.max(1, Math.max(...ys) - y);
    const rel = (ring) => ring.map(([px, py]) => [Math.round(((px - x) / w) * 1e4) / 1e4, Math.round(((py - y) / h) * 1e4) / 1e4]);
    return { x, y, w, h, pts: rel(outer), holes: holes.length ? holes.map(rel) : undefined };
  });
}

/** How many photos a spec holds. */
export function cellCount(spec) {
  return rawCells(spec, { x: 0, y: 0, w: 1000, h: 1000 }).length;
}

/** Is a point (shares of the box) inside a frame's outline and outside its holes? */
export function insidePts(pts, holes, x, y) {
  const inRing = (ring) => {
    let c = false;
    for (let i = 0, j = ring.length - 1; i < ring.length; j = i++) {
      const [xi, yi] = ring[i];
      const [xj, yj] = ring[j];
      if ((yi > y) !== (yj > y) && x < ((xj - xi) * (y - yi)) / (yj - yi || 1e-12) + xi) c = !c;
    }
    return c;
  };
  return inRing(pts) && !(holes || []).some(inRing);
}
