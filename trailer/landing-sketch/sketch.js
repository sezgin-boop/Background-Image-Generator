// Hueloop, sketched: an empty canvas, then a chalk sketch of a page draws itself (every line measured
// from the real page in the iframe), then each sketched part turns into the real one, and the camera
// settles very slowly.
//
//   sketch.html                    the home page, plays in real time (preview), 16:9
//   sketch.html?format=story       9:16 for Stories: the same desktop page on a dotted design canvas,
//                                  in close shots with hard cuts (each a smooth zoom in or out), then
//                                  a wide shot that comes alive and slowly zooms out
//   sketch.html?format=teaser&scene=presets
//                                  a 16:9 teaser: close shots with hard cuts, the page comes alive, a
//                                  cursor uses it, then a "coming soon" card. Scenes are in scenes.mjs
//                                  (home, presets, curves, colors, motion, export).
//   window.sketch.seek(t)          draws time t in seconds (render-sketch.mjs steps it frame by frame)
//
// When the page runs inside the renderer, the iframe's animation clock (window.__rec, injected by
// render-sketch.mjs) only moves when seek() moves it, so every frame is exact.

import { SCENES } from './scenes.mjs';
import { curveFn } from '/js/curves.js';

const $ = (s) => document.querySelector(s);
const params = new URLSearchParams(location.search);
// The page is always the desktop layout (1600×900); a Story frames it in 9:16, a teaser in 16:9.
const FORMATS = {
  landscape: { stage: [1600, 900], duration: 13 },
  story: { stage: [1080, 1920], duration: 14 },
  teaser: { stage: [1600, 900] },
};
const SCENE_ID = SCENES[params.get('scene')] ? params.get('scene') : 'home';
const HOME = SCENE_ID === 'home';
const SCENE = SCENES[SCENE_ID];
// The studio scenes are teasers only.
const FORMAT = !HOME ? 'teaser' : FORMATS[params.get('format')] ? params.get('format') : 'landscape';
const STORY = FORMAT === 'story';
const TEASER = FORMAT === 'teaser';
const PAGE_W = 1600;
const PAGE_H = 900;
const [STAGE_W, STAGE_H] = FORMATS[FORMAT].stage;
export const FPS = 30;
export const DURATION = TEASER ? SCENE.duration : FORMATS[FORMAT].duration;
// The "coming soon" card cuts in here (teasers only).
const END_AT = TEASER ? SCENE.endAt : Infinity;
$('#stage').style.width = `${STAGE_W}px`;
$('#stage').style.height = `${STAGE_H}px`;
if (STORY) document.body.classList.add('story');
if (TEASER) document.body.classList.add('teaser');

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
const ARC = { cx: 0.5, cy: 1.358, rx: 0.5625, ry: 0.988 };
const RIM = { cx: 0.5, cy: 1.111, rx: 0.79, ry: 1.136 };
const NOTE_SIZE = 30;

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
    strokes.push({ el, len, start: start + pass * 0.12, dur, group, alpha: pass ? alpha * 0.45 : alpha });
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
  words.push({ el: g, rect, w: bb.width + 12, start, dur, group });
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

