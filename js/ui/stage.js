// Stage: fits the preview canvas to the available space and draws draggable handles
// for mesh points, the focus/center point and scene objects directly on the canvas.

import { h } from './dom.js';
import { Renderer } from '../renderer.js';
import { TYPE_CHAR, TYPE_LABEL } from './objects.js';
import { animate } from '../keyframes.js';

const CENTER_MODES = new Set(['radial', 'conic', 'diamond', 'spiral']);

// Handles are moved every frame. Write to the page only what changed: setting an attribute or a
// style to the value it already has still makes the browser restyle (and here, lay out) the page.
const written = new WeakMap();
function setStyle(el, k, v) {
  let m = written.get(el);
  if (!m) written.set(el, (m = {}));
  if (m[k] === v) return;
  m[k] = v;
  el.style[k] = v;
}
const setHidden = (el, v) => {
  if (el.hidden !== v) el.hidden = v;
};
const setText = (el, v) => {
  if (el.textContent !== v) el.textContent = v;
};

export function createStage({ store, ui, frame, canvas, overlay, host }) {
  let fit = { w: 1, h: 1 };
  // The handles sit in the design's own frame. On a tall canvas framed to Fit (Renderer.frameFit)
  // the design is drawn smaller, centred: this layer is that frame (dfit), so handles stay on what
  // they move and drags read positions in the design's terms.
  const outer = overlay;
  overlay = h('div', { class: 'stage-design' });
  outer.append(overlay);
  let dfit = { w: 1, h: 1 };
  let designKey = '';
  function placeDesign(state) {
    const vf = Renderer.frameFit(state, state.canvas.width / state.canvas.height);
    const key = `${fit.w}x${fit.h}/${vf}`;
    if (key === designKey) return;
    designKey = key;
    dfit = { w: fit.w / vf, h: fit.h / vf };
    overlay.style.width = `${dfit.w}px`;
    overlay.style.height = `${dfit.h}px`;
    overlay.style.left = `${(fit.w - dfit.w) / 2}px`;
    overlay.style.top = `${(fit.h - dfit.h) / 2}px`;
  }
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
    placeDesign(store.state);
    ui.emit('layout');
  }
  new ResizeObserver(layout).observe(host);

  const needsCenter = (s) =>
    CENTER_MODES.has(s.shape.mode) ||
    (s.shape.mode === 'flow' && s.style?.flow?.swirl !== 0) ||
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
      const r0 = overlay.getBoundingClientRect();
      onStart?.((e.clientX - r0.left) / r0.width, (e.clientY - r0.top) / r0.height);
      const move = (ev) => {
        const r = overlay.getBoundingClientRect();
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
    setHidden(maskHandle, !on);
    setHidden(maskSize, !on || G.maskShape === 'split');
    if (!on) return;
    const a = state.canvas.width / state.canvas.height;
    setStyle(maskHandle, 'transform', `translate(${G.maskX * dfit.w}px, ${G.maskY * dfit.h}px)`);
    const ang = ((G.maskAngle || 0) * Math.PI) / 180;
    const hw = G.maskShape === 'band' ? 0 : G.maskW / 2;
    const hh = G.maskH / 2;
    const cx = G.maskX + (Math.cos(ang) * hw - Math.sin(ang) * hh) / a;
    const cy = G.maskY + (Math.sin(ang) * hw + Math.cos(ang) * hh);
    setStyle(maskSize, 'transform', `translate(${cx * dfit.w}px, ${cy * dfit.h}px)`);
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
  // Text blocks: a numbered handle where each one is anchored; pressing it selects it in Text.
  let blockHandles = [];
  function ensureBlockHandles(n) {
    if (blockHandles.length === n) return;
    blockHandles.forEach((el) => el.remove());
    blockHandles = Array.from({ length: n }, (_, i) => {
      const el = h('div', { class: 'handle layer-handle block-handle', title: 'Text — drag to move', hidden: true }, String(i + 1));
      let start = null;
      el.addEventListener('pointerdown', () => ui.selectTextBlock?.(i));
      dragHandle(el, (x, y) => {
        if (!start) return;
        store.setMany({ [`text.blocks.${i}.x`]: r3(start.ox + x - start.px), [`text.blocks.${i}.y`]: r3(start.oy + y - start.py) }, { commit: false, path: 'text' });
      }, (px, py) => {
        const b = store.view().text.blocks[i];
        start = { ox: b.x, oy: b.y, px, py };
      });
      overlay.append(el);
      return el;
    });
  }
  function updateLayerHandles(state, show) {
    const im = state.image;
    setHidden(imageHandle, !show || !(im.on && im.asset));
    setStyle(imageHandle, 'transform', `translate(${im.x * dfit.w}px, ${im.y * dfit.h}px)`);
    const tx = state.text;
    setHidden(textHandle, !show || !tx.on || !tx.content);
    setStyle(textHandle, 'transform', `translate(${tx.x * dfit.w}px, ${tx.y * dfit.h}px)`);
    const blocks = tx.blocks || [];
    ensureBlockHandles(blocks.length);
    blocks.forEach((b, i) => {
      setHidden(blockHandles[i], !show || !tx.on);
      setStyle(blockHandles[i], 'transform', `translate(${b.x * dfit.w}px, ${b.y * dfit.h}px)`);
    });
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
    setStyle(pathSvg, 'display', keyed ? '' : 'none');
    if (!keyed) return;
    // (Drawn again only when the object's own path changed, not on every change to the design: it asks
    // for 97 moments of the loop.)
    const el = s.elements[i];
    const mine = s.tracks.filter((t) => t.path.startsWith(`elements.${i}.`) && /\.[xy]$/.test(t.path));
    const key = `${JSON.stringify([mine, el.x, el.y, s.canvas.width, s.canvas.height, Renderer.objectScale(s, aspectOf())])}|${i}|${dfit.w}x${dfit.h}`;
    if (key === pathKey) return;
    pathKey = key;
    const pts = [];
    const fx = Renderer.objectScale(s, aspectOf());
    for (let k = 0; k <= 96; k++) {
      const e = animate(s, k / 96).elements[i];
      if (e) pts.push(`${((0.5 + (e.x - 0.5) * fx) * dfit.w).toFixed(1)},${(e.y * dfit.h).toFixed(1)}`);
    }
    pathSvg.setAttribute('width', dfit.w);
    pathSvg.setAttribute('height', dfit.h);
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
        // Objects may be placed across a narrower frame than the canvas (objectFrame).
        const fx = Renderer.objectScale(store.view(), aspectOf());
        if (e.type === 'line') {
          if (!start) return;
          store.setMany({ [`elements.${i}.x`]: r3(start.ox + (x - start.px) / fx), [`elements.${i}.y`]: r3(start.oy + y - start.py) }, { commit: false, path: 'elements' });
        } else {
          const pose = Renderer.elementPose(e, i, T(), fx);
          store.setMany({ [`elements.${i}.x`]: r3(e.x + (x - pose.x) / fx), [`elements.${i}.y`]: r3(y - (pose.y - e.y)) }, { commit: false, path: 'elements' });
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
    const a = aspectOf();
    const pose = Renderer.elementPose(e, i, T(), Renderer.objectScale(store.view(), a));
    let r = Math.hypot((x - pose.x) * a, y - pose.y);
    if (e.type === 'sparks') r = (2 * r) / a;
    if (e.type === 'pills') r *= 2;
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
        const fx = Renderer.objectScale(store.view(), aspectOf());
        const anim = Renderer.linePoints(e, T(), fx)[k];
        const dy = anim[1] - e.points[k][1];
        const pts = e.points.map((p) => [...p]);
        pts[k] = [r3(e.points[k][0] + (x - anim[0]) / fx), r3(y - dy)];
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
    const fx = Renderer.objectScale(state, a);
    let selLine = null;
    els.forEach((e, i) => {
      const hEl = elHandles[i];
      let x;
      let y;
      if (e.type === 'line') {
        const pts = Renderer.linePoints(e, loopT, fx);
        x = pts.reduce((a, p) => a + p[0], 0) / pts.length;
        y = pts.reduce((a, p) => a + p[1], 0) / pts.length;
        if (i === ui.element) selLine = { e, pts };
      } else {
        const pose = Renderer.elementPose(e, i, loopT, fx);
        x = pose.x;
        y = pose.y;
        if (i === ui.element && show) {
          // Sparks: size is the emitter's width as a share of the canvas width; a glass stack's
          // is a pill's width.
          const half = e.type === 'sparks' ? (pose.size * a) / 2 : e.type === 'pills' ? pose.size / 2 : pose.size;
          const rpx = half * dfit.h;
          setStyle(sizeRing, 'width', `${rpx * 2}px`);
          setStyle(sizeRing, 'height', `${rpx * 2}px`);
          setStyle(sizeRing, 'transform', `translate(${x * dfit.w - rpx}px, ${y * dfit.h - rpx}px)`);
          setStyle(sizeHandle, 'transform', `translate(${(x + half / a) * dfit.w}px, ${y * dfit.h}px)`);
        }
      }
      setText(hEl, TYPE_CHAR[e.type] || '•');
      const tip = `${TYPE_LABEL[e.type] || 'Object'} — drag to move${e.type === 'line' ? ' the whole line' : ''}`;
      if (hEl.title !== tip) hEl.title = tip;
      setStyle(hEl, 'transform', `translate(${x * dfit.w}px, ${y * dfit.h}px)`);
      hEl.classList.toggle('active', i === ui.element);
      setHidden(hEl, !show || !e.on);
    });
    updateMotionPath(show);
    const sel = els[ui.element];
    const circleSel = show && sel && sel.on && sel.type !== 'line';
    // Sparks rise from a line and light streaks fill an area: only the size handle.
    setHidden(sizeRing, !circleSel || sel.type === 'sparks' || sel.type === 'streaks');
    setHidden(sizeHandle, !circleSel);
    ensurePtHandles(selLine && show ? selLine.pts.length : 0);
    if (selLine && show) {
      selLine.pts.forEach(([px, py], k) => {
        setStyle(ptHandles[k], 'transform', `translate(${px * dfit.w}px, ${py * dfit.h}px)`);
      });
    }
  }

  // ---- Drawn shapes: a dot at each one's center to pick it; the selected one gets an outline, a
  // move handle, a resize corner and a rotate knob (lines: a handle at each end).
  const LINE_KINDS = new Set(['line', 'arrow', 'squiggle']);
  let shDots = [];
  const shBox = h('div', { class: 'shape-box', hidden: true });
  const shMove = h('div', { class: 'handle shape-handle', title: 'Shape — drag to move', hidden: true });
  const shSize = h('div', { class: 'handle size-handle', title: 'Drag to resize', hidden: true });
  const shRot = h('div', { class: 'handle rot-handle', title: 'Drag to rotate', hidden: true });
  const shEnds = [0, 1].map(() => h('div', { class: 'handle pt-handle', title: 'Drag this end', hidden: true }));
  overlay.append(shBox, shMove, shSize, shRot, ...shEnds);
  const shapeAt = () => {
    const i = ui.shape ?? 0;
    const sh = store.view().shapes[i];
    return sh ? { i, sh, pose: Renderer.shapePose(sh, i, T()) } : null;
  };
  // A shape's drags keep the part of its position that comes from its own motion.
  let shStart = null;
  dragHandle(shMove, (x, y) => {
    const c = shapeAt();
    if (!c || !shStart) return;
    store.setMany({ [`shapes.${c.i}.x`]: r3(shStart.ox + x - shStart.px), [`shapes.${c.i}.y`]: r3(shStart.oy + y - shStart.py) }, { commit: false, path: 'shapes' });
  }, (px, py) => {
    const c = shapeAt();
    shStart = c ? { ox: c.sh.x, oy: c.sh.y, px, py } : null;
  });
  const local = (c, x, y) => {
    const a = aspectOf();
    const dx = (x - c.pose.x) * a;
    const dy = y - c.pose.y;
    return [Math.cos(c.pose.rot) * dx + Math.sin(c.pose.rot) * dy, -Math.sin(c.pose.rot) * dx + Math.cos(c.pose.rot) * dy];
  };
  dragHandle(shSize, (x, y) => {
    const c = shapeAt();
    if (!c) return;
    const [lx, ly] = local(c, x, y);
    const w = Math.max(0.005, r3(Math.abs(lx) * 2));
    const hh = Math.max(0.005, r3(Math.abs(ly) * 2));
    if (['circle', 'polygon', 'star', 'arc'].includes(c.sh.kind) && Math.abs(c.sh.w - c.sh.h) < 1e-3) {
      const m = Math.max(w, hh);
      store.setMany({ [`shapes.${c.i}.w`]: m, [`shapes.${c.i}.h`]: m }, { commit: false, path: 'shapes' });
    } else store.setMany({ [`shapes.${c.i}.w`]: w, [`shapes.${c.i}.h`]: hh }, { commit: false, path: 'shapes' });
  });
  dragHandle(shRot, (x, y) => {
    const c = shapeAt();
    if (!c) return;
    const a = aspectOf();
    let deg = (Math.atan2(y - c.pose.y, (x - c.pose.x) * a) * 180) / Math.PI + 90;
    deg = ((deg + 540) % 360) - 180;
    const base = deg - ((c.pose.rot - ((c.sh.rotation || 0) * Math.PI) / 180) * 180) / Math.PI;
    store.set(`shapes.${c.i}.rotation`, Math.round(base * 2) / 2, { commit: false });
  });
  shEnds.forEach((el, k) => dragHandle(el, (x, y) => {
    const c = shapeAt();
    if (!c) return;
    const a = aspectOf();
    // The other end stays put.
    const hw = c.sh.w / 2;
    const s = k === 0 ? 1 : -1;
    const ox = c.pose.x + (s * hw * Math.cos(c.pose.rot)) / a;
    const oy = c.pose.y + s * hw * Math.sin(c.pose.rot);
    const dx = (x - ox) * a;
    const dy = y - oy;
    const len = Math.max(0.005, Math.hypot(dx, dy));
    let deg = (Math.atan2(dy, dx) * 180) / Math.PI;
    if (k === 0) deg += 180;
    deg = ((deg + 540) % 360) - 180;
    store.setMany({
      [`shapes.${c.i}.x`]: r3(c.sh.x + ((x + ox) / 2 - c.pose.x)),
      [`shapes.${c.i}.y`]: r3(c.sh.y + ((y + oy) / 2 - c.pose.y)),
      [`shapes.${c.i}.w`]: r3(len),
      [`shapes.${c.i}.rotation`]: Math.round(deg * 2) / 2,
    }, { commit: false, path: 'shapes' });
  }));

  function ensureShDots(n) {
    if (shDots.length === n) return;
    shDots.forEach((d) => d.remove());
    shDots = Array.from({ length: n }, (_, i) => {
      const d = h('div', { class: 'handle shape-dot', title: 'Select this shape' });
      d.addEventListener('pointerdown', (e) => {
        e.stopPropagation();
        ui.shape = i;
        store.emit({ path: 'shapes' });
      });
      overlay.append(d);
      return d;
    });
  }

  function updateShapeHandles(state, loopT, show) {
    const shapes = state.shapes || [];
    ensureShDots(shapes.length);
    const sel = ui.shape ?? 0;
    shapes.forEach((sh, i) => {
      const p = Renderer.shapePose(sh, i, loopT);
      setStyle(shDots[i], 'transform', `translate(${p.x * dfit.w}px, ${p.y * dfit.h}px)`);
      setHidden(shDots[i], !show || !sh.on || i === sel);
    });
    const sh = shapes[sel];
    const on = show && sh && sh.on;
    [shBox, shMove, shSize, shRot, ...shEnds].forEach((el) => setHidden(el, !on));
    if (!on) return;
    const p = Renderer.shapePose(sh, sel, loopT);
    const cx = p.x * dfit.w;
    const cy = p.y * dfit.h;
    const hw = (sh.w / 2) * dfit.h;
    const hh = (sh.h / 2) * dfit.h;
    const line = LINE_KINDS.has(sh.kind);
    const cs = Math.cos(p.rot);
    const sn = Math.sin(p.rot);
    const at = (lx, ly) => `translate(${cx + cs * lx - sn * ly}px, ${cy + sn * lx + cs * ly}px)`;
    const bh = line && sh.kind !== 'squiggle' ? 0 : hh;
    setStyle(shBox, 'width', `${hw * 2}px`);
    setStyle(shBox, 'height', `${bh * 2}px`);
    setStyle(shBox, 'transform', `translate(${cx - hw}px, ${cy - bh}px) rotate(${p.rot}rad)`);
    shBox.classList.toggle('flat', bh === 0);
    setText(shMove, '');
    setStyle(shMove, 'transform', `translate(${cx}px, ${cy}px)`);
    setHidden(shSize, line);
    setStyle(shSize, 'transform', at(hw, hh));
    setHidden(shRot, line);
    setStyle(shRot, 'transform', at(0, -hh - 22));
    shEnds.forEach((el, k) => {
      setHidden(el, !line);
      setStyle(el, 'transform', at(k === 0 ? -hw : hw, 0));
    });
  }

  // ---- Draw on the canvas: with a shape picked in Draw mode, drag to draw it.
  const drawLayer = h('div', { class: 'draw-layer', hidden: true });
  const drawPreview = h('div', { class: 'draw-preview', hidden: true });
  outer.append(drawLayer);
  overlay.append(drawPreview);
  let drawTool = null;
  ui.on('drawmode', (tool) => {
    drawTool = tool;
    setHidden(drawLayer, !tool);
    frame.classList.toggle('drawing', !!tool);
  });
  drawLayer.addEventListener('pointerdown', (e) => {
    if (!drawTool) return;
    e.preventDefault();
    drawLayer.setPointerCapture(e.pointerId);
    const r = overlay.getBoundingClientRect();
    const uv = (ev) => [(ev.clientX - r.left) / r.width, (ev.clientY - r.top) / r.height];
    const start = uv(e);
    let end = start;
    const line = LINE_KINDS.has(drawTool);
    const place = () => {
      const a = aspectOf();
      const dx = (end[0] - start[0]) * a;
      const dy = end[1] - start[1];
      if (line) {
        const len = Math.hypot(dx, dy);
        return { x: (start[0] + end[0]) / 2, y: (start[1] + end[1]) / 2, w: len, rotation: (Math.atan2(dy, dx) * 180) / Math.PI, len };
      }
      let w = Math.abs(dx);
      let hh = Math.abs(dy);
      if (e.shiftKey || ['circle', 'polygon', 'star', 'arc', 'cross'].includes(drawTool)) {
        if (e.shiftKey || drawTool !== 'circle') w = hh = Math.max(w, hh);
      }
      return { x: start[0] + (Math.sign(end[0] - start[0]) * w) / a / 2, y: start[1] + (Math.sign(end[1] - start[1]) * hh) / 2, w, h: hh, len: Math.max(w, hh) };
    };
    drawPreview.hidden = false;
    const show = () => {
      const g = place();
      drawPreview.classList.toggle('flat', line);
      if (line) {
        drawPreview.style.width = `${g.w * dfit.h}px`;
        drawPreview.style.height = '0px';
        drawPreview.style.transform = `translate(${g.x * dfit.w - (g.w * dfit.h) / 2}px, ${g.y * dfit.h}px) rotate(${g.rotation}deg)`;
      } else {
        drawPreview.style.width = `${g.w * dfit.h}px`;
        drawPreview.style.height = `${g.h * dfit.h}px`;
        drawPreview.style.transform = `translate(${g.x * dfit.w - (g.w * dfit.h) / 2}px, ${g.y * dfit.h - (g.h * dfit.h) / 2}px)`;
        drawPreview.style.borderRadius = drawTool === 'circle' ? '50%' : '0';
      }
    };
    show();
    const move = (ev) => {
      end = uv(ev);
      show();
    };
    const up = () => {
      drawLayer.removeEventListener('pointermove', move);
      drawLayer.removeEventListener('pointerup', up);
      drawLayer.removeEventListener('pointercancel', up);
      drawPreview.hidden = true;
      const g = place();
      const tiny = g.len < 0.012;
      const init = tiny ? { x: r3(start[0]), y: r3(start[1]) } : { x: r3(g.x), y: r3(g.y), w: Math.max(0.005, r3(g.w)), ...(line ? { rotation: Math.round(g.rotation * 2) / 2 } : { h: Math.max(0.005, r3(g.h)) }) };
      ui.addShape?.(drawTool, init);
      store.commit();
    };
    drawLayer.addEventListener('pointermove', move);
    drawLayer.addEventListener('pointerup', up);
    drawLayer.addEventListener('pointercancel', up);
  });

  /** Called every rendered frame to keep handles glued to animated points. */
  // While a design plays its handles rest, out of sight, until the pointer comes over it (or a finger
  // touches it): the preview is clean, and moving them along on every frame made the browser put the
  // whole Studio's layers together again each time, the largest part of a frame. Paused, they're there.
  let over = false;
  let awakeUntil = 0;
  let movedAt = 0;
  let resting = false;
  frame.addEventListener('pointerenter', () => (over = true));
  frame.addEventListener('pointerleave', (e) => {
    over = false;
    awakeUntil = performance.now() + (e.pointerType === 'mouse' ? 400 : 2500);
  });

  function updateHandles(state, loopT, playing = false) {
    placeDesign(state);
    const now = performance.now();
    const held = playing && !!overlay.querySelector('.dragging');
    const rest = playing && !over && !held && !drawTool && now > awakeUntil;
    if (rest !== resting) {
      resting = rest;
      outer.classList.toggle('resting', rest);
    }
    if (rest) return;
    // Half of the frames are enough for them to follow, unless one is being dragged.
    if (playing && !held && now - movedAt < 30) return;
    movedAt = now;
    const show = handlesVisible && !ui.fullscreen;
    const isMesh = ['mesh', 'flow', 'retro', 'watercolor'].includes(state.shape.mode);
    ensureMeshHandles(isMesh ? state.gradient.stops.length : 0);
    if (isMesh) {
      const pts = Renderer.meshPoints(state, loopT);
      meshHandles.forEach((el, i) => {
        const p = pts[i];
        setStyle(el, 'transform', `translate(${p.x * dfit.w}px, ${p.y * dfit.h}px)`);
        setStyle(el.firstChild, 'background', state.gradient.stops[i].color);
        el.classList.toggle('active', i === ui.selectedStop);
        setHidden(el, !show);
      });
    }
    setHidden(centerHandle, !show || !needsCenter(state));
    setStyle(centerHandle, 'transform', `translate(${state.shape.cx * dfit.w}px, ${state.shape.cy * dfit.h}px)`);
    updateElementHandles(state, loopT, show);
    updateMaskHandles(state, show);
    updateLayerHandles(state, show);
    updateShapeHandles(state, loopT, show || !!drawTool);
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
