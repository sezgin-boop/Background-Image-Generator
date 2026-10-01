// Layouts: templates. Each template lays itself out for the page it is put on (a 9:16 story, a 4:5
// post, a square or a 16:9 thumbnail) and picks text colors that read on the background it sits on.
// Every element has a role ("title", "photo"…), so a layout can be laid out again for another
// format while keeping what you wrote, your photos and your colors.

import { aspectClass, BRAND_DEFAULTS } from './doc.js';
import { SAMPLES, fitText } from './draw.js';
import { txt, pic, box, ico, stack, LABEL, BODY, TITLE, SERIF, handleLine, counter, swipe, footer } from './tpl-kit.js';
import { COLLAGES, COLLAGE_CAROUSELS, collageLook } from './collages.js';
import { KIT_COLLAGES } from './collage-kit.js';
import { KIT_TEMPLATES, KIT_CAROUSELS } from './niches.js';
import { hexToOklch, oklchToHex } from '../color.js';
import { brandLook, placeLogo, fitLogo } from './brand.js';

export const TEMPLATE_CATS = [
  { id: 'all', label: 'All' },
  { id: 'photo', label: 'Photo' },
  { id: 'text', label: 'Text' },
  { id: 'promo', label: 'Promo' },
  { id: 'event', label: 'Event' },
  { id: 'quote', label: 'Quote' },
  { id: 'story', label: 'Story' },
];

// ---------------------------------------------------------------- theme

/** Relative luminance of a hex color (0 black, 1 white). */
export function luminance(hex) {
  const n = parseInt(String(hex).replace('#', '').slice(0, 6), 16) || 0;
  const c = [n >> 16, (n >> 8) & 255, n & 255].map((v) => {
    const x = v / 255;
    return x <= 0.04045 ? x / 12.92 : ((x + 0.055) / 1.055) ** 2.4;
  });
  return 0.2126 * c[0] + 0.7152 * c[1] + 0.0722 * c[2];
}

/** Black or white, whichever reads better on a color. */
export const inkOn = (hex) => (luminance(hex) > 0.36 ? '#15151a' : '#ffffff');

/**
 * How a background looks, for picking text colors: `dark` when white text reads better on it
 * (from its average brightness, given its pixels), and an accent color from its own palette,
 * made light enough on dark backgrounds and deep enough on light ones.
 */
export function bgLook(state, px) {
  let sum = 0;
  let n = 0;
  if (px) {
    for (let i = 0; i < px.length; i += 4) {
      sum += luminance(`#${[px[i], px[i + 1], px[i + 2]].map((v) => v.toString(16).padStart(2, '0')).join('')}`);
      n++;
    }
  }
  const lum = n ? sum / n : 0.5;
  const dark = lum < 0.3;
  let best = null;
  let score = 0.045;
  for (const st of state?.gradient?.stops || []) {
    const [L, C] = hexToOklch(st.color);
    const sc = C * (1 - Math.abs(L - 0.62));
    if (sc > score) {
      score = sc;
      best = st.color;
    }
  }
  let accent = '';
  if (best) {
    const [L, C, h] = hexToOklch(best);
    accent = oklchToHex(dark ? Math.max(0.78, L) : Math.min(0.52, L), Math.max(0.12, Math.min(0.2, C * 1.2)), h);
  }
  return { dark, lum, accent };
}

/**
 * What a template needs to know about the page: its size and shape, a unit (1 at 1080 px on the
 * shorter side), margins that keep clear of the app's own buttons, and colors that suit the
 * background (dark backgrounds get white text). `collage` is the page's collage look (spacing,
 * corners, margin) and `palette` the background's own colors.
 */
export function makeTheme(W, H, { dark = false, accent = '', safe = null, seed = 0, brand = BRAND_DEFAULTS, page = 1, pages = 1, bgPx = null, collage = null, palette = null } = {}) {
  const cls = aspectClass(W, H);
  const u = Math.min(W, H) / 1080;
  const m = Math.round(Math.min(W, H) * 0.08);
  // Your brand kit (when it is on): your main color first, your fonts, your logo.
  const kit = brandLook(brand);
  const acc = kit.accent || accent || (dark ? '#ffd66b' : '#3050ff');
  return {
    W, H, cls, u, m, dark, seed, bgPx, collage, palette, ownAccent: !!(kit.accent || accent),
    mapFont: kit.mapFont, logo: kit.logo, ownName: kit.ownName,
    tall: cls === 'tall', wide: cls === 'wide', square: cls === 'square', portrait: cls === 'portrait',
    ink: dark ? '#ffffff' : '#15151a',
    muted: dark ? '#dcdce6' : '#4b4b57',
    faint: dark ? '#ffffff' : '#15151a',
    card: '#ffffff',
    cardInk: '#15151a',
    cardMuted: '#5a5a66',
    accent: acc,
    onAccent: inkOn(acc),
    top: safe ? Math.max(m, safe.top) : m,
    bottom: H - (safe ? Math.max(m, safe.bottom) : m),
    right: W - (safe?.right ? Math.max(m, safe.right) : m),
    tokens: { page, pages, brand },
    sample: (k = 0) => `sample:${SAMPLES[(seed + k) % SAMPLES.length]}`,
  };
}

// ---------------------------------------------------------------- single-page templates