function buildHome() {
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
  write('a live preset — loops forever', { x: 0.85 * SW, y: 0.235 * SH, size: NOTE_SIZE, start: 4.55, dur: 0.6, group: 'notes', color: NOTE, rotate: -5 });
  const ax = 0.885 * SW;
  arrow(0.875 * SW, 0.275 * SH, ax, arcY(ax) - 14, { start: 4.9, dur: 0.35, group: 'notes', seed: 120 });
  stroke(ellipsePts(cta.cx, cta.cy, cta.w / 2 + 26, cta.h / 2 + 16, Math.PI * 0.95, Math.PI * 3.05, 48), { start: 4.95, dur: 0.6, group: 'notes', seed: 130, color: NOTE, width: 2.2, twice: false });
  write('free!', { x: cta.x - 64, y: cta.y - 22, size: NOTE_SIZE, start: 5.35, dur: 0.35, group: 'notes', color: NOTE, rotate: -8 });
  write('big + calm', { x: title.x + 40, y: title.y - 6, size: 28, start: 3.3, dur: 0.45, group: 'notes', color: NOTE, rotate: -6 });

  // The Story and the teaser: separate shots with hard cuts between them, each with one smooth zoom
  // in or out (page px; s = zoom). The last shot is wide and slows down as the page comes alive.
  const at = (sel) => box(q(sel));
  const lede = at('.hero-lede');
  const tl = textLines(q('.hero-title'));
  const l1 = tl[0] || title;
  const l2 = tl[tl.length - 1] || title;
  const l1y = l1.y + l1.h / 2;
  const l2y = l2.y + l2.h / 2;
  const btnsMid = btns.length > 1 ? (btns[0].cx + btns[1].cx) / 2 : cta.cx;
  if (TEASER) {
    // 16:9: the frame is the page's shape, so every shot is a crop of it (zoom ≥ 1, kept inside).
    shots = [
      { t: 0, from: { x: wm.x + 290, y: nav.cy + 120, s: 2.0 }, to: { x: wm.x + 330, y: nav.cy + 110, s: 2.25 } },
      { t: 1.9, from: { x: PAGE_W / 2, y: (chip.cy + l1y) / 2 + 30, s: 1.75 }, to: { x: PAGE_W / 2, y: (chip.cy + l1y) / 2 + 30, s: 1.55 } },
      { t: 3.4, from: { x: l2.x + l2.w / 2, y: (l2y + lede.cy) / 2, s: 1.5 }, to: { x: l2.x + l2.w / 2, y: (l2y + lede.cy) / 2 - 10, s: 1.7 } },
      { t: 4.9, from: { x: btnsMid, y: cta.cy - 10, s: 2.3 }, to: { x: btnsMid, y: cta.cy - 10, s: 2.0 } },
      { t: 6.3, from: { x: PAGE_W / 2, y: PAGE_H / 2, s: 1.16 }, to: { x: PAGE_W / 2, y: PAGE_H / 2, s: 1 }, slowEnd: true },
    ];
    return;
  }
  shots = [
    { t: 0, from: { x: wm.x + 190, y: nav.cy + 260, s: 2.1 }, to: { x: wm.x + 270, y: nav.cy + 250, s: 2.35 } },
    { t: 1.9, from: { x: PAGE_W / 2, y: (chip.cy + l1y) / 2 + 40, s: 1.45 }, to: { x: PAGE_W / 2, y: (chip.cy + l1y) / 2 + 40, s: 1.32 } },
    { t: 3.4, from: { x: l2.x + l2.w / 2, y: (l2y + lede.cy) / 2, s: 1.08 }, to: { x: l2.x + l2.w / 2, y: (l2y + lede.cy) / 2 - 10, s: 1.2 } },
    { t: 4.9, from: { x: btnsMid, y: cta.cy - 20, s: 2.0 }, to: { x: btnsMid, y: cta.cy - 20, s: 1.75 } },
    { t: 6.3, from: { x: PAGE_W / 2, y: PAGE_H / 2 - 20, s: 0.8 }, to: { x: PAGE_W / 2, y: PAGE_H / 2 - 20, s: 0.64 }, slowEnd: true },
  ];
}
let shots = [];

// ---- Sketching any page: buttons as boxes, labels in handwriting, longer text as scribbles,
// images as crossed boxes, sliders as a line with a knob (used by the studio scenes)

let win;
let seedN = 1000;
function alphaOf(c) {
  if (!c || c === 'transparent') return 0;
  const inner = c.slice(c.indexOf('(') + 1, c.lastIndexOf(')'));
  const slash = inner.split('/');
  if (slash.length > 1) return parseFloat(slash[1]) * (slash[1].includes('%') ? 0.01 : 1);
  const parts = inner.split(',');
  return parts.length === 4 ? parseFloat(parts[3]) : 1;
}
/** The part of the page a node can be seen in: the page, cut by every scrolling or clipping parent. */
function clipOf(el, root) {
  let r = { l: 0, t: 0, r: PAGE_W, b: PAGE_H };
  for (let p = el.parentElement; p && p !== doc.documentElement; p = p.parentElement) {
    const o = win.getComputedStyle(p).overflow;
    if (o !== 'visible') {
      const b = p.getBoundingClientRect();
      r = { l: Math.max(r.l, b.left), t: Math.max(r.t, b.top), r: Math.min(r.r, b.right), b: Math.min(r.b, b.bottom) };
    }
    if (p === root) break;
  }
  return r;
}
const within = (b, c, tol = 2) => b.width > 0 && b.height > 0 && b.left >= c.l - tol && b.top >= c.t - tol && b.right <= c.r + tol && b.bottom <= c.b + tol;
function lineSegs(x, y, w, h) {
  return [[[x, y], [x + w, y]], [[x + w, y], [x + w, y + h]], [[x + w, y + h], [x, y + h]], [[x, y + h], [x, y]]];
}
/**
 * Sketches everything visible in `root` between `start` and `start + dur`, in reading order.
 * skip: selector of parts to leave out (a scene draws those itself).
 */
