// What's new: the release notes shown in the studio's What's New window and on the home page, and
// the NEW badges next to recently added features (they go away by themselves a few weeks later).
//
// Each item can have a "try" action the studio knows how to run: open a preset, show the New
// presets, open a section (optionally adding an object or a shape), show a palette group, or open
// the Export window on a tab. "presets" lists preset ids shown as live thumbnails.

export const RELEASES = [
  {
    id: '2026-09-28g',
    date: '2026-09-28',
    title: 'Posters & type',
    summary: '24 poster templates with real typography, and as much text on a design as you like.',
    items: [
      {
        icon: 'image', tone: 'violet', title: 'A poster gallery',
        text: '24 templates in Posters & type: film and event posters, album covers, brand banners, magazine covers, social posts and stories, each in its own shape (A4, square, 4:5, 9:16 or 16:9) over one of the new backgrounds. Filter by Posters, Music, Brand, Editorial, Social or Stories.',
        try: { type: 'filter', id: 'posters', label: 'Open the poster gallery' },
      },
      {
        icon: 'pencil', tone: 'pink', title: 'Change the words in Customize',
        text: 'Every poster lists its words in Customize (title, tagline, date, credits), so making it yours is typing. The canvas switches to the poster’s shape, and Undo brings yours back.',
      },
      {
        icon: 'sliders', tone: 'blue', title: 'More text',
        text: 'The Text section has More text: add titles, names, dates and small labels, each with its own font, size, weight, spacing, color, rounded label and place. Drag the numbered handles on the canvas to move them; SVG for Figma exports each one as its own text layer.',
        try: { type: 'section', id: 'text', label: 'Open Text' },
      },
    ],
  },
  {
    id: '2026-09-28f',
    date: '2026-09-28',
    title: 'Copy, Figma layers, palette cards and web pages',
    summary: 'New ways to take a design with you: paste it, open it in Figma as layers, share its palette, or publish it as a page.',
    items: [
      {
        icon: 'copy', tone: 'blue', title: 'Copy image',
        text: 'Copy in the Image export (or Ctrl+Shift+C anywhere in the studio) puts a PNG of the design on your clipboard, ready to paste into Figma, Slack, Docs or a chat.',
        try: { type: 'export', tab: 'image', label: 'Open Image export' },
      },
      {
        icon: 'shapes', tone: 'violet', title: 'SVG for Figma',
        text: 'A new image format that opens in Figma, Illustrator and other editors as separate named layers: the picture, your text as real, editable text on top, and with Pro an editable vector gradient under the picture.',
        try: { type: 'export', tab: 'image', label: 'Export for Figma' },
      },
      {
        icon: 'palette', tone: 'pink', title: 'Palette cards',
        text: 'Download a card with your design and every color in it: its name, hex code, RGB values and how white and black text read on it. In light or dark.',
        try: { type: 'export', tab: 'image', label: 'Make a palette card' },
      },
      {
        icon: 'globe', tone: 'mint', title: 'Web page',
        text: 'The live wallpaper can now be a whole web page: your headline, a line of text and a button over the moving design, in one HTML file. The text turns white or dark to stay readable.',
        try: { type: 'export', tab: 'wallpaper', label: 'Make a web page' },
      },
    ],
  },
  {
    id: '2026-09-28e',
    date: '2026-09-28',
    title: 'Color names, contrast and style surprises',
    summary: 'See what every color is called, where text stays readable, and roll a new take on any style.',
    items: [
      {
        icon: 'tag', tone: 'pink', title: 'Color names and grades',
        text: 'Colors, in the bar above the canvas, tags every color in your design with a name (Dusty rose, Cobalt, Sage…), its hex code, and how white and black text read on it: AAA, AA, AA+ for large text only, or Fail. Click a tag to copy the hex code. In Mesh, Flow, Retro and Watercolor each tag sits next to its dot.',
        try: { type: 'tool', id: 'labels', label: 'Show color names' },
      },
      {
        icon: 'contrast', tone: 'amber', title: 'Contrast view',
        text: 'Contrast shades the parts of the design where white, black or your own text color would be hard to read, and the parts where only large text works, with the share of each. It follows the frame you are on, so you can find a calm spot for a headline in a moving design.',
        try: { type: 'tool', id: 'contrast', label: 'Check contrast' },
      },
      {
        icon: 'dice', tone: 'violet', title: 'Surprise within a style',
        text: 'Under the palettes of Sky, Aurora, Flow, Retro, Mist, Watercolor, Silk and Skyline: one click for another palette, new settings and a new seed of the same style.',
        try: { type: 'section', id: 'shape', label: 'Open Shape' },
      },
    ],
  },
  {
    id: '2026-09-28d',
    date: '2026-09-28',
    title: 'Mist, watercolor, silk and skylines',
    summary: 'Four more kinds of design with their own palettes and controls, and 24 presets.',
    items: [
      {
        icon: 'mountain', tone: 'blue', title: 'Mist',
        text: 'Mountain ranges one behind another, sinking into mist under a low sun or moon. Choose how many ranges, how tall and sharp the peaks are, how much haze and where the sun sits; in motion the nearer ranges drift faster. Ten mist palettes.',
        presets: ['blue-ridge', 'misty-dawn', 'ink-mountains', 'pine-valley', 'moonlit-peaks'],
        try: { type: 'filter', id: 'scenes', label: 'See Mist & skyline presets' },
      },
      {
        icon: 'brush', tone: 'pink', title: 'Watercolor',
        text: 'Washes of paint on paper that darken where they overlap, like real glazes. Wet wash, Pools or Glaze, with wetness, dry edges, blooms, granulation and paper texture. Every color is a wash you drag on the canvas.',
        presets: ['garden-wash', 'peony-bloom', 'indigo-pools', 'sea-glass', 'citrus-splash'],
        try: { type: 'filter', id: 'paint', label: 'See Watercolor & silk presets' },
      },
      {
        icon: 'wave', tone: 'amber', title: 'Silk',
        text: 'Fabric draped in soft folds and lit from one side: set the folds, depth, drape and gather, the light angle, lustre from satin to glossy silk, and a fine weave. In motion the folds roll past without a jump.',
        presets: ['champagne-drape', 'midnight-silk', 'rose-drape', 'emerald-satin', 'gold-silk'],
        try: { type: 'preset', id: 'midnight-silk', label: 'Try Midnight Silk' },
      },
      {
        icon: 'city', tone: 'violet', title: 'Skyline',
        text: 'A city against the sky: Downtown, Towers or Old town, in up to three rows fading into haze, with lit windows that can twinkle and a reflection in the water.',
        presets: ['city-dusk', 'night-city', 'neon-nights', 'old-town', 'foggy-towers'],
        try: { type: 'preset', id: 'night-city', label: 'Try Night City' },
      },
    ],
  },
  {
    id: '2026-09-28c',
    date: '2026-09-28',
    title: 'Skies, auroras, flow and retro',
    summary: 'Four new kinds of design, each with its own palettes and controls, and 22 presets to start from.',
    items: [
      {
        icon: 'cloud', tone: 'blue', title: 'Sky',
        text: 'Soft clouds drifting over a sky that gets lighter toward the horizon. Set cloud size, cover, billow and softness, and which way the wind blows. Twelve sky palettes, from Blue sky and Golden hour to Storm and Night sky.',
        presets: ['blue-sky', 'golden-hour-sky', 'blossom-sky', 'storm-clouds', 'night-clouds'],
        try: { type: 'filter', id: 'skies', label: 'See Sky & aurora presets' },
      },
      {
        icon: 'aurora', tone: 'mint', title: 'Aurora',
        text: 'Curtains of light rising from a folding band over a starry night. Choose how high the curtains reach, how much the band folds and how the rays dance. Eight aurora palettes.',
        presets: ['northern-lights', 'violet-veil', 'polar-dawn', 'emerald-night', 'solar-storm'],
        try: { type: 'preset', id: 'northern-lights', label: 'Try Northern Lights' },
      },
      {
        icon: 'wave', tone: 'violet', title: 'Flow',
        text: 'A soft fluid blend where every color is a spot you drag on the canvas. Scale, distortion and swirl shape it; in motion it keeps flowing and loops without a jump. Twelve flow palettes.',
        presets: ['moonstone-flow', 'lagoon-flow', 'electric-tide', 'midnight-bloom', 'rose-gold-flow'],
        try: { type: 'filter', id: 'flow', label: 'See Flow & retro presets' },
      },
      {
        icon: 'palette', tone: 'amber', title: 'Retro',
        text: 'Soft, grainy blobs of color on a ground, like a 70s poster. Drag the blobs, change their size and softness, and let them drift. Eight retro palettes, such as Vaporwave, Seventies and Miami.',
        presets: ['sunset-pop', 'vaporwave', 'seventies', 'miami', 'cosmic-retro'],
        try: { type: 'preset', id: 'vaporwave', label: 'Try Vaporwave' },
      },
    ],
  },
  {
    id: '2026-09-28b',
    date: '2026-09-28',
    title: 'Glass at dusk, a voice orb and mono palettes',
    summary: 'Five presets made from your references, 14 mono palettes, and new looks for four objects.',
    items: [
      {
        icon: 'sparkles', tone: 'violet', title: 'Five new presets',
        text: 'Dusk Lens, a glass ball holding the horizon; Voice Orb, ribbons of light in dark glass; Spectrum Eclipse; Event Horizon, a black hole in grainy light; and Wave Sphere, a sphere of dots folding like cloth.',
        presets: ['dusk-lens', 'voice-orb', 'spectrum-eclipse', 'event-horizon', 'wave-sphere'],
        try: { type: 'filter', id: 'new', label: 'See the New presets' },
      },
      {
        icon: 'palette', tone: 'mono', title: '14 mono palettes',
        text: 'Film Noir, Hard Contrast, Graphite, Pearl, Selenium, Cyanotype, Charcoal & Cream, Mocha, Gold Leaf, Sage, Slate, Deep Teal, Dusty Rose and Plum. They keep your lights and darks and turn everything to one tone.',
        try: { type: 'palettes', group: 'mono', label: 'Open Mono palettes' },
      },
      {
        icon: 'globe', tone: 'blue', title: 'New looks for objects',
        text: 'Planet has a Voice surface (a dark glass orb with flowing ribbons of light). Sun has a Window style that shows your design through a round opening. The lens orb has Edge bend, Globe 3D particles fold in Waves, and black holes can draw their light as thin loops.',
        try: { type: 'preset', id: 'voice-orb', label: 'Try Voice Orb' },
      },
      {
        icon: 'bell', tone: 'amber', title: 'This window',
        text: 'Everything new in Hueloop, in one place. A dot on the What’s new button tells you when something arrives, and NEW badges mark fresh features for a few weeks.',
      },
    ],
  },
  {
    id: '2026-09-28',
    date: '2026-09-28',
    title: '3D shapes, drawn shapes and clean presets',
    summary: 'Real 3D objects in your background, a Shapes layer, and twelve calm presets.',
    items: [
      {
        icon: 'cube', tone: 'blue', title: '3D shapes',
        text: 'A sphere, donut, cube, pill, gem and more, in glass (it bends the design behind it), chrome (it mirrors it), clay or pearl, with a soft shadow. They spin, tumble or rock without a jump when the loop starts again.',
        try: { type: 'section', id: 'objects', add: 'shape3d', label: 'Add a 3D shape' },
      },
      {
        icon: 'shapes', tone: 'pink', title: 'Shapes',
        text: 'Lines, arrows, rectangles, circles, corner brackets, crosses, stars, squiggles and arcs, clean or hand-drawn. Draw them right on the canvas, and let them draw themselves on, pulse, blink, drift or wiggle.',
        try: { type: 'section', id: 'shapes', label: 'Open Shapes' },
      },
      {
        icon: 'grid', tone: 'mint', title: '12 clean presets',
        text: 'Blue Signal, Sketchbook, Glass Donut, Chrome Pill, Clay Pair, Soap Orb, Gem Light, Editorial, Neon Outline, Soft Horizon, Studio Gray and Blueprint.',
        presets: ['blue-signal', 'sketchbook', 'glass-donut', 'clay-pair', 'neon-outline'],
        try: { type: 'filter', id: 'clean', label: 'See Clean presets' },
      },
      {
        icon: 'image', tone: 'amber', title: 'Drop a photo for its colors',
        text: 'Drop a photo on “Colors from a picture” to take its palette. Trying palettes one after another no longer darkens the design.',
        try: { type: 'section', id: 'colors', label: 'Open Colors' },
      },
    ],
  },
  {
    id: '2026-09-27',
    date: '2026-09-27',
    title: 'Motion bar on top, Copy prompt',
    items: [
      {
        icon: 'film', tone: 'violet', title: 'A motion bar above the canvas',
        text: 'A ruler with seconds, back to the start, jump to the previous or next keyframe, and how many times the loop plays.',
      },
      {
        icon: 'copy', tone: 'blue', title: 'Copy prompt',
        text: 'Every code format has a Copy prompt button that copies an AI prompt describing your design.',
        try: { type: 'export', tab: 'code', label: 'Open Code export' },
      },
    ],
  },
  {
    id: '2026-09-26',
    date: '2026-09-26',
    title: 'A new studio',
    items: [
      {
        icon: 'sparkles', tone: 'pink', title: 'Liquid glass',
        text: 'Panels, menus and windows are frosted glass lit by a soft copy of your design, so the studio takes on its colors.',
      },
      {
        icon: 'search', tone: 'blue', title: 'Preset browser',
        text: 'Search by name, category or color, and browse one row per category, with favorites first.',
        try: { type: 'filter', id: 'all', label: 'Browse presets' },
      },
      {
        icon: 'send', tone: 'amber', title: 'Make a post',
        text: 'Pick where it is going (Instagram, TikTok, YouTube and more) and get the right size, length and file type.',
        try: { type: 'export', tab: 'post', label: 'Make a post' },
      },
      {
        icon: 'dice', tone: 'mint', title: 'Remix',
        text: 'A new take on any design within its own controls, colors and seeds, in one click.',
      },
      {
        icon: 'globe', tone: 'violet', title: 'Prism Orb, Light Slab, Prism Streaks',
        text: 'A crystal ball splitting light, a 3D block of dots, and sharp diagonal streaks of prism light.',
        presets: ['prism-orb', 'light-slab', 'prism-streaks'],
      },
    ],
  },
  {
    id: '2026-09-25',
    date: '2026-09-25',
    title: 'Accounts, code export and a home page',
    items: [
      { icon: 'user', tone: 'violet', title: 'Accounts', text: 'Sign in with your email to keep favorites and saved designs on every device.' },
      { icon: 'code', tone: 'blue', title: 'Code export', text: 'CSS, Tailwind, SVG, React, SwiftUI, Flutter, design tokens, an embed and AI prompts.' },
      { icon: 'palette', tone: 'pink', title: 'Color variations', text: 'Every preset in up to seven other color families, with a live thumbnail each.' },
      { icon: 'sparkles', tone: 'amber', title: 'Sparks and Everyday presets', text: 'Rising sparkles, and calm backgrounds for phones, desktops, calls and slides.' },
    ],
  },
  {
    id: '2026-09-24',
    date: '2026-09-24',
    title: 'Hueloop is born',
    items: [
      { icon: 'curve', tone: 'violet', title: 'Curves, mesh and eight shape modes', text: 'Sculpt how color flows with X and Y curves, or drag mesh points on the canvas.' },
      { icon: 'key', tone: 'amber', title: 'Keyframes and waves', text: 'Animate almost anything, with seamless loops for video and live wallpapers.' },
      { icon: 'globe', tone: 'blue', title: 'Objects, glass and layers', text: 'Suns, black holes, bubbles, halos, light lines, glass panes, patterns, dots, pictures and text.' },
    ],
  },
];

