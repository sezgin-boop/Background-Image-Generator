// Stylize: the styles. Each is a family's shader (prog) with a kind, the settings it starts from
// (set), and the settings it shows (ui). A setting shown is either a shared one by name ('size',
// 'edges': see CONTROLS in data.js), one of the panel's own parts ('chars', 'font', 'colors',
// 'bg', 'algo', 'text'), or one of the style's four own settings: P(1, 'Label', min, max, hint).

import { artDefaults, STYLE_KEYS, FX_KEYS, fxOn } from './data.js';

export const FAMILIES = [
  { id: 'text', label: 'Text' },
  { id: 'pixel', label: 'Pixels' },
  { id: 'print', label: 'Print' },
  { id: 'lines', label: 'Lines' },
  { id: 'sketch', label: 'Drawing' },
  { id: 'color', label: 'Color' },
  { id: 'glitch', label: 'Glitch' },
  { id: 'glass', label: 'Glass' },
  { id: 'blur', label: 'Blur' },
  { id: 'paint', label: 'Paint' },
];

const P = (n, label, min, max, hint, step) => ({ k: `p${n}`, label, min, max, step: step ?? (max - min > 20 ? 1 : 0.01), hint });
export const STYLES = [];
const add = (fam, prog, kind, id, name, set = {}, ui = [], o = {}) => STYLES.push({ id, name, fam, prog, kind, set, ui, ...o });

// ---------------------------------------------------------------------------------------- text
// Own settings: 1 letter size in its cell, 2 how far the picture's colors are lifted, 3 key caps,
// 4 how far one ink is shaded by the light.
const G_UI = ['size', 'chars', 'font', 'aspect', 'match', 'edges', 'scatter', 'cover',
  P(1, 'Letter size', 0.5, 1.6, 'How much of its cell each letter fills'),
  P(2, 'Lift colors', 0, 1, 'Brighten the picture’s colors so dark letters still read'),
  P(4, 'Shade ink', 0, 1, 'One ink, lighter where the picture is light'),
  P(3, 'Key caps', 0, 1, 'A key under every letter'),
  'colors', 'bg', 'bright', 'contrast', 'sat', 'amount'];
const G = { size: 14, aspect: 0.55, match: 0.5, p1: 1, p2: 0.6, p3: 0, p4: 0, colorMode: 'mono', ink: '#ffffff', paper: '#000000', bg: 'paper', contrast: 0.15 };
const text = (id, name, set, o) => add('text', 'glyph', 0, id, name, { ...G, ...set }, G_UI, o);
text('ascii', 'ASCII', { chars: 'standard' });
text('ascii-color', 'Color ASCII', { chars: 'standard', colorMode: 'source', p2: 1, bright: 0.15, contrast: 0.25, sat: 1.2 });
text('ascii-detail', 'Fine ASCII', { chars: 'classic', size: 10, match: 0.75 });
text('ascii-edges', 'Edge ASCII', { chars: 'standard', edges: 0.7, size: 12 });
text('ascii-paper', 'Typed page', { chars: 'classic', font: 'type', ink: '#1c1a17', paper: '#f1ead9', invert: true, size: 12, match: 0.6 });
text('blocks', 'Blocks', { chars: 'blocks', colorMode: 'source', p2: 0.5, aspect: 0.6 }, { pro: true });
text('quadrants', 'Quadrants', { chars: 'quadrants', match: 1, size: 12, colorMode: 'source', p2: 0.9, aspect: 0.6 });
text('bars', 'Bars', { chars: 'bars', match: 0.2, colorMode: 'source', p2: 0.8 }, { pro: true });
text('binary', 'Binary', { chars: 'binary', p4: 0.9, ink: '#e8f0ff', size: 13 });
text('matrix', 'Matrix', { chars: 'matrix', ink: '#3dff7a', paper: '#020603', p4: 0.8, anim: 'rain', animAmount: 0.35, size: 14, aspect: 0.7, bright: 0.3, contrast: 0.3 });
text('numbers', 'Numbers', { chars: 'numeric', match: 0.3 });
text('letters', 'Letters', { chars: 'alpha', match: 0.4, font: 'sans', aspect: 0.7 });
text('hacker', 'Hacker', { chars: 'hacker', ink: '#39ff14', paper: '#030803', match: 0.7, edges: 0.3 });
text('katakana', 'Katakana', { chars: 'katakana', aspect: 1, size: 16, match: 0.6, colorMode: 'source', p2: 0.8 }, { pro: true });
text('greek', 'Greek', { chars: 'greek', match: 0.5, font: 'serif', aspect: 0.65 }, { pro: true });
text('cyrillic', 'Cyrillic', { chars: 'cyrillic', match: 0.5, aspect: 0.65 }, { pro: true });
text('math', 'Math', { chars: 'math', match: 0.5, aspect: 0.7, ink: '#f4f1e8', paper: '#14301f' }, { pro: true });
text('box', 'Box drawing', { chars: 'box', match: 1, aspect: 0.6, size: 13 }, { pro: true });
text('arrows', 'Arrows', { chars: 'arrows', match: 0.9, aspect: 0.9, size: 16 }, { pro: true });
text('dotglyphs', 'Dot text', { chars: 'dots', match: 0.1, aspect: 0.8, colorMode: 'source', p2: 0.7 });
text('circles', 'Circles', { chars: 'circles', match: 0.2, aspect: 0.9, size: 15 }, { pro: true });
text('shapes', 'Shapes', { chars: 'geometric', match: 0.6, aspect: 0.9, size: 15, colorMode: 'source', p2: 0.8 });
text('stars', 'Stars', { chars: 'stars', match: 0.2, aspect: 0.9, size: 16, ink: '#ffe9a8', paper: '#070b1f', p4: 0.6 });
text('hearts', 'Hearts', { chars: 'hearts', match: 0.1, aspect: 0.9, size: 16, ink: '#ff4d7e', paper: '#fff0f3', invert: true }, { pro: true });
text('cards', 'Cards', { chars: 'cards', match: 0.2, aspect: 0.8, size: 16, ink: '#c1121f', paper: '#f7f3e9', invert: true }, { pro: true });
text('music', 'Music', { chars: 'music', match: 0.3, aspect: 0.8, size: 16 }, { pro: true });
text('moon', 'Moon phases', { chars: 'moon', aspect: 1, size: 20, match: 0, p1: 1.15 }, { pro: true });
text('emoji-squares', 'Emoji squares', { chars: 'squares', aspect: 1, size: 18, p1: 1.2, sat: 1.3 });
text('emoji-hearts', 'Emoji hearts', { chars: 'emojihearts', aspect: 1, size: 20, p1: 1.15, sat: 1.3 }, { pro: true });
text('words', 'Your words', { text: 'HUELOOP', detail: 0.8, font: 'sans', aspect: 0.75, size: 16, colorMode: 'source', p2: 0.9 }, { words: true, pro: true, ui: ['size', 'text', 'font', 'aspect', { k: 'detail', label: 'Grow with light', min: 0, max: 1, step: 0.01, hint: 'Letters are bigger and bolder where the picture is light' }, P(1, 'Letter size', 0.5, 1.6), P(2, 'Lift colors', 0, 1), 'colors', 'bg', 'bright', 'contrast', 'sat', 'amount'] });
text('custom', 'Your letters', { chars: 'custom', text: ' .oO0@', match: 0.5 });
text('keycaps', 'Key caps', { chars: 'alpha', aspect: 1, size: 30, p3: 1, p1: 0.62, font: 'sans', colorMode: 'source', match: 0.2, bg: 'paper', paper: '#0c0c0f' }, { pro: true });

