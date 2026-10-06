// Layouts: the Trending carousels kit, after the carousel formats people make in Canva now and
// the user's split-photo reference. Two photos side by side under one huge condensed title
// ("WEEKEND OUTFIT"), things I find incredibly chic (editorial serif, odd crops), things that deserve
// a red card, just checking if…, the golden rules I don't believe in (each rule struck through),
// a gift guide with prices, my life lately (framed prints with dates), things I've said out loud,
// and a starter pack.

import { txt, pic, box, ico, stack } from './tpl-kit.js';
import { kitStyle, makeKit, fillSize } from './niche-kit.js';

export const TRENDS = {
  id: 'trends', name: 'Trending carousels', icon: 'swipe',
  blurb: 'The carousel formats people post now: split photos, chic lists, red cards, gift guides, life lately.',
  tags: [{ id: 'all', label: 'All' }, { id: 'photos', label: 'Photos' }, { id: 'lists', label: 'Lists & guides' }, { id: 'opinions', label: 'Opinions' }],
  bgs: ['cloud-dancer', 'latte', 'ivory', 'oat', 'linen', 'stone', 'true-black', 'butter-yellow'],
  fonts: [['anton', 400], ['instrument', 400], ['instrument', 400, true], ['inter', 400], ['inter', 600], ['inter', 800], ['caveat', 700], ['mono', 500]],
  samples: ['sunset-glow', 'ocean-calm', 'garden-wash', 'blue-sky', 'olive-grove', 'soft-pastel'],
  accent: { light: '#d8322a', dark: '#ff6b5e' },
  start: { single: 'tr-split', wide: 'tr-split', carousel: 'trc-split', bg: 'cloud-dancer' },
};

const S = kitStyle({
  display: { font: 'instrument', weight: 400, lh: 0.95, spacing: -0.01 },
  italic: { font: 'instrument', weight: 400, italic: true, lh: 0.98 },
  condensed: { font: 'anton', weight: 400, lh: 0.92, upper: true, spacing: 0.005 },
  bold: { font: 'inter', weight: 800, lh: 1.02, spacing: -0.02 },
  script: { font: 'caveat', weight: 700, lh: 0.95 },
  label: { font: 'inter', weight: 600, size: 22, upper: true, spacing: 0.08 },
  text: { font: 'inter', weight: 400, size: 30, lh: 1.4 },
  strong: { font: 'inter', weight: 700 },
  mono: { font: 'mono', weight: 500 },
  frame: 'rect', radius: 18,
});

const CREAM = '#f4efe2';
const RED = '#d8232a';
const INK = '#16161a';
/** The page number in a corner. */
const pageNo = (T, color) => txt(T, 'counter', '{page}/{pages}', { ...S.strong, size: 22, color: color || T.muted, hug: true, right: T.right, top: T.top });
/** A photo over the whole page under a shade (darker toward the top or the bottom). */
function bleed(T, k, top = 0.2, bottom = 0.45, role = 'photo') {
  const { W, H } = T;
  return [pic(T, role, { x: 0, y: 0, w: W, h: H, k }), box(T, 'shade', { x: 0, y: 0, w: W, h: H, fill: '#000000', fill2: '#000000', alpha1: top, alpha2: bottom })];
}
/** A small crosshair and a line beside it, centered on cx. */
function credit(T, text, { cx, bottom, color = CREAM }) {
  const { u } = T;
  const t = txt(T, 'credit', text, { ...S.label, size: 20, spacing: 0.04, color, hug: true, x: 0, bottom });
  const s = 30;
  const total = s * u + 12 * u + t.w;
  const x0 = cx - total / 2;
  t.x = x0 + s * u + 12 * u;
  const mark = ico(T, 'mark', 'crosshair', { size: s, color, weight: 1.6, x: x0, cy: t.y + t.h / 2 });
  return [mark, t];
}

// ---------------------------------------------------------------- split photo (the reference)

