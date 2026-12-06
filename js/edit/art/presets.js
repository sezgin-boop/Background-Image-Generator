// Stylize: presets. Each is a style with its settings tuned and a finish on top (glow, scan
// lines, grain…): a whole look in one click. `set` is laid over the style's own start; anything
// of the finish it leaves out is off.

import { artDefaults, FX_KEYS } from './data.js';
import { styleById, withStyle } from './styles.js';

export const PRESET_GROUPS = [
  { id: 'aura', label: 'Aura' },
  { id: 'glow', label: 'Glow' },
  { id: 'screens', label: 'Screens' },
  { id: 'type', label: 'Text' },
  { id: 'print', label: 'Print' },
  { id: 'art', label: 'Art' },
  { id: 'retro', label: 'Retro' },
  { id: 'glitch', label: 'Glitch' },
  { id: 'dream', label: 'Dream' },
];

export const ART_PRESETS = [];
const add = (group, id, name, style, set = {}, o = {}) => ART_PRESETS.push({ id, name, group, style, set, ...o });

// ---------------------------------------------------------------------------------------- aura
// The subject as a soft shape with a light behind it that melts its edge into color (the Aura
// style). As a dark silhouette or with the photo kept inside the shape, on a light ground or a
// dark one.
add('aura', 'aura-silhouette', 'Silhouette', 'aura', { fxGrain: 0.14 });
add('aura', 'aura-cutout', 'Cut-out', 'aura', { p8: 1, detail: 0, fxGrain: 0.1 });
add('aura', 'aura-night', 'Night aura', 'aura', { ink2: '#3f6dff', paper: '#08090f', ink: '#000000', detail: 0.15, fxGrain: 0.14 });
add('aura', 'aura-ember', 'Ember', 'aura', { ink2: '#ff3b1f', paper: '#e9e3db', ink: '#120a08', p1: 1.2, fxGrain: 0.16 }, { pro: true });
add('aura', 'aura-ice', 'Ice', 'aura', { ink2: '#4fc3ff', paper: '#0a0d12', ink: '#000000', p1: 1.2, detail: 0.2, fxGrain: 0.16 }, { pro: true });

