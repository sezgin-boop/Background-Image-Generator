// Layouts: element animation. How a text, photo, shape or icon comes in, how it moves while the
// page plays, how it goes out, and keyframes that move, turn, size and fade it over time.
// Times are seconds on the page's timeline, which is as long as its background's loop, so a video
// of the page loops seamlessly. An element's own place is where it rests: keyframes are offsets
// from it (dx, dy in page pixels, r in degrees, s a scale, o an opacity).

import { cleanProps, scaleProps } from './prop-keys.js';

export const IN_EFFECTS = [
  ['none', 'None'], ['fade', 'Fade in'], ['rise', 'Rise'], ['drop', 'Drop in'], ['left', 'From the left'], ['right', 'From the right'],
  ['zoom', 'Zoom in'], ['pop', 'Pop'], ['blur', 'Blur in'], ['wipe', 'Wipe'], ['type', 'Typewriter'], ['words', 'Word by word'],
];
export const OUT_EFFECTS = [['none', 'None'], ['fade', 'Fade out'], ['sink', 'Sink'], ['rise', 'Rise away'], ['zoom', 'Shrink away'], ['blur', 'Blur out']];
export const LOOP_EFFECTS = [['none', 'None'], ['float', 'Float'], ['pulse', 'Pulse'], ['sway', 'Sway'], ['wiggle', 'Wiggle'], ['blink', 'Blink'], ['spin', 'Spin']];
/** Effects that only text has (they reveal its letters or words). */
export const TEXT_ONLY = new Set(['type', 'words']);

export const ANIM_DEFAULTS = { in: 'none', inAt: 0, inFor: 0.8, out: 'none', outFor: 0.6, loop: 'none', amount: 1, keys: [] };
const KEY = { dx: 0, dy: 0, r: 0, s: 1, o: 1 };

export const animOf = (el) => ({ ...ANIM_DEFAULTS, ...(el?.anim || {}) });
export function isAnimated(el) {
  const a = el?.anim;
  return !!a && ((a.in && a.in !== 'none') || (a.out && a.out !== 'none') || (a.loop && a.loop !== 'none') || a.keys?.length > 0 || (a.props && Object.keys(a.props).length > 0));
}
export const pageAnimated = (p) => !!p?.elements.some(isAnimated);
export const docAnimated = (d) => !!d?.pages.some(pageAnimated);

const clamp01 = (v) => Math.max(0, Math.min(1, v));
const smooth = (x) => x * x * (3 - 2 * x);
const outCubic = (x) => 1 - (1 - x) ** 3;
const outBack = (x) => 1 + 2.7 * (x - 1) ** 3 + 1.7 * (x - 1) ** 2;

/** The keyframes' offsets at time t: held before the first and after the last, eased between. */
export function keysAt(keys, t) {
  if (!keys?.length) return KEY;
  if (t <= keys[0].t) return { ...KEY, ...keys[0] };
  const last = keys[keys.length - 1];
  if (t >= last.t) return { ...KEY, ...last };
  let i = 0;
  while (i < keys.length - 2 && keys[i + 1].t < t) i++;
  const a = { ...KEY, ...keys[i] };
  const b = { ...KEY, ...keys[i + 1] };
  const x = (t - a.t) / Math.max(1e-6, b.t - a.t);
  const e = b.ease === 'linear' ? x : smooth(x);
  const mix = (k) => a[k] + (b[k] - a[k]) * e;
  return { dx: mix('dx'), dy: mix('dy'), r: mix('r'), s: mix('s'), o: mix('o') };
}

/**
 * How an element is drawn at time t of a timeline `dur` seconds long: offsets (dx, dy, r), a scale
 * s and opacity o, a blur, how much of it is wiped in, and (text) how much of it is revealed.
 * `u` is the page's unit (1 at 1080 px on the short side), for distances.
 */
