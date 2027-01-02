// Stylize: the engine. It takes a finished frame (the Studio renderer's canvas, or any picture)
// and draws it again as text, pixels, print, glass and the rest (the styles in styles.js), then
// puts the finish over it (bloom, scan lines, grain…). Everything runs on the graphics card, on
// this class's own canvas, so a video stays live; only error-diffusion dithering and the palette
// taken from your picture are worked out in JavaScript, on a small copy.

import { VS, COMMON, GRID, GLYPH, COPY, AREA, PRE, POST } from './shaders.js';
import { KEEP, keepPlan } from './keep.js';
import { FRAGS } from './shaders2.js';
import { bakeGradient, toSrgb } from '../../color.js';
import { charsetById, FONTS, paletteColors, mapColors, ANIM_IDS, fxOn, areaOn, areaByDepth, needsDepth, auraFinds, lightPts, DIFFUSION, DITHER_ALGOS } from './data.js';
import { paintMap } from './paint.js';
import { depthState } from './depth.js';
import { selectionMap, subjectMap } from './select.js';
import { styleById } from './styles.js';
import { diffuse, medianCut } from './cpu.js';

const EDGE_GLYPHS = ['|', '/', '-', '\\'];
const MAX_GLYPHS = 156;
const TILE_STEPS = [20, 28, 40, 56, 80, 112, 144];
const BG_IDS = { paper: 0, picture: 1, dim: 1, blur: 2, clear: 3 };
const CMODE_IDS = { source: 0, mono: 1, palette: 2, map: 3 };
const MIRROR_IDS = { none: 0, h: 1, v: 2, quad: 3 };

/** A string as the letters a person sees (an emoji with its modifiers is one). */
export function splitChars(str) {
  let list;
  try {
    list = [...new Intl.Segmenter(undefined, { granularity: 'grapheme' }).segment(String(str))].map((s) => s.segment);
  } catch {
    list = Array.from(String(str));
  }
  return list.filter((c) => !/^[\n\r\t​️]*$/.test(c) || c === ' ');
}

function hexRgb(hex) {
  const m = /^#?([0-9a-f]{6})$/i.exec(hex || '');
  const n = m ? parseInt(m[1], 16) : 0;
  return [((n >> 16) & 255) / 255, ((n >> 8) & 255) / 255, (n & 255) / 255];
}

/**
 * The glyphs of a character set drawn on one canvas, a tile each, sorted from the lightest to the
 * densest (measured, so any characters you type make a proper ramp), with the four edge strokes
 * after them. Each glyph also gets a description of its shape: how much ink lies in each of six
 * parts of its tile (two across, three down), its density, and its mean color.
 */
function buildAtlas({ chars, font, aspect, tileH, color = false, sort = true, edges = true }) {
  const tileW = Math.max(8, Math.round(tileH * aspect));
  const css = (FONTS.find((f) => f.value === font) || FONTS[0]).css;
  const draw = (list) => {
    const cols = Math.min(16, Math.max(1, list.length));
    const rows = Math.max(1, Math.ceil(list.length / cols));
    const c = document.createElement('canvas');
    c.width = cols * tileW;
    c.height = rows * tileH;
    const ctx = c.getContext('2d', { willReadFrequently: true });
    ctx.font = css.replace('SIZE', '100');
    const adv = Math.max(20, ctx.measureText('M').width);
    const fs = Math.max(6, Math.min(tileH * 0.8, (tileW * 0.9 * 100) / adv));
    ctx.font = css.replace('SIZE', String(fs));
    const mm = ctx.measureText('Mg');
    const asc = mm.actualBoundingBoxAscent || fs * 0.72;
    const desc = mm.actualBoundingBoxDescent || fs * 0.2;
    const base = tileH / 2 + (asc - desc) / 2;
    ctx.textAlign = 'center';
    ctx.textBaseline = 'alphabetic';
    ctx.fillStyle = '#ffffff';
    list.forEach((ch, i) => {
      if (ch === ' ') return;
      const x = (i % cols) * tileW;
      const y = Math.floor(i / cols) * tileH;
      ctx.save();
      ctx.beginPath();
      ctx.rect(x, y, tileW, tileH);
      ctx.clip();
      const w = ctx.measureText(ch).width;
      const k = w > tileW * 0.94 ? (tileW * 0.94) / w : 1;
      ctx.translate(x + tileW / 2, y + base);
      if (k < 1) ctx.scale(k, Math.max(k, 0.72));
      ctx.fillText(ch, 0, 0);
      ctx.restore();
    });
    return { c, ctx, cols, rows };
  };
  const measure = (a, list) => {
    const data = a.ctx.getImageData(0, 0, a.c.width, a.c.height).data;
    const W = a.c.width;
    return list.map((ch, i) => {
      const x0 = (i % a.cols) * tileW;
      const y0 = Math.floor(i / a.cols) * tileH;
      const parts = [0, 0, 0, 0, 0, 0];
      const counts = [0, 0, 0, 0, 0, 0];
      let r = 0, g = 0, b = 0, wsum = 0;
      for (let y = 0; y < tileH; y++) {
        const pj = Math.min(2, Math.floor((y * 3) / tileH));
        for (let x = 0; x < tileW; x++) {
          const k = ((y0 + y) * W + x0 + x) * 4;
          const al = data[k + 3] / 255;
          const lum = color ? (0.2126 * data[k] + 0.7152 * data[k + 1] + 0.0722 * data[k + 2]) / 255 : 1;
          const pi = pj * 2 + (x * 2 < tileW ? 0 : 1);
          parts[pi] += al * lum;
          counts[pi]++;
          r += data[k] * al;
          g += data[k + 1] * al;
          b += data[k + 2] * al;
          wsum += al;
        }
      }
      for (let p = 0; p < 6; p++) parts[p] /= Math.max(1, counts[p]);
      const density = parts.reduce((s, v) => s + v, 0) / 6;
      return { ch, parts, density, rgb: wsum > 0 ? [r / wsum, g / wsum, b / wsum] : [0, 0, 0] };
    });
  };
  let ramp = [...new Set(chars)].slice(0, MAX_GLYPHS - 4);
  if (!ramp.length) ramp = [' ', '.', ':', '+', '#', '@'];
  if (sort) {
    const first = draw(ramp);
    const m = measure(first, ramp);
    ramp = m.map((x, i) => ({ ch: x.ch, d: x.density, i })).sort((p, q) => p.d - q.d || p.i - q.i).map((x) => x.ch);
  }
  const all = edges && !color ? [...ramp, ...EDGE_GLYPHS] : ramp;
  const a = draw(all);
  const m = measure(a, all);
  const maxD = Math.max(1e-4, ...m.slice(0, ramp.length).map((x) => x.density));
  const desc = new Uint8Array(160 * 3 * 4);
  m.forEach((x, i) => {
    // A glyph's place on the ramp: partly how dense it really is, mostly its rank, so the ramp
    // spreads over the whole range of light and the middle tones get glyphs of their own.
    const real = x.density / maxD;
    const place = i < ramp.length && sort && ramp.length > 1 ? real * 0.35 + (i / (ramp.length - 1)) * 0.65 : real;
    const k = x.density > 1e-5 ? place / x.density : 0;
    const q = (v) => Math.max(0, Math.min(255, Math.round(v * k * 255)));
    desc.set([q(x.parts[0]), q(x.parts[1]), q(x.parts[2]), q(x.parts[3])], i * 4);
    desc.set([q(x.parts[4]), q(x.parts[5]), q(x.density), 255], (160 + i) * 4);
    desc.set([Math.round(x.rgb[0]), Math.round(x.rgb[1]), Math.round(x.rgb[2]), 255], (320 + i) * 4);
  });
  return { canvas: a.c, cols: a.cols, rows: a.rows, n: ramp.length, chars: ramp, desc, edgeBase: all.length > ramp.length ? ramp.length : -1, color, tileW, tileH };
}

