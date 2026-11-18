// Draws and encodes one of the native-looking reels (tools/reels/native-reels.js) for
// tools/make-reels.mjs, 1080 × 1920 at 30 fps: a 'phone' reel (a screen recording of the real
// studio, from the pictures tools/reels/capture-phone.mjs took, with the backgrounds moving in it)
// or a 'mood' reel (one background and one quiet line, as long as its loop so it loops seamlessly).
// ?reel=<name>; &at=1.2,5 draws just those moments as PNGs; &bg=0.67 draws the backgrounds smaller
// and scales them up (much quicker without a graphics chip; the words stay sharp).

import { Renderer } from '/js/renderer.js';
import { renderFrame } from '/js/frame.js';
import { SCENE_PRESETS } from '/js/presets.js';
import { hydrate, clone } from '/js/state.js';
import { whenAssetsReady } from '/js/layers.js';
import { PALETTES, applyPalette } from '/js/palettes.js';
import { NATIVE } from './native-reels.js';
import { encodeReel, save, picture } from './encode.js';
import { drawWordmark } from './brand.js';

const q = new URLSearchParams(location.search);
const name = q.get('reel');
const BG = Math.min(1, Math.max(0.25, Number(q.get('bg')) || 1));
const reel = NATIVE[name];
if (!reel) throw new Error(`no reel ${name}`);
// A 'wallpaper' reel can be wide (1920 × 1080, for YouTube); everything else is 1080 × 1920.
const WIDE = reel.kind === 'wallpaper' && reel.wide;
const W = WIDE ? 1920 : 1080;
const H = WIDE ? 1080 : 1920;
const FPS = 30;

const out = document.getElementById('out');
out.width = W;
out.height = H;
const ctx = out.getContext('2d');
const gl = new Renderer(document.createElement('canvas'), { preserveDrawingBuffer: true });
const ease = (x) => 1 - (1 - Math.min(1, Math.max(0, x))) ** 3;

// ---------------------------------------------------------------- backgrounds

const designs = new Map();
/** A design for a box of w × h: "preset-id" or "preset-id|Color look" (kept: drawn every frame). */
function designAt(spec, w, h) {
  const key = `${spec}@${w}x${h}`;
  if (!designs.has(key)) {
    const [id, look] = spec.split('|');
    const p = SCENE_PRESETS.find((x) => x.id === id);
    if (!p) throw new Error(`no preset ${id}`);
    const s = hydrate(clone(p.state));
    s.canvas = { ...s.canvas, preset: 'custom', width: Math.max(2, Math.round((w * BG) / 2) * 2), height: Math.max(2, Math.round((h * BG) / 2) * 2) };
    if (look) {
      const pal = PALETTES.find((x) => x.name === look);
      if (!pal) throw new Error(`no color look ${look}`);
      applyPalette(s, pal);
    }
    designs.set(key, s);
  }
  return designs.get(key);
}

/** Draw a design at time t (seconds of its own loop) into a box, with rounded corners r. */
function drawDesign(spec, t, b = { x: 0, y: 0, w: W, h: H }, r = 0) {
  const s = designAt(spec, Math.round(b.w), Math.round(b.h));
  const size = { width: s.canvas.width, height: s.canvas.height };
  renderFrame(gl, s, (t / (s.anim.duration || 12)) % 1, size);
  ctx.save();
  if (r) {
    ctx.beginPath();
    ctx.roundRect(b.x, b.y, b.w, b.h, r);
    ctx.clip();
  }
  ctx.imageSmoothingQuality = 'high';
  ctx.drawImage(gl.canvas, 0, 0, size.width, size.height, b.x, b.y, b.w, b.h);
  ctx.restore();
}

/** How light the frame is in a band (0 dark to 1 light): words go dark on a light background. */
function lightness(y0, y1) {
  const d = ctx.getImageData(0, y0, W, y1 - y0).data;
  let sum = 0;
  let n = 0;
  for (let i = 0; i < d.length; i += 4 * 97) {
    sum += (0.2126 * d[i] + 0.7152 * d[i + 1] + 0.0722 * d[i + 2]) / 255;
    n++;
  }
  return sum / n;
}

// ---------------------------------------------------------------- words

/** Words in white boxes, one box a line, like captions typed over a recording. */
function boxed(lines, cy) {
  const size = 58;
  const lh = Math.round(size * 1.5);
  ctx.save();
  ctx.font = `700 ${size}px Inter`;
  ctx.textAlign = 'center';
  ctx.textBaseline = 'middle';
  const top = cy - (lines.length * lh) / 2;
  lines.forEach((line, i) => {
    const w = ctx.measureText(line).width + 56;
    const y = top + i * lh;
    ctx.beginPath();
    ctx.roundRect(W / 2 - w / 2, y, w, lh, 20);
    ctx.fillStyle = '#ffffff';
    ctx.fill();
  });
  ctx.fillStyle = '#101010';
  lines.forEach((line, i) => ctx.fillText(line, W / 2, top + i * lh + lh / 2 + 2));
  ctx.restore();
}

/** Split a line into lines no wider than `max` at the current font. */
function wrap(str, max) {
  const words = str.split(' ');
  const lines = [];
  let cur = '';
  for (const w of words) {
    const next = cur ? `${cur} ${w}` : w;
    if (ctx.measureText(next).width > max && cur) {
      lines.push(cur);
      cur = w;
    } else cur = next;
  }
  if (cur) lines.push(cur);
  return lines;
}

// ---------------------------------------------------------------- 'phone'

const screens = {};
let ink = null; // a mood reel's word color, from how light its background is

function phoneTimeline() {
  let at = 0;
  return reel.scenes.map((s) => {
    const sc = { ...s, from: at, to: at + s.seconds };
    at += s.seconds;
    return sc;
  });
}

/** A touch on the screen (as a screen recording shows taps): a soft grey disc. */
function touch(x, y, k) {
  ctx.save();
  ctx.globalAlpha = k;
  ctx.beginPath();
  ctx.arc(x, y, 52 * (0.85 + 0.15 * k), 0, Math.PI * 2);
  ctx.fillStyle = 'rgba(210, 210, 215, 0.55)';
  ctx.fill();
  ctx.lineWidth = 4;
  ctx.strokeStyle = 'rgba(255, 255, 255, 0.75)';
  ctx.stroke();
  ctx.restore();
}

function drawPhone(t, scenes) {
  const sc = scenes.find((s) => t < s.to) || scenes[scenes.length - 1];
  const u = t - sc.from;
  const taps = sc.taps || [];
  const design = taps.filter((x) => x.design && u >= x.at).map((x) => x.design).pop() || sc.design;
  if (sc.screen === 'full') {
    drawDesign(design, t);
    boxed(sc.lines, H * 0.44);
    return;
  }
  const S = screens[sc.screen];
  const k = S.scale;
  // A slow push in, as recordings are often zoomed while edited.
  const z = 1 + 0.035 * ease(u / sc.seconds);
  ctx.save();
  ctx.translate(W / 2, H / 2);
  ctx.scale(z, z);
  ctx.translate(-W / 2, -H / 2);
  ctx.drawImage(S.img, 0, 0, W, H);
  const v = S.view;
  drawDesign(design, t, { x: v.x * k, y: v.y * k, w: v.w * k, h: v.h * k }, v.r * k);
  for (const tap of taps) {
    const target = tap.card ? S.cards?.[tap.card] : tap.palette ? S.palettes?.[tap.palette] : tap.button ? S.buttons?.[tap.button] : null;
    if (!target) continue;
    const d = u - tap.at;
    if (d < -0.18 || d > 0.32) continue;
    const press = d < 0 ? ease((d + 0.18) / 0.18) : 1 - ease((d - 0.12) / 0.2);
    // The button lights up under the finger.
    if (tap.button) {
      ctx.save();
      ctx.globalAlpha = 0.25 * press;
      ctx.beginPath();
      ctx.roundRect(target.x * k, target.y * k, target.w * k, target.h * k, target.r * k || 30);
      ctx.fillStyle = '#ffffff';
      ctx.fill();
      ctx.restore();
    }
    touch((target.x + target.w / 2) * k, (target.y + target.h / 2) * k, press);
  }
  ctx.restore();
  boxed(sc.lines, sc.textY ?? 360);
}

// ---------------------------------------------------------------- 'mood'

