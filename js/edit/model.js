// Edit: the settings of one edit (frame, light, color, detail, looks, video), the formats it can
// take, and the Studio renderer's state that frames and finishes it.

import { defaultState } from '../state.js';
import { Develop } from './develop.js';
import { artDefaults, hydrateArt } from './art/data.js';
import { styleById } from './art/styles.js';
import { keepsColors } from './art/keep.js';

export const EDIT_VERSION = 2;

/** Where it will be posted: the frame's shape (w / h), or the photo's own shape. */
export const FORMATS = [
  { id: 'original', label: 'Original', hint: 'The photo or video’s own shape' },
  { id: 'story', label: 'Story', ratio: [9, 16], hint: 'Stories, Reels, TikTok, Shorts (9:16)' },
  { id: 'post', label: 'Post', ratio: [4, 5], hint: 'Instagram and Facebook posts (4:5)' },
  { id: 'square', label: 'Square', ratio: [1, 1], hint: 'Square posts (1:1)' },
  { id: 'wide', label: 'Wide', ratio: [16, 9], hint: 'YouTube, slides, desktop (16:9)' },
  { id: 'classic', label: 'Classic', ratio: [3, 2], hint: 'A classic photo print (3:2)' },
];

export const TEXTURE_CHOICES = [
  { value: 'none', label: 'None' },
  { value: 'film', label: 'Old film' },
  { value: 'dusty', label: 'Dust' },
  { value: 'scratched', label: 'Scratches' },
  { value: 'paper', label: 'Paper' },
  { value: 'crumpled', label: 'Crumpled' },
  { value: 'canvas', label: 'Canvas' },
  { value: 'frost', label: 'Frost' },
];

export function editDefaults() {
  return {
    v: EDIT_VERSION,
    format: 'original',
    frame: { fit: 'cover', zoom: 1, x: 0.5, y: 0.5, straighten: 0, turn: 0, flipX: false, flipY: false, fill: '#000000' },
    light: { exposure: 0, contrast: 0, highlights: 0, shadows: 0, whites: 0, blacks: 0 },
    color: { warmth: 0, tint: 0, saturation: 0, vibrance: 0, hue: 0 },
    detail: { sharpen: 0, blur: 0 },
    // Film: the camera's profile, a film stock and your LUT, then what film does to light.
    film: {
      camera: 'rec709', stock: '', stockAmount: 1, lut: '', lutAmount: 1, lutLog: false,
      grain: 0, grainSize: 1, grainRough: 0.4, grainColor: 0,
      halation: 0, halRadius: 0.5, halColor: '#ff4a1c',
      bloom: 0, bloomRadius: 0.55,
      breath: 0, weave: 0, damage: 0, overscan: 0, compression: 0, vignette: 0,
    },
    looks: {
      fade: 0, chroma: 0,
      texture: 'none', textureAmount: 0.6,
      leak: 0, leakColor: '#ff8a3c', leakAngle: 20, leakSeed: 0,
      crt: 0, motion: 0, motionAngle: 0,
      map: '', mapColors: [], mapAmount: 0.6,
    },
    video: { start: 0, end: 0, speed: 1, volume: 1, muted: false },
    // Stylize: an art style over the finished picture, and its finish (js/edit/art).
    art: artDefaults(),
  };
}

/** Saved settings made whole again: anything missing or of the wrong kind takes its default. */
export function hydrateEdit(raw) {
  const d = editDefaults();
  if (!raw || typeof raw !== 'object') return d;
  for (const sec of Object.keys(d)) {
    if (sec === 'art') {
      d.art = hydrateArt(raw.art);
      // A style picked before Original colors was there gets it, as picking it now would.
      if (raw.art && raw.art.keep === undefined && !d.art.preset && keepsColors(styleById(d.art.style))) d.art.keep = 1;
      continue;
    }
    if (typeof d[sec] !== 'object') {
      if (typeof raw[sec] === typeof d[sec]) d[sec] = raw[sec];
      continue;
    }
    const r = raw[sec];
    if (!r || typeof r !== 'object') continue;
    for (const k of Object.keys(d[sec])) {
      if (Array.isArray(d[sec][k])) {
        if (Array.isArray(r[k])) d[sec][k] = r[k].filter((x) => typeof x === 'string').slice(0, 12);
      } else if (typeof r[k] === typeof d[sec][k] && (typeof r[k] !== 'number' || Number.isFinite(r[k]))) d[sec][k] = r[k];
    }
  }
  // Before film had its own panel, grain, halation, glow and dark corners were looks.
  if (!raw.film && raw.looks && typeof raw.looks === 'object') {
    const o = raw.looks;
    const num = (v) => (typeof v === 'number' && Number.isFinite(v) ? v : undefined);
    d.film.grain = num(o.grain) ?? d.film.grain;
    d.film.grainSize = num(o.grainSize) ?? d.film.grainSize;
    d.film.halation = num(o.halation) ?? d.film.halation;
    d.film.bloom = num(o.glow) ?? d.film.bloom;
    d.film.vignette = num(o.vignette) ?? d.film.vignette;
  }
  if (!FORMATS.some((f) => f.id === d.format)) d.format = 'original';
  d.v = EDIT_VERSION;
  return d;
}

