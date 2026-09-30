// Layouts: the Food & café kit, for cafés, restaurants, bakeries and home cooks.

import { kitStyle, makeKit, hero, menu, offer, review, list, gallery, meet, event, schedule, announce, thisOrThat, tipsCarousel, showcaseCarousel } from './niche-kit.js';

export const FOOD = {
  id: 'food', name: 'Food & café', icon: 'heart',
  blurb: 'For cafés, restaurants, bakeries, food trucks and home cooks.',
  tags: [{ id: 'all', label: 'All' }, { id: 'launch', label: 'Specials & offers' }, { id: 'menu', label: 'Menus & hours' }, { id: 'events', label: 'Events' }, { id: 'recipes', label: 'Recipes' }, { id: 'social', label: 'Reviews & team' }],
  bgs: ['peach-mesh', 'cloud-dancer', 'terracotta-dunes', 'aura-golden-hour', 'olive-grove', 'aura-terracotta', 'mint-fog', 'paper'],
  fonts: [['youngserif', 400], ['lora', 500, true], ['pacifico', 400], ['dmsans', 400], ['dmsans', 600], ['dmsans', 700]],
  samples: ['food-donut', 'food-berry', 'food-citrus', 'food-bagel', 'clay-pair', 'olive-grove', 'sunset-glow'],
  accent: { light: '#c2410c', dark: '#fdba74' },
  start: { single: 'fd-special', wide: 'fd-special', carousel: 'fdc-menu', bg: 'peach-mesh' },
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

const kit = makeKit(FOOD, S, [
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
