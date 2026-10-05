// Layouts: the blueprints niche kits are made from. Each blueprint is a page layout that arranges
// itself for 9:16, 4:5, square and 16:9 pages (a hero launch, a menu or price card, a schedule, key
// facts, an event, open booking days, a review, a list…). A kit gives them its style (fonts,
// photo frame, card colors) and its words, so a café's menu and a salon's price list share a
// sound layout but not a look. Kits are in niche-*.js.

import { txt, pic, box, ico, stack, handleLine, counter, swipe } from './tpl-kit.js';
import { gridRects } from './collages.js';
import { fitText } from './draw.js';

// ---------------------------------------------------------------- style

/**
 * A kit's look. display: titles; italic: a second voice for titles; script: a flourish; label:
 * small caps; text: body copy; strong: list names; num: big numbers. frame: the main photo's
 * shape. card, cardInk, cardMuted: the paper cards lists sit on.
 */
export function kitStyle(o) {
  const S = {
    display: { font: 'dmserif', weight: 400, lh: 1.02, spacing: -0.01 },
    italic: null,
    script: { font: 'caveat', weight: 700, lh: 0.95 },
    label: { font: 'inter', weight: 650, size: 24, upper: true, spacing: 0.24 },
    text: { font: 'inter', weight: 400, size: 30, lh: 1.45 },
    strong: { font: 'inter', weight: 600 },
    num: { font: 'dmserif', weight: 400, lh: 0.9, spacing: -0.02 },
    frame: 'rect', radius: 28, titleScale: 1, upper: false,
    card: '#fbf7f2', cardInk: '#231d1b', cardMuted: '#6f6560',
    ...o,
  };
  S.italic ||= { ...S.display, italic: true };
  return S;
}

// ---------------------------------------------------------------- parts

/** Move text boxes to a column (x, width), measuring their text again for the new width. */
export function place(T, els, x, w) {
  for (const el of els) {
    el.x = x;
    el.w = w;
    fitText(el, T.tokens);
  }
}
export const title = (T, S, role, text, o = {}) => txt(T, role, S.upper ? String(text).toUpperCase() : text, { ...S.display, ...o, size: (o.size || 100) * S.titleScale });
export const label = (T, S, role, text, o = {}) => txt(T, role, text, { ...S.label, color: T.accent, ...o });
export const body = (T, S, role, text, o = {}) => txt(T, role, text, { ...S.text, color: T.muted, ...o });
/** A rounded button (Book now, Shop now). */
export const button = (T, S, role, text, o = {}) => txt(T, role, text, { ...S.label, size: 24, spacing: 0.16, color: T.onAccent, bgMode: 'box', bg: T.accent, bgRadius: 1, bgPad: 0.95, hug: true, ...o });
/** A small label on a photo. */
export const tag = (T, S, role, text, r, o = {}) => txt(T, role, text, { ...S.label, size: 20, spacing: 0.18, color: S.cardInk, bgMode: 'box', bg: S.card, bgRadius: 1, bgPad: 0.7, hug: true, x: r.x + 22 * T.u, top: r.y + 22 * T.u, ...o });
export const hair = (T, role, x, y, w, o = {}) => box(T, role, { kind: 'line', fill: o.color || T.ink, opacity: o.opacity ?? 0.25, x, y, w, h: Math.max(2, 2 * T.u) });
export function stars(T, { cx, x, cy, size = 40, color = T.accent }) {
  const s = size * T.u;
  const gap = s * 0.25;
  const x0 = cx != null ? cx - (5 * s + 4 * gap) / 2 : x;
  return Array.from({ length: 5 }, (_, i) => ico(T, `star${i + 1}`, 'star', { size, filled: true, color, x: x0 + i * (s + gap), cy }));
}
/** The kit's main photo frame in a rectangle. */
export const photo = (T, S, role, r, o = {}) => pic(T, role, { ...r, shape: o.shape || S.frame, radius: (o.shape || S.frame) === 'rect' ? S.radius : 0, k: o.k ?? 0, ...o });
/** A block for stack() that places several elements (y set moves them all). */
export const group = (els, h) => ({ h, set y(v) { const y0 = els[0].y; els.forEach((e) => (e.y += v - y0)); }, get y() { return els[0].y; } });
/**
 * Title in two voices ("Get the" + script "look"): on one line, or where the column (w) is too
 * narrow, the script word on a line of its own under the first, smaller only if it must be.
 */
export function duo(T, S, [a, b], { x = T.m, w = T.W - 2 * T.m, size = 88, size2 = 128, align = 'left', cx } = {}) {
  const make = (k) => [title(T, S, 'title', a, { size: size * k, hug: true, x: 0 }), txt(T, 'title2', b, { ...S.script, size: size2 * S.titleScale * k, color: T.accent, hug: true, x: 0 })];
  let [t1, t2] = make(1);
  const gap = 14 * T.u;
  if (t1.w + gap + t2.w <= w) {
    const tw = t1.w + gap + t2.w;
    const x0 = align === 'center' ? cx - tw / 2 : x;
    t1.x = x0;
    t2.x = x0 + t1.w + gap;
    const blk = { h: t1.h, set y(v) { t1.y = v; t2.y = v + t1.h * 0.86 - t2.h * 0.8; }, get y() { return t1.y; } };
    return { els: [t1, t2], blk };
  }
  const k = Math.min(1, w / Math.max(t1.w, t2.w));
  if (k < 1) [t1, t2] = make(k * 0.98);
  const at = (el) => (align === 'center' ? cx - el.w / 2 : x);
  t1.x = at(t1);
  // Set in a little from the first line, but never past the column's right edge.
  t2.x = align === 'center' ? at(t2) : Math.max(x, Math.min(at(t2) + 20 * T.u, x + w - t2.w));
  const blk = { h: t1.h * 0.8 + t2.h * 0.9, set y(v) { t1.y = v; t2.y = v + t1.h * 0.8; }, get y() { return t1.y; } };
  return { els: [t1, t2], blk };
}
/** Photo on one side and a text column on the other (wide, square and portrait pages). */
export function split(T, share, { side = 'right', gap = 56 } = {}) {
  const { W, m, u } = T;
  const pw = W * share;
  const px = side === 'right' ? W - m - pw : m;
  const x = side === 'right' ? m : m + pw + gap * u;
  return { photo: { x: px, y: T.top, w: pw, h: T.bottom - T.top }, x, w: W - 2 * m - pw - gap * u };
}

// ---------------------------------------------------------------- bold parts (posters)

/**
 * The size (in 1080-units) at which one line of text in a style fills a width (page px), leaving
 * room for a slant (degrees). Never bigger than `max`.
 */
export function fillSize(T, style, text, w, { max = 640, slant = 0 } = {}) {
  const probe = txt(T, 'probe', text, { ...style, size: 100, hug: true, x: 0 });
  const lean = slant ? Math.tan((Math.abs(slant) * Math.PI) / 180) * probe.h : 0;
  return Math.min(max, ((100 * w) / (probe.w + lean)) * 0.985);
}

/**
 * A word said again and again: n lines of it, one under another. The line at `solidAt` (the
 * last, unless set) is solid (role 'title'); the others are hollow outlines (roles echo1…) that
 * fade the farther they are from it. Returns the elements and a block for stack().
 */
