// Reels that look like what people post, not like ads (tools/reels/native.js, made by
// tools/make-reels.mjs with the other reels). Two kinds:
//
// 'phone': a phone screen recording of the real studio (captured by tools/reels/capture-phone.mjs:
//   the site at 360 × 640, 3×, so 1080 × 1920), with the backgrounds moving in it, taps shown as
//   touches, and words in white boxes over it, the way people caption a recording. It ends on the
//   background full screen and where to find the site (the link in the bio).
//   capture: { start (the preset the studio opens on), category (a chip in Presets), pick (a preset
//   in it, by name, to tap), palettes (color looks to tap, by name) }.
//   A scene: { screen ('main', 'presets', 'colors', 'export' or 'full'), seconds, design ("id" or
//   "id|Color look"), lines (the words, one box each), and taps: { at (seconds into the scene),
//   card (a preset name in the grid), palette (a color look's name) or button: 'render', then
//   design (what shows from the tap on) }, textY (where the words sit, in pixels: 360 unless they'd
//   cover something) }.
//
// 'mood': one background full screen, one quiet line over it, as long as the background's loop so
//   the reel loops seamlessly. No logo on it: the caption says where it's from.
//   { preset, line, y (where the line sits, a share of the height: 0.42 unless it's busy there),
//   caption }. The words are white, or dark on a light background.
//
// 'drop': a group of new presets (tools/posts/groups.js) the way asset packs get shared: a hook in
//   big words over the presets flashing by, then each one full screen with its number, cut on the
//   beat (zoom punch, whip, glitch, a flash at each cut, story bars along the top), one recolored
//   in quick flashes, and a grid of them all asking which number. "drop-<group>". Words stay out of
//   the parts Instagram and TikTok cover; a "wait for 07" teaser points ahead to the best one; two
//   show what they're for (a lock screen, a title). The end is calm: the grid holds, eases back a
//   little and fades out slowly. (Chosen by the owner: hook A, "… that loop forever" and "Which
//   number?"; no zoom back into a preset at the end, which looked like a click on it.)
//   { group, hook: [line, line], mark (words with a marker behind them), sticker, presets (ids, in
//   order), featured (the one recolored), palettes, ask, cta, caption }.
//   A drop about a look people know from somewhere else can open on that thing's own picture
//   instead of the presets flashing by: art { key (the file), focus ([x, y], the part of it to keep
//   in view), credit (a small line under the words) }, with hookSeconds and chip (a small label
//   over the words). The picture isn't Hueloop's and isn't kept in this repo: it's shown only when
//   make-reels.mjs is given --art=<folder that holds it>. title: [big, small] replaces "YOUR TITLE"
//   on the title shown over one of them, and date the lock screen's.
//
// 'list': a group of presets counted down in a window, the way "30 animations" reels show a pack:
//   it opens on a background full screen with the Hueloop logo landing big in the middle; the logo
//   glides up, the headline comes in under it and a glass window opens: the preset playing on the
//   left, the numbered list on the right scrolling to it, a counter rolling (04 / 13) and a bar
//   filling as they go by. The light behind the window takes each preset's colors. It ends calm:
//   the window eases away and the logo comes back with where to find them.
//   { headline: [line, accent line], title (in the window's bar), presets (ids, in order),
//   cover (the preset on the cover), cta (the end card: [big line, small line]), caption, and
//   comment: the comment automation (a DM with the link to whoever comments a keyword):
//   { keyword (the one word the caption and the end card ask for), link }; make-reels writes its
//   keywords (that word, its plural, LINK; or `words`) and messages to <name>-automation.txt }.
//
// 'wallpaper': one background as a live wallpaper, exactly one loop long (it loops with no jump).
//   On a phone's lock screen (date, a big clock) with lines in white boxes, for TikTok and Shorts,
//   where people search "<game> live wallpaper"; or wide (wide: true, 1920 × 1080) with nothing over
//   it but a small hueloop.app, for a long YouTube loop (make-reels.mjs --repeat=<minutes> plays it
//   over and over into a longer file without drawing it again).
//   { preset, lines, textY, date, time, wide, caption, title (a YouTube title, for wide ones) }.
//
// Each has a caption: the post's words, written to CAPTIONS.txt next to the videos.

import { GROUPS } from '../posts/groups.js';

