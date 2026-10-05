// Layouts: the Wellness & therapy kit, for psychologists, therapists, coaches, yoga and breathwork
// teachers. Calm and soft: gentle reminders, signs and tips, how sessions work, myth vs fact, and
// a seamless carousel of affirmations along one thin line.

import { kitStyle, makeKit, list, steps, meet, quote, tip, event, review, tipsCarousel } from './niche-kit.js';
import { reminder, mythFactCarousel, lineCarousel } from './trend-kit.js';

export const WELLNESS = {
  id: 'wellness', name: 'Wellness & therapy', icon: 'sun',
  blurb: 'For psychologists, therapists, coaches, yoga and breathwork teachers.',
  tags: [{ id: 'all', label: 'All' }, { id: 'care', label: 'Reminders & care' }, { id: 'tips', label: 'Tips & myths' }, { id: 'services', label: 'Sessions & events' }, { id: 'about', label: 'About & reviews' }],
  bgs: ['sage-mist', 'stone', 'blush-clay', 'desert-sand', 'dusty-mauve', 'cloud-dancer', 'mint-fog', 'soft-horizon'],
  fonts: [['cormorant', 500], ['cormorant', 600], ['cormorant', 500, true], ['figtree', 400], ['figtree', 600]],
  samples: ['olive-grove', 'misty-mountains', 'ocean-calm', 'soft-pastel', 'garden-wash', 'blue-sky'],
  accent: { light: '#6f7d5c', dark: '#e3d6bf' },
  start: { single: 'wl-reminder', wide: 'wl-reminder', carousel: 'wlc-myths', bg: 'sage-mist' },
};

const S = kitStyle({
  display: { font: 'cormorant', weight: 600, lh: 1.0, spacing: -0.01 },
  italic: { font: 'cormorant', weight: 500, italic: true, lh: 1.04 },
  label: { font: 'figtree', weight: 600, size: 22, upper: true, spacing: 0.22 },
  text: { font: 'figtree', weight: 400, size: 30, lh: 1.5 },
  strong: { font: 'figtree', weight: 600 },
  num: { font: 'cormorant', weight: 500, lh: 0.9 },
  frame: 'arch', radius: 40, titleScale: 1.08,
  card: '#fbf7f2', cardInk: '#2b2723', cardMuted: '#6e665e',
});

const kit = makeKit(WELLNESS, S, [
  ['wl-reminder', 'Gentle reminder', 'care', reminder, { label: 'A gentle reminder', text: 'You don’t have to earn your rest.', sign: 'Breathe out. Start again tomorrow.' }, { bgs: ['sage-mist', 'blush-clay', 'stone', 'desert-sand'] }],
  ['wl-signs', 'Signs list', 'care', list, { head: ['Signs you', 'need rest'], items: [['You’re tired after sleeping', ''], ['Small things feel huge', ''], ['You can’t switch off', ''], ['Joy feels far away', '']], check: true, k: 0 }],
  ['wl-tip', 'Try this', 'tips', tip, { label: 'Try this today', title: 'The 4-7-8 breath', body: 'Breathe in for 4, hold for 7, breathe out for 8. Three rounds, before sleep.', k: 2 }],
  ['wl-sessions', 'How sessions work', 'services', steps, { title: 'How our sessions work', steps: ['A free 15-minute call', 'A first session, at your pace', 'A plan that fits your week'], foot: 'Online and in person', k: 1 }],
  ['wl-workshop', 'Workshop', 'services', event, { label: 'Free workshop', day: '14', month: 'Saturday · June', title: 'Calm in a busy week', rows: [['clock', '10 am, 90 minutes'], ['pin', 'The Studio, room 2'], ['gift', 'A breathing guide to take home']], cta: 'Save your spot', k: 0 }],
  ['wl-meet', 'Meet your therapist', 'about', meet, { hello: 'Hi, I’m', role: 'Licensed therapist', facts: ['Ten years in practice', 'Anxiety, burnout and change', 'Sessions online and in person'], k: 1 }],
  ['wl-review', 'Kind words', 'about', review, { head: 'Kind words', quote: 'I came in exhausted. Six weeks later I sleep through the night.', name: 'Anna M.', detail: 'Client since spring', k: 0 }],
  ['wl-quote', 'Quote', 'care', quote, { quote: 'Healing isn’t linear. Neither is growth.', by: '{name}' }],
], [
  ['wlc-myths', 'Myth vs fact', 'tips', mythFactCarousel, { label: 'Therapy', title: 'Myths about therapy', pairs: [['Therapy is only for a crisis.', 'It’s for anyone who wants to feel, and live, a little better.'], ['You have to talk about your childhood.', 'You talk about what matters to you, at your pace.'], ['Needing help means you’re weak.', 'Asking for help takes courage.'], ['It takes years to work.', 'Many people feel a change within a few sessions.']], end: 'Which myth did you believe?' }, { bgs: ['stone', 'sage-mist', 'blush-clay', 'desert-sand'] }],
  ['wlc-affirm', 'Affirmations', 'care', lineCarousel, { label: 'Affirmations', title: 'Words for a heavy week', sub: 'Read one a day.', points: [['I am allowed to rest', 'Rest is part of the work, not a reward for it.'], ['I can go slowly', 'Small steps still move me forward.'], ['My feelings make sense', 'They are signals, not problems.'], ['I am enough today', 'Without fixing, proving or earning.']], end: 'Save this for the days you need it', cta: 'Follow for more' }, { bgs: ['blush-clay', 'sage-mist', 'stone', 'dusty-mauve'] }],
  ['wlc-calm', 'Calm steps', 'tips', tipsCarousel, { label: 'Self-care', cover: (n) => `${n} ways to calm a busy mind`, step: 'Step', points: [['Name it', 'Say what you feel, out loud or on paper.'], ['Breathe slowly', 'Longer out-breaths tell your body it is safe.'], ['Move a little', 'A ten-minute walk resets more than you think.'], ['Make it smaller', 'What is the next tiny step?']], end: 'Save this for a hard day', k: 0 }],
]);

export const WELLNESS_TEMPLATES = kit.templates;
export const WELLNESS_CAROUSELS = kit.carousels;
