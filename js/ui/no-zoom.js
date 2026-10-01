// The studio and Layouts are apps to work in, not pages to read: the browser zooming the whole
// page (a double tap on a button tapped twice, a pinch, a trackpad pinch, an iPhone zooming into a
// small field) only gets in the way, and on a phone it is hard to get back out of. Layouts' board
// has its own zoom and pinch; everything else stays at its size.

const root = document.documentElement;
root.classList.add('no-page-zoom'); // touch-action in style.css: no double-tap or pinch zoom

// iOS Safari pinches the page whatever the page asks for: its own gesture events can stop it.
for (const type of ['gesturestart', 'gesturechange', 'gestureend']) {
  document.addEventListener(type, (e) => e.preventDefault(), { passive: false });
}

// A trackpad pinch (Ctrl + wheel) zooms the browser unless something on the page uses it, like
// the Layouts board does for its own zoom.
window.addEventListener('wheel', (e) => {
  if (e.ctrlKey) e.preventDefault();
}, { passive: false });