// -------------------------------------------------------------------------------------- pixels
const T_TAIL = ['colors', 'bg', 'bright', 'contrast', 'sat', 'angle', 'amount'];
const TL = { size: 16, colorMode: 'source', paper: '#0b0b0e', bg: 'paper', p1: 0, p2: 0, p3: 0, p4: 0 };
const tile = (kind, id, name, set, ui, o) => add('pixel', 'cell', kind, id, name, { ...TL, ...set }, [...ui, ...T_TAIL], o);
tile(0, 'pixel', 'Pixel art', { size: 10, colorMode: 'palette', palette: 'auto', autoN: 12, p1: 0.6 }, ['size', P(1, 'Dither', 0, 1, 'Mix neighboring palette colors with a fine checker'), P(2, 'Grid lines', 0, 1)], { palette: true, pro: true });
tile(0, 'pixel-photo', 'Pixelate', { size: 14 }, ['size', P(2, 'Grid lines', 0, 1)]);
tile(0, 'gameboy', 'Game Boy', { size: 8, colorMode: 'palette', palette: 'gameboy', p1: 0.9, p2: 0.1, contrast: 0.1 }, ['size', P(1, 'Dither', 0, 1), P(2, 'Grid lines', 0, 1)], { palette: true });
tile(0, 'pico', 'PICO-8', { size: 9, colorMode: 'palette', palette: 'pico8', p1: 0.7, sat: 1.2 }, ['size', P(1, 'Dither', 0, 1), P(2, 'Grid lines', 0, 1)], { palette: true });
tile(0, 'c64', 'C64', { size: 10, colorMode: 'palette', palette: 'c64', p1: 0.8, sat: 1.15 }, ['size', P(1, 'Dither', 0, 1), P(2, 'Grid lines', 0, 1)], { palette: true, pro: true });
tile(1, 'mosaic', 'Mosaic', { size: 18, p1: 0.25, p2: 0.6, p3: 0.15, paper: '#1a1714' }, ['size', P(1, 'Gap', 0, 1), P(2, 'Bevel', 0, 1), P(3, 'Round corners', 0, 1)]);
tile(1, 'tiles-round', 'Round tiles', { size: 20, p1: 0.3, p2: 0.3, p3: 1, paper: '#f2eee6' }, ['size', P(1, 'Gap', 0, 1), P(2, 'Bevel', 0, 1), P(3, 'Round corners', 0, 1)]);
tile(1, 'diamonds', 'Diamond tiles', { size: 20, p1: 0.2, p2: 0.5, p3: 0, angle: 45 }, ['size', P(1, 'Gap', 0, 1), P(2, 'Bevel', 0, 1)], { pro: true });
tile(2, 'bricks-toy', 'Toy bricks', { size: 24, colorMode: 'palette', palette: 'bricks', p1: 0.8, p2: 0.8, sat: 1.25 }, ['size', P(1, 'Stud light', 0, 1), P(2, 'Stud shadow', 0, 1)], { palette: true });
tile(3, 'hex', 'Hexagons', { size: 20, p1: 0.2, p2: 0.4 }, ['size', P(1, 'Gap', 0, 1), P(2, 'Light', 0, 1)], { pro: true });
tile(4, 'triangles', 'Triangles', { size: 22, p1: 0.0, p2: 0.6 }, ['size', P(1, 'Gap', 0, 1), P(2, 'Light', 0, 1)]);
tile(5, 'cubes', 'Cubes', { size: 22, p1: 0.7, p2: 0.8, p3: 0.4 }, ['size', P(1, 'Top light', 0, 1), P(2, 'Side shade', 0, 1), P(3, 'Outline', 0, 1)], { pro: true });
tile(6, 'stained', 'Stained glass', { size: 34, p1: 0.9, p2: 0.6, p3: 0.5, paper: '#0a0908', sat: 1.4 }, ['size', P(1, 'Uneven', 0, 1), P(2, 'Lead', 0, 1), P(3, 'Glass texture', 0, 1), 'seed'], { pro: true });
tile(7, 'crystals', 'Crystals', { size: 30, p1: 1, p2: 0.6, p3: 0 }, ['size', P(1, 'Uneven', 0, 1), P(2, 'Facet light', 0, 1), P(3, 'Edges', 0, 1), 'seed'], { pro: true });
tile(8, 'led', 'LED dots', { size: 14, p1: 0.62, p2: 0.7, paper: '#050506', sat: 1.3 }, ['size', P(1, 'Dot size', 0.2, 1), P(2, 'Glow', 0, 1.5)]);
tile(9, 'led-rgb', 'LED wall', { size: 15, p1: 1, p2: 0.4, paper: '#030304' }, ['size', P(1, 'Sub-pixels', 0, 1), P(2, 'Glow', 0, 1.5)], { pro: true });
tile(10, 'lcd', 'LCD screen', { size: 9, p1: 1, p2: 0.2, paper: '#06070a' }, ['size', P(1, 'Sub-pixels', 0, 1), P(2, 'Glow', 0, 1.5)], { pro: true });
tile(11, 'stitch', 'Cross-stitch', { size: 16, p1: 0.5, p2: 0.6, paper: '#efe7d6', colorMode: 'palette', palette: 'auto', autoN: 16, sat: 1.2 }, ['size', P(1, 'Thread', 0, 1), P(2, 'Cloth holes', 0, 1)], { palette: true });
tile(12, 'knit', 'Knit', { size: 16, p1: 0.5, sat: 1.1 }, ['size', P(1, 'Yarn', 0, 1)], { pro: true });
tile(13, 'beads', 'Beads', { size: 16, p1: 0.4, p2: 0.8, paper: '#f4f1ea', colorMode: 'palette', palette: 'auto', autoN: 16, sat: 1.2 }, ['size', P(1, 'Hole', 0, 1), P(2, 'Light', 0, 1), { k: 'p3', label: 'Packing', min: 0, max: 1, step: 1, hint: 'In rows, or packed like a honeycomb' }], { palette: true });
tile(14, 'balls', 'Balls', { size: 20, p1: 0.6, paper: '#101014' }, ['size', P(1, 'Shine', 0, 1)], { pro: true });
tile(15, 'disco', 'Mirror ball', { size: 14, p1: 0.6, p2: 1, p3: 0.5, paper: '#050508', sat: 1.3 }, ['size', P(1, 'Flashes', 0, 1), P(2, 'Flash light', 0, 1.5), P(3, 'Unevenness', 0, 1), 'seed'], { moves: true });
tile(16, 'bubbles', 'Bubbles', { size: 44, p1: 0.5, p2: 0.9, p3: 0 }, ['size', P(1, 'Bend', 0, 1), P(2, 'Shine', 0, 1), P(3, 'Hide the picture', 0, 1)], { pro: true });
tile(17, 'brickwall', 'Brick wall', { size: 14, p1: 0.6, p2: 0.7, paper: '#d8d2c6' }, ['size', P(1, 'Mortar', 0, 1), P(2, 'Roughness', 0, 1)], { pro: true });
tile(18, 'scales', 'Scales', { size: 22, p1: 0.8 }, ['size', P(1, 'Rim', 0, 1)], { pro: true });
tile(19, 'specimen', 'Specimen', { size: 30, p1: 0.6, paper: '#f3f0e8' }, ['size', P(1, 'Frame', 0, 1)], { pro: true });
tile(20, 'forms', 'Forms', { size: 34, p1: 0.2, paper: '#f1ece0', colorMode: 'palette', palette: 'popart', sat: 1.3 }, ['size', P(1, 'Gap', 0, 1), 'seed'], { palette: true, pro: true });
tile(21, 'weave', 'Weave', { size: 16, p1: 0.5 }, ['size', P(1, 'Band gap', 0, 1)], { pro: true });

