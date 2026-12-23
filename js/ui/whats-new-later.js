// The What's New window, loaded once the app has started (or when it's asked for): the release notes
// are a long read, and the Studio shouldn't wait for them to open.

/**
 * As createWhatsNew (js/ui/whats-new-dialog.js), with the window made on the first need. `soon`
 * resolves when the app has settled: the notes are fetched then, for the dot on the buttons.
 */
export function createWhatsNewLater(opts, soon) {
  let win = null;
  let loading = null;
  const load = () => (loading ||= import('./whats-new-dialog.js').then(({ createWhatsNew }) => (win = createWhatsNew(opts)), (e) => {
    loading = null; // (offline: the next click asks again)
    throw e;
  }));
  const open = () => load().then((w) => w.open()).catch(() => {});
  // Until then the buttons open it from here (the window looks after them once it's made).
  (opts.buttons || []).forEach((b) => b.addEventListener('click', () => {
    if (!win) open();
  }));
  soon?.then(() => load()).catch(() => {});
  return { open, close: () => win?.close(), get isOpen() { return !!win?.isOpen; } };
}
