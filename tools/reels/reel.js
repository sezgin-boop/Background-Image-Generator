// Draws and encodes one Hueloop reel (tools/reels/reels.js) in the browser, for tools/make-reels.mjs:
// the backgrounds with Hueloop's own renderer, the words on top with a 2D canvas, frame by frame,
// into an H.264 MP4 (1080 × 1920, 30 fps). ?reel=<name>; &at=1.2,5,12 draws only those moments
// (for checking the design), as PNGs; &bg=0.67 draws the backgrounds at that share of the size and
// scales them up (much quicker without a graphics chip; the words stay sharp).
//
// A reel opens on its hook: 'browser' (a big line naming the website over a browser window, the
// address typing in and backgrounds playing in it, then a zoom into it), 'editor' (an editing app
// with the Hueloop panel: the cursor presses Add to comp, the background appears behind the title
// and its layer in the timeline, then a zoom into the comp), or 'text' (words over the first beat).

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
let ctx = out.getContext('2d', { willReadFrequently: false });
// The hook is drawn here too while the reel zooms into it.
const hookCanvas = document.createElement('canvas');
hookCanvas.width = W;
hookCanvas.height = H;
const hookCtx = hookCanvas.getContext('2d');
const panelImg = new Image();
const gl = new Renderer(document.createElement('canvas'), { preserveDrawingBuffer: true });

// ---------------------------------------------------------------- the backgrounds

const presetOf = (id) => SCENE_PRESETS.find((x) => x.id === id) || (() => { throw new Error(`no preset ${id}`); })();

function stateOf(id, paletteName, w = W, h = H) {
  const p = presetOf(id);
  const s = hydrate(clone(p.state));
  s.canvas = { ...s.canvas, preset: 'custom', width: Math.round((w * BG) / 2) * 2, height: Math.round((h * BG) / 2) * 2 };
  if (paletteName) {
    const look = PALETTES.find((x) => x.name === paletteName);
    if (!look) throw new Error(`no color look ${paletteName}`);
    applyPalette(s, look);
  }
  return s;
}

/** A design for a box of w × h: "preset-id" or "preset-id|Color look" (kept, it is drawn every frame). */
const designs = new Map();
function designAt(spec, w, h) {
  const key = `${spec}@${w}x${h}`;
  if (!designs.has(key)) {
    const [id, look] = spec.split('|');
    designs.set(key, stateOf(id, look || null, w, h));
  }
  return designs.get(key);
}

// The timeline: the hook, each beat from `from` to `to` seconds, then the end card. A framed hook
// ('browser', 'editor') comes before the beats; a 'text' hook is drawn over the first beat.
const HOOK = reel.hook.type || 'text';
const FRAMED = HOOK !== 'text';
const ZOOM = 0.5; // seconds the zoom into the hook's window takes
let at = FRAMED ? reel.hookSeconds : 0;
const beats = reel.beats.map((b) => {
  const looks = b.palettes?.length ? b.palettes : [null];
  const beat = { ...b, from: at, to: at + b.seconds, states: looks.map((l) => stateOf(b.preset, l)) };
  at += b.seconds;
  return beat;
});
const endFrom = at;
const endState = stateOf(reel.end.preset);
const TOTAL = endFrom + reel.end.seconds;

/** Draw a design at time t (seconds, its own loop) into a box of the 2D canvas (all of it by default). */
function drawDesign(s, t, box = { x: 0, y: 0, w: W, h: H }, alpha = 1) {
  const size = { width: s.canvas.width, height: s.canvas.height };
  renderFrame(gl, s, (t / (s.anim.duration || 12)) % 1, size);
  ctx.save();
  ctx.globalAlpha = alpha;
  ctx.imageSmoothingQuality = 'high';
  ctx.drawImage(gl.canvas, 0, 0, size.width, size.height, box.x, box.y, box.w, box.h);
  ctx.restore();
}
const background = (s, t, alpha = 1) => drawDesign(s, t, undefined, alpha);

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

