// Layouts: the Fitness & coaching kit, for gyms, trainers, yoga and pilates studios.

import { kitStyle, makeKit, hero, beforeAfter, offer, review, tip, list, meet, event, schedule, facts, announce, steps, tipsCarousel, title, label, body, button, fillSize, echo, chip, scrim } from './niche-kit.js';
import { txt, pic, box, ico, stack, handleLine, counter, swipe } from './tpl-kit.js';
import { polyPic } from './collages.js';

export const FITNESS = {
  id: 'fitness', name: 'Fitness & coaching', icon: 'target',
  blurb: 'For gyms, personal trainers, yoga and pilates studios and run clubs.',
  tags: [{ id: 'all', label: 'All' }, { id: 'workouts', label: 'Workouts' }, { id: 'classes', label: 'Classes & schedule' }, { id: 'results', label: 'Results' }, { id: 'launch', label: 'Offers & challenges' }, { id: 'social', label: 'Tips & team' }],
  bgs: ['stage-lights', 'crimson-wave', 'ring-of-fire', 'red-lens', 'true-black', 'black-ribbons', 'led-waves', 'aura-crimson-veil'],
  fonts: [['anton', 400], ['barlow', 400], ['barlow', 600], ['barlow', 700], ['barlow', 700, true], ['kaushan', 400]],
  samples: ['fit-bell', 'fit-plate', 'fit-crimson', 'fit-ring', 'city-dusk', 'chrome-pill'],
  accent: { light: '#e11d48', dark: '#d4ff3a' },
  start: { single: 'ft-poster', wide: 'ft-poster', carousel: 'ftc-split', bg: 'stage-lights' },
};

const S = kitStyle({
  display: { font: 'anton', weight: 400, lh: 0.95, spacing: 0.005 },
  italic: { font: 'barlow', weight: 700, italic: true, lh: 1.1 },
  script: { font: 'kaushan', weight: 400, lh: 1.0 },
  label: { font: 'barlow', weight: 700, size: 24, upper: true, spacing: 0.2 },
  text: { font: 'barlow', weight: 400, size: 32, lh: 1.4 },
  strong: { font: 'barlow', weight: 700 },
  num: { font: 'anton', weight: 400, lh: 0.88, spacing: 0 },
  frame: 'rect', radius: 18, upper: true, titleScale: 1.05,
  card: '#f4f4f1', cardInk: '#111114', cardMuted: '#5c5c64',
});

// ---------------------------------------------------------------- the kit's own posters
// Bold and cinematic, like the gym posters people pin: huge condensed capitals that lean forward,
// words echoed in outline, dark photos with a shade, slanted labels and diagonal photo cuts.

const WHITE = '#ffffff';
const LEAN = 7;
const lines = (s) => String(s).toUpperCase().split(' ').join('\n');
const longest = (s) => String(s).toUpperCase().split(/\s+/).reduce((a, b) => (b.length > a.length ? b : a), '');
/** A film look for a photo: a little more contrast, a little less color. */
const film = (ph, o = {}) => Object.assign(ph, { contrast: 0.14, sat: -0.22, ...o });

/**
 * A photo across the top, cut on a diagonal, and under it, on the background, a leaning two-line
 * title with an outline echo, a line and a button (wide pages: the photo on the right).
 */
