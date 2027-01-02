// Style modes (Sky, Aurora, Flow, Retro, Mist, Watercolor, Silk, Skyline): what each is, its own
// palettes, and applying one.
//
// Sky and Aurora read their colors from the gradient from light to dark: the first color is the
// clouds (or the brightest light), the last the top of the sky (or the night). Flow and Retro place
// each color as a spot you can drag on the canvas; in Retro the first color is the ground and the
// others are soft blobs on it.
//
// Ocean is the sea seen from high above: its colors run from the land through the surf and the
// shallows to the deepest water.
//
// Mist and Skyline run from the light (the sun, and the windows) through the haze at the horizon and
// the top of the sky to the nearest mountains or buildings. Silk runs from its highlights to the
// deepest folds. In Watercolor the first color is the paper and each other color is a wash of
// pigment around its own dot on the canvas.
//
// Relief runs from the dark surface and its body through the warm light and the cool light to the
// brightest highlight.
//
// Dither dots: the first color is the ground (the gaps between dots), then the dots from the shadow
// (the dimmest light) through the middle to the highlight.
//
// Line field: the same order: the ground, then the strokes from the dimmest light to the brightest.
//
// Flower blur: the ground's light and its shade, the stems, the petals' tips and their base, the
// centers.

export const STYLE_MODES = ['sky', 'aurora', 'flow', 'retro', 'mist', 'watercolor', 'silk', 'skyline', 'ocean', 'seascape', 'folds', 'relief', 'paper', 'sheet', 'grunge', 'analog', 'dither', 'linefield', 'blooms', 'flame', 'dune', 'storm', 'afterlight', 'garden'];

export const STYLE_INFO = {
  garden: { label: 'Afterbloom', hint: 'Real flowers through a lens, in nine scenes: a faded photo, petals of glass, a hillside, a garden at dusk, a prism, a spray of orchids, buds in a dark room, crystal, a wet window. The petals are real; their colors, the sky, the light, the bloom, the focus and the movement are all yours. The eight colors are parts: shadow, sky, middle, petals, second petals, light, heart, leaves.' },
  afterlight: { label: 'Afterlight', hint: 'Soft light in space, in eight scenes: a planet\'s lit edge, an eclipse, a swirl of light, folded ridges, two curves that touch, a river of light under a star, clouds with a spectrum along their tops, or a warm veil. Each has a white-hot line, a wide soft body on one side and a warm fringe on the other, with stars and dust round it. Colors, in order: space, haze, body, glow, core, warm, ember, accent.' },
  storm: { label: 'Storm', hint: 'Weather: heavy thunderclouds that roll and breathe, filling the picture or as a dark deck over a horizon with a band of pale light under it. Lightning lights the clouds from inside, strikes down as a forked bolt or crawls across the sky; each strike is a new bolt that grows, flickers and forks. Add slanted rain, rain shafts or a twister on the horizon, a moon behind the clouds, or wind the clouds into a swirl round an eye. Colors run from the darkest cloud to the lightning; the light on the horizon is the fifth color.' },
  dune: { label: 'Dune', hint: 'Desert sand under wind, in four scenes: long swells of sand with fine wind lines, a dune against the sky (with a sharp winding spine, or a valley between two dunes), dunes one behind another in mist (with lit and shaded faces), or wind ripples close up. Sand can fly in the wind and a sun can stand behind the dunes. Colors run from the deepest shadow to the lightest sand; with a sky, the last third of the colors is the sky.' },
  flame: { label: 'Soft flame', hint: 'One soft shape of light (a plume, liquid ribbons, a wave, a bloom or a row of tongues) melted into smoke by a slow flowing warp. Made for heavy film grain. The first color is the ground, the last the core, with the halo and the body between.' },
  sky: { label: 'Sky', hint: 'Soft clouds drifting over a sky that gets lighter toward the horizon. Colors run from the clouds to the top of the sky.' },
  aurora: { label: 'Aurora', hint: 'Curtains of light rising from a folding band over a starry night. Colors run from the brightest light to the night.' },
  flow: { label: 'Flow', hint: 'A soft fluid blend. Each color is a spot: drag the dots on the canvas to place them.' },
  retro: { label: 'Retro', hint: 'Soft, grainy blobs of color on a ground, like a 70s poster. The first color is the ground; drag the dots to move the blobs.' },
  mist: { label: 'Mist', hint: 'Mountain ranges one behind another, fading into haze under a low sun. Colors run from the sun and the haze to the nearest range.' },
  watercolor: { label: 'Watercolor', hint: 'Washes of paint on paper. The first color is the paper; every other color is a wash around its dot: drag the dots to move the paint.' },
  silk: { label: 'Silk', hint: 'Fabric draped in soft folds with a sheen. Colors run from the highlights to the deepest folds.' },
  skyline: { label: 'Skyline', hint: 'A city against the sky with lit windows and a reflection in the water. Colors run from the sun and windows through the sky to the nearest buildings.' },
  paper: { label: 'Paper', hint: 'Sheets of cut paper stacked one in front of another, each casting a soft shadow on the ones behind it. Colors run from the back sheet to the front one.' },
  sheet: { label: 'Paper sheet', hint: 'One sheet of paper lit from the side: crumpled, folded or torn into strips, on smooth, watercolor, kraft, handmade or laid paper. Colors run across the sheet, or from the bottom strip to the top one when torn.' },
  grunge: { label: 'Grunge', hint: 'A worn, stained surface like scanned paper, concrete or plaster: soft clouds of tone, washes, sponged specks, brushed plaster, ribs, a sprayed fade or bands of light in grain, with specks, scratches and burnt edges. Colors run from the lightest tone to the darkest.' },
  analog: { label: 'Analog', hint: 'Photographic and print textures: a cyanotype blooming deep blue over paper, scratched film with dust, a torn edge and light leaking in, smeared photocopy toner, paint dragged with a squeegee, or one dry brush stroke. Colors run from the lightest (paper, light) to the darkest (ink, shadow).' },
  dither: { label: 'Dither dots', hint: 'A soft light read through a fine screen of square dots (ordered dithering): dense where the light is bright, a checker in the middle, a sprinkle where it fades. The first color is the ground, then the dots from the dimmest light to the brightest.' },
  blooms: { label: 'Flower blur', hint: 'Flowers through a soft, moving lens: layered petals round a warm center, curved stems and soft bokeh on a pale ground, smeared by Distort\'s blur and motion blur like a photo taken while the camera moved. Colors: the ground\'s light and its shade, the stems, the petals\' tips and their base, the centers.' },
  linefield: { label: 'Line field', hint: 'A screen of short strokes, one per cell of a fine grid, laid along a flowing field (waves, a swirl, a noise flow or a burst from a point) and lit by a soft light, so the strokes draw its shape and the grid under curved strokes shimmers in a soft moiré. The first color is the ground, then the strokes from the dimmest light to the brightest.' },
  folds: { label: 'Folds', hint: 'Smooth sheets curving over one another with a crisp edge, light rolling along it, a soft shadow beneath and a thin bright filament. Colors run from the darkest shade to the brightest light.' },
  relief: { label: 'Relief', hint: 'A dark surface sculpted into raised or carved shapes, or liquid metal, lit by two low lights so only its curves catch the light. Colors: the surface, its body, the warm light, the cool light and the highlight.' },
  seascape: { label: 'Seascape', hint: 'A misty sea painted in watercolor: a soft horizon in haze, thin lines of foam and glints on the waves, or the sea seen from above. Colors run from the sky and the light on the waves to the nearest, deepest water.' },
  ocean: { label: 'Ocean', hint: 'The sea seen from high above: a coast, islands or an atoll, with surf on the shore, waves rolling in and clouds drifting over. Colors run from the land through the surf and the shallows to the deepest water.' },
};

