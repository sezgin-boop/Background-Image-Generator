// Layouts: the Finance & professionals kit, for financial advisors, accountants, consultants,
// lawyers and photographers. Trust first: a newspaper front page, big numbers, myth vs fact, an
// editorial issue, and for photographers a film strip that runs on across every page.

import { kitStyle, makeKit, meet, menu, tip, review, quote, list } from './niche-kit.js';
import { newspaper, bigNumbers, filmStrip, mythFactCarousel, editorialCarousel, filmCarousel } from './trend-kit.js';

export const FINANCE = {
  id: 'finance', name: 'Finance & professionals', icon: 'receipt',
  blurb: 'For financial advisors, accountants, consultants, lawyers and photographers.',
  tags: [{ id: 'all', label: 'All' }, { id: 'teach', label: 'Tips & insights' }, { id: 'services', label: 'Services & fees' }, { id: 'about', label: 'About & reviews' }, { id: 'portfolio', label: 'Portfolio' }],
  bgs: ['stone', 'desert-sand', 'burgundy-velvet', 'slate', 'driftwood', 'cloud-dancer', 'blush-clay', 'studio-gray'],
  fonts: [['newsreader', 400], ['newsreader', 600], ['newsreader', 400, true], ['inter', 600], ['inter', 700]],
  samples: ['biz-desk', 'biz-sphere', 'biz-steps', 'city-dusk', 'clay-pair', 'chrome-pill'],
  accent: { light: '#7a1f2b', dark: '#e8c9a0' },
  start: { single: 'fn-paper', wide: 'fn-numbers', carousel: 'fnc-issue', bg: 'stone' },
};

const S = kitStyle({
  display: { font: 'newsreader', weight: 600, lh: 1.0, spacing: -0.015 },
  italic: { font: 'newsreader', weight: 400, italic: true, lh: 1.08 },
  label: { font: 'inter', weight: 700, size: 20, upper: true, spacing: 0.2 },
  text: { font: 'newsreader', weight: 400, size: 28, lh: 1.45 },
  strong: { font: 'inter', weight: 600 },
  num: { font: 'newsreader', weight: 600, lh: 0.9, spacing: -0.03 },
  frame: 'rect', radius: 6,
  card: '#fbf8f2', cardInk: '#1c1a17', cardMuted: '#6b645b',
});

const PAPER = { paper: 'The Money Edit', issue: 'No. 24', date: 'Monday, May 4' };

