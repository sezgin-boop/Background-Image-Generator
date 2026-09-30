// Layouts: the Fashion & boutique kit, for clothing brands, boutiques and resellers.

import { kitStyle, makeKit, hero, offer, review, tip, list, gallery, event, schedule, announce, thisOrThat, tipsCarousel, showcaseCarousel, label, fillSize, scrim } from './niche-kit.js';
import { txt, pic, box, stack } from './tpl-kit.js';

export const FASHION = {
  id: 'fashion', name: 'Fashion & boutique', icon: 'tag',
  blurb: 'For clothing brands, boutiques, stylists and resellers.',
  tags: [{ id: 'all', label: 'All' }, { id: 'launch', label: 'Drops & sales' }, { id: 'looks', label: 'Looks' }, { id: 'info', label: 'Sizes & info' }, { id: 'social', label: 'Reviews & polls' }],
  bgs: ['studio-backdrop', 'true-black', 'champagne-drape', 'blue-satin', 'silk', 'velvet-dusk', 'studio-gray', 'aura-sakura'],
  fonts: [['bodoni', 500], ['bodoni', 400, true], ['parisienne', 400], ['jakarta', 400], ['jakarta', 600], ['jakarta', 700]],
  samples: ['fashion-chrome', 'fashion-noir', 'fashion-satin', 'beauty-gold', 'champagne-drape', 'beauty-serum', 'chrome-pill'],
  accent: { light: '#1f1f23', dark: '#f5e6c8' },
  start: { single: 'fs-cover', wide: 'fs-cover', carousel: 'fsc-lookbook', bg: 'studio-backdrop' },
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

// ---------------------------------------------------------------- the kit's own posters
// Editorial, like a magazine more than an ad: a masthead across the cover, cover lines down the
// side, oversized serif words and photos cropped where you don't expect.

const WHITE = '#ffffff';

/**
 * A magazine cover: the masthead across the top on the background, the issue, and the cover photo
 * under it with the lead story and cover lines on its foot (wide pages: the photo on the right).
 */
function cover(T, S, C) {
  const { W, H, u, m } = T;
  const wide = T.wide;
  const mw = wide ? W * 0.42 - m : W - 2 * m;
  const name = String(C.masthead).toUpperCase();
  const mast = txt(T, 'title', name, { ...S.display, size: Math.min(fillSize(T, { ...S.display, spacing: 0.02 }, name, mw), wide ? 170 : 300), lh: 0.86, spacing: 0.02, color: T.ink, align: wide ? 'left' : 'center', x: m, w: mw, top: T.top - 6 * u });
  const issue = txt(T, 'issue', C.issue, { ...S.label, size: 18, spacing: 0.3, color: T.muted, align: wide ? 'left' : 'right', x: m, w: mw, top: mast.y + mast.h + 8 * u });
  const r = wide ? { x: W * 0.46, y: m, w: W * 0.54 - m, h: H - 2 * m } : { x: m, y: issue.y + issue.h + 26 * u, w: W - 2 * m, h: 0 };
  if (!wide) r.h = T.bottom - r.y;
  const ph = pic(T, 'photo', { ...r, k: C.k ?? 0 });
  const p = 36 * u;
  const colW = wide ? mw : r.w * 0.66;
  const onPhoto = !wide;
  const ink = onPhoto ? WHITE : T.ink;
  const lead = txt(T, 'lead', C.lead, { ...S.italic, size: wide ? 64 : 84, lh: 0.98, color: ink, x: onPhoto ? r.x + p : m, w: colW });
  const lines = C.lines.map((l, i) => txt(T, `line${i + 1}`, l, { ...S.label, size: 19, spacing: 0.2, lh: 1.3, color: onPhoto ? WHITE : T.muted, x: onPhoto ? r.x + p : m, w: colW }));
  const out = [mast, issue, ph];
  if (onPhoto) {
    stack([lead, ...lines], { bottom: r.y + r.h - p, gaps: [22 * u, ...lines.map(() => 10 * u)] });
    out.push(scrim(T, 'shade', { x: r.x, y: lead.y - p * 2, w: r.w, h: r.y + r.h - (lead.y - p * 2) }, { alpha: 0.7 }));
  } else stack([lead, ...lines], { bottom: T.bottom, gaps: [22 * u, ...lines.map(() => 10 * u)] });
  return [...out, lead, ...lines];
}

/** An editorial page: a photo cropped off center, a small column beside it, a huge italic word across its foot. */
function editorial(T, S, C) {
  const { W, H, u, m } = T;
  const brand = label(T, S, 'brand', C.brand, { size: 20, spacing: 0.4, color: T.ink, hug: true, x: m, top: T.top });
  const no = txt(T, 'num', C.num, { ...S.num, size: 64, color: T.ink, hug: true, align: 'right', right: T.right, top: T.top - 12 * u });
  const word = txt(T, 'title', C.word, { ...S.italic, size: Math.min(fillSize(T, S.italic, C.word, W - 2 * m), T.wide ? 220 : 300), lh: 0.9, color: T.ink, x: m, w: W - 2 * m });
  const shop = label(T, S, 'cta', C.cta, { size: 20, spacing: 0.28, color: T.ink, hug: true, x: m });
  const line = box(T, 'underline', { kind: 'line', fill: T.ink, x: m, y: 0, w: 10, h: Math.max(2, 2 * u) });
  shop.y = T.bottom - shop.h - 10 * u;
  line.w = shop.w;
  line.y = shop.y + shop.h + 6 * u;
  word.y = shop.y - 30 * u - word.h;
  const top = brand.y + brand.h + 50 * u;
  let r;
  if (T.wide) r = { x: W * 0.46, y: T.top - 20 * u, w: W * 0.3, h: word.y + word.h * 0.45 - (T.top - 20 * u) };
  else r = { x: W * 0.36, y: top, w: W - m - W * 0.36, h: word.y + word.h * 0.42 - top };
  const ph = pic(T, 'photo', { ...r, k: C.k ?? 1, fx: 0.6 });
  const colX = m;
  const colW = r.x - m - 30 * u;
  const kick = label(T, S, 'label', C.label, { size: 18, spacing: 0.3, color: T.muted, x: colX, w: colW });
  const note = txt(T, 'body', C.note, { ...S.text, size: T.wide ? 22 : 24, lh: 1.5, color: T.muted, x: colX, w: colW });
  stack([kick, note], { top: r.y + (T.wide ? r.h * 0.2 : 20 * u), gaps: [16 * u] });
  return [brand, no, ph, kick, note, word, shop, line];
}

const kit = makeKit(FASHION, S, [
  ['fs-cover', 'Magazine cover', 'launch', cover, { masthead: 'Maison', issue: 'No. 04 · Autumn 2026', lead: 'The linen edit', lines: ['Eight pieces, made in Portugal', 'How to wear it all week', 'The drop: Friday, 6 pm'], k: 0 }, { bgs: ['studio-backdrop', 'true-black', 'champagne-drape', 'silk'] }],
  ['fs-editorial', 'Editorial', 'looks', editorial, { brand: 'Maison', num: '04', label: 'Autumn / winter', note: 'Eight pieces in washed linen and soft wool, cut loose, made to be worn every day.', word: 'the linen edit', cta: 'Shop the drop', k: 1 }, { bgs: ['studio-backdrop', 'cloud-dancer', 'champagne-drape', 'studio-gray'] }],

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
