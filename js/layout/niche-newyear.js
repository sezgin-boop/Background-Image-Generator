// Layouts: the New Year kit. The year in big light numerals over fireworks, champagne and gold satin,
// a New Year's Eve invitation, the nights left (counted from today), goals, in and out, a word for the
// year, the old year in numbers and in photos, and a business's thank-you with its holiday hours; and
// two carousels, the year month by month and the year in numbers. The years are written for whoever
// opens the template (from July on, the year coming), so the kit is right again next winter.

import { txt, pic, box, ico, stack } from './tpl-kit.js';
import { kitStyle, makeKit, fillSize, hair, label, button } from './niche-kit.js';
import { newYearOf } from './doc.js';

const NEW = String(newYearOf());
const OLD = String(newYearOf() - 1);

export const NEWYEAR_KIT = {
  id: 'newyear', name: 'New Year', icon: 'sparkles',
  blurb: `Happy New Year ${NEW} posts and stories, party invites, goals, and your ${OLD} as a recap carousel, over moving fireworks.`,
  tags: [{ id: 'all', label: 'All' }, { id: 'wishes', label: 'Wishes' }, { id: 'party', label: 'Party & countdown' }, { id: 'recap', label: `My ${OLD}` }, { id: 'plans', label: `Plans for ${NEW}` }, { id: 'business', label: 'For business' }],
  bgs: ['ny-golden-willows', 'ny-champagne-rise', 'ny-black-tie', 'ny-rose-peonies', 'ny-first-light', 'ny-sparkler-trails', 'true-black', 'cloud-dancer'],
  fonts: [['instrument', 400], ['instrument', 400, true], ['inter', 400], ['inter', 500], ['inter', 600]],
  samples: ['sunset-glow', 'champagne-drape', 'city-dusk', 'ocean-calm', 'misty-mountains', 'garden-wash', 'blue-sky', 'olive-grove'],
  accent: { light: '#8c5a1c', dark: '#ffd890' },
  start: { single: 'ny-big-year', wide: 'ny-big-year', carousel: 'nyc-months', bg: 'ny-golden-willows' },
};

const S = kitStyle({
  display: { font: 'instrument', weight: 400, lh: 0.98, spacing: -0.025 },
  italic: { font: 'instrument', weight: 400, italic: true, lh: 1.0, spacing: -0.015 },
  label: { font: 'inter', weight: 600, size: 22, upper: true, spacing: 0.26 },
  text: { font: 'inter', weight: 400, size: 30, lh: 1.45 },
  strong: { font: 'inter', weight: 600 },
  num: { font: 'instrument', weight: 400, lh: 0.78, spacing: -0.045 },
  frame: 'rect', radius: 18, titleScale: 1,
});

const WHITE = '#ffffff';
/** Words over fireworks stay light, whatever bursts behind them; on a light background, the page's ink. */
const light = (T) => (T.dark ? '#fff7e8' : T.ink);
/** A light shade over the fireworks, so the words in front of them read. */
const veil = (T, k = 0.26) => (T.dark ? [box(T, 'shade', { x: 0, y: 0, w: T.W, h: T.H, fill: '#04030a', fill2: '#04030a', alpha1: k, alpha2: k })] : []);
const mid = (T, k = 0) => (T.top + T.bottom) / 2 + k * T.u;
const full = (T) => ({ x: T.m, w: T.W - 2 * T.m });
/** The year in huge numerals: on one line, or on a tall page as two pairs. Returns { els, blk }. */
function numerals(T, year, share, o = {}) {
  const { W, u } = T;
  const pairs = (T.tall || T.portrait) && !o.oneLine;
  const lines = pairs ? [year.slice(0, 2), year.slice(2)] : [year];
  const w = Math.min(W - 2 * T.m, W * share);
  const size = Math.min(...lines.map((l) => fillSize(T, S.num, l, w, { max: 900 })), o.max || 900, ((T.bottom - T.top) * (o.room || 0.66)) / (lines.length * 0.78 * u));
  const els = lines.map((l, i) => txt(T, i ? 'title2' : 'title', l, { ...S.num, size, color: o.color || light(T), align: 'center', glow: T.dark ? 0.35 : 0, glowColor: '#ffcf8a', x: 0, w: W, opacity: o.opacity ?? 1 }));
  const blk = { h: els.reduce((a, e) => a + e.h, 0), set y(v) { let y = v; els.forEach((e) => { e.y = y; e.anchor = 'top'; y += e.h; }); }, get y() { return els[0].y; } };
  return { els, blk };
}
/** A photo over the whole page, shaded so white words read on it. */
function bleed(T, k, top = 0.25, bottom = 0.6) {
  const { W, H } = T;
  return [pic(T, 'photo', { x: 0, y: 0, w: W, h: H, k }), box(T, 'shade', { x: 0, y: 0, w: W, h: H, fill: '#000000', fill2: '#000000', alpha1: top, alpha2: bottom })];
}

