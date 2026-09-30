// Layouts: the Weddings & events kit, for couples, planners, venues and event hosts.

import { kitStyle, makeKit, event, schedule, menu, quote, gallery, announce, steps, meet, facts, tip, tipsCarousel, showcaseCarousel } from './niche-kit.js';

export const WEDDING = {
  id: 'wedding', name: 'Weddings & events', icon: 'bell',
  blurb: 'For couples, wedding planners, venues and anyone hosting a day to remember.',
  tags: [{ id: 'all', label: 'All' }, { id: 'invites', label: 'Invites & dates' }, { id: 'day', label: 'The day' }, { id: 'story', label: 'Our story' }, { id: 'vendors', label: 'Planners & venues' }],
  bgs: ['champagne-drape', 'cloud-dancer', 'soft-pastel', 'aura-sakura', 'quiet-gold', 'glossy-bubbles', 'olive-grove', 'paper'],
  fonts: [['cormorant', 500], ['cormorant', 500, true], ['greatvibes', 400], ['montserrat', 400], ['montserrat', 500], ['montserrat', 600]],
  samples: ['wedding-rings', 'wedding-pearl', 'wedding-bubbles', 'beauty-pearls', 'champagne-drape', 'soft-pastel', 'olive-grove'],
  accent: { light: '#9a6b3f', dark: '#ecd3a8' },
  start: { single: 'wd-save-date', wide: 'wd-save-date', carousel: 'wdc-day', bg: 'champagne-drape' },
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

const kit = makeKit(WEDDING, S, [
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
