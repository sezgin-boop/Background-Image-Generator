// Cloudflare Pages Function at /api/stripe/*: Hueloop Pro sold through Stripe (Managed Payments, the
// merchant of record that takes over from Lemon Squeezy, which stops processing on March 31, 2027).
//
// Stripe takes the payment; it doesn't make license keys, so this does: each purchase becomes a
// record in the same purchases table the Lemon Squeezy copies go into (functions/api/purchases.js),
// with a Hueloop key of its own, and every Pro check (license keys, accounts by email) reads it.
//
// Endpoints:
//   POST /api/stripe/webhook   Stripe's events (signed with STRIPE_WEBHOOK_SECRET):
//     checkout.session.completed (and .async_payment_succeeded)  a purchase: a record and a new key,
//                                emailed to the buyer, and Pro on the Hueloop account it was bought for
//     invoice.paid               a subscription paid (or renewed): its record runs to the end of that period
//     customer.subscription.created / .updated / .deleted   a subscription's state: ended, cancelled
//                                at the end of its period, or (created) one Lemon Squeezy moved here
//     charge.refunded            a refunded lifetime purchase no longer gives Pro
//   POST /api/stripe/portal    the signed-in buyer's Stripe billing page (manage or cancel the
//                              subscription, invoices): { url }
//
// A subscription Lemon Squeezy moves to Stripe keeps its Lemon Squeezy key: the first time Stripe
// mentions it (created, or its first paid invoice), a record for it is made with that key, found by
// the buyer's email. Stripe's records win over the Lemon Squeezy copy of the same key (which shows it
// ended once Lemon Squeezy stops billing it), and keys with a Stripe record are answered from the
// records alone (functions/api/license.js).
//
// Settings (Cloudflare → your Pages project → Settings → Variables and Secrets):
//   STRIPE_SECRET_KEY      (secret) a Stripe secret or restricted key (sandbox: sk_test_…, live: sk_live_…).
//                          Needed for the billing page and for subscriptions moved from Lemon Squeezy.
//   STRIPE_WEBHOOK_SECRET  (secret) the webhook's signing secret (whsec_…), from Developers → Webhooks
//                          → the endpoint https://hueloop.app/api/stripe/webhook
//   STRIPE_API_URL         optional: a stand-in for Stripe's API, for local testing (unset in production)
//   RESEND_API_KEY, EMAIL_FROM   (already set for sign-in emails) send the buyer their key
//
// Each event is handled once (Stripe sends some more than once): their ids are kept in stripe_events.

import { json, fromOwnSite } from '../license.js';
import { readyPurchases, recordForEmail } from '../purchases.js';
import { ready, currentUser } from '../account/[[path]].js';

const DAY = 864e5;
// A subscription's record stays active this long past its paid period (a late renewal, a retried card).
const GRACE = 3 * DAY;
const TOLERANCE = 300; // seconds a signed event may be old
const stripeApi = (env) => env.STRIPE_API_URL || 'https://api.stripe.com/v1';

const SCHEMA = ['CREATE TABLE IF NOT EXISTS stripe_events (id TEXT PRIMARY KEY, type TEXT NOT NULL, created INTEGER NOT NULL)'];
let schemaReady = null;
function readyStripe(db) {
  schemaReady ||= db.batch(SCHEMA.map((q) => db.prepare(q))).catch((e) => {
    schemaReady = null;
    throw e;
  });
  return schemaReady;
}

// ---------------------------------------------------------------- signatures

const hex = (buf) => [...new Uint8Array(buf)].map((b) => b.toString(16).padStart(2, '0')).join('');
function sameText(a, b) {
  if (a.length !== b.length) return false;
  let d = 0;
  for (let i = 0; i < a.length; i++) d |= a.charCodeAt(i) ^ b.charCodeAt(i);
  return d === 0;
}

/** Is this the body Stripe signed (the Stripe-Signature header: t=…,v1=…) within the last five minutes? */
export async function verifySignature(secret, header, body, now = Date.now()) {
  if (!secret || !header) return false;
  const parts = header.split(',').map((p) => p.split('='));
  const t = Number(parts.find(([k]) => k === 't')?.[1]);
  const sigs = parts.filter(([k]) => k === 'v1').map(([, v]) => v || '');
  if (!Number.isFinite(t) || !sigs.length || Math.abs(now / 1000 - t) > TOLERANCE) return false;
  const key = await crypto.subtle.importKey('raw', new TextEncoder().encode(secret), { name: 'HMAC', hash: 'SHA-256' }, false, ['sign']);
  const mac = hex(await crypto.subtle.sign('HMAC', key, new TextEncoder().encode(`${t}.${body}`)));
  return sigs.some((s) => sameText(s, mac));
}

// ---------------------------------------------------------------- Stripe's API