/**
 * The parts of what a depth map says is near that are only a strip of floor: apart from the
 * largest part, lying along the bottom of the frame and low. Returns a small grid with 1 where
 * such a part is (and how many pixels a square of it stands for), or null when there is none.
 */
function floorParts(m, cut) {
  const s = Math.max(1, Math.ceil(Math.max(m.w, m.h) / 160));
  const gw = Math.ceil(m.w / s);
  const gh = Math.ceil(m.h / s);
  const near = new Uint8Array(gw * gh);
  for (let y = 0; y < gh; y++) for (let x = 0; x < gw; x++) near[y * gw + x] = m.data[Math.min(m.h - 1, y * s) * m.w + Math.min(m.w - 1, x * s)] >= cut ? 1 : 0;
  const label = new Int32Array(gw * gh);
  const stack = new Int32Array(gw * gh);
  const parts = [];
  for (let i = 0; i < near.length; i++) {
    if (!near[i] || label[i]) continue;
    const id = parts.length + 1;
    const part = { id, n: 0, top: gh, bottom: 0 };
    let sp = 0;
    stack[sp++] = i;
    label[i] = id;
    while (sp) {
      const j = stack[--sp];
      const x = j % gw;
      const y = (j / gw) | 0;
      part.n++;
      part.top = Math.min(part.top, y);
      part.bottom = Math.max(part.bottom, y);
      for (const q of [x > 0 ? j - 1 : -1, x < gw - 1 ? j + 1 : -1, y > 0 ? j - gw : -1, y < gh - 1 ? j + gw : -1]) {
        if (q >= 0 && near[q] && !label[q]) {
          label[q] = id;
          stack[sp++] = q;
        }
      }
    }
    parts.push(part);
  }
  if (parts.length < 2) return null;
  const main = parts.reduce((a, b) => (b.n > a.n ? b : a));
  const gone = new Set(parts.filter((p) => p !== main && p.bottom >= gh - 1 && p.bottom - p.top < gh * 0.2).map((p) => p.id));
  if (!gone.size) return null;
  // (With the squares round them: the grid is coarser than the map.)
  const grid = new Uint8Array(gw * gh);
  for (let i = 0; i < grid.length; i++) {
    if (!gone.has(label[i])) continue;
    const x = i % gw;
    const y = (i / gw) | 0;
    for (let dy = -1; dy <= 1; dy++) for (let dx = -1; dx <= 1; dx++) {
      const q = (y + dy) * gw + x + dx;
      if (x + dx >= 0 && x + dx < gw && y + dy >= 0 && y + dy < gh && label[q] !== main.id) grid[q] = 1;
    }
  }
  return { grid, gw, gh, s };
}

export class Stylize {
  constructor() {
    this.canvas = document.createElement('canvas');
    const gl = this.canvas.getContext('webgl2', { alpha: true, premultipliedAlpha: false, preserveDrawingBuffer: true, antialias: false, depth: false, stencil: false });
    if (!gl) throw new Error('WebGL 2 is not available');
    this.gl = gl;
    this.progs = new Map();
    this.broken = new Set();
    this.vao = gl.createVertexArray();
    this.srcTex = this._tex(gl.LINEAR_MIPMAP_LINEAR, gl.LINEAR);
    this.palTex = this._tex(gl.NEAREST, gl.NEAREST);
    this.mapTex = this._tex(gl.LINEAR, gl.LINEAR);
    this.atlasTex = this._tex(gl.LINEAR_MIPMAP_LINEAR, gl.LINEAR);
    this.descTex = this._tex(gl.NEAREST, gl.NEAREST);
    this.textTex = this._tex(gl.NEAREST, gl.NEAREST);
    this.cpuTex = this._tex(gl.NEAREST, gl.NEAREST);
    this.grid = this._target(gl.NEAREST, gl.NEAREST);
    this.a = this._target(gl.LINEAR_MIPMAP_LINEAR, gl.LINEAR);
    this.b = this._target(gl.LINEAR_MIPMAP_LINEAR, gl.LINEAR);
    this.m = this._target(gl.LINEAR_MIPMAP_LINEAR, gl.LINEAR);
    this.k = this._target(gl.LINEAR_MIPMAP_LINEAR, gl.LINEAR);
    this.depthTex = this._tex(gl.LINEAR, gl.LINEAR);
    this.depthVer = 0;
    this.depth2Tex = this._tex(gl.LINEAR, gl.LINEAR);
    this.shapeTex = this._tex(gl.LINEAR_MIPMAP_LINEAR, gl.LINEAR);
    this.shapeVer = '';
    this.shape = null;
    this.depth2Ver = 0;
    this.small = this._target(gl.NEAREST, gl.NEAREST);
    this.keys = {};
    this.auto = null;
    this.last = null;
    gl.disable(gl.DEPTH_TEST);
    gl.disable(gl.BLEND);
  }

  _tex(min, mag) {
    const gl = this.gl;
    const t = gl.createTexture();
    gl.bindTexture(gl.TEXTURE_2D, t);
    gl.texParameteri(gl.TEXTURE_2D, gl.TEXTURE_MIN_FILTER, min);
    gl.texParameteri(gl.TEXTURE_2D, gl.TEXTURE_MAG_FILTER, mag);
    gl.texParameteri(gl.TEXTURE_2D, gl.TEXTURE_WRAP_S, gl.CLAMP_TO_EDGE);
    gl.texParameteri(gl.TEXTURE_2D, gl.TEXTURE_WRAP_T, gl.CLAMP_TO_EDGE);
    return t;
  }

  _target(min, mag) {
    const gl = this.gl;
    return { tex: this._tex(min, mag), fbo: gl.createFramebuffer(), w: 0, h: 0 };
  }