function poster(T, S, C) {
  const { W, H, u, m } = T;
  const wide = T.wide;
  const colW = wide ? W * 0.4 - m : W - 2 * m;
  const size = Math.min(fillSize(T, S.display, longest(C.title), colW, { slant: LEAN }), T.tall ? 300 : wide ? 170 : T.square ? 170 : 230);
  const ti = txt(T, 'title', lines(C.title), { ...S.display, size, lh: 0.86, color: T.ink, slant: LEAN, x: m, w: colW });
  const ghost = txt(T, 'echo1', lines(C.title), { ...S.display, size, lh: 0.86, color: T.accent, hollow: true, outline: 0.012, slant: LEAN, x: m + 16 * u, w: colW });
  const tag = chip(T, S, 'tag', C.tag, { x: m });
  const bd = txt(T, 'body', C.body, { ...S.text, size: wide ? 26 : 30, color: T.muted, x: m, w: Math.min(colW, 760 * u) });
  const cta = button(T, S, 'cta', C.cta, { x: m + 6 * u, slant: LEAN + 3, bgRadius: 0.08 });
  const hd = handleLine(T, { ...S.label, size: 22, color: WHITE, align: 'right', hug: true, right: T.right, top: T.top });
  let ph;
  let shadeTop;
  let brand;
  if (wide) {
    ph = film(polyPic(T, 'photo', [[W * 0.52, 0], [W, 0], [W, H], [W * 0.4, H]], { k: C.k ?? 0 }));
    shadeTop = scrim(T, 'shade-top', { x: W * 0.52, y: 0, w: W * 0.48, h: H * 0.3 }, { from: 0.45, alpha: 0 });
    brand = label(T, S, 'brand', C.brand, { size: 20, hug: true, x: m, top: T.top });
    stack([tag, ti, bd, cta], { middle: (brand.y + brand.h + T.bottom) / 2 + 10 * u, gaps: [26 * u, 24 * u, 34 * u] });
  } else {
    // The words first, from the bottom up; the photo takes what is left above them.
    stack([tag, ti, bd, cta], { bottom: T.bottom, gaps: [30 * u, 26 * u, 40 * u] });
    const d = W * 0.1;
    const a = Math.max(H * 0.22, tag.y - 40 * u - d);
    ph = film(polyPic(T, 'photo', [[0, 0], [W, 0], [W, a], [0, a + d]], { k: C.k ?? 0 }));
    shadeTop = scrim(T, 'shade-top', { x: 0, y: 0, w: W, h: Math.min(a, H * 0.22) }, { from: 0.45, alpha: 0 });
    brand = txt(T, 'brand', C.brand, { ...S.label, size: 22, color: WHITE, hug: true, x: m, top: T.top });
  }
  ghost.y = ti.y - 16 * u;
  return [ph, shadeTop, brand, hd, ghost, ti, tag, bd, cta];
}

/** Type as the picture: a word echoed in outline down the page, then a second word, solid. */
function echoPoster(T, S, C) {
  const { W, u, m } = T;
  const brand = label(T, S, 'brand', C.brand, { size: 22, hug: true, x: m, top: T.top });
  const bolt = ico(T, 'mark', 'bolt', { size: 52, color: T.accent, filled: true, x: T.right - 52 * u, cy: brand.y + brand.h / 2 });
  const colW = T.wide ? W * 0.56 : W - 2 * m;
  const n = T.square ? 2 : 3;
  const bd = txt(T, 'body', C.body, { ...S.label, size: 24, spacing: 0.16, color: T.muted, x: m, w: T.wide ? W - 3 * m - colW : colW });
  const cta = button(T, S, 'cta', C.cta, { slant: LEAN + 3, bgRadius: 0.08, x: m });
  const low = T.wide ? null : stack([bd, cta], { bottom: T.bottom, gaps: [30 * u] });
  const room = (T.wide ? T.bottom - 40 * u : low.top - 50 * u) - (brand.y + brand.h + 50 * u);
  const fits = Math.min(fillSize(T, S.display, C.word.toUpperCase(), colW, { slant: LEAN }), fillSize(T, S.display, C.word2.toUpperCase(), colW, { slant: LEAN }));
  const size = Math.min(fits, room / ((n + 1) * 0.86 * u));
  const e = echo(T, S.display, C.word.toUpperCase(), { n, x: m, w: colW, size, slant: LEAN, solidAt: n - 1 });
  const w2 = txt(T, 'title2', C.word2.toUpperCase(), { ...S.display, size, lh: 0.86, color: T.ink, slant: LEAN, x: m, w: colW });
  const blk = { h: e.blk.h + w2.h, set y(v) { e.blk.y = v; w2.y = v + e.blk.h; } };
  if (T.wide) {
    stack([blk], { middle: (brand.y + brand.h + T.bottom) / 2 + 10 * u });
    const x = m + colW + m;
    bd.x = x;
    cta.x = x;
    stack([bd, cta], { bottom: w2.y + w2.h - 10 * u, gaps: [30 * u] });
  } else stack([blk], { middle: (brand.y + brand.h + low.top) / 2 });
  return [brand, bolt, ...e.els, w2, bd, cta];
}

