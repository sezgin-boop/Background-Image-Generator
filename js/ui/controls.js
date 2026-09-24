// Bound form controls. Each factory returns { el, sync(state) } and is wired to a store path.

import { h, icon } from './dom.js';
import { getPath, defaultState } from '../state.js';
import { isHex, normalizeHex } from '../color.js';

const DEFAULTS = defaultState();

function decimals(step) {
  const s = String(step);
  return s.includes('.') ? s.split('.')[1].length : 0;
}

export function slider(store, { path, label, min, max, step = 0.01, unit = '', format, hint, when, integer }) {
  const dec = decimals(step);
  const fmt = format || ((v) => Number(v).toFixed(dec));
  const range = h('input', { type: 'range', min, max, step, 'aria-label': label });
  const num = h('input', { type: 'text', class: 'ctl-num', inputmode: 'decimal', spellcheck: 'false', 'aria-label': `${label} value` });
  const lab = h('label', { class: 'ctl-label', title: hint ? `${hint}\nDouble-click to reset` : 'Double-click to reset' }, label);
  const row = h('div', { class: 'ctl ctl-slider' },
    h('div', { class: 'ctl-head' }, lab, h('span', { class: 'ctl-value' }, num, unit ? h('span', { class: 'ctl-unit' }, unit) : null)),
    range);

  const clampV = (v) => {
    const n = Math.min(max, Math.max(min, v));
    return integer ? Math.round(n) : n;
  };
  range.addEventListener('input', () => store.set(path, clampV(parseFloat(range.value)), { commit: false }));
  range.addEventListener('change', () => store.commit());
  const applyNum = () => {
    const v = parseFloat(num.value);
    if (Number.isFinite(v)) store.set(path, clampV(v));
    else sync(store.state);
  };
  num.addEventListener('change', applyNum);
  num.addEventListener('keydown', (e) => {
    if (e.key === 'Enter') { applyNum(); num.blur(); }
    if (e.key === 'ArrowUp' || e.key === 'ArrowDown') {
      e.preventDefault();
      const cur = getPath(store.state, path);
      const mult = e.shiftKey ? 10 : 1;
      store.set(path, clampV(cur + (e.key === 'ArrowUp' ? 1 : -1) * step * mult));
    }
  });
  lab.addEventListener('dblclick', () => {
    const def = getPath(DEFAULTS, path);
    if (def !== undefined) store.set(path, def);
  });

  function sync(state) {
    const v = getPath(state, path);
    if (document.activeElement !== range) range.value = v;
    if (document.activeElement !== num) num.value = fmt(v);
    const pct = ((Math.min(max, Math.max(min, v)) - min) / (max - min)) * 100;
    range.style.setProperty('--p', `${pct}%`);
  }
  return { el: row, sync, when };
}

export function select(store, { path, label, options, when, hint, onChange }) {
  const sel = h('select', { 'aria-label': label });
  const fill = (opts) => {
    sel.innerHTML = '';
    for (const o of opts) {
      if (o.group) {
        const g = h('optgroup', { label: o.group });
        o.items.forEach((it) => g.append(h('option', { value: it.id ?? it.value }, it.label)));
        sel.append(g);
      } else sel.append(h('option', { value: o.value ?? o.id }, o.label));
    }
  };
  fill(options);
  sel.addEventListener('change', () => {
    if (onChange) onChange(sel.value);
    else store.set(path, sel.value);
  });
  const row = h('div', { class: 'ctl ctl-inline' },
    h('label', { class: 'ctl-label', title: hint || '' }, label),
    h('div', { class: 'select-wrap' }, sel, icon('chevron', 14)));
  return {
    el: row,
    when,
    select: sel,
    sync(state) {
      if (path && document.activeElement !== sel) sel.value = getPath(state, path);
    },
  };
}

