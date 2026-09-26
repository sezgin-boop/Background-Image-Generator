// The sneak peek's shots: which preset plays where (in comp frames at 30 fps), and the curve drag.
// Shared by plates.js (footage for After Effects) and story.js (the finished video), so both show
// exactly the same pictures.

import { Renderer } from '../../js/renderer.js';
import { renderFrame } from '../../js/frame.js';
import { SCENE_PRESETS } from '../../js/presets.js';
import { hydrate, clone } from '../../js/state.js';

export const FPS = 30;
export const W = 1080;
export const H = 1920;
export const FRAMES = 390;

// start/len in comp frames; speed 1 = the preset's own pace.
export const CLIPS = [
  { name: 'ignite', preset: 'aura-phantom-arc', start: 84, len: 42, speed: 1.3, offset: 0.1 },
  { name: 'curve', preset: 'comet-light', start: 105, len: 84, speed: 1, offset: 0.2, curve: true },
  { name: 'move-1', preset: 'molten-silk', start: 180, len: 18, speed: 2, offset: 0.3 },
  { name: 'move-2', preset: 'liquid-glass', start: 194, len: 18, speed: 2, offset: 0.1 },
  { name: 'move-3', preset: 'galaxy', start: 208, len: 18, speed: 2, offset: 0.4 },
  { name: 'move-4', preset: 'aurora', start: 222, len: 18, speed: 2, offset: 0.25 },
  { name: 'move-5', preset: 'soap-bubbles', start: 236, len: 18, speed: 2, offset: 0.6 },
  { name: 'soon', preset: 'light-prism', start: 245, len: 70, speed: 1, offset: 0.35 },
  { name: 'final', preset: 'aura-galactic-bloom', start: 301, len: 89, speed: 0.8, offset: 0.05 },
];
export const clipByName = (name) => CLIPS.find((c) => c.name === name);

// ---- The curve drag: Comet Light's light line, one point dragged by the cursor (comp frames).

export const DRAG = 3;
export const DRAG_FRAMES = [126, 175];
const ROUTE = [
  [126, null], // the point's own place
  [138, [0.8, 0.3]],
  [151, [0.2, 0.36]],
  [163, [0.66, 0.58]],
  [175, null],
];
const smooth = (x) => x * x * (3 - 2 * x);
function dragAt(frame, home) {
  const keys = ROUTE.map(([f, p]) => [f, p || home]);
  if (frame <= keys[0][0]) return home;
  for (let i = 1; i < keys.length; i++) {
    if (frame <= keys[i][0]) {
      const [f0, a] = keys[i - 1];
      const [f1, b] = keys[i];
      const k = smooth((frame - f0) / (f1 - f0));
      return [a[0] + (b[0] - a[0]) * k, a[1] + (b[1] - a[1]) * k];
    }
  }
  return home;
}

const byId = new Map(SCENE_PRESETS.map((p) => [p.id, p]));
function presetState(id) {
  const s = hydrate(clone(byId.get(id).state));
  s.preset = id;
  return s;
}

/** The light line's points (normalized) at a comp frame, with the dragged one moved. */
export function curvePoints(frame) {
  const points = presetState(clipByName('curve').preset).elements[0].points.map((p) => p.slice());
  points[DRAG] = dragAt(frame, points[DRAG]);
  return points;
}

/** Draws clip frames with Hueloop's engine onto a 2D context, at `scale` of full resolution. */
export function createDrawer(scale = 1) {
  const R = new Renderer(document.createElement('canvas'), { preserveDrawingBuffer: true });
  const states = new Map();
  return function draw(ctx, clip, i) {
    if (!states.has(clip.name)) states.set(clip.name, presetState(clip.preset));
    const s = states.get(clip.name);
    const frame = clip.start + i;
    const x = ((frame / FPS) * clip.speed) / (s.anim.duration || 12) + clip.offset;
    if (clip.curve) s.elements[0].points = curvePoints(frame);
    const w = Math.round(W * scale);
    const h = Math.round(H * scale);
    s.canvas.width = w;
    s.canvas.height = h;
    renderFrame(R, s, x - Math.floor(x), { width: w, height: h });
    ctx.drawImage(R.canvas, 0, 0, w, h, 0, 0, ctx.canvas.width, ctx.canvas.height);
  };
}