export const TEMPLATES = [
  {
    id: 'photo-card', name: 'Photo card', cat: 'photo', bgs: ['soft-pastel', 'cloud-dancer', 'peach-mesh', 'mint-fog'],
    build(T) {
      const { W, H, m, u } = T;
      if (T.wide || T.square) {
        const pw = W * (T.wide ? 0.42 : 0.46);
        const photo = pic(T, 'photo', { x: m, y: m, w: pw, h: H - 2 * m, radius: 30, shadow: 0.5 });
        const x = m + pw + m;
        const w = W - x - m;
        const label = txt(T, 'label', 'New collection', { ...LABEL, x, w, color: T.muted });
        const title = txt(T, 'title', 'Made for slow mornings', { ...TITLE, size: T.wide ? 88 : 74, x, w });
        const body = txt(T, 'body', 'A short line about your photo, your product or your story.', { ...BODY, size: 30, x, w, color: T.muted });
        stack([label, title, body], { middle: H / 2, gaps: [24 * u, 26 * u] });
        return [photo, label, title, body];
      }
      const pw = T.tall ? W - 2 * m : W * 0.76;
      const ph = T.tall ? pw * 1.04 : pw * 0.96;
      const photo = pic(T, 'photo', { x: (W - pw) / 2, y: 0, w: pw, h: ph, radius: 34, shadow: 0.55 });
      const title = txt(T, 'title', 'Made for slow mornings', { ...TITLE, size: T.tall ? 80 : 68, align: 'center', lh: 1.04 });
      const body = txt(T, 'body', 'A short line about your photo, your product or your story.', { ...BODY, size: 32, align: 'center', color: T.muted, x: W * 0.14, w: W * 0.72 });
      const g = stack([photo, title, body], { middle: (T.top + T.bottom) / 2, gaps: [58 * u, 22 * u] });
      void g;
      return [photo, title, body];
    },
  },
  {
    id: 'full-bleed', name: 'Full bleed', cat: 'photo', bgs: ['midnight-mesh', 'true-black'],
    build(T) {
      const { W, H, m, u } = T;
      const photo = pic(T, 'photo', { x: 0, y: 0, w: W, h: H, k: 2 });
      const scrim = box(T, 'scrim', { x: 0, y: H * 0.38, w: W, h: H * 0.62, fill: '#000000', fill2: '#000000', alpha1: 0, alpha2: 0.78 });
      const handle = handleLine(T, { top: T.top, color: '#ffffff', x: m });
      const w = T.wide ? W * 0.6 : W - 2 * m;
      const body = txt(T, 'body', 'Tell people what this is about in a line or two.', { ...BODY, size: 32, color: '#ffffff', opacity: 0.86, w, bottom: T.bottom });
      const title = txt(T, 'title', 'Golden hour in the city', { ...TITLE, size: T.wide ? 96 : 100, color: '#ffffff', w, bottom: body.y - 24 * u });
      return [photo, scrim, handle, title, body];
    },
  },
  {
    id: 'polaroid', name: 'Polaroid', cat: 'photo', bgs: ['sketchbook', 'peach-mesh', 'cloud-dancer', 'graph-paper'],
    build(T) {
      const { W, H, u } = T;
      const cw = T.wide ? H * 0.72 : T.tall ? W * 0.78 : W * 0.66;
      const ph = cw * 0.94;
      const pad = cw * 0.06;
      const ch = pad + ph + cw * 0.26;
      const cx = T.wide ? W * 0.34 : W / 2;
      const cy = T.wide ? H / 2 : (T.top + T.bottom) / 2 - (T.tall ? 40 * u : 0);
      const rot = -3.5;
      const card = box(T, 'card', { x: cx - cw / 2, y: cy - ch / 2, w: cw, h: ch, fill: '#fbfaf6', shadow: 0.6, rot, radius: 6 });
      // The photo sits in the card's top part; turning both around the card's center keeps it there.
      const photo = pic(T, 'photo', { x: cx - cw / 2 + pad, y: cy - ch / 2 + pad, w: cw - pad * 2, h: ph - pad, k: 1 });
      const cap = txt(T, 'caption', 'summer, 2026', { font: 'caveat', size: 64, weight: 600, color: '#26262c', align: 'center', x: cx - cw / 2, w: cw });
      cap.y = cy - ch / 2 + pad + ph + (cw * 0.26 - pad - cap.h) / 2;
      // Turn the photo and caption with the card.
      const turn = (el) => {
        const a = (rot * Math.PI) / 180;
        const ex = el.x + el.w / 2 - cx;
        const ey = el.y + el.h / 2 - cy;
        el.x = cx + ex * Math.cos(a) - ey * Math.sin(a) - el.w / 2;
        el.y = cy + ex * Math.sin(a) + ey * Math.cos(a) - el.h / 2;
        el.rot = rot;
      };
      turn(photo);
      turn(cap);
      const out = [card, photo, cap];
      if (T.wide) {
        const x = W * 0.62;
        const title = txt(T, 'title', 'Little moments', { font: 'caveat', size: 110, weight: 700, x, w: W - x - T.m, lh: 0.95 });
        const body = txt(T, 'body', 'A few favorites from this week.', { ...BODY, x, w: W - x - T.m, color: T.muted });
        stack([title, body], { middle: H / 2, gaps: [20 * u] });
        out.push(title, body);
      }
      return out;
    },
  },
  {
    id: 'arch', name: 'Arch window', cat: 'photo', bgs: ['aura-terracotta', 'aura-golden-hour', 'champagne-drape', 'quiet-gold'],
    build(T) {
      const { W, H, m, u } = T;
      if (T.wide) {
        const aw = H * 0.62;
        const photo = pic(T, 'photo', { shape: 'arch', x: W * 0.62, y: m, w: aw, h: H - 2 * m, k: 3 });
        const w = W * 0.5;
        const label = txt(T, 'label', 'Spring edit', { ...LABEL, color: T.muted, x: m, w });
        const title = txt(T, 'title', 'Soft light, slow days', { ...SERIF, size: 104, x: m, w });
        const body = txt(T, 'body', 'Pieces made to be lived in.', { ...BODY, x: m, w, color: T.muted });
        stack([label, title, body], { middle: H / 2, gaps: [22 * u, 24 * u] });
        return [photo, label, title, body];
      }
      const aw = T.tall ? W * 0.7 : T.square ? W * 0.44 : W * 0.6;
      const ah = T.tall ? aw * 1.35 : T.square ? aw * 1.2 : aw * 1.2;
      const label = txt(T, 'label', 'Spring edit', { ...LABEL, color: T.muted, align: 'center' });
      const photo = pic(T, 'photo', { shape: 'arch', x: (W - aw) / 2, y: 0, w: aw, h: ah, k: 3 });
      const title = txt(T, 'title', 'Soft light, slow days', { ...SERIF, size: T.square ? 76 : 92, align: 'center', x: W * 0.1, w: W * 0.8 });
      const body = txt(T, 'body', 'Pieces made to be lived in.', { ...BODY, size: 32, align: 'center', color: T.muted });
      stack([label, photo, title, body], { middle: (T.top + T.bottom) / 2, gaps: [34 * u, 44 * u, 18 * u] });
      return [photo, label, title, body];
    },
  },
  {
    id: 'portrait', name: 'Portrait', cat: 'photo', bgs: ['aura-cotton-candy', 'soft-pastel', 'aura-sakura', 'aura-arctic'],
    build(T) {
      const { W, H, u } = T;
      const d = T.wide ? H * 0.58 : T.square ? W * 0.4 : W * 0.54;
      const ring = box(T, 'ring', { kind: 'ellipse', fill: 'none', stroke: 3, strokeColor: T.ink, opacity: 0.55, w: d + 44 * u, h: d + 44 * u });
      const photo = pic(T, 'photo', { shape: 'circle', w: d, h: d, k: 4 });
      const label = txt(T, 'label', 'Meet the team', { ...LABEL, color: T.muted, align: T.wide ? 'left' : 'center' });
      const title = txt(T, 'title', 'Alex Morgan', { ...SERIF, size: T.square ? 84 : 96, align: T.wide ? 'left' : 'center' });
      const body = txt(T, 'body', 'Head of design · 6 years with us', { ...BODY, size: 32, color: T.muted, align: T.wide ? 'left' : 'center' });
      if (T.wide) {
        photo.x = T.m + 22 * u;
        photo.y = (H - d) / 2;
        const x = photo.x + d + T.m * 1.3;
        [label, title, body].forEach((el) => {
          el.x = x;
          el.w = W - x - T.m;
          fitText(el, T.tokens);
        });
        stack([label, title, body], { middle: H / 2, gaps: [20 * u, 16 * u] });
      } else {
        photo.x = (W - d) / 2;
        stack([photo, label, title, body], { middle: (T.top + T.bottom) / 2, gaps: [70 * u, 20 * u, 16 * u] });
      }
      ring.x = photo.x - 22 * u;
      ring.y = photo.y - 22 * u;
      return [ring, photo, label, title, body];
    },
  },
  {
    id: 'split', name: 'Split', cat: 'photo', bgs: ['studio-gray', 'mint-fog', 'cloud-dancer', 'slide-deck'],
    build(T) {
      const { W, H, m, u } = T;
      if (T.wide || T.square) {
        const photo = pic(T, 'photo', { x: 0, y: 0, w: W / 2, h: H, k: 5 });
        const x = W / 2 + m;
        const w = W / 2 - m * 2;
        const label = txt(T, 'label', 'Behind the scenes', { ...LABEL, x, w, color: T.accent });
        const title = txt(T, 'title', 'How we make every piece by hand', { ...TITLE, size: T.wide ? 72 : 64, x, w, lh: 1.02 });
        const body = txt(T, 'body', 'From the first sketch to the final stitch, a look inside our studio.', { ...BODY, size: 28, x, w, color: T.muted });
        stack([label, title, body], { middle: H / 2, gaps: [22 * u, 26 * u] });
        return [photo, label, title, body];
      }
      const ph = H * (T.tall ? 0.56 : 0.54);
      const photo = pic(T, 'photo', { x: 0, y: 0, w: W, h: ph, k: 5 });
      const label = txt(T, 'label', 'Behind the scenes', { ...LABEL, color: T.accent });
      const title = txt(T, 'title', 'How we make every piece by hand', { ...TITLE, size: T.tall ? 84 : 70, lh: 1.02 });
      const body = txt(T, 'body', 'From the first sketch to the final stitch, a look inside our studio.', { ...BODY, size: 32, color: T.muted });
      stack([label, title, body], { middle: (ph + T.bottom) / 2, gaps: [22 * u, 26 * u] });
      return [photo, label, title, body];
    },
  },
  {
    id: 'big-quote', name: 'Big quote', cat: 'quote', bgs: ['velvet-dusk', 'aura-sapphire', 'lau', 'midnight-blue'],
    build(T) {
      const { W, H, m, u } = T;
      const w = T.wide ? W * 0.7 : W - 2 * m;
      const x = T.wide ? (W - w) / 2 : m;
      const mark = txt(T, 'mark', '“', { font: 'dmserif', size: T.wide ? 260 : 300, color: T.accent, lh: 0.8, x, w, align: T.wide ? 'center' : 'left' });
      const quote = txt(T, 'quote', 'Simplicity is the ultimate sophistication.', { ...SERIF, size: T.wide ? 84 : T.square ? 82 : 96, lh: 1.08, x, w, align: T.wide ? 'center' : 'left' });
      const line = box(T, 'rule', { w: 64 * u, h: 4 * u, fill: T.accent });
      const who = txt(T, 'author', 'Leonardo da Vinci', { ...LABEL, size: 26, x, w, color: T.muted, align: T.wide ? 'center' : 'left' });
      stack([mark, quote, line, who], { middle: (T.top + T.bottom) / 2, gaps: [0, 50 * u, 26 * u] });
      line.x = T.wide ? (W - line.w) / 2 : x;
      return [mark, quote, line, who];
    },
  },
  {
    id: 'announce', name: 'Announcement', cat: 'promo', bgs: ['aura-nova', 'sunset-pop', 'aura-iris-halo', 'candy-swirl'],
    build(T) {
      const { W, u } = T;
      const center = !T.wide;
      const al = center ? 'center' : 'left';
      const pill = txt(T, 'tag', 'New', { ...LABEL, size: 28, bgMode: 'box', bg: T.accent, color: T.onAccent, bgRadius: 1, bgPad: 0.7, hug: true, align: 'center', ...(center ? { cx: W / 2 } : { x: T.m }) });
      const title = txt(T, 'title', 'Something big is coming', { font: 'unbounded', weight: 800, size: T.wide ? 92 : T.tall ? 112 : 100, lh: 1.02, spacing: -0.02, align: al, w: T.wide ? W * 0.72 : W - 2 * T.m });
      const body = txt(T, 'body', 'Mark your calendar: we launch on May 12.', { ...BODY, size: 34, align: al, color: T.muted, w: T.wide ? W * 0.6 : W - 2 * T.m });
      const cta = txt(T, 'cta', 'Link in bio', { size: 30, weight: 700, bgMode: 'box', bg: T.ink, color: T.dark ? '#15151a' : '#ffffff', bgRadius: 1, bgPad: 0.75, hug: true, align: 'center', ...(center ? { cx: W / 2 } : { x: T.m }) });
      stack([pill, title, body, cta], { middle: (T.top + T.bottom) / 2, gaps: [44 * u, 30 * u, 56 * u] });
      return [pill, title, body, cta];
    },
  },
  {
    id: 'sale', name: 'Sale', cat: 'promo', pro: true, bgs: ['aura-crimson-veil', 'candy-swirl', 'sunset-pop', 'aura-golden-hour'],
    build(T) {
      const { W, H, m, u } = T;
      const d = T.wide ? H * 0.62 : T.square ? W * 0.4 : W * 0.56;
      const photo = pic(T, 'photo', { shape: 'circle', w: d, h: d, k: 7, shadow: 0.5 });
      const bs = d * 0.42;
      const burst = box(T, 'badge', { kind: 'burst', fill: T.accent, w: bs, h: bs, rot: 12 });
      const badge = txt(T, 'badge-text', 'Only\nthis week', { size: 26, weight: 800, upper: true, lh: 1.05, align: 'center', color: T.onAccent, rot: 12, w: bs * 0.8 });
      const big = txt(T, 'title', '50% off', { font: 'anton', weight: 400, size: T.wide ? 170 : 200, lh: 0.95, upper: true, align: T.wide ? 'left' : 'center' });
      const body = txt(T, 'body', 'Everything in the summer collection.', { ...BODY, size: 34, color: T.muted, align: T.wide ? 'left' : 'center' });
      const cta = txt(T, 'cta', 'Shop now', { size: 30, weight: 700, bgMode: 'box', bg: T.ink, color: T.dark ? '#15151a' : '#ffffff', bgRadius: 1, bgPad: 0.75, hug: true, align: 'center', cx: W / 2 });
      if (T.wide) {
        photo.x = W - m - d;
        photo.y = (H - d) / 2;
        [big, body].forEach((el) => {
          el.x = m;
          el.w = W * 0.5;
          fitText(el, T.tokens);
        });
        cta.x = m;
        stack([big, body, cta], { middle: H / 2, gaps: [16 * u, 40 * u] });
      } else {
        photo.x = (W - d) / 2;
        stack([photo, big, body, cta], { middle: (T.top + T.bottom) / 2, gaps: [44 * u, 10 * u, 44 * u] });
      }
      burst.x = photo.x + d - bs * 0.72;
      burst.y = photo.y - bs * 0.12;
      badge.x = burst.x + (bs - badge.w) / 2;
      badge.y = burst.y + (bs - badge.h) / 2;
      return [photo, burst, badge, big, body, cta];
    },
  },
  {
    id: 'event', name: 'Event', cat: 'event', bgs: ['aura-phantom-arc', 'midnight-blue', 'aura-eclipse-bloom', 'orbit-lines'],
    build(T) {
      const { W, H, m, u } = T;
      const w = T.wide ? W * 0.55 : W - 2 * m;
      const month = txt(T, 'month', 'June', { ...LABEL, size: 34, color: T.accent, w });
      const day = txt(T, 'day', '14', { font: 'unbounded', weight: 800, size: T.wide ? 200 : 260, lh: 0.9, w, spacing: -0.04 });
      const title = txt(T, 'title', 'Summer rooftop sessions', { ...TITLE, size: T.wide ? 72 : 84, w, lh: 1.02 });
      const rule = box(T, 'rule', { x: m, w, h: Math.max(2, 2 * u), fill: T.ink, opacity: 0.35 });
      const time = txt(T, 'time', '7 PM – late', { ...BODY, size: 32, weight: 500, x: m + 56 * u, w: w - 56 * u });
      const place = txt(T, 'place', 'The Glasshouse, 12 Harbor Street', { ...BODY, size: 32, weight: 500, x: m + 56 * u, w: w - 56 * u });
      const g = stack([month, day, title, rule, time, place], { middle: (T.top + T.bottom) / 2, gaps: [8 * u, 34 * u, 40 * u, 36 * u, 18 * u] });
      void g;
      const i1 = ico(T, 'icon-time', 'clock', { x: m, cy: time.y + time.h / 2, size: 36, color: T.accent });
      const i2 = ico(T, 'icon-place', 'pin', { x: m, cy: place.y + place.h / 2, size: 36, color: T.accent });
      const out = [month, day, title, rule, i1, time, i2, place];
      if (T.wide) out.unshift(pic(T, 'photo', { x: W * 0.64, y: m, w: W * 0.36 - m, h: H - 2 * m, radius: 30, k: 2 }));
      return out;
    },
  },
  {
    id: 'magazine', name: 'Magazine cover', cat: 'photo', pro: true, bgs: ['studio-gray', 'true-black'],
    build(T) {
      const { W, H, m, u } = T;
      const photo = pic(T, 'photo', { x: 0, y: 0, w: W, h: H, k: 6 });
      const scrim = box(T, 'scrim', { x: 0, y: 0, w: W, h: H * 0.34, fill: '#000000', fill2: '#000000', alpha1: 0.55, alpha2: 0 });
      const scrim2 = box(T, 'scrim2', { x: 0, y: H * 0.55, w: W, h: H * 0.45, fill: '#000000', fill2: '#000000', alpha1: 0, alpha2: 0.6 });
      const mast = txt(T, 'masthead', 'Journal', { font: 'fraunces', weight: 800, size: T.wide ? 190 : 250, lh: 0.9, color: '#ffffff', align: 'center', spacing: -0.04, top: T.top - 20 * u, x: 0, w: W });
      const issue = txt(T, 'issue', 'Issue 07 · Summer', { ...LABEL, size: 24, color: '#ffffff', align: 'center', top: mast.y + mast.h + 8 * u, x: 0, w: W });
      const w = T.wide ? W * 0.5 : W * 0.62;
      const lines = txt(T, 'body', 'The art of doing less\nCities after dark\n12 places worth the trip', { ...BODY, size: 32, weight: 600, lh: 1.5, color: '#ffffff', w, bottom: T.bottom });
      const head = txt(T, 'title', 'The quiet issue', { font: 'fraunces', weight: 700, italic: true, size: 84, lh: 1.0, color: '#ffffff', w, bottom: lines.y - 26 * u });
      return [photo, scrim, scrim2, mast, issue, head, lines];
    },
  },
  {
    id: 'collage-2', name: 'Then and now', cat: 'collage', photos: 2, look: { gap: 18, radius: 24 }, adjust: ['gap', 'radius'], bgs: ['cloud-dancer', 'studio-gray', 'olive-grove', 'soft-horizon'],
    build(T) {
      const { W, H, m, u } = T;
      const L = collageLook(T, this.look);
      const g = L.g;
      const title = txt(T, 'title', 'Then & now', { ...SERIF, size: T.wide ? 84 : 96, align: 'center', top: T.top });
      const handle = handleLine(T, { align: 'center', bottom: T.bottom });
      const top = title.y + title.h + 44 * u;
      const bottom = handle.y - 40 * u;
      const hh = bottom - top;
      let a;
      let b;
      if (T.tall) {
        a = pic(T, 'photo', { x: m, y: top, w: W - 2 * m, h: (hh - g) / 2, radius: L.r, k: 0 });
        b = pic(T, 'photo2', { x: m, y: top + (hh + g) / 2, w: W - 2 * m, h: (hh - g) / 2, radius: L.r, k: 1 });
      } else {
        const w = (W - 2 * m - g) / 2;
        a = pic(T, 'photo', { x: m, y: top, w, h: hh, radius: L.r, k: 0 });
        b = pic(T, 'photo2', { x: m + w + g, y: top, w, h: hh, radius: L.r, k: 1 });
      }
      return [title, a, b, handle];
    },
  },
  {
    id: 'collage-3', name: 'Travel diary', cat: 'collage', photos: 3, look: { gap: 16, radius: 20 }, adjust: ['gap', 'radius'], bgs: ['champagne-drape', 'cloud-dancer', 'quiet-gold', 'peach-mesh'],
    build(T) {
      const { W, H, m, u } = T;
      const L = collageLook(T, this.look);
      const g = L.g;
      const title = txt(T, 'title', 'Weekend in Lisbon', { ...SERIF, size: T.wide ? 72 : 84, align: T.wide ? 'left' : 'center', ...(T.wide ? { x: m, w: W * 0.3 } : {}) });
      let ph = [];
      if (T.wide) {
        const x = W * 0.36;
        const w = W - x - m;
        const big = (w - g) * 0.6;
        const small = w - g - big;
        ph = [
          pic(T, 'photo', { x, y: m, w: big, h: H - 2 * m, radius: L.r, k: 3 }),
          pic(T, 'photo2', { x: x + big + g, y: m, w: small, h: (H - 2 * m - g) / 2, radius: L.r, k: 0 }),
          pic(T, 'photo3', { x: x + big + g, y: m + (H - 2 * m + g) / 2, w: small, h: (H - 2 * m - g) / 2, radius: L.r, k: 8 }),
        ];
        const sub = txt(T, 'body', 'Three days of light, tiles and pastéis.', { ...BODY, size: 28, x: m, w: W * 0.28, color: T.muted });
        stack([title, sub], { middle: H / 2, gaps: [20 * u] });
        return [...ph, title, sub];
      }
      title.y = T.top;
      const top = title.y + title.h + 40 * u;
      const bottom = T.bottom;
      const hh = bottom - top;
      const w = W - 2 * m;
      const bigH = (hh - g) * 0.6;
      const sw = (w - g) / 2;
      ph = [
        pic(T, 'photo', { x: m, y: top, w, h: bigH, radius: L.r, k: 3 }),
        pic(T, 'photo2', { x: m, y: top + bigH + g, w: sw, h: hh - bigH - g, radius: L.r, k: 0 }),
        pic(T, 'photo3', { x: m + sw + g, y: top + bigH + g, w: sw, h: hh - bigH - g, radius: L.r, k: 8 }),
      ];
      return [title, ...ph];
    },
  },
  {
    id: 'grid-4', name: 'Photo dump', cat: 'collage', photos: 4, look: { gap: 10 }, bgs: ['true-black', 'studio-backdrop', 'cloud-dancer'],
    build(T) {
      const { W, H } = T;
      const L = collageLook(T, this.look);
      const g = L.g;
      const top = L.p;
      const bottom = H - L.p;
      const w = (W - 2 * L.p - g) / 2;
      const hh = (bottom - top - g) / 2;
      const ph = [0, 1, 2, 3].map((i) => pic(T, i ? `photo${i + 1}` : 'photo', { x: L.p + (i % 2) * (w + g), y: top + Math.floor(i / 2) * (hh + g), w, h: hh, radius: L.r, k: i * 3 }));
      const label = txt(T, 'title', 'Photo dump', { font: 'caveat', weight: 700, size: 76, bgMode: 'box', bg: '#ffffff', color: '#15151a', bgRadius: 0.5, bgPad: 0.45, hug: true, align: 'center', cx: W / 2, middle: (top + bottom) / 2, rot: -4 });
      return [...ph, label];
    },
  },
  {
    id: 'minimal', name: 'Minimal title', cat: 'text', bgs: ['grain-orb', 'aura-iris-halo', 'friday', 'aura-splitlight'],
    build(T) {
      const { W, u } = T;
      const label = txt(T, 'label', 'Chapter one', { ...LABEL, color: T.muted, align: 'center' });
      const title = txt(T, 'title', 'Begin again', { ...SERIF, font: 'instrument', size: T.wide ? 150 : 170, align: 'center', lh: 0.95 });
      const rule = box(T, 'rule', { w: 80 * u, h: 3 * u, fill: T.ink, opacity: 0.6 });
      const foot = handleLine(T, { align: 'center', bottom: T.bottom });
      stack([label, title, rule], { middle: (T.top + T.bottom) / 2, gaps: [28 * u, 44 * u] });
      rule.x = (W - rule.w) / 2;
      return [label, title, rule, foot];
    },
  },
  {
    id: 'glass', name: 'Glass card', cat: 'text', bgs: ['aura-aurora-mesh', 'frosted-orbs', 'aura-galactic-bloom', 'moonstone-flow'],
    build(T) {
      const { W, H, m, u } = T;
      const cw = T.wide ? W * 0.56 : W - 2 * m;
      const x = (W - cw) / 2;
      const pad = 64 * u;
      const label = txt(T, 'label', 'Weekly note', { ...LABEL, color: T.ink, x: x + pad, w: cw - 2 * pad });
      const title = txt(T, 'title', 'Less, but better', { ...TITLE, size: T.wide ? 84 : 96, color: T.ink, x: x + pad, w: cw - 2 * pad });
      const body = txt(T, 'body', 'Good design is as little design as possible. Concentrate on the essential.', { ...BODY, size: 32, color: T.ink, opacity: 0.86, x: x + pad, w: cw - 2 * pad });
      const handle = handleLine(T, { color: T.ink, x: x + pad, w: cw - 2 * pad });
      const inner = [label, title, body, handle];
      const hIn = inner.reduce((s, el) => s + el.h, 0) + (22 + 26 + 48) * u;
      const ch = hIn + pad * 2;
      const cy = T.wide ? H / 2 : (T.top + T.bottom) / 2;
      const card = box(T, 'card', { x, y: cy - ch / 2, w: cw, h: ch, fill: '#ffffff', alpha1: 0.16, radius: 44, shadow: 0.4 });
      const edge = box(T, 'card-edge', { x, y: cy - ch / 2, w: cw, h: ch, fill: 'none', stroke: 2, strokeColor: '#ffffff', radius: 44, opacity: 0.45 });
      stack(inner, { top: card.y + pad, gaps: [22 * u, 26 * u, 48 * u] });
      return [card, edge, ...inner];
    },
  },
  {
    id: 'testimonial', name: 'Review', cat: 'quote', bgs: ['soft-horizon', 'mint-fog', 'aura-arctic', 'cloud-dancer'],
    build(T) {
      const { W, u } = T;
      const w = T.wide ? W * 0.7 : W - 2 * T.m;
      const x = (W - w) / 2;
      const stars = [0, 1, 2, 3, 4].map((i) => ico(T, `star${i + 1}`, 'star', { filled: true, color: T.accent, size: 50, x: W / 2 + (i - 2.5) * 58 * u + 4 * u, y: 0 }));
      const quote = txt(T, 'quote', '“The best purchase I made this year. It feels like it was made just for me.”', { ...SERIF, font: 'fraunces', weight: 500, size: T.wide ? 64 : 72, lh: 1.14, align: 'center', x, w });
      const d = 104 * u;
      const avatar = pic(T, 'photo', { shape: 'circle', w: d, h: d, k: 11 });
      const name = txt(T, 'name', 'Maya Chen', { size: 32, weight: 700, align: 'center', x, w });
      const role = txt(T, 'role', 'Verified buyer', { ...BODY, size: 26, color: T.muted, align: 'center', x, w });
      const starRow = { h: 50 * u, y: 0 };
      stack([starRow, quote, avatar, name, role], { middle: (T.top + T.bottom) / 2, gaps: [44 * u, 54 * u, 18 * u, 4 * u] });
      stars.forEach((s) => (s.y = starRow.y));
      avatar.x = (W - d) / 2;
      return [...stars, quote, avatar, name, role];
    },
  },
  {
    id: 'before-after', name: 'Before / after', cat: 'collage', photos: 2, pro: true, look: { gap: 8 }, bgs: ['studio-backdrop', 'true-black', 'studio-gray'],
    build(T) {
      const { W, H } = T;
      const L = collageLook(T, this.look);
      const g = L.g;
      const p = L.p;
      const vertical = T.tall;
      const a = pic(T, 'photo', vertical ? { x: p, y: p, w: W - 2 * p, h: (H - 2 * p - g) / 2, radius: L.r, k: 9 } : { x: p, y: p, w: (W - 2 * p - g) / 2, h: H - 2 * p, radius: L.r, k: 9 });
      const b = pic(T, 'photo2', vertical ? { x: p, y: (H + g) / 2, w: W - 2 * p, h: (H - 2 * p - g) / 2, radius: L.r, k: 1 } : { x: (W + g) / 2, y: p, w: (W - 2 * p - g) / 2, h: H - 2 * p, radius: L.r, k: 1 });
      a.bw = true;
      const pill = (role, text, x, y) => txt(T, role, text, { ...LABEL, size: 26, bgMode: 'box', bg: '#ffffff', color: '#15151a', bgRadius: 1, bgPad: 0.7, hug: true, x, top: y });
      const m = T.m;
      const la = pill('label', 'Before', m, vertical ? T.top : m);
      const lb = pill('label2', 'After', vertical ? m : (W + g) / 2 + m, vertical ? (H + g) / 2 + m : m);
      return [a, b, la, lb];
    },
  },
  {
    id: 'product', name: 'Product', cat: 'promo', bgs: ['soft-horizon', 'peach-mesh', 'studio-gray', 'aura-sunrise'],
    build(T) {
      const { W, H, m, u } = T;
      const pw = T.wide ? H * 0.8 : T.square ? W * 0.5 : W * 0.7;
      const photo = pic(T, 'photo', { w: pw, h: pw, radius: 40, shadow: 0.7, k: 6 });
      const name = txt(T, 'title', 'The Everyday Tote', { ...SERIF, size: T.wide ? 88 : 80, align: T.wide ? 'left' : 'center' });
      const body = txt(T, 'body', 'Recycled canvas · Made in Portugal', { ...BODY, size: 30, color: T.muted, align: T.wide ? 'left' : 'center' });
      const price = txt(T, 'price', '$48', { size: 36, weight: 800, bgMode: 'box', bg: T.accent, color: T.onAccent, bgRadius: 1, bgPad: 0.6, hug: true, align: 'center', cx: W / 2 });
      if (T.wide) {
        photo.x = W - m - pw;
        photo.y = (H - pw) / 2;
        [name, body].forEach((el) => {
          el.x = m;
          el.w = W * 0.46;
          fitText(el, T.tokens);
        });
        price.x = m;
        stack([name, body, price], { middle: H / 2, gaps: [18 * u, 40 * u] });
      } else {
        photo.x = (W - pw) / 2;
        stack([photo, name, body, price], { middle: (T.top + T.bottom) / 2, gaps: [60 * u, 14 * u, 40 * u] });
      }
      return [photo, name, body, price];
    },
  },
  {
    id: 'big-number', name: 'Big number', cat: 'text', bgs: ['aura-sapphire', 'blueprint-lines', 'midnight-blue', 'slide-deck'],
    build(T) {
      const { W, u } = T;
      const w = T.wide ? W * 0.7 : W - 2 * T.m;
      const x = T.wide ? T.m : T.m;
      const label = txt(T, 'label', 'Did you know?', { ...LABEL, color: T.muted, x, w });
      const num = txt(T, 'num', '87%', { font: 'unbounded', weight: 800, size: T.wide ? 260 : 300, lh: 0.9, color: T.accent, spacing: -0.05, x, w });
      const body = txt(T, 'body', 'of people remember what they see far better than what they read.', { ...TITLE, size: T.wide ? 54 : 60, weight: 600, lh: 1.12, spacing: -0.01, x, w });
      const src = txt(T, 'source', 'Source: your research, 2026', { ...BODY, size: 24, color: T.muted, x, w, bottom: T.bottom });
      stack([label, num, body], { middle: (T.top + T.bottom) / 2 - 20 * u, gaps: [22 * u, 34 * u] });
      return [label, num, body, src];
    },
  },
  {
    id: 'checklist', name: 'Checklist', cat: 'text', bgs: ['slide-deck', 'cloud-dancer', 'mint-fog', 'aura-arctic'],
    build(T) {
      const { W, u } = T;
      const w = T.wide ? W * 0.75 : W - 2 * T.m;
      const x = T.m;
      const title = txt(T, 'title', 'Before you post', { ...TITLE, size: T.wide ? 84 : 96, x, w });
      const items = ['Write a hook in the first line', 'Add a clear call to action', 'Post when your audience is online', 'Reply to comments in the first hour'];
      const rows = items.map((s, i) => txt(T, `item${i + 1}`, s, { ...BODY, size: 38, weight: 500, x: x + 74 * u, w: w - 74 * u }));
      stack([title, ...rows], { middle: (T.top + T.bottom) / 2, gaps: [64 * u, 34 * u] });
      const checks = rows.map((r, i) => ico(T, `check${i + 1}`, 'checkCircle', { x, y: r.y, size: 48, color: T.accent }));
      return [title, ...checks, ...rows];
    },
  },
  {
    id: 'links', name: 'Links', cat: 'story', bgs: ['aura-sakura', 'aura-cotton-candy', 'soft-pastel', 'aura-oil-spill'],
    build(T) {
      const { W, u } = T;
      const d = (T.wide ? 180 : 220) * u;
      const avatar = pic(T, 'photo', { shape: 'circle', w: d, h: d, k: 10, border: 6, borderColor: '#ffffff' });
      const name = txt(T, 'name', '{name}', { size: 56, weight: 800, align: 'center', spacing: -0.02 });
      const handle = handleLine(T, { align: 'center', color: T.muted, size: 30 });
      const bw = Math.min(W - 2 * T.m, 760 * u);
      const labels = ['Shop the new collection', 'Read the blog', 'Book a call'];
      const btns = labels.map((s, i) => txt(T, `link${i + 1}`, s, { size: 32, weight: 700, align: 'center', bgMode: 'box', bg: '#ffffff', color: '#15151a', bgRadius: 1, bgPad: 0.8, x: (W - bw) / 2, w: bw }));
      stack([avatar, name, handle, ...btns], { middle: (T.top + T.bottom) / 2, gaps: [34 * u, 6 * u, 60 * u, 26 * u] });
      avatar.x = (W - d) / 2;
      return [avatar, name, handle, ...btns];
    },
  },
  {
    id: 'new-post', name: 'New post', cat: 'story', bgs: ['aura-cosmic-dust', 'aura-galactic-bloom', 'midnight-mesh', 'velvet-dusk'],
    build(T) {
      const { W, H, u } = T;
      const pw = T.wide ? H * 0.62 : W * (T.tall ? 0.68 : 0.5);
      const ph = pw * 1.25;
      const cx = T.wide ? W * 0.66 : W / 2;
      const cy = T.wide ? H / 2 : (T.top + T.bottom) / 2 + 30 * u;
      const photo = pic(T, 'photo', { x: cx - pw / 2, y: cy - ph / 2, w: pw, h: ph, radius: 28, shadow: 0.6, rot: 4, border: 10, k: 2 });
      const tag = txt(T, 'tag', 'New post', { font: 'unbounded', weight: 800, size: 64, bgMode: 'box', bg: T.accent, color: T.onAccent, bgRadius: 0.35, bgPad: 0.45, hug: true, align: 'center', rot: -5 });
      tag.x = cx - pw / 2 - 30 * u;
      tag.y = cy - ph / 2 - tag.h * 0.55;
      const tap = txt(T, 'cta', 'Tap to see it', { size: 34, weight: 700, align: 'center', hug: true, cx, top: cy + ph / 2 + 60 * u });
      const arrow = ico(T, 'arrow', 'chevrons', { size: 48, cx: tap.x + tap.w + 40 * u, cy: tap.y + tap.h / 2, color: T.ink });
      if (T.wide) {
        tap.x = T.m;
        tap.y = H / 2;
        arrow.x = tap.x + tap.w + 16 * u;
        arrow.y = tap.y + tap.h / 2 - arrow.h / 2;
      }
      return [photo, tag, tap, arrow];
    },
  },
  {
    id: 'ask-me', name: 'Ask me anything', cat: 'story', pro: true, bgs: ['aura-cotton-candy', 'aura-rainbow-flare', 'candy-swirl', 'aura-sakura'],
    build(T) {
      const { W, H, u } = T;
      const w = T.wide ? W * 0.5 : W - 2 * T.m;
      const x = T.wide ? T.m : T.m;
      const title = txt(T, 'title', 'Ask me\nanything', { font: 'unbounded', weight: 800, size: T.wide ? 100 : 124, lh: 1.0, align: T.wide ? 'left' : 'center', x, w });
      const body = txt(T, 'body', 'Drop your questions below, I’ll answer them all tomorrow.', { ...BODY, size: 34, align: T.wide ? 'left' : 'center', color: T.muted, x, w });
      const bh = T.wide ? H - 2 * T.m : 420 * u;
      const bw = T.wide ? W * 0.36 : W - 2 * T.m;
      const spot = box(T, 'sticker-spot', { w: bw, h: bh, fill: '#ffffff', alpha1: 0.22, radius: 40 });
      const spotEdge = box(T, 'sticker-edge', { w: bw, h: bh, fill: 'none', stroke: 3, strokeColor: '#ffffff', radius: 40, opacity: 0.7 });
      const hint = txt(T, 'hint', 'Your question sticker goes here', { ...BODY, size: 26, color: '#ffffff', align: 'center', w: bw - 60 * u });
      if (T.wide) {
        stack([title, body], { middle: H / 2, gaps: [30 * u] });
        spot.x = W - T.m - bw;
        spot.y = T.m;
      } else {
        stack([title, body, spot], { middle: (T.top + T.bottom) / 2, gaps: [30 * u, 60 * u] });
        spot.x = T.m;
      }
      spotEdge.x = spot.x;
      spotEdge.y = spot.y;
      hint.x = spot.x + 30 * u;
      hint.y = spot.y + (bh - hint.h) / 2;
      return [title, body, spot, spotEdge, hint];
    },
  },
  {
    id: 'thumbnail', name: 'Bold headline', cat: 'promo', bgs: ['aura-neon-skyline', 'synthwave', 'sunset-pop', 'aura-nova'],
    build(T) {
      const { W, H, m, u } = T;
      const photo = T.wide
        ? pic(T, 'photo', { x: W * 0.52, y: 0, w: W * 0.48, h: H, k: 2 })
        : pic(T, 'photo', { x: 0, y: T.tall ? H * 0.46 : H * 0.5, w: W, h: T.tall ? H * 0.54 : H * 0.5, k: 2 });
      const w = T.wide ? W * 0.5 : W - 2 * m;
      const title = txt(T, 'title', 'I tried it for 30 days', { font: 'archivo', weight: 400, size: T.wide ? 104 : 110, lh: 1.08, upper: true, bgMode: 'line', bg: '#ffffff', color: '#15151a', bgRadius: 0.12, bgPad: 0.22, x: m, w });
      const sub = txt(T, 'sub', 'Here’s what happened', { size: 40, weight: 800, bgMode: 'line', bg: T.accent, color: T.onAccent, bgRadius: 0.2, bgPad: 0.3, x: m, w });
      if (T.wide) stack([title, sub], { middle: H / 2, gaps: [30 * u] });
      else stack([title, sub], { middle: (T.top + photo.y) / 2, gaps: [26 * u] });
      return [photo, title, sub];
    },
  },
  {
    id: 'countdown', name: 'Countdown', cat: 'event', bgs: ['aura-eclipse-bloom', 'ring-of-fire', 'aura-midnight-film', 'midnight-sapphire'],
    build(T) {
      const { W, u } = T;
      const al = T.wide ? 'left' : 'center';
      const w = T.wide ? W * 0.6 : W - 2 * T.m;
      const label = txt(T, 'label', 'Launching in', { ...LABEL, size: 30, color: T.muted, align: al, w });
      const num = txt(T, 'num', '3', { font: 'unbounded', weight: 800, size: T.wide ? 360 : 440, lh: 0.9, color: T.accent, align: al, w });
      const unit = txt(T, 'unit', 'days', { font: 'unbounded', weight: 700, size: T.wide ? 90 : 100, lh: 1, align: al, w });
      const body = txt(T, 'body', 'Turn on notifications so you don’t miss it.', { ...BODY, size: 32, align: al, color: T.muted, w });
      stack([label, num, unit, body], { middle: (T.top + T.bottom) / 2, gaps: [10 * u, 6 * u, 50 * u] });
      return [label, num, unit, body];
    },
  },
  // Letters on a wall in the light: 3D words over the backgrounds with shadows (`own`: a template
  // shown and used on its own background).
  {
    id: 'shadow-word', name: 'Shadow wall', cat: 'text', own: true, fonts: [['nunito', 900]],
    bgs: ['palm-grid', 'depth-marks', 'arch-light', 'garden-trellis', 'shadow-geometry', 'blush-shapes', 'window-light', 'golden-palms', 'moon-arch', 'noir-blinds'],
    build(T) {
      const { W, u } = T;
      // A face a little lighter than the ink, so its sides (the ink in shade) show.
      const word = txt(T, 'title', 'Because', { font: 'nunito', weight: 900, size: T.wide ? 250 : 230, lh: 1, spacing: -0.01, align: 'center', color: T.dark ? T.ink : '#2a2b30', depth: 0.35, cast: 1, castDist: 0.45, x: T.m, w: W - 2 * T.m, middle: (T.top + T.bottom) / 2 - (T.tall ? 40 * u : 0) });
      word.auto = 'ink';
      return [word];
    },
  },
  {
    id: 'paper-letters', name: 'Paper letters', cat: 'text', own: true, fonts: [['fraunces', 800]],
    bgs: ['window-light', 'arch-light', 'sun-arcade', 'golden-palms', 'garden-trellis', 'monstera-blinds'],
    build(T) {
      const { W, u } = T;
      const w = T.wide ? W * 0.7 : W - 2 * T.m;
      const x = (W - w) / 2;
      const label = txt(T, 'label', 'Sunday notes', { ...LABEL, color: T.muted, align: 'center', x, w });
      const title = txt(T, 'title', 'Slow mornings', { font: 'fraunces', weight: 800, size: T.wide ? 150 : 170, lh: 0.95, spacing: -0.02, align: 'center', color: '#ffffff', depth: 0.3, depthColor: '#d6d0c6', cast: 0.75, castDist: 0.7, x, w });
      const body = txt(T, 'body', 'Coffee, sunlight and nowhere to be.', { ...BODY, color: T.muted, align: 'center', x, w });
      const foot = handleLine(T, { align: 'center', bottom: T.bottom, color: T.muted });
      stack([label, title, body], { middle: (T.top + T.bottom) / 2, gaps: [34 * u, 40 * u] });
      return [label, title, body, foot];
    },
  },
];

