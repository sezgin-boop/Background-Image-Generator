// Layouts: the document. A layout is one or more pages (a carousel) in a social media format,
// each a Hueloop background with photos, text, shapes and icons on top. Positions and sizes are in
// the format's own pixels (a 1080 × 1350 post is 1080 wide), so the numbers match what gets posted.

import { hydrate, clone, defaultState } from '../state.js';
import { SCENE_PRESETS } from '../presets.js';
import { cleanAnim, scaleAnim } from './anim.js';

export const DOC_VERSION = 1;
export const MAX_PAGES = 20;
export const MAX_ELEMENTS = 60;

/**
 * Formats, grouped by app. `pages` is how many a new layout in that format starts with (carousels),
 * `safe` the areas the app covers with its own buttons (stories and reels), `pdf` a document post.
 */
export const FORMATS = [
  { id: 'ig-post', app: 'Instagram', brand: 'instagram', name: 'Post', w: 1080, h: 1350 },
  { id: 'ig-carousel', app: 'Instagram', brand: 'instagram', name: 'Carousel', w: 1080, h: 1350, pages: 5 },
  { id: 'ig-square', app: 'Instagram', brand: 'instagram', name: 'Square post', w: 1080, h: 1080 },
  { id: 'ig-story', app: 'Instagram', brand: 'instagram', name: 'Story', w: 1080, h: 1920, safe: { top: 250, bottom: 340 } },
  { id: 'ig-reel', app: 'Instagram', brand: 'instagram', name: 'Reel', w: 1080, h: 1920, safe: { top: 220, bottom: 420, right: 130 } },
  { id: 'tiktok', app: 'TikTok', brand: 'tiktok', name: 'Video', w: 1080, h: 1920, safe: { top: 160, bottom: 480, right: 140 } },
  { id: 'tiktok-carousel', app: 'TikTok', brand: 'tiktok', name: 'Photo carousel', w: 1080, h: 1920, pages: 5, safe: { top: 160, bottom: 480, right: 140 } },
  { id: 'li-post', app: 'LinkedIn', brand: 'linkedin', name: 'Post', w: 1080, h: 1350 },
  { id: 'li-carousel', app: 'LinkedIn', brand: 'linkedin', name: 'Carousel (PDF)', w: 1080, h: 1350, pages: 6, pdf: true },
  { id: 'fb-post', app: 'Facebook', brand: 'facebook', name: 'Post', w: 1080, h: 1350 },
  { id: 'fb-story', app: 'Facebook', brand: 'facebook', name: 'Story', w: 1080, h: 1920, safe: { top: 250, bottom: 340 } },
  { id: 'x-post', app: 'X', brand: 'x', name: 'Post', w: 1600, h: 900 },
  { id: 'pin', app: 'Pinterest', brand: 'pinterest', name: 'Pin', w: 1000, h: 1500 },
  { id: 'yt-thumb', app: 'YouTube', brand: 'youtube', name: 'Thumbnail', w: 1280, h: 720 },
  { id: 'custom', app: 'Custom', name: 'Custom size', w: 1080, h: 1080 },
];

export const formatById = (id) => FORMATS.find((f) => f.id === id) || FORMATS[0];

/** 'tall' (9:16), 'portrait' (4:5, 2:3), 'square' or 'wide' (16:9): templates lay out per class. */
export function aspectClass(w, h) {
  const r = h / w;
  if (r >= 1.6) return 'tall';
  if (r >= 1.15) return 'portrait';
  if (r >= 0.85) return 'square';
  return 'wide';
}

export const uid = () => Math.random().toString(36).slice(2, 10);

/** A preset as a background (the studio's document for it). */
export function presetBg(id) {
  const p = SCENE_PRESETS.find((x) => x.id === id) || SCENE_PRESETS[0];
  const s = hydrate(clone(p.state));
  s.name = p.name;
  s.preset = p.id;
  return s;
}