export function animAt(el, t, dur, u = 1) {
  const a = el.anim;
  const k = keysAt(a?.keys, t);
  const st = { dx: k.dx, dy: k.dy, r: k.r, s: k.s, o: k.o, blur: 0, wipe: 1, reveal: 1, words: false };
  if (!a) return st;
  const dist = 90 * u;
  if (a.in && a.in !== 'none') {
    const p = clamp01((t - (a.inAt || 0)) / Math.max(0.05, a.inFor ?? 0.8));
    const e = outCubic(p);
    switch (a.in) {
      case 'fade': st.o *= e; break;
      case 'rise': st.o *= e; st.dy += (1 - e) * dist; break;
      case 'drop': st.o *= e; st.dy -= (1 - e) * dist; break;
      case 'left': st.o *= e; st.dx -= (1 - e) * dist * 2; break;
      case 'right': st.o *= e; st.dx += (1 - e) * dist * 2; break;
      case 'zoom': st.o *= e; st.s *= 0.6 + 0.4 * e; break;
      case 'pop': st.o *= clamp01(p * 4); st.s *= Math.max(0.01, outBack(p)); break;
      case 'blur': st.o *= e; st.blur += (1 - e) * 26 * u; break;
      case 'wipe': st.wipe = e; if (p <= 0) st.o = 0; break;
      case 'type': st.reveal = p; break;
      case 'words': st.reveal = p; st.words = true; break;
      default: break;
    }
  }
  if (a.out && a.out !== 'none' && dur) {
    const len = Math.max(0.05, a.outFor ?? 0.6);
    const e = smooth(clamp01((t - (dur - len)) / len));
    switch (a.out) {
      case 'fade': st.o *= 1 - e; break;
      case 'sink': st.o *= 1 - e; st.dy += e * dist; break;
      case 'rise': st.o *= 1 - e; st.dy -= e * dist; break;
      case 'zoom': st.o *= 1 - e; st.s *= 1 - 0.4 * e; break;
      case 'blur': st.o *= 1 - e; st.blur += e * 26 * u; break;
      default: break;
    }
  }
  if (a.loop && a.loop !== 'none' && dur) {
    // Whole cycles in the timeline, so it plays on without a jump.
    const amt = a.amount ?? 1;
    const cycles = Math.max(1, Math.round(dur / 2.4));
    const ph = (t / dur) * cycles * Math.PI * 2;
    switch (a.loop) {
      case 'float': st.dy += Math.sin(ph) * 14 * u * amt; break;
      case 'pulse': st.s *= 1 + 0.05 * amt * Math.sin(ph); break;
      case 'sway': st.r += 4 * amt * Math.sin(ph); break;
      case 'wiggle': st.r += 2.5 * amt * Math.sin(ph * 5) * Math.max(0, Math.sin(ph)); break;
      case 'blink': st.o *= 1 - 0.45 * Math.min(1, amt) * (0.5 - 0.5 * Math.cos(ph)); break;
      case 'spin': st.r += (t / dur) * 360 * Math.max(1, Math.round(amt)); break;
      default: break;
    }
  }
  return st;
}

/** Keyframe distances follow a page that changes size (by the factor s). */
export function scaleAnim(anim, s) {
  if (!anim || s === 1) return anim;
  const out = anim.keys?.length ? { ...anim, keys: anim.keys.map((k) => ({ ...k, dx: (k.dx || 0) * s, dy: (k.dy || 0) * s })) } : anim;
  return anim.props ? { ...out, props: scaleProps(anim.props, s) } : out;
}