function drawMood(t) {
  drawDesign(reel.preset, t);
  ctx.save();
  ctx.font = '500 60px Inter';
  ctx.textAlign = 'center';
  ctx.textBaseline = 'middle';
  const lines = wrap(reel.line, 860);
  const lh = 84;
  const top = H * (reel.y ?? 0.42) - ((lines.length - 1) * lh) / 2;
  if (ink === null) ink = lightness(Math.round(top - 120), Math.round(top + lines.length * lh + 60)) > 0.62 ? 'dark' : 'light';
  ctx.fillStyle = ink === 'dark' ? '#1d1b22' : '#ffffff';
  ctx.shadowColor = ink === 'dark' ? 'rgba(255, 255, 255, 0.35)' : 'rgba(0, 0, 0, 0.4)';
  ctx.shadowBlur = 18;
  ctx.shadowOffsetY = 2;
  lines.forEach((l, i) => ctx.fillText(l, W / 2, top + i * lh));
  ctx.restore();
}

// ---------------------------------------------------------------- 'wallpaper'

/** One background as a live wallpaper, exactly one loop long, so the video loops with no jump: on a
 * phone's lock screen (the date and a big clock) with a line in white boxes, the way people post
 * their wallpaper; or wide with nothing over it but a small hueloop.app (for a YouTube loop). */
function drawWallpaper(t) {
  drawDesign(reel.preset, t);
  if (WIDE) {
    ctx.save();
    ctx.globalAlpha = 0.5;
    ctx.font = '600 26px Inter';
    ctx.textAlign = 'right';
    ctx.textBaseline = 'alphabetic';
    ctx.fillStyle = '#ffffff';
    ctx.shadowColor = 'rgba(0, 0, 0, 0.5)';
    ctx.shadowBlur = 12;
    ctx.fillText('hueloop.app', W - 44, H - 40);
    ctx.restore();
    return;
  }
  // The lock screen: a soft shade at the top, the date, the clock, the two buttons at the bottom.
  const g = ctx.createLinearGradient(0, 0, 0, H * 0.4);
  g.addColorStop(0, 'rgba(0, 0, 0, 0.32)');
  g.addColorStop(1, 'rgba(0, 0, 0, 0)');
  ctx.fillStyle = g;
  ctx.fillRect(0, 0, W, H * 0.4);
  ctx.save();
  ctx.textAlign = 'center';
  ctx.textBaseline = 'middle';
  ctx.fillStyle = 'rgba(255, 255, 255, 0.94)';
  ctx.shadowColor = 'rgba(0, 0, 0, 0.3)';
  ctx.shadowBlur = 20;
  ctx.font = '600 46px Inter';
  ctx.fillText(reel.date || 'Thursday 19 November', W / 2, 330);
  ctx.font = '700 250px Inter';
  ctx.letterSpacing = '-6px';
  ctx.fillText(reel.time || '9:41', W / 2, 520);
  ctx.letterSpacing = '0px';
  ctx.shadowBlur = 0;
  for (const x of [150, W - 150]) {
    ctx.beginPath();
    ctx.arc(x, H - 190, 68, 0, Math.PI * 2);
    ctx.fillStyle = 'rgba(30, 30, 36, 0.4)';
    ctx.fill();
  }
  ctx.beginPath();
  ctx.roundRect(W / 2 - 140, H - 40, 280, 10, 5);
  ctx.fillStyle = 'rgba(255, 255, 255, 0.85)';
  ctx.fill();
  ctx.restore();
  if (reel.lines) boxed(reel.lines, reel.textY || 1180);
}

// ---------------------------------------------------------------- 'drop'

const back = (x) => {
  x = Math.min(1, Math.max(0, x));
  return 1 + 2.7 * (x - 1) ** 3 + 1.7 * (x - 1) ** 2;
};
// The end holds the grid and fades out slowly (a calm ending, not a jump into one preset).
const DROP = { hook: 1.8, beat: 0.8, use: 2.0, color: 2.4, end: 4.0, fade: 1.3 };
// Instagram and TikTok cover the top (the header) and the bottom (the caption and the name) of a
// reel, and the right edge (the buttons): words stay between these.
const SAFE = { top: 200, bottom: 1340 };

// A picture that isn't Hueloop's, for the hook (reel.art; only with make-reels.mjs --art=<folder>).
const ART = q.get('art') === '1' && reel.art ? reel.art : null;
let artPic = null;
let artSoft = null;
const artLayer = document.createElement('canvas');
const artSnap = document.createElement('canvas');

function dropTimeline() {
  const n = reel.presets.length;
  const beats = ART ? reel.hookSeconds || DROP.hook : DROP.hook;
  const use = beats + n * DROP.beat;
  const color = use + DROP.use;
  const end = color + DROP.color;
  // The teaser points ahead to the group's best one (or the last, when that comes too soon).
  const fi = reel.presets.indexOf(reel.featured);
  const teaser = fi >= 4 ? fi : n - 1;
  return { n, beats, use, color, end, teaser, total: end + DROP.end };
}

/** A design full screen (rendered once at 1080 × 1920), scaled by z and moved by dx around the middle. */
function paint(spec, t, { z = 1, dx = 0, alpha = 1 } = {}) {
  const s = designAt(spec, W, H);
  const size = { width: s.canvas.width, height: s.canvas.height };
  renderFrame(gl, s, (t / (s.anim.duration || 12)) % 1, size);
  ctx.save();
  ctx.globalAlpha = alpha;
  ctx.imageSmoothingQuality = 'high';
  ctx.drawImage(gl.canvas, 0, 0, size.width, size.height, (W - W * z) / 2 + dx, (H - H * z) / 2, W * z, H * z);
  ctx.restore();
  return size;
}

function flash(a) {
  if (a <= 0) return;
  ctx.save();
  ctx.globalAlpha = Math.min(1, a);
  ctx.fillStyle = '#ffffff';
  ctx.fillRect(0, 0, W, H);
  ctx.restore();
}

/** Big words, centered, with a soft shadow; `mark` gets a marker swiped behind it. */
function bigLine(str, y, size, { alpha = 1, scale = 1, mark = '', markP = 0, color = '#ffffff' } = {}) {
  ctx.save();
  ctx.font = `900 ${size}px Outfit`;
  ctx.letterSpacing = `${-size * 0.02}px`;
  ctx.textAlign = 'center';
  ctx.textBaseline = 'middle';
  ctx.globalAlpha = alpha;
  ctx.translate(W / 2, y);
  ctx.scale(scale, scale);
  const k = mark ? str.indexOf(mark) : -1;
  if (k >= 0 && markP > 0) {
    const full = ctx.measureText(str).width;
    const pre = ctx.measureText(str.slice(0, k)).width;
    const mw = ctx.measureText(mark).width;
    const g = ctx.createLinearGradient(-full / 2 + pre, 0, -full / 2 + pre + mw, 0);
    g.addColorStop(0, '#8b6cff');
    g.addColorStop(1, '#ff4f9a');
    ctx.save();
    ctx.transform(1, 0, -0.14, 1, 0, 0);
    ctx.beginPath();
    ctx.roundRect(-full / 2 + pre - 18, -size * 0.46, (mw + 36) * markP, size * 0.94, 18);
    ctx.fillStyle = g;
    ctx.fill();
    ctx.restore();
  }
  ctx.shadowColor = 'rgba(0, 0, 0, 0.55)';
  ctx.shadowBlur = 30;
  ctx.shadowOffsetY = 6;
  ctx.fillStyle = color;
  ctx.fillText(str, 0, 0);
  ctx.restore();
}

/** The biggest size (up to `max`) at which every line fits the width. */
function fitSize(lines, max, width = W - 110) {
  ctx.save();
  ctx.font = `900 ${max}px Outfit`;
  ctx.letterSpacing = `${-max * 0.02}px`;
  const widest = Math.max(...lines.map((l) => ctx.measureText(l).width));
  ctx.restore();
  return widest > width ? Math.floor((max * width) / widest) : max;
}

function pillText(str, cx, cy, { font = '700 40px Inter', fill = 'rgba(8, 8, 14, 0.62)', color = '#ffffff', alpha = 1, dy = 0, padX = 40, h = 88 } = {}) {
  ctx.save();
  ctx.globalAlpha = alpha;
  ctx.font = font;
  const w = ctx.measureText(str).width + padX * 2;
  ctx.beginPath();
  ctx.roundRect(cx - w / 2, cy - h / 2 + dy, w, h, h / 2);
  ctx.fillStyle = fill;
  ctx.fill();
  ctx.fillStyle = color;
  ctx.textAlign = 'center';
  ctx.textBaseline = 'middle';
  ctx.fillText(str, cx, cy + dy + 2);
  ctx.restore();
}

