// The Edit posts' pictures (tools/posts/edit.html, tools/reels/edit-reel.html): our sample photos
// (samples/edit/) with a look on them, drawn by Edit's own Stylize engine, so the posts always show
// what Edit really makes. A look is a style ("halftone") or a preset ("preset:glow-crosses").
//
//   const c = await look('jellyfish', 'preset:glow-crosses', 1080, 1350)   // a canvas
//   const p = await photo('jellyfish', 1080, 1350)                         // the photo as it is
//   const b = blurred(canvas, 48, 0.4)                                     // a soft, dark copy (backgrounds)

import { Stylize } from '../../js/edit/art/stylize.js';
import { withStyle } from '../../js/edit/art/styles.js';
import { artDefaults } from '../../js/edit/art/data.js';
import { withPreset } from '../../js/edit/art/presets.js';

let sty = null;
const pics = new Map();

async function image(id) {
  if (!pics.has(id)) {
    pics.set(id, (async () => {
      const im = new Image();
      // A sample's id, or an address (a frame of a video, for the reels).
      im.src = id.startsWith('/') ? id : `/samples/edit/${id}.webp`;
      await im.decode();
      return im;
    })());
  }
  return pics.get(id);
}

/** The sample photo `id` filling w × h (cover), with `focus` ([x, y], 0..1) kept in view. */
export async function photo(id, w, h, focus = [0.5, 0.45]) {
  const im = await image(id);
  const c = document.createElement('canvas');
  c.width = w;
  c.height = h;
  const k = Math.max(w / im.naturalWidth, h / im.naturalHeight);
  const dw = im.naturalWidth * k;
  const dh = im.naturalHeight * k;
  const x = Math.min(0, Math.max(w - dw, w / 2 - dw * focus[0]));
  const y = Math.min(0, Math.max(h - dh, h / 2 - dh * focus[1]));
  c.getContext('2d').drawImage(im, x, y, dw, dh);
  return c;
}

/** The photo with a look on it, at w × h. */
export async function look(id, lookId, w, h, focus) {
  const src = await photo(id, w, h, focus);
  if (!lookId) return src;
  sty ||= new Stylize();
  const art = lookId.startsWith('preset:') ? withPreset(artDefaults(), lookId.slice(7)) : withStyle(artDefaults(), lookId);
  const out = sty.render(src, art, { width: w, height: h, time: 0, scale: 0, id: `${id}|${w}x${h}` });
  // The engine reuses its canvas: keep a copy.
  const c = document.createElement('canvas');
  c.width = w;
  c.height = h;
  const g = c.getContext('2d');
  g.fillStyle = '#050508';
  g.fillRect(0, 0, w, h);
  g.drawImage(out, 0, 0);
  return c;
}

/** A soft, darker copy of a canvas: a background that takes a picture's colors. */
export function blurred(src, radius = 48, light = 0.42) {
  const c = document.createElement('canvas');
  c.width = src.width;
  c.height = src.height;
  const g = c.getContext('2d');
  g.filter = `blur(${radius}px) brightness(${light}) saturate(1.25)`;
  const m = radius * 3;
  g.drawImage(src, -m, -m, src.width + m * 2, src.height + m * 2);
  return c;
}
