// WebGL2 renderer. Self-contained on purpose: the live-wallpaper export embeds this class
// verbatim via Renderer.toString(), so it must not reference anything outside itself.

export class Renderer {
  static LUT = 1024;

  static MODES = { linear: 0, radial: 1, conic: 2, diamond: 3, spiral: 4, curves: 5, mesh: 6, noise: 7 };
  static WRAPS = { clamp: 0, repeat: 1, mirror: 2 };
  static COMBINE = { average: 0, multiply: 1, screen: 2, max: 3, min: 4, difference: 5, add: 6, overlay: 7, hardLight: 8, softLight: 9, exclusion: 10 };
  static BLENDS = {
    normal: 0, multiply: 1, screen: 2, overlay: 3, darken: 4, lighten: 5, colorDodge: 6,
    colorBurn: 7, hardLight: 8, softLight: 9, difference: 10, exclusion: 11, add: 12,
  };
  static PATTERNS = {
    none: 0, dots: 1, grid: 2, lines: 3, checker: 4, waves: 5, hex: 6, cross: 7,
    halftone: 8, scanlines: 9, contours: 10, rings: 11, perspective: 12, crosshatch: 13,
    zigzag: 14, triangles: 15, diamonds: 16,
  };
  static GLASS = { none: 0, ribs: 1, waves: 2, rings: 3, tiles: 4, hex: 5, diamonds: 6, bubbles: 7, shards: 8, frosted: 9, orb: 10 };
  static DOT_LAYOUTS = { grid: 0, hex: 1, scatter: 2, radial: 3 };
  static DOT_SHAPES = { circle: 0, square: 1, diamond: 2, ring: 3, sparkle: 4, plus: 5 };
  static GLITTER_SHAPES = { star: 0, star6: 1, cross: 2, dot: 3, diamond: 4, bokeh: 5 };

  static VERT = `#version 300 es
void main() {
  vec2 p = vec2(float((gl_VertexID << 1) & 2), float(gl_VertexID & 2));
  gl_Position = vec4(p * 2.0 - 1.0, 0.0, 1.0);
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

// ---- Glass (shared by both passes so the post pass can add dispersion)
uniform int u_glassStyle;
uniform vec4 u_glassA;      // strength, count, angle, curve
uniform vec4 u_glassB;      // light, shadow, frost, irregular
uniform vec4 u_glassC;      // wave, drift (cells), dispersion, shimmer phase
uniform vec4 u_glassD;      // orb radius, _, _, _
uniform vec2 u_glassCenter;

struct Glass { vec2 disp; vec2 local; float edge; float inside; };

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
  } else if (st == 10) {
    vec2 d = p - u_glassCenter;
    float R = max(u_glassD.x, 0.01);
    float r = length(d);
    if (r < R) {
      float x = r / R;
      float z = sqrt(max(1.0 - x * x, 0.0));
      g.disp = -d * k * (1.0 + curve) * z;
      g.local = d / R * 0.5;
      g.edge = x;
    } else {
      g.inside = 0.0;
    }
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
`;

