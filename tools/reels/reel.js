// Draws and encodes one Hueloop reel (tools/reels/reels.js) in the browser, for tools/make-reels.mjs:
// the backgrounds with Hueloop's own renderer, the words on top with a 2D canvas, frame by frame,
// into an H.264 MP4 (1080 × 1920, 30 fps). ?reel=<name>; &at=1.2,5,12 draws only those moments
// (for checking the design), as PNGs; &bg=0.67 draws the backgrounds at that share of the size and
// scales them up (much quicker without a graphics chip; the words stay sharp).

import { Renderer } from '/js/renderer.js';
import { renderFrame } from '/js/frame.js';
import { SCENE_PRESETS } from '/js/presets.js';
import { hydrate, clone } from '/js/state.js';
import { PALETTES, applyPalette } from '/js/palettes.js';
import { REELS } from './reels.js';

const W = 1080;
const H = 1920;
const FPS = 30;
const FADE = 0.28; // seconds a cut between backgrounds takes
const q = new URLSearchParams(location.search);
const name = q.get('reel');
const BG = Math.min(1, Math.max(0.25, Number(q.get('bg')) || 1));
const BW = Math.round((W * BG) / 2) * 2;
const BH = Math.round((H * BG) / 2) * 2;
const reel = REELS[name];

const out = document.getElementById('out');
out.width = W;
out.height = H;
const ctx = out.getContext('2d', { willReadFrequently: false });
const gl = new Renderer(document.createElement('canvas'), { preserveDrawingBuffer: true });

// ---------------------------------------------------------------- the backgrounds

function stateOf(id, paletteName) {
  const p = SCENE_PRESETS.find((x) => x.id === id);
  if (!p) throw new Error(`no preset ${id}`);
  const s = hydrate(clone(p.state));
  s.canvas = { ...s.canvas, preset: 'custom', width: BW, height: BH };
  if (paletteName) {
    const look = PALETTES.find((x) => x.name === paletteName);
    if (!look) throw new Error(`no color look ${paletteName}`);
    applyPalette(s, look);
  }
  return s;
}

// The timeline: each beat from `from` to `to` seconds; the end card after them.
let at = 0;
const beats = reel.beats.map((b) => {
  const looks = b.palettes?.length ? b.palettes : [null];
  const beat = { ...b, from: at, to: at + b.seconds, states: looks.map((l) => stateOf(b.preset, l)) };
  at += b.seconds;
  return beat;
});
const endFrom = at;
const endState = stateOf(reel.end.preset);
const TOTAL = endFrom + reel.end.seconds;

/** Draw a design at time t (seconds, its own loop) onto the 2D canvas. */
function background(s, t, alpha = 1) {
  renderFrame(gl, s, (t / (s.anim.duration || 12)) % 1, { width: BW, height: BH });
  ctx.globalAlpha = alpha;
  ctx.imageSmoothingQuality = 'high';
  ctx.drawImage(gl.canvas, 0, 0, BW, BH, 0, 0, W, H);
  ctx.globalAlpha = 1;
}

/** Which state of a beat shows at time t (beats with color looks change look every so often). */
function beatState(b, t) {
  const n = b.states.length;
  if (n === 1) return { s: b.states[0], cut: null };
  const each = b.seconds / n;
  const i = Math.min(n - 1, Math.floor((t - b.from) / each));
  return { s: b.states[i], cut: i > 0 ? { prev: b.states[i - 1], since: t - (b.from + i * each) } : null };
}

// ---------------------------------------------------------------- words

const ease = (x) => 1 - (1 - Math.min(1, Math.max(0, x))) ** 3;
const back = (x) => {
  x = Math.min(1, Math.max(0, x));
  const c = 1.7;
  return 1 + (c + 1) * (x - 1) ** 3 + c * (x - 1) ** 2;
};

