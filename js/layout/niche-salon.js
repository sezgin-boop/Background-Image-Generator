// Layouts: the Hair & nails kit, for hair salons, barbers and nail studios.

import { kitStyle, makeKit, hero, beforeAfter, menu, offer, review, tip, list, gallery, meet, booking, steps, tipsCarousel, showcaseCarousel, wordBehind } from './niche-kit.js';

export const SALON = {
  id: 'salon', name: 'Hair & nails', icon: 'brush',
  blurb: 'For hair salons, barbers, colourists and nail studios.',
  tags: [{ id: 'all', label: 'All' }, { id: 'launch', label: 'New looks & offers' }, { id: 'results', label: 'Before & after' }, { id: 'services', label: 'Prices & booking' }, { id: 'tips', label: 'Care tips' }, { id: 'social', label: 'Reviews & team' }],
  bgs: ['aura-cotton-candy', 'peach-mesh', 'soft-pastel', 'velvet-dusk', 'aura-sakura', 'studio-gray', 'quiet-gold', 'true-black'],
  fonts: [['fraunces', 500], ['fraunces', 400, true], ['fraunces', 500, true], ['allura', 400], ['dmsans', 400], ['dmsans', 600], ['dmsans', 700]],
  samples: ['salon-drops', 'beauty-blush', 'beauty-gold', 'beauty-pearls', 'beauty-nude', 'beauty-serum', 'fashion-chrome'],
  accent: { light: '#b0406a', dark: '#f0b3c6' },
  start: { single: 'sl-gloss', wide: 'sl-gloss', carousel: 'slc-care', bg: 'aura-cotton-candy' },
};

const S = kitStyle({
  display: { font: 'fraunces', weight: 500, lh: 1.0, spacing: -0.02 },
  italic: { font: 'fraunces', weight: 400, italic: true, lh: 1.04 },
  script: { font: 'allura', weight: 400, lh: 1.0 },
  label: { font: 'dmsans', weight: 700, size: 24, upper: true, spacing: 0.22 },
  text: { font: 'dmsans', weight: 400, size: 30, lh: 1.45 },
  strong: { font: 'dmsans', weight: 600 },
  num: { font: 'fraunces', weight: 500, lh: 0.9, spacing: -0.04 },
  frame: 'arch', radius: 30,
  card: '#fcf7f4', cardInk: '#2a1e22', cardMuted: '#7d6a70',
});

const kit = makeKit(SALON, S, [
  ['sl-gloss', 'Word behind', 'launch', wordBehind, { label: 'New season colour', word: 'Gloss', script: 'copper & honey', body: 'Glossing, toning and a blow-dry · 90 minutes', cta: 'Book now', k: 0 }, { bgs: ['aura-cotton-candy', 'peach-mesh', 'quiet-gold', 'velvet-dusk'] }],
  ['sl-new-look', 'New look', 'launch', hero, { label: 'Fresh from the chair', title: 'Autumn copper', sub: 'Colour · cut · gloss', cta: 'Book your look', k: 0 }],
  ['sl-before-after', 'Before & after', 'results', beforeAfter, { title: 'The transformation', caption: 'Balayage and toner · 3 hours', k: 1 }, { pro: true, photos: 2 }],
  ['sl-hair-prices', 'Hair price list', 'services', menu, { label: 'Hair studio', title: 'Our prices', items: [['Cut & blow-dry', '$55'], ['Men’s cut', '$35'], ['Full colour', '$95'], ['Balayage', 'from $160'], ['Gloss & toner', '$45'], ['Keratin smoothing', '$180']], foot: 'Book through the link in bio', k: 2 }],
  ['sl-nail-menu', 'Nail menu', 'services', menu, { label: 'Nail studio', title: 'Nail menu', items: [['Gel manicure', '$40', 'Shape, cuticles and a gel colour'], ['Builder gel', '$55', 'Strength for natural nails'], ['Nail art', 'from $5', 'Per nail, any design'], ['Gel pedicure', '$50', 'With a warm soak']], foot: 'Walk-ins welcome on Saturdays', k: 3 }],
  ['sl-booking', 'Open this week', 'services', booking, { head: ['Now booking', 'Nov'], note: 'Open days this week', cta: 'Book via link in bio', k: 4, from: 9 }],
  ['sl-offer', 'First visit offer', 'launch', offer, { label: 'New clients', big: '20', unit: '% off', body: 'your first colour appointment', code: 'Code  HELLO20', k: 5 }, { pro: true }],
  ['sl-review', 'Client love', 'social', review, { head: 'Client love', quote: 'Best haircut I have had in years. She listened, and it still looks perfect six weeks later.', name: 'Maya K.', detail: 'Cut & colour', k: 6 }],
  ['sl-hair-tip', 'Hair care tip', 'tips', tip, { label: 'Hair tip no. 07', title: 'Rinse with cool water', body: 'A cool final rinse closes the cuticle, so colour lasts longer and hair shines.', k: 1 }],
  ['sl-nail-trends', 'Nail art trends', 'launch', gallery, { label: 'This season', title: 'Nail art we love', italic: true, captions: ['Chrome french', 'Soft pink', 'Tiny hearts'], k: 0 }, { photos: 3 }],
  ['sl-aftercare', 'Aftercare', 'tips', list, { head: ['Colour', 'care'], items: [['Wait 48 hours', 'before the first wash'], ['Sulphate-free shampoo', 'keeps the colour bright'], ['Heat protection', 'every time you style'], ['Gloss every 6 weeks', 'for shine that lasts']], check: true, k: 2 }],
  ['sl-meet', 'Meet the stylist', 'social', meet, { role: 'Colour specialist', facts: ['Ten years of colour', 'Loves copper and caramel', 'Trained in London'], k: 5 }],
  ['sl-how-book', 'How to book', 'services', steps, { title: 'Book in 3 steps', steps: ['Tap the link in our bio', 'Pick a service and a time', 'Get a reminder the day before'], foot: 'Questions? Send us a message', k: 3 }],
], [
  ['slc-care', 'Hair care tips', 'tips', tipsCarousel, { label: 'Hair care', cover: (n) => `${n} tips for healthy hair`, step: 'Tip', points: [['Brush before you wash', 'It loosens knots so wet hair breaks less.'], ['Silk pillowcase', 'Less friction overnight means less frizz by morning.'], ['Trim every 8 weeks', 'Split ends travel up: a small trim saves length.'], ['Mask once a week', 'Ten minutes of moisture keeps ends soft.'], ['Turn the heat down', 'Styling tools work well at 180 °C.']], end: 'Save these for later', k: 0 }],
  ['slc-nails', 'Nail art gallery', 'launch', showcaseCarousel, { label: 'Nail gallery', title: 'Sets we loved this month', items: [['Chrome french', 'Mirror tips on a sheer nude', '$55'], ['Cherry red', 'Classic, glossy, almond', '$45'], ['Milk bath', 'Soft white with tiny flowers', '$60'], ['Aura nails', 'A soft glow from the middle', '$58']], end: 'Book your set', cta: 'Link in bio', k: 1 }, { pro: true }],
]);

export const SALON_TEMPLATES = kit.templates;
export const SALON_CAROUSELS = kit.carousels;
