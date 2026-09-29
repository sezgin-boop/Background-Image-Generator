// Ready-made preset thumbnails (thumbs/<id>.webp, made by tools/make-thumbs.mjs), so the preset
// list shows at once instead of drawing every card on the GPU. A picture is used only while its
// preset is exactly as it was when the picture was made (same fingerprint); otherwise the studio
// draws that thumbnail itself.

import { THUMB_HASHES } from './thumb-hashes.js';

/** Fingerprint of a preset's design (FNV-1a of its JSON), as 8 hex digits. */
export function presetHash(p) {
  const s = JSON.stringify(p.state);
  let h = 0x811c9dc5;
  for (let i = 0; i < s.length; i++) {
    h ^= s.charCodeAt(i);
    h = Math.imul(h, 0x01000193);
  }
  return (h >>> 0).toString(16).padStart(8, '0');
}

const known = new Map();
/** URL of the preset's ready-made thumbnail, or '' when there is none for its current design. */
export function staticThumb(p) {
  if (!p) return '';
  if (!known.has(p.id)) {
    const h = THUMB_HASHES[p.id];
    known.set(p.id, h && h === presetHash(p) ? `/thumbs/${p.id}.webp?v=${h}` : '');
  }
  return known.get(p.id);
}