  static SCENE = Renderer.COMMON + `
out vec4 outColor;
uniform vec2 u_res;
uniform float u_aspect;
uniform sampler2D u_grad;
uniform sampler2D u_curves;
uniform int u_mode;
uniform vec2 u_center;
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
uniform vec2 u_seed;
uniform vec4 u_warp;      // amount, scale, octaves, liquid
uniform float u_flow;
uniform float u_evolve;
uniform vec2 u_drift;
uniform vec2 u_swirl;     // angle, radius
uniform vec4 u_waves;     // amplitude, frequency, angle, phase
uniform vec3 u_ripple;    // amplitude, frequency, phase
uniform vec2 u_kaleido;   // segments, angle
uniform float u_pixelate;

float lutCoord(float t) { return (clamp(t, 0.0, 1.0) * 1023.0 + 0.5) / 1024.0; }
vec3 gradAt(float t) { return texture(u_grad, vec2(lutCoord(t), 0.5)).rgb; }
float curveAt(float t, float row) { return texture(u_curves, vec2(lutCoord(t), (row + 0.5) / 3.0)).r; }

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

void main() {
  vec2 uv = vec2(gl_FragCoord.x / u_res.x, 1.0 - gl_FragCoord.y / u_res.y);
  vec2 p = (uv - 0.5) * vec2(u_aspect, 1.0);

  if (u_pixelate > 0.0) p = (floor(p / u_pixelate) + 0.5) * u_pixelate;

  // Glass sits in front of everything.
  Glass G;
  G.inside = 0.0;
  G.edge = 0.0;
  G.local = vec2(0.0);
  if (u_glassStyle > 0) {
    G = glassAt(p);
    p += G.disp;
  }

  if (u_kaleido.x >= 2.0) {
    vec2 d = p - u_center;
    float r = length(d);
    float seg = TAU / u_kaleido.x;
    float a = mod(atan(d.y, d.x) + u_kaleido.y, seg);
    a = abs(a - seg * 0.5);
    p = u_center + r * vec2(cos(a), sin(a));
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

  if (u_warp.x > 0.0 || u_warp.w > 0.0) {
    vec2 s = p * u_warp.y + u_drift + u_seed;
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

  if (u_mode == 6) {
    vec3 lab = vec3(0.0);
    float wsum = 0.0, tsum = 0.0;
    for (int i = 0; i < 16; i++) {
      if (i >= u_meshCount) break;
      vec2 dd = p - u_meshPos[i];
      float w = 1.0 / (pow(dot(dd, dd), u_meshPow) + 1e-7);
      float ti = curveAt(wrapT(u_meshT[i] + u_offset), 2.0);
      lab += w * linToOklab(gradAt(ti));
      wsum += w;
      tsum += w * ti;
    }
    col = max(oklabToLin(lab / wsum), 0.0);
    tv = tsum / wsum;
  } else {
    float t;
    if (u_mode == 0) {
      float e = abs(u_aspect * cos(u_angle)) + abs(sin(u_angle));
      t = 0.5 + dr.x / (e * u_zoom);
    } else if (u_mode == 1) {
      t = length(d) / (u_zoom * 0.5 * length(vec2(u_aspect, 1.0)));
    } else if (u_mode == 2) {
      float a = atan(dr.y, dr.x);
      t = u_wrap == 2 ? abs(a) / PI : a / TAU + 0.5;
    } else if (u_mode == 3) {
      t = (abs(dr.x) + abs(dr.y)) / (u_zoom * 0.5 * (u_aspect + 1.0));
    } else if (u_mode == 4) {
      float a = atan(dr.y, dr.x);
      t = (u_wrap == 2 ? abs(a) / PI : a / TAU + 0.5) + length(d) * u_twist / u_zoom;
    } else if (u_mode == 5) {
      vec2 cu = clamp(vec2(dr.x / (u_aspect * u_zoom), dr.y / u_zoom) + 0.5, 0.0, 1.0);
      float cx = curveAt(cu.x, 0.0);
      float cy = curveAt(cu.y, 1.0);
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
    } else {
      t = 0.5 + 0.9 * fbm(d / u_zoom * u_noiseScale + u_seed + vec2(3.1, 7.7), u_evolve, u_noiseDetail, u_flow);
    }
    float s = curveAt(wrapT(t * u_repeat + u_offset), 2.0);
    tv = s;
    if (u_bands >= 2.0) s = bandT(s);
    col = gradAt(s);
  }

  if (u_glassStyle > 0 && G.inside > 0.0) {
    bool oneD = u_glassStyle <= 3;
    float directional = oneD ? G.local.x * 0.9 : dot(G.local, vec2(-0.75, -0.75));
    float hl = pow(clamp(G.edge, 0.0, 1.0), 10.0) * 0.8;
    col *= 1.0 + u_glassB.x * (directional + hl - 0.1);
    col *= 1.0 - u_glassB.y * smoothstep(0.55, 1.0, G.edge) * 0.8;
    if (u_glassStyle == 7 || u_glassStyle == 10) {
      vec2 sp = G.local * 2.0 - vec2(-0.38, -0.42);
      col += max(u_glassB.x, 0.0) * 0.9 * exp(-dot(sp, sp) * 26.0);
    }
  }

  outColor = vec4(max(col, 0.0), tv);
}`;

