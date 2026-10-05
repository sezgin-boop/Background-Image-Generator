// Layouts: more blueprints for the trend kits (photographers, UGC creators, social media and
// marketing, lifestyle), after the collections creators buy and the posts people save now: a
// contact sheet with the pick circled, a what-to-wear palette, a media kit, a phone with a video
// on it, a wall of brands, this vs that, an analytics card, a week's content plan, the best time to
// post, a "currently" list, a day in the life, a postcard, a photo dump and a bucket list. And
// carousels: a seamless scrapbook (photos taped across the seams) and a phone portfolio.

import { txt, pic, box, ico, stack, handleLine, counter, swipe } from './tpl-kit.js';
import { title, label, body, button, hair, fillSize } from './niche-kit.js';
import { polaroid } from './trend-kit.js';

/** Leave out empty text (a polaroid without a caption). */
const solid = (els) => els.filter((e) => !(e.type === 'text' && !String(e.text).trim()));
/** Which page of the carousel this is (0 = the cover) and how many there are. */
const pageOf = (T) => ({ i: Math.max(0, (T.tokens.page || 1) - 1), n: Math.max(1, T.tokens.pages || 1) });
/** A small rounded tag (a niche, a post type) on a color. */
const pill = (T, S, role, text, o = {}) => txt(T, role, text, { ...S.label, size: 18, spacing: 0.12, color: T.onAccent, bgMode: 'box', bg: T.accent, bgRadius: 1, bgPad: 0.7, hug: true, ...o });
/** A heading: a label over a title, left or centered. Returns { els, h, set y }. */
function heading(T, S, C, { x = T.m, w = T.W - 2 * T.m, align = 'left', size = 96, gap = 18 } = {}) {
  const els = [];
  const lab = C.label ? label(T, S, 'label', C.label, { align, x, w }) : null;
  const ti = title(T, S, 'title', C.title, { size, lh: 1.0, align, x, w });
  if (lab) els.push(lab);
  els.push(ti);
  const g = gap * T.u;
  const h = els.reduce((s, e) => s + e.h, 0) + (els.length - 1) * g;
  return { els, lab, ti, h, set y(v) { stack(els, { top: v, gaps: [g] }); } };
}

// ---------------------------------------------------------------- a contact sheet

const SHEET = { paper: '#141414', num: '#f0a43a', mark: '#e8322b' };

/**
 * A contact sheet from a shoot: frames in rows on black with their numbers in orange, and the pick
 * circled in red grease pencil with a note. C: { label, title, note, pick, mark, from, k }
 */
export function contactSheet(T, S, C) {
  const { W, u, m } = T;
  const wide = T.wide;
  const align = wide ? 'left' : 'center';
  const colW = wide ? W * 0.3 : W - 2 * m;
  const hd = heading(T, S, C, { x: m, w: colW, align, size: T.tall ? 104 : wide ? 78 : 80 });
  const note = body(T, S, 'body', C.note, { size: T.tall ? 32 : 26, align, x: m, w: colW });
  const cols = wide ? 4 : 3;
  const sx = wide ? m + colW + 56 * u : m;
  const sw = wide ? W - m - sx : W - 2 * m;
  const p = 26 * u;
  const g = 12 * u;
  const nh = 30 * u;
  const fw = (sw - 2 * p - (cols - 1) * g) / cols;
  const fh = fw * 0.68;
  const rowH = fh + nh;
  let top;
  let avail;
  if (wide) {
    top = T.top;
    avail = T.bottom - T.top;
  } else {
    hd.y = T.top;
    top = hd.ti.y + hd.ti.h + 44 * u;
    avail = T.bottom - note.h - 40 * u - top;
  }
  const rows = Math.max(1, Math.min(wide ? 3 : T.tall ? 5 : 4, Math.floor((avail - 2 * p + nh * 0.4) / rowH)));
  const sh = 2 * p + rows * rowH - nh * 0.4;
  const sy = top + (avail - sh) / 2;
  const sheet = box(T, 'sheet', { fill: SHEET.paper, radius: 6, shadow: 0.45, x: sx, y: sy, w: sw, h: sh });
  const frames = [];
  const nums = [];
  for (let i = 0; i < rows * cols; i++) {
    const r = Math.floor(i / cols);
    const c = i % cols;
    const f = pic(T, i ? `photo${i + 1}` : 'photo', { x: sx + p + c * (fw + g), y: sy + p + r * rowH, w: fw, h: fh, k: (C.k ?? 0) + i });
    frames.push(f);
    nums.push(txt(T, `frame-no${i + 1}`, `▸ ${(C.from || 14) + i}A`, { font: 'inter', weight: 600, size: 15, spacing: 0.08, color: SHEET.num, hug: true, x: f.x + 4 * u, top: f.y + fh + 7 * u }));
  }
  const pk = frames[Math.min(frames.length - 1, C.pick ?? Math.min(4, frames.length - 1))];
  const ring = box(T, 'circle', { kind: 'circle', fill: 'none', stroke: 5, strokeColor: SHEET.mark, x: pk.x - fw * 0.12, y: pk.y - fh * 0.16, w: fw * 1.24, h: fh * 1.32, rot: -5 });
  const mark = txt(T, 'mark', C.mark || 'the one!', { font: 'caveat', weight: 700, size: Math.max(34, (fw / u) * 0.26), color: SHEET.mark, shadow: 0.35, hug: true, x: 0, rot: -6 });
  // The note under the ring, a little to the right (to the left in the last column), over the next row.
  const last = (frames.indexOf(pk) % cols) === cols - 1;
  mark.x = last ? pk.x + fw - mark.w : pk.x + fw * 0.5;
  mark.y = Math.min(sy + sh - mark.h - 6 * u, pk.y + fh + fh * 0.1);
  if (wide) stack([...hd.els, note], { middle: (T.top + T.bottom) / 2, gaps: [18 * u, 30 * u] });
  else note.y = sy + sh + 40 * u;
  return [sheet, ...frames, ...nums, ring, mark, ...hd.els, note];
}

// ---------------------------------------------------------------- a what-to-wear palette

/**
 * What to wear: a row of color swatches with their names, then do's and don'ts on a card.
 * C: { label, title, swatches: [[name, hex]], tips: [[ok, text]], note }
 */