export function echo(T, style, word, { n = 4, x = T.m, w = T.W - 2 * T.m, size, slant = 0, color = T.ink, solid = T.accent, align = 'left', lh = 0.86, outline = 0.016, solidAt = n - 1, fade = [0.16, 0.62] } = {}) {
  const s = size || fillSize(T, style, word, w, { slant });
  let e = 0;
  const els = Array.from({ length: n }, (_, i) => {
    const far = Math.abs(i - solidAt);
    const most = Math.max(solidAt, n - 1 - solidAt) || 1;
    const on = i === solidAt;
    return txt(T, on ? 'title' : `echo${++e}`, word, {
      ...style, size: s, lh, align, x, w, slant,
      color: on ? solid : color, hollow: !on, outline: on ? 0 : outline,
      opacity: on ? 1 : fade[1] - ((far - 1) / Math.max(1, most - 1)) * (fade[1] - fade[0]),
    });
  });
  const h = els.reduce((sum, el) => sum + el.h, 0);
  const blk = { h, set y(v) { let y = v; els.forEach((el) => { el.y = y; el.anchor = 'top'; y += el.h; }); }, get y() { return els[0].y; } };
  return { els, blk };
}

/** A slanted label box (a sports broadcast's lower third): TUE · 6:30 PM. */
export const chip = (T, S, role, text, o = {}) => txt(T, role, text, { ...S.label, size: 24, spacing: 0.14, color: T.onAccent, bgMode: 'box', bg: T.accent, bgRadius: 0.06, bgPad: 0.62, hug: true, slant: 10, ...o });

/** A shade over a photo so text reads on it: from clear to `alpha` black, down (or across). */
export const scrim = (T, role, r, { alpha = 0.86, from = 0, angle = 180 } = {}) => box(T, role, { ...r, fill: '#000000', fill2: '#000000', alpha1: from, alpha2: alpha, angle });

// ---------------------------------------------------------------- blueprints (single pages)

/**
 * A word as big as the page behind a photo in the kit's frame (the photo covers its middle, the
 * ends show on both sides), a hand-written line over the photo's foot, a line and a button.
 * C: { label, word, script, body, cta, hollow, frame, k }.
 */
export function wordBehind(T, S, C) {
  const { W, H, u, m } = T;
  const word = String(C.word).toUpperCase();
  const lab = label(T, S, 'label', C.label, { size: 22, align: 'center', x: m, w: W - 2 * m, top: T.top });
  const bd = body(T, S, 'body', C.body, { ...S.label, size: 20, color: T.muted, align: 'center', x: m, w: W - 2 * m });
  const cta = button(T, S, 'cta', C.cta, { cx: W / 2 });
  const low = stack([bd, cta], { bottom: T.bottom, gaps: [26 * u] });
  const y0 = lab.y + lab.h + 40 * u;
  const room = low.top - 50 * u - y0;
  const size = Math.min(fillSize(T, S.display, word, W - 2 * m), T.wide ? 300 : 380);
  const big = txt(T, 'title', word, { ...S.display, size, lh: 0.86, spacing: 0, color: T.ink, align: 'center', x: m, w: W - 2 * m, hollow: !!C.hollow, outline: C.hollow ? 0.012 : 0 });
  const frame = C.frame || S.frame;
  const ph0 = Math.min(room, T.wide ? room : W * (T.tall ? 1.05 : 0.78));
  const pw = Math.min(ph0 * (frame === 'circle' ? 1 : 0.7), W * (T.wide ? 0.3 : 0.46));
  const phH = frame === 'circle' ? pw : Math.min(ph0, room - big.h * 0.45);
  const py = y0 + big.h * 0.45 + (room - big.h * 0.45 - phH) / 2;
  const ph = pic(T, 'photo', { shape: frame, x: (W - pw) / 2, y: py, w: pw, h: phH, radius: frame === 'rect' ? S.radius : 0, k: C.k ?? 0, shadow: 0.3 });
  // The word's upper half shows above the photo's top; the photo covers the middle of its foot.
  big.y = py - big.h * 0.45;
  const sc = txt(T, 'script', C.script, { ...S.script, size: T.wide ? 84 : 104, color: T.accent, align: 'center', rot: -6, x: m, w: W - 2 * m });
  sc.y = py + phH - sc.h * 0.6;
  return [lab, big, ph, sc, bd, cta];
}

/** A launch: label, big title, a line, a button, and the photo (tall: under the title). */
export function hero(T, S, C) {
  const { W, u, m } = T;
  const lab = label(T, S, 'label', C.label);
  const sub = body(T, S, 'body', C.sub, { ...S.label, size: 22, color: T.muted });
  if (T.tall) {
    const ti = title(T, S, 'title', C.title, { size: C.size || 140, align: 'center', lh: 0.96 });
    lab.align = 'center';
    sub.align = 'center';
    const top = stack([lab, ti], { top: T.top, gaps: [22 * u] });
    const cta = button(T, S, 'cta', C.cta, { cx: W / 2 });
    const low = stack([sub, cta], { bottom: T.bottom, gaps: [30 * u] });
    const y = top.bottom + 56 * u;
    const hh = low.top - 56 * u - y;
    const pw = S.frame === 'rect' ? W - 2 * m : Math.min(W - 2 * m, hh * 0.76);
    return [lab, ti, photo(T, S, 'photo', { x: (W - pw) / 2, y, w: pw, h: hh }, { k: C.k }), sub, cta];
  }
  const sp = split(T, T.wide ? 0.34 : 0.44);
  const ph = photo(T, S, 'photo', sp.photo, { k: C.k });
  const ti = title(T, S, 'title', C.title, { size: (C.size || 140) * (T.wide ? 0.85 : 0.95), lh: 0.96, x: sp.x, w: sp.w });
  const cta = button(T, S, 'cta', C.cta, { x: sp.x });
  place(T, [lab, sub], sp.x, sp.w);
  stack([lab, ti, sub, cta], { middle: (T.top + T.bottom) / 2, gaps: [24 * u, 30 * u, 44 * u] });
  return [ph, lab, ti, sub, cta];
}

/** Two photos with Before and After on them. */
export function beforeAfter(T, S, C) {
  const { W, u, m } = T;
  const ti = title(T, S, 'title', C.title, { ...(S.italic || {}), size: T.wide ? 84 : 108, align: 'center', top: T.top });
  const cap = body(T, S, 'body', C.caption, { ...S.label, size: 22, color: T.muted, align: 'center', bottom: T.bottom });
  const a = { x: m, y: ti.y + ti.h + 44 * u, w: W - 2 * m, h: 0 };
  a.h = cap.y - 44 * u - a.y;
  const [r1, r2] = gridRects(a, T.tall ? 1 : 2, T.tall ? 2 : 1, T.tall ? [[0, 0], [0, 1]] : [[0, 0], [1, 0]], 16 * u);
  return [ti, pic(T, 'photo', { ...r1, radius: S.radius, k: C.k ?? 6 }), pic(T, 'photo2', { ...r2, radius: S.radius, k: (C.k ?? 6) + 1 }),
    tag(T, S, 'before', C.before || 'Before', r1), tag(T, S, 'after', C.after || 'After', r2), cap];
}

/**
 * A menu or price list on a paper card: rows of [name, price, a short line (optional)], with a
 * round photo on the card's top edge (wide: a photo beside it).
 */