const BIO = 'The free website is in my bio 🔗';
const MOOD_TAGS = '#aesthetic #aestheticvideo #moodvideo #quotes #hueloop';

export const NATIVE = {
  'found-website': {
    kind: 'phone',
    capture: { start: 'aura-phantom-arc', category: 'Lumen glass', pick: 'Violet Reeds', palettes: ['Teal & Orange', 'Neon Noir'] },
    scenes: [
      { screen: 'main', seconds: 2.6, design: 'aura-phantom-arc', lines: ['I finally found a website', 'that makes moving', 'backgrounds for free'] },
      { screen: 'presets', seconds: 2.3, design: 'aura-phantom-arc', lines: ['600+ of them', 'and they all loop'], taps: [{ at: 1.1, card: 'Violet Reeds', design: 'lumen-violet-reeds' }] },
      {
        screen: 'colors', seconds: 3.0, design: 'lumen-violet-reeds', lines: ['change the colors', 'in one tap'],
        taps: [{ at: 0.8, palette: 'Teal & Orange', design: 'lumen-violet-reeds|Teal & Orange' }, { at: 1.9, palette: 'Neon Noir', design: 'lumen-violet-reeds|Neon Noir' }],
      },
      { screen: 'export', seconds: 2.2, design: 'lumen-violet-reeds|Neon Noir', textY: 560, lines: ['download it as a video', 'for your edits'], taps: [{ at: 1.2, button: 'render' }] },
      { screen: 'full', seconds: 3.2, design: 'lumen-violet-reeds|Neon Noir', lines: ['the free website', 'is in my bio'] },
    ],
    caption: `I finally found a website that makes moving backgrounds for free 😭

Pick one of 600+ backgrounds, change the colors in one tap, and download it as a video that loops forever. For your edits, posts, wallpapers or streams.

${BIO}

#videoediting #contentcreator #motionbackground #freewebsite #hueloop`,
  },

  'mood-november': {
    kind: 'mood', preset: 'meadow-dusk',
    line: "and suddenly it's november and you're proud of who you became this year",
    caption: `and suddenly it's november 🍂

Save this for the days you forget how far you've come.

🎨 Background: made on the free website in my bio

${MOOD_TAGS}`,
  },
  'mood-figured-out': {
    kind: 'mood', preset: 'paper-lavender-dream',
    line: "a soft reminder that you don't have to have everything figured out to be happy",
    caption: `a soft reminder 🤍

Send this to someone who needs it today.

🎨 Background: made on the free website in my bio

${MOOD_TAGS}`,
  },
  'mood-city': {
    kind: 'mood', preset: 'city-dusk', y: 0.2,
    line: 'some nights the city feels like it is keeping all your secrets',
    caption: `some nights 🌆

🎨 Background: made on the free website in my bio

${MOOD_TAGS}`,
  },
  'mood-mornings': {
    kind: 'mood', preset: 'shore-haze',
    line: "romanticize the slow mornings. one day you'll miss them",
    caption: `romanticize the slow mornings ☁️

🎨 Background: made on the free website in my bio

${MOOD_TAGS}`,
  },
  'mood-outgrow': {
    kind: 'mood', preset: 'aura-sakura',
    line: "you're allowed to outgrow the things you once begged for",
    caption: `you're allowed to 🌸

Save it for when you need it.

🎨 Background: made on the free website in my bio

${MOOD_TAGS}`,
  },
  'mood-timeline': {
    kind: 'mood', preset: 'aura-phantom-arc',
    line: "you're not behind. you're just on your own timeline",
    caption: `your own timeline ✨

Send this to someone who's been comparing themselves lately.

🎨 Background: made on the free website in my bio

${MOOD_TAGS}`,
  },
};

/** Words split into two lines as even as can be (so they can stay big). */
function balance(str) {
  const w = str.split(' ');
  let best = [str];
  let diff = Infinity;
  for (let i = 1; i < w.length; i++) {
    const a = w.slice(0, i).join(' ');
    const b = w.slice(i).join(' ');
    if (Math.abs(a.length - b.length) < diff) {
      diff = Math.abs(a.length - b.length);
      best = [a, b];
    }
  }
  return best;
}