// ---------------------------------------------------------------- wishes

/** The year, as big as the page allows, over the fireworks. C: { label, note } */
export function bigYear(T, S, C) {
  const { u } = T;
  const top = label(T, S, 'label', C.label, { color: light(T), align: 'center', ...full(T), top: T.top });
  const { els, blk } = numerals(T, C.year, T.tall ? 0.86 : T.portrait ? 0.68 : T.square ? 0.84 : 0.66);
  const note = txt(T, 'body', C.note, { ...S.italic, size: T.wide ? 44 : 54, color: light(T), align: 'center', ...full(T) });
  note.y = T.bottom - note.h;
  blk.y = (top.y + top.h + note.y) / 2 - blk.h / 2 - 6 * u;
  return [...veil(T), top, ...els, note];
}

/** Your photo under a wish. C: { a, b, note, k } */
export function photoWish(T, S, C) {
  const { u } = T;
  const els = bleed(T, C.k ?? 0, 0.12, 0.72);
  const w = T.wide ? T.W * 0.6 : T.W - 2 * T.m;
  const a = txt(T, 'title', C.a, { ...S.display, size: Math.min(T.wide ? 130 : 190, fillSize(T, S.display, C.a.split('\n').sort((p, q) => q.length - p.length)[0], w)), lh: 0.9, color: WHITE, x: T.m, w });
  const b = txt(T, 'body', C.note, { ...S.text, size: 28, color: WHITE, opacity: 0.88, x: T.m, w: Math.min(w, 760 * u) });
  const hd = txt(T, 'handle', '{handle}', { ...S.label, size: 20, color: WHITE, x: T.m, w });
  stack([a, b, hd], { bottom: T.bottom, gaps: [26 * u, 34 * u] });
  return [...els, a, b, hd];
}

/** Goodbye to the old year (its numerals struck through), hello to the new one. */
export function goodbye(T, S, C) {
  const { W, u } = T;
  const w = Math.min(W - 2 * T.m, W * (T.wide ? 0.44 : 0.84));
  const s = { ...S.num, lh: 0.86 };
  const size = Math.min(fillSize(T, s, OLD, w, { max: 700 }), ((T.bottom - T.top) * 0.3) / (0.86 * u));
  const it = { ...S.italic, size: T.wide ? 46 : 62, color: light(T), align: 'center', x: 0, w: W };
  const a = txt(T, 'label', C.a, it);
  const y1 = txt(T, 'title2', C.from, { ...s, size, color: light(T), opacity: T.dark ? 0.55 : 0.34, align: 'center', x: 0, w: W });
  const b = txt(T, 'label2', C.b, it);
  const y2 = txt(T, 'title', C.to, { ...s, size, color: light(T), glow: T.dark ? 0.35 : 0, glowColor: '#ffcf8a', align: 'center', x: 0, w: W });
  stack([a, y1, b, y2], { middle: mid(T), gaps: [4 * u, 34 * u, 4 * u] });
  const probe = txt(T, 'probe', C.from, { ...s, size, hug: true, x: 0 });
  const strike = box(T, 'strike', { fill: light(T), x: (W - probe.w) / 2 - 14 * u, y: y1.y + y1.h * 0.52, w: probe.w + 28 * u, h: Math.max(3, 7 * u), radius: 4, rot: -4 });
  return [...veil(T, 0.4), a, y1, strike, b, y2];
}

// ---------------------------------------------------------------- party and countdown

