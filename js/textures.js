// Textures laid over the whole design (paper, crumpled paper, scratches, dust, old film, canvas,
// plaster, a folded poster, frost): the list, what picking one sets, and small swatches of each
// drawn by the renderer.

import { hydrate } from './state.js';
import { renderThumbnailAsync } from './export.js';

/** Each texture with the settings it starts from when picked. */
export const TEXTURES = [
  { value: 'paper', label: 'Paper', amount: 0.6, marks: 'both', title: 'Fine paper: a soft tooth, fibres and faint mottling' },
  { value: 'crumpled', label: 'Crumpled', amount: 0.4, marks: 'light', title: 'Crumpled paper, creased and catching the light' },
  { value: 'scratched', label: 'Scratched', amount: 0.65, marks: 'light', title: 'Fine scratches across scuffed patches, and a few deep ones' },
  { value: 'dusty', label: 'Dusty', amount: 0.7, marks: 'both', title: 'Specks of dust, a few hairs and faint smudges' },
  { value: 'film', label: 'Old film', amount: 0.65, marks: 'light', flicker: 12, title: 'Old film: scratches running down the frame, dust and a flicker (they jump in motion)' },
  { value: 'canvas', label: 'Canvas', amount: 0.5, marks: 'light', title: 'Woven canvas, like a painting' },
  { value: 'plaster', label: 'Plaster', amount: 0.55, marks: 'both', title: 'Plaster wall: soft clouds of tone, trowel strokes and small pits' },
  { value: 'folded', label: 'Folded', amount: 0.55, marks: 'light', title: 'An old poster on pebbled paper, folded in thirds, worn white along its folds' },
  { value: 'frost', label: 'Frost', amount: 0.75, marks: 'light', title: 'Frost creeping in from the edges: ice crystals, fine needles of rime and glints' },
];

export const textureLabel = (type) => TEXTURES.find((t) => t.value === type)?.label || 'Off';

/** Pick a texture (or 'none'), starting from its own amount, marks and flicker. */
export function applyTexture(s, type) {
  const t = TEXTURES.find((x) => x.value === type);
  if (!t) {
    s.texture.type = 'none';
    return;
  }
  Object.assign(s.texture, { type: t.value, amount: t.amount, marks: t.marks, flicker: t.flicker || 0 });
}

// Swatches: each texture over a soft dark-to-light ramp, drawn at the swatch's own size with the
// texture scaled up to match (a texture is sized for a 1080-pixel-tall frame), so its grain shows
// pixel for pixel. Drawn once, in the background, and shared.
const SW = 132;
const SH = 84;
let swatches = null;

export function textureSwatches() {
  if (swatches) return swatches;
  swatches = (async () => {
    const out = {};
    for (const t of TEXTURES) {
      const s = hydrate({
        gradient: { space: 'oklab', stops: [{ pos: 0, color: '#2b2a30', x: 0.2, y: 0.2 }, { pos: 0.55, color: '#8a8078', x: 0.5, y: 0.5 }, { pos: 1, color: '#e9e2d6', x: 0.8, y: 0.8 }] },
        shape: { mode: 'linear', angle: 30 },
        distort: { warp: 0, liquid: 0 },
        effects: { grain: 0, glow: 0, vignette: 0 },
        texture: { type: t.value, amount: Math.min(1, t.amount * 1.35), marks: 'both', scale: (1080 / SH) * (t.value === 'crumpled' ? 0.45 : 0.8) },
      });
      s.canvas.width = SW;
      s.canvas.height = SH;
      out[t.value] = await renderThumbnailAsync(s, SW, SH, 0.3);
    }
    return out;
  })();
  return swatches;
}