// A 'drop' reel for each group of new presets.
for (const [key, g] of Object.entries(GROUPS)) {
  const fav = g.featured.map((f) => f.id);
  NATIVE[`drop-${key}`] = {
    kind: 'drop',
    group: key,
    hook: [...balance(`${g.count} ${g.noun}`), 'that loop forever'],
    mark: 'loop forever',
    sticker: 'FREE',
    presets: g.mosaic.slice(0, 10),
    featured: fav[0],
    palettes: g.palettes,
    ask: 'Which number? 👇',
    cta: 'free on the website in my bio',
    caption: `${g.count} new ${g.noun} that loop forever ${g.emoji}

${g.what}, all animated. Which number would you use? Tell me in the comments 👇

Change them to any colors and download them as video loops for your edits, posts and wallpapers.

${BIO}

${g.tags}`,
  };
}


// GTA 6 style (the `coast` collection), the week the game came out: it opens on Rockstar's own key
// art (for the reel only, never on the site: node tools/make-reels.mjs --only=drop-gta6
// --art=<folder with key-art.jpg>), then the backgrounds made in that look, cut on the beat.
NATIVE['drop-gta6'] = {
  kind: 'drop',
  hook: ['GTA 6 IS OUT', '16 backgrounds', 'for your edits'],
  mark: 'for your edits',
  sticker: 'NEW',
  chip: 'SAVE THIS FOR YOUR GTA 6 EDITS',
  art: { key: 'key-art.jpg', focus: [0.555, 0], credit: 'GTA 6 artwork © Rockstar Games · Hueloop is not affiliated' },
  hookSeconds: 2.4,
  presets: ['coast-twin-palms', 'coast-ocean-drive', 'coast-neon-skyline', 'coast-pink-clouds', 'coast-sun-on-water', 'coast-night-drive', 'coast-sliced-sunset', 'coast-palm-frame'],
  featured: 'coast-sliced-sunset',
  palettes: ['Synth Sunset', 'Neon Tokyo', 'Ocean Deep'],
  title: ['VICE NIGHTS', 'A GTA 6 EDIT'],
  date: 'Thursday 19 November',
  ask: 'Which number? 👇',
  cta: 'comment GTA and I’ll send the link 📩',
  comment: { keyword: 'GTA', words: ['GTA', 'GTA6', 'GTA 6', 'LINK'], link: 'https://hueloop.app/backgrounds/collection/coast', what: 'all 16 GTA 6 style backgrounds', price: 'free to try' },
  caption: `GTA 6 is out. Your edits need these 🌴

Comment "GTA" and I'll send you all 16 backgrounds 📩

Hot pink sunsets, palm silhouettes, a neon skyline and light trails, all animated and looping forever. Change them to any colors and download them as video loops for your edits, thumbnails and stream scenes. Free to try.

Which number would you use? 👇

#gta6 #gtavi #gta6edit #sunsetaesthetic #hueloop`,
};