// ---------------------------------------------------------------------------------------- glow
// The photo stays, darker and moodier; its lights turn into letters, dots or crosses that glow and
// smear into streaks. `OVER`: bright marks over the picture, dimmed under them, only where it is
// light; the rest of the picture a little darker.
const OVER = { bg: 'dim', bgAmount: 0.4, lights: 0.5, lightsSoft: 0.16, lift: 1, rest: 0.3 };
const GLOW_CHARS = { chars: 'custom', text: ' .:x+X0S8#@' };
add('glow', 'light-letters', 'Light letters', 'ascii-color', { ...OVER, ...GLOW_CHARS, font: 'bold', size: 12, aspect: 0.72, match: 0.25, p2: 1, sat: 0.6, bright: 0.25, rest: 0.45, fxStreak: 0.8, fxStreakLen: 0.55, fxStreakAngle: 180, fxStreakColor: 0.7, fxBloom: 0.5, fxBloomSize: 0.6, fxDots: 0.2, fxGrain: 0.08, fxVignette: 0.35 });
add('glow', 'light-trails', 'Light trails', 'dream', { p1: 0.2, p2: 0.35, fxStreak: 0.9, fxStreakLen: 0.7, fxStreakAngle: 0, fxStreakColor: 1, fxBloom: 0.3, fxBloomSize: 0.7, fxChroma: 0.15, fxBright: -0.12, fxContrast: 0.15, fxGrain: 0.1, fxVignette: 0.4 });
add('glow', 'glow-crosses', 'Glow crosses', 'plus', { ...OVER, lights: 0.45, bgAmount: 0.55, colorMode: 'source', blend: 'lighter', size: 16, p1: 0.78, p2: 0.05, angle: 0, sat: 1.3, rest: 0.45, fxBloom: 0.6, fxBloomSize: 0.55, fxVignette: 0.3 });
add('glow', 'light-dots', 'Light dots', 'halftone-color', { ...OVER, lights: 0.48, bgAmount: 0.5, size: 9, blend: 'screen', angle: 0, p1: 0.9, p2: 0.3, sat: 1.25, rest: 0.1, fxBloom: 0.3, fxBloomSize: 0.4 });
add('glow', 'amber-leds', 'Amber LEDs', 'halftone', { invert: false, ink: '#ffb347', paper: '#030201', angle: 0, size: 15, p1: 0.95, p2: 0, detail: 0.25, bright: 0.1, contrast: 0.5, fxBloom: 0.85, fxBloomSize: 0.5, fxGlow: 0.35, fxVignette: 0.3 });
add('glow', 'glow-ascii', 'Glow ASCII', 'ascii-color', { ...GLOW_CHARS, font: 'bold', size: 14, aspect: 0.72, match: 0.2, p1: 1.2, p2: 1, sat: 1.1, bright: 0.35, contrast: 0.2, cover: 0.06, paper: '#000000', fxBloom: 0.9, fxBloomSize: 0.55, fxGlow: 0.6, fxBright: 0.1, fxContrast: 0.15 });
// Soft code: the photo far out of focus, and only its lights turned into sparse glowing characters,
// after a website hero the owner shared (a blurred figure, letters where the light falls).
add('glow', 'soft-code', 'Soft code', 'ascii-color', { bg: 'blur', bgSoft: 1, bgAmount: 0.65, lights: 0.58, lightsSoft: 0.3, lift: 1, rest: 0.35, restSoft: 1, chars: 'custom', text: '  .+*=2t', font: 'mono', size: 34, aspect: 0.62, match: 0.1, scatter: 0.25, coverage: 0.6, p2: 1, sat: 0.3, bright: 0.25, contrast: 0.35, blend: 'screen', fxGrain: 0.34, fxBloom: 0.7, fxBloomSize: 0.85, fxChroma: 0.14, fxVignette: 0.4 });
add('glow', 'sky-letters', 'Sky letters', 'ascii-color', { ...OVER, ...GLOW_CHARS, lights: 0.55, lightsSoft: 0.3, bgAmount: 0.7, rest: 0, size: 10, aspect: 0.8, match: 0.2, scatter: 0.35, coverage: 0.6, blend: 'screen', p2: 1, sat: 0.8, fxBloom: 0.25, fxGrain: 0.12 });
add('glow', 'night-screen', 'Night screen', 'dream', { p1: 0.15, p2: 0.4, fxDots: 0.55, fxStreak: 0.4, fxStreakLen: 0.3, fxStreakAngle: 90, fxBloom: 0.35, fxChroma: 0.3, fxNoise: 0.1, fxSat: 1.3, fxBright: -0.1, fxVignette: 0.55 });
add('glow', 'star-shower', 'Star shower', 'starfield', { ...OVER, lights: 0.5, colorMode: 'source', blend: 'lighter', coverage: 0.7, size: 13, p1: 1.2, rest: 0.45, fxStreak: 0.8, fxStreakLen: 0.5, fxStreakAngle: 115, fxStreakColor: 0.8, fxBloom: 0.5, fxBloomSize: 0.6 }, { pro: true });
add('glow', 'neon-rain', 'Neon rain', 'lines-v', { ...OVER, lights: 0.4, colorMode: 'source', size: 7, p1: 0.9, rest: 0.4, fxStreak: 0.85, fxStreakLen: 0.8, fxStreakAngle: 90, fxStreakColor: 0.6, fxBloom: 0.45, fxChroma: 0.2 }, { pro: true });
add('glow', 'long-exposure', 'Long exposure', 'softblur', { p1: 0.05, fxStreak: 1, fxStreakLen: 1, fxStreakAngle: -20, fxStreakColor: 0.9, fxBloom: 0.25, fxBloomSize: 0.8, fxBright: -0.1, fxGrain: 0.15, fxVignette: 0.4 });

