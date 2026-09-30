// Layouts: the Travel kit, for travellers, guides, hotels and tour companies.

import { kitStyle, makeKit, hero, list, gallery, facts, schedule, announce, review, tip, quote, event, tipsCarousel, showcaseCarousel, label, body, fillSize } from './niche-kit.js';
import { txt, pic, box, stack, handleLine } from './tpl-kit.js';

export const TRAVEL = {
  id: 'travel', name: 'Travel', icon: 'globe',
  blurb: 'For travellers, travel creators, guides, hotels and tour companies.',
  tags: [{ id: 'all', label: 'All' }, { id: 'places', label: 'Places' }, { id: 'plans', label: 'Itineraries & budgets' }, { id: 'tips', label: 'Tips & packing' }, { id: 'stays', label: 'Stays & tours' }],
  bgs: ['ocean-calm', 'sunset-glow', 'misty-mountains', 'aura-golden-hour', 'olive-grove', 'soft-horizon', 'retro-sunset', 'cloud-dancer'],
  fonts: [['fraunces', 700], ['fraunces', 500, true], ['caveat', 700], ['outfit', 400], ['outfit', 600], ['outfit', 700]],
  samples: ['travel-globe', 'blue-ridge', 'ocean-calm', 'sunset-glow', 'misty-mountains', 'blue-sky', 'city-dusk', 'olive-grove'],
  accent: { light: '#0f766e', dark: '#7ee0d3' },
  start: { single: 'tv-postcard', wide: 'tv-postcard', carousel: 'tvc-places', bg: 'ocean-calm' },
};

const S = kitStyle({
  display: { font: 'fraunces', weight: 700, lh: 0.98, spacing: -0.02 },
  italic: { font: 'fraunces', weight: 500, italic: true, lh: 1.04 },
  script: { font: 'caveat', weight: 700, lh: 0.95 },
  label: { font: 'outfit', weight: 600, size: 24, upper: true, spacing: 0.22 },
  text: { font: 'outfit', weight: 400, size: 30, lh: 1.45 },
  strong: { font: 'outfit', weight: 600 },
  num: { font: 'fraunces', weight: 700, lh: 0.9, spacing: -0.04 },
  frame: 'rect', radius: 28,
  card: '#fffdf8', cardInk: '#1c2321', cardMuted: '#62706c',
});

// ---------------------------------------------------------------- the kit's own posters
// Warm and a little nostalgic: a postcard with a stamp and a postmark, and a vintage travel poster
// with a sun, an arched view and the place name in big spaced capitals.

/** Turn an element around a point (degrees). */
function turnAbout(el, cx, cy, deg) {
  const a = (deg * Math.PI) / 180;
  const ex = el.x + el.w / 2 - cx;
  const ey = el.y + el.h / 2 - cy;
  el.x = cx + ex * Math.cos(a) - ey * Math.sin(a) - el.w / 2;
  el.y = cy + ex * Math.sin(a) + ey * Math.cos(a) - el.h / 2;
  el.rot = (el.rot || 0) + deg;
}