/** A movie poster: presents, a wide photo, a huge title under it, a tagline, the date and the billing block. */
function cinema(T, S, C) {
  const { W, H, u, m } = T;
  const wide = T.wide;
  const colW = wide ? W * 0.46 - m : W - 2 * m;
  const al = 'center';
  const presents = txt(T, 'label', C.presents, { ...S.label, size: 20, spacing: 0.42, color: T.muted, align: al, x: m, w: colW });
  const credits = txt(T, 'credits', C.credits, { ...S.label, size: wide ? 14 : 17, weight: 600, spacing: 0.16, lh: 1.5, color: T.muted, opacity: 0.8, align: al, x: wide ? m : W * 0.1, w: wide ? colW : W * 0.8 });
  const size = Math.min(fillSize(T, S.display, C.title.toUpperCase(), colW), wide ? 150 : 250);
  const ti = txt(T, 'title', C.title.toUpperCase(), { ...S.display, size, lh: 0.9, spacing: 0.01, color: T.ink, align: al, x: m, w: colW });
  const tagline = txt(T, 'tagline', C.tagline, { ...S.italic, size: wide ? 28 : 36, color: T.ink, opacity: 0.9, align: al, x: m, w: colW });
  const date = txt(T, 'date', C.date, { ...S.label, size: 22, spacing: 0.3, color: T.accent, align: al, x: m, w: colW });
  if (wide) {
    const ph = film(polyPic(T, 'photo', [[W * 0.56, 0], [W, 0], [W, H], [W * 0.46, H]], { k: C.k ?? 0 }));
    stack([presents, ti, tagline, date], { middle: (T.top + T.bottom) / 2 - 24 * u, gaps: [26 * u, 14 * u, 20 * u] });
    credits.y = T.bottom - credits.h;
    return [ph, presents, ti, tagline, date, credits];
  }
  presents.y = T.top;
  credits.y = T.bottom - credits.h;
  stack([ti, tagline, date], { bottom: credits.y - 50 * u, gaps: [14 * u, 26 * u] });
  // The photo runs from under "presents" to above the title, darker at its foot like a film still.
  const y = presents.y + presents.h + 36 * u;
  const ph = film(pic(T, 'photo', { x: 0, y, w: W, h: ti.y - 36 * u - y, k: C.k ?? 0 }));
  const fade = scrim(T, 'shade', { x: 0, y: y + ph.h * 0.55, w: W, h: ph.h * 0.45 }, { alpha: 0.6 });
  return [ph, fade, presents, ti, tagline, date, credits];
}

