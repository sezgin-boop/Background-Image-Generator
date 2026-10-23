// Cloudflare Pages Function at /api/showcase/*: "Made with Hueloop", work people chose to share. After
// an export the studio and Layouts ask whether to add it to the showcase; a signed-in person can send
// a picture of it (with the name to credit, if any). Nothing is public until approved at
// hueloop.app/stats; approved pictures show on the home page.
//
// Endpoints:
//   POST /api/showcase                 {image, app, preset, name, credit, consent: true}  (signed in)
//   GET  /api/showcase                 the approved work, newest first (public)
//   GET  /api/showcase/img/<id>        a picture: approved ones for everyone, any with the stats key
//   GET  /api/showcase/review          everything waiting and approved (stats key)
//   POST /api/showcase/review          {id, status: 'approved' | 'rejected' | 'deleted'} (stats key)
//
// Settings: DB (shared with accounts) and STATS_KEY (functions/api/stats.js) for reviewing.

import { json, fromOwnSite } from '../license.js';
import { ready, currentUser, throttled } from '../account/[[path]].js';
import { sameKey } from '../stats.js';

const SCHEMA = [
  `CREATE TABLE IF NOT EXISTS showcase (
    id TEXT PRIMARY KEY, user_id TEXT NOT NULL, created INTEGER NOT NULL, app TEXT NOT NULL,
    preset TEXT NOT NULL DEFAULT '', name TEXT NOT NULL DEFAULT '', credit TEXT NOT NULL DEFAULT '',
    w INTEGER NOT NULL, h INTEGER NOT NULL, mime TEXT NOT NULL, img TEXT NOT NULL,
    status TEXT NOT NULL DEFAULT 'pending', reviewed INTEGER NOT NULL DEFAULT 0)`,
  'CREATE INDEX IF NOT EXISTS showcase_status ON showcase (status, created)',
];
let schemaReady = null;
function readyShowcase(db) {
  schemaReady ||= db.batch(SCHEMA.map((q) => db.prepare(q))).catch((e) => {
    schemaReady = null;
    throw e;
  });
  return schemaReady;
}

const MAX_IMAGE = 600 * 1024; // base64 characters: a picture of about 450 KB
const PER_DAY = 5;
const MAX_WAITING = 10; // per person, not yet reviewed
const APPS = new Set(['studio', 'layouts']);
const clean = (v, n) => (typeof v === 'string' ? v.replace(/[\u0000-\u001f<>]/g, '').replace(/\s+/g, ' ').trim().slice(0, n) : '');
const reviewer = (request, env) => !!env.STATS_KEY && sameKey((request.headers.get('Authorization') || '').replace(/^Bearer\s+/i, ''), env.STATS_KEY);
const fields = 'id, created, app, preset, name, credit, w, h';

async function submit(env, db, request) {
  const user = await currentUser(db, request);
  if (!user) return json({ ok: false, error: 'Please sign in first.' }, 401);
  let body;
  try {
    body = await request.json();
  } catch {
    return json({ ok: false, error: 'Bad request.' }, 400);
  }
  if (body?.consent !== true) return json({ ok: false, error: 'Please agree to have it shown first.' }, 400);
  const m = typeof body.image === 'string' && body.image.match(/^data:(image\/(?:jpeg|webp));base64,([A-Za-z0-9+/=]+)$/);
  if (!m || m[2].length > MAX_IMAGE) return json({ ok: false, error: 'That picture can’t be sent.' }, 400);
  const w = Math.round(Number(body.w));
  const h = Math.round(Number(body.h));
  if (!(w >= 64 && w <= 2000 && h >= 64 && h <= 2000)) return json({ ok: false, error: 'That picture can’t be sent.' }, 400);
  const app = APPS.has(body.app) ? body.app : 'studio';
  if (await throttled(db, `showcase:${user.id}`, PER_DAY, 864e5)) return json({ ok: false, error: `You can share ${PER_DAY} a day. Try again tomorrow.` }, 429);
  const waiting = await db.prepare("SELECT COUNT(*) AS n FROM showcase WHERE user_id = ? AND status = 'pending'").bind(user.id).first();
  if ((waiting?.n || 0) >= MAX_WAITING) return json({ ok: false, error: 'You have several waiting to be looked at already. Thank you!' }, 429);
  const id = crypto.randomUUID().replace(/-/g, '').slice(0, 16);
  await db.prepare('INSERT INTO showcase (id, user_id, created, app, preset, name, credit, w, h, mime, img) VALUES (?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?)')
    .bind(id, user.id, Date.now(), app, clean(body.preset, 60).replace(/[^a-z0-9-]/g, ''), clean(body.name, 60), clean(body.credit, 40), w, h, m[1], m[2]).run();
  return json({ ok: true, id });
}