function dropHook(t) {
  const list = reel.presets;
  // The presets flashing by, each pushing in.
  const step = 0.16;
  const i = Math.floor(t / step) % list.length;
  const f = (t % step) / step;
  paint(list[i], t, { z: 1.1 - 0.06 * f });
  flash(0.22 * (1 - f / 0.35));
  const sc = ctx.createLinearGradient(0, 0, 0, H);
  sc.addColorStop(0, 'rgba(4, 4, 10, 0.55)');
  sc.addColorStop(0.55, 'rgba(4, 4, 10, 0.35)');
  sc.addColorStop(1, 'rgba(4, 4, 10, 0.6)');
  ctx.fillStyle = sc;
  ctx.fillRect(0, 0, W, H);
  const size = fitSize(reel.hook, 140);
  const lh = size * 1.06;
  const y0 = 820 - ((reel.hook.length - 1) * lh) / 2;
  pillText('SAVE THIS FOR YOUR NEXT EDIT', W / 2, y0 - size * 0.62 - 70, { font: '800 36px Inter', fill: 'rgba(255, 255, 255, 0.16)', alpha: 1 });
  // The first line is there from the first frame (what a scrolling thumb sees); the rest pop in.
  reel.hook.forEach((line, k) => {
    const x = k === 0 ? 1 : (t - 0.1 - k * 0.12) / 0.3;
    bigLine(line, y0 + k * lh, size, {
      alpha: k === 0 ? 1 : Math.min(1, Math.max(0, x * 3)),
      scale: k === 0 ? 0.94 + 0.06 * back(t / 0.3) : 0.6 + 0.4 * back(x),
      mark: reel.mark,
      markP: back((t - 0.5) / 0.35),
    });
  });
  const stickerY = y0 + reel.hook.length * lh + 60;
  // The sticker.
  const k = back((t - 0.6) / 0.35);
  if (k > 0) {
    ctx.save();
    ctx.translate(W - 210, stickerY);
    ctx.rotate((-14 * Math.PI) / 180);
    ctx.scale(k, k);
    ctx.beginPath();
    ctx.arc(0, 0, 112, 0, Math.PI * 2);
    ctx.fillStyle = '#ff3d77';
    ctx.shadowColor = 'rgba(0, 0, 0, 0.4)';
    ctx.shadowBlur = 30;
    ctx.fill();
    ctx.shadowBlur = 0;
    ctx.font = '900 66px Outfit';
    ctx.textAlign = 'center';
    ctx.textBaseline = 'middle';
    ctx.fillStyle = '#ffffff';
    ctx.fillText(reel.sticker, 0, 4);
    ctx.restore();
  }
}

/** The hook on a picture (reel.art): it fills the top and fades into a blurred copy of itself, pushing
 * in slowly; the words sit under the faces. It ends in a glitch, cut to the first preset. */
function dropArtHook(t, tl) {
  const AH = 1400; // the picture's share of the height
  const push = 1.02 + 0.07 * (t / tl.beats);
  ctx.drawImage(artSoft, 0, 0, W, H);
  // The picture, covering W × AH around its focus, with its lower edge faded out.
  const pw = artPic.naturalWidth;
  const ph = artPic.naturalHeight;
  const k = Math.max(W / pw, AH / ph) * push;
  const [fx, fy] = ART.focus || [0.5, 0.2];
  const dw = pw * k;
  const dh = ph * k;
  const dx = Math.min(0, Math.max(W - dw, W / 2 - fx * dw));
  const dy = Math.min(0, Math.max(AH - dh, AH * 0.3 - fy * dh));
  const layer = artLayer;
  const lc = layer.getContext('2d');
  if (layer.width !== W || layer.height !== H) {
    layer.width = W;
    layer.height = H;
  }
  lc.globalCompositeOperation = 'source-over';
  lc.clearRect(0, 0, W, H);
  lc.imageSmoothingQuality = 'high';
  lc.drawImage(artPic, dx, dy, dw, dh);
  const m = lc.createLinearGradient(0, 0, 0, AH);
  m.addColorStop(0, '#000');
  m.addColorStop(0.56, '#000');
  m.addColorStop(0.92, 'rgba(0, 0, 0, 0)');
  lc.globalCompositeOperation = 'destination-in';
  lc.fillStyle = m;
  lc.fillRect(0, 0, W, H);
  ctx.drawImage(layer, 0, 0);
  flash(0.22 * (1 - t / 0.12));
  const sc = ctx.createLinearGradient(0, 0, 0, H);
  sc.addColorStop(0, 'rgba(6, 3, 14, 0.4)');
  sc.addColorStop(0.16, 'rgba(6, 3, 14, 0)');
  sc.addColorStop(0.4, 'rgba(6, 3, 14, 0)');
  sc.addColorStop(0.58, 'rgba(8, 3, 16, 0.6)');
  sc.addColorStop(1, 'rgba(8, 3, 16, 0.82)');
  ctx.fillStyle = sc;
  ctx.fillRect(0, 0, W, H);
  // The words: the first line is the news, bigger, there from the first frame.
  const big = fitSize([reel.hook[0]], 190);
  const size = fitSize(reel.hook.slice(1), 118);
  const y0 = 985;
  if (reel.chip) {
    const c = back((t - 0.25) / 0.3);
    if (c > 0) pillText(reel.chip, W / 2, y0 - big * 0.62 - 52, { font: '800 32px Inter', fill: 'rgba(10, 6, 20, 0.6)', alpha: Math.min(1, c), dy: (1 - c) * 20, h: 74, padX: 32 });
  }
  bigLine(reel.hook[0], y0, big, { scale: 0.93 + 0.07 * back(t / 0.28) });
  reel.hook.slice(1).forEach((line, j) => {
    const x = (t - 0.35 - j * 0.14) / 0.3;
    bigLine(line, y0 + big * 0.6 + size * 0.62 + j * size * 1.08, size, {
      alpha: Math.min(1, Math.max(0, x * 3)),
      scale: 0.6 + 0.4 * back(x),
      mark: reel.mark,
      markP: back((t - 0.85) / 0.35),
    });
  });
  if (ART.credit) {
    ctx.save();
    ctx.globalAlpha = 0.55 * ease((t - 0.5) / 0.4);
    ctx.font = '500 24px Inter';
    ctx.textAlign = 'center';
    ctx.textBaseline = 'middle';
    ctx.fillStyle = '#ffffff';
    ctx.fillText(ART.credit, W / 2, 1392);
    ctx.restore();
  }
  // Under the words, four of the backgrounds already moving: what the reel is about, from the start.
  const tw = 222;
  const gap = 22;
  const x0 = (W - (4 * tw + 3 * gap)) / 2;
  reel.presets.slice(0, 4).forEach((id, j) => {
    const a = back((t - 0.3 - j * 0.09) / 0.34);
    if (a <= 0) return;
    const b = { x: x0 + j * (tw + gap), y: 1436, w: tw, h: 395 };
    ctx.save();
    ctx.translate(b.x + b.w / 2, b.y + b.h / 2);
    ctx.scale(a, a);
    ctx.translate(-(b.x + b.w / 2), -(b.y + b.h / 2));
    ctx.shadowColor = 'rgba(0, 0, 0, 0.5)';
    ctx.shadowBlur = 30;
    ctx.fillStyle = '#0a0612';
    ctx.beginPath();
    ctx.roundRect(b.x, b.y, b.w, b.h, 24);
    ctx.fill();
    ctx.shadowBlur = 0;
    drawDesign(id, t, b, 24);
    ctx.lineWidth = 2.5;
    ctx.strokeStyle = 'rgba(255, 255, 255, 0.28)';
    ctx.beginPath();
    ctx.roundRect(b.x, b.y, b.w, b.h, 24);
    ctx.stroke();
    ctx.restore();
  });
  // Out: the picture breaks into shifted slices, more of them toward the cut.
  const g = (t - (tl.beats - 0.3)) / 0.3;
  if (g > 0) {
    const snap = artSnap;
    snap.width = W / 2;
    snap.height = H / 2;
    snap.getContext('2d').drawImage(out, 0, 0, W / 2, H / 2);
    for (let b = 0; b < 12; b++) {
      const yy = Math.floor(((b * 0.61 + 0.13) % 1) * H);
      const bh = 50 + ((b * 37) % 130);
      const sx = (((b * 73) % 9) - 4) * 70 * g;
      ctx.drawImage(snap, 0, yy / 2, W / 2, bh / 2, sx, yy, W, bh);
    }
    flash(0.5 * g * g);
  }
}

