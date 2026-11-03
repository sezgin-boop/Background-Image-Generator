// Cloudflare Pages Function at /api/link: short links for shared designs. A share link carries the
// whole design after the # (js/state.js encodeShare: `s=<base64url(deflate(json))>`), thousands of
// characters long; this keeps that text under a 7-character code, so the link is hueloop.app/d/<code>
// (functions/d/[code].js opens it in the studio).
//
//   POST /api/link {data}   → {ok, id}   the same design always gets the same code
//   GET  /api/link/<id>     → {ok, data}
//
// The code is the start of the design's SHA-256, so saving it again reuses its row; in the rare case
// two designs share a start, the code grows by two characters until it's free.
//
// Settings: DB, the D1 database binding shared with accounts (without it, POST answers 503 and the
// app copies the long link instead).

import { fromOwnSite } from '../license.js';

const SCHEMA = 'CREATE TABLE IF NOT EXISTS links (id TEXT PRIMARY KEY, data TEXT NOT NULL, created INTEGER NOT NULL)';
let schemaReady = null;
function ready(db) {
  schemaReady ||= db.prepare(SCHEMA).run().catch((e) => {
    schemaReady = null;
    throw e;
  });
  return schemaReady;
}

const MAX = 60000; // characters: a design is a few thousand; this leaves room and keeps rows small
const ALPHABET = '0123456789ABCDEFGHIJKLMNOPQRSTUVWXYZabcdefghijklmnopqrstuvwxyz';
// A loose limit per connection, kept in this worker's memory (no IP is stored anywhere).
const recent = new Map();
const PER_MINUTE = 30;

const json = (body, status = 200, cache = 'no-store') => new Response(JSON.stringify(body), { status, headers: { 'Content-Type': 'application/json', 'Cache-Control': cache } });

/** A share string the studio can open: s= or j= and base64url. */
export const isShare = (s) => typeof s === 'string' && s.length > 2 && s.length <= MAX && /^[sj]=[A-Za-z0-9_-]+$/.test(s);
export const isId = (s) => typeof s === 'string' && /^[0-9A-Za-z]{7,15}$/.test(s);

/** The design's code: its SHA-256 in base 62, as long as asked. */
async function codeOf(data, length) {
  const bytes = new Uint8Array(await crypto.subtle.digest('SHA-256', new TextEncoder().encode(data)));
  let n = 0n;
  for (const b of bytes) n = (n << 8n) | BigInt(b);
  let out = '';
  while (out.length < length) {
    out += ALPHABET[Number(n % 62n)];
    n /= 62n;
  }
  return out;
}

async function save(env, data) {
  for (let length = 7; length <= 15; length += 2) {
    const id = await codeOf(data, length);
    const row = await env.DB.prepare('SELECT data FROM links WHERE id = ?').bind(id).first();
    if (row?.data === data) return id;
    if (row) continue;
    await env.DB.prepare('INSERT OR IGNORE INTO links (id, data, created) VALUES (?, ?, ?)').bind(id, data, Date.now()).run();
    const now = await env.DB.prepare('SELECT data FROM links WHERE id = ?').bind(id).first();
    if (now?.data === data) return id;
  }
  throw new Error('no free code');
}

export async function load(env, id) {
  if (!env.DB || !isId(id)) return null;
  await ready(env.DB);
  const row = await env.DB.prepare('SELECT data FROM links WHERE id = ?').bind(id).first();
  return row?.data || null;
}

export async function onRequest({ request, env, params }) {
  const id = (params?.path || [])[0] || '';
  if (request.method === 'GET' && id) {
    const data = await load(env, id).catch(() => null);
    return data ? json({ ok: true, data }, 200, 'public, max-age=31536000, immutable') : json({ ok: false, error: 'No such link' }, 404);
  }
  if (request.method !== 'POST' || id) return json({ ok: false, error: 'Not found' }, 404);
  if (!fromOwnSite(request)) return json({ ok: false, error: 'Not allowed' }, 403);
  if (!env.DB) return json({ ok: false, error: 'Short links are off' }, 503);
  const ip = request.headers.get('CF-Connecting-IP') || 'local';
  const minute = Math.floor(Date.now() / 60e3);
  const seen = recent.get(ip);
  if (seen && seen.m === minute && seen.n >= PER_MINUTE) return json({ ok: false, error: 'Too many links, try again in a minute' }, 429);
  recent.set(ip, seen && seen.m === minute ? { m: minute, n: seen.n + 1 } : { m: minute, n: 1 });
  if (recent.size > 5000) recent.clear();
  let body;
  try {
    body = JSON.parse((await request.text()).slice(0, MAX + 100));
  } catch {
    return json({ ok: false, error: 'Bad request' }, 400);
  }
  if (!isShare(body?.data)) return json({ ok: false, error: 'Not a design' }, 400);
  try {
    await ready(env.DB);
    return json({ ok: true, id: await save(env, body.data) });
  } catch (e) {
    console.warn('link not saved', e.message);
    return json({ ok: false, error: 'Could not save the link' }, 500);
  }
}
