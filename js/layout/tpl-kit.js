// Layouts: the building blocks templates are made of (text, photos, shapes and icons placed on a
// theme from makeTheme), shared by the single-page templates, the collages and the carousels.

import { makeElement } from './doc.js';
import { fitText, layoutText, SAMPLES } from './draw.js';

// ---------------------------------------------------------------- building blocks

/**
 * A text element. Sizes are in 1080-units (scaled to the page). Place it with top, bottom or middle
 * (its height follows its text), and x/w, cx (center) or right; `hug` makes the box fit the text.
 */
export function txt(T, role, text, o = {}) {
  // A kit's sample business name is yours once you've written it in your brand kit.
  if (role === 'brand' && T.ownName) text = '{name}';
  // With a brand kit on, in your fonts (measured in them, so the layout fits them).
  const [font, weight] = T.mapFont ? T.mapFont(role, o.font || 'inter', o.weight ?? 600, o.size || 44) : [o.font || 'inter', o.weight ?? 600];
  const el = makeElement('text', {
    role, text,
    font, weight, italic: !!o.italic, size: (o.size || 44) * T.u,
    color: o.color || T.ink, align: o.align || 'left', spacing: o.spacing ?? 0, lineHeight: o.lh ?? 1.15, upper: !!o.upper,
    bgMode: o.bgMode || 'none', bg: o.bg || T.accent, bgOpacity: o.bgOpacity ?? 1, bgRadius: o.bgRadius ?? 0.3, bgPad: o.bgPad ?? 0.4,
    shadow: o.shadow || 0, glow: o.glow || 0, glowColor: o.glowColor || o.color || T.ink,
    opacity: o.opacity ?? 1, rot: o.rot || 0, hug: !!o.hug,
    outline: o.outline || 0, outlineColor: o.outlineColor || '#000000', hollow: !!o.hollow, slant: o.slant || 0,
    depth: o.depth || 0, depthColor: o.depthColor || '', cast: o.cast || 0, castDist: o.castDist ?? 0.5, castColor: o.castColor || '#000000', shadowAngle: o.shadowAngle ?? 50,
    x: o.x ?? T.m, w: o.w ?? T.W - 2 * T.m, y: 0, h: 10,
  });
  // Remember which theme colors it uses, so a new background can recolor it the same way.
  const col = o.color || T.ink;
  el.auto = col === T.ink ? 'ink' : col === T.muted ? 'muted' : col === T.accent ? 'accent' : col === T.onAccent && el.bg === T.accent && el.bgMode !== 'none' ? 'onAccent' : '';
  if (el.bgMode !== 'none' && el.bg === T.accent) el.autoBg = 'accent';
  if (el.outline && (o.outlineColor === T.ink || o.outlineColor === T.accent)) el.autoOutline = o.outlineColor === T.ink ? 'ink' : 'accent';
  // A word longer than the box would be broken in two: make the text smaller until it fits.
  if (!el.hug) {
    const L = layoutText({ ...el, w: 1e5, text: String(text).replace(/\s+/g, '\n') }, T.tokens);
    const widest = Math.max(...L.lines.map((l) => l.w));
    const room = el.w - L.pad.x * 2;
    if (widest > room) el.size = Math.floor(el.size * (room / widest) * 0.98);
  }
  if (el.hug) {
    // Measure first, then put the box where it was asked to be.
    el.w = 1e5;
    const L = layoutText(el, T.tokens);
    el.w = Math.max(...L.lines.map((l) => l.w)) + L.pad.x * 2 + 1;
    if (o.cx != null) el.x = o.cx - el.w / 2;
    else if (o.right != null) el.x = o.right - el.w;
  } else if (o.cx != null) el.x = o.cx - el.w / 2;
  else if (o.right != null) el.x = o.right - el.w;
  fitText(el, T.tokens);
  if (o.bottom != null) {
    el.y = o.bottom - el.h;
    el.anchor = 'bottom';
  } else if (o.middle != null) {
    el.y = o.middle - el.h / 2;
    el.anchor = 'middle';
  } else el.y = o.top ?? 0;
  return el;
}

