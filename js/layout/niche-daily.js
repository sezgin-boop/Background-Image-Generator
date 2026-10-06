// Layouts: the Daily stories kit, for the stories people post every day: their photo filling the
// page with the day written over it. Good morning over the week with today marked, a status card
// with the time, a dateline, "and just like that it's Monday again", now playing, weekend mode, a
// location stamp, a film date stamp, good night, a day count, hello month and a mood slider, and a
// "my week" carousel. The day, date and time are tokens ({weekday}, {date}, {time}…), so they
// always show today, and the weekday row marks today by itself.

import { txt, pic, box, ico, stack } from './tpl-kit.js';
import { kitStyle, makeKit, fillSize, group } from './niche-kit.js';

export const DAILY = {
  id: 'daily', name: 'Daily stories', icon: 'sun',
  blurb: 'Everyday stories with today’s day, date and time over your photo: good morning, status, now playing, good night.',
  tags: [{ id: 'all', label: 'All' }, { id: 'day', label: 'Day & date' }, { id: 'mood', label: 'Mood & music' }, { id: 'words', label: 'Words' }],
  bgs: ['true-black', 'latte', 'stone', 'espresso', 'driftwood', 'slate', 'cloud-dancer', 'midnight-mesh'],
  fonts: [['inter', 400], ['inter', 600], ['inter', 800], ['archivo', 400], ['garamond', 400], ['garamond', 400, true], ['caveat', 700], ['mono', 600]],
  samples: ['sunset-glow', 'ocean-calm', 'garden-wash', 'blue-sky', 'olive-grove', 'soft-pastel'],
  accent: { light: '#b0624f', dark: '#ffd27a' },
  start: { single: 'dy-morning', wide: 'dy-dateline', carousel: 'dyc-week', bg: 'true-black' },
};

const S = kitStyle({
  display: { font: 'archivo', weight: 400, lh: 0.95 },
  italic: { font: 'garamond', weight: 400, italic: true, lh: 1.05 },
  serif: { font: 'garamond', weight: 400, lh: 1.05 },
  bold: { font: 'inter', weight: 800, lh: 0.95, spacing: -0.01 },
  script: { font: 'caveat', weight: 700, lh: 0.95 },
  label: { font: 'inter', weight: 600, size: 22, upper: true, spacing: 0.2 },
  text: { font: 'inter', weight: 400, size: 26, lh: 1.35 },
  strong: { font: 'inter', weight: 700 },
  mono: { font: 'mono', weight: 600 },
  frame: 'rect', radius: 0,
});

const WHITE = '#ffffff';
const INK = '#15151a';
/** The longest name a {weekday} or {month} can take, so a title sized for it fits any day. */
const LONGEST_DAY = 'WEDNESDAY';
const LONGEST_MONTH = 'SEPTEMBER';
/** Monday first, as the week is written; Date.getDay() numbers Sunday 0. */
const WEEK = [['mon', 1], ['tue', 2], ['wed', 3], ['thu', 4], ['fri', 5], ['sat', 6], ['sun', 0]];

/** The photo over the whole page under a shade, darker at the top (top) or the bottom (bottom). */
function bleed(T, C, top = 0.3, bottom = 0.3) {
  const { W, H } = T;
  return [
    pic(T, 'photo', { x: 0, y: 0, w: W, h: H, k: C.k ?? 0 }),
    box(T, 'shade', { x: 0, y: 0, w: W, h: H, fill: '#000000', fill2: '#000000', alpha1: top, alpha2: bottom }),
  ];
}
/** The column the words sit in: narrower on wide pages. */
function column(T, share = 0.72) {
  const { W, m } = T;
  const w = Math.min(W - 2 * m, W * (T.wide ? share * 0.66 : share));
  return { x: (W - w) / 2, w };
}
/** Where a story's words sit: a little above the middle (the reply bar and the profile take the ends). */
const storyMiddle = (T, k = 0.46) => (T.tall ? T.H * k : (T.top + T.bottom) / 2);

// ---------------------------------------------------------------- good morning

