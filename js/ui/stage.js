// Stage: fits the preview canvas to the available space and draws draggable handles
// for mesh points, the focus/center point and scene objects directly on the canvas.

import { h } from './dom.js';
import { Renderer } from '../renderer.js';
import { TYPE_CHAR, TYPE_LABEL } from './objects.js';

const CENTER_MODES = new Set(['radial', 'conic', 'diamond', 'spiral']);

export function createStage({ store, ui, frame, canvas, overlay, host }) {
  let fit = { w: 1, h: 1 };
  let handlesVisible = true;
  let meshHandles = [];
  const centerHandle = h('div', { class: 'handle center-handle', title: 'Focus point — drag to move' });
  overlay.append(centerHandle);

  function layout() {
    const { width: cw, height: ch } = store.state.canvas;
    const r = host.getBoundingClientRect();
    const pad = window.innerWidth < 700 ? 12 : 28;
    const availW = Math.max(40, r.width - pad * 2);
    const availH = Math.max(40, r.height - pad * 2);
    const s = Math.min(availW / cw, availH / ch);
    fit = { w: Math.max(1, Math.floor(cw * s)), h: Math.max(1, Math.floor(ch * s)) };
    frame.style.width = `${fit.w}px`;
    frame.style.height = `${fit.h}px`;
    ui.emit('layout');
  }
  new ResizeObserver(layout).observe(host);

  const needsCenter = (s) =>
    CENTER_MODES.has(s.shape.mode) ||
    s.distort.swirl !== 0 || s.distort.ripple !== 0 || s.distort.kaleido >= 2 ||
    s.patterns.some((l) => l.on && l.type === 'rings') ||
    (s.dots.on && (s.dots.layout === 'radial' || s.dots.wave > 0)) ||
    (s.glass.style === 'rings' && s.glass.strength > 0) ||
    (s.distort.blur > 0 && s.distort.blurFocus > 0);

  function dragHandle(el, onMove, onStart) {
    el.addEventListener('pointerdown', (e) => {
      e.preventDefault();
      e.stopPropagation();
      el.setPointerCapture(e.pointerId);
      el.classList.add('dragging');
      const r0 = frame.getBoundingClientRect();
      onStart?.((e.clientX - r0.left) / r0.width, (e.clientY - r0.top) / r0.height);
      const move = (ev) => {
        const r = frame.getBoundingClientRect();
        const x = Math.min(1.5, Math.max(-0.5, (ev.clientX - r.left) / r.width));
        const y = Math.min(1.5, Math.max(-0.5, (ev.clientY - r.top) / r.height));
        onMove(Math.round(x * 1000) / 1000, Math.round(y * 1000) / 1000);
      };
      const up = () => {
        el.classList.remove('dragging');
        el.removeEventListener('pointermove', move);
        el.removeEventListener('pointerup', up);
        el.removeEventListener('pointercancel', up);
        store.commit();
      };
      el.addEventListener('pointermove', move);
      el.addEventListener('pointerup', up);
      el.addEventListener('pointercancel', up);
    });
  }

  dragHandle(centerHandle, (x, y) => {
    store.update((s) => {
      s.shape.cx = x;
      s.shape.cy = y;
    }, { commit: false, path: 'shape.cx' });
  });

  function ensureMeshHandles(n) {
    if (meshHandles.length === n) return;
    meshHandles.forEach((m) => m.remove());
    meshHandles = Array.from({ length: n }, (_, i) => {
      const el = h('div', { class: 'handle mesh-handle', title: 'Drag to move this color · click to select' }, h('span'));
      el.addEventListener('pointerdown', () => ui.select(i));
      dragHandle(el, (x, y) => {
        // Handles show animated positions; store the base position under the pointer.
        const pt = Renderer.meshPoints(store.state, ui.loopT)[i];
        const st = store.state.gradient.stops[i];
        const bx = x - (pt.x - st.x);
        const by = y - (pt.y - st.y);
        store.update((s) => {
          s.gradient.stops[i].x = Math.round(bx * 1000) / 1000;
          s.gradient.stops[i].y = Math.round(by * 1000) / 1000;
        }, { commit: false, path: 'gradient.stops' });
      });
      overlay.append(el);
      return el;
    });
  }

  // ---- Scene objects: a move handle per object, plus size ring / line points for the selected one.
  let elHandles = [];
  let ptHandles = [];
  const sizeRing = h('div', { class: 'size-ring', hidden: true });
  const sizeHandle = h('div', { class: 'handle size-handle', title: 'Drag to resize', hidden: true });
  overlay.append(sizeRing, sizeHandle);
  const aspectOf = () => store.state.canvas.width / store.state.canvas.height;
  const r3 = (v) => Math.round(v * 1000) / 1000;

  function ensureElHandles(n) {
    if (elHandles.length === n) return;
    elHandles.forEach((m) => m.remove());
    elHandles = Array.from({ length: n }, (_, i) => {
      const el = h('div', { class: 'handle el-handle' });
      el.addEventListener('pointerdown', () => {
        if (ui.element !== i) {
          ui.element = i;
          store.emit({ path: 'elements' });
        }
      });
      let start = null;
      dragHandle(el, (x, y) => {
        const e = store.state.elements[i];
        if (!e) return;
        if (e.type === 'line') {
          if (!start) return;
          store.update((s) => {
            s.elements[i].x = r3(start.ox + x - start.px);
            s.elements[i].y = r3(start.oy + y - start.py);
          }, { commit: false, path: 'elements' });
        } else {
          const pose = Renderer.elementPose(e, i, ui.loopT);
          store.update((s) => {
            s.elements[i].x = r3(x - (pose.x - e.x));
            s.elements[i].y = r3(y - (pose.y - e.y));
          }, { commit: false, path: 'elements' });
        }
      }, (px, py) => {
        const e = store.state.elements[i];
        start = e ? { ox: e.x, oy: e.y, px, py } : null;
      });
      overlay.append(el);
      return el;
    });
  }

  dragHandle(sizeHandle, (x, y) => {
    const i = ui.element;
    const e = store.state.elements[i];
    if (!e || e.type === 'line') return;
    const pose = Renderer.elementPose(e, i, ui.loopT);
    const a = aspectOf();
    const r = Math.hypot((x - pose.x) * a, y - pose.y);
    const k = pose.size / (e.size || 1);
    store.update((s) => (s.elements[i].size = Math.max(0.01, r3(r / (k || 1)))), { commit: false, path: 'elements' });
  });

  function ensurePtHandles(n) {
    if (ptHandles.length === n) return;
    ptHandles.forEach((m) => m.remove());
    ptHandles = Array.from({ length: n }, (_, k) => {
      const el = h('div', { class: 'handle pt-handle', title: 'Drag to shape the line · double-click to remove' });
      dragHandle(el, (x, y) => {
        const i = ui.element;
        const e = store.state.elements[i];
        if (!e || e.type !== 'line' || !e.points[k]) return;
        const anim = Renderer.linePoints(e, ui.loopT)[k];
        const dx = anim[0] - e.points[k][0];
        const dy = anim[1] - e.points[k][1];
        store.update((s) => (s.elements[i].points[k] = [r3(x - dx), r3(y - dy)]), { commit: false, path: 'elements' });
      });
      el.addEventListener('dblclick', (ev) => {
        ev.stopPropagation();
        const i = ui.element;
        const e = store.state.elements[i];
        if (!e || e.type !== 'line' || e.points.length <= 2) return;
        store.update((s) => s.elements[i].points.splice(k, 1), { path: 'elements' });
      });
      overlay.append(el);
      return el;
    });
  }

  function updateElementHandles(state, loopT, show) {
    const els = state.elements || [];
    ensureElHandles(els.length);
    const a = state.canvas.width / state.canvas.height;
    let selLine = null;
    els.forEach((e, i) => {
      const hEl = elHandles[i];
      let x;
      let y;
      if (e.type === 'line') {
        const pts = Renderer.linePoints(e, loopT);
        x = pts.reduce((a, p) => a + p[0], 0) / pts.length;
        y = pts.reduce((a, p) => a + p[1], 0) / pts.length;
        if (i === ui.element) selLine = { e, pts };
      } else {
        const pose = Renderer.elementPose(e, i, loopT);
        x = pose.x;
        y = pose.y;
        if (i === ui.element && show) {
          const rpx = pose.size * fit.h;
          sizeRing.style.width = sizeRing.style.height = `${rpx * 2}px`;
          sizeRing.style.transform = `translate(${x * fit.w - rpx}px, ${y * fit.h - rpx}px)`;
          sizeHandle.style.transform = `translate(${(x + pose.size / a) * fit.w}px, ${y * fit.h}px)`;
        }
      }
      hEl.textContent = TYPE_CHAR[e.type] || '•';
      hEl.title = `${TYPE_LABEL[e.type] || 'Object'} — drag to move${e.type === 'line' ? ' the whole line' : ''}`;
      hEl.style.transform = `translate(${x * fit.w}px, ${y * fit.h}px)`;
      hEl.classList.toggle('active', i === ui.element);
      hEl.hidden = !show || !e.on;
    });
    const sel = els[ui.element];
    const circleSel = show && sel && sel.on && sel.type !== 'line';
    sizeRing.hidden = !circleSel;
    sizeHandle.hidden = !circleSel;
    ensurePtHandles(selLine && show ? selLine.pts.length : 0);
    if (selLine && show) {
      selLine.pts.forEach(([px, py], k) => {
        ptHandles[k].style.transform = `translate(${px * fit.w}px, ${py * fit.h}px)`;
      });
    }
  }

  /** Called every rendered frame to keep handles glued to animated points. */
  function updateHandles(state, loopT) {
    const show = handlesVisible && !ui.fullscreen;
    const isMesh = state.shape.mode === 'mesh';
    ensureMeshHandles(isMesh ? state.gradient.stops.length : 0);
    if (isMesh) {
      const pts = Renderer.meshPoints(state, loopT);
      meshHandles.forEach((el, i) => {
        const p = pts[i];
        el.style.transform = `translate(${p.x * fit.w}px, ${p.y * fit.h}px)`;
        el.firstChild.style.background = state.gradient.stops[i].color;
        el.classList.toggle('active', i === ui.selectedStop);
        el.hidden = !show;
      });
    }
    centerHandle.hidden = !show || !needsCenter(state);
    centerHandle.style.transform = `translate(${state.shape.cx * fit.w}px, ${state.shape.cy * fit.h}px)`;
    updateElementHandles(state, loopT, show);
  }

  return {
    layout,
    updateHandles,
    get fit() {
      return fit;
    },
    get handlesVisible() {
      return handlesVisible;
    },
    set handlesVisible(v) {
      handlesVisible = v;
    },
  };
}
