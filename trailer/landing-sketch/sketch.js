// Hueloop landing page, sketched: an empty canvas, then a chalk sketch of the hero draws itself
// (every line measured from the real page in the iframe), then each sketched part turns into the
// real one while the live preset blooms in behind it, and the camera settles very slowly.
//
//   sketch.html                    plays in real time (preview), 16:9
//   sketch.html?format=vertical    9:16: the phone layout of the page, with a camera that follows
//                                  the pen while it sketches, then slowly zooms out
//   window.sketch.seek(t)          draws time t in seconds (render-sketch.mjs steps it frame by frame)
//   window.sketch.timeline()       when each stroke and word is drawn (for the sound design)
//
// When the page runs inside the renderer, the iframe's animation clock (window.__rec, injected by
// render-sketch.mjs) only moves when seek() moves it, so every frame is exact.

const $ = (s) => document.querySelector(s);
const params = new URLSearchParams(location.search);
const FORMATS = {
  landscape: { w: 1600, h: 900, duration: 13 },
  vertical: { w: 432, h: 768, duration: 14 },
};
const FORMAT = FORMATS[params.get('format')] ? params.get('format') : 'landscape';
const VERTICAL = FORMAT === 'vertical';
export const FPS = 30;
export const DURATION = FORMATS[FORMAT].duration;
for (const el of [$('#stage'), $('#site')]) {
  el.style.width = `${FORMATS[FORMAT].w}px`;
  el.style.height = `${FORMATS[FORMAT].h}px`;
}
$('#sketch').setAttribute('width', String(FORMATS[FORMAT].w));
$('#sketch').setAttribute('height', String(FORMATS[FORMAT].h));
$('#sketch').setAttribute('viewBox', `0 0 ${FORMATS[FORMAT].w} ${FORMATS[FORMAT].h}`);
if (VERTICAL) $('#cam').style.transformOrigin = '0 0'; // the 9:16 camera moves with translate + scale

const NS = 'http://www.w3.org/2000/svg';
const INK = '#ECEAE4';
const NOTE = '#FFD36E';
const svg = $('#sketch');
const cam = $('#cam');
const grid = $('#grid');
const site = $('#site');

// The frame, and Phantom Arc's arcs of light (the hero's first preset) as parts of it.
const SW = Number(svg.getAttribute('width'));
const SH = Number(svg.getAttribute('height'));
const ARC = VERTICAL ? { cx: 0.5, cy: 0.95, rx: 0.95, ry: 0.42 } : { cx: 0.5, cy: 1.358, rx: 0.5625, ry: 0.988 };
const RIM = VERTICAL ? { cx: 0.5, cy: 0.8, rx: 1.3, ry: 0.62 } : { cx: 0.5, cy: 1.111, rx: 0.79, ry: 1.136 };
const NOTE_SIZE = VERTICAL ? 21 : 30;

// The page wakes up (its live preset starts moving) a little before the reveal.
const WAKE = 4.8;

// ---- Easing and randomness

const clamp01 = (x) => Math.min(1, Math.max(0, x));
const prog = (t, start, dur) => clamp01((t - start) / dur);
const inOut = (x) => (x < 0.5 ? 4 * x * x * x : 1 - Math.pow(-2 * x + 2, 3) / 2);
const out3 = (x) => 1 - Math.pow(1 - clamp01(x), 3);
const drawEase = (x) => 1 - Math.pow(1 - clamp01(x), 2.2); // a pen that starts quick and slows down
function rand(seed) {
  let s = (seed * 9301 + 49297) % 233280 || 1;
  return () => ((s = (s * 16807) % 2147483647) % 100000) / 100000;
}

// ---- Hand-drawn shapes (points → smooth path)