/** A new personal record: a photo cut on the diagonal, a giant number, its unit in outline. */
function record(T, S, C) {
  const { W, H, u, m } = T;
  let ph;
  let x = m;
  let colW = W - 2 * m;
  let top;
  if (T.wide) {
    ph = film(polyPic(T, 'photo', [[W * 0.5, 0], [W, 0], [W, H], [W * 0.38, H]], { k: C.k ?? 1 }), { sat: -0.1 });
    colW = W * 0.38 - m;
    top = T.top;
  } else {
    const a = H * (T.tall ? 0.44 : T.square ? 0.3 : 0.4);
    const d = W * 0.14;
    ph = film(polyPic(T, 'photo', [[0, 0], [W, 0], [W, a], [0, a + d]], { k: C.k ?? 1 }), { sat: -0.1 });
    top = a + d + 40 * u;
  }
  const lab = label(T, S, 'label', C.label, { size: 22, x, w: colW });
  const numSize = Math.min(fillSize(T, S.num, C.number, colW * 0.72, { slant: LEAN }), T.wide ? 260 : 330);
  const num = txt(T, 'title', C.number, { ...S.num, size: numSize, lh: 0.84, color: T.ink, slant: LEAN, hug: true, x });
  const unit = txt(T, 'title2', C.unit.toUpperCase(), { ...S.display, size: numSize * 0.42, lh: 0.9, color: T.accent, hollow: true, outline: 0.03, slant: LEAN, hug: true, x: num.x + num.w + 18 * u });
  const lift = txt(T, 'lift', C.lift.toUpperCase(), { ...S.display, size: T.wide ? 70 : 84, lh: 0.95, color: T.ink, slant: LEAN, x, w: colW });
  const who = body(T, S, 'body', C.who, { size: 28, x, w: colW });
  const badge = chip(T, S, 'badge', C.badge, { x: x + 4 * u });
  const numRow = { h: num.h, set y(v) { num.y = v; unit.y = v + num.h - unit.h - num.h * 0.1; } };
  if (T.wide) stack([lab, numRow, lift, who, badge], { middle: (T.top + T.bottom) / 2, gaps: [8 * u, 16 * u, 18 * u, 30 * u] });
  else stack([lab, numRow, lift, who, badge], { middle: (Math.max(top, T.top) + T.bottom) / 2, gaps: [4 * u, 14 * u, 16 * u, 28 * u] });
  // Short pages: everything moves up so the badge ends at the bottom margin, but not onto the photo.
  const over = Math.min(badge.y + badge.h - T.bottom, lab.y - (T.wide ? T.top : top - 20 * u));
  if (over > 0) [lab, num, unit, lift, who, badge].forEach((el) => (el.y -= over));
  return [ph, lab, num, unit, lift, who, badge];
}

/** A class drop: the class name echoed, a photo band cut across, slanted time and level labels. */
function classDrop(T, S, C) {
  const { W, H, u, m } = T;
  const brand = label(T, S, 'brand', C.brand, { size: 22, hug: true, x: m, top: T.top });
  const hd = handleLine(T, { ...S.label, size: 20, color: T.muted, align: 'right', hug: true, right: T.right, top: T.top });
  const chips = C.chips.map((c, i) => chip(T, S, `chip${i + 1}`, c, i ? { bg: WHITE, color: '#111114' } : {}));
  const cta = button(T, S, 'cta', C.cta, { slant: LEAN + 3, bgRadius: 0.08 });
  if (T.wide) {
    const ph = film(polyPic(T, 'photo', [[W * 0.6, 0], [W, 0], [W, H], [W * 0.48, H]], { k: C.k ?? 2 }));
    const colW = W * 0.46 - m;
    const e = echo(T, S.display, C.title.toUpperCase(), { n: 3, x: m, w: colW, slant: LEAN, solidAt: 2 });
    let cx = m;
    const row = { h: chips[0].h, set y(v) { chips.forEach((c) => { c.y = v; }); } };
    chips.forEach((c) => { c.x = cx; cx += c.w + 14 * u; });
    cta.x = m;
    stack([e.blk, row, cta], { middle: (brand.y + brand.h + T.bottom) / 2 + 20 * u, gaps: [34 * u, 40 * u] });
    return [ph, brand, hd, ...e.els, ...chips, cta];
  }
  // Chips in rows that fit the width.
  const rows = [];
  let cur = [];
  let cw = 0;
  for (const c of chips) {
    if (cur.length && cw + 14 * u + c.w > W - 2 * m) {
      rows.push(cur);
      cur = [];
      cw = 0;
    }
    cw += (cur.length ? 14 * u : 0) + c.w;
    cur.push(c);
  }
  rows.push(cur);
  const rowBlks = rows.map((r) => {
    let cx = m;
    r.forEach((c) => { c.x = cx; cx += c.w + 14 * u; });
    return { h: r[0].h, set y(v) { r.forEach((c) => { c.y = v; }); } };
  });
  cta.x = m;
  const low = stack([...rowBlks, cta], { bottom: T.bottom, gaps: [...rowBlks.map(() => 14 * u).slice(0, -1), 40 * u] });
  const n = T.tall ? 3 : 2;
  const avail = low.top - brand.y - brand.h;
  const bandH = avail * (T.tall ? 0.42 : 0.38);
  const room = avail - bandH - 110 * u;
  const size = Math.min(fillSize(T, S.display, C.title.toUpperCase(), W - 2 * m, { slant: LEAN }), room / (n * 0.86 * u));
  const e = echo(T, S.display, C.title.toUpperCase(), { n, x: m, w: W - 2 * m, size, slant: LEAN, solidAt: n - 1 });
  e.blk.y = brand.y + brand.h + 40 * u;
  const y1 = e.blk.y + e.blk.h + 30 * u;
  const d = W * 0.1;
  const ph = film(polyPic(T, 'photo', [[0, y1 + d], [W, y1], [W, y1 + bandH - d], [0, y1 + bandH]], { k: C.k ?? 2 }));
  return [brand, hd, ...e.els, ph, ...chips, cta];
}

