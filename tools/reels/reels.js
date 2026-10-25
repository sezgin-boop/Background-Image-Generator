// The Hueloop reels (Instagram Reels, TikTok, YouTube Shorts: 1080 × 1920, 30 fps), made by
// tools/make-reels.mjs. Each opens on a hook that says what Hueloop is within two seconds, shows
// backgrounds moving (beats, each with a caption), and ends on an end card that keeps moving and
// says where to get them: the name, the address and what to do. No paused last frame.
//
// A beat: { preset, seconds, caption, palettes } where palettes (color looks by name) recolor the
// same background a few times during the beat, to show it changing.

const END = {
  preset: 'aura-phantom-arc',
  line1: 'Free animated backgrounds',
  line2: 'for your videos, posts and wallpapers',
  button: 'hueloop.app',
  small: 'In your browser · After Effects · Figma',
  seconds: 4.2,
};

export const REELS = {
  // The main one: what it is, what it looks like, where to get it.
  showcase: {
    hook: { kicker: 'hueloop.app', title: ['Animated', 'backgrounds', 'that loop forever'], sub: 'Free · 4K video · made in your browser' },
    hookSeconds: 2.6,
    bar: 'hueloop.app · 500+ animated backgrounds',
    beats: [
      { preset: 'aura-phantom-arc', seconds: 2.6 },
      { preset: 'lumen-violet-reeds', seconds: 1.7, caption: 'Glass' },
      { preset: 'cosmic-ember-arc', seconds: 1.7, caption: 'Cosmic glow' },
      { preset: 'liquid-aurora', seconds: 1.7, caption: 'Liquid' },
      { preset: 'fluted-red', seconds: 1.7, caption: 'Fluted glass' },
      { preset: 'teal-silk', seconds: 1.7, caption: 'Silk' },
    ],
    end: END,
  },
  // For video editors: the problem, then the answer.
  editors: {
    hook: { kicker: 'For video editors', title: ['Stop using', 'boring', 'backgrounds'], sub: 'Seamless loops for your edits · hueloop.app' },
    hookSeconds: 2.6,
    bar: 'hueloop.app · free animated backgrounds',
    beats: [
      { preset: 'cosmic-solar-flare', seconds: 2.6 },
      { preset: 'liquid-neon', seconds: 1.8, caption: 'Seamless loops' },
      { preset: 'god-rays', seconds: 1.8, caption: 'Up to 4K, 60 fps' },
      { preset: 'deep-sea-silk', seconds: 1.8, caption: 'Any size: 9:16, 16:9, 1:1' },
      { preset: 'lumen-violet-reeds', seconds: 1.8, caption: 'Straight into After Effects' },
    ],
    end: { ...END, line2: 'Loops for your edits, in one click', small: 'Plugin for After Effects & Figma' },
  },
  // One background, many colors: what changing it looks like.
  colors: {
    hook: { kicker: 'hueloop.app', title: ['One', 'background.', 'Any colors.'], sub: 'Recolor it in one tap · free' },
    hookSeconds: 2.4,
    bar: 'hueloop.app · change every color',
    beats: [
      { preset: 'liquid-silver', seconds: 2.4 },
      { preset: 'liquid-silver', seconds: 3.2, caption: 'Pick a color look', palettes: ['Teal & Orange', 'Synth Sunset', 'Arctic', 'Rose Gold'] },
      { preset: 'fluted-navy', seconds: 3.2, caption: 'Or your brand colors', palettes: ['Neon Tokyo', 'Sage', 'Terracotta', 'Midnight Sapphire'] },
    ],
    end: END,
  },
};
