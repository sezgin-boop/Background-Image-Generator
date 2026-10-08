// The Hueloop logo as true vector SVGs (the letters as outlines, so they need no font): the
// wordmark "hueloop" in Outfit Black whose second "o" is the color wheel with a sparkle, and the
// app's mark (the wheel on its own) and icon. Same geometry and colors as the site's wordmark
// (css: .wm-o) and icons/icon-512.png.

import fs from 'node:fs';
import path from 'node:path';
import { fileURLToPath } from 'node:url';
import { createRequire } from 'node:module';

const here = path.dirname(fileURLToPath(import.meta.url));
const require = createRequire(import.meta.url);
const opentype = require('opentype.js');

export const INK = '#1D1D1F';
export const PAPER = '#F5F3EF';
// The wheel: a conic gradient starting at 200° (0° = up, clockwise), like the CSS.
const WHEEL = [['#ff3d77', 0], ['#ffb300', 0.2], ['#2ee6a6', 0.4], ['#3d7dff', 0.6], ['#a45cff', 0.8], ['#ff3d77', 1]];
const FROM = 200;
// The sparkle (a four-point star) in a -10..10 box, as on the site.
const SPARKLE = 'M0-10C1-2 2-1 10 0 2 1 1 2 0 10-1 2-2 1-10 0-2-1-1-2 0-10Z';

const hex = (h) => [1, 3, 5].map((i) => parseInt(h.slice(i, i + 2), 16));
function wheelColor(f) {
  let i = 0;
  while (i < WHEEL.length - 2 && f > WHEEL[i + 1][1]) i++;
  const [a, p0] = WHEEL[i];
  const [b, p1] = WHEEL[i + 1];
  const k = (f - p0) / (p1 - p0);
  const c = hex(a).map((v, j) => Math.round(v + (hex(b)[j] - v) * k));
  return `rgb(${c.join(',')})`;
}
/** The conic gradient as thin wedges around (cx, cy), out to radius r. */
function wedges(cx, cy, r) {
  let out = '';
  for (let a = 0; a < 360; a += 1) {
    const rad = (d) => ((d - 90) * Math.PI) / 180; // CSS angles: 0° = up
    const a0 = rad(a - 0.6);
    const a1 = rad(a + 1.6);
    const p = (t) => `${(cx + r * Math.cos(t)).toFixed(2)},${(cy + r * Math.sin(t)).toFixed(2)}`;
    const f = (((a - FROM) % 360) + 360) % 360 / 360;
    out += `<path d="M${cx.toFixed(2)},${cy.toFixed(2)}L${p(a0)}L${p(a1)}Z" fill="${wheelColor(f)}"/>`;
  }
  return out;
}

const ttf = fs.readFileSync(path.join(here, '..', 'reel', 'fonts', 'Outfit-Black.ttf'));
const font = opentype.parse(ttf.buffer.slice(ttf.byteOffset, ttf.byteOffset + ttf.byteLength));

/** The wordmark at font size `size`, in `ink`. Returns { svg, w, h }. */
export function wordmark(ink = INK, size = 200) {
  const text = 'hueloop';
  const scale = size / font.unitsPerEm;
  const track = -0.04 * size;
  const glyphs = [...text].map((ch) => font.charToGlyph(ch)); // plain letters (no OpenType features)
  let x = 0;
  const parts = [];
  glyphs.forEach((g, i) => {
    const p = g.getPath(x, 0, size);
    parts.push({ d: p.toPathData(2), box: p.getBoundingBox(), wheel: i === 5 });
    x += g.advanceWidth * scale + track;
    if (i < glyphs.length - 1) x += font.getKerningValue(g, glyphs[i + 1]) * scale;
  });
  const minX = Math.min(...parts.map((p) => p.box.x1));
  const maxX = Math.max(...parts.map((p) => p.box.x2));
  const minY = Math.min(...parts.map((p) => p.box.y1));
  const maxY = Math.max(...parts.map((p) => p.box.y2));
  const pad = size * 0.02;
  const vb = [minX - pad, minY - pad, maxX - minX + 2 * pad, maxY - minY + 2 * pad];
  let body = '';
  for (const p of parts) {
    if (!p.wheel) {
      body += `<path d="${p.d}" fill="${ink}"/>`;
      continue;
    }
    const cx = (p.box.x1 + p.box.x2) / 2;
    const cy = (p.box.y1 + p.box.y2) / 2;
    const r = Math.max(p.box.x2 - p.box.x1, p.box.y2 - p.box.y1);
    const s = (0.17 * size) / 20;
    body += `<clipPath id="o"><path d="${p.d}"/></clipPath><g clip-path="url(#o)">${wedges(cx, cy, r)}</g>`;
    body += `<path d="${SPARKLE}" fill="${ink}" transform="translate(${cx.toFixed(2)} ${cy.toFixed(2)}) scale(${s.toFixed(4)})"/>`;
  }
  const svg = `<svg xmlns="http://www.w3.org/2000/svg" viewBox="${vb.map((v) => v.toFixed(2)).join(' ')}" width="${vb[2].toFixed(0)}" height="${vb[3].toFixed(0)}">${body}</svg>`;
  return { svg, w: vb[2], h: vb[3] };
}

/** The mark: the color wheel with the sparkle in its hole (transparent, or on the icon's dark tile). */
export function mark({ tile = false } = {}) {
  // proportions measured from icons/icon-512.png: ring 310 px across, hole 140, sparkle 88, on 512
  const S = 512;
  const c = S / 2;
  const R = 155;
  const rHole = 70;
  const ring = `<clipPath id="ring"><path clip-rule="evenodd" d="M${c - R},${c}a${R},${R} 0 1,0 ${2 * R},0a${R},${R} 0 1,0 ${-2 * R},0ZM${c - rHole},${c}a${rHole},${rHole} 0 1,0 ${2 * rHole},0a${rHole},${rHole} 0 1,0 ${-2 * rHole},0Z"/></clipPath>`;
  const bg = tile ? `<rect width="${S}" height="${S}" rx="112" fill="#111111"/>` : '';
  const hole = tile ? '' : `<circle cx="${c}" cy="${c}" r="${rHole}" fill="#111111"/>`;
  const vb = tile ? `0 0 ${S} ${S}` : `${c - R - 4} ${c - R - 4} ${2 * R + 8} ${2 * R + 8}`;
  const size = tile ? S : 2 * R + 8;
  return `<svg xmlns="http://www.w3.org/2000/svg" viewBox="${vb}" width="${size}" height="${size}">${bg}${ring}<g clip-path="url(#ring)">${wedges(c, c, R + 2)}</g>${hole}<path d="${SPARKLE}" fill="${PAPER}" transform="translate(${c} ${c}) scale(4.4)"/></svg>`;
}