  static POST = Renderer.COMMON + `
out vec4 outColor;
uniform sampler2D u_scene;
uniform vec2 u_res;
uniform float u_aspect;
uniform float u_unit;
uniform float u_phase;
uniform float u_frame;
uniform float u_lodMax;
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
uniform vec3 u_patColor[4];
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
uniform vec3 u_dotsColor;
uniform vec2 u_vignette;  // amount, softness
uniform vec2 u_dither;    // levels, scale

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

vec3 blurAt(vec2 uv, float lod) {
  lod = min(lod, u_lodMax);
  vec2 ts = exp2(lod) / u_res * 0.75;
  vec3 c = textureLod(u_scene, uv, lod).rgb * 0.4;
  c += textureLod(u_scene, uv + vec2(ts.x, ts.y), lod).rgb * 0.15;
  c += textureLod(u_scene, uv + vec2(-ts.x, ts.y), lod).rgb * 0.15;
  c += textureLod(u_scene, uv + vec2(ts.x, -ts.y), lod).rgb * 0.15;
  c += textureLod(u_scene, uv + vec2(-ts.x, -ts.y), lod).rgb * 0.15;
  return c;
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

float patLayer(int t, vec2 pp, float tval, vec3 base, vec4 A, vec4 B, vec4 C, vec4 D) {
  vec2 half_ = u_res / u_unit * 0.5;
  float sc = max(A.x, 1.0);
  vec2 cell = vec2(sc, sc * max(A.y, 0.05));
  float wd = clamp(A.z, 0.0, 1.0);
  float pxW = 0.35 + wd * 10.0;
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
    float e = (0.5 - abs(fract(v) - 0.5)) / max(fwidth(v), 1e-4);
    float lw = 0.5 + wd * 3.0;
    m = 1.0 - smoothstep(lw, lw + 1.0, e);
    if (glow > 0.0) m = max(m, glow * 0.6 * exp(-e / (2.0 + glow * 10.0)));
  } else if (t == 11) {
    vec2 cp = u_centerUv * u_res / u_unit;
    m = lineG(length(pp - cp) / sc - D.z, 0.5 * pxW / sc, glow);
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
  return length(d) - r;
}

// Evaluate one dot. dd: offset from the dot center (design px); cpp: dot center (design px).
vec4 dotEval(vec2 dd, vec2 cpp, vec4 h, float baseR, vec2 focus) {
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
  float bright = 1.0;
  if (u_dotsD.x > 0.0) {
    float k = floor(h.x * 3.0) + 1.0;
    float fl = 0.5 + 0.5 * sin(u_phase * u_dotsD.y * k + h.y * TAU);
    bright = mix(1.0, fl * fl, u_dotsD.x);
  }
  float sd = dotSD(dd, r, u_dotsShape);
  float aa = 0.75 / u_unit + u_dotsC.y * r;
  float a = (1.0 - smoothstep(-aa, aa, sd)) * bright;
  vec3 c = u_dotsColorMode == 1 ? clamp(scol * 1.2 + 0.02, 0.0, 1.0) : u_dotsColor;
  return vec4(c, a);
}

void main() {
  vec2 tuv = gl_FragCoord.xy / u_res;
  vec2 uv = vec2(tuv.x, 1.0 - tuv.y);
  vec2 pp = vec2(gl_FragCoord.x, u_res.y - gl_FragCoord.y) / u_unit;
  vec2 half_ = u_res / u_unit * 0.5;
  vec2 focus = u_centerUv * u_res / u_unit;

  vec4 sc = textureLod(u_scene, tuv, 0.0);
  vec3 col = sc.rgb;
  float tval = sc.a;

  if (u_chroma > 0.0) {
    vec2 dir = (tuv - 0.5) * u_chroma;
    col.r = textureLod(u_scene, tuv + dir, 0.0).r;
    col.b = textureLod(u_scene, tuv - dir, 0.0).b;
  }

  if (u_glassStyle > 0 && u_glassC.z > 0.0) {
    Glass G = glassAt((uv - 0.5) * vec2(u_aspect, 1.0));
    vec2 dUv = vec2(G.disp.x / u_aspect, -G.disp.y) * u_glassC.z * 1.6;
    col.r = textureLod(u_scene, tuv + dUv, 0.0).r;
    col.b = textureLod(u_scene, tuv - dUv, 0.0).b;
  }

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
  if (u_adj2.x != 0.0 || u_adj.w != 1.0) {
    vec3 lab = linToOklab(max(col, 0.0));
    lab.yz = rot(u_adj2.x) * lab.yz * u_adj.w;
    col = oklabToLin(lab);
  }

  vec3 g = linToSrgb(clamp(col, 0.0, 1.0));
  g = clamp((g - 0.5) * u_adj.y + 0.5 + u_adj.z, 0.0, 1.0);

  // Pattern layers, bottom to top.
  for (int i = 0; i < 4; i++) {
    if (i >= u_patCount) break;
    float m = clamp(patLayer(u_patType[i], pp, tval, g, u_patA[i], u_patB[i], u_patC[i], u_patD[i]), 0.0, 1.0);
    g = mix(g, blendMode(g, u_patColor[i], u_patBlend[i]), m * u_patA[i].w);
  }

  // Dots layer.
  if (u_dotsOn == 1) {
    float sp = max(u_dotsA.x, 2.0);
    float cov = 0.0;
    vec3 dcol = u_dotsColor;
    if (u_dotsLayout == 3) {
      vec2 d0 = rot(u_dotsB.y) * (pp - focus - u_dotsB.zw);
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
      vec2 q = rot(u_dotsB.y) * (pp - half_ - u_dotsB.zw);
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
    if (u_dotsE.y > 0.0) g *= 1.0 - u_dotsE.y * (1.0 - cov);
    g = mix(g, blendMode(g, dcol, u_dotsBlend), clamp(cov, 0.0, 1.0) * u_dotsC.x);
  }

  if (u_vignette.x > 0.0) {
    vec2 vv = (uv - 0.5) * vec2(u_aspect, 1.0) / (0.5 * length(vec2(u_aspect, 1.0)));
    float inner = mix(0.85, 0.05, u_vignette.y);
    g *= 1.0 - smoothstep(inner, 1.3, length(vv)) * u_vignette.x;
  }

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

  if (u_grain.x > 0.0) {
    float cell = max(1.0, u_grain.y * u_unit);
    vec4 h = hash4(ivec2(floor(gl_FragCoord.xy / cell)), uint(u_frame) * 7919u + 17u);
    vec3 n = u_grain.z > 0.5 ? vec3((h.x + h.y) * 0.5) : vec3(h.x + h.w, h.y + h.x, h.z + h.y) * 0.5;
    g = mix(g, blendMode(g, n, u_grainBlend), u_grain.x);
  }

  if (u_dither.x >= 2.0) {
    float levels = u_dither.x - 1.0;
    vec2 dp = floor(gl_FragCoord.xy / max(1.0, u_dither.y * u_unit));
    g = floor(g * levels + bayer8(dp)) / levels;
  }

  vec4 dn = hash4(ivec2(gl_FragCoord.xy), 3u + uint(u_frame));
  g += (dn.x + dn.y - 1.0) / 255.0;
  outColor = vec4(clamp(g, 0.0, 1.0), 1.0);
}`;

