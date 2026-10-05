// Layouts: the UGC creators kit, for creators who make videos for brands (and the influencers who
// pitch them), in pink or in black: a media kit, a phone with your video on it, the brands you've
// worked with, rates, ad results, UGC vs a studio ad, and a phone portfolio carousel.

import { kitStyle, makeKit, menu, review } from './niche-kit.js';
import { searchHook, chat, bigNumbers, lineCarousel, notesCarousel } from './trend-kit.js';
import { mediaKit, phoneShot, logoWall, versus, phoneCarousel } from './trend-blocks.js';

export const UGC = {
  id: 'ugc', name: 'UGC creators', icon: 'video',
  blurb: 'For UGC creators and influencers working with brands, in pink or in black.',
  tags: [{ id: 'all', label: 'All' }, { id: 'kit', label: 'Media kit & rates' }, { id: 'work', label: 'Portfolio & results' }, { id: 'tips', label: 'Hooks & pitching' }],
  bgs: ['strawberry-milk', 'onyx', 'candy-cloud', 'blush-clay', 'ruby', 'peach-sorbet'],
  fonts: [['bricolage', 800], ['bricolage', 700], ['instrument', 400, true], ['dmsans', 400], ['dmsans', 700], ['inter', 500], ['inter', 600], ['inter', 700],
    ['archivo', 400], ['playfair', 700, true], ['unbounded', 700], ['bebas', 400], ['syne', 700], ['dmserif', 400], ['montserrat', 600], ['cormorant', 600, true]],
  samples: ['soft-pastel', 'champagne-drape', 'clay-pair', 'chrome-pill', 'sunset-glow', 'city-dusk'],
  accent: { light: '#ff2d87', dark: '#ff5fa8' },
  start: { single: 'ugc-kit', wide: 'ugc-phone', carousel: 'ugcc-portfolio', bg: 'strawberry-milk' },
};

const S = kitStyle({
  display: { font: 'bricolage', weight: 800, lh: 0.98, spacing: -0.04 },
  italic: { font: 'instrument', weight: 400, italic: true, lh: 1.02 },
  script: { font: 'caveat', weight: 700, lh: 0.95 },
  label: { font: 'dmsans', weight: 700, size: 20, upper: true, spacing: 0.16 },
  text: { font: 'dmsans', weight: 400, size: 30, lh: 1.45 },
  strong: { font: 'dmsans', weight: 700 },
  num: { font: 'bricolage', weight: 800, lh: 0.9, spacing: -0.04 },
  frame: 'rect', radius: 28,
  card: '#ffffff', cardInk: '#141414', cardMuted: '#6b6b70',
});

