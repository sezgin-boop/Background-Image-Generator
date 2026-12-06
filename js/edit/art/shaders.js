// Stylize: the shaders. Every style reads the finished frame (u_src, with mipmaps, its first row
// at the top) and draws the picture again in its own way. Pixels are counted from the top-left
// (P, y down), like the cells of a page of text. One program per family; u_kind picks the style
// inside a family.

export const VS = `#version 300 es
void main() {
  vec2 p = vec2(float((gl_VertexID << 1) & 2), float(gl_VertexID & 2));
  gl_Position = vec4(p * 2.0 - 1.0, 0.0, 1.0);
}`;

/** What every style program starts with. */
export const COMMON = `#version 300 es
precision highp float;
precision highp int;
out vec4 o;
uniform sampler2D u_src;   // the finished frame, mipmapped, row 0 at the top
uniform vec2 u_res;        // the output's size in pixels
uniform float u_px;        // output pixels per unit (the short side / 1080)
uniform float u_size;      // the style's element size, in output pixels
uniform vec4 u_p;          // the style's own settings, 1 to 4
uniform vec4 u_r;          // and 5 to 8
uniform vec4 u_q;          // detail, amount, angle (radians), seed
uniform vec4 u_tone;       // brightness, contrast, invert, saturation (before the style reads the picture)
uniform vec2 u_lv;         // the picture's darkest and lightest tones, stretched to black and white first (0, 1: as it is)
uniform vec3 u_ink;
uniform vec3 u_ink2;
uniform vec3 u_paper;
uniform int u_cmode;       // colors: 0 the picture's own, 1 one ink, 2 a palette, 3 a gradient map
uniform sampler2D u_pal;   // the palette, 64 x 1
uniform int u_palN;
uniform sampler2D u_map;   // the gradient map, 256 x 1
uniform vec4 u_time;       // seconds, animation, speed, amount
uniform float u_loop;      // the loop's length in seconds: every motion then closes on itself (0: time just runs on)
uniform vec4 u_mark;       // marks over what is behind: blend (0 normal, 1 screen, 2 lighter, 3 color dodge, 4 overlay), opacity, coverage, backdrop softness
uniform float u_lift;      // marks in the picture's own colors made brighter (0..1)
uniform vec2 u_bg;         // what lies behind: 0 paper, 1 the picture dimmed, 2 the picture blurred, 3 nothing; amount
uniform int u_kind;
#define PI 3.14159265359
#define TAU 6.28318530718
float luma(vec3 c) { return dot(c, vec3(0.2126, 0.7152, 0.0722)); }
float hash(vec2 p) {
  vec3 p3 = fract(vec3(p.xyx) * 0.1031);
  p3 += dot(p3, p3.yzx + 33.33);
  return fract((p3.x + p3.y) * p3.z);
}
vec2 hash2(vec2 p) { return vec2(hash(p), hash(p + 71.7)); }
float hash1(float n) { return fract(sin(n * 127.1) * 43758.5453); }
float vnoise(vec2 p) {
  vec2 i = floor(p), f = fract(p);
  f = f * f * (3.0 - 2.0 * f);
  return mix(mix(hash(i), hash(i + vec2(1.0, 0.0)), f.x), mix(hash(i + vec2(0.0, 1.0)), hash(i + vec2(1.0, 1.0)), f.x), f.y);
}
float fbm(vec2 p) {
  float s = 0.0, a = 0.5;
  for (int i = 0; i < 4; i++) { s += a * vnoise(p); p = p * 2.03 + 17.0; a *= 0.5; }
  return s;
}
mat2 rot(float a) { float c = cos(a), s = sin(a); return mat2(c, s, -s, c); }
// Motion that loops. In a loop every motion makes a whole number of turns, so the last frame
// leads into the first: a rate (turns a second) is rounded to turns per loop, at least one.
// Outside a loop (u_loop 0) these are just time * rate.
float lrate(float r) {
  if (u_loop <= 0.0 || r == 0.0) return r;
  return sign(r) * max(floor(abs(r) * u_loop + 0.5), 1.0) / u_loop;
}
float lturns(float r) { return u_time.x * lrate(r); }             // turns so far: for fract()
float lang(float w) { return TAU * u_time.x * lrate(w / TAU); }    // radians so far (w: radians a second): for sin()
// A counter that ticks r times a second and starts again with the loop: for hash(…tick).
float lticks(float r) {
  if (u_loop <= 0.0) return floor(u_time.x * r);
  float n = max(floor(abs(r) * u_loop + 0.5), 1.0);
  return mod(floor(u_time.x * n / u_loop), n);
}
// vnoise(vec2(x, time * r)) with its time axis closed into a ring.
float lnoise(float x, float r) {
  if (u_loop <= 0.0) return vnoise(vec2(x, u_time.x * r));
  float n = max(floor(abs(r) * u_loop + 0.5), 1.0);
  vec2 p = vec2(x, u_time.x * n / u_loop);
  vec2 i = floor(p), f = fract(p);
  f = f * f * (3.0 - 2.0 * f);
  float y0 = mod(i.y, n), y1 = mod(i.y + 1.0, n);
  return mix(mix(hash(vec2(i.x, y0)), hash(vec2(i.x + 1.0, y0)), f.x), mix(hash(vec2(i.x, y1)), hash(vec2(i.x + 1.0, y1)), f.x), f.y);
}
vec3 tone(vec3 c) {
  c = clamp((c - u_lv.x) / max(u_lv.y - u_lv.x, 0.05), 0.0, 1.0);
  float k = u_tone.y >= 0.0 ? 1.0 + u_tone.y * 2.0 : 1.0 + u_tone.y * 0.85;
  c = clamp((c - 0.5) * k + 0.5 + u_tone.x * 0.5, 0.0, 1.0);
  c = mix(vec3(luma(c)), c, u_tone.w);
  if (u_tone.z > 0.5) c = 1.0 - c;
  return clamp(c, 0.0, 1.0);
}
vec2 P0() { return vec2(gl_FragCoord.x, u_res.y - gl_FragCoord.y); }
vec3 raw(vec2 P) { return texture(u_src, P / u_res).rgb; }
vec3 rawLod(vec2 P, float lod) { return textureLod(u_src, P / u_res, lod).rgb; }
vec3 src(vec2 P) { return tone(texture(u_src, P / u_res).rgb); }
vec3 srcLod(vec2 P, float lod) { return tone(textureLod(u_src, P / u_res, lod).rgb); }
/** The mipmap level that averages about n pixels. */
float lodOf(float n) { return max(0.0, log2(max(n, 1.0))); }
vec3 nearestPal(vec3 c) {
  float best = 1e9;
  vec3 r = c;
  for (int i = 0; i < 64; i++) {
    if (i >= u_palN) break;
    vec3 pc = texelFetch(u_pal, ivec2(i, 0), 0).rgb;
    vec3 d = c - pc;
    float dist = dot(d * d, vec3(0.30, 0.59, 0.11)) + 0.35 * pow(luma(c) - luma(pc), 2.0);
    if (dist < best) { best = dist; r = pc; }
  }
  return r;
}
/** The two palette colors nearest to c (for dithering between them): a nearest, b second. */
void nearestTwo(vec3 c, out vec3 a, out vec3 b, out float t) {
  float d1 = 1e9, d2 = 1e9;
  a = c; b = c;
  for (int i = 0; i < 64; i++) {
    if (i >= u_palN) break;
    vec3 pc = texelFetch(u_pal, ivec2(i, 0), 0).rgb;
    vec3 d = c - pc;
    float dist = dot(d * d, vec3(0.30, 0.59, 0.11)) + 0.35 * pow(luma(c) - luma(pc), 2.0);
    if (dist < d1) { d2 = d1; b = a; d1 = dist; a = pc; }
    else if (dist < d2) { d2 = dist; b = pc; }
  }
  float s1 = sqrt(d1), s2 = sqrt(d2);
  t = s1 / max(s1 + s2, 1e-5);
}
/** The color a mark is drawn in: the picture's own there, the ink, the palette's nearest, or the map's. */
vec3 inkOf(vec3 c, float v) {
  if (u_cmode == 1) return u_ink;
  if (u_cmode == 2) return nearestPal(c);
  if (u_cmode == 3) return texture(u_map, vec2(clamp(v, 0.002, 0.998), 0.5)).rgb;
  return mix(c, c / max(max(c.r, max(c.g, c.b)), 0.2), clamp(u_lift, 0.0, 1.0));
}
/** What lies behind the marks. */
vec4 backdrop(vec2 P) {
  int m = int(u_bg.x + 0.5);
  if (m == 1) return vec4(raw(P) * u_bg.y, 1.0);
  if (m == 2) return vec4(rawLod(P, 1.0 + 7.0 * u_mark.w) * u_bg.y, 1.0);
  if (m == 3) return vec4(u_paper, 0.0);
  return vec4(u_paper, 1.0);
}
/** Marks (coverage a, color ink) over the backdrop. */
vec2 g_id;
vec4 over(vec4 bg, vec3 ink, float a) {
  a = clamp(a, 0.0, 1.0) * u_mark.y;
  // Coverage: some of the cells left empty, at random (g_id is the cell).
  if (u_mark.z < 0.999) a *= step(hash(g_id * 1.37 + u_q.w * 3.7 + 11.0), u_mark.z);
  int bm = int(u_mark.x + 0.5);
  vec3 c = ink;
  // The mark laid on like light: it only ever makes what is behind lighter.
  if (bm == 1) c = 1.0 - (1.0 - bg.rgb) * (1.0 - ink);
  else if (bm == 2) c = bg.rgb + ink;
  else if (bm == 3) c = min(bg.rgb / max(1.0 - ink * 0.92, vec3(0.06)), vec3(1.6));
  else if (bm == 4) c = mix(2.0 * bg.rgb * ink, 1.0 - 2.0 * (1.0 - bg.rgb) * (1.0 - ink), step(0.5, bg.rgb));
  return vec4(mix(bg.rgb, c, a), max(bg.a, a));
}
/**
 * Animation: how a cell's light (v) changes over time. cell and grid are in cells.
 * 1 shimmer, 2 wave, 3 rain, 4 pulse, 5 reveal, 6 sweep, 7 breathe.
 */
float animV(vec2 cell, vec2 grid, float v) {
  int a = int(u_time.y + 0.5);
  if (a == 0) return v;
  float sp = u_time.z;
  float k = u_time.w;
  if (a == 1) {
    float tick = lticks(8.0 * sp);
    float r = hash(cell + tick * 13.7 + 5.0);
    return clamp(v + (r - 0.5) * 0.7 * k * step(hash(cell * 1.7 + tick), 0.35 + 0.5 * k), 0.0, 1.0);
  }
  if (a == 2) return clamp(v + 0.3 * k * sin(cell.x * 0.35 + cell.y * 0.22 - lang(3.0 * sp)), 0.0, 1.0);
  if (a == 3) {
    float h = hash(vec2(cell.x, 3.0));
    float spd = 0.25 + 0.6 * h;
    float trail = grid.y * (0.25 + 0.5 * hash(vec2(cell.x, 9.0)));
    float head = fract(h * 7.0 + lturns(spd * 0.35 * sp)) * (grid.y + trail);
    float d = head - cell.y;
    float b = d < 0.0 ? 0.0 : exp(-d / max(trail * 0.4, 1.0));
    float lead = smoothstep(1.5, 0.0, abs(d));
    return clamp(mix(v, v * (0.12 + 1.5 * b) + 0.9 * lead, k), 0.0, 1.0);
  }
  if (a == 4) return clamp(v * (1.0 + 0.5 * k * sin(lang(4.0 * sp) - length(cell - grid * 0.5) * 0.3)), 0.0, 1.0);
  if (a == 5) {
    float prog = fract(lturns(0.18 * sp)) * 1.25;
    float idx = (cell.y * grid.x + cell.x) / max(grid.x * grid.y, 1.0);
    return v * smoothstep(0.0, 0.02, prog - idx);
  }
  if (a == 6) {
    float y = fract(lturns(0.2 * sp)) * (grid.y + 12.0) - 6.0;
    return clamp(v + k * 0.8 * exp(-pow((cell.y - y) / 3.0, 2.0)), 0.0, 1.0);
  }
  return clamp(v * (1.0 + 0.25 * k * sin(lang(2.0 * sp))), 0.0, 1.0);
}
`;

