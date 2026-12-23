// Keyframe editor: a dope sheet under the timeline. One row per animated setting, gathered in
// groups (all the colors in one "Colors" row, the settings of one object in another) that open to
// show each setting; draggable keys (or a wave preview), a playhead, a box to select many keys and
// move them together, a location bar (design › group › setting), a bar to make it taller or
// shorter, and an inspector for the selected key, keys or wave.

import { h, icon, setHidden, setText } from './dom.js';
import { colorInput, sliderLimits } from './controls.js';
import { EASES, WAVES, trackValue, kindOf, waveShape, pathSeed } from '../keyframes.js';
import { getPath } from '../state.js';
import { SCENE_PRESETS } from '../presets.js';
import { pathGroup, pathName } from './keys.js';

const fmtS = (s) => (s >= 10 ? s.toFixed(1) : s.toFixed(2));
const OPEN_KEY = 'hueloop:keys-groups';
const H_KEY = 'hueloop:keys-height';
const read = (k) => {
  try {
    return localStorage.getItem(k);
  } catch {
    return null;
  }
};
const write = (k, v) => {
  try {
    localStorage.setItem(k, v);
  } catch {
    /* storage unavailable */
  }
};

/** A track that animates a color (its keys, or its wave, are colors). */
const isColorTrack = (tr) => kindOf(tr.mode === 'wave' ? tr.wave?.from : tr.keys?.[0]?.v) === 'color';

