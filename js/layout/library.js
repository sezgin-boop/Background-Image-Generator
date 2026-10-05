// Layouts: your layouts, kept in this browser (IndexedDB), newest first, each with a small picture.
// The one you are working on is saved as you go, so starting a new layout never loses the last one.

const DB = 'hueloop-layouts';
const STORE = 'layouts';

function open() {
  return new Promise((resolve, reject) => {
    if (typeof indexedDB === 'undefined') return reject(new Error('no IndexedDB'));
    const req = indexedDB.open(DB, 1);
    req.onupgradeneeded = () => req.result.createObjectStore(STORE, { keyPath: 'id' });
    req.onsuccess = () => resolve(req.result);
    req.onerror = () => reject(req.error);
  });
}

function tx(mode, fn) {
  return open().then((db) => new Promise((resolve, reject) => {
    const t = db.transaction(STORE, mode);
    const res = fn(t.objectStore(STORE));
    t.oncomplete = () => resolve(res?.result ?? res);
    t.onerror = () => reject(t.error);
  }));
}

/** Save a layout (its document and a thumbnail data URL). */
export function saveLayout(doc, thumb = '') {
  const rec = { id: doc.id, name: doc.name, format: doc.format, w: doc.w, h: doc.h, pages: doc.pages.length, updated: Date.now(), thumb, doc };
  return tx('readwrite', (s) => s.put(rec)).catch(() => null);
}

/** Every saved layout, newest first (without their documents). */
export async function listLayouts() {
  try {
    const all = await tx('readonly', (s) => s.getAll());
    return (all || []).sort((a, b) => b.updated - a.updated).map(({ doc, ...rest }) => rest);
  } catch {
    return [];
  }
}

export async function loadLayout(id) {
  try {
    const rec = await tx('readonly', (s) => s.get(id));
    return rec?.doc || null;
  } catch {
    return null;
  }
}

export function deleteLayout(id) {
  return tx('readwrite', (s) => s.delete(id)).catch(() => null);
}