export function palette(T, S, C) {
  const { W, u, m } = T;
  const wide = T.wide;
  const align = wide ? 'left' : 'center';
  const colW = wide ? W * 0.34 : W - 2 * m;
  const hd = heading(T, S, C, { x: m, w: colW, align, size: T.tall ? 130 : wide ? 80 : 84 });
  const note = C.note ? body(T, S, 'body', C.note, { size: T.tall ? 34 : 24, align, x: m, w: colW }) : null;
  const rx = wide ? m + colW + 70 * u : m;
  const rw = wide ? W - m - rx : W - 2 * m;
  const n = C.swatches.length;
  const sg = (T.tall ? 26 : 20) * u;
  const d = Math.min((T.tall ? 168 : 140) * u, (rw - (n - 1) * sg) / n);
  const rowW = n * d + (n - 1) * sg;
  const x0 = rx + (rw - rowW) / 2;
  const sw = [];
  const names = [];
  C.swatches.forEach(([name, hex], i) => {
    const x = x0 + i * (d + sg);
    sw.push(box(T, `swatch${i + 1}`, { kind: 'circle', fill: hex, shadow: 0.28, x, y: 0, w: d, h: d }));
    names.push(txt(T, `swatch-name${i + 1}`, name, { ...S.label, size: T.tall ? 20 : 15, spacing: 0.1, color: T.ink, align: 'center', x: x - sg / 2, w: d + sg }));
  });
  const nameH = Math.max(...names.map((e) => e.h));
  const row = { h: d + 14 * u + nameH, set y(v) { sw.forEach((e) => (e.y = v)); names.forEach((e) => (e.y = v + d + 14 * u)); } };
  // The card of do's and don'ts.
  const p = (T.tall ? 56 : 38) * u;
  const fs = T.tall ? 38 : wide ? 24 : 24;
  const lines = C.tips.map(([ok, text], i) => {
    const ic = ico(T, `tip-icon${i + 1}`, ok ? 'checkCircle' : 'close', { size: fs + 8, weight: 2.4, color: ok ? '#4f8a5b' : '#c0503f', x: rx + p, y: 0 });
    const t = txt(T, `tip${i + 1}`, text, { ...S.text, size: fs, lh: 1.32, color: S.cardInk, x: rx + p + (fs + 24) * u, w: rw - 2 * p - (fs + 24) * u });
    return { els: [ic, t], h: Math.max(ic.h, t.h), set y(v) { t.y = v; ic.y = v + (Math.min(t.h, fs * 1.32 * u) - ic.h) / 2; } };
  });
  const lg = (T.tall ? 28 : 20) * u;
  const ch = lines.reduce((s, l) => s + l.h, 0) + (lines.length - 1) * lg + 2 * p;
  const card = box(T, 'card', { fill: S.card, radius: 34, shadow: 0.2, opacity: 0.94, x: rx, y: 0, w: rw, h: ch });
  const block = { h: ch, set y(v) { card.y = v; stack(lines, { top: v + p, gaps: [lg] }); } };
  const els = [...sw, ...names, card, ...lines.flatMap((l) => l.els)];
  if (wide) {
    stack([...hd.els, ...(note ? [note] : [])], { middle: (T.top + T.bottom) / 2, gaps: [18 * u, 30 * u] });
    stack([row, block], { middle: (T.top + T.bottom) / 2, gaps: [50 * u] });
    return [...hd.els, ...(note ? [note] : []), ...els];
  }
  const parts = [...hd.els, row, block, ...(note ? [note] : [])];
  const gaps = [18 * u, (T.tall ? 90 : 44) * u, (T.tall ? 70 : 36) * u, (T.tall ? 50 : 34) * u];
  stack(parts, { middle: (T.top + T.bottom) / 2, gaps: hd.els.length > 1 ? gaps : gaps.slice(1) });
  return [...hd.els, ...els, ...(note ? [note] : [])];
}

// ---------------------------------------------------------------- a media kit

/**
 * A media kit on one card: your photo, name and what you make, your niches as tags, three numbers,
 * the brands you've worked with and how to reach you. C: { label, name, role, niches, stats: [[value, label]], brands, cta, k }
 */
export function mediaKit(T, S, C) {
  const { W, u, m } = T;
  const wide = T.wide;
  const small = T.square || T.portrait;
  const cx = m;
  const cw = W - 2 * m;
  const p = (T.tall ? 70 : 48) * u;
  const ink = S.cardInk;
  const mut = S.cardMuted;
  const d = (T.tall ? 270 : small ? 150 : 170) * u;
  // Left (or top): who you are.
  const lx = cx + p;
  const lw = wide ? cw * 0.38 - p : cw - 2 * p;
  const al = wide ? 'left' : 'center';
  const av = pic(T, 'photo', { shape: 'circle', x: wide ? lx : W / 2 - d / 2, y: 0, w: d, h: d, k: C.k ?? 0, border: 6, borderColor: '#ffffff', shadow: 0.25 });
  const lab = txt(T, 'label', C.label || 'Media kit', { ...S.label, size: T.tall ? 24 : 20, color: mut, align: al, x: lx, w: lw });
  const nm = title(T, S, 'brand', C.name, { size: T.tall ? 120 : small ? 64 : 70, lh: 1, color: ink, align: al, x: lx, w: lw });
  const role = txt(T, 'body', C.role, { ...S.text, size: T.tall ? 34 : 24, color: mut, align: al, x: lx, w: lw });
  const tags = (C.niches || []).map((t, i) => pill(T, S, `tag${i + 1}`, t, { size: T.tall ? 22 : 15 }));
  const tg = 10 * u;
  const tagsW = tags.reduce((s, t) => s + t.w, 0) + (tags.length - 1) * tg;
  const tagRow = { h: tags.length ? Math.max(...tags.map((t) => t.h)) : 0, set y(v) { let x = wide ? lx : W / 2 - tagsW / 2; tags.forEach((t) => { t.x = x; t.y = v; x += t.w + tg; }); } };
  // Right (or below): the numbers, the brands, the button.
  const rx = wide ? cx + cw * 0.42 : lx;
  const rw = wide ? cx + cw - p - rx : lw;
  const r1 = hair(T, 'rule1', rx, 0, rw, { color: ink, opacity: 0.14 });
  const n = C.stats.length;
  const cellW = rw / n;
  const stats = C.stats.map(([v, l], i) => {
    const num = txt(T, `num${i + 1}`, v, { ...S.num, size: Math.min(T.tall ? 110 : small ? 60 : 76, fillSize(T, S.num, v, cellW * 0.86)), color: ink, align: 'center', x: rx + i * cellW, w: cellW });
    const t = txt(T, `stat${i + 1}`, l, { ...S.label, size: T.tall ? 19 : 14, spacing: 0.14, color: mut, align: 'center', x: rx + i * cellW, w: cellW });
    return [num, t];
  });
  const sh = Math.max(...stats.map(([a, b]) => a.h + 8 * u + b.h));
  const statRow = { h: sh, set y(v) { stats.forEach(([a, b]) => { a.y = v; b.y = v + a.h + 8 * u; }); } };
  const r2 = hair(T, 'rule2', rx, 0, rw, { color: ink, opacity: 0.14 });
  const wl = txt(T, 'brands-label', C.brandsLabel || 'Worked with', { ...S.label, size: T.tall ? 20 : 15, color: mut, align: al, x: rx, w: rw });
  const brands = txt(T, 'brands', (C.brands || []).join('   ·   '), { ...S.strong, size: T.tall ? 34 : small ? 22 : 24, lh: 1.4, color: ink, align: al, x: rx, w: rw });
  const cta = button(T, S, 'cta', C.cta || 'hello@yourname.com', wide ? { x: rx, size: 20 } : { cx: W / 2, size: T.tall ? 24 : 18 });
  const g = (T.tall ? 44 : small ? 18 : 24) * u;
  const left = [av, lab, nm, role, tagRow];
  const right = [r1, statRow, r2, wl, brands, cta];
  const lgaps = [g * 0.9, g * 0.5, g * 0.4, g * 0.8];
  const rgaps = [g, g, g, g * 0.4, g * 1.2];
  const sum = (arr, gaps) => arr.reduce((s, e) => s + e.h, 0) + gaps.slice(0, arr.length - 1).reduce((a, b) => a + b, 0);
  let ch;
  let card;
  if (wide) {
    ch = Math.max(sum(left, lgaps), sum(right, rgaps)) + 2 * p;
    const y = (T.top + T.bottom - ch) / 2;
    card = box(T, 'card', { fill: S.card, radius: 44, shadow: 0.3, opacity: 0.96, x: cx, y, w: cw, h: ch });
    stack(left, { middle: y + ch / 2, gaps: lgaps });
    stack(right, { middle: y + ch / 2, gaps: rgaps });
  } else {
    const all = [...left, ...right];
    const gaps = [...lgaps, g * 1.1, ...rgaps];
    ch = sum(all, gaps) + 2 * p;
    const y = Math.max(T.top, (T.top + T.bottom - ch) / 2);
    card = box(T, 'card', { fill: S.card, radius: 48, shadow: 0.3, opacity: 0.96, x: cx, y, w: cw, h: ch });
    stack(all, { top: y + p, gaps });
  }
  // The photo sits on the card's top edge (tall and 4:5): half on, half off.
  if (!wide && T.tall) {
    const dy = d / 2;
    card.y += dy;
    card.h -= dy;
  }
  return [card, av, lab, nm, role, ...tags, r1, ...stats.flat(), r2, wl, brands, cta];
}

// ---------------------------------------------------------------- a phone with a video on it

const PHONE = { body: '#0c0c0e', white: '#ffffff' };

