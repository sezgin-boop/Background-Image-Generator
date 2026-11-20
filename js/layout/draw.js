// Layouts: drawing a page's elements (photos, text, shapes and icons) with the 2D canvas. The same
// code draws the editor's overlay, the thumbnails and every export, so what you see is what you get.

import { FONTS, getAsset, loadFont } from '../layers.js';
import { resolveTokens } from './doc.js';
import { isVideo, videoFrame, videosReady } from './media.js';
import { HAS_FILTER, needsWork, adjustedPicture, drawSoftened } from './soft-filter.js';
import { animAt } from './anim.js';
import { propsAt } from './prop-keys.js';
import { insidePts } from './collage-geo.js';
import { hexToRgb, rgbToHex } from '../color.js';

const DEG = Math.PI / 180;
/** Device pixels per page pixel (shadows and filters are measured on the screen, not the page). */
const pxScale = (ctx) => {
  const t = ctx.getTransform();
  return Math.hypot(t.a, t.b) || 1;
};
let measureCtx = null;
const mctx = () => (measureCtx ||= document.createElement('canvas').getContext('2d'));
const HAS_SPACING = typeof CanvasRenderingContext2D !== 'undefined' && 'letterSpacing' in CanvasRenderingContext2D.prototype;

// ---------------------------------------------------------------- pictures

/**
 * Names for the placeholders templates start with (sample:<name>; drawn plain black until you put
 * a photo in). The pictures of the same names in samples/ are the home page's and older layouts'.
 */
export const SAMPLES = ['blue-ridge', 'sunset-glow', 'city-dusk', 'blue-sky', 'garden-wash', 'champagne-drape', 'clay-pair', 'chrome-pill', 'ocean-calm', 'misty-mountains', 'olive-grove', 'soft-pastel'];

/**
 * The picture for a photo element's src (an uploaded asset id), once it has loaded. A template's
 * placeholder (sample:<name>) has none: it is drawn as a plain black frame waiting for your photo.
 */
export function photoImage(src) {
  if (!src || src.startsWith('sample:')) return null;
  const a = getAsset(src);
  return a && a.ready ? a.img : null;
}

/** Resolves when every picture (and video) on these pages has loaded (or failed). */
export function picturesReady(pages) {
  const ps = [videosReady(pages)];
  for (const p of pages) {
    for (const el of p.elements) {
      if (el.type !== 'photo' || !el.src || isVideo(el.src)) continue;
      photoImage(el.src);
      const a = getAsset(el.src);
      if (a && !a.ready) ps.push(a.promise);
    }
  }
  return Promise.all(ps);
}

/** Resolves when the fonts every text on these pages uses have loaded. */
export function fontsReadyFor(pages) {
  const ps = [];
  for (const p of pages) for (const el of p.elements) if (el.type === 'text') ps.push(loadFont(el.font, el.weight, el.italic));
  return Promise.all(ps);
}

// ---------------------------------------------------------------- text

export const fontOf = (id) => FONTS.find((f) => f.id === id) || FONTS[0];

export function fontCss(el, px = el.size) {
  return `${el.italic ? 'italic ' : ''}${Math.round(el.weight || 400)} ${px}px ${fontOf(el.font).css}`;
}

/** Width of a line of text with letter spacing (without the spacing after the last letter). */
function lineWidth(ctx, s, spacing) {
  if (!s) return 0;
  if (HAS_SPACING) {
    ctx.letterSpacing = `${spacing}px`;
    return ctx.measureText(s).width - (spacing ? spacing : 0);
  }
  return ctx.measureText(s).width + spacing * Math.max(0, [...s].length - 1);
}

/** Padding around text: a box or line highlight adds some, plain text none. */
export function textPad(el) {
  if (el.bgMode === 'box') return { x: el.bgPad * el.size, y: el.bgPad * el.size * 0.75 };
  if (el.bgMode === 'line') return { x: el.bgPad * el.size, y: el.bgPad * el.size * 0.3 };
  return { x: 0, y: 0 };
}

/**
 * Break a text element into lines that fit its width. Returns the lines (with their widths), the
 * line height, the height of the whole element and the font's ascent and descent.
 */
export function layoutText(el, ctx = {}) {
  const m = mctx();
  m.font = fontCss(el);
  const spacing = (el.spacing || 0) * el.size;
  const pad = textPad(el);
  const maxW = Math.max(el.size * 0.6, el.w - pad.x * 2);
  let text = resolveTokens(el.text, ctx);
  if (el.upper) text = text.toUpperCase();
  const lines = [];
  for (const para of text.split('\n')) {
    const words = para.split(/(\s+)/);
    let cur = '';
    for (const w of words) {
      if (!w) continue;
      const next = cur + w;
      if (!cur || lineWidth(m, next.trimEnd(), spacing) <= maxW) {
        cur = next;
        continue;
      }
      lines.push(cur.trimEnd());
      cur = /^\s+$/.test(w) ? '' : w;
      // A word too long for the line on its own is broken into pieces.
      while (lineWidth(m, cur, spacing) > maxW && cur.length > 1) {
        let i = cur.length - 1;
        while (i > 1 && lineWidth(m, cur.slice(0, i), spacing) > maxW) i--;
        lines.push(cur.slice(0, i));
        cur = cur.slice(i);
      }
    }
    lines.push(cur.trimEnd());
  }
  const metrics = m.measureText('Hg');
  const asc = metrics.fontBoundingBoxAscent ?? el.size * 0.8;
  const desc = metrics.fontBoundingBoxDescent ?? el.size * 0.22;
  const lineH = el.size * (el.lineHeight || 1.15);
  const out = lines.map((s) => ({ text: s, w: lineWidth(m, s, spacing) }));
  if (HAS_SPACING) m.letterSpacing = '0px';
  return { lines: out, lineH, asc, desc, pad, spacing, height: out.length * lineH + pad.y * 2 };
}

/**
 * Fit a text element to its text: its height always (keeping its top, middle or bottom in place),
 * and its width too for labels that hug their text (keeping the side it is aligned to in place).
 * Returns true when the box changed.
 */
export function fitText(el, ctx) {
  let changed = false;
  if (el.hug) {
    const L = layoutText({ ...el, w: 1e5 }, ctx);
    const wNew = Math.max(el.size * 0.5, Math.max(...L.lines.map((l) => l.w)) + L.pad.x * 2 + 1);
    if (Math.abs(wNew - el.w) > 0.5) {
      if (el.align === 'right') el.x += el.w - wNew;
      else if (el.align !== 'left') el.x += (el.w - wNew) / 2;
      el.w = wNew;
      changed = true;
    }
  }
  const hNew = Math.max(1, layoutText(el, ctx).height);
  if (Math.abs(hNew - el.h) < 0.01) return changed;
  if (el.anchor === 'bottom') el.y += el.h - hNew;
  else if (el.anchor === 'middle') el.y += (el.h - hNew) / 2;
  el.h = hNew;
  return true;
}

/** How text is painted: filled, outlined, or both (the outline around the letters, under the fill). */
let paintMode = 1;
function paintText(ctx, s, x, y) {
  if (paintMode & 2) ctx.strokeText(s, x, y);
  if (paintMode & 1) ctx.fillText(s, x, y);
}

function drawTextLine(ctx, s, x, y, spacing) {
  if (!spacing || HAS_SPACING) {
    paintText(ctx, s, x, y);
    return;
  }
  let cx = x;
  for (const ch of s) {
    paintText(ctx, ch, cx, y);
    cx += ctx.measureText(ch).width + spacing;
  }
}

/** A weekday label (el.day) lights up on its own day: its box shows and its letters turn dayInk. */
function todayLook(el, now = new Date()) {
  const on = el.day === now.getDay();
  return { ...el, bgOpacity: on ? el.bgOpacity ?? 1 : 0, color: on ? el.dayInk || '#15151a' : el.color };
}