/** A sale that shouts: the number, huge and leaning; OFF in outline; the offer; a code. */
function sale(T, S, C) {
  const { W, u, m } = T;
  const tag = chip(T, S, 'tag', C.tag, { x: m + 4 * u, top: T.top });
  const colW = T.wide ? W * 0.52 : W - 2 * m;
  const big = txt(T, 'title', C.big, { ...S.num, size: Math.min(fillSize(T, S.num, C.big, colW, { slant: LEAN }), T.tall ? 520 : T.wide ? 330 : 400), lh: 0.84, color: T.ink, slant: LEAN, x: m, w: colW });
  const off = txt(T, 'title2', C.unit.toUpperCase(), { ...S.display, size: Math.min(fillSize(T, S.display, C.unit.toUpperCase(), colW, { slant: LEAN }), T.tall ? 400 : T.wide ? 250 : 300), lh: 0.84, color: T.ink, hollow: true, outline: 0.022, slant: LEAN, x: m, w: colW });
  const x2 = T.wide ? m + colW + m : m;
  const w2 = T.wide ? W - x2 - m : colW;
  const bd = txt(T, 'body', C.body, { ...S.italic, size: T.wide ? 44 : 54, color: T.ink, x: x2, w: w2 });
  const code = chip(T, S, 'code', C.code, { bg: WHITE, color: '#111114', size: 26, x: x2 + 4 * u });
  const foot = label(T, S, 'foot', C.foot, { size: 20, color: T.muted, x: x2, w: T.wide ? w2 : w2 * 0.6 });
  const hd = handleLine(T, { ...S.label, size: 20, color: T.muted, align: 'right', hug: true, right: T.right, bottom: T.bottom });
  if (T.wide) {
    stack([big, off], { middle: (tag.y + tag.h + T.bottom) / 2 + 20 * u, gaps: [0] });
    stack([bd, code, foot], { middle: (T.top + T.bottom) / 2, gaps: [34 * u, 30 * u] });
  } else {
    foot.y = T.bottom - foot.h;
    const low = stack([bd, code], { bottom: foot.y - 40 * u, gaps: [30 * u] });
    stack([big, off], { middle: (tag.y + tag.h + low.top) / 2, gaps: [0] });
  }
  return [tag, big, off, bd, code, foot, hd];
}