export function createKeyEditor({ store, ui, keys, host, before, toggleBtn }) {
  const countEl = h('span', { class: 'keys-count', hidden: true });
  toggleBtn.append(countEl);

  // ---- header: title, where you are, what to animate, keys before/after, clear, close
  const crumbs = h('nav', { class: 'keys-crumbs', 'aria-label': 'Where you are' });
  const addSel = h('select', { 'aria-label': 'Setting to animate' });
  const addKeysBtn = h('button', { type: 'button', class: 'btn small', disabled: true, title: 'Animate with keyframes' }, icon('key', 13), h('span', { class: 'label' }, 'Keys'));
  const addWaveBtn = h('button', { type: 'button', class: 'btn small', disabled: true, title: 'Animate with a looping wave' }, icon('wave', 13), h('span', { class: 'label' }, 'Wave'));
  const prevBtn = h('button', { type: 'button', class: 'icon-btn', title: 'Previous keyframe', onclick: () => keys.jump(-1) }, icon('prev', 15));
  const nextBtn = h('button', { type: 'button', class: 'icon-btn', title: 'Next keyframe', onclick: () => keys.jump(1) }, icon('next', 15));
  const clearBtn = h('button', { type: 'button', class: 'btn small ghost', title: 'Remove every animation (settings keep their current values)', onclick: () => keys.clearAll() }, 'Clear all');
  const closeBtn = h('button', { type: 'button', class: 'icon-btn', title: 'Close (K)', 'aria-label': 'Close keyframe editor', onclick: () => setOpen(false) }, icon('close', 15));
  const head = h('div', { class: 'keys-head' },
    h('span', { class: 'keys-title' }, icon('keys', 15), 'Keyframes'),
    crumbs,
    h('div', { class: 'keys-add' }, h('div', { class: 'select-wrap' }, addSel, icon('chevron', 14)), addKeysBtn, addWaveBtn),
    h('span', { class: 'grow' }),
    prevBtn, nextBtn, clearBtn, closeBtn);

  // ---- ruler, rows, playhead, selection box
  const ruler = h('div', { class: 'keys-ruler' });
  const rulerRow = h('div', { class: 'keys-row keys-ruler-row' }, h('div', { class: 'keys-label muted' }, 'Time'), ruler);
  const rows = h('div', { class: 'keys-rows' });
  const empty = h('p', { class: 'keys-empty' },
    'Nothing is animated yet. Click the ◆ next to any setting (or pick one above) to add a keyframe at the playhead, move the playhead, change the value, and it animates. The ◆ next to “All colors” keyframes every color at once. Right-click a ◆ for a looping wave.');
  const playhead = h('div', { class: 'keys-playhead' });
  const lanesOverlay = h('div', { class: 'keys-overlay' }, playhead);
  const box = h('div', { class: 'keys-box', hidden: true });
  // The playhead slides with a transform in pixels of the lanes' width (kept up to date): moving it
  // with `left` laid the page out on every frame.
  let laneW = 0;
  let headT = 0;
  let headX = '';
  const placeHead = () => {
    const x = `translateX(${(headT * laneW).toFixed(1)}px)`;
    if (x !== headX) playhead.style.transform = headX = x;
  };
  new ResizeObserver(() => {
    laneW = lanesOverlay.clientWidth;
    placeHead();
  }).observe(lanesOverlay);
  const grid = h('div', { class: 'keys-grid' }, rulerRow, rows, lanesOverlay, box);
  const body = h('div', { class: 'keys-body' }, grid, empty);
  const inspector = h('div', { class: 'keys-inspector' });
  const grip = h('div', { class: 'keys-grip', role: 'separator', 'aria-orientation': 'horizontal', 'aria-label': 'Drag to make the keyframes taller or shorter', title: 'Drag to make it taller or shorter · double-click for the usual size' }, h('span'));
  const panel = h('div', { class: 'keys-panel', hidden: true, tabindex: '-1', 'aria-label': 'Keyframe editor' }, head, body, inspector, grip);
  host.insertBefore(panel, before);

  let open = false;
  /** The setting (and key) the inspector shows. */
  let sel = { path: null, key: -1 };
  /** Every key selected (a box, Shift-clicks, a group's diamond): they move and are deleted together. */
  let picked = new Set();
  let dragging = false;
  let opened = new Set();
  try {
    opened = new Set(JSON.parse(read(OPEN_KEY) || '[]'));
  } catch {
    opened = new Set();
  }
  const saveOpened = () => write(OPEN_KEY, JSON.stringify([...opened]));

  function setOpen(v) {
    open = !!v;
    panel.hidden = !open;
    host.classList.toggle('keys-open', open);
    // (The stage and the app around it make room on a phone.)
    document.body.classList.toggle('keys-open', open);
    toggleBtn.classList.toggle('active', open);
    toggleBtn.setAttribute('aria-pressed', String(open));
    if (open) render();
    ui.emit('layout');
  }

  ui.openKeyEditor = (path) => {
    if (path) {
      sel = { path, key: -1 };
      const g = groupOf(keys.find(path));
      if (g) opened.add(g);
    }
    setOpen(true);
    render();
    rows.querySelector('.keys-row.sel')?.scrollIntoView({ block: 'nearest' });
  };

  // ---- size: the bar under the panel
  function applyHeight(px) {
    if (!px) {
      panel.style.height = '';
      panel.style.maxHeight = '';
      return;
    }
    const max = Math.round(window.innerHeight * 0.8);
    const v = Math.max(140, Math.min(max, px));
    panel.style.height = `${v}px`;
    panel.style.maxHeight = `${v}px`;
  }
  applyHeight(+read(H_KEY) || 0);
  grip.addEventListener('pointerdown', (e) => {
    e.preventDefault();
    grip.setPointerCapture(e.pointerId);
    const y0 = e.clientY;
    const h0 = panel.getBoundingClientRect().height;
    grip.classList.add('on');
    const move = (ev) => {
      applyHeight(h0 + ev.clientY - y0);
      ui.emit('layout');
    };
    const up = () => {
      grip.classList.remove('on');
      grip.removeEventListener('pointermove', move);
      grip.removeEventListener('pointerup', up);
      grip.removeEventListener('pointercancel', up);
      write(H_KEY, String(Math.round(panel.getBoundingClientRect().height)));
    };
    grip.addEventListener('pointermove', move);
    grip.addEventListener('pointerup', up);
    grip.addEventListener('pointercancel', up);
  });
  grip.addEventListener('dblclick', () => {
    applyHeight(0);
    write(H_KEY, '');
    ui.emit('layout');
  });

  const duration = () => store.state.anim.duration;
  const snap = (t) => {
    const n = keys.frames();
    return Math.min(1, Math.max(0, Math.round(t * n) / n));
  };

  // ---- time from a pointer on a lane
  const laneT = (lane, clientX) => {
    const r = lane.getBoundingClientRect();
    return Math.min(1, Math.max(0, (clientX - r.left) / r.width));
  };

  function scrubOn(el) {
    el.addEventListener('pointerdown', (e) => {
      if (e.target.closest('.kf')) return;
      e.preventDefault();
      el.setPointerCapture(e.pointerId);
      ui.seek?.(snap(laneT(el, e.clientX)));
      const move = (ev) => ui.seek?.(snap(laneT(el, ev.clientX)));
      const up = () => {
        el.removeEventListener('pointermove', move);
        el.removeEventListener('pointerup', up);
      };
      el.addEventListener('pointermove', move);
      el.addEventListener('pointerup', up);
    });
  }
  scrubOn(ruler);

  function renderRuler() {
    ruler.innerHTML = '';
    const d = duration();
    const step = d <= 4 ? 0.5 : d <= 12 ? 1 : d <= 30 ? 2 : 5;
    for (let s = 0; s <= d + 1e-6; s += step) {
      const major = Math.abs(s / (step * 2) - Math.round(s / (step * 2))) < 1e-6 || step >= 2;
      ruler.append(h('span', { class: `tick${major ? ' major' : ''}`, style: { left: `${(s / d) * 100}%` } }, major ? `${Number(s.toFixed(1))}s` : ''));
    }
  }

  function wavePath(tr) {
    const w = tr.wave;
    const pts = [];
    for (let i = 0; i <= 120; i++) {
      const t = i / 120;
      const k = waveShape(w.shape, t * w.cycles + w.phase, w.cycles, pathSeed(tr.path));
      pts.push(`${(t * 100).toFixed(2)},${(22 - Math.max(-0.2, Math.min(1.2, k)) * 18).toFixed(2)}`);
    }
    return pts.join(' ');
  }

  // ---- groups: all the colors together; the rest by what they belong to (an object, Warp…)
  function groupOf(tr) {
    if (!tr) return null;
    return isColorTrack(tr) ? 'colors' : `g:${pathGroup(store.state, tr.path)}`;
  }
  function groups(tracks) {
    const out = new Map();
    for (const tr of tracks) {
      const id = groupOf(tr);
      if (!out.has(id)) out.set(id, { id, label: id === 'colors' ? 'Colors' : id.slice(2), tracks: [] });
      out.get(id).tracks.push(tr);
    }
    // Colors first; then the others in the order their first setting was animated.
    return [...out.values()].sort((a, b) => (a.id === 'colors' ? -1 : b.id === 'colors' ? 1 : 0));
  }

  // ---- the keys on screen: each diamond knows the keys it stands for (a group's stands for several)
  /** diamond element → { keys: [key], owners: [track] } */
  let dots = new Map();
  const ownerOf = new Map();

  function markPicked() {
    for (const [el, d] of dots) el.classList.toggle('sel', d.keys.length > 0 && d.keys.every((k) => picked.has(k)));
  }

  /** A diamond standing for `list` (keys of `owners`), placed at time t on its lane. */
  function dot(lane, t, list, owners, { color = null, title = '', cls = '' } = {}) {
    const d = h('button', { type: 'button', class: `kf${cls ? ` ${cls}` : ''}`, title, style: { left: `${t * 100}%` }, tabindex: '-1' });
    if (color) {
      d.classList.add('color');
      d.style.setProperty('--kf-color', color);
    }
    dots.set(d, { keys: list, owners });
    d.addEventListener('pointerdown', (e) => startKeyDrag(e, d));
    d.addEventListener('dblclick', (e) => {
      e.stopPropagation();
      deleteKeys(list);
    });
    lane.append(d);
    return d;
  }

  function renderTrackLane(tr, lane) {
    if (tr.mode === 'wave' && tr.wave) {
      const svg = document.createElementNS('http://www.w3.org/2000/svg', 'svg');
      svg.setAttribute('viewBox', '0 0 100 26');
      svg.setAttribute('preserveAspectRatio', 'none');
      const pl = document.createElementNS('http://www.w3.org/2000/svg', 'polyline');
      pl.setAttribute('points', wavePath(tr));
      pl.setAttribute('vector-effect', 'non-scaling-stroke');
      svg.append(pl);
      lane.append(svg);
      lane.classList.add('wave');
      if (kindOf(tr.wave.from) === 'color') lane.style.setProperty('--wave-grad', `linear-gradient(90deg, ${tr.wave.from}, ${tr.wave.to})`);
      return;
    }
    // Spans between keys show the interpolation; the loop wraps from the last key to the first.
    const ks = tr.keys;
    for (let i = 0; i < ks.length - 1; i++) {
      lane.append(h('span', { class: `kf-span${ks[i].ease === 'hold' ? ' hold' : ''}`, style: { left: `${ks[i].t * 100}%`, width: `${(ks[i + 1].t - ks[i].t) * 100}%` } }));
    }
    if (ks.length > 1 && tr.loop !== false) {
      const last = ks[ks.length - 1];
      lane.append(h('span', { class: `kf-span wrap${last.ease === 'hold' ? ' hold' : ''}`, style: { left: `${last.t * 100}%`, width: `${(1 - last.t) * 100}%` } }));
      lane.append(h('span', { class: `kf-span wrap${last.ease === 'hold' ? ' hold' : ''}`, style: { left: '0%', width: `${ks[0].t * 100}%` } }));
    }
    for (const k of ks) {
      ownerOf.set(k, tr);
      dot(lane, k.t, [k], [tr], {
        color: kindOf(k.v) === 'color' ? k.v : null,
        title: `${fmtS(k.t * duration())} s · ${EASES.find((e) => e.id === k.ease)?.label || ''}\nDrag to move · Shift-click to add to the selection · double-click to delete`,
      });
    }
  }

  function laneEvents(lane, onClick) {
    lane.addEventListener('pointerdown', (e) => {
      if (e.target.closest('.kf')) return;
      startBox(e, lane, onClick);
    });
  }

  function renderRow(tr, { child = false } = {}) {
    const state = store.state;
    const isSel = sel.path === tr.path;
    const title = tr.label || pathName(tr.path);
    const group = pathGroup(state, tr.path);
    const name = h('span', { class: 'keys-name', title: `${title} · ${group}` }, h('b', null, title), group !== title ? h('small', null, group) : null);
    const muteBtn = h('button', {
      type: 'button', class: `icon-btn tiny${tr.on === false ? ' off' : ''}`, title: tr.on === false ? 'Turn this animation back on' : 'Mute this animation',
      onclick: (e) => {
        e.stopPropagation();
        tr.on = tr.on === false;
        keys.changed();
      },
    }, icon('eye', 13));
    const modeBtn = h('button', {
      type: 'button', class: 'icon-btn tiny', title: tr.mode === 'keys' ? 'Switch to a looping wave' : 'Switch to keyframes',
      onclick: (e) => {
        e.stopPropagation();
        sel = { path: tr.path, key: -1 };
        keys.setMode(tr.path, tr.mode === 'keys' ? 'wave' : 'keys');
      },
    }, icon(tr.mode === 'keys' ? 'wave' : 'key', 13));
    const delBtn = h('button', {
      type: 'button', class: 'icon-btn tiny', title: 'Remove this animation',
      onclick: (e) => {
        e.stopPropagation();
        if (sel.path === tr.path) sel = { path: null, key: -1 };
        keys.removeTrack(tr.path);
      },
    }, icon('trash', 13));
    const label = h('div', { class: 'keys-label', onclick: () => select(tr.path, -1) }, muteBtn, name, modeBtn, delBtn);
    const lane = h('div', { class: 'keys-lane' });
    renderTrackLane(tr, lane);
    laneEvents(lane, () => select(tr.path, -1, false));
    if (tr.mode === 'keys') {
      lane.addEventListener('dblclick', (e) => {
        if (e.target.closest('.kf')) return;
        const t = snap(laneT(lane, e.clientX));
        const v = trackValue(tr, t);
        if (v === undefined) return;
        const idx = keys.insertKey(tr, t, v);
        sel = { path: tr.path, key: idx };
        picked = new Set([tr.keys[idx]]);
        keys.changed();
      });
    }
    return h('div', { class: `keys-row${child ? ' child' : ''}${isSel ? ' sel' : ''}${tr.on === false ? ' muted' : ''}`, 'data-path': tr.path }, label, lane);
  }

  /** A group's row: its name, and a diamond for each moment any of its settings has a key. */
  function renderGroupRow(g) {
    const isOpen = opened.has(g.id);
    const anySel = g.tracks.some((tr) => tr.path === sel.path);
    const allOff = g.tracks.every((tr) => tr.on === false);
    const toggleOpen = () => {
      if (isOpen) opened.delete(g.id);
      else opened.add(g.id);
      saveOpened();
      render();
    };
    const chev = h('button', { type: 'button', class: `icon-btn tiny keys-chev${isOpen ? ' open' : ''}`, title: isOpen ? 'Close the group' : 'Show each setting', 'aria-expanded': String(isOpen), onclick: (e) => {
      e.stopPropagation();
      toggleOpen();
    } }, icon('chevron', 13));
    const muteBtn = h('button', {
      type: 'button', class: `icon-btn tiny${allOff ? ' off' : ''}`, title: allOff ? 'Turn these animations back on' : 'Mute these animations',
      onclick: (e) => {
        e.stopPropagation();
        for (const tr of g.tracks) tr.on = allOff;
        keys.changed();
      },
    }, icon('eye', 13));
    const delBtn = h('button', {
      type: 'button', class: 'icon-btn tiny', title: `Remove the animation of all ${g.tracks.length} (they keep the values they show now)`,
      onclick: (e) => {
        e.stopPropagation();
        if (g.tracks.some((tr) => tr.path === sel.path)) sel = { path: null, key: -1 };
        for (const tr of [...g.tracks]) keys.removeTrack(tr.path);
      },
    }, icon('trash', 13));
    const swatch = g.id === 'colors' ? h('span', { class: 'keys-swatch', style: { background: `linear-gradient(90deg, ${g.tracks.map((tr) => getPath(keys.display(), tr.path)).filter((c) => kindOf(c) === 'color').join(', ') || '#888, #888'})` } }) : null;
    const name = h('span', { class: 'keys-name', title: `${g.label}: ${g.tracks.length} settings. Click to ${isOpen ? 'close' : 'show each one'}.` }, swatch, h('b', null, g.label), h('small', null, `${g.tracks.length}`));
    const label = h('div', { class: 'keys-label keys-group-label', onclick: toggleOpen }, chev, name, muteBtn, delBtn);
    const lane = h('div', { class: 'keys-lane group' });
    // One diamond per moment: it stands for every key of the group at that time.
    const at = new Map();
    for (const tr of g.tracks) {
      if (tr.mode !== 'keys') continue;
      for (const k of tr.keys) {
        ownerOf.set(k, tr);
        const slot = [...at.keys()].find((x) => Math.abs(x - k.t) <= keys.tol());
        const t = slot ?? k.t;
        if (!at.has(t)) at.set(t, { keys: [], owners: [] });
        at.get(t).keys.push(k);
        at.get(t).owners.push(tr);
      }
    }
    const times = [...at.keys()].sort((a, b) => a - b);
    if (times.length > 1) lane.append(h('span', { class: 'kf-span group', style: { left: `${times[0] * 100}%`, width: `${(times[times.length - 1] - times[0]) * 100}%` } }));
    for (const t of times) {
      const { keys: list, owners } = at.get(t);
      const cols = list.map((k) => k.v).filter((v) => kindOf(v) === 'color');
      dot(lane, t, list, owners, {
        cls: 'group',
        color: cols.length ? (cols.length > 1 ? `linear-gradient(135deg, ${cols.join(', ')})` : cols[0]) : null,
        title: `${fmtS(t * duration())} s · ${list.length} key${list.length > 1 ? 's' : ''} of ${g.label}\nDrag to move them together · double-click to delete them`,
      });
    }
    if (g.tracks.some((tr) => tr.mode === 'wave')) lane.append(h('span', { class: 'keys-wave-note' }, icon('wave', 11)));
    laneEvents(lane, null);
    return h('div', { class: `keys-row keys-group${isOpen ? ' open' : ''}${anySel ? ' has-sel' : ''}${allOff ? ' muted' : ''}`, 'data-group': g.id }, label, lane);
  }

  // ---- moving keys: whatever is selected moves together with the one dragged
  function startKeyDrag(e, el) {
    e.preventDefault();
    e.stopPropagation();
    const d = dots.get(el);
    if (!d) return;
    try {
      el.setPointerCapture(e.pointerId);
    } catch {
      /* the drag still follows */
    }
    const lane = el.parentElement;
    if (e.shiftKey) {
      const all = d.keys.every((k) => picked.has(k));
      for (const k of d.keys) (all ? picked.delete(k) : picked.add(k));
      markPicked();
      renderInspector();
      return;
    }
    if (!d.keys.every((k) => picked.has(k))) picked = new Set(d.keys);
    markPicked();
    const x0 = e.clientX;
    const moving = [...picked].filter((k) => ownerOf.has(k));
    const t0 = new Map(moving.map((k) => [k, k.t]));
    const lo = Math.min(...moving.map((k) => k.t));
    const hi = Math.max(...moving.map((k) => k.t));
    let moved = false;
    dragging = true;
    const move = (ev) => {
      if (!moved && Math.abs(ev.clientX - x0) < 3) return;
      moved = true;
      const w = lane.getBoundingClientRect().width || 1;
      let dt = snap((ev.clientX - x0) / w);
      dt = Math.max(-lo, Math.min(1 - hi, dt));
      for (const k of moving) k.t = Math.round((t0.get(k) + dt) * 1e4) / 1e4;
      for (const tr of new Set(moving.map((k) => ownerOf.get(k)))) tr.keys.sort((a, b) => a.t - b.t);
      for (const [dEl, dd] of dots) if (dd.keys.some((k) => t0.has(k))) dEl.style.left = `${dd.keys[0].t * 100}%`;
      store.emit({ path: 'tracks' });
    };
    const up = () => {
      el.removeEventListener('pointermove', move);
      el.removeEventListener('pointerup', up);
      el.removeEventListener('pointercancel', up);
      dragging = false;
      if (moved) {
        keys.changed();
        return;
      }
      // A click: the playhead goes there, and a single setting's key shows in the inspector.
      ui.seek?.(d.keys[0].t);
      if (d.keys.length === 1) {
        const tr = d.owners[0];
        sel = { path: tr.path, key: tr.keys.indexOf(d.keys[0]) };
      }
      render();
    };
    el.addEventListener('pointermove', move);
    el.addEventListener('pointerup', up);
    el.addEventListener('pointercancel', up);
  }

  // ---- the selection box: drag over empty lanes to pick every key inside it
  function startBox(e, lane, onClick) {
    if (e.button !== 0) return;
    e.preventDefault();
    const x0 = e.clientX;
    const y0 = e.clientY;
    // Where it started, on the rows (it stays there while they scroll under the pointer).
    const top0 = y0 + body.scrollTop;
    let last = null;
    const base = e.shiftKey ? new Set(picked) : new Set();
    let boxing = false;
    try {
      lane.setPointerCapture(e.pointerId);
    } catch {
      /* not capturable: the box still follows over the lane */
    }
    let done = false;
    const move = (ev) => {
      if (done || (!boxing && Math.hypot(ev.clientX - x0, ev.clientY - y0) < 5)) return;
      boxing = true;
      last = ev;
      const g2 = grid.getBoundingClientRect();
      const ys = top0 - body.scrollTop;
      const L = Math.min(x0, ev.clientX);
      const R = Math.max(x0, ev.clientX);
      const T = Math.min(ys, ev.clientY);
      const B = Math.max(ys, ev.clientY);
      box.hidden = false;
      Object.assign(box.style, { left: `${L - g2.left}px`, top: `${T - g2.top}px`, width: `${R - L}px`, height: `${B - T}px` });
      picked = new Set(base);
      for (const [el, d] of dots) {
        const r = el.getBoundingClientRect();
        const cx = r.left + r.width / 2;
        const cy = r.top + r.height / 2;
        if (cx >= L && cx <= R && cy >= T && cy <= B) d.keys.forEach((k) => picked.add(k));
      }
      markPicked();
      // Near the top or bottom edge, the rows scroll so the box can reach further.
      const br = body.getBoundingClientRect();
      const was = body.scrollTop;
      if (ev.clientY > br.bottom - 16) body.scrollTop += 12;
      else if (ev.clientY < br.top + 16) body.scrollTop -= 12;
      if (body.scrollTop !== was) requestAnimationFrame(() => last === ev && move(ev));
    };
    const up = (ev) => {
      // (The edge's scrolling stops with the box.)
      done = true;
      last = null;
      lane.removeEventListener('pointermove', move);
      lane.removeEventListener('pointerup', up);
      lane.removeEventListener('pointercancel', up);
      box.hidden = true;
      if (boxing) {
        if (picked.size === 1) {
          const k = [...picked][0];
          const tr = ownerOf.get(k);
          if (tr) sel = { path: tr.path, key: tr.keys.indexOf(k) };
        }
        renderInspector();
        renderCrumbs();
        return;
      }
      // A click on an empty lane: nothing selected, the playhead goes there.
      if (!ev.shiftKey) picked = new Set();
      markPicked();
      ui.seek?.(snap(laneT(lane, ev.clientX)));
      onClick?.();
      renderInspector();
    };
    lane.addEventListener('pointermove', move);
    lane.addEventListener('pointerup', up);
    lane.addEventListener('pointercancel', up);
  }

  function deleteKeys(list) {
    const byTrack = new Map();
    for (const k of list) {
      const tr = ownerOf.get(k);
      if (!tr) continue;
      if (!byTrack.has(tr)) byTrack.set(tr, new Set());
      byTrack.get(tr).add(k);
    }
    if (!byTrack.size) return;
    for (const [tr, ks] of byTrack) {
      tr.keys = tr.keys.filter((k) => !ks.has(k));
      if (!tr.keys.length) store.state.tracks = store.state.tracks.filter((x) => x !== tr);
    }
    for (const k of list) picked.delete(k);
    sel = { path: sel.path, key: -1 };
    keys.changed();
  }

  function select(path, key, rerender = true) {
    sel = { path, key };
    const tr = keys.find(path);
    picked = key >= 0 && tr?.keys[key] ? new Set([tr.keys[key]]) : new Set();
    if (rerender) render();
    else {
      for (const r of rows.querySelectorAll('.keys-row[data-path]')) r.classList.toggle('sel', r.dataset.path === path);
      markPicked();
      renderCrumbs();
    }
  }

  // ---- where you are: the design › its group › the setting
  function sceneName() {
    const s = store.state;
    const p = SCENE_PRESETS.find((x) => x.id === s.preset);
    const own = s.name && s.name !== 'Untitled' ? s.name : '';
    return own || p?.name || 'Your design';
  }
  function renderCrumbs() {
    const parts = [];
    const crumb = (text, onClick, cur = false) => h('button', { type: 'button', class: `keys-crumb${cur ? ' cur' : ''}`, onclick: onClick, title: cur ? text : `Go to ${text}` }, text);
    const tr = sel.path ? keys.find(sel.path) : null;
    const g = tr ? groupOf(tr) : null;
    parts.push(crumb(sceneName(), () => {
      // The whole design: every group closed, nothing selected.
      sel = { path: null, key: -1 };
      picked = new Set();
      opened.clear();
      saveOpened();
      render();
      body.scrollTop = 0;
    }, !tr && !picked.size));
    if (g) {
      const label = g === 'colors' ? 'Colors' : g.slice(2);
      parts.push(h('span', { class: 'keys-sep' }, '/'), crumb(label, () => {
        opened.add(g);
        saveOpened();
        sel = { path: null, key: -1 };
        picked = new Set();
        render();
        rows.querySelector(`.keys-row[data-group="${CSS.escape(g)}"]`)?.scrollIntoView({ block: 'nearest' });
      }));
      parts.push(h('span', { class: 'keys-sep' }, '/'), crumb(tr.label || pathName(tr.path), () => {
        rows.querySelector('.keys-row.sel')?.scrollIntoView({ block: 'nearest' });
      }, true));
    } else if (picked.size > 1) {
      parts.push(h('span', { class: 'keys-sep' }, '/'), h('span', { class: 'keys-crumb cur' }, `${picked.size} keyframes`));
    }
    crumbs.replaceChildren(...parts);
  }

  // ---- inspector
  const field = (labelText, ...children) => h('label', { class: 'kfi-field' }, h('span', null, labelText), ...children);

  function numInput(value, onSet, { step = 0.01, min, max } = {}) {
    const inp = h('input', { type: 'number', class: 'ctl-num', value: Number(value.toFixed(4)), step, min, max });
    inp.addEventListener('change', () => {
      const v = parseFloat(inp.value);
      if (Number.isFinite(v)) onSet(Math.min(max ?? Infinity, Math.max(min ?? -Infinity, v)));
    });
    return inp;
  }

  function easeSelect(value, onSet) {
    const s = h('select', { 'aria-label': 'Easing' }, EASES.map((e) => h('option', { value: e.id, title: e.title }, e.label)));
    s.value = value;
    s.addEventListener('change', () => onSet(s.value));
    return h('div', { class: 'select-wrap' }, s, icon('chevron', 14));
  }

  function valueEditor(tr, value, onSet) {
    const kind = kindOf(value);
    // As far as its slider goes (past its usual range: see sliderLimits), not cut at the usual end.
    if (kind === 'num') {
      const L = Number.isFinite(tr.min) && Number.isFinite(tr.max) ? sliderLimits(tr.min, tr.max) : {};
      return numInput(value, onSet, { step: tr.step || 0.01, min: L.lo, max: L.hi });
    }
    if (kind === 'color') {
      const ci = colorInput({ value, label: 'Key color', onInput: (v) => onSet(v, false), onChange: () => store.commit() });
      return ci.el;
    }
    if (kind === 'points') return h('span', { class: 'kfi-note' }, 'Shape: move the playhead to this key and edit it on the canvas.');
    return h('span', { class: 'kfi-note' }, String(value));
  }

  function renderInspector() {
    inspector.innerHTML = '';
    // Many keys: what they share (how they ease), moving them to the playhead, deleting them.
    const many = [...picked].filter((k) => ownerOf.has(k));
    if (many.length > 1) {
      inspector.hidden = false;
      const eases = new Set(many.map((k) => k.ease));
      const ease = easeSelect(eases.size === 1 ? [...eases][0] : 'smooth', (v) => {
        for (const k of many) k.ease = v;
        keys.changed();
      });
      inspector.append(
        h('span', { class: 'kfi-title' }, `${many.length} keyframes selected`),
        h('span', { class: 'kfi-note' }, 'Drag one to move them all.'),
        field('Ease to next', ease),
        h('button', { type: 'button', class: 'btn small ghost', title: 'Move them so the first one is at the playhead', onclick: () => {
          const first = Math.min(...many.map((k) => k.t));
          const last = Math.max(...many.map((k) => k.t));
          const dt = Math.max(-first, Math.min(1 - last, snap(headT) - first));
          for (const k of many) k.t = Math.round((k.t + dt) * 1e4) / 1e4;
          for (const tr of new Set(many.map((k) => ownerOf.get(k)))) tr.keys.sort((a, b) => a.t - b.t);
          keys.changed();
        } }, icon('toStart', 13), 'Move to the playhead'),
        h('button', { type: 'button', class: 'btn small ghost', title: 'Delete them (Delete)', onclick: () => deleteKeys(many) }, icon('trash', 13), 'Delete'));
      return;
    }
    const tr = sel.path ? keys.find(sel.path) : null;
    if (!tr) {
      inspector.hidden = true;
      return;
    }
    inspector.hidden = false;
    const title = h('span', { class: 'kfi-title' }, `${tr.label || pathName(tr.path)} · ${pathGroup(store.state, tr.path)}`);
    const kind = kindOf(getPath(store.state, tr.path));
    const modes = [['keys', 'Keys', 'key'], ['wave', 'Wave', 'wave']];
    const modeSeg = h('div', { class: 'segmented compact kfi-modes', role: 'group', 'aria-label': 'Animate with' },
      modes.map(([m, label, ic]) => h('button', {
        type: 'button', class: `seg-btn${tr.mode === m ? ' active' : ''}`, disabled: m !== 'keys' && kind !== 'num' && kind !== 'color',
        onclick: () => {
          sel = { path: tr.path, key: -1 };
          keys.setMode(tr.path, m);
        },
      }, icon(ic, 12), label)));
    if (tr.mode === 'wave' && tr.wave) {
      const w = tr.wave;
      const set = (k, v, commit = true) => {
        w[k] = v;
        keys.changed(commit);
      };
      const shapeSel = h('select', { 'aria-label': 'Wave shape' }, WAVES.map((x) => h('option', { value: x.id, title: x.title }, x.label)));
      shapeSel.value = w.shape;
      shapeSel.addEventListener('change', () => set('shape', shapeSel.value));
      inspector.append(title, modeSeg,
        field('Shape', h('div', { class: 'select-wrap' }, shapeSel, icon('chevron', 14))),
        field('From', valueEditor(tr, w.from, (v, c) => set('from', v, c))),
        field('To', valueEditor(tr, w.to, (v, c) => set('to', v, c))),
        field('Cycles', numInput(w.cycles, (v) => set('cycles', Math.round(v)), { step: 1, min: 1, max: 16 })),
        field('Offset', numInput(w.phase * 360, (v) => set('phase', (((v / 360) % 1) + 1) % 1), { step: 5, min: 0, max: 360 }), h('span', { class: 'ctl-unit' }, '°')));
      return;
    }
    const k = tr.keys[sel.key];
    const loop = h('input', { type: 'checkbox' });
    loop.checked = tr.loop !== false;
    loop.addEventListener('change', () => {
      tr.loop = loop.checked;
      keys.changed();
    });
    const loopField = h('label', { class: 'kfi-field kfi-check', title: 'After the last key, animate back to the first one so the loop is seamless' }, loop, h('span', null, 'Loop back'));
    if (!k) {
      inspector.append(title, modeSeg, h('span', { class: 'kfi-note' }, `${tr.keys.length} key${tr.keys.length === 1 ? '' : 's'}. Click a key to edit it; double-click the lane to add one; drag over the lanes to select many.`), loopField);
      return;
    }
    const setKey = (patch, commit = true) => {
      Object.assign(k, patch);
      if ('t' in patch) {
        tr.keys.sort((a, b) => a.t - b.t);
        sel.key = tr.keys.indexOf(k);
      }
      keys.changed(commit);
    };
    const i = sel.key;
    inspector.append(title,
      h('button', { type: 'button', class: 'icon-btn', title: 'Previous key', disabled: i <= 0, onclick: () => { select(tr.path, i - 1); ui.seek?.(tr.keys[i - 1].t); } }, icon('prev', 14)),
      h('button', { type: 'button', class: 'icon-btn', title: 'Next key', disabled: i >= tr.keys.length - 1, onclick: () => { select(tr.path, i + 1); ui.seek?.(tr.keys[i + 1].t); } }, icon('next', 14)),
      field('Time', numInput(k.t * duration(), (v) => setKey({ t: snap(v / duration()) }), { step: 0.05, min: 0, max: duration() }), h('span', { class: 'ctl-unit' }, 's')),
      field('Value', valueEditor(tr, k.v, (v, c) => setKey({ v }, c))),
      field('Ease to next', easeSelect(k.ease, (v) => setKey({ ease: v }))),
      loopField,
      h('button', { type: 'button', class: 'btn small ghost', title: 'Delete this key', onclick: () => deleteKeys([k]) }, icon('trash', 13), 'Delete key'));
  }

  // ---- "animate a setting" list, from the controls that registered themselves
  function fillAddList() {
    const state = store.state;
    const taken = new Set(state.tracks.map((t) => t.path));
    const byGroup = new Map();
    for (const [path, m] of keys.meta) {
      if (taken.has(path) || getPath(state, path) === undefined) continue;
      const kind = kindOf(getPath(state, path));
      if (kind !== 'num' && kind !== 'color') continue;
      const g = pathGroup(state, path);
      if (!byGroup.has(g)) byGroup.set(g, []);
      byGroup.get(g).push({ path, label: m.label || pathName(path) });
    }
    const prev = addSel.value;
    addSel.innerHTML = '';
    addSel.append(h('option', { value: '' }, 'Animate a setting…'));
    const colors = keys.colorPaths();
    if (colors.length > 1) addSel.append(h('option', { value: '*colors' }, `All colors (${colors.length})`));
    for (const [g, items] of byGroup) {
      addSel.append(h('optgroup', { label: g }, items.map((it) => h('option', { value: it.path }, it.label))));
    }
    addSel.value = [...addSel.options].some((o) => o.value === prev) ? prev : '';
    addKeysBtn.disabled = addWaveBtn.disabled = !addSel.value;
    addWaveBtn.disabled = !addSel.value || addSel.value === '*colors';
  }
  addSel.addEventListener('change', () => {
    addKeysBtn.disabled = !addSel.value;
    addWaveBtn.disabled = !addSel.value || addSel.value === '*colors';
  });
  addKeysBtn.addEventListener('click', () => {
    const path = addSel.value;
    if (!path) return;
    if (path === '*colors') {
      keys.toggleMany(keys.colorPaths(), { label: 'All colors' });
      opened.add('colors');
      saveOpened();
      addSel.value = '';
      render();
      return;
    }
    keys.toggle(path);
    sel = { path, key: 0 };
    addSel.value = '';
    render();
  });
  addWaveBtn.addEventListener('click', () => {
    const path = addSel.value;
    if (!path || path === '*colors') return;
    sel = { path, key: -1 };
    keys.addWave(path);
    addSel.value = '';
    render();
  });

  function render() {
    const tracks = store.state.tracks;
    setHidden(countEl, !tracks.length);
    setText(countEl, tracks.length);
    if (!open) return;
    if (sel.path && !keys.find(sel.path)) sel = { path: null, key: -1 };
    dots = new Map();
    ownerOf.clear();
    renderRuler();
    const list = [];
    for (const g of groups(tracks)) {
      // One setting alone needs no group row.
      if (g.tracks.length === 1) {
        list.push(renderRow(g.tracks[0]));
        continue;
      }
      list.push(renderGroupRow(g));
      if (opened.has(g.id)) for (const tr of g.tracks) list.push(renderRow(tr, { child: true }));
    }
    rows.replaceChildren(...list);
    // Keys that are gone (undo, a track removed) leave the selection.
    const live = new Set(tracks.flatMap((tr) => (tr.mode === 'keys' ? tr.keys : [])));
    picked = new Set([...picked].filter((k) => live.has(k)));
    markPicked();
    empty.hidden = tracks.length > 0;
    clearBtn.disabled = !tracks.length;
    prevBtn.disabled = nextBtn.disabled = !tracks.some((t) => t.mode === 'keys' && t.keys.length);
    fillAddList();
    renderCrumbs();
    renderInspector();
  }

  panel.addEventListener('keydown', (e) => {
    const inField = e.target instanceof HTMLInputElement || e.target instanceof HTMLSelectElement || e.target instanceof HTMLTextAreaElement;
    if (inField) return;
    if (e.key === 'Delete' || e.key === 'Backspace') {
      const many = [...picked].filter((k) => ownerOf.has(k));
      const tr = sel.path && keys.find(sel.path);
      const list = many.length ? many : tr && tr.mode === 'keys' && tr.keys[sel.key] ? [tr.keys[sel.key]] : [];
      if (!list.length) return;
      e.preventDefault();
      e.stopPropagation();
      deleteKeys(list);
    } else if ((e.metaKey || e.ctrlKey) && e.key.toLowerCase() === 'a') {
      e.preventDefault();
      e.stopPropagation();
      picked = new Set([...ownerOf.keys()]);
      markPicked();
      renderInspector();
      renderCrumbs();
    } else if (e.key === 'Escape' && picked.size) {
      e.stopPropagation();
      picked = new Set();
      markPicked();
      renderInspector();
      renderCrumbs();
    }
  });
  // Keys belong to this panel while it is clicked into.
  panel.addEventListener('pointerdown', (e) => {
    if (!(e.target instanceof HTMLInputElement || e.target instanceof HTMLSelectElement)) panel.focus({ preventScroll: true });
  });

  return {
    get open() {
      return open;
    },
    setOpen,
    toggle: () => setOpen(!open),
    sync() {
      if (dragging) return;
      render();
    },
    /** Per frame: move the playhead. */
    tick(t) {
      if (!open) return;
      headT = t;
      placeHead();
    },
  };
}