/** Story bars along the top: which of the presets this is, and that more are coming. */
function storyBars(i, p, n) {
  const x0 = 50;
  const gap = 10;
  const w = (W - x0 * 2 - gap * (n - 1)) / n;
  for (let j = 0; j < n; j++) {
    const x = x0 + j * (w + gap);
    ctx.beginPath();
    ctx.roundRect(x, SAFE.top - 40, w, 9, 4.5);
    ctx.fillStyle = 'rgba(255, 255, 255, 0.32)';
    ctx.fill();
    const fill = j < i ? 1 : j === i ? p : 0;
    if (fill > 0) {
      ctx.beginPath();
      ctx.roundRect(x, SAFE.top - 40, w * fill, 9, 4.5);
      ctx.fillStyle = '#ffffff';
      ctx.fill();
    }
  }
}

function dropBeat(t, tl) {
  const i = Math.min(tl.n - 1, Math.floor((t - tl.beats) / DROP.beat));
  const u = t - tl.beats - i * DROP.beat;
  const spec = reel.presets[i];
  const prev = i > 0 ? reel.presets[i - 1] : reel.presets[Math.floor(tl.beats / 0.16) % tl.n];
  const push = 1 + 0.045 * (u / DROP.beat);
  const kind = i % 3;
  if (kind === 1 && u < 0.2) {
    // A whip: the last one flies out, this one in, smeared along the way.
    const p = ease(u / 0.2);
    paint(prev, t, { dx: -W * p });
    for (const [o, a] of [[150, 0.22], [80, 0.35]]) paint(spec, t, { dx: W * (1 - p) + o * (1 - p), alpha: a });
    paint(spec, t, { dx: W * (1 - p) });
  } else if (kind === 2 && u < 0.18) {
    // A glitch: slices of it shifted sideways, settling.
    const size = paint(spec, t, { z: push });
    const k = 1 - u / 0.18;
    for (let b = 0; b < 9; b++) {
      const y0 = Math.floor(((b * 0.61 + i * 0.37) % 1) * H);
      const bh = 60 + ((b * 37 + i * 13) % 120);
      const dx = (((b * 73 + i * 29) % 9) - 4) * 40 * k;
      ctx.drawImage(gl.canvas, 0, (y0 / H) * size.height, size.width, (bh / H) * size.height, dx, y0, W, bh);
    }
  } else {
    // A punch in.
    paint(spec, t, { z: push * (1 + 0.16 * (1 - ease(u / 0.26))) });
  }
  flash(0.45 * (1 - u / 0.09));
  // Soft shade at the top and bottom, so the words read on anything.
  const sh = ctx.createLinearGradient(0, 0, 0, H);
  sh.addColorStop(0, 'rgba(0, 0, 0, 0.42)');
  sh.addColorStop(0.25, 'rgba(0, 0, 0, 0)');
  sh.addColorStop(0.75, 'rgba(0, 0, 0, 0)');
  sh.addColorStop(1, 'rgba(0, 0, 0, 0.45)');
  ctx.fillStyle = sh;
  ctx.fillRect(0, 0, W, H);
  storyBars(i, u / DROP.beat, tl.n);
  const num = String(i + 1).padStart(2, '0');
  const pn = back(u / 0.24);
  bigLine(num, SAFE.top + 200, 230, { scale: 1.5 - 0.5 * pn, alpha: Math.min(1, u / 0.06) });
  const name = SCENE_PRESETS.find((x) => x.id === spec)?.name || spec;
  const pu = ease((u - 0.08) / 0.22);
  pillText(name, W / 2, SAFE.bottom - 20, { font: '800 60px Outfit', alpha: pu, dy: (1 - pu) * 40, h: 112, padX: 48 });
  // The teaser, from the second to the fourth: "wait for 07".
  const k0 = tl.beats + DROP.beat;
  const k1 = tl.beats + 4 * DROP.beat;
  if (t > k0 && t < k1 && tl.teaser > 3) {
    const a = back((t - k0) / 0.3) * (1 - ease((t - (k1 - 0.2)) / 0.2));
    ctx.save();
    ctx.translate(W - 250, SAFE.top + 420);
    ctx.rotate((8 * Math.PI) / 180);
    ctx.scale(a, a);
    pillText(`wait for ${String(tl.teaser + 1).padStart(2, '0')} 👀`, 0, 0, { font: '900 52px Outfit', fill: '#ffe14d', color: '#141414', h: 100, padX: 36 });
    ctx.restore();
  }
}

/** What they're for: one as a phone's lock screen, one behind a video's title. */
function dropUse(t, tl) {
  const u = t - tl.use;
  const half = DROP.use / 2;
  const second = u >= half;
  const v = second ? u - half : u;
  const spec = reel.presets[second ? Math.min(4, tl.n - 1) : Math.min(2, tl.n - 1)];
  paint(spec, t, { z: 1.03 + 0.08 * (1 - ease(v / 0.25)) });
  flash(0.4 * (1 - v / 0.08));
  if (!second) {
    // A lock screen: the date, a big clock, the two buttons at the bottom.
    const g = ctx.createLinearGradient(0, 0, 0, H * 0.45);
    g.addColorStop(0, 'rgba(0, 0, 0, 0.35)');
    g.addColorStop(1, 'rgba(0, 0, 0, 0)');
    ctx.fillStyle = g;
    ctx.fillRect(0, 0, W, H * 0.45);
    const a = ease(v / 0.2);
    ctx.save();
    ctx.globalAlpha = a;
    ctx.textAlign = 'center';
    ctx.textBaseline = 'middle';
    ctx.fillStyle = 'rgba(255, 255, 255, 0.92)';
    ctx.shadowColor = 'rgba(0, 0, 0, 0.3)';
    ctx.shadowBlur = 20;
    ctx.font = '600 48px Inter';
    ctx.fillText(reel.date || 'Thursday 6 November', W / 2, SAFE.top + 130);
    ctx.font = '700 250px Inter';
    ctx.letterSpacing = '-6px';
    ctx.fillText('9:41', W / 2, SAFE.top + 340);
    ctx.letterSpacing = '0px';
    for (const x of [150, W - 150]) {
      ctx.beginPath();
      ctx.arc(x, H - 190, 68, 0, Math.PI * 2);
      ctx.fillStyle = 'rgba(30, 30, 36, 0.45)';
      ctx.fill();
    }
    ctx.restore();
  } else {
    // A title, as in an edit.
    const a = back((v - 0.05) / 0.3);
    ctx.fillStyle = 'rgba(0, 0, 0, 0.18)';
    ctx.fillRect(0, 0, W, H);
    ctx.save();
    ctx.translate(W / 2, H * 0.42);
    ctx.scale(0.8 + 0.2 * a, 0.8 + 0.2 * a);
    ctx.globalAlpha = Math.min(1, Math.max(0, a));
    ctx.textAlign = 'center';
    ctx.textBaseline = 'middle';
    ctx.font = '900 150px Outfit';
    ctx.letterSpacing = '14px';
    ctx.fillStyle = '#ffffff';
    ctx.shadowColor = 'rgba(0, 0, 0, 0.4)';
    ctx.shadowBlur = 40;
    ctx.fillText(reel.title?.[0] || 'YOUR TITLE', 0, 0, W - 100);
    ctx.font = '600 44px Inter';
    ctx.letterSpacing = '10px';
    ctx.fillStyle = 'rgba(255, 255, 255, 0.85)';
    ctx.fillText(reel.title?.[1] || 'A FILM BY YOU', 0, 120);
    ctx.restore();
  }
  const pu = ease((v - 0.1) / 0.22);
  pillText(second ? '🎬  behind your edits' : '📱  as your wallpaper', W / 2, SAFE.bottom - 20, { font: '800 54px Outfit', alpha: pu, dy: (1 - pu) * 40, h: 108, padX: 44 });
}

