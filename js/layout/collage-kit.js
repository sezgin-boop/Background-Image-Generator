// Layouts: the collage library. Photo layouts for 2 to 16 photos, grouped by how many photos
// they hold: rows and columns, a big photo with smaller ones, stacked strips, slanted, wavy,
// zigzag and chevron cuts, slices from a point, and a heart, circle, diamond, hexagon or star in
// the middle. Each is a spec (see collage-geo.js) that the page can change: the number of photos,
// the edges, the shape, the balance, mirrored or turned. variationsOf() gives the ones next to it.

import { pic } from './tpl-kit.js';
import { collageLook } from './collages.js';
import { layoutCells, cellCount, EDGES, SHAPES } from './collage-geo.js';

const GRID = ['gap', 'radius', 'pad'];
const BGS = ['cloud-dancer', 'true-black', 'soft-pastel', 'studio-gray'];
const roleN = (i) => (i ? `photo${i + 1}` : 'photo');

// Spec shorthands: a tree of rows (h) and columns (v), strips, a grid, slices and a shape.
const rows = (k, w) => ({ d: 'h', k, ...(w ? { w } : {}) });
const cols = (k, w) => ({ d: 'v', k, ...(w ? { w } : {}) });
const H = (n) => ({ d: 'h', n });
const V = (n) => ({ d: 'v', n });
const tree = (t, o = {}) => ({ fam: 'tree', tree: t, ...o });
const strips = (n, dir = 'h', o = {}) => ({ fam: 'strips', n, dir, ...o });
const grid = (r, c, o = {}) => ({ fam: 'grid', rows: r, cols: c, ...o });
const burst = (n, o = {}) => ({ fam: 'burst', n, ...o });
const center = (shape, n, o = {}) => ({ fam: 'center', shape, n, size: 0.5, ...o });

