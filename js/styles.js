// Style modes (Sky, Aurora, Flow, Retro): what each is, its own palettes, and applying one.
//
// Sky and Aurora read their colors from the gradient from light to dark: the first color is the
// clouds (or the brightest light), the last the top of the sky (or the night). Flow and Retro place
// each color as a spot you can drag on the canvas; in Retro the first color is the ground and the
// others are soft blobs on it.

export const STYLE_MODES = ['sky', 'aurora', 'flow', 'retro'];

export const STYLE_INFO = {
  sky: { label: 'Sky', hint: 'Soft clouds drifting over a sky that gets lighter toward the horizon. Colors run from the clouds to the top of the sky.' },
  aurora: { label: 'Aurora', hint: 'Curtains of light rising from a folding band over a starry night. Colors run from the brightest light to the night.' },
  flow: { label: 'Flow', hint: 'A soft fluid blend. Each color is a spot: drag the dots on the canvas to place them.' },
  retro: { label: 'Retro', hint: 'Soft, grainy blobs of color on a ground, like a 70s poster. The first color is the ground; drag the dots to move the blobs.' },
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
};

/** Where a style's color spots sit when a palette brings a new number of colors. */
const SPOTS = {
  flow: [[0.85, 0.88], [0.62, 0.28], [0.18, 0.55], [0.9, 0.1], [0.35, 0.9], [0.1, 0.12], [0.5, 0.5], [0.7, 0.62]],
  retro: [[0.5, 0.5], [0.84, 0.3], [0.8, 0.9], [0.12, 0.14], [0.3, 0.82], [0.55, 0.12], [0.1, 0.55], [0.95, 0.6]],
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
