// Layouts: the timeline, under the board. The page's elements in rows: how each comes in (a bar
// you drag to start it later, or stretch to make it slower), goes out, loops, and its keyframes
// (diamonds). The playhead plays, scrubs, and is the moment you edit: move something on the page
// there and, once it has a keyframe, a new keyframe records where it is then.

import { h, icon } from '../ui/dom.js';
import { timelineLength } from './doc.js';
import { IN_EFFECTS, OUT_EFFECTS, LOOP_EFFECTS, PAGE_STYLES, animOf, isAnimated } from './anim.js';
import { propLabel, propAt } from './prop-keys.js';
import { kindOf } from '../keyframes.js';

const NAMES = { ...Object.fromEntries(IN_EFFECTS), ...Object.fromEntries(OUT_EFFECTS.map(([k, v]) => [`out-${k}`, v])), ...Object.fromEntries(LOOP_EFFECTS.map(([k, v]) => [`loop-${k}`, v])) };
const TYPE_ICON = { text: 'text', photo: 'image', shape: 'shapes', icon: 'sparkles', solid: 'cube' };
const LENGTHS = [5, 8, 10, 12, 15, 20, 30];

/** What a row is called: its text, or what it is. */
export function elementName(el) {
  if (el.name) return el.name;
  if (el.type === 'text') return String(el.text || 'Text').replace(/\s+/g, ' ').slice(0, 26) || 'Text';
  if (el.type === 'photo') return el.src && !el.src.startsWith('sample:') ? 'Your photo' : 'Photo';
  if (el.type === 'shape') return { rect: 'Box', ellipse: 'Circle', line: 'Line', film: 'Film strip', tape: 'Tape' }[el.kind] || 'Shape';
  if (el.type === 'icon') return 'Icon';
  return '3D shape';
}

/**
 * clock: { time (get/set, seconds), playing, toggle() }, the app's playhead. onClose: the timeline
 * was closed with its own button. The app puts `el` under the board.
 */