function text(str, x, y, { font, color = '#fff', align = 'center', alpha = 1, shadow = 0.55, scale = 1, dy = 0, maxWidth } = {}) {
  ctx.save();
  ctx.globalAlpha = alpha;
  ctx.font = font;
  ctx.textAlign = align;
  ctx.textBaseline = 'middle';
  ctx.translate(x, y + dy);
  ctx.scale(scale, scale);
  if (shadow) {
    ctx.shadowColor = `rgba(0, 0, 0, ${shadow})`;
    ctx.shadowBlur = 28;
    ctx.shadowOffsetY = 4;
  }
  ctx.fillStyle = color;
  ctx.fillText(str, 0, 0, maxWidth);
  ctx.restore();
}

function pill(cx, cy, w, h, fill, alpha = 1) {
  ctx.save();
  ctx.globalAlpha = alpha;
  ctx.beginPath();
  ctx.roundRect(cx - w / 2, cy - h / 2, w, h, h / 2);
  ctx.fillStyle = fill;
  ctx.fill();
  ctx.restore();
}

/** The Hueloop wordmark ("huelo" + a rainbow "o" with a spark + "p"), centered at cx, cy. */
function wordmark(cx, cy, size, alpha = 1) {
  ctx.save();
  ctx.globalAlpha = alpha;
  ctx.font = `900 ${size}px Outfit`;
  ctx.textBaseline = 'alphabetic';
  ctx.letterSpacing = `${-0.04 * size}px`;
  const a = 'huelo';
  const o = 'o';
  const p = 'p';
  const wa = ctx.measureText(a).width;
  const wo = ctx.measureText(o).width;
  const wp = ctx.measureText(p).width;
  let x = cx - (wa + wo + wp) / 2;
  const base = cy + size * 0.34;
  ctx.shadowColor = 'rgba(0, 0, 0, 0.45)';
  ctx.shadowBlur = 30;
  ctx.fillStyle = '#f5f3ef';
  ctx.fillText(a, x, base);
  x += wa;
  const g = ctx.createConicGradient((200 * Math.PI) / 180 - Math.PI / 2, x + wo * 0.492, base - size * 0.26);
  ['#ff3d77', '#ffb300', '#2ee6a6', '#3d7dff', '#a45cff', '#ff3d77'].forEach((c, i) => g.addColorStop(i / 5, c));
  ctx.fillStyle = g;
  ctx.fillText(o, x, base);
  // The spark in the middle of the o.
  const sx = x + wo * 0.492;
  const sy = base - size * 0.245;
  const r = size * 0.085;
  ctx.shadowBlur = 0;
  ctx.fillStyle = '#f5f3ef';
  ctx.beginPath();
  ctx.moveTo(sx, sy - r);
  ctx.quadraticCurveTo(sx + r * 0.12, sy - r * 0.12, sx + r, sy);
  ctx.quadraticCurveTo(sx + r * 0.12, sy + r * 0.12, sx, sy + r);
  ctx.quadraticCurveTo(sx - r * 0.12, sy + r * 0.12, sx - r, sy);
  ctx.quadraticCurveTo(sx - r * 0.12, sy - r * 0.12, sx, sy - r);
  ctx.fill();
  ctx.shadowBlur = 30;
  ctx.fillStyle = '#f5f3ef';
  ctx.fillText(p, x + wo, base);
  ctx.restore();
}

/** A soft dark wash from the top, so white words read on any background. */
function scrim(strength, from = 0, to = H * 0.62) {
  const g = ctx.createLinearGradient(0, from, 0, to);
  g.addColorStop(0, `rgba(4, 4, 10, ${strength})`);
  g.addColorStop(1, 'rgba(4, 4, 10, 0)');
  ctx.fillStyle = g;
  ctx.fillRect(0, from, W, to - from);
}

// ---------------------------------------------------------------- the layers on top