function dropColor(t, tl) {
  const u = t - tl.color;
  const looks = [null, ...(reel.palettes || [])];
  const each = DROP.color / looks.length;
  const j = Math.min(looks.length - 1, Math.floor(u / each));
  const v = u - j * each;
  paint(looks[j] ? `${reel.featured}|${looks[j]}` : reel.featured, t, { z: 1.04 + 0.06 * (1 - ease(v / 0.2)) });
  flash(0.4 * (1 - v / 0.08));
  ctx.fillStyle = 'rgba(0, 0, 0, 0.25)';
  ctx.fillRect(0, 0, W, H);
  const size = fitSize(['ANY COLOR', 'YOU WANT'], 160);
  bigLine('ANY COLOR', 720, size, { scale: 0.6 + 0.4 * back(u / 0.3), alpha: Math.min(1, u / 0.08) });
  bigLine('YOU WANT', 720 + size * 1.05, size, { scale: 0.6 + 0.4 * back((u - 0.12) / 0.3), alpha: Math.min(1, Math.max(0, (u - 0.12) / 0.08)), mark: 'YOU WANT', markP: back((u - 0.3) / 0.35) });
  // The looks as swatches; the one showing is bigger, with a ring.
  const n = looks.length;
  const r = 62;
  const gap = 46;
  const x0 = W / 2 - ((n - 1) * (r * 2 + gap)) / 2;
  const own = SCENE_PRESETS.find((x) => x.id === reel.featured);
  looks.forEach((name, k) => {
    const cols0 = name ? PALETTES.find((x) => x.name === name)?.colors || [] : (own?.state.gradient?.stops || []).map((s0) => s0.color);
    const cx = x0 + k * (r * 2 + gap);
    const cy = SAFE.bottom - 20;
    const on = k === j;
    const sc = (on ? 1.22 : 1) * back((u - 0.1 - k * 0.06) / 0.3);
    if (sc <= 0) return;
    ctx.save();
    ctx.translate(cx, cy);
    ctx.scale(sc, sc);
    const g = ctx.createLinearGradient(-r, -r, r, r);
    const cs = cols0.length ? cols0 : ['#888888', '#cccccc'];
    cs.forEach((c, m) => g.addColorStop(cs.length > 1 ? m / (cs.length - 1) : 0, c));
    ctx.beginPath();
    ctx.arc(0, 0, r, 0, Math.PI * 2);
    ctx.fillStyle = g;
    ctx.shadowColor = 'rgba(0, 0, 0, 0.4)';
    ctx.shadowBlur = 20;
    ctx.fill();
    ctx.shadowBlur = 0;
    ctx.lineWidth = on ? 9 : 4;
    ctx.strokeStyle = on ? '#ffffff' : 'rgba(255, 255, 255, 0.5)';
    ctx.stroke();
    ctx.restore();
  });
}

function dropEnd(t, tl) {
  const u = t - tl.end;
  const n = tl.n;
  const cols = 2;
  const rows = Math.ceil(n / cols);
  const cw = W / cols;
  const ch = H / rows;
  ctx.fillStyle = '#060609';
  ctx.fillRect(0, 0, W, H);
  // The whole grid eases back a little over the end, slowly.
  const settle = 1 - 0.035 * ease(u / DROP.end);
  ctx.save();
  ctx.translate(W / 2, H / 2);
  ctx.scale(settle, settle);
  ctx.translate(-W / 2, -H / 2);
  reel.presets.forEach((id, j) => {
    const k = back((u - j * 0.045) / 0.32);
    if (k <= 0) return;
    const c = j % cols;
    const r = Math.floor(j / cols);
    const b = { x: c * cw + 6, y: r * ch + 6, w: cw - 12, h: ch - 12 };
    ctx.save();
    ctx.translate(b.x + b.w / 2, b.y + b.h / 2);
    ctx.scale(k, k);
    ctx.translate(-(b.x + b.w / 2), -(b.y + b.h / 2));
    drawDesign(id, t, b, 22);
    // Its number.
    ctx.beginPath();
    ctx.arc(b.x + 50, b.y + 50, 32, 0, Math.PI * 2);
    ctx.fillStyle = '#ffffff';
    ctx.fill();
    ctx.font = '900 34px Outfit';
    ctx.textAlign = 'center';
    ctx.textBaseline = 'middle';
    ctx.fillStyle = '#0b0b10';
    ctx.fillText(String(j + 1), b.x + 50, b.y + 52);
    ctx.restore();
  });
  ctx.restore();
  // The question, over the middle.
  const q = back((u - 0.35) / 0.35);
  if (q > 0) {
    const pulse = 1 + 0.025 * Math.sin(Math.max(0, u - 0.8) * Math.PI * 1.2);
    ctx.save();
    ctx.translate(W / 2, H / 2 - 30);
    ctx.scale(q * pulse, q * pulse);
    ctx.font = '900 96px Outfit';
    const w = ctx.measureText(reel.ask).width + 110;
    ctx.beginPath();
    ctx.roundRect(-w / 2, -86, w, 172, 86);
    ctx.fillStyle = '#ffffff';
    ctx.shadowColor = 'rgba(0, 0, 0, 0.55)';
    ctx.shadowBlur = 50;
    ctx.fill();
    ctx.shadowBlur = 0;
    ctx.fillStyle = '#0b0b10';
    ctx.textAlign = 'center';
    ctx.textBaseline = 'middle';
    ctx.fillText(reel.ask, 0, 6);
    ctx.restore();
  }
  const c2 = ease((u - 0.6) / 0.3);
  pillText(reel.cta, W / 2, H / 2 + 130, { font: '700 42px Inter', fill: 'rgba(8, 8, 14, 0.78)', alpha: c2, dy: (1 - c2) * 24 });
  const c3 = ease((u - 0.9) / 0.3);
  pillText('follow for the next drop', W / 2, H / 2 + 228, { font: '600 34px Inter', fill: 'rgba(8, 8, 14, 0.6)', color: 'rgba(255, 255, 255, 0.88)', alpha: c3, h: 70, padX: 30 });
  // A slow fade out at the very end.
  const f = ease((u - (DROP.end - DROP.fade)) / DROP.fade);
  if (f > 0) {
    ctx.fillStyle = `rgba(6, 6, 9, ${f})`;
    ctx.fillRect(0, 0, W, H);
  }
}

function drawDrop(t, tl) {
  if (t < tl.beats) (ART ? dropArtHook(t, tl) : dropHook(t));
  else if (t < tl.use) dropBeat(t, tl);
  else if (t < tl.color) dropUse(t, tl);
  else if (t < tl.end) dropColor(t, tl);
  else dropEnd(t, tl);
}

// ---------------------------------------------------------------- 'list'

// Seconds: the logo landing, the logo going up and the window opening, each preset, the end.
const LIST = { logo: 1.35, open: 1.15, step: 1.2, swap: 0.42, end: 4.6, fade: 1.1 };
const MONO = "'JetBrains Mono', ui-monospace, monospace";
const ACCENT = ['#8b6cff', '#ff4f9a'];

function listTimeline() {
  const n = reel.presets.length;
  const open = LIST.logo;
  const first = open + LIST.open;
  const end = first + n * LIST.step;
  return { n, open, first, end, total: end + LIST.end };
}

// The window: centered across, its preview a 9:16 picture on the left, the list on the right.
const WIN = (() => {
  const x = 40;
  const w = W - 80;
  const bar = 86;
  const pad = 30;
  const row = 64; // the line over the preview (its file name)
  const pw = 432;
  const ph = Math.round((pw * 16) / 9);
  const h = bar + row + ph + pad + 58;
  const y = 650;
  return { x, y, w, h, bar, pad, row, preview: { x: x + pad, y: y + bar + row, w: pw, h: ph }, list: { x: x + pad + pw + 40, y: y + bar + row, w: w - pw - pad * 2 - 40, h: ph } };
})();

const small = document.createElement('canvas');
small.width = 27;
small.height = 48;
const smallCtx = small.getContext('2d');
const held = document.createElement('canvas');
const logoCanvas = document.createElement('canvas');
logoCanvas.width = 1000;
logoCanvas.height = 420;

/** Render a design at w × h into the WebGL canvas; its size there. */
function renderAt(spec, t, w, h) {
  const s = designAt(spec, w, h);
  const size = { width: s.canvas.width, height: s.canvas.height };
  renderFrame(gl, s, (t / (s.anim.duration || 12)) % 1, size);
  return size;
}

