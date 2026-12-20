// Pro deals: the one on now, as Lemon Squeezy has it (asked through /api/deal, functions/api/deal.js,
// which lists the codes the site may offer), checkout links with its code, and the countdown words.
// Nothing is offered until the server says a listed code is published in Lemon Squeezy.

import { PRO } from './config.js';

const KEY = 'hueloop:deal';
const FRESH = 5 * 60e3;
// The last answer, kept between visits: what a page starts with (lastDeal) while it asks again.
const LAST = 'hueloop:deal-last';
const LAST_FOR = 3 * 24 * 3600e3;
let current = null;
let loading = null;
let settled = false;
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
        // The home page asks with the page itself (index.html), before this code has arrived.
        const early = typeof window !== 'undefined' ? window.__hlDeal : null;
        let data = early ? await early : null;
        if (!data) {
          const res = await fetch('/api/deal', { headers: { Accept: 'application/json' } });
          data = res.ok ? await res.json() : null;
        }
        deal = data?.deal || null;
        try {
          const keep = JSON.stringify({ at: Date.now(), deal });
          sessionStorage.setItem(KEY, keep);
          if (data) localStorage.setItem(LAST, keep);
        } catch {
          /* kept for this page only */
        }
      } catch {
        deal = null; // no server (a local copy) or no connection: no deal
      }
    }
    current = valid(deal) ? deal : null;
    settled = true;
    subs.forEach((fn) => fn(dealOn()));
    return dealOn();
  })();
  return loading;
}

/** The deal this visit already knows (kept from an earlier page), at once and without asking: so a page
 * can start in a sale's look before /api/deal answers. Null if none is kept. */
export function peekDeal() {
  try {
    const kept = JSON.parse(sessionStorage.getItem(KEY) || 'null');
    const d = kept && Date.now() - kept.at < FRESH && valid(kept.deal) ? kept.deal : null;
    return d && (!d.ends || Date.now() < d.ends) ? d : null;
  } catch {
    return null;
  }
}

/** What the last answer said, this visit or an earlier one in the last few days: the deal (if it
 * hasn't ended), null for "none was on", or undefined when nothing is known (a first visit). A page
 * starts with it, so it opens in the right look at once; loadDeal's answer then corrects it. */
export function lastDeal() {
  const now = peekDeal();
  if (now) return now;
  try {
    const kept = JSON.parse(sessionStorage.getItem(KEY) || 'null') || JSON.parse(localStorage.getItem(LAST) || 'null');
    if (!kept || !(Date.now() - kept.at < LAST_FOR)) return undefined;
    const d = valid(kept.deal) ? kept.deal : null;
    return d && (!d.starts || Date.now() >= d.starts) && (!d.ends || Date.now() < d.ends) ? d : null;
  } catch {
    return undefined;
  }
}

/** The deal on now ({ code, name, percent, ends, everyone }), or null (also before it's loaded). */
export function dealOn(now = Date.now()) {
  return current && (!current.starts || now >= current.starts) && (!current.ends || now < current.ends) ? current : null;
}

/** Run fn with the deal (or null) once it's known, and again if it changes. */
export function onDeal(fn) {
  subs.add(fn);
  // A deal kept from earlier in the visit is known at once, before later callers subscribe: they get
  // it straight away (else the sale never showed on a page opened again within a few minutes).
  if (settled) fn(dealOn());
  else loadDeal();
  return () => subs.delete(fn);
}

/** The checkout link for a plan ('monthly' or 'lifetime'). The deal's code isn't filled in: people
 * copy it (copyCode) and enter it at checkout themselves. */
export function checkoutUrl(plan) {
  if (PRO.sales === 'stripe') return plan === 'monthly' ? PRO.stripeMonthly : PRO.stripeLifetime;
  return plan === 'monthly' ? PRO.checkoutMonthly : PRO.checkoutLifetime;
}

/**
 * The checkout link with the buyer filled in: their account's email (so Pro goes on that account),
 * and the deal's code when one is on. Stripe payment links (buy.stripe.com) take prefilled_email,
 * client_reference_id ("e" + the account's email in hex, read back by functions/api/stripe) and
 * prefilled_promo_code; Lemon Squeezy's take checkout[email].
 */
export function checkoutFor(plan, { email = '', code = '' } = {}) {
  const url = checkoutUrl(plan);
  if (!url) return url;
  let u;
  try {
    u = new URL(url);
  } catch {
    return url;
  }
  if (/(^|\.)stripe\.com$/.test(u.hostname)) {
    if (email) {
      u.searchParams.set('prefilled_email', email);
      u.searchParams.set('client_reference_id', `e${[...new TextEncoder().encode(email.toLowerCase())].map((b) => b.toString(16).padStart(2, '0')).join('')}`);
    }
    if (code) u.searchParams.set('prefilled_promo_code', code);
  } else if (email) u.searchParams.set('checkout[email]', email);
  return u.toString();
}

/** Copy a deal's code to the clipboard; the button says so for a moment. Resolves true when copied. */
export async function copyCode(code, button) {
  let ok = false;
  try {
    await navigator.clipboard.writeText(code);
    ok = true;
  } catch {
    // An older browser, or no permission: copy through a selected text field instead.
    const t = Object.assign(document.createElement('textarea'), { value: code });
    t.setAttribute('readonly', '');
    Object.assign(t.style, { position: 'fixed', opacity: '0' });
    document.body.append(t);
    t.select();
    try {
      ok = document.execCommand('copy');
    } catch {
      ok = false;
    }
    t.remove();
  }
  if (button) {
    const label = button.querySelector('[data-copy-label]') || button;
    const was = label.dataset.was || label.textContent;
    label.dataset.was = was;
    label.textContent = ok ? 'Copied ✓' : 'Select it and copy';
    button.classList.toggle('copied', ok);
    clearTimeout(button._copyT);
    button._copyT = setTimeout(() => {
      label.textContent = was;
      button.classList.remove('copied');
    }, 1800);
  }
  return ok;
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