  _size(t, w, h) {
    const gl = this.gl;
    if (t.w === w && t.h === h) return;
    t.w = w;
    t.h = h;
    gl.bindTexture(gl.TEXTURE_2D, t.tex);
    gl.texImage2D(gl.TEXTURE_2D, 0, gl.RGBA8, w, h, 0, gl.RGBA, gl.UNSIGNED_BYTE, null);
    gl.bindFramebuffer(gl.FRAMEBUFFER, t.fbo);
    gl.framebufferTexture2D(gl.FRAMEBUFFER, gl.COLOR_ATTACHMENT0, gl.TEXTURE_2D, t.tex, 0);
  }

  /** The program of this name, compiled on first use; null when it cannot be (the style falls back). */
  _prog(name) {
    if (this.progs.has(name)) return this.progs.get(name);
    const gl = this.gl;
    const srcs = { grid: COMMON + GRID, glyph: COMMON + GLYPH, copy: COMMON + COPY, area: COMMON + AREA, keep: COMMON + KEEP, pre: PRE, post: POST };
    const fs = srcs[name] || (FRAGS[name] ? COMMON + FRAGS[name] : null);
    let p = null;
    if (fs) {
      const mk = (type, src) => {
        const s = gl.createShader(type);
        gl.shaderSource(s, src);
        gl.compileShader(s);
        return s;
      };
      const v = mk(gl.VERTEX_SHADER, VS);
      const f = mk(gl.FRAGMENT_SHADER, fs);
      const prog = gl.createProgram();
      gl.attachShader(prog, v);
      gl.attachShader(prog, f);
      gl.linkProgram(prog);
      if (gl.getProgramParameter(prog, gl.LINK_STATUS)) p = { prog, loc: new Map() };
      else if (!gl.isContextLost()) {
        const log = `${gl.getShaderInfoLog(f) || ''}${gl.getProgramInfoLog(prog) || ''}`;
        console.error(`Stylize: the "${name}" shader did not compile\n${log}`);
        this.errors = [...(this.errors || []), `${name}: ${log.slice(0, 400)}`];
      }
      gl.deleteShader(v);
      gl.deleteShader(f);
    }
    this.progs.set(name, p);
    return p;
  }

  _use(p) {
    this.gl.useProgram(p.prog);
    this.cur = p;
    this.unit = 0;
  }

  _loc(name) {
    const p = this.cur;
    if (!p.loc.has(name)) p.loc.set(name, this.gl.getUniformLocation(p.prog, name));
    return p.loc.get(name);
  }

  _f(name, ...v) {
    const l = this._loc(name);
    if (!l) return;
    const gl = this.gl;
    if (v.length === 1) gl.uniform1f(l, v[0]);
    else if (v.length === 2) gl.uniform2f(l, v[0], v[1]);
    else if (v.length === 3) gl.uniform3f(l, v[0], v[1], v[2]);
    else gl.uniform4f(l, v[0], v[1], v[2], v[3]);
  }

  _i(name, v) {
    const l = this._loc(name);
    if (l) this.gl.uniform1i(l, v);
  }

  _t(name, tex) {
    const l = this._loc(name);
    if (!l) return;
    const gl = this.gl;
    gl.activeTexture(gl.TEXTURE0 + this.unit);
    gl.bindTexture(gl.TEXTURE_2D, tex);
    gl.uniform1i(l, this.unit);
    this.unit++;
  }

  _quad(target, w, h) {
    const gl = this.gl;
    gl.bindFramebuffer(gl.FRAMEBUFFER, target ? target.fbo : null);
    gl.viewport(0, 0, w, h);
    gl.bindVertexArray(this.vao);
    gl.drawArrays(gl.TRIANGLES, 0, 3);
  }

  /** The settings every style reads. */
  _common(art, style, { w, h, px, size, time, loop = 0 }) {
    const d2r = Math.PI / 180;
    this._t('u_src', this.srcNow || this.srcTex);
    this._f('u_res', w, h);
    this._f('u_px', px);
    this._f('u_size', size);
    if (style.id === 'aura') {
      // Aura finds its shape by itself: the light parts when the picture's border is the darker
      // part, split where the picture's own tones divide; "How much is shape" moves that split.
      const sp = this.split || { at: 0.45, rimDark: false };
      const light = art.p3 > 1.5 || (!(art.p3 > 0.5) && sp.rimDark);
      const at = Math.min(0.95, Math.max(0.05, sp.at + ((art.p5 ?? 0.5) - 0.5) * (light ? -0.7 : 0.7)));
      this._f('u_p', art.p1, art.p2, light ? 1 : 0, art.p4);
      this._f('u_r', at, art.p6 ?? 0.5, art.p7 ?? 0.5, art.p8 ?? 0.5);
      // Where the shape is and how far it spreads (its light sits just behind its edge): the
      // middle of its pixels in the small copy, and their spread each way.
      const key = `${light}:${at.toFixed(3)}`;
      if (sp.Y && sp.key !== key) {
        sp.key = key;
        let n = 0;
        let sx = 0;
        let sy = 0;
        let sxx = 0;
        let syy = 0;
        let inY = 0;
        let outY = 0;
        sp.Y.forEach((y, i) => {
          if (y > at !== light) {
            outY += y;
            return;
          }
          inY += y;
          const x = ((i % sp.side) + 0.5) / sp.side;
          const r = (Math.floor(i / sp.side) + 0.5) / sp.side;
          n++;
          sx += x;
          sy += r;
          sxx += x * x;
          syy += r * r;
        });
        sp.box = n > 8 ? [sx / n, sy / n, Math.sqrt(Math.max(0, sxx / n - (sx / n) ** 2)), Math.sqrt(Math.max(0, syy / n - (sy / n) ** 2))] : [0.5, 0.5, 0.2, 0.2];
        // How far apart the shape and its ground are in light: the edge's softness is measured in it.
        const rest = sp.Y.length - n;
        sp.gap = n > 8 && rest > 8 ? Math.min(1, Math.max(0.12, Math.abs(inY / n - outY / rest))) : 0.4;
      }
      const found = this.shape;
      this._f('u_aura', ...((found ? found.box : sp.box) || [0.5, 0.5, 0.2, 0.2]));
      this._f('u_aura2', found ? 1 : sp.gap || 0.4, found ? 1 : 0, found ? found.w : 1, found ? found.h : 1);
      this._f('u_aura3', art.p9 ?? 0.4, art.p10 ?? 0.6, art.p11 ?? 1, Math.round(art.p12 ?? 0));
      this._f('u_aura4', art.p13 ?? 0, 0, 0, 0);
      this._t('u_shape', this.shapeTex);
    } else {
      this._f('u_p', art.p1, art.p2, art.p3, art.p4);
      this._f('u_r', art.p5 ?? 0.5, art.p6 ?? 0.5, art.p7 ?? 0.5, art.p8 ?? 0.5);
    }
    this._f('u_q', art.detail, art.amount, art.angle * d2r, art.seed);
    this._f('u_tone', art.bright, art.contrast, art.invert ? 1 : 0, art.sat);
    this._f('u_lv', ...(this.lvNow || [0, 1]));
    this._f('u_ink', ...hexRgb(art.ink));
    this._f('u_ink2', ...hexRgb(art.ink2));
    this._f('u_paper', ...hexRgb(art.paper));
    this._i('u_cmode', CMODE_IDS[art.colorMode] ?? 0);
    this._t('u_pal', this.palTex);
    this._i('u_palN', this.palN || 2);
    this._t('u_map', this.mapTex);
    this._f('u_time', time, Math.max(0, ANIM_IDS.indexOf(art.anim)), art.animSpeed, art.animAmount);
    this._f('u_loop', loop);
    this._f('u_bg', BG_IDS[art.bg] ?? 0, art.bg === 'picture' ? 1 : art.bgAmount);
    this._f('u_lift', art.lift || 0);
    this._f('u_mark', { normal: 0, screen: 1, lighter: 2, dodge: 3, overlay: 4 }[art.blend] ?? 0, art.markOpacity ?? 1, art.coverage ?? 1, art.bgSoft ?? 0.86);
    this._i('u_kind', style.kind || 0);
  }

