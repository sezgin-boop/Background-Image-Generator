// Layouts: blueprints for the trend kits (creators, wellness, finance & professionals), after the
// carousel styles people post now: an iOS note, a search-bar hook, a chat thread, scrapbook
// polaroids, a newspaper front page, big numbers, a film-strip portfolio and a gentle reminder; and
// carousels: notes, myth vs fact, an editorial issue, and seamless ones whose line or film strip
// runs on across every page (one long element, shifted page by page, so it meets at the seams).

import { txt, pic, box, ico, stack, handleLine, counter, swipe } from './tpl-kit.js';
import { title, label, body, button, hair, fillSize, place } from './niche-kit.js';

// The look of a phone's own apps (notes, messages, search).
const IOS = { yellow: '#e2a300', gray: '#8e8e93', ink: '#1c1c1e', faint: '#c7c7cc', blue: '#0a84ff', bubble: '#e9e9eb', card: '#ffffff' };
const UI = { font: 'inter' };

/** Which page of the carousel this is (0 = the cover) and how many there are. */
const pageOf = (T) => ({ i: Math.max(0, (T.tokens.page || 1) - 1), n: Math.max(1, T.tokens.pages || 1) });

/** Turn an element about a point (degrees), moving its center with it. */
export function turnAbout(el, cx, cy, deg) {
  const a = (deg * Math.PI) / 180;
  const ex = el.x + el.w / 2 - cx;
  const ey = el.y + el.h / 2 - cy;
  el.x = cx + ex * Math.cos(a) - ey * Math.sin(a) - el.w / 2;
  el.y = cy + ex * Math.sin(a) + ey * Math.cos(a) - el.h / 2;
  el.rot = (el.rot || 0) + deg;
  return el;
}

// ---------------------------------------------------------------- an iOS note

/**
 * A note from the phone's Notes app: the yellow back arrow and Done, a date, a bold title and a
 * checklist (done items ticked and grey). Wide pages put a hook beside it.
 * C: { folder, date, title, items: [[text, done]], hook, k }
 */
function noteCard(T, C, { x, y, w, maxH, fs }) {
  const { u } = T;
  const p = 54 * u;
  const ix = x + p;
  const iw = w - 2 * p;
  const back = ico(T, 'note-back', 'back', { size: 40, weight: 2.6, color: IOS.yellow, x: ix - 12 * u, y: 0 });
  const folder = txt(T, 'note-folder', C.folder || 'Notes', { ...UI, weight: 500, size: fs * 0.86, color: IOS.yellow, hug: true, x: ix + 30 * u });
  const done = txt(T, 'note-done', 'Done', { ...UI, weight: 700, size: fs * 0.86, color: IOS.yellow, hug: true, right: x + w - p });
  const date = txt(T, 'note-date', C.date || 'Today at 9:41', { ...UI, weight: 500, size: fs * 0.6, color: IOS.gray, align: 'center', x: ix, w: iw });
  const ti = txt(T, 'title', C.title, { ...UI, weight: 800, size: fs * 1.6, lh: 1.08, spacing: -0.02, color: IOS.ink, x: ix, w: iw });
  const ind = (fs + 26) * u;
  const els = [];
  const rows = (C.items || []).map(([text, ok], i) => {
    const mark = ico(T, `check${i + 1}`, ok ? 'checkCircle' : 'circle', { size: fs + 6, weight: 1.8, color: ok ? IOS.yellow : IOS.faint, x: ix, y: 0 });
    const t = txt(T, `item${i + 1}`, text, { ...UI, weight: 400, size: fs, lh: 1.3, color: ok ? IOS.gray : IOS.ink, x: ix + ind, w: iw - ind });
    els.push(mark, t);
    return { h: Math.max(t.h, mark.h), set y(v) { t.y = v; mark.y = v + (Math.min(t.h, fs * 1.3 * u) - mark.h) / 2; } };
  });
  const bar = { h: Math.max(back.h, folder.h), set y(v) { back.y = v + (this.h - back.h) / 2; folder.y = v + (this.h - folder.h) / 2; done.y = folder.y; } };
  const inner = [bar, date, ti, ...rows];
  const gaps = [26 * u, 18 * u, 34 * u, ...rows.map(() => 22 * u)];
  const ch = Math.min(maxH, inner.reduce((s, e) => s + e.h, 0) + gaps.slice(0, inner.length - 1).reduce((a, b) => a + b, 0) + 2 * p);
  const card = box(T, 'note-card', { fill: IOS.card, radius: 46, shadow: 0.32, x, y, w, h: ch });
  stack(inner, { top: y + p * 0.8, gaps });
  return { card, els: [card, back, folder, done, date, ti, ...els] };
}

export function notes(T, S, C) {
  const { W, u, m } = T;
  const fs = T.tall ? 46 : T.wide ? 26 : 32;
  if (T.wide) {
    const hw = W * 0.4;
    const hook = title(T, S, 'hook', C.hook, { size: 86, lh: 1.0, x: m, w: hw });
    const hd = handleLine(T, { ...S.label, size: 22, color: T.muted, x: m, w: hw });
    stack([hook, hd], { middle: (T.top + T.bottom) / 2, gaps: [30 * u] });
    const cw = W - 2 * m - hw - 70 * u;
    const nc = noteCard(T, C, { x: W - m - cw, y: T.top, w: cw, maxH: T.bottom - T.top, fs });
    nc.card.y = (T.top + T.bottom - nc.card.h) / 2;
    const dy = nc.card.y - T.top;
    nc.els.slice(1).forEach((e) => (e.y += dy));
    return [hook, hd, ...nc.els];
  }
  const nc = noteCard(T, C, { x: m, y: T.top, w: W - 2 * m, maxH: T.bottom - T.top - 80 * u, fs });
  const hd = handleLine(T, { ...S.label, size: 22, color: T.muted, align: 'center', bottom: T.bottom });
  // The note in the middle of the room left above the handle.
  const top = T.top + Math.max(0, (hd.y - 40 * u - T.top - nc.card.h) / 2);
  const dy = top - nc.card.y;
  nc.els.forEach((e) => (e.y += dy));
  return [...nc.els, hd];
}