/** A phone (a black body, the video, the island, the side buttons and the caption over it). */
function phone(T, S, C, { x, y, h, k = 0, role = '' }) {
  const { u } = T;
  const w = h * 0.49;
  const b = w * 0.035;
  const r = w * 0.15;
  const s = (w / u) / 420;
  const R = (n) => `${n}${role}`;
  const bodyEl = box(T, R('phone'), { fill: PHONE.body, radius: r / u, shadow: 0.45, x, y, w, h });
  const scr = pic(T, role ? `photo${role}` : 'photo', { x: x + b, y: y + b, w: w - 2 * b, h: h - 2 * b, radius: (r - b) / u, k });
  const isl = box(T, R('island'), { kind: 'pill', fill: PHONE.body, x: x + w / 2 - w * 0.15, y: y + b + w * 0.03, w: w * 0.3, h: w * 0.085 });
  const icons = [['heart', C.likes || '24.8K'], ['comment', C.comments || '312'], ['bookmark', C.saves || '4.1K'], ['send', C.shares || 'Share']];
  const ix = x + w - b - 70 * s * u;
  const els = [bodyEl, scr, isl];
  let iy = y + h * 0.5;
  icons.forEach(([g, t], i) => {
    const ic = ico(T, R(`side-icon${i + 1}`), g, { size: 44 * s, filled: g === 'heart', weight: 2.2, color: PHONE.white, x: ix + 13 * s * u, y: iy });
    const tt = txt(T, R(`side-count${i + 1}`), t, { font: 'inter', weight: 600, size: 15 * s, color: PHONE.white, align: 'center', shadow: 0.5, x: ix, w: 70 * s * u, top: iy + ic.h + 4 * u });
    els.push(ic, tt);
    iy = tt.y + tt.h + 18 * s * u;
  });
  const cw = w - 2 * b - 110 * s * u;
  const cap = txt(T, R('caption'), C.caption, { font: 'inter', weight: 500, size: 17 * s, lh: 1.3, color: PHONE.white, shadow: 0.55, x: x + b + 24 * s * u, w: cw });
  const usr = txt(T, R('user'), C.user || '{handle}', { font: 'inter', weight: 700, size: 19 * s, color: PHONE.white, shadow: 0.55, x: x + b + 24 * s * u, w: cw });
  stack([usr, cap], { bottom: y + h - b - 40 * s * u, gaps: [8 * u] });
  els.push(usr, cap);
  return { els, w, h };
}

/** A phone with your video on it, and the words beside it (tall: above it). C: { label, title, sub, cta, user, caption, likes, comments, saves, k } */
export function phoneShot(T, S, C) {
  const { W, u, m } = T;
  if (T.tall) {
    const hd = heading(T, S, C, { align: 'center', size: 96 });
    const sub = body(T, S, 'body', C.sub, { size: 30, align: 'center', x: W * 0.12, w: W * 0.76 });
    stack([...hd.els, sub], { top: T.top, gaps: [16 * u, 20 * u] });
    const top = sub.y + sub.h + 56 * u;
    const ph = phone(T, S, C, { x: 0, y: top, h: T.bottom - top, k: C.k ?? 0 });
    ph.els.forEach((e) => (e.x += W / 2 - ph.w / 2));
    return [...ph.els, ...hd.els, sub];
  }
  const h = (T.bottom - T.top) * (T.portrait ? 0.84 : 1);
  const pw = h * 0.49;
  const px = W - m - pw - (T.wide ? W * 0.08 : 0);
  const ph = phone(T, S, C, { x: px, y: (T.top + T.bottom - h) / 2, h, k: C.k ?? 0 });
  const tw = px - m - 56 * u;
  const hd = heading(T, S, C, { x: m, w: tw, size: T.wide ? 92 : T.square ? 68 : 74 });
  const sub = body(T, S, 'body', C.sub, { size: T.wide ? 28 : 24, x: m, w: tw });
  const cta = C.cta ? button(T, S, 'cta', C.cta, { x: m, size: T.wide ? 24 : 20 }) : null;
  stack([...hd.els, sub, ...(cta ? [cta] : [])], { middle: (T.top + T.bottom) / 2, gaps: [16 * u, 24 * u, 40 * u] });
  return [...ph.els, ...hd.els, sub, ...(cta ? [cta] : [])];
}

// ---------------------------------------------------------------- a wall of brands

// Each brand in a type of its own, like their logos (the names are yours to change).
const LOGO_TYPE = [
  { font: 'archivo', weight: 400, upper: true, spacing: 0.02 },
  { font: 'playfair', weight: 700, italic: true },
  { font: 'unbounded', weight: 700, spacing: -0.03 },
  { font: 'instrument', weight: 400, italic: true },
  { font: 'bebas', weight: 400, spacing: 0.08 },
  { font: 'syne', weight: 700 },
  { font: 'dmserif', weight: 400 },
  { font: 'montserrat', weight: 600, upper: true, spacing: 0.32 },
  { font: 'cormorant', weight: 600, italic: true },
];

/** Brands you've worked with, each on a tile in its own type. C: { label, title, brands, note } */
export function logoWall(T, S, C) {
  const { W, u, m } = T;
  const wide = T.wide;
  const [cols, rows] = T.tall ? [2, 4] : wide ? [4, 2] : [3, 3];
  const n = Math.min(C.brands.length, cols * rows);
  const hd = heading(T, S, C, { align: wide ? 'left' : 'center', size: T.tall ? 100 : wide ? 76 : 76 });
  const note = C.note ? body(T, S, 'body', C.note, { size: T.tall ? 30 : 24, align: wide ? 'left' : 'center' }) : null;
  hd.y = T.top;
  const g = (T.tall ? 22 : 18) * u;
  const top = hd.ti.y + hd.ti.h + (T.tall ? 70 : 44) * u;
  const bottom = note ? T.bottom - note.h - 40 * u : T.bottom;
  const gw = W - 2 * m;
  const cellW = (gw - (cols - 1) * g) / cols;
  const cellH = Math.min((bottom - top - (rows - 1) * g) / rows, cellW * (T.tall ? 0.62 : 0.6));
  const gh = rows * cellH + (rows - 1) * g;
  const y0 = top + (bottom - top - gh) / 2;
  const out = [];
  for (let i = 0; i < n; i++) {
    const x = m + (i % cols) * (cellW + g);
    const y = y0 + Math.floor(i / cols) * (cellH + g);
    out.push(box(T, `tile${i + 1}`, { fill: S.card, radius: 28, shadow: 0.12, opacity: 0.92, x, y, w: cellW, h: cellH }));
    const st = LOGO_TYPE[i % LOGO_TYPE.length];
    const name = C.brands[i];
    const size = Math.min((cellH / u) * 0.32, fillSize(T, st, st.upper ? name.toUpperCase() : name, cellW * 0.72));
    const t = txt(T, `brand${i + 1}`, name, { ...st, size, lh: 1, color: S.cardInk, align: 'center', x, w: cellW });
    t.y = y + (cellH - t.h) / 2;
    out.push(t);
  }
  if (note) note.y = T.bottom - note.h;
  return [...out, ...hd.els, ...(note ? [note] : [])];
}

// ---------------------------------------------------------------- this vs that

/**
 * Two columns side by side: the other way (on paper, crossed) and yours (on the accent, ticked).
 * C: { label, title, a, b, rows: [[aText, bText]], foot }
 */
