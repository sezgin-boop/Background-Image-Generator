// Saved designs ("My designs"): your own versions of presets, to open again later. Kept in this
// browser while signed out, and with the account (on every device) once signed in: designs saved
// in this browser before signing in move to the account. A design is stored the way a share link
// encodes it, so a picture in the image layer stays on the device it was added on.

import { encodeShare, decodeShare, hydrate } from './state.js';

const KEY = 'hueloop:designs';
export const MAX_DESIGNS = 100;

const newId = () => Array.from(crypto.getRandomValues(new Uint8Array(12)), (b) => (b % 36).toString(36)).join('');

function clean(list) {
  if (!Array.isArray(list)) return [];
  const seen = new Set();
  const out = [];
  for (const d of list) {
    if (!d || typeof d.id !== 'string' || !/^[a-z0-9]{8,32}$/.test(d.id) || seen.has(d.id)) continue;
    if (typeof d.data !== 'string' || !/^[sj]=/.test(d.data)) continue;
    seen.add(d.id);
    out.push({ id: d.id, name: String(d.name || 'Untitled').slice(0, 60), data: d.data, updated: +d.updated || 0 });
  }
  return out.sort((a, b) => b.updated - a.updated).slice(0, MAX_DESIGNS);
}

function load() {
  try {
    return clean(JSON.parse(localStorage.getItem(KEY) || '[]'));
  } catch {
    return [];
  }
}

const fullError = () => new Error(`You have ${MAX_DESIGNS} saved designs. Delete one to save a new one.`);

export function createDesigns(account) {
  let local = load();
  let remote = null; // the account's designs, while signed in and loaded
  let syncedFor = '';
  let syncing = null;
  const listeners = new Set();
  const emit = (info = {}) => listeners.forEach((fn) => fn(info));
  const saveLocal = () => {
    try {
      localStorage.setItem(KEY, JSON.stringify(local));
    } catch {
      throw new Error('Your browser’s storage is full. Delete a saved design, or sign in to keep them in your account.');
    }
  };

  /** The account's designs first, then any from this browser that haven't moved there yet. */
  const list = () => (remote ? clean([...remote, ...local]) : local.slice());

  /** After signing in: load the account's designs and move this browser's designs there. */
  async function sync() {
    if (!account.signedIn) {
      syncedFor = '';
      if (remote) {
        remote = null;
        emit();
      }
      return;
    }
    if (syncedFor === account.email || syncing) return;
    syncing = (async () => {
      try {
        let there = await account.listDesigns();
        const moved = [];
        // Oldest first, so the account keeps them in the same order.
        for (const d of local.slice().reverse()) {
          const same = there.find((x) => x.id === d.id);
          if (!same || same.updated < d.updated) {
            try {
              const saved = await account.putDesign(d);
              there = [saved, ...there.filter((x) => x.id !== d.id)];
            } catch {
              break; // the account is full or we're offline: the rest stay in this browser
            }
          }
          moved.push(d.id);
        }
        if (moved.length) {
          local = local.filter((d) => !moved.includes(d.id));
          try {
            saveLocal();
          } catch {
            /* ignore */
          }
        }
        remote = clean(there);
        syncedFor = account.email;
        emit({ moved: moved.length });
      } catch {
        /* offline: try again when the account changes */
      } finally {
        syncing = null;
      }
    })();
    return syncing;
  }
  account.onChange(() => sync());

  /** Save a design: a new one (no id) or a newer version of one. Resolves with the saved design. */
  async function save({ id, name, state }) {
    const d = { id: id || newId(), name: String(name || 'Untitled').trim().slice(0, 60) || 'Untitled', data: await encodeShare(state), updated: Date.now() };
    const exists = list().some((x) => x.id === d.id);
    if (remote && account.signedIn) {
      const saved = await account.putDesign(d);
      remote = clean([saved, ...remote.filter((x) => x.id !== d.id)]);
      if (local.some((x) => x.id === d.id)) {
        local = local.filter((x) => x.id !== d.id);
        saveLocal();
      }
      emit();
      return saved;
    }
    if (!exists && local.length >= MAX_DESIGNS) throw fullError();
    const before = local;
    local = clean([d, ...local.filter((x) => x.id !== d.id)]);
    try {
      saveLocal();
    } catch (e) {
      local = before;
      throw e;
    }
    emit();
    return d;
  }

  async function remove(id) {
    if (remote?.some((x) => x.id === id) && account.signedIn) {
      await account.deleteDesign(id);
      remote = remote.filter((x) => x.id !== id);
    }
    if (local.some((x) => x.id === id)) {
      local = local.filter((x) => x.id !== id);
      saveLocal();
    }
    emit();
  }

  /** Put a deleted design back (Undo). */
  async function restore(d) {
    if (remote && account.signedIn) {
      const saved = await account.putDesign(d);
      remote = clean([saved, ...remote.filter((x) => x.id !== d.id)]);
    } else {
      local = clean([d, ...local.filter((x) => x.id !== d.id)]);
      saveLocal();
    }
    emit();
  }

  /** The document a saved design holds. */
  async function read(d) {
    const s = hydrate(await decodeShare(d.data));
    s.name = d.name;
    return s;
  }

  return {
    list,
    get: (id) => list().find((d) => d.id === id) || null,
    save,
    remove,
    restore,
    read,
    sync,
    /** Where new saves go: 'account' or 'browser'. */
    get where() {
      return remote && account.signedIn ? 'account' : 'browser';
    },
    onChange(fn) {
      listeners.add(fn);
      return () => listeners.delete(fn);
    },
  };
}
