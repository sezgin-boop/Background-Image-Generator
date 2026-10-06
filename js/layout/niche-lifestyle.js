// Layouts: the Lifestyle & summer kit, for lifestyle and travel creators, moms, students and
// personal brands. Warm and personal: a "currently" list, a day in the life, a postcard, a photo
// dump, a bucket list, and a seamless scrapbook carousel with photos taped across the pages.

import { kitStyle, makeKit, quote, thisOrThat, tipsCarousel } from './niche-kit.js';
import { polaroids, reminder, lineCarousel } from './trend-kit.js';
import { currently, dayTimeline, postcard, photoDump, bucketList, scrapbookCarousel } from './trend-blocks.js';

export const LIFESTYLE = {
  id: 'lifestyle', name: 'Lifestyle & summer', icon: 'cloud',
  blurb: 'For lifestyle and travel creators, moms, students and personal brands.',
  tags: [{ id: 'all', label: 'All' }, { id: 'life', label: 'Life & lists' }, { id: 'photos', label: 'Photos & dumps' }, { id: 'travel', label: 'Summer & travel' }, { id: 'words', label: 'Quotes & reminders' }],
  bgs: ['peach-sorbet', 'sunset-shore', 'butter-yellow', 'sea-glass', 'rainbow-sherbet', 'latte', 'coral-reef', 'pistachio'],
  fonts: [['instrument', 400], ['instrument', 400, true], ['caveat', 700], ['dmsans', 400], ['dmsans', 600], ['dmsans', 700], ['inter', 700]],
  samples: ['sunset-glow', 'ocean-calm', 'garden-wash', 'blue-sky', 'olive-grove', 'soft-pastel'],
  accent: { light: '#e2572c', dark: '#ffd27a' },
  start: { single: 'ls-currently', wide: 'ls-postcard', carousel: 'lsc-dump', bg: 'peach-sorbet' },
};

const S = kitStyle({
  display: { font: 'instrument', weight: 400, lh: 0.98, spacing: -0.01 },
  italic: { font: 'instrument', weight: 400, italic: true, lh: 0.98 },
  script: { font: 'caveat', weight: 700, lh: 0.95 },
  label: { font: 'dmsans', weight: 700, size: 20, upper: true, spacing: 0.18 },
  text: { font: 'dmsans', weight: 400, size: 30, lh: 1.5 },
  strong: { font: 'dmsans', weight: 600 },
  num: { font: 'instrument', weight: 400, lh: 0.9 },
  frame: 'rect', radius: 24, titleScale: 1.08,
  card: '#fffaf3', cardInk: '#2a211c', cardMuted: '#7a6c62',
});

const kit = makeKit(LIFESTYLE, S, [
  ['ls-currently', 'Currently', 'life', currently, { title: 'Currently', items: [['bookmark', 'Reading', 'a novel set by the sea'], ['play', 'Watching', 'every cooking show there is'], ['music', 'Listening to', 'slow summer playlists'], ['heart', 'Loving', 'iced matcha at 4pm'], ['pin', 'Planning', 'a weekend by the lake']], k: 0 }],
  ['ls-day', 'Day in my life', 'life', dayTimeline, { label: 'A day in my life', title: 'Slow Saturday', items: [['7:30', 'Coffee on the balcony, no phone'], ['9:00', 'Farmers market for peaches'], ['12:30', 'Lunch with the girls'], ['15:00', 'The beach and a book'], ['19:00', 'Pasta, wine and the sunset'], ['22:00', 'Skincare, then bed']], k: 1 }],
  ['ls-postcard', 'Postcard', 'travel', postcard, { greeting: 'Greetings from', place: 'Lisbon', message: 'Pastries for breakfast, trams up every hill and the sea at the end of every street. Wish you were here!', sign: 'x, {name}', k: 2 }, { photos: 2 }],
  ['ls-dump', 'Photo dump', 'photos', photoDump, { title: 'summer dump', note: 'Salt, sun and far too many photos of the sea', sticker: 'photo dump', k: 0 }, { photos: 6 }],
  ['ls-bucket', 'Bucket list', 'travel', bucketList, { label: 'This summer', title: 'summer bucket list', items: [['Swim before breakfast', true], ['Watch a sunrise', true], ['A picnic in the park', false], ['A weekend with no plans', false], ['Learn to make pasta', false]] }],
  ['ls-scrapbook', 'Scrapbook', 'photos', polaroids, { title: 'lately', captions: ['sunday market', 'the sea, again', 'a new favorite café'], note: 'Little things from this month', k: 3 }, { photos: 3 }],
  ['ls-this-that', 'This or that', 'life', thisOrThat, { label: 'Settle it', title: 'Beach or city?', a: 'Beach', b: 'City', foot: 'Tell me in the comments', k: 4 }, { photos: 2 }],
  ['ls-reminder', 'Reminder', 'words', reminder, { label: 'Gentle reminder', text: 'Slow mornings count as self-care.', sign: 'Save this for Monday' }],
  ['ls-quote', 'Quote', 'words', quote, { quote: 'Collect moments, not things.', by: '{name}' }],
], [
  ['lsc-dump', 'Summer scrapbook', 'photos', scrapbookCarousel, { label: 'Summer 2026', title: 'a summer in snapshots', pages: [['june', 'Long evenings and the first swim.'], ['july', 'Road trip, windows down.'], ['august', 'Too hot for anything but the sea.'], ['september', 'Golden light, slower days.']], seam: ['day one', 'mile 240', 'out of office', 'last swim'], end: 'see you next summer', cta: 'Follow for more' }],
  ['lsc-reset', 'Sunday reset', 'life', tipsCarousel, { label: 'Sunday reset', cover: (n) => `My ${n}-step Sunday reset`, step: 'Step', points: [['Clear one surface', 'The kitchen counter first: the rest follows.'], ['Plan five meals', 'Not seven. Leave room for leftovers.'], ['Wash the sheets', 'Fresh sheets on Sunday night is the whole point.'], ['Write the week', 'Three things that matter, not thirty.']], end: 'Save this for Sunday', k: 0 }],
  ['lsc-bucket', 'Before summer ends', 'travel', lineCarousel, { label: 'Bucket list', title: 'Before summer ends', sub: 'Follow the line →', points: [['Swim at sunrise', 'The water is warmer than you think.'], ['Eat outside', 'Every meal you can, for one whole week.'], ['Take a day trip', 'A train, a town you’ve never seen, no plan.'], ['Watch the stars', 'A blanket, a playlist, somewhere dark.']], end: 'What’s on yours?', cta: 'Tell me in the comments' }],
]);

export const LIFESTYLE_TEMPLATES = kit.templates;
export const LIFESTYLE_CAROUSELS = kit.carousels;
