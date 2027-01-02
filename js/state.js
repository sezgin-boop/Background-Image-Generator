// Document state: defaults, merging, a small store with undo/redo, and share-link encoding.

import { normalizeTracks } from './keyframes.js';

export const STATE_VERSION = 3;
export const MAX_PATTERN_LAYERS = 4;
export const MAX_ELEMENTS = 6;
export const MAX_LINES = 4;
export const ELEMENT_TYPES = ['orb', 'sun', 'blackhole', 'bubble', 'line', 'halo', 'particles', 'beams', 'blob', 'planet', 'sparks', 'streaks', 'shape3d', 'rings', 'pills', 'ribbon', 'fireworks'];
export const MAX_SHAPES = 16;
export const SHAPE_KINDS = ['line', 'arrow', 'rect', 'circle', 'corners', 'cross', 'polygon', 'star', 'squiggle', 'arc'];

/**
 * Drawn shapes (lines, boxes, circles, brackets…): outlines drawn over the background, clean or
 * hand-drawn. x, y: center (canvas uv). w, h: full width and height as a share of the canvas height.
 * width: stroke width in pixels at 1080p.
 */
export function defaultShape(kind = 'rect') {
  const base = {
    kind,
    on: true,
    x: 0.5,
    y: 0.5,
    w: 0.36,
    h: 0.24,
    rotation: 0,
    color: '#ffffff',
    opacity: 0.85,
    width: 2,
    glow: 0.25,
    sketch: 0,
    dash: 0,
    radius: 0,
    sides: 6,
    span: 270,
    waves: 3,
    corner: 0.22,
    gap: 0,
    anim: 'none',
    animCycles: 1,
    animAmount: 0.5,
    seed: 1,
  };
  switch (kind) {
    case 'line':
    case 'arrow':
      return { ...base, w: 0.5, h: 0.08 };
    case 'circle':
    case 'polygon':
    case 'star':
    case 'arc':
      return { ...base, w: 0.3, h: 0.3 };
    case 'corners':
      return { ...base, w: 0.5, h: 0.32, width: 1.6 };
    case 'cross':
      return { ...base, w: 0.06, h: 0.06, width: 1.4, gap: 0.2 };
    case 'squiggle':
      return { ...base, w: 0.5, h: 0.05 };
    default:
      return base;
  }
}

export const SHADOW_TYPES = ['palm', 'branch', 'monstera', 'window', 'blinds', 'shape', 'arch', 'lattice', 'stamp', 'picture'];
/** The detailed silhouettes a 'stamp' shadow can be (Renderer.STAMPS draws them). */
export const SHADOW_STAMPS = ['fern', 'pampas', 'eucalyptus', 'olive', 'banana', 'fanpalm', 'monstera', 'pothos', 'grass', 'ginkgo', 'tulips', 'bouquet', 'grille', 'lace', 'lamp', 'glass'];
export const SHADOW_SHAPES = ['hash', 'plus', 'circle', 'ring', 'star', 'bar', 'asterisk', 'triangle', 'pill', 'arch'];
export const MAX_SHADOWS = 6;

/**
 * Something casting a shadow over the design, as if the light came through leaves or a window:
 * a palm (fronds fanned from one base), a leafy branch, monstera leaves, window panes, blinds, an
 * arched window (or an arcade of arches), a garden trellis, a shape, a detailed silhouette (stamp:
 * a fern, pampas grass, tulips in a vase, a lamp…) or your own picture (asset). x, y: where it grows from (its base; a window's middle), 0-1 of the canvas. size: its
 * length as a share of the canvas height. blur: how soft its edge is (far from the wall: softer).
 * opacity: how dark it is. sway: how much it moves in the breeze, speed: gusts per loop. count:
 * fronds, leaves, panes, arches or a trellis's slats; spread: how far fronds fan out (a window or
 * an arch: its frame's width; a trellis: its slats' width); skew: a window's light falling at an
 * angle; leaf: leaf width.
 */
export function defaultShadow(type = 'palm') {
  const base = { type, on: true, x: 0.08, y: 0.02, size: 0.9, rotation: 150, blur: 0.02, opacity: 0.85, sway: 0.5, speed: 1, seed: 1, count: 3, spread: 0.5, skew: 0, leaf: 1, shape: 'hash' };
  switch (type) {
    case 'branch':
      return { ...base, count: 2, size: 0.8 };
    case 'monstera':
      return { ...base, count: 2, size: 0.75, rotation: 200, x: 0.9, y: 0.95 };
    case 'window':
      return { ...base, x: 0.55, y: 0.45, size: 1.1, rotation: -12, blur: 0.05, opacity: 0.7, sway: 0, count: 2, spread: 0.4, skew: 0.35 };
    case 'blinds':
      return { ...base, x: 0.5, y: 0.45, size: 1.2, rotation: -18, blur: 0.02, opacity: 0.6, sway: 0, count: 4, skew: 0.3 };
    case 'shape':
      return { ...base, x: 0.1, y: 0.85, size: 0.7, rotation: -8, blur: 0.05, opacity: 0.9, sway: 0.2, shape: 'hash' };
    case 'arch':
      return { ...base, x: 0.55, y: 0.45, size: 1.1, rotation: -10, blur: 0.04, opacity: 0.7, sway: 0, count: 1, spread: 0.3, skew: 0.3 };
    case 'lattice':
      return { ...base, x: 0.3, y: 0.7, size: 0.9, rotation: 0, blur: 0.03, opacity: 0.8, sway: 0.1, count: 5, spread: 0.4 };
    case 'stamp':
      return { ...base, x: 0.22, y: 0.6, size: 0.8, rotation: 12, blur: 0.02, opacity: 0.8, sway: 0.4, stamp: 'fern' };
    case 'picture':
      return { ...base, x: 0.5, y: 0.5, size: 0.8, rotation: 0, blur: 0.02, opacity: 0.8, sway: 0, asset: '' };
    default:
      return base;
  }
}

export function defaultPatternLayer(type = 'grid') {
  return {
    type,
    on: true,
    color: '#ffffff',
    blend: 'overlay',
    opacity: 0.3,
    scale: 32,
    aspect: 1,
    weight: 0.15,
    rotation: 0,
    offsetX: 0,
    offsetY: 0,
    subdiv: 0,
    minor: 0.35,
    dash: 0,
    // Grid marks: what sits where the lines of a grid would cross, and how big (a share of a cell).
    markShape: 'plus',
    markSize: 0.05,
    glow: 0,
    fade: 0,
    horizon: 0.55,
    scrollX: 0,
    scrollY: 0,
    spin: 0,
    pulse: 0,
    pulseSpeed: 1,
    warp: 0,
    warpScale: 1,
    warpSpeed: 1,
  };
}