function smoothPath(pts) {
  if (pts.length < 2) return '';
  let d = `M${pts[0][0].toFixed(1)},${pts[0][1].toFixed(1)}`;
  for (let i = 0; i < pts.length - 1; i++) {
    const p0 = pts[i - 1] || pts[i];
    const p1 = pts[i];
    const p2 = pts[i + 1];
    const p3 = pts[i + 2] || p2;
    const c1 = [p1[0] + (p2[0] - p0[0]) / 6, p1[1] + (p2[1] - p0[1]) / 6];
    const c2 = [p2[0] - (p3[0] - p1[0]) / 6, p2[1] - (p3[1] - p1[1]) / 6];
    d += ` C${c1[0].toFixed(1)},${c1[1].toFixed(1)} ${c2[0].toFixed(1)},${c2[1].toFixed(1)} ${p2[0].toFixed(1)},${p2[1].toFixed(1)}`;
  }
  return d;
}
/** Wobble: slow drift plus a little jitter, like a hand. */
function wobble(pts, seed, amp = 1.6) {
  const r = rand(seed);
  const a = r() * 6.28;
  const b = r() * 6.28;
  return pts.map(([x, y], i) => {
    const k = i / Math.max(1, pts.length - 1);
    return [x + Math.sin(k * 5 + a) * amp + (r() - 0.5) * amp * 0.6, y + Math.cos(k * 4 + b) * amp + (r() - 0.5) * amp * 0.6];
  });
}
/** A rounded rectangle drawn in one go, starting top-left and running a little past the start. */
function roundRectPts(x, y, w, h, rad, step = 16) {
  rad = Math.min(rad, w / 2, h / 2);
  const segs = [];
  const arc = (cx, cy, a0) => {
    for (let i = 0; i <= 6; i++) {
      const a = a0 + (i / 6) * (Math.PI / 2);
      segs.push([cx + Math.cos(a) * rad, cy + Math.sin(a) * rad]);
    }
  };
  const line = (x0, y0, x1, y1) => {
    const n = Math.max(1, Math.round(Math.hypot(x1 - x0, y1 - y0) / step));
    for (let i = 0; i <= n; i++) segs.push([x0 + ((x1 - x0) * i) / n, y0 + ((y1 - y0) * i) / n]);
  };
  line(x + rad, y, x + w - rad, y);
  arc(x + w - rad, y + rad, -Math.PI / 2);
  line(x + w, y + rad, x + w, y + h - rad);
  arc(x + w - rad, y + h - rad, 0);
  line(x + w - rad, y + h, x + rad, y + h);
  arc(x + rad, y + h - rad, Math.PI / 2);
  line(x, y + h - rad, x, y + rad);
  arc(x + rad, y + rad, Math.PI);
  // run on past the start, like a pen that doesn't stop exactly where it began
  const extra = Math.max(2, Math.round(segs.length * 0.06));
  return [...segs, ...segs.slice(1, extra)];
}
function ellipsePts(cx, cy, rx, ry, a0, a1, n = 64) {
  const pts = [];
  for (let i = 0; i <= n; i++) {
    const a = a0 + ((a1 - a0) * i) / n;
    pts.push([cx + Math.cos(a) * rx, cy + Math.sin(a) * ry]);
  }
  return pts;
}
function wavyPts(x0, x1, y, amp, seed) {
  const r = rand(seed);
  const pts = [];
  const n = Math.max(4, Math.round((x1 - x0) / 14));
  for (let i = 0; i <= n; i++) pts.push([x0 + ((x1 - x0) * i) / n, y + Math.sin(i * 1.35 + r() * 0.6) * amp]);
  return pts;
}

// ---- The sketch: strokes and handwritten words, each with a start time and a group

