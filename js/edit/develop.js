// Edit: the darkroom. One photo or video frame is "developed" on the graphics card: decoded from a
// camera's log profile, turned and flipped, its light and color adjusted, run through a film stock
// and your LUT, graded through a palette, given halation, grain, breath, gate weave, damage, a
// light leak and the film's own edges (overscan). What comes out is drawn on this class's own
// canvas, which the Studio renderer then frames and finishes (textures, CRT, blur, motion blur,
// dark corners), exactly as it finishes a background.

import { bakeGradient, toSrgb } from '../color.js';
import { CAMERA_IDS, stockById } from './film.js';

const VS = `#version 300 es
in vec2 a_pos;
out vec2 v_uv;
void main() {
  v_uv = a_pos * 0.5 + 0.5;
  gl_Position = vec4(a_pos, 0.0, 1.0);
}`;

const FS = `#version 300 es
precision highp float;
precision highp sampler3D;
in vec2 v_uv;
out vec4 o;
uniform sampler2D u_src;
uniform sampler2D u_map;
uniform sampler3D u_lut;
uniform vec2 u_texel;      // one source pixel in uv
uniform vec2 u_size;       // output pixels
uniform float u_px;        // developed pixels per final output pixel
uniform int u_turn;        // quarter turns clockwise
uniform vec2 u_flip;       // 1: mirrored
uniform vec4 u_light;      // exposure (stops), contrast, highlights, shadows
uniform vec4 u_light2;     // whites, blacks, fade, sharpen
uniform vec4 u_color;      // warmth, tint, saturation, vibrance
uniform vec4 u_color2;     // hue (radians), map amount, compression, -
uniform int u_cam;         // camera profile (0: standard)
uniform vec4 u_lutA;       // amount, size, applied to the camera's log (1), -
uniform vec3 u_lutMin;
uniform vec3 u_lutMax;
uniform float u_st;        // film stock strength (0: none)
uniform mat3 u_stXt;
uniform vec3 u_stGamma;
uniform vec3 u_stLift;
uniform vec3 u_stGain;
uniform vec3 u_stSh;
uniform vec3 u_stHi;
uniform vec4 u_stA;        // contrast, saturation, in the shadows, in the highlights
uniform vec4 u_stMono;     // on, channel weights
uniform sampler2D u_bright; // the bright parts, blurred in its mipmaps (rgb: bloom, a: halation)
uniform vec2 u_bsize;      // its size
uniform vec4 u_hal;        // amount, mip level, -, -
uniform vec3 u_halColor;
uniform vec4 u_bloom;      // amount, mip level, -, -
uniform vec4 u_grain;      // amount, size (output pixels), roughness, color
uniform vec4 u_film;       // breath, gate weave, damage, overscan
uniform vec2 u_time;       // frame number (24 a second), 1 when it moves
uniform vec4 u_leak;       // amount, time (loop phase 0..1), side angle, seed
uniform vec3 u_leakColor;

float luma(vec3 c) { return dot(c, vec3(0.2126, 0.7152, 0.0722)); }
vec3 toLin(vec3 c) { return mix(c / 12.92, pow((c + 0.055) / 1.055, vec3(2.4)), step(0.04045, c)); }
vec3 toSrgb(vec3 c) { c = max(c, 0.0); return mix(c * 12.92, 1.055 * pow(c, vec3(1.0 / 2.4)) - 0.055, step(0.0031308, c)); }
float hash(vec2 p) { p = fract(p * vec2(123.34, 456.21)); p += dot(p, p + 45.32); return fract(p.x * p.y); }
float hash1(float n) { return fract(sin(n * 12.9898) * 43758.5453); }
float vnoise(vec2 p) {
  vec2 i = floor(p);
  vec2 f = fract(p);
  f = f * f * (3.0 - 2.0 * f);
  return mix(mix(hash(i), hash(i + vec2(1.0, 0.0)), f.x), mix(hash(i + vec2(0.0, 1.0)), hash(i + 1.0), f.x), f.y);
}

// The bright parts at one mip level, four taps around the point so the blur stays round.
vec4 brightAt(float lod) {
  vec2 d = exp2(lod) * 0.5 / u_bsize;
  return 0.25 * (textureLod(u_bright, v_uv + vec2(d.x, d.y), lod) + textureLod(u_bright, v_uv + vec2(-d.x, d.y), lod)
    + textureLod(u_bright, v_uv + vec2(d.x, -d.y), lod) + textureLod(u_bright, v_uv - d, lod));
}

vec2 srcUv(vec2 uv) {
  vec2 q = vec2(uv.x, 1.0 - uv.y); // y down, like the picture
  if (u_flip.x > 0.5) q.x = 1.0 - q.x;
  if (u_flip.y > 0.5) q.y = 1.0 - q.y;
  // Quarter turns clockwise: each output point reads the source turned back.
  if (u_turn == 1) q = vec2(q.y, 1.0 - q.x);
  else if (u_turn == 2) q = 1.0 - q;
  else if (u_turn == 3) q = vec2(1.0 - q.y, q.x);
  return q;
}

// ---- Camera log profiles, decoded to scene light (18% grey at 0.18).
float decodeLog(float x) {
  if (u_cam == 1) { // Apple Log
    if (x >= 0.20855) return exp2((x - 0.69336945) / 0.08550479) - 0.00964052;
    return x >= 0.0 ? sqrt(x / 47.28711236) - 0.05641088 : -0.05641088;
  }
  if (u_cam == 2) { // S-Log3
    float v = x * 1023.0;
    return v >= 171.2102946929 ? pow(10.0, (v - 420.0) / 261.5) * 0.19 - 0.01 : (v - 95.0) * 0.01125 / (171.2102946929 - 95.0);
  }
  if (u_cam == 3) return x < 0.181 ? (x - 0.125) / 5.6 : pow(10.0, (x - 0.598206) / 0.241514) - 0.00873; // V-Log
  if (u_cam == 4) { // C-Log3
    if (x < 0.097465473) return -(pow(10.0, (0.12783901 - x) / 0.36726845) - 1.0) / 14.98325;
    if (x <= 0.15277891) return (x - 0.12512219) / 1.9754798;
    return (pow(10.0, (x - 0.12240537) / 0.36726845) - 1.0) / 14.98325;
  }
  if (u_cam == 5) return x > 0.1496582 ? (pow(10.0, (x - 0.385537) / 0.24719) - 0.052272) / 5.555556 : (x - 0.092809) / 5.367655; // LogC3
  if (u_cam == 6) return x >= 0.100537775 ? (pow(10.0, (x - 0.790453) / 0.344676) - 0.009468) / 0.555556 : (x - 0.092864) / 8.735631; // F-Log
  if (u_cam == 7) return x <= 0.14 ? (x - 0.0929) / 6.025 : (pow(10.0, 3.89616 * x - 2.27752) - 0.0108) / 0.9892; // D-Log
  return x;
}
vec3 tonemap(vec3 x) {
  // A filmic curve for scene light, so log footage lands like a finished picture.
  x *= 1.35;
  return clamp((x * (2.51 * x + 0.03)) / (x * (2.43 * x + 0.59) + 0.14), 0.0, 1.0);
}
vec3 fromCamera(vec3 c) {
  vec3 lin = vec3(decodeLog(c.r), decodeLog(c.g), decodeLog(c.b));
  // Log gamuts are wide: brought to the screen's gamut, colors look this much richer.
  float L = luma(lin);
  lin = max(mix(vec3(L), lin, 1.3), 0.0);
  return toSrgb(tonemap(lin));
}

vec3 applyLut(vec3 c) {
  float n = u_lutA.y;
  vec3 t = clamp((c - u_lutMin) / max(u_lutMax - u_lutMin, vec3(1e-4)), 0.0, 1.0);
  return texture(u_lut, t * ((n - 1.0) / n) + 0.5 / n).rgb;
}

vec3 sCurve(vec3 x, float k) {
  x = clamp(x, 0.0, 1.0);
  if (k >= 0.0) return mix(x, x * x * (3.0 - 2.0 * x), k);
  return mix(x, 0.5 + (x - 0.5) * 0.55, -k);
}
vec3 filmStock(vec3 c) {
  vec3 x;
  if (u_stMono.x > 0.5) x = vec3(dot(c, u_stMono.yzw));
  else x = clamp(u_stXt * c, 0.0, 1.2);
  x = pow(max(x, 0.0), u_stGamma);
  x = sCurve(x, u_stA.x);
  x = u_stLift + (u_stGain - u_stLift) * x;
  float L = luma(x);
  float w = smoothstep(0.05, 0.95, L);
  x += u_stSh * (1.0 - w) * 1.6 + u_stHi * w * 1.4;
  if (u_stMono.x < 0.5) x = mix(vec3(luma(x)), x, u_stA.y * mix(u_stA.z, u_stA.w, w));
  return clamp(x, 0.0, 1.0);
}

void main() {
  float frame = u_time.x;
  vec2 uv = v_uv;
  // Gate weave: the frame drifts a hair in the projector gate, a little each frame.
  if (u_film.y > 0.0 && u_time.y > 0.5) {
    float t = frame / 6.0;
    vec2 wv = vec2(vnoise(vec2(t, 3.1)) - 0.5, vnoise(vec2(7.7, t)) - 0.5) + (vec2(hash1(frame), hash1(frame + 9.0)) - 0.5) * 0.35;
    uv = (uv - 0.5) * (1.0 - u_film.y * 0.012) + 0.5 + wv * u_film.y * 0.006;
  }
  // Overscan: the whole film frame inside its gate, the edges of the film around it.
  float os = u_film.w;
  vec2 gateUv = uv;
  if (os > 0.0) uv = (uv - 0.5) / (1.0 - os * 0.12) + 0.5;
  vec2 suv = srcUv(clamp(uv, 0.0, 1.0));
  vec3 raw = texture(u_src, suv).rgb;
  vec3 c = raw;

  // The camera's log profile (or a LUT made for that log) turns it into a picture.
  bool lutOnLog = u_lutA.x > 0.0 && u_lutA.z > 0.5;
  if (lutOnLog) c = mix(u_cam > 0 ? fromCamera(raw) : raw, applyLut(raw), u_lutA.x);
  else if (u_cam > 0) c = fromCamera(raw);

  // Sharpen: the picture minus a little blur of itself, on lightness only (no color fringes).
  if (u_light2.w != 0.0) {
    vec2 d = u_texel * 1.25;
    vec3 b = (texture(u_src, suv + vec2(d.x, 0.0)).rgb + texture(u_src, suv - vec2(d.x, 0.0)).rgb
      + texture(u_src, suv + vec2(0.0, d.y)).rgb + texture(u_src, suv - vec2(0.0, d.y)).rgb) * 0.25;
    float detail = luma(raw) - luma(b);
    // Below 0 it takes the detail away instead: softer.
    c += clamp(detail * u_light2.w * (u_light2.w > 0.0 ? 2.2 : 1.0), -0.25, 0.25);
  }

  // Exposure, warmth and tint in linear light, as a camera would; film breath flickers it.
  vec3 lin = toLin(clamp(c, 0.0, 1.0)) * exp2(u_light.x);
  if (u_film.x > 0.0 && u_time.y > 0.5) {
    float b = (hash1(frame * 1.31 + 2.0) - 0.5) * 2.0;
    lin *= exp2(b * u_film.x * 0.16) * (1.0 + (vec3(hash1(frame + 0.3), hash1(frame + 0.6), hash1(frame + 0.9)) - 0.5) * u_film.x * 0.06);
  }
  float w = u_color.x;
  float t = u_color.y;
  lin *= vec3(1.0 + w * 0.22, 1.0 + w * 0.03 - t * 0.12, 1.0 - w * 0.22) * vec3(1.0 + t * 0.06, 1.0, 1.0 + t * 0.06);
  // Film compression: highlights roll off softly the way negative film holds them.
  float comp = u_color2.z;
  float knee = mix(0.85, 0.45, comp);
  vec3 over = max(lin - knee, 0.0);
  lin = min(lin, vec3(knee)) + over / (1.0 + over * (0.6 + comp * 3.0));
  if (comp > 0.0) lin = mix(lin, lin * 0.96 + 0.006, comp * 0.6);
  c = toSrgb(lin);
#ifdef BRIGHT
  // The bright pass: what blooms (its color) and what halates (how bright), before the blur.
  float bm = max(c.r, max(c.g, c.b));
  float hl = smoothstep(0.55, 1.0, max(luma(c), bm * 0.9));
  o = vec4(c * smoothstep(0.5, 0.97, bm), hl * hl);
  return;
#endif

  // Tone, on lightness (colors keep their hue): highlights, shadows, whites, blacks, contrast.
  float L = clamp(luma(c), 0.0, 1.0);
  float L2 = L;
  float hiMask = smoothstep(0.35, 0.95, L);
  float shMask = 1.0 - smoothstep(0.05, 0.6, L);
  L2 += u_light.z * 0.28 * hiMask * (u_light.z > 0.0 ? (1.0 - L) * 1.6 : L);
  L2 += u_light.w * 0.32 * shMask * (u_light.w > 0.0 ? (1.0 - L) : L * 1.4);
  float wp = 1.0 - u_light2.x * 0.18;
  float bp = -u_light2.y * 0.08;
  L2 = clamp((L2 - bp) / max(wp - bp, 0.05), 0.0, 1.2);
  float k = u_light.y;
  if (k > 0.0) L2 = mix(L2, L2 * L2 * (3.0 - 2.0 * clamp(L2, 0.0, 1.0)), k);
  else L2 = mix(L2, 0.5 + (L2 - 0.5) * 0.45, -k);
  c = L > 1e-4 ? c * (L2 / L) : vec3(L2);
  float m = max(c.r, max(c.g, c.b));
  if (m > 1.0) c = mix(c / m, vec3(1.0), clamp((m - 1.0) * 0.6, 0.0, 1.0));

  // Hue, saturation and vibrance (vibrance lifts the dull colors most and spares skin a little).
  if (u_color2.x != 0.0) {
    float cs = cos(u_color2.x);
    float sn = sin(u_color2.x);
    vec3 yiq = mat3(0.299, 0.596, 0.211, 0.587, -0.274, -0.523, 0.114, -0.322, 0.312) * c;
    yiq.yz = mat2(cs, sn, -sn, cs) * yiq.yz;
    c = mat3(1.0, 1.0, 1.0, 0.956, -0.272, -1.106, 0.621, -0.647, 1.703) * yiq;
  }
  float Lc = luma(c);
  c = mix(vec3(Lc), c, 1.0 + u_color.z);
  if (u_color.w != 0.0) {
    float sat = max(c.r, max(c.g, c.b)) - min(c.r, min(c.g, c.b));
    float skin = smoothstep(0.1, 0.0, abs(c.r - c.g - 0.12)) * step(c.b, c.g) * 0.5;
    c = mix(vec3(Lc), c, 1.0 + u_color.w * (1.0 - sat) * (1.0 - skin) * 1.4);
  }
  c = clamp(c, 0.0, 1.0);

  // The film stock, then your LUT, each as strong as you set it.
  if (u_st > 0.0) c = mix(c, filmStock(c), u_st);
  if (u_lutA.x > 0.0 && !lutOnLog) c = mix(c, applyLut(c), u_lutA.x);

  // Gradient map: lightness read through a palette, from its shadows to its highlights.
  if (u_color2.y > 0.0) {
    vec3 g = texture(u_map, vec2(clamp(luma(c), 0.0, 1.0) * (255.0 / 256.0) + 0.5 / 256.0, 0.5)).rgb;
    c = mix(c, g, u_color2.y);
  }

#ifndef BRIGHT
  // Halation: light that spread in the film's backing, a red glow around the bright parts (less
  // on them). Bloom: the bright parts glowing out into the rest, in their own color.
  float here = smoothstep(0.7, 1.0, luma(c));
  if (u_hal.x > 0.0) {
    float h = brightAt(u_hal.y).a * 0.45 + brightAt(u_hal.y + 1.0).a * 0.35 + brightAt(u_hal.y + 2.0).a * 0.2;
    vec3 add = u_halColor * clamp(h * u_hal.x * 1.5 * (1.0 - here * 0.7), 0.0, 1.0);
    c = 1.0 - (1.0 - c) * (1.0 - add);
  }
  if (u_bloom.x > 0.0) {
    vec3 b = brightAt(u_bloom.y).rgb * 0.4 + brightAt(u_bloom.y + 1.2).rgb * 0.35 + brightAt(u_bloom.y + 2.4).rgb * 0.25;
    c = 1.0 - (1.0 - c) * (1.0 - clamp(b * u_bloom.x * 1.3, 0.0, 1.0));
  }
#endif

  // Fade: a matte film look, the blacks lifted and the whites a little dimmed.
  if (u_light2.z > 0.0) c = c * (1.0 - u_light2.z * 0.2) + u_light2.z * vec3(0.1, 0.095, 0.105);

  // Light leak: warm light bleeding in from one edge, drifting slowly.
  if (u_leak.x > 0.0) {
    vec2 p = gateUv - 0.5;
    p.x *= u_size.x / u_size.y;
    float ang = u_leak.z;
    vec2 dir = vec2(cos(ang), sin(ang));
    float ph = u_leak.y * 6.2831853;
    vec3 add = vec3(0.0);
    for (int i = 0; i < 3; i++) {
      float fi = float(i);
      float sd = u_leak.w + fi * 1.7;
      vec2 side = vec2(-dir.y, dir.x);
      vec2 cpos = dir * (0.62 + 0.08 * sin(ph + sd)) + side * (0.35 * sin(sd * 2.3) + 0.12 * sin(ph * (fi + 1.0) + sd));
      float r = 0.32 + 0.12 * fi;
      float g = exp(-dot(p - cpos, p - cpos) / (r * r));
      vec3 tint = i == 0 ? u_leakColor : i == 1 ? mix(u_leakColor, vec3(1.0, 0.85, 0.5), 0.6) : mix(u_leakColor, vec3(1.0, 0.25, 0.35), 0.5);
      add += tint * g * (1.0 - fi * 0.25);
    }
    add *= u_leak.x;
    c = 1.0 - (1.0 - c) * (1.0 - clamp(add, 0.0, 1.0));
  }

  // Overscan: outside the gate, the film's own dark, slightly warm base, its edge a little lit.
  if (os > 0.0) {
    vec2 a = vec2(u_size.x / u_size.y, 1.0);
    vec2 pq = (gateUv - 0.5) * a;
    vec2 half_ = (0.5 * (1.0 - os * 0.12)) * a;
    float rad = 0.012 + os * 0.02;
    vec2 qd = abs(pq) - (half_ - rad);
    float sd = length(max(qd, 0.0)) + min(max(qd.x, qd.y), 0.0) - rad;
    float px = 1.0 / u_size.y;
    float inside = 1.0 - smoothstep(-1.2 * px, 1.2 * px, sd);
    vec3 base = vec3(0.045, 0.036, 0.03) + (vnoise(gateUv * u_size / 3.0) - 0.5) * 0.012;
    c = mix(base, c, inside);
    c += vec3(1.0, 0.55, 0.25) * exp(-abs(sd) / (5.0 * px + 0.004)) * 0.12 * os * inside;
  }

  // Film damage: specks of dust and a few fine scratches, new every frame.
  float dmg = u_film.z;
  if (dmg > 0.0) {
    float fr = u_time.y > 0.5 ? frame : 0.0;
    vec2 pp = gateUv * u_size;
    float cell = u_size.y * 0.05;
    vec2 id = floor(pp / cell);
    float r0 = hash(id + fr * 7.31);
    if (r0 < dmg * 0.09) {
      vec2 ctr = (id + vec2(hash(id + fr + 1.3), hash(id + fr + 2.9))) * cell;
      float rr = (0.6 + hash(id + fr + 4.1) * 2.6) * u_px;
      float stretch = 1.0 + hash(id + fr + 6.7) * 2.5;
      vec2 dd = pp - ctr;
      dd.x /= stretch;
      float dot_ = smoothstep(rr, rr * 0.35, length(dd));
      bool light = hash(id + fr + 8.8) < 0.25;
      c = light ? mix(c, vec3(0.92, 0.9, 0.85), dot_ * 0.85) : c * (1.0 - dot_ * 0.88);
    }
    for (int i = 0; i < 3; i++) {
      float fi = float(i);
      if (hash1(fr * 3.7 + fi * 11.0) > dmg * 0.55) continue;
      float x = hash1(fr * 1.9 + fi * 5.0) * u_size.x;
      float xw = x + sin(pp.y * 0.01 + fi) * 2.0 * u_px;
      float line = smoothstep(1.3 * u_px, 0.0, abs(pp.x - xw)) * smoothstep(0.2, 0.7, vnoise(vec2(fi * 9.0 + fr, pp.y / (u_size.y * 0.15))));
      c = hash1(fi + fr) < 0.5 ? mix(c, vec3(0.88), line * 0.55) : c * (1.0 - line * 0.5);
    }
  }

  // Grain: clumps of silver, strongest in the middle tones, new every frame.
  if (u_grain.x > 0.0) {
    float fr = u_time.y > 0.5 ? frame : 0.0;
    float sz = max(0.6, u_grain.y * 1.5) * u_px;
    vec2 gp = gl_FragCoord.xy / sz + vec2(fr * 37.1, fr * 17.7);
    float soft = vnoise(gp) * 0.62 + vnoise(gp * 2.07 + 13.1) * 0.38;
    float sharp = hash(floor(gp * 1.5));
    float n = mix(soft, sharp, u_grain.z * 0.7) - 0.5;
    vec3 nc = vec3(n);
    if (u_grain.w > 0.0) {
      vec3 cn = vec3(vnoise(gp + 31.0), vnoise(gp + 57.0), vnoise(gp + 83.0)) - 0.5;
      nc = mix(nc, cn, u_grain.w);
    }
    float Lg = luma(c);
    float resp = 0.25 + 0.95 * sqrt(clamp(4.0 * Lg * (1.0 - Lg), 0.0, 1.0));
    c += nc * u_grain.x * 0.22 * resp;
  }

  o = vec4(clamp(c, 0.0, 1.0), 1.0);
}`;