// ---------------------------------------------------------------- a search-bar hook

/** A search bar with the question typed in (and suggestions under it), then the answer, big. C: { query, hints, answer, sub } */
export function searchHook(T, S, C) {
  const { W, u, m } = T;
  const pw = T.wide ? W * 0.6 : W - 2 * m;
  const px = T.wide ? m : (W - pw) / 2;
  const ph = (T.wide ? 92 : 112) * u;
  const fs = T.wide ? 32 : 38;
  const pill = box(T, 'search-bar', { kind: 'pill', fill: '#ffffff', shadow: 0.3, opacity: 0.97, x: px, y: 0, w: pw, h: ph });
  const mag = ico(T, 'search-icon', 'search', { size: fs + 6, weight: 2.4, color: IOS.gray, x: px + 36 * u, y: 0 });
  const tx = px + 36 * u + (fs + 26) * u;
  const room = pw - (tx - px) - 60 * u;
  let q = txt(T, 'query', C.query, { ...UI, weight: 500, size: fs, color: IOS.ink, hug: true, x: tx });
  if (q.w > room) q = txt(T, 'query', C.query, { ...UI, weight: 500, size: fs, color: IOS.ink, x: tx, w: room });
  const cur = box(T, 'cursor', { fill: IOS.blue, radius: 2, x: q.x + q.w + 2 * u, y: 0, w: 4 * u, h: fs * 1.15 * u });
  const hints = (C.hints || []).map((hText, i) => {
    const ic = ico(T, `hint-icon${i + 1}`, 'search', { size: fs * 0.7, weight: 2, color: T.muted, x: px + 44 * u, y: 0, opacity: 0.8 });
    const t = txt(T, `hint${i + 1}`, hText, { ...UI, weight: 500, size: fs * 0.72, color: T.muted, x: px + 44 * u + fs * 1.2 * u, w: pw - 120 * u, opacity: 0.85 });
    return { els: [ic, t], h: t.h, set y(v) { t.y = v; ic.y = v + (t.h - ic.h) / 2; } };
  });
  const bar = { h: ph, set y(v) { pill.y = v; mag.y = v + (ph - mag.h) / 2; q.y = v + (ph - q.h) / 2; cur.y = v + (ph - cur.h) / 2; } };
  const ans = title(T, S, 'title', C.answer, { size: T.tall ? 116 : T.wide ? 84 : 96, lh: 0.98, x: px, w: pw });
  const sub = body(T, S, 'body', C.sub, { size: T.tall ? 36 : 30, x: px, w: pw * 0.92 });
  const sw = swipe(T, 'Swipe');
  const blocks = [bar, ...hints, ans, sub];
  const gaps = [26 * u, ...hints.map((_, i) => (i === hints.length - 1 ? 90 * u : 14 * u)), 26 * u];
  if (!hints.length) gaps[0] = 90 * u;
  if (T.tall) stack(blocks, { top: T.top + (T.bottom - T.top) * 0.16, gaps });
  else stack(blocks, { middle: (T.top + sw[0].y) / 2, gaps });
  return [pill, mag, q, cur, ...hints.flatMap((h) => h.els), ans, sub, ...sw];
}

// ---------------------------------------------------------------- a chat thread

/** Message bubbles (theirs grey on the left, yours blue on the right) under a contact. C: { name, status, msgs: [[side, text]], foot, k } */
export function chat(T, S, C) {
  const { W, u, m } = T;
  const colX = T.wide ? W * 0.3 : m;
  const colW = T.wide ? W * 0.4 : W - 2 * m;
  const fs = T.tall ? 46 : T.wide ? 28 : 34;
  const d = (T.tall ? 140 : 96) * u;
  const av = pic(T, 'photo', { shape: 'circle', x: colX + colW / 2 - d / 2, y: 0, w: d, h: d, k: C.k ?? 0 });
  const nm = txt(T, 'name', C.name, { ...UI, weight: 600, size: fs * 0.8, color: T.ink, align: 'center', x: colX, w: colW });
  const st = txt(T, 'status', C.status || 'Today 9:41', { ...UI, weight: 500, size: fs * 0.6, color: T.muted, align: 'center', x: colX, w: colW });
  const maxW = colW * 0.78;
  const bubbles = C.msgs.map(([side, text], i) => {
    const mine = side === 'r';
    const style = { ...UI, weight: 400, size: fs, lh: 1.25, color: mine ? '#ffffff' : IOS.ink, bgMode: 'box', bg: mine ? IOS.blue : IOS.bubble, bgRadius: 0.62, bgPad: 0.5 };
    let el = txt(T, `msg${i + 1}`, text, { ...style, hug: true, x: colX });
    if (el.w > maxW) el = txt(T, `msg${i + 1}`, text, { ...style, x: colX, w: maxW });
    el.x = mine ? colX + colW - el.w : colX;
    return el;
  });
  const foot = C.foot ? txt(T, 'body', C.foot, { ...S.label, size: 20, color: T.muted, align: 'center', x: colX, w: colW }) : handleLine(T, { ...S.label, size: 22, color: T.muted, align: 'center', x: colX, w: colW });
  const gaps = [16 * u, 4 * u, 60 * u, ...bubbles.map((_, i) => (i < bubbles.length - 1 && C.msgs[i][0] === C.msgs[i + 1][0] ? 10 * u : 22 * u))];
  stack([av, nm, st, ...bubbles, foot], { middle: (T.top + T.bottom) / 2, gaps: [...gaps.slice(0, 3 + bubbles.length - 1), 60 * u] });
  return [av, nm, st, ...bubbles, foot];
}

