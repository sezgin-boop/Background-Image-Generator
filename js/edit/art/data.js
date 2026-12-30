// Stylize: the data every style shares. Character sets and fonts for the text styles, palettes
// for the pixel and print styles, the settings an edit keeps (`art`, all flat so they save and
// undo like the rest of an edit), and how each setting is shown.

import { PALETTES } from '../../palettes.js';

/** Character sets, from light to dense where it matters (they are sorted by ink anyway). */
export const CHARSETS = [
  { id: 'standard', label: 'Standard', chars: ' .:-=+*#%@' },
  { id: 'classic', label: 'Detailed', chars: ' .\'`^",:;Il!i><~+_-?][}{1)(|/tfjrxnuvczXYUJCLQ0OZmwqpdbkhao*#MW&8%B@$' },
  { id: 'minimal', label: 'Minimal', chars: ' .:oO@' },
  { id: 'ink', label: 'Ink', chars: ' .,;!vlLFE$' },
  { id: 'blocks', label: 'Blocks', chars: ' ░▒▓█' },
  { id: 'quadrants', label: 'Quadrants', chars: ' ▘▝▀▖▌▞▛▗▚▐▜▄▙▟█' },
  { id: 'bars', label: 'Bars', chars: ' ▁▂▃▄▅▆▇█' },
  { id: 'binary', label: 'Binary', chars: '01' },
  { id: 'numeric', label: 'Numbers', chars: ' 0123456789' },
  { id: 'alpha', label: 'Letters', chars: ' ABCDEFGHIJKLMNOPQRSTUVWXYZ' },
  { id: 'lower', label: 'Lowercase', chars: ' abcdefghijklmnopqrstuvwxyz' },
  { id: 'hacker', label: 'Hacker', chars: ' .:;!|/<>{}[]()$#@%&*+=?^~' },
  { id: 'matrix', label: 'Matrix', chars: ' ｦｱｳｴｵｶｷｹｺｻｼｽｾｿﾀﾂﾃﾅﾆﾇﾈﾊﾋﾎﾏﾐﾑﾒﾓﾔﾕﾗﾘﾜ0123456789Z:.=*+-<>|' },
  { id: 'katakana', label: 'Katakana', chars: ' アイウエオカキクケコサシスセソタチツテトナニヌネノハヒフヘホマミムメモヤユヨラリルレロワヲン' },
  { id: 'greek', label: 'Greek', chars: ' αβγδεζηθικλμνξοπρστυφχψωΩΣΔΦ' },
  { id: 'cyrillic', label: 'Cyrillic', chars: ' абвгдежзиклмнопрстуфхцчшщэюяЖШЩФЮ' },
  { id: 'math', label: 'Math', chars: ' ·+−×÷=≠≈∞√∑∫∂∆π±≤≥' },
  { id: 'box', label: 'Box drawing', chars: ' ─│┌┐└┘├┤┬┴┼═║╔╗╚╝╠╣╦╩╬' },
  { id: 'arrows', label: 'Arrows', chars: ' ←↑→↓↖↗↘↙↔↕' },
  { id: 'dots', label: 'Dots', chars: ' ·∙•●' },
  { id: 'circles', label: 'Circles', chars: ' ·∘○◎◉●' },
  { id: 'geometric', label: 'Shapes', chars: ' ·▪▫◦○◇◆□■▲△' },
  { id: 'stars', label: 'Stars', chars: ' ·⋆✦✧★☆✶' },
  { id: 'hearts', label: 'Hearts', chars: ' ♡♥' },
  { id: 'cards', label: 'Cards', chars: ' ♤♧♡♢♠♣♥♦' },
  { id: 'music', label: 'Music', chars: ' ♩♪♫♬' },
  { id: 'moon', label: 'Moon phases', chars: '🌑🌒🌓🌔🌕', color: true },
  { id: 'squares', label: 'Color squares', chars: '⬛🟫🟥🟧🟨🟩🟦🟪⬜', color: true, byColor: true },
  { id: 'emojihearts', label: 'Color hearts', chars: '🖤🤎❤🧡💛💚💙💜🤍', color: true, byColor: true },
  { id: 'custom', label: 'Your own', chars: '' },
];
export const charsetById = (id) => CHARSETS.find((c) => c.id === id) || CHARSETS[0];