function drawText(ctx, el, tctx, A = null) {
  if (el.day != null) el = todayLook(el, tctx?.now);
  const L = layoutText(el, tctx);
  const { pad, lineH, spacing } = L;
  ctx.font = fontCss(el);
  if (HAS_SPACING) ctx.letterSpacing = `${spacing}px`;
  ctx.textBaseline = 'alphabetic';
  ctx.textAlign = 'left';
  const innerW = el.w - pad.x * 2;
  const lineX = (w) => pad.x + (el.align === 'left' ? 0 : el.align === 'right' ? innerW - w : (innerW - w) / 2);
  const radius = (el.bgRadius || 0) * el.size;
  // A slant leans the letters (like italic, for any font) and their box, around the box's middle.
  if (el.slant) {
    const t = Math.tan((Math.max(-30, Math.min(30, el.slant)) * Math.PI) / 180);
    ctx.transform(1, 0, -t, 1, (t * L.height) / 2, 0);
  }
  if (el.bgMode === 'box') {
    ctx.save();
    ctx.globalAlpha *= el.bgOpacity ?? 1;
    ctx.fillStyle = el.bg;
    roundRect(ctx, 0, 0, el.w, L.height, radius);
    ctx.fill();
    ctx.restore();
  } else if (el.bgMode === 'line') {
    ctx.save();
    ctx.globalAlpha *= el.bgOpacity ?? 1;
    ctx.fillStyle = el.bg;
    L.lines.forEach((ln, i) => {
      if (!ln.text) return;
      const x = lineX(ln.w) - pad.x;
      const y = pad.y + i * lineH - pad.y;
      roundRect(ctx, x, y, ln.w + pad.x * 2, lineH + pad.y * 2, Math.min(radius, (lineH + pad.y * 2) / 2));
      ctx.fill();
    });
    ctx.restore();
  }
  const base = (i) => pad.y + i * lineH + lineH / 2 + (L.asc - L.desc) / 2;
  const reveal = A ? A.reveal : 1;
  let pass = () => L.lines.forEach((ln, i) => drawTextLine(ctx, ln.text, lineX(ln.w), base(i), spacing));
  if (reveal < 1 && A.words) {
    // Word by word: each word rises in and fades up, in reading order.
    const words = [];
    L.lines.forEach((ln, i) => {
      let at = 0;
      for (const w of ln.text.split(' ')) {
        if (w) words.push({ i, pre: ln.text.slice(0, at), w, lw: ln.w });
        at += w.length + 1;
      }
    });
    const n = reveal * words.length;
    pass = () => words.forEach((wd, j) => {
      const p = Math.max(0, Math.min(1, n - j));
      if (p <= 0) return;
      ctx.save();
      ctx.globalAlpha *= p;
      drawTextLine(ctx, wd.w, lineX(wd.lw) + (wd.pre ? ctx.measureText(wd.pre).width + (HAS_SPACING ? 0 : spacing * wd.pre.length) : 0), base(wd.i) + (1 - p) ** 3 * el.size * 0.35, spacing);
      ctx.restore();
    });
  } else if (reveal < 1) {
    // Typewriter: letters appear in order; the lines keep their places.
    const total = L.lines.reduce((sum, ln) => sum + ln.text.length, 0);
    const shown = Math.floor(total * reveal);
    pass = () => {
      let left = shown;
      L.lines.forEach((ln, i) => {
        if (left <= 0) return;
        drawTextLine(ctx, ln.text.slice(0, left), lineX(ln.w), base(i), spacing);
        left -= ln.text.length;
      });
    };
  }
  ctx.fillStyle = el.color;
  // An outline (a share of the size): around filled letters it sits outside them; hollow letters
  // are the outline alone, in the text color.
  const ol = Math.max(el.outline || 0, el.hollow ? 0.02 : 0) * el.size;
  paintMode = el.hollow ? 2 : ol > 0 ? 3 : 1;
  if (ol > 0) {
    ctx.lineJoin = 'round';
    ctx.miterLimit = 2;
    ctx.lineWidth = el.hollow ? ol : ol * 2;
    ctx.strokeStyle = el.hollow ? el.color : el.outlineColor || '#000000';
  }
  if (el.depth > 0 || el.cast > 0) drawDepth(ctx, el, pass);
  if (el.glow > 0) {
    ctx.save();
    ctx.shadowColor = el.glowColor || el.color;
    ctx.shadowBlur = el.glow * el.size * 0.6 * pxScale(ctx);
    pass();
    pass();
    ctx.restore();
  }
  if (el.shadow > 0) {
    const k = pxScale(ctx);
    ctx.save();
    ctx.shadowColor = `rgba(0, 0, 0, ${0.2 + 0.4 * el.shadow})`;
    ctx.shadowBlur = el.size * 0.35 * el.shadow * k;
    ctx.shadowOffsetY = el.size * 0.06 * el.shadow * k;
    pass();
    ctx.restore();
  } else if (!(el.glow > 0)) pass();
  // Struck through: a line across each line of text, through the middle of its small letters.
  if (el.strike && (!A || A.reveal >= 1)) {
    ctx.save();
    ctx.fillStyle = el.strikeColor || el.color;
    const th = Math.max(1, el.size * 0.06);
    L.lines.forEach((ln, i) => {
      if (ln.text) ctx.fillRect(lineX(ln.w) - el.size * 0.05, base(i) - L.asc * 0.3 - th / 2, ln.w + el.size * 0.1, th);
    });
    ctx.restore();
  }
  paintMode = 1;
  if (HAS_SPACING) ctx.letterSpacing = '0px';
}

/** The sides of 3D letters when they have no color of their own: the text color in shade. */
export function sideColor(color) {
  return rgbToHex(hexToRgb(color || '#ffffff').map((v) => v * 0.5));
}

/**
 * 3D letters standing off the page, like letters mounted on a wall: their shadow on it (close and
 * crisp where they meet it, long and soft farther out), then their sides, stacked away from the
 * light. The shadows fall the same way on the page however the text is turned.
 */
function drawDepth(ctx, el, pass) {
  const k = pxScale(ctx);
  const m = ctx.getTransform();
  const inv = m.inverse();
  // A shift on the screen as a shift in the text's own (turned, slanted) space.
  const local = (x, y) => [inv.a * x + inv.c * y, inv.b * x + inv.d * y];
  const a = (el.shadowAngle ?? 50) * DEG;
  const dx = Math.cos(a) * k;
  const dy = Math.sin(a) * k;
  const depth = Math.min(1, el.depth || 0) * 0.12 * el.size;
  if (el.cast > 0) {
    const cast = Math.min(1, el.cast);
    const dist = Math.min(1, Math.max(0, el.castDist ?? 0.5));
    const rgb = hexToRgb(el.castColor || '#000000').map((v) => Math.round(v * 255)).join(', ');
    // The letters go far off the canvas and only their shadow lands (shadows ignore the transform).
    const far = (ctx.canvas.width + ctx.canvas.height) * 2 + (el.w + el.h) * k;
    const [ox, oy] = local(-far, 0);
    const layers = [
      [depth + el.size * 0.012, el.size * 0.02 + depth * 0.6, 0.5],
      [depth + el.size * (0.03 + 0.3 * dist), el.size * (0.04 + 0.22 * dist), 0.32],
    ];
    for (const [off, blur, alpha] of layers) {
      ctx.save();
      ctx.fillStyle = ctx.strokeStyle = '#000000';
      ctx.shadowColor = `rgba(${rgb}, ${alpha * cast})`;
      ctx.shadowBlur = blur * k;
      ctx.shadowOffsetX = far + dx * off;
      ctx.shadowOffsetY = dy * off;
      ctx.translate(ox, oy);
      pass();
      ctx.restore();
    }
  }
  if (depth > 0) {
    // One layer per screen pixel of depth, darker the deeper it is.
    const n = Math.max(1, Math.min(64, Math.ceil(depth * k)));
    const side = hexToRgb(el.depthColor || sideColor(el.color));
    for (let i = n; i >= 1; i--) {
      const f = i / n;
      const [lx, ly] = local(dx * depth * f, dy * depth * f);
      ctx.save();
      ctx.fillStyle = ctx.strokeStyle = rgbToHex(side.map((v) => v * (1 - 0.35 * f)));
      ctx.translate(lx, ly);
      pass();
      ctx.restore();
    }
  }
}

// ---------------------------------------------------------------- shapes and frames

