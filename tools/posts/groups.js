// The groups of new presets that get a carousel post and a reel (tools/make-posts.mjs and
// tools/make-reels.mjs, which makes a reel for each group too, "new-<group>"). One carousel and one
// reel per group, never one per preset: a cover with the group's presets side by side, four
// favorites full size, and a last slide that says where to use them and where to get them.
//
// A group: { label (for "New · Analog"), count (how many new presets the group has), noun (what
//   they are, plural), title (the cover's big lines), lead (under it), mosaic (up to 10 ids for the
//   cover and the reel, in order), featured (4: { id, line }), palettes (3 color looks for the
//   reel's recolor beat, on the first featured), what (for the captions: what they look like),
//   emoji, tags (5 hashtags, Instagram's limit), sub (the reel hook's small line) }.

export const GROUPS = {
  analog: {
    label: 'Analog', count: 10, noun: 'analog backgrounds',
    title: ['10 new analog', 'backgrounds.'],
    lead: 'Film, print and scanner looks that <b>loop forever</b>. Change their colors, download in seconds.',
    mosaic: ['analog-cyanotype', 'analog-blue-smoke', 'analog-rose-print', 'analog-scanner-glass', 'analog-teal-film', 'analog-black-film', 'analog-amber-leak', 'analog-photocopy', 'analog-blue-scan', 'analog-pink-toner'],
    featured: [
      { id: 'analog-pink-toner', line: 'Risograph pink, from powder pink to magenta.' },
      { id: 'analog-teal-film', line: 'Teal and hot orange, like old film stock.' },
      { id: 'analog-cyanotype', line: 'Parchment, silver and steel blue, like an old sun print.' },
      { id: 'analog-amber-leak', line: 'A warm light leak in cream, tangerine and brick.' },
    ],
    palettes: ['Cotton Candy', 'Vaporwave', 'Frosted Jade'],
    what: 'Film grain, light leaks, sun prints, photocopies and scanner glitches',
    emoji: '🎞️', tags: '#analogaesthetic #filmgrain #motionbackground #videoediting #hueloop',
    sub: 'Film, print & scanner looks · loops forever',
  },
  'analog-2': {
    label: 'Analog', count: 6, noun: 'analog backgrounds',
    title: ['6 more analog', 'backgrounds.'],
    lead: 'Spray, ink and smear textures that <b>loop forever</b>. Change their colors, download in seconds.',
    mosaic: ['analog-magenta-stroke', 'analog-gold-stroke', 'analog-glitch-smear', 'analog-red-smear', 'analog-ink-roll', 'analog-chalk-stroke'],
    featured: [
      { id: 'analog-magenta-stroke', line: 'A spray of fuchsia and raspberry over midnight.' },
      { id: 'analog-gold-stroke', line: 'A brushed stroke of apricot and mustard on black.' },
      { id: 'analog-glitch-smear', line: 'Hot orange smeared over lagoon and deep teal.' },
      { id: 'analog-red-smear', line: 'Terracotta and crimson, smeared like old film.' },
    ],
    palettes: ['Neon Tokyo', 'Golden Hour', 'Frosted Jade'],
    what: 'Spray paint, brush strokes, ink rolls and glitchy smears',
    emoji: '🖌️', tags: '#analogaesthetic #grungetexture #motionbackground #videoediting #hueloop',
    sub: 'Spray, ink & smear looks · loops forever',
  },
  grunge: {
    label: 'Grunge', count: 27, noun: 'grunge textures',
    title: ['27 new grunge', 'textures.'],
    lead: 'Suede, plaster, spray and grain that <b>loop forever</b>. Change their colors, download in seconds.',
    mosaic: ['grunge-sunset-spray', 'grunge-rust', 'grunge-forest-suede', 'grunge-ink-spray', 'grunge-cobalt-grain', 'grunge-violet-grain', 'grunge-maroon-suede', 'grunge-mustard-suede', 'grunge-mint-wash', 'grunge-acid-denim'],
    featured: [
      { id: 'grunge-sunset-spray', line: 'Vanilla sprayed over sunset, terracotta and grape.' },
      { id: 'grunge-rust', line: 'Copper, brick and chocolate, like a rusted wall.' },
      { id: 'grunge-forest-suede', line: 'Deep sage and bottle green, soft as suede.' },
      { id: 'grunge-ink-spray', line: 'Navy ink sprayed over smoke.' },
    ],
    palettes: ['Synth Sunset', 'Ocean Deep', 'Lavender Haze'],
    what: 'Suede, corduroy, plaster, concrete, spray paint and grain',
    emoji: '🧱', tags: '#grungetexture #texturebackground #motionbackground #videoediting #hueloop',
    sub: 'Suede, plaster, spray & grain · loops forever',
  },
  'paper-textures': {
    label: 'Paper textures', count: 15, noun: 'paper textures',
    title: ['15 new paper', 'textures.'],
    lead: 'Crumpled, folded and torn paper that <b>moves</b>. Change their colors, download in seconds.',
    mosaic: ['sheet-torn-sunset', 'sheet-torn-forest', 'sheet-blush-crumple', 'sheet-black-crumple', 'sheet-torn-pastels', 'sheet-torn-collage', 'sheet-crumpled-kraft', 'sheet-old-letter', 'sheet-folded-navy', 'sheet-crumpled-white'],
    featured: [
      { id: 'sheet-torn-sunset', line: 'Torn layers of champagne, peach and salmon.' },
      { id: 'sheet-torn-forest', line: 'Torn paper in beige, sage, forest and pine.' },
      { id: 'sheet-blush-crumple', line: 'Crumpled paper in shell and nude.' },
      { id: 'sheet-black-crumple', line: 'Crumpled black paper in graphite and onyx.' },
    ],
    palettes: ['Cotton Candy', 'Ocean Deep', 'Golden Hour'],
    what: 'Crumpled sheets, folded notes, torn layers, kraft and parchment',
    emoji: '📄', tags: '#papertexture #paperaesthetic #motionbackground #contentcreator #hueloop',
    sub: 'Crumpled, folded & torn · loops forever',
  },
  'paper-cut': {
    label: 'Paper cut', count: 12, noun: 'paper cut backgrounds',
    title: ['12 new paper cut', 'backgrounds.'],
    lead: 'Layered paper scenes that <b>loop forever</b>. Change their colors, download in seconds.',
    mosaic: ['paper-teal-portal', 'paper-sunset-paper', 'paper-lavender-dream', 'paper-ocean-paper', 'paper-peach-hills', 'paper-desert-arches', 'paper-mint-arches', 'paper-sage-layers', 'paper-rose-portal', 'paper-midnight-ridge'],
    featured: [
      { id: 'paper-teal-portal', line: 'A layered portal in midnight, deep teal and lagoon.' },
      { id: 'paper-sunset-paper', line: 'Paper hills at sunset, in peach, salmon and old rose.' },
      { id: 'paper-lavender-dream', line: 'A soft glow in snow, rose quartz and lilac.' },
      { id: 'paper-ocean-paper', line: 'Layered waves in powder blue, sky and cornflower.' },
    ],
    palettes: ['Synth Sunset', 'Emerald Night', 'Rose Gold'],
    what: 'Layered paper hills, portals, arches and waves',
    emoji: '✂️', tags: '#papercut #paperart #motionbackground #contentcreator #hueloop',
    sub: 'Layered paper scenes · loops forever',
  },
  'long-exposure': {
    label: 'Long exposure', count: 13, noun: 'long exposure backgrounds',
    title: ['13 new long exposure', 'backgrounds.'],
    lead: 'Light trails, streaks and camera pans that <b>loop forever</b>. Change their colors, download in seconds.',
    mosaic: ['lx-city-pan', 'lx-neon-rain', 'lx-gold-sparkler', 'lx-light-trails', 'lx-green-sweep', 'lx-champagne-trail', 'lx-amber-room', 'lx-pine-haze', 'lx-ember-smear', 'lx-moon-tide'],
    featured: [
      { id: 'lx-city-pan', line: 'City lights streaking past in the dark.' },
      { id: 'lx-neon-rain', line: 'Crimson and cornflower streaks, like neon in the rain.' },
      { id: 'lx-gold-sparkler', line: 'A ribbon of gold light, drawn with a sparkler.' },
      { id: 'lx-light-trails', line: 'Light trails in brick, rust, pumpkin and ruby.' },
    ],
    palettes: ['Neon Tokyo', 'Aurora Night', 'Golden Hour'],
    what: 'Light trails, neon streaks, sparklers and slow camera pans',
    emoji: '✨', tags: '#longexposure #lighttrails #motionbackground #videoediting #hueloop',
    sub: 'Light trails & camera pans · loops forever',
  },
};