async function stripeGet(env, path) {
  if (!env.STRIPE_SECRET_KEY) return null;
  const res = await fetch(`${stripeApi(env)}/${path}`, { headers: { Authorization: `Bearer ${env.STRIPE_SECRET_KEY}` } });
  if (!res.ok) throw new Error(`Stripe answered ${res.status} for ${path.split('?')[0]}`);
  return res.json();
}

async function stripePost(env, path, form) {
  const res = await fetch(`${stripeApi(env)}/${path}`, {
    method: 'POST',
    headers: { Authorization: `Bearer ${env.STRIPE_SECRET_KEY}`, 'Content-Type': 'application/x-www-form-urlencoded' },
    body: new URLSearchParams(form),
  });
  const data = await res.json().catch(() => ({}));
  if (!res.ok) throw new Error(data?.error?.message || `Stripe answered ${res.status}`);
  return data;
}

// ---------------------------------------------------------------- keys and records

// Without the letters and numbers that are easy to misread (0 O 1 I L).
const ALPHABET = 'ABCDEFGHJKMNPQRSTUVWXYZ23456789';
/** A new Hueloop license key: HL-XXXXX-XXXXX-XXXXX-XXXXX. */
export function newKey() {
  const bytes = crypto.getRandomValues(new Uint8Array(20));
  const chars = [...bytes].map((b) => ALPHABET[b % ALPHABET.length]).join('');
  return `HL-${chars.slice(0, 5)}-${chars.slice(5, 10)}-${chars.slice(10, 15)}-${chars.slice(15, 20)}`;
}

const sec = (s) => (Number(s) > 0 ? Number(s) * 1000 : 0);
const mail = (s) => String(s || '').trim().toLowerCase();
const PLAN = { subscription: 'Monthly', lifetime: 'Lifetime' };

async function recordById(db, id) {
  return db.prepare('SELECT * FROM purchases WHERE id = ?').bind(id).first();
}

async function saveRecord(db, r) {
  const at = Date.now();
  await db.prepare(`INSERT INTO purchases (id, source, email, license_key, plan, kind, status, expires, order_id, product_id, created, updated)
    VALUES (?, 'stripe', ?, ?, ?, ?, ?, ?, ?, ?, ?, ?)
    ON CONFLICT (id) DO UPDATE SET email = excluded.email, status = excluded.status, expires = excluded.expires,
      order_id = excluded.order_id, product_id = excluded.product_id, updated = excluded.updated`)
    .bind(r.id, r.email, r.license_key, r.plan, r.kind, r.status, r.expires, r.order_id || '', r.product_id || '', r.created || at, at).run();
  return recordById(db, r.id);
}

/** The account bought for (the email Hueloop passed to checkout, else the buyer's): Pro on it now. */
async function giveToAccount(db, rec, emails) {
  for (const e of [...new Set(emails.map(mail).filter(Boolean))]) {
    const res = await db.prepare(`UPDATE users SET license_key = ?, license_plan = ?, license_valid = 1, license_checked = ?, license_source = 'email'
      WHERE lower(email) = ? AND (license_key IS NULL OR license_valid = 0 OR license_key = ?)`)
      .bind(rec.license_key, rec.plan, Date.now(), e, rec.license_key).run().catch(() => null);
    if (res?.meta?.changes) return true;
  }
  return false;
}

/** The email Hueloop put in client_reference_id ("e" + the account's email in hex), or ''. */
export function referenceEmail(ref) {
  const m = /^e([0-9a-f]+)$/.exec(String(ref || ''));
  if (!m || m[1].length % 2) return '';
  try {
    return new TextDecoder().decode(Uint8Array.from(m[1].match(/../g), (x) => parseInt(x, 16)));
  } catch {
    return '';
  }
}

async function sendKey(env, rec, origin) {
  if (!env.RESEND_API_KEY || !rec.email) return;
  const what = rec.kind === 'lifetime' ? 'Hueloop Pro for life' : 'Hueloop Pro (monthly)';
  const html = `<div style="font-family:system-ui,-apple-system,Segoe UI,sans-serif;font-size:15px;line-height:1.5;color:#14151b">
    <p>Thank you for buying ${what}.</p>
    <p>Sign in at <a href="${origin}/studio">hueloop.app</a> with <b>${rec.email}</b> and Pro is on, in the Studio, Edit, Layouts and the plugins.</p>
    <p>Or paste your license key in the Pro window (Go Pro → I have a key):</p>
    <p style="font:600 17px ui-monospace,Menlo,monospace;letter-spacing:0.04em;padding:12px 14px;background:#f2f1f7;border-radius:8px;display:inline-block">${rec.license_key}</p>
    ${rec.kind === 'subscription' ? `<p>Manage or cancel your subscription any time from the Pro window (Manage subscription).</p>` : ''}
    <p>— Hueloop</p></div>`;
  await fetch('https://api.resend.com/emails', {
    method: 'POST',
    headers: { Authorization: `Bearer ${env.RESEND_API_KEY}`, 'Content-Type': 'application/json' },
    body: JSON.stringify({ from: env.EMAIL_FROM || 'Hueloop <hello@hueloop.app>', to: [rec.email], subject: 'Your Hueloop Pro license', html }),
  }).catch(() => {});
}