function roundRect(x, y, w, h, r, fill, stroke) {
  ctx.beginPath();
  ctx.roundRect(x, y, w, h, r);
  if (fill) {
    ctx.fillStyle = fill;
    ctx.fill();
  }
  if (stroke) {
    ctx.strokeStyle = stroke;
    ctx.lineWidth = 2;
    ctx.stroke();
  }
}

/** A four-pointed spark (Hueloop's and Ask Claude's sign). */
function spark(x, y, r, fill) {
  ctx.beginPath();
  ctx.moveTo(x, y - r);
  ctx.quadraticCurveTo(x + r * 0.15, y - r * 0.15, x + r, y);
  ctx.quadraticCurveTo(x + r * 0.15, y + r * 0.15, x, y + r);
  ctx.quadraticCurveTo(x - r * 0.15, y + r * 0.15, x - r, y);
  ctx.quadraticCurveTo(x - r * 0.15, y - r * 0.15, x, y - r);
  ctx.fillStyle = fill;
  ctx.fill();
}

const GRAD = (x0, x1) => {
  const g = ctx.createLinearGradient(x0, 0, x1, 0);
  g.addColorStop(0, '#8b6cff');
  g.addColorStop(1, '#ff5ea8');
  return g;
};

/** The page behind a framed hook: near black, with Hueloop's violet and pink glows. */
function backdrop() {
  ctx.fillStyle = '#07070b';
  ctx.fillRect(0, 0, W, H);
  for (const [x, y, r, c] of [[W * 0.1, H * 0.16, 900, 'rgba(124, 92, 255, 0.38)'], [W * 0.95, H * 0.78, 900, 'rgba(255, 94, 138, 0.22)']]) {
    const g = ctx.createRadialGradient(x, y, 0, x, y, r);
    g.addColorStop(0, c);
    g.addColorStop(1, 'rgba(0, 0, 0, 0)');
    ctx.fillStyle = g;
    ctx.fillRect(0, 0, W, H);
  }
}

/**
 * The hook's big lines: the first is there from the very first frame (what a thumbnail and a
 * scrolling thumb see), the second pops in right after; `mark` gets a marker swiped behind it.
 */
function headline(lines, mark, t, y0) {
  let size = 104;
  ctx.save();
  ctx.font = `900 ${size}px Outfit`;
  ctx.letterSpacing = '-2px';
  const widest = Math.max(...lines.map((l) => ctx.measureText(l).width));
  ctx.restore();
  if (widest > W - 90) size = Math.floor((size * (W - 90)) / widest);
  lines.forEach((line, i) => {
    const y = y0 + i * size * 1.06;
    const x = i === 0 ? 1 : (t - 0.08) / 0.22;
    const a = i === 0 ? 1 : ease(x);
    const sc = i === 0 ? 1 : 0.8 + 0.2 * back(x);
    ctx.save();
    ctx.globalAlpha = a;
    ctx.translate(W / 2, y);
    ctx.scale(sc, sc);
    ctx.font = `900 ${size}px Outfit`;
    ctx.letterSpacing = '-2px';
    ctx.textAlign = 'center';
    ctx.textBaseline = 'middle';
    const k = mark ? line.indexOf(mark) : -1;
    if (k >= 0) {
      const full = ctx.measureText(line).width;
      const pre = ctx.measureText(line.slice(0, k)).width;
      const mw = ctx.measureText(mark).width;
      const p = ease((t - 0.3) / 0.35);
      ctx.save();
      ctx.transform(1, 0, -0.12, 1, 0, 0);
      roundRect(-full / 2 + pre - 16, -size * 0.44, (mw + 32) * p, size * 0.9, 16, GRAD(-full / 2 + pre, -full / 2 + pre + mw));
      ctx.restore();
    }
    ctx.shadowColor = 'rgba(0, 0, 0, 0.5)';
    ctx.shadowBlur = 24;
    ctx.fillStyle = '#ffffff';
    ctx.fillText(line, 0, 0);
    ctx.restore();
  });
  return y0 + lines.length * size * 1.06;
}

let focus = { x: W / 2, y: H / 2, w: W }; // what the zoom goes into: set by the hook scene