function hook(t) {
  const h = reel.hook;
  const fadeOut = 1 - ease((t - (reel.hookSeconds - 0.3)) / 0.3);
  if (fadeOut <= 0) return;
  ctx.save();
  ctx.globalAlpha = fadeOut;
  const v = ctx.createRadialGradient(W / 2, H * 0.42, 80, W / 2, H * 0.42, H * 0.6);
  v.addColorStop(0, 'rgba(4, 4, 10, 0.5)');
  v.addColorStop(1, 'rgba(4, 4, 10, 0.15)');
  ctx.fillStyle = v;
  ctx.fillRect(0, 0, W, H);
  // The address first, so it is the first thing read.
  const k = ease(t / 0.25);
  ctx.font = '700 46px Inter';
  const kw = ctx.measureText(h.kicker).width + 76;
  pill(W / 2, 470, kw, 92, 'rgba(255, 255, 255, 0.16)', k);
  text(h.kicker, W / 2, 471, { font: '700 46px Inter', alpha: k, shadow: 0, dy: (1 - k) * 20 });
  // The title, word by word.
  const lines = h.title;
  const size = lines.some((l) => l.length > 12) ? 118 : 138;
  lines.forEach((line, i) => {
    const s = 0.15 + i * 0.18;
    const x = (t - s) / 0.28;
    text(line, W / 2, 680 + i * size * 1.02, { font: `900 ${size}px Outfit`, alpha: ease(x), scale: 0.7 + 0.3 * back(x), shadow: 0.6, maxWidth: W - 120 });
  });
  const sx = (t - (0.2 + lines.length * 0.18)) / 0.3;
  text(h.sub, W / 2, 680 + lines.length * size * 1.02 + 40, { font: '600 46px Inter', color: 'rgba(255, 255, 255, 0.92)', alpha: ease(sx), dy: (1 - ease(sx)) * 24, maxWidth: W - 140 });
  ctx.restore();
}

function caption(b, t) {
  if (!b.caption) return;
  const x = (t - b.from) / 0.3;
  const leave = 1 - ease((t - (b.to - 0.2)) / 0.2);
  scrim(0.55 * leave, 0, 900);
  text(b.caption, W / 2, 470, { font: '800 92px Outfit', alpha: ease(x) * leave, dy: (1 - ease(x)) * 40, shadow: 0.65, maxWidth: W - 120 });
}

/** Along the bottom of the beats: where it's from, always. */
function bar(t) {
  const x = ease((t - (reel.hookSeconds - 0.15)) / 0.35) * (1 - ease((t - (endFrom - 0.1)) / 0.2));
  if (x <= 0) return;
  ctx.font = '700 40px Inter';
  const w = ctx.measureText(reel.bar).width + 80;
  pill(W / 2, 1420, w, 88, 'rgba(6, 6, 12, 0.62)', x);
  text(reel.bar, W / 2, 1421, { font: '700 40px Inter', alpha: x, shadow: 0, dy: (1 - x) * 20 });
}

function endCard(t) {
  const e = reel.end;
  const u = t - endFrom;
  ctx.fillStyle = `rgba(5, 5, 10, ${0.5 * ease(u / 0.4)})`;
  ctx.fillRect(0, 0, W, H);
  const step = (i) => ease((u - 0.1 - i * 0.12) / 0.4);
  const rise = (i) => (1 - step(i)) * 40;
  wordmark(W / 2, 760 + rise(0), 196, step(0));
  text(e.line1, W / 2, 980, { font: '800 74px Outfit', alpha: step(1), dy: rise(1), maxWidth: W - 100 });
  text(e.line2, W / 2, 1070, { font: '600 44px Inter', color: 'rgba(255, 255, 255, 0.9)', alpha: step(2), dy: rise(2), maxWidth: W - 120 });
  // The address, as a button, gently pulsing so the eye goes there.
  const pulse = 1 + 0.035 * Math.sin(Math.max(0, u - 0.8) * Math.PI * 1.6) * step(3);
  ctx.save();
  ctx.translate(W / 2, 1240 + rise(3));
  ctx.scale(pulse, pulse);
  ctx.font = '800 68px Outfit';
  const bw = ctx.measureText(`${e.button}  →`).width + 140;
  pill(0, 0, bw, 140, '#f5f3ef', step(3));
  ctx.restore();
  text(`${e.button}  →`, W / 2, 1242, { font: '800 68px Outfit', color: '#0b0b10', alpha: step(3), shadow: 0, dy: rise(3), scale: pulse });
  text(e.small, W / 2, 1410, { font: '600 40px Inter', color: 'rgba(255, 255, 255, 0.82)', alpha: step(4), dy: rise(4), maxWidth: W - 120 });
}

