// Layouts: photo collages. Grids, mosaics, strips, masonry, film, polaroids, a scrapbook and a mood
// board, each laid out for the page it is on (a story, a post, a square or a wide thumbnail).
// The spacing between photos, their corners and the margin around the collage belong to the page
// (page.collage, see collageLook), so they can be changed with a slider and the photos stay put.

import { txt, pic, box, ico, stack, BODY, SERIF, handleLine } from './tpl-kit.js';

/** Spacing, corners and margin a collage starts with, in 1080-units (scaled to the page). */
export const COLLAGE_LOOK = { gap: 12, radius: 0, pad: 0 };
/** The sliders a collage can have (templates list the ones that make sense for them). */
export const LOOK_RANGES = { gap: [0, 80], radius: [0, 120], pad: [0, 160] };

/** A collage's look on a theme: its own defaults, then the page's choices. */
export function collageLook(T, def = {}) {
  const L = { ...COLLAGE_LOOK, ...def, ...(T.collage || {}) };
  return { g: L.gap * T.u, p: L.pad * T.u, r: L.radius, gap: L.gap, pad: L.pad, radius: L.radius };
}

const roleN = (i) => (i ? `photo${i + 1}` : 'photo');

/** Pick by the page's shape, falling back to the nearest shape given. */
function byShape(T, o) {
  const order = { tall: ['tall', 'portrait', 'square', 'wide'], portrait: ['portrait', 'tall', 'square', 'wide'], square: ['square', 'portrait', 'wide', 'tall'], wide: ['wide', 'square', 'portrait', 'tall'] }[T.cls];
  for (const k of order) if (o[k]) return o[k];
  return null;
}

const sum = (a) => a.reduce((s, v) => s + v, 0);

/**
 * Rectangles of a grid laid in an area: `cols` and `rows` are counts or lists of relative sizes;
 * each cell is [col, row, colSpan, rowSpan]. `gap` goes between cells.
 */
export function gridRects(area, cols, rows, cells, gap) {
  const cw = Array.isArray(cols) ? cols : Array(cols).fill(1);
  const rh = Array.isArray(rows) ? rows : Array(rows).fill(1);
  const W = area.w - gap * (cw.length - 1);
  const H = area.h - gap * (rh.length - 1);
  const xs = [area.x];
  cw.forEach((c, i) => xs.push(xs[i] + (c / sum(cw)) * W + gap));
  const ys = [area.y];
  rh.forEach((r, i) => ys.push(ys[i] + (r / sum(rh)) * H + gap));
  return cells.map(([c, r, cs = 1, rs = 1]) => ({ x: xs[c], y: ys[r], w: xs[c + cs] - xs[c] - gap, h: ys[r + rs] - ys[r] - gap }));
}

/** Columns of photos with their own heights (a masonry wall): `columns` lists relative heights. */
function masonryRects(area, columns, gap) {
  const n = columns.length;
  const w = (area.w - gap * (n - 1)) / n;
  const out = [];
  columns.forEach((hs, c) => {
    const H = area.h - gap * (hs.length - 1);
    let y = area.y;
    for (const v of hs) {
      const hh = (v / sum(hs)) * H;
      out.push({ x: area.x + c * (w + gap), y, w, h: hh });
      y += hh + gap;
    }
  });
  return out;
}

/** The page inside the collage's margin (or a given part of the page). */
const inside = (T, L, o = {}) => ({ x: o.x ?? L.p, y: o.y ?? L.p, w: o.w ?? T.W - 2 * L.p, h: o.h ?? T.H - 2 * L.p });

/** Photos in rectangles, first one 'photo', then 'photo2'… */
function photos(T, rects, L, o = {}) {
  const from = o.from || 0;
  return rects.map((r, i) => pic(T, roleN(i + from), { x: r.x, y: r.y, w: r.w, h: r.h, radius: o.radius ?? L.r, shape: o.shape, k: (o.k ?? 0) + i + from, border: o.border, borderColor: o.borderColor, shadow: o.shadow }));
}

/** Turn an element about a point (for things that tilt together, like a polaroid and its photo). */
function turnAbout(el, cx, cy, deg) {
  const a = (deg * Math.PI) / 180;
  const ex = el.x + el.w / 2 - cx;
  const ey = el.y + el.h / 2 - cy;
  el.x = cx + ex * Math.cos(a) - ey * Math.sin(a) - el.w / 2;
  el.y = cy + ex * Math.sin(a) + ey * Math.cos(a) - el.h / 2;
  el.rot = (el.rot || 0) + deg;
  return el;
}

/** A photo in a frame of any outline (points in page px); the frame is the box around them. */
export function polyPic(T, role, pts, o = {}) {
  const xs = pts.map((q) => q[0]);
  const ys = pts.map((q) => q[1]);
  const x = Math.min(...xs);
  const y = Math.min(...ys);
  const w = Math.max(...xs) - x;
  const h = Math.max(...ys) - y;
  const el = pic(T, role, { ...o, x, y, w, h, shape: 'poly' });
  el.pts = pts.map(([px, py]) => [(px - x) / w, (py - y) / h]);
  return el;
}

/**
 * An area cut in `n` slanted slices: bands one under another (`rows`) or side by side, cut by
 * parallel lines that rise `slant` of the area's width (or lean it over its height). The gap is
 * measured square to the cuts. Returns each slice's corner points.
 */
function slices(a, n, { rows = true, slant = 0.15, gap = 0 }) {
  const len = rows ? a.w : a.h;
  const start = rows ? a.y : a.x;
  const span = rows ? a.h : a.w;
  const d = (slant * len) / 2;
  const off = (gap / 2) * Math.hypot(1, slant);
  const out = [];
  for (let i = 0; i < n; i++) {
    const c0 = start + (i / n) * span;
    const c1 = start + ((i + 1) / n) * span;
    // Each slice's two edges, at the start of the cut (left or top) and at its end.
    const [s0, s1] = i ? [c0 + d + off, c0 - d + off] : [start, start];
    const [e0, e1] = i < n - 1 ? [c1 + d - off, c1 - d - off] : [start + span, start + span];
    out.push(rows
      ? [[a.x, s0], [a.x + a.w, s1], [a.x + a.w, e1], [a.x, e0]]
      : [[s0, a.y], [e0, a.y], [e1, a.y + a.h], [s1, a.y + a.h]]);
  }
  return out;
}

/** A plain grid collage: cells per page shape ({ cols, rows, cells }). */
function gridCollage(shapes) {
  return function build(T) {
    const L = collageLook(T, this.look);
    const g = byShape(T, shapes);
    return photos(T, gridRects(inside(T, L), g.cols, g.rows, g.cells, L.g), L);
  };
}

const HANDWRITE = { font: 'caveat', weight: 700 };
const GRID = ['gap', 'radius', 'pad'];
const DAYS = ['Mon', 'Tue', 'Wed', 'Thu', 'Fri', 'Sat', 'Sun'];