// --------------------------------------------------------------------------------------- print
// Marks sized by the light: 1 the biggest a mark gets, 2 the smallest.
const M_UI = ['size', P(1, 'Mark size', 0.3, 1.6, 'How big a mark gets where the picture is lightest'), P(2, 'Smallest', 0, 1, 'Marks never get smaller than this, so dark parts are not empty')];
const M_TAIL = [{ k: 'detail', label: 'Softness', min: 0, max: 1, step: 0.01 }, 'colors', 'bg', 'bright', 'contrast', 'sat', 'angle', 'amount'];
const MK = { size: 14, colorMode: 'mono', ink: '#111111', paper: '#f2ede2', invert: true, bg: 'paper', p1: 1, p2: 0, p3: 0, p4: 0, detail: 0.05 };
const mark = (fam, kind, id, name, set, ui = [], o) => add(fam, 'shape', kind, id, name, { ...MK, ...set }, [...M_UI, ...ui, ...M_TAIL], o);
mark('print', 0, 'halftone', 'Halftone', { angle: 45, size: 12, p1: 1.25 });
mark('print', 0, 'halftone-color', 'Color halftone', { angle: 30, size: 12, p1: 1.3, colorMode: 'source', invert: false, paper: '#0a0a0c', sat: 1.3 });
mark('print', 16, 'honeycomb', 'Honeycomb dots', { size: 14, p1: 1.1 }, [], { pro: true });
mark('print', 1, 'squares', 'Square halftone', { size: 12, angle: 0, p1: 1.05 });
mark('print', 0, 'newsprint', 'Newsprint', { angle: 45, size: 9, p1: 1.3, ink: '#1c1a17', paper: '#e9e1cc', contrast: 0.2 });
mark('print', 0, 'dots-neon', 'Neon dots', { size: 14, p1: 1.1, invert: false, colorMode: 'map', map: 'synth-sunset', paper: '#07030f' }, [], { pro: true });
mark('print', 13, 'pointillism', 'Pointillism', { size: 12, p1: 1.1, p3: 0.5, colorMode: 'source', invert: false, paper: '#efe8d8', sat: 1.4 }, [P(3, 'Color play', 0, 1, 'How much each dab strays from the color under it'), 'seed']);
add('print', 'line', 0, 'cmyk', 'CMYK print', { size: 10, p1: 1, p2: 1, paper: '#f6f2e8', angle: 0, sat: 1.15 }, ['size', P(1, 'Dot size', 0.3, 1.5), P(2, 'Black ink', 0, 1), { k: 'detail', label: 'Softness', min: 0, max: 1, step: 0.01 }, { k: 'paper', label: 'Paper' }, 'bright', 'contrast', 'sat', 'angle', 'amount']);
const LN = { size: 10, colorMode: 'mono', ink: '#15130f', paper: '#f1ecdf', invert: true, bg: 'paper', angle: 45, p1: 1, p2: 0.5, p3: 0.5, p4: 0.5, detail: 0.05 };
const L_TAIL = [{ k: 'detail', label: 'Softness', min: 0, max: 1, step: 0.01 }, 'colors', 'bg', 'bright', 'contrast', 'sat', 'angle', 'amount'];
const line = (fam, kind, id, name, set, ui, o) => add(fam, 'line', kind, id, name, { ...LN, ...set }, [...ui, ...L_TAIL], o);
line('print', 1, 'linescreen', 'Line screen', { size: 9 }, ['size', P(1, 'Line weight', 0.2, 1.4)]);
line('print', 2, 'crosshatch', 'Crosshatch', { size: 8, p1: 0.45, contrast: 0.15, p2: 3, angle: 35 }, ['size', P(1, 'Line weight', 0, 1), P(2, 'Layers', 1, 4, 'How many sets of lines build up the darks', 1)]);
line('print', 3, 'engraving', 'Engraving', { size: 8, p1: 1.05, p2: 0.5, p3: 0.5, p4: 0.4, angle: 20, ink: '#1d2b22', paper: '#eee9d8' }, ['size', P(1, 'Line weight', 0.2, 1.4), P(2, 'Wave', 0, 1), P(3, 'Wave length', 0, 1), P(4, 'Wander', 0, 1)], { pro: true });
line('print', 13, 'woodcut', 'Woodcut', { size: 12, p1: 0.9, p2: 0.6, angle: -30, ink: '#1a1410', paper: '#eadfc6', contrast: 0.25 }, ['size', P(1, 'Cut weight', 0.2, 1.4), P(2, 'Roughness', 0, 1)], { pro: true });
line('print', 9, 'stipple', 'Stipple', { size: 6, p1: 1.1, p2: 1, contrast: 0.15, angle: 0 }, ['size', P(1, 'Dot size', 0.3, 1.4), P(2, 'Density', 0, 1), 'seed']);
line('print', 10, 'mezzotint', 'Mezzotint', { size: 8, p1: 0.5, p2: 0.3, invert: false, ink: '#f0e9da', paper: '#141210', angle: 0 }, ['size', P(1, 'Light', 0, 1), P(2, 'Clumps', 0, 1), 'seed'], { pro: true });
add('print', 'line', 12, 'riso', 'Risograph', { ...LN, size: 9, p1: 1, p2: 1, p3: 0.4, p4: 0.6, ink: '#1f3fbf', ink2: '#ff5a8a', paper: '#f4efe4', invert: false, angle: 15 }, ['size', P(1, 'Dark ink', 0.2, 1.4), P(2, 'Second ink', 0, 1.4), P(3, 'Misprint', 0, 1, 'How far the two inks sit apart'), P(4, 'Grain', 0, 1), { k: 'ink', label: 'Dark ink' }, { k: 'ink2', label: 'Second ink' }, { k: 'paper', label: 'Paper' }, 'bright', 'contrast', 'angle', 'seed', 'amount'], { pro: true });
mark('print', 12, 'braille', 'Braille', { size: 16, p1: 1, p3: 0.3, invert: false, ink: '#f4f4f0', paper: '#0b0b0d' }, [P(3, 'Contrast', 0, 1)], { pro: true });

// --------------------------------------------------------------------------------------- lines
mark('lines', 9, 'lines-v', 'Lines', { size: 8, p1: 1, invert: false, ink: '#ffffff', paper: '#000000' });
mark('lines', 11, 'lines-h', 'Scan lines', { size: 8, p1: 1, invert: false, ink: '#ffffff', paper: '#000000' });
mark('lines', 10, 'diagonal', 'Diagonal', { size: 10, p1: 1, invert: false, ink: '#ffffff', paper: '#000000' });
mark('lines', 3, 'plus', 'Plus signs', { size: 12, p1: 1, invert: false, ink: '#ffffff', paper: '#000000' });
mark('lines', 4, 'cross', 'Crosses', { size: 12, p1: 1, invert: false, ink: '#ffffff', paper: '#000000' });
mark('lines', 2, 'diamond', 'Diamonds', { size: 12, p1: 1.2, invert: false, ink: '#ffffff', paper: '#000000' });
mark('lines', 5, 'rings', 'Rings', { size: 16, p1: 1, invert: false, colorMode: 'source', paper: '#08080a' }, [], { pro: true });
mark('lines', 6, 'starfield', 'Stars', { size: 16, p1: 1.1, invert: false, ink: '#ffe9a8', paper: '#060a1c' }, [], { pro: true });
mark('lines', 7, 'heartfield', 'Hearts', { size: 16, p1: 1, ink: '#e63962', paper: '#fff1f3' }, [], { pro: true });
mark('lines', 8, 'trifield', 'Triangles', { size: 14, p1: 1.1, invert: false, colorMode: 'source', paper: '#0a0a0c' }, [], { pro: true });
mark('lines', 18, 'pills', 'Pills', { size: 14, p1: 1, invert: false, colorMode: 'source', paper: '#0b0b0e', sat: 1.2 }, [], { pro: true });
mark('lines', 14, 'truchet', 'Truchet', { size: 18, p1: 1 }, ['seed'], { pro: true });
mark('lines', 15, 'targets', 'Targets', { size: 22, p1: 1, p3: 3 }, [P(3, 'Rings', 1, 6, undefined, 1)], { pro: true });
mark('lines', 17, 'strokes', 'Edge strokes', { size: 12, p1: 1, p3: 0.5 }, [P(3, 'Wander', 0, 3)]);
line('lines', 4, 'ridges', 'Ridge lines', { size: 12, p1: 0.5, p2: 0.5, p3: 1, angle: 0, invert: false, ink: '#ffffff', paper: '#050505' }, ['size', P(1, 'Line weight', 0.1, 1.5), P(2, 'Lift', 0, 1, 'How far the light lifts each line'), P(3, 'Hide lines behind', 0, 1)]);
line('lines', 8, 'waves', 'Wave lines', { size: 12, p1: 0.6, p2: 1, p3: 0.3, angle: 0 }, ['size', P(1, 'Line weight', 0.1, 1.5), P(2, 'Swing', 0, 1.5), P(3, 'Wave length', 0, 1)]);
line('lines', 5, 'spiral', 'Spiral', { size: 10, p1: 1, p3: 0.5, p4: 0.5, angle: 0 }, ['size', P(1, 'Line weight', 0.2, 1.4), P(3, 'Center across', 0, 1), P(4, 'Center down', 0, 1)]);
line('lines', 6, 'ripples', 'Ring lines', { size: 9, p1: 1, p3: 0.5, p4: 0.5, angle: 0 }, ['size', P(1, 'Line weight', 0.2, 1.4), P(3, 'Center across', 0, 1), P(4, 'Center down', 0, 1)], { pro: true });
line('lines', 7, 'sunburst', 'Sunburst', { size: 10, p1: 1, p2: 0.5, p3: 0.5, p4: 0.5, angle: 0 }, ['size', P(1, 'Line weight', 0.2, 1.4), P(2, 'Rays', 0, 1), P(3, 'Center across', 0, 1), P(4, 'Center down', 0, 1)], { pro: true });
line('lines', 11, 'contours', 'Contour map', { size: 10, p1: 0.4, p2: 0.4, p3: 0.5, p4: 0, invert: false, angle: 0, ink: '#1f2a1c', paper: '#eee7d4' }, ['size', P(1, 'Line weight', 0, 1.5), P(2, 'Lines', 0, 1, 'How many heights are drawn'), P(3, 'Smoothing', 0, 2), P(4, 'Fill the steps', 0, 1)]);