// ---------------------------------------------------------------- scrapbook polaroids

/** One polaroid (a white frame, the photo, a handwritten caption and a strip of tape), turned. */
export function polaroid(T, S, i, { x, y, w, rot, caption, k }) {
  const { u } = T;
  const b = w * 0.06;
  const h = w * 1.2;
  const frame = box(T, `polaroid${i}`, { fill: '#fbfaf6', radius: 4, shadow: 0.5, x, y, w, h });
  const ph = pic(T, `photo${i > 1 ? i : ''}`, { x: x + b, y: y + b, w: w - 2 * b, h: w - 2 * b, k });
  const cap = txt(T, `caption${i}`, caption, { font: 'caveat', weight: 700, size: (w / u) * 0.1, color: '#2b2622', align: 'center', x: x + b, w: w - 2 * b, lh: 1 });
  cap.y = y + w - b + (h - w + b - cap.h) / 2;
  const tw = w * 0.38;
  const tape = box(T, `tape${i}`, { fill: '#efe1c0', opacity: 0.82, x: x + (w - tw) / 2, y: y - w * 0.045, w: tw, h: w * 0.1, rot: i % 2 ? -7 : 6 });
  const cx = x + w / 2;
  const cy = y + h / 2;
  [frame, ph, cap, tape].forEach((e) => turnAbout(e, cx, cy, rot));
  return [frame, ph, cap, tape];
}

/** Two or three polaroids taped down, a handwritten title and a note. C: { title, captions, note } */
export function polaroids(T, S, C) {
  const { W, H, u, m } = T;
  const cap = (i) => C.captions[i % C.captions.length];
  const head = txt(T, 'title', C.title, { font: 'caveat', weight: 700, size: T.tall ? 130 : T.wide ? 96 : 104, lh: 0.95, color: T.ink, align: T.wide ? 'left' : 'center', x: m, w: T.wide ? W * 0.3 : W - 2 * m });
  const note = body(T, S, 'body', C.note, { size: T.tall ? 32 : 26, align: T.wide ? 'left' : 'center', x: m, w: T.wide ? W * 0.3 : W - 2 * m });
  let shots;
  if (T.wide) {
    stack([head, note], { middle: H / 2, gaps: [20 * u] });
    const pw = W * 0.19;
    const x0 = W * 0.36;
    shots = [0, 1, 2].flatMap((i) => polaroid(T, S, i + 1, { x: x0 + i * pw * 1.08, y: H / 2 - pw * 0.6 + (i === 1 ? -30 : 24) * u, w: pw, rot: [-6, 3, -2][i], caption: cap(i), k: (C.k ?? 0) + i }));
  } else {
    const pw = T.tall ? W * 0.53 : W * 0.43;
    stack([head, note], { bottom: T.bottom, gaps: [16 * u] });
    const room = head.y - 50 * u - T.top;
    if (T.tall) {
      shots = [
        ...polaroid(T, S, 1, { x: m + 10 * u, y: T.top + 40 * u, w: pw, rot: -6, caption: cap(0), k: C.k ?? 0 }),
        ...polaroid(T, S, 2, { x: W - m - pw - 10 * u, y: T.top + 40 * u + Math.min(room - pw * 1.25, pw * 1.02), w: pw, rot: 5, caption: cap(1), k: (C.k ?? 0) + 1 }),
      ];
    } else {
      const y = T.top + Math.max(20 * u, (room - pw * 1.2) / 2);
      shots = [
        ...polaroid(T, S, 1, { x: W / 2 - pw * 0.98, y, w: pw, rot: -6, caption: cap(0), k: C.k ?? 0 }),
        ...polaroid(T, S, 2, { x: W / 2 - pw * 0.02, y: y + 18 * u, w: pw, rot: 5, caption: cap(1), k: (C.k ?? 0) + 1 }),
      ];
    }
  }
  return [...shots, head, note];
}

// ---------------------------------------------------------------- a newspaper front page

/** The name of the paper, rules and a dateline: { els, h, set y }. */
function masthead(T, S, C, { x, w, size }) {
  const { u } = T;
  const name = txt(T, 'masthead', C.paper, { ...S.display, size: Math.min(size, fillSize(T, S.display, C.paper, w * 0.98)), align: 'center', lh: 1, x, w });
  const r1 = hair(T, 'rule1', x, 0, w, { opacity: 0.85 });
  r1.h = 3 * u;
  const r2 = hair(T, 'rule2', x, 0, w, { opacity: 0.6 });
  const ds = { ...S.label, size: 18, color: T.ink };
  const left = txt(T, 'issue', C.issue, { ...ds, hug: true, x });
  const mid = txt(T, 'date', C.date, { ...ds, hug: true, cx: x + w / 2 });
  const right = txt(T, 'handle', '{handle}', { ...ds, hug: true, right: x + w });
  const r3 = hair(T, 'rule3', x, 0, w, { opacity: 0.6 });
  const g = 12 * u;
  const h = name.h + 18 * u + r1.h + 6 * u + r2.h + g + left.h + g + r3.h;
  return {
    els: [name, r1, r2, left, mid, right, r3], h,
    set y(v) {
      name.y = v;
      r1.y = v + name.h + 18 * u;
      r2.y = r1.y + r1.h + 6 * u;
      left.y = mid.y = right.y = r2.y + r2.h + g;
      r3.y = left.y + left.h + g;
    },
  };
}

