// Stylize: the two things worked out in JavaScript, on a small copy of the picture. Error
// diffusion (each pixel's rounding error is handed to the pixels after it, so it cannot be done
// for all pixels at once on the graphics card), and the palette taken from your own picture.

/** Where each method sends a pixel's error: [dx, dy, share], and what the shares add up to. */
const KERNELS = {
  fs: { div: 16, k: [[1, 0, 7], [-1, 1, 3], [0, 1, 5], [1, 1, 1]] },
  atkinson: { div: 8, k: [[1, 0, 1], [2, 0, 1], [-1, 1, 1], [0, 1, 1], [1, 1, 1], [0, 2, 1]] },
  jjn: { div: 48, k: [[1, 0, 7], [2, 0, 5], [-2, 1, 3], [-1, 1, 5], [0, 1, 7], [1, 1, 5], [2, 1, 3], [-2, 2, 1], [-1, 2, 3], [0, 2, 5], [1, 2, 3], [2, 2, 1]] },
  stucki: { div: 42, k: [[1, 0, 8], [2, 0, 4], [-2, 1, 2], [-1, 1, 4], [0, 1, 8], [1, 1, 4], [2, 1, 2], [-2, 2, 1], [-1, 2, 2], [0, 2, 4], [1, 2, 2], [2, 2, 1]] },
  burkes: { div: 32, k: [[1, 0, 8], [2, 0, 4], [-2, 1, 2], [-1, 1, 4], [0, 1, 8], [1, 1, 4], [2, 1, 2]] },
  sierra: { div: 32, k: [[1, 0, 5], [2, 0, 3], [-2, 1, 2], [-1, 1, 4], [0, 1, 5], [1, 1, 4], [2, 1, 2], [-1, 2, 2], [0, 2, 3], [1, 2, 2]] },
  sierralite: { div: 4, k: [[1, 0, 2], [-1, 1, 1], [0, 1, 1]] },
};

/**
 * `rgba` (w × h, top row first) dithered by error diffusion, as new RGBA bytes with the bottom
 * row first (the way the graphics card wants them). To a palette (`palette`, n colors), to ink on
 * paper (`mono`), or keeping the picture's own colors at a few levels each (`source`, `levels`).
 * Rows are walked back and forth so the pattern has no grain direction.
 */