/** No design behind the page: one plain color, with no grain, glow or motion. */
export function plainBg(color, name = 'Plain color') {
  const s = hydrate(defaultState());
  s.name = name;
  s.gradient.space = 'srgb'; // the exact color, with no round trip through another color space
  s.gradient.stops.forEach((st) => (st.color = color));
  Object.assign(s.distort, { warp: 0, liquid: 0, flow: 0 });
  Object.assign(s.effects, { grain: 0, glow: 0, vignette: 0 });
  Object.assign(s.anim, { evolve: 0, drift: 0, meshMotion: 0 });
  return s;
}

/**
 * What belongs to the picture in a photo frame rather than to the frame: it goes with the photo
 * when photos are swapped or shuffled, and stays when a collage is laid out again.
 */
export const PHOTO_MEDIA = ['src', 'fx', 'fy', 'zoom', 'fit', 'flipX', 'trimStart', 'trimEnd', 'sound', 'volume',
  'bright', 'contrast', 'sat', 'warmth', 'blur', 'bw', 'tint', 'tintAmount', 'hue', 'fade', 'vignette', 'grain'];

/** A small picture of a plain background, for where a design shows its thumbnail. */
export const plainThumb = (color) => `data:image/svg+xml,${encodeURIComponent(`<svg xmlns="http://www.w3.org/2000/svg" width="8" height="5"><rect width="8" height="5" fill="${color}"/></svg>`)}`;

/** The color of a plain background (plainBg), or '' for a design. */
export function plainColor(state) {
  const stops = state?.gradient?.stops || [];
  if (state?.preset || !stops.length) return '';
  const c = String(stops[0].color).toLowerCase();
  return stops.every((st) => String(st.color).toLowerCase() === c) ? c : '';
}

// ---------------------------------------------------------------- elements

/** What each element type starts with. Everything is in page pixels. */
export const DEFAULTS = {
  photo: {
    src: '', shape: 'rect', radius: 0, fit: 'cover', zoom: 1, fx: 0.5, fy: 0.5, flipX: false,
    border: 0, borderColor: '#ffffff', shadow: 0,
    bright: 0, contrast: 0, sat: 0, warmth: 0, blur: 0, bw: false, tint: '#000000', tintAmount: 0,
    // More of a photo's look: its colors turned (degrees), a matte fade, darker edges, film grain.
    hue: 0, fade: 0, vignette: 0, grain: 0,
    // A video in the frame (src vid-…): the part of the clip it plays (seconds; 0 = to the end),
    // and its sound in video exports.
    trimStart: 0, trimEnd: 0, sound: true, volume: 1,
    // In one color ('' as it is): a logo in white or black.
    mono: '',
  },
  text: {
    text: 'Your text', font: 'inter', weight: 600, italic: false, size: 64, color: '#ffffff',
    align: 'center', spacing: 0, lineHeight: 1.15, upper: false,
    bgMode: 'none', bg: '#000000', bgOpacity: 1, bgRadius: 0.3, bgPad: 0.35,
    shadow: 0, glow: 0, glowColor: '#ffffff', anchor: 'top', hug: false,
    // An outline (share of the size) in its own color, hollow letters (the outline alone), a slant (degrees).
    outline: 0, outlineColor: '#000000', hollow: false, slant: 0,
    // 3D letters: how far they stand off the page (their sides in depthColor, '' the text color in
    // shade), their shadow on the page (strength, how far it falls, its color) and which way the
    // shadows fall (degrees: 0 right, 90 down).
    depth: 0, depthColor: '', cast: 0, castDist: 0.5, castColor: '#000000', shadowAngle: 50,
  },
  shape: {
    kind: 'rect', fill: '#ffffff', fill2: '', alpha1: 1, alpha2: 1, angle: 180, radius: 0, stroke: 0, strokeColor: '#ffffff', shadow: 0, blur: 0,
  },
  icon: { glyph: 'arrowRight', color: '#ffffff', weight: 2, filled: false },
  // A 3D shape: the studio's raymarched solid, drawn with the background (so glass bends it and
  // chrome mirrors it), always behind photos and text. Its box is square; `rot` rolls it.
  solid: {
    shape: 'torus', material: 'glass', color: '#dfe9ff', rimColor: '#ffffff', accent: '#9fc4ff',
    yaw: -18, tilt: 18, perspective: 0.45, refraction: 0.85, reflection: 0.6, frost: 0.04, absorb: 0.25, iridescence: 0,
    thickness: 0.42, twist: 0, bumps: 0, lightAngle: 135, specular: 1.2, rim: 0.5, shadow: 0.3, spin: 1, tumble: 0, seed: 3,
  },
};

