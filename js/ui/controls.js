// Bound form controls. Each factory returns { el, sync(state) } and is wired to a store path.

import { h, icon, newBadge, setHidden, setText, setVar } from './dom.js';
import { getPath, defaultState } from '../state.js';
import { isHex, normalizeHex } from '../color.js';

const DEFAULTS = defaultState();

/** Paths may be strings or functions (for controls bound to the selected layer). */
const resolve = (path) => (typeof path === 'function' ? path() : path);

const KEY_TITLES = {
  none: 'Animate: add a keyframe at the current time (right-click for a wave)',
  track: 'Animated. Click to add a keyframe here (right-click for options)',
  key: 'Keyframe at this time. Click to remove it (right-click for options)',
  wave: 'Animated by a wave. Click to edit it',
  off: 'Animation muted. Right-click for options',
};

/** Keyframe diamond for a control. Click: add/remove a key here; right-click or long-press: menu. */
export function keyButton(store, path, meta) {
  const b = h('button', { type: 'button', class: 'key-btn', 'data-state': 'none', 'aria-label': 'Keyframe' }, icon('key', 11));
  const openMenu = () => store.keys?.menu(b, path(), meta());
  let pressTimer = null;
  let longPressed = false;
  b.addEventListener('pointerdown', (e) => {
    longPressed = false;
    if (e.pointerType !== 'mouse') {
      pressTimer = setTimeout(() => {
        longPressed = true;
        openMenu();
      }, 500);
    }
  });
  const cancel = () => clearTimeout(pressTimer);
  b.addEventListener('pointerup', cancel);
  b.addEventListener('pointerleave', cancel);
  b.addEventListener('click', (e) => {
    e.preventDefault();
    if (longPressed) return;
    if (e.altKey || e.shiftKey) openMenu();
    else store.keys?.toggle(path(), meta());
  });
  b.addEventListener('contextmenu', (e) => {
    e.preventDefault();
    openMenu();
  });
  return {
    el: b,
    sync() {
      const st = store.keys?.status(path()) || 'none';
      if (b.dataset.state !== st) {
        b.dataset.state = st;
        b.title = KEY_TITLES[st];
      }
      return st;
    },
  };
}

const MANY_TITLES = {
  none: 'Animate these colors: keyframe them all at the current time',
  track: 'Animated. Click to keyframe them all here too',
  key: 'Keyframed at this time. Click to remove these keyframes',
};

/**
 * A title with one ◆ for every color of the design (the Colors section, the palettes): one click
 * keyframes them all at the playhead. Once they are keyframed, a palette applied at another
 * moment animates the whole scene from one look to the other.
 */
export function keyAllColors(store, text, { hint } = {}) {
  const kb = keyButtonMany(store, () => store.keys?.colorPaths() || [], () => ({ label: 'All colors', hint: 'All the colors are keyframed here. Move the playhead and pick a palette (or change any color): the whole scene animates to it.' }));
  kb.el.classList.add('key-all');
  const el = h('div', { class: 'subhead subhead-key', title: hint || '' }, h('span', null, text), kb.el);
  return { el, sync: () => kb.sync() };
}

/**
 * Keyframe diamond for several paths at once: all of a design's colors (Color variations), or a
 * color shown once for several paths. Click: key them all here, or remove their keys here.
 */
export function keyButtonMany(store, paths, meta) {
  const b = h('button', { type: 'button', class: 'key-btn', 'data-state': 'none', 'aria-label': 'Keyframe these colors' }, icon('key', 11));
  b.addEventListener('click', (e) => {
    e.preventDefault();
    store.keys?.toggleMany(paths(), meta());
  });
  b.addEventListener('contextmenu', (e) => {
    e.preventDefault();
    const ps = paths();
    if (ps.length) store.keys?.menu(b, ps[0], meta());
  });
  return {
    el: b,
    sync() {
      const st = store.keys?.statusMany(paths()) || 'none';
      if (b.dataset.state !== st) {
        b.dataset.state = st;
        b.title = MANY_TITLES[st] || MANY_TITLES.track;
      }
      return st;
    },
  };
}

function decimals(step) {
  const s = String(step);
  return s.includes('.') ? s.split('.')[1].length : 0;
}

