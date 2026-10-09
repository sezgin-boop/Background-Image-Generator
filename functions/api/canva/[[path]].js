// Cloudflare Pages Function at /api/canva/*: the Hueloop app inside Canva (integrations/canva).
//
// People use the app straight away, without a Hueloop account: Canva gives the app a token that
// says which Canva user is asking (a JWT signed by Canva, checked here against Canva's public
// keys), and their free backgrounds are counted by it (5 a day, 20 a month, like the site). Linking
// a Hueloop account (Canva's sign-in window, see functions/api/oauth) brings Pro: the app then also
// sends that account's token, and a valid Pro license makes everything unlimited.
//
// Settings (Cloudflare → your Pages project → Settings):
//   CANVA_APP_ID      the app's id from Canva's Developer Portal (its tokens are checked against it)
//   CANVA_APP_ORIGIN  optional: the app's origin (https://app-….canva-apps.com) allowed to call here;
//                     without it any Canva app origin is allowed (the token check still applies)
//   DB                the same D1 database as the accounts (tables are created on first use)
//
// Requests: "Authorization: Bearer <Canva user token>", and once linked "X-Hueloop-Session: <token>".
// Endpoints (JSON): GET me · POST export {kind} · POST export-release

import { json, sha256Hex } from '../license.js';
import { ready as accountsReady, userForSession, refreshPro } from '../account/[[path]].js';

const FREE_DAY = 5;
const FREE_MONTH = 20;
const CANVA_API = 'https://api.canva.com';
const JWKS_TTL = 60 * 60 * 1000;

const SCHEMA = [
  'CREATE TABLE IF NOT EXISTS canva_usage (canva_user TEXT NOT NULL, day TEXT NOT NULL, count INTEGER NOT NULL, PRIMARY KEY (canva_user, day))',
  'CREATE TABLE IF NOT EXISTS canva_reserved (canva_user TEXT PRIMARY KEY, at INTEGER NOT NULL)',
];
let schemaReady = null;
function ready(db) {
  schemaReady ||= db.batch(SCHEMA.map((q) => db.prepare(q))).catch((e) => {
    schemaReady = null;
    throw e;
  });
  return schemaReady;
}

const now = () => Date.now();
const today = () => new Date().toISOString().slice(0, 10);

// ---------------------------------------------------------------- CORS

/** The app's origin, if it may call here. */
function allowedOrigin(env, request) {
  const origin = request.headers.get('Origin') || '';
  if (env.CANVA_APP_ORIGIN) return origin === env.CANVA_APP_ORIGIN ? origin : '';
  return /^https:\/\/app-[a-z0-9]+\.canva-apps\.com$/i.test(origin) ? origin : '';
}
function cors(origin) {
  return origin ? {
    'Access-Control-Allow-Origin': origin,
    'Access-Control-Allow-Methods': 'GET, POST, OPTIONS',
    'Access-Control-Allow-Headers': 'Authorization, Content-Type, X-Hueloop-Session',
    'Access-Control-Max-Age': '600',
    Vary: 'Origin',
  } : {};
}

// ---------------------------------------------------------------- Canva user tokens

const b64urlBytes = (s) => {
  const b = atob(s.replace(/-/g, '+').replace(/_/g, '/') + '==='.slice((s.length + 3) % 4));
  return Uint8Array.from(b, (c) => c.charCodeAt(0));
};
const b64urlJson = (s) => JSON.parse(new TextDecoder().decode(b64urlBytes(s)));

// Canva's public keys for this app, kept for an hour (fetched again for a key not seen yet).
const jwks = { keys: null, at: 0 };
async function canvaKey(env, kid) {
  const find = () => jwks.keys?.find((k) => k.kid === kid);
  if (!find() || now() - jwks.at > JWKS_TTL) {
    const res = await fetch(`${env.CANVA_API_BASE || CANVA_API}/rest/v1/apps/${encodeURIComponent(env.CANVA_APP_ID)}/jwks`);
    if (!res.ok) throw new Error(`jwks ${res.status}`);
    const data = await res.json();
    jwks.keys = Array.isArray(data.keys) ? data.keys : [];
    jwks.at = now();
  }
  return find() || null;
}