/** A weekly split: a cover with the word echoed, a page a day (big number in outline, moves and sets), a save page. */
function splitCarousel(S, C) {
  return {
    cover(T) {
      const { W, u, m } = T;
      const colW = T.wide ? W * 0.6 : W - 2 * m;
      const lab = label(T, S, 'label', C.label, { size: 22, hug: true, x: m, top: T.top });
      const bd = txt(T, 'body', C.sub, { ...S.label, size: 24, spacing: 0.16, color: T.muted, x: m, w: colW });
      const n = 3;
      const first = txt(T, 'title2', C.first.toUpperCase(), { ...S.display, size: 100, lh: 0.86, color: T.ink, slant: LEAN, x: m, w: colW });
      const room = T.bottom - 120 * u - (lab.y + lab.h + 50 * u) - bd.h - 30 * u;
      const size = Math.min(fillSize(T, S.display, C.word.toUpperCase(), colW, { slant: LEAN }), fillSize(T, S.display, C.first.toUpperCase(), colW, { slant: LEAN }), room / ((n + 1) * 0.86 * u));
      const f2 = txt(T, 'title2', C.first.toUpperCase(), { ...S.display, size, lh: 0.86, color: T.ink, slant: LEAN, x: m, w: colW });
      void first;
      const e = echo(T, S.display, C.word.toUpperCase(), { n, x: m, w: colW, size, slant: LEAN, solidAt: 0, fade: [0.12, 0.55] });
      const blk = { h: f2.h + e.blk.h, set y(v) { f2.y = v; e.blk.y = v + f2.h; } };
      stack([blk, bd], { middle: (lab.y + lab.h + T.bottom - 80 * u) / 2, gaps: [34 * u] });
      return [lab, f2, ...e.els, bd, ...swipe(T)];
    },
    content(T, k) {
      const { W, u, m } = T;
      const [day, moves] = C.days[(k - 1) % C.days.length];
      const nn = String(k).padStart(2, '0');
      const big = txt(T, 'num', nn, { ...S.num, size: T.wide ? 300 : 380, lh: 0.84, color: T.ink, hollow: true, outline: 0.012, opacity: 0.5, slant: LEAN, align: 'right', hug: true, right: T.right, top: T.top + 56 * u });
      const lab = label(T, S, 'label', `${C.step} ${nn}`, { size: 22, hug: true, x: m, top: T.top });
      const colW = T.wide ? W * 0.6 : W - 2 * m;
      const ti = txt(T, 'title', day.toUpperCase(), { ...S.display, size: Math.min(fillSize(T, S.display, day.toUpperCase(), colW * 0.8, { slant: LEAN }), T.wide ? 150 : 190), lh: 0.9, color: T.ink, slant: LEAN, x: m, w: colW });
      const rows = [];
      const els = [];
      moves.forEach(([name, sets], i) => {
        const nm = txt(T, `item${i + 1}`, name, { ...S.strong, size: T.wide ? 30 : 36, color: T.ink, x: m, w: colW * 0.66 });
        const st = txt(T, `sets${i + 1}`, sets, { ...S.display, size: T.wide ? 32 : 40, color: T.accent, align: 'right', x: m + colW * 0.66, w: colW * 0.34 });
        const rule = box(T, `rule${i + 1}`, { kind: 'line', fill: T.ink, opacity: 0.2, x: m, y: 0, w: colW, h: Math.max(2, 2 * T.u) });
        const rowH = Math.max(nm.h, st.h) + 30 * u;
        rows.push({ h: rowH, set y(v) { nm.y = v + (rowH - nm.h) / 2; st.y = v + (rowH - st.h) / 2; rule.y = v + rowH; } });
        els.push(nm, st, rule);
      });
      stack([ti, ...rows], { bottom: T.bottom - 20 * u, gaps: [36 * u, 0] });
      return [big, counter(T), lab, ti, ...els];
    },
    end(T) {
      const { W, u, m } = T;
      const colW = T.wide ? W * 0.6 : W - 2 * m;
      const e = echo(T, S.display, C.end.toUpperCase(), { n: 3, x: m, w: colW, slant: LEAN, solidAt: 2, size: Math.min(fillSize(T, S.display, C.end.toUpperCase(), colW, { slant: LEAN }), T.wide ? 150 : 240) });
      const bd = body(T, S, 'body', C.endBody, { size: 32, x: m, w: colW });
      const row = { h: 60 * u };
      stack([e.blk, bd, row], { middle: (T.top + T.bottom) / 2, gaps: [36 * u, 50 * u] });
      const icons = ['heart', 'bookmark', 'send'].map((g, i) => ico(T, `act${i + 1}`, g, { size: 56, color: T.accent, x: m + i * 100 * u, cy: row.y + row.h / 2 }));
      return [...e.els, bd, ...icons, handleLine(T, { ...S.label, size: 22, color: T.muted, bottom: T.bottom })];
    },
  };
}