/** Two photos side by side under one huge condensed title, a line above it and a credit below. C: { label, title, by, k } */
export function splitStory(T, S, C) {
  const { W, H } = T;
  const half = Math.round(W / 2);
  const a = pic(T, 'photo', { x: 0, y: 0, w: half, h: H, k: C.k ?? 0 });
  const b = pic(T, 'photo2', { x: half, y: 0, w: W - half, h: H, k: (C.k ?? 0) + 1 });
  const shade = box(T, 'shade', { x: 0, y: 0, w: W, h: H, fill: '#000000', fill2: '#000000', alpha1: 0.18, alpha2: 0.28 });
  const lines = String(C.title).split('\n');
  const longest = lines.reduce((x, y) => (y.length > x.length ? y : x), '');
  const tw = W * (T.wide ? 0.42 : T.tall ? 0.48 : 0.56);
  const ti = txt(T, 'title', C.title, { ...S.condensed, size: fillSize(T, S.condensed, longest.toUpperCase(), tw), color: CREAM, align: 'center', x: 0, w: W, middle: T.tall ? H * 0.32 : H * 0.44 });
  const lab = txt(T, 'label', C.label, { ...S.label, size: T.wide ? 20 : 24, spacing: 0.04, color: CREAM, align: 'center', x: 0, w: W, top: T.tall ? Math.max(T.top, H * 0.06) : T.top });
  const cr = credit(T, C.by, { cx: W / 2, bottom: T.bottom - (T.tall ? H * 0.04 : 0) });
  return [a, b, shade, lab, ti, ...cr];
}

/** The split cover, a page per piece (a photo, its number, name and note), then the end. C: { label, title, by, items, end } */
export function splitCarousel(S, C) {
  return {
    cover: (T) => splitStory(T, S, { ...C, k: 0 }),
    content(T, k) {
      const { W, H, u, m } = T;
      const [name, note] = C.items[(k - 1) % C.items.length];
      const els = bleed(T, k + 1, 0.1, 0.55);
      const w = T.wide ? W * 0.5 : W - 2 * m;
      const num = txt(T, 'num', String(k).padStart(2, '0'), { ...S.condensed, size: T.wide ? 120 : 170, color: CREAM, x: m, w });
      const ti = txt(T, 'title', name, { ...S.condensed, size: T.wide ? 64 : 84, color: CREAM, x: m, w });
      const bd = txt(T, 'body', note, { ...S.text, size: T.wide ? 24 : 28, color: CREAM, opacity: 0.88, x: m, w: Math.min(w, 720 * u) });
      stack([num, ti, bd], { bottom: T.bottom - (T.tall ? H * 0.05 : 0), gaps: [4 * u, 14 * u] });
      const mark = ico(T, 'mark', 'crosshair', { size: 34, color: CREAM, weight: 1.6, x: m, y: T.top });
      return [...els, mark, pageNo(T, CREAM), num, ti, bd];
    },
    end: (T) => splitStory(T, S, { label: C.label, title: C.end, by: C.by, k: 2 }),
  };
}

// ---------------------------------------------------------------- things I find incredibly chic

/** An editorial cover: an oversized serif title and two photos cropped where you wouldn't expect. C: { title, sub, k } */
export function chicCover(T, S, C) {
  const { W, H, u, m } = T;
  const w = T.wide ? W * 0.48 : W - 2 * m;
  const ti = txt(T, 'title', C.title, { ...S.display, size: T.wide ? 110 : T.tall ? 150 : 128, lh: 0.92, x: m, w, top: T.top });
  const sub = txt(T, 'label', C.sub, { ...S.label, color: T.muted, x: m, w, top: ti.y + ti.h + 26 * u });
  let a;
  let b;
  if (T.wide) {
    a = pic(T, 'photo', { x: W * 0.56, y: -H * 0.05, w: W * 0.26, h: H * 0.78, k: C.k ?? 0 });
    b = pic(T, 'photo2', { x: W * 0.74, y: H * 0.5, w: W * 0.26 - m * 0.5, h: H * 0.5 - m, k: (C.k ?? 0) + 1 });
  } else {
    const top = sub.y + sub.h + 50 * u;
    a = pic(T, 'photo', { x: W * 0.36, y: top, w: W * 0.64, h: (T.bottom - top) * 0.78, k: C.k ?? 0 });
    b = pic(T, 'photo2', { x: m, y: top + (T.bottom - top) * 0.46, w: W * 0.3, h: (T.bottom - top) * 0.54, k: (C.k ?? 0) + 1 });
  }
  return [a, b, ti, sub];
}