const P = (name, colors) => ({ name, colors });

export const STYLE_PALETTES = {
  sky: [
    P('Blue sky', ['#ffffff', '#e6f2ff', '#b3d9ff', '#80b3ff', '#3d7ce0']),
    P('Rose dusk', ['#fff4ef', '#ffd6c9', '#f7a8a8', '#b07fb3', '#4a4a8c']),
    P('Golden hour', ['#fffaf0', '#ffe6b3', '#ffc27a', '#f28c5c', '#6b5b95']),
    P('Night sky', ['#c8d3f0', '#7d8fc4', '#3d4f8f', '#1c2656', '#0a0f2c']),
    P('Storm', ['#e8ebef', '#b9c2cc', '#7f8c99', '#4c5866', '#262e38']),
    P('Cherry blossom', ['#ffffff', '#ffe9f2', '#ffc7dd', '#f59ec0', '#b98ad6']),
    P('Mint', ['#ffffff', '#e3fbf4', '#aef0dc', '#6fd6c0', '#2f9ca3']),
    P('Coral', ['#fff8f2', '#ffdcc8', '#ffb59c', '#f2837a', '#8c5a8f']),
    P('Grape', ['#f6ecff', '#d9c2f0', '#a98bd6', '#6e5aa8', '#2e2660']),
    P('Deep sea', ['#e8fbff', '#9fe3f2', '#4fb4d6', '#1f6fa8', '#0b2e5c']),
    P('Ink', ['#f2f2f2', '#c4c7cc', '#8a9099', '#4d535c', '#1a1d22']),
    P('Crimson', ['#fff0e8', '#ffc2a8', '#f2785c', '#b83a4a', '#4a1830']),
  ],
  aurora: [
    P('Northern lights', ['#eafff4', '#4be8a0', '#2e6e80', '#16224d', '#0a1030']),
    P('Violet veil', ['#f6ecff', '#c79bff', '#7a4fd6', '#2a1f5c', '#0c0a24']),
    P('Polar dawn', ['#fff4ea', '#ffb3c7', '#8fd6e8', '#27466e', '#0b1428']),
    P('Pink curtain', ['#fff0f6', '#ff7ab8', '#b0408f', '#2c1540', '#0d0716']),
    P('Emerald', ['#f0fff4', '#7dffa8', '#1fbf7a', '#0c3f3a', '#04131a']),
    P('Glacier', ['#f2fdff', '#9ff0ff', '#3fb8d6', '#123f66', '#050f24']),
    P('Solar storm', ['#fff6e0', '#ffd166', '#ff6b6b', '#3d1f5c', '#0d061c']),
    P('Ghost', ['#ffffff', '#d6e0e6', '#8a9aa8', '#2a323d', '#0b0e12']),
  ],
  flow: [
    P('Moonstone', ['#eaf4fc', '#1e50a2', '#f09199', '#895b8a']),
    P('Opal', ['#fdf6ff', '#bfe9f2', '#f6c3e0', '#c9b6f2']),
    P('Lagoon', ['#e9fbf7', '#12a7b8', '#0d4c7a', '#7fe0d0']),
    P('Emerald', ['#f0fff6', '#1f9e6e', '#0b4d3c', '#8fe3b5']),
    P('Solar flare', ['#fff3d6', '#ff8a3d', '#e8455c', '#7a1e44']),
    P('Orchid', ['#fbf0ff', '#b36bd6', '#6a2c91', '#f2a6d8']),
    P('Peach glow', ['#fff5ec', '#ffb38a', '#f07c7c', '#ffd7b3']),
    P('Electric tide', ['#e6f3ff', '#2f6bff', '#00d1ff', '#1a1360']),
    P('Sunset', ['#ffe9c7', '#ff9b54', '#e0476f', '#512b58']),
    P('Mint ice', ['#f3fffb', '#a6f0dc', '#5cc6d6', '#dff7ff']),
    P('Midnight bloom', ['#1a1433', '#5d2e8c', '#e0508f', '#0b0a1f']),
    P('Rose gold', ['#fff2ec', '#e8b4a0', '#b86b77', '#f7d9c4']),
  ],
  retro: [
    P('Sunset pop', ['#fff1cf', '#f09199', '#ee7800', '#824880']),
    P('Vaporwave', ['#fdeaff', '#ff71ce', '#01cdfe', '#b967ff']),
    P('Seventies', ['#f6e7c8', '#e2a33a', '#c4532b', '#6b3e26']),
    P('Miami', ['#fff4ec', '#ff6f91', '#00c2c7', '#ffc75f']),
    P('Cosmic', ['#1b1034', '#ff5e9a', '#7b61ff', '#ffb26b']),
    P('Peach', ['#fff4ea', '#ffc4a3', '#ff8f7a', '#f7d6a0']),
    P('Harvest', ['#f4efd9', '#a3a95f', '#6b7045', '#e0b36a']),
    P('Bubblegum', ['#fff0f7', '#ff9ccd', '#a6e3ff', '#ffe066']),
  ],
  mist: [
    P('Blue ridge', ['#fffaf0', '#e3ebf2', '#b7cadd', '#7890a8', '#2c3f55']),
    P('Dawn', ['#fff1dc', '#fbd9c6', '#e0aab4', '#8f6f98', '#3a3558']),
    P('Pine', ['#fbfbf2', '#dde6da', '#b3cbbe', '#5f8577', '#1f3a33']),
    P('Desert', ['#fff4df', '#f8dcb8', '#efbe92', '#b06c52', '#4d2b2b']),
    P('Ink wash', ['#fbfaf6', '#e6e3dc', '#c9c6bf', '#6e6b67', '#1e1e1f']),
    P('Lavender', ['#fff8f0', '#ece2f6', '#c9b8e6', '#7f6cae', '#342c5c']),
    P('Sunset', ['#fff3c9', '#ffd29e', '#f4a07e', '#9c5270', '#3b2445']),
    P('Moonlight', ['#f7f3de', '#8ea2c8', '#4f6594', '#26355f', '#0c1430']),
    P('Autumn', ['#fff6e3', '#f6dcb4', '#e7b27e', '#955035', '#3d2016']),
    P('Glacier', ['#ffffff', '#e4f3f8', '#b4d8e6', '#5f93b0', '#1f4a63']),
  ],
  watercolor: [
    P('Garden', ['#fbf7ef', '#f2a7b5', '#8cc7a1', '#7fa8de']),
    P('Sea glass', ['#f8f8f2', '#9fd8d0', '#6aa9cf', '#c9e3a8']),
    P('Peony', ['#fdf8f3', '#f4a6b8', '#e8718d', '#f7d08a']),
    P('Indigo', ['#f9f7f1', '#8aa4d6', '#4460ad', '#b8c9e8']),
    P('Autumn', ['#fbf6ea', '#eaa65f', '#c85a3e', '#9a9447']),
    P('Lavender', ['#fbf8f4', '#bca6e2', '#8b76cb', '#e7b7d8']),
    P('Citrus', ['#fdfaf0', '#ffd45c', '#ff9a4d', '#9ccf6a']),
    P('Earth', ['#f7f1e3', '#caa47b', '#8c6b4e', '#7c9a7b']),
    P('Sunset', ['#fdf6ee', '#ffb38a', '#f07190', '#8a70d2']),
    P('Ink & rose', ['#fbf8f4', '#4a5878', '#e59aa8', '#c9d3e6']),
  ],
  silk: [
    P('Champagne', ['#fffaf2', '#f1dfc4', '#cfae86', '#8a6a4a', '#2e2116']),
    P('Midnight', ['#e9eefc', '#8fa2d6', '#3f4f94', '#1a2250', '#070b1f']),
    P('Rose', ['#fff3f5', '#f6c1cc', '#d97a92', '#8c3552', '#30101d']),
    P('Emerald', ['#effff7', '#9fe0c0', '#2f9c73', '#0f4a38', '#041a14']),
    P('Pearl', ['#ffffff', '#eceef2', '#c4c8d0', '#80858f', '#34373d']),
    P('Crimson', ['#fff1ec', '#ff9a8a', '#d0303f', '#6b0f22', '#23050c']),
    P('Gold', ['#fffbe8', '#ffe39a', '#d9a53c', '#7a5212', '#281a05']),
    P('Onyx', ['#f4f4f4', '#9a9a9a', '#3d3d3d', '#161616', '#050505']),
    P('Lilac', ['#fbf6ff', '#dccaf2', '#a488d0', '#5a4285', '#1f1633']),
    P('Teal', ['#ecfdff', '#9fe0e8', '#2f97a8', '#0f4650', '#04171b']),
  ],
  skyline: [
    P('Dusk', ['#ffe3a3', '#ffa27c', '#9a6fb0', '#4a3a6e', '#1a1430']),
    P('Night city', ['#ffd98a', '#4a5a96', '#1c2750', '#141b3a', '#070a18']),
    P('Morning', ['#fffaf0', '#fde7cb', '#a9c8e8', '#7d90a8', '#3a4658']),
    P('Neon', ['#ffe3f5', '#ff5fa8', '#4a1f7a', '#2a1648', '#0d0618']),
    P('Golden', ['#fff3c4', '#ffc86b', '#e58c6c', '#7a4a5a', '#2b1a26']),
    P('Fog', ['#ffffff', '#e8eaed', '#c7cdd4', '#8a939d', '#3f4650']),
    P('Rain', ['#f4e6c4', '#95abc0', '#56697d', '#2f3d4c', '#141c24']),
    P('Mint dawn', ['#fffdf2', '#d9f5ea', '#94d2ca', '#4f7f8a', '#1f3640']),
  ],
  folds: [
    P('Slate & sage', ['#1b252b', '#22323a', '#3a5d64', '#7f9f9b', '#c9d0c2', '#e9e7da']),
    P('Midnight', ['#11151f', '#1a2233', '#34466a', '#7286ad', '#bcc6dc', '#eef0f6']),
    P('Plum', ['#1d1419', '#2c1d26', '#5a3a4c', '#9a6f86', '#d6b9c4', '#f3e6ea']),
    P('Forest', ['#141c16', '#1d2a21', '#3a5644', '#7a9682', '#c8d3bf', '#eeeedf']),
    P('Mocha', ['#1e1714', '#2c221d', '#5a4538', '#9b8170', '#d6c6b4', '#f3ece2']),
    P('Graphite', ['#141414', '#1e1e20', '#3b3c40', '#7c7d82', '#c4c4c6', '#f0efec']),
    P('Rose gold', ['#1f1416', '#2e1c20', '#6a3b45', '#b07a84', '#e6c3c4', '#f7ebe8']),
    P('Ocean', ['#0c1820', '#13263a', '#1f4d6e', '#4f8fb4', '#a8d0e2', '#eef8fb']),
  ],
  paper: [
    P('Peach', ['#f6e7d8', '#f2c9b0', '#e9a487', '#d77c63', '#b5554a', '#7e3438']),
    P('Ocean', ['#e8eef4', '#c3d4e6', '#93b4d6', '#6890c0', '#4469a3', '#284480']),
    P('Sage', ['#eef0e6', '#d3dcc4', '#aebf9c', '#86a07a', '#5e7d5a', '#3b5641']),
    P('Teal', ['#0f2a3a', '#1d4a5e', '#2f7486', '#4fa3a5', '#8fcfbf', '#e3f2e4']),
    P('Plum', ['#2a0f2e', '#4a1d4f', '#7a3270', '#b0508a', '#e08aa8', '#f8d2d6']),
    P('Sand', ['#fbf3e6', '#f3d9b8', '#e8b98d', '#d5946a', '#b5704f', '#874b37']),
    P('Sunset', ['#fbe7c2', '#f7b98a', '#ee8a7a', '#c96584', '#874f86', '#3f3368']),
    P('White', ['#f4f3ef', '#f1f0ec', '#efeee9', '#ecebe6', '#e9e8e2', '#e6e5df']),
  ],
  sheet: [
    P('White', ['#f3f1ec', '#ecebe5']),
    P('Kraft', ['#c49a6c', '#a87c50']),
    P('Cream', ['#f4ead6', '#e8d9bb']),
    P('Blush', ['#f3d9d3', '#e7bfb7']),
    P('Sage', ['#dfe5d4', '#c3cfb3']),
    P('Sky', ['#dce8f2', '#bccfe2']),
    P('Charcoal', ['#3a3a3d', '#2a2a2d']),
    P('Torn pastels', ['#f6efe4', '#f4c7b8', '#bcd6cf', '#9fb5d9']),
  ],
  grunge: [
    P('Powder blue', ['#e3eff3', '#bcd8e2', '#94bccb', '#6f9fb2']),
    P('Moss', ['#b9c79a', '#8ea06b', '#6b7f4b', '#46562f']),
    P('Maroon', ['#c98a99', '#a85f72', '#8a4458', '#5e2a3a']),
    P('Sage', ['#eef2ea', '#d6e0d1', '#b6c8b0', '#93a98c']),
    P('Kraft', ['#e2c8a0', '#c8a271', '#a57c4c', '#6e4f2d']),
    P('Concrete', ['#d9d8d4', '#b8b6b1', '#8f8d88', '#5c5a56']),
    P('Charcoal', ['#5a5a5c', '#3a3a3d', '#232325', '#111113']),
    P('Cobalt glow', ['#d6ecff', '#5aa8e6', '#1d5fae', '#0b2c62', '#040e24']),
    P('Rust', ['#e9b48a', '#c4733f', '#93461f', '#5a2510']),
    P('Lavender', ['#ece6f4', '#cfc3e3', '#a999cc', '#7c6aa8']),
  ],
  analog: [
    P('Cyanotype', ['#f1ead6', '#c9cfd0', '#4f6f9a', '#1d3570', '#12224d']),
    P('Rose print', ['#f6ece6', '#e7c7c3', '#b9707a', '#7a2f45', '#4d1a2c']),
    P('Sepia', ['#f3e6cf', '#d9bb8e', '#9a6b3f', '#5a3a20', '#2e1d10']),
    P('Teal film', ['#f6e2c4', '#ff8a3d', '#2f8f9a', '#0f2c33', '#05090b']),
    P('Amber leak', ['#fff1d6', '#ff9f45', '#b8401f', '#2a0f0a', '#080303']),
    P('Photocopy', ['#f7f7f5', '#c9ccd2', '#5a6070', '#1b1e26', '#08090c']),
    P('Blue scan', ['#e6f7f7', '#8fc6cc', '#2f5d78', '#14284a', '#0a1430']),
    P('Red smear', ['#e0623a', '#b7281c', '#7c1410', '#2c0a08', '#0b0505']),
    P('Magenta', ['#f0609e', '#d6307a', '#4a2b5e', '#241f3d']),
    P('Gold', ['#f3d58a', '#d9a441', '#3a2a1c', '#14100c']),
  ],
  dither: [
    P('Copper', ['#050403', '#3a271c', '#9c6b4e', '#dfc1aa']),
    P('Cream', ['#f2e8df', '#e9dacb', '#d2b59c', '#b98c6c']),
    P('Sage', ['#060806', '#26321f', '#6f8a5c', '#cfe0bf']),
    P('Ink blue', ['#04060c', '#16223f', '#3f63a8', '#b9cdf5']),
    P('Ember', ['#070302', '#3d150a', '#c4502a', '#ffc49a']),
    P('Lilac', ['#08060c', '#2b2140', '#8a6cc2', '#e7dbff']),
    P('Mono', ['#050505', '#2a2a2a', '#8c8c8c', '#f2f2f2']),
    P('Paper', ['#f4f1ea', '#e4ddd0', '#a99f8f', '#3b3631']),
    P('Rose', ['#fbefee', '#f1d6d4', '#d79b9b', '#9c4f5a']),
    P('Mint', ['#03100d', '#0f3a31', '#2fa08a', '#bff5e6']),
  ],
  blooms: [
    P('Cosmos', ['#dfe6ea', '#aebdc6', '#4a7a3a', '#fff4ee', '#e0577e', '#f2a23a']),
    P('Peach', ['#f6eee6', '#e6d2c2', '#6a8a48', '#fff1e2', '#f08a5c', '#f6c04a']),
    P('Red', ['#efdcdc', '#cfa6aa', '#3e6a34', '#f6868e', '#b81424', '#f6b44a']),
    P('Lilac', ['#e6e4ee', '#bcb8cc', '#5a7a5a', '#f6f0ff', '#a07ad8', '#f0d060']),
    P('Daisy', ['#dfe8d8', '#a8bc9a', '#3e6a2e', '#ffffff', '#f2efe4', '#f4c020']),
    P('Night', ['#2a1630', '#140a1a', '#2e4a2a', '#ffc6e6', '#d22a8a', '#ffb84a']),
    P('Gold', ['#eef0d6', '#c6cc96', '#4e7230', '#fff6c8', '#f2a21c', '#c45a10']),
    P('Blue', ['#e8ecf2', '#b8c4d6', '#4a6a4a', '#f2f6ff', '#5a7ad8', '#f0e06a']),
  ],
  garden: [
    P('Dusk', ['#192226', '#88bfea', '#37727f', '#e6c8e2', '#f07f68', '#ffe0b0', '#f59430', '#4c5c46']),
    P('Prism', ['#08222e', '#86d6de', '#2a3270', '#f2ac98', '#cc96b8', '#fff2d4', '#f6a81e', '#74701e']),
    P('Blue hour', ['#060e1e', '#6cc4d8', '#163468', '#1f4ad0', '#8f8cf0', '#ffe0a0', '#ff6420', '#c01a2c']),
    P('Old film', ['#020206', '#0a34a8', '#a89ad0', '#e4def4', '#e6a0b4', '#e8642c', '#f6ae38', '#c89a6a']),
    P('Mint and lilac', ['#1c1a2e', '#c9f0e2', '#5f7fa0', '#d9c2ff', '#8fb8ff', '#f4ffe8', '#b48cff', '#3f5a58']),
    P('Peach morning', ['#4a2c34', '#ffe3cf', '#d99a8c', '#fff0e6', '#ff9a86', '#fff6df', '#ffb25c', '#7a7350']),
    P('Rose', ['#1a0e18', '#f6c6d8', '#7a3a5c', '#f07aa8', '#ffc0d4', '#fff0e4', '#ffa060', '#5a7a58']),
    P('White garden', ['#0f1612', '#c8d6d2', '#5a6f68', '#f6f4ee', '#dfe6e0', '#fffaf0', '#e8c65a', '#5f7f52']),
    P('Dark room', ['#090b10', '#26282c', '#433d37', '#d2c0b8', '#8f9060', '#f2ecda', '#b8c07c', '#56702c']),
    P('Ice', ['#173a4a', '#9fd0e2', '#4787a2', '#eaf8fc', '#7fb6ca', '#ffffff', '#ff9450', '#3ec4f6']),
  ],
  afterlight: [
    P('Blue hour', ['#15151f', '#2a3270', '#4a74d8', '#a6c0f2', '#f6eef0', '#f6b27e', '#de5a44', '#5f9a8c']),
    P('Cobalt', ['#010104', '#0d1a96', '#0a62fa', '#98a4fa', '#e6f8ff', '#ffc4c8', '#e02050', '#7fe0ff']),
    P('Iris', ['#171626', '#3a3fa0', '#4a68cc', '#a5a0e4', '#f9e4f0', '#f97c40', '#de4c70', '#74a060']),
    P('Rose', ['#150910', '#4a1838', '#d8488c', '#f6aecb', '#fff3ec', '#ffcb9a', '#ff7a58', '#b8a0f0']),
    P('Peach', ['#1d1420', '#5a3560', '#c87aa0', '#f6c3c0', '#fff6e8', '#ffb27a', '#f2667a', '#a6c8a0']),
    P('Mint', ['#071211', '#0e3134', '#2f9a94', '#a3e6d4', '#fbfff2', '#ffd9b0', '#f08a5a', '#7fb0e8']),
    P('Borealis', ['#071018', '#0c2a38', '#1f9a86', '#93f0ce', '#f2fff6', '#d2f08a', '#4a62b8', '#b48cf0']),
    P('Amber', ['#1c1013', '#5a3038', '#d8806c', '#f4c6a8', '#fff2dc', '#ffb64f', '#e0503a', '#c88aa8']),
    P('Ember', ['#171826', '#2c2436', '#38284a', '#6a2a3c', '#f6b25a', '#e88c34', '#dc4026', '#263244']),
    P('Pearl', ['#0c0d12', '#1c2030', '#7f8fb4', '#c9cfe4', '#ffffff', '#ffe2cf', '#f2b6c0', '#bfe6ea']),
  ],
  storm: [
    P('Night', ['#02040a', '#0a1322', '#1a2a40', '#3b536e', '#8fa6bd', '#e8f0ff']),
    P('Violet', ['#03030a', '#0d0c22', '#231c44', '#4a3f7a', '#a493d6', '#f4eeff']),
    P('Steel', ['#05080c', '#131b24', '#2a3644', '#566676', '#a9b6c0', '#f2f6fa']),
    P('Supercell', ['#020605', '#08160f', '#16301f', '#3a5c3c', '#9db48a', '#f1f7dc']),
    P('Silver', ['#030304', '#0e0f12', '#1f2126', '#44474f', '#a3a7b0', '#f6f7fa']),
    P('Gold', ['#030202', '#0e0a06', '#22170b', '#5a3d14', '#d9a441', '#fff3cf']),
    P('Sunset', ['#05030a', '#150c22', '#3a1840', '#a13a52', '#f08a4b', '#ffe9c2']),
    P('Ice', ['#01060a', '#051820', '#0c3440', '#1f6f7c', '#7fd6d8', '#effdfb']),
    P('Crimson', ['#050202', '#160607', '#3a0b0e', '#8a1a1a', '#f0603a', '#ffe6d0']),
    P('Dust', ['#050403', '#14100b', '#2c2418', '#5e4f36', '#b9a47c', '#f6ecd4']),
  ],
  dune: [
    P('Sahara', ['#3a1708', '#7a3a12', '#b86a24', '#d99a52', '#ecc890', '#f6ead2']),
    P('Ember', ['#100c0b', '#3d2a23', '#935110', '#c98a4a', '#f0e1ce', '#f7efe2']),
    P('Rust', ['#240604', '#6a1608', '#b83a12', '#e0703a', '#f2a468', '#f9d2a8']),
    P('Dusk', ['#1c0f1a', '#3a1f2c', '#6e3438', '#b8684e', '#e89a74', '#f4b890']),
    P('Bone', ['#3a3028', '#6a5a4a', '#9a8a74', '#c4b49c', '#e2d6c2', '#f4eee2']),
    P('Arrakis', ['#1a1206', '#4a3410', '#8a6a1c', '#c4a03a', '#e6cc78', '#f6ecc0']),
    P('Night', ['#04060c', '#0e1626', '#243450', '#56688a', '#a4b0c4', '#e4e8f0']),
  ],
  flame: [
    P('Orchid', ['#05031a', '#1c1456', '#6c3a9c', '#c45aa2', '#f08cb2', '#f9c4cc']),
    P('Ember', ['#060607', '#7a1612', '#e23c1a', '#f28a4c', '#ffd9a0']),
    P('Tidal', ['#0b1a32', '#165068', '#5a9aa2', '#b9cdb9', '#eedfb2']),
    P('Moon', ['#12161c', '#34424f', '#8fb0cc', '#e9e2bc', '#f7e7a2']),
    P('Emerald', ['#020605', '#06302a', '#0e8a64', '#5adca0', '#f6fbdc']),
    P('Gilded', ['#070504', '#3a2208', '#a86a14', '#f0bc4a', '#fdf0c0']),
    P('Rose', ['#1c0a1c', '#5a1c44', '#d0527a', '#f6a48c', '#fde6c4']),
    P('Cobalt', ['#04040e', '#0a0e3a', '#1430a0', '#2a6ae0', '#e4ecf4']),
    P('Opal', ['#030304', '#141e4a', '#5a9ad8', '#c48ad2', '#f6b496']),
    P('Rust', ['#a9d2e2', '#f3f3f1', '#d8a294', '#a2432f', '#7c2618']),
  ],
  linefield: [
    P('Mono', ['#000000', '#1c1c1c', '#8a8a8a', '#ffffff']),
    P('Silver', ['#050608', '#22262e', '#9aa2b0', '#eef2f8']),
    P('Copper', ['#060403', '#3a2116', '#b8724a', '#ffd9bc']),
    P('Ice', ['#03060c', '#10223c', '#4a8ad0', '#d8ecff']),
    P('Acid', ['#040604', '#1a2a10', '#7ad040', '#eaffc8']),
    P('Rose', ['#0a0507', '#3a1626', '#d0607e', '#ffd8e2']),
    P('Violet', ['#06040c', '#24164a', '#8a62e8', '#eadcff']),
    P('Paper', ['#f2efe8', '#dcd6ca', '#8a8274', '#1e1b17']),
    P('Ember', ['#070302', '#3d120a', '#e0602a', '#ffe0b0']),
    P('Teal', ['#020807', '#0c3230', '#2ab0a0', '#c8fff4']),
  ],
  relief: [
    P('Navy & copper', ['#04060b', '#1c2740', '#b0643a', '#8fb4f0', '#f4f8ff']),
    P('Graphite', ['#070708', '#2a2b30', '#6c6e75', '#c9ccd3', '#ffffff']),
    P('Neon', ['#010103', '#0b0f1a', '#ffb02a', '#1f6bff', '#fff6d0']),
    P('Bronze', ['#080504', '#2c1b11', '#c46c34', '#efc193', '#fff4e6']),
    P('Titanium', ['#08080a', '#2c2c30', '#a88a6a', '#d5d8de', '#ffffff']),
    P('Glow', ['#030208', '#160f2a', '#ff7a3c', '#9b6bff', '#fff1f6']),
    P('Gold', ['#060403', '#2a1d0c', '#b8741e', '#ffd27a', '#fff8e4']),
    P('Ice', ['#03070a', '#132430', '#4f8fa8', '#bfe8ff', '#ffffff']),
  ],
  seascape: [
    P('Sea mist', ['#f2f4f2', '#e3eae8', '#c4d4d3', '#a3bcbd', '#7f9ea2']),
    P('Teal tide', ['#eef3f2', '#d3e3e2', '#9fc2c4', '#5e9599', '#2f6a70']),
    P('Pearl', ['#f6f4f1', '#ebe7e6', '#d6dad9', '#bcc7c8', '#97a8ab']),
    P('Dawn sea', ['#fbf3ee', '#efe2e2', '#cfd9dc', '#a7bfc6', '#7d9cab']),
    P('Storm', ['#e9ecec', '#cfd6d7', '#9fadb1', '#6d8086', '#3e5258']),
    P('Lagoon', ['#f1f7f5', '#d5ebe6', '#a3d1cb', '#62aaa6', '#2b7a7c']),
    P('Sand & sea', ['#f7f2ea', '#ece4d6', '#cfd8d3', '#9fbcbc', '#6c9497']),
    P('Night swim', ['#c9d3d6', '#8fa3a9', '#5b7379', '#33494f', '#18272b']),
  ],
  ocean: [
    P('Tropic', ['#efe2c4', '#ffffff', '#62d8cf', '#1b8db4', '#0a2c57']),
    P('Teal coast', ['#eef1ef', '#ffffff', '#8bb7c2', '#3c7083', '#14303d']),
    P('North Sea', ['#3d4a40', '#f3f6f7', '#7ea7b0', '#2d5d70', '#0e2331']),
    P('Arctic', ['#f3f7fa', '#ffffff', '#a2cddb', '#3b6e8b', '#0e283d']),
    P('Volcanic', ['#2b2624', '#f2f2ee', '#52b3b9', '#16607a', '#061f2d']),
    P('Lagoon', ['#ebdfc3', '#ffffff', '#7fe9dc', '#20a6c1', '#09396a']),
    P('Desert coast', ['#d6a26c', '#fff6ea', '#6fd1c8', '#1c7e99', '#0b2e48']),
    P('Night pass', ['#1a212e', '#c8d6e8', '#2e4a6b', '#142944', '#050c19']),
  ],
};

