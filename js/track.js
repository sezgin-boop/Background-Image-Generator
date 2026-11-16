// Counting what happens on hueloop.app, privately: a page opened, an export, a sign-in, a click on
// checkout. Each is one anonymous tally per day (the event's name and phone or computer), sent to
// /api/event; no cookies, nothing about who you are, and nothing at all when the browser asks not
// to be tracked or the page isn't on hueloop.app (a local copy, a test). See functions/api/event.js.

const ON = /(^|\.)hueloop\.app$/.test(location.hostname)
  && navigator.doNotTrack !== '1' && !navigator.globalPrivacyControl && !navigator.webdriver;
const sent = new Set();

/** Count `name` (a-z, 0-9, _). `once` counts it once per page view. */
export function track(name, { once = false, extra = null } = {}) {
  if (!ON || !/^[a-z0-9_]{2,40}$/.test(name) || (once && sent.has(name))) return;
  sent.add(name);
  const body = { e: name, d: window.matchMedia?.('(pointer: coarse)').matches ? 'm' : 'd', ...extra };
  // Where a visit came from (another site's name, or ?utm_source), only with the page view.
  if (name.startsWith('view_')) {
    const src = new URLSearchParams(location.search).get('utm_source') || '';
    let ref = '';
    try {
      const r = document.referrer && new URL(document.referrer);
      if (r && r.hostname !== location.hostname) ref = r.hostname.replace(/^www\./, '');
    } catch {
      /* no referrer */
    }
    if (src || ref) body.r = (src || ref).toLowerCase().slice(0, 60);
  }
  const data = JSON.stringify(body);
  try {
    // A plain-text body needs no preflight; sendBeacon still goes when the page is closing.
    if (navigator.sendBeacon?.('/api/event', new Blob([data], { type: 'text/plain' }))) return;
  } catch {
    /* fall back to fetch */
  }
  fetch('/api/event', { method: 'POST', body: data, keepalive: true, headers: { 'Content-Type': 'text/plain' } }).catch(() => {});
}

const PRESET_ID = /^[a-z0-9][a-z0-9-]{1,59}$/;
const picked = new Set();

/**
 * Count a preset being used, for the presets' table on /stats: `pick` when it is chosen (once per
 * preset and page view, so browsing back and forth counts it once), `export` when a design made
 * from it is exported or added to a project (every time, free or Pro). Designs that started from a
 * preset keep its id however much they were changed; designs with none aren't counted.
 */
export function trackPreset(kind, id) {
  if (!id || !PRESET_ID.test(id) || (kind !== 'pick' && kind !== 'export')) return;
  if (kind === 'pick') {
    if (picked.has(id)) return;
    picked.add(id);
  }
  track(`preset_${kind}`, { extra: { p: id, a: appName() } });
}

/** Which app this page is (for event names): studio, layouts, edit, plugin or site. */
export function appName() {
  const p = location.pathname;
  if (p.startsWith('/layouts')) return 'layouts';
  if (p.startsWith('/edit')) return 'edit';
  if (p.startsWith('/plugin')) return 'plugin';
  if (p === '/ae' || p.startsWith('/ae.')) return 'ae';
  if (p.startsWith('/studio') || p === '/app' || p.startsWith('/app.')) return 'studio';
  return 'site';
}