/** One chic thing per page: a photo cropped big, its number and a line in italic serif. C: { title, sub, items, end } */
export function chicCarousel(S, C) {
  return {
    cover: (T) => chicCover(T, S, { ...C, k: 0 }),
    content(T, k) {
      const { W, H, u, m } = T;
      const line = C.items[(k - 1) % C.items.length];
      const left = k % 2 === 1;
      let ph;
      let x;
      let w;
      if (T.wide) {
        ph = pic(T, 'photo', { x: left ? 0 : W * 0.5, y: 0, w: W * 0.5, h: H, k });
        x = left ? W * 0.5 + m : m;
        w = W * 0.5 - 2 * m;
      } else {
        const pw = W * 0.72;
        ph = pic(T, 'photo', { x: left ? 0 : W - pw, y: 0, w: pw, h: H * (T.tall ? 0.58 : 0.54), k });
        x = m;
        w = W - 2 * m;
      }
      const no = txt(T, 'label', `No. ${String(k).padStart(2, '0')}`, { ...S.label, color: T.accent, x, w });
      const ti = txt(T, 'title', line, { ...S.italic, size: T.wide ? 78 : T.tall ? 104 : 90, x, w });
      stack([no, ti], T.wide ? { middle: H / 2, gaps: [20 * u] } : { bottom: T.bottom - (T.tall ? H * 0.04 : 0), gaps: [20 * u] });
      return [ph, pageNo(T), no, ti];
    },
    end(T) {
      const { W, u, m } = T;
      const w = W - 2 * m;
      const ti = txt(T, 'title', C.end, { ...S.display, size: T.wide ? 100 : 124, align: 'center', x: m, w });
      const hd = txt(T, 'handle', '{handle}', { ...S.label, color: T.muted, align: 'center', x: m, w });
      stack([ti, hd], { middle: (T.top + T.bottom) / 2, gaps: [30 * u] });
      return [ti, hd];
    },
  };
}

// ---------------------------------------------------------------- red card

/** A red card, tilted, as if held up by a referee. */
function redCard(T, cx, cy, w, rot = -10) {
  const h = w * 1.42;
  return box(T, 'red-card', { fill: RED, radius: 18 * (w / (300 * T.u)), shadow: 0.45, rot, x: cx - w / 2, y: cy - h / 2, w, h });
}

/** "Things that deserve a red card" with the card held up. C: { title, sub } */
export function redCardCover(T, S, C) {
  const { W, H, u, m } = T;
  const cw = (T.wide ? 250 : T.tall ? 330 : 290) * u;
  const card = T.wide ? redCard(T, W * 0.74, H * 0.5, cw, -12) : redCard(T, W * 0.68, T.top + cw * 0.85, cw, -12);
  const w = T.wide ? W * 0.52 : W - 2 * m;
  const ti = txt(T, 'title', C.title, { ...S.bold, size: T.wide ? 92 : T.tall ? 116 : 104, x: m, w });
  const sub = txt(T, 'body', C.sub, { ...S.text, color: T.muted, x: m, w: Math.min(w, 760 * u) });
  stack([ti, sub], T.wide ? { middle: H / 2, gaps: [26 * u] } : { bottom: T.bottom - (T.tall ? H * 0.06 : 0), gaps: [26 * u] });
  return [card, ti, sub];
}

/** One opinion a page, under a small red card. C: { title, sub, items: [[call, why]], end } */
export function redCardCarousel(S, C) {
  return {
    cover: (T) => redCardCover(T, S, C),
    content(T, k) {
      const { W, H, u, m } = T;
      const [call, why] = C.items[(k - 1) % C.items.length];
      const w = T.wide ? W * 0.62 : W - 2 * m;
      const card = redCard(T, m + 60 * u, T.top + 85 * u, 110 * u, -10);
      const no = txt(T, 'label', `Red card ${String(k).padStart(2, '0')}`, { ...S.label, color: T.accent, hug: true, x: m + 150 * u, top: T.top + 66 * u });
      const ti = txt(T, 'title', call, { ...S.bold, size: T.wide ? 80 : T.tall ? 112 : 100, x: m, w });
      const bd = txt(T, 'body', why, { ...S.text, color: T.muted, x: m, w: Math.min(w, 800 * u) });
      stack([ti, bd], { middle: T.tall ? H * 0.52 : (T.top + T.bottom) / 2 + 40 * u, gaps: [28 * u] });
      return [card, no, pageNo(T), ti, bd];
    },
    end(T) {
      const { W, u, m } = T;
      const w = W - 2 * m;
      const card = redCard(T, W / 2, (T.top + T.bottom) / 2 - 150 * u, 150 * u, 8);
      const ti = txt(T, 'title', C.end, { ...S.bold, size: T.wide ? 70 : 84, align: 'center', x: m, w, top: card.y + card.h + 70 * u });
      const hd = txt(T, 'handle', '{handle}', { ...S.label, color: T.muted, align: 'center', x: m, w, top: ti.y + ti.h + 24 * u });
      return [card, ti, hd];
    },
  };
}