export function roundRect(ctx, x, y, w, h, r) {
  const rr = Math.max(0, Math.min(r || 0, w / 2, h / 2));
  ctx.beginPath();
  ctx.moveTo(x + rr, y);
  ctx.arcTo(x + w, y, x + w, y + h, rr);
  ctx.arcTo(x + w, y + h, x, y + h, rr);
  ctx.arcTo(x, y + h, x, y, rr);
  ctx.arcTo(x, y, x + w, y, rr);
  ctx.closePath();
}

function polygon(ctx, pts) {
  ctx.beginPath();
  pts.forEach(([x, y], i) => (i ? ctx.lineTo(x, y) : ctx.moveTo(x, y)));
  ctx.closePath();
}

function starPts(w, h, n, inner) {
  const pts = [];
  for (let i = 0; i < n * 2; i++) {
    const a = (i / (n * 2)) * Math.PI * 2 - Math.PI / 2;
    const r = i % 2 ? inner : 1;
    pts.push([w / 2 + Math.cos(a) * r * w / 2, h / 2 + Math.sin(a) * r * h / 2]);
  }
  return pts;
}

/** Trace the outline of a photo frame or a shape in the element's own box (0, 0, w, h). */
function tracePath(ctx, el) {
  const { w, h } = el;
  const kind = el.type === 'photo' ? el.shape : el.kind;
  switch (kind) {
    case 'circle':
    case 'ellipse':
      ctx.beginPath();
      ctx.ellipse(w / 2, h / 2, w / 2, h / 2, 0, 0, Math.PI * 2);
      break;
    case 'pill':
      roundRect(ctx, 0, 0, w, h, Math.min(w, h) / 2);
      break;
    case 'arch': {
      const r = Math.min(w / 2, h);
      ctx.beginPath();
      ctx.moveTo(0, h);
      ctx.lineTo(0, r);
      ctx.arc(w / 2, r, w / 2, Math.PI, 0);
      ctx.lineTo(w, h);
      ctx.closePath();
      break;
    }
    case 'triangle':
      polygon(ctx, [[w / 2, 0], [w, h], [0, h]]);
      break;
    case 'star':
      polygon(ctx, starPts(w, h, 5, 0.45));
      break;
    case 'burst':
      polygon(ctx, starPts(w, h, 16, 0.82));
      break;
    case 'heart':
      ctx.beginPath();
      ctx.moveTo(w / 2, h * 0.28);
      ctx.bezierCurveTo(w * 0.5, h * 0.05, 0, h * 0.02, 0, h * 0.36);
      ctx.bezierCurveTo(0, h * 0.62, w * 0.3, h * 0.78, w / 2, h);
      ctx.bezierCurveTo(w * 0.7, h * 0.78, w, h * 0.62, w, h * 0.36);
      ctx.bezierCurveTo(w, h * 0.02, w * 0.5, h * 0.05, w / 2, h * 0.28);
      ctx.closePath();
      break;
    case 'arrow': {
      const t = h * 0.26;
      const head = Math.min(w * 0.45, h * 0.9);
      polygon(ctx, [[0, h / 2 - t / 2], [w - head, h / 2 - t / 2], [w - head, 0], [w, h / 2], [w - head, h], [w - head, h / 2 + t / 2], [0, h / 2 + t / 2]]);
      break;
    }
    case 'line':
      roundRect(ctx, 0, 0, w, h, h / 2);
      break;
    case 'film':
      traceFilm(ctx, w, h, el.radius || 0, !!el.seam);
      break;
    case 'stamp': {
      // A postage stamp: little round bites all along the edges.
      const r = Math.max(2, Math.min(w, h) * 0.022);
      const nx = Math.max(3, Math.round(w / (r * 3.4)));
      const ny = Math.max(3, Math.round(h / (r * 3.4)));
      const sx = w / nx;
      const sy = h / ny;
      ctx.beginPath();
      ctx.moveTo(0, 0);
      for (let i = 0; i < nx; i++) {
        ctx.lineTo((i + 0.5) * sx - r, 0);
        ctx.arc((i + 0.5) * sx, 0, r, Math.PI, 0, true);
      }
      ctx.lineTo(w, 0);
      for (let j = 0; j < ny; j++) {
        ctx.lineTo(w, (j + 0.5) * sy - r);
        ctx.arc(w, (j + 0.5) * sy, r, -Math.PI / 2, Math.PI / 2, true);
      }
      ctx.lineTo(w, h);
      for (let i = 0; i < nx; i++) {
        ctx.lineTo(w - (i + 0.5) * sx + r, h);
        ctx.arc(w - (i + 0.5) * sx, h, r, 0, Math.PI, true);
      }
      ctx.lineTo(0, h);
      for (let j = 0; j < ny; j++) {
        ctx.lineTo(0, h - (j + 0.5) * sy + r);
        ctx.arc(0, h - (j + 0.5) * sy, r, Math.PI / 2, -Math.PI / 2, true);
      }
      ctx.closePath();
      break;
    }
    case 'poly':
      // A frame of any outline (slanted, wavy, around a shape): points as shares of the box, and
      // holes (a shape in the middle of the frame) cut out of it.
      if (Array.isArray(el.pts) && el.pts.length > 2) {
        polygon(ctx, el.pts.map(([x, y]) => [x * w, y * h]));
        if (Array.isArray(el.holes)) {
          const turn = (r) => r.reduce((s, p, i) => s + p[0] * r[(i + 1) % r.length][1] - r[(i + 1) % r.length][0] * p[1], 0);
          const dir = turn(el.pts) > 0;
          for (const hole of el.holes) {
            if (!Array.isArray(hole) || hole.length < 3) continue;
            // Traced the other way round from the outline, so it is left open.
            const ring = (turn(hole) > 0) === dir ? hole.slice().reverse() : hole;
            ring.forEach(([x, y], i) => (i ? ctx.lineTo(x * w, y * h) : ctx.moveTo(x * w, y * h)));
            ctx.closePath();
          }
        }
      } else roundRect(ctx, 0, 0, w, h, 0);
      break;
    case 'tape': {
      // Washi tape: torn, zigzag ends on the short sides.
      const across = w >= h;
      const L = across ? w : h;
      const S = across ? h : w;
      const n = Math.max(3, Math.round(S / (S * 0.18)));
      const d = Math.min(L * 0.08, S * 0.12);
      const pts = [];
      for (let i = 0; i <= n; i++) pts.push([i % 2 ? d : 0, (i / n) * S]);
      for (let i = n; i >= 0; i--) pts.push([L - (i % 2 ? d : 0), (i / n) * S]);
      polygon(ctx, across ? pts : pts.map(([a, b]) => [b, a]));
      break;
    }
    default:
      roundRect(ctx, 0, 0, w, h, el.radius || 0);
  }
}

/**
 * A strip of film: the strip, with sprocket holes along both long edges (traced the other way
 * round, so filling leaves them open and the background shows through).
 */
/**
 * A strip of film: holes along both edges. `seam`: a piece of a strip running on across the pages of
 * a seamless carousel, its holes half a step in from each end, so pieces as long as a whole number
 * of steps meet with the holes evenly spaced across the join.
 */
function traceFilm(ctx, w, h, radius, seam = false) {
  roundRect(ctx, 0, 0, w, h, radius);
  const across = w >= h;
  const L = across ? w : h;
  const S = across ? h : w;
  const hs = S * 0.075; // hole size across the strip
  const hl = S * 0.1; // hole size along it
  const step = S * 0.19;
  const n = seam ? Math.max(1, Math.floor(L / step + 1e-6)) : Math.max(1, Math.floor((L - step * 0.5) / step));
  const start = seam ? (step - hl) / 2 : (L - (n - 1) * step - hl) / 2;
  const edge = S * 0.045;
  const hole = (a, b, la, lb) => {
    const [x, y, ww, hh] = across ? [a, b, la, lb] : [b, a, lb, la];
    const r = Math.min(ww, hh) * 0.28;
    ctx.moveTo(x + r, y);
    ctx.arcTo(x, y, x, y + r, r);
    ctx.arcTo(x, y + hh, x + r, y + hh, r);
    ctx.arcTo(x + ww, y + hh, x + ww, y + hh - r, r);
    ctx.arcTo(x + ww, y, x + ww - r, y, r);
    ctx.closePath();
  };
  for (let i = 0; i < n; i++) {
    const a = start + i * step;
    hole(a, edge, hl, hs);
    hole(a, S - edge - hs, hl, hs);
  }
}

