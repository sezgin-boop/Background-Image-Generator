// Cloudflare Pages Function at /api/license: checks Hueloop Pro license keys with Lemon Squeezy.
//
// Settings (Cloudflare → your Pages project → Settings → Variables):
//   LS_STORE_ID    your Lemon Squeezy store id (a number; Settings → Stores)
//   LS_PRODUCT_ID  the Hueloop Pro product id (a number; several can be comma-separated, e.g. one
//                  product for Monthly and one for Lifetime)
//   LICENSE_SIGNING_KEY  (secret) the private key that signs license tokens, as JSON. The app checks
//                  each token with the matching public key in js/config.js, so a license can't be
//                  faked by editing the browser's storage. Without it, the app asks this server
//                  every time it opens instead (and Pro needs a connection).
//
// Lemon Squeezy's license API needs no secret key; this function makes sure a key belongs to your
// store and product before the app unlocks Pro, and keeps the app on its own origin.

const LS = 'https://api.lemonsqueezy.com/v1/licenses';
const ACTIONS = { activate: 'activate', validate: 'validate', deactivate: 'deactivate' };

const TOKEN_TTL = 10 * 24 * 3600 * 1000; // a signed license works offline this long; the app renews it daily

const json = (data, status = 200) =>
  new Response(JSON.stringify(data), { status, headers: { 'Content-Type': 'application/json', 'Cache-Control': 'no-store' } });

const b64url = (bytes) => btoa(String.fromCharCode(...new Uint8Array(bytes))).replace(/\+/g, '-').replace(/\//g, '_').replace(/=+$/, '');

async function sha256Hex(text) {
  const d = await crypto.subtle.digest('SHA-256', new TextEncoder().encode(text));
  return [...new Uint8Array(d)].map((b) => b.toString(16).padStart(2, '0')).join('');
}

function sameHost(a, b) {
  try {
    return new URL(a).host === new URL(b).host;
  } catch {
    return false; // e.g. "null" from a sandboxed frame
  }
}

/** A token the app can check offline: this key, this browser, until `exp`. Empty without a signing key. */
async function signToken(env, key, instanceId, plan) {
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

export async function onRequestPost({ request, env }) {
  // Only Hueloop itself may use this server (browsers send the page's origin with every request).
  const origin = request.headers.get('Origin');
  if (origin && !sameHost(origin, request.url)) return json({ valid: false, error: 'Not allowed.' }, 403);
  let body;
  try {
    body = await request.json();
  } catch {
    return json({ valid: false, error: 'Bad request.' }, 400);
  }
  const action = ACTIONS[body?.action];
  const key = typeof body?.key === 'string' ? body.key.trim() : '';
  const instanceId = typeof body?.instanceId === 'string' ? body.instanceId.slice(0, 80) : '';
  if (!action || !/^[A-Za-z0-9-]{8,80}$/.test(key)) return json({ valid: false, error: 'That doesn’t look like a license key.' }, 400);
  if (!env.LS_STORE_ID) return json({ valid: false, error: 'The store isn’t set up yet.' }, 503);

  const form = new URLSearchParams({ license_key: key });
  if (action === 'activate') form.set('instance_name', String(body.name || 'Hueloop').slice(0, 60));
  else if (instanceId) form.set('instance_id', instanceId);

  let res;
  let data;
  try {
    res = await fetch(`${LS}/${action}`, {
      method: 'POST',
      headers: { Accept: 'application/json', 'Content-Type': 'application/x-www-form-urlencoded' },
      body: form,
    });
    data = await res.json();
  } catch {
    return json({ valid: false, error: 'The license service didn’t answer. Please try again.' }, 502);
  }

  const meta = data?.meta || {};
  const products = String(env.LS_PRODUCT_ID || '').split(',').map((s) => s.trim()).filter(Boolean);
  const ours = String(meta.store_id) === String(env.LS_STORE_ID) && (!products.length || products.includes(String(meta.product_id)));
  if (data?.license_key && !ours) return json({ valid: false, error: 'This key is for a different product.' });

  const status = data?.license_key?.status || '';
  if (action === 'deactivate') return json({ valid: false, deactivated: !!data?.deactivated });
  const ok = action === 'activate' ? !!data?.activated : !!data?.valid;
  const valid = ok && ours && (status === 'active' || status === 'inactive');
  // Separate products per plan have a single "Default" variant: show the product name then.
  const plan = meta.variant_name && meta.variant_name !== 'Default' ? meta.variant_name : meta.product_name || '';
  const instance = data?.instance?.id || instanceId;
  return json({
    valid,
    status,
    plan,
    email: meta.customer_email || '',
    instanceId: instance,
    token: valid ? await signToken(env, key, instance, plan) : '',
    error: valid ? '' : friendly(data?.error, status),
  });
}

function friendly(error, status) {
  if (status === 'expired') return 'This subscription has ended. Renew it to use Pro again.';
  if (status === 'disabled') return 'This license key has been disabled.';
  if (/activation limit/i.test(error || '')) return 'This key is already active on the maximum number of devices. Remove it from one of them first.';
  if (/not found|invalid/i.test(error || '')) return 'We couldn’t find that license key. Check it against your receipt email.';
  return error || 'This license key isn’t active.';
}