export function menu(T, S, C) {
  const { W, u, m } = T;
  const d = (T.wide ? 120 : 150) * u;
  let card;
  let ph;
  if (T.wide) {
    const pw = W * 0.3;
    ph = photo(T, S, 'photo', { x: W - m - pw, y: T.top, w: pw, h: T.bottom - T.top }, { k: C.k });
    card = { x: m, y: T.top, w: W - 2 * m - pw - 40 * u, h: T.bottom - T.top };
  } else {
    card = { x: m, y: T.top + d / 2, w: W - 2 * m, h: T.bottom - T.top - d / 2 };
    ph = pic(T, 'photo', { shape: 'circle', x: (W - d) / 2, y: T.top, w: d, h: d, k: C.k ?? 0, border: 8, borderColor: S.card });
  }
  const bg = box(T, 'card', { fill: S.card, radius: 34, shadow: 0.35, ...card });
  const p = (T.wide ? 44 : 60) * u;
  const x = card.x + p;
  const w = card.w - 2 * p;
  const al = T.wide ? 'left' : 'center';
  const lab = txt(T, 'label', C.label, { ...S.label, size: 20, color: S.cardMuted, align: al, x, w });
  const ti = title(T, S, 'title', C.title, { size: T.wide ? 70 : T.tall ? 100 : 84, color: S.cardInk, align: al, x, w });
  const foot = txt(T, 'body', C.foot, { ...S.label, size: 20, color: S.cardMuted, align: al, x, w });
  stack([lab, ti], { top: T.wide ? card.y + p : ph.y + d + 30 * u, gaps: [14 * u] });
  foot.y = card.y + card.h - p - foot.h;
  const top = ti.y + ti.h + 36 * u;
  const n = C.items.length;
  const rowH = (foot.y - 30 * u - top) / n;
  const withDesc = C.items.some((it) => it[2]);
  const fs = Math.min(T.tall ? 34 : 30, (rowH / u) * (withDesc ? 0.3 : 0.42));
  const out = [bg, ph, lab, ti];
  C.items.forEach(([name, price, desc], i) => {
    const y = top + i * rowH;
    const nm = txt(T, `item${i + 1}`, name, { ...S.strong, size: fs, color: S.cardInk, x, w: w * 0.74 });
    const pr = txt(T, `price${i + 1}`, price, { ...S.display, size: fs * 1.12, color: S.cardInk, align: 'right', x: x + w * 0.74, w: w * 0.26 });
    const ds = desc ? txt(T, `desc${i + 1}`, desc, { ...S.text, size: fs * 0.72, lh: 1.3, color: S.cardMuted, x, w: w * 0.74 }) : null;
    const blockH = nm.h + (ds ? 4 * u + ds.h : 0);
    nm.y = y + (rowH - blockH) / 2;
    pr.y = nm.y + (nm.h - pr.h) / 2;
    if (ds) ds.y = nm.y + nm.h + 4 * u;
    out.push(nm, pr, ...(ds ? [ds] : []));
    if (i < n - 1) out.push(hair(T, `rule${i + 1}`, x, y + rowH, w, { color: S.cardInk, opacity: 0.12 }));
  });
  return [...out, foot];
}

/** A big offer: "20" + "% off", a line, and a code or button; the photo beside or above. */
export function offer(T, S, C) {
  const { W, u, m } = T;
  const pw = T.tall ? 0 : W * (T.wide ? 0.26 : 0.34);
  const colW = T.tall ? W - 2 * m : W - 2 * m - pw - 50 * u;
  const line = (k) => [txt(T, 'title', C.big, { ...S.num, size: (T.tall ? 330 : T.wide ? 250 : 280) * k, hug: true }), txt(T, 'title2', C.unit, { ...S.italic, size: (T.tall ? 116 : T.wide ? 90 : 100) * k, hug: true })];
  let [big, unit] = line(1);
  const lw = () => big.w + 12 * u + unit.w;
  if (lw() > colW) [big, unit] = line(colW / lw());
  const lab = label(T, S, 'label', C.label, { align: T.tall ? 'center' : 'left', x: m, w: colW });
  const bd = txt(T, 'body', C.body, { ...S.italic, size: T.wide ? 46 : 56, color: T.muted, align: T.tall ? 'center' : 'left', x: m, w: colW });
  const code = C.code ? txt(T, 'code', C.code, { ...S.label, size: 24, color: T.ink, bgMode: 'box', bg: '#ffffff', bgOpacity: T.dark ? 0.12 : 0.6, bgRadius: 1, bgPad: 0.95, hug: true }) : button(T, S, 'cta', C.cta || 'Book now');
  const row = { h: big.h };
  const setLine = (x, y) => {
    big.x = x;
    big.y = y;
    unit.x = x + big.w + 12 * u;
    unit.y = y + big.h * 0.78 - unit.h * 0.8;
  };
  if (T.tall) {
    const low = stack([lab, row, bd, code], { bottom: T.bottom, gaps: [10 * u, 10 * u, 44 * u] });
    setLine((W - lw()) / 2, row.y);
    code.x = (W - code.w) / 2;
    const hh = low.top - 60 * u - T.top;
    const aw = S.frame === 'rect' ? W - 2 * m : Math.min(W - 2 * m, hh * 0.66);
    return [photo(T, S, 'photo', { x: (W - aw) / 2, y: T.top, w: aw, h: hh }, { k: C.k, shape: S.frame === 'rect' ? 'rect' : 'arch' }), lab, big, unit, bd, code];
  }
  const ph = photo(T, S, 'photo', { x: W - m - pw, y: T.top, w: pw, h: T.bottom - T.top }, { k: C.k, shape: S.frame === 'rect' ? 'rect' : 'pill' });
  code.x = m;
  stack([lab, row, bd, code], { middle: (T.top + T.bottom) / 2, gaps: [6 * u, 10 * u, 44 * u] });
  setLine(m, row.y);
  return [ph, lab, big, unit, bd, code];
}

/** A review on a paper card: a heading, stars, the words, who said them (photo on the card's edge). */
export function review(T, S, C) {
  const { W, u, m } = T;
  const head = txt(T, 'title', C.head, { ...S.script, size: (T.wide ? 96 : T.tall ? 140 : 116) * S.titleScale, color: T.accent, align: 'center', top: T.top, lh: 0.9 });
  const cw = T.wide ? W * 0.62 : W - 2 * m;
  const p = (T.wide ? 50 : 70) * u;
  const x = (W - cw) / 2 + p;
  const w = cw - 2 * p;
  const d = (T.wide ? 110 : T.tall ? 180 : 150) * u;
  const st = stars(T, { cx: W / 2, cy: 0, size: T.wide ? 32 : T.tall ? 46 : 40 });
  const quote = txt(T, 'quote', C.quote, { ...S.italic, size: T.tall ? 64 : T.wide ? 42 : 50, color: S.cardInk, align: 'center', lh: 1.2, x, w });
  const name = txt(T, 'name', C.name, { ...S.label, size: 24, color: S.cardInk, align: 'center', x, w });
  const det = txt(T, 'body', C.detail, { ...S.text, size: 26, color: S.cardMuted, align: 'center', x, w });
  const inner = [group(st, st[0].h), quote, name, det];
  const gaps = [36 * u, 44 * u, 8 * u];
  const ch = d / 2 + 30 * u + inner.reduce((s, e) => s + e.h, 0) + gaps.reduce((a, b) => a + b, 0) + p;
  const top = head.y + head.h + 30 * u + d / 2;
  const cy = top + Math.max(0, (T.bottom - top - ch) / 2);
  const card = box(T, 'card', { fill: S.card, radius: 34, shadow: 0.35, x: (W - cw) / 2, y: cy, w: cw, h: ch });
  const who = pic(T, 'photo', { shape: 'circle', x: W / 2 - d / 2, y: cy - d / 2, w: d, h: d, k: C.k ?? 6, border: 8, borderColor: S.card });
  st.forEach((s) => (s.y = 0));
  stack(inner, { top: cy + d / 2 + 30 * u, gaps });
  return [head, card, who, ...st, quote, name, det];
}