/** A color with an alpha, as rgba() (hex colors only; anything else is used as it is). */
export function withAlpha(hex, a = 1) {
  const m = /^#?([0-9a-f]{6})$/i.exec(hex || '');
  if (!m || a >= 1) return hex;
  const n = parseInt(m[1], 16);
  return `rgba(${n >> 16}, ${(n >> 8) & 255}, ${n & 255}, ${Math.max(0, a)})`;
}

/** Solid or two-color linear fill. angle 180 runs top to bottom, 90 left to right. */
function fillStyleFor(ctx, el) {
  if (!el.fill2) return withAlpha(el.fill, el.alpha1 ?? 1);
  const a = ((el.angle ?? 180) - 90) * DEG;
  const cx = el.w / 2;
  const cy = el.h / 2;
  const len = (Math.abs(Math.cos(a)) * el.w + Math.abs(Math.sin(a)) * el.h) / 2;
  const g = ctx.createLinearGradient(cx - Math.cos(a) * len, cy - Math.sin(a) * len, cx + Math.cos(a) * len, cy + Math.sin(a) * len);
  g.addColorStop(0, withAlpha(el.fill, el.alpha1 ?? 1));
  g.addColorStop(1, withAlpha(el.fill2, el.alpha2 ?? 1));
  return g;
}

function shadowOn(ctx, amount, color = '0, 0, 0') {
  const k = pxScale(ctx);
  ctx.shadowColor = `rgba(${color}, ${0.16 + 0.3 * amount})`;
  ctx.shadowBlur = 70 * amount * k;
  ctx.shadowOffsetY = 26 * amount * k;
}

function drawShape(ctx, el) {
  if (el.blur > 0 && !HAS_FILTER) {
    // No canvas filters here (Safari): softened on the pixels, and kept for the next draw.
    const { x, y, rot, id, anim, opacity, name, locked, hidden, role, ...look } = el;
    void x; void y; void rot; void id; void anim; void opacity; void name; void locked; void hidden; void role;
    drawSoftened(ctx, el.w, el.h, el.blur, (c) => shapeBody(c, { ...el, blur: 0 }), { key: `shape:${JSON.stringify(look)}`, pad: el.shadow > 0 ? 90 * el.shadow : 0 });
    return;
  }
  shapeBody(ctx, el);
}

function shapeBody(ctx, el) {
  ctx.save();
  if (el.blur > 0) ctx.filter = `blur(${el.blur * pxScale(ctx)}px)`;
  if (el.shadow > 0) shadowOn(ctx, el.shadow);
  tracePath(ctx, el);
  if (el.fill && el.fill !== 'none') {
    ctx.fillStyle = fillStyleFor(ctx, el);
    ctx.fill();
  }
  if (el.stroke > 0) {
    ctx.shadowColor = 'transparent';
    ctx.lineWidth = el.stroke;
    ctx.strokeStyle = el.strokeColor;
    ctx.stroke();
  }
  ctx.restore();
}

// ---------------------------------------------------------------- photos

function photoFilter(el, k, extraBlur = 0) {
  const f = [];
  if (el.bright) f.push(`brightness(${1 + el.bright})`);
  if (el.contrast) f.push(`contrast(${1 + el.contrast})`);
  if (el.sat) f.push(`saturate(${Math.max(0, 1 + el.sat)})`);
  if (el.hue) f.push(`hue-rotate(${el.hue}deg)`);
  if (el.bw) f.push('grayscale(1)');
  if (el.blur > 0 || extraBlur > 0) f.push(`blur(${(el.blur || 0) * k + extraBlur}px)`);
  return f.join(' ') || 'none';
}

// Film grain: one tile of noise, made once, laid over photos (overlay).
let grainTile = null;
function grainPattern(ctx) {
  if (!grainTile) {
    grainTile = document.createElement('canvas');
    grainTile.width = grainTile.height = 192;
    const x = grainTile.getContext('2d');
    const d = x.createImageData(192, 192);
    for (let i = 0; i < d.data.length; i += 4) {
      const v = Math.random() * 255;
      d.data[i] = d.data[i + 1] = d.data[i + 2] = v;
      d.data[i + 3] = 255;
    }
    x.putImageData(d, 0, 0);
  }
  return ctx.createPattern(grainTile, 'repeat');
}

/** A photo's matte fade, darker edges and grain, over the picture (inside its frame). */
function photoFinish(ctx, el) {
  const { w, h } = el;
  if (el.fade > 0) {
    // The darkest parts lifted to a soft gray, as a faded print.
    ctx.save();
    ctx.globalCompositeOperation = 'lighten';
    const g = Math.round(el.fade * 92);
    ctx.fillStyle = `rgb(${g}, ${g}, ${Math.min(255, g + 6)})`;
    ctx.fillRect(0, 0, w, h);
    ctx.restore();
  }
  if (el.vignette > 0) {
    ctx.save();
    const r = Math.hypot(w, h) / 2;
    const v = ctx.createRadialGradient(w / 2, h / 2, r * 0.3, w / 2, h / 2, r);
    v.addColorStop(0, 'rgba(0, 0, 0, 0)');
    v.addColorStop(1, `rgba(0, 0, 0, ${Math.min(0.9, el.vignette * 0.85)})`);
    ctx.fillStyle = v;
    ctx.fillRect(0, 0, w, h);
    ctx.restore();
  }
  if (el.grain > 0) {
    const pat = grainPattern(ctx);
    if (pat) {
      // Grains about 1.6 page pixels wide, so a picture and its export look the same.
      pat.setTransform?.(new DOMMatrix().scale(1.6));
      ctx.save();
      ctx.globalCompositeOperation = 'overlay';
      ctx.globalAlpha *= Math.min(1, el.grain * 0.55);
      ctx.fillStyle = pat;
      ctx.fillRect(0, 0, w, h);
      ctx.restore();
    }
  }
}

/** Where a photo goes: plain black (a photo on its way, a template's placeholder or an empty frame). */
export const PLACEHOLDER = '#000000';

function drawPlaceholder(ctx, el, { outline = false, editor = false, mock = false } = {}) {
  const { w, h } = el;
  if (mock) {
    // Template pages on the site: a soft grey with a glow, and "Your photo", so a picture of a
    // template reads as one waiting for your photos.
    const g = ctx.createLinearGradient(0, 0, w, h);
    g.addColorStop(0, '#565664');
    g.addColorStop(1, '#25252e');
    ctx.fillStyle = g;
    ctx.fillRect(0, 0, w, h);
    const r = ctx.createRadialGradient(w * 0.28, h * 0.22, 0, w * 0.28, h * 0.22, Math.max(w, h) * 0.75);
    r.addColorStop(0, 'rgba(255, 255, 255, 0.16)');
    r.addColorStop(1, 'rgba(255, 255, 255, 0)');
    ctx.fillStyle = r;
    ctx.fillRect(0, 0, w, h);
  } else {
    ctx.fillStyle = PLACEHOLDER;
    ctx.fillRect(0, 0, w, h);
  }
  // On screen (the board, template tiles, previews) a faint edge, so a frame shows on a dark background.
  if (outline && !mock) {
    ctx.save();
    ctx.lineWidth = 3 / pxScale(ctx); // half of it inside the frame
    ctx.strokeStyle = 'rgba(255, 255, 255, 0.3)';
    ctx.stroke();
    ctx.restore();
  }
  if (!editor && !mock) return;
  // An image icon and "Add photo" (or "Your photo") in the middle.
  const [mx, my, room] = frameMiddle(el);
  // As big as the frame allows (a shaped frame: as the room around its label point).
  const s = Math.min(Math.min(w, h) * (mock ? 0.13 : 0.16), room * 0.42);
  if (s < 10) return;
  const ink = mock ? 'rgba(255, 255, 255, 0.72)' : 'rgba(255, 255, 255, 0.92)';
  ctx.save();
  ctx.translate(mx * w, my * h - (Math.min(w, h) > 180 ? s * 0.35 : 0));
  ctx.strokeStyle = ink;
  ctx.fillStyle = ink;
  ctx.lineWidth = Math.max(2, s * 0.08);
  ctx.lineJoin = 'round';
  roundRect(ctx, -s, -s * 0.78, s * 2, s * 1.56, s * 0.22);
  ctx.stroke();
  ctx.beginPath();
  ctx.arc(-s * 0.42, -s * 0.28, s * 0.17, 0, Math.PI * 2);
  ctx.fill();
  ctx.beginPath();
  ctx.moveTo(-s * 0.85, s * 0.58);
  ctx.lineTo(-s * 0.2, -s * 0.02);
  ctx.lineTo(s * 0.2, s * 0.32);
  ctx.lineTo(s * 0.48, s * 0.08);
  ctx.lineTo(s * 0.85, s * 0.58);
  ctx.stroke();
  if (Math.min(w, h) > 180) {
    ctx.font = `600 ${Math.max(14, s * 0.42)}px ui-sans-serif, system-ui, sans-serif`;
    ctx.textAlign = 'center';
    ctx.fillText(mock ? 'Your photo' : 'Add photo', 0, s * 1.55);
  }
  ctx.restore();
}