/** Scene objects: each has its own position, size and motion, independent of the background. */
/**
 * One more piece of text on the design (a title, a name, a date, a small tag). x is where its left
 * edge, center or right edge sits (following its alignment) and y is its middle, both 0-1 of the
 * canvas; size is the letter height relative to the canvas height. pill puts it on a rounded
 * label in the bg color.
 */
export function defaultTextBlock() {
  return {
    content: 'Text', font: 'sans', weight: 600, italic: false, upper: false, size: 0.05, spacing: 0, lineHeight: 1.1,
    align: 'center', color: '#ffffff', pill: false, bg: '#111111', x: 0.5, y: 0.5, rotation: 0, opacity: 1,
  };
}

export function defaultElement(type = 'orb') {
  const common = {
    type,
    on: true,
    x: 0.5,
    y: 0.5,
    size: 0.2,
    opacity: 1,
    floatX: 0,
    floatY: 0,
    floatSpeed: 1,
    pulse: 0,
    pulseSpeed: 1,
    spin: 0,
  };
  switch (type) {
    case 'sun':
      return {
        ...common, style: 'sun', size: 0.16, glowSize: 0.35, glow: 0.8, softness: 0.01,
        rim: 0.6, rimWidth: 0.01, arc: 1, rimAngle: -90, flare: 0, rays: 0, raysAmount: 0, focus: 0, streak: 0, streakLength: 0.35, prism: 0.6,
        color: '#fff3d6', glowColor: '#ff7a2e', rimColor: '#ffd9a8',
      };
    case 'blackhole':
      return {
        ...common, size: 0.12, lens: 0.25, tilt: 0.05, extent: 5, ring: 1.9, brightness: 1.2,
        streaks: 9, doppler: 0.3, angle: 0, photon: 0.8, heat: 1, arcWidth: 0,
        color: '#ffe0a0', midColor: '#ff5a10', coolColor: '#5a0800',
      };
    case 'bubble':
      return {
        ...common, style: 'sphere', size: 0.2, squash: 1, lightAngle: -120, softness: 0.1,
        ball: 0.74, ballY: 0.52, ballShadow: 0.8, highlight: 0.6, wing: 0.8, wingWidth: 0.4, rimLight: 0.7, shade: 0.7, surround: 0.5,
        color: '#f3f5f7', shadowColor: '#4a5058', accent: '#9fd8ff',
      };
    case 'halo':
      return {
        ...common, size: 0.28, squash: 0.62, tilt: -18, head: 10, direction: 1, trail: 0.72, lead: 0.06,
        width: 0.004, spread: 0.35, glow: 1, brightness: 1.6, tailLevel: 0.5, drift: 0.06, outward: 0.6,
        color: '#ffffff', glowColor: '#dfe3ea', tailColor: '#9aa1ad',
      };
    case 'particles':
      return {
        ...common, size: 0.3, layout: 'ring', density: 40, spread: 0.14, dotSize: 0.3, arms: 3, twist: 1,
        brightness: 1.4, haze: 0.4, squash: 1, tilt: 0, twinkle: 2, flicker: 0.5, seed: 1, spin: 1,
        thickness: 0.05, backFade: 0.45, lean: 0, rim: 0, boxW: 0.8, boxH: 1, boxD: 0.35, yaw: 30, fold: 0, stream: 0.8, speed: 1,
        wave: 0, waveSize: 2.5, edgeTint: 0,
        color: '#ffffff', glowColor: '#8fb6ff', accent: '#ffc58a',
      };
    case 'sparks':
      // Specks rising from an emitter line; size is the emitter's width (1 = the canvas width).
      return {
        ...common, x: 0.5, y: 1.02, size: 1, count: 140, rise: 0.85, speed: 1, dotSize: 1, feather: 0.45, glow: 0.7, flare: 0.2,
        brightness: 1.2, sway: 0.02, wind: 0, depth: 0.6, haze: 0.35, shrink: 0.45, fade: 0.35, twinkle: 3, flicker: 0.45, seed: 1,
        color: '#fff2c8', glowColor: '#ff7a1c', accent: '#ffd08a',
      };
    case 'fireworks':
      // Shells bursting one after another; x, y is the middle of the sky they burst in, size a
      // shell's radius. life: how long one burns, as a share of the loop.
      return {
        ...common, y: 0.36, size: 0.3, style: 'mixed', count: 7, rays: 100, life: 0.36, trail: 0.45, fall: 0.55, width: 1, glow: 1,
        brightness: 1.5, spread: 0.7, spreadY: 0.28, crackle: 0.4, rockets: 0.7, glitter: 0.2, seed: 1,
        color: '#ffd27a', glowColor: '#ff5e8a', accent: '#7ab8ff',
      };
    case 'streaks':
      // Sharp blades of prism light in rows; size is the height of the area they fill (1 = the canvas).
      return {
        ...common, size: 0.95, count: 22, length: 0.46, width: 0.038, angle: 10, fan: 20, jitter: 10, bend: 0.1, sharpness: 0.7,
        dispersion: 1, haze: 0.3, brightness: 1.8, depth: 0.6, speed: 1, travel: 0.5, gap: 0.02, shimmer: 0.25, seed: 9,
        color: '#f4f6ff', glowColor: '#2a6bff', accent: '#ff9a45',
      };
    case 'shape3d':
      // A raymarched solid that refracts (glass), mirrors (chrome) or catches the light of the
      // design (clay). Angles in degrees; spin turns it around its own vertical axis.
      return {
        ...common, size: 0.22, shape: 'torus', material: 'glass', yaw: 25, tilt: 18, roll: 0, spin: 1, rock: 0, rockSpeed: 1, tumble: 0,
        perspective: 0.45, refraction: 0.85, reflection: 0.6, frost: 0.04, absorb: 0.25, lightAngle: 135, specular: 1.2, rim: 0.5,
        shadow: 0.3, thickness: 0.42, twist: 0, bumps: 0, iridescence: 0, seed: 3,
        color: '#dfe9ff', rimColor: '#ffffff', accent: '#9fc4ff',
      };
    case 'rings':
      // Rings of light, one or nested: size is the outer ring's radius, gap the space between rings
      // as a share of it. Each ring is a bright line whose glow falls inward (inner) and a little
      // outward (outer); arc limits them to part of the circle around arcAngle.
      return {
        ...common, size: 0.3, count: 5, gap: 0.16, squash: 1, rotation: 0, width: 0.0018, inner: 0.045, outer: 0.01,
        brightness: 1.1, arc: 1, arcAngle: -90, nest: 0, shrink: 0, ramp: 0.4, ends: 0, line: 1, innerGlow: 0.75, outerGlow: 0.35, warm: 0, flow: 0,
        color: '#f4fbff', glowColor: '#2f7bff', accent: '#ffd2b8',
      };
    case 'ribbon':
      // A ribbon of fine strands of light: across the canvas as a wave (size: half its length) or
      // around a ring (size: the radius). spread is half its thickness, twist how many times the
      // strands turn over along it (whole turns around a ring), dots draws them as rows of particles.
      // A ring can be left open (arc: how much of the circle is drawn, its gap at gapAngle, its ends
      // fraying), wind outward as a spiral, and have its particles orbit and twinkle. Across the canvas,
      // head turns it into a light trail: a bright head at one end, fading and spreading behind it.
      return {
        ...common, size: 1, mode: 'wave', strands: 18, spread: 0.07, twist: 1.5, width: 0.0011, wave: 0.07, waves: 1.6,
        wobble: 0, wobbleCount: 3, haze: 0.35, hazeSize: 0.05, dots: 0, dotCount: 260, brightness: 0.55, offset: 0,
        offsetAngle: 45, rotation: 0, depth: 0.5, fade: 0.85, wander: 0.3, dust: 0, flow: 1, waveSpeed: 1, phase: 0,
        arc: 1, gapAngle: 0, spiral: 0, fray: 0.5, orbit: 0, twinkle: 0, head: 0,
        color: '#f3e8ff', glowColor: '#9a6bff', accent: '#5b2bd6',
      };
    case 'pills':
      // Glass pills stacked one over another: size is a pill's width (share of the canvas height),
      // height its height as a share of that, step how far apart they are as a share of their height.
      return {
        ...common, size: 0.38, count: 6, height: 0.405, depth: 0.034, shelf: 0.18, step: 0.81, taper: 0.1, corner: 1, rotation: 0,
        lightPos: 0.43, lightSoft: 0.26, slant: 0.25, core: 0.66, fall: 0.1, sweep: 0, sweepSpeed: 1, glow: 0.03, glowSize: 0.005, rim: 1,
        reflections: 0.5, body: 0.95, shade: 0, pale: 0, sway: 0, swaySpeed: 1,
        color: '#d9d9d9', glowColor: '#ffffff', accent: '#969696',
      };
    case 'beams':
      return {
        ...common, x: 0.5, y: -0.08, size: 1.2, angle: 90, spread: 32, count: 7, sharpness: 0.5,
        fog: 0.5, fogScale: 3, brightness: 0.9, falloff: 1.2, dust: 0.4, glow: 0.3, soften: 0, speed: 1, seed: 1,
        color: '#fff1d6', hazeColor: '#9fb8ff', glowColor: '#fff8ea',
      };
    case 'blob':
      return {
        ...common, size: 0.2, blobs: 3, gooey: 0.35, wobble: 0.3, orbit: 0.55, reflect: 0.35, bands: 1,
        horizon: 0, highlight: 1, rim: 0.6, shadow: 0.35, depth: 0.6, angle: 0, morph: 1, seed: 1,
        color: '#eef3fb', shadowColor: '#2c313b', rimColor: '#a9d4ff',
      };
    case 'planet':
      return {
        ...common, size: 0.26, style: 'swirl', scale: 1, swirl: 0.8, wobble: 0, lightAngle: -135, lightSide: 0.55,
        rim: 0.8, atmosphere: 0.3, tilt: -12, gap: 0, gapPos: 0, dotSize: 0.4, fan: 1, gloss: 0.4, reflect: 0, flow: 1, ribbons: 1, seed: 1,
        color: '#e8eef7', shadowColor: '#2a3346', rimColor: '#cfe3ff',
      };
    case 'line':
      return {
        ...common, x: 0, y: 0, size: 0.004, core: 1,
        points: [[-0.05, 0.14], [0.3, 0.42], [0.16, 0.57], [0.6, 0.67], [1.05, 0.82]],
        glow: 0.02, rimWidth: 0.012, haze: 0.22, hazeSide: 1, hazeFalloff: 1, reach: 0.5,
        peak: 0.45, fadeIn: 0.35, fadeOut: 1, intensity: 1.2, rimAmount: 0.8, hazeAmount: 0.5,
        sway: 0, swaySpeed: 1, peakSwing: 0, rainbow: 0,
        // Fill: a color laid over one side of the line (0 off), with a soft edge, fading out past fillReach.
        fill: 0, fillSoft: 0.04, fillReach: 0, fillSide: 1, fillColor: '#101018',
        color: '#fff8f0', rimColor: '#ff7a3a', hazeColor: '#6aa8e8',
      };
    default:
      return {
        ...common, type: 'orb', size: 0.16, strength: 1.2, curve: 0.8, squash: 1, dispersion: 0,
        light: 0.35, shadow: 0.4, rim: 0.2, tint: 0, edge: 0, color: '#ffffff', rimColor: '#ffffff',
      };
  }
}

