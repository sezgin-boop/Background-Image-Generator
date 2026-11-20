// Layouts: keyframes for an element's own settings (a text's size, color, letter spacing, a
// shape's fill…), kept in el.anim.props as { setting: [{ t, v, ease }] } with t in seconds on the
// page's timeline. The value holds before the first key and after the last, and eases between.
// createPropKeys() is the controller the inspector's ◆ buttons talk to (the same calls as the
// Studio's keyframes: status, toggle, menu, register…).

import { h, icon, toast } from '../ui/dom.js';
import { kindOf, trackValue, MAX_KEYS } from '../keyframes.js';

/** How many settings of one element can have keyframes. */
export const MAX_PROPS = 24;
/** Settings that never take these keys: where it is and how big (those are the move keyframes). */
const NOT_KEYED = new Set(['x', 'y', 'w', 'h', 'rot', 'id', 'type', 'text', 'src', 'font', 'weight', 'kind', 'name']);
const TOL = 0.05;

const labels = new Map();
const humanize = (k) => k.replace(/([A-Z])/g, ' $1').replace(/^./, (c) => c.toUpperCase());
/** What a setting is called (the label of the control that edits it). */
export const propLabel = (path) => labels.get(path) || humanize(path);

/** Whether this setting of an element can take keyframes. */
export function keyableProp(el, path) {
  if (!el || !path || path.includes('.') || NOT_KEYED.has(path)) return false;
  const k = kindOf(el[path]);
  return k === 'num' || k === 'color';
}

/** The setting's value at time t (seconds), or undefined when it has no keyframes. */
export function propAt(keys, t) {
  if (!keys?.length) return undefined;
  return trackValue({ mode: 'keys', loop: false, keys }, t);
}

/** The settings an element's keyframes change at time t: { size: 64, color: '#…' }, or null. */
export function propsAt(el, t) {
  const p = el?.anim?.props;
  if (!p) return null;
  let out = null;
  for (const [k, keys] of Object.entries(p)) {
    const v = propAt(keys, t);
    if (v === undefined || kindOf(v) !== kindOf(el[k])) continue;
    (out ||= {})[k] = v;
  }
  return out;
}

/** Keyframes read from a saved layout: known kinds of values, sensible times, in order. */
export function cleanProps(raw) {
  if (!raw || typeof raw !== 'object' || Array.isArray(raw)) return undefined;
  const out = {};
  let n = 0;
  for (const [k, keys] of Object.entries(raw)) {
    if (n >= MAX_PROPS || NOT_KEYED.has(k) || !/^[a-zA-Z0-9]{1,40}$/.test(k) || !Array.isArray(keys)) continue;
    const list = keys.slice(0, MAX_KEYS).filter((x) => x && Number.isFinite(x.t) && (kindOf(x.v) === 'num' || kindOf(x.v) === 'color'))
      .map((x) => ({ t: Math.max(0, Math.min(120, x.t)), v: x.v, ease: typeof x.ease === 'string' ? x.ease.slice(0, 20) : 'smooth' }))
      .sort((a, b) => a.t - b.t);
    if (!list.length || list.some((x) => kindOf(x.v) !== kindOf(list[0].v))) continue;
    out[k] = list;
    n++;
  }
  return n ? out : undefined;
}

/** Keyframed sizes follow a page that changes size (by the factor s). */
export function scaleProps(props, s) {
  if (!props || s === 1) return props;
  const out = { ...props };
  for (const k of ['size', 'strokeWidth', 'outline', 'radius']) {
    if (out[k]) out[k] = out[k].map((x) => (typeof x.v === 'number' ? { ...x, v: x.v * s } : x));
  }
  return out;
}

/** Put a key at t (replacing one within a twentieth of a second), keeping them in time order. */
function putKey(list, t, v) {
  const at = list.findIndex((k) => Math.abs(k.t - t) <= TOL);
  if (at >= 0) {
    list[at].v = v;
    return list;
  }
  if (list.length >= MAX_KEYS) {
    toast(`A setting can have up to ${MAX_KEYS} keyframes.`);
    return list;
  }
  const prev = [...list].reverse().find((k) => k.t < t);
  list.push({ t: Math.round(t * 100) / 100, v, ease: prev?.ease || 'smooth' });
  list.sort((a, b) => a.t - b.t);
  return list;
}

/**
 * The controller for the inspector. `selected()` the elements being edited, `time()` the
 * playhead (seconds), `update(fn)` changes them (one undo step when `commit`), `openTimeline()`
 * shows the timeline so a new keyframe can be seen.
 */
