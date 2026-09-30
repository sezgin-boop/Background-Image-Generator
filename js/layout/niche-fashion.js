// Layouts: the Fashion & boutique kit, for clothing brands, boutiques and resellers.

import { kitStyle, makeKit, hero, offer, review, tip, list, gallery, event, schedule, announce, thisOrThat, tipsCarousel, showcaseCarousel } from './niche-kit.js';

export const FASHION = {
  id: 'fashion', name: 'Fashion & boutique', icon: 'tag',
  blurb: 'For clothing brands, boutiques, stylists and resellers.',
  tags: [{ id: 'all', label: 'All' }, { id: 'launch', label: 'Drops & sales' }, { id: 'looks', label: 'Looks' }, { id: 'info', label: 'Sizes & info' }, { id: 'social', label: 'Reviews & polls' }],
  bgs: ['studio-backdrop', 'true-black', 'champagne-drape', 'blue-satin', 'silk', 'velvet-dusk', 'studio-gray', 'aura-sakura'],
  fonts: [['bodoni', 500], ['bodoni', 400, true], ['parisienne', 400], ['jakarta', 400], ['jakarta', 600], ['jakarta', 700]],
  samples: ['fashion-chrome', 'fashion-noir', 'fashion-satin', 'beauty-gold', 'champagne-drape', 'beauty-serum', 'chrome-pill'],
  accent: { light: '#1f1f23', dark: '#f5e6c8' },
  start: { single: 'fs-drop', wide: 'fs-drop', carousel: 'fsc-lookbook', bg: 'studio-backdrop' },
};

const S = kitStyle({
  display: { font: 'bodoni', weight: 500, lh: 0.98, spacing: -0.02 },
  italic: { font: 'bodoni', weight: 400, italic: true, lh: 1.02 },
  script: { font: 'parisienne', weight: 400, lh: 1.0 },
  label: { font: 'jakarta', weight: 700, size: 22, upper: true, spacing: 0.3 },
  text: { font: 'jakarta', weight: 400, size: 28, lh: 1.5 },
  strong: { font: 'jakarta', weight: 600 },
  num: { font: 'bodoni', weight: 500, lh: 0.88, spacing: -0.04 },
  frame: 'rect', radius: 4, upper: true, titleScale: 0.95,
  card: '#f7f5f1', cardInk: '#141414', cardMuted: '#6b6760',
});

const kit = makeKit(FASHION, S, [
  ['fs-drop', 'New drop', 'launch', hero, { label: 'Drop 04 · Friday 6 pm', title: 'The linen edit', sub: 'Eight pieces · made in Portugal', cta: 'Shop the drop', k: 0 }],
  ['fs-ootd', 'Outfit of the day', 'looks', list, { head: ['Outfit', 'of the day'], items: [['Linen shirt', 'oversized, sand · $89'], ['Wide trousers', 'high waist, ecru · $110'], ['Leather mules', 'caramel · $140'], ['Gold hoops', '18k plated · $45']], k: 1 }],
  ['fs-sale', 'Sale', 'launch', offer, { label: 'End of season', big: '40', unit: '% off', body: 'everything in store and online', code: 'Code  SEASON40', k: 2 }, { pro: true }],
  ['fs-lookbook', 'Lookbook', 'looks', gallery, { label: 'Autumn / winter', title: 'The lookbook', italic: true, captions: ['Look 01', 'Look 02', 'Look 03'], k: 0 }, { photos: 3 }],
  ['fs-sizes', 'Size guide', 'info', schedule, { title: 'Size guide', sub: 'Chest, waist and hips, in cm', rows: [['XS', '82 · 64', '88'], ['S', '86 · 68', '92'], ['M', '92 · 74', '98'], ['L', '98 · 80', '104'], ['XL', '104 · 86', '110']], k: 1 }],
  ['fs-restock', 'Back in stock', 'launch', announce, { small: 'You asked', big: 'Back in stock', body: 'The cream knit is here again, in every size. Won’t last long.', cta: 'Shop now', k: 2 }],
  ['fs-review', 'Customer review', 'social', review, { head: 'Worn & loved', quote: 'The fit is perfect and the fabric feels expensive. I bought it in two colours.', name: 'Lena M.', detail: 'Linen shirt, size S', k: 0 }],
  ['fs-tip', 'Style tip', 'looks', tip, { label: 'Style tip', title: 'Tuck, then roll', body: 'A half tuck and rolled sleeves make any shirt look intentional.', k: 1 }],
  ['fs-poll', 'This or that', 'social', thisOrThat, { label: 'Vote', title: 'Which one?', a: 'Noir', b: 'Ivory', foot: 'Comment 1 or 2', k: 0 }, { photos: 2 }],
  ['fs-popup', 'Pop-up shop', 'launch', event, { label: 'Pop-up shop', day: '09', month: 'Saturday · December', title: 'Winter market', rows: [['clock', '10 am – 6 pm'], ['pin', 'The Old Mill, Studio 3'], ['gift', 'A gift with every order']], cta: 'Save the date', k: 2 }, { pro: true }],
  ['fs-feature', 'Product feature', 'launch', hero, { label: 'Bestseller', title: 'The wool coat', sub: 'Camel · ivory · noir', cta: 'From $260', k: 1 }],
  ['fs-care', 'Care guide', 'info', list, { head: ['Care', 'guide'], items: [['Wash cold', 'inside out, gentle cycle'], ['Dry flat', 'never in the dryer'], ['Steam, don’t iron', 'for linen and silk'], ['Fold knits', 'hangers stretch them']], check: true, k: 2 }],
], [
  ['fsc-lookbook', 'Lookbook', 'looks', showcaseCarousel, { label: 'New season', title: 'Five ways to wear it', items: [['The office', 'Blazer, silk top, wide trousers', '$320 total'], ['The weekend', 'Knit, jeans, loafers', '$210 total'], ['The dinner', 'Slip dress, long coat', '$380 total'], ['The trip', 'Linen set, sandals', '$190 total']], end: 'Shop every look', cta: 'Link in bio', k: 0 }],
  ['fsc-style', 'How to style', 'looks', tipsCarousel, { label: 'Styling', cover: (n) => `${n} ways to style one white shirt`, step: 'Way', points: [['Tucked', 'Into high-waist trousers with a belt.'], ['Knotted', 'Tied at the waist over a slip skirt.'], ['Open', 'As a light jacket over a tank.'], ['Layered', 'Under a knit, collar out.']], end: 'Which one is you?', k: 1 }],
]);

export const FASHION_TEMPLATES = kit.templates;
export const FASHION_CAROUSELS = kit.carousels;