const isSample = (src) => typeof src === 'string' && src.startsWith('sample:');
const PILL_FONT = (fs) => `600 ${fs}px ui-sans-serif, system-ui, -apple-system, "Segoe UI", sans-serif`;

const UPLOAD = 'Upload your photo';
/** Canvas pixels per CSS pixel, where a caller doesn't say (canvases drawn at the screen's). */
const screenRatio = () => (typeof devicePixelRatio !== 'undefined' && devicePixelRatio) || 1;

/**
 * Where a placeholder's "Upload your photo" label sits, in the frame's own coordinates, sized for
 * the screen (k: canvas pixels per page pixel; ratio: canvas pixels per CSS pixel). Just an icon
 * where the frame is small; null where even that would not fit.
 */
const MIDDLES = new WeakMap();

/**
 * Where a frame's label goes (shares of its box): the middle, or for a slanted or shaped collage
 * frame the point inside it farthest from its edges (its box's middle may be outside it, or in a
 * shape cut out of it).
 */
export function frameMiddle(el) {
  if (!(el.shape === 'poly' && Array.isArray(el.pts) && el.pts.length > 2)) return [0.5, 0.5, Math.min(el.w, el.h) / 2];
  if (MIDDLES.has(el.pts)) return MIDDLES.get(el.pts);
  const rings = [el.pts, ...(Array.isArray(el.holes) ? el.holes : [])].map((r) => r.map(([x, y]) => [x * el.w, y * el.h]));
  const edgeDist = (x, y) => {
    let d = Infinity;
    for (const r of rings) {
      for (let i = 0; i < r.length; i++) {
        const [ax, ay] = r[i];
        const [bx, by] = r[(i + 1) % r.length];
        const dx = bx - ax;
        const dy = by - ay;
        const t = Math.max(0, Math.min(1, ((x - ax) * dx + (y - ay) * dy) / (dx * dx + dy * dy || 1)));
        d = Math.min(d, Math.hypot(x - ax - t * dx, y - ay - t * dy));
      }
    }
    return d;
  };
  let best = [0.5, 0.5, Math.min(el.w, el.h) / 2];
  let bestD = -Infinity;
  const N = 12;
  for (let i = 0; i < N; i++) {
    for (let j = 0; j < N; j++) {
      const fx = (i + 0.5) / N;
      const fy = (j + 0.5) / N;
      if (!insidePts(el.pts, el.holes, fx, fy)) continue;
      // A little pull to the middle, so a frame that is the same all along keeps its label centered.
      const d = edgeDist(fx * el.w, fy * el.h) - Math.hypot(fx - 0.5, fy - 0.5) * Math.min(el.w, el.h) * 0.08;
      if (d > bestD) {
        bestD = d;
        best = [fx, fy, edgeDist(fx * el.w, fy * el.h)];
      }
    }
  }
  MIDDLES.set(el.pts, best);
  return best;
}

export function uploadPill(el, k, ratio = screenRatio()) {
  if (!isSample(el.src)) return null;
  const css = k / ratio; // CSS pixels per page pixel
  const fs = 12.5 / css;
  const h = fs * 2.3;
  const m = mctx();
  m.font = PILL_FONT(fs);
  const w = h * 0.95 + m.measureText(UPLOAD).width + h * 0.5;
  const [mx, my] = frameMiddle(el);
  const cx = Math.min(Math.max(mx * el.w, w / 2), el.w - w / 2);
  const cy = Math.min(Math.max(my * el.h, h / 2), el.h - h / 2);
  if (w <= el.w * 0.9 && h <= el.h * 0.5) return { kind: 'pill', x: cx - w / 2, y: cy - h / 2, w, h, fs };
  // Too narrow for the words on one line: the icon in a ring with the words under it.
  const fit = labelFit(el, css, true);
  if (fit?.lines) return { kind: 'stack', x: mx * el.w - fit.w / 2 / css, y: my * el.h - fit.total / 2 / css, w: fit.w / css, h: fit.total / css, fit };
  if (h <= el.w * 0.7 && h <= el.h * 0.7) return { kind: 'icon', x: mx * el.w - h / 2, y: my * el.h - h / 2, w: h, h, fs };
  return null;
}

/** The arrow up out of a tray, centred on (cx, cy), about 2s across. */
function uploadGlyph(ctx, cx, cy, s) {
  ctx.beginPath();
  ctx.moveTo(cx, cy + s * 0.55);
  ctx.lineTo(cx, cy - s * 0.85);
  ctx.moveTo(cx - s * 0.55, cy - s * 0.3);
  ctx.lineTo(cx, cy - s * 0.85);
  ctx.lineTo(cx + s * 0.55, cy - s * 0.3);
  ctx.moveTo(cx - s * 0.95, cy + s * 0.35);
  ctx.lineTo(cx - s * 0.95, cy + s * 0.95);
  ctx.lineTo(cx + s * 0.95, cy + s * 0.95);
  ctx.lineTo(cx + s * 0.95, cy + s * 0.35);
  ctx.stroke();
}

/** The "Upload your photo" label on a frame that still holds a template's placeholder (on the board). */
function drawUploadPill(ctx, el, ratio) {
  const p = uploadPill(el, pxScale(ctx), ratio);
  if (!p) return;
  if (p.kind === 'stack') {
    drawLabelFit(ctx, el, p.fit, pxScale(ctx) / ratio);
    return;
  }
  const text = p.kind === 'pill';
  ctx.save();
  roundRect(ctx, p.x, p.y, p.w, p.h, p.h / 2);
  ctx.fillStyle = 'rgba(16, 16, 22, 0.68)';
  ctx.fill();
  ctx.lineWidth = p.fs * 0.08;
  ctx.strokeStyle = 'rgba(255, 255, 255, 0.4)';
  ctx.stroke();
  const s = p.fs * 0.5;
  const cx = text ? p.x + p.h * 0.62 : p.x + p.w / 2;
  const cy = p.y + p.h / 2;
  ctx.strokeStyle = '#ffffff';
  ctx.lineWidth = p.fs * 0.14;
  ctx.lineCap = 'round';
  ctx.lineJoin = 'round';
  uploadGlyph(ctx, cx, cy, s);
  if (text) {
    ctx.fillStyle = '#ffffff';
    ctx.font = PILL_FONT(p.fs);
    ctx.textAlign = 'left';
    ctx.textBaseline = 'middle';
    ctx.fillText(UPLOAD, p.x + p.h * 0.95, cy + p.fs * 0.04);
  }
  ctx.restore();
}

// Frames whose shape is full width at its middle (the words can run nearly edge to edge).
const BOXY = new Set([undefined, '', 'rect', 'rounded', 'pill', 'arch']);
const clamp = (v, lo, hi) => Math.min(hi, Math.max(lo, v));

