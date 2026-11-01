// The Hueloop reels (Instagram Reels, TikTok, YouTube Shorts: 1080 × 1920, 30 fps), made by
// tools/make-reels.mjs. Each opens on a hook that makes it plain, from the very first frame, that
// Hueloop is a website (or an After Effects panel) for animated backgrounds: a big line naming it,
// over a browser window with hueloop.app typing in and backgrounds playing (or the panel adding
// one to a comp), then a zoom into it. Then backgrounds moving (beats, each with a caption), and an
// end card that keeps moving and says where to get them. No paused last frame.
//
// hook: { type: 'browser' | 'editor' | 'text', lines, mark (the words a marker swipes behind),
//   presets (what plays in the browser window, "id" or "id|Color look"), preset (the editor's),
//   sub, cover (the moment the cover picture shows) }.
// A beat: { preset, seconds, caption, palettes, title, ask } where palettes (color looks by name,
// null for its own colors) recolor it during the beat, title is a big title over it, and ask is
// typed into an Ask Claude bar.

import { GROUPS } from '../posts/groups.js';
import { SCENE_PRESETS } from '../../js/presets.js';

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
    hook: {
      type: 'browser', lines: ['This free website', 'makes animated backgrounds'], mark: 'free website',
      presets: ['aura-phantom-arc', 'liquid-aurora', 'fluted-red', 'cosmic-ember-arc', 'lumen-violet-reeds'], cut: 0.5,
      sub: '4K video · loops forever · no app to install', cover: 1.4,
    },
    hookSeconds: 2.6,
    bar: 'hueloop.app · 500+ animated backgrounds',
    beats: [
      { preset: 'aura-phantom-arc', seconds: 1.8, caption: 'Cosmic arcs' },
      { preset: 'lumen-violet-reeds', seconds: 1.7, caption: 'Glass' },
      { preset: 'liquid-aurora', seconds: 1.7, caption: 'Liquid' },
      { preset: 'fluted-red', seconds: 1.7, caption: 'Fluted glass' },
      { preset: 'teal-silk', seconds: 1.7, caption: 'Silk' },
    ],
    end: END,
  },
  // For video editors: the problem, then the answer.
  editors: {
    hook: {
      type: 'browser', lines: ['Video editors:', 'save this free website'], mark: 'free website',
      presets: ['cosmic-solar-flare', 'liquid-neon', 'deep-sea-silk', 'god-rays'], cut: 0.6,
      sub: 'Seamless background loops for your edits', cover: 1.4,
    },
    hookSeconds: 2.6,
    bar: 'hueloop.app · free animated backgrounds',
    beats: [
      { preset: 'liquid-neon', seconds: 1.8, caption: 'Seamless loops' },
      { preset: 'god-rays', seconds: 1.8, caption: 'Up to 4K, 60 fps' },
      { preset: 'deep-sea-silk', seconds: 1.8, caption: 'Any size: 9:16, 16:9, 1:1' },
      { preset: 'lumen-violet-reeds', seconds: 1.8, caption: 'Straight into After Effects' },
    ],
    end: { ...END, line2: 'Loops for your edits, in one click', small: 'Plugin for After Effects & Figma' },
  },
  // One background, many colors: what changing it looks like.
  colors: {
    hook: {
      type: 'browser', lines: ['This website recolors', 'any background'], mark: 'website',
      presets: ['liquid-silver', 'liquid-silver|Synth Sunset', 'liquid-silver|Arctic', 'liquid-silver|Teal & Orange', 'liquid-silver|Rose Gold'], cut: 0.45,
      sub: 'Pick a color look, or your brand colors · free', cover: 1.4,
    },
    hookSeconds: 2.4,
    bar: 'hueloop.app · change every color',
    beats: [
      { preset: 'liquid-silver', seconds: 3.2, caption: 'Pick a color look', palettes: ['Teal & Orange', 'Synth Sunset', 'Arctic', 'Rose Gold'] },
      { preset: 'fluted-navy', seconds: 3.2, caption: 'Or your brand colors', palettes: ['Neon Tokyo', 'Sage', 'Terracotta', 'Midnight Sapphire'] },
    ],
    end: END,
  },
  // The After Effects panel: a background in the comp in one click, then changed by asking.
  'after-effects': {
    hook: {
      type: 'editor', lines: ['Animated backgrounds', 'in After Effects. 1 click.'], mark: '1 click.',
      preset: 'aura-phantom-arc', title: 'YOUR TITLE', app: 'Main title · 1920 × 1080 · 29.97 fps',
      sub: 'Free panel · Mac & Windows', click: 1.05, cover: 2.0,
    },
    hookSeconds: 2.8,
    bar: 'Hueloop for After Effects · free',
    beats: [
      { preset: 'aura-phantom-arc', seconds: 2.2, caption: 'It loops for the whole comp', title: 'YOUR TITLE' },
      { preset: 'liquid-aurora', seconds: 3.0, caption: 'Change it by asking', ask: 'warmer and slower', palettes: [null, 'Ember'] },
      { preset: 'fluted-navy', seconds: 2.0, caption: 'Any comp size, any frame rate' },
      { preset: 'cosmic-ember-arc', seconds: 2.0, caption: 'It updates itself · free' },
    ],
    end: {
      preset: 'aura-phantom-arc', line1: 'Hueloop for After Effects', line2: 'Animated backgrounds in one click',
      button: 'hueloop.app/plugins', small: 'Free panel · Mac & Windows · works with Claude', seconds: 4.2,
    },
  },
};

// A reel for each group of new presets (tools/posts/groups.js), next to its carousel: the group on
// the website, each preset by name, one recolored, and the end card. "new-<group>".
for (const [key, g] of Object.entries(GROUPS)) {
  REELS[`new-${key}`] = {
    hook: {
      type: 'browser', lines: [`${g.count} new ${g.noun}`, 'on this free website'], mark: 'free website',
      presets: g.mosaic.slice(0, 5), cut: 0.45, sub: g.sub, cover: 1.4,
    },
    hookSeconds: 2.6,
    bar: `hueloop.app · New: ${g.label}`,
    beats: [
      ...g.mosaic.map((id) => ({ preset: id, seconds: 1.35, caption: SCENE_PRESETS.find((p) => p.id === id).name })),
      { preset: g.featured[0].id, seconds: 2.6, caption: 'Any colors you want', palettes: g.palettes },
    ],
    end: { ...END, line1: `${g.count} new ${g.noun}`, line2: 'Try them for free on hueloop.app', small: 'In your browser · After Effects · Premiere Pro' },
  };
}