/** The subscription's id on an invoice (where Stripe's API versions put it), or ''. */
const invoiceSub = (inv) => String(inv.subscription?.id || inv.subscription || inv.parent?.subscription_details?.subscription || '');
/** The end of what a subscription has paid for (newer API versions keep it on its items). */
const subEnd = (s) => sec(s.current_period_end) || Math.max(0, ...((s.items?.data || []).map((i) => sec(i.current_period_end))));

/**
 * A subscription Stripe mentions that has no record yet: one Lemon Squeezy moved here keeps its key
 * (found by the buyer's email); otherwise (bought outside Hueloop's checkout) it gets a new one.
 */
async function adoptSubscription(env, db, subId, { email, customer, expires, status = 'active', origin }) {
  const have = await recordById(db, `stripe:${subId}`);
  if (have) return have;
  let e = mail(email);
  if (!e && customer && env.STRIPE_SECRET_KEY) e = mail((await stripeGet(env, `customers/${encodeURIComponent(customer)}`))?.email);
  if (!e) return null;
  const old = await db.prepare("SELECT * FROM purchases WHERE email = ? AND source = 'lemonsqueezy' AND kind = 'subscription' ORDER BY expires DESC, updated DESC LIMIT 1").bind(e).first();
  const rec = await saveRecord(db, {
    id: `stripe:${subId}`, email: e, license_key: old?.license_key || newKey(), plan: old?.plan || PLAN.subscription, kind: 'subscription',
    status, expires: expires || Date.now() + 35 * DAY, order_id: customer,
  });
  if (!old) {
    await giveToAccount(db, rec, [e]);
    await sendKey(env, rec, origin);
  }
  return rec;
}

// ---------------------------------------------------------------- events

async function handle(env, db, event, origin) {
  const o = event.data?.object || {};
  switch (event.type) {
    case 'checkout.session.completed':
    case 'checkout.session.async_payment_succeeded': {
      // (A bank payment that is still on its way comes again as async_payment_succeeded.)
      if (o.payment_status !== 'paid' && o.payment_status !== 'no_payment_required') return 'not paid yet';
      const email = mail(o.customer_details?.email || o.customer_email);
      const forEmail = referenceEmail(o.client_reference_id);
      const sub = o.mode === 'subscription' ? String(o.subscription?.id || o.subscription || '') : '';
      if (o.mode === 'subscription' && !sub) return 'no subscription';
      const id = sub ? `stripe:${sub}` : `stripe:${o.payment_intent?.id || o.payment_intent || o.id}`;
      const had = await recordById(db, id);
      const rec = await saveRecord(db, {
        id, email, license_key: had?.license_key || newKey(), plan: sub ? PLAN.subscription : PLAN.lifetime, kind: sub ? 'subscription' : 'lifetime',
        status: 'active', expires: sub ? Math.max(had?.expires || 0, Date.now() + 35 * DAY) : 0, order_id: String(o.customer?.id || o.customer || ''), product_id: o.id,
      });
      await giveToAccount(db, rec, [forEmail, email]);
      if (!had) await sendKey(env, rec, origin);
      return 'recorded';
    }
    case 'invoice.paid': {
      const sub = invoiceSub(o);
      if (!sub) return 'not a subscription';
      const lines = o.lines?.data || [];
      const end = Math.max(0, ...lines.map((l) => sec(l.period?.end)));
      const expires = end ? end + GRACE : Date.now() + 35 * DAY;
      const rec = (await recordById(db, `stripe:${sub}`)) || (await adoptSubscription(env, db, sub, { email: o.customer_email, customer: String(o.customer || ''), expires, origin }));
      if (!rec) return 'no email';
      await saveRecord(db, { ...rec, status: 'active', expires: Math.max(rec.expires || 0, expires) });
      return 'renewed';
    }
    case 'customer.subscription.created':
    case 'customer.subscription.updated':
    case 'customer.subscription.deleted': {
      let rec = await recordById(db, `stripe:${o.id}`);
      const end = subEnd(o);
      if (!rec) {
        // (Bought through Hueloop's checkout: the session's event makes the record; a subscription Lemon
        // Squeezy moved here has none until now.)
        if (event.type === 'customer.subscription.deleted' || !['active', 'trialing', 'past_due'].includes(o.status)) return 'nothing to do';
        rec = await adoptSubscription(env, db, o.id, { customer: String(o.customer || ''), expires: end ? end + GRACE : 0, origin });
        if (!rec) return 'no email';
      }
      if (event.type === 'customer.subscription.deleted' || ['canceled', 'unpaid', 'incomplete_expired'].includes(o.status)) {
        // Ended: Pro until the end of what was paid, if that's still to come.
        const ended = sec(o.ended_at) || Date.now();
        await saveRecord(db, { ...rec, status: 'expired', expires: Math.min(rec.expires || ended, ended) });
        return 'ended';
      }
      // Still running (cancelled at the end of its period keeps Pro until then): the paid period.
      if (end) await saveRecord(db, { ...rec, status: 'active', expires: Math.max(rec.expires || 0, end + GRACE) });
      return 'updated';
    }
    case 'charge.refunded': {
      // A lifetime purchase refunded in full: no more Pro. (A refunded month: the subscription's own
      // events end it.)
      if (!o.refunded) return 'partly refunded';
      const pi = String(o.payment_intent?.id || o.payment_intent || '');
      const rec = pi ? await recordById(db, `stripe:${pi}`) : null;
      if (!rec) return 'no lifetime purchase';
      await saveRecord(db, { ...rec, status: 'refunded' });
      await db.prepare('UPDATE users SET license_valid = 0, license_checked = 0 WHERE license_key = ?').bind(rec.license_key).run().catch(() => {});
      return 'refunded';
    }
    default:
      return 'ignored';
  }
}

