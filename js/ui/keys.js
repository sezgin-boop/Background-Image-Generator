// Keyframe controller: turns edits into keys at the current time, and answers "what does this
// setting look like right now" for the panels, handles and on-canvas editors.

import { h, icon, toast } from './dom.js';
import { animate, trackValue, kindOf, keyablePath, waveShape, pathSeed, MAX_TRACKS, MAX_KEYS } from '../keyframes.js';
import { getPath } from '../state.js';
import { hexToOklch, oklchToHex } from '../color.js';
import { TYPE_LABEL } from './objects.js';
import { SHAPE_LABEL } from './shapes-panel.js';

const clone = (v) => (Array.isArray(v) ? v.map((p) => (Array.isArray(p) ? [...p] : p)) : v);

const GROUPS = {
  shape: 'Shape', distort: 'Distort', glass: 'Glass', effects: 'Light & grain', adjust: 'Color grading',
  dots: 'Dots', glitter: 'Glitter', gradient: 'Colors',
};
const SHAPE_NAMES = { curveX: 'X curve', curveY: 'Y curve', tone: 'Tone curve', cx: 'Focus X', cy: 'Focus Y' };

const humanize = (k) => k.replace(/([A-Z])/g, ' $1').replace(/^./, (c) => c.toUpperCase());

/** Where a path lives, for labels: "Sun 2", "Color stop 3", "Warp"... */
export function pathGroup(state, path) {
  const p = path.split('.');
  if (p[0] === 'elements') {
    const el = state.elements[+p[1]];
    return `${TYPE_LABEL[el?.type] || 'Object'} ${+p[1] + 1}`;
  }
  if (p[0] === 'gradient' && p[1] === 'stops') return `Color stop ${+p[2] + 1}`;
  if (p[0] === 'shapes') {
    const sh = state.shapes?.[+p[1]];
    return `${SHAPE_LABEL[sh?.kind] || 'Shape'} ${+p[1] + 1}`;
  }
  if (p[0] === 'patterns') return `Pattern ${+p[1] + 1}`;
  if (p[0] === 'distort' && /^(warp|liquid|warpScale|warpDetail|flow|seed|blur|blurFocus)$/.test(p[1])) return 'Warp';
  return GROUPS[p[0]] || humanize(p[0]);
}

export function pathName(path) {
  const p = path.split('.');
  const last = p[p.length - 1];
  if (p[0] === 'shape' && SHAPE_NAMES[last]) return SHAPE_NAMES[last];
  if (p[0] === 'gradient' && p[1] === 'stops') return last === 'pos' ? 'Position' : last === 'color' ? 'Color' : humanize(last);
  if (last === 'points') return 'Line shape';
  return humanize(last);
}

