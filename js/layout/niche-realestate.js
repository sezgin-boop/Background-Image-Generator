// Layouts: the Real estate kit, for agents, brokers and property managers.

import { kitStyle, makeKit, hero, offer, review, tip, list, gallery, meet, event, facts, announce, steps, tipsCarousel, showcaseCarousel, label, body, button, fillSize, hair, scrim } from './niche-kit.js';
import { txt, pic, box, stack, handleLine } from './tpl-kit.js';

export const REALESTATE = {
  id: 'realestate', name: 'Real estate', icon: 'city',
  blurb: 'For agents, brokers, property managers and holiday rentals.',
  tags: [{ id: 'all', label: 'All' }, { id: 'listings', label: 'Listings' }, { id: 'events', label: 'Open houses' }, { id: 'news', label: 'Sold & news' }, { id: 'tips', label: 'Tips' }, { id: 'social', label: 'Reviews & agent' }],
  bgs: ['cloud-dancer', 'studio-gray', 'soft-horizon', 'olive-grove', 'midnight-blue', 'quiet-gold', 'paper', 'blueprint-lines'],
  fonts: [['manrope', 400], ['manrope', 600], ['manrope', 700], ['manrope', 800], ['playfair', 400, true], ['playfair', 500]],
  samples: ['home-house', 'home-blocks', 'city-dusk', 'misty-mountains', 'ocean-calm', 'olive-grove', 'blue-ridge'],
  accent: { light: '#1d4ed8', dark: '#bfd3ff' },
  start: { single: 're-luxe', wide: 're-luxe', carousel: 'rec-tour', bg: 'cloud-dancer' },
};

const S = kitStyle({
  display: { font: 'manrope', weight: 800, lh: 1.0, spacing: -0.03 },
  italic: { font: 'playfair', weight: 400, italic: true, lh: 1.08 },
  script: { font: 'playfair', weight: 400, italic: true, lh: 1.0 },
  label: { font: 'manrope', weight: 700, size: 22, upper: true, spacing: 0.2 },
  text: { font: 'manrope', weight: 400, size: 30, lh: 1.45 },
  strong: { font: 'manrope', weight: 700 },
  num: { font: 'manrope', weight: 800, lh: 0.9, spacing: -0.05 },
  frame: 'rect', radius: 22,
  card: '#ffffff', cardInk: '#101828', cardMuted: '#5b6474',
});

// ---------------------------------------------------------------- the kit's own posters
// Quiet luxury, as agents post it now: a big photo with a fine inner frame, spaced small capitals,
// the address in an italic serif, the facts in a ruled row; and a "Sold" that fills the photo.

/** A luxury listing: the photo with a hairline frame inside it, the address, a ruled row of facts, the price. */
function luxe(T, S, C) {
  const { W, H, u, m } = T;
  const wide = T.wide;
  const r = wide ? { x: 0, y: 0, w: W * 0.56, h: H } : { x: 0, y: 0, w: W, h: H * (T.tall ? 0.52 : T.square ? 0.5 : 0.56) };
  const ph = pic(T, 'photo', { ...r, k: C.k ?? 0 });
  const inset = 26 * u;
  const frame = box(T, 'frame', { x: r.x + inset, y: r.y + inset, w: r.w - 2 * inset, h: r.h - 2 * inset, fill: 'none', stroke: 2, strokeColor: '#ffffff', opacity: 0.85 });
  const x = wide ? r.w + m : m;
  const w = wide ? W - x - m : W - 2 * m;
  const lab = label(T, S, 'label', C.label, { size: 20, spacing: 0.42, color: T.muted, x, w });
  const addr = txt(T, 'title', C.address, { ...S.italic, size: wide ? 66 : 80, lh: 1.04, color: T.ink, x, w });
  const area = label(T, S, 'area', C.area, { size: 20, spacing: 0.3, color: T.muted, x, w });
  const r1 = hair(T, 'rule1', x, 0, w, { opacity: 0.35 });
  const n = C.facts.length;
  const cw = w / n;
  const facts = [];
  C.facts.forEach(([v, k], i) => {
    facts.push(txt(T, `fact${i + 1}`, v, { ...S.display, size: wide ? 40 : 48, color: T.ink, align: 'center', x: x + i * cw, w: cw }));
    facts.push(txt(T, `factl${i + 1}`, k, { ...S.label, size: 16, spacing: 0.26, color: T.muted, align: 'center', x: x + i * cw, w: cw }));
  });
  const seps = Array.from({ length: n - 1 }, (_, i) => box(T, `sep${i + 1}`, { x: x + (i + 1) * cw - 1, y: 0, w: Math.max(2, 2 * u), h: 10, fill: T.ink, opacity: 0.25, auto: 'ink' }));
  const r2 = hair(T, 'rule2', x, 0, w, { opacity: 0.35 });
  const price = txt(T, 'price', C.price, { ...S.italic, size: wide ? 58 : 70, color: T.ink, x, w: w * 0.6 });
  const hd = handleLine(T, { ...S.label, size: 18, spacing: 0.24, color: T.muted, align: 'right', x: x + w * 0.62, w: w * 0.38 });
  const rowH = Math.max(...facts.map((f) => f.h)) * 2 + 20 * u;
  const row = { h: rowH + 40 * u, set y(v) {
    for (let i = 0; i < n; i++) {
      facts[i * 2].y = v + 20 * u;
      facts[i * 2 + 1].y = facts[i * 2].y + facts[i * 2].h + 6 * u;
    }
    seps.forEach((sp) => { sp.y = v + 24 * u; sp.h = rowH - 8 * u; });
  } };
  const line = (el) => ({ h: el.h, set y(v) { el.y = v; } });
  const priceRow = { h: price.h, set y(v) { price.y = v; hd.y = v + price.h - hd.h - 10 * u; } };
  const top = wide ? T.top : r.y + r.h + 44 * u;
  stack([lab, addr, area, line(r1), row, line(r2), priceRow], wide ? { middle: (T.top + T.bottom) / 2, gaps: [16 * u, 12 * u, 30 * u, 0, 0, 26 * u] } : { middle: (top + T.bottom) / 2, gaps: [14 * u, 10 * u, 26 * u, 0, 0, 22 * u] });
  return [ph, frame, lab, addr, area, r1, ...facts, ...seps, r2, price, hd];
}