/** The frame's shape (w / h) for a source of w × h. */
export function frameAspect(edit, srcW, srcH) {
  const f = FORMATS.find((x) => x.id === edit.format);
  if (f?.ratio) return f.ratio[0] / f.ratio[1];
  const turned = (Math.round((edit.frame.turn || 0) / 90) % 2) !== 0;
  return turned ? srcH / srcW : srcW / srcH;
}

/** Even width × height with this long side and shape. */
export function sizeFor(aspect, long) {
  let w = aspect >= 1 ? long : Math.round(long * aspect);
  let h = aspect >= 1 ? Math.round(long / aspect) : long;
  w = Math.max(2, w - (w % 2));
  h = Math.max(2, h - (h % 2));
  return { width: w, height: h };
}

/** Even width × height with this short side and shape. */
export function sizeForShort(aspect, short) {
  return sizeFor(aspect, Math.round(aspect >= 1 ? short * aspect : short / aspect));
}

/**
 * How far a straightened picture filling a frame (shape `aspect`) is scaled up so the frame's
 * corners never leave it (the picture's own shape is `picAspect`).
 */
export function straightenScale(deg, aspect, picAspect) {
  const a = Math.abs((deg * Math.PI) / 180);
  const c = Math.cos(a);
  const sn = Math.sin(a);
  const Wi = picAspect > aspect ? picAspect : aspect;
  const Hi = picAspect > aspect ? 1 : aspect / picAspect;
  return Math.max(1, (aspect * c + sn) / Wi, (aspect * sn + c) / Hi);
}

const BASE = (() => {
  const s = defaultState();
  s.shape.mode = 'linear';
  s.distort = { ...s.distort, warp: 0, liquid: 0, flow: 0, blur: 0, motionBlur: 0 };
  s.effects = { ...s.effects, grain: 0, glow: 0, vignette: 0, soft: 0, chroma: 0, dither: 0, stipple: 0, crt: 0 };
  s.anim = { ...s.anim, evolve: 0, drift: 0, cycle: 0, rotate: 0, meshMotion: 0, hueCycle: 0, sway: 0 };
  s.elements = [];
  s.shapes = [];
  s.patterns = [];
  s.tracks = [];
  return s;
})();

/**
 * The renderer state that frames the developed picture (aspect `picAspect`) in a width × height
 * frame and finishes it with the looks. `seconds` is how long the motion lasts (a video's length).
 */
export function renderState(edit, { width, height, picAspect, seconds = 8, still = false }) {
  const s = structuredClone(BASE);
  const fr = edit.frame;
  const lk = edit.looks;
  s.output = still ? 'still' : 'motion';
  s.canvas = { preset: 'custom', width, height };
  // Around the film frame (overscan), the dark of the film's base; otherwise the color you picked.
  const fill = edit.film.overscan > 0 ? '#0b0907' : fr.fill;
  s.gradient.stops = [{ pos: 0, color: fill, x: 0.5, y: 0.5 }, { pos: 1, color: fill, x: 0.5, y: 0.5 }];
  const aspect = width / height;
  const fm = edit.film;
  // Overscan shows the whole film frame with its edges, so the picture is never cropped then.
  const cover = fr.fit !== 'contain' && !(fm.overscan > 0);
  // Straightening turns the picture; when it fills the frame it grows to keep the corners covered.
  const grow = cover && fr.straighten ? straightenScale(fr.straighten, aspect, picAspect) : 1;
  s.image = {
    ...s.image, on: true, asset: '', name: '', fit: cover ? 'cover' : 'contain', x: fr.x, y: fr.y, scale: Math.max(0.1, fr.zoom) * grow,
    rotation: fr.straighten || 0, opacity: 1, blend: 'normal', place: 'behind', distort: false, colorize: 0, fill: false, tint: '#ffffff', recolorFrom: ['', ''],
  };
  s.distort.blur = edit.detail.blur;
  s.distort.motionBlur = lk.motion;
  s.distort.motionAngle = lk.motionAngle;
  Object.assign(s.effects, {
    grain: 0,
    glow: 0,
    vignette: fm.vignette, vignetteSoft: 0.65, vignetteShape: 'round',
    chroma: lk.chroma,
    crt: lk.crt, crtMask: 'grille', crtSize: 5, crtScan: 0.4, crtGlow: 0.5, crtFringe: 0.25,
  });
  s.texture = { ...s.texture, type: lk.texture, amount: lk.textureAmount, marks: lk.texture === 'dusty' || lk.texture === 'paper' ? 'both' : 'light', flicker: lk.texture === 'film' && !still ? 12 : 0 };
  s.anim.duration = Math.max(0.5, seconds);
  return s;
}

/** The developed picture's size for a source of w × h (turned), at most `long` on its long side. */
export function developSize(edit, srcW, srcH, long) {
  const t = Develop.sourceSize({ width: srcW, height: srcH }, edit.frame.turn || 0);
  const k = Math.min(1, long / Math.max(t.w, t.h));
  return { width: Math.max(2, Math.round(t.w * k)), height: Math.max(2, Math.round(t.h * k)) };
}

/** True when the settings change nothing about the picture's look (for "Edited" marks). */
export function looksEdited(edit) {
  const d = editDefaults();
  return ['light', 'color', 'detail', 'film', 'looks', 'art'].some((k) => JSON.stringify(edit[k]) !== JSON.stringify(d[k]));
}