  /** The palette and the gradient map as textures (only when they change). */
  _colors(art) {
    const gl = this.gl;
    const cols = paletteColors(art, this.auto);
    const pk = cols.join();
    if (pk !== this.keys.pal) {
      this.keys.pal = pk;
      const n = Math.min(64, cols.length);
      const bytes = new Uint8Array(64 * 4);
      for (let i = 0; i < n; i++) {
        const [r, g, b] = hexRgb(cols[i]);
        bytes.set([Math.round(r * 255), Math.round(g * 255), Math.round(b * 255), 255], i * 4);
      }
      gl.bindTexture(gl.TEXTURE_2D, this.palTex);
      gl.texImage2D(gl.TEXTURE_2D, 0, gl.RGBA8, 64, 1, 0, gl.RGBA, gl.UNSIGNED_BYTE, bytes);
      this.palN = n;
      this.palBytes = bytes;
    }
    const mc = mapColors(art);
    const mk = mc.join();
    if (mk !== this.keys.map) {
      this.keys.map = mk;
      const stops = mc.map((color, i) => ({ pos: mc.length > 1 ? i / (mc.length - 1) : 0, color }));
      const lin = bakeGradient(stops, { space: 'oklab' }, 256);
      const bytes = new Uint8Array(256 * 4);
      for (let i = 0; i < 256; i++) {
        for (let k = 0; k < 3; k++) bytes[i * 4 + k] = Math.round(toSrgb(lin[i * 4 + k]) * 255);
        bytes[i * 4 + 3] = 255;
      }
      gl.bindTexture(gl.TEXTURE_2D, this.mapTex);
      gl.texImage2D(gl.TEXTURE_2D, 0, gl.RGBA8, 256, 1, 0, gl.RGBA, gl.UNSIGNED_BYTE, bytes);
    }
  }

  /** A small copy of the frame read back (w × h, top row first), after the tone settings. */
  _readSmall(art, style, w, h, opts) {
    const gl = this.gl;
    const p = this._prog('small');
    if (!p) return null;
    this._size(this.small, w, h);
    this._use(p);
    this._common(art, style, { ...opts, w, h });
    this._f('u_p', Math.max(0, Math.log2(Math.max(this.srcW / w, this.srcH / h, 1))), 0, 0, 0);
    this._quad(this.small, w, h);
    const out = new Uint8Array(w * h * 4);
    gl.readPixels(0, 0, w, h, gl.RGBA, gl.UNSIGNED_BYTE, out);
    // The graphics card's rows run from the bottom up.
    const row = new Uint8Array(w * 4);
    for (let y = 0; y < h >> 1; y++) {
      const a = y * w * 4;
      const b = (h - 1 - y) * w * 4;
      row.set(out.subarray(a, a + w * 4));
      out.copyWithin(a, b, b + w * 4);
      out.set(row, b);
    }
    return out;
  }

  /**
   * The picture's darkest and lightest tones, for the text styles: letters on black only read
   * when the picture uses the whole range of light, and a dark photo doesn't. Its tones are
   * stretched (up to three times) so its lightest parts get the densest letters.
   */
  _levels(art, style, opts) {
    this.lvNow = [0, 1];
    const sm = this._readSmall({ ...art, bright: 0, contrast: 0, invert: false, sat: 1 }, style, 48, 48, opts);
    if (!sm) return [0, 1];
    const L = [];
    for (let i = 0; i < sm.length; i += 4) L.push((0.2126 * sm[i] + 0.7152 * sm[i + 1] + 0.0722 * sm[i + 2]) / 255);
    L.sort((a, b) => a - b);
    const lo = Math.min(L[Math.floor(L.length * 0.03)], 0.25) * 0.6;
    const hi = Math.max(L[Math.floor(L.length * 0.97)], 0.34, lo + 0.3);
    return [lo, Math.min(1, hi)];
  }

  /** The picture's dark and light ends (5% and 98% of its pixels), by how light each looks. */
  _span(art, opts) {
    const keep = this.srcNow;
    const lv = this.lvNow;
    this.srcNow = this.srcTex;
    this.lvNow = [0, 1];
    const sm = this._readSmall({ ...art, bright: 0, contrast: 0, invert: false, sat: 1 }, { kind: 0 }, 48, 48, opts);
    this.srcNow = keep;
    this.lvNow = lv;
    if (!sm) return [0, 1];
    const L = [];
    // (A pure red or blue looks lighter than its share of the light says: half of each.)
    for (let i = 0; i < sm.length; i += 4) L.push((0.5 * (0.2126 * sm[i] + 0.7152 * sm[i + 1] + 0.0722 * sm[i + 2]) + 0.5 * Math.max(sm[i], sm[i + 1], sm[i + 2])) / 255);
    // For Aura: where this picture's dark ends and its light begins (Otsu's split of its tones), and
    // whether its border is the darker part (then the subject is the light part).
    const Y = [];
    for (let i = 0; i < sm.length; i += 4) Y.push((0.2126 * sm[i] + 0.7152 * sm[i + 1] + 0.0722 * sm[i + 2]) / 255);
    const hist = new Array(64).fill(0);
    for (const y of Y) hist[Math.min(63, Math.floor(y * 64))]++;
    let sum = 0;
    hist.forEach((n, i) => (sum += n * i));
    let wB = 0;
    let sB = 0;
    let best = -1;
    let cut = 32;
    for (let i = 0; i < 64; i++) {
      wB += hist[i];
      sB += hist[i] * i;
      const wF = Y.length - wB;
      if (!wB || !wF) continue;
      const between = wB * wF * (sB / wB - (sum - sB) / wF) ** 2;
      if (between > best) {
        best = between;
        cut = i + 1;
      }
    }
    const side = Math.round(Math.sqrt(Y.length));
    let rim = 0;
    let rimN = 0;
    let mid = 0;
    let midN = 0;
    Y.forEach((y, i) => {
      const x = i % side;
      const r = Math.floor(i / side);
      if (x < 3 || r < 3 || x >= side - 3 || r >= side - 3) { rim += y; rimN++; } else if (x > side * 0.25 && x < side * 0.75 && r > side * 0.2 && r < side * 0.8) { mid += y; midN++; }
    });
    this.split = { at: Math.min(0.85, Math.max(0.15, cut / 64)), rimDark: rim / Math.max(1, rimN) < mid / Math.max(1, midN), Y, side };
    L.sort((a, b) => a - b);
    const lo = L[Math.floor(L.length * 0.05)];
    const hi = Math.max(L[Math.floor(L.length * 0.98)], lo + 0.15);
    return [lo, Math.min(1, hi)];
  }

