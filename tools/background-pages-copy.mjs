// The words on the background pages (tools/make-background-pages.mjs): one page per collection of
// presets (by its id in PRESET_CATEGORIES, js/presets.js). Collections not listed here get no page
// of their own; their presets are still on the hub and on the other collections they belong to.

export const COLLECTIONS = {
  everyday: {
    h1: 'Everyday backgrounds',
    lede: 'Calm, useful backgrounds for phones, desktops, video calls and slides: soft gradients that move slowly enough to sit behind anything.',
  },
  clean: {
    h1: 'Clean, minimal backgrounds',
    lede: 'Quiet gradients, soft glass and simple shapes with plenty of room for your words. Made for slides, websites and product shots.',
  },
  gradient: {
    h1: 'Animated gradient backgrounds',
    lede: 'Mesh, radial and linear gradients that drift, breathe and loop: every color story from pastel to midnight, ready to change to your own colors.',
  },
  glass: {
    h1: 'Glass backgrounds',
    lede: 'Fluted, reeded, frosted and clear glass over glowing color. Light bends through the ribs as the gradient moves behind them.',
  },
  fluted: {
    h1: 'Fluted glass backgrounds',
    lede: 'Vertical glass ribs over deep, glowing color: the ribbed-glass look of hotel lobbies and perfume ads, slowly sliding as it plays.',
  },
  lumen: {
    h1: 'Lumen glass backgrounds',
    lede: 'Glowing pills, reeds and arches of glass lit from inside, like a product stage. Each one moves and every color can change.',
  },
  relief: {
    h1: 'Sculpted light backgrounds',
    lede: 'Soft wells, slabs, steps and arches carved out of light, in metal, stone and midnight tones: the calm 3D look of a product launch.',
  },
  blooms: {
    h1: 'Blurred flower backgrounds',
    lede: 'Dreamy flowers through a soft, moving lens: cosmos, dahlias and daisies swirling in motion blur on pastel light, for edits, phone wallpapers and soft aesthetic posts.',
  },
  newyear: {
    h1: 'New Year backgrounds & fireworks',
    title: 'New Year 2027 Backgrounds: Animated Fireworks & Countdown, 4K',
    desc: 'Animated New Year 2027 backgrounds: golden fireworks, a city at midnight, champagne bubbles, a live countdown and a 10 to 1 loop. Free to edit, as video, live wallpapers or images up to 4K.',
    presetTitle: (name) => `${name}: animated New Year background`,
    faq: [
      ['How does the live countdown work?', 'Open Live Countdown and download it as a live wallpaper: it shows the days, hours, minutes and seconds left to midnight on New Year\'s Eve, on your own clock, and keeps ticking. In a video, the countdown runs on from the moment you export it. You can put {countdown}, {daysleft} or {newyear} in the text of any design.'],
      ['Can I use them on a screen at a party or in a stream?', 'Yes. Download a seamless video loop for a TV or projector, or put the live wallpaper in OBS as a browser source. Ten to One is a 10-second loop that counts 10 to 1, with a firework every second.'],
      ['Can I change the words and colors?', 'Yes. Every spark, the sky, the shape of the fireworks and the words are yours to change, in any size from a phone story to a 4K screen.'],
    ],
    lede: 'Backgrounds for the last night of the year, all moving: golden willow fireworks, rose and silver peonies, a grand finale, a city at midnight mirrored in the water, champagne bubbles, black and gold satin, sparkler trails and the first sunrise. Three have words that keep themselves up to date: the new year in light, a live countdown to midnight and a loop that counts ten to one. As video, live wallpapers or images, in any colors.',
  },
  halftone: {
    h1: 'Halftone backgrounds',
    lede: 'Soft pools of color printed through a halftone screen on paper: round dots, line screens, squares, diamonds, rings, plus signs and triangles that swell where the color deepens, in four inks on a paper of your choice, light or dark. The color drifts slowly under the screen. Animated and looping, as video, live wallpapers or images, with every ink, the mark, the screen size and its angle yours to change.',
  },
  afterbloom: {
    h1: 'Afterbloom flower backgrounds',
    title: 'Afterbloom: Dreamy Blurred Flower Backgrounds That Move, 4K',
    desc: 'Real flowers in soft, blooming light: crocuses at dusk, prism daisies, glowing orchids, glass petals, blossoms behind wet glass. Animated, looping, every color and the flower itself yours to change, up to 4K.',
    presetTitle: (name) => `${name}: dreamy flower background, animated`,
    lede: 'Real flowers through a soft lens: crocuses at dusk with a warm blossom close to the camera, daisies ghosted in a prism, orchids with low sun burning on their edges, petals of glass against the sky, a hillside that melts into haze, flowers behind a wet window. The petals are real and the rest is yours: every color, the light, the bloom, the focus, even which flower it is. They sway slowly and loop without a jump, as video, live wallpapers or images.',
  },
  afterlight: {
    h1: 'Afterlight backgrounds',
    title: 'Afterlight: Grainy Cosmic Gradient Backgrounds That Move, 4K',
    desc: 'Soft pastel light in space, under film grain: a glowing planet edge, an eclipse, light trails, folded ridges, prism clouds and a river of light. Animated, looping, free to edit, as video, live wallpapers or images up to 4K.',
    presetTitle: (name) => `${name}: grainy cosmic gradient, animated background`,
    lede: 'Soft light in space, under film grain: the glowing edge of a planet, an eclipse that burns orange where it opens, two fans of light that meet in a point, ridges folded out of light, a river winding to one bright star, clouds with a spectrum along their tops. Each has a white-hot line, a pale blue glow on one side and a warm fringe on the other. They breathe slowly and loop without a jump, as video, live wallpapers or images, in any colors.',
  },
  storm: {
    h1: 'Storm backgrounds',
    lede: 'Thunderclouds, lightning and rain that move: dark clouds lit from inside, forked bolts that grow, flicker and change with every strike, lightning crawling across the sky, a cloud deck over a band of light on the horizon, a moon behind the clouds, a swirl with an eye, a twister, heavy rain. Animated and looping, as video, live wallpapers or images, in any colors.',
  },
  dune: {
    h1: 'Dune backgrounds',
    lede: 'Desert sand that moves: soft swells of sand from cream to deep brown with fine wind lines, a dark dune with a sharp crest under a pale sky, dunes fading into mist, a red ridge from above, gold light on sand, copper folds and weathered wood. The wind shifts the sand and carries it across. Animated and looping, as video, wallpapers or images, in any colors.',
  },
  // Named the way people search for them ("gta 6 wallpaper", "gta 6 live wallpaper", "gta 6
  // background"): title, desc and presetTitle replace the usual ones, faq comes before the usual one.
  coast: {
    h1: 'GTA 6 live wallpapers & backgrounds',
    title: 'GTA 6 Live Wallpapers & Backgrounds: 16 Animated, 4K',
    desc: '16 GTA 6 style live wallpapers and backgrounds that move: Vice City sunsets, palm silhouettes, a neon skyline and light trails, looping forever. For your phone, PC, edits, thumbnails and streams, up to 4K. Made by Hueloop; not affiliated with Rockstar Games.',
    presetTitle: (name) => `${name}: GTA 6 style live wallpaper & animated background`,
    faq: [
      ['How do I use one as a GTA 6 live wallpaper on my phone?', 'Open it, pick the phone size and download it as a video loop (MP4). On Android, set the video as your wallpaper in your launcher or with a free video-wallpaper app. On iPhone, save the video to Photos and turn it into a Live Photo wallpaper with a free live-wallpaper app. Or download it as an image for a still wallpaper.'],
      ['And on my PC or Mac?', 'Download it as a live wallpaper and open it in Wallpaper Engine or Lively Wallpaper on Windows, or in Plash on a Mac, where it plays live at any screen size. Or download it as a 4K video loop or an image.'],
      ['Can I use them in my GTA 6 edits, thumbnails and streams?', 'Yes. Download a seamless video loop (up to 4K with Pro) for your edits, an image for thumbnails, or put the live wallpaper behind your stream as an OBS browser source. They are also in the free After Effects and Premiere Pro plugin.'],
      ['Are these from the game?', 'No. They are Hueloop\'s own animated backgrounds in the sunset-coast look GTA 6 made famous: palms, a huge low sun, pink skies and neon. Hueloop is not affiliated with Rockstar Games.'],
    ],
    lede: 'Backgrounds in the sunset-coast look of GTA 6, for edits, thumbnails and stream scenes about the game (made by Hueloop; not affiliated with Rockstar Games): hot pink and orange skies over the sea, palm silhouettes in front of a huge low sun, pink clouds, a neon skyline in the bay, light trails, pool light through wavy glass and blinds at dusk. All animated and looping, as video, wallpapers or images, in any colors.',
  },
  holiday: {
    h1: 'Holiday backgrounds',
    lede: 'Christmas and New Year backgrounds without the clip art: fairy lights through ribbed glass, velvet flames in pine and mulled wine, champagne bokeh, a dotted bauble, candlelight, sparklers and snow behind glass. A limited holiday drop, free to try until January 6.',
  },
  flame: {
    h1: 'Velvet flame backgrounds',
    lede: 'Soft flames, smoke and liquid light under film grain: grainy blurred gradients that rise, fold and flow, for moody edits, covers and wallpapers.',
  },
  linefield: {
    h1: 'Line field backgrounds',
    lede: 'Fine strokes laid along waves, swirls and flowing fields, lit by a soft light: minimal generative line art with a gentle moiré, in black and white or any colors.',
  },
  cosmic: {
    h1: 'Cosmic glow backgrounds',
    lede: 'Eclipses, solar arcs, nebulae and event horizons glowing in the dark: dramatic backgrounds for launches, music and title screens.',
  },
  space: {
    h1: 'Sun, moon & space backgrounds',
    lede: 'Planets, eclipses, aurora skies and starfields that slowly turn and shimmer. For streams, album art, lock screens and openers.',
  },
  light: {
    h1: 'Light & chrome backgrounds',
    lede: 'Glowing halos, light strands, chrome arcs and beams on dark: the bright, sharp light of a keynote stage.',
  },
  chromatic: {
    h1: 'Chromatic backgrounds',
    lede: 'Prism orbs, spectrum eclipses and light slabs that split into color at the edges, like light through a lens.',
  },
  horizon: {
    h1: 'Horizon gradient backgrounds',
    lede: 'Bands of light across a horizon: sunrise, golden hour, blue hour and neon skylines, glowing and slowly breathing.',
  },
  rings: {
    h1: 'Ring, arc and eclipse backgrounds',
    lede: 'Rings of light, glowing arcs over a dark planet and eclipses: halos, prism rings and the edge of the sun, on black and on soft grounds.',
  },
  aura: {
    h1: 'Aura backgrounds',
    lede: 'Soft halos of color that glow, blur and breathe: the aura gradient look for wellness, music and personal brands.',
  },
  moodboard: {
    h1: 'Moodboard backgrounds',
    lede: 'Satin ribbons, glowing beams, chrome and aura rings: a hand-picked board of the looks people save and share.',
  },
  ambience: {
    h1: 'Ambience backgrounds',
    lede: 'Muted, blurred bands of color that drift on a diagonal: quiet backgrounds that set a mood without asking for attention.',
  },
  black: {
    h1: 'Black backgrounds',
    lede: 'Black and graphite smoke, veils and beams that move slowly in the dark. Elegant behind white type and bright product shots.',
  },
  film: {
    h1: 'Film grain backgrounds',
    lede: 'Grainy, blurred color with the soft texture of film: warm reds, cold blues and slow drifting light.',
  },
  crimson: {
    h1: 'Crimson haze backgrounds',
    lede: 'Grainy red, black and white flows with the glow of an old transmission, some with a CRT screen over them.',
  },
  longexp: {
    h1: 'Long exposure backgrounds',
    lede: 'Light trails, sparkler streaks and motion-blurred color, like a camera left open in the dark.',
  },
  lightgrid: {
    h1: 'Light grid backgrounds',
    lede: 'Glowing grids, blinds, edges and halftone over soft color: clean, technical backgrounds for products and slides.',
  },
  grid: {
    h1: 'Grid & line backgrounds',
    lede: 'Grids, contours, scan lines, crosses and marks over gradients: structured backgrounds for tech, design and data.',
  },
  shadow: {
    h1: 'Shadow backgrounds',
    lede: 'Palm leaves, window blinds and arches casting soft, swaying shadows on warm walls: the sunlit look of a slow afternoon.',
  },
  '3d': {
    h1: '3D shape backgrounds',
    lede: 'Glass plus signs, rings, stars and asterisks floating over color, reflecting and bending the gradient behind them.',
  },
  bubbles: {
    h1: 'Bubble backgrounds',
    lede: 'Soap bubbles, glossy spheres and magnifying glass orbs floating over soft color.',
  },
  thermal: {
    h1: 'Thermal & warp backgrounds',
    lede: 'Heat maps, infrared glow, molten silk and warped haze: color that bends and flows like heat.',
  },
  neon: {
    h1: 'Neon backgrounds',
    lede: 'Bright neon light on dark: glowing reeds, arches, halos and pools in electric violet, pink and blue.',
  },
  dots: {
    h1: 'Dot & bokeh backgrounds',
    lede: 'Bokeh lights, falling snow, stippled planets and dotted horizons over moving gradients.',
  },
  sparkle: {
    h1: 'Sparkle backgrounds',
    lede: 'Starry skies, glitter, stardust and twinkling crystals: backgrounds for celebrations, launches and the holidays.',
  },
  dither: {
    h1: 'Dither dot backgrounds',
    lede: 'Soft light read through a fine screen of square dots, like a print or an old screen: copper ribbons, cream glows, rolling waves, ripples and lit orbs, crisp at any size, with the light drifting and pulsing under the dots.',
  },
  analog: {
    h1: 'Analog texture backgrounds',
    lede: 'Cyanotype blues, scratched film with light leaks, photocopy toner, squeegee smears and dry brush strokes: photographic and print textures that drift, flicker and glow.',
  },
  grunge: {
    h1: 'Grunge texture backgrounds',
    lede: 'Stained paper, concrete, plaster, suede, corduroy and grainy spray textures in soft and deep colors, with the stains drifting slowly over the grain.',
  },
  sheets: {
    h1: 'Paper texture backgrounds',
    lede: 'Crumpled, folded and torn paper in white, kraft, black and pastel, with soft light moving over it.',
  },
  paper: {
    h1: 'Paper cut backgrounds',
    lede: 'Layered paper hills, portals and arches with soft shadows between the layers, gently shifting.',
  },
  folds: {
    h1: 'Flowing fold backgrounds',
    lede: 'Smooth folds and curves of color that roll like fabric: calm, elegant and easy to write over.',
  },
  waves: {
    h1: 'Pastel wave backgrounds',
    lede: 'Layers of pastel silk waves in peach, mint, lavender and baby blue that roll slowly across the frame.',
  },
  petals: {
    h1: 'Floral watercolor backgrounds',
    lede: 'Watercolor peonies, irises, sprigs and blossoms that sway softly: pretty backgrounds for beauty, weddings and spring.',
  },
  'garden-haze': {
    h1: 'Garden haze backgrounds',
    lede: 'Grainy, motion-blurred flowers and light: the dreamy look of a garden photographed through movement.',
  },
  terra: {
    h1: 'Moody botanical backgrounds',
    lede: 'Dark watercolor anemones, ferns, poppies and canopies in ink and earth tones.',
  },
  sea: {
    h1: 'Sea backgrounds',
    lede: 'Soft seascapes with foam lines, glints and haze: calm water that moves slowly at the horizon.',
  },
  ocean: {
    h1: 'Ocean from above backgrounds',
    lede: 'Coasts, atolls, fjords and sandbanks seen from space, with surf that rolls in and out.',
  },
  ink: {
    h1: 'Watercolor ink backgrounds',
    lede: 'Tides of watercolor ink bleeding into paper: deep blues, sea foam and glacier whites.',
  },
  rust: {
    h1: 'Rusted horizon backgrounds',
    lede: 'Vertical bleeds and textured horizon bands in rust, copper, ochre and burgundy.',
  },
  earth: {
    h1: 'Earth tone backgrounds',
    lede: 'Stone, clay, sand, sage and driftwood: soft, natural color for calm brands and slow living.',
  },
  jewel: {
    h1: 'Jewel tone backgrounds',
    lede: 'Rich emerald, sapphire, amethyst, ruby and topaz gradients with a deep, polished glow.',
  },
  sorbet: {
    h1: 'Sorbet pastel backgrounds',
    lede: 'Strawberry milk, peach, pistachio and lavender: sweet pastel gradients that melt into each other.',
  },
  coastal: {
    h1: 'Coastal backgrounds',
    lede: 'Sea glass, lagoon, sandbar and salt air: the soft blues, greens and sand of the coast.',
  },
  cafe: {
    h1: 'Café backgrounds',
    lede: 'Latte, mocha, caramel, chai and matcha: warm, cozy gradients for coffee shops, bakeries and slow mornings.',
  },
  autumn: {
    h1: 'Autumn backgrounds',
    lede: 'Pumpkin, maple, cranberry, chestnut and harvest gold: warm fall gradients that glow.',
  },
  botanical: {
    h1: 'Botanical green backgrounds',
    lede: 'Moss, fern, eucalyptus, olive and pine: deep, calm greens for plant shops, wellness and nature.',
  },
  neutrals: {
    h1: 'Neutral backgrounds',
    lede: 'Ivory, oat, linen, greige and taupe: quiet neutral gradients that let your words and products lead.',
  },
  y2k: {
    h1: 'Y2K chrome backgrounds',
    lede: 'Holographic pearl, liquid silver, cyber pink and aqua holo: shiny, playful Y2K chrome.',
  },
};

/** Questions on every background page ({name} is the background's name; the first answer depends on
 * whether the background is free or Pro, see make-background-pages.mjs). */
export const FAQ = [
  ['Can I change the colors?', 'Yes, every color, and much more: the speed, the grain, the glass, the objects and the size. The Customize panel has the settings that matter most for {name}, and every other setting is one tab away.'],
  ['What sizes can I download?', 'Any size: phone wallpaper (9:16), desktop (16:9), square, Instagram post and story, YouTube, presentation slides, or your own size in pixels.'],
  ['Does the video loop?', 'Yes. Every Hueloop background is made to loop: the last frame leads straight back into the first, so it plays forever with no jump.'],
  ['Can I use it for my business?', 'Yes. What you make in Hueloop is yours to use in your own posts, videos, websites, apps and products.'],
];
