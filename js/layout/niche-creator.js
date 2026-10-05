// Layouts: the Creators & social media kit, for content creators, UGC creators and social media
// managers. The looks people post now: a note from the phone's Notes app, a search-bar hook, a
// client chat, scrapbook polaroids, and a seamless carousel whose line runs through every page.

import { kitStyle, makeKit, hero, review, list, facts, menu, quote, thisOrThat, tipsCarousel } from './niche-kit.js';
import { notes, searchHook, chat, polaroids, notesCarousel, lineCarousel } from './trend-kit.js';

export const CREATOR = {
  id: 'creator', name: 'Creators & social media', icon: 'phone',
  blurb: 'For content creators, UGC creators and social media managers.',
  tags: [{ id: 'all', label: 'All' }, { id: 'hooks', label: 'Hooks & tips' }, { id: 'notes', label: 'Notes & lists' }, { id: 'proof', label: 'Results & clients' }, { id: 'services', label: 'Services & launches' }, { id: 'life', label: 'Lifestyle' }],
  bgs: ['butter-yellow', 'blush-clay', 'desert-sand', 'stone', 'cloud-dancer', 'soft-pastel', 'sage-mist', 'studio-gray'],
  fonts: [['inter', 400], ['inter', 500], ['inter', 700], ['inter', 800], ['instrument', 400, true], ['caveat', 700]],
  samples: ['soft-pastel', 'clay-pair', 'champagne-drape', 'chrome-pill', 'sunset-glow', 'garden-wash'],
  accent: { light: '#e0457b', dark: '#ffd84d' },
  start: { single: 'cr-notes', wide: 'cr-search', carousel: 'crc-notes', bg: 'butter-yellow' },
};

const S = kitStyle({
  display: { font: 'inter', weight: 800, lh: 1.0, spacing: -0.035 },
  italic: { font: 'instrument', weight: 400, italic: true, lh: 1.04 },
  script: { font: 'caveat', weight: 700, lh: 0.95 },
  label: { font: 'inter', weight: 700, size: 22, upper: true, spacing: 0.16 },
  text: { font: 'inter', weight: 400, size: 30, lh: 1.45 },
  strong: { font: 'inter', weight: 600 },
  num: { font: 'inter', weight: 800, lh: 0.9, spacing: -0.05 },
  frame: 'rect', radius: 32,
  card: '#ffffff', cardInk: '#1c1c1e', cardMuted: '#6e6e73',
});

