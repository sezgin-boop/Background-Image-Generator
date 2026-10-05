// Layouts: the Social media & marketing kit, for social media managers, social media coaches and
// digital marketers. Proof in numbers: an analytics card, a week's content plan, the best time to
// post, doing it yourself vs hiring you, an algorithm-news front page, and carousels for an audit,
// a 30-day plan along one line and marketing myths.

import { kitStyle, makeKit, menu, review } from './niche-kit.js';
import { searchHook, newspaper, bigNumbers, notesCarousel, lineCarousel, mythFactCarousel } from './trend-kit.js';
import { analytics, weekPlan, heatmap, versus } from './trend-blocks.js';

export const MARKETING = {
  id: 'marketing', name: 'Social media & marketing', icon: 'bulb',
  blurb: 'For social media managers, social media coaches and digital marketers.',
  tags: [{ id: 'all', label: 'All' }, { id: 'data', label: 'Results & data' }, { id: 'plan', label: 'Plans & strategy' }, { id: 'tips', label: 'Tips & news' }, { id: 'services', label: 'Services & clients' }],
  bgs: ['cloud-dancer', 'tanzanite', 'baby-blue', 'onyx', 'salt-air', 'sapphire', 'lavender-milk', 'studio-gray'],
  fonts: [['grotesk', 500], ['grotesk', 600], ['grotesk', 700], ['instrument', 400, true], ['inter', 400], ['inter', 500], ['inter', 600], ['inter', 700], ['inter', 800], ['caveat', 700]],
  samples: ['chrome-pill', 'city-dusk', 'soft-pastel', 'clay-pair', 'blue-sky', 'sunset-glow'],
  accent: { light: '#4f46e5', dark: '#d4ff4f' },
  start: { single: 'mk-analytics', wide: 'mk-analytics', carousel: 'mkc-audit', bg: 'cloud-dancer' },
};

const S = kitStyle({
  display: { font: 'grotesk', weight: 700, lh: 1.0, spacing: -0.035 },
  italic: { font: 'instrument', weight: 400, italic: true, lh: 1.02 },
  script: { font: 'caveat', weight: 700, lh: 0.95 },
  label: { font: 'grotesk', weight: 600, size: 20, upper: true, spacing: 0.14 },
  text: { font: 'inter', weight: 400, size: 30, lh: 1.45 },
  strong: { font: 'inter', weight: 600 },
  num: { font: 'grotesk', weight: 700, lh: 0.9, spacing: -0.04 },
  frame: 'rect', radius: 24,
  card: '#ffffff', cardInk: '#111325', cardMuted: '#5c6075',
});

const NEWS = {
  paper: 'The Feed Report', issue: 'Issue 12', date: 'This week',
  headline: 'Saves now count for more than likes',
  deck: 'What the latest update means for your posts, and three changes to make this week.',
  cols: [
    'Posts people save and send are being shown to more people who don’t follow you yet. Likes still count, but a save says the post is worth coming back to.',
    'So: teach one thing per post, end with a reason to keep it, and turn your best tips into carousels. Check your saves, not your likes, each Friday.',
  ],
  caption: 'Carousels got the most saves this month.',
  k: 1,
};

