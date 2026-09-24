// Minimal animated-GIF encoder: median-cut palette shared by all frames, ordered dithering
// (stable from frame to frame, so loops don't shimmer) and GIF-flavoured LZW.

const BAYER4 = [0, 8, 2, 10, 12, 4, 14, 6, 3, 11, 1, 9, 15, 7, 13, 5].map((v) => (v + 0.5) / 16 - 0.5);

/** Build a 256-color palette from RGBA sample frames with median cut on a 5-bit histogram. */
export function buildPalette(frames, maxColors = 256) {
  const count = new Uint32Array(32768);
  const sumR = new Float64Array(32768);
  const sumG = new Float64Array(32768);
  const sumB = new Float64Array(32768);
  for (const data of frames) {
    const step = Math.max(1, Math.floor(data.length / 4 / 60000)) * 4;
    for (let i = 0; i < data.length; i += step) {
      const r = data[i];
      const g = data[i + 1];
      const b = data[i + 2];
      const k = ((r >> 3) << 10) | ((g >> 3) << 5) | (b >> 3);
      count[k]++;
      sumR[k] += r;
      sumG[k] += g;
      sumB[k] += b;
    }
  }
  const bins = [];
  for (let k = 0; k < 32768; k++) if (count[k]) bins.push(k);

  const makeBox = (list) => {
    let rMin = 31, rMax = 0, gMin = 31, gMax = 0, bMin = 31, bMax = 0, n = 0;
    for (const k of list) {
      const r = k >> 10, g = (k >> 5) & 31, b = k & 31;
      if (r < rMin) rMin = r; if (r > rMax) rMax = r;
      if (g < gMin) gMin = g; if (g > gMax) gMax = g;
      if (b < bMin) bMin = b; if (b > bMax) bMax = b;
      n += count[k];
    }
    const ranges = [rMax - rMin, gMax - gMin, bMax - bMin];
    const axis = ranges.indexOf(Math.max(...ranges));
    return { list, n, axis, range: ranges[axis] };
  };

  const boxes = [makeBox(bins)];
  while (boxes.length < maxColors) {
    let best = -1;
    let score = 0;
    boxes.forEach((b, i) => {
      const sc = b.range > 0 && b.list.length > 1 ? b.n * b.range : 0;
      if (sc > score) {
        score = sc;
        best = i;
      }
    });
    if (best < 0) break;
    const box = boxes[best];
    const shift = box.axis === 0 ? 10 : box.axis === 1 ? 5 : 0;
    box.list.sort((a, b) => ((a >> shift) & 31) - ((b >> shift) & 31));
    let acc = 0;
    let cut = 1;
    for (let i = 0; i < box.list.length; i++) {
      acc += count[box.list[i]];
      if (acc >= box.n / 2) {
        cut = Math.min(Math.max(1, i + 1), box.list.length - 1);
        break;
      }
    }
    boxes.splice(best, 1, makeBox(box.list.slice(0, cut)), makeBox(box.list.slice(cut)));
  }

  const palette = new Uint8Array(256 * 3);
  boxes.forEach((b, i) => {
    let r = 0, g = 0, bl = 0, n = 0;
    for (const k of b.list) {
      r += sumR[k];
      g += sumG[k];
      bl += sumB[k];
      n += count[k];
    }
    palette[i * 3] = Math.round(r / n);
    palette[i * 3 + 1] = Math.round(g / n);
    palette[i * 3 + 2] = Math.round(bl / n);
  });
  return { palette, size: boxes.length };
}

/** Nearest palette index for every 5-bit color. */
function buildLookup({ palette, size }) {
  const lut = new Uint8Array(32768);
  for (let k = 0; k < 32768; k++) {
    const r = ((k >> 10) << 3) + 4;
    const g = (((k >> 5) & 31) << 3) + 4;
    const b = ((k & 31) << 3) + 4;
    let best = 0;
    let bd = Infinity;
    for (let i = 0; i < size; i++) {
      const dr = r - palette[i * 3];
      const dg = g - palette[i * 3 + 1];
      const db = b - palette[i * 3 + 2];
      const d = dr * dr * 2 + dg * dg * 4 + db * db * 3;
      if (d < bd) {
        bd = d;
        best = i;
      }
    }
    lut[k] = best;
  }
  return lut;
}

