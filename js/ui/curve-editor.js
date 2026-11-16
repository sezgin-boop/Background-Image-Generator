// Interactive curve editor for the X, Y and tone curves.

import { h, icon } from './dom.js';
import { keyButton } from './controls.js';
import { curveFn, CURVE_PRESETS } from '../curves.js';
import { sampleLut } from '../color.js';

const TABS = [
  { id: 'curveX', label: 'X', hint: 'Horizontal flow (Curves mode)' },
  { id: 'curveY', label: 'Y', hint: 'Vertical flow (Curves mode)' },
  { id: 'tone', label: 'Tone', hint: 'Remaps the gradient position in every mode' },
];

export function curveEditor(store, getLut) {
  let active = 'curveX';
  let hover = -1;
  let sel = 1;
  const canvas = h('canvas', { class: 'curve-canvas', 'aria-label': 'Curve editor' });
  const tabBtns = TABS.map((t) =>
    h('button', { type: 'button', class: 'seg-btn', title: t.hint, onclick: () => { active = t.id; sel = 1; draw(); syncTabs(); } }, t.label));
  const presetSel = h('select', { 'aria-label': 'Curve preset' },
    h('option', { value: '' }, 'Preset…'),
    CURVE_PRESETS.map((p) => h('option', { value: p.id }, p.label)));
  presetSel.addEventListener('change', () => {
    const p = CURVE_PRESETS.find((c) => c.id === presetSel.value);
    if (p) store.set(`shape.${active}`, p.points.map((pt) => [...pt]));
    presetSel.value = '';
  });
  const resetBtn = h('button', {
    type: 'button', class: 'icon-btn', title: 'Reset curve',
    onclick: () => store.set(`shape.${active}`, [[0, 0], [1, 1]]),
  }, icon('reset', 15));
  const invertBtn = h('button', {
    type: 'button', class: 'icon-btn', title: 'Flip curve vertically',
    onclick: () => store.set(`shape.${active}`, store.view().shape[active].map(([x, y]) => [x, 1 - y])),
  }, icon('swap', 15));
  const mirrorBtn = h('button', {
    type: 'button', class: 'icon-btn', title: 'Mirror curve left ↔ right',
    onclick: () => store.set(`shape.${active}`, store.view().shape[active].map(([x, y]) => [1 - x, y]).sort((a, b) => a[0] - b[0])),
  }, icon('reverse', 15));
  const randomBtn = h('button', {
    type: 'button', class: 'icon-btn', title: 'Random curve',
    onclick: () => {
      const n = 3 + Math.floor(Math.random() * 4);
      const pts = Array.from({ length: n }, (_, i) => [
        i === 0 ? 0 : i === n - 1 ? 1 : Math.round(((i + (Math.random() - 0.5) * 0.6) / (n - 1)) * 1000) / 1000,
        Math.round(Math.random() * 1000) / 1000,
      ]).sort((a, b) => a[0] - b[0]);
      store.set(`shape.${active}`, pts);
    },
  }, icon('dice', 15));

  // Numeric editing of the selected point.
  const px = h('input', { type: 'text', class: 'ctl-num', inputmode: 'decimal', 'aria-label': 'Point position' });
  const py = h('input', { type: 'text', class: 'ctl-num', inputmode: 'decimal', 'aria-label': 'Point value' });
  const setPoint = () => {
    const pts = store.view().shape[active].map((p) => [...p]);
    if (!pts[sel]) return;
    const last = pts.length - 1;
    let x = parseFloat(px.value);
    const y = parseFloat(py.value);
    if (!Number.isFinite(x) || !Number.isFinite(y)) return syncPoint();
    if (sel === 0) x = 0;
    else if (sel === last) x = 1;
    else x = Math.min(pts[sel + 1][0] - 0.01, Math.max(pts[sel - 1][0] + 0.01, x));
    pts[sel] = [Math.round(x * 1000) / 1000, Math.round(Math.min(1, Math.max(0, y)) * 1000) / 1000];
    store.set(`shape.${active}`, pts);
  };
  [px, py].forEach((i) => {
    i.addEventListener('change', setPoint);
    i.addEventListener('keydown', (e) => e.key === 'Enter' && i.blur());
  });
  const pointRow = h('div', { class: 'point-edit' }, 'Point', h('span', null, 'pos'), px, h('span', null, 'value'), py);
  function syncPoint() {
    const pts = store.view().shape[active];
    if (sel >= pts.length) sel = pts.length - 1;
    const pt = pts[sel];
    if (!pt) return;
    if (document.activeElement !== px) px.value = pt[0].toFixed(3);
    if (document.activeElement !== py) py.value = pt[1].toFixed(3);
    px.disabled = sel === 0 || sel === pts.length - 1;
  }

  // Keyframe the active curve: edit it at another time and the curve morphs between the shapes.
  const CURVE_NAMES = { curveX: 'X curve', curveY: 'Y curve', tone: 'Tone curve' };
  const keyCurve = keyButton(store, () => `shape.${active}`, () => ({ label: CURVE_NAMES[active] }));
  keyCurve.el.classList.add('key-btn-lg');
  const root = h('div', { class: 'ctl ctl-curves' },
    h('div', { class: 'curve-toolbar' },
      h('div', { class: 'segmented compact grow' }, tabBtns),
      keyCurve.el),
    h('div', { class: 'curve-toolbar' },
      h('div', { class: 'select-wrap grow' }, presetSel, icon('chevron', 14)),
      randomBtn, mirrorBtn, invertBtn, resetBtn),
    canvas,
    pointRow,
    h('p', { class: 'note' }, 'Drag points · click to add · double-click to remove'));

  function syncTabs() {
    tabBtns.forEach((b, i) => b.classList.toggle('active', TABS[i].id === active));
    keyCurve.sync();
  }
  syncTabs();

  const PAD = 10;
  const STRIP = 8;
  // The canvas's size on the page, kept by a ResizeObserver (null: not measured yet; 0 wide: it's
  // hidden). Measuring it on every change to the design made the browser lay the whole page out
  // again each time, which was a third of the cost of moving any slider.
  let size = null;
  const geom = () => {
    const w = (size ? size.w : canvas.clientWidth) || 260;
    const hgt = (size ? size.h : canvas.clientHeight) || 170;
    return { w, h: hgt, x0: PAD + STRIP + 4, y0: PAD, x1: w - PAD, y1: hgt - PAD - STRIP - 4 };
  };
  const toPx = (g, [x, y]) => [g.x0 + x * (g.x1 - g.x0), g.y1 - y * (g.y1 - g.y0)];
  const fromPx = (g, px, py) => [
    Math.min(1, Math.max(0, (px - g.x0) / (g.x1 - g.x0))),
    Math.min(1, Math.max(0, (g.y1 - py) / (g.y1 - g.y0))),
  ];

  function draw() {
    const g = geom();
    const dpr = Math.min(2, window.devicePixelRatio || 1);
    if (canvas.width !== Math.round(g.w * dpr) || canvas.height !== Math.round(g.h * dpr)) {
      canvas.width = Math.round(g.w * dpr);
      canvas.height = Math.round(g.h * dpr);
    }
    const ctx = canvas.getContext('2d');
    ctx.setTransform(dpr, 0, 0, dpr, 0, 0);
    ctx.clearRect(0, 0, g.w, g.h);
    const lut = getLut();
    const pts = store.view().shape[active];
    const f = curveFn(pts, active === 'tone' || store.view().shape.curveSmooth !== false);
    const tone = active === 'tone' ? null : curveFn(store.view().shape.tone);

    // Output strip (left): gradient colors from bottom to top.
    for (let i = 0; i < 48; i++) {
      const t0 = i / 48;
      ctx.fillStyle = sampleLut(lut, tone ? tone(t0) : t0);
      const ya = g.y1 - (g.y1 - g.y0) * t0;
      ctx.fillRect(PAD, ya - (g.y1 - g.y0) / 48 - 0.5, STRIP, (g.y1 - g.y0) / 48 + 1);
    }
    // Result strip (bottom): what the curve produces along its input axis.
    for (let i = 0; i < 64; i++) {
      const x = i / 63;
      const v = f(x);
      ctx.fillStyle = sampleLut(lut, tone ? tone(v) : v);
      const xa = g.x0 + (g.x1 - g.x0) * (i / 64);
      ctx.fillRect(xa - 0.5, g.y1 + 4, (g.x1 - g.x0) / 64 + 1, STRIP);
    }

    // Grid
    ctx.strokeStyle = 'rgba(255,255,255,0.06)';
    ctx.lineWidth = 1;
    ctx.beginPath();
    for (let i = 0; i <= 4; i++) {
      const x = g.x0 + ((g.x1 - g.x0) * i) / 4;
      const y = g.y0 + ((g.y1 - g.y0) * i) / 4;
      ctx.moveTo(Math.round(x) + 0.5, g.y0);
      ctx.lineTo(Math.round(x) + 0.5, g.y1);
      ctx.moveTo(g.x0, Math.round(y) + 0.5);
      ctx.lineTo(g.x1, Math.round(y) + 0.5);
    }
    ctx.stroke();
    ctx.strokeStyle = 'rgba(255,255,255,0.12)';
    ctx.setLineDash([3, 4]);
    ctx.beginPath();
    ctx.moveTo(g.x0, g.y1);
    ctx.lineTo(g.x1, g.y0);
    ctx.stroke();
    ctx.setLineDash([]);

    // Curve
    const grad = ctx.createLinearGradient(g.x0, 0, g.x1, 0);
    grad.addColorStop(0, '#a78bfa');
    grad.addColorStop(1, '#f472b6');
    ctx.strokeStyle = grad;
    ctx.lineWidth = 2;
    ctx.beginPath();
    for (let i = 0; i <= 120; i++) {
      const x = i / 120;
      const [px, py] = toPx(g, [x, f(x)]);
      if (i === 0) ctx.moveTo(px, py);
      else ctx.lineTo(px, py);
    }
    ctx.stroke();

    // Points
    pts.forEach((pt, i) => {
      const [px, py] = toPx(g, pt);
      ctx.beginPath();
      ctx.arc(px, py, i === hover || i === dragIdx ? 6 : 4.5, 0, Math.PI * 2);
      ctx.fillStyle = '#0d0d12';
      ctx.fill();
      ctx.lineWidth = 2;
      ctx.strokeStyle = i === dragIdx ? '#f472b6' : i === sel ? '#a78bfa' : '#ffffff';
      ctx.stroke();
    });
    syncPoint();
  }

  let dragIdx = -1;
  const hit = (g, mx, my) => {
    const pts = store.view().shape[active];
    let best = -1;
    let bd = 12;
    pts.forEach((pt, i) => {
      const [px, py] = toPx(g, pt);
      const d = Math.hypot(px - mx, py - my);
      if (d < bd) {
        bd = d;
        best = i;
      }
    });
    return best;
  };
  const local = (e) => {
    const r = canvas.getBoundingClientRect();
    return [e.clientX - r.left, e.clientY - r.top];
  };

  canvas.addEventListener('pointerdown', (e) => {
    const g = geom();
    const [mx, my] = local(e);
    let i = hit(g, mx, my);
    if (i < 0) {
      const [x, y] = fromPx(g, mx, my);
      const pts = store.view().shape[active].map((p) => [...p]);
      if (pts.length >= 12) return;
      pts.push([x, y]);
      pts.sort((a, b) => a[0] - b[0]);
      i = pts.findIndex((p) => p[0] === x && p[1] === y);
      store.set(`shape.${active}`, pts, { commit: false });
    }
    dragIdx = i;
    sel = i;
    canvas.setPointerCapture(e.pointerId);
    draw();
  });
  canvas.addEventListener('pointermove', (e) => {
    const g = geom();
    const [mx, my] = local(e);
    if (dragIdx < 0) {
      const hv = hit(g, mx, my);
      if (hv !== hover) {
        hover = hv;
        canvas.style.cursor = hv >= 0 ? 'grab' : 'crosshair';
        draw();
      }
      return;
    }
    const pts = store.view().shape[active].map((p) => [...p]);
    let [x, y] = fromPx(g, mx, my);
    const last = pts.length - 1;
    if (dragIdx === 0) x = 0;
    else if (dragIdx === last) x = 1;
    else x = Math.min(pts[dragIdx + 1][0] - 0.01, Math.max(pts[dragIdx - 1][0] + 0.01, x));
    pts[dragIdx] = [Math.round(x * 1000) / 1000, Math.round(y * 1000) / 1000];
    store.set(`shape.${active}`, pts, { commit: false });
  });
  const end = () => {
    if (dragIdx >= 0) {
      dragIdx = -1;
      store.commit();
      draw();
    }
  };
  canvas.addEventListener('pointerup', end);
  canvas.addEventListener('pointercancel', end);
  canvas.addEventListener('dblclick', (e) => {
    const g = geom();
    const [mx, my] = local(e);
    const i = hit(g, mx, my);
    const pts = store.view().shape[active];
    if (i > 0 && i < pts.length - 1) store.set(`shape.${active}`, pts.filter((_, j) => j !== i));
  });

  new ResizeObserver((entries) => {
    const r = entries[0].contentRect;
    size = { w: Math.round(r.width), h: Math.round(r.height) };
    if (size.w) draw();
  }).observe(canvas);

  return {
    el: root,
    sync: () => {
      keyCurve.sync();
      // Hidden (another panel is open): skip the drawing. It is redrawn when it shows again, as
      // its size changes then.
      if (size ? size.w > 0 : canvas.offsetParent !== null) draw();
    },
    setActive(id) {
      if (active !== id) sel = 1;
      active = id;
      syncTabs();
      draw();
    },
  };
}