export function segmented(store, { path, label, options, when, hint }) {
  const btns = options.map((o) =>
    h('button', { type: 'button', class: 'seg-btn', 'data-v': o.value, title: o.title || o.label, onclick: () => store.set(path, o.value) },
      o.icon ? icon(o.icon, 14) : null, o.label));
  const row = h('div', { class: 'ctl ctl-seg' },
    label ? h('label', { class: 'ctl-label', title: hint || '' }, label) : null,
    h('div', { class: 'segmented' }, btns));
  return {
    el: row,
    when,
    sync(state) {
      const v = getPath(state, path);
      btns.forEach((b, i) => b.classList.toggle('active', options[i].value === v));
    },
  };
}

export function toggle(store, { path, label, when, hint }) {
  const input = h('input', { type: 'checkbox', role: 'switch' });
  input.addEventListener('change', () => store.set(path, input.checked));
  const row = h('label', { class: 'ctl ctl-inline ctl-toggle', title: hint || '' },
    h('span', { class: 'ctl-label' }, label), h('span', { class: 'switch' }, input, h('span', { class: 'switch-knob' })));
  return {
    el: row,
    when,
    sync(state) {
      input.checked = !!getPath(state, path);
    },
  };
}

export function colorInput({ value, onInput, onChange, label }) {
  const picker = h('input', { type: 'color', value, 'aria-label': label || 'Color' });
  const swatch = h('span', { class: 'swatch' }, picker);
  const text = h('input', { type: 'text', class: 'hex-input', value, spellcheck: 'false', maxlength: 7, 'aria-label': `${label || 'Color'} hex` });
  picker.addEventListener('input', () => {
    text.value = picker.value;
    swatch.style.background = picker.value;
    onInput?.(picker.value);
  });
  picker.addEventListener('change', () => onChange?.(picker.value));
  const applyText = () => {
    if (isHex(text.value)) {
      const v = normalizeHex(text.value);
      picker.value = v;
      swatch.style.background = v;
      onInput?.(v);
      onChange?.(v);
    }
  };
  text.addEventListener('change', applyText);
  text.addEventListener('keydown', (e) => e.key === 'Enter' && (applyText(), text.blur()));
  const el = h('div', { class: 'color-input' }, swatch, text);
  return {
    el,
    set(v) {
      if (document.activeElement !== text) text.value = v;
      picker.value = v;
      swatch.style.background = v;
    },
  };
}

export function color(store, { path, label, when }) {
  const ci = colorInput({
    value: getPath(store.state, path),
    label,
    onInput: (v) => store.set(path, v, { commit: false }),
    onChange: () => store.commit(),
  });
  const row = h('div', { class: 'ctl ctl-inline' }, h('label', { class: 'ctl-label' }, label), ci.el);
  return { el: row, when, sync: (state) => ci.set(getPath(state, path)) };
}

export function subhead(text, { when, hint } = {}) {
  return { el: h('div', { class: 'subhead', title: hint || '' }, text), when, sync() {} };
}

export function note(text, { when } = {}) {
  return { el: h('p', { class: 'note' }, text), when, sync() {} };
}

export function custom(el, { sync, when } = {}) {
  return { el, sync: sync || (() => {}), when };
}

/**
 * Collapsible panel section. `items` are control objects; returns { el, controls }.
 */
export function section({ id, title, items, open = true, badge }) {
  const saved = (() => {
    try {
      return localStorage.getItem(`backdrop:sec:${id}`);
    } catch {
      return null;
    }
  })();
  const isOpen = saved == null ? open : saved === '1';
  const body = h('div', { class: 'section-body' }, items.map((c) => c.el));
  const head = h('button', { type: 'button', class: 'section-head', 'aria-expanded': String(isOpen) },
    h('span', { class: 'section-title' }, title),
    badge ? h('span', { class: 'section-badge' }, badge) : null,
    icon('chevron', 14));
  const el = h('section', { class: `section${isOpen ? ' open' : ''}`, 'data-id': id }, head, body);
  head.addEventListener('click', () => {
    const now = !el.classList.contains('open');
    el.classList.toggle('open', now);
    head.setAttribute('aria-expanded', String(now));
    try {
      localStorage.setItem(`backdrop:sec:${id}`, now ? '1' : '0');
    } catch {
      /* storage unavailable */
    }
  });
  return { el, controls: items };
}
