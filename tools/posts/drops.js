// Carousel "drops": image posts for a group of presets, made to stop the scroll and to be swiped
// (tools/make-drops.mjs draws them with tools/posts/drop.html). 1080 × 1350 slides:
//   01 the hook: the best preset full screen under a big line that makes people stop,
//   02–06 the best presets, clean and full screen (a small number and the name, nothing else),
//   07 what they can do with them (any color, shown on one preset; loops; formats; the plugins),
//   08 the ask: the Hueloop logo and one word to comment, answered with the link in a DM.
// Each drop also gets its caption and its comment automation sheet (keywords and DM messages).
//
// A drop: { label (the group, for "New · Velvet flames"), count, noun (plural), hook: [line, line],
//   accent (the hook's last word, set large in italic), hero (the hook's preset), presets (the best
//   ones, in order), recolor (the preset shown in other colors on the features slide), keyword,
//   link (the page the DM sends), what (for the caption), emoji, tags (5 hashtags),
//   someFree (some of the group is Pro: the post says "free to try", not "free"), or free (how
//   many of them are free, when the rest are Pro: the post says "7 of them free"),
//   art (pictures that aren't Hueloop's and aren't kept in this repo, shown only when
//   make-drops.mjs is given --art=<folder> with them: key, the hook's picture, with `at`, the part
//   of it to keep in view; cover, a wide picture for the slide that sets it next to the presets) }.

export const DROPS = {
  'velvet-flames': {
    label: 'Velvet flames', count: 13, noun: 'velvet flame backgrounds',
    hook: ['Free backgrounds', 'that look'], accent: 'expensive.',
    hero: 'flame-orchid',
    presets: ['flame-teal-marble', 'flame-solar-tongues', 'flame-blue-limb', 'flame-moon-wave', 'flame-opal-smoke'],
    recolor: 'flame-orchid',
    keyword: 'FLAME', link: 'https://hueloop.app/backgrounds/collection/flame',
    what: 'Soft flames, smoke and liquid light under film grain',
    emoji: '🔥', tags: '#grainygradient #gradientbackground #motionbackground #videoediting #hueloop',
  },
  'fluted-glass': {
    label: 'Fluted glass', count: 7, noun: 'fluted glass backgrounds',
    hook: ['Glass this good', 'shouldn’t be'], accent: 'free.',
    hero: 'fluted-blue-peak',
    presets: ['fluted-crimson-veil', 'fluted-periwinkle', 'fluted-aurora-peak', 'fluted-pink-pane', 'fluted-mint-spires'],
    recolor: 'fluted-blue-peak',
    keyword: 'GLASS', words: ['GLASS', 'FLUTED', 'LINK'], link: 'https://hueloop.app/backgrounds/collection/fluted',
    what: 'Light behind ribbed glass: a peak of blue, a crimson veil, tall spires of light',
    emoji: '🪟', tags: '#flutedglass #glassaesthetic #motionbackground #videoediting #hueloop',
  },
  'cosmic-glow': {
    label: 'Cosmic glow', count: 18, noun: 'cosmic glow backgrounds',
    hook: ['POV: you found', 'free backgrounds', 'that'], accent: 'glow.',
    hero: 'cosmic-deep-space-flare',
    presets: ['cosmic-rose-planet', 'cosmic-green-aurora', 'cosmic-molten-gold', 'cosmic-violet-leak', 'cosmic-red-giant'],
    recolor: 'cosmic-rose-planet',
    keyword: 'GLOW', words: ['GLOW', 'GLOWS', 'COSMIC', 'LINK'], link: 'https://hueloop.app/backgrounds/collection/cosmic',
    what: 'Light leaks, solar flares and glowing planet arcs under film grain',
    emoji: '✨', tags: '#lightleak #grainygradient #motionbackground #videoediting #hueloop',
  },
  'flower-blur': {
    label: 'Flower blur', count: 8, noun: 'flower blur backgrounds',
    hook: ['Free backgrounds', 'in full'], accent: 'bloom.',
    hero: 'blooms-magenta-night',
    presets: ['blooms-cosmos-blur', 'blooms-peach-dahlia', 'blooms-red-swirl', 'blooms-lilac', 'blooms-golden-field'],
    recolor: 'blooms-cosmos-blur',
    keyword: 'FLOWER', words: ['FLOWER', 'FLOWERS', 'BLOOM', 'LINK'], link: 'https://hueloop.app/backgrounds/collection/blooms',
    what: 'Cosmos, dahlias and daisies through a soft, moving lens',
    emoji: '🌸', tags: '#floweraesthetic #flowerwallpaper #motionbackground #videoediting #hueloop',
  },
  'neon-coast': {
    label: 'GTA 6 style', count: 16, noun: 'GTA 6 style backgrounds',
    hook: ['GTA 6 is out.', 'Your edits need'], accent: 'sunsets.',
    hero: 'coast-twin-palms',
    presets: ['coast-ocean-drive', 'coast-neon-skyline', 'coast-pink-clouds', 'coast-sun-on-water', 'coast-sliced-sunset'],
    recolor: 'coast-ocean-drive',
    keyword: 'GTA', words: ['GTA', 'GTA6', 'GTA 6', 'COAST', 'LINK'], link: 'https://hueloop.app/backgrounds/collection/coast',
    what: 'Hot pink sunsets, palm silhouettes, a neon skyline and pool light',
    emoji: '🌴', tags: '#gta6 #gtavi #gta6edit #sunsetaesthetic #hueloop',
    someFree: true,
    // Rockstar's own GTA 6 key art and cover art, for the posts only (never on the site, never in
    // this repo): node tools/make-drops.mjs --only=neon-coast --art=<folder with these two files>.
    art: { key: 'key-art.jpg', at: '60% 16%', cover: 'cover-wide.jpg', name: 'GTA 6', credit: 'GTA 6 artwork © Rockstar Games. Hueloop is not affiliated with Rockstar Games.' },
  },
  dune: {
    label: 'Dune', count: 12, noun: 'desert dune backgrounds',
    hook: ['Backgrounds from', 'another'], accent: 'planet.',
    hero: 'dune-red',
    presets: ['dune-sun', 'dune-moon', 'dune-ember-crest', 'dune-gold-ripples', 'dune-pass'],
    recolor: 'dune-sun',
    keyword: 'DUNE', words: ['DUNE', 'DUNES', 'DESERT', 'LINK'], link: 'https://hueloop.app/backgrounds/collection/dune',
    what: 'Sand dunes under a low sun, moonlit ridges and wind-blown ripples',
    emoji: '🏜️', tags: '#desertaesthetic #sanddunes #motionbackground #videoediting #hueloop',
    free: 7,
  },
  storm: {
    label: 'Storm', count: 14, noun: 'storm backgrounds',
    hook: ['Backgrounds that', 'bring the'], accent: 'storm.',
    hero: 'storm-violet',
    presets: ['storm-gilded-strike', 'storm-eye', 'storm-crimson-sky', 'storm-anvil-crawler', 'storm-twister'],
    recolor: 'storm-anvil-crawler',
    keyword: 'STORM', words: ['STORM', 'STORMS', 'LIGHTNING', 'LINK'], link: 'https://hueloop.app/backgrounds/collection/storm',
    what: 'Lightning strikes, a supercell, a twister and the eye of the storm',
    emoji: '⛈️', tags: '#stormaesthetic #lightning #motionbackground #videoediting #hueloop',
    free: 6,
  },
};

