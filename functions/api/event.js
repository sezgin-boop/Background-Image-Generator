// Cloudflare Pages Function at /api/event: anonymous counts of what happens on the site (js/track.js).
// Each event adds one to a tally per day, event name and phone or computer, and a page view also to
// the tally of the site it came from. A preset picked or exported (preset_pick, preset_export) also
// adds one to that preset's tally per day, kind, app and device (table preset_events). Nothing about the person is kept: no IP address, no cookie, no
// user id. Read the counts at hueloop.app/stats (functions/api/stats.js).
//
// Settings (Cloudflare → your Pages project → Settings), shared with accounts:
//   DB   the D1 database binding (without it events are accepted and dropped)

import { fromOwnSite } from './license.js';

const SCHEMA = [
  'CREATE TABLE IF NOT EXISTS events (day TEXT NOT NULL, name TEXT NOT NULL, device TEXT NOT NULL, n INTEGER NOT NULL, PRIMARY KEY (day, name, device))',
  'CREATE TABLE IF NOT EXISTS event_refs (day TEXT NOT NULL, source TEXT NOT NULL, n INTEGER NOT NULL, PRIMARY KEY (day, source))',
  'CREATE TABLE IF NOT EXISTS preset_events (day TEXT NOT NULL, preset TEXT NOT NULL, kind TEXT NOT NULL, app TEXT NOT NULL, device TEXT NOT NULL, n INTEGER NOT NULL, PRIMARY KEY (day, preset, kind, app, device))',
];
const PRESET_KINDS = { preset_pick: 'pick', preset_export: 'export' };
const APPS = new Set(['studio', 'layouts', 'edit', 'plugin', 'ae', 'site']);
let schemaReady = null;
export function readyEvents(db) {
  schemaReady ||= db.batch(SCHEMA.map((q) => db.prepare(q))).catch((e) => {
    schemaReady = null;
    throw e;
  });
  return schemaReady;
}

const BOTS = /bot|crawl|spider|slurp|headless|lighthouse|preview|facebookexternalhit|embedly|curl|wget|python|node-fetch|axios/i;
// A loose limit per connection, kept in this worker's memory (no IP is stored anywhere).
const recent = new Map();
const PER_MINUTE = 60;

const ok = () => new Response(null, { status: 204, headers: { 'Cache-Control': 'no-store' } });

export async function onRequestPost({ request, env }) {
  if (!fromOwnSite(request) || BOTS.test(request.headers.get('User-Agent') || '')) return ok();
  const ip = request.headers.get('CF-Connecting-IP') || 'local';
  const minute = Math.floor(Date.now() / 60e3);
  const seen = recent.get(ip);
  if (seen && seen.m === minute && seen.n >= PER_MINUTE) return ok();
  recent.set(ip, seen && seen.m === minute ? { m: minute, n: seen.n + 1 } : { m: minute, n: 1 });
  if (recent.size > 5000) recent.clear();

  let body;
  try {
    body = JSON.parse((await request.text()).slice(0, 500));
  } catch {
    return ok();
  }
  const name = typeof body?.e === 'string' && /^[a-z0-9_]{2,40}$/.test(body.e) ? body.e : '';
  if (!name || !env.DB) return ok();
  const device = body.d === 'm' ? 'm' : 'd';
  const source = name.startsWith('view_') && typeof body.r === 'string' ? body.r.toLowerCase().replace(/[^a-z0-9.\-_]/g, '').slice(0, 60) : '';
  const day = new Date().toISOString().slice(0, 10);
  try {
    await readyEvents(env.DB);
    const writes = [env.DB.prepare('INSERT INTO events (day, name, device, n) VALUES (?, ?, ?, 1) ON CONFLICT (day, name, device) DO UPDATE SET n = n + 1').bind(day, name, device)];
    if (source) writes.push(env.DB.prepare('INSERT INTO event_refs (day, source, n) VALUES (?, ?, 1) ON CONFLICT (day, source) DO UPDATE SET n = n + 1').bind(day, source));
    const preset = PRESET_KINDS[name] && typeof body.p === 'string' && /^[a-z0-9][a-z0-9-]{1,59}$/.test(body.p) ? body.p : '';
    if (preset) {
      const app = APPS.has(body.a) ? body.a : 'site';
      writes.push(env.DB.prepare('INSERT INTO preset_events (day, preset, kind, app, device, n) VALUES (?, ?, ?, ?, ?, 1) ON CONFLICT (day, preset, kind, app, device) DO UPDATE SET n = n + 1').bind(day, preset, PRESET_KINDS[name], app, device));
    }
    await env.DB.batch(writes);
  } catch (e) {
    console.warn('event not counted', e.message);
  }
  return ok();
}