/** Sold: the photo, shaded, with SOLD across it in spaced capitals, a corner sash and the story. */
function sold(T, S, C) {
  const { W, H, u, m } = T;
  const ph = pic(T, 'photo', { x: 0, y: 0, w: W, h: H, k: C.k ?? 1 });
  const shadeTop = scrim(T, 'shade-top', { x: 0, y: 0, w: W, h: H * 0.22 }, { from: 0.5, alpha: 0 });
  const shade = scrim(T, 'shade', { x: 0, y: H * 0.25, w: W, h: H * 0.75 }, { alpha: 0.82 });
  const colW = T.wide ? W * 0.6 : W - 2 * m;
  const word = String(C.word).toUpperCase();
  const big = txt(T, 'title', word, { ...S.display, size: Math.min(fillSize(T, { ...S.display, spacing: 0.08 }, word, colW), T.wide ? 260 : 320), spacing: 0.08, lh: 0.9, color: '#ffffff', x: m, w: colW });
  const lab = label(T, S, 'label', C.label, { size: 22, spacing: 0.34, color: '#ffffff', x: m, w: colW });
  const bd = txt(T, 'body', C.body, { ...S.text, size: T.wide ? 28 : 32, color: '#ffffff', opacity: 0.88, x: m, w: Math.min(colW, 820 * u) });
  const cta = button(T, S, 'cta', C.cta, { x: m });
  stack([lab, big, bd, cta], { bottom: T.bottom, gaps: [10 * u, 20 * u, 40 * u] });
  // A sash across the top right corner.
  const len = 520 * u;
  const th = 64 * u;
  const cx = W - 118 * u;
  const cy = 118 * u;
  const sash = box(T, 'sash', { x: cx - len / 2, y: cy - th / 2, w: len, h: th, fill: T.accent, rot: 45 });
  const st = txt(T, 'sash-text', C.sash, { ...S.label, size: 20, spacing: 0.22, color: T.onAccent, align: 'center', rot: 45, x: cx - len / 2, w: len });
  st.y = cy - st.h / 2;
  const hd = handleLine(T, { ...S.label, size: 20, color: '#ffffff', hug: true, x: m, top: T.top });
  return [ph, shadeTop, shade, lab, big, bd, cta, sash, st, hd];
}

