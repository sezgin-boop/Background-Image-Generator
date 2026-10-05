// Layouts: how templates wear your brand kit. With the kit on, a template is built in your fonts
// (headings in one, everything else in the other; handwritten flourishes stay), your main color is
// its accent (buttons, highlights, lines), and your logo goes in a free corner of the page, in white
// or black where its own colors wouldn't show on the background.

import { FONTS } from '../layers.js';
import { makeElement, BRAND_DEFAULTS } from './doc.js';
import { layoutText } from './draw.js';

/** Roles that are headings whatever their size (titles, echoed titles, big numbers, quotes). */
const HEADING = /^(title\d*|echo\d+|num|quote|masthead|headline|big|price|names?)$/;
const fontOf = (id) => FONTS.find((f) => f.id === id);

/** The nearest weight a font has to the one asked for. */
export function nearestWeight(id, w) {
  const ws = fontOf(id)?.weights?.length ? fontOf(id).weights : [400, 700];
  return ws.reduce((best, x) => (Math.abs(x - w) < Math.abs(best - w) ? x : best), ws[0]);
}

/**
 * What a brand kit gives a template theme: `accent` (your main color), `mapFont` (a template's
 * font and weight to yours, for a text role and size) and `logo` ({ src, ar, lum }). Empty when
 * the kit has none of these, or they are switched off.
 */
export function brandLook(b) {
  const out = { accent: '', mapFont: null, logo: null, ownName: false };
  if (!b) return out;
  if (b.useColors && b.colors?.[0]) out.accent = b.colors[0];
  const heading = b.useFonts && fontOf(b.heading) ? b.heading : '';
  const body = b.useFonts && fontOf(b.body) ? b.body : '';
  if (heading || body) {
    out.mapFont = (role, font, weight, size) => {
      // Handwriting and signatures are a template's flourish: they keep their own font.
      if (fontOf(font)?.cat === 'script') return [font, weight];
      const to = HEADING.test(role || '') || size >= 64 ? heading : body;
      return to ? [to, nearestWeight(to, weight)] : [font, weight];
    };
  }
  if (b.useLogo && b.logo && b.logoId) out.logo = { src: b.logoId, ar: b.logoAr || 1, lo: b.logoLo ?? 0.5, hi: b.logoHi ?? 0.5 };
  // Your name (once you've written it) in place of a kit's sample business name.
  if (b.name && b.name !== BRAND_DEFAULTS.name) out.ownName = true;
  return out;
}

/** The fonts (and weights) a brand kit's templates are built with, to load before building. */
export function brandFonts(b) {
  if (!b?.useFonts) return [];
  const out = [];
  for (const id of [b.heading, b.body]) {
    if (!fontOf(id)) continue;
    for (const w of new Set([300, 400, 500, 600, 700, 800, 900].map((x) => nearestWeight(id, x)))) out.push([id, w]);
    out.push([id, nearestWeight(id, 400), true], [id, nearestWeight(id, 700), true]);
  }
  return out;
}

// ---------------------------------------------------------------- the logo

const LIN = (v) => {
  const x = v / 255;
  return x <= 0.04045 ? x / 12.92 : ((x + 0.055) / 1.055) ** 2.4;
};

/** Average brightness of the background under a page rectangle (0 black, 1 white). */
function lumUnder(T, r) {
  const px = T.bgPx;
  if (!px) return T.dark ? 0.05 : 0.8;
  const { data, w, h } = px;
  const ax = Math.max(0, Math.floor((r.x / T.W) * w));
  const bx = Math.min(w - 1, Math.ceil(((r.x + r.w) / T.W) * w));
  const ay = Math.max(0, Math.floor((r.y / T.H) * h));
  const by = Math.min(h - 1, Math.ceil(((r.y + r.h) / T.H) * h));
  let sum = 0;
  let n = 0;
  for (let y = ay; y <= by; y++) {
    for (let x = ax; x <= bx; x++) {
      const i = (y * w + x) * 4;
      sum += 0.2126 * LIN(data[i]) + 0.7152 * LIN(data[i + 1]) + 0.0722 * LIN(data[i + 2]);
      n++;
    }
  }
  return n ? sum / n : 0.5;
}

