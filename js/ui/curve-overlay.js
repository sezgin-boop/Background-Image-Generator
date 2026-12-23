// Curves on the canvas (like Colir): the X curve is drawn across the image (value = height),
// the Y curve down the image (value = distance from the left). Drag points, click a curve to
// add one, double-click a point to remove it.

import { h } from './dom.js';
import { curveFn } from '../curves.js';

const HIT = 12;
const LINE_HIT = 9;

export function createCurveOverlay({ store, ui, frame, beforeEl }) {
  const cvs = h('canvas', { class: 'curve-overlay', 'aria-label': 'Curves on canvas' });
  const vis = { curveX: true, curveY: true };
  const legendBtn = (id, label) => {
    const b = h('button', { type: 'button', title: `Show or hide the ${label} curve`, onclick: () => { vis[id] = !vis[id]; b.classList.toggle('off', !vis[id]); draw(); } }, label);
    return b;
  };
  const legend = h('div', { class: 'curve-legend', hidden: true }, legendBtn('curveX', 'X curve'), legendBtn('curveY', 'Y curve (dashed)'));
  frame.insertBefore(cvs, beforeEl);
  frame.insertBefore(legend, beforeEl);

  let active = false;
  let drawn = false; // something is on the canvas
  let drag = null;
  let hover = null;

  const rect = () => frame.getBoundingClientRect();

  /** Transform between curve space (u, v in 0..1) and canvas uv, matching the renderer. */
  function mapping(state) {
    const s = state.shape;
    const a = state.anim;
    const aspect = state.canvas.width / state.canvas.height;
    if (s.mode !== 'curves') {
      return {
        toUv: (u, v) => [u, v],
        fromUv: (x, y) => [x, y],
      };
    }
    const phase = (ui.motionT ?? ui.loopT ?? 0) * Math.PI * 2;
    const rad = Math.PI / 180;
    const ang = s.angle * rad + (a.rotate || 0) * phase + (a.sway || 0) * rad * Math.sin(phase * Math.round(a.swaySpeed || 1));
    const c = Math.cos(ang);
    const sn = Math.sin(ang);
    const zoom = Math.max(0.02, s.zoom);
    const cx = (s.cx - 0.5) * aspect;
    const cy = s.cy - 0.5;
    return {
      toUv(u, v) {
        const dx = (u - 0.5) * aspect * zoom;
        const dy = (v - 0.5) * zoom;
        return [(cx + c * dx - sn * dy) / aspect + 0.5, cy + sn * dx + c * dy + 0.5];
      },
      fromUv(x, y) {
        const dx = (x - 0.5) * aspect - cx;
        const dy = y - 0.5 - cy;
        return [(c * dx + sn * dy) / (aspect * zoom) + 0.5, (-sn * dx + c * dy) / zoom + 0.5];
      },
    };
  }

  // Curve point (x, value) <-> curve space.
  const toSpace = (id, [x, val]) => (id === 'curveX' ? [x, 1 - val] : [val, x]);
  const fromSpace = (id, [u, v]) => (id === 'curveX' ? [u, 1 - v] : [v, u]);

  function toPx(state, id, pt) {
    const m = mapping(state);
    const [x, y] = m.toUv(...toSpace(id, pt));
    const r = rect();
    return [x * r.width, y * r.height];
  }

  function draw() {
    const state = store.view();
    const show = active && !ui.fullscreen;
    cvs.classList.toggle('active', show);
    if (legend.hidden === show) legend.hidden = !show;
    // Not showing (nearly always: it shows only while a curve is edited): nothing to measure or
    // draw. Measuring the frame here, on every change to the design, made the browser lay the whole
    // page out again each time, which was half the cost of moving any slider.
    if (!show) {
      if (drawn) {
        drawn = false;
        const c = cvs.getContext('2d');
        c.setTransform(1, 0, 0, 1, 0, 0);
        c.clearRect(0, 0, cvs.width, cvs.height);
      }
      return;
    }
    drawn = true;
    const r = rect();
    const dpr = Math.min(2, window.devicePixelRatio || 1);
    const W = Math.max(1, Math.round(r.width * dpr));
    const H = Math.max(1, Math.round(r.height * dpr));
    if (cvs.width !== W || cvs.height !== H) {
      cvs.width = W;
      cvs.height = H;
    }
    const ctx = cvs.getContext('2d');
    ctx.setTransform(1, 0, 0, 1, 0, 0);
    ctx.clearRect(0, 0, W, H);
    if (!show) return;
    ctx.setTransform(dpr, 0, 0, dpr, 0, 0);
    const smooth = state.shape.curveSmooth !== false;
    for (const id of ['curveY', 'curveX']) {
      if (!vis[id]) continue;
      const pts = state.shape[id];
      const f = curveFn(pts, smooth);
      ctx.save();
      ctx.lineWidth = 2;
      ctx.strokeStyle = 'rgba(255,255,255,0.9)';
      ctx.shadowColor = 'rgba(0,0,0,0.55)';
      ctx.shadowBlur = 4;
      if (id === 'curveY') ctx.setLineDash([7, 6]);
      ctx.beginPath();
      for (let i = 0; i <= 160; i++) {
        const x = i / 160;
        const [px, py] = toPx(state, id, [x, f(x)]);
        if (i === 0) ctx.moveTo(px, py);
        else ctx.lineTo(px, py);
      }
      ctx.stroke();
      ctx.restore();
      pts.forEach((pt, i) => {
        const [px, py] = toPx(state, id, pt);
        const hot = (hover && hover.id === id && hover.i === i) || (drag && drag.id === id && drag.i === i);
        ctx.beginPath();
        ctx.arc(px, py, hot ? 8 : 6.5, 0, Math.PI * 2);
        ctx.fillStyle = id === 'curveX' ? (i === 0 ? '#b8f5b0' : i === pts.length - 1 ? '#ffb8a8' : '#ffe38a') : 'rgba(210,210,215,0.95)';
        ctx.fill();
        ctx.lineWidth = 2;
        ctx.strokeStyle = 'rgba(0,0,0,0.5)';
        ctx.stroke();
      });
    }
  }

  function hitPoint(mx, my) {
    const state = store.view();
    let best = null;
    let bd = HIT;
    for (const id of ['curveX', 'curveY']) {
      if (!vis[id]) continue;
      state.shape[id].forEach((pt, i) => {
        const [px, py] = toPx(state, id, pt);
        const d = Math.hypot(px - mx, py - my);
        if (d < bd) {
          bd = d;
          best = { id, i };
        }
      });
    }
    return best;
  }

  function hitCurve(mx, my) {
    const state = store.view();
    const smooth = state.shape.curveSmooth !== false;
    for (const id of ['curveX', 'curveY']) {
      if (!vis[id]) continue;
      const f = curveFn(state.shape[id], smooth);
      for (let i = 0; i <= 200; i++) {
        const x = i / 200;
        const [px, py] = toPx(state, id, [x, f(x)]);
        if (Math.hypot(px - mx, py - my) < LINE_HIT) return id;
      }
    }
    return null;
  }

  function pointerToCurve(id, e) {
    const r = rect();
    const m = mapping(store.view());
    const [u, v] = m.fromUv((e.clientX - r.left) / r.width, (e.clientY - r.top) / r.height);
    const [x, val] = fromSpace(id, [u, v]);
    return [Math.min(1, Math.max(0, x)), Math.min(1, Math.max(0, val))];
  }

  cvs.addEventListener('pointerdown', (e) => {
    const r = rect();
    const mx = e.clientX - r.left;
    const my = e.clientY - r.top;
    let hit = hitPoint(mx, my);
    if (!hit) {
      const id = hitCurve(mx, my);
      if (!id) return;
      const pts = store.view().shape[id].map((p) => [...p]);
      if (pts.length >= 12) return;
      const [x, val] = pointerToCurve(id, e);
      const np = [Math.round(x * 1000) / 1000, Math.round(val * 1000) / 1000];
      pts.push(np);
      pts.sort((a, b) => a[0] - b[0]);
      store.set(`shape.${id}`, pts, { commit: false });
      hit = { id, i: pts.indexOf(np) };
    }
    e.preventDefault();
    drag = hit;
    ui.curveEditor?.setActive(hit.id);
    cvs.setPointerCapture(e.pointerId);
    draw();
  });
  cvs.addEventListener('pointermove', (e) => {
    const r = rect();
    if (!drag) {
      const hv = hitPoint(e.clientX - r.left, e.clientY - r.top);
      if ((hv?.id !== hover?.id) || (hv?.i !== hover?.i)) {
        hover = hv;
        cvs.style.cursor = hv ? 'grab' : hitCurve(e.clientX - r.left, e.clientY - r.top) ? 'copy' : 'crosshair';
        draw();
      }
      return;
    }
    const { id, i } = drag;
    const pts = store.view().shape[id].map((p) => [...p]);
    let [x, val] = pointerToCurve(id, e);
    const last = pts.length - 1;
    if (i === 0) x = 0;
    else if (i === last) x = 1;
    else x = Math.min(pts[i + 1][0] - 0.01, Math.max(pts[i - 1][0] + 0.01, x));
    pts[i] = [Math.round(x * 1000) / 1000, Math.round(val * 1000) / 1000];
    store.set(`shape.${id}`, pts, { commit: false });
  });
  const end = () => {
    if (!drag) return;
    drag = null;
    store.commit();
    draw();
  };
  cvs.addEventListener('pointerup', end);
  cvs.addEventListener('pointercancel', end);
  cvs.addEventListener('dblclick', (e) => {
    const r = rect();
    const hit = hitPoint(e.clientX - r.left, e.clientY - r.top);
    if (!hit) return;
    const pts = store.view().shape[hit.id];
    if (hit.i > 0 && hit.i < pts.length - 1) store.set(`shape.${hit.id}`, pts.filter((_, j) => j !== hit.i));
  });

  return {
    draw,
    get active() {
      return active;
    },
    set active(v) {
      active = !!v;
      draw();
    },
  };
}