export const LATEST = RELEASES[0].id;

/** When each feature arrived; its NEW badge shows for NEW_DAYS after that. */
const FEATURES = {
  'new-presets': '2026-09-28',
  shape3d: '2026-09-28',
  shapes: '2026-09-28',
  clean: '2026-09-28',
  mono: '2026-09-28',
  voice: '2026-09-28',
  window: '2026-09-28',
  'globe-waves': '2026-09-28',
  'whats-new': '2026-09-28',
  styles: '2026-09-28',
  styles2: '2026-09-28',
  'color-check': '2026-09-28',
  posters: '2026-09-28',
};
const NEW_DAYS = 42;

export function isNew(key, now = Date.now()) {
  const d = FEATURES[key];
  return !!d && now - Date.parse(`${d}T00:00:00Z`) < NEW_DAYS * 864e5;
}

export function formatDate(iso) {
  const d = new Date(`${iso}T12:00:00Z`);
  return d.toLocaleDateString('en', { month: 'long', day: 'numeric', year: 'numeric', timeZone: 'UTC' });
}

const SEEN_KEY = 'hueloop:seenRelease';
export function hasUnseen() {
  try {
    return localStorage.getItem(SEEN_KEY) !== LATEST;
  } catch {
    return false;
  }
}
export function markSeen() {
  try {
    localStorage.setItem(SEEN_KEY, LATEST);
  } catch {
    /* storage unavailable */
  }
}
