// Cloudflare Pages Function at /api/license: checks Hueloop Pro license keys, with our own records of
// every purchase (functions/api/purchases.js) and with Lemon Squeezy. Keys sold through Stripe
// (HL-…, functions/api/stripe) are answered from the records alone.
//
// Settings (Cloudflare → your Pages project → Settings → Variables):
//   DB             the D1 database binding: the purchase records (without it, only Lemon Squeezy is asked)
//   LS_STORE_ID    optional: another Lemon Squeezy store id to accept besides Hueloop's (in purchases.js)
//   LS_PRODUCT_ID  optional: more product ids to accept besides Hueloop Pro's (in purchases.js), separated by
//                  commas or spaces
//   LICENSE_SIGNING_KEY  (secret) the private key that signs license tokens, as JSON. The app checks
//                  each token with the matching public key in js/config.js, so a license can't be
//                  faked by editing the browser's storage. Without it, the app asks this server
//                  every time it opens instead (and Pro needs a connection).
//
// Lemon Squeezy's license API needs no secret key; this function makes sure a key belongs to your
// store and product before the app unlocks Pro, and keeps the app on its own origin. The account
// functions (functions/api/account) use the same checks for keys linked to an account.

import { lsApi, notOurs, lsClosed, recordForKey, isActive, noteStatus } from './purchases.js';

export { lsApi, notOurs };
const ACTIONS = { activate: 'activate', validate: 'validate', deactivate: 'deactivate' };

const TOKEN_TTL = 10 * 24 * 3600 * 1000; // a signed license works offline this long; the app renews it daily

export const json = (data, status = 200, headers = {}) =>
  new Response(JSON.stringify(data), { status, headers: { 'Content-Type': 'application/json', 'Cache-Control': 'no-store', ...headers } });

