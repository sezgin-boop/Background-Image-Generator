// Stylize: the shaders of the style families that draw in one pass (each goes after COMMON in
// shaders.js). u_kind picks the style inside a family; u_p holds its own four settings.

/** A small copy of the picture after the tone settings (read back for dithering and palettes). */
const SMALL = `
void main() {
  vec2 uv = vec2(gl_FragCoord.x, u_res.y - gl_FragCoord.y) / u_res;
  o = vec4(tone(textureLod(u_src, uv, u_p.x).rgb), 1.0);
}`;

/** What the tile and shape styles share: grids of cells, each with the picture's color at its middle. */
const CELLS = `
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
`;

/**
 * Tiles: the picture rebuilt from flat cells of its own (or a palette's) color.
 * Kinds: 0 pixels, 1 mosaic tiles, 2 toy bricks, 3 hexagons, 4 triangles, 5 isometric cubes,
 * 6 stained glass, 7 crystals, 8 LED dots, 9 LED RGB, 10 LCD, 11 cross-stitch, 12 knit, 13 beads,
 * 14 balls, 15 mirror ball, 16 bubbles, 17 brick wall, 18 scales, 19 specimen, 20 forms, 21 weave.
 */
const CELL = CELLS + `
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
}`;

/**
 * Marks: one shape per cell, as big as the picture is light there (turn Invert on for dark ink
 * on light paper). u_p: 1 the biggest a mark gets, 2 the smallest, 3 and 4 the kind's own.
 * Kinds: 0 dots, 1 squares, 2 diamonds, 3 plus signs, 4 crosses, 5 rings, 6 stars, 7 hearts,
 * 8 triangles, 9 upright lines, 10 slanted strokes, 11 level lines, 12 braille, 13 pointillism,
 * 14 truchet, 15 target rings, 16 dots on a honeycomb, 17 strokes along the edges, 18 pills.
 */
const SHAPE = CELLS + `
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
}`;

/**
 * Screens: lines and dots that run across the whole picture (not cell by cell), as a printer or
 * an engraver lays them down. u_q.z turns them. Kinds: 0 CMYK dots, 1 a line screen, 2 crosshatch,
 * 3 engraving, 4 ridge lines, 5 a spiral, 6 rings, 7 a sunburst, 8 waves, 9 stipple, 10 mezzotint,
 * 11 contour lines, 12 a two-ink print, 13 a woodcut.
 */
const LINE = `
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
}`;

/** Edges and slopes of the picture's light, read about n pixels wide. */
const EDGES = `
vec2 slope(vec2 P, float n) {
  float lod = lodOf(n);
  float d = max(1.0, n);
  float tl = luma(srcLod(P + vec2(-d, -d), lod)), tc = luma(srcLod(P + vec2(0.0, -d), lod)), tr = luma(srcLod(P + vec2(d, -d), lod));
  float ml = luma(srcLod(P + vec2(-d, 0.0), lod)), mr = luma(srcLod(P + vec2(d, 0.0), lod));
  float bl = luma(srcLod(P + vec2(-d, d), lod)), bc = luma(srcLod(P + vec2(0.0, d), lod)), br = luma(srcLod(P + vec2(d, d), lod));
  return vec2((tr + 2.0 * mr + br) - (tl + 2.0 * ml + bl), (bl + 2.0 * bc + br) - (tl + 2.0 * tc + tr));
}
`;

/**
 * Drawing: the picture as lines found along its edges, with shading.
 * Kinds: 0 pencil, 1 ink, 2 comic, 3 neon lines, 4 blueprint, 5 emboss, 6 chrome, 7 linocut,
 * 8 stamp, 9 photocopy, 10 chalk, 11 cartoon, 12 charcoal, 13 x-ray, 14 line drawing.
 */
const EDGE = EDGES + `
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
}`;

/**
 * Color: the picture's light and color read another way.
 * Kinds: 0 posterize, 1 two tones, 2 three tones, 3 a gradient map, 4 night vision, 5 solarize,
 * 6 infrared, 7 cyanotype, 8 old print, 9 pop art panels, 10 oil film, 11 heat tint,
 * 12 cross process, 13 bleach bypass, 14 two-strip color, 15 a palette, 16 negative.
 */
