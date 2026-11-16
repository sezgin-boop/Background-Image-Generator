// Cloudflare Pages Function at /api/stats: the site's counts for hueloop.app/stats — page views,
// exports, sign-ins and checkouts by day (from /api/event), where visits came from, which presets are
// picked and exported, and how many accounts there are. Only for whoever has the stats key.
//
// Settings (Cloudflare → your Pages project → Settings):
//   DB          the D1 database binding
//   STATS_KEY   (secret) any long random text; type it into hueloop.app/stats once to see the counts.
//               Without it this answers 404 and says the key is missing.

import { json } from './license.js';
import { readyEvents } from './event.js';

const dayOf = (ms) => new Date(ms).toISOString().slice(0, 10);

/** Same length and every character compared, so the time taken says nothing about the key. */
export function sameKey(a, b) {
  if (typeof a !== 'string' || typeof b !== 'string' || a.length !== b.length) return false;
  let d = 0;
  for (let i = 0; i < a.length; i++) d |= a.charCodeAt(i) ^ b.charCodeAt(i);
  return d === 0;
}

async function tryAll(stmt) {
  try {
    return (await stmt.all()).results || [];
  } catch {
    return []; // that table doesn't exist (yet): nothing to show
  }
}

export async function onRequestGet({ request, env }) {
  // Without the key the stats are off (and say so, without saying anything else about the site).
  if (!env.STATS_KEY) return json({ ok: false, off: true, error: 'Stats are off: this deployment has no STATS_KEY secret (Cloudflare → the Pages project → Settings → Variables and Secrets, Production; then deploy again).' }, 404);
  const key = (request.headers.get('Authorization') || '').replace(/^Bearer\s+/i, '');
  if (!sameKey(key, env.STATS_KEY)) return json({ ok: false, error: 'That key isn’t right.' }, 401);
  if (!env.DB) return json({ ok: false, error: 'No database is connected (DB).' }, 503);
  const days = Math.max(1, Math.min(120, parseInt(new URL(request.url).searchParams.get('days'), 10) || 30));
  const since = dayOf(Date.now() - (days - 1) * 864e5);
  const db = env.DB;
  await readyEvents(db);
  const [events, refs, users, pro, signups, presets] = await Promise.all([
    tryAll(db.prepare('SELECT day, name, device, n FROM events WHERE day >= ? ORDER BY day').bind(since)),
    tryAll(db.prepare('SELECT source, SUM(n) AS n FROM event_refs WHERE day >= ? GROUP BY source ORDER BY n DESC LIMIT 40').bind(since)),
    tryAll(db.prepare('SELECT COUNT(*) AS n FROM users')),
    tryAll(db.prepare('SELECT COUNT(*) AS n FROM users WHERE license_valid = 1')),
    tryAll(db.prepare('SELECT created FROM users WHERE created >= ?').bind(Date.parse(`${since}T00:00:00Z`))),
    tryAll(db.prepare('SELECT preset, kind, app, device, SUM(n) AS n FROM preset_events WHERE day >= ? GROUP BY preset, kind, app, device').bind(since)),
  ]);
  const newAccounts = {};
  for (const u of signups) newAccounts[dayOf(u.created)] = (newAccounts[dayOf(u.created)] || 0) + 1;
  return json({
    ok: true,
    since,
    days,
    events,
    refs,
    presets,
    accounts: { total: users[0]?.n || 0, pro: pro[0]?.n || 0, new: newAccounts },
  });
}