// ------------------------------------------------------------------------------------- drawing
const TONE_UI = ['bright', 'contrast', 'sat', 'amount'];
const INKS = [{ k: 'ink', label: 'Ink' }, { k: 'paper', label: 'Paper' }];
const dr = (kind, id, name, set, ui, o) => add('sketch', 'edge', kind, id, name, { size: 12, p1: 0.5, p2: 0.5, p3: 0.5, p4: 0, colorMode: 'mono', ink: '#1b1a18', paper: '#f3eee3', bg: 'paper', ...set }, [...ui, ...TONE_UI], o);
dr(0, 'pencil', 'Pencil', { size: 10, p1: 0.55, p2: 0.6, p3: 0.6, ink: '#2b2a28' }, ['size', P(1, 'Lines', 0, 1), P(2, 'Shading', 0, 1), P(3, 'Paper tooth', 0, 1), ...INKS]);
dr(1, 'ink', 'Ink', { size: 10, p1: 0.6, p2: 0.35, ink: '#0c0c0c' }, ['size', P(1, 'Lines', 0, 1), P(2, 'Fill the darks', 0, 1), ...INKS]);
dr(14, 'linedraw', 'Line drawing', { size: 9, p1: 0.6 }, ['size', P(1, 'Lines', 0, 1), ...INKS]);
dr(2, 'comic', 'Comic', { size: 14, p1: 0.6, p2: 5, p3: 0.7, colorMode: 'source', sat: 1.4, contrast: 0.2, bright: 0.12 }, ['size', P(1, 'Outlines', 0, 1), P(2, 'Color steps', 2, 8, undefined, 1), P(3, 'Dots', 0, 1), 'colors']);
dr(11, 'cartoon', 'Cartoon', { size: 16, p1: 0.5, p2: 6, colorMode: 'source', sat: 1.35, bright: 0.1, contrast: 0.1 }, ['size', P(1, 'Outlines', 0, 1), P(2, 'Color steps', 2, 8, undefined, 1), 'colors']);
dr(3, 'neon', 'Neon lines', { size: 10, p1: 0.6, p2: 0.8, colorMode: 'source', paper: '#05040a', sat: 1.6 }, ['size', P(1, 'Lines', 0, 1), P(2, 'Glow', 0, 1.5), 'colors', { k: 'paper', label: 'Night' }], { pro: true });
dr(4, 'blueprint', 'Blueprint', { size: 10, p1: 0.6, p2: 0.8, p3: 0.3, ink: '#eaf2ff', paper: '#143a8c' }, ['size', P(1, 'Lines', 0, 1), P(2, 'Grid', 0, 1), P(3, 'Tone', 0, 1), ...INKS]);
dr(5, 'emboss', 'Emboss', { size: 8, p1: 0.5, p2: 0, angle: 45 }, ['size', P(1, 'Depth', 0, 1), P(2, 'Keep color', 0, 1), 'angle']);
dr(6, 'chrome', 'Chrome', { size: 14, p1: 0.3, p2: 0.5, p3: 0 }, ['size', P(1, 'Bands', 0, 1), P(2, 'Smooth', 0, 1), P(3, 'Tint from picture', 0, 1)], { pro: true });
dr(7, 'linocut', 'Linocut', { size: 12, p1: 0.5, p2: 0.32, p3: 0.7, ink: '#16223a', paper: '#efe6d2' }, ['size', P(2, 'Threshold', 0.05, 0.95), P(3, 'Roughness', 0, 1), P(1, 'Edge bite', 0, 1), ...INKS], { pro: true });
dr(8, 'stamp', 'Stamp', { size: 10, p2: 0.34, detail: 0.2, ink: '#b3261e', paper: '#f5efe2' }, ['size', P(2, 'Threshold', 0.05, 0.95), { k: 'detail', label: 'Smooth', min: 0, max: 1, step: 0.01 }, ...INKS]);
dr(9, 'photocopy', 'Photocopy', { size: 10, p1: 0.6, p2: 0.5, p3: 0.6, ink: '#101010', paper: '#f4f2ec' }, ['size', P(2, 'Threshold', 0.05, 0.95), P(1, 'Edges', 0, 1), P(3, 'Toner dirt', 0, 1), ...INKS, 'seed'], { pro: true });
dr(10, 'chalk', 'Chalk', { size: 10, p1: 0.6, p2: 0.6, p3: 0.5, ink: '#f4f1e6', paper: '#22382c' }, ['size', P(1, 'Lines', 0, 1), P(2, 'Smudge', 0, 1), P(3, 'Dust', 0, 1), { k: 'ink', label: 'Chalk' }, { k: 'paper', label: 'Board' }], { pro: true });
dr(12, 'charcoal', 'Charcoal', { size: 12, p1: 0.5, p2: 0.6, p3: 1, ink: '#191817', paper: '#ebe5d8' }, ['size', P(1, 'Lines', 0, 1), P(2, 'Darkness', 0, 1), P(3, 'Weight', 0, 1), ...INKS], { pro: true });
dr(13, 'xray', 'X-ray', { size: 8, p1: 0.4, p2: 0.4, ink: '#cfeaff', paper: '#020810' }, ['size', P(1, 'Edges', 0, 1), P(2, 'Depth', 0, 1.5), { k: 'ink', label: 'Light' }, { k: 'paper', label: 'Dark' }], { pro: true });