const TONE = `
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
// Light code: the distance from p to a segment, and to one of seven characters (+ = * / 2 t .)
// drawn as strokes in a cell 0..1 across and down.
float segD(vec2 p, vec2 a, vec2 b) { vec2 pa = p - a, ba = b - a; return length(pa - ba * clamp(dot(pa, ba) / dot(ba, ba), 0.0, 1.0)); }
float glyphD(vec2 p, int g) {
  if (g == 0) return min(segD(p, vec2(0.5, 0.2), vec2(0.5, 0.8)), segD(p, vec2(0.2, 0.5), vec2(0.8, 0.5)));
  if (g == 1) return min(segD(p, vec2(0.2, 0.38), vec2(0.8, 0.38)), segD(p, vec2(0.2, 0.62), vec2(0.8, 0.62)));
  if (g == 2) return min(segD(p, vec2(0.5, 0.22), vec2(0.5, 0.78)), min(segD(p, vec2(0.24, 0.36), vec2(0.76, 0.64)), segD(p, vec2(0.24, 0.64), vec2(0.76, 0.36))));
  if (g == 3) return segD(p, vec2(0.3, 0.84), vec2(0.7, 0.16));
  if (g == 4) return min(min(min(segD(p, vec2(0.24, 0.3), vec2(0.38, 0.18)), segD(p, vec2(0.38, 0.18), vec2(0.62, 0.18))), min(segD(p, vec2(0.62, 0.18), vec2(0.76, 0.3)), segD(p, vec2(0.76, 0.3), vec2(0.76, 0.42)))), min(segD(p, vec2(0.76, 0.42), vec2(0.24, 0.82)), segD(p, vec2(0.24, 0.82), vec2(0.78, 0.82))));
  if (g == 5) return min(min(segD(p, vec2(0.44, 0.14), vec2(0.44, 0.72)), segD(p, vec2(0.44, 0.72), vec2(0.56, 0.82))), min(segD(p, vec2(0.56, 0.82), vec2(0.76, 0.82)), segD(p, vec2(0.2, 0.34), vec2(0.72, 0.34))));
  return length(p - vec2(0.5, 0.78)) - 0.04;
}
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
    // Dither wave, after a reference the owner picked (a card changing state when its button is
    // pressed): from one point (u_r.xy) a soft cloud of color grows across the picture, once per
    // turn, drawn as an ordered dither on a fine grid of small squares (an LED screen): orange and
    // red at its edge, then magenta, violet and blue inside (u_p.x: how much of that, against the
    // picture's own colors), fading out behind, with stray squares ahead of it. Under it the
    // picture breaks into the same squares and its colors pull apart; behind it the picture is whole
    // again. Reveals (u_p.z): only the ground (u_paper) ahead, the picture behind.
    float U = min(u_res.x, u_res.y);
    float sp = max(u_time.z, 0.05);
    float cyc = fract(lturns(0.2 * sp));
    float wv = clamp(cyc / 0.66, 0.0, 1.0);
    float started = smoothstep(0.0, 0.06, wv);
    vec2 org = u_r.xy * u_res;
    float Dm = max(max(length(org), length(org - vec2(u_res.x, 0.0))), max(length(org - vec2(0.0, u_res.y)), length(org - u_res)));
    float W = Dm * (0.3 + 0.5 * u_p.y);
    float R = (1.0 - pow(1.0 - wv, 2.0)) * (Dm * 1.1 + W * 1.25);
    float cellp = max(4.0, u_size * 0.85);
    vec2 cid = floor(P / cellp);
    vec2 cc = (cid + 0.5) * cellp;
    vec2 f = fract(P / cellp) - 0.5;
    // A blotchy edge, not a perfect circle.
    vec2 rel = cc - org;
    float an = atan(rel.y, rel.x);
    float d = length(rel) * (1.0 + 0.07 * sin(an * 2.0 + u_q.w * 5.0) + 0.05 * sin(an * 3.0 + 1.7 + u_q.w * 3.0) + 0.04 * sin(an * 5.0 + 4.1));
    float u = (R - d) / W;
    float L = u < 0.0 ? 0.28 * pow(smoothstep(-0.4, 0.0, u), 2.0) : smoothstep(0.0, 0.05, u) * (1.0 - smoothstep(0.4, 1.12, u)) + 0.04 * (1.0 - smoothstep(0.9, 1.2, u));
    L *= started;
    // Ordered (Bayer 4x4) dither: a square is lit where the light is above its cell's threshold.
    vec2 bq = mod(cid, 4.0);
    float bi = bq.y * 4.0 + bq.x;
    float th = (bi == 0.0 ? 0.0 : bi == 1.0 ? 8.0 : bi == 2.0 ? 2.0 : bi == 3.0 ? 10.0 : bi == 4.0 ? 12.0 : bi == 5.0 ? 4.0 : bi == 6.0 ? 14.0 : bi == 7.0 ? 6.0
      : bi == 8.0 ? 3.0 : bi == 9.0 ? 11.0 : bi == 10.0 ? 1.0 : bi == 11.0 ? 9.0 : bi == 12.0 ? 15.0 : bi == 13.0 ? 7.0 : bi == 14.0 ? 13.0 : 5.0);
    th = (th + 0.5) / 16.0;
    float lit = step(th, L);
    float sqm = smoothstep(0.34, 0.3, max(abs(f.x), abs(f.y)));
    // Its colors from the front inward: orange, red, magenta, violet, blue; each square nudged.
    float uc = clamp(u, 0.0, 1.0);
    float n1 = hash(cid + 3.1), n2 = hash(cid.yx + 17.3);
    float hue = uc < 0.18 ? mix(0.083, -0.014, uc / 0.18) : uc < 0.4 ? mix(-0.014, -0.106, (uc - 0.18) / 0.22) : uc < 0.65 ? mix(-0.106, -0.233, (uc - 0.4) / 0.25) : mix(-0.233, -0.35, (uc - 0.65) / 0.35);
    vec3 sc = hsv(fract(hue + (n1 - 0.5) * 0.05), n1 > 0.96 ? 0.4 : 0.78, 1.0) * (0.75 + 0.4 * n2);
    vec3 pc = srcLod(cc, lodOf(cellp));
    sc = mix(pc * 1.25, sc, u_p.x);
    // The picture: pixelated to the squares and split while the cloud is over it, whole behind.
    float over = (smoothstep(-0.3, 0.05, u) * (1.0 - smoothstep(0.7, 1.15, u))) * started;
    vec2 rad = normalize(P - org + 1e-4);
    float sh = over * cellp * 1.4;
    vec2 Q = mix(P, cc, step(0.35, over));
    vec3 pic = vec3(src(clamp(Q + rad * sh, vec2(0.5), u_res - 0.5)).r, src(Q).g, src(clamp(Q - rad * sh, vec2(0.5), u_res - 0.5)).b);
    bool reveal = u_p.z > 0.5;
    vec3 base = reveal && u < 0.9 ? mix(u_paper, pic, smoothstep(0.5, 0.9, u)) : pic;
    // (Under the cloud the picture sits back a little, so the squares read.)
    base = mix(base, base * 0.35 + u_paper * 0.3, over * 0.85);
    col = mix(base, sc, clamp(lit * sqm * (0.55 + 0.7 * min(1.0, L * 1.2)) * (0.8 + 0.4 * n2), 0.0, 1.0));
  } else if (k == 19) {
    // Light code, after a website hero the owner shared (a video): the picture far out of focus
    // and sunk into a ground color (u_ink), and a colored light that drifts and breathes over it
    // (round the point u_r.xy, size u_p.x, strength u_p.y): orange at its edge, yellow and lime
    // inside, a pale cyan where it is strongest. Only inside that light the picture turns into
    // thin characters (+ = * / 2 t .) that change all the time (u_r.z: how often), sized u_size;
    // the light's own core brightens them. Fine sparkling dust over all of it (u_r.w).
    float U = min(u_res.x, u_res.y);
    float sp = max(u_time.z, 0.0);
    // The picture: soft (detail: how far out of focus), sunk into the ground color.
    vec3 soft = srcLod(P, 3.0 + 4.5 * u_q.x);
    vec3 grd = mix(soft * mix(vec3(1.0), u_ink * 2.4, 0.45), u_ink, 0.2) * (0.45 + 0.75 * u_p.w);
    // The light: a few soft lobes round a point, carried along by a slow flow that turns once per loop.
    vec2 ctr = u_r.xy * u_res;
    vec2 flow = vec2(cos(lang(0.45 * sp)), sin(lang(0.45 * sp)));
    vec2 q = (P - ctr) / (U * (0.12 + 0.3 * u_p.x));
    float n1 = fbm(q * 0.75 + flow * 0.5 + u_q.w * 3.0);
    float n2 = fbm(q * 1.1 - flow * 0.7 + 7.0 + u_q.w);
    vec2 qw = q + (vec2(n1, n2) - 0.5) * 0.9;
    float lobe = exp(-dot(qw * vec2(0.75, 1.15), qw * vec2(0.75, 1.15)) * 1.3);
    float lobe2 = exp(-dot(qw - vec2(0.55, -0.45) - 0.2 * flow, qw - vec2(0.55, -0.45) - 0.2 * flow) * 2.6);
    // (It brightens where the picture is lighter: light seems to fall on the subject.)
    float sub = smoothstep(0.05, 0.6, luma(srcLod(P, 4.0)));
    float L = clamp((lobe * 0.9 + lobe2 * 0.55) * (0.7 + 0.45 * n1) * (0.75 + 0.5 * sub) * u_p.y * (0.9 + 0.1 * sin(lang(1.0 * sp))), 0.0, 1.4);
    // Its colors by strength: orange, yellow, lime, a pale cyan; a little bluer toward its right.
    vec3 lc = mix(vec3(0.85, 0.22, 0.18), vec3(1.0, 0.55, 0.18), smoothstep(0.05, 0.3, L));
    lc = mix(lc, vec3(1.0, 0.85, 0.3), smoothstep(0.3, 0.55, L));
    lc = mix(lc, vec3(0.72, 1.0, 0.38), smoothstep(0.55, 0.85, L));
    lc = mix(lc, vec3(0.8, 1.0, 0.95), smoothstep(0.9, 1.25, L));
    lc = mix(lc, vec3(0.45, 0.75, 1.0), smoothstep(0.2, 1.2, qw.x) * 0.45);
    float glow = smoothstep(0.02, 0.95, L);
    col = mix(grd, grd + lc * 0.8, glow * 0.95);
    col = mix(col, lc * 1.05, smoothstep(0.55, 1.2, L) * 0.35);
    // The characters: one per cell where the light is, each changing at its own moments.
    float ch = max(4.0, u_size);
    vec2 cell = vec2(ch * 0.62, ch);
    vec2 cid = floor(P / cell);
    vec2 cf = fract(P / cell);
    vec2 cc = (cid + 0.5) * cell;
    vec2 qc = (cc - ctr) / (U * (0.12 + 0.3 * u_p.x));
    float m1 = fbm(qc * 0.75 + flow * 0.5 + u_q.w * 3.0), m2 = fbm(qc * 1.1 - flow * 0.7 + 7.0 + u_q.w);
    vec2 qcw = qc + (vec2(m1, m2) - 0.5) * 0.9;
    float Lc = clamp((exp(-dot(qcw * vec2(0.75, 1.15), qcw * vec2(0.75, 1.15)) * 1.3) * 0.9 + exp(-dot(qcw - vec2(0.55, -0.45) - 0.2 * flow, qcw - vec2(0.55, -0.45) - 0.2 * flow) * 2.6) * 0.55) * (0.7 + 0.45 * m1) * (0.75 + 0.5 * smoothstep(0.05, 0.6, luma(srcLod(cc, 4.0)))) * u_p.y, 0.0, 1.4);
    float tick = lticks((2.0 + 14.0 * u_r.z) * max(sp, 0.1) * (0.6 + 0.8 * hash(cid + 0.37)));
    float hg = hash(cid + tick * 1.731 + u_q.w);
    // (More, and brighter, where the light is stronger; a few stray ones round its edge.)
    float on = step(hash(cid * 1.13 + tick * 0.21 + 5.0), smoothstep(u_p.z * 0.7, u_p.z * 0.7 + 0.35, Lc) * 0.92);
    on *= step(0.04, Lc);
    int gi = hg < 0.22 ? 2 : hg < 0.42 ? 4 : hg < 0.58 ? 1 : hg < 0.72 ? 0 : hg < 0.84 ? 5 : hg < 0.93 ? 3 : 6;
    float dg = glyphD(cf, gi) * cell.y;
    float stroke = max(0.6, ch * 0.04);
    float ga = smoothstep(stroke + 0.8, stroke - 0.2, dg) * on;
    vec3 gc = mix(vec3(0.85, 0.92, 1.0), mix(lc, vec3(1.0), 0.55), smoothstep(0.2, 0.8, Lc)) * (0.55 + 0.6 * smoothstep(0.1, 0.9, Lc));
    col = mix(col, max(col, gc), ga);
    // Dust: fine specks that blink, most in the light.
    vec2 did = floor(P / max(1.0, u_px * 2.0));
    float dh = hash(did + 17.0);
    float blink = step(0.5, hash(did + lticks(6.0 * max(sp, 0.1)) * 0.73));
    float dust = step(1.0 - (0.008 + 0.04 * glow) * u_r.w * 2.0, dh) * blink;
    col += dust * mix(vec3(0.55, 0.65, 0.8), lc, glow) * (0.35 + 0.65 * glow);
  } else {
    col = 1.0 - c;
    col = mix(col, col * vec3(0.9, 0.75, 0.6) + vec3(0.0, 0.05, 0.1), u_p.x);
  }
  o = vec4(mix(raw(P), clamp(col, 0.0, 1.0), u_q.y), 1.0);
}`;