export function defaultState() {
  return {
    version: STATE_VERSION,
    name: 'Untitled',
    preset: '',
    palette: '',
    variation: '',
    output: 'motion',
    // frame: how a wide design sits on a tall canvas (Renderer.frameFit): 'auto', 'fit' or 'fill'.
    canvas: { preset: 'fhd', width: 1920, height: 1080, frame: 'auto' },
    gradient: {
      space: 'oklab',
      easing: 'linear',
      stops: [
        { pos: 0, color: '#0b0620', x: 0.12, y: 0.18 },
        { pos: 0.34, color: '#3a1c8c', x: 0.82, y: 0.2 },
        { pos: 0.66, color: '#ff5e8a', x: 0.28, y: 0.82 },
        { pos: 1, color: '#ffd7a8', x: 0.86, y: 0.84 },
      ],
    },
    shape: {
      mode: 'curves',
      angle: 0,
      cx: 0.5,
      cy: 0.5,
      focalX: 0,
      focalY: 0,
      zoom: 1,
      twist: 1.5,
      combine: 'average',
      balance: 0.5,
      curveX: [[0, 0], [0.55, 0.75], [1, 1]],
      curveY: [[0, 0.1], [0.45, 0.9], [1, 0.35]],
      tone: [[0, 0], [1, 1]],
      curveSmooth: true,
      bendX: 0,
      bendY: 0,
      xAmount: 1,
      xRepeat: 1,
      xShift: 0,
      yAmount: 1,
      yRepeat: 1,
      yShift: 0,
      wrap: 'mirror',
      repeat: 1,
      offset: 0,
      bands: 0,
      feather: 0.35,
      meshSoftness: 1.6,
      // Pools mode: soft round pools of color (center, size as a share of the canvas height).
      pools: [{ x: 0.2, y: 0.32, size: 0.22 }, { x: 0.78, y: 0.56, size: 0.32 }, { x: 0.3, y: 0.74, size: 0.15 }],
      noiseScale: 1.6,
      noiseDetail: 4,
    },
    // Settings of the style modes (Sky, Aurora, Flow, Retro), kept per style so switching back
    // finds them as they were.
    style: {
      sky: { scale: 0.45, warp: 0.5, wind: 0.4, speed: 1, direction: 'right', cover: 0.5, horizon: 0.5, softness: 0.5 },
      aurora: { scale: 0.45, fold: 0.6, drift: 0.4, speed: 1, direction: 'up', height: 0.5, stars: 0.6, position: 0.5 },
      flow: { scale: 0.5, distortion: 0.6, swirl: 0.1, speed: 1 },
      retro: { size: 0.55, softness: 0.6 },
    mist: { ranges: 5, horizon: 0.42, peaks: 0.55, sharpness: 0.35, haze: 0.6, sun: 0.5, sunX: 0.68, drift: 0.3 },
    watercolor: { size: 0.35, wetness: 0.5, pigment: 0.8, speed: 1, edges: 0.5, blooms: 0.3, granulation: 0.3, wash: 'wet', tooth: 0.5, warmth: 0.3, form: 'wash', petals: 5, petal: 'pointed', center: '#4d4a30', centerMix: 0, stamens: 0, slender: 0, under: 0, buds: 0, spread: 0 },
    silk: { folds: 0.3, depth: 0.55, drape: 0.4, speed: 1, angle: 20, gather: 0.25, closeup: 0.2, light: -40, lustre: 0.6, highlights: 0.6, weave: 0.15 },
    skyline: { height: 0.5, density: 0.5, windows: 0.4, twinkle: 1, horizon: 0.7, haze: 0.5, sun: 0.4, sunX: 0.3, water: 0.6, rows: 3, city: 'downtown' },
    folds: { sheets: 2, bend: 0.5, wave: 0.4, angle: -30, softness: 0.4, rim: 0.6, shadow: 0.6, sheen: 0.4, depth: 0.6, spacing: 0.4, offset: 0, speed: 1 },
    seascape: { horizon: 0.32, haze: 0.5, waves: 0.5, glints: 0, length: 0.5, angle: -25, softness: 0.5, washes: 0.6, speed: 1 },
    grunge: { surface: 'stained', scale: 0.5, contrast: 0.5, grain: 0.4, grit: 0.4, specks: 0.15, scratches: 0, relief: 0.3, light: 120, fade: 0, angle: 90, position: 0, burn: 0.2, detail: 0.5, warp: 0.4, speed: 1, glow: 0, lines: 0.5, turn: 0, spots: 0.3, drift: 1 },
    blooms: { layout: 'meadow', count: 6, size: 1, softness: 0.4, swirl: 0.3, drift: 1, petals: 8, stems: 0.8, tilt: 0.5, seed: 3, variety: 0.6, heart: 1, shiftX: 0, shiftY: 0, spread: 1, speed: 0, sway: 1, bokeh: 0.5 },
    linefield: { layout: 'waves', cell: 22, length: 0.75, weight: 2.2, intensity: 1, drift: 1, shiftX: 0, shiftY: 0, size: 1, bands: 3, bend: 1, contrast: 1, follow: 0.3, width: 1, glow: 1, cx: 0.5, cy: 0.5, rows: 1, jitter: 0, speed: 1 },
    // Dune: sand under wind (waves, a crest against the sky, layers in mist, ripples close up).
    dune: { layout: 'waves', size: 1, softness: 0.6, drift: 1, wind: 60, lines: 0.6, fine: 1, light: 60, seed: 3, height: 0.5, contrast: 1, sharp: 0.5, tone: 1, creep: 0, sand: 0, gust: 1, haze: 0, count: 2.2, bend: 1, flow: 1, veins: 0, shift: 0, sun: 0, sunX: 0.5, sunY: 0.3, sunSize: 0.12, faces: 0, spine: 0, valley: 0 },
    storm: { layout: 'clouds', size: 1, turbulence: 1, boil: 1, wind: 20, drift: 0, cover: 0.6, contrast: 1, seed: 3, horizon: 0.72, glow: 0.8, mist: 0, strikes: 3, flash: 1, flashSize: 0.3, hold: 0, bolt: 0, boltX: 0.5, forks: 3, jag: 1, boltWidth: 1, wander: 0.3, timing: 0.985, rain: 0, rainSpeed: 1, rainLength: 1, slant: 12, tone: 0, boltKind: 'strike', live: 1, writhe: 0.3, moon: 0, moonX: 0.5, moonY: 0.3, moonSize: 0.06, swirl: 0, shafts: 0, funnel: 0, funnelX: 0.5 },
    // Afterlight: soft glows in space (a planet's edge, an eclipse, a swirl, ridges, a crossing, a tide, clouds, a veil).
    afterlight: { layout: 'planet', size: 1, spread: 1, softness: 0.5, cx: 0.5, cy: 0.5, tilt: 0, squash: 1, light: 1, core: 1, warm: 1, ember: 1, accent: 1, haze: 0.6, stars: 0.3, dust: 0, star: 0, starX: 0.5, starY: 0.3, starSize: 1, flow: 1, twinkle: 1, bend: 1, count: 2, height: 1, echo: 0, sweep: 0, seed: 3 },
    // Garden: flowers through a lens (a daisy out of focus, a flower of glass, a hillside, dusk, a prism, orchids, buds, crystal, rain on a window).
    garden: { layout: 'memory', flower: 'own', size: 1, focus: 1, bloom: 1, camera: 1, cx: 0.5, cy: 0.5, through: 1, shade: 1, turn: 0, fringe: 1, sway: 1, drops: 1, dust: 0, seed: 3 },
    // Soft flame: a soft shape of light (plume, ribbons, wave, bloom, tongues) melted by a slow warp.
    flame: { layout: 'plume', size: 1, softness: 0.5, turbulence: 1, detail: 1.2, stretch: 2, lean: 0, width: 0.3, seed: 3, cx: 0.5, cy: 0.5, contrast: 1, vary: 0.3, count: 3, reach: 1, sway: 1, flow: 1, spray: 0 },
    dither: { layout: 'ribbon', cell: 3, matrix: 8, intensity: 1, drift: 1, shiftX: 0, shiftY: 0, size: 1, width: 1, glow: 1, third: 0, waves: 4, speed: 1, pulses: 0, pulse: 0.38, pulseX: 0.75, pulseY: 0.8 },
    analog: { surface: 'cyanotype', scale: 0.5, contrast: 0.6, grain: 0.5, detail: 0.5, warp: 0.4, streaks: 0.5, dust: 0.3, scratches: 0.2, leak: 0, border: 0, turn: 0, spread: 0.5, position: 0, angle: -90, speed: 1, flicker: 1, specks: 0, tape: 0 },
    sheet: { form: 'crumpled', paper: 'smooth', wrinkles: 0.6, size: 0.5, folds: 3, sheets: 4, tear: 0.6, edges: 0.6, light: 120, contrast: 0.5, grain: 0.5, fibres: 0.4, specks: 0.2, age: 0, angle: 90, spread: 0.8, position: 0, shadow: 0.6, variety: 0.5, speed: 1 },
    paper: { layout: 'waves', sheets: 6, wave: 0.6, detail: 0.3, angle: 0, shadow: 0.6, softness: 0.35, depth: 0.4, light: 90, edge: 0.6, fibres: 0.5, rough: 0.3, spread: 0.8, position: 0, variety: 0.5, speed: 1 },
    relief: { layout: 'wells', slab: 'interlock', form: 'raised', scale: 0.45, angle: 0, width: 0.5, depth: 0.6, round: 0.7, light: 90, height: 0.25, gloss: 0.6, warm: 0.7, falloff: 0.4, sweep: 0, glow: 0, swing: 0.3, flow: 0, speed: 1 },
    ocean: { layout: 'coast', scale: 0.5, land: 0.45, detail: 0.6, angle: -30, shallows: 0.45, surf: 0.6, waves: 0.5, sparkle: 0.3, relief: 0.5, clouds: 0, mottle: 0, specks: 0, contours: 0, speed: 1 },
    },
    distort: {
      warp: 0.32,
      warpScale: 1.2,
      warpDetail: 3,
      liquid: 0.12,
      flow: 0.35,
      warpStretch: 0,
      warpStretchAngle: 90,
      burst: 0,
      burstSpikes: 12,
      burstSharp: 0.5,
      swirl: 0,
      swirlRadius: 0.45,
      waves: 0,
      wavesFreq: 3,
      wavesAngle: 0,
      ripple: 0,
      rippleFreq: 6,
      kaleido: 0,
      kaleidoAngle: 0,
      pixelate: 0,
      mirror: 'off',
      mirrorPos: 0.5,
      mirrorStretch: 1,
      mirrorAngle: 0,
      blur: 0,
      blurFocus: 0,
      motionBlur: 0,
      motionAngle: 30,
      motionMode: 'line',
      motionX: 0.5,
      motionY: 0.5,
      seed: 7,
    },
    glass: {
      style: 'none',
      strength: 0.6,
      count: 24,
      angle: 0,
      curve: 0.5,
      light: 0.3,
      shadow: 0.15,
      frost: 0,
      dispersion: 0,
      irregular: 0,
      wave: 0.4,
      drift: 0,
      tilt: 0,
      spire: 0,
      slideSpeed: 0,
      sway: 0,
      swayCycles: 1,
      size: 0.25,
      maskShape: 'none',
      maskX: 0.5,
      maskY: 0.5,
      maskW: 1,
      maskH: 0.62,
      maskRadius: 0.06,
      maskAngle: 0,
      maskFeather: 0,
      maskInvert: false,
      maskBlur: 0,
      maskTint: 0,
      maskTintColor: '#ffffff',
      maskRim: 0,
      maskRimColor: '#ffffff',
      maskShadow: 0,
      maskSheen: 0,
      maskBevel: 0.04,
      maskRefract: 0,
    },
    effects: {
      grain: 0.14,
      grainSize: 1,
      grainMono: true,
      grainBlend: 'overlay',
      grainAnimated: true,
      grainFps: 24,
      soft: 0,
      glow: 0.15,
      glowThreshold: 0.55,
      glowRadius: 0.5,
      chroma: 0,
      vignette: 0.2,
      vignetteSoft: 0.6,
      vignetteShape: 'round',
      vignetteRound: 0.35,
      dither: 0,
      ditherScale: 2,
      stipple: 0,
      stippleSize: 1,
      stippleContrast: 0,
      // CRT screen: the phosphor mask (dots, grille, slot or lcd) and its triad size in 1080p pixels,
      // scanlines, glow (bright parts fill the mask's gaps), color fringe, curved glass, moire
      // (the mask bends in waves, like a photographed screen) and a bright band rolling down.
      crt: 0,
      crtMask: 'dots',
      crtSize: 6,
      crtScan: 0.35,
      crtGlow: 0.5,
      crtFringe: 0.2,
      crtCurve: 0,
      crtMoire: 0,
      crtRoll: 0,
    },
    // A texture over everything: paper, crumpled paper, scratches, dust, old film, canvas or plaster.
    // marks: which scratches and specks show (light, dark or both); tint: how much the design takes
    // the paper's color; light: where the light falls from on creases and threads (degrees).
    // Motion: flicker (how many times a second it is scattered anew, 0: still), drift (it glides
    // round in a slow circle, driftCycles times per loop), shake (it jitters like film in a
    // projector) and pulse (it fades in and out, pulseCycles times per loop).
    texture: {
      type: 'none', amount: 0.6, scale: 1, marks: 'light', tint: 0, color: '#f3e9d6', light: 135, seed: 1,
      flicker: 0, drift: 0, driftCycles: 1, shake: 0, pulse: 0, pulseCycles: 1,
    },
    glitter: {
      amount: 0,
      shape: 'star',
      color: '#ffffff',
      tint: 0.35,
      spacing: 36,
      size: 1.4,
      variation: 0.6,
      rays: 0.6,
      angle: 0,
      brightness: 1,
      twinkle: 2,
      flicker: 1,
    },
    patterns: [],
    // Shadows cast over the design (leaves, a window, a shape): shadow color, how dark full shadow
    // is (strength), a tint for the lit parts (light, glow) and up to six things casting them.
    shadows: { on: false, color: '#1e222b', strength: 0.55, light: '#fff6ea', glow: 0, items: [] },
    elements: [],
    // The frame shape (width / height) the objects were placed in, kept centred whatever the canvas
    // (0: across the canvas itself). Lets a phone-wallpaper layout keep its shape on a wide canvas.
    objectFrame: 0,
    shapes: [],
    tracks: [],
    image: {
      on: false,
      asset: '',
      name: '',
      fit: 'cover',
      x: 0.5,
      y: 0.5,
      scale: 1,
      rotation: 0,
      opacity: 1,
      blend: 'normal',
      place: 'behind',
      distort: false,
      colorize: 0,
      fill: false,
      tint: '#ffffff',
      // Colors picked out of the picture that can be recolored (see recolor below): '' for none.
      recolorFrom: ['', ''],
    },
    // What the picture's recolorable colors become (image.recolorFrom): its flowers and its
    // background, say. '' leaves the picture as it is.
    recolor: { flower: '', ground: '' },
    text: {
      on: false,
      content: 'Hueloop',
      font: 'sans',
      weight: 700,
      italic: false,
      upper: false,
      size: 0.14,
      spacing: 0,
      lineHeight: 1.1,
      align: 'center',
      color: '#ffffff',
      glow: 0,
      glowColor: '#ffffff',
      x: 0.5,
      y: 0.5,
      rotation: 0,
      opacity: 1,
      blend: 'normal',
      place: 'over',
      distort: false,
      // Never wider than the canvas: it is drawn smaller where it would be cut off.
      fit: false,
      // More text (titles, names, dates, labels): each block has its own words, font, size, color and place.
      blocks: [],
    },
    dots: {
      on: false,
      layout: 'grid',
      shape: 'circle',
      colorMode: 'solid',
      color: '#ffffff',
      blend: 'screen',
      opacity: 0.8,
      spacing: 26,
      aspect: 1,
      size: 0.32,
      sizeVar: 0,
      jitter: 0,
      density: 1,
      rotation: 0,
      offsetX: 0,
      offsetY: 0,
      softness: 0.1,
      halftone: 0,
      invert: false,
      matte: 0,
      // Paper: the space between the dots is this color, so the background shows only through
      // the dots (a print: ink on paper).
      paper: false,
      paperColor: '#f6f1e7',
      fade: 0,
      flicker: 0,
      flickerSpeed: 2,
      wave: 0,
      waveFreq: 3,
      waveSpeed: 1,
      scrollX: 0,
      scrollY: 0,
      warp: 0,
      warpScale: 1,
      warpSpeed: 1,
      // Wave edge: dots only below (or above) a moving wavy line, like a sound wave.
      edge: 'none',
      edgeLevel: 0.5,
      edgeHeight: 0.08,
      edgeDetail: 3,
      edgeSpeed: 1,
      edgeSoft: 0.2,
    },
    adjust: {
      exposure: 0,
      contrast: 1,
      brightness: 0,
      saturation: 1,
      hue: 0,
      temperature: 0,
      split: 0,
      splitBalance: 0,
      shadowTint: '#1d6b8a',
      highlightTint: '#ffb070',
    },
    anim: {
      duration: 12,
      keyBounce: true,
      cycle: 0,
      rotate: 0,
      evolve: 1,
      drift: 0.25,
      meshMotion: 0.2,
      wavesSpeed: 1,
      rippleSpeed: 1,
      hueCycle: 0,
      sway: 0,
      swaySpeed: 1,
      curveScrollX: 0,
      curveScrollY: 0,
      curveWave: 0,
      curveWaveFreq: 2,
      curveWaveSpeed: 1,
      pace: 0,
      paceCycles: 1,
    },
  };
}