/** Check a Canva user token: { userId, brandId } or null. */
export async function verifyCanvaUser(env, token) {
  if (!token || token.length > 4096 || !env.CANVA_APP_ID) return null;
  const parts = token.split('.');
  if (parts.length !== 3) return null;
  let header;
  let payload;
  try {
    header = b64urlJson(parts[0]);
    payload = b64urlJson(parts[1]);
  } catch {
    return null;
  }
  if (header.alg !== 'RS256' || !header.kid) return null;
  const jwk = await canvaKey(env, header.kid).catch(() => null);
  if (!jwk) return null;
  const key = await crypto.subtle.importKey('jwk', { kty: jwk.kty, n: jwk.n, e: jwk.e, alg: 'RS256', ext: true }, { name: 'RSASSA-PKCS1-v1_5', hash: 'SHA-256' }, false, ['verify']);
  const ok = await crypto.subtle.verify('RSASSA-PKCS1-v1_5', key, b64urlBytes(parts[2]), new TextEncoder().encode(`${parts[0]}.${parts[1]}`));
  if (!ok) return null;
  const t = now() / 1000;
  const aud = Array.isArray(payload.aud) ? payload.aud : [payload.aud];
  if (!aud.includes(env.CANVA_APP_ID)) return null;
  if (payload.exp != null && payload.exp < t) return null;
  if (payload.iat != null && payload.iat > t + 60) return null;
  if (payload.nbf != null && payload.nbf > t + 60) return null;
  if (typeof payload.userId !== 'string' || typeof payload.brandId !== 'string') return null;
  return { userId: payload.userId, brandId: payload.brandId };
}

// ---------------------------------------------------------------- allowance

async function usageOf(db, who) {
  const d = today();
  const day = await db.prepare('SELECT count FROM canva_usage WHERE canva_user = ? AND day = ?').bind(who, d).first();
  const month = await db.prepare('SELECT COALESCE(SUM(count), 0) AS n FROM canva_usage WHERE canva_user = ? AND day LIKE ?').bind(who, `${d.slice(0, 7)}-%`).first();
  return { day: day?.count || 0, month: month?.n || 0, dayLimit: FREE_DAY, monthLimit: FREE_MONTH };
}

/** The linked Hueloop account, its Pro checked as on the site: { email, pro } or null. */
async function linkedAccount(env, db, request) {
  const sid = (request.headers.get('X-Hueloop-Session') || '').trim();
  if (!sid) return null;
  await accountsReady(db);
  const user = await userForSession(db, sid);
  if (!user) return null;
  const u = await refreshPro(env, db, user);
  return { email: u.email, pro: !!(u.license_key && u.license_valid) };
}

export async function onRequest({ request, env, params }) {
  const origin = allowedOrigin(env, request);
  const headers = cors(origin);
  if (request.method === 'OPTIONS') return new Response(null, { status: origin ? 204 : 403, headers });
  // Only the Canva app calls here: from its own origin, or from no browser at all.
  if (request.headers.get('Origin') && !origin) return json({ ok: false, error: 'Not allowed.' }, 403);
  const db = env.DB;
  if (!db || !env.CANVA_APP_ID) return json({ ok: false, error: 'The Canva app isn’t set up on the server yet.' }, 503, headers);
  await ready(db);

  const auth = request.headers.get('Authorization') || '';
  const canva = await verifyCanvaUser(env, auth.replace(/^Bearer\s+/i, '').trim());
  if (!canva) return json({ ok: false, error: 'Please reopen the app.' }, 401, headers);
  // One count per person in Canva (the same person in two teams has two allowances).
  const who = await sha256Hex(`${canva.brandId}:${canva.userId}`);
  const route = (Array.isArray(params.path) ? params.path : [params.path]).filter(Boolean).join('/');
  const account = await linkedAccount(env, db, request);

  if (route === 'me' && request.method === 'GET') {
    return json({ ok: true, pro: !!account?.pro, account, usage: await usageOf(db, who) }, 200, headers);
  }
  if (route === 'export' && request.method === 'POST') {
    if (account?.pro) return json({ ok: true, pro: true, account }, 200, headers);
    const usage = await usageOf(db, who);
    if (usage.day >= FREE_DAY) return json({ ok: false, reason: 'day', usage, account }, 200, headers);
    if (usage.month >= FREE_MONTH) return json({ ok: false, reason: 'month', usage, account }, 200, headers);
    await db.batch([
      db.prepare('INSERT INTO canva_usage (canva_user, day, count) VALUES (?, ?, 1) ON CONFLICT (canva_user, day) DO UPDATE SET count = count + 1').bind(who, today()),
      db.prepare('INSERT OR REPLACE INTO canva_reserved (canva_user, at) VALUES (?, ?)').bind(who, now()),
    ]);
    return json({ ok: true, usage: { ...usage, day: usage.day + 1, month: usage.month + 1 }, account }, 200, headers);
  }
  if (route === 'export-release' && request.method === 'POST') {
    // A background that couldn't be added gives its count back (once, within 30 minutes).
    const r = await db.prepare('SELECT at FROM canva_reserved WHERE canva_user = ?').bind(who).first();
    if (!r || now() - r.at > 30 * 60e3) return json({ ok: false }, 200, headers);
    await db.batch([
      db.prepare('UPDATE canva_usage SET count = MAX(0, count - 1) WHERE canva_user = ? AND day = ?').bind(who, today()),
      db.prepare('DELETE FROM canva_reserved WHERE canva_user = ?').bind(who),
    ]);
    return json({ ok: true, usage: await usageOf(db, who) }, 200, headers);
  }
  return json({ ok: false, error: 'Not found.' }, 404, headers);
}