// ---------------------------------------------------------------------------------- characters

/**
 * The page of characters, one pixel per cell: which glyph each cell gets (red), its light
 * (green), whether it follows an edge (blue) and how much of it shows (alpha). The glyph is the
 * one whose shape (six parts of its tile, u_desc) is nearest to the picture's light in the cell.
 */
export const GRID = `
uniform vec2 u_grid;       // cells across and down
uniform vec2 u_cell;       // a cell's size in pixels
uniform vec2 u_off;        // the page's top-left corner, in pixels
uniform sampler2D u_desc;  // per glyph: six parts of its shape, then its density
uniform int u_n;           // glyphs in the ramp
uniform vec4 u_g;          // match, edges, scatter, cover
uniform int u_edgeBase;    // the first of the four edge strokes (upright, rising, level, falling), or -1
uniform sampler2D u_text;  // your own words, a glyph per letter
uniform int u_textN;
void main() {
  vec2 cell = vec2(floor(gl_FragCoord.x), u_grid.y - 1.0 - floor(gl_FragCoord.y));
  vec2 org = cell * u_cell - u_off;
  float lod = lodOf(min(u_cell.x * 0.5, u_cell.y / 3.0));
  float t[6];
  float m = 0.0;
  for (int j = 0; j < 3; j++) for (int i = 0; i < 2; i++) {
    vec2 P = org + vec2((float(i) + 0.5) * 0.5, (float(j) + 0.5) / 3.0) * u_cell;
    float l = luma(srcLod(clamp(P, vec2(0.5), u_res - 0.5), lod));
    t[j * 2 + i] = l;
    m += l;
  }
  m /= 6.0;
  float m2 = animV(cell, u_grid, m);
  float tick = int(u_time.y + 0.5) == 1 || int(u_time.y + 0.5) == 3 ? lticks(8.0 * u_time.z) : 0.0;
  float rnd = hash(cell + u_q.w * 7.31 + tick * 3.1);
  float mm = clamp(m2 + (rnd - 0.5) * u_g.z, 0.0, 1.0);
  float shift = mm - m;
  float alpha = u_g.w > 0.0 ? smoothstep(u_g.w - 0.03, u_g.w + 0.03, m2) : 1.0;
  int best = 0;
  float flag = 0.0;
  if (u_textN > 0) {
    int idx = int(mod(cell.y * u_grid.x + cell.x, float(u_textN)));
    best = int(texelFetch(u_text, ivec2(idx, 0), 0).r * 255.0 + 0.5);
  } else {
    float bc = 1e9;
    float match = u_g.x;
    vec3 cc = srcLod(clamp(org + u_cell * 0.5, vec2(0.5), u_res - 0.5), lodOf(max(u_cell.x, u_cell.y)));
    for (int g = 0; g < 160; g++) {
      if (g >= u_n) break;
      if (match < 0.0) {
        // Glyphs with colors of their own (emoji): the one whose color is nearest the cell's.
        vec3 d = texelFetch(u_desc, ivec2(g, 2), 0).rgb - cc;
        float cd = dot(d * d, vec3(0.30, 0.59, 0.11));
        if (cd < bc) { bc = cd; best = g; }
        continue;
      }
      vec4 a = texelFetch(u_desc, ivec2(g, 0), 0);
      vec4 b = texelFetch(u_desc, ivec2(g, 1), 0);
      float dd = b.z - mm;
      float cost = (1.0 - match) * dd * dd * 6.0;
      float e0 = a.x - (t[0] + shift), e1 = a.y - (t[1] + shift), e2 = a.z - (t[2] + shift);
      float e3 = a.w - (t[3] + shift), e4 = b.x - (t[4] + shift), e5 = b.y - (t[5] + shift);
      cost += match * (e0 * e0 + e1 * e1 + e2 * e2 + e3 * e3 + e4 * e4 + e5 * e5);
      if (cost < bc) { bc = cost; best = g; }
    }
    // Edges: where the light changes sharply across the cell, a stroke that runs along the edge.
    if (u_g.y > 0.0 && u_edgeBase >= 0) {
      vec2 c = org + u_cell * 0.5;
      float l2 = lodOf(min(u_cell.x, u_cell.y) * 0.7);
      vec2 d = u_cell * 0.9;
      float tl = luma(srcLod(c + vec2(-d.x, -d.y), l2)), tc = luma(srcLod(c + vec2(0.0, -d.y), l2)), tr = luma(srcLod(c + vec2(d.x, -d.y), l2));
      float ml = luma(srcLod(c + vec2(-d.x, 0.0), l2)), mr = luma(srcLod(c + vec2(d.x, 0.0), l2));
      float bl = luma(srcLod(c + vec2(-d.x, d.y), l2)), bcn = luma(srcLod(c + vec2(0.0, d.y), l2)), br = luma(srcLod(c + vec2(d.x, d.y), l2));
      float gx = (tr + 2.0 * mr + br) - (tl + 2.0 * ml + bl);
      float gy = (bl + 2.0 * bcn + br) - (tl + 2.0 * tc + tr);
      float mag = length(vec2(gx, gy));
      if (mag > mix(1.1, 0.16, u_g.y)) {
        // The edge runs across the gradient. Screen y is down, so a rising edge reads as "/".
        float ang = atan(-gx, gy);
        float k = mod(floor(ang / (PI / 4.0) + 0.5), 4.0);
        // k: 0 level, 1 falling, 2 upright, 3 rising; the strokes are stored upright, rising, level, falling.
        best = u_edgeBase + (k < 0.5 ? 2 : k < 1.5 ? 3 : k < 2.5 ? 0 : 1);
        flag = 1.0;
        alpha = 1.0;
      }
    }
  }
  o = vec4(float(best) / 255.0, m2, flag, alpha);
}`;