/** The captions for a group's carousel and reel, as one text file. `names` maps ids to names. */
export function captions(key, names) {
  const g = GROUPS[key];
  const fav = g.featured.map((f) => names[f.id]);
  const n = g.count;
  const what = g.what[0].toLowerCase() + g.what.slice(1);
  return `HUELOOP · NEW: ${g.label.toUpperCase()} (${n} new presets)

Files
- carousel/new-${key}-01.png … new-${key}-06.png: Instagram / Facebook carousel, 1080×1350. Upload all 6, in order:
  01 cover · 02 ${fav[0]} · 03 ${fav[1]} · 04 ${fav[2]} · 05 ${fav[3]} · 06 Use them anywhere (hueloop.app)
- reel/new-${key}-reel.mp4 (+ reel/new-${key}-reel-cover.jpg as the cover): Reel / TikTok / Shorts, 1080×1920, silent: add a trending sound in the app.


— CAROUSEL CAPTION (Instagram / Facebook) —
${n} new ${g.noun} just dropped ${g.emoji}

${g.what}, all animated and looping forever.

Swipe → for 4 favorites. Which of the ${n} would you use? Tell me in the comments 👇

Change any of them to your own colors, then download as a video loop, wallpaper or image. Or add them straight into After Effects or Premiere Pro with the free plugin.

Try them for free.
👉 hueloop.app (link in bio)

${g.tags}


— REEL CAPTION (Instagram) —
${n} new ${g.noun} on this free website ${g.emoji}

${fav.slice(0, 3).join(', ')} and ${n - 3} more: ${what}, all looping forever. Recolor them in one click, or drop them into After Effects and Premiere Pro with the free plugin.

Try them for free. Save this for your next edit 📌
hueloop.app (link in bio)

${g.tags}


— TIKTOK —
${n} new ${g.noun} on this free website ${g.emoji} Which one would you use? hueloop.app #motionbackground #videoediting #aesthetic #hueloop #fyp


— FACEBOOK (friendly) —
New on Hueloop: ${n} ${g.noun} ${g.emoji} ${g.what}, all animated and looping forever. Change their colors and use them in your videos, posts or edits. Try them for free 👉 https://hueloop.app


— X —
Just added ${n} new ${g.noun} to Hueloop: ${what}. All animated, all loop forever, any colors you want. Try them for free: https://hueloop.app
`;
}
