// Layouts: the Weddings & events kit, for couples, planners, venues and event hosts.

import { kitStyle, makeKit, event, schedule, menu, quote, gallery, announce, steps, meet, facts, tip, tipsCarousel, showcaseCarousel, label, fillSize } from './niche-kit.js';
import { txt, pic, box, stack } from './tpl-kit.js';

export const WEDDING = {
  id: 'wedding', name: 'Weddings & events', icon: 'bell',
  blurb: 'For couples, wedding planners, venues and anyone hosting a day to remember.',
  tags: [{ id: 'all', label: 'All' }, { id: 'invites', label: 'Invites & dates' }, { id: 'day', label: 'The day' }, { id: 'story', label: 'Our story' }, { id: 'vendors', label: 'Planners & venues' }],
  bgs: ['champagne-drape', 'cloud-dancer', 'soft-pastel', 'aura-sakura', 'quiet-gold', 'glossy-bubbles', 'olive-grove', 'paper'],
  fonts: [['cormorant', 500], ['cormorant', 500, true], ['greatvibes', 400], ['montserrat', 400], ['montserrat', 500], ['montserrat', 600]],
  samples: ['wedding-rings', 'wedding-pearl', 'wedding-bubbles', 'beauty-pearls', 'champagne-drape', 'soft-pastel', 'olive-grove'],
  accent: { light: '#9a6b3f', dark: '#ecd3a8' },
  start: { single: 'wd-big-date', wide: 'wd-big-date', carousel: 'wdc-day', bg: 'champagne-drape' },
};

const S = kitStyle({
  display: { font: 'cormorant', weight: 500, lh: 1.0, spacing: -0.01 },
  italic: { font: 'cormorant', weight: 500, italic: true, lh: 1.04 },
  script: { font: 'greatvibes', weight: 400, lh: 1.0 },
  label: { font: 'montserrat', weight: 500, size: 22, upper: true, spacing: 0.32 },
  text: { font: 'montserrat', weight: 400, size: 28, lh: 1.55 },
  strong: { font: 'montserrat', weight: 500 },
  num: { font: 'cormorant', weight: 500, lh: 0.88, spacing: -0.02 },
  frame: 'arch', radius: 24, titleScale: 1.1,
  card: '#fdfaf5', cardInk: '#3a2d22', cardMuted: '#8a7a6a',
});

// ---------------------------------------------------------------- the kit's own posters
// Today's save the dates: an oversized date in a fine serif, names in a flowing script over it,
// small spaced capitals and a lot of air; or a photo with a fine frame and the names across it.

/** The date, oversized (21 · 06 · 27, stacked on tall pages), the names in script over it. */
function bigDate(T, S, C) {
  const { W, H, u, m } = T;
  const parts = C.date.split(' ');
  const stackIt = T.tall || T.portrait;
  const top = label(T, S, 'label', C.label, { size: 20, spacing: 0.46, color: T.muted, align: 'center', x: m, w: W - 2 * m, top: T.top });
  const foot = txt(T, 'body', C.place, { ...S.label, size: 20, spacing: 0.34, lh: 1.7, color: T.muted, align: 'center', x: m, w: W - 2 * m });
  foot.y = T.bottom - foot.h;
  const style = { ...S.num, weight: 500, lh: 0.84, spacing: 0 };
  const room = foot.y - 60 * u - (top.y + top.h + 60 * u);
  let nums;
  if (stackIt) {
    const size = Math.min(fillSize(T, style, '00', W * 0.62), room / (parts.length * 0.84 * u));
    nums = parts.map((p, i) => txt(T, i ? `date${i + 1}` : 'title', p, { ...style, size, color: T.ink, align: 'center', x: m, w: W - 2 * m }));
  } else {
    const text = parts.join(' · ');
    nums = [txt(T, 'title', text, { ...style, size: Math.min(fillSize(T, style, text, W - 2 * m), (room / u) * 0.7), color: T.ink, align: 'center', x: m, w: W - 2 * m })];
  }
  const names = txt(T, 'names', C.names, { ...S.script, size: T.wide ? 110 : T.tall ? 150 : 130, color: T.accent, align: 'center', rot: -4, x: m, w: W - 2 * m });
  // The names under the date, their loops just touching its foot.
  const k = Math.min(1, (room - names.h * 0.75) / nums.reduce((a, n) => a + n.h, 0));
  if (k < 1) nums.forEach((n) => { n.size *= k; n.h *= k; });
  const blk = { h: nums.reduce((a, n) => a + n.h, 0), set y(v) { let y = v; nums.forEach((n) => { n.y = y; y += n.h; }); } };
  stack([blk, names], { middle: (top.y + top.h + foot.y) / 2, gaps: [-names.h * 0.12] });
  return [top, ...nums, names, foot];
}