/** Where a style's color spots sit when a palette brings a new number of colors. */
const SPOTS = {
  flow: [[0.85, 0.88], [0.62, 0.28], [0.18, 0.55], [0.9, 0.1], [0.35, 0.9], [0.1, 0.12], [0.5, 0.5], [0.7, 0.62]],
  retro: [[0.5, 0.5], [0.84, 0.3], [0.8, 0.9], [0.12, 0.14], [0.3, 0.82], [0.55, 0.12], [0.1, 0.55], [0.95, 0.6]],
  watercolor: [[0.5, 0.5], [0.3, 0.38], [0.66, 0.6], [0.52, 0.28], [0.2, 0.72], [0.8, 0.3], [0.44, 0.78], [0.86, 0.8]],
};

/** A gradient from a style palette, keeping the spots where they were when the count matches. */
export function styleStops(mode, colors, current = []) {
  const n = colors.length;
  const spots = SPOTS[mode] || SPOTS.flow;
  return colors.map((color, i) => {
    const keep = current.length === n ? current[i] : null;
    const [x, y] = keep ? [keep.x, keep.y] : spots[i % spots.length];
    return { pos: n > 1 ? +(i / (n - 1)).toFixed(4) : 0, color, x, y };
  });
}

/** Switch the design to a style mode with one of its palettes (mutates). */
export function applyStylePalette(state, mode, palette) {
  state.shape.mode = mode;
  state.gradient.stops = styleStops(mode, palette.colors, state.gradient.stops);
  state.palette = '';
  state.variation = '';
}