  constructor(canvas, { preserveDrawingBuffer = false } = {}) {
    this.canvas = canvas;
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
    this.sceneProg = this._program(Renderer.VERT, Renderer.SCENE);
    this.postProg = this._program(Renderer.VERT, Renderer.POST);
    this.vao = gl.createVertexArray();

    const L = Renderer.LUT;
    this.gradTex = this._lutTexture();
    gl.texImage2D(gl.TEXTURE_2D, 0, gl.RGBA16F, L, 1, 0, gl.RGBA, gl.FLOAT, null);
    this.curveTex = this._lutTexture();
    gl.texImage2D(gl.TEXTURE_2D, 0, gl.R16F, L, 3, 0, gl.RED, gl.FLOAT, null);
    this.target = null;
    this.meshPos = new Float32Array(32);
    this.meshT = new Float32Array(16);
    this.pat = {
      type: new Int32Array(4),
      blend: new Int32Array(4),
      A: new Float32Array(16),
      B: new Float32Array(16),
      C: new Float32Array(16),
      D: new Float32Array(16),
      color: new Float32Array(12),
    };
  }

  static hex(h) {
    const s = String(h || '#000000').replace('#', '');
    const n = parseInt(s.length === 3 ? s.replace(/./g, '$&$&') : s, 16) || 0;
    return [((n >> 16) & 255) / 255, ((n >> 8) & 255) / 255, (n & 255) / 255];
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
    gl.bindTexture(gl.TEXTURE_2D, this.curveTex);
    gl.texImage2D(gl.TEXTURE_2D, 0, gl.R16F, Renderer.LUT, 3, 0, gl.RED, gl.FLOAT, data);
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

  /** Mesh point positions (canvas uv, animated) — also used by the editor overlay. */
  static meshPoints(state, loopT) {
    const phase = loopT * Math.PI * 2;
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

  _setGlass(p, state, loopT, center) {
    const G = state.glass;
    const style = Renderer.GLASS[G.style] ?? 0;
    const phase = loopT * Math.PI * 2;
    this._int(p, 'u_glassStyle', G.strength > 0 || G.style === 'frosted' ? style : 0);
    this._set(p, 'u_glassA', G.strength, Math.max(1, G.count), (G.angle * Math.PI) / 180, G.curve);
    this._set(p, 'u_glassB', G.light, G.shadow, G.frost, G.irregular);
    this._set(p, 'u_glassC', G.wave, (G.drift || 0) * loopT, G.dispersion, (G.drift || 0) * phase);
    this._set(p, 'u_glassCenter', center[0], center[1]);
    this._set(p, 'u_glassD', G.size ?? 0.25, 0, 0, 0);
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
    this._ensureTarget(width, height);

    const R = Renderer;
    const { shape: s, distort: d, effects: e, anim: a, adjust: adj } = state;
    const phase = loopT * Math.PI * 2;
    const aspect = width / height;
    const unit = height / 1080;
    const rad = Math.PI / 180;
    const center = [(s.cx - 0.5) * aspect, s.cy - 0.5];

    let offset = s.offset || 0;
    if (a.cycle) {
      offset += s.wrap === 'clamp' ? Math.sin(phase * a.cycle) * 0.25 : a.cycle * (s.wrap === 'mirror' ? 2 : 1) * loopT;
    }

    // ---- Scene pass
    const sp = this.sceneProg;
    gl.bindFramebuffer(gl.FRAMEBUFFER, this.target.fbo);
    gl.viewport(0, 0, width, height);
    gl.useProgram(sp.prog);
    gl.bindVertexArray(this.vao);
    gl.activeTexture(gl.TEXTURE0);
    gl.bindTexture(gl.TEXTURE_2D, this.gradTex);
    gl.activeTexture(gl.TEXTURE1);
    gl.bindTexture(gl.TEXTURE_2D, this.curveTex);
    this._int(sp, 'u_grad', 0);
    this._int(sp, 'u_curves', 1);
    this._set(sp, 'u_res', width, height);
    this._set(sp, 'u_aspect', aspect);
    this._int(sp, 'u_mode', R.MODES[s.mode] ?? 0);
    this._set(sp, 'u_center', center[0], center[1]);
    this._set(sp, 'u_angle', s.angle * rad + (a.rotate || 0) * phase);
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
    pts.forEach((pt, i) => {
      this.meshPos[i * 2] = (pt.x - 0.5) * aspect;
      this.meshPos[i * 2 + 1] = pt.y - 0.5;
      this.meshT[i] = pt.t;
    });
    this._int(sp, 'u_meshCount', pts.length);
    this._arr(sp, 'u_meshPos', this.meshPos, 2);
    this._arr(sp, 'u_meshT', this.meshT, 1);
    this._set(sp, 'u_meshPow', s.meshSoftness);

    const seed = d.seed || 0;
    this._set(sp, 'u_seed', ((seed * 12.9898) % 97) + 0.5, ((seed * 78.233) % 89) + 0.5);
    this._set(sp, 'u_warp', d.warp * 0.8, d.warpScale, Math.max(1, Math.min(8, d.warpDetail)), d.liquid * 0.8);
    this._set(sp, 'u_flow', d.flow);
    this._set(sp, 'u_evolve', (a.evolve || 0) * phase);
    const drift = (a.drift || 0) * 1.5;
    this._set(sp, 'u_drift', Math.cos(phase) * drift, Math.sin(phase) * drift);
    this._set(sp, 'u_swirl', d.swirl * Math.PI * 2, d.swirlRadius);
    this._set(sp, 'u_waves', d.waves * 0.15, d.wavesFreq, d.wavesAngle * rad, (a.wavesSpeed || 0) * phase);
    this._set(sp, 'u_ripple', d.ripple * 0.08, d.rippleFreq, (a.rippleSpeed || 0) * phase);
    this._set(sp, 'u_kaleido', d.kaleido >= 2 ? Math.round(d.kaleido) : 0, d.kaleidoAngle * rad);
    this._set(sp, 'u_pixelate', d.pixelate > 0 ? d.pixelate / 1080 : 0);
    this._setGlass(sp, state, loopT, center);
    gl.drawArrays(gl.TRIANGLES, 0, 3);

    gl.bindTexture(gl.TEXTURE_2D, this.target.tex);
    gl.generateMipmap(gl.TEXTURE_2D);

    // ---- Post pass
    const pp = this.postProg;
    gl.bindFramebuffer(gl.FRAMEBUFFER, null);
    gl.viewport(0, 0, width, height);
    gl.useProgram(pp.prog);
    gl.activeTexture(gl.TEXTURE0);
    gl.bindTexture(gl.TEXTURE_2D, this.target.tex);
    this._int(pp, 'u_scene', 0);
    this._set(pp, 'u_res', width, height);
    this._set(pp, 'u_aspect', aspect);
    this._set(pp, 'u_unit', unit);
    this._set(pp, 'u_phase', phase);
    this._set(pp, 'u_frame', e.grainAnimated ? Math.floor(loopT * (a.duration || 10) * 24) : 0);
    this._set(pp, 'u_lodMax', this.target.levels - 1);
    this._set(pp, 'u_centerUv', s.cx, s.cy);
    this._set(pp, 'u_chroma', e.chroma * 0.02);
    this._set(pp, 'u_soft', e.soft);
    this._set(pp, 'u_glow', e.glow, e.glowThreshold, e.glowRadius);
    this._set(pp, 'u_adj', adj.exposure, adj.contrast, adj.brightness, adj.saturation);
    this._set(pp, 'u_adj2', adj.hue * rad + (a.hueCycle || 0) * phase, adj.temperature);
    this._set(pp, 'u_grain', e.grain, e.grainSize, e.grainMono ? 1 : 0, 0);
    this._int(pp, 'u_grainBlend', R.BLENDS[e.grainBlend] ?? 3);
    this._setGlass(pp, state, loopT, center);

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
      P.C.set([l.subdiv >= 2 ? Math.round(l.subdiv) : 0, l.minor, l.dash, l.glow], i * 4);
      P.D.set([l.horizon, (l.scrollX || 0) * loopT, (l.scrollY || 0) * loopT, 0], i * 4);
      P.color.set(R.hex(l.color), i * 3);
    });
    this._int(pp, 'u_patCount', layers.length);
    this._arr(pp, 'u_patType', P.type, 0);
    this._arr(pp, 'u_patBlend', P.blend, 0);
    this._arr(pp, 'u_patA', P.A, 4);
    this._arr(pp, 'u_patB', P.B, 4);
    this._arr(pp, 'u_patC', P.C, 4);
    this._arr(pp, 'u_patD', P.D, 4);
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
    }

    this._set(pp, 'u_vignette', e.vignette, e.vignetteSoft);
    this._set(pp, 'u_dither', e.dither >= 2 ? Math.round(e.dither) : 0, e.ditherScale);
    gl.drawArrays(gl.TRIANGLES, 0, 3);
  }

  dispose() {
    const gl = this.gl;
    if (this.target) {
      gl.deleteTexture(this.target.tex);
      gl.deleteFramebuffer(this.target.fbo);
    }
    gl.deleteTexture(this.gradTex);
    gl.deleteTexture(this.curveTex);
    gl.deleteProgram(this.sceneProg.prog);
    gl.deleteProgram(this.postProg.prog);
    gl.getExtension('WEBGL_lose_context')?.loseContext();
  }
}