/** A small label on a photo's corner (a day, a time, a price). */
const tag = (T, role, text, r, o = {}) => txt(T, role, text, { size: 24, weight: 700, spacing: 0.06, upper: true, color: '#15151a', bgMode: 'box', bg: '#ffffff', bgRadius: 1, bgPad: 0.6, hug: true, x: r.x + 16 * T.u, top: r.y + 16 * T.u, ...o });

/**
 * The part of the page a full-page collage uses: inside the margin, and on a story a bit past the
 * top of the safe area, the same at the bottom (so the labels on the photos stay clear of the app's
 * buttons and the collage stays centered).
 */
function storyArea(T, L, reach = 60) {
  const top = Math.max(L.p, T.top - reach * T.u);
  return inside(T, L, { y: top, h: T.H - 2 * top });
}

// ---------------------------------------------------------------- the collages

export const COLLAGES = [
  {
    id: 'c-duo', name: 'Side by side', photos: 2, look: { gap: 10 }, adjust: GRID, bgs: ['cloud-dancer', 'true-black', 'studio-gray'],
    build: gridCollage({
      tall: { cols: 1, rows: 2, cells: [[0, 0], [0, 1]] },
      portrait: { cols: 2, rows: 1, cells: [[0, 0], [1, 0]] },
    }),
  },
  {
    id: 'c-duo-stack', name: 'Big and small', photos: 2, look: { gap: 10 }, adjust: GRID, bgs: ['cloud-dancer', 'olive-grove', 'true-black'],
    build: gridCollage({
      tall: { cols: 1, rows: [3, 2], cells: [[0, 0], [0, 1]] },
      portrait: { cols: 1, rows: [3, 2], cells: [[0, 0], [0, 1]] },
      square: { cols: [3, 2], rows: 1, cells: [[0, 0], [1, 0]] },
    }),
  },
  {
    id: 'c-trio-left', name: 'One and two', photos: 3, look: { gap: 10 }, adjust: GRID, bgs: ['cloud-dancer', 'champagne-drape', 'true-black'],
    build: gridCollage({
      tall: { cols: 2, rows: [1, 2], cells: [[0, 0], [1, 0], [0, 1, 2, 1]] },
      portrait: { cols: [2, 1], rows: 2, cells: [[0, 0, 1, 2], [1, 0], [1, 1]] },
    }),
  },
  {
    id: 'c-trio-top', name: 'One over two', photos: 3, look: { gap: 10 }, adjust: GRID, bgs: ['soft-pastel', 'cloud-dancer', 'studio-backdrop'],
    build: gridCollage({
      tall: { cols: 2, rows: [2, 1], cells: [[0, 0, 2, 1], [0, 1], [1, 1]] },
      portrait: { cols: 2, rows: [3, 2], cells: [[0, 0, 2, 1], [0, 1], [1, 1]] },
      wide: { cols: 2, rows: [3, 2], cells: [[0, 0, 2, 1], [0, 1], [1, 1]] },
    }),
  },
  {
    id: 'c-trio-strips', name: 'Three strips', photos: 3, story: 1, look: { gap: 10 }, adjust: GRID, bgs: ['true-black', 'cloud-dancer', 'midnight-blue'],
    build: gridCollage({
      tall: { cols: 1, rows: 3, cells: [[0, 0], [0, 1], [0, 2]] },
      portrait: { cols: 3, rows: 1, cells: [[0, 0], [1, 0], [2, 0]] },
    }),
  },
  {
    id: 'c-quad', name: 'Four square', photos: 4, look: { gap: 10 }, adjust: GRID, bgs: ['cloud-dancer', 'true-black', 'soft-pastel'],
    build: gridCollage({ portrait: { cols: 2, rows: 2, cells: [[0, 0], [1, 0], [0, 1], [1, 1]] } }),
  },
  {
    id: 'c-quad-hero', name: 'One and three', photos: 4, look: { gap: 10 }, adjust: GRID, bgs: ['champagne-drape', 'cloud-dancer', 'olive-grove'],
    build: gridCollage({
      tall: { cols: 3, rows: [3, 1], cells: [[0, 0, 3, 1], [0, 1], [1, 1], [2, 1]] },
      portrait: { cols: 3, rows: [2, 1], cells: [[0, 0, 3, 1], [0, 1], [1, 1], [2, 1]] },
      square: { cols: [2, 1], rows: 3, cells: [[0, 0, 1, 3], [1, 0], [1, 1], [1, 2]] },
    }),
  },
  {
    id: 'c-quad-strips', name: 'Four strips', photos: 4, look: { gap: 8 }, adjust: GRID, bgs: ['true-black', 'studio-gray', 'cloud-dancer'],
    build: gridCollage({
      tall: { cols: 1, rows: 4, cells: [[0, 0], [0, 1], [0, 2], [0, 3]] },
      portrait: { cols: 4, rows: 1, cells: [[0, 0], [1, 0], [2, 0], [3, 0]] },
    }),
  },
  {
    id: 'c-five-mosaic', name: 'Mosaic', photos: 5, look: { gap: 10 }, adjust: GRID, bgs: ['cloud-dancer', 'soft-pastel', 'true-black'],
    build: gridCollage({
      portrait: { cols: 2, rows: 3, cells: [[0, 0, 1, 2], [1, 0], [1, 1], [0, 2], [1, 2]] },
      wide: { cols: 3, rows: 2, cells: [[0, 0, 1, 2], [1, 0], [2, 0], [1, 1], [2, 1]] },
    }),
  },
  {
    id: 'c-five-hero', name: 'One and four', photos: 5, look: { gap: 10 }, adjust: GRID, bgs: ['olive-grove', 'cloud-dancer', 'studio-backdrop'],
    build: gridCollage({
      tall: { cols: 2, rows: [3, 1, 1], cells: [[0, 0, 2, 1], [0, 1], [1, 1], [0, 2], [1, 2]] },
      portrait: { cols: 2, rows: [2, 1, 1], cells: [[0, 0, 2, 1], [0, 1], [1, 1], [0, 2], [1, 2]] },
      square: { cols: 4, rows: [2, 1], cells: [[0, 0, 4, 1], [0, 1], [1, 1], [2, 1], [3, 1]] },
    }),
  },
  {
    id: 'c-six', name: 'Six grid', photos: 6, look: { gap: 8 }, adjust: GRID, bgs: ['true-black', 'cloud-dancer', 'studio-gray'],
    build: gridCollage({
      portrait: { cols: 2, rows: 3, cells: [[0, 0], [1, 0], [0, 1], [1, 1], [0, 2], [1, 2]] },
      square: { cols: 3, rows: 2, cells: [[0, 0], [1, 0], [2, 0], [0, 1], [1, 1], [2, 1]] },
    }),
  },
  {
    id: 'c-six-mosaic', name: 'Mosaic six', photos: 6, look: { gap: 8 }, adjust: GRID, bgs: ['cloud-dancer', 'peach-mesh', 'true-black'],
    build: gridCollage({
      tall: { cols: 2, rows: 4, cells: [[0, 0, 1, 2], [1, 0], [1, 1], [0, 2], [1, 2, 1, 2], [0, 3]] },
      portrait: { cols: 3, rows: 3, cells: [[0, 0, 2, 2], [2, 0], [2, 1], [0, 2], [1, 2], [2, 2]] },
      wide: { cols: 4, rows: 2, cells: [[0, 0, 1, 2], [1, 0, 2, 1], [3, 0], [1, 1], [2, 1], [3, 1]] },
    }),
  },
  {
    id: 'c-nine', name: 'Nine grid', photos: 9, look: { gap: 6 }, adjust: GRID, bgs: ['true-black', 'cloud-dancer', 'studio-gray'],
    build: gridCollage({ portrait: { cols: 3, rows: 3, cells: [0, 1, 2, 3, 4, 5, 6, 7, 8].map((i) => [i % 3, Math.floor(i / 3)]) } }),
  },
  {
    id: 'c-wall', name: 'Photo wall', photos: 12, look: { gap: 6 }, adjust: GRID, bgs: ['true-black', 'cloud-dancer', 'midnight-blue'],
    build: gridCollage({
      tall: { cols: 3, rows: 4, cells: Array.from({ length: 12 }, (_, i) => [i % 3, Math.floor(i / 3)]) },
      square: { cols: 4, rows: 3, cells: Array.from({ length: 12 }, (_, i) => [i % 4, Math.floor(i / 4)]) },
    }),
  },
  {
    id: 'c-masonry', name: 'Masonry', photos: 7, look: { gap: 10, pad: 10 }, adjust: GRID, bgs: ['cloud-dancer', 'soft-pastel', 'champagne-drape'],
    build(T) {
      const L = collageLook(T, this.look);
      const cols = byShape(T, {
        tall: [[3, 2, 3], [2, 3, 2]],
        portrait: [[2, 3], [3, 2, 2], [3, 2]],
        square: [[3, 2], [2, 3], [3, 2]],
        wide: [[3, 2], [2, 3], [3, 2], [2, 3]],
      });
      return photos(T, masonryRects(inside(T, L), cols, L.g), L);
    },
  },
  {
    id: 'c-title-grid', name: 'Grid and title', photos: 8, look: { gap: 8 }, adjust: GRID, bgs: ['soft-pastel', 'cloud-dancer', 'aura-cotton-candy'],
    build(T) {
      const L = collageLook(T, this.look);
      const g = byShape(T, {
        tall: { cols: 2, rows: 5, title: [0, 2, 2, 1], cells: [[0, 0], [1, 0], [0, 1], [1, 1], [0, 3], [1, 3], [0, 4], [1, 4]] },
        portrait: { cols: 3, rows: 3, title: [1, 1], cells: [[0, 0], [1, 0], [2, 0], [0, 1], [2, 1], [0, 2], [1, 2], [2, 2]] },
        wide: { cols: 5, rows: 2, title: [2, 0, 1, 2], cells: [[0, 0], [1, 0], [3, 0], [4, 0], [0, 1], [1, 1], [3, 1], [4, 1]] },
      });
      const a = inside(T, L);
      const [cell] = gridRects(a, g.cols, g.rows, [g.title], L.g);
      const pad = 24 * T.u;
      const title = txt(T, 'title', 'Our\nsummer', { ...SERIF, size: T.wide ? 78 : 92, align: 'center', lh: 0.95, x: cell.x + pad, w: cell.w - 2 * pad });
      const sub = txt(T, 'body', 'June – August', { ...BODY, size: 26, color: T.muted, align: 'center', x: cell.x + pad, w: cell.w - 2 * pad });
      stack([title, sub], { middle: cell.y + cell.h / 2, gaps: [16 * T.u] });
      return [...photos(T, gridRects(a, g.cols, g.rows, g.cells, L.g), L), title, sub];
    },
  },
  {
    id: 'c-story-stack', name: 'Day in my life', photos: 3, story: 1, look: { gap: 14, radius: 22, pad: 48 }, adjust: GRID, bgs: ['soft-pastel', 'peach-mesh', 'cloud-dancer', 'aura-sunrise'],
    build(T) {
      const L = collageLook(T, this.look);
      const { u } = T;
      const title = txt(T, 'title', 'a day in my life', { ...HANDWRITE, size: T.wide ? 70 : 84, align: T.wide ? 'left' : 'center', top: Math.max(T.top, L.p), x: L.p, w: T.W - 2 * L.p });
      const foot = handleLine(T, { align: T.wide ? 'left' : 'center', x: L.p, w: T.W - 2 * L.p, bottom: Math.min(T.bottom, T.H - L.p), color: T.muted });
      const top = title.y + title.h + 28 * u;
      const a = { x: L.p, y: top, w: T.W - 2 * L.p, h: foot.y - 28 * u - top };
      const g = T.tall ? { cols: 1, rows: 3 } : { cols: 3, rows: 1 };
      const rects = gridRects(a, g.cols, g.rows, [[0, 0], T.tall ? [0, 1] : [1, 0], T.tall ? [0, 2] : [2, 0]], L.g);
      const ph = photos(T, rects, L);
      const times = ['8:00', '13:30', '21:00'].map((t, i) => txt(T, `time${i + 1}`, t, { size: 26, weight: 700, color: '#15151a', bgMode: 'box', bg: '#ffffff', bgRadius: 1, bgPad: 0.6, hug: true, x: rects[i].x + 18 * u, top: rects[i].y + 18 * u }));
      return [title, ...ph, ...times, foot];
    },
  },
  {
    id: 'c-inset', name: 'Photo in photo', photos: 2, story: 1, look: { radius: 18 }, adjust: ['radius'], bgs: ['true-black', 'cloud-dancer'],
    build(T) {
      const L = collageLook(T, this.look);
      const { W, H, u } = T;
      const big = pic(T, 'photo', { x: 0, y: 0, w: W, h: H, k: 0 });
      const w = (T.wide ? 0.3 : T.tall ? 0.46 : 0.4) * W;
      const hh = T.wide ? w * 0.75 : w * 1.25;
      const small = pic(T, 'photo2', { x: T.right - w, y: T.bottom - hh - 90 * u, w, h: hh, radius: L.r, k: 4, border: 12, borderColor: '#ffffff', shadow: 0.6 });
      const tag = txt(T, 'title', 'then & now', { ...HANDWRITE, size: 64, color: '#15151a', bgMode: 'box', bg: '#ffffff', bgRadius: 0.4, bgPad: 0.4, hug: true, x: T.m, top: T.top, rot: -4 });
      return [big, small, tag];
    },
  },
  {
    id: 'c-arches', name: 'Three arches', photos: 3, look: { gap: 22, pad: 60 }, adjust: ['gap', 'pad'], bgs: ['champagne-drape', 'terracotta-dunes', 'cloud-dancer', 'quiet-gold'],
    build(T) {
      const L = collageLook(T, this.look);
      const { u } = T;
      const label = txt(T, 'label', 'New collection', { size: 24, weight: 650, upper: true, spacing: 0.2, color: T.muted, align: 'center', x: L.p, w: T.W - 2 * L.p });
      const title = txt(T, 'title', 'Made by hand', { ...SERIF, size: T.wide ? 88 : 100, align: 'center', x: L.p, w: T.W - 2 * L.p });
      const foot = handleLine(T, { align: 'center', x: L.p, w: T.W - 2 * L.p, bottom: Math.min(T.bottom, T.H - L.p), color: T.muted });
      const n = 3;
      const aw = T.W - 2 * L.p;
      const cw = (aw - L.g * (n - 1)) / n;
      const ch = Math.min(cw * 1.6, (foot.y - T.top) * 0.62);
      stack([label, title], { top: Math.max(T.top, L.p), gaps: [16 * u] });
      const top = title.y + title.h + 40 * u;
      const y = top + Math.max(0, (foot.y - 30 * u - top - ch) / 2);
      const ph = Array.from({ length: n }, (_, i) => pic(T, roleN(i), { x: L.p + i * (cw + L.g), y, w: cw, h: ch, shape: 'arch', k: i * 2 }));
      return [label, title, ...ph, foot];
    },
  },
  {
    id: 'c-circles', name: 'Circles', photos: 4, adjust: [], bgs: ['soft-pastel', 'aura-cotton-candy', 'cloud-dancer', 'mint-fog'],
    build(T) {
      const { W, H, u } = T;
      const s = Math.min(W, H);
      const bw = 12;
      const big = s * (T.wide ? 0.62 : 0.6);
      const cx = T.wide ? W * 0.36 : W / 2;
      const cy = T.wide ? H / 2 : T.tall ? H * 0.44 : H * 0.46;
      const main = pic(T, 'photo', { shape: 'circle', x: cx - big / 2, y: cy - big / 2, w: big, h: big, k: 0, border: bw, borderColor: '#ffffff', shadow: 0.35 });
      const d = big * 0.4;
      const spots = [[-0.52, -0.42], [0.54, -0.2], [0.34, 0.5]];
      const small = spots.map(([dx, dy], i) => pic(T, roleN(i + 1), { shape: 'circle', x: cx + dx * big - d / 2, y: cy + dy * big - d / 2, w: d, h: d, k: i * 3 + 2, border: bw, borderColor: '#ffffff', shadow: 0.35 }));
      const title = txt(T, 'title', 'little joys', { ...HANDWRITE, size: T.wide ? 100 : 110, align: T.wide ? 'left' : 'center', ...(T.wide ? { x: W * 0.68, w: W * 0.28, middle: H / 2 } : { bottom: T.bottom - 40 * u }) });
      return [main, ...small, title];
    },
  },
  {
    id: 'c-film', name: 'Film strip', photos: 4, story: 1, adjust: [], bgs: ['cloud-dancer', 'studio-gray', 'olive-grove', 'soft-horizon'],
    build(T) {
      const { W, H, u } = T;
      const vertical = !(T.wide || T.square);
      const n = T.tall ? 4 : 3;
      const title = txt(T, 'title', 'summer ’26', { ...HANDWRITE, size: 96, align: vertical ? 'center' : 'left' });
      let strip;
      if (vertical) {
        const sw = W * (T.tall ? 0.66 : 0.52);
        title.y = T.top;
        const top = title.y + title.h + 30 * u;
        strip = { x: (W - sw) / 2, y: top, w: sw, h: T.bottom - top };
      } else {
        const sh = H * (T.wide ? 0.5 : 0.42);
        strip = { x: -20 * u, y: (H - sh) / 2 + 30 * u, w: W + 40 * u, h: sh };
        title.x = T.m;
        title.y = strip.y - title.h - 24 * u;
      }
      const film = box(T, 'film', { kind: 'film', fill: '#141416', ...strip, radius: 6 });
      const S = vertical ? strip.w : strip.h;
      const inset = S * 0.19;
      const gap = S * 0.05;
      const a = vertical ? { x: strip.x + inset, y: strip.y + gap, w: strip.w - 2 * inset, h: strip.h - 2 * gap } : { x: strip.x + 40 * u + gap, y: strip.y + inset, w: strip.w - 80 * u - 2 * gap, h: strip.h - 2 * inset };
      const cells = Array.from({ length: n }, (_, i) => (vertical ? [0, i] : [i, 0]));
      const rects = gridRects(a, vertical ? 1 : n, vertical ? n : 1, cells, gap);
      return [title, film, ...photos(T, rects, { r: 4 }, { k: 1 })];
    },
  },
  {
    id: 'c-polaroids', name: 'Polaroid pile', photos: 3, story: 1, adjust: [], bgs: ['olive-grove', 'cloud-dancer', 'terracotta-dunes', 'studio-backdrop'],
    build(T) {
      const { W, H, u } = T;
      const s = Math.min(W, H);
      // Cards overlap a little, never over another card's caption.
      const cw = s * (T.wide ? 0.34 : T.tall ? 0.5 : T.square ? 0.36 : 0.4);
      const chh = cw * 1.2;
      const spots = byShape(T, {
        tall: [[0.33, 0.26, -7], [0.67, 0.5, 6], [0.38, 0.74, -4]],
        portrait: [[0.28, 0.28, -8], [0.69, 0.37, 7], [0.46, 0.72, -3]],
        square: [[0.26, 0.3, -8], [0.73, 0.33, 7], [0.5, 0.71, -3]],
        wide: [[0.22, 0.48, -8], [0.5, 0.5, 5], [0.78, 0.47, -4]],
      });
      const caps = ['best day', 'golden hour', 'us ♡'];
      const out = [];
      spots.forEach(([fx, fy, deg], i) => {
        const cx = fx * W;
        const cy = fy * H;
        const card = box(T, `card${i + 1}`, { fill: '#fbfaf7', radius: 4, shadow: 0.55, x: cx - cw / 2, y: cy - chh / 2, w: cw, h: chh });
        const m = cw * 0.065;
        const photo = pic(T, roleN(i), { x: card.x + m, y: card.y + m, w: cw - 2 * m, h: cw - 2 * m, k: i * 4 + 1 });
        const cap = txt(T, `caption${i + 1}`, caps[i], { ...HANDWRITE, size: Math.max(30, cw / u / 9), color: '#2a2a30', align: 'center', x: card.x + m, w: cw - 2 * m });
        cap.y = photo.y + photo.h + (card.y + chh - photo.y - photo.h - cap.h) / 2;
        out.push([card, photo, cap].map((el) => turnAbout(el, cx, cy, deg)));
      });
      // The middle card goes on top, so the cards under it only lose a corner of a photo.
      return [out[0], out[2], out[1]].flat();
    },
  },
  {
    id: 'c-scrapbook', name: 'Scrapbook', photos: 4, story: 1, adjust: [], bgs: ['champagne-drape', 'cloud-dancer', 'peach-mesh', 'soft-pastel'],
    build(T) {
      const { W, H, u } = T;
      const s = Math.min(W, H);
      const spots = byShape(T, {
        tall: [[0.3, 0.22, 0.5, 0.2, -5], [0.7, 0.33, 0.48, 0.19, 4], [0.3, 0.66, 0.5, 0.19, 3], [0.7, 0.8, 0.48, 0.19, -4]],
        portrait: [[0.28, 0.29, 0.42, 0.29, -5], [0.72, 0.3, 0.4, 0.27, 5], [0.3, 0.71, 0.42, 0.27, 3], [0.71, 0.72, 0.4, 0.28, -4]],
        square: [[0.27, 0.28, 0.4, 0.31, -5], [0.73, 0.28, 0.38, 0.3, 5], [0.28, 0.72, 0.38, 0.3, 4], [0.72, 0.72, 0.4, 0.31, -4]],
        wide: [[0.14, 0.52, 0.2, 0.58, -5], [0.38, 0.46, 0.2, 0.56, 4], [0.62, 0.54, 0.2, 0.56, -3], [0.86, 0.47, 0.2, 0.58, 5]],
      });
      const tapes = [T.accent, '#f3c6a5', '#b8d8c8', '#f1e3a0'];
      const out = [];
      spots.forEach(([fx, fy, fw, fh, deg], i) => {
        const w = fw * W;
        const hh = fh * H;
        const cx = fx * W;
        const cy = fy * H;
        const p = pic(T, roleN(i), { x: cx - w / 2, y: cy - hh / 2, w, h: hh, k: i * 3, border: 14, borderColor: '#ffffff', shadow: 0.4 });
        const tw = s * 0.16;
        const th = s * 0.045;
        const tape = box(T, `tape${i + 1}`, { kind: 'tape', fill: tapes[i % tapes.length], alpha1: 0.82, x: cx - tw / 2, y: cy - hh / 2 - th / 2, w: tw, h: th });
        out.push(turnAbout(p, cx, cy, deg), turnAbout(tape, cx, cy, deg + (i % 2 ? -6 : 6)));
      });
      // The title sits in the space between the rows of photos (on one line where it is wide).
      const title = txt(T, 'title', T.tall ? 'our little\nadventures' : 'our little adventures', { ...HANDWRITE, size: T.tall ? 96 : 80, lh: 0.95, align: 'center', hug: true, cx: W / 2, rot: -3, ...(T.wide ? { top: T.top } : { middle: T.tall ? H * 0.495 : H * 0.505 }) });
      const heart = ico(T, 'doodle', 'heart', { size: 64, filled: true, color: T.accent, cx: title.x + title.w + 30 * u, cy: title.y + 10 * u, rot: 12 });
      const spark = ico(T, 'doodle2', 'sparkle', { size: 54, filled: true, color: T.accent, cx: title.x - 26 * u, cy: title.y + title.h - 6 * u });
      return [...out, title, heart, spark];
    },
  },
  {
    id: 'c-moodboard', name: 'Mood board', photos: 5, look: { gap: 12, pad: 40 }, adjust: GRID, bgs: ['cloud-dancer', 'champagne-drape', 'olive-grove', 'studio-gray'],
    build(T) {
      const L = collageLook(T, this.look);
      const { u } = T;
      const top = Math.max(L.p, T.top - L.p / 2);
      const a = inside(T, L, { y: top, h: Math.min(T.H - L.p, T.bottom + L.p / 2) - top });
      const g = byShape(T, {
        tall: { cols: 2, rows: [3, 2, 3, 2], title: [1, 3], cells: [[0, 0], [1, 0, 1, 2], [0, 1], [0, 2, 1, 2], [1, 2]] },
        portrait: { cols: 3, rows: [3, 2, 3], title: [0, 1], cells: [[0, 0], [1, 0, 2, 1], [1, 1, 1, 2], [2, 1, 1, 2], [0, 2]] },
        wide: { cols: 4, rows: [3, 2], title: [0, 1], cells: [[0, 0], [1, 0, 1, 2], [2, 0], [3, 0, 1, 2], [2, 1]] },
      });
      const [tc] = gridRects(a, g.cols, g.rows, [g.title], L.g);
      const ph = photos(T, gridRects(a, g.cols, g.rows, g.cells, L.g), L);
      const x = tc.x + 10 * u;
      const w = tc.w - 20 * u;
      const title = txt(T, 'title', 'Mood', { ...SERIF, font: 'instrument', size: Math.min(120, (tc.h / u) * 0.36), lh: 0.95, x, w });
      const sub = txt(T, 'body', 'autumn edit', { size: 22, weight: 650, upper: true, spacing: 0.18, color: T.muted, x, w });
      // The background's own colors as swatches, under the title.
      const cols = (T.palette?.length ? T.palette : [T.accent, T.ink, T.muted]).slice(0, 4);
      const d = Math.min(56 * u, (w - 10 * u * (cols.length - 1)) / cols.length);
      const row = { type: 'row', h: d };
      stack([title, sub, row], { middle: tc.y + tc.h / 2, gaps: [8 * u, 18 * u] });
      const sw = cols.map((c, i) => box(T, `swatch${i + 1}`, { kind: 'ellipse', fill: c, stroke: 2, strokeColor: '#ffffff', x: x + i * (d + 10 * u), y: row.y, w: d, h: d }));
      return [...ph, title, sub, ...sw];
    },
  },
  {
    id: 'c-framed', name: 'Printed grid', photos: 4, look: { gap: 12, radius: 8 }, adjust: ['gap', 'radius'], bgs: ['olive-grove', 'terracotta-dunes', 'studio-backdrop', 'velvet-dusk'],
    build(T) {
      const L = collageLook(T, this.look);
      const { W, u } = T;
      const cw = Math.min(W - 2 * T.m, (T.bottom - T.top) * (T.wide ? 1.5 : 0.8));
      const card = box(T, 'card', { fill: '#fbfaf7', radius: 18, shadow: 0.6, x: (W - cw) / 2, y: T.top, w: cw, h: T.bottom - T.top });
      const m = 36 * u;
      const cap = txt(T, 'caption', 'spring, in four pictures', { ...HANDWRITE, size: 58, color: '#2a2a30', align: 'center', x: card.x + m, w: cw - 2 * m, bottom: card.y + card.h - 28 * u });
      const a = { x: card.x + m, y: card.y + m, w: cw - 2 * m, h: cap.y - 24 * u - card.y - m };
      const ph = photos(T, gridRects(a, 2, 2, [[0, 0], [1, 0], [0, 1], [1, 1]], L.g), L);
      return [card, ...ph, cap];
    },
  },
  // ---------------------------------------------------------------- made for stories first
// (`story` 2: made for 9:16 first; 1: suits stories too. On a story they are listed first.)
  {
    id: 'c-diagonal', name: 'Diagonal', photos: 2, story: 2, look: { gap: 14 }, adjust: ['gap', 'pad'], bgs: ['true-black', 'cloud-dancer', 'studio-gray'],
    build(T) {
      const L = collageLook(T, this.look);
      const rows = T.tall;
      return slices(inside(T, L), 2, { rows, slant: rows ? 0.34 : 0.28, gap: L.g }).map((pts, i) => polyPic(T, roleN(i), pts, { k: i * 3 }));
    },
  },
  {
    id: 'c-slices', name: 'Slices', photos: 3, story: 2, look: { gap: 12 }, adjust: ['gap', 'pad'], bgs: ['cloud-dancer', 'true-black', 'olive-grove'],
    build(T) {
      const L = collageLook(T, this.look);
      const rows = T.tall || T.portrait;
      return slices(inside(T, L), 3, { rows, slant: rows ? 0.16 : 0.2, gap: L.g }).map((pts, i) => polyPic(T, roleN(i), pts, { k: i * 2 + 1 }));
    },
  },
  {
    id: 'c-booth', name: 'Photo booth', photos: 4, story: 2, adjust: [], bgs: ['peach-mesh', 'cloud-dancer', 'soft-pastel', 'olive-grove'],
    build(T) {
      const { W, H, u } = T;
      const along = !T.wide; // the strip runs down the page, or across a wide one
      const m = 26 * u;
      const gap = 14 * u;
      const capH = 96 * u;
      const ratio = 1.22; // each picture's width over its height
      const out = [];
      let strip;
      let title;
      if (along) {
        // A story's strip may reach a little under the app's buttons: it is only pictures.
        const y = T.tall ? T.top - 40 * u : T.top;
        const sh = (T.tall ? T.bottom + 40 * u : T.bottom) - y;
        const ph = (sh - 2 * m - capH - 3 * gap) / 4;
        const sw = ph * ratio + 2 * m;
        strip = { x: W * (T.tall ? 0.31 : 0.3) - sw / 2, y, w: sw, h: sh, deg: -3 };
        const x = W * (T.tall ? 0.58 : 0.54);
        title = txt(T, 'title', 'saturday\nnight', { ...HANDWRITE, size: T.tall ? 110 : T.square ? 120 : 130, lh: 0.92, x, w: W - x - T.m * 0.6, middle: H * (T.tall ? 0.4 : 0.44), rot: -4 });
      } else {
        const sw = W - 2 * T.m;
        const pw = (sw - 2 * m - capH - 3 * gap) / 4;
        const sh = pw / ratio + 2 * m;
        strip = { x: T.m, y: H * 0.56 - sh / 2, w: sw, h: sh, deg: -2 };
        title = txt(T, 'title', 'saturday night', { ...HANDWRITE, size: 96, x: T.m, bottom: strip.y - 28 * u, rot: -2 });
      }
      const card = box(T, 'strip', { fill: '#fbfaf7', radius: 4, shadow: 0.55, x: strip.x, y: strip.y, w: strip.w, h: strip.h });
      const a = along
        ? { x: strip.x + m, y: strip.y + m, w: strip.w - 2 * m, h: strip.h - 2 * m - capH }
        : { x: strip.x + m, y: strip.y + m, w: strip.w - 2 * m - capH, h: strip.h - 2 * m };
      const rects = gridRects(a, along ? 1 : 4, along ? 4 : 1, [0, 1, 2, 3].map((i) => (along ? [0, i] : [i, 0])), gap);
      const ph = photos(T, rects, { r: 0 }, { k: 2 });
      const cap = along
        ? txt(T, 'caption', '04.10.26', { ...HANDWRITE, size: 50, color: '#2a2a30', align: 'center', x: a.x, w: a.w, middle: a.y + a.h + capH / 2 + m / 2 })
        : txt(T, 'caption', '04.10', { ...HANDWRITE, size: 44, color: '#2a2a30', align: 'center', x: a.x + a.w + 6 * u, w: capH + m - 12 * u, middle: strip.y + strip.h / 2 });
      const cx = strip.x + strip.w / 2;
      const cy = strip.y + strip.h / 2;
      out.push(...[card, ...ph, cap].map((el) => turnAbout(el, cx, cy, strip.deg)));
      const s = Math.min(W, H);
      const heart = ico(T, 'doodle', 'heart', { size: 70, filled: true, color: T.accent, cx: along ? strip.x + strip.w + 0.06 * s : strip.x + strip.w - 0.04 * s, cy: along ? strip.y + strip.h * 0.3 : strip.y - 0.05 * s, rot: 14 });
      const spark = ico(T, 'doodle2', 'sparkle', { size: 60, filled: true, color: T.accent, cx: along ? strip.x - 0.06 * s : strip.x + 0.02 * s, cy: along ? strip.y + strip.h * 0.72 : strip.y + strip.h + 0.05 * s, rot: -8 });
      return [title, ...out, heart, spark];
    },
  },
  {
    id: 'c-week', name: 'My week', photos: 7, story: 2, look: { gap: 10, radius: 16, pad: 36 }, adjust: GRID, bgs: ['cloud-dancer', 'soft-pastel', 'olive-grove', 'true-black'],
    build(T) {
      const L = collageLook(T, this.look);
      const { u } = T;
      const g = T.tall ? { cols: 2, rows: 4 } : { cols: 4, rows: 2 };
      const cells = Array.from({ length: 8 }, (_, i) => [i % g.cols, Math.floor(i / g.cols)]);
      const rects = gridRects(storyArea(T, L), g.cols, g.rows, cells, L.g);
      const [tc, ...pr] = rects;
      const card = box(T, 'titlecard', { fill: T.accent, radius: L.r, x: tc.x, y: tc.y, w: tc.w, h: tc.h });
      const x = tc.x + 28 * u;
      const w = tc.w - 56 * u;
      const title = txt(T, 'title', 'my\nweek', { ...SERIF, size: Math.min(130, (tc.h / u) * 0.3, (tc.w / u) * 0.36), lh: 0.9, color: T.onAccent, x, w });
      const sub = txt(T, 'body', 'in pictures', { size: 24, weight: 650, upper: true, spacing: 0.16, color: T.onAccent, opacity: 0.8, x, w });
      stack([title, sub], { bottom: tc.y + tc.h - 28 * u, gaps: [14 * u] });
      const ph = photos(T, pr, L);
      const days = pr.map((r, i) => tag(T, `day${i + 1}`, DAYS[i], r));
      return [card, title, sub, ...ph, ...days];
    },
  },
  {
    id: 'c-magazine', name: 'Magazine', photos: 3, story: 2, adjust: [], bgs: ['true-black', 'studio-gray'],
    build(T) {
      const { W, H, u, m } = T;
      const white = '#ffffff';
      const big = pic(T, 'photo', { x: 0, y: 0, w: W, h: H, k: 5 });
      const topShade = box(T, 'shade', { x: 0, y: 0, w: W, h: H * 0.34, fill: '#000000', fill2: '#000000', alpha1: 0.5, alpha2: 0 });
      const lowShade = box(T, 'shade2', { x: 0, y: H * 0.55, w: W, h: H * 0.45, fill: '#000000', fill2: '#000000', alpha1: 0, alpha2: 0.62 });
      const mw = T.wide ? W * 0.56 : W - 2 * m;
      const mast = txt(T, 'title', 'MUSE', { font: 'anton', weight: 400, size: T.wide ? 230 : 300, lh: 0.9, spacing: 0.02, color: white, align: T.wide ? 'left' : 'center', x: m, w: mw, top: T.top });
      const issue = txt(T, 'label', 'No. 07 · the autumn issue', { size: 24, weight: 650, upper: true, spacing: 0.2, color: white, align: T.wide ? 'left' : 'center', x: m, w: mw, top: mast.y + mast.h + 10 * u });
      const lw = T.wide ? W * 0.44 : W * 0.5;
      const line1 = txt(T, 'body', '12 looks to\ntry this month', { ...SERIF, size: T.wide ? 58 : 66, color: white, x: m, w: lw });
      const line2 = txt(T, 'body2', 'The slow morning edit, page 24', { size: 26, weight: 600, color: white, opacity: 0.88, x: m, w: lw });
      stack([line1, line2], { bottom: T.bottom, gaps: [18 * u] });
      // Two pictures on top of each other, under the masthead (beside it on a wide page).
      const room = T.bottom - (T.wide ? T.top : issue.y + issue.h + 40 * u);
      const ih = Math.min((T.tall ? 0.34 : 0.3) * W * 1.2, room / 1.9);
      const iw = ih / 1.2;
      const b = 10;
      const right = W - m;
      const i2 = pic(T, 'photo3', { x: right - iw, y: T.bottom - ih, w: iw, h: ih, k: 9, border: b, borderColor: white, shadow: 0.5, rot: 4 });
      const i1 = pic(T, 'photo2', { x: right - iw * 1.12, y: i2.y - ih * 0.82, w: iw, h: ih, k: 7, border: b, borderColor: white, shadow: 0.5, rot: -5 });
      return [big, topShade, lowShade, mast, issue, i1, i2, line1, line2];
    },
  },
  {
    id: 'c-band', name: 'Title band', photos: 2, story: 2, look: { gap: 0 }, adjust: ['gap', 'pad'], bgs: ['cloud-dancer', 'soft-pastel', 'champagne-drape', 'true-black'],
    build(T) {
      const L = collageLook(T, this.look);
      const { u } = T;
      const a = inside(T, L);
      const across = T.wide || T.square;
      const bandShare = T.tall ? 0.4 : T.portrait ? 0.42 : T.square ? 0.68 : 0.6;
      const g = across ? { cols: [1, bandShare, 1], rows: 1, cells: [[0, 0], [2, 0], [1, 0]] } : { cols: 1, rows: [1, bandShare, 1], cells: [[0, 0], [0, 2], [0, 1]] };
      const [r1, r2, band] = gridRects(a, g.cols, g.rows, g.cells, L.g);
      const fill = box(T, 'band', { fill: T.accent, x: band.x, y: band.y, w: band.w, h: band.h });
      const pad = (across ? 26 : 60) * u;
      const x = band.x + pad;
      const w = band.w - 2 * pad;
      const label = txt(T, 'label', 'the weekend', { size: across ? 21 : 26, weight: 700, upper: true, spacing: 0.24, color: T.onAccent, align: 'center', x, w });
      const title = txt(T, 'title', 'recap', { ...SERIF, italic: true, size: across ? 104 : T.tall ? 170 : 150, lh: 0.95, color: T.onAccent, align: 'center', x, w });
      stack([label, title], { middle: band.y + band.h / 2, gaps: [12 * u] });
      return [...photos(T, [r1, r2], L), fill, label, title];
    },
  },
  {
    id: 'c-gallery', name: 'Gallery wall', photos: 5, story: 2, look: { gap: 46, pad: 60 }, adjust: ['gap', 'pad'], bgs: ['cloud-dancer', 'studio-backdrop', 'olive-grove', 'champagne-drape'],
    build(T) {
      const L = collageLook(T, this.look);
      const { u } = T;
      const title = txt(T, 'title', 'Collected', { ...SERIF, size: T.wide ? 72 : 88, align: 'center', top: Math.max(T.top, L.p), x: L.p, w: T.W - 2 * L.p });
      const top = title.y + title.h + 44 * u;
      // On a story the frames may reach a little under the app's buttons: they are only pictures.
      const a = inside(T, L, { y: top, h: Math.min(T.H - L.p, T.bottom + (T.tall ? 110 * u : 0)) - top });
      const cols = byShape(T, { tall: [[3, 2], [2, 3, 2]], portrait: [[3, 2], [2, 3, 2]], square: [[2, 3], [3], [3, 2]], wide: [[1, 1], [1], [1, 1]] });
      const rects = masonryRects(a, cols, L.g);
      const out = [title];
      rects.forEach((r, i) => {
        const f = 12 * u;
        const mat = Math.min(r.w, r.h) * 0.11;
        out.push(box(T, `frame${i + 1}`, { fill: '#1d1c20', shadow: 0.45, x: r.x, y: r.y, w: r.w, h: r.h }));
        out.push(box(T, `mat${i + 1}`, { fill: '#fbfaf7', x: r.x + f, y: r.y + f, w: r.w - 2 * f, h: r.h - 2 * f }));
        out.push(pic(T, roleN(i), { x: r.x + f + mat, y: r.y + f + mat, w: r.w - 2 * (f + mat), h: r.h - 2 * (f + mat), k: i * 2 }));
      });
      return out;
    },
  },
  {
    id: 'c-top3', name: 'Top three', photos: 3, story: 2, look: { gap: 26, radius: 22 }, adjust: ['gap', 'radius'], bgs: ['soft-pastel', 'cloud-dancer', 'peach-mesh', 'midnight-blue'],
    build(T) {
      const L = collageLook(T, this.look);
      const { W, u, m } = T;
      const across = T.wide;
      const title = txt(T, 'title', '3 things I loved\nthis week', { size: across ? 64 : T.tall ? 86 : 66, weight: 800, lh: 1.02, spacing: -0.02, top: T.top, x: m, w: W - 2 * m, align: 'left' });
      const top = title.y + title.h + (across ? 36 : 54) * u;
      const a = { x: m, y: top, w: W - 2 * m, h: T.bottom - top };
      const rows = gridRects(a, across ? 3 : 1, across ? 1 : 3, [0, 1, 2].map((i) => (across ? [i, 0] : [0, i])), L.g);
      const items = ['The new café on the corner', 'A book I could not put down', 'Sunday walks by the water'];
      const out = [title];
      rows.forEach((r, i) => {
        let pr;
        let tx;
        if (across) {
          pr = { x: r.x, y: r.y, w: r.w, h: r.h * 0.66 };
          tx = { x: r.x, w: r.w, top: pr.y + pr.h + 22 * u };
        } else {
          const pw = Math.min(r.h * (T.tall ? 1.05 : 1.2), r.w * 0.48);
          pr = { x: r.x, y: r.y, w: pw, h: r.h };
          tx = { x: r.x + pw + 36 * u, w: r.w - pw - 36 * u };
        }
        const photo = pic(T, roleN(i), { ...pr, radius: L.r, k: i * 3 + 1 });
        const num = txt(T, `num${i + 1}`, `0${i + 1}`, { ...SERIF, size: across ? 64 : 88, color: T.accent, x: tx.x, w: tx.w });
        const item = txt(T, `item${i + 1}`, items[i], { size: across ? 30 : 38, weight: 650, lh: 1.15, x: tx.x, w: tx.w });
        if (across) stack([num, item], { top: tx.top, gaps: [6 * u] });
        else stack([num, item], { middle: r.y + r.h / 2, gaps: [8 * u] });
        out.push(photo, num, item);
      });
      return out;
    },
  },
  {
    id: 'c-checker', name: 'Checkerboard', photos: 4, story: 2, look: { gap: 0 }, adjust: ['gap', 'radius', 'pad'], bgs: ['cloud-dancer', 'soft-pastel', 'olive-grove', 'true-black'],
    build(T) {
      const L = collageLook(T, this.look);
      const { u } = T;
      const down = T.tall || T.portrait;
      const g = down ? { cols: 2, rows: 4 } : { cols: 4, rows: 2 };
      const cells = Array.from({ length: 8 }, (_, i) => [i % g.cols, Math.floor(i / g.cols)]);
      const rects = gridRects(inside(T, L), g.cols, g.rows, cells, L.g);
      // Photos and words take turns, like the squares of a board.
      const isPhoto = (i) => (i % g.cols + Math.floor(i / g.cols)) % 2 === 0;
      const words = ['slow', 'mornings', 'long', 'walks'];
      const out = [];
      let p = 0;
      let wd = 0;
      rects.forEach((r, i) => {
        if (isPhoto(i)) {
          out.push(pic(T, roleN(p), { ...r, radius: L.r, k: p * 3 }));
          p++;
          return;
        }
        const onAccent = wd % 2 === 0;
        out.push(box(T, `tile${wd + 1}`, { fill: onAccent ? T.accent : T.card, radius: L.r, x: r.x, y: r.y, w: r.w, h: r.h }));
        const pad = 22 * u;
        out.push(txt(T, `word${wd + 1}`, words[wd], { ...SERIF, italic: true, size: Math.min(92, (r.w / u) * 0.2 + 30), color: onAccent ? T.onAccent : T.cardInk, align: 'center', x: r.x + pad, w: r.w - 2 * pad, middle: r.y + r.h / 2 }));
        wd++;
      });
      return out;
    },
  },
  {
    id: 'c-scatter', name: 'Scattered', photos: 6, story: 2, adjust: [], bgs: ['cloud-dancer', 'peach-mesh', 'soft-pastel', 'olive-grove'],
    build(T) {
      const { W, H, u } = T;
      const title = txt(T, 'title', 'photo dump', { ...HANDWRITE, size: T.wide ? 96 : 118, align: T.wide ? 'left' : 'center', top: T.top, rot: -3 });
      const top = title.y + title.h + 44 * u;
      const bottom = T.bottom + (T.tall ? 40 : 0) * u;
      const grid = T.tall ? { cols: 2, rows: 3 } : { cols: 3, rows: 2 };
      const cw = (W - 2 * T.m) / grid.cols;
      const ch = (bottom - top) / grid.rows;
      const tilt = [-6, 5, 4, -5, -3, 6];
      const nudge = [[0.03, 0.02], [-0.03, 0.05], [0.04, -0.02], [-0.02, 0.01], [0.02, -0.03], [-0.04, 0.02]];
      const out = [];
      for (let i = 0; i < 6; i++) {
        const c = i % grid.cols;
        const r = Math.floor(i / grid.cols);
        const w = cw * (T.tall ? 1.02 : 0.96);
        const hh = Math.min(ch * (T.tall ? 0.96 : 0.9), w * 1.2);
        const cx = T.m + (c + 0.5) * cw + nudge[i][0] * W;
        const cy = top + (r + 0.5) * ch + nudge[i][1] * ch;
        out.push(pic(T, roleN(i), { x: cx - w / 2, y: cy - hh / 2, w, h: hh, k: i * 2 + 1, border: 12, borderColor: '#ffffff', shadow: 0.4, rot: tilt[i] }));
      }
      // A round sticker over a corner of the pile.
      const d = Math.min(W, H) * 0.19;
      const sx = T.wide ? W - T.m - d : W * (T.tall ? 0.6 : 0.64);
      const sy = T.wide ? T.top : top - d * 0.25;
      const sticker = box(T, 'sticker', { kind: 'ellipse', fill: T.accent, shadow: 0.35, x: sx, y: sy, w: d, h: d });
      const stickerText = txt(T, 'sticker-text', 'best\nbits', { ...HANDWRITE, size: (d / u) * 0.28, lh: 0.9, color: T.onAccent, align: 'center', x: sx, w: d, middle: sy + d / 2, rot: 10 });
      return [title, ...out, sticker, stickerText];
    },
  },
];

