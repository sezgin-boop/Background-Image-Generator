// Cloudflare Pages Function at /api/deal: the Pro deal on now, as Lemon Squeezy has it. DEALS below
// lists the codes the site may offer; this asks Lemon Squeezy which of them are
// published, live (between their start and expiry) and a percentage off, and answers with the first
// that is: { deal: { code, name, percent, starts, ends, everyone, duration, months } } or { deal: null }
// (duration: how long a subscription keeps it, 'once', 'repeating' for `months`, or 'forever'). So a deal is
// switched on, changed and ended in Lemon Squeezy alone, and the site never offers a code Lemon
// Squeezy wouldn't take, nor a private one (only listed codes are ever shown).
//
// Once sales are through Stripe (STRIPE_SECRET_KEY set, unless SALES=lemonsqueezy), Stripe's promotion codes are
// asked instead (the same codes: the migration copies Lemon Squeezy's discounts to Stripe).
//
// Needs LS_API_KEY (the purchases copy uses it too). Lemon Squeezy is asked at most every few minutes
// per server, and the answer is kept by the CDN for two minutes.

import { json } from './license.js';
import { lsApi, lsClosed, stores } from './purchases.js';

// The discount codes the site may offer, in order (the first live one wins). Make each in Lemon
// Squeezy (Store → Discounts: the code, a percentage, both products, a start and an expiry); the
// site offers it only while Lemon Squeezy has it published, with the percent and dates set there.
// Codes not listed here (a private 100%-off one, say) are never shown.
// everyone: shown to every visitor who isn't Pro (a sale), not only to those who showed interest.
export const DEALS = [
  { code: 'BLACKFRIDAY', name: 'Black Friday', everyone: true },
  { code: 'HOLIDAY', name: 'Holiday deal' },
];

const TTL = 3 * 60e3;
let memo = null;

const time = (s) => {
  const t = Date.parse(s || '');
  return Number.isFinite(t) ? t : 0;
};

/** The listed deals Lemon Squeezy has published, in the order they're listed. */
export async function liveDeals(env, list = DEALS) {
  const found = [];
  for (const store of stores(env)) {
    const res = await fetch(`${lsApi(env)}/discounts?filter[store_id]=${encodeURIComponent(store)}&page[size]=100`, {
      headers: { Accept: 'application/vnd.api+json', Authorization: `Bearer ${env.LS_API_KEY}` },
    });
    if (!res.ok) throw new Error(`Lemon Squeezy answered ${res.status}`);
    const data = await res.json();
    for (const d of data?.data || []) found.push(d.attributes || {});
  }
  const out = [];
  for (const want of list) {
    const a = found.find((x) => String(x.code || '').toUpperCase() === want.code.toUpperCase());
    if (!a || a.status !== 'published' || a.test_mode || a.amount_type !== 'percent') continue;
    const percent = Number(a.amount);
    if (!(percent > 0 && percent <= 90)) continue;
    // How long a subscription keeps the discount: 'once' (the first payment), 'repeating' (months) or 'forever'.
    const duration = ['once', 'repeating', 'forever'].includes(a.duration) ? a.duration : 'once';
    const months = duration === 'repeating' ? Math.max(1, Number(a.duration_in_months) || 1) : 0;
    out.push({ code: a.code, name: want.name, percent, starts: time(a.starts_at), ends: time(a.expires_at), everyone: !!want.everyone, duration, months });
  }
  return out;
}

/**
 * The listed deals Stripe has as active promotion codes (once sales are through Stripe: STRIPE_SECRET_KEY).
 * A code's percent and how long a subscription keeps it come from its coupon; its end is the
 * promotion code's expiry or the coupon's last redemption date (Stripe has no start date).
 */
export async function liveDealsStripe(env, list = DEALS) {
  const api = env.STRIPE_API_URL || 'https://api.stripe.com/v1';
  const res = await fetch(`${api}/promotion_codes?active=true&limit=100&expand[]=data.coupon`, { headers: { Authorization: `Bearer ${env.STRIPE_SECRET_KEY}` } });
  if (!res.ok) throw new Error(`Stripe answered ${res.status}`);
  const found = (await res.json())?.data || [];
  const out = [];
  for (const want of list) {
    const p = found.find((x) => String(x.code || '').toUpperCase() === want.code.toUpperCase() && x.active !== false);
    const c = p?.coupon || p?.promotion?.coupon;
    if (!p || !c || typeof c !== 'object' || c.valid === false) continue;
    const percent = Number(c.percent_off);
    if (!(percent > 0 && percent <= 90)) continue;
    const duration = ['once', 'repeating', 'forever'].includes(c.duration) ? c.duration : 'once';
    const months = duration === 'repeating' ? Math.max(1, Number(c.duration_in_months) || 1) : 0;
    const ends = Math.min(...[p.expires_at, c.redeem_by].filter((x) => Number(x) > 0).map((x) => x * 1000), Infinity);
    out.push({ code: p.code, name: want.name, percent, starts: 0, ends: Number.isFinite(ends) ? ends : 0, everyone: !!want.everyone, duration, months });
  }
  return out;
}

export async function onRequestGet({ env }) {
  const keep = { 'Cache-Control': 'public, max-age=120' };
  const stripe = env.SALES !== 'lemonsqueezy' && !!env.STRIPE_SECRET_KEY;
  if (!stripe && (!env.LS_API_KEY || lsClosed(env))) return json({ ok: true, deal: null }, 200, keep);
  if (!memo || Date.now() - memo.at > TTL) {
    try {
      memo = { at: Date.now(), deals: stripe ? await liveDealsStripe(env) : await liveDeals(env) };
    } catch {
      // Lemon Squeezy didn't answer: what we knew (for a while), else no deal.
      memo = memo && Date.now() - memo.at < 30 * 60e3 ? { ...memo, at: Date.now() - TTL + 30e3 } : { at: Date.now(), deals: [] };
    }
  }
  const now = Date.now();
  const deal = memo.deals.find((d) => (!d.starts || d.starts <= now) && (!d.ends || d.ends > now)) || null;
  return json({ ok: true, deal }, 200, keep);
}