// Checklist: put each check mark on its row's first line.
{
  const t = TEMPLATES.find((x) => x.id === 'checklist');
  const build = t.build;
  t.build = (T) => {
    const els = build(T);
    for (const el of els) {
      if (el.type !== 'icon') continue;
      const row = els.find((r) => r.role === el.role.replace('check', 'item'));
      if (row) el.y = row.y + (row.size * row.lineHeight) / 2 - el.h / 2;
    }
    return els;
  };
}

// ---------------------------------------------------------------- carousels

export const CAROUSELS = [
  {
    id: 'tips', name: 'Tips', count: 6, bgs: ['slide-deck', 'aura-sapphire', 'cloud-dancer', 'midnight-blue'],
    cover(T) {
      const { u } = T;
      const label = txt(T, 'label', 'Guide', { ...LABEL, color: T.accent });
      const title = txt(T, 'title', `${T.tokens.pages >= 3 ? T.tokens.pages - 2 : 3} tips for better photos`, { ...TITLE, size: T.wide ? 100 : 120, lh: 0.98 });
      const body = txt(T, 'body', 'Simple changes that make every shot look more professional.', { ...BODY, size: 36, color: T.muted });
      stack([label, title, body], { middle: (T.top + T.bottom) / 2, gaps: [30 * u, 36 * u] });
      return [label, title, body, footer(T), ...swipe(T)];
    },
    content(T, k) {
      const { u } = T;
      const tips = [
        ['Use natural light', 'Shoot near a window, and turn off the lights overhead. Soft light from the side flatters everything.'],
        ['Clean your lens', 'A quick wipe removes the haze that makes photos look soft and washed out.'],
        ['Mind the background', 'Move a step to the left or right until nothing grows out of your subject’s head.'],
        ['Fill the frame', 'Get closer. Most great photos are simpler than you think.'],
        ['Edit lightly', 'A touch of contrast and warmth goes further than any filter.'],
        ['Shoot more', 'Take ten shots and keep the best one. Professionals do.'],
      ];
      const [head, text] = tips[(k - 1) % tips.length];
      const num = txt(T, 'num', String(k).padStart(2, '0'), { font: 'unbounded', weight: 800, size: T.wide ? 150 : 190, lh: 0.9, color: T.accent, spacing: -0.04 });
      const title = txt(T, 'title', head, { ...TITLE, size: T.wide ? 76 : 84, lh: 1.02 });
      const body = txt(T, 'body', text, { ...BODY, size: 38, color: T.muted });
      stack([num, title, body], { middle: (T.top + T.bottom) / 2, gaps: [40 * u, 28 * u] });
      return [counter(T), num, title, body, footer(T)];
    },
    end(T) {
      const { W, u } = T;
      const title = txt(T, 'title', 'Save this for later', { ...TITLE, size: T.wide ? 96 : 110, align: 'center' });
      const body = txt(T, 'body', 'Follow {handle} for more tips every week.', { ...BODY, size: 38, align: 'center', color: T.muted });
      const row = { h: 64 * u };
      stack([title, body, row], { middle: (T.top + T.bottom) / 2, gaps: [30 * u, 60 * u] });
      const icons = ['heart', 'comment', 'send', 'bookmark'].map((g, i) => ico(T, `act${i + 1}`, g, { size: 64, cx: W / 2 + (i - 1.5) * 110 * u, cy: row.y + row.h / 2, color: T.ink }));
      return [title, body, ...icons];
    },
  },
  {
    id: 'steps', name: 'How-to', count: 5, bgs: ['cloud-dancer', 'soft-horizon', 'studio-gray', 'mint-fog'],
    cover(T) {
      const { W, H, m, u } = T;
      const photo = pic(T, 'photo', { x: 0, y: 0, w: W, h: H * 0.55, k: 5 });
      const label = txt(T, 'label', 'Step by step', { ...LABEL, color: T.accent });
      const title = txt(T, 'title', 'How to style a small shelf', { ...TITLE, size: T.wide ? 80 : 92, lh: 1.0 });
      stack([label, title], { middle: (photo.h + T.bottom) / 2, gaps: [24 * u] });
      const [s, a] = swipe(T);
      void m;
      return [photo, label, title, s, a];
    },
    content(T, k) {
      const { W, H, m, u } = T;
      const steps = [
        ['Start with the big pieces', 'Place books and larger objects first, spread out across the shelves.'],
        ['Add height', 'A vase or a plant breaks up straight lines and draws the eye up.'],
        ['Group in threes', 'Odd numbers look natural. Mix sizes, colors and textures.'],
        ['Leave some space', 'Empty spots let the things you love stand out.'],
        ['Finish with light', 'A small lamp or candle makes the shelf glow in the evening.'],
      ];
      const [head, text] = steps[(k - 1) % steps.length];
      const ph = T.wide ? H - 2 * m : H * (T.tall ? 0.42 : 0.44);
      const photo = pic(T, 'photo', T.wide ? { x: m, y: m, w: W * 0.45, h: ph, radius: 26, k: k + 5 } : { x: m, y: T.top, w: W - 2 * m, h: ph, radius: 26, k: k + 5 });
      const x = T.wide ? m * 2 + W * 0.45 : m;
      const w = T.wide ? W - x - m : W - 2 * m;
      const step = txt(T, 'label', `Step ${k}`, { ...LABEL, size: 26, bgMode: 'box', bg: T.accent, color: T.onAccent, bgRadius: 1, bgPad: 0.7, hug: true, x });
      const title = txt(T, 'title', head, { ...TITLE, size: 72, lh: 1.02, x, w });
      const body = txt(T, 'body', text, { ...BODY, size: 34, color: T.muted, x, w });
      stack([step, title, body], T.wide ? { middle: H / 2, gaps: [26 * u, 22 * u] } : { middle: (photo.y + photo.h + T.bottom) / 2, gaps: [26 * u, 22 * u] });
      return [photo, step, title, body, counter(T)];
    },
    end(T) {
      const { W, u } = T;
      const title = txt(T, 'title', 'Try it and tag us', { ...TITLE, size: 104, align: 'center' });
      const body = txt(T, 'body', 'We share our favorites every Friday.', { ...BODY, size: 36, align: 'center', color: T.muted });
      const cta = txt(T, 'cta', '{handle}', { size: 34, weight: 700, bgMode: 'box', bg: T.ink, color: T.dark ? '#15151a' : '#ffffff', bgRadius: 1, bgPad: 0.8, hug: true, align: 'center', cx: W / 2 });
      stack([title, body, cta], { middle: (T.top + T.bottom) / 2, gaps: [28 * u, 56 * u] });
      return [title, body, cta];
    },
  },
  {
    id: 'panorama', name: 'Seamless panorama', count: 4, seamless: true, pro: true, bgs: ['moonstone-flow', 'aura-aurora-mesh', 'silk', 'blue-ridge'],
    cover(T) {
      const { W, H, m, u } = T;
      const title = txt(T, 'title', 'A week by the sea', { font: 'instrument', weight: 400, size: T.wide ? 150 : 170, lh: 0.92, x: m, w: W * 1.2 });
      const body = txt(T, 'body', 'Swipe through the whole story', { ...BODY, size: 34, color: T.muted, w: W - 2 * m });
      stack([title, body], { middle: (T.top + T.bottom) / 2 - 60 * u, gaps: [30 * u] });
      // A photo that starts here and continues on the next page.
      const ph = H * 0.34;
      const photo = pic(T, 'photo', { x: W * 0.58, y: T.bottom - ph, w: W * 0.8, h: ph, radius: 26, shadow: 0.4, k: 8 });
      const [s, a] = swipe(T, 'Swipe');
      s.y = T.top;
      a.y = s.y + s.h / 2 - a.h / 2;
      return [title, body, photo, s, a];
    },
    content(T, k) {
      const { W, H, m, u } = T;
      // Alternate: a tall photo across the seam, then a caption with a small photo.
      if (k % 2) {
        const ph = (T.bottom - T.top) * 0.7;
        const photo = pic(T, 'photo', { x: W * 0.5, y: T.top + (T.bottom - T.top - ph) / 2, w: W * 0.95, h: ph, radius: 26, shadow: 0.4, k: k + 2 });
        const cap = txt(T, 'caption', `Day ${k * 2 - 1}`, { font: 'caveat', weight: 700, size: 90, x: m, w: W * 0.42, middle: H / 2 });
        return [photo, cap];
      }
      const pw = W * 0.5;
      const photo = pic(T, 'photo', { x: m * 2, y: T.top + 60 * u, w: pw, h: pw * 1.25, radius: 26, shadow: 0.4, k: k + 4 });
      const cap = txt(T, 'caption', 'Slow mornings, long walks and far too much coffee.', { ...SERIF, size: 64, lh: 1.08, x: m, w: W - 2 * m, bottom: T.bottom });
      return [photo, cap];
    },
    end(T) {
      const { W, u } = T;
      const title = txt(T, 'title', 'Until next time', { font: 'instrument', weight: 400, size: 150, lh: 0.95, align: 'center' });
      const handle = handleLine(T, { align: 'center', size: 32 });
      stack([title, handle], { middle: (T.top + T.bottom) / 2, gaps: [30 * u] });
      void W;
      return [title, handle];
    },
  },
  {
    id: 'quotes', name: 'Quotes', count: 5, bgs: ['velvet-dusk', 'lau', 'aura-terracotta', 'midnight-mesh'],
    cover(T) {
      const { u } = T;
      const label = txt(T, 'label', 'A collection', { ...LABEL, color: T.accent, align: 'center' });
      const title = txt(T, 'title', 'Words to\nlive by', { ...SERIF, size: 150, align: 'center', lh: 0.95 });
      stack([label, title], { middle: (T.top + T.bottom) / 2, gaps: [30 * u] });
      return [label, title, ...swipe(T)];
    },
    content(T, k) {
      const { u } = T;
      const quotes = [
        ['The only way to do great work is to love what you do.', 'Steve Jobs'],
        ['What we think, we become.', 'Buddha'],
        ['Well done is better than well said.', 'Benjamin Franklin'],
        ['Act as if what you do makes a difference. It does.', 'William James'],
        ['Stay close to anything that makes you glad you are alive.', 'Hafez'],
      ];
      const [q, who] = quotes[(k - 1) % quotes.length];
      const mark = txt(T, 'mark', '“', { font: 'dmserif', size: 260, color: T.accent, lh: 0.75 });
      const quote = txt(T, 'quote', q, { ...SERIF, size: T.wide ? 80 : 92, lh: 1.08 });
      const author = txt(T, 'author', `— ${who}`, { ...LABEL, size: 26, color: T.muted });
      stack([mark, quote, author], { middle: (T.top + T.bottom) / 2, gaps: [0, 44 * u] });
      return [counter(T), mark, quote, author];
    },
    end(T) {
      const { u } = T;
      const title = txt(T, 'title', 'Which one is yours?', { ...SERIF, size: 110, align: 'center' });
      const body = txt(T, 'body', 'Tell me in the comments.', { ...BODY, size: 36, align: 'center', color: T.muted });
      stack([title, body], { middle: (T.top + T.bottom) / 2, gaps: [30 * u] });
      return [title, body, footer(T)];
    },
  },
  {
    id: 'launch', name: 'Product launch', count: 5, pro: true, bgs: ['aura-nova', 'soft-horizon', 'aura-sunrise', 'peach-mesh'],
    cover(T) {
      const { W, H, u } = T;
      const pw = T.wide ? H * 0.72 : W * 0.66;
      const photo = pic(T, 'photo', { w: pw, h: pw, radius: 40, shadow: 0.7, k: 6 });
      const tag = txt(T, 'tag', 'Introducing', { ...LABEL, size: 26, bgMode: 'box', bg: T.accent, color: T.onAccent, bgRadius: 1, bgPad: 0.7, hug: true, align: 'center', cx: W / 2 });
      const title = txt(T, 'title', 'The Everyday Tote', { ...SERIF, size: 96, align: 'center' });
      stack([tag, photo, title], { middle: (T.top + T.bottom) / 2, gaps: [44 * u, 50 * u] });
      photo.x = (W - pw) / 2;
      return [photo, tag, title, ...swipe(T)];
    },
    content(T, k) {
      const { W, u } = T;
      const feats = [
        ['sparkle', 'Made to last', 'Heavy recycled canvas and leather handles that get better with age.'],
        ['bolt', 'Fits everything', 'A laptop, a water bottle and your whole day, with room to spare.'],
        ['globe', 'Better for the planet', 'Made from 12 recycled bottles, in a family workshop in Portugal.'],
        ['gift', 'Ready to give', 'Every tote comes in a keepsake box with a handwritten card.'],
      ];
      const [g, head, text] = feats[(k - 1) % feats.length];
      const al = T.wide ? 'left' : 'center';
      const d = 150 * u;
      const disc = box(T, 'disc', { kind: 'ellipse', fill: T.accent, w: d, h: d });
      const icon = ico(T, 'icon', g, { size: 78, color: T.onAccent, filled: true });
      const title = txt(T, 'title', head, { ...TITLE, size: 90, align: al });
      const body = txt(T, 'body', text, { ...BODY, size: 38, align: al, color: T.muted });
      stack([disc, title, body], { middle: (T.top + T.bottom) / 2, gaps: [56 * u, 28 * u] });
      disc.x = T.wide ? T.m : (W - d) / 2;
      icon.x = disc.x + (d - icon.w) / 2;
      icon.y = disc.y + (d - icon.h) / 2;
      return [counter(T), disc, icon, title, body];
    },
    end(T) {
      const { W, u } = T;
      const title = txt(T, 'title', 'Available now', { ...SERIF, size: 110, align: 'center' });
      const price = txt(T, 'price', '$48', { font: 'unbounded', weight: 800, size: 120, color: T.accent, align: 'center' });
      const cta = txt(T, 'cta', 'Shop at {site}', { size: 34, weight: 700, bgMode: 'box', bg: T.ink, color: T.dark ? '#15151a' : '#ffffff', bgRadius: 1, bgPad: 0.8, hug: true, align: 'center', cx: W / 2 });
      stack([title, price, cta], { middle: (T.top + T.bottom) / 2, gaps: [20 * u, 56 * u] });
      return [title, price, cta];
    },
  },
  {
    id: 'photo-dump', name: 'Photo dump', count: 6, bgs: ['true-black', 'studio-backdrop', 'cloud-dancer', 'olive-grove'],
    cover(T) {
      const { W, u } = T;
      const title = txt(T, 'title', 'june\nphoto dump', { font: 'caveat', weight: 700, size: 180, lh: 0.9, align: 'center' });
      const body = txt(T, 'body', 'a little bit of everything', { ...BODY, size: 34, color: T.muted, align: 'center' });
      stack([title, body], { middle: (T.top + T.bottom) / 2, gaps: [30 * u] });
      void W;
      return [title, body, ...swipe(T, 'more')];
    },
    content(T, k) {
      const { W, H, u } = T;
      const photo = pic(T, 'photo', { x: 0, y: 0, w: W, h: H, k: k * 2 });
      const cap = txt(T, 'caption', ['sunday market', 'golden hour', 'new favorite spot', 'too much coffee', 'best day'][(k - 1) % 5], { font: 'caveat', weight: 700, size: 64, bgMode: 'box', bg: '#ffffff', color: '#15151a', bgRadius: 0.4, bgPad: 0.4, hug: true, x: T.m, bottom: T.bottom, rot: -3 });
      void u;
      return [photo, cap];
    },
    end(T) {
      const { u } = T;
      const title = txt(T, 'title', 'that’s a wrap', { font: 'caveat', weight: 700, size: 170, align: 'center', lh: 0.95 });
      const handle = handleLine(T, { align: 'center', size: 30, color: T.muted });
      stack([title, handle], { middle: (T.top + T.bottom) / 2, gaps: [24 * u] });
      return [title, handle];
    },
  },
  {
    id: 'linkedin', name: 'Insights', count: 6, bgs: ['slide-deck', 'blueprint-lines', 'aura-sapphire', 'studio-gray'],
    cover(T) {
      const { u } = T;
      const d = 110 * u;
      const avatar = pic(T, 'avatar', { shape: 'circle', x: T.m, y: T.top, w: d, h: d, k: 11, fixed: true });
      const name = txt(T, 'name', '{name}', { size: 32, weight: 700, x: T.m + d + 26 * u, w: T.W - T.m * 2 - d, top: T.top + 14 * u });
      const handle = handleLine(T, { x: T.m + d + 26 * u, w: T.W - T.m * 2 - d - 26 * u, color: T.muted, top: name.y + name.h + 2 * u });
      const title = txt(T, 'title', '7 lessons from 10 years of building products', { ...TITLE, size: T.wide ? 88 : 104, lh: 1.0 });
      const body = txt(T, 'body', 'What I wish someone had told me on day one.', { ...BODY, size: 36, color: T.muted });
      stack([title, body], { middle: (T.top + d + T.bottom) / 2, gaps: [36 * u] });
      return [avatar, name, handle, title, body, ...swipe(T)];
    },
    content(T, k) {
      const { W, u } = T;
      const pts = [
        ['Talk to users every week', 'Not surveys. Real conversations. You will hear things no dashboard can show you.'],
        ['Ship smaller', 'Small releases are easier to test, easier to explain and easier to undo.'],
        ['Write things down', 'A one-page plan saves ten meetings.'],
        ['Say no more often', 'Every yes is a promise to maintain something forever.'],
        ['Measure what matters', 'Pick one number that means your users are winning. Watch it daily.'],
        ['Hire for curiosity', 'Skills can be taught. Wanting to know why cannot.'],
        ['Rest is part of the work', 'The best ideas show up when you step away.'],
      ];
      const [head, text] = pts[(k - 1) % pts.length];
      const num = txt(T, 'num', String(k), { font: 'unbounded', weight: 800, size: 110, color: T.onAccent, align: 'center', bgMode: 'box', bg: T.accent, bgRadius: 0.2, bgPad: 0.35, hug: true, x: T.m });
      const title = txt(T, 'title', head, { ...TITLE, size: 80, lh: 1.02 });
      const body = txt(T, 'body', text, { ...BODY, size: 38, color: T.muted });
      stack([num, title, body], { middle: (T.top + T.bottom) / 2 - 20 * u, gaps: [50 * u, 26 * u] });
      const d = 64 * u;
      const avatar = pic(T, 'avatar', { shape: 'circle', x: T.m, y: T.bottom - d, w: d, h: d, k: 11, fixed: true });
      const name = txt(T, 'name', '{name}', { size: 26, weight: 700, x: T.m + d + 18 * u, w: W * 0.5, middle: T.bottom - d / 2 });
      return [counter(T), num, title, body, avatar, name];
    },
    end(T) {
      const { u } = T;
      const title = txt(T, 'title', 'Found this useful?', { ...TITLE, size: 104, align: 'center' });
      const body = txt(T, 'body', 'Repost to share it with your network, and follow {name} for more.', { ...BODY, size: 38, align: 'center', color: T.muted });
      stack([title, body], { middle: (T.top + T.bottom) / 2, gaps: [34 * u] });
      return [title, body, footer(T)];
    },
  },
];

