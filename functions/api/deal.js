// Cloudflare Pages Function at /api/deal: the Pro deal on now, as Lemon Squeezy has it. DEALS below
// lists the codes the site may offer; this asks Lemon Squeezy which of them are
// published, live (between their start and expiry) and a percentage off, and answers with the first
// that is: { deal: { code, name, percent, starts, ends, everyone, duration, months } } or { deal: null }
// (duration: how long a subscription keeps it, 'once', 'repeating' for `months`, or 'forever'). So a deal is
// switched on, changed and ended in Lemon Squeezy alone, and the site never offers a code Lemon
// Squeezy wouldn't take, nor a private one (only listed codes are ever shown).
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

export async function onRequestGet({ env }) {
  const keep = { 'Cache-Control': 'public, max-age=120' };
  if (!env.LS_API_KEY || lsClosed(env)) return json({ ok: true, deal: null }, 200, keep);
  if (!memo || Date.now() - memo.at > TTL) {
    try {
      memo = { at: Date.now(), deals: await liveDeals(env) };
    } catch {
      // Lemon Squeezy didn't answer: what we knew (for a while), else no deal.
      memo = memo && Date.now() - memo.at < 30 * 60e3 ? { ...memo, at: Date.now() - TTL + 30e3 } : { at: Date.now(), deals: [] };
    }
  }
  const now = Date.now();
  const deal = memo.deals.find((d) => (!d.starts || d.starts <= now) && (!d.ends || d.ends > now)) || null;
  return json({ ok: true, deal }, 200, keep);
}