function autoSketch(root, { start, dur, group, skip = '', text = true, icons = true }) {
  if (!root) return;
  const items = [];
  const add = (kind, b, draw) => items.push({ kind, b, draw });
  for (const el of [root, ...root.querySelectorAll('*')]) {
    if (skip && el.closest(skip)) continue;
    if (el.closest('svg') && el.tagName.toLowerCase() !== 'svg') continue;
    if (!el.checkVisibility({ opacityProperty: true, visibilityProperty: true })) continue;
    const b = el.getBoundingClientRect();
    if (!within(b, clipOf(el, root))) continue;
    const cs = win.getComputedStyle(el);
    const tag = el.tagName.toLowerCase();
    const x = b.left;
    const y = b.top;
    const w = b.width;
    const h = b.height;
    const rad = Math.min(parseFloat(cs.borderTopLeftRadius) || 0, h / 2, w / 2);
    if (tag === 'svg') {
      if (icons && w <= 32 && h <= 32 && w >= 8) {
        add('icon', b, (st, seed) => stroke(ellipsePts(x + w / 2, y + h / 2, w * 0.36, h * 0.36, 0, Math.PI * 2.15, 18), { start: st, dur: 0.25, group, seed, width: 1.4, alpha: 0.6, twice: false, amp: 0.5 }));
      }
      continue;
    }
    if (tag === 'input' && el.type === 'range') {
      const k = (Number(el.value) - Number(el.min || 0)) / ((Number(el.max || 100) - Number(el.min || 0)) || 1);
      const kx = x + 8 + (w - 16) * clamp01(k);
      add('slider', b, (st, seed) => {
        stroke([[x + 2, y + h / 2], [x + w - 2, y + h / 2]], { start: st, dur: 0.35, group, seed, width: 1.6, twice: false, amp: 0.8 });
        stroke(ellipsePts(kx, y + h / 2, 7, 7, 0, Math.PI * 2.2, 16), { start: st + 0.25, dur: 0.2, group, seed: seed + 1, width: 1.8, twice: false, amp: 0.4 });
      });
      continue;
    }
    if (tag === 'img' || tag === 'canvas' || tag === 'video') {
      if (w < 16 || h < 12) continue;
      add('image', b, (st, seed) => {
        stroke(roundRectPts(x, y, w, h, rad, 14), { start: st, dur: 0.35, group, seed, width: 1.6, twice: false, amp: 1 });
        stroke([[x + 4, y + 4], [x + w - 4, y + h - 4]], { start: st + 0.25, dur: 0.18, group, seed: seed + 1, width: 1.2, alpha: 0.5, twice: false, amp: 0.8 });
        stroke([[x + w - 4, y + 4], [x + 4, y + h - 4]], { start: st + 0.35, dur: 0.18, group, seed: seed + 2, width: 1.2, alpha: 0.5, twice: false, amp: 0.8 });
      });
      continue;
    }
    if (tag === 'input' && /^(text|search|email|number|)$/.test(el.type) && el.value) {
      const fs = parseFloat(cs.fontSize) || 14;
      const px = x + (parseFloat(cs.paddingLeft) || 6);
      add('text', { left: px, top: y, width: w, height: h }, (st) => write(el.value, { x: px, y: y + h / 2, size: fs * 1.35, start: st, dur: 0.35, group, anchor: 'start' }));
    }
    const filled = alphaOf(cs.backgroundColor) > 0.035 || (cs.backgroundImage !== 'none' && !cs.backgroundImage.startsWith('url'));
    const sides = ['Top', 'Right', 'Bottom', 'Left'].map((sd) => (parseFloat(cs[`border${sd}Width`]) >= 0.5 && alphaOf(cs[`border${sd}Color`]) > 0.06));
    const control = /^(button|input|select|textarea)$/.test(tag) || el.getAttribute('role') === 'tab';
    if (w > PAGE_W * 0.95 && h > PAGE_H * 0.9) continue; // the page itself
    if (filled || control || sides.every(Boolean)) {
      if (w < 6 || h < 6) continue;
      add('box', b, (st, seed) => stroke(roundRectPts(x, y, w, h, rad, 14), { start: st, dur: Math.min(0.5, 0.25 + (w + h) / 3000), group, seed, width: 1.7, twice: w * h < 120000, amp: 1.2 }));
    } else if (sides.some(Boolean)) {
      // a divider: only the sides that have a border
      const segs = lineSegs(x, y, w, h).filter((_, i) => sides[i]);
      add('line', b, (st, seed) => segs.forEach((sg, i) => stroke(sg, { start: st + i * 0.1, dur: 0.4, group, seed: seed + i, width: 1.5, alpha: 0.7, twice: false, amp: 1 })));
    }
  }
  // Text: short labels in handwriting, longer text as a scribble per line.
  if (text) {
    const walker = doc.createTreeWalker(root, NodeFilter.SHOW_TEXT);
    for (let n = walker.nextNode(); n; n = walker.nextNode()) {
      const str = n.data.replace(/\s+/g, ' ').trim();
      const el = n.parentElement;
      if (!str || !el || (skip && el.closest(skip)) || el.closest('svg, style, script')) continue;
      if (!el.checkVisibility({ opacityProperty: true, visibilityProperty: true })) continue;
      const clip = clipOf(n, root); // the text's own element counts too (labels cut off with …)
      const lines = [];
      const re = /\S+/g;
      for (let m = re.exec(n.data); m; m = re.exec(n.data)) {
        const range = doc.createRange();
        range.setStart(n, m.index);
        range.setEnd(n, m.index + m[0].length);
        for (const bb of range.getClientRects()) {
          if (!bb.width) continue;
          const mid = (bb.top + bb.bottom) / 2;
          let line = lines.find((l) => mid > l.top && mid < l.bottom);
          if (!line) lines.push((line = { top: bb.top, bottom: bb.bottom, left: bb.left, right: bb.right, words: [] }));
          line.left = Math.min(line.left, bb.left);
          line.right = Math.max(line.right, bb.right);
          line.words.push(m[0]);
        }
      }
      const fs = parseFloat(win.getComputedStyle(el).fontSize) || 14;
      const short = lines.length === 1 && str.length <= 30;
      for (const [i, l] of lines.entries()) {
        // a label cut off on the right is written up to the cut
        const right = Math.min(l.right, clip.r);
        const b = { left: l.left, top: l.top, right, bottom: l.bottom, width: right - l.left, height: l.bottom - l.top };
        if (b.width < 8 || !within(b, clip)) continue;
        const cy = (l.top + l.bottom) / 2;
        if (short) {
          add('text', b, (st) => write(l.words.join(' '), { x: l.left, y: cy, size: fs * 1.4, width: b.width, start: st, dur: 0.3 + Math.min(0.3, str.length / 60), group, anchor: 'start' }));
        } else {
          add('text', b, (st, seed) => stroke(wavyPts(l.left + 2, right - 2, cy, Math.min(2.2, fs * 0.14), seed), { start: st + i * 0.05, dur: 0.35, group, seed, width: 1.4, alpha: 0.75, twice: false }));
        }
      }
    }
  }
  // One drawing per spot (a thumbnail and its frame, a button and its focus box), then in reading order.
  const rank = { image: 0, slider: 1, box: 2, line: 3, icon: 4, text: 5 };
  items.sort((a, b) => rank[a.kind] - rank[b.kind]);
  const kept = [];
  for (const it of items) {
    if (it.kind !== 'text' && it.kind !== 'icon' && kept.some((k) => k.kind !== 'text' && Math.abs(k.b.left - it.b.left) < 4 && Math.abs(k.b.top - it.b.top) < 4 && Math.abs(k.b.width - it.b.width) < 6 && Math.abs(k.b.height - it.b.height) < 6)) continue;
    kept.push(it);
  }
  kept.sort((a, b) => Math.round(a.b.top / 40) - Math.round(b.b.top / 40) || a.b.left - b.b.left || rank[a.kind] - rank[b.kind]);
  const n = kept.length;
  kept.forEach((it, i) => it.draw(start + (n > 1 ? (dur - 0.4) * (i / (n - 1)) : 0), seedN++ * 3));
}