export function versus(T, S, C) {
  const { W, u, m } = T;
  const wide = T.wide;
  const hd = heading(T, S, C, { align: 'center', size: T.tall ? 100 : wide ? 72 : 74 });
  const foot = C.foot ? body(T, S, 'body', C.foot, { size: T.tall ? 28 : 22, align: 'center' }) : null;
  hd.y = T.top;
  const gap = (T.tall ? 24 : 20) * u;
  const cw = (W - 2 * m - gap) / 2;
  const p = (T.tall ? 44 : 30) * u;
  const fs = T.tall ? 34 : wide ? 24 : 22;
  const col = (side, x, head, items, accentCard) => {
    const ink = accentCard ? T.onAccent : S.cardInk;
    const hdT = txt(T, `${side}-head`, head, { ...S.display, size: T.tall ? 58 : 36, lh: 1.05, color: ink, x: x + p, w: cw - 2 * p });
    const rows = items.map((t, i) => {
      const ic = ico(T, `${side}-icon${i + 1}`, accentCard ? 'checkCircle' : 'close', { size: fs + 6, weight: 2.4, color: accentCard ? T.onAccent : '#b4504a', x: x + p, y: 0 });
      const tt = txt(T, `${side}${i + 1}`, t, { ...S.text, size: fs, lh: 1.3, color: ink, opacity: accentCard ? 1 : 0.85, x: x + p + (fs + 18) * u, w: cw - 2 * p - (fs + 18) * u });
      if (accentCard) tt.auto = ic.auto = 'onAccent';
      return { ic, tt };
    });
    if (accentCard) hdT.auto = 'onAccent';
    return { hdT, rows };
  };
  const A = col('a', m, C.a, C.rows.map((r) => r[0]), false);
  const B = col('b', m + cw + gap, C.b, C.rows.map((r) => r[1]), true);
  const rg = (T.tall ? 44 : 20) * u;
  const headH = Math.max(A.hdT.h, B.hdT.h);
  const rowH = C.rows.map((_, i) => Math.max(A.rows[i].tt.h, B.rows[i].tt.h, A.rows[i].ic.h));
  const ch = 2 * p + headH + 30 * u + rowH.reduce((a, b) => a + b, 0) + (rowH.length - 1) * rg;
  const top = hd.ti.y + hd.ti.h + (T.tall ? 64 : 40) * u;
  const bottom = foot ? T.bottom - foot.h - 36 * u : T.bottom;
  const y = top + Math.max(0, (bottom - top - ch) / 2);
  const ca = box(T, 'a-card', { fill: S.card, radius: 36, shadow: 0.15, opacity: 0.9, x: m, y, w: cw, h: ch });
  const cb = box(T, 'b-card', { fill: T.accent, radius: 36, shadow: 0.3, x: m + cw + gap, y, w: cw, h: ch });
  [A, B].forEach((c) => {
    c.hdT.y = y + p;
    let ry = y + p + headH + 30 * u;
    c.rows.forEach(({ ic, tt }, i) => {
      tt.y = ry;
      ic.y = ry + (Math.min(tt.h, fs * 1.3 * u) - ic.h) / 2;
      ry += rowH[i] + rg;
    });
  });
  if (foot) foot.y = T.bottom - foot.h;
  const rowsOf = (c) => c.rows.flatMap(({ ic, tt }) => [ic, tt]);
  return [...hd.els, ca, cb, A.hdT, B.hdT, ...rowsOf(A), ...rowsOf(B), ...(foot ? [foot] : [])];
}

// ---------------------------------------------------------------- an analytics card

/**
 * An analytics card: what you measured, the number, how much it grew, and a bar for each day with
 * the best one in the accent and its number over it. C: { label, title, note, metric, value, delta, bars, days, peak }
 */
export function analytics(T, S, C) {
  const { W, u, m } = T;
  const wide = T.wide;
  const tall = T.tall;
  const colW = wide ? W * 0.34 : W - 2 * m;
  const hd = heading(T, S, C, { x: m, w: colW, size: tall ? 104 : wide ? 80 : 76 });
  const note = C.note ? body(T, S, 'body', C.note, { size: tall ? 30 : 24, x: m, w: colW }) : null;
  const cx = wide ? m + colW + 60 * u : m;
  const cw = wide ? W - m - cx : W - 2 * m;
  const p = (tall ? 54 : 40) * u;
  const ink = S.cardInk;
  const met = txt(T, 'metric', C.metric, { ...S.label, size: tall ? 20 : 16, color: S.cardMuted, x: cx + p, w: cw - 2 * p });
  const val = txt(T, 'value', C.value, { ...S.num, size: tall ? 150 : wide ? 110 : 96, color: ink, hug: true, x: cx + p });
  const dl = pill(T, S, 'delta', C.delta, { size: tall ? 22 : 18 });
  const bars = C.bars;
  const n = bars.length;
  const max = Math.max(...bars);
  const best = bars.indexOf(max);
  const gw = cw - 2 * p;
  const bg = (tall ? 18 : 14) * u;
  const bw = (gw - (n - 1) * bg) / n;
  const days = (C.days || ['M', 'T', 'W', 'T', 'F', 'S', 'S']).slice(0, n);
  const labs = days.map((d, i) => txt(T, `day${i + 1}`, d, { ...S.label, size: tall ? 18 : 15, spacing: 0.05, color: S.cardMuted, align: 'center', x: cx + p + i * (bw + bg), w: bw }));
  const labH = labs[0].h;
  // Room for the bars: what's left of the card after the number.
  let top;
  let ch;
  if (wide) {
    top = T.top;
    ch = T.bottom - T.top;
  } else {
    hd.y = T.top;
    top = hd.ti.y + hd.ti.h + (tall ? 60 : 36) * u;
    ch = T.bottom - top - (note ? note.h + 34 * u : 0);
  }
  const card = box(T, 'card', { fill: S.card, radius: 44, shadow: 0.25, opacity: 0.96, x: cx, y: top, w: cw, h: ch });
  met.y = top + p;
  val.y = met.y + met.h + 10 * u;
  dl.x = val.x + val.w + 22 * u;
  dl.y = val.y + (val.h - dl.h) / 2;
  const tip = txt(T, 'peak', C.peak || C.delta, { ...S.label, size: tall ? 18 : 15, spacing: 0.06, color: '#ffffff', bgMode: 'box', bg: ink, bgRadius: 0.5, bgPad: 0.6, hug: true, x: 0 });
  const chartTop = val.y + val.h + (tall ? 70 : 40) * u + tip.h;
  const chartBot = top + ch - p - labH - 12 * u;
  const out = [];
  bars.forEach((v, i) => {
    const bh = Math.max(bw * 0.6, (chartBot - chartTop) * (v / max));
    const x = cx + p + i * (bw + bg);
    out.push(box(T, `bar${i + 1}`, { fill: i === best ? T.accent : '#e7e7ee', radius: Math.min(bw / u / 2, 22), x, y: chartBot - bh, w: bw, h: bh }));
    labs[i].y = chartBot + 12 * u;
  });
  const bb = out[best];
  tip.x = Math.min(cx + cw - p - tip.w, Math.max(cx + p, bb.x + bw / 2 - tip.w / 2));
  tip.y = bb.y - tip.h - 12 * u;
  if (wide) stack([...hd.els, ...(note ? [note] : [])], { middle: (T.top + T.bottom) / 2, gaps: [18 * u, 30 * u] });
  else if (note) note.y = top + ch + 34 * u;
  return [card, met, val, dl, ...out, ...labs, tip, ...hd.els, ...(note ? [note] : [])];
}

// ---------------------------------------------------------------- a week of posts

const POST_TYPES = { Reel: '#ff6b5e', Carousel: '#5b7cff', Story: '#f2b134', Live: '#9a63ff', Post: '#2fb07d', Rest: '#9b9ba6' };

/**
 * A week's content plan: a row (wide: a column) per day with its day, the kind of post on a tag of
 * its own color and what it's about. C: { label, title, days: [[day, type, topic]] }
 */