/** A New Year's Eve invitation. C: { label, title, date, rows: [[time, what]], place, cta } */
export function invite(T, S, C) {
  const { W, u, m } = T;
  const wide = T.wide;
  const x = wide ? W * 0.52 : m;
  const w = wide ? W * 0.48 - m : W - 2 * m;
  const lab = label(T, S, 'label', C.label, { color: T.accent, align: wide ? 'left' : 'center', x: m, w: wide ? W * 0.42 : W - 2 * m });
  const tw = wide ? W * 0.42 : W - 2 * m;
  const longest = C.title.split('\n').sort((p, q) => q.length - p.length)[0];
  const ti = txt(T, 'title', C.title, { ...S.display, size: Math.min(wide ? 150 : T.tall ? 230 : 190, fillSize(T, S.display, longest, tw)), lh: 0.86, color: T.ink, align: wide ? 'left' : 'center', x: m, w: tw });
  const date = txt(T, 'date', C.date, { ...S.italic, size: T.tall ? 60 : 48, color: T.ink, align: wide ? 'left' : 'center', x: m, w: tw });
  const els = [lab, ti, date];
  const lineH = (T.tall ? 92 : T.square ? 66 : 76) * u;
  const rows = C.rows.map(([t, what], i) => {
    const a = txt(T, `time${i + 1}`, t, { ...S.strong, size: 27, color: T.ink, hug: true, x });
    const b = txt(T, `what${i + 1}`, what, { ...S.text, size: 27, color: T.ink, align: 'right', x: x + w * 0.3, w: w * 0.7 });
    const l = hair(T, `line${i + 1}`, x, 0, w, { opacity: 0.35 });
    return { h: lineH, els: [a, b, l], set y(v) { l.y = v; a.y = v + (lineH - a.h) / 2; b.y = v + (lineH - b.h) / 2; } };
  });
  const btn = button(T, S, 'cta', C.cta, wide ? { x: m } : { cx: W / 2 });
  const list = { h: rows.length * lineH, set y(v) { rows.forEach((r, i) => { r.y = v + i * lineH; }); } };
  if (wide) {
    stack([lab, ti, date, btn], { middle: mid(T), gaps: [22 * u, 20 * u, 40 * u] });
    list.y = mid(T) - list.h / 2;
  } else stack([lab, ti, date, list, btn], { middle: mid(T), gaps: [26 * u, 22 * u, (T.tall ? 70 : T.square ? 26 : 44) * u, (T.tall ? 60 : T.square ? 24 : 40) * u] });
  return [...els, ...rows.flatMap((r) => r.els), btn];
}

/** The nights left, counted from the day it's looked at. C: { small, note } */
export function daysLeft(T, S, C) {
  const { W, u } = T;
  const size = Math.min(T.wide ? 460 : T.tall ? 860 : 620, ((T.bottom - T.top) * 0.62) / (0.78 * u));
  const n = txt(T, 'title', '{daysleft}', { ...S.num, size, color: light(T), glow: T.dark ? 0.4 : 0, glowColor: '#ffcf8a', align: 'center', x: 0, w: W });
  const small = txt(T, 'label', C.small, { ...S.italic, size: T.wide ? 60 : 76, color: light(T), align: 'center', ...full(T) });
  const note = txt(T, 'body', C.note, { ...S.text, size: 28, color: light(T), opacity: 0.9, align: 'center', ...full(T) });
  stack([n, small, note], { middle: mid(T), gaps: [(T.tall ? 54 : 34) * u, 18 * u] });
  return [...veil(T, 0.44), n, small, note];
}

// ---------------------------------------------------------------- plans