/** 'browser': the website in a browser window, the address typing in, backgrounds cutting by. */
function browserHook(t) {
  const h = reel.hook;
  backdrop();
  headline(h.lines, h.mark, t, 330);
  const enter = ease(t / 0.3);
  const r = { x: 60, y: 640 + (1 - enter) * 30, w: 960, h: 740 };
  const c = { x: r.x, y: r.y + 72, w: r.w, h: r.h - 72 };
  focus = { x: c.x + c.w / 2, y: c.y + c.h / 2, w: c.w };
  ctx.save();
  ctx.shadowColor = 'rgba(0, 0, 0, 0.65)';
  ctx.shadowBlur = 90;
  ctx.shadowOffsetY = 36;
  roundRect(r.x, r.y, r.w, r.h, 30, '#18181f');
  ctx.restore();
  ctx.save();
  ctx.beginPath();
  ctx.roundRect(r.x, r.y, r.w, r.h, 30);
  ctx.clip();
  // The site: backgrounds cutting by, with its own top bar.
  const list = h.presets;
  const i = Math.min(list.length - 1, Math.floor(t / (h.cut || 0.55)));
  drawDesign(designAt(list[i], c.w, c.h), t, c);
  const top = ctx.createLinearGradient(0, c.y, 0, c.y + 160);
  top.addColorStop(0, 'rgba(0, 0, 0, 0.45)');
  top.addColorStop(1, 'rgba(0, 0, 0, 0)');
  ctx.fillStyle = top;
  ctx.fillRect(c.x, c.y, c.w, 160);
  wordmark(c.x + 130, c.y + 58, 54);
  roundRect(c.x + c.w - 250, c.y + 30, 220, 58, 29, 'rgba(245, 243, 239, 0.96)');
  text('Make yours →', c.x + c.w - 140, c.y + 60, { font: '700 26px Inter', color: '#0b0b10', shadow: 0 });
  // The browser's bar, with the address typing in.
  roundRect(r.x, r.y, r.w, 72, 0, '#1d1d26');
  [['#ff5f57', 40], ['#febc2e', 72], ['#28c840', 104]].forEach(([col, dx]) => {
    ctx.beginPath();
    ctx.arc(r.x + dx, r.y + 36, 10, 0, Math.PI * 2);
    ctx.fillStyle = col;
    ctx.fill();
  });
  const ux = r.x + 160;
  const uw = r.w - 320;
  roundRect(ux, r.y + 14, uw, 44, 22, '#0d0d12');
  // A padlock.
  ctx.strokeStyle = '#9a9aa8';
  ctx.lineWidth = 3;
  ctx.beginPath();
  ctx.arc(ux + 34, r.y + 31, 6, Math.PI, 0);
  ctx.stroke();
  roundRect(ux + 25, r.y + 31, 18, 14, 3, '#9a9aa8');
  const url = h.url || 'hueloop.app';
  const n = Math.round(ease(t / 0.5) * url.length);
  ctx.font = '600 28px Inter';
  ctx.textAlign = 'left';
  ctx.textBaseline = 'middle';
  ctx.fillStyle = '#ededf2';
  ctx.fillText(url.slice(0, n), ux + 58, r.y + 37);
  if (n < url.length || Math.floor(t * 2.6) % 2 === 0) ctx.fillRect(ux + 60 + ctx.measureText(url.slice(0, n)).width, r.y + 22, 3, 30);
  ctx.restore();
  ctx.save();
  ctx.beginPath();
  ctx.roundRect(r.x, r.y, r.w, r.h, 30);
  ctx.strokeStyle = 'rgba(255, 255, 255, 0.14)';
  ctx.lineWidth = 2;
  ctx.stroke();
  ctx.restore();
  const sx = ease((t - 0.55) / 0.3);
  text(h.sub, W / 2, r.y + r.h + 90, { font: '600 44px Inter', color: 'rgba(255, 255, 255, 0.9)', alpha: sx, dy: (1 - sx) * 20, maxWidth: W - 120 });
}