export function weekPlan(T, S, C) {
  const { W, u, m } = T;
  const wide = T.wide;
  const hd = heading(T, S, C, { align: wide ? 'left' : 'center', size: T.tall ? 100 : wide ? 70 : 70 });
  hd.y = T.top;
  const top = hd.ti.y + hd.ti.h + (T.tall ? 56 : 36) * u;
  const out = [];
  const tag = (role, type, size) => txt(T, role, type, { ...S.label, size, spacing: 0.1, color: type === 'Story' ? '#1d1a10' : '#ffffff', bgMode: 'box', bg: POST_TYPES[type] || T.accent, bgRadius: 1, bgPad: 0.65, hug: true, x: 0 });
  if (wide) {
    const n = C.days.length;
    const g = 14 * u;
    const cw = (W - 2 * m - (n - 1) * g) / n;
    const p = 20 * u;
    const cols = C.days.map(([day, type, topic], i) => {
      const x = m + i * (cw + g);
      const d = txt(T, `day${i + 1}`, day, { ...S.label, size: 20, color: S.cardMuted, x: x + p, w: cw - 2 * p });
      const t = tag(`type${i + 1}`, type, 15);
      t.x = x + p;
      const tp = txt(T, `topic${i + 1}`, topic, { ...S.text, size: 25, lh: 1.3, color: S.cardInk, x: x + p, w: cw - 2 * p });
      return { x, d, t, tp, h: d.h + 14 * u + t.h + 18 * u + tp.h };
    });
    // Every card as tall as the fullest one; the heading and the cards together in the middle.
    const ch = Math.min(T.bottom - top, Math.max(...cols.map((c) => c.h)) + 2 * p + 30 * u);
    hd.y = Math.max(T.top, (T.top + T.bottom - (hd.h + 50 * u + ch)) / 2);
    const y = hd.ti.y + hd.ti.h + 50 * u;
    cols.forEach(({ x, d, t, tp }, i) => {
      out.push(box(T, `day-card${i + 1}`, { fill: S.card, radius: 26, opacity: 0.92, shadow: 0.1, x, y, w: cw, h: ch }));
      stack([d, t, tp], { top: y + p, gaps: [14 * u, 18 * u] });
      out.push(d, t, tp);
    });
    return [...hd.els, ...out];
  }
  const n = C.days.length;
  const g = (T.tall ? 16 : 10) * u;
  const rh = Math.min((T.tall ? 160 : 110) * u, (T.bottom - top - (n - 1) * g) / n);
  const y0 = top + Math.max(0, (T.bottom - top - (n * rh + (n - 1) * g)) / 2);
  const p = 26 * u;
  const dw = (T.tall ? 110 : 80) * u;
  const fs = T.tall ? 32 : 21;
  C.days.forEach(([day, type, topic], i) => {
    const y = y0 + i * (rh + g);
    out.push(box(T, `day-card${i + 1}`, { fill: S.card, radius: 24, opacity: 0.92, shadow: 0.1, x: m, y, w: W - 2 * m, h: rh }));
    const d = txt(T, `day${i + 1}`, day, { ...S.label, size: T.tall ? 22 : 16, color: S.cardMuted, hug: true, x: m + p });
    const t = tag(`type${i + 1}`, type, T.tall ? 17 : 13);
    t.x = m + p + dw;
    const tx = t.x + (T.tall ? 190 : 130) * u;
    const tp = txt(T, `topic${i + 1}`, topic, { ...S.text, size: fs, lh: 1.25, color: S.cardInk, x: tx, w: W - m - p - tx });
    [d, t, tp].forEach((e) => (e.y = y + (rh - e.h) / 2));
    out.push(d, t, tp);
  });
  return [...hd.els, ...out];
}

// ---------------------------------------------------------------- the best time to post

/**
 * The best time to post: a grid of days by times of day, each cell as strong in the accent as how
 * well posts do then, the best one marked. C: { label, title, note, days, slots, grid: [[0..1]] }
 */
export function heatmap(T, S, C) {
  const { W, u, m } = T;
  const wide = T.wide;
  const tall = T.tall;
  const colW = wide ? W * 0.32 : W - 2 * m;
  const hd = heading(T, S, C, { x: m, w: colW, size: tall ? 100 : wide ? 76 : 70 });
  const note = C.note ? body(T, S, 'body', C.note, { size: tall ? 28 : 22, x: m, w: colW }) : null;
  const cx = wide ? m + colW + 60 * u : m;
  const cw = wide ? W - m - cx : W - 2 * m;
  const p = (tall ? 44 : 32) * u;
  const days = C.days || ['Mon', 'Tue', 'Wed', 'Thu', 'Fri', 'Sat', 'Sun'];
  const slots = C.slots;
  const g = (tall ? 10 : 8) * u;
  const lw = (tall ? 90 : 70) * u;
  const fs = tall ? 18 : 14;
  let top;
  let ch;
  if (wide) {
    top = T.top;
    ch = T.bottom - T.top;
  } else {
    hd.y = T.top;
    top = hd.ti.y + hd.ti.h + (tall ? 56 : 34) * u;
    ch = T.bottom - top - (note ? note.h + 30 * u : 0);
  }
  const gw = cw - 2 * p - lw;
  const cellW = (gw - (slots.length - 1) * g) / slots.length;
  const labH = 30 * u;
  const cellH = Math.min(cellW * 0.7, (ch - 2 * p - labH - 14 * u - (days.length - 1) * g) / days.length);
  const gh = days.length * cellH + (days.length - 1) * g + labH + 14 * u;
  ch = Math.min(ch, gh + 2 * p);
  if (wide) top = (T.top + T.bottom - ch) / 2;
  const card = box(T, 'card', { fill: S.card, radius: 40, shadow: 0.25, opacity: 0.96, x: cx, y: top, w: cw, h: ch });
  const gx = cx + p + lw;
  const gy = top + p + labH + 14 * u;
  const colLabs = slots.map((sl, j) => {
    const l = txt(T, `slot${j + 1}`, sl, { ...S.label, size: fs, spacing: 0.06, color: S.cardMuted, align: 'center', x: gx + j * (cellW + g), w: cellW });
    l.y = top + p + (labH - l.h) / 2;
    return l;
  });
  let best = [0, 0];
  C.grid.forEach((row, i) => row.forEach((v, j) => { if (v > C.grid[best[0]][best[1]]) best = [i, j]; }));
  const out = [];
  days.forEach((d, i) => {
    const y = gy + i * (cellH + g);
    const dl = txt(T, `row${i + 1}`, d, { ...S.label, size: fs, spacing: 0.06, color: S.cardMuted, hug: true, x: cx + p });
    dl.y = y + (cellH - dl.h) / 2;
    out.push(dl);
    slots.forEach((_, j) => {
      const v = C.grid[i]?.[j] ?? 0;
      out.push(box(T, `cell${i + 1}-${j + 1}`, { fill: T.accent, radius: 12, opacity: 0.1 + 0.9 * v, x: gx + j * (cellW + g), y, w: cellW, h: cellH }));
    });
  });
  const bx = gx + best[1] * (cellW + g);
  const by = gy + best[0] * (cellH + g);
  const bl = txt(T, 'best', C.best || 'Best', { ...S.label, size: fs, spacing: 0.08, color: T.onAccent, align: 'center', x: bx, w: cellW });
  bl.y = by + (cellH - bl.h) / 2;
  bl.auto = 'onAccent';
  if (wide) stack([...hd.els, ...(note ? [note] : [])], { middle: (T.top + T.bottom) / 2, gaps: [18 * u, 30 * u] });
  else if (note) note.y = top + ch + 30 * u;
  return [card, ...colLabs, ...out, bl, ...hd.els, ...(note ? [note] : [])];
}

// ---------------------------------------------------------------- currently

/**
 * Currently: what you're reading, watching, listening to, loving, each by an icon on the accent,
 * with a photo (tall: an arch above; wide: beside). C: { title, items: [[icon, what, text]], k }
 */