/** "GOOD MORNING" over the week, today in a white box. C: { a, b, k } */
export function goodMorning(T, S, C) {
  const { W, H, u } = T;
  const els = bleed(T, C, 0.25, 0.3);
  const { w } = column(T, 0.5);
  const sz = fillSize(T, S.bold, C.b, w);
  const a = txt(T, 'title', C.a, { ...S.serif, size: sz * 0.6, color: WHITE, align: 'center', x: 0, w: W, lh: 1 });
  const b = txt(T, 'title2', C.b, { ...S.bold, size: sz, color: WHITE, align: 'center', x: 0, w: W, lh: 1 });
  const rowW = Math.min(W - 2 * T.m, (T.wide ? 760 : 900) * u);
  const cell = rowW / 7;
  const x0 = (W - rowW) / 2;
  const days = WEEK.map(([d, n], i) => {
    const el = txt(T, `day${i + 1}`, d, { ...S.serif, size: T.wide ? 26 : 30, spacing: 0.22, color: WHITE, bgMode: 'box', bg: WHITE, bgPad: 0.3, bgRadius: 0.06, hug: true, cx: x0 + cell * (i + 0.5) });
    el.day = n;
    el.dayInk = INK;
    return el;
  });
  const row = group(days, days[0].h);
  // On a story, below the app's own bar at the top (T.top), with the week a good way under it.
  stack([a, b, row], T.tall ? { top: Math.max(T.top + 40 * u, H * 0.1), gaps: [8 * u, H * 0.1] } : { middle: storyMiddle(T), gaps: [8 * u, 70 * u] });
  return [...els, a, b, ...days];
}

// ---------------------------------------------------------------- status

/** The time over the weekday, a definition, a motto and a status. C: { def, motto, status, state, k } */
export function statusCard(T, S, C) {
  const { u } = T;
  const els = bleed(T, C, 0.4, 0.45);
  const { x, w } = column(T, 0.74);
  const time = txt(T, 'time', '{time}', { ...S.text, size: 32, color: WHITE, align: 'center', x, w });
  const day = txt(T, 'title', '{weekday}', { ...S.display, size: fillSize(T, S.display, LONGEST_DAY, w), upper: true, color: WHITE, align: 'center', x, w });
  const def = txt(T, 'body', C.def, { ...S.text, size: T.wide ? 17 : 21, lh: 1.3, color: WHITE, align: 'center', x, w, opacity: 0.92 });
  const motto = txt(T, 'motto', C.motto, { ...S.display, size: 15, spacing: 0.05, upper: true, color: WHITE, hug: true, x });
  const state = txt(T, 'status', C.state, { ...S.text, size: 18, color: WHITE, hug: true, right: x + w });
  const lab = txt(T, 'status-label', C.status, { ...S.strong, size: 18, upper: true, color: WHITE, hug: true, right: state.x - 8 * u });
  const row = group([motto, lab, state], Math.max(motto.h, lab.h));
  stack([time, day, def, row], { middle: storyMiddle(T, 0.47), gaps: [10 * u, 16 * u, 22 * u] });
  return [...els, time, day, def, motto, lab, state];
}

// ---------------------------------------------------------------- dateline

/** The date in a row over the weekday, a place under it, and who it's by at the foot. C: { place, by, k } */
export function dateline(T, S, C) {
  const { W, H, u } = T;
  const els = bleed(T, C, 0.5, 0.3);
  const { x, w } = column(T, 0.72);
  const opt = { ...S.strong, size: T.wide ? 24 : 28, color: WHITE };
  const d = txt(T, 'date-day', '{day}', { ...opt, align: 'left', x, w: w / 3 });
  const mo = txt(T, 'date-month', '{month}', { ...opt, align: 'center', x, w });
  const yr = txt(T, 'date-year', '{year}', { ...opt, align: 'right', x: x + (w * 2) / 3, w: w / 3 });
  const row = group([d, mo, yr], d.h);
  const day = txt(T, 'title', '{weekday}', { ...S.display, size: fillSize(T, S.display, LONGEST_DAY, w), upper: true, color: WHITE, align: 'center', x, w });
  const place = txt(T, 'place', C.place, { ...S.text, size: T.wide ? 22 : 25, spacing: 0.42, color: WHITE, align: 'center', x, w });
  stack([row, day, place], T.tall ? { top: H * 0.24, gaps: [2 * u, 14 * u] } : { middle: (T.top + T.bottom) / 2 - 30 * u, gaps: [2 * u, 14 * u] });
  const by = txt(T, 'by', C.by, { ...S.text, size: 24, color: WHITE, align: 'center', x: 0, w: W });
  const hd = txt(T, 'handle', '{handle}', { ...S.strong, size: 30, color: WHITE, align: 'center', x: 0, w: W });
  stack([by, hd], { bottom: T.bottom - (T.tall ? H * 0.04 : 0), gaps: [2 * u] });
  const dots = txt(T, 'dots', '•••', { ...S.strong, size: 28, spacing: 0.1, color: WHITE, hug: true, right: T.right, top: T.top });
  return [...els, d, mo, yr, day, place, by, hd, dots];
}

