// Canvas size presets and curated scene presets (partial states merged onto defaults).

export const SIZE_PRESETS = [
  { group: 'Desktop', items: [
    { id: 'fhd', label: 'Full HD', w: 1920, h: 1080 },
    { id: 'qhd', label: 'QHD 1440p', w: 2560, h: 1440 },
    { id: '4k', label: '4K UHD', w: 3840, h: 2160 },
    { id: '5k', label: '5K', w: 5120, h: 2880 },
    { id: 'ultrawide', label: 'Ultrawide 21:9', w: 3440, h: 1440 },
    { id: 'macbook', label: 'MacBook Pro 14″', w: 3024, h: 1964 },
    { id: 'imac', label: 'iMac 24″', w: 4480, h: 2520 },
  ] },
  { group: 'Work', items: [
    { id: 'call', label: 'Zoom / Teams / Meet', w: 1920, h: 1080 },
    { id: 'slides', label: 'Slides 16:9 (4K)', w: 3840, h: 2160 },
    { id: 'linkedin', label: 'LinkedIn banner', w: 1584, h: 396 },
    { id: 'twitter', label: 'X / Twitter header', w: 1500, h: 500 },
    { id: 'youtube', label: 'YouTube thumbnail', w: 1280, h: 720 },
    { id: 'a4', label: 'A4 portrait (150 dpi)', w: 1754, h: 2480 },
  ] },
  { group: 'Mobile & social', items: [
    { id: 'iphone', label: 'iPhone Pro', w: 1179, h: 2556 },
    { id: 'android', label: 'Android QHD+', w: 1440, h: 3120 },
    { id: 'ipad', label: 'iPad Pro 12.9″', w: 2048, h: 2732 },
    { id: 'story', label: 'Story / Reel 9:16', w: 1080, h: 1920 },
    { id: 'igpost', label: 'Instagram 4:5', w: 1080, h: 1350 },
    { id: 'square', label: 'Square', w: 2048, h: 2048 },
  ] },
];

export const ALL_SIZES = SIZE_PRESETS.flatMap((g) => g.items);

const stops = (list) =>
  list.map(([pos, color, x = 0.5, y = 0.5]) => ({ pos, color, x, y }));

