// The teasers: one 16:9 video per feature, in the same style as the home page sketch. Each one
// sketches a page (close shots with hard cuts, each with one smooth zoom), the page comes alive in a
// wide shot, a cursor uses the real studio, then it fades to black and a "coming soon" card fades in
// (sketch.js draws it).
//
// A studio scene says which page to load and how to set it up, which parts turn real when (groups and
// reveal), how to sketch it (`sketch`, with sketch.js's drawing tools in `api`), the shots, and what
// the cursor does (`actions`):
//   { t, move: target, dur }   glide to a target: a selector, [selector, text], a function or [x, y]
//   { t, click: true }         click whatever is under the cursor
//   { t, dur, drag(api, p) }   called every frame with p = 0..1; changes the page, returns the cursor
// `cover` is the post's cover image (render-sketch.mjs --covers, cover.html): its title, the moment
// the real page is shown, the part of the page in it ([x, y, height], page px, 4:3), and `flip` to
// show the real page on the left, `split` where the diagonal crosses the middle (0..1, default 0.5).
// Times are seconds. Pages are 1600 × 900; the camera's x, y are the page point in the middle of the
// frame and s its zoom (s ≥ 1 in 16:9, so the page always fills it).

export const ORDER = ['home', 'presets', 'curves', 'colors', 'motion', 'export'];

const STUDIO = { top: 'header.topbar', left: '#panel-left', bar: '.timeline', bg: '#frame', right: '#panel-right' };

/** Every thumbnail in view is drawn (the studio fills them in one by one, in idle time). */
function imagesReady({ doc }) {
  return [...doc.images]
    .filter((i) => {
      const b = i.getBoundingClientRect();
      return b.width > 0 && b.top >= 0 && b.bottom <= 900 && b.right <= 1600 && i.checkVisibility();
    })
    .every((i) => i.complete && i.naturalWidth > 0);
}
const clickEl = (sel, text) => ({ el }) => el(sel, text)?.click();

/** Sketches the studio's parts, each in its own time window: [[part, start, dur, options], …]. */
function sketchParts(api, parts) {
  for (const [g, start, dur, o] of parts) api.autoSketch(api.q(STUDIO[g] || g), { start, dur, group: g, ...o });
}
/** The canvas: its frame, then the scene draws what's on it. */
function sketchFrame(api, start) {
  const f = api.box(api.q('#frame'));
  // the outline stays a little longer than what's in it, while the real canvas blooms in
  api.stroke(api.roundRectPts(f.x, f.y, f.w, f.h, 6, 18), { start, dur: 0.7, group: 'frameline', seed: 7, width: 2 });
  return f;
}
/** Soft spots of color, as a hand would suggest a gradient, and what it is. */
function blobs(api, f, start, label, seed = 1) {
  const spots = [[0.25, 0.32, 0.13], [0.74, 0.3, 0.11], [0.62, 0.72, 0.15]];
  spots.forEach(([x, y, r], i) => {
    api.stroke(api.ellipsePts(f.x + x * f.w, f.y + y * f.h, r * f.h * 1.5, r * f.h, i, i + Math.PI * 2.1, 40), { start: start + i * 0.18, dur: 0.5, group: 'bg', seed: seed + i, width: 1.5, alpha: 0.55, twice: false, amp: 2 });
  });
  if (label) api.write(label, { x: f.cx, y: f.cy, size: 46, start: start + 0.5, dur: 0.6, group: 'bg' });
}
const pt = (api, sel, text, dx = 0, dy = 0) => {
  const e = api.el(sel, text);
  if (!e) return [800, 450];
  const b = e.getBoundingClientRect();
  return [b.left + b.width / 2 + dx, b.top + b.height / 2 + dy];
};
/** Where a range input's knob sits for a value (the knob is about 16 px wide). */
function knob(input, value = Number(input.value)) {
  const b = input.getBoundingClientRect();
  const k = (value - Number(input.min)) / (Number(input.max) - Number(input.min) || 1);
  return [b.left + 8 + (b.width - 16) * Math.min(1, Math.max(0, k)), b.top + b.height / 2];
}
/** Sets a range input like a hand dragging it (the studio listens to `input`). */
function slide(input, value) {
  const step = Number(input.step) || 0;
  const v = step ? Math.round(value / step) * step : value;
  if (String(input.value) === String(v)) return;
  input.value = String(v);
  input.dispatchEvent(new Event('input', { bubbles: true }));
}
const lerpKeys = (keys, p) => {
  // keys: [[p, value], …] with p from 0 to 1, eased between keys
  let i = 0;
  while (i < keys.length - 2 && p > keys[i + 1][0]) i++;
  const [p0, a] = keys[i];
  const [p1, b] = keys[i + 1];
  const k = Math.min(1, Math.max(0, (p - p0) / (p1 - p0)));
  const e = 0.5 - 0.5 * Math.cos(Math.PI * k);
  return Array.isArray(a) ? a.map((v, j) => v + (b[j] - v) * e) : a + (b - a) * e;
};

