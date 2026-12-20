// Checks Hueloop Pro sold through Stripe (functions/api/stripe) against a real SQLite database standing
// in for Cloudflare D1 and a stand-in for Stripe's API: signed events only, a lifetime purchase (a
// new HL- key, Pro on the buyer's account, the key accepted by /api/license), the same event twice,
// a refund, a subscription and its renewals, cancelling at the end of the period and ending, Pro on
// the account checkout was opened from, a subscription Lemon Squeezy moved to Stripe keeping its key
// (and Lemon Squeezy no longer asked about it), the billing page, and sales from Stripe's codes.
//
//   node --no-warnings tools/test-stripe.mjs

import { DatabaseSync } from 'node:sqlite';
import http from 'node:http';
import { onRequest, verifySignature, referenceEmail, newKey } from '../functions/api/stripe/[[path]].js';
import { onRequestPost as license } from '../functions/api/license.js';
import { ready as readyAccounts } from '../functions/api/account/[[path]].js';
import { onRequestGet as deal } from '../functions/api/deal.js';
import { readyPurchases, recordForKey } from '../functions/api/purchases.js';
import { sha256Hex } from '../functions/api/license.js';

// ---- D1 on node:sqlite
const sqlite = new DatabaseSync(':memory:');
const stmt = (sql, args = []) => ({
  bind: (...a) => stmt(sql, a),
  async first() {
    return sqlite.prepare(sql).get(...args) ?? null;
  },
  async all() {
    return { results: sqlite.prepare(sql).all(...args) };
  },
  async run() {
    const r = sqlite.prepare(sql).run(...args);
    return { meta: { changes: Number(r.changes) } };
  },
});
const db = {
  prepare: (sql) => stmt(sql),
  async batch(list) {
    const out = [];
    for (const s of list) out.push(await s.run());
    return out;
  },
};

// ---- A stand-in for Stripe's API (and for Lemon Squeezy's, which must not be asked about Stripe keys)
const asked = [];
const fake = http.createServer((q, r) => {
  asked.push(`${q.method} ${q.url}`);
  r.setHeader('Content-Type', 'application/json');
  if (q.url.startsWith('/v1/customers/cus_bob')) return r.end(JSON.stringify({ id: 'cus_bob', email: 'Bob@Example.com' }));
  if (q.url.startsWith('/v1/billing_portal/sessions') && q.method === 'POST') return r.end(JSON.stringify({ url: 'https://billing.stripe.com/session/test_123' }));
  if (q.url.startsWith('/v1/promotion_codes')) {
    return r.end(JSON.stringify({ data: [
      { code: 'HOLIDAY', active: true, expires_at: Math.floor(Date.now() / 1000) + 86400, coupon: { percent_off: 25, duration: 'repeating', duration_in_months: 3, valid: true } },
      { code: 'SECRET100', active: true, coupon: { percent_off: 100, duration: 'once', valid: true } },
    ] }));
  }
  if (q.url.startsWith('/ls/')) {
    r.statusCode = 404;
    return r.end(JSON.stringify({ valid: false, error: 'license_key not found', license_key: null }));
  }
  r.statusCode = 404;
  r.end('{}');
});
await new Promise((res) => fake.listen(0, '127.0.0.1', res));
const FAKE = `http://127.0.0.1:${fake.address().port}`;

const SECRET = 'whsec_test_secret';
const env = { DB: db, STRIPE_WEBHOOK_SECRET: SECRET, STRIPE_SECRET_KEY: 'sk_test_x', STRIPE_API_URL: `${FAKE}/v1`, LS_API_URL: `${FAKE}/ls` };

let failed = 0;
const check = (c, m) => {
  console.log(`${c ? 'ok  ' : 'FAIL'}  ${m}`);
  if (!c) failed++;
};

const hex = (buf) => [...new Uint8Array(buf)].map((b) => b.toString(16).padStart(2, '0')).join('');
async function sign(body, t = Math.floor(Date.now() / 1000)) {
  const key = await crypto.subtle.importKey('raw', new TextEncoder().encode(SECRET), { name: 'HMAC', hash: 'SHA-256' }, false, ['sign']);
  return `t=${t},v1=${hex(await crypto.subtle.sign('HMAC', key, new TextEncoder().encode(`${t}.${body}`)))}`;
}
let n = 0;
async function send(type, object, { id = `evt_${++n}`, signature } = {}) {
  const body = JSON.stringify({ id, type, data: { object } });
  const request = new Request('https://hueloop.app/api/stripe/webhook', { method: 'POST', headers: { 'Stripe-Signature': signature ?? (await sign(body)) }, body });
  const res = await onRequest({ request, env, params: { path: ['webhook'] } });
  return { status: res.status, data: await res.json() };
}
async function licenseCheck(key, action = 'validate') {
  const request = new Request('https://hueloop.app/api/license', { method: 'POST', headers: { 'Content-Type': 'application/json', Origin: 'https://hueloop.app' }, body: JSON.stringify({ action, key }) });
  return (await license({ request, env })).json();
}
const rec = (id) => sqlite.prepare('SELECT * FROM purchases WHERE id = ?').get(id);
const user = (email) => sqlite.prepare('SELECT * FROM users WHERE email = ?').get(email);