// ------------------------------------------------------------------------------------- screens
add('screens', 'terminal', 'Green terminal', 'ascii', { ink: '#42ff7b', paper: '#020a04', p4: 0.4, bright: 0.2, size: 13, fxBloom: 0.55, fxBloomSize: 0.5, fxScan: 0.35, fxScanSize: 0.25, fxCurve: 0.25, fxVignette: 0.4 });
add('screens', 'amber-crt', 'Amber monitor', 'ascii-detail', { ink: '#ffb347', paper: '#0b0500', p4: 0.3, bright: 0.25, size: 12, fxBloom: 0.6, fxScan: 0.4, fxScanSize: 0.3, fxCurve: 0.3, fxVignette: 0.45, fxFlicker: 0.15 });
add('screens', 'the-matrix', 'Digital rain', 'matrix', { fxBloom: 0.7, fxBloomSize: 0.6, fxVignette: 0.35, fxChroma: 0.1 });
add('screens', 'mainframe', 'Mainframe', 'binary', { ink: '#8fd3ff', paper: '#01060f', p4: 0.6, bright: 0.25, size: 12, fxBloom: 0.5, fxScan: 0.25, fxVignette: 0.4, anim: 'shimmer', animAmount: 0.5 });
add('screens', 'arcade', 'Arcade cabinet', 'pico', { size: 10, fxScan: 0.5, fxScanSize: 0.35, fxMask: 0.5, fxCurve: 0.4, fxBloom: 0.45, fxVignette: 0.5 });
add('screens', 'handheld', 'Handheld', 'gameboy', { size: 9, p2: 0.2, fxVignette: 0.25, fxDots: 0.25 });
add('screens', 'led-billboard', 'LED billboard', 'led', { size: 12, p2: 1, bright: 0.2, fxBloom: 0.6, fxBloomSize: 0.7, fxVignette: 0.3 });
add('screens', 'stadium-screen', 'Stadium screen', 'led-rgb', { size: 14, bright: 0.25, fxBloom: 0.4, fxVignette: 0.3 }, { pro: true });
add('screens', 'old-tv', 'Old TV', 'tube', { size: 7, p1: 0.8, p2: 0.7, p3: 0.6, fxBloom: 0.35, fxNoise: 0.12, fxVignette: 0.4, fxRoll: 0.2 });
add('screens', 'security-cam', 'Security camera', 'nightvision', { p1: 0.6, p2: 0.8, p3: 0.4, fxScan: 0.3, fxScanSize: 0.2, fxInterlace: 0.3, fxNoise: 0.1 });
add('screens', 'hud', 'Heads-up display', 'ascii-edges', { ink: '#5ef2ff', paper: '#020810', edges: 1, size: 11, p4: 0.4, bright: 0.3, fxBloom: 0.7, fxChroma: 0.2, fxVignette: 0.4 }, { pro: true });
add('screens', 'e-ink', 'E-reader', 'dither-atkinson', { size: 2, palette: 'paperink', contrast: 0.15, fxGrain: 0.08 });

// ---------------------------------------------------------------------------------------- type
add('type', 'typewriter', 'Typewriter', 'ascii-paper', { size: 12, contrast: 0.4, fxGrain: 0.2, fxVignette: 0.25, fxDust: 0.2 });
add('type', 'color-type', 'Color letters', 'ascii-color', { chars: 'classic', size: 11, match: 0.7, p2: 1, bright: 0.15, fxBloom: 0.25 });
add('type', 'neon-sign', 'Neon letters', 'ascii-color', { chars: 'alpha', font: 'sans', aspect: 0.7, size: 14, p2: 1, sat: 1.6, bright: 0.2, fxBloom: 0.9, fxBloomSize: 0.7, fxGlow: 0.3 });
add('type', 'blockprint', 'Block print', 'quadrants', { colorMode: 'mono', ink: '#f3efe4', paper: '#111014', size: 12, fxGrain: 0.12 });
add('type', 'star-map', 'Star map', 'stars', { size: 14, bright: 0.3, fxBloom: 0.7, fxBloomSize: 0.6, fxVignette: 0.5, anim: 'shimmer', animAmount: 0.7 });
add('type', 'love-letter', 'Love letter', 'hearts', { size: 15, fxGrain: 0.1, fxVignette: 0.15 }, { pro: true });
add('type', 'tokyo-night', 'Tokyo night', 'katakana', { colorMode: 'map', map: 'synth-sunset', size: 15, bright: 0.3, fxBloom: 0.8, fxBloomSize: 0.6, fxChroma: 0.15, fxVignette: 0.35 }, { pro: true });
add('type', 'chalkboard-math', 'Chalkboard', 'math', { size: 15, bright: 0.2, fxGrain: 0.25, fxVignette: 0.3, fxDust: 0.3 }, { pro: true });
add('type', 'emoji-mosaic', 'Emoji mosaic', 'emoji-squares', { size: 16 });
add('type', 'poster-words', 'Word poster', 'words', { text: 'HUELOOP', size: 18, detail: 1, colorMode: 'mono', ink: '#111111', paper: '#f2ead8', invert: true, fxGrain: 0.15 });
add('type', 'keyboard', 'Keyboard', 'keycaps', { size: 28, fxVignette: 0.3 }, { pro: true });