// --------------------------------------------------------------------------------------- color
const tn = (kind, id, name, set, ui, o) => add('color', 'tone', kind, id, name, { size: 12, p1: 0.5, p2: 0.5, p3: 0.5, p4: 0, p5: 0.5, ...set }, [...ui, ...TONE_UI], o);
const MID = P(5, 'Midpoint', 0.15, 0.85, 'Where shadow turns to light: lower for more light color, higher for more shadow');
tn(0, 'posterize', 'Posterize', { p1: 4, p2: 0.3 }, [P(1, 'Steps', 2, 10, 'How many steps of each color are left', 1), P(2, 'Smooth', 0, 1), 'size', 'colors']);
tn(1, 'duotone', 'Duotone', { p1: 0.2, ink: '#ffe45c', paper: '#2a1f6b' }, [P(1, 'Contrast', 0, 1), MID, { k: 'paper', label: 'Shadows' }, { k: 'ink', label: 'Lights' }]);
tn(2, 'tritone', 'Tritone', { p1: 0.2, ink: '#ffe9c7', ink2: '#e2466b', paper: '#191a4d' }, [P(1, 'Contrast', 0, 1), MID, { k: 'paper', label: 'Shadows' }, { k: 'ink2', label: 'Middle' }, { k: 'ink', label: 'Lights' }]);
tn(3, 'gradmap', 'Gradient map', { p1: 0.1, p2: 0, p3: 0, colorMode: 'map', map: 'synth-sunset' }, ['map', P(1, 'Contrast', 0, 1), P(2, 'Shift', -0.5, 0.5), P(3, 'Steps', 0, 1, 'Smooth, or in bands')]);
tn(3, 'thermal', 'Thermal', { p1: 0.3, p2: 0, p3: 0, colorMode: 'map', map: 'ironbow' }, ['map', P(1, 'Contrast', 0, 1), P(2, 'Shift', -0.5, 0.5), P(3, 'Steps', 0, 1)]);
tn(4, 'nightvision', 'Night vision', { p1: 0.4, p2: 0.6, p3: 1, ink: '#1aff40' }, [P(1, 'Gain', 0, 1.5), P(2, 'Grain', 0, 1), P(3, 'Round lens', 0, 1), { k: 'ink', label: 'Screen color' }], { moves: true });
tn(5, 'solarize', 'Solarize', { p1: 0.5, p2: 0 }, [P(1, 'Turning point', 0.1, 0.9), P(2, 'Color', -1, 1)]);
tn(6, 'infrared', 'Infrared', { p1: 1, p2: 0 }, [P(1, 'Amount', 0, 1), P(2, 'Black and white', 0, 1)], { pro: true });
tn(7, 'cyanotype', 'Cyanotype', { p1: 0.4, p2: 0.6, ink: '#0b2a5c', paper: '#efe9d8' }, [P(1, 'Contrast', 0, 1.5), MID, P(2, 'Paper', 0, 1), { k: 'ink', label: 'Blue' }, { k: 'paper', label: 'Paper' }]);
tn(8, 'oldprint', 'Old print', { p1: 0.2, p2: 0.6, p3: 0.6, ink: '#2a1a0e', paper: '#e9d7b2' }, [P(1, 'Contrast', 0, 1.5), MID, P(2, 'Paper', 0, 1), P(3, 'Dark corners', 0, 1), { k: 'ink', label: 'Tone' }, { k: 'paper', label: 'Paper' }]);
tn(9, 'popart', 'Pop art', { p1: 2, p2: 0.42, p3: 0.8, contrast: 0.2 }, [P(1, 'Panels', 1, 4, 'How many times the picture repeats across', 1), P(2, 'Threshold', 0.1, 0.8), P(3, 'Third color', 0, 1), 'seed'], { pro: true });
tn(10, 'oilfilm', 'Oil film', { p1: 0.4, p2: 0.8, p3: 0.5 }, [P(1, 'Bands', 0, 1), P(2, 'Amount', 0, 1), P(3, 'Swirl', 0, 1), 'size'], { pro: true });
tn(11, 'heattint', 'Heat tint', { p1: 0.3, p2: 0.7 }, [P(1, 'Heat', 0, 1), P(2, 'Brushed metal', 0, 1)], { pro: true });
tn(12, 'crossprocess', 'Cross process', { p1: 1, p2: 0.5 }, [P(1, 'Amount', 0, 1), P(2, 'Contrast', 0, 1)]);
tn(13, 'bleach', 'Bleach bypass', { p1: 0.8, p2: 0.8 }, [P(1, 'Silver', 0, 1), P(2, 'Contrast', 0, 1)]);
tn(14, 'twostrip', 'Two-strip color', { p1: 1, p2: 0.4 }, [P(1, 'Amount', 0, 1), P(2, 'Color', 0, 1)], { pro: true });
tn(15, 'palettize', 'Palette', { p2: 0.2, colorMode: 'palette', palette: 'sweetie' }, ['palette', P(2, 'Smooth', 0, 1), 'size'], { palette: true });
tn(16, 'negative', 'Negative', { p1: 0 }, [P(1, 'Film base', 0, 1, 'The orange cast of a real color negative')], { pro: true });
// Light code: the picture far out of focus, a colored light drifting over it, and flickering
// characters only inside the light.
tn(19, 'lightcode', 'Light code', { size: 34, p1: 0.55, p2: 1, p3: 0.5, p4: 0.75, p5: 0.42, p6: 0.36, p7: 0.5, p8: 0.5, detail: 0.85, ink: '#0b2142', animSpeed: 0.6 }, [
  { k: 'size', label: 'Character size', min: 8, max: 60, step: 0.5 },
  P(5, 'Light across', 0, 1, 'Where the light falls: put it on the face or the subject'), P(6, 'Light down', 0, 1),
  P(1, 'Light size', 0, 1.5), P(2, 'Light', 0, 1.5, 'How strong the light is: stronger shows more characters'),
  P(3, 'Fewer characters', 0, 1, 'How strong the light must be to show characters'),
  P(7, 'Flicker', 0, 1, 'How often the characters change'), P(8, 'Dust', 0, 1),
  { k: 'detail', label: 'Out of focus', min: 0, max: 1, step: 0.01 }, P(4, 'Picture', 0, 1, 'How much of your picture shows under the light'),
  { k: 'ink', label: 'Ground' },
  { k: 'animSpeed', label: 'Speed', min: 0, max: 4, step: 0.05 }], { moves: true });
// Dither wave: a ring of rainbow halftone dots that grows from one point across the picture.
tn(18, 'ditherwave', 'Dither wave', { size: 18, p1: 1, p2: 0.32, p3: 0, p5: 0.5, p6: 0.85, paper: '#07080c', animSpeed: 1 }, [
  { k: 'size', label: 'Dot size', min: 4, max: 60, step: 0.5 }, P(2, 'Ring width', 0, 1), P(1, 'Rainbow', 0, 1, 'At 0 the dots keep the picture’s own colors'),
  { k: 'p3', label: 'The wave', min: 0, max: 1, step: 1, options: ['Passes over', 'Reveals'], hint: 'Reveals: only the background ahead of the ring, your picture behind it' },
  P(5, 'Starts from across', 0, 1, 'Where the ring starts, as a pressed button would be'), P(6, 'Starts from down', 0, 1),
  { k: 'paper', label: 'Background' },
  { k: 'animSpeed', label: 'Speed', min: 0.1, max: 4, step: 0.05 }], { moves: true });
// Aura: the subject as a soft dark shape with a light behind it that melts its edge into color.
// Its ready colors: a light, the ground it falls on and the shape, on light grounds and dark ones.
const AURA_COLORS = [
  ['Amber', '#ff7a1a', '#d6d9dc', '#0b0c12'], ['Ember', '#ff3b1f', '#e9e3db', '#120a08'], ['Rose', '#ff3f8e', '#e6dfe2', '#100a10'],
  ['Violet', '#8b5cff', '#dcdbe4', '#0b0a14'], ['Cobalt', '#2f5bff', '#d9dde3', '#080a14'], ['Mint', '#1fd6a0', '#dbe2de', '#08110f'],
  ['Night blue', '#3f6dff', '#08090f', '#000000'], ['Ice', '#4fc3ff', '#0a0d12', '#000000'], ['Sunset', '#ff7a1a', '#0c0a09', '#000000'],
  ['Magenta', '#ff3fa0', '#0d0810', '#000000'], ['Gold', '#ffc23d', '#0d0b07', '#000000'], ['Moon', '#e9edf2', '#0a0a0c', '#000000'],
].map(([name, ink2, paper, ink]) => ({ name, set: { ink2, paper, ink } }));
tn(17, 'aura', 'Aura', { size: 12, p1: 1, p2: 1, p3: 0, p4: 0.15, p5: 0.5, p6: 0.5, p7: 1, p8: 0, p9: 0.35, p10: 0.6, p11: 1, p12: 0, p13: 0, detail: 0.3, angle: -110, ink: '#0b0c12', ink2: '#ff7a1a', paper: '#d6d9dc', animSpeed: 0.5 }, [
  { looks: AURA_COLORS, label: 'Colors' },
  { k: 'p3', label: 'The shape is', min: 0, max: 2, step: 1, options: ['The subject', 'The dark parts', 'The light parts'], hint: 'The subject is found by an AI model in your browser (it downloads once). Until it is ready, and on a video, the picture’s light and dark are used' },
  P(5, 'How much is shape', 0, 1, 'Move the line between the shape and what is behind it'),
  P(4, 'Soft edge', 0, 1, 'How far out of focus the shape is'),
  { k: 'angle', label: 'Light from', min: -180, max: 180, step: 1, hint: 'The side of the shape the light comes round: −90 is the top, 0 the right, 180 the left' },
  P(1, 'Light size', 0, 1.5, 'How much of the shape’s edge the light reaches'), P(2, 'Light', 0, 1.5, 'How strong it is: stronger burns deeper into the shape'),
  { k: 'ink2', label: 'Light color' },
  { k: 'p12', label: 'The light', min: 0, max: 3, step: 1, options: ['Sways', 'Orbits', 'Pulses', 'Sweeps'], hint: 'How the light moves with Motion on: it sways along the edge, travels once round the subject, swells and fades in place, or swings from one side to the other' },
  P(13, 'Sparks', 0, 1, 'Small lights that leave the lit edge and drift away. At 0 there are none'),
  P(9, 'Glow outside', 0, 1, 'How far the light spills out past the shape. At 0 it stays inside the outline'),
  P(10, 'Feather', 0, 1, 'How softly the glow outside fades out: low ends it sooner and firmer, high lets it trail off'),
  P(11, 'Burn inside', 0, 1.5, 'How deep the light eats into the shape at its heart. At 0 only a thin band along the edge is lit'),
  P(7, 'Rainbow', 0, 1, 'How far the light’s color travels round the color wheel as it dies into the shape: orange through red and violet to blue. At 0 it stays one color'),
  { k: 'detail', label: 'Fade below', min: 0, max: 1, step: 0.01, hint: 'The shape goes out of focus and thins to a shadow toward the bottom' },
  P(6, 'Lines', 0, 1, 'Fine screen lines and grit where the light dies into the shape'), 'size',
  P(8, 'Show the picture', 0, 1, 'Your photo inside the shape, in place of one color'),
  { k: 'ink', label: 'Shape' }, { k: 'paper', label: 'Background' },
  { k: 'animSpeed', label: 'Speed', min: 0, max: 4, step: 0.05 }], { moves: true });