/** Text in columns with thin rules between them. Returns { els, h, set y }. */
function columns(T, S, texts, { x, w, n, size }) {
  const { u } = T;
  const g = 34 * u;
  const cw = (w - g * (n - 1)) / n;
  const cols = texts.slice(0, n).map((t, i) => txt(T, `column${i + 1}`, t, { ...S.text, size, lh: 1.45, color: T.ink, x: x + i * (cw + g), w: cw }));
  const h = Math.max(...cols.map((c) => c.h));
  const rules = cols.slice(1).map((c, i) => box(T, `col-rule${i + 1}`, { kind: 'line', fill: T.ink, opacity: 0.25, x: c.x - g / 2 - u, y: 0, w: 2 * u, h }));
  return { els: [...cols, ...rules], h, set y(v) { cols.forEach((c) => (c.y = v)); rules.forEach((r) => (r.y = v)); } };
}

/**
 * A newspaper front page: the paper's name, rules and a dateline, a headline and deck, a photo
 * with a caption and the story in columns. C: { paper, issue, date, headline, deck, cols, caption, k }
 */
export function newspaper(T, S, C) {
  const { W, u, m } = T;
  const x = m;
  const w = W - 2 * m;
  const mh = masthead(T, S, C, { x, w, size: T.wide ? 120 : 150 });
  const cap = txt(T, 'caption', C.caption, { ...S.text, italic: true, size: 18, color: T.muted, x, w });
  if (T.wide) {
    mh.y = T.top;
    const top = T.top + mh.h + 34 * u;
    const pw = w * 0.38;
    place(T, [cap], x, pw);
    const ph = pic(T, 'photo', { x, y: top, w: pw, h: T.bottom - top - cap.h - 12 * u, k: C.k ?? 0 });
    cap.y = ph.y + ph.h + 10 * u;
    const rx = x + pw + 44 * u;
    const rw = w - pw - 44 * u;
    const cols = columns(T, S, C.cols, { x: rx, w: rw, n: 2, size: 19 });
    const [h2, d2] = [title(T, S, 'title', C.headline, { size: 60, lh: 1.02, x: rx, w: rw }), txt(T, 'deck', C.deck, { ...S.italic, size: 26, lh: 1.3, color: T.muted, x: rx, w: rw })];
    stack([h2, d2, cols], { top, gaps: [14 * u, 24 * u] });
    return [...mh.els, ph, cap, h2, d2, ...cols.els];
  }
  const head = title(T, S, 'title', C.headline, { size: T.tall ? 106 : 74, lh: 1.02, align: 'center', x, w });
  const deck = txt(T, 'deck', C.deck, { ...S.italic, size: T.tall ? 38 : 28, lh: 1.3, color: T.muted, align: 'center', x: x + w * 0.06, w: w * 0.88 });
  if (T.tall) {
    const cols = columns(T, S, C.cols, { x, w, n: 2, size: 28 });
    stack([mh, head, deck], { top: T.top, gaps: [40 * u, 22 * u] });
    cols.y = T.bottom - cols.h;
    const top = deck.y + deck.h + 40 * u;
    const phH = T.bottom - cols.h - 34 * u - cap.h - 12 * u - top;
    const ph = pic(T, 'photo', { x, y: top, w, h: phH, k: C.k ?? 0 });
    cap.y = ph.y + ph.h + 12 * u;
    return [...mh.els, head, deck, ph, cap, ...cols.els];
  }
  // Square and 4:5: the photo beside one column.
  stack([mh, head, deck], { top: T.top, gaps: [30 * u, 16 * u] });
  const top = deck.y + deck.h + 30 * u;
  const pw = w * 0.48;
  place(T, [cap], x, pw);
  const ph = pic(T, 'photo', { x, y: top, w: pw, h: T.bottom - top - cap.h - 10 * u, k: C.k ?? 0 });
  cap.y = ph.y + ph.h + 10 * u;
  const one = columns(T, S, [C.cols.join(' ')], { x: x + pw + 36 * u, w: w - pw - 36 * u, n: 1, size: T.square ? 19 : 21 });
  one.y = top;
  return [...mh.els, head, deck, ph, cap, ...one.els];
}

// ---------------------------------------------------------------- big numbers

/** Big numbers in the accent, each with what it means, between thin rules. C: { label, title, rows: [[num, text]], source } */
export function bigNumbers(T, S, C) {
  const { W, u, m } = T;
  const w = W - 2 * m;
  const lab = label(T, S, 'label', C.label, { x: m + 54 * u, w: w - 54 * u });
  const ic = ico(T, 'icon', 'trendUp', { size: 40, weight: 2.4, color: T.accent, x: m, y: 0 });
  const ti = title(T, S, 'title', C.title, { size: T.tall ? 108 : T.wide ? 68 : 80, lh: 1.02, w: T.wide ? w * 0.6 : w });
  const src = txt(T, 'body', C.source, { ...S.text, size: 18, color: T.muted, w });
  const out = [lab, ic, ti, src];
  const lead = { h: lab.h, set y(v) { ic.y = v + (lab.h - ic.h) / 2; lab.y = v; } };
  if (T.wide) {
    const n = C.rows.length;
    const g = 50 * u;
    const cw = (w - g * (n - 1)) / n;
    const cells = C.rows.map(([num, text], i) => {
      const x = m + i * (cw + g);
      const r = hair(T, `rule${i + 1}`, x, 0, cw, { opacity: 0.35 });
      const nm = txt(T, `num${i + 1}`, num, { ...S.num, size: Math.min(150, fillSize(T, S.num, num, cw)), color: T.accent, x, w: cw });
      const tx = body(T, S, `note${i + 1}`, text, { size: 26, x, w: cw });
      out.push(r, nm, tx);
      return { h: r.h + 20 * u + nm.h + 10 * u + tx.h, set y(v) { r.y = v; nm.y = v + r.h + 20 * u; tx.y = nm.y + nm.h + 10 * u; } };
    });
    const hh = Math.max(...cells.map((c) => c.h));
    const row = { h: hh, set y(v) { cells.forEach((c) => (c.y = v)); } };
    stack([lead, ti, row, src], { middle: (T.top + T.bottom) / 2, gaps: [20 * u, 60 * u, 40 * u] });
    return out;
  }
  const size = T.tall ? 190 : 120;
  const rows = C.rows.map(([num, text], i) => {
    const r = hair(T, `rule${i + 1}`, m, 0, w, { opacity: 0.35 });
    const nw = w * 0.46;
    const nm = txt(T, `num${i + 1}`, num, { ...S.num, size: Math.min(size, fillSize(T, S.num, num, nw)), color: T.accent, x: m, w: nw });
    const tx = body(T, S, `note${i + 1}`, text, { size: T.tall ? 38 : 28, x: m + nw + 30 * u, w: w - nw - 30 * u });
    out.push(r, nm, tx);
    const h = Math.max(nm.h, tx.h) + 30 * u + r.h;
    return { h, set y(v) { r.y = v; nm.y = v + r.h + 22 * u; tx.y = nm.y + (nm.h - tx.h) / 2; } };
  });
  stack([lead, ti, ...rows, src], { middle: (T.top + T.bottom) / 2, gaps: [20 * u, 50 * u, ...rows.map(() => 6 * u)] });
  return out;
}

