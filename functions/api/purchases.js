// Hueloop Pro purchases kept in our own database (D1), so Pro doesn't depend on Lemon Squeezy being
// there. Lemon Squeezy stops processing on March 31, 2027 (it is moving its sellers to Stripe Managed
// Payments): every Pro purchase is copied here from its API, once a day and from the button on
// hueloop.app/stats, and license checks read these records first. Lifetime keys are answered from
// here without asking Lemon Squeezy at all; monthly keys are still asked (a subscription can end any
// month) and fall back to the record when Lemon Squeezy doesn't answer. After the date, only the
// records are used.
//
// Settings (Cloudflare → your Pages project → Settings):
//   LS_API_KEY  (secret) a Lemon Squeezy API key (Settings → API in Lemon Squeezy). Without it nothing is
//               copied, and the stats page says so.
//   LS_CLOSED   optional: "1" to stop asking Lemon Squeezy now (records only); otherwise that happens
//               by itself on April 1, 2027.
//   LS_API_URL  optional: a stand-in for Lemon Squeezy's API, for local testing (unset in production).
//
// A record: one license key (its id from Lemon Squeezy), who bought it, the plan, whether it is a
// lifetime purchase or a subscription, and its status: active, expired, disabled or refunded. A
// subscription's record carries the end of its paid period (plus a few days), so it runs out on its
// own if nothing renews it.

// Lemon Squeezy's API. LS_API_URL can point it at a stand-in for local testing (unset in production).
export const lsApi = (env) => env.LS_API_URL || 'https://api.lemonsqueezy.com/v1';

// Hueloop's store and its Pro products in live mode (Monthly, Lifetime). They're built in so that a
// mistyped or outdated setting can't turn real keys away. Test-mode products have their own ids
// and are never accepted, so nobody gets Pro with a test card.
const STORE_ID = '482323';
const PRO_PRODUCTS = ['1385870', '1385787'];
const TEST_PRODUCTS = ['1385590', '1385595'];
const ids = (v) => String(v ?? '').split(/[^0-9]+/).filter(Boolean);
export const stores = (env) => [...new Set([STORE_ID, ...ids(env.LS_STORE_ID)])];

/** Is this Lemon Squeezy store and product (from a key's details) Hueloop Pro? '' if so, or why not. */
export function notOurs(env, { store_id, product_id, product_name, test_mode } = {}) {
  if (!stores(env).includes(String(store_id))) return 'This key is from a different store.';
  if (test_mode === true || TEST_PRODUCTS.includes(String(product_id))) return 'This is a test key from Lemon Squeezy’s test mode, so it can’t unlock Pro. Use the key from a real purchase.';
  if (![...PRO_PRODUCTS, ...ids(env.LS_PRODUCT_ID)].includes(String(product_id))) return `This key is for ${product_name ? `“${product_name}”` : 'a different product'}, not Hueloop Pro.`;
  return '';
}

// Lemon Squeezy stops processing transactions on March 31, 2027: from the next day only our records count.
const LS_END = Date.UTC(2027, 3, 1);
/** True once Lemon Squeezy is no longer asked about keys (only our records are used). */
export const lsClosed = (env) => env.LS_CLOSED === '1' || Date.now() >= LS_END;

const DAY = 864e5;
// A subscription's record stays active this long past its paid period (a late renewal, a retried card).
const GRACE = 3 * DAY;
const SYNC_EVERY = DAY;
// Pages of 100 asked for in one copy, at most (Cloudflare allows 50 requests to other sites per visit
// on the free plan). Enough for 4,000 keys; past that the copy carries on from the button.
const MAX_PAGES = 40;

const SCHEMA = [
  `CREATE TABLE IF NOT EXISTS purchases (
    id TEXT PRIMARY KEY, source TEXT NOT NULL, email TEXT NOT NULL, license_key TEXT, plan TEXT NOT NULL DEFAULT '',
    kind TEXT NOT NULL, status TEXT NOT NULL, expires INTEGER NOT NULL DEFAULT 0, order_id TEXT, product_id TEXT,
    created INTEGER NOT NULL, updated INTEGER NOT NULL)`,
  'CREATE INDEX IF NOT EXISTS purchases_email ON purchases (email)',
  'CREATE INDEX IF NOT EXISTS purchases_key ON purchases (license_key)',
  // One row: when the last copy from Lemon Squeezy started and finished, how many it copied, and why it failed.
  `CREATE TABLE IF NOT EXISTS purchase_sync (
    id INTEGER PRIMARY KEY CHECK (id = 1), started INTEGER NOT NULL DEFAULT 0, finished INTEGER NOT NULL DEFAULT 0,
    copied INTEGER NOT NULL DEFAULT 0, error TEXT NOT NULL DEFAULT '')`,
  'INSERT OR IGNORE INTO purchase_sync (id) VALUES (1)',
];
let schemaReady = null;
export function readyPurchases(db) {
  schemaReady ||= db.batch(SCHEMA.map((q) => db.prepare(q))).catch((e) => {
    schemaReady = null;
    throw e;
  });
  return schemaReady;
}