/** A photo with a fine frame inside it, then on the background the names in script, the date and place in spaced capitals. */
function photoInvite(T, S, C) {
  const { W, H, u, m } = T;
  const wide = T.wide;
  const x = wide ? W * 0.5 : m;
  const w = wide ? W * 0.5 - m : W - 2 * m;
  const lab = txt(T, 'label', C.label, { ...S.label, size: 20, spacing: 0.46, color: T.muted, align: 'center', x, w });
  const names = txt(T, 'names', C.names, { ...S.script, size: wide ? 110 : T.square ? 120 : 150, lh: 1.05, color: T.accent, align: 'center', x, w });
  const date = txt(T, 'title', C.date, { ...S.display, size: wide ? 40 : 50, spacing: 0.18, color: T.ink, align: 'center', x, w });
  const place = txt(T, 'body', C.place, { ...S.label, size: 18, spacing: 0.34, color: T.muted, align: 'center', x, w });
  let r;
  if (wide) {
    r = { x: m, y: m, w: W * 0.5 - 2 * m, h: H - 2 * m };
    stack([lab, names, date, place], { middle: H / 2, gaps: [18 * u, 18 * u, 16 * u] });
  } else {
    stack([lab, names, date, place], { bottom: T.bottom, gaps: [16 * u, 20 * u, 16 * u] });
    r = { x: m, y: T.top, w: W - 2 * m, h: Math.max(H * 0.25, lab.y - 40 * u - T.top) };
  }
  const ph = pic(T, 'photo', { ...r, k: C.k ?? 0 });
  Object.assign(ph, { sat: -0.12, warmth: 0.15 });
  const inset = 22 * u;
  const frame = box(T, 'frame', { x: r.x + inset, y: r.y + inset, w: r.w - 2 * inset, h: r.h - 2 * inset, fill: 'none', stroke: 2, strokeColor: '#ffffff', opacity: 0.9 });
  return [ph, frame, lab, names, date, place];
}

