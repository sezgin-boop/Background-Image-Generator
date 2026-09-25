// RGBA → I420 (BT.709, video range) with a fixed dither, for video export. Browsers convert a
// canvas to video by rounding every pixel to the nearest video level, which turns soft, dark
// gradients into visible bands. Adding a little noise before rounding (dithering) keeps the
// in-between shades, the same way the preview shows them.

const TILE = 64;
let tile = null;

/** A 64×64 tile of triangular noise in (-1, 1): the right amount to hide one rounding step. */
function ditherTile() {
  if (tile) return tile;
  tile = new Float32Array(TILE * TILE);
  let s = 0x9e3779b9;
  const rnd = () => {
    s ^= s << 13;
    s ^= s >>> 17;
    s ^= s << 5;
    return (s >>> 0) / 4294967296;
  };
  for (let i = 0; i < tile.length; i++) tile[i] = rnd() - rnd();
  return tile;
}

// BT.709 with 8-bit inputs: Y in 16..235, Cb and Cr in 16..240.
const KY = 219 / 255;
const KC = 224 / 255;
const YR = 0.2126 * KY, YG = 0.7152 * KY, YB = 0.0722 * KY;
const UR = -0.114572 * KC, UG = -0.385428 * KC, UB = 0.5 * KC;
const VR = 0.5 * KC, VG = -0.454153 * KC, VB = -0.045847 * KC;

export const I420_COLOR_SPACE = { primaries: 'bt709', transfer: 'bt709', matrix: 'bt709', fullRange: false };

/**
 * Convert RGBA pixels (even width and height) to an I420 buffer. `flipY` reads the rows bottom-up
 * (WebGL's readPixels order). Reuses `out` when it has the right size.
 */
export function rgbaToI420(src, width, height, { flipY = false, out = null } = {}) {
  const cw = width >> 1;
  const ch = height >> 1;
  const ySize = width * height;
  const cSize = cw * ch;
  const buf = out && out.length === ySize + 2 * cSize ? out : new Uint8ClampedArray(ySize + 2 * cSize);
  const Y = buf.subarray(0, ySize);
  const U = buf.subarray(ySize, ySize + cSize);
  const V = buf.subarray(ySize + cSize);
  const d = ditherTile();
  const row = width * 4;
  for (let y = 0; y < height; y++) {
    const s = (flipY ? height - 1 - y : y) * row;
    const o = y * width;
    const t = (y & (TILE - 1)) * TILE;
    for (let x = 0, i = s; x < width; x++, i += 4) {
      // Uint8ClampedArray rounds to the nearest level and clamps.
      Y[o + x] = 16 + YR * src[i] + YG * src[i + 1] + YB * src[i + 2] + d[t + (x & (TILE - 1))];
    }
  }
  for (let y = 0; y < ch; y++) {
    const s0 = (flipY ? height - 1 - 2 * y : 2 * y) * row;
    const s1 = (flipY ? height - 2 - 2 * y : 2 * y + 1) * row;
    const o = y * cw;
    const tu = ((y + 17) & (TILE - 1)) * TILE;
    const tv = ((y + 41) & (TILE - 1)) * TILE;
    for (let x = 0; x < cw; x++) {
      const a = s0 + x * 8;
      const b = s1 + x * 8;
      const r = (src[a] + src[a + 4] + src[b] + src[b + 4]) * 0.25;
      const g = (src[a + 1] + src[a + 5] + src[b + 1] + src[b + 5]) * 0.25;
      const bl = (src[a + 2] + src[a + 6] + src[b + 2] + src[b + 6]) * 0.25;
      U[o + x] = 128 + UR * r + UG * g + UB * bl + d[tu + ((x + 29) & (TILE - 1))];
      V[o + x] = 128 + VR * r + VG * g + VB * bl + d[tv + ((x + 7) & (TILE - 1))];
    }
  }
  return buf;
}
