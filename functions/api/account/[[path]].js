// Cloudflare Pages Function at /api/account/*: Hueloop accounts. People sign in with their email
// (a 6-digit code or a one-click link, no password), and their account keeps their favorite presets,
// their saved designs, their free export count (3 a day, 15 a month in the studio; 2 a day in
// Layouts) and their Pro license, on every device.
//
// Settings (Cloudflare → your Pages project → Settings):
//   DB              a D1 database binding (Bindings → D1 database, variable name DB). The tables are
//                   created on first use.
//   RESEND_API_KEY  (secret) an API key from resend.com, which sends the sign-in emails.
//   EMAIL_FROM      optional sender, e.g. "Hueloop <login@hueloop.app>" (the domain must be verified in Resend).
//   LS_API_KEY      optional (secret) a Lemon Squeezy API key: buyers who sign in with the email they
//                   bought with get Pro automatically, without pasting their key, and every purchase is
//                   copied into our own records once a day (functions/api/purchases.js).
// Plus the license settings described in functions/api/license.js. Accounts switch on once DB and
// RESEND_API_KEY are both set; until then the app runs without accounts.
//
// Endpoints (JSON): GET me · POST start {email, app, news, terms} · POST verify {email, code} or {token} · POST logout
// · PUT news {on, source} (news emails: yes or no, see functions/api/mail.js)
// · PUT favorites {ids} · POST export {kind, app} · POST export-release {app} · POST license {key} · DELETE license
// (app 'layouts' counts against Layouts' own daily allowance)
// · GET designs · PUT designs/<id> {name, data} · DELETE designs/<id>
// · GET brand · PUT brand {brand} (the Layouts brand kit: details, logo, colors, fonts)
// · PUT send/ae {name, data} · GET send/ae?after=<ms> (Send to After Effects: the studio hands a design
//   to the After Effects panel signed in to the same account; only the latest one is kept)
// · POST ai-variation {name, kind, prompt, numbers, colors, ticket?} (AI variations: see functions/api/ai.js;
//   with closer: true, image and current, Make it closer: one more correction pass, counted as an AI use)
// · POST ai-pick {prompt, catalog} (Create with AI: the presets to start from, and a ticket that makes
//   the ai-variation that follows part of the same AI use)
// · GET access-links · POST access-links {label, days} · DELETE access-links/<id> · POST access {token}
//   (access links: the account owner lets someone else, e.g. their video editor, use the account
//   without its email; see "access links" below)
//
// Sessions travel in a cookie on the site. Inside a Figma plugin's panel the browser keeps no
// cookie for hueloop.app, so there the session is a token instead: verify with {client: 'token'}
// answers with sessionToken, and later requests send it as "Authorization: Bearer <token>".

import { json, sha256Hex, fromOwnSite, isKey, signToken, checkKey, lsApi, notOurs } from '../license.js';
import { recordForEmail, isActive, lsClosed, syncIfDue } from '../purchases.js';
import { aiOn, aiLimits, cleanSpec, createVariation, cleanBrief, pickPresets } from '../ai.js';
import { newsOf, setNews, savePending, applyPending } from '../mail.js';

const FREE_DAY = 3;
const FREE_MONTH = 15;
// Layouts is free to use, with its own allowance of exports a day (Pro: unlimited).
const FREE_LAYOUT_DAY = 2;
const CODE_TTL = 15 * 60 * 1000;
export const SESSION_TTL = 60 * 24 * 3600 * 1000;
const LICENSE_RECHECK = 24 * 3600 * 1000;
const COOKIE = 'hl_session';
const MAX_DESIGNS = 100;
const MAX_DESIGN_SIZE = 60000; // a saved design is a share-link payload, usually 2 to 6 KB
const MAX_BRAND_SIZE = 420000; // a brand kit with its logo (a picture up to 512 px)

const SCHEMA = [
  `CREATE TABLE IF NOT EXISTS users (
    id TEXT PRIMARY KEY, email TEXT UNIQUE NOT NULL, created INTEGER NOT NULL,
    favorites TEXT NOT NULL DEFAULT '[]',
    license_key TEXT, license_instance TEXT, license_plan TEXT, license_valid INTEGER NOT NULL DEFAULT 0,
    license_checked INTEGER NOT NULL DEFAULT 0, license_source TEXT, reserved_at INTEGER NOT NULL DEFAULT 0)`,
  `CREATE TABLE IF NOT EXISTS login_codes (
    email TEXT PRIMARY KEY, code_hash TEXT NOT NULL, link_hash TEXT NOT NULL, expires INTEGER NOT NULL,
    attempts INTEGER NOT NULL DEFAULT 0, sent INTEGER NOT NULL, sends INTEGER NOT NULL DEFAULT 1, window INTEGER NOT NULL)`,
  'CREATE TABLE IF NOT EXISTS sessions (id_hash TEXT PRIMARY KEY, user_id TEXT NOT NULL, expires INTEGER NOT NULL)',
  'CREATE TABLE IF NOT EXISTS usage (user_id TEXT NOT NULL, day TEXT NOT NULL, count INTEGER NOT NULL, PRIMARY KEY (user_id, day))',
  'CREATE TABLE IF NOT EXISTS throttle (k TEXT PRIMARY KEY, count INTEGER NOT NULL, reset INTEGER NOT NULL)',
  `CREATE TABLE IF NOT EXISTS designs (
    user_id TEXT NOT NULL, id TEXT NOT NULL, name TEXT NOT NULL, data TEXT NOT NULL, updated INTEGER NOT NULL,
    PRIMARY KEY (user_id, id))`,
  'CREATE TABLE IF NOT EXISTS ai_usage (user_id TEXT NOT NULL, day TEXT NOT NULL, count INTEGER NOT NULL, PRIMARY KEY (user_id, day))',
  'CREATE TABLE IF NOT EXISTS layout_usage (user_id TEXT NOT NULL, day TEXT NOT NULL, count INTEGER NOT NULL, PRIMARY KEY (user_id, day))',
  'CREATE TABLE IF NOT EXISTS brands (user_id TEXT PRIMARY KEY, data TEXT NOT NULL, updated INTEGER NOT NULL)',
  'CREATE TABLE IF NOT EXISTS ai_tickets (hash TEXT PRIMARY KEY, user_id TEXT NOT NULL, expires INTEGER NOT NULL)',
  'CREATE TABLE IF NOT EXISTS sends (user_id TEXT NOT NULL, app TEXT NOT NULL, name TEXT NOT NULL, data TEXT NOT NULL, sent INTEGER NOT NULL, PRIMARY KEY (user_id, app))',
  `CREATE TABLE IF NOT EXISTS access_links (
    id TEXT PRIMARY KEY, user_id TEXT NOT NULL, token_hash TEXT UNIQUE NOT NULL, label TEXT NOT NULL,
    created INTEGER NOT NULL, expires INTEGER NOT NULL, last_used INTEGER NOT NULL DEFAULT 0)`,
  // The sessions opened with an access link, so taking the link back signs them all out.
  'CREATE TABLE IF NOT EXISTS link_sessions (id_hash TEXT PRIMARY KEY, link_id TEXT NOT NULL)',
];
let schemaReady = null;
export function ready(db) {
  schemaReady ||= db.batch(SCHEMA.map((q) => db.prepare(q))).catch((e) => {
    schemaReady = null;
    throw e;
  });
  return schemaReady;
}