export const clone = (v) => (typeof structuredClone === 'function' ? structuredClone(v) : JSON.parse(JSON.stringify(v)));

const isObj = (v) => v && typeof v === 'object' && !Array.isArray(v);

/** Deep-merge `patch` onto `base` (arrays replace). Unknown keys are dropped. */
export function mergeInto(base, patch) {
  if (!isObj(patch)) return base;
  for (const key of Object.keys(base)) {
    if (!(key in patch)) continue;
    const pv = patch[key];
    if (isObj(base[key]) && isObj(pv)) mergeInto(base[key], pv);
    else if (Array.isArray(base[key]) && Array.isArray(pv)) base[key] = clone(pv);
    else if (typeof pv === typeof base[key]) base[key] = pv;
  }
  return base;
}

/** Move version-1 fields (single pattern, glass/glitter inside distort/effects) to their v2 homes. */
function migrate(partial) {
  const p = clone(partial || {});
  if (isObj(p.pattern) && !Array.isArray(p.patterns)) {
    const old = p.pattern;
    p.patterns = old.type && old.type !== 'none'
      ? [{ type: old.type, color: old.color, blend: old.blend, opacity: old.opacity, scale: old.scale, weight: old.width, rotation: old.rotation }]
      : [];
  }
  const d = p.distort || {};
  if ('glass' in d && typeof d.glass === 'number') {
    p.glass = {
      style: d.glass > 0 ? 'ribs' : 'none',
      strength: d.glass > 0 ? d.glass : 0.6,
      count: d.glassCount,
      angle: d.glassAngle,
      light: d.glassLight,
      ...(isObj(p.glass) ? p.glass : {}),
    };
  }
  const e = p.effects || {};
  if ('glitter' in e && typeof e.glitter === 'number') {
    p.glitter = {
      amount: e.glitter,
      spacing: e.glitterScale,
      size: e.glitterSize,
      rays: e.glitterRays,
      tint: e.glitterTint,
      brightness: e.glitterBrightness,
      twinkle: p.anim?.twinkle,
      ...(isObj(p.glitter) ? p.glitter : {}),
    };
  }
  // v3: the orb glass style became a free-standing lens object with its own position.
  if (isObj(p.glass) && p.glass.style === 'orb') {
    const g = p.glass;
    const sh = p.shape || {};
    p.elements = [
      {
        type: 'orb',
        x: sh.cx ?? 0.5,
        y: sh.cy ?? 0.5,
        size: g.size ?? 0.25,
        strength: g.strength ?? 0.6,
        curve: g.curve ?? 0.5,
        light: g.light ?? 0.3,
        shadow: g.shadow ?? 0.15,
        dispersion: g.dispersion ?? 0,
      },
      ...(Array.isArray(p.elements) ? p.elements : []),
    ];
    p.glass = { ...g, style: 'none' };
  }
  for (const obj of [p.glass, p.glitter]) {
    if (!isObj(obj)) continue;
    for (const k of Object.keys(obj)) if (obj[k] === undefined) delete obj[k];
  }
  return p;
}