/** The page drawn: each cell's glyph from the atlas, in its ink, over the backdrop. */
export const GLYPH = `
uniform sampler2D u_gridTex;
uniform sampler2D u_atlas;
uniform vec2 u_grid;
uniform vec2 u_cell;
uniform vec2 u_off;
uniform vec3 u_atlasInfo;  // glyphs per row, rows, 1 when the glyphs carry their own colors (emoji)
uniform int u_textN;
void main() {
  vec2 P = P0();
  vec2 gp = (P + u_off) / u_cell;
  vec2 cell = floor(gp);
  vec2 f = gp - cell;
  vec4 D = texelFetch(u_gridTex, ivec2(int(cell.x), int(u_grid.y - 1.0 - cell.y)), 0);
  int gi = int(D.r * 255.0 + 0.5);
  float v = D.g;
  vec2 ctr = (cell + 0.5) * u_cell - u_off;
  vec3 cc = srcLod(clamp(ctr, vec2(0.5), u_res - 0.5), lodOf(max(u_cell.x, u_cell.y)));
  // The glyph, scaled about the middle of its cell (u_p.x); your own words grow with the light.
  float sc = max(u_p.x, 0.05) * (u_textN > 0 ? mix(1.0, 0.35 + 0.9 * v, clamp(u_q.x, 0.0, 1.0)) : 1.0);
  vec2 g = (f - 0.5) / sc + 0.5;
  float inside = step(0.0, g.x) * step(g.x, 1.0) * step(0.0, g.y) * step(g.y, 1.0);
  float cols = u_atlasInfo.x, rows = u_atlasInfo.y;
  vec2 tile = vec2(mod(float(gi), cols), floor(float(gi) / cols));
  // (Read with the slope of the unbroken grid position: at a cell's edge the tile jumps, and a plain
  // read takes that jump for a huge slope and reads the smallest copy of the whole sheet there, a
  // faint line round every cell.)
  vec2 gdx = dFdx(gp) / sc / vec2(cols, rows), gdy = dFdy(gp) / sc / vec2(cols, rows);
  vec4 A = textureGrad(u_atlas, (tile + clamp(g, 0.02, 0.98)) / vec2(cols, rows), gdx, gdy);
  float a = A.a * inside * D.a;
  if (u_textN > 0) a *= mix(1.0, smoothstep(0.02, 0.9, v), clamp(u_q.x, 0.0, 1.0));
  g_id = cell;
  vec3 ink = inkOf(cc, v);
  // The picture's own colors, lifted so dark cells still read (u_p.y); one ink, shaded by the light (u_p.w).
  if (u_cmode == 0 || u_cmode == 2) ink = mix(ink, ink / max(max(ink.r, max(ink.g, ink.b)), 0.2), clamp(u_p.y, 0.0, 1.0));
  if (u_cmode == 1 || u_cmode == 3) ink *= mix(1.0, 0.25 + 1.1 * v, clamp(u_p.w, 0.0, 1.0));
  if (u_atlasInfo.z > 0.5) ink = A.a > 0.0 ? A.rgb / A.a : ink;
  vec4 bg = backdrop(P);
  // A tile under each glyph (u_p.z): a key cap in the cell's color, its letter in the ink.
  if (u_p.z > 0.0) {
    vec2 q = abs(f - 0.5) * u_cell;
    vec2 half_ = u_cell * 0.5 - max(1.0, 0.07 * min(u_cell.x, u_cell.y));
    float rad = 0.18 * min(u_cell.x, u_cell.y);
    float sd = length(max(q - half_ + rad, 0.0)) - rad;
    float key = smoothstep(0.75, -0.75, sd) * D.a;
    vec3 cap = (u_cmode == 1 ? u_ink2 : cc) * (0.72 + 0.4 * (0.5 - f.y)) * mix(1.0, 0.55 + 0.6 * v, 0.6);
    bg = vec4(mix(bg.rgb, cap, key * clamp(u_p.z, 0.0, 1.0)), max(bg.a, key * clamp(u_p.z, 0.0, 1.0)));
    if (u_cmode != 1) ink = mix(ink, luma(cap) > 0.45 ? vec3(0.05) : vec3(0.97), clamp(u_p.z, 0.0, 1.0));
  }
  o = over(bg, ink, a);
  o = vec4(mix(raw(P), o.rgb, u_q.y), mix(1.0, o.a, u_q.y));
}`;