/** The look a palette gives as a gradient map: its colors from dark to light, 256 sRGB steps. */
function mapBytes(colors) {
  const stops = colors.map((color, i) => ({ pos: colors.length > 1 ? i / (colors.length - 1) : 0, color }));
  const lin = bakeGradient(stops, { space: 'oklab' }, 256);
  const out = new Uint8Array(256 * 4);
  for (let i = 0; i < 256; i++) {
    for (let k = 0; k < 3; k++) out[i * 4 + k] = Math.round(toSrgb(lin[i * 4 + k]) * 255);
    out[i * 4 + 3] = 255;
  }
  return out;
}

const UNIFORMS = ['u_src', 'u_map', 'u_lut', 'u_texel', 'u_size', 'u_px', 'u_turn', 'u_flip', 'u_light', 'u_light2', 'u_color', 'u_color2', 'u_cam', 'u_lutA', 'u_lutMin', 'u_lutMax',
  'u_st', 'u_stXt', 'u_stGamma', 'u_stLift', 'u_stGain', 'u_stSh', 'u_stHi', 'u_stA', 'u_stMono', 'u_bright', 'u_bsize', 'u_hal', 'u_halColor', 'u_bloom', 'u_grain', 'u_film', 'u_time', 'u_leak', 'u_leakColor'];

