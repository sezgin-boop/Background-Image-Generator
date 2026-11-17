// The time-limited Pro deal (PRO.deal in js/config.js): whether it's on, and the checkout links
// with its discount code, which Lemon Squeezy fills in on its checkout page.

import { PRO } from './config.js';

/** The deal while it's on (a code is set and its end hasn't passed), else null. */
export function dealOn(now = Date.now()) {
  const d = PRO.deal;
  return d && d.code && now < Date.parse(d.ends) ? d : null;
}

/** The checkout link for a plan ('monthly' or 'lifetime'), with the deal's code while it's on. */
export function checkoutUrl(plan) {
  const url = plan === 'monthly' ? PRO.checkoutMonthly : PRO.checkoutLifetime;
  const d = dealOn();
  if (!url || !d) return url;
  return `${url}${url.includes('?') ? '&' : '?'}checkout%5Bdiscount_code%5D=${encodeURIComponent(d.code)}`;
}

/** How long until a time, in words: "49 days", "2 days 7 h", or "07:12:33" in the last two days. */
export function timeLeft(ends, now = Date.now()) {
  const ms = Math.max(0, Date.parse(ends) - now);
  const s = Math.floor(ms / 1000);
  const d = Math.floor(s / 86400);
  if (d >= 7) return `${d} days`;
  if (d >= 2) return `${d} days ${Math.floor((s % 86400) / 3600)} h`;
  const two = (n) => String(n).padStart(2, '0');
  return `${two(Math.floor(s / 3600))}:${two(Math.floor((s % 3600) / 60))}:${two(s % 60)}`;
}
