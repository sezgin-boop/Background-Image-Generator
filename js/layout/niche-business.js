// Layouts: the Small business & coaching kit, for founders, consultants, coaches and creators.

import { kitStyle, makeKit, hero, offer, review, tip, list, meet, event, facts, announce, steps, menu, quote, tipsCarousel, showcaseCarousel, label, fillSize } from './niche-kit.js';
import { txt, pic, box, ico, stack, handleLine } from './tpl-kit.js';
import { gridRects } from './collages.js';

export const BUSINESS = {
  id: 'business', name: 'Small business & coaches', icon: 'card',
  blurb: 'For founders, consultants, coaches, creators and local shops.',
  tags: [{ id: 'all', label: 'All' }, { id: 'launch', label: 'Launches & offers' }, { id: 'teach', label: 'Tips & lessons' }, { id: 'proof', label: 'Results & reviews' }, { id: 'services', label: 'Services & events' }],
  bgs: ['cloud-dancer', 'aura-sapphire', 'studio-gray', 'slide-deck', 'midnight-blue', 'mint-fog', 'soft-horizon', 'paper'],
  fonts: [['jakarta', 400], ['jakarta', 600], ['jakarta', 700], ['jakarta', 800], ['fraunces', 500, true], ['caveat', 700]],
  samples: ['biz-desk', 'biz-sphere', 'biz-steps', 'clay-pair', 'chrome-pill', 'soft-pastel'],
  accent: { light: '#3050ff', dark: '#a9bbff' },
  start: { single: 'bz-bento', wide: 'bz-bento', carousel: 'bzc-tips', bg: 'cloud-dancer' },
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

// ---------------------------------------------------------------- the kit's own posters
// Bold and clear, the way founders post now: a bento grid of cards (the headline, a number, a
// photo, a quote, the next step) and a statement in huge type with one line highlighted.

/** A bento grid: a headline card, a number card in the accent, a photo, a quote and a dark card with the next step. */
function bento(T, S, C) {
  const { W, H, u, m } = T;
  const g = 18 * u;
  const area = { x: m, y: T.top, w: W - 2 * m, h: T.bottom - T.top };
  // Cells: head, stat, photo, quote, cta.
  const cells = T.wide ? [[0, 0, 2, 1], [2, 0, 1, 1], [3, 0, 1, 2], [0, 1, 1, 1], [1, 1, 2, 1]]
    : T.tall ? [[0, 0, 2, 1], [0, 1, 1, 1], [1, 1, 1, 2], [0, 2, 1, 1], [0, 3, 2, 1]]
      : T.square ? [[0, 0, 2, 1], [2, 0, 1, 1], [2, 1, 1, 2], [0, 1, 2, 1], [0, 2, 2, 1]]
        : [[0, 0, 2, 1], [0, 1, 1, 1], [1, 1, 1, 2], [0, 2, 1, 1], [0, 3, 2, 1]];
  const cols = T.wide ? 4 : T.square ? 3 : 2;
  const rows = T.wide ? 2 : T.square ? 3 : [1.25, 1, 1, 0.62];
  const [rh, rs, rp, rq, rc] = gridRects(area, cols, rows, cells, g);
  const R = 30;
  const card = (role, r, fill, o = {}) => box(T, role, { ...r, fill, radius: R, ...o });
  const light = '#ffffff';
  const ink = '#0f172a';
  const p = 34 * u;
  const out = [
    card('card1', rh, light, { opacity: 0.94 }),
    card('card2', rs, T.accent),
    pic(T, 'photo', { ...rp, radius: R, k: C.k ?? 0 }),
    card('card3', rq, light, { opacity: 0.94 }),
    card('card4', rc, ink),
  ];
  const lab = txt(T, 'label', C.label, { ...S.label, size: 18, color: '#5b6576', x: rh.x + p, w: rh.w - 2 * p });
  const ti = txt(T, 'title', C.title, { ...S.display, size: Math.min(T.wide ? 64 : 76, ((rh.h - 2 * p) / u) * 0.36), lh: 1.0, color: ink, x: rh.x + p, w: rh.w - 2 * p });
  stack([lab, ti], { bottom: rh.y + rh.h - p, gaps: [14 * u] });
  const num = txt(T, 'num', C.num, { ...S.num, size: Math.min(fillSize(T, S.num, C.num, rs.w - 2 * p), ((rs.h - 2 * p) / u) * 0.62), color: T.onAccent, x: rs.x + p, w: rs.w - 2 * p });
  const numL = txt(T, 'num-label', C.numLabel, { ...S.text, size: 22, lh: 1.3, color: T.onAccent, x: rs.x + p, w: rs.w - 2 * p });
  stack([num, numL], { bottom: rs.y + rs.h - p, gaps: [6 * u] });
  const qm = txt(T, 'quote-mark', '“', { ...S.display, size: 90, lh: 0.8, color: T.accent === light ? ink : T.accent, x: rq.x + p, w: 80 * u, top: rq.y + p * 0.7 });
  const q = txt(T, 'quote', C.quote, { ...S.text, size: Math.min(26, ((rq.h - 2 * p) / u) * 0.16), lh: 1.35, color: ink, x: rq.x + p, w: rq.w - 2 * p });
  const who = txt(T, 'quote-by', C.by, { ...S.label, size: 16, color: '#5b6576', x: rq.x + p, w: rq.w - 2 * p });
  stack([q, who], { bottom: rq.y + rq.h - p, gaps: [12 * u] });
  const cta = txt(T, 'cta', C.cta, { ...S.display, size: Math.min(44, ((rc.h - 2 * p) / u) * 0.5), color: '#ffffff', x: rc.x + p, w: rc.w - 2 * p - 90 * u });
  cta.y = rc.y + (rc.h - cta.h) / 2;
  const arrow = ico(T, 'arrow', 'arrowRight', { size: 56, color: '#ffffff', x: rc.x + rc.w - p - 56 * u, cy: rc.y + rc.h / 2 });
  return [...out, lab, ti, num, numL, qm, q, who, cta, arrow];
}

/** A statement in huge type, a line at a time, one of them on the accent; an arrow and a note. */
function statement(T, S, C) {
  const { W, u, m } = T;
  const w = T.wide ? W * 0.72 : W - 2 * m;
  const style = { ...S.display, lh: 0.98, spacing: -0.04 };
  const note = txt(T, 'body', C.note, { ...S.label, size: 20, color: T.muted, x: m, w: w * 0.7 });
  const hd = handleLine(T, { ...S.label, size: 20, color: T.muted, hug: true, x: m, top: T.top });
  const arrow = ico(T, 'arrow', 'arrowRight', { size: 96, weight: 2.2, color: T.ink, x: T.right - 96 * u, y: 0 });
  note.y = T.bottom - note.h;
  arrow.y = T.bottom - arrow.h + 12 * u;
  const room = note.y - 60 * u - (hd.y + hd.h + 60 * u);
  const size = Math.min(...C.lines.map((l) => fillSize(T, style, l, w * 0.98)), room / (C.lines.length * 1.1 * u), T.wide ? 150 : 190);
  const els = C.lines.map((l, i) => (i === C.hi
    ? txt(T, `line${i + 1}`, l, { ...style, size, color: T.onAccent, bgMode: 'line', bg: T.accent, bgRadius: 0.08, bgPad: 0.14, hug: true, x: m })
    : txt(T, i ? `line${i + 1}` : 'title', l, { ...style, size, color: T.ink, x: m, w })));
  stack(els, { middle: (hd.y + hd.h + note.y) / 2, gaps: [4 * u] });
  return [hd, ...els, note, arrow];
}

const kit = makeKit(BUSINESS, S, [
  ['bz-bento', 'Bento grid', 'proof', bento, { label: 'Year one', title: 'We grew three times this year', num: '+212%', numLabel: 'more leads from social', quote: 'Clear, calm and fast. Our best hire this year.', by: 'Priya S. · Bloom Studio', cta: 'Book a free call', k: 0 }, { bgs: ['aura-sapphire', 'midnight-blue', 'studio-gray', 'cloud-dancer'] }],
  ['bz-statement', 'Big statement', 'teach', statement, { lines: ['Stop posting', 'more.', 'Post better.'], hi: 2, note: 'Five rules we use for every client · read the caption' }, { bgs: ['cloud-dancer', 'mint-fog', 'aura-sapphire', 'soft-horizon'] }],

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
