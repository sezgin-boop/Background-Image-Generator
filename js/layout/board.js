// Layouts: the board. Pages sit side by side (a carousel reads left to right, and a seamless one
// has no gaps); the page you work on plays its background live and the others show stills. On top:
// selection handles, snapping guides, typing into text and moving a photo inside its frame.

import { h, icon } from '../ui/dom.js';
import { renderFrame } from '../frame.js';
import { formatById, timelineLength, PHOTO_MEDIA } from './doc.js';
import { animAt, keysAt, setKey } from './anim.js';
import { drawPage, hitTest, toLocal, bounds, fitText, layoutText, fontCss, textPad, photoImage, uploadPill, lookAt } from './draw.js';
import { bgState, bgKey, pageStill } from './bg.js';
import { isVideo, clipOf } from './media.js';

const DEG = Math.PI / 180;
const HEAD = 30; // room for the page label above each page
const GAP = 28;
const SNAP = 6; // screen pixels

export function createBoard({ store, host, renderer, getBrand, onChange, onContext }) {
  const board = h('div', { class: 'lp-board', tabindex: '-1' });
  const track = h('div', { class: 'lp-track' });
  const live = renderer.canvas;
  live.classList.add('lp-live');
  const selLayer = h('div', { class: 'lp-sel-layer' });
  const guideLayer = h('div', { class: 'lp-guides' });
  const hover = h('div', { class: 'lp-hover', hidden: true });
  // "Move in frame": drag the photo, and zoom it here (or pinch, or scroll).
  const cropZoom = h('input', { type: 'range', class: 'lp-crop-range', min: '1', max: '5', step: '0.01', value: '1', 'aria-label': 'Zoom the photo in its frame' });
  const cropBar = h('div', { class: 'lp-crop-bar', hidden: true },
    h('span', { class: 'lp-crop-tip' }, 'Drag to move the photo · pinch or scroll to zoom'),
    h('div', { class: 'lp-crop-zoom' },
      h('button', { type: 'button', class: 'icon-btn', title: 'Zoom out', 'aria-label': 'Zoom out', onclick: () => setPhotoZoom(photoZoom() / 1.2, true) }, icon('minus', 15)),
      cropZoom,
      h('button', { type: 'button', class: 'icon-btn', title: 'Zoom in', 'aria-label': 'Zoom in', onclick: () => setPhotoZoom(photoZoom() * 1.2, true) }, icon('plus', 15))),
    h('button', { type: 'button', class: 'icon-btn', title: 'Fill the frame again', 'aria-label': 'Fill the frame again', onclick: () => setPhotoZoom(1, true, true) }, icon('reset', 14)),
    h('button', { type: 'button', class: 'btn small primary lp-crop-done', onclick: () => setCrop('') }, icon('check', 14), 'Done'));
  track.append(live, selLayer, guideLayer, hover);
  board.append(track);
  host.append(board, cropBar);

  const dpr = () => Math.min(2, window.devicePixelRatio || 1);
  let zoomMode = 'fit';
  let zoom = 0.5;
  let pages = []; // { el, still, ov, head, key, stillKey }
  let geo = { padX: 40, padY: 20, gap: GAP, z: 0.5, pw: 0, ph: 0 };
  let editing = null; // { id, ta }
  let cropId = '';
  let showSafe = true;
  const narrow = window.matchMedia('(max-width: 1000px)');
  let cropView = null; // on a phone: the board's zoom before it came up close to the photo you move
  let dirtyOv = new Set();
  let liveDirty = true;

  // ---------------------------------------------------------------- geometry

  function fitZoom() {
    const d = store.doc;
    const bw = board.clientWidth || 800;
    const bh = board.clientHeight || 600;
    return Math.max(0.05, Math.min((bh - 2 * 22 - HEAD) / d.h, (bw - 2 * 56) / d.w));
  }

  function computeGeo() {
    const d = store.doc;
    const z = zoomMode === 'fit' ? fitZoom() : zoom;
    zoom = z;
    const pw = d.w * z;
    const ph = d.h * z;
    const gap = d.seamless ? 0 : GAP;
    const bw = board.clientWidth || 800;
    const bh = board.clientHeight || 600;
    const padX = Math.max(40, (bw - pw) / 2);
    const padY = Math.max(22, (bh - ph - HEAD) / 2);
    geo = { z, pw, ph, gap, padX, padY };
    return geo;
  }

  const pageLeft = (i) => geo.padX + i * (geo.pw + geo.gap);
  const pageTop = () => geo.padY + HEAD;

  /** The page under a point on the board, and the point in that page's pixels. */
  function pointAt(clientX, clientY) {
    const r = track.getBoundingClientRect();
    const tx = clientX - r.left;
    const ty = clientY - r.top;
    const n = store.doc.pages.length;
    let i = Math.floor((tx - geo.padX + geo.gap / 2) / (geo.pw + geo.gap));
    i = Math.max(0, Math.min(n - 1, i));
    return { i, x: (tx - pageLeft(i)) / geo.z, y: (ty - pageTop()) / geo.z, tx, ty, inside: ty >= pageTop() && ty <= pageTop() + geo.ph && tx >= geo.padX - 4 && tx <= pageLeft(n - 1) + geo.pw + 4 };
  }

  // ---------------------------------------------------------------- pages

  function buildPages() {
    const d = store.doc;
    while (pages.length > d.pages.length) pages.pop().el.remove();
    while (pages.length < d.pages.length) {
      const i = pages.length;
      const still = h('canvas', { class: 'lp-still' });
      const ov = h('canvas', { class: 'lp-ov' });
      const safe = h('div', { class: 'lp-safe', 'aria-hidden': 'true' });
      const label = h('span', { class: 'lp-page-name' });
      const actions = h('span', { class: 'lp-page-acts' },
        h('button', { type: 'button', class: 'icon-btn lp-mini', title: 'Move left', 'aria-label': 'Move page left', onclick: (e) => pageAction(e, 'left') }, icon('prev', 14)),
        h('button', { type: 'button', class: 'icon-btn lp-mini', title: 'Move right', 'aria-label': 'Move page right', onclick: (e) => pageAction(e, 'right') }, icon('next', 14)),
        h('button', { type: 'button', class: 'icon-btn lp-mini', title: 'Duplicate page', 'aria-label': 'Duplicate page', onclick: (e) => pageAction(e, 'dup') }, icon('copy', 14)),
        h('button', { type: 'button', class: 'icon-btn lp-mini', title: 'Delete page', 'aria-label': 'Delete page', onclick: (e) => pageAction(e, 'del') }, icon('trash', 14)));
      const head = h('div', { class: 'lp-page-head' }, label, actions);
      const el = h('div', { class: 'lp-page' }, head, still, ov, safe);
      el.dataset.i = String(i);
      track.insertBefore(el, live);
      pages.push({ el, still, ov, head, label, safe, stillKey: '' });
    }
    pages.forEach((p, i) => (p.el.dataset.i = String(i)));
  }

  function pageAction(e, what) {
    e.stopPropagation();
    const i = Number(e.currentTarget.closest('.lp-page').dataset.i);
    onContext?.({ type: 'page', what, i });
  }

  /** Lay the board out again (zoom, page count, format). */
  function layout() {
    const d = store.doc;
    buildPages();
    computeGeo();
    const n = d.pages.length;
    const tw = geo.padX * 2 + n * geo.pw + (n - 1) * geo.gap;
    // Up close on a phone's photo: room under the page for the zoom bar.
    const th = geo.padY * 2 + HEAD + geo.ph + (cropView ? 76 : 0);
    track.style.width = `${tw}px`;
    track.style.height = `${th}px`;
    const f = formatById(d.format);
    const safe = f.safe && f.w === d.w && f.h === d.h ? f.safe : null;
    pages.forEach((p, i) => {
      Object.assign(p.el.style, { left: `${pageLeft(i)}px`, top: `${geo.padY}px`, width: `${geo.pw}px`, height: `${geo.ph + HEAD}px` });
      for (const c of [p.still, p.ov]) {
        c.style.width = `${geo.pw}px`;
        c.style.height = `${geo.ph}px`;
      }
      const ob = [Math.max(1, Math.round(geo.pw * dpr())), Math.max(1, Math.round(geo.ph * dpr()))];
      if (p.ov.width !== ob[0] || p.ov.height !== ob[1]) {
        p.ov.width = ob[0];
        p.ov.height = ob[1];
      }
      p.label.textContent = n > 1 ? `Page ${i + 1}${d.pages[i].role === 'cover' ? ' · Cover' : ''}` : `${f.app === 'Custom' ? 'Custom' : `${f.app} ${f.name.toLowerCase()}`} · ${d.w} × ${d.h}`;
      p.head.classList.toggle('single', n === 1);
      p.el.classList.toggle('seamless', d.seamless && n > 1);
      p.el.classList.toggle('first', i === 0);
      p.el.classList.toggle('last', i === n - 1);
      p.safe.hidden = !safe || !showSafe;
      if (safe) {
        const z = geo.z;
        Object.assign(p.safe.style, { top: `${HEAD}px`, height: `${geo.ph}px` });
        p.safe.style.setProperty('--st', `${safe.top * z}px`);
        p.safe.style.setProperty('--sb', `${safe.bottom * z}px`);
      }
    });
    syncActive();
    placeLive();
    liveDirty = true;
    redraw();
    requestStills();
  }

  function syncActive() {
    pages.forEach((p, i) => p.el.classList.toggle('active', i === store.page));
  }

  function placeLive() {
    const d = store.doc;
    const n = d.seamless ? d.pages.length : 1;
    const i = d.seamless ? 0 : store.page;
    Object.assign(live.style, { left: `${pageLeft(i)}px`, top: `${pageTop()}px`, width: `${geo.pw * n}px`, height: `${geo.ph}px` });
    pages.forEach((p, j) => (p.still.style.visibility = d.seamless || j === store.page ? 'hidden' : 'visible'));
  }

  // ---------------------------------------------------------------- backgrounds

  let stillTimer = 0;
  /** Stills for pages that aren't live (drawn in the background, once per change). */
  function requestStills() {
    clearTimeout(stillTimer);
    stillTimer = setTimeout(drawStills, 60);
  }
  function drawStills() {
    const d = store.doc;
    if (d.seamless) return;
    const s = Math.min(1.5, dpr());
    const w = Math.max(8, Math.round(geo.pw * s));
    const hh = Math.max(8, Math.round(geo.ph * s));
    d.pages.forEach((pg, i) => {
      if (i === store.page) return;
      const p = pages[i];
      const key = `${bgKey(bgState(d, i))}|${w}x${hh}|${d.bgTime}`;
      if (p.stillKey === key) return;
      p.stillKey = key;
      pageStill(d, i, w, hh).then((c) => {
        if (p.stillKey !== key) return;
        p.still.width = w;
        p.still.height = hh;
        p.still.getContext('2d').drawImage(c, 0, 0);
      }).catch(() => (p.stillKey = ''));
    });
  }

  /** The live background's size in pixels for a quality (1 = full sharpness). */
  function liveSize(quality) {
    const d = store.doc;
    const n = d.seamless ? d.pages.length : 1;
    let w = geo.pw * n * dpr() * quality;
    let hh = geo.ph * dpr() * quality;
    const budget = (d.seamless ? 3.2e6 : 2.6e6) * quality;
    const k = Math.min(1, Math.sqrt(budget / Math.max(1, w * hh)), (d.w * n) / Math.max(1, w), renderer.maxSize / Math.max(w, hh));
    w *= k;
    hh *= k;
    return { width: Math.max(2, Math.round(w)), height: Math.max(2, Math.round(hh)) };
  }

  /** Draw the live background at loop time t (called by the app every frame it needs one). */
  function renderLive(t, pass, quality = 1) {
    const d = store.doc;
    const st = bgState(d, d.seamless ? 0 : store.page);
    renderFrame(renderer, st, t, liveSize(quality), pass);
    liveDirty = false;
  }

  // ---------------------------------------------------------------- overlays

  function drawOverlay(i) {
    const p = pages[i];
    if (!p) return;
    const ctx = p.ov.getContext('2d');
    ctx.setTransform(1, 0, 0, 1, 0, 0);
    ctx.clearRect(0, 0, p.ov.width, p.ov.height);
    const d = store.doc;
    drawPage(ctx, d, i, { scale: p.ov.width / d.w, editor: true, hints: true, pxRatio: dpr(), brand: getBrand(), skip: editing?.id || '', time: animTime, dur: timelineLength(d, i) });
  }

  // ---------------------------------------------------------------- animation

  // With the timeline open, elements are shown as they are at its playhead (seconds), and are
  // selected where they show.
  let animTime = null;
  /** An element as it shows at the playhead: moved, turned and sized by its animation. */
  function shown(el, pageI = store.page) {
    if (animTime == null || !el.anim) return el;
    if (el.anim.props) el = lookAt(el, animTime);
    const d = store.doc;
    const A = animAt(el, animTime, timelineLength(d, pageI), Math.min(d.w, d.h) / 1080);
    const w = el.w * A.s;
    const hh = el.h * A.s;
    return { ...el, x: el.x + el.w / 2 + A.dx - w / 2, y: el.y + el.h / 2 + A.dy - hh / 2, w, h: hh, rot: (el.rot || 0) + A.r, faded: A.o < 0.05 || A.wipe <= 0 };
  }
  /**
   * An element with keyframes that was moved, sized or turned at the playhead: it goes back to its
   * own place and the change becomes a keyframe there.
   */
  function keyframeEdits(dr) {
    if (animTime == null) return;
    const list = dr.kind === 'move' ? dr.orig.map((o) => ({ el: o.el, b: { x: o.x, y: o.y, w: o.el.w, h: o.el.h, rot: o.el.rot || 0 } }))
      : dr.kind === 'resize' || dr.kind === 'rotate' || (dr.kind === 'pinch' && dr.mode === 'size') ? [{ el: dr.el, b: { x: dr.o.x, y: dr.o.y, w: dr.o.w, h: dr.o.h, rot: dr.o.rot, size: dr.o.size } }] : [];
    for (const { el, b } of list) {
      if (!el.anim?.keys?.length) continue;
      const cur = keysAt(el.anim.keys, animTime);
      const k = el.w / Math.max(1e-6, b.w);
      const dx = el.x + el.w / 2 - (b.x + b.w / 2);
      const dy = el.y + el.h / 2 - (b.y + b.h / 2);
      const dRot = (el.rot || 0) - b.rot;
      Object.assign(el, { x: b.x, y: b.y, w: b.w, h: b.h, rot: b.rot });
      if (b.size != null && el.type === 'text') el.size = b.size;
      setKey(el.anim, animTime, { dx: cur.dx + dx, dy: cur.dy + dy, r: cur.r + dRot, s: cur.s * k, o: cur.o });
    }
  }

  let raf = 0;
  /** Redraw pages' elements (all, or the ones listed) on the next frame. */
  function redraw(which = null) {
    const d = store.doc;
    const list = which ?? d.pages.map((_, i) => i);
    for (const i of list) {
      dirtyOv.add(i);
      // In a seamless carousel an element can run onto the pages next to it.
      if (d.seamless) {
        dirtyOv.add(i - 1);
        dirtyOv.add(i + 1);
      }
    }
    if (!raf) raf = requestAnimationFrame(flush);
  }
  function flush() {
    raf = 0;
    for (const i of dirtyOv) if (i >= 0 && i < store.doc.pages.length) drawOverlay(i);
    dirtyOv.clear();
    drawSelection();
    if (editing) placeEditor();
  }

  // ---------------------------------------------------------------- selection

  const HANDLES = ['nw', 'n', 'ne', 'e', 'se', 's', 'sw', 'w'];
  function boxStyle(elIn, pageI) {
    const el = shown(elIn, pageI);
    const z = geo.z;
    return {
      left: `${pageLeft(pageI) + el.x * z}px`, top: `${pageTop() + el.y * z}px`,
      width: `${el.w * z}px`, height: `${el.h * z}px`, transform: el.rot ? `rotate(${el.rot}deg)` : '',
    };
  }

  // While the timeline plays the selection is drawn every frame. When what is selected (and how its
  // box looks) is the same as last time, the boxes are only moved, not built again.
  let selKey = '';
  const boxSet = new WeakMap();
  function moveBox(b, st) {
    const was = boxSet.get(b) || {};
    for (const k in st) if (was[k] !== st[k]) b.style[k] = st[k];
    boxSet.set(b, st);
  }
  function drawSelection() {
    const sels = store.sel.map((id) => store.find(id)).filter(Boolean);
    if (cropId && (!store.sel.includes(cropId) || !store.find(cropId))) {
      selLayer.replaceChildren();
      selKey = '';
      // Moving a photo that is no longer selected (or gone): done.
      return setCrop('');
    }
    const single = sels.length === 1 ? sels[0].el : null;
    const key = sels.map(({ el, page }) => {
      const tiny = el.w * geo.z < 36 || el.h * geo.z < 36;
      return `${el.id}:${page}:${el.type}:${el.locked ? 1 : 0}:${tiny ? 1 : 0}:${Math.round(el.w)}x${Math.round(el.h)}`;
    }).join('|') + `#${cropId}`;
    if (key === selKey && sels.length && selLayer.children.length === sels.length) {
      sels.forEach(({ el, page }, i) => moveBox(selLayer.children[i], boxStyle(el, page)));
      if (cropId) showPhotoZoom();
      onChange?.('selection-drawn');
      return;
    }
    selKey = key;
    selLayer.replaceChildren();
    if (cropId) showPhotoZoom();
    if (!sels.length) return;
    for (const { el, page } of sels) {
      const b = h('div', { class: `lp-box${el.locked ? ' locked' : ''}${cropId === el.id ? ' crop' : ''}` });
      moveBox(b, boxStyle(el, page));
      if (single && !el.locked && cropId !== el.id) {
        const hs = el.type === 'text' ? ['nw', 'ne', 'e', 'se', 'sw', 'w'] : el.type === 'icon' ? ['nw', 'ne', 'se', 'sw'] : HANDLES;
        for (const k of hs) b.append(h('span', { class: `lp-h lp-h-${k}`, 'data-h': k }));
        b.append(h('span', { class: 'lp-rot', 'data-h': 'rot', title: 'Rotate (Shift: 15° steps)' }, icon('reset', 12)));
        const zw = el.w * geo.z;
        const zh = el.h * geo.z;
        b.classList.toggle('tiny', zw < 36 || zh < 36);
        b.append(h('span', { class: 'lp-size' }, `${Math.round(el.w)} × ${Math.round(el.h)}`));
      }
      if (el.locked) b.append(h('span', { class: 'lp-lock', title: 'Locked' }, icon('lock', 12)));
      selLayer.append(b);
    }
    onChange?.('selection-drawn');
  }

  function showHover(found) {
    if (!found || store.sel.includes(found.el.id) || drag) {
      hover.hidden = true;
      return;
    }
    hover.hidden = false;
    Object.assign(hover.style, boxStyle(found.el, found.page));
  }

  // ---------------------------------------------------------------- hit testing

  /** The element under a page point: this page's first, then (seamless) its neighbours'. */
  function hitAt(i, x, y) {
    const d = store.doc;
    const tol = 4 / geo.z;
    // At the playhead, where things show (and not what has not come in yet).
    const test = (j, px) => {
      const els = d.pages[j].elements;
      if (animTime == null) return hitTest(els, px, y, tol);
      const hit = hitTest(els.map((el) => shown(el, j)).filter((el) => !el.faded), px, y, tol);
      return hit ? els.find((el) => el.id === hit.id) : null;
    };
    const el = test(i, x);
    if (el) return { el, page: i };
    if (d.seamless) {
      for (const j of [i - 1, i + 1]) {
        if (j < 0 || j >= d.pages.length) continue;
        const e2 = test(j, x + (i - j) * d.w);
        if (e2) return { el: e2, page: j };
      }
    }
    return null;
  }

  // ---------------------------------------------------------------- snapping

  function snapTargets(pageI, excludeIds) {
    const d = store.doc;
    const m = Math.round(Math.min(d.w, d.h) * 0.08);
    const xs = [0, d.w / 2, d.w, m, d.w - m];
    const ys = [0, d.h / 2, d.h, m, d.h - m];
    const f = formatById(d.format);
    if (f.safe && showSafe) {
      ys.push(f.safe.top, d.h - f.safe.bottom);
    }
    for (const el of d.pages[pageI].elements) {
      if (excludeIds.includes(el.id) || el.hidden) continue;
      const b = bounds([el]);
      xs.push(b.x, b.x + b.w / 2, b.x + b.w);
      ys.push(b.y, b.y + b.h / 2, b.y + b.h);
    }
    return { xs, ys };
  }

  function snap(value, edges, targets, tol) {
    let best = null;
    for (const e of edges) {
      for (const t of targets) {
        const dd = t - (value + e);
        if (Math.abs(dd) <= tol && (!best || Math.abs(dd) < Math.abs(best.d))) best = { d: dd, at: t };
      }
    }
    return best;
  }

  function showGuides(pageI, gx, gy) {
    guideLayer.replaceChildren();
    const z = geo.z;
    if (gx != null) guideLayer.append(h('span', { class: 'lp-guide v', style: { left: `${pageLeft(pageI) + gx * z}px`, top: `${pageTop()}px`, height: `${geo.ph}px` } }));
    if (gy != null) guideLayer.append(h('span', { class: 'lp-guide h', style: { left: `${pageLeft(pageI)}px`, top: `${pageTop() + gy * z}px`, width: `${geo.pw}px` } }));
  }

  // ---------------------------------------------------------------- pointer

  let drag = null;
  /** Whether page i is a collage (a photo dropped on another photo there swaps the two). */
  let canSwap = () => false;

  /** The other photo a dragged photo's middle is over, on a collage page. */
  function swapTarget(d) {
    if (d.orig.length !== 1 || !canSwap(d.pageI)) return null;
    const el = d.orig[0].el;
    if (el.type !== 'photo') return null;
    const cx = el.x + el.w / 2;
    const cy = el.y + el.h / 2;
    const els = store.doc.pages[d.pageI].elements;
    for (let i = els.length - 1; i >= 0; i--) {
      const o = els[i];
      if (o === el || o.type !== 'photo' || o.locked || o.hidden) continue;
      const [lx, ly] = toLocal(o, cx, cy);
      if (lx >= 0 && ly >= 0 && lx <= o.w && ly <= o.h) return o;
    }
    return null;
  }

  function onDown(e) {
    if (e.button !== 0 && e.pointerType === 'mouse') return;
    if (editing && e.target === ta) return;
    if (editing) stopEditing();
    const handle = e.target.closest?.('[data-h]');
    const pt = pointAt(e.clientX, e.clientY);
    board.focus({ preventScroll: true });
    if (cropId) {
      const found = store.find(cropId);
      if (found && !handle) {
        const [lx, ly] = toLocal(found.el, pt.x + (pt.i - found.page) * store.doc.w, pt.y);
        if (lx >= 0 && ly >= 0 && lx <= found.el.w && ly <= found.el.h) {
          startCropDrag(e, found);
          return;
        }
      }
      setCrop('');
    }
    if (handle && store.sel.length === 1) {
      const found = store.find(store.sel[0]);
      if (found) {
        startTransform(e, found, handle.dataset.h);
        return;
      }
    }
    if (!pt.inside) {
      if (store.sel.length) store.select([]);
      return;
    }
    const found = hitAt(pt.i, pt.x, pt.y);
    // A finger on what is selected keeps it, to move or pinch, even where something else is on
    // top of it; a tap there (without moving) then picks what is on top.
    if (e.pointerType === 'touch' && found && !store.sel.includes(found.el.id) && e.target.closest?.('.lp-box')) {
      const els = store.selected().filter((el) => !el.locked);
      if (els.length) {
        startMove(e, els, pt);
        drag.tapPick = found.el.id;
        return;
      }
    }
    if (!found) {
      if (pt.i !== store.page) store.setPage(pt.i);
      store.select([]);
      return;
    }
    // "Upload photo" on a frame with a sample picture: a click there (not a drag) chooses a photo.
    let onPill = '';
    if (found.el.type === 'photo' && !found.el.locked && !e.shiftKey) {
      const k = (pages[pt.i]?.ov.width || 1) / store.doc.w;
      const at = shown(found.el, found.page);
      const pill = uploadPill(at, k, dpr());
      if (pill) {
        const [lx, ly] = toLocal(at, pt.x + (pt.i - found.page) * store.doc.w, pt.y);
        if (lx >= pill.x && ly >= pill.y && lx <= pill.x + pill.w && ly <= pill.y + pill.h) onPill = found.el.id;
      }
    }
    if (e.shiftKey) {
      store.select([found.el.id], { add: true });
      return;
    }
    if (!store.sel.includes(found.el.id)) store.select([found.el.id]);
    const els = store.selected().filter((el) => !el.locked);
    if (!els.length) return;
    startMove(e, els, pt);
    if (drag && onPill) drag.pill = onPill;
  }

  function capture(e) {
    try {
      board.setPointerCapture(e.pointerId);
    } catch {
      /* not capturable */
    }
  }

  // ---------------------------------------------------------------- two fingers

  // A pinch zooms the photo in its frame in "Move in frame" (and on a collage's photos, whose
  // frames stay as the collage has them); anything else selected gets bigger or smaller around
  // its middle.
  const fingers = new Map(); // pointerId -> [x, y]
  const spread = () => {
    const [a, b] = [...fingers.values()];
    return Math.hypot(a[0] - b[0], a[1] - b[1]);
  };
  function pinchTarget() {
    const id = cropId || (store.sel.length === 1 ? store.sel[0] : '');
    const found = id && store.find(id);
    if (!found || found.el.locked) return null;
    const el = found.el;
    const inFrame = !!cropId || (el.type === 'photo' && !!el.src && el.role !== 'avatar' && el.role !== 'logo' && canSwap(found.page));
    return { ...found, mode: inFrame ? 'zoom' : 'size' };
  }
  board.addEventListener('pointerdown', (e) => {
    if (e.pointerType !== 'touch') return;
    if (e.isPrimary) fingers.clear(); // a new touch: none left over from one that ended elsewhere
    fingers.set(e.pointerId, [e.clientX, e.clientY]);
    if (fingers.size < 2) return;
    // A second finger is never a tap of its own.
    e.stopImmediatePropagation();
    if (fingers.size > 2 || drag?.kind === 'pinch') return;
    const t = pinchTarget();
    if (!t) return;
    // The first finger may have begun to move it: back where it was, this is a pinch.
    if (drag?.kind === 'move') {
      for (const o of drag.orig) {
        o.el.x = o.x;
        o.el.y = o.y;
      }
    }
    guideLayer.replaceChildren();
    hover.hidden = true;
    hover.classList.remove('swap');
    const el = t.el;
    drag = {
      kind: 'pinch', mode: t.mode, el, pageI: t.page, d0: Math.max(12, spread()), zoom0: el.zoom || 1,
      o: { x: el.x, y: el.y, w: el.w, h: el.h, rot: el.rot || 0, size: el.size, cx: el.x + el.w / 2, cy: el.y + el.h / 2 },
    };
    capture(e);
    e.preventDefault();
  }, true);
  board.addEventListener('pointermove', (e) => {
    if (!fingers.has(e.pointerId)) return;
    fingers.set(e.pointerId, [e.clientX, e.clientY]);
    if (fingers.size < 2 && drag?.kind !== 'pinch') return;
    // Two fingers: not a drag of one of them.
    e.stopImmediatePropagation();
    if (drag?.kind !== 'pinch' || fingers.size < 2) return;
    e.preventDefault();
    const k = spread() / drag.d0;
    const { el, o } = drag;
    if (drag.mode === 'zoom') el.zoom = Math.round(Math.min(5, Math.max(1, drag.zoom0 * k)) * 1000) / 1000;
    else {
      const w = Math.max(8, o.w * k);
      if (el.type === 'text') {
        el.size = Math.max(4, Math.round(o.size * (w / o.w) * 10) / 10);
        el.w = Math.round(w * 10) / 10;
        fitText(el, { brand: getBrand() });
      } else {
        el.w = Math.round(w * 10) / 10;
        el.h = Math.round(Math.max(8, o.h * (w / o.w)) * 10) / 10;
      }
      el.x = Math.round((o.cx - el.w / 2) * 10) / 10;
      el.y = Math.round((o.cy - el.h / 2) * 10) / 10;
    }
    store.update(() => {}, { commit: false, info: { live: true } });
    redraw([drag.pageI]);
  }, true);
  function fingerUp(e) {
    if (!fingers.delete(e.pointerId) || drag?.kind !== 'pinch') return;
    e.stopImmediatePropagation();
    if (fingers.size >= 2) return;
    // One finger off: the pinch is done (the other one does nothing more until it lifts).
    const d = drag;
    drag = null;
    keyframeEdits(d);
    store.update(() => {}, { commit: true });
    store.commit();
    redraw();
  }
  board.addEventListener('pointerup', fingerUp, true);
  board.addEventListener('pointercancel', fingerUp, true);

  function startMove(e, els, pt) {
    const pageI = store.page;
    drag = {
      kind: 'move', pageI, startX: e.clientX, startY: e.clientY, moved: false,
      orig: els.map((el) => ({ el, x: el.x, y: el.y })),
      box: bounds(els),
      targets: snapTargets(pageI, els.map((el) => el.id)),
    };
    void pt;
    capture(e);
  }

  function startTransform(e, found, kind) {
    const el = found.el;
    drag = {
      kind: kind === 'rot' ? 'rotate' : 'resize', handle: kind, pageI: found.page, el,
      o: { x: el.x, y: el.y, w: el.w, h: el.h, rot: el.rot || 0, size: el.size, cx: el.x + el.w / 2, cy: el.y + el.h / 2, radius: el.radius },
      startX: e.clientX, startY: e.clientY,
    };
    capture(e);
    e.preventDefault();
  }

  function onMove(e) {
    if (!drag) {
      if (e.pointerType !== 'mouse') return;
      const pt = pointAt(e.clientX, e.clientY);
      showHover(pt.inside && !cropId ? hitAt(pt.i, pt.x, pt.y) : null);
      return;
    }
    const z = geo.z;
    if (drag.kind === 'move') {
      const dx = (e.clientX - drag.startX) / z;
      const dy = (e.clientY - drag.startY) / z;
      if (!drag.moved && Math.hypot(dx * z, dy * z) < 3) return;
      drag.moved = true;
      hover.hidden = true;
      let ddx = dx;
      let ddy = dy;
      let gx = null;
      let gy = null;
      if (!e.altKey) {
        const tol = SNAP / z;
        const b = drag.box;
        const sx = snap(b.x + dx, [0, b.w / 2, b.w], drag.targets.xs, tol);
        const sy = snap(b.y + dy, [0, b.h / 2, b.h], drag.targets.ys, tol);
        if (sx) {
          ddx += sx.d;
          gx = sx.at;
        }
        if (sy) {
          ddy += sy.d;
          gy = sy.at;
        }
      }
      for (const o of drag.orig) {
        o.el.x = Math.round((o.x + ddx) * 10) / 10;
        o.el.y = Math.round((o.y + ddy) * 10) / 10;
      }
      showGuides(drag.pageI, gx, gy);
      // On a collage, show which photo it would swap with.
      const target = swapTarget(drag);
      if (target) {
        hover.hidden = false;
        hover.classList.add('swap');
        Object.assign(hover.style, boxStyle(target, drag.pageI));
      } else if (hover.classList.contains('swap')) {
        hover.classList.remove('swap');
        hover.hidden = true;
      }
      store.update(() => {}, { commit: false, info: { live: true } });
      redraw([drag.pageI]);
    } else if (drag.kind === 'resize') {
      resizeTo(e);
    } else if (drag.kind === 'rotate') {
      const r = track.getBoundingClientRect();
      const cx = r.left + pageLeft(drag.pageI) + drag.o.cx * z;
      const cy = r.top + pageTop() + drag.o.cy * z;
      let a = Math.atan2(e.clientY - cy, e.clientX - cx) / DEG + 90;
      if (e.shiftKey) a = Math.round(a / 15) * 15;
      else {
        const near = Math.round(a / 45) * 45;
        if (Math.abs(a - near) < 3) a = near;
      }
      a = ((a % 360) + 540) % 360 - 180;
      drag.el.rot = Math.round(a * 10) / 10;
      store.update(() => {}, { commit: false, info: { live: true } });
      redraw([drag.pageI]);
    } else if (drag.kind === 'crop') {
      const el = drag.el;
      const clip = isVideo(el.src) ? clipOf(el.src) : null;
      const img = clip ? null : photoImage(el.src);
      if (!img && !clip) return;
      const iw = clip ? clip.w : img.naturalWidth;
      const ih = clip ? clip.h : img.naturalHeight;
      const sc = Math.max(el.w / iw, el.h / ih) * (el.zoom || 1);
      const ow = el.w - iw * sc;
      const oh = el.h - ih * sc;
      // Move in the frame's own directions (it may be turned).
      const c = Math.cos(-(el.rot || 0) * DEG);
      const s = Math.sin(-(el.rot || 0) * DEG);
      const mx = (e.clientX - drag.startX) / z;
      const my = (e.clientY - drag.startY) / z;
      const lx = mx * c - my * s;
      const ly = mx * s + my * c;
      el.fx = ow < -0.5 ? Math.min(1, Math.max(0, drag.fx + lx / ow)) : 0.5;
      el.fy = oh < -0.5 ? Math.min(1, Math.max(0, drag.fy + ly / oh)) : 0.5;
      store.update(() => {}, { commit: false, info: { live: true } });
      redraw([drag.pageI]);
    }
  }

  function resizeTo(e) {
    const { o, el, handle } = drag;
    const z = geo.z;
    const r = track.getBoundingClientRect();
    const px = (e.clientX - r.left - pageLeft(drag.pageI)) / z;
    const py = (e.clientY - r.top - pageTop()) / z;
    const c = Math.cos(-o.rot * DEG);
    const s = Math.sin(-o.rot * DEG);
    const lx = (px - o.cx) * c - (py - o.cy) * s;
    const ly = (px - o.cx) * s + (py - o.cy) * c;
    let x0 = -o.w / 2;
    let x1 = o.w / 2;
    let y0 = -o.h / 2;
    let y1 = o.h / 2;
    const ex = handle.includes('e') ? 1 : handle.includes('w') ? -1 : 0;
    const ey = handle.includes('s') ? 1 : handle.includes('n') ? -1 : 0;
    const centered = e.altKey;
    const MIN = 8;
    if (ex === 1) x1 = Math.max(x0 + MIN, lx);
    if (ex === -1) x0 = Math.min(x1 - MIN, lx);
    if (ey === 1) y1 = Math.max(y0 + MIN, ly);
    if (ey === -1) y0 = Math.min(y1 - MIN, ly);
    if (centered) {
      if (ex) {
        const hw = ex === 1 ? x1 : -x0;
        x0 = -hw;
        x1 = hw;
      }
      if (ey) {
        const hh = ey === 1 ? y1 : -y0;
        y0 = -hh;
        y1 = hh;
      }
    }
    const corner = ex && ey;
    const lock = corner && (el.type !== 'shape' || e.shiftKey);
    let w = x1 - x0;
    let hh = y1 - y0;
    if (lock) {
      const k = Math.max(w / o.w, hh / o.h);
      w = o.w * k;
      hh = o.h * k;
      if (!centered) {
        if (ex === 1) x1 = x0 + w;
        else x0 = x1 - w;
        if (ey === 1) y1 = y0 + hh;
        else y0 = y1 - hh;
      } else {
        x0 = -w / 2;
        x1 = w / 2;
        y0 = -hh / 2;
        y1 = hh / 2;
      }
    }
    if (el.type === 'text') {
      // Text: the width wraps it, corners scale its letters; its height follows the text, and
      // its top (in its own frame) stays put.
      if (corner) el.size = Math.max(4, Math.round(o.size * (w / o.w) * 10) / 10);
      el.w = Math.round(w * 10) / 10;
      fitText(el, { brand: getBrand() });
      hh = el.h;
      y0 = -o.h / 2;
      y1 = y0 + hh;
    }
    const lcx = (x0 + x1) / 2;
    const lcy = (y0 + y1) / 2;
    const cr = Math.cos(o.rot * DEG);
    const sr = Math.sin(o.rot * DEG);
    const ncx = o.cx + lcx * cr - lcy * sr;
    const ncy = o.cy + lcx * sr + lcy * cr;
    if (el.type !== 'text') {
      el.w = Math.round(w * 10) / 10;
      el.h = Math.round(hh * 10) / 10;
    }
    el.x = Math.round((ncx - el.w / 2) * 10) / 10;
    el.y = Math.round((ncy - el.h / 2) * 10) / 10;
    store.update(() => {}, { commit: false, info: { live: true } });
    redraw([drag.pageI]);
  }

  function onUp() {
    if (!drag) return;
    const d = drag;
    drag = null;
    guideLayer.replaceChildren();
    hover.classList.remove('swap');
    const target = d.kind === 'move' && d.moved ? swapTarget(d) : null;
    if (target) {
      // Dropped on another photo of the collage: the two swap pictures, each frame stays.
      const o = d.orig[0];
      o.el.x = o.x;
      o.el.y = o.y;
      for (const k of PHOTO_MEDIA) [o.el[k], target[k]] = [target[k], o.el[k]];
      hover.hidden = true;
      store.update(() => {}, { commit: true });
      store.commit();
      redraw();
      return;
    }
    if (d.kind === 'move' && !d.moved) {
      if (d.tapPick) store.select([d.tapPick]);
      else if (d.pill) onContext?.({ type: 'replace-photo', id: d.pill });
      return;
    }
    keyframeEdits(d);
    if (d.kind === 'move') handOver(d.orig.map((o) => o.el).filter((el) => !(animTime != null && el.anim?.keys?.length)), d.pageI);
    store.update(() => {}, { commit: true });
    store.commit();
    redraw();
  }

  /**
   * Elements dragged onto another page move to it (their middle decides), so you can move things
   * between pages, and in a seamless carousel an element belongs to the page most of it is on.
   */
  function handOver(els, from) {
    const d = store.doc;
    const W = d.w;
    const moves = [];
    for (const el of els) {
      const cx = el.x + el.w / 2;
      const shift = Math.floor(cx / W);
      const to = Math.max(0, Math.min(d.pages.length - 1, from + shift));
      if (to !== from && (d.seamless || Math.abs(cx - W / 2) > W / 2 + 10)) moves.push({ el, to });
    }
    if (!moves.length) return;
    store.update((doc) => {
      for (const { el, to } of moves) {
        doc.pages[from].elements = doc.pages[from].elements.filter((x) => x !== el);
        el.x -= (to - from) * W;
        // Without a seamless background it lands inside the new page.
        if (!doc.seamless) el.x = Math.max(-el.w / 2, Math.min(W - el.w / 2, el.x));
        doc.pages[to].elements.push(el);
      }
    });
    store.page = moves[moves.length - 1].to;
    store.emit('page');
    store.select(moves.map((m) => m.el.id));
  }

  function startCropDrag(e, found) {
    drag = { kind: 'crop', el: found.el, pageI: found.page, startX: e.clientX, startY: e.clientY, fx: found.el.fx ?? 0.5, fy: found.el.fy ?? 0.5 };
    capture(e);
  }

  // ---------------------------------------------------------------- crop mode

  function setCrop(id) {
    if (id === cropId) return;
    cropId = id;
    cropBar.hidden = !id;
    board.classList.toggle('cropping', !!id);
    if (id && narrow.matches) {
      // On a phone the photo comes up close, and goes back when you are done.
      if (!cropView) cropView = { mode: zoomMode, zoom };
      frameCrop();
    } else if (!id && cropView) {
      zoomMode = cropView.mode;
      zoom = cropView.zoom;
      cropView = null;
      layout();
      reveal(store.page, false);
      onChange?.('zoom');
    }
    drawSelection();
    onChange?.('crop');
  }

  /** Zoom the board so the photo being moved fills most of the view, and bring it to the middle. */
  function frameCrop() {
    const found = cropId && store.find(cropId);
    if (!found) return;
    const d = store.doc;
    const b = bounds([found.el]);
    const bw = board.clientWidth || 360;
    const bh = (board.clientHeight || 600) - 70; // the zoom bar sits at the bottom
    const fit = fitZoom();
    // Not so close that the pages get too big to draw smoothly.
    const most = Math.min(4, fit * 3, 2600 / (Math.max(d.w, d.h) * dpr()));
    zoomMode = 'manual';
    zoom = Math.max(fit, Math.min(most, (bw - 40) / Math.max(1, b.w), (bh - 40) / Math.max(1, b.h)));
    layout();
    autoScrolling = true;
    board.scrollLeft = pageLeft(found.page) + (b.x + b.w / 2) * geo.z - bw / 2;
    board.scrollTop = pageTop() + (b.y + b.h / 2) * geo.z - bh / 2;
    setTimeout(() => (autoScrolling = false), 60);
    onChange?.('zoom');
  }

  const photoZoom = () => (cropId && store.find(cropId)?.el.zoom) || 1;
  function showPhotoZoom() {
    const z = photoZoom();
    cropZoom.value = String(z);
    cropZoom.style.setProperty('--p', `${((z - 1) / 4) * 100}%`);
  }
  /** The zoom of the photo in "Move in frame" (1 fills the frame). `done` makes it an undo step. */
  function setPhotoZoom(z, done, recenter = false) {
    const found = cropId && store.find(cropId);
    if (!found) return;
    found.el.zoom = Math.round(Math.min(5, Math.max(1, z)) * 1000) / 1000;
    if (recenter) found.el.fx = found.el.fy = 0.5;
    store.update(() => {}, done ? { commit: true } : { commit: false, info: { live: true } });
    redraw([found.page]);
    showPhotoZoom();
  }
  cropZoom.addEventListener('input', () => setPhotoZoom(+cropZoom.value, false));
  cropZoom.addEventListener('change', () => setPhotoZoom(+cropZoom.value, true));

  board.addEventListener('wheel', (e) => {
    if (cropId) {
      if (!store.find(cropId)) return;
      e.preventDefault();
      setPhotoZoom(photoZoom() * Math.exp(-e.deltaY * 0.0015), true);
      return;
    }
    if (e.ctrlKey || e.metaKey) {
      e.preventDefault();
      setZoom(zoom * Math.exp(-e.deltaY * 0.004), e);
    }
  }, { passive: false });

  // ---------------------------------------------------------------- typing into text

  const ta = h('textarea', { class: 'lp-edit', spellcheck: 'true', 'aria-label': 'Text' });
  function startEditing(id) {
    const found = store.find(id);
    if (!found || found.el.type !== 'text' || found.el.locked) return;
    setCrop('');
    editing = { id, page: found.page, before: found.el.text };
    ta.value = found.el.text;
    track.append(ta);
    placeEditor();
    redraw([found.page]);
    ta.focus();
    ta.select();
    onChange?.('editing');
  }
  function placeEditor() {
    if (!editing) return;
    const found = store.find(editing.id);
    if (!found) return stopEditing();
    const el = found.el;
    const z = geo.z;
    const pad = textPad(el);
    const L = layoutText(el, { brand: getBrand(), page: found.page + 1, pages: store.doc.pages.length });
    Object.assign(ta.style, {
      ...boxStyle(el, found.page),
      font: fontCss(el, el.size * z),
      lineHeight: `${L.lineH * z}px`,
      letterSpacing: `${(el.spacing || 0) * el.size * z}px`,
      padding: `${pad.y * z}px ${pad.x * z}px`,
      textAlign: el.align,
      textTransform: el.upper ? 'uppercase' : 'none',
      color: el.color,
      caretColor: el.color,
      height: `${Math.max(el.h * z, L.lineH * z + pad.y * 2 * z)}px`,
    });
  }
  ta.addEventListener('input', () => {
    if (!editing) return;
    const found = store.find(editing.id);
    if (!found) return;
    store.update(() => {
      found.el.text = ta.value;
      fitText(found.el, { brand: getBrand() });
    }, { commit: false, info: { live: true } });
    placeEditor();
    drawSelection();
  });
  ta.addEventListener('keydown', (e) => {
    e.stopPropagation();
    if (e.key === 'Escape' || (e.key === 'Enter' && (e.metaKey || e.ctrlKey))) {
      e.preventDefault();
      stopEditing();
      board.focus();
    }
  });
  ta.addEventListener('blur', () => setTimeout(() => editing && document.activeElement !== ta && stopEditing(), 0));
  function stopEditing() {
    if (!editing) return;
    const { page } = editing;
    editing = null;
    ta.remove();
    store.emit('elements');
    store.commit();
    redraw([page]);
    onChange?.('editing');
  }

  board.addEventListener('dblclick', (e) => {
    const pt = pointAt(e.clientX, e.clientY);
    if (!pt.inside) return;
    const found = hitAt(pt.i, pt.x, pt.y);
    if (!found || found.el.locked) return;
    if (found.el.type === 'text') startEditing(found.el.id);
    else if (found.el.type === 'photo') {
      store.select([found.el.id]);
      if (found.el.src) setCrop(found.el.id);
      else onContext?.({ type: 'replace-photo', id: found.el.id });
    }
  });

  board.addEventListener('pointerdown', onDown);
  board.addEventListener('pointermove', onMove);
  board.addEventListener('pointerup', onUp);
  board.addEventListener('pointercancel', onUp);
  board.addEventListener('pointerleave', () => (hover.hidden = true));
  board.addEventListener('contextmenu', (e) => {
    const pt = pointAt(e.clientX, e.clientY);
    const found = pt.inside ? hitAt(pt.i, pt.x, pt.y) : null;
    if (!found) return;
    e.preventDefault();
    if (!store.sel.includes(found.el.id)) store.select([found.el.id]);
    onContext?.({ type: 'menu', x: e.clientX, y: e.clientY });
  });

  // Pages that come to the middle while scrolling become the page you work on.
  let scrollTimer = 0;
  board.addEventListener('scroll', () => {
    clearTimeout(scrollTimer);
    scrollTimer = setTimeout(() => {
      if (drag || editing || autoScrolling || cropId) return;
      const mid = board.scrollLeft + board.clientWidth / 2;
      const i = Math.round((mid - geo.padX - geo.pw / 2) / (geo.pw + geo.gap));
      const n = Math.max(0, Math.min(store.doc.pages.length - 1, i));
      if (n !== store.page && Math.abs(mid - (pageLeft(n) + geo.pw / 2)) < geo.pw * 0.45) {
        store.select([]);
        store.setPage(n);
      }
    }, 140);
  }, { passive: true });

  let autoScrolling = false;
  function reveal(i, smooth = true) {
    const target = pageLeft(i) + geo.pw / 2 - board.clientWidth / 2;
    if (Math.abs(board.scrollLeft - target) < 2) return;
    autoScrolling = true;
    board.scrollTo({ left: target, behavior: smooth ? 'smooth' : 'auto' });
    setTimeout(() => (autoScrolling = false), smooth ? 500 : 50);
  }

  function setZoom(z, e) {
    const old = { ...geo };
    const r = board.getBoundingClientRect();
    const ax = e ? e.clientX - r.left : board.clientWidth / 2;
    const ay = e ? e.clientY - r.top : board.clientHeight / 2;
    const tx = board.scrollLeft + ax;
    const ty = board.scrollTop + ay;
    zoomMode = 'manual';
    zoom = Math.max(0.05, Math.min(4, z));
    layout();
    // Keep the point under the pointer (or the middle of the view) where it was.
    const k = geo.z / old.z;
    board.scrollLeft = geo.padX + (tx - old.padX) * k - ax;
    board.scrollTop = geo.padY + HEAD + (ty - old.padY - HEAD) * k - ay;
    onChange?.('zoom');
  }

  new ResizeObserver(() => {
    if (cropView) frameCrop();
    else {
      layout();
      reveal(store.page, false);
    }
  }).observe(board);

  return {
    el: board,
    live,
    /** fn(pageI): whether dropping a photo on another photo swaps them there (collages). */
    setCanSwap(fn) {
      canSwap = fn;
    },
    layout,
    redraw,
    reveal,
    renderLive,
    requestStills,
    /** Show elements as they are at t seconds of the timeline (null: where they rest). */
    setAnimTime(t) {
      const was = animTime;
      animTime = t == null ? null : Math.max(0, t);
      if (was === animTime) return;
      const d = store.doc;
      redraw(d.seamless ? null : [store.page]);
      if (was == null || animTime == null) redraw();
    },
    get animTime() {
      return animTime;
    },
    drawSelection,
    startEditing,
    stopEditing,
    setCrop,
    get cropId() {
      return cropId;
    },
    get editing() {
      return !!editing;
    },
    get dragging() {
      return !!drag;
    },
    get zoom() {
      return geo.z;
    },
    get fitted() {
      return zoomMode === 'fit';
    },
    zoomIn: () => setZoom(geo.z * 1.25),
    zoomOut: () => setZoom(geo.z / 1.25),
    zoomFit: () => {
      zoomMode = 'fit';
      layout();
      reveal(store.page, false);
      onChange?.('zoom');
    },
    get showSafe() {
      return showSafe;
    },
    set showSafe(v) {
      showSafe = v;
      layout();
    },
    syncActive() {
      syncActive();
      placeLive();
      requestStills();
      liveDirty = true;
    },
    get liveDirty() {
      return liveDirty;
    },
    set liveDirty(v) {
      liveDirty = v;
    },
    pointAt,
    hitAt,
    /** Where a page is on the screen (for dropping files). */
    pageRect(i) {
      const r = track.getBoundingClientRect();
      return { left: r.left + pageLeft(i), top: r.top + pageTop(), width: geo.pw, height: geo.ph, z: geo.z };
    },
  };
}