export function createPropKeys({ selected, time, update, commit, openTimeline }) {
  const keysOf = (el, path) => el?.anim?.props?.[path];

  function status(path) {
    const list = selected().filter((el) => keyableProp(el, path));
    if (!list.length) return 'none';
    const t = time();
    let any = false;
    for (const el of list) {
      const ks = keysOf(el, path);
      if (!ks?.length) continue;
      any = true;
      if (ks.some((k) => Math.abs(k.t - t) <= TOL)) return 'key';
    }
    return any ? 'track' : 'none';
  }

  /** Click on ◆: a key here (from the value shown now), or the key here taken away. */
  function toggle(path) {
    if (!selected().some((el) => keyableProp(el, path))) return;
    const st = status(path);
    const t = time();
    update((el) => {
      if (!keyableProp(el, path)) return;
      const ks = keysOf(el, path) || [];
      if (st === 'key') {
        const left = ks.filter((k) => Math.abs(k.t - t) > TOL);
        if (left.length) el.anim.props[path] = left;
        else drop(el, path, t);
        return;
      }
      el.anim = { ...(el.anim || {}) };
      el.anim.props = { ...(el.anim.props || {}) };
      if (!ks.length && Object.keys(el.anim.props).length >= MAX_PROPS) {
        toast(`Up to ${MAX_PROPS} settings of one element can be animated.`);
        return;
      }
      el.anim.props[path] = putKey([...ks.map((k) => ({ ...k }))], t, shownValue(el, path, t));
    });
    commit();
    openTimeline?.();
    if (st === 'none') toast('Keyframe added. Move the playhead, then change the setting: it animates between the two.', { ms: 4200 });
  }

  /** The setting's value as it shows at t. */
  function shownValue(el, path, t) {
    const v = propAt(keysOf(el, path), t);
    return v === undefined ? el[path] : v;
  }

  /** The animation taken away: the setting keeps the value it shows at t. */
  function drop(el, path, t) {
    const v = propAt(keysOf(el, path), t);
    if (v !== undefined) el[path] = v;
    if (el.anim?.props) {
      delete el.anim.props[path];
      if (!Object.keys(el.anim.props).length) delete el.anim.props;
    }
  }

  function removeTrack(path) {
    const t = time();
    update((el) => drop(el, path, t));
    commit();
  }

  /**
   * A change to a setting: where it has keyframes, it becomes a key at the playhead (true); where
   * it hasn't, nothing (false: it is set as usual).
   */
  function keyEdit(el, path, value) {
    const ks = keysOf(el, path);
    if (!ks?.length || kindOf(value) !== kindOf(ks[0].v)) return false;
    el.anim.props[path] = putKey(ks, time(), value);
    openTimeline?.();
    return true;
  }

  // ---- a small menu on right-click of ◆
  let menuEl = null;
  const closeMenu = () => {
    menuEl?.remove();
    menuEl = null;
  };
  document.addEventListener('pointerdown', (e) => {
    if (menuEl && !menuEl.contains(e.target)) closeMenu();
  }, true);
  document.addEventListener('keydown', (e) => e.key === 'Escape' && closeMenu());
  function menu(anchor, path) {
    closeMenu();
    const st = status(path);
    const item = (label, iconName, fn) => h('button', { type: 'button', class: 'menu-item', onclick: () => {
      closeMenu();
      fn();
    } }, icon(iconName, 14), label);
    menuEl = h('div', { class: 'key-menu', role: 'menu' },
      item(st === 'key' ? 'Remove keyframe here' : 'Add keyframe here', 'key', () => toggle(path)),
      st !== 'none' ? item('Show in the timeline', 'keys', () => openTimeline?.()) : null,
      st !== 'none' ? item('Remove animation', 'trash', () => removeTrack(path)) : null);
    document.body.append(menuEl);
    const r = anchor.getBoundingClientRect();
    const mr = menuEl.getBoundingClientRect();
    menuEl.style.left = `${Math.max(8, Math.min(window.innerWidth - mr.width - 8, r.right - mr.width))}px`;
    menuEl.style.top = `${r.bottom + mr.height + 8 > window.innerHeight ? r.top - mr.height - 4 : r.bottom + 4}px`;
  }

  return {
    status,
    toggle,
    menu,
    keyEdit,
    removeTrack,
    shownValue,
    statusMany: (paths) => {
      const st = paths.map(status);
      return st.includes('key') ? 'key' : st.includes('track') ? 'track' : 'none';
    },
    toggleMany: (paths) => paths.forEach(toggle),
    hold() {},
    /** A control says what its setting is called (the timeline shows that name). */
    register(path, m) {
      if (path && m?.label && !labels.has(path)) labels.set(path, m.label);
    },
  };
}
