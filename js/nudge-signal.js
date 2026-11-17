// What the pop-up card (js/ui/nudge.js) remembers in this browser, and the signals that make a card
// worth showing. A small file of its own so the account code can send a signal without loading the
// presets.

const KEY = 'hueloop:nudge';

export function loadNudge() {
  try {
    const v = JSON.parse(localStorage.getItem(KEY) || 'null');
    return v && typeof v === 'object' ? v : {};
  } catch {
    return {};
  }
}
export function saveNudge(v) {
  try {
    localStorage.setItem(KEY, JSON.stringify(v));
  } catch {
    /* storage unavailable: the card can come back next time */
  }
}

export const nudgeListeners = new Set();
/** Something that makes a card worth showing: 'pro-preset' {name}, 'limit'. Remembered for later visits too. */
export function nudgeSignal(kind, data = {}) {
  const v = loadNudge();
  v.interest = { kind, name: String(data.name || '').slice(0, 40), at: Date.now() };
  saveNudge(v);
  nudgeListeners.forEach((fn) => fn(kind));
}