/** A postcard: "Greetings from" in script, the place in big letters, a stamp with the photo, a postmark. */
function postcard(T, S, C) {
  const { W, H, u, m } = T;
  const place = String(C.place).toUpperCase();
  const colW = T.wide ? W * 0.5 : W - 2 * m;
  const greet = txt(T, 'script', C.greet, { ...S.script, size: T.wide ? 72 : 88, color: T.accent, x: m, w: colW, rot: -4 });
  const ti = txt(T, 'title', place, { ...S.display, size: Math.min(fillSize(T, { ...S.display, spacing: 0.02 }, place, colW), T.wide ? 220 : 280), lh: 0.9, spacing: 0.02, color: T.ink, x: m, w: colW });
  const sub = body(T, S, 'body', C.sub, { size: 28, x: m, w: colW });
  const hd = handleLine(T, { ...S.label, size: 20, color: T.muted, x: m, w: colW });
  // The stamp: a sheet with bitten edges and the photo inside it, turned a little.
  let sw;
  let cx;
  let cy;
  if (T.wide) {
    sw = Math.min(W * 0.3, (T.bottom - T.top) * 0.78);
    cx = W - m - sw * 0.62;
    cy = H / 2;
    stack([greet, ti, sub, hd], { middle: H / 2, gaps: [0, 24 * u, 30 * u] });
  } else {
    stack([greet, ti], { top: T.top, gaps: [0] });
    hd.y = T.bottom - hd.h;
    sub.y = hd.y - 24 * u - sub.h;
    const top = ti.y + ti.h + 40 * u;
    const room = sub.y - 40 * u - top;
    sw = Math.min(W * (T.square ? 0.46 : 0.62), room * 0.8);
    cx = W / 2 + 40 * u;
    cy = top + room / 2;
  }
  const sh = sw * 1.2;
  const pad = sw * 0.07;
  const sheet = box(T, 'stamp', { kind: 'stamp', fill: '#fffdf8', x: cx - sw / 2, y: cy - sh / 2, w: sw, h: sh, shadow: 0.3 });
  const ph = pic(T, 'photo', { x: cx - sw / 2 + pad, y: cy - sh / 2 + pad, w: sw - 2 * pad, h: sh - 2 * pad - sw * 0.16, k: C.k ?? 0 });
  const val = txt(T, 'stamp-text', C.stamp, { ...S.label, size: Math.max(14, (sw / u) * 0.05), spacing: 0.2, color: '#3a3a3a', align: 'center', x: cx - sw / 2, w: sw });
  val.y = cy + sh / 2 - pad - sw * 0.16 + (sw * 0.16 - val.h) / 2 + pad * 0.3;
  [sheet, ph, val].forEach((el) => turnAbout(el, cx, cy, 5));
  // The postmark: two rings with the date, over the stamp's corner.
  const d = sw * 0.62;
  const px = cx - sw / 2 - d * 0.35;
  const py = cy - sh / 2 + d * 0.05;
  const ring = box(T, 'postmark', { kind: 'ellipse', fill: 'none', stroke: 3, strokeColor: T.ink, x: px, y: py, w: d, h: d, opacity: 0.55 });
  const ring2 = box(T, 'postmark2', { kind: 'ellipse', fill: 'none', stroke: 2, strokeColor: T.ink, x: px + d * 0.12, y: py + d * 0.12, w: d * 0.76, h: d * 0.76, opacity: 0.45 });
  const mark = txt(T, 'postmark-text', C.mark, { ...S.label, size: Math.max(12, (d / u) * 0.075), spacing: 0.12, lh: 1.4, color: T.ink, opacity: 0.6, align: 'center', rot: -12, x: px, w: d });
  mark.y = py + d / 2 - mark.h / 2;
  return [greet, ti, sheet, ph, val, ring, ring2, mark, sub, hd];
}

/** A vintage travel poster: a sun behind an arched view, the place in big spaced capitals, a line under. */
function retroPoster(T, S, C) {
  const { W, H, u, m } = T;
  const place = String(C.place).toUpperCase();
  const top = label(T, S, 'label', C.label, { size: 22, spacing: 0.5, color: T.ink, align: 'center', x: m, w: W - 2 * m, top: T.top });
  const ti = txt(T, 'title', place, { ...S.display, size: Math.min(fillSize(T, { ...S.display, spacing: 0.1 }, place, W - 2 * m), T.wide ? 170 : 230), lh: 0.9, spacing: 0.1, color: T.ink, align: 'center', x: m, w: W - 2 * m });
  const line = txt(T, 'body', C.line, { ...S.italic, size: T.wide ? 34 : 40, color: T.muted, align: 'center', x: m, w: W - 2 * m });
  const low = stack([ti, line], { bottom: T.bottom, gaps: [16 * u] });
  const y0 = top.y + top.h + 44 * u;
  const hh = low.top - 44 * u - y0;
  const aw = Math.min(W - 2 * m, hh * (T.wide ? 1.2 : 0.78));
  const ax = (W - aw) / 2;
  const sun = box(T, 'sun', { kind: 'ellipse', fill: T.accent, x: W / 2 - aw * 0.42, y: y0, w: aw * 0.84, h: aw * 0.84, opacity: 0.9 });
  const ph = pic(T, 'photo', { shape: 'arch', x: ax, y: y0 + aw * 0.2, w: aw, h: hh - aw * 0.2, k: C.k ?? 1 });
  Object.assign(ph, { warmth: 0.45, contrast: 0.08 });
  return [top, sun, ph, ti, line];
}