// --------------------------------------------------------------------------------------- print
add('print', 'newspaper', 'Newspaper', 'newsprint', { size: 8, contrast: 0.35, fxGrain: 0.2, fxVignette: 0.2, fxDust: 0.15 });
add('print', 'comic-book', 'Comic book', 'comic', { size: 14, p3: 0.8, fxHalftone: 0.2, fxFrame: 0.3 });
add('print', 'pop-warhol', 'Pop art wall', 'popart', { p1: 2, fxGrain: 0.08 }, { pro: true });
add('print', 'riso-zine', 'Riso zine', 'riso', { size: 8, p3: 0.5, p4: 0.8, fxGrain: 0.12 }, { pro: true });
add('print', 'banknote', 'Banknote', 'engraving', { size: 7, ink: '#1f3d2e', paper: '#e8e6cf', fxVignette: 0.2 }, { pro: true });
add('print', 'old-woodcut', 'Old woodcut', 'woodcut', { size: 11, fxGrain: 0.2, fxVignette: 0.3, fxDust: 0.2 }, { pro: true });
add('print', 'magazine', 'Magazine print', 'cmyk', { size: 8, fxGrain: 0.06 });
add('print', 'neon-halftone', 'Neon halftone', 'halftone-color', { size: 11, sat: 1.6, fxBloom: 0.6, fxBloomSize: 0.6 });
add('print', 'duo-poster', 'Duotone poster', 'duotone', { ink: '#ffd84d', paper: '#17136b', p1: 0.5, fxHalftone: 0.35, fxGrain: 0.1 });
add('print', 'blue-ink', 'Ballpoint', 'crosshatch', { ink: '#1b2f8f', paper: '#f4f1e6', size: 7, contrast: 0.35, fxGrain: 0.1 });
add('print', 'stamp-red', 'Rubber stamp', 'stamp', { fxGrain: 0.2, fxDust: 0.25 });
add('print', 'xerox', 'Photocopied flyer', 'photocopy', { p3: 0.9, fxGrain: 0.15 });