const strokes = [];
const words = [];
let clipId = 0;
function stroke(pts, { start, dur, group, seed = 1, width = 1.8, color = INK, alpha = 0.9, twice = true, amp = 1.6 }) {
  for (let pass = 0; pass < (twice ? 2 : 1); pass++) {
    const el = document.createElementNS(NS, 'path');
    el.setAttribute('d', smoothPath(wobble(pts, seed * 7 + pass * 131, amp + pass * 0.8)));
    el.setAttribute('fill', 'none');
    el.setAttribute('stroke', color);
    el.setAttribute('stroke-width', String(pass ? width * 0.7 : width));
    el.setAttribute('stroke-linecap', 'round');
    el.setAttribute('stroke-linejoin', 'round');
    svg.append(el);
    const len = el.getTotalLength();
    el.style.strokeDasharray = `${len} ${len}`;
    const bb = el.getBBox();
    strokes.push({ el, len, start: start + pass * 0.12, dur, group, alpha: pass ? alpha * 0.45 : alpha, pass, x: (bb.x + bb.width / 2) / SW });
  }
}
function write(text, { x, y, size, width, start, dur, group, color = INK, rotate = 0, anchor = 'middle', weight = 600 }) {
  const id = `w${clipId++}`;
  const clip = document.createElementNS(NS, 'clipPath');
  clip.id = id;
  const rect = document.createElementNS(NS, 'rect');
  clip.append(rect);
  const el = document.createElementNS(NS, 'text');
  el.textContent = text;
  el.setAttribute('font-size', String(size));
  el.setAttribute('font-weight', String(weight));
  el.setAttribute('fill', color);
  el.setAttribute('text-anchor', anchor);
  el.setAttribute('dominant-baseline', 'central');
  el.setAttribute('x', String(x));
  el.setAttribute('y', String(y));
  if (width) {
    el.setAttribute('textLength', String(width));
    el.setAttribute('lengthAdjust', 'spacingAndGlyphs');
  }
  const g = document.createElementNS(NS, 'g');
  if (rotate) g.setAttribute('transform', `rotate(${rotate} ${x} ${y})`);
  g.append(clip, el);
  svg.append(g);
  const bb = el.getBBox();
  // the clip box grows from the left edge of the word, like it's being written
  rect.setAttribute('x', String(bb.x - 6));
  rect.setAttribute('y', String(bb.y - size * 0.4));
  rect.setAttribute('height', String(bb.height + size * 0.8));
  el.setAttribute('clip-path', `url(#${id})`);
  words.push({ el: g, rect, w: bb.width + 12, start, dur, group, x: (bb.x + bb.width / 2) / SW });
}
function arrow(x0, y0, x1, y1, { start, dur, group, bend = 0.25, seed = 3, color = NOTE }) {
  const mx = (x0 + x1) / 2 + (y1 - y0) * bend;
  const my = (y0 + y1) / 2 - (x1 - x0) * bend;
  const pts = [];
  for (let i = 0; i <= 16; i++) {
    const k = i / 16;
    pts.push([(1 - k) * (1 - k) * x0 + 2 * (1 - k) * k * mx + k * k * x1, (1 - k) * (1 - k) * y0 + 2 * (1 - k) * k * my + k * k * y1]);
  }
  stroke(pts, { start, dur, group, seed, color, width: 2, twice: false, amp: 1 });
  const a = Math.atan2(y1 - pts[14][1], x1 - pts[14][0]);
  for (const s of [-1, 1]) {
    const ax = x1 - Math.cos(a + s * 0.5) * 14;
    const ay = y1 - Math.sin(a + s * 0.5) * 14;
    stroke([[ax, ay], [x1, y1]], { start: start + dur * 0.9, dur: 0.15, group, seed: seed + s, color, width: 2, twice: false, amp: 0.3 });
  }
}

// ---- Reading the real page