/**
 * How "Upload your photo" fits a frame at this size on screen (css: CSS pixels per page pixel), as
 * an arrow in a ring with the words under it on one, two or three lines, or just the ring: sizes in
 * CSS pixels. Null where even the ring won't fit. `big`: on the board (bigger, for a finger).
 */
function labelFit(el, css, big = false) {
  const [mx, my, room] = frameMiddle(el);
  const boxy = BOXY.has(el.shape) && !(Array.isArray(el.pts) && el.pts.length > 2);
  const fw = el.w * css;
  const fh = el.h * css;
  const span = Math.min(fw, fh, room * 2 * css);
  const maxW = boxy ? fw * 0.86 : span * 0.72;
  const maxH = boxy ? fh * 0.86 : span * 0.72;
  const r = big ? clamp(span * 0.1, 13, 18) : clamp(span * 0.11, 7.5, 14);
  const fs = big ? clamp(span * 0.07, 11.5, 13) : clamp(span * 0.072, 8.5, 12.5);
  if (r * 2 > maxW * 0.6 || r * 2 > maxH * 0.6) return null; // (a tiny frame stays plain)
  const lh = fs * 1.22;
  const gap = fs * 0.55;
  const m = mctx();
  m.font = PILL_FONT(fs);
  const width = (ls) => Math.max(...ls.map((t) => m.measureText(t).width));
  const lines = [[UPLOAD], ['Upload your', 'photo'], ['Upload', 'your photo'], ['Upload', 'your', 'photo']]
    .find((ls) => width(ls) <= maxW && r * 2 + gap + ls.length * lh <= maxH) || null;
  const total = r * 2 + (lines ? gap + lines.length * lh : 0);
  return { mx, my, r, fs, lh, gap, lines, total, w: Math.max(r * 2, lines ? width(lines) : 0) };
}

/** Draw a labelFit: centred on its point in the frame, scaled from CSS pixels to the page's. */
function drawLabelFit(ctx, el, fit, css) {
  const { r, fs, lh, gap, lines, total } = fit;
  ctx.save();
  ctx.translate(fit.mx * el.w, fit.my * el.h);
  ctx.scale(1 / css, 1 / css);
  const top = -total / 2;
  ctx.beginPath();
  ctx.arc(0, top + r, r, 0, Math.PI * 2);
  ctx.fillStyle = 'rgba(255, 255, 255, 0.1)';
  ctx.fill();
  ctx.lineWidth = 1;
  ctx.strokeStyle = 'rgba(255, 255, 255, 0.5)';
  ctx.stroke();
  ctx.strokeStyle = 'rgba(255, 255, 255, 0.95)';
  ctx.lineWidth = Math.max(1.2, r * 0.13);
  ctx.lineCap = 'round';
  ctx.lineJoin = 'round';
  uploadGlyph(ctx, 0, top + r, r * 0.45);
  if (lines) {
    ctx.fillStyle = 'rgba(255, 255, 255, 0.92)';
    ctx.font = PILL_FONT(fs);
    ctx.textAlign = 'center';
    ctx.textBaseline = 'middle';
    lines.forEach((t, i) => ctx.fillText(t, 0, top + r * 2 + gap + lh * (i + 0.5)));
  }
  ctx.restore();
}

/**
 * "Upload your photo" on a frame still waiting for a photo, in pictures of pages (template cards,
 * the page strip), sized for the screen (ratio: canvas pixels per CSS pixel) so it reads however
 * small the picture is.
 */
function drawFrameLabel(ctx, el, ratio) {
  const css = pxScale(ctx) / ratio;
  const fit = labelFit(el, css);
  if (fit) drawLabelFit(ctx, el, fit, css);
}

// A picture in one color (a logo in white or black): made once per picture and color.
const monos = new WeakMap();
function monoImage(img, color) {
  let m = monos.get(img);
  if (!m) monos.set(img, (m = new Map()));
  if (!m.has(color)) {
    const c = document.createElement('canvas');
    c.width = img.naturalWidth || img.width;
    c.height = img.naturalHeight || img.height;
    const x = c.getContext('2d');
    x.drawImage(img, 0, 0);
    x.globalCompositeOperation = 'source-in';
    x.fillStyle = color;
    x.fillRect(0, 0, c.width, c.height);
    m.set(color, c);
  }
  return m.get(color);
}

function drawPhoto(ctx, el, opts) {
  let img = isVideo(el.src) ? videoFrame(el) : photoImage(el.src);
  if (img && el.mono && !isVideo(el.src)) img = monoImage(img, el.mono);
  const k = pxScale(ctx);
  ctx.save();
  if (el.shadow > 0 && (img || el.src)) {
    ctx.save();
    shadowOn(ctx, el.shadow);
    tracePath(ctx, el);
    ctx.fillStyle = '#202024';
    ctx.fill();
    ctx.restore();
  }
  tracePath(ctx, el);
  ctx.clip();
  if (img) {
    const iw = img.naturalWidth || img.videoWidth || img.width;
    const ih = img.naturalHeight || img.videoHeight || img.height;
    const cover = el.fit !== 'contain';
    const sc = (cover ? Math.max(el.w / iw, el.h / ih) : Math.min(el.w / iw, el.h / ih)) * Math.max(0.2, el.zoom || 1);
    const dw = iw * sc;
    const dh = ih * sc;
    const dx = cover ? (el.w - dw) * (el.fx ?? 0.5) : (el.w - dw) / 2;
    const dy = cover ? (el.h - dh) * (el.fy ?? 0.5) : (el.h - dh) / 2;
    ctx.save();
    if (HAS_FILTER) ctx.filter = photoFilter(el, k, opts.animBlur);
    else if (needsWork(el, opts.animBlur)) {
      // No canvas filters here (Safari): the adjustments are done on the picture's pixels.
      img = adjustedPicture(img, el, dw * k, dh * k, (el.blur || 0) * k + (opts.animBlur || 0), isVideo(el.src) ? String(img.currentTime ?? '') : '');
    }
    if (el.flipX) {
      ctx.translate(el.w, 0);
      ctx.scale(-1, 1);
    }
    ctx.drawImage(img, el.flipX ? el.w - dx - dw : dx, dy, dw, dh);
    ctx.restore();
    if (el.warmth) {
      ctx.save();
      ctx.globalCompositeOperation = 'soft-light';
      ctx.globalAlpha *= Math.min(1, Math.abs(el.warmth)) * 0.6;
      ctx.fillStyle = el.warmth > 0 ? '#ff8a2a' : '#2a7dff';
      ctx.fillRect(0, 0, el.w, el.h);
      ctx.restore();
    }
    if (el.tintAmount > 0) {
      ctx.save();
      ctx.globalCompositeOperation = 'color';
      ctx.globalAlpha *= el.tintAmount;
      ctx.fillStyle = el.tint;
      ctx.fillRect(0, 0, el.w, el.h);
      ctx.restore();
    }
    photoFinish(ctx, el);
  } else {
    drawPlaceholder(ctx, el, { outline: opts.editor || opts.frames, editor: opts.editor && !el.src, mock: opts.mock }); // a picture on its way: no "Add photo"
    if (opts.labels && !opts.editor && !opts.mock && (!el.src || isSample(el.src))) drawFrameLabel(ctx, el, opts.pxRatio || screenRatio());
  }
  if (el.border > 0) {
    tracePath(ctx, el);
    ctx.lineWidth = el.border * 2; // inside the frame: the outer half is clipped away
    ctx.strokeStyle = el.borderColor;
    ctx.stroke();
  }
  if (opts.hints && isSample(el.src)) drawUploadPill(ctx, el, opts.pxRatio || screenRatio());
  ctx.restore();
}

// ---------------------------------------------------------------- icons