// ---- The studio scenes: the scene sketches the page, then a cursor uses it (scenes.mjs)

let actions = [];
let cursorStart = [PAGE_W * 0.62, PAGE_H * 0.78];
function el(sel, text) {
  const all = [...doc.querySelectorAll(sel)].filter((e) => e.checkVisibility() && (!text || e.textContent.trim().includes(text)));
  return all[0] || null;
}
const center = (e) => {
  const b = e.getBoundingClientRect();
  return [b.left + b.width / 2, b.top + b.height / 2];
};
function buildScene() {
  const q = (s) => doc.querySelector(s);
  real = Object.fromEntries(Object.entries(SCENE.groups).map(([g, sel]) => [g, [...doc.querySelectorAll(sel)]]));
  const api = {
    doc, win, q, el, box, center, textLines, autoSketch, stroke, write, arrow, roundRectPts, ellipsePts, wavyPts,
    INK, NOTE, NOTE_SIZE, PAGE_W, PAGE_H, curveFn, studio: win.backdrop,
    note: (text, x, y, o = {}) => write(text, { x, y, size: NOTE_SIZE, color: NOTE, group: 'notes', dur: 0.5, ...o }),
  };
  SCENE.sketch(api);
  shots = SCENE.shots(api);
  actions = (SCENE.actions ? SCENE.actions(api) : []).map((a) => ({ ...a }));
  if (SCENE.cursorStart) cursorStart = SCENE.cursorStart;
  sceneApi = api;
}
let sceneApi;

