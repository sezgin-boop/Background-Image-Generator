// Layouts: the Food & café kit, for cafés, restaurants, bakeries and home cooks.

import { kitStyle, makeKit, hero, menu, offer, review, list, gallery, meet, event, schedule, announce, thisOrThat, tipsCarousel, showcaseCarousel, label, body, fillSize, hair, photo } from './niche-kit.js';
import { txt, pic, box, stack, handleLine } from './tpl-kit.js';

export const FOOD = {
  id: 'food', name: 'Food & café', icon: 'heart',
  blurb: 'For cafés, restaurants, bakeries, food trucks and home cooks.',
  tags: [{ id: 'all', label: 'All' }, { id: 'launch', label: 'Specials & offers' }, { id: 'menu', label: 'Menus & hours' }, { id: 'events', label: 'Events' }, { id: 'recipes', label: 'Recipes' }, { id: 'social', label: 'Reviews & team' }],
  bgs: ['peach-mesh', 'cloud-dancer', 'terracotta-dunes', 'aura-golden-hour', 'olive-grove', 'aura-terracotta', 'mint-fog', 'paper'],
  fonts: [['youngserif', 400], ['lora', 500, true], ['pacifico', 400], ['dmsans', 400], ['dmsans', 600], ['dmsans', 700]],
  samples: ['food-donut', 'food-berry', 'food-citrus', 'food-bagel', 'clay-pair', 'olive-grove', 'sunset-glow'],
  accent: { light: '#c2410c', dark: '#fdba74' },
  start: { single: 'fd-sign', wide: 'fd-sign', carousel: 'fdc-menu', bg: 'peach-mesh' },
};

const S = kitStyle({
  display: { font: 'youngserif', weight: 400, lh: 1.02, spacing: -0.01 },
  italic: { font: 'lora', weight: 500, italic: true, lh: 1.1 },
  script: { font: 'pacifico', weight: 400, lh: 1.1 },
  label: { font: 'dmsans', weight: 700, size: 24, upper: true, spacing: 0.2 },
  text: { font: 'dmsans', weight: 400, size: 30, lh: 1.45 },
  strong: { font: 'dmsans', weight: 600 },
  num: { font: 'youngserif', weight: 400, lh: 0.9, spacing: -0.03 },
  frame: 'circle', radius: 32,
  card: '#fffaf2', cardInk: '#2b1d14', cardMuted: '#7a6758',
});

// ---------------------------------------------------------------- the kit's own posters
// Like the food posters people save: chunky retro serif lettering as big as the page, a dish that
// sits over the words, a price on a badge, and a black and white "daily paper" menu.

const up = (s) => String(s).toUpperCase();

/** Big lettering, a round dish over it, a price badge and a hand-written line. */
function signPoster(T, S, C) {
  const { W, H, u, m } = T;
  const colW = T.wide ? W * 0.5 : W - 2 * m;
  const words = up(C.title).split(' ');
  const size = Math.min(...words.map((wd) => fillSize(T, S.display, wd, colW)), T.wide ? 190 : T.tall ? 260 : 220);
  const ti = txt(T, 'title', words.join('\n'), { ...S.display, size, lh: 0.88, color: T.ink, align: T.wide ? 'left' : 'center', x: m, w: colW });
  const sc = txt(T, 'script', C.script, { ...S.script, size: T.wide ? 64 : 78, color: T.accent, align: T.wide ? 'left' : 'center', rot: -6, x: m, w: colW });
  const lab = label(T, S, 'label', C.label, { size: 22, align: T.wide ? 'left' : 'center', x: m, w: colW, top: T.top });
  const foot = label(T, S, 'foot', C.foot, { size: 20, color: T.muted, align: T.wide ? 'left' : 'center', x: m, w: colW });
  let d;
  let cx;
  let cy;
  if (T.wide) {
    d = Math.min(H - 2 * m, W * 0.4);
    cx = W - m - d / 2;
    cy = H / 2;
    stack([lab, ti, sc, foot], { middle: H / 2, gaps: [24 * u, 6 * u, 40 * u] });
  } else {
    foot.y = T.bottom - foot.h;
    lab.y = T.top;
    ti.y = lab.y + lab.h + 26 * u;
    sc.y = ti.y + ti.h - sc.h * 0.22;
    const top = sc.y + sc.h * 0.7;
    d = Math.min(W - 2 * m, foot.y - 40 * u - top) * (T.square ? 1 : 0.94);
    cx = W / 2;
    cy = (top + foot.y - 30 * u) / 2 + 10 * u;
  }
  const ph = pic(T, 'photo', { shape: 'circle', x: cx - d / 2, y: cy - d / 2, w: d, h: d, k: C.k ?? 0, shadow: 0.35 });
  const b = d * 0.34;
  const bx = cx + d * 0.5 * Math.cos(-0.7) - b * 0.5;
  const by = cy + d * 0.5 * Math.sin(-0.7) - b * 0.5;
  const badge = box(T, 'badge', { kind: 'burst', fill: T.accent, x: bx, y: by, w: b, h: b, rot: -12 });
  const price = txt(T, 'price', C.price, { ...S.display, size: (b / u) * 0.3, lh: 0.9, color: T.onAccent, align: 'center', rot: -12, x: bx, w: b });
  const note = txt(T, 'note', up(C.note), { ...S.label, size: Math.max(14, (b / u) * 0.085), spacing: 0.14, color: T.onAccent, align: 'center', rot: -12, x: bx, w: b });
  stack([note, price], { middle: by + b / 2, gaps: [2 * u] });
  // The script line sits over the lettering, so it goes after it; the dish covers the lettering's foot.
  return [lab, ti, ph, sc, badge, price, note, foot];
}

