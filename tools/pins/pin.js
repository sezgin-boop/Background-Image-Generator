// Draws one Pinterest pin picture (1000 × 1500, 2:3) for tools/make-pins.mjs: the background, large,
// at the moment its preview shows, with a small "Animated" badge, its name, what it is, and where
// to get it (the Hueloop wordmark and hueloop.app) along the bottom. window.__pin(id) resolves a
// JPEG as base64.

import { Renderer } from '/js/renderer.js';
import { renderFrame } from '/js/frame.js';
import { SCENE_PRESETS } from '/js/presets.js';
import { hydrate, clone } from '/js/state.js';
import { fontsReady } from '/js/layers.js';
import { drawWordmark } from '/tools/reels/brand.js';

const W = 1000;
const H = 1500;
const out = document.getElementById('out');
out.width = W;
out.height = H;
const ctx = out.getContext('2d');
const gl = new Renderer(document.createElement('canvas'), { preserveDrawingBuffer: true });

function fitFont(text, weight, family, size, max) {
  ctx.font = `${weight} ${size}px ${family}`;
  const w = ctx.measureText(text).width;
  return w > max ? Math.floor((size * max) / w) : size;
}

function pin(id) {
  const p = SCENE_PRESETS.find((x) => x.id === id);
  if (!p) throw new Error(`no preset ${id}`);
  const s = hydrate(clone(p.state));
  s.canvas = { ...s.canvas, preset: 'custom', width: W, height: H };
  renderFrame(gl, s, 0.12, { width: W, height: H });
  ctx.drawImage(gl.canvas, 0, 0, W, H);
  // A dark wash along the bottom for the words.
  const g = ctx.createLinearGradient(0, H * 0.6, 0, H);
  g.addColorStop(0, 'rgba(6, 6, 12, 0)');
  g.addColorStop(0.55, 'rgba(6, 6, 12, 0.62)');
  g.addColorStop(1, 'rgba(6, 6, 12, 0.86)');
  ctx.fillStyle = g;
  ctx.fillRect(0, H * 0.6, W, H * 0.4);
  // "Animated", top left: it moves on the site.
  ctx.save();
  ctx.font = '700 28px Inter';
  const bw = ctx.measureText('ANIMATED').width + 92;
  ctx.fillStyle = 'rgba(8, 8, 14, 0.6)';
  ctx.beginPath();
  ctx.roundRect(40, 40, bw, 60, 30);
  ctx.fill();
  ctx.fillStyle = '#ffffff';
  ctx.beginPath();
  ctx.moveTo(68, 56);
  ctx.lineTo(90, 70);
  ctx.lineTo(68, 84);
  ctx.closePath();
  ctx.fill();
  ctx.textBaseline = 'middle';
  ctx.letterSpacing = '2px';
  ctx.fillText('ANIMATED', 104, 71);
  ctx.restore();
  // The name and what it is.
  ctx.save();
  ctx.textAlign = 'left';
  ctx.textBaseline = 'alphabetic';
  ctx.fillStyle = '#ffffff';
  ctx.shadowColor = 'rgba(0, 0, 0, 0.5)';
  ctx.shadowBlur = 24;
  const size = fitFont(p.name, 900, 'Outfit', 88, W - 120);
  ctx.font = `900 ${size}px Outfit`;
  ctx.letterSpacing = '-1px';
  ctx.fillText(p.name, 60, 1268);
  ctx.font = '600 34px Inter';
  ctx.letterSpacing = '0px';
  ctx.fillStyle = 'rgba(255, 255, 255, 0.88)';
  ctx.fillText('Free animated background · 4K loop · wallpaper', 60, 1326, W - 120);
  ctx.restore();
  // Where to get it.
  drawWordmark(ctx, 160, 1408, 56);
  ctx.save();
  ctx.font = '700 30px Inter';
  const uw = ctx.measureText('hueloop.app').width + 56;
  ctx.fillStyle = 'rgba(245, 243, 239, 0.95)';
  ctx.beginPath();
  ctx.roundRect(W - 60 - uw, 1381, uw, 56, 28);
  ctx.fill();
  ctx.fillStyle = '#0b0b10';
  ctx.textBaseline = 'middle';
  ctx.textAlign = 'center';
  ctx.fillText('hueloop.app', W - 60 - uw / 2, 1410);
  ctx.restore();
  return out.toDataURL('image/jpeg', 0.84).split(',')[1];
}

window.__pin = async (id) => {
  await document.fonts.ready;
  // A preset's own picture (Flower blur's photos) has to be loaded before it's drawn.
  const p = SCENE_PRESETS.find((x) => x.id === id);
  if (p) await fontsReady(hydrate(clone(p.state)));
  await Promise.all(['900 40px Outfit', '700 40px Inter', '600 40px Inter'].map((f) => document.fonts.load(f)));
  return pin(id);
};
window.__ready = true;