// -------------------------------------------------------------------------------------- glitch
const gl = (kind, id, name, set, ui, o) => add('glitch', 'glitch', kind, id, name, { size: 12, p1: 0.5, p2: 0.5, p3: 0.5, p4: 0, animSpeed: 1, ...set }, [...ui, { k: 'animSpeed', label: 'Speed', min: 0, max: 4, step: 0.05 }, 'seed', ...TONE_UI], { moves: true, ...o });
gl(0, 'rgbsplit', 'RGB split', { p1: 0.4, p2: 0.3, angle: 0 }, [P(1, 'Amount', 0, 1.5), P(2, 'Shake', 0, 1), 'angle']);
gl(1, 'slices', 'Slices', { p1: 0.4, p2: 0.4, p3: 0.4 }, [P(1, 'Shift', 0, 1), P(2, 'Thin slices', 0, 1), P(3, 'How many', 0, 1)]);
gl(2, 'vhs', 'VHS', { p1: 0.6, p2: 0.6, p3: 0.8 }, [P(1, 'Wobble', 0, 1.5), P(2, 'Color bleed', 0, 1), P(3, 'Tracking', 0, 1)]);
gl(3, 'tube', 'Picture tube', { size: 8, p1: 0.7, p2: 0.6, p3: 0.5 }, ['size', P(1, 'Scan lines', 0, 1), P(2, 'Color mask', 0, 1), P(3, 'Curve', 0, 1)]);
gl(4, 'interlace', 'Interlace', { size: 8, p1: 0.4, p2: 0.4 }, ['size', P(1, 'Slip', 0, 1), P(2, 'Dark lines', 0, 1)], { pro: true });
gl(5, 'datamosh', 'Datamosh', { size: 12, p1: 0.6, p2: 0.5, p3: 0.5 }, ['size', P(1, 'Drift', 0, 1.5), P(2, 'How much', 0, 1), P(3, 'Smear', 0, 1)], { pro: true });
gl(6, 'pixelsort', 'Pixel sort', { p1: 0.6, p2: 0.35, p3: 0.4, angle: 90 }, [P(1, 'Streak length', 0, 1.5), P(2, 'From this dark', 0, 0.9), P(3, 'Range', 0, 1), 'angle'], { pro: true, moves: false });
gl(7, 'static', 'Static', { p1: 0.35, p2: 0.5, p3: 0.4 }, [P(1, 'Snow', 0, 1), P(2, 'Rolling band', 0, 1), P(3, 'Tearing', 0, 1)]);
gl(8, 'hologram', 'Hologram', { p1: 0.6, p2: 0.6, p3: 0.6, ink: '#42e8ff', paper: '#01060d' }, [P(1, 'Color fringe', 0, 1), P(2, 'Edges', 0, 1), P(3, 'Slips', 0, 1), { k: 'ink', label: 'Light' }, { k: 'paper', label: 'Dark' }], { pro: true });
gl(9, 'bitcrush', 'Bit crush', { size: 10, p1: 3, p2: 0.4, p3: 0 }, ['size', P(1, 'Steps', 2, 8, undefined, 1), P(2, 'Noise', 0, 1), P(3, 'Noise moves', 0, 1, undefined, 1)]);
gl(10, 'anaglyph', '3D glasses', { size: 24, p1: 0.5, p2: 0.5, p3: 0.4 }, [P(1, 'Depth', 0, 1.5), P(2, 'From the light', 0, 1), P(3, 'Keep reds', 0, 1), 'size'], { moves: false });
gl(11, 'badtv', 'Bad TV', { p1: 0.5, p2: 0.3, p3: 0.4 }, [P(1, 'Bend', 0, 1.5), P(2, 'Roll', 0, 1), P(3, 'Ghost', 0, 1)]);
gl(12, 'brokenblocks', 'Broken blocks', { size: 14, p1: 0.5, p2: 0.4, p3: 0.5 }, ['size', P(1, 'How many', 0, 1), P(2, 'How far', 0, 1), P(3, 'Hue', 0, 1)], { pro: true });
gl(13, 'wavebend', 'Wave bend', { p1: 0.4, p2: 0.3, p3: 0.4 }, [P(1, 'Bend', 0, 1.5), P(2, 'Wave length', 0, 1), P(3, 'Ripple', 0, 1)]);
gl(14, 'echo', 'Echoes', { p1: 0.5, p2: 0.5, p3: 0.5, angle: 0 }, [P(1, 'Distance', 0, 1.5), P(2, 'Fade', 0, 1), P(3, 'Color', 0, 1), 'angle'], { pro: true });