/** The daily paper: a masthead, rules, a dated line, the dish, its name and price, in black and white. */
function dailyPaper(T, S, C) {
  const { W, H, u, m } = T;
  const w = W - 2 * m;
  const mast = txt(T, 'title', up(C.masthead), { ...S.display, size: Math.min(fillSize(T, S.display, up(C.masthead), T.wide ? W * 0.44 : w), 240), lh: 0.9, color: T.ink, align: T.wide ? 'left' : 'center', x: m, w: T.wide ? W * 0.44 : w });
  const colW = T.wide ? W * 0.44 : w;
  const r1 = hair(T, 'rule1', m, 0, colW, { opacity: 0.8 });
  const date = label(T, S, 'date', C.date, { size: 20, color: T.ink, align: 'center', x: m, w: colW });
  const r2 = hair(T, 'rule2', m, 0, colW, { opacity: 0.8 });
  const dish = txt(T, 'dish', C.dish, { ...S.italic, size: T.wide ? 64 : 76, lh: 1.02, color: T.ink, align: T.wide ? 'left' : 'center', x: m, w: colW });
  const desc = body(T, S, 'body', C.desc, { size: 28, align: T.wide ? 'left' : 'center', x: m, w: colW });
  const price = txt(T, 'price', C.price, { ...S.num, size: T.wide ? 96 : 120, color: T.accent, align: T.wide ? 'left' : 'center', x: m, w: colW });
  const hd = handleLine(T, { ...S.label, size: 20, color: T.muted, align: T.wide ? 'left' : 'center', x: m, w: colW });
  const line = (r) => ({ h: r.h, set y(v) { r.y = v; } });
  if (T.wide) {
    const pw = W - 3 * m - colW;
    const ph = pic(T, 'photo', { x: W - m - pw, y: T.top, w: pw, h: T.bottom - T.top, k: C.k ?? 1 });
    Object.assign(ph, { bw: true, contrast: 0.12 });
    stack([mast, line(r1), date, line(r2), dish, desc, price], { middle: H / 2, gaps: [16 * u, 12 * u, 12 * u, 30 * u, 10 * u, 16 * u] });
    hd.y = T.bottom - hd.h;
    return [ph, mast, r1, date, r2, dish, desc, price, hd];
  }
  const top = stack([mast, line(r1), date, line(r2)], { top: T.top, gaps: [16 * u, 12 * u, 12 * u] });
  hd.y = T.bottom - hd.h;
  const low = stack([dish, desc, price], { bottom: hd.y - 26 * u, gaps: [10 * u, 10 * u] });
  const ph = pic(T, 'photo', { x: m, y: top.bottom + 34 * u, w, h: low.top - 34 * u - (top.bottom + 34 * u), k: C.k ?? 1 });
  Object.assign(ph, { bw: true, contrast: 0.12 });
  return [mast, r1, date, r2, ph, dish, desc, price, hd];
}

