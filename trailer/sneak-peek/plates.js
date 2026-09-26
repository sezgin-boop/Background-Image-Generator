// Hueloop sneak peek: the background footage ("plates") for the After Effects project, rendered by
// the app's own engine at 1080×1920. Clip frame i sits at comp frame start + i (see edit.js).
//
// render-plates.mjs calls window.plates.seek(name, i) for every frame of every clip, and saves
// window.plates.edit() (the clip list and the curve's points on every frame) as clips.json, which
// the After Effects script reads.

import { FPS, W, H, CLIPS, DRAG, DRAG_FRAMES, clipByName, curvePoints, createDrawer } from './edit.js';

const params = new URLSearchParams(location.search);
const out = document.getElementById('out');
const ctx = out.getContext('2d');
let draw;

function overlay(points) {
  const p = points.map(([x, y]) => [x * W, y * H]);
  let d = `M${p[0][0]} ${p[0][1]}`;
  for (let i = 0; i < p.length - 1; i++) {
    const [p0, p1, p2, p3] = [p[i - 1] || p[i], p[i], p[i + 1], p[i + 2] || p[i + 1]];
    d += ` C${p1[0] + (p2[0] - p0[0]) / 6} ${p1[1] + (p2[1] - p0[1]) / 6} ${p2[0] - (p3[0] - p1[0]) / 6} ${p2[1] - (p3[1] - p1[1]) / 6} ${p2[0]} ${p2[1]}`;
  }
  document.getElementById('curve').setAttribute('d', d);
  document.getElementById('handles').innerHTML = p.map(([x, y]) => `<circle cx="${x}" cy="${y}" r="11"/>`).join('');
}

/** The edit for After Effects: where every clip goes, and the curve's points on every frame. */
function edit() {
  const curve = CLIPS.find((c) => c.curve);
  const frames = [];
  for (let f = curve.start; f < curve.start + curve.len; f++) {
    frames.push(curvePoints(f).map(([x, y]) => [+(x * W).toFixed(2), +(y * H).toFixed(2)]));
  }
  return {
    fps: FPS,
    width: W,
    height: H,
    clips: CLIPS.map(({ name, preset, start, len }) => ({ name, preset, start, len, file: `${name}.mp4` })),
    curve: { start: curve.start, drag: DRAG, dragFrames: DRAG_FRAMES, frames },
  };
}

const ready = (async () => {
  draw = createDrawer(Number(params.get('scale')) || 1);
})();

window.plates = {
  ready,
  clips: CLIPS.map((c) => ({ name: c.name, len: c.len })),
  async seek(name, i) {
    await ready;
    const clip = clipByName(name);
    draw(ctx, clip, i);
    if (clip.curve && document.body.classList.contains('overlay')) overlay(curvePoints(clip.start + i));
  },
  edit,
};

if (params.has('overlay')) document.body.classList.add('overlay');
ready.then(() => {
  if (params.has('clip')) window.plates.seek(params.get('clip'), Number(params.get('i')) || 0);
  document.title = 'plates · ready';
});
