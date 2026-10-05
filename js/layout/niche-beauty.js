// Layouts: the Beauty & makeup kit. Posts, stories and carousels for makeup artists, skincare
// brands, salons, lash and brow studios and nail techs: launches, before and afters, prices,
// bookings, reviews, tips and giveaways, in soft serif and script type, on Hueloop's pastel,
// peach, gold and velvet backgrounds, with sample pictures made for the kit (samples/beauty-*).

import { txt, pic, box, ico, stack, handleLine, counter, swipe } from './tpl-kit.js';
import { gridRects } from './collages.js';
import { fitText } from './draw.js';
import { kitStyle, wordBehind } from './niche-kit.js';

/** The kit's own sample pictures (Hueloop renders: pearls, a cream jar, a serum drop…). */
export const BEAUTY_SAMPLES = ['beauty-pearls', 'beauty-jar', 'beauty-serum', 'beauty-bubbles', 'beauty-nude', 'beauty-gold', 'beauty-blush', 'beauty-oil'];

/** The kit's fonts, loaded the first time one of its templates is used. */
export const BEAUTY_FONTS = [['playfair', 400], ['playfair', 500], ['playfair', 400, true], ['cormorant', 500], ['cormorant', 500, true], ['bodoni', 400], ['bodoni', 400, true], ['greatvibes', 400], ['montserrat', 400], ['montserrat', 500], ['montserrat', 600]];

export const BEAUTY_BGS = ['aura-cotton-candy', 'peach-mesh', 'aura-sakura', 'quiet-gold', 'champagne-drape', 'soft-pastel', 'terracotta-dunes', 'aura-golden-hour', 'velvet-dusk', 'true-black'];

// Type: a soft display serif, an italic for the words that sing, a script for a flourish, and wide
// small caps for labels.
const SERIF = { font: 'playfair', weight: 400, lh: 1.02, spacing: -0.01 };
const ITALIC = { font: 'playfair', weight: 400, italic: true, lh: 1.04 };
const DIDONE = { font: 'bodoni', weight: 400, lh: 0.9, spacing: -0.02 };
const SOFT = { font: 'cormorant', weight: 500, italic: true, lh: 1.08 };
const SCRIPT = { font: 'greatvibes', weight: 400, lh: 1.0 };
const CAPS = { font: 'montserrat', weight: 600, size: 24, upper: true, spacing: 0.28 };
const TEXT = { font: 'montserrat', weight: 400, size: 30, lh: 1.5 };

// A warm paper card for lists, prices and notes.
const CARD = '#fbf6f1';
const CARD_INK = '#2b2124';
const CARD_MUTED = '#7b6b6f';

/** A rounded button (Book now, Shop now). */
const button = (T, role, text, o = {}) => txt(T, role, text, { font: 'montserrat', weight: 600, size: 24, upper: true, spacing: 0.2, color: T.onAccent, bgMode: 'box', bg: T.accent, bgRadius: 1, bgPad: 0.95, hug: true, ...o });
/** A small label on a photo (Before, After, Look 01). */
const tag = (T, role, text, r, o = {}) => txt(T, role, text, { font: 'montserrat', weight: 600, size: 20, upper: true, spacing: 0.22, color: CARD_INK, bgMode: 'box', bg: CARD, bgRadius: 1, bgPad: 0.7, hug: true, x: r.x + 22 * T.u, top: r.y + 22 * T.u, ...o });
/** Move text boxes to a column (x, width), measuring their text again for the new width. */
function place(T, els, x, w) {
  for (const el of els) {
    el.x = x;
    el.w = w;
    fitText(el, T.tokens);
  }
}
/** A thin line. */
const hair = (T, role, x, y, w, o = {}) => box(T, role, { kind: 'line', fill: o.color || T.ink, opacity: o.opacity ?? 0.3, x, y, w, h: Math.max(2, 2 * T.u) });
/** Five (or n) stars in a row, centered on cx or starting at x. */
function stars(T, { cx, x, cy, size = 40, n = 5, color = T.accent }) {
  const s = size * T.u;
  const gap = s * 0.25;
  const w = n * s + (n - 1) * gap;
  const x0 = cx != null ? cx - w / 2 : x;
  return Array.from({ length: n }, (_, i) => ico(T, `star${i + 1}`, 'star', { size, filled: true, color, x: x0 + i * (s + gap), cy }));
}
/** Two words on one line in two faces ("Get the" + script "look"); returns both, laid from x. */
function duo(T, [a, b], { x, size = 88, size2 = 130, color2 = T.accent, align = 'left', cx, face = SERIF } = {}) {
  let t1 = txt(T, 'title', a, { ...face, size, hug: true, x: x ?? 0 });
  let t2 = txt(T, 'title2', b, { ...SCRIPT, size: size2, color: color2, hug: true, x: 0 });
  const gap = 14 * T.u;
  let w = t1.w + gap + t2.w;
  // Smaller where the line would run past the page's margin (a wide font of your brand's).
  const room = align === 'center' ? T.W - 2 * T.m : T.right - (x ?? T.m);
  if (w > room) {
    const k = (room / w) * 0.98;
    t1 = txt(T, 'title', a, { ...face, size: size * k, hug: true, x: x ?? 0 });
    t2 = txt(T, 'title2', b, { ...SCRIPT, size: size2 * k, color: color2, hug: true, x: 0 });
    w = t1.w + gap + t2.w;
  }
  const x0 = align === 'center' ? cx - w / 2 : x;
  t1.x = x0;
  t2.x = x0 + t1.w + gap;
  return [t1, t2];
}
/** Put a duo on a line at y (top of the first word); the script sits on its baseline. */
function placeDuo([t1, t2], y) {
  t1.y = y;
  t1.anchor = 'top';
  t2.y = y + t1.h * 0.86 - t2.h * 0.8;
  t2.anchor = 'top';
  return { top: Math.min(t1.y, t2.y), bottom: Math.max(t1.y + t1.h, t2.y + t2.h * 0.9) };
}
/** A duo as one block for stack(): its height is the first word's. */
const duoBlock = (d) => ({ h: d[0].h, set y(v) { placeDuo(d, v); }, get y() { return d[0].y; } });

// On a background with no color of its own to borrow, the kit's accent: deep rose, or rose gold on dark.
const kit = { niche: 'beauty', cat: 'niche', fonts: BEAUTY_FONTS, samples: BEAUTY_SAMPLES, accent: { light: '#a8455e', dark: '#e8b8a2' } };

// ---------------------------------------------------------------- single pages

// The kit's type as a style for the shared blueprints.
const KS = kitStyle({ display: DIDONE, italic: ITALIC, script: SCRIPT, label: CAPS, text: TEXT, strong: { font: 'montserrat', weight: 600 }, num: SERIF, frame: 'pill', radius: 30, card: CARD, cardInk: CARD_INK });