// ---------------------------------------------------------------- helpers

const now = () => Date.now();
const today = () => new Date().toISOString().slice(0, 10);
const cleanEmail = (e) => (typeof e === 'string' ? e.trim().toLowerCase() : '');
const validEmail = (e) => e.length <= 254 && /^[^\s@]+@[^\s@]+\.[^\s@]{2,}$/.test(e);

export function randomToken(bytes = 32) {
  const a = crypto.getRandomValues(new Uint8Array(bytes));
  return btoa(String.fromCharCode(...a)).replace(/\+/g, '-').replace(/\//g, '_').replace(/=+$/, '');
}
function randomCode() {
  const n = crypto.getRandomValues(new Uint32Array(1))[0] % 1000000;
  return String(n).padStart(6, '0');
}

function cookieValue(request, name) {
  const m = (request.headers.get('Cookie') || '').match(new RegExp(`(?:^|;\\s*)${name}=([^;]+)`));
  return m ? m[1] : '';
}
function sessionCookie(value, maxAgeMs) {
  return `${COOKIE}=${value}; Path=/; HttpOnly; Secure; SameSite=Lax; Max-Age=${Math.max(0, Math.floor(maxAgeMs / 1000))}`;
}

/** Count an action for a key (an IP or an email) and say whether it is over `limit` per `windowMs`. */
export async function throttled(db, k, limit, windowMs) {
  const t = now();
  const row = await db.prepare('SELECT count, reset FROM throttle WHERE k = ?').bind(k).first();
  if (!row || row.reset < t) {
    await db.prepare('INSERT OR REPLACE INTO throttle (k, count, reset) VALUES (?, 1, ?)').bind(k, t + windowMs).run();
    return false;
  }
  if (row.count >= limit) return true;
  await db.prepare('UPDATE throttle SET count = count + 1 WHERE k = ?').bind(k).run();
  return false;
}

/** The session id: a Bearer token (plugins), else the cookie (the site). */
function sessionId(request) {
  const auth = request.headers.get('Authorization') || '';
  if (/^Bearer\s+/i.test(auth)) return auth.replace(/^Bearer\s+/i, '').trim();
  return cookieValue(request, COOKIE);
}

/** The signed-in user for a session id (a cookie's or a token's), or null. */
export async function userForSession(db, sid) {
  if (!sid || sid.length > 100) return null;
  const s = await db.prepare('SELECT user_id, expires FROM sessions WHERE id_hash = ?').bind(await sha256Hex(sid)).first();
  if (!s || s.expires < now()) return null;
  return db.prepare('SELECT * FROM users WHERE id = ?').bind(s.user_id).first();
}

/** The signed-in user, with `via_link` set when the session came from an access link. */
export async function currentUser(db, request) {
  const sid = sessionId(request);
  if (!sid || sid.length > 100) return null;
  const s = await db.prepare('SELECT s.user_id, s.expires, l.link_id FROM sessions s LEFT JOIN link_sessions l ON l.id_hash = s.id_hash WHERE s.id_hash = ?')
    .bind(await sha256Hex(sid)).first();
  if (!s || s.expires < now()) return null;
  const user = await db.prepare('SELECT * FROM users WHERE id = ?').bind(s.user_id).first();
  return user && s.link_id ? { ...user, via_link: s.link_id } : user;
}

async function usageOf(db, user) {
  const d = today();
  const day = await db.prepare('SELECT count FROM usage WHERE user_id = ? AND day = ?').bind(user.id, d).first();
  const month = await db.prepare('SELECT COALESCE(SUM(count), 0) AS n FROM usage WHERE user_id = ? AND day LIKE ?').bind(user.id, `${d.slice(0, 7)}-%`).first();
  const layout = await db.prepare('SELECT count FROM layout_usage WHERE user_id = ? AND day = ?').bind(user.id, d).first();
  return { day: day?.count || 0, month: month?.n || 0, dayLimit: FREE_DAY, monthLimit: FREE_MONTH, layoutDay: layout?.count || 0, layoutDayLimit: FREE_LAYOUT_DAY };
}

/** Find a Pro license bought with this email (needs LS_API_KEY). Returns the key or ''. */
async function licenseForEmail(env, email) {
  if (!env.LS_API_KEY) return '';
  const api = (path) => fetch(`${lsApi(env)}/${path}`, {
    headers: { Accept: 'application/vnd.api+json', Authorization: `Bearer ${env.LS_API_KEY}` },
  }).then((r) => (r.ok ? r.json() : null)).catch(() => null);
  const orders = await api(`orders?filter[user_email]=${encodeURIComponent(email)}`);
  for (const o of orders?.data || []) {
    if (o.attributes?.status !== 'paid') continue;
    const keys = await api(`license-keys?filter[order_id]=${encodeURIComponent(o.id)}`);
    for (const k of keys?.data || []) {
      const a = k.attributes || {};
      if ((a.status === 'active' || a.status === 'inactive') && !notOurs(env, a) && isKey(a.key)) return a.key;
    }
  }
  return '';
}

/** A Pro key bought with this email: from our purchase records first, else from Lemon Squeezy. Returns the key or ''. */
async function keyForEmail(env, db, email) {
  const rec = await recordForEmail(db, email).catch(() => null);
  if (isActive(rec) && isKey(rec.license_key)) return rec.license_key;
  return lsClosed(env) ? '' : licenseForEmail(env, email);
}

/**
 * The account's Pro status, re-checked once a day: with our purchase records, and with Lemon Squeezy
 * (see checkKey). Keys found by the purchase email are validated without using an activation; keys
 * pasted in were activated once for the account.
 */
export async function refreshPro(env, db, user, { force = false } = {}) {
  let u = user;
  if (!u.license_key) {
    // A buyer who signs in with their purchase email gets Pro without pasting the key (checked daily).
    if (!force && now() - (u.license_checked || 0) < LICENSE_RECHECK) return u;
    const key = await keyForEmail(env, db, u.email);
    await db.prepare('UPDATE users SET license_checked = ? WHERE id = ?').bind(now(), u.id).run();
    if (!key) return { ...u, license_checked: now() };
    await db.prepare("UPDATE users SET license_key = ?, license_source = 'email', license_checked = 0 WHERE id = ?").bind(key, u.id).run();
    u = { ...u, license_key: key, license_source: 'email', license_checked: 0 };
  }
  if (!force && now() - (u.license_checked || 0) < LICENSE_RECHECK) return u;
  try {
    const r = await checkKey(env, 'validate', u.license_key, { instanceId: u.license_instance || '' });
    const valid = r.valid ? 1 : 0;
    await db.prepare('UPDATE users SET license_valid = ?, license_plan = ?, license_checked = ? WHERE id = ?').bind(valid, r.plan || u.license_plan || '', now(), u.id).run();
    return { ...u, license_valid: valid, license_plan: r.plan || u.license_plan, license_checked: now() };
  } catch {
    return u; // Lemon Squeezy unreachable and no record: keep what we knew
  }
}

async function publicAccount(env, db, user) {
  const pro = !!(user.license_key && user.license_valid);
  const ai = aiOn(env) ? { on: true, pro, ...(await aiLeft(env, db, user.id, pro)) } : { on: false };
  const instance = user.license_instance || 'account';
  return {
    signedIn: true,
    accounts: true,
    email: user.email,
    pro,
    license: pro ? { key: user.license_key, plan: user.license_plan || '', instanceId: instance, token: await signToken(env, user.license_key, instance, user.license_plan || '') } : null,
    favorites: safeList(user.favorites),
    usage: await usageOf(db, user),
    ai,
    // News emails: true, false, or null when never asked (the owner's choice; not shown to a link's user).
    ...(user.via_link ? {} : { news: await newsOf(db, user.id) }),
    // Signed in with someone's access link: the app hides what only the owner should do.
    ...(user.via_link ? { viaLink: true } : {}),
  };
}

function safeList(text) {
  try {
    const v = JSON.parse(text || '[]');
    return Array.isArray(v) ? v.filter((x) => typeof x === 'string' && /^[a-z0-9-]{1,40}$/.test(x)).slice(0, 200) : [];
  } catch {
    return [];
  }
}

async function sendEmail(env, request, to, code, link) {
  const from = env.EMAIL_FROM || 'Hueloop <login@hueloop.app>';
  const text = `Your Hueloop sign-in code is ${code}\n\nOr sign in with this link:\n${link}\n\nThe code and link work for 15 minutes. If you didn't ask to sign in, you can ignore this email.`;
  const html = `<!doctype html><html><body style="margin:0;background:#0b0b10;font-family:-apple-system,Segoe UI,Roboto,Arial,sans-serif;color:#e6e6ee">
<div style="max-width:440px;margin:0 auto;padding:36px 24px;text-align:center">
<div style="font-size:26px;font-weight:900;letter-spacing:-0.02em;color:#fff">hueloop</div>
<p style="margin:26px 0 8px;color:#b9b9c6;font-size:15px">Your sign-in code</p>
<div style="font-size:38px;font-weight:700;letter-spacing:0.18em;color:#fff;font-family:ui-monospace,Menlo,Consolas,monospace">${code}</div>
<p style="margin:26px 0"><a href="${link}" style="display:inline-block;padding:12px 22px;border-radius:10px;background:linear-gradient(90deg,#8b5cf6,#f43f8e);color:#fff;text-decoration:none;font-weight:600">Sign in to Hueloop</a></p>
<p style="color:#8a8a99;font-size:12.5px;line-height:1.6">The code and link work for 15 minutes.<br>If you didn't ask to sign in, you can ignore this email.</p>
</div></body></html>`;
  const res = await fetch('https://api.resend.com/emails', {
    method: 'POST',
    headers: { Authorization: `Bearer ${env.RESEND_API_KEY}`, 'Content-Type': 'application/json' },
    body: JSON.stringify({ from, to: [to], subject: `Your Hueloop sign-in code: ${code}`, text, html }),
  });
  if (!res.ok) throw new Error(`email ${res.status}`);
}

/** Local testing only: the code comes back in the response instead of an email. */
export const devMode = (env, request) => env.DEV_SHOW_LOGIN_CODE === '1' && /^(localhost|127\.0\.0\.1)(:\d+)?$/.test(new URL(request.url).host);

// ---------------------------------------------------------------- endpoints

async function start(env, db, request, body) {
  const email = cleanEmail(body.email);
  if (!validEmail(email)) return json({ ok: false, error: 'Please enter a valid email address.' }, 400);
  const ip = request.headers.get('CF-Connecting-IP') || 'local';
  if (await throttled(db, `start:${ip}`, 20, 3600e3)) return json({ ok: false, error: 'Too many sign-in emails. Please try again in an hour.' }, 429);
  const t = now();
  // Now and then, clear out expired limits and codes nobody used.
  if (Math.random() < 0.05) {
    await db.batch([
      db.prepare('DELETE FROM throttle WHERE reset < ?').bind(t),
      db.prepare('DELETE FROM login_codes WHERE expires < ?').bind(t - 3600e3),
    ]);
  }
  const prev = await db.prepare('SELECT sent, sends, window FROM login_codes WHERE email = ?').bind(email).first();
  if (prev && t - prev.sent < 30e3) return json({ ok: false, error: 'We just sent you a code. Wait a few seconds before asking for another.' }, 429);
  const inWindow = prev && t - prev.window < 3600e3;
  if (inWindow && prev.sends >= 6) return json({ ok: false, error: 'Too many codes for this email. Please try again in an hour.' }, 429);

  const dev = devMode(env, request);
  const code = randomCode();
  const token = randomToken();
  // The email's link opens the app the code was asked for in.
  const app = ['studio', 'edit', 'layouts'].includes(body.app) ? body.app : 'studio';
  const link = `${new URL(request.url).origin}/${app}?signin=${token}`;
  await db.prepare(`INSERT OR REPLACE INTO login_codes (email, code_hash, link_hash, expires, attempts, sent, sends, window)
    VALUES (?, ?, ?, ?, 0, ?, ?, ?)`).bind(email, await sha256Hex(`${email}:${code}`), await sha256Hex(token), t + CODE_TTL, t, inWindow ? prev.sends + 1 : 1, inWindow ? prev.window : t).run();
  // The boxes ticked next to the email (news, the Terms): kept until the code is used.
  await savePending(db, email, { news: body.news, terms: body.terms });
  if (dev) return json({ ok: true, dev: { code, token } });
  try {
    await sendEmail(env, request, email, code, link);
  } catch {
    return json({ ok: false, error: 'We couldn’t send the email. Please try again.' }, 502);
  }
  return json({ ok: true });
}

async function verify(env, db, request, body) {
  const ip = request.headers.get('CF-Connecting-IP') || 'local';
  if (await throttled(db, `verify:${ip}`, 60, 3600e3)) return json({ ok: false, error: 'Too many attempts. Please try again in an hour.' }, 429);
  let row;
  let email;
  if (typeof body.token === 'string' && body.token.length >= 20 && body.token.length <= 100) {
    row = await db.prepare('SELECT * FROM login_codes WHERE link_hash = ?').bind(await sha256Hex(body.token)).first();
    email = row?.email;
  } else {
    email = cleanEmail(body.email);
    const code = String(body.code || '').replace(/\D/g, '');
    row = email ? await db.prepare('SELECT * FROM login_codes WHERE email = ?').bind(email).first() : null;
    if (row && row.expires > now() && row.attempts < 5 && row.code_hash !== await sha256Hex(`${email}:${code}`)) {
      await db.prepare('UPDATE login_codes SET attempts = attempts + 1 WHERE email = ?').bind(email).run();
      return json({ ok: false, error: row.attempts >= 4 ? 'That code is wrong, and it no longer works. Ask for a new one.' : 'That code is wrong. Check the email and try again.' }, 400);
    }
  }
  if (!row || row.expires < now() || row.attempts >= 5) return json({ ok: false, error: 'This code or link has expired. Ask for a new one.' }, 400);
  await db.prepare('DELETE FROM login_codes WHERE email = ?').bind(email).run();

  let user = await db.prepare('SELECT * FROM users WHERE email = ?').bind(email).first();
  if (!user) {
    const id = crypto.randomUUID();
    await db.prepare('INSERT INTO users (id, email, created) VALUES (?, ?, ?)').bind(id, email, now()).run();
    user = await db.prepare('SELECT * FROM users WHERE id = ?').bind(id).first();
  }
  await applyPending(db, user);
  const sid = randomToken();
  await db.prepare('INSERT INTO sessions (id_hash, user_id, expires) VALUES (?, ?, ?)').bind(await sha256Hex(sid), user.id, now() + SESSION_TTL).run();
  await db.prepare('DELETE FROM sessions WHERE expires < ?').bind(now()).run();
  user = await refreshPro(env, db, user, { force: true });
  const account = await publicAccount(env, db, user);
  if (body.client === 'token') account.sessionToken = sid;
  return json(account, 200, { 'Set-Cookie': sessionCookie(sid, SESSION_TTL) });
}

// ---------------------------------------------------------------- access links

// An access link lets someone else use the account (its Pro, saved designs and brand kit) on their
// own computer, on the site or in the After Effects / Premiere panel, without the owner's email:
// for example the video editor who puts the backgrounds into the owner's videos. The owner makes one
// in the account menu, sends it, and can take it back at any time, which signs out everywhere it was
// used. Someone signed in with a link can't make links or change the account's license.
const MAX_LINKS = 10;
const LINK_DAYS = [7, 30, 90, 365];
const linkId = (id) => typeof id === 'string' && /^[a-z0-9]{12,32}$/.test(id);

async function listLinks(db, user) {
  const { results } = await db.prepare('SELECT id, label, created, expires, last_used FROM access_links WHERE user_id = ? AND expires > ? ORDER BY created DESC')
    .bind(user.id, now()).all();
  return json({ ok: true, links: results || [] });
}

async function createLink(request, db, user, body) {
  const label = (typeof body.label === 'string' ? body.label.trim() : '').slice(0, 40) || 'Access link';
  const days = LINK_DAYS.includes(Number(body.days)) ? Number(body.days) : 30;
  if (await throttled(db, `links:${user.id}`, 30, 3600e3)) return json({ ok: false, error: 'Too many links. Please try again in a little while.' }, 429);
  await db.prepare('DELETE FROM access_links WHERE user_id = ? AND expires < ?').bind(user.id, now()).run();
  const n = await db.prepare('SELECT COUNT(*) AS n FROM access_links WHERE user_id = ?').bind(user.id).first();
  if ((n?.n || 0) >= MAX_LINKS) return json({ ok: false, error: `You have ${MAX_LINKS} access links. Take one back to make a new one.` }, 409);
  const id = crypto.randomUUID().replace(/-/g, '').slice(0, 16);
  const token = randomToken(24);
  const link = { id, label, created: now(), expires: now() + days * 24 * 3600e3, last_used: 0 };
  await db.prepare('INSERT INTO access_links (id, user_id, token_hash, label, created, expires) VALUES (?, ?, ?, ?, ?, ?)')
    .bind(id, user.id, await sha256Hex(token), label, link.created, link.expires).run();
  // The token goes after # so it never reaches a server log. Shown once: only its hash is kept.
  return json({ ok: true, link, url: `${new URL(request.url).origin}/studio#access=${token}` });
}

async function deleteLink(db, user, id) {
  if (!linkId(id)) return json({ ok: false, error: 'Bad request.' }, 400);
  const row = await db.prepare('SELECT id FROM access_links WHERE id = ? AND user_id = ?').bind(id, user.id).first();
  if (row) {
    await db.batch([
      db.prepare('DELETE FROM sessions WHERE id_hash IN (SELECT id_hash FROM link_sessions WHERE link_id = ?)').bind(id),
      db.prepare('DELETE FROM link_sessions WHERE link_id = ?').bind(id),
      db.prepare('DELETE FROM access_links WHERE id = ?').bind(id),
    ]);
  }
  return json({ ok: true });
}

/** Sign in with an access link: a session for the link's account, which ends when the link does. */
async function useLink(env, db, request, body) {
  const ip = request.headers.get('CF-Connecting-IP') || 'local';
  if (await throttled(db, `access:${ip}`, 30, 3600e3)) return json({ ok: false, error: 'Too many attempts. Please try again in an hour.' }, 429);
  const token = typeof body.token === 'string' ? body.token.trim() : '';
  const link = /^[A-Za-z0-9_-]{20,100}$/.test(token) ? await db.prepare('SELECT * FROM access_links WHERE token_hash = ?').bind(await sha256Hex(token)).first() : null;
  if (!link || link.expires < now()) return json({ ok: false, error: 'This access link doesn’t work any more. Ask for a new one.' }, 400);
  let user = await db.prepare('SELECT * FROM users WHERE id = ?').bind(link.user_id).first();
  if (!user) return json({ ok: false, error: 'This access link doesn’t work any more. Ask for a new one.' }, 400);
  const sid = randomToken();
  const hash = await sha256Hex(sid);
  const expires = Math.min(link.expires, now() + SESSION_TTL);
  await db.batch([
    db.prepare('INSERT INTO sessions (id_hash, user_id, expires) VALUES (?, ?, ?)').bind(hash, user.id, expires),
    db.prepare('INSERT INTO link_sessions (id_hash, link_id) VALUES (?, ?)').bind(hash, link.id),
    db.prepare('UPDATE access_links SET last_used = ? WHERE id = ?').bind(now(), link.id),
  ]);
  user = await refreshPro(env, db, { ...user, via_link: link.id });
  const account = await publicAccount(env, db, user);
  if (body.client === 'token') account.sessionToken = sid;
  return json(account, 200, { 'Set-Cookie': sessionCookie(sid, expires - now()) });
}

async function reserveExport(env, db, user, body = {}) {
  const u = await refreshPro(env, db, user);
  if (u.license_key && u.license_valid) return json({ ok: true, pro: true });
  const usage = await usageOf(db, u);
  if (body.app === 'layouts') {
    if (usage.layoutDay >= FREE_LAYOUT_DAY) return json({ ok: false, reason: 'layout-day', usage });
    await db.batch([
      db.prepare('INSERT INTO layout_usage (user_id, day, count) VALUES (?, ?, 1) ON CONFLICT (user_id, day) DO UPDATE SET count = count + 1').bind(u.id, today()),
      db.prepare('UPDATE users SET reserved_at = ? WHERE id = ?').bind(now(), u.id),
    ]);
    return json({ ok: true, usage: { ...usage, layoutDay: usage.layoutDay + 1 } });
  }
  if (usage.day >= FREE_DAY) return json({ ok: false, reason: 'day', usage });
  if (usage.month >= FREE_MONTH) return json({ ok: false, reason: 'month', usage });
  await db.batch([
    db.prepare('INSERT INTO usage (user_id, day, count) VALUES (?, ?, 1) ON CONFLICT (user_id, day) DO UPDATE SET count = count + 1').bind(u.id, today()),
    db.prepare('UPDATE users SET reserved_at = ? WHERE id = ?').bind(now(), u.id),
  ]);
  return json({ ok: true, usage: { ...usage, day: usage.day + 1, month: usage.month + 1 } });
}

/** A cancelled or failed export gives its count back (once, within 30 minutes). */
async function releaseExport(db, user, body = {}) {
  if (!user.reserved_at || now() - user.reserved_at > 30 * 60e3) return json({ ok: false });
  const table = body.app === 'layouts' ? 'layout_usage' : 'usage';
  await db.batch([
    db.prepare(`UPDATE ${table} SET count = MAX(0, count - 1) WHERE user_id = ? AND day = ?`).bind(user.id, today()),
    db.prepare('UPDATE users SET reserved_at = 0 WHERE id = ?').bind(user.id),
  ]);
  return json({ ok: true, usage: await usageOf(db, user) });
}

/** Keep a Pro key with the account, so every device you sign in on has Pro. Uses one activation. */
async function linkLicense(env, db, user, body) {
  const key = typeof body.key === 'string' ? body.key.trim() : '';
  if (!isKey(key)) return json({ ok: false, error: 'That doesn’t look like a license key.' }, 400);
  if (user.license_key === key && user.license_valid) return json({ ok: true, account: await publicAccount(env, db, user) });
  let r;
  try {
    r = await checkKey(env, 'activate', key, { name: `Hueloop account ${user.email}` });
  } catch (e) {
    return json({ ok: false, error: e.message }, e.status || 502);
  }
  if (!r.valid) return json({ ok: false, error: r.error });
  await db.prepare("UPDATE users SET license_key = ?, license_instance = ?, license_plan = ?, license_valid = 1, license_checked = ?, license_source = 'key' WHERE id = ?")
    .bind(key, r.instanceId, r.plan, now(), user.id).run();
  const u = await db.prepare('SELECT * FROM users WHERE id = ?').bind(user.id).first();
  return json({ ok: true, account: await publicAccount(env, db, u) });
}

async function unlinkLicense(env, db, user) {
  if (user.license_key && user.license_instance && user.license_source === 'key') {
    await checkKey(env, 'deactivate', user.license_key, { instanceId: user.license_instance }).catch(() => {});
  }
  // A key found by the purchase email would come straight back, so it stays: only pasted keys go.
  if (user.license_source !== 'email') {
    await db.prepare('UPDATE users SET license_key = NULL, license_instance = NULL, license_plan = NULL, license_valid = 0, license_checked = 0, license_source = NULL WHERE id = ?').bind(user.id).run();
  }
  const u = await db.prepare('SELECT * FROM users WHERE id = ?').bind(user.id).first();
  return json({ ok: true, account: await publicAccount(env, db, u) });
}

// ---------------------------------------------------------------- AI variations

// A day's count per account, and '*' for everyone together (the cap on the daily API bill).
const aiUsed = async (db, id) => (await db.prepare('SELECT count FROM ai_usage WHERE user_id = ? AND day = ?').bind(id, today()).first())?.count || 0;
const aiCount = (db, id, delta) => db.prepare('INSERT INTO ai_usage (user_id, day, count) VALUES (?, ?, MAX(0, ?)) ON CONFLICT (user_id, day) DO UPDATE SET count = MAX(0, count + ?)').bind(id, today(), delta, delta);

async function aiLeft(env, db, id, pro) {
  const limit = pro ? aiLimits(env).pro : aiLimits(env).free;
  return { limit, left: Math.max(0, limit - (await aiUsed(db, id))) };
}

// Create with AI is two requests to Claude (ai-pick, then ai-variation on the preset it picked), and
// a third from a picture (a correction pass that sees the result), and counts as one AI use:
// ai-pick counts it and hands back a ticket, which the ai-variation that follows within 10 minutes
// spends instead of counting another (and from a picture it hands back one more for the correction).
const TICKET_TTL = 10 * 60 * 1000;

/** A single-use ticket for the next step of Create with AI. */
async function newTicket(db, userId) {
  const ticket = randomToken(24);
  await db.batch([
    db.prepare('DELETE FROM ai_tickets WHERE expires < ?').bind(now()),
    db.prepare('INSERT INTO ai_tickets (hash, user_id, expires) VALUES (?, ?, ?)').bind(await sha256Hex(ticket), userId, now() + TICKET_TTL),
  ]);
  return ticket;
}

/** Today's AI allowance for `user`, or the answer to send when there is none left. */
async function aiGate(env, db, user) {
  const u = await refreshPro(env, db, user);
  const pro = !!(u.license_key && u.license_valid);
  const limits = aiLimits(env);
  const { limit, left } = await aiLeft(env, db, u.id, pro);
  const status = (l) => ({ on: true, pro, limit, left: l });
  if (left <= 0) {
    return {
      stop: json({
        ok: false,
        reason: pro ? 'limit' : 'free-limit',
        error: pro ? `You’ve used today’s ${limit} AI designs. More tomorrow.` : `You’ve used today’s ${limit} free AI designs. Pro gives you ${limits.pro} a day.`,
        ai: status(0),
      }, 429),
    };
  }
  if ((await aiUsed(db, '*')) >= limits.all) return { stop: json({ ok: false, reason: 'busy', error: 'AI designs are resting for today. Please try again tomorrow.', ai: status(left) }, 429) };
  return { u, left, status };
}

async function aiVariation(env, db, user, body) {
  if (!aiOn(env)) return json({ ok: false, reason: 'off', error: 'AI designs aren’t switched on yet.' }, 503);
  const spec = cleanSpec(body);
  if (!spec) return json({ ok: false, error: 'Bad request.' }, 400);
  if (spec.create && typeof body.ticket === 'string') {
    // The second half of Create with AI: already counted by ai-pick.
    const ticket = String(body.ticket).slice(0, 100);
    const spent = await db.prepare('DELETE FROM ai_tickets WHERE hash = ? AND user_id = ? AND expires > ?').bind(await sha256Hex(ticket), user.id, now()).run();
    const u = await refreshPro(env, db, user);
    const pro = !!(u.license_key && u.license_valid);
    const ai = { on: true, pro, ...(await aiLeft(env, db, u.id, pro)) };
    if (!spent.meta?.changes) return json({ ok: false, reason: 'expired', error: 'This AI design took too long. Please try again.', ai }, 409);
    await aiCount(db, '*', 1).run();
    try {
      const variation = await createVariation(env, spec);
      // From a picture, one correction pass follows (the app shows the AI its result next to the
      // picture): it gets a ticket of its own, still within the same AI use.
      const next = spec.image && !spec.refine ? await newTicket(db, u.id) : undefined;
      return json({ ok: true, variation, ai, ...(next ? { ticket: next } : {}) });
    } catch (e) {
      // Nothing was made: the AI use goes back (a failed correction pass keeps the design made before it).
      if (!spec.refine) await db.batch([aiCount(db, u.id, -1), aiCount(db, '*', -2)]).catch(() => {});
      return json({ ok: false, error: e.message || 'AI designs aren’t working right now.', ai: spec.refine ? ai : { ...ai, left: ai.left + 1 } }, e.status || 502);
    }
  }
  const gate = await aiGate(env, db, user);
  if (gate.stop) return gate.stop;
  const { u, left, status } = gate;
  // Counted first, so requests sent at the same time can't go over; given back if it fails.
  await db.batch([aiCount(db, u.id, 1), aiCount(db, '*', 1)]);
  try {
    const variation = await createVariation(env, spec);
    return json({ ok: true, variation, ai: status(left - 1) });
  } catch (e) {
    await db.batch([aiCount(db, u.id, -1), aiCount(db, '*', -1)]).catch(() => {});
    return json({ ok: false, error: e.message || 'AI designs aren’t working right now.', ai: status(left) }, e.status || 502);
  }
}

async function aiPick(env, db, user, body) {
  if (!aiOn(env)) return json({ ok: false, reason: 'off', error: 'AI designs aren’t switched on yet.' }, 503);
  const brief = cleanBrief(body);
  if (!brief) return json({ ok: false, error: 'Describe the background you want, or add a picture.' }, 400);
  const gate = await aiGate(env, db, user);
  if (gate.stop) return gate.stop;
  const { u, left, status } = gate;
  await db.batch([aiCount(db, u.id, 1), aiCount(db, '*', 1)]);
  try {
    const picks = await pickPresets(env, brief);
    return json({ ok: true, picks, ticket: await newTicket(db, u.id), ai: status(left - 1) });
  } catch (e) {
    await db.batch([aiCount(db, u.id, -1), aiCount(db, '*', -1)]).catch(() => {});
    return json({ ok: false, error: e.message || 'AI designs aren’t working right now.', ai: status(left) }, e.status || 502);
  }
}

// ---------------------------------------------------------------- saved designs

const designId = (id) => typeof id === 'string' && /^[a-z0-9]{8,32}$/.test(id);

async function listDesigns(db, user) {
  const { results } = await db.prepare('SELECT id, name, data, updated FROM designs WHERE user_id = ? ORDER BY updated DESC LIMIT ?').bind(user.id, MAX_DESIGNS).all();
  return json({ ok: true, designs: results || [] });
}

/** Save a design (new or changed). The data is the design as a share link encodes it. */
async function putDesign(db, user, id, body) {
  const name = (typeof body.name === 'string' ? body.name.trim() : '').slice(0, 60) || 'Untitled';
  const data = typeof body.data === 'string' ? body.data : '';
  if (!designId(id) || !/^[sj]=[A-Za-z0-9_-]+$/.test(data)) return json({ ok: false, error: 'Bad request.' }, 400);
  if (data.length > MAX_DESIGN_SIZE) return json({ ok: false, error: 'This design is too large to save.' }, 413);
  if (await throttled(db, `designs:${user.id}`, 300, 3600e3)) return json({ ok: false, error: 'Too many saves. Please try again in a little while.' }, 429);
  const exists = await db.prepare('SELECT 1 AS x FROM designs WHERE user_id = ? AND id = ?').bind(user.id, id).first();
  if (!exists) {
    const n = await db.prepare('SELECT COUNT(*) AS n FROM designs WHERE user_id = ?').bind(user.id).first();
    if ((n?.n || 0) >= MAX_DESIGNS) return json({ ok: false, reason: 'full', error: `You have ${MAX_DESIGNS} saved designs. Delete one to save a new one.` }, 409);
  }
  const updated = now();
  await db.prepare(`INSERT INTO designs (user_id, id, name, data, updated) VALUES (?, ?, ?, ?, ?)
    ON CONFLICT (user_id, id) DO UPDATE SET name = excluded.name, data = excluded.data, updated = excluded.updated`).bind(user.id, id, name, data, updated).run();
  return json({ ok: true, design: { id, name, data, updated } });
}

async function deleteDesign(db, user, id) {
  if (!designId(id)) return json({ ok: false, error: 'Bad request.' }, 400);
  await db.prepare('DELETE FROM designs WHERE user_id = ? AND id = ?').bind(user.id, id).run();
  return json({ ok: true });
}

// ---------------------------------------------------------------- send to an app

// Send to After Effects: the studio puts a design here, and the After Effects panel, signed in to
// the same account, picks it up when it asks for anything sent after the last one it took.
const SEND_APPS = new Set(['ae']);

async function putSend(db, user, app, body) {
  const name = (typeof body.name === 'string' ? body.name.trim() : '').slice(0, 60) || 'Untitled';
  const data = typeof body.data === 'string' ? body.data : '';
  if (!SEND_APPS.has(app) || !/^[sj]=[A-Za-z0-9_-]+$/.test(data)) return json({ ok: false, error: 'Bad request.' }, 400);
  if (data.length > MAX_DESIGN_SIZE) return json({ ok: false, error: 'This design is too large to send.' }, 413);
  if (await throttled(db, `send:${user.id}`, 300, 3600e3)) return json({ ok: false, error: 'Too many sends. Please try again in a little while.' }, 429);
  const sent = now();
  await db.prepare(`INSERT INTO sends (user_id, app, name, data, sent) VALUES (?, ?, ?, ?, ?)
    ON CONFLICT (user_id, app) DO UPDATE SET name = excluded.name, data = excluded.data, sent = excluded.sent`).bind(user.id, app, name, data, sent).run();
  return json({ ok: true, sent });
}

async function getSend(db, user, app, request) {
  if (!SEND_APPS.has(app)) return json({ ok: false, error: 'Bad request.' }, 400);
  const after = Number(new URL(request.url).searchParams.get('after')) || 0;
  const row = await db.prepare('SELECT name, data, sent FROM sends WHERE user_id = ? AND app = ? AND sent > ?').bind(user.id, app, after).first();
  return json({ ok: true, send: row || null });
}

// ---------------------------------------------------------------- brand kit

const HEX = /^#[0-9a-f]{6}$/;

/** Only what a brand kit holds, each part checked (the app checks it again when it reads it). */
function cleanBrand(v) {
  if (!v || typeof v !== 'object' || Array.isArray(v)) return null;
  const out = {};
  for (const k of ['name', 'handle', 'site']) if (typeof v[k] === 'string') out[k] = v[k].slice(0, 60);
  if (typeof v.logo === 'string' && /^data:image\/(png|webp|jpeg);base64,[A-Za-z0-9+/=]+$/.test(v.logo)) out.logo = v.logo;
  else out.logo = '';
  out.colors = Array.isArray(v.colors) ? v.colors.filter((c) => typeof c === 'string' && HEX.test(c.toLowerCase())).map((c) => c.toLowerCase()).slice(0, 6) : [];
  for (const k of ['heading', 'body']) out[k] = typeof v[k] === 'string' && /^[a-z0-9]{0,20}$/.test(v[k]) ? v[k] : '';
  for (const k of ['useLogo', 'useColors', 'useFonts']) out[k] = v[k] !== false;
  out.updated = Number.isFinite(v.updated) ? Math.min(v.updated, now() + 60e3) : now();
  return out;
}

async function getBrand(db, user) {
  const row = await db.prepare('SELECT data FROM brands WHERE user_id = ?').bind(user.id).first();
  let brand = null;
  try {
    brand = row ? JSON.parse(row.data) : null;
  } catch {
    brand = null;
  }
  return json({ ok: true, brand });
}

async function putBrand(db, user, body) {
  const brand = cleanBrand(body.brand);
  if (!brand) return json({ ok: false, error: 'Bad request.' }, 400);
  const data = JSON.stringify(brand);
  if (data.length > MAX_BRAND_SIZE) return json({ ok: false, error: 'This logo is too large to keep with your account.' }, 413);
  if (await throttled(db, `brand:${user.id}`, 120, 3600e3)) return json({ ok: false, error: 'Too many saves. Please try again in a little while.' }, 429);
  await db.prepare(`INSERT INTO brands (user_id, data, updated) VALUES (?, ?, ?)
    ON CONFLICT (user_id) DO UPDATE SET data = excluded.data, updated = excluded.updated`).bind(user.id, data, brand.updated).run();
  return json({ ok: true, brand });
}

export async function onRequest({ request, env, params, waitUntil }) {
  if (!fromOwnSite(request)) return json({ ok: false, error: 'Not allowed.' }, 403);
  const route = (Array.isArray(params.path) ? params.path : [params.path]).filter(Boolean).join('/');
  const method = request.method;
  const db = env.DB;
  // Accounts switch on once both the database and the sign-in emails are set up; until then the
  // app works without them (and counts free exports in the browser).
  if (!db || !(env.RESEND_API_KEY || devMode(env, request))) {
    return json({ ok: false, accounts: false, signedIn: false, error: 'Accounts aren’t set up yet.' }, route === 'me' ? 200 : 503);
  }
  await ready(db);

  let body = {};
  if (method !== 'GET' && method !== 'HEAD') {
    // JSON only: a plain form on another site can't send it.
    if (!(request.headers.get('Content-Type') || '').includes('application/json')) return json({ ok: false, error: 'Bad request.' }, 415);
    try {
      body = (await request.json()) || {};
    } catch {
      return json({ ok: false, error: 'Bad request.' }, 400);
    }
  }

  if (route === 'start' && method === 'POST') return start(env, db, request, body);
  if (route === 'verify' && method === 'POST') return verify(env, db, request, body);
  if (route === 'access' && method === 'POST') return useLink(env, db, request, body);

  const user = await currentUser(db, request);
  if (route === 'logout' && method === 'POST') {
    const sid = sessionId(request);
    if (sid && sid.length <= 100) {
      const hash = await sha256Hex(sid);
      await db.batch([db.prepare('DELETE FROM sessions WHERE id_hash = ?').bind(hash), db.prepare('DELETE FROM link_sessions WHERE id_hash = ?').bind(hash)]);
    }
    return json({ ok: true }, 200, { 'Set-Cookie': sessionCookie('', 0) });
  }
  if (route === 'me' && method === 'GET') {
    // Once a day, the first visit copies new Pro purchases from Lemon Squeezy into our records (after answering).
    if (env.LS_API_KEY && typeof waitUntil === 'function') waitUntil(syncIfDue(env, db));
    if (!user) return json({ signedIn: false, accounts: true, ai: { on: aiOn(env) } });
    // ?check=1 right after a checkout: look for the new purchase now (at most every 15 seconds).
    const check = new URL(request.url).searchParams.get('check') === '1' && !(user.license_key && user.license_valid) && now() - (user.license_checked || 0) > 15e3;
    return json(await publicAccount(env, db, await refreshPro(env, db, user, { force: check })));
  }
  if (!user) return json({ ok: false, error: 'Please sign in first.', signedIn: false }, 401);
  if (route === 'favorites' && method === 'PUT') {
    const ids = safeList(JSON.stringify(body.ids));
    await db.prepare('UPDATE users SET favorites = ? WHERE id = ?').bind(JSON.stringify(ids), user.id).run();
    return json({ ok: true, favorites: ids });
  }
  if (route === 'export' && method === 'POST') return reserveExport(env, db, user, body);
  if (route === 'export-release' && method === 'POST') return releaseExport(db, user, body);
  // Only the owner, signed in with their email, manages access links and the license.
  const owner = !user.via_link;
  if (!owner && (route === 'license' || route === 'news' || route.startsWith('access-links'))) return json({ ok: false, error: 'Only the account’s owner can do this.' }, 403);
  if (route === 'news' && method === 'PUT') {
    if (typeof body.on !== 'boolean') return json({ ok: false, error: 'Bad request.' }, 400);
    const source = body.source === 'prompt' ? 'prompt' : 'menu';
    return json({ ok: true, news: await setNews(db, user.id, body.on, source, source === 'prompt' ? 'news-prompt-v1' : 'news-v1') });
  }
  if (route === 'access-links' && method === 'GET') return listLinks(db, user);
  if (route === 'access-links' && method === 'POST') return createLink(request, db, user, body);
  if (route.startsWith('access-links/') && method === 'DELETE') return deleteLink(db, user, route.slice(13));
  if (route === 'license' && method === 'POST') return linkLicense(env, db, user, body);
  if (route === 'license' && method === 'DELETE') return unlinkLicense(env, db, user);
  if (route === 'ai-variation' && method === 'POST') return aiVariation(env, db, user, body);
  if (route === 'ai-pick' && method === 'POST') return aiPick(env, db, user, body);
  if (route === 'designs' && method === 'GET') return listDesigns(db, user);
  if (route.startsWith('designs/') && method === 'PUT') return putDesign(db, user, route.slice(8), body);
  if (route.startsWith('designs/') && method === 'DELETE') return deleteDesign(db, user, route.slice(8));
  if (route === 'brand' && method === 'GET') return getBrand(db, user);
  if (route === 'brand' && method === 'PUT') return putBrand(db, user, body);
  if (route.startsWith('send/') && method === 'PUT') return putSend(db, user, route.slice(5), body);
  if (route.startsWith('send/') && method === 'GET') return getSend(db, user, route.slice(5), request);
  return json({ ok: false, error: 'Not found.' }, 404);
}