// ---------------------------------------------------------------- just checking if…

/** A note card: "Just checking if" over a big line. */
function noteCard(T, S, lead, line, { size = 84 } = {}) {
  const { W, H, u, m } = T;
  const cw = Math.min(W - 2 * m, (T.wide ? 1000 : 900) * u);
  const cx = (W - cw) / 2;
  const p = 56 * u;
  const lab = txt(T, 'label', lead, { ...S.strong, size: 30, color: '#8a8a92', x: cx + p, w: cw - 2 * p });
  const ti = txt(T, 'title', line, { ...S.bold, size, color: INK, x: cx + p, w: cw - 2 * p });
  const dots = txt(T, 'dots', '• • •', { ...S.strong, size: 22, spacing: 0.1, color: '#c3c3c8', hug: true, x: cx + p });
  const ch = p * 2 + lab.h + 24 * u + ti.h + 40 * u + dots.h;
  const cy = (T.top + T.bottom) / 2 - ch / 2 + (T.tall ? H * 0.02 : 0);
  const card = box(T, 'note', { fill: '#ffffff', radius: 36, shadow: 0.35, x: cx, y: cy, w: cw, h: ch });
  stack([lab, ti, dots], { top: cy + p, gaps: [24 * u, 40 * u] });
  return [card, lab, ti, dots];
}

/** "Just checking if…" on a white note. C: { lead, line } */
export function justChecking(T, S, C) {
  return noteCard(T, S, C.lead, C.line, { size: T.wide ? 70 : 88 });
}

/** A reminder a page, on a note. C: { lead, title, items, end } */
export function checkingCarousel(S, C) {
  return {
    cover(T) {
      const els = noteCard(T, S, C.lead, C.title, { size: T.wide ? 76 : 96 });
      const sw = txt(T, 'swipe', 'Swipe →', { ...S.label, color: T.muted, hug: true, right: T.right, bottom: T.bottom });
      return [...els, sw];
    },
    content: (T, k) => [...noteCard(T, S, C.lead, C.items[(k - 1) % C.items.length], { size: T.wide ? 70 : 92 }), pageNo(T)],
    end: (T) => noteCard(T, S, C.lead, C.end, { size: T.wide ? 70 : 92 }),
  };
}

// ---------------------------------------------------------------- golden rules I don't believe in

/** One rule a page over a photo: the rule struck through, then what I do instead. C: { title, items: [[rule, instead]], end } */
export function rulesCarousel(S, C) {
  return {
    cover(T) {
      const { W, H, m } = T;
      const els = bleed(T, 0, 0.15, 0.55);
      const w = T.wide ? W * 0.6 : W - 2 * m;
      const ti = txt(T, 'title', C.title, { ...S.display, size: T.wide ? 120 : T.tall ? 160 : 136, lh: 0.9, color: CREAM, x: m, w });
      stack([ti], { bottom: T.bottom - (T.tall ? H * 0.06 : 0) });
      return [...els, ti];
    },
    content(T, k) {
      const { W, H, u, m } = T;
      const [rule, instead] = C.items[(k - 1) % C.items.length];
      const els = bleed(T, k, 0.25, 0.65);
      const w = T.wide ? W * 0.6 : W - 2 * m;
      const no = txt(T, 'label', `Rule ${String(k).padStart(2, '0')}`, { ...S.label, color: CREAM, opacity: 0.8, x: m, w });
      const ru = txt(T, 'rule', rule, { ...S.display, size: T.wide ? 64 : T.tall ? 84 : 74, color: CREAM, opacity: 0.75, x: m, w });
      ru.strike = true;
      ru.strikeColor = RED;
      const lab = txt(T, 'label2', 'What I do instead', { ...S.label, color: CREAM, x: m, w });
      const bd = txt(T, 'body', instead, { ...S.strong, size: T.wide ? 32 : 38, lh: 1.3, color: CREAM, x: m, w: Math.min(w, 820 * u) });
      stack([no, ru, lab, bd], { bottom: T.bottom - (T.tall ? H * 0.06 : 0), gaps: [16 * u, 50 * u, 14 * u] });
      return [...els, pageNo(T, CREAM), no, ru, lab, bd];
    },
    end(T) {
      const { W, u, m } = T;
      const els = bleed(T, 5, 0.4, 0.5);
      const w = W - 2 * m;
      const ti = txt(T, 'title', C.end, { ...S.display, size: T.wide ? 100 : 124, color: CREAM, align: 'center', x: m, w });
      const hd = txt(T, 'handle', '{handle}', { ...S.label, color: CREAM, align: 'center', x: m, w });
      stack([ti, hd], { middle: (T.top + T.bottom) / 2, gaps: [28 * u] });
      return [...els, ti, hd];
    },
  };
}