// ----------------------------------------------------------------------------------------- art
add('art', 'oil-portrait', 'Oil on canvas', 'oil', { size: 14, p3: 0.7, fxVignette: 0.25, fxGrain: 0.06 });
add('art', 'water-sketch', 'Watercolor sketch', 'watercolor', { size: 13, p1: 0.7, p3: 0.9, fxGrain: 0.05 });
add('art', 'pencil-study', 'Pencil study', 'pencil', { size: 9, p2: 0.8, fxVignette: 0.12 });
add('art', 'ink-wash', 'Ink drawing', 'ink', { size: 9, p2: 0.45, fxGrain: 0.08 });
add('art', 'charcoal-life', 'Charcoal', 'charcoal', { size: 12, fxGrain: 0.15 }, { pro: true });
add('art', 'chalk-art', 'Chalk on board', 'chalk', { size: 10, fxVignette: 0.3 }, { pro: true });
add('art', 'cathedral', 'Cathedral window', 'stained', { size: 30, fxBloom: 0.6, fxBloomSize: 0.6, fxVignette: 0.4 }, { pro: true });
add('art', 'roman-mosaic', 'Roman mosaic', 'mosaic', { size: 14, p1: 0.3, p2: 0.5, sat: 1, bright: 0.15, fxGrain: 0.12, fxVignette: 0.2 });
add('art', 'seurat', 'Sunday afternoon', 'pointillism', { size: 10, p3: 0.7, fxGrain: 0.06 });
add('art', 'paper-layers', 'Cut paper', 'papercut', { p1: 6, p2: 0.9, fxGrain: 0.08 });
add('art', 'embroidery', 'Embroidery', 'stitch', { size: 14, contrast: 0.2, fxVignette: 0.15 });
add('art', 'brick-build', 'Brick build', 'bricks-toy', { size: 22, fxVignette: 0.2 });
add('art', 'architect', 'Architect’s plan', 'blueprint', { size: 9, p2: 1, fxGrain: 0.1, fxVignette: 0.25 });
add('art', 'liquid-metal', 'Liquid metal', 'chrome', { p1: 0.35, fxBloom: 0.4, fxVignette: 0.3 }, { pro: true });

// --------------------------------------------------------------------------------------- retro
add('retro', 'pixel-hero', 'Pixel hero', 'pixel', { size: 9, autoN: 14, p1: 0.5 });
add('retro', 'c64-loader', 'Home computer', 'c64', { size: 10, fxScan: 0.3, fxCurve: 0.2, fxVignette: 0.3 }, { pro: true });
add('retro', 'mac-1984', 'Desktop 1984', 'dither-atkinson', { size: 3, fxVignette: 0.1 });
add('retro', 'cga-dos', 'DOS game', 'dither-cga', { size: 4, fxScan: 0.25, fxCurve: 0.2 }, { pro: true });
add('retro', 'teletext', 'Teletext', 'quadrants', { colorMode: 'palette', palette: 'rgb3', size: 16, sat: 1.5, fxScan: 0.2, fxBloom: 0.3 });
add('retro', 'vhs-rental', 'Rental tape', 'vhs', { p1: 0.7, p2: 0.8, p3: 0.9, fxGrain: 0.2, fxVignette: 0.35, fxScan: 0.2, fxScanSize: 0.25 });
add('retro', 'super8', 'Home movie', 'oldprint', { p1: 0.3, p3: 0.8, fxGrain: 0.35, fxDust: 0.5, fxFlicker: 0.3, fxJitter: 0.15, fxVignette: 0.3 });
add('retro', 'polaroid', 'Instant photo', 'crossprocess', { p1: 0.7, fxFrame: 0.6, fxGrain: 0.15, fxVignette: 0.3, fxBloom: 0.2 });
add('retro', 'daguerreotype', 'Silver plate', 'bleach', { p1: 1, sat: 0, fxVignette: 0.6, fxGrain: 0.25, fxDust: 0.4, fxTint: 0.25, fxTintColor: '#b9a27a' });
add('retro', '3d-cinema', '3D cinema', 'anaglyph', { p1: 0.8, fxGrain: 0.12, fxVignette: 0.25 });
add('retro', 'thermal-cam', 'Thermal camera', 'thermal', { p1: 0.4, fxBlur: 0.15, fxScan: 0.12, fxNoise: 0.06 });