/** A mouse pointer at x, y. */
function pointer(x, y, scale = 1) {
  ctx.save();
  ctx.translate(x, y);
  ctx.scale(scale * 1.6, scale * 1.6);
  ctx.beginPath();
  ctx.moveTo(0, 0);
  ctx.lineTo(0, 26);
  ctx.lineTo(7, 19);
  ctx.lineTo(12, 30);
  ctx.lineTo(17, 28);
  ctx.lineTo(12, 17);
  ctx.lineTo(21, 17);
  ctx.closePath();
  ctx.fillStyle = '#ffffff';
  ctx.strokeStyle = '#000000';
  ctx.lineWidth = 2;
  ctx.shadowColor = 'rgba(0, 0, 0, 0.5)';
  ctx.shadowBlur = 8;
  ctx.fill();
  ctx.stroke();
  ctx.restore();
}

/** 'editor': an editing app with the Hueloop panel; the cursor adds the background to the comp. */
function editorHook(t) {
  const h = reel.hook;
  const CLICK = h.click || 1.05;
  backdrop();
  headline(h.lines, h.mark, t, 320);
  const enter = ease(t / 0.3);
  const r = { x: 30, y: 600 + (1 - enter) * 30, w: 1020, h: 780 };
  ctx.save();
  ctx.shadowColor = 'rgba(0, 0, 0, 0.65)';
  ctx.shadowBlur = 90;
  ctx.shadowOffsetY = 36;
  roundRect(r.x, r.y, r.w, r.h, 26, '#16161c');
  ctx.restore();
  // The app's title bar.
  roundRect(r.x, r.y, r.w, 56, [26, 26, 0, 0], '#1f1f27');
  [['#ff5f57', 34], ['#febc2e', 62], ['#28c840', 90]].forEach(([col, dx]) => {
    ctx.beginPath();
    ctx.arc(r.x + dx, r.y + 28, 9, 0, Math.PI * 2);
    ctx.fillStyle = col;
    ctx.fill();
  });
  text(h.app || 'Main title · 1920 × 1080 · 29.97 fps', r.x + r.w / 2, r.y + 29, { font: '600 24px Inter', color: '#a8a8b6', shadow: 0 });
  // The comp viewer: the title on black, then on the background.
  const v = { x: r.x + 22, y: r.y + 76, w: 636, h: 358 };
  focus = { x: v.x + v.w / 2, y: v.y + v.h / 2, w: v.w };
  roundRect(v.x, v.y, v.w, v.h, 6, '#0b0b0e');
  const shown = ease((t - CLICK - 0.05) / 0.3);
  if (shown > 0) drawDesign(designAt(h.preset, v.w, v.h), t, v, shown);
  ctx.save();
  ctx.font = '900 58px Outfit';
  ctx.letterSpacing = '6px';
  ctx.textAlign = 'center';
  ctx.textBaseline = 'middle';
  ctx.fillStyle = '#ffffff';
  ctx.shadowColor = 'rgba(0, 0, 0, 0.4)';
  ctx.shadowBlur = 20;
  ctx.fillText(h.title || 'YOUR TITLE', v.x + v.w / 2, v.y + v.h / 2);
  ctx.restore();
  // The timeline: two layers, then the background's layer drops in at the bottom.
  const tl = { x: v.x, y: v.y + v.h + 22, w: v.w, h: r.y + r.h - 22 - (v.y + v.h + 22) };
  roundRect(tl.x, tl.y, tl.w, tl.h, 8, '#101015');
  text('Timeline', tl.x + 18, tl.y + 26, { font: '700 22px Inter', color: '#8a8a99', align: 'left', shadow: 0 });
  const rows = [['Your title', '#3d7dff'], ['Logo', '#2ee6a6']];
  const added = ease((t - CLICK - 0.15) / 0.3);
  const name = `Hueloop · ${presetOf(h.preset).name}`;
  const rowY = (i) => tl.y + 66 + i * 64;
  rows.forEach(([label, col], i) => {
    text(label, tl.x + 18, rowY(i), { font: '600 24px Inter', color: '#d6d6e0', align: 'left', shadow: 0 });
    roundRect(tl.x + 200, rowY(i) - 18, tl.w - 220, 36, 8, col);
  });
  if (added > 0) {
    ctx.save();
    ctx.globalAlpha = added;
    const y = rowY(2) + (1 - added) * 40;
    text(name, tl.x + 18, y, { font: '700 24px Inter', color: '#ffffff', align: 'left', shadow: 0, maxWidth: 176 });
    ctx.shadowColor = 'rgba(255, 94, 168, 0.8)';
    ctx.shadowBlur = 24 * (1 - ease((t - CLICK - 0.45) / 0.6));
    roundRect(tl.x + 200, y - 18, tl.w - 220, 36, 8, GRAD(tl.x + 200, tl.x + tl.w - 20));
    ctx.restore();
  }
  const ph = tl.x + 200 + (((t * 0.22) % 1) * (tl.w - 220));
  ctx.fillStyle = '#ff5e7e';
  ctx.fillRect(ph, tl.y + 40, 3, tl.h - 52);
  // The Hueloop panel (a picture of it), and the click on Add to comp.
  const pw = 320;
  const p = { x: r.x + r.w - pw - 22, y: r.y + 76, w: pw, h: (pw * panelImg.naturalHeight) / panelImg.naturalWidth };
  ctx.save();
  ctx.beginPath();
  ctx.roundRect(p.x, p.y, p.w, Math.min(p.h, r.y + r.h - 22 - p.y), 12);
  ctx.clip();
  ctx.drawImage(panelImg, p.x, p.y, p.w, p.h);
  const btn = { x: p.x + p.w / 2, y: p.y + p.h * (857 / 1280) };
  const press = 1 - Math.abs((t - CLICK) / 0.12);
  if (press > 0) roundRect(p.x + 12, btn.y - 34, p.w - 24, 68, 34, `rgba(255, 255, 255, ${0.35 * press})`);
  ctx.restore();
  const ring = (t - CLICK) / 0.45;
  if (ring > 0 && ring < 1) {
    ctx.beginPath();
    ctx.arc(btn.x, btn.y, 20 + 70 * ease(ring), 0, Math.PI * 2);
    ctx.strokeStyle = `rgba(255, 255, 255, ${0.8 * (1 - ring)})`;
    ctx.lineWidth = 5;
    ctx.stroke();
  }
  const move = ease((t - 0.2) / (CLICK - 0.3));
  const from = { x: r.x + 420, y: r.y + r.h - 120 };
  const down = t > CLICK - 0.05 && t < CLICK + 0.12 ? 0.88 : 1;
  pointer(from.x + (btn.x - from.x) * move, from.y + (btn.y - from.y) * move, down);
  const sx = ease((t - CLICK - 0.3) / 0.3);
  text(h.sub, W / 2, r.y + r.h + 86, { font: '600 44px Inter', color: 'rgba(255, 255, 255, 0.9)', alpha: sx, dy: (1 - sx) * 20, maxWidth: W - 120 });
}