/** Goals with a box to tick each. C: { title, sub, items } */
export function goals(T, S, C) {
  const { W, u, m } = T;
  const wide = T.wide;
  const head = label(T, S, 'label', C.sub, { color: T.ink, x: m, w: W - 2 * m });
  const tw = wide ? W * 0.36 : W - 2 * m;
  const ti = txt(T, 'title', C.title, { ...S.display, size: wide ? 120 : T.tall ? 200 : 160, lh: 0.88, color: T.ink, x: m, w: tw });
  const x = wide ? W * 0.46 : m;
  const w = wide ? W * 0.54 - m : W - 2 * m;
  const room = wide ? T.bottom - T.top : T.bottom - T.top - head.h - ti.h - 80 * u;
  const lineH = Math.min((T.tall ? 128 : 100) * u, room / C.items.length);
  const rows = C.items.map((t, i) => {
    const r = Math.min(40 * u, lineH * 0.42);
    const tick = box(T, `box${i + 1}`, { fill: 'none', stroke: 3, strokeColor: T.ink, radius: 9, x, w: r, h: r });
    const b = txt(T, `item${i + 1}`, t, { ...S.text, size: T.tall ? 40 : 34, lh: 1.2, color: T.ink, x: x + r + 26 * u, w: w - r - 26 * u });
    const l = hair(T, `line${i + 1}`, x, 0, w, { opacity: 0.28 });
    return { els: [tick, b, l], set y(v) { l.y = v; tick.y = v + (lineH - r) / 2; b.y = v + (lineH - b.h) / 2; } };
  });
  const list = { h: rows.length * lineH, set y(v) { rows.forEach((r, i) => { r.y = v + i * lineH; }); } };
  if (wide) {
    stack([head, ti], { middle: mid(T), gaps: [20 * u] });
    list.y = mid(T) - list.h / 2;
  } else stack([head, ti, list], { middle: mid(T), gaps: [20 * u, 60 * u] });
  return [head, ti, ...rows.flatMap((r) => r.els)];
}

/** What's in and what's out this year, side by side. C: { title, ins, outs } */
export function inOut(T, S, C) {
  const { W, u, m } = T;
  const gap = 56 * u;
  const cw = (W - 2 * m - gap) / 2;
  const top = label(T, S, 'label', C.title, { color: T.ink, align: 'center', ...full(T), top: T.top });
  const h1 = Math.min(T.wide ? 170 : T.tall ? 270 : 220, fillSize(T, S.display, 'out', cw * 0.92));
  const col = (word, list, x, key, dim) => {
    const hd = txt(T, key === 'in' ? 'title' : 'title2', word, { ...(dim ? S.italic : S.display), size: h1, lh: 0.9, color: T.ink, opacity: dim ? 0.55 : 1, x, w: cw });
    const items = list.map((t, i) => txt(T, `${key}${i + 1}`, t, { ...S.text, size: T.wide ? 27 : T.tall ? 38 : 31, lh: 1.24, color: T.ink, opacity: dim ? 0.62 : 1, x, w: cw }));
    return [hd, ...items];
  };
  const a = col('in', C.ins, m, 'in', false);
  const b = col('out', C.outs, m + cw + gap, 'out', true);
  const n = Math.max(a.length, b.length);
  const heights = Array.from({ length: n }, (_, i) => Math.max(a[i]?.h || 0, b[i]?.h || 0));
  const g = (T.tall ? 30 : T.wide ? 14 : 19) * u;
  const total = heights.reduce((s, h, i) => s + h + (i ? (i === 1 ? g * 1.8 : g) : 0), 0);
  let y = Math.max(top.y + top.h + 30 * u, (top.y + top.h + T.bottom) / 2 - total / 2);
  const y0 = y;
  for (let i = 0; i < n; i++) {
    if (i) y += i === 1 ? g * 1.8 : g;
    if (a[i]) a[i].y = y;
    if (b[i]) b[i].y = y;
    y += heights[i];
  }
  const rule = box(T, 'rule', { fill: T.ink, opacity: 0.25, x: W / 2 - u, y: y0, w: Math.max(2, 2 * u), h: total });
  return [top, ...a, ...b, rule];
}

/** One word to live by. C: { small, word, note } */
export function oneWord(T, S, C) {
  const { W, u } = T;
  const w = W - 2 * T.m;
  const small = label(T, S, 'label', C.small, { color: T.ink, align: 'center', ...full(T) });
  const word = txt(T, 'title', C.word, { ...S.italic, size: Math.min(T.wide ? 380 : 560, fillSize(T, S.italic, C.word, w * (T.wide ? 0.72 : 0.96))), lh: 0.92, color: T.ink, align: 'center', glow: T.dark ? 0.3 : 0, glowColor: '#ffcf8a', ...full(T) });
  const note = txt(T, 'body', C.note, { ...S.text, size: 30, color: T.ink, opacity: 0.8, align: 'center', x: W * 0.16, w: W * 0.68 });
  stack([small, word, note], { middle: mid(T), gaps: [30 * u, 74 * u] });
  return [small, word, note];
}