// ---------------------------------------------------------------- a film-strip portfolio

/** A strip of film (holes along its edges) with photos in its frames. Vertical on 9:16 pages. C: { label, title, note, k } */
export function filmStrip(T, S, C) {
  const { W, H, u, m } = T;
  const lab = label(T, S, 'label', C.label, { align: T.wide ? 'left' : 'center' });
  const ti = title(T, S, 'title', C.title, { size: T.tall ? 100 : T.wide ? 78 : 84, lh: 1, align: T.wide ? 'left' : 'center' });
  const note = body(T, S, 'body', C.note, { size: T.wide ? 24 : 28, align: T.wide ? 'left' : 'center' });
  const out = [];
  if (T.tall) {
    stack([lab, ti, note], { top: T.top, gaps: [18 * u, 18 * u] });
    const sw = W * 0.62;
    const sx = (W - sw) / 2;
    const sy = note.y + note.h + 60 * u;
    const strip = box(T, 'film', { kind: 'film', fill: '#121214', x: sx, y: sy, w: sw, h: H - sy + 20 * u, radius: 4 });
    const fw = sw * 0.68;
    const fh = fw * 0.72;
    const gap = sw * 0.08;
    out.push(strip);
    for (let i = 0; i < 3; i++) out.push(pic(T, i ? `photo${i + 1}` : 'photo', { x: sx + (sw - fw) / 2, y: sy + gap + i * (fh + gap), w: fw, h: fh, k: (C.k ?? 0) + i }));
    return [...out, lab, ti, note];
  }
  const n = T.wide ? 4 : 2;
  const sh = T.wide ? H * 0.44 : W * 0.46;
  if (T.wide) {
    place(T, [lab, ti, note], m, W * 0.5);
    stack([lab, ti, note], { top: T.top, gaps: [14 * u, 14 * u] });
  } else stack([lab, ti, note], { top: T.top, gaps: [18 * u, 18 * u] });
  const sy = T.wide ? T.bottom - sh : Math.min(note.y + note.h + 70 * u, T.bottom - sh);
  const strip = box(T, 'film', { kind: 'film', fill: '#121214', x: -20 * u, y: sy, w: W + 40 * u, h: sh, radius: 0 });
  const fh = sh * 0.66;
  const fw = fh * 1.4;
  const gap = (W - n * fw) / n;
  out.push(strip);
  for (let i = 0; i < n; i++) out.push(pic(T, i ? `photo${i + 1}` : 'photo', { x: gap / 2 + i * (fw + gap), y: sy + (sh - fh) / 2, w: fw, h: fh, k: (C.k ?? 0) + i }));
  return [...out, lab, ti, note];
}

// ---------------------------------------------------------------- a gentle reminder

/** A soft card with a small label, a reminder in the italic voice and a sign-off. C: { label, text, sign } */
export function reminder(T, S, C) {
  const { W, u, m } = T;
  const cw = T.wide ? W * 0.52 : T.tall ? W - 2 * m : W * 0.8;
  const x = (W - cw) / 2;
  const p = (T.tall ? 80 : 64) * u;
  const ic = ico(T, 'icon', 'sparkle', { size: 46, filled: true, color: T.accent, cx: W / 2, y: 0 });
  const lab = txt(T, 'label', C.label, { ...S.label, size: 22, color: T.accent === '#ffffff' ? S.cardInk : T.accent, align: 'center', x: x + p, w: cw - 2 * p });
  const tx = txt(T, 'quote', C.text, { ...S.italic, size: T.tall ? 108 : T.wide ? 66 : 80, lh: 1.08, color: S.cardInk, align: 'center', x: x + p, w: cw - 2 * p });
  const sg = txt(T, 'body', C.sign, { ...S.text, size: T.tall ? 28 : 24, color: S.cardMuted, align: 'center', x: x + p, w: cw - 2 * p });
  const inner = [ic, lab, tx, sg];
  const gaps = [22 * u, 40 * u, 40 * u];
  const ch = inner.reduce((s, e) => s + e.h, 0) + gaps.reduce((a, b) => a + b, 0) + 2 * p;
  const hd = handleLine(T, { ...S.label, size: 22, color: T.muted, align: 'center', bottom: T.bottom });
  const y = T.top + Math.max(0, (hd.y - 30 * u - T.top - ch) / 2);
  const card = box(T, 'card', { fill: S.card, radius: 60, shadow: 0.22, opacity: 0.92, x, y, w: cw, h: ch });
  stack(inner, { top: y + p, gaps });
  return [card, ...inner, hd];
}

// ---------------------------------------------------------------- carousels