// ---------------------------------------------------------------- and just like that

/**
 * "and just like that it's MONDAY again" on the background, the photo under it and a coffee in a
 * speech bubble. C: { a, b, c, k }
 */
export function justLikeThat(T, S, C) {
  const { W, H, u, m } = T;
  const col = T.accent;
  let r;
  let tx;
  let tw;
  if (T.wide) {
    r = { x: W * 0.5, y: 0, w: W * 0.5, h: H };
    tw = W * 0.5 - 2 * m;
    tx = m;
  } else {
    const y = H * (T.tall ? 0.4 : 0.5);
    r = { x: 0, y, w: W, h: H - y };
    tw = Math.min(W - 2 * m, W * 0.66);
    tx = (W - tw) / 2;
  }
  const ph = pic(T, 'photo', { ...r, k: C.k ?? 0 });
  const sm = { ...S.serif, size: T.wide ? 32 : 36, color: col, align: 'center', x: tx, w: tw };
  const a = txt(T, 'line1', C.a, sm);
  const b = txt(T, 'line2', C.b, sm);
  const day = txt(T, 'title', '{weekday}', { ...S.bold, size: fillSize(T, S.bold, LONGEST_DAY, tw * 0.92), upper: true, color: col, align: 'center', x: tx, w: tw });
  const c = txt(T, 'line3', C.c, sm);
  const top = T.wide ? 0 : T.top;
  const bottom = T.wide ? H : r.y;
  stack([a, b, day, c], { middle: (top + bottom) / 2 + (T.tall ? H * 0.02 : 0), gaps: [2 * u, 4 * u, 4 * u] });
  // The sticker: a white speech bubble with a cup in it, near the foot of the photo.
  const d = (T.wide ? 150 : 170) * u;
  const bx = T.wide ? r.x + r.w / 2 - d / 2 : W / 2 - d / 2;
  const by = T.wide ? H - m - d : Math.min(T.bottom - d - (T.tall ? H * 0.06 : 0), r.y + r.h * 0.62);
  const tail = box(T, 'bubble-tail', { fill: WHITE, x: bx + d * 0.66, y: by + d * 0.7, w: d * 0.26, h: d * 0.26, rot: 20, radius: 6 });
  const bubble = box(T, 'bubble', { kind: 'circle', fill: WHITE, shadow: 0.35, x: bx, y: by, w: d, h: d });
  const cup = ico(T, 'sticker', 'coffee', { size: (d / u) * 0.5, color: '#3b2a22', cx: bx + d / 2, cy: by + d / 2 });
  return [ph, a, b, day, c, tail, bubble, cup];
}

// ---------------------------------------------------------------- now playing