/** The light behind the window: the picture blurred very wide (drawn tiny, then scaled up). */
function ambient(src, sw, sh, alpha) {
  smallCtx.clearRect(0, 0, small.width, small.height);
  smallCtx.drawImage(src, 0, 0, sw, sh, 0, 0, small.width, small.height);
  ctx.save();
  ctx.globalAlpha = alpha;
  ctx.imageSmoothingEnabled = true;
  ctx.imageSmoothingQuality = 'high';
  ctx.drawImage(small, -60, -60, W + 120, H + 120);
  ctx.restore();
}

const slug = (id) => `${id.replace(/^[a-z]+-/, '')}.loop`;
const nameOf = (id) => SCENE_PRESETS.find((p) => p.id === id)?.name || id;
const two = (k) => String(k).padStart(2, '0');

function accentGradient(x0, x1) {
  const g = ctx.createLinearGradient(x0, 0, x1, 0);
  g.addColorStop(0, ACCENT[0]);
  g.addColorStop(1, ACCENT[1]);
  return g;
}

/** The headline under the logo: a white line, then the accent line glowing. */
function listHeadline(k, y0, fade = 1) {
  if (k <= 0 || fade <= 0) return;
  const [a, b] = reel.headline;
  const s1 = fitSize([a], 104, W - 140);
  const s2 = fitSize([b], 150, W - 120);
  ctx.save();
  ctx.textAlign = 'center';
  ctx.textBaseline = 'middle';
  const k1 = ease(k / 0.7) * fade;
  const k2 = ease((k - 0.18) / 0.7) * fade;
  ctx.globalAlpha = k1;
  ctx.font = `800 ${s1}px Outfit`;
  ctx.letterSpacing = `${-s1 * 0.03}px`;
  ctx.fillStyle = '#f2f0f5';
  ctx.shadowColor = 'rgba(0, 0, 0, 0.5)';
  ctx.shadowBlur = 24;
  ctx.fillText(a, W / 2, y0 + (1 - k1) * 30);
  ctx.globalAlpha = k2;
  ctx.font = `900 ${s2}px Outfit`;
  ctx.letterSpacing = `${-s2 * 0.035}px`;
  const wb = ctx.measureText(b).width;
  const yb = y0 + s1 * 0.62 + s2 * 0.62 + (1 - k2) * 40;
  ctx.translate(W / 2, yb);
  const z = 1.18 - 0.18 * k2;
  ctx.scale(z, z);
  ctx.fillStyle = accentGradient(-wb / 2, wb / 2);
  ctx.shadowColor = 'rgba(255, 79, 154, 0.55)';
  ctx.shadowBlur = 60;
  ctx.fillText(b, 0, 0);
  ctx.shadowBlur = 18;
  ctx.shadowColor = 'rgba(139, 108, 255, 0.6)';
  ctx.fillText(b, 0, 0);
  ctx.restore();
}

/** The counter in the window's bar: "04 / 13", the number rolling up as it changes. */
function counter(cur, prev, p, x, y) {
  const n = reel.presets.length;
  ctx.save();
  ctx.font = `700 30px ${MONO}`;
  ctx.textBaseline = 'middle';
  const total = ` / ${two(n)}`;
  const wt = ctx.measureText(total).width;
  const wn = ctx.measureText('00').width;
  const w = wn + wt + 40;
  const h = 52;
  ctx.beginPath();
  ctx.roundRect(x - w, y - h / 2, w, h, 14);
  ctx.fillStyle = 'rgba(255, 255, 255, 0.07)';
  ctx.fill();
  ctx.strokeStyle = 'rgba(255, 255, 255, 0.1)';
  ctx.lineWidth = 1.5;
  ctx.stroke();
  ctx.fillStyle = 'rgba(255, 255, 255, 0.45)';
  ctx.textAlign = 'left';
  ctx.fillText(total, x - 20 - wt, y + 1);
  ctx.beginPath();
  ctx.rect(x - w + 14, y - h / 2 + 4, wn + 8, h - 8);
  ctx.clip();
  ctx.fillStyle = '#ffffff';
  const nx = x - 20 - wt - wn;
  if (p < 1 && prev !== cur) {
    ctx.globalAlpha = 1 - p;
    ctx.fillText(two(prev + 1), nx, y + 1 - p * 34);
    ctx.globalAlpha = p;
    ctx.fillText(two(cur + 1), nx, y + 1 + (1 - p) * 34);
  } else ctx.fillText(two(cur + 1), nx, y + 1);
  ctx.restore();
}

/** The numbered list, scrolled so `pos` (a fractional index) sits at the highlight. */
function listRows(pos, p, cur) {
  const L = WIN.list;
  const rowH = 96;
  const cy = L.y + L.h * 0.47;
  const base = ctx.globalAlpha;
  ctx.save();
  ctx.beginPath();
  ctx.rect(L.x - 10, L.y, L.w + 20, L.h);
  ctx.clip();
  // The highlight, at a fixed place: a soft glow and the accent pill, with a small pop on arrival.
  const pop = 1 + 0.045 * Math.sin(Math.min(1, p) * Math.PI);
  ctx.save();
  ctx.translate(L.x + L.w / 2, cy);
  ctx.scale(pop, pop);
  ctx.shadowColor = 'rgba(255, 79, 154, 0.45)';
  ctx.shadowBlur = 44;
  ctx.beginPath();
  ctx.roundRect(-L.w / 2, -rowH / 2 + 8, L.w, rowH - 16, 20);
  ctx.fillStyle = accentGradient(-L.w / 2, L.w / 2);
  ctx.fill();
  ctx.restore();
  reel.presets.forEach((id, j) => {
    const d = j - pos;
    if (Math.abs(d) > 4.6) return;
    const y = cy + d * rowH;
    const on = Math.max(0, 1 - Math.abs(d));
    const a = Math.max(0, 1 - Math.abs(d) * 0.24) * (d < 0 ? 0.55 : 1);
    ctx.save();
    ctx.globalAlpha = base * a;
    ctx.textBaseline = 'middle';
    ctx.textAlign = 'left';
    ctx.font = `700 30px ${MONO}`;
    ctx.fillStyle = on > 0.5 ? 'rgba(255, 255, 255, 0.92)' : 'rgba(255, 255, 255, 0.4)';
    ctx.fillText(two(j + 1), L.x + 24, y + 2);
    const name = nameOf(id);
    let size = 46;
    ctx.font = `800 ${size}px Outfit`;
    const room = L.w - 110;
    const nw = ctx.measureText(name).width;
    if (nw > room) {
      size = Math.floor((size * room) / nw);
      ctx.font = `800 ${size}px Outfit`;
    }
    ctx.letterSpacing = `${-size * 0.015}px`;
    ctx.fillStyle = on > 0.5 ? '#ffffff' : `rgba(255, 255, 255, ${0.5 + 0.5 * on})`;
    ctx.fillText(name, L.x + 88, y + 2);
    ctx.restore();
  });
  ctx.restore();
}