async function image(env, db, request, id) {
  if (!/^[a-f0-9]{16}$/.test(id)) return new Response('Not found', { status: 404 });
  const row = await db.prepare('SELECT mime, img, status FROM showcase WHERE id = ?').bind(id).first();
  const review = reviewer(request, env);
  if (!row || (row.status !== 'approved' && !review)) return new Response('Not found', { status: 404 });
  const bytes = Uint8Array.from(atob(row.img), (c) => c.charCodeAt(0));
  return new Response(bytes, {
    headers: {
      'Content-Type': row.mime,
      // Approved pictures don't change; ones under review aren't kept anywhere.
      'Cache-Control': row.status === 'approved' && !review ? 'public, max-age=86400' : 'no-store',
      'X-Content-Type-Options': 'nosniff',
    },
  });
}

export async function onRequest({ request, env, params }) {
  const route = (Array.isArray(params.path) ? params.path : [params.path]).filter(Boolean).join('/');
  const method = request.method;
  if (!env.DB) return json({ ok: false, error: 'The showcase isn’t set up.' }, 503);
  const db = env.DB;
  await ready(db);
  await readyShowcase(db);

  if (route === '' && method === 'GET') {
    const { results } = await db.prepare(`SELECT ${fields} FROM showcase WHERE status = 'approved' ORDER BY reviewed DESC LIMIT 24`).all();
    return json({ ok: true, items: results || [] }, 200, { 'Cache-Control': 'public, max-age=300' });
  }
  if (route.startsWith('img/') && method === 'GET') return image(env, db, request, route.slice(4));

  if (!fromOwnSite(request)) return json({ ok: false, error: 'Not allowed.' }, 403);
  if (route === '' && method === 'POST') {
    if (!(request.headers.get('Content-Type') || '').includes('application/json')) return json({ ok: false, error: 'Bad request.' }, 415);
    return submit(env, db, request);
  }
  if (route === 'review') {
    if (!reviewer(request, env)) return json({ ok: false, error: env.STATS_KEY ? 'That key isn’t right.' : 'Not found.' }, env.STATS_KEY ? 401 : 404);
    if (method === 'GET') {
      const { results } = await db.prepare(`SELECT ${fields}, status FROM showcase WHERE status IN ('pending', 'approved') ORDER BY created DESC LIMIT 200`).all();
      return json({ ok: true, items: results || [] });
    }
    if (method === 'POST') {
      const body = await request.json().catch(() => ({}));
      if (typeof body.id !== 'string' || !/^[a-f0-9]{16}$/.test(body.id)) return json({ ok: false, error: 'Bad request.' }, 400);
      if (body.status === 'deleted') await db.prepare('DELETE FROM showcase WHERE id = ?').bind(body.id).run();
      else if (body.status === 'approved' || body.status === 'rejected') {
        await db.prepare('UPDATE showcase SET status = ?, reviewed = ? WHERE id = ?').bind(body.status, Date.now(), body.id).run();
        // A turned-down picture isn't kept.
        if (body.status === 'rejected') await db.prepare("UPDATE showcase SET img = '' WHERE id = ?").bind(body.id).run();
      } else return json({ ok: false, error: 'Bad request.' }, 400);
      return json({ ok: true });
    }
  }
  return json({ ok: false, error: 'Not found.' }, 404);
}
