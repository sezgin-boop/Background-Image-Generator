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
    id: 'c-trio-strips', name: 'Three strips', photos: 3, look: { gap: 10 }, adjust: GRID, bgs: ['true-black', 'cloud-dancer', 'midnight-blue'],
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
    id: 'c-story-stack', name: 'Day in my life', photos: 3, look: { gap: 14, radius: 22, pad: 48 }, adjust: GRID, bgs: ['soft-pastel', 'peach-mesh', 'cloud-dancer', 'aura-sunrise'],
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
    id: 'c-inset', name: 'Photo in photo', photos: 2, look: { radius: 18 }, adjust: ['radius'], bgs: ['true-black', 'cloud-dancer'],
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
    id: 'c-film', name: 'Film strip', photos: 4, adjust: [], bgs: ['cloud-dancer', 'studio-gray', 'olive-grove', 'soft-horizon'],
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
    id: 'c-polaroids', name: 'Polaroid pile', photos: 3, adjust: [], bgs: ['olive-grove', 'cloud-dancer', 'terracotta-dunes', 'studio-backdrop'],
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
    id: 'c-scrapbook', name: 'Scrapbook', photos: 4, adjust: [], bgs: ['champagne-drape', 'cloud-dancer', 'peach-mesh', 'soft-pastel'],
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