/** The glass window, scaled by z about its middle, at opacity a. `pv` draws the preview. */
function listWindow(z, a, cur, prev, p, pv) {
  const { x, y, w, h, bar } = WIN;
  ctx.save();
  ctx.globalAlpha = a;
  ctx.translate(x + w / 2, y + h / 2);
  ctx.scale(z, z);
  ctx.translate(-(x + w / 2), -(y + h / 2));
  // Glass: dark and a little see-through, a light edge, a long shadow.
  ctx.save();
  ctx.shadowColor = 'rgba(0, 0, 0, 0.6)';
  ctx.shadowBlur = 90;
  ctx.shadowOffsetY = 30;
  ctx.beginPath();
  ctx.roundRect(x, y, w, h, 44);
  const g = ctx.createLinearGradient(0, y, 0, y + h);
  g.addColorStop(0, 'rgba(26, 24, 34, 0.84)');
  g.addColorStop(1, 'rgba(12, 11, 18, 0.9)');
  ctx.fillStyle = g;
  ctx.fill();
  ctx.restore();
  ctx.beginPath();
  ctx.roundRect(x + 0.75, y + 0.75, w - 1.5, h - 1.5, 44);
  const eg = ctx.createLinearGradient(0, y, 0, y + h);
  eg.addColorStop(0, 'rgba(255, 255, 255, 0.22)');
  eg.addColorStop(0.4, 'rgba(255, 255, 255, 0.07)');
  eg.addColorStop(1, 'rgba(255, 255, 255, 0.12)');
  ctx.strokeStyle = eg;
  ctx.lineWidth = 1.5;
  ctx.stroke();
  // The bar: three quiet dots, the title, the counter; a hairline under it.
  ['#ff5f6d', '#ffbd4a', '#3ddc84'].forEach((c, i) => {
    ctx.beginPath();
    ctx.arc(x + 46 + i * 34, y + bar / 2, 10, 0, Math.PI * 2);
    ctx.fillStyle = c;
    ctx.globalAlpha = a * 0.85;
    ctx.fill();
  });
  ctx.globalAlpha = a;
  ctx.font = `500 28px ${MONO}`;
  ctx.textAlign = 'center';
  ctx.textBaseline = 'middle';
  ctx.fillStyle = 'rgba(255, 255, 255, 0.55)';
  ctx.fillText(reel.title, x + w / 2 - 20, y + bar / 2 + 1);
  counter(cur, prev, p, x + w - 30, y + bar / 2);
  ctx.fillStyle = 'rgba(255, 255, 255, 0.08)';
  ctx.fillRect(x + 1, y + bar, w - 2, 1.5);
  // The file name over the preview, and what the list is on the right.
  const P = WIN.preview;
  ctx.textAlign = 'left';
  ctx.font = `500 27px ${MONO}`;
  ctx.fillStyle = 'rgba(255, 255, 255, 0.75)';
  ctx.beginPath();
  ctx.moveTo(P.x + 4, y + bar + WIN.row / 2 - 10);
  ctx.lineTo(P.x + 20, y + bar + WIN.row / 2);
  ctx.lineTo(P.x + 4, y + bar + WIN.row / 2 + 10);
  ctx.fill();
  ctx.fillText(`/${slug(reel.presets[cur])}`, P.x + 36, y + bar + WIN.row / 2 + 1);
  ctx.fillStyle = ACCENT[1];
  ctx.fillText('>', WIN.list.x + 24, y + bar + WIN.row / 2 + 1);
  ctx.fillStyle = 'rgba(255, 255, 255, 0.75)';
  ctx.fillText('loop --all', WIN.list.x + 56, y + bar + WIN.row / 2 + 1);
  // The preview, in a frame of its own.
  ctx.save();
  ctx.beginPath();
  ctx.roundRect(P.x, P.y, P.w, P.h, 26);
  ctx.fillStyle = '#050507';
  ctx.fill();
  ctx.clip();
  pv(P);
  ctx.restore();
  ctx.beginPath();
  ctx.roundRect(P.x + 0.75, P.y + 0.75, P.w - 1.5, P.h - 1.5, 26);
  ctx.strokeStyle = 'rgba(255, 255, 255, 0.14)';
  ctx.lineWidth = 1.5;
  ctx.stroke();
  // The list.
  listRows(cur - 1 + p, p, cur);
  // The bar along the bottom, filling as they go by.
  const by = y + h - 34;
  const bx = WIN.list.x + 24;
  const bw = x + w - 30 - bx;
  ctx.beginPath();
  ctx.roundRect(bx, by - 4, bw, 8, 4);
  ctx.fillStyle = 'rgba(255, 255, 255, 0.1)';
  ctx.fill();
  const fill = Math.max(0.02, (cur + p) / reel.presets.length);
  ctx.beginPath();
  ctx.roundRect(bx, by - 4, bw * fill, 8, 4);
  ctx.fillStyle = accentGradient(bx, bx + bw);
  ctx.fill();
  ctx.restore();
}

function drawList(t, tl) {
  const n = tl.n;
  ctx.fillStyle = '#060509';
  ctx.fillRect(0, 0, W, H);
  // Which preset, and how far into the change to it.
  const u = t - tl.first;
  const cur = Math.max(0, Math.min(n - 1, Math.floor(u / LIST.step)));
  const into = u - cur * LIST.step;
  const p = cur === 0 || u < 0 ? 1 : Math.min(1, into / LIST.swap);
  const pe = ease(p);
  const prev = Math.max(0, cur - 1);

  // ---- The opening: a background full screen, the logo landing on it.
  if (t < tl.open + LIST.open) {
    // The presets flash by behind the logo (a cut every few frames, each pushing in), then the
    // first one holds as the logo settles.
    const flick = 0.17;
    const nf = Math.min(n, 6);
    const fi = t < flick * nf ? Math.floor(t / flick) : 0;
    const id = reel.presets[fi];
    const k = ease((t - tl.open) / LIST.open); // 0 → 1 as the window opens
    const size = renderAt(id, t, W, H);
    const fu = t < flick * nf ? (t % flick) / flick : (t - flick * nf) / 2;
    const zin = t < flick * nf ? 1.14 - 0.06 * fu : 1.1 - 0.06 * ease(fu);
    ctx.save();
    ctx.globalAlpha = 1 - k;
    ctx.drawImage(gl.canvas, 0, 0, size.width, size.height, (W - W * zin) / 2, (H - H * zin) / 2, W * zin, H * zin);
    ctx.restore();
    if (t < flick * nf) flash(0.2 * (1 - fu / 0.4));
    // A soft dark middle, so the logo reads on any of them.
    const rg = ctx.createRadialGradient(W / 2, H / 2, 0, W / 2, H / 2, W * 0.75);
    rg.addColorStop(0, `rgba(6, 5, 9, ${0.45 * (1 - k)})`);
    rg.addColorStop(1, 'rgba(6, 5, 9, 0)');
    ctx.fillStyle = rg;
    ctx.fillRect(0, 0, W, H);
    ambient(gl.canvas, size.width, size.height, 0.55 * k);
  }
  // ---- The window's preview (and the light behind it): the preset, the next one sliding up over it.
  const P = WIN.preview;
  let pv = () => {};
  if (t >= tl.open - 0.05 && t < tl.end + LIST.end) {
    const tt = Math.max(0, t);
    if (p < 1) {
      const s0 = renderAt(reel.presets[prev], tt, P.w, P.h);
      held.width = s0.width;
      held.height = s0.height;
      held.getContext('2d').drawImage(gl.canvas, 0, 0);
    }
    const s1 = renderAt(reel.presets[cur], tt, P.w, P.h);
    if (t >= tl.open + LIST.open * 0.5) ambient(gl.canvas, s1.width, s1.height, (p < 1 ? 0.35 + 0.3 * pe : 0.65) * Math.min(1, (t - tl.open - LIST.open * 0.5) / 0.4));
    pv = (b) => {
      if (p < 1) {
        const z = 1 - 0.06 * pe;
        const base = ctx.globalAlpha;
        ctx.save();
        ctx.globalAlpha = base * (1 - 0.6 * pe);
        ctx.drawImage(held, 0, 0, held.width, held.height, b.x + (b.w - b.w * z) / 2, b.y + (b.h - b.h * z) / 2 - 40 * pe, b.w * z, b.h * z);
        ctx.restore();
      }
      const dy = (1 - pe) * b.h;
      ctx.save();
      ctx.shadowColor = 'rgba(0, 0, 0, 0.6)';
      ctx.shadowBlur = p < 1 ? 40 : 0;
      ctx.drawImage(gl.canvas, 0, 0, s1.width, s1.height, b.x, b.y + dy, b.w, b.h);
      ctx.restore();
      // Its name, on a soft shade at the foot.
      const sh = ctx.createLinearGradient(0, b.y + b.h - 220, 0, b.y + b.h);
      sh.addColorStop(0, 'rgba(0, 0, 0, 0)');
      sh.addColorStop(1, 'rgba(0, 0, 0, 0.55)');
      ctx.fillStyle = sh;
      ctx.fillRect(b.x, b.y + b.h - 220, b.w, 220);
      const base = ctx.globalAlpha;
      ctx.save();
      ctx.globalAlpha = base * (cur === 0 ? 1 : ease((into - 0.25) / 0.3));
      ctx.font = '800 40px Outfit';
      ctx.textAlign = 'left';
      ctx.textBaseline = 'alphabetic';
      ctx.fillStyle = '#ffffff';
      ctx.shadowColor = 'rgba(0, 0, 0, 0.5)';
      ctx.shadowBlur = 16;
      ctx.fillText(nameOf(reel.presets[cur]), b.x + 26, b.y + b.h - 34);
      ctx.restore();
    };
  }
  // A dark veil over the light, darker at the top and bottom, so the window and words read.
  const veil = ctx.createLinearGradient(0, 0, 0, H);
  veil.addColorStop(0, 'rgba(6, 5, 9, 0.55)');
  veil.addColorStop(0.35, 'rgba(6, 5, 9, 0.25)');
  veil.addColorStop(1, 'rgba(6, 5, 9, 0.7)');
  const veilOn = ease((t - tl.open) / LIST.open);
  if (veilOn > 0) {
    ctx.save();
    ctx.globalAlpha = veilOn;
    ctx.fillStyle = veil;
    ctx.fillRect(0, 0, W, H);
    ctx.restore();
  }

  // The line under the big logo while it's in the middle.
  const sub = ease((t - 0.55) / 0.35) * (1 - ease((t - tl.open) / 0.35));
  if (sub > 0) pillText(reel.headline.join(' ').toLowerCase(), W / 2, H / 2 + 120, { font: '600 40px Inter', fill: 'rgba(8, 8, 14, 0.55)', alpha: sub, dy: (1 - sub) * 20 });

  // ---- The headline and the window.
  const e = t - tl.end;
  const closing = ease(e / 0.7);
  listHeadline((t - tl.open - 0.35) / 0.9, 400, 1 - closing);
  const wo = back((t - tl.open - 0.45) / 0.7);
  if (wo > 0) {
    const z = (0.86 + 0.14 * wo) * (1 - 0.06 * closing);
    listWindow(z, Math.min(1, wo * 1.6) * (1 - closing), cur, prev, pe, pv);
  }

  // ---- The end: the cover background comes back full screen (as at the start), under the logo.
  if (e > 0) {
    const k = ease(e / 0.9);
    const size = renderAt(reel.cover, t, W, H);
    const zz = 1.06 - 0.04 * ease(e / LIST.end);
    ctx.save();
    ctx.globalAlpha = k;
    ctx.drawImage(gl.canvas, 0, 0, size.width, size.height, (W - W * zz) / 2, (H - H * zz) / 2, W * zz, H * zz);
    ctx.restore();
    const rg = ctx.createRadialGradient(W / 2, H / 2, 0, W / 2, H / 2, W * 0.8);
    rg.addColorStop(0, `rgba(6, 5, 9, ${0.5 * k})`);
    rg.addColorStop(1, `rgba(6, 5, 9, ${0.15 * k})`);
    ctx.fillStyle = rg;
    ctx.fillRect(0, 0, W, H);
  }
  // ---- The logo: lands big in the middle, glides up as the window opens, comes back at the end.
  const land = back((t + 0.12) / 0.5);
  const up = ease((t - tl.open) / 0.75);
  const backDown = ease((e - 0.35) / 0.8);
  const ly = H / 2 - 40 + (250 - (H / 2 - 40)) * up + ((H / 2 - 120) - 250) * backDown;
  const ls = 200 + (84 - 200) * up + (150 - 84) * backDown;
  const lc = logoCanvas.getContext('2d');
  lc.clearRect(0, 0, logoCanvas.width, logoCanvas.height);
  drawWordmark(lc, logoCanvas.width / 2, logoCanvas.height / 2, ls, 1);
  // A light sweeping across the letters as it lands.
  const sw = (t - 0.3) / 0.6;
  if (sw > 0 && sw < 1) {
    lc.save();
    lc.globalCompositeOperation = 'source-atop';
    const gx = -200 + sw * (logoCanvas.width + 400);
    const lg = lc.createLinearGradient(gx - 120, 0, gx + 120, 0);
    lg.addColorStop(0, 'rgba(255, 255, 255, 0)');
    lg.addColorStop(0.5, 'rgba(255, 255, 255, 0.9)');
    lg.addColorStop(1, 'rgba(255, 255, 255, 0)');
    lc.fillStyle = lg;
    lc.fillRect(0, 0, logoCanvas.width, logoCanvas.height);
    lc.restore();
  }
  ctx.save();
  ctx.globalAlpha = Math.min(1, (t + 0.1) / 0.15);
  ctx.translate(W / 2, ly);
  const lz = 0.6 + 0.4 * land;
  ctx.scale(lz, lz);
  ctx.drawImage(logoCanvas, -logoCanvas.width / 2, -logoCanvas.height / 2);
  ctx.restore();

  // ---- Where to find them, then a slow fade.
  if (e > 0) {
    const c1 = ease((e - 0.7) / 0.45);
    pillText(reel.cta[0], W / 2, H / 2 + 50, { font: '800 52px Outfit', fill: '#ffffff', color: '#0b0b10', alpha: c1, dy: (1 - c1) * 26, h: 108, padX: 50 });
    const c2 = ease((e - 1.0) / 0.45);
    pillText(reel.cta[1], W / 2, H / 2 + 170, { font: '600 38px Inter', fill: 'rgba(8, 8, 14, 0.6)', color: 'rgba(255, 255, 255, 0.92)', alpha: c2, dy: (1 - c2) * 20, h: 76, padX: 34 });
    const f = ease((e - (LIST.end - LIST.fade)) / LIST.fade);
    if (f > 0) {
      ctx.fillStyle = `rgba(6, 5, 9, ${f})`;
      ctx.fillRect(0, 0, W, H);
    }
  }
}