/** Finds the target of a cursor move: a selector, [selector, text], an element function or a point. */
function resolve(target) {
  if (typeof target === 'function') target = target(sceneApi);
  if (typeof target === 'string') target = el(target);
  else if (Array.isArray(target) && typeof target[0] === 'string') target = el(target[0], target[1]);
  if (!target) return null;
  return Array.isArray(target) ? target : center(target);
}
let curEnd = null;
let fired = 0;
const easeMove = (x) => (x < 0.5 ? 4 * x * x * x : 1 - Math.pow(-2 * x + 2, 3) / 2);
/** Runs the scene's actions up to time t (in order, each once) and returns the cursor. */
function runActions(t) {
  if (!curEnd) curEnd = cursorStart;
  for (; fired < actions.length && actions[fired].t <= t; fired++) {
    const a = actions[fired];
    if (a.move) {
      a.from = curEnd;
      a.to = resolve(a.move) || curEnd;
      curEnd = a.to;
    }
    if (a.click) {
      const target = a.click === true ? doc.elementFromPoint(curEnd[0], curEnd[1]) : typeof a.click === 'string' ? el(a.click) : el(...a.click);
      const hit = target && (target.closest('button, a, [role=tab], label, input') || target);
      if (hit) hit.click();
    }
    if (a.drag) a.from = curEnd;
    if (a.run) a.run(sceneApi);
  }
  // drags run every frame they cover (and once more at their end if a seek jumped past)
  for (const a of actions.slice(0, fired)) {
    if (!a.drag || a.done) continue;
    const p = prog(t, a.t, a.dur);
    a.pos = a.drag(sceneApi, p, a.from) || a.pos || a.from;
    if (p >= 1) {
      a.done = true;
      curEnd = a.pos;
    }
  }
  // where the cursor is now
  let pos = cursorStart;
  let down = false;
  for (const a of actions.slice(0, fired)) {
    if (a.move) pos = a.from.map((v, i) => v + (a.to[i] - v) * easeMove(prog(t, a.t, a.dur || 0.7)));
    if (a.drag) {
      pos = a.pos || a.from;
      down = t < a.t + a.dur;
    }
  }
  const lastClick = [...actions.slice(0, fired)].reverse().find((a) => a.click || a.drag);
  return { pos, down, clickAge: lastClick ? t - lastClick.t : Infinity };
}

function drawCursor(t, cam) {
  const c = $('#cursor');
  const ring = $('#ring');
  if (!actions.length || t >= END_AT) {
    c.setAttribute('opacity', '0');
    ring.setAttribute('opacity', '0');
    return;
  }
  const { pos, down, clickAge } = runActions(t);
  if (COVER) {
    // stills for the post covers: the clicks happen, the cursor isn't shown
    c.setAttribute('opacity', '0');
    ring.setAttribute('opacity', '0');
    return;
  }
  const vis = prog(t, actions[0].t - 0.35, 0.3);
  const k = 1.5 / Math.pow(cam.s, 0.6); // about the same size on screen at any zoom
  const press = down || clickAge < 0.12 ? 0.86 : 1;
  c.setAttribute('opacity', String(vis));
  c.setAttribute('transform', `translate(${pos[0].toFixed(1)} ${pos[1].toFixed(1)}) scale(${(k * press).toFixed(3)})`);
  const rk = clickAge / 0.45;
  if (rk >= 0 && rk <= 1) {
    ring.setAttribute('opacity', String(1 - rk));
    ring.setAttribute('cx', pos[0].toFixed(1));
    ring.setAttribute('cy', pos[1].toFixed(1));
    ring.setAttribute('r', String((10 + rk * 22) * k * 0.7));
  } else ring.setAttribute('opacity', down ? '0.8' : '0');
}