// ---------------------------------------------------------------- the old year

/** The year in numbers, in a grid. C: { title, items: [[number, words]] } */
export function numbers(T, S, C) {
  const { W, u, m } = T;
  const cols = T.wide ? 3 : 2;
  const rows = Math.ceil(C.items.length / cols);
  const ti = txt(T, 'title', C.title, { ...S.display, size: T.wide ? 92 : T.tall ? 150 : 124, lh: 0.92, color: T.ink, x: m, w: W - 2 * m, top: T.top });
  const hd = txt(T, 'handle', '{handle}', { ...S.label, size: 20, color: T.ink, opacity: 0.75, x: m, w: W - 2 * m, bottom: T.bottom });
  const gap = 34 * u;
  const cw = (W - 2 * m - gap * (cols - 1)) / cols;
  const y0 = ti.y + ti.h + (T.tall ? 80 : 40) * u;
  const ch = Math.min((hd.y - 24 * u - y0) / rows, 330 * u);
  const els = C.items.flatMap(([n, words], i) => {
    const x = m + (i % cols) * (cw + gap);
    const y = y0 + Math.floor(i / cols) * ch;
    const l = hair(T, `line${i + 1}`, x, y, cw, { opacity: 0.4 });
    const a = txt(T, `num${i + 1}`, n, { ...S.num, lh: 0.95, size: Math.min(T.wide ? 120 : T.tall ? 190 : 150, (ch / u) * 0.6), color: T.dark && !T.mapFont ? '#ffd890' : T.accent, x, w: cw });
    const b = txt(T, `words${i + 1}`, words, { ...S.text, size: T.tall ? 30 : 25, lh: 1.25, color: T.ink, x, w: cw });
    stack([a, b], { top: y + 16 * u, gaps: [2 * u] });
    return [l, a, b];
  });
  return [ti, ...els, hd];
}

/** Six photos and the year between them. C: { title, note } */
export function photoGrid(T, S, C) {
  const { W, H, u } = T;
  const cols = T.wide ? 3 : 2;
  const rows = 6 / cols;
  const g = 14 * u;
  const m = T.wide ? T.m * 0.5 : T.m * 0.6;
  const band = (T.wide ? 0 : T.tall ? 0.15 : 0.17) * H;
  const top = T.tall ? T.top : m;
  const bot = T.tall ? T.bottom : H - m;
  const cw = (W - 2 * m - g * (cols - 1)) / cols;
  const ch = (bot - top - band - g * (rows - 1)) / rows;
  const pics = Array.from({ length: 6 }, (_, i) => pic(T, i ? `photo${i + 1}` : 'photo', { x: m + (i % cols) * (cw + g), y: top + band + Math.floor(i / cols) * (ch + g), w: cw, h: ch, radius: 12, k: i }));
  if (T.wide) {
    const ti = txt(T, 'title', C.title, { ...S.italic, size: 190, color: WHITE, shadow: 0.6, align: 'center', x: 0, w: W, middle: H / 2 });
    return [...pics, ti];
  }
  const ti = txt(T, 'title', C.title, { ...S.display, size: Math.min(170, (band / u) * 0.95), lh: 0.95, color: T.ink, x: m, w: W * 0.6 });
  const note = txt(T, 'body', C.note, { ...S.italic, size: 40, color: T.ink, align: 'right', x: W * 0.5, w: W * 0.5 - m });
  ti.y = top + (band - 18 * u - ti.h) / 2;
  note.y = ti.y + ti.h * 0.76 - note.h * 0.76;
  return [...pics, ti, note];
}

// ---------------------------------------------------------------- business