let doc;
let real = {};
const box = (el) => {
  const r = el.getBoundingClientRect();
  return { x: r.left, y: r.top, w: r.width, h: r.height, cx: r.left + r.width / 2, cy: r.top + r.height / 2 };
};
/** The text of an element, line by line, with each line's box. */
function textLines(el) {
  const lines = [];
  const walker = doc.createTreeWalker(el, NodeFilter.SHOW_TEXT);
  for (let n = walker.nextNode(); n; n = walker.nextNode()) {
    const re = /\S+/g;
    for (let m = re.exec(n.data); m; m = re.exec(n.data)) {
      const range = doc.createRange();
      range.setStart(n, m.index);
      range.setEnd(n, m.index + m[0].length);
      // A word broken across lines ("ready-to-paste") has one box per line.
      for (const b of range.getClientRects()) {
        if (!b.width) continue;
        // same line if the box's middle sits within this line's height (spans like .shine shift it a little)
        const mid = (b.top + b.bottom) / 2;
        let line = lines.find((l) => mid > l.top && mid < l.bottom);
        if (!line) lines.push((line = { top: b.top, bottom: b.bottom, left: b.left, right: b.right, words: [] }));
        line.left = Math.min(line.left, b.left);
        line.right = Math.max(line.right, b.right);
        line.bottom = Math.max(line.bottom, b.bottom);
        line.words.push(m[0]);
      }
    }
  }
  return lines.map((l) => ({ text: l.words.join(' '), x: l.left, y: l.top, w: l.right - l.left, h: l.bottom - l.top }));
}