function shotAt(t) {
  let i = 0;
  while (i < shots.length - 1 && t >= shots[i + 1].t) i++;
  return i;
}
/** The camera at time t: which shot we're in (hard cuts), and its smooth zoom. */
function camera(t) {
  const i = shotAt(t);
  const shot = shots[i];
  const end = i < shots.length - 1 ? shots[i + 1].t : Math.min(DURATION, END_AT);
  const p = prog(t, shot.t, end - shot.t);
  const e = shot.slowEnd ? 1 - Math.pow(1 - p, 4) : 0.5 - 0.5 * Math.cos(Math.PI * p); // the ending keeps slowing down
  let x = shot.from.x + (shot.to.x - shot.from.x) * e;
  let y = shot.from.y + (shot.to.y - shot.from.y) * e;
  const s = Math.exp(Math.log(shot.from.s) + (Math.log(shot.to.s) - Math.log(shot.from.s)) * e);
  if (TEASER) {
    // keep the page filling the frame
    const hw = STAGE_W / 2 / s;
    const hh = STAGE_H / 2 / s;
    x = Math.min(PAGE_W - hw, Math.max(hw, x));
    y = Math.min(PAGE_H - hh, Math.max(hh, y));
  }
  return { x, y, s };
}

// ---- Timeline

// When each part stops being a sketch and becomes the real thing (in a Story or teaser, during the
// wide shot). "live" notes are written on the real page and stay.
const SHIFT = STORY || TEASER ? 1.4 : 0;
const REVEAL = HOME
  ? Object.fromEntries(Object.entries({ bg: 5.0, arc: 5.3, nav: 5.55, chip: 5.85, title: 6.05, lede: 6.3, cta: 6.5, fine: 6.7, now: 6.85, notes: 6.6 }).map(([k, v]) => [k, v + SHIFT]))
  : { ...SCENE.reveal };
REVEAL.live = Infinity;
REVEAL.frameline ??= REVEAL.bg + 0.6;
const REVEAL_AS_SET = { ...REVEAL };
// Post covers (?cover): the whole page at once, as the finished sketch (nothing turns real) or as the
// real page; render-sketch.mjs --covers switches with window.sketch.cover('sketch' | 'real').
const COVER = params.has('cover');
function coverMode(kind) {
  for (const k of Object.keys(REVEAL)) REVEAL[k] = kind === 'sketch' ? Infinity : REVEAL_AS_SET[k];
}
// The page wakes up (its live preset starts moving) a little before the reveal. On the home page,
// late enough that it stays on its first preset (Phantom Arc) to the end: the hero moves on after
// 10 s of page time.
const WAKE = HOME ? Math.min(REVEAL.bg - 0.2, DURATION - 8.2) : SCENE.wake ?? REVEAL.bg - 0.3;
const REAL_IN = 1.0; // seconds for a real part to come in
const SKETCH_OUT = 0.7;

function setReal(el, a, { move = true } = {}) {
  if (!el) return;
  if (!HOME && a >= 1) {
    // fully real: the page's own styles again
    for (const p of ['opacity', 'filter', 'translate']) el.style.removeProperty(p);
    return;
  }
  el.style.setProperty('opacity', String(a), 'important');
  el.style.setProperty('filter', a >= 1 ? 'none' : `blur(${((1 - a) * 10).toFixed(2)}px)`, 'important');
  if (move) el.style.setProperty('translate', `0 ${((1 - a) * 12).toFixed(2)}px`, 'important');
}