// The collages are single-page templates too (they have their own tab in the panel), and the
// collage carousel is one more carousel. The niche kits' templates and carousels (marked with
// `niche`) are shown when their niche is picked.
// The plain grids from before the collage library are kept for pages made with them (and the
// collage carousel), but the library's versions, which can be changed, are the ones listed.
const REPLACED = ['c-duo', 'c-duo-stack', 'c-trio-left', 'c-trio-top', 'c-trio-strips', 'c-quad', 'c-quad-hero', 'c-quad-strips', 'c-five-mosaic', 'c-five-hero', 'c-six', 'c-six-mosaic', 'c-nine', 'c-wall', 'c-diagonal', 'c-slices'];
TEMPLATES.push(...KIT_COLLAGES, ...COLLAGES.map((c) => Object.assign(c, { cat: 'collage', hidden: REPLACED.includes(c.id) })), ...KIT_TEMPLATES);
CAROUSELS.push(...COLLAGE_CAROUSELS, ...KIT_CAROUSELS);

export const templateById = (id) => TEMPLATES.find((t) => t.id === id) || null;
export const carouselById = (id) => CAROUSELS.find((c) => c.id === id) || null;
export const isCollage = (id) => templateById(id)?.cat === 'collage';

/** Fonts the templates use (loaded before a template is put on a page, so text fits). */
export const TEMPLATE_FONTS = [['inter', 400], ['inter', 500], ['inter', 600], ['inter', 650], ['inter', 700], ['inter', 800], ['dmserif', 400], ['dmserif', 400, true], ['unbounded', 700], ['unbounded', 800], ['fraunces', 500], ['fraunces', 700], ['fraunces', 800], ['caveat', 600], ['caveat', 700], ['anton', 400], ['archivo', 400], ['instrument', 400]];

