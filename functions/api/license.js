// Cloudflare Pages Function at /api/license: checks Hueloop Pro license keys with Lemon Squeezy.
//
// Settings (Cloudflare → your Pages project → Settings → Variables):
//   LS_STORE_ID    your Lemon Squeezy store id (a number; Settings → Stores)
//   LS_PRODUCT_ID  the Hueloop Pro product id (a number; several can be comma-separated, e.g. one
//                  product for Monthly and one for Lifetime)
//
// Lemon Squeezy's license API needs no secret key; this function makes sure a key belongs to your
// store and product before the app unlocks Pro, and keeps the app on its own origin.

const LS = 'https://api.lemonsqueezy.com/v1/licenses';
const ACTIONS = { activate: 'activate', validate: 'validate', deactivate: 'deactivate' };

const json = (data, status = 200) =>
  new Response(JSON.stringify(data), { status, headers: { 'Content-Type': 'application/json', 'Cache-Control': 'no-store' } });

export async function onRequestPost({ request, env }) {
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
  return json({
    valid,
    status,
    // Separate products per plan have a single "Default" variant: show the product name then.
    plan: meta.variant_name && meta.variant_name !== 'Default' ? meta.variant_name : meta.product_name || '',
    email: meta.customer_email || '',
    instanceId: data?.instance?.id || instanceId,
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