/**
 * How far past its usual range a slider goes: a value a preset (or you) set beyond it is never cut
 * back, and the slider grows to hold it with room to go on. Ranges that start at 0 or above don't
 * go below 0 by typing; others may go 4 spans past either end.
 */
export function sliderLimits(min, max) {
  const span = max - min;
  return { lo: min >= 0 ? Math.min(min, 0) : min - span * 4, hi: max + span * 4 };
}

/**
 * Whether a finger or the mouse is holding this slider's thumb. While held, the thumb stays under
 * it; once let go, `release` shows the value again, even though the slider keeps the focus (so
 * Ctrl+Z, undo, moves the thumb back too).
 */
function holdWatch(range, release) {
  let held = false;
  range.addEventListener('pointerdown', () => (held = true));
  const done = () => {
    if (!held) return;
    held = false;
    release();
  };
  for (const ev of ['pointerup', 'pointercancel', 'lostpointercapture', 'blur']) range.addEventListener(ev, done);
  return () => held;
}

export function slider(store, { path: rawPath, label, min, max, step = 0.01, unit = '', format, hint, when, integer, def: defValue, center }) {
  const path = () => resolve(rawPath);
  const dec = decimals(step);
  const fmt = format || ((v) => Number(v).toFixed(dec));
  const range = h('input', { type: 'range', min, max, step, 'aria-label': label });
  // A slider that goes both ways (-1 to 1, -180° to 180°) fills from its middle, where nothing
  // changes, toward the thumb; `center` sets that point for others (Saturation's 1).
  const mid = center ?? (min < 0 && max > 0 && min === -max ? 0 : undefined);
  if (mid !== undefined) range.classList.add('from-mid');
  const num = h('input', { type: 'text', class: 'ctl-num', inputmode: 'decimal', spellcheck: 'false', 'aria-label': `${label} value` });
  const lab = h('label', { class: 'ctl-label', title: hint ? `${hint}\nDouble-click to reset` : 'Double-click to reset' }, label);
  const limits = sliderLimits(min, max);
  // The slider's range now: the usual one, grown to hold a value beyond it (half as far again).
  let lo = min;
  let hi = max;
  const snap = (v) => Math.round(v / step) * step;
  const fit = (v) => {
    hi = v > max ? Math.min(limits.hi, snap(v + Math.max(v - min, max - min) * 0.5)) : max;
    lo = v < min ? Math.max(limits.lo, snap(min >= 0 ? v * 0.5 : v - (max - min) * 0.5)) : min;
    if (range.min !== String(lo)) range.min = String(lo);
    if (range.max !== String(hi)) range.max = String(hi);
  };
  // Keyframes keep the usual range (their wave sizes come from it); their values may go past it too.
  const keyMeta = () => ({ label, min, max, step, unit });
  const kb = keyButton(store, path, keyMeta);
  if (typeof rawPath === 'string') store.keys?.register(rawPath, keyMeta());
  const row = h('div', { class: 'ctl ctl-slider' },
    h('div', { class: 'ctl-head' }, lab, kb.el, h('span', { class: 'ctl-value' }, num, unit ? h('span', { class: 'ctl-unit' }, unit) : null)),
    range);

  const clampV = (v) => {
    const n = Math.min(limits.hi, Math.max(Math.min(lo, limits.lo), v));
    return integer ? Math.round(n) : n;
  };
  range.addEventListener('input', () => store.set(path(), clampV(parseFloat(range.value)), { commit: false }));
  range.addEventListener('change', () => store.commit());
  const held = holdWatch(range, () => sync(store.state));
  const applyNum = () => {
    const v = parseFloat(num.value);
    if (Number.isFinite(v)) store.set(path(), clampV(v));
    else sync(store.state);
  };
  num.addEventListener('change', applyNum);
  num.addEventListener('keydown', (e) => {
    if (e.key === 'Enter') { applyNum(); num.blur(); }
    if (e.key === 'ArrowUp' || e.key === 'ArrowDown') {
      e.preventDefault();
      const cur = getPath(store.view(), path());
      const mult = e.shiftKey ? 10 : 1;
      store.set(path(), clampV(cur + (e.key === 'ArrowUp' ? 1 : -1) * step * mult));
    }
  });
  lab.addEventListener('dblclick', () => {
    const def = typeof defValue === 'function' ? defValue() : defValue !== undefined ? defValue : getPath(DEFAULTS, path());
    if (def !== undefined) store.set(path(), def);
  });

  // What the slider shows: the value, and where its thumb ended up (rounded to its step).
  let shownV;
  let shownAt;
  function sync(state) {
    const v = getPath(state, path());
    if (v === undefined) return;
    if (typeof rawPath === 'function') store.keys?.register(path(), keyMeta());
    row.classList.toggle('animated', kb.sync() !== 'none');
    const text = fmt(v);
    if (document.activeElement !== num && num.value !== text) num.value = text;
    // Already there: nothing to move (every slider is asked, many times a second, while a design plays).
    if (v === shownV && range.value === shownAt) return;
    // Not while it is being dragged: the thumb stays under the finger.
    if (!held()) {
      fit(v);
      range.value = v;
      shownV = v;
      shownAt = range.value;
    } else shownV = undefined;
    const pct = ((Math.min(hi, Math.max(lo, v)) - lo) / (hi - lo || 1)) * 100;
    setVar(range, '--p', `${pct}%`);
    if (mid !== undefined) setVar(range, '--z', `${((Math.min(hi, Math.max(lo, mid)) - lo) / (hi - lo || 1)) * 100}%`);
  }
  return { el: row, sync, when };
}