/** Icons as SVG path data on a 24 × 24 grid, stroked (or filled, where it makes sense). */
export const GLYPHS = {
  arrowRight: { label: 'Arrow', d: 'M4 12h15M13 6l6 6-6 6' },
  swipe: { label: 'Swipe', d: 'M3 12h13M11 7l5 5-5 5M18 7l5 5-5 5' },
  chevrons: { label: 'Next', d: 'M6 6l6 6-6 6M13 6l6 6-6 6' },
  heart: { label: 'Heart', d: 'M12 20.3s-7.6-4.6-9.4-9.3C1.3 7.7 3.4 4.3 6.9 4.3c2.1 0 3.7 1.2 5.1 3 1.4-1.8 3-3 5.1-3 3.5 0 5.6 3.4 4.3 6.7-1.8 4.7-9.4 9.3-9.4 9.3Z', fill: true },
  star: { label: 'Star', d: 'M12 2.8l2.8 5.9 6.4.8-4.7 4.4 1.2 6.4L12 17.2l-5.7 3.1 1.2-6.4-4.7-4.4 6.4-.8Z', fill: true },
  sparkle: { label: 'Sparkle', d: 'M12 2.5c.8 4.9 2.6 6.7 7.5 7.5-4.9.8-6.7 2.6-7.5 7.5-.8-4.9-2.6-6.7-7.5-7.5 4.9-.8 6.7-2.6 7.5-7.5Z', fill: true },
  bookmark: { label: 'Save', d: 'M6.5 3.5h11a1 1 0 0 1 1 1v16l-6.5-4.2-6.5 4.2v-16a1 1 0 0 1 1-1Z' },
  comment: { label: 'Comment', d: 'M20.5 11.5a8.5 8.5 0 0 1-12.4 7.6L3.5 20.5l1.4-4.6A8.5 8.5 0 1 1 20.5 11.5Z' },
  send: { label: 'Share', d: 'M21 3 10 14M21 3l-6.5 18-4.5-7-7-4.5Z' },
  check: { label: 'Check', d: 'M4.5 12.5l5 5L19.5 7' },
  checkCircle: { label: 'Done', d: 'M21 12a9 9 0 1 1-18 0 9 9 0 0 1 18 0ZM7.8 12.3l3 3 5.4-6' },
  close: { label: 'Cross', d: 'M6 6l12 12M18 6 6 18' },
  plus: { label: 'Plus', d: 'M12 4.5v15M4.5 12h15' },
  pin: { label: 'Place', d: 'M12 21s-6.5-6.2-6.5-11.2a6.5 6.5 0 0 1 13 0C18.5 14.8 12 21 12 21ZM14.5 9.8a2.5 2.5 0 1 1-5 0 2.5 2.5 0 0 1 5 0Z' },
  calendar: { label: 'Date', d: 'M5.5 5h13a2 2 0 0 1 2 2v12a2 2 0 0 1-2 2h-13a2 2 0 0 1-2-2V7a2 2 0 0 1 2-2ZM3.5 10h17M8 3v4M16 3v4' },
  clock: { label: 'Time', d: 'M21 12a9 9 0 1 1-18 0 9 9 0 0 1 18 0ZM12 7v5l3.5 2' },
  link: { label: 'Link', d: 'M10 13a5 5 0 0 0 7.5.5l3-3a5 5 0 0 0-7-7l-1.7 1.7M14 11a5 5 0 0 0-7.5-.5l-3 3a5 5 0 0 0 7 7l1.7-1.7' },
  play: { label: 'Play', d: 'M7 4.5v15a1 1 0 0 0 1.5.9l12-7.5a1 1 0 0 0 0-1.8l-12-7.5A1 1 0 0 0 7 4.5Z', fill: true },
  music: { label: 'Music', d: 'M9 18V5l11-2v13M9 18a3 3 0 1 1-6 0 3 3 0 0 1 6 0ZM20 16a3 3 0 1 1-6 0 3 3 0 0 1 6 0Z' },
  camera: { label: 'Camera', d: 'M4 7.5h3.2L9 5h6l1.8 2.5H20a1.5 1.5 0 0 1 1.5 1.5v9A1.5 1.5 0 0 1 20 19.5H4A1.5 1.5 0 0 1 2.5 18V9A1.5 1.5 0 0 1 4 7.5ZM15.5 13a3.5 3.5 0 1 1-7 0 3.5 3.5 0 0 1 7 0Z' },
  bolt: { label: 'Bolt', d: 'M13 2.5 4.5 13.5H12l-1 8 8.5-11H12Z', fill: true },
  gift: { label: 'Gift', d: 'M3.5 8h17v4h-17ZM5 12v8.5h14V12M12 8v12.5M12 8C10.5 4.5 7 4.5 7 6.5S10 8 12 8Zm0 0c1.5-3.5 5-3.5 5-1.5S14 8 12 8Z' },
  cart: { label: 'Shop', d: 'M3 4h2.5l2.2 11h10.6l2-8H7M10 20a1 1 0 1 1-2 0 1 1 0 0 1 2 0ZM18 20a1 1 0 1 1-2 0 1 1 0 0 1 2 0Z' },
  tag: { label: 'Price', d: 'M3 12V4a1 1 0 0 1 1-1h8l9 9-9 9ZM9 7.5a1.5 1.5 0 1 1-3 0 1.5 1.5 0 0 1 3 0Z' },
  mail: { label: 'Mail', d: 'M4.5 5h15A1.5 1.5 0 0 1 21 6.5v11a1.5 1.5 0 0 1-1.5 1.5h-15A1.5 1.5 0 0 1 3 17.5v-11A1.5 1.5 0 0 1 4.5 5ZM3.5 6.5 12 13l8.5-6.5' },
  globe: { label: 'Web', d: 'M21 12a9 9 0 1 1-18 0 9 9 0 0 1 18 0ZM3 12h18M12 3a14 14 0 0 1 0 18 14 14 0 0 1 0-18' },
  quote: { label: 'Quote', d: 'M10 7H6.5A2.5 2.5 0 0 0 4 9.5V12a2 2 0 0 0 2 2h2.5v1.5A2.5 2.5 0 0 1 6 18M20 7h-3.5A2.5 2.5 0 0 0 14 9.5V12a2 2 0 0 0 2 2h2.5v1.5A2.5 2.5 0 0 1 16 18' },
  smile: { label: 'Smile', d: 'M21 12a9 9 0 1 1-18 0 9 9 0 0 1 18 0ZM8 14.5s1.5 2 4 2 4-2 4-2M9 9.5h.01M15 9.5h.01' },
  search: { label: 'Search', d: 'M10.5 17.5a7 7 0 1 0 0-14 7 7 0 0 0 0 14ZM15.5 15.5 21 21' },
  back: { label: 'Back', d: 'M15 4.5 7.5 12l7.5 7.5' },
  circle: { label: 'Circle', d: 'M21 12a9 9 0 1 1-18 0 9 9 0 0 1 18 0Z' },
  trendUp: { label: 'Growth', d: 'M3 17.5l6-6 4 4 8-8M15 7.5h6v6' },
  crosshair: { label: 'Crosshair', d: 'M20.5 12a8.5 8.5 0 1 1-17 0 8.5 8.5 0 0 1 17 0ZM12 2v20M2 12h20' },
  leaf: { label: 'Leaf', d: 'M5 19C4 11 9 4.5 20 4c.5 11-6 16-14 15.5ZM5 19c3-5 6.5-8 10-10' },
  coffee: { label: 'Coffee', d: 'M4.5 9h12v5.5a5 5 0 0 1-5 5h-2a5 5 0 0 1-5-5V9ZM16.5 10.5h1.2a2.3 2.3 0 0 1 0 4.6h-1.6M8.5 3.5c-.8 1 .8 2 0 3M12 3.5c-.8 1 .8 2 0 3' },
  moon: { label: 'Moon', d: 'M19.5 14.5A8 8 0 1 1 9.5 4.5a6.5 6.5 0 0 0 10 10Z', fill: true },
  sun: { label: 'Sun', d: 'M16 12a4 4 0 1 1-8 0 4 4 0 0 1 8 0ZM12 2.5v2M12 19.5v2M2.5 12h2M19.5 12h2M5.3 5.3l1.4 1.4M17.3 17.3l1.4 1.4M5.3 18.7l1.4-1.4M17.3 6.7l1.4-1.4' },
  pause: { label: 'Pause', d: 'M7 4.5h3.2v15H7ZM13.8 4.5H17v15h-3.2Z', fill: true },
  prev: { label: 'Back', d: 'M18.5 5.5v13L9 12ZM6 5.5v13', fill: true },
  next: { label: 'Skip', d: 'M5.5 5.5v13L15 12ZM18 5.5v13', fill: true },
};