export class Develop {
  constructor() {
    this.canvas = document.createElement('canvas');
    const gl = this.canvas.getContext('webgl2', { premultipliedAlpha: false, preserveDrawingBuffer: true, antialias: false });
    if (!gl) throw new Error('WebGL 2 is not available');
    this.gl = gl;
    const sh = (type, src) => {
      const s = gl.createShader(type);
      gl.shaderSource(s, src);
      gl.compileShader(s);
      if (!gl.getShaderParameter(s, gl.COMPILE_STATUS)) throw new Error(gl.getShaderInfoLog(s));
      return s;
    };
    const program = (fs) => {
      const p = gl.createProgram();
      gl.attachShader(p, sh(gl.VERTEX_SHADER, VS));
      gl.attachShader(p, sh(gl.FRAGMENT_SHADER, fs));
      gl.bindAttribLocation(p, 0, 'a_pos');
      gl.linkProgram(p);
      if (!gl.getProgramParameter(p, gl.LINK_STATUS)) throw new Error(gl.getProgramInfoLog(p));
      const loc = {};
      for (const n of UNIFORMS) loc[n] = gl.getUniformLocation(p, n);
      return { p, loc };
    };
    this.main = program(FS);
    this.brightProg = null;
    this.program = program;
    const buf = gl.createBuffer();
    gl.bindBuffer(gl.ARRAY_BUFFER, buf);
    gl.bufferData(gl.ARRAY_BUFFER, new Float32Array([-1, -1, 1, -1, -1, 1, 1, 1]), gl.STATIC_DRAW);
    this.vao = gl.createVertexArray();
    gl.bindVertexArray(this.vao);
    gl.enableVertexAttribArray(0);
    gl.vertexAttribPointer(0, 2, gl.FLOAT, false, 0, 0);
    const tex = (target = gl.TEXTURE_2D) => {
      const t = gl.createTexture();
      gl.bindTexture(target, t);
      gl.texParameteri(target, gl.TEXTURE_WRAP_S, gl.CLAMP_TO_EDGE);
      gl.texParameteri(target, gl.TEXTURE_WRAP_T, gl.CLAMP_TO_EDGE);
      if (target === gl.TEXTURE_3D) gl.texParameteri(target, gl.TEXTURE_WRAP_R, gl.CLAMP_TO_EDGE);
      gl.texParameteri(target, gl.TEXTURE_MAG_FILTER, gl.LINEAR);
      gl.texParameteri(target, gl.TEXTURE_MIN_FILTER, gl.LINEAR);
      return t;
    };
    this.srcTex = tex();
    this.mapTex = tex();
    this.lutTex = tex(gl.TEXTURE_3D);
    gl.texImage3D(gl.TEXTURE_3D, 0, gl.RGBA16F, 2, 2, 2, 0, gl.RGBA, gl.FLOAT, new Float32Array([0, 0, 0, 1, 1, 0, 0, 1, 0, 1, 0, 1, 1, 1, 0, 1, 0, 0, 1, 1, 1, 0, 1, 1, 0, 1, 1, 1, 1, 1, 1, 1]));
    this.brightTex = tex();
    this.brightFb = gl.createFramebuffer();
    this.bw = 0;
    this.bh = 0;
    this.lut = null;
    this.mapKey = '';
    this.srcKey = null;
    this.srcW = 1;
    this.srcH = 1;
  }