const kit = makeKit(FOOD, S, [
  ['fd-sign', 'Fresh daily', 'launch', signPoster, { label: 'New on the menu', title: 'Fresh pasta', script: 'made by hand, daily', price: '$14', note: 'Today', foot: 'Via Roma 12 · open till 10 pm', k: 0 }, { bgs: ['peach-mesh', 'paper', 'aura-golden-hour', 'cloud-dancer'] }],
  ['fd-paper', 'The daily paper', 'menu', dailyPaper, { masthead: 'The Daily', date: 'Tuesday · 30 September · No. 12', dish: 'Wood-fired margherita', desc: 'San Marzano tomato, fior di latte, basil, olive oil', price: '$16', k: 1 }, { bgs: ['cloud-dancer', 'studio-gray', 'peach-mesh', 'mint-fog'] }],

  ['fd-special', 'Today’s special', 'launch', hero, { label: 'Today’s special', title: 'Honey fig toast', sub: 'Ricotta · thyme · sea salt', cta: 'Only today · $12', k: 0, size: 130 }],
  ['fd-menu', 'Menu', 'menu', menu, { label: 'Breakfast & brunch', title: 'Our menu', items: [['Avocado toast', '$11', 'Sourdough, chilli, lime'], ['Shakshuka', '$13', 'Eggs in spiced tomato'], ['Buttermilk pancakes', '$12', 'Berries, maple, cream'], ['Granola bowl', '$9', 'Yoghurt, honey, fruit']], foot: 'Served every day until 2 pm', k: 1 }],
  ['fd-coffee', 'Coffee menu', 'menu', menu, { label: 'Coffee bar', title: 'Coffee', items: [['Espresso', '$3'], ['Flat white', '$4.5'], ['Oat latte', '$5'], ['Iced mocha', '$5.5'], ['Matcha latte', '$5.5'], ['Chai', '$4.5']], foot: 'Oat, almond and soy at no extra cost', k: 3 }],
  ['fd-hours', 'Opening hours', 'menu', schedule, { title: 'Opening hours', sub: 'Come say hi', rows: [['Monday – Friday', '7 am – 6 pm'], ['Saturday', '8 am – 5 pm'], ['Sunday', '9 am – 3 pm'], ['Holidays', 'Check our stories']], k: 2 }],
  ['fd-new', 'New on the menu', 'launch', announce, { small: 'New on the menu', big: 'Pistachio croissant', body: 'Baked every morning, filled to the edges.', cta: 'Try it this week', k: 0 }],
  ['fd-offer', 'Offer', 'launch', offer, { label: 'Every Tuesday', big: '2', unit: 'for 1', body: 'on all pastries after 3 pm', cta: 'See you there', k: 3 }, { pro: true }],
  ['fd-review', 'Review', 'social', review, { head: 'Kind words', quote: 'The best brunch in town. The pancakes are unreal and the coffee is always perfect.', name: 'Jordan P.', detail: 'on Google', k: 1 }],
  ['fd-recipe', 'Recipe', 'recipes', list, { head: ['Easy', 'granola'], items: [['3 cups of oats', 'rolled, not quick'], ['1 cup of nuts', 'chopped'], ['⅓ cup of honey', 'warmed with oil'], ['Bake 25 minutes', 'at 170 °C, stir halfway']], k: 3 }],
  ['fd-dishes', 'Our favourites', 'menu', gallery, { label: 'Most loved', title: 'Our favourites', italic: true, captions: ['Berry tart', 'Citrus salad', 'Glazed donut'], prices: ['$6', '$12', '$4'], k: 1 }, { photos: 3 }],
  ['fd-event', 'Event night', 'events', event, { label: 'Live music', day: '24', month: 'Friday · October', title: 'Jazz & wine night', rows: [['clock', '7 pm – 10 pm'], ['pin', 'At the café, 12 Harbour St'], ['tag', 'Free entry, book a table']], cta: 'Book a table', k: 2 }, { pro: true }],
  ['fd-chef', 'Meet the chef', 'social', meet, { role: 'Head chef', facts: ['Grew up baking with her grandma', 'Twelve years in kitchens', 'Loves anything with citrus'], k: 2 }],
  ['fd-this-that', 'This or that', 'social', thisOrThat, { label: 'Settle it', title: 'Sweet or savoury?', a: 'Donut', b: 'Bagel', foot: 'Tell us in the comments', k: 0 }, { photos: 2 }],
], [
  ['fdc-menu', 'Our menu', 'menu', showcaseCarousel, { label: 'This season', title: 'What’s on the menu', items: [['Glazed donut', 'Brioche dough, raspberry glaze', '$4'], ['Cherry bowl', 'Yoghurt, granola, cherries', '$9'], ['Citrus salad', 'Blood orange, fennel, mint', '$12'], ['Bagel & schmear', 'Everything bagel, cream cheese', '$6']], end: 'Hungry yet?', endBody: 'Order ahead with the link in our bio.', cta: 'Order ahead', k: 0 }],
  ['fdc-recipe', 'Recipe steps', 'recipes', tipsCarousel, { label: 'Recipe', cover: (n) => `Lemon cake in ${n} steps`, step: 'Step', points: [['Cream butter and sugar', 'Beat until pale and fluffy, about 4 minutes.'], ['Add eggs and zest', 'One egg at a time, then the zest of two lemons.'], ['Fold in the flour', 'Gently, just until no streaks are left.'], ['Bake', '40 minutes at 170 °C, until a skewer comes out clean.'], ['Glaze', 'Icing sugar and lemon juice, poured on warm.']], end: 'Save it for Sunday', k: 2 }],
]);

export const FOOD_TEMPLATES = kit.templates;
export const FOOD_CAROUSELS = kit.carousels;