/**
 * A niche kit's templates start with its own sample pictures, and take its accent where the
 * background has no color of its own to lend.
 */
export function kitTheme(T, t) {
  if (!t?.samples && !t?.accent) return T;
  const K = { ...T };
  if (t.samples) K.sample = (k = 0) => `sample:${t.samples[((T.seed || 0) + k) % t.samples.length]}`;
  if (t.accent && !T.ownAccent) {
    K.accent = T.dark ? t.accent.dark : t.accent.light;
    K.onAccent = inkOn(K.accent);
  }
  return K;
}

/**
 * The elements of a page from a template or a carousel page ('cover', 'content' k, 'end').
 * `role` names the carousel page kind.
 */
export function buildPage(T, { template, carousel, role, k = 1 }) {
  let els;
  if (carousel) {
    const c = carouselById(carousel);
    if (!c) return [];
    const Tc = kitTheme(T, c);
    els = role === 'cover' ? c.cover(Tc) : role === 'end' ? c.end(Tc) : c.content(Tc, k);
  } else {
    const t = templateById(template);
    if (!t) return [];
    els = t.build(kitTheme(T, t));
  }
  // Blocks used only to measure a group (rows of icons) have no type.
  els = els.filter((el) => el && el.type);
  adaptInk(els, T);
  return T.logo ? placeLogo(els, T) : els;
}