export function pic(T, role, o = {}) {
  return makeElement('photo', {
    role, src: o.src ?? (o.fixed ? `sample:${SAMPLES[(o.k || 0) % SAMPLES.length]}` : T.sample(o.k || 0)), shape: o.shape || 'rect', radius: (o.radius || 0) * T.u,
    x: o.x, y: o.y, w: o.w, h: o.h, rot: o.rot || 0, shadow: o.shadow || 0, border: (o.border || 0) * T.u, borderColor: o.borderColor || '#ffffff',
    fx: o.fx ?? 0.5, fy: o.fy ?? 0.5,
  });
}

export function box(T, role, o = {}) {
  return makeElement('shape', {
    role, kind: o.kind || 'rect', fill: o.fill ?? T.card, fill2: o.fill2 || '', alpha1: o.alpha1 ?? 1, alpha2: o.alpha2 ?? 1, angle: o.angle ?? 180,
    radius: (o.radius || 0) * T.u, stroke: (o.stroke || 0) * T.u, strokeColor: o.strokeColor || T.ink, shadow: o.shadow || 0, blur: (o.blur || 0) * T.u,
    x: o.x, y: o.y, w: o.w, h: o.h, rot: o.rot || 0, opacity: o.opacity ?? 1,
    auto: o.fill === T.accent ? 'accent' : o.fill === T.ink ? 'ink' : '',
    autoStroke: o.strokeColor === T.ink || (o.stroke && !o.strokeColor) ? 'ink' : '',
  });
}

export function ico(T, role, glyph, o = {}) {
  const s = (o.size || 56) * T.u;
  return makeElement('icon', {
    role, glyph, color: o.color || T.ink, weight: o.weight ?? 2, filled: !!o.filled,
    x: o.cx != null ? o.cx - s / 2 : o.x, y: o.cy != null ? o.cy - s / 2 : o.y, w: s, h: s, rot: o.rot || 0, opacity: o.opacity ?? 1,
    auto: !o.color || o.color === T.ink ? 'ink' : o.color === T.accent ? 'accent' : o.color === T.onAccent ? 'onAccent' : '',
  });
}

/**
 * Put elements one under another with gaps (page px), the group starting at `top`, ending at
 * `bottom` or centered on `middle`. Returns the group's top and bottom.
 */
export function stack(els, { top, bottom, middle, gaps = [] }) {
  const gap = (i) => (Array.isArray(gaps) ? gaps[i] ?? gaps[gaps.length - 1] ?? 0 : gaps);
  const total = els.reduce((s, el, i) => s + el.h + (i < els.length - 1 ? gap(i) : 0), 0);
  let y = top ?? (bottom != null ? bottom - total : middle - total / 2);
  const start = y;
  els.forEach((el, i) => {
    el.y = y;
    if (el.type === 'text') el.anchor = 'top';
    y += el.h + gap(i);
  });
  return { top: start, bottom: start + total };
}

// Typical text styles.
export const LABEL = { size: 24, weight: 650, upper: true, spacing: 0.18 };
export const BODY = { size: 34, weight: 400, lh: 1.42 };
export const TITLE = { size: 104, weight: 800, lh: 1.0, spacing: -0.03 };
export const SERIF = { font: 'dmserif', weight: 400, lh: 1.02, spacing: -0.01 };

export function handleLine(T, o = {}) {
  return txt(T, 'handle', '{handle}', { size: 26, weight: 600, color: o.color || T.ink, spacing: 0.02, align: o.align || 'left', ...o });
}

export const counter = (T) => txt(T, 'counter', '{page}/{pages}', { size: 24, weight: 600, color: T.muted, align: 'right', hug: true, right: T.right, top: T.top });
export const swipe = (T, text = 'Swipe') => {
  const t = txt(T, 'swipe', text, { size: 28, weight: 700, align: 'right', hug: true, right: T.right - 60 * T.u, bottom: T.bottom });
  const a = ico(T, 'swipe-arrow', 'arrowRight', { size: 44, x: T.right - 44 * T.u, cy: t.y + t.h / 2 });
  return [t, a];
};
export const footer = (T) => handleLine(T, { bottom: T.bottom, color: T.muted });