export const FONTS = [
  { value: 'mono', label: 'Mono', css: '600 SIZEpx ui-monospace, "SF Mono", Menlo, Consolas, "DejaVu Sans Mono", "Liberation Mono", monospace' },
  { value: 'bold', label: 'Heavy', css: '900 SIZEpx ui-monospace, "SF Mono", Menlo, Consolas, "DejaVu Sans Mono", "Liberation Mono", monospace' },
  { value: 'type', label: 'Typewriter', css: '700 SIZEpx "Courier New", Courier, "Liberation Mono", monospace' },
  { value: 'sans', label: 'Sans', css: '700 SIZEpx system-ui, -apple-system, "Segoe UI", Roboto, "Helvetica Neue", Arial, sans-serif' },
  { value: 'serif', label: 'Serif', css: '700 SIZEpx Georgia, "Times New Roman", "Liberation Serif", serif' },
];

/** Palettes to rebuild a picture from: old computers and consoles, print inks, and moods. */
export const ART_PALETTES = [
  { id: 'bw', name: 'Black & white', group: 'mono', colors: ['#000000', '#ffffff'] },
  { id: 'grey4', name: 'Grey, 4 tones', group: 'mono', colors: ['#000000', '#555555', '#aaaaaa', '#ffffff'] },
  { id: 'grey8', name: 'Grey, 8 tones', group: 'mono', colors: ['#000000', '#242424', '#494949', '#6d6d6d', '#929292', '#b6b6b6', '#dbdbdb', '#ffffff'] },
  { id: 'mac', name: 'Old Mac', group: 'mono', colors: ['#1d1d1b', '#f2efe6'] },
  { id: 'paperink', name: 'Ink & paper', group: 'mono', colors: ['#16130f', '#5c5346', '#b9ac93', '#f1e9d6'] },
  { id: 'amber', name: 'Amber screen', group: 'mono', colors: ['#000000', '#3a1f00', '#7a4200', '#ffb000', '#ffd27a'] },
  { id: 'phosphor', name: 'Green screen', group: 'mono', colors: ['#000000', '#003b00', '#008f11', '#00ff41', '#b6ffc8'] },
  { id: 'sepia', name: 'Sepia', group: 'mono', colors: ['#1b120a', '#3a2616', '#6b4a2b', '#a47a4a', '#d8b98a', '#f4e6c8'] },
  { id: 'cyano', name: 'Blueprint blues', group: 'mono', colors: ['#06163a', '#0f2f73', '#2f62b8', '#8fb8ea', '#eef5ff'] },
  { id: 'gameboy', name: 'Game Boy', group: 'retro', colors: ['#0f380f', '#306230', '#8bac0f', '#9bbc0f'] },
  { id: 'cga0', name: 'CGA cyan', group: 'retro', colors: ['#000000', '#55ffff', '#ff55ff', '#ffffff'] },
  { id: 'cga1', name: 'CGA red', group: 'retro', colors: ['#000000', '#55ff55', '#ff5555', '#ffff55'] },
  { id: 'rgb3', name: 'Teletext', group: 'retro', colors: ['#000000', '#ff0000', '#00ff00', '#ffff00', '#0000ff', '#ff00ff', '#00ffff', '#ffffff'] },
  { id: 'ega', name: 'EGA', group: 'retro', colors: ['#000000', '#0000aa', '#00aa00', '#00aaaa', '#aa0000', '#aa00aa', '#aa5500', '#aaaaaa', '#555555', '#5555ff', '#55ff55', '#55ffff', '#ff5555', '#ff55ff', '#ffff55', '#ffffff'] },
  { id: 'pico8', name: 'PICO-8', group: 'retro', colors: ['#000000', '#1d2b53', '#7e2553', '#008751', '#ab5236', '#5f574f', '#c2c3c7', '#fff1e8', '#ff004d', '#ffa300', '#ffec27', '#00e436', '#29adff', '#83769c', '#ff77a8', '#ffccaa'] },
  { id: 'c64', name: 'C64', group: 'retro', colors: ['#000000', '#ffffff', '#68372b', '#70a4b2', '#6f3d86', '#588d43', '#352879', '#b8c76f', '#6f4f25', '#433900', '#9a6759', '#444444', '#6c6c6c', '#9ad284', '#6c5eb5', '#959595'] },
  { id: 'zx', name: 'ZX Spectrum', group: 'retro', colors: ['#000000', '#0000d7', '#d70000', '#d700d7', '#00d700', '#00d7d7', '#d7d700', '#d7d7d7', '#0000ff', '#ff0000', '#ff00ff', '#00ff00', '#00ffff', '#ffff00', '#ffffff'] },
  { id: 'apple2', name: 'Apple II', group: 'retro', colors: ['#000000', '#6c2940', '#403578', '#d93cf0', '#135740', '#808080', '#2697f0', '#bfb4f8', '#404b07', '#d9680f', '#eca8bf', '#26c30f', '#bfca87', '#93d6bf', '#ffffff'] },
  { id: 'msx', name: 'MSX', group: 'retro', colors: ['#000000', '#3eb849', '#74d07d', '#5955e0', '#8076f1', '#b95e51', '#65dbef', '#db6559', '#ff897d', '#ccc35e', '#ded087', '#3aa241', '#b766b5', '#cccccc', '#ffffff'] },
  { id: 'nes', name: 'NES', group: 'retro', colors: ['#000000', '#fcfcfc', '#bcbcbc', '#7c7c7c', '#a4e4fc', '#3cbcfc', '#0078f8', '#0000fc', '#b8b8f8', '#6888fc', '#0058f8', '#f8b8f8', '#f878f8', '#d800cc', '#f8a4c0', '#f85898', '#e40058', '#f0d0b0', '#f87858', '#f83800', '#fce0a8', '#fca044', '#e45c10', '#f8d878', '#f8b800', '#ac7c00', '#d8f878', '#b8f818', '#00b800', '#b8f8b8', '#58d854', '#00a800', '#58f898', '#00a844', '#00fcfc', '#00e8d8', '#008888'] },
  { id: 'sweetie', name: 'Sweetie 16', group: 'art', colors: ['#1a1c2c', '#5d275d', '#b13e53', '#ef7d57', '#ffcd75', '#a7f070', '#38b764', '#257179', '#29366f', '#3b5dc9', '#41a6f6', '#73eff7', '#f4f4f4', '#94b0c2', '#566c86', '#333c57'] },
  { id: 'db16', name: 'DawnBringer 16', group: 'art', colors: ['#140c1c', '#442434', '#30346d', '#4e4a4e', '#854c30', '#346524', '#d04648', '#757161', '#597dce', '#d27d2c', '#8595a1', '#6daa2c', '#d2aa99', '#6dc2ca', '#dad45e', '#deeed6'] },
  { id: 'endesga', name: 'Endesga 32', group: 'art', colors: ['#be4a2f', '#d77643', '#ead4aa', '#e4a672', '#b86f50', '#733e39', '#3e2731', '#a22633', '#e43b44', '#f77622', '#feae34', '#fee761', '#63c74d', '#3e8948', '#265c42', '#193c3e', '#124e89', '#0099db', '#2ce8f5', '#ffffff', '#c0cbdc', '#8b9bb4', '#5a6988', '#3a4466', '#262b44', '#181425', '#ff0044', '#68386c', '#b55088', '#f6757a', '#e8b796', '#c28569'] },
  { id: 'nord', name: 'Nord', group: 'art', colors: ['#2e3440', '#3b4252', '#434c5e', '#4c566a', '#d8dee9', '#e5e9f0', '#eceff4', '#8fbcbb', '#88c0d0', '#81a1c1', '#5e81ac', '#bf616a', '#d08770', '#ebcb8b', '#a3be8c', '#b48ead'] },
  { id: 'vapor', name: 'Vaporwave', group: 'art', colors: ['#1a1033', '#3d1f6b', '#7b2cbf', '#ff6ad5', '#c774e8', '#8795e8', '#94d0ff', '#f9f871'] },
  { id: 'cyber', name: 'Cyberpunk', group: 'art', colors: ['#0d0221', '#261447', '#6a0dad', '#ff2a6d', '#05d9e8', '#d1f7ff', '#f9f002'] },
  { id: 'sunset', name: 'Sunset', group: 'art', colors: ['#1b0a2a', '#4b1d52', '#932f6d', '#e0486b', '#ff8a5c', '#ffc46b', '#fff0b8'] },
  { id: 'ocean', name: 'Ocean', group: 'art', colors: ['#03111f', '#0a2f4f', '#125e7d', '#1f9aa8', '#63d1c6', '#c8f3e3', '#fbfff4'] },
  { id: 'forest', name: 'Forest', group: 'art', colors: ['#0d1a12', '#1f3a25', '#3d6b3a', '#7da453', '#c3cf7a', '#f2e9b6'] },
  { id: 'candy', name: 'Candy', group: 'art', colors: ['#2b1a3d', '#ff5d8f', '#ff97b7', '#ffd166', '#8ce0c9', '#6ecbf5', '#fffaf0'] },
  { id: 'pastel', name: 'Pastel', group: 'art', colors: ['#3d405b', '#f4a7b9', '#f6d6ad', '#fff3c7', '#c6e5c1', '#a7d8e8', '#cdb4f0', '#fffdf7'] },
  { id: 'earth', name: 'Earth', group: 'art', colors: ['#1c120c', '#4a2c1a', '#8a4b2a', '#c97b3c', '#e0b070', '#8c9a5b', '#f2e4c4'] },
  { id: 'noir', name: 'Noir', group: 'art', colors: ['#05060a', '#1b1f2b', '#3d4458', '#7a8296', '#c4c9d6', '#f5f6fa'] },
  { id: 'riso', name: 'Riso inks', group: 'print', colors: ['#f2ede4', '#ff48b0', '#0078bf', '#ffe800', '#1a1a1a'] },
  { id: 'cmyk', name: 'CMYK', group: 'print', colors: ['#ffffff', '#00aeef', '#ec008c', '#fff200', '#231f20', '#2e3192', '#ed1c24', '#00a651'] },
  { id: 'popart', name: 'Pop art', group: 'print', colors: ['#0b0b0b', '#fffbe6', '#ffd400', '#ff2e63', '#08d9d6', '#3a47d5'] },
  { id: 'newsprint', name: 'Newsprint', group: 'print', colors: ['#1c1a17', '#6f6a5f', '#c9c1ae', '#efe8d6'] },
  { id: 'redblue', name: 'Red & blue', group: 'print', colors: ['#f4efe6', '#e63946', '#1d3557', '#111111'] },
  { id: 'bricks', name: 'Toy bricks', group: 'print', colors: ['#1b1b1b', '#ffffff', '#c91a09', '#0055bf', '#f2cd37', '#237841', '#fe8a18', '#a0a5a9', '#582a12', '#e4cd9e', '#fc97ac', '#36aebf', '#81007b', '#bbe90b'] },
];