const kit = makeKit(REALESTATE, S, [
  ['re-luxe', 'Luxury listing', 'listings', luxe, { label: 'Just listed', address: 'Seven Cedar Lane', area: 'Hillcrest · private garden · south-facing', facts: [['4', 'Bedrooms'], ['3', 'Bathrooms'], ['2,400', 'Sq ft']], price: '$1,250,000', k: 0 }, { bgs: ['cloud-dancer', 'quiet-gold', 'studio-gray', 'midnight-blue'] }],
  ['re-sold-big', 'Sold poster', 'news', sold, { label: 'Another one', word: 'Sold', body: 'Over the asking price in nine days, with twelve offers. Thinking of selling? Let’s talk.', cta: 'Free valuation', sash: 'Over asking', k: 1 }, { bgs: ['midnight-blue', 'cloud-dancer', 'studio-gray', 'quiet-gold'] }],

  ['re-listed', 'Just listed', 'listings', facts, { label: 'Just listed', title: '14 Linden Avenue', sub: 'A light-filled family home with a garden, close to schools and the park.', facts: [['$685k', 'Price', 'tag'], ['4', 'Bedrooms', 'check'], ['2', 'Bathrooms', 'check'], ['180 m²', 'Living space', 'plus']], k: 0 }],
  ['re-open', 'Open house', 'events', event, { label: 'Open house', day: '16', month: 'Sunday · March', title: '14 Linden Avenue', rows: [['clock', '11 am – 1 pm'], ['pin', 'Northside, near the park'], ['check', 'No appointment needed']], cta: 'Get directions', k: 0 }],
  ['re-sold', 'Sold', 'news', announce, { small: 'Another one', big: 'Sold', body: 'Over the asking price in 9 days. Thinking of selling? Let’s talk.', cta: 'Free valuation', k: 1 }],
  ['re-reduced', 'Price reduced', 'listings', offer, { label: 'Price reduced', big: '$20k', unit: 'less', body: 'on this sunny two-bed apartment', cta: 'Book a viewing', k: 2 }, { pro: true }],
  ['re-listing', 'Featured home', 'listings', hero, { label: 'Featured listing', title: 'The Garden House', sub: '3 beds · 2 baths · $540k', cta: 'Book a viewing', k: 0, size: 120 }],
  ['re-review', 'Client review', 'social', review, { head: 'Happy homeowners', quote: 'We found our dream home in three weeks. Honest advice, no pressure, and always one call away.', name: 'The Nguyen family', detail: 'Bought in May', k: 2 }],
  ['re-tip', 'Buyer tip', 'tips', tip, { label: 'Buyer tip', title: 'Get pre-approved first', body: 'Knowing your budget makes your offer stronger and your search faster.', k: 1 }],
  ['re-checklist', 'Moving checklist', 'tips', list, { head: ['Moving', 'checklist'], items: [['Book the movers', '6 weeks before'], ['Change your address', 'bank, post, work'], ['Set up utilities', 'power, water, internet'], ['Pack a first-night box', 'kettle, chargers, sheets']], check: true, k: 0 }],
  ['re-area', 'Neighbourhood', 'listings', gallery, { label: 'Why we love', title: 'Northside', italic: true, captions: ['Riverside walks', 'Morning coffee', 'Parks & schools'], k: 3 }, { photos: 3 }],
  ['re-agent', 'Meet your agent', 'social', meet, { hello: 'Meet', role: 'Licensed agent', facts: ['120 homes sold', 'Born and raised here', 'Answers the phone, always'], k: 1 }],
  ['re-sell', 'How to sell', 'tips', steps, { title: 'Selling in 3 steps', steps: ['A free valuation', 'Photos and a plan', 'Offers and a smooth close'], foot: 'Call or message any time', k: 2 }],
  ['re-market', 'Market update', 'news', facts, { label: 'Market update', title: 'Northside this month', facts: [['+4.2%', 'Prices', 'plus'], ['21 days', 'On the market', 'clock'], ['38', 'Homes sold', 'check'], ['102%', 'Of asking', 'tag']], k: 1 }, { pro: true }],
], [
  ['rec-tour', 'Property tour', 'listings', showcaseCarousel, { label: 'Take the tour', title: '14 Linden Avenue', items: [['The kitchen', 'Stone tops, a big island and garden views', ''], ['Living room', 'Tall windows, oak floors, a fireplace', ''], ['Main bedroom', 'A walk-in wardrobe and its own bathroom', ''], ['The garden', 'Sunny all afternoon, with a veggie patch', '']], end: 'Come and see it', endBody: 'Open house Sunday, 11 am – 1 pm.', cta: 'Book a viewing', k: 0 }],
  ['rec-buyer', 'First-home tips', 'tips', tipsCarousel, { label: 'First home', cover: (n) => `${n} tips for first-time buyers`, step: 'Tip', points: [['Know your budget', 'Add 5% for fees, moving and the first repairs.'], ['Visit twice', 'Once in the day, once in the evening.'], ['Check the light', 'North, south, east or west changes everything.'], ['Look past the paint', 'Paint is cheap; roofs and windows are not.'], ['Ask about the area', 'Plans for new roads or buildings nearby.']], end: 'Save these for your search', k: 1 }],
]);

export const REALESTATE_TEMPLATES = kit.templates;
export const REALESTATE_CAROUSELS = kit.carousels;