/** A carousel of iOS notes: a hook with a note peeking in, a note per page, a save-it note. C: { folder, label, cover, notes: [{ title, items }], end } */
export function notesCarousel(S, C) {
  return {
    cover(T) {
      const { W, H, u, m } = T;
      const lab = label(T, S, 'label', C.label);
      const ti = title(T, S, 'title', C.cover, { size: T.wide ? 86 : T.tall ? 124 : 100, lh: 0.98, w: T.wide ? W * 0.44 : W - 2 * m });
      const sw = swipe(T);
      stack([lab, ti], { top: T.top, gaps: [20 * u] });
      const fs = T.tall ? 46 : T.wide ? 26 : 32;
      const first = C.notes[0];
      const x = T.wide ? W * 0.52 : m;
      const w = T.wide ? W - m - x : W - 2 * m;
      const nc = noteCard(T, { folder: C.folder, date: 'Pinned', title: first.title, items: first.items }, { x, y: 0, w, maxH: H, fs });
      // The note slides in from the foot of the page, cut off by it.
      const y = T.wide ? T.top + 30 * u : Math.max(ti.y + ti.h + 60 * u, H - nc.card.h * 0.7);
      nc.els.forEach((e) => (e.y += y));
      nc.card.h = Math.max(nc.card.h, H - y + 60 * u);
      if (!T.wide) sw.forEach((e) => (e.y = ti.y + ti.h + 26 * u));
      return [lab, ti, ...nc.els, ...sw];
    },
    content(T, k) {
      const n = C.notes[k % C.notes.length] || C.notes[0];
      return [...notes(T, S, { folder: C.folder, date: `Note ${k + 1}`, title: n.title, items: n.items, hook: n.title }), counter(T)];
    },
    end(T) {
      return notes(T, S, { folder: C.folder, date: 'Saved', title: C.end || 'Save this note', items: [['Save it for later', true], ['Send it to a friend who needs it', true], ['Follow {handle} for more', false]], hook: C.end || 'Save this note' });
    },
  };
}

/** Myth vs fact: a cover, a page per pair (the myth crossed out, the fact on the accent), an end page. C: { label, title, pairs: [[myth, fact]], end } */
export function mythFactCarousel(S, C) {
  return {
    cover(T) {
      const { W, u, m } = T;
      const lab = label(T, S, 'label', C.label, { align: 'center', x: m, w: W - 2 * m });
      const ti = title(T, S, 'title', C.title, { size: T.wide ? 104 : T.tall ? 132 : 112, lh: 0.96, align: 'center', x: W * 0.08, w: W * 0.84 });
      const myth = txt(T, 'tag1', 'Myth', { ...S.label, size: 22, color: S.cardInk, bgMode: 'box', bg: S.card, bgRadius: 1, bgPad: 0.8, hug: true, x: 0 });
      const vs = txt(T, 'vs', 'vs', { ...S.italic, size: 40, color: T.muted, hug: true, x: 0 });
      const fact = txt(T, 'tag2', 'Fact', { ...S.label, size: 22, color: T.onAccent, bgMode: 'box', bg: T.accent, bgRadius: 1, bgPad: 0.8, hug: true, x: 0 });
      const rowW = myth.w + vs.w + fact.w + 40 * u;
      myth.x = W / 2 - rowW / 2;
      vs.x = myth.x + myth.w + 20 * u;
      fact.x = vs.x + vs.w + 20 * u;
      const row = { h: Math.max(myth.h, vs.h), set y(v) { myth.y = fact.y = v + (this.h - myth.h) / 2; vs.y = v + (this.h - vs.h) / 2; } };
      const sw = swipe(T);
      stack([lab, ti, row], { middle: (T.top + T.bottom) / 2 - 20 * u, gaps: [26 * u, 50 * u] });
      return [lab, ti, myth, vs, fact, ...sw];
    },
    content(T, k) {
      const { W, u, m } = T;
      const [myth, fact] = C.pairs[(k - 1) % C.pairs.length];
      const side = T.wide;
      const cw = side ? (W - 2 * m - 40 * u) / 2 : W - 2 * m;
      const p = 48 * u;
      const card = (role, ox, fill, glyph, head, text, ink, accentCard) => {
        const ic = ico(T, `${role}-icon`, glyph, { size: 44, weight: 2.2, color: ink, x: ox + p, y: 0 });
        const hd = txt(T, `${role}-label`, head, { ...S.label, size: 22, color: ink, hug: true, x: ox + p + 60 * u });
        const tx = txt(T, `${role}-text`, text, { ...(accentCard ? S.display : S.text), size: accentCard ? (T.tall ? 60 : 46) : T.tall ? 40 : 32, lh: accentCard ? 1.08 : 1.35, color: ink, opacity: accentCard ? 1 : 0.8, x: ox + p, w: cw - 2 * p });
        const h = Math.max(ic.h, hd.h) + 26 * u + tx.h + 2 * p;
        const bx = box(T, role, { fill, radius: 36, shadow: accentCard ? 0.3 : 0.15, opacity: accentCard ? 1 : 0.9, x: ox, y: 0, w: cw, h });
        return { els: [bx, ic, hd, tx], h, set y(v) { bx.y = v; ic.y = v + p; hd.y = v + p + (ic.h - hd.h) / 2; tx.y = v + p + Math.max(ic.h, hd.h) + 26 * u; } };
      };
      const a = card('myth', m, S.card, 'close', 'Myth', myth, S.cardMuted, false);
      const b = card('fact', side ? m + cw + 40 * u : m, T.accent, 'checkCircle', 'Fact', fact, T.onAccent, true);
      if (side) {
        const hh = Math.max(a.h, b.h);
        const y = (T.top + T.bottom - hh) / 2;
        a.y = y;
        b.y = y;
      } else stack([a, b], { middle: (T.top + T.bottom) / 2, gaps: [28 * u] });
      return [...a.els, ...b.els, counter(T)];
    },
    end(T) {
      const { W, u } = T;
      const ti = title(T, S, 'title', C.end || 'Which one surprised you?', { ...S.italic, size: T.wide ? 88 : 100, align: 'center', x: W * 0.1, w: W * 0.8 });
      const bd = body(T, S, 'body', 'Tell me in the comments, and save this for later.', { size: T.wide ? 28 : 34, align: 'center', x: W * 0.14, w: W * 0.72 });
      const row = { h: 60 * u };
      const hd = handleLine(T, { ...S.label, size: 22, color: T.muted, align: 'center' });
      stack([ti, bd, row, hd], { middle: (T.top + T.bottom) / 2, gaps: [26 * u, 50 * u, 40 * u] });
      const icons = ['comment', 'bookmark', 'send'].map((g, i) => ico(T, `act${i + 1}`, g, { size: 56, color: T.accent, cx: W / 2 + (i - 1) * 110 * u, cy: row.y + row.h / 2 }));
      return [ti, bd, ...icons, hd];
    },
  };
}

