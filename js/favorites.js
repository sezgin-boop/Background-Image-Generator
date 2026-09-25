// Favorite presets: shown first in the preset grid. Kept in this browser, and with the account
// when signed in (the account module keeps both in step).

const KEY = 'hueloop:favorites';
const MAX = 200;

/** A clean list of preset ids: unique, well-formed, newest first. */
export function cleanFavorites(list) {
  if (!Array.isArray(list)) return [];
  const out = [];
  for (const id of list) {
    if (typeof id === 'string' && /^[a-z0-9-]{1,40}$/.test(id) && !out.includes(id)) out.push(id);
    if (out.length >= MAX) break;
  }
  return out;
}

function load() {
  try {
    return cleanFavorites(JSON.parse(localStorage.getItem(KEY) || '[]'));
  } catch {
    return [];
  }
}

export function createFavorites() {
  let ids = load();
  const listeners = new Set();
  const save = () => {
    try {
      localStorage.setItem(KEY, JSON.stringify(ids));
    } catch {
      /* storage unavailable: favorites last until the page closes */
    }
  };
  const emit = (byUser) => listeners.forEach((fn) => fn(ids.slice(), byUser));
  return {
    has: (id) => ids.includes(id),
    get list() {
      return ids.slice();
    },
    /** Add or remove a preset; returns true when it is now a favorite. */
    toggle(id) {
      ids = ids.includes(id) ? ids.filter((x) => x !== id) : cleanFavorites([id, ...ids]);
      save();
      emit(true);
      return ids.includes(id);
    },
    /** Replace the whole list (e.g. with the account's copy). */
    replace(list) {
      const next = cleanFavorites(list);
      if (JSON.stringify(next) === JSON.stringify(ids)) return;
      ids = next;
      save();
      emit(false);
    },
    onChange(fn) {
      listeners.add(fn);
      return () => listeners.delete(fn);
    },
  };
}
