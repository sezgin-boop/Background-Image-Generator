// Layouts: kits for a line of work (a niche). Each has its own templates and carousels (in the
// shared TEMPLATES and CAROUSELS lists, marked with `niche`), backgrounds that suit it, fonts,
// sample pictures, the kinds of posts it needs (tags) and what a new layout starts from.

import { BEAUTY_BGS, BEAUTY_FONTS, BEAUTY_SAMPLES, BEAUTY_TEMPLATES, BEAUTY_CAROUSELS } from './niche-beauty.js';
import { SALON, SALON_TEMPLATES, SALON_CAROUSELS } from './niche-salon.js';
import { FOOD, FOOD_TEMPLATES, FOOD_CAROUSELS } from './niche-food.js';
import { FITNESS, FITNESS_TEMPLATES, FITNESS_CAROUSELS } from './niche-fitness.js';
import { REALESTATE, REALESTATE_TEMPLATES, REALESTATE_CAROUSELS } from './niche-realestate.js';
import { FASHION, FASHION_TEMPLATES, FASHION_CAROUSELS } from './niche-fashion.js';
import { WEDDING, WEDDING_TEMPLATES, WEDDING_CAROUSELS } from './niche-wedding.js';
import { BUSINESS, BUSINESS_TEMPLATES, BUSINESS_CAROUSELS } from './niche-business.js';
import { TRAVEL, TRAVEL_TEMPLATES, TRAVEL_CAROUSELS } from './niche-travel.js';
import { CREATOR, CREATOR_TEMPLATES, CREATOR_CAROUSELS } from './niche-creator.js';
import { WELLNESS, WELLNESS_TEMPLATES, WELLNESS_CAROUSELS } from './niche-wellness.js';
import { FINANCE, FINANCE_TEMPLATES, FINANCE_CAROUSELS } from './niche-finance.js';
import { PHOTO, PHOTO_TEMPLATES, PHOTO_CAROUSELS } from './niche-photo.js';
import { UGC, UGC_TEMPLATES, UGC_CAROUSELS } from './niche-ugc.js';
import { MARKETING, MARKETING_TEMPLATES, MARKETING_CAROUSELS } from './niche-marketing.js';
import { LIFESTYLE, LIFESTYLE_TEMPLATES, LIFESTYLE_CAROUSELS } from './niche-lifestyle.js';
import { DAILY, DAILY_TEMPLATES, DAILY_CAROUSELS } from './niche-daily.js';
import { NEWYEAR_KIT, NEWYEAR_TEMPLATES, NEWYEAR_CAROUSELS } from './niche-newyear.js';
import { TRENDS, TRENDS_TEMPLATES, TRENDS_CAROUSELS } from './niche-trends.js';

// New Year leads the list while it's the season (December and the first half of January), and closes it after.
const newYearSeason = (d = new Date()) => d.getMonth() === 11 || (d.getMonth() === 0 && d.getDate() <= 15);

export const NICHES = [
  ...(newYearSeason() ? [NEWYEAR_KIT] : []),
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
  CREATOR, TRENDS, UGC, LIFESTYLE, DAILY, SALON, FOOD, FITNESS, REALESTATE, FASHION, WEDDING, PHOTO, BUSINESS, MARKETING, WELLNESS, FINANCE, TRAVEL,
  ...(newYearSeason() ? [] : [NEWYEAR_KIT]),
];

/** Every kit's templates and carousels (added to TEMPLATES and CAROUSELS). */
export const KIT_TEMPLATES = [...NEWYEAR_TEMPLATES, ...BEAUTY_TEMPLATES, ...SALON_TEMPLATES, ...FOOD_TEMPLATES, ...FITNESS_TEMPLATES, ...REALESTATE_TEMPLATES, ...FASHION_TEMPLATES, ...WEDDING_TEMPLATES, ...BUSINESS_TEMPLATES, ...TRAVEL_TEMPLATES, ...CREATOR_TEMPLATES, ...WELLNESS_TEMPLATES, ...FINANCE_TEMPLATES, ...PHOTO_TEMPLATES, ...UGC_TEMPLATES, ...MARKETING_TEMPLATES, ...LIFESTYLE_TEMPLATES, ...DAILY_TEMPLATES, ...TRENDS_TEMPLATES];
export const KIT_CAROUSELS = [...NEWYEAR_CAROUSELS, ...BEAUTY_CAROUSELS, ...SALON_CAROUSELS, ...FOOD_CAROUSELS, ...FITNESS_CAROUSELS, ...REALESTATE_CAROUSELS, ...FASHION_CAROUSELS, ...WEDDING_CAROUSELS, ...BUSINESS_CAROUSELS, ...TRAVEL_CAROUSELS, ...CREATOR_CAROUSELS, ...WELLNESS_CAROUSELS, ...FINANCE_CAROUSELS, ...PHOTO_CAROUSELS, ...UGC_CAROUSELS, ...MARKETING_CAROUSELS, ...LIFESTYLE_CAROUSELS, ...DAILY_CAROUSELS, ...TRENDS_CAROUSELS];

export const nicheById = (id) => NICHES.find((n) => n.id === id) || null;

// Each kit's picture in the kit list (one of its own sample photos, samples/<id>.webp), so the
// kits look like what they make, and no two look alike.
export const KIT_COVERS = {
  newyear: 'champagne-drape',   beauty: 'beauty-pearls', creator: 'clay-pair', trends: 'garden-wash', ugc: 'soft-pastel', lifestyle: 'blue-sky',
  daily: 'sunset-glow', salon: 'salon-drops', food: 'food-berry', fitness: 'fit-ring', realestate: 'home-house',
  fashion: 'fashion-noir', wedding: 'wedding-rings', photo: 'misty-mountains', business: 'biz-desk',
  marketing: 'city-dusk', wellness: 'olive-grove', finance: 'biz-sphere', travel: 'travel-globe',
};
export const kitCover = (id) => `/samples/${KIT_COVERS[id] || nicheById(id)?.samples?.[0] || 'soft-pastel'}.webp`;
