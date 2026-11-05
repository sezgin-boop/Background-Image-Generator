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
import { PALETTES, applyPalette } from '/js/palettes.js';
import { NATIVE } from './native-reels.js';
import { encodeReel, save, picture } from './encode.js';

const W = 1080;
const H = 1920;
const FPS = 30;
const q = new URLSearchParams(location.search);
const name = q.get('reel');
const BG = Math.min(1, Math.max(0.25, Number(q.get('bg')) || 1));
const reel = NATIVE[name];
if (!reel) throw new Error(`no reel ${name}`);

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

// ---------------------------------------------------------------- 'drop'

const back = (x) => {
  x = Math.min(1, Math.max(0, x));
  return 1 + 2.7 * (x - 1) ** 3 + 1.7 * (x - 1) ** 2;
};
const DROP = { hook: 1.8, beat: 0.8, use: 2.0, color: 2.4, end: 3.0, zoom: 0.45 };
// Instagram and TikTok cover the top (the header) and the bottom (the caption and the name) of a
// reel, and the right edge (the buttons): words stay between these.
const SAFE = { top: 200, bottom: 1340 };

function dropTimeline() {
  const n = reel.presets.length;
  const beats = DROP.hook;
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
    ctx.fillText('Thursday 6 November', W / 2, SAFE.top + 130);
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
    ctx.fillText('YOUR TITLE', 0, 0, W - 100);
    ctx.font = '600 44px Inter';
    ctx.letterSpacing = '10px';
    ctx.fillStyle = 'rgba(255, 255, 255, 0.85)';
    ctx.fillText('A FILM BY YOU', 0, 120);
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
  // The question, over the middle.
  const q = back((u - 0.35) / 0.35);
  if (q > 0) {
    const pulse = 1 + 0.04 * Math.sin(Math.max(0, u - 0.8) * Math.PI * 2.2);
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
  // Into the first one, which is how the reel opens: it plays again without a seam.
  const z = (u - (DROP.end - DROP.zoom)) / DROP.zoom;
  if (z > 0) {
    const k = ease(z);
    const b = { x: 6, y: 6, w: W / cols - 12, h: ch - 12 };
    const box = { x: b.x * (1 - k), y: b.y * (1 - k), w: b.w + (W - b.w) * k, h: b.h + (H - b.h) * k };
    const s0 = designAt(reel.presets[0], W, H);
    const size = { width: s0.canvas.width, height: s0.canvas.height };
    renderFrame(gl, s0, (t / (s0.anim.duration || 12)) % 1, size);
    // Cropped to the box's shape (cover), as the cell showed it.
    const ar = box.w / box.h;
    const sw = Math.min(size.width, size.height * ar);
    const sh = sw / ar;
    ctx.save();
    ctx.beginPath();
    ctx.roundRect(box.x, box.y, box.w, box.h, 22 * (1 - k));
    ctx.clip();
    ctx.drawImage(gl.canvas, (size.width - sw) / 2, (size.height - sh) / 2, sw, sh, box.x, box.y, box.w, box.h);
    ctx.restore();
  }
}

function drawDrop(t, tl) {
  if (t < tl.beats) dropHook(t);
  else if (t < tl.use) dropBeat(t, tl);
  else if (t < tl.color) dropUse(t, tl);
  else if (t < tl.end) dropColor(t, tl);
  else dropEnd(t, tl);
}

// ---------------------------------------------------------------- run

window.__run = async () => {
  await document.fonts.ready;
  await Promise.all(['700 40px Inter', '800 40px Inter', '500 40px Inter', '900 40px Outfit', '800 40px Outfit'].map((f) => document.fonts.load(f)));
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
    const tl = dropTimeline();
    total = tl.total;
    draw = (t) => drawDrop(t, tl);
  } else {
    // Exactly one loop of the background, so the reel loops without a jump.
    total = designAt(reel.preset, W, H).anim.duration || 12;
    draw = drawMood;
  }
  if (q.get('at')) {
    for (const t of q.get('at').split(',').map(Number)) {
      draw(t);
      save(await picture(out), `${name}-at-${t}s.png`);
    }
    return { seconds: total };
  }
  draw(reel.kind === 'phone' ? 0.5 : reel.kind === 'drop' ? 1.2 : total * 0.35);
  save(await picture(out, 'image/jpeg', 0.92), `hueloop-reel-${name}-cover.jpg`);
  save(await encodeReel(out, draw, total, FPS), `hueloop-reel-${name}.mp4`);
  return { seconds: total };
};
window.__ready = true;