async function webhook(request, env, db) {
  const body = await request.text();
  if (!(await verifySignature(env.STRIPE_WEBHOOK_SECRET, request.headers.get('Stripe-Signature') || '', body))) {
    return json({ ok: false, error: 'Bad signature.' }, 400);
  }
  let event;
  try {
    event = JSON.parse(body);
  } catch {
    return json({ ok: false, error: 'Bad request.' }, 400);
  }
  if (!event?.id || !event.type) return json({ ok: false, error: 'Bad request.' }, 400);
  await readyStripe(db);
  await readyPurchases(db);
  await ready(db); // (the accounts' tables: Pro goes on the buyer's account)
  const seen = await db.prepare('SELECT 1 FROM stripe_events WHERE id = ?').bind(event.id).first();
  if (seen) return json({ ok: true, done: 'already handled' });
  let done;
  try {
    done = await handle(env, db, event, new URL(request.url).origin);
  } catch (e) {
    // Not noted as handled: Stripe sends it again later.
    console.error('Stripe event', event.type, e);
    return json({ ok: false, error: String(e?.message || e).slice(0, 200) }, 500);
  }
  await db.prepare('INSERT OR IGNORE INTO stripe_events (id, type, created) VALUES (?, ?, ?)').bind(event.id, event.type, Date.now()).run();
  return json({ ok: true, done });
}

/** The signed-in buyer's Stripe billing page. */
async function portal(request, env, db) {
  if (!fromOwnSite(request)) return json({ ok: false, error: 'Not allowed.' }, 403);
  const user = await currentUser(db, request);
  if (!user) return json({ ok: false, error: 'Please sign in first.', signedIn: false }, 401);
  await readyPurchases(db);
  const rec = await db.prepare(`SELECT * FROM purchases WHERE source = 'stripe' AND order_id LIKE 'cus_%' AND (email = ? OR license_key = ?)
    ORDER BY (status = 'active') DESC, updated DESC LIMIT 1`).bind(mail(user.email), user.license_key || '').first();
  if (!rec || !env.STRIPE_SECRET_KEY) {
    // Bought through Lemon Squeezy (still there), or nothing found: where those are managed.
    const ls = await recordForEmail(db, user.email).catch(() => null);
    return json({ ok: true, url: ls?.source === 'lemonsqueezy' ? 'https://app.lemonsqueezy.com/my-orders' : env.STRIPE_PORTAL_URL || 'https://app.lemonsqueezy.com/my-orders' });
  }
  const s = await stripePost(env, 'billing_portal/sessions', { customer: rec.order_id, return_url: `${new URL(request.url).origin}/studio` });
  return json({ ok: true, url: s.url });
}

export async function onRequest({ request, env, params }) {
  const parts = (Array.isArray(params.path) ? params.path : [params.path]).filter(Boolean);
  const route = parts.join('/');
  if (request.method !== 'POST') return json({ ok: false, error: 'Not found.' }, 404);
  if (!env.DB) return json({ ok: false, error: 'Purchases aren’t set up.' }, 503);
  const db = env.DB;
  try {
    if (route === 'webhook') return await webhook(request, env, db);
    if (route === 'portal') {
      await ready(db);
      return await portal(request, env, db);
    }
  } catch (e) {
    return json({ ok: false, error: String(e?.message || e).slice(0, 200) }, 500);
  }
  return json({ ok: false, error: 'Not found.' }, 404);
}