export const ART_PALETTE_GROUPS = [
  { id: 'retro', label: 'Old computers' },
  { id: 'mono', label: 'One color' },
  { id: 'art', label: 'Pixel art' },
  { id: 'print', label: 'Print' },
  { id: 'auto', label: 'From your picture' },
];

/** The colors of a palette setting: one of the lists above, a Hueloop palette, or your own. */
export function paletteColors(art, auto) {
  if (art.palette === 'custom' && art.paletteColors?.length >= 2) return art.paletteColors;
  if (art.palette === 'auto') return auto?.length >= 2 ? auto : ['#000000', '#ffffff'];
  const own = ART_PALETTES.find((p) => p.id === art.palette);
  if (own) return own.colors;
  const hl = PALETTES.find((p) => `hl:${p.id}` === art.palette);
  return hl ? hl.colors : ART_PALETTES[0].colors;
}

/** The colors a gradient map runs through, from shadows to highlights. */
export function mapColors(art) {
  if (art.mapColors?.length >= 2) return art.mapColors;
  const p = PALETTES.find((x) => x.id === art.map);
  return p ? p.colors : ['#000000', '#ffffff'];
}

export const ANIMS = [
  { value: 'none', label: 'Still' },
  { value: 'shimmer', label: 'Shimmer' },
  { value: 'wave', label: 'Wave' },
  { value: 'rain', label: 'Rain' },
  { value: 'pulse', label: 'Pulse' },
  { value: 'reveal', label: 'Type on' },
  { value: 'sweep', label: 'Sweep' },
  { value: 'breathe', label: 'Breathe' },
];
export const ANIM_IDS = ['none', 'shimmer', 'wave', 'rain', 'pulse', 'reveal', 'sweep', 'breathe'];