/** An animation read from a saved layout: known effects, sensible times, finite keyframes. */
export function cleanAnim(raw) {
  if (!raw || typeof raw !== 'object') return undefined;
  const pick = (v, list, d) => (list.some(([id]) => id === v) ? v : d);
  const num = (v, d, lo, hi) => (Number.isFinite(v) ? Math.max(lo, Math.min(hi, v)) : d);
  const a = {
    in: pick(raw.in, IN_EFFECTS, 'none'), inAt: num(raw.inAt, 0, 0, 120), inFor: num(raw.inFor, 0.8, 0.05, 30),
    out: pick(raw.out, OUT_EFFECTS, 'none'), outFor: num(raw.outFor, 0.6, 0.05, 30),
    loop: pick(raw.loop, LOOP_EFFECTS, 'none'), amount: num(raw.amount, 1, 0, 4),
    keys: (Array.isArray(raw.keys) ? raw.keys : []).slice(0, 60).filter((k) => k && Number.isFinite(k.t)).map((k) => ({
      t: num(k.t, 0, 0, 120), dx: num(k.dx, 0, -2e4, 2e4), dy: num(k.dy, 0, -2e4, 2e4), r: num(k.r, 0, -3600, 3600), s: num(k.s, 1, 0.01, 20), o: num(k.o, 1, 0, 1),
      ...(k.ease === 'linear' ? { ease: 'linear' } : {}),
    })).sort((x, y) => x.t - y.t),
  };
  const props = cleanProps(raw.props);
  if (props) a.props = props;
  return a;
}

/** When an element's entrance is over (seconds), for placing the playhead where it shows. */
export const restAt = (el) => {
  const a = el.anim;
  return a && a.in && a.in !== 'none' ? (a.inAt || 0) + (a.inFor ?? 0.8) : 0;
};

/** Put a keyframe at t (replacing one within 1/20 s), keeping them in time order. */
export function setKey(anim, t, values) {
  const keys = (anim.keys || []).filter((k) => Math.abs(k.t - t) > 0.05);
  keys.push({ t: Math.round(t * 100) / 100, ...KEY, ...values });
  keys.sort((a, b) => a.t - b.t);
  anim.keys = keys;
  return anim;
}

/** How long a text takes to type in: longer text, longer typing (0.6 to 2.6 s). */
const typeFor = (el) => Math.max(0.6, Math.min(2.6, String(el.text || '').length * 0.045));

/**
 * Whole-page styles: every element comes in its own way, one after another (top to bottom), in
 * one click. Big photos that fill the page just fade in first.
 */
export const PAGE_STYLES = [
  { id: 'rise', label: 'Rise in, one by one', text: 'rise', other: 'rise' },
  { id: 'fade', label: 'Fade in, one by one', text: 'fade', other: 'fade' },
  { id: 'pop', label: 'Pop in', text: 'pop', other: 'pop' },
  { id: 'type', label: 'Typewriter titles', text: 'type', other: 'fade' },
  { id: 'words', label: 'Word by word', text: 'words', other: 'rise' },
  { id: 'slide', label: 'Slide in from the side', text: 'left', other: 'right' },
  { id: 'float', label: 'Gentle float (loop)', loop: 'float' },
  { id: 'none', label: 'No animation', clear: true },
];

export function stylePage(page, W, H, id) {
  const style = PAGE_STYLES.find((s) => s.id === id);
  if (!style) return;
  const els = page.elements.filter((el) => el.type !== 'solid' && !el.hidden);
  if (style.clear) {
    for (const el of els) delete el.anim;
    return;
  }
  if (style.loop) {
    for (const el of els) {
      const big = el.w * el.h > W * H * 0.5;
      el.anim = { ...animOf(el), loop: big ? 'none' : style.loop };
    }
    return;
  }
  const order = [...els].sort((a, b) => (a.y + a.h / 2) - (b.y + b.h / 2) || a.x - b.x);
  let at = 0.1;
  for (const el of order) {
    const big = el.w * el.h > W * H * 0.5;
    const text = el.type === 'text';
    const kind = big ? 'fade' : text ? style.text : style.other;
    const dur = kind === 'type' ? typeFor(el) : kind === 'words' ? Math.max(0.8, Math.min(2.4, String(el.text || '').split(/\s+/).length * 0.18)) : kind === 'pop' ? 0.6 : 0.8;
    el.anim = { ...animOf(el), in: kind, inAt: Math.round((big ? 0 : at) * 100) / 100, inFor: Math.round(dur * 100) / 100 };
    if (!big) at += kind === 'type' || kind === 'words' ? dur * 0.7 : 0.18;
  }
}
