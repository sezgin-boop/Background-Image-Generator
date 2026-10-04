// Gradient bar with draggable color stops, stop inspector and palette tools.

import { h, icon } from './dom.js';
import { colorInput, keyButton } from './controls.js';
import { remapTracks } from '../keyframes.js';
import { lutToCss, sampleLut, HARMONIES, harmonyPalette, hexToOklch } from '../color.js';
import { randomizeColors } from '../random.js';

const MAX_STOPS = 16;

export function gradientEditor(store, ui, getLut) {
  const bar = h('div', { class: 'grad-bar', title: 'Click to add a color stop' });
  const track = h('div', { class: 'grad-stops' });
  const wrap = h('div', { class: 'grad-editor' }, bar, track);

  const ci = colorInput({
    value: '#ffffff',
    label: 'Stop color',
    onInput: (v) => {
      const st = store.state.gradient.stops[ui.selectedStop];
      if (st) store.set(`gradient.stops.${ui.selectedStop}.color`, v, { commit: false });
    },
    onChange: () => store.commit(),
    onOpen: () => store.keys?.hold([`gradient.stops.${ui.selectedStop}.color`]),
  });
  const posInput = h('input', { type: 'text', class: 'ctl-num pos-num', inputmode: 'decimal', 'aria-label': 'Stop position' });
  posInput.addEventListener('change', () => {
    const v = parseFloat(posInput.value);
    if (Number.isFinite(v)) {
      store.set(`gradient.stops.${ui.selectedStop}.pos`, Math.min(1, Math.max(0, v / 100)));
    }
  });
  const delBtn = h('button', { type: 'button', class: 'icon-btn', title: 'Delete stop (Del)', onclick: () => removeStop(ui.selectedStop) }, icon('trash', 15));
  // Keyframe buttons for the selected stop's color and position.
  const keyColor = keyButton(store, () => `gradient.stops.${ui.selectedStop}.color`, () => ({ label: 'Color' }));
  const keyPos = keyButton(store, () => `gradient.stops.${ui.selectedStop}.pos`, () => ({ label: 'Position', min: 0, max: 1, step: 0.001 }));
  const inspector = h('div', { class: 'stop-inspector' },
    keyColor.el,
    ci.el,
    keyPos.el,
    h('span', { class: 'pos-wrap' }, posInput, h('span', { class: 'ctl-unit' }, '%')),
    delBtn);

  // Changes to all the stops at once: animated colors and positions become keys at the playhead.
  const keyed = (fn) => (store.keys?.applyMany ?? store.update.bind(store))(fn, { path: 'gradient.stops' });
  const harmonySel = h('select', { 'aria-label': 'Harmony' }, HARMONIES.map((o) => h('option', { value: o.id }, o.label)));
  const tools = h('div', { class: 'grad-tools' },
    h('div', { class: 'select-wrap grow' }, harmonySel, icon('chevron', 14)),
    h('button', {
      type: 'button', class: 'btn small', title: 'Generate a palette from the selected stop color using this harmony',
      onclick: () => {
        const base = store.state.gradient.stops[ui.selectedStop]?.color || '#7c5cff';
        const [, , hue] = hexToOklch(base);
        const n = store.state.gradient.stops.length;
        const colors = harmonyPalette(harmonySel.value, hue, n);
        keyed((s) => {
          [...s.gradient.stops].sort((a, b) => a.pos - b.pos).forEach((st, i) => (st.color = colors[i]));
        });
      },
    }, 'Apply'),
    h('button', { type: 'button', class: 'icon-btn', title: 'Random palette from this harmony', onclick: () => keyed((s) => randomizeColors(s, harmonySel.value)) }, icon('dice', 15)),
    h('button', { type: 'button', class: 'icon-btn', title: 'Reverse gradient', onclick: () => keyed((s) => s.gradient.stops.forEach((st) => (st.pos = 1 - st.pos))) }, icon('reverse', 15)),
    h('button', {
      type: 'button', class: 'icon-btn', title: 'Distribute stops evenly',
      onclick: () => keyed((s) => {
        const sorted = [...s.gradient.stops].sort((a, b) => a.pos - b.pos);
        sorted.forEach((st, i) => (st.pos = i / (sorted.length - 1)));
      }),
    }, icon('distribute', 15)));

  const root = h('div', { class: 'ctl ctl-gradient' }, wrap, inspector, tools);

  function addStopAt(pos) {
    const stops = store.state.gradient.stops;
    if (stops.length >= MAX_STOPS) return;
    const color = sampleLut(getLut(), pos);
    store.update((s) => {
      s.gradient.stops.push({ pos, color, x: 0.2 + Math.random() * 0.6, y: 0.2 + Math.random() * 0.6 });
    }, { path: 'gradient.stops' });
    ui.select(store.state.gradient.stops.length - 1);
  }

  function removeStop(i) {
    if (store.state.gradient.stops.length <= 2) return;
    store.update((s) => {
      s.gradient.stops.splice(i, 1);
      remapTracks(s, 'gradient.stops', (j) => (j === i ? -1 : j > i ? j - 1 : j));
    }, { path: 'gradient.stops' });
    ui.select(Math.max(0, Math.min(i, store.state.gradient.stops.length - 1)));
  }
  ui.removeSelectedStop = () => removeStop(ui.selectedStop);

  bar.addEventListener('pointerdown', (e) => {
    const r = bar.getBoundingClientRect();
    addStopAt(Math.min(1, Math.max(0, (e.clientX - r.left) / r.width)));
  });

  let handles = [];
  function buildHandles(state) {
    const stops = state.gradient.stops;
    if (handles.length !== stops.length) {
      track.innerHTML = '';
      handles = stops.map((_, i) => {
        const el = h('button', { type: 'button', class: 'stop-handle', 'aria-label': `Color stop ${i + 1}` }, h('span', { class: 'stop-fill' }));
        el.addEventListener('pointerdown', (e) => startDrag(e, i));
        el.addEventListener('dblclick', () => removeStop(i));
        track.append(el);
        return el;
      });
    }
    stops.forEach((st, i) => {
      const el = handles[i];
      el.style.left = `${st.pos * 100}%`;
      el.firstChild.style.background = st.color;
      el.classList.toggle('active', i === ui.selectedStop);
    });
  }

  function startDrag(e, i) {
    e.preventDefault();
    e.stopPropagation();
    ui.select(i);
    const el = handles[i];
    el.setPointerCapture(e.pointerId);
    const r = track.getBoundingClientRect();
    let removing = false;
    const move = (ev) => {
      const pos = Math.min(1, Math.max(0, (ev.clientX - r.left) / r.width));
      removing = store.state.gradient.stops.length > 2 && Math.abs(ev.clientY - (r.top + r.height / 2)) > 42;
      el.classList.toggle('removing', removing);
      store.set(`gradient.stops.${i}.pos`, Math.round(pos * 1000) / 1000, { commit: false });
    };
    const up = () => {
      el.removeEventListener('pointermove', move);
      el.removeEventListener('pointerup', up);
      el.removeEventListener('pointercancel', up);
      el.classList.remove('removing');
      if (removing) removeStop(i);
      else store.commit();
    };
    el.addEventListener('pointermove', move);
    el.addEventListener('pointerup', up);
    el.addEventListener('pointercancel', up);
  }

  function sync(state) {
    if (ui.selectedStop >= state.gradient.stops.length) ui.selectedStop = 0;
    bar.style.background = lutToCss(getLut(), 32);
    buildHandles(state);
    const st = state.gradient.stops[ui.selectedStop];
    keyColor.sync();
    keyPos.sync();
    if (st) {
      ci.set(st.color);
      if (document.activeElement !== posInput) posInput.value = (st.pos * 100).toFixed(1);
    }
    delBtn.disabled = state.gradient.stops.length <= 2;
  }

  return { el: root, sync };
}