// ---------------------------------------------------------------- gift guide

/** A price tag on a photo's corner. */
const priceTag = (T, role, text, r) => txt(T, role, text, { ...S.strong, size: 20, color: INK, bgMode: 'box', bg: '#ffffff', bgRadius: 1, bgPad: 0.6, hug: true, x: r.x + 14 * T.u, top: r.y + 14 * T.u });

/** The gift guide cover: a title over four photos with prices. C: { title, sub, items: [[name, price, note]] } */
export function giftGuide(T, S, C) {
  const { W, u, m } = T;
  const w = T.wide ? W * 0.36 : W - 2 * m;
  const ti = txt(T, 'title', C.title, { ...S.italic, size: T.wide ? 100 : T.tall ? 130 : 112, x: m, w, top: T.top });
  const sub = txt(T, 'label', C.sub, { ...S.label, color: T.accent, x: m, w, top: ti.y + ti.h + 18 * u });
  const gx = T.wide ? W * 0.42 : m;
  const gw = T.wide ? W - m - gx : W - 2 * m;
  const gy = T.wide ? T.top : sub.y + sub.h + 44 * u;
  const gh = T.bottom - gy;
  const g = 16 * u;
  const cw = (gw - g) / 2;
  const chh = (gh - g) / 2;
  const els = [ti, sub];
  for (let i = 0; i < 4; i++) {
    const r = { x: gx + (i % 2) * (cw + g), y: gy + Math.floor(i / 2) * (chh + g), w: cw, h: chh };
    els.unshift(pic(T, i ? `photo${i + 1}` : 'photo', { ...r, radius: 18, k: i }));
    els.push(priceTag(T, `price${i + 1}`, C.items[i % C.items.length][1], r));
  }
  return els;
}

/** The cover, a product a page (photo, name, price, a note and a shop button), then the end. C: { title, sub, items, end } */
export function giftCarousel(S, C) {
  return {
    cover: (T) => giftGuide(T, S, C),
    content(T, k) {
      const { W, H, u, m } = T;
      const [name, price, note] = C.items[(k - 1) % C.items.length];
      let r;
      let x;
      let w;
      if (T.wide) {
        r = { x: m, y: T.top, w: W * 0.46, h: T.bottom - T.top };
        x = m + r.w + 56 * u;
        w = W - m - x;
      } else {
        r = { x: m, y: T.top, w: W - 2 * m, h: (T.bottom - T.top) * (T.tall ? 0.62 : 0.56) };
        x = m;
        w = W - 2 * m;
      }
      const ph = pic(T, 'photo', { ...r, radius: 22, k });
      const no = txt(T, 'label', String(k).padStart(2, '0'), { ...S.label, color: T.accent, x, w });
      const nm = txt(T, 'title', name, { ...S.italic, size: T.wide ? 76 : 88, x, w });
      const pr = txt(T, 'price', price, { ...S.strong, size: 34, x, w });
      const bd = txt(T, 'body', note, { ...S.text, size: 26, color: T.muted, x, w });
      const shop = txt(T, 'button', 'Shop', { ...S.label, size: 20, color: T.onAccent, bgMode: 'box', bg: T.accent, bgRadius: 1, bgPad: 0.9, hug: true, x });
      stack([no, nm, pr, bd, shop], T.wide ? { middle: H / 2, gaps: [10 * u, 12 * u, 16 * u, 30 * u] } : { top: r.y + r.h + 40 * u, gaps: [10 * u, 10 * u, 14 * u, 26 * u] });
      return [ph, pageNo(T), no, nm, pr, bd, shop];
    },
    end(T) {
      const { W, u, m } = T;
      const w = W - 2 * m;
      const ti = txt(T, 'title', C.end, { ...S.italic, size: T.wide ? 100 : 120, align: 'center', x: m, w });
      const hd = txt(T, 'handle', '{handle}', { ...S.label, color: T.muted, align: 'center', x: m, w });
      stack([ti, hd], { middle: (T.top + T.bottom) / 2, gaps: [28 * u] });
      return [ti, hd];
    },
  };
}

