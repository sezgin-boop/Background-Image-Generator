// Edit: the darkroom. One photo or video frame is "developed" on the graphics card: turned and
// flipped, its light and color adjusted, sharpened, graded through a palette (a gradient map),
// faded, given film halation and a light leak. What comes out is drawn on this class's own canvas,
// which the Studio renderer then frames and finishes (grain, glow, textures, CRT, blur, motion
// blur, dark corners), exactly as it finishes a background.

import { bakeGradient, toSrgb } from '../color.js';

const VS = `#version 300 es
in vec2 a_pos;
out vec2 v_uv;
void main() {
  v_uv = a_pos * 0.5 + 0.5;
  gl_Position = vec4(a_pos, 0.0, 1.0);
}`;

const FS = `#version 300 es
precision highp float;
in vec2 v_uv;
out vec4 o;
uniform sampler2D u_src;
uniform sampler2D u_map;
uniform vec2 u_texel;      // one source pixel in uv
uniform vec2 u_size;       // output pixels
uniform int u_turn;        // quarter turns clockwise
uniform vec2 u_flip;       // 1: mirrored
uniform vec4 u_light;      // exposure (stops), contrast, highlights, shadows
uniform vec4 u_light2;     // whites, blacks, fade, sharpen
uniform vec4 u_color;      // warmth, tint, saturation, vibrance
uniform vec4 u_color2;     // hue (radians), map amount, halation, halation lod
uniform vec4 u_leak;       // amount, time (loop phase 0..1), side angle, seed
uniform vec3 u_leakColor;

float luma(vec3 c) { return dot(c, vec3(0.2126, 0.7152, 0.0722)); }
vec3 toLin(vec3 c) { return mix(c / 12.92, pow((c + 0.055) / 1.055, vec3(2.4)), step(0.04045, c)); }
vec3 toSrgb(vec3 c) { c = max(c, 0.0); return mix(c * 12.92, 1.055 * pow(c, vec3(1.0 / 2.4)) - 0.055, step(0.0031308, c)); }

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

// A smooth bump: 1 at the middle of a soft range, 0 outside it.
float band(float x, float a, float b) { return smoothstep(a, b, x); }

void main() {
  vec2 uv = srcUv(v_uv);
  vec3 c = texture(u_src, uv).rgb;

  // Sharpen: the picture minus a little blur of itself, on lightness only (no color fringes).
  if (u_light2.w > 0.0) {
    vec2 d = u_texel * 1.25;
    vec3 b = (texture(u_src, uv + vec2(d.x, 0.0)).rgb + texture(u_src, uv - vec2(d.x, 0.0)).rgb
      + texture(u_src, uv + vec2(0.0, d.y)).rgb + texture(u_src, uv - vec2(0.0, d.y)).rgb) * 0.25;
    float detail = luma(c) - luma(b);
    c += clamp(detail * u_light2.w * 2.2, -0.25, 0.25);
  }

  // Exposure, warmth and tint in linear light, as a camera would.
  vec3 lin = toLin(clamp(c, 0.0, 1.0)) * exp2(u_light.x);
  float w = u_color.x;
  float t = u_color.y;
  lin *= vec3(1.0 + w * 0.22, 1.0 + w * 0.03 - t * 0.12, 1.0 - w * 0.22) * vec3(1.0 + t * 0.06, 1.0, 1.0 + t * 0.06);
  // Highlights that ran over come back softly instead of clipping hard.
  lin = lin / (1.0 + max(lin - 1.0, 0.0) * 0.6);
  c = toSrgb(lin);

  // Tone, on lightness (colors keep their hue): highlights, shadows, whites, blacks, contrast.
  float L = clamp(luma(c), 0.0, 1.0);
  float L2 = L;
  float hiMask = band(L, 0.35, 0.95);
  float shMask = 1.0 - band(L, 0.05, 0.6);
  L2 += u_light.z * 0.28 * hiMask * (u_light.z > 0.0 ? (1.0 - L) * 1.6 : L);
  L2 += u_light.w * 0.32 * shMask * (u_light.w > 0.0 ? (1.0 - L) : L * 1.4);
  // Whites and blacks move the ends of the range.
  float wp = 1.0 - u_light2.x * 0.18;
  float bp = -u_light2.y * 0.08;
  L2 = clamp((L2 - bp) / max(wp - bp, 0.05), 0.0, 1.2);
  // Contrast: an S-curve around the middle (more) or a flatter line (less).
  float k = u_light.y;
  if (k > 0.0) L2 = mix(L2, L2 * L2 * (3.0 - 2.0 * clamp(L2, 0.0, 1.0)), k);
  else L2 = mix(L2, 0.5 + (L2 - 0.5) * 0.45, -k);
  c = L > 1e-4 ? c * (L2 / L) : vec3(L2);
  // Bright colors pushed past white go toward white instead of shifting hue.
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
    float sat = (max(c.r, max(c.g, c.b)) - min(c.r, min(c.g, c.b)));
    float skin = smoothstep(0.1, 0.0, abs(c.r - c.g - 0.12)) * step(c.b, c.g) * 0.5;
    c = mix(vec3(Lc), c, 1.0 + u_color.w * (1.0 - sat) * (1.0 - skin) * 1.4);
  }
  c = clamp(c, 0.0, 1.0);

  // Gradient map: lightness read through a palette, from its shadows to its highlights.
  if (u_color2.y > 0.0) {
    vec3 g = texture(u_map, vec2(clamp(luma(c), 0.0, 1.0) * (255.0 / 256.0) + 0.5 / 256.0, 0.5)).rgb;
    c = mix(c, g, u_color2.y);
  }

  // Halation: light that spread in the film's backing, a warm red glow around bright parts.
  if (u_color2.z > 0.0) {
    vec3 s = textureLod(u_src, uv, u_color2.w).rgb * 0.6 + textureLod(u_src, uv, u_color2.w + 1.5).rgb * 0.4;
    float hb = max(luma(s) - 0.62, 0.0) / 0.38;
    c += vec3(1.0, 0.32, 0.12) * hb * hb * u_color2.z * 0.85;
  }

  // Fade: a matte film look, the blacks lifted and the whites a little dimmed.
  if (u_light2.z > 0.0) c = c * (1.0 - u_light2.z * 0.2) + u_light2.z * vec3(0.1, 0.095, 0.105);

  // Light leak: warm light bleeding in from one edge, drifting slowly.
  if (u_leak.x > 0.0) {
    vec2 p = v_uv - 0.5;
    p.x *= u_size.x / u_size.y;
    float ang = u_leak.z;
    vec2 dir = vec2(cos(ang), sin(ang));
    float ph = u_leak.y * 6.2831853;
    vec3 add = vec3(0.0);
    for (int i = 0; i < 3; i++) {
      float fi = float(i);
      float s = u_leak.w + fi * 1.7;
      vec2 side = vec2(-dir.y, dir.x);
      vec2 cpos = dir * (0.62 + 0.08 * sin(ph + s)) + side * (0.35 * sin(s * 2.3) + 0.12 * sin(ph * (fi + 1.0) + s));
      float r = 0.32 + 0.12 * fi;
      float g = exp(-dot(p - cpos, p - cpos) / (r * r));
      vec3 tint = i == 0 ? u_leakColor : i == 1 ? mix(u_leakColor, vec3(1.0, 0.85, 0.5), 0.6) : mix(u_leakColor, vec3(1.0, 0.25, 0.35), 0.5);
      add += tint * g * (1.0 - fi * 0.25);
    }
    add *= u_leak.x;
    c = 1.0 - (1.0 - c) * (1.0 - clamp(add, 0.0, 1.0)); // screen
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
    const p = gl.createProgram();
    gl.attachShader(p, sh(gl.VERTEX_SHADER, VS));
    gl.attachShader(p, sh(gl.FRAGMENT_SHADER, FS));
    gl.bindAttribLocation(p, 0, 'a_pos');
    gl.linkProgram(p);
    if (!gl.getProgramParameter(p, gl.LINK_STATUS)) throw new Error(gl.getProgramInfoLog(p));
    this.prog = p;
    this.loc = {};
    for (const n of ['u_src', 'u_map', 'u_texel', 'u_size', 'u_turn', 'u_flip', 'u_light', 'u_light2', 'u_color', 'u_color2', 'u_leak', 'u_leakColor']) this.loc[n] = gl.getUniformLocation(p, n);
    const buf = gl.createBuffer();
    gl.bindBuffer(gl.ARRAY_BUFFER, buf);
    gl.bufferData(gl.ARRAY_BUFFER, new Float32Array([-1, -1, 1, -1, -1, 1, 1, 1]), gl.STATIC_DRAW);
    this.vao = gl.createVertexArray();
    gl.bindVertexArray(this.vao);
    gl.enableVertexAttribArray(0);
    gl.vertexAttribPointer(0, 2, gl.FLOAT, false, 0, 0);
    const tex = () => {
      const t = gl.createTexture();
      gl.bindTexture(gl.TEXTURE_2D, t);
      gl.texParameteri(gl.TEXTURE_2D, gl.TEXTURE_WRAP_S, gl.CLAMP_TO_EDGE);
      gl.texParameteri(gl.TEXTURE_2D, gl.TEXTURE_WRAP_T, gl.CLAMP_TO_EDGE);
      gl.texParameteri(gl.TEXTURE_2D, gl.TEXTURE_MAG_FILTER, gl.LINEAR);
      gl.texParameteri(gl.TEXTURE_2D, gl.TEXTURE_MIN_FILTER, gl.LINEAR);
      return t;
    };
    this.srcTex = tex();
    this.mapTex = tex();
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
    // Mipmaps: the halation reads blurred copies of the picture from them.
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

  /**
   * Develop the source at width × height (already turned) with edit settings `e`, at loop phase
   * `phase` (0..1, for the drifting light leak). Returns the canvas.
   */
  render(e, width, height, phase = 0) {
    const gl = this.gl;
    const c = this.canvas;
    if (c.width !== width) c.width = width;
    if (c.height !== height) c.height = height;
    const f0 = e.looks;
    const mapOn = f0.map && f0.mapColors?.length ? f0.mapAmount : 0;
    if (mapOn) this.setMap(f0.mapColors);
    gl.viewport(0, 0, width, height);
    gl.useProgram(this.prog);
    gl.bindVertexArray(this.vao);
    gl.activeTexture(gl.TEXTURE0);
    gl.bindTexture(gl.TEXTURE_2D, this.srcTex);
    gl.activeTexture(gl.TEXTURE1);
    gl.bindTexture(gl.TEXTURE_2D, this.mapTex);
    gl.activeTexture(gl.TEXTURE0);
    const L = this.loc;
    const { light: l, color: k, looks: f, frame: fr } = e;
    gl.uniform1i(L.u_src, 0);
    gl.uniform1i(L.u_map, 1);
    gl.uniform2f(L.u_texel, 1 / this.srcW, 1 / this.srcH);
    gl.uniform2f(L.u_size, width, height);
    gl.uniform1i(L.u_turn, ((Math.round((fr.turn || 0) / 90) % 4) + 4) % 4);
    gl.uniform2f(L.u_flip, fr.flipX ? 1 : 0, fr.flipY ? 1 : 0);
    gl.uniform4f(L.u_light, l.exposure, l.contrast, l.highlights, l.shadows);
    gl.uniform4f(L.u_light2, l.whites, l.blacks, f.fade, e.detail.sharpen);
    gl.uniform4f(L.u_color, k.warmth, k.tint, k.saturation, k.vibrance);
    // The halation's blur is measured on the output, whatever the source's size.
    const lod = Math.max(0, Math.log2(Math.max(this.srcW, this.srcH) / Math.max(width, height))) + 3.2;
    gl.uniform4f(L.u_color2, (k.hue * Math.PI) / 180, mapOn, f.halation, lod);
    gl.uniform4f(L.u_leak, f.leak, phase, ((f.leakAngle ?? 0) * Math.PI) / 180, 1.3 + (f.leakSeed || 0) * 0.77);
    gl.uniform3fv(L.u_leakColor, hexRgb(f.leakColor || '#ff8a3c'));
    gl.drawArrays(gl.TRIANGLE_STRIP, 0, 4);
    return c;
  }
}

function hexRgb(hex) {
  const n = parseInt(String(hex).replace('#', ''), 16) || 0;
  return [((n >> 16) & 255) / 255, ((n >> 8) & 255) / 255, (n & 255) / 255];
}