/** Build a complete, valid state from any partial object (presets, imports, share links). */
export function hydrate(partial) {
  const src = migrate(partial);
  const s = mergeInto(defaultState(), src);
  const stops = (s.gradient.stops || []).filter((st) => st && typeof st.color === 'string').slice(0, 16);
  s.gradient.stops = stops.length >= 2 ? stops : defaultState().gradient.stops;
  s.gradient.stops.forEach((st, i, arr) => {
    st.pos = Number.isFinite(st.pos) ? Math.min(1, Math.max(0, st.pos)) : i / (arr.length - 1);
    st.x = Number.isFinite(st.x) ? st.x : 0.2 + 0.6 * ((i * 0.618) % 1);
    st.y = Number.isFinite(st.y) ? st.y : 0.2 + 0.6 * ((i * 0.382 + 0.3) % 1);
  });
  s.patterns = (Array.isArray(s.patterns) ? s.patterns : [])
    .filter(isObj)
    .slice(0, MAX_PATTERN_LAYERS)
    .map((l) => mergeInto(defaultPatternLayer(l.type || 'grid'), l));
  let lines = 0;
  s.elements = (Array.isArray(s.elements) ? s.elements : [])
    .filter((el) => isObj(el) && ELEMENT_TYPES.includes(el.type))
    .filter((el) => el.type !== 'line' || ++lines <= MAX_LINES)
    .slice(0, MAX_ELEMENTS)
    .map((el) => {
      const e = mergeInto(defaultElement(el.type), el);
      if (e.type === 'line') {
        const pts = (Array.isArray(e.points) ? e.points : []).filter((pt) => Array.isArray(pt) && pt.length >= 2 && pt.every(Number.isFinite)).slice(0, 8);
        e.points = pts.length >= 2 ? pts.map(([x, y]) => [x, y]) : defaultElement('line').points;
      }
      return e;
    });
  s.shadows.items = (Array.isArray(s.shadows.items) ? s.shadows.items : [])
    .filter((it) => isObj(it) && SHADOW_TYPES.includes(it.type))
    .slice(0, MAX_SHADOWS)
    .map((it) => {
      const o = mergeInto(defaultShadow(it.type), it);
      if (!SHADOW_SHAPES.includes(o.shape)) o.shape = 'hash';
      if (o.type === 'stamp' && !SHADOW_STAMPS.includes(o.stamp)) o.stamp = 'fern';
      if (o.type === 'picture' && !(typeof o.asset === 'string' && /^[\w-]{0,64}$/.test(o.asset))) o.asset = '';
      return o;
    });
  s.shapes = (Array.isArray(s.shapes) ? s.shapes : [])
    .filter((sh) => isObj(sh) && SHAPE_KINDS.includes(sh.kind))
    .slice(0, MAX_SHAPES)
    .map((sh) => mergeInto(defaultShape(sh.kind), sh));
  s.tracks = normalizeTracks(s.tracks);
  // Image and text layers: an asset id is a short token, never a URL; text is capped.
  if (!/^img-[a-z0-9-]{1,40}$/.test(s.image.asset)) s.image.asset = '';
  s.image.name = s.image.name.slice(0, 80);
  const hex6 = (v) => (typeof v === 'string' && /^#[0-9a-f]{6}$/i.test(v) ? v : '');
  s.image.recolorFrom = [0, 1].map((k) => hex6(s.image.recolorFrom?.[k]));
  s.recolor.flower = hex6(s.recolor.flower);
  s.recolor.ground = hex6(s.recolor.ground);
  s.text.content = s.text.content.slice(0, 400);
  if (s.image.place !== 'over') s.image.place = 'behind';
  if (s.text.place !== 'behind') s.text.place = 'over';
  if (s.output !== 'still') s.output = 'motion';
  s.canvas.width = Math.max(16, Math.min(8192, Math.round(s.canvas.width)));
  s.canvas.height = Math.max(16, Math.min(8192, Math.round(s.canvas.height)));
  if (!['auto', 'fit', 'fill'].includes(s.canvas.frame)) s.canvas.frame = 'auto';
  s.version = STATE_VERSION;
  return s;
}

export function getPath(obj, path) {
  return path.split('.').reduce((o, k) => (o == null ? o : o[k]), obj);
}

export function setPath(obj, path, value) {
  const keys = path.split('.');
  const last = keys.pop();
  const target = keys.reduce((o, k) => o[k], obj);
  target[last] = value;
}

/**
 * Store: holds the current state, notifies listeners and keeps an undo history.
 * `set` mutates live (for smooth dragging); `commit` snapshots into history.
 */
export class Store {
  constructor(initial) {
    this.state = hydrate(initial);
    this.listeners = new Set();
    this.past = [];
    this.future = [];
    this.lastSnapshot = JSON.stringify(this.state);
    this.commitTimer = null;
  }

  /** The document as it looks at the current time (keyframes applied). */
  view() {
    return this.keys ? this.keys.display() : this.state;
  }

  subscribe(fn) {
    this.listeners.add(fn);
    return () => this.listeners.delete(fn);
  }

  emit(info) {
    this.rev = (this.rev || 0) + 1;
    for (const fn of this.listeners) fn(this.state, info);
  }

  /**
   * Update one path. `commit` = true stores an undo step (debounced). When the path is animated,
   * `keyHook` (set by the keyframe controller) writes a key at the current time instead.
   */
  set(path, value, { commit = true } = {}) {
    if (this.keyHook?.(path, value)) {
      this.emit({ path: 'tracks' });
    } else {
      setPath(this.state, path, value);
      this.emit({ path });
    }
    if (commit) this.scheduleCommit();
  }

  /** Update several paths at once (e.g. x and y of a dragged object) with one notification. */
  setMany(entries, { commit = true, path = '*' } = {}) {
    for (const [p, v] of Object.entries(entries)) if (!this.keyHook?.(p, v)) setPath(this.state, p, v);
    this.emit({ path });
    if (commit) this.scheduleCommit();
  }

  /** Apply a mutation function to the state. */
  update(fn, { commit = true, path = '*' } = {}) {
    fn(this.state);
    this.emit({ path });
    if (commit) this.scheduleCommit();
  }

  /** Replace the whole document (preset, import, undo). */
  replace(next, { commit = true } = {}) {
    this.state = hydrate(next);
    this.emit({ path: '*' });
    if (commit) this.commit();
  }

  scheduleCommit() {
    clearTimeout(this.commitTimer);
    this.commitTimer = setTimeout(() => this.commit(), 350);
  }

  commit() {
    clearTimeout(this.commitTimer);
    const snap = JSON.stringify(this.state);
    if (snap === this.lastSnapshot) return;
    this.past.push(this.lastSnapshot);
    if (this.past.length > 120) this.past.shift();
    this.future = [];
    this.lastSnapshot = snap;
    this.emit({ path: '#history' });
  }

  undo() {
    this.commit();
    if (!this.past.length) return;
    this.future.push(this.lastSnapshot);
    this.lastSnapshot = this.past.pop();
    this.state = hydrate(JSON.parse(this.lastSnapshot));
    this.emit({ path: '*' });
  }

  redo() {
    if (!this.future.length) return;
    this.past.push(this.lastSnapshot);
    this.lastSnapshot = this.future.pop();
    this.state = hydrate(JSON.parse(this.lastSnapshot));
    this.emit({ path: '*' });
  }

  get canUndo() {
    return this.past.length > 0 || JSON.stringify(this.state) !== this.lastSnapshot;
  }

  get canRedo() {
    return this.future.length > 0;
  }
}

// ---------------------------------------------------------------------------
// Share links: #s=<base64url(deflate(json))>, with an uncompressed fallback (#j=).

const b64url = (bytes) => {
  let bin = '';
  for (let i = 0; i < bytes.length; i++) bin += String.fromCharCode(bytes[i]);
  return btoa(bin).replace(/\+/g, '-').replace(/\//g, '_').replace(/=+$/, '');
};

const fromB64url = (str) => {
  const bin = atob(str.replace(/-/g, '+').replace(/_/g, '/'));
  const out = new Uint8Array(bin.length);
  for (let i = 0; i < bin.length; i++) out[i] = bin.charCodeAt(i);
  return out;
};

async function pipe(bytes, stream) {
  const res = new Response(new Blob([bytes]).stream().pipeThrough(stream));
  return new Uint8Array(await res.arrayBuffer());
}

export async function encodeShare(state) {
  const json = new TextEncoder().encode(JSON.stringify(state));
  if (typeof CompressionStream === 'function') {
    try {
      return 's=' + b64url(await pipe(json, new CompressionStream('deflate-raw')));
    } catch {
      /* fall through */
    }
  }
  return 'j=' + b64url(json);
}

// Raw DEFLATE (RFC 1951), for browsers whose DecompressionStream can't do 'deflate-raw' (it came in
// Chrome 103; the After Effects and Premiere Pro panels run an older Chromium). After puff.c.
const LBASE = [3, 4, 5, 6, 7, 8, 9, 10, 11, 13, 15, 17, 19, 23, 27, 31, 35, 43, 51, 59, 67, 83, 99, 115, 131, 163, 195, 227, 258];
const LEXT = [0, 0, 0, 0, 0, 0, 0, 0, 1, 1, 1, 1, 2, 2, 2, 2, 3, 3, 3, 3, 4, 4, 4, 4, 5, 5, 5, 5, 0];
const DBASE = [1, 2, 3, 4, 5, 7, 9, 13, 17, 25, 33, 49, 65, 97, 129, 193, 257, 385, 513, 769, 1025, 1537, 2049, 3073, 4097, 6145, 8193, 12289, 16385, 24577];
const DEXT = [0, 0, 0, 0, 1, 1, 2, 2, 3, 3, 4, 4, 5, 5, 6, 6, 7, 7, 8, 8, 9, 9, 10, 10, 11, 11, 12, 12, 13, 13];
const CLORDER = [16, 17, 18, 0, 8, 7, 9, 6, 10, 5, 11, 4, 12, 3, 13, 2, 14, 1, 15];
export function inflateRaw(src) {
  let pos = 0;
  let bitBuf = 0;
  let bitCnt = 0;
  let out = new Uint8Array(Math.max(1024, src.length * 4));
  let n = 0;
  const bits = (k) => {
    while (bitCnt < k) {
      if (pos >= src.length) throw new Error('Bad compressed data');
      bitBuf |= src[pos++] << bitCnt;
      bitCnt += 8;
    }
    const v = bitBuf & ((1 << k) - 1);
    bitBuf >>>= k;
    bitCnt -= k;
    return v;
  };
  const room = (k) => {
    if (n + k <= out.length) return;
    const o = new Uint8Array(Math.max(out.length * 2, n + k));
    o.set(out.subarray(0, n));
    out = o;
  };
  const table = (lengths) => {
    const count = new Uint16Array(16);
    for (const l of lengths) count[l]++;
    count[0] = 0;
    const offs = new Uint16Array(16);
    for (let i = 1; i < 16; i++) offs[i] = offs[i - 1] + count[i - 1];
    const symbol = new Uint16Array(lengths.length);
    for (let i = 0; i < lengths.length; i++) if (lengths[i]) symbol[offs[lengths[i]]++] = i;
    return { count, symbol };
  };
  const decode = (t) => {
    let code = 0;
    let first = 0;
    let index = 0;
    for (let len = 1; len < 16; len++) {
      code |= bits(1);
      const c = t.count[len];
      if (code - c < first) return t.symbol[index + (code - first)];
      index += c;
      first = (first + c) << 1;
      code <<= 1;
    }
    throw new Error('Bad compressed data');
  };
  let fixed = null;
  for (let last = 0; !last;) {
    last = bits(1);
    const type = bits(2);
    if (type === 0) {
      bitBuf = 0;
      bitCnt = 0;
      const len = src[pos] | (src[pos + 1] << 8);
      pos += 4;
      if (pos + len > src.length) throw new Error('Bad compressed data');
      room(len);
      out.set(src.subarray(pos, pos + len), n);
      n += len;
      pos += len;
      continue;
    }
    let lit;
    let dist;
    if (type === 1) {
      if (!fixed) {
        const l = new Uint8Array(288).fill(8, 0, 144).fill(9, 144, 256).fill(7, 256, 280).fill(8, 280, 288);
        fixed = [table(l), table(new Uint8Array(30).fill(5))];
      }
      [lit, dist] = fixed;
    } else if (type === 2) {
      const nlen = bits(5) + 257;
      const ndist = bits(5) + 1;
      const ncode = bits(4) + 4;
      const cl = new Uint8Array(19);
      for (let i = 0; i < ncode; i++) cl[CLORDER[i]] = bits(3);
      const ct = table(cl);
      const lengths = new Uint8Array(nlen + ndist);
      for (let i = 0; i < nlen + ndist;) {
        const sym = decode(ct);
        if (sym < 16) lengths[i++] = sym;
        else {
          let rep;
          let val = 0;
          if (sym === 16) {
            if (!i) throw new Error('Bad compressed data');
            val = lengths[i - 1];
            rep = 3 + bits(2);
          } else rep = sym === 17 ? 3 + bits(3) : 11 + bits(7);
          if (i + rep > nlen + ndist) throw new Error('Bad compressed data');
          lengths.fill(val, i, i + rep);
          i += rep;
        }
      }
      lit = table(lengths.subarray(0, nlen));
      dist = table(lengths.subarray(nlen));
    } else throw new Error('Bad compressed data');
    for (;;) {
      const sym = decode(lit);
      if (sym < 256) {
        room(1);
        out[n++] = sym;
      } else if (sym === 256) break;
      else {
        const li = sym - 257;
        if (li >= 29) throw new Error('Bad compressed data');
        const len = LBASE[li] + bits(LEXT[li]);
        const di = decode(dist);
        if (di >= 30) throw new Error('Bad compressed data');
        const d = DBASE[di] + bits(DEXT[di]);
        if (d > n) throw new Error('Bad compressed data');
        room(len);
        for (let k = 0; k < len; k++, n++) out[n] = out[n - d];
      }
    }
  }
  return out.slice(0, n);
}

/** Whether this browser's DecompressionStream knows 'deflate-raw'. */
function nativeRaw() {
  try {
    return typeof DecompressionStream === 'function' && !!new DecompressionStream('deflate-raw');
  } catch {
    return false;
  }
}

export async function decodeShare(hash) {
  const h = hash.replace(/^#/, '');
  if (h.startsWith('s=')) {
    const raw = fromB64url(h.slice(2));
    const bytes = nativeRaw() ? await pipe(raw, new DecompressionStream('deflate-raw')) : inflateRaw(raw);
    return JSON.parse(new TextDecoder().decode(bytes));
  }
  if (h.startsWith('j=')) return JSON.parse(new TextDecoder().decode(fromB64url(h.slice(2))));
  return null;
}