export const DITHER_ALGOS = [
  { value: 'bayer2', label: 'Bayer 2×2' },
  { value: 'bayer4', label: 'Bayer 4×4' },
  { value: 'bayer8', label: 'Bayer 8×8' },
  { value: 'bayer16', label: 'Bayer 16×16' },
  { value: 'cluster', label: 'Clustered dot' },
  { value: 'hlines', label: 'Horizontal lines' },
  { value: 'vlines', label: 'Vertical lines' },
  { value: 'dlines', label: 'Diagonal lines' },
  { value: 'cross', label: 'Crosshatch' },
  { value: 'radial', label: 'Radial' },
  { value: 'spiral', label: 'Spiral' },
  { value: 'checker', label: 'Checker' },
  { value: 'white', label: 'White noise' },
  { value: 'blue', label: 'Blue noise' },
  { value: 'fs', label: 'Floyd–Steinberg' },
  { value: 'atkinson', label: 'Atkinson' },
  { value: 'jjn', label: 'Jarvis–Judice–Ninke' },
  { value: 'stucki', label: 'Stucki' },
  { value: 'burkes', label: 'Burkes' },
  { value: 'sierra', label: 'Sierra' },
  { value: 'sierralite', label: 'Sierra Lite' },
  { value: 'threshold', label: 'No dither' },
];
/** The ones that carry each pixel's error on to its neighbors: worked out pixel by pixel. */
export const DIFFUSION = ['fs', 'atkinson', 'jjn', 'stucki', 'burkes', 'sierra', 'sierralite'];