const kit = makeKit(WEDDING, S, [
  ['wd-big-date', 'Big date', 'invites', bigDate, { label: 'Save the date', date: '21 06 27', names: 'Emma & Noah', place: 'Villa Rosa · Lake Como\nInvitation to follow' }, { bgs: ['cloud-dancer', 'champagne-drape', 'soft-pastel', 'quiet-gold'] }],
  ['wd-photo', 'Photo save the date', 'invites', photoInvite, { label: 'Save the date', names: 'Emma & Noah', date: '21 · 06 · 2027', place: 'Villa Rosa · Lake Como', k: 0 }, { bgs: ['champagne-drape', 'cloud-dancer', 'aura-sakura', 'soft-pastel'] }],

  ['wd-save-date', 'Save the date', 'invites', event, { label: 'Save the date', day: '21', month: 'June · 2027', title: 'Emma & Noah', rows: [['pin', 'Villa Rosa, Lake Como'], ['heart', 'Invitation to follow']], cta: 'Save the date', k: 0 }],
  ['wd-invite', 'Invitation', 'invites', event, { label: 'Together with their families', day: '21', month: 'Saturday · June', title: 'Emma & Noah', rows: [['clock', 'Ceremony at 4 pm'], ['pin', 'Villa Rosa, Lake Como'], ['calendar', 'Kindly reply by May 1']], cta: 'RSVP', k: 1 }, { pro: true }],
  ['wd-schedule', 'Order of the day', 'day', schedule, { title: 'Order of the day', sub: 'Saturday 21 June', rows: [['4:00', 'Ceremony', 'The garden'], ['5:00', 'Drinks', 'The terrace'], ['7:00', 'Dinner', 'The hall'], ['9:00', 'First dance', 'The hall'], ['12:00', 'Carriages', 'Front gate']], k: 0 }],
  ['wd-menu', 'Wedding menu', 'day', menu, { label: 'Dinner', title: 'The menu', items: [['Burrata', '', 'Heirloom tomato, basil'], ['Risotto', '', 'Lemon, asparagus, parmesan'], ['Sea bass', '', 'Fennel, saffron sauce'], ['Wedding cake', '', 'Vanilla, raspberry']], foot: 'Please tell us about any allergies', k: 1 }],
  ['wd-countdown', 'Countdown', 'invites', announce, { small: 'Emma & Noah', big: '30 days', body: 'until we say I do.', k: 2 }],
  ['wd-rsvp', 'How to RSVP', 'invites', steps, { title: 'Kindly reply', steps: ['Scan the code or visit our site', 'Tell us who is coming', 'Choose your dinner'], foot: 'By the first of May, please', k: 0 }],
  ['wd-story', 'Our story', 'story', tip, { label: 'How we met', title: 'It started with a coffee', body: 'A rainy Tuesday, one table left, and a stranger who asked to share it.', k: 1 }],
  ['wd-thanks', 'Thank you', 'story', quote, { quote: 'Thank you for being part of our favourite day.', by: 'Emma & Noah' }, { bgs: ['soft-pastel', 'champagne-drape', 'aura-sakura', 'cloud-dancer'] }],
  ['wd-gallery', 'Moments', 'story', gallery, { label: 'The day', title: 'Moments', italic: true, captions: ['The rings', 'The first dance', 'The toast'], k: 0 }, { photos: 3 }],
  ['wd-venue', 'The venue', 'vendors', facts, { label: 'The venue', title: 'Villa Rosa', sub: 'A garden villa on the lake, for weddings of every size.', facts: [['180', 'Guests', 'heart'], ['2 ha', 'Gardens', 'pin'], ['12', 'Rooms', 'check'], ['May–Oct', 'Season', 'calendar']], k: 2 }, { pro: true }],
  ['wd-planner', 'Meet the planner', 'vendors', meet, { hello: 'Meet', role: 'Wedding planner', facts: ['200 weddings planned', 'Calm on the busiest day', 'Knows every florist in town'], k: 1 }],
  ['wd-tip', 'Planning tip', 'vendors', tip, { label: 'Planning tip', title: 'Book the photographer first', body: 'The best ones are booked a year ahead. The flowers can wait.', k: 2 }],
], [
  ['wdc-day', 'Wedding timeline', 'day', tipsCarousel, { label: 'The big day', cover: () => 'Our wedding day, hour by hour', step: 'Part', points: [['The ceremony', '4 pm in the garden, under the old olive tree.'], ['Drinks on the terrace', 'Spritz, music and golden light.'], ['Dinner', 'Long tables, candles and toasts.'], ['The first dance', 'And then everyone on the floor.']], end: 'We can’t wait to see you', k: 0 }],
  ['wdc-story', 'Our love story', 'story', showcaseCarousel, { label: 'Our story', title: 'From hello to I do', items: [['2019', 'We met over a shared café table', ''], ['2021', 'Our first trip, to Lisbon', ''], ['2024', 'A home, and a dog called Olive', ''], ['2026', 'The question, by the lake', '']], end: 'Join us in June', cta: 'RSVP', k: 1 }],
]);

export const WEDDING_TEMPLATES = kit.templates;
export const WEDDING_CAROUSELS = kit.carousels;