export function currently(T, S, C) {
  const { W, H, u, m } = T;
  const tall = T.tall;
  const out = [];
  let x = m;
  let w = W - 2 * m;
  let ph = null;
  if (!tall) {
    // The arch photo on the left, the list beside it.
    const pw = W * (T.wide ? 0.36 : 0.4);
    ph = pic(T, 'photo', { shape: 'arch', x: m, y: T.top, w: pw, h: T.bottom - T.top, k: C.k ?? 0 });
    x = m + pw + (T.wide ? 70 : 50) * u;
    w = W - m - x;
  }
  const ti = txt(T, 'title', C.title || 'Currently', { ...S.italic, size: tall ? 150 : T.wide ? 110 : 92, lh: 0.95, color: T.ink, x, w });
  const d = (tall ? 84 : T.wide ? 64 : 56) * u;
  const rows = C.items.map(([g, what, text], i) => {
    const dot = box(T, `dot${i + 1}`, { kind: 'circle', fill: T.accent, x, y: 0, w: d, h: d });
    const ic = ico(T, `icon${i + 1}`, g, { size: (d / u) * 0.5, weight: 2.2, filled: g === 'heart', color: T.onAccent, x: x + d * 0.25, y: 0 });
    const tx = x + d + 26 * u;
    const a = txt(T, `what${i + 1}`, what, { ...S.label, size: tall ? 19 : 15, color: T.muted, x: tx, w: x + w - tx });
    const b = txt(T, `item${i + 1}`, text, { ...S.display, size: tall ? 46 : T.wide ? 36 : 32, lh: 1.08, color: T.ink, x: tx, w: x + w - tx });
    out.push(dot, ic, a, b);
    const h = Math.max(d, a.h + 6 * u + b.h);
    return { h, set y(v) { dot.y = v + (h - d) / 2; ic.y = dot.y + d * 0.25; a.y = v + (h - a.h - 6 * u - b.h) / 2; b.y = a.y + a.h + 6 * u; } };
  });
  const rg = (tall ? 34 : 22) * u;
  if (tall) {
    // A wide arch photo up top, the title and the list under it.
    const listH = rows.reduce((s, r) => s + r.h, 0) + (rows.length - 1) * rg;
    const ah = Math.max(H * 0.18, T.bottom - T.top - listH - ti.h - 40 * u - 44 * u);
    ph = pic(T, 'photo', { shape: 'arch', x: m, y: T.top, w: W - 2 * m, h: ah, k: C.k ?? 0 });
    stack([ti, ...rows], { top: T.top + ah + 40 * u, gaps: [44 * u, rg] });
    return [ph, ti, ...out];
  }
  stack([ti, ...rows], { middle: (T.top + T.bottom) / 2, gaps: [(T.wide ? 40 : 30) * u, rg] });
  return [ph, ti, ...out];
}

// ---------------------------------------------------------------- a day in the life

/** A day in the life: times down a thin line, a dot at each, what you did beside them; a photo too. C: { label, title, items: [[time, text]], k } */
export function dayTimeline(T, S, C) {
  const { W, u, m } = T;
  const wide = T.wide;
  const tall = T.tall;
  const out = [];
  let x = m;
  let w = W - 2 * m;
  let ph;
  let top;
  const hd = heading(T, S, C, { x: m, w: wide ? W * 0.4 : w, size: tall ? 104 : wide ? 80 : 72 });
  hd.y = T.top;
  const below = hd.ti.y + hd.ti.h + (tall ? 50 : 36) * u;
  if (wide) {
    // The photo under the heading on the left, the day on the right.
    const pw = W * 0.4;
    ph = pic(T, 'photo', { x: m, y: below, w: pw, h: T.bottom - below, radius: 30, k: C.k ?? 0 });
    x = m + pw + 80 * u;
    w = W - m - x;
    top = T.top;
  } else if (tall) {
    ph = pic(T, 'photo', { x: m, y: below, w, h: (T.bottom - below) * 0.36, radius: 30, k: C.k ?? 0 });
    top = ph.y + ph.h + 50 * u;
  } else {
    // 4:5 and square: the day on the left, the photo on the right.
    const pw = (W - 2 * m) * 0.4;
    ph = pic(T, 'photo', { x: W - m - pw, y: below, w: pw, h: T.bottom - below, radius: 26, k: C.k ?? 0 });
    w = W - 2 * m - pw - 40 * u;
    top = below;
  }
  const tw = (tall ? 150 : T.wide ? 120 : 96) * u;
  const lx = x + tw + 20 * u;
  const tx = lx + 36 * u;
  const fs = tall ? 36 : wide ? 28 : 24;
  const rows = C.items.map(([time, text], i) => {
    const t = txt(T, `time${i + 1}`, time, { ...S.label, size: tall ? 24 : 17, spacing: 0.06, color: T.accent, align: 'right', x, w: tw });
    const d = box(T, `dot${i + 1}`, { kind: 'circle', fill: T.accent, x: lx - 9 * u, y: 0, w: 18 * u, h: 18 * u });
    const b = txt(T, `item${i + 1}`, text, { ...S.text, size: fs, lh: 1.3, color: T.ink, x: tx, w: x + w - tx });
    out.push(t, d, b);
    const h = Math.max(t.h, b.h);
    return { h, set y(v) { t.y = v + (Math.min(b.h, fs * 1.3 * u) - t.h) / 2; b.y = v; d.y = v + (Math.min(b.h, fs * 1.3 * u) - d.h) / 2; } };
  });
  const rg = (tall ? 38 : 24) * u;
  const listH = rows.reduce((s, r) => s + r.h, 0) + (rows.length - 1) * rg;
  stack(rows, { top: top + Math.max(0, (T.bottom - top - listH) / 2), gaps: [rg] });
  const first = out[1];
  const last = out[out.length - 2];
  const line = box(T, 'line', { fill: T.ink, opacity: 0.3, x: lx - 1.5 * u, y: first.y + first.h / 2, w: 3 * u, h: Math.max(4 * u, last.y - first.y) });
  return [ph, ...hd.els, line, ...out];
}

// ---------------------------------------------------------------- a postcard

const CARD = { paper: '#fbf8f1', ink: '#2a2621', faint: '#b9b0a3', post: '#3c5a8a' };

/**
 * A postcard: a photo on one side, a handwritten note on the other, a stamp and a postmark, address
 * lines; "Greetings from" and the place above it (wide: beside it). C: { greeting, place, message, sign, k }
 */
export function postcard(T, S, C) {
  const { W, u, m } = T;
  const wide = T.wide;
  const tall = T.tall;
  const gr = txt(T, 'greeting', C.greeting || 'Greetings from', { ...S.script, size: tall ? 90 : wide ? 70 : 64, color: T.accent, align: wide ? 'left' : 'center', x: m, w: wide ? W * 0.3 : W - 2 * m });
  const pl = title(T, S, 'title', C.place, { size: tall ? 150 : wide ? 110 : 100, lh: 0.95, align: wide ? 'left' : 'center', x: m, w: wide ? W * 0.3 : W - 2 * m });
  const cw = wide ? W - 2 * m - W * 0.3 - 60 * u : W - 2 * m;
  const chh = Math.min(cw / 1.5, wide ? T.bottom - T.top : 9999);
  const cx = wide ? W - m - cw : m;
  let cy;
  let hd = null;
  if (wide) {
    stack([gr, pl], { middle: (T.top + T.bottom) / 2, gaps: [4 * u] });
    cy = (T.top + T.bottom - chh) / 2;
  } else {
    hd = handleLine(T, { ...S.label, size: 22, color: T.muted, align: 'center', bottom: T.bottom });
    const block = gr.h + 4 * u + pl.h + (tall ? 70 : 40) * u + chh;
    const y = T.top + Math.max(0, (hd.y - 30 * u - T.top - block) / 2);
    stack([gr, pl], { top: y, gaps: [4 * u] });
    cy = pl.y + pl.h + (tall ? 70 : 40) * u;
  }
  const s = cw / u / 900;
  const card = box(T, 'postcard', { fill: CARD.paper, radius: 8, shadow: 0.4, x: cx, y: cy, w: cw, h: chh });
  const pp = 26 * s * u;
  const half = cw * 0.5;
  const ph = pic(T, 'photo', { x: cx + pp, y: cy + pp, w: half - pp * 1.5, h: chh - 2 * pp, radius: 4, k: C.k ?? 0 });
  const div = box(T, 'divider', { fill: CARD.faint, x: cx + half + 10 * s * u, y: cy + chh * 0.14, w: 2 * u, h: chh * 0.72 });
  const rx = cx + half + 36 * s * u;
  const rw = cx + cw - pp - rx;
  const sw = rw * 0.3;
  const stamp = box(T, 'stamp', { kind: 'stamp', fill: '#ffffff', shadow: 0.15, x: cx + cw - pp - sw, y: cy + pp, w: sw, h: sw * 1.22, rot: 4 });
  const sp = pic(T, 'photo2', { x: stamp.x + sw * 0.1, y: stamp.y + sw * 0.1, w: sw * 0.8, h: sw * 1.02, k: (C.k ?? 0) + 1, rot: 4 });
  const pm = box(T, 'postmark', { kind: 'circle', fill: 'none', stroke: 3, strokeColor: CARD.post, opacity: 0.75, x: stamp.x - sw * 0.78, y: stamp.y + sw * 0.3, w: sw * 0.9, h: sw * 0.9 });
  const pmT = txt(T, 'postmark-text', C.mark || 'AIR MAIL', { font: 'inter', weight: 700, size: Math.max(9, 11 * s), spacing: 0.14, color: CARD.post, opacity: 0.8, hug: true, x: 0, rot: -12 });
  pmT.x = pm.x + (pm.w - pmT.w) / 2;
  pmT.y = pm.y + (pm.h - pmT.h) / 2;
  // The note on the left of the back, the address lines on the right, the sign-off under the note.
  const msg = txt(T, 'message', C.message, { font: 'caveat', weight: 700, size: 34 * s, lh: 1.12, color: CARD.ink, x: rx, w: rw * 0.5 });
  msg.y = cy + chh * 0.3;
  const sg = txt(T, 'sign', C.sign || 'x, {name}', { font: 'caveat', weight: 700, size: 34 * s, color: CARD.ink, x: rx, w: rw * 0.5 });
  sg.y = Math.min(cy + chh - pp - sg.h, msg.y + msg.h + 14 * u);
  const lines = [0, 1, 2].map((i) => hair(T, `address${i + 1}`, rx + rw * 0.56, cy + chh * (0.6 + i * 0.11), rw * 0.44, { color: CARD.faint, opacity: 1 }));
  return [card, ph, div, stamp, sp, pm, pmT, ...lines, msg, sg, gr, pl, ...(hd ? [hd] : [])];
}