// ---------------------------------------------------------------------------------- the finish

/** A plain copy of the picture (and the way a style that failed to compile falls back). */
export const COPY = `
void main() {
  o = vec4(raw(P0()), 1.0);
}`;

/**
 * Where the style shows: the styled picture (u_m, drawn the way round this pass draws) over the
 * picture as it was, through a mask. u_area: kind (1 one side of a line, 2 a circle, 3 a band),
 * where across and down (0..1), the line's angle; u_area2: size, soft edge, flipped.
 */
export const AREA = `
uniform sampler2D u_m;
uniform vec4 u_area;
uniform vec4 u_area2;
uniform sampler2D u_depth;  // how near each part is (Subject, Background): larger is nearer
uniform vec4 u_area3;       // the cut, its softness, the depth map's width and height
uniform float u_rest;       // the picture where the style doesn't show, this much darker
uniform float u_restSoft;   // and this much out of focus (0 sharp, 1 a deep blur)
uniform sampler2D u_depth2; // how near each part is, for fog and falloff (larger is nearer)
uniform vec4 u_dfx;         // fog, falloff, 1 when there is a depth map, _
uniform vec3 u_fogc;
uniform vec2 u_mk;          // glow on the marks alone, their colors pulled apart
/** What lies behind the marks, read soft: the paper, or the picture as it is dimmed behind them. */
vec3 baseAt(vec2 P, float lod) {
  int bm = int(u_bg.x + 0.5);
  return bm == 1 || bm == 2 ? rawLod(P, lod) * u_bg.y : u_paper;
}
uniform vec4 u_area4;       // only on the lights: threshold (0: everywhere), soft edge, flipped (shadows), how smooth (lod)
float nearAt(vec2 uv) { return smoothstep(u_area3.x - u_area3.y, u_area3.x + u_area3.y, texture(u_depth, uv).r); }
void main() {
  vec2 P = P0();
  float U = min(u_res.x, u_res.y);
  vec3 c0 = u_restSoft > 0.0 ? mix(raw(P), rawLod(P, 1.5 + 6.5 * u_restSoft), smoothstep(0.0, 0.25, u_restSoft)) : raw(P);
  float m = 1.0;
  float picked = 0.0;
  if (u_area.x > 3.5) {
    // Subject (4), Background (5) or a selection (6): the mask, read around this pixel and weighted
    // by how alike the picture's colors are, so the edge follows the picture's own edges (the mask
    // is smaller and softer than the picture).
    vec2 uv = P / u_res;
    vec2 tx = 1.0 / max(u_area3.zw, vec2(1.0));
    float sum = 0.0, ws = 0.0;
    for (int j = -2; j <= 2; j++) for (int i = -2; i <= 2; i++) {
      vec2 o2 = vec2(float(i), float(j)) * tx * 0.9;
      vec3 c = texture(u_src, uv + o2).rgb - c0;
      float w = exp(-dot(c, c) * 30.0 - float(i * i + j * j) * 0.22);
      sum += nearAt(uv + o2) * w;
      ws += w;
    }
    m = sum / max(ws, 1e-4);
    picked = m;
    // Background, and a selection flipped (u_area2.z): the other side of the mask.
    if (u_area.x > 4.5 && u_area.x < 5.5) m = 1.0 - m;
    if (u_area.x > 5.5 && u_area2.z > 0.5) m = 1.0 - m;
  } else if (u_area.x > 0.5) {
    vec2 q = (P - vec2(u_area.y, u_area.z) * u_res) / U;
    vec2 dir = vec2(cos(u_area.w), sin(u_area.w));
    float soft = 0.004 + u_area2.y * 0.6;
    if (u_area.x < 1.5) m = smoothstep(-soft * 0.5, soft * 0.5, dot(q, dir));
    else if (u_area.x < 2.5) {
      float R = 0.03 + u_area2.x * 1.1;
      m = 1.0 - smoothstep(R - soft * 0.5, R + soft * 0.5, length(q));
    } else {
      float hw = 0.01 + u_area2.x * 0.7;
      m = 1.0 - smoothstep(hw - soft * 0.5, hw + soft * 0.5, abs(dot(q, vec2(-dir.y, dir.x))));
    }
    if (u_area2.z > 0.5) m = 1.0 - m;
  }
  // Falloff: the style fades with distance.
  if (u_dfx.z > 0.5 && u_dfx.y > 0.0) m *= mix(1.0, smoothstep(0.05, 0.85, texture(u_depth2, P / u_res).r), u_dfx.y);
  // Only on the lights (or the shadows): where the picture, read a little soft so marks aren't cut
  // through, is lighter than the threshold.
  if (u_area4.x > 0.0) {
    vec3 lc = rawLod(P, u_area4.w);
    float l = 0.5 * luma(lc) + 0.5 * max(lc.r, max(lc.g, lc.b));
    float lm = smoothstep(u_area4.x - u_area4.y, u_area4.x + u_area4.y, l);
    m *= u_area4.z > 0.5 ? 1.0 - lm : lm;
  }
  vec2 uvm = gl_FragCoord.xy / u_res;
  vec4 st = texture(u_m, uvm);
  // The marks' colors pulled apart sideways.
  if (u_mk.y > 0.0) {
    vec2 sd = vec2(u_mk.y * 0.005, 0.0);
    st.r = texture(u_m, uvm + sd).r;
    st.b = texture(u_m, uvm - sd).b;
  }
  // A glow round the marks alone: what they add over what is behind them, read soft, laid back on.
  if (u_mk.x > 0.0) {
    vec3 g = max(textureLod(u_m, uvm, 2.5).rgb - baseAt(P, 2.5), 0.0) * 0.5
      + max(textureLod(u_m, uvm, 4.0).rgb - baseAt(P, 4.0), 0.0) * 0.32
      + max(textureLod(u_m, uvm, 5.5).rgb - baseAt(P, 5.5), 0.0) * 0.18;
    st.rgb += g * u_mk.x * 2.2;
  }
  o = mix(vec4(c0 * (1.0 - u_rest), 1.0), st, m);
  // Fog: what is far fades into a color.
  if (u_dfx.z > 0.5 && u_dfx.x > 0.0) o.rgb = mix(o.rgb, u_fogc, clamp(u_dfx.x * 1.2 * pow(1.0 - texture(u_depth2, P / u_res).r, 1.4), 0.0, 1.0));
  // While selecting (u_area2.w): what is picked, tinted, with a light line round it.
  if (u_area2.w > 0.5) {
    float edge = 1.0 - smoothstep(0.0, 0.5, abs(picked - 0.5) * 2.0 + 0.02);
    o.rgb = mix(o.rgb, vec3(0.62, 0.42, 1.0), 0.38 * picked);
    o.rgb = mix(o.rgb, vec3(1.0), edge * 0.9);
    o.a = 1.0;
  }
}`;

