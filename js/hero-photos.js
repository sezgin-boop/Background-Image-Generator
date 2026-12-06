// The home hero's photo slides: one of Edit's sample photos (js/edit/samples.js) with an Edit look
// on it, moving. Each is a short video loop drawn ahead of time by Edit's own engine
// (tools/make-hero-loops.mjs → /pictures/hero/<id>.mp4 and .webm, and <id>.webp, its first frame), so the
// hero plays a video here instead of running a second engine live (that made the page lag).
//
// `src` is the wide photo the loop is drawn from (when the sample itself is tall); `look` an Edit
// preset, with `set` on top (a cell animation, so it moves); `day` puts it in the hero's day set.

export const HERO_PHOTOS = [
  { id: 'jelly-city', name: 'Jellyfish city', src: '/samples/edit/show/jelly-city-w.webp', look: 'sky-letters', lookName: 'Sky letters', set: { anim: 'shimmer', animSpeed: 1, animAmount: 1 } },
  { id: 'planet-sea', name: 'Planet sea', look: 'underwater', lookName: 'Underwater', set: {} },
  { id: 'moon-stairs', name: 'Moon stairs', look: 'light-dots', lookName: 'Light dots', set: { anim: 'pulse', animSpeed: 1, animAmount: 1 } },
  { id: 'whale', name: 'Sky whale', look: 'sky-letters', lookName: 'Sky letters', set: { anim: 'shimmer', animSpeed: 1, animAmount: 1 }, day: true },
  { id: 'monorail', name: 'Cloud train', look: 'light-dots', lookName: 'Light dots', set: { anim: 'breathe', animSpeed: 1, animAmount: 1 }, day: true },
  { id: 'door', name: 'Door to the stars', look: 'glow-crosses', lookName: 'Glow crosses', set: { anim: 'shimmer', animSpeed: 1, animAmount: 1 }, day: true },
];

/** Seconds in one loop of a photo slide's video. */
export const HERO_LOOP = 6;

export const heroPhoto = (id) => HERO_PHOTOS.find((p) => p.id === id) || null;
/** Its video: H.264 where the browser plays it (nearly all), else the WebM copy. */
let mp4;
export const heroVideo = (p) => {
  mp4 ??= !!document.createElement('video').canPlayType('video/mp4; codecs="avc1.640028"');
  return `/pictures/hero/${p.id}.${mp4 ? 'mp4' : 'webm'}`;
};
export const heroPoster = (p) => `/pictures/hero/${p.id}.webp`;
/** Edit, opened on that photo with that look. */
export const heroEditLink = (p) => `/edit?sample=${encodeURIComponent(p.id)}&preset=${encodeURIComponent(p.look)}`;