const kit = makeKit(TRAVEL, S, [
  ['tv-postcard', 'Postcard', 'places', postcard, { greet: 'Greetings from', place: 'Lisbon', sub: 'Five days of trams, tiles and sunsets over the river.', stamp: 'Portugal · 2026', mark: 'Lisboa\n30 · IX · 26', k: 0 }, { bgs: ['cloud-dancer', 'aura-golden-hour', 'soft-horizon', 'olive-grove'] }],
  ['tv-retro', 'Retro poster', 'places', retroPoster, { label: 'Visit Portugal', place: 'Lisbon', line: 'The city of seven hills', k: 1 }, { bgs: ['aura-golden-hour', 'retro-sunset', 'sunset-glow', 'cloud-dancer'] }],

  ['tv-destination', 'Destination', 'places', hero, { label: 'Next stop', title: 'Lisbon', sub: 'Five days · city, sea and sun', cta: 'The full guide', k: 0, size: 170 }],
  ['tv-itinerary', 'Itinerary', 'plans', schedule, { title: '5 days in Lisbon', sub: 'Our plan, day by day', rows: [['Day 1', 'Alfama and the castle'], ['Day 2', 'Belém and pastéis'], ['Day 3', 'A day trip to Sintra'], ['Day 4', 'Beaches of Cascais'], ['Day 5', 'Markets and fado']], k: 1 }],
  ['tv-budget', 'Trip budget', 'plans', facts, { label: 'What it cost', title: 'A week in Lisbon', facts: [['$420', 'Flights', 'globe'], ['$560', 'Stay', 'pin'], ['$280', 'Food', 'heart'], ['$1.3k', 'Total', 'tag']], k: 2 }],
  ['tv-packing', 'Packing list', 'tips', list, { head: ['Packing', 'list'], items: [['Comfy shoes', 'the hills are real'], ['A light jacket', 'windy by the sea'], ['Power adapter', 'type F'], ['Refillable bottle', 'fountains everywhere'], ['A small day bag', 'for trams and markets']], check: true, k: 3 }],
  ['tv-places', 'Places to see', 'places', gallery, { label: 'Don’t miss', title: 'Three favourite spots', italic: true, captions: ['Miradouro', 'Old town', 'The coast'], k: 0 }, { photos: 3 }],
  ['tv-diary', 'Photo diary', 'places', announce, { small: 'Day 3 · Sintra', big: 'Golden hour', body: 'Castles in the mist, then the sun came out.', k: 3 }],
  ['tv-tip', 'Travel tip', 'tips', tip, { label: 'Travel tip', title: 'Go early, stay late', body: 'The famous spots are quiet before 9 am and after sunset.', k: 1 }],
  ['tv-review', 'Stay review', 'stays', review, { head: 'Where we stayed', quote: 'A tiny guesthouse with a rooftop and the best breakfast of the trip. We would go back tomorrow.', name: 'Casa Azul', detail: 'Alfama · from $110 a night', k: 2 }, { pro: true }],
  ['tv-quote', 'Travel quote', 'tips', quote, { quote: 'Collect moments, not things.', by: '{handle}' }],
  ['tv-tour', 'Tour date', 'stays', event, { label: 'Small-group tour', day: '03', month: 'May · 8 days', title: 'Portugal coast to coast', rows: [['pin', 'Lisbon to Porto'], ['check', 'Max 12 travellers'], ['tag', 'From $1,480']], cta: 'Reserve your place', k: 0 }, { pro: true }],
  ['tv-bucket', 'Bucket list', 'places', list, { head: ['Bucket', 'list'], items: [['Northern lights', 'Norway'], ['Hot air balloons', 'Cappadocia'], ['The Dolomites', 'Italy'], ['Cherry blossoms', 'Kyoto']], k: 1 }],
], [
  ['tvc-places', 'Places to visit', 'places', showcaseCarousel, { label: 'Portugal', title: 'Places you have to see', items: [['Sintra', 'Fairytale palaces in the hills', ''], ['Cascais', 'A beach town by the train', ''], ['Porto', 'Port wine and river views', ''], ['The Algarve', 'Cliffs, caves and coves', '']], end: 'Where next?', endBody: 'Save this for your trip.', cta: 'Full guide in bio', k: 0 }],
  ['tvc-trip', 'Itinerary carousel', 'plans', tipsCarousel, { label: 'Itinerary', cover: (n) => `${n} perfect days in Lisbon`, step: 'Day', points: [['Alfama and the castle', 'Get lost in the lanes, then watch sunset from the walls.'], ['Belém', 'The tower, the monastery, and warm custard tarts.'], ['Sintra', 'Take the early train; palaces before the crowds.'], ['Cascais', 'Beach in the morning, seafood lunch by the bay.'], ['Markets and fado', 'Time Out Market by day, fado in Alfama by night.']], end: 'Save it for your trip', k: 1 }],
]);

export const TRAVEL_TEMPLATES = kit.templates;
export const TRAVEL_CAROUSELS = kit.carousels;