export const BEAUTY_TEMPLATES = [
  {
    id: 'b-glow', name: 'Word behind', tag: 'launch', bgs: ['peach-mesh', 'aura-cotton-candy', 'champagne-drape', 'aura-sakura'],
    build(T) {
      return wordBehind(T, KS, { label: 'New in · vitamin C', word: 'Glow', script: 'from within', body: 'Serum · 30 ml · for every skin type', cta: 'Shop now', k: 2 });
    },
  },
  {
    id: 'b-launch', name: 'New in', tag: 'launch', bgs: ['aura-cotton-candy', 'peach-mesh', 'quiet-gold', 'velvet-dusk'],
    build(T) {
      const { W, u, m } = T;
      const label = txt(T, 'label', 'New in', { ...CAPS, color: T.accent });
      const sub = txt(T, 'body', 'Vitamin C serum · 30 ml', { ...CAPS, size: 22, color: T.muted });
      if (T.tall) {
        const title = txt(T, 'title', 'Glow Serum', { ...SERIF, size: 150, align: 'center', lh: 0.95 });
        label.align = 'center';
        sub.align = 'center';
        const top = stack([label, title], { top: T.top, gaps: [22 * u] });
        const cta = button(T, 'cta', 'Shop now', { cx: W / 2 });
        const low = stack([sub, cta], { bottom: T.bottom, gaps: [30 * u] });
        const y = top.bottom + 56 * u;
        const ah = low.top - 56 * u - y;
        const aw = Math.min(W - 2 * m, ah * 0.74);
        const photo = pic(T, 'photo', { shape: 'arch', x: (W - aw) / 2, y, w: aw, h: ah, k: 2 });
        const spark = ico(T, 'sparkle', 'sparkle', { size: 64, filled: true, color: T.accent, cx: (W - aw) / 2 + 20 * u, cy: y + ah * 0.18 });
        return [label, title, photo, spark, sub, cta];
      }
      const aw = W * (T.wide ? 0.32 : 0.44);
      const photo = pic(T, 'photo', { shape: 'arch', x: W - m - aw, y: T.top, w: aw, h: T.bottom - T.top, k: 2 });
      const x = m;
      const w = W - 2 * m - aw - 50 * u;
      const title = txt(T, 'title', 'Glow\nSerum', { ...SERIF, size: T.wide ? 120 : 136, lh: 0.95, x, w });
      const cta = button(T, 'cta', 'Shop now', { x });
      place(T, [label, sub], x, w);
      stack([label, title, sub, cta], { middle: (T.top + T.bottom) / 2, gaps: [24 * u, 30 * u, 44 * u] });
      const spark = ico(T, 'sparkle', 'sparkle', { size: 60, filled: true, color: T.accent, cx: photo.x + 16 * u, cy: photo.y + photo.h * 0.2 });
      return [photo, spark, label, title, sub, cta];
    },
  },
  {
    id: 'b-before-after', name: 'Before & after', tag: 'results', pro: true, photos: 2, bgs: ['soft-pastel', 'champagne-drape', 'aura-sakura', 'true-black'],
    build(T) {
      const { W, u, m } = T;
      const title = txt(T, 'title', 'The glow up', { ...ITALIC, size: T.wide ? 84 : 110, align: 'center', top: T.top });
      const cap = txt(T, 'body', 'Hydrafacial · one session', { ...CAPS, color: T.muted, align: 'center', bottom: T.bottom });
      const a = { x: m, y: title.y + title.h + 44 * u, w: W - 2 * m, h: 0 };
      a.h = cap.y - 44 * u - a.y;
      const [r1, r2] = gridRects(a, T.tall ? 1 : 2, T.tall ? 2 : 1, T.tall ? [[0, 0], [0, 1]] : [[0, 0], [1, 0]], 16 * u);
      const p1 = pic(T, 'photo', { ...r1, radius: 28, k: 6 });
      const p2 = pic(T, 'photo2', { ...r2, radius: 28, k: 1 });
      return [title, p1, p2, tag(T, 'before', 'Before', r1), tag(T, 'after', 'After', r2), cap];
    },
  },
  {
    id: 'b-get-look', name: 'Get the look', tag: 'tips', bgs: ['peach-mesh', 'aura-cotton-candy', 'soft-pastel', 'aura-golden-hour'],
    build(T) {
      const { W, u, m } = T;
      const items = [['Skin tint', 'Sheer and dewy, shade 03'], ['Cream blush', 'Tapped high on the cheeks'], ['Brow gel', 'Brushed up and set'], ['Lip oil', 'Rose, two coats']];
      let photo;
      let x;
      let w;
      if (T.tall) {
        photo = pic(T, 'photo', { x: m, y: T.top, w: W - 2 * m, h: (T.bottom - T.top) * 0.42, radius: 30, k: 5 });
        x = m;
        w = W - 2 * m;
      } else {
        const pw = W * (T.wide ? 0.4 : 0.44);
        photo = pic(T, 'photo', { x: m, y: T.top, w: pw, h: T.bottom - T.top, radius: 30, k: 5 });
        x = m + pw + 56 * u;
        w = W - x - m;
      }
      const head = duo(T, ['Get the', 'look'], { x, size: T.wide ? 72 : 84, size2: T.wide ? 110 : 128 });
      const rows = [];
      const out = [];
      items.forEach(([name, note], i) => {
        const num = txt(T, `num${i + 1}`, `0${i + 1}`, { ...ITALIC, size: 40, color: T.accent, x, w: 70 * u });
        const n = txt(T, `item${i + 1}`, name, { font: 'montserrat', weight: 600, size: T.tall ? 36 : 30, x: x + 76 * u, w: w - 76 * u });
        const d = txt(T, `note${i + 1}`, note, { ...TEXT, size: T.tall ? 28 : 24, color: T.muted, x: x + 76 * u, w: w - 76 * u });
        rows.push({ num, n, d, h: n.h + 4 * u + d.h });
        out.push(num, n, d);
      });
      const top = T.tall ? photo.y + photo.h + 56 * u : null;
      const blocks = [duoBlock(head), ...rows.map((r) => ({ h: r.h, set y(v) { r.n.y = v; r.num.y = v - 4 * u; r.d.y = v + r.n.h + 4 * u; } }))];
      stack(blocks, top != null ? { top, gaps: [40 * u, 30 * u] } : { middle: (T.top + T.bottom) / 2, gaps: [40 * u, 30 * u] });
      return [photo, ...head, ...out];
    },
  },
  {
    id: 'b-routine', name: 'AM / PM routine', tag: 'tips', bgs: ['aura-sakura', 'cloud-dancer', 'peach-mesh', 'soft-horizon'],
    build(T) {
      const { W, H, u, m } = T;
      const cols = [['AM', ['Gentle cleanser', 'Vitamin C', 'Moisturiser', 'SPF 50']], ['PM', ['Oil cleanse', 'Exfoliant', 'Retinol', 'Night cream']]];
      const title = txt(T, 'title', 'My skin routine', { ...SERIF, size: T.wide ? 76 : 96, align: T.tall ? 'center' : 'left' });
      const sub = txt(T, 'body', 'morning & night', { ...SOFT, size: 44, color: T.muted, align: T.tall ? 'center' : 'left' });
      let photo;
      let area;
      if (T.tall) {
        stack([title, sub], { top: T.top, gaps: [8 * u] });
        const d = W * 0.46;
        photo = pic(T, 'photo', { shape: 'circle', x: (W - d) / 2, y: sub.y + sub.h + 50 * u, w: d, h: d, k: 0 });
        area = { x: m, y: photo.y + d + 60 * u, w: W - 2 * m, h: T.bottom - photo.y - d - 60 * u };
      } else if (T.wide) {
        const d = Math.min(H - 2 * T.top, W * 0.34);
        photo = pic(T, 'photo', { shape: 'circle', x: m, y: (H - d) / 2, w: d, h: d, k: 0 });
        const x = m + d + 60 * u;
        place(T, [title, sub], x, W - x - m);
        stack([title, sub], { top: T.top, gaps: [4 * u] });
        area = { x, y: sub.y + sub.h + 30 * u, w: W - x - m, h: T.bottom - sub.y - sub.h - 30 * u };
      } else {
        const d = W * 0.26;
        photo = pic(T, 'photo', { shape: 'circle', x: W - m - d, y: T.top, w: d, h: d, k: 0 });
        place(T, [title, sub], m, W - 2 * m - d - 30 * u);
        stack([title, sub], { middle: T.top + d / 2, gaps: [6 * u] });
        area = { x: m, y: T.top + d + 60 * u, w: W - 2 * m, h: T.bottom - T.top - d - 60 * u };
      }
      const out = [title, sub, photo];
      const gap = 50 * u;
      const cw = (area.w - gap) / 2;
      cols.forEach(([when, steps], c) => {
        const x = area.x + c * (cw + gap);
        const head = txt(T, `when${c + 1}`, when, { ...ITALIC, size: T.wide ? 64 : 80, color: T.accent, x, w: cw });
        const rows = steps.map((s, i) => txt(T, `step${c * 4 + i + 1}`, `${i + 1}  ${s}`, { font: 'montserrat', weight: 500, size: T.wide ? 24 : 28, x, w: cw }));
        const rowGap = Math.min(40 * u, (area.h - head.h - 20 * u - rows.reduce((s, r) => s + r.h, 0)) / 4);
        stack([head, ...rows], { top: area.y, gaps: [20 * u, rowGap] });
        out.push(head, ...rows);
        rows.slice(0, -1).forEach((r, i) => out.push(hair(T, `rule${c * 4 + i + 1}`, x, r.y + r.h + rowGap / 2, cw, { opacity: 0.18 })));
      });
      return out;
    },
  },
  {
    id: 'b-price-list', name: 'Price list', tag: 'services', bgs: ['champagne-drape', 'aura-cotton-candy', 'terracotta-dunes', 'true-black'],
    build(T) {
      const { W, u, m } = T;
      const services = [['Classic lashes', '$60'], ['Hybrid lashes', '$75'], ['Volume lashes', '$90'], ['Lash lift & tint', '$55'], ['Brow lamination', '$50'], ['Brow shape & tint', '$35']];
      const d = (T.wide ? 120 : 150) * u;
      let card;
      let photo;
      if (T.wide) {
        const aw = W * 0.3;
        photo = pic(T, 'photo', { shape: 'arch', x: W - m - aw, y: T.top, w: aw, h: T.bottom - T.top, k: 4 });
        card = { x: m, y: T.top, w: W - 2 * m - aw - 40 * u, h: T.bottom - T.top };
      } else {
        card = { x: m, y: T.top + d / 2, w: W - 2 * m, h: T.bottom - T.top - d / 2 };
        photo = pic(T, 'photo', { shape: 'circle', x: (W - d) / 2, y: T.top, w: d, h: d, k: 4, border: 8, borderColor: CARD });
      }
      const bg = box(T, 'card', { fill: CARD, radius: 36, shadow: 0.35, ...card });
      const p = (T.wide ? 44 : 60) * u;
      const x = card.x + p;
      const w = card.w - 2 * p;
      const center = !T.wide;
      const label = txt(T, 'label', 'Lash & brow studio', { ...CAPS, size: 22, color: CARD_MUTED, align: center ? 'center' : 'left', x, w });
      const title = txt(T, 'title', 'Price list', { ...SERIF, size: T.wide ? 70 : T.tall ? 100 : 84, color: CARD_INK, align: center ? 'center' : 'left', x, w });
      const foot = txt(T, 'body', 'Book through the link in bio', { ...CAPS, size: 22, color: CARD_MUTED, align: center ? 'center' : 'left', x, w });
      const top = T.wide ? card.y + p : photo.y + d + 30 * u;
      stack([label, title], { top, gaps: [14 * u] });
      foot.y = card.y + card.h - p - foot.h;
      const listTop = title.y + title.h + 40 * u;
      const rowH = (foot.y - 30 * u - listTop) / services.length;
      const fs = Math.min(T.tall ? 34 : 30, (rowH / u) * 0.42);
      const out = [bg, photo, label, title];
      services.forEach(([name, price], i) => {
        const y = listTop + i * rowH;
        const n = txt(T, `service${i + 1}`, name, { font: 'montserrat', weight: 500, size: fs, color: CARD_INK, x, w: w * 0.72, middle: y + rowH / 2 });
        const pr = txt(T, `price${i + 1}`, price, { ...SERIF, size: fs * 1.15, color: CARD_INK, align: 'right', x: x + w * 0.72, w: w * 0.28, middle: y + rowH / 2 });
        out.push(n, pr);
        if (i < services.length - 1) out.push(hair(T, `rule${i + 1}`, x, y + rowH, w, { color: CARD_INK, opacity: 0.12 }));
      });
      return [...out, foot];
    },
  },
  {
    id: 'b-booking', name: 'Now booking', tag: 'services', bgs: ['aura-cotton-candy', 'quiet-gold', 'peach-mesh', 'velvet-dusk'],
    build(T) {
      const { W, u, m } = T;
      const days = ['Mon', 'Tue', 'Wed', 'Thu', 'Fri', 'Sat', 'Sun'];
      const open = [1, 0, 1, 1, 0, 1, 0];
      let photo;
      let x;
      let w;
      let center;
      if (T.wide) {
        const pw = W * 0.34;
        photo = pic(T, 'photo', { x: m, y: T.top, w: pw, h: T.bottom - T.top, radius: 30, k: 7 });
        x = m + pw + 56 * u;
        w = W - x - m;
        center = false;
      } else {
        x = m;
        w = W - 2 * m;
        center = true;
      }
      const head = duo(T, ['Now booking', 'Oct'], { x, cx: x + w / 2, align: center ? 'center' : 'left', size: T.wide ? 70 : 90, size2: T.wide ? 100 : 130 });
      const note = txt(T, 'body', 'Open days this week', { ...CAPS, size: 22, color: T.muted, align: center ? 'center' : 'left', x, w });
      const cta = button(T, 'cta', 'Book via link in bio', center ? { cx: W / 2 } : { x });
      const tw = (w - 6 * 12 * u) / 7;
      const th = Math.min(tw * 1.35, 170 * u);
      const tiles = { h: th };
      const out = [];
      if (T.wide) {
        stack([duoBlock(head), note, tiles, cta], { middle: (T.top + T.bottom) / 2, gaps: [30 * u, 26 * u, 44 * u] });
      } else {
        const top = placeDuo(head, T.top);
        const low = stack([note, tiles, cta], { bottom: T.bottom, gaps: [24 * u, 50 * u] });
        const y = top.bottom + 44 * u;
        photo = pic(T, 'photo', { x: m, y, w: W - 2 * m, h: low.top - 50 * u - y, radius: 30, k: 7 });
      }
      days.forEach((dname, i) => {
        const r = { x: x + i * (tw + 12 * u), y: tiles.y, w: tw, h: th };
        const on = open[i];
        out.push(box(T, `day-bg${i + 1}`, on ? { fill: T.accent, radius: 22, ...r } : { fill: 'none', stroke: 2, strokeColor: T.ink, radius: 22, opacity: 0.4, ...r }));
        const col = on ? T.onAccent : T.ink;
        const dn = txt(T, `day${i + 1}`, dname, { font: 'montserrat', weight: 600, size: 18, upper: true, spacing: 0.12, color: col, align: 'center', x: r.x, w: r.w, opacity: on ? 1 : 0.55 });
        const dt = txt(T, `date${i + 1}`, String(12 + i), { ...SERIF, size: Math.min(46, (tw / u) * 0.42), color: col, align: 'center', x: r.x, w: r.w, opacity: on ? 1 : 0.55 });
        stack([dn, dt], { middle: r.y + r.h / 2, gaps: [8 * u] });
        // An open day's text follows the accent when the background changes (see setDayOpen).
        if (on) dn.auto = dt.auto = 'onAccent';
        out.push(dn, dt);
      });
      return [photo, ...head, note, ...out, cta];
    },
  },
  {
    id: 'b-offer', name: 'Offer', tag: 'launch', pro: true, bgs: ['true-black', 'aura-golden-hour', 'aura-cotton-candy', 'velvet-dusk'],
    build(T) {
      const { W, u, m } = T;
      const pw = T.tall ? 0 : W * (T.wide ? 0.26 : 0.34);
      const colW = T.tall ? W - 2 * m : W - 2 * m - pw - 50 * u;
      // "20% off" on one line, as big as the column lets it be.
      const line = (k) => [txt(T, 'title', '20', { ...DIDONE, size: (T.tall ? 330 : T.wide ? 250 : 280) * k, hug: true }), txt(T, 'title2', '% off', { ...ITALIC, size: (T.tall ? 120 : T.wide ? 92 : 104) * k, hug: true })];
      let [big, pct] = line(1);
      const lw = () => big.w + 10 * u + pct.w;
      if (lw() > colW) [big, pct] = line(colW / lw());
      const label = txt(T, 'label', 'This week only', { ...CAPS, color: T.accent, align: T.tall ? 'center' : 'left', x: m, w: colW });
      const body = txt(T, 'body', 'All facials and peels', { ...SOFT, size: T.wide ? 48 : 58, color: T.muted, align: T.tall ? 'center' : 'left', x: m, w: colW });
      const code = txt(T, 'code', 'Code  GLOW20', { font: 'montserrat', weight: 600, size: 24, upper: true, spacing: 0.24, color: T.ink, bgMode: 'box', bg: '#ffffff', bgOpacity: T.dark ? 0.12 : 0.6, bgRadius: 1, bgPad: 0.95, hug: true });
      const row = { h: big.h };
      const setLine = (x, y) => {
        big.x = x;
        big.y = y;
        pct.x = x + big.w + 10 * u;
        pct.y = y + big.h * 0.78 - pct.h * 0.8;
      };
      if (T.tall) {
        const low = stack([label, row, body, code], { bottom: T.bottom, gaps: [10 * u, 10 * u, 44 * u] });
        setLine((W - lw()) / 2, row.y);
        code.x = (W - code.w) / 2;
        const h = low.top - 60 * u - T.top;
        const aw = Math.min(W - 2 * m, h * 0.66);
        const photo = pic(T, 'photo', { shape: 'arch', x: (W - aw) / 2, y: T.top, w: aw, h, k: 6 });
        return [photo, label, big, pct, body, code];
      }
      const photo = pic(T, 'photo', { shape: 'pill', x: W - m - pw, y: T.top, w: pw, h: T.bottom - T.top, k: 6 });
      code.x = m;
      stack([label, row, body, code], { middle: (T.top + T.bottom) / 2, gaps: [6 * u, 10 * u, 44 * u] });
      setLine(m, row.y);
      return [photo, label, big, pct, body, code];
    },
  },
  {
    id: 'b-review', name: 'Client love', tag: 'social', bgs: ['aura-sakura', 'champagne-drape', 'peach-mesh', 'soft-pastel'],
    build(T) {
      const { W, u, m } = T;
      const head = txt(T, 'title', 'Client love', { ...SCRIPT, size: T.wide ? 100 : T.tall ? 150 : 120, color: T.accent, align: 'center', top: T.top, lh: 0.9 });
      // A paper card with the review; the client's photo sits on its top edge.
      const cw = T.wide ? W * 0.62 : W - 2 * m;
      const p = (T.wide ? 50 : 70) * u;
      const x = (W - cw) / 2 + p;
      const w = cw - 2 * p;
      const d = (T.wide ? 110 : T.tall ? 190 : 150) * u;
      const st = stars(T, { cx: W / 2, cy: 0, size: T.wide ? 32 : T.tall ? 48 : 40 });
      const quote = txt(T, 'quote', 'My skin has never looked this good. The facial was so calm, and the glow lasted for days.', { ...SOFT, size: T.tall ? 80 : T.wide ? 46 : 56, color: CARD_INK, align: 'center', lh: 1.16, x, w });
      const name = txt(T, 'name', 'Amelia R.', { font: 'montserrat', weight: 600, size: 24, upper: true, spacing: 0.22, color: CARD_INK, align: 'center', x, w });
      const service = txt(T, 'body', 'Signature facial', { ...ITALIC, size: 30, color: CARD_MUTED, align: 'center', x, w });
      const starB = { h: st[0].h, set y(v) { st.forEach((s) => (s.y = v)); } };
      const inner = [starB, quote, name, service];
      const gaps = [36 * u, 44 * u, 8 * u];
      const ch = d / 2 + 30 * u + inner.reduce((sum, el) => sum + el.h, 0) + gaps.reduce((a, b) => a + b, 0) + p;
      const top = head.y + head.h + 30 * u + d / 2;
      const cy = top + Math.max(0, (T.bottom - top - ch) / 2);
      const card = box(T, 'card', { fill: CARD, radius: 36, shadow: 0.35, x: (W - cw) / 2, y: cy, w: cw, h: ch });
      const who = pic(T, 'photo', { shape: 'circle', x: W / 2 - d / 2, y: cy - d / 2, w: d, h: d, k: 6, border: 8, borderColor: CARD });
      stack(inner, { top: cy + d / 2 + 30 * u, gaps });
      return [head, card, who, ...st, quote, name, service];
    },
  },
  {
    id: 'b-tip', name: 'Beauty tip', tag: 'tips', bgs: ['cloud-dancer', 'aura-cotton-candy', 'peach-mesh', 'studio-backdrop'],
    build(T) {
      const { W, u, m } = T;
      const label = txt(T, 'label', 'Beauty tip no. 04', { ...CAPS, color: T.accent });
      const title = txt(T, 'title', 'Apply serum to damp skin', { ...SERIF, size: T.tall ? 118 : T.wide ? 78 : 88, lh: 1.02 });
      const body = txt(T, 'body', 'Damp skin drinks it in. Pat it on right after cleansing, then seal it with moisturiser.', { ...TEXT, size: T.tall ? 36 : T.wide ? 26 : 30, color: T.muted });
      const foot = handleLine(T, { font: 'montserrat', size: 22, upper: true, spacing: 0.2, color: T.muted });
      if (T.tall) {
        const photo = pic(T, 'photo', { x: m, y: T.top, w: W - 2 * m, h: (T.bottom - T.top) * 0.5, radius: 30, k: 2 });
        foot.y = T.bottom - foot.h;
        stack([label, title, body], { top: photo.y + photo.h + 60 * u, gaps: [24 * u, 28 * u] });
        return [photo, label, title, body, foot];
      }
      if (T.wide) {
        const aw = W * 0.3;
        const photo = pic(T, 'photo', { shape: 'arch', x: W - m - aw, y: T.top, w: aw, h: T.bottom - T.top, k: 2 });
        const w = W - 2 * m - aw - 60 * u;
        place(T, [label, title, body], m, w);
        stack([label, title, body], { middle: (T.top + T.bottom) / 2, gaps: [20 * u, 24 * u] });
        return [photo, label, title, body];
      }
      const d = W * 0.38;
      const photo = pic(T, 'photo', { shape: 'circle', x: W - m - d, y: T.top, w: d, h: d, k: 2 });
      stack([label, title, body], { bottom: T.bottom, gaps: [24 * u, 28 * u] });
      return [photo, label, title, body];
    },
  },
  {
    id: 'b-shades', name: 'Shade range', tag: 'launch', bgs: ['soft-pastel', 'champagne-drape', 'aura-sakura', 'true-black'],
    build(T) {
      const { W, u, m } = T;
      const shades = [['Petal', '#e8a3ab'], ['Rose', '#d7707e'], ['Berry', '#b8465c'], ['Wine', '#8e2a41'], ['Rust', '#b4553f'], ['Cocoa', '#7a4432']];
      const title = txt(T, 'title', 'Six new shades', { ...SERIF, size: T.tall ? 110 : T.wide ? 72 : 84, align: T.tall ? 'center' : 'left' });
      const label = txt(T, 'label', 'Lip velvet · $24', { ...CAPS, color: T.muted, align: T.tall ? 'center' : 'left' });
      const out = [];
      const swatches = (a, cols) => {
        const rows = Math.ceil(shades.length / cols);
        const gap = 22 * u;
        const cw = (a.w - gap * (cols - 1)) / cols;
        const nameH = 40 * u;
        const d = Math.min(cw, (a.h - (rows - 1) * gap) / rows - nameH);
        shades.forEach(([n, c], i) => {
          const cx = a.x + (i % cols) * (cw + gap) + cw / 2;
          const y = a.y + Math.floor(i / cols) * (d + nameH + gap);
          out.push(box(T, `shade${i + 1}`, { kind: 'circle', fill: c, shadow: 0.25, x: cx - d / 2, y, w: d, h: d }));
          out.push(txt(T, `shade-name${i + 1}`, n, { font: 'montserrat', weight: 600, size: 18, upper: true, spacing: 0.16, color: T.muted, align: 'center', x: cx - cw / 2, w: cw, top: y + d + 10 * u }));
        });
        return a.y + rows * (d + nameH) + (rows - 1) * gap;
      };
      if (T.tall) {
        title.y = T.top;
        label.y = T.bottom - label.h;
        const sw = { x: m, y: 0, w: W - 2 * m, h: 190 * u };
        sw.y = label.y - 50 * u - sw.h;
        const py = title.y + title.h + 50 * u;
        const photo = pic(T, 'photo', { x: m, y: py, w: W - 2 * m, h: sw.y - 50 * u - py, radius: 30, k: 6 });
        swatches(sw, 6);
        return [title, photo, ...out, label];
      }
      const pw = W * (T.wide ? 0.38 : 0.44);
      const photo = pic(T, 'photo', { x: m, y: T.top, w: pw, h: T.bottom - T.top, radius: 30, k: 6 });
      const x = m + pw + 56 * u;
      const w = W - x - m;
      place(T, [title, label], x, w);
      const cols = T.wide ? 6 : 3;
      const shH = T.wide ? 130 * u : Math.min(420 * u, (w / 3) * 2 + 120 * u);
      const sw = { x, y: 0, w, h: shH };
      stack([title, sw, label], { middle: (T.top + T.bottom) / 2, gaps: [44 * u, 40 * u] });
      swatches(sw, cols);
      return [photo, title, ...out, label];
    },
  },
  {
    id: 'b-ingredient', name: 'Key ingredient', tag: 'tips', bgs: ['aura-golden-hour', 'quiet-gold', 'soft-pastel', 'cloud-dancer'],
    build(T) {
      const { W, u, m } = T;
      const label = txt(T, 'label', 'Key ingredient', { ...CAPS, color: T.accent });
      const title = txt(T, 'title', 'Hyaluronic acid', { ...SERIF, size: T.tall ? 100 : T.wide ? 72 : 84, lh: 1.0 });
      const perks = ['Holds up to 1000× its weight in water', 'Plumps fine lines', 'Suits every skin type'];
      let x;
      let w;
      let photo;
      if (T.tall) {
        const d = W * 0.62;
        photo = pic(T, 'photo', { shape: 'circle', x: (W - d) / 2, y: T.top, w: d, h: d, k: 3 });
        x = m + 20 * u;
        w = W - 2 * m - 40 * u;
      } else {
        const d = Math.min(W * (T.wide ? 0.4 : 0.44), T.bottom - T.top);
        photo = pic(T, 'photo', { shape: 'circle', x: m, y: (T.top + T.bottom) / 2 - d / 2, w: d, h: d, k: 3 });
        x = m + d + 60 * u;
        w = W - x - m;
      }
      place(T, [label, title], x, w);
      const rows = perks.map((p, i) => txt(T, `perk${i + 1}`, p, { font: 'montserrat', weight: 500, size: T.wide ? 24 : 28, lh: 1.3, x: x + 56 * u, w: w - 56 * u }));
      const blocks = [label, title, ...rows];
      if (T.tall) stack(blocks, { top: photo.y + photo.h + 60 * u, gaps: [20 * u, 40 * u, 24 * u] });
      else stack(blocks, { middle: (T.top + T.bottom) / 2, gaps: [20 * u, 36 * u, 22 * u] });
      const checks = rows.map((r, i) => ico(T, `check${i + 1}`, 'checkCircle', { size: 36, color: T.accent, x, cy: r.y + 18 * u }));
      return [photo, label, title, ...rows, ...checks];
    },
  },
  {
    id: 'b-this-that', name: 'This or that', tag: 'social', photos: 2, bgs: ['aura-cotton-candy', 'peach-mesh', 'aura-sakura', 'soft-pastel'],
    build(T) {
      const { W, u, m } = T;
      const label = txt(T, 'label', 'Beauty edition', { ...CAPS, color: T.accent, align: 'center' });
      const title = txt(T, 'title', 'This or that?', { ...ITALIC, size: T.wide ? 84 : 104, align: 'center' });
      const foot = txt(T, 'body', 'Tell us in the comments', { ...CAPS, size: 22, color: T.muted, align: 'center', bottom: T.bottom });
      stack([label, title], { top: T.top, gaps: [16 * u] });
      const gap = 40 * u;
      const names = ['Glossy lips', 'Matte lips'];
      const nameH = 80 * u;
      const top = title.y + title.h + 50 * u;
      const bottom = foot.y - 40 * u - nameH;
      const aw = Math.min((W - 2 * m - gap) / 2, (bottom - top) * 0.72);
      const ah = Math.min(bottom - top, aw * 1.5);
      const y = top + (bottom - top - ah) / 2;
      const x0 = (W - (2 * aw + gap)) / 2;
      const out = [label, title];
      names.forEach((n, i) => {
        const x = x0 + i * (aw + gap);
        out.push(pic(T, i ? 'photo2' : 'photo', { shape: 'arch', x, y, w: aw, h: ah, k: i ? 6 : 2 }));
        out.push(txt(T, `choice${i + 1}`, n, { ...SERIF, size: T.wide ? 40 : 48, align: 'center', x, w: aw, top: y + ah + 20 * u }));
      });
      const d = 110 * u;
      out.push(box(T, 'or-bg', { kind: 'circle', fill: T.accent, shadow: 0.3, x: W / 2 - d / 2, y: y + ah / 2 - d / 2, w: d, h: d }));
      out.push(txt(T, 'or', 'or', { ...SCRIPT, size: 72, color: T.onAccent, align: 'center', x: W / 2 - d / 2, w: d, middle: y + ah / 2 + 4 * u }));
      return [...out, foot];
    },
  },
  {
    id: 'b-giveaway', name: 'Giveaway', tag: 'social', pro: true, bgs: ['aura-cotton-candy', 'quiet-gold', 'champagne-drape', 'velvet-dusk'],
    build(T) {
      const { W, u, m } = T;
      const steps = ['Follow {handle}', 'Like this post', 'Tag two friends'];
      let photo;
      let x;
      let w;
      if (T.tall) {
        x = m;
        w = W - 2 * m;
      } else {
        const pw = W * (T.wide ? 0.36 : 0.42);
        photo = pic(T, 'photo', { x: m, y: T.top, w: pw, h: T.bottom - T.top, radius: 30, k: 1 });
        x = m + pw + 56 * u;
        w = W - x - m;
      }
      const center = T.tall;
      const title = txt(T, 'title', 'Giveaway', { ...SCRIPT, size: T.tall ? 190 : T.wide ? 130 : 150, color: T.accent, align: center ? 'center' : 'left', x, w, lh: 0.9 });
      const sub = txt(T, 'body', 'Win our bestsellers set', { ...SERIF, size: T.tall ? 56 : 44, align: center ? 'center' : 'left', x, w });
      const date = txt(T, 'date', 'Ends Friday at 8 pm', { ...CAPS, size: 22, color: T.muted, align: center ? 'center' : 'left', x, w });
      const nd = (T.tall ? 60 : 52) * u;
      const rowW = center ? Math.min(w, 560 * u) : w;
      const rx = center ? (W - rowW) / 2 : x;
      const rows = steps.map((s, i) => txt(T, `step${i + 1}`, s, { font: 'montserrat', weight: 500, size: T.wide ? 26 : T.tall ? 36 : 30, x: rx + nd + 22 * u, w: rowW - nd - 22 * u }));
      const out = [];
      if (T.tall) {
        stack([title, sub], { top: T.top, gaps: [18 * u] });
        const low = stack([...rows, date], { bottom: T.bottom, gaps: [30 * u, 30 * u, 48 * u] });
        const y = sub.y + sub.h + 50 * u;
        photo = pic(T, 'photo', { x: m, y, w: W - 2 * m, h: low.top - 50 * u - y, radius: 30, k: 1 });
      } else {
        stack([title, sub, ...rows, date], { middle: (T.top + T.bottom) / 2, gaps: [16 * u, 44 * u, 24 * u, 24 * u, 40 * u] });
      }
      rows.forEach((r, i) => {
        out.push(box(T, `num-bg${i + 1}`, { kind: 'circle', fill: T.accent, x: rx, y: r.y + r.h / 2 - nd / 2, w: nd, h: nd }));
        out.push(txt(T, `num${i + 1}`, String(i + 1), { ...SERIF, size: 28, color: T.onAccent, align: 'center', x: rx, w: nd, middle: r.y + r.h / 2 }));
      });
      const gift = ico(T, 'gift', 'gift', { size: 58, color: T.accent, cx: photo.x + photo.w - 50 * u, cy: photo.y + 50 * u });
      return [photo, gift, title, sub, ...rows, ...out, date];
    },
  },
  {
    id: 'b-meet', name: 'Meet the artist', tag: 'social', bgs: ['peach-mesh', 'champagne-drape', 'aura-sakura', 'terracotta-dunes'],
    build(T) {
      const { W, u, m } = T;
      const facts = ['Eight years behind the chair', 'Bridal and editorial makeup', 'Studio and on location'];
      let photo;
      let x;
      let w;
      if (T.tall) {
        const aw = W * 0.64;
        photo = pic(T, 'photo', { shape: 'arch', x: (W - aw) / 2, y: T.top, w: aw, h: (T.bottom - T.top) * 0.5, k: 5 });
        x = m;
        w = W - 2 * m;
      } else {
        const aw = W * (T.wide ? 0.3 : 0.38);
        photo = pic(T, 'photo', { shape: 'arch', x: m, y: T.top, w: aw, h: T.bottom - T.top, k: 5 });
        x = m + aw + 60 * u;
        w = W - x - m;
      }
      const center = T.tall;
      const meet = txt(T, 'title2', 'Meet', { ...SCRIPT, size: T.wide ? 90 : 110, color: T.accent, align: center ? 'center' : 'left', x, w, lh: 0.8 });
      const name = txt(T, 'title', '{name}', { ...SERIF, size: T.wide ? 72 : 92, align: center ? 'center' : 'left', x, w });
      const role = txt(T, 'label', 'Makeup artist', { ...CAPS, color: T.muted, align: center ? 'center' : 'left', x, w });
      const rows = facts.map((f, i) => txt(T, `fact${i + 1}`, f, { ...ITALIC, size: T.tall ? 40 : 30, align: center ? 'center' : 'left', x: center ? x : x + 44 * u, w: center ? w : w - 44 * u }));
      const blocks = [meet, name, role, ...rows];
      if (T.tall) stack(blocks, { top: photo.y + photo.h + 44 * u, gaps: [0, 14 * u, 40 * u, 18 * u] });
      else stack(blocks, { middle: (T.top + T.bottom) / 2, gaps: [0, 14 * u, 40 * u, 18 * u] });
      const sparks = center ? [] : rows.map((r, i) => ico(T, `spark${i + 1}`, 'sparkle', { size: 28, filled: true, color: T.accent, x, cy: r.y + r.h / 2 }));
      return [photo, meet, name, role, ...rows, ...sparks];
    },
  },
  {
    id: 'b-quote', name: 'Beauty quote', tag: 'tips', photos: 0, bgs: ['aura-sakura', 'champagne-drape', 'velvet-dusk', 'peach-mesh'],
    build(T) {
      const { W, u } = T;
      const aw = Math.min(W * (T.wide ? 0.46 : 0.8), (T.bottom - T.top) * 0.7);
      const ah = Math.min(T.bottom - T.top, aw * (T.tall ? 1.6 : 1.3));
      const frame = box(T, 'frame', { kind: 'arch', fill: 'none', stroke: 2, strokeColor: T.ink, opacity: 0.45, x: (W - aw) / 2, y: (T.top + T.bottom) / 2 - ah / 2, w: aw, h: ah });
      const p = 70 * u;
      const x = frame.x + p;
      const w = aw - 2 * p;
      const spark = ico(T, 'sparkle', 'sparkle', { size: 54, filled: true, color: T.accent, cx: W / 2, cy: 0 });
      const quote = txt(T, 'quote', 'Glow is not a filter. It is a routine.', { ...SOFT, size: T.tall ? 124 : T.wide ? 80 : 100, align: 'center', lh: 1.04, x, w });
      const by = handleLine(T, { font: 'montserrat', size: 20, upper: true, spacing: 0.24, align: 'center', color: T.muted, x, w });
      const sparkB = { h: spark.h, set y(v) { spark.y = v; } };
      stack([sparkB, quote, by], { middle: frame.y + ah * 0.56, gaps: [36 * u, 40 * u] });
      return [frame, spark, quote, by];
    },
  },
  {
    id: 'b-lookbook', name: 'Lookbook', tag: 'launch', pro: true, photos: 3, bgs: ['champagne-drape', 'cloud-dancer', 'velvet-dusk', 'aura-sakura'],
    build(T) {
      const { W, u, m } = T;
      const label = txt(T, 'label', 'Bridal season', { ...CAPS, color: T.accent });
      const title = txt(T, 'title', 'The lookbook', { ...ITALIC, size: T.tall ? 110 : T.wide ? 80 : 92 });
      const looks = ['Soft glam', 'Editorial', 'Classic bride'];
      const gap = 16 * u;
      let a;
      let g;
      if (T.wide) {
        const tw = W * 0.3;
        place(T, [label, title], m, tw);
        stack([label, title], { middle: (T.top + T.bottom) / 2, gaps: [18 * u] });
        a = { x: m + tw + 40 * u, y: T.top, w: W - 2 * m - tw - 40 * u, h: T.bottom - T.top };
        g = { cols: [3, 2], rows: 2, cells: [[0, 0, 1, 2], [1, 0], [1, 1]] };
      } else {
        stack([label, title], { top: T.top, gaps: [14 * u] });
        const y = title.y + title.h + 44 * u;
        a = { x: m, y, w: W - 2 * m, h: T.bottom - y };
        g = T.tall ? { cols: 2, rows: [3, 2], cells: [[0, 0, 2, 1], [0, 1], [1, 1]] } : { cols: [3, 2], rows: 2, cells: [[0, 0, 1, 2], [1, 0], [1, 1]] };
      }
      const rects = gridRects(a, g.cols, g.rows, g.cells, gap);
      const out = [label, title];
      rects.forEach((r, i) => {
        out.push(pic(T, i ? `photo${i + 1}` : 'photo', { ...r, radius: 24, k: [5, 0, 6][i] }));
        out.push(tag(T, `look${i + 1}`, looks[i], r, { top: r.y + r.h - 22 * u - 44 * u }));
      });
      return out;
    },
  },
];

