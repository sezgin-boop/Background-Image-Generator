// Layouts: the Small business & coaching kit, for founders, consultants, coaches and creators.

import { kitStyle, makeKit, hero, offer, review, tip, list, meet, event, facts, announce, steps, menu, quote, tipsCarousel, showcaseCarousel } from './niche-kit.js';

export const BUSINESS = {
  id: 'business', name: 'Small business & coaches', icon: 'card',
  blurb: 'For founders, consultants, coaches, creators and local shops.',
  tags: [{ id: 'all', label: 'All' }, { id: 'launch', label: 'Launches & offers' }, { id: 'teach', label: 'Tips & lessons' }, { id: 'proof', label: 'Results & reviews' }, { id: 'services', label: 'Services & events' }],
  bgs: ['cloud-dancer', 'aura-sapphire', 'studio-gray', 'slide-deck', 'midnight-blue', 'mint-fog', 'soft-horizon', 'paper'],
  fonts: [['jakarta', 400], ['jakarta', 600], ['jakarta', 700], ['jakarta', 800], ['fraunces', 500, true], ['caveat', 700]],
  samples: ['biz-desk', 'biz-sphere', 'biz-steps', 'clay-pair', 'chrome-pill', 'soft-pastel'],
  accent: { light: '#3050ff', dark: '#a9bbff' },
  start: { single: 'bz-launch', wide: 'bz-launch', carousel: 'bzc-tips', bg: 'cloud-dancer' },
};

const S = kitStyle({
  display: { font: 'jakarta', weight: 800, lh: 1.0, spacing: -0.035 },
  italic: { font: 'fraunces', weight: 500, italic: true, lh: 1.06 },
  script: { font: 'caveat', weight: 700, lh: 0.95 },
  label: { font: 'jakarta', weight: 700, size: 22, upper: true, spacing: 0.18 },
  text: { font: 'jakarta', weight: 400, size: 30, lh: 1.45 },
  strong: { font: 'jakarta', weight: 700 },
  num: { font: 'jakarta', weight: 800, lh: 0.9, spacing: -0.05 },
  frame: 'rect', radius: 26,
  card: '#ffffff', cardInk: '#0f172a', cardMuted: '#5b6576',
});

const kit = makeKit(BUSINESS, S, [
  ['bz-launch', 'Launch', 'launch', hero, { label: 'Now open', title: 'Your studio for calm finances', sub: 'Bookkeeping · tax · advice', cta: 'Book a free call', k: 0, size: 110 }],
  ['bz-offer', 'Offer', 'launch', offer, { label: 'This week', big: '30', unit: '% off', body: 'the full course, for the first 50', cta: 'Grab a seat', k: 1 }, { pro: true }],
  ['bz-testimonial', 'Testimonial', 'proof', review, { head: 'What clients say', quote: 'In three months we doubled our leads and I finally took a weekend off.', name: 'Priya S.', detail: 'Founder, Bloom Studio', k: 0 }],
  ['bz-lesson', 'Lesson', 'teach', tip, { label: 'Lesson 12', title: 'Price the result, not the hour', body: 'People pay for what changes for them. Show that first, then the price.', k: 1 }],
  ['bz-mistakes', 'Mistakes list', 'teach', list, { head: ['5 mistakes', 'to skip'], items: [['No clear offer', 'say what you do in one line'], ['Posting without a goal', 'every post has a job'], ['Discounting too soon', 'add value first'], ['No follow-up', 'most sales happen after 5 touches'], ['Doing it all alone', 'ask for help early']], k: 2 }],
  ['bz-how', 'How it works', 'services', steps, { title: 'How it works', steps: ['A free 20-minute call', 'A plan made for you', 'Weekly check-ins'], foot: 'Spots open this month: 4', k: 0 }],
  ['bz-services', 'Services & prices', 'services', menu, { label: 'Work with me', title: 'Services', items: [['Strategy session', '$150', '90 minutes, a clear plan'], ['Monthly coaching', '$450', 'Four calls and chat support'], ['Brand audit', '$300', 'A full review with notes'], ['Workshop for teams', 'from $1.2k', 'Half a day, on site or online']], foot: 'Book through the link in bio', k: 1 }],
  ['bz-webinar', 'Webinar', 'services', event, { label: 'Free webinar', day: '08', month: 'Thursday · May', title: 'Grow on social in 30 days', rows: [['clock', '6 pm, 60 minutes'], ['globe', 'Online, on Zoom'], ['gift', 'A free planner for everyone']], cta: 'Save my seat', k: 2 }, { pro: true }],
  ['bz-results', 'Results', 'proof', facts, { label: 'Year one', title: 'What we built together', facts: [['240', 'Clients', 'check'], ['4.9★', 'Rating', 'star'], ['38%', 'Average growth', 'plus'], ['12', 'Countries', 'globe']], k: 0 }],
  ['bz-founder', 'Meet the founder', 'proof', meet, { hello: 'Hi, I’m', role: 'Founder & coach', facts: ['Built two companies', 'Ten years in marketing', 'Believes in small, steady steps'], k: 1 }],
  ['bz-quote', 'Quote', 'teach', quote, { quote: 'Done is better than perfect. Then make it better.', by: '{name}' }],
  ['bz-news', 'Announcement', 'launch', announce, { small: 'Big news', big: 'We’re hiring', body: 'A part-time designer who loves small brands. Remote, flexible.', cta: 'Apply now', k: 2 }],
], [
  ['bzc-tips', 'Tips', 'teach', tipsCarousel, { label: 'Guide', cover: (n) => `${n} ways to get more clients`, step: 'Tip', points: [['Niche down', 'The clearer who it is for, the easier it is to say yes.'], ['Show your work', 'Before and after, behind the scenes, the process.'], ['Collect reviews', 'Ask every happy client, the same week.'], ['Make it easy to buy', 'One link, one button, one next step.'], ['Follow up', 'A kind reminder is a service, not spam.']], end: 'Save this and share it', k: 0 }],
  ['bzc-cases', 'Client results', 'proof', showcaseCarousel, { label: 'Case studies', title: 'Results from real clients', items: [['Bloom Studio', 'From 2 to 9 leads a week', '+350%'], ['Oak & Co', 'A new site, sold out in a month', '120 orders'], ['Luna Yoga', 'Classes full, a waiting list', '3 new classes']], end: 'Want results like these?', cta: 'Book a free call', k: 1 }],
]);

export const BUSINESS_TEMPLATES = kit.templates;
export const BUSINESS_CAROUSELS = kit.carousels;