// ---------------------------------------------------------------- a collage carousel

/** Page layouts the collage carousel goes through, one per content page. */
const DUMP_PAGES = ['c-duo', 'c-trio-left', 'c-quad', 'c-five-mosaic', 'c-trio-strips', 'c-quad-hero', 'c-six-mosaic'];

export const COLLAGE_CAROUSELS = [
  {
    id: 'collage-dump', name: 'Collage dump', count: 5, collage: true, look: { gap: 10 }, bgs: ['cloud-dancer', 'true-black', 'soft-pastel', 'olive-grove'],
    cover(T) {
      const L = collageLook(T, { gap: 10 });
      const { W, H } = T;
      const ph = photos(T, gridRects(inside(T, L), 2, 2, [[0, 0], [1, 0], [0, 1], [1, 1]], L.g), L);
      const title = txt(T, 'title', 'this month', { ...HANDWRITE, size: 110, color: '#15151a', bgMode: 'box', bg: '#ffffff', bgRadius: 0.35, bgPad: 0.4, hug: true, align: 'center', cx: W / 2, middle: H / 2, rot: -3 });
      return [...ph, title];
    },
    content(T, k) {
      const t = COLLAGES.find((c) => c.id === DUMP_PAGES[(k - 1) % DUMP_PAGES.length]);
      const els = t.build({ ...T, sample: (j = 0) => T.sample(j + k * 2) });
      return els;
    },
    end(T) {
      const L = collageLook(T, { gap: 10 });
      const { u } = T;
      const title = txt(T, 'title', 'more on\nmy profile', { ...HANDWRITE, size: 120, lh: 0.95, align: 'center' });
      const handle = handleLine(T, { align: 'center', size: 30, color: T.muted });
      const a = inside(T, L, { y: T.H * 0.52, h: T.H * 0.48 - L.p });
      const ph = photos(T, gridRects(a, 3, 1, [[0, 0], [1, 0], [2, 0]], L.g), L, { k: 5 });
      stack([title, handle], { middle: T.H * 0.28, gaps: [20 * u] });
      return [title, handle, ...ph];
    },
  },
];