/** A tip: label, title, a paragraph, and a photo (tall: above; square: a circle; wide: beside). */
export function tip(T, S, C) {
  const { W, u, m } = T;
  const lab = label(T, S, 'label', C.label);
  const ti = title(T, S, 'title', C.title, { size: T.tall ? 112 : T.wide ? 76 : 88 });
  const bd = body(T, S, 'body', C.body, { size: T.tall ? 36 : T.wide ? 26 : 30 });
  if (T.tall) {
    const ph = photo(T, S, 'photo', { x: m, y: T.top, w: W - 2 * m, h: (T.bottom - T.top) * 0.5 }, { k: C.k, shape: S.frame === 'circle' ? 'rect' : S.frame });
    stack([lab, ti, bd], { top: ph.y + ph.h + 60 * u, gaps: [24 * u, 28 * u] });
    return [ph, lab, ti, bd, handleLine(T, { ...S.label, size: 22, color: T.muted, bottom: T.bottom })];
  }
  if (T.wide) {
    const sp = split(T, 0.3);
    const ph = photo(T, S, 'photo', sp.photo, { k: C.k, shape: S.frame === 'circle' ? 'arch' : S.frame });
    place(T, [lab, ti, bd], sp.x, sp.w);
    stack([lab, ti, bd], { middle: (T.top + T.bottom) / 2, gaps: [20 * u, 24 * u] });
    return [ph, lab, ti, bd];
  }
  const d = W * 0.38;
  const ph = pic(T, 'photo', { shape: 'circle', x: W - m - d, y: T.top, w: d, h: d, k: C.k ?? 0 });
  stack([lab, ti, bd], { bottom: T.bottom, gaps: [24 * u, 28 * u] });
  return [ph, lab, ti, bd];
}

/**
 * A list: a heading (one voice, or two: [a, script b]) and rows [name, note], numbered or with
 * checks; a photo above (tall) or beside.
 */
export function list(T, S, C) {
  const { W, u, m } = T;
  let ph;
  let x;
  let w;
  if (T.tall) {
    ph = photo(T, S, 'photo', { x: m, y: T.top, w: W - 2 * m, h: (T.bottom - T.top) * (C.items.length > 4 ? 0.34 : 0.4) }, { k: C.k, shape: S.frame === 'circle' ? 'rect' : S.frame });
    x = m;
    w = W - 2 * m;
  } else {
    const sp = split(T, T.wide ? 0.38 : 0.42, { side: 'left' });
    ph = photo(T, S, 'photo', sp.photo, { k: C.k, shape: S.frame === 'circle' ? 'rect' : S.frame });
    x = sp.x;
    w = sp.w;
  }
  let headEls;
  let headBlk;
  if (Array.isArray(C.head)) {
    const dd = duo(T, S, C.head, { x, w, size: T.wide ? 70 : 84, size2: T.wide ? 106 : 124 });
    headEls = dd.els;
    headBlk = dd.blk;
  } else {
    const ti = title(T, S, 'title', C.head, { size: T.wide ? 70 : 84, x, w });
    headEls = [ti];
    headBlk = ti;
  }
  const n = C.items.length;
  const fs = T.tall ? (n > 4 ? 32 : 36) : T.wide ? 26 : n > 4 ? 26 : 30;
  const ind = 72 * u;
  const rows = [];
  const out = [];
  C.items.forEach(([name, note], i) => {
    const mark = C.check
      ? ico(T, `mark${i + 1}`, 'checkCircle', { size: fs + 6, color: T.accent, x, y: 0 })
      : txt(T, `num${i + 1}`, String(i + 1).padStart(2, '0'), { ...S.italic, size: fs + 8, color: T.accent, x, w: ind - 8 * u });
    const nm = txt(T, `item${i + 1}`, name, { ...S.strong, size: fs, x: x + ind, w: w - ind });
    const nt = note ? body(T, S, `note${i + 1}`, note, { size: fs * 0.78, lh: 1.3, x: x + ind, w: w - ind }) : null;
    const h = nm.h + (nt ? 4 * u + nt.h : 0);
    rows.push({ h, set y(v) { nm.y = v; mark.y = v + (nm.h - mark.h) / 2; if (nt) nt.y = v + nm.h + 4 * u; } });
    out.push(mark, nm, ...(nt ? [nt] : []));
  });
  const gap = (T.tall ? 34 : 24) * u;
  if (T.tall) stack([headBlk, ...rows], { top: ph.y + ph.h + 56 * u, gaps: [44 * u, gap] });
  else stack([headBlk, ...rows], { middle: (T.top + T.bottom) / 2, gaps: [40 * u, gap] });
  return [ph, ...headEls, ...out];
}

/** An event: a date block (day and month), the title, rows of [icon, text], a button; photo too. */
export function event(T, S, C) {
  const { W, u, m } = T;
  const across = !T.tall;
  let ph;
  let x;
  let w;
  if (across) {
    const sp = split(T, T.wide ? 0.36 : 0.42);
    ph = photo(T, S, 'photo', sp.photo, { k: C.k });
    x = sp.x;
    w = sp.w;
  } else {
    x = m;
    w = W - 2 * m;
  }
  const al = across ? 'left' : 'center';
  const lab = label(T, S, 'label', C.label, { align: al, x, w });
  const day = txt(T, 'day', C.day, { ...S.num, size: T.wide ? 150 : 190, color: T.accent, align: al, x, w });
  const mon = txt(T, 'month', C.month, { ...S.label, size: 30, spacing: 0.3, align: al, x, w });
  const ti = title(T, S, 'title', C.title, { size: T.wide ? 72 : T.tall ? 100 : 84, align: al, x, w });
  const rowFs = T.wide ? 26 : 30;
  const rows = C.rows.map(([glyph, text], i) => {
    const t = body(T, S, `info${i + 1}`, text, { size: rowFs, color: T.ink, x: across ? x + 50 * u : x, w: across ? w - 50 * u : w, align: al });
    const ic = ico(T, `info-icon${i + 1}`, glyph, { size: rowFs + 6, color: T.accent, x, y: 0 });
    return { t, ic };
  });
  const cta = button(T, S, 'cta', C.cta, across ? { x } : { cx: W / 2 });
  const rowBlocks = rows.map((r) => ({ h: r.t.h, set y(v) { r.t.y = v; r.ic.y = v + (r.t.h - r.ic.h) / 2; } }));
  const blocks = [lab, day, mon, ti, ...rowBlocks, cta];
  const gaps = [16 * u, 0, 30 * u, 36 * u, ...rows.map(() => 16 * u).slice(1), 44 * u];
  const out = [lab, day, mon, ti, ...rows.map((r) => r.t), ...(across ? rows.map((r) => r.ic) : []), cta];
  if (across) {
    stack(blocks, { middle: (T.top + T.bottom) / 2, gaps });
    return [ph, ...out];
  }
  const top = stack([lab, day, mon, ti], { top: T.top, gaps: gaps.slice(0, 3) });
  const low = stack([...rowBlocks, cta], { bottom: T.bottom, gaps: gaps.slice(4) });
  const y = top.bottom + 44 * u;
  const hh = low.top - 44 * u - y;
  const pw = S.frame === 'rect' ? W - 2 * m : Math.min(W - 2 * m, hh * 0.8);
  ph = photo(T, S, 'photo', { x: (W - pw) / 2, y, w: pw, h: hh }, { k: C.k });
  return [ph, ...out];
}

