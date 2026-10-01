// Layouts where the canvas has no filters (Safari on iPhone, iPad and Mac): a photo's brightness,
// contrast, saturation, black and white and blur, a shape's softness and the blur of an entrance
// are worked out on the pixels instead of handed to ctx.filter. What is worked out is kept, so a
// redraw that changes nothing about it costs nothing.

export const HAS_FILTER = typeof CanvasRenderingContext2D !== 'undefined' && 'filter' in CanvasRenderingContext2D.prototype;

const MAX_SIDE = 1800; // pixels worked on at most (a bigger picture is drawn from this, smoothed)

function makeCanvas(w, h) {
  const c = document.createElement('canvas');
  c.width = Math.max(1, Math.round(w));
  c.height = Math.max(1, Math.round(h));
  return c;
}

// ---------------------------------------------------------------- color

/** saturate() then hue-rotate() as CSS filters do them, as one 3 × 3 matrix. */
function colorMatrix(s, hue) {
  const S = [0.213 + 0.787 * s, 0.715 - 0.715 * s, 0.072 - 0.072 * s, 0.213 - 0.213 * s, 0.715 + 0.285 * s, 0.072 - 0.072 * s, 0.213 - 0.213 * s, 0.715 - 0.715 * s, 0.072 + 0.928 * s];
  if (!hue) return S;
  const a = Math.cos((hue * Math.PI) / 180);
  const b = Math.sin((hue * Math.PI) / 180);
  const R = [
    0.213 + a * 0.787 - b * 0.213, 0.715 - a * 0.715 - b * 0.715, 0.072 - a * 0.072 + b * 0.928,
    0.213 - a * 0.213 + b * 0.143, 0.715 + a * 0.285 + b * 0.14, 0.072 - a * 0.072 - b * 0.283,
    0.213 - a * 0.213 - b * 0.787, 0.715 - a * 0.715 + b * 0.715, 0.072 + a * 0.928 + b * 0.072,
  ];
  const m = [];
  for (let r = 0; r < 3; r++) for (let c = 0; c < 3; c++) m.push(R[r * 3] * S[c] + R[r * 3 + 1] * S[3 + c] + R[r * 3 + 2] * S[6 + c]);
  return m;
}

/** brightness(), contrast(), saturate(), hue-rotate() and grayscale() as CSS filters do them. */
function colorAdjust(px, { bright = 0, contrast = 0, sat = 0, hue = 0, bw = false }) {
  const b = 1 + bright;
  const c = 1 + contrast;
  const s = bw ? 0 : Math.max(0, 1 + sat);
  const hr = bw ? 0 : hue;
  if (b === 1 && c === 1 && s === 1 && !hr) return;
  const lut = new Uint8ClampedArray(256);
  for (let v = 0; v < 256; v++) lut[v] = (Math.min(255, v * b) - 127.5) * c + 127.5;
  const sat1 = s !== 1 || !!hr;
  const m = colorMatrix(s, hr);
  for (let i = 0; i < px.length; i += 4) {
    const r = lut[px[i]];
    const g = lut[px[i + 1]];
    const bl = lut[px[i + 2]];
    if (sat1) {
      px[i] = m[0] * r + m[1] * g + m[2] * bl;
      px[i + 1] = m[3] * r + m[4] * g + m[5] * bl;
      px[i + 2] = m[6] * r + m[7] * g + m[8] * bl;
    } else {
      px[i] = r;
      px[i + 1] = g;
      px[i + 2] = bl;
    }
  }
}

// ---------------------------------------------------------------- blur

/** Radii of three box blurs that together look like a Gaussian blur of `sigma` pixels. */
function boxRadii(sigma) {
  const n = 3;
  let wl = Math.floor(Math.sqrt((12 * sigma * sigma) / n + 1));
  if (wl % 2 === 0) wl--;
  const m = Math.round((12 * sigma * sigma - n * wl * wl - 4 * n * wl - 3 * n) / (-4 * wl - 4));
  return Array.from({ length: n }, (_, i) => ((i < m ? wl : wl + 2) - 1) / 2);
}

/** One box blur along a line of values (start, every `stride`, `n` of them), edges held. */
function boxLine(src, dst, start, stride, n, r) {
  const inv = 1 / (2 * r + 1);
  let acc = 0;
  for (let i = -r; i <= r; i++) acc += src[start + Math.min(n - 1, Math.max(0, i)) * stride];
  for (let i = 0; i < n; i++) {
    dst[start + i * stride] = acc * inv;
    acc += src[start + Math.min(n - 1, i + r + 1) * stride] - src[start + Math.max(0, i - r) * stride];
  }
}