  /**
   * Draw `source` in the style `art` asks for, width × height, on this canvas. `time` is seconds
   * (animations and signal trouble move with it); `loop` is the length of the loop in seconds, when
   * the picture is to loop: every motion then makes a whole number of turns in it, so its last
   * frame leads into its first (0: time just runs on, as over a video); `scale` sets how big a unit is (the short side
   * / 1080 when left out; thumbnails pass their own so a small picture still shows the style);
   * `id` names what is open, so the palette taken from a picture is taken once per picture.
   */
  render(source, art, { width, height, time = 0, loop = 0, scale = 0, id = 0, showMask = false } = {}) {
    loop = loop > 0 ? loop : 0;
    // Inside a loop, time starts again with it (and stays small, which keeps the motion exact).
    if (loop) time = ((time % loop) + loop) % loop;
    const gl = this.gl;
    if (gl.isContextLost()) return this.canvas;
    const w = Math.max(2, Math.round(width));
    const h = Math.max(2, Math.round(height));
    if (this.canvas.width !== w || this.canvas.height !== h) {
      this.canvas.width = w;
      this.canvas.height = h;
    }
    gl.pixelStorei(gl.UNPACK_FLIP_Y_WEBGL, false);
    gl.pixelStorei(gl.UNPACK_PREMULTIPLY_ALPHA_WEBGL, false);
    // No source: the picture handed over last time is drawn again (only the time has moved on).
    if (source) {
      gl.bindTexture(gl.TEXTURE_2D, this.srcTex);
      gl.texImage2D(gl.TEXTURE_2D, 0, gl.RGBA8, gl.RGBA, gl.UNSIGNED_BYTE, source);
      gl.generateMipmap(gl.TEXTURE_2D);
      this.srcW = source.videoWidth || source.naturalWidth || source.width || w;
      this.srcH = source.videoHeight || source.naturalHeight || source.height || h;
      this.hasSrc = true;
      this.srcSerial = (this.srcSerial || 0) + 1;
    } else if (!this.hasSrc) return this.canvas;
    const style = styleById(art.style);
    const px = scale > 0 ? scale : Math.min(w, h) / 1080;
    const size = Math.max(1, art.size * px);
    const opts = { w, h, px, size, time, loop };
    // Original colors: the style in the picture's own colors, and a last pass that gives every part its color back.
    const keep = style && art.keep > 0 ? keepPlan(art, style, opts) : null;
    if (keep) art = keep.art;
    // How light "light" is in this picture: its dark and light ends, read once per picture, so
    // Lights only and Light streaks pick out the lightest parts of a dark photo and of a bright one.
    this.srcNow = this.srcTex;
    if (art.lights > 0 || art.fxStreak > 0 || style?.id === 'aura') {
      const lk = `${id}:${this.srcW}x${this.srcH}`;
      if (this.keys.span !== lk || !this.span) {
        this.keys.span = lk;
        this.span = this._span(art, opts);
      }
    }
    // How near each part of the picture is (fog, falloff, parallax): the depth map as a texture.
    const depth2 = needsDepth(art) && depthState().status === 'ready' ? depthState().map : null;
    if (depth2 && this.depth2Ver !== depth2.id) {
      this.depth2Ver = depth2.id;
      gl.activeTexture(gl.TEXTURE0);
      gl.bindTexture(gl.TEXTURE_2D, this.depth2Tex);
      gl.pixelStorei(gl.UNPACK_ALIGNMENT, 1);
      gl.texImage2D(gl.TEXTURE_2D, 0, gl.R8, depth2.w, depth2.h, 0, gl.RED, gl.UNSIGNED_BYTE, depth2.data);
      gl.pixelStorei(gl.UNPACK_ALIGNMENT, 4);
    }
    // Aura's shape, when it is found for the picture: what the depth map says is near (the whole
    // subject, with its true outline; tracing it with the selection model drops parts of it), as a
    // mask with small copies of itself, which give its soft edges. Until the depth is ready, and
    // on a video, Aura goes by the picture's light and dark.
    this.shape = null;
    if (auraFinds(art) && style?.id === 'aura') {
      const m = depthState().status === 'ready' ? depthState().map : null;
      if (m) {
        const cut = Math.round(Math.min(0.98, Math.max(0.02, m.auto + ((art.p5 ?? 0.5) - 0.5) * -0.6)) * 255);
        const ver = `${m.id}:${cut}`;
        if (this.shapeVer !== ver) {
          this.shapeVer = ver;
          const n = m.w * m.h;
          const bytes = new Uint8Array(n);
          const drop = floorParts(m, cut);
          let c = 0;
          let sx = 0;
          let sy = 0;
          let sxx = 0;
          let syy = 0;
          for (let i = 0; i < n; i++) {
            // (A short ramp at the cut, not a step, so the outline has no stairs.)
            if (drop && drop.grid[Math.min(drop.gh - 1, Math.floor(Math.floor(i / m.w) / drop.s)) * drop.gw + Math.min(drop.gw - 1, Math.floor((i % m.w) / drop.s))]) continue;
            const v = Math.min(255, Math.max(0, (m.data[i] - cut) * 24 + 128));
            bytes[i] = v;
            if (v < 128) continue;
            const x = ((i % m.w) + 0.5) / m.w;
            const y = (Math.floor(i / m.w) + 0.5) / m.h;
            c++;
            sx += x;
            sy += y;
            sxx += x * x;
            syy += y * y;
          }
          this.shapeBox = c > 8 ? [sx / c, sy / c, Math.sqrt(Math.max(0, sxx / c - (sx / c) ** 2)), Math.sqrt(Math.max(0, syy / c - (sy / c) ** 2))] : [0.5, 0.5, 0.2, 0.2];
          gl.activeTexture(gl.TEXTURE0);
          gl.bindTexture(gl.TEXTURE_2D, this.shapeTex);
          gl.pixelStorei(gl.UNPACK_ALIGNMENT, 1);
          gl.texImage2D(gl.TEXTURE_2D, 0, gl.R8, m.w, m.h, 0, gl.RED, gl.UNSIGNED_BYTE, bytes);
          gl.pixelStorei(gl.UNPACK_ALIGNMENT, 4);
          gl.generateMipmap(gl.TEXTURE_2D);
        }
        this.shape = { w: m.w, h: m.h, box: this.shapeBox };
      }
    }
    // Before the style: light streaks, lights placed on the picture and parallax. The picture with
    // these in it is made once for this picture and these settings (every frame while it sways),
    // and read by everything after in place of the picture.
    const lit = lightPts(art);
    const sway = art.areaPara > 0 && depth2 && art.play !== false ? art.areaPara : 0;
    if (art.fxStreak > 0 || lit.length || sway > 0) {
      const p = this._prog('pre');
      if (p) {
        const pw = Math.max(2, Math.min(4096, this.srcW));
        const ph = Math.max(2, Math.min(4096, this.srcH));
        const [lo, hi] = this.span || [0, 1];
        const key = [this.srcSerial, pw, ph, art.fxStreak, art.fxStreakLen, art.fxStreakAngle, art.fxStreakColor, lo, hi, art.areaLights, art.areaLightSize, art.areaLightAmount, art.areaLightColor, sway, sway > 0 ? time : 0, sway > 0 ? loop : 0, depth2?.id].join();
        if (this.keys.pre !== key) {
          this.keys.pre = key;
          this._size(this.b, pw, ph);
          this._use(p);
          this._t('u_src0', this.srcTex);
          this._t('u_depth2', this.depth2Tex);
          this._f('u_res', pw, ph);
          this._f('u_streak', art.fxStreak, art.fxStreakLen, (art.fxStreakAngle * Math.PI) / 180, art.fxStreakColor);
          // Only the lightest part of the picture's range sends out streaks.
          this._f('u_from', lo + (hi - lo) * 0.74, lo + (hi - lo) * 1.04);
          // The sway, in whole turns per loop.
          const turn = (w) => (loop ? (Math.max(1, Math.round((w * loop) / (2 * Math.PI))) * 2 * Math.PI) / loop : w) * time;
          this._f('u_para', sway, turn(0.9), depth2 ? 1 : 0, turn(0.7));
          const ll = new Float32Array(16);
          lit.forEach((q, i) => ll.set([q[0], q[1], 1, 0], i * 4));
          const loc = this._loc('u_lights');
          if (loc) gl.uniform4fv(loc, ll);
          this._f('u_lite', art.areaLightSize, art.areaLightAmount);
          this._f('u_litec', ...hexRgb(art.areaLightColor));
          this._quad(this.b, pw, ph);
          gl.bindTexture(gl.TEXTURE_2D, this.b.tex);
          gl.generateMipmap(gl.TEXTURE_2D);
        }
        this.srcNow = this.b.tex;
      }
    }
    const finish = fxOn(art);
    const target = finish ? this.a : null;
    if (finish) this._size(this.a, w, h);
    // Only in part of the picture: the style is drawn aside first, then laid over the picture.
    // The mask of Subject and Background: traced exactly (select.js) when it could be, else the
    // depth map cut where it parts near from far; of Selection, what was clicked. Until one is
    // ready, the style shows all over (Selection: nowhere, as nothing is picked yet).
    const sharp = areaByDepth(art) ? subjectMap() : null;
    const depthMap = areaByDepth(art) && !sharp && depthState().status === 'ready' ? depthState().map : null;
    const picked = art.area === 'select' ? selectionMap() : art.area === 'paint' ? paintMap() : null;
    const dm = sharp || depthMap || picked;
    const masked = areaByDepth(art) || art.area === 'select' || art.area === 'paint';
    const areaProg = style && areaOn(art) && (!masked || dm || art.area === 'select' || art.area === 'paint') ? this._prog('area') : null;
    const styled = areaProg ? this.m : target;
    if (areaProg) this._size(this.m, w, h);
    const keepProg = keep?.pass ? this._prog('keep') : null;
    const drawn = keepProg ? this.k : styled;
    if (keepProg) this._size(this.k, w, h);
    let ok = false;
    this.lvNow = [0, 1];
    if (style && !this.broken.has(style.prog)) {
      try {
        if (style.prog === 'glyph') {
          if (this.keys.lv !== String(id)) {
            this.keys.lv = String(id);
            this.lv = this._levels(art, style, opts);
          }
          this.lvNow = this.lv || [0, 1];
        }
        if (art.palette === 'auto' && (art.colorMode === 'palette' || style.palette) && this.keys.auto !== `${id}:${art.autoN}`) {
          this.keys.auto = `${id}:${art.autoN}`;
          const sm = this._readSmall({ ...art, bright: 0, contrast: 0, invert: false, sat: 1 }, style, 64, 64, opts);
          this.auto = sm ? medianCut(sm, art.autoN) : null;
        }
        this._colors(art);
        ok = style.prog === 'glyph' ? this._glyphs(art, style, drawn, opts) : this._plain(art, style, drawn, opts);
        if (ok && keepProg) {
          gl.activeTexture(gl.TEXTURE0);
          gl.bindTexture(gl.TEXTURE_2D, this.k.tex);
          gl.generateMipmap(gl.TEXTURE_2D);
          this._use(keepProg);
          this._common(art, style, opts);
          this._t('u_m', this.k.tex);
          this._f('u_keep', keep.mode, keep.mode === 1 ? keep.level : keep.reach, keep.soft, keep.least);
          this._f('u_keepK', Math.min(1, art.keep));
          this._quad(styled, w, h);
        }
      } catch (e) {
        console.error(e);
        ok = false;
      }
      if (!ok && !gl.isContextLost()) this.broken.add(style.prog);
    }
    if (!ok) {
      const p = this._prog('copy');
      if (p) {
        this._use(p);
        this._common(art, { kind: 0 }, opts);
        this._quad(target, w, h);
      }
    } else if (areaProg) {
      const ids = { side: 1, circle: 2, band: 3, subject: 4, background: 5, select: 6, paint: 7 };
      // (The depth map goes up before the textures are bound to their units, or it would take one's place.)
      if (dm && this.depthVer !== dm.id) {
        this.depthVer = dm.id;
        gl.activeTexture(gl.TEXTURE0);
        gl.bindTexture(gl.TEXTURE_2D, this.depthTex);
        gl.pixelStorei(gl.UNPACK_ALIGNMENT, 1);
        gl.texImage2D(gl.TEXTURE_2D, 0, gl.R8, dm.w, dm.h, 0, gl.RED, gl.UNSIGNED_BYTE, dm.data);
        gl.pixelStorei(gl.UNPACK_ALIGNMENT, 4);
      }
      // (The style's picture read soft, for the glow round its marks.)
      gl.activeTexture(gl.TEXTURE0);
      gl.bindTexture(gl.TEXTURE_2D, this.m.tex);
      gl.generateMipmap(gl.TEXTURE_2D);
      this._use(areaProg);
      this._common(art, style, opts);
      this._t('u_m', this.m.tex);
      this._t('u_depth2', this.depth2Tex);
      this._f('u_dfx', art.areaFog || 0, art.areaFall || 0, depth2 ? 1 : 0, 0);
      this._f('u_fogc', ...hexRgb(art.areaFogColor));
      this._f('u_mk', art.markGlow || 0, art.markSplit || 0);
      if (dm) {
        this._t('u_depth', this.depthTex);
        // A traced mask is cut in its middle; the depth map where near and far part, moved by Depth cut.
        const cut = dm === depthMap ? Math.min(0.98, Math.max(0.02, dm.auto + (art.areaCut || 0))) : 0.5;
        this._f('u_area3', cut, dm === depthMap ? 0.004 + art.areaSoft * 0.12 : 0.02 + art.areaSoft * 0.3, dm.w, dm.h);
      } else {
        // Nothing picked yet: an empty mask (cut above everything).
        this._t('u_depth', this.depthTex);
        this._f('u_area3', 2, 0.01, 1, 1);
      }
      this._f('u_area', ids[art.area] || 0, art.areaX, art.areaY, (art.areaAngle * Math.PI) / 180);
      // (The threshold is a place in the picture's own range of light, from its dark end to its light end.)
      this._f('u_rest', Math.min(1, Math.max(0, art.rest || 0)));
      this._f('u_restSoft', Math.min(1, Math.max(0, art.restSoft || 0)));
      const [slo, shi] = this.span || [0, 1];
      this._f('u_area4', art.lights > 0 ? Math.max(0.001, slo + (shi - slo) * art.lights) : 0, 0.01 + (art.lightsSoft ?? 0.12) * 0.5 * (shi - slo), art.lightsFlip ? 1 : 0, Math.max(0, Math.log2(Math.max(1, size * 0.45))));
      this._f('u_area2', art.areaSize, art.areaSoft, art.areaFlip ? 1 : 0, showMask && (art.area === 'select' || art.area === 'paint') ? 1 : 0);
      this._quad(target, w, h);
    }
    if (finish) {
      const p = this._prog('post');
      gl.bindTexture(gl.TEXTURE_2D, this.a.tex);
      gl.generateMipmap(gl.TEXTURE_2D);
      if (!p) {
        // The finish can't be drawn here: the style is shown without it rather than not at all.
        gl.bindFramebuffer(gl.READ_FRAMEBUFFER, this.a.fbo);
        gl.bindFramebuffer(gl.DRAW_FRAMEBUFFER, null);
        gl.blitFramebuffer(0, 0, w, h, 0, 0, w, h, gl.COLOR_BUFFER_BIT, gl.NEAREST);
        gl.bindFramebuffer(gl.READ_FRAMEBUFFER, null);
      } else {
        this._use(p);
        this._t('u_a', this.a.tex);
        this._f('u_res', w, h);
        this._f('u_px', px);
        this._f('u_t', time);
        this._f('u_loop', loop);
        const tint = hexRgb(art.fxTintColor);
        const fx = [
          art.fxBloom, art.fxBloomSize, art.fxChroma, art.fxSplit,
          art.fxScan, art.fxScanSize, art.fxCurve, art.fxMask,
          art.fxVignette, art.fxGrain, art.fxNoise, art.fxGlitch,
          art.fxJitter, art.fxPixel, art.fxDots, Math.max(0, art.fxSharpen) + Math.max(0, -art.fxBlur),
          Math.max(0, art.fxBlur) + Math.max(0, -art.fxSharpen) * 0.35, art.fxPoster, art.fxFlicker, art.fxRoll,
          art.fxInterlace, art.fxDust, art.fxTint, (art.fxHue * Math.PI) / 180,
          art.fxSat, art.fxBright, art.fxContrast, art.fxInvert ? 1 : 0,
          tint[0], tint[1], tint[2], MIRROR_IDS[art.fxMirror] ?? 0,
          art.fxGlow, art.fxHalftone, art.fxFrame, 0,
        ];
        const l = this._loc('u_fx');
        if (l) gl.uniform4fv(l, new Float32Array(fx));
        this._f('u_fx2', art.fxThreshold || 0, art.fxDiffuse || 0, art.fxFragment || 0, 0);
        this._quad(null, w, h);
      }
    }
    return this.canvas;
  }

