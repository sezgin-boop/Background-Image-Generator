// Short share links: the design is kept on the server under a 7-character code (functions/api/link)
// and the link is hueloop.app/d/<code>, which opens it in the studio. Without the server (offline,
// a local copy, or it fails) the long link, with the whole design after the #, works just the same.

import { encodeShare } from './state.js';

/** A link that opens this design in the studio: short when it can be, long otherwise. */
export async function shareUrl(state) {
  const data = await encodeShare(state);
  const long = `${location.origin}/studio#${data}`;
  try {
    const res = await fetch('/api/link', {
      method: 'POST',
      headers: { 'Content-Type': 'application/json' },
      body: JSON.stringify({ data }),
      signal: AbortSignal.timeout ? AbortSignal.timeout(5000) : undefined,
    });
    const out = await res.json().catch(() => null);
    if (res.ok && out?.ok && /^[0-9A-Za-z]{7,15}$/.test(out.id)) return `${location.origin}/d/${out.id}`;
  } catch {
    /* no server: the long link */
  }
  return long;
}