export const BG_MODES = [
  { value: 'paper', label: 'Paper' },
  { value: 'picture', label: 'Picture' },
  { value: 'dim', label: 'Picture, dimmed' },
  { value: 'blur', label: 'Picture, blurred' },
  { value: 'clear', label: 'Nothing' },
];
export const BLENDS = [
  { value: 'normal', label: 'Normal' },
  { value: 'screen', label: 'Screen' },
  { value: 'lighter', label: 'Lighter (add)' },
  { value: 'dodge', label: 'Color dodge' },
  { value: 'overlay', label: 'Overlay' },
];
export const COLOR_MODES = [
  { value: 'source', label: 'Picture' },
  { value: 'mono', label: 'One ink' },
  { value: 'palette', label: 'Palette' },
  { value: 'map', label: 'Gradient' },
];

/** Everything Stylize keeps in an edit. All flat: numbers, words, switches, and two color lists. */
export function artDefaults() {
  return {
    style: '', preset: '',
    // Original colors (js/edit/art/keep.js): 0 the style's own colors, 1 the photo's.
    keep: 0,
    size: 12, detail: 0.5, amount: 1, angle: 0, seed: 0, p1: 0.5, p2: 0.5, p3: 0.5, p4: 0.5, p5: 0.5, p6: 0.5, p7: 0.5, p8: 0.5, p9: 0.5, p10: 0.5, p11: 0.5, p12: 0.5, p13: 0.5,
    bright: 0, contrast: 0, invert: false, sat: 1,
    colorMode: 'source', ink: '#ffffff', ink2: '#ff3b6b', paper: '#000000',
    palette: 'pico8', paletteColors: [], autoN: 8, map: 'ironbow', mapColors: [],
    bg: 'paper', bgAmount: 0.3,
    // Only on the lights: the style shows where the picture is lighter than this (0: everywhere), with
    // a soft edge; flipped, where it is darker. And marks in the picture's colors made brighter.
    lights: 0, lightsSoft: 0.12, lightsFlip: false, lift: 0,
    // Darken the rest: where the style doesn't show (outside its area, off the lights), the picture is this much darker.
    rest: 0,
    // Blur the rest: there it is also out of focus, by this much.
    restSoft: 0,
    // Marks over what is behind them: how they are laid on, how see-through, how many of the cells get one, and how soft a blurred picture behind is.
    blend: 'normal', markOpacity: 1, coverage: 1, bgSoft: 0.86,
    // Glow and color fringes on the marks alone (not on the picture behind them).
    markGlow: 0, markSplit: 0,
    chars: 'standard', text: '', font: 'mono', aspect: 0.55, match: 0.5, edges: 0, scatter: 0, cover: 0,
    algo: 'bayer4', spread: 1,
    anim: 'none', animSpeed: 1, animAmount: 0.6,
    // Where the style shows (the rest is the picture as it was): everywhere, on one side of a line,
    // in a round area or in a band; where (0..1 across and down), the line's angle (degrees), the
    // area's size, how soft its edge is, and flipped (the other side, or outside the area).
    area: 'all', areaX: 0.5, areaY: 0.5, areaAngle: 0, areaSize: 0.45, areaSoft: 0.3, areaFlip: false,
    // Subject or Background (by depth, js/edit/art/depth.js): the cut moved nearer (-) or farther (+).
    areaCut: 0,
    // Depth effects (they use the same depth map): fog over what is far, the style fading with
    // distance, and the picture swaying a little as if it had depth (it moves: a loop).
    areaFog: 0, areaFogColor: '#c9d4e6', areaFall: 0, areaPara: 0,
    // Lights placed on the picture ("x,y;x,y", up to 4): each brightens the picture round it before the style reads it.
    areaLights: '', areaLightSize: 0.3, areaLightAmount: 0.8, areaLightColor: '#ffffff',
    // A mask painted with a brush (a small picture kept as a data: address).
    areaPaint: '',
    // Selection (js/edit/art/select.js): the points clicked on the picture, "x,y,l;…" (l 1 add, 0 take away).
    areaPts: '',
    // Motion on: a style that moves keeps moving. Off (Still): it is held at the moment `freeze` (seconds).
    play: true, freeze: 1.3,
    // Light streaks: the lights of the picture smeared one way (drawn before the style, so the style reads them too).
    fxThreshold: 0, fxDiffuse: 0, fxFragment: 0,
    fxStreak: 0, fxStreakLen: 0.4, fxStreakAngle: 0, fxStreakColor: 0.5,
    fxBloom: 0, fxBloomSize: 0.5, fxGlow: 0, fxChroma: 0, fxSplit: 0, fxScan: 0, fxScanSize: 0.3, fxCurve: 0, fxMask: 0,
    fxVignette: 0, fxGrain: 0, fxNoise: 0, fxGlitch: 0, fxJitter: 0, fxPixel: 0, fxDots: 0, fxSharpen: 0, fxBlur: 0,
    fxPoster: 0, fxFlicker: 0, fxRoll: 0, fxInterlace: 0, fxDust: 0, fxHalftone: 0, fxFrame: 0,
    fxTint: 0, fxTintColor: '#ff8a3c', fxHue: 0, fxSat: 1, fxBright: 0, fxContrast: 0, fxInvert: false, fxMirror: 'none',
  };
}
/** The settings a style owns (picking a style sets these afresh); the finish (fx…) and where the
 *  style shows (area…) are left alone. */