export const SCENE_PRESETS = [
  {
    id: 'velvet-dusk',
    name: 'Velvet Dusk',
    state: {},
  },
  {
    id: 'aurora',
    name: 'Aurora',
    state: {
      gradient: { space: 'oklch', stops: stops([[0, '#030a1a'], [0.35, '#0b3b5c'], [0.6, '#19c8a3'], [0.8, '#8cf2a8'], [1, '#b89cff']]) },
      shape: { mode: 'linear', angle: 100, zoom: 1.1, wrap: 'mirror', repeat: 1.3, tone: [[0, 0], [0.5, 0.35], [1, 1]] },
      distort: { warp: 0.4, warpScale: 0.9, warpDetail: 3, liquid: 0.3, flow: 0.25, waves: 0.4, wavesFreq: 1.2, wavesAngle: 0, seed: 21 },
      effects: { grain: 0.12, glow: 0.45, glowThreshold: 0.45, vignette: 0.35 },
      anim: { evolve: 1, drift: 0.2, cycle: 0, wavesSpeed: 1 },
    },
  },
  {
    id: 'liquid-chrome',
    name: 'Liquid Chrome',
    state: {
      gradient: { space: 'oklab', stops: stops([[0, '#0c0d10'], [0.25, '#5a5f6b'], [0.45, '#f4f6fb'], [0.62, '#8f96a6'], [0.8, '#1d2027'], [1, '#d7dbe4']]) },
      shape: { mode: 'noise', zoom: 1, noiseScale: 0.75, noiseDetail: 2, wrap: 'mirror', repeat: 1.8 },
      distort: { warp: 0.35, warpScale: 0.9, warpDetail: 2, liquid: 0.35, flow: 0.1, seed: 3 },
      effects: { grain: 0.08, glow: 0.35, glowThreshold: 0.7, chroma: 0.15, vignette: 0.3 },
      adjust: { contrast: 1.1 },
      anim: { evolve: 1, drift: 0.3 },
    },
  },
  {
    id: 'peach-mesh',
    name: 'Peach Mesh',
    state: {
      gradient: { stops: stops([[0, '#ffcfb3', 0.1, 0.15], [0.3, '#ff9eaa', 0.85, 0.2], [0.55, '#c9b6ff', 0.6, 0.55], [0.8, '#ffe8c2', 0.15, 0.85], [1, '#ff8f7a', 0.9, 0.9]]) },
      shape: { mode: 'mesh', meshSoftness: 1.4 },
      distort: { warp: 0.2, warpScale: 1.2, liquid: 0, seed: 11 },
      effects: { grain: 0.2, grainBlend: 'softLight', glow: 0, vignette: 0 },
      anim: { meshMotion: 0.35, evolve: 1, drift: 0.2 },
    },
  },
  {
    id: 'midnight-mesh',
    name: 'Midnight Mesh',
    state: {
      gradient: { stops: stops([[0, '#05030f', 0.15, 0.2], [0.25, '#1b0f4d', 0.7, 0.1], [0.5, '#5b21b6', 0.3, 0.7], [0.75, '#db2777', 0.85, 0.65], [1, '#0e1b4d', 0.55, 0.95]]) },
      shape: { mode: 'mesh', meshSoftness: 1.8 },
      distort: { warp: 0.3, warpScale: 1.3, warpDetail: 3, liquid: 0.15, flow: 0.2, seed: 42 },
      effects: { grain: 0.16, glow: 0.3, glowThreshold: 0.4, vignette: 0.35 },
      anim: { meshMotion: 0.3, evolve: 1 },
    },
  },
  {
    id: 'reeded-glass',
    name: 'Reeded Glass',
    state: {
      gradient: { stops: stops([[0, '#ff4d00', 0.2, 0.3], [0.35, '#ff2e93', 0.75, 0.25], [0.7, '#5b2eff', 0.35, 0.8], [1, '#00d4ff', 0.85, 0.85]]) },
      shape: { mode: 'mesh', meshSoftness: 1.5 },
      distort: { warp: 0.2, warpDetail: 2, liquid: 0, glass: 0.6, glassCount: 18, glassAngle: 0, glassLight: 0.45, seed: 5 },
      effects: { grain: 0.1, glow: 0.2, vignette: 0.15 },
      anim: { meshMotion: 0.3 },
    },
  },
  {
    id: 'neon-tokyo',
    name: 'Neon Tokyo',
    state: {
      gradient: { stops: stops([[0, '#07010f'], [0.3, '#ff1f8e'], [0.55, '#1a0540'], [0.8, '#00f0ff'], [1, '#07010f']]) },
      shape: { mode: 'conic', angle: -90, cy: 0.62, wrap: 'mirror', repeat: 2 },
      distort: { warp: 0.15, liquid: 0, swirl: 0.12, swirlRadius: 0.6, seed: 9 },
      effects: { grain: 0.1, glow: 0.6, glowThreshold: 0.35, glowRadius: 0.7, vignette: 0.45 },
      pattern: { type: 'scanlines', scale: 5, width: 0.35, opacity: 0.35, blend: 'multiply', color: '#000000' },
      anim: { rotate: 1, evolve: 1 },
    },
  },
  {
    id: 'holographic',
    name: 'Holographic',
    state: {
      gradient: { space: 'oklch', stops: stops([[0, '#ffc6f0'], [0.2, '#b5c7ff'], [0.4, '#a8fff0'], [0.6, '#fffab0'], [0.8, '#ffc4a8'], [1, '#d7b3ff']]) },
      shape: { mode: 'noise', noiseScale: 0.8, noiseDetail: 2, wrap: 'mirror', repeat: 2.2 },
      distort: { warp: 0.35, warpScale: 1, warpDetail: 2, liquid: 0.3, flow: 0.15, seed: 77 },
      effects: { grain: 0.1, chroma: 0.35, glitter: 0.25, glitterScale: 30, glitterSize: 1.1, glitterBrightness: 1.2, glow: 0.2, glowThreshold: 0.8, vignette: 0 },
      anim: { cycle: 1, evolve: 1 },
    },
  },
  {
    id: 'lava',
    name: 'Lava Lamp',
    state: {
      gradient: { stops: stops([[0, '#1a0000'], [0.4, '#b3160b'], [0.65, '#ff6a00'], [0.85, '#ffc93c'], [1, '#fff4d6']]) },
      shape: { mode: 'noise', noiseScale: 1.3, noiseDetail: 2, wrap: 'clamp', repeat: 1.2, tone: [[0, 0], [0.45, 0.2], [0.6, 0.8], [1, 1]] },
      distort: { warp: 0.5, warpScale: 0.8, warpDetail: 3, liquid: 0.5, flow: 0.2, seed: 13 },
      effects: { grain: 0.12, glow: 0.55, glowThreshold: 0.5, vignette: 0.4 },
      anim: { evolve: 1, drift: 0.35 },
    },
  },
  {
    id: 'topographic',
    name: 'Topographic',
    state: {
      gradient: { stops: stops([[0, '#1e3a2f'], [0.35, '#4f7a52'], [0.6, '#c9b77a'], [0.85, '#e8dcc0'], [1, '#fbf7ee']]) },
      shape: { mode: 'noise', noiseScale: 1.0, noiseDetail: 3 },
      distort: { warp: 0.2, warpScale: 1, warpDetail: 2, liquid: 0.15, flow: 0.1, seed: 58 },
      effects: { grain: 0.12, glow: 0, vignette: 0.2 },
      pattern: { type: 'contours', scale: 40, width: 0.2, opacity: 0.6, blend: 'softLight', color: '#ffffff' },
      anim: { evolve: 1, drift: 0.1 },
    },
  },
  {
    id: 'retro-sunset',
    name: 'Retro Sunset',
    state: {
      gradient: { easing: 'smooth', stops: stops([[0, '#2b1055'], [0.35, '#7c2a7a'], [0.6, '#ff5f6d'], [0.8, '#ffa36c'], [1, '#ffe29a']]) },
      shape: { mode: 'linear', angle: 90, wrap: 'clamp', bands: 9, feather: 0.12 },
      distort: { warp: 0.05, liquid: 0, waves: 0.12, wavesFreq: 1.5, wavesAngle: 0, seed: 1 },
      effects: { grain: 0.18, glow: 0.1, vignette: 0.3 },
      pattern: { type: 'halftone', scale: 9, width: 0.45, opacity: 0.3, blend: 'softLight', color: '#1a0633' },
      anim: { wavesSpeed: 1, evolve: 0, drift: 0 },
    },
  },
  {
    id: 'cosmic-glitter',
    name: 'Cosmic Glitter',
    state: {
      gradient: { stops: stops([[0, '#f3b8ff'], [0.15, '#6a3df0'], [0.45, '#140b3c'], [1, '#02010a']]) },
      shape: { mode: 'radial', cx: 0.62, cy: 0.38, zoom: 1.1, wrap: 'clamp' },
      distort: { warp: 0.3, warpScale: 1.6, warpDetail: 4, liquid: 0.25, flow: 0.3, seed: 99 },
      effects: { grain: 0.15, glitter: 0.35, glitterScale: 26, glitterSize: 1.2, glitterRays: 0.8, glitterTint: 0.4, glitterBrightness: 1.4, glow: 0.4, glowThreshold: 0.4, vignette: 0.35 },
      anim: { twinkle: 2, evolve: 1, drift: 0.15 },
    },
  },
  {
    id: 'silk',
    name: 'Champagne Silk',
    state: {
      gradient: { stops: stops([[0, '#3b2a1e'], [0.3, '#a8805a'], [0.5, '#f7e3c6'], [0.7, '#b8906a'], [1, '#2a1d14']]) },
      shape: { mode: 'linear', angle: 35, wrap: 'mirror', repeat: 2.2 },
      distort: { warp: 0.3, warpScale: 0.7, warpDetail: 2, liquid: 0.3, flow: 0.05, waves: 0.5, wavesFreq: 1.2, wavesAngle: 20, seed: 31 },
      effects: { grain: 0.08, glow: 0.35, glowThreshold: 0.6, vignette: 0.3 },
      anim: { evolve: 1, wavesSpeed: 1, drift: 0.15 },
    },
  },
  {
    id: 'mint-fog',
    name: 'Mint Fog',
    state: {
      gradient: { stops: stops([[0, '#e8fff5', 0.2, 0.25], [0.35, '#9ee6cf', 0.8, 0.3], [0.7, '#c9e4ff', 0.35, 0.75], [1, '#f6f3ff', 0.85, 0.85]]) },
      shape: { mode: 'mesh', meshSoftness: 1.2 },
      distort: { warp: 0.15, liquid: 0, seed: 4 },
      effects: { grain: 0.22, grainBlend: 'softLight', soft: 0.3, glow: 0, vignette: 0 },
      anim: { meshMotion: 0.3 },
    },
  },
  {
    id: 'kaleido-bloom',
    name: 'Kaleido Bloom',
    state: {
      gradient: { space: 'oklch', stops: stops([[0, '#12002b'], [0.3, '#ff3cac'], [0.55, '#784ba0'], [0.8, '#2b86c5'], [1, '#e0f7ff']]) },
      shape: { mode: 'noise', noiseScale: 2.2, noiseDetail: 3, wrap: 'mirror', repeat: 1.6 },
      distort: { kaleido: 8, warp: 0.2, warpDetail: 3, liquid: 0.3, flow: 0.2, seed: 17 },
      effects: { grain: 0.1, glow: 0.35, vignette: 0.5 },
      anim: { evolve: 1, drift: 0.25 },
    },
  },
  {
    id: 'ocean',
    name: 'Ocean Depth',
    state: {
      gradient: { stops: stops([[0, '#9ff3ff'], [0.25, '#1fa2c7'], [0.55, '#0a4a74'], [1, '#020c1f']]) },
      shape: { mode: 'radial', cx: 0.5, cy: 0.05, zoom: 1.4, wrap: 'clamp' },
      distort: { ripple: 0.35, rippleFreq: 4, warp: 0.25, warpScale: 1.6, warpDetail: 2, liquid: 0.15, flow: 0.1, seed: 64 },
      effects: { grain: 0.1, glow: 0.35, glowThreshold: 0.55, vignette: 0.3 },
      pattern: { type: 'contours', scale: 50, width: 0.05, opacity: 0.18, blend: 'screen', color: '#bff8ff' },
      anim: { rippleSpeed: 1, evolve: 1 },
    },
  },
  {
    id: 'paper',
    name: 'Risograph',
    state: {
      gradient: { easing: 'smooth', stops: stops([[0, '#f4efe6'], [0.4, '#ffb4a2'], [0.7, '#3d5afe'], [1, '#1b1b3a']]) },
      shape: { mode: 'curves', curveX: [[0, 0.2], [0.5, 0.7], [1, 0.4]], curveY: [[0, 0], [1, 1]], balance: 0.6 },
      distort: { warp: 0.15, liquid: 0, seed: 2 },
      effects: { grain: 0.22, grainSize: 1.5, grainBlend: 'overlay', grainMono: true, glow: 0, vignette: 0 },
      pattern: { type: 'halftone', scale: 7, width: 0.6, opacity: 0.35, blend: 'multiply', color: '#1b1b3a', rotation: 15 },
      adjust: { contrast: 1.05 },
    },
  },
  {
    id: 'candy-swirl',
    name: 'Candy Swirl',
    state: {
      gradient: { space: 'oklch', stops: stops([[0, '#ff9a9e'], [0.25, '#fecfef'], [0.5, '#a18cd1'], [0.75, '#84fab0'], [1, '#ff9a9e']]) },
      shape: { mode: 'spiral', twist: 2.2, wrap: 'repeat', repeat: 1 },
      distort: { swirl: 0.35, swirlRadius: 0.6, warp: 0.12, liquid: 0, seed: 8 },
      effects: { grain: 0.12, glow: 0.1, vignette: 0.15 },
      anim: { cycle: 1, rotate: 0 },
    },
  },
  {
    id: 'blueprint',
    name: 'Blueprint Grid',
    state: {
      gradient: { stops: stops([[0, '#0b1f3a'], [0.5, '#123d6b'], [1, '#1f6fb2']]) },
      shape: { mode: 'radial', cx: 0.3, cy: 0.3, zoom: 1.6, wrap: 'clamp' },
      distort: { warp: 0.1, liquid: 0, seed: 12 },
      effects: { grain: 0.08, glow: 0.2, vignette: 0.4 },
      pattern: { type: 'grid', scale: 40, width: 0.05, opacity: 0.25, blend: 'screen', color: '#8fc9ff' },
      anim: { evolve: 1, drift: 0.1 },
    },
  },
];