/** Where a text or an icon really is: the text's lines, not its whole box. */
function inkBox(el, T) {
  if (el.type !== 'text' || el.hug) return el;
  const L = layoutText(el, T.tokens);
  const widest = Math.max(0, ...L.lines.map((l) => l.w)) + L.pad.x * 2;
  const x = el.align === 'center' ? el.x + (el.w - widest) / 2 : el.align === 'right' ? el.x + el.w - widest : el.x;
  return { x, y: el.y, w: widest, h: el.h };
}

const meets = (a, b) => a.x < b.x + b.w && b.x < a.x + a.w && a.y < b.y + b.h && b.y < a.y + a.h;

const contrast = (a, b) => (Math.max(a, b) + 0.05) / (Math.min(a, b) + 0.05);

/**
 * The logo in white or black where part of it wouldn't show on what is under it (its dark parts
 * on a dark background, its light parts on a light one). Only a logo a template placed: a color
 * you picked stays.
 */
export function fitLogo(el, T, els = []) {
  if (el.role !== 'logo' || !el.autoMono) return;
  const i = els.indexOf(el);
  const onPhoto = els.slice(0, i < 0 ? els.length : i).some((o) => o.type === 'photo' && o !== el && !o.hidden && meets(o, el));
  const under = onPhoto ? 0.04 : lumUnder(T, el);
  const dark = under < 0.3;
  const part = dark ? el.logoLo ?? 0.5 : el.logoHi ?? 0.5;
  el.mono = contrast(part, under) >= 2.2 ? '' : dark ? '#ffffff' : '#15151a';
}

/**
 * Your logo in a free corner of the page (top left first, then the other corners and the middle
 * of the top and bottom edges), clear of text and icons, and of photos where it can be. Pages
 * with no room keep no logo.
 */
export function placeLogo(els, T) {
  const lg = T.logo;
  if (!lg || els.some((el) => el.role === 'logo')) return els;
  const { u, m } = T;
  const ar = Math.min(6, Math.max(0.3, lg.ar || 1));
  const maxW = (T.wide ? 210 : 230) * u;
  const maxH = (ar > 2.4 ? 74 : ar > 1.3 ? 92 : 118) * u;
  let w = maxW;
  let h = w / ar;
  if (h > maxH) {
    h = maxH;
    w = h * ar;
  }
  const right = T.right - w;
  const bottom = T.bottom - h;
  const mid = (T.W - w) / 2;
  const spots = [[m, T.top], [right, T.top], [right, bottom], [m, bottom], [mid, T.top], [mid, bottom]];
  const pad = 22 * u;
  const marks = els.filter((el) => (el.type === 'text' || el.type === 'icon') && !el.hidden && (el.opacity ?? 1) > 0.05).map((el) => inkBox(el, T));
  const photos = els.filter((el) => el.type === 'photo' && !el.hidden);
  const free = (x, y, avoidPhotos) => {
    const r = { x: x - pad, y: y - pad, w: w + 2 * pad, h: h + 2 * pad };
    return !marks.some((b) => meets(r, b)) && (!avoidPhotos || !photos.some((p) => meets({ x, y, w, h }, p)));
  };
  const spot = spots.find(([x, y]) => free(x, y, true)) || spots.find(([x, y]) => free(x, y, false));
  if (!spot) return els;
  const el = makeElement('photo', {
    role: 'logo', name: 'Logo', src: lg.src, fit: 'contain', x: spot[0], y: spot[1], w, h, radius: 0,
  });
  el.logoLo = lg.lo;
  el.logoHi = lg.hi;
  el.autoMono = true;
  const out = [...els, el];
  fitLogo(el, T, out);
  return out;
}

/**
 * A logo picture's shape and how bright its darker and lighter parts are (a fifth of its visible
 * pixels in from each end), for placing it.
 */