function build() {
  const q = (s) => doc.querySelector(s);
  const visible = (el) => el && el.getBoundingClientRect().width > 0;
  real = {
    bg: [q('#hero-bg')],
    nav: [q('.nav')],
    chip: [q('.hero-inner .chip')],
    title: [q('.hero-title')],
    lede: [q('.hero-lede')],
    cta: [...doc.querySelectorAll('.cta-row .btn')],
    fine: [q('.hero-inner .fine')],
    now: [q('#hero-now'), q('.scroll-cue')],
  };

  // Nav: the floating bar, the wordmark, the links and the button
  const nav = box(q('.nav'));
  stroke(roundRectPts(nav.x, nav.y, nav.w, nav.h, nav.h * 0.32), { start: 0.55, dur: 1.0, group: 'nav', seed: 11 });
  const wm = box(q('.wordmark'));
  write('hueloop', { x: wm.x, y: wm.cy, size: wm.h * 1.15, start: 0.95, dur: 0.55, group: 'nav', anchor: 'start', weight: 700 });
  const menu = q('.nav-menu');
  if (visible(menu)) {
    const m = box(menu);
    stroke(roundRectPts(m.x, m.y, m.w, m.h, 10), { start: 1.75, dur: 0.35, group: 'nav', seed: 31, twice: false });
    for (const [i, dy] of [-4, 4].entries()) stroke([[m.x + 12, m.cy + dy], [m.x + m.w - 12, m.cy + dy]], { start: 1.95 + i * 0.1, dur: 0.15, group: 'nav', seed: 32 + i, twice: false, amp: 0.4 });
  }
  const links = [...doc.querySelectorAll('.nav-links a, .nav-signin-wide')].filter(visible);
  links.forEach((a, i) => {
    const b = box(a);
    stroke(wavyPts(b.x, b.x + b.w, b.cy, 1.2, 20 + i), { start: 1.15 + i * 0.07, dur: 0.3, group: 'nav', seed: 20 + i, width: 1.6, twice: false });
  });
  const nb = box(q('.nav-actions .btn'));
  stroke(roundRectPts(nb.x, nb.y, nb.w, nb.h, nb.h / 2), { start: 1.45, dur: 0.45, group: 'nav', seed: 30 });
  write('Open Studio', { x: nb.cx, y: nb.cy, size: nb.h * 0.5, start: 1.7, dur: 0.35, group: 'nav' });

  // The live preset: Phantom Arc's two arcs of light (fitted to the preset's render, as parts of the frame)
  stroke(ellipsePts(ARC.cx * SW, ARC.cy * SH, ARC.rx * SW, ARC.ry * SH, Math.PI, Math.PI * 2, 80), { start: 1.25, dur: 1.7, group: 'arc', seed: 40, width: 2.2 });
  stroke(ellipsePts(RIM.cx * SW, RIM.cy * SH, RIM.rx * SW, RIM.ry * SH, Math.PI, Math.PI * 2, 80), { start: 1.55, dur: 1.6, group: 'arc', seed: 41, width: 1.4, alpha: 0.55, twice: false });

  // Chip, headline, lede, buttons, fine print
  const chip = box(q('.hero-inner .chip'));
  stroke(roundRectPts(chip.x, chip.y, chip.w, chip.h, chip.h / 2), { start: 2.05, dur: 0.45, group: 'chip', seed: 50 });
  const dot = box(q('.hero-inner .chip-dot'));
  stroke(ellipsePts(dot.cx, dot.cy, dot.w / 2, dot.h / 2, 0, Math.PI * 2.1, 20), { start: 2.25, dur: 0.25, group: 'chip', seed: 51, twice: false });
  const chipText = q('.hero-inner .chip > span:last-child');
  const ct = box(chipText);
  write(chipText.textContent.trim(), { x: ct.cx, y: chip.cy, size: chip.h * 0.55, width: ct.w, start: 2.35, dur: 0.4, group: 'chip' });

  const titleLines = textLines(q('.hero-title'));
  const lineGap = titleLines.length > 2 ? 1.5 / (titleLines.length - 1) : 0.75; // the headline always takes about the same time
  titleLines.forEach((l, i) => {
    write(l.text, { x: l.x + l.w / 2, y: l.y + l.h * 0.55, size: l.h * 0.92, width: l.w * 0.96, start: 2.45 + i * lineGap, dur: 0.85, group: 'title', weight: 700 });
  });
  const shine = textLines(q('.hero-title .shine'));
  const last = shine[shine.length - 1];
  if (last) stroke(wavyPts(last.x + 8, last.x + last.w - 8, last.y + last.h + 4, 2.6, 60), { start: 3.95, dur: 0.45, group: 'title', seed: 60, color: NOTE, width: 2.4, twice: false });

  textLines(q('.hero-lede')).forEach((l, i) => {
    stroke(wavyPts(l.x + 6, l.x + l.w - 6, l.y + l.h / 2, 2.2, 70 + i), { start: 3.55 + i * 0.16, dur: 0.4, group: 'lede', seed: 70 + i, width: 1.6, twice: false });
  });

  const btns = [...doc.querySelectorAll('.cta-row .btn')].map(box);
  const labels = ['Start creating — free →', '▶  See how it works'];
  btns.forEach((b, i) => {
    stroke(roundRectPts(b.x, b.y, b.w, b.h, b.h / 2), { start: 3.95 + i * 0.22, dur: 0.5, group: 'cta', seed: 80 + i });
    write(labels[i], { x: b.cx, y: b.cy, size: b.h * 0.48, start: 4.2 + i * 0.22, dur: 0.4, group: 'cta' });
  });
  const fine = box(q('.hero-inner .fine'));
  const dots = [];
  for (let x = fine.x + 10; x < fine.x + fine.w - 10; x += 22) dots.push(x);
  dots.forEach((x, i) => stroke([[x, fine.cy], [x + 9, fine.cy + 0.5]], { start: 4.45 + i * 0.012, dur: 0.12, group: 'fine', seed: 90 + i, width: 1.5, twice: false, amp: 0.3 }));

  const now = box(q('#hero-now'));
  if (now.w) {
    stroke(roundRectPts(now.x, now.y, now.w, now.h, 14), { start: 4.5, dur: 0.45, group: 'now', seed: 100 });
    write('live now ·  ·  ·', { x: now.x + 18, y: now.cy, size: Math.min(24, now.h * 0.4), start: 4.7, dur: 0.4, group: 'now', anchor: 'start' });
  }
  const cueEl = q('.scroll-cue');
  if (visible(cueEl)) {
    const cue = box(cueEl);
    stroke(roundRectPts(cue.x, cue.y, cue.w, cue.h, 12), { start: 4.65, dur: 0.3, group: 'now', seed: 110, twice: false });
  }

  // Margin notes
  const arcY = (x) => ARC.cy * SH - ARC.ry * SH * Math.sqrt(Math.max(0, 1 - ((x - ARC.cx * SW) / (ARC.rx * SW)) ** 2));
  const cta = btns[0];
  const title = box(q('.hero-title'));
  if (VERTICAL) {
    const nx = 0.62 * SW;
    const ny = (box(q('.hero-lede')).y + title.y + title.h) / 2 + 2;
    write('a live preset — loops forever', { x: nx, y: ny, size: NOTE_SIZE, start: 4.55, dur: 0.6, group: 'notes', color: NOTE, rotate: -4 });
    arrow(0.86 * SW, ny + 12, 0.9 * SW, arcY(0.9 * SW) - 10, { start: 4.9, dur: 0.35, group: 'notes', seed: 120 });
    stroke(ellipsePts(cta.cx, cta.cy, cta.w / 2 + 14, cta.h / 2 + 12, Math.PI * 0.95, Math.PI * 3.05, 48), { start: 4.95, dur: 0.6, group: 'notes', seed: 130, color: NOTE, width: 2, twice: false });
    write('free!', { x: cta.x + cta.w - 14, y: cta.y - 16, size: NOTE_SIZE, start: 5.35, dur: 0.35, group: 'notes', color: NOTE, rotate: -8 });
    write('big + calm', { x: title.x + 46, y: title.y - 10, size: NOTE_SIZE, start: 3.3, dur: 0.45, group: 'notes', color: NOTE, rotate: -6 });
  } else {
    write('a live preset — loops forever', { x: 0.85 * SW, y: 0.235 * SH, size: NOTE_SIZE, start: 4.55, dur: 0.6, group: 'notes', color: NOTE, rotate: -5 });
    const ax = 0.885 * SW;
    arrow(0.875 * SW, 0.275 * SH, ax, arcY(ax) - 14, { start: 4.9, dur: 0.35, group: 'notes', seed: 120 });
    stroke(ellipsePts(cta.cx, cta.cy, cta.w / 2 + 26, cta.h / 2 + 16, Math.PI * 0.95, Math.PI * 3.05, 48), { start: 4.95, dur: 0.6, group: 'notes', seed: 130, color: NOTE, width: 2.2, twice: false });
    write('free!', { x: cta.x - 64, y: cta.y - 22, size: NOTE_SIZE, start: 5.35, dur: 0.35, group: 'notes', color: NOTE, rotate: -8 });
    write('big + calm', { x: title.x + 40, y: title.y - 6, size: 28, start: 3.3, dur: 0.45, group: 'notes', color: NOTE, rotate: -6 });
  }

  // The 9:16 camera follows the pen: close on the nav, down the chip and headline to the buttons.
  const at = (sel) => box(q(sel));
  const lede = at('.hero-lede');
  camKeys = [
    { t: 0, x: nav.x + nav.w * 0.3, y: nav.cy + 40, s: 1.85 },
    { t: 1.1, x: nav.x + nav.w * 0.55, y: nav.cy + 60, s: 1.8 },
    { t: 2.0, x: chip.cx, y: chip.cy + 40, s: 1.65 },
    { t: 2.9, x: SW / 2, y: title.y + title.h * 0.35, s: 1.5 },
    { t: 3.8, x: SW / 2, y: title.y + title.h * 0.85, s: 1.45 },
    { t: 4.6, x: SW / 2, y: (lede.cy + cta.cy) / 2, s: 1.45 },
    { t: 5.2, x: SW / 2, y: cta.cy, s: 1.38 },
  ];
}
let camKeys = [];