const framedHook = (t) => (HOOK === 'editor' ? editorHook(t) : browserHook(t));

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
  // Long captions get smaller, not squeezed.
  ctx.font = '800 92px Outfit';
  const size = Math.min(92, Math.floor((92 * (W - 120)) / ctx.measureText(b.caption).width));
  text(b.caption, W / 2, 470, { font: `800 ${size}px Outfit`, alpha: ease(x) * leave, dy: (1 - ease(x)) * 40, shadow: 0.65 });
}

/** A beat's big title (an editor's title over the background: it's there to build on). */
function beatTitle(b, t) {
  if (!b.title) return;
  const x = ease((t - b.from - 0.15) / 0.35);
  ctx.save();
  ctx.globalAlpha = x * (1 - ease((t - (b.to - 0.2)) / 0.2));
  ctx.font = '900 128px Outfit';
  ctx.letterSpacing = '10px';
  ctx.textAlign = 'center';
  ctx.textBaseline = 'middle';
  ctx.fillStyle = '#ffffff';
  ctx.shadowColor = 'rgba(0, 0, 0, 0.45)';
  ctx.shadowBlur = 40;
  ctx.fillText(b.title, W / 2, 960 + (1 - x) * 30, W - 100);
  ctx.restore();
}

/** Ask Claude, typed into the panel's bar: the background changes when it's sent. */
function askBar(b, t) {
  if (!b.ask) return;
  const u = t - b.from;
  const a = ease(u / 0.25) * (1 - ease((t - (b.to - 0.2)) / 0.2));
  if (a <= 0) return;
  const w = 900;
  const x = (W - w) / 2;
  const y = 1120;
  ctx.save();
  ctx.globalAlpha = a;
  ctx.shadowColor = 'rgba(0, 0, 0, 0.5)';
  ctx.shadowBlur = 40;
  roundRect(x, y, w, 120, 32, 'rgba(16, 14, 26, 0.88)');
  ctx.shadowBlur = 0;
  ctx.lineWidth = 3;
  ctx.strokeStyle = GRAD(x, x + w);
  ctx.beginPath();
  ctx.roundRect(x, y, w, 120, 32);
  ctx.stroke();
  spark(x + 58, y + 60, 22, '#b69cff');
  const typed = b.ask.slice(0, Math.round(ease((u - 0.3) / 0.9) * b.ask.length));
  ctx.font = '600 44px Inter';
  ctx.textAlign = 'left';
  ctx.textBaseline = 'middle';
  ctx.fillStyle = 'rgba(255, 255, 255, 0.55)';
  ctx.fillText('Ask Claude:', x + 100, y + 62);
  const lw = ctx.measureText('Ask Claude: ').width;
  ctx.fillStyle = '#ffffff';
  ctx.fillText(typed, x + 100 + lw, y + 62);
  const sent = u > 1.3;
  roundRect(x + w - 104, y + 22, 76, 76, 22, sent ? '#ffffff' : GRAD(x + w - 104, x + w - 28));
  ctx.fillStyle = sent ? '#8b6cff' : '#ffffff';
  ctx.beginPath();
  ctx.moveTo(x + w - 84, y + 60);
  ctx.lineTo(x + w - 46, y + 44);
  ctx.lineTo(x + w - 56, y + 82);
  ctx.closePath();
  ctx.fill();
  ctx.restore();
}