/** The library: [id, name, spec]. */
const LIBRARY = [
  // 2 photos
  ['k2-rows', 'Halves', strips(2, 'h')],
  ['k2-cols', 'Side by side', strips(2, 'v')],
  ['k2-big', 'Big and small', tree(rows([0, 0], [2, 1]))],
  ['k2-slant', 'Slanted', strips(2, 'v', { edge: 'slant', amt: 0.32 })],
  ['k2-slant-rows', 'Slanted rows', strips(2, 'h', { edge: 'slant', amt: 0.3 })],
  ['k2-diag', 'Diagonal', strips(2, 'v', { edge: 'slant', amt: 1.1 })],
  ['k2-wave', 'Wave', strips(2, 'h', { edge: 'wave', amt: 0.14 })],
  ['k2-scurve', 'S curve', strips(2, 'v', { edge: 'wave', amt: 0.14 })],
  ['k2-arrow', 'Arrow', strips(2, 'v', { edge: 'chevron', amt: 0.16 })],
  ['k2-chevron', 'Chevron', strips(2, 'h', { edge: 'chevron', amt: 0.18 })],
  ['k2-zigzag', 'Zigzag', strips(2, 'h', { edge: 'zigzag', amt: 0.1, waves: 3 })],
  ['k2-arc', 'Hill', strips(2, 'h', { edge: 'arc', amt: 0.22 })],
  ['k2-circle', 'Circle inset', center('circle', 0, { size: 0.56 })],
  ['k2-heart', 'Heart inset', center('heart', 0, { size: 0.62 })],
  // 3 photos
  ['k3-rows', 'Three strips', strips(3, 'h')],
  ['k3-cols', 'Three columns', strips(3, 'v')],
  ['k3-top', 'One over two', tree(rows([0, V(2)], [3, 2]))],
  ['k3-bottom', 'Two over one', tree(rows([V(2), 0], [2, 3]))],
  ['k3-left', 'One and two', tree(cols([0, H(2)], [3, 2]))],
  ['k3-right', 'Two and one', tree(cols([H(2), 0], [2, 3]))],
  ['k3-slant', 'Slanted three', strips(3, 'v', { edge: 'slant', amt: 0.26 })],
  ['k3-wave', 'Waves', strips(3, 'h', { edge: 'wave', amt: 0.1 })],
  ['k3-chevron', 'Chevrons', strips(3, 'h', { edge: 'chevron', amt: 0.16 })],
  ['k3-tilt', 'Slanted trio', tree(cols([0, H(2)], [3, 2]), { edge: 'slant', amt: 0.18 })],
  ['k3-y', 'Y split', burst(3, { rot: 90, cy: 0.42 })],
  ['k3-circle', 'Circle band', center('circle', 2, { rot: 0, size: 0.5 })],
  ['k3-hexagon', 'Hexagon band', center('hexagon', 2, { rot: 0, size: 0.5 })],
  // 4 photos
  ['k4-grid', 'Four square', grid(2, 2)],
  ['k4-rows', 'Four strips', strips(4, 'h')],
  ['k4-cols', 'Four columns', strips(4, 'v')],
  ['k4-top', 'One over three', tree(rows([0, V(3)], [3, 2]))],
  ['k4-bottom', 'Three over one', tree(rows([V(3), 0], [2, 3]))],
  ['k4-left', 'One and three', tree(cols([0, H(3)], [3, 2]))],
  ['k4-right', 'Three and one', tree(cols([H(3), 0], [2, 3]))],
  ['k4-121', 'One, two, one', tree(rows([0, V(2), 0]))],
  ['k4-stagger', 'Staggered', tree(cols([rows([0, 0], [1, 2]), rows([0, 0], [2, 1])]))],
  ['k4-cross', 'Slanted cross', grid(2, 2, { edge: 'slant', amt: 0.22 })],
  ['k4-wave', 'Wavy grid', grid(2, 2, { edge: 'wave', amt: 0.12 })],
  ['k4-x', 'Corners', burst(4, { rot: 45 })],
  ['k4-circle', 'Circle and three', center('circle', 3, { rot: -90, size: 0.48 })],
  ['k4-zigzag', 'Zigzag stack', strips(4, 'h', { edge: 'zigzag', amt: 0.07, waves: 4 })],
  // 5 photos
  ['k5-rows', 'Five strips', strips(5, 'h')],
  ['k5-cols', 'Five columns', strips(5, 'v')],
  ['k5-top', 'One over four', tree(rows([0, V(4)], [2, 1]))],
  ['k5-left', 'One and four', tree(cols([0, H(4)], [2, 1]))],
  ['k5-mosaic', 'Mosaic', tree(rows([cols([0, H(2)]), V(2)], [2, 1]))],
  ['k5-23', 'Two and three', tree(rows([V(2), V(3)]))],
  ['k5-32', 'Three and two', tree(rows([V(3), V(2)]))],
  ['k5-cols23', 'Two and three columns', tree(cols([H(2), H(3)]))],
  ['k5-frame', 'Middle row', tree(rows([V(2), 0, V(2)], [1, 1.4, 1]))],
  ['k5-heart', 'Heart', center('heart', 4, { size: 0.56 })],
  ['k5-circle', 'Circle', center('circle', 4, { size: 0.5 })],
  ['k5-diamond', 'Diamond', center('diamond', 4, { size: 0.56 })],
  ['k5-star', 'Star', center('star', 4, { size: 0.62 })],
  ['k5-pie', 'Pie', burst(5)],
  ['k5-slant', 'Slanted five', strips(5, 'v', { edge: 'slant', amt: 0.24 })],
  // 6 photos
  ['k6-grid', 'Six grid', grid(3, 2)],
  ['k6-grid-wide', 'Six across', grid(2, 3)],
  ['k6-rows', 'Six strips', strips(6, 'h')],
  ['k6-cols', 'Six columns', strips(6, 'v')],
  ['k6-hero', 'Big and five', tree(cols([rows([0, V(2)], [2, 1]), H(3)], [2, 1]))],
  ['k6-mix', 'Two, one, three', tree(rows([V(2), 0, V(3)]))],
  ['k6-sun', 'Sunburst', burst(6)],
  ['k6-wave', 'Wavy six', grid(3, 2, { edge: 'wave', amt: 0.1 })],
  ['k6-circle', 'Circle and five', center('circle', 5, { size: 0.46 })],
  // 7 to 9 photos
  ['k7-rows', 'Seven strips', strips(7, 'h')],
  ['k7-hexagon', 'Hexagon', center('hexagon', 6, { size: 0.46, rot: 0 })],
  ['k8-rows', 'Eight strips', strips(8, 'h')],
  ['k8-grid', 'Eight grid', grid(4, 2)],
  ['k8-star', 'Starburst', burst(8, { rot: -90 })],
  ['k9-grid', 'Nine grid', grid(3, 3)],
  ['k9-hero', 'Big and eight', tree(rows([cols([0, H(2)], [2, 1]), V(3), V(3)], [2, 1, 1]))],
  // 10 photos and more
  ['k10-rows', 'Ten strips', strips(10, 'h')],
  ['k10-mix', 'Three, four, three', tree(rows([V(3), V(4), V(3)]))],
  ['k12-rows', 'Twelve strips', strips(12, 'h')],
  ['k12-grid', 'Twelve grid', grid(4, 3)],
  ['k16-grid', 'Sixteen grid', grid(4, 4)],
];