/** Thanks for the year, and when you're open again. C: { title, body, rows } */
export function thanks(T, S, C) {
  const { W, u, m } = T;
  const w = T.wide ? W * 0.62 : W - 2 * m;
  const x = T.wide ? (W - w) / 2 : m;
  const lab = label(T, S, 'brand', C.label, { align: 'center', x, w });
  const ti = txt(T, 'title', C.title, { ...S.display, size: T.wide ? 120 : T.tall ? 190 : 156, lh: 0.9, color: T.ink, align: 'center', x, w });
  const bd = txt(T, 'body', C.body, { ...S.text, size: 30, color: T.ink, opacity: 0.85, align: 'center', x: x + w * 0.08, w: w * 0.84 });
  const lineH = 78 * u;
  const rows = C.rows.map(([a, b], i) => {
    const p = txt(T, `when${i + 1}`, a, { ...S.strong, size: 27, color: T.ink, hug: true, x });
    const q = txt(T, `what${i + 1}`, b, { ...S.text, size: 27, color: T.ink, align: 'right', x: x + w * 0.35, w: w * 0.65 });
    const l = hair(T, `line${i + 1}`, x, 0, w, { opacity: 0.35 });
    return { els: [p, q, l], set y(v) { l.y = v; p.y = v + (lineH - p.h) / 2; q.y = v + (lineH - q.h) / 2; } };
  });
  const list = { h: rows.length * lineH, set y(v) { rows.forEach((r, i) => { r.y = v + i * lineH; }); } };
  stack([lab, ti, bd, list], { middle: mid(T), gaps: [26 * u, 30 * u, (T.wide ? 34 : 60) * u] });
  return [lab, ti, bd, ...rows.flatMap((r) => r.els)];
}

// ---------------------------------------------------------------- carousels

const pageNo = (T, color = T.ink) => txt(T, 'counter', '{page}/{pages}', { ...S.strong, size: 22, color, hug: true, right: T.right, top: T.top });

/** The year, a page a month: a cover, January to December over a photo each, and the end. */
export function monthsCarousel(S, C) {
  return {
    cover(T) {
      const { u } = T;
      const top = label(T, S, 'label', C.label, { color: T.ink, align: 'center', ...full(T), top: T.top });
      const { els, blk } = numerals(T, C.year, T.tall ? 0.8 : T.portrait ? 0.62 : 0.8);
      const sub = txt(T, 'body', C.sub, { ...S.italic, size: T.wide ? 44 : 54, color: light(T), align: 'center', ...full(T) });
      sub.y = T.bottom - sub.h;
      blk.y = (top.y + top.h + sub.y) / 2 - blk.h / 2 - 6 * u;
      return [...veil(T, 0.2), top, ...els, sub];
    },
    content(T, k) {
      const { u, m } = T;
      const [name, line] = C.months[(k - 1) % C.months.length];
      const w = T.W - 2 * m;
      const ti = txt(T, 'title', name, { ...S.display, size: Math.min(T.wide ? 170 : 250, fillSize(T, S.display, 'September', w)), lh: 0.92, color: WHITE, x: m, w });
      const bd = txt(T, 'body', line, { ...S.text, size: 30, color: WHITE, opacity: 0.9, x: m, w: Math.min(w, 760 * u) });
      stack([ti, bd], { bottom: T.bottom, gaps: [36 * u] });
      return [...bleed(T, k, 0.18, 0.62), pageNo(T, WHITE), ti, bd];
    },
    end(T) {
      const { u } = T;
      const a = txt(T, 'label', C.end, { ...S.italic, size: T.wide ? 60 : 76, color: T.ink, align: 'center', ...full(T) });
      const { els, blk } = numerals(T, C.next, T.tall ? 0.7 : 0.62, { oneLine: true });
      const hd = txt(T, 'handle', '{handle}', { ...S.label, color: T.ink, align: 'center', ...full(T) });
      stack([a, blk, hd], { middle: mid(T), gaps: [22 * u, 46 * u] });
      return [a, ...els, hd];
    },
  };
}