/** A music player over the photo: cover, song, artist, a progress bar and the buttons. C: { label, song, artist, from, to, at, k } */
export function nowPlaying(T, S, C) {
  const { W, H, u, m } = T;
  const els = bleed(T, C, 0.1, 0.55);
  const cw = Math.min(W - 2 * m, (T.wide ? 760 : 880) * u);
  const ch = 330 * u;
  const cx = (W - cw) / 2;
  const cy = T.bottom - ch - (T.tall ? H * 0.07 : 0);
  const card = box(T, 'player', { fill: '#000000', opacity: 0.42, radius: 44, x: cx, y: cy, w: cw, h: ch });
  const p = 34 * u;
  const art = 128 * u;
  const cover = pic(T, 'cover', { x: cx + p, y: cy + p, w: art, h: art, radius: 16, k: (C.k ?? 0) + 1 });
  const tx = cx + p + art + 28 * u;
  const tw = cx + cw - p - tx;
  const song = txt(T, 'song', C.song, { ...S.strong, size: 34, color: WHITE, x: tx, w: tw, top: cy + p + 14 * u });
  const artist = txt(T, 'artist', C.artist, { ...S.text, size: 26, color: WHITE, opacity: 0.72, x: tx, w: tw, top: song.y + song.h + 4 * u });
  const ty = cy + p + art + 34 * u;
  const tw2 = cw - 2 * p;
  const at = C.at ?? 0.36;
  const track = box(T, 'track', { fill: WHITE, opacity: 0.3, radius: 4, x: cx + p, y: ty, w: tw2, h: 7 * u });
  const done = box(T, 'progress', { fill: WHITE, radius: 4, x: cx + p, y: ty, w: tw2 * at, h: 7 * u });
  const knob = box(T, 'knob', { kind: 'circle', fill: WHITE, x: cx + p + tw2 * at - 10 * u, y: ty - 6.5 * u, w: 20 * u, h: 20 * u });
  const from = txt(T, 'time-from', C.from, { ...S.text, size: 18, color: WHITE, opacity: 0.8, hug: true, x: cx + p, top: ty + 18 * u });
  const to = txt(T, 'time-to', C.to, { ...S.text, size: 18, color: WHITE, opacity: 0.8, hug: true, right: cx + cw - p, top: ty + 18 * u });
  const by = cy + ch - p - 30 * u;
  const prev = ico(T, 'prev', 'prev', { size: 40, color: WHITE, cx: W / 2 - 110 * u, cy: by });
  const pause = ico(T, 'pause', 'pause', { size: 52, color: WHITE, cx: W / 2, cy: by });
  const next = ico(T, 'next', 'next', { size: 40, color: WHITE, cx: W / 2 + 110 * u, cy: by });
  const lab = txt(T, 'label', C.label, { ...S.label, color: WHITE, hug: true, x: cx + 8 * u, bottom: cy - 22 * u });
  return [...els, card, cover, song, artist, track, done, knob, from, to, prev, pause, next, lab];
}

// ---------------------------------------------------------------- weekend mode

/** "weekend mode" with a switch turned on. C: { title, note, k } */
export function weekendMode(T, S, C) {
  const { W, u } = T;
  const els = bleed(T, C, 0.3, 0.4);
  const { x, w } = column(T, 0.8);
  const ti = txt(T, 'title', C.title, { ...S.italic, size: Math.min(150, fillSize(T, S.italic, C.title, w)), color: WHITE, align: 'center', x, w });
  const tw = 200 * u;
  const th = 110 * u;
  const track = box(T, 'switch', { fill: '#34c759', radius: 55, x: W / 2 - tw / 2, y: 0, w: tw, h: th });
  const knob = box(T, 'switch-knob', { kind: 'circle', fill: WHITE, shadow: 0.3, x: W / 2 + tw / 2 - th + 9 * u, y: 9 * u, w: th - 18 * u, h: th - 18 * u });
  const sw = group([track, knob], th);
  const note = txt(T, 'note', C.note, { ...S.label, size: 22, color: WHITE, align: 'center', x, w });
  stack([ti, sw, note], { middle: storyMiddle(T), gaps: [44 * u, 40 * u] });
  return [...els, ti, track, knob, note];
}

// ---------------------------------------------------------------- location