export const STYLE_KEYS = Object.keys(artDefaults()).filter((k) => !k.startsWith('fx') && !k.startsWith('area') && k !== 'style' && k !== 'keep');
export const AREA_KEYS = Object.keys(artDefaults()).filter((k) => k.startsWith('area'));
export const AREAS = [
  { value: 'all', label: 'All over' },
  { value: 'subject', label: 'Subject', title: 'Only on what is nearest: a person, a pet, a thing (found by AI)' },
  { value: 'background', label: 'Background', title: 'Only behind the subject (found by AI)' },
  { value: 'select', label: 'Selection', title: 'Only on what you click on the picture (found by AI)' },
  { value: 'paint', label: 'Brush', title: 'Only where you paint on the picture' },
  { value: 'side', label: 'One side' },
  { value: 'circle', label: 'Circle' },
  { value: 'band', label: 'Band' },
];
/** True when the style shows only in part of the picture. */
export const areaOn = (art) => !!art && ((art.area !== 'all' && AREAS.some((a) => a.value === art.area)) || art.lights > 0 || art.markGlow > 0 || art.markSplit > 0 || art.areaFog > 0 || art.areaFall > 0);
/** True when something needs to know how near each part of the picture is. */
export const needsDepth = (art) => !!art && (art.area === 'subject' || art.area === 'background' || art.areaFog > 0 || art.areaFall > 0 || art.areaPara > 0 || auraFinds(art));
/** True when the Aura style is to find its shape by itself: the subject, traced by the AI. */
export function auraFinds(art) {
  return !!art && art.style === 'aura' && !(art.p3 > 0.5);
}
/** The lights placed on the picture, as [[x, y]]. */
export const lightPts = (art) => (art?.areaLights ? art.areaLights.split(';').map((p) => p.split(',').map(Number)).filter((p) => p.length === 2 && p.every(Number.isFinite)).slice(0, 4) : []);
/** True when the style shows only in part of the picture by its place (not only by its light). */
export const areaPlaced = (art) => !!art && art.area !== 'all' && AREAS.some((a) => a.value === art.area);
/** True when where the style shows comes from how near things are (Subject, Background). */
export const areaByDepth = (art) => !!art && (art.area === 'subject' || art.area === 'background');
export const FX_KEYS = Object.keys(artDefaults()).filter((k) => k.startsWith('fx'));

