// Checks that Pro purchases are kept in our own records (functions/api/purchases.js) and that license
// checks use them: copied from a stand-in for Lemon Squeezy's API into a real SQLite database (through a
// stand-in for Cloudflare D1), lifetime keys confirmed without asking Lemon Squeezy, the records
// answering when Lemon Squeezy doesn't, and only the records once it has closed.
//
//   node --no-warnings tools/test-purchases.mjs

import http from 'node:http';
import { DatabaseSync } from 'node:sqlite';
import { toRecords, recordForEmail, recordForKey, syncIfDue, isActive } from '../functions/api/purchases.js';
import { onRequestPost as licenseApi } from '../functions/api/license.js';
import { onRequestGet as statsGet, onRequestPost as statsPost } from '../functions/api/stats.js';
import { refreshPro } from '../functions/api/account/[[path]].js';

// ---- D1 on node:sqlite
const sqlite = new DatabaseSync(':memory:');
function d1() {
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
  return {
    prepare: (sql) => stmt(sql),
    async batch(list) {
      const out = [];
      for (const s of list) out.push(await s.run());
      return out;
    },
  };
}

let failed = 0;
const check = (c, m) => {
  console.log(`${c ? 'ok  ' : 'FAIL'}  ${m}`);
  if (!c) failed++;
};

// ---- A stand-in for Lemon Squeezy: its lists (two pages of license keys), and the license API.
const STORE = 482323;
const LIFETIME = 1385787;
const MONTHLY = 1385870;
const day = 864e5;
const iso = (t) => new Date(t).toISOString();
const key = (id, k, a = {}) => ({ id, attributes: { store_id: STORE, product_id: LIFETIME, order_id: 100 + id, key: k, user_email: `buyer${id}@example.com`, status: 'active', disabled: false, test_mode: false, created_at: iso(Date.now() - 30 * day), ...a } });
const order = (id, a = {}) => ({ id: String(100 + id), attributes: { status: 'paid', refunded: false, user_email: `Buyer${id}@Example.com`, first_order_item: { product_name: 'Hueloop Pro', variant_name: id === 2 || id === 6 ? 'Monthly' : 'Lifetime' }, ...a } });
const KEYS = [
  key(1, 'LIFE-AAAA-1111'), // lifetime
  key(2, 'MONTH-BBBB-2222', { product_id: MONTHLY }), // monthly, paid up
  key(3, 'REFUND-CCCC-3333'), // refunded order
  key(4, 'OFF-DDDD-4444', { status: 'disabled', disabled: true }), // disabled key
  key(5, 'TEST-EEEE-5555', { test_mode: true }), // test mode: never kept
  key(6, 'ENDED-FFFF-6666', { product_id: MONTHLY, status: 'expired' }), // subscription that ended
  key(7, 'OTHER-GGGG-7777', { product_id: 999 }), // another product: never kept
];
for (let i = 0; i < 120; i++) KEYS.push(key(1000 + i, `BULK-${String(i).padStart(4, '0')}-ZZZZ`)); // more than one page
const ORDERS = [order(1), order(2), order(3, { status: 'refunded', refunded: true }), order(4), order(5), order(6), order(7)];
const SUBS = [
  { id: '9002', attributes: { order_id: 102, status: 'active', renews_at: iso(Date.now() + 20 * day), ends_at: null, product_name: 'Hueloop Pro' } },
  { id: '9006', attributes: { order_id: 106, status: 'expired', renews_at: iso(Date.now() - 40 * day), ends_at: iso(Date.now() - 10 * day) } },
];
let lsDown = false;
const hits = { list: 0, validate: 0, activate: 0 };
const server = http.createServer(async (req, res) => {
  const url = new URL(req.url, 'http://x');
  const send = (status, data) => {
    res.writeHead(status, { 'Content-Type': 'application/json' });
    res.end(JSON.stringify(data));
  };
  if (lsDown) return req.socket.destroy();
  const list = { '/license-keys': KEYS, '/orders': ORDERS, '/subscriptions': SUBS }[url.pathname];
  if (list) {
    hits.list++;
    if (req.headers.authorization !== 'Bearer ls-test-key') return send(401, { errors: [{ detail: 'Unauthenticated.' }] });
    const page = Number(url.searchParams.get('page[number]') || 1);
    const size = Number(url.searchParams.get('page[size]') || 10);
    return send(200, { data: list.slice((page - 1) * size, page * size), meta: { page: { currentPage: page, lastPage: Math.max(1, Math.ceil(list.length / size)) } } });
  }
  const m = url.pathname.match(/^\/licenses\/(validate|activate|deactivate)$/);
  if (m) {
    hits[m[1]] = (hits[m[1]] || 0) + 1;
    let body = '';
    for await (const c of req) body += c;
    const k = new URLSearchParams(body).get('license_key');
    const found = KEYS.find((x) => x.attributes.key === k);
    if (!found) return send(404, { valid: false, error: 'license_key not found.' });
    const a = found.attributes;
    const meta = { store_id: a.store_id, product_id: a.product_id, product_name: 'Hueloop Pro', variant_name: a.product_id === MONTHLY ? 'Monthly' : 'Lifetime', customer_email: a.user_email };
    const ok = a.status === 'active';
    return send(200, { valid: ok, activated: ok, license_key: { status: a.status, test_mode: a.test_mode }, instance: m[1] === 'activate' ? { id: 'inst-1' } : null, meta, error: ok ? null : 'This license key is expired.' });
  }
  send(404, {});
});
await new Promise((r) => server.listen(0, r));
const LS_API_URL = `http://127.0.0.1:${server.address().port}`;