/** A pin, the place, today's date and its coordinates, low on the photo. C: { place, coords, k } */
export function locationStamp(T, S, C) {
  const { H, u, m } = T;
  const els = bleed(T, C, 0.05, 0.62);
  const x = m + 66 * u;
  const w = T.W - m - x;
  const place = txt(T, 'title', C.place, { ...S.bold, size: T.wide ? 52 : 62, color: WHITE, x, w });
  const date = txt(T, 'date', '{date}', { ...S.text, size: 28, color: WHITE, opacity: 0.88, x, w });
  const coords = txt(T, 'coords', C.coords, { ...S.mono, size: 20, spacing: 0.08, color: WHITE, opacity: 0.7, x, w });
  stack([place, date, coords], { bottom: T.bottom - (T.tall ? H * 0.06 : 0), gaps: [10 * u, 10 * u] });
  const pin = ico(T, 'pin', 'pin', { size: 52, color: WHITE, x: m, cy: place.y + place.h / 2 });
  return [...els, place, date, coords, pin];
}

// ---------------------------------------------------------------- film date

/** The photo with an orange date stamp in the corner, like a film camera's. C: { roll, k } */
export function filmDate(T, S, C) {
  const { W, H, u, m } = T;
  const ph = pic(T, 'photo', { x: 0, y: 0, w: W, h: H, k: C.k ?? 0 });
  const edge = box(T, 'vignette', { x: 0, y: 0, w: W, h: H, fill: '#000000', fill2: '#000000', alpha1: 0.18, alpha2: 0.32 });
  const stamp = txt(T, 'stamp', '{dd} {mm} ’{yy}', { ...S.mono, size: T.wide ? 40 : 46, spacing: 0.06, color: '#ff8a2b', glow: 0.7, glowColor: '#ff5a00', hug: true, right: W - m, bottom: T.bottom - (T.tall ? H * 0.05 : 0) });
  const roll = txt(T, 'roll', C.roll, { ...S.mono, size: 20, spacing: 0.12, color: WHITE, opacity: 0.8, hug: true, x: m, top: T.top + 10 * u });
  return [ph, edge, stamp, roll];
}

// ---------------------------------------------------------------- good night

/** A moon, "good night" in a hand and the day and time. C: { title, note, k } */
export function goodNight(T, S, C) {
  const { u } = T;
  const els = bleed(T, C, 0.5, 0.55);
  const { x, w } = column(T, 0.8);
  const moon = ico(T, 'moon', 'moon', { size: 92, color: '#ffe6a8', filled: true, cx: T.W / 2, cy: 0 });
  const ti = txt(T, 'title', C.title, { ...S.script, size: Math.min(190, fillSize(T, S.script, C.title, w)), color: WHITE, align: 'center', x, w });
  const sub = txt(T, 'when', '{weekday} · {time}', { ...S.label, size: 22, color: WHITE, align: 'center', x, w });
  const note = txt(T, 'note', C.note, { ...S.italic, size: 32, color: WHITE, opacity: 0.85, align: 'center', x, w });
  stack([moon, ti, sub, note], { middle: storyMiddle(T, 0.45), gaps: [26 * u, 24 * u, 14 * u] });
  return [...els, moon, ti, sub, note];
}

// ---------------------------------------------------------------- day count

/** Day n of a challenge, with a bar for how far along it is. C: { label, n, of, note, k } */
export function dayCount(T, S, C) {
  const { W, H, u, m } = T;
  const els = bleed(T, C, 0.15, 0.6);
  const w = T.wide ? W * 0.5 : W - 2 * m;
  const lab = txt(T, 'label', C.label, { ...S.label, color: WHITE, x: m, w });
  const num = txt(T, 'title', `Day ${C.n}`, { ...S.display, size: T.wide ? 150 : 190, color: WHITE, x: m, w });
  const track = box(T, 'track', { fill: WHITE, opacity: 0.28, radius: 7, x: m, y: 0, w, h: 14 * u });
  const done = box(T, 'progress', { fill: T.accent, radius: 7, x: m, y: 0, w: w * Math.min(1, C.n / C.of), h: 14 * u });
  const count = txt(T, 'count', `${C.n} of ${C.of}`, { ...S.strong, size: 22, color: WHITE, hug: true, right: m + w, top: 26 * u });
  const today = txt(T, 'date', '{date}', { ...S.text, size: 22, color: WHITE, opacity: 0.8, hug: true, x: m, top: 26 * u });
  const bar = group([track, done, count, today], 26 * u + count.h);
  const note = txt(T, 'body', C.note, { ...S.text, size: 30, color: WHITE, opacity: 0.9, x: m, w });
  stack([lab, num, bar, note], { bottom: T.bottom - (T.tall ? H * 0.07 : 0), gaps: [10 * u, 30 * u, 34 * u] });
  return [...els, lab, num, track, done, count, today, note];
}