/** Does this record give Pro right now? */
export const isActive = (rec) => !!rec && rec.status === 'active' && (!rec.expires || rec.expires > Date.now());

// Lifetime purchases before subscriptions, then the latest end of a paid period.
const BEST = "ORDER BY (status = 'active' AND (expires = 0 OR expires > ?)) DESC, kind = 'lifetime' DESC, expires = 0 DESC, expires DESC, updated DESC LIMIT 1";

/** The record for a license key, or null. */
export async function recordForKey(db, key) {
  if (!db || !key) return null;
  await readyPurchases(db);
  return db.prepare(`SELECT * FROM purchases WHERE license_key = ? ${BEST}`).bind(key, Date.now()).first();
}

/** The best record bought with this email (an active one first, a lifetime one before a subscription), or null. */
export async function recordForEmail(db, email) {
  const e = String(email || '').trim().toLowerCase();
  if (!db || !e) return null;
  await readyPurchases(db);
  return db.prepare(`SELECT * FROM purchases WHERE email = ? ${BEST}`).bind(e, Date.now()).first();
}

/** Note what Lemon Squeezy just said about a key we have a record of (an ended subscription, a disabled key). */
export async function noteStatus(db, rec, status) {
  if (!db || !rec || !['expired', 'disabled'].includes(status) || rec.status === status) return;
  await db.prepare('UPDATE purchases SET status = ?, updated = ? WHERE id = ?').bind(status, Date.now(), rec.id).run();
}

// ---------------------------------------------------------------- copying from Lemon Squeezy

const time = (s) => {
  const t = Date.parse(s || '');
  return Number.isFinite(t) ? t : 0;
};

/** Every item of a Lemon Squeezy list (all pages), within the page budget. */
async function listAll(env, path, budget) {
  const out = [];
  for (let page = 1; ; page++) {
    if (budget.left <= 0) throw new Error('Too many purchases to copy in one go. Press the button again to carry on.');
    budget.left--;
    const sep = path.includes('?') ? '&' : '?';
    let res;
    try {
      res = await fetch(`${lsApi(env)}/${path}${sep}page[number]=${page}&page[size]=100`, {
        headers: { Accept: 'application/vnd.api+json', Authorization: `Bearer ${env.LS_API_KEY}` },
      });
    } catch {
      throw new Error('Lemon Squeezy didn’t answer.');
    }
    if (res.status === 401) throw new Error('Lemon Squeezy turned the API key down (LS_API_KEY). Make a new one in Lemon Squeezy → Settings → API.');
    if (!res.ok) throw new Error(`Lemon Squeezy answered ${res.status}.`);
    const data = await res.json().catch(() => null);
    if (!data || !Array.isArray(data.data)) throw new Error('Lemon Squeezy sent something unexpected.');
    out.push(...data.data);
    const last = data.meta?.page?.lastPage;
    if (!data.data.length || (last ? page >= last : data.data.length < 100)) return out;
  }
}

/** A plan's name as the license checks show it: the variant, or the product when there's one variant. */
const planName = (item = {}) => (item.variant_name && item.variant_name !== 'Default' ? item.variant_name : item.product_name || '');

/** Turn Lemon Squeezy's license keys, orders and subscriptions into our records. */
export function toRecords(env, keys, orders, subs, at = Date.now()) {
  const orderOf = new Map(orders.map((o) => [String(o.id), o.attributes || {}]));
  const subOf = new Map();
  for (const s of subs) {
    const a = s.attributes || {};
    const prev = subOf.get(String(a.order_id));
    // An order has one subscription; if a list ever repeats one, the one that ends last wins.
    if (!prev || Math.max(time(a.ends_at), time(a.renews_at)) > Math.max(time(prev.ends_at), time(prev.renews_at))) subOf.set(String(a.order_id), a);
  }
  const out = [];
  for (const k of keys) {
    const a = k.attributes || {};
    const order = orderOf.get(String(a.order_id)) || {};
    const item = order.first_order_item || {};
    if (notOurs(env, { store_id: a.store_id, product_id: a.product_id, test_mode: a.test_mode || order.test_mode })) continue;
    if (typeof a.key !== 'string' || !a.key) continue;
    const sub = subOf.get(String(a.order_id));
    const kind = sub ? 'subscription' : 'lifetime';
    let status = 'active';
    let expires = 0;
    if (order.refunded || order.status === 'refunded') status = 'refunded';
    else if (a.disabled || a.status === 'disabled') status = 'disabled';
    else if (a.status === 'expired') status = 'expired';
    if (sub) {
      if (['expired', 'unpaid'].includes(sub.status)) status = status === 'active' ? 'expired' : status;
      // A cancelled subscription still runs to the end of what was paid (ends_at).
      const end = Math.max(time(sub.ends_at), time(sub.renews_at));
      expires = end ? end + GRACE : 0;
      if (!expires && status === 'active') expires = at + 35 * DAY; // no date given: about a month, renewed by each copy
    }
    if (a.expires_at && time(a.expires_at)) expires = expires ? Math.min(expires, time(a.expires_at)) : time(a.expires_at);
    out.push({
      id: `ls:${k.id}`,
      source: 'lemonsqueezy',
      email: String(a.user_email || order.user_email || '').trim().toLowerCase(),
      license_key: a.key,
      plan: planName(item) || sub?.product_name || '',
      kind,
      status,
      expires,
      order_id: String(a.order_id || ''),
      product_id: String(a.product_id || ''),
      created: time(a.created_at) || at,
    });
  }
  return out;
}