/**
 * Seamless: one thin line runs through every page (it starts on the cover and ends on the last
 * page), with a numbered stop on each page and its point beside it; up and down in turn.
 * C: { label, title, sub, points: [[head, text]], end, cta }
 */
export function lineCarousel(S, C) {
  const lineY = (T) => T.H * (T.wide ? 0.62 : T.tall ? 0.6 : 0.58);
  // Each page holds its own piece of the line, edge to edge (the cover's starts in it, the last
  // page's ends in it), so the pieces meet exactly at the seams.
  const thread = (T) => {
    const { W, u } = T;
    const { i, n } = pageOf(T);
    const x0 = i === 0 ? W * 0.56 : 0;
    const x1 = i === n - 1 ? W * 0.42 : W;
    return box(T, 'thread', { kind: 'rect', fill: T.ink, opacity: 0.55, x: x0, y: lineY(T) - 1.5 * u, w: Math.max(2 * u, x1 - x0), h: 3 * u });
  };
  const dot = (T, role, cx, d, o = {}) => box(T, role, { kind: 'circle', fill: o.fill || T.accent, stroke: o.stroke || 0, strokeColor: o.strokeColor, x: cx - d / 2, y: lineY(T) - d / 2, w: d, h: d });
  return {
    seamless: true,
    cover(T) {
      const { W, u, m } = T;
      const w = T.wide ? W * 0.5 : W - 2 * m;
      const lab = label(T, S, 'label', C.label, { w });
      const ti = title(T, S, 'title', C.title, { size: T.wide ? 92 : T.tall ? 120 : 100, lh: 0.98, w });
      const sub = body(T, S, 'body', C.sub, { size: T.wide ? 26 : 32, w: w * 0.9 });
      stack([lab, ti, sub], { bottom: lineY(T) - 90 * u, gaps: [20 * u, 24 * u] });
      const start = dot(T, 'start', W * 0.56, 22 * u);
      const sw = txt(T, 'swipe', 'Swipe', { ...S.label, size: 22, color: T.ink, hug: true, right: W - m, top: lineY(T) + 26 * u });
      return [thread(T), start, lab, ti, sub, sw];
    },
    content(T, k) {
      const { W, u, m } = T;
      const [head, text] = C.points[(k - 1) % C.points.length];
      const d = (T.tall ? 112 : 92) * u;
      const node = dot(T, 'node', W / 2, d);
      const num = txt(T, 'num', String(k).padStart(2, '0'), { ...S.label, size: T.tall ? 30 : 26, spacing: 0.04, color: T.onAccent, align: 'center', x: W / 2 - d / 2, w: d });
      num.y = lineY(T) - num.h / 2;
      const w = T.wide ? W * 0.56 : W - 2 * m;
      const x = (W - w) / 2;
      const hd = title(T, S, 'title', head, { size: T.wide ? 64 : T.tall ? 88 : 72, lh: 1.02, align: 'center', x, w });
      const tx = body(T, S, 'body', text, { size: T.wide ? 24 : T.tall ? 34 : 28, align: 'center', x: x + w * 0.05, w: w * 0.9 });
      const above = k % 2 === 1;
      if (above) stack([hd, tx], { bottom: lineY(T) - d / 2 - 60 * u, gaps: [18 * u] });
      else stack([hd, tx], { top: lineY(T) + d / 2 + 60 * u, gaps: [18 * u] });
      return [thread(T), node, num, hd, tx, counter(T)];
    },
    end(T) {
      const { W, u, m } = T;
      const w = T.wide ? W * 0.5 : W - 2 * m;
      const x = T.wide ? W * 0.46 : m;
      const end = dot(T, 'end', W * 0.42, 34 * u, { fill: 'none', stroke: 3, strokeColor: T.ink });
      const fin = dot(T, 'end-dot', W * 0.42, 14 * u);
      const ti = title(T, S, 'title', C.end, { ...S.italic, size: T.wide ? 80 : T.tall ? 104 : 88, x, w });
      const cta = button(T, S, 'cta', C.cta || 'Follow for more', { x });
      if (T.wide) stack([ti, cta], { bottom: lineY(T) - 70 * u, gaps: [30 * u] });
      else stack([ti, cta], { top: lineY(T) + 90 * u, gaps: [30 * u] });
      return [thread(T), end, fin, ti, cta, handleLine(T, { ...S.label, size: 22, color: T.muted, top: T.top })];
    },
  };
}

/**
 * Seamless: a strip of film runs across every page, its holes meeting at the seams, a frame on
 * each page. C: { label, title, items: [[name, line]], end, cta }
 */