/**
 * A schedule or timetable on a paper card: rows of [left, middle, right] (a day, a time, a class;
 * a day and its hours; a day and what happens). A photo above it where there is room.
 */
export function schedule(T, S, C) {
  const { W, u, m } = T;
  let card;
  let ph = null;
  if (T.wide) {
    const pw = W * 0.3;
    ph = photo(T, S, 'photo', { x: W - m - pw, y: T.top, w: pw, h: T.bottom - T.top }, { k: C.k });
    card = { x: m, y: T.top, w: W - 2 * m - pw - 40 * u, h: T.bottom - T.top };
  } else if (T.tall) {
    const ph0 = (T.bottom - T.top) * 0.26;
    ph = photo(T, S, 'photo', { x: m, y: T.top, w: W - 2 * m, h: ph0 }, { k: C.k, shape: 'rect' });
    card = { x: m, y: T.top + ph0 + 30 * u, w: W - 2 * m, h: T.bottom - T.top - ph0 - 30 * u };
  } else card = { x: m, y: T.top, w: W - 2 * m, h: T.bottom - T.top };
  const bg = box(T, 'card', { fill: S.card, radius: 34, shadow: 0.35, ...card });
  const p = (T.wide ? 40 : 56) * u;
  const x = card.x + p;
  const w = card.w - 2 * p;
  const ti = title(T, S, 'title', C.title, { size: T.wide ? 64 : 82, color: S.cardInk, x, w, top: card.y + p });
  const sub = txt(T, 'label', C.sub, { ...S.label, size: 20, color: S.cardMuted, x, w, top: ti.y + ti.h + 10 * u });
  const top = sub.y + sub.h + 30 * u;
  const n = C.rows.length;
  const rowH = (card.y + card.h - p - top) / n;
  const fs = Math.min(T.tall ? 32 : 28, (rowH / u) * 0.42);
  const three = C.rows.some((r) => r.length > 2);
  const cols = three ? [0.26, 0.28, 0.46] : [0.4, 0.6];
  const out = [bg, ...(ph ? [ph] : []), ti, sub];
  C.rows.forEach((r, i) => {
    const y = top + i * rowH;
    let cx = x;
    r.forEach((cell, j) => {
      const cw = w * cols[j];
      const last = j === r.length - 1;
      const el = txt(T, `cell${i + 1}-${j + 1}`, cell, {
        ...(j === 0 ? S.strong : S.text), size: fs, lh: 1.2, color: j === 0 ? S.cardInk : last && three ? S.cardInk : S.cardMuted,
        align: last && !three ? 'right' : 'left', x: cx, w: cw - 8 * u, middle: y + rowH / 2,
      });
      out.push(el);
      cx += cw;
    });
    if (i < n - 1) out.push(hair(T, `rule${i + 1}`, x, y + rowH, w, { color: S.cardInk, opacity: 0.12 }));
  });
  return out;
}

/** Key facts: a big photo and tiles of [value, label, icon] (a price, beds, baths, size…). */
export function facts(T, S, C) {
  const { W, u, m } = T;
  const n = C.facts.length;
  let ph;
  let area;
  let x;
  let w;
  if (T.wide) {
    const sp = split(T, 0.46, { side: 'left', gap: 50 });
    ph = photo(T, S, 'photo', sp.photo, { k: C.k, shape: S.frame === 'circle' ? 'rect' : S.frame });
    x = sp.x;
    w = sp.w;
  } else {
    x = m;
    w = W - 2 * m;
  }
  const lab = label(T, S, 'label', C.label, { x, w });
  const ti = title(T, S, 'title', C.title, { size: T.wide ? 70 : T.tall ? 96 : 80, x, w });
  const sub = C.sub ? body(T, S, 'body', C.sub, { size: T.wide ? 24 : 28, x, w }) : null;
  const cols = T.wide ? 2 : Math.min(4, n);
  const rows = Math.ceil(n / cols);
  const tileH = (T.wide ? 120 : T.tall ? 170 : 140) * u;
  const grid = { h: rows * tileH + (rows - 1) * 14 * u };
  const heads = [lab, ti, ...(sub ? [sub] : [])];
  if (T.wide) stack([...heads, grid], { middle: (T.top + T.bottom) / 2, gaps: [16 * u, ...(sub ? [18 * u] : []), 36 * u] });
  else {
    const low = stack([grid], { bottom: T.bottom });
    const top = stack(heads, { bottom: low.top - 44 * u, gaps: [16 * u, 18 * u] });
    const hh = top.top - 44 * u - T.top;
    ph = photo(T, S, 'photo', { x: m, y: T.top, w: W - 2 * m, h: hh }, { k: C.k, shape: S.frame === 'circle' ? 'rect' : S.frame });
  }
  area = { x, y: grid.y, w, h: grid.h };
  const rects = gridRects(area, cols, rows, C.facts.map((_, i) => [i % cols, Math.floor(i / cols)]), 14 * u);
  const out = [ph, ...heads];
  C.facts.forEach(([value, name, glyph], i) => {
    const r = rects[i];
    out.push(box(T, `tile${i + 1}`, { fill: S.card, radius: 22, x: r.x, y: r.y, w: r.w, h: r.h, opacity: 0.94 }));
    const vs = Math.min(T.wide ? 44 : 56, (r.w / u) * 0.24);
    const ic = glyph ? ico(T, `fact-icon${i + 1}`, glyph, { size: vs * 0.6, color: T.accent, x: r.x + 18 * u, y: r.y + 16 * u }) : null;
    const v = txt(T, `value${i + 1}`, value, { ...S.display, size: vs, color: S.cardInk, x: r.x + 18 * u, w: r.w - 30 * u });
    const nm = txt(T, `fact${i + 1}`, name, { ...S.label, size: Math.min(18, vs * 0.4), color: S.cardMuted, x: r.x + 18 * u, w: r.w - 30 * u });
    stack([v, nm], { bottom: r.y + r.h - 16 * u, gaps: [6 * u] });
    out.push(...(ic ? [ic] : []), v, nm);
  });
  return out;
}

/** A quote in a thin frame (an arch, or a rounded box). */
export function quote(T, S, C) {
  const { W, u } = T;
  const arch = S.frame !== 'rect';
  const aw = Math.min(W * (T.wide ? 0.5 : 0.8), (T.bottom - T.top) * 0.72);
  const ah = Math.min(T.bottom - T.top, aw * (T.tall ? 1.6 : 1.25));
  const frame = box(T, 'frame', { kind: arch ? 'arch' : 'rect', radius: arch ? 0 : 40, fill: 'none', stroke: 2, strokeColor: T.ink, opacity: 0.45, x: (W - aw) / 2, y: (T.top + T.bottom) / 2 - ah / 2, w: aw, h: ah });
  const p = 70 * u;
  const x = frame.x + p;
  const w = aw - 2 * p;
  const mark = ico(T, 'mark', 'quote', { size: 60, filled: true, color: T.accent, cx: W / 2, cy: 0 });
  const q = txt(T, 'quote', C.quote, { ...S.italic, size: T.tall ? 96 : T.wide ? 64 : 80, align: 'center', lh: 1.06, x, w });
  const by = txt(T, 'handle', C.by || '{handle}', { ...S.label, size: 20, color: T.muted, align: 'center', x, w });
  stack([group([mark], mark.h), q, by], { middle: frame.y + ah * (arch ? 0.56 : 0.5), gaps: [34 * u, 40 * u] });
  return [frame, mark, q, by];
}