const isShaped = (s) => s.fam === 'burst' || s.fam === 'center' || (s.edge && s.edge !== 'straight');

/** The spec a page shows for a kit collage: its own, changed by the page's choices. */
export function specOf(t, T) {
  const o = T.collage?.opt;
  return o && o.of === t.id ? { ...t.spec, ...o } : t.spec;
}

/** The collage's frames on a page. */
export function kitPhotos(T, spec, L) {
  const A = { x: L.p, y: L.p, w: T.W - 2 * L.p, h: T.H - 2 * L.p };
  const cells = layoutCells(spec, A, { gap: L.g, radius: L.r * T.u });
  return cells.map((c, i) => {
    if (c.rect) return pic(T, roleN(i), { x: c.x, y: c.y, w: c.w, h: c.h, radius: L.r, k: i });
    const el = pic(T, roleN(i), { x: c.x, y: c.y, w: c.w, h: c.h, shape: 'poly', k: i });
    el.pts = c.pts;
    if (c.holes) el.holes = c.holes;
    return el;
  });
}

export const KIT_COLLAGES = LIBRARY.map(([id, name, spec]) => ({
  id, name, spec, kit: true, cat: 'collage', photos: cellCount(spec), shaped: isShaped(spec),
  // Strips one under another suit a story's tall page.
  story: spec.fam === 'strips' && spec.dir === 'h' && !spec.edge ? 1 : 0,
  look: { gap: 12 }, adjust: GRID, bgs: BGS,
  build(T) {
    return kitPhotos(T, specOf(this, T), collageLook(T, this.look));
  },
}));

// ---------------------------------------------------------------- what can be changed

const FAM_NAMES = { strips: 'Strips', grid: 'Grid', burst: 'Slices', center: 'Shape', tree: '' };
export const EDGE_OPTIONS = [['straight', 'Straight'], ['slant', 'Slant'], ['wave', 'Wave'], ['zigzag', 'Zigzag'], ['chevron', 'Chevron'], ['arc', 'Curve']];
export const SHAPE_OPTIONS = [['circle', 'Circle'], ['heart', 'Heart'], ['diamond', 'Diamond'], ['hexagon', 'Hexagon'], ['star', 'Star']];

/** Which controls a spec has (photo count, edges, shape…). */
export function controlsOf(spec) {
  const f = spec.fam;
  const top = f === 'tree' && spec.tree ? (spec.tree.w || []).length || spec.tree.n || (spec.tree.k || []).length : 0;
  return {
    count: f === 'strips' || f === 'grid' || f === 'burst' || f === 'center',
    edges: f === 'strips' || f === 'grid' || f === 'tree',
    shape: f === 'center',
    size: f === 'center',
    balance: f === 'tree' && top === 2,
    middle: f === 'burst' || f === 'center',
  };
}

const PHOTO_MAX = 16;

/** The spec with `n` photos (strips, a grid, slices or rays around a shape). */
export function withCount(spec, n) {
  n = Math.max(spec.fam === 'center' ? 1 : 2, Math.min(PHOTO_MAX, Math.round(n)));
  if (spec.fam === 'strips') return { ...spec, n: Math.min(12, n) };
  if (spec.fam === 'burst') return { ...spec, n: Math.min(12, n) };
  if (spec.fam === 'center') return { ...spec, n: Math.min(9, n) - 1 };
  if (spec.fam === 'grid') {
    // The grid closest to square for n, keeping its way round (more rows or more columns).
    const tall = (spec.rows || 2) >= (spec.cols || 2);
    let best = null;
    for (let r = 1; r <= n; r++) {
      if (n % r) continue;
      const c = n / r;
      const score = Math.abs(r - c) + (tall ? (r < c ? 0.5 : 0) : r > c ? 0.5 : 0);
      if (!best || score < best.score) best = { r, c, score };
    }
    if (!best || best.r === 1 || best.c === 1) return { ...spec, fam: 'strips', n: Math.min(12, n), dir: tall ? 'h' : 'v', rows: undefined, cols: undefined };
    return { ...spec, rows: best.r, cols: best.c };
  }
  return spec;
}

