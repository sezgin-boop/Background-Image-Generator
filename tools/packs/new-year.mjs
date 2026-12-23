// The New Year pack for Gumroad: which backgrounds are in it, how each file is named, and the words
// of its product page. Made into one private file by tools/make-pack.mjs.

/** `still`: the moment of the loop its picture is taken at. `edit`: what differs from the preset. */
export const CLIPS = [
  { file: 'Golden Willows', preset: 'ny-golden-willows', still: 0.3 },
  { file: 'Grand Finale', preset: 'ny-grand-finale', still: 0.62 },
  { file: 'City at Midnight', preset: 'ny-city-midnight', still: 0.62 },
  { file: 'Rose Peonies', preset: 'ny-rose-peonies', still: 0.28 },
  { file: 'Silver Night', preset: 'ny-silver-night', still: 0.52 },
  { file: 'Champagne Rise', preset: 'ny-champagne-rise', still: 0.3 },
  { file: 'Black Tie', preset: 'ny-black-tie', still: 0.3 },
  { file: 'Sparkler Trails', preset: 'ny-sparkler-trails', still: 0.3 },
  { file: 'First Light', preset: 'ny-first-light', still: 0.3 },
  { file: 'Midnight Blue', preset: 'ny-countdown', words: false, still: 0.62 },
  { file: 'Amber Sky', preset: 'ny-hello-year', words: false, still: 0.3 },
  { file: 'Ruby Sky', preset: 'ny-ten-to-one', words: false, still: 0.32 },
  { file: 'Hello 2027', preset: 'ny-hello-year', words: '2027', dim: 0.75, still: 0.3 },
  { file: 'Ten to One', preset: 'ny-ten-to-one', still: 0.32 },
];

/** The countdown film: ten to one, a flash, then the year over the grand finale. Seconds. */
export const FILM = { file: 'Countdown to 2027', count: 10, finale: 10, year: '2027', wish: 'Happy New Year' };

export const SHAPES = {
  wide: { label: 'Wide', w: 3840, h: 2160 },
  tall: { label: 'Tall', w: 2160, h: 3840 },
};
export const FPS = 30;

/** A clip's design at a shape. `tools`: { byId, hydrate, clone }. */
export function clipState(clip, shape, { byId, hydrate, clone }) {
  const s = hydrate(clone(byId(clip.preset).state));
  if (clip.words === false) s.text.on = false;
  else if (clip.words) s.text.content = clip.words;
  if (clip.dim) s.elements.forEach((e) => { e.brightness *= clip.dim; }); // so the words in front read
  s.canvas = { ...s.canvas, preset: 'custom', ...(shape.w > shape.h ? { width: 1920, height: 1080 } : { width: 1080, height: 1920 }) };
  s.name = clip.file;
  return s;
}

/** The film's frame at `sec` seconds: [state, loop time]. */
export function filmFrames(shape, tools) {
  const a = clipState({ file: FILM.file, preset: 'ny-ten-to-one' }, shape, tools);
  const b = clipState({ file: FILM.file, preset: 'ny-grand-finale' }, shape, tools);
  const tall = shape.h > shape.w;
  Object.assign(b.text, {
    on: true, content: FILM.year, font: 'instrument', weight: 400, size: 0.4, spacing: -0.03, color: '#fff9ec', glow: 0.3, glowColor: '#ffcf8a', x: 0.5, y: tall ? 0.56 : 0.6, place: 'over', fit: true,
    blocks: [{ content: FILM.wish, font: 'instrument', weight: 400, italic: true, size: tall ? 0.045 : 0.085, color: '#fff3dc', align: 'center', x: 0.5, y: tall ? 0.7 : 0.84, spacing: 0, lineHeight: 1.1, upper: false, pill: false, bg: '#111111', rotation: 0, opacity: 1 }],
  });
  // The show higher in the sky and a little softer, so the year in front of it reads.
  b.elements.forEach((e) => { e.brightness *= 0.62; e.y -= tall ? 0.08 : 0.1; e.size *= 0.9; });
  b.effects.glow = 0.2;
  const total = FILM.count + FILM.finale;
  return (sec) => {
    if (sec < FILM.count) return [a, sec / FILM.count];
    const t = sec - FILM.count;
    const out = Math.max(0, (sec - total + 1.2) / 1.2);
    const s = { ...b, adjust: { ...b.adjust }, text: { ...b.text, opacity: 1 - out, blocks: b.text.blocks.map((x) => ({ ...x, opacity: (1 - out) * Math.min(1, t / 0.8) })) } };
    // The flash at midnight, and the last second going to black.
    s.adjust.exposure = 2.6 * Math.exp(-t * 3.2) - 9 * out ** 2;
    return [s, (0.55 + t / b.anim.duration) % 1];
  };
}

export const PRODUCT = {
  name: 'New Year Fireworks: 14 Animated 4K Backgrounds',
  url: 'new-year-fireworks',
  price: '12',
  summary: '14 seamless 4K loops, wide and tall, plus a finished countdown to 2027.',
  tags: ['new year', 'fireworks', 'animated background', '4k loop', 'countdown', 'video background', 'motion graphics', 'new year 2027', 'stream background'],
  description: (tall) => `The last night of the year, ready to drop into your video.

14 animated backgrounds that loop without a visible cut: golden fireworks, a city at midnight, champagne bubbles, black and gold satin, sparkler trails and the first sunrise. Each one comes wide for videos, TVs and streams, and tall for stories, reels and phones.

There is also a finished countdown film: ten to one, a flash, and 2027 in lights over the grand finale. 20 seconds, ready to play at midnight.

WHAT YOU GET
• 14 seamless loops, wide, 3840 × 2160
• The same 14 loops, tall, ${tall}
• The countdown film, wide and tall
• 28 still images, wide and tall
• A live countdown that ticks to midnight by itself: open it in a browser, or add it to OBS
• A one-page guide and the license

Every video is an MP4 (H.264) at 30 frames per second, with no sound and no watermark. The loops are 10 to 12 seconds long: repeat them for as long as you need.

WHERE THEY WORK
Premiere Pro, After Effects, Final Cut Pro, DaVinci Resolve, CapCut, Canva, OBS, PowerPoint and Keynote, or anything else that plays an MP4.

LICENSE
Use them in your own work and in work for clients, personal or commercial, in as many projects as you like. Please don't resell or share the files themselves.

Want other colors? These backgrounds were made in Hueloop, a background maker that runs in your browser. You can open them there and change everything: https://hueloop.app/backgrounds/collection/newyear`,
  receipt: `Thank you! Start with "Start here.pdf" in the file "3 Images and extras". It shows how to loop the videos, how to use the live countdown, and what the license allows.

Happy New Year,
Hueloop`,
};