  /** A style drawn in one pass (most of them); dithering first works out its pixels where it must. */
  _plain(art, style, target, opts) {
    const gl = this.gl;
    const p = this._prog(style.prog);
    if (!p) return false;
    let cpu = null;
    if (style.prog === 'dither' && DIFFUSION.includes(art.algo)) {
      // Error diffusion: on a copy with one pixel per dither pixel, at most about a million of them.
      let cell = Math.max(1, Math.round(opts.size));
      while ((opts.w / cell) * (opts.h / cell) > 1.1e6) cell++;
      const gw = Math.max(2, Math.ceil(opts.w / cell));
      const gh = Math.max(2, Math.ceil(opts.h / cell));
      const sm = this._readSmall(art, style, gw, gh, opts);
      if (sm) {
        const mono = art.colorMode === 'mono';
        const pal = mono ? null : this.palBytes;
        const out = diffuse(sm, gw, gh, { algo: art.algo, palette: pal, n: mono ? 2 : this.palN, spread: art.spread, ink: hexRgb(art.ink), paper: hexRgb(art.paper), mono, source: art.colorMode === 'source', levels: Math.round(art.p1) });
        gl.bindTexture(gl.TEXTURE_2D, this.cpuTex);
        gl.pixelStorei(gl.UNPACK_ALIGNMENT, 1);
        gl.texImage2D(gl.TEXTURE_2D, 0, gl.RGBA8, gw, gh, 0, gl.RGBA, gl.UNSIGNED_BYTE, out);
        cpu = { gw, gh, cell };
      }
    }
    this._use(p);
    this._common(art, style, opts);
    if (style.prog === 'dither') {
      this._t('u_cpu', this.cpuTex);
      this._f('u_cpuInfo', cpu ? cpu.gw : 0, cpu ? cpu.gh : 0, cpu ? cpu.cell : 0, cpu ? 1 : 0);
      this._i('u_algo', Math.max(0, DITHER_ALGOS.findIndex((a) => a.value === art.algo)));
      this._f('u_spread', art.spread);
    }
    this._quad(target, opts.w, opts.h);
    this.last = { kind: 'plain' };
    return true;
  }