function drawIcon(ctx, el) {
  const g = GLYPHS[el.glyph] || GLYPHS.arrowRight;
  const p = new Path2D(g.d);
  const s = Math.min(el.w, el.h) / 24;
  ctx.save();
  ctx.translate((el.w - 24 * s) / 2, (el.h - 24 * s) / 2);
  ctx.scale(s, s);
  if (el.filled && g.fill) {
    ctx.fillStyle = el.color;
    ctx.fill(p);
  } else {
    ctx.strokeStyle = el.color;
    ctx.lineWidth = el.weight || 2;
    ctx.lineCap = 'round';
    ctx.lineJoin = 'round';
    ctx.stroke(p);
  }
  ctx.restore();
}

// ---------------------------------------------------------------- elements and pages

/** Settings that change how much room a text takes (it is laid out again when they animate). */
const TEXT_ROOM = new Set(['size', 'spacing', 'lineHeight', 'pad', 'padX', 'padY', 'bgPad']);
/**
 * An element as its settings' keyframes have it at time t (seconds): a text keyframed bigger is
 * laid out again and grows the way it does when you size it by hand (see fitText).
 */
export function lookAt(el, t, tokens) {
  const over = propsAt(el, t);
  if (!over) return el;
  const v = { ...el, ...over };
  if (el.type === 'text' && Object.keys(over).some((k) => TEXT_ROOM.has(k))) {
    const hNew = Math.max(1, layoutText(v, tokens).height);
    v.y = el.y + (el.anchor === 'bottom' ? el.h - hNew : el.anchor === 'middle' ? (el.h - hNew) / 2 : 0);
    v.h = hNew;
  }
  return v;
}

/** Draw one element (the context is in page pixels). */
/**
 * Draw one element. With `opts.time` (seconds on a timeline `opts.dur` long, page unit `opts.u`)
 * it is drawn as its animation has it then: moved, turned, sized, faded, blurred or partly shown.
 */
export function drawElement(ctx, el, opts = {}) {
  if (el.hidden) return;
  if (opts.time != null && el.anim?.props) el = lookAt(el, opts.time, opts.tokens);
  if (el.opacity <= 0) return;
  const A = opts.time != null && el.anim ? animAt(el, opts.time, opts.dur, opts.u) : null;
  if (A && (A.o <= 0.002 || A.s <= 0.002 || A.wipe <= 0)) return;
  ctx.save();
  ctx.globalAlpha *= el.opacity * (A ? Math.min(1, A.o) : 1);
  ctx.translate(el.x + el.w / 2 + (A ? A.dx : 0), el.y + el.h / 2 + (A ? A.dy : 0));
  const rot = (el.rot || 0) + (A ? A.r : 0);
  if (rot) ctx.rotate(rot * DEG);
  if (A && A.s !== 1) ctx.scale(A.s, A.s);
  ctx.translate(-el.w / 2, -el.h / 2);
  let o = opts;
  if (A) {
    if (A.wipe < 1) {
      ctx.beginPath();
      ctx.rect(-el.w, -el.h, el.w * (1 + A.wipe), el.h * 3);
      ctx.clip();
    }
    if (A.blur > 0.1) {
      const px = A.blur * pxScale(ctx);
      if (el.type === 'photo') o = { ...opts, animBlur: px };
      else if (HAS_FILTER) ctx.filter = `blur(${px}px)`;
    }
  }
  const paint = (c) => {
    if (el.type === 'photo') drawPhoto(c, el, o);
    else if (el.type === 'text') drawText(c, el, opts.tokens, A);
    else if (el.type === 'shape') drawShape(c, el);
    else if (el.type === 'icon') drawIcon(c, el);
  };
  // An entrance that comes in blurred, without canvas filters (Safari): softened on the pixels.
  if (A && A.blur > 0.1 && el.type !== 'photo' && !HAS_FILTER) drawSoftened(ctx, el.w, el.h, A.blur, paint, { pad: Math.max(el.w, el.h) * 0.3 });
  else paint(ctx);
  ctx.restore();
}

/**
 * Draw page i's elements onto ctx, scaled by `scale` (ctx is W·scale × H·scale). In a seamless
 * carousel the neighbours' elements that run over the edge are drawn too, so a photo can sit
 * across two pages. `skip` leaves out an element (the one being typed into); `hints` (the board)
 * labels frames that still hold a placeholder "Upload your photo" as a button, and `labels`
 * (pictures of pages on screen) every frame still waiting for a photo; both are sized for the
 * screen, `pxRatio` being the canvas's pixels per CSS pixel. With `time` (seconds on a timeline
 * `dur` long) elements are drawn as their animations have them then.
 */
export function drawPage(ctx, doc, i, { scale = 1, editor = false, hints = false, frames = false, labels = false, pxRatio = 0, mock = false, brand, skip = '', time = null, dur = 12 } = {}) {
  const u = Math.min(doc.w, doc.h) / 1080;
  const pages = doc.pages;
  ctx.save();
  ctx.scale(scale, scale);
  const from = doc.seamless ? Math.max(0, i - 1) : i;
  const to = doc.seamless ? Math.min(pages.length - 1, i + 1) : i;
  for (let j = from; j <= to; j++) {
    const tokens = { page: j + 1, pages: pages.length, brand };
    ctx.save();
    ctx.translate((j - i) * doc.w, 0);
    for (const el of pages[j].elements) {
      if (el.id === skip) continue;
      drawElement(ctx, el, { editor, hints, frames, labels, pxRatio, mock, tokens, time, dur, u });
    }
    ctx.restore();
  }
  ctx.restore();
}

// ---------------------------------------------------------------- geometry

/** The element's corners on the page (rotation included). */
export function corners(el) {
  const cx = el.x + el.w / 2;
  const cy = el.y + el.h / 2;
  const c = Math.cos((el.rot || 0) * DEG);
  const s = Math.sin((el.rot || 0) * DEG);
  return [[-1, -1], [1, -1], [1, 1], [-1, 1]].map(([u, v]) => {
    const x = (u * el.w) / 2;
    const y = (v * el.h) / 2;
    return [cx + x * c - y * s, cy + x * s + y * c];
  });
}

/** Axis-aligned box around an element (or several). */
export function bounds(els) {
  let x0 = Infinity;
  let y0 = Infinity;
  let x1 = -Infinity;
  let y1 = -Infinity;
  for (const el of els) {
    for (const [x, y] of corners(el)) {
      x0 = Math.min(x0, x);
      y0 = Math.min(y0, y);
      x1 = Math.max(x1, x);
      y1 = Math.max(y1, y);
    }
  }
  return { x: x0, y: y0, w: x1 - x0, h: y1 - y0 };
}

/** A page point in the element's own box (0..w, 0..h). */
export function toLocal(el, x, y) {
  const cx = el.x + el.w / 2;
  const cy = el.y + el.h / 2;
  const c = Math.cos(-(el.rot || 0) * DEG);
  const s = Math.sin(-(el.rot || 0) * DEG);
  const dx = x - cx;
  const dy = y - cy;
  return [dx * c - dy * s + el.w / 2, dx * s + dy * c + el.h / 2];
}

/** The top element under a page point (hidden ones are skipped). `tol` widens thin elements. */
export function hitTest(elements, x, y, tol = 0) {
  for (let i = elements.length - 1; i >= 0; i--) {
    const el = elements[i];
    if (el.hidden) continue;
    const [lx, ly] = toLocal(el, x, y);
    const t = Math.max(tol, el.h < 24 ? 12 : 0);
    if (!(lx >= -tol && lx <= el.w + tol && ly >= -t && ly <= el.h + t)) continue;
    // A slanted or shaped collage frame only counts where it is drawn (its neighbours share its box).
    if (el.type === 'photo' && el.shape === 'poly' && Array.isArray(el.pts) && el.pts.length > 2 && !insidePts(el.pts, el.holes, lx / el.w, ly / el.h)) continue;
    return el;
  }
  return null;
}