/** Camera at time t (9:16): a smooth path through the keys, then a slow zoom out to the full page. */
function camera(t) {
  const k = camKeys;
  const end = k[k.length - 1];
  let x, y, s;
  if (t <= end.t) {
    let i = 0;
    while (i < k.length - 2 && t > k[i + 1].t) i++;
    const a = k[i];
    const b = k[i + 1];
    const h = b.t - a.t;
    const u = (t - a.t) / h;
    // Hermite curve with tangents from the neighbours: smooth through every key, never stopping
    const tan = (j, key) => (j <= 0 || j >= k.length - 1 ? 0 : (k[j + 1][key] - k[j - 1][key]) / (k[j + 1].t - k[j - 1].t));
    const hm = (key) => {
      const u2 = u * u;
      const u3 = u2 * u;
      return (2 * u3 - 3 * u2 + 1) * a[key] + (u3 - 2 * u2 + u) * h * tan(i, key) + (-2 * u3 + 3 * u2) * b[key] + (u3 - u2) * h * tan(i + 1, key);
    };
    x = hm('x');
    y = hm('y');
    s = hm('s');
  } else {
    // the slow ending: pull back to the whole page, slower and slower
    const e = 1 - Math.pow(1 - prog(t, end.t, DURATION - end.t), 4);
    x = end.x + (SW / 2 - end.x) * e;
    y = end.y + (SH / 2 - end.y) * e;
    s = end.s + (1.0 - end.s) * e;
  }
  // a little hand-held float, so the shot is never completely still
  x += Math.sin(t * 0.9) * 2.2;
  y += Math.cos(t * 0.7) * 1.8;
  const sc = Math.max(s, 1.004);
  // keep the page filling the frame
  const tx = Math.min(0, Math.max(SW - SW * sc, SW / 2 - x * sc));
  const ty = Math.min(0, Math.max(SH - SH * sc, SH / 2 - y * sc));
  return `translate(${tx.toFixed(2)}px, ${ty.toFixed(2)}px) scale(${sc.toFixed(4)})`;
}

