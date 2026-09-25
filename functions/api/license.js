// Cloudflare Pages Function at /api/license: checks Hueloop Pro license keys with Lemon Squeezy.
//
// Settings (Cloudflare → your Pages project → Settings → Variables):
//   LS_STORE_ID    optional: another Lemon Squeezy store id to accept besides Hueloop's (below)
//   LS_PRODUCT_ID  optional: more product ids to accept besides Hueloop Pro's (below), separated by
//                  commas or spaces
//   LICENSE_SIGNING_KEY  (secret) the private key that signs license tokens, as JSON. The app checks
//                  each token with the matching public key in js/config.js, so a license can't be
//                  faked by editing the browser's storage. Without it, the app asks this server
//                  every time it opens instead (and Pro needs a connection).
//
// Lemon Squeezy's license API needs no secret key; this function makes sure a key belongs to your
// store and product before the app unlocks Pro, and keeps the app on its own origin. The account
// functions (functions/api/account) use the same checks for keys linked to an account.

// Lemon Squeezy's API. LS_API_URL can point it at a stand-in for local testing (unset in production).
export const lsApi = (env) => env.LS_API_URL || 'https://api.lemonsqueezy.com/v1';

// Hueloop's store and its Pro products in live mode (Monthly, Lifetime). They're built in so that a
// mistyped or outdated setting can't turn real keys away. Test-mode products have their own ids
// and are never accepted, so nobody gets Pro with a test card.
const STORE_ID = '482323';
const PRO_PRODUCTS = ['1385870', '1385787'];
const TEST_PRODUCTS = ['1385590', '1385595'];
const ids = (v) => String(v ?? '').split(/[^0-9]+/).filter(Boolean);

/** Is this Lemon Squeezy store and product (from a key's details) Hueloop Pro? '' if so, or why not. */
export function notOurs(env, { store_id, product_id, product_name, test_mode } = {}) {
  if (![STORE_ID, ...ids(env.LS_STORE_ID)].includes(String(store_id))) return 'This key is from a different store.';
  if (test_mode === true || TEST_PRODUCTS.includes(String(product_id))) return 'This is a test key from Lemon Squeezy’s test mode, so it can’t unlock Pro. Use the key from a real purchase.';
  if (![...PRO_PRODUCTS, ...ids(env.LS_PRODUCT_ID)].includes(String(product_id))) return `This key is for ${product_name ? `“${product_name}”` : 'a different product'}, not Hueloop Pro.`;
  return '';
}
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
    r = await checkLicense(env, action, key, { instanceId, name: body.name || 'Hueloop' });
  } catch (e) {
    return json({ valid: false, error: e.message }, e.status || 502);
  }
  if (action === 'deactivate') return json(r);
  return json({ ...r, token: r.valid ? await signToken(env, key, r.instanceId, r.plan) : '' });
}

function friendly(error, status) {
  if (status === 'expired') return 'This subscription has ended. Renew it to use Pro again.';
  if (status === 'disabled') return 'This license key has been disabled.';
  if (/activation limit/i.test(error || '')) return 'This key is already active on the maximum number of devices. Remove it from one of them first.';
  if (/not found|invalid/i.test(error || '')) return 'We couldn’t find that license key. Check it against your receipt email.';
  return error || 'This license key isn’t active.';
}
