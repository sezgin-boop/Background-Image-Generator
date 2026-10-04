// The interface's theme: dark (Hueloop's own look), light, or the same as the device. The choice is
// kept in this browser; the little script in each page's <head> applies it before the page draws (so
// it never flashes), and this keeps it applied: when it is changed, when the device switches between
// light and dark (for "auto"), and when another tab changes it. Only the interface changes: designs,
// templates and exports look the same in both.

const KEY = 'hueloop:theme';
const BAR = { dark: '#0a0a0d', light: '#eceef2' }; // the browser's bar (and the phone's status bar)
const media = matchMedia('(prefers-color-scheme: light)');
const listeners = new Set();

/** What was chosen: 'dark', 'light' or 'auto'. */
export function themeChoice() {
  try {
    const v = localStorage.getItem(KEY);
    return v === 'light' || v === 'auto' ? v : 'dark';
  } catch {
    return 'dark';
  }
}

/** The theme showing now: 'dark' or 'light'. */
export function currentTheme() {
  const c = themeChoice();
  return c === 'auto' ? (media.matches ? 'light' : 'dark') : c;
}

function apply() {
  const t = currentTheme();
  document.documentElement.dataset.theme = t;
  document.querySelectorAll('meta[name="theme-color"]').forEach((m) => m.setAttribute('content', BAR[t]));
  listeners.forEach((fn) => fn(t, themeChoice()));
}

export function setTheme(choice) {
  try {
    localStorage.setItem(KEY, choice);
  } catch {
    /* private mode: for this page only */
  }
  apply();
}

/** Calls fn(theme, choice) whenever it changes. */
export function onThemeChange(fn) {
  listeners.add(fn);
  return () => listeners.delete(fn);
}

media.addEventListener?.('change', () => themeChoice() === 'auto' && apply());
addEventListener('storage', (e) => e.key === KEY && apply());
apply();