// ---- Curves on the canvas: the same mapping the studio's overlay uses (js/ui/curve-overlay.js)

function curvePx(api, id, point) {
  const { store, ui } = api.studio;
  const state = store.view();
  const s = state.shape;
  const a = state.anim;
  const [u, v] = id === 'curveX' ? [point[0], 1 - point[1]] : [point[1], point[0]];
  let uv = [u, v];
  if (s.mode === 'curves') {
    const aspect = state.canvas.width / state.canvas.height;
    const phase = (ui.motionT ?? ui.loopT ?? 0) * Math.PI * 2;
    const rad = Math.PI / 180;
    const ang = s.angle * rad + (a.rotate || 0) * phase + (a.sway || 0) * rad * Math.sin(phase * Math.round(a.swaySpeed || 1));
    const c = Math.cos(ang);
    const sn = Math.sin(ang);
    const zoom = Math.max(0.02, s.zoom);
    const dx = (u - 0.5) * aspect * zoom;
    const dy = (v - 0.5) * zoom;
    uv = [((s.cx - 0.5) * aspect + c * dx - sn * dy) / aspect + 0.5, s.cy - 0.5 + sn * dx + c * dy + 0.5];
  }
  const r = api.q('#frame').getBoundingClientRect();
  return [r.left + uv[0] * r.width, r.top + uv[1] * r.height];
}
/** The curve's middle control point (the one a hand would grab). */
function midPoint(points) {
  let best = 1;
  points.forEach((p, i) => {
    if (i > 0 && i < points.length - 1 && Math.abs(p[0] - 0.5) < Math.abs(points[best][0] - 0.5)) best = i;
  });
  return best;
}
/** Drags a curve's middle point along a path of offsets ([dx, dValue] keys). */
function curveDrag(id, keys) {
  let base = null;
  return (api, p) => {
    const { store } = api.studio;
    if (!base) base = store.view().shape[id].map((q) => [...q]);
    const i = midPoint(base);
    const [dx, dv] = lerpKeys(keys, p);
    const pts = base.map((q) => [...q]);
    pts[i] = [Math.min(pts[i + 1][0] - 0.02, Math.max(pts[i - 1][0] + 0.02, base[i][0] + dx)), Math.min(1, Math.max(0, base[i][1] + dv))];
    pts[i] = pts[i].map((v) => Math.round(v * 1000) / 1000);
    store.set(`shape.${id}`, pts, { commit: p >= 1 });
    return curvePx(api, id, pts[i]);
  };
}

