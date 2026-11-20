// Space plays and pauses, whatever was clicked last. A button keeps the focus after a click, and
// the browser's own Space presses the focused button again: apply a palette, press Space to watch
// it move, and the palette was applied a second time instead. So Space on a button, a switch, a
// slider, a menu or a link (outside dialogs, where it presses the button as usual) plays instead.

const CONTROL = 'button, select, summary, a[href], [role="button"], [role="tab"], input[type="checkbox"], input[type="radio"], input[type="range"], input[type="color"], input[type="button"], input[type="submit"]';
const DIALOG = '[role="dialog"], [role="menu"], .modal-backdrop, .ed-x-back, dialog';

const isSpace = (e) => e.key === ' ' || e.code === 'Space';
const takes = (e) => {
  if (!isSpace(e) || e.metaKey || e.ctrlKey || e.altKey) return false;
  const t = e.target;
  return t instanceof Element && !!t.closest(CONTROL) && !t.closest(DIALOG) && !t.isContentEditable;
};

/** `play()`: what Space does in this app (play or pause). */
export function spacePlays(play) {
  window.addEventListener('keydown', (e) => {
    if (!takes(e)) return;
    e.preventDefault();
    e.stopPropagation();
    if (!e.repeat) play();
  }, true);
  // The browser presses a button when Space comes back up: not this time.
  window.addEventListener('keyup', (e) => {
    if (takes(e)) e.preventDefault();
  }, true);
}