export function createKeys({ store, ui }) {
  /** path → { label, min, max, step, unit } registered by the controls that edit it. */
  const meta = new Map();
  const now = () => ui.loopT || 0;
  const frames = () => Math.max(1, Math.round(store.state.anim.duration * 30));
  const tol = () => 0.5 / frames();
  const find = (path) => store.state.tracks.find((tr) => tr.path === path);

  let cache = { rev: -1, t: -1, s: null };
  function display() {
    const s = store.state;
    if (!s.tracks.length) return s;
    const t = now();
    const pass = ui.loopPass || 0;
    if (cache.rev === store.rev && cache.t === t && cache.pass === pass && cache.base === s) return cache.s;
    cache = { rev: store.rev, t, pass, base: s, s: animate(s, t, pass) };
    return cache.s;
  }

  const keyAt = (tr, t) => tr.keys.findIndex((k) => Math.abs(k.t - t) <= tol());

  function insertKey(tr, t, v) {
    if (tr.keys.length >= MAX_KEYS) {
      toast(`A setting can have up to ${MAX_KEYS} keyframes.`);
      return -1;
    }
    const prev = [...tr.keys].reverse().find((k) => k.t < t);
    const key = { t: Math.round(t * 1e4) / 1e4, v: clone(v), ease: prev?.ease || 'smooth' };
    tr.keys.push(key);
    tr.keys.sort((a, b) => a.t - b.t);
    return tr.keys.indexOf(key);
  }

  function describe(path, m) {
    const known = meta.get(path) || {};
    const d = { ...known, ...(m || {}) };
    const out = {};
    if (d.label) out.label = String(d.label).slice(0, 60);
    for (const k of ['min', 'max', 'step']) if (Number.isFinite(d[k])) out[k] = d[k];
    if (d.unit) out.unit = d.unit;
    return out;
  }

  function newTrack(path, m) {
    if (!keyablePath(path)) return null;
    if (store.state.tracks.length >= MAX_TRACKS) {
      toast(`Up to ${MAX_TRACKS} settings can be animated.`);
      return null;
    }
    const tr = { path, mode: 'keys', on: true, loop: true, keys: [], ...describe(path, m) };
    store.state.tracks.push(tr);
    return tr;
  }

  // Edits to an animated setting become keys at the current time. While the preview plays, it
  // stops on the moment shown first (see ui.hold), so the key lands where the change was seen.
  store.keyHook = (path, value) => {
    const tr = find(path);
    if (!tr || tr.on === false) return false;
    if (kindOf(value) !== kindOf(getPath(store.state, path))) return false;
    ui.hold?.();
    const t = now();
    if (tr.mode === 'wave') {
      const w = tr.wave;
      if (kindOf(value) === 'num') {
        const d = value - trackValue(tr, t);
        w.from += d;
        w.to += d;
      } else {
        const k = waveShape(w.shape, t * w.cycles + w.phase, w.cycles, pathSeed(tr.path));
        w[k < 0.5 ? 'from' : 'to'] = value;
      }
      return true;
    }
    const i = keyAt(tr, t);
    if (i >= 0) tr.keys[i].v = clone(value);
    else insertKey(tr, t, value);
    return true;
  };

  const changed = (commit = true) => {
    store.emit({ path: 'tracks' });
    if (commit) store.commit();
  };

  function status(path) {
    const tr = find(path);
    if (!tr) return 'none';
    if (tr.on === false) return 'off';
    if (tr.mode === 'wave') return 'wave';
    return keyAt(tr, now()) >= 0 ? 'key' : 'track';
  }

  /** Key button: add a key here, or remove the key under the playhead. */
  function toggle(path, m) {
    if (!keyablePath(path)) return;
    ui.hold?.();
    let tr = find(path);
    const value = getPath(display(), path);
    if (value === undefined) return;
    if (!tr) {
      tr = newTrack(path, m);
      if (!tr) return;
      insertKey(tr, now(), value);
      changed();
      toast('Keyframe added. Move the playhead, then change the value to animate it.', { ms: 3600 });
      return;
    }
    if (tr.mode === 'wave') {
      ui.openKeyEditor?.(path);
      return;
    }
    const i = keyAt(tr, now());
    if (i >= 0) {
      tr.keys.splice(i, 1);
      if (!tr.keys.length) store.state.tracks = store.state.tracks.filter((x) => x !== tr);
    } else insertKey(tr, now(), value);
    changed();
  }

  /** Oscillate a setting around its current value. */
  function addWave(path, m) {
    if (!keyablePath(path)) return;
    ui.hold?.();
    const value = getPath(display(), path);
    const kind = kindOf(value);
    if (kind !== 'num' && kind !== 'color') {
      toast('Waves work on numbers and colors. Use keyframes for curves and shapes.');
      return;
    }
    let tr = find(path);
    if (!tr) tr = newTrack(path, m);
    if (!tr) return;
    Object.assign(tr, describe(path, m));
    tr.mode = 'wave';
    tr.wave = tr.wave || waveAround(value, tr);
    changed();
    ui.openKeyEditor?.(path);
  }

  function waveAround(value, tr) {
    if (kindOf(value) === 'color') {
      const [L, C, hue] = hexToOklch(value);
      return { shape: 'sine', from: value, to: oklchToHex(L, Math.max(C, 0.08), (hue + 70) % 360), cycles: 1, phase: 0 };
    }
    const lo = Number.isFinite(tr.min) ? tr.min : -Infinity;
    const hi = Number.isFinite(tr.max) ? tr.max : Infinity;
    const span = Number.isFinite(lo) && Number.isFinite(hi) ? hi - lo : Math.max(1, Math.abs(value));
    const amp = span * 0.15;
    let from = value - amp;
    let to = value + amp;
    if (from < lo) [from, to] = [lo, lo + 2 * amp];
    if (to > hi) [from, to] = [Math.max(lo, hi - 2 * amp), hi];
    const r = (v) => Math.round(v * 1e4) / 1e4;
    return { shape: 'sine', from: r(from), to: r(to), cycles: 1, phase: 0 };
  }

  function setMode(path, mode) {
    const tr = find(path);
    if (!tr || tr.mode === mode) return;
    if (mode === 'wave') {
      const v = getPath(display(), path);
      const kind = kindOf(v);
      if (kind !== 'num' && kind !== 'color') {
        toast('Waves work on numbers and colors.');
        return;
      }
      if (!tr.wave) {
        const vals = tr.keys.map((k) => k.v).filter((x) => kindOf(x) === kind);
        if (kind === 'num' && vals.length >= 2) tr.wave = { shape: 'sine', from: Math.min(...vals), to: Math.max(...vals), cycles: 1, phase: 0 };
        else if (kind === 'color' && vals.length >= 2) tr.wave = { shape: 'sine', from: vals[0], to: vals[vals.length - 1], cycles: 1, phase: 0 };
        else tr.wave = waveAround(v, tr);
      }
      tr.mode = 'wave';
    } else {
      const range = tr.wave;
      if (!tr.keys.length && range) {
        tr.keys = [
          { t: 0, v: range.from, ease: 'smooth' },
          { t: 0.5, v: range.to, ease: 'smooth' },
        ];
      }
      tr.mode = 'keys';
    }
    changed();
  }

  function removeTrack(path) {
    const s = store.state;
    const n = s.tracks.length;
    // Leave the setting at the value it has right now.
    const v = getPath(display(), path);
    s.tracks = s.tracks.filter((tr) => tr.path !== path);
    if (s.tracks.length !== n) {
      if (v !== undefined) {
        const keys = path.split('.');
        const last = keys.pop();
        const target = keys.reduce((o, k) => o?.[k], s);
        if (target) target[last] = clone(v);
      }
      changed();
    }
  }

  function clearAll() {
    if (!store.state.tracks.length) return;
    const view = display();
    for (const tr of store.state.tracks) {
      const v = getPath(view, tr.path);
      const keys = tr.path.split('.');
      const last = keys.pop();
      const target = keys.reduce((o, k) => o?.[k], store.state);
      if (target && v !== undefined) target[last] = clone(v);
    }
    store.state.tracks = [];
    changed();
  }

  /** Jump the playhead to the previous/next key of a path (or of any track). */
  function jump(dir, path) {
    const list = path ? [find(path)].filter(Boolean) : store.state.tracks;
    const times = [...new Set(list.flatMap((tr) => (tr.mode === 'keys' ? tr.keys.map((k) => k.t) : [])))].sort((a, b) => a - b);
    if (!times.length) return;
    const t = now();
    const e = tol();
    const next = dir > 0 ? times.find((x) => x > t + e) ?? times[0] : [...times].reverse().find((x) => x < t - e) ?? times[times.length - 1];
    ui.seek?.(next);
  }

  // ---- small menu on right-click / long-press of a key button
  let menuEl = null;
  const closeMenu = () => {
    menuEl?.remove();
    menuEl = null;
  };
  document.addEventListener('pointerdown', (e) => {
    if (menuEl && !menuEl.contains(e.target)) closeMenu();
  }, true);
  document.addEventListener('keydown', (e) => e.key === 'Escape' && closeMenu());

  function menu(anchor, path, m) {
    closeMenu();
    const tr = find(path);
    const kind = kindOf(getPath(display(), path));
    const item = (label, iconName, fn, disabled) => h('button', {
      type: 'button', class: 'menu-item', disabled,
      onclick: () => {
        closeMenu();
        fn();
      },
    }, icon(iconName, 14), label);
    const st = status(path);
    menuEl = h('div', { class: 'key-menu', role: 'menu' },
      item(st === 'key' ? 'Remove keyframe here' : 'Add keyframe here', 'key', () => toggle(path, m), st === 'wave'),
      item(tr?.mode === 'wave' ? 'Edit wave' : 'Wave (loops back and forth)', 'wave', () => (tr?.mode === 'wave' ? ui.openKeyEditor?.(path) : addWave(path, m)), kind !== 'num' && kind !== 'color'),
      tr ? item('Previous keyframe', 'prev', () => jump(-1, path), tr.mode !== 'keys') : null,
      tr ? item('Next keyframe', 'next', () => jump(1, path), tr.mode !== 'keys') : null,
      tr ? item('Show in keyframe editor', 'keys', () => ui.openKeyEditor?.(path)) : null,
      tr ? item('Remove animation', 'trash', () => removeTrack(path)) : null);
    document.body.append(menuEl);
    const r = anchor.getBoundingClientRect();
    const mr = menuEl.getBoundingClientRect();
    menuEl.style.left = `${Math.max(8, Math.min(window.innerWidth - mr.width - 8, r.right - mr.width))}px`;
    menuEl.style.top = `${r.bottom + mr.height + 8 > window.innerHeight ? r.top - mr.height - 4 : r.bottom + 4}px`;
  }

  /** Every color in the design that can be animated: "gradient.stops.0.color", "elements.1.color"... */
  function colorPaths(state = store.state) {
    const out = [];
    const walk = (v, path) => {
      if (kindOf(v) === 'color') {
        if (keyablePath(path)) out.push(path);
      } else if (v && typeof v === 'object') {
        for (const [k, x] of Object.entries(v)) walk(x, path ? `${path}.${k}` : k);
      }
    };
    for (const [k, v] of Object.entries(state)) if (k !== 'tracks') walk(v, k);
    return out;
  }

  /** One button for several settings (all the colors, or a color shown once for several paths). */
  function statusMany(paths) {
    const st = paths.map(status);
    if (st.every((x) => x === 'none')) return 'none';
    return st.some((x) => x === 'key') ? 'key' : 'track';
  }

  /** Key them all at the current time, or take their keys here away. */
  function toggleMany(paths, m) {
    ui.hold?.();
    const view = display();
    const ok = paths.filter((p) => keyablePath(p) && getPath(view, p) !== undefined);
    if (!ok.length) return;
    const st = statusMany(ok);
    const t = now();
    if (st === 'key') {
      for (const p of ok) {
        const tr = find(p);
        if (!tr || tr.mode === 'wave') continue;
        const i = keyAt(tr, t);
        if (i >= 0) tr.keys.splice(i, 1);
        if (!tr.keys.length) store.state.tracks = store.state.tracks.filter((x) => x !== tr);
      }
      changed();
      return;
    }
    const fresh = ok.filter((p) => !find(p));
    if (store.state.tracks.length + fresh.length > MAX_TRACKS) {
      toast(`Up to ${MAX_TRACKS} settings can be animated: this would be ${store.state.tracks.length + fresh.length}.`);
      return;
    }
    for (const p of ok) {
      // Each gets its own name in the keyframe editor ("Color stop 2 · Color"), not the button's.
      const tr = find(p) || newTrack(p, ok.length > 1 ? undefined : m);
      if (!tr || tr.mode === 'wave') continue;
      const i = keyAt(tr, t);
      if (i >= 0) tr.keys[i].v = clone(getPath(view, p));
      else insertKey(tr, t, getPath(view, p));
    }
    changed();
    if (st === 'none') toast(m?.hint || 'Keyframe added. Move the playhead, then change the color to animate it.', { ms: 4200 });
  }

  /** Whether any color of the design is animated with keyframes (then a recolor animates too). */
  function colorsKeyed() {
    return store.state.tracks.some((tr) => tr.on !== false && tr.mode === 'keys' && tr.keys.length && kindOf(tr.keys[0].v) === 'color');
  }

  /**
   * A change to many settings at once (a palette, colors from one color, a harmony, random colors,
   * a color variation). With no animation it just happens. Once any color is keyframed it is a
   * change of the whole scene at the playhead: every color (and color-grading number) it changes
   * becomes a key there, and those that weren't animated yet keep their old value at the times
   * the other colors have keys, so all the colors move together from the old look to the new one.
   * What it computes from is what shows at the playhead, not the values under the animation.
   *
   * `fn` gets a copy of the tracks, never the real ones: a palette recolors every key it finds
   * (that is right for a design with no keys at the playhead to add), and given the real tracks it
   * repainted every keyframe of the timeline, the first look included. Only a wave's two colors
   * are taken from what `fn` did (a wave has no keys: it is recolored whole).
   */
  function applyMany(fn, opts = {}) {
    const s = store.state;
    if (!s.tracks.length) return store.update(fn, opts);
    ui.hold?.();
    const view = display();
    const next = structuredClone(view);
    next.tracks = structuredClone(s.tracks);
    fn(next);
    const takeWaves = (from) => s.tracks.forEach((tr, i) => {
      const w = from[i]?.wave;
      if (tr.mode === 'wave' && tr.wave && w && from[i].path === tr.path) tr.wave = structuredClone(w);
    });
    const changes = {};
    let same = true;
    const walk = (a, b, path) => {
      if (!same) return;
      if (b && typeof b === 'object' && kindOf(b) === 'other') {
        if (!a || typeof a !== 'object' || Array.isArray(a) !== Array.isArray(b) || (Array.isArray(b) && a.length !== b.length)) {
          same = false;
          return;
        }
        for (const k of Object.keys(b)) walk(a[k], b[k], path ? `${path}.${k}` : k);
        return;
      }
      if (path && JSON.stringify(a) !== JSON.stringify(b)) changes[path] = b;
    };
    for (const k of Object.keys(next)) if (k !== 'tracks') walk(view[k], next[k], k);
    // Stops (or other lists) added or taken away: the change happens to the design itself; then
    // every animated setting it changed gets a key at the playhead with its new value, so the
    // animation shows it (instead of hiding it under the keys).
    if (!same) {
      const before = structuredClone({ ...s, tracks: [] });
      // Here too the change happens on a copy of the tracks (see above), not on the keys.
      store.update((st) => {
        const real = st.tracks;
        st.tracks = structuredClone(real);
        fn(st);
        const done = st.tracks;
        st.tracks = real;
        takeWaves(done);
      }, { ...opts, commit: false });
      const t = now();
      for (const tr of s.tracks) {
        if (tr.mode !== 'keys' || tr.on === false) continue;
        const v = getPath(s, tr.path);
        const was = getPath(before, tr.path);
        if (v === undefined || JSON.stringify(v) === JSON.stringify(was) || kindOf(v) !== kindOf(tr.keys[0]?.v)) continue;
        const i = keyAt(tr, t);
        if (i >= 0) tr.keys[i].v = clone(v);
        else insertKey(tr, t, v);
      }
      changed(opts.commit !== false);
      return;
    }
    if (colorsKeyed()) {
      const t = now();
      // The times the colors already have keys at (the old look is kept there).
      const times = [...new Set(s.tracks.filter((tr) => tr.mode === 'keys' && tr.keys.length && kindOf(tr.keys[0].v) === 'color').flatMap((tr) => tr.keys.map((k) => k.t)))]
        .filter((x) => Math.abs(x - t) > tol());
      const fresh = Object.keys(changes).filter((p) => !find(p) && keyablePath(p) && (kindOf(changes[p]) === 'color' || kindOf(changes[p]) === 'num'));
      if (times.length && fresh.length) {
        if (s.tracks.length + fresh.length > MAX_TRACKS) {
          toast(`Up to ${MAX_TRACKS} settings can be animated: only the colors that were already animated change here.`, { ms: 5000 });
        } else {
          for (const p of fresh) {
            const tr = newTrack(p);
            if (!tr) continue;
            const old = getPath(view, p);
            for (const x of times) insertKey(tr, x, old);
          }
        }
      }
    }
    takeWaves(next.tracks);
    // A wave was recolored whole just now: it isn't shifted again through store.keyHook.
    for (const tr of s.tracks) if (tr.mode === 'wave' && tr.on !== false) delete changes[tr.path];
    // Animated settings become keys at the playhead (store.keyHook); the rest just change.
    store.setMany(changes, opts);
  }

  /** About to edit these settings (a color picker opening): if one is animated, stop on this moment. */
  function hold(paths) {
    if (paths.some((p) => {
      const tr = find(p);
      return tr && tr.on !== false;
    })) ui.hold?.();
  }

  const controller = {
    meta,
    hold,
    colorPaths,
    statusMany,
    toggleMany,
    applyMany,
    colorsKeyed,
    display,
    find,
    status,
    toggle,
    addWave,
    setMode,
    removeTrack,
    clearAll,
    jump,
    menu,
    insertKey,
    tol,
    frames,
    changed,
    newTrack,
    /** Register what a control knows about a path (label, range) for new tracks. */
    register(path, m) {
      if (!path || meta.has(path)) return;
      meta.set(path, m);
    },
  };
  store.keys = controller;
  return controller;
}