/** Along the bottom of the beats: where it's from, always. */
function bar(t) {
  const x = ease((t - (reel.hookSeconds - (FRAMED ? -0.2 : 0.15))) / 0.35) * (1 - ease((t - (endFrom - 0.1)) / 0.2));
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
  if (FRAMED && t < reel.hookSeconds) {
    framedHook(t);
    return;
  }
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
    if (!FRAMED && t < reel.hookSeconds) hook(t);
    else {
      beatTitle(b, t);
      caption(b, t);
      askBar(b, t);
    }
    bar(t);
    // Out of a framed hook: the camera goes into its window, which becomes the whole screen.
    const u = t - reel.hookSeconds;
    if (FRAMED && u < ZOOM) {
      const main = ctx;
      ctx = hookCtx;
      ctx.clearRect(0, 0, W, H);
      framedHook(t);
      ctx = main;
      const k = ease(u / ZOOM);
      const sc = 1 + k * (W / focus.w - 1);
      ctx.save();
      ctx.globalAlpha = 1 - ease((u - 0.12) / (ZOOM - 0.12));
      ctx.translate(focus.x + (W / 2 - focus.x) * k, focus.y + (H / 2 - focus.y) * k);
      ctx.scale(sc, sc);
      ctx.drawImage(hookCanvas, -focus.x, -focus.y);
      ctx.restore();
    }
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
  panelImg.src = '/icons/screens/ae-panel.jpg';
  await panelImg.decode();
  if (q.get('at')) {
    for (const t of q.get('at').split(',').map(Number)) {
      draw(t);
      save(await new Promise((r) => out.toBlob(r, 'image/png')), `${name}-at-${t}s.png`);
    }
    return { seconds: TOTAL };
  }
  // The cover: the hook, fully on screen.
  draw(reel.hook.cover ?? Math.min(reel.hookSeconds - 0.35, 1.6));
  save(await new Promise((r) => out.toBlob(r, 'image/jpeg', 0.92)), `hueloop-reel-${name}-cover.jpg`);
  save(await encode(), `hueloop-reel-${name}.mp4`);
  return { seconds: TOTAL };
};
window.__ready = true;