// ---------------------------------------------------------------- my life lately

/** A print with a white border, a little turned. */
function print(T, role, r, k, rot) {
  return pic(T, role, { ...r, k, rot, border: 16, borderColor: '#ffffff', shadow: 0.35 });
}

/** "my life lately" over three framed prints with their dates. C: { title, dates } */
export function lifeLately(T, S, C) {
  const { W, u, m } = T;
  const w = W - 2 * m;
  const ti = txt(T, 'title', C.title, { ...S.italic, size: T.wide ? 104 : T.tall ? 140 : 120, align: 'center', x: m, w, top: T.top });
  const top = ti.y + ti.h + 50 * u;
  // Three prints, the last under the first two, each with its date written under it (the middle
  // one's at its right, clear of the print below).
  const ph = T.wide ? (T.bottom - top - 70 * u) : Math.min(W * 0.4 * 1.22, (T.bottom - top - 140 * u) / 2.2);
  const pw = T.wide ? Math.min(W * 0.24, ph / 1.22) : ph / 1.22;
  const spots = T.wide
    ? [[W * 0.2, top, -5, 'left'], [W * 0.5 - pw / 2, top + 20 * u, 3, 'left'], [W * 0.8 - pw, top, -2, 'left']]
    : [[m, top, -5, 'left'], [W - m - pw, top + ph * 0.18, 4, 'right'], [W * 0.5 - pw * 0.35, top + ph + 80 * u, -2, 'left']];
  const els = [ti];
  spots.forEach(([x, y, rot, side], i) => {
    els.unshift(print(T, i ? `photo${i + 1}` : 'photo', { x, y, w: pw, h: ph }, i, rot));
    const at = side === 'right' ? { right: x + pw - 10 * u } : { x: x + 10 * u };
    els.push(txt(T, `date${i + 1}`, C.dates[i % C.dates.length], { ...S.script, size: 34, color: T.ink, hug: true, ...at, top: y + ph + 18 * u, rot }));
  });
  return els;
}

/** The cover, then a print a page with its date and a line in a hand, then the end. C: { title, dates, items, end } */
export function latelyCarousel(S, C) {
  return {
    cover: (T) => lifeLately(T, S, C),
    content(T, k) {
      const { W, H, u, m } = T;
      const [date, line] = C.items[(k - 1) % C.items.length];
      const pw = T.wide ? W * 0.36 : W - 2 * m - 40 * u;
      const ph = T.wide ? (T.bottom - T.top) * 0.82 : Math.min(pw * 1.2, (T.bottom - T.top) * 0.66);
      const x = T.wide ? m + 20 * u : (W - pw) / 2;
      const pr = print(T, 'photo', { x, y: T.top + 20 * u, w: pw, h: ph }, k, k % 2 ? -2.5 : 2.5);
      const tx = T.wide ? x + pw + 70 * u : m;
      const tw = T.wide ? W - m - tx : W - 2 * m;
      const dt = txt(T, 'date', date, { ...S.mono, size: 24, spacing: 0.06, color: T.muted, x: tx, w: tw });
      const ln = txt(T, 'title', line, { ...S.script, size: T.wide ? 64 : 72, x: tx, w: tw });
      stack([dt, ln], T.wide ? { middle: H / 2, gaps: [16 * u] } : { top: pr.y + ph + 60 * u, gaps: [12 * u] });
      return [pr, pageNo(T), dt, ln];
    },
    end(T) {
      const { W, u, m } = T;
      const w = W - 2 * m;
      const ti = txt(T, 'title', C.end, { ...S.italic, size: T.wide ? 100 : 120, align: 'center', x: m, w });
      const hd = txt(T, 'handle', '{handle}', { ...S.label, color: T.muted, align: 'center', x: m, w });
      stack([ti, hd], { middle: (T.top + T.bottom) / 2, gaps: [28 * u] });
      return [ti, hd];
    },
  };
}