// The ending: the page fades to black, the card fades in from black, and at the very end it fades
// back out to black.
const FADE_OUT = 0.5; // the page, before END_AT
const CARD_IN = [0.12, 0.6]; // after END_AT: start, length
const CARD_OUT = 0.75; // the card, at the end
function endCard(t) {
  const card = $('#endcard');
  const world = $('#world');
  if (t < END_AT) {
    card.style.display = 'none';
    world.style.visibility = '';
    world.style.opacity = END_AT < Infinity ? String(1 - inOut(prog(t, END_AT - FADE_OUT, FADE_OUT))) : '';
    return false;
  }
  // the page behind stops (and isn't drawn)
  card.style.display = 'block';
  world.style.visibility = 'hidden';
  const e = t - END_AT;
  card.style.opacity = String(inOut(prog(e, ...CARD_IN)) * (1 - inOut(prog(t, DURATION - CARD_OUT, CARD_OUT))));
  const z = 1 - Math.pow(1 - prog(e, 0, DURATION - END_AT), 3);
  card.querySelector('.ec-in').style.transform = `scale(${(1 + 0.045 * z).toFixed(4)})`;
  $('#ec-rect').setAttribute('width', String(520 * inOut(prog(e, 0.5, 0.8))));
  const line = $('#ec-line');
  const len = line.getTotalLength();
  line.style.strokeDasharray = `${len} ${len}`;
  line.style.strokeDashoffset = String(len * (1 - drawEase(prog(e, 1.2, 0.35))));
  card.querySelector('.ec-url').style.opacity = String(out3(prog(e, 1.35, 0.6)));
  return true;
}

// Smooth zooms (teasers in the renderer, ?post): the browser snaps the page to whole pixels, so a
// slow zoom made with a CSS transform moves in 1 px jumps. Instead each shot is drawn with a still
// camera wide enough for the whole shot (`framing`), and the renderer cuts the moving camera's view
// out of that picture (`crop`) with smooth resampling.
const POST = TEASER && params.has('post') && !COVER;
const framings = [];
function framing(i) {
  if (framings[i]) return framings[i];
  const t0 = shots[i].t;
  const t1 = i < shots.length - 1 ? shots[i + 1].t : Math.min(DURATION, END_AT);
  let l = Infinity;
  let top = Infinity;
  let r = -Infinity;
  let b = -Infinity;
  for (let k = 0; k <= 40; k++) {
    const c = camera(t0 + (t1 - t0 - 1e-4) * (k / 40));
    l = Math.min(l, c.x - STAGE_W / 2 / c.s);
    r = Math.max(r, c.x + STAGE_W / 2 / c.s);
    top = Math.min(top, c.y - STAGE_H / 2 / c.s);
    b = Math.max(b, c.y + STAGE_H / 2 / c.s);
  }
  const s = Math.max(1, Math.min(STAGE_W / (r - l), STAGE_H / (b - top)) * 0.995);
  const hw = STAGE_W / 2 / s;
  const hh = STAGE_H / 2 / s;
  framings[i] = { s, x: Math.min(PAGE_W - hw, Math.max(hw, (l + r) / 2)), y: Math.min(PAGE_H - hh, Math.max(hh, (top + b) / 2)) };
  return framings[i];
}
/** The part of the stage (CSS px) the camera sees at time t, in the still shot's picture. */
function crop(t) {
  if (!POST || t >= END_AT) return { x: 0, y: 0, w: STAGE_W, h: STAGE_H };
  const c = framing(shotAt(t));
  const f = camera(t);
  return {
    x: c.s * (f.x - STAGE_W / 2 / f.s - c.x) + STAGE_W / 2,
    y: c.s * (f.y - STAGE_H / 2 / f.s - c.y) + STAGE_H / 2,
    w: (STAGE_W * c.s) / f.s,
    h: (STAGE_H * c.s) / f.s,
  };
}

function worldTransform({ x, y, s }) {
  return STORY
    ? `translate(${STAGE_W / 2}px, ${STAGE_H / 2}px) scale(${s.toFixed(5)}) translate(${(-x).toFixed(3)}px, ${(-y).toFixed(3)}px)`
    : `scale(${s.toFixed(5)}) translate(${(STAGE_W / 2 / s - x).toFixed(3)}px, ${(STAGE_H / 2 / s - y).toFixed(3)}px)`;
}