/**
 * Light streaks, drawn before the style (so the style reads them): the lights of the picture
 * smeared one way, their colors pulled a little apart. Written the way round the picture is kept
 * (row 0 at the top). u_streak: amount, length, angle (radians), color fringe.
 */
export const PRE = `#version 300 es
precision highp float;
out vec4 o;
uniform sampler2D u_src0;
uniform vec2 u_res;
uniform vec4 u_streak;
uniform vec4 u_lights[4];  // lights placed on the picture: x, y (0..1, from the top left), 1 when on, _
uniform vec2 u_lite;       // their size, their brightness
uniform vec3 u_litec;
uniform sampler2D u_depth2;
uniform vec4 u_para;       // parallax: amount, the sway across (radians), 1 when there is a depth map, the sway down (radians)
uniform vec2 u_from;       // how light a part must be to send out a streak: from, to (in the picture's own range)
float luma(vec3 c) { return dot(c, vec3(0.2126, 0.7152, 0.0722)); }
float hash(vec2 p) {
  vec3 p3 = fract(vec3(p.xyx) * 0.1031);
  p3 += dot(p3, p3.yzx + 33.33);
  return fract((p3.x + p3.y) * p3.z);
}
vec3 lights(vec2 uv, float lod) {
  vec3 s = textureLod(u_src0, clamp(uv, vec2(0.001), vec2(0.999)), lod).rgb;
  return s * smoothstep(u_from.x, u_from.y, 0.5 * luma(s) + 0.5 * max(s.r, max(s.g, s.b)));
}
void main() {
  vec2 uv = gl_FragCoord.xy / u_res;
  float U = min(u_res.x, u_res.y);
  // Parallax: near things sway more than far ones, as if the picture had depth.
  if (u_para.x > 0.0 && u_para.z > 0.5) {
    float dn = texture(u_depth2, uv).r - 0.45;
    uv += dn * u_para.x * 0.035 * vec2(sin(u_para.y), 0.6 * cos(u_para.w));
  }
  vec3 c = texture(u_src0, clamp(uv, vec2(0.001), vec2(0.999))).rgb;
  vec2 px = uv * u_res;
  if (u_streak.x > 0.0) {
    vec2 dir = vec2(cos(u_streak.z), sin(u_streak.z));
    float len = (0.03 + 0.45 * u_streak.y) * U;
    vec2 perp = vec2(-dir.y, dir.x) * (0.004 * U) * u_streak.w;
    float lod = 1.0 + 2.0 * u_streak.y;
    vec3 acc = vec3(0.0);
    float ws = 0.0;
    float jit = hash(gl_FragCoord.xy);
    for (int i = 0; i < 28; i++) {
      float f = (float(i) + jit) / 28.0;
      // The light that reaches here left from behind (against the direction), fading as it goes.
      vec2 q = (px - dir * len * f) / u_res;
      float w = pow(1.0 - f, 1.6);
      vec3 l = vec3(lights(q + perp / u_res, lod).r, lights(q, lod).g, lights(q - perp / u_res, lod).b);
      acc += l * w;
      ws += w;
    }
    acc /= ws;
    // Laid over like light: mostly where it is darker than the streak (so what is light already stays as it is).
    vec3 sk = clamp(acc * (1.0 + 1.5 * u_streak.x) * u_streak.x * 1.7, 0.0, 1.0);
    c = mix(max(c, sk), 1.0 - (1.0 - c) * (1.0 - sk), 0.3);
  }
  // Lights placed on the picture: each lifts what is round it, and adds a little of its own color.
  for (int i = 0; i < 4; i++) {
    if (u_lights[i].z < 0.5) continue;
    float d = length(px - u_lights[i].xy * u_res) / U;
    float r = 0.04 + u_lite.x * 0.7;
    float f = exp(-d * d / (r * r * 0.5));
    c += u_litec * f * u_lite.y * (0.22 + c * 1.5);
  }
  o = vec4(c, 1.0);
}`;

