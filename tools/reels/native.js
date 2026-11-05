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

// ---------------------------------------------------------------- run

window.__run = async () => {
  await document.fonts.ready;
  await Promise.all(['700 40px Inter', '500 40px Inter'].map((f) => document.fonts.load(f)));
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
  draw(reel.kind === 'phone' ? 0.5 : total * 0.35);
  save(await picture(out, 'image/jpeg', 0.92), `hueloop-reel-${name}-cover.jpg`);
  save(await encodeReel(out, draw, total, FPS), `hueloop-reel-${name}.mp4`);
  return { seconds: total };
};
window.__ready = true;