const same = (a, b) => JSON.stringify(norm(a)) === JSON.stringify(norm(b));
function norm(s) {
  const o = {};
  for (const k of Object.keys(s).sort()) if (s[k] !== undefined && s[k] !== false && k !== 'of') o[k] = s[k];
  if (!o.edge || o.edge === 'straight') {
    delete o.edge;
    delete o.amt;
    delete o.waves;
  }
  return o;
}

/** Default bend for an edge style on this kind of layout. */
function amtFor(spec, edge) {
  const many = spec.fam === 'strips' ? spec.n || 3 : spec.fam === 'grid' ? Math.max(spec.rows || 2, spec.cols || 2) : 2;
  const base = { slant: 0.26, wave: 0.12, zigzag: 0.08, chevron: 0.16, arc: 0.2 }[edge] || 0;
  return Math.round((base * Math.min(1, 3 / Math.max(2, many)) + (edge === 'slant' ? 0.04 : 0)) * 100) / 100;
}

/** The spec with other edges (a bend that suits it when it was straight). */
export function withEdge(spec, edge) {
  if (edge === 'straight') return { ...spec, edge: 'straight', amt: undefined, waves: undefined };
  const keep = spec.edge && spec.edge !== 'straight' && spec.amt != null;
  return { ...spec, edge, amt: keep ? spec.amt : amtFor(spec, edge), waves: edge === 'zigzag' ? Math.max(3, Math.min(8, (spec.n || 2) + 1)) : edge === 'wave' ? 1 : undefined };
}

/**
 * Collages next to this one, for the Variations grid: other edges, other photo counts, other
 * shapes, mirrored, turned, other balances, and the library's own layouts with as many photos.
 */
export function variationsOf(spec, { max = 12 } = {}) {
  const out = [];
  const add = (s, label) => {
    if (out.length >= max * 2 || out.some((o) => same(o.spec, s))) return;
    out.push({ spec: s, label });
  };
  add(spec, 'This one');
  const c = controlsOf(spec);
  const n = cellCount(spec);
  if (c.edges) {
    for (const e of EDGES) {
      if (e === (spec.edge || 'straight')) continue;
      add({ ...withEdge(spec, e), amt: e === 'straight' ? undefined : amtFor(spec, e) }, EDGE_OPTIONS.find((o) => o[0] === e)[1]);
    }
  }
  if (c.shape) for (const [s, label] of SHAPE_OPTIONS) if (s !== spec.shape) add({ ...spec, shape: s }, label);
  if (c.count) {
    for (const k of [n + 1, n - 1, n + 2, n - 2]) if (k >= 2 && k <= PHOTO_MAX) add(withCount(spec, k), `${k} photos`);
  }
  if (spec.fam === 'strips') add({ ...spec, dir: spec.dir === 'v' ? 'h' : 'v' }, spec.dir === 'v' ? 'Rows' : 'Columns');
  if (c.balance) for (const b of [0.38, 0.62, 0.72]) add({ ...spec, bal: b }, 'Balance');
  if (c.middle) for (const [cx, cy] of [[0.5, 0.36], [0.5, 0.62], [0.38, 0.5]]) add({ ...spec, cx, cy }, 'Moved');
  add({ ...spec, turn: !spec.turn }, 'Turned');
  add({ ...spec, mx: !spec.mx }, 'Mirrored');
  add({ ...spec, my: !spec.my }, 'Flipped');
  // Other layouts from the library with as many photos.
  for (const t of KIT_COLLAGES) if (t.photos === n) add({ ...t.spec }, t.name);
  return out.slice(0, max);
}

/** A short name for what a spec is (for the inspector's title). */
export function specName(t, spec) {
  if (same(spec, t.spec)) return t.name;
  const n = cellCount(spec);
  const lib = KIT_COLLAGES.find((k) => same(k.spec, spec));
  if (lib) return lib.name;
  const fam = FAM_NAMES[spec.fam] || t.name;
  return `${fam || t.name} · ${n} photos`;
}

export { SHAPES, EDGES };