// ---------------------------------------------------------------- a photo dump

// Photos tumbled on the page: [x, y, width] as shares of the area, and a turn.
const DUMP = {
  tall: [[0.02, 0.0, 0.56, -5], [0.44, 0.06, 0.54, 4], [0.0, 0.36, 0.5, 3], [0.46, 0.4, 0.52, -4], [0.06, 0.68, 0.48, -2], [0.5, 0.72, 0.48, 5]],
  wide: [[0.0, 0.08, 0.3, -5], [0.25, 0.0, 0.28, 4], [0.5, 0.1, 0.27, -3], [0.74, 0.02, 0.26, 5], [0.12, 0.5, 0.28, 3], [0.42, 0.52, 0.3, -4]],
  box: [[0.0, 0.02, 0.5, -5], [0.48, 0.0, 0.5, 4], [0.04, 0.5, 0.46, 3], [0.5, 0.48, 0.48, -4]],
};

/** A photo dump: photos with white borders tumbled together, a sticker and a handwritten title. C: { title, note, sticker, k } */
export function photoDump(T, S, C) {
  const { W, u, m } = T;
  const wide = T.wide;
  const tall = T.tall;
  const ti = txt(T, 'title', C.title, { ...S.script, size: tall ? 130 : wide ? 100 : 96, lh: 0.95, color: T.ink, align: wide ? 'left' : 'center', x: m, w: wide ? W * 0.26 : W - 2 * m });
  const note = body(T, S, 'body', C.note, { size: tall ? 30 : 24, align: wide ? 'left' : 'center', x: m, w: wide ? W * 0.26 : W - 2 * m });
  let area;
  if (wide) {
    stack([ti, note], { middle: (T.top + T.bottom) / 2, gaps: [20 * u] });
    area = { x: m + W * 0.29, y: T.top, w: W - 2 * m - W * 0.29, h: T.bottom - T.top };
  } else {
    stack([ti, note], { bottom: T.bottom, gaps: [14 * u] });
    area = { x: m, y: T.top, w: W - 2 * m, h: ti.y - 50 * u - T.top };
  }
  const spots = tall ? DUMP.tall : wide ? DUMP.wide : DUMP.box;
  const out = [];
  spots.forEach(([sx, sy, sw, rot], i) => {
    const w = area.w * sw;
    const h = Math.min(w * 1.18, area.h * (tall ? 0.36 : wide ? 0.52 : 0.52));
    const x = area.x + sx * area.w;
    const y = area.y + Math.min(sy * area.h, area.h - h * 0.92);
    out.push(pic(T, i ? `photo${i + 1}` : 'photo', { x, y, w, h, rot, border: 14, borderColor: '#ffffff', shadow: 0.4, k: (C.k ?? 0) + i }));
  });
  const st = txt(T, 'sticker', C.sticker || 'photo dump', { ...S.label, size: tall ? 26 : 20, spacing: 0.12, color: T.onAccent, bgMode: 'box', bg: T.accent, bgRadius: 1, bgPad: 0.8, hug: true, x: 0, rot: -8 });
  st.x = area.x + area.w * (wide ? 0.62 : 0.56);
  st.y = area.y + area.h * (wide ? 0.42 : 0.5) - st.h / 2;
  return [...out, st, ti, note];
}

// ---------------------------------------------------------------- a bucket list

/** A bucket list on a paper card, taped down: a handwritten title and boxes ticked by hand. C: { label, title, items: [[text, done]], note } */
export function bucketList(T, S, C) {
  const { W, u, m } = T;
  const wide = T.wide;
  const tall = T.tall;
  const cw = wide ? W * 0.56 : W - 2 * m - (tall ? 0 : 60 * u);
  const cx = (W - cw) / 2;
  const p = (tall ? 80 : 50) * u;
  const lab = txt(T, 'label', C.label, { ...S.label, size: tall ? 24 : 17, color: S.cardMuted, align: 'center', x: cx + p, w: cw - 2 * p });
  const ti = txt(T, 'title', C.title, { ...S.script, size: tall ? 150 : 84, lh: 0.95, color: S.cardInk, align: 'center', x: cx + p, w: cw - 2 * p });
  const fs = tall ? 42 : wide ? 28 : 27;
  const bs = (fs + 6) * u;
  const rows = C.items.map(([text, done], i) => {
    const b = box(T, `box${i + 1}`, { fill: 'none', stroke: 3, strokeColor: S.cardInk, radius: 6, x: cx + p, y: 0, w: bs, h: bs });
    const tick = done ? ico(T, `tick${i + 1}`, 'check', { size: fs + 18, weight: 3.4, color: '#d2452f', x: cx + p - 2 * u, y: 0, rot: -6 }) : null;
    const t = txt(T, `item${i + 1}`, text, { ...S.text, size: fs, lh: 1.25, color: done ? S.cardMuted : S.cardInk, x: cx + p + bs + 24 * u, w: cw - 2 * p - bs - 24 * u });
    return { els: [b, ...(tick ? [tick] : []), t], h: Math.max(bs, t.h), set y(v) { t.y = v; b.y = v + (Math.min(t.h, fs * 1.25 * u) - bs) / 2; if (tick) tick.y = b.y - 12 * u; } };
  });
  const rg = (tall ? 34 : 16) * u;
  const inner = [lab, ti, ...rows];
  const gaps = [10 * u, (tall ? 46 : 30) * u, ...rows.map(() => rg)];
  const ch = inner.reduce((s, e) => s + e.h, 0) + gaps.slice(0, inner.length - 1).reduce((a, b) => a + b, 0) + 2 * p;
  const hd = handleLine(T, { ...S.label, size: 22, color: T.muted, align: 'center', bottom: T.bottom });
  const y = T.top + Math.max(20 * u, (hd.y - 30 * u - T.top - ch) / 2);
  const card = box(T, 'card', { fill: S.card, radius: 10, shadow: 0.35, x: cx, y, w: cw, h: ch });
  const tw = cw * 0.28;
  const tape = box(T, 'tape', { kind: 'tape', fill: '#efe1c0', opacity: 0.85, x: cx + (cw - tw) / 2, y: y - 22 * u, w: tw, h: 50 * u, rot: -3 });
  stack(inner, { top: y + p, gaps });
  return [card, tape, lab, ti, ...rows.flatMap((r) => r.els), hd];
}