/** The year in numbers, one to a page. C: { label, title, items: [[number, title, line]], end } */
export function wrappedCarousel(S, C) {
  return {
    cover(T) {
      const { u } = T;
      const lab = label(T, S, 'label', C.label, { color: T.ink, x: T.m, w: T.W - 2 * T.m, top: T.top });
      const w = T.wide ? T.W * 0.7 : T.W - 2 * T.m;
      const ti = txt(T, 'title', C.title, { ...S.display, size: T.wide ? 210 : T.tall ? 330 : 280, lh: 0.84, color: T.ink, x: T.m, w });
      const sw = txt(T, 'swipe', 'Swipe', { ...S.strong, size: 28, color: T.ink, hug: true, x: T.m, bottom: T.bottom });
      const ar = ico(T, 'swipe-arrow', 'arrowRight', { size: 42, color: T.ink, x: sw.x + sw.w + 14 * u, cy: sw.y + sw.h / 2 });
      ti.y = (lab.y + lab.h + sw.y) / 2 - ti.h / 2;
      return [lab, ti, sw, ar];
    },
    content(T, k) {
      const { W, u, m } = T;
      const [n, title, line] = C.items[(k - 1) % C.items.length];
      const w = W - 2 * m;
      const num = txt(T, 'num', n, { ...S.num, lh: 0.86, size: Math.min(fillSize(T, S.num, n, w, { max: T.tall ? 860 : 700 }), ((T.bottom - T.top) * 0.5) / (0.86 * u)), color: T.ink, glow: T.dark ? 0.3 : 0, glowColor: '#ffcf8a', x: m, w });
      const ti = txt(T, 'title', title, { ...S.italic, size: T.wide ? 66 : 84, color: T.ink, x: m, w });
      const bd = txt(T, 'body', line, { ...S.text, size: 30, color: T.ink, opacity: 0.82, x: m, w: Math.min(w, 740 * u) });
      stack([num, ti, bd], { bottom: T.bottom, gaps: [30 * u, 16 * u] });
      return [pageNo(T), num, ti, bd];
    },
    end(T) {
      const { u } = T;
      const w = T.wide ? T.W * 0.7 : T.W - 2 * T.m;
      const ti = txt(T, 'title', C.end, { ...S.display, size: T.wide ? 170 : 230, lh: 0.88, color: T.ink, x: T.m, w });
      const hd = txt(T, 'handle', '{handle}', { ...S.label, color: T.ink, x: T.m, w });
      stack([ti, hd], { middle: mid(T), gaps: [44 * u] });
      return [ti, hd];
    },
  };
}