// ---- Surprise within a style: another of its palettes and new settings, kept within ranges that
// always look good, and a new seed (a different sky, range of mountains or city).
const pickOf = (rand, arr) => arr[Math.floor(rand() * arr.length)];
const SURPRISE = {
  sky: (r, k, pick) => ({ ...k, scale: r(0.25, 0.75), warp: r(0.2, 0.9), wind: r(0.2, 0.7), cover: r(0.3, 0.75), horizon: r(0.3, 0.7), softness: r(0.3, 0.7), direction: pick(['right', 'right', 'left', 'up']) }),
  aurora: (r, k) => ({ ...k, scale: r(0.3, 0.7), fold: r(0.3, 1), drift: r(0.2, 0.6), height: r(0.3, 0.8), stars: r(0.3, 0.9), position: r(0.35, 0.65) }),
  flow: (r, k) => ({ ...k, scale: r(0.3, 0.7), distortion: r(0.3, 1), swirl: r(-0.4, 0.4) }),
  retro: (r, k) => ({ ...k, size: r(0.4, 0.7), softness: r(0.4, 0.8) }),
  mist: (r, k, pick, rand) => ({ ...k, ranges: Math.round(r(3, 7)), horizon: r(0.3, 0.55), peaks: r(0.4, 0.8), sharpness: r(0.1, 0.8), haze: r(0.4, 0.85), sun: rand() < 0.25 ? 0 : r(0.3, 0.7), sunX: r(0.15, 0.85) }),
  watercolor: (r, k, pick) => ({ ...k, wash: pick(['wet', 'wet', 'pools', 'glaze']), size: r(0.25, 0.5), wetness: r(0.3, 0.7), pigment: r(0.65, 1), edges: r(0.3, 1), blooms: r(0, 0.7), granulation: r(0.2, 0.6) }),
  silk: (r, k) => ({ ...k, folds: r(0.15, 0.6), depth: r(0.4, 0.8), drape: r(0.2, 0.7), angle: Math.round(r(-60, 60)), gather: r(0, 0.6), closeup: r(0, 0.4), light: Math.round(r(-120, 60)), lustre: r(0.3, 0.9), highlights: r(0.4, 0.9) }),
  folds: (r, k, pick) => ({ ...k, sheets: pick([1, 2, 2, 3]), bend: r(0.3, 1), wave: r(0.1, 0.7), angle: Math.round(r(-80, 80)), softness: r(0.3, 0.7), rim: r(0, 0.8), shadow: r(0.4, 0.8), sheen: r(0.7, 1), depth: r(0.5, 0.85), spacing: r(0.2, 0.6), offset: r(-0.15, 0.15) }),
  paper: (r, k, pick) => ({ ...k, layout: pick(['waves', 'waves', 'rings', 'arches']), sheets: pick([5, 6, 7, 8]), wave: r(0.3, 0.9), detail: r(0.15, 0.5), angle: Math.round(r(-15, 15)), shadow: r(0.5, 0.85), softness: r(0.25, 0.55), depth: r(0.3, 0.7), edge: r(0.4, 0.9), rough: r(0.1, 0.5), variety: r(0.3, 0.8) }),
  sheet: (r, k, pick) => ({ ...k, form: pick(['crumpled', 'crumpled', 'folded', 'torn']), paper: pick(['smooth', 'watercolor', 'kraft', 'handmade', 'laid']), wrinkles: r(0.35, 0.9), size: r(0.3, 0.7), folds: pick([2, 3, 4]), sheets: pick([3, 4, 5]), tear: r(0.4, 0.9), edges: r(0.4, 0.9), light: Math.round(r(60, 150)), contrast: r(0.35, 0.75), grain: r(0.3, 0.7), fibres: r(0.2, 0.7), specks: r(0, 0.4) }),
  grunge: (r, k, pick) => ({ ...k, surface: pick(['stained', 'stained', 'wash', 'speckle', 'plaster', 'ribbed', 'spray', 'glow']), scale: r(0.3, 0.75), contrast: r(0.35, 0.75), grain: r(0.25, 0.7), grit: r(0.2, 0.6), specks: r(0, 0.4), scratches: r(0, 0.5), relief: r(0, 0.6), burn: r(0, 0.5), detail: r(0.3, 0.8), warp: r(0.2, 0.7), angle: pick([90, 90, -90, 0, 45]), turn: Math.round(r(-60, 60)) }),
  analog: (r, k, pick) => ({ ...k, surface: pick(['cyanotype', 'cyanotype', 'film', 'copy', 'smear', 'brush']), scale: r(0.3, 0.7), contrast: r(0.4, 0.8), grain: r(0.3, 0.7), detail: r(0.3, 0.8), warp: r(0.2, 0.6), streaks: r(0.3, 0.8), dust: r(0, 0.5), scratches: r(0, 0.5), leak: pick([0, 0, 0.4, 0.7]), border: pick([0, 0, 0, 0.5]), turn: pick([0, 90, -30, 30, 60]), spread: r(0.35, 0.65), angle: pick([-90, -90, 90, 0, 135]), specks: pick([0, 0, 0.4]) }),
  blooms: (r, k, pick) => ({ ...k, layout: pick(['meadow', 'meadow', 'bouquet', 'close']), count: pick([4, 5, 6, 7, 8]), size: r(0.9, 1.4), swirl: r(0.15, 0.6), petals: pick([7, 8, 9, 10, 12, 14]), variety: r(0.4, 0.9), tilt: r(0.2, 0.7), seed: Math.round(r(1, 40)), bokeh: r(0, 0.8) }),
  garden: (r, k, pick) => ({ ...k, layout: pick(['memory', 'glass', 'hillside', 'dusk', 'prism', 'orchid', 'buds', 'crystal', 'rain']), flower: pick(['own', 'own', 'own', 'daisy', 'anemone', 'crocus', 'mum']), cx: 0.5, cy: 0.5, size: r(0.9, 1.25), focus: r(0.7, 1.5), bloom: r(0.7, 1.7), camera: r(0.6, 2), through: r(0.7, 1.5), shade: r(0.4, 1.3), turn: Math.round(r(-60, 60)), fringe: r(0.6, 2), dust: pick([0, 0, 0.5]), seed: Math.round(r(1, 40)) }),
  afterlight: (r, k, pick) => ({ ...k, layout: pick(['planet', 'eclipse', 'swirl', 'ridges', 'crossing', 'tide', 'clouds', 'veil']), cx: 0.5, cy: 0.5, tilt: 0, squash: 1, size: r(0.85, 1.2), spread: r(0.8, 1.3), softness: r(0.3, 0.8), warm: r(0.6, 1), ember: r(0.5, 1), accent: r(0.3, 1), haze: r(0.4, 1), stars: pick([0, 0.2, 0.4, 0.6]), dust: pick([0, 0, 0.4, 0.8]), star: pick([0, 0, 0, 1]), starX: r(0.25, 0.75), starY: r(0.15, 0.35), count: pick([2, 2, 3]), bend: r(0.5, 1.1), echo: 0, sweep: 0, seed: Math.round(r(1, 40)) }),
  storm: (r, k, pick) => ({ ...k, layout: pick(['clouds', 'clouds', 'horizon', 'horizon']), size: r(0.9, 1.5), cover: r(0.5, 0.75), contrast: r(0.8, 1.1), turbulence: r(0.7, 1.3), seed: Math.round(r(1, 40)), horizon: r(0.66, 0.8), glow: r(0.6, 1.4), shafts: pick([0, 0, 0.8]), funnel: pick([0, 0, 0, 0, 1]), funnelX: r(0.35, 0.65), bolt: pick([0, 1, 1]), boltKind: pick(['strike', 'strike', 'crawl']), boltX: r(0.3, 0.7), forks: pick([2, 3, 4, 5]), strikes: pick([3, 4, 5]), flash: r(0.5, 1.1), flashSize: r(0.25, 0.4), hold: r(0.5, 0.75), timing: 0.985, rain: pick([0, 0, 0.5, 0.9]), slant: Math.round(r(-20, 20)), moon: pick([0, 0, 0, 1]), moonX: r(0.3, 0.7), moonY: r(0.2, 0.4), moonSize: r(0.04, 0.09), swirl: pick([0, 0, 0, 0, 1.5]), drift: 0.5 }),
  dune: (r, k, pick) => ({ ...k, layout: pick(['waves', 'waves', 'crest', 'crest', 'layers', 'layers', 'ripples']), size: r(0.8, 1.3), softness: r(0.4, 0.9), wind: Math.round(r(20, 110)), lines: r(0.3, 1), fine: r(0.7, 1.4), seed: Math.round(r(1, 40)), height: r(0.4, 0.6), contrast: r(0.7, 1.4), sharp: r(0.2, 0.9), count: r(1.4, 3.2), bend: r(0.6, 1.5), sand: pick([0, 0, 0.5, 0.9]), haze: pick([0, 0, 0.4, 0.8]), veins: pick([0, 0, 0.4]), sun: pick([0, 0, 0.9]), sunX: r(0.25, 0.75), sunY: r(0.2, 0.35), sunSize: r(0.06, 0.2), spine: pick([0, 0, 1]), valley: pick([0, 0, 0, 1]), faces: pick([0, 1]) }),
  flame: (r, k, pick) => ({ ...k, layout: pick(['plume', 'plume', 'ribbons', 'wave', 'bloom', 'tongues']), size: r(0.8, 1.2), width: r(0.14, 0.34), reach: r(0.4, 1.4), count: pick([1, 1.5, 2, 2.5, 3]), softness: r(0.5, 1.2), turbulence: r(0.6, 2.2), detail: r(0.9, 1.7), stretch: r(1.4, 3), lean: Math.round(r(-40, 40)), contrast: r(0.8, 1.3), vary: r(0.1, 0.6), seed: Math.round(r(1, 50)), cx: r(0.4, 0.6), cy: r(0.42, 0.6) }),
  linefield: (r, k, pick) => ({ ...k, layout: pick(['waves', 'waves', 'swirl', 'flow', 'burst']), cell: pick([9, 10, 12, 14, 16]), length: r(0.6, 0.95), weight: pick([1, 1.2, 1.4, 1.8]), bands: pick([2, 3, 4, 5]), bend: r(0.6, 1.4), contrast: r(0.8, 1.5), follow: r(0, 0.6), width: r(0.7, 1.3), glow: r(0.8, 1.3), cx: r(0.35, 0.65), cy: r(0.35, 0.65), rows: pick([1, 1, 0.7, 0.6]) }),
  dither: (r, k, pick) => ({ ...k, layout: pick(['ribbon', 'ribbon', 'glows', 'waves', 'ripples', 'orb']), cell: pick([3, 3, 4, 5]), matrix: pick([8, 8, 4]), intensity: r(0.85, 1.15), width: r(0.8, 1.3), glow: r(0.8, 1.2), shiftX: Math.round(r(-260, 220)), shiftY: Math.round(r(-40, 120)), waves: pick([3, 4, 5]) }),
  relief: (r, k, pick, rand) => ({ ...k, layout: pick(['wells', 'slabs', 'liquid', 'crest']), slab: pick(['interlock', 'steps', 'arches', 'capsules']), form: rand() < 0.5 ? 'raised' : 'carved', scale: r(0.4, 0.8), width: r(0.35, 0.7), depth: r(0.4, 0.8), round: r(0.3, 1), light: Math.round(r(50, 130)), height: r(0.05, 0.3), gloss: r(0.6, 0.95), warm: r(0.3, 0.8), falloff: r(0.2, 0.6) }),
  seascape: (r, k, pick, rand) => ({ ...k, horizon: rand() < 0.25 ? 0 : r(0.2, 0.45), haze: r(0.3, 0.8), waves: r(0.3, 0.8), glints: rand() < 0.4 ? r(0.3, 0.9) : 0, length: r(0.3, 0.8), angle: Math.round(r(-50, 0)), softness: r(0.3, 0.8), washes: r(0.3, 0.9) }),
  ocean: (r, k, pick) => ({ ...k, layout: pick(['coast', 'coast', 'islands', 'atoll', 'open']), scale: r(0.3, 0.75), land: r(0.3, 0.6), detail: r(0.4, 0.9), angle: Math.round(r(-180, 180)), shallows: r(0.25, 0.7), surf: r(0.35, 0.9), waves: r(0.2, 0.8), sparkle: r(0, 0.5), relief: r(0.2, 0.8) }),
  skyline: (r, k, pick, rand) => ({ ...k, city: pick(['downtown', 'downtown', 'towers', 'oldtown']), rows: Math.round(r(2, 3)), height: r(0.35, 0.7), density: r(0.3, 0.7), windows: r(0.2, 0.7), horizon: r(0.62, 0.8), haze: r(0.3, 0.8), sun: rand() < 0.4 ? 0 : r(0.3, 0.7), sunX: r(0.15, 0.85), water: rand() < 0.3 ? 0 : r(0.4, 0.9) }),
};

/** A new take on the current style (mutates). Returns the palette used, or null outside a style. */
export function surpriseStyle(state, rand = Math.random) {
  const mode = state.shape.mode;
  if (!STYLE_MODES.includes(mode)) return null;
  const list = STYLE_PALETTES[mode];
  const now = state.gradient.stops.map((st) => st.color.toLowerCase()).join();
  const others = list.filter((p) => p.colors.map((c) => c.toLowerCase()).join() !== now);
  const pal = pickOf(rand, others.length ? others : list);
  applyStylePalette(state, mode, pal);
  if (SPOTS[mode]) {
    state.gradient.stops.forEach((st) => {
      st.x = +(0.15 + rand() * 0.7).toFixed(3);
      st.y = +(0.15 + rand() * 0.7).toFixed(3);
    });
  }
  const r = (a, b) => +(a + rand() * (b - a)).toFixed(3);
  state.style ||= {};
  state.style[mode] = SURPRISE[mode](r, state.style[mode] || {}, (arr) => pickOf(rand, arr), rand);
  state.distort.seed = Math.floor(rand() * 1000);
  return pal;
}