const DB = d1();
const env = { DB, LS_API_URL, LS_API_KEY: 'ls-test-key', STATS_KEY: 's'.repeat(32) };
const statsReq = (method, body) => new Request('https://hueloop.app/api/stats', {
  method,
  headers: { Authorization: `Bearer ${env.STATS_KEY}`, 'Content-Type': 'application/json' },
  body: body ? JSON.stringify(body) : undefined,
});
const license = async (action, k, e = env, extra = {}) => {
  const res = await licenseApi({ request: new Request('https://hueloop.app/api/license', { method: 'POST', headers: { 'Content-Type': 'application/json' }, body: JSON.stringify({ action, key: k, ...extra }) }), env: e });
  return { status: res.status, ...(await res.json()) };
};

try {
  // ---- Turning Lemon Squeezy's lists into records
  const recs = toRecords(env, KEYS, ORDERS, SUBS);
  const by = (k) => recs.find((r) => r.license_key === k);
  check(!by('TEST-EEEE-5555') && !by('OTHER-GGGG-7777'), 'test-mode keys and other products are left out');
  check(by('LIFE-AAAA-1111')?.kind === 'lifetime' && by('LIFE-AAAA-1111').status === 'active' && by('LIFE-AAAA-1111').expires === 0, 'a lifetime purchase: active, never ends');
  check(by('LIFE-AAAA-1111').email === 'buyer1@example.com' && by('LIFE-AAAA-1111').plan === 'Lifetime', 'the email is kept in lower case, the plan by name');
  const m = by('MONTH-BBBB-2222');
  check(m?.kind === 'subscription' && m.status === 'active' && m.expires > Date.now() + 20 * day && m.expires < Date.now() + 24 * day, 'a monthly purchase: active until its renewal date, plus a few days');
  check(by('REFUND-CCCC-3333')?.status === 'refunded', 'a refunded order is kept as refunded');
  check(by('OFF-DDDD-4444')?.status === 'disabled', 'a disabled key is kept as disabled');
  check(by('ENDED-FFFF-6666')?.status === 'expired', 'an ended subscription is kept as expired');

  // ---- The copy, from the stats page's button
  const noKey = await statsPost({ request: statsReq('POST', { action: 'sync-purchases' }), env: { ...env, LS_API_KEY: '' } });
  const noKeyData = await noKey.json();
  check(!noKeyData.ok && /LS_API_KEY/.test(noKeyData.error) && noKeyData.purchases?.noKey, 'without an API key the copy says what is missing');
  const wrong = await statsPost({ request: new Request('https://hueloop.app/api/stats', { method: 'POST', headers: { Authorization: 'Bearer nope', 'Content-Type': 'application/json' }, body: '{"action":"sync-purchases"}' }), env });
  check(wrong.status === 401, 'the copy needs the stats key');
  const badKeyRes = await statsPost({ request: statsReq('POST', { action: 'sync-purchases' }), env: { ...env, LS_API_KEY: 'revoked' } });
  const badKey = await badKeyRes.json();
  check(!badKey.ok && /turned the API key down/.test(badKey.error), 'a revoked API key is reported plainly');
  const syncRes = await statsPost({ request: statsReq('POST', { action: 'sync-purchases' }), env });
  const sync = await syncRes.json();
  check(sync.ok && sync.copied === 125, `the copy keeps every Pro key across pages (${sync.copied})`);
  check(sync.purchases.lifetime === 121 && sync.purchases.subscriptions === 1 && sync.purchases.ended === 3, 'the summary counts lifetime, monthly and ended ones');
  check(sync.purchases.sync.finished > 0 && !sync.purchases.sync.error, 'the last copy is noted, without an error');
  const again = await (await statsPost({ request: statsReq('POST', { action: 'sync-purchases' }), env })).json();
  check(again.purchases.total === 125, 'copying again updates the records instead of adding more');
  const stats = await (await statsGet({ request: statsReq('GET'), env })).json();
  check(stats.ok && stats.purchases?.total === 125 && stats.purchases.canSync, 'the stats show the records');

  // ---- Looking records up
  check(isActive(await recordForEmail(DB, ' BUYER1@example.com ')), 'a buyer is found by email, whatever its case');
  check((await recordForKey(DB, 'REFUND-CCCC-3333'))?.status === 'refunded', 'a key is found by itself');

  // ---- /api/license: lifetime keys from the records, the rest still asked
  let before = hits.validate;
  const life = await license('validate', 'LIFE-AAAA-1111', env, { instanceId: 'dev-1' });
  check(life.valid && life.plan === 'Lifetime' && life.instanceId === 'dev-1' && !('record' in life), 'a lifetime key is confirmed…');
  check(hits.validate === before, '…without asking Lemon Squeezy');
  before = hits.validate;
  const month = await license('validate', 'MONTH-BBBB-2222');
  check(month.valid && hits.validate === before + 1, 'a monthly key is still asked about (a subscription can end any month)');
  const act = await license('activate', 'LIFE-AAAA-1111');
  check(act.valid && act.instanceId === 'inst-1' && hits.activate === 1, 'activating a key still goes to Lemon Squeezy (it counts devices)');

  // Lemon Squeezy says a subscription ended: the record follows.
  KEYS[1].attributes.status = 'expired';
  const ended = await license('validate', 'MONTH-BBBB-2222');
  check(!ended.valid && (await recordForKey(DB, 'MONTH-BBBB-2222')).status === 'expired', 'when Lemon Squeezy says a key ended, the record says so too');
  KEYS[1].attributes.status = 'active';
  await DB.prepare("UPDATE purchases SET status = 'active' WHERE license_key = 'MONTH-BBBB-2222'").run();

  // ---- Lemon Squeezy down: the records answer
  lsDown = true;
  const down = await license('validate', 'MONTH-BBBB-2222', env, { instanceId: 'dev-2' });
  check(down.valid && down.instanceId === 'dev-2', 'Lemon Squeezy down: an active monthly record still counts');
  const downAct = await license('activate', 'LIFE-AAAA-1111');
  check(downAct.valid && /^hl-/.test(downAct.instanceId), 'Lemon Squeezy down: a lifetime key can still be activated from its record');
  const unknown = await license('validate', 'NOPE-0000-0000');
  check(!unknown.valid && unknown.status === 502, 'Lemon Squeezy down and no record: the usual "try again"');
  lsDown = false;

  // ---- After Lemon Squeezy closes: only the records
  const closed = { ...env, LS_CLOSED: '1' };
  const hitsBefore = JSON.stringify(hits);
  check((await license('validate', 'LIFE-AAAA-1111', closed)).valid, 'closed: a lifetime key still works');
  check((await license('activate', 'LIFE-AAAA-1111', closed)).valid, 'closed: a lifetime key can be activated on a new device');
  const ref = await license('validate', 'REFUND-CCCC-3333', closed);
  check(!ref.valid && /refunded/.test(ref.error), 'closed: a refunded key doesn’t');
  const gone = await license('validate', 'ENDED-FFFF-6666', closed);
  check(!gone.valid && /subscription has ended/.test(gone.error), 'closed: an ended subscription doesn’t');
  const nf = await license('validate', 'NOPE-0000-0000', closed);
  check(!nf.valid && /couldn’t find/.test(nf.error), 'closed: an unknown key isn’t found');
  check(JSON.stringify(hits) === hitsBefore, 'closed: Lemon Squeezy isn’t asked at all');
  // A subscription whose paid period has run out stops on its own.
  await DB.prepare('UPDATE purchases SET expires = ? WHERE license_key = ?').bind(Date.now() - 1000, 'MONTH-BBBB-2222').run();
  check(!(await license('validate', 'MONTH-BBBB-2222', closed)).valid, 'closed: a monthly record past its paid period stops');

  // ---- Accounts: the purchase email gives Pro from the records
  sqlite.exec(`CREATE TABLE IF NOT EXISTS users (
    id TEXT PRIMARY KEY, email TEXT UNIQUE NOT NULL, created INTEGER NOT NULL, favorites TEXT NOT NULL DEFAULT '[]',
    license_key TEXT, license_instance TEXT, license_plan TEXT, license_valid INTEGER NOT NULL DEFAULT 0,
    license_checked INTEGER NOT NULL DEFAULT 0, license_source TEXT, reserved_at INTEGER NOT NULL DEFAULT 0)`);
  sqlite.prepare('INSERT INTO users (id, email, created) VALUES (?, ?, ?)').run('u1', 'buyer1@example.com', Date.now());
  sqlite.prepare('INSERT INTO users (id, email, created) VALUES (?, ?, ?)').run('u2', 'buyer3@example.com', Date.now());
  before = hits.list;
  const u1 = await refreshPro(closed, DB, sqlite.prepare('SELECT * FROM users WHERE id = ?').get('u1'), { force: true });
  check(u1.license_key === 'LIFE-AAAA-1111' && u1.license_valid === 1 && u1.license_source === 'email', 'closed: signing in with the purchase email gives Pro from the records');
  const u2 = await refreshPro(closed, DB, sqlite.prepare('SELECT * FROM users WHERE id = ?').get('u2'), { force: true });
  check(!u2.license_key && !u2.license_valid, 'a refunded buyer’s email gives nothing');
  const u1open = await refreshPro(env, DB, { ...sqlite.prepare('SELECT * FROM users WHERE id = ?').get('u1'), license_checked: 0 }, { force: true });
  check(u1open.license_valid === 1 && hits.list === before && hits.validate === JSON.parse(hitsBefore).validate, 'an account’s lifetime key is re-checked from the records alone');

  // ---- The daily copy: only one visit starts it, once a day
  await DB.prepare('UPDATE purchase_sync SET started = 0 WHERE id = 1').run();
  before = hits.list;
  const [a, b] = await Promise.all([syncIfDue(env, DB), syncIfDue(env, DB)]);
  check([a, b].filter(Boolean).length === 1 && hits.list > before, 'two visits at once: one copy');
  before = hits.list;
  check((await syncIfDue(env, DB)) === null && hits.list === before, 'the next visit the same day copies nothing');
  check((await syncIfDue(closed, DB)) === null, 'closed: nothing to copy');
} finally {
  server.close();
}

console.log(failed ? `\n${failed} check(s) failed` : '\nAll purchase checks passed');
process.exit(failed ? 1 : 0);