/**
 * What goes over a finished style: screen and lens looks, signal trouble, light, grain.
 * u_a is the style's picture (mipmapped, row 0 at the bottom, as the graphics card drew it).
 */
export const POST = `#version 300 es
precision highp float;
out vec4 o;
uniform sampler2D u_a;
uniform vec2 u_res;
uniform float u_px;
uniform float u_t;
uniform float u_loop;      // the loop's length in seconds (0: time just runs on)
uniform vec4 u_fx[9];
uniform vec4 u_fx2;        // threshold, diffuse, fragment, _
// [0] bloom, bloom size, chroma, rgb split   [1] scan lines, scan size, curve, mask
// [2] vignette, grain, noise, glitch         [3] jitter, pixelate, dot grid, sharpen
// [4] blur, posterize, flicker, roll         [5] interlace, dust, tint amount, hue
// [6] saturation, brightness, contrast, invert   [7] tint r g b, mirror   [8] glow, halftone, frame, _
float luma(vec3 c) { return dot(c, vec3(0.2126, 0.7152, 0.0722)); }
float hash(vec2 p) {
  vec3 p3 = fract(vec3(p.xyx) * 0.1031);
  p3 += dot(p3, p3.yzx + 33.33);
  return fract((p3.x + p3.y) * p3.z);
}
float hash1(float n) { return fract(sin(n * 127.1) * 43758.5453); }
vec4 pick(vec2 uv, float lod) {
  if (uv.x < 0.0 || uv.x > 1.0 || uv.y < 0.0 || uv.y > 1.0) return vec4(0.0, 0.0, 0.0, 1.0);
  return textureLod(u_a, uv, lod);
}
vec3 hueTurn(vec3 c, float a) {
  const vec3 k = vec3(0.57735);
  float ca = cos(a), sa = sin(a);
  return c * ca + cross(k, c) * sa + k * dot(k, c) * (1.0 - ca);
}
float lrate(float r) {
  if (u_loop <= 0.0 || r == 0.0) return r;
  return sign(r) * max(floor(abs(r) * u_loop + 0.5), 1.0) / u_loop;
}
void main() {
  vec2 uv = gl_FragCoord.xy / u_res;
  float t = u_t;
  // Mirror.
  int mir = int(u_fx[7].w + 0.5);
  if (mir == 1 || mir == 3) uv.x = uv.x > 0.5 ? 1.0 - uv.x : uv.x;
  if (mir == 2 || mir == 3) uv.y = uv.y < 0.5 ? 1.0 - uv.y : uv.y;
  // A curved picture tube.
  float curve = u_fx[1].z;
  float edge = 1.0;
  // Below 0 it bulges out instead, like a fisheye (and stays inside the picture).
  if (curve != 0.0) {
    vec2 c = uv * 2.0 - 1.0;
    c *= 1.0 + curve * 0.22 * dot(c.yx * c.yx, vec2(1.0)) * vec2(1.0, 1.0);
    c /= 1.0 + max(curve, 0.0) * 0.1;
    uv = c * 0.5 + 0.5;
    vec2 e = smoothstep(vec2(0.0), vec2(0.012), uv) * smoothstep(vec2(0.0), vec2(0.012), 1.0 - uv);
    edge = e.x * e.y;
  }
  // The picture rolling, jittering and tearing.
  // (In a loop the band rolls a whole number of times, so the last frame leads into the first.)
  if (u_fx[4].w > 0.0) uv.y = fract(uv.y + t * lrate(0.12 * u_fx[4].w) + 0.015 * u_fx[4].w * sin(6.28318530718 * t * lrate(3.0 / 6.28318530718)));
  float row = floor(uv.y * u_res.y / max(2.0 * u_px, 1.0));
  if (u_fx[3].x > 0.0) uv.x += (hash(vec2(row, floor(t * 24.0))) - 0.5) * 0.008 * u_fx[3].x;
  float glt = u_fx[2].w;
  if (glt > 0.0) {
    float tick = floor(t * 9.0);
    float band = floor(uv.y * (6.0 + 22.0 * hash1(tick)));
    float on = step(1.0 - 0.3 * glt, hash(vec2(band, tick)));
    uv.x += on * (hash(vec2(band, tick + 3.0)) - 0.5) * 0.16 * glt;
    float blk = step(1.0 - 0.06 * glt, hash(floor(uv * vec2(9.0, 14.0)) + tick));
    uv += blk * (vec2(hash(vec2(tick, 1.0)), hash(vec2(tick, 2.0))) - 0.5) * 0.08 * glt;
  }
  // Big square pixels.
  if (u_fx[3].y > 0.0) {
    float n = max(2.0, floor(u_fx[3].y * 40.0 * u_px));
    uv = (floor(uv * u_res / n) + 0.5) * n / u_res;
  }
  // Diffuse: every pixel takes a neighbor's place, at random (ground glass).
  if (u_fx2.y > 0.0) uv += (vec2(hash(gl_FragCoord.xy), hash(gl_FragCoord.xy + 17.3)) - 0.5) * u_fx2.y * 0.03;
  float lod = u_fx[4].x > 0.0 ? u_fx[4].x * 6.0 : 0.0;
  // Color fringes (from the middle outward) and the three colors pulled apart sideways.
  vec2 dirC = (uv - 0.5) * u_fx[0].z * 0.03;
  vec2 dirS = vec2(u_fx[0].w * 0.012 * (1.0 + 0.6 * glt * hash1(floor(t * 9.0))), 0.0);
  vec4 A = pick(uv, lod);
  vec3 c = A.rgb;
  if (u_fx[0].z != 0.0 || u_fx[0].w != 0.0) {
    c.r = pick(uv + dirC + dirS, lod).r;
    c.b = pick(uv - dirC - dirS, lod).b;
  }
  // Fragment: four copies of the picture, a little apart, laid together.
  if (u_fx2.z > 0.0) {
    vec2 fd = vec2(u_fx2.z * 0.014) * vec2(1.0, u_res.x / u_res.y);
    c = (pick(uv + fd, lod).rgb + pick(uv - fd, lod).rgb + pick(uv + vec2(fd.x, -fd.y), lod).rgb + pick(uv + vec2(-fd.x, fd.y), lod).rgb) * 0.25;
  }
  // Sharpen.
  if (u_fx[3].w > 0.0) c += (c - pick(uv, 1.6).rgb) * u_fx[3].w * 1.6;
  // Bloom: the bright parts glowing into the rest. Glow: everything glows a little.
  // Below 0: bright parts toned down, and crisper details (more contrast in the small things).
  float bloom = u_fx[0].x, glow = u_fx[8].x;
  if (bloom > 0.0 || glow > 0.0) {
    float sz = 2.0 + 4.5 * u_fx[0].y;
    vec3 b1 = pick(uv, sz).rgb, b2 = pick(uv, sz + 1.3).rgb, b3 = pick(uv, sz + 2.6).rgb;
    vec3 bl = (b1 * 0.5 + b2 * 0.3 + b3 * 0.2);
    c += bl * smoothstep(0.25, 0.9, luma(bl) * 1.6) * max(bloom, 0.0) * 1.3;
    c += pick(uv, 2.2).rgb * max(glow, 0.0) * 0.7;
  }
  if (bloom < 0.0) c *= 1.0 - smoothstep(0.45, 1.0, luma(c)) * -bloom * 0.45;
  if (glow < 0.0) c += clamp((c - pick(uv, 3.5).rgb) * -glow * 0.9, -0.3, 0.3);
  // Threshold: black or white, nothing between.
  if (u_fx2.x > 0.0) c = vec3(smoothstep(u_fx2.x - 0.012, u_fx2.x + 0.012, luma(c)));
  // Fewer steps of each color.
  if (u_fx[4].y > 0.0) {
    float n = mix(24.0, 2.0, u_fx[4].y);
    c = floor(c * n + 0.5) / n;
  }
  // Light and color.
  c = (c - 0.5) * (1.0 + u_fx[6].z) + 0.5 + u_fx[6].y * 0.5;
  c = mix(vec3(luma(c)), c, u_fx[6].x);
  if (u_fx[5].w != 0.0) c = hueTurn(c, u_fx[5].w);
  if (u_fx[5].z > 0.0) c = mix(c, c * u_fx[7].rgb * 1.6 + u_fx[7].rgb * 0.08, u_fx[5].z);
  if (u_fx[6].w > 0.5) c = 1.0 - c;
  c = max(c, 0.0);
  vec2 px = gl_FragCoord.xy;
  // A print screen of dots over it.
  if (u_fx[8].y > 0.0) {
    float n = max(3.0, 7.0 * u_px);
    vec2 q = mat2(0.7071, 0.7071, -0.7071, 0.7071) * px / n;
    float d = length(fract(q) - 0.5);
    float r = 0.72 * sqrt(clamp(1.0 - luma(c), 0.0, 1.0));
    c = mix(c, c * smoothstep(r - 0.12, r + 0.12, d) + c * 0.25, u_fx[8].y);
  }
  // Scan lines, the tube's color mask, a dot grid, interlacing.
  if (u_fx[1].x > 0.0) {
    float n = max(2.0, (1.5 + 6.0 * u_fx[1].y) * u_px);
    float s = 0.5 + 0.5 * cos(uv.y * u_res.y / n * 6.28318);
    c *= mix(1.0, 0.25 + 0.95 * s, u_fx[1].x);
  }
  if (u_fx[1].w > 0.0) {
    float n = max(3.0, 3.0 * u_px);
    float k = mod(floor(px.x / (n / 3.0)), 3.0);
    vec3 m = k < 0.5 ? vec3(1.0, 0.25, 0.25) : k < 1.5 ? vec3(0.25, 1.0, 0.25) : vec3(0.25, 0.25, 1.0);
    c *= mix(vec3(1.0), m * 1.9, u_fx[1].w * 0.7);
  }
  if (u_fx[3].z > 0.0) {
    float n = max(3.0, 5.0 * u_px);
    vec2 g = abs(fract(px / n) - 0.5);
    c *= mix(1.0, smoothstep(0.5, 0.34, max(g.x, g.y)), u_fx[3].z);
  }
  if (u_fx[5].x > 0.0) {
    float odd = mod(floor(px.y / max(1.0, 2.0 * u_px)) + floor(t * 30.0), 2.0);
    c *= mix(1.0, 0.45 + 0.55 * odd, u_fx[5].x);
  }
  c *= edge;
  // Dark corners.
  // Corners: dark, or (below 0) light.
  if (u_fx[2].x != 0.0) {
    vec2 q = uv - 0.5;
    float v = smoothstep(0.85, 0.2, length(q * vec2(1.0, 1.0)));
    if (u_fx[2].x > 0.0) c *= mix(1.0, v, u_fx[2].x);
    else c = mix(c, vec3(1.0), (1.0 - v) * -u_fx[2].x * 0.85);
  }
  // Grain, sharp noise, dust and a flicker.
  float fr = floor(t * 24.0);
  if (u_fx[2].y > 0.0) {
    vec2 gp = px / max(1.3 * u_px, 1.0) + fr * vec2(37.1, 17.7);
    float n = hash(floor(gp)) * 0.6 + hash(floor(gp * 0.5) + 9.0) * 0.4 - 0.5;
    c += n * u_fx[2].y * 0.3 * (0.35 + sqrt(clamp(4.0 * luma(c) * (1.0 - luma(c)), 0.0, 1.0)));
  }
  if (u_fx[2].z > 0.0) c = mix(c, vec3(hash(px + fr * 91.7)), u_fx[2].z * 0.55);
  if (u_fx[5].y > 0.0) {
    float cell = u_res.y * 0.045;
    vec2 id = floor(px / cell);
    if (hash(id + fr * 3.1) < u_fx[5].y * 0.1) {
      vec2 ctr = (id + vec2(hash(id + fr + 1.3), hash(id + fr + 2.9))) * cell;
      float rr = (0.7 + hash(id + fr + 4.1) * 2.4) * u_px;
      float d = smoothstep(rr, rr * 0.3, length((px - ctr) * vec2(1.0, 0.6 + hash(id + 7.0))));
      c = hash(id + fr + 8.8) < 0.3 ? mix(c, vec3(0.93), d * 0.85) : c * (1.0 - d * 0.85);
    }
  }
  if (u_fx[4].z > 0.0) c *= 1.0 - u_fx[4].z * 0.3 * hash1(fr);
  // A plain frame round the picture.
  if (u_fx[8].z > 0.0) {
    float w = u_fx[8].z * 0.06 * min(u_res.x, u_res.y);
    vec2 e = min(px, u_res - px);
    float inside = smoothstep(w - 1.0, w + 1.0, min(e.x, e.y));
    c = mix(u_fx[7].rgb * 0.0 + vec3(0.96, 0.95, 0.92), c, inside);
    A.a = max(A.a, 1.0 - inside);
  }
  o = vec4(clamp(c, 0.0, 1.0), A.a);
}`;
