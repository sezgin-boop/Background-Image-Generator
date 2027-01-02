// WebGL2 renderer. Self-contained on purpose: the live-wallpaper export embeds this class
// verbatim via Renderer.toString(), so it must not reference anything outside itself.

export class Renderer {
  static LUT = 1024;

  static MODES = { linear: 0, radial: 1, conic: 2, diamond: 3, spiral: 4, curves: 5, mesh: 6, noise: 7, sky: 8, aurora: 9, flow: 10, retro: 11, mist: 12, watercolor: 13, silk: 14, skyline: 15, pools: 16, ocean: 17, seascape: 18, folds: 19, relief: 20, paper: 21, sheet: 22, grunge: 23, analog: 24, dither: 25, linefield: 26, blooms: 27, flame: 28, dune: 29, storm: 30, afterlight: 31, garden: 32 };
  static STYLE_DIRS = { right: 0, down: 90, left: 180, up: -90 };
  static WASHES = { wet: 0, pools: 1, glaze: 2 };
  static WC_FORMS = { wash: 0, flower: 1, leaf: 2, garden: 3, sprig: 4, foliage: 5, pond: 6 };
  static OCEAN_LAYOUTS = { coast: 0, islands: 1, atoll: 2, open: 3 };
  static RELIEF_SLABS = { interlock: 0, steps: 1, arches: 2, capsules: 3 };
  static RELIEF_LAYOUTS = { channels: 0, arcs: 1, ribbons: 2, liquid: 3, wells: 4, slabs: 5, crest: 6 };
  static PAPER_LAYOUTS = { waves: 0, rings: 1, arches: 2 };
  static SHEET_FORMS = { flat: 0, crumpled: 1, folded: 2, torn: 3 };
  static SHEET_PAPERS = { smooth: 0, watercolor: 1, kraft: 2, handmade: 3, laid: 4 };
  static GRUNGE_SURFACES = { stained: 0, wash: 1, speckle: 2, plaster: 3, ribbed: 4, spray: 5, glow: 6 };
  static ANALOG_SURFACES = { cyanotype: 0, film: 1, copy: 2, smear: 3, brush: 4 };
  static DITHER_LAYOUTS = { ribbon: 0, glows: 1, waves: 2, ripples: 3, orb: 4 };
  static LINEFIELD_LAYOUTS = { waves: 0, swirl: 1, flow: 2, burst: 3 };
  static BLOOM_LAYOUTS = { meadow: 0, bouquet: 1, close: 2 };
  static FLAME_LAYOUTS = { plume: 0, ribbons: 1, wave: 2, bloom: 3, tongues: 4 };
  static DUNE_LAYOUTS = { waves: 0, crest: 1, layers: 2, ripples: 3 };
  static STORM_LAYOUTS = { clouds: 0, horizon: 1 };
  static STORM_BOLTS = { strike: 0, crawl: 1 };
  static GARDEN_LAYOUTS = { memory: 0, glass: 1, hillside: 2, dusk: 3, prism: 4, orchid: 5, buds: 6, crystal: 7, rain: 8 };
  static AFTERLIGHT_LAYOUTS = { planet: 0, eclipse: 1, swirl: 2, ridges: 3, crossing: 4, tide: 5, clouds: 6, veil: 7 };
  static CITIES = { downtown: 0, towers: 1, oldtown: 2 };
  static WRAPS = { clamp: 0, repeat: 1, mirror: 2 };
  static COMBINE = { average: 0, multiply: 1, screen: 2, max: 3, min: 4, difference: 5, add: 6, overlay: 7, hardLight: 8, softLight: 9, exclusion: 10 };
  static BLENDS = {
    normal: 0, multiply: 1, screen: 2, overlay: 3, darken: 4, lighten: 5, colorDodge: 6,
    colorBurn: 7, hardLight: 8, softLight: 9, difference: 10, exclusion: 11, add: 12,
  };
  static PATTERNS = {
    none: 0, dots: 1, grid: 2, lines: 3, checker: 4, waves: 5, hex: 6, cross: 7,
    halftone: 8, scanlines: 9, contours: 10, rings: 11, perspective: 12, crosshatch: 13,
    zigzag: 14, triangles: 15, diamonds: 16, marks: 17,
  };
  static GRID_MARKS = { plus: 0, dot: 1, x: 2 };
  static GLASS = { none: 0, ribs: 1, waves: 2, rings: 3, tiles: 4, hex: 5, diamonds: 6, bubbles: 7, shards: 8, frosted: 9, clear: 10, reeded: 11 };
  static MASKS = { none: 0, card: 1, circle: 2, band: 3, split: 4 };
  // Round objects and how far their body reaches, in sizes (see contentFit).
  static ROUND_OBJECTS = new Map([['sun', 1], ['planet', 1], ['orb', 1], ['bubble', 1], ['blob', 1], ['halo', 1], ['blackhole', 2], ['particles', 1], ['rings', 1]]);
  static ELEMENTS = { orb: 1, sun: 2, blackhole: 3, bubble: 4, line: 5, halo: 6, particles: 7, beams: 8, blob: 9, planet: 10, sparks: 11, streaks: 12, shape3d: 13, rings: 14, pills: 15, ribbon: 16, fireworks: 17 };
  static SOLIDS = { sphere: 0, torus: 1, cube: 2, pill: 3, cylinder: 4, gem: 5, cone: 6, blob: 7, plus: 8, asterisk: 9, hash: 10, star: 11 };
  static MATERIALS = { glass: 0, chrome: 1, clay: 2, iridescent: 3 };
  static SHAPES = { line: 1, arrow: 2, rect: 3, circle: 4, corners: 5, cross: 6, polygon: 7, star: 8, squiggle: 9, arc: 10 };
  static MAX_SHAPES = 16;
  static PLANET_STYLES = { swirl: 0, dots: 1, plain: 2, chrome: 3, prism: 4, voice: 5 };
  static MAX_LINES = 4;
  static PARTICLE_LAYOUTS = { ring: 0, disc: 1, spiral: 2, rays: 3, sphere: 4, globe: 5, slab: 6 };
  static SUN_STYLES = { sun: 0, eclipse: 1, ring: 2, window: 3, prism: 4 };
  // In Safari (and every browser on iPhone and iPad) frames are read straight back, as text colors
  // are: the way known to work there. Elsewhere a background read that comes back empty switches
  // to them too (see readPixelsAsync).
  static plainReads = /^Apple/.test(globalThis.navigator?.vendor || '');
  static asyncReadBroken = false;
  // The shaders with every feature (see allReady): checked the first time they draw a frame, and
  // never used again where they fail to build or draw differently from a design's own.
  static allChecked = false;
  static allBroken = false;
  static BUBBLE_STYLES = { bowl: 0, sphere: 1, soap: 2 };
  static MIRRORS = { off: 0, down: 1, up: 2, right: 3, left: 4, twin: 5 };
  static MAX_EL = 6;
  // Every #define the shaders know (see _features), sorted.
  static ALL_FEATURES = {
    scene: ['ELEMENTS', 'GLASS', 'SHAPES', 'SPRITES_BEHIND', 'STYLE_MODES', ...Array.from({ length: 17 }, (_, i) => `EL_${i + 1}`)].sort(),
    post: ['BLUR', 'CRT', 'DITHER', 'DOTS', 'EL_1', 'EL_DISP', 'GLASS', 'GLITTER', 'PATTERNS', 'SHADOWS', 'SPRITES_OVER', 'STIPPLE', 'TEXTURE'].sort(),
  };
  static LINE_SEGS = 48;
  // CRT masks, and how much each is brightened to make up for the light its gaps hold back.
  static CRT_MASKS = { dots: 0, grille: 1, slot: 2, lcd: 3 };
  static CRT_GAIN = [4.334, 2.356, 2.805, 4.115];
  static DOT_LAYOUTS = { grid: 0, hex: 1, scatter: 2, radial: 3 };
  static SHADOWS = { palm: 1, branch: 2, monstera: 3, window: 4, blinds: 5, shape: 6, arch: 7, lattice: 8, stamp: 9, picture: 10 };
  // Detailed silhouettes for shadows, drawn once into a texture array (see drawStamp). The pivot is
  // what they sway from: 1 their foot (plants, vases), -1 their top (a hanging lamp), 0 their middle.
  static STAMPS = [
    { id: 'fern', label: 'Fern', group: 'plant', pivot: 1 },
    { id: 'pampas', label: 'Pampas', group: 'plant', pivot: 1 },
    { id: 'eucalyptus', label: 'Eucalyptus', group: 'plant', pivot: 1 },
    { id: 'olive', label: 'Olive', group: 'plant', pivot: 1 },
    { id: 'banana', label: 'Banana', group: 'plant', pivot: 1 },
    { id: 'fanpalm', label: 'Fan palm', group: 'plant', pivot: 1 },
    { id: 'monstera', label: 'Monstera', group: 'plant', pivot: 1 },
    { id: 'pothos', label: 'Vine', group: 'plant', pivot: -1 },
    { id: 'grass', label: 'Grass', group: 'plant', pivot: 1 },
    { id: 'ginkgo', label: 'Ginkgo', group: 'plant', pivot: 1 },
    { id: 'tulips', label: 'Tulips', group: 'object', pivot: 1 },
    { id: 'bouquet', label: 'Bouquet', group: 'object', pivot: 1 },
    { id: 'grille', label: 'Grille', group: 'object', pivot: 0 },
    { id: 'lace', label: 'Lace', group: 'object', pivot: -1 },
    { id: 'lamp', label: 'Lamp', group: 'object', pivot: -1 },
    { id: 'glass', label: 'Wineglass', group: 'object', pivot: 1 },
  ];
  static STAMP_PICS = 4; // layers after the stamps, for your own pictures as shadows
  static SHADOW_SHAPES = { hash: 0, plus: 1, circle: 2, ring: 3, star: 4, bar: 5, asterisk: 6, triangle: 7, pill: 8, arch: 9 };
  static MAX_SHADOWS = 6;
  static DOT_SHAPES = { circle: 0, square: 1, diamond: 2, ring: 3, sparkle: 4, plus: 5, line: 6, triangle: 7 };
  static GLITTER_SHAPES = { star: 0, star6: 1, cross: 2, dot: 3, diamond: 4, bokeh: 5 };
  static TEXTURES = { paper: 1, crumpled: 2, scratched: 3, dusty: 4, film: 5, canvas: 6, plaster: 7, folded: 8, frost: 9 };
  static MARKS = { light: 0, dark: 1, both: 2 };

  static VERT = `#version 300 es
void main() {
  vec2 p = vec2(float((gl_VertexID << 1) & 2), float(gl_VertexID & 2));
  gl_Position = vec4(p * 2.0 - 1.0, 0.0, 1.0);
}`;

  // Globe particles: a real 3D shell of dots turning around its vertical axis, drawn as points over
  // the scene (additively, before glow and grain). Rows of equal latitude steps hold the same number
  // of dots, so they crowd at the poles and the rim, like a point-cloud globe. Each point comes from
  // its index: row, column, then hashed jitter, radial scatter, size and twinkle.
  // Slab (F.x = 1): the same points make a block of dots in vertical columns, like a cube of
  // particles: its edges gather light, its faces fold gently, and some dots stream off and fade.
  // A: x, y, radius, opacity. B: rows, jitter (slab: share of dots streaming off), dot size (px),
  // thickness. C: spin, twinkle phase, lean, roll. D: brightness, back fade, squash, seed.
  // E: flicker, point size cap, rim light (slab: edge light). F: layout (0 globe, 1 slab), width,
  // height, depth. G: fold phase, stream time, fold, stream distance.
  static GLOBE_VERT = `#version 300 es
precision highp float;
uniform float u_aspect;
uniform float u_fit;
uniform vec4 u_A;
uniform vec4 u_B;
uniform vec4 u_C;
uniform vec4 u_D;
uniform vec4 u_E;
uniform vec4 u_F;
uniform vec4 u_G;
uniform vec3 u_c1;
uniform vec3 u_c2;
uniform vec3 u_c3;
out vec3 v_col;
out float v_size;
const float PI = 3.14159265;
const float TAU = 6.2831853;
vec4 rnd(uint x) {
  uvec4 v = uvec4(x, x * 747796405u + 2891336453u, x ^ 0x9e3779b9u, x * 2654435769u + 1u);
  v = v * 1664525u + 1013904223u;
  v.x += v.y * v.w; v.y += v.z * v.x; v.z += v.x * v.y; v.w += v.y * v.z;
  v ^= v >> 16u;
  v.x += v.y * v.w; v.y += v.z * v.x; v.z += v.x * v.y; v.w += v.y * v.z;
  return vec4(v) / 4294967296.0;
}
void hide() {
  gl_Position = vec4(2.0, 2.0, 2.0, 1.0);
  gl_PointSize = 0.0;
  v_col = vec3(0.0);
  v_size = 1.0;
}
void slab() {
  uint sd = uint(u_D.w) * 2246822519u;
  vec4 h = rnd(uint(gl_VertexID) + sd);
  vec4 g = rnd(uint(gl_VertexID) * 3266489917u + sd + 374761393u);
  vec4 e = rnd(uint(gl_VertexID) * 668265263u + sd + 2654435761u);
  vec3 B = max(u_F.yzw, vec3(0.02)) * 0.5;
  // Columns across the faces, so the dots line up in vertical dotted lines.
  float cs = 2.0 * max(B.x, B.z) / max(8.0, floor(u_B.x * 0.22));
  vec3 P;
  float onEdge = 0.0;
  float faceGain = 1.0;
  if (g.x < 0.25 * u_E.z) {
    // On one of the twelve edges.
    float k = floor(g.y * 12.0);
    float t = h.x * 2.0 - 1.0;
    vec2 s2 = vec2(mod(k, 2.0), mod(floor(k / 2.0), 2.0)) * 2.0 - 1.0;
    if (k < 4.0) P = vec3(s2.x * B.x, t * B.y, s2.y * B.z);
    else if (k < 8.0) P = vec3(t * B.x, s2.x * B.y, s2.y * B.z);
    else P = vec3(s2.x * B.x, s2.y * B.y, t * B.z);
    // Edges are a little thick, so they glow like bundles of light; upright ones are brightest.
    P += (e.xyz - 0.5) * 0.16 * max(B.x, B.z);
    onEdge = k < 4.0 ? 1.0 : 0.6;
  } else {
    // On a face, chosen by its area.
    float aF = B.x * B.y, aS = B.z * B.y, aT = B.x * B.z;
    float r = h.w * (aF + aS + aT);
    float sg = h.z < 0.5 ? -1.0 : 1.0;
    float cx = clamp((floor((h.x * 2.0 - 1.0) * B.x / cs) + 0.5) * cs, -B.x, B.x);
    vec2 f2;
    if (r < aF) { P = vec3(cx, (h.y * 2.0 - 1.0) * B.y, sg * B.z); f2 = vec2(B.x - abs(P.x), B.y - abs(P.y)); }
    else if (r < aF + aS) { P = vec3(sg * B.x, (h.y * 2.0 - 1.0) * B.y, clamp((floor((h.x * 2.0 - 1.0) * B.z / cs) + 0.5) * cs, -B.z, B.z)); f2 = vec2(B.z - abs(P.z), B.y - abs(P.y)); }
    else { P = vec3(cx, sg * B.y, (h.y * 2.0 - 1.0) * B.z); f2 = vec2(B.x - abs(P.x), B.z - abs(P.z)); }
    // Faces glow near their borders and fade toward the middle, like a hollow frame of light.
    faceGain = 0.15 + 0.85 * exp(-min(f2.x, f2.y) / (0.18 * min(B.x, B.y)));
  }
  // Fold: the faces bend in a slow wave (whole cycles per loop).
  P.z += u_G.z * sin(P.x * 3.1 + P.y * 2.3 + u_G.x);
  P.x += u_G.z * 0.5 * sin(P.y * 2.7 - u_G.x + 1.3);
  // Turn around the vertical axis, then lean toward the viewer.
  float cy = cos(u_C.x), sy = sin(u_C.x);
  P = vec3(P.x * cy + P.z * sy, P.y, -P.x * sy + P.z * cy);
  float cl = cos(u_C.z), sl = sin(u_C.z);
  P = vec3(P.x, P.y * cl - P.z * sl, P.y * sl + P.z * cl);
  vec2 q = vec2(P.x, P.y * u_D.z);
  float cr = cos(u_C.w), sr = sin(u_C.w);
  q = vec2(q.x * cr - q.y * sr, q.x * sr + q.y * cr);
  // Streaming: some dots leave the slab down and to the side and fade, a whole number of times
  // per loop, so the loop is seamless.
  float life = 0.0;
  float fadeS = 1.0;
  if (e.x < u_B.y) {
    life = fract(u_G.y + e.y);
    vec2 dir = normalize(vec2((e.z < 0.6 ? -0.7 : 0.9) + (e.w - 0.5) * 0.8, -0.8 + (g.w - 0.5) * 0.9));
    q += dir * life * u_G.w * (0.5 + e.w);
    fadeS = smoothstep(0.0, 0.06, life) * pow(1.0 - life, 1.6) * 0.7;
  }
  vec2 sc = vec2(u_A.x + q.x * u_A.z, u_A.y - q.y * u_A.z);
  gl_Position = vec4(sc.x / (u_aspect * 0.5 * u_fit), -sc.y / (0.5 * u_fit), 0.0, 1.0);
  float nz = clamp(P.z / max(max(B.x, B.z), 0.01), -1.0, 1.0);
  float front = 0.5 + 0.5 * nz;
  float fade = mix(1.0 - u_D.y, 1.0, front) * fadeS;
  fade *= onEdge > 0.0 ? 1.0 + 1.6 * u_E.z * onEdge : 0.8 * faceGain;
  // A key light from the left: the left side of the block is brighter.
  fade *= mix(0.6, 1.4, 0.5 - 0.5 * clamp(q.x / max(max(B.x, B.z), 0.01), -1.0, 1.0));
  float px = u_B.z * (0.45 + 0.9 * h.w) * (life > 0.0 ? 0.8 : 1.0);
  float size = clamp(px, 1.4, u_E.y);
  gl_PointSize = size * 2.0 + 1.0;
  v_size = size;
  float tw = 1.0 - u_E.x * (0.5 + 0.5 * sin(u_C.y * (1.0 + floor(g.x * 3.0)) + g.y * TAU));
  float gain = u_D.x * fade * tw * min(1.0, (px * px) / (size * size)) * u_A.w;
  vec3 c = mix(u_c2, u_c1, front);
  if (onEdge > 0.5 && g.z > 0.8) c = u_c3;
  v_col = c * gain * (0.4 + 0.6 * fract(g.w * 7.13 + h.x * 3.1));
}
// Globe waves (G.z amount, G.w size, G.x phase): the shell bulges and folds like cloth, in whole
// cycles per loop.
float waveAt(vec3 d) {
  float F = u_G.w;
  float t = u_G.x;
  return u_G.z * 0.17 * (0.6 * sin(dot(d, vec3(2.1, 1.3, 0.7)) * F + t)
    + 0.4 * sin(dot(d, vec3(-0.9, 2.3, 1.1)) * F * 1.3 - t + 1.7)
    + 0.3 * sin(dot(d, vec3(1.2, -0.6, 2.2)) * F * 0.8 + 2.0 * t + 0.6));
}
vec3 globeAt(float phi, float lam, float rr) {
  vec3 d = vec3(cos(phi) * sin(lam), sin(phi), cos(phi) * cos(lam));
  return d * (rr + (u_G.z > 0.0 ? waveAt(d) : 0.0));
}
void main() {
  if (u_F.x > 0.5) {
    slab();
    return;
  }
  float rows = u_B.x;
  float cols = rows * 2.0;
  float id = float(gl_VertexID);
  float k = floor(id / cols);
  float j = id - k * cols;
  uint sd = uint(u_D.w) * 2246822519u;
  vec4 h = rnd(uint(gl_VertexID) + sd);
  vec4 g = rnd(uint(gl_VertexID) * 3266489917u + sd + 374761393u);
  float jit = u_B.y;
  float phi = -PI * 0.5 + (k + 0.5 + (h.x - 0.5) * jit) / rows * PI;
  float lam = (j + 0.5 + (h.y - 0.5) * jit) / cols * TAU + u_C.x;
  // Rows near the poles lose some dots, so the poles gather light without turning into white blobs.
  if (g.w > mix(1.0, sqrt(cos(phi)), 0.12)) {
    hide();
    return;
  }
  float rr = 1.0 + (h.z - 0.5) * u_B.w;
  vec3 P = globeAt(phi, lam, rr);
  // The surface normal (the waves tilt it), from two nearby points on the shell.
  vec3 Nw = P / max(length(P), 0.001);
  if (u_G.z > 0.0) {
    vec3 tp = globeAt(phi + 0.01, lam, rr) - P;
    vec3 tl = globeAt(phi, lam + 0.01, rr) - P;
    vec3 n = cross(tl, tp);
    Nw = dot(n, P) < 0.0 ? -n : n;
    Nw /= max(length(Nw), 1e-6);
  }
  // Lean: tip the north pole toward the viewer.
  float cl = cos(u_C.z), sl = sin(u_C.z);
  P = vec3(P.x, P.y * cl - P.z * sl, P.y * sl + P.z * cl);
  Nw = vec3(Nw.x, Nw.y * cl - Nw.z * sl, Nw.y * sl + Nw.z * cl);
  vec2 q = vec2(P.x, P.y * u_D.z);
  float cr = cos(u_C.w), sr = sin(u_C.w);
  q = vec2(q.x * cr - q.y * sr, q.x * sr + q.y * cr);
  vec2 sc = vec2(u_A.x + q.x * u_A.z, u_A.y - q.y * u_A.z);
  gl_Position = vec4(sc.x / (u_aspect * 0.5 * u_fit), -sc.y / (0.5 * u_fit), 0.0, 1.0);
  float nz = u_G.z > 0.0 ? Nw.z : P.z / max(rr, 0.001);
  float front = 0.5 + 0.5 * (u_G.z > 0.0 ? clamp(P.z, -1.0, 1.0) : nz);
  float fade = mix(1.0 - u_D.y, 1.0, front);
  // Rim light: dots facing you thin out and dots near the outline gather, on both sides. Each dot
  // fades in smoothly as it turns toward the outline (its own threshold), so nothing pops.
  float edge = pow(1.0 - abs(nz), 1.2);
  float t = fract(h.x * 13.7 + h.y * 5.3);
  fade *= mix(1.0, smoothstep(t - 0.12, t + 0.12, 0.03 + 1.1 * edge) * (0.55 + 0.6 * edge), u_E.z);
  float px = u_B.z * (0.45 + 0.9 * h.w);
  float size = clamp(px, 1.4, u_E.y);
  gl_PointSize = size * 2.0 + 1.0;
  v_size = size;
  float tw = 1.0 - u_E.x * (0.5 + 0.5 * sin(u_C.y * (1.0 + floor(g.x * 3.0)) + g.y * TAU));
  // Dots smaller than about a pixel get dimmer instead of smaller.
  float gain = u_D.x * fade * tw * min(1.0, (px * px) / (size * size)) * u_A.w;
  vec3 c = mix(u_c2, u_c1, front);
  // Edge color: dots turned away from you (the folds and the outline) take the accent color.
  if (u_E.w > 0.0) c = mix(c, u_c3, u_E.w * smoothstep(0.05, 0.85, 1.0 - abs(nz)));
  else if (g.z > 0.92) c = u_c3;
  v_col = c * gain * (0.35 + 0.65 * fract(g.w * 7.13 + h.x * 3.1));
}`;

  static GLOBE_FRAG = `#version 300 es
precision highp float;
in vec3 v_col;
in float v_size;
out vec4 o;
void main() {
  float d = length(gl_PointCoord - 0.5) * (v_size * 2.0 + 1.0);
  float s = v_size * 0.5;
  float I = exp(-(d * d) / (s * s) * 1.4);
  if (I < 0.004) discard;
  o = vec4(v_col * I, 0.0);
}`;

  static COMMON = `#version 300 es
precision highp float;
precision highp int;
#define PI 3.14159265359
#define TAU 6.28318530718
mat2 rot(float a) { float c = cos(a), s = sin(a); return mat2(c, s, -s, c); }
vec3 linToOklab(vec3 c) {
  vec3 lms = mat3(0.4122214708, 0.2119034982, 0.0883024619,
                  0.5363325363, 0.6806995451, 0.2817188376,
                  0.0514459929, 0.1073969566, 0.6299787005) * c;
  lms = sign(lms) * pow(abs(lms), vec3(1.0 / 3.0));
  return mat3(0.2104542553, 1.9779984951, 0.0259040371,
              0.7936177850, -2.4285922050, 0.7827717662,
              -0.0040720468, 0.4505937099, -0.8086757660) * lms;
}
vec3 oklabToLin(vec3 lab) {
  vec3 lms = mat3(1.0, 1.0, 1.0,
                  0.3963377774, -0.1055613458, -0.0894841775,
                  0.2158037573, -0.0638541728, -1.2914855480) * lab;
  lms = lms * lms * lms;
  return mat3(4.0767416621, -1.2684380046, -0.0041960863,
              -3.3077115913, 2.6097574011, -0.7034186147,
              0.2309699292, -0.3413193965, 1.7076147010) * lms;
}
vec2 hash22(vec2 p) {
  vec3 p3 = fract(vec3(p.xyx) * vec3(0.1031, 0.1030, 0.0973));
  p3 += dot(p3, p3.yzx + 33.33);
  return fract((p3.xx + p3.yz) * p3.zy);
}

// psrdnoise 2D — Stefan Gustavson & Ian McEwan (MIT). Rotating gradients give seamless looping flow.
float psrd(vec2 x, float alpha, out vec2 grad) {
  vec2 uv = vec2(x.x + x.y * 0.5, x.y);
  vec2 i0 = floor(uv);
  vec2 f0 = fract(uv);
  float cmp = step(f0.y, f0.x);
  vec2 o1 = vec2(cmp, 1.0 - cmp);
  vec2 i1 = i0 + o1;
  vec2 i2 = i0 + 1.0;
  vec2 v0 = vec2(i0.x - i0.y * 0.5, i0.y);
  vec2 v1 = vec2(v0.x + o1.x - o1.y * 0.5, v0.y + o1.y);
  vec2 v2 = vec2(v0.x + 0.5, v0.y + 1.0);
  vec2 x0 = x - v0;
  vec2 x1 = x - v1;
  vec2 x2 = x - v2;
  vec3 iu = vec3(i0.x, i1.x, i2.x);
  vec3 iv = vec3(i0.y, i1.y, i2.y);
  vec3 hash = mod(iu, 289.0);
  hash = mod((hash * 51.0 + 2.0) * hash + iv, 289.0);
  hash = mod((hash * 34.0 + 10.0) * hash, 289.0);
  vec3 psi = hash * 0.07482 + alpha;
  vec3 gx = cos(psi);
  vec3 gy = sin(psi);
  vec2 g0 = vec2(gx.x, gy.x);
  vec2 g1 = vec2(gx.y, gy.y);
  vec2 g2 = vec2(gx.z, gy.z);
  vec3 w = max(0.8 - vec3(dot(x0, x0), dot(x1, x1), dot(x2, x2)), 0.0);
  vec3 w2 = w * w;
  vec3 w4 = w2 * w2;
  vec3 gdotx = vec3(dot(g0, x0), dot(g1, x1), dot(g2, x2));
  vec3 dw = -8.0 * w2 * w * gdotx;
  grad = 10.9 * (w4.x * g0 + dw.x * x0 + w4.y * g1 + dw.y * x1 + w4.z * g2 + dw.z * x2);
  return 10.9 * dot(w4, gdotx);
}

float fbm(vec2 p, float alpha, int octaves, float flow) {
  float sum = 0.0, amp = 0.5, norm = 0.0;
  vec2 g, gsum = vec2(0.0);
  for (int i = 0; i < 8; i++) {
    if (i >= octaves) break;
    float n = psrd(p + gsum * flow, alpha * float(i + 1), g);
    sum += amp * n;
    norm += amp;
    gsum += amp * g * 0.16;
    p = mat2(1.6, 1.2, -1.2, 1.6) * p;
    amp *= 0.5;
  }
  return sum / max(norm, 1e-4);
}

vec3 linToSrgb(vec3 c) {
  return mix(c * 12.92, 1.055 * pow(c, vec3(1.0 / 2.4)) - 0.055, step(vec3(0.0031308), c));
}

vec3 blendMode(vec3 b, vec3 s, int m) {
  if (m == 0) return s;
  if (m == 1) return b * s;
  if (m == 2) return 1.0 - (1.0 - b) * (1.0 - s);
  if (m == 3) return mix(2.0 * b * s, 1.0 - 2.0 * (1.0 - b) * (1.0 - s), step(0.5, b));
  if (m == 4) return min(b, s);
  if (m == 5) return max(b, s);
  if (m == 6) return min(b / max(1.0 - s, 1e-4), 1.0);
  if (m == 7) return 1.0 - min((1.0 - b) / max(s, 1e-4), 1.0);
  if (m == 8) return mix(2.0 * b * s, 1.0 - 2.0 * (1.0 - b) * (1.0 - s), step(0.5, s));
  if (m == 9) {
    vec3 dd = mix(sqrt(b), ((16.0 * b - 12.0) * b + 4.0) * b, step(b, vec3(0.25)));
    return mix(b - (1.0 - 2.0 * s) * b * (1.0 - b), b + (2.0 * s - 1.0) * (dd - b), step(0.5, s));
  }
  if (m == 10) return abs(b - s);
  if (m == 11) return b + s - 2.0 * b * s;
  return min(b + s, 1.0);
}

vec3 srgbToLin(vec3 c) {
  return mix(c / 12.92, pow((c + 0.055) / 1.055, vec3(2.4)), step(vec3(0.04045), c));
}

// ---- Image and text layers (sprites). Scene units, y down.
uniform sampler2D u_spr0;
uniform sampler2D u_spr1;
uniform vec4 u_sprA[2];     // center x, center y, half width, half height
uniform vec4 u_sprB[2];     // cos(angle), sin(angle), opacity, placement (0 off, 1 behind the glass, 2 on top)
uniform vec4 u_sprC[2];     // blend mode, follow distortion, colorize, _
uniform vec3 u_sprTint[2];
// Recolor the image layer: two slots, each the color picked out of the picture (reference, OKLab)
// and the color it becomes (target, OKLab; .w on: 1). A colorful reference recolors the pixels of
// its hue (rotating their hue and scaling their chroma, so the photo's light and texture stay); a
// grey one recolors the neutral pixels of its lightness (a background, white petals).
uniform vec4 u_sprRe[4];

float reWeight(vec4 r, vec3 lab, float C, float colorful) {
  float rc = length(r.yz);
  if (rc > 0.05) {
    float d = atan(lab.z, lab.y) - atan(r.z, r.y);
    d = mod(d + 3.14159265, 6.2831853) - 3.14159265;
    return colorful * exp(-0.5 * d * d / 0.2025);
  }
  float dl = (lab.x - r.x) / 0.2;
  return (1.0 - colorful) * exp(-0.5 * dl * dl);
}

// The pixel fully recolored (its hue turned and chroma scaled as the reference's are, so the
// petals keep their own shading and variety), then mixed in by its weight: a pixel half-way
// between two colors fades through soft neutral, never through the hues between them.
vec3 reApply(vec4 r, vec4 t, vec3 lab, float w) {
  float rc = length(r.yz);
  vec3 full;
  if (rc > 0.05) {
    float tc = length(t.yz);
    float dh = tc > 0.015 ? atan(t.z, t.y) - atan(r.z, r.y) : 0.0;
    vec2 ab = mat2(cos(dh), sin(dh), -sin(dh), cos(dh)) * lab.yz * min(tc / rc, 3.0);
    full = vec3(lab.x + (t.x - r.x) * 0.85, ab);
  } else {
    // Darkening a background reads well; lightening a dark one only partly, or its gaps blotch.
    full = lab + vec3(min((t.x - r.x) * 0.85, 0.3), t.yz - r.yz);
  }
  return mix(lab, full, w);
}

vec3 recolorPicture(vec3 s) {
  vec3 lab = linToOklab(srgbToLin(s));
  float C = length(lab.yz);
  float colorful = smoothstep(0.02, 0.07, C);
  float w0 = u_sprRe[1].w > 0.5 ? reWeight(u_sprRe[0], lab, C, colorful) : 0.0;
  float w1 = u_sprRe[3].w > 0.5 ? reWeight(u_sprRe[2], lab, C, colorful) : 0.0;
  float k = 1.0 / max(1.0, w0 + w1);
  vec3 o = lab;
  if (w0 > 0.0) o += reApply(u_sprRe[0], u_sprRe[1], lab, w0 * k) - lab;
  if (w1 > 0.0) o += reApply(u_sprRe[2], u_sprRe[3], lab, w1 * k) - lab;
  return clamp(linToSrgb(max(oklabToLin(o), 0.0)), 0.0, 1.0);
}

vec4 spriteSample(int i, vec2 p) {
  vec4 A = u_sprA[i];
  vec4 B = u_sprB[i];
  vec2 d = p - A.xy;
  vec2 q = vec2(B.x * d.x + B.y * d.y, -B.y * d.x + B.x * d.y);
  vec2 uv = q / max(2.0 * A.zw, vec2(1e-5)) + 0.5;
  if (uv.x < 0.0 || uv.y < 0.0 || uv.x > 1.0 || uv.y > 1.0) return vec4(0.0);
  return i == 0 ? texture(u_spr0, uv) : texture(u_spr1, uv);
}

/** Composite sprite i over an sRGB color. */
vec3 spriteOver(int i, vec3 g, vec4 c) {
  float a = c.a * u_sprB[i].z;
  if (a <= 0.0) return g;
  vec3 s = c.rgb;
  if (i == 0 && (u_sprRe[1].w > 0.5 || u_sprRe[3].w > 0.5)) s = recolorPicture(s);
  if (u_sprC[i].w > 0.5) s = u_sprTint[i];
  else if (u_sprC[i].z > 0.0) {
    float l = dot(s, vec3(0.2126, 0.7152, 0.0722));
    s = mix(s, clamp(u_sprTint[i] * (0.12 + 1.15 * l), 0.0, 1.0), u_sprC[i].z);
  }
  return mix(g, blendMode(g, s, int(u_sprC[i].x + 0.5)), a);
}

// ---- Glass (shared by both passes so the post pass can add dispersion)
uniform int u_glassStyle;
uniform vec4 u_glassA;      // strength, count, angle, curve
uniform vec4 u_glassB;      // light, shadow, frost, irregular
uniform vec4 u_glassC;      // wave, drift (cells), dispersion, shimmer phase
uniform vec4 u_glassD;      // reeded: view angle, slide phase, sway (x, y)
uniform vec4 u_glassE;      // reeded: spires, _, _, _
uniform vec2 u_glassCenter;
// Glass mask: limits the glass to a shape. Scene units, y down.
uniform vec4 u_maskA;       // shape (0 none, 1 card, 2 circle, 3 band, 4 split), feather, invert, corner radius
uniform vec4 u_maskB;       // center x, center y, half width, half height
uniform vec4 u_maskC;       // cos(angle), sin(angle), edge width, edge refraction
uniform vec4 u_maskD;       // frost blur (px), tint, rim light, shadow
uniform vec4 u_maskE;       // top light
uniform vec3 u_maskTint;
uniform vec3 u_maskRim;

struct Glass { vec2 disp; vec2 local; float edge; float inside; };

/** Signed distance to the mask shape (negative inside). */
float maskSd(vec2 p) {
  int shp = int(u_maskA.x + 0.5);
  vec2 d0 = p - u_maskB.xy;
  vec2 q = vec2(u_maskC.x * d0.x + u_maskC.y * d0.y, -u_maskC.y * d0.x + u_maskC.x * d0.y);
  vec2 b = max(u_maskB.zw, vec2(1e-4));
  if (shp == 1) {
    float r = min(u_maskA.w, min(b.x, b.y));
    vec2 dq = abs(q) - b + r;
    return length(max(dq, 0.0)) + min(max(dq.x, dq.y), 0.0) - r;
  }
  if (shp == 2) {
    float k0 = length(q / b);
    float k1 = length(q / (b * b));
    return k0 * (k0 - 1.0) / max(k1, 1e-5);
  }
  if (shp == 3) return abs(q.y) - b.y;
  return q.y;
}

/** x: how much glass covers this point (0..1). y: signed distance into the glass region (negative inside). */
vec2 glassMask(vec2 p) {
  if (u_maskA.x < 0.5) return vec2(1.0, -1.0);
  float d = maskSd(p);
  if (u_maskA.z > 0.5) d = -d;
  float f = max(u_maskA.y, 1e-4);
  return vec2(1.0 - smoothstep(-f * 0.5, f * 0.5, d), d);
}

/** Outward normal of the glass region. */
vec2 maskNormal(vec2 p) {
  vec2 e = vec2(0.0015, 0.0);
  vec2 g = vec2(maskSd(p + e.xy) - maskSd(p - e.xy), maskSd(p + e.yx) - maskSd(p - e.yx));
  if (u_maskA.z > 0.5) g = -g;
  return g / max(length(g), 1e-6);
}

/** Refraction along the inside of the mask edge, like the bevel of a thick glass pane. */
vec2 maskBevel(vec2 p, float d) {
  if (u_maskC.w <= 0.0 || u_maskA.x < 0.5) return vec2(0.0);
  float w = max(u_maskC.z, 1e-4);
  float depth = -d;
  if (depth < 0.0 || depth > w) return vec2(0.0);
  float t = 1.0 - depth / w;
  return maskNormal(p) * u_maskC.w * w * t * t;
}

float lens1(float f, float k, float curve) { return f * (1.0 - k) + k * curve * 0.22 * sin(f * TAU); }
vec2 lens2(vec2 f, float k, float curve) { return f * (1.0 - k) + k * curve * 0.22 * sin(f * TAU); }
float irregular(float x, float amt) { return x + amt * 0.4 * sin(x * 2.3 + 1.7) ; }

Glass glassAt(vec2 p) {
  Glass g;
  g.disp = vec2(0.0);
  g.local = vec2(0.0);
  g.edge = 0.0;
  g.inside = 1.0;
  int st = u_glassStyle;
  float k = u_glassA.x;
  float n = max(u_glassA.y, 1.0);
  float ang = u_glassA.z;
  float curve = u_glassA.w;
  float irr = u_glassB.w;
  float drift = u_glassC.y;
  vec2 dir = vec2(cos(ang), sin(ang));
  vec2 perp = vec2(-dir.y, dir.x);
  if (st == 1 || st == 2) {
    float x = dot(p, dir) * n;
    if (st == 2) x += u_glassC.x * 1.6 * sin(dot(p, perp) * 2.2 * TAU);
    x = irregular(x, irr) + drift;
    float f = fract(x) - 0.5;
    g.disp = dir * ((lens1(f, k, curve) - f) / n);
    g.local = vec2(f, 0.0);
    g.edge = abs(2.0 * f);
  } else if (st == 3) {
    vec2 d = p - u_glassCenter;
    float r = length(d);
    float x = irregular(r * n, irr) - drift;
    float f = fract(x) - 0.5;
    g.disp = (d / max(r, 1e-4)) * ((lens1(f, k, curve) - f) / n);
    g.local = vec2(f, 0.0);
    g.edge = abs(2.0 * f);
  } else if (st == 4 || st == 6) {
    float a = ang + (st == 6 ? 0.785398 : 0.0);
    vec2 q = rot(-a) * p * n;
    q = vec2(irregular(q.x, irr), irregular(q.y, irr)) + vec2(drift, 0.0);
    vec2 f = fract(q) - 0.5;
    g.disp = rot(a) * ((lens2(f, k, curve) - f) / n);
    g.local = f;
    g.edge = max(abs(f.x), abs(f.y)) * 2.0;
  } else if (st == 5) {
    vec2 q = rot(-ang) * p * n + vec2(drift, 0.0);
    vec2 r2 = vec2(1.0, 1.7320508);
    vec2 h = r2 * 0.5;
    vec2 a = mod(q, r2) - h;
    vec2 b = mod(q - h, r2) - h;
    vec2 gv = dot(a, a) < dot(b, b) ? a : b;
    vec2 ag = abs(gv);
    float hd = max(dot(ag, vec2(0.5, 0.8660254)), ag.x);
    g.disp = rot(ang) * ((lens2(gv, k, curve) - gv) / n);
    g.local = gv;
    g.edge = hd * 2.0;
  } else if (st == 7) {
    vec2 q = rot(-ang) * p * n + vec2(drift, 0.0);
    vec2 f = fract(q) - 0.5;
    float R = 0.28 + 0.2 * curve;
    float r = length(f);
    if (r < R) {
      float z = r / R;
      vec2 nf = f * (1.0 - k * 0.9 * (1.0 - z * z));
      g.disp = rot(ang) * ((nf - f) / n);
      g.local = f / R * 0.5;
      g.edge = z;
    } else {
      g.inside = 0.0;
    }
  } else if (st == 8) {
    float cs = n * 0.35;
    vec2 q = rot(-ang) * p * cs;
    vec2 ip = floor(q);
    vec2 fp = fract(q);
    float d1 = 8.0, d2 = 8.0;
    vec2 id1 = vec2(0.0), c1 = vec2(0.0);
    for (int j = -1; j <= 1; j++) {
      for (int i = -1; i <= 1; i++) {
        vec2 o = vec2(float(i), float(j));
        vec2 hh = hash22(ip + o);
        hh = 0.5 + 0.38 * sin(u_glassC.w + hh * TAU);
        vec2 rr = o + hh - fp;
        float dd = dot(rr, rr);
        if (dd < d1) { d2 = d1; d1 = dd; id1 = ip + o; c1 = rr; }
        else if (dd < d2) { d2 = dd; }
      }
    }
    vec2 tilt = hash22(id1 * 1.7 + 3.1) - 0.5;
    float e = sqrt(d2) - sqrt(d1);
    g.disp = rot(ang) * ((tilt * 0.6 + c1 * 0.5 * curve) * k / cs);
    g.local = tilt * 1.4;
    g.edge = 1.0 - smoothstep(0.0, 0.14, e);
  } else if (st == 11) {
    // Reeded: each reed magnifies what is behind its middle and stretches it toward its edges
    // (a tan profile: flat in the middle, steep at the edges), seeing k reeds wide. The view angle
    // looks at the reeds from one side: one edge of each reed bends hard, the other gently. Wave
    // slides each reed along its length, by a wave across them (travelling with the slide phase)
    // and (irregular) a little at random. Sway moves the whole scene behind the glass. Spires: toward
    // its edges each reed also looks further up along its length, so a soft edge behind the glass
    // is drawn into tall thin spikes of light, one at each seam.
    float x = dot(p, dir) * n + drift;
    float id = floor(x);
    float f = fract(x) - 0.5;
    float a = clamp(curve, 0.05, 1.45) * 0.66;
    float b = -u_glassD.x * 0.22;
    float ae = a * 0.5 / (0.5 + abs(b));
    float sx = (tan((f + b) * PI * ae) - tan(b * PI * ae)) / tan(PI * a * 0.5) * 0.5 * k;
    float sp = u_glassD.y;
    float slide = u_glassC.x * (0.6 * sin(id * 0.83 + 1.3 + sp) + 0.4 * sin(id * 2.17 + 0.4 + sp) + irr * (hash22(vec2(id, 7.1)).x - 0.5) * 2.0);
    float e2 = 2.0 * abs(f);
    g.disp = dir * ((sx - f) / n) + perp * (slide * 0.12 - u_glassE.x * 0.3 * e2 * e2 * e2) + u_glassD.zw;
    g.local = vec2(f, 0.0);
    g.edge = abs(2.0 * f);
  } else if (st == 9) {
    vec2 cellp = floor(p * n * 22.0);
    g.disp = (hash22(cellp) - 0.5) * k * 0.05;
    g.disp += k * 0.012 * vec2(sin(p.y * n * 0.9 + 1.3), cos(p.x * n * 0.7 + 0.4));
    g.local = vec2(0.0);
    g.edge = 0.0;
  }
  if (u_glassB.z > 0.0) g.disp += (hash22(floor(p * 820.0) + 0.5) - 0.5) * u_glassB.z * 0.035 * g.inside;
  return g;
}

// ---- Scene objects. Each has its own position, size and motion (scene units: height = 1).
uniform int u_elCount;
uniform vec4 u_elM[6];   // type, line slot, _, _
uniform vec4 u_elA[6];   // x, y, size, opacity
uniform vec4 u_elB[6];
uniform vec4 u_elC[6];
uniform vec4 u_elD[6];
uniform vec4 u_elE[6];   // extra settings: sun (streak, streak length), planet (slice position, dot size)
uniform vec4 u_elF[6];   // more extra settings: glass stack (light core, dark tint)

// Refraction by lens orbs and light bending around black holes. With forDispersion, orbs are
// weighted by their dispersion so the post pass can split colors along the same field.
vec2 lensField(vec2 p, bool forDispersion) {
  vec2 acc = vec2(0.0);
  for (int i = 0; i < 6; i++) {
    if (i >= u_elCount) break;
    int t = int(u_elM[i].x + 0.5);
    vec4 A = u_elA[i];
    vec4 B = u_elB[i];
    vec2 d = p - A.xy;
    float R = max(A.z, 0.003);
#ifdef EL_1
    if (t == 1) {
      float x = length(vec2(d.x, d.y / max(B.z, 0.05))) / R;
      if (x < 1.0) {
        // Edge bend (D.x): the glass bends light hardest near its rim, pulling what is behind the
        // middle out to the edge, like a thin crystal ball.
        vec2 v = (-d * B.x * (1.0 + B.y) * sqrt(max(1.0 - x * x, 0.0)) - d * u_elD[i].x * pow(x, 4.0)) * A.w;
        acc += forDispersion ? v * B.w : v;
      }
    }
#endif
#ifdef EL_3
    if (t == 3 && !forDispersion) {
      acc -= d * B.x * R * R / max(dot(d, d), R * R) * A.w;
    }
#endif
  }
  return acc;
}
`;

  static SCENE = Renderer.COMMON + `
out vec4 outColor;
uniform vec2 u_res;
uniform float u_aspect;
uniform float u_fit;
uniform sampler2D u_grad;
uniform sampler2D u_curves;
uniform int u_mode;
uniform vec2 u_center;
uniform vec2 u_focal;     // radial focal point (fraction of the radius)
uniform float u_angle;
uniform float u_zoom;
uniform float u_twist;
uniform int u_combine;
uniform float u_balance;
uniform int u_wrap;
uniform float u_repeat;
uniform float u_offset;
uniform float u_bands;
uniform float u_feather;
uniform float u_noiseScale;
uniform int u_noiseDetail;
uniform int u_meshCount;
uniform vec2 u_meshPos[16];
uniform float u_meshT[16];
uniform float u_meshPow;
uniform vec4 u_style[12];  // settings of the style modes (Sky, Aurora, Flow, Retro, Mist, Watercolor, Silk, Skyline, Ocean); [3]: loop time, its angle; [4], [5]: more Ocean and Watercolor settings
uniform vec2 u_seed;
uniform vec4 u_warp;      // amount, scale, octaves, liquid
uniform vec2 u_warpStretch; // amount, angle
uniform vec3 u_burst;     // amount, spikes, sharpness
uniform float u_flow;
uniform float u_evolve;
uniform vec2 u_drift;
uniform vec2 u_swirl;     // angle, radius
uniform vec4 u_waves;     // amplitude, frequency, angle, phase
uniform vec3 u_ripple;    // amplitude, frequency, phase
uniform vec2 u_kaleido;   // segments, angle
uniform float u_pixelate;
uniform vec4 u_curveFx;   // x amount, x repeat, x shift, y amount
uniform vec4 u_curveFx2;  // y repeat, y shift, wave amount, wave frequency
uniform vec3 u_curveFx3;  // wrap x, wrap y, wave phase
uniform vec4 u_curveBend; // X bend, Y bend (outside Curves mode), X curve mean, Y curve mean
uniform vec3 u_mirror;    // mode, line position, stretch
uniform float u_mirrorAngle;
uniform vec3 u_elC1[6];
uniform vec3 u_elC2[6];
uniform vec3 u_elC3[6];
uniform sampler2D u_lineTex;
uniform sampler2D u_shapeTex;
uniform sampler2D u_gdTex;   // the garden's parts, eight texels each (see gardenView)
uniform int u_gdCount;
uniform int u_shapeCount;

float lutCoord(float t) { return (clamp(t, 0.0, 1.0) * 1023.0 + 0.5) / 1024.0; }
vec3 gradAt(float t) { return texture(u_grad, vec2(lutCoord(t), 0.5)).rgb; }
float curveAt(float t, float row) { return texture(u_curves, vec2(lutCoord(t), (row + 0.5) / 3.0)).r; }

float wrapT(float s) {
  if (u_wrap == 0) return clamp(s, 0.0, 1.0);
  if (u_wrap == 1) return fract(s);
  return 1.0 - abs(1.0 - mod(s, 2.0));
}

float bandT(float s) {
  float n = u_bands;
  float x = s * n;
  float i = floor(x);
  float st = smoothstep(1.0 - max(u_feather, 0.001), 1.0, x - i);
  return clamp((i + st) / (n - 1.0), 0.0, 1.0);
}

float sat(float x) { return clamp(x, 0.0, 1.0); }

float curveIn(float v, float rep, float sh, float wrap) {
  if (wrap < 0.5) return clamp(v, 0.0, 1.0);
  return 1.0 - abs(1.0 - mod(v * rep + sh, 2.0));
}

vec2 mirrorP(vec2 p) {
  int m = int(u_mirror.x + 0.5);
  float k = u_mirror.z;
  if (m == 5) {
    // Twin: the half facing the focus point is reflected onto the other half, so whatever sits at
    // the focus reappears at the opposite side of the canvas (for any canvas shape).
    vec2 n = u_center / max(length(u_center), 1e-4);
    n = rot(u_mirrorAngle) * n;
    float side = dot(p, n) - u_mirror.y;
    if (side < 0.0) p -= n * side * (1.0 + k);
    return p;
  }
  // Work in the frame of the (possibly tilted) mirror line.
  vec2 o = m <= 2 ? vec2(0.0, u_mirror.y) : vec2(u_mirror.y, 0.0);
  vec2 q = rot(-u_mirrorAngle) * (p - o);
  if (m == 1 && q.y > 0.0) q.y = -q.y * k;
  else if (m == 2 && q.y < 0.0) q.y = -q.y * k;
  else if (m == 3 && q.x > 0.0) q.x = -q.x * k;
  else if (m == 4 && q.x < 0.0) q.x = -q.x * k;
  return o + rot(u_mirrorAngle) * q;
}

// ---- Object renderers. col is linear light; each returns the composited color.

// Sun, eclipse or ring. B: style, glow size, glow, softness. C: rim, arc, rim angle, flare.
// D: ray count, rays, ray phase, glow focus. Colors: disc, glow, rim.
vec3 sunEl(vec3 col, vec2 p, float rimW, vec4 A, vec4 B, vec4 C, vec4 D, vec4 E, vec3 c1, vec3 c2, vec3 c3) {
  vec2 d = p - A.xy;
  float R = max(A.z, 0.002);
  float r = length(d) / R;
  int style = int(B.x + 0.5);
  float soft = max(B.w, 0.002);
  float ang = atan(d.y, d.x);
  float da = abs(mod(ang - C.z + PI, TAU) - PI);
  bool full = C.y >= 0.999;
  float arcM = full ? 1.0 : exp(-pow(da / (max(C.y, 0.02) * PI), 2.0));
  float arcW = full ? 1.0 : exp(-pow(da / (min(max(C.y, 0.02) * 2.2, 1.0) * PI), 2.0));
  float gs = max(B.y, 0.01);
  // Window (3): the glow runs out into the sky and a little way into the opening.
  float out_ = style == 2 ? abs(r - 1.0) : style == 3 ? (r > 1.0 ? r - 1.0 : (1.0 - r) * 2.2) : max(r - 1.0, 0.0);
  float glowF = exp(-out_ / gs) * mix(1.0, 0.25 + 0.75 * arcW, D.w);
  vec3 glow = c2 * B.z * glowF;
  glow += c2 * B.z * 0.6 * exp(-out_ / (gs * 0.18)) * mix(1.0, arcW, D.w);
  if (D.y > 0.0 && D.x >= 1.0) {
    float ray = pow(0.5 + 0.5 * cos(ang * floor(D.x) + D.z), 10.0);
    glow += mix(c2, c3, 0.5) * D.y * ray * exp(-max(r - 1.0, 0.0) / (gs * 3.0));
  }
  float disc = 1.0 - smoothstep(1.0 - soft, 1.0 + soft, r);
  float rw = max(rimW, 0.002) + soft * 0.5;
  float rimL = C.x * (exp(-abs(r - 1.0) / rw) * 0.7 + 0.3 * exp(-max(r - 1.0, 0.0) / (rw * 4.0)) * step(1.0, r));
  vec3 rim = mix(c2, c3, arcM) * rimL * mix(0.3, 1.6, arcM);
  vec3 res = col;
  if (style == 0) {
    res += glow * (1.0 - disc);
    res = mix(res, c1 * (1.0 + 0.35 * (1.0 - r * r)), disc);
    res += rim;
  } else if (style == 1) {
    res += glow;
    res = mix(res, c1, disc);
    res += rim * (0.45 + 0.55 * step(1.0, r));
  } else if (style == 3) {
    // Window: the design shows through a round opening in a sky of the disc color.
    res = mix(c1, col, disc) + glow + rim;
  } else if (style == 4) {
    // Prism: a thin raised ring pressed into the surface, lit from the rim angle. The slopes turned
    // toward the light catch it as a white line whose edges split a little, warm toward the light
    // and blue away from it (E.z), as through a lens; the slopes turned away fall into soft shade.
    vec2 Ld = vec2(cos(C.z), sin(C.z));
    float face = dot(d / max(length(d), 1e-5), Ld);
    float w = max(rimW, 0.0015) / R + soft * 0.3;
    float x0 = (r - 1.0) / w;
    float sh = min(2.0 * x0 * exp(-x0 * x0) * face, 0.0) * C.x;
    vec3 xc = x0 - E.z * 0.7 * vec3(1.0, 0.45, -1.0) * sign(face);
    vec3 hl = max(2.0 * xc * exp(-xc * xc) * face, 0.0) * C.x;
    res = col * (1.0 + sh * 0.85) + hl * mix(c3, vec3(1.0), 0.3) * 1.2;
    // A broad, soft fall of light and shade round it, as if the ring were raised from the surface:
    // light added on the lit side, the surface darkened (never below black) on the other.
    float spread = exp(-abs(r - 1.0) / gs);
    res += c2 * B.z * spread * max(face, 0.0);
    res *= 1.0 - min(B.z * spread * max(-face, 0.0) * 1.5, 0.9);
  } else {
    res += glow + c3 * C.x * exp(-abs(r - 1.0) / rw) * mix(0.35, 1.3, arcM);
  }
  if (C.w > 0.0) {
    vec2 fd = (d - vec2(cos(C.z), sin(C.z)) * R) / R;
    float f = exp(-dot(fd, fd) * 900.0) * 2.5 + exp(-length(fd) * 14.0) * 0.7
      + 0.5 * (exp(-abs(fd.x) * 18.0) * exp(-fd.y * fd.y * 6000.0) + exp(-abs(fd.y) * 18.0) * exp(-fd.x * fd.x * 6000.0));
    res += mix(c3, vec3(1.0), 0.65) * f * C.w;
  }
  // Lens streak: a thin horizontal line of light through the flare point, like an anamorphic lens.
  if (E.x > 0.0) {
    vec2 fp = d - vec2(cos(C.z), sin(C.z)) * R;
    float len = max(E.y, 0.02);
    float sk = exp(-abs(fp.x) / len) * exp(-fp.y * fp.y / 1.6e-5) + 0.3 * exp(-abs(fp.x) / (len * 0.6)) * exp(-fp.y * fp.y / 6e-4);
    res += mix(c2, vec3(1.0), 0.35) * sk * E.x;
  }
  return mix(col, res, A.w);
}

float holeTex(float x, float a, float f, float ph) {
  float s1 = sin(x * f * TAU + 1.9 * sin(a * 2.0 + ph) + 1.6 * sin(x * f * 2.3 + 0.8));
  float s2 = sin(x * f * 4.7 * TAU + 2.5 * sin(a * 3.0 - ph * 2.0));
  return 0.78 + 0.15 * s1 + 0.07 * s2;
}

vec3 heatRamp(float e, vec3 hot, vec3 mid, vec3 cool) {
  return e < 0.5 ? mix(cool, mid, e * 2.0) : mix(mid, hot, min((e - 0.5) * 2.0, 1.0));
}

// Black hole. B: lens, tilt, disk extent, ring size. C: brightness, streaks, doppler, spin phase.
// D: angle, photon ring, heat. Colors: hot, mid, cool.
vec3 holeEl(vec3 col, vec2 p, vec4 A, vec4 B, vec4 C, vec4 D, vec4 E, vec3 c1, vec3 c2, vec3 c3) {
  float R = max(A.z, 0.002);
  vec2 q = rot(-D.x) * (p - A.xy) / R;
  float r = length(q);
  float ang = atan(q.y, q.x);
  float tilt = max(B.y, 0.004);
  float ext = max(B.z, 1.6);
  float ring = max(B.w, 1.2);
  float shadow = 1.0 - smoothstep(0.96, 1.02, r);
  // Far side of the disk, lensed into an arch above and a smaller ring below the shadow.
  float up = smoothstep(0.05, -0.05, q.y);
  float tU = (length(vec2(q.x / 1.18, q.y)) - 1.14) / max(ring - 1.14, 1e-3);
  float archU = step(0.0, tU) * smoothstep(1.02, 0.82, tU) * (0.7 + 0.3 * (1.0 - tU)) * smoothstep(0.0, 0.08, tU) * up;
  vec2 ql = q - vec2(0.0, 0.08);
  float lowOut = 1.1 + (ring - 1.1) * 0.62;
  float tL = (length(ql) - 1.1) / max(lowOut - 1.1, 1e-3);
  float archL = step(0.0, tL) * smoothstep(1.02, 0.82, tL) * (0.7 + 0.3 * (1.0 - tL)) * smoothstep(0.0, 0.08, tL) * (1.0 - up) * 0.9;
  float tb = max(tU, 0.0) * up + max(tL, 0.0) * (1.0 - up);
  if (E.x > 0.0) {
    // Thin arcs (E.x wide): a wide loop over the disk and a tight ring hugging the shadow below.
    float aw = E.x;
    vec2 qa = q + vec2(0.0, (ring - 1.0) * 0.55);
    float ra = 1.0 + (ring - 1.0) * 1.15;
    float la = length(vec2(qa.x / 1.05, qa.y));
    archU = exp(-pow((la - ra) / aw, 2.0)) * smoothstep(0.04, -0.04, q.y);
    archL = exp(-pow((length(q - vec2(0.0, 0.04)) - 1.1) / (aw * 0.8), 2.0)) * (1.0 - up) * 0.95;
    tb = 0.35 + 0.3 * sin(ang * 2.0);
  }
  float arch = archU + archL;
  float rd = length(vec2(q.x, q.y / tilt));
  float td = (rd - 1.4) / (ext - 1.4);
  float disk = step(0.0, td) * pow(max(1.0 - td, 0.0), 1.8) * smoothstep(0.0, 0.05, td);
  disk *= q.y >= 0.0 ? 1.0 : 1.0 - shadow;
  float e = arch * holeTex(tb * 1.2, ang, C.y, C.w) + disk * holeTex(q.y / (tilt * ext) * 3.0, 0.0, C.y * 0.5, C.w) * 0.9 + archU * 0.0;
  e *= clamp(1.0 - C.z * q.x / max(max(r, rd * 0.5), 1e-3), 0.12, 2.2);
  e += D.y * 0.8 * exp(-abs(r - 1.0) / 0.008);
  float Em = e * C.x;
  vec3 em = heatRamp(sat(Em * 0.5 * D.z), c1, c2, c3) * Em;
  vec3 res = col * (1.0 - shadow) + em;
  return mix(col, res, A.w);
}

// Bubbles. B: style, squash, light angle, softness. C: ball size, ball height, ball shadow, highlight.
// D: wing, wing width, rim light, shade (soap: film phase). Colors: light, shadow, accent.
vec3 bubbleEl(vec3 col, vec2 p, float surround, vec4 A, vec4 B, vec4 C, vec4 D, vec3 c1, vec3 c2, vec3 c3) {
  float R = max(A.z, 0.002);
  vec2 q = (p - A.xy) / R;
  q.y /= max(B.y, 0.05);
  float r = length(q);
  int style = int(B.x + 0.5);
  float soft = B.w;
  float px = 1.5 / (u_res.y * R);
  vec3 res;
  if (style == 0) {
    // Apple-style bowl: a dish lit from above with a ball resting in it; its rim sweeps out
    // into a U-shaped lip. Tones are built in 0..1 and mapped between the shadow and light colors.
    float up = q.y / max(r, 1e-3);
    float lower = smoothstep(-0.2, 0.7, up);
    float ew = mix(0.16 + soft * 0.6, px + 0.004 + soft * 0.05, lower);
    float inside = 1.0 - smoothstep(1.0 - ew, 1.0 + ew * 0.2, r);
    vec2 ldir = vec2(cos(B.z), sin(B.z));
    float sIn = mix(0.6, 0.94, smoothstep(-1.0, 0.7, dot(q, ldir)));
    float bs = max(C.x, 0.05);
    vec2 bq = (q - vec2(0.0, C.y)) / vec2(bs, bs * 0.45);
    float bd = length(vec2(bq.x, bq.y * (bq.y < 0.0 ? 0.75 : 1.2)));
    float ball = smoothstep(1.25 + soft, 0.55 - soft * 0.3, bd);
    sIn = mix(sIn, 0.22, ball * C.z);
    sIn += C.w * 0.14 * smoothstep(0.55, 0.96, r) * lower * (1.0 - ball);
    float ax = 1.0 + D.y;
    float cyL = -0.3;
    float le = length(vec2(q.x / ax, (q.y - cyL) / 1.3));
    float lowU = smoothstep(cyL - 0.1, cyL + 0.4, q.y);
    float outU = smoothstep(0.99, 1.08 + soft * 0.3, le) * lowU;
    float sU = surround + 0.16 * exp(-max(r - 1.0, 0.0) * 5.0);
    float side = smoothstep(0.1, 1.2, abs(q.x));
    float sOutU = mix(min(surround + 0.2, 0.95), surround * (1.0 - D.x * 0.85), side);
    sOutU = mix(surround, sOutU, exp(-max(abs(q.x) - 1.3, 0.0) * 0.9));
    float S = mix(sU, sOutU, outU);
    float lipB = exp(-abs(le - 1.0) / (0.035 + soft * 0.2)) * lowU;
    S = mix(S, D.z >= 0.0 ? 0.98 : 0.08, sat(lipB * abs(D.z)));
    S = mix(S, sIn, inside);
    S -= 0.12 * exp(-abs(r - 1.0) / (px + 0.005 + soft * 0.03)) * lower;
    S = 0.55 + (S - 0.55) * (0.5 + D.w);
    res = mix(c2, c1, sat(S));
  } else if (style == 1) {
    float aa = px + soft * 0.3;
    float cov = 1.0 - smoothstep(1.0 - aa, 1.0 + aa, r);
    vec3 n = vec3(q, sqrt(max(1.0 - r * r, 0.0)));
    vec3 l = normalize(vec3(cos(B.z), sin(B.z), 0.9));
    float diff = max(dot(n, l), 0.0);
    float sp = pow(max(dot(reflect(-l, n), vec3(0.0, 0.0, 1.0)), 0.0), 40.0);
    vec3 c = mix(c2, c1, mix(1.0, diff, D.w)) + C.w * sp;
    c += c3 * D.z * pow(sat(r), 5.0) * (1.0 - diff * 0.6);
    res = mix(col, c, cov);
  } else {
    float aa = px + soft * 0.3;
    float cov = 1.0 - smoothstep(1.0 - aa, 1.0 + aa, r);
    float edge = pow(sat(r), 3.5);
    float film = D.w + r * 1.4 + q.x * 0.4 - q.y * 0.25;
    vec3 iri = 0.5 + 0.5 * cos(TAU * (film + vec3(0.0, 0.33, 0.67)));
    vec2 hp = q - vec2(cos(B.z), sin(B.z)) * 0.55;
    float spec = exp(-dot(hp, hp) * 40.0) + 0.5 * exp(-dot(q + hp * 0.9, q + hp * 0.9) * 90.0);
    vec3 c = col * (1.0 - 0.12 * edge) + iri * mix(vec3(1.0), c3, 0.5) * edge * D.z * 1.4 + c1 * C.w * spec;
    res = mix(col, c, cov);
  }
  return mix(col, res, A.w);
}

// A smooth rainbow, red (0) to violet (1), for prism light.
vec3 spectrum(float x) {
  vec3 c = 0.5 + 0.5 * cos(TAU * (clamp(x, 0.0, 1.0) * 0.8 + vec3(0.0, 0.67, 0.33)));
  return c * c;
}

// Light line along a spline (polyline rows in u_lineTex). A: core amount, rainbow, core width, opacity.
// B: glow, rim width, haze spread, haze side. C: peak, fade in, fade out, haze falloff.
// D: intensity, rim, haze, glow reach. E: fill amount, fill edge softness, fill reach (0: no end),
// fill side. F: fill color. Colors: core, rim, haze.
vec3 lineEl(vec3 col, vec2 p, int slot, vec4 A, vec4 B, vec4 C, vec4 D, vec4 E, vec4 F, vec3 c1, vec3 c2, vec3 c3) {
  float w = max(A.z, 0.0005);
  float best = 1e9;
  bool odd = false;
  float core = 0.0, coreS = 0.0, hazeA = 0.0;
  // The rim is the largest of H * exp(-x) along the curve, kept as the smallest exponent (one exp
  // at the end instead of one per segment).
  float rimE = 1e9;
  // Brightness along the curve, I = exp(-s²) with s the distance from the peak over the fade in
  // or out, and the haze's H = I^(1 - 0.8 D.w) = exp(-s² hk): the same values as two exps and
  // three pows per segment, for one exp. Parts whose amount is 0 aren't worked out at all
  // (A.x core, D.y rim, D.z haze).
  float hk = 1.0 - 0.8 * D.w;
  float fi = 1.0 / max(C.y, 0.01), fo = 1.0 / max(C.z, 0.01);
  float iw = 1.0 / w, ix = 1.0 / max(B.x, 1e-4), by = max(B.y, 1e-4), bz = max(B.z, 0.005), cw = max(C.w, 0.3);
  bool doCore = A.x != 0.0, doRim = D.y != 0.0, doHaze = D.z != 0.0;
  vec2 a = texelFetch(u_lineTex, ivec2(0, slot), 0).rg;
  for (int k = 0; k < 48; k++) {
    vec2 b = texelFetch(u_lineTex, ivec2(k + 1, slot), 0).rg;
    vec2 pa = p - a, ba = b - a;
    float hh = clamp(dot(pa, ba) / max(dot(ba, ba), 1e-9), 0.0, 1.0);
    float d = length(pa - ba * hh);
    best = min(best, d);
    // Side of the (endlessly extended) curve: parity of crossings of a ray pointing down.
    if ((a.x <= p.x) != (b.x <= p.x) && a.y + (p.x - a.x) / (b.x - a.x) * (b.y - a.y) > p.y) odd = !odd;
    a = b;
    float du = (float(k) + hh) / 48.0 - C.x;
    float s = du * (du < 0.0 ? fi : fo);
    float s2 = s * s;
    if (doCore) {
      float dw = d * iw;
      float ck = exp(-s2 - dw * dw) + 0.4 * exp(-s2 - d * ix);
      if (ck > core) { core = ck; coreS = s2; }
    }
    if (doRim || doHaze) {
      float H = exp(-s2 * hk);
      if (doRim) rimE = min(rimE, s2 * hk + d / (by * (5.0 - 4.0 * exp(-s2))));
      if (doHaze) {
        float hs = bz * (0.45 + 0.55 * H);
        float r = d / hs;
        hazeA = max(hazeA, H * (0.65 * exp(-r / 0.15) + 0.35 * exp(-pow(r, cw))));
      }
    }
  }
  float coreI = exp(-coreS);
  float rimA = doRim ? exp(-rimE) : 0.0;
  // An open curve is extended endlessly from its ends to tell its sides apart; a closed loop isn't.
  bool closed = distance(texelFetch(u_lineTex, ivec2(0, slot), 0).rg, texelFetch(u_lineTex, ivec2(48, slot), 0).rg) < 1e-4;
  for (int e = 0; e < 2; e++) {
    if (closed) break;
    vec2 o = texelFetch(u_lineTex, ivec2(e == 0 ? 0 : 48, slot), 0).rg;
    vec2 dir = o - texelFetch(u_lineTex, ivec2(e == 0 ? 1 : 47, slot), 0).rg;
    if (abs(dir.x) < 1e-7) continue;
    float t = (p.x - o.x) / dir.x;
    if (t > 0.0 && o.y + t * dir.y > p.y) odd = !odd;
  }
  float sd = best * (odd ? 1.0 : -1.0) * B.w;
  float inner = smoothstep(-w * 1.5, w * 1.5, sd);
  // Fill: a solid color laid over one side of the curve, with a soft edge, fading out with distance
  // from the curve when it has a reach. It goes under the light, so the edge glows on top of it.
  if (E.x > 0.0) {
    float fs = best * (odd ? 1.0 : -1.0) * E.w;
    float fe = max(E.y, 0.0005);
    float fill = smoothstep(-fe, fe, fs);
    if (E.z > 0.0) fill *= exp(-pow(max(fs, 0.0) / E.z, 2.0));
    col = mix(col, F.rgb, sat(fill * E.x));
  }
  vec3 hazeCol = mix(c1, c3, smoothstep(0.0, max(B.z, 0.005) * 0.3, best));
  // Rainbow: the haze splits into a spectrum across its width, like light through a prism.
  if (A.y > 0.0) {
    float sx = best / max(B.z * 0.5, 0.002);
    hazeCol = mix(hazeCol, spectrum(sx) * 1.6 * (1.0 - smoothstep(0.85, 1.3, sx)), A.y);
  }
  vec3 em = A.x * core * mix(c2, c1, smoothstep(0.0, 0.6, coreI)) + D.y * rimA * c2 * (1.0 - inner * 0.85) + D.z * hazeA * hazeCol * inner;
  return col + em * D.x * A.w;
}

// Lens orb shading (the refraction itself happens in lensField). B: strength, curve, squash, dispersion.
// C: highlight, edge shadow, rim, tint. Colors: tint, rim.
vec3 orbEl(vec3 col, vec2 p, vec4 A, vec4 B, vec4 C, vec3 c1, vec3 c2) {
  float R = max(A.z, 0.003);
  vec2 ds = vec2(p.x - A.x, (p.y - A.y) / max(B.z, 0.05));
  float x = length(ds) / R;
  float aa = 1.2 / (u_res.y * R);
  float inside = 1.0 - smoothstep(1.0 - aa, 1.0 + aa, x);
  if (inside <= 0.0) return col;
  vec2 loc = ds / R * 0.5;
  vec3 c = mix(col, col * c1, C.w);
  c *= 1.0 + C.x * (dot(loc, vec2(-0.75, -0.75)) + pow(sat(x), 10.0) * 0.8 - 0.1);
  c *= 1.0 - C.y * smoothstep(0.55, 1.0, x) * 0.8;
  vec2 sp = loc * 2.0 - vec2(-0.38, -0.42);
  c += max(C.x, 0.0) * 0.9 * exp(-dot(sp, sp) * 26.0);
  c += c2 * C.z * exp(-(1.0 - min(x, 1.0)) / 0.025);
  return mix(col, c, inside * A.w);
}

// Halo: an elliptical ring of light, sharp at its head and spreading into a soft trail.
// M.z core width. B: squash, tilt, trail length, lead. C: head angle, spread, glow, brightness.
// D: tail brightness, drift, direction, outward spread. Colors: core, glow, tail.
vec3 haloEl(vec3 col, vec2 p, float coreW, vec4 A, vec4 B, vec4 C, vec4 D, vec3 c1, vec3 c2, vec3 c3) {
  float R = max(A.z, 0.002);
  vec2 q = rot(-B.y) * (p - A.xy);
  q.y /= max(B.x, 0.05);
  float r = length(q) / R;
  float th = atan(q.y, q.x);
  float phi = mod((D.z >= 0.0 ? 1.0 : -1.0) * (th - C.x), TAU);
  float trailLen = max(B.z, 0.02) * TAU;
  float s = phi / trailLen;
  float fade = 1.0;
  if (s > 1.0) {
    float ahead = (TAU - phi) / max(B.w * TAU, 1e-3);
    fade = exp(-ahead * ahead * 2.0);
    s = 0.0;
  }
  float level = mix(1.0, D.x, smoothstep(0.0, 0.8, s)) * (1.0 - smoothstep(0.72, 1.0, s));
  float cw = max(coreW, 0.0003) / R;
  float w = cw * 2.0 + C.y * pow(s, 1.25);
  float dr = r - (1.0 + D.y * s);
  float wo = w * (1.0 + D.w);
  float wi = w * max(1.0 - D.w * 0.6, 0.15);
  float prof = exp(-pow(dr / (dr > 0.0 ? wo : wi), 2.0));
  // The sharp core thickens a little after the head, then melts into the trail.
  float cws = cw * (1.0 + 1.4 * smoothstep(0.0, 0.4, s));
  float core = exp(-pow(dr / cws, 2.0)) * (1.0 - smoothstep(0.24, 0.56, s));
  vec3 glowC = mix(c2, c3, smoothstep(0.0, 1.0, s));
  vec3 light = glowC * prof * level * C.z * mix(1.0, 0.6, s) + c1 * core * C.w;
  return col + light * fade * A.w;
}

// Particles: glowing dots scattered over polar cells, denser where the layout wants them (a ring, a
// disc, spiral arms or rays). M.z seed, M.w twinkle depth. B: layout, cell size, spread, dot size.
// C: rotation, twinkle phase, arms, twist. D: brightness, haze, squash, tilt. Colors: inner, outer, accent.
float partDensity(int arr, float r, float th, vec4 B, vec4 C) {
  float spread = max(B.z, 0.02);
  if (arr == 0) return exp(-pow((r - 1.0) / spread, 2.0));
  if (arr == 1) return 1.0 - smoothstep(1.0 - spread, 1.0 + spread * 0.5, r);
  // Sphere: a shell of dots seen from outside, sparse in the middle and dense at the rim.
  if (arr == 4) return sat((0.08 + spread * 0.6) / sqrt(max(1.0 - r * r, 0.003))) * (1.0 - smoothstep(0.985, 1.03, r));
  float sharp = mix(10.0, 1.2, sat(spread));
  if (arr == 2) {
    float arm = 0.5 + 0.5 * cos(max(C.z, 1.0) * (th + C.w * r * PI));
    float body = pow(arm, sharp) * (1.0 - smoothstep(0.55, 1.15, r)) * smoothstep(0.0, 0.2, r);
    return sat(body + exp(-r * r * 40.0));
  }
  float ray = pow(0.5 + 0.5 * cos(max(C.z, 1.0) * th), sharp);
  return ray * smoothstep(0.03, 0.2, r) * (1.0 - smoothstep(0.8, 1.5, r));
}

vec3 particlesEl(vec3 col, vec2 p, float seed, float flicker, vec4 A, vec4 B, vec4 C, vec4 D, vec3 c1, vec3 c2, vec3 c3) {
  float R = max(A.z, 0.003);
  float squash = max(D.z, 0.2);
  vec2 v = p - A.xy;
  vec2 q = rot(-D.w) * v;
  q.y /= squash;
  q /= R;
  float r = length(q);
  if (r > 1.9) return col;
  int arr = int(B.x + 0.5);
  // Globe and slab: the dots are real 3D points drawn after the scene (see GLOBE_VERT); only their
  // haze here.
  if (arr >= 5) {
    if (D.y <= 0.0) return col;
    float shell = r < 1.0 ? 0.25 + 0.75 * pow(r, 6.0) : exp(-(r - 1.0) * 14.0);
    return col + mix(c1, c2, 0.5) * D.y * 0.1 * shell * D.x * A.w;
  }
  float cw = max(B.y, 0.008);
  float th = atan(q.y, q.x) - C.x;
  float dotR = min(max(B.w, 0.05) * cw * R, cw * R * min(1.0, squash) * 0.45);
  float minR = 0.75 / u_res.y;
  vec3 em = vec3(0.0);
  float k0 = floor(r / cw);
  for (int dk = -1; dk <= 1; dk++) {
    float k = k0 + float(dk);
    if (k < 0.0) continue;
    float N = max(1.0, floor(TAU * (k + 0.5)));
    float j0 = floor(fract(th / TAU) * N);
    for (int dj = -1; dj <= 1; dj++) {
      float j = mod(j0 + float(dj), N);
      vec2 cell = vec2(k, j) + seed * 17.0;
      vec2 h1 = hash22(cell);
      vec2 h2 = hash22(cell + 31.7);
      float rp = (k + h1.x) * cw;
      float tp = (j + h1.y) / N * TAU;
      if (h2.x > partDensity(arr, rp, tp, B, C)) continue;
      vec2 qp = rp * vec2(cos(tp + C.x), sin(tp + C.x));
      vec2 sp = rot(D.w) * vec2(qp.x, qp.y * squash) * R;
      float d = length(v - sp);
      float s = max(dotR * (0.35 + 0.65 * h2.y), minR);
      float I = exp(-(d * d) / (s * s)) + 0.22 * exp(-pow(d / (s * 1.8), 2.0));
      float tw = 1.0 - flicker * (0.5 + 0.5 * sin(C.y * (1.0 + floor(h2.y * 3.0)) + h1.x * TAU * 5.0));
      vec3 pc = fract(h1.y * 7.31 + h2.x * 3.7) > 0.8 ? c3 : mix(c1, c2, sat(rp / 1.2));
      em += pc * I * tw;
    }
  }
  if (D.y > 0.0) em += mix(c1, c2, sat(r / 1.2)) * D.y * 0.18 * partDensity(arr, r, th, B, C);
  return col + em * D.x * A.w;
}

// Light beams: shafts of light fanning out from a source, broken up by drifting fog.
// M.z seed. A: x, y, reach, opacity. B: direction, half angle, shaft count, sharpness.
// C: fog, fog scale, motion phase, source glow. D: brightness, falloff, dust. Colors: light, fog, source.
vec3 beamsEl(vec3 col, vec2 p, float seed, vec4 A, vec4 B, vec4 C, vec4 D, vec3 c1, vec3 c2, vec3 c3) {
  vec2 d = p - A.xy;
  float dist = length(d);
  float reach = max(A.z, 0.01);
  float a = mod(atan(d.y, d.x) - B.x + PI, TAU) - PI;
  float u = a / max(B.y, 0.01);
  // Soft edges: from a crisp-edged cone to a soft, spotlight-like fall-off at the sides.
  float cone = exp(-pow(abs(u), mix(6.0, 1.6, sat(D.w))));
  vec2 g;
  float n = 0.7 * psrd(vec2(u * B.z, seed * 5.3), C.z, g) + 0.3 * psrd(vec2(u * B.z * 2.3, seed * 5.3 + 7.1), C.z * 2.0, g);
  float shafts = pow(sat(0.5 + 0.8 * n), 1.0 + B.w * 5.0);
  float along = dist / reach;
  float fall = exp(-pow(along, max(D.y, 0.3))) * smoothstep(0.0, 0.06, along);
  float fog = 1.0;
  if (C.x > 0.0) {
    float f = fbm(p * max(C.y, 0.2) + vec2(seed * 3.1, 1.7), C.z, 3, 0.4);
    fog = mix(1.0, sat(0.5 + f * 1.3), C.x);
  }
  float lit = cone * fall * fog;
  vec3 em = (c1 * shafts + c2 * C.x * 0.35) * lit * D.x;
  em += c3 * C.w * exp(-dist / (reach * 0.06));
  if (D.z > 0.0) {
    float cs = 0.016;
    vec2 gp = p / cs + seed * 13.0;
    vec2 id = floor(gp);
    vec2 h = hash22(id);
    if (h.x < 0.35) {
      vec2 at = 0.3 + 0.4 * hash22(id + 4.1) + 0.18 * vec2(cos(C.z + h.y * TAU), sin(C.z + h.x * TAU));
      float md = length(gp - id - at) * cs;
      float ms = max(0.0012, 0.9 / u_res.y);
      float tw = 0.5 + 0.5 * sin(C.z * 2.0 + h.y * TAU * 3.0);
      em += c1 * D.z * 2.5 * exp(-(md * md) / (ms * ms)) * tw * (0.3 + shafts) * lit;
    }
  }
  return col + em * A.w;
}

// Sparks: glowing specks rising from an emitter line, in three depth layers. Each layer is a grid of
// specks that scrolls up a whole number of times per loop, so the loop is seamless; sway, wind,
// fading and twinkle depend on height, so they loop with it. M.z seed, M.w loop time (0-1).
// A: x, y, width (share of the canvas width), opacity. B: amount (sparks on a 16:9 screen), rise,
// speed, speck size.
// C: feather, glow, flare, brightness. D: sway, wind, depth, haze. E: shrink, fade, twinkle, flicker.
vec3 sparksEl(vec3 col, vec2 p, float seed, float t, vec4 A, vec4 B, vec4 C, vec4 D, vec4 E, vec3 c1, vec3 c2, vec3 c3) {
  float hw = max(A.z, 0.01) * u_aspect * 0.5;
  float rise = max(B.y, 0.05);
  float y0 = A.y;
  float u = (y0 - p.y) / rise;
  vec3 em = vec3(0.0);
  // Haze: a soft glow along the emitter.
  if (D.w > 0.0) {
    float edge = 1.0 - smoothstep(hw * 0.85, hw * 1.15 + 0.05, abs(p.x - A.x));
    em += c2 * D.w * 0.3 * exp(-max(u, 0.0) * 5.0) * smoothstep(-0.12, 0.0, u) * edge;
  }
  if (u > -0.1 && u < 1.1 && abs(p.x - A.x - D.y * sat(u) * rise) < hw + 0.2) {
    // Sparks per unit of area (the canvas height is 1), so every shape looks equally busy.
    float dens = clamp(B.x, 1.0, 2000.0) / 1.6;
    float F = sat(C.x);
    float depth = sat(D.z);
    float extra = floor(depth * 1.5 + 0.5);
    float drift = D.y * sat(u) * rise;
    for (int l = 0; l < 3; l++) {
      float fl = float(l);
      // Far, middle and near layers: nearer specks are fewer, larger, softer and faster.
      float z = (fl - 1.0) * depth;
      float scale = 1.0 + z * 0.55;
      float share = mix(0.3333, l == 0 ? 0.45 : l == 1 ? 0.35 : 0.2, depth);
      // Cells 1.7 times taller than wide, about 72% of them holding a speck.
      float cols = max(1.0, floor(2.0 * hw / sqrt(0.72 / (dens * share * 1.7)) + 0.5));
      float cw = 2.0 * hw / cols;
      float ch = cw * 1.7;
      float rows = max(2.0, floor(rise * 1.15 / ch + 0.5));
      float period = rows * ch;
      float cyc = max(1.0, floor(B.z + 0.5)) + (l == 2 ? extra : l == 1 ? floor(extra * 0.5) : 0.0);
      float yf = p.y - y0 + t * cyc * period;
      float xf = p.x - A.x + hw - drift;
      float sway = D.x * (0.7 + 0.3 * scale);
      int reach = int(min(3.0, 1.0 + ceil(max(sway - 0.15 * cw, 0.0) / cw)));
      float cx0 = floor(xf / cw);
      float cy0 = floor(yf / ch);
      float s0 = max(B.w, 0.05) * 0.0045 * scale * mix(1.0, max(E.x, 0.05), smoothstep(0.0, 1.0, sat(u)));
      float feather = sat(F + max(z, 0.0) * 0.6);
      for (int dx = -3; dx <= 3; dx++) {
        if (dx < -reach || dx > reach) continue;
        float cx = cx0 + float(dx);
        if (cx < 0.0 || cx >= cols) continue;
        for (int dy = -1; dy <= 1; dy++) {
          float cy = cy0 + float(dy);
          vec2 cell = vec2(cx, mod(cy, rows)) + vec2(seed * 7.3 + fl * 31.0, fl * 13.1);
          vec2 h1 = hash22(cell);
          if (h1.x > 0.72) continue;
          vec2 h2 = hash22(cell + 17.3);
          // Where the speck is now: its place in the scrolling grid, then sway and wind.
          float py = (cy + 0.15 + 0.7 * h1.y) * ch - t * cyc * period + y0;
          float su = (y0 - py) / rise;
          float life = smoothstep(-0.04, 0.06, su) * (1.0 - smoothstep(E.y, 1.0, su));
          if (life <= 0.0) continue;
          float px = A.x - hw + (cx + 0.2 + 0.6 * h2.x) * cw + D.y * sat(su) * rise + sway * sin(TAU * (su * 1.3 + h2.y));
          vec2 d = p - vec2(px, py);
          float dl = length(d);
          // Each speck stays inside the cells searched around it, so none is ever cut off.
          float win = 1.0 - smoothstep(0.65, 1.15, dl / cw);
          if (win <= 0.0) continue;
          float s = clamp(s0 * (0.45 + 0.9 * h2.x), 0.6 / u_res.y, cw * 0.35);
          float rr = dl / (s * (0.7 + 2.0 * feather));
          float I = exp(-pow(rr, mix(6.0, 2.0, feather))) * mix(1.0, 0.6, feather);
          I += C.y * 0.35 * exp(-dl * dl / (s * s * 9.0));
          if (C.z > 0.0) {
            vec2 a = abs(d);
            I += C.z * 0.8 * (exp(-a.x / (s * 0.1) - a.y / (s * 3.0)) + exp(-a.y / (s * 0.1) - a.x / (s * 3.0)));
          }
          float tw = 1.0 - E.w * (0.5 + 0.5 * sin(TAU * (su * max(E.z, 0.0) + h1.y * 3.0)));
          vec3 pc = h2.y > 0.86 ? c3 : mix(c1, c2, smoothstep(0.0, 1.0, sat(su)));
          em += pc * I * win * life * tw * (0.75 + 0.35 * scale);
        }
      }
    }
  }
  return col + em * C.w * A.w;
}

// Chrome blob: merged, orbiting spheres of liquid metal that mirror a studio sky (or the design's own
// gradient). M.z seed, M.w rotation. B: spheres, gooeyness, wobble, orbit. C: reflect gradient, bands,
// horizon, motion phase. D: highlight, rim, shadow, depth. Colors: sky, ground, rim.
float blobSdf(vec2 q, vec4 B, float ph, float seed) {
  float n = clamp(floor(B.x + 0.5), 1.0, 5.0);
  float k = max(B.y, 0.02);
  float d = length(q) - 0.72;
  for (int i = 1; i < 5; i++) {
    float fi = float(i);
    if (fi >= n) break;
    vec2 c = B.w * vec2(cos(ph * (i == 2 ? -1.0 : 1.0) + fi * 2.4 + seed), sin(ph * (i >= 3 ? 2.0 : 1.0) + fi * 1.7 + seed * 1.3));
    float rr = 0.36 + 0.2 * fract(sin(fi * 12.9898 + seed * 7.1) * 43758.5453);
    float di = length(q - c) - rr;
    float h = sat(0.5 + 0.5 * (d - di) / k);
    d = mix(d, di, h) - k * h * (1.0 - h);
  }
  if (B.z > 0.0) {
    float th = atan(q.y, q.x);
    vec2 g;
    d += B.z * 0.14 * psrd(vec2(cos(th), sin(th)) * 1.4 + seed, ph, g) * smoothstep(0.1, 0.6, length(q));
  }
  return d;
}

vec3 blobEl(vec3 col, vec2 p, float seed, float ang, vec4 A, vec4 B, vec4 C, vec4 D, vec3 c1, vec3 c2, vec3 c3) {
  float R = max(A.z, 0.003);
  vec2 q = rot(-ang) * (p - A.xy) / R;
  if (length(q) > 1.2 + B.w + B.z * 0.2 + 0.4) return col;
  float d = blobSdf(q, B, C.w, seed);
  float shade = 1.0;
  if (D.z > 0.0) {
    float ds = blobSdf(q - rot(-ang) * vec2(0.0, 0.14), B, C.w, seed);
    shade = 1.0 - D.z * 0.7 * (1.0 - smoothstep(-0.1, 0.4, ds)) * A.w;
  }
  float px = 1.0 / (u_res.y * R);
  float cov = 1.0 - smoothstep(-px, px, d);
  vec3 bg = col * shade;
  if (cov <= 0.0) return bg;
  float e = max(px, 0.002);
  vec2 gq = vec2(blobSdf(q + vec2(e, 0.0), B, C.w, seed) - d, blobSdf(q + vec2(0.0, e), B, C.w, seed) - d) / e;
  // Where drops merge the distance gradient fades to zero; let the surface flatten there instead of flipping.
  vec2 gn = rot(ang) * (gq / max(length(gq), 1.0));
  // Rounded near the edge, flatter inside; a slight dome keeps the middle from going perfectly flat.
  float s = max(1.0 - sat(-d / max(D.w, 0.05)), 0.3 * length(q));
  vec3 N = normalize(vec3(gn * s, sqrt(max(1.0 - s * s, 0.0)) + 1e-3));
  vec3 Rv = vec3(2.0 * N.z * N.xy, 2.0 * N.z * N.z - 1.0);
  float y = Rv.y + C.z;
  float b = max(C.y, 1.0);
  float hz = smoothstep(-0.03, 0.03, sin(y * PI * 0.5 * b));
  // Studio sky: brightest just above the horizon, deeper toward the top; ground dark at the horizon.
  vec3 sky = mix(mix(c1, vec3(1.0), 0.5), c1 * 0.4, pow(sat(abs(y)), 0.7));
  vec3 ground = mix(c2 * 0.15, mix(c2, c1, 0.18), pow(sat(abs(y)), 0.8));
  vec3 env = mix(sky, ground, hz);
  env = mix(env, gradAt(sat(0.5 + 0.45 * Rv.y + 0.2 * Rv.x)), C.x);
  vec3 c = env + c3 * D.y * pow(1.0 - N.z, 5.0);
  vec3 L = normalize(vec3(-0.45, -0.75, 0.5));
  c += D.x * 1.6 * pow(max(dot(Rv, L), 0.0), 90.0);
  return mix(bg, c, cov * A.w);
}

// Noise that repeats every 'period' along x, so a spinning surface has no seam.
float loopNoise(vec2 uv, float period, float alpha) {
  vec2 g;
  float t = fract(uv.x / period);
  float x = t * period;
  return mix(psrd(vec2(x, uv.y), alpha, g), psrd(vec2(x - period, uv.y), alpha, g), t);
}

#ifdef STYLE_MODES
// ---- Style modes. Each returns a position in the gradient (0 = its first color, 1 = its last),
// so palettes, color variations and code export work with them like any other mode.

float styleFbm(vec2 p, float alpha, int oct) {
  float sum = 0.0, amp = 0.5;
  vec2 g;
  for (int i = 0; i < 6; i++) {
    if (i >= oct) break;
    sum += amp * psrd(p, alpha * float(i + 1), g);
    p = mat2(1.6, 1.2, -1.2, 1.6) * p;
    amp *= 0.5;
  }
  return sum;
}

// Wind that loops: the field slides L along dir over one loop while a copy one loop behind fades
// in, so the last frame is the first again. Dividing by the blend's length keeps the contrast.
float windField(vec2 s, vec2 dir, float L, float lt, float alpha, int oct) {
  float a = styleFbm(s - dir * L * lt, alpha, oct);
  float b = styleFbm(s - dir * L * (lt - 1.0), alpha, oct);
  return (a * (1.0 - lt) + b * lt) / sqrt((1.0 - lt) * (1.0 - lt) + lt * lt);
}

// Sky: drifting clouds over a sky that gets lighter toward the horizon. The first color is the
// clouds' light side, the last the top of the sky.
// [0] scale, warp, wind, speed (cycles). [1] wind angle, cover, horizon, softness.
float skyT(vec2 p) {
  vec4 S0 = u_style[0];
  vec4 S1 = u_style[1];
  float lt = u_style[3].x;
  float alpha = u_style[3].y * S0.w;
  float sc = mix(3.4, 0.7, S0.x) / max(u_zoom, 0.05);
  vec2 dir = vec2(cos(S1.x), sin(S1.x));
  vec2 s = p * sc + u_seed * 0.05;
  float L = S0.z * 1.4 * sc;
  vec2 wv = vec2(windField(s * 0.5 + vec2(1.7, 9.2), dir, L * 0.5, lt, alpha, 3),
                 windField(s * 0.5 + vec2(8.3, 2.8), dir, L * 0.5, lt, alpha, 3));
  vec2 sw = s + wv * S0.y * 0.5;
  float n = windField(sw, dir, L, lt, alpha, 5) * 0.8 + 0.5;
  float soft = 0.2 + S1.w * 0.35;
  float lo = 0.64 - S1.y * 0.45;
  float dens = smoothstep(lo, lo + soft, n);
  // Light from above: cloud above a point shades it.
  float na = windField(sw + vec2(0.0, -0.22) * sc * 0.25, dir, L, lt, alpha, 3) * 0.8 + 0.5;
  float shade = smoothstep(lo, lo + soft * 1.4, na) * dens;
  float cloudT = mix(0.0, 0.34, shade);
  float skyTop = 1.0 - 0.52 * smoothstep(-0.55, 0.75, p.y + (S1.z - 0.5) * 0.7);
  return mix(skyTop, cloudT, dens);
}

// Aurora: curtains of light rising from a folding band, over a night sky with stars. The first
// color is the brightest light, the last the night.
// [0] scale, fold, drift, speed (cycles). [1] direction, curtain height, stars, band height.
float auroraT(vec2 p) {
  vec4 S0 = u_style[0];
  vec4 S1 = u_style[1];
  float lt = u_style[3].x;
  float alpha = u_style[3].y * S0.w;
  vec2 q = rot(-S1.x - PI * 0.5) * p;
  float sc = mix(2.6, 0.7, S0.x) / max(u_zoom, 0.05);
  float x = q.x * sc + u_seed.x * 0.1;
  float L = S0.z * 2.0;
  vec2 ex = vec2(1.0, 0.0);
  float path = windField(vec2(x * 0.3, 3.1), ex, L * 0.3, lt, alpha, 3);
  float yb = 0.25 - S1.w * 0.5 + S0.y * 0.6 * path + 0.05 * q.x;
  float h = yb - q.y;
  float Hc = 0.06 + S1.y * 0.42;
  float rx = x * 4.5 + 2.5 * path;
  float rays = pow(clamp(0.5 + 0.9 * windField(vec2(rx, h * 1.2 * sc), ex, L * 4.5, lt, alpha * 2.0, 3), 0.0, 1.0), 1.6);
  rays *= 0.72 + 0.28 * windField(vec2(rx * 3.1, h * 2.0 * sc + 7.0), ex, L * 13.95, lt, alpha * 3.0, 2);
  float prof = smoothstep(-0.035, 0.04, h) * exp(-max(h, 0.0) / Hc) + 0.35 * exp(-max(-h, 0.0) / 0.035) * (1.0 - smoothstep(-0.03, 0.03, h));
  float I = prof * (0.04 + 1.6 * rays);
  float h2 = yb - 0.1 - 0.07 * path - q.y;
  float prof2 = smoothstep(-0.02, 0.03, h2) * exp(-max(h2, 0.0) / (Hc * 1.4));
  float rays2 = pow(clamp(0.5 + 0.8 * windField(vec2(rx * 0.6 + 11.0, h2 * sc), ex, L * 4.2, lt, alpha * 2.0, 2), 0.0, 1.0), 2.0);
  I = max(I, prof2 * rays2 * 0.7);
  I *= 0.6 + 0.6 * windField(vec2(x * 0.8, 9.3), ex, L * 0.8, lt, alpha, 2);
  // A soft glow around the curtains.
  I += 0.2 * exp(-abs(h - Hc * 0.3) / (Hc * 0.8)) * rays;
  float t = 1.0 - clamp(I, 0.0, 1.0) * 0.96;
  t = min(t, 1.0 - 0.1 * smoothstep(-0.2, 0.7, p.y));
  if (S1.z > 0.0) {
    vec2 sp = p * 140.0;
    vec2 cell = floor(sp);
    vec2 hs = hash22(cell + 17.0);
    if (hs.x < 0.06 * S1.z + 0.005) {
      vec2 pos = cell + 0.25 + 0.5 * hash22(cell + 5.3);
      float dd = length(sp - pos);
      float tw = 0.6 + 0.4 * sin(TAU * lt * (1.0 + floor(hs.y * 3.0)) + hs.y * 20.0);
      float star = exp(-dd * dd * 14.0) * tw * (0.45 + 0.55 * hs.y) * (1.0 - clamp(I * 2.0, 0.0, 1.0));
      t = mix(t, 0.0, clamp(star * S1.z * 1.4, 0.0, 1.0));
    }
  }
  return t;
}

// Flow: the color spots, pulled through a double warp and a swirl around the focus point.
// [0] scale, distortion, swirl, speed (cycles).
vec2 flowWarp(vec2 p) {
  vec4 S0 = u_style[0];
  float alpha = u_style[3].y * S0.w;
  float sc = mix(1.8, 0.35, S0.x);
  vec2 s = p * sc + u_seed * 0.05;
  vec2 w = vec2(styleFbm(s, alpha, 2), styleFbm(s + vec2(5.2, 1.3), alpha, 2));
  vec2 w2 = vec2(styleFbm(s + 1.5 * w + vec2(1.7, 9.2), alpha, 2), styleFbm(s + 1.5 * w + vec2(8.3, 2.8), alpha, 2));
  vec2 q = p + (w * 0.7 + w2 * 0.4) * S0.y * 0.55;
  vec2 dc = q - u_center;
  return u_center + rot(S0.z * 5.0 * exp(-dot(dc, dc) * 3.0)) * dc;
}

// Mist: mountain ranges one behind the other, fading into haze, with a sun. Colors run from the sun
// (first) through the haze and the top of the sky to the nearest range (last).
// [0] ranges, horizon, peaks, sharpness. [1] haze, sun size, sun across, drift.
float mistRidge(float x, float row, float sharp, float L, float lt) {
  float n = windField(vec2(x, row * 7.31 + u_seed.x * 0.1), vec2(1.0, 0.0), L, lt, 0.0, 4);
  float rolling = n * 0.75 + 0.5;
  if (sharp <= 0.0) return rolling;
  // Sharp peaks come from their own noise, so they never cancel the rolling hills out.
  float n2 = windField(vec2(x * 1.15 + 17.3, row * 4.1 + 40.0), vec2(1.0, 0.0), L * 1.15, lt, 0.0, 4);
  float r = clamp(1.0 - abs(n2) * 1.25, 0.0, 1.0);
  float big = windField(vec2(x * 0.35 + 3.7, row * 2.9), vec2(1.0, 0.0), L * 0.35, lt, 0.0, 2) * 0.9 + 0.5;
  return mix(rolling, r * r * 0.65 + 0.35 * big, sharp);
}
float mistT(vec2 p) {
  vec4 S0 = u_style[0];
  vec4 S1 = u_style[1];
  float lt = u_style[3].x;
  int N = int(clamp(S0.x, 1.0, 8.0) + 0.5);
  float z = max(u_zoom, 0.05);
  float hz = -0.5 + clamp(S0.y, 0.05, 0.95);
  float aa = 1.5 / u_res.y;
  // Sky: the haze color at the horizon, the sky's own color higher up, and the sun.
  float t = mix(0.25, 0.5, smoothstep(hz, hz - 0.85, p.y));
  float glow = 0.0;
  if (S1.y > 0.0) {
    float sr = 0.02 + 0.08 * S1.y;
    vec2 sp = vec2((S1.z - 0.5) * u_aspect * 0.9, hz - 0.06 - 0.12 * S1.y);
    float sd = length(p - sp);
    glow = exp(-max(sd - sr, 0.0) / (0.06 + sr * 3.0));
    t = mix(t * (1.0 - 0.8 * glow), 0.0, smoothstep(sr + aa, sr - aa, sd));
  }
  t = mix(t, 0.25, S1.x * 0.6 * exp(-abs(p.y - hz) / 0.06));
  // Ranges from the nearest back, until one covers the point completely.
  float acc = 0.0, cov = 0.0;
  float span = 0.5 - hz;
  for (int j = 0; j < 8; j++) {
    if (j >= N) break;
    int k = N - 1 - j;
    float f = (float(k) + 1.0) / float(N);
    float base = hz + span * float(k) / float(N) * 1.02;
    float amp = S0.z * (0.07 + 0.3 * f) * mix(1.0, 0.7, span);
    float fr = mix(4.2, 1.5, f) / z;
    float L = S1.w * (0.25 + 1.5 * f) * fr * 0.35;
    float top = base - amp * mistRidge(p.x * fr, float(k), S0.w, L, lt);
    float c = smoothstep(top - aa, top + aa, p.y);
    if (c <= 0.0) continue;
    // Each range is darkest along its ridge and sinks into mist toward its foot.
    float tk = mix(0.62, 1.0, f);
    tk = mix(tk, 0.25, S1.x * (1.0 - f) * 0.85);
    tk = mix(tk, 0.0, glow * S1.x * (1.0 - f) * 0.5);
    float wisp = windField(vec2(p.x * 2.2 / z, p.y * 9.0 + float(k) * 3.7), vec2(1.0, 0.0), L * 1.5 + S1.w * 2.0, lt, 0.0, 3);
    float gap = span / float(N) * 1.6 + 0.02;
    float below = mix(p.y - top, p.y - (base - amp * 0.45), 0.7);
    float fog = S1.x * smoothstep(0.0, gap, below) * clamp(0.7 + 0.8 * wisp, 0.0, 1.0) * (1.0 - 0.55 * f);
    tk = mix(tk, 0.25, fog);
    acc += (1.0 - cov) * c * tk;
    cov += (1.0 - cov) * c;
    if (cov > 0.999) break;
  }
  return acc + (1.0 - cov) * t;
}

// Silk: fabric draped in folds, lit from one side, with a sheen. Colors run from the highlights
// (first) to the deepest shadows in the folds (last).
// [0] folds, depth, drape, speed (cycles). [1] angle, gather, close-up, light angle. [2] lustre, highlights, weave.
float silkH(vec2 q, float alpha, float lt, float fr) {
  vec4 S0 = u_style[0];
  float g = u_style[1].y;
  float x = q.x * mix(1.0, 0.35, g * smoothstep(0.8, -0.8, q.y));
  float n = styleFbm(q * 0.75 + u_seed * 0.05, alpha, 3);
  float ph = x * fr + S0.z * 3.5 * n + q.y * S0.z * 1.5;
  float Tt = TAU * lt * S0.w;
  return 0.6 * sin(ph + Tt) + 0.28 * sin(ph * 2.0 + 1.3 + 2.5 * n - Tt) + 0.12 * sin(ph * 3.0 + 4.1 + Tt * 2.0) + S0.z * 0.7 * n;
}
float silkT(vec2 p) {
  vec4 S0 = u_style[0];
  vec4 S1 = u_style[1];
  vec4 S2 = u_style[2];
  float lt = u_style[3].x;
  float alpha = u_style[3].y * S0.w;
  float z = max(u_zoom, 0.05) * mix(1.0, 2.6, S1.z);
  vec2 q = rot(S1.x) * p / z;
  float fr = mix(8.0, 40.0, S0.x);
  float e = 0.0015 / z;
  float h0 = silkH(q, alpha, lt, fr);
  float hx = silkH(q + vec2(e, 0.0), alpha, lt, fr);
  float hy = silkH(q + vec2(0.0, e), alpha, lt, fr);
  float hs = (0.1 + 1.1 * S0.y) / fr;
  vec3 n = normalize(vec3(-(hx - h0) / e * hs, -(hy - h0) / e * hs, 1.0));
  vec3 L = normalize(vec3(cos(S1.w - S1.x), sin(S1.w - S1.x), 0.75));
  float diff = clamp(dot(n, L) * 0.6 + 0.4, 0.0, 1.0);
  diff *= diff;
  vec3 H = normalize(L + vec3(0.0, 0.0, 1.0));
  float spec = pow(max(dot(n, H), 0.0), mix(6.0, 90.0, S2.x)) * S2.y * mix(0.7, 1.5, S2.x);
  float ao = 0.55 + 0.45 * smoothstep(-1.2, 1.0, h0);
  float B = (0.06 + 0.9 * diff) * ao + spec;
  if (S2.z > 0.0) {
    vec2 wq = rot(S1.x) * p * u_res.y * 1.7;
    B *= 1.0 + S2.z * 0.07 * sin(wq.x) * sin(wq.y);
  }
  return 1.0 - clamp(B, 0.0, 1.0);
}

// Skyline: a city against the sky in up to three rows fading into haze, with lit windows and an
// optional reflection in water. Colors run from the sun and the windows (first) through the sky to
// the nearest buildings (last).
// [0] height, density, windows, twinkle (cycles). [1] horizon, haze, sun, water. [2] rows, city (0 downtown, 1 towers, 2 old town), sun across.
float cityTop(float x, float row, float city, out vec4 bld) {
  float cell = floor(x);
  float top = 0.0;
  bld = vec4(0.0);
  for (int o = -1; o <= 1; o++) {
    float c = cell + float(o);
    vec2 h1 = hash22(vec2(c * 1.13 + 0.5, row * 17.0 + 3.1));
    vec2 h2 = hash22(vec2(c * 0.71 + 71.3, row * 5.0 + 9.7));
    float cx = c + 0.5 + (h1.x - 0.5) * 0.5;
    float hw, hh;
    if (city < 0.5) { hw = 0.3 + 0.45 * h1.y; hh = 0.22 + 0.78 * pow(h2.x, 1.6); }
    else if (city < 1.5) { hw = 0.18 + 0.3 * h1.y; hh = 0.3 + 0.9 * pow(h2.x, 1.3); }
    else { hw = 0.38 + 0.35 * h1.y; hh = 0.12 + 0.22 * h2.x; }
    float u = (x - cx) / hw;
    if (abs(u) >= 1.0) continue;
    float au = abs(u);
    float roof = 0.0;
    float kind = h2.y;
    if (city < 0.5) {
      if (kind < 0.25) roof = au < 0.6 ? hh * 0.12 : 0.0;
      else if (kind < 0.42) roof = au < 0.06 ? hh * 0.3 : 0.0;
      else if (kind < 0.55) roof = hh * 0.1 * (1.0 - au);
    } else if (city < 1.5) {
      if (kind < 0.45) roof = hh * 0.35 * max(1.0 - au / 0.7, 0.0);
      else if (kind < 0.7) roof = au < 0.05 ? hh * 0.25 : (au < 0.55 ? hh * 0.06 : 0.0);
    } else {
      if (kind < 0.55) roof = hw * 0.18 * (1.0 - au);
      else if (kind < 0.75) roof = hw * 0.35 * sqrt(max(1.0 - u * u / 0.3, 0.0));
      else if (kind < 0.85) roof = au < 0.1 ? hh * 2.2 * (1.0 - au / 0.1) : 0.0;
    }
    float ht = hh + roof;
    if (ht > top) {
      top = ht;
      bld = vec4(cx - hw, 2.0 * hw, hh, c);
    }
  }
  return top;
}
float skylineScene(vec2 p, float lt) {
  vec4 S0 = u_style[0];
  vec4 S1 = u_style[1];
  vec4 S2 = u_style[2];
  float z = max(u_zoom, 0.05);
  float gy = -0.5 + clamp(S1.x, 0.2, 0.95);
  float aa = 1.5 / u_res.y;
  float t = mix(0.25, 0.5, smoothstep(gy, gy - 0.9, p.y));
  if (S1.z > 0.0) {
    float sr = 0.025 + 0.08 * S1.z;
    vec2 sp = vec2((S2.z - 0.5) * u_aspect * 0.9, gy - 0.1 - 0.14 * S1.z);
    float sd = length(p - sp);
    float glow = exp(-max(sd - sr, 0.0) / (0.07 + sr * 3.0));
    t = mix(t * (1.0 - 0.7 * glow), 0.0, smoothstep(sr + aa, sr - aa, sd));
  }
  int R = int(clamp(S2.x, 1.0, 3.0) + 0.5);
  float acc = 0.0, cov = 0.0;
  for (int j = 0; j < 3; j++) {
    if (j >= R) break;
    int k = R - 1 - j;
    float f = (float(k) + 1.0) / float(R);
    float dens = mix(16.0, 7.0, f) * (0.55 + 0.9 * S0.y) / z;
    float H = (0.1 + 0.55 * S0.x) * mix(1.15, 0.8, f) * (R == 1 ? 0.9 : 1.0);
    vec4 bld;
    float x = p.x * dens + float(k) * 37.7 + u_seed.x;
    float top = gy - H * cityTop(x, float(k), S2.y, bld);
    float c = smoothstep(top - aa, top + aa, p.y);
    if (c <= 0.0) continue;
    float tk = mix(0.72, 1.0, f);
    tk = mix(tk, 0.25, S1.y * (1.0 - f) * 0.75);
    tk = mix(tk, 0.28, S1.y * 0.55 * smoothstep(gy - 0.1, gy, p.y) * (1.0 - 0.4 * f));
    // Windows: a grid on each building's face, some lit, a few turning on and off.
    if (S0.z > 0.0) {
      float ws = mix(0.006, 0.011, f) / z * (S2.y > 1.5 ? 1.4 : 1.0);
      float bw = bld.y / dens;
      float ncol = floor(bw / ws);
      float nrow = floor(H * bld.z / (ws * 1.35));
      vec2 wc = vec2(((x - bld.x) / dens - (bw - ncol * ws) * 0.5) / ws, (gy - p.y) / (ws * 1.35));
      vec2 wi = floor(wc);
      vec2 wf = fract(wc);
      if (wi.x >= 1.0 && wi.x <= ncol - 2.0 && wi.y >= 1.0 && wi.y <= nrow - 2.0) {
        vec2 wh = hash22(wi + bld.w * 13.1 + float(k) * 91.0);
        vec2 wh2 = hash22(wi * 1.7 + bld.w * 31.0 + 5.0);
        float lit = step(wh.x, S0.z * 0.75);
        if (S0.w > 0.0 && wh2.x < 0.3) lit = step(0.5, fract(wh2.y + lt * S0.w * (1.0 + floor(wh.y * 2.0)))) * step(wh.x, 0.9);
        float mx = smoothstep(0.18, 0.28, wf.x) * smoothstep(0.82, 0.72, wf.x) * smoothstep(0.2, 0.32, wf.y) * smoothstep(0.85, 0.73, wf.y);
        tk = mix(tk, 0.03 + 0.1 * wh.y, lit * mx * mix(0.55, 1.0, f));
      }
    }
    acc += (1.0 - cov) * c * tk;
    cov += (1.0 - cov) * c;
    if (cov > 0.999) break;
  }
  return acc + (1.0 - cov) * t;
}
// Pools: soft round pools of color (centers and sizes in u_meshPos / u_meshT) whose light adds up, so
// where two come close their outer colors run together. 0 far from all of them, 1 at a center.
float poolsT(vec2 p) {
  float f = 0.0;
  for (int i = 0; i < 16; i++) {
    if (i >= u_meshCount) break;
    vec2 dd = (p - u_meshPos[i]) / max(u_meshT[i], 0.01);
    f += exp(-dot(dd, dd));
  }
  return clamp(f, 0.0, 1.0);
}
float skylineT(vec2 p) {
  vec4 S1 = u_style[1];
  float lt = u_style[3].x;
  float gy = -0.5 + clamp(S1.x, 0.2, 0.95);
  if (p.y <= gy) return skylineScene(p, lt);
  float d = p.y - gy;
  if (S1.w <= 0.0) return 1.0;
  // Water: the city mirrored, broken up by ripples, darker further down.
  float rip = sin(d * 260.0 / (0.25 + d * 3.0) + TAU * lt * 2.0) * 0.5 + 0.5 * sin(p.x * 9.0 + d * 90.0 - TAU * lt);
  float rx = rip * S1.w * 0.006 * (0.4 + d * 6.0);
  float r = skylineScene(vec2(p.x + rx, gy - d * (1.0 + 0.15 * S1.w)), lt);
  float dark = mix(1.0, r, S1.w * 0.85) ;
  return mix(dark, 1.0, clamp(0.12 + d * 1.2, 0.0, 0.7) * (1.0 - 0.4 * S1.w));
}

// Watercolor: each color after the first is a wash of pigment around its dot, glazed over paper
// (the first color) like real paint: pigment darkens what is under it, settles unevenly, pools at
// its dry edges, blooms and granulates into the paper's grain.
// [0] size, wetness, pigment, speed (cycles). [1] dry edges, blooms, granulation, wash (0 wet, 1 pools, 2 glaze).
// [2] paper tooth, paper warmth, form (0 washes, 1 flowers, 2 leaves, 3 flowers and leaves, 4 flowers
// on stems), petals.
// A color lighter than the paper is laid on top (lifted, like white gouache) instead of
// darkening it, so pale flowers can bloom on a dark ground.
float paperNoise(vec2 p) {
  vec2 i = floor(p), f = fract(p);
  f = f * f * (3.0 - 2.0 * f);
  float a = hash22(i).x, b = hash22(i + vec2(1.0, 0.0)).x, c = hash22(i + vec2(0.0, 1.0)).x, d = hash22(i + 1.0).x;
  return mix(mix(a, b, f.x), mix(c, d, f.x), f.y);
}
vec3 watercolor(vec2 p, out float tv) {
  vec4 S0 = u_style[0];
  vec4 S1 = u_style[1];
  vec4 S2 = u_style[2];
  vec4 S4 = u_style[4];
  vec4 S5 = u_style[5];
  float alpha = u_style[3].y * S0.w;
  int wash = int(S1.w + 0.5);
  float wet = S0.y;
  float z = max(u_zoom, 0.05);
  vec3 col = gradAt(curveAt(wrapT(u_meshT[0] + u_offset), 2.0));
  col *= mix(vec3(1.0), vec3(1.0, 0.95, 0.84), S2.y);
  // The paper's grain, fine and at the scale of the paint.
  vec2 pp = p * u_res.y / 4.0;
  float grain = paperNoise(pp) * 0.45 + paperNoise(pp * 0.3 + 7.0) * 0.35 + paperNoise(pp * 0.08 + 3.0) * 0.2;
  float R = (0.12 + 0.5 * S0.x) / z;
  vec2 s = p * 2.0 / z + u_seed * 0.05;
  vec2 w = vec2(styleFbm(s, alpha, 3), styleFbm(s + vec2(5.2, 1.3), alpha, 3));
  float soft = wash == 0 ? 0.06 + 0.3 * wet : (wash == 1 ? 0.012 + 0.04 * wet : 0.15 + 0.3 * wet);
  float roughK = (wash == 2 ? 0.07 : 0.16) + 0.28 * wet;
  float rimK = wash == 1 ? 1.5 : (wash == 2 ? 0.35 : 0.9);
  float mottK = wash == 2 ? 0.25 : (wash == 1 ? 0.8 : 0.55);
  float total = 0.0;
  float paperLum = dot(col, vec3(0.299, 0.587, 0.114));
  int form0 = int(S2.z + 0.5);
  // [3].z how much the flowers' centers take a color of their own ([4].rgb; [4].w stamens), [3].w how
  // sparse foliage is; [5] round petals, slender leaves, how many washes lie plain behind the rest,
  // buds on the stems.
  float cMix = u_style[3].z;
  bool ownCenter = cMix > 0.0;
  bool roundP = S5.x > 0.5;
  for (int i = 1; i < 16; i++) {
    if (i >= u_meshCount) break;
    float fi = float(i);
    // What this wash paints: 0 a loose wash, 1 a flower, 2 a leaf, 5 foliage dabs, 6 a lily pad.
    int form = form0;
    if (fi < S5.z + 0.5) form = 0;
    else if (form == 3) form = int(mod(fi, 3.0)) == 0 ? 2 : 1;
    else if (form == 6) form = int(mod(fi, 3.0)) == 0 ? 4 : 6;
    bool sprig = form == 4;
    bool tiny = sprig && form0 == 6;
    if (sprig) form = 1;
    // Flowers and leaves keep their shape: the water moves them much less than a loose wash.
    vec2 q = p + w * (form == 0 ? 0.08 + 0.3 * wet : (form == 5 ? 0.03 + 0.08 * wet : 0.015 + 0.05 * wet)) * R * 3.0;
    // A wash too far from this pixel to reach it is skipped before its noise is worked out. Each
    // shape's d below grows with the distance from its middle, and the roughness (noise, never
    // beyond ±1.25) can only pull it in so far; the paint shows where d < 1 + soft. Leaves bend
    // and stretch too freely for a simple bound, so they're always worked out.
    {
      float r0 = length(q - u_meshPos[i]);
      float reach = 1e9;
      if (form == 0) reach = R * (1.0 + soft + 1.25 * roughK);
      else if (form == 1) {
        float Ri0 = R * (0.75 + 0.5 * fract(fi * 0.618)) * (tiny ? 0.25 : 1.0);
        reach = Ri0 * (roundP ? 0.58 + 0.624 * (1.0 + soft + 0.5 * roughK) : 1.0 + soft + 0.625 * roughK);
        if (sprig) reach = max(reach, Ri0 * 3.3);
      } else if (form == 5) reach = R * (1.7 + max(-0.7 * u_style[3].w, 0.0) + 0.16 * (1.0 + soft + 0.75 * roughK));
      else if (form == 6) reach = R * (0.8 + 0.45 * fract(fi * 0.618)) * (1.0 + soft + 0.15 * roughK);
      if (r0 > reach * 1.02) continue;
    }
    float rough = styleFbm(q / R * 1.3 + fi * 3.7, alpha, 3) + 0.35 * styleFbm(q / R * 7.0 + fi * 1.9, alpha, 2);
    vec2 rel = q - u_meshPos[i];
    float d;
    float center = 0.0;
    float vein = 0.0;
    float extra = 0.0;
    float edgeDark = 0.0;
    if (form == 1) {
      // A flower: petals around the dot, each wash turned its own way, a little larger or smaller.
      float Ri = R * (0.75 + 0.5 * fract(fi * 0.618)) * (tiny ? 0.25 : 1.0);
      float a = atan(rel.y, rel.x) + fi * 2.39;
      float n = max(3.0, floor(S2.w + 0.5));
      float r = length(rel);
      if (roundP) {
        // Round petals, each a translucent layer of its own: darker where they overlap, with a dry
        // edge of its own showing through the others.
        float best = 9.0, layers = 0.0, edges = 0.0;
        for (int k = 0; k < 9; k++) {
          if (float(k) >= n) break;
          float ak = (float(k) + 0.5 * fract(fi * 0.37 + float(k) * 0.61) - 0.25) * TAU / n - fi * 2.39;
          vec2 dir = vec2(cos(ak), sin(ak));
          vec2 o = rel - dir * Ri * 0.58;
          float sz = 0.4 + 0.08 * fract(float(k) * 0.73 + fi * 0.29);
          // A teardrop: narrow where it meets the center, full and round at its tip.
          float u = dot(o, dir) / (Ri * sz);
          float v = dot(o, vec2(-dir.y, dir.x)) / (Ri * sz);
          float dk = length(vec2(u / 1.3, v / (0.55 + 0.45 * sat(0.6 + 0.5 * u)))) + rough * roughK * 0.4;
          best = min(best, dk);
          float ck = smoothstep(-soft, soft * 0.5, 1.0 - dk);
          layers += ck;
          edges += exp(-abs(1.0 - dk) / (0.05 + 0.1 * wet)) * ck * smoothstep(0.25, 0.7, r / Ri);
        }
        // The heart of the flower, where the petals meet.
        d = min(best, r / (Ri * 0.3) + rough * roughK * 0.3);
        extra = 0.45 * max(layers - 1.0, 0.0) + S1.x * 0.5 * edges;
        edgeDark = S1.x * edges;
      } else {
        float pet = pow(abs(cos(a * n * 0.5)), 0.7);
        d = r / (Ri * (0.3 + 0.7 * pet)) + rough * roughK * 0.5;
        vein = pow(abs(cos(a * n * 0.5)), 24.0) * smoothstep(0.1, 0.5, r / Ri) * 0.35;
      }
      center = exp(-r / (Ri * (roundP ? 0.12 : 0.11)));
      // Stamens: a dark heart bursting out in bristly spikes.
      if (S4.w > 0.0) {
        vec2 ca = vec2(cos(a), sin(a));
        float spikes = 0.45 + 1.1 * abs(styleFbm(ca * 9.0 + fi * 5.1, alpha * 0.5, 3)) + 0.5 * abs(styleFbm(ca * 26.0 + fi * 2.3, alpha * 0.5, 2));
        float rb = Ri * (0.05 + 0.5 * S4.w) * spikes;
        float burst = 1.0 - smoothstep(rb * 0.45, rb, r + rough * Ri * 0.03);
        center = max(center, burst * (0.65 + 0.35 * S4.w));
      }
      if (sprig) {
        // On a thin stem that bends down from it, with a few buds along the way.
        float sy = rel.y / Ri;
        float bend = (fract(fi * 0.37) - 0.5) * 0.9;
        float sx = rel.x / Ri - bend * sy * sy * 0.25;
        float stem = (1.0 - smoothstep(0.012, 0.03, abs(sx) * (tiny ? 0.5 : 1.0))) * step(0.2, sy) * (1.0 - smoothstep(2.2, 3.0, sy));
        d = min(d, mix(9.0, 0.35, stem));
        vein += stem * 0.8;
        if (S5.w > 0.0) {
          // Buds on short twigs off the stem.
          for (int k = 0; k < 2; k++) {
            float side = k == 0 ? -1.0 : 1.0;
            float by = 1.1 + 0.8 * fract(fi * 0.53 + float(k) * 0.41);
            vec2 bc = vec2(bend * by * by * 0.25 + side * 0.32, by - 0.18);
            float bd = length((rel / Ri - bc) * vec2(1.0, 0.75)) / (0.13 * S5.w + 0.02);
            d = min(d, bd);
            center = max(center, exp(-bd * 2.0) * 0.4);
          }
        }
      }
    } else if (form == 2) {
      // A leaf: pointed at both ends, with a darker vein down its middle; slender ones are long
      // blades that bend a little.
      float sl = S5.y;
      float Ri = R * (0.8 + 0.5 * fract(fi * 0.618));
      float a = fi * 2.39 + 0.6;
      vec2 l = mat2(cos(a), sin(a), -sin(a), cos(a)) * rel;
      float L = Ri * 1.25 * (1.0 + 1.8 * sl);
      float x = l.x / L;
      l.y += (fract(fi * 0.71) - 0.5) * 0.6 * sl * Ri * x * x;
      float wd = Ri * 0.42 * (1.0 - 0.55 * sl) * max(1.0 - x * x, 0.04);
      d = length(vec2(x, l.y / wd * (1.0 - 0.5 * x * x))) + rough * roughK * 0.6;
      vein = exp(-abs(l.y + 0.08 * Ri * x * x) / (Ri * 0.02)) * step(abs(x), 0.92) * 0.6;
    } else if (form == 5) {
      // Foliage: a cluster of small round dabs, like leaves painted with the tip of a brush or a
      // sponge, dense in the middle and scattered toward the edge, darker where they overlap.
      float cs = R * 0.16;
      vec2 g = rel / cs + fi * 7.3;
      vec2 cell = floor(g);
      float best = 9.0, cnt = 0.0, tone = 0.0;
      for (int by = -1; by <= 1; by++) {
        for (int bx = -1; bx <= 1; bx++) {
          vec2 cc = cell + vec2(float(bx), float(by));
          vec2 hh = hash22(cc + 5.1);
          vec2 pos = cc + 0.5 + (hash22(cc + 9.7) - 0.5) * 0.8;
          float fall = length((pos - fi * 7.3) * cs) / R + 0.6 * styleFbm((pos - fi * 7.3) * 0.22, 0.0, 2);
          if (hh.x > 1.1 - fall - 0.7 * u_style[3].w) continue;
          float dd = length(g - pos) / (0.5 + 0.45 * hh.y);
          if (dd < best) { best = dd; tone = hh.y; }
          cnt += smoothstep(1.05, 0.7, dd);
        }
      }
      d = best + rough * roughK * 0.6;
      extra = 0.45 * max(cnt - 1.0, 0.0) - 0.35 * tone;
    } else if (form == 6) {
      // A lily pad: a round leaf with fine veins fanning out from near its middle.
      float Ri = R * (0.8 + 0.45 * fract(fi * 0.618));
      vec2 o = rel - vec2(cos(fi * 1.7), sin(fi * 1.7)) * Ri * 0.08;
      float r = length(o);
      float a = atan(o.y, o.x) + fi * 1.3;
      d = length(rel) / Ri + rough * roughK * 0.12;
      float nv = 11.0 + mod(fi, 4.0);
      float av = abs(fract(a * nv / TAU + 0.5) - 0.5) * TAU / nv;
      vein = exp(-av * r / (Ri * 0.012)) * smoothstep(0.04, 0.2, r / Ri) * (1.0 - smoothstep(0.8, 0.97, r / Ri)) * 0.45;
      center = exp(-r / (Ri * 0.03)) * 0.6;
    } else {
      d = length(rel) / R + rough * roughK;
    }
    float f = 1.0 - d;
    float cov = smoothstep(-soft, soft * 0.5, f);
    if (cov <= 0.0) continue;
    float mott = styleFbm(q / R * 0.9 + fi * 9.1 + 2.0, alpha, 3);
    float dens = S0.z * (0.7 + mottK * mott) * mix(1.0, 0.8, smoothstep(0.0, 0.6, f));
    // Dry edge: pigment gathers where the wash stopped.
    float rim = exp(-max(f, 0.0) / (wash == 1 ? 0.045 : 0.08)) * smoothstep(-soft * 0.4, soft * 0.2, f);
    dens += S1.x * rim * rimK;
    float edgeAdd = S1.x * rim * rimK + edgeDark * 0.5 * S0.z;
    // Blooms: water pushed back into the drying wash, pale inside with a crinkled dark rim.
    if (S1.y > 0.0) {
      vec2 bs = q / R * 2.2 + fi * 13.1;
      vec2 cell = floor(bs);
      float bd = 9.0;
      for (int by = -1; by <= 1; by++) {
        for (int bx = -1; bx <= 1; bx++) {
          vec2 cc = cell + vec2(float(bx), float(by));
          vec2 hh = hash22(cc + 3.3);
          if (hh.x > S1.y * 0.6) continue;
          vec2 pos = cc + 0.2 + 0.6 * hash22(cc + 9.1);
          bd = min(bd, length(bs - pos) / (0.25 + 0.3 * hh.y) + rough * 0.9);
        }
      }
      float inner = smoothstep(1.0, 0.6, bd);
      float ring = exp(-abs(bd - 1.0) / 0.07);
      dens = dens * (1.0 - 0.7 * inner * S1.y) + 0.7 * ring * S1.y * cov;
    }
    dens *= 1.0 + S1.z * (grain - 0.5) * 1.1;
    dens += (extra + vein + center * 1.4 * (1.0 - cMix)) * S0.z;
    vec3 pig = gradAt(curveAt(wrapT(u_meshT[i] + u_offset), 2.0));
    if (dot(pig, vec3(0.299, 0.587, 0.114)) > paperLum + 0.04) {
      // Lighter than the paper: laid on top, opaque where it is thick, with its center and
      // veins a touch deeper.
      col = mix(col, pig * (1.0 - 0.35 * (center * (1.0 - cMix) + vein)), sat(max(dens - edgeAdd, 0.0) * cov * 0.95));
      // Its edges dry a little darker, like the paper's color gathering there.
      col *= 1.0 - min(0.25, 0.11 * (S1.x * rim * rimK + edgeDark)) * cov;
    } else {
      col *= pow(max(pig, vec3(0.003)), vec3(max(dens, 0.0) * cov));
    }
    // A center of its own color: soft and dark, with the stamens.
    if (ownCenter && center > 0.0) col = mix(col, S4.rgb * (0.85 + 0.3 * grain), sat(center * 1.3 * min(S0.z, 1.0)) * cov * cMix);
    total += dens * cov;
  }
  tv = clamp(total * 0.5, 0.0, 1.0);
  return max(col, 0.0);
}

// Ocean: the sea seen from high above, as from orbit. A height field (with its slope worked out
// alongside) makes the land (the first color) and the sea floor: the water runs from the shallows
// to the deep (the last color), white surf (the second color) breaks along the shore, lines of
// waves roll in toward it, the sun glints on the water and clouds can drift over it all.
// [0] scale, land, coast detail, speed (cycles). [1] shallows, surf, waves, sparkle.
// [2] clouds, layout (0 coast, 1 islands, 2 atoll, 3 open sea), angle (radians), relief.
// [4] mottle (cloudy patches in the water), specks (pigment and spray), contours (depth bands).
float oceanFbm(vec2 p, int oct, out vec2 g) {
  float sum = 0.0, amp = 0.5;
  mat2 M = mat2(1.6, 1.2, -1.2, 1.6);
  mat2 J = mat2(1.0);
  g = vec2(0.0);
  for (int i = 0; i < 7; i++) {
    if (i >= oct) break;
    vec2 gi;
    sum += amp * psrd(p, 0.0, gi);
    // The slope of an octave read at J p is J^T times its own slope.
    g += amp * (gi * J);
    p = M * p;
    J = M * J;
    amp *= 0.5;
  }
  return sum;
}
vec3 oceanColor(float t) {
  return gradAt(curveAt(wrapT(t + u_offset), 2.0));
}
vec3 oceanView(vec2 p, out float tv) {
  vec4 S0 = u_style[0];
  vec4 S1 = u_style[1];
  vec4 S2 = u_style[2];
  vec4 S4 = u_style[4];
  float lt = u_style[3].x;
  float cyc = S0.w;
  float alpha = u_style[3].y * cyc;
  int lay = int(S2.y + 0.5);
  float z = max(u_zoom, 0.05);
  // Features per canvas unit: small scale is a wide view of many islands, large a close one.
  float k = mix(4.6, 0.9, sat(S0.x)) / z;
  vec2 s = p * k + u_seed * vec2(0.071, 0.053);
  float px = k / u_res.y;
  vec2 dir = vec2(cos(S2.z), sin(S2.z));

  // The land and the sea floor. The coast is warped so bays and headlands curl. The broad shape
  // (two octaves) steers the waves; the fine one (more with Coast detail) draws the shore.
  vec2 wq = vec2(styleFbm(s * 0.45 + 3.1, 0.0, 2), styleFbm(s * 0.45 + 8.7, 0.0, 2));
  vec2 sw = s + wq * 0.5;
  float amp = lay == 2 ? 0.4 : (lay == 0 ? 1.0 : 1.4);
  vec2 g0;
  vec2 g1;
  float H0 = oceanFbm(sw, 2, g0) * amp;
  // The fine shore is read with a gentler warp than the broad one (6.4 times the warp would comb it into streaks).
  float H1 = oceanFbm(s * 6.4 + wq * 0.8 + 1.7, 1 + int(sat(S0.z) * 4.0 + 0.5), g1) * amp * 0.25 * (0.4 + sat(S0.z));
  g0 *= amp;
  g1 *= amp * 0.25 * (0.4 + sat(S0.z)) * 6.4;
  float L = mix(0.75, -0.55, sat(S0.y));
  float B = 0.0;
  vec2 gb = vec2(0.0);
  if (lay == 0) {
    // A coast: the land rises toward one side.
    B = dot(p, dir) * 1.6;
    gb = dir * 1.6 / k;
    L = mix(0.9, -0.9, sat(S0.y));
  } else if (lay == 2) {
    // An atoll: a ring of reef and islets around a shallow lagoon, the ocean falling away outside.
    // Rising gently from the lagoon to the reef, then falling steeply outside it (a smooth bend, so
    // the reef has no seam).
    float R = 0.34 * min(u_aspect, 1.0);
    float r = length(p);
    float x = r - R;
    float q = sqrt(x * x + 0.0016);
    B = 0.32 + 0.5 * x - 2.75 * (x + q);
    gb = (r > 1e-4 ? p / r : vec2(0.0)) * (0.5 - 2.75 * (1.0 + x / q)) / k;
    L = mix(0.5, 0.05, sat(S0.y));
  }
  float hLow = H0 + B - L;
  // The fine detail belongs to the shore: out over deeper water it fades, so the sea stays soft.
  float near = smoothstep(-0.32, -0.04, hLow);
  float h = hLow + H1 * near;
  vec2 gLow = g0 + gb;
  vec2 g = gLow + g1 * near;
  // Signed distance to the shore (in the field's units): above zero on land.
  float dist = h / max(length(g), 0.25);
  float distLow = hLow / max(length(gLow), 0.25);
  float landM = lay == 3 ? 0.0 : smoothstep(-px, px, dist);
  float dw = max(-dist, 0.0);

  // Water: shallow over the shelf, then deep; the floor shows through the shallows.
  float shelf = 0.04 + 0.5 * S1.x;
  // Open sea: sand banks under the swell, shallowest at their hearts, with ripples of sand.
  float dep = lay == 3 ? 0.12 + 0.88 * smoothstep(-0.12, 0.12 + shelf * 1.4, -h) - 0.1 * smoothstep(0.0, 0.35, h)
    : 1.0 - exp(-max(-h, 0.0) / shelf);
  float bed = styleFbm(s * 3.0 + 11.0, 0.0, 3);
  dep += bed * (lay == 3 ? 0.3 : 0.12) * (1.0 - dep) * (0.4 + dep);
  if (lay == 3) {
    // Channels the tide has cut across the banks, branching like roots.
    float ch = abs(styleFbm(s * 1.6 + wq * 1.5 + 13.0, 0.0, 4));
    dep += 0.3 * (1.0 - smoothstep(0.0, 0.16, ch)) * (1.0 - smoothstep(0.35, 0.9, dep));
  }
  dep += styleFbm(s * 0.7 + 21.0, alpha, 2) * 0.06;
  // Mottle: soft, cloudy patches of darker and lighter water, like pigment pooling in a wash.
  if (S4.x > 0.0) {
    float mot = styleFbm(s * 0.38 + 91.0, alpha * 0.5, 3) + 0.5 * styleFbm(s * 1.15 + 97.0, 0.0, 2);
    dep += S4.x * 0.24 * mot * (0.3 + sat(dep));
  }
  dep = sat(dep);
  // Contours: the depth in bands, as on a chart, each with a fine darker edge where it ends.
  float rim = 0.0;
  if (S4.z > 0.0) {
    float n = 3.0 + floor(S4.z * 7.0);
    float q = dep * n;
    float fq = fract(q);
    float stepped = (floor(q) + smoothstep(0.82, 1.0, fq)) / n;
    dep = mix(dep, stepped, min(1.0, S4.z * 1.4));
    rim = (1.0 - smoothstep(0.0, fwidth(q) * 1.6 + 0.01, fq)) * step(0.02, dep) * S4.z;
  }
  float wt = 0.5 + 0.5 * dep;
  vec3 col = oceanColor(wt) * (1.0 - 0.3 * rim);
  vec3 foamC = oceanColor(0.25);

  // Surf where the waves break on the shore, and lines of waves rolling in toward it.
  float white = 0.0;
  float surfW = 0.01 + 0.035 * S1.y;
  if (lay != 3 && S1.y > 0.0 && dw < surfW * 8.0) {
    float fn = styleFbm(s * 10.0 + 4.0, alpha * 2.0, 3);
    white += S1.y * exp(-dw / surfW) * smoothstep(-0.35, 0.25, fn + 0.3 - dw / surfW * 0.15);
  }
  if (S1.z > 0.0) {
    float freq = lay == 3 ? 150.0 : 60.0;
    float spacing = TAU / freq / px;
    float d;
    float fade;
    if (lay == 3) {
      // Open sea: long rows of swell, bent a little by the currents.
      vec2 bend = vec2(styleFbm(s * 0.5 + 71.0, 0.0, 2), styleFbm(s * 0.5 + 77.0, 0.0, 2));
      d = dot(s + bend * 0.25, dir);
      fade = 0.22 * smoothstep(-0.2, 0.4, styleFbm(s * 0.9 + 81.0, alpha, 2));
    } else {
      d = max(-distLow, 0.0);
      float reach = 0.03 + 0.16 * S1.z;
      // Waves show where they run over the shallows, not out over the deep.
      fade = 0.8 * exp(-d / reach) * smoothstep(0.0, surfW * 2.0, dw) * (1.0 - landM) * smoothstep(0.85, 0.3, dep);
    }
    float ph = d * freq + TAU * lt * max(cyc, 0.0) * 2.0;
    float crest = pow(0.5 + 0.5 * cos(ph), lay == 3 ? 6.0 : 18.0);
    // Each crest breaks up into long stretches: the breaks change quickly from one crest to the
    // next and slowly along each one.
    vec2 along = vec2(-dir.y, dir.x);
    vec2 bq = lay == 3 ? vec2(d * 3.0, dot(s, along) * 0.7) : s * 2.2;
    float brk = smoothstep(-0.15, 0.4, styleFbm(bq + 31.0, alpha, 2) + 0.12);
    float wv = S1.z * crest * brk * fade * smoothstep(2.5, 7.0, spacing);
    if (lay == 3) col *= 1.0 + wv * 1.6 - 0.12 * S1.z * fade;
    else white += wv;
  }
  // The sun glinting on the water, in clusters, twinkling.
  if (S1.w > 0.0) {
    vec2 gp = p / 0.004;
    vec2 cell = floor(gp);
    vec2 hh = hash22(cell + 17.0);
    float zone = smoothstep(0.15, 0.55, styleFbm(p * 1.6 / z + 41.0 + u_seed * 0.01, alpha, 2) + 0.2);
    if (hh.x > 1.0 - 0.016 * S1.w * zone) {
      vec2 o = hash22(cell + 5.0) * 0.6 + 0.2;
      float dd = length(gp - cell - o);
      float tw = cyc > 0.0 ? 0.5 + 0.5 * sin(TAU * (lt * cyc * 2.0 + hh.y)) : 0.8;
      white += exp(-dd * dd * 60.0) * tw;
    }
  }
  col = mix(col, foamC, sat(white) * (1.0 - landM));
  // Specks: pigment settling into the paper's grain, dark flecks out over the water and white spray
  // near the shore, all sized to the canvas so they look the same at any export size.
  if (S4.y > 0.0) {
    float grain = paperNoise(p / 0.0026) * 0.6 + paperNoise(p / 0.009 + 5.0) * 0.4;
    col *= 1.0 + S4.y * 0.16 * (grain - 0.5) * (1.0 - landM * 0.6);
    vec2 gp = p / 0.0055;
    vec2 cell = floor(gp);
    vec2 hh = hash22(cell + 29.0);
    vec2 ho = hash22(cell + 71.0);
    float dd = length(gp - cell - 0.2 - 0.6 * ho);
    float dot1 = 1.0 - smoothstep(0.06, 0.32 * (0.5 + hh.y), dd);
    float sprayZone = lay == 3 ? 0.0 : (1.0 - smoothstep(surfW, surfW * 3.0, dw)) * (1.0 - landM);
    if (hh.x < S4.y * 0.12 * (0.25 + dep) * (1.0 - landM)) col *= 1.0 - 0.6 * dot1;
    else if (hh.x > 1.0 - S4.y * 0.5 * sprayZone) col = mix(col, foamC, dot1 * 0.9);
  }

  // Land: lighter at the beach, its hills lit from the upper left.
  if (landM > 0.0) {
    float landT = 0.11 * exp(-max(dist, 0.0) / 0.035);
    vec3 n = normalize(vec3(-(gLow * 0.6 + g1 * 0.05) * S2.w, 1.0));
    float shade = dot(n, normalize(vec3(-0.55, -0.6, 0.6)));
    float tex = styleFbm(s * 5.0 + 51.0, 0.0, 3);
    vec3 land = oceanColor(landT) * (1.0 + (shade - 0.62) * 0.9) * (0.95 + 0.1 * tex);
    col = mix(col, max(land, 0.0), landM);
  }
  tv = mix(wt, 0.05, landM);

  // Clouds drifting over it all, with their shadows on the surface below.
  if (S2.x > 0.0) {
    // Soft, fraying banks of cloud: a gently warped field, its fine detail thinning the edges.
    vec2 cs = p * 1.7 / z + u_seed * vec2(0.031, 0.017);
    vec2 wd = normalize(vec2(1.0, 0.3));
    float L2 = 0.7 * max(cyc, 0.0);
    float cover = mix(0.42, -0.12, sat(S2.x));
    float shadow = windField(cs + vec2(-0.06, -0.09), wd, L2, lt, 0.0, 3);
    col *= 1.0 - 0.25 * smoothstep(cover, cover + 0.3, shadow);
    vec2 cw = vec2(styleFbm(cs * 1.1 + 61.0, 0.0, 2), styleFbm(cs * 1.1 + 67.0, 0.0, 2));
    float c = windField(cs + cw * 0.18, wd, L2, lt, 0.0, 5);
    float cl = smoothstep(cover, cover + 0.3, c);
    cl *= 0.8 + 0.2 * smoothstep(-0.3, 0.3, styleFbm(cs * 6.0 + 91.0, 0.0, 2));
    col = mix(col, mix(foamC, vec3(1.0), 0.65), cl * 0.92);
    tv = mix(tv, 0.25, cl);
  }
  return max(col, 0.0);
}

// Seascape: a misty sea painted in watercolor. The sky (the first colors) fades into haze at a soft
// horizon; under it the sea deepens toward you (the last color) in loose washes, crossed by thin white
// lines of foam where the crests catch the light, close together near the horizon and wider apart
// toward you, and patches of glints. With no horizon (0) it is the sea seen from above, the lines
// slanting with the wind.
// [0] horizon, haze, waves, speed (cycles). [1] stroke length, wind angle (radians), softness, washes. [2] glints.
// Foam: rows of thin lines lying along the waves, each rippled by the swell so neighbours rise and
// fall together and sometimes run into each other, drawn a set width on the canvas at any size
// (fading where they would crowd closer than a pixel) and broken up like a dry brush, so only pieces
// of each line show. alpha moves the ripples (and so the pieces) in a loop.
float seaFoam(vec2 q, float alpha, float len, float piece, float amount, float width, float soft, float wig, float seed) {
  float h = q.y + (0.08 + 0.3 * wig) * styleFbm(q * vec2(2.2 / len, 1.3) + seed, alpha, 3) + 0.1 * wig * styleFbm(q * vec2(6.0 / len, 3.0) + seed + 4.0, alpha, 2);
  float hk = h * 6.0;
  float fw = max(fwidth(hk), 1e-4);
  float dl = (0.5 - abs(fract(hk) - 0.5)) / fw;
  float line = 1.0 - smoothstep(width * (1.0 - 0.6 * soft), width * (1.0 + 1.6 * soft) + 0.8, dl);
  line *= 1.0 - smoothstep(0.25, 0.7, fw);
  // Broken into pieces (piece: how often along the line): more of each line shows as the amount rises.
  float m = styleFbm(q * vec2(piece, 3.0) + seed + 9.0, alpha, 3);
  line *= smoothstep(0.2 - 0.55 * amount, 0.34 - 0.55 * amount, m);
  // A dry brush: gaps and uneven pressure along each piece.
  line *= smoothstep(-0.25, 0.2, styleFbm(q * vec2(2.5 / len, 7.0) + seed + 2.0, 0.0, 2)) * (0.45 + 0.55 * smoothstep(-0.2, 0.35, m));
  return line;
}
// Glints: short, thin dashes of light lying along the waves, one in some cells of the sea plane, each
// coming and going a whole number of times a loop. width is in pixels.
float seaGlint(vec2 q, float lt, float cyc, float dens, float width, float seed) {
  vec2 g = q * vec2(5.0, 4.0);
  float fw = max(fwidth(g.y), 1e-4);
  vec2 cell = floor(g);
  vec2 f = fract(g);
  vec2 h = hash22(cell + seed);
  vec2 h2 = hash22(cell + seed + 9.0);
  float life = cyc > 0.0 ? sin(PI * fract(lt * cyc + h2.x)) : 1.0;
  float x = (f.x - 0.5 - (h.y - 0.5) * 0.5) / (0.12 + 0.3 * h2.y);
  float yp = (f.y - 0.5 - (h2.x - 0.5) * 0.5) / fw;
  float w = width * (1.0 - x * x);
  float v = (1.0 - smoothstep(0.0, w * 1.6 + 1.5, abs(yp))) * smoothstep(1.0, 0.4, abs(x)) * step(h.x, dens);
  return v * life * (1.0 - smoothstep(0.25, 0.6, fw));
}
float seascapeT(vec2 p) {
  vec4 S0 = u_style[0];
  vec4 S1 = u_style[1];
  float lt = u_style[3].x;
  float cyc = S0.w;
  float alpha = u_style[3].y * cyc;
  float z = max(u_zoom, 0.05);
  vec2 sd = u_seed * vec2(0.031, 0.017);
  bool above = S0.x < 0.02;
  float hy = -0.5 + S0.x;
  float d = p.y - hy;
  float haze = 0.015 + 0.2 * S0.y;
  // Loose washes: soft, uneven patches of lighter and darker paint.
  float wash = styleFbm(vec2(p.x * 1.4, p.y * (above ? 1.4 : 3.2)) / z + sd, alpha * 0.4, 4);
  float wash2 = styleFbm(p * 5.0 / z + sd + 7.0, alpha * 0.4, 2);
  float t;
  if (above) {
    t = 0.62 + 0.3 * (p.y + 0.5) + S1.w * (0.22 * wash + 0.06 * wash2);
  } else {
    // Sky: pale, a little lighter just over the horizon.
    float sky = 0.12 + 0.1 * smoothstep(0.0, 0.45, -d) + S1.w * 0.12 * wash;
    float depthN = sat(d / max(0.5 - hy, 0.05));
    float sea = 0.36 + 0.6 * pow(depthN, 0.75) + S1.w * (0.16 * wash + 0.05 * wash2) * (0.4 + depthN);
    t = mix(sky, sea, smoothstep(-haze * 0.5, haze * 0.5, d));
    // The haze where sea and sky meet.
    t = mix(t, 0.24, S0.y * 0.85 * exp(-abs(d) / (haze * 1.6 + 0.01)));
  }
  // Foam and glints: in perspective under a horizon, slanted with the wind from above. Worked out
  // everywhere (not only on the sea) so the line widths, which use derivatives, stay sound.
  float glints = u_style[2].x;
  if (S0.z > 0.0 || glints > 0.0) {
    vec2 q;
    float sc, near;
    if (above) {
      float a = S1.y;
      q = (mat2(cos(a), -sin(a), sin(a), cos(a)) * p) * vec2(2.0, 5.0) / z;
      sc = 1.0;
      near = 0.6;
    } else {
      // The sea plane: rows bunch up toward the horizon.
      float dd = max(d, 0.0);
      float dist = 0.06 / (dd + 0.012);
      q = vec2(p.x * dist * 9.0, dist * 26.0) / z;
      sc = smoothstep(0.0, 0.03, d);
      near = sat(dd / max(0.5 - hy, 0.05));
    }
    float len = 0.3 + 0.9 * S1.x;
    float px = u_res.y / 900.0;
    float soft = S1.z;
    float light = 0.0;
    if (S0.z > 0.0) {
      // From above the lines run straight with the wind in short pieces; under a horizon they roll
      // in long, scalloped lines.
      float piece = (above ? 1.1 : 0.4) / len;
      float wig = above ? 0.5 : 0.32;
      float f = seaFoam(q, alpha, len * (above ? 1.6 : 1.0), piece, S0.z * (above ? 0.36 : 1.0), px * (above ? 0.6 : 0.6 + 1.5 * near), soft, wig, 3.1 + sd.x);
      // A second, fainter set of finer lines between them.
      f = max(f, 0.45 * seaFoam(q * vec2(1.8, 1.7) + 0.37, alpha, len * (above ? 1.1 : 0.7), piece * 1.3, S0.z * (above ? 0.35 : 0.8), px * (0.5 + 0.8 * near), soft, wig, 8.3 + sd.y));
      light = f * (0.55 + 0.45 * S0.z);
    }
    if (glints > 0.0) {
      // Glints: zones where the light breaks on the water into short dashes and tiny sparkles.
      float zone = smoothstep(0.0, 0.3, styleFbm(vec2(p.x * 3.0 / z, q.y * 0.25) + sd + 21.0, alpha * 0.5, 3) + 0.25 * glints - 0.12);
      float dash = max(seaGlint(q, lt, cyc, 0.3 + 0.5 * glints, px * (0.8 + 2.2 * near) * (0.6 + soft), 13.7 + sd.x),
        0.7 * seaGlint(q * vec2(1.9, 1.7) + 0.5, lt, cyc, 0.3 + 0.5 * glints, px * (0.6 + 1.4 * near) * (0.6 + soft), 27.1 + sd.y));
      vec2 sp = p * 110.0 / z;
      vec2 sh = hash22(floor(sp) + 7.3);
      float tw = cyc > 0.0 ? 0.5 + 0.5 * sin(TAU * (lt * cyc + sh.y)) : 1.0;
      float spark = step(1.0 - 0.16 * glints, sh.x) * (1.0 - smoothstep(0.06, 0.24, length(fract(sp) - 0.5 - (hash22(floor(sp) + 1.7) - 0.5) * 0.4))) * tw;
      light = max(light, zone * max(dash * (0.3 + 0.3 * glints), spark * 0.55));
      // The zone itself is a little lighter, like light on mist.
      t = mix(t, t * 0.7, zone * glints * 0.45 * sc);
    }
    if (above && S0.z > 0.0) {
      // Seen from above: wide, soft smears of light along the wind under the lines.
      float smear = smoothstep(-0.1, 0.35, styleFbm(q * vec2(0.18 / len, 0.3) + sd + 31.0, alpha * 0.5, 3));
      t = mix(t, t * 0.55, smear * min(S0.z * 1.2, 1.0) * 0.7);
    }
    t = mix(t, 0.0, sat(light * sc));
  }
  return t;
}

// Paper: sheets of cut paper stacked one in front of another, the back sheet in the first color
// and the front one in the last. Every sheet casts a soft shadow on the sheets behind it, its cut edge
// catches the light, and fine fibres run through the paper. Layouts: waves (layered hills across the
// canvas), rings (a tunnel of frames, the deepest sheet in the middle), arches (nested arches rising
// from the bottom). In motion the sheets breathe and drift a little, whole cycles per loop.
// [0] layout, sheets, wave, speed (cycles). [1] angle (radians), detail, shadow, softness.
// [2] depth, light angle (radians, 90° = from the top), edge light, fibres. [4] roughness, spread,
// position, variety.
float paperF(vec2 p, float k, float n) {
  vec4 S0 = u_style[0];
  vec4 S1 = u_style[1];
  vec4 S4 = u_style[4];
  float lt = u_style[3].x;
  int lay = int(S0.x + 0.5);
  float z = max(u_zoom, 0.05);
  vec2 hk = hash22(vec2(k * 7.13 + 1.7, k * 3.31) + u_seed * 0.031);
  vec2 hk2 = hash22(vec2(k * 2.71 + 9.1, k * 5.17) + u_seed * 0.017);
  float br = S0.w > 0.0 ? sin(TAU * (lt * S0.w + hk.x)) : 0.0;
  float vary = S4.w;
  float amp = S0.z * (1.0 + vary * (hk2.x - 0.5)) * (1.0 + 0.12 * br);
  float f = k / n;
  float sp = mix(0.35, 1.0, S4.y);
  vec2 g;
  if (lay == 0) {
    vec2 q = rot(-S1.x) * (p - vec2(u_center.x, 0.0)) / z;
    float fq = mix(1.5, 9.0, S1.y) * (1.0 + vary * (hk.y - 0.5));
    float x = q.x + 0.03 * br * (hk2.y - 0.5);
    float ph = hk.x * 40.0 + 0.2 * br;
    float a1 = x * fq + ph, a2 = x * fq * 2.13 + ph * 1.7 + 1.3, a3 = x * fq * 4.7 + ph * 2.3;
    float hgt = 0.6 * sin(a1) + 0.3 * sin(a2) + 0.1 * sin(a3);
    float dh = (0.6 * cos(a1) + 0.64 * cos(a2) + 0.47 * cos(a3)) * fq;
    float e = (f - 0.5) * sp + S4.z + amp * 0.12 * hgt + 0.005 * br;
    float de = amp * 0.12 * dh;
    float sd = (q.y - e) / sqrt(1.0 + de * de);
    return sd + S4.x * 0.003 * psrd(q * 70.0 + k * 9.1, 0.0, g);
  }
  // Rings and arches go round a center; arches round one below the bottom edge.
  vec2 c = lay == 2 ? vec2(u_center.x, 0.52 + S4.z) : u_center + vec2(0.0, S4.z);
  vec2 q = rot(-S1.x) * (p - c) / z;
  float r = length(q);
  float th = atan(q.y, q.x);
  // Whole numbers of lobes, so each ring closes on itself.
  float lobes = floor(mix(3.0, 12.0, S1.y) + vary * hk.y * 3.0);
  float ph = hk.x * TAU + 0.2 * br;
  float hgt = 0.65 * sin(th * lobes + ph) + 0.35 * sin(th * (lobes * 2.0 + 1.0) + ph * 1.9);
  float rough = S4.x * 0.003 * psrd(q * 70.0 + k * 9.1, 0.0, g);
  if (lay == 1) {
    float R = mix(0.06, 0.62, f) * sp * (1.0 + amp * 0.16 * hgt) + 0.004 * br;
    return r - R + rough;
  }
  float R = mix(0.62, 0.1, f) * mix(0.75, 1.15, S4.y) * (1.0 + amp * 0.12 * hgt) + 0.004 * br;
  return R - r + rough;
}
vec3 paperView(vec2 p, out float tv) {
  vec4 S0 = u_style[0];
  vec4 S1 = u_style[1];
  vec4 S2 = u_style[2];
  int n = int(clamp(S0.y + 0.5, 2.0, 9.0));
  float fn = float(n);
  float px = 1.0 / u_res.y;
  float soft = mix(0.006, 0.09, S1.w) * max(u_zoom, 0.05);
  // Shadows fall away from the light (p has y down), further for sheets that stand further out.
  vec2 ld = vec2(-cos(S2.y), sin(S2.y));
  float dep = 0.03 * S2.x * max(u_zoom, 0.05);
  vec2 g;
  vec3 col = gradAt(curveAt(wrapT(u_offset), 2.0));
  col *= 1.0 + 0.025 * psrd(p * 3.0 + 0.7, 0.0, g);
  tv = 0.0;
  for (int i = 1; i < 9; i++) {
    if (i >= n) break;
    float k = float(i);
    float fk = paperF(p, k, fn);
    float aa = fwidth(fk) * 0.75 + 1e-5;
    float cov = smoothstep(-aa, aa, fk);
    // The shadow this sheet casts on everything behind it, just outside its edge.
    float fs = paperF(p - ld * dep, k, fn);
    col *= 1.0 - 0.6 * S1.z * exp(min(fs, 0.0) / soft);
    float t = k / (fn - 1.0);
    vec3 c = gradAt(curveAt(wrapT(t + u_offset), 2.0));
    // Each sheet's own soft mottling, and its cut edge catching the light (more where it faces it).
    c *= 1.0 + 0.03 * psrd(p * 2.6 + k * 4.3, 0.0, g);
    vec2 nrm = vec2(dFdx(fk), dFdy(fk));
    nrm /= max(length(nrm), 1e-6);
    // The cut edges catch a light from above, whichever way the shadows fall.
    float facing = 0.35 + 0.65 * sat(nrm.y);
    float rim = exp(-max(fk, 0.0) / (1.4 * px)) * facing * S2.z;
    float lift = exp(-max(fk, 0.0) / (0.06 * max(u_zoom, 0.05))) * facing * S2.z;
    // A slight curl: a touch lighter near the cut edge, a touch deeper further into the sheet.
    float curl = 1.0 - 0.07 * S2.z * smoothstep(0.0, 0.3 * max(u_zoom, 0.05), max(fk, 0.0));
    c = (c * (1.0 + 0.06 * lift + 0.35 * rim) + 0.05 * rim) * curl;
    col = mix(col, c, cov);
    tv = mix(tv, t, cov);
  }
  // Paper fibres: fine streaks with a little tooth, over every sheet.
  float fib = psrd(p * vec2(420.0, 140.0) + 3.1, 0.0, g) * 0.6 + psrd(p * 900.0 + 7.7, 0.0, g) * 0.4;
  col *= 1.0 + S2.w * 0.07 * fib;
  return max(col, 0.0);
}
// Paper sheet: one sheet of paper filling the picture, lit from one side. Forms: flat, crumpled
// (facets of three sizes, each catching the light its own way, with creases between them), folded
// (letter and map folds, each a ridge or a valley worn white along it) and torn (strips of paper
// torn across and laid one over another, each with its white core showing along the tear, a fringe
// of fibres and a soft shadow). Papers: smooth, watercolor (cold-pressed tooth), kraft (fibres and
// specks), handmade (cloudy, with long fibres and flecks in the palette's colors) and laid (the fine
// lines of old paper). Age yellows the edges and adds stains and foxing. In motion the light sways.
// [0] form, paper, wrinkles, size. [1] folds, sheets, tear, white edges. [2] light angle (radians,
// 90° = from the top), contrast, grain, fibres. [4] specks, age, angle (radians), spread.
// [5] position, shadow, speed (cycles), variety.

// The nearest cell of a jittered grid, so a flat facet: its slope (xy), blended with the
// neighbour's right at the edge so the crease is smooth, and the distance to that edge (z).
vec3 sheetFacet(vec2 x, vec2 sd) {
  vec2 i = floor(x), f = fract(x);
  float d1 = 8.0;
  vec2 mr = vec2(0.0), mg = vec2(0.0);
  for (int j = -1; j <= 1; j++) for (int k = -1; k <= 1; k++) {
    vec2 g = vec2(float(k), float(j));
    vec2 r = g + hash22(i + g + sd) - f;
    float d = dot(r, r);
    if (d < d1) { d1 = d; mr = r; mg = g; }
  }
  float ed = 8.0;
  vec2 ng = mg;
  for (int j = -1; j <= 1; j++) for (int k = -1; k <= 1; k++) {
    vec2 g = mg + vec2(float(k), float(j));
    vec2 r = g + hash22(i + g + sd) - f;
    vec2 dr = r - mr;
    if (dot(dr, dr) > 1e-5) {
      float e = dot(0.5 * (mr + r), normalize(dr));
      if (e < ed) { ed = e; ng = g; }
    }
  }
  vec2 a = hash22(i + mg + sd + 17.3) * 2.0 - 1.0;
  vec2 b = hash22(i + ng + sd + 17.3) * 2.0 - 1.0;
  float w = max(fwidth(x.x) * 1.5, 0.004);
  return vec3(mix(b, a, 0.5 + 0.5 * smoothstep(0.0, w, ed)), ed);
}
// Crumpled paper as a mesh of triangles: a grid of points each nudged off its place and raised or
// sunk at random, each square split along one diagonal or the other. Every triangle is a flat facet
// sharing its edges (the creases) with its neighbours. Returns the facet's slope (xy) and the
// distance to its nearest crease (z), in cells.
vec3 sheetMesh(vec2 x, vec2 sd) {
  vec2 i0 = floor(x);
  vec3 res = vec3(0.0, 0.0, 8.0);
  for (int j = -1; j <= 0; j++) for (int k = -1; k <= 0; k++) {
    vec2 c = i0 + vec2(float(k), float(j));
    vec2 ja = hash22(c + sd), jb = hash22(c + vec2(1.0, 0.0) + sd), jc = hash22(c + vec2(0.0, 1.0) + sd), jd = hash22(c + vec2(1.0, 1.0) + sd);
    vec2 a = c + (ja - 0.5) * 0.55, b = c + vec2(1.0, 0.0) + (jb - 0.5) * 0.55, cc = c + vec2(0.0, 1.0) + (jc - 0.5) * 0.55, d = c + vec2(1.0) + (jd - 0.5) * 0.55;
    vec2 sh = sd + vec2(51.3, 17.9);
    float ha = hash22(c + sh).x * 2.0 - 1.0, hb = hash22(c + vec2(1.0, 0.0) + sh).x * 2.0 - 1.0;
    float hc = hash22(c + vec2(0.0, 1.0) + sh).x * 2.0 - 1.0, hd = hash22(c + vec2(1.0, 1.0) + sh).x * 2.0 - 1.0;
    bool alt = hash22(c + sh).y < 0.5;
    for (int t = 0; t < 2; t++) {
      // The two triangles of this square, split along a-d or b-c.
      vec2 p0, p1, p2;
      float h0, h1, h2;
      if (alt) {
        if (t == 0) { p0 = a; p1 = b; p2 = d; h0 = ha; h1 = hb; h2 = hd; } else { p0 = a; p1 = d; p2 = cc; h0 = ha; h1 = hd; h2 = hc; }
      } else {
        if (t == 0) { p0 = a; p1 = b; p2 = cc; h0 = ha; h1 = hb; h2 = hc; } else { p0 = b; p1 = d; p2 = cc; h0 = hb; h1 = hd; h2 = hc; }
      }
      vec2 e0 = p1 - p0, e1 = p2 - p1, e2 = p0 - p2;
      float ar = e0.x * (p2.y - p0.y) - e0.y * (p2.x - p0.x);
      float sg = sign(ar);
      // Distances inside each edge (positive inside the triangle).
      float d0 = sg * (e0.x * (x.y - p0.y) - e0.y * (x.x - p0.x)) / length(e0);
      float d1 = sg * (e1.x * (x.y - p1.y) - e1.y * (x.x - p1.x)) / length(e1);
      float d2 = sg * (e2.x * (x.y - p2.y) - e2.y * (x.x - p2.x)) / length(e2);
      float m = min(d0, min(d1, d2));
      if (m >= -1e-4 && res.z > 7.0) {
        vec2 u = p1 - p0, v = p2 - p0;
        float dh1 = h1 - h0, dh2 = h2 - h0;
        float det = u.x * v.y - u.y * v.x;
        vec2 gr = vec2(dh1 * v.y - dh2 * u.y, u.x * dh2 - v.x * dh1) / det;
        // Thin slivers would tip too steeply: keep every facet to a moderate slope.
        res = vec3(gr / max(1.0, length(gr) / 1.6), max(m, 0.0));
      }
    }
  }
  if (res.z > 7.0) res.z = 0.0;
  return res;
}
// Short curved fibres (or round flecks when len is 0), one or none in each cell: how much of one
// covers this point, and in sg a number of its own (to pick light or dark, or a color).
float sheetHairs(vec2 x, float len, float dens, float wid, vec2 sd, out float sg) {
  vec2 i = floor(x), f = fract(x);
  float m = 0.0;
  sg = 0.0;
  wid = max(wid, fwidth(x.x) * 0.6);
  for (int j = -1; j <= 1; j++) for (int k = -1; k <= 1; k++) {
    vec2 g = vec2(float(k), float(j));
    vec2 h = hash22(i + g + sd);
    vec2 h2 = hash22(i + g + sd + 31.7);
    if (h2.x > dens) continue;
    vec2 c = f - g - h;
    float cv;
    if (len > 0.0) {
      float a = h2.y * 18.85;
      vec2 dir = vec2(cos(a), sin(a));
      float u = dot(c, dir);
      float v = dot(c, vec2(-dir.y, dir.x)) - (h.x - 0.5) * 0.7 * u * u / len;
      float L = len * (0.45 + 0.55 * h.y);
      cv = (1.0 - smoothstep(L * 0.7, L, abs(u))) * exp(-v * v / (wid * wid));
    } else {
      float r = wid * (0.5 + h.y);
      cv = exp(-dot(c, c) / (r * r));
    }
    if (cv > m) { m = cv; sg = fract(h2.x * 13.7 + h.y * 3.1); }
  }
  return m;
}
// A torn sheet's edge: the signed distance below its tear (positive on the sheet) along its own
// across-coordinate u, with the tear's big meander and its small jags.
float sheetTear(vec2 p, float k, float n, out float u) {
  vec4 S1 = u_style[1];
  vec4 S4 = u_style[4];
  vec4 S5 = u_style[5];
  float z = max(u_zoom, 0.05);
  vec2 hk = hash22(vec2(k * 7.13 + 1.7, k * 3.31) + u_seed * 0.031);
  vec2 hk2 = hash22(vec2(k * 2.71 + 9.1, k * 5.17) + u_seed * 0.017);
  float br = S5.z > 0.0 ? sin(TAU * (u_style[3].x * S5.z + hk.x)) : 0.0;
  float a = S4.z - 0.5 * PI + S5.w * (hk.y - 0.5) * 0.35;
  vec2 q = rot(-a) * (p - vec2(u_center.x, 0.0)) / z;
  u = q.x;
  float f = k / n;
  float e = (f - 0.5) * mix(0.3, 1.1, S4.w) + S5.x + S5.w * (hk2.x - 0.5) * 0.08 + 0.004 * br;
  vec2 g;
  float tear = S1.z;
  float x = q.x + hk.x * 50.0;
  float big = psrd(vec2(x * 1.6, k * 3.7), 0.0, g) * 0.6 + psrd(vec2(x * 4.1, k * 5.3 + 2.0), 0.0, g) * 0.4;
  float jag = psrd(vec2(x * 14.0, k * 7.7), 0.0, g) * 0.5 + psrd(vec2(x * 38.0, k * 9.1), 0.0, g) * 0.3 + psrd(vec2(x * 110.0, k * 2.3), 0.0, g) * 0.2;
  e += tear * (0.035 * big + 0.009 * jag);
  return q.y - e;
}
vec3 sheetView(vec2 p, out float tv) {
  vec4 S0 = u_style[0];
  vec4 S1 = u_style[1];
  vec4 S2 = u_style[2];
  vec4 S4 = u_style[4];
  vec4 S5 = u_style[5];
  int form = int(S0.x + 0.5);
  int kind = int(S0.y + 0.5);
  float z = max(u_zoom, 0.05);
  float px = 1.0 / u_res.y;
  vec2 sd = u_seed * vec2(0.013, 0.029) * 100.0;
  vec2 g;
  // The light, swaying a little in motion so the creases shimmer.
  float la = S2.x + (S5.z > 0.0 ? 0.45 * sin(TAU * u_style[3].x * S5.z) : 0.0);
  float el = mix(1.25, 0.32, S2.y);
  vec3 L = vec3(vec2(cos(la), -sin(la)) * cos(el), sin(el));
  vec2 slope = vec2(0.0);
  float crease = 0.0;
  float worn = 0.0;
  vec2 q = p / z;
  // Crumples: a mesh of flat facets at three sizes, each turned its own way to the light, with a
  // few long creases across them (also a little in the other forms when wrinkled).
  float wr = S0.z * (form == 1 ? 1.0 : 0.4);
  if (wr > 0.0 && form != 0) {
    float sc = mix(16.0, 4.0, S0.w);
    // A gentle warp, so no grid shows through.
    vec2 qw = q + 0.12 / sc * vec2(psrd(q * sc * 0.3, 0.0, g), psrd(q * sc * 0.3 + 5.2, 0.0, g));
    vec3 a = sheetMesh(rot(0.45) * qw * sc, sd);
    vec3 b = sheetMesh(rot(1.3) * qw * sc * 2.4 + 7.7, sd + 3.0);
    vec3 c = sheetMesh(rot(2.4) * q * sc * 5.5 + 2.9, sd + 6.0);
    a.xy = a.xy * rot(0.45);
    b.xy = b.xy * rot(1.3);
    c.xy = c.xy * rot(2.4);
    slope += (a.xy * 0.42 + b.xy * 0.2 + c.xy * 0.09) * wr;
    float ew = max(1.2 * px / z, 1e-5);
    crease = ((1.0 - smoothstep(0.0, ew * sc * 1.5, a.z)) * 0.5 + (1.0 - smoothstep(0.0, ew * sc * 3.6, b.z)) * 0.25) * wr;
    psrd(q * 3.0 + 3.3, 0.0, g);
    slope += g * 0.03 * wr;
  }
  // Folds: across the sheet (like a letter in thirds) and down it (like a map), ridges and valleys
  // in turn, each worn a little white along it.
  if (form == 2) {
    int nf = int(clamp(S1.x + 0.5, 1.0, 8.0));
    int nh = (nf + 1) / 2;
    int nv = nf / 2;
    float hw = 0.5 * u_aspect;
    for (int i = 0; i < 8; i++) {
      if (i >= nf) break;
      bool across = i < nh;
      int idx = across ? i : i - nh;
      int cnt = across ? nh : nv;
      vec2 hh = hash22(vec2(float(i) * 3.7 + 1.1, 5.3) + sd);
      float pos = (float(idx + 1) / float(cnt + 1) - 0.5) + (hh.x - 0.5) * 0.06 * S5.w;
      float tilt = (hh.y - 0.5) * 0.08 * S5.w;
      vec2 nd = across ? vec2(tilt, 1.0) : vec2(1.0, tilt);
      nd = normalize(nd);
      float d = dot(p, nd) - pos * (across ? 1.0 : 2.0 * hw);
      float along = across ? p.x : p.y;
      d += 0.0015 * psrd(vec2(along * 9.0, float(i) * 4.0), 0.0, g);
      float m = mod(float(i), 2.0) < 0.5 ? 1.0 : -1.0;
      float side = clamp(d / max(1.2 * px, 1e-4), -1.0, 1.0);
      slope -= nd * m * side * (0.12 + 0.22 * exp(-abs(d) / 0.05)) * mix(0.4, 1.0, S0.z);
      float wear = smoothstep(0.45, 0.9, (psrd(vec2(along * 9.0, float(i) * 9.0), 0.0, g) * 0.6 + psrd(vec2(along * 47.0, float(i) * 3.0), 0.0, g) * 0.4) * 0.5 + 0.5);
      worn = max(worn, exp(-d * d / pow(max(0.0016 * S1.w, 0.8 * px), 2.0)) * (0.2 + 0.8 * wear) * S1.w);
      crease += exp(-abs(d) / 0.006) * 0.25 * (m < 0.0 ? 1.0 : 0.3);
    }
  }
  // The paper's own surface.
  float tooth = S2.z;
  float mottle = 0.0;
  if (kind == 1) {
    // Cold-pressed watercolor paper: a soft, bumpy tooth of two sizes.
    psrd(q * 70.0 + 1.3, 0.0, g);
    vec2 g1 = g;
    psrd(rot(1.1) * q * 170.0 + 4.1, 0.0, g);
    slope += (g1 * 0.055 + g * 0.03) * tooth;
    mottle = (psrd(q * 6.0 + 2.0, 0.0, g) * 0.6 + psrd(q * 19.0, 0.0, g) * 0.4) * 0.035 * tooth;
  } else if (kind == 2) {
    // Kraft: a fine, even tooth and a cloudy tone.
    psrd(q * 420.0 + 2.3, 0.0, g);
    slope += g * 0.05 * tooth;
    mottle = (psrd(q * 7.0 + 7.0, 0.0, g) * 0.45 + psrd(q * 24.0 + 1.0, 0.0, g) * 0.35 + psrd(q * vec2(60.0, 200.0) + 4.0, 0.0, g) * 0.2) * 0.09 * tooth;
  } else if (kind == 3) {
    // Handmade: cloudy where the pulp settled thick and thin, and a soft, uneven tooth.
    psrd(q * 110.0 + 5.1, 0.0, g);
    slope += g * 0.06 * tooth;
    psrd(q * 300.0 + 2.1, 0.0, g);
    slope += g * 0.03 * tooth;
    mottle = (fbm(q * 4.0 + 9.0, 0.0, 4, 0.0) * 0.7 + psrd(q * 40.0, 0.0, g) * 0.3) * 0.1 * tooth;
  } else if (kind == 4) {
    // Laid paper: the fine laid lines of the mould, and the chain lines across them.
    psrd(q * 380.0 + 6.2, 0.0, g);
    slope += g * 0.06 * tooth;
    float laid = sin(q.y * 700.0 + 0.4 * psrd(q * 20.0, 0.0, g)) * 0.5 + 0.5;
    float chain = exp(-pow(fract(q.x * 9.0 + 0.02 * sin(q.y * 7.0)) - 0.5, 2.0) / 0.0006);
    mottle = (laid - 0.5) * 0.06 * tooth + chain * 0.06 * tooth + psrd(q * 7.0, 0.0, g) * 0.04 * tooth;
  } else {
    psrd(q * 600.0 + 3.7, 0.0, g);
    slope += g * 0.04 * tooth;
    mottle = psrd(q * 5.0 + 1.0, 0.0, g) * 0.015 * tooth;
  }
  vec3 N = normalize(vec3(-slope, 1.0));
  float shade = mix(1.0, max(dot(N, L), 0.0) / L.z, 0.9);
  shade = 1.0 + (shade - 1.0) * mix(0.55, 1.25, S2.y);
  // The sheet's color: the gradient across it, or for torn paper, each strip's own.
  float ga = S4.z;
  vec2 dir = vec2(cos(ga), sin(ga));
  float ext = abs(u_aspect * cos(ga)) + abs(sin(ga));
  float t = 0.5 + dot(p, dir) / (ext * mix(0.4, 1.4, S4.w) * z) + S5.x;
  vec3 col;
  vec3 core = vec3(0.95, 0.94, 0.91);
  if (form == 3) {
    int n = int(clamp(S1.y + 0.5, 2.0, 8.0));
    float fn = float(n);
    col = gradAt(curveAt(wrapT(u_offset), 2.0));
    tv = 0.0;
    vec2 ld = vec2(-cos(la), sin(la));
    for (int i = 1; i < 8; i++) {
      if (i >= n) break;
      float k = float(i);
      float u;
      float d = sheetTear(p, k, fn, u);
      float tk = k / (fn - 1.0);
      vec3 c = gradAt(curveAt(wrapT(tk + u_offset), 2.0));
      // The shadow this strip casts on what lies under it.
      float us;
      float ds = sheetTear(p - ld * 0.006 * z, k, fn, us);
      col *= 1.0 - 0.55 * S5.y * exp(min(ds, 0.0) / (0.014 * z));
      // A fringe of fibres past the tear, the white core along it, then the colored face.
      float fib = psrd(vec2(u * 900.0, d * 55.0 / z) + k * 3.1, 0.0, g) * 0.5 + 0.5;
      float fz = max(px * 1.2, 0.0006 * z);
      float flen = 0.0012 + 0.003 * sat(psrd(vec2(u * 30.0, k * 6.1), 0.0, g) * 0.7 + 0.4);
      float fringe = smoothstep(0.7, 0.92, fib) * exp(min(d, 0.0) / (flen * z)) * step(-0.012 * z, d);
      float on = smoothstep(-fz, fz, d);
      float band = S1.w * 0.014 * z * (0.15 + 1.5 * sat(psrd(vec2(u * 7.0, k * 2.9), 0.0, g) * 0.6 + psrd(vec2(u * 26.0, k * 4.1), 0.0, g) * 0.4 + 0.25));
      float face = smoothstep(band - fz * 2.0, band + fz * 2.0, d + (fib - 0.5) * 0.004 * z * S1.w);
      vec3 cc = mix(core, c, 0.08) * (0.94 + 0.08 * fib);
      vec3 sheet = mix(cc, c, face);
      // The torn edge stands a little proud of the strip under it: lighter where it faces the light.
      sheet *= 1.0 + 0.05 * (1.0 - face) * on;
      col = mix(col, cc * (0.96 + 0.06 * fib), fringe * (1.0 - on) * 0.7);
      col = mix(col, sheet, on);
      tv = mix(tv, tk, on);
    }
  } else {
    // Handmade paper is the first color; the others are its flecks.
    float tc = kind == 3 ? curveAt(wrapT(u_offset), 2.0) : curveAt(wrapT(t + u_offset), 2.0);
    col = gradAt(tc);
    tv = tc;
  }
  col *= shade * (1.0 + mottle) * (1.0 - 0.18 * crease);
  col = mix(col, max(col, mix(col, core, 0.75)), sat(worn) * 0.8);
  // Fibres and specks.
  float sg;
  float fibA = S2.w;
  if (fibA > 0.0) {
    // Kraft: dense, short, mostly dark fibres. Handmade: long, pale, wandering ones. Others: fine
    // hairs, light and dark.
    float fl = kind == 3 ? 0.95 : kind == 2 ? 0.35 : 0.4;
    float fs = kind == 3 ? 30.0 : kind == 2 ? 80.0 : 60.0;
    float fh = sheetHairs(q * fs, fl, kind == 2 ? 0.9 : 0.45, kind == 2 ? 0.045 : 0.035, sd + 41.0, sg);
    float lightF = kind == 3 ? 0.75 : kind == 2 ? 0.2 : 0.45;
    vec3 fc = sg < 1.0 - lightF ? col * (kind == 2 ? 0.62 : 0.78) : min(col * (kind == 3 ? 1.18 : 1.12) + 0.03, vec3(1.0));
    col = mix(col, fc, fh * fibA * (kind == 0 || kind == 4 ? 0.5 : 0.8));
    float sg2;
    float fh2 = sheetHairs(rot(0.7) * q * fs * 2.2 + 9.0, fl, 0.5, 0.045, sd + 77.0, sg2);
    col = mix(col, sg2 < 1.0 - lightF ? col * 0.84 : min(col * 1.08 + 0.02, vec3(1.0)), fh2 * fibA * 0.45);
  }
  if (S4.x > 0.0) {
    if (kind == 3) {
      // Handmade paper's flecks: soft, uneven bits of petal and fine threads in the palette's other
      // colors, pressed into the paper and showing through it a little.
      float sk = sheetHairs(q * 9.0 + 5.0, 0.0, 0.3 * S4.x, 0.13, sd + 13.0, sg);
      float pet = smoothstep(0.3, 0.6, sk * (0.75 + 0.5 * psrd(q * 70.0 + sg * 40.0, 0.0, g)));
      vec3 pc = gradAt(curveAt(wrapT(mix(0.25, 1.0, sg) + u_offset), 2.0));
      col = mix(col, pc * (0.92 + 0.12 * psrd(q * 160.0, 0.0, g)), pet * 0.6);
      float sg3;
      float th = sheetHairs(rot(1.1) * q * 16.0 + 2.0, 0.9, 0.35 * S4.x, 0.025, sd + 29.0, sg3);
      col = mix(col, gradAt(curveAt(wrapT(mix(0.25, 1.0, sg3) + u_offset), 2.0)), th * 0.7);
    } else {
      float sk = sheetHairs(q * 26.0 + 3.0, 0.0, 0.3 * S4.x, 0.035, sd + 13.0, sg);
      col = mix(col, col * mix(vec3(0.35, 0.3, 0.25), vec3(0.6), 0.3), sk * 0.85);
    }
  }
  // Age: a warmer tone, browner toward the edges, a few stains with darker tide lines, and foxing.
  float age = S4.y;
  if (age > 0.0) {
    vec3 tea = vec3(0.86, 0.68, 0.45);
    col *= mix(vec3(1.0), vec3(1.0, 0.96, 0.86), age * 0.7);
    vec2 hb = vec2(0.5 * u_aspect, 0.5) - abs(p);
    float ed = min(hb.x, hb.y) + 0.03 * fbm(p * 6.0 + sd, 0.0, 3, 0.0);
    col *= mix(vec3(1.0), tea, sat(exp(-ed / 0.09)) * age * 0.75);
    float st = fbm(p * 2.2 + sd * 0.7 + 5.0, 0.0, 4, 0.0);
    float th0 = 0.32 - 0.12 * age;
    float stain = smoothstep(th0, th0 + 0.04, st);
    float tide = exp(-abs(st - th0 - 0.01) / 0.012) * stain;
    col *= mix(vec3(1.0), mix(vec3(0.93, 0.86, 0.74), tea * 0.9, tide), (stain * 0.8 + tide) * age);
    float sf;
    float fox = sheetHairs(p * 18.0 + 7.0, 0.0, 0.35 * age, 0.06, sd + 23.0, sf);
    col *= mix(vec3(1.0), tea * 0.85, fox * age * 0.8);
  }
  return max(col, 0.0);
}
// Grunge: a worn, stained surface filling the picture, like the scanned paper, concrete and
// plaster textures designers lay under their work. Surfaces: stained (soft clouds of tone in fine
// grain, like old paper or concrete), wash (watercolor blotches with darker edges, and drops),
// speckle (sponged or suede: specks of two tones, thicker in the clouds), plaster (brushed strokes
// with chalky patches), ribbed (corduroy or ribbed paper), spray (a fade sprayed in fine specks)
// and glow (bands of light in heavy grain). Colors run from the lightest tone to the darkest. In
// motion the stains slowly shift and the light drifts.
// [0] surface, scale, contrast, grain. [1] grit, specks, scratches, relief. [2] light (radians),
// fade, angle (radians), position. [3].z drift (cycles). [4] burn, detail, warp, speed (cycles).
// [5] glow, lines, turn (radians), spots.

// Specks of two tones: 1 where this point is a dark speck at tone t (0 light .. 1 dark), from noise
// of three sizes thresholded at t, so the specks are uneven, like a sponge print or spray paint.
float grungeStipple(vec2 q, float t, float freq, vec2 sd) {
  vec2 g;
  float n = psrd(q * freq + sd, 0.0, g) * 0.6 + psrd(rot(1.3) * q * freq * 1.7 + sd + 3.7, 0.0, g) * 0.3 + psrd(rot(2.2) * q * freq * 0.35 + sd + 9.1, 0.0, g) * 0.35;
  // Spread evenly over 0..1 (no pile-up at the ends), so about t of the points are dark specks.
  n = 0.5 + 0.5 * tanh(n * 1.8);
  float aa = clamp(fwidth(n) * 0.75, 1e-3, 0.12);
  // None where the tone is at its lightest and all where it is at its darkest, however small.
  return max(smoothstep(n - aa, n + aa, t) * smoothstep(0.0, 0.04, t), smoothstep(0.96, 1.0, t));
}
// Soft bands of light across the picture, along the turn angle, drifting round in motion.
float grungeLight(vec2 q, float cl, float ta, float wid) {
  float ph = u_style[3].y * u_style[3].z;
  vec2 c = vec2(0.14 * sin(ph), 0.08 * sin(2.0 * ph + 1.0));
  vec2 nr = vec2(cos(ta), sin(ta));
  vec2 r = q - c;
  float d = dot(r, nr) + 0.12 * cl;
  float a = dot(r, vec2(-nr.y, nr.x));
  float band = exp(-d * d / (wid * wid)) * (0.8 + 0.2 * sin(a * 2.6 + 1.3));
  float side = exp(-pow(d + 0.55 + 0.1 * sin(a * 1.7), 2.0) / (wid * wid * 0.45)) * 0.4;
  return band + side;
}
vec3 grungeView(vec2 p, out float tv) {
  vec4 S0 = u_style[0];
  vec4 S1 = u_style[1];
  vec4 S2 = u_style[2];
  vec4 S4 = u_style[4];
  vec4 S5 = u_style[5];
  int kind = int(S0.x + 0.5);
  float z = max(u_zoom, 0.05);
  vec2 q = p / z;
  vec2 sd = u_seed * vec2(0.013, 0.029) * 100.0;
  vec2 g;
  float al = u_style[3].y * S4.w;
  float sc = mix(6.0, 0.8, S0.y);
  float con = S0.z;
  // A gentle warp, so the stains wander, then soft clouds of tone with rougher detail on top. In
  // motion the stains glide round a small circle over the still grain, and the warp slowly turns.
  vec2 qm = q + (0.22 / sc) * vec2(cos(al), sin(al));
  vec2 qw = qm + S4.z * (0.35 / sc) * vec2(fbm(q * sc * 0.6 + sd + 2.3, al, 3, 0.0), fbm(q * sc * 0.6 + sd + 8.1, al, 3, 0.0));
  float cl = fbm(qw * sc + sd, 0.0, 5, 0.0);
  cl += S4.y * 0.35 * (psrd(qw * sc * 5.0 + sd + 4.4, 0.0, g) * 0.6 + psrd(qw * sc * 11.0 + sd + 1.9, 0.0, g) * 0.4);
  // The fade: colors running across the picture along the angle.
  float fa = S2.z;
  vec2 dir = vec2(cos(fa), sin(fa));
  float ext = abs(u_aspect * cos(fa)) + abs(sin(fa));
  float f = 0.5 + dot(q, dir) / ext + S2.w;
  float base = mix(0.5, f, S2.y);
  float ta = S5.z;
  float freq = mix(420.0, 90.0, S1.x);
  float lt = grungeLight(q, cl, ta + 0.5 * PI, mix(0.12, 0.42, S0.y));
  float t;
  if (kind == 1) {
    // Wash: layers of pigment that dried with darker edges, and round drops.
    float d = 0.0;
    float soft = mix(0.12, 0.02, S4.y);
    for (int i = 0; i < 3; i++) {
      float fi = float(i);
      float w = fbm(qw * sc * (0.7 + 0.45 * fi) + sd + fi * 7.3, 0.0, 5, 0.0);
      float th = 0.06 - 0.05 * fi + (base - 0.5) * 0.5;
      float m = smoothstep(th - soft, th + soft, w);
      float edge = exp(-abs(w - th) / (0.6 * soft)) * m;
      d += m * 0.26 + edge * 0.1;
    }
    float sg;
    float dr = sheetHairs(q * mix(14.0, 5.0, S0.y) + 2.0, 0.0, 0.4 * S5.w, 0.18, sd + 5.0, sg);
    float disc = smoothstep(0.25, 0.45, dr);
    float rim = disc - smoothstep(0.45, 0.7, dr);
    d += (disc * 0.12 + rim * 0.06) * (sg < 0.7 ? 1.0 : -0.6);
    t = 0.5 + (d - 0.38) * con * 2.0 + (base - 0.5) * S2.y;
    t += S0.w * 0.05 * psrd(q * 480.0 + sd, 0.0, g);
  } else if (kind == 3) {
    // Plaster: strokes of a wide brush turning this way and that, chalky patches and dry streaks.
    float s = 0.0, dry = 0.0;
    for (int i = 0; i < 3; i++) {
      float fi = float(i);
      float a = ta + fbm(q * 1.1 + fi * 3.1 + sd, al, 2, 0.0) * 0.7 + (fi - 1.0) * 0.25;
      vec2 uv = rot(-a) * qw;
      s += psrd(vec2(uv.x * sc * 0.8, uv.y * sc * mix(2.0, 7.0, S5.y)) + fi * 11.3 + sd, 0.0, g) * (0.6 - 0.15 * fi);
      dry += psrd(vec2(uv.x * sc * 2.0, uv.y * sc * 45.0) + fi * 5.7 + sd, 0.0, g) * (0.5 - 0.1 * fi);
    }
    float chalk = smoothstep(0.15, 0.45, s * 0.8 + cl * 0.45 + dry * 0.22 + psrd(q * 40.0 + sd, 0.0, g) * 0.06);
    t = base + con * (cl * 0.8 + s * 0.3) - chalk * 0.5 * (0.4 + con) + dry * 0.06 * S0.w;
    t += S0.w * 0.06 * psrd(q * 520.0 + sd, 0.0, g);
  } else if (kind == 4) {
    // Ribbed: fine ribs (like corduroy or ribbed paper) over soft clouds, fuzzy along their length.
    t = base + cl * con * 1.4;
    vec2 nr = vec2(-sin(ta), cos(ta));
    float n = mix(50.0, 260.0, S5.y);
    float ph = dot(q, nr) * n + 0.25 * psrd(q * 9.0 + sd, 0.0, g);
    float along = dot(q, vec2(nr.y, -nr.x));
    float rib = sin(TAU * ph);
    rib *= 1.0 - smoothstep(0.2, 0.5, fwidth(ph));
    float fuzz = psrd(vec2(ph * 1.5, along * 420.0) + sd, 0.0, g);
    t += rib * 0.12 * (0.4 + S1.w) + fuzz * 0.05 * S0.w;
    float on = grungeStipple(q, sat(t), freq * 1.2, sd + 6.0);
    t = mix(t, mix(t * 0.9, t + (1.0 - t) * 0.1, on), S0.w);
  } else if (kind == 6) {
    // Glow: bands of light out of the dark, in heavy grain.
    float T = 1.0 - lt * mix(0.7, 1.0, con) + cl * con * 0.35 + (base - 0.5) * 0.6;
    T = sat(T);
    float k = mix(0.15, 0.7, S0.w);
    float on = grungeStipple(q, T, freq, sd);
    t = mix(T * (1.0 - k), T + (1.0 - T) * k, on);
  } else if (kind == 2 || kind == 5) {
    // Speckle (sponged, suede) and spray: specks of two tones, more of the dark ones where the
    // clouds (or the fade) are darker.
    float T = kind == 5 ? base + cl * con * 0.5 : base + cl * con * 1.5;
    // (Spray: Lines past the middle tighten the fade's edge.)
    if (kind == 5) T = smoothstep(0.515 - 0.435 * mix(1.0, 0.25, sat(S5.y * 2.0 - 1.0)), 0.515 + 0.435 * mix(1.0, 0.25, sat(S5.y * 2.0 - 1.0)), T);
    T = sat(T);
    float k = kind == 5 ? mix(0.6, 1.0, S0.w) : mix(0.15, 0.85, S0.w);
    float on = grungeStipple(q, T, freq, sd);
    t = mix(T * (1.0 - k), T + (1.0 - T) * k, on);
  } else {
    // Stained: soft clouds of tone in a fine grain, like old paper or concrete.
    t = base + cl * con * 1.3;
    float mid = psrd(q * 38.0 + sd + 5.0, 0.0, g) * 0.6 + psrd(rot(0.6) * q * 95.0 + sd, 0.0, g) * 0.4;
    float fine = psrd(q * 300.0 + sd, 0.0, g) * 0.6 + psrd(rot(0.9) * q * 640.0 + sd, 0.0, g) * 0.4;
    t += S0.w * (0.07 * mid * (0.6 + S4.y) + 0.09 * fine);
  }
  // A band of light, burnt edges, cracks and scratches, and specks.
  if (kind != 6) t -= S5.x * lt * 0.55;
  vec2 hb = vec2(0.5 * u_aspect, 0.5) - abs(p);
  float ed = min(hb.x, hb.y) + 0.03 * cl;
  float vg = length(p / vec2(u_aspect, 1.0));
  t += S4.x * (0.35 * smoothstep(0.2, 0.8, vg) + 0.3 * exp(-max(ed, 0.0) / 0.05));
  float px = 1.0 / u_res.y;
  if (S1.z > 0.0) {
    // Cracks: the zero line of a noise, made jagged by a finer one and broken into stretches.
    vec2 qc = q + 0.006 * vec2(psrd(q * 120.0 + sd, 0.0, g), psrd(q * 120.0 + sd + 4.0, 0.0, g));
    float cf = 7.0;
    float cn = psrd(qc * cf + sd + 13.0, 0.0, g);
    float cd = abs(cn) / max(length(g) * cf, 1e-3);
    float crack = exp(-pow(cd / max(0.8 * px / z, 0.0004), 2.0)) * smoothstep(0.15, 0.55, psrd(q * 3.0 + sd + 3.0, 0.0, g));
    float sg;
    float sk = sheetHairs(rot(0.4) * q * 22.0 + 4.0, 0.7, 0.3 * S1.z, 0.01, sd + 61.0, sg);
    t += S1.z * (crack * 0.22 + sk * (sg < 0.6 ? 0.18 : -0.15));
  }
  if (S1.y > 0.0) {
    float sg;
    float sk = sheetHairs(q * 34.0 + 3.0, 0.0, 0.35 * S1.y, 0.05, sd + 13.0, sg);
    t += sk * (sg < 0.75 ? 0.45 : -0.3);
  }
  t = sat(t);
  tv = t;
  vec3 col = gradAt(curveAt(wrapT(t + u_offset), 2.0));
  // Relief: the bumps of the surface catching a low light.
  if (S1.w > 0.0) {
    psrd(q * 90.0 + sd + 7.0, 0.0, g);
    vec2 g1 = g;
    psrd(rot(0.7) * q * 260.0 + sd + 2.0, 0.0, g);
    vec2 slope = g1 * 0.6 + g * 0.4;
    float la = S2.x;
    col *= clamp(1.0 + S1.w * 0.05 * dot(slope, vec2(cos(la), -sin(la))), 0.6, 1.4);
  }
  return max(col, 0.0);
}
// Analog: photographic and print textures. Colors run from the lightest tone (paper, light) to the
// darkest (ink, shadow). Cyanotype (paper turned Prussian blue where the light fell, in soft blooms
// with smoky, wispy edges), film (a dark frame with long scratches, dust, a torn edge and light
// leaking in), copy (photocopy toner smeared along the glass, pressed into hard tones in coarse grain,
// with scanner lines and a flare), smear (paint dragged in streaks with a squeegee) and brush (one
// dry stroke of paint across a dark ground, with a spray of specks). In motion the texture drifts,
// film grain boils and the leak flickers, and a scanner's light passes over a copy.
// [0] surface, scale, contrast, grain. [1] detail, warp, streaks, dust. [2] scratches, leak, border,
// turn (radians). [3].z flicker (cycles). [4] spread, position, angle (radians), speed (cycles).
// [5] specks, tape.
// Long, nearly straight scratches running at angle a: in rows across it (rows per unit), at most one
// in each row, with dens of the rows scratched, each a stretch of its own length and brightness,
// widest in its middle and tapering to its ends. clus gathers them into bands (0: spread evenly).
float analogLines(vec2 q, float a, float rows, float dens, vec2 sd, float w, float clus) {
  vec2 g;
  vec2 ax = vec2(cos(a), sin(a));
  vec2 ay = vec2(-ax.y, ax.x);
  float along = dot(q, ax);
  float vv = (dot(q, ay) + 0.004 * sin(along * 3.0 + sd.x)) * rows;
  float ri = floor(vv);
  vec2 h = hash22(vec2(ri, 3.7) + sd);
  vec2 h2 = hash22(vec2(ri, 9.1) + sd);
  float d = (fract(vv) - 0.5 - (h.y - 0.5) * 0.7) / rows;
  float run = smoothstep(0.15, 0.5, psrd(vec2(along * mix(1.2, 5.0, h2.x) + h.x * 40.0, ri * 0.37), 0.0, g));
  // A thin core with a soft halo of light round it, broken into dashes where clustered.
  float line = exp(-pow(d / (w * (0.5 + 0.7 * clus * run)), 2.0)) + clus * 0.18 * exp(-abs(d) / (w * 6.0));
  run *= mix(1.0, 0.3 + 0.7 * smoothstep(-0.2, 0.5, psrd(vec2(along * 26.0, ri * 1.7) + sd, 0.0, g)), clus);
  float band = mix(1.0, smoothstep(0.05, 0.45, psrd(vec2(ri / rows * 4.0, 5.0) + sd, 0.0, g)), clus);
  return line * run * step(h2.y, dens * band * (1.0 + clus)) * mix(0.35, 1.0, h.x * h.x);
}
vec3 analogView(vec2 p, out float tv) {
  vec4 S0 = u_style[0];
  vec4 S1 = u_style[1];
  vec4 S2 = u_style[2];
  vec4 S4 = u_style[4];
  int kind = int(S0.x + 0.5);
  float z = max(u_zoom, 0.05);
  vec2 q = p / z;
  vec2 sd = u_seed * vec2(0.013, 0.029) * 100.0;
  vec2 g;
  float lt = u_style[3].x;
  float fl = u_style[3].z;
  float al = u_style[3].y * S4.w;
  float sc = mix(5.0, 0.8, S0.y);
  float con = S0.z;
  float px = 1.0 / u_res.y;
  // Along the streaks (the turn) and across them; the texture drifts round a small circle in motion.
  vec2 ax = vec2(cos(S2.w), sin(S2.w));
  vec2 ay = vec2(-ax.y, ax.x);
  vec2 qm = q + (0.2 / sc) * vec2(cos(al), sin(al));
  vec2 qw = qm + S1.y * (0.35 / sc) * vec2(fbm(q * sc * 0.6 + sd + 2.3, al, 3, 0.0), fbm(q * sc * 0.6 + sd + 8.1, al, 3, 0.0));
  float cl = fbm(qw * sc + sd, 0.0, 5, 0.0);
  float u = dot(qw, ax);
  float v = dot(qw, ay);
  // A ramp across the picture along the angle (-0.5 .. 0.5), moved by the position.
  float fa = S4.z;
  float ext = abs(u_aspect * cos(fa)) + abs(sin(fa));
  float f = dot(q, vec2(cos(fa), sin(fa))) / ext + S4.y;
  vec2 hb = vec2(0.5 * u_aspect, 0.5) - abs(p);
  float ed = min(hb.x, hb.y);
  float t;
  float hi = 0.0; // scratches and streaks: blended toward the lightest color, not through the others
  float glow = 0.0; // a film's light leak: its color (the second) added on top
  float hot = 0.0; // and where it burns through: toward the lightest color
  bool leaks = true;
  if (kind == 1) {
    // Film: a dark, mottled frame with long fine scratches running along it.
    t = 0.84 + cl * con * 0.22 + f * 0.8 * con;
    hi = 0.85 * analogLines(qm, S2.w, mix(30.0, 110.0, S1.z), 0.55 * S1.z, sd, max(0.7 * px / z, 0.0003), 0.8);
  } else if (kind == 2) {
    // Copy: toner smeared along the turn, pressed into hard tones, in coarse two-tone grain.
    leaks = false;
    float sm = fbm(vec2(u * sc * mix(0.6, 0.1, S1.z), v * sc * 1.3) + sd + 1.3, al, 5, 0.0);
    float T = 0.5 + (sm * 1.3 + cl * 0.45) * (0.15 + 1.2 * con) + f * 0.8 + (S4.x - 0.5);
    float k = mix(0.45, 0.1, con);
    T = smoothstep(0.5 - k, 0.5 + k, T);
    float on = grungeStipple(q, T, mix(420.0, 160.0, S1.x), sd + 4.0);
    float gk = mix(0.0, 0.65, S0.w);
    t = mix(T * (1.0 - gk), T + (1.0 - T) * gk, on);
    // Faint scanner lines, a band of the scanner's light, and its flare at one side.
    float sr = floor(dot(q, ay) * 260.0 / z);
    t += (hash22(vec2(sr, 1.3) + sd).x - 0.5) * 0.1 * S1.z;
    // The scanner's light: a big soft shape spilling in from a corner (along the turn), with a curved edge.
    vec2 lc = vec2(cos(S2.w) * 0.55 * u_aspect, sin(S2.w) * 0.55) * 1.25;
    float lr = length((q - lc) * vec2(1.0, 1.25)) + 0.06 * cl;
    t -= S2.y * 0.7 * smoothstep(0.9, 0.4, lr) * (0.8 + 0.2 * cl);
    vec2 fc = vec2(-0.5 * u_aspect + 0.06, (hash22(sd).x - 0.5) * 0.5);
    vec2 r = q - fc;
    float flare = exp(-length(r) / 0.07) + 0.5 * exp(-abs(dot(r, vec2(0.0, 1.0))) / 0.004) * exp(-abs(r.x) / 0.5);
    t -= S2.y * flare * 0.8;
    // Light along the scanner's edge, and a few long lines right across.
    t -= S2.y * 0.45 * exp(-max(p.y + 0.5, 0.0) / 0.035) * (0.7 + 0.3 * psrd(vec2(p.x * 3.0, 2.0) + sd, 0.0, g));
    hi = max(hi, 0.7 * analogLines(q, 0.0, 7.0, 0.5 * S2.y, sd + 3.0, max(0.6 * px / z, 0.0003), 0.0));
    if (fl > 0.0) {
      float ex = abs(u_aspect * ay.x) + abs(ay.y);
      // (It starts and ends off the picture, so the loop has no jump.)
      float b = mix(-0.5 * ex - 0.15, 0.5 * ex + 0.15, fract(lt * fl));
      t -= S2.y * 0.45 * exp(-pow((dot(q, ay) - b) / 0.045, 2.0));
    }
  } else if (kind == 3) {
    // Smear: paint dragged with a squeegee: broad bands where it pressed harder, long fine
    // streaks, and stretches across where it skipped.
    float us = dot(qm, ax);
    float vs = dot(qm, ay) + 0.03 * fbm(vec2(us * 0.8, 0.0) + sd, 0.0, 2, 0.0);
    float bands = fbm(vec2(us * sc * 0.25, vs * sc * 0.9) + sd + 7.7, al, 4, 0.0);
    float fine = psrd(vec2(us * sc * 0.4, vs * sc * mix(18.0, 60.0, S1.z)) + sd + 2.2, 0.0, g) * 0.6
      + psrd(vec2(us * sc * 0.15 + 3.0, vs * sc * mix(60.0, 170.0, S1.z)) + sd, 0.0, g) * 0.4;
    fine *= 0.6 + 0.4 * psrd(vec2(us * sc * 2.0, vs * sc * 6.0) + sd + 8.0, 0.0, g);
    float skip = fbm(vec2(us * sc * 1.4, vs * sc * 0.15) + sd + 13.0, al, 3, 0.0);
    // Straight-edged blocks, scraped ragged by the streaks: rows of different weight across the drag,
    // and stretches along it where the squeegee lifted.
    float jag = 0.08 * fine;
    float rx = vs * sc * 3.5 + jag;
    float cx = us * sc * 1.3 + jag * 0.6;
    float rowv = mix(hash22(vec2(floor(rx), 1.7) + sd).x, hash22(vec2(floor(rx) + 1.0, 1.7) + sd).x, smoothstep(0.82, 1.0, fract(rx)));
    float colv = mix(hash22(vec2(floor(cx), 4.3) + sd).x, hash22(vec2(floor(cx) + 1.0, 4.3) + sd).x, smoothstep(0.85, 1.0, fract(cx)));
    float blocks = smoothstep(0.5, 0.85, rowv) * 0.4 + smoothstep(0.6, 0.9, colv) * 0.5;
    t = 0.5 + con * (bands * 0.8 + fine * 0.3 * (0.4 + S1.x)) + blocks * S1.x * 0.6 + f * 0.6 + (S4.x - 0.5) * 0.8;
    t += smoothstep(0.05, 0.45, skip) * 0.2 * S1.x;
    t = 0.5 + (t - 0.5) * (1.0 + con);
    // With specks on, the lightest color is kept for them.
    t = mix(t, 0.25 + 0.75 * sat(t), u_style[5].x);
  } else if (kind == 4) {
    // Brush: one broad dry stroke across a dark ground, its edges broken into bristle streaks,
    // gaps where the brush ran dry, and a spray of specks around it.
    float d = dot(q, ay) - S4.y + 0.1 * fbm(vec2(dot(q, ax) * 1.2, 0.0) + sd + 4.0, al, 3, 0.0);
    float w = mix(0.06, 0.55, S4.x);
    float us = dot(qm, ax);
    float vs = dot(qm, ay);
    float br = psrd(vec2(us * sc * 0.3, vs * sc * 40.0) + sd + 6.0, 0.0, g) * 0.6 + psrd(vec2(us * sc * 0.12, vs * sc * 120.0) + sd + 1.0, 0.0, g) * 0.4;
    float edge = abs(d) - w * (1.0 + 0.3 * br + 0.2 * cl);
    float aa = max(fwidth(edge), 1e-4);
    float m = smoothstep(aa, -aa, edge);
    float dry = smoothstep(0.25, 0.7, psrd(vec2(us * sc * 0.5, vs * sc * 22.0) + sd + 9.0, 0.0, g) * 0.6 + cl * 0.6 + abs(d) / max(w, 1e-3) * 0.35);
    m *= 1.0 - dry * S1.x * 0.9;
    float ground = 0.86 + cl * con * 0.25;
    float paint = 0.1 + cl * con * 0.25 + br * 0.05;
    t = mix(ground, paint, m);
    float spray = exp(-max(edge, 0.0) / 0.12) * 0.4 * u_style[5].x;
    float on = grungeStipple(q, spray, 260.0, sd + 2.0);
    t = mix(t, paint, on * (1.0 - m));
  } else {
    // Cyanotype: the paper (or canvas) turned deep blue where the light fell, in big soft forms
    // stretched along the turn with smoky, wispy edges, a soft mottle in the blue, and a canvas weave.
    float st = mix(1.0, 0.15, S1.z);
    float big = fbm(vec2(u * st, v) * sc + sd, al, 5, 0.0);
    float wisp = fbm(vec2(u * sc * 0.7 * st, v * sc * 2.4) + sd + 5.1, al, 5, 0.0);
    float field = f * 1.3 + big * con * 2.6 + wisp * S1.z * 1.1 + (S4.x - 0.5) * 1.6;
    float soft = mix(0.7, 0.06, S1.x);
    float e = smoothstep(-soft, soft, field);
    float mottle = fbm(vec2(u * st, v) * sc * 3.0 + sd + 9.0, al, 4, 0.0);
    float T = sat(mix(0.04, 0.9, e) + e * (1.0 - e) * wisp * 0.6 + e * mottle * 0.22);
    // Sprayed, grainy tones where the blue thins out.
    float on = grungeStipple(q, T, 340.0, sd + 7.0);
    float k = 0.22 * S0.w * (0.3 + 4.0 * e * (1.0 - e));
    t = mix(T * (1.0 - k), T + (1.0 - T) * k, on);
    // The weave of the canvas (faded out before it gets finer than the pixels).
    vec2 wq = q * 190.0;
    float wv = sin(TAU * wq.x) * sin(TAU * wq.y);
    t += S0.w * 0.1 * wv * (0.4 + e) * (1.0 - smoothstep(0.3, 0.55, fwidth(wq.x)));
  }
  // Grain (film's boils in motion), dust and hairs, fine scratches.
  float ga = kind == 1 ? u_style[3].y * 4.0 * fl : 0.0;
  t += kind == 2 ? 0.2 * (psrd(q * 300.0 + sd, ga, g) * 0.7 + psrd(rot(0.9) * q * 640.0 + sd, ga, g) * 0.3)
    : S0.w * 0.08 * (psrd(q * 420.0 + sd, ga, g) * 0.6 + psrd(rot(0.9) * q * 820.0 + sd, ga, g) * 0.4);
  if (S1.w > 0.0) {
    float sg;
    float dk = sheetHairs(q * 30.0 + 3.0, 0.0, 0.4 * S1.w, 0.05, sd + 13.0, sg);
    float hr = sheetHairs(q * 9.0 + 1.0, 0.6, 0.12 * S1.w, 0.006, sd + 27.0, sg);
    t += dk * (sg < 0.55 ? -0.55 : 0.35) - hr * 0.4;
  }
  if (S2.x > 0.0) {
    // Long scratches across the streaks and at a slant, and a few short curled ones.
    float sg;
    float w = max(0.8 * px / z, 0.0003);
    float a2 = 0.6 + 1.2 * hash22(sd + 5.0).x;
    float ln = analogLines(qm, S2.w + 0.5 * PI + 0.04, 26.0, 0.3 * S2.x * S2.x + 0.15 * S2.x, sd + 17.0, w, 0.0) + 0.8 * analogLines(qm, a2, 14.0, 0.35 * S2.x * S2.x + 0.1 * S2.x, sd + 29.0, w, 0.0)
      + 0.7 * analogLines(qm, a2 + 0.35, 22.0, 0.3 * S2.x * S2.x, sd + 41.0, w, 0.0);
    float sk = sheetHairs(q * 5.0 + 2.0, 0.9, 0.12 * S2.x, 0.005, sd + 71.0, sg);
    hi = max(hi, (ln * 0.75 + sk * 0.4) * S2.x);
  }
  // Light leaking in from the edges (flickering in motion), and a torn, dark border with a bright,
  // ragged rim.
  float fk = fl > 0.0 ? 0.8 + 0.2 * cos(TAU * lt * fl + 3.0 * cl) : 1.0;
  if (leaks && S2.y > 0.0 && kind == 1) {
    // Light leaking onto film, as a camera records it: it adds to the frame (glow, in the leak's
    // color, redder at its fringe) and overexposes to yellow and white at its core (hot).
    float L = S2.y;
    // A broad bloom of light along the right edge, its shape wandering and drifting in motion.
    vec2 bc = vec2(0.5 * u_aspect + 0.05, mix(-0.25, 0.25, hash22(sd + 1.0).x));
    vec2 bq = (p - bc) * vec2(1.0, 0.42);
    float bd = length(bq) + 0.09 * fbm(q * 1.4 + sd + 21.0, al, 4, 0.0);
    float bloom = exp(-bd * bd / 0.02);
    glow += L * 1.1 * bloom;
    hot = max(hot, L * smoothstep(0.55, 1.0, bloom));
    // A burn melting through near the bottom: a bubbled hole that shows the light behind it,
    // a dark, scorched ring round it, and the light flaring out of it.
    float L2 = 0.6 + 0.6 * L;
    vec2 hc = vec2(mix(-0.25, 0.3, hash22(sd + 4.0).y) * u_aspect, 0.56);
    float hd = length((p - hc) * vec2(0.75, 1.0)) - 0.14 * L2;
    hd += 0.05 * fbm(q * 5.0 + sd + 7.0, al, 4, 0.0) + 0.015 * psrd(q * 22.0 + sd, al, g);
    float haa = max(fwidth(hd), 1e-4);
    float hole = smoothstep(haa, -haa, hd);
    t = mix(t, t + 0.3, exp(-max(hd, 0.0) / 0.012) * (1.0 - hole)); // scorched ring
    hot = max(hot, hole * (0.75 + 0.25 * fbm(q * 3.0 + sd, al, 3, 0.0)));
    glow += L2 * (0.9 * exp(-max(hd, 0.0) / 0.02) + 0.35 * exp(-max(hd, 0.0) / 0.09));
    // A strip of light down the left edge, uneven in width and strength along it.
    float xl = p.x + 0.5 * u_aspect;
    float wv = fbm(vec2(p.y * 1.6, 3.0) + sd, al, 3, 0.0);
    float sw = 0.01 + 0.025 * sat(0.5 + wv);
    float sx = xl - 0.012 - 0.01 * psrd(vec2(p.y * 2.0, 1.0) + sd, 0.0, g);
    float strength = smoothstep(-0.45, 0.35, wv);
    glow += L * strength * (0.7 * exp(-abs(sx) / sw) + 0.15 * exp(-abs(sx) / (sw * 4.0)));
    hot = max(hot, L * strength * 0.6 * exp(-sx * sx / (sw * sw * 0.15)));
    // (and the teal of the film lifting toward the bloom)
    t -= L * 0.4 * bloom;
    glow *= fk;
  } else if (leaks && S2.y > 0.0) {
    float lk = exp(-max(ed, 0.0) / 0.14) * smoothstep(-0.25, 0.5, fbm(q * 1.6 + sd + 21.0, al, 3, 0.0));
    t = mix(t, 0.08 + 0.2 * (1.0 - lk), sat(S2.y * lk * 1.4 * fk));
  }
  if (S2.z > 0.0) {
    // (A thin frame, nearly straight, with bright scuffs along its rim.)
    float bw = S2.z * 0.045;
    float bd = ed - bw + 0.006 * fbm(q * 4.0 + sd + 33.0, 0.0, 4, 0.0) + 0.002 * psrd(q * 70.0 + sd, 0.0, g);
    float baa = max(fwidth(bd), 1e-4);
    t = mix(0.97, t, smoothstep(-baa, baa, bd));
    float scuff = smoothstep(0.3, 0.8, psrd(q * 7.0 + sd + 5.0, 0.0, g) * 0.5 + 0.5);
    hi = max(hi, exp(-abs(bd) / 0.003) * (0.35 + 0.5 * scuff) + exp(-max(bd, 0.0) / 0.006) * 0.6 * scuff * smoothstep(0.45, 0.9, psrd(q * 30.0 + sd, 0.0, g) * 0.5 + 0.5));
  }
  if (u_style[5].y > 0.0) {
    // Pieces of clear tape: translucent strips, a little lighter, with bright edges and a faint grain
    // along them; how many by Tape.
    int n = int(1.0 + u_style[5].y * 5.0);
    for (int i = 0; i < 6; i++) {
      if (i >= n) break;
      vec2 h = hash22(sd + vec2(float(i) * 7.3, 3.1));
      vec2 h2 = hash22(sd + vec2(float(i) * 4.1, 9.7));
      vec2 c = (h - 0.5) * vec2(u_aspect, 1.0) * 0.9;
      float a = (h2.x - 0.5) * 0.2 + (h2.y > 0.75 ? 0.5 * PI : 0.0);
      vec2 r = rot(-a) * (q - c);
      vec2 bx = vec2(mix(0.12, 0.4, h.y), mix(0.02, 0.045, h2.x));
      vec2 dq = abs(r) - bx;
      float sdb = length(max(dq, 0.0)) + min(max(dq.x, dq.y), 0.0);
      float aa = max(fwidth(sdb), 1e-4);
      float inside = smoothstep(aa, -aa, sdb);
      t -= inside * (0.16 + 0.05 * psrd(vec2(r.x * 30.0, r.y * 300.0) + sd, 0.0, g) + 0.04 * psrd(r * 60.0 + sd, 0.0, g));
      hi = max(hi, exp(-abs(sdb) / max(1.2 * px / z, 0.0008)) * 0.14);
    }
  }
  if (kind != 4 && u_style[5].x > 0.0) {
    // Specks of the lightest color, like flecks of paint.
    float sg;
    float sp = sheetHairs(q * 40.0 + 7.0, 0.0, 0.45 * u_style[5].x, 0.07, sd + 45.0, sg);
    sp = max(sp, sheetHairs(q * 110.0 + 3.0, 0.0, 0.6 * u_style[5].x, 0.09, sd + 52.0, sg));
    hi = max(hi, sp);
  }
  // (A film with a leak keeps its frame in the colors after the leak's: the light alone brings that.)
  if (kind == 1 && leaks && S2.y > 0.0) t = mix(0.5, 0.96, sat(t));
  t = sat(t);
  hi = sat(hi);
  tv = mix(t, 0.0, hi);
  vec3 light = gradAt(curveAt(wrapT(u_offset), 2.0));
  vec3 col = gradAt(curveAt(wrapT(t + u_offset), 2.0));
  // The leak adds light (rolling off so it never clips flat), and burns through to the lightest color.
  vec3 lk = gradAt(curveAt(wrapT(0.25 + u_offset), 2.0));
  float gl = 1.0 - exp(-glow * glow * 2.2 - glow * 0.2);
  col += mix(lk * vec3(0.9, 0.35, 0.3), lk, sat(gl * 1.4)) * gl; // (redder where it is faint)
  // Where it burns through, the leak's color overexposes: on to yellow, and white at the very core.
  vec3 burn = min(lk * 6.0 + vec3(0.02, 0.1, 0.08), vec3(1.0));
  col = mix(col, mix(burn, vec3(1.0, 0.97, 0.9), smoothstep(0.55, 1.0, hot)), sat(hot * 1.3));
  return max(mix(col, light, hi), 0.0);
}
// Dither dots: ordered dithering of a soft light map, like a print screen of square dots. The light
// (0..1) is worked out once per cell of a grid locked to the screen's pixels (3 px at 1080p, so the
// same size at any resolution) and compared with that cell's place in an 8 × 8 (or 4 × 4) Bayer
// matrix: brighter than its threshold, the cell is on, in the color of its light (the gradient from
// its 2nd color, the shadow, to its last, the highlight); otherwise it shows the first color, the
// ground. Bright light is a dense field with tiny holes, mid light a checker, dim light a sprinkle.
// Only the light moves; the dots never do.
// u_style: [0] layout (0 ribbon and dome, 1 glows, 2 waves, 3 ripples, 4 orb), cell (px at 1080p),
// matrix (4 or 8), intensity. [1] drift, shift x, shift y (px at 1080p), size. [2] pulses, the
// current pulse's age and life (seconds), its strength. [4] pulse x, y (0..1 of the canvas), width,
// glow size. [5] a third glow, the waves' count, how many times the waves and ripples roll on a
// loop (whole turns, so the loop joins), _.
const int DBAYER8[64] = int[64](
   0, 32,  8, 40,  2, 34, 10, 42, 48, 16, 56, 24, 50, 18, 58, 26,
  12, 44,  4, 36, 14, 46,  6, 38, 60, 28, 52, 20, 62, 30, 54, 22,
   3, 35, 11, 43,  1, 33,  9, 41, 51, 19, 59, 27, 49, 17, 57, 25,
  15, 47,  7, 39, 13, 45,  5, 37, 63, 31, 55, 23, 61, 29, 53, 21);
const int DBAYER4[16] = int[16](0, 8, 2, 10, 12, 4, 14, 6, 3, 11, 1, 9, 15, 7, 13, 5);
float dOver(float a, float b) { return a + b * (1.0 - a); }
float dBand(float d, float h, float f) { return smoothstep(h + f, h - f, abs(d)); }
float dBlob(vec2 q, vec2 c, vec2 r, float f) { return smoothstep(1.0 + f, 1.0 - f, length((q - c) / r)); }
// A place on the canvas (x 0..aspect, y 0..1 from the top) in the 1920 × 1080 space the light is
// drawn in. A canvas narrower than 16:9 sees more of it, evenly (shapes stay round), from the
// bottom edge up and a little to the right: the light stays low and whole, and the space above it
// is left empty, as on a story.
vec2 ditherSpace(vec2 c, vec4 S1) {
  float sx = sqrt(max(1.0, 1.7778 / u_aspect));
  vec2 q = vec2(960.0 + 120.0 * (sx - 1.0) / 0.78 + (c.x - 0.5 * u_aspect) * 1080.0 * sx, 1080.0 - (1.0 - c.y) * 1080.0 * sx);
  return (q - vec2(960.0, 540.0)) / max(S1.w, 0.2) + vec2(960.0, 540.0) - S1.yz;
}

vec3 ditherView(vec2 p, out float tv) {
  vec4 S0 = u_style[0];
  vec4 S1 = u_style[1];
  vec4 S2 = u_style[2];
  vec4 S4 = u_style[4];
  vec4 S5 = u_style[5];
  int shape = int(S0.x + 0.5);
  float cellPx = max(1.0, floor(S0.y * u_res.y / 1080.0 + 0.5));
  vec2 cell = floor(vec2(gl_FragCoord.x, u_res.y - gl_FragCoord.y) / cellPx);
  vec2 q = ditherSpace((cell + 0.5) * cellPx / u_res.y, S1);
  float ph = u_style[3].y;
  float dr = S1.x;
  float w = max(S4.z, 0.1);
  float gs = max(S4.w, 0.1);
  float L = 0.0;
  if (shape == 0) {
    // A wide ribbon rising from the bottom left to the top right, a thin brighter line just under
    // it, and a dome of light glowing up from the bottom edge.
    float x = q.x - 70.0 * dr * sin(ph);
    float u = clamp((x + 200.0) / 2340.0, 0.0, 1.0);
    float yc = 995.0 - 0.47 * (x + 200.0) + 120.0 * sin(u * PI) + 40.0 * dr * cos(ph);
    L = 0.32 * dBand(q.y - yc, 150.0 * w, 130.0 * w);
    L = dOver(L, 0.2 * dBand(q.y - (yc + 30.0), 35.0 * w, 60.0 * w));
    float s = (1.0 + 0.025 * dr * sin(ph)) * gs;
    L = dOver(L, 0.62 * dBlob(q, vec2(1440.0, 1240.0), vec2(750.0, 380.0) * s, 0.32));
  } else if (shape == 1) {
    // Two soft glows in opposite corners (and a third, smaller, when asked).
    L = 0.55 * dBlob(q, vec2(1500.0 + 60.0 * dr * sin(ph), 1100.0 + 30.0 * dr * cos(ph)), vec2(850.0, 450.0) * gs, 0.45);
    L = dOver(L, 0.4 * dBlob(q, vec2(260.0 + 50.0 * dr * cos(ph), -60.0 + 30.0 * dr * sin(ph)), vec2(600.0, 350.0) * gs, 0.45));
    if (S5.x > 0.0) L = dOver(L, 0.3 * S5.x * dBlob(q, vec2(1650.0 - 40.0 * dr * cos(ph), 150.0 + 30.0 * dr * sin(ph)), vec2(380.0, 260.0) * gs, 0.5));
  } else if (shape == 2) {
    // Waves: soft bands across, each rolling along a slow swell, brighter toward the bottom.
    int n = int(clamp(S5.y, 2.0, 6.0) + 0.5);
    for (int i = 0; i < 6; i++) {
      if (i >= n) break;
      float fi = float(i) / float(n - 1);
      float yc = mix(380.0, 1000.0, fi) + 70.0 * dr * sin(q.x / 420.0 + float(i) * 1.7 + S5.z * ph) + 30.0 * dr * sin(q.x / 190.0 - float(i) * 2.3 - S5.z * ph);
      L = dOver(L, mix(0.14, 0.42, fi) * dBand(q.y - yc, 46.0 * w, 70.0 * w));
    }
  } else if (shape == 3) {
    // Ripples: rings spreading from a point low on the right, fading as they go.
    vec2 c0 = vec2(1480.0, 980.0);
    float r = length((q - c0) * vec2(1.0, 1.15)) / gs;
    float ring = 0.5 + 0.5 * cos(r / 95.0 * TAU - S5.z * ph);
    L = (0.08 + 0.55 * smoothstep(0.35, 1.0, ring) * w) * exp(-r / 820.0);
    L = dOver(L, 0.45 * dBlob(q, c0, vec2(210.0, 180.0) * gs, 0.5));
  } else {
    // Orb: a sphere of light, lit from above, with a soft halo around it.
    vec2 c0 = vec2(1180.0 + 40.0 * dr * sin(ph), 640.0 + 25.0 * dr * cos(ph));
    vec2 d = (q - c0) / (330.0 * gs);
    float rr = length(d);
    float body = smoothstep(1.02, 0.98, rr) * (0.18 + 0.5 * smoothstep(0.9, -0.6, d.y + 0.35 * d.x) + 0.2 * smoothstep(0.75, 1.0, rr));
    L = dOver(body, 0.35 * w * exp(-max(rr - 1.0, 0.0) * 2.4) * step(1.0, rr));
  }
  L *= S0.w;
  // Pulses: a ring of light spreading from a point and rippling through the dots.
  if (S2.x > 0.0 && S2.y >= 0.0 && S2.y <= S2.z) {
    float k = 1.0 - pow(1.0 - S2.y / S2.z, 4.0);
    float a = S2.w * min(S2.y / 0.15, 1.0) * (1.0 - k);
    vec2 pc = ditherSpace(vec2(S4.x * u_aspect, S4.y), S1);
    L = dOver(L, a * dBand(length(q - pc) - (20.0 + k * 930.0), 110.0, 60.0));
  }
  L = clamp(L, 0.0, 1.0);
  ivec2 b = ivec2(mod(cell, S0.z > 6.0 ? 8.0 : 4.0));
  float T = S0.z > 6.0 ? (float(DBAYER8[b.y * 8 + b.x]) + 0.5) / 64.0 : (float(DBAYER4[b.y * 4 + b.x]) + 0.5) / 16.0;
  bool on = L - T > 0.006;
  tv = L;
  float t = on ? 1.0 / 3.0 + 2.0 / 3.0 * L : 0.0;
  return gradAt(curveAt(wrapT(t + u_offset), 2.0));
}
// Line field: a screen of short strokes, one in each cell of a grid locked to the pixels (12 px at
// 1080p, scaled with the height), each laid along a flowing field and lit by a soft light: bright
// where the light is, fading to nothing where it isn't, so the strokes draw the light's shape and
// the regular grid under curved strokes gives a soft moiré. The first color is the ground, then the
// strokes from the dimmest light to the brightest. Only the field and the light move; the grid
// never does.
// u_style: [0] layout (0 waves, 1 swirl, 2 flow, 3 burst), cell (px at 1080p), stroke length (of a
// cell), stroke weight (px at 1080p). [1] drift, shift x, shift y (px at 1080p), zoom. [2] bands,
// bend, contrast, how much the length follows the light. [4] width, glow size, center x, y (0..1).
// [5] row spacing (of a cell), jitter, how many times the field rolls on a loop (whole turns), light.
vec2 lfField(vec2 q, int shape, out float L) {
  vec4 S1 = u_style[1];
  vec4 S2 = u_style[2];
  vec4 S4 = u_style[4];
  vec4 S5 = u_style[5];
  float ph = u_style[3].y;
  float roll = S5.z * ph;
  float dr = S1.x;
  float w = max(S4.x, 0.1);
  float gs = max(S4.y, 0.1);
  float bands = max(S2.x, 0.5);
  float bend = S2.y;
  float ang;
  if (shape == 0) {
    // Waves: strokes along the contours of a slow double swell; bright bands roll along them, under
    // a broad glow from the lower left to the upper right.
    float a1 = 230.0 * bend, a2 = 90.0 * bend;
    float k1 = 1.0 / 520.0, k2 = 1.0 / 260.0;
    float s1 = q.x * k1 + 0.6 * dr * sin(ph) + 1.3, s2 = q.x * k2 - 0.4 * dr * cos(ph) + 0.4;
    float f = q.y + a1 * sin(s1) + a2 * sin(s2) - 0.32 * q.x;
    float dfdx = a1 * k1 * cos(s1) + a2 * k2 * cos(s2) - 0.32;
    ang = atan(-dfdx, 1.0);
    float band = 0.5 + 0.5 * cos(TAU * f / (1080.0 / bands) - roll);
    band = smoothstep(0.5 - 0.5 * w, 1.0, band);
    float env = exp(-pow(length((q - vec2(960.0, 560.0)) / (vec2(1250.0, 700.0) * gs)), 2.0));
    L = band * (0.25 + 0.75 * env);
  } else if (shape == 1) {
    // Swirl: strokes going round a center (spiralling in with the bend), lit in arms that turn.
    vec2 c0 = vec2(S4.z * 1920.0, S4.w * 1080.0) + 30.0 * dr * vec2(sin(ph), cos(ph));
    vec2 v = q - c0;
    float r = length(v);
    float th = atan(v.y, v.x);
    ang = th + 1.5708 + 0.5 * bend;
    float arms = 0.5 + 0.5 * cos(bands * th + r / (180.0 * w) * bend * 2.0 - roll - ph);
    float ring = 0.5 + 0.5 * cos(r / (140.0 * w) - roll);
    L = mix(arms, ring, 0.35) * exp(-pow(r / (620.0 * gs), 1.6)) * smoothstep(20.0, 140.0, r);
  } else if (shape == 2) {
    // Flow: strokes along a soft noise field, lit by drifting clouds of light. The noise moves round
    // a small circle over the loop, so it joins.
    vec2 o = 0.35 * dr * vec2(cos(ph), sin(ph));
    vec2 g = q / (1300.0 * max(w, 0.2)) + o;
    ang = 3.1416 * bend * 1.1 * styleFbm(g, 0.0, 2) + 0.3 * sin(roll) - 0.35;
    float n = styleFbm(q / (900.0 * gs) - o * 0.7 + vec2(5.2, 1.3), 0.0, 3);
    L = smoothstep(-0.25, 0.45, n + 0.1 * sin(roll));
  } else {
    // Burst: strokes pointing out from a center, lit in rays that turn slowly.
    vec2 c0 = vec2(S4.z * 1920.0, S4.w * 1080.0);
    vec2 v = q - c0;
    float r = length(v);
    float th = atan(v.y, v.x);
    ang = th + 0.4 * bend * sin(r / 300.0 - ph);
    float rays = 0.5 + 0.5 * cos(bands * th + roll + 0.5 * dr * sin(ph));
    L = pow(rays, 1.0 / max(w, 0.2)) * exp(-pow(r / (760.0 * gs), 1.4)) * smoothstep(0.0, 120.0, r);
  }
  // Contrast: how sharply the light falls off (1: as drawn).
  L = clamp(L, 0.0, 1.0);
  L = pow(L, max(S2.z, 0.2));
  return vec2(cos(ang), sin(ang));
}

vec3 linefieldView(vec2 p, out float tv) {
  vec4 S0 = u_style[0];
  vec4 S1 = u_style[1];
  vec4 S2 = u_style[2];
  vec4 S5 = u_style[5];
  int shape = int(S0.x + 0.5);
  // The grid scales with the height (the same look at any size), but no finer than a third of 1080p's,
  // so small pictures (thumbnails) still show strokes rather than a haze.
  float k = max(u_res.y / 1080.0, 0.32);
  vec2 cs = vec2(max(3.0, S0.y), max(3.0, S0.y * max(S5.x, 0.3))) * k;
  vec2 pix = vec2(gl_FragCoord.x, u_res.y - gl_FragCoord.y);
  vec2 cell = floor(pix / cs);
  float halfW = max(0.35, 0.5 * S0.w * k);
  vec3 ground = gradAt(curveAt(wrapT(u_offset), 2.0));
  vec3 col = ground;
  float best = 0.0;
  for (int j = -1; j <= 1; j++) {
    for (int i = -1; i <= 1; i++) {
      vec2 cc = cell + vec2(float(i), float(j));
      vec2 ctr = (cc + 0.5) * cs + (hash22(cc) - 0.5) * cs * S5.y;
      float L;
      vec2 dir = lfField(ditherSpace(ctr / u_res.y, S1), shape, L);
      L = clamp(L * S5.w, 0.0, 1.0);
      if (L < 0.01) continue;
      vec2 d = pix - ctr;
      float u = dot(d, dir), v = dot(d, vec2(-dir.y, dir.x));
      float hl = 0.5 * S0.z * cs.x * mix(1.0, 0.25 + 0.75 * L, S2.w);
      float dd = length(vec2(max(abs(u) - hl, 0.0), v)) - halfW;
      float cov = clamp(0.5 - dd, 0.0, 1.0) * smoothstep(0.0, 0.12, L);
      if (cov <= 0.0) continue;
      col = mix(col, gradAt(curveAt(wrapT(1.0 / 3.0 + 2.0 / 3.0 * L + u_offset), 2.0)), cov);
      best = max(best, cov * L);
    }
  }
  tv = best;
  return col;
}
// Soft flame: one soft shape of light (a plume, liquid ribbons, a wave, a bloom or a row of tongues)
// melted into smoke by a slow flowing warp, after the user's references of grainy, blurred flames
// and liquid gradients. Soft by construction (no blur pass), so it is quick; the film grain does
// the rest. It returns a place in the gradient: its first color is the ground, its last the core.
// u_style: [0] layout (0 plume, 1 ribbons, 2 wave, 3 bloom, 4 tongues), size, softness, turbulence.
// [1] wisp scale, stretch (how tall the wisps are), lean (radians), width. [2] seed, center x,
// center y, contrast. [4] color drift, count, reach, sway. [5] flow: how far the warp moves over
// the loop (its noise leans one way and back, and drifts round a small circle, so it ends where
// it began), spray (the light dissolves into fine specks, each one fully a color of its own, like
// spray paint: more of the core's where the light is strong).
vec3 flameView(vec2 p, out float tv) {
  vec4 S0 = u_style[0];
  vec4 S1 = u_style[1];
  vec4 S2 = u_style[2];
  vec4 S4 = u_style[4];
  int lay = int(S0.x + 0.5);
  float ph = u_style[3].y;
  float fl = u_style[5].x;
  float al = 0.25 * fl * sin(ph);
  float al2 = 0.35 * fl * sin(ph + 1.3);
  // The shape's own space: centered where it sits, y up, leaned and sized.
  vec2 q = vec2(p.x - (S2.y - 0.5) * u_aspect, (S2.z - 0.5) - p.y);
  q = rot(S1.z) * q / max(S0.y, 0.05);
  q += S4.w * 0.035 * vec2(sin(ph), 0.5 * sin(2.0 * ph));
  // The warp: tall slow wisps, and a finer layer riding on them.
  vec2 sd = vec2(S2.x * 1.37, S2.x * -2.11);
  vec2 w = q * S1.x;
  w.y /= max(S1.y, 0.2);
  w += 0.04 * fl * vec2(cos(ph), sin(ph));
  vec2 g;
  vec2 d1 = vec2(psrd(w + sd + vec2(3.1, 7.7), al, g), psrd(w + sd + vec2(-11.3, 5.2), al + 1.7, g));
  vec2 w2 = (w + 0.5 * d1) * 2.2;
  vec2 d2 = vec2(psrd(w2 + sd + 19.0, al2 + 0.6, g), psrd(w2 + sd - 23.0, al2 + 2.9, g));
  vec2 qq = q + S0.w * (0.3 * d1 + 0.11 * d2);
  float soft = 0.15 + 1.6 * S0.z;
  float wd = max(S1.w, 0.02);
  float f;
  if (lay == 1) {
    // Ribbons: bands of light across a slant, folded into marbling by the warp.
    float u = (qq.y + 0.45 * qq.x) * max(S4.y, 0.25);
    float tri = abs(fract(u) - 0.5) * 2.0;
    f = 1.0 - tri / (wd * 2.0 * (1.0 + soft));
  } else if (lay == 2) {
    // Wave: one band of light along a sine.
    float k = 3.14159265 * max(S4.y, 0.1);
    float y0 = 0.5 * S4.z * sin(k * qq.x + S2.x);
    float slope = 0.5 * S4.z * k * cos(k * qq.x + S2.x);
    f = 1.0 - abs(qq.y - y0) / (sqrt(1.0 + slope * slope) * wd * (1.0 + soft));
  } else if (lay == 3) {
    // Bloom: a soft body, taller or wider by its reach, with lobes round its top.
    vec2 e = qq * vec2(1.0, 1.0 / max(S4.z, 0.1));
    float r = length(e);
    float lob = S4.y > 0.5 ? 1.0 + 0.34 * cos(atan(e.x, e.y) * S4.y) * smoothstep(0.0, 1.0, r / wd) : 1.0;
    f = 1.0 - r / (wd * lob * (1.0 + soft));
  } else if (lay == 4) {
    // Tongues: a glow from below whose top edge rises in rounded tongues of uneven height.
    float x = qq.x * max(S4.y, 0.1);
    float id = floor(x + 0.5);
    float hgt = mix(0.4, 1.0, hash22(vec2(id, S2.x + 3.0)).x);
    float fin = 1.0 - pow(abs(2.0 * (x - id)), 2.2);
    float top = S4.z * hgt * fin;
    f = 0.5 + 0.5 * (top - qq.y) / (wd * (1.0 + soft));
  } else {
    // Plume: a flame rising along its axis, round at the base and drawn out to a tip.
    float len = max(S4.z, 0.05);
    float s = clamp(qq.y / len + 0.5, 0.0, 1.0);
    float r = wd * (0.16 + 0.84 * pow(1.0 - s, 0.75));
    f = 1.0 - length(qq - vec2(0.0, clamp(qq.y, -0.5 * len, 0.5 * len))) / (r * (1.0 + soft));
    // (The tip fades out rather than ending in a point.)
    f *= 1.0 - smoothstep(0.72, 1.12, qq.y / len + 0.5);
  }
  f = clamp(f, 0.0, 1.0);
  f = f * f * (3.0 - 2.0 * f);
  f = pow(f, max(S2.w, 0.05));
  // Color drift: the colors wander a little across the shape, most in its body.
  if (S4.x > 0.0) f = clamp(f + S4.x * 1.4 * psrd(q * 1.3 + sd + 41.0, al2 + 0.4, g) * f * (1.0 - f), 0.0, 1.0);
  // Spray: specks that stay put while the light moves through them.
  if (u_style[5].y > 0.0) f = mix(f, grungeStipple(vec2(p.x, p.y), f, 240.0, sd), u_style[5].y);
  tv = f;
  return gradAt(curveAt(wrapT(f + u_offset), 2.0));
}

// Dune: desert sand under wind, after the user's references (soft sand waves from cream to deep
// brown with fine wind lines, a dark dune with a sharp crest against a pale sky, dunes fading into
// mist). Only sand: no other materials. Soft by construction; the film grain is the sand's own
// grain. Colors run from the deepest shadow (first) to the lightest sand; with a sky (the crest),
// the lower two thirds of the gradient are the sand and the top third the sky, from the horizon's
// haze up.
// u_style: [0] layout (0 waves, 1 crest, 2 layers, 3 ripples), size, softness, drift (how many
// waves the dunes travel per loop, whole). [1] wind (radians: the way it blows), wind lines, their
// fineness, light (radians: the side it comes from). [2] seed, height (where the crest or the
// light sits), contrast, sharpness (a soft swell .. a steep slip face). [3].z tone (how far the
// picture runs from light to dark), [3].w how many ripples creep per loop (whole). [4] blowing
// sand, gust (how fast it flies, whole), haze, count (waves, layers or ripples). [5] bend (how far
// the forms wind), flow (how far they breathe over the loop), veins (a line of light along each
// crest), shift across. [6] sun (behind the dunes, in the crest's and the layers' sky), its place
// across and down the picture, its size. [7] faces (the layers' dunes get a lit and a shaded
// side), spine (the crest's flanks meet in a sharp edge winding down from the peak), valley (the
// crest is two dunes with a dip between them).
float duneHash(float n) { return fract(sin(n * 127.1 + u_style[2].x * 311.7) * 43758.5453); }

// Wind lines: fine, uneven lines that follow the sand (c.x along them, c.y across), like combed sand.
float duneLines(vec2 c, float fine, float al) {
  vec2 g;
  // (Each size of line fades out where it would be finer than the picture can show.)
  float px = fwidth(c.y) * fine;
  float a = psrd(vec2(c.x * 0.55, c.y * 74.0 * fine) + 3.1, al, g) * (1.0 - smoothstep(0.25, 0.7, px * 74.0));
  float b = psrd(vec2(c.x * 1.3 + 5.0, c.y * 168.0 * fine) + 11.7, 1.0 - al * 1.4, g) * (1.0 - smoothstep(0.25, 0.7, px * 168.0));
  float d = psrd(vec2(c.x * 0.3 + 9.0, c.y * 21.0 * fine) + 23.0, al * 0.6, g) * (1.0 - smoothstep(0.25, 0.7, px * 21.0));
  return 0.45 * a + 0.35 * b + 0.3 * d;
}
// The same lines travelling v across themselves over the loop: two copies a loop apart, faded
// into each other, so they travel without end and the loop closes.
float duneLinesMoving(vec2 c, float v, float lt, float fine, float al) {
  if (v == 0.0) return duneLines(c, fine, al);
  float a = duneLines(c - vec2(0.0, v * lt), fine, al);
  float b = duneLines(c - vec2(0.0, v * (lt - 1.0)), fine, al);
  float wa = 1.0 - lt, wb = lt;
  return (a * wa + b * wb) / sqrt(wa * wa + wb * wb);
}
// Sand carried by the wind: long wisps streaming the way it blows, made of fine specks that fly
// with them, nearer ones faster. The wisps are two copies a loop apart faded into each other, and
// each speck flies a whole number of its own rounds per loop, so the loop closes.
float duneWisps(vec2 c) {
  vec2 g;
  float a = psrd(c + 40.0, 0.0, g);
  float b = psrd(vec2(c.x * 2.1, c.y * 2.6) + 71.0, 0.0, g);
  return smoothstep(-0.25, 0.85, 0.75 * a + 0.3 * b);
}
float duneSand(vec2 p, float ang, float lt, float ph, float amount, float gust) {
  if (amount <= 0.0) return 0.0;
  vec2 w = rot(-ang) * p;
  float v = max(gust, 0.0);
  float wob = 0.02 * sin(w.x * 2.2 + ph) + 0.008 * sin(w.x * 5.7 - 2.0 * ph);
  vec2 c = vec2(w.x * 0.7, (w.y + wob) * 4.2 + 0.5 * sin(w.x * 1.3 + ph));
  float veil = mix(duneWisps(c - vec2(2.4 * v * lt, 0.0)), duneWisps(c - vec2(2.4 * v * (lt - 1.0), 0.0)), lt);
  float acc = 0.0;
  for (int k = 0; k < 3; k++) {
    float fk = float(k);
    float cw = 0.12 / (1.0 + 0.7 * fk);
    float lanes = 80.0 * (1.0 + 1.0 * fk);
    float y = (w.y + wob) * lanes;
    float lane = floor(y);
    float N = 16.0;
    float x = w.x / cw - N * v * (1.0 + fk) * lt + duneHash(lane * 1.7 + fk * 31.0) * N;
    float fx = fract(x);
    float id = mod(floor(x), N) + lane * 13.0 + fk * 101.0;
    float h1 = duneHash(id), h2 = duneHash(id + 7.3), h3 = duneHash(id + 19.1);
    float on = step(1.0 - min(0.9, 0.34 * amount), h1);
    float fy = fract(y) - (0.3 + 0.4 * h2);
    float wd = 0.14 + 0.2 * h3;
    float d = (0.45 + 0.4 * h2) - fx;
    float len = 0.04 + 0.1 * h3;
    float streak = d > 0.0 ? exp(-d / len) : exp(-d * d / 0.002);
    acc += on * exp(-fy * fy / (wd * wd)) * streak * (0.4 + 0.6 * h3) * (1.0 - 0.2 * fk);
  }
  return min(amount, 2.5) * veil * (0.4 * veil + 0.16 * acc);
}

// A sun (or a moon) in the sky: a pale disc of the sky's own color with a glow round it. How much
// of it shows at this point (the disc fully, the glow less).
float duneSun(vec2 pp) {
  vec4 SU = u_style[6];
  if (SU.x <= 0.0) return 0.0;
  float rad = max(SU.w, 0.004);
  float r = length(pp - vec2((SU.y - 0.5) * u_aspect, SU.z - 0.5));
  float disc = 1.0 - smoothstep(rad - 0.003, rad + 0.003, r);
  float glow = exp(-max(r - rad, 0.0) / (rad * 1.5 + 0.04));
  return clamp(SU.x, 0.0, 1.0) * max(disc, 0.42 * glow);
}

vec3 duneView(vec2 p, out float tv) {
  vec4 S0 = u_style[0];
  vec4 S1 = u_style[1];
  vec4 S2 = u_style[2];
  vec4 S4 = u_style[4];
  vec4 S5 = u_style[5];
  vec4 SX = u_style[7];
  int lay = int(S0.x + 0.5);
  float lt = u_style[3].x;
  float ph = u_style[3].y;
  float tone = u_style[3].z;
  vec2 sd = vec2(S2.x * 1.37, S2.x * -2.11);
  float al = 0.5 * S5.y * sin(ph);
  float al2 = 0.7 * S5.y * sin(ph + 1.3);
  float size = max(S0.y, 0.05);
  float soft = clamp(S0.z, 0.0, 1.0);
  float lit = cos(S1.w - S1.x) < 0.0 ? -1.0 : 1.0;
  vec2 g;
  vec2 pp = vec2(p.x - S5.w * u_aspect, p.y);
  float f;
  float sandMask = 1.0;
  vec3 col;
  bool done = false;
  if (lay == 1) {
    // Crest: one dune against the sky. Its crest line is a long hump that leans with the wind.
    float dir = cos(S1.x) < 0.0 ? -1.0 : 1.0;
    float x = pp.x / (size * 0.6 * max(u_aspect, 0.6));
    float cy = S2.y - 0.5;
    float n = psrd(vec2(x * 0.8, 1.7) + sd, al, g);
    float hx = (x - 0.12 * dir) * 1.15;
    float hump = exp(-hx * hx) + 0.35 * exp(-pow((x + 0.75 * dir) * 1.6, 2.0));
    // (A valley: two dunes, one either side, with a dip between them.)
    if (SX.z > 0.0) hump = mix(hump, exp(-pow((x + 0.8) * 1.45, 2.0)) + 0.86 * exp(-pow((x - 0.76) * 1.35, 2.0)) - 0.08, clamp(SX.z, 0.0, 1.0));
    float yc = cy - 0.2 * size * (0.8 + 0.4 * clamp(u_aspect, 0.5, 2.0)) * (hump - 0.5) + 0.02 * S5.x * n;
    float d = pp.y - yc;
    // The sky: from the haze on the horizon up to the top of the picture.
    float up = clamp(-d / max(yc + 0.5, 0.08), 0.0, 1.0);
    float skyF = mix(0.7, 1.0, pow(up, mix(1.0, 0.55, clamp(S4.z, 0.0, 1.0))));
    // The dune: a lit flank and a shaded one either side of the spine that runs down from the peak,
    // a rim of light under the crest, darker toward the foot.
    float dn = clamp(d / max(0.5 - yc, 0.08), 0.0, 1.0);
    float spine = (0.12 * dir + mix(0.9, 0.25, clamp(SX.y, 0.0, 1.0)) * d * dir - x) * lit * dir + 0.16 * psrd(vec2(d * 1.8, x * 0.7) + sd + 9.0, al2, g);
    // (A spine: the edge between the flanks drawn sharp, winding down from the peak in an S.)
    float sp = clamp(SX.y, 0.0, 1.0);
    spine += sp * 0.3 * sin(d * 6.5 + S2.x) * smoothstep(0.0, 0.25, d);
    float flank = smoothstep(mix(-0.3 - 0.5 * soft, -0.012, sp), mix(0.38 + 0.5 * soft, 0.012, sp), spine);
    float body = mix(0.07, 0.4 + 0.12 * sp, flank) * (1.0 - (0.45 - 0.2 * sp) * dn) + 0.2 * exp(-max(d, 0.0) / (0.035 + 0.1 * soft)) * mix(1.0, flank, sp);
    // Ripples down the slope: even lines that follow the crest, closer together toward it.
    float rc = pow(max(d, 0.0) + 0.002, 0.8);
    float wav = 1.3 * psrd(vec2(x * 1.4, rc * 5.0) + sd + 4.0, al2, g);
    float rip = sin(6.2831853 * (rc * 46.0 * S1.z + wav - u_style[3].w * lt));
    float fineL = duneLinesMoving(vec2(x * 1.3, rc * 1.6), 0.0, lt, S1.z, al);
    body += S1.y * (0.035 * rip * (0.4 + flank) + 0.03 * fineL) * smoothstep(0.0, 0.05, d);
    body = clamp(0.3 + S2.z * (body - 0.3), 0.0, 0.64);
    float aa = 0.0015 + 0.012 * soft;
    float e = smoothstep(-aa, aa, d);
    vec3 skyC = gradAt(curveAt(wrapT(skyF + u_offset), 2.0));
    skyC = mix(skyC, mix(gradAt(curveAt(wrapT(0.74 + u_offset), 2.0)), vec3(1.0), 0.72), duneSun(pp));
    vec3 sandC = gradAt(curveAt(wrapT(body + u_offset), 2.0));
    // Sand lifting off the crest, downwind.
    float lee = smoothstep(-0.5, 0.25, (x - 0.12 * dir) * dir);
    float plume = S4.x > 0.0 ? clamp(S4.x, 0.0, 1.5) * lee * exp(-max(-d, 0.0) / (0.05 + 0.05 * S4.x)) * (0.55 + 0.45 * psrd(vec2(x * 2.2 - 2.0 * dir * lt, d * 9.0) + sd, al * 2.0, g)) : 0.0;
    float plume2 = S4.x > 0.0 ? clamp(S4.x, 0.0, 1.5) * lee * exp(-max(-d, 0.0) / (0.05 + 0.05 * S4.x)) * (0.55 + 0.45 * psrd(vec2(x * 2.2 - 2.0 * dir * (lt - 1.0), d * 9.0) + sd, al * 2.0, g)) : 0.0;
    plume = mix(plume, plume2, lt);
    vec3 rimC = gradAt(curveAt(wrapT(0.6 + u_offset), 2.0));
    skyC = mix(skyC, rimC, clamp(plume * 0.55, 0.0, 0.8));
    // Haze lying on the horizon and over the dune's foot.
    skyC = mix(skyC, gradAt(curveAt(wrapT(0.74 + u_offset), 2.0)), clamp(S4.z, 0.0, 1.0) * 0.5 * exp(-up * 6.0));
    col = mix(skyC, sandC, e);
    f = mix(skyF, body, e);
    sandMask = mix(exp(-max(-d, 0.0) / 0.22) * lee, 0.3 * exp(-max(d, 0.0) / 0.12), e);
    done = true;
  } else if (lay == 2) {
    // Layers: dunes one behind another, the far ones pale in the mist, the near ones dark.
    float x = pp.x / size;
    float cnt = clamp(floor(S4.w + 0.5), 2.0, 7.0);
    float top = clamp(0.5 - pp.y, 0.0, 1.0);
    f = mix(0.86, 1.0, top);
    float hz = clamp(S4.z, 0.0, 1.5);
    float skyVis = 1.0;
    for (int i = 0; i < 7; i++) {
      float fi = float(i);
      if (fi >= cnt) break;
      float k = fi / max(cnt - 1.0, 1.0);
      float base = mix(-0.24, 0.4, pow(k, 0.85)) + (S2.y - 0.5);
      float amp = mix(0.045, 0.15, k);
      float xx = x * mix(1.7, 0.75, k) + fi * 7.31 + sd.x;
      float nz = psrd(vec2(xx, fi * 3.1 + sd.y), al * (0.5 + k), g) + 0.45 * S5.x * sin(xx * 1.4 + fi * 2.0 + 0.6 * sin(ph) * S5.y * k);
      float yc = base + amp * nz;
      float dl = pp.y - yc;
      float t = mix(0.74, 0.1, pow(k, 0.9));
      // Faces: each dune has a side in the light and a side in the shade, split where its crest
      // turns over, the edge slanting down its flank.
      if (SX.x > 0.0 && dl > -0.05) {
        float xs = xx - lit * max(dl, 0.0) * 2.2;
        vec2 gf;
        psrd(vec2(xs, fi * 3.1 + sd.y), al * (0.5 + k), gf);
        float sl = gf.x + 0.63 * S5.x * cos(xs * 1.4 + fi * 2.0 + 0.6 * sin(ph) * S5.y * k);
        float face = smoothstep(-0.25 - 1.5 * soft, 0.25 + 1.5 * soft, sl * lit);
        t += SX.x * (face - 0.45) * 0.5 * (0.35 + 0.65 * k) * (1.0 - 0.4 * smoothstep(0.0, 0.5, dl));
      }
      // Mist settles at each dune's foot; light catches its crest.
      t += hz * 0.4 * (1.0 - k) * smoothstep(0.0, 0.22, dl);
      t += S2.z * 0.07 * exp(-max(dl, 0.0) / (0.012 + 0.05 * soft)) * (0.4 + 0.6 * k);
      t += S1.y * 0.03 * duneLines(vec2(xx * 0.9, pow(max(dl, 0.0) + 0.002, 0.8) * (1.0 + k)), S1.z, al) * smoothstep(0.0, 0.04, dl) * k;
      float aa = 0.002 + 0.03 * soft * (1.0 - 0.6 * k);
      float cov = smoothstep(-aa, aa, dl);
      f = mix(f, t, cov);
      skyVis *= 1.0 - cov;
    }
    // Banks of mist drifting through the valley.
    float m1 = psrd(vec2(x * 0.7 - lt, pp.y * 2.4) + sd + 21.0, al, g);
    float m2 = psrd(vec2(x * 0.7 - (lt - 1.0), pp.y * 2.4) + sd + 21.0, al, g);
    float mist = 0.5 + 0.5 * mix(m1, m2, lt);
    f = mix(f, 0.9, hz * 0.34 * mist * smoothstep(0.55, -0.2, pp.y));
    f = clamp(0.5 + (f - 0.5) * mix(1.0, S2.z, 0.35), 0.0, 1.0);
    float sunA = duneSun(pp) * skyVis;
    if (sunA > 0.0) {
      col = mix(gradAt(curveAt(wrapT(f + u_offset), 2.0)), mix(gradAt(curveAt(wrapT(1.0 + u_offset), 2.0)), vec3(1.0), 0.72), sunA);
      done = true;
    }
  } else if (lay == 3) {
    // Ripples: wind ripples across the sand, seen low and close: small and close together far
    // upwind, wide apart near, each with a lit slope up to its crest and a dark face behind it,
    // wavy and forking, over the sand's own broad swells. They creep with the wind.
    vec2 w = rot(-S1.x) * pp / size;
    float cnt = max(S4.w, 0.25);
    float u = cnt * 5.0 * log(1.0 + 2.2 * max(w.x + 0.62, 0.0));
    float d1 = psrd(vec2(w.y * 1.6, u * 0.35) + sd, al, g);
    float d2 = psrd(vec2(w.y * 4.2, u * 0.9) + sd + 7.3, al2, g);
    float uu = u + S5.x * (0.42 * d1 + 0.13 * d2);
    float s = fract(uu - u_style[3].w * lt);
    if (lit < 0.0) s = 1.0 - s;
    float a = mix(0.5, 0.8, S2.w);
    float up = mix(0.42, 1.0, pow(clamp(s / a, 0.0, 1.0), 1.3));
    float dn = mix(0.0, 0.42, pow(clamp((s - a) / (1.0 - a), 0.0, 1.0), 0.8));
    float ew = 0.03 + 0.3 * soft;
    float shade = mix(up, dn, smoothstep(a - ew, a + ew * 0.6, s));
    vec2 gs;
    float swell = psrd(vec2(w.y * 0.55, w.x * 0.7) + sd + 19.0, al, gs);
    float fineL = S1.y > 0.0 ? duneLines(vec2(w.y * 0.9, uu / (cnt * 5.0)), S1.z, al) : 0.0;
    f = 0.5 + (S2.y - 0.5) - tone * pp.y * 0.7 + S2.z * (0.44 * (shade - 0.5) * (0.75 + 0.25 * swell) + 0.17 * swell) + S1.y * 0.03 * fineL;
    f += S5.z * 0.3 * exp(-pow((s - a) / (0.03 + 0.06 * soft), 2.0));
    // Haze over the far sand.
    if (S4.z > 0.0) f = mix(f, 0.86, clamp(S4.z, 0.0, 1.0) * 0.75 * smoothstep(0.25, -0.75, w.x));
    f = clamp(f, 0.0, 1.0);
  } else {
    // Waves: long swells of sand across the wind, each with a gentle windward slope up to its crest
    // and a slip face falling away behind it, in a picture that runs from light to dark.
    vec2 w = rot(-S1.x) * pp / size;
    vec2 np = vec2(w.x * 0.55, w.y * 0.8) + sd;
    float d1 = psrd(np, al, g);
    float d2 = psrd(np * 2.1 + 7.3 + 0.4 * d1, al2 + 1.7, g);
    float cnt = max(S4.w, 0.25);
    float u = w.x * cnt + S5.x * (0.55 * d1 + 0.2 * d2) + 0.18 * S5.x * sin(w.y * 1.7 + S2.x);
    float s = fract(u - S0.w * lt);
    if (lit < 0.0) s = 1.0 - s;
    float a = mix(0.5, 0.84, S2.w);
    float up = mix(0.45, 1.0, pow(clamp(s / a, 0.0, 1.0), 1.2));
    float dn = mix(0.0, 0.45, pow(clamp((s - a) / (1.0 - a), 0.0, 1.0), 0.8));
    float ew = 0.012 + 0.34 * soft;
    float shade = mix(up, dn, smoothstep(a - ew, a + ew * 0.6, s));
    // (The trough is where one wave's foot meets the next's: the same tone from both sides.)
    float fineL = duneLinesMoving(vec2(w.y * 0.9 + 0.3 * d1, u / cnt), S0.w / cnt, lt, S1.z, al);
    float base = 0.5 + (S2.y - 0.5) - tone * pp.y * 0.95;
    f = base + S2.z * 0.5 * (shade - 0.5) + S1.y * 0.07 * fineL * (0.5 + shade);
    f += S5.z * 0.45 * exp(-pow((s - a) / (0.02 + 0.05 * soft), 2.0)) * (0.6 + 0.4 * d2);
    // A veil of dust lying in the troughs.
    if (S4.z > 0.0) f = mix(f, 0.82, clamp(S4.z, 0.0, 1.0) * 0.5 * (1.0 - shade) * (0.5 + 0.5 * psrd(np * 0.8 + 31.0, al * 2.0, g)));
    f = clamp(f, 0.0, 1.0);
  }
  if (!done) col = gradAt(curveAt(wrapT(f + u_offset), 2.0));
  // Sand in the air, in the sand's lightest color.
  if (S4.x > 0.0) {
    float sandA = duneSand(pp, S1.x, lt, ph, S4.x, S4.y) * sandMask;
    vec3 lightC = gradAt(curveAt(wrapT((lay == 1 ? 0.62 : 0.94) + u_offset), 2.0));
    col = mix(col, lightC, clamp(sandA * 0.75, 0.0, 0.85));
  }
  tv = f;
  return col;
}

// Storm: weather, not a gradient. Heavy thunderclouds that roll and breathe, lightning that lights
// them from inside, strikes down as a forked bolt or crawls across the sky, slanted rain, and (with a horizon) a band of pale light under the cloud deck over dark
// ground, with rain shafts or a funnel hanging from it. Colors run from the darkest cloud (first)
// to the lightning (last); the pale light on the horizon sits about three quarters along.
// u_style: [0] scene (0 clouds fill the picture, 1 a cloud deck over a horizon), size, turbulence,
// boil (how far the clouds turn over as they breathe). [1] wind (the way the clouds travel and the rain
// slants), drift (how far the clouds travel, or turn in a swirl), cover (how dark and thick),
// contrast. [2] seed, horizon (down the picture), glow (the light on the horizon), mist.
// [3] loop time, its angle, _, writhe (how far a bolt's path squirms while it is lit). [4] strikes (per loop, whole; 0 = the lightning stays), flash (how
// bright the clouds light up), flash size, hold (how long the lightning stays lit after it
// strikes). [5] bolt, its place across, forks, how jagged. [6] rain, its speed (whole), streak
// length, slant. [7] bolt width, light to dark down the picture, when in the loop the first
// strike falls, how far the bolt wanders between strikes. [8] bolt kind (0 strikes down, 1 crawls
// across the sky), _, moon (a light behind the clouds), its size. [9] the moon's place across and down, swirl (the clouds wind round the moon's
// place), rain shafts. [10] funnel, its place across, life (the bolt grows, flickers and its
// forks come and go).
float stormHash(float n) { return fract(sin(n * 127.1 + u_style[2].x * 311.7) * 43758.5453); }
float stormJag(float y, float s) {
  float i = floor(y);
  return mix(stormHash(i + s), stormHash(i + 1.0 + s), fract(y)) * 2.0 - 1.0;
}
// A bolt's path: sideways steps of several sizes, joined by straight runs (so it has corners).
float stormPath(float y, float s, float jag) {
  return jag * (0.075 * stormJag(y * 4.0, s) + 0.035 * stormJag(y * 11.0, s + 17.0) + 0.014 * stormJag(y * 31.0, s + 41.0) + 0.005 * stormJag(y * 83.0, s + 67.0));
}
// The squirm on top of it: middle-sized steps that melt from one set into the next over time.
float stormSquirm(float y, float s, float jag, vec3 mo) {
  if (mo.z <= 0.0) return 0.0;
  float a = 0.034 * stormJag(y * 7.0, s + mo.x * 101.0) + 0.014 * stormJag(y * 19.0, s + mo.x * 101.0 + 23.0);
  float b = 0.034 * stormJag(y * 7.0, s + (mo.x + 1.0) * 101.0) + 0.014 * stormJag(y * 19.0, s + (mo.x + 1.0) * 101.0 + 23.0);
  return mo.z * jag * mix(a, b, mo.y);
}
// How steeply the path leans at y: from its two largest step sizes only, so the bolt's width
// does not flicker at every small corner.
float stormLean(float y, float s, float jag) {
  float e = 0.006;
  return jag * (0.075 * (stormJag((y + e) * 4.0, s) - stormJag((y - e) * 4.0, s)) + 0.035 * (stormJag((y + e) * 11.0, s + 17.0) - stormJag((y - e) * 11.0, s + 17.0))) / (2.0 * e);
}
// A bolt and its forks, in its own space: it starts at the origin and runs span along +y.
// life: how long ago it struck (of a loop), how alive it is, how far it squirms, how long it
// takes to grow to its end. tip: 0 it ends hard (on the ground), 1 it thins out to nothing.
// x: the white core, y: the glow round it.
vec2 stormBolt(vec2 q, float span, float s, float jag, float wd, float forks, float lean, vec4 life, float tip) {
  float t = q.y / span;
  if (t < -0.06 || t > 1.25) return vec2(0.0);
  float u = life.x, live = life.y;
  float tick = floor(u * 224.0);
  float mf = fract(u * 40.0);
  vec3 mo = vec3(floor(u * 40.0), mf * mf * (3.0 - 2.0 * mf), life.z);
  float head = u / max(life.w, 0.0005);
  float p0 = stormPath(0.0, s, jag) + stormSquirm(0.0, s, jag, mo);
  float xm = lean * t + stormPath(q.y, s, jag) + stormSquirm(q.y, s, jag, mo) - p0;
  float sl0 = lean / span + stormLean(q.y, s, jag);
  float d = abs(q.x - xm) / sqrt(1.0 + sl0 * sl0);
  float tc = clamp(t, 0.0, 1.0);
  float m = smoothstep(-0.02, 0.05, t) * (1.0 - smoothstep(1.0 - 0.004 / span, 1.0 + 0.004 / span, t)) * (1.0 - smoothstep(head - 0.05, head, t));
  m *= mix(1.0, pow(1.0 - tc, 0.8), tip);
  float flick = mix(1.0, 0.55 + 0.45 * stormHash(tick + s), live);
  float bead = exp(-pow((t - fract(u * 35.0 + s)) / 0.07, 2.0)) * live;
  float w1 = wd * (1.0 + 0.9 * bead) * mix(1.0, 1.0 - 0.6 * tc, tip);
  float core = m * flick * exp(-d * d / (w1 * w1));
  float glow = m * flick * (0.55 * exp(-d / (w1 * 9.0)) + 0.2 * exp(-d / 0.1));
  int nb = int(forks + 0.5);
  for (int k = 0; k < 6; k++) {
    if (k >= nb) break;
    float fk = float(k) + 1.0;
    float h1 = stormHash(s + fk * 3.7), h2 = stormHash(s + fk * 9.1), h3 = stormHash(s + fk * 15.3);
    float tk = 0.1 + 0.62 * h1;
    if (head < tk) continue;
    float yk = tk * span;
    float len = min(0.16 + 0.3 * h2, 0.97 - tk) * span;
    float uu = (q.y - yk) / len;
    if (uu < 0.0 || uu > 1.0) continue;
    // Each fork has its own life: it grows out, burns a while, goes dark, and comes again.
    float nk = floor(3.0 + 5.0 * stormHash(s + fk * 33.9));
    float age = u - tk * life.w;
    float fa = mix(age, fract(age * nk) / nk, step(0.5, live));
    float burn = 0.02 + 0.07 * stormHash(s + fk * 27.1);
    float alive = mix(1.0, 1.0 - smoothstep(burn, burn + 0.012, fa), live);
    if (alive <= 0.001) continue;
    float hf = fa / max(life.w, 0.0005) * span / len;
    float sl = (h3 < 0.5 ? -1.0 : 1.0) * (0.35 + 0.7 * stormHash(s + fk * 21.7));
    float xk = lean * tk + stormPath(yk, s, jag) + stormSquirm(yk, s, jag, mo) - p0;
    float sb = s + fk * 53.0;
    float off = stormPath(yk, sb, jag * 0.8) + stormSquirm(yk, sb, jag * 0.8, mo);
    float xb = xk + sl * (q.y - yk) + stormPath(q.y, sb, jag * 0.8) + stormSquirm(q.y, sb, jag * 0.8, mo) - off;
    float slb = sl + stormLean(q.y, sb, jag * 0.8);
    float db = abs(q.x - xb) / sqrt(1.0 + slb * slb);
    float fade = pow(1.0 - uu, 1.3) * alive * (1.0 - smoothstep(hf - 0.12, hf, uu)) * mix(1.0, 0.4 + 0.6 * stormHash(tick * 1.3 + s + fk * 5.0), live) * mix(1.0, 1.0 - 0.7 * tc, tip);
    float wb = wd * (0.3 + 0.4 * (1.0 - uu));
    core += 0.8 * fade * exp(-db * db / (wb * wb));
    glow += 0.3 * fade * smoothstep(0.0, 0.08, uu) * exp(-db / (wb * 9.0));
  }
  return vec2(min(core, 1.0), min(glow, 1.0));
}
// Rain: three depths of thin streaks falling along the slant, the near ones longer and faster.
// Each streak falls a whole number of rounds per loop, so the loop closes.
float stormRain(vec2 p, float ang, float lt, float amount, float spd, float len, vec2 sd) {
  if (amount <= 0.0) return 0.0;
  vec2 w = rot(ang) * p;
  vec2 g;
  float veil = 0.6 + 0.4 * psrd(vec2(w.x * 1.6, w.y * 0.22) + sd + 50.0, TAU * lt, g);
  float acc = 0.0;
  for (int k = 0; k < 3; k++) {
    float fk = float(k);
    float xx = w.x * 110.0 * (1.0 + 0.9 * fk);
    float lane = floor(xx);
    float cell = max(len, 0.05) * 0.34 / (1.0 + 0.45 * fk);
    float N = 16.0;
    float trav = N * max(1.0, floor(spd * (3.0 - fk) + 0.5));
    float yy = w.y / cell - trav * lt + stormHash(lane * 1.7 + fk * 31.0) * N;
    float fy = fract(yy);
    float id = mod(floor(yy), N) + lane * 13.0 + fk * 101.0;
    float h1 = stormHash(id), h2 = stormHash(id + 7.3), h3 = stormHash(id + 19.1);
    float on = step(1.0 - min(0.95, 0.42 * amount), h1);
    float fx = fract(xx) - (0.25 + 0.5 * h2);
    float w0 = 0.05 + 0.06 * h3;
    float wd = max(w0, 0.8 * fwidth(xx));
    float a = 0.12 + 0.3 * h3;
    float b = a + 0.3 + 0.25 * h2;
    float streak = smoothstep(a, a + 0.12, fy) * (1.0 - smoothstep(b - 0.12, b, fy));
    acc += on * exp(-fx * fx / (wd * wd)) * (w0 / wd) * streak * (0.5 + 0.5 * h3) * (1.0 - 0.25 * fk);
  }
  return min(amount, 2.0) * veil * acc;
}
// The clouds at a point. x: the big masses, y: the billows on them (both about -1..1; high is
// thick cloud, low is the thin cloud in the creases between billows).
vec2 stormCloud(vec2 c, float al, float turb, vec2 sd) {
  vec2 g;
  vec2 w = c + sd;
  vec2 d1 = vec2(psrd(w * 0.4 + vec2(3.1, 7.7), al, g), psrd(w * 0.4 + vec2(-11.3, 5.2), al + 1.7, g));
  w += 0.3 * turb * d1;
  float big = 0.7 * psrd(w * 0.5, al, g) + 0.3 * psrd(w * 1.15 + 5.0, al + 0.9, g);
  float amp = 0.5, sum = 0.0, norm = 0.0;
  vec2 q = w * 1.25 + 0.25 * turb * d1;
  for (int i = 0; i < 5; i++) {
    sum += amp * abs(psrd(q + float(i) * 7.3, al * (1.0 + 0.35 * float(i)) + float(i), g));
    norm += amp;
    q = mat2(1.6, 1.2, -1.2, 1.6) * q;
    amp *= 0.46;
  }
  return vec2(big, sum / norm * 2.4 - 1.05);
}
// The clouds over a point of the picture, tau of a loop along their travel: straight on, wound
// round a center, or as a deck running away to the horizon.
vec2 stormSky(vec2 p, float tau, float al, vec2 sd, vec2 ctr) {
  vec4 S0 = u_style[0];
  vec4 S1 = u_style[1];
  float size = max(S0.y, 0.05);
  vec2 c;
  if (S0.x > 0.5) {
    float up = (u_style[2].y - 0.5) - p.y;
    c = vec2(p.x * 1.2, 1.0) / (max(up, 0.0) + 0.12) * (0.5 / size) - vec2(0.25 * cos(S1.x), -1.0) * S1.y * tau;
  } else if (u_style[9].z != 0.0) {
    vec2 q = p - ctr;
    c = rot((u_style[9].z * 1.3 + S1.y * tau * 2.0) / (2.2 * length(q) + 0.4)) * q * (1.9 / size);
  } else {
    c = p * (1.9 / size) - vec2(cos(S1.x), sin(S1.x)) * S1.y * tau;
  }
  return stormCloud(c, al, S0.z, sd);
}
float stormPulse(float u) { return u < 0.0 ? 0.0 : exp(-u / 0.011) * smoothstep(0.0, 0.0015, u); }
// How lit a strike is, u of a loop after it fell: three quick strokes, an afterglow, and the hold.
float stormEnv(float u, float hold, float gap) {
  if (u < 0.0) return 0.0;
  float fl = min(stormPulse(u) + 0.7 * stormPulse(u - 0.02) + 0.45 * stormPulse(u - 0.037) + 0.22 * exp(-u / 0.05), 1.0);
  float held = hold * (1.0 - smoothstep(0.7 * gap, 0.86 * gap, u));
  return held + (1.0 - held) * fl;
}
vec3 stormView(vec2 p, out float tv) {
  vec4 S0 = u_style[0];
  vec4 S1 = u_style[1];
  vec4 S2 = u_style[2];
  vec4 S4 = u_style[4];
  vec4 S5 = u_style[5];
  vec4 S6 = u_style[6];
  vec4 S7 = u_style[7];
  vec4 S8 = u_style[8];
  vec4 S9 = u_style[9];
  vec4 SA = u_style[10];
  int lay = int(S0.x + 0.5);
  float lt = u_style[3].x;
  float ph = u_style[3].y;
  vec2 sd = vec2(S2.x * 1.37, S2.x * -2.11);
  float al = 0.45 * S0.w * sin(ph);
  float hy = lay == 1 ? S2.y - 0.5 : 2.0;
  float up = hy - p.y;
  bool sky = up > 0.0;
  vec2 g;
  vec2 mp = vec2((S9.x - 0.5) * u_aspect, S9.y - 0.5);
  vec2 cl;
  if (S1.y != 0.0) {
    vec2 a = stormSky(p, lt, al, sd, mp);
    vec2 b = stormSky(p, lt - 1.0, al, sd, mp);
    float wa = 1.0 - lt, wb = lt;
    cl = (a * wa + b * wb) / sqrt(wa * wa + wb * wb);
  } else {
    cl = stormSky(p, 0.0, al, sd, mp);
  }
  // (In a swirl the clouds open round the center: the eye.)
  float mr = length(p - mp);
  float msz = max(S8.w, 0.01);
  float eye = lay == 0 && S9.z != 0.0 ? 1.1 * exp(-mr * mr / (0.012 + 6.0 * msz * msz)) : 0.0;
  float n = 0.62 * cl.x + 0.38 * cl.y - eye;
  float dens = smoothstep(-0.55, 0.55, n * S1.w + (S1.z - 0.5) * 0.5);
  float puff = clamp(-cl.y * 1.4, 0.0, 1.0);
  float densA = smoothstep(-0.5, 0.5, (0.85 * cl.x + 0.15 * cl.y - eye) * S1.w + (S1.z - 0.5) * 0.5);
  float f = mix(mix(0.46, 0.2, S1.z), 0.03, densA) + 0.05 * puff * (1.0 - 0.5 * densA);
  f += S7.y * 0.3 * p.y;
  // A moon (or a low sun) behind the clouds: its disc where they are thin, its light through them.
  float moonL = 0.0;
  if (S8.z > 0.0) {
    float disc = 1.0 - smoothstep(msz - 0.004, msz + 0.004, mr);
    float halo = exp(-max(mr - msz, 0.0) / (msz * 2.4 + 0.05));
    moonL = S8.z * (0.8 * disc * pow(1.0 - dens, 1.6) + halo * (0.1 + 0.5 * (1.0 - dens) + 0.12 * puff));
    f += moonL;
  }
  // The strike this moment belongs to, how long ago it fell and how lit it is.
  float N = S4.x;
  float ev = 0.0, env = clamp(S4.w, 0.0, 1.0), age = lt + 1.0;
  if (N > 0.0) {
    float x = fract(lt - S7.z) * N;
    ev = floor(x);
    // (The first strike falls exactly when asked; the later ones a little late, each by its own amount.)
    age = (x - ev - (ev < 0.5 ? 0.0 : 0.12 * stormHash(ev * 5.3 + 2.0))) / N;
    env = stormEnv(age, clamp(S4.w, 0.0, 1.0), 1.0 / N);
  }
  int kind = int(S8.x + 0.5);
  // (The clouds flicker with the bolt.)
  if (S5.x > 0.0) env *= mix(1.0, 0.72 + 0.28 * stormHash(floor(age * 224.0) + 3.0), clamp(SA.z, 0.0, 1.0));
  float skyTop = -0.5;
  float skyBot = lay == 1 ? hy : 0.5;
  float bx = ((S5.y - 0.5) + S7.w * (stormHash(ev * 7.9 + 4.0) - 0.5)) * u_aspect;
  float cy = mix(skyTop, skyBot, 0.14 + 0.3 * stormHash(ev * 9.7 + 6.0));
  vec2 src = vec2((stormHash(ev * 3.1 + 1.0) - 0.5) * 0.8 * u_aspect, mix(skyTop, skyBot, 0.2 + 0.5 * stormHash(ev * 6.7 + 9.0)));
  if (S5.x > 0.0) src = kind == 1 ? vec2(0.0, cy) : vec2(bx, skyTop + 0.12 * (skyBot - skyTop));
  float R = max(S4.z, 0.05);
  vec2 ds = p - src;
  if (S5.x > 0.0 && kind == 1) ds.x *= 0.45;
  float r2 = dot(ds, ds);
  float light = env * S4.y * (exp(-r2 / (R * R)) + 0.25 * exp(-r2 / (R * R * 9.0)));
  // A second, far-off flicker, out of step with the first.
  if (N > 0.0) {
    float x2 = fract(lt - S7.z + 0.5 / N + 0.37) * N;
    float e2 = floor(x2) + 40.0;
    vec2 s2 = vec2((stormHash(e2 * 3.1) - 0.5) * 0.9 * u_aspect, mix(skyTop, skyBot, 0.25 + 0.6 * stormHash(e2 * 6.7)));
    float q2 = dot(p - s2, p - s2);
    light += 0.5 * S4.y * stormEnv((x2 - floor(x2) - 0.2 * stormHash(e2 * 5.3)) / N, 0.0, 1.0 / N) * exp(-q2 / (R * R * 0.6));
  }
  // Lit from inside: the thin cloud glows, the thick cores stay dark.
  light = 1.0 - exp(-light);
  f += light * (0.1 + 0.62 * (1.0 - dens) + 0.14 * puff);
  if (lay == 1) {
    // The gap of light on the horizon, the cloud deck lit from below near it, and the ground.
    float gl = clamp(S2.z, 0.0, 1.5);
    if (sky) {
      f += gl * 0.22 * exp(-up / 0.22) * (1.0 - 0.6 * dens);
      f = mix(f, 0.5 + 0.24 * gl, exp(-up / (0.035 + 0.03 * gl)) * min(gl + 0.25, 1.0));
      // Rain shafts: dark curtains hanging from the deck across the light, leaning with the wind.
      if (S9.w > 0.0) {
        float sx = p.x + sin(S6.w) * up * 1.2;
        float sn = 0.65 * psrd(vec2(sx * 2.1, 0.3) + sd + 77.0, al * 2.0 + 1.0, g) + 0.35 * psrd(vec2(sx * 6.3, 1.7) + sd + 13.0, al * 3.0, g);
        float sh = smoothstep(-0.05, 0.55, sn) * (0.75 + 0.25 * psrd(vec2(sx * 30.0, up * 3.0) + sd, 0.0, g));
        f = mix(f, f * 0.3 + 0.02, clamp(S9.w, 0.0, 1.5) * 0.7 * sh * exp(-up / 0.2));
      }
      // A funnel: a dark column that hangs from the deck, thin at the ground, swaying.
      if (SA.x > 0.0) {
        float base = 0.46;
        float t = clamp(up / base, 0.0, 1.0);
        float xc = (SA.y - 0.5) * u_aspect + (1.0 - t) * (0.05 * sin(ph) + 0.025 * sin(2.0 * ph + up * 9.0)) + 0.07 * (1.0 - t) * (1.0 - t);
        float w = 0.011 + 0.1 * pow(t, 2.0) + 0.5 * pow(t, 9.0);
        float d = (p.x - xc) / w;
        float edge = 0.06 * psrd(vec2(up * 26.0, d * 0.6) + sd, 2.0 * ph, g);
        float body = 1.0 - smoothstep(0.72 + edge, 1.0 + edge, abs(d));
        float band = 0.5 + 0.5 * sin(up * 120.0 / (0.3 + t) + d * 2.4 - TAU * lt * 6.0);
        float fun = 0.035 + 0.1 * (0.5 - 0.5 * d) * (0.6 + 0.4 * band) + 0.5 * light * (0.5 - 0.5 * d);
        f = mix(f, fun, body * clamp(SA.x, 0.0, 1.0) * (1.0 - 0.75 * smoothstep(0.75, 1.0, t)));
        // (The dust it throws up where it touches down.)
        float dust = exp(-up / 0.035) * exp(-pow((p.x - xc) / 0.11, 2.0)) * (0.6 + 0.4 * psrd(vec2(p.x * 14.0, up * 30.0) + sd, 3.0 * ph, g));
        f = mix(f, 0.06, clamp(SA.x, 0.0, 1.0) * 0.85 * dust);
      }
    } else {
      float dn = -up;
      float rip = psrd(vec2(p.x * 3.0, dn * 40.0) + sd, al, g);
      f = 0.035 + (0.2 * gl + 0.5 * light) * exp(-dn / 0.05) * (0.8 + 0.2 * rip) + 0.02 * (1.0 - dn * 2.0);
      if (S5.x > 0.0 && kind == 0) {
        float foot = exp(-pow((p.x - bx) / 0.12, 2.0)) * exp(-dn / 0.2);
        f += S5.x * env * (0.3 * foot + 0.5 * exp(-pow((p.x - bx) / 0.025, 2.0)) * exp(-dn / 0.16)) * (0.6 + 0.4 * rip);
      }
      // (The moon's road on the water.)
      if (S8.z > 0.0) f += S8.z * 0.5 * exp(-pow((p.x - mp.x) / (0.03 + 0.5 * dn), 2.0)) * exp(-dn / 0.3) * (0.45 + 0.55 * smoothstep(-0.2, 0.5, psrd(vec2(p.x * 9.0, dn * 150.0) + sd, 2.0 * ph, g)));
    }
    f = mix(f, 0.42, clamp(S2.w, 0.0, 1.5) * 0.5 * exp(-abs(up) / 0.07));
  }
  // Rain, lighter than what it falls in front of, and brighter while the lightning is on.
  float rain = stormRain(p, S6.w, lt, S6.x, S6.y, S6.z, sd);
  f += rain * (0.26 + 0.3 * min(light + 0.3 * env * S4.y, 1.0));
  // The lightning itself.
  float core = 0.0;
  if (S5.x > 0.0 && env > 0.001 && sky) {
    float wd = max(S7.x, 0.2) * 0.0026;
    float live = clamp(SA.z, 0.0, 1.0);
    float sq = u_style[3].w * live;
    vec2 bolt = vec2(0.0);
    float near = 0.0;
    if (kind == 1) {
      // A crawler: it runs across the sky under the clouds, one way or the other.
      float way = stormHash(ev * 4.3 + 8.0) < 0.5 ? -1.0 : 1.0;
      vec2 q = vec2((p.y - cy) * way, way * p.x + 0.5 * u_aspect + 0.05);
      bolt = stormBolt(q, u_aspect + 0.1, ev * 13.0 + 5.0, S5.w, wd, S5.z, 0.1 * (stormHash(ev * 11.3) - 0.5), vec4(age, live, sq, 0.03), 0.5);
      near = exp(-abs(p.y - cy) / 0.25);
    } else {
      vec2 q = p - vec2(bx, skyTop + 0.02);
      bolt = stormBolt(q, (lay == 1 ? hy : 0.6) - skyTop - 0.02, ev * 13.0 + 5.0, S5.w, wd, S5.z, 0.12 * (stormHash(ev * 11.3) - 0.5), vec4(age, live, sq, 0.011), 0.0);
      near = exp(-abs(p.x - bx) / 0.3);
    }
    core = bolt.x * env * min(S5.x, 1.0);
    f += S5.x * env * (0.75 * bolt.y + 0.22 * near * (1.0 - 0.7 * dens));
  }
  f = clamp(max(f, core), 0.0, 1.0);
  tv = f;
  vec3 col = gradAt(curveAt(wrapT(f + u_offset), 2.0));
  return mix(col, vec3(1.0), 0.75 * core * core);
}

// Afterlight: light in space, after the user's nine references (soft pastel glows on a grainy night:
// a planet's lit edge, an eclipse, a swirl, folded ridges, two curves that touch, a river of light
// under a star, clouds with a spectrum on their tops, a warm veil). What they share is the profile of
// the light: a white-hot line, a wide soft body on one side that runs from pale to deep blue, and a
// short warm fringe on the other. Every color keeps to its own stop, so a palette can be swapped:
// 0 space, 1 haze, 2 body, 3 glow, 4 core, 5 warm, 6 ember, 7 accent.
// u_style: [0] scene, size, spread, edge softness. [1] across, down, tilt, squash. [2] light, core,
// warm, accent. [4] haze, stars, dust, seed. [5] the bright star: how much, across, down, size.
// [6] breathe, _, twinkles a loop, _. [7] bend, count, height, echo. [8] ember, one-sided, _, _.
vec3 afC[8]; // the eight colors, read once a pixel
float afHash(float n) { return fract(sin(n * 127.1 + u_style[4].w * 311.7) * 43758.5453); }
// A soft bump round 0 that falls off over a on one side and over b on the other.
float afBump(float x, float a, float b) { float u = x < 0.0 ? x / a : x / b; return exp(-u * u); }
float afRamp(float x, float a) { return smoothstep(-a, a, x); }
// Light that is full at 0 and gone at w, and how it lies over what is there already.
float afFall(float x, float w) { float u = clamp(x / w, 0.0, 1.0); return (1.0 - u) * (1.0 - u) * (1.0 + 2.0 * u); }
// One light in its colors. A: body, glow, core, warm. B: ember, accent, haze.
vec3 afPaint(vec3 col, vec4 A, vec4 B) {
  A = clamp(A * u_style[2].x, 0.0, 1.0);
  B = clamp(B * vec4(u_style[2].xx, 1.0, 1.0), 0.0, 1.0);
  vec3 l = mix(mix(col, afC[1], B.z), afC[2], A.x);
  l = mix(l, afC[6], B.x);
  l = mix(l, afC[7], B.y);
  l = mix(l, afC[3], A.y);
  l = mix(l, afC[5], A.w);
  l = mix(l, afC[4], A.z);
  return max(col, l);
}
// Stars: round points of every size, a few of them with a thin cross of light.
float afStars(vec2 p, float amount, float ph, float px) {
  float sum = 0.0;
  for (int i = 0; i < 3; i++) {
    float fi = float(i);
    float cell = 0.16 / (1.0 + fi * 1.1);
    vec2 g = p / cell + fi * 17.3 + u_style[4].w * 3.1;
    vec2 id = floor(g);
    vec2 h = hash22(id + fi * 31.0);
    vec2 k = hash22(id * 1.7 + 9.0 + fi * 5.0);
    if (k.x > amount * 0.75) continue;
    vec2 d = (g - id - 0.2 - 0.6 * h) * cell;
    float big = pow(k.y, 7.0);
    float r0 = (0.0007 + 0.0011 * big) * (1.0 - 0.18 * fi);
    float r = max(r0, px * 0.62);
    float tw = 0.72 + 0.28 * sin(ph * (1.0 + floor(h.x * 3.0)) + h.y * TAU);
    // (In a small picture a star can't get smaller than a pixel: it gets fainter instead.)
    float l = (0.2 + 0.42 * k.y * k.y + 0.4 * big) * tw * min(1.0, 1.25 * r0 / r);
    float s = exp(-dot(d, d) / (r * r));
    if (big > 0.6) {
      vec2 a = abs(d);
      float len = 0.0015 + 0.003 * big;
      s += 0.32 * (exp(-a.x / len - a.y * a.y / (r * r * 0.3)) + exp(-a.y / len - a.x * a.x / (r * r * 0.3)));
    }
    sum += l * s;
  }
  return sum;
}
// One bright star: its heart, a small halo, a long thin cross and a short one between.
float afStar(vec2 d, float size, float px) {
  float r = length(d);
  vec2 a = abs(d);
  vec2 b = abs(vec2(d.x + d.y, d.x - d.y)) * 0.7071;
  float t = max(size * 0.035, px * 0.6);
  float s = 1.5 * exp(-r * r / (size * size * 0.018)) + 0.28 * exp(-r / (size * 0.28));
  s += 0.9 * (exp(-a.x / (size * 0.42) - a.y / t) + exp(-a.y / (size * 0.5) - a.x / t));
  s += 0.5 * (exp(-b.x / (size * 0.16) - b.y / t) + exp(-b.y / (size * 0.16) - b.x / t));
  return s;
}
// Dust that catches the light: fine points, more of them where it is bright.
float afDust(vec2 p, float ph, float px) {
  float sum = 0.0;
  for (int i = 0; i < 2; i++) {
    float cell = i == 0 ? 0.0105 : 0.019;
    vec2 g = p / cell + float(i) * 11.0 + u_style[4].w;
    vec2 id = floor(g);
    vec2 h = hash22(id + 3.0);
    vec2 k = hash22(id * 1.3 + 41.0);
    if (k.x > 0.34) continue;
    vec2 d = (g - id - 0.15 - 0.7 * h) * cell;
    float r0 = i == 0 ? 0.0006 : 0.0009;
    float r = max(r0, px * 0.55);
    sum += min(1.0, 1.25 * r0 / r) * (0.25 + 0.75 * k.y * k.y) * exp(-dot(d, d) / (r * r)) * (0.6 + 0.4 * sin(ph * (1.0 + floor(h.x * 2.0)) + h.y * TAU));
  }
  return sum;
}
// A cloud's rounded top: big heaps with small ones on them.
float afHeap(float x, float s) {
  float y = 0.0, a = 1.0;
  for (int i = 0; i < 3; i++) {
    float u = x + s * (1.3 + float(i)) + 0.3 * sin(x * 1.9 + s);
    float c = fract(u) * 2.0 - 1.0;
    float k = floor(u) + float(i) * 13.0 + floor(s * 7.0);
    float m = mix(afHash(k), 0.5 * (afHash(k) + afHash(k + sign(c))), c * c);
    y += a * sqrt(max(1.0 - c * c * 0.94, 0.0)) * (0.45 + 0.55 * m);
    x *= 2.6; a *= 0.24;
  }
  return y;
}
vec3 afterlightView(vec2 p, out float tv) {
  vec4 S0 = u_style[0], S1 = u_style[1], S2 = u_style[2], S4 = u_style[4], S5 = u_style[5], S6 = u_style[6], S7 = u_style[7], S8 = u_style[8];
  int lay = int(S0.x + 0.5);
  float size = max(S0.y, 0.05), w = max(S0.z, 0.05), sh = 0.003 + 0.018 * S0.w;
  // In a wide picture the planet grows and the others stretch, so that each fills it.
  vec2 sky = p;
  float wide = max(u_aspect / 0.8, 1.0);
  if (lay == 0) p /= pow(wide, 0.5);
  else p = vec2(p.x / pow(wide, lay == 6 ? 0.5 : lay == 5 ? 0.7 : lay == 1 || lay == 4 ? 0.95 : 0.75), p.y / (lay == 3 ? pow(wide, 0.38) : lay == 1 || lay == 2 || lay == 4 ? pow(wide, 0.12) : 1.0));
  // Where each scene sits by itself: its place, its lean and how flat it is (the settings move it from there).
  vec2 c = lay == 0 ? vec2(-0.53, -0.01) : lay == 1 ? vec2(0.58, 0.14) : lay == 4 ? vec2(0.078, -0.055) : lay == 5 ? vec2(0.0, -0.038) : lay == 6 ? vec2(0.0, 0.02) : lay == 7 ? vec2(0.1, 0.0) : vec2(0.0);
  float tilt = S1.z + (lay == 1 ? 0.8727 : lay == 6 ? -0.2793 : lay == 7 ? 1.2915 : 0.0);
  float squash = max(S1.w, 0.05) * (lay == 1 ? 0.61 : 1.0);
  c = vec2(c.x * min(u_aspect, lay == 1 ? 0.64 : 1.0) + (S1.x - 0.5) * min(u_aspect, 1.0), c.y + S1.y - 0.5);
  float ph = u_style[3].y;
  float fl = S6.x;
  float px = 1.0 / u_res.y;
  float cor = S2.y, warm = S2.z, acc = S2.w, haze = S4.x, ember = S8.x;
  float bend = S7.x, echo = S7.w;
  for (int i = 0; i < 8; i++) afC[i] = linToSrgb(gradAt(curveAt(wrapT(float(i) / 7.0 + u_offset), 2.0)));
  vec3 col = afC[0];
  vec3 dark = col;
  float hide = 0.0;
  vec4 A = vec4(0.0), B = vec4(0.0);
  vec2 g;
  if (lay == 0) {
    // Planet: the lit edge of a great dark ball, its light falling inward in bands.
    vec2 q = p - c;
    float R = 0.49 * size * (1.0 + 0.006 * fl * sin(ph));
    float r = length(q);
    float a = atan(q.y, q.x);
    float wv = 1.0 + fl * (0.1 * sin(a * 2.0 + ph) + 0.05 * sin(a * 3.0 - ph)) * smoothstep(0.0, 0.7, r / R);
    // (Rounded off at the heart, where a plain distance would come to a point.)
    float d = R * (1.0308 - sqrt(r * r / (R * R) + 0.0625)) / w;
    float s = sh / 0.012;
    float br = mix(1.0, smoothstep(-0.35, 0.75, dot(q, vec2(cos(tilt), sin(tilt))) / R), S8.y);
    float in0 = afRamp(d - 0.003, 0.006 * s);
    A.x = br * in0 * afFall(d - 0.13 * wv, 0.2 * wv);
    A.y = br * in0 * 0.95 * afFall(d - 0.055 * wv, 0.14 * wv) * smoothstep(0.012, 0.03, d);
    A.z = br * cor * afBump(d - 0.024, 0.0105 * s, 0.021 * s);
    A.w = br * warm * 0.92 * afBump(d - 0.05, 0.016, 0.022 * wv);
    B.x = br * ember * 0.8 * afBump(d - 0.002, 0.006 * s, 0.005 * s) * smoothstep(-0.2, 1.0, q.y / R);
    B.y = br * acc * 0.6 * afBump(d - 0.012, 0.005 * s, 0.006 * s);
    B.z = haze * (d < 0.0 ? echo * br * afFall(-d, 0.22) : br * in0 * afFall(d - 0.17 * wv, 0.22 * wv));
    hide = in0;
    col = afPaint(col, A, B);
  } else if (lay == 1) {
    // Eclipse: a dark hollow with the light outside it, warm where it opens below and green above.
    vec2 o = p - c;
    vec2 q = rot(-tilt) * o;
    float sq = squash;
    float R = 0.36 * size * (1.0 + 0.01 * fl * sin(ph));
    vec2 e = vec2(q.x, q.y / sq);
    float f = length(e);
    float d = (f - R) * f / max(length(vec2(q.x, q.y / (sq * sq))), 1e-4);
    // (How far round from its near side, up or down.)
    float u = atan(-o.y, -o.x) + 0.05 * fl * sin(ph);
    u = mix(u, (u - 0.33) * 1.6, echo);
    float dn = smoothstep(-0.05, -1.15, u), up = smoothstep(0.55, 1.45, u), top = smoothstep(-0.15, 0.7, u);
    float br = smoothstep(2.9, 1.5, abs(u));
    float wo = w * (1.0 + 0.1 * fl * sin(u * 2.0 - ph));
    float s = sh * (1.0 + 0.5 * up + 1.2 * dn * bend);
    float inn = afRamp(-d, s) * smoothstep(0.02, 0.4, f / R);
    float out0 = 1.0 - afRamp(-d, s);
    float open = dn * bend;
    B.z = haze * out0 * (1.0 - smoothstep(-0.12, 0.42, p.y + 0.25 * o.x + 0.12)) * (0.72 + 0.28 * sin(p.x * 2.6 + p.y * 3.4 + 0.5 * sin(ph)));
    B.z = max(B.z, br * haze * (0.95 - 0.55 * echo) * inn * afFall(-d - 0.05 * open, 0.13 * w));
    float d1 = max(d, 0.0);
    A.x = br * out0 * (1.0 - 0.92 * open) * afFall(d1, mix(0.36, 0.1, echo) * wo) * (1.0 - 0.7 * echo * top);
    A.y = br * out0 * (1.0 - 0.8 * open) * afFall(d1, mix(0.24, 0.05, echo) * wo) * (1.0 - 0.5 * echo * top);
    A.z = br * cor * (1.0 - 0.45 * echo * top) * afBump(d - 0.5 * s - 0.018 * open, 1.1 * s + 0.014 * open, 1.5 * s + 0.02 * open) * (1.0 - 0.6 * up * min(acc, 1.0) * (1.0 - echo)) * mix(1.0, smoothstep(-1.7, -0.3, u), echo);
    A.w = (1.0 - smoothstep(-0.12, 0.6, o.x / R)) * smoothstep(0.02, 0.16, o.y / R + 0.3 * echo + 0.25) * warm * (0.15 + 0.85 * smoothstep(0.35, -0.6, u)) * smoothstep(0.2, 0.7, f / R) * afBump(-d - 0.9 * s - 0.05 * open * w, 1.3 * s + 0.05 * open, 1.3 * s + 0.058 * open * w) * mix(1.0, smoothstep(-2.3, -0.6, u), echo);
    B.x = br * ember * max(open * afBump(d - 0.07 * w, 0.045 * w, 0.05 * w), 0.3 * dn * smoothstep(0.2, 0.7, f / R) * (1.0 - smoothstep(-0.12, 0.5, o.x / R)) * afBump(-d - 2.0 * s - 0.12 * open * w, 1.4 * s + 0.02 * open, 1.4 * s + 0.025 * open * w));
    B.x = max(B.x, br * ember * 0.26 * (1.0 - echo) * smoothstep(0.2, 1.2, u) * out0 * afBump(d - 0.16 * w, 0.07 * w, 0.12 * w));
    B.y = br * acc * up * (1.0 - echo) * afBump(-d - 1.2 * s, 2.2 * s, 0.034 * w + s);
    if (echo > 0.0) {
      // A second sheet of light, farther out, that opens away from the first; and the glow over the far end.
      float d2 = d / (w * mix(0.28, 1.0, smoothstep(0.45, -0.7, u)));
      float l2 = echo * smoothstep(0.5, 0.2, u) * smoothstep(-1.5, -0.25, u) * smoothstep(0.0, 0.03, d);
      B.y = max(B.y, l2 * acc * 0.95 * afBump(d2 - 0.1, 0.035, 0.035));
      A.x = max(A.x, l2 * 0.85 * afBump(d2 - 0.15, 0.1, 0.14));
      A.y = max(A.y, l2 * 0.9 * afBump(d2 - 0.17, 0.045, 0.065));
      float gl = echo * br * top * out0;
      B.x = max(B.x, ember * gl * 0.95 * afFall(d1, 0.12 * w) * smoothstep(2.6, 0.6, u));
      A.w = max(A.w, warm * gl * 0.85 * afFall(d1, 0.045 * w));
    }
    hide = 0.0;
    col = afPaint(col, A, B);
  } else if (lay == 2) {
    // Swirl: arms of light that meet in a point, each a wide fan with one sharp edge.
    vec2 q = p - c;
    float r = length(q) / size;
    float n = max(floor(S7.y + 0.5), 1.0);
    float seg = TAU / n;
    float th = -atan(q.y, q.x) - tilt - 1.02 + bend * 1.95 * (1.0 - exp(-r * 1.1)) + 0.09 * fl * sin(ph) + 0.05 * fl * sin(ph + r * 7.0);
    // a runs from the sharp edge (0) into the fan.
    float a = mod(th + 0.22 * seg, seg) - 0.22 * seg;
    float k = floor((th + 0.22 * seg) / seg);
    float odd = mod(n, 2.0) < 0.5 ? mod(k + 4.0, 2.0) : 0.5;
    float end = 1.0 - smoothstep(0.5 * seg, 0.76 * seg, a);
    float fan = min(w, 0.72 * seg / 1.25) * (1.25 - 0.6 * smoothstep(0.0, 0.5, r)) * (1.0 + 0.08 * fl * sin(ph + 1.0));
    float x = a * r;
    float s = sh * (0.25 + 1.5 * smoothstep(0.0, 0.3, r));
    float far = 1.0 - smoothstep(0.34, 0.75, r);
    float in0 = smoothstep(-s, s, x);
    float u = max(a, 0.0) / fan;
    A.x = in0 * far * afFall(u - 0.12, 0.95);
    A.y = in0 * far * 0.95 * afFall(u, 0.72);
    float tip = exp(-pow(r / 0.024, 1.5));
    A.z = cor * max(tip, 0.55 * far * afBump(x - 0.4 * s, 0.9 * s, 1.3 * s + 0.02 * r) * exp(-r / 0.12));
    A.w = warm * max(0.9 * far * afBump(x - 0.3 * s, 0.9 * s, 1.1 * s), 0.8 * odd * end * afBump(a - fan * 1.06, 0.22, 0.2) * smoothstep(0.004, 0.03, r) * afFall(r, 0.12));
    B.x = ember * end * (0.25 + 0.75 * odd) * afBump(a - fan * 1.25, 0.26, 0.24) * smoothstep(0.006, 0.05, r) * afFall(r, 0.19);
    float edge = smoothstep(-0.22 * seg, -0.1 * seg, a);
    B.y = acc * 0.8 * far * edge * afBump(-x - 1.1 * s, 0.9 * s, 1.1 * s + 0.02 * r) * smoothstep(0.03, 0.14, r);
    A.x = max(A.x, 0.5 * far * edge * (1.0 - in0) * afFall(-x, 0.09) * smoothstep(0.02, 0.2, r));
    // (A warm shadow under the second arm, and a breath of color round the whole.)
    B.z = haze * (1.0 - smoothstep(0.1, 0.55, r)) * 0.7;
    col = afPaint(col, A, B);
    col = max(col, mix(col, afC[6], ember * 0.14 * odd * end * afBump(a - fan * 1.5, 0.5, 0.5) * afFall(r, 0.6)));
  } else if (lay == 3) {
    // Ridges: sheets of light folded like hills, one under another. Each has its bright patch and its
    // dim ends: the light lies thick where the sheet folds over and thins out along it.
    vec2 q = rot(-tilt) * (p - c) / vec2(size * max(squash, 0.1), size);
    float n = clamp(floor(S7.y + 0.5), 1.0, 5.0);
    float k = 0.55 + 0.9 * S0.w;
    B.z = haze * (0.16 + 0.14 * sin(q.x * 3.0 + q.y * 4.0 + 1.0) + 0.1 * smoothstep(0.1, 0.5, q.y));
    col = afPaint(col, A, B);
    if (echo > 0.0) {
      // A far ridge behind, hardly lit.
      float u = q.x - 0.44 - 0.01 * fl * sin(ph + 2.0);
      float d = (q.y + 0.15 - 0.36 * S7.z * (1.0 - exp(-(sqrt(0.004 + u * u) - 0.063) / 0.42))) * 0.84;
      float in0 = afRamp(d, 0.005 * k) * smoothstep(-0.36, -0.24, u);
      A = vec4(0.0); B = vec4(0.0);
      A.x = echo * 0.42 * in0 * afBump(d - 0.004, 0.006, 0.012 * k);
      B.x = echo * ember * 0.6 * in0 * afBump(d - 0.014, 0.01, 0.02 * k);
      A.w = echo * warm * 0.35 * in0 * afBump(d - 0.012, 0.006, 0.01 * k) * smoothstep(-0.25, -0.1, u);
      B.z = haze * echo * 0.45 * in0 * afFall(d, 0.24);
      col = afPaint(col, A, B);
    }
    for (int i = 4; i >= 0; i--) {
      float fi = float(i);
      if (fi >= n) continue;
      bool sheet = mod(fi, 2.0) < 0.5;
      float h1 = afHash(fi * 3.7 + 1.0) - 0.5, h2 = afHash(fi * 7.3 + 2.0) - 0.5;
      float far = i < 2 ? 0.0 : 1.0;
      // The crest: a rounded top, a steeper side and a longer one that levels out.
      float xp = -0.129 + 0.041 * min(fi, 1.0) + far * (0.17 + 0.2 * h1) + 0.011 * fl * sin(ph + fi * 1.9);
      float yp = -0.167 + 0.269 * fi + 0.008 * fl * sin(ph + 1.0 + fi * 2.1);
      float u = (q.x - xp) * (i == 2 || i == 3 ? -1.0 : 1.0);
      float rd = (sheet ? 0.06 : 0.2) * (0.06 + bend) + 0.02 * far;
      float top = (sheet ? 0.45 : 0.34) * S7.z * (1.0 + 0.3 * far * h2);
      float run = mix(sheet ? 0.36 : 0.4, sheet ? 0.5 : 0.42, smoothstep(-0.06, 0.06, u)) * (1.0 + 0.05 * fl * sin(ph + 2.0 + fi));
      float root = sqrt(rd * rd + u * u);
      float ex = exp(-(root - rd) / run);
      float sl = top * ex * u / (root * run);
      float cs = 1.0 / sqrt(1.0 + sl * sl);
      float d = (q.y - yp - top * (1.0 - ex) - 0.006 * fl * sin(u * 9.0 + ph + fi)) * cs;
      // (Where along the crest the light is: it slides a little, back and forth.)
      float g1 = u + 0.022 * fl * sin(ph + 0.7 + fi);
      float lit = 1.0 - 0.1 * fi;
      A = vec4(0.0); B = vec4(0.0);
      if (sheet) {
        float th = w * cs * (0.034 + 0.118 * smoothstep(-0.14, 0.05, g1) * (1.0 - 0.9 * smoothstep(0.11, 0.45, g1)));
        float e = th - d;
        float mid = smoothstep(-0.05, 0.04, g1);
        float in0 = afRamp(d, 0.0032 * k) * smoothstep(0.0, 1.0, 0.5 + e / mix(0.05, 0.014, mid) / k);
        // Under the crest: a pale edge, then blue.
        A.x = lit * in0;
        float hot = 0.72 + 0.28 * sin(g1 * 11.0 + 0.9 + 0.5 * fl * sin(ph));
        A.y = lit * in0 * max(afFall(d, 0.034 * k + 0.1 * th) * (0.55 + 0.45 * hot), afFall(e, 0.05 * k) * mid * 0.95);
        A.z = lit * cor * in0 * 0.92 * afBump(d - 0.0075 * k, 0.005 * k, (0.009 + 0.01 * hot) * k) * mix(0.72, 1.0, mid) * (1.0 - 0.5 * smoothstep(0.05, 0.16, g1) * (1.0 - smoothstep(0.26, 0.4, g1)));
        // The front of the fold: a white patch, brightest just past the top, that melts into the blue.
        float fold = d - th * (0.37 + 0.03 * sin(g1 * 14.0 + ph));
        float patch0 = smoothstep(-0.045, 0.02, g1) * (1.0 - smoothstep(0.07, 0.24, g1 + 0.9 * e));
        float front = patch0 * afRamp(fold - 0.008, 0.012 * k) * in0;
        float edge2 = smoothstep(0.02, 0.12, g1);
        A.z = max(A.z, lit * cor * max(0.96 * front, 0.95 * edge2 * in0 * afBump(e - 0.012 * k, 0.011 * k, (0.016 + 0.014 * smoothstep(0.25, 0.42, g1)) * k)));
        // Warm light: a hair along the crest, a soft line on the fold, and the glow that falls from the lower edge.
        float glowy = smoothstep(-0.02, 0.07, g1) * (1.0 - smoothstep(0.15, 0.3, g1));
        A.w = lit * warm * max(0.85 * afBump(-d - 0.0012, 0.0032 * k, 0.0034 * k) * (1.0 - smoothstep(0.27, 0.4, g1)), max(
          0.9 * in0 * afBump(fold, 0.007 * k, 0.008 * k) * smoothstep(-0.07, -0.015, g1) * (1.0 - smoothstep(0.035, 0.115, g1)),
          0.97 * glowy * afBump(-e - 0.009 * k, 0.009 * k, 0.0125 * k)));
        float under = 1.0 - smoothstep(0.0, 1.0, 0.5 + e / (0.014 * k));
        B.x = lit * ember * under * smoothstep(-0.06, 0.06, g1) * (1.0 - 0.85 * smoothstep(0.18, 0.42, g1)) * afFall(-e - 0.006, 0.058 * w * k) * 0.92;
        // (Past the glow the lower edge is blue, and so is the air just over the crest.)
        A.x = max(A.x, lit * 0.8 * under * smoothstep(0.17, 0.3, g1) * afFall(-e, 0.03 * k));
        B.y = lit * acc * 0.3 * in0 * afBump(e - 0.03, 0.02, 0.03) * patch0;
        B.z = haze * max(0.55 * (1.0 - in0) * afFall(abs(d), 0.07), 0.6 * under * afFall(-e, 0.16));
      } else {
        float side = smoothstep(-0.09, 0.07, g1);
        float in0 = afRamp(d, mix(0.0045, 0.003, side) * k);
        A.x = lit * max(in0 * afFall(d, mix(0.036, 0.02, side) * w * k), 0.5 * (1.0 - in0) * afFall(-d, 0.013 * k));
        A.y = lit * in0 * mix(0.8, 0.95, side) * afBump(d - 0.007 * k, 0.006 * k, mix(0.013, 0.009, side) * k);
        A.z = lit * cor * in0 * smoothstep(-0.13, 0.02, g1) * 0.96 * afBump(d - 0.0055 * k, 0.0045 * k, 0.0115 * k);
        A.w = lit * warm * 0.97 * smoothstep(-0.05, 0.13, g1) * (1.0 - 0.35 * smoothstep(0.2, 0.45, g1)) * afBump(d - 0.0235 * w * k, 0.0125 * k, 0.0155 * w * k);
        B.x = lit * ember * in0 * (0.6 + 0.4 * side) * afFall(d - 0.03 * w * k, 0.05 * w * k) * smoothstep(0.008, 0.03, d);
        B.z = haze * in0 * 0.75 * afFall(d - 0.04, 0.16);
      }
      col = afPaint(col, A, B);
    }
  } else if (lay == 4) {
    // Crossing: two great curves that touch, and the warm light that escapes between them.
    vec2 q = rot(-tilt) * (p - c) / size;
    float R1 = 0.297 * (1.0 + 0.01 * fl * sin(ph)), R2 = 1.1;
    vec2 k1 = normalize(vec2(-0.289, 0.075 + 0.01 * fl * sin(ph + 1.0))) * R1;
    vec2 k2 = normalize(vec2(-0.837, 0.713 + 0.03 * fl * sin(ph + 2.0))) * mix(R2, 0.5, clamp(bend, 0.0, 1.0));
    float d1 = R1 - length(q - k1), d2 = length(k2) - length(q - k2);
    float r = length(q);
    float an = atan(q.y, -q.x) + 0.05 * fl * sin(ph);
    float s = sh;
    B.z = haze * afFall(r, 0.6) * 0.5;
    col = afPaint(col, A, B);
    // The lower curve.
    float low = smoothstep(-0.02, 0.06, q.y);
    float l2 = low * (1.0 - smoothstep(0.35, 0.95, r)) * smoothstep(-0.34, -0.06, q.x + 0.25 * q.y);
    float in2 = afRamp(d2, s);
    float w2 = 0.24 * w * (1.0 + 0.1 * fl * sin(ph + q.y * 5.0));
    A = vec4(0.0); B = vec4(0.0);
    A.x = l2 * max(in2 * afFall(d2 - 0.02, w2) , 0.5 * (1.0 - in2) * afFall(-d2, 0.05 * w)) * smoothstep(0.0, 0.12, r);
    A.y = l2 * in2 * 0.92 * afFall(d2 - 0.01, 0.62 * w2) * smoothstep(0.03, 0.2, r);
    A.z = l2 * cor * 0.8 * afBump(d2 - 0.6 * s, 0.8 * s, 1.4 * s) * smoothstep(0.05, 0.25, r);
    A.w = l2 * warm * 0.95 * afBump(d2 - 0.016, 0.012, 0.045) * afFall(r, 0.27);
    B.x = l2 * ember * afBump(d2 - 0.004, 0.011 + s * 0.4, 0.016) * afFall(r, 0.34);
    col = afPaint(col, A, B);
    // The upper curve.
    float l1 = (1.0 + 0.05 * fl * sin(ph - q.y * 6.0)) * (1.0 - smoothstep(0.5, 0.86, an));
    l1 *= smoothstep(-2.9, -1.9, an) * smoothstep(-0.66, -0.3, q.x);
    float in1 = afRamp(d1, s);
    float nr = smoothstep(-0.34, 0.0, q.x);
    float w1 = (0.17 + 0.17 * nr) * w;
    A = vec4(0.0); B = vec4(0.0);
    A.x = l1 * max(in1 * afFall(d1 - 0.015, w1), 0.95 * (1.0 - in1) * afFall(-d1, (0.025 + 0.075 * nr * nr) * w) * smoothstep(0.02, -0.03, q.y));
    A.y = l1 * max(in1 * 0.92 * afFall(d1, 0.72 * w1), 0.5 * (1.0 - in1) * afFall(-d1, 0.035 * w) * nr * smoothstep(0.02, -0.03, q.y));
    A.z = l1 * cor * 0.85 * afBump(d1 - 0.5 * s, 0.8 * s, 1.6 * s + 0.02 * nr);
    B.y = acc * 0.8 * l1 * afBump(-d1 - 0.012, 0.012, 0.016) * afFall(r, 0.09) * smoothstep(0.02, -0.02, q.y);
    col = afPaint(col, A, B);
    // The warm fan, from the point where they touch: gold on its upper side, red on its lower one.
    float fan = afBump(an - 0.82, 0.24, 0.36) * afFall(r - 0.05, 0.38 * w) * smoothstep(-0.004, 0.03, q.y);
    vec3 fc = mix(afC[5], afC[6], smoothstep(0.72, 1.2, an + 0.9 * r));
    col = mix(col, fc, clamp(fan * 1.05 * max(warm, ember), 0.0, 1.0));
    vec2 v = vec2(q.x - 0.003, q.y - 0.008);
    col = mix(col, afC[5], clamp(warm * 0.9 * exp(-v.x * v.x / 0.00014 - v.y * v.y / 0.0016), 0.0, 1.0));
    col = mix(col, afC[4], clamp(cor * 0.7 * exp(-v.x * v.x / 0.00005 - v.y * v.y / 0.0006), 0.0, 1.0));
  } else if (lay == 5) {
    // Tide: a river of light on a dark sea, under a star at dusk.
    float t = p.y - c.y;
    vec2 m = p - vec2(c.x, c.y);
    B.z = haze * afFall(-t - 0.03, 0.32) * exp(-m.x * m.x * 1.6) * (0.12 + 0.88 * smoothstep(0.016, -0.012, t + 0.004 * sin(p.x * 9.0)));
    col = afPaint(col, A, B);
    if (t > 0.0) {
      // The river winds toward the eye: quick and thin far off, slow and wide near.
      float z = t / size;
      float ps = z < 0.175 ? 9.0 * (log(z + 0.012) + 1.99) + 0.31 : PI + (z - 0.175) * 9.5;
      ps -= (0.16 + 0.1 * sin(ph + z * 5.0)) * fl * sin(ph + z * 4.0);
      float amp = bend * (z < 0.2 ? 0.045 + 0.85 * z : 0.215 + 0.1 * (z - 0.2));
      float mid = c.x - 0.02 + 0.06 * smoothstep(0.0, 0.16, z) + 0.006 * fl * sin(ph + z * 9.0);
      float xc = mid + amp * cos(ps);
      // Where it runs to the right it faces the light; on the way back it is in the shade.
      float face = smoothstep(-0.25, 0.75, -sin(ps));
      float near = smoothstep(0.15, 0.28, z);
      float lit = mix(mix(0.32, 0.05, near), 1.0, max(face, 0.9 * smoothstep(0.3, 0.42, z))) * smoothstep(0.0, 0.006, t);
      float wd = w * (0.05 + 0.25 * z);
      float x = (p.x - xc) / wd;
      float sf = mix(0.75, 1.0, near);
      float cool = mix(1.0, 0.9, near);
      A = vec4(0.0); B = vec4(0.0);
      B.x = ember * lit * afBump(x + 0.95, 0.38 * sf, 0.55);
      A.w = warm * lit * afBump(x + 0.5, 0.45 * sf, 0.55);
      A.z = cor * lit * 0.9 * afBump(x - 0.12, 0.42, 0.5);
      A.y = lit * 0.9 * afBump(x - 0.75, 0.5, 0.45);
      A.x = lit * cool * afBump(x - 1.25, 0.55, 0.65);
      // (The green where it turns, over the shaded side.)
      float turn = smoothstep(0.14, 0.2, z) * smoothstep(0.36, 0.2, z);
      B.y = acc * max(0.75 * turn * afBump(x - 1.5, 0.8, 0.7), 0.35 * lit * (1.0 - near) * afBump(x + 1.1, 0.3, 0.3));
      A.y = max(A.y, 0.0);
      // A faint shine on the swells either side.
      B.z = haze * 0.35 * (0.5 + 0.5 * sin(ps + 0.8)) * afFall(z, 0.35);
      col = afPaint(col, A, B);
    }
  } else if (lay == 6) {
    // Cloudbreak: lit clouds over the night, a spectrum caught along their tops.
    vec2 q = rot(-tilt) * (p - c) / size;
    B.z = haze * 0.9 * afFall(-(q.y + 0.13), 0.24);
    col = afPaint(col, A, B);
    float qx = q.x * min(1.0, 0.62 / u_aspect);
    for (int i = 0; i < 3; i++) {
      float fi = float(i);
      float fr = 2.3 - 0.35 * fi;
      float sd = S4.w + fi * 7.0 + 0.5;
      float mv = 0.05 * fl * sin(ph + fi * 2.0);
      float e0 = afHeap(q.x * fr + mv, sd);
      float top = 0.155 * fi - 0.13 - S7.z * 0.1 * (e0 - 0.75) + 0.05 * sin(q.x * (4.0 + fi) + 2.0 + fi * 2.2 + 0.25 * fl * sin(ph + fi)) + 0.12 * fi * q.x * bend;
      vec2 nq = vec2(q.x * 7.0 + fi * 9.0, q.y * 7.0);
      float nz = psrd(nq, ph + fi, g) * 0.012 + psrd(nq * 2.3 + 4.0, ph + fi * 2.0, g) * 0.005;
      float d = q.y - top + nz * (1.0 + S0.w);
      float s = sh * (1.8 + 0.5 * fi);
      float in0 = smoothstep(-s, s * 1.5, d);
      float side = smoothstep(-0.2, 0.26, qx + 0.05 * fl * sin(ph + fi));
      float d1 = max(d, 0.0);
      // White on top, then blue, then the shade (deeper toward the far side).
      float deep = clamp(d1 / (0.5 * w) * (0.45 + 1.1 * side) + 0.16 * side * fi, 0.0, 1.0);
      vec3 cc = mix(afC[4], afC[3], smoothstep(0.0, 0.42, deep));
      cc = mix(cc, afC[2], smoothstep(0.25, 0.75, deep));
      cc = mix(cc, afC[1], smoothstep(0.55, 1.0, deep) * 0.85);
      if (i == 0) {
        // The spectrum: green at the edge, gold, then red, strongest on the far side; a flare on the near one.
        float k = d / (0.19 * w);
        vec3 sp = mix(afC[7], mix(afC[5], afC[4], 0.35), smoothstep(0.0, 0.4, k));
        sp = mix(sp, afC[5], smoothstep(0.3, 0.62, k + 0.5 * side - 0.25));
        sp = mix(sp, afC[6], smoothstep(0.5, 1.05, k + 0.7 * smoothstep(0.1, 0.3, qx)));
        float am = clamp(max(acc, max(warm, ember)), 0.0, 1.0);
        cc = mix(cc, sp, am * smoothstep(-0.16, 0.06, qx + 0.04 * fl * sin(ph)) * (1.0 - smoothstep(1.3, 2.4, k)));
        cc = mix(cc, mix(afC[6], afC[4], 0.2), ember * 0.9 * afBump(qx + 0.14, 0.07, 0.05));
        cc = mix(cc, mix(afC[5], afC[4], 0.6), warm * 0.8 * afBump(qx - 0.03, 0.08, 0.06));
      } else if (i == 1) {
        cc = mix(cc, mix(afC[5], afC[4], 0.72), warm * 0.8 * (1.0 - side) * afFall(d1, 0.16));
        cc = mix(cc, mix(afC[6], afC[3], 0.55), ember * 0.55 * smoothstep(0.1, 0.3, qx) * afFall(d1, 0.1));
      }
      col = mix(col, cc, in0 * clamp(S2.x, 0.0, 1.0));
      hide = max(hide, in0);
    }
  } else {
    // Veil: a thread of warm light and the glow that falls away from one side of it.
    vec2 q = rot(-tilt) * (p - c) / size;
    float n = clamp(floor(S7.y + 0.5), 1.0, 4.0);
    B.z = haze * (0.5 + 0.35 * sin(q.x * 2.2 - q.y * 3.1 + 0.6) + 0.2 * sin(q.y * 6.0 + 0.5 * sin(ph)));
    col = afPaint(col, A, B);
    for (int i = 3; i >= 0; i--) {
      float fi = float(i);
      if (fi >= n) continue;
      float h1 = afHash(fi * 3.7 + 11.0), h2 = afHash(fi * 7.3 + 12.0);
      float a = q.x * (3.4 + 1.4 * h1) + fi * 2.1 + 0.25 * fl * sin(ph + fi * 1.7);
      float am = 0.12 * bend * (1.0 - 0.15 * fi);
      float fq = 3.4 + 1.4 * h1;
      float y = q.y - am * sin(a) - 0.04 * bend * sin(a * 1.9 + 1.0 + 0.3 * fl * sin(ph + 2.0)) - fi * 0.34 * S7.z + 0.01 * fl * sin(ph + fi);
      float sl = am * cos(a) * fq + 0.076 * bend * cos(a * 1.9 + 1.0) * fq;
      float d = y / sqrt(1.0 + sl * sl);
      // (Thin and dim at its start; farther along it opens and burns.)
      float amt = smoothstep(-0.32, 0.2, q.x + 0.05 * fl * sin(ph + 1.0 + fi));
      float s = sh * (0.75 + 0.75 * amt);
      float wd = w * (0.12 + 0.22 * amt);
      A = vec4(0.0); B = vec4(0.0);
      A.w = warm * (0.62 + 0.38 * amt) * afBump(d - 0.6 * s, 0.9 * s, 1.5 * s);
      A.z = cor * afBump(d - 0.6 * s, 0.5 * s, 0.8 * s);
      float in0 = afRamp(d - 0.5 * s, 1.5 * s);
      B.x = ember * max(in0 * (0.1 + 0.9 * smoothstep(0.1, 0.65, amt)) * afFall(d - 0.03 * amt, wd), 0.9 * (1.0 - in0) * smoothstep(0.3, 1.0, amt) * afFall(-d, 0.12 * w));
      A.y = in0 * (0.3 + 0.5 * amt) * afFall(d, 1.9 * wd) * (1.0 - B.x);
      A.x = (1.0 - in0) * 0.7 * afFall(-d, 0.16 * w) * (1.0 - B.x);
      B.y = acc * (1.0 - in0) * 0.35 * afFall(-d - 0.05, 0.4 * w) * (1.0 - amt);
      col = afPaint(col, A, B);
    }
  }
  float light = clamp(1.5 * max(max(col.r - dark.r, col.g - dark.g), col.b - dark.b), 0.0, 1.0);
  // Stars where the sky is dark, and dust where the light falls.
  float st = 0.0;
  if (S4.y > 0.0) st += afStars(sky, S4.y, ph * max(floor(S6.z + 0.5), 0.0), px) * (1.0 - 0.95 * smoothstep(0.35, 0.95, light)) * (1.0 - clamp(hide, 0.0, 1.0));
  if (S4.z > 0.0) st += S4.z * afDust(sky, ph, px) * (0.1 + 0.6 * light);
  if (S5.x > 0.0) st += S5.x * (0.9 + 0.1 * sin(ph * max(floor(S6.z + 0.5), 0.0))) * afStar(sky - vec2((S5.y - 0.5) * u_aspect, S5.z - 0.5), 0.05 * max(S5.w, 0.05), px);
  col = 1.0 - (1.0 - col) * (1.0 - clamp(st, 0.0, 1.0) * mix(vec3(1.0), afC[4], 0.5));
  tv = clamp(dot(col, vec3(0.3, 0.55, 0.15)), 0.0, 1.0);
  return srgbToLin(clamp(col, 0.0, 1.0));
}

// Garden: flowers through a lens, after the user's nine references (photographs of flowers taken
// through prisms, old lenses, diffusion and wet glass). Drawn in code, petal by petal: each is cupped
// and veined, the light comes through it from behind and falls in patches, and it has its own
// distance from focus, where its edge splits into colors. The scenes are lists of parts
// (Renderer.gardenScene). Colors, in order: dark, sky, middle ground, petals, second petals, light,
// heart, green.
// u_style: [0] _, size, focus, across. [1] down, light through, patches, color fringe. [2] sway,
// drops, dust, _. [4] angle of the light, of the fringe, where the patches lie, _.
vec3 gdC[10]; // the eight colors, white and black, read once a pixel
float gdPh;   // the loop's angle
float gdFl;   // how far things sway
float gdM;    // how much light reaches this spot, and
float gdP;    // how much that counts
vec2 gdL;     // where the light comes from
vec2 gdD;     // which way the lens splits colors
float gdHash(float n) { return fract(sin(n * 127.1 + 935.1) * 43758.5453); }
float gdNoise(vec2 p) { vec2 g; return psrd(p, 0.0, g); }
// A color of the picture: two of its colors mixed, lighter or darker.
vec3 gdK(vec4 k) { return mix(gdC[int(k.x + 0.5)], gdC[int(k.y + 0.5)], k.z) * k.w; }
// One petal from the origin along an: L long, W half as wide, widest farther out as k grows, out of
// focus by b. c0 at the heart, c1 at the tip, lit the light that comes through it from behind.
void gdPetal(inout vec3 col, vec2 p, float an, float L, float W, float k, float b, vec3 c0, vec3 c1, vec3 lit, float through, float sd, float op, float point) {
  float ca = cos(an), sa = sin(an);
  vec2 q = vec2(ca * p.x + sa * p.y, -sa * p.x + ca * p.y);
  float t = q.x / L;
  if (t < -0.35 - 2.0 * b / L || t > 1.3 + 2.0 * b / L || abs(q.y) > W * 1.5 + 2.0 * b) return;
  float keen = smoothstep(0.016, 0.004, b);
  // (No two petals are cut alike: a lean, an uneven edge.)
  q.y -= (gdHash(sd + 3.1) - 0.5) * 0.34 * W * 4.0 * t * t * (L / W) * 0.12;
  W *= 1.0 + 0.09 * sin(t * 7.0 + sd * 9.0) + 0.05 * sin(t * 17.0 + sd * 21.0) * keen;
  W *= 1.0 - point * smoothstep(0.3, 1.02, t);
  float at = abs(t) + 1e-4;
  float a = sign(t) * pow(at, k);
  float da = k * pow(at, k - 1.0) / L;
  float u = 2.0 * a - 1.0;
  float v = q.y / W;
  float e = length(vec2(u, v)) + 1e-4;
  vec2 gr = vec2(u * 2.0 * da, v / W);
  float gl = length(gr) + 1e-4;
  float d = (e - 1.0) * e / gl;
  vec2 N = gr / gl;
  N = vec2(ca * N.x - sa * N.y, sa * N.x + ca * N.y);
  // Its shadow on what lies under it.
  float sh = 1.0 - smoothstep(-b - 0.004, b * 1.4 + 0.012, d + dot(N, gdL) * 0.007);
  float f = dot(N, gdD) * b;
  vec3 A = 1.0 - smoothstep(vec3(-b), vec3(b), vec3(d - f, d, d + f));
  col *= 1.0 - 0.24 * op * sh * (1.0 - A.g);
  if (A.r + A.g + A.b < 0.004) return;
  // Cupped across, curling at the tip; lit by the sky, and from behind.
  vec2 lean = vec2(ca, sa) * (-0.35 + 0.9 * t) * 0.6 + vec2(-sa, ca) * v * 0.85;
  float lam = 0.5 + 0.5 * dot(normalize(vec3(lean, 1.0)), normalize(vec3(gdL, 0.75)));
  vec3 c = mix(c0, c1, smoothstep(0.02, 0.85, t));
  c *= mix(0.6, 1.12, lam);
  if (keen > 0.02) {
    float vn = 0.6 * gdNoise(vec2(v * 4.6 + sd * 7.0, t * 1.1 + sd)) + 0.4 * gdNoise(vec2(v * 11.0 + sd * 3.0, t * 1.6));
    c *= 1.0 + keen * (0.06 * vn - 0.05 * exp(-v * v * 60.0) * (1.0 - t));
  }
  c *= mix(1.0, mix(0.2, 1.3, gdM), gdP);
  through *= mix(1.0, 0.15 + 1.5 * gdM, gdP);
  float facing = smoothstep(-0.25, 1.0, dot(N, gdL));
  float rim = smoothstep(-W * 0.9 - b, b * 0.3, d) * facing;
  float shine = clamp(through * (0.3 * lam * lam + 0.95 * rim), 0.0, 1.0);
  c = mix(c, lit, shine);
  c = mix(c, c * 0.72, 0.5 * keen * smoothstep(-0.004, 0.0, d) * (1.0 - facing));
  col = mix(col, c, A * op);
}
// A petal of glass: only its folds and its rim hold light.
void gdVeil(inout vec3 col, vec2 p, float an, float L, float W, float k, vec3 body, vec3 white, vec3 burn, float hot, float smear, float sd) {
  an += 0.03 * gdFl * sin(gdPh + sd * 2.3);
  float ca = cos(an), sa = sin(an);
  vec2 q = vec2(ca * p.x + sa * p.y, -sa * p.x + ca * p.y);
  float t = q.x / L;
  if (t < -0.25 || t > 1.25 + smear || abs(q.y) > W * 1.8) return;
  q.y -= (gdHash(sd + 1.3) - 0.5) * 0.3 * L * t * (1.0 - t);
  W *= 1.0 + 0.1 * sin(t * 6.0 + sd * 9.0) + 0.04 * sin(t * 13.0 + sd * 4.0) * smoothstep(0.3, 0.9, t);
  float a = sign(t) * pow(abs(t) + 1e-4, k);
  float u = 2.0 * a - 1.0;
  float v = q.y / W;
  float e = length(vec2(u, v)) + 1e-4;
  vec2 gr = vec2(u * 2.0 * k * pow(abs(t) + 1e-4, k - 1.0) / L, v / W);
  float gl = length(gr) + 1e-4;
  float d = (e - 1.0) * e / gl;
  float in0 = 1.0 - smoothstep(-0.003, 0.003, d);
  // Folds run from the heart to the tip, fanning out.
  float fo = gdNoise(vec2(v * 1.5 + sd * 5.0, t * 0.8 + sd));
  float fo2 = gdNoise(vec2(v * 2.1 + sd * 3.0 + 0.6 * fo, t * 1.5 - sd));
  float fine = gdNoise(vec2(v * 5.0 + sd * 2.0, t * 1.2));
  float crease = exp(-pow((v - 0.35 * sin(sd * 7.0) - 0.25 * fo) / 0.07, 2.0)) * smoothstep(0.95, 0.5, t);
  float fold = smoothstep(-0.15, 0.85, 0.6 * fo + 0.5 * fo2);
  float side = smoothstep(-0.1, 0.95, v * hot + 0.22 * fo2);
  float root = smoothstep(0.55, 0.0, t);
  float inward = max(-d, 0.0);
  float uneven = smoothstep(-0.5, 0.7, gdNoise(vec2(t * 2.3 + sd * 4.0, v * 0.6)));
  float edge = exp(-abs(d) / 0.0022) * (0.05 + 0.6 * uneven * uneven);
  float burnt = side * in0 * exp(-inward / (0.014 + 0.05 * uneven * uneven)) * smoothstep(0.02, 0.25, t) * (0.35 + 0.75 * uneven);
  float end = smoothstep(1.02, 0.62, t);
  col = mix(col, mix(body, white, 0.35 * fold), in0 * (0.3 + 0.36 * fold + 0.3 * root) * mix(0.8, 1.0, end));
  float amount = in0 * (0.62 * fold * fold + 0.06 * max(fine, 0.0) + 0.6 * root + 0.4 * crease) * mix(0.7, 1.0, end) + edge * smoothstep(-0.02, 0.1, t);
  vec3 light = white;
  // The exposure drags it outward past its tip.
  if (smear > 0.0) {
    float drag = smoothstep(0.5, 0.98, t) * exp(-max(t - 0.88, 0.0) / (0.34 * smear)) * exp(-v * v * 1.1) * (0.85 + 0.16 * fine);
    amount = mix(amount, drag * 0.62, smoothstep(0.6, 1.0, t));
    burnt *= 1.0 - 0.5 * smoothstep(0.7, 1.0, t);
  }
  col = 1.0 - (1.0 - col) * (1.0 - light * clamp(amount, 0.0, 0.96));
  col = mix(col, mix(burn, vec3(1.0, 0.97, 0.9), 0.75 * burnt * burnt), clamp(burnt * 1.25, 0.0, 0.94));
}
// A full blossom of many petals (a chrysanthemum, a dahlia): rings of petal tips, one inside another.
void gdMum(inout vec3 col, vec2 p, vec2 at, float R, float turn, float sq, float n, float b, vec3 deep, vec3 tip, vec3 lit, float through, float sd) {
  float sw = gdFl * sin(gdPh + sd * 5.1);
  vec2 q = p - at - vec2(0.006, 0.002) * sw;
  if (dot(q, q) > (R * 1.35 + b * 2.0) * (R * 1.35 + b * 2.0)) return;
  float tr = turn + 0.04 * sw;
  float ct = cos(tr), st = sin(tr);
  q = vec2(ct * q.x + st * q.y, -st * q.x + ct * q.y);
  vec2 L = vec2(ct * gdL.x + st * gdL.y, -st * gdL.x + ct * gdL.y);
  vec2 D = vec2(ct * gdD.x + st * gdD.y, -st * gdD.x + ct * gdD.y);
  float keen = smoothstep(0.018, 0.004, b);
  for (int i = 0; i < 6; i++) {
    float k = 1.0 - float(i) / 6.2;
    // (It is a cup: the inner rings sit back toward its far side.)
    vec2 h = q - vec2(0.0, -0.3 * (1.0 - k)) * R * (1.0 - sq) * 1.3;
    h.y /= mix(sq, 1.0, 0.35 * (1.0 - k));
    float r = length(h) + 1e-5;
    float m = max(floor(n * (0.45 + 0.55 * k)), 5.0);
    float an = atan(h.y, h.x) / TAU * m + float(i) * 0.5 + sd;
    float id = mod(floor(an), m);
    float v = fract(an) - 0.5;
    float h1 = gdHash(id + float(i) * 37.0 + sd * 11.0);
    float tipR = R * k * (0.9 + 0.2 * h1) * (1.0 - 1.15 * v * v * (0.5 + keen));
    float d = (r - tipR) * mix(1.0, 0.86, keen);
    vec2 N = h / r;
    float f = dot(N, D) * b;
    vec3 A = 1.0 - smoothstep(vec3(-b), vec3(b), vec3(d - f, d, d + f));
    float t = clamp(r / tipR, 0.0, 1.0);
    float lam = 0.5 + 0.5 * dot(N, L);
    vec3 c = mix(deep, tip, smoothstep(0.35, 1.0, t) * (0.45 + 0.55 * k));
    c *= mix(0.74, 1.16, lam * (0.6 + 0.4 * k));
    c *= 1.0 - keen * (0.34 * smoothstep(0.24, 0.5, abs(v)) + 0.1 * h1);
    c *= mix(1.0, mix(0.25, 1.3, gdM), gdP);
    c = mix(c, lit, through * clamp(0.5 * lam * lam * smoothstep(0.55, 1.0, t) + 0.25 * keen * h1 * smoothstep(0.8, 1.0, t), 0.0, 1.0));
    col *= 1.0 - 0.22 * (1.0 - A.g) * (1.0 - smoothstep(-b, b * 1.5 + 0.01, d + dot(N, L) * 0.006));
    col = mix(col, c, A);
  }
}
// Water on a window: drops of every size that turn the picture's light upside down.
void gdDrops(inout vec3 col, vec2 p, float amount, float px) {
  for (int i = 0; i < 4; i++) {
    float fi = float(i);
    float cell = i == 0 ? 0.04 : i == 1 ? 0.021 : i == 2 ? 0.0125 : 0.0082;
    vec2 g = p / cell + fi * 13.7;
    // (The big ones creep down the glass, a whole number of cells a loop.)
    vec2 id = floor(g);
    vec2 h = hash22(id + fi * 71.0), k = hash22(id * 1.3 + 17.0 + fi * 5.0);
    float many = (i == 0 ? 0.16 : i == 1 ? 0.36 : i == 2 ? 0.6 : 0.72) * amount;
    many *= 0.65 + 0.6 * gdNoise(p * 3.1 + 7.0);
    if (k.x > many) continue;
    float r = cell * (0.13 + 0.2 * k.y * k.y);
    vec2 d = (g - id - 0.28 - 0.44 * h) * cell;
    d.y *= 0.9 - 0.12 * h.x;
    d.x *= 1.0 + 0.1 * sin(h.y * 30.0);
    float l = length(d) / r;
    float in0 = 1.0 - smoothstep(1.0 - max(px / r, 0.12), 1.0 + max(px / r, 0.06), l);
    if (in0 <= 0.0 && l > 1.7) continue;
    float y = d.y / r;
    vec3 c = col * mix(0.62, 1.2, smoothstep(-0.9, 0.9, y));
    c = mix(c, gdC[5], 0.4 * smoothstep(0.25, 0.95, y) * smoothstep(1.02, 0.55, l));
    c *= 1.0 - 0.45 * smoothstep(0.62, 1.0, l) * smoothstep(0.3, -0.6, y);
    c = mix(c, vec3(1.0), 0.85 * (1.0 - smoothstep(0.08, 0.26, length(d / r - vec2(-0.32, -0.42)))));
    col *= 1.0 - 0.14 * (1.0 - in0) * (1.0 - smoothstep(0.9, 1.6, length(d / r - vec2(0.12, 0.22))));
    col = mix(col, c, in0);
  }
}
// The picture is a list of parts, painted back to front (gardenScene makes it, eight texels a part):
// washes of color, glows, stems, petals, hearts, whole blossoms, petals of glass, cut glass, drops.
vec3 gardenView(vec2 p, out float tv) {
  vec4 S0 = u_style[0], S1 = u_style[1], S2 = u_style[2], S4 = u_style[4];
  gdPh = u_style[3].y;
  gdFl = S2.x;
  float px = 1.0 / u_res.y;
  for (int i = 0; i < 8; i++) gdC[i] = linToSrgb(gradAt(curveAt(wrapT(float(i) / 7.0 + u_offset), 2.0)));
  gdC[8] = vec3(1.0);
  gdC[9] = vec3(0.0);
  vec2 pane = p;
  p = (p - vec2((S0.w - 0.5) * min(u_aspect, 1.0), S1.x - 0.5)) / max(S0.y, 0.1);
  float F = max(S0.z, 0.05), T = S1.y;
  gdL = vec2(cos(S4.x), sin(S4.x));
  gdD = vec2(cos(S4.y), sin(S4.y)) * 0.42 * S1.w;
  gdP = S1.z;
  // Light through leaves: patches of it, shifting slowly.
  vec2 sh = 0.07 * gdFl * vec2(sin(gdPh), cos(gdPh));
  gdM = smoothstep(-0.55, 0.6, gdNoise(p * 3.3 + S4.z + sh) + 0.45 * gdNoise(p * 7.7 - S4.z - sh));
  vec3 col = gdC[0];
  for (int i = 0; i < u_gdCount; i++) {
    vec4 A = texelFetch(u_gdTex, ivec2(0, i), 0);
    vec2 q = p - A.yz;
    if (dot(q, q) > A.w * A.w) continue;
    int type = int(A.x + 0.5);
    vec4 B = texelFetch(u_gdTex, ivec2(1, i), 0);
    vec4 C = texelFetch(u_gdTex, ivec2(2, i), 0);
    vec3 c0 = gdK(texelFetch(u_gdTex, ivec2(3, i), 0));
    if (type <= 3) {
      // A wash from one side; a glow that covers; a shine that adds; a wash that follows noise.
      float ca = cos(B.x), sa = sin(B.x);
      vec2 h = vec2(ca * q.x + sa * q.y, -sa * q.x + ca * q.y);
      if (type == 0) col = mix(col, c0, C.z * smoothstep(B.y, B.z, h.x + B.w * h.y * h.y + C.x * sin(h.y * 7.0 + C.w)));
      else if (type == 3) col = mix(col, c0, C.z * smoothstep(B.y, B.z, gdNoise(q * B.w + C.w + sh) + C.x * gdNoise(q * B.w * 2.3 - C.w)));
      else {
        h /= B.yz;
        float a = clamp(C.z * exp(-pow(dot(h, h), B.w)), 0.0, 1.0);
        col = type == 1 ? mix(col, c0, a) : 1.0 - (1.0 - col) * (1.0 - c0 * a * T);
      }
      continue;
    }
    vec4 G = texelFetch(u_gdTex, ivec2(6, i), 0);
    vec3 c1 = gdK(texelFetch(u_gdTex, ivec2(4, i), 0));
    vec4 K = texelFetch(u_gdTex, ivec2(5, i), 0);
    vec3 lit = mix(gdC[int(K.x + 0.5)], gdC[int(K.y + 0.5)], K.z);
    float b = C.x * F, sw = gdFl * sin(gdPh + G.x);
    if (type == 4) {
      gdPetal(col, q - vec2(0.006, 0.002) * sw, B.x + 0.045 * sw, B.y, B.z, B.w, b, c0, c1, lit, C.y * T, C.w, C.z, K.w);
    } else if (type == 5) {
      // A heart: a dome of stamens.
      vec2 h = (rot(-B.x) * (q - vec2(0.006, 0.002) * sw)) / vec2(B.y, B.z);
      float r = length(h), keen = smoothstep(0.016, 0.004, b), bb = b / B.y;
      float m = 0.5 + 0.5 * gdNoise(h * 7.0 + C.w);
      float lam = 0.5 + 0.5 * dot(h, rot(-B.x) * gdL);
      vec3 c = mix(c1, c0, smoothstep(0.1, 0.8, lam)) * (1.0 + keen * (0.7 * m - 0.3));
      c = mix(c, lit, 0.4 * C.y * T * smoothstep(0.55, 1.0, lam));
      c *= mix(1.0, mix(0.35, 1.2, gdM), gdP);
      col = mix(col, c, C.z * (1.0 - smoothstep(1.0 - bb, 1.0 + bb, r + 0.12 * keen * m)));
    } else if (type == 6) {
      gdMum(col, q + A.yz, A.yz, B.y, B.x, B.z, G.y, b, c0, c1, lit, C.y * T, C.w);
    } else if (type == 7) {
      gdVeil(col, q - vec2(0.005, 0.0) * sw, B.x, B.y, B.z, B.w, c0, c1, lit, C.y, G.y, C.w);
    } else if (type == 8) {
      // A stem: a curve in seven straight pieces, lit on one side.
      vec4 H = texelFetch(u_gdTex, ivec2(7, i), 0);
      vec2 c = H.xy, e = H.zw + vec2(0.006, 0.002) * sw, a = vec2(0.0), near = vec2(1.0, 0.0);
      float best = 9.0, at = 0.0;
      for (int k = 1; k <= 7; k++) {
        float t = float(k) / 7.0;
        vec2 n = mix(mix(vec2(0.0), c, t), mix(c, e, t), t), h = n - a;
        float u = clamp(dot(q - a, h) / max(dot(h, h), 1e-7), 0.0, 1.0);
        vec2 o = q - a - h * u;
        float l = length(o);
        if (l < best) { best = l; near = o; at = (float(k) - 1.0 + u) / 7.0; }
        a = n;
      }
      float wd = mix(B.y, B.z, at);
      float side = dot(near, gdL) / max(wd + b, 1e-4);
      vec3 cs = mix(c1, c0, smoothstep(-0.7, 0.8, side)) * mix(1.0, mix(0.3, 1.25, gdM), gdP);
      col = mix(col, cs, C.z * (1.0 - smoothstep(-b, b, best - wd)));
    } else if (type == 9) {
      // A ring of stamens, fine as hairs.
      float r = length(q), an = atan(q.y, q.x), ray = 0.0;
      for (int k = 0; k < 2; k++) {
        float m = k == 0 ? 31.0 : 23.0, o = float(k) * 0.5;
        float id = floor(an / TAU * m + 0.5 + o), h1 = gdHash(id + float(k) * 50.0);
        float da = (an - (id - o) * TAU / m + (h1 - 0.5) * 0.12) * r, len = B.y * (0.6 + 0.4 * h1);
        ray = max(ray, (1.0 - smoothstep(0.0006, 0.0018, abs(da))) * step(r, len) * 0.6);
        ray = max(ray, 1.0 - smoothstep(0.0016, 0.0032, length(vec2(da, r - len))));
      }
      col = mix(col, mix(c0, c1, gdHash(floor(an * 9.0))), ray * C.z);
    } else if (type == 10) {
      // A piece of cut glass: ribs, a sheen, a spectrum on one rim.
      q -= 0.006 * vec2(sw, gdFl * cos(gdPh + G.x * 1.7));
      float an = B.x + 0.05 * sw, ca = cos(an), sa = sin(an);
      q = vec2(ca * q.x + sa * q.y, -sa * q.x + ca * q.y);
      float t = q.x / B.y + 0.5, a = sign(t) * pow(abs(t) + 1e-4, B.w);
      vec2 g = vec2(2.0 * a - 1.0, q.y / B.z);
      float e = length(g) + 1e-4;
      vec2 gr = vec2(g.x * 2.0 * B.w * pow(abs(t) + 1e-4, B.w - 1.0) / B.y, g.y / B.z);
      float d = (e - 1.0) * e / (length(gr) + 1e-4);
      float in0 = 1.0 - smoothstep(-b, b, d);
      if (in0 < 0.002) continue;
      vec2 N = normalize(gr + 1e-6);
      float on = 0.5 + 0.5 * dot(N, vec2(cos(G.y), sin(G.y)));
      float keen = smoothstep(0.012, 0.002, b), z = -d;
      vec2 o = q + vec2(B.y * 0.72, 0.0);
      float fan = atan(o.y, o.x) * 120.0 * G.z + 2.0 * gdNoise(q * 30.0 + C.w);
      float rib = 0.5 + 0.5 * sin(fan), cell = 0.65 + 0.35 * sin(length(o) * 500.0 * G.z + 3.0 * rib);
      float sheen = smoothstep(0.1, 1.0, on) * (0.25 + 0.75 * smoothstep(-B.z * 1.1, 0.0, d));
      float body = (0.1 + 0.75 * sheen * sheen) * C.y * (1.0 - 0.42 * keen * (1.0 - rib * cell));
      col = mix(col, col * 0.72, 0.5 * in0 * (1.0 - on) * C.z);
      col = 1.0 - (1.0 - col) * (1.0 - mix(c1, c0, sheen) * clamp(body * in0 * T, 0.0, 1.0));
      float w0 = B.y * 0.016 + 0.0012, part = smoothstep(0.55, 1.0, on) * keen * (0.5 + 0.5 * gdNoise(N * 1.7 + C.w));
      vec3 spec = gdC[6] * exp(-pow((z - w0) / w0, 2.0)) + exp(-pow((z - 2.6 * w0) / (1.1 * w0), 2.0)) + gdC[7] * exp(-pow((z - 4.4 * w0) / (1.3 * w0), 2.0));
      col = 1.0 - (1.0 - col) * (1.0 - clamp(spec * part * in0 * S1.w, 0.0, 1.0));
      col = 1.0 - (1.0 - col) * (1.0 - c0 * 0.5 * in0 * keen * smoothstep(0.3, 0.9, on) * exp(-abs(z) / 0.0011));
    } else if (type == 11) {
      // An arc of light, as an old lens turns its highlights.
      float l = length(q), da = mod(atan(q.y, q.x) - B.x - 0.03 * sw + PI, TAU) - PI;
      float a = exp(-pow((l - B.y) / B.z, 2.0)) * exp(-pow(da / B.w, 2.0)) * (0.6 + 0.4 * sin(l * 900.0 + 9.0 * da));
      col = 1.0 - (1.0 - col) * (1.0 - c0 * clamp(a * C.z * T, 0.0, 1.0));
    } else if (type == 12) {
      // Grass and stems on a slope, half in the dark. B: lean, density, top, bottom.
      float hill = p.y + B.x * p.x + 0.02 * sin(p.x * 11.0);
      for (int k = 0; k < 3; k++) {
        float fk = float(k);
        float sx = p.x * B.y * (1.0 + 0.35 * fk) + p.y * B.y * (0.3 - 0.25 * fk) + 1.3 * sin(p.y * 13.0 + fk * 2.0) + 0.8 * gdNoise(p * 8.0 + fk * 5.0) + 0.3 * sw * (B.w - hill);
        float id = floor(sx), h = gdHash(id + fk * 60.0);
        float ln = exp(-pow((fract(sx) - 0.5) / (0.09 + 0.1 * h), 2.0));
        float ms = smoothstep(B.z - 0.05, B.z + 0.04, hill - 0.1 * h) * smoothstep(B.w, B.w * 0.3, hill + 0.08 * h);
        col = mix(col, mix(c0, c1, h * h) * (0.3 + 0.9 * h) * mix(1.0, mix(0.2, 1.4, gdM), gdP), ln * ms * C.z * step(0.3, h));
      }
    } else if (type == 13) {
      gdDrops(col, pane, S2.y * C.z, px);
    } else if (type == 14) {
      // A strip of spectrum.
      vec2 h = rot(-B.x) * q;
      float a = (1.0 - smoothstep(B.y * 0.7, B.y, abs(h.x))) * (1.0 - smoothstep(B.z * 0.3, B.z, abs(h.y + B.w * h.x * h.x)));
      vec3 c = mix(mix(gdC[6], c0, smoothstep(-0.7, -0.1, h.x / B.y)), gdC[7], smoothstep(0.0, 0.8, h.x / B.y));
      col = 1.0 - (1.0 - col) * (1.0 - c * a * C.z * S1.w);
    }
  }
  // Dust on the film.
  if (S2.z > 0.0) {
    vec2 g = pane / 0.0085, id = floor(g), h = hash22(id + 3.0), k = hash22(id * 1.3 + 41.0);
    vec2 d = (g - id - 0.15 - 0.7 * h) * 0.0085;
    float r = max(0.0007, px * 0.55);
    if (k.x < 0.3) col = 1.0 - (1.0 - col) * (1.0 - clamp(S2.z * (0.12 + 0.75 * k.y * k.y * k.y) * exp(-dot(d, d) / (r * r)) * (0.75 + 0.25 * sin(gdPh + h.y * TAU)), 0.0, 1.0));
  }
  tv = clamp(dot(col, vec3(0.3, 0.55, 0.15)), 0.0, 1.0);
  return srgbToLin(clamp(col, 0.0, 1.0));
}

// Flower blur: flowers photographed through a soft, moving lens (after the user's reference of
// blurred cosmos and dahlias): layered petals round a warm center, curved stems, soft bokeh, on a
// pale ground. The flowers are drawn soft here; Distort's blur and motion blur (line, zoom or spin)
// smear them like a camera that moved. Colors, by stop: the ground's light and its shade, the
// stems, the petals' pale tips, their deep base, the centers.
// u_style: [0] flowers, size, softness, swirl. [1] drift, petals, stems, tilt. [2] seed, layout
// (0 meadow, 1 bouquet, 2 close), variety, center size. [4] shift x, y, spread, _. [5] how many
// times the flowers turn per loop (whole turns), sway, bokeh, _.
vec3 bloomStop(float k) { return gradAt(curveAt(wrapT(k / 5.0 + u_offset), 2.0)); }
float bh(float n) { return fract(sin(n * 127.1 + u_style[2].x * 311.7) * 43758.5453); }

vec3 bloomsView(vec2 p, out float tv) {
  vec4 S0 = u_style[0];
  vec4 S1 = u_style[1];
  vec4 S2 = u_style[2];
  vec4 S4 = u_style[4];
  vec4 S5 = u_style[5];
  float ph = u_style[3].y;
  int arr = int(S2.y + 0.5);
  p.y = -p.y;
  vec3 cBg = bloomStop(0.0), cShade = bloomStop(1.0), cStem = bloomStop(2.0);
  vec3 cTip = bloomStop(3.0), cBase = bloomStop(4.0), cHeart = bloomStop(5.0);
  // The ground: light from the top, a soft shade toward the bottom, in drifting clouds.
  vec2 o = 0.15 * S1.x * vec2(cos(ph), sin(ph));
  float g = styleFbm(p * 1.6 + o + vec2(3.1, 7.7), 0.0, 3);
  vec3 col = mix(cBg, cShade, sat(0.5 - p.y * 0.9 + 0.45 * g));
  // Bokeh: soft discs of the petals' colors, out of focus behind.
  if (S5.z > 0.0) {
    for (int i = 0; i < 6; i++) {
      float fi = float(i) + 40.0;
      vec2 c = vec2((bh(fi) - 0.5) * u_aspect * 1.1, bh(fi + 0.3) - 0.5) + 0.03 * S1.x * vec2(sin(ph + fi), cos(ph + fi * 1.3));
      float r = 0.05 + 0.12 * bh(fi + 0.7);
      float d = smoothstep(r, r * 0.35, length(p - c));
      col = mix(col, mix(cTip, cBase, bh(fi + 0.9)), d * 0.35 * S5.z);
    }
  }
  int n = int(clamp(S0.x, 1.0, 9.0) + 0.5);
  float hit = 0.0;
  for (int i = 0; i < 9; i++) {
    if (i >= n) break;
    float fi = float(i);
    float h1 = bh(fi + 1.0), h2 = bh(fi + 2.0), h3 = bh(fi + 3.0), h4 = bh(fi + 4.0);
    // Where it is: scattered across, gathered in a bouquet, or one or two close to the lens. The
    // later ones are bigger and in front.
    float k = (fi + 0.5) / float(n);
    vec2 c;
    float R;
    if (arr == 1) {
      float a = (k - 0.5) * 2.4 + (h1 - 0.5) * 0.5;
      c = vec2(sin(a) * 0.32 * u_aspect * S4.z, 0.05 + 0.24 * cos(a * 0.9) * (0.6 + 0.4 * h2));
      R = mix(0.13, 0.22, h3);
    } else if (arr == 2) {
      c = vec2((h1 - 0.5) * u_aspect * 0.9 * S4.z, (h2 - 0.5) * 0.8);
      R = mix(0.26, 0.46, k);
    } else {
      c = vec2((h1 - 0.5) * u_aspect * 1.05 * S4.z, (h2 - 0.5) * 0.95);
      R = mix(0.1, 0.24, k * 0.6 + h3 * 0.4);
    }
    R *= S0.y;
    c += S4.xy + S5.y * 0.03 * vec2(sin(ph + fi * 2.1), 0.5 * cos(ph + fi * 1.7));
    // Stem: a soft curve down from the head, out of the frame.
    if (S1.z > 0.0 && p.y < c.y) {
      float dy = c.y - p.y;
      float bend = (h4 - 0.5) * 0.6;
      float sx = c.x + bend * dy * dy + 0.02 * S5.y * sin(ph + fi) * dy;
      float w = R * 0.05 + 0.003;
      float sd = abs(p.x - sx) - w;
      float st = smoothstep(R * (0.03 + 0.12 * S0.z), 0.0, sd) * S1.z;
      col = mix(col, cStem * (0.75 + 0.3 * (p.x - sx) / max(w, 1e-3)), sat(st) * 0.9);
    }
    // The head, seen at a slant: petals, each its own long oval from the heart, turned a little
    // differently and a little longer or shorter, lit along its middle and deeper at its base;
    // a second, shorter ring turned half a petal fills the gaps.
    vec2 d = p - c;
    float tilt = mix(1.0, 0.55, S1.w * h2);
    float ta = (h1 - 0.5) * 2.0;
    d = mat2(cos(ta), -sin(ta), sin(ta), cos(ta)) * d;
    d.y /= tilt;
    float r = length(d);
    if (r > R * 1.5) continue;
    float spin = (h3 < 0.5 ? -1.0 : 1.0) * S5.x * ph + h4 * 6.2832;
    // Swirl curls the petals round, as if the flower turned while the shutter was open.
    float th = atan(d.y, d.x) - spin + S0.w * 1.4 * r / R;
    float np = max(3.0, floor(S1.y + h2 * 4.0));
    float soft = R * (0.04 + 0.22 * S0.z);
    // Each flower its own mix: pale ones nearly the tips' color, deep ones nearly the base's.
    float v = mix(0.0, 1.0, h4) * S2.z + (1.0 - S2.z) * 0.4;
    vec3 tipC = mix(cTip, cBase, v * 0.75);
    float cov = 0.0;
    vec3 fc = vec3(0.0);
    for (int ring = 0; ring < 2; ring++) {
      float fr = float(ring);
      float step_ = 6.2832 / np;
      float th2 = th + fr * step_ * 0.5;
      float jc = floor(th2 / step_ + 0.5);
      for (int q = -1; q <= 1; q++) {
        float jj = jc + float(q);
        float hj = bh(jj * 7.3 + fi * 13.1 + fr * 3.7);
        float ang = jj * step_ + (hj - 0.5) * step_ * 0.35;
        float L = R * (fr > 0.5 ? 0.7 : 1.0) * (0.85 + 0.3 * hj);
        float W = R * (0.2 + 0.08 * hj) * mix(1.0, 1.25, S0.w) * (6.2832 / np) / 0.6;
        vec2 e = vec2(cos(ang), sin(ang));
        vec2 dd = vec2(cos(th), sin(th)) * r;
        float u = dot(dd, e), w = dot(dd, vec2(-e.y, e.x));
        // A petal: narrow at the heart, widest two thirds out, rounded at the tip.
        float x = u / L;
        float wid = W * sqrt(max(0.0, x * (1.15 - x))) * 1.6;
        float inside = smoothstep(soft, -soft, max(abs(w) - wid, max(-u, u - L)));
        if (inside <= 0.0) continue;
        float across = 1.0 - sat(abs(w) / max(wid, 1e-4));
        vec3 pc = mix(mix(cBase, tipC, 0.15), tipC, smoothstep(0.1, 0.85, x)) * (0.68 + 0.38 * across) * (fr > 0.5 ? 1.05 : 0.92);
        fc = mix(fc, pc, inside * (1.0 - cov * 0.35));
        cov = max(cov, inside);
      }
    }
    col = mix(col, fc / max(cov, 1e-3), cov * 0.94);
    // The heart: a warm center with a soft glow.
    float hr = R * 0.17 * S2.w;
    float heart = smoothstep(hr + soft, hr * 0.2, r);
    col = mix(col, cHeart * (0.85 + 0.25 * smoothstep(hr, 0.0, r)), heart * 0.95);
    col += cHeart * 0.18 * exp(-r / (R * 0.3)) * cov;
    hit = max(hit, cov);
  }
  tv = hit;
  return col;
}
// Folds: smooth sheets curving over one another, like soft fabric or a bent sheet of light. Each
// has a crisp front edge where the light catches it, fading into deep shade away from the edge (and,
// for the narrower ones, softly into the background behind), with a soft shadow cast on what lies
// beneath and a thin bright filament running alongside the front one. Colors run from the darkest shade
// (first) to the brightest light (last). Each sheet sways a little in a loop.
// [0] sheets, bend, wave, speed (cycles). [1] angle (radians), light width, filaments, shadow.
// [2] light, depth, spacing, offset.
float foldsT(vec2 p) {
  vec4 S0 = u_style[0];
  vec4 S1 = u_style[1];
  vec4 S2 = u_style[2];
  float lt = u_style[3].x;
  float cyc = S0.w;
  float z = max(u_zoom, 0.05);
  vec2 sd = u_seed * vec2(0.013, 0.029);
  int n = int(clamp(S0.x + 0.5, 1.0, 4.0));
  float w = 0.06 + 0.5 * S1.y;
  float px = 1.0 / u_res.y;
  // The background: dark, with a faint glow across it.
  vec2 qb = mat2(cos(S1.x), -sin(S1.x), sin(S1.x), cos(S1.x)) * p / z;
  float b = 0.04 + 0.1 * smoothstep(-1.0, 1.0, qb.x + 0.5 * qb.y);
  float floorL = 0.06 + 0.3 * (1.0 - S2.y);
  for (int k = 0; k < 4; k++) {
    if (k >= n) break;
    float fk = float(k);
    vec2 hk = hash22(vec2(fk * 7.1 + 1.3, fk * 3.7) + sd * 100.0);
    vec2 hk2 = hash22(vec2(fk * 2.9 + 5.7, fk * 8.3) + sd * 100.0);
    float sway = cyc > 0.0 ? sin(TAU * (lt * cyc + hk.x)) : 0.0;
    float a = S1.x + (hk.y - 0.5) * 0.8 + 0.05 * sway;
    vec2 q = mat2(cos(a), -sin(a), sin(a), cos(a)) * p / z;
    float u = q.x;
    float bend = S0.y * (0.8 + 1.6 * hk.x) * (hk2.x < 0.5 ? 1.0 : -1.0);
    float ph = hk.y * 6.28 + 0.7 * sway;
    float off = S2.w + (fk - 0.5 * float(n - 1)) * (0.12 + 0.5 * S2.z) + 0.025 * sway;
    float ve = off + bend * u * u + S0.z * 0.2 * sin(u * 2.2 + ph);
    float slope = 2.0 * bend * u + S0.z * 0.2 * 2.2 * cos(u * 2.2 + ph);
    float sdist = (q.y - ve) / sqrt(1.0 + slope * slope);
    float fw = max(fwidth(sdist), 1e-5);
    float inside = smoothstep(-fw, fw, sdist);
    float sv = max(sdist, 0.0);
    // Light on the edge fading into shade; the narrower sheets fade out behind into what is beneath.
    float peak = mix(0.55, 1.0, S2.x) * (0.75 + 0.25 * hk2.y);
    float lw = w * (0.8 + 1.0 * hk.x);
    float thick = hk2.y < 0.55 ? lw * (2.5 + 3.0 * hk.y) : 9.0;
    // Most sheets catch the light on their edge; some broad ones turn dark at the edge and catch it
    // further in, where they face the light.
    bool farLit = thick > 1.0 && hk.x > 0.62;
    float prof = farLit ? smoothstep(lw * 0.3, lw * 3.0, sv) * exp(-max(sv - lw * 3.0, 0.0) / (lw * 4.0)) : exp(-sv / lw) * smoothstep(0.0, lw * 0.08, sv + lw * 0.04);
    float lit = floorL + (peak - floorL) * prof + 0.08 * clamp(u * 0.5, -1.0, 1.0);
    float alpha = inside * (1.0 - smoothstep(thick * 0.4, thick, sv));
    // The sheet's soft shadow on what lies beneath, just outside its edge.
    float sh = S1.w * exp(min(sdist, 0.0) / (w * 0.5)) * (1.0 - inside);
    b *= 1.0 - 0.8 * sh;
    b = mix(b, clamp(lit, 0.0, 1.0), alpha);
    // A thin bright filament alongside the front sheet's edge.
    if (S1.z > 0.0 && k == n - 1) {
      float gap = (0.03 + 0.09 * hk.y) / z;
      float fd = abs(sdist + gap);
      float fil = exp(-fd / max(1.3 * px, 0.0005)) + 0.25 * exp(-fd / (0.01 + 0.02 * hk.x));
      fil *= smoothstep(-1.4, -0.4, u * sign(bend + 1e-4)) * S1.z;
      b = mix(b, max(b, peak), sat(fil));
    }
  }
  return clamp(b, 0.0, 1.0);
}

// Relief: a dark surface sculpted into raised bands or carved channels (a serpentine, interlocking
// arcs, ribbons, rings, a halo over a horizon) or liquid metal, lit by two grazing lights: a cool
// one from one side and a warm one from the other, so only the curved edges catch the light, with
// glossy highlights. Colors: the surface, its body, the warm light, the cool light, the highlight.
// [0] layout, scale, depth, speed (cycles). [1] light angle (radians), light height, gloss, falloff.
// [2] width, roundness, warm light, sweep. [4] angle (radians), swing, flow, carved (0/1). [5] glow.
vec3 reliefCol(float t) {
  return gradAt(curveAt(wrapT(t + u_offset), 2.0));
}
// The band profile: x runs 0 at the edge to 1 at full height. Crisp rises steeply from the edge, like
// a tube; soft rises from the surface in a smooth curve, like a pillow pressed into it.
// The edge is eased in over a pixel or two (ease), so the light along it is smooth, not speckled.
float reliefProf(float inside, float b, float soft, float ease) {
  float ins = inside >= ease ? inside : (inside > -ease ? (inside + ease) * (inside + ease) / (4.0 * ease) : 0.0);
  float x = sat(ins / b);
  float y = 1.0 - x;
  return mix(1.0 - y * y * y, x * x * (3.0 - 2.0 * x), soft);
}
// Height (in canvas units), the distance outside the nearest band (for the glow) and how far up
// the band a point is (0-1).
vec3 reliefH(vec2 q, int lay, float s, float w, float rb, float D, float wob, float alpha, float flow, float ext, float ease) {
  if (lay == 3) {
    // Liquid metal: domain-warped noise. Over the loop its warp drifts round a small circle, so the
    // metal flows slowly and comes back to where it started.
    // Stretched along x, so the metal flows in long streams.
    vec2 k = q / (s * 3.0) * vec2(0.6, 1.0);
    vec2 orb = (0.05 + 0.25 * flow) * vec2(cos(alpha), sin(alpha));
    vec2 wq = vec2(styleFbm(k * 0.6 + 1.7 + orb, 0.0, 2), styleFbm(k * 0.6 + 9.2 - orb.yx, 0.0, 2));
    float n = styleFbm(k + wq * (0.4 + 1.6 * w / s), 0.0, 3);
    return vec3(D * s * 3.0 * 0.5 * n, 1.0, sat(0.5 + 0.8 * n));
  }
  float d;
  float inside;
  if (lay == 0) {
    // A serpentine: straight runs joined by half turns, alternating sides, rows on and on. The runs
    // stop short of the edges of the picture, so the turns show.
    float L = max(ext - 0.5 * s - w - 0.06, 0.3 * s);
    float y = q.y + flow * s * 0.5 * wob;
    if (abs(q.x) <= L) {
      d = abs(y - s * floor(y / s + 0.5));
    } else {
      float off = q.x > 0.0 ? 0.5 : 1.5;
      float yc = y - off * s;
      yc -= 2.0 * s * floor(yc / (2.0 * s) + 0.5);
      d = abs(length(vec2(abs(q.x) - L, yc)) - 0.5 * s);
    }
    inside = w - d;
  } else if (lay == 1) {
    // Interlocking arcs: quarter circles in each square, turned at random.
    vec2 u = q / s;
    vec2 id = floor(u);
    vec2 f = fract(u) - 0.5;
    if (hash22(id + u_seed * 0.37).x < 0.5) f.x = -f.x;
    d = min(abs(length(f - 0.5) - 0.5), abs(length(f + 0.5) - 0.5)) * s;
    inside = w - d;
  } else {
    // Ribbons: parallel waves.
    float k = 2.2 / s;
    float ph = 1.5 * flow * wob;
    float off = 0.45 * s * sin(q.x * k * 0.5 + ph) + 0.18 * s * sin(q.x * k * 1.3 - 0.6 * ph + 1.3);
    float slope = 0.45 * s * 0.5 * k * cos(q.x * k * 0.5 + ph) + 0.18 * s * 1.3 * k * cos(q.x * k * 1.3 - 0.6 * ph + 1.3);
    float y = q.y - off;
    d = abs(y - s * floor(y / s + 0.5)) / sqrt(1.0 + slope * slope);
    inside = w - d;
  }
  float pr = reliefProf(inside, rb, sat(rb / max(w, 1e-4)), ease);
  return vec3(D * min(w, 0.5 * s) * pr, -inside, sat(inside / rb));
}
// ---- Relief drawn in lines of light: wells, steps and crest. u is in units of the shorter side,
// y up; hW, hH are half the picture's width and height in those units.
float reliefBox(vec2 p, vec2 b, float r) {
  vec2 q = abs(p) - b + r;
  return length(max(q, 0.0)) + min(max(q.x, q.y), 0.0) - r;
}
float reliefSeg(vec2 p, vec2 a, vec2 b) {
  vec2 pa = p - a;
  vec2 ba = b - a;
  return length(pa - ba * sat(dot(pa, ba) / dot(ba, ba)));
}
// A quarter arc: centre c, radius R, the quarter facing (qx, qy) (each 1 or -1).
float reliefArc(vec2 p, vec2 c, float R, vec2 qd) {
  vec2 v = p - c;
  if (v.x * qd.x >= 0.0 && v.y * qd.y >= 0.0) return abs(length(v) - R);
  return min(length(v - vec2(qd.x * R, 0.0)), length(v - vec2(0.0, qd.y * R)));
}
// Slabs: curves in units of the picture's width, y down from the top of a row. A hook comes down
// from the top through a big quarter turn, drops, turns back under itself in a small notch and runs
// left to a big quarter turn down the left edge; two hooks turned half round about the notch
// interlock in an S.
float reliefHook(vec2 p) {
  float d = reliefSeg(p, vec2(-2.0, 0.0), vec2(-0.12, 0.0));
  d = min(d, reliefArc(p, vec2(-0.12, 0.24), 0.24, vec2(1.0, -1.0)));
  d = min(d, reliefSeg(p, vec2(0.12, 0.24), vec2(0.12, 0.29)));
  d = min(d, reliefArc(p, vec2(0.10, 0.29), 0.02, vec2(1.0, 1.0)));
  d = min(d, reliefSeg(p, vec2(0.10, 0.31), vec2(-0.25, 0.31)));
  d = min(d, reliefArc(p, vec2(-0.25, 0.56), 0.25, vec2(-1.0, -1.0)));
  return min(d, reliefSeg(p, vec2(-0.5, 0.56), vec2(-0.5, 0.69)));
}
// Rows: an interlocking pair (0.69 tall) or a plain slab's top edge running across with its corners
// turning down at the sides (0.39 tall), in a repeating order, every other pair mirrored.
float reliefInterlock(vec2 p, float seed) {
  float d = 1e5;
  float y = 0.0;
  for (int i = 0; i < 14; i++) {
    int j = int(mod(float(i) + seed, 3.0));
    bool pair = j == 0;
    float h = pair ? 0.69 : 0.39;
    if (p.y > y - 0.45 && p.y < y + h + 0.45) {
      vec2 q = p - vec2(0.0, y);
      if (pair) {
        float mir = mod(floor((float(i) + seed) / 3.0), 2.0) < 0.5 ? 1.0 : -1.0;
        q.x *= mir;
        d = min(d, min(reliefHook(q), reliefHook(vec2(-q.x, 0.645 - q.y))));
      } else {
        d = min(d, reliefArc(q, vec2(-0.33, 0.17), 0.17, vec2(-1.0, -1.0)));
        d = min(d, reliefSeg(q, vec2(-0.33, 0.0), vec2(0.33, 0.0)));
        d = min(d, reliefArc(q, vec2(0.33, 0.17), 0.17, vec2(1.0, -1.0)));
        d = min(d, min(reliefSeg(q, vec2(-0.5, 0.17), vec2(-0.5, h)), reliefSeg(q, vec2(0.5, 0.17), vec2(0.5, h))));
      }
    }
    y += h;
    if (y > p.y + 0.6) break;
  }
  return d;
}
// Steps: terraces, each edge running across and stepping down partway through two quarter turns,
// the steps taking turns left and right.
float reliefSteps(vec2 p, float seed) {
  float d = 1e5;
  float h = 0.36;
  float H = 0.2;
  float R = 0.08;
  float i0 = floor(p.y / h);
  for (int k = -2; k <= 1; k++) {
    float i = i0 + float(k);
    float y = i * h;
    vec2 hk = hash22(vec2(i * 3.1 + seed, 1.7));
    float side = mod(i, 2.0) < 0.5 ? 1.0 : -1.0;
    float xc = -0.05 + 0.3 * (hk.x - 0.5);
    vec2 q = vec2(p.x * side, p.y - y);
    d = min(d, reliefSeg(q, vec2(-2.0, 0.0), vec2(xc - R, 0.0)));
    d = min(d, reliefArc(q, vec2(xc - R, R), R, vec2(1.0, -1.0)));
    d = min(d, reliefSeg(q, vec2(xc, R), vec2(xc, H - R)));
    d = min(d, reliefArc(q, vec2(xc + R, H - R), R, vec2(-1.0, 1.0)));
    d = min(d, reliefSeg(q, vec2(xc + R, H), vec2(2.0, H)));
  }
  return d;
}
// Arches: tall arched panels in two columns, the columns half a panel apart, like a colonnade.
float reliefArches(vec2 p, float seed) {
  float d = 1e5;
  float h = 0.62;
  float w = 0.24;
  for (int c = 0; c < 2; c++) {
    float xc = c == 0 ? -0.25 : 0.25;
    float off = c == 0 ? 0.0 : 0.5 * h + 0.1 * fract(seed * 0.37);
    float i0 = floor((p.y - off) / h);
    for (int k = -1; k <= 1; k++) {
      float y = (i0 + float(k)) * h + off;
      vec2 q = p - vec2(xc, y + w);
      // A half circle on top, straight sides down to the next arch.
      float da = q.y < 0.0 ? abs(length(q) - w) : abs(abs(q.x) - w) + max(q.y - (h - w - 0.02), 0.0);
      d = min(d, da);
    }
  }
  return d;
}
// Capsules: long pills in staggered rows, like a wall of rounded bricks.
float reliefCapsules(vec2 p, float seed) {
  float d = 1e5;
  float h = 0.27;
  float r = 0.115;
  float i0 = floor(p.y / h);
  for (int k = -1; k <= 1; k++) {
    float i = i0 + float(k);
    float y = (i + 0.5) * h;
    vec2 hk = hash22(vec2(i * 1.7 + seed, 4.3));
    // Two pills per row with the gap between them moving from row to row.
    float g = -0.3 + 0.6 * hk.x;
    float a0 = -1.2;
    float a1 = g - 0.02;
    float b0 = g + 0.02;
    float b1 = 1.2;
    d = min(d, abs(reliefSeg(p, vec2(a0 + r, y), vec2(a1 - r, y)) - r));
    d = min(d, abs(reliefSeg(p, vec2(b0 + r, y), vec2(b1 - r, y)) - r));
  }
  return d;
}
float reliefSlabs(vec2 p, float seed, int kind) {
  if (kind == 1) return reliefSteps(p, seed);
  if (kind == 2) return reliefArches(p, seed);
  if (kind == 3) return reliefCapsules(p, seed);
  return reliefInterlock(p, seed);
}
float reliefChannels(vec2 u, float y0, int nr, float xL, float xR, float cs, float side) {
  float d = 1e5;
  for (int k = 0; k < 4; k++) {
    if (k >= nr) break;
    float yk = y0 - float(k) * cs;
    d = min(d, reliefSeg(u, vec2(xL, yk), vec2(xR, yk)));
    if (k < nr - 1) {
      // The turn: a half circle on alternate sides.
      float sd = mod(float(k), 2.0) < 0.5 ? side : -side;
      vec2 c = vec2(sd > 0.0 ? xR : xL, yk - 0.5 * cs);
      vec2 v = u - c;
      d = min(d, v.x * sd >= 0.0 ? abs(length(v) - 0.5 * cs) : 1e5);
    }
  }
  return d;
}
float reliefPockets(vec2 u, float hW, float hH, float sc, float seed, float fh, bool full, out vec4 fl) {
  fl = vec4(0.0);
  float m = 0.045;
  float wt = 0.065 * sc;
  float cw = 0.024 * sc;
  float cs = 2.0 * cw + wt;
  float x0 = -hW + m;
  float x1 = hW - m;
  float bot = -hH + m;
  float y = hH - m;
  float d = 1e5;
  for (int i = 0; i < 12; i++) {
    if (y <= bot + 0.06) break;
    vec2 h = hash22(vec2(float(i) * 4.13 + seed, seed * 0.71 + 1.3));
    vec2 h2 = hash22(vec2(float(i) * 2.71 + seed * 1.7, 5.9));
    bool chan = i == 0 ? h.x < 0.65 : h.x < 0.12;
    if (chan) {
      int nr = 2;
      float side = h2.x < 0.5 ? 1.0 : -1.0;
      float xL = x0 + cw + 0.5 * cs;
      float xR = x1 - cw - 0.5 * cs;
      d = min(d, reliefChannels(u, y - cw, nr, xL, xR, cs, side) - cw);
      y -= float(nr) * cs - wt + wt;
    } else {
      float hgt = mix(0.36, 0.56, h.y) * sc;
      float yb = y - hgt;
      if (yb - bot < 0.22 * sc) yb = bot;
      // Uneven widths: some wells stop short of one side.
      float jl = h2.x < 0.18 ? 0.09 * sc : 0.0;
      float jr = h2.y < 0.18 ? 0.09 * sc : 0.0;
      vec2 c = vec2(0.5 * (x0 + jl + x1 - jr), 0.5 * (y + yb));
      vec2 b = vec2(0.5 * (x1 - jr - x0 - jl), 0.5 * (y - yb));
      float r = min(0.08 * sc, b.y);
      float dw = reliefBox(u - c, b, r);
      d = min(d, dw);
      if (full && u.y <= y + 0.02 && u.y >= yb - 0.02) {
        // The well has two levels: the upper pocket ends in a rounded edge that catches the light
        // (the floor line, rising into the sides at its corners), and the lower floor under it holds
        // a warm glow; over the edge a cool haze gathers.
        float yF = yb + fh * (y - yb);
        vec2 cU = vec2(c.x, 0.5 * (y + yF));
        vec2 bU = vec2(b.x, 0.5 * (y - yF));
        float sdU = reliefBox(u - cU, bU, min(1.4 * r, bU.y));
        float mI = smoothstep(0.0, 0.01, -dw);
        float lower = smoothstep(cU.y, cU.y - 0.6 * bU.y, u.y);
        fl.x = mI * lower * exp(-(sdU * sdU) / (0.0038 * 0.0038));
        fl.y = mI * lower * exp(-abs(sdU) / 0.01);
        fl.z = sdU > 0.0 ? mI * smoothstep(0.0, 0.008, sdU) * exp(-sdU / max(0.28 * (yF - yb), 0.02)) : 0.0;
        fl.w = sdU < 0.0 ? mI * exp(-(u.y - yF) / max(0.16 * (y - yF), 0.015)) * smoothstep(0.0, 0.01, -sdU) : 0.0;
      }
      y = yb - wt;
    }
  }
  return d;
}
vec3 reliefView(vec2 p, out float tv) {
  vec4 S0 = u_style[0];
  vec4 S1 = u_style[1];
  vec4 S2 = u_style[2];
  vec4 S4 = u_style[4];
  float lt = u_style[3].x;
  float cyc = S0.w;
  float wob = cyc > 0.0 ? sin(TAU * lt * cyc) : 0.0;
  float alpha = u_style[3].y * cyc;
  int lay = int(S0.x + 0.5);
  float z = max(u_zoom, 0.05);
  float px = 1.0 / u_res.y;
  // Spacing of the pattern (canvas units), band half-width and the rounded part of its edge.
  float s = mix(0.08, 0.55, sat(S0.y)) * z;
  float w = s * mix(0.06, 0.48, sat(S2.x));
  float rb = max(w * mix(0.06, 1.0, sat(S2.y)), 2.5 * px);
  float D = S0.z * 2.0;
  float carve = S4.w > 0.5 ? -1.0 : 1.0;
  // y up, so a light at 90° comes from the top.
  p = vec2(p.x, -p.y);
  vec2 ctr = vec2(u_center.x, -u_center.y);
  // Shapes are sized by the shorter side of the picture, so they frame the same on a phone.
  float m = min(u_aspect, 1.0);
  mat2 rp = mat2(cos(S4.x), sin(S4.x), -sin(S4.x), cos(S4.x));
  vec2 q = rp * (p - ctr) / m + u_seed * (lay == 1 || lay == 3 ? 0.013 : 0.0);
  float e = px / m;
  rb = max(rb, 2.5 * e);
  vec3 C0 = reliefCol(0.0);
  vec3 C1 = reliefCol(0.25);
  vec3 C2 = reliefCol(0.5);
  vec3 C3 = reliefCol(0.75);
  vec3 C4 = reliefCol(1.0);
  float gl = u_style[5].x;
  if (lay >= 4) {
    // Lines of light: wells, steps or a crest, on a dark surface lit softly from the light's side.
    float hW = 0.5 * u_aspect / m;
    float hH = 0.5 / m;
    vec2 u = q;
    float a = S1.x + S4.y * 0.7 * wob;
    vec2 ld = vec2(cos(a), sin(a));
    float lw = max(mix(0.0045, 0.0016, sat(S1.z)), 0.9 * e);
    float sd = dot(u_seed, vec2(0.37, 1.13));
    vec3 col = C0 + C1 * 0.3 * pow(smoothstep(-1.2, 1.0, dot(u, ld) / length(vec2(hW, hH))), 2.0) * (0.3 + S1.w);
    if (lay == 4) {
      // Wells: soft rims of light round pockets in a black surface, a cool haze in each pocket,
      // and in the deep wells a floor line with a warm glow under it.
      float sc = mix(0.7, 1.3, sat(S0.y)) * z;
      float fh = mix(0.25, 0.75, sat(S1.y));
      vec4 fl;
      vec4 nf;
      float d0 = reliefPockets(u, hW, hH, sc, sd, fh, true, fl);
      float dx = reliefPockets(u + vec2(e, 0.0), hW, hH, sc, sd, fh, false, nf);
      float dy = reliefPockets(u + vec2(0.0, e), hW, hH, sc, sd, fh, false, nf);
      vec2 gn = vec2(dx - d0, dy - d0);
      vec2 nE = gn / max(length(gn), 1e-6);
      float facing = 0.5 + 0.5 * dot(-nE, ld);
      // A glint drifting round the picture over the loop.
      vec2 P = vec2(0.6 * hW * cos(alpha), 0.6 * hH * sin(alpha));
      float spot = cyc > 0.0 ? S4.y * exp(-dot(u - P, u - P) / 0.08) : 0.0;
      float bright = (0.55 + 0.45 * facing) * (1.0 + 1.2 * spot);
      float lwr = mix(0.0075, 0.003, sat(S1.z));
      lwr = max(lwr, 1.2 * e);
      float core = exp(-(d0 * d0) / (lwr * lwr));
      float halo = exp(-abs(d0) / 0.009);
      col = C0;
      if (d0 < 0.0) {
        // Inside a pocket: near black, a little lighter away from the rim.
        col += C1 * 0.03 * smoothstep(0.0, 0.1, -d0);
      } else {
        // The surface: black, its rounded lip catching a little light by the rim.
        col += C1 * 0.4 * exp(-d0 / 0.011) * (0.4 + 0.6 * facing);
      }
      col += mix(C3, C4, 0.4) * core * bright * 0.75 + C3 * halo * bright * (0.03 + 0.16 * gl);
      float breathe = 1.0 + 0.15 * S4.z * wob;
      float fd = 0.4 + 1.2 * sat(S0.z);
      col += (mix(C3, C4, 0.6) * fl.x + C3 * fl.y * 0.3) * fd * breathe;
      col += C2 * fl.z * S2.z * 1.9 * breathe + mix(C1, C3, 0.5) * fl.w * 0.55 * fd;
    } else if (lay == 5) {
      // Slabs: hairlines of light along the slabs' curved edges, brightest toward the middle of the
      // picture and where they face the light, with a soft sheen beside them.
      float W = 2.0 * hW * mix(0.8, 1.3, sat(S0.y)) * z;
      vec2 pw = vec2(u.x, hH - u.y) / W;
      float sdS = floor(mod(dot(u_seed, vec2(0.37, 1.13)), 3.0));
      int kind = int(u_style[5].y + 0.5);
      float f0 = reliefSlabs(pw, sdS, kind);
      float ew = e / W;
      vec2 gE = vec2(reliefSlabs(pw + vec2(ew, 0.0), sdS, kind) - f0, -(reliefSlabs(pw + vec2(0.0, ew), sdS, kind) - f0));
      vec2 nE = gE / max(length(gE), 1e-6);
      float facing = abs(dot(nE, ld));
      float mid = exp(-pow(pw.x / mix(0.2, 0.55, sat(S1.w)), 2.0));
      float fW = f0 * W;
      float core = exp(-(fW * fW) / (lw * lw));
      float contrast = 0.3 + 1.2 * sat(S0.z);
      float bright = (0.08 + 0.92 * facing * facing) * (0.12 + 0.88 * mid);
      col += C1 * contrast * (0.03 + 0.25 * exp(-fW / 0.09) * bright);
      col += mix(C3, C4, 0.25) * core * bright * 0.8 + C3 * exp(-fW / 0.01) * bright * (0.04 + 0.28 * gl);
    } else {
      // Crest: the rounded crest of a dark wave, a hot line of light along it with warm light under it
      // and a cool fringe and glow over it, brightest where the light falls.
      float A = mix(0.04, 0.16, sat(S0.y)) * z;
      float y0 = mix(-0.6, 0.4, sat(S0.z)) * hH;
      float ph = S4.z * 0.8 * wob + fract(sd * 0.01) * 6.28;
      float c = y0 + A * (0.7 * sin(2.6 * u.x + ph) + 0.3 * sin(5.3 * u.x + 1.7 - 0.6 * ph));
      float cp = A * (0.7 * 2.6 * cos(2.6 * u.x + ph) + 0.3 * 5.3 * cos(5.3 * u.x + 1.7 - 0.6 * ph));
      float d = (u.y - c) / sqrt(1.0 + cp * cp);
      float xh = 0.55 * hW * cos(S1.x) + S4.y * 0.45 * hW * wob;
      float heat = exp(-pow((u.x - xh) / (0.45 * hW + 0.12), 2.0));
      float lwc = max(mix(0.004, 0.018, sat(S2.x)) * (0.5 + 1.0 * heat), e);
      float core = exp(-(d * d) / (lwc * lwc));
      float bloom = exp(-max(d, 0.0) / (0.02 + 0.04 * gl)) * (0.08 + 0.92 * heat);
      float fringe = exp(-pow((d - 1.4 * lwc) / (1.3 * lwc), 2.0));
      col = C0 + C1 * 0.14 * smoothstep(-0.2, 1.0, (u.y - c) / (hH + 0.3)) * smoothstep(1.0, -0.6, u.x / hW);
      col += mix(C3, C4, heat * 0.7) * bloom * (0.2 + 0.4 * gl);
      col += C3 * fringe * 0.8 * (0.5 + 0.5 * heat);
      col += mix(mix(C3, C4, 0.7), C4, heat) * core * (0.7 + 1.3 * heat);
      if (d < 0.0) {
        // The wave's body: black, its rounded top catching the light just under the crest, warm
        // where the light is hottest.
        col = mix(col, C0, smoothstep(0.0, -1.5 * lwc, d));
        col += C2 * S2.z * 1.8 * heat * heat * exp(d / (0.008 + 0.02 * S2.z));
        col += mix(C3, C4, 0.3) * 0.25 * exp(d / 0.025) * (0.2 + 0.8 * heat);
        col += C1 * 0.9 * exp(d / 0.14) * (0.35 + 0.65 * heat);
      }
    }
    col = mix(col, 1.0 - 0.25 * exp(-(col - 0.75) / 0.25), step(0.75, col));
    tv = sat(dot(col, vec3(0.2126, 0.7152, 0.0722)));
    return max(col, 0.0);
  }
  // How far the picture reaches along the shapes' own x axis.
  float span = 0.5 * (u_aspect * abs(cos(S4.x)) + abs(sin(S4.x))) / m;
  vec3 h0 = reliefH(q, lay, s, w, rb, D, wob, alpha, S4.z, span, 1.6 * e);
  vec3 hx = reliefH(q + rp * vec2(e, 0.0), lay, s, w, rb, D, wob, alpha, S4.z, span, 1.6 * e);
  vec3 hy = reliefH(q + rp * vec2(0.0, e), lay, s, w, rb, D, wob, alpha, S4.z, span, 1.6 * e);
  // The gradient in canvas axes (q is turned, so turn it back).
  vec2 gq = vec2(hx.x - h0.x, hy.x - h0.x) / e * carve;
  vec2 g = gq * rp;
  // The very edge of a crisp band is near vertical; capping the slope keeps single pixels from sparkling.
  g /= max(1.0, length(g) / 8.0);
  vec3 n = normalize(vec3(-g, 1.0));
  vec2 gd = vec2(hx.y - h0.y, hy.y - h0.y) * rp;

  // The lights: low and grazing, the cool one swinging a little over the loop.
  float a = S1.x + S4.y * 0.7 * wob;
  vec2 ld = vec2(cos(a), sin(a));
  float el = mix(0.06, 1.0, sat(S1.y));
  vec3 L1 = normalize(vec3(ld * cos(el), sin(el)));
  vec3 L2 = normalize(vec3(-ld * cos(el * 0.8), sin(el * 0.8)));
  vec3 V = vec3(0.0, 0.0, 1.0);
  float shin = mix(6.0, 260.0, sat(S1.z) * sat(S1.z));
  float norm = (shin + 8.0) / 64.0;
  // Light relative to the flat surface, so the flat stays dark and only curves catch it.
  float d1 = max(dot(n, L1) - 0.9 * L1.z, 0.0) / (1.0 - 0.9 * L1.z);
  float d2 = max(dot(n, L2) - 0.9 * L2.z, 0.0) / (1.0 - 0.9 * L2.z);
  float s1 = pow(max(dot(n, normalize(L1 + V)), 0.0), shin) * norm;
  float s2 = pow(max(dot(n, normalize(L2 + V)), 0.0), shin) * norm;
  // Falloff: the light is strongest on its own side of the picture.
  float ext = 0.5 * length(vec2(u_aspect, 1.0));
  float fall = mix(1.0, smoothstep(-1.2, 1.0, dot(p, ld) / ext), sat(S1.w));
  float fall2 = mix(1.0, smoothstep(-1.2, 1.0, -dot(p, ld) / ext), sat(S1.w));
  // Sweep: a band of brighter light crossing the picture once per loop.
  float sw = 0.0;
  if (S2.w > 0.0 && cyc > 0.0) {
    vec2 sd = vec2(cos(a - 0.9), sin(a - 0.9));
    float pos = mix(-1.6, 1.6, fract(lt)) * ext;
    float x = (dot(p, sd) - pos) / (0.22 * ext);
    sw = S2.w * exp(-x * x);
  }
  float warm = S2.z;
  float slopeAmt = 1.0 - n.z;
  if (lay == 3) {
    // Liquid metal reflects strips of light: each a line where the surface tilts by a set amount
    // toward the light, so the lines run along its folds; cool ones (with white cores) and warm ones.
    float wS = mix(0.09, 0.02, sat(S1.z));
    vec2 sl = n.xy;
    float va = dot(sl, ld);
    vec2 db = vec2(cos(a + 2.1), sin(a + 2.1));
    float vb = dot(sl, db);
    // A broad strip with a white-hot core and a bundle of fine lines beside it in the cool light;
    // fine warm lines in the other.
    float broad = 0.5 * exp(-pow((va - 0.5) / (2.2 * wS), 2.0));
    float bandA = exp(-pow((va - 0.5) / (0.8 * wS), 2.0)) + 0.7 * exp(-pow((va - 0.74) / (0.35 * wS), 2.0)) + 0.5 * exp(-pow((va - 0.86) / (0.25 * wS), 2.0)) + 0.45 * exp(-pow((va + 0.62) / (0.4 * wS), 2.0));
    float coreA = exp(-pow((va - 0.5) / (0.25 * wS), 2.0)) + 0.4 * exp(-pow((va - 0.74) / (0.15 * wS), 2.0));
    float bandB = exp(-pow((vb - 0.55) / (0.45 * wS), 2.0)) + 0.8 * exp(-pow((vb - 0.78) / (0.3 * wS), 2.0)) + 0.6 * exp(-pow((vb + 0.7) / (0.3 * wS), 2.0));
    float coreB = exp(-pow((vb - 0.55) / (0.15 * wS), 2.0));
    vec3 lc = C0 + C1 * 0.25 * slopeAmt;
    lc += C3 * (bandA + broad) * 1.3 * fall * (1.0 + sw) + C4 * coreA * 0.9 * fall;
    lc += warm * (C2 * bandB * 1.2 + mix(C2, C4, 0.6) * coreB) * fall2;
    lc = mix(lc, 1.0 - 0.25 * exp(-(lc - 0.75) / 0.25), step(0.75, lc));
    tv = sat(dot(lc, vec3(0.2126, 0.7152, 0.0722)));
    return max(lc, 0.0);
  }
  // The surface: dark, with a broad pool of light on the lit side, and a little body color on the curves.
  float pool = smoothstep(-1.3, 1.1, dot(p, ld) / ext);
  vec3 col = C0 + C1 * (0.35 * pool * pool * sat(S1.w + 0.3) + slopeAmt * 0.3);
  // Glossier surfaces take less diffuse light, kept to the steepest curves, and more highlight.
  float gs = sat(S1.z);
  float pe = mix(1.5, 4.0, gs);
  float dw = mix(1.0, 0.35, gs) * (lay == 3 ? 0.5 : 1.0);
  col += C3 * pow(d1, pe) * dw * fall * (1.0 + sw);
  col += C2 * pow(d2, pe + 0.5) * dw * 0.8 * warm * fall2;
  col += mix(C3, C4, sat(s1 * 0.5)) * s1 * 0.6 * fall * (1.0 + 2.0 * sw);
  col += mix(C2, C4, sat(s2 * 0.4)) * s2 * 0.45 * warm * fall2;
  // Glow: light spilling from the edges into the dark around them.
  if (gl > 0.0 && lay != 3) {
    float od = h0.y > 0.0 ? h0.y : -h0.y * 4.0;
    float side = dot(normalize(gd + 1e-6), ld);
    vec3 gc = mix(C2 * warm, C3, 0.5 + 0.5 * side);
    col += gc * gl * 0.5 * exp(-od / (0.05 * s + 0.02)) * mix(fall, fall2, 0.5 - 0.5 * side);
  }
  // A soft knee keeps the brightest light from clipping hard.
  col = mix(col, 1.0 - 0.25 * exp(-(col - 0.75) / 0.25), step(0.75, col));
  tv = sat(dot(col, vec3(0.2126, 0.7152, 0.0722)));
  return max(col, 0.0);
}

#endif

// Light streaks: sharp blades of prism light in rows, each split into an orange upper edge, a white
// core and a blue lower edge, in two groups with a dark seam between them. Their tilt grows from left
// to right (the fan). Each blade slides outward along itself and fades in and out a whole number of
// times per loop, so the loop is seamless. M.z seed, M.w loop time (0-1).
// A: x, y, size (the height of the area; its width follows the canvas), opacity.
// B: count (on a 16:9 canvas), length, width, angle. C: fan, jitter, bend, sharpness. D: dispersion, haze, brightness, depth.
// E: passes per loop, travel, gap, shimmer. Colors: core, lower edge and haze, upper edge.
vec3 streaksEl(vec3 col, vec2 p, float seed, float t, vec4 A, vec4 B, vec4 C, vec4 D, vec4 E, vec3 c1, vec3 c2, vec3 c3) {
  float H = max(A.z, 0.05);
  float W = H * u_aspect;
  vec2 d0 = p - A.xy;
  // The amount is for a widescreen canvas; narrower ones get fewer, so they look as busy.
  int n = int(clamp(B.x * sqrt(clamp(u_aspect / 1.7778, 0.25, 4.0)), 1.0, 48.0) + 0.5);
  float L0 = max(B.y, 0.02);
  float w0 = max(B.z, 0.0005);
  float cyc = floor(max(E.x, 0.0) + 0.5);
  float g = sat(E.z) * W * 0.5;
  vec3 acc = vec3(0.0);
  for (int i = 0; i < 48; i++) {
    if (i >= n) break;
    float fi = float(i);
    vec2 h1 = hash22(vec2(fi * 1.37 + seed * 7.1, seed * 3.3 + 0.7));
    vec2 h2 = hash22(vec2(fi * 2.11 + 11.3, seed * 5.7 + fi * 0.3));
    vec2 h3 = hash22(h1 * 91.7 + h2 * 13.1);
    // Depth: some blades are out of focus, longer, wider, softer and dimmer.
    float soft = sat(D.w) * smoothstep(0.25, 1.0, h2.x * 0.5 + h3.y * 0.5);
    float L = L0 * (0.55 + 0.9 * h2.x) * (1.0 + soft * 0.4);
    float hl = L * 0.5;
    // Rows from top to bottom, taking turns on the left and the right of the seam.
    float side = mod(fi, 2.0) < 0.5 ? -1.0 : 1.0;
    float y = ((fi + 0.5 + 1.4 * (h1.x - 0.5)) / float(n) - 0.5) * H;
    // Each blade starts near the seam and reaches outward, like light split around a center line.
    float xc = side * (g + hl * (0.45 + 0.7 * h3.y) + h1.y * 0.8 * max(W * 0.5 - g - hl, 0.0));
    float ang = B.w + C.x * 0.5 * xc / max(W * 0.5, 1e-3) + C.y * (h3.x - 0.5);
    vec2 dir = vec2(cos(ang), sin(ang));
    // Life: it slides outward and fades in and out, cyc times per loop (still when cyc is 0).
    float ph = cyc > 0.0 ? fract(t * cyc + h2.y) : 0.5;
    float life = cyc > 0.0 ? sin(PI * ph) : 1.0;
    vec2 q = d0 - vec2(xc, y) - dir * side * (ph - 0.5) * E.y * L;
    float u = dot(q, dir);
    if (abs(u) > hl) continue;
    float v = dot(q, vec2(-dir.y, dir.x));
    float wi = w0 * (0.6 + 0.8 * h3.y) * (1.0 + soft * 1.5);
    float uu = u / hl;
    v -= C.z * hl * 0.25 * uu * uu;
    if (abs(v) > wi * 14.0 + 0.02) continue;
    // Brightest toward the outer end, fading gently toward the seam and to a point at the tip.
    float s = uu * side;
    float env = pow(max(1.0 - s * s, 0.0), 1.3) * (0.55 + 0.45 * s) * 1.6;
    float hw = wi * (0.55 + 0.45 * min(env, 1.0));
    // Across it: a hard upper edge and a softer fall below.
    float k = v / hw;
    float sh = mix(2.0, 12.0, sat(C.w) * (1.0 - soft) * (1.0 - soft));
    float mask = k < 0.0 ? exp(-pow(-k, sh)) : exp(-pow(k / 0.7, 2.0));
    // The light splits like a prism: orange at the upper edge, a hot white core, then blue below.
    // Dispersion sets how wide the orange edge is (none at 0: a white edge).
    float dsp = sat(D.x);
    vec3 spec = mix(c3, c1, smoothstep(-1.0 + 0.35 * dsp, -0.98 + 0.5 * dsp, k));
    spec = mix(spec, c2, smoothstep(-0.3, -0.02, k));
    // A hot core under the orange edge; the blue below stays saturated.
    float lit = mix(1.0, 0.75, smoothstep(-0.1, 0.5, k)) + (1.0 - soft) * 0.6 * exp(-pow((k + 0.42) / 0.18, 2.0));
    // Out-of-focus blades are a soft glow: blue, or orange for some (more with a wider prism split).
    vec3 glowC = h2.y < 0.4 * dsp ? c3 : c2;
    vec3 bc = mix(spec * lit, glowC * lit * 0.9, smoothstep(0.0, 0.35, soft));
    float hz = exp(-pow(v / (hw * 2.5 + 0.003), 2.0)) * D.y * 0.3;
    float I = pow(env, 1.5) * life * (0.2 + 1.3 * h3.x * h3.x) / (1.0 + soft * 3.0);
    float tw = 1.0 - sat(E.w) * (0.5 + 0.5 * sin(TAU * (t * max(cyc, 1.0) * 2.0 + h1.x)));
    // A faint orange spill just above the sharp edge.
    float spill = k < -1.0 ? exp(-pow((-k - 1.0) / 0.6, 2.0)) * 0.3 * dsp * (1.0 - soft) : 0.0;
    acc += (bc * mask + c3 * spill + c2 * hz) * I * tw;
  }
  return col + acc * D.z * A.w;
}

// Planet: a lit 3D sphere with a flowing surface. M: type, flow phase, seed, spin.
// B: style (swirl, dots, plain, chrome, prism), pattern scale, swirl, wobble. C: light angle, light side, rim, atmosphere.
// D: tilt, gap, gloss, use the gradient. E: gap position, dot size, lit part (prism). Colors: light, dark, rim.
// Voice orb: a dark glass ball with ribbons of colored light flowing through its middle, pinched
// at the sides: a warm one above (c1, red into orange), a cool one below (c2, cyan into blue) and a
// white thread between; the rim catches their colors (c3 on the right). Swirl sets how high they
// wave, scale how wide they are, E.w how bright; M.y is the flow phase (whole cycles per loop).
vec3 voiceOrb(vec3 col, vec2 s2, vec3 N, float r, float px, vec4 M, vec4 B, vec4 C, vec4 E, vec3 c1, vec3 c2, vec3 c3) {
  float x = s2.x, y = s2.y;
  float env = sqrt(max(1.0 - x * x, 0.0));
  float ph = M.y;
  float amp = 0.04 + 0.22 * sat(B.z);
  float wid = 0.05 + 0.12 * sat(B.y * 0.5);
  float gain = max(E.w, 0.0);
  vec3 warmHi = mix(c1, vec3(1.0, 0.72, 0.3), 0.6);
  vec3 coolHi = mix(c2, vec3(0.5, 0.95, 1.0), 0.65);
  float sh = M.z * 1.3;
  // Two sheets of light that fold past each other: the warm one glows upward from a bright lower
  // edge, the cool one downward from a bright upper edge.
  float yw = env * (-0.02 + amp * sin(x * 2.3 + ph + 0.5 + sh) + 0.04 * sin(x * 5.1 - ph + sh));
  float yc = env * (0.02 + amp * 0.85 * sin(x * 2.3 + ph + 1.7 + sh) + 0.04 * sin(x * 4.7 + ph + 1.1 + sh));
  float ew = 0.035 * env + 0.004;
  float dw = y - yw;
  float warm = dw < 0.0 ? exp(-pow(dw / (wid * env + 0.01), 2.0)) : exp(-pow(dw / ew, 2.0));
  vec3 warmC = mix(c1, warmHi, exp(-pow(max(-dw, 0.0) / (wid * 0.35 * env + 0.005), 2.0)));
  float dc = y - yc;
  float cool = dc > 0.0 ? exp(-pow(dc / (wid * env + 0.01), 2.0)) : exp(-pow(dc / ew, 2.0));
  vec3 coolC = mix(c2, coolHi, exp(-pow(max(dc, 0.0) / (wid * 0.35 * env + 0.005), 2.0)));
  // Where the sheets meet they burn white.
  float meet = exp(-abs(yw - yc) / 0.03) * exp(-pow((y - 0.5 * (yw + yc)) / (0.012 + 0.012 * env), 2.0));
  vec3 light = (warmC * warm + coolC * cool) * pow(env, 0.7) * 1.35 + mix(vec3(1.0), c3, 0.3) * meet * 0.9 * env;
  // A soft glow of their colors inside the glass.
  light += (c1 * exp(-abs(y - yw + 0.1) / 0.22) + c2 * exp(-abs(y - yc - 0.1) / 0.22)) * 0.06 * env;
  vec3 c = col * 0.06 + light * gain;
  // Rim: brightest on the lower left in the sheets' colors, white on the right, faint on top.
  float a = atan(y, x);
  float fr = pow(1.0 - N.z, 3.0);
  float edgeLine = exp(-(1.0 - min(r, 1.0)) / (0.012 + px));
  float dl = abs(mod(a - 2.5 + PI, TAU) - PI);
  float drr = abs(mod(a - 0.15 + PI, TAU) - PI);
  vec3 rimC = mix(c1, c2, smoothstep(-0.2, 0.5, y)) * (0.05 + 0.95 * exp(-dl * dl / 0.9)) + c3 * 0.4 * exp(-drr * drr / 0.3);
  c += rimC * C.z * (fr * 0.35 + edgeLine * 0.45);
  return c;
}

vec3 planetEl(vec3 col, vec2 p, vec4 M, vec4 A, vec4 B, vec4 C, vec4 D, vec4 E, vec3 c1, vec3 c2, vec3 c3) {
  float R = max(A.z, 0.003);
  vec2 q = rot(-D.x) * (p - A.xy) / R;
  float rq = length(q);
  if (rq > 3.0) return col;
  int st = int(B.x + 0.5);
  vec2 g;
  float wob = 1.0;
  if (B.w > 0.0) wob = 1.0 + B.w * 0.1 * psrd(q / max(rq, 1e-4) * 1.7 + M.z * 3.1, M.y, g);
  float r = rq / wob;
  float px = 1.5 / (u_res.y * R);
  vec3 outc = col;
  if (C.w > 0.0) outc += c3 * C.w * 0.7 * exp(-max(r - 1.0, 0.0) * 9.0) * smoothstep(0.55, 1.0, r) * A.w;
  float cov = 1.0 - smoothstep(1.0 - px, 1.0 + px, r);
  if (D.y > 0.0) cov *= smoothstep(D.y * 0.5 - px, D.y * 0.5 + px, abs(q.y / wob - E.x));
  if (cov <= 0.0) return outc;
  vec2 s2 = q / wob;
  vec3 N = vec3(s2, sqrt(max(1.0 - dot(s2, s2), 0.0)));
  if (st == 5) return mix(outc, voiceOrb(outc, s2, N, r, px, M, B, C, E, c1, c2, c3), cov * A.w);
  // Surface coordinates: longitude turns with the spin, latitude runs pole to pole.
  float lon = atan(N.x, N.z) + M.w;
  float lat = asin(clamp(N.y, -1.0, 1.0));
  float sc = max(B.y, 0.1);
  float P = TAU * sc;
  vec2 uv = vec2(lon, lat) * sc + M.z * 1.7;
  float v;
  vec3 prismC = vec3(0.0);
  if (st == 1) {
    // Dotted mesh: dots on latitude rings, spaced evenly around each ring.
    float rows = floor(6.0 + sc * 10.0);
    float fy = lat / PI * rows;
    float ry = floor(fy) + 0.5;
    float ringR = cos((ry / rows) * PI);
    float per = max(1.0, floor(rows * 2.0 * ringR + 0.5));
    float fx = fract((lon / TAU) + 0.5) * per;
    vec2 cell = vec2(fract(fx) - 0.5, fract(fy) - 0.5) * vec2(ringR * TAU / per * rows / PI, 1.0);
    float dr = length(cell);
    float w = fwidth(dr) + 1e-4;
    float dotR = 0.05 + 0.4 * sat(E.y);
    v = 1.0 - smoothstep(dotR - w, dotR + w, dr);
  } else if (st == 2) {
    v = 0.5 + 0.25 * loopNoise(uv * 1.5, P * 1.5, M.y);
  } else if (st == 4) {
    // Prism: wedges of light fanning out from a point just above the middle, like a crystal ball
    // splitting light. Each wedge has its own brightness (and, with "use the gradient", its own
    // color from the gradient); a thin bright seam runs along one side of each.
    vec2 f = s2 + vec2(0.0, 0.06);
    float n = floor(5.0 + sc * 7.0);
    // One whole turn per spin, so the wedges line up again where the loop starts.
    float fa = (atan(f.y, f.x) + M.w) / TAU * n + M.z * 0.37;
    float wi = mod(floor(fa), n);
    float wf = fract(fa);
    vec2 hw = hash22(vec2(wi, M.z + 3.7));
    float body = mix(0.45, 1.0, smoothstep(0.0, 0.07, wf) * smoothstep(1.0, 0.9, wf));
    float seam = exp(-pow(wf / 0.025, 2.0)) * (0.3 + 0.7 * hw.y);
    float rr = length(f);
    // Light ripples outward along each wedge (swirl sets how strongly); one ripple per flow, so it loops.
    float rip = 0.25 * sat(B.z);
    float radial = smoothstep(0.02, 0.45, rr) * (1.0 - rip + rip * sin(rr * 7.0 + hw.x * 6.0 - M.y));
    float shimmer = 0.85 + 0.15 * sin(M.y + hw.x * TAU);
    // Fine lines along each wedge, like light through cut glass.
    float fine = 0.82 + 0.18 * sin(wf * TAU * 6.0 + hw.x * 11.0 + rr * 5.0);
    // Lit part: the fan fills only the side facing the light (1 = all around); the wedges turn
    // under it, so the lit side stays put while the pattern moves.
    float half_ = sat(E.z) * PI;
    float da = abs(mod(atan(f.y, f.x) - C.x + PI, TAU) - PI);
    float lit = E.z >= 0.999 ? 1.0 : 1.0 - smoothstep(half_ - 0.14, half_ + 0.14, da);
    v = sat((mix(0.55, 1.0, hw.x) * body * radial * fine + seam) * shimmer) * mix(0.02, 1.0, lit);
    // Wedge colors come from the brighter part of the gradient (its start is the background).
    prismC = mix(c2, gradAt(mix(0.3, 1.0, hw.y)), v) * (1.0 + 0.9 * v);
  } else {
    // Bands around the planet, pushed into swirls by looping noise.
    vec2 wv = vec2(loopNoise(uv + vec2(0.0, 3.3), P, M.y), loopNoise(uv + vec2(0.0, 8.1), P, M.y));
    vec2 u2 = uv + B.z * 0.9 * wv;
    float n = loopNoise(u2 * 1.3 + vec2(0.0, 1.9), P * 1.3, M.y * 2.0);
    v = 0.5 + 0.5 * sin((lat + M.z * 0.37) * (2.0 + 3.0 * sc) + B.z * 2.4 * n);
  }
  vec3 base = mix(c2, c1, v);
  if (st == 3) {
    // Chrome: mirrors the design's gradient, bent by the surface flow.
    vec3 Rv = vec3(2.0 * N.z * N.xy, 2.0 * N.z * N.z - 1.0);
    float e = 0.5 + 0.45 * Rv.y + 0.2 * Rv.x + B.z * 0.15 * (v - 0.5);
    base = mix(mix(c2, c1, sat(fract(e * sc) * 1.2)), gradAt(sat(e)), D.w);
  } else if (st == 4) {
    base = mix(base, prismC, D.w);
  } else {
    base = mix(base, gradAt(v), D.w);
  }
  // Light: straight on at 0, from the side at 1, from behind (a crescent) above 1.
  float side = min(C.y, 1.0);
  float back = max(C.y - 1.0, 0.0);
  vec3 L = normalize(vec3(vec2(cos(C.x), sin(C.x)) * side, 1.0 - side - back));
  L.xy = rot(-D.x) * L.xy;
  float diff = sat((dot(N, L) + 0.12) / 1.12);
  vec3 c = base * (0.03 + 0.97 * diff);
  c += c3 * C.z * (pow(1.0 - N.z, 4.0) * (0.35 + 0.65 * sat(dot(N.xy, L.xy) + 0.5)) + 0.5 * smoothstep(1.0 - 6.0 * px, 1.0, r));
  vec3 H = normalize(L + vec3(0.0, 0.0, 1.0));
  c += D.z * pow(max(dot(N, H), 0.0), 70.0);
  return mix(outc, c, cov * A.w);
}

// ---- 3D objects (type 13): a raymarched solid that refracts (glass), mirrors (chrome) or catches
// the light of the design around it (clay), so it sits in the background instead of on top of it.
// M: type, shape, seed, material. A: x, y, size, opacity. B: yaw, pitch, roll, perspective.
// C: refraction, reflection, frost, tint depth. D: light angle, specular, rim, contact shadow.
// E: thickness / roundness, twist, bumps, iridescence. c1 tint, c2 highlight, c3 rim light.
vec4 o3N[6];   // world normal and coverage of each 3D object at this pixel (set by obj3dField)
vec2 o3X[6];   // distance through the object, facing (n·v)

mat3 rot3(vec3 a) {
  float cy = cos(a.x), sy = sin(a.x), cp = cos(a.y), sp = sin(a.y), cr = cos(a.z), sr = sin(a.z);
  mat3 Ry = mat3(cy, 0.0, -sy, 0.0, 1.0, 0.0, sy, 0.0, cy);
  mat3 Rx = mat3(1.0, 0.0, 0.0, 0.0, cp, sp, 0.0, -sp, cp);
  mat3 Rz = mat3(cr, sr, 0.0, -sr, cr, 0.0, 0.0, 0.0, 1.0);
  return Rx * Ry * Rz;
}

// Symbols (plus, asterisk, hash, star) are built from rounded bars, blended where they meet.
float sdBar(vec3 q, vec3 b, float r) {
  vec3 d = abs(q) - b + r;
  return length(max(d, 0.0)) + min(max(d.x, max(d.y, d.z)), 0.0) - r;
}
float smin3(float a, float b, float k) {
  float h = clamp(0.5 + 0.5 * (b - a) / k, 0.0, 1.0);
  return mix(b, a, h) - k * h * (1.0 - h);
}
float sdStar2(vec2 p, float r, float rf) {
  const vec2 k1 = vec2(0.809016994375, -0.587785252292);
  const vec2 k2 = vec2(-0.809016994375, -0.587785252292);
  p.x = abs(p.x);
  p -= 2.0 * max(dot(k1, p), 0.0) * k1;
  p -= 2.0 * max(dot(k2, p), 0.0) * k2;
  p.x = abs(p.x);
  p.y -= r;
  vec2 ba = rf * vec2(-k1.y, k1.x) - vec2(0.0, 1.0);
  float h = clamp(dot(p, ba) / dot(ba, ba), 0.0, r);
  return length(p - ba * h) * sign(p.y * ba.x - p.x * ba.y);
}
float sdSymbol(vec3 q, int shp, float th) {
  float w = 0.13 + th * 0.12;
  float r = w * 0.85;
  if (shp == 8) return smin3(sdBar(q, vec3(0.92, w, w), r), sdBar(q, vec3(w, 0.92, w), r), 0.06);
  if (shp == 9) {
    float d = sdBar(q, vec3(w * 0.9, 0.95, w * 0.9), r * 0.9);
    vec3 a = q; a.xy = rot(1.0472) * a.xy;
    d = smin3(d, sdBar(a, vec3(w * 0.9, 0.95, w * 0.9), r * 0.9), 0.06);
    a = q; a.xy = rot(-1.0472) * a.xy;
    return smin3(d, sdBar(a, vec3(w * 0.9, 0.95, w * 0.9), r * 0.9), 0.06);
  }
  if (shp == 10) {
    float v = w * 0.8;
    vec3 s = q; s.x -= q.y * 0.14;
    float d = sdBar(s - vec3(0.3, 0.0, 0.0), vec3(v, 0.95, v), v * 0.85);
    d = smin3(d, sdBar(s + vec3(0.3, 0.0, 0.0), vec3(v, 0.95, v), v * 0.85), 0.05);
    d = smin3(d, sdBar(q - vec3(0.0, 0.3, 0.0), vec3(0.9, v, v), v * 0.85), 0.05);
    return smin3(d, sdBar(q + vec3(0.0, 0.3, 0.0), vec3(0.9, v, v), v * 0.85), 0.05);
  }
  float rr = 0.06 + th * 0.08;
  vec2 e = vec2(sdStar2(q.xy + vec2(0.0, 0.08), 0.98, 0.46) + rr, abs(q.z) - (0.12 + th * 0.14));
  return min(max(e.x, e.y), 0.0) + length(max(e, 0.0)) - rr;
}

float sd3(vec3 q, int shp, vec4 E, float seed) {
  if (E.y != 0.0) q.xz = rot(E.y * q.y * 1.6) * q.xz;
  float th = clamp(E.x, 0.02, 1.0);
  float d;
  if (shp == 1) d = length(vec2(length(q.xy) - 0.7, q.z)) - th * 0.42;
  else if (shp == 2) {
    float r = th * 0.34;
    vec3 b = abs(q) - vec3(0.64 - r);
    d = length(max(b, 0.0)) + min(max(b.x, max(b.y, b.z)), 0.0) - r;
  } else if (shp == 3) {
    vec3 c = q;
    c.y -= clamp(c.y, -0.52, 0.52);
    d = length(c) - (0.16 + th * 0.3);
  } else if (shp == 4) {
    float rb = th * 0.26;
    vec2 dd = vec2(length(q.xz) - 0.68 + rb, abs(q.y) - 0.58 + rb);
    d = min(max(dd.x, dd.y), 0.0) + length(max(dd, 0.0)) - rb;
  } else if (shp == 5) {
    vec3 a = abs(q);
    d = (a.x + a.y + a.z - 1.02) * 0.57735 - th * 0.06;
  } else if (shp == 6) {
    vec2 k = vec2(length(q.xz), q.y + 0.08);
    float hh = 0.62, r1 = 0.72, r2 = 0.02;
    vec2 k1 = vec2(r2, hh), k2 = vec2(r2 - r1, 2.0 * hh);
    vec2 ca = vec2(k.x - min(k.x, k.y < 0.0 ? r1 : r2), abs(k.y) - hh);
    vec2 cb = k - k1 + k2 * clamp(dot(k1 - k, k2) / dot(k2, k2), 0.0, 1.0);
    float s = (cb.x < 0.0 && ca.y < 0.0) ? -1.0 : 1.0;
    d = s * sqrt(min(dot(ca, ca), dot(cb, cb))) - th * 0.05;
  } else if (shp >= 8) d = sdSymbol(q, shp, th);
  else d = length(q) - (shp == 7 ? 0.86 : 0.95);
  float bz = E.z * 0.09 + (shp == 7 ? 0.07 : 0.0);
  if (bz > 0.0) d += bz * sin(q.x * 4.3 + seed) * sin(q.y * 4.7 + seed * 1.7) * sin(q.z * 4.1 + seed * 2.3);
  return d;
}

/** Trace object i through this pixel: fills o3N[i] (normal, coverage) and o3X[i]. */
void trace3(int i, vec2 p, float px) {
  o3N[i] = vec4(0.0);
  o3X[i] = vec2(0.0);
  vec4 A = u_elA[i];
  vec4 B = u_elB[i];
  vec4 E = u_elE[i];
  float s = max(A.z, 0.004);
  vec2 q2 = (p - A.xy) / s;
  q2.y = -q2.y;
  if (dot(q2, q2) > 4.4) return;
  float D = mix(14.0, 2.6, clamp(B.w, 0.0, 1.0));
  vec3 ro = vec3(0.0, 0.0, D);
  vec3 rd = normalize(vec3(q2, -D));
  float b = dot(ro, rd);
  float h = b * b - (dot(ro, ro) - 2.2);
  if (h < 0.0) return;
  h = sqrt(h);
  float t = max(-b - h, 0.0);
  float tf = -b + h;
  mat3 R = rot3(B.xyz);
  int shp = int(u_elM[i].y + 0.5);
  float seed = u_elM[i].z;
  float k = (E.y != 0.0 || E.z > 0.0 || shp == 7 || shp == 6 || shp >= 8) ? 0.6 : 0.92;
  float minD = 1e9;
  float tMin = t;
  bool hit = false;
  for (int j = 0; j < 80; j++) {
    float dd = sd3((ro + rd * t) * R, shp, E, seed);
    if (dd < minD) { minD = dd; tMin = t; }
    if (dd < 0.0008) { hit = true; break; }
    t += dd * k;
    if (t > tf) break;
  }
  float pxo = px / s;
  float cov = hit ? 1.0 : 1.0 - smoothstep(0.0, pxo * 1.6, minD);
  if (cov <= 0.0) return;
  if (!hit) t = tMin;
  vec3 x = (ro + rd * t) * R;
  vec2 e = vec2(0.0012, 0.0);
  vec3 n = normalize(vec3(
    sd3(x + e.xyy, shp, E, seed) - sd3(x - e.xyy, shp, E, seed),
    sd3(x + e.yxy, shp, E, seed) - sd3(x - e.yxy, shp, E, seed),
    sd3(x + e.yyx, shp, E, seed) - sd3(x - e.yyx, shp, E, seed)));
  n = R * n;
  // How far the ray travels inside (for glass tint).
  float tt = t + 0.02;
  for (int j = 0; j < 20; j++) {
    float dd = sd3((ro + rd * tt) * R, shp, E, seed);
    if (dd > 0.0 || tt > tf) break;
    tt += max(-dd * 0.9, 0.025);
  }
  o3N[i] = vec4(n, cov);
  o3X[i] = vec2(tt - t, clamp(dot(n, -rd), 0.0, 1.0));
}

/** How the 3D objects bend the design behind them: glass refracts it, chrome mirrors what is around. */
vec2 obj3dField(vec2 p, float px) {
  vec2 acc = vec2(0.0);
  for (int i = 0; i < 6; i++) {
    if (i >= u_elCount) break;
    o3N[i] = vec4(0.0);
    if (int(u_elM[i].x + 0.5) != 13) continue;
    trace3(i, p, px);
    vec4 H = o3N[i];
    if (H.w <= 0.0) continue;
    int mat = int(u_elM[i].w + 0.5);
    vec4 C = u_elC[i];
    float s = u_elA[i].z;
    vec2 off = vec2(0.0);
    if (mat == 1) {
      vec3 r = reflect(vec3(0.0, 0.0, -1.0), H.xyz);
      off = vec2(r.x, -r.y) * C.y * s * 1.3;
    } else if (mat != 2) {
      vec3 r = refract(vec3(0.0, 0.0, -1.0), H.xyz, 1.0 / (1.0 + 0.6 * C.x));
      off = vec2(r.x, -r.y) * C.x * s * (0.7 + 0.5 * o3X[i].x);
    }
    acc += off * H.w * u_elA[i].w;
  }
  return acc;
}

vec3 obj3dEl(vec3 col, int i, vec2 lp) {
  vec4 H = o3N[i];
  vec4 A = u_elA[i];
  vec4 C = u_elC[i];
  vec4 D = u_elD[i];
  vec4 E = u_elE[i];
  float s = max(A.z, 0.004);
  // A soft contact shadow on the background under the object.
  if (D.w > 0.0) {
    vec2 q = (lp - A.xy) / s;
    float sh = exp(-pow(q.x / 1.0, 2.0) - pow((q.y - 1.08) / 0.17, 2.0)) + 0.35 * exp(-pow(q.x / 1.5, 2.0) - pow((q.y - 1.0) / 0.4, 2.0));
    col *= 1.0 - clamp(sh * D.w * 0.7, 0.0, 0.9) * (1.0 - H.w) * A.w;
  }
  if (H.w <= 0.0) return col;
  int mat = int(u_elM[i].w + 0.5);
  vec3 n = H.xyz;
  vec3 V = vec3(0.0, 0.0, 1.0);
  float ndv = o3X[i].y;
  float fres = 0.04 + 0.96 * pow(1.0 - ndv, 5.0);
  vec3 L = normalize(vec3(cos(D.x), sin(D.x), 0.9));
  vec3 Hh = normalize(L + V);
  float rough = clamp(C.z, 0.0, 1.0);
  float spec = pow(max(dot(n, Hh), 0.0), mix(240.0, 14.0, rough)) * D.y * mix(1.0, 0.3, rough);
  vec3 Rr = reflect(-V, n);
  vec3 env = gradAt(clamp(0.5 - 0.48 * Rr.y, 0.0, 1.0));
  float diff = max(dot(n, L), 0.0);
  vec3 c1 = u_elC1[i], c2 = u_elC2[i], c3 = u_elC3[i];
  vec3 c;
  if (mat == 2) {
    vec3 bounce = mix(col, env, 0.5);
    c = c1 * (0.06 + 0.94 * diff) + c1 * bounce * 0.5 * (1.0 - 0.6 * diff);
    c *= 0.72 + 0.28 * ndv;
    c += c2 * spec * 0.3;
  } else if (mat == 1) {
    // Polished metal: the design around it, a bright sky above its horizon and a darker ground below.
    float horizon = smoothstep(-0.28, 0.12, Rr.y);
    vec3 m = mix(col, env, 0.45 + 0.3 * rough) * c1;
    m *= mix(0.22, 1.2, horizon);
    c = m + env * c1 * fres * 0.55;
    c += c2 * (spec * 1.8 + pow(max(dot(Rr, L), 0.0), mix(60.0, 8.0, rough)) * 0.35 * D.y);
  } else {
    float absorb = 1.0 - exp(-o3X[i].x * C.w * 2.5);
    vec3 tint = mix(vec3(1.0), c1, absorb);
    c = mix(col, mix(col, env, 0.55), rough * 0.7) * tint;
    c = mix(c, env * 1.1 + 0.015, clamp(fres * C.y, 0.0, 1.0));
    float ir = (mat == 3 ? 0.75 : 0.0) + E.w;
    if (ir > 0.0) {
      vec3 film = 0.5 + 0.5 * cos(TAU * (ndv * 1.8 + u_elM[i].z * 0.071 + vec3(0.0, 0.33, 0.67)));
      c = mix(c, c * (0.55 + film * 1.1) + film * 0.04, clamp(ir, 0.0, 1.0));
    }
    c += c2 * spec;
  }
  c += c3 * D.z * pow(1.0 - ndv, 2.6);
  return mix(col, max(c, 0.0), H.w * A.w);
}

#ifdef EL_14
// ---- Light rings (type 14): one ring of light or many nested ones, each a bright line whose glow
// falls inward (and a little outward), like the lit edge of a glass disc. A: center, outer radius,
// opacity. flow: how far the rings have moved out (0..1 of a gap; they loop). B: count, gap (share of
// the radius), squash, rotation. C: line width, inner glow reach, outer glow reach, brightness.
// D: arc (share of the circle), its middle (radians), inner rings brighter, ends brighter.
// E: line, inner glow, outer glow, warm ends. F: nest (0: the rings share their middle; 1: smaller
// rings sit lower, all touching at the bottom), shrink (above 0: arches, their tops evenly spaced by
// gap, each smaller than the last by this share). Colors: line, glow, accent.
vec3 ringsEl(vec3 col, vec2 p, float flow, vec4 A, vec4 B, vec4 C, vec4 D, vec4 E, vec4 F, vec3 c1, vec3 c2, vec3 c3) {
  vec2 q0 = rot(-B.w) * (p - A.xy);
  float sq = max(B.z, 0.05);
  float R = max(A.z, 0.002);
  int n = int(B.x + 0.5);
  float gap = B.y * R;
  bool full = D.x >= 0.999;
  float w = max(C.x, 0.7 / u_res.y);
  float gi = max(C.y, 1e-4), go = max(C.z, 1e-4);
  vec3 acc = vec3(0.0);
  int m = flow > 0.0 ? n + 1 : n;
  for (int k = 0; k < 25; k++) {
    if (k >= m) break;
    float u = float(k) - flow;
    float rk, cy;
    if (F.y > 0.0) {
      rk = R * pow(1.0 - F.y, u);
      cy = (u * gap + rk - R) * sq;
    } else {
      rk = R - u * gap;
      cy = F.x * u * gap * sq;
    }
    if (rk <= 0.0) break;
    // Each ring around its own middle: with nest (or shrink), smaller rings sit lower.
    vec2 qk = vec2(q0.x, (q0.y - cy) / sq);
    float d = length(qk) - rk;
    if (d > go * 9.0 || -d > gi * 9.0) continue;
    float da = abs(mod(atan(qk.y, qk.x) - D.y + PI, TAU) - PI) / PI;
    float arcM = full ? 1.0 : 1.0 - smoothstep(D.x * 0.75, D.x, da);
    float ends = full ? smoothstep(0.28, 0.62, da) : pow(clamp(da / max(D.x, 0.01), 0.0, 1.0), 2.0);
    // Rings moving out fade away past the outer edge and fade in at the inner one.
    float fade = smoothstep(-1.0, 0.0, u) * (1.0 - smoothstep(float(n - 1), float(n), u));
    float t = n > 1 ? clamp(u / float(n - 1), 0.0, 1.0) : 1.0;
    float bk = mix(1.0, 0.12 + 0.88 * sqrt(t), D.z) * fade * arcM * (1.0 + D.w * ends * 1.5);
    float line = exp(-d * d / (w * w)) + 0.3 * exp(-abs(d) / (w * 3.5));
    float g = d < 0.0 ? exp(d / gi) * E.y : exp(-d / go) * E.z;
    acc += (c1 * line * E.x + mix(c2, c3, clamp(ends * E.w, 0.0, 1.0)) * g) * bk;
  }
  return col + acc * C.w * A.w;
}
#endif

#ifdef EL_15
float sdRBox(vec2 p, vec2 b, float r) {
  vec2 q = abs(p) - b + r;
  return length(max(q, 0.0)) + min(max(q.x, q.y), 0.0) - r;
}

// ---- Glass stack (type 15): glass pills stacked one over another, lit from one side, each a slab
// with a lit rim and its thickness showing below; upper ones in front. A: center, pill width,
// opacity. M: count, sway phase, roundness. B: pill height (share of its width), thickness (share of
// the width), step (share of the pill height), taper. C: light position (0 left .. 1 right), light
// softness, slant, glow. D: glow size, rim, reflections, body. E: paler top pill, sway, _, rotation.
// F: light edge (how far across the light color reaches, as a share of the light position), dark
// tint, shelf (share of the height), fall (lower pills catch less light). Colors: light, glow, body.
vec3 pillRamp(float ue, vec4 C, float k, vec3 dark, vec3 body, vec3 light) {
  float L = smoothstep(C.x + C.y, C.x - C.y, ue);
  float c = k * C.x;
  float Lc = smoothstep(c + max(0.02, c * 0.5), c - max(0.02, c * 0.5), ue);
  return mix(mix(dark, body, pow(L, 1.6)), light, Lc);
}

vec3 pillsEl(vec3 col, vec2 p, vec4 M, vec4 A, vec4 B, vec4 C, vec4 D, vec4 E, vec4 F, vec3 c1, vec3 c2, vec3 c3) {
  float px = 1.0 / u_res.y;
  vec2 q = rot(-E.w) * (p - A.xy);
  int n = int(M.y + 0.5);
  float W = max(A.z, 0.01);
  float h = W * B.x;
  float dep = W * B.y;
  float pitch = h * B.z;
  vec3 res = col;
  vec3 rimC = mix(c1, c2, 0.35);
  float near = 1e3, nearL = 0.0, cov = 0.0;
  for (int j = 11; j >= 0; j--) {
    if (j >= n) continue;
    float t = n > 1 ? float(j) / float(n - 1) : 0.0;
    float wi = W * (1.0 - B.w * t);
    vec2 o = q - vec2(E.y * sin(M.z + float(j) * 0.9), (float(j) - float(n - 1) * 0.5) * pitch - dep * 0.5);
    float rk = min(h * 0.5 * M.w, min(wi, h) * 0.5);
    float sA = sdRBox(o, vec2(wi * 0.5, h * 0.5), rk);
    float sU = sdRBox(o - vec2(0.0, dep * 0.5), vec2(wi * 0.5, h * 0.5 + dep * 0.5), rk);
    float u = (o.x + wi * 0.5) / wi;
    float v = (o.y + h * 0.5) / h;
    if (sU < near) {
      near = sU;
      nearL = smoothstep(C.x + C.y + 0.25, C.x - C.y - 0.1, clamp(u + F.w * t, 0.0, 1.0));
    }
    float cU = 1.0 - smoothstep(-px, px, sU);
    if (sU > 10.0 * px + 0.004) continue;
    float inA = 1.0 - smoothstep(-px, px, sA);
    // Lower pills catch a little less of the light (fall): as if it came from above.
    float ue = u + C.z * (v - 0.5) + F.w * t;
    vec3 body = mix(c3, mix(c3, c1, 0.55), E.x * exp(-float(j) * 1.6));
    vec3 dark = res * (1.0 - D.w) + body * F.y;
    // The top face: light falling from one side across it.
    vec3 face = pillRamp(ue, C, F.x, dark, body, c1);
    // Through the glass, the slab's bottom shows as a lighter shelf along the bottom of the face,
    // curving up into the ends, with a soft lit edge.
    float sS = sdRBox(o + vec2(0.0, h * F.z), vec2(wi * 0.5, h * 0.5), rk);
    float onShelf = smoothstep(-px, px, sS);
    float Ls = smoothstep(C.x + C.y, C.x - C.y, u - C.z * 0.1 + F.w * t);
    face = mix(face, pillRamp(u - C.z * 0.1 + 0.015 + F.w * t, C, F.x, dark, body, c1), onShelf);
    face += mix(body, c1, 0.5) * exp(-abs(sS) / (2.5 * px)) * step(0.0, o.y + h * 0.3) * 0.3 * (0.2 + 0.8 * Ls);
    // Its thin edge below catches the light a little further across.
    float Lw = smoothstep(C.x + C.y + 0.06, C.x - C.y, u + F.w * t);
    vec3 wall = pillRamp(u - 0.03 + F.w * t, C, F.x, dark, body, c1) * 0.85;
    vec3 pc = mix(wall, face, inA);
    // Soft curved reflections inside the far end.
    if (D.z > 0.0) {
      vec2 od = o - vec2(wi * 0.5 - rk, 0.0);
      float dd = length(od);
      float cy_ = od.y / max(dd, 1e-5);
      float win = smoothstep(0.1, 0.5, od.x / max(dd, 1e-5)) * smoothstep(-0.9, -0.5, cy_) * (1.0 - smoothstep(0.2, 0.6, cy_));
      float aw = 4.0 * px + rk * 0.02;
      float arcs = exp(-abs(dd - rk * 0.6) / aw) + 0.8 * exp(-abs(dd - rk * 0.74) / aw) + 0.5 * exp(-abs(dd - rk * 0.86) / aw);
      pc += mix(body, c1, 0.6) * arcs * win * D.z * 0.22 * inA * (1.0 - onShelf * 0.5);
    }
    // Lit rims: around the whole pill (brightest along the bottom), along the bottom of the face,
    // with a glint where the far end curves under.
    float Lr = smoothstep(1.05, 0.25, u + F.w * t);
    float below = step(0.0, o.y);
    float rim = exp(-abs(sU) / (1.1 * px)) * (mix(0.45, 0.85, below) * (0.45 + 0.55 * Lr) + 0.4 * smoothstep(0.7, 0.95, u) * below)
      + exp(-abs(sA) / (1.1 * px)) * below * 0.45 * (0.3 + 0.7 * Lw);
    pc += rimC * rim * D.y;
    res = mix(res, pc, cU);
    res += rimC * exp(-max(sU, 0.0) / (2.5 * px + 0.0004)) * 0.045 * D.y * (1.0 - cU) * (0.4 + 0.6 * Lr);
    cov = max(cov, cU);
  }
  res += c2 * exp(-max(near, 0.0) / max(D.x, 1e-4)) * C.w * (0.3 + 0.7 * nearL) * (1.0 - cov);
  return mix(col, res, A.w);
}
#endif

// ---- Drawn shapes: outlines over the background (lines, arrows, boxes, circles, brackets, crosses,
// polygons, stars, squiggles and arcs), clean or hand-drawn. Four texels per shape:
// A center x, y, half width, half height · B angle, half stroke, opacity, kind ·
// C sketch, glow, dash count, dash offset · D reveal, seed, shape setting, color (24-bit RGB).
float segDist(vec2 p, vec2 a, vec2 b, out float h) {
  vec2 pa = p - a, ba = b - a;
  h = clamp(dot(pa, ba) / max(dot(ba, ba), 1e-10), 0.0, 1.0);
  return length(pa - ba * h);
}

/** Distance to the outline (x) and how far along it this point is, 0..1 (y). */
vec2 shapeDist(int kind, vec2 q, vec2 b, float prm, float ext) {
  float h;
  if (kind == 1) return vec2(segDist(q, vec2(-b.x - ext, 0.0), vec2(b.x + ext, 0.0), h), h);
  if (kind == 2) {
    float d = segDist(q, vec2(-b.x - ext, 0.0), vec2(b.x, 0.0), h);
    float u = h * 0.8;
    float a = max(b.x * 2.0 * clamp(prm, 0.04, 0.6), 0.004);
    float h2;
    float d2 = segDist(vec2(q.x, abs(q.y)), vec2(b.x, 0.0), vec2(b.x - a, a * 0.62), h2);
    if (d2 < d) { d = d2; u = 0.8 + 0.2 * h2; }
    return vec2(d, u);
  }
  if (kind == 3) {
    if (prm > 0.0 && ext <= 0.0) {
      float r = clamp(prm, 0.0, 1.0) * min(b.x, b.y);
      vec2 dq = abs(q) - b + r;
      float sd = length(max(dq, 0.0)) + min(max(dq.x, dq.y), 0.0) - r;
      return vec2(abs(sd), fract(atan(q.x * b.y, -q.y * b.x) / TAU + 1.0));
    }
    vec2 c0 = vec2(-b.x, -b.y), c1 = vec2(b.x, -b.y), c2 = vec2(b.x, b.y), c3 = vec2(-b.x, b.y);
    vec2 ex = vec2(ext, 0.0), ey = vec2(0.0, ext);
    float best = segDist(q, c0 - ex, c1 + ex, h);
    float u = h * 0.25;
    float d = segDist(q, c1 - ey, c2 + ey, h);
    if (d < best) { best = d; u = 0.25 + h * 0.25; }
    d = segDist(q, c2 + ex, c3 - ex, h);
    if (d < best) { best = d; u = 0.5 + h * 0.25; }
    d = segDist(q, c3 + ey, c0 - ey, h);
    if (d < best) { best = d; u = 0.75 + h * 0.25; }
    return vec2(best, u);
  }
  if (kind == 4) {
    vec2 bb = max(b, vec2(1e-4));
    float k0 = length(q / bb);
    float k1 = length(q / (bb * bb));
    return vec2(abs(k0 * (k0 - 1.0) / max(k1, 1e-6)), fract(atan(q.x / bb.x, -q.y / bb.y) / TAU + 1.0));
  }
  if (kind == 5 || kind == 6) {
    vec2 a = abs(q);
    float h2;
    float d1;
    float d2;
    if (kind == 5) {
      float L = clamp(prm, 0.02, 0.5) * 2.0 * min(b.x, b.y);
      d1 = segDist(a, b + vec2(ext, 0.0), vec2(b.x - L, b.y), h);
      d2 = segDist(a, b + vec2(0.0, ext), vec2(b.x, b.y - L), h2);
    } else {
      float g = clamp(prm, 0.0, 0.9);
      d1 = segDist(a, vec2(g * b.x, 0.0), vec2(b.x + ext, 0.0), h);
      d2 = segDist(a, vec2(0.0, g * b.y), vec2(0.0, b.y + ext), h2);
    }
    return d1 < d2 ? vec2(d1, h) : vec2(d2, h2);
  }
  if (kind == 7 || kind == 8) {
    bool star = kind == 8;
    int n = int(clamp(prm, 3.0, 12.0) + 0.5);
    int m = star ? n * 2 : n;
    float best = 1e9;
    float u = 0.0;
    vec2 prev = vec2(0.0, -b.y);
    for (int k = 1; k <= 24; k++) {
      if (k > m) break;
      float a = -PI * 0.5 + TAU * float(k) / float(m);
      float r = star && (k % 2 == 1) ? 0.45 : 1.0;
      vec2 v = vec2(cos(a) * b.x, sin(a) * b.y) * r;
      float d = segDist(q, prev, v, h);
      if (d < best) { best = d; u = (float(k - 1) + h) / float(m); }
      prev = v;
    }
    return vec2(best, u);
  }
  if (kind == 9) {
    float w = max(b.x, 1e-4);
    float kk = PI * max(prm, 0.5) / w;
    float x = clamp(q.x, -w, w);
    float f = b.y * sin(kk * x);
    float fp = b.y * kk * cos(kk * x);
    float d = abs(q.x) > w ? length(q - vec2(x, f)) : abs(q.y - f) / sqrt(1.0 + fp * fp);
    return vec2(d, (x / w + 1.0) * 0.5);
  }
  vec2 bb = max(b, vec2(1e-4));
  vec2 c = q / bb;
  float span = clamp(prm, 0.05, TAU);
  float ang = atan(c.x, -c.y);
  float hs = span * 0.5;
  if (abs(ang) <= hs) return vec2(abs(length(c) - 1.0) * min(bb.x, bb.y), (ang + hs) / span);
  vec2 e1 = vec2(sin(hs), -cos(hs)) * bb;
  vec2 e2 = vec2(-sin(hs), -cos(hs)) * bb;
  float d1 = length(q - e1);
  float d2 = length(q - e2);
  return d1 < d2 ? vec2(d1, 1.0) : vec2(d2, 0.0);
}

vec3 drawShapes(vec3 col, vec2 p, float px) {
  for (int i = 0; i < 16; i++) {
    if (i >= u_shapeCount) break;
    vec4 A = texelFetch(u_shapeTex, ivec2(0, i), 0);
    vec4 B = texelFetch(u_shapeTex, ivec2(1, i), 0);
    vec4 C = texelFetch(u_shapeTex, ivec2(2, i), 0);
    vec4 D = texelFetch(u_shapeTex, ivec2(3, i), 0);
    vec2 d0 = p - A.xy;
    float reach = length(A.zw) + B.y * 3.0 + 0.03 + C.y * 0.1 + C.x * 0.03;
    if (dot(d0, d0) > reach * reach) continue;
    float ca = cos(B.x), sa = sin(B.x);
    vec2 q = vec2(ca * d0.x + sa * d0.y, -sa * d0.x + ca * d0.y);
    int kind = int(B.w + 0.5);
    float sk = C.x;
    float seed = D.y;
    vec2 qa = q;
    vec2 qb = q;
    if (sk > 0.0) {
      float amt = sk * 0.0045;
      qa = q + amt * vec2(sin(q.y * 31.0 + seed) + 0.5 * sin(q.x * 57.0 + seed * 1.7), sin(q.x * 29.0 + seed * 2.1) + 0.5 * sin(q.y * 61.0 + seed * 0.7));
      qb = q + amt * vec2(sin(q.y * 27.0 + seed + 4.0) + 0.5 * sin(q.x * 49.0 + seed * 1.3), sin(q.x * 33.0 + seed * 2.9) + 0.5 * sin(q.y * 53.0 + seed * 0.3)) + vec2(0.0012, -0.0009) * sk;
    }
    vec2 da = shapeDist(kind, qa, A.zw, D.z, sk * 0.016);
    float hwS = max(B.y, px * 0.5);
    float thin = clamp(B.y * 2.0 / px, 0.35, 1.0);
    float aa = px * 0.75;
    float u = da.y;
    float hwv = sk > 0.0 ? hwS * (0.8 + 0.35 * sin(u * 37.0 + seed) * sin(u * 11.0 + seed * 3.0)) : hwS;
    float a = 1.0 - smoothstep(hwv - aa, hwv + aa, da.x);
    float gd = da.x;
    if (sk > 0.0) {
      vec2 db = shapeDist(kind, qb, A.zw, D.z, sk * 0.01);
      a = max(a, (1.0 - smoothstep(hwS * 0.7 - aa, hwS * 0.7 + aa, db.x)) * 0.55 * min(sk, 1.0));
      gd = min(gd, db.x);
    }
    // Drawn on over the loop, and dashes (which can run along the outline).
    float m = D.x >= 0.999 ? 1.0 : 1.0 - smoothstep(D.x - 0.004, D.x + 0.004, u);
    if (C.z > 0.0) {
      float sx = sin(TAU * (u * C.z - C.w));
      float e = min(fwidth(u * C.z) * TAU + 1e-3, 0.5);
      m *= smoothstep(-0.2 - e, -0.2 + e, sx);
    }
    a *= thin * m;
    float g = C.y > 0.0 ? exp(-max(gd - hwS, 0.0) / (0.003 + C.y * 0.016)) * C.y * 0.9 * m : 0.0;
    float cc = D.w;
    vec3 sc = srgbToLin(vec3(floor(cc / 65536.0), mod(floor(cc / 256.0), 256.0), mod(cc, 256.0)) / 255.0);
    col = mix(col, sc, clamp(a, 0.0, 1.0) * B.z) + sc * g * B.z;
  }
  return col;
}

#ifdef EL_16
// ---- Light ribbon (type 16): fine strands of light twisting around one another, as a wave across
// the canvas or around a ring. Where the strands cross or bunch up their light adds up and turns
// from the strand color to the core color, so the ribbon reads as a turning band of light.
// M: mode (0 wave, 1 ring), twist phase, wave phase. A: center, size (half the length, or the ring
// radius), opacity. B: strands, thickness (half), twists, strand width. C: wave height, waves,
// wobble, wobble count (a ring: particle orbit, twinkle, wobble, wobble count). D: haze, haze size,
// particles, particles along. E: brightness, offset, offset angle, rotation. F: depth, end fade (a
// ring: frayed ends), wander, dust. G (a ring): arc drawn, gap angle, spiral, loop phase. Colors:
// core, strands, haze.
uniform vec4 u_elG[6];

float ribbonDots(float along, float gapW, float d, float w) {
  float f = (fract(along) - 0.5) * gapW;
  return exp(-(f * f + d * d) / (w * w * 1.6)) * 1.6;
}

// A cloud of fine particles: a soft dot, a pixel or so across, somewhere in a cell of a small grid,
// each a little brighter or dimmer. Where the light is faint (density low) fewer cells hold a dot,
// each brighter, so faint haze reads as scattered specks rather than grain. Its average is about 1,
// so light drawn through it keeps its strength.
float ribbonGrain(vec2 g, float density) {
  vec2 c = floor(g);
  vec2 h = hash22(c + 0.5);
  vec2 h2 = hash22(c + 17.3);
  float keep = mix(0.12, 1.0, clamp(density, 0.0, 1.0));
  if (h2.x > keep) return 0.0;
  vec2 f = fract(g) - (0.25 + 0.5 * h);
  return exp(-dot(f, f) * 9.0) * (0.5 + h.x) * 2.85 / keep;
}

// The same cloud laid out in rings of cells around a ring's middle, so it can orbit: each ring of
// cells turns round 1 or 2 times the orbit per loop (whole turns, so the loop is seamless), and each
// speck can twinkle a whole number of times per loop.
float ribbonOrbitGrain(vec2 q, float cs, float ph, float orbit, float twinkle, float density) {
  float r = length(q) / cs;
  float row = floor(r);
  float nC = max(6.0, floor(TAU * (row + 0.5)));
  float k = orbit * (1.0 + floor(hash22(vec2(row, 3.7)).x * 2.0));
  float u = fract(atan(q.y, q.x) / TAU - k * ph / TAU) * nC;
  vec2 c = vec2(mod(floor(u), nC), row);
  vec2 h = hash22(c + 0.5);
  vec2 h2 = hash22(c + 17.3);
  float keep = mix(0.12, 1.0, clamp(density, 0.0, 1.0));
  if (h2.x > keep) return 0.0;
  vec2 f = vec2(fract(u), fract(r)) - (0.25 + 0.5 * h);
  float tw = 1.0 - twinkle * 0.5 * (1.0 + sin(ph * (1.0 + floor(h2.y * 3.0)) + h.y * TAU));
  return exp(-dot(f, f) * 9.0) * (0.5 + h.x) * 2.85 / keep * tw;
}

vec3 ribbonEl(vec3 col, vec2 p, vec4 M, vec4 A, vec4 B, vec4 C, vec4 D, vec4 E, vec4 F, vec4 G, vec3 c1, vec3 c2, vec3 c3) {
  float px = 1.0 / u_res.y;
  vec2 q = rot(-E.w) * (p - A.xy);
  float L = max(A.z, 0.01);
  int n = int(B.x + 0.5);
  float sp = B.y;
  float tw = B.z;
  // Strands thinner than a pixel are drawn a pixel wide and dimmer, so they look the same at any size.
  float w = max(B.w, 0.8 * px);
  float wk = B.w / w;
  float acc = 0.0;
  float dv0 = 0.0;   // distance from the middle of the ribbon
  float band = 0.0;  // how wide the ribbon is there
  float fade = 1.0;
  float hzEnv = 1.0;  // how much of the haze is left where a ring opens
  float hzFade = -1.0; // the haze's own fade where it differs from the strands' (a light trail's head)
  float hs0 = sp + D.y + w;
  float hazeReach = hs0 * (F.w > 0.0 ? 4.5 : 3.2) + E.y * L;
  // Only near the strands is each one worked out; further out there is only haze.
  float wander = F.z * 0.35;
  // Particles turn into plain lines when they would sit closer than a few pixels.
  float dots = D.z;
  if (M.y < 0.5) {
    // Across the canvas: x runs along the ribbon, the middle follows a wave.
    float x = q.x / L;
    fade = 1.0 - F.y * smoothstep(0.3, 1.0, abs(x));
    // A light trail (G.x: how much): it starts at a bright head at x = -1 and fades along its tail
    // toward x = 1, its strands gathered at the head and spreading out behind it.
    // Its haze goes round the head instead of stopping short at it, fading over a haze width.
    float head = G.x;
    if (head > 0.0) {
      float xc = max(x, -1.0);
      float prof = (1.0 - F.y * smoothstep(0.3, 1.0, x)) * (0.25 + 0.75 * exp(-1.6 * (xc + 1.0)) + 1.2 * exp(-pow((xc + 0.97) / 0.025, 2.0)));
      float lead = max(-1.0 - x, 0.0) * L / hs0 * 1.6;
      hzFade = mix(fade, prof * exp(-lead * lead), head);
      fade = mix(fade, prof * smoothstep(-1.01, -0.975, x), head);
    }
    if (fade <= 0.0 && hzFade <= 0.0) return col;
    float a = C.y * PI * x + M.w;
    float dc = C.x * C.y * PI / L * cos(a);
    dv0 = q.y - C.x * sin(a);
    if (abs(dv0) > hazeReach + abs(C.x) * 0.2) return col;
    float tA = tw * PI * x + M.z;
    float ct = cos(tA);
    float st = sin(tA);
    float thick = sp * (1.0 - 0.4 * F.y * x * x) * mix(1.0, 0.3 + 0.7 * sat((x + 1.0) * 0.5), head);
    band = thick * abs(ct);
    float slope0 = abs(dc) + thick * (tw * PI + wander * 2.3 * PI) / L;
    if (abs(dv0) < thick * (1.0 + wander) + w * 5.0 * sqrt(1.0 + slope0 * slope0)) {
      float gapW = 2.0 * L / max(D.w, 1.0);
      dots *= smoothstep(2.5 * px, 5.0 * px, gapW);
      // Each strand's own wander is a sine shifted by 1.7 radians per strand: turn it step by step.
      float wa = 2.3 * PI * x + M.z;
      vec2 sc = vec2(sin(wa), cos(wa));
      const float c17 = -0.12884449;   // cos 1.7
      const float s17 = 0.99166481;    // sin 1.7
      for (int i = 0; i < 48; i++) {
        if (i >= n) break;
        float s = n > 1 ? float(i) / float(n - 1) * 2.0 - 1.0 : 0.0;
        float off = thick * (s * ct + wander * sc.x);
        float slope = dc + thick * (-s * st * tw * PI + wander * 2.3 * PI * sc.y) / L;
        float d = (dv0 - off) * inversesqrt(1.0 + slope * slope);
        sc = vec2(sc.x * c17 + sc.y * s17, sc.y * c17 - sc.x * s17);
        if (abs(d) > w * 5.0) continue;
        float line = exp(-d * d / (w * w));
        if (dots > 0.0) line = mix(line, ribbonDots(q.x / gapW + float(i) * 0.618, gapW, d, w), dots);
        // The edges of the band catch more light, like the rim of a turning sheet.
        acc += line * (1.0 + F.x * 0.7 * s * st) * (1.0 + 1.5 * pow(abs(s), 8.0));
      }
    }
  } else {
    // Around a ring: each strand is a ring of its own, shifted a little toward the offset angle,
    // its radius twisting in and out and wobbling.
    vec2 sh = vec2(cos(E.z), sin(E.z)) * E.y * L;
    float th0 = atan(q.y, q.x);
    float rw = L * (1.0 + C.z * sin(C.w * th0 + M.w));
    // An open ring (G.x < 1) is drawn from one side of its gap round to the other, its ends tapering
    // (and fraying, strand by strand); a spiral (G.z) carries it outward along the way, so the ends
    // pass each other instead of meeting.
    float at = 0.5;
    float open = G.x < 0.999 ? 1.0 : 0.0;
    float taper = 0.16;
    if (open > 0.0) {
      float gap = TAU * (1.0 - G.x);
      at = (mod(th0 - G.y, TAU) - 0.5 * gap) / (TAU * max(G.x, 0.05));
      rw += G.z * L * (at - 0.5);
      hzEnv = smoothstep(-taper, 1.5 * taper, at) * smoothstep(1.0 + taper, 1.0 - 1.5 * taper, at);
    }
    dv0 = length(q) - rw;
    if (abs(dv0) > hazeReach || hzEnv <= 0.0) return col;
    band = sp;
    if (abs(dv0) < sp * (1.0 + wander) + E.y * L + w * 5.0 + L * C.z * 0.2 && at > -0.1 && at < 1.1) {
      float gapW = TAU * L / max(D.w, 1.0);
      dots *= smoothstep(2.5 * px, 5.0 * px, gapW);
      for (int i = 0; i < 48; i++) {
        if (i >= n) break;
        float s = n > 1 ? float(i) / float(n - 1) * 2.0 - 1.0 : 0.0;
        float env = 1.0;
        float fan = 1.0;
        if (open > 0.0) {
          vec2 fr = hash22(vec2(float(i), 5.1)) * F.y * 0.22;
          env = smoothstep(fr.x, fr.x + taper, at) * smoothstep(1.0 - fr.y, 1.0 - fr.y - taper, at);
          if (env <= 0.0) continue;
          // Toward the ends the strands spread apart, like a ribbon coming loose.
          fan = 1.0 + F.y * 1.5 * (1.0 - env);
        }
        vec2 qi = q - sh * (s * 0.5 + 0.5);
        // The strands are shifted only a little, so the angle around the middle serves for all.
        float tA = tw * th0 + M.z;
        float R = rw + sp * fan * (s * cos(tA) + wander * sin(2.0 * th0 + float(i) * 1.7 + M.z));
        float d = length(qi) - R;
        if (abs(d) > w * 5.0) continue;
        float line = exp(-d * d / (w * w));
        if (dots > 0.0) line = mix(line, ribbonDots(th0 / TAU * D.w + float(i) * 0.618, gapW, d, w), dots);
        acc += line * env * (1.0 + F.x * 0.7 * s * sin(tA));
      }
    }
  }
  acc *= fade * wk;
  // A soft haze around the ribbon.
  float hs = band + D.y + w;
  float hz = exp(-dv0 * dv0 / (hs * hs)) * (hzFade >= 0.0 ? hzFade : fade);
  // A ring's haze spills mostly outward; inside it stays darker.
  if (M.y > 0.5) hz *= mix(0.35, 1.0, smoothstep(-hs, 0.3 * hs, dv0)) * hzEnv;
  float b = E.x * A.w;
  vec3 lineC = mix(c2, c1, smoothstep(0.7, 3.0, acc));
  // Particles (F.w): the haze and the thin, see-through strands turn into a cloud of fine specks
  // that turns with a ring; where the strands gather into a bright core they stay solid.
  if (F.w > 0.0) {
    float pg;
    if (M.y > 0.5 && (C.x != 0.0 || C.y > 0.0)) pg = ribbonOrbitGrain(q, 2.2 * px, G.w, C.x, C.y, hz * 1.6 + acc);
    else pg = ribbonGrain((M.y < 0.5 ? q : rot(-E.z) * q) / (2.2 * px), hz * 1.6 + acc);
    acc *= mix(1.0, pg, F.w * (1.0 - smoothstep(1.2, 3.5, acc)));
    hz *= mix(1.0, pg, F.w);
  }
  col += lineC * acc * b + c3 * hz * D.x * A.w;
  return col;
}
#endif

#ifdef EL_17
// Fireworks: shells bursting one after another over the loop. A shell is a ball of sparks seen from
// the front, drawn as four nested rings of them (outer sparks fly furthest); each flies out fast,
// slows in the air, falls, and leaves a trail. A pixel finds the sparks near it from its angle round
// the burst, so a shell costs the same with 20 sparks or 200. Everything depends on the shell's own
// age, which starts over with the loop, so the loop is seamless.
// M.y kind (0 peony, 1 willow, 2 ring, 3 mixed), M.z seed, M.w loop time. A: x, y, radius, opacity.
// B: shells, sparks, life (share of the loop), trail. C: fall, thickness, glow, brightness.
// D: spread x, spread y, crackle, rockets. E: glitter.
float fwEase(float t) { return (1.0 - exp(-3.4 * t)) / 0.96663; }
vec3 fireworksEl(vec3 col, vec2 p, vec4 M, vec4 A, vec4 B, vec4 C, vec4 D, vec4 E, vec3 c1, vec3 c2, vec3 c3) {
  vec3 em = vec3(0.0);
  float n = clamp(floor(B.x + 0.5), 1.0, 16.0);
  float life = clamp(B.z, 0.03, 0.95);
  float w0 = max(C.y, 0.05) * 0.0019;
  float w = max(w0, 0.75 / u_res.y);
  float thin = min(1.0, w0 / w);
  for (int i = 0; i < 16; i++) {
    float fi = float(i);
    if (fi >= n) break;
    vec2 h1 = hash22(vec2(fi * 3.7 + 1.3, M.z * 7.1 + 2.9));
    vec2 h2 = hash22(vec2(fi * 5.1 + 9.2, M.z * 3.3 + 4.7));
    float age = fract(M.w - (fi + 0.6 * h1.x) / n);
    // On a narrow canvas the shells are smaller, so a tall one holds a show, not one burst.
    float R = A.z * (0.7 + 0.55 * h2.x) * mix(1.0, min(1.0, u_aspect), 0.7);
    vec2 c = A.xy + vec2((fract(fi * 0.618034 + h1.y * 0.3 + M.z * 0.37) - 0.5) * D.x * u_aspect, (h2.y - 0.5) * D.y);
    float pick = fract(fi * 0.381966 + h2.x * 0.4 + M.z * 0.13);
    vec3 ca = pick < 0.34 ? c1 : pick < 0.67 ? c2 : c3;
    vec3 cb = pick < 0.34 ? c3 : pick < 0.67 ? c1 : c2;
    // The rocket climbing to where the shell will burst.
    float climb = min(0.1, life * 0.4);
    float up = (age - (1.0 - climb)) / climb;
    if (D.w > 0.0 && up > 0.0) {
      float e = 1.0 - (1.0 - up) * (1.0 - up);
      float y0 = max(c.y + 0.35, 0.62);
      float hy = mix(y0, c.y, e);
      float wob = 0.004 * sin(p.y * 60.0 + fi);
      float tail = 0.03 + 0.16 * (1.0 - up);
      float ry = clamp(p.y, hy, hy + tail);
      float back = (ry - hy) / tail;
      float d = length(vec2(p.x - c.x - wob * back, p.y - ry));
      float rw = w * 0.8;
      em += mix(vec3(1.0, 0.9, 0.7), ca, 0.35) * D.w * (exp(-d * d / (rw * rw)) + 0.12 * C.z * exp(-d / (rw * 7.0))) * (1.0 - back) * (1.0 - back) * smoothstep(0.0, 0.12, up) * (1.0 - 0.7 * up);
    }
    float t = age / life;
    if (t >= 1.0) continue;
    float kind = M.y > 2.5 ? (h1.y < 0.52 ? 0.0 : h1.y < 0.86 ? 1.0 : 2.0) : M.y;
    bool willow = kind > 0.5 && kind < 1.5;
    bool hoop = kind > 1.5;
    float g = hoop ? 0.0 : C.x * R * (willow ? 1.0 : 0.5);
    // Trails stretch as the sparks slow down, so a burst ends in long threads, not in dots.
    float tl = clamp(B.w * (willow ? 1.8 : hoop ? 0.4 : 1.0), 0.03, 1.0) * (0.75 + 1.1 * t);
    float gl = clamp(E.x + (willow ? 0.35 : 0.0), 0.0, 1.0);
    // The whole burst drifts down as it burns; each thread is a parabola on top of that.
    vec2 q = p - c - vec2(0.0, C.x * R * 0.22 * t * t);
    vec2 q0 = q;
    if (hoop) {
      // A ring seen at an angle.
      float a = (h2.y - 0.5) * 1.6;
      q = mat2(cos(a), -sin(a), sin(a), cos(a)) * q;
      q.y /= 0.42;
    }
    float r2 = dot(q0, q0) / (R * R);
    if (r2 > 5.0) continue;
    vec3 sh = vec3(0.0);
    // Bright and white as it opens, then its color, then going out.
    float fade = smoothstep(0.0, 0.03, t) * pow(1.0 - t, willow ? 0.7 : 1.0);
    float open = exp(-t * 16.0);
    // The sky and the smoke round it, lit by the burst.
    float smoke = clamp(0.8 + 1.1 * fbm(q0 / R * 1.1 + vec2(fi * 7.3, fi * 3.1 - t * 0.25), t * 2.0, 3, 0.5), 0.05, 2.0);
    sh += mix(ca, vec3(1.0), 0.6) * open * 1.1 * exp(-r2 * 34.0) + ca * C.z * 0.13 * exp(-r2 * 1.9) * (open * 2.2 + fade * 0.6 * smoke);
    float head = fwEase(t);
    float tail = fwEase(max(t - tl, 0.0));
    float span = max(head - tail, 1e-3);
    for (int l = 0; l < 4; l++) {
      if (hoop && l > 0 || r2 > 3.6) break;
      float fl = float(l);
      float share = l == 0 ? 1.0 : l == 1 ? 0.85 : l == 2 ? 0.62 : 0.34;
      float R1 = R * share;
      float cnt = max(5.0, floor(B.y * (0.35 + 0.65 * share) * (hoop ? 0.8 : 0.52) + 0.5));
      // How far along its flight (0 to 1) a spark passes this pixel, and the direction it left in.
      float Rm = R1 * 0.91;
      float hb = 2.0 * q.y * g + Rm * Rm;
      float u = 2.0 * dot(q, q) / max(hb + sqrt(max(hb * hb - 4.0 * g * g * dot(q, q), 0.0)), 1e-5);
      float s0 = clamp(sqrt(max(u, 0.0)), tail, head);
      float off = fract(fl * 0.37 + h1.x);
      float id0 = floor(atan(q.y - g * s0 * s0, q.x) / TAU * cnt + off);
      vec3 lc = l == 2 || l == 3 ? cb : ca;
      for (int k = -1; k <= 1; k++) {
        float id = id0 + float(k);
        vec2 hs = hash22(vec2(mod(id, cnt) + fl * 57.0 + 3.1, fi * 13.0 + M.z * 1.7 + 5.3));
        float an = (id + 0.5 + (hs.x - 0.5) * 0.75 - off) / cnt * TAU;
        vec2 dir = vec2(cos(an), sin(an));
        float rr = R1 * (hoop ? 0.985 + 0.015 * hs.y : 0.82 + 0.18 * hs.y);
        // Sparks go out one by one.
        float last = hoop ? 1.0 : 0.62 + 0.38 * hash22(hs * 91.7).x;
        float lit = 1.0 - smoothstep(last * 0.72, last, t);
        if (lit <= 0.0) continue;
        // The nearest point of its thread: two Newton steps along the parabola.
        float sq = s0 * Rm / rr;
        for (int j = 0; j < 2; j++) {
          vec2 tn = dir * rr + vec2(0.0, 2.0 * g * sq);
          sq = clamp(sq - dot(dir * rr * sq + vec2(0.0, g * sq * sq) - q, tn) / max(dot(tn, tn), 1e-6), tail, head);
        }
        vec2 dv = q - dir * rr * sq - vec2(0.0, g * sq * sq);
        if (hoop) dv.y *= 0.42;
        float d = length(dv);
        float back = clamp((head - sq) / span, 0.0, 1.0);
        // Threads start thin at the heart of the burst, where they are close together, and end in a point.
        float ww = w * (0.6 + 0.8 * hs.x) * (0.45 + 0.55 * smoothstep(0.0, 0.5, sq)) * (1.0 - 0.45 * back) * mix(0.55, 1.0, smoothstep(0.0, 0.07, back));
        float keep = pow(1.0 - back, 1.6) * (0.35 + 0.65 * smoothstep(0.0, 0.45, sq));
        float I = exp(-d * d / (ww * ww)) * keep * (1.0 + 1.6 * exp(-back * 14.0));
        // The trail glitters, and at the end the sparks crackle.
        if (gl > 0.0) {
          float sp = sq * 170.0 + hs.x * 37.0;
          float cell = abs(fract(sp) - 0.5) * 2.0;
          float gk = hash22(vec2(mod(id, cnt) + 7.0 * fl + 0.5, floor(sp) + fi * 3.0)).x;
          I *= mix(1.0, 0.35 + 5.0 * gk * gk * gk * (1.0 - cell * cell), gl * smoothstep(0.0, 0.12, back));
        }
        I += C.z * (0.05 * exp(-d / (w * 7.0)) + 0.025 * exp(-d / (w * 22.0))) * keep;
        if (D.z > 0.0) I *= mix(1.0, 2.2 * step(0.5, hash22(vec2(mod(id, cnt) + 31.0 * fl, floor(t * 46.0) + fi * 3.0)).x), D.z * smoothstep(0.42, 0.75, t));
        vec3 pc = mix(vec3(1.0, 0.97, 0.9), lc, smoothstep(-0.12, 0.2, back * 1.4 + t * 0.9));
        sh += pc * I * fade * lit * thin * (0.6 + 0.7 * hs.x);
      }
    }
    // Where many sparks cross, the light rounds off instead of burning out to a white disc.
    em += sh / (1.0 + 0.32 * max(sh.r, max(sh.g, sh.b)));
  }
  em *= C.w * A.w;
  return col + em / (1.0 + 0.22 * max(em.r, max(em.g, em.b)));
}
#endif

vec3 drawElements(vec3 col, vec2 pe, vec2 lp) {
  for (int i = 0; i < 6; i++) {
    if (i >= u_elCount) break;
    int t = int(u_elM[i].x + 0.5);
#ifdef EL_1
    if (t == 1) col = orbEl(col, lp, u_elA[i], u_elB[i], u_elC[i], u_elC1[i], u_elC2[i]);
#endif
#ifdef EL_2
    if (t == 2) col = sunEl(col, pe, u_elM[i].z, u_elA[i], u_elB[i], u_elC[i], u_elD[i], u_elE[i], u_elC1[i], u_elC2[i], u_elC3[i]);
#endif
#ifdef EL_3
    if (t == 3) col = holeEl(col, pe, u_elA[i], u_elB[i], u_elC[i], u_elD[i], u_elE[i], u_elC1[i], u_elC2[i], u_elC3[i]);
#endif
#ifdef EL_4
    if (t == 4) col = bubbleEl(col, pe, u_elM[i].z, u_elA[i], u_elB[i], u_elC[i], u_elD[i], u_elC1[i], u_elC2[i], u_elC3[i]);
#endif
#ifdef EL_5
    if (t == 5) col = lineEl(col, pe, int(u_elM[i].y + 0.5), u_elA[i], u_elB[i], u_elC[i], u_elD[i], u_elE[i], u_elF[i], u_elC1[i], u_elC2[i], u_elC3[i]);
#endif
#ifdef EL_6
    if (t == 6) col = haloEl(col, pe, u_elM[i].z, u_elA[i], u_elB[i], u_elC[i], u_elD[i], u_elC1[i], u_elC2[i], u_elC3[i]);
#endif
#ifdef EL_7
    if (t == 7) col = particlesEl(col, pe, u_elM[i].z, u_elM[i].w, u_elA[i], u_elB[i], u_elC[i], u_elD[i], u_elC1[i], u_elC2[i], u_elC3[i]);
#endif
#ifdef EL_8
    if (t == 8) col = beamsEl(col, pe, u_elM[i].z, u_elA[i], u_elB[i], u_elC[i], u_elD[i], u_elC1[i], u_elC2[i], u_elC3[i]);
#endif
#ifdef EL_9
    if (t == 9) col = blobEl(col, pe, u_elM[i].z, u_elM[i].w, u_elA[i], u_elB[i], u_elC[i], u_elD[i], u_elC1[i], u_elC2[i], u_elC3[i]);
#endif
#ifdef EL_10
    if (t == 10) col = planetEl(col, pe, u_elM[i], u_elA[i], u_elB[i], u_elC[i], u_elD[i], u_elE[i], u_elC1[i], u_elC2[i], u_elC3[i]);
#endif
#ifdef EL_11
    if (t == 11) col = sparksEl(col, pe, u_elM[i].z, u_elM[i].w, u_elA[i], u_elB[i], u_elC[i], u_elD[i], u_elE[i], u_elC1[i], u_elC2[i], u_elC3[i]);
#endif
#ifdef EL_12
    if (t == 12) col = streaksEl(col, pe, u_elM[i].z, u_elM[i].w, u_elA[i], u_elB[i], u_elC[i], u_elD[i], u_elE[i], u_elC1[i], u_elC2[i], u_elC3[i]);
#endif
#ifdef EL_13
    if (t == 13) col = obj3dEl(col, i, lp);
#endif
#ifdef EL_14
    if (t == 14) col = ringsEl(col, pe, u_elM[i].z, u_elA[i], u_elB[i], u_elC[i], u_elD[i], u_elE[i], u_elF[i], u_elC1[i], u_elC2[i], u_elC3[i]);
#endif
#ifdef EL_15
    if (t == 15) col = pillsEl(col, pe, u_elM[i], u_elA[i], u_elB[i], u_elC[i], u_elD[i], u_elE[i], u_elF[i], u_elC1[i], u_elC2[i], u_elC3[i]);
#endif
#ifdef EL_16
    if (t == 16) col = ribbonEl(col, pe, u_elM[i], u_elA[i], u_elB[i], u_elC[i], u_elD[i], u_elE[i], u_elF[i], u_elG[i], u_elC1[i], u_elC2[i], u_elC3[i]);
#endif
#ifdef EL_17
    if (t == 17) col = fireworksEl(col, pe, u_elM[i], u_elA[i], u_elB[i], u_elC[i], u_elD[i], u_elE[i], u_elC1[i], u_elC2[i], u_elC3[i]);
#endif
  }
  return col;
}

void main() {
  vec2 uv = vec2(gl_FragCoord.x / u_res.x, 1.0 - gl_FragCoord.y / u_res.y);
  // Fit (a canvas taller than square): the design is seen whole across the width, with more of
  // it above and below, instead of cut down to its middle (see Renderer.frameFit).
  vec2 p = (uv - 0.5) * vec2(u_aspect, 1.0) * u_fit;

  if (u_pixelate > 0.0) p = (floor(p / u_pixelate) + 0.5) * u_pixelate;

  // Glass sits in front of everything.
  Glass G;
  G.inside = 0.0;
  G.edge = 0.0;
  G.local = vec2(0.0);
#ifdef GLASS
  if (u_glassStyle > 0) {
    vec2 gm = glassMask(p);
    G = glassAt(p);
    G.disp *= gm.x;
    G.inside *= gm.x;
    vec2 bevel = maskBevel(p, gm.y);
    p += G.disp + bevel;
  }
#endif

  // Lens objects sit in front of the scene; everything behind them is refracted.
  vec2 lp = p;
#if defined(EL_1) || defined(EL_3)
  p += lensField(lp, false);
#endif
#ifdef EL_13
  p += obj3dField(lp, 1.0 / u_res.y);
#endif
  vec2 po = p;
  if (u_mirror.x > 0.5) p = mirrorP(p);

  if (u_kaleido.x >= 2.0) {
    vec2 d = p - u_center;
    float r = length(d);
    float seg = TAU / u_kaleido.x;
    float a = mod(atan(d.y, d.x) + u_kaleido.y, seg);
    a = abs(a - seg * 0.5);
    p = u_center + r * vec2(cos(a), sin(a));
  }
  vec2 pe = p;

  // Outside Curves mode the X and Y curves bend the design: raising a point of the X curve lifts
  // that column, moving a Y curve point right shifts that row.
  if (u_curveBend.x > 0.0 || u_curveBend.y > 0.0) {
    vec2 cu = vec2(p.x / u_aspect, p.y) / u_fit + 0.5;
    float bx = curveAt(curveIn(cu.x, u_curveFx.y, u_curveFx.z, u_curveFx3.x), 0.0);
    float by = curveAt(curveIn(cu.y, u_curveFx2.x, u_curveFx2.y, u_curveFx3.y), 1.0);
    if (u_curveFx2.z != 0.0) {
      bx += u_curveFx2.z * 0.2 * sin(TAU * u_curveFx2.w * cu.x - u_curveFx3.z);
      by += u_curveFx2.z * 0.2 * sin(TAU * u_curveFx2.w * cu.y - u_curveFx3.z + 1.7);
    }
    bx = (bx - u_curveBend.z) * u_curveFx.x * u_curveBend.x;
    by = (by - u_curveBend.w) * u_curveFx.w * u_curveBend.y;
    p += vec2(-by * u_aspect, bx);
  }

  if (u_swirl.x != 0.0) {
    vec2 d = p - u_center;
    float r = length(d);
    float fall = exp(-(r * r) / max(u_swirl.y * u_swirl.y, 1e-4));
    p = u_center + rot(u_swirl.x * fall) * d;
  }

  if (u_waves.x != 0.0) {
    vec2 dir = vec2(cos(u_waves.z), sin(u_waves.z));
    vec2 perp = vec2(-dir.y, dir.x);
    p += perp * u_waves.x * sin(dot(p, dir) * u_waves.y * TAU + u_waves.w);
  }

  if (u_ripple.x != 0.0) {
    vec2 d = p - u_center;
    float r = length(d);
    p += (d / max(r, 1e-4)) * u_ripple.x * sin(r * u_ripple.y * TAU - u_ripple.z);
  }

  // Burst: the design pushed out along thin, sharp spikes around the focus point (an ink splash).
  if (u_burst.x != 0.0) {
    vec2 d = p - u_center;
    vec2 cs = normalize(d + vec2(1e-6, 0.0));
    vec2 g;
    float lump = psrd(cs * 1.1 + u_seed * 0.37, u_evolve, g);
    float fine = psrd(cs * max(u_burst.y, 0.5) * 0.3 + u_seed * 0.37 + 4.1, u_evolve, g);
    float spike = pow(max(fine, 0.0), 1.0 + u_burst.z * 5.0);
    p = u_center + d / max(1.0 + u_burst.x * (0.35 * lump + 1.6 * spike), 0.1);
  }

  if (u_warp.x > 0.0 || u_warp.w > 0.0) {
    vec2 s = p * u_warp.y + u_drift + u_seed;
    // Stretch: long features along one direction (silk, flames, smoke).
    if (u_warpStretch.x > 0.0) {
      vec2 pr = rot(-u_warpStretch.y) * p;
      pr.x /= 1.0 + u_warpStretch.x * 5.0;
      s = pr * u_warp.y + u_drift + u_seed;
    }
    int oct = int(u_warp.z);
    vec2 q = vec2(fbm(s, u_evolve, oct, u_flow), fbm(s + vec2(5.2, 1.3), u_evolve, oct, u_flow));
    vec2 disp = q * u_warp.x;
    if (u_warp.w > 0.0) {
      vec2 r = vec2(fbm(s + 3.0 * q + vec2(1.7, 9.2), u_evolve, oct, u_flow),
                    fbm(s + 3.0 * q + vec2(8.3, 2.8), u_evolve, oct, u_flow));
      disp += r * u_warp.w;
    }
    p += disp;
  }

  vec2 d = p - u_center;
  vec2 dr = rot(-u_angle) * d;
  vec3 col;
  float tv;

  if (u_mode == 6 || u_mode == 10 || u_mode == 11) {
    vec3 lab = vec3(0.0);
    float wsum = 0.0, tsum = 0.0;
#ifdef STYLE_MODES
    vec2 pm = u_mode == 10 ? flowWarp(p) : p;
    // Retro: the first color is the ground; the others are soft blobs on it ([0] size, softness).
    float rr = 0.1 + 0.42 * u_style[0].x;
    float rk = mix(5.0, 1.3, u_style[0].y);
#else
    vec2 pm = p;
#endif
    for (int i = 0; i < 16; i++) {
      if (i >= u_meshCount) break;
      vec2 dd = pm - u_meshPos[i];
#ifdef STYLE_MODES
      float w = u_mode == 11 ? (i == 0 ? 0.22 : 6.0 * exp(-pow(length(dd) / rr, rk)))
        : 1.0 / (pow(dot(dd, dd), u_meshPow) + 1e-7);
#else
      float w = 1.0 / (pow(dot(dd, dd), u_meshPow) + 1e-7);
#endif
      float ti = curveAt(wrapT(u_meshT[i] + u_offset), 2.0);
      lab += w * linToOklab(gradAt(ti));
      wsum += w;
      tsum += w * ti;
    }
    col = max(oklabToLin(lab / wsum), 0.0);
    tv = tsum / wsum;
#ifdef STYLE_MODES
#if !defined(STYLE_ONLY) || STYLE_ONLY == 13
  } else if (u_mode == 13) {
    col = watercolor(p, tv);
#endif
#if !defined(STYLE_ONLY) || STYLE_ONLY == 17
  } else if (u_mode == 17) {
    col = oceanView(p, tv);
#endif
#if !defined(STYLE_ONLY) || STYLE_ONLY == 20
  } else if (u_mode == 20) {
    col = reliefView(p, tv);
#endif
#if !defined(STYLE_ONLY) || STYLE_ONLY == 21
  } else if (u_mode == 21) {
    col = paperView(p, tv);
#endif
#if !defined(STYLE_ONLY) || STYLE_ONLY == 22
  } else if (u_mode == 22) {
    col = sheetView(p, tv);
#endif
#if !defined(STYLE_ONLY) || STYLE_ONLY == 23
  } else if (u_mode == 23) {
    col = grungeView(p, tv);
#endif
#if !defined(STYLE_ONLY) || STYLE_ONLY == 24
  } else if (u_mode == 24) {
    col = analogView(p, tv);
#endif
#if !defined(STYLE_ONLY) || STYLE_ONLY == 25
  } else if (u_mode == 25) {
    col = ditherView(p, tv);
#endif
#if !defined(STYLE_ONLY) || STYLE_ONLY == 26
  } else if (u_mode == 26) {
    col = linefieldView(p, tv);
#endif
#if !defined(STYLE_ONLY) || STYLE_ONLY == 27
  } else if (u_mode == 27) {
    col = bloomsView(p, tv);
#endif
#if !defined(STYLE_ONLY) || STYLE_ONLY == 28
  } else if (u_mode == 28) {
    col = flameView(p, tv);
#endif
#if !defined(STYLE_ONLY) || STYLE_ONLY == 29
  } else if (u_mode == 29) {
    col = duneView(p, tv);
#endif
#if !defined(STYLE_ONLY) || STYLE_ONLY == 30
  } else if (u_mode == 30) {
    col = stormView(p, tv);
#endif
#if !defined(STYLE_ONLY) || STYLE_ONLY == 31
  } else if (u_mode == 31) {
    col = afterlightView(p, tv);
#endif
#if !defined(STYLE_ONLY) || STYLE_ONLY == 32
  } else if (u_mode == 32) {
    col = gardenView(p, tv);
#endif
#endif
  } else {
    float t;
    if (u_mode == 0) {
      // A linear gradient is a fill: it spans the canvas, whatever the framing (u_fit).
      float e = (abs(u_aspect * cos(u_angle)) + abs(sin(u_angle))) * u_fit;
      t = 0.5 + dr.x / (e * u_zoom);
    } else if (u_mode == 1) {
      t = length(d) / (u_zoom * 0.5 * length(vec2(u_aspect, 1.0)));
      // Focal point: the inner colors shift toward one side, like light falling on a ball.
      if (u_focal.x != 0.0 || u_focal.y != 0.0) {
        vec2 f = u_focal;
        vec2 q = d / (u_zoom * 0.5 * length(vec2(u_aspect, 1.0))) - f;
        float a = 1.0 - dot(f, f);
        float qf = dot(q, f);
        t = (qf + sqrt(max(qf * qf + a * dot(q, q), 0.0))) / a;
      }
    } else if (u_mode == 2) {
      float a = atan(dr.y, dr.x);
      t = u_wrap == 2 ? abs(a) / PI : a / TAU + 0.5;
    } else if (u_mode == 3) {
      t = (abs(dr.x) + abs(dr.y)) / (u_zoom * 0.5 * (u_aspect + 1.0));
    } else if (u_mode == 4) {
      float a = atan(dr.y, dr.x);
      t = (u_wrap == 2 ? abs(a) / PI : a / TAU + 0.5) + length(d) * u_twist / u_zoom;
    } else if (u_mode == 5) {
      // Curves are laid across the canvas, like a linear gradient: they span it whatever the framing.
      vec2 cu = vec2(dr.x / (u_aspect * u_zoom * u_fit), dr.y / (u_zoom * u_fit)) + 0.5;
      float cx = curveAt(curveIn(cu.x, u_curveFx.y, u_curveFx.z, u_curveFx3.x), 0.0);
      float cy = curveAt(curveIn(cu.y, u_curveFx2.x, u_curveFx2.y, u_curveFx3.y), 1.0);
      if (u_curveFx2.z != 0.0) {
        cx += u_curveFx2.z * 0.2 * sin(TAU * u_curveFx2.w * cu.x - u_curveFx3.z);
        cy += u_curveFx2.z * 0.2 * sin(TAU * u_curveFx2.w * cu.y - u_curveFx3.z + 1.7);
      }
      cx = clamp(0.5 + (cx - 0.5) * u_curveFx.x, 0.0, 1.0);
      cy = clamp(0.5 + (cy - 0.5) * u_curveFx.w, 0.0, 1.0);
      if (u_combine == 0) t = mix(cx, cy, u_balance);
      else if (u_combine == 1) t = cx * cy;
      else if (u_combine == 2) t = 1.0 - (1.0 - cx) * (1.0 - cy);
      else if (u_combine == 3) t = max(cx, cy);
      else if (u_combine == 4) t = min(cx, cy);
      else if (u_combine == 5) t = abs(cx - cy);
      else if (u_combine == 6) t = cx + cy;
      else if (u_combine == 7) t = cx < 0.5 ? 2.0 * cx * cy : 1.0 - 2.0 * (1.0 - cx) * (1.0 - cy);
      else if (u_combine == 8) t = cy < 0.5 ? 2.0 * cx * cy : 1.0 - 2.0 * (1.0 - cx) * (1.0 - cy);
      else if (u_combine == 9) t = cy < 0.5 ? cx - (1.0 - 2.0 * cy) * cx * (1.0 - cx) : cx + (2.0 * cy - 1.0) * (sqrt(max(cx, 0.0)) - cx);
      else t = cx + cy - 2.0 * cx * cy;
#ifdef STYLE_MODES
#if !defined(STYLE_ONLY) || STYLE_ONLY == 8
    } else if (u_mode == 8) {
      t = skyT(p);
#endif
#if !defined(STYLE_ONLY) || STYLE_ONLY == 9
    } else if (u_mode == 9) {
      t = auroraT(p);
#endif
#if !defined(STYLE_ONLY) || STYLE_ONLY == 12
    } else if (u_mode == 12) {
      t = mistT(p);
#endif
#if !defined(STYLE_ONLY) || STYLE_ONLY == 14
    } else if (u_mode == 14) {
      t = silkT(p);
#endif
#if !defined(STYLE_ONLY) || STYLE_ONLY == 15
    } else if (u_mode == 15) {
      t = skylineT(p);
#endif
#if !defined(STYLE_ONLY) || STYLE_ONLY == 16
    } else if (u_mode == 16) {
      t = poolsT(p);
#endif
#if !defined(STYLE_ONLY) || STYLE_ONLY == 18
    } else if (u_mode == 18) {
      t = seascapeT(p);
#endif
#if !defined(STYLE_ONLY) || STYLE_ONLY == 19
    } else if (u_mode == 19) {
      t = foldsT(p);
#endif
#endif
    } else {
      t = 0.5 + 0.9 * fbm(d / u_zoom * u_noiseScale + u_seed + vec2(3.1, 7.7), u_evolve, u_noiseDetail, u_flow);
    }
    float s = curveAt(wrapT(t * u_repeat + u_offset), 2.0);
    tv = s;
    if (u_bands >= 2.0) s = bandT(s);
    col = gradAt(s);
  }

  // Layers placed behind the glass: refracted by glass and lenses, optionally warped too.
#ifdef SPRITES_BEHIND
  for (int i = 0; i < 2; i++) {
    if (abs(u_sprB[i].w - 1.0) > 0.5) continue;
    vec4 sc = spriteSample(i, u_sprC[i].y > 0.5 ? p : po);
    if (sc.a * u_sprB[i].z <= 0.0) continue;
    col = srgbToLin(spriteOver(i, linToSrgb(clamp(col, 0.0, 1.0)), sc));
  }
#endif

  // Drawn shapes sit on the background, behind the objects (and refracted by glass and lenses).
#ifdef SHAPES
  if (u_shapeCount > 0) col = drawShapes(col, po, 1.0 / u_res.y);
#endif

#ifdef ELEMENTS
  if (u_elCount > 0) col = drawElements(col, pe, lp);
#endif

#ifdef GLASS
  if (u_glassStyle > 0 && u_glassStyle != 10 && G.inside > 0.0) {
    bool oneD = u_glassStyle <= 3 || u_glassStyle == 11;
    float directional = oneD ? G.local.x * 0.9 : dot(G.local, vec2(-0.75, -0.75));
    float hl = pow(clamp(G.edge, 0.0, 1.0), 10.0) * 0.8;
    vec3 gc = col * (1.0 + u_glassB.x * (directional + hl - 0.1));
    gc *= 1.0 - u_glassB.y * smoothstep(0.55, 1.0, G.edge) * 0.8;
    if (u_glassStyle == 11) {
      // A hairline where two reeds meet: faint over the dark, bright where it crosses light.
      float px = (1.0 - G.edge) * 0.5 * u_res.y / max(u_glassA.y, 1.0);
      gc += max(u_glassB.x, 0.0) * exp(-px * px * 0.8) * (col * 1.6 + vec3(0.02));
    }
    if (u_glassStyle == 7) {
      vec2 sp = G.local * 2.0 - vec2(-0.38, -0.42);
      gc += max(u_glassB.x, 0.0) * 0.9 * exp(-dot(sp, sp) * 26.0);
    }
    col = mix(col, gc, clamp(G.inside, 0.0, 1.0));
  }
#endif

  outColor = vec4(max(col, 0.0), tv);
}`;

  static POST = Renderer.COMMON + `
out vec4 outColor;
uniform sampler2D u_scene;
uniform vec2 u_res;
uniform float u_aspect;
uniform float u_fit;
uniform float u_unit;
uniform float u_phase;
uniform float u_frame;
uniform float u_lodMax;
uniform float u_sceneLod; // how many halvings smaller the scene was drawn (blurred designs)
uniform vec2 u_centerUv;
uniform float u_chroma;
uniform float u_soft;
uniform vec3 u_glow;
uniform vec4 u_adj;       // exposure, contrast, brightness, saturation
uniform vec2 u_adj2;      // hue, temperature
uniform vec4 u_grain;     // amount, size, mono, _
uniform int u_grainBlend;
uniform vec4 u_glitter;   // density, spacing, size, rays
uniform vec4 u_glitter2;  // tint, twinkle speed, brightness, flicker depth
uniform vec4 u_glitter3;  // size variation, angle, _, _
uniform int u_glitterShape;
uniform vec3 u_glitterColor;
uniform int u_patCount;
uniform int u_patType[4];
uniform int u_patBlend[4];
uniform vec4 u_patA[4];   // scale, aspect, weight, opacity
uniform vec4 u_patB[4];   // rotation, offsetX, offsetY, fade
uniform vec4 u_patC[4];   // subdivisions, minor opacity, dash, glow
uniform vec4 u_patD[4];   // horizon, scrollX, scrollY, _
uniform vec4 u_patE[4];   // warp amount, warp size, warp phase, _
uniform vec3 u_patColor[4];
#ifdef SHADOWS
uniform int u_shCount;
uniform int u_shType[6];
uniform vec4 u_shA[6];    // x, y (0-1, down), size (share of the height), rotation
uniform vec4 u_shB[6];    // blur (share of the height), darkness, sway (radians), wind phase
uniform vec4 u_shC[6];    // seed, count, spread, skew
uniform vec4 u_shD[6];    // shape kind (a stamp's layer), leaf width (a stamp's pivot), _, _
uniform mediump sampler2DArray u_shStamps; // detailed silhouettes and your pictures (red: coverage)
uniform vec3 u_shColor;   // the color of full shadow (the picture is multiplied toward it)
uniform vec4 u_shLight;   // lit areas: tint, amount
#endif
uniform int u_dotsOn;
uniform int u_dotsLayout;
uniform int u_dotsShape;
uniform int u_dotsColorMode;
uniform int u_dotsBlend;
uniform vec4 u_dotsA;     // spacing, aspect, size, size variation
uniform vec4 u_dotsB;     // jitter, rotation, offsetX, offsetY
uniform vec4 u_dotsC;     // opacity, softness, halftone, fade
uniform vec4 u_dotsD;     // flicker, flicker speed, wave, wave phase
uniform vec4 u_dotsE;     // density, matte, wave frequency, invert halftone
uniform vec2 u_dotsScroll;
uniform vec4 u_dotsW;     // warp amount, warp size, warp phase, _
uniform vec4 u_dotsF;     // wave edge: side (0 off, 1 dots below, 2 above), level, height, detail
uniform vec2 u_dotsG;     // wave edge: phase (whole turns per loop), softness
uniform vec3 u_dotsColor;
uniform vec4 u_dotsPaper; // the color between the dots (a print's paper), on
uniform vec4 u_vignette;  // amount, softness, shape (0 round, 1 frame), frame roundness
uniform vec2 u_dither;    // levels, scale
uniform vec3 u_stipple;   // amount, dot size, contrast
#ifdef CRT
uniform vec4 u_crt;       // amount, mask pitch (device px), scanlines, glow
uniform vec4 u_crt2;      // color fringe, curvature, moire, rolling bar
uniform vec2 u_crt3;      // scanline spacing (device px), 1 / the mask's mean (keeps the brightness)
uniform int u_crtMask;    // 0 shadow mask (dots), 1 aperture grille, 2 slot mask, 3 LCD
#endif
uniform vec2 u_blur;      // radius (px), focus falloff
uniform vec3 u_motion;    // motion blur: half-length (px), direction
uniform vec3 u_motion2;   // motion blur kind (0 line, 1 zoom, 2 spin), its center (uv)
uniform vec4 u_split;     // shadow tint ab, highlight tint ab (OKLab)
uniform vec2 u_split2;    // amount, balance
uniform float u_elDisp;   // any orb dispersion

uint pcg(uint v) {
  uint s = v * 747796405u + 2891336453u;
  uint w = ((s >> ((s >> 28u) + 4u)) ^ s) * 277803737u;
  return (w >> 22u) ^ w;
}
vec4 hash4(ivec2 c, uint seed) {
  uint a = pcg(uint(c.x) * 1597334677u ^ pcg(uint(c.y) + seed));
  uint b = pcg(a);
  uint d = pcg(b);
  uint e = pcg(d);
  return vec4(uvec4(a, b, d, e)) / 4294967295.0;
}

#ifdef TEXTURE
// ---- Texture over everything: paper, crumpled paper, scratches, dust, old film, canvas, plaster.
// Worked out per pixel at 1080p pixel units (pp), so a texture looks the same at any export size.
uniform vec4 u_tex;    // type, amount, scale, seed
uniform vec4 u_tex2;   // marks (0 light, 1 dark, 2 both), tint, light angle (radians), frame
uniform vec2 u_tex3;   // where it has moved to (drift and shake, 1080p pixels)
uniform vec3 u_texColor;
#ifdef TEXMAP
uniform sampler2D u_texMap; // the texture, drawn once (TEXFIELD) for this size and these settings
#endif

float tH(vec2 c, uint s) {
  ivec2 i = ivec2(floor(c)) + 65536;
  return float(pcg(uint(i.x) * 1597334677u ^ pcg(uint(i.y) + s))) / 4294967295.0;
}
vec2 tH2(vec2 c, uint s) { return vec2(tH(c, s), tH(c, s + 911u)); }
float tNoise(vec2 p, uint s) {
  vec2 i = floor(p), f = fract(p);
  f = f * f * (3.0 - 2.0 * f);
  return mix(mix(tH(i, s), tH(i + vec2(1.0, 0.0), s), f.x), mix(tH(i + vec2(0.0, 1.0), s), tH(i + vec2(1.0, 1.0), s), f.x), f.y);
}
float tFbm(vec2 p, uint s, int oct) {
  float a = 0.5, v = 0.0, n = 0.0;
  for (int i = 0; i < 5; i++) {
    if (i >= oct) break;
    v += a * tNoise(p, s + uint(i) * 101u);
    n += a;
    p = p * 2.03 + vec2(17.1, 9.7);
    a *= 0.5;
  }
  return v / n;
}
// Scratches: straight, slightly bent segments, one or none per cell, around a main direction
// (spread: how far they turn from it), length up to the cell size, width w pixels.
float tScratches(vec2 q, float cell, float p, float ang, float spread, float w, uint s) {
  vec2 ci = floor(q / cell);
  float acc = 0.0;
  for (int j = -1; j <= 1; j++) {
    for (int i = -1; i <= 1; i++) {
      vec2 id = ci + vec2(float(i), float(j));
      vec4 h = vec4(tH2(id, s), tH2(id, s + 57u));
      if (h.z > p) continue;
      vec2 ctr = (id + h.xy) * cell;
      float a = ang + (fract(h.w * 17.3) - 0.5) * spread;
      vec2 dir = vec2(cos(a), sin(a));
      vec2 d = q - ctr;
      float half_ = cell * (0.15 + 0.85 * h.w) * 0.5;
      float along = dot(d, dir);
      float bend = (fract(h.x * 31.7) - 0.5) * 0.004 * along * along / max(half_, 1.0);
      float across = dot(d, vec2(-dir.y, dir.x)) - bend;
      float t = along / half_;
      if (abs(t) > 1.0) continue;
      float ww = w * (0.6 + 0.8 * fract(h.y * 7.1)) * (1.0 - 0.5 * t * t);
      float v = exp(-across * across / (ww * ww)) * (1.0 - t * t) * (0.45 + 0.55 * fract(h.z * 13.1 + h.w));
      acc = max(acc, v);
    }
  }
  return acc;
}
// Specks: in cells of size cell, one speck with chance p, radius between r0 and r1 (pixels); sgn
// tells light ones from dark ones.
float tSpecks(vec2 q, float cell, float p, float r0, float r1, uint s, out float sgn) {
  vec2 ci = floor(q / cell);
  float acc = 0.0;
  sgn = 0.0;
  for (int j = -1; j <= 1; j++) {
    for (int i = -1; i <= 1; i++) {
      vec2 id = ci + vec2(float(i), float(j));
      vec4 h = vec4(tH2(id, s), tH2(id, s + 77u));
      if (h.z > p) continue;
      vec2 ctr = (id + 0.15 + 0.7 * h.xy) * cell;
      float r = mix(r0, r1, pow(h.w, 4.0));
      vec2 d = q - ctr;
      // Bigger specks a little irregular, like real dust.
      float rr = r * (1.0 + min(r * 0.04, 0.18) * sin(atan(d.y, d.x) * 2.0 + h.x * 20.0));
      float v = (1.0 - smoothstep(rr - 0.55, rr + 0.55, length(d))) * min(1.0, 0.45 + r * 0.35);
      if (v > acc) { acc = v; sgn = fract(h.w * 13.7 + h.x * 3.1); }
    }
  }
  return acc;
}
// Hairs: short thin curls, in cells.
float tHairs(vec2 q, float cell, float p, uint s) {
  vec2 ci = floor(q / cell);
  float acc = 0.0;
  for (int j = -1; j <= 1; j++) {
    for (int i = -1; i <= 1; i++) {
      vec2 id = ci + vec2(float(i), float(j));
      vec4 h = vec4(tH2(id, s), tH2(id, s + 31u));
      if (h.z > p) continue;
      vec2 ctr = (id + h.xy) * cell;
      float R = cell * (0.06 + 0.14 * h.w);
      vec2 d = q - ctr;
      float a = atan(d.y, d.x);
      float span = 0.7 + 1.3 * fract(h.w * 7.3);
      float da = abs(mod(a - h.x * TAU + PI, TAU) - PI);
      float wob = R * 0.12 * sin(a * 3.0 + h.y * 9.0);
      float v = exp(-pow(length(d) - R - wob, 2.0) / 0.22) * (1.0 - smoothstep(span * 0.6, span, da));
      acc = max(acc, v);
    }
  }
  return acc;
}
// Voronoi facets, each a low tent around its point: x, y its slope, z the distance to its edge.
vec3 tFacets(vec2 q, uint s) {
  vec2 ip = floor(q), fp = fract(q);
  float d1 = 8.0, d2 = 8.0;
  vec2 id1 = vec2(0.0), r1 = vec2(0.0);
  for (int j = -1; j <= 1; j++) {
    for (int i = -1; i <= 1; i++) {
      vec2 o = vec2(float(i), float(j));
      vec2 r = o + 0.1 + 0.8 * tH2(ip + o, s) - fp;
      float d = dot(r, r);
      if (d < d1) { d2 = d1; d1 = d; id1 = ip + o; r1 = r; } else if (d < d2) d2 = d;
    }
  }
  vec2 tilt = tH2(id1, s + 3u) - 0.5;
  return vec3(tilt * 0.7 + r1 / (length(r1) + 0.25) * 0.35, sqrt(d2) - sqrt(d1));
}
// Value noise looked at from two angles, so its grid never shows.
float tSmooth(vec2 p, uint s) { return 0.5 * (tNoise(p, s) + tNoise(rot(0.7) * p + 31.4, s + 3u)); }
// Ice crystals: in cells of size cell, one with chance p. Six arms (each its own length) with fine
// barbs leaving them at 60 degrees toward the tip, shorter toward it, like frost feathers on glass.
float tCrystals(vec2 q, float cell, float p, uint s) {
  vec2 ci = floor(q / cell);
  float acc = 0.0;
  for (int j = -1; j <= 1; j++) {
    for (int i = -1; i <= 1; i++) {
      vec2 id = ci + vec2(float(i), float(j));
      vec4 h = vec4(tH2(id, s), tH2(id, s + 31u));
      if (h.z > p) continue;
      vec2 d = q - (id + 0.2 + 0.6 * h.xy) * cell;
      float R = cell * (0.4 + 0.75 * h.w);
      float r = length(d);
      if (r > R) continue;
      // Fold the angle into one 60-degree sector: one arm stands for all six.
      float a = atan(d.y, d.x) - h.x * 6.2832;
      float k = floor(a / 1.0471976 + 0.5);
      float aa = a - k * 1.0471976;
      vec2 l = r * vec2(cos(aa), sin(aa));
      float arm = R * (0.45 + 0.55 * fract(sin((k + 7.0) * 12.9898 + h.y * 78.233) * 43758.5453));
      if (l.x > arm + 1.5) continue;
      float tip = clamp(l.x / arm, 0.0, 1.0);
      float spine = exp(-l.y * l.y / 0.5) * (1.0 - 0.55 * tip) * step(l.x, arm);
      float sp = 2.6 + 2.6 * h.w;
      float v = abs(l.y);
      float u0 = l.x - v * 0.5774;
      float du = u0 - sp * floor(u0 / sp + 0.5);
      float len = (arm - u0) * 0.42;
      float barb = exp(-pow(du * 0.866, 2.0) / 0.35) * step(0.0, u0) * step(u0, arm) * step(v * 1.1547, len) * (0.75 - 0.4 * tip);
      acc = max(acc, max(spine, barb) * (0.55 + 0.45 * h.y));
    }
  }
  return acc;
}

/** The texture at pp: relief (-1..1, soft light), light marks and dark marks (0..1). */
void textureAt(vec2 pp, out float relief, out float lightM, out float darkM) {
  int type = int(u_tex.x + 0.5);
  float sc = max(u_tex.z, 0.2);
  vec2 q = pp / sc;
  uint s = uint(u_tex.w) * 7919u + 1u;
  uint fs = s + uint(u_tex2.w) * 104729u;
  // With flicker, dust and film scatter only their marks anew; any other texture boils whole.
  if (type != 4 && type != 5) s = fs;
  vec2 L = vec2(cos(u_tex2.z), sin(u_tex2.z));
  relief = 0.0;
  lightM = 0.0;
  darkM = 0.0;
  float sg;
  if (type == 1) {
    // Paper: a fine tooth, fibres in every direction and a soft, faint mottling.
    float tooth = tSmooth(q * 0.7, s) - 0.5;
    float grain = tSmooth(q * 0.25, s + 1u) - 0.5;
    float fib = tScratches(q, 34.0, 0.55, 0.0, 6.3, 0.45, s + 9u) * 0.6 + tScratches(q + 11.0, 18.0, 0.4, 1.0, 6.3, 0.35, s + 12u) * 0.4;
    float mottle = tFbm(rot(0.5) * q / 110.0, s + 20u, 3) - 0.5;
    relief = tooth * 0.5 + grain * 0.45 + mottle * 0.55 + fib * 0.3;
  } else if (type == 2) {
    // Crumpled paper: facets of three sizes that each catch the light their own way, with creases.
    vec3 a = tFacets(q / 260.0, s);
    vec3 b = tFacets(rot(0.9) * q / 110.0 + 13.7, s + 40u);
    vec3 c = tFacets(rot(2.1) * q / 46.0 + 5.1, s + 80u);
    vec2 n = a.xy * 1.0 + b.xy * 0.6 + c.xy * 0.35;
    float cr = (1.0 - smoothstep(0.0, 0.03, a.z)) * 0.5 + (1.0 - smoothstep(0.0, 0.045, b.z)) * 0.3 + (1.0 - smoothstep(0.0, 0.06, c.z)) * 0.15;
    relief = dot(n, L) * 1.4 - cr * 0.5 + (tSmooth(q * 0.7, s + 2u) - 0.5) * 0.25 + (tFbm(q / 300.0, s + 6u, 2) - 0.5) * 0.4;
    lightM = cr * 0.25 * smoothstep(-0.1, 0.4, dot(n, L));
  } else if (type == 3) {
    // Scratches: fine hairlines across scuffed patches, and a few long deep ones.
    float scuff = smoothstep(0.4, 0.75, tFbm(q / 180.0, s + 3u, 3));
    float fine = max(max(tScratches(q, 48.0, 0.85, 0.6, 0.5, 0.38, s), tScratches(q + 31.0, 36.0, 0.7, 2.3, 0.9, 0.35, s + 4u)), tScratches(q + 17.0, 26.0, 0.6, 0.65, 0.3, 0.32, s + 6u) * scuff) * (0.25 + 0.9 * scuff);
    float deep = max(tScratches(q, 260.0, 0.45, 0.5, 0.4, 0.7, s + 8u), tScratches(q + 97.0, 200.0, 0.3, 2.4, 0.6, 0.6, s + 12u));
    float sp = tSpecks(q, 30.0, 0.08, 0.4, 1.4, s + 16u, sg);
    lightM = clamp(fine * 0.75 + deep * 0.9 + sp * step(0.5, sg) * 0.7, 0.0, 1.0);
    darkM = clamp(tScratches(q + 53.0, 150.0, 0.35, 0.9, 0.9, 0.6, s + 21u) * 0.8 + sp * step(sg, 0.5) * 0.6, 0.0, 1.0);
    relief = (tSmooth(q * 0.6, s + 2u) - 0.5) * 0.2 + (scuff - 0.3) * 0.2;
  } else if (type == 4) {
    // Dust: specks big and small, a few hairs, faint smudges.
    float a = tSpecks(q, 26.0, 0.24, 0.45, 3.2, fs, sg);
    float sg2;
    float a2 = tSpecks(q + 7.3, 11.0, 0.08, 0.4, 0.9, fs + 50u, sg2);
    float hair = tHairs(q, 220.0, 0.3, fs + 90u);
    float sm = tFbm(q / 160.0, s + 5u, 3) - 0.5;
    lightM = clamp(a * step(0.4, sg) + a2 * step(0.3, sg2) * 0.8 + hair * step(0.5, fract(sg * 7.0)) * 0.8, 0.0, 1.0);
    darkM = clamp(a * step(sg, 0.4) + a2 * step(sg2, 0.3) * 0.8 + hair * 0.6, 0.0, 1.0);
    relief = sm * 0.4 + (tSmooth(q * 0.8, s + 6u) - 0.5) * 0.15;
  } else if (type == 5) {
    // Old film: vertical scratches that jump between frames, dust, hairs and a flicker.
    float sc0 = 0.0;
    float W = u_res.x / u_unit / sc;
    for (int k = 0; k < 7; k++) {
      vec2 h = tH2(vec2(float(k), u_tex2.w), s + 13u);
      if (h.y > 0.75) continue;
      float x = h.x * W + 2.5 * sin(q.y / 190.0 + h.x * 40.0);
      float wv = 0.6 + 1.4 * fract(h.y * 9.1);
      float run = smoothstep(0.3, 0.55, tNoise(vec2(float(k) * 3.0 + u_tex2.w * 0.61, q.y / 260.0), s + uint(k)));
      sc0 += exp(-pow(q.x - x, 2.0) / (wv * wv)) * run * (0.55 + 0.45 * h.y);
    }
    float a = tSpecks(q, 36.0, 0.12, 0.5, 3.4, fs + 7u, sg);
    float hair = tHairs(q, 300.0, 0.22, fs + 40u);
    lightM = clamp(sc0 + a * step(0.45, sg) + hair * 0.7, 0.0, 1.0);
    darkM = clamp(sc0 * 0.6 + a * step(sg, 0.45) + hair * 0.6, 0.0, 1.0);
    float flick = (tH(vec2(u_tex2.w, 3.0), s + 17u) - 0.5) * 0.45;
    relief = flick + (tFbm(q / 320.0 + u_tex2.w * 0.37, s + 19u, 2) - 0.5) * 0.45 + (tSmooth(q * 0.8, fs + 3u) - 0.5) * 0.15;
  } else if (type == 6) {
    // Canvas: threads woven over and under, each a little uneven.
    float P = 5.0;
    vec2 c = q / P;
    vec2 f = fract(c) - 0.5;
    float par = mod(floor(c.x) + floor(c.y), 2.0);
    float warp = cos(f.x * PI), weft = cos(f.y * PI);
    float th = (par > 0.5 ? warp : weft) * (0.82 + 0.36 * tNoise(c * vec2(1.0, 0.1) + par * 9.0, s));
    float lit = (par > 0.5 ? -f.x * L.x : -f.y * L.y) * 1.2;
    relief = (th - 0.62) * 1.1 + lit * 0.45 + (tFbm(q / 60.0, s + 3u, 2) - 0.5) * 0.4;
  } else if (type == 7) {
    // Plaster: soft clouds of tone, trowel strokes and small pits.
    float big = tFbm(q / 220.0, s, 4) - 0.5;
    float mid = tFbm(rot(0.4) * q / 26.0, s + 5u, 3) - 0.5;
    float trowel = tFbm(rot(0.6) * q * vec2(0.004, 0.022), s + 9u, 2) - 0.5;
    float pit = tSpecks(q, 16.0, 0.22, 0.5, 1.8, s + 30u, sg);
    relief = big * 0.9 + mid * 0.55 + trowel * 0.6 - pit * 0.25 + (tSmooth(q * 0.8, s + 2u) - 0.5) * 0.2;
    darkM = pit * 0.55;
  } else if (type == 8) {
    // Folded: a pebbled, embossed paper, folded once down and twice across. Each fold is a soft
    // ridge with a worn, whitish line along it where the ink has cracked, and a few flecks.
    vec3 f = tFacets(q / 7.0, s + 5u);
    relief = dot(f.xy, L) * 0.7 + (tSmooth(q * 0.35, s + 2u) - 0.5) * 0.3 + (tFbm(q / 240.0, s + 6u, 3) - 0.5) * 0.35;
    vec2 WH = u_res / u_unit / sc;
    vec2 hh = tH2(vec2(3.0, 7.0), s + 61u);
    float fx = WH.x * (0.42 + 0.22 * hh.x);
    float fy1 = WH.y * (0.36 + 0.1 * hh.y), fy2 = WH.y * (0.68 + 0.08 * fract(hh.x * 7.3));
    float worn = 0.0;
    float edge = 0.0;
    for (int k = 0; k < 3; k++) {
      float dd = k == 0 ? q.x - fx : q.y - (k == 1 ? fy1 : fy2);
      float along = k == 0 ? q.y : q.x;
      dd += 1.5 * sin(along / 140.0 + float(k) * 2.0);
      // One side of the ridge faces the light, the other turns away.
      vec2 nrm = k == 0 ? vec2(sign(dd), 0.0) : vec2(0.0, sign(dd));
      edge += exp(-abs(dd) / 4.0) * dot(nrm, L) * 0.7;
      float wear = smoothstep(0.35, 0.8, tNoise(vec2(along / 22.0, float(k) * 9.0), s + 70u));
      worn = max(worn, exp(-dd * dd / 1.1) * (0.2 + 0.55 * wear));
      float sgk;
      float fl = tSpecks(vec2(dd * 3.0, along), 14.0, 0.25, 0.4, 1.6, s + 90u + uint(k), sgk);
      worn = max(worn, fl * exp(-dd * dd / 30.0) * 0.9);
    }
    relief += edge;
    lightM = clamp(worn, 0.0, 1.0);
    float sgd;
    darkM = tSpecks(q, 40.0, 0.06, 0.4, 1.2, s + 120u, sgd) * 0.5;
  } else if (type == 9) {
    // Frost creeping in from the edges of the frame: a frosted veil thickest at the edges, ice
    // crystals with feathered arms, fine needles of rime between them, and glints.
    vec2 WH = u_res / u_unit / sc;
    vec2 fq = (pp - u_tex3) / sc;
    vec2 e2 = min(fq, WH - fq) / WH.y;
    float ed = min(e2.x, e2.y);
    float wob = (tFbm(fq / 160.0, s + 4u, 3) - 0.5) * 0.3;
    float cover = max(smoothstep(0.36, 0.0, ed + wob), 0.1);
    float veil = cover * cover * (0.45 + 0.55 * tFbm(q / 70.0, s + 8u, 4));
    float cr = max(tCrystals(q, 46.0, 0.85 * cover, s + 20u), tCrystals(q + 23.0, 22.0, 0.7 * cover, s + 23u) * 0.8);
    float rime = tScratches(q, 8.0, 0.75 * cover, 0.0, 6.3, 0.4, s + 40u) * cover;
    float gl = tSpecks(q, 18.0, 0.04 + 0.3 * cover, 0.35, 1.0, s + 60u, sg);
    relief = (tSmooth(q * 0.6, s + 2u) - 0.5) * 0.5 * cover + cr * 0.5 + rime * 0.3;
    lightM = clamp(veil * 0.6 + cr * 0.95 + rime * 0.45 + gl * 1.2, 0.0, 1.0);
  }
  // Which marks show: light ones, dark ones, or both.
  float mk = u_tex2.x;
  if (mk < 0.5) darkM = 0.0;
  else if (mk < 1.5) { darkM = max(darkM, lightM); lightM = 0.0; }
}
#endif

vec3 blurAt(vec2 uv, float lod) {
  lod = min(lod, u_lodMax + u_sceneLod);
  vec2 ts = exp2(lod) / u_res * 0.75;
  lod = max(lod - u_sceneLod, 0.0);
  vec3 c = textureLod(u_scene, uv, lod).rgb * 0.4;
  c += textureLod(u_scene, uv + vec2(ts.x, ts.y), lod).rgb * 0.15;
  c += textureLod(u_scene, uv + vec2(-ts.x, ts.y), lod).rgb * 0.15;
  c += textureLod(u_scene, uv + vec2(ts.x, -ts.y), lod).rgb * 0.15;
  c += textureLod(u_scene, uv + vec2(-ts.x, -ts.y), lod).rgb * 0.15;
  return c;
}

// Smooth disc blur built from the mip chain: 16 golden-angle taps at a matching mip level.
vec3 blurHQ(vec2 uv, float rad) {
  vec2 px = rad / u_res;
  float lod = clamp(log2(max(rad / 4.0, 1.0)) - u_sceneLod, 0.0, u_lodMax);
  vec3 acc = textureLod(u_scene, uv, lod).rgb;
  float ws = 1.0;
  for (int i = 0; i < 16; i++) {
    float fi = float(i) + 0.5;
    float rr = sqrt(fi / 16.0);
    float a = fi * 2.39996323;
    float w = exp(-rr * rr * 2.2);
    acc += textureLod(u_scene, uv + vec2(cos(a), sin(a)) * rr * px, lod).rgb * w;
    ws += w;
  }
  return acc / ws;
}

// Motion blur: taps along a line, like a camera swept past the scene, on top of the disc blur
// (rad, px). Each tap reads the mip level that smooths the gap to the next one.
vec3 blurLine(vec2 uv, float len, vec2 dir, float rad) {
  float lod = clamp(log2(max(max(rad, len / 10.0) / 2.5, 1.0)) - u_sceneLod, 0.0, u_lodMax);
  vec3 acc = vec3(0.0);
  float ws = 0.0;
  for (int i = -10; i <= 10; i++) {
    float t = float(i) / 10.0;
    float w = exp(-t * t * 1.6);
    acc += textureLod(u_scene, uv + dir * (t * len) / u_res, lod).rgb * w;
    ws += w;
  }
  return acc / ws;
}
// Zoom and spin blur: the camera zoomed (kind 1) or turned (kind 2) during the exposure, around
// the center c (uv). The taps run toward the center or around it, as far as len (px) half a frame
// height out from the center: nothing at the center itself, more further out.
vec3 blurRadial(vec2 uv, float len, float kind, vec2 c, float rad) {
  vec2 v = (uv - c) * u_res;
  float r = max(length(v), 1.0);
  float reach = len * min(r / (0.5 * u_res.y), 2.0);
  float lod = clamp(log2(max(max(rad, reach / 10.0) / 2.5, 1.0)) - u_sceneLod, 0.0, u_lodMax);
  vec3 acc = vec3(0.0);
  float ws = 0.0;
  for (int i = -10; i <= 10; i++) {
    float t = float(i) / 10.0;
    float w = exp(-t * t * 1.6);
    float a = t * reach / r;
    vec2 q = kind < 1.5 ? v * (1.0 + a) : mat2(cos(a), sin(a), -sin(a), cos(a)) * v;
    acc += textureLod(u_scene, c + q / u_res, lod).rgb * w;
    ws += w;
  }
  return acc / ws;
}
vec3 postBlur(vec2 uv, float rad) {
  if (u_motion.x <= 0.5) return blurHQ(uv, rad);
  return u_motion2.x > 0.5 ? blurRadial(uv, u_motion.x, u_motion2.x, u_motion2.yz, rad) : blurLine(uv, u_motion.x, u_motion.yz, rad);
}

float aaStep(float edge, float x) {
  float w = fwidth(x) * 0.75 + 1e-5;
  return smoothstep(edge - w, edge + w, x);
}

float bayer8(vec2 p) {
  ivec2 ip = ivec2(mod(p, 8.0));
  int x = ip.x, xy = ip.x ^ ip.y;
  int v = ((xy & 1) << 5) | ((x & 1) << 4) | ((xy & 2) << 2) | ((x & 2) << 1) | ((xy & 4) >> 1) | ((x & 4) >> 2);
  return (float(v) + 0.5) / 64.0;
}

// Anti-aliased line at every integer of s, with half-width hw and optional glow halo.
float lineG(float s, float hw, float glow) {
  float fw = fwidth(s);
  float d = 0.5 - abs(fract(s) - 0.5);
  float m = 1.0 - smoothstep(hw - fw, hw + fw, d);
  if (glow > 0.0) m = max(m, glow * 0.75 * exp(-max(d - hw, 0.0) / (0.02 + glow * 0.12)));
  return m;
}

float dashM(float s, float dash) {
  if (dash <= 0.0) return 1.0;
  float fw = fwidth(s * 4.0);
  float on = 1.0 - dash;
  return 1.0 - smoothstep(on - fw, on + fw, fract(s * 4.0));
}

float edgeFade(vec2 pp, float fade) {
  if (fade <= 0.0) return 1.0;
  vec2 uvn = (pp * u_unit / u_res - 0.5) * vec2(u_aspect, 1.0);
  float r = length(uvn) / (0.5 * length(vec2(u_aspect, 1.0)));
  return mix(1.0, 1.0 - smoothstep(0.15, 1.05, r), fade);
}

// Bend a pattern's coordinates with smooth, looping noise (design px in, design px out).
vec2 warpPP(vec2 pp, vec4 W) {
  if (W.x <= 0.0) return pp;
  float sz = 360.0 * max(W.y, 0.05);
  vec2 p = pp / sz;
  vec2 g;
  vec2 d = vec2(psrd(p + vec2(1.3, 7.1), W.z, g), psrd(p + vec2(6.2, 2.9), W.z, g));
  d += 0.3 * vec2(psrd(p * 2.1 + vec2(4.7, 0.6), W.z * 2.0, g), psrd(p * 2.1 + vec2(3.3, 8.8), W.z * 2.0, g));
  return pp + d * W.x * sz * 0.16;
}

float patLayer(int t, vec2 pp, float tval, vec3 base, vec4 A, vec4 B, vec4 C, vec4 D) {
  vec2 half_ = u_res / u_unit * 0.5;
  float sc = max(A.x, 1.0);
  vec2 cell = vec2(sc, sc * max(A.y, 0.05));
  float wd = clamp(A.z, 0.0, 1.0);
  // Never thinner than a pixel at 360p (3 units): a thinner line is drawn about a pixel wide
  // anyway, so it looked bold in a small preview and faint in a big render of the same design
  // (a 1080p loop in After Effects next to the panel's preview). With this it keeps its weight at
  // every size.
  float pxW = max(0.35 + wd * 10.0, 3.0);
  vec2 hw = 0.5 * pxW / cell;
  vec2 q = rot(B.x) * (pp - half_ - B.yz);
  vec2 c = q / cell;
  vec2 per = vec2(1.0);
  if (t == 6) per = vec2(1.0, 1.7320508);
  else if (t == 15) per = vec2(1.1547005, 2.0);
  else if (t == 4 || t == 16) per = vec2(2.0);
  else if (t == 5) per = vec2(4.0, 1.0);
  else if (t == 8) per = vec2(1.4142136);
  c += D.yz * per;
  float glow = C.w;
  float m = 0.0;
  if (t == 1) {
    m = 1.0 - aaStep(0.05 + wd * 0.45, length(fract(c) - 0.5));
  } else if (t == 2 || t == 3) {
    float v = lineG(c.y, hw.y, glow) * dashM(c.x, C.z);
    m = t == 2 ? max(lineG(c.x, hw.x, glow) * dashM(c.y, C.z), v) : v;
    if (C.x >= 2.0) {
      vec2 c2 = c * C.x;
      vec2 hw2 = hw * C.x * 0.6;
      float v2 = lineG(c2.y, hw2.y, 0.0) * dashM(c2.x, C.z);
      float mn = t == 2 ? max(lineG(c2.x, hw2.x, 0.0) * dashM(c2.y, C.z), v2) : v2;
      m = max(m, mn * C.y);
    }
  } else if (t == 4) {
    m = aaStep(0.0, sin(c.x * PI) * sin(c.y * PI));
  } else if (t == 5) {
    m = lineG(c.y + 0.3 * sin(c.x * PI * 0.5), hw.y, glow);
  } else if (t == 6) {
    vec2 r = vec2(1.0, 1.7320508);
    vec2 h = r * 0.5;
    vec2 a = mod(c, r) - h;
    vec2 b = mod(c - h, r) - h;
    vec2 gv = dot(a, a) < dot(b, b) ? a : b;
    vec2 ag = abs(gv);
    float e = 0.5 - max(dot(ag, vec2(0.5, 0.8660254)), ag.x);
    float fw = fwidth(e);
    m = 1.0 - smoothstep(hw.x - fw, hw.x + fw, e);
    if (glow > 0.0) m = max(m, glow * 0.75 * exp(-max(e - hw.x, 0.0) / (0.02 + glow * 0.12)));
  } else if (t == 7) {
    vec2 f = abs(fract(c) - 0.5);
    float lw = 0.02 + wd * 0.12;
    float arm = 0.15 + wd * 0.2;
    m = 1.0 - aaStep(0.0, min(max(f.x - lw, f.y - arm), max(f.y - lw, f.x - arm)));
  } else if (t == 8) {
    vec2 hc = rot(0.785398) * c;
    float lum = dot(base, vec3(0.2126, 0.7152, 0.0722));
    float r = sqrt(max(1.0 - lum, 0.0)) * (0.25 + wd * 0.5);
    m = 1.0 - aaStep(r, length(fract(hc) - 0.5));
  } else if (t == 9) {
    m = pow(0.5 + 0.5 * cos(c.y * TAU), 1.0 + (1.0 - wd) * 8.0);
  } else if (t == 10) {
    float v = tval * sc * 0.5 + D.z;
    // (Distance in pixels at 360p: the lines keep their weight in a bigger picture, as the grid's do.)
    float e = (0.5 - abs(fract(v) - 0.5)) / max(fwidth(v), 1e-4) / max(u_unit * 3.0, 1.0);
    float lw = 0.5 + wd * 3.0;
    m = 1.0 - smoothstep(lw, lw + 1.0, e);
    if (glow > 0.0) m = max(m, glow * 0.6 * exp(-e / (2.0 + glow * 10.0)));
  } else if (t == 11) {
    vec2 cp = u_centerUv * u_res / u_unit + B.yz;
    float a = length(pp - cp) / sc;
    m = lineG(a - D.z, 0.5 * pxW / sc, glow);
    // A set number of rings, starting at a given ring, fading toward the outermost.
    if (C.x >= 1.0) {
      float rel = a - D.x;
      m *= smoothstep(-0.5, 0.0, rel) * (1.0 - smoothstep(C.x - 0.5, C.x, rel));
      m *= mix(1.0, 1.0 - clamp(rel / C.x, 0.0, 1.0), C.y);
    }
  } else if (t == 12) {
    float H = u_res.y / u_unit;
    float dy = (pp.y - D.x * H) / H;
    float z = 0.35 / max(dy, 1e-3);
    vec2 g2 = rot(B.x) * vec2((pp.x - half_.x - B.y) / H * z, z) * (40.0 / sc);
    g2 += D.yz;
    float hwp = 0.012 + wd * 0.12;
    m = max(lineG(g2.x, hwp, glow) * dashM(g2.y, C.z), lineG(g2.y, hwp, glow) * dashM(g2.x, C.z));
    if (C.x >= 2.0) {
      vec2 g3 = g2 * C.x;
      m = max(m, max(lineG(g3.x, hwp * C.x * 0.6, 0.0), lineG(g3.y, hwp * C.x * 0.6, 0.0)) * C.y);
    }
    m *= smoothstep(0.0, 0.015 + B.w * 0.45, dy) * step(0.0, dy);
    return m;
  } else if (t == 13) {
    m = max(lineG((c.x + c.y) * 0.7071068, hw.x, glow), lineG((c.x - c.y) * 0.7071068, hw.x, glow));
  } else if (t == 14) {
    m = lineG(c.y + abs(fract(c.x) - 0.5), hw.y, glow);
  } else if (t == 15) {
    m = max(lineG(c.y, hw.y, glow), max(lineG(dot(c, vec2(0.8660254, 0.5)), hw.y, glow), lineG(dot(c, vec2(-0.8660254, 0.5)), hw.y, glow)));
  } else if (t == 16) {
    m = aaStep(0.0, sin((c.x + c.y) * PI * 0.7071068) * sin((c.x - c.y) * PI * 0.7071068));
  } else if (t == 17) {
    // Marks where the lines of a grid of the same size cross: plus signs, dots or x crosses
    // (C.x), C.y of a cell across each arm (or the dot's radius), drawn with the line width.
    vec2 f = (fract(c + 0.5) - 0.5) * cell;
    float r = max(C.y * min(cell.x, cell.y), 0.5);
    float hl = 0.5 * pxW;
    float d;
    if (C.x > 0.5 && C.x < 1.5) {
      d = length(f) - r;
    } else {
      vec2 a = abs(C.x > 1.5 ? rot(0.785398) * f : f);
      d = min(max(a.x - hl, a.y - r), max(a.y - hl, a.x - r));
    }
    float fw = max(fwidth(c.x) * cell.x, 1e-4);
    m = 1.0 - smoothstep(-fw, fw, d);
    if (glow > 0.0) m = max(m, glow * 0.75 * exp(-max(d, 0.0) / ((0.02 + glow * 0.12) * min(cell.x, cell.y))));
  }
  return m * edgeFade(pp, B.w);
}

float dotSD(vec2 d, float r, int shape) {
  vec2 a = abs(d);
  if (shape == 1) return max(a.x, a.y) - r * 0.886;
  if (shape == 2) return (a.x + a.y) * 0.7071068 - r * 0.8;
  if (shape == 3) return abs(length(d) - r * 0.78) - r * 0.22;
  if (shape == 4) { vec2 s = sqrt(a / max(r, 1e-4)); return (s.x + s.y - 1.0) * r * 0.5; }
  if (shape == 5) return min(max(a.x - r * 0.28, a.y - r), max(a.y - r * 0.28, a.x - r));
  // A line right across its cell (rows of them make a line screen), and a triangle, point up.
  if (shape == 6) return a.y - r * 0.82;
  if (shape == 7) {
    float k = 1.7320508, t = r * 1.05;
    vec2 p = vec2(a.x - t, -d.y + t / k);
    if (p.x + k * p.y > 0.0) p = vec2(p.x - k * p.y, -k * p.x - p.y) * 0.5;
    p.x -= clamp(p.x, -2.0 * t, 0.0);
    return -length(p) * sign(p.y);
  }
  return length(d) - r;
}

// Wave edge: 1 where a dot is on the dots' side of a wavy line that moves like a quiet sound wave,
// 0 beyond it, shrinking the dots near it. cpp: dot center (design px).
float dotEdge(vec2 cpp) {
  vec2 c = cpp * u_unit / u_res;
  float x = c.x * u_aspect * u_dotsF.w;
  float ph = u_dotsG.x;
  float w = 0.5 * sin(x * 2.1 + ph) + 0.3 * sin(x * 4.7 - 2.0 * ph + 1.7) + 0.2 * sin(x * 9.3 + 3.0 * ph + 4.2);
  w *= 0.55 + 0.45 * sin(c.x * u_aspect * 1.7 - ph + 0.6);
  float d = (c.y - (u_dotsF.y - u_dotsF.z * w)) * (u_dotsF.x > 1.5 ? -1.0 : 1.0);
  return smoothstep(0.0, max(u_dotsG.y * 0.08, 0.002), d);
}

// Evaluate one dot. dd: offset from the dot center (design px); cpp: dot center (design px).
#ifdef SHADOWS
// ---- Shadows: palm fronds, branches, leaves, window light, blinds and shapes, cast soft on the
// picture. Each is a signed distance (negative inside what casts the shadow), so blur is only the
// width of its soft edge, and it stays sharp at any size.

float shBox(vec2 p, vec2 b) {
  vec2 d = abs(p) - b;
  return length(max(d, 0.0)) + min(max(d.x, d.y), 0.0);
}
// A leaf blade from a to b, widest mid of the way along, pointed at both ends.
float shBlade(vec2 p, vec2 a, vec2 b, float w, float mid) {
  vec2 pa = p - a, ba = b - a;
  float h = clamp(dot(pa, ba) / max(dot(ba, ba), 1e-6), 0.0, 1.0);
  float prof = h < mid ? sqrt(h / mid) : sqrt((1.0 - h) / (1.0 - mid));
  return length(pa - ba * h) - w * prof;
}
float shHash(float n) { return fract(sin(n * 12.9898 + 4.1414) * 43758.5453); }

// One frond (or branch) in its own space: base at the origin, reaching up (-y) to length 1.
// n leaves on both sides (alt: taking turns), at ang to the stem, fluttering with wind.
float shLeafLen(float si, float leafLen) {
  return leafLen * pow(sin(3.14159 * (0.06 + 0.94 * min(si * 1.05, 1.0))), 0.55) * (1.0 - 0.3 * si);
}
float shFrond(vec2 q, float seed, float n, float leafLen, float leafW, float ang, float bend, float wind, float flutter, bool alt) {
  float s = clamp(-q.y, 0.0, 1.0);
  vec2 r = vec2(q.x - bend * s * s, q.y);
  float d = q.y > 0.0 ? length(q) : q.y < -1.0 ? length(q - vec2(bend, -1.0)) : abs(r.x);
  d -= 0.007 * (1.15 - s);
  float side = r.x < 0.0 ? -1.0 : 1.0;
  float s0 = alt ? 0.12 : 0.1;
  float ds = (1.0 - s0) / max(n - 1.0, 1.0);
  // Which leaves can reach this point: the one whose line runs through here, and its neighbours.
  // Estimated three times over, as the stem bends and leaves lean and droop less toward the tip
  // (a leaf droops, so its line runs at slope (cos a - 0.22 L) / sin a from where it grows).
  float est = s;
  for (int it = 0; it < 3; it++) {
    float se = clamp(est, 0.0, 1.0);
    float ae = ang * (1.0 - 0.28 * se);
    float Le = shLeafLen(se, leafLen);
    float D = abs(q.x - bend * se * se);
    est = -q.y - D * (cos(ae) - 0.22 * Le) / max(sin(ae), 0.2);
  }
  float i0 = clamp(floor((est - s0) / ds + 0.5), 0.0, n - 1.0);
  for (int k = -5; k <= 5; k++) {
    float i = i0 + float(k);
    if (i < 0.0 || i > n - 1.0) continue;
    if (alt && ((mod(i, 2.0) < 0.5 ? 1.0 : -1.0) != side)) continue;
    float si = s0 + i * ds;
    float a = ang * (1.0 - 0.28 * si) + flutter * sin(wind * 1.7 + i * 0.9 + seed * 3.0);
    float L = shLeafLen(si, leafLen) * (0.85 + 0.3 * shHash(i + seed * 7.0));
    vec2 A = vec2(bend * si * si, -si);
    vec2 dir = vec2(side * sin(a), -cos(a));
    // The leaf droops a little: its tip bends back.
    vec2 B = A + dir * L + vec2(0.0, 0.22 * L * L);
    d = min(d, shBlade(q, A, B, leafW * L, alt ? 0.45 : 0.3));
  }
  return d;
}

// A monstera leaf: heart shaped, with deep slits from the edge toward the middle and long holes
// beside the midrib; its stem at the origin, the leaf reaching up.
float shMonstera(vec2 q, float seed) {
  vec2 c = q - vec2(0.0, -0.58);
  float wx = 0.43 * (1.0 + 0.16 * clamp(c.y / 0.46, -1.0, 1.0));
  float e = (length(vec2(c.x / wx, c.y / 0.47)) - 1.0) * 0.42;
  e = max(e, -(length(c - vec2(0.0, 0.48)) - 0.075));
  float cut = 1e3;
  for (int k = 0; k < 5; k++) {
    float y0 = -0.32 + float(k) * 0.15 + 0.02 * (shHash(float(k) + seed) - 0.5);
    for (int sd = 0; sd < 2; sd++) {
      float side = sd == 0 ? -1.0 : 1.0;
      vec2 a = vec2(side * 0.075, y0 + 0.03);
      vec2 b = vec2(side * 0.62, y0 - 0.2);
      vec2 pa = c - a, ba = b - a;
      float h = clamp(dot(pa, ba) / dot(ba, ba), 0.0, 1.0);
      cut = min(cut, length(pa - ba * h) - (0.008 + 0.03 * h));
      // A long hole between the slits, near the midrib.
      if (k < 4) {
        vec2 d = c - vec2(side * 0.22, y0 + 0.05);
        vec2 dir = normalize(vec2(side * 0.545, -0.23));
        vec2 e2 = vec2(dot(d, dir), dot(d, vec2(-dir.y, dir.x)));
        cut = min(cut, (length(e2 / vec2(0.06, 0.017)) - 1.0) * 0.017);
      }
    }
  }
  e = max(e, -cut);
  vec2 st = q - vec2(0.0, clamp(q.y, -0.12, 0.25));
  return min(e, length(st) - 0.012);
}

// Light through a window (panes), or blinds: negative inside the light.
float shWindow(vec2 q, float cols, float gap, bool blinds, float slats) {
  vec2 hw = vec2(0.5, 0.62);
  float d = shBox(q, hw);
  if (blinds) {
    float f = fract((q.y + hw.y) * slats) - 0.5;
    d = max(d, (abs(f) - 0.28) / slats);
  } else {
    float cw = 2.0 * hw.x / max(cols, 1.0);
    float fx = (q.x + hw.x) / cw;
    float bx = abs(fx - floor(fx + 0.5)) * cw - gap * 0.5;
    if (fx > 0.5 && fx < cols - 0.5) d = max(d, -bx);
    d = max(d, -(abs(q.y) - gap * 0.5));
  }
  return d;
}

// One arched opening (a half circle on a rectangle) of half-width r, its top at y = -0.62.
float shArchOpening(vec2 p, float r) {
  float spring = r - 0.62;
  return min(shBox(p - vec2(0.0, (spring + 0.62) * 0.5), vec2(r, (0.62 - spring) * 0.5)), length(p - vec2(0.0, spring)) - r);
}

// Light through arched openings (negative in the light): one is an arched window with a cross of
// bars; more side by side are an arcade, with pillars between them.
float shArch(vec2 q, float n, float frame) {
  float W = 1.0 / n;
  float r = max(W * 0.5 - frame * 0.5, 0.02);
  float i = clamp(floor((q.x + 0.5) / W), 0.0, n - 1.0);
  float d = 1e3;
  // This bay and its neighbours, so the distance is right near the pillars too.
  for (int k = -1; k <= 1; k++) {
    float j = i + float(k);
    if (j < 0.0 || j > n - 1.0) continue;
    d = min(d, shArchOpening(vec2(q.x + 0.5 - (j + 0.5) * W, q.y), r));
  }
  if (n < 1.5) {
    float bar = frame * 0.18 + 0.012;
    d = max(d, -(abs(q.x) - bar));
    d = max(d, -(abs(q.y - (r - 0.62)) - bar));
  }
  return d;
}

// A garden trellis: slats crossing on the diagonal, in a panel with a frame.
float shLattice(vec2 q, float n, float w) {
  float panel = shBox(q, vec2(0.5, 0.62));
  float s = n * 1.2;
  vec2 u = rot(0.7853982) * q * s;
  vec2 f = 0.5 - abs(fract(u) - 0.5);
  float slats = min(f.x, f.y) / s - w;
  return min(max(slats, panel), abs(panel) - w * 1.4);
}

float shShape(vec2 q, float kind) {
  if (kind < 0.5) {
    q.x += 0.16 * q.y;
    float v = min(shBox(q - vec2(-0.17, 0.0), vec2(0.075, 0.5)), shBox(q - vec2(0.17, 0.0), vec2(0.075, 0.5)));
    float hz = min(shBox(q - vec2(0.0, -0.17), vec2(0.5, 0.075)), shBox(q - vec2(0.0, 0.17), vec2(0.5, 0.075)));
    return min(v, hz);
  }
  if (kind < 1.5) return min(shBox(q, vec2(0.5, 0.14)), shBox(q, vec2(0.14, 0.5)));
  if (kind < 2.5) return length(q) - 0.5;
  if (kind < 3.5) return abs(length(q) - 0.4) - 0.1;
  if (kind < 4.5) {
    // A five-pointed star, point up.
    vec2 p = vec2(abs(q.x), -q.y);
    const vec2 k1 = vec2(0.809016994, -0.587785252);
    const vec2 k2 = vec2(-0.809016994, -0.587785252);
    p -= 2.0 * max(dot(k1, p), 0.0) * k1;
    p -= 2.0 * max(dot(k2, p), 0.0) * k2;
    p.x = abs(p.x);
    p.y -= 0.5;
    vec2 ba = 0.45 * vec2(-k1.y, k1.x) - vec2(0.0, 1.0);
    float h = clamp(dot(p, ba) / dot(ba, ba), 0.0, 0.5);
    return length(p - ba * h) * sign(p.y * ba.x - p.x * ba.y);
  }
  if (kind < 5.5) return shBox(q, vec2(0.08, 0.7));
  if (kind < 6.5) {
    // An asterisk: three rounded bars.
    float d = 1e3;
    for (int i = 0; i < 3; i++) {
      vec2 p = rot(float(i) * 1.0471976) * q;
      d = min(d, length(vec2(p.x, max(abs(p.y) - 0.4, 0.0))) - 0.1);
    }
    return d;
  }
  if (kind < 7.5) {
    // A triangle, point up, its corners a little round.
    const float k = 1.7320508;
    float r = 0.44;
    vec2 p = vec2(abs(q.x) - r, -q.y + r / k);
    if (p.x + k * p.y > 0.0) p = vec2(p.x - k * p.y, -k * p.x - p.y) / 2.0;
    p.x -= clamp(p.x, -2.0 * r, 0.0);
    return -length(p) * sign(p.y) - 0.03;
  }
  if (kind < 8.5) return length(vec2(max(abs(q.x) - 0.3, 0.0), q.y)) - 0.2;
  // An arch, like a doorway.
  vec2 p = q - vec2(0.0, 0.05);
  return min(shBox(p - vec2(0.0, 0.21), vec2(0.32, 0.21)), length(p) - 0.32);
}

// Distance to a monstera, window, blinds, arch, trellis or shape shadow (the quick kinds).
float shCheap(int t, vec2 qk, vec4 B, vec4 C, vec4 D) {
  if (t == 3) {
    float dk = 1e3;
    float n = max(C.y, 1.0);
    for (int j = 0; j < 3; j++) {
      if (float(j) >= n) break;
      float fj = n > 1.0 ? float(j) / (n - 1.0) - 0.5 : 0.0;
      vec2 fq = rot(fj * C.z * 2.0 + B.z * 0.5 * sin(B.w + float(j) * 2.1)) * qk;
      float sc = 1.0 - 0.25 * float(j);
      dk = min(dk, shMonstera((fq - vec2(fj * 0.2, 0.0)) / sc, C.x + float(j)) * sc);
    }
    return dk;
  }
  if (t == 4 || t == 5) {
    vec2 w = vec2(qk.x + C.w * qk.y, qk.y);
    return shWindow(w, max(C.y, 1.0), 0.03 + C.z * 0.08, t == 5, 6.0 + C.y * 2.0);
  }
  if (t == 7) return shArch(vec2(qk.x + C.w * qk.y, qk.y), max(C.y, 1.0), 0.02 + C.z * 0.1);
  if (t == 8) return shLattice(qk, max(C.y, 1.0), 0.004 + C.z * 0.02);
  return shShape(qk, D.x);
}

// A detailed silhouette (a layer of the stamp array) at q (-0.5..0.5 across it), blurred over su
// (a share of its size): mip levels for the wide blur, five taps to round it.
float shStamp(vec2 q, float layer, float su) {
  vec2 uv = q + 0.5;
  float reach = su * 0.6 + 0.003;
  if (uv.x < -reach || uv.y < -reach || uv.x > 1.0 + reach || uv.y > 1.0 + reach) return 0.0;
  float lod = clamp(log2(max(su * 256.0, 1.0)), 0.0, 6.0);
  float c = textureLod(u_shStamps, vec3(uv, layer), lod).r * 2.0;
  for (int k = 0; k < 4; k++) {
    float a = float(k) * 1.5707963 + 0.785398;
    c += textureLod(u_shStamps, vec3(uv + vec2(cos(a), sin(a)) * su * 0.5, layer), lod).r;
  }
  // What reaches its square's edge (a stem, a frame) fades out there, as softly as the rest.
  vec2 e = smoothstep(vec2(-su * 0.6 - 0.002), vec2(su * 0.6 + 0.002), min(uv, 1.0 - uv));
  return c / 6.0 * e.x * e.y;
}

/** How much of the light is blocked at p (height units, centred, y down): 0 lit, 1 in full shadow. */
float shadowAt(vec2 p) {
  float lit = 1.0;
  for (int i = 0; i < 6; i++) {
    if (i >= u_shCount) break;
    vec4 A = u_shA[i], B = u_shB[i], C = u_shC[i], D = u_shD[i];
    int t = u_shType[i];
    vec2 c = (A.xy - 0.5) * vec2(u_aspect, 1.0);
    float size = max(A.z, 0.02);
    vec2 q = rot(-(A.w + B.z * sin(B.w + C.x))) * (p - c) / size;
    float soft = max(B.x, 1.5 / u_res.y);
    float d;
    bool light = false;
    if (t >= 9) {
      // A detailed silhouette or your picture: it sways from its foot, its top or its middle.
      vec2 piv = vec2(0.0, 0.5 * D.y);
      vec2 qs = rot(-B.z * sin(B.w + C.x)) * (rot(-A.w) * (p - c) / size - piv) + piv;
      lit *= 1.0 - clamp(shStamp(qs, D.x, soft / size) * B.y, 0.0, 1.0);
      continue;
    }
    if (t == 1 || t == 2) {
      // A palm (fronds fanned out from one base) or a leafy branch.
      bool palm = t == 1;
      float n = max(C.y, 1.0);
      d = 1e3;
      for (int j = 0; j < 5; j++) {
        if (float(j) >= n) break;
        float fj = n > 1.0 ? float(j) / (n - 1.0) - 0.5 : 0.0;
        float h = shHash(float(j) + C.x * 13.0);
        float ang = fj * C.z * 2.2 + (h - 0.5) * 0.25 + B.z * 0.6 * sin(B.w * 1.3 + float(j) * 1.7);
        float len = 1.0 - 0.22 * abs(fj) * 2.0 - 0.1 * h;
        vec2 fq = rot(ang) * q / len;
        if (dot(fq + vec2(0.0, 0.5), fq + vec2(0.0, 0.5)) > 2.6) continue;
        float bend = (h - 0.5) * 0.5 + fj * 0.35;
        float dd = palm
          ? shFrond(fq, C.x + float(j), 21.0, 0.5, 0.04 * D.y, 0.82, bend, B.w + float(j), B.z * 0.9, false)
          : shFrond(fq, C.x + float(j), 12.0, 0.26, 0.34 * D.y, 0.7, bend * 0.6, B.w + float(j), B.z * 0.7, true);
        d = min(d, dd * len);
      }
    } else {
      // Leaves, windows, blinds and shapes are quick to draw: twelve samples over the blur make a
      // true soft shadow (a wide blur on a thin bar fades it, rather than showing its corners).
      // Away from an edge every sample agrees, so one sample decides (a slant stretches distances).
      light = t == 4 || t == 5 || t == 7;
      float d0 = shCheap(t, q, B, C, D) * size;
      float cov;
      if (abs(d0) > soft * 1.7 * (1.0 + abs(C.w))) {
        cov = d0 < 0.0 ? 1.0 : 0.0;
      } else {
        cov = 0.0;
        float st = soft / size;
        for (int k = 0; k < 12; k++) {
          // Samples on a spiral over a disc as wide as the blur.
          float fk = float(k);
          vec2 o = sqrt((fk + 0.5) / 12.0) * vec2(cos(fk * 2.39996), sin(fk * 2.39996)) * st * 0.9;
          cov += 1.0 - smoothstep(-soft * 0.75, soft * 0.75, shCheap(t, q + o, B, C, D) * size);
        }
        cov /= 12.0;
      }
      if (light) cov = 1.0 - cov;
      lit *= 1.0 - clamp(clamp(cov, 0.0, 1.0) * B.y, 0.0, 1.0);
      continue;
    }
    float cov = 1.0 - smoothstep(-soft, soft, d * size);
    if (light) cov = 1.0 - cov;
    lit *= 1.0 - clamp(clamp(cov, 0.0, 1.0) * B.y, 0.0, 1.0);
  }
  return 1.0 - lit;
}
#endif

vec4 dotEval(vec2 dd, vec2 cpp, vec4 h, float baseR, vec2 focus) {
  // A line reads the background under each point along it, not at its cell's middle, so its
  // width swells and thins smoothly.
  if (u_dotsShape == 6) cpp += rot(-u_dotsB.y) * vec2(dd.x, 0.0);
  vec2 tc = vec2(cpp.x * u_unit / u_res.x, 1.0 - cpp.y * u_unit / u_res.y);
  vec3 scol = linToSrgb(clamp(textureLod(u_scene, clamp(tc, 0.0, 1.0), 0.0).rgb, 0.0, 1.0));
  float r = baseR * (1.0 + u_dotsA.w * (h.z * 2.0 - 1.0));
  if (u_dotsC.z > 0.0) {
    float lum = dot(scol, vec3(0.2126, 0.7152, 0.0722));
    float f = u_dotsE.w > 0.5 ? sqrt(lum) : sqrt(1.0 - lum);
    r *= mix(1.0, f * 1.15, u_dotsC.z);
  }
  if (u_dotsD.z > 0.0) {
    float wv = 0.5 + 0.5 * sin(length(cpp - focus) / 1080.0 * u_dotsE.z * TAU - u_dotsD.w);
    r *= mix(1.0, wv, u_dotsD.z);
  }
  float ef = u_dotsF.x > 0.5 ? dotEdge(cpp) : 1.0;
  r *= ef;
  float bright = smoothstep(0.0, 0.35, ef);
  if (u_dotsD.x > 0.0) {
    float k = floor(h.x * 3.0) + 1.0;
    float fl = 0.5 + 0.5 * sin(u_phase * u_dotsD.y * k + h.y * TAU);
    bright *= mix(1.0, fl * fl, u_dotsD.x);
  }
  float sd = dotSD(dd, r, u_dotsShape);
  float aa = 0.75 / u_unit + u_dotsC.y * r;
  float a = (1.0 - smoothstep(-aa, aa, sd)) * bright;
  // From the background: a little brighter (LEDs), or on paper exactly its color (ink).
  vec3 c = u_dotsColorMode == 1 ? (u_dotsPaper.a > 0.5 ? scol : clamp(scol * 1.2 + 0.02, 0.0, 1.0)) : u_dotsColor;
  return vec4(c, a);
}

#ifdef CRT
// ---- CRT: a picture tube seen up close. Its phosphor mask (red, green and blue dots or stripes),
// scanlines, glow, curved glass. px: device pixels (y up), P: one red-green-blue triad, in px.
vec3 crtStripes(float x) {
  vec3 c = 0.5 + 0.5 * cos(TAU * (x - vec3(0.0, 1.0, 2.0) / 3.0));
  return c * sqrt(c); // lit stripes a little narrower than the dark gaps between them
}
vec3 crtMask(vec2 px, float P) {
  vec2 q = px / P;
  if (u_crtMask == 1) return crtStripes(q.x); // aperture grille: unbroken stripes
  if (u_crtMask == 0) {
    // Shadow mask: rows of dots, every other row shifted half a triad, so the dots sit in triangles.
    float row = floor(q.y * 2.0);
    float fy = fract(q.y * 2.0);
    float v = 0.5 - 0.5 * cos(TAU * fy);
    return crtStripes(q.x + 0.5 * mod(row, 2.0)) * pow(v, 0.8);
  }
  if (u_crtMask == 2) {
    // Slot mask: stripes cut into slots, each triad's slots half a slot down from its neighbour's.
    float f = fract(q.y + 0.5 * mod(floor(q.x), 2.0));
    return crtStripes(q.x) * smoothstep(0.0, 0.16, min(f, 1.0 - f));
  }
  // LCD: a square pixel of three upright bars, with thin gaps between pixels.
  vec3 t = fract(q.x - vec3(0.0, 1.0, 2.0) / 3.0);
  vec3 bar = smoothstep(0.0, 0.05, t) * (1.0 - smoothstep(0.27, 0.32, t));
  float fy = fract(q.y);
  return bar * smoothstep(0.0, 0.1, min(fy, 1.0 - fy));
}
#endif

void main() {
  vec2 tuv = gl_FragCoord.xy / u_res;
  vec2 uv = vec2(tuv.x, 1.0 - tuv.y);
  vec2 pp = vec2(gl_FragCoord.x, u_res.y - gl_FragCoord.y) / u_unit;
#ifdef TEXFIELD
  // Only the texture (relief, light marks, dark marks), drawn once into a picture that the frames
  // then read (see Renderer._texField): worked out per pixel, it costs more than the design.
  {
    float rl, lm, dm;
    textureAt(pp + u_tex3, rl, lm, dm);
    outColor = vec4(clamp(rl, -1.0, 1.0) * 0.5 + 0.5, clamp(lm, 0.0, 1.0), clamp(dm, 0.0, 1.0), 1.0);
    return;
  }
#endif
#ifdef CRT
  // Curved glass: the picture bulges out and the corners round off into the dark bezel.
  float crtScreen = 1.0;
  if (u_crt.x > 0.0 && u_crt2.y > 0.0) {
    vec2 c = tuv * 2.0 - 1.0;
    float k = u_crt2.y;
    c *= 1.0 + vec2(0.07, 0.1) * k * (c.yx * c.yx) + 0.04 * k * dot(c, c);
    float rad = 0.05 + 0.1 * k;
    vec2 qd = abs(c) - vec2(1.0 - rad);
    float sd = length(max(qd, 0.0)) + min(max(qd.x, qd.y), 0.0) - rad;
    crtScreen = (1.0 - smoothstep(-2.5 / u_res.y, 0.0, sd)) * (1.0 - 0.22 * k * pow(dot(c, c) * 0.5, 1.5));
    tuv = c * 0.5 + 0.5;
    uv = vec2(tuv.x, 1.0 - tuv.y);
    pp = uv * u_res / u_unit;
  }
#endif
  vec2 half_ = u_res / u_unit * 0.5;
  vec2 focus = u_centerUv * u_res / u_unit;

  vec4 sc = textureLod(u_scene, tuv, 0.0);
  vec3 col = sc.rgb;
  float tval = sc.a;

  float brad = u_blur.x;
#ifdef BLUR
  if (brad > 0.0 && u_blur.y > 0.0) {
    vec2 fo = (uv - u_centerUv) * vec2(u_aspect, 1.0);
    brad *= mix(1.0, smoothstep(0.04, 0.75, length(fo)), u_blur.y);
  }
  bool blurred = brad > 0.5 || u_motion.x > 0.5;
#else
  bool blurred = false;
#endif
  // Glass over a blurred picture: the scene pass bends the picture behind the glass, but the blur
  // here would smooth that bend away (Ambience, film blurs). So the blurred picture is looked up
  // through the glass too, as real glass in front of something soft.
  vec2 gOff = vec2(0.0);
#if defined(BLUR) && defined(GLASS)
  if (blurred && u_glassStyle > 0) {
    vec2 gp = (uv - 0.5) * vec2(u_aspect, 1.0);
    vec2 gm2 = glassMask(gp);
    Glass G0 = glassAt(gp);
    vec2 gd = G0.disp * gm2.x + maskBevel(gp, gm2.y);
    gOff = vec2(gd.x / u_aspect, -gd.y);
    // Each pane of glass looks through a patch of the picture about its own size; a blur much
    // wider than that would leave every pane the same color. The bend grows with the blur, so each
    // pane still shows its own stretch of the soft colors, as fluted glass over a haze does. A
    // light blur leaves the scene pass's bend as it was, so it adds nothing there.
    float cell = u_res.y / max(u_glassA.y, 1.0);
    float q = max(brad, u_motion.x) / max(cell, 1.0);
    gOff *= smoothstep(0.5, 1.0, q) * clamp(q, 1.0, 6.0);
  }
#endif
#ifdef BLUR
  if (blurred) col = postBlur(tuv + gOff, brad);
#endif

  vec2 split = vec2(0.0);
  if (u_chroma > 0.0) split += (tuv - 0.5) * u_chroma;
#ifdef CRT
  // Misconverged beams: red lands a little right of green, blue a little left.
  if (u_crt.x > 0.0 && u_crt2.x > 0.0) split.x += u_crt2.x * u_crt.x * 0.9 * u_unit / u_res.x;
#endif
  vec2 sp0 = (uv - 0.5) * vec2(u_aspect, 1.0) * u_fit;
  vec2 gmask = vec2(0.0, 1.0);
#ifdef GLASS
  if (u_glassStyle > 0) {
    gmask = glassMask(sp0);
    if (u_glassC.z > 0.0) {
      Glass G = glassAt(sp0);
      vec2 dd = G.disp * gmask.x + maskBevel(sp0, gmask.y);
      split += vec2(dd.x / u_aspect, -dd.y) * u_glassC.z * 1.6;
    }
  }
#endif
#ifdef EL_DISP
  if (u_elDisp > 0.0) {
    vec2 ld = lensField(sp0, true);
    split += vec2(ld.x / u_aspect, -ld.y) * 1.6;
  }
#endif
  if (split != vec2(0.0)) {
    col.r = blurred ? postBlur(tuv + gOff + split, brad).r : textureLod(u_scene, tuv + split, 0.0).r;
    col.b = blurred ? postBlur(tuv + gOff - split, brad).b : textureLod(u_scene, tuv - split, 0.0).b;
  }

  // Glass pane: frosted blur and tint inside the mask, a lit rim along its edge, a soft shadow below.
#ifdef GLASS
  if (u_glassStyle > 0) {
    float m = gmask.x;
    if (u_maskD.x > 0.5 && m > 0.001) col = mix(col, blurHQ(tuv, max(u_maskD.x, brad)), m);
    if (u_maskD.y > 0.0) col = mix(col, u_maskTint, u_maskD.y * m);
    if (u_maskE.x > 0.0 && u_maskA.x > 0.5 && m > 0.001) {
      // Top light: the pane lit from above, glowing in its tint along the top and darker than the
      // room toward the bottom, like a sheet of dark glass.
      vec2 d0 = sp0 - u_maskB.xy;
      float ly = (-u_maskC.y * d0.x + u_maskC.x * d0.y) / max(u_maskB.w, 1e-4);
      float t = clamp(ly * 0.5 + 0.5, 0.0, 1.0);
      col = col * (1.0 - u_maskE.x * 0.55 * t * m) + u_maskTint * u_maskE.x * 0.026 * pow(1.0 - t, 1.5) * m;
    }
    if (u_maskA.x > 0.5) {
      float d = gmask.y;
      if (u_maskD.z > 0.0) {
        vec2 n = maskNormal(sp0);
        float lit = 0.35 + 0.65 * max(dot(n, vec2(-0.55, -0.835)), 0.0) + 0.3 * max(dot(n, vec2(0.55, 0.835)), 0.0);
        float px = 1.0 / u_res.y;
        float rim = exp(-abs(d) / (1.3 * px)) + 0.3 * exp(-abs(d) / (6.0 * px + 0.004)) * step(d, 0.0);
        col += u_maskRim * rim * u_maskD.z * lit;
      }
      if (u_maskD.w > 0.0 && u_maskA.z < 0.5) {
        float ds = maskSd(sp0 - vec2(0.0, 0.028));
        float sh = 1.0 - smoothstep(-0.03, 0.11, ds);
        col *= 1.0 - u_maskD.w * sh * (1.0 - m) * 0.85;
      }
    }
  }
#endif

  if (u_soft > 0.0) {
    float lod = u_soft * 5.0;
    col = mix(col, blurAt(tuv, max(lod, 1.0)), clamp(lod, 0.0, 1.0));
  }

  if (u_glow.x > 0.0) {
    float lod = 2.5 + u_glow.z * 4.0;
    vec3 gg = blurAt(tuv, lod) * 0.55 + blurAt(tuv, lod + 1.5) * 0.45;
    vec3 bright = max(gg - u_glow.y, 0.0) / max(1.0 - u_glow.y, 0.05);
    col += bright * u_glow.x * 1.5;
  }

  col *= exp2(u_adj.x);
  col *= vec3(1.0 + u_adj2.y * 0.12, 1.0 + u_adj2.y * 0.015, 1.0 - u_adj2.y * 0.12);
  if (u_adj2.x != 0.0 || u_adj.w != 1.0 || u_split2.x > 0.0) {
    vec3 lab = linToOklab(max(col, 0.0));
    lab.yz = rot(u_adj2.x) * lab.yz * u_adj.w;
    if (u_split2.x > 0.0) {
      float w = smoothstep(0.1, 0.9, lab.x - u_split2.y * 0.4);
      lab.yz += mix(u_split.xy, u_split.zw, w) * u_split2.x;
    }
    col = oklabToLin(lab);
  }

  vec3 g = linToSrgb(clamp(col, 0.0, 1.0));
  g = clamp((g - 0.5) * u_adj.y + 0.5 + u_adj.z, 0.0, 1.0);

  // Pattern layers, bottom to top.
#ifdef PATTERNS
  for (int i = 0; i < 4; i++) {
    if (i >= u_patCount) break;
    float m = clamp(patLayer(u_patType[i], warpPP(pp, u_patE[i]), tval, g, u_patA[i], u_patB[i], u_patC[i], u_patD[i]), 0.0, 1.0);
    g = mix(g, blendMode(g, u_patColor[i], u_patBlend[i]), m * u_patA[i].w);
  }
#endif

  // Dots layer.
#ifdef DOTS
  if (u_dotsOn == 1) {
    float sp = max(u_dotsA.x, 2.0);
    float cov = 0.0;
    vec3 dcol = u_dotsColor;
    vec2 dp = warpPP(pp, u_dotsW);
    if (u_dotsLayout == 3) {
      vec2 d0 = rot(u_dotsB.y) * (dp - focus - u_dotsB.zw);
      float rr = length(d0) / sp;
      float ang = atan(d0.y, d0.x);
      float ring0 = floor(rr + 0.5);
      for (int j = -1; j <= 1; j++) {
        float ring = ring0 + float(j);
        if (ring < 0.0) continue;
        float count = max(1.0, floor(TAU * ring / max(u_dotsA.y, 0.1) + 0.5));
        float ai0 = floor(ang / TAU * count - u_dotsScroll.x + 0.5);
        for (int i = -1; i <= 1; i++) {
          float ai = ai0 + float(i);
          vec4 h = hash4(ivec2(int(ring), int(mod(ai, count))) + 16384, 77u);
          if (h.w > u_dotsE.x) continue;
          float th = (ai + u_dotsScroll.x) / count * TAU;
          vec2 ctr = ring * sp * vec2(cos(th), sin(th)) + (h.xy - 0.5) * u_dotsB.x * sp;
          vec2 cpp = focus + u_dotsB.zw + rot(-u_dotsB.y) * ctr;
          vec4 res = dotEval(d0 - ctr, cpp, h, u_dotsA.z * 0.5 * sp, focus);
          if (res.a > cov) { cov = res.a; dcol = res.rgb; }
        }
      }
    } else {
      vec2 cell = vec2(sp, sp * max(u_dotsA.y, 0.1));
      vec2 q = rot(u_dotsB.y) * (dp - half_ - u_dotsB.zw);
      vec2 c = q / cell - u_dotsScroll;
      vec2 ci = floor(c);
      float jit = u_dotsLayout == 2 ? max(u_dotsB.x, 0.85) : u_dotsB.x;
      for (int j = -1; j <= 1; j++) {
        for (int i = -1; i <= 1; i++) {
          vec2 cid = ci + vec2(float(i), float(j));
          vec2 ctr = cid + 0.5;
          if (u_dotsLayout == 1) ctr.x += 0.5 * mod(cid.y, 2.0);
          vec4 h = hash4(ivec2(cid) + 16384, 131u);
          if (h.w > u_dotsE.x) continue;
          ctr += (h.xy - 0.5) * jit;
          vec2 cpp = half_ + u_dotsB.zw + rot(-u_dotsB.y) * ((ctr + u_dotsScroll) * cell);
          vec4 res = dotEval((c - ctr) * cell, cpp, h, u_dotsA.z * 0.5 * min(cell.x, cell.y), focus);
          if (res.a > cov) { cov = res.a; dcol = res.rgb; }
        }
      }
    }
    cov *= edgeFade(pp, u_dotsC.w);
    if (u_dotsPaper.a > 0.5) g = u_dotsPaper.rgb;
    if (u_dotsE.y > 0.0) g *= 1.0 - u_dotsE.y * (1.0 - cov);
    g = mix(g, blendMode(g, dcol, u_dotsBlend), clamp(cov, 0.0, 1.0) * u_dotsC.x);
  }
#endif

  // Shadows (leaves, window light, shapes) fall over everything drawn so far.
#ifdef SHADOWS
  if (u_shCount > 0) {
    float occ = shadowAt(sp0);
    g *= mix(vec3(1.0), u_shColor, occ);
    if (u_shLight.w > 0.0) g = min(g * mix(vec3(1.0), u_shLight.rgb, (1.0 - occ) * u_shLight.w), 1.0);
  }
#endif

  if (u_vignette.x > 0.0) {
    float inner = mix(0.85, 0.05, u_vignette.y);
    float vd;
    if (u_vignette.z > 0.5) {
      // Frame: follows the edges of the picture, its corners rounded, like light through a film gate.
      vec2 e = abs(uv - 0.5) * 2.0;
      float n = mix(2.0, 12.0, u_vignette.w);
      vd = pow(pow(e.x, n) + pow(e.y, n), 1.0 / n) * 0.93;
    } else {
      vd = length((uv - 0.5) * vec2(u_aspect, 1.0) / (0.5 * length(vec2(u_aspect, 1.0))));
    }
    g *= 1.0 - smoothstep(inner, u_vignette.z > 0.5 ? 1.12 : 1.3, vd) * u_vignette.x;
  }

#ifdef GLITTER
  if (u_glitter.x > 0.0) {
    float cell = max(u_glitter.y, 2.0);
    vec2 gp = pp / cell;
    vec2 ci = floor(gp);
    float acc = 0.0;
    int shape = u_glitterShape;
    for (int j = -1; j <= 1; j++) {
      for (int i = -1; i <= 1; i++) {
        vec2 cid = ci + vec2(float(i), float(j));
        vec4 h = hash4(ivec2(cid) + 4096, 911u);
        if (h.x > u_glitter.x) continue;
        vec2 spos = cid + 0.15 + 0.7 * h.yz;
        vec2 dd = rot(u_glitter3.y) * ((gp - spos) * cell);
        float sz = u_glitter.z * mix(1.0, 0.35 + 1.3 * h.w * h.w, u_glitter3.x);
        float k = floor(h.w * 3.0) + 1.0;
        float tw = 1.0;
        if (u_glitter2.y > 0.0) {
          tw = 0.5 + 0.5 * sin(u_phase * u_glitter2.y * k + h.y * TAU);
          tw = mix(1.0, tw * tw, u_glitter2.w);
        }
        float thin = sz * sz * 0.04;
        float core = exp(-dot(dd, dd) / (sz * sz));
        float rays = 0.0;
        if (shape == 0 || shape == 4) {
          rays = exp(-abs(dd.x) / (sz * 3.5)) * exp(-(dd.y * dd.y) / thin)
               + exp(-abs(dd.y) / (sz * 3.5)) * exp(-(dd.x * dd.x) / thin);
          if (shape == 4) {
            float dm = (abs(dd.x) + abs(dd.y)) / sz;
            core = exp(-dm * dm * 1.5);
            rays *= 0.5;
          }
        } else if (shape == 1) {
          for (int r = 0; r < 3; r++) {
            vec2 v = rot(float(r) * 1.0471976) * dd;
            rays += exp(-abs(v.x) / (sz * 3.5)) * exp(-(v.y * v.y) / thin);
          }
        } else if (shape == 2) {
          core *= 0.35;
          rays = 1.3 * (exp(-abs(dd.x) / (sz * 6.0)) * exp(-(dd.y * dd.y) / (thin * 0.5))
                      + exp(-abs(dd.y) / (sz * 6.0)) * exp(-(dd.x * dd.x) / (thin * 0.5)));
        } else if (shape == 3) {
          core = 1.0 - smoothstep(sz * 0.55, sz * 0.55 + 0.9 / u_unit, length(dd));
        } else {
          float rb = length(dd) / (sz * 2.4);
          core = (1.0 - smoothstep(0.9, 1.0, rb)) * (0.3 + 0.7 * smoothstep(0.55, 0.98, rb)) * 0.8;
        }
        acc += (core + rays * u_glitter.w) * tw * (0.35 + 0.65 * h.z);
      }
    }
    vec3 tint = mix(u_glitterColor, clamp(g * 1.5 + 0.1, 0.0, 1.0), u_glitter2.x);
    g = 1.0 - (1.0 - g) * (1.0 - clamp(acc * u_glitter2.z * tint, 0.0, 1.0));
  }
#endif

  // Layers placed on top of everything (before grain, so they sit in the same film).
#ifdef SPRITES_OVER
  for (int i = 0; i < 2; i++) {
    if (abs(u_sprB[i].w - 2.0) > 0.5) continue;
    g = spriteOver(i, g, spriteSample(i, sp0));
  }
#endif

  // Texture: relief as soft light (with a touch on black too), light marks screened, dark ones
  // multiplied, and the paper's tone.
#ifdef TEXTURE
  if (u_tex.y > 0.0) {
    float rl, lm, dm;
#ifdef TEXMAP
    vec3 tm = texelFetch(u_texMap, ivec2(gl_FragCoord.xy), 0).rgb;
    rl = tm.r * 2.0 - 1.0;
    lm = tm.g;
    dm = tm.b;
#else
    textureAt(pp + u_tex3, rl, lm, dm);
#endif
    float amt = u_tex.y;
    rl = clamp(rl, -1.0, 1.0);
    g = clamp(mix(g, blendMode(g, vec3(0.5 + 0.5 * rl), 9), amt) + rl * amt * 0.035, 0.0, 1.0);
    g = 1.0 - (1.0 - g) * (1.0 - clamp(lm * amt, 0.0, 1.0) * mix(vec3(1.0), u_texColor, 0.3));
    g *= 1.0 - clamp(dm * amt, 0.0, 1.0) * 0.85;
    if (u_tex2.y > 0.0) g = mix(g, g * u_texColor, u_tex2.y);
  }
#endif

  // Stipple: the picture redrawn as random specks, dense in the light and sparse in the dark.
#ifdef STIPPLE
  if (u_stipple.x > 0.0) {
    float cell = max(1.0, u_stipple.y * u_unit);
    vec4 h = hash4(ivec2(floor(gl_FragCoord.xy / cell)), uint(u_frame) * 104729u + 29u);
    float lum = dot(g, vec3(0.2126, 0.7152, 0.0722));
    float on = step(h.x, pow(clamp(lum, 0.0, 1.0), 1.0 + u_stipple.z * 2.0) * 1.15);
    vec3 ink = min(g / max(lum, 0.04), vec3(1.0)) * mix(0.75, 1.0, h.y);
    g = mix(g, ink * on, u_stipple.x);
  }
#endif

  // CRT: the picture as lit phosphors behind a mask, with scanlines; bright parts glow over the gaps.
#ifdef CRT
  if (u_crt.x > 0.0) {
    float P = u_crt.y;
    // The mask is flat on the screen (the picture behind it may be curved): steady, without rings.
    vec2 px = gl_FragCoord.xy;
    vec2 mp = px;
    if (u_crt2.z > 0.0) {
      // Moire: the mask drifts out of line in broad, slow waves, like a screen photographed up close.
      vec2 wp = px / u_unit;
      mp += u_crt2.z * P * 0.3 * vec2(
        sin(wp.y * 0.0085 + 1.6 * sin(wp.x * 0.0052 + u_phase)),
        sin(wp.x * 0.0071 + 1.3 * sin(wp.y * 0.0061 - u_phase)));
    }
    float lum = dot(g, vec3(0.2126, 0.7152, 0.0722));
    // How much light each phosphor lets through (1 on average); bright parts glow over the gaps.
    vec3 t = mix(vec3(1.0), crtMask(mp, P) * u_crt3.y, 1.0 - u_crt.w * smoothstep(0.1, 1.0, lum));
    // Each phosphor exposes its color: where it passes more light it saturates toward its own
    // color, never past white, so reds stay red and whites stay white.
    vec3 lit = 1.0 - pow(1.0 - clamp(g, 0.0, 0.999), t);
    if (u_crt.z > 0.0) {
      // Scanlines: the beam's lines are wider where the picture is bright (its average light kept).
      float e = mix(2.4, 0.6, lum);
      float sl = pow(0.5 + 0.5 * cos(TAU * px.y / u_crt3.x), e);
      lit *= mix(1.0, (0.25 + sl) / (0.25 + mix(0.346, 0.6, lum)), u_crt.z);
    }
    g = mix(g, min(lit, 1.0), u_crt.x);
    if (u_crt2.w > 0.0) {
      // A brighter band rolls down the screen once a loop.
      float b = fract(uv.y - u_phase / TAU) - 0.5;
      g *= 1.0 + u_crt2.w * u_crt.x * (0.28 * exp(-b * b * 60.0) - 0.04);
    }
    g *= crtScreen;
  }
#endif

  if (u_grain.x > 0.0) {
    float cell = max(1.0, u_grain.y * u_unit);
    vec4 h = hash4(ivec2(floor(gl_FragCoord.xy / cell)), uint(u_frame) * 7919u + 17u);
    vec3 n = u_grain.z > 0.5 ? vec3((h.x + h.y) * 0.5) : vec3(h.x + h.w, h.y + h.x, h.z + h.y) * 0.5;
    g = mix(g, blendMode(g, n, u_grainBlend), u_grain.x);
  }

#ifdef DITHER
  if (u_dither.x >= 2.0) {
    float levels = u_dither.x - 1.0;
    vec2 dp = floor(gl_FragCoord.xy / max(1.0, u_dither.y * u_unit));
    g = floor(g * levels + bayer8(dp)) / levels;
  }
#endif

  vec4 dn = hash4(ivec2(gl_FragCoord.xy), 3u + uint(u_frame));
  g += (dn.x + dn.y - 1.0) / 255.0;
  outColor = vec4(clamp(g, 0.0, 1.0), 1.0);
}`;

  /** `exact`: every frame drawn with the design's own shaders, never a stand-in while they build
   * (exports: a still is one frame, so a stand-in's frame would be the picture that goes out). */
  constructor(canvas, { preserveDrawingBuffer = false, exact = false } = {}) {
    this.canvas = canvas;
    this.exact = exact;
    const gl = canvas.getContext('webgl2', {
      antialias: false,
      alpha: false,
      depth: false,
      stencil: false,
      premultipliedAlpha: false,
      preserveDrawingBuffer,
      powerPreference: 'high-performance',
    });
    if (!gl) throw new Error('WebGL2 is not available in this browser.');
    this.gl = gl;
    this.floatTargets = !!gl.getExtension('EXT_color_buffer_float');
    this.maxSize = Math.min(
      gl.getParameter(gl.MAX_TEXTURE_SIZE),
      gl.getParameter(gl.MAX_RENDERBUFFER_SIZE),
      ...gl.getParameter(gl.MAX_VIEWPORT_DIMS),
    );
    // Shader variants: the scene and post shaders are built for each design with only the features
    // it uses (see _features): the style modes, each kind of object, drawn shapes, glass, pictures
    // and text, patterns, dots, glitter... A GPU sets aside what the heaviest code in a shader needs
    // for every pixel, even code that a design never runs, so one shader with everything in it made
    // simple designs several times slower. Built variants are kept; a new one is compiled in the
    // background where the browser allows it (see _variant).
    this.variants = { scene: new Map(), post: new Map() };
    this.parallel = gl.getExtension('KHR_parallel_shader_compile');
    this.globeProg = null;
    this.globes = [];
    this.pointMax = gl.getParameter(gl.ALIASED_POINT_SIZE_RANGE)?.[1] || 64;
    this.vao = gl.createVertexArray();

    const L = Renderer.LUT;
    this.gradTex = this._lutTexture();
    gl.texImage2D(gl.TEXTURE_2D, 0, gl.RGBA16F, L, 1, 0, gl.RGBA, gl.FLOAT, null);
    this.curveTex = this._lutTexture();
    gl.texImage2D(gl.TEXTURE_2D, 0, gl.R16F, L, 3, 0, gl.RED, gl.FLOAT, null);
    this.target = null;
    this.meshPos = new Float32Array(32);
    this.styleData = new Float32Array(48);
    this.meshT = new Float32Array(16);
    const M = Renderer.MAX_EL;
    this.el = {
      M: new Float32Array(M * 4), A: new Float32Array(M * 4), B: new Float32Array(M * 4),
      C: new Float32Array(M * 4), D: new Float32Array(M * 4), E: new Float32Array(M * 4), F: new Float32Array(M * 4), G: new Float32Array(M * 4),
      c1: new Float32Array(M * 3), c2: new Float32Array(M * 3), c3: new Float32Array(M * 3),
      pts: new Float32Array(64 * Renderer.MAX_LINES * 2), count: 0, disp: 0,
    };
    this.lineTex = gl.createTexture();
    gl.bindTexture(gl.TEXTURE_2D, this.lineTex);
    gl.texParameteri(gl.TEXTURE_2D, gl.TEXTURE_MIN_FILTER, gl.NEAREST);
    gl.texParameteri(gl.TEXTURE_2D, gl.TEXTURE_MAG_FILTER, gl.NEAREST);
    gl.texImage2D(gl.TEXTURE_2D, 0, gl.RG32F, 64, Renderer.MAX_LINES, 0, gl.RG, gl.FLOAT, null);
    // Drawn shapes: four RGBA texels of settings per shape (texture unit 5, scene pass).
    this.shapeTex = gl.createTexture();
    gl.bindTexture(gl.TEXTURE_2D, this.shapeTex);
    gl.texParameteri(gl.TEXTURE_2D, gl.TEXTURE_MIN_FILTER, gl.NEAREST);
    gl.texParameteri(gl.TEXTURE_2D, gl.TEXTURE_MAG_FILTER, gl.NEAREST);
    gl.texImage2D(gl.TEXTURE_2D, 0, gl.RGBA32F, 4, Renderer.MAX_SHAPES, 0, gl.RGBA, gl.FLOAT, null);
    // The garden's parts: eight RGBA texels each (texture unit 8, scene pass), made when first shown.
    this.gardenTex = null;
    this.gardenNow = null;
    this.shapeData = new Float32Array(16 * Renderer.MAX_SHAPES);
    this.shapeCount = 0;
    // Image and text layers: textures on units 3 and 4 in both passes.
    this.sprTex = [0, 1].map(() => {
      const t = gl.createTexture();
      gl.bindTexture(gl.TEXTURE_2D, t);
      gl.texParameteri(gl.TEXTURE_2D, gl.TEXTURE_WRAP_S, gl.CLAMP_TO_EDGE);
      gl.texParameteri(gl.TEXTURE_2D, gl.TEXTURE_WRAP_T, gl.CLAMP_TO_EDGE);
      gl.texParameteri(gl.TEXTURE_2D, gl.TEXTURE_MIN_FILTER, gl.LINEAR);
      gl.texParameteri(gl.TEXTURE_2D, gl.TEXTURE_MAG_FILTER, gl.LINEAR);
      gl.texImage2D(gl.TEXTURE_2D, 0, gl.RGBA, 1, 1, 0, gl.RGBA, gl.UNSIGNED_BYTE, new Uint8Array(4));
      return t;
    });
    this.sprInfo = [null, null];
    this.spr = { A: new Float32Array(8), B: new Float32Array(8), C: new Float32Array(8), tint: new Float32Array(6), re: new Float32Array(16) };
    this.sh = { type: new Int32Array(6), A: new Float32Array(24), B: new Float32Array(24), C: new Float32Array(24), D: new Float32Array(24) };
    this.pat = {
      type: new Int32Array(4),
      blend: new Int32Array(4),
      A: new Float32Array(16),
      B: new Float32Array(16),
      C: new Float32Array(16),
      D: new Float32Array(16),
      E: new Float32Array(16),
      color: new Float32Array(12),
    };
  }

  /**
   * Draw a detailed silhouette (see STAMPS) into a square canvas of side S, in white on
   * transparent: where it is opaque, it casts a shadow. Also used for the pickers' previews.
   */
  static drawStamp(ctx, id, S = 512) {
    let seed = 0;
    for (const ch of id) seed = (seed * 31 + ch.charCodeAt(0)) >>> 0;
    const rnd = () => {
      seed = (seed + 0x6d2b79f5) >>> 0;
      let t = seed;
      t = Math.imul(t ^ (t >>> 15), t | 1);
      t ^= t + Math.imul(t ^ (t >>> 7), t | 61);
      return ((t ^ (t >>> 14)) >>> 0) / 4294967296;
    };
    const k = S / 512;
    ctx.save();
    ctx.scale(k, k);
    ctx.fillStyle = '#fff';
    ctx.strokeStyle = '#fff';
    ctx.lineCap = 'round';
    ctx.lineJoin = 'round';
    // A leaf from (x, y) pointing at angle a (0 = up), length l, half width w; bulge: where it is widest (0..1).
    const leaf = (x, y, a, l, w, bulge = 0.45, tipRound = 0) => {
      ctx.save();
      ctx.translate(x, y);
      ctx.rotate(a);
      ctx.beginPath();
      ctx.moveTo(0, 0);
      ctx.bezierCurveTo(w * 1.3, -l * bulge * 0.6, w * (1 + tipRound), -l * (bulge + 0.35), 0, -l);
      ctx.bezierCurveTo(-w * (1 + tipRound), -l * (bulge + 0.35), -w * 1.3, -l * bulge * 0.6, 0, 0);
      ctx.fill();
      ctx.restore();
    };
    const stem = (pts, w0, w1 = w0) => {
      // A tapering stem along a polyline.
      for (let i = 0; i < pts.length - 1; i++) {
        ctx.lineWidth = w0 + (w1 - w0) * (i / (pts.length - 1));
        ctx.beginPath();
        ctx.moveTo(pts[i][0], pts[i][1]);
        ctx.lineTo(pts[i + 1][0], pts[i + 1][1]);
        ctx.stroke();
      }
    };
    // Points along a quadratic curve.
    const curve = (x0, y0, cx, cy, x1, y1, n = 40) => Array.from({ length: n + 1 }, (_, i) => {
      const t = i / n;
      return [(1 - t) * (1 - t) * x0 + 2 * (1 - t) * t * cx + t * t * x1, (1 - t) * (1 - t) * y0 + 2 * (1 - t) * t * cy + t * t * y1];
    });
    const dir = (pts, i) => {
      const a = pts[Math.max(0, i - 1)];
      const b = pts[Math.min(pts.length - 1, i + 1)];
      return Math.atan2(b[0] - a[0], -(b[1] - a[1]));
    };
    switch (id) {
      case 'fern': {
        // A fern frond: pinnae along a gently curved rachis, with gaps between them, each a narrow
        // blade with a scalloped edge.
        const rach = curve(256, 508, 236, 260, 276, 14, 80);
        stem(rach, 6, 1.5);
        const n = 17;
        for (let i = 1; i < n; i++) {
          const t = i / n;
          const idx = Math.round(t * 80);
          const p = rach[idx];
          const a = dir(rach, idx);
          const len = (t < 0.22 ? 70 + t * 450 : 190 * (1 - t) + 14) * (0.92 + rnd() * 0.12);
          for (const side of [-1, 1]) {
            const pa = a + side * (1.3 - t * 0.45);
            leaf(p[0], p[1], pa, len, len * 0.045 + 1.5, 0.4);
            const m = Math.max(2, Math.round(len / 7.5));
            for (let j = 0; j < m; j++) {
              const u = (j + 0.5) / m;
              const qx = p[0] + Math.sin(pa) * len * u;
              const qy = p[1] - Math.cos(pa) * len * u;
              const ll = (1 - u * 0.7) * 9.5 + 2.5;
              leaf(qx, qy, pa - 1.05, ll, ll * 0.5, 0.45, 0.6);
              leaf(qx, qy, pa + 1.05, ll, ll * 0.5, 0.45, 0.6);
            }
          }
        }
        break;
      }
      case 'pampas': {
        for (let s = 0; s < 3; s++) {
          const x1 = 170 + s * 90 + (rnd() - 0.5) * 30;
          const y1 = 40 + s * 30 * (s === 1 ? -0.3 : 1);
          const pts = curve(256 + (s - 1) * 8, 505, 250 + (s - 1) * 30, 300, x1, y1, 60);
          stem(pts, 4, 2.5);
          // The plume: fine strands over the top 45% of the stem.
          ctx.globalAlpha = 0.55;
          for (let i = 0; i < 700; i++) {
            const t = 0.55 + rnd() * 0.45;
            const idx = Math.round(t * 60);
            const p = pts[idx];
            const a = dir(pts, idx);
            const env = Math.sin(Math.PI * (t - 0.55) / 0.45) ** 0.6;
            const side = rnd() < 0.5 ? -1 : 1;
            const sa = a + side * (0.25 + rnd() * 0.5);
            const l = (18 + rnd() * 42) * env + 4;
            ctx.lineWidth = 1.2 + rnd() * 1.4;
            ctx.beginPath();
            ctx.moveTo(p[0], p[1]);
            ctx.quadraticCurveTo(p[0] + Math.sin(sa) * l * 0.6, p[1] - Math.cos(sa) * l * 0.6, p[0] + Math.sin(sa + side * 0.2) * l, p[1] - Math.cos(sa + side * 0.2) * l);
            ctx.stroke();
          }
          ctx.globalAlpha = 1;
        }
        break;
      }
      case 'eucalyptus': {
        const pts = curve(250, 505, 200, 260, 290, 30, 60);
        stem(pts, 5, 2);
        for (let i = 0; i < 13; i++) {
          const t = 0.08 + i * 0.07;
          const idx = Math.round(t * 60);
          const p = pts[idx];
          const a = dir(pts, idx);
          const side = i % 2 ? 1 : -1;
          const r = 30 - t * 14 + rnd() * 6;
          const px = p[0] + Math.sin(a + side * 1.25) * (r * 0.95 + 6);
          const py = p[1] - Math.cos(a + side * 1.25) * (r * 0.95 + 6);
          ctx.lineWidth = 2.5;
          ctx.beginPath();
          ctx.moveTo(p[0], p[1]);
          ctx.lineTo(px, py);
          ctx.stroke();
          ctx.beginPath();
          ctx.ellipse(px, py, r, r * 0.92, a, 0, Math.PI * 2);
          ctx.fill();
        }
        break;
      }
      case 'olive': {
        const pts = curve(90, 470, 250, 330, 440, 70, 60);
        stem(pts, 5, 2);
        for (let i = 0; i < 16; i++) {
          const t = 0.06 + i * 0.058;
          const idx = Math.round(t * 60);
          const p = pts[idx];
          const a = dir(pts, idx);
          for (const side of [-1, 1]) {
            if (rnd() < 0.15) continue;
            leaf(p[0], p[1], a + side * (0.55 + rnd() * 0.3), 70 + rnd() * 25 - t * 20, 8 + rnd() * 2, 0.5);
          }
        }
        leaf(pts[60][0], pts[60][1], dir(pts, 59), 60, 8, 0.5);
        break;
      }
      case 'banana': {
        ctx.save();
        ctx.translate(256, 500);
        ctx.rotate(0.12);
        stem([[0, 0], [0, -70]], 12, 10);
        ctx.beginPath();
        ctx.moveTo(0, -60);
        ctx.bezierCurveTo(120, -110, 125, -380, 8, -480);
        ctx.bezierCurveTo(-110, -390, -125, -120, 0, -60);
        ctx.fill();
        // Tears from the edge towards the midrib.
        ctx.globalCompositeOperation = 'destination-out';
        for (let i = 0; i < 16; i++) {
          const y = -100 - i * 22 - rnd() * 10;
          const side = rnd() < 0.5 ? -1 : 1;
          const g = 1.5 + rnd() * 3;
          ctx.lineWidth = g;
          ctx.beginPath();
          ctx.moveTo(side * 4, y + 6);
          ctx.lineTo(side * 140, y - 30 - rnd() * 20);
          ctx.stroke();
        }
        ctx.lineWidth = 3;
        ctx.beginPath();
        ctx.moveTo(0, -70);
        ctx.quadraticCurveTo(4, -280, 8, -470);
        ctx.stroke();
        ctx.restore();
        break;
      }
      case 'fanpalm': {
        // A fan palm leaf: stiff segments radiating from the top of the stalk, their tips drooping.
        stem([[256, 510], [256, 300]], 9, 7);
        const cx = 256;
        const cy = 300;
        const n = 34;
        for (let i = 0; i < n; i++) {
          const a = -1.75 + (3.5 * i) / (n - 1);
          const l = 150 + Math.cos(a * 0.8) * 70 + rnd() * 16;
          const droop = Math.sign(a) * (0.15 + Math.abs(a) * 0.12);
          ctx.save();
          ctx.translate(cx, cy);
          ctx.rotate(a);
          ctx.beginPath();
          ctx.moveTo(-3, 0);
          ctx.lineTo(-9, -l * 0.62);
          ctx.quadraticCurveTo(-6 + droop * 40, -l * 0.9, droop * 60, -l);
          ctx.quadraticCurveTo(6 + droop * 40, -l * 0.88, 9, -l * 0.62);
          ctx.lineTo(3, 0);
          ctx.fill();
          ctx.restore();
        }
        ctx.beginPath();
        ctx.arc(cx, cy, 22, 0, Math.PI * 2);
        ctx.fill();
        break;
      }
      case 'monstera': {
        ctx.save();
        ctx.translate(256, 488);
        ctx.rotate(-0.12);
        stem([[0, 30], [0, -70]], 11, 9);
        // A heart-shaped blade, notched where the stalk meets it and pointed at the tip.
        ctx.beginPath();
        ctx.moveTo(0, -60);
        ctx.bezierCurveTo(-40, -20, -205, -40, -210, -210);
        ctx.bezierCurveTo(-212, -360, -100, -455, 30, -462);
        ctx.bezierCurveTo(150, -440, 214, -340, 206, -210);
        ctx.bezierCurveTo(200, -50, 40, -20, 0, -60);
        ctx.fill();
        ctx.globalCompositeOperation = 'destination-out';
        // Splits open at the edge and narrow towards the midrib, with holes by the midrib.
        for (const side of [-1, 1]) {
          for (let i = 0; i < 7; i++) {
            const t = i / 6;
            const y = -95 - t * 330;
            const tilt = -24 - t * 30;
            const r = 250;
            ctx.beginPath();
            ctx.moveTo(side * 44, y);
            ctx.quadraticCurveTo(side * 130, y + tilt * 0.5, side * r, y + tilt - 26);
            ctx.lineTo(side * r, y + tilt + 12);
            ctx.quadraticCurveTo(side * 130, y + tilt * 0.5 + 16, side * 44, y + 6);
            ctx.closePath();
            ctx.fill();
            if (i > 0 && i < 6) {
              ctx.beginPath();
              ctx.ellipse(side * 30, y + 24, 6, 13, side * 0.5, 0, Math.PI * 2);
              ctx.fill();
            }
          }
        }
        ctx.restore();
        break;
      }
      case 'pothos': {
        for (let v = 0; v < 3; v++) {
          const x0 = 140 + v * 120;
          const pts = Array.from({ length: 41 }, (_, i) => [x0 + Math.sin(i * 0.35 + v) * 26, 6 + i * (11 + v * 1.2)]);
          stem(pts, 2.5, 2);
          for (let i = 3; i < 40; i += 4) {
            const p = pts[i];
            const side = (i / 4) % 2 ? 1 : -1;
            const size = 34 + rnd() * 10 - i * 0.2;
            ctx.save();
            ctx.translate(p[0], p[1]);
            ctx.rotate(side * (1.9 + rnd() * 0.4));
            // A heart-shaped leaf on a short petiole.
            ctx.lineWidth = 2;
            ctx.beginPath();
            ctx.moveTo(0, 0);
            ctx.lineTo(0, -10);
            ctx.stroke();
            ctx.translate(0, -10);
            ctx.beginPath();
            ctx.moveTo(0, 0);
            ctx.bezierCurveTo(-size * 0.7, size * 0.1, -size * 0.6, -size * 0.8, 0, -size);
            ctx.bezierCurveTo(size * 0.6, -size * 0.8, size * 0.7, size * 0.1, 0, 0);
            ctx.fill();
            ctx.restore();
          }
        }
        break;
      }
      case 'grass': {
        for (let i = 0; i < 38; i++) {
          const x = 256 + (rnd() - 0.5) * 110;
          const h = 220 + rnd() * 270;
          const bend = (rnd() - 0.5) * 260;
          const w = 5 + rnd() * 5;
          ctx.beginPath();
          ctx.moveTo(x - w, 510);
          ctx.quadraticCurveTo(x + bend * 0.3, 510 - h * 0.6, x + bend, 510 - h);
          ctx.quadraticCurveTo(x + bend * 0.3 + w * 0.6, 510 - h * 0.6, x + w, 510);
          ctx.fill();
        }
        break;
      }
      case 'ginkgo': {
        const pts = curve(120, 490, 230, 300, 400, 60, 60);
        stem(pts, 5, 2);
        for (let i = 0; i < 11; i++) {
          const t = 0.1 + i * 0.085;
          const idx = Math.round(t * 60);
          const p = pts[idx];
          const a = dir(pts, idx) + (i % 2 ? 1 : -1) * (0.8 + rnd() * 0.4);
          const l = 70 + rnd() * 20;
          ctx.save();
          ctx.translate(p[0], p[1]);
          ctx.rotate(a);
          ctx.lineWidth = 2;
          ctx.beginPath();
          ctx.moveTo(0, 0);
          ctx.lineTo(0, -l * 0.45);
          ctx.stroke();
          // A fan with a notch in the middle.
          ctx.translate(0, -l * 0.45);
          ctx.beginPath();
          ctx.moveTo(0, 0);
          ctx.lineTo(-l * 0.5, -l * 0.5);
          ctx.quadraticCurveTo(-l * 0.25, -l * 0.72, -4, -l * 0.62);
          ctx.lineTo(0, -l * 0.5);
          ctx.lineTo(4, -l * 0.62);
          ctx.quadraticCurveTo(l * 0.25, -l * 0.72, l * 0.5, -l * 0.5);
          ctx.closePath();
          ctx.fill();
          ctx.restore();
        }
        break;
      }
      case 'tulips': {
        // Vase.
        ctx.beginPath();
        ctx.moveTo(220, 505);
        ctx.bezierCurveTo(170, 500, 175, 400, 215, 370);
        ctx.lineTo(225, 330);
        ctx.lineTo(287, 330);
        ctx.lineTo(297, 370);
        ctx.bezierCurveTo(337, 400, 342, 500, 292, 505);
        ctx.closePath();
        ctx.fill();
        const heads = [[150, 90], [215, 55], [285, 45], [350, 85], [395, 150], [110, 160]];
        heads.forEach(([hx, hy], i) => {
          const pts = curve(236 + i * 8, 340, (236 + hx) / 2 + (rnd() - 0.5) * 60, 220, hx, hy + 40, 30);
          stem(pts, 5, 4);
          const a = dir(pts, 29);
          ctx.save();
          ctx.translate(hx, hy + 40);
          ctx.rotate(a);
          // A tulip cup: three petals.
          ctx.beginPath();
          ctx.moveTo(-22, -4);
          ctx.bezierCurveTo(-30, -40, -20, -58, -12, -62);
          ctx.lineTo(-4, -44);
          ctx.lineTo(0, -66);
          ctx.lineTo(4, -44);
          ctx.lineTo(12, -62);
          ctx.bezierCurveTo(20, -58, 30, -40, 22, -4);
          ctx.quadraticCurveTo(0, 8, -22, -4);
          ctx.fill();
          ctx.restore();
        });
        leaf(230, 335, -0.45, 170, 18, 0.35);
        leaf(282, 335, 0.5, 150, 16, 0.35);
        break;
      }
      case 'bouquet': {
        // A slim bottle with dried grasses and little flowers.
        ctx.beginPath();
        ctx.moveTo(232, 505);
        ctx.bezierCurveTo(205, 505, 205, 440, 222, 400);
        ctx.lineTo(236, 330);
        ctx.lineTo(276, 330);
        ctx.lineTo(290, 400);
        ctx.bezierCurveTo(307, 440, 307, 505, 280, 505);
        ctx.closePath();
        ctx.fill();
        for (let i = 0; i < 14; i++) {
          const a = -0.9 + (1.8 * i) / 13 + (rnd() - 0.5) * 0.15;
          const len = 230 + rnd() * 90;
          const x1 = 256 + Math.sin(a) * len;
          const y1 = 335 - Math.cos(a) * len;
          const pts = curve(256, 340, 256 + Math.sin(a) * len * 0.4, 335 - Math.cos(a) * len * 0.6, x1, y1, 24);
          stem(pts, 2.5, 1.5);
          if (i % 3 === 0) {
            // A wheat ear.
            for (let j = 0; j < 9; j++) {
              const p = pts[24 - j];
              const d = dir(pts, 24 - j);
              leaf(p[0], p[1], d - 0.5, 16, 5, 0.5, 0.4);
              leaf(p[0], p[1], d + 0.5, 16, 5, 0.5, 0.4);
            }
          } else {
            // A spray of tiny flowers.
            for (let j = 0; j < 7; j++) {
              const p = pts[16 + (j % 8)];
              const r = 4 + rnd() * 5;
              const ox = (rnd() - 0.5) * 34;
              const oy = (rnd() - 0.5) * 34;
              ctx.lineWidth = 1.3;
              ctx.beginPath();
              ctx.moveTo(p[0], p[1]);
              ctx.lineTo(p[0] + ox, p[1] + oy);
              ctx.stroke();
              ctx.beginPath();
              ctx.arc(p[0] + ox, p[1] + oy, r, 0, Math.PI * 2);
              ctx.fill();
            }
          }
        }
        break;
      }
      case 'grille': {
        // A Moroccan grille: interlocking quatrefoils in a frame.
        ctx.lineWidth = 11;
        const c = 64;
        for (let y = 0; y <= 512; y += c) {
          for (let x = 0; x <= 512; x += c) {
            ctx.beginPath();
            ctx.arc(x, y + c / 2, c / 2, -Math.PI / 2, Math.PI / 2);
            ctx.stroke();
            ctx.beginPath();
            ctx.arc(x + c, y + c / 2, c / 2, Math.PI / 2, (Math.PI * 3) / 2);
            ctx.stroke();
            ctx.beginPath();
            ctx.arc(x + c / 2, y, c / 2, 0, Math.PI);
            ctx.stroke();
            ctx.beginPath();
            ctx.arc(x + c / 2, y + c, c / 2, Math.PI, Math.PI * 2);
            ctx.stroke();
          }
        }
        ctx.globalCompositeOperation = 'destination-in';
        ctx.fillRect(20, 20, 472, 472);
        ctx.globalCompositeOperation = 'source-over';
        ctx.lineWidth = 16;
        ctx.strokeRect(20, 20, 472, 472);
        break;
      }
      case 'lace': {
        // A lace panel: a fine net with flowers.
        ctx.globalAlpha = 0.5;
        ctx.lineWidth = 1.6;
        for (let i = -512; i < 1024; i += 14) {
          ctx.beginPath();
          ctx.moveTo(i, 0);
          ctx.lineTo(i + 512, 512);
          ctx.stroke();
          ctx.beginPath();
          ctx.moveTo(i + 512, 0);
          ctx.lineTo(i, 512);
          ctx.stroke();
        }
        ctx.globalAlpha = 1;
        const flower = (x, y, r) => {
          for (let p = 0; p < 6; p++) {
            const a = (p / 6) * Math.PI * 2;
            ctx.beginPath();
            ctx.ellipse(x + Math.cos(a) * r * 0.62, y + Math.sin(a) * r * 0.62, r * 0.42, r * 0.26, a, 0, Math.PI * 2);
            ctx.fill();
          }
          ctx.globalCompositeOperation = 'destination-out';
          ctx.beginPath();
          ctx.arc(x, y, r * 0.22, 0, Math.PI * 2);
          ctx.fill();
          ctx.globalCompositeOperation = 'source-over';
          ctx.lineWidth = 3;
          ctx.beginPath();
          ctx.arc(x, y, r * 1.12, 0, Math.PI * 2);
          ctx.stroke();
        };
        for (let y = 64; y < 512; y += 128) for (let x = (y / 128) % 2 ? 128 : 64; x < 512; x += 128) flower(x, y, 38);
        ctx.globalCompositeOperation = 'destination-in';
        ctx.fillRect(12, 12, 488, 488);
        ctx.globalCompositeOperation = 'source-over';
        // A scalloped hem at the bottom.
        for (let x = 12; x < 500; x += 40) {
          ctx.beginPath();
          ctx.arc(x + 20, 488, 20, 0, Math.PI);
          ctx.fill();
        }
        break;
      }
      case 'lamp': {
        stem([[256, 0], [256, 250]], 4, 4);
        ctx.beginPath();
        ctx.moveTo(240, 250);
        ctx.lineTo(272, 250);
        ctx.lineTo(272, 268);
        ctx.bezierCurveTo(360, 280, 420, 330, 430, 400);
        ctx.lineTo(82, 400);
        ctx.bezierCurveTo(92, 330, 152, 280, 240, 268);
        ctx.closePath();
        ctx.fill();
        break;
      }
      case 'glass': {
        // A wine glass: light passes through the bowl, the rim and stem are darker.
        ctx.save();
        ctx.beginPath();
        ctx.moveTo(170, 60);
        ctx.bezierCurveTo(160, 200, 190, 280, 256, 290);
        ctx.bezierCurveTo(322, 280, 352, 200, 342, 60);
        ctx.closePath();
        ctx.globalAlpha = 0.45;
        ctx.fill();
        ctx.globalAlpha = 1;
        ctx.lineWidth = 9;
        ctx.stroke();
        ctx.restore();
        // A bright caustic where the bowl focuses the light.
        ctx.globalCompositeOperation = 'destination-out';
        ctx.beginPath();
        ctx.ellipse(256, 238, 40, 18, 0, 0, Math.PI * 2);
        ctx.globalAlpha = 0.8;
        ctx.fill();
        ctx.globalAlpha = 1;
        ctx.globalCompositeOperation = 'source-over';
        stem([[256, 288], [256, 450]], 9, 7);
        ctx.beginPath();
        ctx.ellipse(256, 455, 80, 12, 0, 0, Math.PI * 2);
        ctx.fill();
        break;
      }
    }
    ctx.restore();
}

  /** The texture array of silhouettes (drawn the first time a shadow needs one), with picture layers after them. */
  _stampTex() {
    if (this.stampTex) return this.stampTex;
    const R = Renderer;
    const gl = this.gl;
    const S = 512;
    const t = gl.createTexture();
    gl.activeTexture(gl.TEXTURE6);
    gl.bindTexture(gl.TEXTURE_2D_ARRAY, t);
    gl.texStorage3D(gl.TEXTURE_2D_ARRAY, 10, gl.R8, S, S, R.STAMPS.length + R.STAMP_PICS);
    gl.texParameteri(gl.TEXTURE_2D_ARRAY, gl.TEXTURE_WRAP_S, gl.CLAMP_TO_EDGE);
    gl.texParameteri(gl.TEXTURE_2D_ARRAY, gl.TEXTURE_WRAP_T, gl.CLAMP_TO_EDGE);
    gl.texParameteri(gl.TEXTURE_2D_ARRAY, gl.TEXTURE_MIN_FILTER, gl.LINEAR_MIPMAP_LINEAR);
    gl.texParameteri(gl.TEXTURE_2D_ARRAY, gl.TEXTURE_MAG_FILTER, gl.LINEAR);
    gl.pixelStorei(gl.UNPACK_ALIGNMENT, 1);
    const c = document.createElement('canvas');
    c.width = c.height = S;
    const ctx = c.getContext('2d', { willReadFrequently: true });
    const mask = new Uint8Array(S * S);
    R.STAMPS.forEach((st, i) => {
      ctx.clearRect(0, 0, S, S);
      R.drawStamp(ctx, st.id, S);
      const d = ctx.getImageData(0, 0, S, S).data;
      for (let j = 0; j < mask.length; j++) mask[j] = d[j * 4 + 3];
      gl.texSubImage3D(gl.TEXTURE_2D_ARRAY, 0, 0, 0, i, S, S, 1, gl.RED, gl.UNSIGNED_BYTE, mask);
    });
    mask.fill(0);
    for (let i = 0; i < R.STAMP_PICS; i++) gl.texSubImage3D(gl.TEXTURE_2D_ARRAY, 0, 0, 0, R.STAMPS.length + i, S, S, 1, gl.RED, gl.UNSIGNED_BYTE, mask);
    gl.generateMipmap(gl.TEXTURE_2D_ARRAY);
    gl.pixelStorei(gl.UNPACK_ALIGNMENT, 4);
    gl.activeTexture(gl.TEXTURE0);
    this.stampTex = t;
    this.shPics = [];
    return t;
  }

  hasShadowPicture(id) {
    return !!this.shPics && this.shPics.includes(id);
  }

  /**
   * Make a picture cast a shadow: it goes into a picture layer (the oldest is reused when all are
   * taken). A picture with a transparent background casts the shape of what is in it; on a plain
   * background, what stands out from the background does.
   */
  setShadowPicture(id, source) {
    const R = Renderer;
    const gl = this.gl;
    this._stampTex();
    let slot = this.shPics.indexOf(id);
    if (slot < 0) {
      if (this.shPics.length >= R.STAMP_PICS) this.shPics.shift();
      this.shPics.push(id);
      slot = this.shPics.length - 1;
    }
    // Layers follow the list's order, so all of them are written again (at most four).
    const S = 512;
    const c = document.createElement('canvas');
    c.width = c.height = S;
    const ctx = c.getContext('2d', { willReadFrequently: true });
    gl.activeTexture(gl.TEXTURE6);
    gl.bindTexture(gl.TEXTURE_2D_ARRAY, this.stampTex);
    gl.pixelStorei(gl.UNPACK_ALIGNMENT, 1);
    this.shPicSrc = this.shPicSrc || new Map();
    this.shPicSrc.set(id, source);
    this.shPics.forEach((pid, i) => {
      const src = this.shPicSrc.get(pid);
      if (src) gl.texSubImage3D(gl.TEXTURE_2D_ARRAY, 0, 0, 0, R.STAMPS.length + i, S, S, 1, gl.RED, gl.UNSIGNED_BYTE, R.pictureMask(ctx, src, S));
    });
    for (const k of [...this.shPicSrc.keys()]) if (!this.shPics.includes(k)) this.shPicSrc.delete(k);
    gl.generateMipmap(gl.TEXTURE_2D_ARRAY);
    gl.pixelStorei(gl.UNPACK_ALIGNMENT, 4);
    gl.activeTexture(gl.TEXTURE0);
  }

  /** A picture as a shadow mask of side S (fitted, centred), from its transparency or its contrast with its background. */
  static pictureMask(ctx, src, S) {
    const w = src.naturalWidth || src.width;
    const h = src.naturalHeight || src.height;
    const k = (S * 0.96) / Math.max(w, h, 1);
    ctx.clearRect(0, 0, S, S);
    ctx.drawImage(src, (S - w * k) / 2, (S - h * k) / 2, w * k, h * k);
    const d = ctx.getImageData(0, 0, S, S).data;
    const n = S * S;
    const out = new Uint8Array(n);
    // Inside the picture's own box, how many pixels are see-through?
    const x0 = Math.ceil((S - w * k) / 2) + 1;
    const y0 = Math.ceil((S - h * k) / 2) + 1;
    const x1 = Math.floor((S + w * k) / 2) - 2;
    const y1 = Math.floor((S + h * k) / 2) - 2;
    let clear = 0;
    let all = 0;
    for (let y = y0; y <= y1; y += 4) {
      for (let x = x0; x <= x1; x += 4) {
        all++;
        if (d[(y * S + x) * 4 + 3] < 200) clear++;
      }
    }
    if (clear > all * 0.03) {
      for (let i = 0; i < n; i++) out[i] = d[i * 4 + 3];
      return out;
    }
    // A plain background: its brightness from the picture's edge, and each pixel's difference from it.
    const lum = (i) => (d[i * 4] * 0.2126 + d[i * 4 + 1] * 0.7152 + d[i * 4 + 2] * 0.0722) / 255;
    let bg = 0;
    let m = 0;
    for (let x = x0; x <= x1; x += 2) {
      bg += lum(y0 * S + x) + lum(y1 * S + x);
      m += 2;
    }
    for (let y = y0; y <= y1; y += 2) {
      bg += lum(y * S + x0) + lum(y * S + x1);
      m += 2;
    }
    bg /= Math.max(1, m);
    let far = 0.05;
    for (let i = 0; i < n; i += 3) if (d[i * 4 + 3] > 200) far = Math.max(far, Math.abs(lum(i) - bg));
    for (let i = 0; i < n; i++) {
      if (d[i * 4 + 3] < 128) continue;
      const v = Math.min(1, Math.max(0, (Math.abs(lum(i) - bg) / far - 0.12) / 0.6));
      out[i] = Math.round(v * v * (3 - 2 * v) * 255);
    }
    return out;
  }

  /**
   * Set the picture of layer i (0 image, 1 text) from an image, bitmap or canvas; null clears it.
   * `info` can carry extra sizing data (fontPx for text).
   */
  setSprite(i, source, info = {}) {
    const gl = this.gl;
    gl.activeTexture(gl.TEXTURE3 + i);
    gl.bindTexture(gl.TEXTURE_2D, this.sprTex[i]);
    if (!source) {
      gl.texImage2D(gl.TEXTURE_2D, 0, gl.RGBA, 1, 1, 0, gl.RGBA, gl.UNSIGNED_BYTE, new Uint8Array(4));
      this.sprInfo[i] = null;
    } else {
      gl.pixelStorei(gl.UNPACK_PREMULTIPLY_ALPHA_WEBGL, false);
      gl.texImage2D(gl.TEXTURE_2D, 0, gl.RGBA, gl.RGBA, gl.UNSIGNED_BYTE, source);
      gl.generateMipmap(gl.TEXTURE_2D);
      gl.texParameteri(gl.TEXTURE_2D, gl.TEXTURE_MIN_FILTER, gl.LINEAR_MIPMAP_LINEAR);
      const w = source.naturalWidth || source.width;
      const h = source.naturalHeight || source.height;
      this.sprInfo[i] = { w, h, ...info };
    }
    gl.activeTexture(gl.TEXTURE0);
  }

  /** Placement, size and look of the image and text layers for this frame. */
  _packSprites(state, aspect, fit = 1) {
    const R = Renderer;
    const S = this.spr;
    S.B.fill(0);
    S.re.fill(0);
    const place = (v) => (v === 'over' ? 2 : 1);
    const im = state.image;
    const ii = this.sprInfo[0];
    if (im && im.on && ii) {
      const ia = ii.w / ii.h;
      const cover = im.fit !== 'contain';
      let w;
      let hh;
      if ((ia > aspect) === cover) {
        hh = 1;
        w = ia;
      } else {
        w = aspect;
        hh = aspect / ia;
      }
      // A picture covers (or fits in) the canvas, which with Fit is larger in the design's units.
      const k = Math.max(0.01, im.scale ?? 1) * fit;
      const a = ((im.rotation || 0) * Math.PI) / 180;
      S.A.set([((im.x ?? 0.5) - 0.5) * aspect, (im.y ?? 0.5) - 0.5, (w * k) / 2, (hh * k) / 2], 0);
      S.B.set([Math.cos(a), Math.sin(a), im.opacity ?? 1, place(im.place)], 0);
      S.C.set([R.BLENDS[im.blend] ?? 0, im.distort ? 1 : 0, im.colorize || 0, im.fill ? 1 : 0], 0);
      S.tint.set(R.hex(im.tint || '#ffffff'), 0);
      // Recolor (Hueloop's own preset pictures): each slot's reference color in the picture and the
      // color picked for it.
      const from = Array.isArray(im.recolorFrom) && /^img-pic-/.test(im.asset || '') ? im.recolorFrom : [];
      const to = [state.recolor?.flower, state.recolor?.ground];
      const hx = /^#[0-9a-f]{6}$/i;
      for (let k = 0; k < 2; k++) {
        const f = from[k];
        const t = to[k];
        if (!hx.test(f || '') || !hx.test(t || '') || f.toLowerCase() === t.toLowerCase()) continue;
        S.re.set([...R.oklab(f), 0, ...R.oklab(t), 1], k * 8);
      }
    }
    const tx = state.text;
    const ti = this.sprInfo[1];
    if (tx && tx.on && ti && ti.full) {
      // All the text drawn over the whole canvas, at full height and the canvas's own shape.
      S.A.set([0, 0, ti.aspect / 2, 0.5], 4);
      S.B.set([1, 0, tx.opacity ?? 1, place(tx.place)], 4);
      S.C.set([R.BLENDS[tx.blend] ?? 0, tx.distort ? 1 : 0, 0, 0], 4);
    } else if (tx && tx.on && ti && ti.fontPx) {
      let unit = Math.max(0.005, tx.size || 0.1) / ti.fontPx;
      // On a canvas taller than square, a title wider than the canvas is made smaller to fit across it.
      const room = 0.47 * aspect * fit;
      if (aspect < 1 && (ti.w * unit) / 2 > room) unit *= room / ((ti.w * unit) / 2);
      const a = ((tx.rotation || 0) * Math.PI) / 180;
      S.A.set([((tx.x ?? 0.5) - 0.5) * aspect, (tx.y ?? 0.5) - 0.5, (ti.w * unit) / 2, (ti.h * unit) / 2], 4);
      S.B.set([Math.cos(a), Math.sin(a), tx.opacity ?? 1, place(tx.place)], 4);
      S.C.set([R.BLENDS[tx.blend] ?? 0, tx.distort ? 1 : 0, 0, 0], 4);
    }
  }

  _setSprites(p) {
    const gl = this.gl;
    const S = this.spr;
    gl.activeTexture(gl.TEXTURE3);
    gl.bindTexture(gl.TEXTURE_2D, this.sprTex[0]);
    gl.activeTexture(gl.TEXTURE4);
    gl.bindTexture(gl.TEXTURE_2D, this.sprTex[1]);
    gl.activeTexture(gl.TEXTURE0);
    this._int(p, 'u_spr0', 3);
    this._int(p, 'u_spr1', 4);
    this._arr(p, 'u_sprA', S.A, 4);
    this._arr(p, 'u_sprB', S.B, 4);
    this._arr(p, 'u_sprC', S.C, 4);
    this._arr(p, 'u_sprTint', S.tint, 3);
    this._arr(p, 'u_sprRe', S.re, 4);
  }

  static hex(h) {
    const s = String(h || '#000000').replace('#', '');
    const n = parseInt(s.length === 3 ? s.replace(/./g, '$&$&') : s, 16) || 0;
    return [((n >> 16) & 255) / 255, ((n >> 8) & 255) / 255, (n & 255) / 255];
  }

  /** Hex color to linear RGB (scene pass works in linear light). */
  static lin(h) {
    return Renderer.hex(h).map((c) => (c <= 0.04045 ? c / 12.92 : Math.pow((c + 0.055) / 1.055, 2.4)));
  }

  /** Hex color to OKLab a/b (for split toning). */
  static oklab(h) {
    const [r, g, b] = Renderer.lin(h);
    const l = Math.cbrt(0.4122214708 * r + 0.5363325363 * g + 0.0514459929 * b);
    const m = Math.cbrt(0.2119034982 * r + 0.6806995451 * g + 0.1073969566 * b);
    const s2 = Math.cbrt(0.0883024619 * r + 0.2817188376 * g + 0.6299787005 * b);
    return [0.2104542553 * l + 0.793617785 * m - 0.0040720468 * s2, 1.9779984951 * l - 2.428592205 * m + 0.4505937099 * s2, 0.0259040371 * l + 0.7827717662 * m - 0.808675766 * s2];
  }

  static oklabAB(h) {
    const [r, g, b] = Renderer.lin(h);
    const l = Math.cbrt(0.4122214708 * r + 0.5363325363 * g + 0.0514459929 * b);
    const m = Math.cbrt(0.2119034982 * r + 0.6806995451 * g + 0.1073969566 * b);
    const s2 = Math.cbrt(0.0883024619 * r + 0.2817188376 * g + 0.6299787005 * b);
    return [1.9779984951 * l - 2.428592205 * m + 0.4505937099 * s2, 0.0259040371 * l + 0.7827717662 * m - 0.808675766 * s2];
  }

  /**
   * How the design is framed on a canvas taller than square (state.canvas.frame): how far it is
   * zoomed out, 1 (as on a wide canvas, cut down to its middle) to 1 / aspect (as wide as on a
   * 16:9 canvas). 'fill' is 1 and 'fit' is the most. 'auto' (the default) zooms out only as far as
   * the design's own content needs to be seen whole across the width (contentFit): a title, a glass
   * card, a round object. A design with none of those, or laid out for a phone (objectFrame
   * about 9:16), fills as it always has.
   */
  static frameFit(state, aspect) {
    if (!(aspect > 0) || aspect >= 1) return 1;
    const f = state?.canvas?.frame;
    if (f === 'fill') return 1;
    const full = 1 / aspect;
    if (f === 'fit') return full;
    const of = state?.objectFrame || 0;
    if (of > 0 && of <= 0.65) return 1;
    const need = Renderer.contentFit(state, aspect);
    // Steps of 5%, so content that moves a little doesn't make the frame breathe.
    return Math.min(full, Math.max(1, Math.ceil(need * 20 - 1e-6) / 20));
  }

  /**
   * How far a tall canvas must zoom out for the design's content to fit across it: text, a glass
   * card or circle, and round objects (those that are whole on a wide canvas; a planet's limb
   * rising from below is meant to be cut). Positions are shares of the canvas, sizes shares of its
   * height, so a body half as wide as the canvas is tall needs 2 * (offset + half / aspect).
   */
  static contentFit(state, aspect) {
    const WIDE = 16 / 9;
    const MARGIN = 0.94;
    let need = 1;
    const add = (x, half) => {
      if (!(half > 0) || half > 0.5) return;
      const off = Math.abs((x ?? 0.5) - 0.5);
      if (off * WIDE + half > 0.5 * WIDE * 1.02) return; // cut on a wide canvas too
      need = Math.max(need, (2 * (off + half / aspect)) / MARGIN);
    };
    for (const el of state?.elements || []) {
      if (el.on === false || !Renderer.ROUND_OBJECTS.has(el.type)) continue;
      add(el.x, Math.max(0, el.size || 0) * (Renderer.ROUND_OBJECTS.get(el.type) || 1));
    }
    const G = state?.glass;
    if (G && G.style && G.style !== 'none' && (G.maskShape === 'card' || G.maskShape === 'circle')) add(G.maskX, (G.maskW ?? 1) / 2);
    const t = state?.text;
    if (t && t.on && t.content && !t.blocks?.length) {
      const longest = Math.max(...String(t.content).replace(/\{[a-z]+\}/g, '00:00').split('\n').map((l) => l.length));
      const em = (t.upper || (t.weight || 400) >= 700 ? 0.66 : 0.56) + (t.spacing || 0);
      add(t.x, 0.5 * Math.max(0.005, t.size || 0.1) * longest * em);
    }
    return need;
  }

  /**
   * How object positions stretch across the canvas. Objects are placed across the width of the
   * frame they were laid out for (state.objectFrame, width / height; 0 = the canvas itself), kept
   * centred, so a layout made for a phone keeps its shape on a wide canvas: x is scaled about the
   * middle by this much.
   */
  static objectScale(state, aspect) {
    const f = state?.objectFrame || 0;
    return f > 0 && aspect > 0 ? f / aspect : 1;
  }

  /**
   * Animated position, size and phase of an object (canvas uv; size in canvas heights). fx is
   * objectScale: x is placed across the object frame, centred in the canvas.
   */
  static elementPose(el, i, loopT, fx = 1) {
    const ph = loopT * Math.PI * 2;
    const fs = Math.round(el.floatSpeed || 1);
    const off = i * 1.37;
    return {
      x: 0.5 + (el.x + (el.floatX || 0) * Math.sin(ph * fs + off) - 0.5) * fx,
      y: el.y + (el.floatY || 0) * Math.cos(ph * fs + off),
      size: el.size * (1 + (el.pulse || 0) * 0.5 * Math.sin(ph * Math.round(el.pulseSpeed || 1))),
      spin: Math.round(el.spin || 0) * ph,
    };
  }

  /**
   * A drawn shape at this moment: its position (canvas uv), angle (radians), opacity, how much of
   * it is drawn (0..1) and how far its dashes have travelled. Every motion is whole cycles per loop.
   */
  static shapePose(sh, i, loopT) {
    const ph = loopT * Math.PI * 2;
    const cyc = Math.max(1, Math.round(sh.animCycles || 1));
    const amt = sh.animAmount ?? 0.5;
    const out = { x: sh.x, y: sh.y, rot: ((sh.rotation || 0) * Math.PI) / 180, opacity: sh.opacity ?? 1, reveal: 1, dash: 0, seed: 0 };
    const sm = (a, b, v) => {
      const t = Math.min(1, Math.max(0, (v - a) / (b - a)));
      return t * t * (3 - 2 * t);
    };
    switch (sh.anim) {
      case 'draw': {
        // Draws itself in, holds, then fades before the next pass.
        const f = (loopT * cyc) % 1;
        out.reveal = sm(0, 0.35 + 0.3 * (1 - amt), f);
        out.opacity *= 1 - sm(0.84, 1, f);
        break;
      }
      case 'pulse':
        out.opacity *= 1 - amt * (0.5 - 0.5 * Math.cos(ph * cyc));
        break;
      case 'blink': {
        const k = Math.floor(loopT * cyc * 8);
        const r = Math.abs(Math.sin((k + 1) * 12.9898 + (sh.seed || 0) * 78.233 + i) * 43758.5453) % 1;
        out.opacity *= r < 0.25 + 0.5 * amt ? 0.15 : 1;
        break;
      }
      case 'drift':
        out.x += (amt * 0.03 * Math.cos(ph * cyc + i * 1.3)) / 1.7778;
        out.y += amt * 0.03 * Math.sin(ph * cyc + i * 1.3);
        break;
      case 'spin':
        out.rot += ph * cyc * (amt < 0 ? -1 : 1);
        break;
      case 'dash':
        out.dash = loopT * cyc * 4;
        break;
      case 'boil': {
        // Redraws the hand-drawn wobble a few times a second, like a cartoon line; a whole number of
        // steps per loop so the last frame leads back into the first.
        const n = Math.max(2, Math.round(4 + 12 * amt)) * cyc;
        out.seed = (Math.floor(loopT * n) % n) * 7.31;
        break;
      }
      default:
    }
    return out;
  }

  /**
   * The garden's scenes as lists of parts for gardenView, back to front, each of 32 numbers (see
   * there). Places are in heights of the picture from its middle; `wide` (1 in a tall picture, more
   * in a wide one) spreads them. Colors: two of the eight by name, how far to mix them, how light.
   */
  static gardenScene(layout, aspect = 0.5625, seed = 3) {
    const key = `${layout}|${aspect.toFixed(2)}|${seed}`;
    const memo = (Renderer._gardens ||= new Map());
    if (memo.has(key)) return memo.get(key);
    const N = { dark: 0, sky: 1, mid: 2, pet: 3, pet2: 4, lit: 5, heart: 6, green: 7, white: 8, black: 9 };
    const k = (c) => (typeof c === 'string' ? [N[c], N[c], 0, 1] : [N[c[0]], N[c[1]], c[2], c[3] ?? 1]);
    const out = [];
    const part = (type, x, y, reach, b, c, c0, c1, lit, point, g, h) => out.push([type, x, y, reach, ...b, ...c, ...k(c0), ...k(c1 || c0), ...k(lit || 'lit').slice(0, 3), point || 0, ...(g || [0, 0, 0, 0]), ...(h || [0, 0, 0, 0])]);
    let s = (Math.round(seed) * 7919 + 13) % 2147483647;
    const rnd = () => (s = (s * 16807) % 2147483647) / 2147483647;
    const far = 9;
    const wash = (angle, from, to, c, { a = 1, bend = 0, wob = 0, ph = 0, x = 0, y = 0 } = {}) => part(0, x, y, far, [angle, from, to, bend], [wob, 0, a, ph], c);
    const fill = (c) => part(0, 0, 0, far, [0, -9, -8, 0], [0, 0, 1, 0], c);
    const cloud = (scale, from, to, c, a = 1, rough = 0.5, ph = 0) => part(3, 0, 0, far, [0, from, to, scale], [rough, 0, a, ph], c);
    const glow = (x, y, rx, ry, c, a = 1, rot = 0, p = 1) => part(1, x, y, Math.max(rx, ry) * 2.6, [rot, rx, ry, p], [0, 0, a, 0], c);
    const shine = (x, y, rx, ry, c, a = 1, rot = 0, p = 1) => part(2, x, y, Math.max(rx, ry) * 2.6, [rot, rx, ry, p], [0, 0, a, 0], c);
    const ember = (x, y, q, a = 1, rot = 0, tall = 1.25) => {
      shine(x, y, q * 3, q * 2.8 * tall, ['heart', 'green', 0.35], 0.5 * a, rot);
      shine(x, y, q * 1.7, q * 1.6 * tall, 'heart', 0.95 * a, rot);
      shine(x, y, q * 0.85, q * 0.9 * tall, ['lit', 'heart', 0.25], a, rot);
      shine(x, y, q * 0.3, q * 0.4 * tall, 'lit', 0.9 * a, rot);
    };
    const petal = (x, y, an, L, W, o = {}) => part(4, x, y, L * 1.3 + 2 * (o.b ?? 0.006) + W, [an, L, W, o.k ?? 1.4], [o.b ?? 0.006, o.th ?? 0.5, o.op ?? 1, o.sd ?? rnd() * 90], o.c0 || 'pet', o.c1 || o.c0 || 'pet', o.lit, o.pt, [o.sw ?? 0, 0, 0, 0]);
    const heart = (x, y, rx, ry, o = {}) => part(5, x, y, Math.max(rx, ry) * 1.2 + 2 * (o.b ?? 0.006) + 0.02, [o.rot || 0, rx, ry, 0], [o.b ?? 0.006, o.th ?? 0.5, o.op ?? 1, o.sd ?? rnd() * 90], o.c0 || 'heart', o.c1 || ['heart', 'dark', 0.6], o.lit, 0, [o.sw ?? 0, 0, 0, 0]);
    const mum = (x, y, R, o = {}) => part(6, x, y, R * 1.4 + 2 * (o.b ?? 0.01), [o.turn || 0, R, o.sq ?? 0.75, 0], [o.b ?? 0.01, o.th ?? 0.5, 1, o.sd ?? rnd() * 90], o.c0, o.c1, o.lit, 0, [0, o.n ?? 18, 0, 0]);
    const veil = (x, y, an, L, W, kk, hot, smear, sd) => part(7, x, y, L * (1.3 + smear) + W, [an, L, W, kk], [0, hot, 1, sd], 'pet2', ['pet', 'white', 0.55], 'lit', 0, [0, smear, 0, 0]);
    const stem = (x, y, cx, cy, ex, ey, w0, w1, o = {}) => part(8, x, y, Math.hypot(ex - x, ey - y) + Math.hypot(cx - x, cy - y) + 0.06, [0, w0, w1, 0], [o.b ?? 0.006, 0, o.op ?? 1, 0], o.c0 || 'green', o.c1 || ['green', 'dark', 0.6], 'lit', 0, [o.sw ?? 0, 0, 0, 0], [cx - x, cy - y, ex - x, ey - y]);
    /** An open flower at a slant: its petals (some in the shade), then its heart. */
    const flower = (x, y, R, o = {}) => {
      const n = o.n ?? 9;
      const sq = o.sq ?? 0.8;
      const turn = o.turn ?? 0;
      const sw = rnd() * 6;
      const order = [...Array(n).keys()].filter((i) => i % 2 === 0).concat([...Array(n).keys()].filter((i) => i % 2));
      for (const i of order) {
        const a = ((i + 0.45 * (rnd() - 0.5)) / n) * 2 * Math.PI;
        const vx = Math.cos(a);
        const vy = Math.sin(a) * sq;
        const l = Math.hypot(vx, vy);
        const lost = (o.lost ?? 0) * rnd();
        petal(x, y, Math.atan2(vy, vx) + turn, R * l * (0.84 + 0.28 * rnd()), (o.W ?? 0.17) * R * (0.8 + 0.35 * rnd()) * (0.72 + 0.28 * (1 + sq - l)), {
          k: o.k, b: o.b, c0: o.c0, c1: o.c1, lit: o.lit, pt: o.pt, sw, th: (o.th ?? 0.6) * (1 - 0.7 * lost), op: 1 - Math.max(0, lost - 0.25) * 1.15,
        });
      }
      if (o.hr) heart(x, y - 0.12 * o.hr * R, o.hr * R, o.hr * R * (0.72 + 0.28 * sq), { b: o.b, c0: o.h0, c1: o.h1, lit: o.lit, sw, rot: turn, th: o.th });
    };
    /** A cup flower from the side: six paddles standing up from its foot. */
    const cup = (x, y, R, o = {}) => {
      const up = -Math.PI / 2 + (o.lean || 0);
      const w = o.open ?? 1;
      const sw = rnd() * 6;
      for (const [a, l, wd, g, t] of [[-0.3, 1, 0.24, 0.8, 0.5], [0.34, 1.03, 0.24, 0.92, 0.9], [-0.98, 0.8, 0.17, 0.7, 0.4], [1.02, 0.86, 0.17, 0.95, 1.2], [0.06, 0.9, 0.25, 0.98, 0.8], [-0.56, 0.8, 0.25, 0.9, 0.5], [0.6, 0.76, 0.24, 1.04, 1]]) {
        const j = 0.8 + 0.4 * rnd();
        const dim = (c) => { const q = k(c); return [Object.keys(N)[q[0]], Object.keys(N)[q[1]], q[2], q[3] * g]; };
        petal(x, y, up + a * w * j, R * l * (0.86 + 0.28 * rnd()), R * wd * (0.85 + 0.3 * rnd()), { k: 1.75, b: o.b, c0: dim(o.c0), c1: dim(o.c1), lit: o.lit, th: (o.th ?? 0.5) * t, sw, op: o.op, pt: 0.3 });
      }
    };
    const bowl = (x, y, R, o = {}) => {
      const up = -Math.PI / 2 + (o.lean || 0);
      const sw = rnd() * 6;
      const n = o.n ?? 15;
      for (let i = 0; i < n; i++) {
        const u = i / (n - 1);
        const a = (i % 2 ? 1 : -1) * (1.5 - 1.25 * u) * (0.85 + 0.3 * rnd());
        const g = 0.62 + 0.3 * u + 0.28 * rnd();
        const q0 = k(o.c0);
        const q1 = k(rnd() < 0.3 && o.c2 ? o.c2 : o.c1);
        const nm = Object.keys(N);
        petal(x + R * 0.1 * (rnd() - 0.5), y + R * 0.2 * u, up + a, R * (0.98 - 0.3 * u) * (0.85 + 0.3 * rnd()), R * (0.15 + 0.07 * rnd()), { k: 1.5, b: o.b * (0.85 + 0.5 * rnd()), c0: [nm[q0[0]], nm[q0[1]], q0[2], q0[3] * g], c1: [nm[q1[0]], nm[q1[1]], q1[2], q1[3] * g], lit: o.lit, th: (o.th ?? 0.5) * (0.4 + 1.1 * rnd()), sw, pt: 0.15 });
      }
    };
    const W = Math.max(aspect / 0.5625, 1);
    const half = aspect / 2;
    let light = -2.2;
    let split = -0.6;
    let patch = 0;

    if (layout === 'memory') {
      light = 2.15; split = 2.2;
      const d = Math.PI / 2;
      wash(d, -0.42, -0.08, 'sky', { bend: 0.3 });
      wash(d, -0.2, 0.12, ['sky', 'mid', 0.42], { bend: 0.25 });
      wash(d, -0.04, 0.34, 'mid', { bend: 0.15 });
      wash(d, 0.22, 0.56, ['mid', 'lit', 0.26]);
      glow(half * 1.06, 0.3, half * 0.17, 0.3, 'lit', 0.75, 0, 1.2);
      glow(-half * 1.08, 0.34, half * 0.15, 0.26, 'lit', 0.6, 0, 1.2);
      glow(0, 0.56, half * 1.2, 0.1, ['mid', 'lit', 0.6], 0.5);
      const b = 0.0205;
      const [x, y] = [-0.03, -0.118];
      stem(0.03, 0.215, 0.055, 0.19, 0.094, 0.135, 0.008, 0.011, { b: b * 1.05, c0: ['green', 'dark', 0.45, 0.9], c1: ['green', 'dark', 0.6, 0.8] });
      stem(0.022, 0.385, 0.045, 0.37, 0.072, 0.315, 0.008, 0.009, { b: b * 1.05, c0: ['green', 'lit', 0.55, 0.9], c1: ['green', 'lit', 0.4, 0.75] });
      stem(x + 0.05, y + 0.06, 0.036, 0.15, 0.01, 0.56, 0.0075, 0.018, { b: b * 0.75, c0: ['green', 'lit', 0.22, 1.05], c1: ['green', 'dark', 0.4, 0.9], sw: 1 });
      stem(x + 0.072, y + 0.052, x + 0.066, y + 0.08, x + 0.052, y + 0.115, 0.015, 0.01, { b: b * 0.9, c0: ['dark', 'green', 0.18] });
      const P = (a, L, w, kk, c0, c1, lit, th, sd) => petal(x, y, a, L, w, { k: kk, b, c0, c1, lit, th, sd, sw: 1 });
      P(-2.62, 0.17, 0.045, 1.35, 'pet2', ['pet', 'sky', 0.26], 'pet2', 0.6, 1);
      P(-1.66, 0.177, 0.046, 1.35, ['pet', 'pet2', 0.55], ['pet', 'pet2', 0.4], ['pet2', 'lit', 0.6], 0.85, 2);
      P(-0.86, 0.207, 0.046, 1.45, ['pet', 'pet2', 0.3], 'pet', ['lit', 'pet2', 0.2], 0.6, 3);
      P(-0.27, 0.212, 0.048, 1.45, ['pet', 'pet2', 0.35], ['pet', 'pet', 0, 1.03], ['pet', 'sky', 0.3], 0.3, 4);
      P(2.85, 0.2, 0.05, 1.4, ['pet2', 'lit', 0.35], ['pet', 'pet2', 0.6], ['pet2', 'lit', 0.65], 0.85, 5);
      P(2.2, 0.197, 0.047, 1.35, ['pet2', 'lit', 0.45], ['pet', 'pet2', 0.18], ['pet2', 'lit', 0.5], 0.55, 6);
      shine(x + 0.122, y - 0.155, 0.032, 0.02, 'lit', 0.6, -0.5);
      shine(x + 0.15, y - 0.045, 0.04, 0.03, 'pet', 0.5);
      shine(x + 0.09, y - 0.1, 0.035, 0.045, 'pet', 0.45, 0.6);
      shine(x - 0.02, y - 0.13, 0.03, 0.035, 'pet', 0.3);
      shine(x - 0.11, y + 0.045, 0.045, 0.025, 'pet', 0.35);
      shine(x - 0.06, y + 0.115, 0.03, 0.04, 'pet', 0.4);
      shine(x - 0.15, y + 0.075, 0.06, 0.03, 'lit', 0.4, 0.3);
      shine(x - 0.1, y + 0.13, 0.03, 0.05, 'lit', 0.35, 0.6);
      part(11, x + 0.004, y + 0.012, 0.13, [-2.35, 0.05, 0.016, 1.05], [0, 0, 0, 0], 'heart');
      // (The heart: a crescent, its lower half behind the petals in front.)
      glow(x - 0.032, y - 0.004, 0.024, 0.036, ['heart', 'lit', 0.28], 1, 0.35, 1.7);
      glow(x - 0.006, y - 0.034, 0.038, 0.02, ['heart', 'lit', 0.16], 1, -0.25, 1.7);
      shine(x - 0.014, y - 0.03, 0.03, 0.014, 'heart', 0.5, -0.45);
      P(1.05, 0.11, 0.05, 1.05, ['pet', 'pet2', 0.55], ['pet', 'pet2', 0.45], 'pet', 0.2, 7);
      glow(x + 0.014, y + 0.014, 0.036, 0.026, ['pet', 'pet2', 0.6], 0.95, 0.5, 1.5);
    } else if (layout === 'glass') {
      const d = Math.PI / 2;
      wash(d, -0.5, 0.0, 'sky');
      wash(d, 0.0, 0.34, ['sky', 'mid', 0.5]);
      wash(d, 0.28, 0.56, 'mid');
      const [x, y] = [-0.005, -0.025];
      stem(x - 0.03, y + 0.07, -0.105, 0.2, -0.137, 0.56, 0.005, 0.006, { b: 0.0022, c0: ['green', 'mid', 0.4], c1: 'green' });
      glow(x - 0.16, y - 0.17, 0.17, 0.1, 'mid', 0.5, 0.9);
      glow(x + 0.19, y + 0.085, 0.19, 0.07, 'mid', 0.5, 0.25);
      glow(x - 0.05, y - 0.1, 0.13, 0.15, 'mid', 0.3);
      veil(x, y, -2.1, 0.3, 0.06, 1.2, -1, 0.7, 1);
      veil(x, y, -1.86, 0.3, 0.05, 1.3, 1, 0.25, 9);
      veil(x, y, -1.62, 0.285, 0.076, 1.5, -1, 0, 2);
      veil(x, y, -1.12, 0.185, 0.05, 1.6, 1, 0, 3);
      veil(x, y, -0.46, 0.245, 0.09, 1.6, 1, 0, 4);
      veil(x, y, -2.78, 0.21, 0.034, 1.25, -1, 0.35, 5);
      veil(x, y, 0.14, 0.25, 0.036, 1.1, -1, 0.15, 6);
      veil(x - 0.03, y + 0.03, 0.3, 0.33, 0.048, 1.15, 1, 0.8, 7);
      veil(x - 0.03, y + 0.03, 0.5, 0.25, 0.03, 1.2, -1, 0.4, 10);
      veil(x - 0.03, y + 0.045, 0.88, 0.235, 0.054, 1.5, 1, 0, 8);
      shine(x - 0.03, y - 0.02, 0.07, 0.07, 'pet', 0.55);
      shine(x - 0.11, y - 0.14, 0.03, 0.12, 'lit', 0.4, -0.45);
      shine(x + 0.05, y + 0.1, 0.1, 0.025, 'lit', 0.45, 0.5);
      shine(x + 0.11, y + 0.02, 0.09, 0.02, 'lit', 0.35, 0.05);
      shine(x + 0.11, y + 0.19, 0.03, 0.03, 'lit', 0.45, 0.8);
      part(9, x + 0.004, y - 0.004, 0.07, [0, 0.055, 0, 0], [0, 0, 0.9, 0], 'lit', ['lit', 'heart', 0.5]);
      heart(x + 0.004, y - 0.004, 0.026, 0.026, { b: 0.0025, c0: ['heart', 'white', 0.14], c1: ['heart', 'black', 0.55], th: 0.2 });
    } else if (layout === 'hillside') {
      light = -2.05; split = 1.2; patch = 0.45;
      const lean = 0.56 / Math.max(1, W * 0.62);
      const down = Math.atan2(1, lean);
      const hy = (x) => 0.02 - lean * x;
      fill('sky');
      wash(Math.PI / 2, -0.5, 0.05, ['sky', 'white', 0.5]);
      glow(-0.24 * W, 0.02, 0.19 * W, 0.16, ['mid', 'white', 0.55], 0.9);
      glow(0.16 * W, -0.26, 0.1 * W, 0.2, ['mid', 'lit', 0.45], 0.95, 0.2, 1.1);
      glow(0.2 * W, -0.16, 0.2 * W, 0.13, ['mid', 'pet', 0.4], 0.95);
      wash(down, -0.1, 0.05, ['mid', 'pet', 0.45, 0.86], { wob: 0.02, a: 0.9 });
      wash(down, 0.0, 0.12, ['pet', 'dark', 0.72], { wob: 0.02, ph: 1 });
      wash(down, 0.06, 0.21, 'dark', { wob: 0.03, ph: 2 });
      glow(-0.2 * W, 0.19, 0.08, 0.03, ['sky', 'dark', 0.55], 0.7, -0.5);
      glow(-0.28 * W, 0.13, 0.05, 0.03, ['sky', 'dark', 0.35], 0.6, -0.5);
      glow(0.28 * W, -0.06, 0.05, 0.02, ['sky', 'dark', 0.45], 0.5, -0.5);
      // Blossoms far out of focus, all along the slope, melting into the light.
      for (let i = 0; i < Math.round(12 * W); i++) {
        const x = (rnd() - 0.5) * (aspect + 0.1);
        const c = rnd();
        const m = c < 0.6 ? ['pet', 'mid', 0.5] : ['pet2', 'mid', 0.4];
        glow(x, hy(x) - 0.1 + 0.13 * (rnd() - 0.5), 0.03 + 0.03 * rnd(), 0.028 + 0.025 * rnd(), m, 0.5 + 0.35 * rnd(), rnd() * 3, 1.3);
      }
      // Leaves and stems in the half dark, catching light.
      part(12, 0, 0, far, [lean, 26, -0.05, 0.22], [0, 0, 0.5, 0], ['green', 'dark', 0.3], ['green', 'pet2', 0.5]);
      for (let i = 0; i < Math.round(80 * W); i++) {
        const x = (rnd() - 0.5) * (aspect + 0.05);
        const dy = 0.03 + 0.22 * rnd() * rnd();
        const g = rnd();
        petal(x, hy(x) + dy, -Math.PI / 2 + (rnd() - 0.5) * 2.2, 0.02 + 0.045 * rnd(), 0.0035 + 0.0045 * rnd(), { k: 1, b: 0.004 + 0.007 * rnd(), c0: ['green', 'dark', 0.55], c1: g < 0.35 ? ['pet2', 'green', 0.35] : g < 0.5 ? ['sky', 'green', 0.45, 0.8] : g < 0.65 ? ['pet', 'green', 0.4, 0.85] : ['green', 'pet2', 0.12], lit: ['pet2', 'lit', 0.4], th: 0.3 + 0.9 * rnd() * rnd(), pt: 0.5, op: 0.95 * (1 - dy * 2.2) });
      }
      // (A soft pompom behind, its petals in front, light in the middle.)
      const B = (x, dy, R, c0, c1, o) => {
        const X = x * W;
        const Y = hy(X) + dy;
        mum(X, Y - R * 0.42, R * 0.74, { n: 13, sq: 0.8, turn: o.lean || 0, b: o.b * 1.7, c0, c1, lit: o.lit, th: 0.4 });
        bowl(X, Y, R, { c0, c1, ...o });
        shine(X - R * 0.1, Y - R * 0.45, R * 0.5, R * 0.42, c1, 0.3);
      };
      const b = 0.0105;
      B(0.02, -0.11, 0.09, ['pet', 'mid', 0.3, 0.9], ['pet', 'mid', 0.55], { b: b * 1.5, lean: -0.5, n: 11, th: 0.4 });
      B(-0.2, -0.13, 0.085, ['pet2', 'mid', 0.2], ['pet2', 'white', 0.45], { b: b * 2.4, lean: -0.3, n: 9 });
      B(-0.115, -0.13, 0.06, ['pet', 'pet2', 0.1], ['pet', 'mid', 0.4], { b: b * 1.5, lean: -0.1, n: 9 });
      B(0.25, 0.01, 0.09, ['pet', 'mid', 0.15], ['pet', 'mid', 0.5], { b: b * 1.9, n: 9 });
      shine(0.15 * W, -0.2, 0.12 * W, 0.13, 'mid', 0.5);
      B(0.135, 0.045, 0.112, ['pet', 'dark', 0.12], ['pet', 'pet2', 0.12], { b: b * 1.2, lean: -0.15, c2: ['pet', 'mid', 0.45], th: 0.55 });
      B(-0.145, 0.045, 0.125, ['pet2', 'pet', 0.25, 0.95], ['pet2', 'white', 0.1], { b: b * 2.1, lean: -0.6, th: 0.55, lit: ['lit', 'pet2', 0.5] });
      B(-0.005, 0.075, 0.125, ['pet', 'dark', 0.1], ['pet', 'mid', 0.16], { b: b * 0.85, lean: -0.25, c2: ['pet', 'mid', 0.55], n: 19, th: 0.65, lit: ['lit', 'pet', 0.15] });
      shine(0.13 * W, hy(0.13 * W), 0.05, 0.05, 'pet', 0.5);
      shine(-0.02, 0.0, 0.05, 0.05, ['pet', 'pet2', 0.3], 0.35);
      shine(-0.15, hy(-0.15) - 0.01, 0.055, 0.035, 'pet2', 0.55, -0.5);
      // The mauve one, open, and the red ones in the dark.
      const open = (x, y, R, o) => {
        flower(x, y, R, { n: 15, W: 0.13, k: 1.5, sq: 0.72, turn: -0.2, pt: 0.1, ...o });
        flower(x + 0.004, y + R * 0.1, R * 0.66, { n: 11, W: 0.17, k: 1.5, sq: 0.7, turn: 0.1, ...o });
      };
      open(-0.05, 0.255, 0.082, { b: b * 0.68, c0: ['heart', 'dark', 0.3], c1: ['heart', 'mid', 0.55], th: 0.6, lost: 0.35 });
      glow(-0.046, 0.262, 0.03, 0.022, ['heart', 'mid', 0.2, 0.8], 0.8);
      glow(-0.04, 0.268, 0.015, 0.01, ['heart', 'dark', 0.5], 0.6);
      bowl(0.035, 0.4, 0.062, { b: b * 0.9, lean: 0.1, n: 9, c0: ['pet', 'dark', 0.4], c1: ['pet', 'dark', 0.08], lit: 'pet', th: 0.5 });
      bowl(-0.235 * W, 0.365, 0.03, { b: b * 1.3, n: 6, c0: ['pet', 'dark', 0.35], c1: 'pet', th: 0.3 });
      bowl(0.24 * W, hy(0.24 * W) + 0.13, 0.026, { b: b * 1.1, n: 6, c0: ['pet', 'dark', 0.3], c1: 'pet', th: 0.3 });
      bowl(0.13, 0.355, 0.018, { b: b * 0.9, n: 5, c0: ['pet', 'dark', 0.4], c1: ['pet', 'dark', 0.1], th: 0.3 });
      glow(-0.27 * W, 0.3, 0.012, 0.02, ['pet2', 'dark', 0.35], 0.8);
      if (W > 1.4) {
        B(-0.34, 0.14, 0.1, ['pet', 'dark', 0.1], ['pet', 'mid', 0.3], { b: b * 2, c2: ['pet2', 'mid', 0.3] });
        open(0.3, 0.16, 0.075, { b: b * 1.1, c0: ['heart', 'dark', 0.35], c1: ['heart', 'mid', 0.45], th: 0.5, lost: 0.35 });
        bowl(-0.27, 0.36, 0.08, { b: b * 1.4, c0: ['pet', 'dark', 0.35], c1: 'pet', th: 0.4 });
      }
      shine(0.13 * W, -0.27, 0.1 * W, 0.16, ['mid', 'white', 0.2], 0.55);
      shine(-0.24 * W, 0.0, 0.15 * W, 0.14, 'mid', 0.5);
      shine(0.02, -0.06, 0.25 * W, 0.08, ['mid', 'pet', 0.35], 0.38, -Math.atan(lean));
    } else if (layout === 'dusk') {
      light = -0.9; split = 0.6; patch = 0.25;
      fill('sky');
      wash(Math.PI / 2, -0.35, 0.08, 'mid');
      wash(Math.PI / 2, -0.06, 0.2, 'dark', { bend: 0.9 / (W * W) });
      glow(0.03, -0.25, 0.12 * W, 0.15, ['sky', 'white', 0.35], 0.95);
      glow(-0.03, -0.13, 0.13, 0.1, ['sky', 'pet', 0.45], 0.85);
      glow(-0.3, -0.05, 0.07, 0.16, ['dark', 'mid', 0.4], 0.85);
      glow(0.11, 0.1, 0.14, 0.14, ['mid', 'sky', 0.35], 0.8);
      if (W > 1.3) { glow(-0.3 * W, -0.32, 0.2, 0.2, 'sky', 0.7); glow(0.36 * W, 0.2, 0.14, 0.2, ['mid', 'dark', 0.5], 0.8); }
      const leaf = ['dark', 'mid', 0.14, 0.8];
      const br = (x, y, cx, cy, ex, ey, w0, w1, b, op) => stem(x * W, y, cx * W, cy, ex * W, ey, w0, w1, { b, op, c0: leaf, c1: leaf, sw: 2 });
      br(0.1, -0.56, 0.135, -0.45, 0.115, -0.33, 0.03, 0.022, 0.034, 0.95);
      br(0.12, -0.33, 0.0, -0.37, -0.1, -0.27, 0.01, 0.003, 0.03, 0.75);
      br(0.12, -0.33, 0.2, -0.29, 0.3, -0.33, 0.014, 0.01, 0.026, 0.88);
      br(0.11, -0.19, 0.2, -0.235, 0.32, -0.22, 0.008, 0.018, 0.026, 0.88);
      br(0.04, -0.045, 0.17, -0.1, 0.32, -0.11, 0.003, 0.014, 0.014, 0.92);
      glow(0.3 * W, -0.45, 0.06, 0.09, leaf, 0.9);
      const b = 0.0052;
      // Poppies and ghosts of flowers, higher up and farther back.
      cup(-0.14, -0.27, 0.05, { b: b * 3.4, c0: ['pet2', 'pet', 0.45], c1: ['pet', 'pet2', 0.3], th: 0.5 });
      cup(-0.065, -0.2, 0.055, { b: b * 4.6, c0: 'pet', c1: ['pet', 'pet2', 0.35], th: 0.4, op: 0.85 });
      cup(0.005, -0.115, 0.05, { b: b * 4.4, c0: ['pet', 'pet2', 0.4], c1: 'pet', th: 0.4, op: 0.8 });
      glow(-0.13, -0.155, 0.085, 0.035, ['pet2', 'pet', 0.25], 0.85, 0.05, 1.5);
      cup(-0.135, -0.115, 0.105, { b: b * 4.2, open: 1.05, c0: ['pet2', 'heart', 0.2], c1: ['pet2', 'pet', 0.4], th: 0.4 });
      glow(-0.152, -0.065, 0.062, 0.036, ['pet2', 'heart', 0.5], 0.95, 0.05, 1.8);
      glow(-0.155, -0.068, 0.028, 0.013, ['pet2', 'dark', 0.5], 0.8, 0.1, 1.4);
      shine(-0.17, -0.055, 0.035, 0.014, 'heart', 0.7);
      stem(-0.015, -0.005, -0.03, 0.15, 0.0, 0.5, 0.0016, 0.002, { b: b * 0.6, c0: ['green', 'dark', 0.2], op: 0.8 });
      stem(-0.05, 0.13, -0.04, 0.3, -0.06, 0.5, 0.0016, 0.002, { b: b * 0.9, c0: ['green', 'dark', 0.3], op: 0.7 });
      stem(-0.14, -0.02, -0.09, 0.0, -0.055, 0.045, 0.0035, 0.002, { b, c0: ['green', 'heart', 0.5], c1: 'green' });
      petal(0.041, -0.018, -1.45, 0.034, 0.011, { k: 1, b: b * 0.9, c0: ['heart', 'dark', 0.35], c1: 'heart', th: 0.6 });
      cup(-0.016, -0.002, 0.1, { b: b * 0.6, lean: 0.02, c0: ['pet', 'heart', 0.3], c1: ['pet', 'lit', 0.2, 1.04], th: 0.8 });
      cup(-0.095, 0.12, 0.1, { b: b * 0.85, lean: -0.12, c0: ['pet', 'mid', 0.4], c1: ['pet', 'pet', 0, 1.02], lit: ['white', 'pet', 0.4], th: 0.6 });
      cup(0.012, 0.108, 0.084, { b: b * 0.55, lean: 0.08, c0: ['heart', 'lit', 0.3], c1: ['lit', 'pet', 0.3], th: 0.65 });
      glow(0.004, 0.108, 0.022, 0.008, ['dark', 'heart', 0.25], 0.95);
      shine(0.0, 0.122, 0.022, 0.006, 'heart', 0.5);
      cup(-0.145, 0.28, 0.095, { b: b * 1.7, lean: -0.1, c0: ['pet', 'dark', 0.5], c1: ['pet', 'pet2', 0.2, 0.85], th: 0.5 });
      cup(-0.055, 0.27, 0.09, { b: b * 1.5, lean: 0.25, c0: ['pet', 'dark', 0.35], c1: ['pet', 'pet', 0, 0.95], th: 0.4 });
      cup(-0.2, 0.35, 0.05, { b: b * 3, c0: ['pet', 'mid', 0.6, 0.6], c1: ['pet', 'mid', 0.3, 0.75], th: 0.3 });
      cup(-0.14, 0.44, 0.06, { b: b * 4, c0: ['mid', 'dark', 0.4], c1: ['mid', 'pet', 0.45], th: 0.2 });
      cup(0.0, 0.37, 0.055, { b: b * 3.4, c0: ['pet', 'dark', 0.5], c1: ['pet', 'pet', 0, 0.8], th: 0.3 });
      if (W > 1.3) {
        cup(-0.25 * W, 0.16, 0.1, { b: b * 3.2, c0: ['pet2', 'dark', 0.3], c1: ['pet2', 'pet', 0.4], th: 0.5 });
        cup(0.27 * W, 0.02, 0.085, { b: b * 1.4, c0: ['pet', 'mid', 0.5], c1: ['pet', 'lit', 0.2], th: 0.5 });
        cup(0.35 * W, 0.3, 0.12, { b: b * 4.4, c0: ['heart', 'dark', 0.2], c1: ['pet2', 'lit', 0.4], th: 0.5 });
        cup(-0.38 * W, 0.34, 0.12, { b: b * 5, c0: ['pet', 'mid', 0.4, 0.8], c1: 'pet', th: 0.3 });
        cup(-0.34 * W, -0.08, 0.07, { b: b * 4.4, c0: ['pet2', 'pet', 0.5], c1: 'pet', th: 0.3, op: 0.8 });
      }
      // Close to the lens: big soft shapes of light.
      glow(-0.005, 0.2, 0.085, 0.1, ['white', 'sky', 0.3], 0.95);
      glow(0.05, 0.13, 0.065, 0.07, ['lit', 'white', 0.45], 0.8);
      glow(0.13, 0.12, 0.06, 0.075, ['pet', 'lit', 0.55], 0.95, 0.2, 1.6);
      glow(0.1, 0.18, 0.075, 0.05, ['heart', 'lit', 0.35], 0.9, -0.2, 1.3);
      glow(0.11, 0.19, 0.028, 0.02, ['white', 'pet', 0.3], 0.75);
      glow(0.115, 0.31, 0.065, 0.065, ['heart', 'lit', 0.08], 0.95, 0.5, 1.5);
      glow(0.15, 0.37, 0.03, 0.06, 'heart', 0.85, -0.3, 1.3);
      glow(0.13, 0.02, 0.022, 0.045, 'pet2', 0.45);
      glow(0.2, 0.47, 0.03, 0.02, ['pet2', 'dark', 0.2], 0.6);
      glow(0.0, 0.47, 0.03, 0.05, ['pet', 'mid', 0.4, 0.8], 0.55);
    } else if (layout === 'prism') {
      light = -2.6; split = 0.9; patch = 0.5;
      fill('sky');
      glow(-0.2 * W, -0.3, 0.16 * W, 0.2, ['sky', 'white', 0.3], 0.6);
      glow(0.045 * W, -0.42, 0.055 * W, 0.24, ['sky', 'green', 0.0, 0.72], 0.85, 0.12, 1.4);
      wash(0.34, -0.06, 0.12, 'mid', { wob: 0.03 });
      wash(Math.PI / 2, -0.02, 0.36, 'dark', { a: 0.96 });
      glow(-0.24 * W, 0.24, 0.1 * W, 0.08, ['sky', 'dark', 0.6], 0.5);
      glow(-0.3 * W, 0.1, 0.15 * W, 0.15, ['sky', 'mid', 0.6], 0.55);
      glow(0.31 * W, 0.25, 0.06 * W, 0.3, ['mid', 'pet', 0.35, 0.7], 0.65);
      const b = 0.0056;
      glow(0.03, -0.19, 0.13, 0.11, ['pet2', 'lit', 0.3], 0.75);
      glow(-0.12, -0.05, 0.11, 0.12, ['pet2', 'sky', 0.25], 0.6);
      glow(0.17, 0.03, 0.07, 0.11, ['pet2', 'pet', 0.4], 0.6);
      glow(0.0, -0.15, 0.13, 0.13, ['pet', 'lit', 0.25], 0.55, 0.5);
      glow(0.0, 0.1, 0.09, 0.09, ['pet', 'dark', 0.45], 0.5);
      const D = { n: 9, c0: ['pet', 'pet2', 0.3], c1: ['pet', 'lit', 0.3], th: 1, hr: 0.19, h0: ['heart', 'lit', 0.15], h1: ['heart', 'dark', 0.2] };
      flower(0.022, -0.2, 0.15, { ...D, turn: 0.36, b: b * 5.5, lost: 0.7, hr: 0, W: 0.2, k: 1.5, c0: 'pet2', c1: ['pet2', 'pet', 0.5] });
      flower(0.0, -0.165, 0.15, { ...D, turn: 0.3, b: b * 3.6, lost: 0.8, W: 0.2, k: 1.5 });
      flower(-0.11, -0.06, 0.13, { ...D, turn: -0.2, sq: 0.85, b: b * 3, lost: 0.8, W: 0.18, k: 1.5 });
      flower(-0.1, -0.02, 0.13, { ...D, turn: -0.16, sq: 0.85, b: b * 1.9, lost: 1, hr: 0, W: 0.15, k: 1.5, c0: ['pet', 'lit', 0.5], c1: ['pet', 'lit', 0.8], lit: 'white' });
      flower(0.15, 0.06, 0.135, { ...D, n: 8, turn: 0.9, sq: 0.5, b: b * 2.2, lost: 0.75, W: 0.18, k: 1.6 });
      flower(0.162, 0.03, 0.13, { ...D, n: 7, turn: 1.0, sq: 0.45, b: b * 1.2, lost: 1, hr: 0, W: 0.13, k: 1.6, c0: ['pet', 'lit', 0.6], c1: 'lit', lit: 'white' });
      if (W > 1.3) {
        flower(-0.3 * W, 0.16, 0.15, { ...D, turn: 0.5, b: b * 5, lost: 0.8, W: 0.18 });
        flower(0.34 * W, -0.12, 0.14, { ...D, turn: -0.4, b: b * 4.4, lost: 0.8, W: 0.18 });
      }
      const lf = ['green', 'dark', 0.35, 0.8];
      petal(-0.14, 0.27, -0.12, 0.17, 0.02, { k: 1.1, b: b * 3.4, c0: lf, c1: 'green', lit: ['heart', 'lit', 0.3], th: 0.45, op: 0.9 });
      petal(-0.05, 0.36, -0.75, 0.13, 0.018, { k: 1.1, b: b * 2.6, c0: lf, c1: 'green', th: 0.6, op: 0.9 });
      petal(0.02, 0.4, -1.75, 0.13, 0.012, { k: 1, b: b * 1.4, c0: lf, c1: ['green', 'lit', 0.4], th: 1, op: 0.95, pt: 0.4 });
      petal(0.165, 0.35, -2.05, 0.09, 0.014, { k: 1, b: b * 1.3, c0: ['heart', 'dark', 0.3], c1: ['pet', 'lit', 0.5], th: 1, pt: 0.4 });
      petal(0.06, 0.42, -2.2, 0.07, 0.011, { k: 1, b: b * 1.6, c0: lf, c1: ['heart', 'lit', 0.4], th: 0.9, pt: 0.4 });
      stem(0.0, 0.11, 0.03, 0.28, 0.045, 0.56, 0.003, 0.004, { b: b * 1.4, c0: 'green', c1: lf, op: 0.8 });
      flower(-0.012, 0.098, 0.128, { ...D, turn: -0.5, sq: 0.82, b: b * 0.62, lost: 0.45, W: 0.15, k: 1.7, hr: 0.25, c0: ['pet', 'heart', 0.3, 0.92], c1: ['pet', 'pet2', 0.1, 1.04], h1: ['heart', 'dark', 0.45] });
      glow(0.024, 0.116, 0.015, 0.022, ['dark', 'heart', 0.35], 0.75);
      for (let i = 0; i < 12; i++) shine((rnd() - 0.55) * 0.5, (rnd() - 0.3) * 0.64, 0.0014, 0.014 + 0.014 * rnd(), ['lit', 'pet', 0.3], 0.35 + 0.5 * rnd(), 0.35 + 0.25 * (rnd() - 0.5));
      for (const [x, y, r, a] of [[-0.12, -0.02, 0.05, 0.75], [0.03, -0.09, 0.04, 0.6], [0.165, 0.0, 0.028, 0.85], [0.155, 0.11, 0.025, 0.6], [-0.02, 0.17, 0.03, 0.55]]) shine(x, y, r * 0.55, r * 1.25, 'lit', a, 0.25);
      shine(-0.02, -0.14, 0.14, 0.13, ['pet2', 'pet', 0.6], 0.42);
      shine(0.15, 0.04, 0.05, 0.08, ['pet', 'heart', 0.3], 0.4, 0.3);
      for (const [x, y, q, a] of [[0.0, -0.175, 0.016, 0.6], [-0.105, -0.07, 0.014, 0.55], [0.145, 0.055, 0.012, 0.6]]) { shine(x, y, q * 1.8, q * 2, 'heart', a); shine(x, y, q * 0.8, q, 'lit', a); }
      shine(0.168, 0.305, 0.008, 0.024, 'lit', 0.9, -0.5);
      shine(0.012, 0.31, 0.006, 0.03, 'lit', 0.85, 0.15);
      shine(-0.03, 0.24, 0.016, 0.02, 'heart', 0.45);
    } else if (layout === 'orchid') {
      light = 2.1; split = 2.3; patch = 0.55;
      fill('sky');
      wash(0.5, -0.24, 0.0, 'mid', { wob: 0.05 });
      wash(0.6, -0.1, 0.16, 'dark', { wob: 0.05, ph: 1 });
      wash(Math.PI / 2, 0.0, 0.3, ['dark', 'mid', 0.18], { a: 0.8 });
      glow(-0.25 * W, -0.33, 0.13 * W, 0.1, ['sky', 'white', 0.4], 0.75);
      glow(-0.05, -0.33, 0.1, 0.09, ['sky', 'pet2', 0.55], 0.6);
      glow(0.0, -0.18, 0.1, 0.1, ['pet2', 'dark', 0.35], 0.5);
      glow(0.24 * W, -0.2, 0.08, 0.09, 'green', 0.85);
      glow(0.28 * W, 0.36, 0.11, 0.17, 'green', 0.9);
      glow(0.17, 0.48, 0.13, 0.06, ['green', 'heart', 0.4], 0.8);
      glow(-0.12, 0.47, 0.13, 0.05, ['heart', 'dark', 0.45], 0.7);
      glow(-0.25, 0.14, 0.045, 0.06, ['heart', 'lit', 0.25, 0.8], 0.7, 0.7);
      const b = 0.0058;
      const fire = ['lit', 'heart', 0.18];
      const arc = (x, y, r, a, w, sp, c, op) => part(11, x, y, r + 0.06, [a, r, w, sp], [0, 0, op, 0], c, c, 'lit', 0, [rnd() * 6, 0, 0, 0]);
      stem(-0.2, -0.27, -0.07, -0.25, -0.03, -0.1, 0.0045, 0.004, { b, c0: ['mid', 'dark', 0.4], c1: 'dark' });
      // Petals half seen between the flowers.
      for (const [x, y, a, L, w, q] of [[0.03, -0.05, -1.2, 0.11, 0.034, 1.6], [0.06, 0.0, -0.9, 0.12, 0.03, 1.8], [0.02, 0.06, 2.9, 0.1, 0.03, 1.9], [0.11, 0.16, 0.9, 0.11, 0.03, 2], [0.06, 0.17, 2.4, 0.1, 0.028, 1.7], [0.16, 0.2, -0.4, 0.09, 0.03, 2.2], [-0.02, -0.14, -2.2, 0.09, 0.03, 1.8], [0.13, 0.33, 1.9, 0.08, 0.025, 2]]) petal(x, y, a, L, w, { k: 1.3, b: b * q, c0: ['pet', 'dark', 0.6], c1: ['pet', 'dark', 0.15], lit: ['heart', 'pet2', 0.5], th: 0.6, pt: 0.2 });
      stem(0.07, 0.09, 0.08, 0.17, 0.13, 0.24, 0.005, 0.005, { b, c0: ['mid', 'dark', 0.5], c1: 'dark' });
      petal(-0.13, -0.245, 3.05, 0.11, 0.024, { k: 0.95, b: b * 1.7, c0: ['pet', 'dark', 0.2], c1: ['pet2', 'lit', 0.5], th: 1 });
      petal(-0.155, -0.27, -2.05, 0.085, 0.017, { k: 1, b: b * 1.7, c0: ['pet', 'dark', 0.4], c1: fire, th: 0.8 });
      petal(-0.1, -0.265, -1.5, 0.085, 0.026, { k: 1, b: b * 1.7, c0: ['pet', 'dark', 0.2], c1: ['pet2', 'lit', 0.6], th: 0.95 });
      shine(-0.2, -0.245, 0.03, 0.018, 'lit', 0.8);
      shine(-0.19, -0.33, 0.018, 0.022, fire, 0.6);
      shine(-0.105, -0.315, 0.022, 0.026, 'lit', 0.75);
      const orchid = (x, y, z, ln, bb, warm, hot) => {
        const sw = rnd() * 6;
        const P = (a, L, w, o) => petal(x, y, a + ln, L * z, w * z, { b: bb, sw, ...o });
        P(2.75, 0.15, 0.024, { k: 1.2, c0: ['pet', 'dark', 0.35], c1: ['pet2', 'lit', 0.3 * warm], th: 0.95 * warm, pt: 0.3 });
        P(0.72, 0.125, 0.025, { k: 1.1, c0: ['pet', 'dark', 0.65], c1: ['pet', 'dark', 0.35], lit: 'heart', th: 0.5, pt: 0.3 });
        P(-1.45, 0.13, 0.03, { k: 1.15, c0: ['pet', 'dark', 0.5], c1: ['pet', 'pet2', 0.15], lit: ['lit', 'pet2', 0.6], th: 0.5, pt: 0.25 });
        P(-1.95, 0.11, 0.02, { k: 1.1, c0: ['pet', 'dark', 0.55], c1: ['pet', 'pet2', 0.1], lit: ['lit', 'pet2', 0.6], th: 0.5, pt: 0.4 });
        P(-2.88, 0.13, 0.07, { k: 1.35, c0: ['pet', 'dark', 0.45], c1: ['pet', 'pet2', 0.3], lit: ['pet2', 'lit', 0.45], th: 0.85 * warm });
        P(-0.24, 0.126, 0.068, { k: 1.35, c0: ['pet', 'dark', 0.5], c1: ['pet', 'pet2', 0.1], lit: ['pet2', 'pet', 0.3], th: 0.45 });
        P(1.9, 0.085, 0.022, { k: 1, c0: ['heart', 'pet2', 0.4], c1: fire, th: 1, pt: 0.3 });
        P(2.45, 0.05, 0.019, { k: 1, c0: ['heart', 'pet2', 0.5], c1: fire, th: 1 });
        P(0.95, 0.045, 0.017, { k: 1, c0: ['pet2', 'heart', 0.3, 0.7], c1: 'pet2', th: 0.5 });
        glow(x, y - 0.004 * z, 0.009 * z, 0.012 * z, ['pet2', 'white', 0.45], 0.85);
        const at = (dx, dy) => [x + (Math.cos(ln) * dx - Math.sin(ln) * dy) * z, y + (Math.sin(ln) * dx + Math.cos(ln) * dy) * z];
        for (const [dx, dy, q, a] of hot) { const [X, Y] = at(dx, dy); ember(X, Y, q * z, a * warm, ln); }
      };
      if (W > 1.3) { orchid(-0.3 * W, 0.12, 0.9, -0.5, b * 4, 0.9, [[-0.03, 0.04, 0.03, 0.9], [-0.12, 0.0, 0.022, 0.8]]); orchid(0.34 * W, 0.02, 0.85, 0.5, b * 3.4, 0.8, [[-0.03, 0.04, 0.03, 0.9], [-0.12, 0.0, 0.022, 0.8]]); }
      orchid(-0.045, -0.07, 0.92, 0.15, b * 1.5, 1, [[-0.13, -0.02, 0.022, 1], [-0.11, 0.03, 0.016, 0.9], [-0.035, 0.035, 0.024, 1], [-0.02, 0.07, 0.014, 0.9], [-0.07, 0.055, 0.018, 0.8], [0.1, -0.05, 0.012, 0.6], [0.055, -0.07, 0.01, 0.7]]);
      orchid(0.145, 0.25, 0.62, 0.7, b * 1.9, 0.8, [[-0.05, 0.05, 0.02, 1], [0.12, 0.0, 0.016, 0.8], [0.06, 0.07, 0.014, 0.7]]);
      orchid(0.083, 0.062, 1, 0, b * 0.6, 0.75, [[-0.035, 0.03, 0.02, 1], [-0.018, 0.062, 0.016, 1], [-0.12, 0.018, 0.012, 0.9], [-0.06, 0.052, 0.012, 0.7], [0.03, 0.045, 0.01, 0.5]]);
      petal(0.065, 0.235, 2.05, 0.12, 0.033, { k: 1.1, b: b * 1.1, c0: ['pet', 'dark', 0.2], c1: ['pet2', 'heart', 0.4], lit: fire, th: 0.95, pt: 0.2 });
      petal(0.115, 0.27, 1.45, 0.17, 0.02, { k: 0.9, b: b * 1.5, c0: fire, c1: ['heart', 'green', 0.6], th: 0.7, pt: 0.35 });
      petal(0.03, 0.14, 1.75, 0.07, 0.013, { k: 0.9, b: b * 1.4, c0: fire, c1: ['heart', 'lit', 0.4], th: 0.95, pt: 0.35 });
      ember(0.108, 0.305, 0.016, 0.95, 0.1, 2.2);
      ember(0.022, 0.33, 0.013, 0.85);
      ember(0.035, 0.27, 0.01, 0.6);
      ember(0.2, 0.0, 0.009, 0.7, 0, 2.4);
      ember(-0.17, -0.15, 0.01, 0.6);
      ember(0.06, 0.155, 0.011, 0.8);
      ember(0.235, 0.235, 0.013, 0.7, 0, 1.8);
      for (const [r, a, w, sp, c, op] of [[0.2, -0.35, 0.014, 0.28, fire, 0.75], [0.215, -0.3, 0.004, 0.4, 'heart', 0.5], [0.19, 3.3, 0.016, 0.3, fire, 0.65], [0.23, 3.1, 0.006, 0.35, 'heart', 0.5], [0.16, 2.5, 0.01, 0.3, 'heart', 0.5], [0.27, 0.9, 0.01, 0.25, 'heart', 0.5], [0.17, 0.5, 0.004, 0.3, fire, 0.4], [0.3, -2.3, 0.004, 0.3, 'pet2', 0.3], [0.3, 2.2, 0.008, 0.2, 'green', 0.5]]) arc(0.02, 0.02, r, a, w, sp, c, op);
    } else if (layout === 'buds') {
      light = -2.66; split = 2.6; patch = 0.5;
      wash(0.6, 0.3, -0.5, 'sky', { a: 0.4 });
      glow(-0.27 * W, 0.06, 0.12 * W, 0.13, ['mid', 'pet', 0.2], 0.6);
      glow(-0.04, 0.08, 0.11, 0.12, ['mid', 'dark', 0.5], 0.6);
      glow(-0.2, 0.42, 0.15, 0.14, ['green', 'dark', 0.55], 0.65);
      glow(0.06, 0.3, 0.07, 0.07, ['mid', 'dark', 0.35], 0.6);
      // Far out of focus.
      glow(-0.19, -0.1, 0.05, 0.075, ['heart', 'pet', 0.45], 0.85, 0.1, 1.5);
      glow(-0.25, 0.04, 0.06, 0.075, 'pet', 0.95, 0, 1.3);
      glow(-0.16, 0.035, 0.05, 0.05, ['pet', 'mid', 0.5], 0.6);
      glow(-0.06, 0.02, 0.045, 0.045, ['pet', 'mid', 0.25], 0.85, 0, 1.4);
      glow(0.18, 0.0, 0.07, 0.06, ['pet', 'dark', 0.7], 0.8);
      glow(0.1, 0.25, 0.045, 0.05, ['pet', 'dark', 0.5], 0.8, 0.5, 1.2);
      petal(0.08, 0.3, -1.2, 0.11, 0.045, { k: 1.3, b: 0.016, c0: ['pet', 'dark', 0.75], c1: ['pet', 'dark', 0.5], th: 0.3 });
      petal(0.05, 0.38, 0.5, 0.17, 0.045, { k: 1.2, b: 0.014, c0: ['pet', 'dark', 0.7], c1: ['pet', 'dark', 0.6], th: 0.25 });
      petal(0.07, 0.37, 1.0, 0.16, 0.04, { k: 1.2, b: 0.012, c0: ['pet', 'dark', 0.75], c1: ['pet', 'dark', 0.55], th: 0.3 });
      if (W > 1.3) { glow(-0.36 * W, -0.1, 0.07, 0.11, ['heart', 'mid', 0.45], 0.7); glow(0.33 * W, 0.2, 0.1, 0.12, ['pet', 'dark', 0.55], 0.75); glow(0.28 * W, -0.15, 0.03, 0.08, ['green', 'dark', 0.4], 0.8, 0.3); }
      const b = 0.0055;
      const o0 = ['green', 'dark', 0.55];
      const o1 = ['green', 'pet2', 0.3, 0.95];
      const bud = (x, y, a, L, w, bb, th, g = 1, o = {}) => {
        petal(x, y, a, L, w, { k: 0.85, b: bb, c0: ['green', 'dark', 0.6, g], c1: ['green', 'pet2', 0.35, 0.95 * g], lit: o.lit || ['lit', 'heart', 0.45], th, pt: 0.55, ...o });
        petal(x + 0.16 * w * Math.sin(-a), y + 0.16 * w, a + 0.13, L * 0.94, w * 0.5, { k: 0.85, b: bb, c0: ['green', 'dark', 0.78, g], c1: ['green', 'dark', 0.45, g], lit: 'heart', th: th * 0.3, pt: 0.6 });
      };
      stem(-0.085, -0.3, -0.1, -0.1, -0.14, 0.1, 0.016, 0.02, { b: b * 2.8, c0: ['green', 'dark', 0.5], op: 0.9 });
      stem(-0.123, -0.22, -0.112, -0.13, -0.13, 0.03, 0.0035, 0.004, { b: b * 0.8, c0: o1, c1: o0, sw: 1 });
      stem(-0.005, -0.06, -0.04, 0.02, -0.07, 0.14, 0.004, 0.005, { b: b * 1.8, c0: ['green', 'dark', 0.35], op: 0.85 });
      bud(-0.095, -0.28, -1.72, 0.13, 0.023, b * 2.6, 0.25, 0.8);
      bud(-0.05, -0.3, -1.5, 0.12, 0.014, b * 1.1, 0.5, 0.85);
      bud(-0.04, -0.24, -1.35, 0.13, 0.016, b * 2.8, 0.1, 0.55);
      bud(-0.122, -0.2, -1.55, 0.145, 0.029, b * 1.5, 0.55, 1);
      bud(-0.035, -0.05, -1.25, 0.18, 0.038, b * 0.75, 0.7, 1);
      bud(0.045, -0.06, -0.98, 0.17, 0.031, b, 0.5, 0.85);
      petal(0.05, 0.075, -2.25, 0.115, 0.042, { k: 1.3, b: b * 1.7, c0: ['pet', 'dark', 0.5], c1: ['pet', 'dark', 0.2], th: 0.45 });
      petal(0.05, 0.075, -1.5, 0.105, 0.042, { k: 1.3, b: b * 0.9, c0: ['pet', 'dark', 0.55], c1: ['pet', 'dark', 0.15], th: 0.5 });
      petal(0.01, 0.02, 0.35, 0.16, 0.03, { k: 1.1, b: b * 0.9, c0: ['pet', 'dark', 0.3], c1: ['pet', 'dark', 0.5], th: 0.3, pt: 0.3 });
      petal(0.03, 0.05, -0.5, 0.11, 0.034, { k: 1.3, b: b * 1.1, c0: ['pet', 'dark', 0.6], c1: ['pet', 'dark', 0.3], th: 0.4 });
      petal(-0.02, -0.005, 0.72, 0.14, 0.036, { k: 1.2, b: b * 0.5, c0: 'pet', c1: ['pet', 'dark', 0.2], th: 0.5 });
      petal(0.0, 0.02, 1.0, 0.11, 0.026, { k: 1.1, b: b * 0.7, c0: ['pet', 'dark', 0.5], c1: ['pet', 'dark', 0.3], th: 0.4, pt: 0.2 });
      stem(0.03, 0.245, 0.03, 0.3, 0.035, 0.35, 0.003, 0.0035, { b: b * 0.7, c0: o1, c1: o0 });
      stem(-0.015, 0.235, 0.015, 0.27, 0.03, 0.33, 0.003, 0.0035, { b: b * 0.8, c0: ['green', 'dark', 0.25], c1: o0 });
      bud(0.03, 0.262, -1.62, 0.095, 0.018, b * 0.7, 0.55, 1);
      bud(-0.02, 0.25, -2.0, 0.07, 0.018, b * 0.8, 0.5, 0.9);
      bud(-0.05, 0.345, 3.6, 0.09, 0.021, b, 0.6, 1, { c1: ['green', 'pet', 0.4] });
      bud(0.025, 0.325, 1.62, 0.14, 0.029, b * 0.9, 0.6, 1, { c1: ['green', 'pet', 0.35], pt: 0.3 });
      bud(0.25, 0.17, -2.0, 0.105, 0.019, b * 0.9, 0.5, 1);
      bud(0.215, 0.235, -0.75, 0.08, 0.016, b * 1.2, 0.45, 0.9);
      bud(0.27, 0.08, -0.5, 0.08, 0.018, b * 1.8, 0.3, 0.8);
      glow(0.1, 0.38, 0.05, 0.1, ['pet', 'dark', 0.55], 0.5, 0.5);
      wash(-Math.PI / 2, 0.24, 0.5, 'dark', { a: 0.75 });
      wash(0, 0.2 * W, 0.34 * W, 'dark', { a: 0.5 });
    } else if (layout === 'crystal') {
      cloud(2.3, -0.9, 0.5, 'mid', 1, 0.5, 3);
      cloud(3.4, -0.1, 0.9, 'sky', 0.75, 0.6, 9);
      cloud(5.2, 0.15, 0.95, 'dark', 0.6, 0.5, 21);
      glow(-0.02, -0.17, 0.17 * W, 0.24, 'sky', 0.75);
      glow(0.18 * W, -0.05, 0.12 * W, 0.2, 'dark', 0.55, 0.4);
      glow(-0.25 * W, 0.2, 0.12 * W, 0.16, 'dark', 0.5, -0.3);
      glow(0.02, 0.36, 0.2 * W, 0.1, 'dark', 0.5);
      for (let i = 0; i < 9; i++) shine((rnd() - 0.5) * aspect * 1.1, (rnd() - 0.55) * 1.0, 0.012 + 0.03 * rnd(), 0.1 + 0.14 * rnd(), ['sky', 'white', 0.3], 0.12 + 0.2 * rnd(), (rnd() - 0.5) * 2.4);
      const lens = (x, y, an, L, w, b, body, way, fine, sd) => part(10, x, y, L * 0.62 + w * 0.3 + 2 * b, [an, L, w, 1.35], [b, body, 1, sd], ['pet', 'white', 0.3], ['pet2', 'sky', 0.4], 'lit', 0, [rnd() * 6, way, fine, 0]);
      for (let i = 0; i < Math.round(14 * W); i++) {
        const L = 0.2 + 0.18 * rnd();
        lens((rnd() - 0.5) * (aspect + 0.1), rnd() - 0.5, rnd() * 6.28, L, L * (0.3 + 0.12 * rnd()), 0.014 + 0.02 * rnd(), 0.55 + 0.5 * rnd(), rnd() * 6.28, 0.6, rnd() * 90);
      }
      const many = Math.round(30 * W);
      for (let i = 0; i < many; i++) {
        const z = rnd();
        const L = 0.07 + 0.16 * z * z;
        const sharp = rnd();
        lens((rnd() - 0.5) * (aspect + 0.12), rnd() * 1.12 - 0.56, rnd() * 6.28, L, L * (0.34 + 0.14 * rnd()), sharp < 0.45 ? 0.002 : 0.005 + 0.016 * rnd(), 0.4 + 0.6 * rnd(), rnd() * 6.28, 0.7 + 0.6 * rnd(), rnd() * 90);
      }
      // The heart of the picture: small bright pieces, gathered.
      for (const [x, y, a, L, w, body, way] of [[-0.04, -0.2, 1.3, 0.16, 0.06, 0.9, -2.2], [0.03, -0.2, -0.3, 0.11, 0.05, 1, -2.6], [-0.045, -0.1, 0.9, 0.075, 0.028, 0.9, 2.4], [-0.045, -0.02, 1.2, 0.08, 0.03, 1.1, -2], [0.02, -0.05, -0.9, 0.07, 0.024, 1, -1], [0.005, 0.0, 0.4, 0.07, 0.028, 1.2, -1.8], [0.035, 0.03, 1.4, 0.1, 0.036, 1.1, 0.4], [-0.02, 0.05, 2.3, 0.09, 0.032, 0.9, 1.6], [0.02, 0.085, 1.6, 0.07, 0.026, 1, 1.5], [-0.07, 0.02, 1.9, 0.06, 0.02, 0.8, 3], [0.16, 0.2, 1.1, 0.24, 0.09, 0.6, -2.4], [0.12, 0.27, 0.6, 0.09, 0.03, 0.9, 2], [-0.1, 0.11, 1.0, 0.1, 0.03, 0.5, 2.6]]) lens(x, y, a, L, w, 0.0019, body, way, 1.1, rnd() * 90);
      shine(-0.01, -0.21, 0.06, 0.06, 'white', 0.85);
      shine(-0.01, -0.04, 0.05, 0.07, 'pet', 0.55);
      shine(0.14, 0.17, 0.07, 0.08, 'pet', 0.4);
      for (let i = 0; i < 14; i++) shine((rnd() - 0.5) * aspect, (rnd() - 0.5) * 0.95, 0.002 + 0.003 * rnd(), 0.006 + 0.016 * rnd(), i % 3 ? 'white' : 'heart', 0.5 + 0.45 * rnd(), rnd() * 3.1);
      part(14, 0.03 * W, 0.465, 0.24, [0.14, 0.16, 0.02, 0.35], [0, 0, 0.85, 0], 'pet');
      part(14, -0.25 * W, -0.17, 0.12, [-0.1, 0.06, 0.01, 1], [0, 0, 0.8, 0], 'pet');
      part(14, 0.18 * W, 0.0, 0.1, [-0.75, 0.05, 0.009, 1.5], [0, 0, 0.75, 0], 'pet');
      part(14, 0.22 * W, 0.34, 0.1, [1.3, 0.045, 0.012, 1], [0, 0, 0.7, 0], 'pet');
    } else {
      // Rain: flowers pressed behind a cold wet window.
      light = -0.9; split = 0.5; patch = 0.3;
      fill('sky');
      cloud(2, -0.5, 1.1, 'mid', 0.5);
      wash(Math.PI / 2, 0.05, 0.6, ['mid', 'white', 0.25], { a: 0.5 });
      glow(0.26 * W, -0.1, 0.13 * W, 0.16, 'lit', 0.85);
      glow(-0.27 * W, -0.36, 0.17 * W, 0.17, ['heart', 'dark', 0.62], 1, 0, 1.3);
      glow(-0.2 * W, -0.34, 0.05, 0.1, ['heart', 'dark', 0.35], 0.7, 0.6);
      glow(-0.14 * W, -0.26, 0.075, 0.075, ['heart', 'lit', 0.25], 0.9);
      glow(-0.17 * W, -0.45, 0.055, 0.07, ['pet2', 'lit', 0.45], 0.7);
      glow(-0.3 * W, -0.07, 0.08, 0.14, ['heart', 'dark', 0.6], 0.9);
      glow(-0.22 * W, 0.18, 0.22 * W, 0.19, ['dark', 'pet', 0.1], 1, 0, 1.5);
      glow(-0.3 * W, 0.38, 0.22 * W, 0.18, ['dark', 'pet', 0.25], 1, 0, 1.3);
      glow(0.0, 0.14, 0.06, 0.07, 'dark', 0.6);
      glow(0.25 * W, 0.06, 0.1, 0.09, ['heart', 'dark', 0.12], 0.92);
      glow(0.25 * W, 0.2, 0.09, 0.09, ['pet2', 'lit', 0.3], 0.85);
      glow(0.09, 0.14, 0.06, 0.05, ['pet2', 'heart', 0.3], 0.85);
      const b = 0.0082;
      const ash0 = ['green', 'dark', 0.6];
      const ash = ['green', 'sky', 0.35];
      const pale = (x, y, R, turn, bb, o = {}) => flower(x, y, R, { n: 6, W: 0.24, k: 1.5, sq: 0.8, turn, b: bb, c0: ash0, c1: ash, th: 0.5, lost: 0.5, hr: 0.14, h0: ['dark', 'green', 0.35], h1: 'dark', pt: 0.3, ...o });
      const br = { b: b * 0.55, c0: ['dark', 'green', 0.15], c1: 'dark' };
      pale(0.05, -0.33, 0.1, 0.3, b * 1.9);
      pale(-0.045, -0.24, 0.105, -0.2, b * 1.1);
      pale(0.22, -0.3, 0.125, 0.6, b * 1.4, { sq: 0.7 });
      if (W > 1.3) { pale(0.34 * W, 0.0, 0.13, 0.2, b * 1.6); pale(-0.12 * W, -0.4, 0.1, 0.9, b * 2); pale(0.3 * W, -0.38, 0.1, 0.1, b * 1.8); }
      stem(0.32, -0.42, 0.17, -0.31, 0.06, -0.235, 0.0065, 0.005, br);
      stem(0.06, -0.235, 0.0, -0.2, -0.012, -0.11, 0.005, 0.0045, br);
      stem(0.11, -0.3, 0.06, -0.27, 0.015, -0.19, 0.0035, 0.003, br);
      stem(0.02, -0.225, 0.01, -0.3, 0.03, -0.36, 0.003, 0.002, br);
      stem(0.01, -0.08, 0.03, -0.105, 0.085, -0.075, 0.004, 0.005, br);
      pale(0.11, -0.04, 0.11, 0.4, b * 0.85, { n: 5, W: 0.27, c0: ['green', 'dark', 0.35], c1: ['green', 'white', 0.3], h0: 'dark' });
      pale(-0.03, 0.03, 0.07, 0, b * 1.6, { n: 5 });
      const cold = (x, y, R, turn, bb, o = {}) => flower(x, y, R, { n: 6, W: 0.33, k: 1.4, sq: 0.92, turn, b: bb, c0: ['dark', 'pet', 0.35], c1: ['pet', 'green', 0.35], lit: ['lit', 'green', 0.3], th: 0.6, lost: 0.25, hr: 0.12, h0: ['dark', 'green', 0.4], h1: 'dark', ...o });
      cold(-0.23, 0.35, 0.13, 0.2, b * 2.6, { c1: ['pet', 'dark', 0.15], th: 0.35 });
      cold(-0.13, 0.27, 0.07, 0.8, b * 2.2, { c1: ['pet', 'dark', 0.25], th: 0.3 });
      cold(-0.15, 0.075, 0.1, 0.3, b * 0.8, { n: 5, c0: ['dark', 'pet', 0.2], c1: ['pet', 'dark', 0.1] });
      cold(-0.13, -0.045, 0.115, -0.2, b * 0.7, { lost: 0.15 });
      if (W > 1.3) cold(-0.36 * W, 0.06, 0.12, 0.4, b * 1.6);
      const red = (x, y, R, bb, g, o = {}) => {
        flower(x, y, R, { n: 9, W: 0.26, k: 1.4, sq: 0.9, turn: 0.4, b: bb, c0: ['pet2', 'dark', 0.8], c1: ['pet2', 'dark', 0.3 - g], lit: ['heart', 'lit', 0.25], th: 0.45, lost: 0.2, ...o });
        flower(x - R * 0.06, y + R * 0.04, R * 0.7, { n: 7, W: 0.3, k: 1.3, sq: 0.85, turn: 1.1, b: bb, c0: ['pet2', 'dark', 0.85], c1: ['pet2', 'dark', 0.15 - g], lit: ['heart', 'lit', 0.3], th: 0.5, lost: 0.15, ...o });
      };
      red(0.155, 0.11, 0.075, b * 1.9, 0.1, { c1: ['pet2', 'heart', 0.35] });
      red(0.105, 0.2, 0.1, b * 1.0, 0.05);
      if (W > 1.3) red(0.33 * W, 0.28, 0.12, b * 2.2, 0.1);
      glow(0.3 * W, 0.44, 0.2 * W, 0.12, ['sky', 'white', 0.2], 0.8);
      glow(0.03, 0.46, 0.13, 0.08, ['sky', 'mid', 0.4], 0.7);
      cloud(6, -0.9, 0.9, ['mid', 'sky', 0.6], 0.07);
      part(13, 0, 0, far, [0, 0, 0, 0], [0, 0, 1, 0], 'lit');
    }
    const scene = { parts: new Float32Array(out.flat()), count: out.length, light, split, patch };
    memo.set(key, scene);
    return scene;
  }

  /** Pack the drawn shapes into their settings texture (four texels per shape). */
  _packShapes(state, loopT, aspect) {
    const R = Renderer;
    const D = this.shapeData;
    const list = (state.shapes || []).filter((s) => s.on && R.SHAPES[s.kind]).slice(0, R.MAX_SHAPES);
    D.fill(0);
    list.forEach((sh, i) => {
      const pose = R.shapePose(sh, i, loopT);
      const hw = Math.max(0.0005, (sh.w || 0) / 2);
      const hh = Math.max(0.0005, (sh.h || 0) / 2);
      const kind = R.SHAPES[sh.kind];
      const prm = { rect: sh.radius || 0, arrow: sh.corner ?? 0.2, corners: sh.corner ?? 0.22, cross: sh.gap || 0, polygon: sh.sides || 6, star: sh.sides || 5, squiggle: sh.waves || 3, arc: ((sh.span ?? 270) * Math.PI) / 180 }[sh.kind] ?? 0;
      // Dashes: a whole number of them around the outline, so closed shapes join up.
      const per = {
        line: 2 * hw, arrow: 2.4 * hw, squiggle: 2 * hw * (1 + 0.6 * hh / Math.max(hw, 1e-3) * (sh.waves || 3)), rect: 4 * (hw + hh),
        corners: 2 * (sh.corner ?? 0.22) * Math.min(hw, hh) * 2, cross: hw + hh,
        circle: Math.PI * (3 * (hw + hh) - Math.sqrt((3 * hw + hh) * (hw + 3 * hh))),
        polygon: 2 * Math.PI * Math.max(hw, hh), star: 3.2 * Math.PI * Math.max(hw, hh),
        arc: ((sh.span ?? 270) / 360) * Math.PI * (hw + hh),
      }[sh.kind] ?? 1;
      const dashes = sh.dash > 0 ? Math.max(1, Math.round(per / ((2 * sh.dash) / 1080))) : 0;
      const [r, g, b] = R.hex(sh.color).map((v) => Math.round(v * 255));
      D.set([(pose.x - 0.5) * aspect, pose.y - 0.5, hw, hh], i * 16);
      D.set([pose.rot, Math.max(0.1, sh.width || 1) / 2160, Math.max(0, pose.opacity), kind], i * 16 + 4);
      D.set([Math.max(0, sh.sketch || 0), Math.max(0, sh.glow || 0), dashes, pose.dash], i * 16 + 8);
      D.set([pose.reveal, ((sh.seed || 0) % 97) * 1.7 + i * 3.1 + pose.seed, prm, r * 65536 + g * 256 + b], i * 16 + 12);
    });
    this.shapeCount = list.length;
  }

  _setShapes(p) {
    const gl = this.gl;
    this._int(p, 'u_shapeCount', this.shapeCount);
    gl.activeTexture(gl.TEXTURE5);
    gl.bindTexture(gl.TEXTURE_2D, this.shapeTex);
    if (this.shapeCount) gl.texSubImage2D(gl.TEXTURE_2D, 0, 0, 0, 4, this.shapeCount, gl.RGBA, gl.FLOAT, this.shapeData.subarray(0, this.shapeCount * 16));
    this._int(p, 'u_shapeTex', 5);
    gl.activeTexture(gl.TEXTURE0);
  }

  /** Control points of a light line after its offset and sway motion (canvas uv; fx as in elementPose). */
  static linePoints(el, loopT, fx = 1) {
    const ph = loopT * Math.PI * 2;
    const sw = el.sway || 0;
    const k = Math.round(el.swaySpeed || 1);
    const pose = Renderer.elementPose({ ...el, x: 0, y: 0 }, 0, loopT);
    const pts = el.points || [];
    // A closed loop (last point on the first) keeps its join closed as it sways.
    const n = pts.length;
    const closed = n > 3 && Math.hypot(pts[0][0] - pts[n - 1][0], pts[0][1] - pts[n - 1][1]) < 1e-6;
    return pts.map(([x, y], i) => {
      const j = closed && i === n - 1 ? 0 : i;
      return [
        0.5 + (x + el.x + pose.x + sw * 0.6 * Math.sin(ph * k + j * 1.9) - 0.5) * fx,
        y + el.y + pose.y + sw * Math.cos(ph * k + j * 2.3),
      ];
    });
  }

  /** Centripetal Catmull-Rom through the points, resampled to n+1 points evenly spaced by length. */
  static splinePolyline(pts, aspect, n = Renderer.LINE_SEGS) {
    const P = pts.map(([x, y]) => [(x - 0.5) * aspect, y - 0.5]);
    if (P.length < 2) return Array.from({ length: n + 1 }, () => P[0] || [0, 0]);
    // A line whose last point is its first is a closed loop: the curve runs smoothly through the join.
    const closed = P.length > 3 && Math.hypot(P[0][0] - P[P.length - 1][0], P[0][1] - P[P.length - 1][1]) < 1e-5;
    const ext = closed ? [P[P.length - 2], ...P, P[1]] : [
      [2 * P[0][0] - P[1][0], 2 * P[0][1] - P[1][1]],
      ...P,
      [2 * P[P.length - 1][0] - P[P.length - 2][0], 2 * P[P.length - 1][1] - P[P.length - 2][1]],
    ];
    const dense = [];
    const tj = (a, b) => Math.max(Math.pow(Math.hypot(b[0] - a[0], b[1] - a[1]), 0.5), 1e-4);
    for (let s = 1; s < ext.length - 2; s++) {
      const [p0, p1, p2, p3] = [ext[s - 1], ext[s], ext[s + 1], ext[s + 2]];
      const t1 = tj(p0, p1);
      const t2 = t1 + tj(p1, p2);
      const t3 = t2 + tj(p2, p3);
      for (let j = 0; j < 24; j++) {
        const t = t1 + ((t2 - t1) * j) / 24;
        const L = (a, b, ta, tb) => [((tb - t) * a[0] + (t - ta) * b[0]) / (tb - ta), ((tb - t) * a[1] + (t - ta) * b[1]) / (tb - ta)];
        const A1 = L(p0, p1, 0, t1);
        const A2 = L(p1, p2, t1, t2);
        const A3 = L(p2, p3, t2, t3);
        const B1 = L(A1, A2, 0, t2);
        const B2 = L(A2, A3, t1, t3);
        dense.push(L(B1, B2, t1, t2));
      }
    }
    dense.push(P[P.length - 1]);
    const len = [0];
    for (let i = 1; i < dense.length; i++) len.push(len[i - 1] + Math.hypot(dense[i][0] - dense[i - 1][0], dense[i][1] - dense[i - 1][1]));
    const total = len[len.length - 1] || 1;
    const out = [];
    let j = 0;
    for (let i = 0; i <= n; i++) {
      const target = (total * i) / n;
      while (j < len.length - 2 && len[j + 1] < target) j++;
      const seg = len[j + 1] - len[j] || 1;
      const f = Math.min(1, Math.max(0, (target - len[j]) / seg));
      out.push([dense[j][0] + (dense[j + 1][0] - dense[j][0]) * f, dense[j][1] + (dense[j + 1][1] - dense[j][1]) * f]);
    }
    return out;
  }

  _lutTexture() {
    const gl = this.gl;
    const tex = gl.createTexture();
    gl.bindTexture(gl.TEXTURE_2D, tex);
    gl.texParameteri(gl.TEXTURE_2D, gl.TEXTURE_MIN_FILTER, gl.LINEAR);
    gl.texParameteri(gl.TEXTURE_2D, gl.TEXTURE_MAG_FILTER, gl.LINEAR);
    gl.texParameteri(gl.TEXTURE_2D, gl.TEXTURE_WRAP_S, gl.CLAMP_TO_EDGE);
    gl.texParameteri(gl.TEXTURE_2D, gl.TEXTURE_WRAP_T, gl.CLAMP_TO_EDGE);
    return tex;
  }

  /** Start building a program without waiting for it (see _programReady / _finishProgram). */
  _startProgram(vs, fs) {
    const gl = this.gl;
    const make = (type, src) => {
      const sh = gl.createShader(type);
      gl.shaderSource(sh, src);
      gl.compileShader(sh);
      return sh;
    };
    const prog = gl.createProgram();
    const v = make(gl.VERTEX_SHADER, vs);
    const f = make(gl.FRAGMENT_SHADER, fs);
    gl.attachShader(prog, v);
    gl.attachShader(prog, f);
    gl.linkProgram(prog);
    return { prog, shaders: [v, f], locs: new Map(), done: false };
  }

  /** True once a program started by _startProgram can be used without waiting. */
  _programReady(p) {
    if (p.done) return true;
    if (!this.parallel) return false;
    if (!this.gl.getProgramParameter(p.prog, this.parallel.COMPLETION_STATUS_KHR)) return false;
    this._finishProgram(p);
    return true;
  }

  /** Wait for a program (if it's still being built) and check it. */
  _finishProgram(p) {
    if (p.done) return p;
    const gl = this.gl;
    if (!gl.getProgramParameter(p.prog, gl.LINK_STATUS)) {
      const log = p.shaders.map((sh) => gl.getShaderInfoLog(sh)).filter(Boolean).join('\n');
      throw new Error('Shader build failed: ' + (log || gl.getProgramInfoLog(p.prog)));
    }
    p.shaders.forEach((sh) => {
      gl.detachShader(p.prog, sh);
      gl.deleteShader(sh);
    });
    p.shaders = [];
    p.done = true;
    return p;
  }

  /** The scene or post shader for these features (sorted #define names): its build started, if it wasn't yet. */
  _started(kind, defs) {
    const map = this.variants[kind];
    const key = defs.join(' ');
    let v = map.get(key);
    if (!v) {
      const src = (kind === 'scene' ? Renderer.SCENE : Renderer.POST)
        .replace('#version 300 es\n', `#version 300 es\n${defs.map((d) => `#define ${d}\n`).join('')}`);
      v = this._startProgram(Renderer.VERT, src);
      v.defs = defs;
      map.set(key, v);
    }
    return v;
  }

  /**
   * Another shader, already built, that has every feature these need (the extra ones stay off). Not
   * in an export: a stand-in once drew a still in After Effects and Premiere Pro with settings left
   * over from the design before, a different look from the preview.
   */
  _standIn(kind, defs) {
    if (!this.parallel || this.exact) return null;
    let best = null;
    for (const o of this.variants[kind].values()) {
      if (o.all && Renderer.allBroken) continue;
      // (One style look is covered by a version with all of them.)
      const has = (d) => o.defs.includes(d) || (d.startsWith('STYLE_ONLY') && o.defs.includes('STYLE_MODES') && !o.defs.some((x) => x.startsWith('STYLE_ONLY')));
      if (o.done && defs.every(has) && (!best || o.defs.length < best.defs.length)) best = o;
    }
    return best;
  }

  /** The scene or post shader built with these features. */
  _variant(kind, defs) {
    const v = this._started(kind, defs);
    if (this._programReady(v)) return v;
    // Still being built in the background: a stand-in meanwhile. This one takes over once it's
    // ready, a frame or so later.
    return this._standIn(kind, defs) || this._finishProgram(v);
  }

  /**
   * Build, in the background, the versions of the shaders with every feature, so any design can be
   * shown at once while its own smaller version is built. Only where the browser can build shaders
   * without making the page wait.
   */
  prewarm() {
    if (!this.parallel) return;
    for (const kind of ['scene', 'post']) {
      const defs = Renderer.ALL_FEATURES[kind];
      const key = defs.join(' ');
      if (this.variants[kind].has(key)) continue;
      const src = (kind === 'scene' ? Renderer.SCENE : Renderer.POST)
        .replace('#version 300 es\n', `#version 300 es\n${defs.map((d) => `#define ${d}\n`).join('')}`);
      const v = this._startProgram(Renderer.VERT, src);
      v.defs = defs;
      v.all = true;
      this.variants[kind].set(key, v);
    }
  }

  /**
   * Start building, in the background, the shaders one design will need (where the browser can
   * build shaders without making the page wait), so it shows without a pause when it comes: much
   * lighter than prewarm(), which builds the versions with every feature.
   */
  warm(state) {
    this.ready(state);
  }

  /**
   * Whether a design can be drawn without making the page wait for its shaders: it starts building
   * the ones it needs, and says yes once they (or stand-ins that have everything it needs) are done.
   * Where the browser can't build them in the background the answer is always yes. A page asks this
   * each frame before the first render of a design, and shows its picture or colors meanwhile.
   */
  ready(state, aspect = this.canvas.width / Math.max(1, this.canvas.height) || 16 / 9) {
    if (!this.parallel) return true;
    try {
      this._packElements(state, 0, aspect);
      this._packSprites(state, aspect, Renderer.frameFit(state, aspect));
      this._packShapes(state, 0, aspect);
      const feat = this._features(state);
      if (this.usedAll) return true;
      let all = true;
      for (const kind of ['scene', 'post']) {
        const v = this._started(kind, feat[kind]);
        if (!this._programReady(v) && !this._standIn(kind, feat[kind])) all = false;
      }
      return all;
    } catch (e) {
      console.warn('Shaders not ready early', e);
      return true;
    }
  }

  /**
   * With `preferAll` on, designs are drawn with the versions of the shaders that have every feature
   * once those are built in the background: one build then serves every design, which suits small
   * pictures such as thumbnails of many presets. Until then (and in browsers that can't build shaders
   * in the background) each design uses its own, smaller version.
   */
  allReady() {
    if (!this.parallel || Renderer.allBroken) return false;
    this.prewarm();
    try {
      return ['scene', 'post'].every((kind) => {
        const v = this.variants[kind].get(Renderer.ALL_FEATURES[kind].join(' '));
        return !v || this._programReady(v);
      });
    } catch (err) {
      // Too big for this GPU: each design keeps its own, smaller version.
      console.warn(err);
      Renderer.allBroken = true;
      return false;
    }
  }

  /**
   * The first time the shaders with every feature draw a frame, it is drawn again with the design's
   * own and the two compared. Where they differ (a GPU that can't run the big version, or a setting
   * left over from another design) the big version is never used again, and the frame left on the
   * canvas is the right one.
   */
  _checkAll(state, loopT, size) {
    const { width, height } = size;
    const all = this.readPixelsNow(width, height);
    this.preferAll = false;
    try {
      this.render(state, loopT, size);
    } finally {
      this.preferAll = true;
    }
    const own = this.readPixelsNow(width, height);
    let diff = 0;
    let light = 0;
    for (let i = 0; i < own.length; i += 4) {
      diff += Math.abs(all[i] - own[i]) + Math.abs(all[i + 1] - own[i + 1]) + Math.abs(all[i + 2] - own[i + 2]);
      light += own[i] + own[i + 1] + own[i + 2];
    }
    const n = (own.length / 4) * 3;
    if (diff / n > 4) {
      console.warn('The shaders with every feature draw wrong here; using each design\'s own');
      Renderer.allBroken = true;
    } else if (light / n > 8) {
      Renderer.allChecked = true; // (a dark frame tells little: checked again next time)
    }
  }

  /** The texture's settings for this moment: what it is, where it has moved to, which marks show. */
  _texParams(state, loopT, phase) {
    const R = Renderer;
    const T = state.texture;
    const a = state.anim;
    // Marks scattered anew `flicker` times a second (a whole number of times per loop).
    const frames = T.flicker > 0 ? Math.max(1, Math.round((a.duration || 10) * T.flicker)) : 0;
    const frame = frames ? Math.floor(loopT * frames) % frames : 0;
    // Drift: round a circle a whole number of times per loop; shake: a jitter that changes as
    // often as the marks do (12 times a second when they stay still); pulse: the amount breathes.
    const dr = (T.drift || 0) * 120;
    const dc = Math.round(T.driftCycles || 1);
    let ox = dr * Math.cos(phase * dc);
    let oy = dr * Math.sin(phase * dc);
    if (T.shake > 0) {
      const sf = frames || Math.max(1, Math.round((a.duration || 10) * 12));
      const k = Math.floor(loopT * sf) % sf;
      const h = (n) => {
        const x = Math.sin(n * 127.1 + k * 311.7 + (T.seed || 0) * 74.7) * 43758.5453;
        return x - Math.floor(x) - 0.5;
      };
      ox += h(1) * T.shake * 10;
      oy += h(2) * T.shake * 10;
    }
    const amount = T.amount * (1 - (T.pulse || 0) * 0.5 * (1 - Math.cos(phase * Math.round(T.pulseCycles || 1))));
    return {
      type: R.TEXTURES[T.type] ?? 0, amount: R.TEXTURES[T.type] ? amount : 0, scale: T.scale, seed: Math.round(T.seed || 0),
      marks: R.MARKS[T.marks] ?? 0, tint: T.tint || 0, light: ((T.light ?? 135) * Math.PI) / 180, frame, ox, oy,
      color: T.color || '#f3e9d6',
    };
  }

  /**
   * Draw the texture (paper, scratches, dust…) into a picture of its own, only when it changes:
   * a new size, other settings, marks scattered anew or the texture moved. Worked out for every
   * pixel of every frame it cost several times the design itself; read from this picture it costs
   * next to nothing. Returns false if it can't be drawn (the frames then work it out themselves).
   */
  _texField(X, width, height, unit) {
    const gl = this.gl;
    const key = [X.type, X.scale, X.seed, X.marks, X.light, X.frame, X.ox.toFixed(2), X.oy.toFixed(2), width, height, unit].join('|');
    if (this.texMap && this.texMap.key === key) return true;
    try {
      if (!this.texMap || this.texMap.w !== width || this.texMap.h !== height) {
        if (this.texMap) {
          gl.deleteTexture(this.texMap.tex);
          gl.deleteFramebuffer(this.texMap.fbo);
        }
        const tex = gl.createTexture();
        gl.bindTexture(gl.TEXTURE_2D, tex);
        gl.texStorage2D(gl.TEXTURE_2D, 1, gl.RGBA8, width, height);
        gl.texParameteri(gl.TEXTURE_2D, gl.TEXTURE_MIN_FILTER, gl.NEAREST);
        gl.texParameteri(gl.TEXTURE_2D, gl.TEXTURE_MAG_FILTER, gl.NEAREST);
        gl.texParameteri(gl.TEXTURE_2D, gl.TEXTURE_WRAP_S, gl.CLAMP_TO_EDGE);
        gl.texParameteri(gl.TEXTURE_2D, gl.TEXTURE_WRAP_T, gl.CLAMP_TO_EDGE);
        const fbo = gl.createFramebuffer();
        gl.bindFramebuffer(gl.FRAMEBUFFER, fbo);
        gl.framebufferTexture2D(gl.FRAMEBUFFER, gl.COLOR_ATTACHMENT0, gl.TEXTURE_2D, tex, 0);
        this.texMap = { w: width, h: height, tex, fbo, key: '' };
      }
      const fp = this._variant('post', ['TEXFIELD', 'TEXTURE']);
      gl.bindFramebuffer(gl.FRAMEBUFFER, this.texMap.fbo);
      gl.viewport(0, 0, width, height);
      gl.useProgram(fp.prog);
      this._set(fp, 'u_res', width, height);
      this._set(fp, 'u_unit', unit);
      this._set(fp, 'u_tex', X.type, 1, X.scale, X.seed);
      this._set(fp, 'u_tex2', X.marks, 0, X.light, X.frame);
      this._set(fp, 'u_tex3', X.ox, X.oy);
      gl.drawArrays(gl.TRIANGLES, 0, 3);
      this.texMap.key = key;
      return true;
    } catch (e) {
      console.warn('Texture picture', e);
      this.noTexMap = true;
      return false;
    }
  }

  /** Which shader features this frame uses (after the objects, pictures and shapes are packed). */
  _features(state) {
    const R = Renderer;
    this.usedAll = this.preferAll && this.allReady();
    if (this.usedAll) return R.ALL_FEATURES;
    const scene = [];
    const post = [];
    // A style look: only its own code, so it doesn't pay for the heaviest of the others (a GPU sets
    // aside what the heaviest code in a shader needs for every pixel, even code that never runs).
    const mode = R.MODES[state.shape.mode] ?? 0;
    if (mode >= 8) scene.push('STYLE_MODES', `STYLE_ONLY ${mode}`);
    const E = this.el;
    if (E.count) {
      scene.push('ELEMENTS');
      const types = new Set();
      for (let i = 0; i < E.count; i++) types.add(Math.round(E.M[i * 4]));
      types.forEach((t) => scene.push(`EL_${t}`));
      if (E.disp > 0) post.push('EL_DISP', 'EL_1');
    }
    if (this.shapeCount > 0) scene.push('SHAPES');
    const S = this.spr.B;
    if (S[3] === 1 || S[7] === 1) scene.push('SPRITES_BEHIND');
    if (S[3] === 2 || S[7] === 2) post.push('SPRITES_OVER');
    if (R.glassStyle(state.glass) > 0) {
      scene.push('GLASS');
      post.push('GLASS');
    }
    const e = state.effects;
    if ((state.distort.blur || 0) > 0 || (state.distort.motionBlur || 0) > 0) post.push('BLUR');
    if ((state.patterns || []).some((l) => l.on && l.type !== 'none' && R.PATTERNS[l.type])) post.push('PATTERNS');
    if (state.dots?.on) post.push('DOTS');
    if (R.shadowItems(state).length) post.push('SHADOWS');
    if ((state.glitter?.amount || 0) > 0) post.push('GLITTER');
    if ((e.stipple || 0) > 0) post.push('STIPPLE');
    if ((e.crt || 0) > 0) post.push('CRT');
    if ((e.dither || 0) >= 2) post.push('DITHER');
    if (R.TEXTURES[state.texture?.type] && state.texture.amount > 0) {
      post.push('TEXTURE');
      if (!this.noTexMap) post.push('TEXMAP');
    }
    return { scene: scene.sort(), post: [...new Set(post)].sort() };
  }

  /** The shadows a design casts (none when the layer is off). */
  static shadowItems(state) {
    const S = state.shadows;
    if (!S?.on || !Array.isArray(S.items)) return [];
    return S.items.filter((it) => it && it.on !== false && Renderer.SHADOWS[it.type] && (it.opacity ?? 1) > 0).slice(0, Renderer.MAX_SHADOWS);
  }

  /** The glass style number the shaders use (0 when there is no glass). */
  static glassStyle(G) {
    const style = Renderer.GLASS[G.style] ?? 0;
    return G.strength > 0 || G.style === 'frosted' || G.style === 'clear' ? style : 0;
  }

  _program(vs, fs) {
    const gl = this.gl;
    const compile = (type, src) => {
      const sh = gl.createShader(type);
      gl.shaderSource(sh, src);
      gl.compileShader(sh);
      if (!gl.getShaderParameter(sh, gl.COMPILE_STATUS)) {
        throw new Error('Shader compile failed: ' + gl.getShaderInfoLog(sh));
      }
      return sh;
    };
    const prog = gl.createProgram();
    gl.attachShader(prog, compile(gl.VERTEX_SHADER, vs));
    gl.attachShader(prog, compile(gl.FRAGMENT_SHADER, fs));
    gl.linkProgram(prog);
    if (!gl.getProgramParameter(prog, gl.LINK_STATUS)) {
      throw new Error('Program link failed: ' + gl.getProgramInfoLog(prog));
    }
    return { prog, locs: new Map() };
  }

  _loc(p, name) {
    let loc = p.locs.get(name);
    if (loc === undefined) {
      loc = this.gl.getUniformLocation(p.prog, name);
      p.locs.set(name, loc);
    }
    return loc;
  }

  _set(p, name, ...v) {
    const gl = this.gl;
    const loc = this._loc(p, name);
    if (loc === null) return;
    if (v.length === 1) gl.uniform1f(loc, v[0]);
    else if (v.length === 2) gl.uniform2f(loc, v[0], v[1]);
    else if (v.length === 3) gl.uniform3f(loc, v[0], v[1], v[2]);
    else gl.uniform4f(loc, v[0], v[1], v[2], v[3]);
  }

  _int(p, name, v) {
    const loc = this._loc(p, name);
    if (loc !== null) this.gl.uniform1i(loc, v | 0);
  }

  _arr(p, name, data, size) {
    const gl = this.gl;
    const loc = this._loc(p, `${name}[0]`);
    if (loc === null) return;
    if (size === 0) gl.uniform1iv(loc, data);
    else if (size === 1) gl.uniform1fv(loc, data);
    else if (size === 2) gl.uniform2fv(loc, data);
    else if (size === 3) gl.uniform3fv(loc, data);
    else gl.uniform4fv(loc, data);
  }

  setGradient(data) {
    const gl = this.gl;
    gl.bindTexture(gl.TEXTURE_2D, this.gradTex);
    gl.texImage2D(gl.TEXTURE_2D, 0, gl.RGBA16F, Renderer.LUT, 1, 0, gl.RGBA, gl.FLOAT, data);
  }

  setCurves(data) {
    const gl = this.gl;
    // Mean of the X and Y curves: bending is relative to it, so the design doesn't drift away.
    const n = Renderer.LUT;
    const mean = (row) => {
      let sum = 0;
      for (let i = 0; i < n; i++) sum += data[row * n + i];
      return sum / n;
    };
    this.curveMean = [mean(0), mean(1)];
    gl.bindTexture(gl.TEXTURE_2D, this.curveTex);
    gl.texImage2D(gl.TEXTURE_2D, 0, gl.R16F, Renderer.LUT, 3, 0, gl.RED, gl.FLOAT, data);
  }

  /**
   * How many times smaller (halvings, 0-3) the scene can be drawn. A blurred design is read by the
   * last pass only through the scene's smaller copies (its mip levels), as many halvings down as
   * the blur is wide, so drawing the scene that much smaller looks the same and spares most of its
   * work; a level is kept in hand so fine lines and sparkles don't shimmer. Not when part of the
   * picture stays sharp (a blur focus, or a zoom or spin blur without a plain blur, sharp at its
   * center) or something reads the sharp scene (dots take their colors from it; soft focus and
   * glow read it at their own, lower, levels).
   */
  _sceneShrink(state, feat, height) {
    const d = state.distort;
    if (this.noShrink || !feat.post.includes('BLUR') || feat.post.includes('DOTS') || (d.blurFocus || 0) > 0) return 0;
    const rad = (d.blur || 0) * 0.1 * height;
    const len = (d.motionBlur || 0) * 0.12 * height;
    // The radius each blur reads its mip level by (postBlur): the smallest any pixel gets.
    let r = rad / 4;
    if (len > 0.5) r = d.motionMode === 'zoom' || d.motionMode === 'spin' ? rad / 2.5 : Math.max(rad, len / 10) / 2.5;
    let lod = Math.log2(Math.max(r, 1));
    // Soft focus and glow read the scene again at their own levels (blurAt), soft focus in place of
    // the blur: the smallest level read is what counts.
    const e = state.effects;
    if ((e.soft || 0) > 0) lod = Math.min(lod, Math.max(e.soft * 5, 1));
    if ((e.glow || 0) > 0) lod = Math.min(lod, 2.5 + (e.glowRadius || 0) * 4);
    return Math.max(0, Math.min(3, Math.floor(lod) - 1));
  }

  _ensureTarget(w, h) {
    const gl = this.gl;
    if (this.target && this.target.w === w && this.target.h === h) return;
    if (this.target) {
      gl.deleteTexture(this.target.tex);
      gl.deleteFramebuffer(this.target.fbo);
    }
    const levels = Math.floor(Math.log2(Math.max(w, h))) + 1;
    const tex = gl.createTexture();
    gl.bindTexture(gl.TEXTURE_2D, tex);
    gl.texStorage2D(gl.TEXTURE_2D, levels, this.floatTargets ? gl.RGBA16F : gl.SRGB8_ALPHA8, w, h);
    gl.texParameteri(gl.TEXTURE_2D, gl.TEXTURE_MIN_FILTER, gl.LINEAR_MIPMAP_LINEAR);
    gl.texParameteri(gl.TEXTURE_2D, gl.TEXTURE_MAG_FILTER, gl.LINEAR);
    gl.texParameteri(gl.TEXTURE_2D, gl.TEXTURE_WRAP_S, gl.CLAMP_TO_EDGE);
    gl.texParameteri(gl.TEXTURE_2D, gl.TEXTURE_WRAP_T, gl.CLAMP_TO_EDGE);
    const fbo = gl.createFramebuffer();
    gl.bindFramebuffer(gl.FRAMEBUFFER, fbo);
    gl.framebufferTexture2D(gl.FRAMEBUFFER, gl.COLOR_ATTACHMENT0, gl.TEXTURE_2D, tex, 0);
    this.target = { w, h, tex, fbo, levels };
  }

  /**
   * Start reading a tiny copy of the last frame (one of the scene's mip levels, about 64 pixels
   * wide) without waiting for the GPU: the pixels land in a buffer and pollSmall() hands them over
   * a frame or two later. Copying the canvas itself into a 2D canvas would read back the whole
   * full-size frame and stall until the GPU is done, many times a second.
   * Returns false when a read is still on its way or reading isn't possible.
   */
  grabSmall() {
    const gl = this.gl;
    if (this.small?.sync || !this.target || this.smallOff) return false;
    try {
      const { w, h, tex, levels } = this.target;
      let lvl = 0;
      while (lvl < levels - 1 && (w >> (lvl + 1)) >= 48 && (h >> (lvl + 1)) >= 16) lvl++;
      const sw = Math.max(1, w >> lvl);
      const sh = Math.max(1, h >> lvl);
      const float = this.floatTargets;
      if (!this.smallFbo) {
        this.smallFbo = gl.createFramebuffer();
        this.smallPbo = gl.createBuffer();
      }
      gl.bindFramebuffer(gl.READ_FRAMEBUFFER, this.smallFbo);
      gl.framebufferTexture2D(gl.READ_FRAMEBUFFER, gl.COLOR_ATTACHMENT0, gl.TEXTURE_2D, tex, lvl);
      if (float && this.smallType === undefined) {
        // Read half floats as they are stored when the GPU offers that (no conversion on the way).
        const half = gl.getParameter(gl.IMPLEMENTATION_COLOR_READ_FORMAT) === gl.RGBA && gl.getParameter(gl.IMPLEMENTATION_COLOR_READ_TYPE) === gl.HALF_FLOAT;
        this.smallType = half ? gl.HALF_FLOAT : gl.FLOAT;
      }
      const type = float ? this.smallType : gl.UNSIGNED_BYTE;
      const bytes = sw * sh * 4 * (type === gl.FLOAT ? 4 : type === gl.HALF_FLOAT ? 2 : 1);
      gl.bindBuffer(gl.PIXEL_PACK_BUFFER, this.smallPbo);
      if (this.smallBytes !== bytes) {
        gl.bufferData(gl.PIXEL_PACK_BUFFER, bytes, gl.STREAM_READ);
        this.smallBytes = bytes;
      }
      gl.readPixels(0, 0, sw, sh, gl.RGBA, type, 0);
      gl.bindBuffer(gl.PIXEL_PACK_BUFFER, null);
      gl.bindFramebuffer(gl.READ_FRAMEBUFFER, null);
      const sync = gl.fenceSync(gl.SYNC_GPU_COMMANDS_COMPLETE, 0);
      gl.flush();
      this.small = { sync, w: sw, h: sh, type };
      return true;
    } catch {
      this.smallOff = true;
      return false;
    }
  }

  /** The tiny frame started by grabSmall once the GPU has it ({ w, h, data } as sRGB bytes), else null. */
  pollSmall() {
    const gl = this.gl;
    const s = this.small;
    if (!s?.sync) return null;
    const st = gl.clientWaitSync(s.sync, 0, 0);
    if (st === gl.TIMEOUT_EXPIRED) return null;
    gl.deleteSync(s.sync);
    this.small = null;
    if (st === gl.WAIT_FAILED) return null;
    const n = s.w * s.h * 4;
    const raw = s.type === gl.FLOAT ? new Float32Array(n) : s.type === gl.HALF_FLOAT ? new Uint16Array(n) : new Uint8Array(n);
    gl.bindBuffer(gl.PIXEL_PACK_BUFFER, this.smallPbo);
    gl.getBufferSubData(gl.PIXEL_PACK_BUFFER, 0, raw);
    gl.bindBuffer(gl.PIXEL_PACK_BUFFER, null);
    if (s.type === gl.UNSIGNED_BYTE) return { w: s.w, h: s.h, data: raw };
    // The scene is kept in linear light: encode it as sRGB like the screen shows it.
    const half = (hv) => {
      const e = (hv >> 10) & 31;
      const f = hv & 1023;
      const v = e === 0 ? f / 16777216 : e === 31 ? 65504 : 2 ** (e - 15) * (1 + f / 1024);
      return hv & 32768 ? -v : v;
    };
    const data = new Uint8ClampedArray(n);
    for (let i = 0; i < n; i++) {
      if ((i & 3) === 3) {
        data[i] = 255;
        continue;
      }
      const v = Math.min(1, Math.max(0, s.type === gl.HALF_FLOAT ? half(raw[i]) : raw[i]));
      data[i] = 255 * (v <= 0.0031308 ? v * 12.92 : 1.055 * v ** (1 / 2.4) - 0.055);
    }
    return { w: s.w, h: s.h, data };
  }

  /**
   * The pixels of the frame just drawn (top row first, RGBA bytes), read in the background: the
   * promise settles a frame or so later, once the GPU is done, instead of making the page wait.
   * It settles to null when that read came back empty: the frame may have been drawn over since,
   * so draw it again and use readPixelsNow (as is done from then on).
   */
  readPixelsAsync(width, height) {
    const gl = this.gl;
    if (Renderer.plainReads || Renderer.asyncReadBroken || gl.isContextLost()) return Promise.resolve(this.readPixelsNow(width, height));
    const buf = gl.createBuffer();
    const bytes = width * height * 4;
    gl.bindFramebuffer(gl.READ_FRAMEBUFFER, null);
    gl.bindBuffer(gl.PIXEL_PACK_BUFFER, buf);
    gl.bufferData(gl.PIXEL_PACK_BUFFER, bytes, gl.STREAM_READ);
    gl.readPixels(0, 0, width, height, gl.RGBA, gl.UNSIGNED_BYTE, 0);
    gl.bindBuffer(gl.PIXEL_PACK_BUFFER, null);
    const sync = gl.fenceSync(gl.SYNC_GPU_COMMANDS_COMPLETE, 0);
    gl.flush();
    const t0 = performance.now();
    return new Promise((resolve) => {
      const failed = () => {
        Renderer.asyncReadBroken = true;
        resolve(null);
      };
      const poll = () => {
        if (gl.isContextLost()) return failed();
        const st = gl.clientWaitSync(sync, 0, 0);
        if (st === gl.TIMEOUT_EXPIRED) {
          // Some browsers (like the one in the Adobe apps' panels) may never signal the fence:
          // after a second, read the plain way from then on instead of asking forever.
          if (performance.now() - t0 > 1000) {
            gl.deleteSync(sync);
            gl.deleteBuffer(buf);
            failed();
            return;
          }
          setTimeout(poll, 8);
          return;
        }
        gl.deleteSync(sync);
        if (st === gl.WAIT_FAILED) {
          gl.deleteBuffer(buf);
          failed();
          return;
        }
        const raw = new Uint8Array(bytes);
        gl.bindBuffer(gl.PIXEL_PACK_BUFFER, buf);
        gl.getBufferSubData(gl.PIXEL_PACK_BUFFER, 0, raw);
        gl.bindBuffer(gl.PIXEL_PACK_BUFFER, null);
        gl.deleteBuffer(buf);
        // The canvas has no alpha channel, so every pixel read is opaque: any other means the read failed.
        if (!Renderer.allOpaque(raw)) {
          failed();
          return;
        }
        resolve(Renderer.flipRows(raw, width, height));
      };
      setTimeout(poll, 0);
    });
  }

  /** The pixels of the frame just drawn, read straight away (top row first, RGBA bytes). */
  readPixelsNow(width, height) {
    const gl = this.gl;
    const raw = new Uint8Array(width * height * 4);
    gl.bindFramebuffer(gl.READ_FRAMEBUFFER, null);
    gl.readPixels(0, 0, width, height, gl.RGBA, gl.UNSIGNED_BYTE, raw);
    return Renderer.flipRows(raw, width, height);
  }

  /** WebGL rows start at the bottom: the same pixels with the top row first. */
  static flipRows(raw, width, height) {
    const out = new Uint8ClampedArray(raw.length);
    const row = width * 4;
    for (let y = 0; y < height; y++) out.set(raw.subarray((height - 1 - y) * row, (height - y) * row), y * row);
    return out;
  }

  static allOpaque(px) {
    for (let i = 3; i < px.length; i += 4) if (px[i] !== 255) return false;
    return true;
  }

  /** Mesh point positions (canvas uv, animated) — also used by the editor overlay. */
  static meshPoints(state, loopT) {
    const phase = loopT * Math.PI * 2;
    if (state.shape.mode === 'pools') {
      // Each pool wanders on its own small loop and breathes a little (whole cycles per loop).
      const amp = (state.anim.meshMotion || 0) * 0.08;
      return (state.shape.pools || []).slice(0, 16).map((pl, i) => {
        const ph = i * 2.39996;
        return {
          x: pl.x + amp * Math.cos(phase * (1 + (i % 2)) + ph),
          y: pl.y + amp * Math.sin(phase + ph * 1.3),
          t: Math.max(0.01, pl.size * (1 + (state.anim.meshMotion || 0) * 0.12 * Math.sin(phase + ph * 0.7))),
        };
      });
    }
    const amp = (state.anim.meshMotion || 0) * 0.22;
    return state.gradient.stops.slice(0, 16).map((s, i) => {
      const k1 = (1 + (i % 2)) * (i % 3 === 1 ? -1 : 1);
      const k2 = 1 + ((i + 1) % 3);
      const ph = i * 2.39996;
      return {
        x: s.x + amp * Math.cos(phase * k1 + ph),
        y: s.y + amp * Math.sin(phase * k2 + ph * 1.3),
        t: s.pos,
      };
    });
  }

  /** The style modes' settings: six vec4s (see skyT, auroraT, flowWarp, the Retro blobs, mistT, watercolor, silkT, skylineT and oceanView). */
  _setStyle(p, state, loopT, aspect = 1) {
    const R = Renderer;
    const S = this.styleData;
    S.fill(0);
    const st = state.style || {};
    const rad = Math.PI / 180;
    const cyc = (v) => Math.max(0, Math.round(v ?? 1));
    const mode = state.shape.mode;
    if (mode === 'sky' && st.sky) {
      const k = st.sky;
      S.set([k.scale, k.warp, k.wind, cyc(k.speed)], 0);
      S.set([(R.STYLE_DIRS[k.direction] ?? 0) * rad, k.cover, k.horizon, k.softness ?? 0.5], 4);
    } else if (mode === 'aurora' && st.aurora) {
      const k = st.aurora;
      S.set([k.scale, k.fold, k.drift, cyc(k.speed)], 0);
      S.set([(R.STYLE_DIRS[k.direction] ?? -90) * rad, k.height, k.stars, k.position ?? 0.5], 4);
    } else if (mode === 'flow' && st.flow) {
      const k = st.flow;
      S.set([k.scale, k.distortion, k.swirl, cyc(k.speed)], 0);
    } else if (mode === 'retro' && st.retro) {
      const k = st.retro;
      S.set([k.size, k.softness, 0, 0], 0);    } else if (mode === 'mist' && st.mist) {
      const k = st.mist;
      S.set([k.ranges, k.horizon, k.peaks, k.sharpness], 0);
      S.set([k.haze, k.sun, k.sunX, k.drift], 4);
    } else if (mode === 'watercolor' && st.watercolor) {
      const k = st.watercolor;
      S.set([k.size, k.wetness, k.pigment, cyc(k.speed)], 0);
      S.set([k.edges, k.blooms, k.granulation, R.WASHES[k.wash] ?? 0], 4);
      S.set([k.tooth, k.warmth, R.WC_FORMS[k.form] ?? 0, k.petals ?? 5], 8);
      S.set([...R.lin(k.center || '#4d4a30'), k.stamens || 0], 16);
      S[14] = k.centerMix || 0;
      S[15] = k.spread || 0;
      S.set([k.petal === 'round' ? 1 : 0, k.slender || 0, k.under || 0, k.buds || 0], 20);
    } else if (mode === 'silk' && st.silk) {
      const k = st.silk;
      S.set([k.folds, k.depth, k.drape, cyc(k.speed)], 0);
      S.set([k.angle * rad, k.gather, k.closeup, k.light * rad], 4);
      S.set([k.lustre, k.highlights, k.weave, 0], 8);
    } else if (mode === 'ocean' && st.ocean) {
      const k = st.ocean;
      S.set([k.scale, k.land, k.detail, cyc(k.speed)], 0);
      S.set([k.shallows, k.surf, k.waves, k.sparkle], 4);
      S.set([k.clouds, R.OCEAN_LAYOUTS[k.layout] ?? 0, k.angle * rad, k.relief], 8);
      S.set([k.mottle || 0, k.specks || 0, k.contours || 0, 0], 16);
    } else if (mode === 'folds' && st.folds) {
      const k = st.folds;
      S.set([k.sheets, k.bend, k.wave, cyc(k.speed)], 0);
      S.set([k.angle * rad, k.softness, k.rim, k.shadow], 4);
      S.set([k.sheen, k.depth, k.spacing, k.offset], 8);
    } else if (mode === 'relief' && st.relief) {
      const k = st.relief;
      S.set([R.RELIEF_LAYOUTS[k.layout] ?? 0, k.scale, k.depth, cyc(k.speed)], 0);
      S.set([k.light * rad, k.height, k.gloss, k.falloff], 4);
      S.set([k.width, k.round, k.warm, k.sweep || 0], 8);
      S.set([k.angle * rad, k.swing, k.flow, k.form === 'carved' ? 1 : 0], 16);
      S[20] = k.glow || 0;
      S[21] = R.RELIEF_SLABS[k.slab] ?? 0;
    } else if (mode === 'paper' && st.paper) {
      const k = st.paper;
      S.set([R.PAPER_LAYOUTS[k.layout] ?? 0, k.sheets, k.wave, cyc(k.speed)], 0);
      S.set([k.angle * rad, k.detail, k.shadow, k.softness], 4);
      S.set([k.depth, k.light * rad, k.edge, k.fibres], 8);
      S.set([k.rough, k.spread, k.position, k.variety], 16);
    } else if (mode === 'sheet' && st.sheet) {
      const k = st.sheet;
      S.set([R.SHEET_FORMS[k.form] ?? 1, R.SHEET_PAPERS[k.paper] ?? 0, k.wrinkles, k.size], 0);
      S.set([k.folds, k.sheets, k.tear, k.edges], 4);
      S.set([k.light * rad, k.contrast, k.grain, k.fibres], 8);
      S.set([k.specks, k.age, k.angle * rad, k.spread], 16);
      S.set([k.position, k.shadow, cyc(k.speed), k.variety], 20);
    } else if (mode === 'grunge' && st.grunge) {
      const k = st.grunge;
      S.set([R.GRUNGE_SURFACES[k.surface] ?? 0, k.scale, k.contrast, k.grain], 0);
      S.set([k.grit, k.specks, k.scratches, k.relief], 4);
      S.set([k.light * rad, k.fade, k.angle * rad, k.position], 8);
      S.set([k.burn, k.detail, k.warp, cyc(k.speed)], 16);
      S.set([k.glow, k.lines, k.turn * rad, k.spots], 20);
      S[14] = Math.max(0, Math.round(k.drift ?? 0));
    } else if (mode === 'analog' && st.analog) {
      const k = st.analog;
      S.set([R.ANALOG_SURFACES[k.surface] ?? 0, k.scale, k.contrast, k.grain], 0);
      S.set([k.detail, k.warp, k.streaks, k.dust], 4);
      S.set([k.scratches, k.leak, k.border, k.turn * rad], 8);
      S.set([k.spread, k.position, k.angle * rad, cyc(k.speed)], 16);
      S.set([k.specks, k.tape ?? 0, 0, 0], 20);
      S[14] = Math.max(0, Math.round(k.flicker ?? 0));
    } else if (mode === 'dither' && st.dither) {
      const k = st.dither;
      // Pulses: n a loop, evenly spaced; each lives 2.2 s (less when they come closer together).
      const dur = Math.max(1, state.anim?.duration || 12);
      const n = Math.max(0, Math.round(k.pulses || 0));
      const period = n ? dur / n : 0;
      const age = n ? ((loopT * dur) % period + period) % period : -1;
      S.set([R.DITHER_LAYOUTS[k.layout] ?? 0, k.cell ?? 3, k.matrix === 4 ? 4 : 8, k.intensity ?? 1], 0);
      S.set([k.drift ?? 1, k.shiftX || 0, k.shiftY || 0, k.size ?? 1], 4);
      S.set([n, age, Math.min(2.2, period || 2.2), k.pulse ?? 0.38], 8);
      S.set([k.pulseX ?? 0.75, k.pulseY ?? 0.8, k.width ?? 1, k.glow ?? 1], 16);
      S.set([k.third || 0, k.waves ?? 4, cyc(k.speed), 0], 20);
    } else if (mode === 'blooms' && st.blooms) {
      const k = st.blooms;
      S.set([k.count ?? 6, k.size ?? 1, k.softness ?? 0.4, k.swirl ?? 0.3], 0);
      S.set([k.drift ?? 1, k.petals ?? 8, k.stems ?? 0.8, k.tilt ?? 0.5], 4);
      S.set([k.seed ?? 3, R.BLOOM_LAYOUTS[k.layout] ?? 0, k.variety ?? 0.6, k.heart ?? 1], 8);
      S.set([k.shiftX || 0, k.shiftY || 0, k.spread ?? 1, 0], 16);
      S.set([cyc(k.speed), k.sway ?? 1, k.bokeh ?? 0.5, 0], 20);
    } else if (mode === 'flame' && st.flame) {
      const k = st.flame;
      S.set([R.FLAME_LAYOUTS[k.layout] ?? 0, k.size ?? 1, k.softness ?? 0.5, k.turbulence ?? 1], 0);
      S.set([k.detail ?? 1.2, k.stretch ?? 2, (k.lean || 0) * rad, k.width ?? 0.3], 4);
      S.set([k.seed ?? 3, k.cx ?? 0.5, k.cy ?? 0.5, k.contrast ?? 1], 8);
      S.set([k.vary ?? 0.3, k.count ?? 3, k.reach ?? 1, k.sway ?? 1], 16);
      S.set([k.flow ?? 1, k.spray || 0, 0, 0], 20);
    } else if (mode === 'dune' && st.dune) {
      const k = st.dune;
      S.set([R.DUNE_LAYOUTS[k.layout] ?? 0, k.size ?? 1, k.softness ?? 0.6, cyc(k.drift)], 0);
      S.set([(k.wind ?? 60) * rad, k.lines ?? 0.6, k.fine ?? 1, (k.light ?? 60) * rad], 4);
      S.set([k.seed ?? 3, k.height ?? 0.5, k.contrast ?? 1, k.sharp ?? 0.5], 8);
      S.set([k.sand || 0, cyc(k.gust), k.haze || 0, k.count ?? 2.2], 16);
      S.set([k.bend ?? 1, k.flow ?? 1, k.veins || 0, k.shift || 0], 20);
      S[14] = k.tone ?? 1;
      S[15] = Math.max(0, Math.round(k.creep ?? 0));
      S.set([k.sun || 0, k.sunX ?? 0.5, k.sunY ?? 0.3, k.sunSize ?? 0.12], 24);
      S.set([k.faces || 0, k.spine || 0, k.valley || 0, 0], 28);
    } else if (mode === 'storm' && st.storm) {
      const k = st.storm;
      S.set([R.STORM_LAYOUTS[k.layout] ?? 0, k.size ?? 1, k.turbulence ?? 1, k.boil ?? 1], 0);
      S.set([(k.wind ?? 20) * rad, k.drift || 0, k.cover ?? 0.6, k.contrast ?? 1], 4);
      S.set([k.seed ?? 3, k.horizon ?? 0.72, k.glow ?? 0.8, k.mist || 0], 8);
      S.set([cyc(k.strikes), k.flash ?? 1, k.flashSize ?? 0.3, k.hold || 0], 16);
      S.set([k.bolt || 0, k.boltX ?? 0.5, Math.round(k.forks ?? 3), k.jag ?? 1], 20);
      S.set([k.rain || 0, cyc(k.rainSpeed), k.rainLength ?? 1, (k.slant ?? 12) * rad], 24);
      S.set([k.boltWidth ?? 1, k.tone || 0, k.timing ?? 0.985, k.wander ?? 0.3], 28);
      S.set([R.STORM_BOLTS[k.boltKind] ?? 0, 0, k.moon || 0, k.moonSize ?? 0.06], 32);
      S.set([k.moonX ?? 0.5, k.moonY ?? 0.3, k.swirl || 0, k.shafts || 0], 36);
      S.set([k.funnel || 0, k.funnelX ?? 0.5, k.live ?? 1, 0], 40);
      S[15] = k.writhe ?? 0.3;
    } else if (mode === 'garden' && st.garden) {
      const k = st.garden;
      const gl = this.gl;
      const scene = R.gardenScene(k.layout, aspect, k.seed ?? 3);
      gl.activeTexture(gl.TEXTURE8);
      if (!this.gardenTex) {
        this.gardenTex = gl.createTexture();
        gl.bindTexture(gl.TEXTURE_2D, this.gardenTex);
        gl.texParameteri(gl.TEXTURE_2D, gl.TEXTURE_MIN_FILTER, gl.NEAREST);
        gl.texParameteri(gl.TEXTURE_2D, gl.TEXTURE_MAG_FILTER, gl.NEAREST);
      }
      gl.bindTexture(gl.TEXTURE_2D, this.gardenTex);
      if (this.gardenNow !== scene) {
        gl.texImage2D(gl.TEXTURE_2D, 0, gl.RGBA32F, 8, scene.count, 0, gl.RGBA, gl.FLOAT, scene.parts);
        this.gardenNow = scene;
      }
      gl.activeTexture(gl.TEXTURE0);
      this._int(p, 'u_gdTex', 8);
      this._int(p, 'u_gdCount', scene.count);
      S.set([0, k.size ?? 1, k.focus ?? 1, k.cx ?? 0.5], 0);
      S.set([k.cy ?? 0.5, k.through ?? 1, scene.patch * (k.shade ?? 1), k.fringe ?? 1], 4);
      S.set([k.sway ?? 1, k.drops ?? 1, k.dust || 0, 0], 8);
      S.set([scene.light + (k.turn || 0) * rad, scene.split, (k.seed ?? 3) * 1.7, 0], 16);
    } else if (mode === 'afterlight' && st.afterlight) {
      const k = st.afterlight;
      S.set([R.AFTERLIGHT_LAYOUTS[k.layout] ?? 0, k.size ?? 1, k.spread ?? 1, k.softness ?? 0.5], 0);
      S.set([k.cx ?? 0.5, k.cy ?? 0.5, (k.tilt || 0) * rad, k.squash ?? 1], 4);
      S.set([k.light ?? 1, k.core ?? 1, k.warm ?? 1, k.accent ?? 1], 8);
      S.set([k.haze ?? 0.5, k.stars || 0, k.dust || 0, k.seed ?? 3], 16);
      S.set([k.star || 0, k.starX ?? 0.5, k.starY ?? 0.3, k.starSize ?? 1], 20);
      S.set([k.flow ?? 1, 0, cyc(k.twinkle), 0], 24);
      S.set([k.bend ?? 1, Math.round(k.count ?? 2), k.height ?? 1, k.echo || 0], 28);
      S.set([k.ember ?? 1, k.sweep || 0, 0, 0], 32);
    } else if (mode === 'linefield' && st.linefield) {
      const k = st.linefield;
      S.set([R.LINEFIELD_LAYOUTS[k.layout] ?? 0, k.cell ?? 22, k.length ?? 0.75, k.weight ?? 2.2], 0);
      S.set([k.drift ?? 1, k.shiftX || 0, k.shiftY || 0, k.size ?? 1], 4);
      S.set([k.bands ?? 3, k.bend ?? 1, k.contrast ?? 1, k.follow ?? 0.3], 8);
      S.set([k.width ?? 1, k.glow ?? 1, k.cx ?? 0.5, k.cy ?? 0.5], 16);
      S.set([k.rows ?? 1, k.jitter || 0, cyc(k.speed), k.intensity ?? 1], 20);
    } else if (mode === 'seascape' && st.seascape) {
      const k = st.seascape;
      S.set([k.horizon, k.haze, k.waves, cyc(k.speed)], 0);
      S.set([k.length, k.angle * rad, k.softness, k.washes], 4);
      S.set([k.glints || 0, 0, 0, 0], 8);
    } else if (mode === 'skyline' && st.skyline) {
      const k = st.skyline;
      S.set([k.height, k.density, k.windows, cyc(k.twinkle)], 0);
      S.set([k.horizon, k.haze, k.sun, k.water], 4);
      S.set([k.rows, R.CITIES[k.city] ?? 0, k.sunX, 0], 8);
    }
    S[12] = loopT;
    S[13] = loopT * Math.PI * 2;
    this._arr(p, 'u_style', S, 4);
  }

  _setGlass(p, state, loopT, center, aspect, height) {
    const R = Renderer;
    const G = state.glass;
    const phase = loopT * Math.PI * 2;
    this._int(p, 'u_glassStyle', R.glassStyle(G));
    this._set(p, 'u_glassA', G.strength, Math.max(1, G.count), (G.angle * Math.PI) / 180, G.curve);
    this._set(p, 'u_glassB', G.light, G.shadow, G.frost, G.irregular);
    this._set(p, 'u_glassC', G.wave, (G.drift || 0) * loopT, G.dispersion, (G.drift || 0) * phase);
    // Reeded glass: the slide wave travels a whole number of times per loop, and the scene behind
    // sways along a figure of eight, back where it started at the end of the loop.
    const sw = G.sway || 0;
    const sc = Math.max(1, Math.round(G.swayCycles || 1));
    this._set(p, 'u_glassD', G.tilt || 0, phase * Math.round(G.slideSpeed || 0), sw * Math.sin(phase * sc), sw * 0.45 * Math.sin(phase * sc * 2));
    this._set(p, 'u_glassE', G.spire || 0, 0, 0, 0);
    this._set(p, 'u_glassCenter', center[0], center[1]);
    const ma = ((G.maskAngle || 0) * Math.PI) / 180;
    this._set(p, 'u_maskA', R.MASKS[G.maskShape] ?? 0, Math.max(G.maskFeather || 0, 1.5 / height), G.maskInvert ? 1 : 0, G.maskRadius || 0);
    this._set(p, 'u_maskB', ((G.maskX ?? 0.5) - 0.5) * aspect, (G.maskY ?? 0.5) - 0.5, (G.maskW ?? 1) / 2, (G.maskH ?? 0.6) / 2);
    this._set(p, 'u_maskC', Math.cos(ma), Math.sin(ma), G.maskBevel ?? 0.04, G.maskRefract || 0);
    this._set(p, 'u_maskD', (G.maskBlur || 0) * 0.06 * height, G.maskTint || 0, G.maskRim || 0, G.maskShadow || 0);
    this._set(p, 'u_maskE', G.maskSheen || 0, 0, 0, 0);
    this._set(p, 'u_maskTint', ...R.lin(G.maskTintColor || '#ffffff'));
    this._set(p, 'u_maskRim', ...R.lin(G.maskRimColor || '#ffffff'));
  }

  /** Pack the scene objects into uniform arrays (done once per frame, shared by both passes). */
  _packElements(state, loopT, aspect) {
    const R = Renderer;
    const E = this.el;
    const rad = Math.PI / 180;
    const ph = loopT * Math.PI * 2;
    const list = (state.elements || []).filter((el) => el.on && R.ELEMENTS[el.type]);
    let n = 0;
    let lines = 0;
    E.disp = 0;
    this.globes = [];
    const fx = R.objectScale(state, aspect);
    for (const el of list) {
      if (n >= R.MAX_EL) break;
      if (el.type === 'line' && lines >= R.MAX_LINES) continue;
      const i = n++;
      const pose = R.elementPose(el, i, loopT, fx);
      const X = (pose.x - 0.5) * aspect;
      const Y = pose.y - 0.5;
      const v4 = (arr, a, b, c, d) => arr.set([a, b, c, d], i * 4);
      const col = (arr, hex) => arr.set(R.lin(hex), i * 3);
      const mz = el.type === 'sun' ? el.rimWidth ?? 0.01 : el.type === 'bubble' ? el.surround ?? 0.55 : el.type === 'halo' ? el.width ?? 0.004 : 0;
      v4(E.M, R.ELEMENTS[el.type], el.type === 'line' ? lines : 0, mz, 0);
      v4(E.A, X, Y, Math.max(0.0005, pose.size), el.opacity);
      v4(E.E, 0, 0, 0, 0);
      v4(E.F, 0, 0, 0, 0);
      v4(E.G, 0, 0, 0, 0);
      switch (el.type) {
        case 'orb':
          v4(E.B, el.strength, el.curve, el.squash, el.dispersion);
          v4(E.C, el.light, el.shadow, el.rim, el.tint);
          v4(E.D, el.edge || 0, 0, 0, 0);
          col(E.c1, el.color);
          col(E.c2, el.rimColor);
          col(E.c3, el.rimColor);
          if (el.dispersion > 0 && el.strength !== 0) E.disp = 1;
          break;
        case 'sun':
          v4(E.B, R.SUN_STYLES[el.style] ?? 0, el.glowSize, el.glow, el.softness);
          v4(E.C, el.rim, el.arc, el.rimAngle * rad + pose.spin, el.flare);
          v4(E.D, Math.round(el.rays), el.raysAmount, pose.spin, el.focus);
          v4(E.E, el.streak || 0, el.streakLength ?? 0.35, el.prism ?? 0.6, 0);
          col(E.c1, el.color);
          col(E.c2, el.glowColor);
          col(E.c3, el.rimColor);
          break;
        case 'blackhole':
          v4(E.B, el.lens, el.tilt, el.extent, el.ring);
          v4(E.C, el.brightness, el.streaks, el.doppler, pose.spin);
          v4(E.D, el.angle * rad, el.photon, el.heat, 0);
          v4(E.E, el.arcWidth || 0, 0, 0, 0);
          col(E.c1, el.color);
          col(E.c2, el.midColor);
          col(E.c3, el.coolColor);
          break;
        case 'bubble':
          v4(E.B, R.BUBBLE_STYLES[el.style] ?? 1, el.squash, el.lightAngle * rad + pose.spin, el.softness);
          v4(E.C, el.ball, el.ballY, el.ballShadow, el.highlight);
          v4(E.D, el.wing, el.wingWidth, el.rimLight, el.style === 'soap' ? el.shade + pose.spin / (Math.PI * 2) : el.shade);
          col(E.c1, el.color);
          col(E.c2, el.shadowColor);
          col(E.c3, el.accent);
          break;
        case 'halo':
          v4(E.B, el.squash, el.tilt * rad, el.trail, el.lead);
          // The head leads and the trail follows, so spinning moves the head away from its trail.
          v4(E.C, el.head * rad - pose.spin * (el.direction >= 0 ? 1 : -1), el.spread, el.glow, el.brightness);
          v4(E.D, el.tailLevel, el.drift, el.direction >= 0 ? 1 : -1, el.outward);
          col(E.c1, el.color);
          col(E.c2, el.glowColor);
          col(E.c3, el.tailColor);
          break;
        case 'particles':
          if (el.layout === 'globe' || el.layout === 'slab') this.globes.push({ el, X, Y, size: pose.size, spin: pose.spin, ph, loopT });
          v4(E.M, 7, 0, el.seed || 0, el.flicker || 0);
          v4(E.B, R.PARTICLE_LAYOUTS[el.layout] ?? 0, 1 / Math.max(4, el.density || 40), el.spread, el.dotSize);
          v4(E.C, pose.spin, ph * Math.round(el.twinkle || 0), Math.max(1, Math.round(el.arms || 1)), el.twist);
          v4(E.D, el.brightness, el.haze, el.squash, (el.tilt || 0) * rad);
          col(E.c1, el.color);
          col(E.c2, el.glowColor);
          col(E.c3, el.accent);
          break;
        case 'streaks':
          v4(E.M, 12, 0, el.seed || 0, loopT);
          v4(E.B, el.count, el.length, el.width, (el.angle || 0) * rad);
          v4(E.C, (el.fan || 0) * rad, (el.jitter || 0) * rad, el.bend, el.sharpness);
          v4(E.D, el.dispersion, el.haze, el.brightness, el.depth);
          v4(E.E, Math.max(0, Math.round(el.speed ?? 1)), el.travel, el.gap, el.shimmer);
          col(E.c1, el.color);
          col(E.c2, el.glowColor);
          col(E.c3, el.accent);
          break;
        case 'sparks':
          v4(E.M, 11, 0, el.seed || 0, loopT);
          v4(E.B, el.count, el.rise, Math.max(1, Math.round(el.speed || 1)), el.dotSize);
          v4(E.C, el.feather, el.glow, el.flare, el.brightness);
          v4(E.D, el.sway, el.wind, el.depth, el.haze);
          v4(E.E, el.shrink, el.fade, el.twinkle, el.flicker);
          col(E.c1, el.color);
          col(E.c2, el.glowColor);
          col(E.c3, el.accent);
          break;
        case 'beams':
          v4(E.M, 8, 0, el.seed || 0, 0);
          v4(E.B, el.angle * rad, Math.min(120, Math.max(1, el.spread)) * rad, el.count, el.sharpness);
          v4(E.C, el.fog, el.fogScale, ph * Math.round(el.speed || 0), el.glow);
          v4(E.D, el.brightness, el.falloff, el.dust, el.soften || 0);
          col(E.c1, el.color);
          col(E.c2, el.hazeColor);
          col(E.c3, el.glowColor);
          break;
        case 'blob':
          v4(E.M, 9, 0, el.seed || 0, (el.angle || 0) * rad + pose.spin);
          v4(E.B, el.blobs, el.gooey, el.wobble, el.orbit);
          v4(E.C, el.reflect, el.bands, el.horizon, ph * Math.round(el.morph || 0));
          v4(E.D, el.highlight, el.rim, el.shadow, el.depth);
          col(E.c1, el.color);
          col(E.c2, el.shadowColor);
          col(E.c3, el.rimColor);
          break;
        case 'planet':
          v4(E.M, 10, ph * Math.round(el.flow || 0), el.seed || 0, pose.spin);
          v4(E.B, R.PLANET_STYLES[el.style] ?? 0, el.scale, el.swirl, el.wobble);
          v4(E.C, (el.lightAngle || 0) * rad, el.lightSide, el.rim, el.atmosphere);
          v4(E.D, (el.tilt || 0) * rad, el.gap, el.gloss, el.reflect);
          v4(E.E, el.gapPos || 0, el.dotSize ?? 0.4, el.fan ?? 1, el.ribbons ?? 1);
          col(E.c1, el.color);
          col(E.c2, el.shadowColor);
          col(E.c3, el.rimColor);
          break;
        case 'shape3d': {
          // Turns (spin, tumble) and rocking are whole cycles per loop, so the loop is seamless.
          const rock = (el.rock || 0) * rad * Math.sin(ph * Math.max(1, Math.round(el.rockSpeed || 1)));
          v4(E.M, 13, R.SOLIDS[el.shape] ?? 0, el.seed || 0, R.MATERIALS[el.material] ?? 0);
          v4(E.B, (el.yaw || 0) * rad + pose.spin, (el.tilt || 0) * rad + rock, (el.roll || 0) * rad + Math.round(el.tumble || 0) * ph, el.perspective ?? 0.45);
          v4(E.C, el.refraction ?? 0.6, el.reflection ?? 0.6, el.frost || 0, el.absorb ?? 0.25);
          v4(E.D, (el.lightAngle ?? 135) * rad, el.specular ?? 1, el.rim ?? 0.5, el.shadow ?? 0);
          v4(E.E, el.thickness ?? 0.42, el.twist || 0, el.bumps || 0, el.iridescence || 0);
          col(E.c1, el.color);
          col(E.c2, el.rimColor);
          col(E.c3, el.accent);
          break;
        }
        case 'rings': {
          // Rings flowing outward move a whole number of gaps per loop, so the loop is seamless.
          const flow = ((loopT * Math.round(el.flow || 0)) % 1 + 1) % 1;
          v4(E.M, 14, 0, flow, 0);
          v4(E.B, Math.max(1, Math.min(24, Math.round(el.count || 1))), el.gap ?? 0.08, el.squash ?? 1, (el.rotation || 0) * rad + pose.spin);
          v4(E.C, el.width ?? 0.002, el.inner ?? 0.05, el.outer ?? 0.012, el.brightness ?? 1);
          v4(E.D, el.arc ?? 1, (el.arcAngle ?? -90) * rad, el.ramp || 0, el.ends || 0);
          v4(E.E, el.line ?? 1, el.innerGlow ?? 0.8, el.outerGlow ?? 0.4, el.warm || 0);
          v4(E.F, el.nest || 0, Math.min(0.9, Math.max(0, el.shrink || 0)), 0, 0);
          col(E.c1, el.color);
          col(E.c2, el.glowColor);
          col(E.c3, el.accent);
          break;
        }
        case 'fireworks':
          v4(E.M, 17, { peony: 0, willow: 1, ring: 2, mixed: 3 }[el.style] ?? 0, el.seed || 0, loopT);
          v4(E.B, Math.round(el.count ?? 6), el.rays ?? 90, el.life ?? 0.34, el.trail ?? 0.35);
          v4(E.C, el.fall ?? 0.5, el.width ?? 1, el.glow ?? 1, el.brightness ?? 1.2);
          v4(E.D, el.spread ?? 0.7, el.spreadY ?? 0.3, el.crackle ?? 0.4, el.rockets ?? 0.7);
          v4(E.E, el.glitter ?? 0.2, 0, 0, 0);
          col(E.c1, el.color);
          col(E.c2, el.glowColor);
          col(E.c3, el.accent);
          break;
        case 'ribbon': {
          // Every motion is whole cycles per loop; around a ring the twists, wobbles and particles
          // come in whole numbers so the ring closes on itself.
          const ring = el.mode === 'ring';
          v4(E.M, 16, ring ? 1 : 0, ph * Math.round(el.flow || 0) + (el.phase || 0) * rad, ph * Math.round(el.waveSpeed || 0));
          v4(E.B, Math.max(1, Math.min(48, Math.round(el.strands ?? 16))), el.spread ?? 0.06, ring ? Math.round(el.twist ?? 2) : el.twist ?? 1.5, el.width ?? 0.0012);
          // A ring has no wave or end fade: those slots carry its particle orbit, twinkle and frayed ends.
          if (ring) v4(E.C, Math.round(el.orbit || 0), el.twinkle || 0, el.wobble || 0, Math.round(el.wobbleCount ?? 3));
          else v4(E.C, el.wave ?? 0.08, el.waves ?? 1.5, el.wobble || 0, Math.round(el.wobbleCount ?? 3));
          v4(E.D, el.haze ?? 0.3, el.hazeSize ?? 0.04, el.dots || 0, Math.max(1, Math.round(el.dotCount ?? 220)));
          v4(E.E, el.brightness ?? 1, el.offset || 0, (el.offsetAngle ?? 45) * rad + pose.spin, (el.rotation || 0) * rad);
          v4(E.F, el.depth ?? 0.5, ring ? el.fray ?? 0.5 : el.fade ?? 0.8, el.wander ?? 0.3, el.dust || 0);
          // A ring's open arc; across the canvas the same slot carries the light-trail head.
          v4(E.G, ring ? Math.max(0.05, Math.min(1, el.arc ?? 1)) : el.head || 0, (el.gapAngle ?? 0) * rad + pose.spin, el.spiral || 0, ph);
          col(E.c1, el.color);
          col(E.c2, el.glowColor);
          col(E.c3, el.accent);
          break;
        }
        case 'pills': {
          const sweep = (el.sweep || 0) * 0.5 * Math.sin(ph * Math.round(el.sweepSpeed || 1));
          v4(E.M, 15, Math.max(1, Math.min(12, Math.round(el.count || 1))), ph * Math.round(el.swaySpeed || 1), el.corner ?? 1);
          v4(E.B, el.height ?? 0.36, el.depth ?? 0.06, el.step ?? 0.93, el.taper || 0);
          v4(E.C, (el.lightPos ?? 0.42) + sweep, Math.max(0.01, el.lightSoft ?? 0.2), el.slant || 0, el.glow ?? 0.3);
          v4(E.D, el.glowSize ?? 0.03, el.rim ?? 1, el.reflections || 0, el.body ?? 0.92);
          v4(E.E, el.pale || 0, el.sway || 0, 0, (el.rotation || 0) * rad + pose.spin);
          v4(E.F, el.core ?? 0.68, el.shade || 0, el.shelf ?? 0.18, el.fall || 0);
          col(E.c1, el.color);
          col(E.c2, el.glowColor);
          col(E.c3, el.accent);
          break;
        }
        case 'line': {
          const pts = R.splinePolyline(R.linePoints(el, loopT, fx), aspect);
          pts.forEach(([x, y], k) => E.pts.set([x, y], (lines * 64 + k) * 2));
          lines++;
          const swing = (el.peakSwing || 0) * Math.sin(ph * Math.round(el.swaySpeed || 1));
          v4(E.A, el.core ?? 1, el.rainbow || 0, Math.max(0.0005, el.size), el.opacity);
          v4(E.B, el.glow, el.rimWidth, el.haze, el.hazeSide >= 0 ? 1 : -1);
          v4(E.C, el.peak + swing, el.fadeIn, el.fadeOut, el.hazeFalloff);
          v4(E.D, el.intensity * (1 + (el.pulse || 0) * 0.5 * Math.sin(ph * Math.round(el.pulseSpeed || 1))), el.rimAmount, el.hazeAmount, el.reach);
          v4(E.E, el.fill || 0, el.fillSoft ?? 0.04, el.fillReach || 0, el.fillSide >= 0 ? 1 : -1);
          v4(E.F, ...R.lin(el.fillColor || '#000000'), 0);
          col(E.c1, el.color);
          col(E.c2, el.rimColor);
          col(E.c3, el.hazeColor);
          break;
        }
        default:
      }
    }
    E.count = n;
  }

  _setElements(p, full) {
    const E = this.el;
    this._int(p, 'u_elCount', E.count);
    if (!E.count) return;
    this._arr(p, 'u_elM', E.M, 4);
    this._arr(p, 'u_elA', E.A, 4);
    this._arr(p, 'u_elB', E.B, 4);
    if (!full) return;
    this._arr(p, 'u_elC', E.C, 4);
    this._arr(p, 'u_elD', E.D, 4);
    this._arr(p, 'u_elE', E.E, 4);
    this._arr(p, 'u_elF', E.F, 4);
    this._arr(p, 'u_elG', E.G, 4);
    this._arr(p, 'u_elC1', E.c1, 3);
    this._arr(p, 'u_elC2', E.c2, 3);
    this._arr(p, 'u_elC3', E.c3, 3);
    const gl = this.gl;
    gl.activeTexture(gl.TEXTURE2);
    gl.bindTexture(gl.TEXTURE_2D, this.lineTex);
    gl.texSubImage2D(gl.TEXTURE_2D, 0, 0, 0, 64, Renderer.MAX_LINES, gl.RG, gl.FLOAT, E.pts);
  }

  /**
   * Render one frame.
   * @param state  document state
   * @param loopT  0..1 position within the animation loop
   * @param size   { width, height } in device pixels
   */
  render(state, loopT, { width, height }) {
    const gl = this.gl;
    const canvas = this.canvas;
    if (canvas.width !== width) canvas.width = width;
    if (canvas.height !== height) canvas.height = height;

    const R = Renderer;
    const { shape: s, distort: d, effects: e, anim: a, adjust: adj } = state;
    const phase = loopT * Math.PI * 2;
    const aspect = width / height;
    const fit = R.frameFit(state, aspect);
    // Sizes given in pixels at 1080p follow the design: with Fit, at the width's scale.
    const unit = height / 1080 / fit;
    const rad = Math.PI / 180;
    const center = [(s.cx - 0.5) * aspect, s.cy - 0.5];

    let offset = s.offset || 0;
    if (a.cycle) {
      offset += s.wrap === 'clamp' ? Math.sin(phase * a.cycle) * 0.25 : a.cycle * (s.wrap === 'mirror' ? 2 : 1) * loopT;
    }

    // Objects, pictures and shapes first: the shaders are chosen by what the design uses.
    this._packElements(state, loopT, aspect);
    this._packSprites(state, aspect, R.frameFit(state, aspect));
    this._packShapes(state, loopT, aspect);
    let feat = this._features(state);

    // ---- Scene pass (smaller when the design is blurred enough that only its smaller copies are read)
    const shrink = this._sceneShrink(state, feat, height);
    const sw = Math.max(1, Math.round(width / 2 ** shrink));
    const sh = Math.max(1, Math.round(height / 2 ** shrink));
    this._ensureTarget(sw, sh);
    const sp = this._variant('scene', feat.scene);
    this.curScene = sp;
    gl.bindFramebuffer(gl.FRAMEBUFFER, this.target.fbo);
    gl.viewport(0, 0, sw, sh);
    gl.useProgram(sp.prog);
    gl.bindVertexArray(this.vao);
    gl.activeTexture(gl.TEXTURE0);
    gl.bindTexture(gl.TEXTURE_2D, this.gradTex);
    gl.activeTexture(gl.TEXTURE1);
    gl.bindTexture(gl.TEXTURE_2D, this.curveTex);
    gl.activeTexture(gl.TEXTURE2);
    gl.bindTexture(gl.TEXTURE_2D, this.lineTex);
    this._int(sp, 'u_grad', 0);
    this._int(sp, 'u_curves', 1);
    this._int(sp, 'u_lineTex', 2);
    this._set(sp, 'u_res', sw, sh);
    this._set(sp, 'u_aspect', aspect);
    this._set(sp, 'u_fit', fit);
    this._int(sp, 'u_mode', R.MODES[s.mode] ?? 0);
    this._set(sp, 'u_center', center[0], center[1]);
    {
      let fx = s.mode === 'radial' ? s.focalX || 0 : 0;
      let fy = s.mode === 'radial' ? s.focalY || 0 : 0;
      const fl = Math.hypot(fx, fy);
      if (fl > 0.95) { fx *= 0.95 / fl; fy *= 0.95 / fl; }
      this._set(sp, 'u_focal', fx, fy);
    }
    this._set(sp, 'u_angle', s.angle * rad + (a.rotate || 0) * phase + (a.sway || 0) * rad * Math.sin(phase * Math.round(a.swaySpeed || 1)));
    this._set(sp, 'u_zoom', Math.max(0.02, s.zoom));
    this._set(sp, 'u_twist', s.twist);
    this._int(sp, 'u_combine', R.COMBINE[s.combine] ?? 0);
    this._set(sp, 'u_balance', s.balance);
    this._int(sp, 'u_wrap', R.WRAPS[s.wrap] ?? 2);
    this._set(sp, 'u_repeat', s.repeat);
    this._set(sp, 'u_offset', offset);
    this._set(sp, 'u_bands', s.bands >= 2 ? Math.round(s.bands) : 0);
    this._set(sp, 'u_feather', s.feather);
    this._set(sp, 'u_noiseScale', s.noiseScale);
    this._int(sp, 'u_noiseDetail', s.noiseDetail);

    const pts = R.meshPoints(state, loopT);
    this.meshPos.fill(0);
    this.meshT.fill(0);
    // Pools keep their layout on canvases wider than their object frame (centred in it).
    const poolFx = s.mode === 'pools' ? R.objectScale(state, aspect) : 1;
    pts.forEach((pt, i) => {
      this.meshPos[i * 2] = (pt.x - 0.5) * aspect * poolFx;
      this.meshPos[i * 2 + 1] = pt.y - 0.5;
      this.meshT[i] = pt.t;
    });
    this._int(sp, 'u_meshCount', pts.length);
    this._arr(sp, 'u_meshPos', this.meshPos, 2);
    this._arr(sp, 'u_meshT', this.meshT, 1);
    this._set(sp, 'u_meshPow', s.meshSoftness);
    this._setStyle(sp, state, loopT, aspect);

    const seed = d.seed || 0;
    this._set(sp, 'u_seed', ((seed * 12.9898) % 97) + 0.5, ((seed * 78.233) % 89) + 0.5);
    this._set(sp, 'u_warp', d.warp * 0.8, d.warpScale, Math.max(1, Math.min(8, d.warpDetail)), d.liquid * 0.8);
    this._set(sp, 'u_warpStretch', d.warpStretch || 0, (d.warpStretchAngle ?? 90) * rad);
    this._set(sp, 'u_burst', d.burst || 0, d.burstSpikes ?? 12, d.burstSharp ?? 0.5);
    this._set(sp, 'u_flow', d.flow);
    // Whole noise-flow cycles per loop, so the last frame leads back into the first.
    this._set(sp, 'u_evolve', Math.max(0, Math.round(a.evolve || 0)) * phase);
    const drift = (a.drift || 0) * 1.5;
    this._set(sp, 'u_drift', Math.cos(phase) * drift, Math.sin(phase) * drift);
    this._set(sp, 'u_swirl', d.swirl * Math.PI * 2, d.swirlRadius);
    this._set(sp, 'u_waves', d.waves * 0.15, d.wavesFreq, d.wavesAngle * rad, (a.wavesSpeed || 0) * phase);
    this._set(sp, 'u_ripple', d.ripple * 0.08, d.rippleFreq, (a.rippleSpeed || 0) * phase);
    this._set(sp, 'u_kaleido', d.kaleido >= 2 ? Math.round(d.kaleido) : 0, d.kaleidoAngle * rad);
    this._set(sp, 'u_pixelate', d.pixelate > 0 ? d.pixelate / 1080 : 0);

    const scrollX = (a.curveScrollX || 0) * loopT * 2;
    const scrollY = (a.curveScrollY || 0) * loopT * 2;
    const wrapX = s.xRepeat !== 1 || s.xShift !== 0 || !!a.curveScrollX;
    const wrapY = s.yRepeat !== 1 || s.yShift !== 0 || !!a.curveScrollY;
    this._set(sp, 'u_curveFx', s.xAmount ?? 1, s.xRepeat ?? 1, (s.xShift || 0) * 2 + scrollX, s.yAmount ?? 1);
    this._set(sp, 'u_curveFx2', s.yRepeat ?? 1, (s.yShift || 0) * 2 + scrollY, a.curveWave || 0, a.curveWaveFreq || 2);
    this._set(sp, 'u_curveFx3', wrapX ? 1 : 0, wrapY ? 1 : 0, Math.round(a.curveWaveSpeed || 0) * phase);
    const cm = this.curveMean || [0.5, 0.5];
    const bendOn = s.mode !== 'curves';
    this._set(sp, 'u_curveBend', bendOn ? Math.max(0, s.bendX || 0) : 0, bendOn ? Math.max(0, s.bendY || 0) : 0, cm[0], cm[1]);
    const mode = R.MIRRORS[d.mirror] ?? 0;
    const mline = mode >= 3 && mode <= 4 ? (d.mirrorPos - 0.5) * aspect : d.mirrorPos - 0.5;
    this._set(sp, 'u_mirror', mode, mline, d.mirrorStretch || 1);
    this._set(sp, 'u_mirrorAngle', ((d.mirrorAngle || 0) * Math.PI) / 180);

    this._setElements(sp, true);
    this._setGlass(sp, state, loopT, center, aspect, sh);
    this._setSprites(sp);
    this._setShapes(sp);
    gl.drawArrays(gl.TRIANGLES, 0, 3);
    if (this.globes.length) this._drawGlobes(aspect, sh / 1080 / fit, fit);

    gl.activeTexture(gl.TEXTURE0);
    gl.bindTexture(gl.TEXTURE_2D, this.target.tex);
    gl.generateMipmap(gl.TEXTURE_2D);

    // ---- The texture, drawn into its own picture when it changes (read by the post pass)
    if (feat.post.includes('TEXMAP') && !this._texField(this._texParams(state, loopT, phase), width, height, unit)) {
      feat = { ...feat, post: feat.post.filter((f) => f !== 'TEXMAP') };
    }

    // ---- Post pass
    const pp = this._variant('post', feat.post);
    gl.bindFramebuffer(gl.FRAMEBUFFER, null);
    gl.viewport(0, 0, width, height);
    gl.useProgram(pp.prog);
    gl.activeTexture(gl.TEXTURE0);
    gl.bindTexture(gl.TEXTURE_2D, this.target.tex);
    this._int(pp, 'u_scene', 0);
    this._set(pp, 'u_res', width, height);
    this._set(pp, 'u_aspect', aspect);
    this._set(pp, 'u_fit', fit);
    this._set(pp, 'u_unit', unit);
    this._set(pp, 'u_phase', phase);
    // Grain and stipple specks are scattered anew grainFps times a second (0 keeps them still).
    const grainFps = e.grainFps ?? 24;
    this._set(pp, 'u_frame', e.grainAnimated && grainFps > 0 ? Math.floor(loopT * (a.duration || 10) * grainFps) : 0);
    this._set(pp, 'u_lodMax', this.target.levels - 1);
    this._set(pp, 'u_sceneLod', shrink);
    this._set(pp, 'u_centerUv', 0.5 + (s.cx - 0.5) / fit, 0.5 + (s.cy - 0.5) / fit);
    this._set(pp, 'u_chroma', e.chroma * 0.02);
    this._set(pp, 'u_soft', e.soft);
    this._set(pp, 'u_glow', e.glow, e.glowThreshold, e.glowRadius);
    this._set(pp, 'u_adj', adj.exposure, adj.contrast, adj.brightness, adj.saturation);
    this._set(pp, 'u_adj2', adj.hue * rad + (a.hueCycle || 0) * phase, adj.temperature);
    this._set(pp, 'u_grain', e.grain, e.grainSize, e.grainMono ? 1 : 0, 0);
    this._int(pp, 'u_grainBlend', R.BLENDS[e.grainBlend] ?? 3);
    if (feat.post.includes('TEXTURE')) {
      const X = this._texParams(state, loopT, phase);
      this._set(pp, 'u_tex', X.type, X.amount, X.scale, X.seed);
      this._set(pp, 'u_tex2', X.marks, X.tint, X.light, X.frame);
      this._set(pp, 'u_tex3', X.ox, X.oy);
      this._set(pp, 'u_texColor', ...R.lin(X.color));
      if (feat.post.includes('TEXMAP')) {
        gl.activeTexture(gl.TEXTURE7);
        gl.bindTexture(gl.TEXTURE_2D, this.texMap.tex);
        this._int(pp, 'u_texMap', 7);
        gl.activeTexture(gl.TEXTURE0);
      }
    }
    this._setGlass(pp, state, loopT, center, aspect, height);
    this._setSprites(pp);
    this._setElements(pp, false);
    this._set(pp, 'u_elDisp', this.el.disp);
    this._set(pp, 'u_blur', (d.blur || 0) * 0.1 * height, d.blurFocus || 0);
    const ma = (d.motionAngle ?? 30) * (Math.PI / 180);
    this._set(pp, 'u_motion', (d.motionBlur || 0) * 0.12 * height, Math.cos(ma), -Math.sin(ma));
    this._set(pp, 'u_motion2', { zoom: 1, spin: 2 }[d.motionMode] || 0, d.motionX ?? 0.5, d.motionY ?? 0.5);
    const sa = R.oklabAB(adj.shadowTint || '#000000');
    const ha = R.oklabAB(adj.highlightTint || '#000000');
    const norm = (v) => { const m = Math.hypot(v[0], v[1]) || 1; return [(v[0] / m) * 0.09, (v[1] / m) * 0.09]; };
    this._set(pp, 'u_split', ...norm(sa), ...norm(ha));
    this._set(pp, 'u_split2', adj.split || 0, adj.splitBalance || 0);

    const gt = state.glitter;
    this._set(pp, 'u_glitter', gt.amount, gt.spacing, gt.size, gt.rays);
    this._set(pp, 'u_glitter2', gt.tint, gt.twinkle, gt.brightness, gt.flicker);
    this._set(pp, 'u_glitter3', gt.variation, gt.angle * rad, 0, 0);
    this._int(pp, 'u_glitterShape', R.GLITTER_SHAPES[gt.shape] ?? 0);
    this._set(pp, 'u_glitterColor', ...R.hex(gt.color));

    const P = this.pat;
    const layers = (state.patterns || []).filter((l) => l.on && l.type !== 'none' && R.PATTERNS[l.type]).slice(0, 4);
    layers.forEach((l, i) => {
      const pulse = l.pulse ? 1 - l.pulse * (0.5 - 0.5 * Math.cos(phase * (l.pulseSpeed || 1))) : 1;
      P.type[i] = R.PATTERNS[l.type];
      P.blend[i] = R.BLENDS[l.blend] ?? 3;
      P.A.set([l.scale, l.aspect, l.weight, l.opacity * pulse], i * 4);
      P.B.set([l.rotation * rad + (l.spin || 0) * phase, l.offsetX, l.offsetY, l.fade], i * 4);
      if (l.type === 'marks') P.C.set([R.GRID_MARKS[l.markShape] ?? 0, l.markSize ?? 0.05, 0, l.glow], i * 4);
      else P.C.set([l.subdiv >= 2 ? Math.round(l.subdiv) : 0, l.minor, l.dash, l.glow], i * 4);
      P.D.set([l.horizon, (l.scrollX || 0) * loopT, (l.scrollY || 0) * loopT, 0], i * 4);
      P.E.set([l.warp || 0, l.warpScale || 1, Math.round(l.warpSpeed || 0) * phase, 0], i * 4);
      P.color.set(R.hex(l.color), i * 3);
    });
    this._int(pp, 'u_patCount', layers.length);
    this._arr(pp, 'u_patType', P.type, 0);
    this._arr(pp, 'u_patBlend', P.blend, 0);
    this._arr(pp, 'u_patA', P.A, 4);
    this._arr(pp, 'u_patB', P.B, 4);
    this._arr(pp, 'u_patC', P.C, 4);
    this._arr(pp, 'u_patD', P.D, 4);
    this._arr(pp, 'u_patE', P.E, 4);
    this._arr(pp, 'u_patColor', P.color, 3);

    const dt = state.dots;
    this._int(pp, 'u_dotsOn', dt.on ? 1 : 0);
    if (dt.on) {
      this._int(pp, 'u_dotsLayout', R.DOT_LAYOUTS[dt.layout] ?? 0);
      this._int(pp, 'u_dotsShape', R.DOT_SHAPES[dt.shape] ?? 0);
      this._int(pp, 'u_dotsColorMode', dt.colorMode === 'image' ? 1 : 0);
      this._int(pp, 'u_dotsBlend', R.BLENDS[dt.blend] ?? 2);
      this._set(pp, 'u_dotsA', dt.spacing, dt.aspect, dt.size, dt.sizeVar);
      this._set(pp, 'u_dotsB', dt.jitter, dt.rotation * rad, dt.offsetX, dt.offsetY);
      this._set(pp, 'u_dotsC', dt.opacity, dt.softness, dt.halftone, dt.fade);
      this._set(pp, 'u_dotsD', dt.flicker, dt.flickerSpeed, dt.wave, (dt.waveSpeed || 0) * phase);
      this._set(pp, 'u_dotsE', dt.density, dt.matte, dt.waveFreq, dt.invert ? 1 : 0);
      this._set(pp, 'u_dotsScroll', (dt.scrollX || 0) * loopT, (dt.scrollY || 0) * loopT * (dt.layout === 'hex' ? 2 : 1));
      this._set(pp, 'u_dotsColor', ...R.hex(dt.color));
      this._set(pp, 'u_dotsPaper', ...R.hex(dt.paperColor || '#f6f1e7'), dt.paper ? 1 : 0);
      this._set(pp, 'u_dotsW', dt.warp || 0, dt.warpScale || 1, Math.round(dt.warpSpeed || 0) * phase, 0);
      this._set(pp, 'u_dotsF', dt.edge === 'below' ? 1 : dt.edge === 'above' ? 2 : 0, dt.edgeLevel ?? 0.5, dt.edgeHeight ?? 0.08, dt.edgeDetail ?? 3);
      this._set(pp, 'u_dotsG', Math.round(dt.edgeSpeed || 0) * phase, dt.edgeSoft ?? 0.2);
    }

    const shItems = R.shadowItems(state);
    // Set shadows or not: the shaders with every feature have these whatever the design uses, and
    // keep the last design's values. A texture array left on unit 0 (the scene's) stops the draw.
    this._int(pp, 'u_shStamps', 6);
    this._int(pp, 'u_shCount', shItems.length);
    if (shItems.length) {
      const H = this.sh;
      const S = state.shadows;
      const k = Math.min(1, Math.max(0, S.strength ?? 0.6));
      shItems.forEach((it, i) => {
        H.type[i] = R.SHADOWS[it.type];
        H.A.set([it.x ?? 0.5, it.y ?? 0.5, it.size ?? 0.8, (it.rotation || 0) * rad], i * 4);
        // Sway loops with the design: a whole number of gusts per loop.
        // Darkness: the layer's strength, times each one's opacity (up to 1.5, for something
        // close to the wall that is darker than the rest).
        H.B.set([it.blur ?? 0.02, Math.min(1.5, it.opacity ?? 1) * k, (it.sway || 0) * 0.14, Math.round(it.speed ?? 1) * phase + (it.seed || 0) * 2.1], i * 4);
        H.C.set([it.seed || 0, it.count ?? 3, it.spread ?? 0.5, it.skew || 0], i * 4);
        H.D.set([R.SHADOW_SHAPES[it.shape] ?? 0, it.leaf ?? 1, 0, 0], i * 4);
        if (it.type === 'stamp') {
          const si = Math.max(0, R.STAMPS.findIndex((st) => st.id === it.stamp));
          H.D.set([si, R.STAMPS[si].pivot, 0, 0], i * 4);
        } else if (it.type === 'picture') {
          // Your picture, once it is in a layer (until then it casts nothing).
          const layer = this.shPics ? this.shPics.indexOf(it.asset) : -1;
          H.D.set([R.STAMPS.length + Math.max(0, layer), 0, 0, 0], i * 4);
          if (layer < 0) H.B[i * 4 + 1] = 0;
        }
      });
      if (shItems.some((it) => it.type === 'stamp' || it.type === 'picture')) {
        gl.activeTexture(gl.TEXTURE6);
        gl.bindTexture(gl.TEXTURE_2D_ARRAY, this._stampTex());
        gl.activeTexture(gl.TEXTURE0);
      }
      this._arr(pp, 'u_shType', H.type, 0);
      this._arr(pp, 'u_shA', H.A, 4);
      this._arr(pp, 'u_shB', H.B, 4);
      this._arr(pp, 'u_shC', H.C, 4);
      this._arr(pp, 'u_shD', H.D, 4);
      this._set(pp, 'u_shColor', ...R.hex(S.color || '#1e222b'));
      this._set(pp, 'u_shLight', ...R.hex(S.light || '#ffffff'), S.glow || 0);
    }

    this._set(pp, 'u_vignette', e.vignette, e.vignetteSoft, e.vignetteShape === 'frame' ? 1 : 0, e.vignetteRound ?? 0.35);
    this._set(pp, 'u_dither', e.dither >= 2 ? Math.round(e.dither) : 0, e.ditherScale);
    this._set(pp, 'u_stipple', e.stipple || 0, e.stippleSize || 1, e.stippleContrast || 0);
    if (feat.post.includes('CRT')) this._setCrt(pp, e, unit);
    gl.drawArrays(gl.TRIANGLES, 0, 3);
    if (this.usedAll && !Renderer.allChecked && !Renderer.allBroken) this._checkAll(state, loopT, { width, height });
  }

  /**
   * CRT uniforms. The mask's pitch is in 1080p pixels like grain, but never under 4.5 screen pixels:
   * finer than that, red, green and blue can't be told apart and a small preview would shimmer.
   */
  _setCrt(pp, e, unit) {
    const R = Renderer;
    const type = R.CRT_MASKS[e.crtMask] ?? 0;
    const P = Math.max(4.5, (e.crtSize || 6) * unit);
    this._set(pp, 'u_crt', e.crt, P, e.crtScan ?? 0.35, e.crtGlow ?? 0.5);
    this._set(pp, 'u_crt2', e.crtFringe || 0, e.crtCurve || 0, e.crtMoire || 0, e.crtRoll || 0);
    this._set(pp, 'u_crt3', Math.max(2, P * (type === 0 ? 1 : 1.25)), R.CRT_GAIN[type]);
    this._int(pp, 'u_crtMask', type);
  }

  /** Globe particles: points added over the scene (before glow and grain). */
  _drawGlobes(aspect, unit, fit = 1) {
    const gl = this.gl;
    this.globeProg ||= this._program(Renderer.GLOBE_VERT, Renderer.GLOBE_FRAG);
    const gp = this.globeProg;
    const rad = Math.PI / 180;
    gl.useProgram(gp.prog);
    gl.enable(gl.BLEND);
    gl.blendEquation(gl.FUNC_ADD);
    // Add light; keep the scene's alpha (it carries the field for contour lines).
    gl.blendFuncSeparate(gl.ONE, gl.ONE, gl.ZERO, gl.ONE);
    this._set(gp, 'u_aspect', aspect);
    this._set(gp, 'u_fit', fit);
    for (const { el, X, Y, size, spin, ph, loopT } of this.globes) {
      const slab = el.layout === 'slab';
      const rows = Math.max(4, Math.min(160, Math.round(el.density || 60)));
      this._set(gp, 'u_A', X, Y, Math.max(0.0005, size), el.opacity ?? 1);
      this._set(gp, 'u_B', rows, Math.min(1, Math.max(0, el.spread ?? 0.8)), Math.max(0.05, el.dotSize ?? 0.5) * 6 * unit, el.thickness ?? 0.05);
      this._set(gp, 'u_C', spin + (slab ? (el.yaw || 0) * rad : 0), ph * Math.round(el.twinkle || 0), (el.lean || 0) * rad, (el.tilt || 0) * rad);
      this._set(gp, 'u_D', el.brightness ?? 1, el.backFade ?? 0.45, Math.max(0.2, el.squash ?? 1), Math.round(el.seed || 0) + 1);
      this._set(gp, 'u_E', el.flicker || 0, Math.max(2, Math.min(this.pointMax / 2 - 1, 40 * unit)), el.rim ?? 0, slab ? 0 : el.edgeTint || 0);
      const passes = Math.max(0, Math.round(el.speed ?? 1));
      this._set(gp, 'u_F', slab ? 1 : 0, el.boxW ?? 0.8, el.boxH ?? 1, el.boxD ?? 0.35);
      this._set(gp, 'u_G', ph * passes, loopT * passes, slab ? el.fold ?? 0 : el.wave || 0, slab ? el.stream ?? 0.8 : el.waveSize ?? 2.5);
      this._set(gp, 'u_c1', ...Renderer.lin(el.color || '#ffffff'));
      this._set(gp, 'u_c2', ...Renderer.lin(el.glowColor || el.color || '#ffffff'));
      this._set(gp, 'u_c3', ...Renderer.lin(el.accent || el.color || '#ffffff'));
      gl.drawArrays(gl.POINTS, 0, rows * rows * 2);
    }
    gl.disable(gl.BLEND);
    gl.useProgram(this.curScene.prog);
  }

  dispose() {
    const gl = this.gl;
    if (this.target) {
      gl.deleteTexture(this.target.tex);
      gl.deleteFramebuffer(this.target.fbo);
    }
    gl.deleteTexture(this.gradTex);
    gl.deleteTexture(this.curveTex);
    gl.deleteTexture(this.lineTex);
    gl.deleteTexture(this.shapeTex);
    gl.deleteTexture(this.gardenTex);
    for (const map of Object.values(this.variants)) for (const v of map.values()) gl.deleteProgram(v.prog);
    if (this.globeProg) gl.deleteProgram(this.globeProg.prog);
    gl.getExtension('WEBGL_lose_context')?.loseContext();
  }
}