/** Three photos with captions (and prices): a big one and two, or three in a row. */
export function gallery(T, S, C) {
  const { W, u, m } = T;
  const lab = label(T, S, 'label', C.label);
  const ti = title(T, S, 'title', C.title, { ...(C.italic ? S.italic : {}), size: T.tall ? 104 : T.wide ? 76 : 88 });
  let a;
  let g;
  if (T.wide) {
    const tw = W * 0.3;
    place(T, [lab, ti], m, tw);
    stack([lab, ti], { middle: (T.top + T.bottom) / 2, gaps: [18 * u] });
    a = { x: m + tw + 40 * u, y: T.top, w: W - 2 * m - tw - 40 * u, h: T.bottom - T.top };
    g = { cols: [3, 2], rows: 2, cells: [[0, 0, 1, 2], [1, 0], [1, 1]] };
  } else {
    stack([lab, ti], { top: T.top, gaps: [14 * u] });
    const y = ti.y + ti.h + 44 * u;
    a = { x: m, y, w: W - 2 * m, h: T.bottom - y };
    g = T.tall ? { cols: 2, rows: [3, 2], cells: [[0, 0, 2, 1], [0, 1], [1, 1]] } : { cols: [3, 2], rows: 2, cells: [[0, 0, 1, 2], [1, 0], [1, 1]] };
  }
  const rects = gridRects(a, g.cols, g.rows, g.cells, 16 * u);
  const out = [lab, ti];
  rects.forEach((r, i) => {
    out.push(pic(T, i ? `photo${i + 1}` : 'photo', { ...r, radius: S.radius * 0.8, k: (C.k ?? 0) + i * 3 }));
    const cap = C.captions[i] + (C.prices?.[i] ? `  ·  ${C.prices[i]}` : '');
    out.push(tag(T, S, `caption${i + 1}`, cap, r, { top: r.y + r.h - 22 * u - 44 * u }));
  });
  return out;
}

/**
 * A photo across the top, then one big word or number on the background (NOW OPEN, SOLD, 30 DAYS),
 * a line and a button (wide pages: the photo on the right).
 */
export function announce(T, S, C) {
  const { W, H, u, m } = T;
  const w = T.wide ? W * 0.5 - m : W - 2 * m;
  const small = label(T, S, 'label', C.small, { w });
  const big = txt(T, 'title', S.upper ? String(C.big).toUpperCase() : C.big, { ...S.num, size: (T.wide ? 170 : T.tall ? 250 : T.square ? 170 : 210) * S.titleScale, lh: 0.88, color: T.ink, w });
  const bd = body(T, S, 'body', C.body, { size: T.wide ? 28 : 32, w });
  const cta = C.cta ? button(T, S, 'cta', C.cta, { x: m }) : null;
  const els = [small, big, bd, ...(cta ? [cta] : [])];
  let r;
  if (T.wide) {
    r = { x: W * 0.54, y: T.top, w: W * 0.46 - m, h: T.bottom - T.top };
    stack(els, { middle: (T.top + T.bottom) / 2, gaps: [14 * u, 20 * u, 34 * u] });
  } else {
    stack(els, { bottom: T.bottom, gaps: [16 * u, 20 * u, 36 * u] });
    r = { x: m, y: T.top, w: W - 2 * m, h: Math.max(H * 0.2, small.y - 40 * u - T.top) };
  }
  const ph = photo(T, S, 'photo', r, { k: C.k ?? 0, shape: S.frame === 'circle' ? 'rect' : S.frame });
  return [ph, ...els];
}

/** Three steps (how to book, enter, get started) in numbered rows, with a photo. */
export function steps(T, S, C) {
  const { W, u, m } = T;
  let ph;
  let x;
  let w;
  if (T.tall) {
    x = m;
    w = W - 2 * m;
  } else {
    const sp = split(T, T.wide ? 0.36 : 0.42, { side: 'left' });
    ph = photo(T, S, 'photo', sp.photo, { k: C.k });
    x = sp.x;
    w = sp.w;
  }
  const center = T.tall;
  const ti = title(T, S, 'title', C.title, { size: T.tall ? 110 : T.wide ? 76 : 88, align: center ? 'center' : 'left', x, w });
  const sub = C.sub ? body(T, S, 'body', C.sub, { align: center ? 'center' : 'left', x, w }) : null;
  const foot = txt(T, 'foot', C.foot, { ...S.label, size: 22, color: T.muted, align: center ? 'center' : 'left', x, w });
  const nd = (T.tall ? 60 : 52) * u;
  const rowW = center ? Math.min(w, 600 * u) : w;
  const rx = center ? (W - rowW) / 2 : x;
  const rows = C.steps.map((s, i) => txt(T, `step${i + 1}`, s, { ...S.strong, size: T.wide ? 26 : T.tall ? 36 : 30, x: rx + nd + 22 * u, w: rowW - nd - 22 * u }));
  if (T.tall) {
    stack([ti, ...(sub ? [sub] : [])], { top: T.top, gaps: [18 * u] });
    const low = stack([...rows, foot], { bottom: T.bottom, gaps: [30 * u, 30 * u, 48 * u] });
    const y = (sub || ti).y + (sub || ti).h + 50 * u;
    ph = photo(T, S, 'photo', { x: m, y, w: W - 2 * m, h: low.top - 50 * u - y }, { k: C.k, shape: S.frame === 'circle' ? 'rect' : S.frame });
  } else stack([ti, ...(sub ? [sub] : []), ...rows, foot], { middle: (T.top + T.bottom) / 2, gaps: [16 * u, ...(sub ? [40 * u] : []), 24 * u, 24 * u, 40 * u] });
  const out = [];
  rows.forEach((r, i) => {
    out.push(box(T, `num-bg${i + 1}`, { kind: 'circle', fill: T.accent, x: rx, y: r.y + r.h / 2 - nd / 2, w: nd, h: nd }));
    out.push(txt(T, `num${i + 1}`, String(i + 1), { ...S.display, size: 28, color: T.onAccent, align: 'center', x: rx, w: nd, middle: r.y + r.h / 2 }));
  });
  return [ph, ti, ...(sub ? [sub] : []), ...rows, ...out, foot];
}

/** Meet someone: a photo, "Meet" in script, the name, what they do, three things about them. */
export function meet(T, S, C) {
  const { W, u, m } = T;
  let ph;
  let x;
  let w;
  if (T.tall) {
    const aw = W * 0.64;
    ph = photo(T, S, 'photo', { x: (W - aw) / 2, y: T.top, w: aw, h: (T.bottom - T.top) * 0.5 }, { k: C.k, shape: S.frame === 'rect' ? 'rect' : 'arch' });
    x = m;
    w = W - 2 * m;
  } else {
    const sp = split(T, T.wide ? 0.3 : 0.38, { side: 'left', gap: 60 });
    ph = photo(T, S, 'photo', sp.photo, { k: C.k, shape: S.frame === 'rect' ? 'rect' : 'arch' });
    x = sp.x;
    w = sp.w;
  }
  const center = T.tall;
  const al = center ? 'center' : 'left';
  const hi = txt(T, 'title2', C.hello || 'Meet', { ...S.script, size: (T.wide ? 90 : 110) * S.titleScale, color: T.accent, align: al, x, w, lh: 0.8 });
  const name = title(T, S, 'title', C.name || '{name}', { size: T.wide ? 72 : 92, align: al, x, w });
  const role = label(T, S, 'label', C.role, { color: T.muted, align: al, x, w });
  const rows = C.facts.map((f, i) => txt(T, `fact${i + 1}`, f, { ...S.italic, size: T.tall ? 40 : 30, align: al, x: center ? x : x + 44 * u, w: center ? w : w - 44 * u }));
  const blocks = [hi, name, role, ...rows];
  if (T.tall) stack(blocks, { top: ph.y + ph.h + 44 * u, gaps: [0, 14 * u, 40 * u, 18 * u] });
  else stack(blocks, { middle: (T.top + T.bottom) / 2, gaps: [0, 14 * u, 40 * u, 18 * u] });
  const marks = center ? [] : rows.map((r, i) => ico(T, `mark${i + 1}`, 'sparkle', { size: 28, filled: true, color: T.accent, x, cy: r.y + r.h / 2 }));
  return [ph, hi, name, role, ...rows, ...marks];
}