const kit = makeKit(FINANCE, S, [
  ['fn-paper', 'Newspaper', 'teach', newspaper, { ...PAPER, headline: 'Why your savings are shrinking, and the fix', deck: 'Prices rose faster than most savings accounts paid. Here is what to do instead.', cols: ['Money that sits still loses value every year. Inflation is the quiet tax nobody signs up for, and it takes the most from careful savers.', 'Start with an emergency fund of three to six months of costs. Move the rest where it can grow, and check it once a quarter, not once a day.'], caption: 'Small steps, every month, add up.', k: 0 }, { photos: 1, bgs: ['stone', 'desert-sand', 'cloud-dancer', 'blush-clay'] }],
  ['fn-numbers', 'Big numbers', 'teach', bigNumbers, { label: 'Money basics', title: 'Three numbers worth knowing', rows: [['20%', 'of your income to savings and goals'], ['3–6', 'months of costs as a safety cushion'], ['4%', 'a classic safe yearly withdrawal']], source: 'General guidance, not advice. Ask about your own situation.' }, { bgs: ['stone', 'slate', 'burgundy-velvet', 'desert-sand'] }],
  ['fn-film', 'Film portfolio', 'portfolio', filmStrip, { label: 'Portfolio', title: 'Weddings, on film', note: 'Booking autumn dates now · link in bio', k: 0 }, { photos: 4, bgs: ['desert-sand', 'stone', 'driftwood', 'cloud-dancer'] }],
  ['fn-tip', 'Money tip', 'teach', tip, { label: 'Money tip', title: 'Pay yourself first', body: 'Move savings out on payday, before bills and spending. What you don’t see, you don’t spend.', k: 1 }],
  ['fn-checklist', 'Checklist', 'teach', list, { head: ['Year-end', 'money checklist'], items: [['Check your budget', ''], ['Top up retirement savings', ''], ['Gather tax documents', ''], ['Review insurance', ''], ['Set next year’s goals', '']], check: true, k: 2 }],
  ['fn-services', 'Services & fees', 'services', menu, { label: 'Work with me', title: 'Services', items: [['Financial plan', '$600', 'a full plan in two meetings'], ['Tax return', 'from $250', 'personal and freelance'], ['Portfolio review', '$300', 'with written notes'], ['Hourly advice', '$150/h', 'any question, on a call']], foot: 'A free 20-minute intro call', k: 2 }],
  ['fn-advisor', 'Meet your advisor', 'about', meet, { hello: 'Hi, I’m', role: 'Independent financial advisor', facts: ['Fifteen years in practice', 'Plans for families and freelancers', 'Fee-only, no commissions'], k: 1 }],
  ['fn-review', 'Client review', 'about', review, { head: 'Client words', quote: 'For the first time we know where every dollar goes, and we sleep better for it.', name: 'The Rivera family', detail: 'Clients since 2021', k: 0 }],
  ['fn-quote', 'Quote', 'teach', quote, { quote: 'Don’t save what is left after spending; spend what is left after saving.', by: 'Warren Buffett' }],
], [
  ['fnc-issue', 'Editorial issue', 'teach', editorialCarousel, { ...PAPER, issue: 'No. 25', date: 'This week', headline: 'Five money habits worth keeping', deck: 'Small, boring and powerful: a habit a page.', cols: ['The habits that build wealth are rarely exciting. They are small choices, repeated until they run on their own.', 'This issue: five of them, each one you can start this week, without a spreadsheet or a finance degree.'], caption: 'Read on →', stories: [
    ['Habit 01', 'Automate your savings', 'Set a transfer for payday, so saving happens before spending. Start small: even 5% of your income builds the habit. Raise it a little every time your pay goes up, and you will hardly feel it.'],
    ['Habit 02', 'Know your numbers', 'Once a month, look at three things: what came in, what went out and what is left. Ten minutes is enough. What gets looked at gets better.'],
    ['Habit 03', 'Clear expensive debt first', 'Pay the minimum on everything, then put every extra dollar on the debt with the highest rate. When it is gone, roll that payment into the next one.'],
    ['Habit 04', 'Keep a cushion', 'Three to six months of costs, somewhere easy to reach, turns an emergency into an inconvenience. Build it before you invest.'],
  ], end: 'See you in the next issue', cta: 'Subscribe' }, { bgs: ['stone', 'desert-sand', 'cloud-dancer', 'blush-clay'] }],
  ['fnc-myths', 'Money myths', 'teach', mythFactCarousel, { label: 'Money', title: 'Money myths, busted', pairs: [['You need a lot of money to invest.', 'You can start with a small amount every month.'], ['All debt is bad.', 'Some debt builds value. High-interest debt is the one to clear first.'], ['Budgets take the fun away.', 'A budget is a plan to spend on what you love.'], ['It’s too late to start saving.', 'Starting today beats starting next year.']], end: 'Which myth surprised you?' }, { bgs: ['burgundy-velvet', 'stone', 'slate', 'desert-sand'] }],
  ['fnc-film', 'Film portfolio', 'portfolio', filmCarousel, { label: 'Photography', title: 'A summer of weddings, on film', items: [['Anna & Leo', 'Lake Como · June'], ['Maya & Sam', 'Lisbon · July'], ['Iris & Noor', 'Provence · August'], ['June & Theo', 'Amalfi · September']], end: 'Your story, on film', cta: 'Check dates', k: 0 }, { bgs: ['desert-sand', 'stone', 'driftwood', 'cloud-dancer'] }],
]);

export const FINANCE_TEMPLATES = kit.templates;
export const FINANCE_CAROUSELS = kit.carousels;