// ---------------------------------------------------------------- carousels


export const BEAUTY_CAROUSELS = [
  {
    id: 'bc-tutorial', name: 'Makeup tutorial', tag: 'tips', count: 7, bgs: ['peach-mesh', 'aura-cotton-candy', 'champagne-drape', 'aura-sakura'],
    cover(T) {
      const { W, H, u, m } = T;
      // The photo in an arch with the background around it; the title under it (wide: beside it).
      const w = T.wide ? W * 0.5 - m : W - 2 * m;
      const label = txt(T, 'label', 'Tutorial', { ...CAPS, color: T.accent, w, align: T.wide ? 'left' : 'center' });
      const title = txt(T, 'title', `Soft glam in ${Math.max(1, T.tokens.pages - 2)} steps`, { ...SERIF, size: T.wide ? 88 : T.square ? 90 : 116, lh: 0.98, w, align: T.wide ? 'left' : 'center' });
      const sw = swipe(T);
      let r;
      if (T.wide) {
        r = { x: W * 0.58, y: T.top, w: W * 0.42 - m, h: T.bottom - T.top };
        stack([label, title], { middle: (T.top + T.bottom) / 2, gaps: [22 * u] });
      } else {
        stack([label, title], { bottom: sw[0].y - 44 * u, gaps: [20 * u] });
        const hh = Math.max(H * 0.2, label.y - 44 * u - T.top);
        const aw = Math.min(W - 2 * m, hh * 0.8);
        r = { x: (W - aw) / 2, y: T.top, w: aw, h: hh };
      }
      const photo = pic(T, 'photo', { ...r, shape: 'arch', k: 1 });
      return [photo, label, title, ...sw];
    },
    content(T, k) {
      const { W, u, m } = T;
      const steps = [
        ['Prep the skin', 'Moisturiser everywhere, and a thin layer of primer where you get shiny.'],
        ['Even it out', 'Skin tint pressed in with a damp sponge. Build it only where you need it.'],
        ['Warm it up', 'Cream bronzer under the cheekbones and along the hairline, blended up.'],
        ['Define the eyes', 'A soft brown in the crease, then two coats of mascara.'],
        ['Finish', 'Blush high on the cheeks, a tinted balm, and a mist to set it all.'],
      ];
      const [head, text] = steps[(k - 1) % steps.length];
      const label = txt(T, 'label', `Step ${String(k).padStart(2, '0')}`, { ...CAPS, color: T.accent });
      const title = txt(T, 'title', head, { ...SERIF, size: T.wide ? 72 : T.tall ? 112 : 90 });
      const body = txt(T, 'body', text, { ...TEXT, size: T.wide ? 26 : T.tall ? 38 : 32, color: T.muted });
      if (T.tall || T.portrait) {
        const photo = pic(T, 'photo', { shape: 'arch', x: m, y: T.top, w: W - 2 * m, h: (T.bottom - T.top) * (T.tall ? 0.58 : 0.46), k: k + 1 });
        stack([label, title, body], { top: photo.y + photo.h + 50 * u, gaps: [18 * u, 22 * u] });
        return [counter(T), photo, label, title, body];
      }
      const pw = W * (T.wide ? 0.34 : 0.42);
      const photo = pic(T, 'photo', { shape: 'arch', x: m, y: T.top, w: pw, h: T.bottom - T.top, k: k + 1 });
      const x = m + pw + 56 * u;
      place(T, [label, title, body], x, W - x - m);
      stack([label, title, body], { middle: (T.top + T.bottom) / 2, gaps: [18 * u, 22 * u] });
      return [counter(T), photo, label, title, body];
    },
    end(T) {
      const { W, u } = T;
      const title = txt(T, 'title', 'Save it for your next look', { ...ITALIC, size: T.wide ? 88 : 104, align: 'center', x: W * 0.12, w: W * 0.76 });
      const handle = handleLine(T, { font: 'montserrat', size: 24, upper: true, spacing: 0.22, align: 'center', color: T.muted });
      const row = { h: 60 * u };
      stack([title, handle, row], { middle: (T.top + T.bottom) / 2, gaps: [30 * u, 60 * u] });
      const icons = ['heart', 'bookmark', 'send'].map((g, i) => ico(T, `act${i + 1}`, g, { size: 56, color: T.accent, cx: W / 2 + (i - 1) * 110 * u, cy: row.y + row.h / 2 }));
      return [title, handle, ...icons];
    },
  },
  {
    id: 'bc-routine', name: 'Skincare routine', tag: 'tips', count: 6, bgs: ['aura-sakura', 'soft-pastel', 'cloud-dancer', 'aura-golden-hour'],
    cover(T) {
      const { W, u, m } = T;
      const d = Math.min(W - 2 * m, (T.bottom - T.top) * 0.5) * (T.wide ? 0.9 : 0.8);
      const label = txt(T, 'label', 'Skincare', { ...CAPS, color: T.accent, align: T.wide ? 'left' : 'center' });
      const title = txt(T, 'title', 'My night routine', { ...SERIF, size: T.wide ? 88 : 110, align: T.wide ? 'left' : 'center', lh: 0.98 });
      if (T.wide) {
        const photo = pic(T, 'photo', { shape: 'circle', x: W - m - d, y: (T.H - d) / 2, w: d, h: d, k: 0 });
        place(T, [label, title], m, W - 2 * m - d - 60 * u);
        stack([label, title], { middle: T.H / 2, gaps: [20 * u] });
        return [photo, label, title, ...swipe(T)];
      }
      const photo = pic(T, 'photo', { shape: 'circle', x: (W - d) / 2, y: 0, w: d, h: d, k: 0 });
      stack([photo, label, title], { middle: (T.top + T.bottom) / 2 - 30 * u, gaps: [60 * u, 20 * u] });
      return [photo, label, title, ...swipe(T)];
    },
    content(T, k) {
      const { W, u, m } = T;
      const steps = [
        ['Cleanse', 'Gentle gel cleanser', 'Massage for a full minute, then rinse with lukewarm water.'],
        ['Tone', 'Hydrating toner', 'Press it in with your palms. No cotton pad needed.'],
        ['Treat', 'Retinol serum', 'A pea-sized drop, three nights a week to start.'],
        ['Moisturise', 'Barrier cream', 'Seal it all in, and don’t forget your neck.'],
      ];
      const [head, product, text] = steps[(k - 1) % steps.length];
      const num = txt(T, 'num', String(k).padStart(2, '0'), { ...DIDONE, size: T.wide ? 150 : 200, color: T.accent });
      const title = txt(T, 'title', head, { ...SERIF, size: T.wide ? 76 : T.tall ? 116 : 96 });
      const prod = txt(T, 'label', product, { ...CAPS, color: T.muted });
      const body = txt(T, 'body', text, { ...TEXT, size: T.wide ? 26 : T.tall ? 38 : 32, color: T.muted });
      const d = Math.min(W * (T.wide ? 0.3 : 0.36), (T.bottom - T.top) * 0.5);
      const photo = pic(T, 'photo', { shape: 'circle', x: W - m - d, y: T.top, w: d, h: d, k: k + 2 });
      const w = T.wide ? W - 2 * m - d - 60 * u : W - 2 * m;
      place(T, [num, title, prod, body], m, w);
      if (T.wide) stack([num, title, prod, body], { middle: (T.top + T.bottom) / 2, gaps: [10 * u, 16 * u, 26 * u] });
      else stack([num, title, prod, body], { bottom: T.bottom, gaps: [10 * u, 16 * u, 26 * u] });
      return [photo, counter(T), num, title, prod, body];
    },
    end(T) {
      const { u } = T;
      const title = txt(T, 'title', 'Your skin will thank you', { ...ITALIC, size: T.wide ? 88 : 106, align: 'center' });
      const handle = handleLine(T, { font: 'montserrat', size: 24, upper: true, spacing: 0.22, align: 'center', color: T.muted });
      stack([title, handle], { middle: (T.top + T.bottom) / 2, gaps: [34 * u] });
      return [title, handle];
    },
  },
  {
    id: 'bc-review', name: 'Product review', tag: 'social', count: 6, bgs: ['champagne-drape', 'peach-mesh', 'aura-cotton-candy', 'quiet-gold'],
    cover(T) {
      const { W, u, m } = T;
      const label = txt(T, 'label', 'Honest review', { ...CAPS, color: T.accent, align: T.wide ? 'left' : 'center' });
      const title = txt(T, 'title', 'Glow Serum', { ...SERIF, size: T.wide ? 96 : 116, align: T.wide ? 'left' : 'center' });
      if (T.wide) {
        const aw = W * 0.32;
        const photo = pic(T, 'photo', { shape: 'arch', x: W - m - aw, y: T.top, w: aw, h: T.bottom - T.top, k: 2 });
        const w = W - 2 * m - aw - 60 * u;
        place(T, [label, title], m, w);
        const row = { h: 40 * u };
        stack([label, title, row], { middle: T.H / 2, gaps: [18 * u, 30 * u] });
        return [photo, label, title, ...stars(T, { x: m, cy: row.y + row.h / 2 }), ...swipe(T)];
      }
      const row = { h: 40 * u };
      stack([label, title, row], { top: T.top, gaps: [14 * u, 24 * u] });
      const y = row.y + row.h + 50 * u;
      const aw = Math.min(W - 2 * m, (T.bottom - 90 * u - y) * 0.8);
      const photo = pic(T, 'photo', { shape: 'arch', x: (W - aw) / 2, y, w: aw, h: T.bottom - 90 * u - y, k: 2 });
      return [label, title, ...stars(T, { cx: W / 2, cy: row.y + row.h / 2 }), photo, ...swipe(T)];
    },
    content(T, k) {
      const { W, u, m } = T;
      const pages = [
        ['The good', 'check', ['Sinks in within a minute', 'No sticky feel under makeup', 'A little goes a long way']],
        ['Not for me', 'close', ['The pump can clog', 'Pricey for 30 ml']],
        ['How I use it', 'sparkle', ['Two drops, morning and night', 'On damp skin, before moisturiser', 'Always with SPF in the day']],
        ['The verdict', 'star', ['Glowier skin in two weeks', 'Would buy again']],
      ];
      const [head, glyph, items] = pages[(k - 1) % pages.length];
      const w = T.wide ? W * 0.62 : W - 2 * m;
      const title = txt(T, 'title', head, { ...ITALIC, size: T.wide ? 88 : T.tall ? 130 : 110, color: T.ink, w });
      const rows = items.map((it, i) => txt(T, `point${i + 1}`, it, { font: 'montserrat', weight: 500, size: T.wide ? 30 : T.tall ? 42 : 36, lh: 1.3, x: m + 70 * u, w: w - 70 * u }));
      stack([title, ...rows], { middle: (T.top + T.bottom) / 2, gaps: [50 * u, 30 * u] });
      const icons = rows.map((r, i) => ico(T, `icon${i + 1}`, glyph, { size: 40, filled: glyph !== 'check' && glyph !== 'close', color: T.accent, x: m, cy: r.y + 22 * u }));
      return [counter(T), title, ...rows, ...icons];
    },
    end(T) {
      const { W, u } = T;
      const score = txt(T, 'title', '9/10', { ...DIDONE, size: T.wide ? 200 : 260, align: 'center', color: T.accent });
      const body = txt(T, 'body', 'Worth it for dry, tired skin.', { ...SOFT, size: T.wide ? 52 : 62, align: 'center', x: W * 0.12, w: W * 0.76 });
      const cta = button(T, 'cta', 'Shop via link in bio', { cx: W / 2 });
      stack([score, body, cta], { middle: (T.top + T.bottom) / 2, gaps: [16 * u, 50 * u] });
      return [score, body, cta];
    },
  },
  {
    id: 'bc-services', name: 'Services menu', tag: 'services', count: 5, pro: true, bgs: ['champagne-drape', 'true-black', 'aura-sakura', 'terracotta-dunes'],
    cover(T) {
      const { W, u, m } = T;
      const label = txt(T, 'label', 'Services & prices', { ...CAPS, color: T.accent, align: 'center' });
      const title = txt(T, 'title', '{name}', { ...SERIF, size: T.wide ? 96 : 120, align: 'center', lh: 1.0 });
      const script = txt(T, 'title2', 'beauty studio', { ...SCRIPT, size: T.wide ? 84 : 100, color: T.accent, align: 'center' });
      if (T.wide) {
        const aw = W * 0.28;
        const photo = pic(T, 'photo', { shape: 'arch', x: m, y: T.top, w: aw, h: T.bottom - T.top, k: 4 });
        const x = m + aw + 60 * u;
        place(T, [label, title, script], x, W - x - m);
        stack([label, title, script], { middle: T.H / 2, gaps: [18 * u, 0] });
        return [photo, label, title, script, ...swipe(T)];
      }
      stack([label, title, script], { top: T.top, gaps: [16 * u, 0] });
      const y = script.y + script.h + 40 * u;
      const h = T.bottom - 90 * u - y;
      const aw = Math.min(W - 2 * m, h * 0.78);
      const photo = pic(T, 'photo', { shape: 'arch', x: (W - aw) / 2, y, w: aw, h, k: 4 });
      return [label, title, script, photo, ...swipe(T)];
    },
    content(T, k) {
      const { W, u, m } = T;
      const menus = [
        ['Lashes', [['Classic set', '$60'], ['Hybrid set', '$75'], ['Volume set', '$90'], ['Refill', '$40']]],
        ['Brows', [['Lamination', '$50'], ['Shape & tint', '$35'], ['Henna brows', '$45']]],
        ['Skin', [['Signature facial', '$85'], ['Hydrafacial', '$120'], ['Peel', '$70']]],
        ['Nails', [['Gel manicure', '$40'], ['Builder gel', '$55'], ['Nail art, per nail', '$5']]],
      ];
      const [head, items] = menus[(k - 1) % menus.length];
      let photo;
      let x;
      let w;
      let top;
      if (T.wide || T.square) {
        const pw = W * (T.wide ? 0.34 : 0.4);
        photo = pic(T, 'photo', { x: m, y: T.top, w: pw, h: T.bottom - T.top, radius: 30, k: k + 3 });
        x = m + pw + 56 * u;
        w = W - x - m;
      } else {
        photo = pic(T, 'photo', { x: m, y: T.top, w: W - 2 * m, h: (T.bottom - T.top) * (T.tall ? 0.42 : 0.36), radius: 30, k: k + 3 });
        x = m;
        w = W - 2 * m;
        top = photo.y + photo.h + 50 * u;
      }
      const title = txt(T, 'title', head, { ...ITALIC, size: T.wide ? 80 : 100, x, w });
      const rows = items.map(([n], i) => txt(T, `service${i + 1}`, n, { font: 'montserrat', weight: 500, size: T.wide ? 26 : 32, x, w: w * 0.72 }));
      const rowGap = (T.wide ? 26 : 34) * u;
      if (top != null) stack([title, ...rows], { top, gaps: [34 * u, rowGap] });
      else stack([title, ...rows], { middle: (T.top + T.bottom) / 2, gaps: [34 * u, rowGap] });
      const out = [photo, counter(T), title, ...rows];
      rows.forEach((r, i) => {
        out.push(txt(T, `price${i + 1}`, items[i][1], { ...SERIF, size: T.wide ? 32 : 38, align: 'right', x: x + w * 0.72, w: w * 0.28, middle: r.y + r.h / 2 }));
        out.push(hair(T, `rule${i + 1}`, x, r.y + r.h + rowGap / 2, w, { opacity: 0.2 }));
      });
      return out;
    },
    end(T) {
      const { W, u } = T;
      const cal = ico(T, 'icon', 'calendar', { size: 70, color: T.accent, cx: W / 2, cy: 0 });
      const title = txt(T, 'title', 'Book your visit', { ...SERIF, size: T.wide ? 96 : 116, align: 'center' });
      const body = txt(T, 'body', 'New clients get 10% off their first appointment.', { ...SOFT, size: T.wide ? 44 : 54, align: 'center', x: W * 0.12, w: W * 0.76, color: T.muted });
      const cta = button(T, 'cta', 'Link in bio', { cx: W / 2 });
      const calB = { h: cal.h, set y(v) { cal.y = v; } };
      stack([calB, title, body, cta], { middle: (T.top + T.bottom) / 2, gaps: [30 * u, 24 * u, 50 * u] });
      return [cal, title, body, cta, handleLine(T, { align: 'center', bottom: T.bottom, color: T.muted, font: 'montserrat', size: 22, upper: true, spacing: 0.2 })];
    },
  },
];

BEAUTY_TEMPLATES.forEach((t) => Object.assign(t, kit));
BEAUTY_CAROUSELS.forEach((c) => Object.assign(c, kit));
