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
// Each has a caption: the post's words, written to CAPTIONS.txt next to the videos.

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