// Dune and Storm (the `dune` and `storm` collections, 19 November): their best backgrounds cut on
// the beat, each with its own title over one of them. Some of each are Pro, so the words say how
// many are free.
NATIVE['drop-dune'] = {
  kind: 'drop',
  hook: ['12 desert backgrounds', 'from another planet', 'that loop forever'],
  mark: 'loop forever',
  sticker: 'NEW',
  presets: ['dune-red', 'dune-sun', 'dune-moon', 'dune-ember-crest', 'dune-gold-ripples', 'dune-pass', 'dune-copper', 'dune-desert-dusk', 'dune-sand-sea', 'dune-bone'],
  featured: 'dune-sun',
  palettes: ['Ocean Deep', 'Synth Sunset', 'Aurora Night'],
  title: ['SAND & SUN', 'A DESERT EDIT'],
  date: 'Monday 23 November',
  ask: 'Which number? 👇',
  cta: 'comment DUNE and I’ll send the link 📩',
  comment: { keyword: 'DUNE', words: ['DUNE', 'DUNES', 'DESERT', 'LINK'], link: 'https://hueloop.app/backgrounds/collection/dune', what: 'all 12 desert dune backgrounds', price: '7 of them free' },
  caption: `12 desert backgrounds from another planet 🏜️

Comment "DUNE" and I'll send you all 12 📩

Sand dunes under a low sun, moonlit ridges and wind-blown ripples, all animated and looping forever. Change them to any colors and download them as video loops for your edits, posts and wallpapers. 7 of them are free.

Which number would you use? 👇

#desertaesthetic #sanddunes #motionbackground #videoediting #hueloop`,
};
NATIVE['drop-storm'] = {
  kind: 'drop',
  hook: ['14 storm backgrounds', 'with real lightning', 'that loop forever'],
  mark: 'loop forever',
  sticker: 'NEW',
  presets: ['storm-violet', 'storm-gilded-strike', 'storm-eye', 'storm-crimson-sky', 'storm-anvil-crawler', 'storm-twister', 'storm-strike', 'storm-sunset-front', 'storm-supercell', 'storm-silver-lining'],
  featured: 'storm-anvil-crawler',
  palettes: ['Neon Tokyo', 'Synth Sunset', 'Golden Hour'],
  title: ['THE STORM', 'A FILM BY YOU'],
  date: 'Monday 23 November',
  ask: 'Which number? 👇',
  cta: 'comment STORM and I’ll send the link 📩',
  comment: { keyword: 'STORM', words: ['STORM', 'STORMS', 'LIGHTNING', 'LINK'], link: 'https://hueloop.app/backgrounds/collection/storm', what: 'all 14 storm backgrounds', price: '6 of them free' },
  caption: `14 storm backgrounds with real lightning ⛈️

Comment "STORM" and I'll send you all 14 📩

Lightning strikes, a supercell, a twister and the eye of the storm, all animated and looping forever. Change them to any colors and download them as video loops for your edits, posts and wallpapers. 6 of them are free.

Which number would you use? 👇

#stormaesthetic #lightning #motionbackground #videoediting #hueloop`,
};

// GTA 6 live wallpapers: what people search for the week the game came out ("gta 6 live
// wallpaper", "gta 6 animated wallpaper", "gta 6 wallpaper 4k"). Hueloop's own backgrounds.
const GTA_TAGS = '#gta6 #gta6wallpaper #livewallpaper #vicecity #hueloop';
const GTA_PHONE = [
  ['coast-twin-palms', 'Twin Palms', ['GTA 6 live wallpaper 🌴', 'it actually moves']],
  ['coast-ocean-drive', 'Ocean Drive', ['POV: your lock screen', 'after GTA 6 came out']],
  ['coast-neon-skyline', 'Neon Skyline', ['GTA 6 wallpaper', 'that loops forever 🌆']],
  ['coast-night-drive', 'Night Drive', ['Vice City at night', 'as your wallpaper 🌃']],
];
for (const [id, label, lines] of GTA_PHONE) {
  NATIVE[`wallpaper-gta6-${id.replace('coast-', '')}`] = {
    kind: 'wallpaper', preset: id, lines,
    caption: `GTA 6 live wallpaper: ${label} 🌴 It loops forever.

Comment "GTA" and I'll send you all 16 📩 Free to try, in any colors, for your phone, PC and edits.

${GTA_TAGS}`,
    comment: { keyword: 'GTA', words: ['GTA', 'GTA6', 'GTA 6', 'LINK'], link: 'https://hueloop.app/backgrounds/collection/coast', what: 'all 16 GTA 6 live wallpapers', price: 'free to try' },
  };
}
for (const [id, label] of [['coast-ocean-drive', 'Ocean Drive'], ['coast-neon-skyline', 'Neon Skyline']]) {
  NATIVE[`wallpaper-gta6-${id.replace('coast-', '')}-wide`] = {
    kind: 'wallpaper', preset: id, wide: true,
    title: `GTA 6 Live Wallpaper – ${label} (Vice City Sunset) | Animated Background Loop`,
    caption: `GTA 6 Live Wallpaper – ${label} (Vice City Sunset) | Animated Background Loop

A GTA 6 style live wallpaper that loops forever, for your PC, TV, stream or edits.
Get it as a live wallpaper (Wallpaper Engine, Lively, Plash), a 4K video loop or an image, in any colors: https://hueloop.app/backgrounds/${id}
All 16 GTA 6 style backgrounds: https://hueloop.app/backgrounds/collection/coast

Made by Hueloop. Not affiliated with Rockstar Games.

#gta6 #gta6wallpaper #livewallpaper`,
  };
}