const LIN = Array.from({ length: 256 }, (_, v) => {
  const x = v / 255;
  return x <= 0.04045 ? x / 12.92 : ((x + 0.055) / 1.055) ** 2.4;
});

/** Average brightness (and how much it varies) of the background under a page rectangle. */
function regionLum(px, x0, y0, x1, y1, W, H) {
  const { data, w, h } = px;
  const ax = Math.max(0, Math.floor((x0 / W) * w));
  const bx = Math.min(w - 1, Math.ceil((x1 / W) * w));
  const ay = Math.max(0, Math.floor((y0 / H) * h));
  const by = Math.min(h - 1, Math.ceil((y1 / H) * h));
  let sum = 0;
  let sq = 0;
  let n = 0;
  for (let y = ay; y <= by; y++) {
    for (let x = ax; x <= bx; x++) {
      const i = (y * w + x) * 4;
      const l = 0.2126 * LIN[data[i]] + 0.7152 * LIN[data[i + 1]] + 0.0722 * LIN[data[i + 2]];
      sum += l;
      sq += l * l;
      n++;
    }
  }
  if (!n) return { lum: 0.5, spread: 0 };
  const lum = sum / n;
  return { lum, spread: Math.sqrt(Math.max(0, sq / n - lum * lum)) };
}

