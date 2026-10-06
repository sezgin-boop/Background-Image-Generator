// Hueloop collection carousel (1080×1350): a post for a group of presets, drawn with the app's own
// engine.
//   slide=cover   the collection's name over a mosaic of its presets (a still)
//   slide=2, 3…   the presets as numbered bands, two or three per slide, on a background tinted a
//                 different color on every slide; every band and the background move
//   slide=cta     every preset in a ring, "Make one yours." (a still)
//
//   collection.html?c=earth&slide=3          a still (the loop at LOOP_AT)
//   …&slide=3  then window.collection.seek(f) frame f of the seamless 6 s loop
//
// render-collection.mjs renders the inner slides as MP4s (and PNG posters), and the cover and the
// last slide as PNGs.

import { Renderer } from '../../js/renderer.js';
import { renderFrame } from '../../js/frame.js';
import { SCENE_PRESETS } from '../../js/presets.js';
import { hydrate, clone } from '../../js/state.js';
import { hueShifter } from '../../js/variations.js';

export const FPS = 30;
export const LOOP_FRAMES = 180; // 6 s; each band and the background play one full loop

// Background: one preset, turned to a new OKLCH hue on each inner slide (the cover and the last
// slide use it as it is). `mosaic` is the cover's three columns: [preset, tile height] top to bottom.
const COLLECTIONS = {
  clean: {
    bg: 'aura-arctic',
    name: 'Clean',
    sub: 'Nine calm backgrounds. Every one moves.',
    shadow: 'rgba(20,40,90,0.18)',
    mosaic: [
      [['cloud-dancer', 340], ['mint-fog', 300], ['peach-mesh', 320]],
      [['aura-cotton-candy', 380], ['aura-sakura', 300], ['slide-deck', 300]],
      [['soft-pastel', 300], ['ocean-calm', 340], ['aura-arctic', 300]],
    ],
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
  earth: {
    bg: 'desert-sand',
    name: 'Earth',
    sub: 'Ten calm earth tones. Every one moves.',
    shadow: 'rgba(70,45,20,0.2)',
    mosaic: [
      [['stone', 340], ['terracotta-clay', 300], ['slate', 320]],
      [['blush-clay', 300], ['driftwood', 340], ['desert-sand', 280], ['cocoa', 300]],
      [['sage-mist', 300], ['dusty-mauve', 320], ['teal-clay', 320]],
    ],
    slides: {
      2: {
        hue: 75, shadow: 'rgba(70,50,20,0.2)', title: 'Grounded.', sub: 'Soft neutrals that let your words lead.',
        bands: [['stone', '01', 'Portfolios · Product shots'], ['blush-clay', '02', 'Beauty · Wedding invites'], ['sage-mist', '03', 'Wellness · Notes apps']],
      },
      3: {
        hue: 40, shadow: 'rgba(80,35,15,0.2)', title: 'Warm by nature.', sub: 'Clay, sand and sunset, softly moving.',
        bands: [['dusty-mauve', '04', 'Lock screens · Stories'], ['desert-sand', '05', 'Decks · Book covers'], ['terracotta-clay', '06', 'Album art · Café menus']],
      },
      4: {
        hue: 120, shadow: 'rgba(40,55,25,0.2)', title: 'Deep and quiet.', sub: 'Moody tones for late-night work.',
        bands: [['driftwood', '07', 'Desktop · Music'], ['slate', '08', 'Websites · Finance decks']],
      },
      5: {
        hue: 175, shadow: 'rgba(25,50,45,0.2)', title: 'Rich, never loud.', sub: 'Earthy color with a little grain.',
        bands: [['teal-clay', '09', 'Podcasts · Thumbnails'], ['cocoa', '10', 'Coffee brands · Moody posts']],
      },
    },
  },
  ambience: {
    bg: 'midnight-ambience',
    theme: 'dark', // light text on a dark background
    name: 'Ambience',
    sub: 'Twelve muted blurs. Every one moves.',
    shadow: 'rgba(0,0,0,0.5)',
    mosaic: [
      [['muted-tide', 320], ['honey-dusk', 300], ['midnight-ambience', 300], ['pearl-ambience', 300]],
      [['quiet-mood', 340], ['mocha-ambience', 280], ['lilac-dusk', 320], ['ember-mood', 300]],
      [['sage-ambience', 300], ['rose-smoke', 320], ['blue-hour-haze', 300], ['lagoon-ambience', 300]],
    ],
    slides: {
      2: {
        hue: 200, shadow: 'rgba(0,0,0,0.45)', title: 'Quiet by design.', sub: 'Soft color that sinks into the dark.',
        bands: [['muted-tide', '01', 'Podcasts · Album art'], ['quiet-mood', '02', 'Lock screens · Stories'], ['sage-ambience', '03', 'Wellness · Meditation']],
      },
      3: {
        hue: 55, shadow: 'rgba(0,0,0,0.45)', title: 'Warm after dark.', sub: 'Honey, mocha and rose, melting slowly.',
        bands: [['honey-dusk', '04', 'Cafés · Event posters'], ['mocha-ambience', '05', 'Coffee brands · Moody decks'], ['rose-smoke', '06', 'Beauty · Music covers']],
      },
      4: {
        hue: 280, shadow: 'rgba(0,0,0,0.45)', title: 'Night shift.', sub: 'Deep blues and violets for late hours.',
        bands: [['midnight-ambience', '07', 'Desktop · Night mode'], ['lilac-dusk', '08', 'Stories · Playlists'], ['blue-hour-haze', '09', 'Streams · Video calls']],
      },
      5: {
        hue: 25, shadow: 'rgba(0,0,0,0.45)', title: 'Glow, then fade.', sub: 'Light that drifts like a long exposure.',
        bands: [['pearl-ambience', '10', 'Portfolios · Product shots'], ['ember-mood', '11', 'Album art · Gaming'], ['lagoon-ambience', '12', 'Travel · Podcasts']],
      },
    },
  },
};

const q = new URLSearchParams(location.search);
const C = COLLECTIONS[q.get('c') || 'clean'];
const KIND = ['cover', 'cta'].includes(q.get('slide')) ? q.get('slide') : 'inner';
const SLIDE = C.slides[q.get('slide') || 2];
const LOOP_AT = Number(q.get('t') || 0.3);
// Render scale per layer: soft gradients upscale cleanly, so video frames can render smaller.
const SS = Number(q.get('ss') || 1);
const $ = (s) => document.querySelector(s);
const presetOf = (id) => SCENE_PRESETS.find((p) => p.id === id);
const fresh = (id) => hydrate(clone(presetOf(id).state));
// Every preset in the collection, in order (from the inner slides' numbered bands).
const ALL = Object.values(C.slides).flatMap((s) => s.bands.map(([id]) => id));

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
/** How light the left part of a canvas is (0..1), where a band's number and name sit. */
function lightness(canvas) {
  const d = canvas.getContext('2d').getImageData(0, 0, Math.round(canvas.width * 0.6), canvas.height).data;
  let sum = 0;
  for (let i = 0; i < d.length; i += 16) sum += (0.2126 * d[i] + 0.7152 * d[i + 1] + 0.0722 * d[i + 2]) / 255;
  return sum / (d.length / 16);
}

// The page
const stage = $('#stage');
stage.classList.add(KIND);
if (C.theme === 'dark') stage.classList.add('dark');
stage.style.setProperty('--shadow', KIND === 'inner' ? SLIDE.shadow : C.shadow);
const bgState = fresh(C.bg);
if (KIND === 'inner') {
  const hs = hueShifter(presetOf(C.bg).state);
  hs.apply(bgState, SLIDE.hue - hs.hue);
}
const layers = [{ ctx: $('#bg').getContext('2d'), state: bgState, k: 0.5 * SS }];
const bands = [];

if (KIND === 'inner') {
  $('#title').textContent = SLIDE.title;
  $('#sub').textContent = SLIDE.sub;
  for (const [id, num, use] of SLIDE.bands) {
    const band = document.createElement('div');
    band.className = 'band';
    // Each band shows the middle of the preset's 4:5 frame, like the stills on the other slides.
    band.innerHTML = `<canvas width="1000" height="1250"></canvas><div class="row"><span class="num">${num}</span>
      <div class="txt"><b>${presetOf(id).name}</b><span>${use}</span></div>
      <span class="go"><svg width="26" height="26" viewBox="0 0 24 24" fill="none" stroke="#1D1D1F" stroke-width="2.4" stroke-linecap="round" stroke-linejoin="round" aria-hidden="true"><path d="M9 5l7 7-7 7"/></svg></span></div>`;
    $('#bands').appendChild(band);
    const ctx = band.querySelector('canvas').getContext('2d', { willReadFrequently: true });
    layers.push({ ctx, state: fresh(id), k: 0.7 * SS });
    bands.push({ band, canvas: ctx.canvas });
  }
} else if (KIND === 'cover') {
  $('#cover-title').textContent = `${C.name}.`;
  $('#cover-sub').textContent = C.sub;
  const cols = [...document.querySelectorAll('.mosaic .col')];
  C.mosaic.forEach((col, i) => {
    for (const [id, h] of col) {
      const c = document.createElement('canvas');
      c.width = 642;
      c.height = h * 2;
      c.style.height = `${h}px`;
      c.setAttribute('aria-label', presetOf(id).name);
      cols[i].appendChild(c);
      layers.push({ ctx: c.getContext('2d'), state: fresh(id), k: 0.6 * SS });
    }
  });
} else {
  $('#cta-label').textContent = `${C.name} · ${ALL.length} presets`;
  // the presets in a ring around the line, echoing the site's Ring of Fire finale
  const [cx, cy, r, d] = [540, 670, 340, ALL.length > 10 ? 136 : 150];
  ALL.forEach((id, i) => {
    const a = -Math.PI / 2 + (i * 2 * Math.PI) / ALL.length;
    const c = document.createElement('canvas');
    c.width = c.height = d * 2;
    c.style.width = c.style.height = `${d}px`;
    c.style.left = `${Math.round(cx + r * Math.cos(a) - d / 2)}px`;
    c.style.top = `${Math.round(cy + r * Math.sin(a) - d / 2)}px`;
    c.setAttribute('aria-label', presetOf(id).name);
    $('#ring').appendChild(c);
    layers.push({ ctx: c.getContext('2d'), state: fresh(id), k: 0.6 * SS });
  });
}

function frame(f) {
  const lt = (LOOP_AT + f / LOOP_FRAMES) % 1;
  for (const l of layers) paint(l.ctx, l.state, lt, l.k);
}

const ready = document.fonts.ready.then(() => {
  frame(0);
  // light text on a dark preset (decided once, so it doesn't flicker while the band moves)
  for (const b of bands) b.band.classList.toggle('dark', lightness(b.canvas) < 0.5);
  document.title = 'ready';
});
window.collection = { ready, frames: LOOP_FRAMES, async seek(f) { await ready; frame(f); } };