// ---------------------------------------------------------------- things I've said out loud

/** Big words over a photo: the cover's title, then one quote a page. C: { title, items, by, end } */
export function saidCarousel(S, C) {
  const big = (T, role, text, size) => txt(T, role, text, { ...S.bold, size, color: '#ffffff', x: T.m, w: T.W - 2 * T.m });
  return {
    cover(T) {
      const els = bleed(T, 0, 0.1, 0.6);
      const ti = big(T, 'title', C.title, T.wide ? 92 : T.tall ? 124 : 108);
      stack([ti], { bottom: T.bottom - (T.tall ? T.H * 0.06 : 0) });
      return [...els, ti];
    },
    content(T, k) {
      const { H, u } = T;
      const els = bleed(T, k, 0.3, 0.6);
      const q = big(T, 'title', `“${C.items[(k - 1) % C.items.length]}”`, T.wide ? 76 : T.tall ? 100 : 88);
      const by = txt(T, 'by', C.by, { ...S.label, color: '#ffffff', opacity: 0.8, x: T.m, w: T.W - 2 * T.m });
      stack([q, by], { middle: T.tall ? H * 0.5 : (T.top + T.bottom) / 2, gaps: [30 * u] });
      return [...els, pageNo(T, '#ffffff'), q, by];
    },
    end(T) {
      const { u } = T;
      const els = bleed(T, 6, 0.45, 0.55);
      const ti = big(T, 'title', C.end, T.wide ? 80 : 96);
      ti.align = 'center';
      const hd = txt(T, 'handle', '{handle}', { ...S.label, color: '#ffffff', align: 'center', x: T.m, w: T.W - 2 * T.m });
      stack([ti, hd], { middle: (T.top + T.bottom) / 2, gaps: [28 * u] });
      return [...els, ti, hd];
    },
  };
}

// ---------------------------------------------------------------- starter pack

/** "the … starter pack": six pictures in a grid, each with its name in a hand. C: { title, items } */
export function starterPack(T, S, C) {
  const { W, u, m } = T;
  const cols = T.wide ? 3 : 2;
  const rows = T.wide ? 2 : 3;
  const ti = txt(T, 'title', C.title, { ...S.bold, size: T.wide ? 72 : T.tall ? 92 : 80, align: T.wide ? 'left' : 'center', x: m, w: T.wide ? W * 0.3 : W - 2 * m });
  const gx = T.wide ? m + W * 0.33 : m;
  const gw = T.wide ? W - m - gx : W - 2 * m;
  const gy = T.wide ? T.top : T.top + ti.h + 50 * u;
  if (T.wide) stack([ti], { middle: (T.top + T.bottom) / 2 });
  else ti.y = T.top;
  const lab = 46 * u;
  const g = 22 * u;
  const cw = (gw - (cols - 1) * g) / cols;
  const ch = (T.bottom - gy - (rows - 1) * g) / rows - lab;
  const els = [ti];
  for (let i = 0; i < cols * rows; i++) {
    const x = gx + (i % cols) * (cw + g);
    const y = gy + Math.floor(i / cols) * (ch + lab + g);
    els.unshift(pic(T, i ? `photo${i + 1}` : 'photo', { x, y, w: cw, h: ch, radius: 16, k: i }));
    els.push(txt(T, `item${i + 1}`, C.items[i % C.items.length], { ...S.script, size: 36, align: 'center', x, w: cw, top: y + ch + 6 * u }));
  }
  return els;
}