/** Copy every Pro purchase from Lemon Squeezy into the purchases table. Resolves with { copied }. */
export async function syncFromLemonSqueezy(env, db) {
  if (!env.LS_API_KEY) throw new Error('No Lemon Squeezy API key (LS_API_KEY) is set, so nothing can be copied.');
  if (lsClosed(env)) throw new Error('Lemon Squeezy has closed: the records copied before then are what Pro uses now.');
  await readyPurchases(db);
  const budget = { left: MAX_PAGES };
  const keys = [];
  const orders = [];
  const subs = [];
  for (const store of stores(env)) {
    const f = `filter[store_id]=${encodeURIComponent(store)}`;
    keys.push(...(await listAll(env, `license-keys?${f}`, budget)));
    orders.push(...(await listAll(env, `orders?${f}`, budget)));
    subs.push(...(await listAll(env, `subscriptions?${f}`, budget)));
  }
  const at = Date.now();
  const records = toRecords(env, keys, orders, subs, at);
  const upsert = `INSERT INTO purchases (id, source, email, license_key, plan, kind, status, expires, order_id, product_id, created, updated)
    VALUES (?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?)
    ON CONFLICT (id) DO UPDATE SET email = excluded.email, license_key = excluded.license_key, plan = excluded.plan,
      kind = excluded.kind, status = excluded.status, expires = excluded.expires, order_id = excluded.order_id,
      product_id = excluded.product_id, updated = excluded.updated`;
  for (let i = 0; i < records.length; i += 50) {
    await db.batch(records.slice(i, i + 50).map((r) => db.prepare(upsert)
      .bind(r.id, r.source, r.email, r.license_key, r.plan, r.kind, r.status, r.expires, r.order_id, r.product_id, r.created, at)));
  }
  await db.prepare("UPDATE purchase_sync SET finished = ?, copied = ?, error = '' WHERE id = 1").bind(Date.now(), records.length).run();
  return { copied: records.length };
}

/** Run the copy and note how it went (for the stats page). Never throws. */
export async function runSync(env, db) {
  try {
    await readyPurchases(db);
    await db.prepare('UPDATE purchase_sync SET started = ? WHERE id = 1').bind(Date.now()).run();
    return { ok: true, ...(await syncFromLemonSqueezy(env, db)) };
  } catch (e) {
    const error = String(e?.message || e).slice(0, 300);
    await db.prepare('UPDATE purchase_sync SET finished = ?, error = ? WHERE id = 1').bind(Date.now(), error).run().catch(() => {});
    return { ok: false, error };
  }
}

/** Copy from Lemon Squeezy when the last copy is a day old (only one visit gets to start it). */
export async function syncIfDue(env, db) {
  if (!db || !env.LS_API_KEY || lsClosed(env)) return null;
  try {
    await readyPurchases(db);
    const at = Date.now();
    const claim = await db.prepare('UPDATE purchase_sync SET started = ? WHERE id = 1 AND started < ?').bind(at, at - SYNC_EVERY).run();
    if (!claim.meta?.changes) return null;
  } catch {
    return null;
  }
  return runSync(env, db);
}

/** What the stats page shows: how many purchases are kept, by kind, and how the last copy went. */
export async function purchaseSummary(env, db) {
  await readyPurchases(db);
  const at = Date.now();
  const rows = (await db.prepare(`SELECT kind, status, (status = 'active' AND (expires = 0 OR expires > ?)) AS live, COUNT(*) AS n
    FROM purchases GROUP BY kind, status, live`).bind(at).all()).results || [];
  const sync = await db.prepare('SELECT started, finished, copied, error FROM purchase_sync WHERE id = 1').first();
  const count = (f) => rows.filter(f).reduce((s, r) => s + r.n, 0);
  return {
    total: count(() => true),
    lifetime: count((r) => r.kind === 'lifetime' && r.live),
    subscriptions: count((r) => r.kind === 'subscription' && r.live),
    ended: count((r) => !r.live),
    sync: sync || { started: 0, finished: 0, copied: 0, error: '' },
    canSync: !!env.LS_API_KEY && !lsClosed(env),
    noKey: !env.LS_API_KEY,
    closed: lsClosed(env),
  };
}