/**
 * Motion speed. Every motion is a whole number of cycles per loop, so speed is the loop length
 * turned around: slower stretches the loop (and videos get longer), which keeps it seamless.
 * 1× is a 12-second loop.
 */
export function speedSlider(store, { when } = {}) {
  const BASE = 12;
  const min = 0.2;
  const max = 3;
  const hint = 'Slower makes the loop (and your videos) longer, so it stays seamless';
  const range = h('input', { type: 'range', min, max, step: 0.05, 'aria-label': 'Speed' });
  const num = h('input', { type: 'text', class: 'ctl-num', inputmode: 'decimal', spellcheck: 'false', 'aria-label': 'Speed value' });
  const lab = h('label', { class: 'ctl-label', title: `${hint}\nDouble-click to reset` }, 'Speed');
  const row = h('div', { class: 'ctl ctl-slider' },
    h('div', { class: 'ctl-head' }, lab, h('span', { class: 'ctl-value' }, num, h('span', { class: 'ctl-unit' }, '×'))),
    range);
  const toDuration = (v) => Math.round(Math.min(60, Math.max(2, BASE / Math.min(max, Math.max(min, v)))) * 10) / 10;
  range.addEventListener('input', () => store.set('anim.duration', toDuration(parseFloat(range.value)), { commit: false }));
  range.addEventListener('change', () => store.commit());
  num.addEventListener('change', () => {
    const v = parseFloat(num.value);
    if (Number.isFinite(v) && v > 0) store.set('anim.duration', toDuration(v));
    else sync(store.state);
  });
  num.addEventListener('keydown', (e) => e.key === 'Enter' && num.blur());
  lab.addEventListener('dblclick', () => store.set('anim.duration', BASE));
  const held = holdWatch(range, () => sync(store.state));
  let shownV;
  let shownAt;
  function sync(state) {
    const v = BASE / (state.anim.duration || BASE);
    if (v === shownV && range.value === shownAt) return;
    if (!held()) {
      range.value = v;
      shownV = v;
      shownAt = range.value;
    } else shownV = undefined;
    if (document.activeElement !== num) num.value = v.toFixed(2);
    setVar(range, '--p', `${((Math.min(max, Math.max(min, v)) - min) / (max - min)) * 100}%`);
  }
  return { el: row, sync, when };
}

/** A box for words on the design (titles, names, dates), bound to a path. */
export function textField(store, { path: rawPath, label, when, rows = 1, max = 300 }) {
  const path = () => resolve(rawPath);
  const area = h('textarea', { class: 'text-content', rows, maxlength: max, spellcheck: 'false', 'aria-label': label });
  area.addEventListener('input', () => store.set(path(), area.value, { commit: false }));
  area.addEventListener('change', () => store.commit());
  const row = h('div', { class: 'ctl' }, label ? h('label', { class: 'ctl-label' }, label) : null, area);
  return {
    el: row,
    when,
    sync(state) {
      const v = getPath(state, path()) ?? '';
      if (document.activeElement !== area && area.value !== v) area.value = v;
    },
  };
}