/** How free the group is, in words: "they're free", "free to try" or "7 of them free". */
const freeWords = (d) => (d.free ? `${d.free} of them free` : d.someFree ? 'free to try' : "they're free");

/** The post's caption. */
export function dropCaption(d) {
  return `${d.count} ${d.noun} that look expensive (${freeWords(d)}) ${d.emoji}

Comment "${d.keyword}" and I'll send you all ${d.count} 📩

${d.what}, all animated and looping forever. Change them to any colors, then download them as video loops, wallpapers or images. Or drop them straight into After Effects and Premiere Pro with the free plugin.

Save this for your next edit 📌

${d.tags}`;
}

/** The comment automation: keywords and messages to copy into the tool. */
export function dropAutomation(d) {
  const words = d.words || [d.keyword, `${d.keyword}S`, 'LINK'];
  return `COMMENT AUTOMATION
Where it listens: Comments, on this post only (pick the post, not all posts).
When: Keywords. How to search: as a whole word. Fuzzy recognition: on.

Keywords (enter each, then Enter):
${words.join('\n')}

How they get the link: only for followers (or straight away, for more clicks and fewer follows).
First message:   Hey! Tap the button and I'll send you the link 👇
Button:          Send me the link
Not following:   Almost there! Follow @hueloop_app, then tap the button and the link is yours.
After follow:    I followed
Link message:    Here you go ✨ All ${d.count} ${d.noun}, ${d.free ? `${d.free} of them free` : d.someFree ? 'free to try' : 'free'}: ${d.link}
                 Open one, change its colors, and download it as a video loop.
  (a variant:)   {username}, here it is ✨ all ${d.count} ${d.noun}: ${d.link}
Link button:     Open Hueloop
Public reply (add each as a variant, they take turns):
                 Sent it to your DMs 📩
                 Check your DMs ✨
                 Just sent it, enjoy 📩
`;
}