// ---------------------------------------------------------------- hello month

/** "hello" in a hand over this month's name. C: { hello, note, k } */
export function helloMonth(T, S, C) {
  const { u } = T;
  const els = bleed(T, C, 0.3, 0.4);
  const { x, w } = column(T, 0.78);
  const hi = txt(T, 'title2', C.hello, { ...S.script, size: T.wide ? 130 : 160, color: WHITE, align: 'center', x, w });
  const mo = txt(T, 'title', '{month}', { ...S.serif, size: fillSize(T, S.serif, LONGEST_MONTH, w), upper: true, spacing: 0.04, color: WHITE, align: 'center', x, w });
  const note = txt(T, 'note', C.note, { ...S.label, size: 22, color: WHITE, align: 'center', x, w });
  stack([hi, mo, note], { middle: storyMiddle(T, 0.45), gaps: [-26 * u, 30 * u] });
  return [...els, hi, mo, note];
}

// ---------------------------------------------------------------- mood slider

/** A question on a white card with a slider and a heart on it, like a story sticker. C: { q, at, k } */
export function moodSlider(T, S, C) {
  const { W, u, m } = T;
  const els = bleed(T, C, 0.15, 0.3);
  const cw = Math.min(W - 2 * m, 760 * u);
  const ch = 270 * u;
  const cx = (W - cw) / 2;
  const cy = storyMiddle(T, 0.52) - ch / 2;
  const card = box(T, 'sticker', { fill: WHITE, radius: 40, shadow: 0.35, x: cx, y: cy, w: cw, h: ch });
  const q = txt(T, 'question', C.q, { ...S.bold, size: 44, color: INK, align: 'center', x: cx + 40 * u, w: cw - 80 * u, top: cy + 46 * u });
  const tx = cx + 64 * u;
  const tw = cw - 128 * u;
  const ty = cy + ch - 84 * u;
  const track = box(T, 'slider', { fill: '#ff9ac1', fill2: '#a68bff', angle: 90, radius: 10, x: tx, y: ty, w: tw, h: 20 * u });
  const kx = tx + tw * (C.at ?? 0.74);
  const knob = box(T, 'slider-knob', { kind: 'circle', fill: WHITE, shadow: 0.35, x: kx - 44 * u, y: ty + 10 * u - 44 * u, w: 88 * u, h: 88 * u });
  const heart = ico(T, 'heart', 'heart', { size: 52, color: '#ff3b6b', filled: true, cx: kx, cy: ty + 10 * u });
  return [...els, card, q, track, knob, heart];
}

// ---------------------------------------------------------------- my week (carousel)

/** A page a day: the cover, then Monday to Sunday over a photo each, then the end. C: { title, sub, days, end } */
export function weekCarousel(S, C) {
  const pageNo = (T) => txt(T, 'counter', '{page}/{pages}', { ...S.strong, size: 22, color: WHITE, hug: true, right: T.right, top: T.top });
  return {
    cover(T) {
      const { u } = T;
      const els = bleed(T, { k: 0 }, 0.3, 0.45);
      const { x, w } = column(T, 0.8);
      const ti = txt(T, 'title', C.title, { ...S.italic, size: Math.min(170, fillSize(T, S.italic, C.title, w)), color: WHITE, align: 'center', x, w });
      const sub = txt(T, 'sub', C.sub, { ...S.label, color: WHITE, align: 'center', x, w });
      const date = txt(T, 'date', '{date}', { ...S.text, size: 26, color: WHITE, opacity: 0.85, align: 'center', x, w });
      stack([ti, sub, date], { middle: storyMiddle(T), gaps: [26 * u, 12 * u] });
      return [...els, ti, sub, date];
    },
    content(T, k) {
      const { H, u, m } = T;
      const [name, line] = C.days[(k - 1) % C.days.length];
      const els = bleed(T, { k }, 0.15, 0.55);
      const w = T.W - 2 * m;
      const day = txt(T, 'title', name, { ...S.display, size: fillSize(T, S.display, LONGEST_DAY, Math.min(w, T.W * (T.wide ? 0.5 : 0.84))), upper: true, color: WHITE, x: m, w });
      const bd = txt(T, 'body', line, { ...S.italic, size: T.wide ? 34 : 40, color: WHITE, x: m, w: Math.min(w, 760 * u) });
      stack([day, bd], { bottom: T.bottom - (T.tall ? H * 0.06 : 0), gaps: [14 * u] });
      return [...els, pageNo(T), day, bd];
    },
    end(T) {
      const { u } = T;
      const els = bleed(T, { k: 8 }, 0.4, 0.5);
      const { x, w } = column(T, 0.8);
      const ti = txt(T, 'title', C.end, { ...S.italic, size: Math.min(130, fillSize(T, S.italic, C.end, w)), color: WHITE, align: 'center', x, w });
      const hd = txt(T, 'handle', '{handle}', { ...S.label, color: WHITE, align: 'center', x, w });
      stack([ti, hd], { middle: storyMiddle(T), gaps: [26 * u] });
      return [...els, ti, hd];
    },
  };
}

