// Hueloop collection carousel: the inner slides of a collection post (1080×1350), three presets per
// slide as numbered bands on a background tinted a different color on every slide. Drawn with the
// app's own engine, so every band and the background move.
//
//   collection.html?c=clean&slide=2          a still (the loop at LOOP_AT)
//   …&slide=2  then window.collection.seek(f) frame f of the seamless 6 s loop
//
// render-collection.mjs renders each slide as an MP4 (and a PNG poster).

import { Renderer } from '../../js/renderer.js';
import { renderFrame } from '../../js/frame.js';
import { SCENE_PRESETS } from '../../js/presets.js';
import { hydrate, clone } from '../../js/state.js';
import { hueShifter } from '../../js/variations.js';

export const FPS = 30;
export const LOOP_FRAMES = 180; // 6 s; each band and the background play one full loop

// Background: one preset, turned to a new OKLCH hue on each slide.
const COLLECTIONS = {
  clean: {
    bg: 'aura-arctic',
    slides: {
      2: {
        hue: 300, shadow: 'rgba(20,20,60,0.2)', title: 'Calm by default.', sub: 'So your words stay in front.',
        bands: [['cloud-dancer', '01', 'Video calls · Slides'], ['soft-pastel', '02', 'Lock screens · Stories'], ['mint-fog', '03', 'Desktop · Notes apps']],
      },
      3: {
        hue: 195, shadow: 'rgba(10,50,50,0.2)', title: 'Soft, never flat.', sub: 'Color that breathes behind you.',
        bands: [['aura-cotton-candy', '04', 'Stories · Album art'], ['aura-arctic', '05', 'Website heroes · Decks'], ['aura-sakura', '06', 'Lock screens · Spring promos']],
      },
      4: {
        hue: 40, shadow: 'rgba(70,30,10,0.2)', title: 'Easy on the eyes.', sub: 'Made for long hours on screen.',
        bands: [['ocean-calm', '07', 'Podcasts · Meditation'], ['peach-mesh', '08', 'Thumbnails · Product shots'], ['slide-deck', '09', 'Keynote · PowerPoint']],
      },
    },
  },
};

const q = new URLSearchParams(location.search);
const C = COLLECTIONS[q.get('c') || 'clean'];
const SLIDE = C.slides[q.get('slide') || 2];
const LOOP_AT = Number(q.get('t') || 0.3);
// Render scale per layer: soft gradients upscale cleanly, so video frames can render smaller.
const SS = Number(q.get('ss') || 1);
const $ = (s) => document.querySelector(s);
const presetOf = (id) => SCENE_PRESETS.find((p) => p.id === id);
const fresh = (id) => hydrate(clone(presetOf(id).state));

const R = new Renderer(document.createElement('canvas'), { preserveDrawingBuffer: true });

/** Render a state at loop time lt onto a 2D canvas. */
function paint(ctx, state, lt, k) {
  const w = Math.round(ctx.canvas.width * k);
  const h = Math.round(ctx.canvas.height * k);
  state.canvas.width = w;
  state.canvas.height = h;
  renderFrame(R, state, lt, { width: w, height: h });
  ctx.imageSmoothingQuality = 'high';
  ctx.drawImage(R.canvas, 0, 0, w, h, 0, 0, ctx.canvas.width, ctx.canvas.height);
}

// The page
$('#title').textContent = SLIDE.title;
$('#sub').textContent = SLIDE.sub;
$('#stage').style.setProperty('--shadow', SLIDE.shadow);
const base = presetOf(C.bg).state;
const bgState = fresh(C.bg);
const hs = hueShifter(base);
hs.apply(bgState, SLIDE.hue - hs.hue);
const layers = [{ ctx: $('#bg').getContext('2d'), state: bgState, k: 0.5 * SS }];
for (const [id, num, use] of SLIDE.bands) {
  const band = document.createElement('div');
  band.className = 'band';
  // Each band shows the middle of the preset's 4:5 frame, like the stills on the other slides.
  band.innerHTML = `<canvas width="1000" height="1250"></canvas><div class="row"><span class="num">${num}</span>
    <div class="txt"><b>${presetOf(id).name}</b><span>${use}</span></div>
    <span class="go"><svg width="26" height="26" viewBox="0 0 24 24" fill="none" stroke="#1D1D1F" stroke-width="2.4" stroke-linecap="round" stroke-linejoin="round" aria-hidden="true"><path d="M9 5l7 7-7 7"/></svg></span></div>`;
  $('#bands').appendChild(band);
  layers.push({ ctx: band.querySelector('canvas').getContext('2d'), state: fresh(id), k: 0.7 * SS });
}

function frame(f) {
  const lt = (LOOP_AT + f / LOOP_FRAMES) % 1;
  for (const l of layers) paint(l.ctx, l.state, lt, l.k);
}

const ready = document.fonts.ready.then(() => {
  frame(0);
  document.title = 'ready';
});
window.collection = { ready, frames: LOOP_FRAMES, async seek(f) { await ready; frame(f); } };