// ---- Timeline

// When each part stops being a sketch and becomes the real thing.
const REVEAL = { bg: 5.0, arc: 5.3, nav: 5.55, chip: 5.85, title: 6.05, lede: 6.3, cta: 6.5, fine: 6.7, now: 6.85, notes: 6.6 };
const REAL_IN = 1.0; // seconds for a real part to come in
const SKETCH_OUT = 0.7;

function setReal(el, a, { move = true } = {}) {
  if (!el) return;
  el.style.setProperty('opacity', String(a), 'important');
  el.style.setProperty('filter', a >= 1 ? 'none' : `blur(${((1 - a) * 10).toFixed(2)}px)`, 'important');
  if (move) el.style.setProperty('translate', `0 ${((1 - a) * 12).toFixed(2)}px`, 'important');
}

let vtSent = 0; // seconds of page time already given to the iframe
function frame(t) {
  if (VERTICAL) {
    cam.style.transform = camera(t);
  } else {
    // Camera: still while it's a sketch, then a slow push-in that keeps slowing down until the end.
    const c = 1 - Math.pow(1 - prog(t, 4.8, DURATION - 4.8), 4);
    cam.style.transform = `scale(${1 + 0.025 * c})`;
  }

  grid.style.opacity = String(0.55 * prog(t, 0, 0.8) * (1 - inOut(prog(t, 4.9, 1.7))));

  for (const s of strokes) {
    const p = drawEase(prog(t, s.start, s.dur));
    s.el.style.strokeDashoffset = String(s.len * (1 - p));
    const fade = 1 - inOut(prog(t, REVEAL[s.group] - 0.15, SKETCH_OUT));
    s.el.style.opacity = String(p > 0 ? s.alpha * fade : 0);
  }
  for (const w of words) {
    const p = inOut(prog(t, w.start, w.dur));
    w.rect.setAttribute('width', String(w.w * p));
    w.el.style.opacity = String(1 - inOut(prog(t, REVEAL[w.group] - 0.15, SKETCH_OUT)));
  }

  // The real page, part by part. The preset blooms out from the arc.
  const bloom = inOut(prog(t, REVEAL.bg, 2.0));
  for (const el of real.bg) {
    const r = -30 + bloom * 160;
    const mask = `radial-gradient(ellipse 120% 110% at 50% 92%, #000 ${r}%, transparent ${r + 30}%)`;
    el.style.setProperty('-webkit-mask-image', mask, 'important');
    el.style.setProperty('mask-image', mask, 'important');
    el.style.setProperty('opacity', String(Math.min(1, bloom * 1.6)), 'important');
  }
  for (const g of ['nav', 'chip', 'title', 'lede', 'cta', 'fine', 'now']) {
    const a = out3(prog(t, REVEAL[g], REAL_IN));
    for (const el of real[g]) setReal(el, a, { move: g !== 'nav' });
  }

  // Page time: frozen while it's a sketch, then it runs (only in the renderer; a preview runs live).
  const rec = site.contentWindow.__rec;
  if (rec) {
    const want = Math.max(0, t - WAKE);
    if (want > vtSent) {
      // A big step (a render chunk starting mid-video) jumps straight there.
      rec.step((want - vtSent) * 1000, want - vtSent > 0.1);
      vtSent = want;
    }
    syncAnimations(vtSent);
  }
}
/** CSS animations in the page (the shine on "come alive.", the spinning dot) follow page time too. */
function syncAnimations(vt) {
  for (const a of doc.getAnimations()) {
    if (a.__t0 == null) a.__t0 = vt;
    a.pause();
    a.currentTime = (vt - a.__t0) * 1000;
  }
}