const kit = makeKit(DAILY, S, [
  ['dy-morning', 'Good morning', 'day', goodMorning, { a: 'GOOD', b: 'MORNING', k: 0 }, { photos: 1 }],
  ['dy-status', 'Status: active', 'day', statusCard, { def: 'Time: the indefinite continued progress of existence and events that occur in an apparently irreversible succession from the past, through the present, into the future.', motto: 'Time and tide wait for none', status: 'Status:', state: 'Active', k: 1 }, { photos: 1 }],
  ['dy-dateline', 'Dateline', 'day', dateline, { place: 'mason coffee', by: 'Instastory by', k: 2 }, { photos: 1 }],
  ['dy-again', 'Just like that', 'words', justLikeThat, { a: 'and', b: 'just like that it’s', c: 'again', k: 3 }, { photos: 1 }],
  ['dy-playing', 'Now playing', 'mood', nowPlaying, { label: 'Now playing', song: 'Slow Sunday', artist: 'The Morning Club', from: '1:24', to: '-2:31', k: 4 }, { photos: 2 }],
  ['dy-weekend', 'Weekend mode', 'mood', weekendMode, { title: 'weekend mode', note: 'Out of office until Monday', k: 5 }, { photos: 1 }],
  ['dy-location', 'Location', 'day', locationStamp, { place: 'Lisbon, Portugal', coords: '38.7223° N · 9.1393° W', k: 0 }, { photos: 1 }],
  ['dy-film', 'Film date', 'day', filmDate, { roll: 'ROLL 03 · FRAME 24', k: 1 }, { photos: 1 }],
  ['dy-night', 'Good night', 'words', goodNight, { title: 'good night', note: 'see you tomorrow', k: 2 }, { photos: 1 }],
  ['dy-count', 'Day count', 'day', dayCount, { label: '30 days of slow mornings', n: 12, of: 30, note: 'Coffee before the phone, every single day.', k: 3 }, { photos: 1 }],
  ['dy-month', 'Hello month', 'words', helloMonth, { hello: 'hello', note: 'New month, new pages', k: 4 }, { photos: 1 }],
  ['dy-mood', 'Mood slider', 'mood', moodSlider, { q: 'Today’s mood?', at: 0.74, k: 5 }, { photos: 1 }],
], [
  ['dyc-week', 'My week', 'day', weekCarousel, {
    title: 'my week', sub: 'Seven days, seven photos', end: 'see you next week',
    days: [['Monday', 'A slow start and a strong coffee.'], ['Tuesday', 'Long walk, short list.'], ['Wednesday', 'Halfway there, and the sun came out.'], ['Thursday', 'Dinner with old friends.'], ['Friday', 'Flowers for no reason.'], ['Saturday', 'Market, lake, a nap.'], ['Sunday', 'Nothing planned, on purpose.']],
  }, { count: 9 }],
]);

export const DAILY_TEMPLATES = kit.templates;
export const DAILY_CAROUSELS = kit.carousels;