const isLight = (hex) => luminance(hex) > 0.4;

/**
 * Give a page's elements the theme's colors again (after a new background): only colors that came
 * from the template (their `auto` mark), never ones you picked yourself.
 */
export function recolor(els, T) {
  const col = { ink: T.ink, muted: T.muted, accent: T.accent, onAccent: T.onAccent };
  els.forEach((el, i) => {
    // Words on a photo keep their colors: the photo is under them, not the background.
    if ((el.type === 'text' || el.type === 'icon') && onPhoto(els, i)) return;
    if (el.role === 'logo') fitLogo(el, T, els);
    else if (el.type === 'shape') {
      if (el.auto && col[el.auto]) el.fill = col[el.auto];
      if (el.autoStroke) el.strokeColor = col[el.autoStroke];
    } else if (el.type === 'icon' || el.type === 'text') {
      if (el.auto && col[el.auto]) el.color = col[el.auto];
      if (el.type === 'text' && el.autoBg && col[el.autoBg]) el.bg = col[el.autoBg];
      if (el.type === 'text' && el.autoOutline && col[el.autoOutline]) el.outlineColor = col[el.autoOutline];
    }
  });
  adaptInk(els, T);
  return els;
}

/** Is element i drawn over a photo (one before it in the list covers its middle)? */
function onPhoto(els, i) {
  const el = els[i];
  const cx = el.x + el.w / 2;
  const cy = el.y + el.h / 2;
  return els.slice(0, i).some((o) => o.type === 'photo' && !o.hidden && cx >= o.x && cx <= o.x + o.w && cy >= o.y && cy <= o.y + o.h);
}

