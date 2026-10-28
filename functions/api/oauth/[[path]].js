// Cloudflare Pages Function at /api/oauth/*: Hueloop as a sign-in provider (OAuth 2.0 with PKCE),
// so the Canva app can link a Hueloop account (and its Pro) through Canva's own sign-in window.
//
//  1. Canva opens https://hueloop.app/canva/connect?client_id=…&redirect_uri=…&state=…&code_challenge=…
//     (canva/connect.html): people sign in with their email code there and press Connect.
//  2. That page asks POST /api/oauth/authorize for a one-time code and goes back to Canva with it.
//  3. Canva's server trades the code at POST /api/oauth/token for an access token (a Hueloop session)
//     and a refresh token; the app sends the access token to /api/canva as X-Hueloop-Session.
//
// Settings (Cloudflare → your Pages project → Settings), the same values as in Canva's Developer
// Portal (Inside Canva → Auth providers):
//   OAUTH_CLIENT_ID      any long random id, e.g. hueloop-canva
//   OAUTH_CLIENT_SECRET  (secret) a long random string
//   OAUTH_REDIRECT_URI   optional: Canva's Redirect URL shown in the portal; without it any
//                        https://www.canva.com/ address is accepted
//
// Endpoints: POST authorize {client_id, redirect_uri, state, code_challenge, code_challenge_method}
// (JSON, from the connect page, signed in) · POST token (form: grant_type authorization_code or
// refresh_token) · POST revoke (form: token)

import { json, sha256Hex, fromOwnSite } from '../license.js';
import { ready as accountsReady, currentUser, randomToken, throttled, SESSION_TTL } from '../account/[[path]].js';

const CODE_TTL = 5 * 60 * 1000;
const REFRESH_TTL = 365 * 24 * 3600 * 1000;