  /** The source's own size (a video's or a picture's), turned by quarter turns. */
  static sourceSize(src, turn = 0) {
    const w = src.videoWidth || src.naturalWidth || src.width || 1;
    const h = src.videoHeight || src.naturalHeight || src.height || 1;
    return turn % 2 ? { w: h, h: w } : { w, h };
  }

  /** Upload a picture or the current frame of a video (a still picture only once). */
  setSource(src, { force = false } = {}) {
    const gl = this.gl;
    const isVideo = typeof HTMLVideoElement !== 'undefined' && src instanceof HTMLVideoElement;
    if (!force && !isVideo && this.srcKey === src) return;
    this.srcKey = src;
    gl.bindTexture(gl.TEXTURE_2D, this.srcTex);
    gl.pixelStorei(gl.UNPACK_PREMULTIPLY_ALPHA_WEBGL, false);
    gl.pixelStorei(gl.UNPACK_COLORSPACE_CONVERSION_WEBGL, gl.BROWSER_DEFAULT_WEBGL);
    gl.texImage2D(gl.TEXTURE_2D, 0, gl.RGBA, gl.RGBA, gl.UNSIGNED_BYTE, src);
    // Mipmaps: a big photo shown small is read from a smaller copy, so it doesn't shimmer.
    gl.generateMipmap(gl.TEXTURE_2D);
    gl.texParameteri(gl.TEXTURE_2D, gl.TEXTURE_MIN_FILTER, gl.LINEAR_MIPMAP_LINEAR);
    const s = Develop.sourceSize(src);
    this.srcW = s.w;
    this.srcH = s.h;
  }

