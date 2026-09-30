// Layouts: the Travel kit, for travellers, guides, hotels and tour companies.

import { kitStyle, makeKit, hero, list, gallery, facts, schedule, announce, review, tip, quote, event, tipsCarousel, showcaseCarousel } from './niche-kit.js';

export const TRAVEL = {
  id: 'travel', name: 'Travel', icon: 'globe',
  blurb: 'For travellers, travel creators, guides, hotels and tour companies.',
  tags: [{ id: 'all', label: 'All' }, { id: 'places', label: 'Places' }, { id: 'plans', label: 'Itineraries & budgets' }, { id: 'tips', label: 'Tips & packing' }, { id: 'stays', label: 'Stays & tours' }],
  bgs: ['ocean-calm', 'sunset-glow', 'misty-mountains', 'aura-golden-hour', 'olive-grove', 'soft-horizon', 'retro-sunset', 'cloud-dancer'],
  fonts: [['fraunces', 700], ['fraunces', 500, true], ['caveat', 700], ['outfit', 400], ['outfit', 600], ['outfit', 700]],
  samples: ['travel-globe', 'blue-ridge', 'ocean-calm', 'sunset-glow', 'misty-mountains', 'blue-sky', 'city-dusk', 'olive-grove'],
  accent: { light: '#0f766e', dark: '#7ee0d3' },
  start: { single: 'tv-destination', wide: 'tv-destination', carousel: 'tvc-places', bg: 'ocean-calm' },
};

const S = kitStyle({
  display: { font: 'fraunces', weight: 700, lh: 0.98, spacing: -0.02 },
  italic: { font: 'fraunces', weight: 500, italic: true, lh: 1.04 },
  script: { font: 'caveat', weight: 700, lh: 0.95 },
  label: { font: 'outfit', weight: 600, size: 24, upper: true, spacing: 0.22 },
  text: { font: 'outfit', weight: 400, size: 30, lh: 1.45 },
  strong: { font: 'outfit', weight: 600 },
  num: { font: 'fraunces', weight: 700, lh: 0.9, spacing: -0.04 },
  frame: 'rect', radius: 28,
  card: '#fffdf8', cardInk: '#1c2321', cardMuted: '#62706c',
});

const kit = makeKit(TRAVEL, S, [
  ['tv-destination', 'Destination', 'places', hero, { label: 'Next stop', title: 'Lisbon', sub: 'Five days · city, sea and sun', cta: 'The full guide', k: 0, size: 170 }],
  ['tv-itinerary', 'Itinerary', 'plans', schedule, { title: '5 days in Lisbon', sub: 'Our plan, day by day', rows: [['Day 1', 'Alfama and the castle'], ['Day 2', 'Belém and pastéis'], ['Day 3', 'A day trip to Sintra'], ['Day 4', 'Beaches of Cascais'], ['Day 5', 'Markets and fado']], k: 1 }],
  ['tv-budget', 'Trip budget', 'plans', facts, { label: 'What it cost', title: 'A week in Lisbon', facts: [['$420', 'Flights', 'globe'], ['$560', 'Stay', 'pin'], ['$280', 'Food', 'heart'], ['$1.3k', 'Total', 'tag']], k: 2 }],
  ['tv-packing', 'Packing list', 'tips', list, { head: ['Packing', 'list'], items: [['Comfy shoes', 'the hills are real'], ['A light jacket', 'windy by the sea'], ['Power adapter', 'type F'], ['Refillable bottle', 'fountains everywhere'], ['A small day bag', 'for trams and markets']], check: true, k: 3 }],
  ['tv-places', 'Places to see', 'places', gallery, { label: 'Don’t miss', title: 'Three favourite spots', italic: true, captions: ['Miradouro', 'Old town', 'The coast'], k: 0 }, { photos: 3 }],
  ['tv-diary', 'Photo diary', 'places', announce, { small: 'Day 3 · Sintra', big: 'Golden hour', body: 'Castles in the mist, then the sun came out.', k: 3 }],
  ['tv-tip', 'Travel tip', 'tips', tip, { label: 'Travel tip', title: 'Go early, stay late', body: 'The famous spots are quiet before 9 am and after sunset.', k: 1 }],
  ['tv-review', 'Stay review', 'stays', review, { head: 'Where we stayed', quote: 'A tiny guesthouse with a rooftop and the best breakfast of the trip. We would go back tomorrow.', name: 'Casa Azul', detail: 'Alfama · from $110 a night', k: 2 }, { pro: true }],
  ['tv-quote', 'Travel quote', 'tips', quote, { quote: 'Collect moments, not things.', by: '{handle}' }],
  ['tv-tour', 'Tour date', 'stays', event, { label: 'Small-group tour', day: '03', month: 'May · 8 days', title: 'Portugal coast to coast', rows: [['pin', 'Lisbon to Porto'], ['check', 'Max 12 travellers'], ['tag', 'From $1,480']], cta: 'Reserve your place', k: 0 }, { pro: true }],
  ['tv-bucket', 'Bucket list', 'places', list, { head: ['Bucket', 'list'], items: [['Northern lights', 'Norway'], ['Hot air balloons', 'Cappadocia'], ['The Dolomites', 'Italy'], ['Cherry blossoms', 'Kyoto']], k: 1 }],
], [
  ['tvc-places', 'Places to visit', 'places', showcaseCarousel, { label: 'Portugal', title: 'Places you have to see', items: [['Sintra', 'Fairytale palaces in the hills', ''], ['Cascais', 'A beach town by the train', ''], ['Porto', 'Port wine and river views', ''], ['The Algarve', 'Cliffs, caves and coves', '']], end: 'Where next?', endBody: 'Save this for your trip.', cta: 'Full guide in bio', k: 0 }],
  ['tvc-trip', 'Itinerary carousel', 'plans', tipsCarousel, { label: 'Itinerary', cover: (n) => `${n} perfect days in Lisbon`, step: 'Day', points: [['Alfama and the castle', 'Get lost in the lanes, then watch sunset from the walls.'], ['Belém', 'The tower, the monastery, and warm custard tarts.'], ['Sintra', 'Take the early train; palaces before the crowds.'], ['Cascais', 'Beach in the morning, seafood lunch by the bay.'], ['Markets and fado', 'Time Out Market by day, fado in Alfama by night.']], end: 'Save it for your trip', k: 1 }],
]);

export const TRAVEL_TEMPLATES = kit.templates;
export const TRAVEL_CAROUSELS = kit.carousels;