export const SCENES = {
  // 1 · The home page (sketch.js draws it; same as the landing sketch, cut for 16:9)
  home: { duration: 15.1, endAt: 12.3, cover: { title: 'From sketch to alive', at: 11.5, focus: [800, 420, 780] } },

  // 2 · 150+ presets: the grid of presets, then three clicks, three different looks
  presets: {
    cover: { title: '140+ presets', at: 8.6, focus: [560, 470, 700], flip: true },
    url: '/studio.html?preset=cloud-dancer&motion',
    duration: 14.4,
    endAt: 11.7,
    groups: STUDIO,
    reveal: { bg: 4.9, left: 5.1, top: 5.3, bar: 5.4, right: 5.55, notes: 5.0, live1: 9.0 },
    ready: imagesReady,
    sketch(api) {
      sketchParts(api, [['left', 0.25, 1.9], ['top', 1.95, 0.9], ['bar', 2.2, 0.9], ['right', 3.35, 1.3]]);
      const f = sketchFrame(api, 2.0);
      blobs(api, f, 2.45, 'live preview', 20);
      const grid = api.box(api.el('#panel-left .preset-card', 'Cloud Dancer'));
      api.note('140+ presets', 520, 190, { start: 1.15, rotate: -5, size: 40 });
      api.arrow(450, 225, grid.x + grid.w * 2.9, grid.y + 30, { start: 1.6, dur: 0.4, group: 'notes', seed: 9, bend: -0.2 });
      api.note('any mood, any size', 1390, 870, { start: 4.2, rotate: -3 });
      api.note('one click, new look', 800, 168, { start: 7.9, dur: 0.6, group: 'live1', rotate: -3, size: 38 });
    },
    shots: () => [
      { t: 0, from: { x: 400, y: 350, s: 2.05 }, to: { x: 400, y: 370, s: 1.82 } },
      { t: 2.0, from: { x: 800, y: 480, s: 1.42 }, to: { x: 800, y: 470, s: 1.3 } },
      { t: 3.4, from: { x: 1330, y: 330, s: 1.9 }, to: { x: 1330, y: 310, s: 2.12 } },
      { t: 4.7, from: { x: 800, y: 450, s: 1.12 }, to: { x: 800, y: 450, s: 1 } },
      { t: 6.6, from: { x: 680, y: 470, s: 1.12 }, to: { x: 680, y: 470, s: 1.2 }, slowEnd: true },
    ],
    cursorStart: [760, 650],
    actions: () => [
      { t: 6.75, move: ['#panel-left .preset-card', 'Soft Pastel'], dur: 0.8 },
      { t: 7.65, click: true },
      { t: 8.15, move: ['#panel-left .preset-card', 'Midnight Blue'], dur: 0.6 },
      { t: 8.85, click: true },
      { t: 9.35, move: ['#panel-left .preset-card', 'Aurora Night'], dur: 0.65 },
      { t: 10.1, click: true },
      { t: 10.55, move: [860, 640], dur: 1.0 },
    ],
  },

  // 3 · Curves: shape the light by dragging it, right on the canvas
  curves: {
    cover: { title: 'Drag the light', at: 9.75, focus: [800, 500, 640] },
    url: '/studio.html?preset=aura-arctic&motion',
    duration: 14.4,
    endAt: 11.7,
    groups: STUDIO,
    setup: [clickEl('#curves-toggle')],
    reveal: { bg: 4.9, left: 5.15, top: 5.3, bar: 5.35, right: 5.5, notes: 5.0 },
    ready: imagesReady,
    sketch(api) {
      const f = sketchFrame(api, 0.2);
      const { store } = api.studio;
      const shape = store.view().shape;
      // the X curve (solid) and the Y curve (dashed), traced from the real ones
      for (const [n, id] of ['curveX', 'curveY'].entries()) {
        const fn = api.curveFn(shape[id], shape.curveSmooth !== false);
        const pts = [];
        for (let i = 0; i <= 60; i++) pts.push(curvePx(api, id, [i / 60, fn(i / 60)]));
        if (id === 'curveX') api.stroke(pts, { start: 0.65, dur: 1.2, group: 'bg', seed: 30, width: 2.4 });
        else {
          for (let i = 0; i < 60; i += 3) api.stroke(pts.slice(i, i + 2), { start: 1.0 + i * 0.016, dur: 0.12, group: 'bg', seed: 40 + i, width: 2, twice: false, amp: 0.4 });
        }
        shape[id].forEach((q, i) => {
          const [x, y] = curvePx(api, id, q);
          api.stroke(api.ellipsePts(x, y, 8, 8, 0, Math.PI * 2.2, 18), { start: 1.5 + n * 0.2 + i * 0.08, dur: 0.2, group: 'bg', seed: 50 + n * 9 + i, width: 2, twice: false, amp: 0.5 });
        });
      }
      const mid = curvePx(api, 'curveX', shape.curveX[midPoint(shape.curveX)]);
      api.note('drag the light', mid[0] - 230, mid[1] - 120, { start: 1.35, rotate: -6, size: 40 });
      api.arrow(mid[0] - 150, mid[1] - 92, mid[0] - 16, mid[1] - 12, { start: 1.75, dur: 0.35, group: 'notes', seed: 11 });
      sketchParts(api, [['bar', 1.85, 0.9], ['top', 2.2, 0.8], ['left', 3.25, 1.3], ['right', 3.35, 1.3]]);
      const cb = api.box(api.q('#curves-toggle'));
      api.stroke(api.ellipsePts(cb.cx, cb.cy, cb.w / 2 + 18, cb.h / 2 + 12, Math.PI * 0.9, Math.PI * 3.05, 40), { start: 2.55, dur: 0.45, group: 'notes', seed: 60, color: api.NOTE, width: 2.2, twice: false });
      api.note('X + Y curves', cb.cx + 10, cb.y + cb.h + 46, { start: 2.75, rotate: -4 });
    },
    shots: () => [
      { t: 0, from: { x: 800, y: 470, s: 1.62 }, to: { x: 790, y: 460, s: 1.46 } },
      { t: 2.1, from: { x: 1020, y: 150, s: 2.4 }, to: { x: 1040, y: 150, s: 2.15 } },
      { t: 3.4, from: { x: 800, y: 450, s: 1.22 }, to: { x: 800, y: 450, s: 1 } },
      { t: 6.5, from: { x: 800, y: 500, s: 1.3 }, to: { x: 800, y: 500, s: 1.46 }, slowEnd: true },
    ],
    cursorStart: [1060, 720],
    actions: () => [
      { t: 6.65, move: (api) => curvePx(api, 'curveX', api.studio.store.view().shape.curveX[midPoint(api.studio.store.view().shape.curveX)]), dur: 0.75 },
      { t: 7.5, dur: 2.2, drag: curveDrag('curveX', [[0, [0, 0]], [0.35, [-0.2, 0.3]], [0.75, [0.18, -0.38]], [1, [0.08, -0.2]]]) },
      { t: 9.85, move: (api) => curvePx(api, 'curveY', api.studio.store.view().shape.curveY[midPoint(api.studio.store.view().shape.curveY)]), dur: 0.55 },
      { t: 10.45, dur: 1.2, drag: curveDrag('curveY', [[0, [0, 0]], [0.6, [0.02, -0.28]], [1, [0, -0.2]]]) },
    ],
  },

  // 4 · Color moods: one click, the same design in another palette
  colors: {
    cover: { title: 'One click, new mood', at: 11.2, focus: [1160, 430, 660], split: 0.36 },
    url: '/studio.html?preset=aura-arctic&motion',
    duration: 14.4,
    endAt: 11.7,
    groups: STUDIO,
    reveal: { bg: 4.9, right: 5.1, top: 5.3, bar: 5.35, left: 5.5, notes: 5.0 },
    ready: imagesReady,
    sketch(api) {
      sketchParts(api, [['right', 0.3, 1.8], ['top', 2.0, 0.8], ['left', 1.95, 1.4], ['bar', 3.35, 0.8]]);
      const f = sketchFrame(api, 0.25);
      blobs(api, f, 0.7, 'your design', 70);
      const chips = api.box(api.el('.var-chip', 'Original'));
      api.note('one click, new mood', 1120, 190, { start: 1.0, rotate: -5, size: 38 });
      api.arrow(1200, 215, chips.x + 30, chips.y + 6, { start: 1.45, dur: 0.35, group: 'notes', seed: 13, bend: 0.25 });
      api.note('your colors, too', 1150, 560, { start: 1.8, rotate: 4 });
    },
    shots: () => [
      { t: 0, from: { x: 1180, y: 330, s: 1.7 }, to: { x: 1200, y: 320, s: 1.88 } },
      { t: 2.0, from: { x: 400, y: 400, s: 1.9 }, to: { x: 400, y: 390, s: 1.72 } },
      { t: 3.4, from: { x: 800, y: 450, s: 1.22 }, to: { x: 800, y: 450, s: 1 } },
      { t: 6.6, from: { x: 930, y: 450, s: 1.16 }, to: { x: 930, y: 440, s: 1.24 }, slowEnd: true },
    ],
    cursorStart: [900, 660],
    actions: () => [
      { t: 6.75, move: ['.var-chip', 'Violet'], dur: 0.75 },
      { t: 7.6, click: true },
      { t: 8.05, move: ['.var-chip', 'Rose'], dur: 0.5 },
      { t: 8.65, click: true },
      { t: 9.1, move: ['.var-chip', 'Teal'], dur: 0.6 },
      { t: 9.8, click: true },
      { t: 10.25, move: ['.var-chip', 'Gold'], dur: 0.55 },
      { t: 10.9, click: true },
    ],
  },

  // 5 · Motion: every design moves and loops seamlessly; drag a setting, it keeps flowing
  motion: {
    cover: { title: 'Loops forever', at: 11.5, focus: [1100, 470, 680] },
    url: '/studio.html?preset=molten-silk&motion',
    duration: 14.4,
    endAt: 11.7,
    groups: STUDIO,
    setup: [clickEl('#panel-right .nav-chip', 'Motion')],
    reveal: { bg: 4.9, bar: 5.1, right: 5.3, top: 5.4, left: 5.55, notes: 5.0 },
    ready: imagesReady,
    sketch(api) {
      const f = sketchFrame(api, 0.2);
      // flowing silk: tall waves of light
      for (let i = 0; i < 7; i++) {
        const x0 = f.x + f.w * (0.3 + i * 0.065);
        const pts = [];
        for (let k = 0; k <= 16; k++) pts.push([x0 + Math.sin(k * 0.55 + i) * 26 + k * 2, f.y + 14 + (k / 16) * (f.h - 28)]);
        api.stroke(pts, { start: 0.6 + i * 0.12, dur: 0.8, group: 'bg', seed: 80 + i, width: i % 3 ? 1.4 : 2.2, alpha: i % 3 ? 0.55 : 0.85, twice: false });
      }
      api.note('it moves', f.x + f.w * 0.16, f.y + 80, { start: 1.25, rotate: -6, size: 40 });
      sketchParts(api, [['bar', 2.0, 1.2], ['top', 2.5, 0.8], ['right', 3.3, 1.3], ['left', 3.45, 1.2]]);
      const scrub = api.box(api.q('#scrub'));
      api.note('∞ loops forever', scrub.cx + 40, scrub.y + 70, { start: 2.75, rotate: -4, size: 36 });
      api.arrow(scrub.cx - 40, scrub.y + 58, scrub.cx - 70, scrub.cy + 12, { start: 3.05, dur: 0.3, group: 'notes', seed: 15, bend: -0.3 });
    },
    shots: () => [
      { t: 0, from: { x: 800, y: 500, s: 1.45 }, to: { x: 800, y: 490, s: 1.6 } },
      { t: 2.05, from: { x: 620, y: 140, s: 2.35 }, to: { x: 640, y: 140, s: 2.1 } },
      { t: 3.4, from: { x: 1400, y: 420, s: 1.85 }, to: { x: 1400, y: 440, s: 2.05 } },
      { t: 4.7, from: { x: 800, y: 450, s: 1.12 }, to: { x: 800, y: 450, s: 1 } },
      { t: 6.6, from: { x: 930, y: 450, s: 1.16 }, to: { x: 930, y: 440, s: 1.24 }, slowEnd: true },
    ],
    cursorStart: [960, 700],
    actions: () => {
      // (the glass section has a hidden "Drift" slider too, so only visible ones)
      const drift = ({ el }) => el('#panel-right input[aria-label="Drift"]');
      const flow = ({ el }) => el('#panel-right input[aria-label="Color flow"]');
      let d0;
      let c0;
      return [
        { t: 6.75, move: (api) => knob(drift(api)), dur: 0.75 },
        { t: 7.55, dur: 1.5, drag: (api, p) => {
          const r = drift(api);
          d0 ??= Number(r.value);
          const v = lerpKeys([[0, d0], [0.6, Number(r.max) * 0.8], [1, Number(r.max) * 0.65]], p);
          slide(r, v);
          return knob(r, v);
        } },
        { t: 9.25, move: (api) => knob(flow(api)), dur: 0.55 },
        { t: 9.85, dur: 1.6, drag: (api, p) => {
          const r = flow(api);
          c0 ??= Number(r.value);
          const v = lerpKeys([[0, c0], [1, c0 + (Number(r.max) - c0) * 0.55]], p);
          slide(r, v);
          return knob(r, v);
        } },
      ];
    },
  },

  // 6 · Export: video up to 4K at 60 fps, wallpapers, and the design as code
  export: {
    cover: { title: 'Export anything', at: 9.0, focus: [800, 450, 900] },
    url: '/studio.html?preset=aura-arctic&motion',
    duration: 14.4,
    endAt: 11.7,
    groups: { ...STUDIO, dim: '.modal-backdrop:not(#help-modal)', modal: '.modal-backdrop:not(#help-modal) .modal' },
    setup: [clickEl('#export')],
    reveal: { bg: 4.9, top: 4.9, left: 4.9, bar: 4.9, right: 4.9, dim: 5.0, modal: 5.25, notes: 5.1, live1: 9.5 },
    ready: imagesReady,
    sketch(api) {
      // the open dialog (the studio keeps its other dialogs hidden in the page)
      const m = api.el('.modal-backdrop:not(#help-modal) .modal');
      api.autoSketch(m, { start: 0.2, dur: 4.3, group: 'modal' });
      const mb = api.box(m);
      api.note('export anything', mb.x + mb.w + 120, 120, { start: 1.1, rotate: -5, size: 40 });
      api.arrow(mb.x + mb.w + 50, 140, mb.x + mb.w - 40, 88, { start: 1.5, dur: 0.35, group: 'notes', seed: 17, bend: 0.2 });
      api.note('wallpapers for every screen', mb.x + mb.w + 140, 760, { start: 3.6, rotate: -4 });
      api.note('4K · 60 fps', mb.x + mb.w + 150, 470, { start: 8.45, dur: 0.5, group: 'live1', rotate: -5, size: 44 });
      api.note('</> code too', mb.x + mb.w + 150, 230, { start: 10.35, dur: 0.5, group: 'live', rotate: -5, size: 44 });
    },
    shots: () => [
      { t: 0, from: { x: 800, y: 110, s: 2.5 }, to: { x: 800, y: 110, s: 2.25 } },
      { t: 1.9, from: { x: 860, y: 330, s: 1.75 }, to: { x: 860, y: 320, s: 1.95 } },
      { t: 3.3, from: { x: 880, y: 640, s: 1.8 }, to: { x: 880, y: 660, s: 1.6 } },
      { t: 4.6, from: { x: 800, y: 450, s: 1.14 }, to: { x: 800, y: 450, s: 1 } },
      { t: 6.6, from: { x: 800, y: 450, s: 1.04 }, to: { x: 800, y: 440, s: 1.12 }, slowEnd: true },
    ],
    cursorStart: [1180, 720],
    actions: () => [
      { t: 6.75, move: ['.modal [role=tab]', 'Video'], dur: 0.75 },
      { t: 7.6, click: true },
      { t: 8.05, move: ['.modal button', '4K'], dur: 0.6 },
      { t: 9.45, move: ['.modal [role=tab]', 'Code'], dur: 0.6 },
      { t: 10.15, click: true },
      { t: 10.6, move: (api) => pt(api, '.modal button', 'React'), dur: 0.8 },
    ],
  },
};
