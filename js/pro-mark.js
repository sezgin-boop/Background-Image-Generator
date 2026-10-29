// Members don't see the PRO badges on presets: `is-pro` on <html> hides them (css). Its own small
// file, so pages that only show presets (the home page, the background pages) can use it without
// loading the app. js/pro.js keeps it in step with the checked Pro status.

/** Whether this browser keeps an active license (the app checks it; this is only for the badges). */
export function savedPro() {
  try {
    return ['backdrop:license:v1', 'backdrop:license:account'].some((k) => !!JSON.parse(localStorage.getItem(k) || 'null')?.active);
  } catch {
    return false;
  }
}

/** Show or hide the PRO badges: hidden for members. */
export function markPro(on = savedPro()) {
  document.documentElement.classList.toggle('is-pro', on);
}
