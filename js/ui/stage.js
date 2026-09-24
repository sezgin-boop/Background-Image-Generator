// Stage: fits the preview canvas to the available space and draws draggable handles
// for mesh points and the focus/center point directly on the canvas.

import { h } from './dom.js';
import { Renderer } from '../renderer.js';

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
    (['rings', 'orb'].includes(s.glass.style) && s.glass.strength > 0);

  function dragHandle(el, onMove) {
    el.addEventListener('pointerdown', (e) => {
      e.preventDefault();
      e.stopPropagation();
      el.setPointerCapture(e.pointerId);
      el.classList.add('dragging');
      const move = (ev) => {
        const r = frame.getBoundingClientRect();
        const x = Math.min(1.2, Math.max(-0.2, (ev.clientX - r.left) / r.width));
        const y = Math.min(1.2, Math.max(-0.2, (ev.clientY - r.top) / r.height));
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
