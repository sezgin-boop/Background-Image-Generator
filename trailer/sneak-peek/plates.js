// Hueloop sneak peek: the background footage ("plates") for the After Effects project, rendered by
// the app's own engine at 1080×1920. Each clip is a real preset; clip frame i sits at comp frame
// start + i, and its motion is timed from the comp's clock, so the cuts in After Effects line up.
//
// render-plates.mjs calls window.plates.seek(name, i) for every frame of every clip, and saves
// window.plates.edit() (the clip list and the curve's points on every frame) as clips.json, which
// the After Effects script reads.

import { Renderer } from '../../js/renderer.js';
import { renderFrame } from '../../js/frame.js';
import { SCENE_PRESETS } from '../../js/presets.js';
import { hydrate, clone } from '../../js/state.js';

export const FPS = 30;
export const W = 1080;
export const H = 1920;
const params = new URLSearchParams(location.search);
const SCALE = Number(params.get('scale')) || 1;

const byId = new Map(SCENE_PRESETS.map((p) => [p.id, p]));
function presetState(id) {
  const s = hydrate(clone(byId.get(id).state));
  s.preset = id;
  return s;
}

// ---- The curve drag: Comet Light's light line, one point dragged by the cursor (comp frames).

const DRAG = 3;
const ROUTE = [
  [126, null], // the point's own place (filled in below)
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

// ---- The clips. start/len in comp frames; speed 1 = the preset's own pace.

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

const out = document.getElementById('out');
const ctx = out.getContext('2d');
let R;
const states = new Map();

function state(clip) {
  if (!states.has(clip.name)) {
    const s = presetState(clip.preset);
    if (clip.curve) clip.home = s.elements[0].points[DRAG].slice();
    states.set(clip.name, s);
  }
  return states.get(clip.name);
}

function draw(clip, i) {
  const s = state(clip);
  const frame = clip.start + i;
  const x = ((frame / FPS) * clip.speed) / (s.anim.duration || 12) + clip.offset;
  if (clip.curve) s.elements[0].points[DRAG] = dragAt(frame, clip.home);
  const w = Math.round(W * SCALE);
  const h = Math.round(H * SCALE);
  s.canvas.width = w;
  s.canvas.height = h;
  renderFrame(R, s, x - Math.floor(x), { width: w, height: h });
  ctx.drawImage(R.canvas, 0, 0, w, h, 0, 0, W, H);
  if (clip.curve && document.body.classList.contains('overlay')) overlay(s.elements[0].points);
}

function overlay(points) {
  const p = points.map(([x, y]) => [x * W, y * H]);
  let d = `M${p[0][0]} ${p[0][1]}`;
  for (let i = 0; i < p.length - 1; i++) {
    const [p0, p1, p2, p3] = [p[i - 1] || p[i], p[i], p[i + 1], p[i + 2] || p[i + 1]];
    d += ` C${p1[0] + (p2[0] - p0[0]) / 6} ${p1[1] + (p2[1] - p0[1]) / 6} ${p2[0] - (p3[0] - p1[0]) / 6} ${p2[1] - (p3[1] - p1[1]) / 6} ${p2[0]} ${p2[1]}`;
  }
  document.getElementById('curve').setAttribute('d', d);
  const g = document.getElementById('handles');
  g.innerHTML = p.map(([x, y]) => `<circle cx="${x}" cy="${y}" r="11"/>`).join('');
}

/** The edit for After Effects: where every clip goes, and the curve's points on every frame. */
function edit() {
  const curve = CLIPS.find((c) => c.curve);
  const s = presetState(curve.preset);
  const home = s.elements[0].points[DRAG].slice();
  const frames = [];
  for (let f = curve.start; f < curve.start + curve.len; f++) {
    const pts = s.elements[0].points.map((p) => p.slice());
    pts[DRAG] = dragAt(f, home);
    frames.push(pts.map(([x, y]) => [+(x * W).toFixed(2), +(y * H).toFixed(2)]));
  }
  return {
    fps: FPS,
    width: W,
    height: H,
    clips: CLIPS.map(({ name, preset, start, len }) => ({ name, preset, start, len, file: `${name}.mp4` })),
    curve: { start: curve.start, drag: DRAG, dragFrames: [ROUTE[0][0], ROUTE.at(-1)[0]], frames },
  };
}

const ready = (async () => {
  R = new Renderer(document.createElement('canvas'), { preserveDrawingBuffer: true });
})();

window.plates = {
  ready,
  clips: CLIPS.map((c) => ({ name: c.name, len: c.len })),
  async seek(name, i) {
    await ready;
    draw(CLIPS.find((c) => c.name === name), i);
  },
  edit,
};

if (params.has('overlay')) document.body.classList.add('overlay');
ready.then(() => {
  if (params.has('clip')) window.plates.seek(params.get('clip'), Number(params.get('i')) || 0);
  document.title = 'plates · ready';
});