/** This or that: two photos side by side, "or" between them, a question under. */
export function thisOrThat(T, S, C) {
  const { W, u, m } = T;
  const lab = label(T, S, 'label', C.label, { align: 'center' });
  const ti = title(T, S, 'title', C.title, { ...S.italic, size: T.wide ? 84 : 104, align: 'center' });
  const foot = txt(T, 'body', C.foot, { ...S.label, size: 22, color: T.muted, align: 'center', bottom: T.bottom });
  stack([lab, ti], { top: T.top, gaps: [16 * u] });
  const gap = 40 * u;
  const nameH = 80 * u;
  const top = ti.y + ti.h + 50 * u;
  const bottom = foot.y - 40 * u - nameH;
  const aw = Math.min((W - 2 * m - gap) / 2, (bottom - top) * 0.72);
  const ah = Math.min(bottom - top, aw * 1.5);
  const y = top + (bottom - top - ah) / 2;
  const x0 = (W - (2 * aw + gap)) / 2;
  const out = [lab, ti];
  [C.a, C.b].forEach((n, i) => {
    const x = x0 + i * (aw + gap);
    out.push(photo(T, S, i ? 'photo2' : 'photo', { x, y, w: aw, h: ah }, { k: (C.k ?? 2) + i * 4, shape: S.frame === 'circle' ? 'arch' : S.frame }));
    out.push(title(T, S, `choice${i + 1}`, n, { size: T.wide ? 40 : 48, align: 'center', x, w: aw, top: y + ah + 20 * u }));
  });
  const d = 110 * u;
  out.push(box(T, 'or-bg', { kind: 'circle', fill: T.accent, shadow: 0.3, x: W / 2 - d / 2, y: y + ah / 2 - d / 2, w: d, h: d }));
  out.push(txt(T, 'or', C.or || 'or', { ...S.script, size: 64, color: T.onAccent, align: 'center', x: W / 2 - d / 2, w: d, middle: y + ah / 2 + 4 * u }));
  return [...out, foot];
}

/**
 * Open days this week: a heading, a photo, and day tiles (open: filled; booked: outlined) that the
 * inspector's "Open for booking" switch turns on and off (roles day-bg<n>, day<n>, date<n>).
 */
export function booking(T, S, C) {
  const { W, u, m } = T;
  const days = C.days || ['Mon', 'Tue', 'Wed', 'Thu', 'Fri', 'Sat', 'Sun'];
  const open = C.open || [1, 0, 1, 1, 0, 1, 0];
  let ph;
  let x;
  let w;
  const center = !T.wide;
  if (T.wide) {
    const sp = split(T, 0.34, { side: 'left' });
    ph = photo(T, S, 'photo', sp.photo, { k: C.k, shape: 'rect' });
    x = sp.x;
    w = sp.w;
  } else {
    x = m;
    w = W - 2 * m;
  }
  const hd = duo(T, S, C.head, { x, w, cx: x + w / 2, align: center ? 'center' : 'left', size: T.wide ? 70 : 90, size2: T.wide ? 100 : 128 });
  const note = txt(T, 'body', C.note, { ...S.label, size: 20, color: T.muted, align: center ? 'center' : 'left', x, w });
  const cta = button(T, S, 'cta', C.cta, center ? { cx: W / 2 } : { x });
  const tw = (w - 6 * 12 * u) / 7;
  const th = Math.min(tw * 1.35, 170 * u);
  const tiles = { h: th };
  if (T.wide) stack([hd.blk, note, tiles, cta], { middle: (T.top + T.bottom) / 2, gaps: [30 * u, 26 * u, 44 * u] });
  else {
    hd.blk.y = T.top;
    const topB = hd.els[0].y + hd.els[0].h;
    const low = stack([note, tiles, cta], { bottom: T.bottom, gaps: [24 * u, 50 * u] });
    const y = topB + 44 * u;
    ph = photo(T, S, 'photo', { x: m, y, w: W - 2 * m, h: low.top - 50 * u - y }, { k: C.k, shape: 'rect' });
  }
  const out = [];
  days.forEach((dn, i) => {
    const r = { x: x + i * (tw + 12 * u), y: tiles.y, w: tw, h: th };
    const on = open[i];
    out.push(box(T, `day-bg${i + 1}`, on ? { fill: T.accent, radius: 22, ...r } : { fill: 'none', stroke: 2, strokeColor: T.ink, radius: 22, opacity: 0.4, ...r }));
    const col = on ? T.onAccent : T.ink;
    const a = txt(T, `day${i + 1}`, dn, { ...S.label, size: 18, spacing: 0.1, color: col, align: 'center', x: r.x, w: r.w, opacity: on ? 1 : 0.55 });
    const b = txt(T, `date${i + 1}`, String((C.from || 12) + i), { ...S.display, size: Math.min(46, (tw / u) * 0.42), color: col, align: 'center', x: r.x, w: r.w, opacity: on ? 1 : 0.55 });
    stack([a, b], { middle: r.y + r.h / 2, gaps: [8 * u] });
    if (on) a.auto = b.auto = 'onAccent';
    out.push(a, b);
  });
  return [ph, ...hd.els, note, ...out, cta];
}

// ---------------------------------------------------------------- carousels


/**
 * A how-to or tips carousel: a cover over a full photo, a page per point (photo, number, title,
 * words) and a save-it end page. C: { label, cover(n) → title, points: [[title, text]], end }.
 */