const kit = makeKit(MARKETING, S, [
  ['mk-analytics', 'Analytics', 'data', analytics, { label: 'Client results', title: 'Reach after 30 days', note: 'Same budget. New hooks, a posting plan and carousels people save.', metric: 'Accounts reached · 7 days', value: '128.4K', delta: '+212%', bars: [38, 52, 47, 64, 58, 100, 71], peak: 'Best day · 31K' }],
  ['mk-week', 'Content plan', 'plan', weekPlan, { label: 'Content plan', title: 'A week of posts', days: [['Mon', 'Carousel', '5 mistakes new clients make'], ['Tue', 'Story', 'A poll: what should I post?'], ['Wed', 'Reel', 'Behind the scenes of a shoot'], ['Thu', 'Post', 'A client result, before and after'], ['Fri', 'Live', 'Q&A: your questions'], ['Sat', 'Story', 'My weekend routine'], ['Sun', 'Rest', 'Plan next week']] }],
  ['mk-besttime', 'Best time to post', 'data', heatmap, { label: 'From your insights', title: 'When to post', note: 'Your people are most active on Wednesday evenings: post half an hour before.', slots: ['9am', '12pm', '6pm', '9pm'], grid: [[0.2, 0.35, 0.6, 0.4], [0.25, 0.4, 0.7, 0.45], [0.3, 0.5, 1, 0.6], [0.2, 0.45, 0.75, 0.5], [0.15, 0.3, 0.5, 0.35], [0.4, 0.55, 0.45, 0.3], [0.45, 0.5, 0.4, 0.25]] }],
  ['mk-vs', 'DIY vs hiring', 'services', versus, { label: 'Be honest', title: 'On your own vs with me', a: 'On your own', b: 'With me', rows: [['Posting when you remember', 'A plan a month ahead'], ['Guessing what works', 'Insights every week'], ['Hours in a design app', 'Posts ready to go'], ['Followers, maybe', 'Leads and bookings']], foot: 'Two spots open for next month.' }],
  ['mk-news', 'Algorithm news', 'tips', newspaper, NEWS],
  ['mk-search', 'Search hook', 'tips', searchHook, { query: 'why is my reach so low', hints: ['why is my reach so low on instagram', 'why did my views drop'], answer: 'It’s not a shadowban.', sub: 'It’s your first second. Here’s how to fix your hooks.' }],
  ['mk-services', 'Services', 'services', menu, { label: 'Services', title: 'Social media management', items: [['Audit', '$190', 'a full review and a 30-day plan'], ['Content', '$900/mo', '12 posts, 8 reels, captions'], ['Management', '$1.6k/mo', 'content, posting, community'], ['Coaching', '$150/hr', 'learn to do it yourself']], foot: 'Book a free call · link in bio', k: 2 }],
  ['mk-results', 'Case study', 'data', bigNumbers, { label: 'Case study', title: 'A café, 90 days later', rows: [['+9.4K', 'followers, up from 1.2K'], ['3x', 'more weekend bookings'], ['41%', 'of new guests found them on Instagram']], source: 'Local café · organic content only' }],
  ['mk-review', 'Client review', 'services', review, { head: 'Client love', quote: 'We stopped guessing. Every month I know what we’re posting, and why.', name: 'Ana R.', detail: 'Founder, Field Studio', k: 3 }],
], [
  ['mkc-audit', 'Instagram audit', 'tips', notesCarousel, { folder: 'Notes', label: 'Free audit', cover: 'Audit your Instagram in 10 minutes', notes: [
    { title: 'Your bio', items: [['Says who you help', true], ['Says how', true], ['One clear link', false]] },
    { title: 'Your grid', items: [['Three pinned posts that sell', true], ['A look people recognize', false], ['Faces, not only products', false]] },
    { title: 'Your posts', items: [['A hook in the first line', true], ['One idea per post', false], ['A reason to save it', false]] },
    { title: 'Your stories', items: [['Every day, even short', true], ['Polls and questions', false], ['Highlights that answer FAQs', false]] },
  ], end: 'Save this and audit yours tonight' }, { bgs: ['cloud-dancer', 'baby-blue', 'salt-air', 'lavender-milk'] }],
  ['mkc-plan', '30-day plan', 'plan', lineCarousel, { label: 'Strategy', title: 'Your next 30 days on Instagram', sub: 'Follow the line →', points: [['Week 1 · Audit', 'Look at your best ten posts. What do they share?'], ['Week 2 · Plan', 'Three pillars, two formats, one rhythm you can keep.'], ['Week 3 · Batch', 'Film and design two weeks in one afternoon.'], ['Week 4 · Learn', 'Read your insights. Keep what worked, drop the rest.']], end: 'Want me to build it for you?', cta: 'Book a free call' }],
  ['mkc-myths', 'Marketing myths', 'tips', mythFactCarousel, { label: 'Marketing myths', title: 'Stop believing these', pairs: [['You have to post every day.', 'Three great posts a week beat seven rushed ones.'], ['Hashtags are how you grow.', 'Hooks and saves are. Keep a few hashtags for search.'], ['Followers are what matter.', 'Leads and sales are. Two thousand of the right people beat fifty thousand.']], end: 'Which one did you believe?' }],
]);

export const MARKETING_TEMPLATES = kit.templates;
export const MARKETING_CAROUSELS = kit.carousels;