// 'list' reels: a group counted through in a window. They ask for a comment, one word (the group's
// own: EXPOSURE), answered with the link in a DM.
const LX = ['lx-city-pan', 'lx-neon-rain', 'lx-gold-sparkler', 'lx-light-trails', 'lx-green-sweep', 'lx-champagne-trail', 'lx-amber-room', 'lx-pine-haze', 'lx-ember-smear', 'lx-moon-tide', 'lx-gold-flare', 'lx-dusk-drive', 'lx-meadow-pan'];
NATIVE['list-long-exposure'] = {
  kind: 'list',
  headline: ['13 LONG EXPOSURE', 'BACKGROUNDS'],
  title: 'hueloop — long exposure',
  presets: LX,
  cover: 'lx-gold-sparkler',
  cta: ['Comment "EXPOSURE" 👇', "I'll send it to you 📩"],
  comment: { keyword: 'EXPOSURE', link: 'https://hueloop.app/backgrounds/collection/longexp', what: 'all 13 long exposure backgrounds' },
  caption: `13 long exposure backgrounds that loop forever ✨

Comment "EXPOSURE" and I'll send them to you 📩

${GROUPS['long-exposure'].what}, all animated. Change them to any colors and download them as video loops for your edits, posts and wallpapers. Free.

${GROUPS['long-exposure'].tags}`,
};

// The presets of 2026-11-12 only: the seven new Fluted glass ones, and the new Velvet flames group.
NATIVE['list-fluted-glass'] = {
  kind: 'list',
  headline: ['7 NEW FLUTED GLASS', 'BACKGROUNDS'],
  title: 'hueloop — fluted glass',
  presets: ['fluted-blue-peak', 'fluted-crimson-veil', 'fluted-periwinkle', 'fluted-pink-pane', 'fluted-aurora-peak', 'fluted-solar-veil', 'fluted-mint-spires'],
  cover: 'fluted-blue-peak',
  cta: ['Comment "GLASS" 👇', "I'll send it to you 📩"],
  comment: { keyword: 'GLASS', words: ['GLASS', 'FLUTED', 'LINK'], link: 'https://hueloop.app/backgrounds/collection/fluted', what: 'the new fluted glass backgrounds' },
  caption: `7 new fluted glass backgrounds that loop forever 🪟

Comment "GLASS" and I'll send them to you 📩

Light behind ribbed glass: a peak of blue, a crimson veil, tall spires of light, all animated. Change them to any colors and download them as video loops for your edits, posts and wallpapers. Free.

#flutedglass #glassaesthetic #motionbackground #videoediting #hueloop`,
};
NATIVE['list-velvet-flames'] = {
  kind: 'list',
  headline: ['13 VELVET FLAME', 'BACKGROUNDS'],
  title: 'hueloop — velvet flames',
  presets: ['flame-orchid', 'flame-teal-marble', 'flame-solar-tongues', 'flame-moon-wave', 'flame-blue-limb', 'flame-opal-smoke', 'flame-indigo-drift', 'flame-gilded-ribbons', 'flame-emerald-plume', 'flame-rust-tulip', 'flame-rose-wave', 'flame-ember-signal', 'flame-cobalt-tongues'],
  cover: 'flame-orchid',
  cta: ['Comment "FLAME" 👇', "I'll send it to you 📩"],
  comment: { keyword: 'FLAME', link: 'https://hueloop.app/backgrounds/collection/flame', what: 'all 13 velvet flame backgrounds' },
  caption: `13 velvet flame backgrounds that loop forever 🔥

Comment "FLAME" and I'll send them to you 📩

Soft flames, smoke and liquid light under film grain, all animated. Change them to any colors and download them as video loops for your edits, posts and wallpapers. Free.

#grainygradient #gradientbackground #motionbackground #videoediting #hueloop`,
};

/** The comment automation for a reel that asks for one: its keywords and messages, to copy in. */
export function automation(reel) {
  const c = reel.comment;
  const words = c.words || [c.keyword, `${c.keyword}S`, 'LINK'];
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
Link message:    Here you go ✨ ${c.what[0].toUpperCase() + c.what.slice(1)}, ${c.price || 'free'}: ${c.link}
                 Open one, change its colors, and download it as a video loop.
  (a variant:)   {username}, here it is ✨ ${c.what}: ${c.link}
Link button:     Open Hueloop
Public reply (add each as a variant, they take turns):
                 Sent it to your DMs 📩
                 Check your DMs ✨
                 Just sent it, enjoy 📩
`;
}