// ---------------------------------------------------------------- one frame

function draw(t) {
  if (t < endFrom) {
    const i = beats.findIndex((b) => t < b.to);
    const b = beats[i];
    const { s, cut } = beatState(b, t);
    background(s, t);
    // A quick cross-fade from the beat (or the color look) before.
    if (cut && cut.since < FADE) {
      ctx.save();
      background(cut.prev, t, 1 - ease(cut.since / FADE));
      ctx.restore();
    } else if (i > 0 && t - b.from < FADE) {
      const p = beats[i - 1];
      background(p.states[p.states.length - 1], t, 1 - ease((t - b.from) / FADE));
    }
    if (t < reel.hookSeconds) hook(t);
    else caption(b, t);
    bar(t);
  } else {
    background(endState, t);
    if (t - endFrom < FADE) {
      const p = beats[beats.length - 1];
      background(p.states[p.states.length - 1], t, 1 - ease((t - endFrom) / FADE));
    }
    endCard(t);
  }
}

async function encode() {
  const { Muxer, ArrayBufferTarget } = await import('/vendor/mp4-muxer.mjs');
  const target = new ArrayBufferTarget();
  const muxer = new Muxer({ target, video: { codec: 'avc', width: W, height: H, frameRate: FPS }, fastStart: 'in-memory', firstTimestampBehavior: 'offset' });
  let err = null;
  const enc = new VideoEncoder({ output: (c, m) => muxer.addVideoChunk(c, m), error: (e) => { err = e; } });
  const config = { codec: 'avc1.640033', width: W, height: H, bitrate: 16e6, framerate: FPS, bitrateMode: 'constant' };
  const ok = await VideoEncoder.isConfigSupported(config);
  enc.configure(ok.supported ? config : { ...config, codec: 'avc1.4d0033' });
  const frames = Math.round(TOTAL * FPS);
  for (let i = 0; i < frames; i++) {
    if (err) throw err;
    draw(i / FPS);
    const f = new VideoFrame(out, { timestamp: Math.round((i * 1e6) / FPS), duration: Math.round(1e6 / FPS) });
    enc.encode(f, { keyFrame: i % 60 === 0 });
    f.close();
    while (enc.encodeQueueSize > 4) await new Promise((r) => setTimeout(r, 2));
    window.__progress = (i + 1) / frames;
  }
  await enc.flush();
  muxer.finalize();
  return new Blob([target.buffer], { type: 'video/mp4' });
}

function save(blob, file) {
  const a = document.createElement('a');
  a.href = URL.createObjectURL(blob);
  a.download = file;
  document.body.append(a);
  a.click();
}

window.__run = async () => {
  await document.fonts.ready;
  await Promise.all(['900 40px Outfit', '800 40px Outfit', '700 40px Inter', '600 40px Inter'].map((f) => document.fonts.load(f)));
  if (q.get('at')) {
    for (const t of q.get('at').split(',').map(Number)) {
      draw(t);
      save(await new Promise((r) => out.toBlob(r, 'image/png')), `${name}-at-${t}s.png`);
    }
    return { seconds: TOTAL };
  }
  // The cover: the hook, fully on screen.
  draw(Math.min(reel.hookSeconds - 0.35, 1.6));
  save(await new Promise((r) => out.toBlob(r, 'image/jpeg', 0.92)), `hueloop-reel-${name}-cover.jpg`);
  save(await encode(), `hueloop-reel-${name}.mp4`);
  return { seconds: TOTAL };
};
window.__ready = true;