const kit = makeKit(CREATOR, S, [
  ['cr-notes', 'Notes app', 'notes', notes, { folder: 'Notes', date: 'Today at 9:41', title: 'My weekly content plan', items: [['Mon · a carousel that teaches', true], ['Tue · behind the scenes', true], ['Wed · a reel with a hook', false], ['Thu · answer comments', false], ['Fri · a poll in stories', false]], hook: 'How I plan a week of posts in 20 minutes' }, { bgs: ['butter-yellow', 'blush-clay', 'stone', 'cloud-dancer'] }],
  ['cr-search', 'Search hook', 'hooks', searchHook, { query: 'how to grow on instagram', hints: ['how to grow on instagram this year', 'how to grow without ads'], answer: 'Post less. Say more.', sub: 'The three things that moved my account, in the next slides.' }, { bgs: ['stone', 'butter-yellow', 'sage-mist', 'studio-gray'] }],
  ['cr-chat', 'Client chat', 'proof', chat, { name: 'New client', status: 'Today 9:41', msgs: [['l', 'Can you make our feed look like a real brand?'], ['r', 'Say less.'], ['r', 'Two weeks: a content plan and 12 posts ready to go.'], ['l', 'When can we start?']], foot: 'Now booking for next month', k: 1 }, { photos: 1, bgs: ['blush-clay', 'desert-sand', 'cloud-dancer', 'butter-yellow'] }],
  ['cr-scrapbook', 'Scrapbook', 'life', polaroids, { title: 'lately, in pictures', captions: ['first light', 'slow sundays', 'the new studio'], note: 'A little life update · more in the caption', k: 0 }, { photos: 3, bgs: ['desert-sand', 'stone', 'blush-clay', 'butter-yellow'] }],
  ['cr-hooks', 'Hooks list', 'hooks', list, { head: ['5 hooks', 'that work'], items: [['“Stop scrolling if…”', 'say who it is for'], ['“I wish I knew this sooner”', 'a lesson, told honestly'], ['“Nobody talks about…”', 'a quiet truth'], ['“Do this, not that”', 'show the swap'], ['“Here’s my exact…”', 'the steps and the numbers']], k: 0 }],
  ['cr-results', 'Monthly results', 'proof', facts, { label: 'This month', title: 'What changed in 30 days', facts: [['+18k', 'Followers', 'plus'], ['4.2M', 'Views', 'play'], ['9.8%', 'Engagement', 'heart'], ['32', 'Brand deals', 'star']], k: 0 }],
  ['cr-rates', 'Packages & rates', 'services', menu, { label: 'Work with me', title: 'Content packages', items: [['Starter', '$450/mo', '12 posts with captions'], ['Growth', '$850/mo', 'posts, reels and stories'], ['UGC video', 'from $150', 'one 30-second video'], ['Strategy call', '$120', '60 minutes and a clear plan']], foot: 'Book through the link in bio', k: 1 }],
  ['cr-launch', 'Launch', 'services', hero, { label: 'Out now', title: 'The creator planner', sub: '90 days · every template · made in Notion', cta: 'Get it now', k: 2, size: 110 }],
  ['cr-review', 'Client review', 'proof', review, { head: 'Client love', quote: 'Our posts finally sound like us, and the bookings followed.', name: 'Lena K.', detail: 'Owner, Studio Nine', k: 0 }],
  ['cr-this-that', 'This or that', 'hooks', thisOrThat, { label: 'Settle it', title: 'Reels or carousels?', a: 'Reels', b: 'Carousels', foot: 'Tell me in the comments', k: 0 }, { photos: 2 }],
  ['cr-quote', 'Quote', 'hooks', quote, { quote: 'Consistency beats talent when talent doesn’t post.', by: '{name}' }],
], [
  ['crc-notes', 'Notes carousel', 'notes', notesCarousel, { folder: 'Notes', label: 'Saved notes', cover: 'What I’d tell myself at 0 followers', notes: [
    { title: 'Post for one person', items: [['Pick who you talk to', true], ['Use their words', true], ['Answer their questions', false]] },
    { title: 'Hooks first', items: [['Write the first line last', true], ['Make a promise', true], ['Keep it under ten words', false]] },
    { title: 'Make it easy to save', items: [['Steps, lists, checklists', true], ['One idea per slide', false], ['End with a question', false]] },
    { title: 'Show up, then improve', items: [['Post on a schedule', true], ['Look at what worked', false], ['Do more of that', false]] },
  ], end: 'Save this note' }, { bgs: ['butter-yellow', 'blush-clay', 'stone', 'cloud-dancer'] }],
  ['crc-pillars', 'Content pillars', 'hooks', lineCarousel, { label: 'Strategy', title: 'The 4 content pillars I post from', sub: 'Follow the line →', points: [['Teach', 'Tips and how-tos that save someone time.'], ['Show', 'Behind the scenes, the process, the mess.'], ['Prove', 'Results, reviews, before and after.'], ['Connect', 'Your story, your opinions, your why.']], end: 'Which pillar is missing from your feed?', cta: 'Follow for part 2' }, { bgs: ['stone', 'butter-yellow', 'sage-mist', 'desert-sand'] }],
  ['crc-tips', 'Tips', 'hooks', tipsCarousel, { label: 'Guide', cover: (n) => `${n} ways to get more saves`, step: 'Tip', points: [['Teach one thing', 'One clear idea beats five half ones.'], ['Use numbers', '“3 steps” is easier to trust than “some tips”.'], ['Design for the swipe', 'End each slide so the next one feels needed.'], ['Close with a question', 'Comments tell the app your post is worth showing.']], end: 'Save this for your next post', k: 0 }],
]);

export const CREATOR_TEMPLATES = kit.templates;
export const CREATOR_CAROUSELS = kit.carousels;
