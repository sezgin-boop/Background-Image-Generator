// Layouts: the Photographers kit, for portrait, wedding, family and brand photographers. Film and
// paper: a contact sheet with the pick circled in red, a film strip, what to wear, packages and open
// dates, and seamless carousels whose film strip or taped prints run on across the pages.

import { kitStyle, makeKit, menu, review, quote, beforeAfter, booking, tipsCarousel } from './niche-kit.js';
import { filmStrip, filmCarousel, mythFactCarousel } from './trend-kit.js';
import { contactSheet, palette, scrapbookCarousel } from './trend-blocks.js';

export const PHOTO = {
  id: 'photo', name: 'Photographers', icon: 'image',
  blurb: 'For portrait, wedding, family and brand photographers.',
  tags: [{ id: 'all', label: 'All' }, { id: 'work', label: 'Portfolio' }, { id: 'sessions', label: 'Sessions & prices' }, { id: 'guides', label: 'Guides & tips' }, { id: 'proof', label: 'Reviews & stories' }],
  bgs: ['stone', 'espresso', 'latte', 'onyx', 'desert-sand', 'driftwood', 'cloud-dancer', 'slate'],
  fonts: [['gloock', 400], ['instrument', 400, true], ['dmsans', 400], ['dmsans', 600], ['dmsans', 700], ['caveat', 700], ['inter', 600]],
  samples: ['clay-pair', 'misty-mountains', 'sunset-glow', 'olive-grove', 'champagne-drape', 'ocean-calm'],
  accent: { light: '#a4532c', dark: '#f0d9b5' },
  start: { single: 'ph-contact', wide: 'ph-contact', carousel: 'phc-film', bg: 'stone' },
};

const S = kitStyle({
  display: { font: 'gloock', weight: 400, lh: 1.02, spacing: -0.01 },
  italic: { font: 'instrument', weight: 400, italic: true, lh: 1.02 },
  script: { font: 'caveat', weight: 700, lh: 0.95 },
  label: { font: 'dmsans', weight: 700, size: 20, upper: true, spacing: 0.2 },
  text: { font: 'dmsans', weight: 400, size: 30, lh: 1.5 },
  strong: { font: 'dmsans', weight: 600 },
  num: { font: 'gloock', weight: 400, lh: 0.9 },
  frame: 'rect', radius: 6,
  card: '#fbf8f3', cardInk: '#22201d', cardMuted: '#6d665e',
});

const kit = makeKit(PHOTO, S, [
  ['ph-contact', 'Contact sheet', 'work', contactSheet, { label: 'From the shoot', title: 'Picking the one', note: 'Forty frames, one favorite. Which would you choose?', pick: 4, mark: 'this one!', from: 14, k: 0 }, { photos: 12, bgs: ['stone', 'latte', 'desert-sand', 'cloud-dancer'] }],
  ['ph-film', 'Film strip', 'work', filmStrip, { label: 'Portfolio', title: 'Recent sessions', note: 'Portraits, couples and families · booking spring', k: 0 }, { photos: 3 }],
  ['ph-wear', 'What to wear', 'guides', palette, { label: 'Session guide', title: 'What to wear', swatches: [['Ivory', '#efe8dc'], ['Sage', '#a9b39a'], ['Camel', '#c39a6b'], ['Denim', '#5d7590'], ['Rust', '#a85a3a']], tips: [[true, 'Soft, solid colors from one family'], [true, 'Texture: knit, linen, denim'], [false, 'Big logos and busy prints'], [false, 'Neon, or everyone in white']], note: 'Bring a second outfit: we’ll change halfway.' }, { bgs: ['stone', 'cloud-dancer', 'latte', 'desert-sand'] }],
  ['ph-edit', 'Before & after edit', 'work', beforeAfter, { title: 'Straight from the camera, then edited', before: 'Before', after: 'After', caption: 'Warm tones, soft skin, true color', k: 1 }, { photos: 2 }],
  ['ph-packages', 'Packages', 'sessions', menu, { label: 'Investment', title: 'Session packages', items: [['Mini', '$250', '20 minutes · 10 edited photos'], ['Classic', '$450', '1 hour · 40 photos · 2 looks'], ['Story', '$850', '2 hours · a box of prints'], ['Wedding', 'from $2.8k', 'the whole day, start to finish']], foot: 'A deposit holds your date', k: 2 }],
  ['ph-dates', 'Open dates', 'sessions', booking, { head: ['Now booking', 'Spring'], note: 'Open dates this week', cta: 'Book via link in bio', k: 3, from: 14 }],
  ['ph-review', 'Client review', 'proof', review, { head: 'Kind words', quote: 'We were so nervous, and it felt like a walk with a friend. The photos made my mom cry.', name: 'Maya & Jon', detail: 'Engagement session', k: 4 }],
  ['ph-quote', 'Quote', 'guides', quote, { quote: 'Photograph the moments in between: that’s where the story is.', by: '{name}' }],
], [
  ['phc-film', 'Film portfolio', 'work', filmCarousel, { label: 'Portfolio', title: 'A year in frames', items: [['Golden hour', 'Engagement · by the lake'], ['First look', 'Wedding · in the old town'], ['Sunday mornings', 'Family · at home'], ['Brand day', 'Studio Nine · products']], end: 'Your story could be next', cta: 'Book a session' }, { bgs: ['stone', 'espresso', 'latte', 'onyx'] }],
  ['phc-bts', 'Behind the scenes', 'proof', scrapbookCarousel, { label: 'Behind the scenes', title: 'a wedding day in snapshots', pages: [['getting ready', 'Window light and a cold coffee.'], ['the first look', 'Ten quiet seconds before the hug.'], ['golden hour', 'The twenty minutes we plan around.'], ['the last dance', 'Shoes off, flash on.']], seam: ['9:00', '14:30', '19:10', '23:40'], end: 'saving your date?', cta: 'Check availability' }, { bgs: ['latte', 'stone', 'desert-sand', 'cloud-dancer'] }],
  ['phc-prep', 'Session guide', 'guides', tipsCarousel, { label: 'Session guide', cover: (n) => `${n} ways to love your photos`, step: 'Tip', points: [['Book golden hour', 'The hour before sunset is soft on everyone.'], ['Wear what you love', 'If you feel good in it, it shows in your face.'], ['Bring something real', 'A blanket, a dog, the coffee you always order.'], ['Trust the direction', 'Awkward for a minute, then it feels like a walk.']], end: 'Save this before your session', k: 0 }],
  ['phc-myths', 'Photo myths', 'guides', mythFactCarousel, { label: 'Photo myths', title: 'You don’t need to be photogenic', pairs: [['I’m just not photogenic.', 'Nobody is in front of a stranger. Good direction is what makes you look like you.'], ['A phone is just as good now.', 'For a quick snap, yes. For light, lenses and knowing where to stand, no.'], ['It’s only worth it for weddings.', 'Your kids are this little once. Your parents won’t always be here.']], end: 'Which one did you believe?' }],
]);

export const PHOTO_TEMPLATES = kit.templates;
export const PHOTO_CAROUSELS = kit.carousels;