const b64url = (bytes) => btoa(String.fromCharCode(...new Uint8Array(bytes))).replace(/\+/g, '-').replace(/\//g, '_').replace(/=+$/, '');

export async function sha256Hex(text) {
  const d = await crypto.subtle.digest('SHA-256', new TextEncoder().encode(text));
  return [...new Uint8Array(d)].map((b) => b.toString(16).padStart(2, '0')).join('');
}

/** True for requests from Hueloop's own pages (browsers send the page's origin with every request). */
export function fromOwnSite(request) {
  const origin = request.headers.get('Origin');
  if (!origin) return true;
  try {
    return new URL(origin).host === new URL(request.url).host;
  } catch {
    return false; // e.g. "null" from a sandboxed frame
  }
}

export const isKey = (key) => typeof key === 'string' && /^[A-Za-z0-9-]{8,80}$/.test(key);

/** A token the app can check offline: this key, this browser, until `exp`. Empty without a signing key. */
export async function signToken(env, key, instanceId, plan) {
  if (!env.LICENSE_SIGNING_KEY) return '';
  try {
    const jwk = JSON.parse(env.LICENSE_SIGNING_KEY);
    const priv = await crypto.subtle.importKey('jwk', jwk, { name: 'ECDSA', namedCurve: 'P-256' }, false, ['sign']);
    const payload = { v: 1, kh: (await sha256Hex(key)).slice(0, 32), i: instanceId, p: plan, exp: Date.now() + TOKEN_TTL };
    const body = b64url(new TextEncoder().encode(JSON.stringify(payload)));
    const sig = await crypto.subtle.sign({ name: 'ECDSA', hash: 'SHA-256' }, priv, new TextEncoder().encode(body));
    return `${body}.${b64url(sig)}`;
  } catch {
    return '';
  }
}

/**
 * Ask Lemon Squeezy about a key: activate (uses one of its activations), validate or deactivate.
 * Resolves with { valid, status, plan, email, instanceId, error } (plus `deactivated`), or throws
 * { status: 502, error } when Lemon Squeezy doesn't answer.
 */
export async function checkLicense(env, action, key, { instanceId = '', name = 'Hueloop' } = {}) {
  const form = new URLSearchParams({ license_key: key });
  if (action === 'activate') form.set('instance_name', String(name).slice(0, 60));
  else if (instanceId) form.set('instance_id', instanceId);
  let data;
  try {
    const res = await fetch(`${lsApi(env)}/licenses/${action}`, {
      method: 'POST',
      headers: { Accept: 'application/json', 'Content-Type': 'application/x-www-form-urlencoded' },
      body: form,
    });
    data = await res.json();
  } catch {
    throw Object.assign(new Error('The license service didn’t answer. Please try again.'), { status: 502 });
  }
  if (action === 'deactivate') return { valid: false, deactivated: !!data?.deactivated };
  const meta = data?.meta || {};
  const wrong = data?.license_key ? notOurs(env, { ...meta, test_mode: data.license_key.test_mode }) : '';
  if (wrong) return { valid: false, status: '', plan: '', email: '', instanceId: '', error: wrong };
  const status = data?.license_key?.status || '';
  const ok = action === 'activate' ? !!data?.activated : !!data?.valid;
  const valid = ok && (status === 'active' || status === 'inactive');
  return {
    valid,
    status,
    // Separate products per plan have a single "Default" variant: show the product name then.
    plan: meta.variant_name && meta.variant_name !== 'Default' ? meta.variant_name : meta.product_name || '',
    email: meta.customer_email || '',
    instanceId: data?.instance?.id || instanceId,
    error: valid ? '' : friendly(data?.error, status),
  };
}

/** The answer our purchase records give for a key, in checkLicense's shape. */
function fromRecord(rec, instanceId) {
  if (isActive(rec)) {
    return { valid: true, status: 'active', plan: rec.plan || '', email: rec.email || '', instanceId: instanceId || `hl-${crypto.randomUUID()}`, error: '', record: true };
  }
  const status = rec?.status === 'active' ? 'expired' : rec?.status || '';
  const error = rec?.status === 'refunded' ? 'This purchase was refunded, so its key no longer unlocks Pro.' : friendly(rec ? '' : 'not found', status);
  return { valid: false, status, plan: '', email: '', instanceId: '', error, record: true };
}

/**
 * checkLicense with our purchase records (functions/api/purchases.js) in front of Lemon Squeezy:
 * a lifetime key with an active record is confirmed from the record alone; other keys are asked about
 * as before, and the record answers when Lemon Squeezy doesn't. Once Lemon Squeezy has closed, only
 * the records answer. Same results as checkLicense (plus `record: true` when the record answered).
 */
export async function checkKey(env, action, key, opts = {}) {
  let rec = null;
  try {
    rec = await recordForKey(env.DB, key);
  } catch {
    rec = null; // no database or no table: Lemon Squeezy alone, as before
  }
  // Once Lemon Squeezy has closed, and for keys sold (or carried on) through Stripe, which Lemon
  // Squeezy doesn't know or has stopped billing: the records alone (functions/api/stripe).
  if (lsClosed(env) || rec?.source === 'stripe') return action === 'deactivate' ? { valid: false, deactivated: true } : fromRecord(rec, opts.instanceId);
  if (action === 'validate' && rec?.kind === 'lifetime' && isActive(rec)) return fromRecord(rec, opts.instanceId);
  try {
    const r = await checkLicense(env, action, key, opts);
    if (rec && !r.valid) await noteStatus(env.DB, rec, r.status).catch(() => {});
    return r;
  } catch (e) {
    if (action !== 'deactivate' && isActive(rec)) return fromRecord(rec, opts.instanceId);
    throw e;
  }
}

export async function onRequestPost({ request, env }) {
  if (!fromOwnSite(request)) return json({ valid: false, error: 'Not allowed.' }, 403);
  let body;
  try {
    body = await request.json();
  } catch {
    return json({ valid: false, error: 'Bad request.' }, 400);
  }
  const action = ACTIONS[body?.action];
  const key = typeof body?.key === 'string' ? body.key.trim() : '';
  const instanceId = typeof body?.instanceId === 'string' ? body.instanceId.slice(0, 80) : '';
  if (!action || !isKey(key)) return json({ valid: false, error: 'That doesn’t look like a license key.' }, 400);

  let r;
  try {
    r = await checkKey(env, action, key, { instanceId, name: body.name || 'Hueloop' });
  } catch (e) {
    return json({ valid: false, error: e.message }, e.status || 502);
  }
  if (action === 'deactivate') return json(r);
  const { record, ...out } = r;
  return json({ ...out, token: r.valid ? await signToken(env, key, r.instanceId, r.plan) : '' });
}

function friendly(error, status) {
  if (status === 'expired') return 'This subscription has ended. Renew it to use Pro again.';
  if (status === 'disabled') return 'This license key has been disabled.';
  if (/activation limit/i.test(error || '')) return 'This key is already active on the maximum number of devices. Remove it from one of them first.';
  if (/not found|invalid/i.test(error || '')) return 'We couldn’t find that license key. Check it against your receipt email.';
  return error || 'This license key isn’t active.';
}