let vtSent = 0; // seconds of page time already given to the iframe
function frame(t) {
  if (endCard(t)) return;
  let cam1 = { s: 1 };
  if (STORY || TEASER) {
    cam1 = camera(t);
    $('#world').style.transform = worldTransform(COVER ? { x: PAGE_W / 2, y: PAGE_H / 2, s: 1 } : POST ? framing(shotAt(t)) : cam1);
  }
  if (STORY) {
    // the canvas around the page: in with the sketch, dimmed once the page is real
    const boardIn = prog(t, 0, 0.8);
    const boardDim = 1 - 0.65 * inOut(prog(t, REVEAL.bg, 2.5));
    $('#board').style.opacity = String(boardIn * boardDim);
    $('#label').style.opacity = String(boardIn * (1 - 0.5 * inOut(prog(t, REVEAL.bg, 2.5))));
  } else if (!TEASER) {
    // Camera: still while it's a sketch, then a slow push-in that keeps slowing down until the end.
    const c = 1 - Math.pow(1 - prog(t, 4.8, DURATION - 4.8), 4);
    cam.style.transform = `scale(${1 + 0.025 * c})`;
  }

  grid.style.opacity = String(0.55 * prog(t, 0, 0.8) * (1 - inOut(prog(t, REVEAL.bg - 0.1, 1.7))));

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

  // The real page, part by part. The preset (or the studio's canvas) blooms out.
  const bloom = inOut(prog(t, REVEAL.bg, 2.0));
  for (const el of real.bg) {
    const r = -30 + bloom * 160;
    const mask = `radial-gradient(ellipse 120% 110% at ${HOME ? '50% 92%' : SCENE.bloomAt || '50% 50%'}, #000 ${r}%, transparent ${r + 30}%)`;
    if (!HOME && bloom >= 1) {
      for (const p of ['-webkit-mask-image', 'mask-image', 'opacity']) el.style.removeProperty(p);
      continue;
    }
    el.style.setProperty('-webkit-mask-image', mask, 'important');
    el.style.setProperty('mask-image', mask, 'important');
    el.style.setProperty('opacity', String(Math.min(1, bloom * 1.6)), 'important');
  }
  if (STORY) $('#glow').style.opacity = String(bloom * 0.9);
  for (const g of Object.keys(real)) {
    if (g === 'bg') continue;
    const a = out3(prog(t, REVEAL[g], REAL_IN));
    for (const el of real[g]) setReal(el, a, { move: g !== 'nav' && g !== 'top' });
  }

  // The cursor (and the clicks and drags it makes) on the real page.
  if (!HOME) drawCursor(t, cam1);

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
// Studio text uses the system font (SF on a Mac); Inter keeps it the same on every machine.
const STUDIO_CSS = `
@font-face{font-family:Inter;src:url(/trailer/fonts/Inter.woff2) format("woff2");font-weight:100 900}
@font-face{font-family:"JetBrains Mono";src:url(/trailer/fonts/JetBrainsMono.woff2) format("woff2");font-weight:100 900}
:root{--font:Inter,system-ui,sans-serif!important;--mono:"JetBrains Mono",monospace!important}
*{transition:none!important;caret-color:transparent!important}
`;
const ready = (async () => {
  const loaded = new Promise((r) => site.addEventListener('load', r, { once: true }));
  site.src = HOME ? '/index.html' : SCENE.url;
  await loaded;
  doc = site.contentDocument;
  win = site.contentWindow;
  const st = doc.createElement('style');
  st.textContent = HOME ? '.intro{opacity:1!important;transform:none!important;filter:none!important}*{transition:none!important}' : STUDIO_CSS;
  doc.head.append(st);
  await Promise.all([document.fonts.load('600 40px Caveat'), document.fonts.load('900 100px Outfit'), document.fonts.ready, doc.fonts.ready]);
  const rec = win.__rec;
  if (HOME) {
    // Let the page draw its first frames (and finish its preset counter, 1.3 s) before measuring.
    // Kept short: the hero moves on to its next preset after 10 s of page time, and the whole
    // animation should stay on Phantom Arc.
    for (let i = 0; i < 120; i++) {
      if (rec) rec.step(50);
      await sleep(rec ? 25 : 30);
      if (i >= 28 && doc.querySelector('#hero-bg.live')) break;
    }
    buildHome();
  } else {
    // The studio: steady 1/60 s frames, so its preview stays at full resolution.
    if (rec) rec.sub = 1000 / 60;
    const settle = async (ms) => {
      for (let w = 0; w < ms; w += 50) {
        if (rec) rec.step(50);
        await sleep(25);
      }
    };
    await settle(1500);
    for (const fn of SCENE.setup || []) {
      await fn({ doc, win, el, studio: win.backdrop });
      await settle(600);
    }
    // wait for the thumbnails (and anything else the scene needs) to be drawn, up to 60 s
    for (let i = 0; i < 1200 && !(SCENE.ready ? SCENE.ready({ doc, win, el }) : true); i++) await settle(50);
    await doc.fonts.ready;
    buildScene();
  }
  frame(0);
  document.title = 'ready';
})();

window.sketch = { ready, fps: FPS, duration: DURATION, format: FORMAT, scene: SCENE_ID, async seek(t) { await ready; frame(t); }, crop, cover: coverMode };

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
