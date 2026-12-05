/*g2*/
import{styleById}from"./chunk-LTXMPVKU.js";import{ANIM_IDS,DIFFUSION,DITHER_ALGOS,FONTS,areaByDepth,areaOn,auraFinds,charsetById,fxOn,lightPts,mapColors,needsDepth,paletteColors}from"./chunk-W5WWSLA2.js";import{bakeGradient,toSrgb}from"./chunk-OD7DAANF.js";import{__name}from"./chunk-E2KFFBTD.js";var VS=`#version 300 es
void main() {
  vec2 p = vec2(float((gl_VertexID << 1) & 2), float(gl_VertexID & 2));
  gl_Position = vec4(p * 2.0 - 1.0, 0.0, 1.0);
}`,COMMON=`#version 300 es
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
// A counter that ticks r times a second and starts again with the loop: for hash(\u2026tick).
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
`,GRID=`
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
}`,GLYPH=`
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
  vec4 A = texture(u_atlas, (tile + clamp(g, 0.02, 0.98)) / vec2(cols, rows));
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
}`,COPY=`
void main() {
  o = vec4(raw(P0()), 1.0);
}`,AREA=`
uniform sampler2D u_m;
uniform vec4 u_area;
uniform vec4 u_area2;
uniform sampler2D u_depth;  // how near each part is (Subject, Background): larger is nearer
uniform vec4 u_area3;       // the cut, its softness, the depth map's width and height
uniform float u_rest;       // the picture where the style doesn't show, this much darker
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
  vec3 c0 = raw(P);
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
}`,PRE=`#version 300 es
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
}`,POST=`#version 300 es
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
}`;var SMALL=`
void main() {
  vec2 uv = vec2(gl_FragCoord.x, u_res.y - gl_FragCoord.y) / u_res;
  o = vec4(tone(textureLod(u_src, uv, u_p.x).rgb), 1.0);
}`,CELLS=`
vec2 g_f; vec2 g_ctr; float g_edge;
vec2 turnIn(vec2 P) { return rot(u_q.z) * (P - u_res * 0.5) + u_res * 0.5; }
vec2 turnOut(vec2 P) { return rot(-u_q.z) * (P - u_res * 0.5) + u_res * 0.5; }
/** Square cells (w wide, h high), every other row pushed across by shift cells. */
void cellSq(vec2 P, vec2 sz, float shift) {
  vec2 q = turnIn(P) / sz;
  float row = floor(q.y);
  q.x += shift * mod(row, 2.0);
  g_id = floor(q);
  g_f = q - g_id - 0.5;
  g_ctr = turnOut((g_id + 0.5 - vec2(shift * mod(row, 2.0), 0.0)) * sz);
  g_edge = 0.5 - max(abs(g_f.x), abs(g_f.y));
}
/** Hexagons (flat sides left and right), s across. g_f is in hexagons: 0.5 at a side. */
void cellHex(vec2 P, float s) {
  vec2 q = turnIn(P) / s;
  vec2 r = vec2(1.0, 1.7320508);
  vec2 h = r * 0.5;
  vec2 a = mod(q, r) - h;
  vec2 b = mod(q - h, r) - h;
  vec2 gv = dot(a, a) < dot(b, b) ? a : b;
  vec2 ctr = q - gv;
  g_id = floor(ctr * 2.0 + 0.5);
  g_f = gv;
  g_ctr = turnOut(ctr * s);
  vec2 ag = abs(gv);
  g_edge = 0.5 - max(ag.x, dot(ag, normalize(r)));
}
/** Triangles, s a side. */
void cellTri(vec2 P, float s) {
  vec2 q = turnIn(P) / s;
  q.y /= 0.8660254;
  q.x -= q.y * 0.5;
  vec2 id = floor(q);
  vec2 f = q - id;
  float up = step(f.x + f.y, 1.0);
  vec2 c = up > 0.5 ? vec2(1.0 / 3.0) : vec2(2.0 / 3.0);
  g_id = id * 2.0 + vec2(1.0 - up, 0.0);
  vec2 cq = id + c;
  cq.x += cq.y * 0.5;
  cq.y *= 0.8660254;
  g_ctr = turnOut(cq * s);
  g_f = f - c;
  float e = up > 0.5 ? min(min(f.x, f.y), 1.0 - f.x - f.y) : min(min(1.0 - f.x, 1.0 - f.y), f.x + f.y - 1.0);
  g_edge = e * 0.75;
}
/** Uneven cells round scattered points (jit 0 a grid, 1 fully scattered), about s across. */
void cellVor(vec2 P, float s, float jit) {
  vec2 q = turnIn(P) / s;
  vec2 n = floor(q);
  float d1 = 1e9, d2 = 1e9;
  vec2 best = n, bp = q;
  for (int j = -1; j <= 1; j++) for (int i = -1; i <= 1; i++) {
    vec2 c = n + vec2(float(i), float(j));
    vec2 pt = c + 0.5 + (hash2(c + u_q.w * 3.7) - 0.5) * jit;
    float d = distance(q, pt);
    if (d < d1) { d2 = d1; d1 = d; best = c; bp = pt; }
    else if (d < d2) d2 = d;
  }
  g_id = best;
  g_f = q - bp;
  g_ctr = turnOut(bp * s);
  g_edge = (d2 - d1) * 0.5;
}
float sdBox(vec2 p, vec2 b, float r) { vec2 d = abs(p) - b + r; return length(max(d, 0.0)) + min(max(d.x, d.y), 0.0) - r; }
float bayer4(vec2 c) {
  ivec2 i = ivec2(mod(c, 4.0));
  int m[16] = int[16](0, 8, 2, 10, 12, 4, 14, 6, 3, 11, 1, 9, 15, 7, 13, 5);
  return (float(m[i.y * 4 + i.x]) + 0.5) / 16.0;
}
/** The cell's color (the picture averaged over about n pixels) and its light, moved by any animation. */
vec3 cellColor(float n, vec2 grid, out float v) {
  vec3 c = srcLod(clamp(g_ctr, vec2(0.5), u_res - 0.5), lodOf(n));
  float l = luma(c);
  v = animV(g_id, grid, l);
  return l > 1e-4 ? c * (v / l) : c;
}
`,CELL=CELLS+`
void main() {
  vec2 P = P0();
  float s = max(u_size, 2.0);
  int k = u_kind;
  vec2 grid = ceil(u_res / s);
  if (k == 3 || k == 5 || k == 13 && u_p.z > 0.5) cellHex(P, s);
  else if (k == 4) cellTri(P, s * 1.5);
  else if (k == 6 || k == 7) cellVor(P, s * 1.4, clamp(u_p.x, 0.0, 1.0));
  else if (k == 12 || k == 17) cellSq(P, vec2(k == 17 ? s * 2.0 : s, s), 0.5);
  else if (k == 18) cellSq(P, vec2(s, s * 0.5), 0.5);
  else cellSq(P, vec2(s), 0.0);
  float v;
  vec3 cc = cellColor(k == 17 ? s * 1.4 : s, grid, v);
  vec3 ink = inkOf(cc, v);
  vec4 bg = backdrop(P);
  float aa = 1.0 / s;
  vec3 col = ink;
  float a = 1.0;
  vec2 f = g_f;
  float rnd = hash(g_id + u_q.w * 9.1);
  if (k == 0) {
    // Pixels: flat squares; with a palette, neighbors are mixed by a fine checker (u_p.x).
    if (u_cmode == 2 && u_p.x > 0.0) {
      vec3 c1, c2; float t;
      nearestTwo(cc, c1, c2, t);
      col = t * 2.0 * u_p.x > bayer4(g_id) ? c2 : c1;
    }
    // A hairline between them (u_p.y).
    a = 1.0 - smoothstep(u_p.y * 0.12, 0.0, g_edge) * step(0.001, u_p.y);
  } else if (k == 1) {
    // Mosaic: tiles with a gap (u_p.x), a bevel lit from the top-left (u_p.y), round corners (u_p.z).
    float gap = u_p.x * 0.25;
    float d = sdBox(f, vec2(0.5 - gap), u_p.z * 0.45);
    a = smoothstep(aa, -aa, d);
    float bev = smoothstep(0.0, 0.16, -d);
    col = ink * (1.0 + u_p.y * ((1.0 - bev) * (-(f.x + f.y)) * 1.6 + 0.12 * (rnd - 0.5)));
  } else if (k == 2) {
    // Toy bricks: a square plate with a round stud, lit from the top-left.
    float d = sdBox(f, vec2(0.485), 0.03);
    a = smoothstep(aa, -aa, d);
    float r = length(f);
    float stud = smoothstep(0.31 + aa, 0.31 - aa, r);
    vec2 n = normalize(f + 1e-5);
    float rim = smoothstep(0.31 - 0.08, 0.31, r) * stud;
    float lightS = dot(n, vec2(-0.7071, -0.7071));
    col = ink * (0.94 + 0.1 * (-(f.x + f.y)));
    col = mix(col, ink * (1.0 + u_p.x * 0.5 * lightS), rim);
    col *= 1.0 - u_p.y * 0.35 * smoothstep(0.31 + 0.1, 0.31, r) * (1.0 - stud) * smoothstep(-0.3, 0.6, -lightS);
    col = mix(col, ink * 1.12, stud * (1.0 - rim) * 0.5);
  } else if (k == 3 || k == 4) {
    // Hexagons or triangles: flat, with a gap (u_p.x) and a little light of their own (u_p.y).
    a = smoothstep(u_p.x * 0.2 - aa, u_p.x * 0.2 + aa, g_edge);
    col = ink * (1.0 + u_p.y * 0.5 * (rnd - 0.5) + u_p.y * 0.3 * (-(f.y)));
  } else if (k == 5) {
    // Cubes: each hexagon is a cube seen from a corner, its three faces lit differently.
    float ang = atan(f.y, f.x);
    float face = ang < -PI / 6.0 && ang > -5.0 * PI / 6.0 ? 0.0 : (ang >= -PI / 6.0 && ang < PI / 2.0 ? 1.0 : 2.0);
    float sh = face < 0.5 ? 1.0 + 0.45 * u_p.x : face < 1.5 ? 1.0 - 0.45 * u_p.y : 1.0 - 0.15 * u_p.y;
    col = ink * sh;
    vec2 e1 = vec2(0.8660254, 0.5), e2 = vec2(-0.8660254, 0.5), e3 = vec2(0.0, -1.0);
    float seam = min(min(abs(dot(f, vec2(-e1.y, e1.x))) + step(dot(f, e1), 0.0), abs(dot(f, vec2(-e2.y, e2.x))) + step(dot(f, e2), 0.0)), abs(f.x) + step(dot(f, e3), 0.0));
    float line = smoothstep(u_p.z * 0.06 + aa, u_p.z * 0.06, min(seam, g_edge)) * step(0.001, u_p.z);
    col = mix(col, ink * 0.25, line);
  } else if (k == 6) {
    // Stained glass: uneven panes, each a little lighter in the middle, held by dark lead.
    float lead = smoothstep(u_p.y * 0.09 + aa, u_p.y * 0.09, g_edge);
    col = ink * (0.85 + 0.45 * smoothstep(0.0, 0.35, g_edge) + 0.2 * (rnd - 0.5)) * (1.0 + u_p.z * 0.5 * fbm(P / s * 1.5));
    col = mix(col, u_paper, lead);
  } else if (k == 7) {
    // Crystals: flat uneven facets, each lit a little differently.
    col = ink * (1.0 + u_p.y * 0.6 * (rnd - 0.5) + u_p.y * 0.4 * dot(normalize(f + 1e-5), vec2(-0.7, -0.7)) * length(f));
    a = 1.0 - smoothstep(u_p.z * 0.05 + aa, u_p.z * 0.05, g_edge) * step(0.001, u_p.z);
  } else if (k == 8) {
    // LED dots: a round light per cell with a halo.
    float r = length(f);
    float core = smoothstep(u_p.x * 0.5 + aa, u_p.x * 0.5 - aa, r);
    float halo = exp(-r * r / 0.09) * u_p.y;
    vec3 lit = ink * (0.25 + 1.2 * v);
    col = lit * (core + halo * 0.6) + vec3(0.03) * core;
    a = 1.0;
    bg = vec4(u_paper, bg.a);
    col = bg.rgb + col;
  } else if (k == 9 || k == 10) {
    // LED RGB / LCD: three sub-pixels per cell, each as bright as its color in the picture.
    float sub = floor((f.x + 0.5) * 3.0);
    float fx = fract((f.x + 0.5) * 3.0) - 0.5;
    vec3 m = sub < 0.5 ? vec3(1.0, 0.0, 0.0) : sub < 1.5 ? vec3(0.0, 1.0, 0.0) : vec3(0.0, 0.0, 1.0);
    float gapx = k == 9 ? 0.34 : 0.42;
    float bar = k == 9 ? smoothstep(gapx + 0.06, gapx - 0.06, abs(fx)) * smoothstep(0.44 + aa, 0.44 - aa, length(vec2(fx * 0.5, f.y)) * 1.05) : smoothstep(gapx + 0.05, gapx - 0.05, abs(fx)) * smoothstep(0.46 + aa * 2.0, 0.46 - aa * 2.0, abs(f.y));
    vec3 lit = ink * m * (k == 9 ? 2.6 : 2.2);
    col = u_paper + lit * bar + ink * u_p.y * 0.35 * exp(-dot(f, f) / 0.2);
    col = mix(col, ink, 1.0 - clamp(u_p.x, 0.0, 1.0));
  } else if (k == 11) {
    // Cross-stitch: two threads crossed in each square of the cloth.
    float w = 0.1 + 0.14 * u_p.x;
    float d1 = abs(f.x - f.y) * 0.7071, d2 = abs(f.x + f.y) * 0.7071;
    float inC = step(max(abs(f.x), abs(f.y)), 0.46);
    float t1 = smoothstep(w + aa, w - aa, d1) * inC, t2 = smoothstep(w + aa, w - aa, d2) * inC;
    vec3 th1 = ink * (0.78 + 0.3 * smoothstep(w, 0.0, d1)), th2 = ink * (0.95 + 0.3 * smoothstep(w, 0.0, d2));
    vec3 cloth = u_paper * (0.92 + 0.08 * step(0.42, max(abs(f.x), abs(f.y))) ) * (1.0 - 0.25 * u_p.y * smoothstep(0.1, 0.0, length(abs(f) - 0.5)));
    col = mix(mix(cloth, th1, t1), th2, t2);
    bg = vec4(cloth, max(bg.a, 1.0));
  } else if (k == 12) {
    // Knit: a V of yarn in every stitch.
    float w = 0.16 + 0.1 * u_p.x;
    float d = abs(abs(f.x) * 1.1 - (f.y + 0.5) * 0.55 - 0.02);
    float yarn = smoothstep(w + aa, w - aa, d);
    col = ink * (0.72 + 0.4 * smoothstep(w, 0.0, d)) * (0.9 + 0.2 * fbm(P * 0.7));
    a = mix(1.0, yarn, 0.0);
    col = mix(ink * 0.55, col, yarn);
  } else if (k == 13) {
    // Beads: a ring with a hole, lit from the top-left.
    float r = length(f);
    float ring = smoothstep(0.47 + aa, 0.47 - aa, r) * smoothstep(u_p.x * 0.3 - aa, u_p.x * 0.3 + aa, r);
    float lt = dot(normalize(f + 1e-5), vec2(-0.7071, -0.7071));
    col = ink * (0.9 + 0.35 * u_p.y * lt * smoothstep(0.1, 0.45, r));
    a = ring;
  } else if (k == 14) {
    // Balls: a shaded sphere per cell with a highlight.
    float r = length(f) / 0.47;
    float in_ = smoothstep(1.0 + aa * 2.0, 1.0 - aa * 2.0, r);
    vec3 n = vec3(f / 0.47, sqrt(max(0.0, 1.0 - r * r)));
    float dif = clamp(dot(n, normalize(vec3(-0.5, -0.6, 0.65))), 0.0, 1.0);
    float spec = pow(clamp(dot(reflect(vec3(0.0, 0.0, -1.0), n), normalize(vec3(-0.5, -0.6, 0.65))), 0.0, 1.0), 24.0);
    col = ink * (0.35 + 0.85 * dif) + vec3(1.0) * spec * u_p.x;
    a = in_;
  } else if (k == 15) {
    // Mirror ball: small mirrors, each catching the light its own way, some of them flashing.
    float d = sdBox(f, vec2(0.46), 0.04);
    a = smoothstep(aa, -aa, d);
    float tw = 0.5 + 0.5 * sin(lang(2.0 + 6.0 * rnd) + rnd * 40.0);
    float flash = step(1.0 - 0.12 * u_p.x, hash(g_id * 1.7 + 3.0)) * mix(1.0, tw, step(0.5, u_time.y + step(0.001, u_time.x)));
    col = ink * (1.0 - u_p.z * 0.8 + u_p.z * 1.6 * rnd) * (0.8 + 0.5 * (-(f.x + f.y))) + vec3(1.0) * flash * u_p.y * (0.4 + 0.6 * smoothstep(0.5, 0.0, length(f + 0.12)));
  } else if (k == 16) {
    // Bubbles: clear spheres that bend the picture behind them and catch a highlight.
    float r = length(f) / 0.48;
    float in_ = smoothstep(1.0 + aa * 2.0, 1.0 - aa * 2.0, r);
    vec2 bend = f * (1.0 - sqrt(max(0.0, 1.0 - r * r))) * s * (0.5 + 2.0 * u_p.x);
    vec3 thru = src(clamp(P - bend * 1.6, vec2(0.5), u_res - 0.5));
    float rim = smoothstep(0.55, 1.0, r);
    float spec = smoothstep(0.16, 0.05, length(f / 0.48 - vec2(-0.38, -0.42)));
    col = thru * (1.0 - 0.35 * rim) + vec3(1.0) * (spec * 0.8 + rim * 0.18) * u_p.y;
    a = in_;
    bg = vec4(mix(u_paper, src(P), 1.0 - clamp(u_p.z, 0.0, 1.0)), 1.0);
  } else if (k == 17) {
    // Bricks: a wall of them, mortar between.
    float d = sdBox(f * vec2(2.0, 1.0), vec2(1.0 - u_p.x * 0.12, 0.5 - u_p.x * 0.12), 0.03);
    a = smoothstep(aa, -aa, d);
    col = ink * (0.85 + 0.3 * rnd * u_p.y + 0.18 * u_p.y * (fbm(P / s * 6.0) - 0.5));
  } else if (k == 18) {
    // Scales: half circles lapping over the row below.
    float r = length(vec2(f.x, f.y + 0.5) * vec2(1.0, 0.5) * 2.0);
    float rim = smoothstep(0.86, 1.0, r);
    col = ink * (0.78 + 0.35 * (1.0 - r)) * (1.0 - 0.45 * rim * u_p.x);
  } else if (k == 19) {
    // Specimen: a swatch in a boxed frame, like a sheet of color samples.
    float d = sdBox(f, vec2(0.34), 0.02);
    float box = smoothstep(aa, -aa, d);
    float frame = smoothstep(aa * 1.5, 0.0, abs(sdBox(f, vec2(0.44), 0.0)) - 0.006);
    col = mix(u_paper, ink, box);
    col = mix(col, mix(u_paper, vec3(luma(u_paper) > 0.5 ? 0.0 : 1.0), 0.45), frame * u_p.x);
    a = 1.0;
  } else if (k == 20) {
    // Forms: each cell one simple shape (circle, quarter, half, square, triangle), by chance.
    float pick = floor(hash(g_id + u_q.w * 5.3) * 5.0);
    float turn = floor(hash(g_id * 1.3 + 7.0) * 4.0) * PI * 0.5;
    vec2 g = rot(turn) * f;
    float d = pick < 0.5 ? length(g) - 0.42 : pick < 1.5 ? length(g - vec2(-0.5, -0.5)) - 0.92 : pick < 2.5 ? max(length(g) - 0.46, g.y) : pick < 3.5 ? sdBox(g, vec2(0.36), 0.0) : max(g.x + g.y - 0.1, max(-g.x - 0.45, -g.y - 0.45));
    float sh = smoothstep(aa, -aa, d);
    vec3 other = u_cmode == 0 ? cc * 0.55 : u_paper;
    col = mix(other, ink, sh);
    a = step(max(abs(f.x), abs(f.y)), 0.5 - u_p.x * 0.08);
  } else {
    // Weave: bands crossing over and under each other.
    float over_ = mod(g_id.x + g_id.y, 2.0);
    vec2 g = over_ > 0.5 ? f : f.yx;
    float band = smoothstep(0.5 - u_p.x * 0.2, 0.5 - u_p.x * 0.2 - aa * 2.0, abs(g.y));
    col = ink * (0.72 + 0.4 * (1.0 - abs(g.y) * 2.0)) * (0.82 + 0.3 * smoothstep(0.5, 0.2, abs(g.x)));
    col = mix(ink * 0.4, col, band);
  }
  o = over(bg, clamp(col, 0.0, 1.5), a);
  o = vec4(mix(raw(P), min(o.rgb, 1.0), u_q.y), mix(1.0, o.a, u_q.y));
}`,SHAPE=CELLS+`
float sdStar(vec2 p, float r) {
  const vec2 k1 = vec2(0.809016994, -0.587785252), k2 = vec2(-0.809016994, -0.587785252);
  p.x = abs(p.x);
  p -= 2.0 * max(dot(k1, p), 0.0) * k1;
  p -= 2.0 * max(dot(k2, p), 0.0) * k2;
  p.x = abs(p.x);
  p.y -= r;
  vec2 ba = vec2(-0.309016994, 0.951056516) * 0.45 * 2.2 - vec2(0.0, 1.0);
  float h = clamp(dot(p, ba) / dot(ba, ba), 0.0, r);
  return length(p - ba * h) * sign(p.y * ba.x - p.x * ba.y);
}
float sdHeart(vec2 p) {
  p.x = abs(p.x);
  if (p.y + p.x > 1.0) return sqrt(dot(p - vec2(0.25, 0.75), p - vec2(0.25, 0.75))) - 0.35355339;
  return sqrt(min(dot(p - vec2(0.0, 1.0), p - vec2(0.0, 1.0)), dot(p - 0.5 * max(p.x + p.y, 0.0), p - 0.5 * max(p.x + p.y, 0.0)))) * sign(p.x - p.y);
}
float sdSeg(vec2 p, vec2 a, vec2 b) { vec2 pa = p - a, ba = b - a; return length(pa - ba * clamp(dot(pa, ba) / dot(ba, ba), 0.0, 1.0)); }
vec3 pure(vec3 c) { return u_cmode == 0 ? mix(c, c / max(max(c.r, max(c.g, c.b)), 0.18), 0.85) : c; }
void main() {
  vec2 P = P0();
  float s = max(u_size, 2.0);
  int k = u_kind;
  vec2 grid = ceil(u_res / s);
  vec4 bg = backdrop(P);
  float aa = 1.0 / s + u_q.x * 0.12;
  if (k == 13) {
    // Pointillism: overlapping dabs of paint, each the picture's color where it lands.
    vec2 q = turnIn(P) / s;
    vec2 n = floor(q);
    float top = -1.0;
    vec3 col = bg.rgb;
    float a = 0.0;
    for (int j = -1; j <= 1; j++) for (int i = -1; i <= 1; i++) {
      vec2 c = n + vec2(float(i), float(j));
      vec2 pt = c + 0.5 + (hash2(c + u_q.w * 3.7) - 0.5) * 0.9;
      float rr = (0.45 + 0.5 * hash(c + 5.0)) * u_p.x;
      float d = length(q - pt) - rr;
      float pr = hash(c + 11.0);
      if (d < 0.0 && pr > top) {
        top = pr;
        vec2 pp = turnOut(pt * s);
        vec3 pc = srcLod(clamp(pp, vec2(0.5), u_res - 0.5), lodOf(s * 0.7));
        pc *= 1.0 + u_p.z * 0.5 * (hash(c + 21.0) - 0.5);
        col = inkOf(pc, luma(pc)) * (1.0 + 0.12 * smoothstep(0.0, -rr, d));
        a = smoothstep(0.0, -aa, d);
      }
    }
    o = over(bg, col, a);
    o = vec4(mix(raw(P), o.rgb, u_q.y), mix(1.0, o.a, u_q.y));
    return;
  }
  if (k == 16) cellHex(P, s);
  else cellSq(P, vec2(s), k == 18 ? 0.5 : 0.0);
  float v;
  vec3 cc = cellColor(s, grid, v);
  vec3 ink = pure(inkOf(cc, v));
  vec2 f = g_f;
  float lo = clamp(u_p.y, 0.0, 1.0);
  float t = mix(lo, 1.0, v);
  float big = u_p.x;
  float d = 1.0;
  if (k == 0 || k == 16) d = length(f) - 0.5 * big * sqrt(t);
  else if (k == 1) d = max(abs(f.x), abs(f.y)) - 0.5 * big * sqrt(t);
  else if (k == 2) d = (abs(f.x) + abs(f.y)) * 0.7071 - 0.5 * big * sqrt(t) * 0.75;
  else if (k == 3 || k == 4) {
    vec2 g = k == 4 ? rot(PI * 0.25) * f : f;
    float arm = 0.46 * big, w = (0.03 + 0.2 * t) * big;
    d = min(max(abs(g.x) - arm, abs(g.y) - w), max(abs(g.y) - arm, abs(g.x) - w));
  } else if (k == 5) d = abs(length(f) - 0.33 * big) - (0.02 + 0.15 * t) * big;
  else if (k == 6) d = sdStar(f, 0.5 * big * sqrt(t));
  else if (k == 7) { float sc = max(0.5 * big * sqrt(t) * 1.7, 1e-3); d = sdHeart(vec2(f.x, -f.y) / sc + vec2(0.0, 0.55)) * sc; }
  else if (k == 8) { float r = 0.5 * big * sqrt(t); vec2 g = f; g.y += r * 0.25; d = max(abs(g.x) * 0.866 + g.y * 0.5, -g.y) - r * 0.5; }
  else if (k == 9 || k == 11) {
    // Lines: one per cell, as wide as the light, running on from cell to cell.
    float across = k == 9 ? f.x : f.y;
    d = abs(across) - 0.5 * big * t;
  } else if (k == 10) d = abs(f.x + f.y) * 0.7071 - (0.03 + 0.3 * t) * big * 0.7;
  else if (k == 12) {
    // Braille: eight dots a cell, each raised where the picture is light enough there.
    vec2 g = (f + 0.5) * vec2(1.0, 1.0);
    vec2 pad = vec2(0.14, 0.08);
    vec2 u = (g - pad) / (1.0 - 2.0 * pad);
    vec2 sub = floor(u * vec2(2.0, 4.0));
    vec2 sf = fract(u * vec2(2.0, 4.0)) - 0.5;
    float inC = step(0.0, u.x) * step(u.x, 1.0) * step(0.0, u.y) * step(u.y, 1.0);
    vec2 dotP = turnOut((g_id + (pad + (sub + 0.5) / vec2(2.0, 4.0) * (1.0 - 2.0 * pad))) * s);
    float lv = luma(srcLod(clamp(dotP, vec2(0.5), u_res - 0.5), lodOf(s * 0.3)));
    lv = animV(g_id, grid, lv);
    float on = step(bayer4(g_id * vec2(2.0, 4.0) + sub) * mix(1.0, 0.0, 0.0), lv * (1.0 + u_p.z) - u_p.z * 0.5 + (lo - 0.0) * 0.0);
    float rr = 0.36 * big;
    d = mix(1.0, (length(sf * vec2(1.0, 1.0)) - rr) * 0.25, on * inC);
    ink = pure(inkOf(cc, lv));
  } else if (k == 14) {
    // Truchet: two quarter circles a cell, turned by chance, drawn as heavy as the light.
    vec2 g = hash(g_id + u_q.w * 4.3) < 0.5 ? f : vec2(-f.x, f.y);
    float w = (0.03 + 0.2 * t) * big;
    d = min(abs(length(g - vec2(-0.5, -0.5)) - 0.5), abs(length(g - vec2(0.5, 0.5)) - 0.5)) - w;
  } else if (k == 15) {
    // Targets: rings round the middle of each cell, more of them filled where it is light.
    float n = max(1.0, floor(u_p.z + 0.5));
    float r = length(f) * 2.0;
    float ring = abs(fract(r * n + 0.5) - 0.5) / n;
    d = max(ring - 0.5 * t / n * big, r - 1.0) * 0.5;
  } else if (k == 17) {
    // Strokes: a short line in each cell, lying along the edges of things.
    float e = s * 0.9, l2 = lodOf(s * 0.8);
    float gx = luma(srcLod(g_ctr + vec2(e, 0.0), l2)) - luma(srcLod(g_ctr - vec2(e, 0.0), l2));
    float gy = luma(srcLod(g_ctr + vec2(0.0, e), l2)) - luma(srcLod(g_ctr - vec2(0.0, e), l2));
    float ang = length(vec2(gx, gy)) > 0.01 ? atan(gy, gx) + PI * 0.5 : PI * 0.25 + (hash(g_id) - 0.5) * u_p.z;
    vec2 dir = vec2(cos(ang), sin(ang)) * 0.46 * big;
    d = sdSeg(f, -dir, dir) - (0.025 + 0.16 * t);
  } else {
    // Pills: round-ended bars in staggered rows, as long as the light.
    float half_ = 0.46 * big * t;
    d = sdSeg(f, vec2(-half_, 0.0), vec2(half_, 0.0)) - 0.2 * big;
  }
  float a = smoothstep(aa, -aa, d);
  // A dot gets a little shading of its own when asked (u_p.w): a bead of ink, not a flat disc.
  vec3 col = ink * (1.0 + u_p.w * 0.6 * clamp(-d * 3.0, 0.0, 1.0) * (-(f.x + f.y)));
  o = over(bg, col, a);
  o = vec4(mix(raw(P), o.rgb, u_q.y), mix(1.0, o.a, u_q.y));
}`,LINE=`
float screenDot(vec2 P, float ang, float s, int ch) {
  vec2 q = rot(ang) * (P - u_res * 0.5) / s;
  vec2 id = floor(q) + 0.5;
  vec2 c = rot(-ang) * (id * s) + u_res * 0.5;
  vec3 col = srcLod(clamp(c, vec2(0.5), u_res - 0.5), lodOf(s));
  float kk = 1.0 - max(col.r, max(col.g, col.b));
  float amt = ch == 3 ? kk : (1.0 - col[ch] - kk) / max(1.0 - kk, 1e-3);
  float r = 0.5 * u_p.x * sqrt(clamp(amt, 0.0, 1.0)) * 1.25;
  return smoothstep(1.0 / s + u_q.x * 0.1, -1.0 / s - u_q.x * 0.1, length(q - id) - r);
}
float lineT(vec2 P, vec2 n, float s, out float u, out vec3 col) {
  u = dot(P - u_res * 0.5, n) / s;
  vec2 Pc = P - (fract(u) - 0.5) * s * n;
  col = srcLod(clamp(Pc, vec2(0.5), u_res - 0.5), lodOf(s * 0.6));
  return luma(col);
}
void main() {
  vec2 P = P0();
  float s = max(u_size, 2.0);
  int k = u_kind;
  vec4 bg = backdrop(P);
  float aa = 1.0 / s + u_q.x * 0.1;
  float ang = u_q.z;
  vec2 n = vec2(-sin(ang), cos(ang));
  vec2 along = vec2(cos(ang), sin(ang));
  vec3 here = src(P);
  float a = 0.0;
  vec3 ink = u_ink;
  if (k == 0) {
    // CMYK: four screens of dots at the printer's angles, cyan, magenta, yellow and black on paper.
    vec3 c = u_paper;
    c *= mix(vec3(1.0), vec3(0.0, 0.68, 0.94), screenDot(P, ang + 0.2618, s, 0));
    c *= mix(vec3(1.0), vec3(0.93, 0.0, 0.55), screenDot(P, ang + 1.309, s, 1));
    c *= mix(vec3(1.0), vec3(1.0, 0.95, 0.0), screenDot(P, ang, s, 2));
    c *= mix(vec3(1.0), vec3(0.12), screenDot(P, ang + 0.7854, s, 3) * u_p.y);
    o = vec4(mix(raw(P), c, u_q.y), 1.0);
    return;
  }
  float u; vec3 lc;
  if (k == 1) {
    float t = lineT(P, n, s, u, lc);
    a = smoothstep(aa, -aa, abs(fract(u) - 0.5) - 0.5 * u_p.x * t);
    ink = inkOf(lc, t);
  } else if (k == 2) {
    // Crosshatch: a set of lines for each step of darkness, each at its own angle.
    float t = luma(srcLod(P, lodOf(s * 0.5)));
    float w = 0.06 + 0.16 * u_p.x;
    int levels = int(clamp(u_p.y, 1.0, 4.0) + 0.5);
    for (int i = 0; i < 4; i++) {
      if (i >= levels) break;
      float th = 1.0 - (float(i) + 1.0) / (float(levels) + 1.0);
      float aL = ang + float(i) * (i == 1 ? PI * 0.5 : PI * 0.25) + (i == 3 ? PI * 0.5 : 0.0);
      float uu = dot(P - u_res * 0.5, vec2(-sin(aL), cos(aL))) / s + float(i) * 0.37;
      float ln = smoothstep(aa, -aa, abs(fract(uu) - 0.5) - w);
      a = max(a, ln * smoothstep(th + 0.08, th - 0.08, 1.0 - t));
    }
    ink = inkOf(here, t);
  } else if (k == 3) {
    // Engraving: lines that swell with the light and wave a little, like a banknote.
    float wob = u_p.y * 0.6 * sin(dot(P, along) / s * (0.4 + u_p.z) + fbm(P / s * 0.35) * 4.0 * u_p.w);
    vec2 Pw = P + n * wob * s;
    float t = lineT(Pw, n, s, u, lc);
    a = smoothstep(aa, -aa, abs(fract(u) - 0.5) - 0.5 * u_p.x * t);
    ink = inkOf(lc, t);
  } else if (k == 4) {
    // Ridge lines: each line is lifted where the picture is light, and hides the lines behind it.
    vec2 Pr = rot(ang) * (P - u_res * 0.5) + u_res * 0.5;
    float row = floor(Pr.y / s);
    float lift = u_p.y * s * 4.0;
    float w = max(0.7, u_p.x * s * 0.16);
    // From the nearest line (lowest on the page) back: on a line it is drawn; below one, hidden.
    for (int i = 5; i >= -1; i--) {
      float y0 = (row + float(i) + 0.5) * s;
      vec2 Ps = rot(-ang) * (vec2(Pr.x, y0) - u_res * 0.5) + u_res * 0.5;
      float t = luma(srcLod(clamp(Ps, vec2(0.5), u_res - 0.5), lodOf(s * 0.5)));
      float dd = Pr.y - (y0 - t * lift);
      if (abs(dd) < w) { a = smoothstep(w, max(w - 1.2, 0.0), abs(dd)); break; }
      if (dd > 0.0 && u_p.z > 0.5) break;
    }
    ink = inkOf(here, luma(here));
  } else if (k == 5 || k == 6 || k == 7) {
    vec2 c = (vec2(u_p.z, u_p.w) - 0.5) * u_res + u_res * 0.5;
    vec2 d = P - c;
    float r = length(d), th = atan(d.y, d.x);
    // A spiral, rings, or rays: one long line, as wide as the light under it.
    float uu = k == 5 ? r / s - th / TAU : k == 6 ? r / s : th / TAU * floor(TAU * 60.0 / s * (0.4 + u_p.y)) ;
    float t = luma(srcLod(P, lodOf(s * 0.5)));
    float thin = k == 7 ? clamp(r / (min(u_res.x, u_res.y) * 0.5), 0.15, 1.0) : 1.0;
    a = smoothstep(aa / thin, -aa / thin, abs(fract(uu) - 0.5) - 0.5 * u_p.x * t);
    ink = inkOf(here, t);
  } else if (k == 8) {
    // Waves: every line a wave that swings wider where the picture is light.
    vec2 Pr = rot(ang) * (P - u_res * 0.5) + u_res * 0.5;
    float row = floor(Pr.y / s);
    float w = max(0.6, u_p.x * s * 0.14);
    for (int i = -1; i <= 1; i++) {
      float y0 = (row + float(i) + 0.5) * s;
      vec2 Ps = rot(-ang) * (vec2(Pr.x, y0) - u_res * 0.5) + u_res * 0.5;
      float t = luma(srcLod(clamp(Ps, vec2(0.5), u_res - 0.5), lodOf(s * 0.5)));
      float amp = t * s * 0.5 * u_p.y;
      float fr = TAU / (s * (0.25 + 1.5 * u_p.z));
      float yl = y0 + amp * sin(Pr.x * fr);
      // The line's distance, allowing for how steep the wave is there.
      float slope = amp * fr * cos(Pr.x * fr);
      float dd = abs(Pr.y - yl) / sqrt(1.0 + slope * slope);
      a = max(a, smoothstep(w + 0.6, max(w - 0.6, 0.0), dd));
    }
    ink = inkOf(here, luma(here));
  } else if (k == 9) {
    // Stipple: fine dots scattered evenly, more of them where it is light.
    vec2 q = rot(ang) * P / (s * 0.5);
    vec2 id = floor(q);
    float t = luma(srcLod(P, lodOf(s * 0.5)));
    for (int j = -1; j <= 1; j++) for (int i = -1; i <= 1; i++) {
      vec2 c = id + vec2(float(i), float(j));
      float th = hash(c + u_q.w * 3.1);
      vec2 pt = c + 0.5 + (hash2(c + 9.0) - 0.5) * 0.9;
      vec2 pp = rot(-ang) * (pt * s * 0.5);
      float tt = luma(srcLod(clamp(pp, vec2(0.5), u_res - 0.5), lodOf(s * 0.5)));
      float on = step(th, tt * (0.25 + 0.9 * u_p.y));
      a = max(a, on * smoothstep(aa * 2.0, -aa * 2.0, length(q - pt) - 0.5 * u_p.x * (0.6 + 0.5 * hash(c + 3.0))));
    }
    ink = inkOf(here, t);
  } else if (k == 10) {
    // Mezzotint: grain, kept where the picture is lighter than the grain.
    float g = max(1.0, s * 0.25);
    vec2 q = floor(P / g);
    float nz = mix(hash(q + u_q.w), vnoise(P / g * 0.5 + 7.0), u_p.y * 0.6);
    float t = luma(srcLod(P, lodOf(g)));
    a = smoothstep(-0.02 - u_q.x * 0.3, 0.02 + u_q.x * 0.3, t * (0.5 + u_p.x) - nz);
    ink = inkOf(here, t);
  } else if (k == 11) {
    // Contour lines: the picture's light as heights on a map.
    float lod = lodOf(s * (0.3 + u_p.z));
    float t = luma(srcLod(P, lod));
    float levels = 4.0 + 20.0 * u_p.y;
    float fz = t * levels;
    float gx = luma(srcLod(P + vec2(1.5, 0.0), lod)) - luma(srcLod(P - vec2(1.5, 0.0), lod));
    float gy = luma(srcLod(P + vec2(0.0, 1.5), lod)) - luma(srcLod(P - vec2(0.0, 1.5), lod));
    float grad = max(length(vec2(gx, gy)) / 3.0 * levels, 1e-4);
    float dist = abs(fract(fz + 0.5) - 0.5) / grad;
    a = smoothstep(u_p.x * 2.4 * u_px + 1.0, u_p.x * 2.4 * u_px, dist);
    ink = inkOf(here, t);
    if (u_p.w > 0.0) bg = vec4(mix(bg.rgb, inkOf(here, floor(fz) / levels) , u_p.w), bg.a);
  } else if (k == 12) {
    // Two inks: the darks in one, the middles in the other, each a screen of its own, printed a hair apart.
    vec2 sh = vec2(cos(u_q.w), sin(u_q.w)) * u_p.z * s * 0.6;
    float t1; vec3 c1;
    float u1; t1 = lineT(P, n, s, u1, c1);
    vec2 q2 = rot(ang + 1.047) * (P + sh - u_res * 0.5) / s;
    vec2 id2 = floor(q2) + 0.5;
    vec2 cP = rot(-ang - 1.047) * (id2 * s) + u_res * 0.5 - sh;
    float t2 = luma(srcLod(clamp(cP, vec2(0.5), u_res - 0.5), lodOf(s)));
    float a1 = smoothstep(aa, -aa, abs(fract(u1) - 0.5) - 0.5 * u_p.x * smoothstep(0.75, 0.1, t1));
    float a2 = smoothstep(aa, -aa, length(q2 - id2) - 0.62 * u_p.y * sqrt(clamp(1.0 - abs(t2 - 0.55) * 2.2, 0.0, 1.0)));
    float gr = 1.0 - u_p.w * 0.5 * (hash(floor(P / max(1.0, u_px * 1.5))) );
    vec3 c = u_paper;
    c = mix(c, c * u_ink2, a2 * gr);
    c = mix(c, c * u_ink, a1 * gr);
    o = vec4(mix(raw(P), c, u_q.y), 1.0);
    return;
  } else {
    // Woodcut: bold cut lines that swell into solid black, with a rough, hand-cut edge.
    float rough = (fbm(P / s * 0.9) - 0.5) * u_p.y * 0.9;
    float t = lineT(P + n * rough * s, n, s, u, lc);
    float cut = smoothstep(0.62, 0.2, t + rough * 0.3);
    float w = 0.5 * clamp(u_p.x * (1.0 - t) * 1.5, 0.0, 1.05);
    a = max(smoothstep(aa, -aa, abs(fract(u) - 0.5) - w), cut * step(t, 0.28 + rough * 0.2));
    ink = inkOf(lc, 1.0 - t);
  }
  o = over(bg, ink, a);
  o = vec4(mix(raw(P), o.rgb, u_q.y), mix(1.0, o.a, u_q.y));
}`,EDGES=`
vec2 slope(vec2 P, float n) {
  float lod = lodOf(n);
  float d = max(1.0, n);
  float tl = luma(srcLod(P + vec2(-d, -d), lod)), tc = luma(srcLod(P + vec2(0.0, -d), lod)), tr = luma(srcLod(P + vec2(d, -d), lod));
  float ml = luma(srcLod(P + vec2(-d, 0.0), lod)), mr = luma(srcLod(P + vec2(d, 0.0), lod));
  float bl = luma(srcLod(P + vec2(-d, d), lod)), bc = luma(srcLod(P + vec2(0.0, d), lod)), br = luma(srcLod(P + vec2(d, d), lod));
  return vec2((tr + 2.0 * mr + br) - (tl + 2.0 * ml + bl), (bl + 2.0 * bc + br) - (tl + 2.0 * tc + tr));
}
`,EDGE=EDGES+`
void main() {
  vec2 P = P0();
  int k = u_kind;
  float n = max(1.0, u_size * 0.25);
  vec3 c = src(P);
  float t = luma(c);
  vec2 g = slope(P, n);
  float e = length(g);
  vec3 col = c;
  float al = 1.0;
  vec4 bg = backdrop(P);
  float line = smoothstep(0.12, 0.5, e * (0.6 + 2.4 * u_p.x));
  if (k == 0) {
    // Pencil: grey lines along the edges, slanted hatching in the darks, the tooth of the paper.
    float h1 = abs(fract(dot(P, vec2(0.7071, -0.7071)) / max(2.5 * u_px, 2.0) / 1.6) - 0.5);
    float h2 = abs(fract(dot(P, vec2(0.7071, 0.7071)) / max(2.5 * u_px, 2.0) / 1.6) - 0.5);
    float hatch = smoothstep(0.25, 0.0, h1) * smoothstep(0.62, 0.3, t) + smoothstep(0.25, 0.0, h2) * smoothstep(0.36, 0.12, t);
    float tooth = 0.75 + 0.5 * fbm(P / max(u_px, 0.5) * 0.9);
    float dark = clamp(line * 0.95 + hatch * u_p.y * 0.6, 0.0, 1.0) * mix(1.0, tooth, u_p.z);
    col = mix(bg.rgb, inkOf(c, 1.0 - t), dark);
    al = max(bg.a, dark);
  } else if (k == 1 || k == 14) {
    // Ink: black lines, and the darkest parts filled in. Line drawing: the lines alone.
    float fill = k == 1 ? smoothstep(u_p.y * 0.6 + 0.03, u_p.y * 0.6 - 0.03, t) : 0.0;
    float dark = max(smoothstep(0.35, 0.6, line), fill);
    col = mix(bg.rgb, inkOf(c, 1.0 - t), dark);
    al = max(bg.a, dark);
  } else if (k == 2 || k == 11) {
    // Comic: flat colors in a few steps, black outlines, dots in the shadows. Cartoon: no dots.
    vec3 sm = srcLod(P, lodOf(u_size * 0.4));
    float lv = max(2.0, floor(u_p.y + 0.5));
    // Steps of light, with the color kept, so skin stays skin instead of breaking into odd hues.
    float sl = luma(sm);
    float ql = (floor(sl * lv) + 0.5) / lv;
    vec3 flat_ = clamp(sm * (ql / max(sl, 0.04)), 0.0, 1.0);
    flat_ = u_cmode == 0 ? flat_ : inkOf(flat_, ql);
    if (k == 2) {
      float ds = max(4.0, u_size * 0.55);
      vec2 q = rot(0.7854) * P / ds;
      float dots = smoothstep(0.0, 0.08, length(fract(q) - 0.5) - 0.42 * sqrt(clamp(1.0 - luma(sm) * 1.6, 0.0, 1.0)));
      flat_ *= mix(1.0, 0.55 + 0.45 * dots, u_p.z);
    }
    col = mix(flat_, vec3(0.04), smoothstep(0.3, 0.6, line));
  } else if (k == 3) {
    // Neon: the edges as glowing tubes on the dark.
    vec2 g2 = slope(P, n * 3.0);
    float glow = smoothstep(0.05, 0.9, length(g2) * (0.6 + 2.4 * u_p.x));
    vec3 hue = u_cmode == 0 ? c / max(max(c.r, max(c.g, c.b)), 0.2) : inkOf(c, clamp(e * 2.0, 0.0, 1.0));
    col = bg.rgb + hue * (smoothstep(0.2, 0.7, line) * 1.3 + glow * u_p.y * 0.9) + vec3(1.0) * smoothstep(0.6, 1.0, line) * 0.5;
    al = 1.0;
  } else if (k == 4) {
    // Blueprint: white lines on blue, over a drawing grid.
    float gs = max(12.0, u_size * 3.0);
    vec2 gq = abs(fract(P / gs) - 0.5);
    vec2 gq5 = abs(fract(P / (gs * 5.0)) - 0.5);
    float grid = smoothstep(0.5 - 0.6 / gs, 0.5, max(gq.x, gq.y)) * 0.35 + smoothstep(0.5 - 0.25 / gs, 0.5, max(gq5.x, gq5.y)) * 0.5;
    col = u_paper * (0.9 + 0.2 * fbm(P / max(u_px, 0.5) * 0.02) ) + u_ink * (grid * u_p.y * 0.5 + smoothstep(0.25, 0.6, line) + u_p.z * 0.35 * t);
  } else if (k == 5) {
    // Emboss: pressed into the surface, lit from one side.
    vec2 dir = vec2(cos(u_q.z), sin(u_q.z));
    float d = dot(g, dir) * (0.5 + 2.5 * u_p.x);
    vec3 base = mix(vec3(0.5), c, u_p.y);
    col = clamp(base + d, 0.0, 1.0);
  } else if (k == 6) {
    // Chrome: the picture's light as the shape of polished metal, mirroring a sky and a floor.
    float sm = luma(srcLod(P, lodOf(u_size * (0.3 + 1.5 * u_p.y))));
    float y = 0.5 + 0.5 * sin((sm * (1.2 + 3.0 * u_p.x) + 0.1) * TAU);
    vec3 sky = mix(vec3(0.97, 0.98, 1.0), vec3(0.2, 0.36, 0.72), smoothstep(0.5, 1.0, y));
    vec3 floor_ = mix(vec3(0.74, 0.64, 0.54), vec3(0.04, 0.035, 0.05), smoothstep(0.5, 0.05, y));
    col = mix(floor_, sky, smoothstep(0.46, 0.54, y));
    vec2 gg = slope(P, n * 2.0);
    col += smoothstep(0.25, 0.9, length(gg) * 2.0) * 0.25;
    col = mix(col, col * (c / max(luma(c), 0.1)), u_p.z);
  } else if (k == 7 || k == 8) {
    // Linocut: two colors with a rough, hand-cut edge. Stamp: the same, clean.
    float rough = k == 7 ? (fbm(P / max(u_size * 0.6, 2.0)) - 0.5) * u_p.z * 0.5 : 0.0;
    float sm = luma(srcLod(P, lodOf(u_size * 0.15 * (1.0 + 3.0 * u_q.x))));
    float on = smoothstep(u_p.y - 0.02, u_p.y + 0.02, sm + rough + line * (k == 7 ? -0.15 : 0.0) * u_p.x);
    col = mix(u_ink, bg.rgb, on);
    al = max(bg.a, 1.0 - on);
  } else if (k == 9) {
    // Photocopy: black and white, burnt out, with the toner's specks and streaks.
    float sm = luma(srcLod(P, lodOf(u_size * 0.1)));
    float v = smoothstep(u_p.y - 0.18, u_p.y + 0.18, sm - line * 0.25 * u_p.x);
    float speck = step(1.0 - 0.02 * u_p.z, hash(floor(P / max(u_px * 1.5, 1.0)) + u_q.w));
    float streak = 0.06 * u_p.z * (vnoise(vec2(P.x / max(u_px, 0.5) * 0.05, 3.0)) - 0.5);
    v = clamp(v + streak - speck * 0.8 + (hash(P + 3.0) - 0.5) * 0.12 * u_p.z, 0.0, 1.0);
    col = mix(u_ink, u_paper, v);
  } else if (k == 10) {
    // Chalk: dusty lines on a board.
    float dust = fbm(P / max(u_px, 0.5) * 0.35);
    float ch = smoothstep(0.2, 0.6, line) * (0.55 + 0.6 * dust) + u_p.y * 0.25 * t * dust;
    col = u_paper * (0.9 + 0.2 * fbm(P / max(u_px, 0.5) * 0.02)) + u_ink * ch + u_ink * 0.04 * u_p.z * dust;
  } else if (k == 12) {
    // Charcoal: soft, smudged darks and rough lines on toothy paper.
    float sm = luma(srcLod(P, lodOf(u_size * 0.5)));
    float tooth = fbm(P / max(u_px, 0.5) * 0.8);
    float dark = clamp((1.0 - sm) * (0.4 + u_p.y) * (0.55 + 0.9 * tooth) + line * 0.8, 0.0, 1.0);
    dark = smoothstep(0.15, 0.95, dark);
    col = mix(bg.rgb, u_ink, dark * (0.8 + 0.2 * u_p.z));
    al = max(bg.a, dark);
  } else {
    // X-ray: the picture turned inside out, cold, its edges glowing.
    float v = pow(1.0 - t, 1.0 + u_p.y) + line * 0.5;
    col = mix(u_paper, u_ink, clamp(v, 0.0, 1.0));
  }
  o = vec4(mix(raw(P), clamp(col, 0.0, 1.0), u_q.y), mix(1.0, al, u_q.y));
}`,TONE=`
uniform vec4 u_aura;       // Aura: the shape's middle (across, down, 0..1) and how far it spreads each way
uniform vec4 u_aura2;      // Aura: how far apart in light the shape and its ground are; 1 when the shape is a mask (u_shape); the mask's size
uniform vec4 u_aura3;      // Aura: how far the light spills outside the shape, how softly that ends, how deep it burns inside, how it moves (0 sways, 1 orbits, 2 pulses, 3 sweeps)
uniform vec4 u_aura4;      // Aura: how many sparks leave the lit edge
uniform sampler2D u_shape; // Aura: the subject as a mask (1 inside), found for the picture
// The mask under a blur about r pixels wide, as lumSoft reads the picture.
float shapeSoft(vec2 P, float r) {
  float k = u_aura2.z / u_res.x;
  float lod = max(0.0, log2(max(r * k, 1.0) * 0.5));
  vec2 o = vec2(max(r, 1.0) * 0.5) / u_res;
  vec2 uv = P / u_res;
  return (textureLod(u_shape, uv, lod).r * 2.0 + textureLod(u_shape, uv + o, lod).r + textureLod(u_shape, uv - o, lod).r
    + textureLod(u_shape, uv + vec2(o.x, -o.y), lod).r + textureLod(u_shape, uv + vec2(-o.x, o.y), lod).r) / 6.0;
}
// The picture's light under a blur about r pixels wide: five taps of a small copy, which is smooth
// where one tap of it shows its squares.
float lumSoft(vec2 P, float r) {
  float lod = lodOf(max(r, 1.0) * 0.5);
  vec2 o = vec2(max(r, 1.0) * 0.5);
  vec2 lo = vec2(0.5), hi = u_res - 0.5;
  return (luma(srcLod(clamp(P, lo, hi), lod)) * 2.0 + luma(srcLod(clamp(P + o, lo, hi), lod)) + luma(srcLod(clamp(P - o, lo, hi), lod))
    + luma(srcLod(clamp(P + vec2(o.x, -o.y), lo, hi), lod)) + luma(srcLod(clamp(P + vec2(-o.x, o.y), lo, hi), lod))) / 6.0;
}
vec3 hsv(float h, float s, float v) { vec3 k = abs(fract(h + vec3(0.0, 2.0 / 3.0, 1.0 / 3.0)) * 6.0 - 3.0) - 1.0; return v * mix(vec3(1.0), clamp(k, 0.0, 1.0), s); }
void main() {
  vec2 P = P0();
  int k = u_kind;
  vec3 c = src(P);
  float t = luma(c);
  vec3 col = c;
  if (k == 0) {
    float n = max(2.0, floor(u_p.x + 0.5));
    vec3 sm = mix(c, srcLod(P, lodOf(u_size * 0.3)), u_p.y);
    col = floor(sm * (n - 1.0) + 0.5) / (n - 1.0);
    col = u_cmode == 0 ? col : inkOf(col, floor(luma(sm) * (n - 1.0) + 0.5) / (n - 1.0));
  } else if (k == 1) {
    // Duotone and tritone: where the change from shadow to light falls (u_r.x).
    col = mix(u_paper, u_ink, smoothstep(0.0, 1.0, (t - u_r.x) * (1.0 + u_p.x * 3.0) + 0.5));
  } else if (k == 2) {
    float v = clamp((t - u_r.x) * (1.0 + u_p.x * 2.0) + 0.5, 0.0, 1.0);
    col = v < 0.5 ? mix(u_paper, u_ink2, v * 2.0) : mix(u_ink2, u_ink, v * 2.0 - 1.0);
  } else if (k == 3) {
    float v = clamp((t - 0.5) * (1.0 + u_p.x * 2.0) + 0.5 + u_p.y, 0.0, 1.0);
    if (u_p.z > 0.0) { float n = mix(24.0, 3.0, u_p.z); v = floor(v * n + 0.5) / n; }
    col = texture(u_map, vec2(clamp(v, 0.002, 0.998), 0.5)).rgb;
  } else if (k == 4) {
    // Night vision: green phosphor, grain, scan lines and a round lens.
    float fr = lticks(24.0);
    float v = pow(t, 0.8) * (1.0 + u_p.x) + (hash(P + fr * 17.0) - 0.5) * 0.25 * u_p.y;
    v *= 0.85 + 0.15 * sin(P.y / max(u_px * 1.5, 1.0) * PI);
    vec2 q = (P - u_res * 0.5) / (min(u_res.x, u_res.y) * 0.5);
    v *= smoothstep(1.25, 0.55, length(q)) * mix(1.0, smoothstep(1.02, 0.98, length(q)), u_p.z);
    col = u_ink * v + mix(u_ink, vec3(1.0), 0.6) * pow(clamp(v, 0.0, 1.0), 4.0) * 0.5;
  } else if (k == 5) {
    float th = u_p.x;
    col = mix(c, 1.0 - c, step(vec3(th), c));
    col = mix(vec3(luma(col)), col, 1.0 + u_p.y);
  } else if (k == 6) {
    // Infrared film: leaves turn white and pink, skies go dark.
    vec3 ir = vec3(c.g * 1.4 + c.r * 0.2, c.r * 0.6 + c.b * 0.3, c.b * 0.9 + (1.0 - c.g) * 0.2);
    ir.r += smoothstep(0.1, 0.5, c.g - max(c.r, c.b) * 0.8) * 0.6;
    col = mix(c, ir, clamp(u_p.x, 0.0, 1.0));
    col = mix(col, vec3(luma(col)) * vec3(1.05, 0.92, 0.98), u_p.y);
  } else if (k == 7 || k == 8) {
    // Cyanotype: Prussian blue on cream paper. Old print: a brown tone, faded, with dark corners.
    float tooth = fbm(P / max(u_px, 0.5) * 0.5);
    float v = clamp((t - u_r.x) * (1.0 + u_p.x) + 0.5 + (tooth - 0.5) * 0.12 * u_p.y, 0.0, 1.0);
    col = mix(u_ink, u_paper, smoothstep(0.0, 1.0, v));
    col *= 0.94 + 0.12 * fbm(P / max(u_px, 0.5) * 0.03);
    if (k == 8) { vec2 q = P / u_res - 0.5; col *= 1.0 - u_p.z * 1.4 * dot(q, q); col = mix(col, vec3(luma(col)) + (u_paper - 0.5) * 0.25, 0.25); }
  } else if (k == 9) {
    // Pop art: the picture repeated in panels, each in two loud colors of its own.
    float n = max(1.0, floor(u_p.x + 0.5));
    vec2 q = P / u_res * n;
    vec2 id = floor(q);
    vec3 cc = src(fract(q) * u_res);
    float v = smoothstep(u_p.y - 0.06, u_p.y + 0.06, luma(cc));
    float v2 = smoothstep(u_p.y + 0.18, u_p.y + 0.3, luma(cc));
    float h = hash(id + u_q.w * 3.3);
    vec3 a = hsv(h, 0.85, 0.95), b = hsv(h + 0.45 + 0.2 * hash(id + 5.0), 0.9, 0.22), d = hsv(h + 0.18, 0.5, 1.0);
    col = mix(mix(b, a, v), d, v2 * u_p.z);
  } else if (k == 10) {
    // Oil film: rainbow bands that follow the light, like petrol on water.
    float lodv = lodOf(u_size * 0.5);
    float tv = luma(srcLod(P, lodv));
    float ph = tv * (2.0 + 10.0 * u_p.x) + fbm(P / (u_size * 4.0 + 8.0)) * 2.0 * u_p.z + lturns(0.05 * u_time.z) * step(0.5, u_time.y);
    vec3 film = hsv(ph, 0.75, 1.0);
    col = mix(c, c * 0.35 + film * (0.35 + 0.65 * t), u_p.y);
  } else if (k == 11) {
    // Heat tint: straw, bronze, violet and blue, as on heated steel.
    float v = clamp(t * (0.8 + u_p.x), 0.0, 1.0);
    vec3 a = vec3(0.86, 0.72, 0.36), b = vec3(0.55, 0.25, 0.5), d = vec3(0.15, 0.3, 0.75), f = vec3(0.75, 0.85, 0.95);
    col = v < 0.33 ? mix(d, b, v * 3.0) : v < 0.66 ? mix(b, a, v * 3.0 - 1.0) : mix(a, f, v * 3.0 - 2.0);
    float brush = 0.92 + 0.16 * vnoise(vec2(P.x / max(u_px, 0.5) * 0.02, P.y / max(u_px, 0.5) * 1.2));
    col *= mix(1.0, brush, u_p.y) * (0.55 + 0.6 * t);
  } else if (k == 12) {
    // Cross process: greens and yellows pushed, blues crushed, hard contrast.
    col = vec3(smoothstep(0.0, 1.0, c.r) * 1.05, smoothstep(-0.05, 0.95, c.g) * 1.08, mix(c.b, 0.25 + c.b * 0.5, 0.75));
    col = mix(c, col, clamp(u_p.x, 0.0, 1.0));
    col = (col - 0.5) * (1.0 + u_p.y * 0.6) + 0.5;
  } else if (k == 13) {
    // Bleach bypass: silver left in the film. Muted color, deep blacks.
    vec3 mixed = mix(c, vec3(t), 0.6 * u_p.x) ;
    col = mix(mixed, mixed * mixed * (3.0 - 2.0 * mixed), u_p.y);
    col = mix(col, col * vec3(0.96, 1.0, 1.04), 0.5);
  } else if (k == 14) {
    // Two-strip color: only red-orange and blue-green, as in the first color films.
    float warm = c.r, cold = (c.g + c.b) * 0.5;
    col = vec3(warm, mix(warm, cold, 0.6), cold);
    col = mix(c, col, clamp(u_p.x, 0.0, 1.0));
    col = mix(vec3(luma(col)), col, 1.0 + u_p.y * 0.6);
  } else if (k == 15) {
    col = nearestPal(mix(c, srcLod(P, lodOf(u_size * 0.3)), u_p.y));
  } else if (k == 17) {
    // Aura: the subject as a soft, out-of-focus dark shape on a plain ground, with a light behind
    // it that melts its edge. The light is not drawn as a thing of its own: where it reaches
    // (a soft field set at the shape's edge on the side "Light from" names; u_aura is the shape's
    // middle and spread), the shape heats up from its edge inward, and the heat is shown as color:
    // nearly white where the edge meets the ground, then the light's own color, then (u_r.z) round
    // the color wheel toward violet and blue, down into the shape's dark. Away from the light the
    // shape is plain and sharper. The shape is the picture's dark parts (or its light ones, u_p.z).
    float U = min(u_res.x, u_res.y);
    float sgn = u_p.z > 0.5 ? -1.0 : 1.0;
    float th = u_r.x;
    float span = max(u_aura2.x, 0.08);
    // How deep inside the shape this point is under a blur r wide: above 0 inside, below outside,
    // in units of the difference between the shape and its ground.
    #define IN_AT(r) (u_aura2.y > 0.5 ? (shapeSoft(P, (r)) - 0.5) * 2.0 : sgn * (th - lumSoft(P, (r))) * 2.0 / span)
    // Toward the bottom everything goes further out of focus and thins to a shadow (u_q.x).
    float low = u_q.x * smoothstep(1.0 - 0.9 * u_q.x - 0.05, 1.0, P.y / u_res.y);
    float soft = u_p.w;
    // How far inside the shape this point is (below 0: how far outside), in pixels, read from the
    // shape under four blurs: each tells the distance to the edge up to its own width.
    float e1 = U * (0.004 + 0.045 * soft) * (1.0 + 7.0 * low);
    float r2 = U * 0.03, r3 = U * 0.075, r4 = U * 0.17;
    float a1 = clamp(IN_AT(e1), -1.0, 1.0) * e1;
    float a2 = clamp(IN_AT(r2), -1.0, 1.0) * r2;
    float a3 = clamp(IN_AT(r3), -1.0, 1.0) * r3;
    float a4 = clamp(IN_AT(r4), -1.0, 1.0) * r4;
    float r1 = U * 0.008, r5 = U * 0.36;
    float a0 = clamp(IN_AT(r1), -1.0, 1.0) * r1;
    float a5 = clamp(IN_AT(r5), -1.0, 1.0) * r5;
    float din = max(max(a0, a2), max(a3, a4)), dout = max(max(max(-a0, -a2), max(-a3, -a4)), -a5);
    float sd = din > dout ? din : -dout;
    float body = smoothstep(-0.9, 0.9, a1 / e1);
    // (With the photo inside it the edge sits a little in, so none of what was behind it shows.)
    body = mix(body, smoothstep(U * 0.007, U * 0.018, sd), u_r.w);
    // Where the light reaches: a wide, soft field at the shape's edge on the side it comes from.
    // It sways along the edge, breathes, and is never quite even.
    float sp = max(u_time.z, 0.0);
    // How it moves (u_aura3.w): it sways along the edge, travels once round the shape, stays and
    // swells and fades, or swings wide from one side to the other. Whole turns per loop, all four.
    int mo = int(u_aura3.w + 0.5);
    float sway = sin(lang(0.5 * sp));
    float ang = u_q.z + (mo == 1 ? lang(0.5 * sp) : mo == 3 ? 1.25 * sway : mo == 2 ? 0.0 : 0.3 * sway);
    vec2 L = vec2(cos(ang), sin(ang));
    vec2 mid = u_aura.xy * u_res;
    vec2 reach = u_aura.zw * u_res * 1.7;
    vec2 at = mid + L * reach * 0.95;
    float Rl = max(max(reach.x, reach.y) * 0.5, U * 0.12) * (0.55 + 1.1 * u_p.x) * (1.0 + 0.06 * sin(lang(1.1 * sp)));
    vec2 dd = (P - at) / Rl;
    vec2 drift = 0.35 * vec2(cos(lang(0.5 * sp)), sin(lang(0.5 * sp)));
    float wob = fbm(P / U * 2.1 + u_q.w * 3.1 + drift);
    float wob2 = fbm(P / U * 3.0 + 7.7 + u_q.w * 1.7 - drift);
    float lit = exp(-dot(dd, dd) * 0.75) * (0.78 + 0.5 * wob);
    if (mo == 2) lit *= 0.22 + 0.78 * (0.5 - 0.5 * cos(lang(0.8 * sp)));
    // (None of it where the shape has faded away below.)
    lit = clamp(lit * u_p.y * (1.0 - low / max(u_q.x, 0.001) * step(0.001, u_q.x)), 0.0, 1.0);
    // Fine lines, as on a screen, break up the places where one color turns into the next (u_r.y).
    float ln = sin(P.y * 6.2832 / max(2.0, u_size * 0.28));
    // Heat: all of the light outside the edge, falling to none some way inside the shape; the
    // stronger the light, the further in it burns.
    // A thin band along most of the lit edge; at the light's heart it burns deep into the shape.
    float heart = smoothstep(0.55, 0.98, lit);
    // (As deep as the shape is large; a thin part, an arm or a strand, keeps a thin band.)
    float thick = smoothstep(-0.35, 0.5, a4 / r4);
    float deepest = clamp(0.7 * min(reach.x, reach.y), U * 0.06, U * 0.34);
    float pen = U * (0.005 + 0.022 * lit) + deepest * u_aura3.z * heart * heart * (0.25 + 1.3 * wob2) * mix(0.15, 1.0, thick);
    // (With a glow outside, the heat is level from the edge outward, so no bright line draws the
    // outline; without one it peaks just outside the edge.)
    float glowOn = smoothstep(0.0, 0.12, u_aura3.x);
    float fall = clamp((max(sd, -0.5 * pen * (1.0 - glowOn)) + 0.5 * pen) / (1.5 * pen), 0.0, 1.0);
    float T = min(1.0, lit * 1.35) * (1.0 - pow(fall, 1.9));
    // Outside the shape the light spills on (u_aura3.x: how far), cooling a little as it goes.
    // (How far out a point is, for this, is read from the three widest blurs together: smooth,
    // with no steps where one blur hands over to the next.)
    float far = max(0.0, -(a3 + a4 + a5) / 3.0);
    float reachOut = U * (0.004 + 0.3 * u_aura3.x * (0.3 + 0.7 * lit) * (0.7 + 0.6 * wob2));
    float q = clamp(far / reachOut, 0.0, 1.0);
    float Traw = T * mix(1.0, 0.45, q * q * (3.0 - 2.0 * q));
    // Out there it never cools to the dark colors: it keeps the light's own and thins instead.
    float outside = smoothstep(0.0, U * 0.004, -sd);
    T = mix(Traw, max(Traw, 0.5), outside);
    // (Where it dies into the shape it breaks into lines and grain, not a clean edge.)
    float grit = hash(floor(P / max(1.0, u_px * 1.5))) - 0.5;
    T = clamp(T + (ln * 0.09 + grit * 0.07) * u_r.y * 2.0 * smoothstep(0.0, 0.12, T) * (1.0 - T), 0.0, 1.0);
    // Its colors, hot to cold. The cold end goes round the wheel the short way toward violet.
    vec3 light = u_ink2;
    float mx = max(light.r, max(light.g, light.b)), mn = min(light.r, min(light.g, light.b));
    float dl = mx - mn;
    float lh = dl < 0.001 ? 0.0 : (mx == light.r ? fract((light.g - light.b) / dl / 6.0) : (mx == light.g ? ((light.b - light.r) / dl + 2.0) / 6.0 : ((light.r - light.g) / dl + 4.0) / 6.0));
    float ls = mx <= 0.0 ? 0.0 : dl / mx;
    float aim = (lh > 0.5 && lh < 0.8) ? 0.9 : 0.68;
    float dh = (fract(aim - lh + 0.5) - 0.5) * u_r.z;
    vec3 base = mix(u_ink, c, u_r.w);
    vec3 c1 = hsv(lh + dh, min(1.0, ls * 1.05 + 0.1), mx * 0.5);
    vec3 c2 = hsv(lh + dh * 0.68, min(1.0, ls * 1.05), mx * 0.74);
    vec3 c3 = hsv(lh + dh * 0.34, min(1.0, ls * 1.04), mx * 0.94);
    vec3 c4 = light;
    // (The hot end goes the other way round the wheel: orange toward yellow, blue toward cyan.)
    float hotw = dh < 0.0 ? 1.0 : -1.0;
    vec3 c5 = hsv(lh + hotw * 0.065 * u_r.z, ls * 0.9, max(mx, 0.97));
    vec3 c6 = mix(hsv(lh + hotw * 0.09 * u_r.z, ls * 0.45, 1.0), vec3(1.0, 0.99, 0.96), 0.45);
    vec3 heat = mix(base, mix(base, c1, 0.5), smoothstep(0.0, 0.1, T));
    heat = mix(heat, c1, smoothstep(0.08, 0.2, T));
    heat = mix(heat, c2, smoothstep(0.18, 0.32, T));
    heat = mix(heat, c3, smoothstep(0.3, 0.46, T));
    heat = mix(heat, c4, smoothstep(0.44, 0.62, T));
    heat = mix(heat, c5, smoothstep(0.62, 0.85, T));
    heat = mix(heat, c6, smoothstep(0.87, 1.0, T));
    // The ground: a touch darker toward the corners, and hazy with light close to the lit edge.
    vec2 vg = (P - u_res * 0.5) / U;
    vec3 ground = u_paper * (1.0 - 0.07 * smoothstep(0.25, 0.95, length(vg)));
    float dark = 1.0 - smoothstep(0.15, 0.5, luma(u_paper));
    vec3 hazec = mix(vec3(1.0, 0.99, 0.97), c5, 0.2 + 0.65 * dark);
    float around = smoothstep(-U * 0.17, -U * 0.01, sd);
    // (Its far side is tinted with the light's opposite color: orange gives a breath of blue.)
    vec3 cool = hsv(lh + 0.5, 0.45, 1.0);
    hazec = mix(hazec, cool, u_r.z * 0.45 * (1.0 - dark) * smoothstep(-U * 0.02, -U * 0.09, sd));
    ground = mix(ground, hazec, clamp(lit * lit * around * (0.7 + 0.1 * dark), 0.0, 1.0) * (1.0 - low / max(u_q.x, 0.001) * step(0.001, u_q.x)));
    // The shape over it: melting outward where the light is, itself away from it.
    float outw = U * (0.006 + 0.018 * lit + 0.05 * heart);
    float melt = smoothstep(-outw, min(0.35 * pen, U * 0.02), sd);
    float a = mix(body, melt, smoothstep(0.04, 0.45, lit) * (1.0 - 0.7 * u_r.w));
    // The spill: all there at the edge where the light is, gone at its reach; its feather
    // (u_aura3.y) is how much of the way out it spends fading.
    float fromq = 1.0 - (0.12 + 0.88 * u_aura3.y);
    float spill = smoothstep(0.03, 0.4, lit) * glowOn * (1.0 - smoothstep(fromq, 1.0, q)) * (1.0 - low / max(u_q.x, 0.001) * step(0.001, u_q.x));
    spill *= mix(1.0, pow(1.0 - q, 1.5), u_aura3.y) * mix(1.0, smoothstep(0.12, 0.5, Traw), outside);
    a = max(a, spill);
    a = clamp(a + ln * 0.22 * u_r.y * a * (1.0 - a) * 4.0, 0.0, 1.0);
    a *= 1.0 - 0.82 * smoothstep(0.0, max(u_q.x, 0.001), low);
    col = mix(ground, heat, a);
    // Sparks (u_aura4.x): small lights that leave the lit edge and drift outward from the shape's
    // middle, cooling as they go. They sit in rings round the middle that move out a whole number
    // of rings per loop, each ring's sparks the same again that many rings on, so the loop closes.
    if (u_aura4.x > 0.001) {
      float gs = U * 0.02;
      float rate = 4.8 * max(sp, 0.1);
      float per = u_loop > 0.0 ? max(floor(rate * u_loop + 0.5), 1.0) : 64.0;
      float shift = u_loop > 0.0 ? u_time.x * per / u_loop : u_time.x * rate;
      vec2 rel = P - mid;
      float rr = length(rel) / gs - shift;
      float lanes = 96.0;
      float th = (atan(rel.y, rel.x) / TAU + 0.5) * lanes;
      float glint = 0.0, halo = 0.0;
      for (int j = -1; j <= 1; j++) for (int i = -1; i <= 1; i++) {
        vec2 id = vec2(mod(floor(th) + float(i), lanes), mod(floor(rr) + float(j), per));
        float h = hash(id * 1.37 + u_q.w * 9.1 + 3.3);
        if (h > u_aura4.x * 0.42) continue;
        float h2 = hash(id + 17.7), h3 = hash(id.yx + 5.1);
        float tc = (floor(th) + float(i) + 0.2 + 0.6 * h2) / lanes * TAU - 3.14159265;
        float rc = (floor(rr) + float(j) + 0.2 + 0.6 * h3 + shift) * gs;
        float d = length(P - (mid + rc * vec2(cos(tc), sin(tc))));
        float size = gs * (0.1 + 0.17 * h2);
        float blink = 0.55 + 0.45 * sin(lang(2.0 * sp) * (1.0 + floor(h3 * 3.0)) + h * TAU);
        glint += smoothstep(size, size * 0.35, d) * blink;
        halo += exp(-d * d / (size * size * 9.0)) * blink;
      }
      // Only out past the lit edge, strongest close to it, gone at their reach.
      float where = smoothstep(0.06, 0.45, lit) * outside * (1.0 - smoothstep(0.0, U * 0.17, far)) * (1.0 - low / max(u_q.x, 0.001) * step(0.001, u_q.x));
      // (White over the glow; past it, pale on a dark ground and the light's deeper color on a light one.)
      vec3 sparkc = mix(mix(c3, mix(c6, c4, smoothstep(0.0, U * 0.12, far)), dark), vec3(1.0, 0.99, 0.95), smoothstep(0.25, 0.75, a));
      col = mix(col, sparkc, clamp((glint + 0.3 * halo) * where, 0.0, 1.0));
    }
    #undef IN_AT
  } else if (k == 18) {
    // Dither wave, after a reference the owner picked (a card changing state): a ring of rainbow
    // halftone dots grows from one point (u_r.xy, as a pressed button) across the picture, once
    // per turn. Ahead of it the picture breaks into a screen of dots and its colors pull apart;
    // in it the dots are yellow at its front, then orange, red and magenta, violet and blue
    // behind (u_p.x: how much rainbow, against the picture's own colors), largest at the front;
    // behind it the picture is whole again, its colors still a little apart for a moment, and
    // the frame's edge is left lit by a dotted line that cools to grey and goes. Reveals (u_p.z):
    // only the ground (u_paper) ahead of the ring, the picture behind it.
    float U = min(u_res.x, u_res.y);
    float sp = max(u_time.z, 0.05);
    float cyc = fract(lturns(0.2 * sp));
    float wv = clamp(cyc / 0.62, 0.0, 1.0);
    vec2 org = u_r.xy * u_res;
    float Dm = max(max(length(org), length(org - vec2(u_res.x, 0.0))), max(length(org - vec2(0.0, u_res.y)), length(org - u_res)));
    float W = U * (0.18 + 0.7 * u_p.y);
    float R = (1.0 - pow(1.0 - wv, 2.2)) * (Dm + W * 1.05);
    float cellp = max(3.0, u_size * 0.55);
    vec2 cid = floor(P / cellp);
    vec2 cc = (cid + 0.5) * cellp;
    vec2 f = fract(P / cellp) - 0.5;
    float d = length(cc - org);
    float u = (R - d) / W;
    float started = smoothstep(0.0, 0.06, wv);
    vec3 pc = srcLod(cc, lodOf(cellp));
    float lum = luma(pc);
    // The picture with its colors pulled apart along the ring (from its middle outward), by sh.
    vec2 rad = normalize(P - org + 1e-4);
    float ahead = smoothstep(-0.5, 0.0, u) * (1.0 - step(0.0, u)) * started;
    float after = (1.0 - smoothstep(1.0, 1.7, u)) * step(1.0, u) * (1.0 - smoothstep(0.62, 0.9, cyc));
    float sh = (ahead * ahead + after * 0.6) * cellp * 1.6;
    vec3 split = vec3(src(clamp(P + rad * sh, vec2(0.5), u_res - 0.5)).r, c.g, src(clamp(P - rad * sh, vec2(0.5), u_res - 0.5)).b);
    bool reveal = u_p.z > 0.5;
    // Ahead: the picture (or the ground), breaking into a checker of dots as the ring nears.
    float chk = mod(cid.x + cid.y, 2.0);
    float dotA = smoothstep(0.03, -0.03, length(f) - (0.18 + 0.32 * sqrt(lum)));
    vec3 dith = mix(u_paper, pc * 1.15, dotA * (0.35 + 0.65 * chk));
    vec3 before = reveal ? u_paper : mix(split, dith, smoothstep(0.25, 0.9, ahead));
    vec3 behind = after > 0.0 ? split : c;
    // The ring: halftone dots on the ground, their size and color by how near the front they are.
    float hf = clamp(u, 0.0, 1.0);
    float I = pow(1.0 - hf, 1.3) * smoothstep(0.0, 0.04, u);
    float rr = 0.5 * sqrt(clamp(0.18 + 0.82 * I * (0.65 + 0.35 * lum), 0.0, 1.0)) * 0.98;
    float dotR = smoothstep(0.03, -0.03, length(f) - rr);
    vec3 hue = hsv(fract(0.155 - hf * 0.535), 0.88, 1.0);
    vec3 dotc = mix(pc * 1.3, hue, u_p.x) * (0.7 + 0.55 * I);
    float inRing = step(0.0, u) * (1.0 - step(1.0, u));
    float under = smoothstep(0.0, 0.08, u) * (1.0 - smoothstep(0.7, 1.0, u));
    vec3 ringc = mix(mix(c, u_paper, under), dotc, dotR * smoothstep(0.02, 0.2, I));
    // (The ring comes up over its first moments, so a loop starts again with no jump.)
    col = u < 0.0 ? before : (u > 1.0 ? behind : mix(c, ringc, started));
    // The edge, once the ring has passed it: a dotted line that cools to grey and goes.
    float de = min(min(P.x, P.y), min(u_res.x - P.x, u_res.y - P.y));
    float ep = max(2.0, cellp * 0.6);
    vec2 ef = fract(P / ep) - 0.5;
    float onEdge = smoothstep(ep * 1.1, ep * 0.6, de);
    float de2 = length(ef) - 0.22;
    float since = (R - length(P - org)) / W - 0.25;
    float eA = step(0.0, since) * (1.0 - smoothstep(0.3, 1.6, since + (cyc - 0.62) * 3.0)) * onEdge * smoothstep(0.03, -0.03, de2);
    vec3 eC = mix(hsv(fract(0.155 - clamp(since, 0.0, 1.0) * 0.535), 0.85, 1.0), vec3(0.62), smoothstep(0.0, 1.0, since));
    col = mix(col, eC, clamp(eA, 0.0, 1.0));
  } else {
    col = 1.0 - c;
    col = mix(col, col * vec3(0.9, 0.75, 0.6) + vec3(0.0, 0.05, 0.1), u_p.x);
  }
  o = vec4(mix(raw(P), clamp(col, 0.0, 1.0), u_q.y), 1.0);
}`,GLITCH=`
vec3 at(vec2 P) { return src(clamp(P, vec2(0.5), u_res - 0.5)); }
void main() {
  vec2 P = P0();
  int k = u_kind;
  float sp = max(u_time.z, 0.0);
  float tick = lticks(10.0 * sp) + u_q.w * 7.0;
  float U = min(u_res.x, u_res.y);
  vec3 col;
  if (k == 0) {
    vec2 d = vec2(cos(u_q.z), sin(u_q.z)) * u_p.x * U * 0.04 * (1.0 + u_p.y * (hash1(tick) - 0.5) * 2.0);
    col = vec3(at(P + d).r, at(P).g, at(P - d).b);
  } else if (k == 1) {
    float bands = 4.0 + 40.0 * u_p.y;
    float band = floor(P.y / U * bands + hash1(tick) * 3.0);
    float on = step(1.0 - (0.15 + 0.5 * u_p.z), hash(vec2(band, tick)));
    float dx = on * (hash(vec2(band, tick + 3.0)) - 0.5) * U * 0.5 * u_p.x;
    vec2 d = vec2(U * 0.01 * u_p.x * on, 0.0);
    col = vec3(at(P + vec2(dx, 0.0) + d).r, at(P + vec2(dx, 0.0)).g, at(P + vec2(dx, 0.0) - d).b);
  } else if (k == 2) {
    // VHS: soft color that bleeds sideways, a wobble, a band of tracking noise, tape grain.
    float y = P.y / u_res.y;
    float wob = (lnoise(y * 40.0, 6.0 * sp) - 0.5) * U * 0.006 * u_p.x;
    float trackY = fract(lturns(0.13 * sp) + 0.2);
    float track = smoothstep(0.06, 0.0, abs(y - trackY)) * u_p.z;
    wob += track * (hash(vec2(floor(P.y / 2.0), tick)) - 0.5) * U * 0.08;
    vec2 Q = P + vec2(wob, 0.0);
    float lod = 1.0 + 1.5 * u_p.y;
    vec3 soft = srcLod(clamp(Q, vec2(0.5), u_res - 0.5), lod);
    float lum = luma(srcLod(clamp(Q, vec2(0.5), u_res - 0.5), 0.6));
    vec3 chroma = vec3(srcLod(clamp(Q + vec2(U * 0.006 * u_p.y, 0.0), vec2(0.5), u_res - 0.5), lod + 1.0).r, soft.g, srcLod(clamp(Q - vec2(U * 0.006 * u_p.y, 0.0), vec2(0.5), u_res - 0.5), lod + 1.0).b);
    col = chroma - luma(chroma) + lum;
    col = mix(vec3(luma(col)), col, 1.15);
    col += (hash(P + tick * 13.0) - 0.5) * 0.09 + track * (hash(vec2(floor(P.x / 3.0), floor(P.y / 2.0)) + tick) - 0.3) * 0.6;
    col *= 0.9 + 0.1 * sin(P.y / max(u_px * 1.6, 1.0) * PI);
    col = col * 0.95 + 0.03;
  } else if (k == 3) {
    // A picture tube: curved glass, scan lines, the color mask and its glow.
    vec2 uv = P / u_res * 2.0 - 1.0;
    uv *= 1.0 + u_p.z * 0.2 * dot(uv.yx * uv.yx, vec2(1.0));
    uv /= 1.0 + u_p.z * 0.1;
    vec2 Q = (uv * 0.5 + 0.5) * u_res;
    vec2 ed = smoothstep(vec2(1.0), vec2(0.985), abs(uv));
    float pitch = max(2.0, u_size * 0.5);
    vec3 c0 = srcLod(clamp(Q, vec2(0.5), u_res - 0.5), lodOf(pitch * 0.5));
    float scan = 0.5 + 0.5 * cos(Q.y / pitch * TAU);
    float m = mod(floor(Q.x / (pitch / 3.0 * 1.0)), 3.0);
    vec3 mask = m < 0.5 ? vec3(1.0, 0.3, 0.3) : m < 1.5 ? vec3(0.3, 1.0, 0.3) : vec3(0.3, 0.3, 1.0);
    col = c0 * mix(1.0, 0.3 + 0.95 * scan, u_p.x) * mix(vec3(1.0), mask * 1.75, u_p.y * 0.8);
    col += srcLod(clamp(Q, vec2(0.5), u_res - 0.5), 4.0) * 0.18;
    col *= ed.x * ed.y * (0.97 + 0.03 * sin(lang(50.0 * sp)));
  } else if (k == 4) {
    // Interlace: every other line arrives late.
    float row = floor(P.y / max(1.0, u_size * 0.25));
    float odd = mod(row, 2.0);
    float dx = (odd - 0.5) * U * 0.03 * u_p.x * (0.6 + 0.4 * sin(lang(3.0 * sp) + P.y * 0.01));
    col = at(P + vec2(dx, 0.0)) * mix(1.0, 0.55 + 0.45 * odd, u_p.y);
  } else if (k == 5) {
    // Datamosh: blocks that kept moving after the picture cut, smearing the old frame along.
    float bs = max(4.0, u_size * 2.0);
    vec2 id = floor(P / bs);
    vec3 here = srcLod((id + 0.5) * bs, lodOf(bs));
    float on = step(1.0 - u_p.y, hash(id * 0.37 + lticks(3.0 * sp) + u_q.w));
    vec2 mv = (vec2(hash(id + tick * 0.0 + 1.0), hash(id + 2.0)) - 0.5) * 2.0;
    mv = normalize(mv + vec2(0.001)) * (0.3 + luma(here)) * U * 0.12 * u_p.x * (0.5 + 0.5 * sin(lang(1.7 * sp) + hash(id) * 6.0));
    vec3 moved = at(P + mv * on);
    col = mix(at(P), mix(moved, srcLod(clamp(P + mv, vec2(0.5), u_res - 0.5), lodOf(bs * 0.5)), 0.5 * u_p.z), on);
  } else if (k == 6) {
    // Pixel sort: runs of pixels within a band of light are dragged out into streaks.
    vec2 dir = vec2(cos(u_q.z), sin(u_q.z));
    float lo = u_p.y, hi = u_p.y + 0.25 + 0.5 * u_p.z;
    vec3 c0 = at(P);
    float l0 = luma(c0);
    col = c0;
    if (l0 > lo && l0 < hi) {
      float len = u_p.x * U * 0.35 * (0.4 + 0.6 * hash(vec2(floor(dot(P, vec2(-dir.y, dir.x)) / 2.0), 7.0)));
      vec3 best = c0;
      float bl = l0;
      for (int i = 1; i <= 16; i++) {
        vec2 Q = P - dir * len * float(i) / 16.0;
        vec3 s = at(Q);
        float l = luma(s);
        if (l < lo || l > hi) break;
        if (l > bl) { bl = l; best = s; }
      }
      col = best;
    }
  } else if (k == 7) {
    // Static: the picture lost in snow.
    float n = hash(floor(P / max(1.0, u_px * 1.5)) + tick * 17.0);
    float band = smoothstep(0.3, 0.0, abs(fract(P.y / u_res.y - lturns(0.3 * sp)) - 0.5)) * u_p.y;
    col = mix(at(P + vec2((hash(vec2(floor(P.y / 3.0), tick)) - 0.5) * U * 0.03 * u_p.z, 0.0)), vec3(n), clamp(u_p.x * (0.6 + band), 0.0, 1.0));
  } else if (k == 8) {
    // Hologram: one cold color, fine lines, a flicker, the image slipping sideways now and then.
    float slip = step(0.93, hash(vec2(floor(P.y / (U * 0.03)), tick))) * (hash(vec2(tick, 5.0)) - 0.5) * U * 0.06 * u_p.z;
    vec2 Q = P + vec2(slip, 0.0);
    float l = luma(at(Q));
    float lines = 0.6 + 0.4 * sin(P.y / max(u_px * 2.0, 1.0) * PI + lang(8.0 * sp));
    float e = length(vec2(luma(at(Q + vec2(2.0, 0.0))) - luma(at(Q - vec2(2.0, 0.0))), luma(at(Q + vec2(0.0, 2.0))) - luma(at(Q - vec2(0.0, 2.0)))));
    col = u_ink * (l * 0.9 + e * 2.0 * u_p.y) * lines * (0.9 + 0.1 * sin(lang(40.0 * sp)));
    col += vec3(at(Q + vec2(U * 0.004, 0.0)).r, 0.0, at(Q - vec2(U * 0.004, 0.0)).b) * 0.2 * u_p.x;
    col = u_paper + col;
  } else if (k == 9) {
    // Bit crush: big pixels and a handful of steps per color.
    float bs = max(2.0, u_size);
    vec3 c0 = srcLod((floor(P / bs) + 0.5) * bs, lodOf(bs));
    float n = max(2.0, floor(u_p.x + 0.5));
    float th = (hash(floor(P / bs) + tick * step(0.5, u_p.z)) - 0.5) * u_p.y;
    col = floor(c0 * (n - 1.0) + 0.5 + th) / (n - 1.0);
  } else if (k == 10) {
    // Red and cyan 3D: the two eyes' pictures a little apart, more so where it is light.
    float depth = luma(srcLod(P, lodOf(u_size)));
    float dx = U * 0.02 * u_p.x * (0.4 + u_p.y * (depth - 0.5) * 2.0);
    vec3 L = at(P + vec2(dx, 0.0)), R = at(P - vec2(dx, 0.0));
    col = vec3(luma(L) * 1.05, R.g, R.b);
    col = mix(col, vec3(L.r, R.g, R.b), u_p.z);
  } else if (k == 11) {
    // Bad TV: the picture rolls, bends and ghosts.
    float y = fract(P.y / u_res.y + lturns(0.07 * u_p.y * sp));
    float bend = sin(y * 14.0 + lang(3.0 * sp)) * U * 0.01 * u_p.x + (lnoise(y * 6.0, 2.0 * sp) - 0.5) * U * 0.04 * u_p.x;
    vec2 Q = vec2(P.x + bend, y * u_res.y);
    col = at(Q) * 0.8 + at(Q + vec2(U * 0.03 * u_p.z, 0.0)) * 0.22;
    col *= 0.88 + 0.12 * sin(P.y / max(u_px * 1.6, 1.0) * PI);
    col *= 1.0 - smoothstep(0.02, 0.0, abs(y - 0.999)) * 0.8;
    col += (hash(P + tick) - 0.5) * 0.06;
  } else if (k == 12) {
    // Broken blocks: squares of the picture misplaced, washed to one color, or shifted in hue.
    float bs = max(8.0, u_size * 3.0);
    vec2 id = floor(P / bs);
    float r = hash(id + lticks(2.0 * sp) * 3.1 + u_q.w);
    col = at(P);
    if (r < u_p.x * 0.5) {
      float kind = hash(id + 9.0);
      if (kind < 0.4) col = at(P + (vec2(hash(id + 1.0), hash(id + 2.0)) - 0.5) * bs * 8.0 * u_p.y);
      else if (kind < 0.7) col = srcLod((id + 0.5) * bs, lodOf(bs));
      else col = col.gbr * mix(1.0, 1.4, u_p.z);
    }
  } else if (k == 13) {
    // Wave bend: the lines of the picture slide along a wave.
    float w = sin(P.y / (U * (0.02 + 0.2 * u_p.y)) + lang(2.0 * sp)) + 0.5 * sin(P.y / (U * 0.013) - lang(3.0 * sp)) * u_p.z;
    vec2 Q = P + vec2(w * U * 0.04 * u_p.x, 0.0);
    col = vec3(at(Q + vec2(2.0 * u_px, 0.0)).r, at(Q).g, at(Q - vec2(2.0 * u_px, 0.0)).b);
  } else {
    // Echoes: the picture again and again behind itself, each fainter.
    vec2 d = vec2(cos(u_q.z), sin(u_q.z)) * U * 0.05 * u_p.x;
    col = vec3(0.0);
    float ws = 0.0;
    for (int i = 0; i < 6; i++) {
      float w = pow(1.0 - u_p.y * 0.5, float(i));
      vec3 s = at(P - d * float(i) * (1.0 + 0.15 * sin(lang(sp) + float(i))));
      col = max(col, s * w * (i == 0 ? vec3(1.0) : mix(vec3(1.0), vec3(1.0 - float(i) * 0.12, 0.9, 1.0 + float(i) * 0.1), u_p.z)));
      ws += w;
    }
  }
  o = vec4(mix(raw(P), clamp(col, 0.0, 1.0), u_q.y), 1.0);
}`,WARP=CELLS+`
vec3 at(vec2 P) { return src(clamp(P, vec2(0.5), u_res - 0.5)); }
vec3 atSoft(vec2 P, float lod) { return srcLod(clamp(P, vec2(0.5), u_res - 0.5), lod); }
void main() {
  vec2 P = P0();
  int k = u_kind;
  float s = max(u_size, 2.0);
  float U = min(u_res.x, u_res.y);
  float sp = max(u_time.z, 0.0);
  vec2 C = (vec2(u_p.z, u_p.w) - 0.5) * u_res + u_res * 0.5;
  vec3 col;
  float shine = 0.0;
  if (k == 0 || k == 1) {
    // Fluted glass: upright ribs, each a little lens. Cross-reeded: ribs both ways.
    vec2 q = rot(u_q.z) * (P - u_res * 0.5);
    // Wavy ribs (u_r.z): each rib swings from side to side as it runs.
    q.x += sin(q.y / (s * 4.0)) * s * 1.6 * u_r.z;
    float fx = fract(q.x / s) - 0.5;
    float fy = k == 1 ? fract(q.y / s) - 0.5 : 0.0;
    // Round ribs, or sharp ones like a prism (u_r.w).
    vec2 bend = vec2(mix(sin(fx * PI), fx * 2.0, u_r.w), k == 1 ? mix(sin(fy * PI), fy * 2.0, u_r.w) : 0.0) * s * (0.12 + 1.3 * u_p.x);
    vec2 Q = P - rot(-u_q.z) * bend;
    float lod = u_p.y * 3.0;
    col = vec3(atSoft(Q + rot(-u_q.z) * vec2(s * 0.06 * u_p.z, 0.0), lod).r, atSoft(Q, lod).g, atSoft(Q - rot(-u_q.z) * vec2(s * 0.06 * u_p.z, 0.0), lod).b);
    shine = (pow(max(0.0, 1.0 - abs(fx + 0.28) * 5.0), 3.0) * 0.22 + (k == 1 ? pow(max(0.0, 1.0 - abs(fy + 0.28) * 5.0), 3.0) * 0.18 : 0.0)) * 2.0 * u_r.x;
    col *= max(0.0, 1.0 - (0.3 * smoothstep(0.38, 0.5, abs(fx)) + (k == 1 ? 0.25 * smoothstep(0.38, 0.5, abs(fy)) : 0.0)) * 2.0 * u_r.y);
  } else if (k == 2) {
    // Frosted glass: fine grain that scatters the picture.
    vec2 n = vec2(hash(floor(P / max(u_px, 1.0)) + u_q.w), hash(floor(P / max(u_px, 1.0)) + 7.3 + u_q.w)) - 0.5;
    vec2 n2 = vec2(vnoise(P / (s * 0.5)), vnoise(P / (s * 0.5) + 31.0)) - 0.5;
    col = atSoft(P + (n * 0.7 + n2 * 0.6) * s * 1.6 * u_p.x, 0.5 + 2.5 * u_p.y);
    col = mix(col, vec3(1.0), 0.08 * u_p.z);
  } else if (k == 3 || k == 4 || k == 15) {
    // Glass blocks: each block its own lens. Shifted tiles: each tile slides a little.
    if (k == 4) cellHex(P, s * 2.0); else cellSq(P, vec2(s * 2.0), 0.0);
    vec2 f = g_f;
    if (k == 15) {
      vec2 sh = (hash2(g_id + u_q.w * 3.1) - 0.5) * s * 2.0 * u_p.x;
      // Each tile turned a little (u_r.z), and lit a little differently (u_r.w).
      vec2 tq = g_ctr + rot((hash(g_id + u_q.w + 11.0) - 0.5) * 1.2 * u_r.z) * (P - g_ctr);
      col = at(tq + sh) * (1.0 - smoothstep(u_p.y * 0.08 + 0.01, u_p.y * 0.08, g_edge) * 0.8);
      col *= 1.0 + (hash(g_id + u_q.w + 23.0) - 0.5) * 0.7 * u_r.w;
    } else {
      // Each block's lens a little stronger or weaker than the next (u_r.z).
      float lens = u_p.x * (1.0 + (hash(g_id + u_q.w + 5.0) - 0.5) * 1.6 * u_r.z);
      vec2 Q = g_ctr + f * s * 2.0 * (1.0 - lens * 1.2 * (1.0 - dot(f, f) * 2.0));
      col = atSoft(Q, u_p.y * 2.5);
      shine = smoothstep(0.1, 0.0, g_edge) * 0.25 * u_p.z + pow(max(0.0, 1.0 - length(f + 0.22) * 3.2), 2.0) * 0.18 * u_p.z;
      col *= max(0.0, 1.0 - smoothstep(0.035, 0.0, g_edge) * 1.1 * u_r.x);
    }
  } else if (k == 5) {
    vec2 d = P - C;
    float r = length(d);
    float w = sin(r / s * TAU * 0.5 - lang(3.0 * sp));
    col = at(P + normalize(d + 1e-4) * w * s * 0.8 * u_p.x * exp(-r / U * (2.0 - 2.0 * u_p.y)));
    shine = max(w, 0.0) * 0.16 * u_p.x * u_r.y;
  } else if (k == 6 || k == 20) {
    // Water: slow swells that bend the picture. Heat haze: fine, rising.
    float sc = k == 6 ? s * 3.0 : s * 1.2;
    // The field drifts. In a loop it is two copies a loop apart, one fading into the other, so it
    // flows on and still ends where it began.
    vec2 q0 = rot(u_q.z) * P / sc;
    vec2 vel = (k == 6 ? vec2(0.25, 0.18) : vec2(0.0, 1.4)) * sp;
    vec2 q = q0 + vel * u_time.x;
    vec2 n = vec2(fbm(q), fbm(q + 19.0));
    if (u_loop > 0.0) {
      vec2 qb = q0 + vel * (u_time.x - u_loop);
      n = mix(n, vec2(fbm(qb), fbm(qb + 19.0)), clamp(u_time.x / u_loop, 0.0, 1.0));
    }
    n -= 0.5;
    float mask = k == 20 ? smoothstep(0.0, 1.0, mix(1.0, P.y / u_res.y, u_p.z)) : 1.0;
    col = at(P + n * sc * 1.4 * u_p.x * mask);
    shine = k == 6 ? smoothstep(0.18, 0.4, n.x + n.y) * 0.25 * u_p.y : 0.0;
  } else if (k == 7 || k == 8 || k == 9) {
    vec2 d = P - C;
    float R = U * (0.2 + 0.8 * u_p.y);
    // Bulge: a round area, or squashed wide or tall (u_r.x).
    vec2 sq = k == 8 ? vec2(pow(2.0, (u_r.x - 0.5) * 2.4), pow(2.0, (0.5 - u_r.x) * 2.4)) : vec2(1.0);
    float r = length(d * sq) / R;
    if (k == 7) {
      // How the turn falls off toward the edge of its reach (u_r.x).
      float a = (u_p.x - 0.5) * 12.0 * pow(max(0.0, 1.0 - r), 0.5 + 3.0 * u_r.x);
      col = at(C + rot(a) * d);
    } else if (k == 8) {
      // Inside the reach the picture is pushed out from the center (bulge) or drawn in to it (pinch).
      float e = u_p.x >= 0.5 ? 1.0 + (u_p.x - 0.5) * 3.0 : 1.0 / (1.0 + (0.5 - u_p.x) * 3.0);
      float f = r < 1.0 ? mix(1.0, pow(max(r, 1e-4), e - 1.0), smoothstep(1.0, 0.0, r)) : 1.0;
      col = at(C + d * f);
    } else {
      vec2 uv = d / (U * 0.5);
      float rr = length(uv);
      float th = atan(rr * (0.5 + 2.0 * u_p.x)) / max(rr * (0.5 + 2.0 * u_p.x), 1e-4);
      vec2 Q = C + uv * th * (1.0 + u_p.x) * U * 0.5 * pow(2.0, (0.5 - u_r.x) * 2.0);
      float inside = step(Q.x, u_res.x) * step(0.0, Q.x) * step(Q.y, u_res.y) * step(0.0, Q.y);
      col = at(Q) * inside * mix(1.0, smoothstep(1.35, 1.0, rr), u_p.y);
    }
  } else if (k == 10 || k == 11) {
    vec2 dir = vec2(cos(u_q.z), sin(u_q.z));
    float ph = dot(P, vec2(-dir.y, dir.x)) / (s * 3.0) + 2.0 * lturns(sp);
    float w = k == 10 ? sin(ph * TAU * 0.5) : abs(fract(ph * 0.5) - 0.5) * 4.0 - 1.0;
    // A second wave across the first (u_r.z): a ripple both ways.
    float ph2 = dot(P, dir) / (s * 3.0) + 2.0 * lturns(0.7 * sp);
    float w2 = k == 10 ? sin(ph2 * TAU * 0.5) : abs(fract(ph2 * 0.5) - 0.5) * 4.0 - 1.0;
    vec2 off = (dir * w + vec2(-dir.y, dir.x) * w2 * u_r.z) * s * 2.0 * u_p.x;
    // The colors pulled apart along the wave (u_r.w).
    col = vec3(at(P + off * (1.0 + 0.6 * u_r.w)).r, at(P + off).g, at(P + off * (1.0 - 0.6 * u_r.w)).b);
  } else if (k == 12) {
    // Polar: the picture wrapped round a point, or unrolled from it.
    vec2 d = (P - C) / (U * 0.5);
    float r = length(d), th = atan(d.x, d.y) + u_q.z;
    th = mod(th + PI, TAU) - PI;
    float rr = clamp(r / (1.0 + u_p.y), 0.0, 1.0);
    // Inside out (u_r.z): the picture's top at the middle instead of round the edge.
    vec2 Q = vec2((th / TAU + 0.5) * u_res.x, mix(1.0 - rr, rr, step(0.5, u_r.z)) * u_res.y);
    col = mix(at(P), at(Q), clamp(u_p.x * 2.0, 0.0, 1.0));
  } else if (k == 13) {
    // Shatter: shards of glass, each knocked a little out of place, with bright cracks.
    cellVor(P, s * 5.0, 1.0);
    vec2 sh = (hash2(g_id + u_q.w * 5.7) - 0.5) * s * 4.0 * u_p.x;
    float ang = (hash(g_id + 3.0) - 0.5) * 0.5 * u_p.y;
    col = at(g_ctr + rot(ang) * (P - g_ctr) + sh);
    col *= 1.0 + (hash(g_id + 8.0) - 0.5) * 0.8 * u_r.x;
    float crack = smoothstep(0.006 + 0.7 / (s * 5.0), 0.0, g_edge);
    col = mix(col, vec3(1.0), crack * u_p.z * 0.7);
  } else if (k == 14) {
    // Pixel stretch: from a line across the picture, one row of pixels is pulled out to the edge.
    // Settings: where the line is (u_p.x), fray (u_p.y), how far the streaks run (u_r.x), which
    // way (u_r.y: on, back, both ways), fading back into the picture (u_r.z), a wavy line (u_r.w).
    vec2 dir = vec2(cos(u_q.z), sin(u_q.z));
    vec2 nrm = vec2(-dir.y, dir.x);
    float side = dot(P, nrm);
    float along = dot(P - u_res * 0.5, dir);
    float span = dot(abs(dir), u_res);
    float cut = (u_p.x - 0.5) * span + sin(side / (span * 0.05) + u_q.w * 1.7) * u_r.w * span * 0.14;
    float len = (0.02 + u_r.x) * span;
    int way = int(u_r.y + 0.5);
    float dist = way == 1 ? cut - along : way == 2 ? abs(along - cut) : along - cut;
    bool streak = dist > 0.0 && dist < len;
    vec2 Q = streak ? P - dir * (along - cut) : P;
    col = at(Q + (streak ? nrm * (hash(vec2(floor(side / 3.0), 1.0 + u_q.w)) - 0.5) * s * u_p.y : vec2(0.0)));
    if (streak) col = mix(col, at(P), smoothstep(0.0, len, dist) * u_r.z);
  } else if (k == 16) {
    vec2 d = P - C;
    float n = max(2.0, floor(u_p.x + 0.5));
    // (It turns by whole wedges in a loop: a wedge on is the same picture.)
    float a = atan(d.y, d.x) + u_q.z + (TAU / n) * lturns(0.2 * sp * n / TAU) * step(0.5, u_time.y) + length(d) / U * 6.0 * u_r.z;
    float seg = TAU / n;
    a = abs(mod(a, seg) - seg * 0.5);
    vec2 Q = C + vec2(cos(a), sin(a)) * length(d) * (0.6 + 0.8 * u_p.y);
    col = at(Q);
  } else if (k == 17) {
    // Mirror: a fold (u_p.x: left to right, top to bottom, both, corner to corner) through a point
    // (C), turned (angle); the side kept (u_p.y), repeated (u_r.x times), the picture slid along
    // the fold's normal (u_r.y).
    int m = int(u_p.x + 0.5);
    float keep = u_p.y > 0.5 ? 1.0 : -1.0;
    int reps = int(max(1.0, u_r.x + 0.5));
    vec2 Q = P;
    for (int ax = 0; ax < 2; ax++) {
      bool use = ax == 0 ? (m == 0 || m == 2 || m == 3) : (m == 1 || m == 2);
      if (!use) continue;
      vec2 n = m == 3 ? normalize(vec2(u_res.y, u_res.x)) : ax == 0 ? vec2(1.0, 0.0) : vec2(0.0, 1.0);
      n = rot(u_q.z) * n;
      float d = dot(Q - C, n);
      float ext = abs(n.x) * u_res.x + abs(n.y) * u_res.y;
      float w = ext / float(2 * reps);
      float dn = reps == 1 ? keep * abs(d) : keep * (w - abs(mod(abs(d), 2.0 * w) - w));
      Q += n * (dn - d) + n * (u_r.y - 0.5) * U * 0.6 * keep;
    }
    // Past the picture's edge it folds back on itself, rather than smearing the last pixels.
    Q = u_res - abs(mod(Q, 2.0 * u_res) - u_res);
    col = at(Q);
  } else if (k == 18) {
    // Prism: the colors of the picture spread apart from a point, like light through glass.
    vec2 d = (P - C);
    col = vec3(0.0);
    vec3 wsum = vec3(0.0);
    for (int i = 0; i < 9; i++) {
      float f = float(i) / 8.0;
      vec3 w = vec3(1.0 - smoothstep(0.0, 0.6, f), 1.0 - abs(f - 0.5) * 2.2, smoothstep(0.4, 1.0, f));
      w = max(w, 0.0);
      // Spread out from the point, or all one way (u_r.z, along the angle).
      vec2 rad = d * (1.0 + (f - 0.5) * 0.35 * u_p.x);
      vec2 lin = d + vec2(cos(u_q.z), sin(u_q.z)) * (f - 0.5) * U * 0.08 * u_p.x;
      col += at(C + mix(rad, lin, u_r.z)) * w;
      wsum += w;
    }
    col /= max(wsum, vec3(1e-3));
    col += atSoft(P, 4.0) * 0.25 * u_p.y;
  } else if (k == 19) {
    // Rain on glass: drops that hold a small, upside-down picture of what is behind; the rest is misted.
    vec3 mist = atSoft(P, 2.0 + 3.0 * u_p.y);
    // (In a loop the running drops are drawn twice, a loop apart, one set fading into the other:
    // they run on and the loop still ends where it began.)
    vec3 both[2];
    int passes = u_loop > 0.0 ? 2 : 1;
    for (int pass = 0; pass < 2; pass++) {
      vec3 cp = mist * (0.9 + 0.1 * u_p.y);
      if (pass < passes) {
        float tm = (u_time.x - float(pass) * u_loop) * sp;
        for (int L = 0; L < 2; L++) {
          float sz = s * (L == 0 ? 3.2 : 1.6);
          vec2 q = P / sz + float(L) * 13.7;
          float colx = floor(q.x);
          q.y -= tm * (0.15 + 0.5 * hash(vec2(colx, 5.0 + float(L)))) * float(1 - L) ;
          vec2 id = floor(q);
          if (hash(id + u_q.w + float(L) * 3.0) > u_p.x) continue;
          vec2 ctr = id + 0.5 + (hash2(id + 4.0) - 0.5) * 0.45;
          vec2 d = (q - ctr) * vec2(1.0, 0.8);
          float rr = (0.2 + 0.2 * hash(id + 9.0)) * (0.3 + 1.4 * u_r.x);
          float r = length(d) / rr;
          if (r < 1.0) {
            vec3 dropC = at(P - d * sz * 2.2 * sqrt(1.0 - r * r));
            float spec = smoothstep(0.22, 0.08, length(d / rr - vec2(-0.35, -0.4)));
            cp = mix(cp, dropC * (1.0 - 0.3 * r * r) + spec * 0.7, smoothstep(1.0, 0.85, r));
          }
        }
      }
      both[pass] = cp;
    }
    col = passes == 2 ? mix(both[0], both[1], clamp(u_time.x / u_loop, 0.0, 1.0)) : both[0];
  } else if (k == 22) {
    // Glass wave: a band of bent glass that travels across the picture, once per turn. Under it
    // the picture is refracted along the way it travels (most at the band's two slopes), its
    // colors pulled apart a little, with a bright line where the glass begins and ends.
    vec2 dir = vec2(cos(u_q.z), sin(u_q.z));
    vec2 rel = P - u_res * 0.5;
    float along = dot(rel, dir), across = dot(rel, vec2(-dir.y, dir.x));
    float hspan = 0.5 * (abs(dir.x) * u_res.x + abs(dir.y) * u_res.y);
    float w = U * (0.06 + 0.4 * u_p.y);
    // (Its edge is not straight: it leans and ripples, like liquid; u_r.x.)
    float wob = (sin(across / (U * 0.22) + lang(0.9 * sp)) * 0.05 + (vnoise(vec2(across / (U * 0.4), 3.0 + u_q.w)) - 0.5) * 0.14) * U * u_r.x;
    float pos = (fract(lturns(0.16 * max(sp, 0.05))) * 2.0 - 1.0) * (hspan + w * 1.4);
    float t = (along - pos - wob) / w;
    float inb = smoothstep(1.0, 0.8, abs(t));
    vec2 disp = dir * (-sin(clamp(t, -1.0, 1.0) * PI)) * w * (0.12 + 0.8 * u_p.x);
    float fr = 0.3 * u_p.z;
    float lod = 1.6 * inb * u_p.x;
    col = vec3(atSoft(P + disp * (1.0 + fr), lod).r, atSoft(P + disp, lod).g, atSoft(P + disp * (1.0 - fr), lod).b);
    col *= 1.0 + 0.07 * inb;
    shine = (pow(max(0.0, 1.0 - abs(abs(t) - 0.9) * 10.0), 2.0) * 0.45 + pow(max(0.0, 1.0 - abs(t + 0.3) * 3.5), 3.0) * 0.1) * u_r.y;
  } else {
    // Tunnel: the picture repeated inward, each copy smaller, like two mirrors facing.
    vec2 d = (P - C) / (U * 0.5);
    float r = max(abs(d.x) * (U / u_res.x), abs(d.y) * (U / u_res.y));
    float ratio = 1.25 + 2.0 * u_p.x;
    float lv = floor(log(max(r, 1e-4)) / log(ratio));
    float sc = pow(ratio, lv + 1.0);
    vec2 Q = C + rot(u_p.y * (lv + 1.0) * 0.5) * (P - C) / sc;
    col = at(Q) * max(0.0, 1.0 - 0.12 * u_r.x * abs(lv + 1.0));
  }
  col += shine;
  o = vec4(mix(raw(P), clamp(col, 0.0, 1.0), u_q.y), 1.0);
}`,BLUR=`
vec3 at(vec2 P, float lod) { return srcLod(clamp(P, vec2(0.5), u_res - 0.5), lod); }
vec3 disc(vec2 P, float rad, float lights) {
  if (rad < 0.6) return at(P, 0.0);
  vec3 sum = vec3(0.0);
  float ws = 0.0;
  float lod = max(0.0, log2(rad / 5.0));
  for (int i = 0; i < 40; i++) {
    float fi = float(i) + 0.5;
    float r = sqrt(fi / 40.0) * rad;
    float a = fi * 2.39996323;
    vec3 c = at(P + vec2(cos(a), sin(a)) * r, lod);
    float w = 1.0 + 6.0 * lights * pow(luma(c), 4.0);
    sum += c * w;
    ws += w;
  }
  return sum / ws;
}
void main() {
  vec2 P = P0();
  int k = u_kind;
  float U = min(u_res.x, u_res.y);
  float rad = u_p.x * U * 0.06;
  vec2 C = (vec2(u_p.z, u_p.w) - 0.5) * u_res + u_res * 0.5;
  // Shared: round lights in the blur (u_r.y), dark corners (u_r.z).
  float lights = u_r.y;
  vec3 col;
  if (k == 0) col = disc(P, rad, lights);
  else if (k == 1) {
    // Tilt-shift: a sharp band (u_p.y wide) through C at the angle, the blur growing over a soft
    // edge (u_r.x), more on one side than the other (u_r.w).
    vec2 dir = vec2(-sin(u_q.z), cos(u_q.z));
    float sd = dot(P - C, dir) / U;
    sd *= sd > 0.0 ? 1.0 + max(0.0, u_r.w - 0.5) * 4.0 : 1.0 + max(0.0, 0.5 - u_r.w) * 4.0;
    float d = abs(sd);
    col = disc(P, rad * smoothstep(u_p.y * 0.25, u_p.y * 0.25 + 0.02 + u_r.x * 0.6, d), lights);
    col = mix(vec3(luma(col)), col, 1.0 + 0.25 * u_q.x);
  } else if (k == 2 || k == 3) {
    // Spin and zoom: from C, with the middle kept sharp (u_r.x), bright parts streaking (lights).
    vec2 d = P - C;
    float keepMid = u_r.x > 0.001 ? smoothstep(u_r.x * 0.5, u_r.x * 0.5 + 0.25, length(d) / U) : 1.0;
    float amt = u_p.x * keepMid;
    col = vec3(0.0);
    float ws = 0.0;
    for (int i = 0; i < 28; i++) {
      float f = (float(i) + hash(P + float(i)) ) / 28.0 - 0.5;
      vec2 Q = k == 2 ? C + rot(f * amt * 0.5 * (0.3 + length(d) / U)) * d : C + d * (1.0 - f * amt * 0.5 - amt * 0.25);
      vec3 c = at(Q, 1.0);
      float w = 1.0 + 6.0 * lights * pow(luma(c), 4.0);
      col += c * w;
      ws += w;
    }
    col /= ws;
  } else if (k == 4) {
    // Motion: both ways, or trailing behind (u_p.y).
    vec2 dir = vec2(cos(u_q.z), sin(u_q.z)) * rad * 3.0;
    col = vec3(0.0);
    float ws = 0.0;
    for (int i = 0; i < 28; i++) {
      vec3 c = at(P + dir * ((float(i) + hash(P + float(i))) / 28.0 - 0.5 * (1.0 - u_p.y)), 1.0);
      float w = 1.0 + 6.0 * lights * pow(luma(c), 4.0);
      col += c * w;
      ws += w;
    }
    col /= ws;
  } else if (k == 5) {
    // Lens blur: sharp in a spot (u_p.y, 0: nowhere) round C.
    float d = length((P - C) / U);
    col = disc(P, rad * (u_p.y > 0.001 ? smoothstep(u_p.y * 0.4, u_p.y * 0.4 + 0.02 + u_r.x * 0.55, d) : 1.0), lights);
  } else if (k == 6) {
    vec3 sharp = at(P, 0.0);
    vec3 soft = disc(P, rad * 1.5, lights);
    vec3 scr = 1.0 - (1.0 - sharp) * (1.0 - soft * u_p.y);
    col = mix(scr, soft, 0.25);
  } else {
    // Spot focus: sharp in a round or oval spot (u_r.w: wide to tall) round C, soft edge (u_r.x).
    vec2 ov = vec2(pow(2.0, (u_r.w - 0.5) * 2.0), pow(2.0, (0.5 - u_r.w) * 2.0));
    float d = length((P - C) / U * ov);
    col = disc(P, rad * smoothstep(u_p.y * 0.4, u_p.y * 0.4 + 0.02 + u_r.x * 0.55, d), lights);
  }
  col *= 1.0 - u_r.z * smoothstep(0.25, 0.95, length((P - u_res * 0.5) / u_res) * 1.3);
  o = vec4(mix(raw(P), clamp(col, 0.0, 1.0), u_q.y), 1.0);
}`,PAINT=EDGES+`
/** The picture with its small details painted away but its edges kept (Kuwahara's filter). */
vec3 kuwa(vec2 P, float rad) {
  vec3 m[4];
  float sd[4];
  float st = max(1.0, rad / 3.0);
  float lod = max(0.0, log2(st) - 0.5);
  for (int q = 0; q < 4; q++) {
    vec2 sg = vec2(q == 0 || q == 2 ? -1.0 : 1.0, q < 2 ? -1.0 : 1.0);
    vec3 sum = vec3(0.0), sq = vec3(0.0);
    for (int j = 0; j <= 3; j++) for (int i = 0; i <= 3; i++) {
      vec3 c = srcLod(clamp(P + sg * vec2(float(i), float(j)) * st, vec2(0.5), u_res - 0.5), lod);
      sum += c;
      sq += c * c;
    }
    m[q] = sum / 16.0;
    vec3 var = sq / 16.0 - m[q] * m[q];
    sd[q] = var.r + var.g + var.b;
  }
  vec3 best = m[0];
  float mn = sd[0];
  for (int q = 1; q < 4; q++) if (sd[q] < mn) { mn = sd[q]; best = m[q]; }
  return best;
}
void main() {
  vec2 P = P0();
  int k = u_kind;
  float s = max(u_size, 2.0);
  float pp = max(u_px, 0.5);
  vec3 col;
  if (k == 0 || k == 5) {
    // Oil: flat dabs with kept edges; thick paint also catches the light on its ridges.
    vec2 wob = (vec2(fbm(P / (s * 1.5)), fbm(P / (s * 1.5) + 9.0)) - 0.5) * s * u_p.y;
    col = kuwa(P + wob, s * 0.6);
    col = mix(vec3(luma(col)), col, 1.0 + 0.4 * u_p.z);
    float br = fbm(vec2(dot(P, vec2(0.9, 0.4)) / (s * 0.25), dot(P, vec2(-0.4, 0.9)) / (s * 1.6)));
    col *= 1.0 + (br - 0.5) * 0.35 * u_p.x;
    if (k == 5) {
      float e = 1.5 * pp;
      float h0 = luma(col) + br * 0.3;
      float hx = luma(kuwa(P + wob + vec2(e, 0.0), s * 0.6)) + fbm(vec2(dot(P + vec2(e, 0.0), vec2(0.9, 0.4)) / (s * 0.25), dot(P + vec2(e, 0.0), vec2(-0.4, 0.9)) / (s * 1.6))) * 0.3;
      col += (h0 - hx) * 1.3 * u_p.w;
    }
  } else if (k == 1 || k == 4) {
    // Watercolor: soft washes that pool darker at their edges, on rough paper. Gouache: flat and opaque.
    vec2 wob = (vec2(fbm(P / (s * 2.0)), fbm(P / (s * 2.0) + 9.0)) - 0.5) * s * 1.5 * u_p.y;
    vec3 base = kuwa(P + wob, s * 0.8);
    if (k == 4) {
      float n = max(3.0, floor(4.0 + 6.0 * u_p.x));
      float l = luma(base);
      col = base * ((floor(l * n) + 0.5) / n / max(l, 0.04));
      col = mix(vec3(luma(col)), col, 1.2) * (0.96 + 0.08 * fbm(P / pp * 0.25));
    } else {
      float e = length(slope(P + wob, s * 0.35));
      float tooth = fbm(P / pp * 0.45);
      vec3 wash = mix(vec3(1.0), base, 0.55 + 0.45 * u_p.x);
      wash = mix(wash, wash * wash, smoothstep(0.05, 0.6, e) * u_p.z);
      wash *= 0.9 + 0.2 * fbm(P / (s * 3.0) + 3.0);
      col = mix(wash, wash * (0.86 + 0.28 * tooth), 0.8) ;
      col = mix(u_paper * (0.93 + 0.14 * tooth), col, smoothstep(0.02, 0.2, 1.0 - luma(base) + 0.25 * u_p.x) );
    }
  } else if (k == 2 || k == 6) {
    // Pastel: soft chalky strokes dragged across rough paper. Crayon: waxy, with gaps.
    float ang = u_q.z + (fbm(P / (s * 4.0)) - 0.5) * 2.0 * u_p.z;
    vec2 dir = vec2(cos(ang), sin(ang));
    col = vec3(0.0);
    for (int i = -4; i <= 4; i++) col += srcLod(clamp(P + dir * float(i) * s * 0.2, vec2(0.5), u_res - 0.5), lodOf(s * 0.25));
    col /= 9.0;
    float grain = fbm(vec2(dot(P, dir) / (s * 1.2), dot(P, vec2(-dir.y, dir.x)) / (pp * 2.6)));
    float tooth = fbm(P / pp * 0.3);
    float need = mix(0.12, 0.72, u_p.y);
    float far = abs(luma(col) - luma(u_paper));
    float hold = smoothstep(need - 0.16, need + 0.16, grain * 0.55 + tooth * 0.45 + (far - 0.35) * 0.45 + (k == 6 ? 0.0 : 0.1));
    col = mix(vec3(luma(col)), col, 1.0 + 0.3 * u_p.x);
    col = mix(u_paper * (0.95 + 0.1 * tooth), col, hold);
  } else {
    // Paper cut: the picture in a few flat layers of paper, each casting a shadow on the one below.
    float n = max(2.0, floor(u_p.x + 0.5));
    float lod = lodOf(s * 0.6);
    float t = luma(srcLod(P, lod));
    float lv = floor(t * n);
    vec2 off = vec2(-0.6, -1.0) * s * 0.35 * u_p.y;
    float lvS = floor(luma(srcLod(clamp(P + off, vec2(0.5), u_res - 0.5), lod)) * n);
    vec3 c = srcLod(P, lodOf(s * 2.0));
    vec3 flat_ = u_cmode == 0 ? mix(vec3((lv + 0.5) / n), c / max(luma(c), 0.08) * ((lv + 0.5) / n), 0.85) : inkOf(c, (lv + 0.5) / n);
    float shadow = step(lv + 0.5, lvS) * 0.35 * u_p.y;
    col = flat_ * (1.0 - shadow) * (0.95 + 0.1 * fbm(P / pp * 0.5) * u_p.z);
  }
  o = vec4(mix(raw(P), clamp(col, 0.0, 1.0), u_q.y), 1.0);
}`,DITHER=`
uniform sampler2D u_cpu;
uniform vec4 u_cpuInfo;    // the worked-out picture's width, height, pixel size, 1 when there is one
uniform int u_algo;
uniform float u_spread;
float bayer(vec2 c, int levels) {
  int bx = int(c.x), by = int(c.y), v = 0;
  for (int i = 0; i < 4; i++) {
    if (i >= levels) break;
    int xb = (bx >> i) & 1, yb = (by >> i) & 1;
    v = (v << 2) | (((xb ^ yb) << 1) | yb);
  }
  return (float(v) + 0.5) / pow(4.0, float(levels));
}
float thresholdAt(vec2 c) {
  int a = u_algo;
  if (a <= 3) return bayer(mod(c, 16.0), a + 1);
  if (a == 4) { vec2 f = fract(c / 6.0) - 0.5; vec2 g = fract(c / 6.0 + 0.5) - 0.5; return clamp(0.5 + (dot(g, g) - dot(f, f)) * 2.0, 0.0, 1.0); }
  if (a == 5) return fract(c.y / 4.0) + 0.125;
  if (a == 6) return fract(c.x / 4.0) + 0.125;
  if (a == 7) return fract((c.x + c.y) / 6.0) + 0.08;
  if (a == 8) return min(fract((c.x + c.y) / 6.0), fract((c.x - c.y) / 6.0)) * 2.0 + 0.08;
  if (a == 9) return fract(length(c - u_res * 0.5 / max(u_size, 1.0)) / 6.0) * 0.9 + 0.05;
  if (a == 10) { vec2 d = c - u_res * 0.5 / max(u_size, 1.0); return fract(length(d) / 8.0 - atan(d.y, d.x) / TAU) * 0.9 + 0.05; }
  if (a == 11) return mod(c.x + c.y, 2.0) * 0.5 + 0.25;
  if (a == 12) return hash(c + u_q.w * 3.3);
  if (a == 13) return fract(52.9829189 * fract(0.06711056 * c.x + 0.00583715 * c.y));
  return 0.5;
}
void main() {
  vec2 P = P0();
  if (u_cpuInfo.w > 0.5) {
    vec2 cell = floor(P / u_cpuInfo.z);
    vec3 c = texelFetch(u_cpu, ivec2(int(cell.x), int(u_cpuInfo.y - 1.0 - cell.y)), 0).rgb;
    o = vec4(mix(raw(P), c, u_q.y), 1.0);
    return;
  }
  float s = max(1.0, floor(u_size + 0.5));
  vec2 cell = floor(P / s);
  vec3 c = srcLod((cell + 0.5) * s, lodOf(s));
  float mv = int(u_time.y + 0.5) > 0 ? lticks(6.0 * u_time.z) : 0.0;
  float th = thresholdAt(cell + vec2(mv, mv * 2.0)) - 0.5;
  vec3 col;
  if (u_cmode == 1) col = luma(c) + th * u_spread > 0.5 ? u_ink : u_paper;
  else if (u_cmode == 2) {
    vec3 a, b; float t;
    nearestTwo(c, a, b, t);
    col = t * 2.0 > 0.5 + th * u_spread ? b : a;
    if (u_spread <= 0.0) col = a;
  } else if (u_cmode == 3) {
    float n = max(2.0, floor(u_p.x + 0.5));
    float v = floor(luma(c) * (n - 1.0) + 0.5 + th * u_spread) / (n - 1.0);
    col = texture(u_map, vec2(clamp(v, 0.002, 0.998), 0.5)).rgb;
  } else {
    float n = max(2.0, floor(u_p.x + 0.5));
    col = floor(c * (n - 1.0) + 0.5 + th * u_spread) / (n - 1.0);
  }
  o = vec4(mix(raw(P), clamp(col, 0.0, 1.0), u_q.y), 1.0);
}`,FRAGS={small:SMALL,cell:CELL,shape:SHAPE,line:LINE,edge:EDGE,tone:TONE,glitch:GLITCH,warp:WARP,blur:BLUR,paint:PAINT,dither:DITHER};var canvas=null,g=null,map=null,ver=0,shown="",subs=new Set;function ensure(aspect=1){let w=aspect>=1?192:Math.max(8,Math.round(192*aspect)),h=aspect>=1?Math.max(8,Math.round(192/aspect)):192;if(canvas&&canvas.width===w&&canvas.height===h)return;let old=canvas;canvas=document.createElement("canvas"),canvas.width=w,canvas.height=h,g=canvas.getContext("2d",{willReadFrequently:!0}),old&&g.drawImage(old,0,0,w,h)}__name(ensure,"ensure");function sync(){let d=g.getImageData(0,0,canvas.width,canvas.height).data,out=new Uint8Array(canvas.width*canvas.height),any=!1;for(let i=0;i<out.length;i++)out[i]=d[i*4+3],out[i]>8&&(any=!0);map=any?{data:out,w:canvas.width,h:canvas.height,id:`p${++ver}`}:null;for(let fn of subs)fn()}__name(sync,"sync");var paintMap=__name(()=>map,"paintMap"),paint={onChange(fn){return subs.add(fn),()=>subs.delete(fn)},load(url,aspect=1){if(ensure(aspect),url===shown)return;if(shown=url,g.clearRect(0,0,canvas.width,canvas.height),!url)return sync();let img=new Image;img.onload=()=>{shown===url&&(g.clearRect(0,0,canvas.width,canvas.height),g.drawImage(img,0,0,canvas.width,canvas.height),sync())},img.onerror=()=>sync(),img.src=url},stroke(x0,y0,x1,y1,size,erase){ensure(canvas?canvas.width/canvas.height:1);let r=Math.max(1.5,size*Math.min(canvas.width,canvas.height)*.5);g.globalCompositeOperation=erase?"destination-out":"source-over",g.strokeStyle="#fff",g.fillStyle="#fff",g.lineCap="round",g.lineJoin="round",g.lineWidth=r*2,g.shadowColor="#fff",g.shadowBlur=erase?0:r*.35,g.beginPath(),g.moveTo(x0*canvas.width,y0*canvas.height),g.lineTo(x1*canvas.width+.01,y1*canvas.height+.01),g.stroke(),g.shadowBlur=0,g.globalCompositeOperation="source-over",sync()},url(){return shown=map?canvas.toDataURL("image/png"):"",shown},clear(){canvas&&(g.clearRect(0,0,canvas.width,canvas.height),shown="",sync())}};var LIB="https://cdn.jsdelivr.net/npm/@huggingface/transformers@4.3.2",MODEL="onnx-community/depth-anything-v2-small";var WORKER=`
import { pipeline, RawImage, env } from '${LIB}';
env.allowLocalModels = false;
let pipe = null;
async function load() {
  if (pipe) return pipe;
  const progress = (p) => {
    if (p.status === 'progress' && p.total) self.postMessage({ type: 'progress', loaded: p.loaded, total: p.total, file: p.file });
  };
  if (self.navigator && self.navigator.gpu) {
    try {
      pipe = await pipeline('depth-estimation', '${MODEL}', { device: 'webgpu', dtype: 'fp16', progress_callback: progress });
      return pipe;
    } catch (e) {
      pipe = null;
    }
  }
  pipe = await pipeline('depth-estimation', '${MODEL}', { device: 'wasm', dtype: 'q8', progress_callback: progress });
  return pipe;
}
self.onmessage = async (e) => {
  const { id, blob } = e.data;
  try {
    const p = await load();
    const img = await RawImage.fromBlob(blob);
    const out = await p(img);
    const d = out.depth;
    const data = d.channels === 1 ? d.data : d.grayscale().data;
    self.postMessage({ type: 'done', id, data, w: d.width, h: d.height });
  } catch (err) {
    self.postMessage({ type: 'error', id, message: String((err && err.message) || err) });
  }
};
`,worker=null,state={status:"none",key:"",map:null,progress:0,error:""},busy=null,queued=null,nextId=1,version=0,listeners=new Set,set=__name(patch=>{state={...state,...patch};for(let fn of listeners)fn(state)},"set"),depthState=__name(()=>state,"depthState");function onDepth(fn){return listeners.add(fn),()=>listeners.delete(fn)}__name(onDepth,"onDepth");var depthFor=__name(key=>state.status==="ready"&&state.key===key?state.map:null,"depthFor");function otsu(data){let hist=new Float64Array(256);for(let i=0;i<data.length;i++)hist[data[i]]++;let n=data.length,sum=0;for(let i=0;i<256;i++)sum+=i*hist[i];let sumB=0,wB=0,best=0,at=128;for(let t=0;t<256;t++){if(wB+=hist[t],!wB)continue;let wF=n-wB;if(!wF)break;sumB+=t*hist[t];let mB=sumB/wB,mF=(sum-sumB)/wF,between=wB*wF*(mB-mF)*(mB-mF);between>best&&(best=between,at=t)}return(at+.5)/255}__name(otsu,"otsu");function start(){if(worker)return worker;let url=URL.createObjectURL(new Blob([WORKER],{type:"text/javascript"}));return worker=new Worker(url,{type:"module"}),worker.onmessage=e=>{let m=e.data;if(m.type==="progress"){set({progress:Math.min(.99,m.loaded/m.total)});return}let job=busy;if(busy=null,!(!job||m.id!==job.id)){if(m.type==="done"){let data=m.data instanceof Uint8Array?m.data:Uint8Array.from(m.data);queued||set({status:"ready",key:job.key,map:{data,w:m.w,h:m.h,auto:otsu(data),version:++version,id:`d${version}`},progress:1,error:""})}else queued||set({status:"error",key:job.key,map:null,error:m.message});queued?.blob&&run()}},worker.onerror=e=>{console.error("AI worker",e.message,e.filename,e.lineno),busy=null,queued=null,set({status:"error",map:null,error:e.message||"The AI model could not start in this browser."}),worker?.terminate(),worker=null},worker}__name(start,"start");function run(){let job=queued;queued=null,job&&(busy={id:nextId++,key:job.key},set({status:"working",key:job.key,map:null,error:""}),start().postMessage({id:busy.id,blob:job.blob}))}__name(run,"run");function requestDepth(source,key){if(state.key===key&&(state.status==="ready"||state.status==="working")||queued?.key===key||busy?.key===key||state.status==="error"&&state.key===key)return;let sw=source.videoWidth||source.naturalWidth||source.width,sh=source.videoHeight||source.naturalHeight||source.height;if(!sw||!sh)return;let k=Math.min(1,640/Math.max(sw,sh)),c=document.createElement("canvas");c.width=Math.max(1,Math.round(sw*k)),c.height=Math.max(1,Math.round(sh*k)),c.getContext("2d").drawImage(source,0,0,c.width,c.height);let pending={key,blob:null};queued=pending,busy||set({status:"working",key,map:null,error:"",progress:state.progress}),c.toBlob(blob=>{if(queued===pending){if(!blob){queued=null,set({status:"error",key,error:"The picture could not be read."});return}pending.blob=blob,busy||run()}},"image/png")}__name(requestDepth,"requestDepth");function retryDepth(){state.status==="error"&&set({status:"none",key:"",error:""})}__name(retryDepth,"retryDepth");var LIB2="https://cdn.jsdelivr.net/npm/@huggingface/transformers@4.3.2",MODEL2="Xenova/slimsam-77-uniform";var WORKER2=`
import { AutoModel, AutoProcessor, RawImage, Tensor, env } from '${LIB2}';
env.allowLocalModels = false;
let model = null, processor = null, cur = null, last = null;
const post = (m, t) => self.postMessage(m, t || []);
async function load() {
  if (model) return;
  const progress = (p) => {
    if (p.status === 'progress' && p.total) post({ type: 'progress', loaded: p.loaded, total: p.total, file: p.file });
  };
  processor = await AutoProcessor.from_pretrained('${MODEL2}');
  const tries = self.navigator && self.navigator.gpu ? [['webgpu', 'fp16'], ['wasm', 'q8']] : [['wasm', 'q8']];
  let err = null;
  for (const [device, dtype] of tries) {
    try {
      model = await AutoModel.from_pretrained('${MODEL2}', { device, dtype, progress_callback: progress });
      return;
    } catch (e) {
      err = e;
      model = null;
    }
  }
  throw err;
}
async function handle(m) {
  try {
    await load();
    if (m.type === 'embed') {
      if (!cur || cur.key !== m.key) {
        const image = await RawImage.fromBlob(m.blob);
        const inputs = await processor(image);
        const emb = await model.get_image_embeddings(inputs);
        cur = { key: m.key, inputs, emb };
      }
      post({ type: 'embedded', key: m.key });
      return;
    }
    if (!cur || cur.key !== m.key) {
      post({ type: 'mask', id: m.id, stale: true });
      return;
    }
    const sz = cur.inputs.reshaped_input_sizes[0];
    const rh = Number(sz[0]), rw = Number(sz[1]);
    const pts = m.points;
    const args = { ...cur.emb };
    args.input_points = new Tensor('float32', Float32Array.from(pts.flatMap((p) => [p[0] * rw, p[1] * rh])), [1, 1, pts.length, 2]);
    args.input_labels = new Tensor('int64', BigInt64Array.from(pts.map((p) => BigInt(p[2]))), [1, 1, pts.length]);
    if (m.box) args.input_boxes = new Tensor('float32', Float32Array.from([m.box[0] * rw, m.box[1] * rh, m.box[2] * rw, m.box[3] * rh]), [1, 1, 4]);
    const out = await model(args);
    const masks = await processor.post_process_masks(out.pred_masks, cur.inputs.original_sizes, cur.inputs.reshaped_input_sizes);
    const mk = masks[0];
    const dims = mk.dims;
    const H = dims[dims.length - 2], W = dims[dims.length - 1];
    const n = dims[dims.length - 3] || 1;
    const scores = out.iou_scores.data;
    let best = 0;
    // One point says little about how much is wanted: the middle-sized mask is usually the thing
    // itself (not a part of it, nor everything round it). More points, a box: the best scored.
    if (pts.length === 1 && !m.box && n >= 3) best = 1;
    else for (let i = 1; i < n; i++) if (scores[i] > scores[best]) best = i;
    const size = W * H;
    const data = new Uint8Array(size);
    const src = mk.data;
    for (let i = 0; i < size; i++) data[i] = src[best * size + i] ? 255 : 0;
    post({ type: 'mask', id: m.id, data, w: W, h: H, score: Number(scores[best]) }, [data.buffer]);
  } catch (err) {
    post({ type: 'error', id: m.id, key: m.key, message: String((err && err.message) || err) });
  }
}
let chain = Promise.resolve();
self.onmessage = (e) => {
  chain = chain.then(() => handle(e.data));
};
`,worker2=null,embeddedKey="",nextId2=1,version2=0,listeners2=new Set,kinds={manual:{sig:"",inflight:null,queued:null,map:null,status:"none",error:""},subject:{sig:"",inflight:null,queued:null,map:null,status:"none",error:""}},progress=0,notify=__name(()=>{for(let fn of listeners2)fn(selectState())},"notify");function onSelect(fn){return listeners2.add(fn),()=>listeners2.delete(fn)}__name(onSelect,"onSelect");var selectState=__name(()=>({manual:kinds.manual,subject:kinds.subject,progress}),"selectState"),selectionMap=__name(()=>kinds.manual.status==="ready"?kinds.manual.map:null,"selectionMap");function keepFor(key){for(let k of Object.values(kinds))k.map&&k.map.key!==key&&(k.map=null,k.status="none",k.sig="")}__name(keepFor,"keepFor");var subjectMap=__name(()=>kinds.subject.status==="ready"?kinds.subject.map:null,"subjectMap"),selectUi={on:!1,kind:"select",mode:"add",brush:.12,subs:new Set,set(patch){Object.assign(this,patch);for(let fn of this.subs)fn(this)}};function parsePts(s){return s?s.split(";").map(p=>p.split(",").map(Number)).filter(p=>p.length===3&&p.every(Number.isFinite)).slice(0,40):[]}__name(parsePts,"parsePts");var formatPts=__name(pts=>pts.map(p=>`${p[0].toFixed(3)},${p[1].toFixed(3)},${p[2]?1:0}`).join(";"),"formatPts");function start2(){if(worker2)return worker2;let url=URL.createObjectURL(new Blob([WORKER2],{type:"text/javascript"}));return worker2=new Worker(url,{type:"module"}),worker2.onmessage=e=>{let m=e.data;if(m.type==="progress"){progress=Math.min(.99,m.loaded/m.total),notify();return}if(m.type==="embedded"){progress=1;return}for(let name of Object.keys(kinds)){let k=kinds[name];if(!k.inflight||k.inflight.id!==m.id)continue;let job=k.inflight;if(k.inflight=null,m.type==="mask"&&!m.stale&&job.sig===k.sig){let map2={data:m.data,w:m.w,h:m.h,id:`s${++version2}`,score:m.score,key:job.key},ok=job.check?job.check(map2):!0;k.map=ok?map2:null,k.status=ok?"ready":"fallback",k.error=""}else m.type==="error"&&job.sig===k.sig&&(k.status="error",k.error=m.message,k.map=null);k.queued&&send(name),notify()}},worker2.onerror=e=>{console.error("AI worker",e.message,e.filename,e.lineno);for(let k of Object.values(kinds))k.inflight=null,k.queued=null,k.status="error",k.error=e.message||"The AI model could not start in this browser.";worker2?.terminate(),worker2=null,embeddedKey="",notify()},worker2}__name(start2,"start");function blobOf(source){let sw=source.videoWidth||source.naturalWidth||source.width,sh=source.videoHeight||source.naturalHeight||source.height;if(!sw||!sh)return null;let k=Math.min(1,1024/Math.max(sw,sh)),c=document.createElement("canvas");return c.width=Math.max(1,Math.round(sw*k)),c.height=Math.max(1,Math.round(sh*k)),c.getContext("2d").drawImage(source,0,0,c.width,c.height),new Promise(resolve=>c.toBlob(resolve,"image/png"))}__name(blobOf,"blobOf");var embedding=null;function ensureEmbedded(source,key){if(embeddedKey===key)return Promise.resolve(!0);if(embedding?.key===key)return embedding.promise;let p=blobOf(source);if(!p)return Promise.resolve(!1);let promise=p.then(blob=>blob?(start2().postMessage({type:"embed",key,blob}),embeddedKey=key,!0):!1);return embedding={key,promise},promise}__name(ensureEmbedded,"ensureEmbedded");function send(name){let k=kinds[name],job=k.queued;k.queued=null,job&&(k.inflight={...job,id:nextId2++},start2().postMessage({type:"decode",id:k.inflight.id,key:job.key,points:job.points,box:job.box||null}))}__name(send,"send");function ask(name,source,key,job){let k=kinds[name];k.sig===job.sig&&k.status!=="error"||(k.sig=job.sig,k.status="working",k.error="",k.map=null,notify(),ensureEmbedded(source,key).then(ok=>{!ok||k.sig!==job.sig||(k.queued={...job,key},k.inflight||send(name))}))}__name(ask,"ask");function requestSelection(source,key,ptsText){let pts=parsePts(ptsText),k=kinds.manual;if(!pts.length){k.sig!==`${key}|`&&(k.sig=`${key}|`,k.status="empty",k.map=null,notify());return}ask("manual",source,key,{sig:`${key}|${ptsText}`,points:pts})}__name(requestSelection,"requestSelection");function requestSubject(source,key,depth,cut){let c=Math.round(cut*100)/100,sig=`${key}|${depth.id??depth.version}|${c}`;if(kinds.subject.sig===sig)return;let pr=subjectPrompt(depth,c);if(!pr){kinds.subject.sig=sig,kinds.subject.status="fallback",kinds.subject.map=null,notify();return}ask("subject",source,key,{sig,points:pr.points,box:pr.box,check:__name(map2=>overlap(map2,pr)>.35,"check")})}__name(requestSubject,"requestSubject");function subjectPrompt(depth,cut){let{data,w,h}=depth,s=Math.max(1,Math.ceil(Math.max(w,h)/160)),gw=Math.ceil(w/s),gh=Math.ceil(h/s),t=cut*255,near=new Uint8Array(gw*gh);for(let y=0;y<gh;y++)for(let x=0;x<gw;x++)near[y*gw+x]=data[Math.min(h-1,y*s)*w+Math.min(w-1,x*s)]>=t?1:0;let label=new Int32Array(gw*gh),stack=new Int32Array(gw*gh),best=0,bestSize=0,id=0;for(let i=0;i<near.length;i++){if(!near[i]||label[i])continue;id++;let n=0,top=0;for(stack[top++]=i,label[i]=id;top;){let j=stack[--top];n++;let x=j%gw,y=j/gw|0,nb=[x>0?j-1:-1,x<gw-1?j+1:-1,y>0?j-gw:-1,y<gh-1?j+gw:-1];for(let q of nb)q>=0&&near[q]&&!label[q]&&(label[q]=id,stack[top++]=q)}n>bestSize&&(bestSize=n,best=id)}if(!best||bestSize<gw*gh*.01||bestSize>gw*gh*.92)return null;let x0=gw,y0=gh,x1=0,y1=0,sx=0,sy=0;for(let i=0;i<label.length;i++){if(label[i]!==best)continue;let x=i%gw,y=i/gw|0;x0=Math.min(x0,x),y0=Math.min(y0,y),x1=Math.max(x1,x),y1=Math.max(y1,y),sx+=x,sy+=y}let cx=sx/bestSize,cy=sy/bestSize,pi=-1,pd=1/0;for(let i=0;i<label.length;i++){if(label[i]!==best)continue;let d=(i%gw-cx)**2+((i/gw|0)-cy)**2;d<pd&&(pd=d,pi=i)}return{box:[x0/gw,y0/gh,(x1+1)/gw,(y1+1)/gh],points:[[(pi%gw+.5)/gw,((pi/gw|0)+.5)/gh,1]],part:{label,best,gw,gh}}}__name(subjectPrompt,"subjectPrompt");function overlap(map2,pr){let{label,best,gw,gh}=pr.part,inter=0,uni=0;for(let y=0;y<gh;y++)for(let x=0;x<gw;x++){let a=label[y*gw+x]===best,b=map2.data[Math.min(map2.h-1,Math.floor((y+.5)/gh*map2.h))*map2.w+Math.min(map2.w-1,Math.floor((x+.5)/gw*map2.w))]>127;a&&b&&inter++,(a||b)&&uni++}return uni?inter/uni:0}__name(overlap,"overlap");var KERNELS={fs:{div:16,k:[[1,0,7],[-1,1,3],[0,1,5],[1,1,1]]},atkinson:{div:8,k:[[1,0,1],[2,0,1],[-1,1,1],[0,1,1],[1,1,1],[0,2,1]]},jjn:{div:48,k:[[1,0,7],[2,0,5],[-2,1,3],[-1,1,5],[0,1,7],[1,1,5],[2,1,3],[-2,2,1],[-1,2,3],[0,2,5],[1,2,3],[2,2,1]]},stucki:{div:42,k:[[1,0,8],[2,0,4],[-2,1,2],[-1,1,4],[0,1,8],[1,1,4],[2,1,2],[-2,2,1],[-1,2,2],[0,2,4],[1,2,2],[2,2,1]]},burkes:{div:32,k:[[1,0,8],[2,0,4],[-2,1,2],[-1,1,4],[0,1,8],[1,1,4],[2,1,2]]},sierra:{div:32,k:[[1,0,5],[2,0,3],[-2,1,2],[-1,1,4],[0,1,5],[1,1,4],[2,1,2],[-1,2,2],[0,2,3],[1,2,2]]},sierralite:{div:4,k:[[1,0,2],[-1,1,1],[0,1,1]]}};function diffuse(rgba,w,h,{algo="fs",palette=null,n=2,spread=1,ink=[1,1,1],paper=[0,0,0],mono=!1,source=!1,levels=2}){let K=KERNELS[algo]||KERNELS.fs,out=new Uint8Array(w*h*4),buf=new Float32Array(w*h*3);for(let i=0,j=0;i<w*h;i++,j+=3)buf[j]=rgba[i*4],buf[j+1]=rgba[i*4+1],buf[j+2]=rgba[i*4+2];let pal=[];if(mono)pal.push([paper[0]*255,paper[1]*255,paper[2]*255],[ink[0]*255,ink[1]*255,ink[2]*255]);else if(!source&&palette)for(let i=0;i<n;i++)pal.push([palette[i*4],palette[i*4+1],palette[i*4+2]]);let lv=Math.max(2,Math.min(8,levels||2)),k=Math.max(0,Math.min(2,spread)),monoLum=mono?[0,255]:null;for(let y=0;y<h;y++){let rev=(y&1)===1;for(let xi=0;xi<w;xi++){let x=rev?w-1-xi:xi,j=(y*w+x)*3,r=buf[j],g2=buf[j+1],b=buf[j+2],nr,ng,nb,er,eg,eb;if(mono){let l=.2126*r+.7152*g2+.0722*b,on=l>=127.5?1:0,c=pal[on];nr=c[0],ng=c[1],nb=c[2];let e=l-monoLum[on];er=e,eg=e,eb=e}else if(source||!pal.length){let q=__name(v=>Math.round(Math.max(0,Math.min(255,v))/255*(lv-1))*(255/(lv-1)),"q");nr=q(r),ng=q(g2),nb=q(b),er=r-nr,eg=g2-ng,eb=b-nb}else{let best=0,bd=1/0;for(let i=0;i<pal.length;i++){let c2=pal[i],dr=r-c2[0],dg=g2-c2[1],db=b-c2[2],d=dr*dr*.3+dg*dg*.59+db*db*.11;d<bd&&(bd=d,best=i)}let c=pal[best];nr=c[0],ng=c[1],nb=c[2],er=r-nr,eg=g2-ng,eb=b-nb}let o=((h-1-y)*w+x)*4;out[o]=nr,out[o+1]=ng,out[o+2]=nb,out[o+3]=255,er*=k,eg*=k,eb*=k,er=Math.max(-255,Math.min(255,er)),eg=Math.max(-255,Math.min(255,eg)),eb=Math.max(-255,Math.min(255,eb));for(let t=0;t<K.k.length;t++){let dx=rev?-K.k[t][0]:K.k[t][0],xx=x+dx,yy=y+K.k[t][1];if(xx<0||xx>=w||yy>=h)continue;let f=K.k[t][2]/K.div,q=(yy*w+xx)*3;buf[q]+=er*f,buf[q+1]+=eg*f,buf[q+2]+=eb*f}}}return out}__name(diffuse,"diffuse");function medianCut(rgba,n=8){let px=[];for(let i=0;i<rgba.length;i+=4)px.push([rgba[i],rgba[i+1],rgba[i+2]]);if(!px.length)return["#000000","#ffffff"];let boxes=[px],want=Math.max(2,Math.min(32,Math.round(n)));for(;boxes.length<want;){let bi=-1,bestRange=0,bestCh=0;if(boxes.forEach((b2,i)=>{if(!(b2.length<2))for(let c=0;c<3;c++){let lo=255,hi=0;for(let p of b2)p[c]<lo&&(lo=p[c]),p[c]>hi&&(hi=p[c]);let range=(hi-lo)*(c===1?1.2:1);range>bestRange&&(bestRange=range,bi=i,bestCh=c)}}),bi<0||bestRange<2)break;let b=boxes[bi].sort((p,q)=>p[bestCh]-q[bestCh]),mid=b.length>>1;boxes.splice(bi,1,b.slice(0,mid),b.slice(mid))}let cols=boxes.map(b=>{let r=0,g2=0,bl=0;for(let p of b)r+=p[0],g2+=p[1],bl+=p[2];return[r/b.length,g2/b.length,bl/b.length]});return cols.sort((p,q)=>.2126*p[0]+.7152*p[1]+.0722*p[2]-(.2126*q[0]+.7152*q[1]+.0722*q[2])),cols.map(c=>`#${c.map(v=>Math.round(v).toString(16).padStart(2,"0")).join("")}`)}__name(medianCut,"medianCut");var EDGE_GLYPHS=["|","/","-","\\"],MAX_GLYPHS=156,TILE_STEPS=[20,28,40,56,80,112,144],BG_IDS={paper:0,picture:1,dim:1,blur:2,clear:3},CMODE_IDS={source:0,mono:1,palette:2,map:3},MIRROR_IDS={none:0,h:1,v:2,quad:3};function splitChars(str){let list;try{list=[...new Intl.Segmenter(void 0,{granularity:"grapheme"}).segment(String(str))].map(s=>s.segment)}catch{list=Array.from(String(str))}return list.filter(c=>!/^[\n\r\t​️]*$/.test(c)||c===" ")}__name(splitChars,"splitChars");function hexRgb(hex){let m=/^#?([0-9a-f]{6})$/i.exec(hex||""),n=m?parseInt(m[1],16):0;return[(n>>16&255)/255,(n>>8&255)/255,(n&255)/255]}__name(hexRgb,"hexRgb");function buildAtlas({chars,font,aspect,tileH,color=!1,sort=!0,edges=!0}){let tileW=Math.max(8,Math.round(tileH*aspect)),css=(FONTS.find(f=>f.value===font)||FONTS[0]).css,draw=__name(list=>{let cols=Math.min(16,Math.max(1,list.length)),rows=Math.max(1,Math.ceil(list.length/cols)),c=document.createElement("canvas");c.width=cols*tileW,c.height=rows*tileH;let ctx=c.getContext("2d",{willReadFrequently:!0});ctx.font=css.replace("SIZE","100");let adv=Math.max(20,ctx.measureText("M").width),fs=Math.max(6,Math.min(tileH*.8,tileW*.9*100/adv));ctx.font=css.replace("SIZE",String(fs));let mm=ctx.measureText("Mg"),asc=mm.actualBoundingBoxAscent||fs*.72,desc2=mm.actualBoundingBoxDescent||fs*.2,base=tileH/2+(asc-desc2)/2;return ctx.textAlign="center",ctx.textBaseline="alphabetic",ctx.fillStyle="#ffffff",list.forEach((ch,i)=>{if(ch===" ")return;let x=i%cols*tileW,y=Math.floor(i/cols)*tileH;ctx.save(),ctx.beginPath(),ctx.rect(x,y,tileW,tileH),ctx.clip();let w=ctx.measureText(ch).width,k=w>tileW*.94?tileW*.94/w:1;ctx.translate(x+tileW/2,y+base),k<1&&ctx.scale(k,Math.max(k,.72)),ctx.fillText(ch,0,0),ctx.restore()}),{c,ctx,cols,rows}},"draw"),measure=__name((a2,list)=>{let data=a2.ctx.getImageData(0,0,a2.c.width,a2.c.height).data,W=a2.c.width;return list.map((ch,i)=>{let x0=i%a2.cols*tileW,y0=Math.floor(i/a2.cols)*tileH,parts=[0,0,0,0,0,0],counts=[0,0,0,0,0,0],r=0,g2=0,b=0,wsum=0;for(let y=0;y<tileH;y++){let pj=Math.min(2,Math.floor(y*3/tileH));for(let x=0;x<tileW;x++){let k=((y0+y)*W+x0+x)*4,al=data[k+3]/255,lum=color?(.2126*data[k]+.7152*data[k+1]+.0722*data[k+2])/255:1,pi=pj*2+(x*2<tileW?0:1);parts[pi]+=al*lum,counts[pi]++,r+=data[k]*al,g2+=data[k+1]*al,b+=data[k+2]*al,wsum+=al}}for(let p=0;p<6;p++)parts[p]/=Math.max(1,counts[p]);let density=parts.reduce((s,v)=>s+v,0)/6;return{ch,parts,density,rgb:wsum>0?[r/wsum,g2/wsum,b/wsum]:[0,0,0]}})},"measure"),ramp=[...new Set(chars)].slice(0,MAX_GLYPHS-4);if(ramp.length||(ramp=[" ",".",":","+","#","@"]),sort){let first=draw(ramp);ramp=measure(first,ramp).map((x,i)=>({ch:x.ch,d:x.density,i})).sort((p,q)=>p.d-q.d||p.i-q.i).map(x=>x.ch)}let all=edges&&!color?[...ramp,...EDGE_GLYPHS]:ramp,a=draw(all),m=measure(a,all),maxD=Math.max(1e-4,...m.slice(0,ramp.length).map(x=>x.density)),desc=new Uint8Array(480*4);return m.forEach((x,i)=>{let real=x.density/maxD,place=i<ramp.length&&sort&&ramp.length>1?real*.35+i/(ramp.length-1)*.65:real,k=x.density>1e-5?place/x.density:0,q=__name(v=>Math.max(0,Math.min(255,Math.round(v*k*255))),"q");desc.set([q(x.parts[0]),q(x.parts[1]),q(x.parts[2]),q(x.parts[3])],i*4),desc.set([q(x.parts[4]),q(x.parts[5]),q(x.density),255],(160+i)*4),desc.set([Math.round(x.rgb[0]),Math.round(x.rgb[1]),Math.round(x.rgb[2]),255],(320+i)*4)}),{canvas:a.c,cols:a.cols,rows:a.rows,n:ramp.length,chars:ramp,desc,edgeBase:all.length>ramp.length?ramp.length:-1,color,tileW,tileH}}__name(buildAtlas,"buildAtlas");function floorParts(m,cut){let s=Math.max(1,Math.ceil(Math.max(m.w,m.h)/160)),gw=Math.ceil(m.w/s),gh=Math.ceil(m.h/s),near=new Uint8Array(gw*gh);for(let y=0;y<gh;y++)for(let x=0;x<gw;x++)near[y*gw+x]=m.data[Math.min(m.h-1,y*s)*m.w+Math.min(m.w-1,x*s)]>=cut?1:0;let label=new Int32Array(gw*gh),stack=new Int32Array(gw*gh),parts=[];for(let i=0;i<near.length;i++){if(!near[i]||label[i])continue;let id=parts.length+1,part={id,n:0,top:gh,bottom:0},sp=0;for(stack[sp++]=i,label[i]=id;sp;){let j=stack[--sp],x=j%gw,y=j/gw|0;part.n++,part.top=Math.min(part.top,y),part.bottom=Math.max(part.bottom,y);for(let q of[x>0?j-1:-1,x<gw-1?j+1:-1,y>0?j-gw:-1,y<gh-1?j+gw:-1])q>=0&&near[q]&&!label[q]&&(label[q]=id,stack[sp++]=q)}parts.push(part)}if(parts.length<2)return null;let main=parts.reduce((a,b)=>b.n>a.n?b:a),gone=new Set(parts.filter(p=>p!==main&&p.bottom>=gh-1&&p.bottom-p.top<gh*.2).map(p=>p.id));if(!gone.size)return null;let grid=new Uint8Array(gw*gh);for(let i=0;i<grid.length;i++){if(!gone.has(label[i]))continue;let x=i%gw,y=i/gw|0;for(let dy=-1;dy<=1;dy++)for(let dx=-1;dx<=1;dx++){let q=(y+dy)*gw+x+dx;x+dx>=0&&x+dx<gw&&y+dy>=0&&y+dy<gh&&label[q]!==main.id&&(grid[q]=1)}}return{grid,gw,gh,s}}__name(floorParts,"floorParts");var _Stylize=class _Stylize{constructor(){this.canvas=document.createElement("canvas");let gl=this.canvas.getContext("webgl2",{alpha:!0,premultipliedAlpha:!1,preserveDrawingBuffer:!0,antialias:!1,depth:!1,stencil:!1});if(!gl)throw new Error("WebGL 2 is not available");this.gl=gl,this.progs=new Map,this.broken=new Set,this.vao=gl.createVertexArray(),this.srcTex=this._tex(gl.LINEAR_MIPMAP_LINEAR,gl.LINEAR),this.palTex=this._tex(gl.NEAREST,gl.NEAREST),this.mapTex=this._tex(gl.LINEAR,gl.LINEAR),this.atlasTex=this._tex(gl.LINEAR_MIPMAP_LINEAR,gl.LINEAR),this.descTex=this._tex(gl.NEAREST,gl.NEAREST),this.textTex=this._tex(gl.NEAREST,gl.NEAREST),this.cpuTex=this._tex(gl.NEAREST,gl.NEAREST),this.grid=this._target(gl.NEAREST,gl.NEAREST),this.a=this._target(gl.LINEAR_MIPMAP_LINEAR,gl.LINEAR),this.b=this._target(gl.LINEAR_MIPMAP_LINEAR,gl.LINEAR),this.m=this._target(gl.LINEAR_MIPMAP_LINEAR,gl.LINEAR),this.depthTex=this._tex(gl.LINEAR,gl.LINEAR),this.depthVer=0,this.depth2Tex=this._tex(gl.LINEAR,gl.LINEAR),this.shapeTex=this._tex(gl.LINEAR_MIPMAP_LINEAR,gl.LINEAR),this.shapeVer="",this.shape=null,this.depth2Ver=0,this.small=this._target(gl.NEAREST,gl.NEAREST),this.keys={},this.auto=null,this.last=null,gl.disable(gl.DEPTH_TEST),gl.disable(gl.BLEND)}_tex(min,mag){let gl=this.gl,t=gl.createTexture();return gl.bindTexture(gl.TEXTURE_2D,t),gl.texParameteri(gl.TEXTURE_2D,gl.TEXTURE_MIN_FILTER,min),gl.texParameteri(gl.TEXTURE_2D,gl.TEXTURE_MAG_FILTER,mag),gl.texParameteri(gl.TEXTURE_2D,gl.TEXTURE_WRAP_S,gl.CLAMP_TO_EDGE),gl.texParameteri(gl.TEXTURE_2D,gl.TEXTURE_WRAP_T,gl.CLAMP_TO_EDGE),t}_target(min,mag){let gl=this.gl;return{tex:this._tex(min,mag),fbo:gl.createFramebuffer(),w:0,h:0}}_size(t,w,h){let gl=this.gl;t.w===w&&t.h===h||(t.w=w,t.h=h,gl.bindTexture(gl.TEXTURE_2D,t.tex),gl.texImage2D(gl.TEXTURE_2D,0,gl.RGBA8,w,h,0,gl.RGBA,gl.UNSIGNED_BYTE,null),gl.bindFramebuffer(gl.FRAMEBUFFER,t.fbo),gl.framebufferTexture2D(gl.FRAMEBUFFER,gl.COLOR_ATTACHMENT0,gl.TEXTURE_2D,t.tex,0))}_prog(name){if(this.progs.has(name))return this.progs.get(name);let gl=this.gl,fs={grid:COMMON+GRID,glyph:COMMON+GLYPH,copy:COMMON+COPY,area:COMMON+AREA,pre:PRE,post:POST}[name]||(FRAGS[name]?COMMON+FRAGS[name]:null),p=null;if(fs){let mk=__name((type,src)=>{let s=gl.createShader(type);return gl.shaderSource(s,src),gl.compileShader(s),s},"mk"),v=mk(gl.VERTEX_SHADER,VS),f=mk(gl.FRAGMENT_SHADER,fs),prog=gl.createProgram();if(gl.attachShader(prog,v),gl.attachShader(prog,f),gl.linkProgram(prog),gl.getProgramParameter(prog,gl.LINK_STATUS))p={prog,loc:new Map};else if(!gl.isContextLost()){let log=`${gl.getShaderInfoLog(f)||""}${gl.getProgramInfoLog(prog)||""}`;console.error(`Stylize: the "${name}" shader did not compile
${log}`),this.errors=[...this.errors||[],`${name}: ${log.slice(0,400)}`]}gl.deleteShader(v),gl.deleteShader(f)}return this.progs.set(name,p),p}_use(p){this.gl.useProgram(p.prog),this.cur=p,this.unit=0}_loc(name){let p=this.cur;return p.loc.has(name)||p.loc.set(name,this.gl.getUniformLocation(p.prog,name)),p.loc.get(name)}_f(name,...v){let l=this._loc(name);if(!l)return;let gl=this.gl;v.length===1?gl.uniform1f(l,v[0]):v.length===2?gl.uniform2f(l,v[0],v[1]):v.length===3?gl.uniform3f(l,v[0],v[1],v[2]):gl.uniform4f(l,v[0],v[1],v[2],v[3])}_i(name,v){let l=this._loc(name);l&&this.gl.uniform1i(l,v)}_t(name,tex){let l=this._loc(name);if(!l)return;let gl=this.gl;gl.activeTexture(gl.TEXTURE0+this.unit),gl.bindTexture(gl.TEXTURE_2D,tex),gl.uniform1i(l,this.unit),this.unit++}_quad(target,w,h){let gl=this.gl;gl.bindFramebuffer(gl.FRAMEBUFFER,target?target.fbo:null),gl.viewport(0,0,w,h),gl.bindVertexArray(this.vao),gl.drawArrays(gl.TRIANGLES,0,3)}_common(art,style,{w,h,px,size,time,loop=0}){let d2r=Math.PI/180;if(this._t("u_src",this.srcNow||this.srcTex),this._f("u_res",w,h),this._f("u_px",px),this._f("u_size",size),style.id==="aura"){let sp=this.split||{at:.45,rimDark:!1},light=art.p3>1.5||!(art.p3>.5)&&sp.rimDark,at=Math.min(.95,Math.max(.05,sp.at+((art.p5??.5)-.5)*(light?-.7:.7)));this._f("u_p",art.p1,art.p2,light?1:0,art.p4),this._f("u_r",at,art.p6??.5,art.p7??.5,art.p8??.5);let key=`${light}:${at.toFixed(3)}`;if(sp.Y&&sp.key!==key){sp.key=key;let n=0,sx=0,sy=0,sxx=0,syy=0,inY=0,outY=0;sp.Y.forEach((y,i)=>{if(y>at!==light){outY+=y;return}inY+=y;let x=(i%sp.side+.5)/sp.side,r=(Math.floor(i/sp.side)+.5)/sp.side;n++,sx+=x,sy+=r,sxx+=x*x,syy+=r*r}),sp.box=n>8?[sx/n,sy/n,Math.sqrt(Math.max(0,sxx/n-(sx/n)**2)),Math.sqrt(Math.max(0,syy/n-(sy/n)**2))]:[.5,.5,.2,.2];let rest=sp.Y.length-n;sp.gap=n>8&&rest>8?Math.min(1,Math.max(.12,Math.abs(inY/n-outY/rest))):.4}let found=this.shape;this._f("u_aura",...(found?found.box:sp.box)||[.5,.5,.2,.2]),this._f("u_aura2",found?1:sp.gap||.4,found?1:0,found?found.w:1,found?found.h:1),this._f("u_aura3",art.p9??.4,art.p10??.6,art.p11??1,Math.round(art.p12??0)),this._f("u_aura4",art.p13??0,0,0,0),this._t("u_shape",this.shapeTex)}else this._f("u_p",art.p1,art.p2,art.p3,art.p4),this._f("u_r",art.p5??.5,art.p6??.5,art.p7??.5,art.p8??.5);this._f("u_q",art.detail,art.amount,art.angle*d2r,art.seed),this._f("u_tone",art.bright,art.contrast,art.invert?1:0,art.sat),this._f("u_lv",...this.lvNow||[0,1]),this._f("u_ink",...hexRgb(art.ink)),this._f("u_ink2",...hexRgb(art.ink2)),this._f("u_paper",...hexRgb(art.paper)),this._i("u_cmode",CMODE_IDS[art.colorMode]??0),this._t("u_pal",this.palTex),this._i("u_palN",this.palN||2),this._t("u_map",this.mapTex),this._f("u_time",time,Math.max(0,ANIM_IDS.indexOf(art.anim)),art.animSpeed,art.animAmount),this._f("u_loop",loop),this._f("u_bg",BG_IDS[art.bg]??0,art.bg==="picture"?1:art.bgAmount),this._f("u_lift",art.lift||0),this._f("u_mark",{normal:0,screen:1,lighter:2,dodge:3,overlay:4}[art.blend]??0,art.markOpacity??1,art.coverage??1,art.bgSoft??.86),this._i("u_kind",style.kind||0)}_colors(art){let gl=this.gl,cols=paletteColors(art,this.auto),pk=cols.join();if(pk!==this.keys.pal){this.keys.pal=pk;let n=Math.min(64,cols.length),bytes=new Uint8Array(256);for(let i=0;i<n;i++){let[r,g2,b]=hexRgb(cols[i]);bytes.set([Math.round(r*255),Math.round(g2*255),Math.round(b*255),255],i*4)}gl.bindTexture(gl.TEXTURE_2D,this.palTex),gl.texImage2D(gl.TEXTURE_2D,0,gl.RGBA8,64,1,0,gl.RGBA,gl.UNSIGNED_BYTE,bytes),this.palN=n,this.palBytes=bytes}let mc=mapColors(art),mk=mc.join();if(mk!==this.keys.map){this.keys.map=mk;let stops=mc.map((color,i)=>({pos:mc.length>1?i/(mc.length-1):0,color})),lin=bakeGradient(stops,{space:"oklab"},256),bytes=new Uint8Array(256*4);for(let i=0;i<256;i++){for(let k=0;k<3;k++)bytes[i*4+k]=Math.round(toSrgb(lin[i*4+k])*255);bytes[i*4+3]=255}gl.bindTexture(gl.TEXTURE_2D,this.mapTex),gl.texImage2D(gl.TEXTURE_2D,0,gl.RGBA8,256,1,0,gl.RGBA,gl.UNSIGNED_BYTE,bytes)}}_readSmall(art,style,w,h,opts){let gl=this.gl,p=this._prog("small");if(!p)return null;this._size(this.small,w,h),this._use(p),this._common(art,style,{...opts,w,h}),this._f("u_p",Math.max(0,Math.log2(Math.max(this.srcW/w,this.srcH/h,1))),0,0,0),this._quad(this.small,w,h);let out=new Uint8Array(w*h*4);gl.readPixels(0,0,w,h,gl.RGBA,gl.UNSIGNED_BYTE,out);let row=new Uint8Array(w*4);for(let y=0;y<h>>1;y++){let a=y*w*4,b=(h-1-y)*w*4;row.set(out.subarray(a,a+w*4)),out.copyWithin(a,b,b+w*4),out.set(row,b)}return out}_levels(art,style,opts){this.lvNow=[0,1];let sm=this._readSmall({...art,bright:0,contrast:0,invert:!1,sat:1},style,48,48,opts);if(!sm)return[0,1];let L=[];for(let i=0;i<sm.length;i+=4)L.push((.2126*sm[i]+.7152*sm[i+1]+.0722*sm[i+2])/255);L.sort((a,b)=>a-b);let lo=Math.min(L[Math.floor(L.length*.03)],.25)*.6,hi=Math.max(L[Math.floor(L.length*.97)],.34,lo+.3);return[lo,Math.min(1,hi)]}_span(art,opts){let keep=this.srcNow,lv=this.lvNow;this.srcNow=this.srcTex,this.lvNow=[0,1];let sm=this._readSmall({...art,bright:0,contrast:0,invert:!1,sat:1},{kind:0},48,48,opts);if(this.srcNow=keep,this.lvNow=lv,!sm)return[0,1];let L=[];for(let i=0;i<sm.length;i+=4)L.push((.5*(.2126*sm[i]+.7152*sm[i+1]+.0722*sm[i+2])+.5*Math.max(sm[i],sm[i+1],sm[i+2]))/255);let Y=[];for(let i=0;i<sm.length;i+=4)Y.push((.2126*sm[i]+.7152*sm[i+1]+.0722*sm[i+2])/255);let hist=new Array(64).fill(0);for(let y of Y)hist[Math.min(63,Math.floor(y*64))]++;let sum=0;hist.forEach((n,i)=>sum+=n*i);let wB=0,sB=0,best=-1,cut=32;for(let i=0;i<64;i++){wB+=hist[i],sB+=hist[i]*i;let wF=Y.length-wB;if(!wB||!wF)continue;let between=wB*wF*(sB/wB-(sum-sB)/wF)**2;between>best&&(best=between,cut=i+1)}let side=Math.round(Math.sqrt(Y.length)),rim=0,rimN=0,mid=0,midN=0;Y.forEach((y,i)=>{let x=i%side,r=Math.floor(i/side);x<3||r<3||x>=side-3||r>=side-3?(rim+=y,rimN++):x>side*.25&&x<side*.75&&r>side*.2&&r<side*.8&&(mid+=y,midN++)}),this.split={at:Math.min(.85,Math.max(.15,cut/64)),rimDark:rim/Math.max(1,rimN)<mid/Math.max(1,midN),Y,side},L.sort((a,b)=>a-b);let lo=L[Math.floor(L.length*.05)],hi=Math.max(L[Math.floor(L.length*.98)],lo+.15);return[lo,Math.min(1,hi)]}render(source,art,{width,height,time=0,loop=0,scale=0,id=0,showMask=!1}={}){loop=loop>0?loop:0,loop&&(time=(time%loop+loop)%loop);let gl=this.gl;if(gl.isContextLost())return this.canvas;let w=Math.max(2,Math.round(width)),h=Math.max(2,Math.round(height));if((this.canvas.width!==w||this.canvas.height!==h)&&(this.canvas.width=w,this.canvas.height=h),gl.pixelStorei(gl.UNPACK_FLIP_Y_WEBGL,!1),gl.pixelStorei(gl.UNPACK_PREMULTIPLY_ALPHA_WEBGL,!1),source)gl.bindTexture(gl.TEXTURE_2D,this.srcTex),gl.texImage2D(gl.TEXTURE_2D,0,gl.RGBA8,gl.RGBA,gl.UNSIGNED_BYTE,source),gl.generateMipmap(gl.TEXTURE_2D),this.srcW=source.videoWidth||source.naturalWidth||source.width||w,this.srcH=source.videoHeight||source.naturalHeight||source.height||h,this.hasSrc=!0,this.srcSerial=(this.srcSerial||0)+1;else if(!this.hasSrc)return this.canvas;let style=styleById(art.style),px=scale>0?scale:Math.min(w,h)/1080,size=Math.max(1,art.size*px),opts={w,h,px,size,time,loop};if(this.srcNow=this.srcTex,art.lights>0||art.fxStreak>0||style?.id==="aura"){let lk=`${id}:${this.srcW}x${this.srcH}`;(this.keys.span!==lk||!this.span)&&(this.keys.span=lk,this.span=this._span(art,opts))}let depth2=needsDepth(art)&&depthState().status==="ready"?depthState().map:null;if(depth2&&this.depth2Ver!==depth2.id&&(this.depth2Ver=depth2.id,gl.activeTexture(gl.TEXTURE0),gl.bindTexture(gl.TEXTURE_2D,this.depth2Tex),gl.pixelStorei(gl.UNPACK_ALIGNMENT,1),gl.texImage2D(gl.TEXTURE_2D,0,gl.R8,depth2.w,depth2.h,0,gl.RED,gl.UNSIGNED_BYTE,depth2.data),gl.pixelStorei(gl.UNPACK_ALIGNMENT,4)),this.shape=null,auraFinds(art)&&style?.id==="aura"){let m=depthState().status==="ready"?depthState().map:null;if(m){let cut=Math.round(Math.min(.98,Math.max(.02,m.auto+((art.p5??.5)-.5)*-.6))*255),ver2=`${m.id}:${cut}`;if(this.shapeVer!==ver2){this.shapeVer=ver2;let n=m.w*m.h,bytes=new Uint8Array(n),drop=floorParts(m,cut),c=0,sx=0,sy=0,sxx=0,syy=0;for(let i=0;i<n;i++){if(drop&&drop.grid[Math.min(drop.gh-1,Math.floor(Math.floor(i/m.w)/drop.s))*drop.gw+Math.min(drop.gw-1,Math.floor(i%m.w/drop.s))])continue;let v=Math.min(255,Math.max(0,(m.data[i]-cut)*24+128));if(bytes[i]=v,v<128)continue;let x=(i%m.w+.5)/m.w,y=(Math.floor(i/m.w)+.5)/m.h;c++,sx+=x,sy+=y,sxx+=x*x,syy+=y*y}this.shapeBox=c>8?[sx/c,sy/c,Math.sqrt(Math.max(0,sxx/c-(sx/c)**2)),Math.sqrt(Math.max(0,syy/c-(sy/c)**2))]:[.5,.5,.2,.2],gl.activeTexture(gl.TEXTURE0),gl.bindTexture(gl.TEXTURE_2D,this.shapeTex),gl.pixelStorei(gl.UNPACK_ALIGNMENT,1),gl.texImage2D(gl.TEXTURE_2D,0,gl.R8,m.w,m.h,0,gl.RED,gl.UNSIGNED_BYTE,bytes),gl.pixelStorei(gl.UNPACK_ALIGNMENT,4),gl.generateMipmap(gl.TEXTURE_2D)}this.shape={w:m.w,h:m.h,box:this.shapeBox}}}let lit=lightPts(art),sway=art.areaPara>0&&depth2&&art.play!==!1?art.areaPara:0;if(art.fxStreak>0||lit.length||sway>0){let p=this._prog("pre");if(p){let pw=Math.max(2,Math.min(4096,this.srcW)),ph=Math.max(2,Math.min(4096,this.srcH)),[lo,hi]=this.span||[0,1],key=[this.srcSerial,pw,ph,art.fxStreak,art.fxStreakLen,art.fxStreakAngle,art.fxStreakColor,lo,hi,art.areaLights,art.areaLightSize,art.areaLightAmount,art.areaLightColor,sway,sway>0?time:0,sway>0?loop:0,depth2?.id].join();if(this.keys.pre!==key){this.keys.pre=key,this._size(this.b,pw,ph),this._use(p),this._t("u_src0",this.srcTex),this._t("u_depth2",this.depth2Tex),this._f("u_res",pw,ph),this._f("u_streak",art.fxStreak,art.fxStreakLen,art.fxStreakAngle*Math.PI/180,art.fxStreakColor),this._f("u_from",lo+(hi-lo)*.74,lo+(hi-lo)*1.04);let turn=__name(w2=>(loop?Math.max(1,Math.round(w2*loop/(2*Math.PI)))*2*Math.PI/loop:w2)*time,"turn");this._f("u_para",sway,turn(.9),depth2?1:0,turn(.7));let ll=new Float32Array(16);lit.forEach((q,i)=>ll.set([q[0],q[1],1,0],i*4));let loc=this._loc("u_lights");loc&&gl.uniform4fv(loc,ll),this._f("u_lite",art.areaLightSize,art.areaLightAmount),this._f("u_litec",...hexRgb(art.areaLightColor)),this._quad(this.b,pw,ph),gl.bindTexture(gl.TEXTURE_2D,this.b.tex),gl.generateMipmap(gl.TEXTURE_2D)}this.srcNow=this.b.tex}}let finish=fxOn(art),target=finish?this.a:null;finish&&this._size(this.a,w,h);let sharp=areaByDepth(art)?subjectMap():null,depthMap=areaByDepth(art)&&!sharp&&depthState().status==="ready"?depthState().map:null,picked=art.area==="select"?selectionMap():art.area==="paint"?paintMap():null,dm=sharp||depthMap||picked,masked=areaByDepth(art)||art.area==="select"||art.area==="paint",areaProg=style&&areaOn(art)&&(!masked||dm||art.area==="select"||art.area==="paint")?this._prog("area"):null,styled=areaProg?this.m:target;areaProg&&this._size(this.m,w,h);let ok=!1;if(this.lvNow=[0,1],style&&!this.broken.has(style.prog)){try{if(style.prog==="glyph"&&(this.keys.lv!==String(id)&&(this.keys.lv=String(id),this.lv=this._levels(art,style,opts)),this.lvNow=this.lv||[0,1]),art.palette==="auto"&&(art.colorMode==="palette"||style.palette)&&this.keys.auto!==`${id}:${art.autoN}`){this.keys.auto=`${id}:${art.autoN}`;let sm=this._readSmall({...art,bright:0,contrast:0,invert:!1,sat:1},style,64,64,opts);this.auto=sm?medianCut(sm,art.autoN):null}this._colors(art),ok=style.prog==="glyph"?this._glyphs(art,style,styled,opts):this._plain(art,style,styled,opts)}catch(e){console.error(e),ok=!1}!ok&&!gl.isContextLost()&&this.broken.add(style.prog)}if(ok){if(areaProg){let ids={side:1,circle:2,band:3,subject:4,background:5,select:6,paint:7};if(dm&&this.depthVer!==dm.id&&(this.depthVer=dm.id,gl.activeTexture(gl.TEXTURE0),gl.bindTexture(gl.TEXTURE_2D,this.depthTex),gl.pixelStorei(gl.UNPACK_ALIGNMENT,1),gl.texImage2D(gl.TEXTURE_2D,0,gl.R8,dm.w,dm.h,0,gl.RED,gl.UNSIGNED_BYTE,dm.data),gl.pixelStorei(gl.UNPACK_ALIGNMENT,4)),gl.activeTexture(gl.TEXTURE0),gl.bindTexture(gl.TEXTURE_2D,this.m.tex),gl.generateMipmap(gl.TEXTURE_2D),this._use(areaProg),this._common(art,style,opts),this._t("u_m",this.m.tex),this._t("u_depth2",this.depth2Tex),this._f("u_dfx",art.areaFog||0,art.areaFall||0,depth2?1:0,0),this._f("u_fogc",...hexRgb(art.areaFogColor)),this._f("u_mk",art.markGlow||0,art.markSplit||0),dm){this._t("u_depth",this.depthTex);let cut=dm===depthMap?Math.min(.98,Math.max(.02,dm.auto+(art.areaCut||0))):.5;this._f("u_area3",cut,dm===depthMap?.004+art.areaSoft*.12:.02+art.areaSoft*.3,dm.w,dm.h)}else this._t("u_depth",this.depthTex),this._f("u_area3",2,.01,1,1);this._f("u_area",ids[art.area]||0,art.areaX,art.areaY,art.areaAngle*Math.PI/180),this._f("u_rest",Math.min(1,Math.max(0,art.rest||0)));let[slo,shi]=this.span||[0,1];this._f("u_area4",art.lights>0?Math.max(.001,slo+(shi-slo)*art.lights):0,.01+(art.lightsSoft??.12)*.5*(shi-slo),art.lightsFlip?1:0,Math.max(0,Math.log2(Math.max(1,size*.45)))),this._f("u_area2",art.areaSize,art.areaSoft,art.areaFlip?1:0,showMask&&(art.area==="select"||art.area==="paint")?1:0),this._quad(target,w,h)}}else{let p=this._prog("copy");p&&(this._use(p),this._common(art,{kind:0},opts),this._quad(target,w,h))}if(finish){let p=this._prog("post");if(gl.bindTexture(gl.TEXTURE_2D,this.a.tex),gl.generateMipmap(gl.TEXTURE_2D),!p)gl.bindFramebuffer(gl.READ_FRAMEBUFFER,this.a.fbo),gl.bindFramebuffer(gl.DRAW_FRAMEBUFFER,null),gl.blitFramebuffer(0,0,w,h,0,0,w,h,gl.COLOR_BUFFER_BIT,gl.NEAREST),gl.bindFramebuffer(gl.READ_FRAMEBUFFER,null);else{this._use(p),this._t("u_a",this.a.tex),this._f("u_res",w,h),this._f("u_px",px),this._f("u_t",time),this._f("u_loop",loop);let tint=hexRgb(art.fxTintColor),fx=[art.fxBloom,art.fxBloomSize,art.fxChroma,art.fxSplit,art.fxScan,art.fxScanSize,art.fxCurve,art.fxMask,art.fxVignette,art.fxGrain,art.fxNoise,art.fxGlitch,art.fxJitter,art.fxPixel,art.fxDots,Math.max(0,art.fxSharpen)+Math.max(0,-art.fxBlur),Math.max(0,art.fxBlur)+Math.max(0,-art.fxSharpen)*.35,art.fxPoster,art.fxFlicker,art.fxRoll,art.fxInterlace,art.fxDust,art.fxTint,art.fxHue*Math.PI/180,art.fxSat,art.fxBright,art.fxContrast,art.fxInvert?1:0,tint[0],tint[1],tint[2],MIRROR_IDS[art.fxMirror]??0,art.fxGlow,art.fxHalftone,art.fxFrame,0],l=this._loc("u_fx");l&&gl.uniform4fv(l,new Float32Array(fx)),this._f("u_fx2",art.fxThreshold||0,art.fxDiffuse||0,art.fxFragment||0,0),this._quad(null,w,h)}}return this.canvas}_plain(art,style,target,opts){let gl=this.gl,p=this._prog(style.prog);if(!p)return!1;let cpu=null;if(style.prog==="dither"&&DIFFUSION.includes(art.algo)){let cell=Math.max(1,Math.round(opts.size));for(;opts.w/cell*(opts.h/cell)>11e5;)cell++;let gw=Math.max(2,Math.ceil(opts.w/cell)),gh=Math.max(2,Math.ceil(opts.h/cell)),sm=this._readSmall(art,style,gw,gh,opts);if(sm){let mono=art.colorMode==="mono",pal=mono?null:this.palBytes,out=diffuse(sm,gw,gh,{algo:art.algo,palette:pal,n:mono?2:this.palN,spread:art.spread,ink:hexRgb(art.ink),paper:hexRgb(art.paper),mono,source:art.colorMode==="source",levels:Math.round(art.p1)});gl.bindTexture(gl.TEXTURE_2D,this.cpuTex),gl.pixelStorei(gl.UNPACK_ALIGNMENT,1),gl.texImage2D(gl.TEXTURE_2D,0,gl.RGBA8,gw,gh,0,gl.RGBA,gl.UNSIGNED_BYTE,out),cpu={gw,gh,cell}}}return this._use(p),this._common(art,style,opts),style.prog==="dither"&&(this._t("u_cpu",this.cpuTex),this._f("u_cpuInfo",cpu?cpu.gw:0,cpu?cpu.gh:0,cpu?cpu.cell:0,cpu?1:0),this._i("u_algo",Math.max(0,DITHER_ALGOS.findIndex(a=>a.value===art.algo))),this._f("u_spread",art.spread)),this._quad(target,opts.w,opts.h),this.last={kind:"plain"},!0}_glyphs(art,style,target,opts){let gl=this.gl,gp=this._prog("grid"),dp=this._prog("glyph");if(!gp||!dp)return!1;let{w,h,size}=opts,set2=charsetById(art.chars),words=!!style.words&&splitChars(art.text).filter(c=>c!==" ").length>0,cellH=Math.max(3,Math.round(size)),cellW=Math.max(2,Math.round(cellH*art.aspect)),tileH=TILE_STEPS.find(s=>s>=cellH*1.25)||TILE_STEPS[TILE_STEPS.length-1],typed=splitChars(art.text),chars=words?typed.filter(c=>c!==" "):set2.id==="custom"?typed.length?typed:splitChars(" .:+#@"):splitChars(set2.chars),key=JSON.stringify([words,chars.join(""),art.font,art.aspect,tileH,set2.color&&!words]);if(key!==this.keys.atlas){this.keys.atlas=key;let color=!!set2.color&&!words,atlas2=buildAtlas({chars,font:art.font,aspect:art.aspect,tileH,color,sort:!words&&!set2.byColor});this.atlas=atlas2,gl.bindTexture(gl.TEXTURE_2D,this.atlasTex),gl.pixelStorei(gl.UNPACK_PREMULTIPLY_ALPHA_WEBGL,!0),gl.texImage2D(gl.TEXTURE_2D,0,gl.RGBA8,gl.RGBA,gl.UNSIGNED_BYTE,atlas2.canvas),gl.pixelStorei(gl.UNPACK_PREMULTIPLY_ALPHA_WEBGL,!1),gl.generateMipmap(gl.TEXTURE_2D),gl.bindTexture(gl.TEXTURE_2D,this.descTex),gl.texImage2D(gl.TEXTURE_2D,0,gl.RGBA8,160,3,0,gl.RGBA,gl.UNSIGNED_BYTE,atlas2.desc);let seq=words?chars.map(c=>atlas2.chars.indexOf(c)).slice(0,2048):[],bytes=new Uint8Array(Math.max(1,seq.length));seq.forEach((v,i)=>bytes[i]=Math.max(0,v)),gl.bindTexture(gl.TEXTURE_2D,this.textTex),gl.pixelStorei(gl.UNPACK_ALIGNMENT,1),gl.texImage2D(gl.TEXTURE_2D,0,gl.R8,bytes.length,1,0,gl.RED,gl.UNSIGNED_BYTE,bytes),this.textN=seq.length}let atlas=this.atlas,gx=Math.max(1,Math.ceil(w/cellW)),gy=Math.max(1,Math.ceil(h/cellH)),offX=Math.floor((gx*cellW-w)/2),offY=Math.floor((gy*cellH-h)/2);this._size(this.grid,gx,gy);let page=__name(()=>{this._f("u_grid",gx,gy),this._f("u_cell",cellW,cellH),this._f("u_off",offX,offY),this._i("u_textN",words?this.textN:0)},"page");return this._use(gp),this._common(art,style,opts),page(),this._t("u_desc",this.descTex),this._i("u_n",atlas.n),this._f("u_g",set2.byColor&&!words?-1:art.match,art.edges,art.scatter,art.cover),this._i("u_edgeBase",atlas.edgeBase),this._t("u_text",this.textTex),this._quad(this.grid,gx,gy),this._use(dp),this._common(art,style,opts),page(),this._t("u_gridTex",this.grid.tex),this._t("u_atlas",this.atlasTex),this._f("u_atlasInfo",atlas.cols,atlas.rows,atlas.color?1:0),this._quad(target,w,h),this.last={kind:"glyph",gx,gy,atlas,words},!0}text({colors=!1}={}){let gl=this.gl,L=this.last;if(!L||L.kind!=="glyph"||gl.isContextLost())return null;let{gx,gy,atlas}=L,data=new Uint8Array(gx*gy*4);gl.bindFramebuffer(gl.FRAMEBUFFER,this.grid.fbo),gl.readPixels(0,0,gx,gy,gl.RGBA,gl.UNSIGNED_BYTE,data);let edge=atlas.edgeBase,lines=[];for(let y=0;y<gy;y++){let s="",row=gy-1-y;for(let x=0;x<gx;x++){let k=(row*gx+x)*4,gi=data[k],ch=data[k+3]>100?edge>=0&&gi>=edge?EDGE_GLYPHS[gi-edge]||" ":atlas.chars[gi]||" ":" ";s+=ch}lines.push(s.replace(/\s+$/,""))}let rgb=null;if(colors){let p=this._prog("small");if(p){this._size(this.small,gx,gy),this._use(p),this._t("u_src",this.srcTex),this._f("u_res",gx,gy),this._f("u_tone",0,0,0,1),this._f("u_lv",0,1),this._f("u_p",Math.max(0,Math.log2(Math.max(this.srcW/gx,this.srcH/gy,1))),0,0,0),this._quad(this.small,gx,gy);let px=new Uint8Array(gx*gy*4);gl.readPixels(0,0,gx,gy,gl.RGBA,gl.UNSIGNED_BYTE,px),rgb=new Uint8Array(gx*gy*3);for(let y=0;y<gy;y++)for(let x=0;x<gx;x++){let k=((gy-1-y)*gx+x)*4;rgb.set([px[k],px[k+1],px[k+2]],(y*gx+x)*3)}}}return{cols:gx,rows:gy,lines,rgb}}dispose(){this.gl.getExtension("WEBGL_lose_context")?.loseContext()}};__name(_Stylize,"Stylize");var Stylize=_Stylize;export{paint,depthState,onDepth,depthFor,requestDepth,retryDepth,onSelect,selectState,keepFor,selectUi,parsePts,formatPts,requestSelection,requestSubject,splitChars,Stylize};