// --------------------------------------------------------------------------------------- glass
// Settings 5 to 8 start where the style looked before they were added (0.5, 0.5, 0, 0).
const CTR = [P(3, 'Center across', 0, 1), P(4, 'Center down', 0, 1)];
const wp = (kind, id, name, set, ui, o) => add('glass', 'warp', kind, id, name, { size: 24, p1: 0.5, p2: 0.5, p3: 0.5, p4: 0.5, p5: 0.5, p6: 0.5, p7: 0, p8: 0, animSpeed: 1, ...set }, [...ui, ...TONE_UI], o);
const RIBS = [P(5, 'Shine', 0, 1), P(6, 'Shadow between ribs', 0, 1), P(7, 'Wavy ribs', 0, 1, 'Each rib swings from side to side as it runs'), P(8, 'Rib shape', 0, 1, 'Round like a lens, or sharp like a prism')];
const BLOCKS = [P(5, 'Lines between', 0, 1), P(7, 'Uneven', 0, 1, 'Some blocks bend more than others'), 'seed'];
wp(0, 'fluted', 'Fluted glass', { size: 26, p1: 0.4, p2: 0.2, p3: 0.4, angle: 0 }, ['size', P(1, 'Bend', 0, 1), P(2, 'Soften', 0, 1), P(3, 'Color fringe', 0, 1), ...RIBS, 'angle']);
wp(1, 'reeded', 'Cross-reeded', { size: 26, p1: 0.3, p2: 0.2, p3: 0.4, angle: 0 }, ['size', P(1, 'Bend', 0, 1), P(2, 'Soften', 0, 1), P(3, 'Color fringe', 0, 1), ...RIBS, 'angle'], { pro: true });
wp(2, 'frosted', 'Frosted glass', { size: 10, p1: 0.5, p2: 0.4, p3: 0.5 }, ['size', P(1, 'Scatter', 0, 1.5), P(2, 'Soften', 0, 1), P(3, 'Haze', 0, 1), 'seed']);
wp(3, 'glassblocks', 'Glass blocks', { size: 34, p1: 0.35, p2: 0.2, p3: 0.8, angle: 0 }, ['size', P(1, 'Lens', 0, 1), P(2, 'Soften', 0, 1), P(3, 'Shine', 0, 1), ...BLOCKS, 'angle']);
wp(4, 'hexglass', 'Honeycomb glass', { size: 30, p1: 0.3, p2: 0.2, p3: 0.8, angle: 0 }, ['size', P(1, 'Lens', 0, 1), P(2, 'Soften', 0, 1), P(3, 'Shine', 0, 1), ...BLOCKS, 'angle'], { pro: true });
wp(19, 'rain', 'Rain on glass', { size: 22, p1: 0.45, p2: 0.6 }, ['size', P(1, 'Drops', 0, 1), P(5, 'Drop size', 0, 1), P(2, 'Mist', 0, 1), { k: 'animSpeed', label: 'Speed', min: 0, max: 4, step: 0.05 }, 'seed'], { pro: true, moves: true });
wp(13, 'shatter', 'Shatter', { size: 30, p1: 0.4, p2: 0.5, p3: 0.6 }, ['size', P(1, 'Knocked apart', 0, 1), P(2, 'Turned', 0, 1), P(3, 'Cracks', 0, 1), P(5, 'Light on the shards', 0, 1), 'seed'], { pro: true });
wp(15, 'tileshift', 'Shifted tiles', { size: 40, p1: 0.25, p2: 0.4, angle: 0 }, ['size', P(1, 'Shift', 0, 1), P(2, 'Gaps', 0, 1), P(7, 'Turn', 0, 1, 'Each tile turned a little'), P(8, 'Light', 0, 1, 'Each tile a little lighter or darker'), 'angle', 'seed'], { pro: true });
wp(5, 'ripple', 'Ripples', { size: 30, p1: 0.5, p2: 0.5 }, ['size', P(1, 'Height', 0, 1.5), P(2, 'Reach', 0, 1), P(6, 'Shine', 0, 1), ...CTR, { k: 'animSpeed', label: 'Speed', min: 0, max: 4, step: 0.05 }], { moves: true });
wp(6, 'water', 'Water', { size: 30, p1: 0.5, p2: 0.5 }, ['size', P(1, 'Swell', 0, 1.5), P(2, 'Glints', 0, 1), 'angle', { k: 'animSpeed', label: 'Speed', min: 0, max: 4, step: 0.05 }], { moves: true });
wp(20, 'haze', 'Heat haze', { size: 16, p1: 0.4, p3: 0.5 }, ['size', P(1, 'Shimmer', 0, 1.5), P(3, 'Stronger lower down', 0, 1), { k: 'angle', label: 'Rising toward', min: -90, max: 90, step: 1 }, { k: 'animSpeed', label: 'Speed', min: 0, max: 4, step: 0.05 }], { moves: true, pro: true });
wp(7, 'twirl', 'Twirl', { p1: 0.75, p2: 0.6 }, [P(1, 'Turn', 0, 1, 'Left of the middle turns one way, right the other'), P(2, 'Reach', 0, 1), P(5, 'Falloff', 0, 1, 'Turned evenly, or mostly in the middle'), ...CTR]);
wp(8, 'bulge', 'Bulge & pinch', { p1: 0.68, p2: 0.7 }, [P(1, 'Pinch · bulge', 0, 1), P(2, 'Reach', 0, 1), P(5, 'Shape', 0, 1, 'Tall, round or wide'), ...CTR]);
wp(9, 'fisheye', 'Fisheye', { p1: 0.5, p2: 0.6 }, [P(1, 'Curve', 0, 1), P(5, 'Zoom', 0, 1), P(2, 'Dark rim', 0, 1), ...CTR], { pro: true });
const WAVES = [P(7, 'Both ways', 0, 1, 'A second wave across the first'), P(8, 'Color split', 0, 1, 'The colors pulled apart along the wave')];
wp(10, 'wave', 'Wave', { size: 30, p1: 0.4, angle: 0, animSpeed: 0 }, [{ k: 'size', label: 'Wave length', min: 3, max: 80, step: 0.5 }, P(1, 'Height', 0, 1.5), ...WAVES, 'angle', { k: 'animSpeed', label: 'Speed', min: 0, max: 4, step: 0.05 }]);
wp(11, 'zigzag', 'Zigzag', { size: 30, p1: 0.4, angle: 0, animSpeed: 0 }, [{ k: 'size', label: 'Wave length', min: 3, max: 80, step: 0.5 }, P(1, 'Height', 0, 1.5), ...WAVES, 'angle', { k: 'animSpeed', label: 'Speed', min: 0, max: 4, step: 0.05 }], { pro: true });
wp(12, 'polar', 'Polar', { p1: 1, p2: 0.2 }, [P(1, 'Amount', 0, 1), P(2, 'Reach', 0, 1), { k: 'p7', label: 'Inside out', min: 0, max: 1, step: 1, hint: 'The top of the picture round the edge, or in the middle' }, ...CTR, { k: 'angle', label: 'Turn', min: -180, max: 180, step: 1 }], { pro: true });
wp(14, 'stretch', 'Pixel stretch', { size: 10, p1: 0.55, p2: 0, p5: 1, p6: 0, angle: 0 }, [
  P(1, 'Starts at', 0, 1, 'Where the line the pixels are pulled from is'),
  { k: 'p6', label: 'Direction', min: 0, max: 2, step: 1, options: ['Forward', 'Back', 'Both ways'], hint: 'Which way the pixels are pulled from the line' },
  { k: 'angle', label: 'Angle', min: -180, max: 180, step: 1 },
  P(5, 'Length', 0, 1, 'How far the streaks run before the picture shows again'),
  P(7, 'Fade out', 0, 1, 'The streaks melt back into the picture as they run'),
  P(8, 'Wavy line', 0, 1, 'The line bends, so the streaks start at different places'),
  P(2, 'Fray', 0, 1, 'Streaks shifted a little, like a broken signal'),
  { k: 'size', label: 'Fray size', min: 3, max: 80, step: 0.5 }, 'seed']);
wp(16, 'kaleido', 'Kaleidoscope', { p1: 6, p2: 0.5, angle: 0 }, [P(1, 'Mirrors', 2, 16, undefined, 1), P(2, 'Zoom', 0, 1), P(7, 'Twist', 0, 1, 'The pattern turns more toward its edge'), ...CTR, 'angle']);
wp(17, 'mirror', 'Mirror', { p1: 0, p2: 0, p5: 1 }, [
  { k: 'p1', label: 'Fold', min: 0, max: 3, step: 1, options: ['Left | right', 'Top | bottom', 'Both', 'Corner'], hint: 'Which way the picture is folded' },
  { k: 'p2', label: 'Keep', min: 0, max: 1, step: 1, options: ['Left / top', 'Right / bottom'], hint: 'Which half is kept and mirrored onto the other' },
  P(3, 'Mirror line across', 0, 1, 'Where the fold is, from left to right'),
  P(4, 'Mirror line down', 0, 1, 'Where the fold is, from top to bottom'),
  { k: 'angle', label: 'Turn the line', min: -90, max: 90, step: 1 },
  P(6, 'Slide', 0, 1, 'Slide the picture toward or away from the fold'),
  P(5, 'Repeat', 1, 8, 'Fold it again and again, like a row of mirrors', 1)]);
wp(18, 'prism', 'Prism', { p1: 0.5, p2: 0.3 }, [P(1, 'Spread', 0, 1.5), P(2, 'Glow', 0, 1), P(7, 'All one way', 0, 1, 'Spread out from the center, or all along the angle'), 'angle', ...CTR], { pro: true });
wp(22, 'glasswave', 'Glass wave', { p1: 0.6, p2: 0.35, p3: 0.6, p5: 0.5, p6: 0.6, angle: 20, animSpeed: 1 }, [
  P(1, 'Bend', 0, 1.5, 'How much the glass bends the picture under it'), P(2, 'Width', 0, 1), P(3, 'Color fringe', 0, 1.5, 'The picture’s colors pulled apart at the glass’s slopes'),
  P(5, 'Liquid edge', 0, 1, 'The band’s edge leans and ripples'), P(6, 'Shine', 0, 1),
  { k: 'angle', label: 'Travels toward', min: -180, max: 180, step: 1 }, { k: 'animSpeed', label: 'Speed', min: 0.1, max: 4, step: 0.05 }], { moves: true });
wp(21, 'tunnel', 'Tunnel', { p1: 0.3, p2: 0 }, [P(1, 'Step', 0, 1), P(2, 'Twist', -1, 1), P(5, 'Darker inside', 0, 1), ...CTR], { pro: true });

// ---------------------------------------------------------------------------------------- blur
// Shared: 6 round lights where it is bright, 7 dark corners.
const bl = (kind, id, name, set, ui, o) => add('blur', 'blur', kind, id, name, { p1: 0.5, p2: 0.5, p3: 0.5, p4: 0.5, p5: 0.47, p6: 0, p7: 0, p8: 0.5, detail: 0, ...set }, [...ui, ...TONE_UI], o);
const LIGHTS = P(6, 'Bright lights', 0, 1, 'Bright parts open into round lights, like a camera lens');
const CORNERS = P(7, 'Dark corners', 0, 1);
const STREAKS = P(6, 'Light streaks', 0, 1, 'Bright parts leave brighter trails');
bl(0, 'softblur', 'Soft blur', { p1: 0.4 }, [P(1, 'Blur', 0, 2), LIGHTS, CORNERS]);
bl(1, 'tiltshift', 'Tilt-shift', { p1: 0.6, p2: 0.4, angle: 0, detail: 0.6 }, [
  P(1, 'Blur', 0, 2), P(2, 'Sharp band', 0, 1, 'How wide the part in focus is'),
  P(5, 'Soft edge', 0, 1, 'A sudden or a slow change from sharp to blurred'),
  P(8, 'Blur above · below', 0, 1, 'More blur on one side of the band than the other'),
  P(4, 'Band position', 0, 1, 'Where the sharp band is, from top to bottom'), P(3, 'Band across', 0, 1, 'Moves the band sideways when it is turned'),
  { k: 'angle', label: 'Turn the band', min: -90, max: 90, step: 1 },
  { k: 'detail', label: 'Toy colors', min: 0, max: 1, step: 0.01 }, LIGHTS, CORNERS]);