export function select(store, { path: rawPath, label, options, when, hint, onChange }) {
  const path = rawPath ? () => resolve(rawPath) : null;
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
    else store.set(path(), sel.value);
  });
  const row = h('div', { class: 'ctl ctl-inline' },
    h('label', { class: 'ctl-label', title: hint || '' }, label),
    h('div', { class: 'select-wrap' }, sel, icon('chevron', 14)));
  return {
    el: row,
    when,
    select: sel,
    sync(state) {
      if (!path || document.activeElement === sel) return;
      const v = getPath(state, path());
      if (sel.value !== String(v)) sel.value = v;
    },
  };
}

export function segmented(store, { path: rawPath, label, options, when, hint }) {
  const path = () => resolve(rawPath);
  const btns = options.map((o) =>
    h('button', { type: 'button', class: 'seg-btn', 'data-v': o.value, title: o.title || o.label, onclick: () => store.set(path(), o.value) },
      o.icon ? icon(o.icon, 14) : null, o.label));
  const row = h('div', { class: 'ctl ctl-seg' },
    label ? h('label', { class: 'ctl-label', title: hint || '' }, label) : null,
    // Many options, or long labels, wrap onto two rows instead of squeezing together.
    h('div', { class: options.length > 5 || options.reduce((n, o) => n + (o.label ? String(o.label).length : 0), 0) > 30 ? 'segmented wrap' : 'segmented' }, btns));
  return {
    el: row,
    when,
    sync(state) {
      const v = getPath(state, path());
      btns.forEach((b, i) => b.classList.toggle('active', options[i].value === v));
    },
  };
}

export function toggle(store, { path: rawPath, label, when, hint }) {
  const path = () => resolve(rawPath);
  const input = h('input', { type: 'checkbox', role: 'switch' });
  input.addEventListener('change', () => store.set(path(), input.checked));
  const row = h('label', { class: 'ctl ctl-inline ctl-toggle', title: hint || '' },
    h('span', { class: 'ctl-label' }, label), h('span', { class: 'switch' }, input, h('span', { class: 'switch-knob' })));
  return {
    el: row,
    when,
    sync(state) {
      const on = !!getPath(state, path());
      if (input.checked !== on) input.checked = on;
    },
  };
}

// The color input whose browser picker is open. While the preview plays, the panels keep showing
// the animated values; they leave this one alone, or they would undo the color being picked (on
// iPhone the picker stays open over the page). It counts as closed after its change event or the
// next tap anywhere else.
let openPicker = null;
if (typeof document !== 'undefined') {
  document.addEventListener('pointerdown', (e) => {
    if (openPicker && e.target !== openPicker) openPicker = null;
  }, true);
}

/**
 * A color swatch (the browser's picker) with a hex field. `onOpen` runs when the picker opens or
 * the field is focused, before any change.
 */
export function colorInput({ value, onInput, onChange, onOpen, label }) {
  const picker = h('input', { type: 'color', value, 'aria-label': label || 'Color' });
  const swatch = h('span', { class: 'swatch' }, picker);
  const text = h('input', { type: 'text', class: 'hex-input', value, spellcheck: 'false', maxlength: 7, 'aria-label': `${label || 'Color'} hex` });
  let sent = value;
  let shown;
  let shownAt;
  const send = (v) => {
    sent = v;
    onInput?.(v);
  };
  picker.addEventListener('click', () => {
    openPicker = picker;
    onOpen?.();
  });
  picker.addEventListener('input', () => {
    text.value = picker.value;
    swatch.style.background = picker.value;
    send(picker.value);
  });
  picker.addEventListener('change', () => {
    if (openPicker === picker) openPicker = null;
    // Some browsers only report the color when the picker closes.
    if (picker.value !== sent) {
      text.value = picker.value;
      swatch.style.background = picker.value;
      send(picker.value);
    }
    onChange?.(picker.value);
  });
  text.addEventListener('focus', () => onOpen?.());
  const applyText = () => {
    if (isHex(text.value)) {
      const v = normalizeHex(text.value);
      picker.value = v;
      swatch.style.background = v;
      send(v);
      onChange?.(v);
    }
  };
  text.addEventListener('change', applyText);
  text.addEventListener('keydown', (e) => e.key === 'Enter' && (applyText(), text.blur()));
  const el = h('div', { class: 'color-input' }, swatch, text);
  return {
    el,
    set(v) {
      if (openPicker === picker) return;
      if (document.activeElement !== text && text.value !== v) text.value = v;
      if (v === shown && picker.value === shownAt) return;
      picker.value = v;
      swatch.style.background = v;
      sent = v;
      shown = v;
      shownAt = picker.value;
    },
  };
}