const kit = makeKit(TRENDS, S, [
  ['tr-split', 'Split photo', 'photos', splitStory, { label: 'A man with story', title: 'Weekend\nOutfit', by: 'Archive by {name}', k: 0 }, { photos: 2 }],
  ['tr-chic', 'Incredibly chic', 'lists', chicCover, { title: 'Things I find incredibly chic', sub: 'A list, in no order', k: 0 }, { photos: 2 }],
  ['tr-redcard', 'Red card', 'opinions', redCardCover, { title: 'Things that deserve a red card', sub: 'In design, in business and in life. Swipe for the fouls.' }],
  ['tr-checking', 'Just checking', 'opinions', justChecking, { lead: 'Just checking if…', line: 'you drank any water today' }],
  ['tr-gift', 'Gift guide', 'lists', giftGuide, { title: 'the gift guide', sub: 'For the one who has everything', items: [['Linen robe', '$84'], ['Ceramic mug', '$28'], ['Candle', '$36'], ['Silk scrunchie', '$18']] }, { photos: 4 }],
  ['tr-lately', 'Life lately', 'photos', lifeLately, { title: 'my life lately', dates: ['03.10', '11.10', '24.10'] }, { photos: 3 }],
  ['tr-starter', 'Starter pack', 'lists', starterPack, { title: 'The slow morning starter pack', items: ['oat latte', 'linen sheets', 'a good book', 'fresh flowers', 'no alarm', 'long walks'] }, { photos: 6 }],
], [
  ['trc-split', 'Weekend outfit', 'photos', splitCarousel, { label: 'A man with story', title: 'Weekend\nOutfit', by: 'Archive by {name}', end: 'See you\noutside', items: [['Trail cap', 'Light, quick to dry, and it keeps the sun out of your eyes.'], ['Running vest', 'Two flasks and a phone, nothing that bounces.'], ['Long sleeves', 'For the cold start and the long way back.'], ['Trail shoes', 'Grip for the wet grass and the steep part.']] }],
  ['trc-chic', 'Incredibly chic', 'lists', chicCarousel, { title: 'Things I find incredibly chic', sub: 'A list, in no order', end: 'What’s on yours?', items: ['A handwritten note in the parcel.', 'Replying within the hour.', 'Linen napkins on a Tuesday.', 'Knowing when to say no.'] }],
  ['trc-redcard', 'Red card', 'opinions', redCardCarousel, { title: 'Things that deserve a red card', sub: 'In design, in business and in life. Swipe for the fouls.', end: 'Agree? Tell me in the comments', items: [['“Can you make the logo bigger?”', 'It’s the biggest thing on the page already.'], ['Unpaid test projects', 'A portfolio is the test. Pay for the rest.'], ['Five fonts on one page', 'Two is a pairing. Five is a ransom note.'], ['“Quick call?” at 6 pm', 'Nothing is quick at 6 pm.']] }],
  ['trc-checking', 'Just checking', 'opinions', checkingCarousel, { lead: 'Just checking if…', title: 'you needed this today', end: 'Consider this your sign.', items: ['you followed up with that lead', 'you took a real lunch break', 'you saved that idea somewhere', 'you’re proud of how far you’ve come'] }],
  ['trc-rules', 'Golden rules', 'opinions', rulesCarousel, { title: 'The golden rules I don’t believe in', end: 'Which one do you break?', items: [['Post every single day', 'Post when you have something worth saying.'], ['Never show your face', 'People follow people. Show up.'], ['Always use 30 hashtags', 'Three good ones and a clear caption.'], ['Go viral or go home', 'Ten people who care beat a million who scroll.']] }],
  ['trc-gift', 'Gift guide', 'lists', giftCarousel, { title: 'the gift guide', sub: 'For the one who has everything', end: 'Save this for later', items: [['Linen robe', '$84', 'Soft from the first wash, and it only gets better.'], ['Ceramic mug', '$28', 'Handmade, a little different every time.'], ['Candle', '$36', 'Fig and cedar. Smells like a cabin.'], ['Silk scrunchie', '$18', 'No creases, no breaks, every color.']] }],
  ['trc-lately', 'Life lately', 'photos', latelyCarousel, { title: 'my life lately', dates: ['03.10', '11.10', '24.10'], end: 'more soon', items: [['03.10.26', 'first coffee on the balcony this year'], ['11.10.26', 'the market, again'], ['17.10.26', 'a long walk with no plan'], ['24.10.26', 'dinner that went on till midnight']] }],
  ['trc-said', 'Said out loud', 'opinions', saidCarousel, { title: 'Things I’ve said out loud as a designer', by: '— me, every week', end: 'Which one have you said?', items: ['Can we make the logo smaller?', 'It looked better on my screen.', 'Just one more round of changes.', 'I’ll know it when I see it.'] }],
]);

export const TRENDS_TEMPLATES = kit.templates;
export const TRENDS_CAROUSELS = kit.carousels;