/** True when any of the finish is on. */
export function fxOn(art) {
  const d = artDefaults();
  return FX_KEYS.some((k) => !['fxBloomSize', 'fxScanSize', 'fxTintColor', 'fxStreakLen', 'fxStreakAngle', 'fxStreakColor'].includes(k) && art[k] !== d[k]);
}

/** Saved Stylize settings made whole again (anything missing or of the wrong kind takes its default). */
export function hydrateArt(raw) {
  const d = artDefaults();
  if (!raw || typeof raw !== 'object') return d;
  for (const k of Object.keys(d)) {
    const v = raw[k];
    if (Array.isArray(d[k])) {
      if (Array.isArray(v)) d[k] = v.filter((x) => typeof x === 'string' && /^#[0-9a-f]{6}$/i.test(x)).slice(0, 32);
    } else if (typeof v === typeof d[k] && (typeof v !== 'number' || Number.isFinite(v))) d[k] = typeof v === 'string' ? v.slice(0, k === 'areaPaint' ? 80000 : 600) : v;
  }
  // A color that isn't one would draw as nothing.
  const fresh = artDefaults();
  for (const k of ['ink', 'ink2', 'paper', 'fxTintColor', 'areaFogColor', 'areaLightColor']) if (!/^#[0-9a-f]{6}$/i.test(d[k])) d[k] = fresh[k];
  return d;
}

/** How each shared setting is shown: [label, min, max, step, hint]. */
export const CONTROLS = {
  size: ['Size', 3, 80, 0.5, 'How big each letter, tile or dot is'],
  detail: ['Detail', 0, 1, 0.01],
  amount: ['Strength', 0, 1, 0.01, 'From your picture as it was to the full style'],
  angle: ['Angle', -90, 90, 1],
  seed: ['Shuffle', 0, 50, 1, 'Another arrangement of the same style'],
  bright: ['Brightness', -1, 1, 0.01, 'Lighter or darker before the style reads the picture'],
  contrast: ['Contrast', -1, 1, 0.01, 'Flatter or punchier before the style reads the picture'],
  sat: ['Color', 0, 2, 0.01, 'From black and white to richer colors'],
  aspect: ['Letter width', 0.35, 1, 0.01, 'Narrow like typed text, or square'],
  match: ['Shape match', 0, 1, 0.01, 'Pick each letter by how dark it is, or by how its shape fits the picture there'],
  edges: ['Edge lines', 0, 1, 0.01, 'Draw the outlines of things with strokes that follow them'],
  scatter: ['Randomness', 0, 1, 0.01, 'Mix up the letters a little'],
  cover: ['Hide shadows', 0, 0.9, 0.01, 'Leave the darkest parts empty'],
  spread: ['Dither strength', 0, 2, 0.01],
  bgAmount: ['Picture behind', 0, 1, 0.01],
  markGlow: ['Mark glow', 0, 1, 0.01, 'A glow round the letters, dots or tiles only, not the picture behind'],
  markSplit: ['Mark color fringe', 0, 1, 0.01, 'The colors of the marks pulled a little apart'],
  markOpacity: ['Mark opacity', 0, 1, 0.01, 'How see-through the letters, dots or tiles are'],
  coverage: ['Coverage', 0.05, 1, 0.01, 'How many of the cells get a mark: fewer leaves gaps, at random'],
  bgSoft: ['Softness behind', 0, 1, 0.01],
  lift: ['Brighten marks', 0, 1, 0.01, 'Marks in the picture’s colors, made brighter so they stand out over it'],
  autoN: ['Colors', 2, 16, 1, 'How many colors are taken from your picture'],
  animSpeed: ['Speed', 0.1, 4, 0.05],
  animAmount: ['Amount', 0, 1, 0.01],
};