export function filmCarousel(S, C) {
  const geo = (T) => {
    const { W, H } = T;
    // The holes are 0.19 of the strip's height apart: a page is a whole number of them.
    const want = T.wide ? H * 0.5 : T.tall ? W * 0.74 : T.square ? W * 0.42 : W * 0.52;
    const steps = Math.max(3, Math.round(W / (want * 0.19)));
    const sh = W / (steps * 0.19);
    const sy = T.wide ? H * 0.36 : T.tall ? H * 0.38 : T.square ? H * 0.28 : H * 0.3;
    return { sh, sy };
  };
  // Each page holds its own piece of the strip, edge to edge; the holes meet across the seams.
  const strip = (T) => {
    const { W } = T;
    const { sh, sy } = geo(T);
    const el = box(T, 'film', { kind: 'film', fill: '#121214', x: 0, y: sy, w: W, h: sh, radius: 0 });
    el.seam = true;
    return el;
  };
  const frame = (T, k) => {
    const { W } = T;
    const { sh, sy } = geo(T);
    const fh = sh * 0.66;
    const fw = Math.min(W * 0.78, fh * 1.4);
    return pic(T, 'photo', { x: (W - fw) / 2, y: sy + (sh - fh) / 2, w: fw, h: fh, k: (C.k ?? 0) + k });
  };
  return {
    seamless: true,
    cover(T) {
      const { W, u, m } = T;
      const { sy } = geo(T);
      const lab = label(T, S, 'label', C.label, { align: 'center', x: m, w: W - 2 * m });
      const ti = title(T, S, 'title', C.title, { size: T.wide ? 84 : T.tall ? 108 : 92, lh: 0.98, align: 'center', x: W * 0.08, w: W * 0.84 });
      stack([lab, ti], { bottom: sy - 60 * u, gaps: [18 * u] });
      const sw = swipe(T);
      return [strip(T), frame(T, 0), lab, ti, ...sw];
    },
    content(T, k) {
      const { W, u, m } = T;
      const { sh, sy } = geo(T);
      const [name, line] = C.items[(k - 1) % C.items.length];
      const nm = title(T, S, 'title', name, { size: T.wide ? 60 : T.tall ? 80 : 66, align: 'center', x: m, w: W - 2 * m });
      const ln = body(T, S, 'body', line, { size: T.wide ? 24 : 30, align: 'center', x: W * 0.12, w: W * 0.76 });
      const no = txt(T, 'frame-no', `${String(k).padStart(2, '0')}A`, { ...S.label, size: 20, color: T.muted, align: 'center', x: m, w: W - 2 * m });
      stack([no, nm, ln], { top: sy + sh + 50 * u, gaps: [16 * u, 14 * u] });
      return [strip(T), frame(T, k), counter(T), no, nm, ln];
    },
    end(T) {
      const { W, u, m } = T;
      const { sh, sy } = geo(T);
      const ti = title(T, S, 'title', C.end, { ...S.italic, size: T.wide ? 72 : T.tall ? 96 : 80, align: 'center', x: W * 0.1, w: W * 0.8 });
      const cta = button(T, S, 'cta', C.cta || 'Book a session', { cx: W / 2 });
      stack([ti, cta], { top: sy + sh + 50 * u, gaps: [26 * u] });
      return [strip(T), frame(T, 99), ti, cta, handleLine(T, { ...S.label, size: 22, color: T.muted, align: 'center', x: m, w: W - 2 * m, top: T.top })];
    },
  };
}

/** An editorial issue: a newspaper front page, a story per page in columns, a subscribe page. C: { paper, issue, date, headline, deck, cols, caption, stories: [[kicker, head, text]], end, cta } */
export function editorialCarousel(S, C) {
  return {
    cover(T) {
      return newspaper(T, S, C);
    },
    content(T, k) {
      const { W, u, m } = T;
      const [kicker, head, text] = C.stories[(k - 1) % C.stories.length];
      const w = W - 2 * m;
      const top = hair(T, 'rule1', m, T.top, w, { opacity: 0.85 });
      top.h = 3 * u;
      const pn = txt(T, 'paper', `${C.paper} · {page}`, { ...S.label, size: 18, color: T.muted, hug: true, x: m, top: T.top + 16 * u });
      const kk = label(T, S, 'label', kicker);
      const hd = title(T, S, 'title', head, { size: T.tall ? 96 : T.wide ? 70 : 78, lh: 1.02, w: T.wide ? w * 0.7 : w });
      const n = T.wide ? 3 : T.tall ? 2 : 2;
      const parts = splitText(text, n);
      const cols = columns(T, S, parts, { x: m, w, n, size: T.tall ? 26 : T.wide ? 20 : 22 });
      stack([kk, hd, cols], { top: T.top + 90 * u, gaps: [18 * u, 44 * u] });
      return [top, pn, kk, hd, ...cols.els];
    },
    end(T) {
      const { W, u, m } = T;
      const mh = masthead(T, S, C, { x: m, w: W - 2 * m, size: T.wide ? 90 : 110 });
      const ti = title(T, S, 'title', C.end, { ...S.italic, size: T.wide ? 72 : 88, align: 'center', x: W * 0.1, w: W * 0.8 });
      const cta = button(T, S, 'cta', C.cta || 'Subscribe', { cx: W / 2 });
      stack([mh, ti, cta], { middle: (T.top + T.bottom) / 2, gaps: [70 * u, 40 * u] });
      return [...mh.els, ti, cta];
    },
  };
}

/** Text in n near-equal parts at sentence breaks (for columns). */
function splitText(text, n) {
  const sents = String(text).match(/[^.!?]+[.!?]+\s*|[^.!?]+$/g) || [String(text)];
  const total = text.length;
  const parts = [];
  let cur = '';
  for (const s of sents) {
    cur += s;
    if (cur.length >= total / n && parts.length < n - 1) {
      parts.push(cur.trim());
      cur = '';
    }
  }
  if (cur.trim()) parts.push(cur.trim());
  while (parts.length < n) parts.push('');
  return parts;
}

