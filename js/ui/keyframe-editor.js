// Keyframe editor: a dope sheet under the timeline. One row per animated setting, with draggable
// keys (or a wave preview), a playhead, and an inspector for the selected key or wave.

import { h, icon } from './dom.js';
import { colorInput } from './controls.js';
import { EASES, WAVES, AUDIO_BANDS, trackValue, kindOf, waveShape, pathSeed } from '../keyframes.js';
import { getPath } from '../state.js';
import { pathGroup, pathName } from './keys.js';

const fmtS = (s) => (s >= 10 ? s.toFixed(1) : s.toFixed(2));

export function createKeyEditor({ store, ui, keys, host, before, toggleBtn }) {
  const countEl = h('span', { class: 'keys-count', hidden: true });
  toggleBtn.append(countEl);

  // ---- header
  const addSel = h('select', { 'aria-label': 'Setting to animate' });
  const addKeysBtn = h('button', { type: 'button', class: 'btn small', disabled: true, title: 'Animate with keyframes' }, icon('key', 13), h('span', { class: 'label' }, 'Keys'));
  const addWaveBtn = h('button', { type: 'button', class: 'btn small', disabled: true, title: 'Animate with a looping wave' }, icon('wave', 13), h('span', { class: 'label' }, 'Wave'));
  const addAudioBtn = h('button', { type: 'button', class: 'btn small', disabled: true, title: 'Make it follow the music' }, icon('music', 13), h('span', { class: 'label' }, 'Music'));
  const prevBtn = h('button', { type: 'button', class: 'icon-btn', title: 'Previous keyframe', onclick: () => keys.jump(-1) }, icon('prev', 15));
  const nextBtn = h('button', { type: 'button', class: 'icon-btn', title: 'Next keyframe', onclick: () => keys.jump(1) }, icon('next', 15));
  const clearBtn = h('button', { type: 'button', class: 'btn small ghost', title: 'Remove every animation (settings keep their current values)', onclick: () => keys.clearAll() }, 'Clear all');
  const closeBtn = h('button', { type: 'button', class: 'icon-btn', title: 'Close (K)', 'aria-label': 'Close keyframe editor', onclick: () => setOpen(false) }, icon('close', 15));
  const head = h('div', { class: 'keys-head' },
    h('span', { class: 'keys-title' }, icon('keys', 15), 'Keyframes'),
    h('div', { class: 'keys-add' }, h('div', { class: 'select-wrap' }, addSel, icon('chevron', 14)), addKeysBtn, addWaveBtn, addAudioBtn),
    h('span', { class: 'grow' }),
    prevBtn, nextBtn, clearBtn, closeBtn);

  // ---- ruler, rows, playhead
  const ruler = h('div', { class: 'keys-ruler' });
  const rulerRow = h('div', { class: 'keys-row keys-ruler-row' }, h('div', { class: 'keys-label muted' }, 'Time'), ruler);
  const rows = h('div', { class: 'keys-rows' });
  const empty = h('p', { class: 'keys-empty' },
    'Nothing is animated yet. Click the ◆ next to any setting (or pick one above) to add a keyframe at the playhead, move the playhead, change the value, and it animates. Right-click a ◆ for a looping wave, or to make it react to music.');
  const playhead = h('div', { class: 'keys-playhead' });
  const lanesOverlay = h('div', { class: 'keys-overlay' }, playhead);
  const body = h('div', { class: 'keys-body' }, h('div', { class: 'keys-grid' }, rulerRow, rows, lanesOverlay), empty);
  const inspector = h('div', { class: 'keys-inspector' });
  const panel = h('div', { class: 'keys-panel', hidden: true, tabindex: '-1', 'aria-label': 'Keyframe editor' }, head, body, inspector);
  host.insertBefore(panel, before);

  let open = false;
  let sel = { path: null, key: -1 };
  let drag = null;

  function setOpen(v) {
    open = !!v;
    panel.hidden = !open;
    host.classList.toggle('keys-open', open);
    toggleBtn.classList.toggle('active', open);
    toggleBtn.setAttribute('aria-pressed', String(open));
    if (open) render();
    ui.emit('layout');
  }

  ui.openKeyEditor = (path) => {
    if (path) sel = { path, key: -1 };
    setOpen(true);
    render();
    rows.querySelector('.keys-row.sel')?.scrollIntoView({ block: 'nearest' });
  };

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

  function keyColor(tr, k) {
    return kindOf(k.v) === 'color' ? k.v : null;
  }

  function renderRow(tr) {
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

    const lane = h('div', { class: `keys-lane${tr.mode === 'wave' ? ' wave' : tr.mode === 'audio' ? ' audio' : ''}` });
    if (tr.mode === 'audio' && tr.audio) {
      // A live meter of the band this setting follows.
      const band = AUDIO_BANDS.find((b) => b.id === tr.audio.band);
      const bar = h('span', { class: 'audio-meter', 'data-band': tr.audio.band });
      lane.append(bar, h('span', { class: 'audio-tag' }, icon('music', 11), band?.label || 'Music'));
      if (kindOf(tr.audio.from) === 'color') lane.style.setProperty('--wave-grad', `linear-gradient(90deg, ${tr.audio.from}, ${tr.audio.to})`);
      lane.addEventListener('pointerdown', () => select(tr.path, -1));
    } else if (tr.mode === 'wave' && tr.wave) {
      const svg = document.createElementNS('http://www.w3.org/2000/svg', 'svg');
      svg.setAttribute('viewBox', '0 0 100 26');
      svg.setAttribute('preserveAspectRatio', 'none');
      const pl = document.createElementNS('http://www.w3.org/2000/svg', 'polyline');
      pl.setAttribute('points', wavePath(tr));
      pl.setAttribute('vector-effect', 'non-scaling-stroke');
      svg.append(pl);
      lane.append(svg);
      if (kindOf(tr.wave.from) === 'color') lane.style.setProperty('--wave-grad', `linear-gradient(90deg, ${tr.wave.from}, ${tr.wave.to})`);
      lane.addEventListener('pointerdown', () => select(tr.path, -1));
      scrubOn(lane);
    } else {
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
      ks.forEach((k, i) => {
        const c = keyColor(tr, k);
        const d = h('button', {
          type: 'button', class: `kf${isSel && sel.key === i ? ' sel' : ''}`, title: `${fmtS(k.t * duration())} s · ${EASES.find((e) => e.id === k.ease)?.label || ''}\nDrag to move · double-click to delete`,
          style: { left: `${k.t * 100}%` },
        });
        if (c) {
          d.classList.add('color');
          d.style.setProperty('--kf-color', c);
        }
        d.addEventListener('pointerdown', (e) => startKeyDrag(e, tr, k, d, lane));
        d.addEventListener('dblclick', (e) => {
          e.stopPropagation();
          const idx = tr.keys.indexOf(k);
          if (idx < 0) return;
          tr.keys.splice(idx, 1);
          if (!tr.keys.length) store.state.tracks = store.state.tracks.filter((x) => x !== tr);
          sel = { path: tr.path, key: -1 };
          keys.changed();
        });
        lane.append(d);
      });
      lane.addEventListener('dblclick', (e) => {
        if (e.target.closest('.kf')) return;
        const t = snap(laneT(lane, e.clientX));
        const v = trackValue(tr, t);
        if (v === undefined) return;
        const idx = keys.insertKey(tr, t, v);
        sel = { path: tr.path, key: idx };
        keys.changed();
      });
      lane.addEventListener('pointerdown', (e) => {
        if (!e.target.closest('.kf')) select(tr.path, -1);
      });
      scrubOn(lane);
    }
    return h('div', { class: `keys-row${isSel ? ' sel' : ''}${tr.on === false ? ' muted' : ''}`, 'data-path': tr.path }, label, lane);
  }

  function startKeyDrag(e, tr, k, el, lane) {
    e.preventDefault();
    e.stopPropagation();
    el.setPointerCapture(e.pointerId);
    const x0 = e.clientX;
    let moved = false;
    select(tr.path, tr.keys.indexOf(k), false);
    drag = { tr, k };
    const move = (ev) => {
      if (!moved && Math.abs(ev.clientX - x0) < 3) return;
      moved = true;
      k.t = snap(laneT(lane, ev.clientX));
      el.style.left = `${k.t * 100}%`;
      tr.keys.sort((a, b) => a.t - b.t);
      sel.key = tr.keys.indexOf(k);
      store.emit({ path: 'tracks' });
    };
    const up = () => {
      el.removeEventListener('pointermove', move);
      el.removeEventListener('pointerup', up);
      el.removeEventListener('pointercancel', up);
      drag = null;
      if (moved) keys.changed();
      else {
        ui.seek?.(k.t);
        render();
      }
    };
    el.addEventListener('pointermove', move);
    el.addEventListener('pointerup', up);
    el.addEventListener('pointercancel', up);
  }

  function select(path, key, rerender = true) {
    sel = { path, key };
    if (rerender) render();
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
    if (kind === 'num') return numInput(value, onSet, { step: tr.step || 0.01, min: tr.min, max: tr.max });
    if (kind === 'color') {
      const ci = colorInput({ value, label: 'Key color', onInput: (v) => onSet(v, false), onChange: () => store.commit() });
      return ci.el;
    }
    if (kind === 'points') return h('span', { class: 'kfi-note' }, 'Shape: move the playhead to this key and edit it on the canvas.');
    return h('span', { class: 'kfi-note' }, String(value));
  }

  function renderInspector() {
    inspector.innerHTML = '';
    const tr = sel.path ? keys.find(sel.path) : null;
    if (!tr) {
      inspector.hidden = true;
      return;
    }
    inspector.hidden = false;
    const title = h('span', { class: 'kfi-title' }, `${tr.label || pathName(tr.path)} · ${pathGroup(store.state, tr.path)}`);
    const kind = kindOf(getPath(store.state, tr.path));
    const modes = [['keys', 'Keys', 'key'], ['wave', 'Wave', 'wave'], ['audio', 'Music', 'music']];
    const modeSeg = h('div', { class: 'segmented compact kfi-modes', role: 'group', 'aria-label': 'Animate with' },
      modes.map(([m, label, ic]) => h('button', {
        type: 'button', class: `seg-btn${tr.mode === m ? ' active' : ''}`, disabled: m !== 'keys' && kind !== 'num' && kind !== 'color',
        onclick: () => {
          sel = { path: tr.path, key: -1 };
          keys.setMode(tr.path, m);
        },
      }, icon(ic, 12), label)));
    if (tr.mode === 'audio' && tr.audio) {
      const a = tr.audio;
      const set = (k, v, commit = true) => {
        a[k] = v;
        keys.changed(commit);
      };
      const bandSel = h('select', { 'aria-label': 'Follows' }, AUDIO_BANDS.map((b) => h('option', { value: b.id, title: b.title }, b.label)));
      bandSel.value = a.band;
      bandSel.addEventListener('change', () => set('band', bandSel.value));
      inspector.append(title, modeSeg,
        field('Follows', h('div', { class: 'select-wrap' }, bandSel, icon('chevron', 14))),
        field('Quiet', valueEditor(tr, a.from, (v, c) => set('from', v, c))),
        field('Loud', valueEditor(tr, a.to, (v, c) => set('to', v, c))),
        h('span', { class: 'kfi-note' }, ui.audioActive?.() ? 'Listening. Play some music.' : 'Start the microphone or a music file in Motion → Music. Exports use the quiet value.'));
      return;
    }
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
      inspector.append(title, modeSeg, h('span', { class: 'kfi-note' }, `${tr.keys.length} key${tr.keys.length === 1 ? '' : 's'}. Click a key to edit it; double-click the lane to add one.`), loopField);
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
      h('button', {
        type: 'button', class: 'btn small ghost', title: 'Delete this key',
        onclick: () => {
          tr.keys.splice(i, 1);
          if (!tr.keys.length) store.state.tracks = store.state.tracks.filter((x) => x !== tr);
          sel = { path: tr.path, key: -1 };
          keys.changed();
        },
      }, icon('trash', 13), 'Delete key'));
  }

  // ---- "animate a setting" list, from the controls that registered themselves
  function fillAddList() {
    const state = store.state;
    const taken = new Set(state.tracks.map((t) => t.path));
    const groups = new Map();
    for (const [path, m] of keys.meta) {
      if (taken.has(path) || getPath(state, path) === undefined) continue;
      const kind = kindOf(getPath(state, path));
      if (kind !== 'num' && kind !== 'color') continue;
      const g = pathGroup(state, path);
      if (!groups.has(g)) groups.set(g, []);
      groups.get(g).push({ path, label: m.label || pathName(path) });
    }
    const prev = addSel.value;
    addSel.innerHTML = '';
    addSel.append(h('option', { value: '' }, 'Animate a setting…'));
    for (const [g, items] of groups) {
      addSel.append(h('optgroup', { label: g }, items.map((it) => h('option', { value: it.path }, it.label))));
    }
    addSel.value = [...addSel.options].some((o) => o.value === prev) ? prev : '';
    addKeysBtn.disabled = addWaveBtn.disabled = addAudioBtn.disabled = !addSel.value;
  }
  addSel.addEventListener('change', () => {
    addKeysBtn.disabled = addWaveBtn.disabled = addAudioBtn.disabled = !addSel.value;
  });
  addAudioBtn.addEventListener('click', () => {
    const path = addSel.value;
    if (!path) return;
    sel = { path, key: -1 };
    keys.addAudio(path);
    addSel.value = '';
    render();
  });
  addKeysBtn.addEventListener('click', () => {
    const path = addSel.value;
    if (!path) return;
    keys.toggle(path);
    sel = { path, key: 0 };
    addSel.value = '';
    render();
  });
  addWaveBtn.addEventListener('click', () => {
    const path = addSel.value;
    if (!path) return;
    sel = { path, key: -1 };
    keys.addWave(path);
    addSel.value = '';
    render();
  });

  function render() {
    const tracks = store.state.tracks;
    countEl.hidden = !tracks.length;
    countEl.textContent = tracks.length;
    if (!open) return;
    if (sel.path && !keys.find(sel.path)) sel = { path: null, key: -1 };
    renderRuler();
    rows.replaceChildren(...tracks.map(renderRow));
    empty.hidden = tracks.length > 0;
    clearBtn.disabled = !tracks.length;
    prevBtn.disabled = nextBtn.disabled = !tracks.some((t) => t.mode === 'keys' && t.keys.length);
    fillAddList();
    renderInspector();
  }

  panel.addEventListener('keydown', (e) => {
    if ((e.key === 'Delete' || e.key === 'Backspace') && !(e.target instanceof HTMLInputElement)) {
      const tr = sel.path && keys.find(sel.path);
      if (tr && tr.mode === 'keys' && tr.keys[sel.key]) {
        e.preventDefault();
        e.stopPropagation();
        tr.keys.splice(sel.key, 1);
        if (!tr.keys.length) store.state.tracks = store.state.tracks.filter((x) => x !== tr);
        sel.key = -1;
        keys.changed();
      }
    }
  });

  return {
    get open() {
      return open;
    },
    setOpen,
    toggle: () => setOpen(!open),
    sync() {
      if (drag) return;
      render();
    },
    /** Per frame: move the playhead and highlight keys under it. */
    tick(t, levels) {
      if (!open) return;
      playhead.style.left = `${t * 100}%`;
      if (levels) rows.querySelectorAll('.audio-meter').forEach((m) => m.style.setProperty('--lvl', (levels[m.dataset.band] || 0).toFixed(3)));
    },
  };
}