const kit = makeKit(UGC, S, [
  ['ugc-kit', 'Media kit', 'kit', mediaKit, { label: 'Media kit', name: '{name}', role: 'UGC creator · beauty, skincare and home', niches: ['Beauty', 'Skincare', 'Home'], stats: [['48K', 'Followers'], ['120K', 'Avg. views'], ['6.4%', 'Engagement']], brands: ['Lumina', 'Oat & Ivy', 'Maison Sol'], cta: 'hello@yourname.com', k: 0 }, { bgs: ['strawberry-milk', 'onyx', 'candy-cloud', 'blush-clay'] }],
  ['ugc-phone', 'Phone mockup', 'work', phoneShot, { label: 'UGC that sells', title: 'Videos that feel like a friend’s tip', sub: 'Filmed at home, made for ads: hooks, demos and honest reviews.', cta: 'See my portfolio', caption: 'ok this serum actually changed my morning routine', likes: '24.8K', comments: '312', saves: '4.1K', k: 1 }, { bgs: ['onyx', 'strawberry-milk', 'candy-cloud', 'ruby'] }],
  ['ugc-brands', 'Brands I’ve worked with', 'kit', logoWall, { label: 'Trusted by', title: 'Brands I’ve worked with', brands: ['Lumina', 'Oat & Ivy', 'NOVÉ', 'Maison Sol', 'fieldday', 'Glow Lab', 'Kindred', 'Petal & Co.', 'Arlo'], note: 'Your brand next? Link in bio.' }],
  ['ugc-rates', 'Rates', 'kit', menu, { label: 'Rates', title: 'UGC packages', items: [['One video', '$180', '30 seconds · 2 hooks · raw files'], ['Three videos', '$480', 'three angles · captions'], ['Photo set', '$220', '10 styled product photos'], ['Usage rights', '+30%', '30 days of paid ads']], foot: 'Ask me for a bundle', k: 2 }],
  ['ugc-results', 'Ad results', 'work', bigNumbers, { label: 'Results', title: 'What one video did', rows: [['3.2x', 'return on ad spend in the first month'], ['−41%', 'cost per purchase, against studio ads'], ['2.1M', 'views across TikTok and Reels']], source: 'Skincare brand · paid campaign · 30 days' }],
  ['ugc-vs', 'Studio ad vs UGC', 'tips', versus, { label: 'Why UGC', title: 'Studio ad vs UGC', a: 'Studio ad', b: 'UGC', rows: [['Looks like an ad, gets skipped', 'Looks like a friend’s post'], ['Weeks to make', 'Ready in days'], ['One polished version', 'Many hooks to test'], ['Costs thousands', 'A fraction of that']], foot: 'This is why your next ad should be UGC.' }],
  ['ugc-hook', 'Search hook', 'tips', searchHook, { query: 'how to get paid for ugc', hints: ['how to get paid for ugc with no followers', 'how to pitch brands for ugc'], answer: 'You don’t need followers.', sub: 'Brands pay for the video, not your audience. Here’s how I started.' }],
  ['ugc-dm', 'Brand DM', 'work', chat, { name: 'Brand partnerships', status: 'Today 9:41', msgs: [['l', 'Hi! We loved your skincare videos.'], ['l', 'Would you make three for our launch?'], ['r', 'I’d love to! Sending my rates now.'], ['l', 'Perfect. Let’s do it.']], foot: 'Booking brand work for next month', k: 3 }, { photos: 1 }],
  ['ugc-review', 'Brand review', 'work', review, { head: 'From the brand', quote: 'Her videos beat our studio ads in the first week. We’ve booked her for every launch since.', name: 'Head of growth', detail: 'Lumina Skincare', k: 4 }],
], [
  ['ugcc-portfolio', 'Phone portfolio', 'work', phoneCarousel, { label: 'Portfolio', title: 'UGC that sold out', items: [['Lumina', 'Skincare · testimonial', '3.2x ROAS', 'the serum that fixed my skin barrier'], ['Oat & Ivy', 'Food · unboxing', '1.4M views', 'unboxing the snack box everyone’s talking about'], ['Maison Sol', 'Home · demo', '−38% CPA', 'the lamp that makes my room feel like a hotel'], ['Glow Lab', 'Beauty · get ready', '12% CTR', 'get ready with me in five minutes']], end: 'Let’s make your next ad', cta: 'Book a call' }, { bgs: ['onyx', 'strawberry-milk', 'candy-cloud', 'ruby'] }],
  ['ugcc-process', 'My process', 'tips', lineCarousel, { label: 'How I work', title: 'From brief to video in five days', sub: 'Follow the line →', points: [['Brief', 'Your product, your customer, and the one thing to say.'], ['Hooks', 'Three openings to test, written for the first second.'], ['Film', 'At home, in real light, the way people really use it.'], ['Edit', 'Captions, cuts and sound, in 9:16 and 4:5.']], end: 'Ready to test some hooks?', cta: 'Send me your brief' }],
  ['ugcc-pitch', 'Pitching notes', 'tips', notesCarousel, { folder: 'Notes', label: 'Saved notes', cover: 'How I pitch brands (and get replies)', notes: [
    { title: 'Find the right person', items: [['The growth or social lead', true], ['Not the info@ inbox', true], ['Check who posts their ads', false]] },
    { title: 'Lead with their product', items: [['Film a 15-second sample', true], ['Use their real customer’s words', true], ['Keep it under 80 words', false]] },
    { title: 'Make it easy to say yes', items: [['One clear package', true], ['Your rate, up front', false], ['A date you can deliver', false]] },
    { title: 'Follow up once', items: [['Five days later', true], ['A new hook idea, not “just checking in”', false], ['Then let it go', false]] },
  ], end: 'Save this for your next pitch' }, { bgs: ['strawberry-milk', 'candy-cloud', 'blush-clay', 'onyx'] }],
]);

export const UGC_TEMPLATES = kit.templates;
export const UGC_CAROUSELS = kit.carousels;
