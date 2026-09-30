// Layouts: the Fitness & coaching kit, for gyms, trainers, yoga and pilates studios.

import { kitStyle, makeKit, hero, beforeAfter, offer, review, tip, list, meet, event, schedule, facts, announce, steps, tipsCarousel } from './niche-kit.js';

export const FITNESS = {
  id: 'fitness', name: 'Fitness & coaching', icon: 'target',
  blurb: 'For gyms, personal trainers, yoga and pilates studios and run clubs.',
  tags: [{ id: 'all', label: 'All' }, { id: 'workouts', label: 'Workouts' }, { id: 'classes', label: 'Classes & schedule' }, { id: 'results', label: 'Results' }, { id: 'launch', label: 'Offers & challenges' }, { id: 'social', label: 'Tips & team' }],
  bgs: ['true-black', 'aura-crimson-veil', 'midnight-mesh', 'aura-neon-rain', 'ember-ribbon', 'aura-sapphire', 'studio-gray', 'neon-tokyo'],
  fonts: [['anton', 400], ['barlow', 400], ['barlow', 600], ['barlow', 700], ['barlow', 700, true], ['kaushan', 400]],
  samples: ['fit-kettle', 'fit-chrome', 'fit-neon', 'chrome-pill', 'city-dusk', 'misty-mountains'],
  accent: { light: '#e11d48', dark: '#d4ff3a' },
  start: { single: 'ft-wod', wide: 'ft-wod', carousel: 'ftc-workout', bg: 'true-black' },
};

const S = kitStyle({
  display: { font: 'anton', weight: 400, lh: 0.95, spacing: 0.005 },
  italic: { font: 'barlow', weight: 700, italic: true, lh: 1.1 },
  script: { font: 'kaushan', weight: 400, lh: 1.0 },
  label: { font: 'barlow', weight: 700, size: 24, upper: true, spacing: 0.2 },
  text: { font: 'barlow', weight: 400, size: 32, lh: 1.4 },
  strong: { font: 'barlow', weight: 700 },
  num: { font: 'anton', weight: 400, lh: 0.88, spacing: 0 },
  frame: 'rect', radius: 18, upper: true, titleScale: 1.05,
  card: '#f4f4f1', cardInk: '#111114', cardMuted: '#5c5c64',
});

const kit = makeKit(FITNESS, S, [
  ['ft-wod', 'Workout of the day', 'workouts', list, { head: 'Workout of the day', items: [['20 squats', 'slow down, fast up'], ['15 push-ups', 'knees down is fine'], ['30 s plank', 'squeeze everything'], ['10 burpees', 'then rest 60 s']], k: 0 }],
  ['ft-schedule', 'Class schedule', 'classes', schedule, { title: 'This week', sub: 'Book your spot in the app', rows: [['Mon', '7:00', 'HIIT 45'], ['Tue', '18:30', 'Strength'], ['Wed', '7:00', 'Mobility'], ['Thu', '18:30', 'Boxing'], ['Sat', '9:00', 'Bootcamp']], k: 1 }],
  ['ft-transform', 'Transformation', 'results', beforeAfter, { title: '12 weeks of work', before: 'Week 1', after: 'Week 12', caption: 'Three sessions a week · no crash diets', k: 0 }, { pro: true, photos: 2 }],
  ['ft-offer', 'Membership offer', 'launch', offer, { label: 'Join this month', big: '50', unit: '% off', body: 'your first month of membership', cta: 'Claim your spot', k: 2 }, { pro: true }],
  ['ft-challenge', '30-day challenge', 'launch', announce, { small: 'Starts Monday', big: '30 days', body: 'One workout a day, 20 minutes, all levels. Who is in?', cta: 'Join the challenge', k: 1 }],
  ['ft-stats', 'Session stats', 'workouts', facts, { label: 'Today’s session', title: 'Leg day done', facts: [['45 min', 'Time', 'clock'], ['520', 'Calories', 'bolt'], ['12 t', 'Lifted', 'check'], ['4', 'Rounds', 'plus']], k: 0 }],
  ['ft-win', 'Client win', 'results', review, { head: 'Client win', quote: 'I can do ten push-ups now. Three months ago I could not do one. Thank you coach.', name: 'Sam R.', detail: 'Member since June', k: 1 }],
  ['ft-tip', 'Coach tip', 'social', tip, { label: 'Coach tip', title: 'Sleep is training', body: 'Muscles grow while you rest. Seven to nine hours is part of the plan.', k: 2 }],
  ['ft-coach', 'Meet the coach', 'social', meet, { hello: 'Meet', role: 'Head coach', facts: ['Strength and conditioning', 'Former sprinter', 'Makes squats fun, somehow'], k: 0 }],
  ['ft-bootcamp', 'Bootcamp', 'classes', event, { label: 'Outdoor bootcamp', day: '12', month: 'Saturday · April', title: 'Sunrise session', rows: [['clock', '7 am, 60 minutes'], ['pin', 'Riverside park'], ['check', 'All levels, bring water']], cta: 'Save your spot', k: 1 }],
  ['ft-get-started', 'Get started', 'launch', steps, { title: 'Start in 3 steps', steps: ['Book a free intro', 'Get your plan', 'Train with the team'], foot: 'Your first class is on us', k: 2 }],
  ['ft-launch', 'New class', 'classes', hero, { label: 'New class', title: 'Power pilates', sub: 'Tuesdays · 6:30 pm', cta: 'Book now', k: 0 }],
], [
  ['ftc-workout', 'Workout', 'workouts', tipsCarousel, { label: 'Home workout', cover: (n) => `${n} moves, no equipment`, step: 'Move', points: [['Squat', '3 × 15. Sit back like there is a chair.'], ['Push-up', '3 × 10. Hands under shoulders.'], ['Lunge', '3 × 12 each leg. Knee over the ankle.'], ['Plank', '3 × 40 s. Long line, head to heels.'], ['Mountain climber', '3 × 30 s. Keep the hips low.']], end: 'Save it for your next session', k: 0 }],
  ['ftc-nutrition', 'Nutrition tips', 'social', tipsCarousel, { label: 'Nutrition', cover: (n) => `${n} simple eating habits`, step: 'Habit', points: [['Protein at every meal', 'It keeps you full and helps you recover.'], ['Half a plate of vegetables', 'Colour first, then the rest.'], ['Drink before you are thirsty', 'Two litres a day, more when you train.'], ['Plan your snacks', 'Hungry and unprepared is when plans break.']], end: 'Small habits, big change', k: 2 }],
]);

export const FITNESS_TEMPLATES = kit.templates;
export const FITNESS_CAROUSELS = kit.carousels;