bl(7, 'spotfocus', 'Spot focus', { p1: 0.6, p2: 0.4, p5: 0.6 }, [P(1, 'Blur', 0, 2), P(2, 'Sharp spot', 0, 1), P(5, 'Soft edge', 0, 1), P(8, 'Spot shape', 0, 1, 'Tall, round or wide'), ...CTR, LIGHTS, CORNERS]);
bl(4, 'motionblur', 'Motion blur', { p1: 0.5, p2: 0, angle: 0 }, [P(1, 'Blur', 0, 2), 'angle', P(2, 'Trail', 0, 1, 'Blurred both ways, or trailing behind'), STREAKS, CORNERS]);
bl(3, 'zoomblur', 'Zoom blur', { p1: 0.5, p5: 0 }, [P(1, 'Blur', 0, 1.5), P(5, 'Sharp middle', 0, 1, 'Keep the middle sharp'), ...CTR, STREAKS, CORNERS]);
bl(2, 'spinblur', 'Spin blur', { p1: 0.5, p5: 0 }, [P(1, 'Blur', 0, 1.5), P(5, 'Sharp middle', 0, 1, 'Keep the middle sharp'), ...CTR, STREAKS, CORNERS], { pro: true });
bl(5, 'bokeh', 'Lens blur', { p1: 0.5, p2: 0, p5: 0.6, p6: 1 }, [P(1, 'Blur', 0, 2, 'Out of focus, with round lights'), P(6, 'Bright lights', 0, 1), P(2, 'Sharp spot', 0, 1, 'Keep a spot in focus'), P(5, 'Soft edge', 0, 1), ...CTR, CORNERS], { pro: true });
bl(6, 'dream', 'Dream glow', { p1: 0.5, p2: 0.8 }, [P(1, 'Glow size', 0, 2), P(2, 'Glow', 0, 1.5), LIGHTS, CORNERS]);

// --------------------------------------------------------------------------------------- paint
const pt = (kind, id, name, set, ui, o) => add('paint', 'paint', kind, id, name, { size: 14, p1: 0.5, p2: 0.5, p3: 0.5, p4: 0.5, paper: '#f4efe3', ...set }, [...ui, ...TONE_UI], o);
pt(0, 'oil', 'Oil paint', { size: 14, p1: 0.6, p2: 0.4, p3: 0.5 }, ['size', P(1, 'Brush marks', 0, 1), P(2, 'Loose', 0, 1), P(3, 'Rich color', 0, 1)]);
pt(5, 'impasto', 'Thick paint', { size: 16, p1: 0.6, p2: 0.4, p3: 0.6, p4: 0.6 }, ['size', P(1, 'Brush marks', 0, 1), P(2, 'Loose', 0, 1), P(3, 'Rich color', 0, 1), P(4, 'Ridges', 0, 1)], { pro: true });
pt(1, 'watercolor', 'Watercolor', { size: 14, p1: 0.6, p2: 0.5, p3: 0.7 }, ['size', P(1, 'Pigment', 0, 1), P(2, 'Bleed', 0, 1), P(3, 'Dark edges', 0, 1), { k: 'paper', label: 'Paper' }]);
pt(4, 'gouache', 'Gouache', { size: 14, p1: 0.4, p2: 0.4 }, ['size', P(1, 'Color steps', 0, 1), P(2, 'Loose', 0, 1)], { pro: true });
pt(2, 'pastel', 'Pastel', { size: 12, p1: 0.5, p2: 0.5, p3: 0.4, angle: 35 }, ['size', P(1, 'Rich color', 0, 1), P(2, 'Paper shows', 0, 1), P(3, 'Wander', 0, 1), 'angle', { k: 'paper', label: 'Paper' }]);
pt(6, 'crayon', 'Crayon', { size: 10, p1: 0.7, p2: 0.6, p3: 0.5, angle: 50 }, ['size', P(1, 'Rich color', 0, 1), P(2, 'Paper shows', 0, 1), P(3, 'Wander', 0, 1), 'angle', { k: 'paper', label: 'Paper' }], { pro: true });
pt(3, 'papercut', 'Paper cut', { size: 16, p1: 5, p2: 0.7, p3: 0.6 }, ['size', P(1, 'Layers', 2, 9, undefined, 1), P(2, 'Shadows', 0, 1), P(3, 'Paper grain', 0, 1), 'colors']);

// -------------------------------------------------------------------------------------- dither
const DI_UI = ['algo', 'size', 'spread', 'colors', P(1, 'Steps', 2, 8, 'Steps of each color, when the picture keeps its own colors', 1), 'bright', 'contrast', 'sat', 'seed', 'amount'];
const di = (id, name, set, o) => add('pixel', 'dither', 0, id, name, { size: 3, p1: 2, spread: 1, colorMode: 'mono', ink: '#f2f0e6', paper: '#0d0d0f', algo: 'fs', ...set }, DI_UI, { palette: true, ...o });
di('dither', 'Dither', { algo: 'fs' });
di('dither-bayer', 'Ordered dither', { algo: 'bayer4', size: 3 });
di('dither-atkinson', 'Old Mac', { algo: 'atkinson', size: 3, colorMode: 'palette', palette: 'mac', contrast: 0.1 });
di('dither-lines', 'Line dither', { algo: 'hlines', size: 2, ink: '#e9e2cf', paper: '#16130f' });
di('dither-color', 'Color dither', { algo: 'fs', size: 3, colorMode: 'palette', palette: 'pico8', sat: 1.2 });
di('dither-gameboy', 'Game Boy dither', { algo: 'bayer4', size: 4, colorMode: 'palette', palette: 'gameboy' });
di('dither-cga', 'CGA', { algo: 'bayer2', size: 4, colorMode: 'palette', palette: 'cga0', sat: 1.3 }, { pro: true });
di('dither-noise', 'Blue noise', { algo: 'blue', size: 2 }, { pro: true });
di('dither-own', 'Dither, own colors', { algo: 'bayer8', size: 3, colorMode: 'source', p1: 3 }, { pro: true });
di('dither-auto', 'Dither, your palette', { algo: 'stucki', size: 3, colorMode: 'palette', palette: 'auto', autoN: 6 });

// ------------------------------------------------------------------------------------- helpers

export const styleById = (id) => STYLES.find((s) => s.id === id) || null;

/**
 * The settings after picking a style: the style's own start afresh. A finish you set yourself stays;
 * one that came with a preset goes with it (its tint and glow would color every style after it).
 */
export function withStyle(art, id) {
  const st = styleById(id);
  const d = artDefaults();
  const next = { ...art };
  for (const k of STYLE_KEYS) next[k] = d[k];
  if (art.preset) for (const k of FX_KEYS) next[k] = d[k];
  if (st) Object.assign(next, st.set);
  next.style = st ? st.id : '';
  return next;
}

/** True when Stylize changes the picture at all: a style, or some of the finish on its own. */
export const artOn = (art) => !!art && (!!styleById(art.style) || fxOn(art));

/** True when these settings have something that moves (whether or not it is held still). */
export function artCanMove(art) {
  if (!artOn(art)) return false;
  const st = styleById(art.style);
  const anim = st && ANIM_PROGS.includes(st.prog) && art.anim !== 'none';
  const own = !!st?.moves && art.animSpeed > 0;
  return anim || own || art.fxGlitch > 0 || art.fxJitter > 0 || art.fxRoll > 0 || art.fxFlicker > 0 || art.areaPara > 0;
}

/** True when the picture moves on its own with these settings (so the preview keeps drawing). */
export const artMoves = (art) => art?.play !== false && artCanMove(art);

/** The families of style whose cells can shimmer, wave, rain… (the Animation settings). */
export const ANIM_PROGS = ['glyph', 'cell', 'shape'];

/** True when exporting these settings needs Pro (the style is a Pro one). */
export const artIsPro = (art) => !!styleById(art.style)?.pro;