// ---------------------------------------------------------------- carousels

/**
 * Seamless scrapbook: photos taped down page after page, one across every seam (half on this page,
 * half on the next) up high, each page's own photo low between them, and a handwritten caption.
 * C: { label, title, firstCaption, pages: [[caption, note]], seam: [captions], end, cta, k }
 */
export function scrapbookCarousel(S, C) {
  const pw = (T) => T.W * (T.tall ? 0.46 : T.wide ? 0.24 : 0.4);
  // The photo across the seam to the next page, up high (the next page's own photo sits low).
  const seam = (T, i) => {
    const { W, u } = T;
    const w = pw(T);
    const els = polaroid(T, S, 9, { x: W - w / 2, y: T.top + (T.tall ? 90 : 64) * u, w, rot: i % 2 ? 5 : -4, caption: C.seam?.[i % C.seam.length] || '', k: (C.k ?? 0) + 10 + i });
    ['seam-frame', `photo${20 + i}`, 'seam-caption', 'seam-tape'].forEach((r, j) => (els[j].role = r));
    return solid(els);
  };
  return {
    seamless: true,
    cover(T) {
      const { W, u, m } = T;
      const w = T.wide ? W * 0.5 : W * 0.62;
      const lab = label(T, S, 'label', C.label, { x: m, w });
      const ti = txt(T, 'title', C.title, { ...S.script, size: T.wide ? 120 : T.tall ? 150 : 124, lh: 0.92, color: T.ink, x: m, w });
      const sw = txt(T, 'swipe', 'Swipe →', { ...S.label, size: 22, color: T.ink, hug: true, x: m });
      stack([lab, ti, sw], { bottom: T.bottom, gaps: [16 * u, 30 * u] });
      const own = solid(polaroid(T, S, 1, { x: m + 10 * u, y: T.top + (T.tall ? 40 : 0) * u, w: pw(T) * 0.92, rot: -6, caption: C.firstCaption || '', k: C.k ?? 0 }));
      return [...own, ...seam(T, 0), lab, ti, sw];
    },
    content(T, k) {
      const { W, u } = T;
      const { n } = pageOf(T);
      const [cap, note] = C.pages[(k - 1) % C.pages.length];
      const w = pw(T) * 1.08;
      const h = w * 1.2;
      // The page's own photo low in the middle, its caption above it between the two seam photos.
      const own = solid(polaroid(T, S, 1, { x: (W - w) / 2 + (k % 2 ? 1 : -1) * W * 0.04, y: T.bottom - h - (T.tall ? 20 : 0) * u, w, rot: k % 2 ? 3 : -3, caption: '', k: (C.k ?? 0) + k }));
      const cw = W - pw(T) * 1.1;
      const ct = txt(T, 'title', cap, { ...S.script, size: T.wide ? 84 : T.tall ? 104 : 88, lh: 0.95, color: T.ink, align: 'center', x: (W - cw) / 2, w: cw });
      const nt = body(T, S, 'body', note, { size: T.wide ? 24 : T.tall ? 32 : 26, align: 'center', x: (W - cw) / 2, w: cw });
      const top = T.top + (T.tall ? 60 : 30) * u;
      stack([ct, nt], { middle: (top + own[0].y) / 2, gaps: [12 * u] });
      const out = [...own, ct, nt, counter(T)];
      if (k < n - 1) out.unshift(...seam(T, k));
      return out;
    },
    end(T) {
      const { W, u } = T;
      const ti = txt(T, 'title', C.end, { ...S.script, size: T.wide ? 100 : T.tall ? 124 : 104, lh: 0.95, color: T.ink, align: 'center', x: W * 0.12, w: W * 0.76 });
      const cta = button(T, S, 'cta', C.cta || 'Follow for more', { cx: W / 2 });
      const hd = handleLine(T, { ...S.label, size: 22, color: T.muted, align: 'center' });
      stack([ti, cta, hd], { bottom: T.bottom - 40 * u, gaps: [36 * u, 30 * u] });
      return [ti, cta, hd];
    },
  };
}

/**
 * A phone portfolio: a cover with the phone rising from the foot, a page per video (the phone, the
 * brand, what it was and how it did), and a let's-work-together page. C: { label, title, items: [[brand, kind, result, note]], end, cta, k }
 */
export function phoneCarousel(S, C) {
  return {
    cover(T) {
      const { W, H, u, m } = T;
      const w = T.wide ? W * 0.5 : W - 2 * m;
      const hd = heading(T, S, C, { x: m, w, size: T.wide ? 96 : T.tall ? 124 : 100, align: T.wide ? 'left' : 'center' });
      const sw = swipe(T);
      if (T.wide) {
        stack(hd.els, { middle: H / 2, gaps: [18 * u] });
        const ph = phone(T, S, { caption: C.items[0][3] || '', likes: '48.2K' }, { x: W * 0.62, y: T.top + 60 * u, h: (H - T.top) * 1.0, k: C.k ?? 0 });
        return [...ph.els, ...hd.els, ...sw];
      }
      hd.y = T.top;
      const y = hd.ti.y + hd.ti.h + 60 * u;
      const h = (H - y) * 1.2;
      const ph = phone(T, S, { caption: C.items[0][3] || '', likes: '48.2K' }, { x: 0, y, h, k: C.k ?? 0 });
      ph.els.forEach((e) => (e.x += W / 2 - ph.w / 2));
      sw.forEach((e) => (e.y = Math.min(e.y, y - 10 * u - e.h)));
      return [...ph.els, ...hd.els, ...(T.tall ? [] : [])];
    },
    content(T, k) {
      const { W, u, m } = T;
      const [brand, kind, result, note] = C.items[(k - 1) % C.items.length];
      const tall = T.tall;
      const h = tall ? (T.bottom - T.top) * 0.72 : T.bottom - T.top;
      const pw = h * 0.49;
      const px = tall ? W / 2 - pw / 2 : W - m - pw - (T.wide ? W * 0.1 : 0);
      const ph = phone(T, S, { caption: note || '', likes: ['24.8K', '61.3K', '12.9K', '88.1K'][k % 4] }, { x: px, y: tall ? T.bottom - h : T.top, h, k: (C.k ?? 0) + k });
      const x = m;
      const w = tall ? W - 2 * m : px - m - 50 * u;
      const al = tall ? 'center' : 'left';
      const kd = label(T, S, 'label', kind, { align: al, x, w });
      const br = title(T, S, 'title', brand, { size: tall ? 96 : T.wide ? 84 : 66, lh: 1, align: al, x, w });
      const rs = txt(T, 'result', result, { ...S.num, size: tall ? 120 : T.wide ? 110 : 84, color: T.accent, align: al, x, w });
      const out = [...ph.els, kd, br, rs, counter(T)];
      if (tall) stack([kd, br, rs], { bottom: ph.els[0].y - 50 * u, gaps: [14 * u, 10 * u] });
      else stack([kd, br, rs], { middle: (T.top + T.bottom) / 2, gaps: [14 * u, 16 * u] });
      return out;
    },
    end(T) {
      const { W, u } = T;
      const ti = title(T, S, 'title', C.end, { size: T.wide ? 96 : 112, lh: 1, align: 'center', x: W * 0.1, w: W * 0.8 });
      const bd = body(T, S, 'body', C.endBody || 'Send me your product and your goal: I’ll send back three hooks to test.', { size: T.wide ? 28 : 32, align: 'center', x: W * 0.14, w: W * 0.72 });
      const cta = button(T, S, 'cta', C.cta || 'Work with me', { cx: W / 2 });
      const hd = handleLine(T, { ...S.label, size: 22, color: T.muted, align: 'center' });
      stack([ti, bd, cta, hd], { middle: (T.top + T.bottom) / 2, gaps: [26 * u, 50 * u, 40 * u] });
      return [ti, bd, cta, hd];
    },
  };
}

