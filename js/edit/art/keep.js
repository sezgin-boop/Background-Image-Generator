// Stylize: "Original colors". Most styles draw the picture again in their own ink and paper, or on
// black, so a red flower comes out grey or almost black. With this on, the style gives the picture
// its marks and the picture keeps its colors: each style is drawn in the picture's own colors where
// it can be, then a last pass (KEEP) lays what the style drew over the picture so that, a few marks
// wide, every part has exactly the color and light it had in the photo.

/** Styles that are a change of color: with the photo's colors there would be nothing left of them. */
const COLOR_STYLES = new Set(['duotone', 'tritone', 'gradmap', 'thermal', 'nightvision', 'solarize', 'infrared', 'cyanotype', 'oldprint', 'popart', 'oilfilm', 'heattint',
  'crossprocess', 'bleach', 'twostrip', 'palettize', 'negative', 'lightcode', 'ditherwave', 'aura', 'hologram', 'anaglyph', 'riso', 'xray', 'chrome']);
/** Styles that move the picture about (glass, mirrors, blur, a bad signal): they already show its own colors. */
const MOVES_PICTURE = new Set(['warp', 'glitch', 'blur']);

/** True when a style is one the switch is for: it repaints the picture, and isn't about color itself. */
export const keepsColors = (style) => !!style && !COLOR_STYLES.has(style.id) && !MOVES_PICTURE.has(style.prog);
/** True when a style can be drawn in the photo's colors at all (glass and blur have no colors of their own to give up). */
export const canKeep = (style) => !!style && !MOVES_PICTURE.has(style.prog);

const light = (hex) => {
  const n = parseInt(hex.slice(1), 16);
  return (0.2126 * (n >> 16) + 0.7152 * ((n >> 8) & 255) + 0.0722 * (n & 255)) / 255;
};

/**
 * How a style is drawn when the picture keeps its colors: its settings (`art`), and the last pass.
 * `mode` 0 gives every part its color and light back: `reach` is how wide those parts are and `soft`
 * how soft the photo is under the marks, in output pixels (-1: as wide as `reach`, for tiles that are
 * one flat color each); `least` is how much of a mark is kept in white and black parts, where there is
 * no room for it. `mode` 2 does the same with the style's light and dark alone, for letters, dots and
 * lines: every mark is a lighter or darker shade of the photo's own color. `mode` 1 is for drawings:
 * the photo as it is, darker where the pen drew (`level` 1, white paper), lighter where the chalk did
 * (0, a dark board), or both (0.5, a relief). `mode` 3 is for comics: their flat colors as they are,
 * their black outlines let through where they would cover nearly everything.
 */
export function keepPlan(art, style, { size, px, w, h }) {
  const set = {};
  const plan = { mode: 0, level: 0, reach: Math.max(size * 1.3, 9 * px), soft: size * 0.35, least: 0.2, pass: !MOVES_PICTURE.has(style.prog) };
  const own = style.ui.includes('colors');
  const dark = style.id !== 'neon' && light(art.ink) <= light(art.paper);
  // Letters, dots and lines in one ink: black on white or white on black, whatever the ink was.
  const inks = { colorMode: 'mono', ink: dark ? '#000000' : '#ffffff', paper: dark ? '#ffffff' : '#000000' };
  const marks = ['glyph', 'shape', 'line'].includes(style.prog) && style.id !== 'pointillism' && style.id !== 'cmyk';
  if (marks || (style.prog === 'dither' && art.colorMode === 'mono')) {
    plan.mode = 2;
    plan.soft = size * 0.14;
    if (art.colorMode === 'mono') Object.assign(set, inks);
    else set.colorMode = 'source';
  } else if (own && art.colorMode === 'palette') {
    // As few colors as a palette has, but the picture's.
    if (art.palette !== 'auto') Object.assign(set, { palette: 'auto', autoN: 16 });
  } else if (own) set.colorMode = 'source';
  if (plan.pass) set.sat = 1;
  if (style.prog === 'cell' || (style.prog === 'dither' && !plan.mode)) plan.soft = -1;
  if (style.id === 'comic' || style.id === 'cartoon') {
    // Flat areas of the picture's own colors, not brightened first, and lighter outlines.
    Object.assign(set, { bright: 0, contrast: 0, p1: art.p1 * 0.5 });
    Object.assign(plan, { mode: 3, reach: size });
  } else if (style.fam === 'sketch') {
    if (style.id !== 'emboss') Object.assign(set, inks);
    // (A photocopy is black nearly all over: its toner is laid on evenly, like the marks above.)
    if (style.id === 'photocopy' || style.id === 'charcoal') Object.assign(plan, { mode: 2, reach: Math.min(w, h) * 0.05, soft: 0 });
    else Object.assign(plan, { mode: 1, level: style.id === 'emboss' ? 0.5 : dark ? 1 : 0 });
  } else if (style.id === 'posterize') {
    // Its steps of light alone: stepping each color by itself is what turns skin pink and green.
    Object.assign(plan, { mode: 2, reach: Math.min(w, h) * 0.05, soft: size * 0.5 });
  } else if (style.fam === 'paint' || style.fam === 'color') {
    plan.reach = Math.min(w, h) * 0.06;
    plan.soft = -1; // (its own strokes and flat areas, over nothing of the photo's fine detail)
  }
  return { ...plan, art: { ...art, ...set } };
}