function lzw(indices, minCode = 8) {
  const out = [];
  const clear = 1 << minCode;
  const eoi = clear + 1;
  let nBits = minCode + 1;
  let maxcode = (1 << nBits) - 1;
  let freeEnt = clear + 2;
  let clearFlg = false;
  let acc = 0;
  let accBits = 0;
  const dict = new Map();
  const output = (code) => {
    acc |= code << accBits;
    accBits += nBits;
    while (accBits >= 8) {
      out.push(acc & 255);
      acc >>>= 8;
      accBits -= 8;
    }
    if (freeEnt > maxcode || clearFlg) {
      if (clearFlg) {
        nBits = minCode + 1;
        maxcode = (1 << nBits) - 1;
        clearFlg = false;
      } else {
        nBits++;
        maxcode = nBits === 12 ? 4096 : (1 << nBits) - 1;
      }
    }
    if (code === eoi) {
      while (accBits > 0) {
        out.push(acc & 255);
        acc >>>= 8;
        accBits -= 8;
      }
    }
  };
  output(clear);
  let ent = indices[0];
  for (let i = 1; i < indices.length; i++) {
    const c = indices[i];
    const key = (ent << 8) | c;
    const v = dict.get(key);
    if (v !== undefined) {
      ent = v;
      continue;
    }
    output(ent);
    ent = c;
    if (freeEnt < 4096) dict.set(key, freeEnt++);
    else {
      dict.clear();
      freeEnt = clear + 2;
      clearFlg = true;
      output(clear);
    }
  }
  output(ent);
  output(eoi);
  return out;
}

export class GifWriter {
  constructor(width, height, paletteInfo, { delayCs = 4 } = {}) {
    this.width = width;
    this.height = height;
    this.pal = paletteInfo;
    this.lookup = buildLookup(paletteInfo);
    this.delay = delayCs;
    this.chunks = [];
    const head = [];
    const str = (s) => [...s].forEach((c) => head.push(c.charCodeAt(0)));
    const u16 = (v) => head.push(v & 255, (v >> 8) & 255);
    str('GIF89a');
    u16(width);
    u16(height);
    head.push(0xf7, 0, 0);
    for (let i = 0; i < 256 * 3; i++) head.push(paletteInfo.palette[i] || 0);
    head.push(0x21, 0xff, 0x0b);
    str('NETSCAPE2.0');
    head.push(3, 1, 0, 0, 0);
    this.chunks.push(new Uint8Array(head));
  }

  /** Add one RGBA frame (Uint8ClampedArray, width*height*4). */
  addFrame(rgba) {
    const { width: w, height: hgt, lookup } = this;
    const idx = new Uint8Array(w * hgt);
    for (let y = 0; y < hgt; y++) {
      for (let x = 0; x < w; x++) {
        const i = y * w + x;
        const d = BAYER4[((y & 3) << 2) | (x & 3)] * 9;
        const r = Math.min(255, Math.max(0, rgba[i * 4] + d)) >> 3;
        const g = Math.min(255, Math.max(0, rgba[i * 4 + 1] + d)) >> 3;
        const b = Math.min(255, Math.max(0, rgba[i * 4 + 2] + d)) >> 3;
        idx[i] = lookup[(r << 10) | (g << 5) | b];
      }
    }
    const data = lzw(idx);
    const head = [0x21, 0xf9, 4, 0x04, this.delay & 255, (this.delay >> 8) & 255, 0, 0,
      0x2c, 0, 0, 0, 0, w & 255, (w >> 8) & 255, hgt & 255, (hgt >> 8) & 255, 0, 8];
    const blocks = new Uint8Array(data.length + Math.ceil(data.length / 255) + 1);
    let o = 0;
    for (let i = 0; i < data.length; i += 255) {
      const n = Math.min(255, data.length - i);
      blocks[o++] = n;
      for (let j = 0; j < n; j++) blocks[o++] = data[i + j];
    }
    blocks[o++] = 0;
    this.chunks.push(new Uint8Array(head), blocks.subarray(0, o));
  }

  finish() {
    this.chunks.push(new Uint8Array([0x3b]));
    return new Blob(this.chunks, { type: 'image/gif' });
  }
}