// ---- Start

const sleep = (ms) => new Promise((r) => setTimeout(r, ms));
const ready = (async () => {
  if (!site.contentDocument || site.contentDocument.readyState !== 'complete' || site.contentDocument.URL === 'about:blank') {
    await new Promise((r) => site.addEventListener('load', r, { once: true }));
  }
  doc = site.contentDocument;
  const st = doc.createElement('style');
  st.textContent = '.intro{opacity:1!important;transform:none!important;filter:none!important}*{transition:none!important}';
  doc.head.append(st);
  await Promise.all([document.fonts.load('600 40px Caveat'), document.fonts.ready, doc.fonts.ready]);
  // Let the page draw its first frames (and finish its preset counter, 1.3 s) before measuring.
  // Kept short: the hero moves on to its next preset after 10 s of page time, and the whole
  // animation should stay on Phantom Arc.
  const rec = site.contentWindow.__rec;
  for (let i = 0; i < 120; i++) {
    if (rec) rec.step(50);
    await sleep(rec ? 25 : 30);
    if (i >= 28 && doc.querySelector('#hero-bg.live')) break;
  }
  build();
  frame(0);
  document.title = 'ready';
})();

/** When things are drawn, for the sound: each stroke and word with its start, length and place. */
function timeline() {
  return {
    duration: DURATION,
    reveal: REVEAL,
    strokes: strokes.filter((s) => !s.pass).map((s) => ({ start: s.start, dur: s.dur, len: s.len, group: s.group, x: s.x })),
    words: words.map((w) => ({ start: w.start, dur: w.dur, w: w.w, group: w.group, x: w.x })),
  };
}

window.sketch = { ready, fps: FPS, duration: DURATION, format: FORMAT, timeline, async seek(t) { await ready; frame(t); } };

// Preview: open sketch.html in a browser and it plays (and loops) in real time.
if (!new URLSearchParams(location.search).has('render')) {
  ready.then(() => {
    const t0 = performance.now();
    const tick = (now) => {
      frame(((now - t0) / 1000) % (DURATION + 1));
      requestAnimationFrame(tick);
    };
    requestAnimationFrame(tick);
  });
}