const SCHEMA = [
  `CREATE TABLE IF NOT EXISTS oauth_codes (code_hash TEXT PRIMARY KEY, user_id TEXT NOT NULL, client_id TEXT NOT NULL,
    redirect_uri TEXT NOT NULL, challenge TEXT NOT NULL, method TEXT NOT NULL, scope TEXT NOT NULL, expires INTEGER NOT NULL)`,
  'CREATE TABLE IF NOT EXISTS oauth_refresh (token_hash TEXT PRIMARY KEY, user_id TEXT NOT NULL, client_id TEXT NOT NULL, expires INTEGER NOT NULL)',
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
const oauthError = (error, description, status = 400) => json({ error, error_description: description }, status);

/** Is this redirect address one Canva gave us? */
function redirectOk(env, uri) {
  if (typeof uri !== 'string' || uri.length > 500) return false;
  if (env.OAUTH_REDIRECT_URI) return uri === env.OAUTH_REDIRECT_URI;
  try {
    const u = new URL(uri);
    return u.protocol === 'https:' && (u.host === 'www.canva.com' || u.host === 'canva.com');
  } catch {
    return false;
  }
}

/** Constant-time comparison of two strings. */
function same(a, b) {
  if (typeof a !== 'string' || typeof b !== 'string' || a.length !== b.length) return false;
  let d = 0;
  for (let i = 0; i < a.length; i++) d |= a.charCodeAt(i) ^ b.charCodeAt(i);
  return d === 0;
}

/** The client's id and secret, from a Basic header or the form. */
function clientOf(request, form) {
  const auth = request.headers.get('Authorization') || '';
  if (/^Basic\s+/i.test(auth)) {
    try {
      const [id, secret] = atob(auth.replace(/^Basic\s+/i, '')).split(':');
      return { id: decodeURIComponent(id || ''), secret: decodeURIComponent(secret || '') };
    } catch {
      return { id: '', secret: '' };
    }
  }
  return { id: form.get('client_id') || '', secret: form.get('client_secret') || '' };
}

async function pkce(verifier) {
  const d = await crypto.subtle.digest('SHA-256', new TextEncoder().encode(verifier));
  return btoa(String.fromCharCode(...new Uint8Array(d))).replace(/\+/g, '-').replace(/\//g, '_').replace(/=+$/, '');
}

/** A new access token (a Hueloop session, like signing in) and refresh token for this user. */
async function issue(db, userId, clientId) {
  const access = randomToken();
  const refresh = randomToken();
  await db.batch([
    db.prepare('INSERT INTO sessions (id_hash, user_id, expires) VALUES (?, ?, ?)').bind(await sha256Hex(access), userId, now() + SESSION_TTL),
    db.prepare('INSERT INTO oauth_refresh (token_hash, user_id, client_id, expires) VALUES (?, ?, ?, ?)').bind(await sha256Hex(refresh), userId, clientId, now() + REFRESH_TTL),
  ]);
  return json({ access_token: access, token_type: 'Bearer', expires_in: Math.floor(SESSION_TTL / 1000), refresh_token: refresh, scope: 'account' });
}

async function authorize(env, db, request) {
  if (!fromOwnSite(request)) return json({ ok: false, error: 'Not allowed.' }, 403);
  if (!(request.headers.get('Content-Type') || '').includes('application/json')) return json({ ok: false, error: 'Bad request.' }, 415);
  let body;
  try {
    body = await request.json();
  } catch {
    return json({ ok: false, error: 'Bad request.' }, 400);
  }
  const user = await currentUser(db, request);
  if (!user) return json({ ok: false, error: 'Please sign in first.', signedIn: false }, 401);
  // A session from an access link can't hand the account to another app (taking the link back
  // wouldn't reach that app's session).
  if (user.via_link) return json({ ok: false, error: 'Only the account’s owner can connect it to another app. Sign in with your email.' }, 403);
  if (!env.OAUTH_CLIENT_ID || body.client_id !== env.OAUTH_CLIENT_ID) return json({ ok: false, error: 'This app isn’t known to Hueloop.' }, 400);
  if (!redirectOk(env, body.redirect_uri)) return json({ ok: false, error: 'This sign-in link isn’t valid.' }, 400);
  // PKCE when Canva sends a challenge (its default); without one, the client secret alone protects
  // the code, as Canva's server trades it.
  const challenge = typeof body.code_challenge === 'string' ? body.code_challenge : '';
  const method = !challenge ? 'none' : body.code_challenge_method === 'plain' ? 'plain' : 'S256';
  if (challenge && !/^[A-Za-z0-9._~-]{43,128}$/.test(challenge)) return json({ ok: false, error: 'This sign-in link isn’t valid.' }, 400);
  if (typeof body.state === 'string' && body.state.length > 4096) return json({ ok: false, error: 'This sign-in link isn’t valid.' }, 400);
  const state = typeof body.state === 'string' ? body.state : '';
  const code = randomToken();
  await db.prepare('INSERT INTO oauth_codes (code_hash, user_id, client_id, redirect_uri, challenge, method, scope, expires) VALUES (?, ?, ?, ?, ?, ?, ?, ?)')
    .bind(await sha256Hex(code), user.id, body.client_id, body.redirect_uri, challenge, method, String(body.scope || '').slice(0, 200), now() + CODE_TTL).run();
  const back = new URL(body.redirect_uri);
  back.searchParams.set('code', code);
  if (state) back.searchParams.set('state', state);
  return json({ ok: true, redirect: back.toString() });
}

async function token(env, db, request) {
  const form = new URLSearchParams(await request.text());
  const client = clientOf(request, form);
  if (!env.OAUTH_CLIENT_ID || !env.OAUTH_CLIENT_SECRET || client.id !== env.OAUTH_CLIENT_ID || !same(client.secret, env.OAUTH_CLIENT_SECRET)) {
    return oauthError('invalid_client', 'Unknown client.', 401);
  }
  const ip = request.headers.get('CF-Connecting-IP') || 'local';
  if (await throttled(db, `oauth:${ip}`, 300, 3600e3)) return oauthError('slow_down', 'Too many requests.', 429);
  const grant = form.get('grant_type');
  if (grant === 'authorization_code') {
    const code = form.get('code') || '';
    const row = await db.prepare('SELECT * FROM oauth_codes WHERE code_hash = ?').bind(await sha256Hex(code)).first();
    if (row) await db.prepare('DELETE FROM oauth_codes WHERE code_hash = ?').bind(row.code_hash).run(); // codes work once
    if (!row || row.expires < now() || row.client_id !== client.id) return oauthError('invalid_grant', 'This code has expired.');
    const redirect = form.get('redirect_uri');
    if (redirect && redirect !== row.redirect_uri) return oauthError('invalid_grant', 'Redirect address mismatch.');
    if (row.method !== 'none') {
      const verifier = form.get('code_verifier') || '';
      const expected = row.method === 'plain' ? verifier : await pkce(verifier);
      if (!verifier || !same(expected, row.challenge)) return oauthError('invalid_grant', 'Code verifier mismatch.');
    }
    if (Math.random() < 0.05) await db.prepare('DELETE FROM oauth_codes WHERE expires < ?').bind(now()).run();
    return issue(db, row.user_id, client.id);
  }
  if (grant === 'refresh_token') {
    const hash = await sha256Hex(form.get('refresh_token') || '');
    const row = await db.prepare('SELECT * FROM oauth_refresh WHERE token_hash = ?').bind(hash).first();
    if (!row || row.expires < now() || row.client_id !== client.id) return oauthError('invalid_grant', 'Please connect your Hueloop account again.');
    await db.prepare('DELETE FROM oauth_refresh WHERE token_hash = ?').bind(hash).run(); // refresh tokens rotate
    return issue(db, row.user_id, client.id);
  }
  return oauthError('unsupported_grant_type', 'Unsupported grant type.');
}

/** Disconnecting in Canva: the token (access or refresh) stops working. */
async function revoke(env, db, request) {
  const form = new URLSearchParams(await request.text());
  const client = clientOf(request, form);
  if (!env.OAUTH_CLIENT_ID || client.id !== env.OAUTH_CLIENT_ID || !same(client.secret, env.OAUTH_CLIENT_SECRET || '')) return oauthError('invalid_client', 'Unknown client.', 401);
  const hash = await sha256Hex(form.get('token') || '');
  await db.batch([
    db.prepare('DELETE FROM sessions WHERE id_hash = ?').bind(hash),
    db.prepare('DELETE FROM oauth_refresh WHERE token_hash = ?').bind(hash),
  ]);
  return new Response(null, { status: 200 });
}

export async function onRequest({ request, env, params }) {
  const db = env.DB;
  if (!db) return json({ ok: false, error: 'Accounts aren’t set up yet.' }, 503);
  await accountsReady(db);
  await ready(db);
  const route = (Array.isArray(params.path) ? params.path : [params.path]).filter(Boolean).join('/');
  if (request.method !== 'POST') return json({ ok: false, error: 'Not found.' }, 404);
  if (route === 'authorize') return authorize(env, db, request);
  if (route === 'token') return token(env, db, request);
  if (route === 'revoke') return revoke(env, db, request);
  return json({ ok: false, error: 'Not found.' }, 404);
}