export function createTimeline({ store, actions, board, clock, onClose, onSettings }) {
  const playBtn = h('button', { type: 'button', class: 'icon-btn lp-tl-play', title: 'Play or pause (Space)', 'aria-label': 'Play or pause', onclick: () => clock.toggle() });
  const timeLabel = h('span', { class: 'lp-tl-time' });
  const lenSel = h('select', { class: 'lp-tl-len', 'aria-label': 'Length', title: 'How long the page plays (on a still background)' }, LENGTHS.map((s) => h('option', { value: String(s) }, `${s} s`)));
  lenSel.addEventListener('change', () => {
    store.update((d) => (d.animLength = Number(lenSel.value)), { kind: 'doc' });
    store.commit();
  });
  const lenWrap = h('label', { class: 'lp-tl-lenwrap' }, 'Length', h('span', { class: 'select-wrap' }, lenSel, icon('chevron', 12)));
  const styleSel = h('select', { class: 'lp-tl-style', 'aria-label': 'Animate the page' },
    h('option', { value: '' }, 'Animate the page…'), PAGE_STYLES.map((s) => h('option', { value: s.id }, s.label)));
  styleSel.addEventListener('change', () => {
    if (styleSel.value) actions.animatePage(styleSel.value);
    styleSel.value = '';
  });
  const keyBtn = h('button', { type: 'button', class: 'btn small lp-tl-addkey', title: 'Remember where the selected element is at the playhead', onclick: () => {
    actions.addKeyframe(clock.time);
  } }, h('span', { class: 'lp-diamond' }), 'Add keyframe');
  const closeBtn = h('button', { type: 'button', class: 'icon-btn', title: 'Close the timeline', 'aria-label': 'Close the timeline', onclick: () => onClose?.() }, icon('close', 15));
  // Phones: the selection's settings stay down while the timeline is open; this brings them up.
  const setBtn = h('button', { type: 'button', class: 'btn small lp-tl-settings', title: 'Settings of what is selected (how it comes in, moves and goes)', onclick: () => onSettings?.() }, icon('sliders', 14), 'Settings');
  const head = h('div', { class: 'lp-tl-head' }, playBtn, timeLabel, lenWrap, h('span', { class: 'grow' }), h('span', { class: 'select-wrap lp-tl-stylewrap' }, styleSel, icon('chevron', 12)), keyBtn, setBtn, closeBtn);

  const ruler = h('div', { class: 'lp-tl-ruler' });
  const rows = h('div', { class: 'lp-tl-rows' });
  const names = h('div', { class: 'lp-tl-names' });
  const playhead = h('div', { class: 'lp-tl-playhead' }, h('span'));
  const tracks = h('div', { class: 'lp-tl-tracks' }, ruler, rows, playhead);
  const hint = h('p', { class: 'lp-tl-hint' });
  const body = h('div', { class: 'lp-tl-body' }, h('div', { class: 'lp-tl-side' }, h('div', { class: 'lp-tl-corner' }, 'Layers'), names), tracks);
  const el = h('section', { class: 'lp-timeline', 'aria-label': 'Timeline', hidden: true }, head, body, hint);

  const dur = () => timelineLength(store.doc, store.page);
  const pct = (t) => `${(Math.max(0, Math.min(t, dur())) / dur()) * 100}%`;
  const tAt = (clientX) => {
    const r = rows.getBoundingClientRect();
    return Math.max(0, Math.min(dur(), ((clientX - r.left) / Math.max(1, r.width)) * dur()));
  };
  const snap = (t) => Math.round(t * 20) / 20;

  // ---- dragging: bars and diamonds change the element directly, one undo step when let go.
  function dragFrom(e, onMove) {
    e.preventDefault();
    e.stopPropagation();
    const target = e.currentTarget;
    try {
      target.setPointerCapture?.(e.pointerId);
    } catch {
      /* not capturable: the drag still follows over the bar */
    }
    let moved = false;
    const move = (ev) => {
      moved = true;
      onMove(ev);
      board.redraw();
    };
    const up = () => {
      target.removeEventListener('pointermove', move);
      target.removeEventListener('pointerup', up);
      target.removeEventListener('pointercancel', up);
      if (moved) {
        store.update(() => {}, { commit: false });
        store.commit();
      }
    };
    target.addEventListener('pointermove', move);
    target.addEventListener('pointerup', up);
    target.addEventListener('pointercancel', up);
  }
  // Phones move a touch onto the nearest thing that takes taps: a bar takes them too, so a finger on
  // a bar stays on it (and doesn't land on the layer's name next to it).
  const takesTaps = (node) => node.addEventListener('click', (e) => e.stopPropagation());

  function scrub(e) {
    e.preventDefault();
    if (clock.playing) clock.toggle();
    clock.time = snap(tAt(e.clientX));
    const move = (ev) => (clock.time = snap(tAt(ev.clientX)));
    const up = () => {
      window.removeEventListener('pointermove', move);
      window.removeEventListener('pointerup', up);
      window.removeEventListener('pointercancel', up);
    };
    window.addEventListener('pointermove', move);
    window.addEventListener('pointerup', up);
    window.addEventListener('pointercancel', up);
  }
  ruler.addEventListener('pointerdown', scrub);

  function row(elm) {
    const a = animOf(elm);
    const D = dur();
    const track = h('div', { class: 'lp-tl-track', 'data-id': elm.id });
    track.addEventListener('pointerdown', (e) => {
      if (e.target !== track) return;
      store.select([elm.id]);
      scrub(e);
    });
    if (a.loop !== 'none') track.append(h('div', { class: 'lp-tl-loop', title: `Loop: ${NAMES[`loop-${a.loop}`]}` }, h('span', null, NAMES[`loop-${a.loop}`])));
    if (a.in !== 'none') {
      const bar = h('div', { class: 'lp-tl-bar in', title: `${NAMES[a.in]}: starts at ${a.inAt.toFixed(2)} s, takes ${a.inFor.toFixed(2)} s. Drag to start it later; drag its end to make it slower.`, style: { left: pct(a.inAt), width: pct(a.inFor) } },
        h('span', null, NAMES[a.in]), h('i', { class: 'lp-tl-grip end' }));
      takesTaps(bar);
      bar.addEventListener('pointerdown', (e) => {
        store.select([elm.id]);
        const x0 = e.clientX;
        const at0 = a.inAt;
        const for0 = a.inFor;
        const w = rows.getBoundingClientRect().width || 1;
        const end = e.target.classList.contains('end');
        dragFrom(e, (ev) => {
          const dt = ((ev.clientX - x0) / w) * D;
          const cur = store.find(elm.id)?.el;
          if (!cur) return;
          cur.anim = animOf(cur);
          if (end) cur.anim.inFor = Math.max(0.1, Math.min(D - cur.anim.inAt, snap(for0 + dt)));
          else cur.anim.inAt = Math.max(0, Math.min(D - cur.anim.inFor, snap(at0 + dt)));
          bar.style.left = pct(cur.anim.inAt);
          bar.style.width = pct(cur.anim.inFor);
        });
      });
      track.append(bar);
    }
    if (a.out !== 'none') {
      const bar = h('div', { class: 'lp-tl-bar out', title: `${NAMES[`out-${a.out}`]}: the last ${a.outFor.toFixed(2)} s. Drag its start to make it longer.`, style: { left: pct(D - a.outFor), width: pct(a.outFor) } },
        h('i', { class: 'lp-tl-grip start' }), h('span', null, NAMES[`out-${a.out}`]));
      takesTaps(bar);
      bar.addEventListener('pointerdown', (e) => {
        store.select([elm.id]);
        const x0 = e.clientX;
        const for0 = a.outFor;
        const w = rows.getBoundingClientRect().width || 1;
        dragFrom(e, (ev) => {
          const cur = store.find(elm.id)?.el;
          if (!cur) return;
          cur.anim = animOf(cur);
          cur.anim.outFor = Math.max(0.1, Math.min(D * 0.9, snap(for0 - ((ev.clientX - x0) / w) * D)));
          bar.style.left = pct(D - cur.anim.outFor);
          bar.style.width = pct(cur.anim.outFor);
        });
      });
      track.append(bar);
    }
    a.keys.forEach((k, idx) => {
      const dia = h('button', { type: 'button', class: 'lp-tl-key', title: `Keyframe at ${k.t.toFixed(2)} s. Drag to move it, double-click to remove it.`, style: { left: pct(k.t) } });
      dia.addEventListener('pointerdown', (e) => {
        store.select([elm.id]);
        if (clock.playing) clock.toggle();
        clock.time = k.t;
        const x0 = e.clientX;
        const t0 = k.t;
        const w = rows.getBoundingClientRect().width || 1;
        dragFrom(e, (ev) => {
          const cur = store.find(elm.id)?.el;
          const key = cur?.anim?.keys?.[idx];
          if (!key) return;
          key.t = Math.max(0, Math.min(D, snap(t0 + ((ev.clientX - x0) / w) * D)));
          cur.anim.keys.sort((p, q) => p.t - q.t);
          dia.style.left = pct(key.t);
          clock.time = key.t;
        });
      });
      dia.addEventListener('dblclick', (e) => {
        e.stopPropagation();
        actions.removeKeyframe(elm.id, idx);
      });
      track.append(dia);
    });
    return track;
  }

  /**
   * A row for one keyframed setting of an element (its size, its color…), under the element's
   * own row: its keys as diamonds you drag, and double-click to take away.
   */
  function propRow(elm, path) {
    const D = dur();
    const track = h('div', { class: 'lp-tl-track sub', 'data-id': elm.id });
    track.addEventListener('pointerdown', (e) => {
      if (e.target !== track) return;
      store.select([elm.id]);
      scrub(e);
    });
    (elm.anim.props[path] || []).forEach((k, idx) => {
      const isColor = kindOf(k.v) === 'color';
      const dia = h('button', { type: 'button', class: `lp-tl-key prop${isColor ? ' color' : ''}`, title: `${propLabel(path)} at ${k.t.toFixed(2)} s: ${isColor ? k.v : Number(k.v.toFixed(3))}. Drag to move it, double-click to remove it.`, style: { left: pct(k.t), ...(isColor ? { '--kc': k.v } : {}) } });
      dia.addEventListener('pointerdown', (e) => {
        store.select([elm.id]);
        if (clock.playing) clock.toggle();
        clock.time = k.t;
        const x0 = e.clientX;
        const t0 = k.t;
        const w = rows.getBoundingClientRect().width || 1;
        dragFrom(e, (ev) => {
          const list = store.find(elm.id)?.el?.anim?.props?.[path];
          const key = list?.[idx];
          if (!key) return;
          key.t = Math.max(0, Math.min(D, snap(t0 + ((ev.clientX - x0) / w) * D)));
          list.sort((p, q) => p.t - q.t);
          dia.style.left = pct(key.t);
          clock.time = key.t;
        });
      });
      dia.addEventListener('dblclick', (e) => {
        e.stopPropagation();
        store.update(() => {
          const cur = store.find(elm.id)?.el;
          const list = cur?.anim?.props?.[path];
          if (!list) return;
          if (list.length > 1) {
            list.splice(idx, 1);
            return;
          }
          // The last key: the setting keeps that value, with no animation.
          cur[path] = propAt(list, 0);
          delete cur.anim.props[path];
          if (!Object.keys(cur.anim.props).length) delete cur.anim.props;
          if (!isAnimated(cur)) delete cur.anim;
        }, { commit: false });
        store.commit();
      });
      takesTaps(dia);
      track.append(dia);
    });
    return track;
  }

  let key = '';
  function sync() {
    if (el.hidden) return;
    const d = store.doc;
    const page = d.pages[store.page];
    if (!page) return;
    const D = dur();
    lenWrap.hidden = !!d.motion;
    lenSel.value = String(LENGTHS.includes(d.animLength) ? d.animLength : LENGTHS.reduce((a, b) => (Math.abs(b - D) < Math.abs(a - D) ? b : a)));
    const els = [...page.elements].reverse();
    // A new selection only lights other rows: the rows stay, so a bar or a diamond of something not
    // selected yet (which selects it) goes on following the drag that just started on it.
    const k = JSON.stringify([store.page, D, els.map((e) => [e.id, e.anim || 0, e.type, e.text || '', e.src || '', e.name || ''])]);
    keyBtn.disabled = store.sel.length === 0;
    if (k === key) {
      markSel();
      return;
    }
    key = k;
    // The ruler: a tick a second, a label every few.
    const every = D > 20 ? 5 : D > 10 ? 2 : 1;
    ruler.replaceChildren(...Array.from({ length: Math.floor(D) + 1 }, (_, s) => h('span', { class: `lp-tl-tick${s % every ? '' : ' big'}`, style: { left: pct(s) } }, s % every ? null : h('em', null, `${s}s`))));
    // Each layer, then a row under it for each of its settings that has keyframes.
    const nameEls = [];
    const rowEls = [];
    for (const e of els) {
      nameEls.push(h('button', { type: 'button', class: 'lp-tl-name', 'data-id': e.id, title: elementName(e), onclick: () => store.select([e.id]) },
        icon(TYPE_ICON[e.type] || 'layers', 13), h('span', null, elementName(e))));
      rowEls.push(row(e));
      for (const p of Object.keys(e.anim?.props || {})) {
        nameEls.push(h('button', { type: 'button', class: 'lp-tl-name sub', 'data-id': e.id, title: `${elementName(e)} · ${propLabel(p)}`, onclick: () => store.select([e.id]) },
          h('span', { class: 'lp-diamond small' }), h('span', null, propLabel(p))));
        rowEls.push(propRow(e, p));
      }
    }
    names.replaceChildren(...nameEls);
    rows.replaceChildren(...rowEls);
    markSel();
    const any = els.some((e) => e.anim);
    hint.textContent = any
      ? 'Drag a bar to start it later, or its end to make it slower. To move something over time: select it, Add keyframe, move the playhead, then move it on the page.'
      : 'Nothing moves yet. Pick “Animate the page”, or select something and choose how it comes in on the right. For a path: Add keyframe, move the playhead, then move it on the page.';
    tick();
  }
  function markSel() {
    for (const n of [...names.children, ...rows.children]) n.classList.toggle('on', store.sel.includes(n.dataset.id));
  }
  // The playhead slides with a transform (in pixels of the tracks' width, kept up to date) and the
  // label changes only when its text does: moving it with `left` laid the page out on every frame.
  let trackW = 0;
  let shownX = '';
  new ResizeObserver(() => {
    trackW = tracks.clientWidth;
    shownX = '';
    tick();
  }).observe(tracks);
  /** The playhead and the time, every frame while it plays. */
  function tick() {
    if (el.hidden) return;
    const D = dur();
    const t = Math.min(clock.time, D);
    const x = `translateX(${((Math.max(0, t) / D) * trackW).toFixed(1)}px)`;
    if (x !== shownX) playhead.style.transform = shownX = x;
    const label = `${t.toFixed(1)} s / ${Math.round(D * 10) / 10} s`;
    if (timeLabel.textContent !== label) timeLabel.textContent = label;
    const p = clock.playing;
    if (playBtn.dataset.p !== String(p)) {
      playBtn.dataset.p = String(p);
      playBtn.replaceChildren(icon(p ? 'pause' : 'play', 15));
    }
  }
  return {
    el,
    get open() {
      return !el.hidden;
    },
    show(v) {
      el.hidden = !v;
      key = '';
      sync();
    },
    sync,
    tick,
  };
}
