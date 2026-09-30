// Layouts: kits for a line of work (a niche). Each has its own templates and carousels (in the
// shared TEMPLATES and CAROUSELS lists, marked with `niche`), backgrounds that suit it, fonts,
// sample pictures, the kinds of posts it needs (tags) and what a new layout starts from.

import { BEAUTY_BGS, BEAUTY_FONTS, BEAUTY_SAMPLES } from './niche-beauty.js';

export const NICHES = [
  {
    id: 'beauty', name: 'Beauty & makeup', icon: 'sparkles',
    blurb: 'For makeup artists, skincare brands, salons, lash and brow studios and nail techs.',
    tags: [
      { id: 'all', label: 'All' },
      { id: 'launch', label: 'Launches & offers' },
      { id: 'results', label: 'Before & after' },
      { id: 'services', label: 'Prices & booking' },
      { id: 'tips', label: 'Tips & tutorials' },
      { id: 'social', label: 'Reviews & giveaways' },
    ],
    bgs: BEAUTY_BGS, fonts: BEAUTY_FONTS, samples: BEAUTY_SAMPLES,
    // What a new layout starts from: a template for single pages, a carousel for multi-page formats.
    start: { single: 'b-launch', wide: 'b-launch', carousel: 'bc-tutorial', bg: 'aura-cotton-candy' },
  },
];

export const nicheById = (id) => NICHES.find((n) => n.id === id) || null;