// ---------------------------------------------------------------- run

window.__run = async () => {
  await document.fonts.ready;
  await Promise.all(['700 40px Inter', '800 40px Inter', '500 40px Inter', '600 40px Inter', '900 40px Outfit', '800 40px Outfit', "500 40px 'JetBrains Mono'", "700 40px 'JetBrains Mono'"].map((f) => document.fonts.load(f)));
  let total;
  let draw;
  if (reel.kind === 'phone') {
    const base = `/tools/reels/out/screens/${name}/`;
    const meta = await (await fetch(`${base}screens.json`)).json();
    for (const [key, s] of Object.entries(meta)) {
      if (key === 'scale') continue;
      const img = new Image();
      img.src = base + s.file;
      await img.decode();
      screens[key] = { ...s, img, scale: meta.scale };
    }
    const scenes = phoneTimeline();
    total = scenes[scenes.length - 1].to;
    draw = (t) => drawPhone(t, scenes);
  } else if (reel.kind === 'drop') {
    // Presets that carry a picture of Hueloop's own (palms): loaded before anything is drawn.
    await whenAssetsReady(reel.presets.map((id) => SCENE_PRESETS.find((p) => p.id === id)?.state.image).filter((im) => im?.on && im.asset).map((im) => im.asset));
    if (ART) {
      artPic = new Image();
      artPic.src = `/art/${ART.key}`;
      await artPic.decode();
      // A blurred, darkened copy of it, drawn once: what the picture fades into.
      artSoft = document.createElement('canvas');
      artSoft.width = W / 4;
      artSoft.height = H / 4;
      const sc = artSoft.getContext('2d');
      sc.filter = 'blur(16px) brightness(0.42) saturate(1.35)';
      const k = Math.max(W / artPic.naturalWidth, H / artPic.naturalHeight) * 1.3 / 4;
      sc.drawImage(artPic, (W / 4 - artPic.naturalWidth * k) / 2, (H / 4 - artPic.naturalHeight * k) / 2, artPic.naturalWidth * k, artPic.naturalHeight * k);
    }
    const tl = dropTimeline();
    total = tl.total;
    draw = (t) => drawDrop(t, tl);
  } else if (reel.kind === 'list') {
    const tl = listTimeline();
    total = tl.total;
    draw = (t) => drawList(t, tl);
  } else {
    // Exactly one loop of the background, so the reel loops without a jump.
    await whenAssetsReady([SCENE_PRESETS.find((p) => p.id === reel.preset)?.state.image].filter((im) => im?.on && im.asset).map((im) => im.asset));
    total = designAt(reel.preset, W, H).anim.duration || 12;
    draw = reel.kind === 'wallpaper' ? drawWallpaper : drawMood;
  }
  if (q.get('at')) {
    for (const t of q.get('at').split(',').map(Number)) {
      draw(t);
      save(await picture(out), `${name}-at-${t}s.png`);
    }
    return { seconds: total };
  }
  if (reel.kind === 'list') {
    const tl = listTimeline();
    draw(tl.first + Math.max(0, reel.presets.indexOf(reel.cover)) * LIST.step + LIST.step * 0.7);
  } else draw(reel.kind === 'phone' ? 0.5 : reel.kind === 'drop' ? 1.2 : total * 0.35);
  save(await picture(out, 'image/jpeg', 0.92), `hueloop-reel-${name}-cover.jpg`);
  save(await encodeReel(out, draw, total, FPS), `hueloop-reel-${name}.mp4`);
  return { seconds: total };
};
window.__ready = true;