/**
 * Text (and icons) in the theme's ink sitting right on the background get dark or light ink by
 * what is under them, so a title stays readable where a gradient turns from light to dark. On a
 * busy background, light text gets a soft shadow.
 */
export function adaptInk(els, T) {
  if (!T.bgPx) return;
  const covers = (o, x, y) => {
    if (o.type === 'photo') return true;
    if (o.type !== 'shape' || o.fill === 'none' || (o.alpha1 ?? 1) < 0.5 || o.opacity < 0.5) return false;
    return x >= o.x && x <= o.x + o.w && y >= o.y && y <= o.y + o.h;
  };
  const inside = (o, x, y) => x >= o.x && x <= o.x + o.w && y >= o.y && y <= o.y + o.h;
  els.forEach((el, i) => {
    if (el.type !== 'text' && el.type !== 'icon') return;
    if (el.type === 'text' && el.bgMode === 'box') return;
    const muted = el.auto === 'muted';
    const accent = el.auto === 'accent';
    if (!muted && !accent && el.auto !== 'ink') return;
    const cx = el.x + el.w / 2;
    const cy = el.y + el.h / 2;
    if (els.slice(0, i).some((o) => inside(o, cx, cy) && covers(o, cx, cy))) return;
    const { lum, spread } = regionLum(T.bgPx, el.x, el.y, el.x + el.w, el.y + el.h, T.W, T.H);
    if (accent) {
      // An accent word keeps its hue, made lighter or deeper where it would not stand out.
      const la = luminance(el.color);
      const ratio = (Math.max(la, lum) + 0.05) / (Math.min(la, lum) + 0.05);
      if (ratio < 2.6) {
        const [, C, hh] = hexToOklch(el.color);
        el.color = oklchToHex(lum < 0.3 ? 0.88 : 0.42, Math.min(0.2, Math.max(0.08, C)), hh);
      }
      return;
    }
    const dark = lum < 0.3;
    if (dark && !isLight(el.color)) el.color = muted ? '#dcdce6' : '#ffffff';
    else if (!dark && isLight(el.color)) el.color = muted ? '#4b4b57' : '#15151a';
    if (el.type === 'text' && isLight(el.color) && spread > 0.12 && !el.shadow) el.shadow = 0.35;
  });
}

/** The pages of a carousel for n pages: a cover, content pages and an end page. */
export function carouselRoles(n) {
  if (n <= 1) return [{ role: 'cover' }];
  if (n === 2) return [{ role: 'cover' }, { role: 'end' }];
  return [{ role: 'cover' }, ...Array.from({ length: n - 2 }, (_, i) => ({ role: 'content', k: i + 1 })), { role: 'end' }];
}