/** The 3D shapes, with a character for each in menus. */
export const SOLID_SHAPES = [
  ['sphere', 'Sphere', '●'], ['torus', 'Ring', '◎'], ['cube', 'Cube', '■'], ['pill', 'Pill', '⬮'], ['cylinder', 'Cylinder', '▮'], ['gem', 'Gem', '◆'],
  ['cone', 'Cone', '▲'], ['blob', 'Blob', '☁'], ['plus', 'Plus', '+'], ['asterisk', 'Asterisk', '*'], ['hash', 'Hash', '#'], ['star', 'Star', '★'],
];
/** 3D shapes and the background's own objects share the renderer's room for six objects. */
export const MAX_OBJECTS = 6;

const BASE = { x: 0, y: 0, w: 200, h: 200, rot: 0, opacity: 1, locked: false, hidden: false, role: '', name: '' };

export function makeElement(type, props = {}) {
  return { ...BASE, ...clone(DEFAULTS[type] || {}), ...props, id: props.id || uid(), type };
}

const isObj = (v) => v && typeof v === 'object' && !Array.isArray(v);
const num = (v, d) => (Number.isFinite(v) ? v : d);

function cleanElement(raw) {
  if (!isObj(raw) || !DEFAULTS[raw.type]) return null;
  const el = makeElement(raw.type, raw);
  for (const k of ['x', 'y', 'w', 'h', 'rot', 'opacity']) el[k] = num(el[k], BASE[k]);
  el.w = Math.max(1, el.w);
  el.h = Math.max(1, el.h);
  el.opacity = Math.min(1, Math.max(0, el.opacity));
  if (el.type === 'text') {
    el.text = String(el.text ?? '').slice(0, 2000);
    el.size = Math.min(1200, Math.max(4, num(el.size, 64)));
    el.outline = Math.min(0.2, Math.max(0, num(el.outline, 0)));
    el.slant = Math.min(30, Math.max(-30, num(el.slant, 0)));
    el.hollow = !!el.hollow;
    for (const k of ['depth', 'cast', 'castDist']) el[k] = Math.min(1, Math.max(0, num(el[k], DEFAULTS.text[k])));
    el.shadowAngle = Math.min(180, Math.max(-180, num(el.shadowAngle, 50)));
    if (!(typeof el.depthColor === 'string' && /^(#[0-9a-f]{6})?$/i.test(el.depthColor))) el.depthColor = '';
    // A day of the week (0 Sunday … 6 Saturday) whose label lights up on that day.
    if (el.day != null && !(Number.isInteger(el.day) && el.day >= 0 && el.day <= 6)) delete el.day;
    el.strike = !!el.strike;
    if (el.strikeColor && !/^#[0-9a-f]{6}$/i.test(el.strikeColor)) el.strikeColor = '';
    if (el.day != null && !(typeof el.dayInk === 'string' && /^#[0-9a-f]{6}$/i.test(el.dayInk))) el.dayInk = '#15151a';
  }
  if (el.type === 'photo' && typeof el.src !== 'string') el.src = '';
  if (el.type === 'photo') {
    for (const [k, lo, hi] of [['hue', -180, 180], ['fade', 0, 1], ['vignette', 0, 1], ['grain', 0, 1]]) el[k] = Math.min(hi, Math.max(lo, num(el[k], 0)));
    if (el.fit !== 'contain') el.fit = 'cover';
  }
  if (el.type === 'photo' && !(typeof el.mono === 'string' && /^(#[0-9a-f]{6})?$/i.test(el.mono))) el.mono = '';
  if (el.pts && !(Array.isArray(el.pts) && el.pts.every((q) => Array.isArray(q) && q.length === 2 && q.every(Number.isFinite)))) delete el.pts;
  if (el.holes && !(Array.isArray(el.holes) && el.holes.length <= 4 && el.holes.every((r) => Array.isArray(r) && r.every((q) => Array.isArray(q) && q.length === 2 && q.every(Number.isFinite))))) delete el.holes;
  if (el.shape === 'poly' && !el.pts) el.shape = 'rect';
  if ('anim' in el) {
    el.anim = cleanAnim(el.anim);
    if (!el.anim) delete el.anim;
  }
  return el;
}

// ---------------------------------------------------------------- pages and documents

/**
 * A page. `collage` is its collage look when you changed it ({ gap, radius, pad } in 1080-units,
 * see collages.js); null keeps the template's own.
 */
export function newPage(props = {}) {
  return { id: uid(), elements: [], bg: null, template: '', role: '', k: 0, collage: null, ...props };
}

const clampNum = (v, lo, hi) => (Number.isFinite(v) ? Math.min(hi, Math.max(lo, v)) : undefined);

/** A tree of rows and columns from anything saved (see collage-geo.js), or 0 (one photo). */
function cleanNode(v, depth = 0) {
  if (!isObj(v) || depth > 4) return 0;
  const out = { d: v.d === 'v' ? 'v' : 'h' };
  if (Array.isArray(v.w)) out.w = v.w.slice(0, 12).map((x) => clampNum(x, 0.05, 20) ?? 1);
  if (Array.isArray(v.k)) out.k = v.k.slice(0, 12).map((x) => cleanNode(x, depth + 1));
  if (!out.w && !out.k) out.n = Math.round(clampNum(v.n, 1, 12) ?? 2);
  return out;
}

/** A library collage's layout from anything saved: known keys, in range. */
function cleanSpec(v) {
  if (!isObj(v) || !['tree', 'strips', 'grid', 'burst', 'center'].includes(v.fam)) return undefined;
  const o = { fam: v.fam };
  if (typeof v.of === 'string' && /^[\w-]{1,40}$/.test(v.of)) o.of = v.of;
  if (v.fam === 'tree') o.tree = cleanNode(v.tree) || { d: 'h', n: 2 };
  for (const [k, lo, hi] of [['n', 0, 16], ['rows', 1, 8], ['cols', 1, 8]]) {
    const x = clampNum(v[k], lo, hi);
    if (x != null) o[k] = Math.round(x);
  }
  for (const [k, lo, hi] of [['amt', 0, 2], ['waves', 0.5, 8], ['bal', 0.15, 0.85], ['size', 0.1, 0.95], ['cx', 0.05, 0.95], ['cy', 0.05, 0.95], ['rot', -360, 360]]) {
    const x = clampNum(v[k], lo, hi);
    if (x != null) o[k] = x;
  }
  if (v.dir === 'h' || v.dir === 'v') o.dir = v.dir;
  if (['straight', 'slant', 'wave', 'zigzag', 'chevron', 'arc'].includes(v.edge)) o.edge = v.edge;
  if (['circle', 'heart', 'diamond', 'hexagon', 'star'].includes(v.shape)) o.shape = v.shape;
  for (const k of ['mx', 'my', 'turn']) if (v[k] === true) o[k] = true;
  // Each photo's own width and height in the layout (times its usual share).
  for (const k of ['cw', 'ch']) if (Array.isArray(v[k])) o[k] = v[k].slice(0, 16).map((x) => clampNum(x, 0.25, 4) ?? 1);
  return o;
}

/** Photos kept aside by a collage that has fewer frames now. */
function cleanSpare(v) {
  if (!Array.isArray(v)) return undefined;
  const out = v.slice(0, 24).filter((m) => isObj(m) && typeof m.src === 'string' && m.src.length < 4000).map((m) => {
    const o = { src: m.src };
    for (const k of ['fx', 'fy', 'zoom', 'trimStart', 'trimEnd', 'volume', 'bright', 'contrast', 'sat', 'warmth', 'blur', 'tintAmount', 'hue', 'fade', 'vignette', 'grain']) if (Number.isFinite(m[k])) o[k] = m[k];
    for (const k of ['flipX', 'sound', 'bw']) if (typeof m[k] === 'boolean') o[k] = m[k];
    if (m.fit === 'contain') o.fit = 'contain';
    if (typeof m.tint === 'string' && /^#[0-9a-f]{6}$/i.test(m.tint)) o.tint = m.tint;
    return o;
  });
  return out.length ? out : undefined;
}

/** A collage look from anything saved: numbers in range (and a library collage's layout), or null. */
export function cleanLook(v) {
  if (!isObj(v)) return null;
  const out = {};
  for (const [k, max] of [['gap', 80], ['radius', 120], ['pad', 160]]) if (Number.isFinite(v[k])) out[k] = Math.min(max, Math.max(0, v[k]));
  const opt = cleanSpec(v.opt);
  if (opt) out.opt = opt;
  const spare = cleanSpare(v.spare);
  if (spare) out.spare = spare;
  return Object.keys(out).length ? out : null;
}

/** A new layout in a format, with a background (a design state) and optional starting pages. */
export function newDoc({ format = 'ig-post', bg = null, pages = null, name = 'Untitled layout' } = {}) {
  const f = formatById(format);
  const n = pages || f.pages || 1;
  return {
    v: DOC_VERSION,
    id: uid(),
    name,
    format: f.id,
    w: f.w,
    h: f.h,
    bg: bg || presetBg('cloud-dancer'),
    pages: Array.from({ length: n }, () => newPage()),
    seamless: false,
    motion: true,
    bgTime: 0.12,
    carousel: '',
  };
}

/** A complete, valid document from anything saved (older versions, a damaged autosave). */
export function hydrateDoc(raw) {
  if (!isObj(raw) || !Array.isArray(raw.pages)) return newDoc();
  const f = formatById(raw.format);
  const d = newDoc({ format: f.id, bg: raw.bg ? hydrate(raw.bg) : null, pages: 1 });
  d.id = typeof raw.id === 'string' ? raw.id : d.id;
  d.name = String(raw.name || d.name).slice(0, 80);
  d.w = Math.round(Math.min(4096, Math.max(200, num(raw.w, f.w))));
  d.h = Math.round(Math.min(4096, Math.max(200, num(raw.h, f.h))));
  d.seamless = !!raw.seamless;
  d.motion = raw.motion !== false;
  d.bgTime = Math.min(0.999, Math.max(0, num(raw.bgTime, 0.12)));
  d.carousel = typeof raw.carousel === 'string' ? raw.carousel : '';
  if (Number.isFinite(raw.animLength)) d.animLength = Math.min(60, Math.max(2, raw.animLength));
  d.pages = raw.pages.filter(isObj).slice(0, MAX_PAGES).map((p) => newPage({
    id: typeof p.id === 'string' ? p.id : uid(),
    elements: (Array.isArray(p.elements) ? p.elements : []).map(cleanElement).filter(Boolean).slice(0, MAX_ELEMENTS),
    bg: p.bg ? hydrate(p.bg) : null,
    template: typeof p.template === 'string' ? p.template : '',
    role: typeof p.role === 'string' ? p.role : '',
    k: Number.isFinite(p.k) ? p.k : 0,
    collage: cleanLook(p.collage),
  }));
  if (!d.pages.length) d.pages = [newPage()];
  return d;
}

/** The background a page shows: the shared one, unless the page has its own (not in seamless mode). */
export function pageBg(doc, page) {
  return !doc.seamless && page?.bg ? page.bg : doc.bg;
}

/**
 * How long a page's timeline is (seconds): its background's loop, so a video loops seamlessly; on
 * a still background, the length chosen for the layout (animLength), else that loop.
 */
export function timelineLength(doc, i = 0) {
  const loop = pageBg(doc, doc.pages[doc.seamless ? 0 : i])?.anim?.duration || 12;
  return doc.motion ? loop : doc.animLength || loop;
}

/** Asset ids (uploaded photos) a document uses. */
export function docAssets(doc) {
  const out = new Set();
  for (const p of doc.pages) for (const el of p.elements) if (el.type === 'photo' && el.src && !el.src.startsWith('sample:') && !el.src.startsWith('vid-')) out.add(el.src);
  for (const s of [doc.bg, ...doc.pages.map((p) => p.bg)]) if (s?.image?.asset) out.add(s.image.asset);
  return [...out];
}

/** Ids of the videos a document uses. */
export function docVideos(doc) {
  const out = new Set();
  for (const p of doc.pages) for (const el of p.elements) if (el.type === 'photo' && el.src?.startsWith('vid-')) out.add(el.src);
  return [...out];
}

// ---------------------------------------------------------------- brand details and tokens

// Your brand kit: your details (filled in wherever a text says {name}, {handle} or {site}), and the
// look templates take when it is on: your logo, your colors (the first is your main color, used
// for buttons, highlights and accents) and your fonts (one for headings, one for the rest).

const BRAND_KEY = 'hueloop:brand';
export const BRAND_DEFAULTS = { name: 'Your Name', handle: '@yourhandle', site: 'yourwebsite.com' };
export const KIT_DEFAULTS = { logo: '', colors: [], heading: '', body: '', useLogo: true, useColors: true, useFonts: true, updated: 0 };
export const MAX_BRAND_COLORS = 6;
/** A logo is kept as a picture up to this many pixels on its long side (and this many characters). */
export const LOGO_SIDE = 512;
export const MAX_LOGO_CHARS = 400000;
const HEX = /^#[0-9a-f]{6}$/;
const FONT_ID = /^[a-z0-9]{2,20}$/;

/** A complete, valid brand kit from anything saved (this browser's or the account's). */
export function cleanBrand(v) {
  const b = { ...BRAND_DEFAULTS, ...KIT_DEFAULTS };
  if (!isObj(v)) return b;
  for (const k of Object.keys(BRAND_DEFAULTS)) if (typeof v[k] === 'string') b[k] = v[k].slice(0, 60);
  if (typeof v.logo === 'string' && v.logo.length <= MAX_LOGO_CHARS && /^data:image\/(png|webp|jpeg);base64,[A-Za-z0-9+/=]+$/.test(v.logo)) b.logo = v.logo;
  if (Array.isArray(v.colors)) b.colors = [...new Set(v.colors.filter((c) => typeof c === 'string').map((c) => c.toLowerCase()).filter((c) => HEX.test(c)))].slice(0, MAX_BRAND_COLORS);
  for (const k of ['heading', 'body']) if (typeof v[k] === 'string' && (v[k] === '' || FONT_ID.test(v[k]))) b[k] = v[k];
  for (const k of ['useLogo', 'useColors', 'useFonts']) if (typeof v[k] === 'boolean') b[k] = v[k];
  if (Number.isFinite(v.updated)) b.updated = v.updated;
  return b;
}

/** What is saved of a brand kit (not the picture's place in memory). */
export const savedBrand = (b) => Object.fromEntries(Object.keys({ ...BRAND_DEFAULTS, ...KIT_DEFAULTS }).map((k) => [k, b[k]]));

/** Has the kit anything of its own to give templates (a logo, colors or fonts)? */
export const hasKit = (b) => !!(b && (b.logo || b.colors?.length || b.heading || b.body));

/** A short fingerprint of how a brand kit makes templates look (for thumbnail caches). */
export function brandKey(b) {
  if (!b) return '';
  return [b.name, b.handle, b.site, b.useColors && b.colors?.join(','), b.useFonts && `${b.heading}/${b.body}`, b.useLogo && b.logoId].join('|');
}

export function loadBrand() {
  try {
    return cleanBrand(JSON.parse(localStorage.getItem(BRAND_KEY) || 'null'));
  } catch {
    return cleanBrand(null);
  }
}

/** Keep the kit in this browser. False when it doesn't fit (a very large logo). */
export function saveBrand(b) {
  try {
    localStorage.setItem(BRAND_KEY, JSON.stringify(savedBrand(b)));
    return true;
  } catch {
    return false;
  }
}

/** {page}, {pages}, {handle}, {name} and {site} in a text, filled in for a page. */
// Today, written out for the daily stories: {weekday} Monday, {wkd} Mon, {day} 24, {dd} 24 (two
// digits), {month} February, {mon} Feb, {mm} 02, {year} 2026, {yy} 26, {date} 24 February 2026 and
// {time} 7:05 PM; {daysleft} the nights left to New Year, with {days} ("day" for one). They show the day the page is looked at (and exported), so a saved story is
// always today's.
const DATE_TOKENS = /\{(weekday|wkd|day|dd|month|mon|mm|year|yy|date|time|daysleft|days)\}/g;
/** The New Year people are talking about: from July on, the one coming. */
export const newYearOf = (now = new Date()) => now.getFullYear() + (now.getMonth() >= 6 ? 1 : 0);
/** The nights left to January 1st (0 on the day itself). */
function nightsToNewYear(now) {
  if (now.getMonth() === 0 && now.getDate() === 1) return 0;
  return Math.round((new Date(now.getFullYear() + 1, 0, 1) - new Date(now.getFullYear(), now.getMonth(), now.getDate())) / 864e5);
}
export function dateParts(now = new Date()) {
  const f = (o) => now.toLocaleString('en-US', o);
  const day = String(now.getDate());
  const month = f({ month: 'long' });
  const year = String(now.getFullYear());
  return {
    weekday: f({ weekday: 'long' }), wkd: f({ weekday: 'short' }), day, dd: day.padStart(2, '0'), month, mon: f({ month: 'short' }),
    mm: String(now.getMonth() + 1).padStart(2, '0'), year, yy: year.slice(-2), date: `${day} ${month} ${year}`,
    time: f({ hour: 'numeric', minute: '2-digit' }),
    daysleft: String(nightsToNewYear(now)), days: nightsToNewYear(now) === 1 ? 'day' : 'days',
  };
}

export function resolveTokens(text, { page = 1, pages = 1, brand = BRAND_DEFAULTS, now } = {}) {
  const b = brand || BRAND_DEFAULTS;
  let s = String(text ?? '')
    .replace(/\{page\}/g, String(page))
    .replace(/\{pages\}/g, String(pages))
    .replace(/\{handle\}/g, b.handle || '')
    .replace(/\{name\}/g, b.name || '')
    .replace(/\{site\}/g, b.site || '');
  if (s.includes('{')) {
    const d = dateParts(now);
    s = s.replace(DATE_TOKENS, (_, k) => d[k]);
  }
  return s;
}

// ---------------------------------------------------------------- resizing to another format

/**
 * Move elements from a W0 × H0 page to a W × H one: each keeps its place (its center moves with the
 * page) and its proportions (sizes scale by the smaller change), and anything that filled the page's
 * width or height still does.
 */
export function remapElement(el, W0, H0, W, H) {
  const s = Math.min(W / W0, H / H0);
  const out = { ...el };
  const fullW = el.x <= W0 * 0.01 && el.x + el.w >= W0 * 0.99;
  const fullH = el.y <= H0 * 0.01 && el.y + el.h >= H0 * 0.99;
  const cx = ((el.x + el.w / 2) / W0) * W;
  const cy = ((el.y + el.h / 2) / H0) * H;
  out.w = fullW ? W : el.w * s;
  out.h = fullH ? H : el.h * s;
  out.x = fullW ? 0 : cx - out.w / 2;
  out.y = fullH ? 0 : cy - out.h / 2;
  if (el.type === 'text') out.size = el.size * s;
  if (el.type === 'photo' || el.type === 'shape') out.radius = (el.radius || 0) * s;
  if (el.type === 'photo') out.border = (el.border || 0) * s;
  if (el.type === 'shape') out.stroke = (el.stroke || 0) * s;
  if (el.anim) out.anim = scaleAnim(el.anim, s);
  return out;
}

/** Everything about an element except where it is and how big (kept when a template re-lays out). */
export function contentOf(el) {
  const { x, y, w, h, size, radius, id, ...rest } = el;
  return rest;
}