const kit = makeKit(FITNESS, S, [
  ['ft-poster', 'No excuses', 'launch', poster, { brand: 'Iron House Gym', tag: 'New season', title: 'No excuses', body: 'Six weeks. Three sessions a week. Coaches who push you, a team that shows up.', cta: 'Start today', k: 0 }, { bgs: ['stage-lights', 'crimson-wave', 'red-lens', 'ring-of-fire'] }],
  ['ft-echo', 'Train harder', 'launch', echoPoster, { brand: 'Iron House · since 2019', word: 'Train', word2: 'Harder', body: 'Open 6 am to 10 pm · first class free', cta: 'Join the gym' }, { bgs: ['crimson-wave', 'true-black', 'ring-of-fire', 'stage-lights'] }],
  ['ft-cinema', 'Movie poster', 'classes', cinema, { presents: 'Iron House presents', title: 'Beast mode', tagline: 'This Monday. 6 am. No one skips.', date: 'In the gym · 06.10', credits: 'Coach Alex Rivera   ·   Strength   ·   Conditioning   ·   HIIT   ·   Mobility   ·   An Iron House production', k: 0 }, { bgs: ['red-lens', 'stage-lights', 'crimson-wave', 'true-black'] }],
  ['ft-record', 'New PR', 'results', record, { label: 'New personal record', number: '180', unit: 'kg', lift: 'Deadlift', who: 'Sam R. · twelve weeks in', badge: '+20 kg since June', k: 1 }, { bgs: ['red-lens', 'black-ribbons', 'crimson-wave', 'true-black'] }],
  ['ft-class', 'Class drop', 'classes', classDrop, { brand: 'New class', title: 'HIIT 45', chips: ['Tue · 6:30 pm', 'All levels', 'Room 2'], cta: 'Book your spot', k: 2 }, { bgs: ['ring-of-fire', 'true-black', 'led-waves', 'crimson-wave'] }],
  ['ft-sale', 'Membership sale', 'launch', sale, { tag: 'Join this week', big: '50%', unit: 'Off', body: 'your first three months, when you join by Sunday.', code: 'Code  IRON50', foot: 'Ends Sunday at midnight' }, { pro: true, bgs: ['crimson-wave', 'true-black', 'red-lens', 'ring-of-fire'] }],

  ['ft-wod', 'Workout of the day', 'workouts', list, { head: 'Workout of the day', items: [['20 squats', 'slow down, fast up'], ['15 push-ups', 'knees down is fine'], ['30 s plank', 'squeeze everything'], ['10 burpees', 'then rest 60 s']], k: 0 }],
  ['ft-schedule', 'Class schedule', 'classes', schedule, { title: 'This week', sub: 'Book your spot in the app', rows: [['Mon', '7:00', 'HIIT 45'], ['Tue', '18:30', 'Strength'], ['Wed', '7:00', 'Mobility'], ['Thu', '18:30', 'Boxing'], ['Sat', '9:00', 'Bootcamp']], k: 1 }],
  ['ft-transform', 'Transformation', 'results', beforeAfter, { title: '12 weeks of work', before: 'Week 1', after: 'Week 12', caption: 'Three sessions a week · no crash diets', k: 0 }, { pro: true, photos: 2 }],
  ['ft-offer', 'Membership offer', 'launch', offer, { label: 'Join this month', big: '50', unit: '% off', body: 'your first month of membership', cta: 'Claim your spot', k: 2 }, { pro: true }],
  ['ft-challenge', '30-day challenge', 'launch', announce, { small: 'Starts Monday', big: '30 days', body: 'One workout a day, 20 minutes, all levels. Who is in?', cta: 'Join the challenge', k: 1 }],
  ['ft-stats', 'Session stats', 'workouts', facts, { label: 'Today’s session', title: 'Leg day done', facts: [['45 min', 'Time', 'clock'], ['520', 'Calories', 'bolt'], ['12 t', 'Lifted', 'check'], ['4', 'Rounds', 'plus']], k: 0 }],
  ['ft-win', 'Client win', 'results', review, { head: 'Client win', quote: 'I can do ten push-ups now. Three months ago I could not do one. Thank you coach.', name: 'Sam R.', detail: 'Member since June', k: 1 }],
  ['ft-tip', 'Coach tip', 'social', tip, { label: 'Coach tip', title: 'Sleep is training', body: 'Muscles grow while you rest. Seven to nine hours is part of the plan.', k: 2 }],
  ['ft-coach', 'Meet the coach', 'social', meet, { hello: 'Meet', role: 'Head coach', facts: ['Strength and conditioning', 'Former sprinter', 'Makes squats fun, somehow'], k: 0 }],
  ['ft-bootcamp', 'Bootcamp', 'classes', event, { label: 'Outdoor bootcamp', day: '12', month: 'Saturday · April', title: 'Sunrise session', rows: [['clock', '7 am, 60 minutes'], ['pin', 'Riverside park'], ['check', 'All levels, bring water']], cta: 'Save your spot', k: 1 }],
  ['ft-get-started', 'Get started', 'launch', steps, { title: 'Start in 3 steps', steps: ['Book a free intro', 'Get your plan', 'Train with the team'], foot: 'Your first class is on us', k: 2 }],
  ['ft-launch', 'New class', 'classes', hero, { label: 'New class', title: 'Power pilates', sub: 'Tuesdays · 6:30 pm', cta: 'Book now', k: 0 }],
], [
  ['ftc-split', 'Weekly split', 'workouts', splitCarousel, { label: 'The program', first: 'Weekly', word: 'Split', sub: 'Five days · 45 minutes · all levels', step: 'Day', days: [['Push', [['Bench press', '4 × 8'], ['Overhead press', '3 × 10'], ['Dips', '3 × 12'], ['Push-ups', '2 × max']]], ['Pull', [['Deadlift', '4 × 5'], ['Pull-ups', '4 × 8'], ['Rows', '3 × 12'], ['Curls', '3 × 15']]], ['Legs', [['Back squat', '5 × 5'], ['Lunges', '3 × 12'], ['Leg press', '3 × 15'], ['Calf raises', '4 × 20']]], ['Conditioning', [['Rower', '5 × 500 m'], ['Sled push', '6 × 20 m'], ['Burpees', '4 × 15'], ['Plank', '3 × 60 s']]], ['Full body', [['Clean & press', '5 × 5'], ['Kettlebell swings', '4 × 20'], ['Farmer carry', '4 × 40 m'], ['Box jumps', '3 × 10']]]], end: 'Save this', endBody: 'Then do it. Tag the friend who trains with you.' }, { bgs: ['true-black', 'crimson-wave', 'ring-of-fire', 'red-lens'] }],
  ['ftc-workout', 'Workout', 'workouts', tipsCarousel, { label: 'Home workout', cover: (n) => `${n} moves, no equipment`, step: 'Move', points: [['Squat', '3 × 15. Sit back like there is a chair.'], ['Push-up', '3 × 10. Hands under shoulders.'], ['Lunge', '3 × 12 each leg. Knee over the ankle.'], ['Plank', '3 × 40 s. Long line, head to heels.'], ['Mountain climber', '3 × 30 s. Keep the hips low.']], end: 'Save it for your next session', k: 0 }],
  ['ftc-nutrition', 'Nutrition tips', 'social', tipsCarousel, { label: 'Nutrition', cover: (n) => `${n} simple eating habits`, step: 'Habit', points: [['Protein at every meal', 'It keeps you full and helps you recover.'], ['Half a plate of vegetables', 'Colour first, then the rest.'], ['Drink before you are thirsty', 'Two litres a day, more when you train.'], ['Plan your snacks', 'Hungry and unprepared is when plans break.']], end: 'Small habits, big change', k: 2 }],
]);

export const FITNESS_TEMPLATES = kit.templates;
export const FITNESS_CAROUSELS = kit.carousels;