export function tipsCarousel(S, C) {
  return {
    cover(T) {
      const { W, H, u, m } = T;
      const w = T.wide ? W * 0.5 - m : W - 2 * m;
      const lab = label(T, S, 'label', C.label, { w });
      const ti = title(T, S, 'title', C.cover(Math.max(1, T.tokens.pages - 2)), { size: T.wide ? 88 : T.square ? 96 : 120, lh: 0.98, w });
      const sw = swipe(T);
      let r;
      if (T.wide) {
        r = { x: W * 0.54, y: T.top, w: W * 0.46 - m, h: T.bottom - T.top };
        stack([lab, ti], { middle: (T.top + T.bottom) / 2, gaps: [22 * u] });
      } else {
        stack([lab, ti], { bottom: sw[0].y - 50 * u, gaps: [22 * u] });
        r = { x: m, y: T.top, w: W - 2 * m, h: Math.max(H * 0.2, lab.y - 44 * u - T.top) };
      }
      const ph = photo(T, S, 'photo', r, { k: C.k ?? 1, shape: S.frame === 'circle' ? 'rect' : S.frame });
      return [ph, lab, ti, ...sw];
    },
    content(T, k) {
      const { W, u, m } = T;
      const [head, text] = C.points[(k - 1) % C.points.length];
      const lab = label(T, S, 'label', `${C.step || 'Step'} ${String(k).padStart(2, '0')}`);
      const ti = title(T, S, 'title', head, { size: T.wide ? 72 : T.tall ? 110 : 90 });
      const bd = body(T, S, 'body', text, { size: T.wide ? 26 : T.tall ? 38 : 32 });
      if (T.tall || T.portrait) {
        const ph = photo(T, S, 'photo', { x: m, y: T.top, w: W - 2 * m, h: (T.bottom - T.top) * (T.tall ? 0.56 : 0.46) }, { k: (C.k ?? 1) + k, shape: S.frame === 'circle' ? 'rect' : S.frame });
        stack([lab, ti, bd], { top: ph.y + ph.h + 50 * u, gaps: [18 * u, 22 * u] });
        return [counter(T), ph, lab, ti, bd];
      }
      const sp = split(T, T.wide ? 0.34 : 0.42, { side: 'left' });
      const ph = photo(T, S, 'photo', sp.photo, { k: (C.k ?? 1) + k, shape: S.frame === 'circle' ? 'rect' : S.frame });
      place(T, [lab, ti, bd], sp.x, sp.w);
      stack([lab, ti, bd], { middle: (T.top + T.bottom) / 2, gaps: [18 * u, 22 * u] });
      return [counter(T), ph, lab, ti, bd];
    },
    end(T) {
      const { W, u } = T;
      const ti = title(T, S, 'title', C.end || 'Save this for later', { ...S.italic, size: T.wide ? 88 : 104, align: 'center', x: W * 0.12, w: W * 0.76 });
      const hd = handleLine(T, { ...S.label, size: 24, align: 'center', color: T.muted });
      const row = { h: 60 * u };
      stack([ti, hd, row], { middle: (T.top + T.bottom) / 2, gaps: [30 * u, 60 * u] });
      const icons = ['heart', 'bookmark', 'send'].map((g, i) => ico(T, `act${i + 1}`, g, { size: 56, color: T.accent, cx: W / 2 + (i - 1) * 110 * u, cy: row.y + row.h / 2 }));
      return [ti, hd, ...icons];
    },
  };
}

/**
 * A showcase carousel: a cover, a page per thing (a dish, a home, an outfit, a place) with a big
 * photo and a card with its name, a line and a price, and an end page with a button.
 * C: { label, title, items: [[name, line, price]], end, cta }.
 */
export function showcaseCarousel(S, C) {
  return {
    cover(T) {
      const { W, u, m } = T;
      const lab = label(T, S, 'label', C.label, { align: T.wide ? 'left' : 'center' });
      const ti = title(T, S, 'title', C.title, { size: T.wide ? 96 : 120, align: T.wide ? 'left' : 'center', lh: 0.98 });
      if (T.wide) {
        const sp = split(T, 0.4);
        place(T, [lab, ti], sp.x, sp.w);
        stack([lab, ti], { middle: T.H / 2, gaps: [20 * u] });
        return [photo(T, S, 'photo', sp.photo, { k: C.k ?? 0 }), lab, ti, ...swipe(T)];
      }
      stack([lab, ti], { top: T.top, gaps: [18 * u] });
      const y = ti.y + ti.h + 50 * u;
      const hh = T.bottom - 90 * u - y;
      const pw = S.frame === 'rect' ? W - 2 * m : Math.min(W - 2 * m, hh * 0.8);
      return [lab, ti, photo(T, S, 'photo', { x: (W - pw) / 2, y, w: pw, h: hh }, { k: C.k ?? 0 }), ...swipe(T)];
    },
    content(T, k) {
      const { W, H, u, m } = T;
      const [name, line, price] = C.items[(k - 1) % C.items.length];
      // The photo with the background around it, and a card over its foot (wide: beside it).
      const cw = T.wide ? W * 0.44 : W - 2 * m - 60 * u;
      const p = 44 * u;
      const cx = T.wide ? W - m - cw : m + 30 * u;
      const x = cx + p;
      const w = cw - 2 * p;
      const nm = title(T, S, 'title', name, { size: T.wide ? 58 : 72, color: S.cardInk, x, w });
      const ln = txt(T, 'body', line, { ...S.text, size: T.wide ? 24 : 28, color: S.cardMuted, x, w });
      const pr = price ? txt(T, 'price', price, { ...S.label, size: 26, color: T.accent === '#ffffff' ? S.cardInk : T.accent, x, w }) : null;
      const els = [nm, ln, ...(pr ? [pr] : [])];
      const ch = els.reduce((s, e) => s + e.h, 0) + (els.length - 1) * 12 * u + 2 * p;
      const top = T.top + 70 * u;
      const r = T.wide ? { x: m, y: top, w: W * 0.62 - m, h: T.bottom - top } : { x: m, y: top, w: W - 2 * m, h: T.bottom - ch * 0.55 - top };
      const ph = pic(T, 'photo', { ...r, radius: S.radius, k: (C.k ?? 0) + k * 2 });
      const card = box(T, 'card', { fill: S.card, radius: 30, shadow: 0.4, x: cx, y: T.wide ? (T.top + T.bottom - ch) / 2 + 40 * u : T.bottom - ch, w: cw, h: ch, opacity: 0.97 });
      stack(els, { top: card.y + p, gaps: [12 * u, 16 * u] });
      return [ph, counter(T), card, ...els];
    },
    end(T) {
      const { W, u } = T;
      const ti = title(T, S, 'title', C.end, { size: T.wide ? 96 : 112, align: 'center', x: W * 0.1, w: W * 0.8 });
      const bd = body(T, S, 'body', C.endBody || 'Tap the link in our bio.', { size: T.wide ? 30 : 36, align: 'center', x: W * 0.12, w: W * 0.76 });
      const cta = button(T, S, 'cta', C.cta || 'Link in bio', { cx: W / 2 });
      stack([ti, bd, cta], { middle: (T.top + T.bottom) / 2, gaps: [24 * u, 50 * u] });
      return [ti, bd, cta, handleLine(T, { ...S.label, size: 22, align: 'center', color: T.muted, bottom: T.bottom })];
    },
  };
}

// ---------------------------------------------------------------- making a kit

/**
 * A kit's templates from a list of [id, name, tag, blueprint, copy, { bgs, pro }], sharing the
 * kit's style, fonts, samples, accent and backgrounds.
 */
export function makeKit(kit, S, singles, carousels = []) {
  const base = { niche: kit.id, cat: 'niche', fonts: kit.fonts, samples: kit.samples, accent: kit.accent };
  // Each template starts on its own one of the kit's backgrounds (the next ones are suggestions).
  const turn = (i) => [0, 1, 2, 3].map((j) => kit.bgs[(i * 3 + j) % kit.bgs.length]);
  const templates = singles.map(([id, name, tag, fn, copy, o = {}], i) => ({
    ...base, id, name, tag, pro: !!o.pro, photos: o.photos, bgs: o.bgs || turn(i),
    build(T) {
      return fn(T, S, copy);
    },
  }));
  const cars = carousels.map(([id, name, tag, maker, copy, o = {}], i) => ({ ...base, id, name, tag, count: o.count || 6, pro: !!o.pro, bgs: o.bgs || turn(i + 1), ...maker(S, copy) }));
  return { templates, carousels: cars };
}