export function logoInfo(img) {
  const iw = img.naturalWidth || img.width;
  const ih = img.naturalHeight || img.height;
  const S = 48;
  const k = S / Math.max(iw, ih);
  const c = document.createElement('canvas');
  c.width = Math.max(1, Math.round(iw * k));
  c.height = Math.max(1, Math.round(ih * k));
  const ctx = c.getContext('2d', { willReadFrequently: true });
  ctx.drawImage(img, 0, 0, c.width, c.height);
  const d = ctx.getImageData(0, 0, c.width, c.height).data;
  const lums = [];
  for (let i = 0; i < d.length; i += 4) {
    if (d[i + 3] < 100) continue;
    lums.push(0.2126 * LIN(d[i]) + 0.7152 * LIN(d[i + 1]) + 0.0722 * LIN(d[i + 2]));
  }
  lums.sort((a, b) => a - b);
  const at = (q) => (lums.length ? lums[Math.min(lums.length - 1, Math.floor(q * lums.length))] : 0.5);
  return { ar: iw / ih, lo: at(0.2), hi: at(0.8) };
}

/**
 * A logo file as a data URL: up to LOGO_SIDE pixels on its long side, its transparent parts kept
 * (WebP where the browser can, else PNG), and blank edges around it trimmed.
 */
export async function logoFromFile(file, side = 512) {
  const url = await new Promise((resolve, reject) => {
    const r = new FileReader();
    r.onload = () => resolve(r.result);
    r.onerror = () => reject(new Error('That file could not be opened'));
    r.readAsDataURL(file);
  });
  const img = await new Promise((resolve, reject) => {
    const im = new Image();
    im.onload = () => resolve(im);
    im.onerror = () => reject(new Error('That file is not a picture Hueloop can read'));
    im.src = url;
  });
  let iw = img.naturalWidth || img.width || side;
  let ih = img.naturalHeight || img.height || side;
  // An SVG without a size of its own: drawn big enough to be sharp.
  if (/svg/.test(file.type) && Math.max(iw, ih) < side) {
    const k = side / Math.max(iw, ih);
    iw *= k;
    ih *= k;
  }
  // The whole picture first (at most 2048 px), then its empty (transparent or plain white)
  // border trimmed, so the logo sits where its box is.
  const bk = Math.min(1, 2048 / Math.max(iw, ih));
  const base = document.createElement('canvas');
  base.width = Math.max(1, Math.round(iw * bk));
  base.height = Math.max(1, Math.round(ih * bk));
  base.getContext('2d').drawImage(img, 0, 0, base.width, base.height);
  const probe = document.createElement('canvas');
  const pk = Math.min(1, 512 / Math.max(base.width, base.height));
  probe.width = Math.max(1, Math.round(base.width * pk));
  probe.height = Math.max(1, Math.round(base.height * pk));
  const pc = probe.getContext('2d', { willReadFrequently: true });
  pc.drawImage(base, 0, 0, probe.width, probe.height);
  const d = pc.getImageData(0, 0, probe.width, probe.height).data;
  const plain = d[3] > 250 && d[0] > 245 && d[1] > 245 && d[2] > 245;
  let x0 = probe.width;
  let y0 = probe.height;
  let x1 = -1;
  let y1 = -1;
  for (let y = 0; y < probe.height; y++) {
    for (let x = 0; x < probe.width; x++) {
      const i = (y * probe.width + x) * 4;
      if (d[i + 3] < 12 || (plain && d[i] > 245 && d[i + 1] > 245 && d[i + 2] > 245)) continue;
      if (x < x0) x0 = x;
      if (x > x1) x1 = x;
      if (y < y0) y0 = y;
      if (y > y1) y1 = y;
    }
  }
  if (x1 < x0 || y1 < y0) throw new Error('That picture is empty');
  // Back to the full picture's pixels, with a pixel to spare on each side.
  const sx = Math.max(0, x0 / pk - 1);
  const sy = Math.max(0, y0 / pk - 1);
  const sw = Math.min(base.width - sx, (x1 - x0 + 1) / pk + 2);
  const sh = Math.min(base.height - sy, (y1 - y0 + 1) / pk + 2);
  const k = Math.min(1, side / Math.max(sw, sh));
  const c = document.createElement('canvas');
  c.width = Math.max(1, Math.round(sw * k));
  c.height = Math.max(1, Math.round(sh * k));
  c.getContext('2d').drawImage(base, sx, sy, sw, sh, 0, 0, c.width, c.height);
  let out = c.toDataURL('image/webp', 0.92);
  if (!out.startsWith('data:image/webp')) out = c.toDataURL('image/png');
  return out;
}