  setMap(colors) {
    const key = (colors || []).join(',');
    if (key === this.mapKey || !colors?.length) return;
    this.mapKey = key;
    const gl = this.gl;
    gl.bindTexture(gl.TEXTURE_2D, this.mapTex);
    gl.texImage2D(gl.TEXTURE_2D, 0, gl.RGBA, 256, 1, 0, gl.RGBA, gl.UNSIGNED_BYTE, mapBytes(colors));
  }

  /** Use a parsed LUT ({ size, data, domain }); null for none. */
  setLut(lut) {
    if (lut === this.lut) return;
    this.lut = lut;
    if (!lut) return;
    const gl = this.gl;
    gl.bindTexture(gl.TEXTURE_3D, this.lutTex);
    gl.texImage3D(gl.TEXTURE_3D, 0, gl.RGBA16F, lut.size, lut.size, lut.size, 0, gl.RGBA, gl.FLOAT, lut.data);
  }

  /**
   * Develop the source at width × height (already turned) with edit settings `e`. `phase` is the
   * loop phase (0..1, for the drifting light leak), `time` seconds into the clip (grain, breath,
   * weave and damage change 24 times a second; a still picture keeps one), `px` how many
   * developed pixels make one pixel of the final picture. Returns the canvas.
   */
  render(e, width, height, { phase = 0, time = 0, still = true, px = 1, lut = null } = {}) {
    const gl = this.gl;
    const c = this.canvas;
    if (c.width !== width) c.width = width;
    if (c.height !== height) c.height = height;
    const { light: l, color: k, looks: f, frame: fr, film: fm } = e;
    const mapOn = f.map && f.mapColors?.length ? f.mapAmount : 0;
    if (mapOn) this.setMap(f.mapColors);
    const lutOn = fm.lut && lut ? fm.lutAmount : 0;
    if (lutOn) this.setLut(lut);
    gl.bindVertexArray(this.vao);
    gl.activeTexture(gl.TEXTURE0);
    gl.bindTexture(gl.TEXTURE_2D, this.srcTex);
    gl.activeTexture(gl.TEXTURE1);
    gl.bindTexture(gl.TEXTURE_2D, this.mapTex);
    gl.activeTexture(gl.TEXTURE2);
    gl.bindTexture(gl.TEXTURE_3D, this.lutTex);
    gl.activeTexture(gl.TEXTURE3);
    gl.bindTexture(gl.TEXTURE_2D, null);
    gl.activeTexture(gl.TEXTURE0);

    const set = (L) => {
      gl.uniform1i(L.u_src, 0);
      gl.uniform1i(L.u_map, 1);
      gl.uniform1i(L.u_lut, 2);
      gl.uniform2f(L.u_texel, 1 / this.srcW, 1 / this.srcH);
      gl.uniform2f(L.u_size, width, height);
      gl.uniform1f(L.u_px, Math.max(0.25, px));
      gl.uniform1i(L.u_turn, ((Math.round((fr.turn || 0) / 90) % 4) + 4) % 4);
      gl.uniform2f(L.u_flip, fr.flipX ? 1 : 0, fr.flipY ? 1 : 0);
      gl.uniform4f(L.u_light, l.exposure, l.contrast, l.highlights, l.shadows);
      gl.uniform4f(L.u_light2, l.whites, l.blacks, f.fade, e.detail.sharpen);
      gl.uniform4f(L.u_color, k.warmth, k.tint, k.saturation, k.vibrance);
      gl.uniform4f(L.u_color2, (k.hue * Math.PI) / 180, mapOn, fm.compression, 0);
      gl.uniform1i(L.u_cam, CAMERA_IDS[fm.camera] || 0);
      gl.uniform4f(L.u_lutA, lutOn, lut?.size || 2, fm.lutLog ? 1 : 0, 0);
      gl.uniform3fv(L.u_lutMin, lut?.domain?.[0] || [0, 0, 0]);
      gl.uniform3fv(L.u_lutMax, lut?.domain?.[1] || [1, 1, 1]);
      const st = stockById(fm.stock);
      gl.uniform1f(L.u_st, st ? fm.stockAmount : 0);
      if (st) {
        const x = st.xt || [1, 0, 0, 0, 1, 0, 0, 0, 1];
        // Column-major for GLSL: rows of xt are the output channels.
        gl.uniformMatrix3fv(L.u_stXt, false, [x[0], x[3], x[6], x[1], x[4], x[7], x[2], x[5], x[8]]);
        gl.uniform3fv(L.u_stGamma, st.gamma);
        gl.uniform3fv(L.u_stLift, st.lift);
        gl.uniform3fv(L.u_stGain, st.gain);
        gl.uniform3fv(L.u_stSh, st.sh);
        gl.uniform3fv(L.u_stHi, st.hi);
        gl.uniform4f(L.u_stA, st.contrast, st.sat, st.satLo, st.satHi);
        gl.uniform4f(L.u_stMono, st.mono ? 1 : 0, ...(st.mono || [0, 0, 0]));
      }
      // Blurs are measured on the picture (a share of its height), whatever its size in pixels.
      const blur = (share) => Math.max(0, Math.log2(this.bh * share));
      gl.uniform4f(L.u_hal, fm.halation, blur(0.003 + fm.halRadius * 0.016), 0, 0);
      gl.uniform4f(L.u_bloom, fm.bloom, blur(0.006 + fm.bloomRadius * 0.03), 0, 0);
      gl.uniform1i(L.u_bright, 3);
      gl.uniform2f(L.u_bsize, this.bw || 1, this.bh || 1);
      gl.uniform3fv(L.u_halColor, hexRgb(fm.halColor || '#ff4a1c'));
      gl.uniform4f(L.u_grain, fm.grain, fm.grainSize, fm.grainRough, fm.grainColor);
      gl.uniform4f(L.u_film, fm.breath, fm.weave, fm.damage, fm.overscan);
      gl.uniform2f(L.u_time, Math.floor(time * 24 + 1e-4), still ? 0 : 1);
      gl.uniform4f(L.u_leak, f.leak, phase, ((f.leakAngle ?? 0) * Math.PI) / 180, 1.3 + (f.leakSeed || 0) * 0.77);
      gl.uniform3fv(L.u_leakColor, hexRgb(f.leakColor || '#ff8a3c'));
    };
    const glow = fm.halation > 0 || fm.bloom > 0;
    if (glow) {
      // The bright pass, at most 1024 pixels across, then blurred by its mipmaps.
      const k = Math.min(0.5, 1024 / Math.max(width, height));
      const bw = Math.max(8, Math.round(width * k));
      const bh = Math.max(8, Math.round(height * k));
      if (bw !== this.bw || bh !== this.bh) {
        this.bw = bw;
        this.bh = bh;
        gl.activeTexture(gl.TEXTURE3);
        gl.bindTexture(gl.TEXTURE_2D, this.brightTex);
        gl.texImage2D(gl.TEXTURE_2D, 0, gl.RGBA, bw, bh, 0, gl.RGBA, gl.UNSIGNED_BYTE, null);
        gl.texParameteri(gl.TEXTURE_2D, gl.TEXTURE_MIN_FILTER, gl.LINEAR_MIPMAP_LINEAR);
        gl.bindFramebuffer(gl.FRAMEBUFFER, this.brightFb);
        gl.framebufferTexture2D(gl.FRAMEBUFFER, gl.COLOR_ATTACHMENT0, gl.TEXTURE_2D, this.brightTex, 0);
        gl.bindTexture(gl.TEXTURE_2D, null);
        gl.activeTexture(gl.TEXTURE0);
      }
      if (!this.brightProg) this.brightProg = this.program(FS.replace('#version 300 es', '#version 300 es\n#define BRIGHT'));
      gl.bindFramebuffer(gl.FRAMEBUFFER, this.brightFb);
      gl.viewport(0, 0, bw, bh);
      gl.useProgram(this.brightProg.p);
      set(this.brightProg.loc);
      gl.drawArrays(gl.TRIANGLE_STRIP, 0, 4);
      gl.bindFramebuffer(gl.FRAMEBUFFER, null);
      gl.activeTexture(gl.TEXTURE3);
      gl.bindTexture(gl.TEXTURE_2D, this.brightTex);
      gl.generateMipmap(gl.TEXTURE_2D);
      gl.activeTexture(gl.TEXTURE0);
    }
    gl.viewport(0, 0, width, height);
    gl.useProgram(this.main.p);
    set(this.main.loc);
    gl.drawArrays(gl.TRIANGLE_STRIP, 0, 4);
    return c;
  }
}

function hexRgb(hex) {
  const n = parseInt(String(hex).replace('#', ''), 16) || 0;
  return [((n >> 16) & 255) / 255, ((n >> 8) & 255) / 255, (n & 255) / 255];
}
