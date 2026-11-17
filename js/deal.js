// Pro deals: the one on now, as Lemon Squeezy has it (asked through /api/deal, functions/api/deal.js,
// which lists the codes the site may offer), checkout links with its code, and the countdown words.
// Nothing is offered until the server says a listed code is published in Lemon Squeezy.

import { PRO } from './config.js';

const KEY = 'hueloop:deal';
const FRESH = 5 * 60e3;
let current = null;
let loading = null;
const subs = new Set();

const valid = (d) => !!d && typeof d.code === 'string' && /^[A-Za-z0-9_-]{2,40}$/.test(d.code) && d.percent > 0 && d.percent <= 90 && typeof d.name === 'string';

/** Ask (at most every few minutes, kept for the visit) which deal is on. Resolves with it or null. */
export function loadDeal() {
  loading ||= (async () => {
    let deal = null;
    try {
      const kept = JSON.parse(sessionStorage.getItem(KEY) || 'null');
      if (kept && Date.now() - kept.at < FRESH) deal = kept.deal;
      else throw new Error('stale');
    } catch {
      try {
        const res = await fetch('/api/deal', { headers: { Accept: 'application/json' } });
        deal = res.ok ? (await res.json()).deal || null : null;
        try {
          sessionStorage.setItem(KEY, JSON.stringify({ at: Date.now(), deal }));
        } catch {
          /* kept for this page only */
        }
      } catch {
        deal = null; // no server (a local copy) or no connection: no deal
      }
    }
    current = valid(deal) ? deal : null;
    subs.forEach((fn) => fn(dealOn()));
    return dealOn();
  })();
  return loading;
}

/** The deal on now ({ code, name, percent, ends, everyone }), or null (also before it's loaded). */
export function dealOn(now = Date.now()) {
  return current && (!current.starts || now >= current.starts) && (!current.ends || now < current.ends) ? current : null;
}

/** Run fn with the deal (or null) once it's known, and again if it changes. */
export function onDeal(fn) {
  subs.add(fn);
  loadDeal();
  return () => subs.delete(fn);
}

/** The checkout link for a plan ('monthly' or 'lifetime'), with the deal's code while one is on. */
export function checkoutUrl(plan) {
  const url = plan === 'monthly' ? PRO.checkoutMonthly : PRO.checkoutLifetime;
  const d = dealOn();
  if (!url || !d) return url;
  return `${url}${url.includes('?') ? '&' : '?'}checkout%5Bdiscount_code%5D=${encodeURIComponent(d.code)}`;
}

/** How long until a time (ms or a date), in words: "49 days", "2 days 7 h", or "07:12:33" in the last two days. */
export function timeLeft(ends, now = Date.now()) {
  const ms = Math.max(0, (typeof ends === 'number' ? ends : Date.parse(ends)) - now);
  const s = Math.floor(ms / 1000);
  const d = Math.floor(s / 86400);
  if (d >= 7) return `${d} days`;
  if (d >= 2) return `${d} days ${Math.floor((s % 86400) / 3600)} h`;
  const two = (n) => String(n).padStart(2, '0');
  return `${two(Math.floor(s / 3600))}:${two(Math.floor((s % 3600) / 60))}:${two(s % 60)}`;
}