  /** The text styles: the page of cells is worked out first (one pixel a cell), then drawn. */
  _glyphs(art, style, target, opts) {
    const gl = this.gl;
    const gp = this._prog('grid');
    const dp = this._prog('glyph');
    if (!gp || !dp) return false;
    const { w, h, size } = opts;
    const set = charsetById(art.chars);
    const words = !!style.words && splitChars(art.text).filter((c) => c !== ' ').length > 0;
    const cellH = Math.max(3, Math.round(size));
    const cellW = Math.max(2, Math.round(cellH * art.aspect));
    const tileH = TILE_STEPS.find((s) => s >= cellH * 1.25) || TILE_STEPS[TILE_STEPS.length - 1];
    const typed = splitChars(art.text);
    const chars = words ? typed.filter((c) => c !== ' ') : set.id === 'custom' ? (typed.length ? typed : splitChars(' .:+#@')) : splitChars(set.chars);
    const key = JSON.stringify([words, chars.join(''), art.font, art.aspect, tileH, set.color && !words]);
    if (key !== this.keys.atlas) {
      this.keys.atlas = key;
      const color = !!set.color && !words;
      const atlas = buildAtlas({ chars, font: art.font, aspect: art.aspect, tileH, color, sort: !words && !set.byColor });
      this.atlas = atlas;
      gl.bindTexture(gl.TEXTURE_2D, this.atlasTex);
      gl.pixelStorei(gl.UNPACK_PREMULTIPLY_ALPHA_WEBGL, true);
      gl.texImage2D(gl.TEXTURE_2D, 0, gl.RGBA8, gl.RGBA, gl.UNSIGNED_BYTE, atlas.canvas);
      gl.pixelStorei(gl.UNPACK_PREMULTIPLY_ALPHA_WEBGL, false);
      gl.generateMipmap(gl.TEXTURE_2D);
      gl.bindTexture(gl.TEXTURE_2D, this.descTex);
      gl.texImage2D(gl.TEXTURE_2D, 0, gl.RGBA8, 160, 3, 0, gl.RGBA, gl.UNSIGNED_BYTE, atlas.desc);
      // Your own words: which glyph each letter of the text is.
      const seq = words ? chars.map((c) => atlas.chars.indexOf(c)).slice(0, 2048) : [];
      const bytes = new Uint8Array(Math.max(1, seq.length));
      seq.forEach((v, i) => (bytes[i] = Math.max(0, v)));
      gl.bindTexture(gl.TEXTURE_2D, this.textTex);
      gl.pixelStorei(gl.UNPACK_ALIGNMENT, 1);
      gl.texImage2D(gl.TEXTURE_2D, 0, gl.R8, bytes.length, 1, 0, gl.RED, gl.UNSIGNED_BYTE, bytes);
      this.textN = seq.length;
    }
    const atlas = this.atlas;
    const gx = Math.max(1, Math.ceil(w / cellW));
    const gy = Math.max(1, Math.ceil(h / cellH));
    const offX = Math.floor((gx * cellW - w) / 2);
    const offY = Math.floor((gy * cellH - h) / 2);
    this._size(this.grid, gx, gy);
    const page = () => {
      this._f('u_grid', gx, gy);
      this._f('u_cell', cellW, cellH);
      this._f('u_off', offX, offY);
      this._i('u_textN', words ? this.textN : 0);
    };
    this._use(gp);
    this._common(art, style, opts);
    page();
    this._t('u_desc', this.descTex);
    this._i('u_n', atlas.n);
    this._f('u_g', set.byColor && !words ? -1 : art.match, art.edges, art.scatter, art.cover);
    this._i('u_edgeBase', atlas.edgeBase);
    this._t('u_text', this.textTex);
    this._quad(this.grid, gx, gy);
    this._use(dp);
    this._common(art, style, opts);
    page();
    this._t('u_gridTex', this.grid.tex);
    this._t('u_atlas', this.atlasTex);
    this._f('u_atlasInfo', atlas.cols, atlas.rows, atlas.color ? 1 : 0);
    this._quad(target, w, h);
    this.last = { kind: 'glyph', gx, gy, atlas, words };
    return true;
  }