/** A Gaussian-looking blur of RGBA bytes (w × h), with alpha taken into account. */
function blurRGBA(px, w, h, sigma) {
  if (sigma < 0.3) return;
  const n = w * h * 4;
  let a = new Float32Array(n);
  let b = new Float32Array(n);
  // Colors weighted by their alpha, so see-through edges don't go dark.
  for (let i = 0; i < n; i += 4) {
    const al = px[i + 3] / 255;
    a[i] = px[i] * al;
    a[i + 1] = px[i + 1] * al;
    a[i + 2] = px[i + 2] * al;
    a[i + 3] = px[i + 3];
  }
  for (const r of boxRadii(sigma)) {
    if (r < 1) continue;
    for (let y = 0; y < h; y++) for (let c = 0; c < 4; c++) boxLine(a, b, y * w * 4 + c, 4, w, r);
    for (let x = 0; x < w; x++) for (let c = 0; c < 4; c++) boxLine(b, a, x * 4 + c, w * 4, h, r);
  }
  for (let i = 0; i < n; i += 4) {
    const al = a[i + 3];
    const k = al > 0.01 ? 255 / al : 0;
    px[i] = a[i] * k;
    px[i + 1] = a[i + 1] * k;
    px[i + 2] = a[i + 2] * k;
    px[i + 3] = al;
  }
  a = b = null;
}

// ---------------------------------------------------------------- photos

const pictures = new WeakMap(); // picture -> Map(key -> worked-out canvas), the last few
const remember = (map, key, value, most) => {
  map.delete(key);
  map.set(key, value);
  while (map.size > most) map.delete(map.keys().next().value);
  return value;
};

/** Does a photo need its pixels worked on (no canvas filters here)? */
export const needsWork = (el, extraBlur = 0) => !!(el.bright || el.contrast || el.sat || el.hue || el.bw || el.blur > 0 || extraBlur > 0);

/**
 * The picture with the photo's adjustments done, for drawing at pw × ph canvas pixels with
 * `blurPx` of blur (canvas pixels). `tag` tells video frames apart.
 */
export function adjustedPicture(img, el, pw, ph, blurPx, tag = '') {
  const iw = img.naturalWidth || img.videoWidth || img.width;
  const ih = img.naturalHeight || img.videoHeight || img.height;
  if (!iw || !ih || pw < 1 || ph < 1) return img;
  // Sizes in steps, so small zoom changes find what was already worked out.
  const step = (v) => 2 ** (Math.ceil(Math.log2(Math.max(1, v)) * 6) / 6);
  const s = Math.min(1, step(pw) / iw, MAX_SIDE / Math.max(iw, ih));
  let w = iw * s;
  let h = ih * s;
  let sigma = blurPx * (w / pw);
  // A strong blur is worked out smaller (it can't tell), and drawn back up smoothly.
  const f = sigma > 3 ? Math.min(8, sigma / 3) : 1;
  w /= f;
  h /= f;
  sigma /= f;
  const key = [Math.round(w), Math.round(h), el.bright || 0, el.contrast || 0, el.sat || 0, el.hue || 0, el.bw ? 1 : 0, Math.round(sigma * 4) / 4, tag].join('|');
  let map = pictures.get(img);
  if (!map) pictures.set(img, (map = new Map()));
  const had = map.get(key);
  if (had) return remember(map, key, had, 3);
  const c = makeCanvas(w, h);
  const x = c.getContext('2d', { willReadFrequently: true });
  x.drawImage(img, 0, 0, c.width, c.height);
  try {
    const d = x.getImageData(0, 0, c.width, c.height);
    colorAdjust(d.data, el);
    blurRGBA(d.data, c.width, c.height, sigma);
    x.putImageData(d, 0, 0);
  } catch {
    return img; // a picture the page may not read: drawn as it is
  }
  return remember(map, key, c, 3);
}

// ---------------------------------------------------------------- anything else, softened

const softened = new Map(); // key -> canvas, the last few dozen

/**
 * Draw something softened (a Gaussian-looking blur of `sigma` units) without ctx.filter: `paint`
 * draws it on a canvas in the same units, from 0, 0 to w, h (and a little past); `pad` is how far
 * past. With a `key`, the result is kept for the next draw.
 */
export function drawSoftened(ctx, w, h, sigma, paint, { key = '', pad = 0 } = {}) {
  const t = ctx.getTransform();
  const k = Math.hypot(t.a, t.b) || 1;
  const p = pad + sigma * 3;
  const sigPx = sigma * k;
  // Worked out smaller the softer it is (and never too big), then drawn back up smoothly.
  let s = k / (sigPx > 3 ? Math.min(8, sigPx / 3) : 1);
  s = Math.min(s, MAX_SIDE / Math.max(1, (w + 2 * p)), MAX_SIDE / Math.max(1, (h + 2 * p)));
  const W = Math.round((w + 2 * p) * s);
  const H = Math.round((h + 2 * p) * s);
  const id = key && `${key}|${W}x${H}|${Math.round(sigma * s * 4)}`;
  let c = id && softened.get(id);
  if (!c) {
    c = makeCanvas(W, H);
    const x = c.getContext('2d', { willReadFrequently: true });
    x.scale(s, s);
    x.translate(p, p);
    paint(x);
    try {
      const d = x.getImageData(0, 0, c.width, c.height);
      blurRGBA(d.data, c.width, c.height, sigma * s);
      x.putImageData(d, 0, 0);
    } catch {
      /* not readable: drawn sharp */
    }
    if (id) remember(softened, id, c, 40);
  } else remember(softened, id, c, 40);
  ctx.drawImage(c, -p, -p, w + 2 * p, h + 2 * p);
}
