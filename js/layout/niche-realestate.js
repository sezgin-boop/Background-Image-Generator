// Layouts: the Real estate kit, for agents, brokers and property managers.

import { kitStyle, makeKit, hero, offer, review, tip, list, gallery, meet, event, facts, announce, steps, tipsCarousel, showcaseCarousel } from './niche-kit.js';

export const REALESTATE = {
  id: 'realestate', name: 'Real estate', icon: 'city',
  blurb: 'For agents, brokers, property managers and holiday rentals.',
  tags: [{ id: 'all', label: 'All' }, { id: 'listings', label: 'Listings' }, { id: 'events', label: 'Open houses' }, { id: 'news', label: 'Sold & news' }, { id: 'tips', label: 'Tips' }, { id: 'social', label: 'Reviews & agent' }],
  bgs: ['cloud-dancer', 'studio-gray', 'soft-horizon', 'olive-grove', 'midnight-blue', 'quiet-gold', 'paper', 'blueprint-lines'],
  fonts: [['manrope', 400], ['manrope', 600], ['manrope', 700], ['manrope', 800], ['playfair', 400, true], ['playfair', 500]],
  samples: ['home-house', 'home-blocks', 'city-dusk', 'misty-mountains', 'ocean-calm', 'olive-grove', 'blue-ridge'],
  accent: { light: '#1d4ed8', dark: '#bfd3ff' },
  start: { single: 're-listed', wide: 're-listed', carousel: 'rec-tour', bg: 'cloud-dancer' },
};

const S = kitStyle({
  display: { font: 'manrope', weight: 800, lh: 1.0, spacing: -0.03 },
  italic: { font: 'playfair', weight: 400, italic: true, lh: 1.08 },
  script: { font: 'playfair', weight: 400, italic: true, lh: 1.0 },
  label: { font: 'manrope', weight: 700, size: 22, upper: true, spacing: 0.2 },
  text: { font: 'manrope', weight: 400, size: 30, lh: 1.45 },
  strong: { font: 'manrope', weight: 700 },
  num: { font: 'manrope', weight: 800, lh: 0.9, spacing: -0.05 },
  frame: 'rect', radius: 22,
  card: '#ffffff', cardInk: '#101828', cardMuted: '#5b6474',
});

const kit = makeKit(REALESTATE, S, [
  ['re-listed', 'Just listed', 'listings', facts, { label: 'Just listed', title: '14 Linden Avenue', sub: 'A light-filled family home with a garden, close to schools and the park.', facts: [['$685k', 'Price', 'tag'], ['4', 'Bedrooms', 'check'], ['2', 'Bathrooms', 'check'], ['180 m²', 'Living space', 'plus']], k: 0 }],
  ['re-open', 'Open house', 'events', event, { label: 'Open house', day: '16', month: 'Sunday · March', title: '14 Linden Avenue', rows: [['clock', '11 am – 1 pm'], ['pin', 'Northside, near the park'], ['check', 'No appointment needed']], cta: 'Get directions', k: 0 }],
  ['re-sold', 'Sold', 'news', announce, { small: 'Another one', big: 'Sold', body: 'Over the asking price in 9 days. Thinking of selling? Let’s talk.', cta: 'Free valuation', k: 1 }],
  ['re-reduced', 'Price reduced', 'listings', offer, { label: 'Price reduced', big: '$20k', unit: 'less', body: 'on this sunny two-bed apartment', cta: 'Book a viewing', k: 2 }, { pro: true }],
  ['re-listing', 'Featured home', 'listings', hero, { label: 'Featured listing', title: 'The Garden House', sub: '3 beds · 2 baths · $540k', cta: 'Book a viewing', k: 0, size: 120 }],
  ['re-review', 'Client review', 'social', review, { head: 'Happy homeowners', quote: 'We found our dream home in three weeks. Honest advice, no pressure, and always one call away.', name: 'The Nguyen family', detail: 'Bought in May', k: 2 }],
  ['re-tip', 'Buyer tip', 'tips', tip, { label: 'Buyer tip', title: 'Get pre-approved first', body: 'Knowing your budget makes your offer stronger and your search faster.', k: 1 }],
  ['re-checklist', 'Moving checklist', 'tips', list, { head: ['Moving', 'checklist'], items: [['Book the movers', '6 weeks before'], ['Change your address', 'bank, post, work'], ['Set up utilities', 'power, water, internet'], ['Pack a first-night box', 'kettle, chargers, sheets']], check: true, k: 0 }],
  ['re-area', 'Neighbourhood', 'listings', gallery, { label: 'Why we love', title: 'Northside', italic: true, captions: ['Riverside walks', 'Morning coffee', 'Parks & schools'], k: 3 }, { photos: 3 }],
  ['re-agent', 'Meet your agent', 'social', meet, { hello: 'Meet', role: 'Licensed agent', facts: ['120 homes sold', 'Born and raised here', 'Answers the phone, always'], k: 1 }],
  ['re-sell', 'How to sell', 'tips', steps, { title: 'Selling in 3 steps', steps: ['A free valuation', 'Photos and a plan', 'Offers and a smooth close'], foot: 'Call or message any time', k: 2 }],
  ['re-market', 'Market update', 'news', facts, { label: 'Market update', title: 'Northside this month', facts: [['+4.2%', 'Prices', 'plus'], ['21 days', 'On the market', 'clock'], ['38', 'Homes sold', 'check'], ['102%', 'Of asking', 'tag']], k: 1 }, { pro: true }],
], [
  ['rec-tour', 'Property tour', 'listings', showcaseCarousel, { label: 'Take the tour', title: '14 Linden Avenue', items: [['The kitchen', 'Stone tops, a big island and garden views', ''], ['Living room', 'Tall windows, oak floors, a fireplace', ''], ['Main bedroom', 'A walk-in wardrobe and its own bathroom', ''], ['The garden', 'Sunny all afternoon, with a veggie patch', '']], end: 'Come and see it', endBody: 'Open house Sunday, 11 am – 1 pm.', cta: 'Book a viewing', k: 0 }],
  ['rec-buyer', 'First-home tips', 'tips', tipsCarousel, { label: 'First home', cover: (n) => `${n} tips for first-time buyers`, step: 'Tip', points: [['Know your budget', 'Add 5% for fees, moving and the first repairs.'], ['Visit twice', 'Once in the day, once in the evening.'], ['Check the light', 'North, south, east or west changes everything.'], ['Look past the paint', 'Paint is cheap; roofs and windows are not.'], ['Ask about the area', 'Plans for new roads or buildings nearby.']], end: 'Save these for your search', k: 1 }],
]);

export const REALESTATE_TEMPLATES = kit.templates;
export const REALESTATE_CAROUSELS = kit.carousels;