export function color(store, { path: rawPath, label, when }) {
  const path = () => resolve(rawPath);
  const ci = colorInput({
    value: getPath(store.state, path()) || '#ffffff',
    label,
    onInput: (v) => store.set(path(), v, { commit: false }),
    onChange: () => store.commit(),
    onOpen: () => store.keys?.hold([path()]),
  });
  const kb = keyButton(store, path, () => ({ label }));
  if (typeof rawPath === 'string') store.keys?.register(rawPath, { label });
  const row = h('div', { class: 'ctl ctl-inline ctl-color' }, h('label', { class: 'ctl-label' }, label), kb.el, ci.el);
  return {
    el: row,
    when,
    sync: (state) => {
      const v = getPath(state, path());
      if (typeof rawPath === 'function') store.keys?.register(path(), { label });
      row.classList.toggle('animated', kb.sync() !== 'none');
      if (v) ci.set(v);
    },
  };
}

/**
 * Visual choice grid (buttons with a glyph and a label). `options`: [{ value, label, glyph, title }].
 */
export function choices(store, { path: rawPath, label, options, when, columns = 4, onPick }) {
  const path = () => resolve(rawPath);
  const btns = options.map((o) =>
    h('button', {
      type: 'button', class: 'choice-btn', title: o.title || o.label,
      onclick: () => (onPick ? onPick(o.value) : store.set(path(), o.value)),
    }, h('span', { class: `choice-glyph ${o.glyph || ''}` }, o.char || ''), h('span', { class: 'choice-label' }, o.label)));
  const grid = h('div', { class: 'choice-grid', style: { gridTemplateColumns: `repeat(${columns}, minmax(0, 1fr))` } }, btns);
  const row = h('div', { class: 'ctl ctl-seg' }, label ? h('label', { class: 'ctl-label' }, label) : null, grid);
  return {
    el: row,
    when,
    sync(state) {
      const v = getPath(state, path());
      btns.forEach((b, i) => b.classList.toggle('active', options[i].value === v));
    },
  };
}

export function button(labelText, { onClick, iconName, when, variant = '' } = {}) {
  const b = h('button', { type: 'button', class: `btn small wide-btn ${variant}`, onclick: onClick }, iconName ? icon(iconName, 15) : null, labelText);
  return { el: h('div', { class: 'ctl' }, b), when, sync() {} };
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
export function section({ id, title, items, open = true, badge, hint, fresh = false }) {
  const saved = (() => {
    try {
      return localStorage.getItem(`backdrop:sec:${id}`);
    } catch {
      return null;
    }
  })();
  const isOpen = saved == null ? open : saved === '1';
  const body = h('div', { class: 'section-body' }, items.map((c) => c.el));
  const badgeEl = h('span', { class: 'section-badge', hidden: true });
  const head = h('button', { type: 'button', class: 'section-head', 'aria-expanded': String(isOpen), title: hint || '' },
    h('span', { class: 'section-title' }, title),
    fresh ? newBadge() : null,
    badgeEl,
    icon('chevron', 14));
  const el = h('section', { class: `section${isOpen ? ' open' : ''}`, 'data-id': id }, head, body);
  const setOpen = (now) => {
    el.classList.toggle('open', now);
    head.setAttribute('aria-expanded', String(now));
    try {
      localStorage.setItem(`backdrop:sec:${id}`, now ? '1' : '0');
    } catch {
      /* storage unavailable */
    }
  };
  head.addEventListener('click', () => setOpen(!el.classList.contains('open')));
  const controls = [...items];
  if (badge) {
    controls.push({
      el: badgeEl,
      sync(state) {
        const text = badge(state);
        setHidden(badgeEl, !text);
        setText(badgeEl, text || '');
        badgeEl.classList.toggle('on', !!text && text !== 'Off');
      },
    });
  }
  return { el, controls, id, title, open: () => setOpen(true) };
}