/**
 * Glitch: a signal going wrong. They move with time.
 * Kinds: 0 colors pulled apart, 1 slices, 2 VHS, 3 a picture tube, 4 interlace, 5 datamosh,
 * 6 pixel sort, 7 static, 8 hologram, 9 bit crush, 10 red and cyan 3D, 11 bad TV, 12 broken blocks,
 * 13 wave bend, 14 echoes.
 */
const GLITCH = `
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
}`;

/**
 * Glass and bends: the picture seen through something, or pulled out of shape.
 * Kinds: 0 fluted glass, 1 cross-reeded, 2 frosted, 3 glass blocks, 4 honeycomb glass, 5 ripples,
 * 6 water, 7 twirl, 8 bulge and pinch, 9 fisheye, 10 wave, 11 zigzag, 12 polar, 13 shatter,
 * 14 pixel stretch, 15 shifted tiles, 16 kaleidoscope, 17 mirror, 18 prism, 19 rain on glass,
 * 20 heat haze, 21 tunnel.
 */
const WARP = CELLS + `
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
}`;

/**
 * Blur. Kinds: 0 soft all over, 1 tilt-shift, 2 spin, 3 zoom, 4 motion, 5 lens (round lights),
 * 6 dream glow, 7 soft outside a spot.
 */
const BLUR = `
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
}`;

/**
 * Paint. Kinds: 0 oil, 1 watercolor, 2 pastel, 3 paper cut, 4 gouache, 5 thick paint, 6 crayon.
 */
const PAINT = EDGES + `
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
}`;

/**
 * Dither: the picture in a handful of colors, the steps between them made of patterns.
 * u_algo picks the pattern; the methods that carry errors from pixel to pixel are worked out in
 * JavaScript and arrive as a finished picture (u_cpu).
 */
const DITHER = `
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
}`;

export const FRAGS = { small: SMALL, cell: CELL, shape: SHAPE, line: LINE, edge: EDGE, tone: TONE, glitch: GLITCH, warp: WARP, blur: BLUR, paint: PAINT, dither: DITHER };