const kit = makeKit(NEWYEAR_KIT, S, [
  ['ny-big-year', `Hello ${NEW}`, 'wishes', bigYear, { label: 'Happy New Year', year: NEW, note: 'Here’s to all of it.' }, { bgs: ['ny-golden-willows', 'ny-rose-peonies', 'ny-champagne-rise', 'ny-black-tie'] }],
  ['ny-goodbye', `Goodbye ${OLD}`, 'wishes', goodbye, { a: 'goodbye', from: OLD, b: 'hello', to: NEW }, { bgs: ['ny-rose-peonies', 'ny-first-light', 'ny-golden-willows', 'ny-black-tie'] }],
  ['ny-wish', 'Photo wish', 'wishes', photoWish, { a: 'Happy\nNew Year', note: 'Thank you for every message, every visit and every laugh. See you on the other side.', k: 0 }, { photos: 1, bgs: ['ny-black-tie', 'ny-golden-willows', 'true-black', 'ny-champagne-rise'] }],
  ['ny-last-sunset', 'The last sunset', 'recap', photoWish, { a: `The last\nsunset of ${OLD}`, note: 'And a good one, too.', k: 3 }, { photos: 1, bgs: ['ny-first-light', 'ny-black-tie', 'true-black', 'ny-golden-willows'] }],
  ['ny-invite', 'New Year’s Eve party', 'party', invite, { label: 'You’re invited', title: 'New Year’s\nEve', date: 'Thursday, December 31', rows: [['9 pm', 'Doors and first drinks'], ['11 pm', 'Dessert on the roof'], ['Midnight', 'Fireworks'], ['Where', '14 Harbour Street, top floor']], cta: 'RSVP by Monday' }, { bgs: ['ny-black-tie', 'ny-sparkler-trails', 'ny-golden-willows', 'ny-champagne-rise'] }],
  ['ny-days-left', 'Days left', 'party', daysLeft, { small: `{days} until ${NEW}`, note: 'What are you finishing first?' }, { bgs: ['ny-golden-willows', 'ny-sparkler-trails', 'ny-rose-peonies', 'ny-first-light'] }],
  ['ny-goals', `${NEW} goals`, 'plans', goals, { sub: 'Written down, so it counts', title: `${NEW} goals`, items: ['Read twelve books', 'Learn to swim properly', 'Cook one new thing a week', 'Call home on Sundays', 'Two weeks somewhere warm'] }, { bgs: ['ny-first-light', 'cloud-dancer', 'ny-champagne-rise', 'true-black'] }],
  ['ny-in-out', 'In & out', 'plans', inOut, { title: `In and out for ${NEW}`, ins: ['Printed photos', 'Dinner at home', 'Leaving on time', 'Long walks', 'Asking twice', 'One good coat'], outs: ['Doomscrolling', 'Maybe', 'Fast replies', 'Saving it for best', 'Overpacking', 'Five streaming plans'] }, { bgs: ['cloud-dancer', 'ny-first-light', 'ny-black-tie', 'true-black'] }],
  ['ny-word', 'Word of the year', 'plans', oneWord, { small: `My word for ${NEW}`, word: 'slowly', note: 'Fewer plans, better ones, and time to enjoy them.' }, { bgs: ['ny-champagne-rise', 'ny-first-light', 'ny-black-tie', 'ny-golden-willows'] }],
  ['ny-numbers', `${OLD} in numbers`, 'recap', numbers, { title: `${OLD}, in numbers`, items: [['9', 'cities visited'], ['31', 'books, four of them finished'], ['412', 'coffees'], ['2,840', 'photos of the same dog'], ['1', 'new home'], ['0', 'regrets']] }, { bgs: ['true-black', 'ny-black-tie', 'cloud-dancer', 'ny-first-light'] }],
  ['ny-photo-grid', `My ${OLD}`, 'recap', photoGrid, { title: OLD, note: 'the good parts' }, { photos: 6, bgs: ['cloud-dancer', 'ny-black-tie', 'ny-champagne-rise', 'true-black'] }],
  ['ny-thanks', 'Thank you & hours', 'business', thanks, { label: 'Marlow & Co.', title: `Thank you\nfor ${OLD}`, body: 'We’re closing the doors for a few days to rest, and we can’t wait to see you again.', rows: [['Dec 31', 'Open until 2 pm'], ['Jan 1 to 3', 'Closed'], ['Jan 4', 'Back as usual']] }, { bgs: ['ny-champagne-rise', 'ny-first-light', 'ny-black-tie', 'cloud-dancer'] }],
], [
  ['nyc-months', `My ${OLD}, month by month`, 'recap', monthsCarousel, {
    label: 'A year in photos', year: OLD, sub: 'twelve months, twelve photos', end: 'see you in', next: NEW,
    months: [['January', 'Snow, soup and a new notebook.'], ['February', 'The week we barely left the kitchen.'], ['March', 'First coffee outside.'], ['April', 'Rain, and then all the blossom at once.'], ['May', 'Three weddings and one good suit.'], ['June', 'Light until ten.'], ['July', 'Salt in everything.'], ['August', 'Did very little. Perfectly.'], ['September', 'Back to it, with a tan.'], ['October', 'Boots, soup again, long walks.'], ['November', 'Early dark, good films.'], ['December', 'Everyone around one table.']],
  }, { count: 14, bgs: ['ny-black-tie', 'ny-golden-willows', 'true-black', 'ny-champagne-rise'] }],
  ['nyc-wrapped', `${OLD}, wrapped`, 'recap', wrappedCarousel, {
    label: '{handle}', title: `My ${OLD},\nwrapped`, end: `Thank you.\nOn to ${NEW}.`,
    items: [['9', 'cities', 'Two of them by accident, both worth it.'], ['31', 'books started', 'And four finished. It still counts.'], ['412', 'coffees', 'Most of them with someone I like.'], ['86', 'early mornings', 'The sunrise was there every time.'], ['1', 'big leap', 'I said yes before I felt ready.']],
  }, { count: 7, bgs: ['ny-rose-peonies', 'ny-golden-willows', 'ny-first-light', 'true-black'] }],
]);

export const NEWYEAR_TEMPLATES = kit.templates;
export const NEWYEAR_CAROUSELS = kit.carousels;
