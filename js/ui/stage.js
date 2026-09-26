// Stage: fits the preview canvas to the available space and draws draggable handles
// for mesh points, the focus/center point and scene objects directly on the canvas.

import { h } from './dom.js';
import { Renderer } from '../renderer.js';
import { TYPE_CHAR, TYPE_LABEL } from './objects.js';
import { animate } from '../keyframes.js';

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
    (s.distort.blur > 0 && s.distort.blurFocus > 0) ||
    s.distort.mirror === 'twin';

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

  // Drags read what is on screen (keyframes and motion applied) and write through store.set, so
  // animated settings get a key at the current time.
  const T = () => ui.motionT ?? ui.loopT;

  dragHandle(centerHandle, (x, y) => {
    store.setMany({ 'shape.cx': x, 'shape.cy': y }, { commit: false, path: 'shape.cx' });
  });

  // ---- Glass mask: move handle at its center, resize handle at a corner (or the band edge).
  const maskHandle = h('div', { class: 'handle mask-handle', title: 'Glass mask — drag to move', hidden: true });
  const maskSize = h('div', { class: 'handle mask-size-handle', title: 'Drag to resize the glass', hidden: true });
  overlay.append(maskHandle, maskSize);
  dragHandle(maskHandle, (x, y) => {
    store.setMany({ 'glass.maskX': x, 'glass.maskY': y }, { commit: false, path: 'glass' });
  });
  dragHandle(maskSize, (x, y) => {
    const G = store.view().glass;
    const a = aspectOf();
    const dx = (x - G.maskX) * a;
    const dy = y - G.maskY;
    const ang = ((G.maskAngle || 0) * Math.PI) / 180;
    const lx = Math.cos(ang) * dx + Math.sin(ang) * dy;
    const ly = -Math.sin(ang) * dx + Math.cos(ang) * dy;
    const r3v = (v) => Math.round(Math.max(0.02, v) * 1000) / 1000;
    if (G.maskShape === 'band') store.set('glass.maskH', r3v(Math.abs(ly) * 2), { commit: false });
    else store.setMany({ 'glass.maskW': r3v(Math.abs(lx) * 2), 'glass.maskH': r3v(Math.abs(ly) * 2) }, { commit: false, path: 'glass' });
  });

  function updateMaskHandles(state, show) {
    const G = state.glass;
    const on = show && G.style !== 'none' && G.maskShape && G.maskShape !== 'none';
    maskHandle.hidden = !on;
    maskSize.hidden = !on || G.maskShape === 'split';
    if (!on) return;
    const a = state.canvas.width / state.canvas.height;
    maskHandle.style.transform = `translate(${G.maskX * fit.w}px, ${G.maskY * fit.h}px)`;
    const ang = ((G.maskAngle || 0) * Math.PI) / 180;
    const hw = G.maskShape === 'band' ? 0 : G.maskW / 2;
    const hh = G.maskH / 2;
    const cx = G.maskX + (Math.cos(ang) * hw - Math.sin(ang) * hh) / a;
    const cy = G.maskY + (Math.sin(ang) * hw + Math.cos(ang) * hh);
    maskSize.style.transform = `translate(${cx * fit.w}px, ${cy * fit.h}px)`;
  }

  // ---- Image and text layers: a move handle at each center.
  const layerHandle = (key, char, label) => {
    const el = h('div', { class: 'handle layer-handle', title: `${label} — drag to move`, hidden: true }, char);
    let start = null;
    dragHandle(el, (x, y) => {
      if (!start) return;
      store.setMany({ [`${key}.x`]: r3(start.ox + x - start.px), [`${key}.y`]: r3(start.oy + y - start.py) }, { commit: false, path: key });
    }, (px, py) => {
      const L = store.view()[key];
      start = { ox: L.x, oy: L.y, px, py };
    });
    overlay.append(el);
    return el;
  };
  const imageHandle = layerHandle('image', '▣', 'Picture');
  const textHandle = layerHandle('text', 'T', 'Text');
  function updateLayerHandles(state, show) {
    const im = state.image;
    imageHandle.hidden = !show || !(im.on && im.asset);
    imageHandle.style.transform = `translate(${im.x * fit.w}px, ${im.y * fit.h}px)`;
    const tx = state.text;
    textHandle.hidden = !show || !tx.on;
    textHandle.style.transform = `translate(${tx.x * fit.w}px, ${tx.y * fit.h}px)`;
  }

  function ensureMeshHandles(n) {
    if (meshHandles.length === n) return;
    meshHandles.forEach((m) => m.remove());
    meshHandles = Array.from({ length: n }, (_, i) => {
      const el = h('div', { class: 'handle mesh-handle', title: 'Drag to move this color · click to select' }, h('span'));
      el.addEventListener('pointerdown', () => ui.select(i));
      dragHandle(el, (x, y) => {
        // Handles show animated positions; store the base position under the pointer.
        const view = store.view();
        const pt = Renderer.meshPoints(view, T())[i];
        const st = view.gradient.stops[i];
        const bx = x - (pt.x - st.x);
        const by = y - (pt.y - st.y);
        store.setMany({
          [`gradient.stops.${i}.x`]: Math.round(bx * 1000) / 1000,
          [`gradient.stops.${i}.y`]: Math.round(by * 1000) / 1000,
        }, { commit: false, path: 'gradient.stops' });
      });
      overlay.append(el);
      return el;
    });
  }

  // ---- Scene objects: a move handle per object, plus size ring / line points for the selected one.
  let elHandles = [];
  let ptHandles = [];
  // Motion path of the selected object when its position is keyframed.
  const pathSvg = document.createElementNS('http://www.w3.org/2000/svg', 'svg');
  pathSvg.setAttribute('class', 'motion-path');
  const pathLine = document.createElementNS('http://www.w3.org/2000/svg', 'polyline');
  pathSvg.append(pathLine);
  overlay.append(pathSvg);
  let pathKey = '';
  function updateMotionPath(show) {
    const s = store.state;
    const i = ui.element;
    const keyed = show && s.elements[i] && s.tracks.some((t) => t.on !== false && (t.path === `elements.${i}.x` || t.path === `elements.${i}.y`));
    pathSvg.style.display = keyed ? '' : 'none';
    if (!keyed) return;
    const key = `${store.rev}|${i}|${fit.w}x${fit.h}`;
    if (key === pathKey) return;
    pathKey = key;
    const pts = [];
    for (let k = 0; k <= 96; k++) {
      const e = animate(s, k / 96).elements[i];
      if (e) pts.push(`${(e.x * fit.w).toFixed(1)},${(e.y * fit.h).toFixed(1)}`);
    }
    pathSvg.setAttribute('width', fit.w);
    pathSvg.setAttribute('height', fit.h);
    pathLine.setAttribute('points', pts.join(' '));
  }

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
        const e = store.view().elements[i];
        if (!e) return;
        if (e.type === 'line') {
          if (!start) return;
          store.setMany({ [`elements.${i}.x`]: r3(start.ox + x - start.px), [`elements.${i}.y`]: r3(start.oy + y - start.py) }, { commit: false, path: 'elements' });
        } else {
          const pose = Renderer.elementPose(e, i, T());
          store.setMany({ [`elements.${i}.x`]: r3(x - (pose.x - e.x)), [`elements.${i}.y`]: r3(y - (pose.y - e.y)) }, { commit: false, path: 'elements' });
        }
      }, (px, py) => {
        const e = store.view().elements[i];
        start = e ? { ox: e.x, oy: e.y, px, py } : null;
      });
      overlay.append(el);
      return el;
    });
  }

  dragHandle(sizeHandle, (x, y) => {
    const i = ui.element;
    const e = store.view().elements[i];
    if (!e || e.type === 'line') return;
    const pose = Renderer.elementPose(e, i, T());
    const a = aspectOf();
    let r = Math.hypot((x - pose.x) * a, y - pose.y);
    if (e.type === 'sparks') r = (2 * r) / a;
    const k = pose.size / (e.size || 1);
    store.set(`elements.${i}.size`, Math.max(0.01, r3(r / (k || 1))), { commit: false });
  });

  function ensurePtHandles(n) {
    if (ptHandles.length === n) return;
    ptHandles.forEach((m) => m.remove());
    ptHandles = Array.from({ length: n }, (_, k) => {
      const el = h('div', { class: 'handle pt-handle', title: 'Drag to shape the line · double-click to remove' });
      dragHandle(el, (x, y) => {
        const i = ui.element;
        const e = store.view().elements[i];
        if (!e || e.type !== 'line' || !e.points[k]) return;
        const anim = Renderer.linePoints(e, T())[k];
        const dx = anim[0] - e.points[k][0];
        const dy = anim[1] - e.points[k][1];
        const pts = e.points.map((p) => [...p]);
        pts[k] = [r3(x - dx), r3(y - dy)];
        store.set(`elements.${i}.points`, pts, { commit: false });
      });
      el.addEventListener('dblclick', (ev) => {
        ev.stopPropagation();
        const i = ui.element;
        const e = store.view().elements[i];
        if (!e || e.type !== 'line' || e.points.length <= 2) return;
        store.set(`elements.${i}.points`, e.points.filter((_, j) => j !== k));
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
          // Sparks: size is the emitter's width as a share of the canvas width.
          const half = e.type === 'sparks' ? (pose.size * a) / 2 : pose.size;
          const rpx = half * fit.h;
          sizeRing.style.width = sizeRing.style.height = `${rpx * 2}px`;
          sizeRing.style.transform = `translate(${x * fit.w - rpx}px, ${y * fit.h - rpx}px)`;
          sizeHandle.style.transform = `translate(${(x + half / a) * fit.w}px, ${y * fit.h}px)`;
        }
      }
      hEl.textContent = TYPE_CHAR[e.type] || '•';
      hEl.title = `${TYPE_LABEL[e.type] || 'Object'} — drag to move${e.type === 'line' ? ' the whole line' : ''}`;
      hEl.style.transform = `translate(${x * fit.w}px, ${y * fit.h}px)`;
      hEl.classList.toggle('active', i === ui.element);
      hEl.hidden = !show || !e.on;
    });
    updateMotionPath(show);
    const sel = els[ui.element];
    const circleSel = show && sel && sel.on && sel.type !== 'line';
    // Sparks rise from a line and light streaks fill an area: only the size handle.
    sizeRing.hidden = !circleSel || sel.type === 'sparks' || sel.type === 'streaks';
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
    updateMaskHandles(state, show);
    updateLayerHandles(state, show);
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