/** The last pass: what the style drew (u_m, mipmapped) laid over the picture it was drawn from. */
export const KEEP = `
uniform sampler2D u_m;
uniform vec4 u_keep;   // mode, reach (or the drawing's level), softness of the picture, least contrast
uniform float u_keepK; // how much (0 the style's own colors, 1 the photo's)
vec3 mark(vec2 uv, float lod) { return textureLod(u_m, uv, lod).rgb; }
void main() {
  vec2 P = P0();
  vec2 uv = gl_FragCoord.xy / u_res;
  vec4 s = texture(u_m, uv);
  vec3 c;
  if (u_keep.x > 2.5) {
    vec3 p = rawLod(P, lodOf(u_keep.y * 0.4));
    float R = 0.04 * min(u_res.x, u_res.y);
    float lod = lodOf(R);
    float line = 1.0 - smoothstep(0.2, 0.55, luma(s.rgb) / max(luma(p), 0.05));
    float cover = 1.0 - luma(mark(uv, lod)) / max(luma(rawLod(P, lod)), 0.05);
    c = mix(s.rgb, p, line * smoothstep(0.08, 0.4, cover) * 0.85);
  } else if (u_keep.x > 0.5 && u_keep.x < 1.5) {
    // A drawing over the photo: a pen makes it darker, chalk makes it lighter, in the photo's own color.
    vec3 p = raw(P);
    float L0 = u_keep.y;
    float d = luma(s.rgb) - L0;
    // Where the drawing covers a part nearly all over (filled darks, thick lines on fine detail) it is
    // laid on thinner, so the photo isn't lost under it.
    float R = 0.035 * min(u_res.x, u_res.y);
    float lod = lodOf(R);
    vec3 a = mark(uv, lod) * 0.4 + 0.15 * (mark(uv + vec2(R, 0.0) / u_res, lod) + mark(uv - vec2(R, 0.0) / u_res, lod) + mark(uv + vec2(0.0, R) / u_res, lod) + mark(uv - vec2(0.0, R) / u_res, lod));
    float much = 1.0 - 0.72 * smoothstep(0.12, 0.75, abs(luma(a) - L0) / max(L0, 1.0 - L0));
    // Light lines: the photo's own color at its brightest, a little towards white.
    float top = max(max(p.r, max(p.g, p.b)), 0.06);
    vec3 pale = mix(p / top, vec3(1.0), 0.3);
    c = d < 0.0 ? p * (1.0 + 0.86 * much * d / max(L0, 0.01)) : mix(p * (L0 < 0.1 ? 0.9 : 1.0), pale, 0.85 * much * d / max(1.0 - L0, 0.01));
  } else {
    // The style and the photo read a few marks wide: what the style did to the color and light here.
    float R = u_keep.y;
    float lod = lodOf(R * 0.5);
    vec3 a = mark(uv, lod) * 0.25;
    vec3 b = rawLod(P, lod) * 0.25;
    float ws = 0.25;
    for (int i = 0; i < 12; i++) {
      float f = float(i);
      float an = f * 2.39996 + 0.4;
      float r = sqrt((f + 0.8) / 12.0);
      float w = exp(-r * r * 1.6) * 0.125;
      vec2 at = clamp(uv + vec2(cos(an), sin(an)) * r * R / u_res, vec2(0.002), vec2(0.998));
      a += mark(at, lod) * w;
      b += rawLod(vec2(at.x, 1.0 - at.y) * u_res, lod) * w;
      ws += w;
    }
    a /= ws;
    vec3 p = u_keep.z < 0.0 ? b / ws : u_keep.z > 0.5 ? rawLod(P, lodOf(u_keep.z)) : raw(P);
    if (u_keep.x > 1.5) {
      // Shades of the photo's color: darker between the marks and lighter on them (or the other way
      // round), by as much as there is room for, so the two together are as light as the photo.
      float la = luma(a);
      float top = max(max(p.r, max(p.g, p.b)), 0.03);
      // (A strong red or blue is as bright as it gets: its marks may go a little further towards white.)
      float strong = smoothstep(0.7, 0.97, 1.0 - min(p.r, min(p.g, p.b)) / top);
      float k = min(1.5, min(((1.17 + 0.2 * strong) / top - 1.0) / max(1.0 - la, 0.02), 0.62 / max(la, 0.02)));
      float f = 1.0 + k * (luma(s.rgb) - la);
      float over = max(top * f - 1.0, 0.0);
      c = mix(p * min(f, 1.0 / top), vec3(1.0), clamp(over * 1.7, 0.0, 0.5));
    } else {
      // The style's own colors, only as strong as there is room for between black and white, color
      // by color: so nothing clips and this part of the picture keeps its color.
      vec3 k = min(vec3(1.0), min((1.0 - p) / max(1.0 - a, vec3(0.02)), p / max(a, vec3(0.02))));
      k = mix(k, vec3(1.0), u_keep.w);
      c = clamp(p + k * (s.rgb - a), 0.0, 1.0);
    }
  }
  o = vec4(mix(s.rgb, c, u_keepK), max(s.a, u_keepK));
}`;