// -------------------------------------------------------------------------------------- glitch
add('glitch', 'signal-lost', 'Signal lost', 'slices', { p1: 0.6, p3: 0.6, fxSplit: 0.4, fxNoise: 0.12, fxScan: 0.25 });
add('glitch', 'cyber-split', 'Cyber split', 'rgbsplit', { p1: 0.7, p2: 0.5, fxBloom: 0.4, fxScan: 0.2, fxVignette: 0.3 });
add('glitch', 'moshed', 'Moshed', 'datamosh', { p1: 0.8, fxChroma: 0.3, fxGrain: 0.1 }, { pro: true });
add('glitch', 'sorted-sky', 'Melting light', 'pixelsort', { p1: 0.9, p2: 0.3, fxBloom: 0.25 }, { pro: true });
add('glitch', 'holo', 'Hologram', 'hologram', { fxBloom: 0.7, fxBloomSize: 0.6, fxScan: 0.3, fxFlicker: 0.2 }, { pro: true });
add('glitch', 'dead-channel', 'Dead channel', 'static', { p1: 0.5, p2: 0.7, fxScan: 0.3, fxCurve: 0.3, fxVignette: 0.5 });
add('glitch', 'broken-screen', 'Cracked screen', 'shatter', { p1: 0.3, p3: 0.9, fxSplit: 0.25, fxGlitch: 0.3 }, { pro: true });
add('glitch', 'corrupt', 'Corrupted file', 'brokenblocks', { p1: 0.7, p2: 0.6, fxGlitch: 0.5, fxPoster: 0.2 }, { pro: true });
add('glitch', 'ghost-tv', 'Ghost signal', 'badtv', { p1: 0.7, p3: 0.7, fxScan: 0.35, fxNoise: 0.12, fxBloom: 0.3 });

// --------------------------------------------------------------------------------------- dream
add('dream', 'soft-glow', 'Soft glow', 'dream', { p1: 0.6, p2: 1, fxVignette: 0.2, fxGrain: 0.08 });
add('dream', 'rainy-window', 'Rainy window', 'rain', { p1: 0.5, p2: 0.8, fxVignette: 0.3, fxBloom: 0.25 }, { pro: true });
add('dream', 'shower-glass', 'Privacy glass', 'fluted', { size: 24, p1: 0.45, p2: 0.3, fxBloom: 0.2 });
add('dream', 'underwater', 'Underwater', 'water', { p1: 0.7, p2: 0.8, fxTint: 0.3, fxTintColor: '#2bb5c9', fxVignette: 0.35, fxBloom: 0.25 });
add('dream', 'prism-light', 'Prism light', 'prism', { p1: 0.9, p2: 0.5, fxBloom: 0.35 }, { pro: true });
add('dream', 'miniature', 'Miniature world', 'tiltshift', { p1: 0.9, p2: 0.3, detail: 0.9, fxSharpen: 0.3 });
add('dream', 'mandala', 'Mandala', 'kaleido', { p1: 8, p2: 0.6, fxBloom: 0.3, fxVignette: 0.3 });
add('dream', 'vapor', 'Vaporwave', 'gradmap', { map: 'vaporwave', p1: 0.3, fxScan: 0.2, fxBloom: 0.5, fxChroma: 0.2, fxGrain: 0.1 });
add('dream', 'sunset-map', 'Sunset tones', 'gradmap', { map: 'synth-sunset', p1: 0.25, fxBloom: 0.35, fxGrain: 0.12, fxVignette: 0.25 });
add('dream', 'aura-haze', 'Aura haze', 'gradmap', { map: 'aura-cosmic', p1: 0.1, fxBlur: 0.35, fxBloom: 0.6, fxGrain: 0.2 });
add('dream', 'night-city', 'Neon city', 'neon', { p2: 1.2, fxBloom: 0.7, fxBloomSize: 0.7, fxChroma: 0.15 }, { pro: true });
add('dream', 'frost', 'Frosted', 'frosted', { p1: 0.7, p2: 0.5, p3: 0.8, fxBloom: 0.3 });

export const presetById = (id) => ART_PRESETS.find((p) => p.id === id) || null;

/** True when the preset, or the style it is built on, is for Pro. */
export const presetIsPro = (p) => !!p.pro || !!styleById(p.style)?.pro;

/** The settings after picking a preset: its style afresh, its own settings, and only its finish. */
export function withPreset(art, id) {
  const p = presetById(id);
  if (!p) return art;
  const d = artDefaults();
  const next = withStyle(art, p.style);
  for (const k of FX_KEYS) next[k] = d[k];
  Object.assign(next, p.set);
  next.preset = p.id;
  // A gradient named by a preset brings its colors with it next time the panel reads it.
  if (p.set.map) next.mapColors = [];
  return next;
}