  /**
   * The page of the last text style drawn, as real characters: { cols, rows, lines } (and each
   * cell's color, rows × cols × 3 bytes, when `colors` is asked for). null for other styles.
   */
  text({ colors = false } = {}) {
    const gl = this.gl;
    const L = this.last;
    if (!L || L.kind !== 'glyph' || gl.isContextLost()) return null;
    const { gx, gy, atlas } = L;
    const data = new Uint8Array(gx * gy * 4);
    gl.bindFramebuffer(gl.FRAMEBUFFER, this.grid.fbo);
    gl.readPixels(0, 0, gx, gy, gl.RGBA, gl.UNSIGNED_BYTE, data);
    const edge = atlas.edgeBase;
    const lines = [];
    for (let y = 0; y < gy; y++) {
      let s = '';
      const row = gy - 1 - y;
      for (let x = 0; x < gx; x++) {
        const k = (row * gx + x) * 4;
        const gi = data[k];
        const shown = data[k + 3] > 100;
        const ch = !shown ? ' ' : edge >= 0 && gi >= edge ? EDGE_GLYPHS[gi - edge] || ' ' : atlas.chars[gi] || ' ';
        s += ch;
      }
      lines.push(s.replace(/\s+$/, ''));
    }
    let rgb = null;
    if (colors) {
      const p = this._prog('small');
      if (p) {
        this._size(this.small, gx, gy);
        this._use(p);
        this._t('u_src', this.srcTex);
        this._f('u_res', gx, gy);
        this._f('u_tone', 0, 0, 0, 1);
        this._f('u_lv', 0, 1);
        this._f('u_p', Math.max(0, Math.log2(Math.max(this.srcW / gx, this.srcH / gy, 1))), 0, 0, 0);
        this._quad(this.small, gx, gy);
        const px = new Uint8Array(gx * gy * 4);
        gl.readPixels(0, 0, gx, gy, gl.RGBA, gl.UNSIGNED_BYTE, px);
        rgb = new Uint8Array(gx * gy * 3);
        for (let y = 0; y < gy; y++) for (let x = 0; x < gx; x++) {
          const k = ((gy - 1 - y) * gx + x) * 4;
          rgb.set([px[k], px[k + 1], px[k + 2]], (y * gx + x) * 3);
        }
      }
    }
    return { cols: gx, rows: gy, lines, rgb };
  }

  /** Give the graphics memory back (a thumbnail or export engine that is no longer needed). */
  dispose() {
    this.gl.getExtension('WEBGL_lose_context')?.loseContext();
  }
}