// The accounts' tables, and two people with accounts.
await readyAccounts(db);
await readyPurchases(db);
async function person(id, email) {
  const sid = `session-${id}-${'x'.repeat(30)}`;
  sqlite.prepare('INSERT INTO users (id, email, created) VALUES (?, ?, ?)').run(id, email, Date.now());
  sqlite.prepare('INSERT INTO sessions (id_hash, user_id, expires) VALUES (?, ?, ?)').run(await sha256Hex(sid), id, Date.now() + 864e5);
  return sid;
}
const anaSid = await person('u-ana', 'ana@example.com');
await person('u-cem', 'cem@example.com');

try {
  // ---- Signatures
  check(/^HL(-[A-Z2-9]{5}){4}$/.test(newKey()), 'keys look like HL-XXXXX-XXXXX-XXXXX-XXXXX');
  check(referenceEmail(`e${Buffer.from('cem@example.com').toString('hex')}`) === 'cem@example.com' && referenceEmail('x') === '', 'the account’s email comes back from client_reference_id');
  let r = await send('checkout.session.completed', { id: 'cs_1' }, { signature: 't=1,v1=00' });
  check(r.status === 400, 'an event without a good signature is refused');
  const body = '{"id":"evt_old"}';
  check(!(await verifySignature(SECRET, await sign(body, Math.floor(Date.now() / 1000) - 3600), body)), 'an old signed event is refused (replay)');

  // ---- A lifetime purchase
  const lifetime = { id: 'cs_life', mode: 'payment', payment_status: 'paid', payment_intent: 'pi_life', customer: 'cus_ana', customer_details: { email: 'Ana@Example.com' } };
  r = await send('checkout.session.completed', lifetime, { id: 'evt_life' });
  const life = rec('stripe:pi_life');
  check(r.data.ok && life && life.kind === 'lifetime' && life.status === 'active' && life.expires === 0 && /^HL-/.test(life.license_key) && life.email === 'ana@example.com', `a lifetime purchase becomes a record with a new key (${life?.license_key})`);
  check(user('ana@example.com').license_key === life.license_key && user('ana@example.com').license_valid === 1, 'and Pro goes on the buyer’s account at once');
  let v = await licenseCheck(life.license_key);
  check(v.valid && v.plan === 'Lifetime', 'the key unlocks Pro through /api/license');
  check(!asked.some((a) => a.includes('/ls/')), 'and Lemon Squeezy isn’t asked about a Stripe key');
  r = await send('checkout.session.completed', lifetime, { id: 'evt_life' });
  check(r.data.done === 'already handled' && sqlite.prepare("SELECT COUNT(*) AS n FROM purchases WHERE source = 'stripe'").get().n === 1, 'the same event twice is handled once');
  r = await send('checkout.session.completed', { ...lifetime, id: 'cs_life2' });
  check(rec('stripe:pi_life').license_key === life.license_key, 'a repeat of the same payment keeps its key');

  // ---- Refunded
  await send('charge.refunded', { id: 'ch_1', refunded: true, payment_intent: 'pi_life' });
  check(rec('stripe:pi_life').status === 'refunded' && user('ana@example.com').license_valid === 0, 'a refund ends Pro (record and account)');
  v = await licenseCheck(life.license_key);
  check(!v.valid && /refunded/.test(v.error), 'and the key says it was refunded');

  // ---- A subscription, bought from the account of another email
  const ref = `e${Buffer.from('cem@example.com').toString('hex')}`;
  r = await send('checkout.session.completed', { id: 'cs_sub', mode: 'subscription', payment_status: 'paid', subscription: 'sub_1', customer: 'cus_cem', client_reference_id: ref, customer_details: { email: 'cem.work@example.com' } });
  const sub = rec('stripe:sub_1');
  check(sub && sub.kind === 'subscription' && sub.status === 'active' && sub.expires > Date.now() + 30 * 864e5, 'a subscription becomes a record that runs about a month');
  check(user('cem@example.com').license_key === sub.license_key, 'Pro goes on the account checkout was opened from, though the buyer typed another email');
  const end = Math.floor(Date.now() / 1000) + 40 * 86400;
  await send('invoice.paid', { id: 'in_1', customer: 'cus_cem', customer_email: 'cem.work@example.com', parent: { subscription_details: { subscription: 'sub_1' } }, lines: { data: [{ period: { end } }] } });
  check(Math.abs(rec('stripe:sub_1').expires - (end * 1000 + 3 * 864e5)) < 1000, 'a paid invoice runs it to the end of that period (and three days), wherever the API version puts the subscription');
  await send('customer.subscription.updated', { id: 'sub_1', status: 'active', cancel_at_period_end: true, items: { data: [{ current_period_end: end }] } });
  check(rec('stripe:sub_1').status === 'active', 'cancelled at the end of the period: still Pro until then');
  await send('customer.subscription.deleted', { id: 'sub_1', status: 'canceled', ended_at: Math.floor(Date.now() / 1000) });
  check(rec('stripe:sub_1').status === 'expired', 'ended: no more Pro');
  v = await licenseCheck(sub.license_key);
  check(!v.valid, 'and its key no longer unlocks Pro');

  // ---- A subscription Lemon Squeezy moved to Stripe keeps its key
  sqlite.prepare(`INSERT INTO purchases (id, source, email, license_key, plan, kind, status, expires, order_id, product_id, created, updated)
    VALUES ('ls:77', 'lemonsqueezy', 'bob@example.com', 'LS-BOB-KEY-1234', 'Hueloop Pro - Monthly', 'subscription', 'active', ?, '9', '1385870', 1, 1)`).run(Date.now() + 10 * 864e5);
  await send('customer.subscription.created', { id: 'sub_mig', status: 'active', customer: 'cus_bob', items: { data: [{ current_period_end: end }] } });
  const mig = rec('stripe:sub_mig');
  check(mig && mig.license_key === 'LS-BOB-KEY-1234' && mig.email === 'bob@example.com', 'a subscription Lemon Squeezy moved here keeps its key (found by the buyer’s email from Stripe)');
  // Lemon Squeezy then stops billing it: its copy says it ended.
  sqlite.prepare("UPDATE purchases SET status = 'expired' WHERE id = 'ls:77'").run();
  const before = asked.length;
  v = await licenseCheck('LS-BOB-KEY-1234');
  check(v.valid, 'its key still unlocks Pro after Lemon Squeezy stops billing it');
  check(!asked.slice(before).some((a) => a.includes('/ls/')), 'and Lemon Squeezy isn’t asked about it any more');
  check((await recordForKey(db, 'LS-BOB-KEY-1234')).source === 'stripe', 'the Stripe record is the one that counts for that key');
  await send('invoice.paid', { id: 'in_mig', customer: 'cus_bob', subscription: 'sub_mig', lines: { data: [{ period: { end: end + 30 * 86400 } }] } });
  check(rec('stripe:sub_mig').expires > end * 1000 + 25 * 864e5, 'and Stripe’s renewals extend it');

  // ---- A subscription Stripe mentions first through an invoice (no session, no Lemon Squeezy record)
  await send('invoice.paid', { id: 'in_new', customer: 'cus_dan', customer_email: 'dan@example.com', subscription: 'sub_dan', lines: { data: [{ period: { end } }] } });
  check(/^HL-/.test(rec('stripe:sub_dan')?.license_key || ''), 'a subscription seen first on an invoice gets a record and a new key');

  // ---- Anything else is ignored; an unpaid session isn't a purchase
  r = await send('payment_intent.created', { id: 'pi_x' });
  check(r.data.done === 'ignored', 'other events are ignored');
  await send('checkout.session.completed', { id: 'cs_wait', mode: 'payment', payment_status: 'unpaid', payment_intent: 'pi_wait', customer_details: { email: 'eve@example.com' } });
  check(!rec('stripe:pi_wait'), 'a bank payment still on its way isn’t Pro yet');
  await send('checkout.session.async_payment_succeeded', { id: 'cs_wait', mode: 'payment', payment_status: 'paid', payment_intent: 'pi_wait', customer_details: { email: 'eve@example.com' } });
  check(rec('stripe:pi_wait')?.status === 'active', 'and is once it arrives');

  // ---- The billing page
  sqlite.prepare("UPDATE purchases SET email = 'ana@example.com', status = 'active' WHERE id = 'stripe:pi_life'").run();
  const pr = await onRequest({ request: new Request('https://hueloop.app/api/stripe/portal', { method: 'POST', headers: { Origin: 'https://hueloop.app', Authorization: `Bearer ${anaSid}` } }), env, params: { path: ['portal'] } });
  const pd = await pr.json();
  check(pd.url === 'https://billing.stripe.com/session/test_123' && asked.some((a) => a.startsWith('POST /v1/billing_portal/sessions')), 'a signed-in buyer gets their own Stripe billing page');
  const anon = await onRequest({ request: new Request('https://hueloop.app/api/stripe/portal', { method: 'POST', headers: { Origin: 'https://hueloop.app' } }), env, params: { path: ['portal'] } });
  check(anon.status === 401, 'and only when signed in');

  // ---- Sales from Stripe's promotion codes
  const d = await (await deal({ env: { ...env, SALES: 'stripe' } })).json();
  check(d.deal?.code === 'HOLIDAY' && d.deal.percent === 25 && d.deal.duration === 'repeating' && d.deal.months === 3 && d.deal.ends > Date.now(), 'a listed Stripe promotion code is the deal on (percent, duration, end)');
  check(!JSON.stringify(d).includes('SECRET100'), 'and an unlisted code is never shown');
} catch (e) {
  failed++;
  console.log(`FAIL  ${e.stack}`);
}
fake.close();
console.log(failed ? `\n${failed} failed` : '\nStripe purchases work');
process.exit(failed ? 1 : 0);