export function diffuse(rgba, w, h, { algo = 'fs', palette = null, n = 2, spread = 1, ink = [1, 1, 1], paper = [0, 0, 0], mono = false, source = false, levels = 2 }) {
  const K = KERNELS[algo] || KERNELS.fs;
  const out = new Uint8Array(w * h * 4);
  const buf = new Float32Array(w * h * 3);
  for (let i = 0, j = 0; i < w * h; i++, j += 3) {
    buf[j] = rgba[i * 4];
    buf[j + 1] = rgba[i * 4 + 1];
    buf[j + 2] = rgba[i * 4 + 2];
  }
  const pal = [];
  if (mono) pal.push([paper[0] * 255, paper[1] * 255, paper[2] * 255], [ink[0] * 255, ink[1] * 255, ink[2] * 255]);
  else if (!source && palette) for (let i = 0; i < n; i++) pal.push([palette[i * 4], palette[i * 4 + 1], palette[i * 4 + 2]]);
  const lv = Math.max(2, Math.min(8, levels || 2));
  const k = Math.max(0, Math.min(2, spread));
  const monoLum = mono ? [0, 255] : null;
  for (let y = 0; y < h; y++) {
    const rev = (y & 1) === 1;
    for (let xi = 0; xi < w; xi++) {
      const x = rev ? w - 1 - xi : xi;
      const j = (y * w + x) * 3;
      const r = buf[j], g = buf[j + 1], b = buf[j + 2];
      let nr, ng, nb, er, eg, eb;
      if (mono) {
        // Ink on paper: by the picture's light, whatever the two colors are.
        const l = 0.2126 * r + 0.7152 * g + 0.0722 * b;
        const on = l >= 127.5 ? 1 : 0;
        const c = pal[on];
        nr = c[0]; ng = c[1]; nb = c[2];
        const e = l - monoLum[on];
        er = e; eg = e; eb = e;
      } else if (source || !pal.length) {
        const q = (v) => Math.round((Math.max(0, Math.min(255, v)) / 255) * (lv - 1)) * (255 / (lv - 1));
        nr = q(r); ng = q(g); nb = q(b);
        er = r - nr; eg = g - ng; eb = b - nb;
      } else {
        let best = 0, bd = Infinity;
        for (let i = 0; i < pal.length; i++) {
          const c = pal[i];
          const dr = r - c[0], dg = g - c[1], db = b - c[2];
          const d = dr * dr * 0.3 + dg * dg * 0.59 + db * db * 0.11;
          if (d < bd) { bd = d; best = i; }
        }
        const c = pal[best];
        nr = c[0]; ng = c[1]; nb = c[2];
        er = r - nr; eg = g - ng; eb = b - nb;
      }
      const o = ((h - 1 - y) * w + x) * 4;
      out[o] = nr; out[o + 1] = ng; out[o + 2] = nb; out[o + 3] = 255;
      er *= k; eg *= k; eb *= k;
      // (Kept within reason, so one very bright pixel cannot smear a whole row.)
      er = Math.max(-255, Math.min(255, er)); eg = Math.max(-255, Math.min(255, eg)); eb = Math.max(-255, Math.min(255, eb));
      for (let t = 0; t < K.k.length; t++) {
        const dx = rev ? -K.k[t][0] : K.k[t][0];
        const xx = x + dx;
        const yy = y + K.k[t][1];
        if (xx < 0 || xx >= w || yy >= h) continue;
        const f = K.k[t][2] / K.div;
        const q = (yy * w + xx) * 3;
        buf[q] += er * f; buf[q + 1] += eg * f; buf[q + 2] += eb * f;
      }
    }
  }
  return out;
}

/** n colors that stand for the picture `rgba` (any size), from dark to light, as '#rrggbb'. */
export function medianCut(rgba, n = 8) {
  const px = [];
  for (let i = 0; i < rgba.length; i += 4) px.push([rgba[i], rgba[i + 1], rgba[i + 2]]);
  if (!px.length) return ['#000000', '#ffffff'];
  let boxes = [px];
  const want = Math.max(2, Math.min(32, Math.round(n)));
  while (boxes.length < want) {
    // Split the box whose colors spread the widest, across that channel, at its middle pixel.
    let bi = -1, bestRange = 0, bestCh = 0;
    boxes.forEach((b, i) => {
      if (b.length < 2) return;
      for (let c = 0; c < 3; c++) {
        let lo = 255, hi = 0;
        for (const p of b) { if (p[c] < lo) lo = p[c]; if (p[c] > hi) hi = p[c]; }
        const range = (hi - lo) * (c === 1 ? 1.2 : 1);
        if (range > bestRange) { bestRange = range; bi = i; bestCh = c; }
      }
    });
    if (bi < 0 || bestRange < 2) break;
    const b = boxes[bi].sort((p, q) => p[bestCh] - q[bestCh]);
    const mid = b.length >> 1;
    boxes.splice(bi, 1, b.slice(0, mid), b.slice(mid));
  }
  const cols = boxes.map((b) => {
    let r = 0, g = 0, bl = 0;
    for (const p of b) { r += p[0]; g += p[1]; bl += p[2]; }
    return [r / b.length, g / b.length, bl / b.length];
  });
  cols.sort((p, q) => (0.2126 * p[0] + 0.7152 * p[1] + 0.0722 * p[2]) - (0.2126 * q[0] + 0.7152 * q[1] + 0.0722 * q[2]));
  return cols.map((c) => `#${c.map((v) => Math.round(v).toString(16).padStart(2, '0')).join('')}`);
}
