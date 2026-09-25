// "Hueloop Pro" window: a live Hueloop design behind the logo, the two plans, license-key
// activation, and the license on this device. Everything animates in; reduced motion is respected.

import { h, icon, toast } from './dom.js';
import { PRO } from '../config.js';
import { Renderer } from '../renderer.js';
import { renderFrame } from '../frame.js';
import { SCENE_PRESETS } from '../presets.js';
import { hydrate, clone } from '../state.js';

const FEATURES = [
  ['download', 'Unlimited exports (free accounts get 5 a day and 20 a month)'],
  ['film', 'Videos in 4K, at 60 fps, in Best quality and with several loops, with no watermark'],
  ['image', 'Images at 3× and 4× (up to 8K), custom sizes and the wallpaper pack'],
  ['code', 'Code and AI prompts: CSS, Tailwind, SVG, React, SwiftUI, Flutter, Midjourney and more'],
  ['monitor', 'Live wallpapers for Windows, macOS, OBS and websites'],
  ['sparkles', 'Every preset, including Moodboard, Chromatic, Light & chrome and Type'],
  ['file', 'Image and text layers in your exports without a watermark'],
];

// Designs that play behind the logo, one per opening.
const HERO_PRESETS = ['aura-nova', 'stardust-ring', 'chrome-drop', 'teal-eclipse', 'aura-phantom-arc', 'galaxy'];
const SPARK = 'M0-10C1-2 2-1 10 0 2 1 1 2 0 10-1 2-2 1-10 0-2-1-1-2 0-10Z';

const reducedMotion = () => window.matchMedia?.('(prefers-reduced-motion: reduce)').matches;

/** The "hueloopro" wordmark: the hueloop logo with "ro" after the p. */
function proWordmark() {
  const svg = document.createElementNS('http://www.w3.org/2000/svg', 'svg');
  svg.setAttribute('viewBox', '-10 -10 20 20');
  svg.setAttribute('aria-hidden', 'true');
  const path = document.createElementNS('http://www.w3.org/2000/svg', 'path');
  path.setAttribute('d', SPARK);
  svg.append(path);
  return h('span', { class: 'wordmark pro-wm', role: 'img', 'aria-label': 'Hueloop Pro' },
    'huelo', h('span', { class: 'wm-o' }, 'o', svg), 'p', h('span', { class: 'pro-wm-ro' }, 'ro'));
}

export function createProDialog({ pro }) {
  const reasonEl = h('p', { class: 'pro-reason pro-anim', hidden: true });

  let step = 0;
  const anim = (el) => {
    el.classList.add('pro-anim');
    el.style.setProperty('--i', step++);
    return el;
  };

  // Checkout links: filled in with the signed-in account's email, so the purchase lands on it.
  const buyLinks = [];
  let checkoutAt = 0;
  const buyLink = (name, url, best) => {
    const a = h('a', {
      class: `btn wide pro-buy-btn${best ? ' primary' : ''}`, href: url, target: '_blank', rel: 'noopener',
      onclick: () => {
        checkoutAt = Date.now();
      },
    }, h('span', null, `Get ${name}`));
    buyLinks.push({ a, url });
    return a;
  };
  const plan = (name, price, per, blurb, url, best) => anim(h('div', { class: `pro-plan${best ? ' best' : ''}` },
    best ? h('span', { class: 'pro-flag' }, 'Best value') : null,
    h('div', { class: 'pro-plan-name' }, name),
    h('div', { class: 'pro-price' }, h('b', null, price), h('span', null, per)),
    h('p', { class: 'pro-blurb' }, blurb),
    url
      ? buyLink(name, url, best)
      : h('button', { type: 'button', class: 'btn wide', disabled: true, title: 'The store isn’t open yet' }, 'Checkout opens soon')));

  // Back from the checkout tab: look for the purchase now, and again shortly (the key can take a moment).
  let checking = false;
  async function lookForPurchase() {
    if (checking || !checkoutAt || Date.now() - checkoutAt > 30 * 60e3 || pro.isPro() || !pro.checkPurchase) return;
    checking = true;
    try {
      for (const wait of [0, 6000, 15000]) {
        if (wait) await new Promise((r) => setTimeout(r, wait));
        if (await pro.checkPurchase()) {
          checkoutAt = 0;
          toast('Hueloop Pro is active. Thank you!', { ms: 4500 });
          break;
        }
      }
    } finally {
      checking = false;
    }
  }
  document.addEventListener('visibilitychange', () => document.visibilityState === 'visible' && lookForPurchase());
  window.addEventListener('focus', lookForPurchase);

  const keyInput = h('input', { type: 'text', class: 'text-input', placeholder: 'Paste your license key', spellcheck: 'false', autocomplete: 'off', 'aria-label': 'License key' });
  const activateBtn = h('button', { type: 'button', class: 'btn primary' }, 'Activate');
  const keyError = h('p', { class: 'pro-error', hidden: true });
  const plans = h('div', { class: 'pro-plans' },
    plan('Monthly', PRO.priceMonthly, '/ month', 'Everything in Pro, billed monthly.', PRO.checkoutMonthly, false),
    plan('Lifetime', PRO.priceLifetime, 'once', 'Pay once, keep Pro and every future update.', PRO.checkoutLifetime, true));
  const features = h('ul', { class: 'pro-features' },
    FEATURES.map(([ic, text]) => anim(h('li', null, h('span', { class: 'pro-feat-icon' }, icon(ic, 15)), h('span', null, text)))));
  const signinRow = h('p', { class: 'pro-signin', hidden: true }, 'Or ',
    h('button', { type: 'button', class: 'link-btn', onclick: () => pro.signInHint?.() }, 'sign in with the email you bought with'),
    ' and Pro turns on by itself on every device.');
  const keyBox = anim(h('div', { class: 'pro-key' },
    h('div', { class: 'field-label' }, 'Already bought Pro?', h('span', { class: 'field-hint' }, 'the key is in your receipt email')),
    h('div', { class: 'pro-key-row' }, keyInput, activateBtn),
    keyError,
    signinRow));
  const buyView = h('div', { class: 'pro-buy' }, reasonEl, plans, features, keyBox);

  let removeBtn = null;
  const planEl = h('b');
  const keyEl = h('code');
  const emailEl = h('span');
  const ownView = h('div', { class: 'pro-own' },
    h('div', { class: 'pro-own-head' }, h('span', { class: 'pro-own-ring', 'aria-hidden': 'true' }), h('span', null, 'Hueloop Pro is active'), planEl),
    h('dl', { class: 'pro-own-list' }, h('dt', null, 'License'), h('dd', null, keyEl), h('dt', null, 'Email'), h('dd', null, emailEl)),
    h('div', { class: 'btn-row' },
      h('a', { class: 'btn wide', href: PRO.manageUrl, target: '_blank', rel: 'noopener' }, 'Manage plan'),
      removeBtn = h('button', {
        type: 'button', class: 'btn wide', title: 'Frees this activation so you can use the key on another device',
        onclick: async () => {
          const fromAccount = pro.license?.source === 'account';
          await pro.deactivate();
          toast(fromAccount ? 'Pro removed from your account' : 'Pro removed from this browser');
        },
      }, 'Remove from this device')),
    h('p', { class: 'note' }, 'Your plan, invoices and payment details are under “Manage plan”. A license key works in a few browsers at once; remove it from one to use it on another.'));

  // ---- Hero: a live Hueloop design behind the logo.
  const heroCanvas = h('canvas', { class: 'pro-hero-canvas', 'aria-hidden': 'true' });
  const tagline = h('p', { class: 'pro-tagline' }, 'Unlock everything in Hueloop.');
  const closeBtn = h('button', { type: 'button', class: 'icon-btn pro-close', title: 'Close (Esc)', 'aria-label': 'Close', onclick: () => close() }, icon('close', 16));
  const hero = h('header', { class: 'pro-hero' },
    heroCanvas,
    h('div', { class: 'pro-hero-shade' }),
    h('div', { class: 'pro-hero-text' }, h('h2', { id: 'pro-title', class: 'pro-title' }, proWordmark()), tagline),
    closeBtn);

  const dialog = h('div', { class: 'modal pro-modal', role: 'dialog', 'aria-modal': 'true', 'aria-labelledby': 'pro-title' },
    hero,
    h('div', { class: 'pro-body' }, buyView, ownView),
    h('footer', { class: 'pro-foot' },
      h('a', { href: 'terms.html', target: '_blank' }, 'Terms'),
      h('a', { href: 'privacy.html', target: '_blank' }, 'Privacy'),
      h('span', null, 'Payments are handled by Lemon Squeezy, which also takes care of sales tax.')));
  const backdrop = h('div', { class: 'modal-backdrop pro-backdrop', hidden: true }, dialog);
  backdrop.addEventListener('pointerdown', (e) => e.target === backdrop && close());
  document.body.append(backdrop);

  let heroRenderer = null;
  let heroState = null;
  let raf = 0;
  let heroIndex = Math.floor(Math.random() * HERO_PRESETS.length);
  function startHero() {
    stopHero();
    const p = SCENE_PRESETS.find((x) => x.id === HERO_PRESETS[heroIndex++ % HERO_PRESETS.length]);
    if (!p) return;
    try {
      heroRenderer = heroRenderer || new Renderer(heroCanvas);
    } catch {
      hero.classList.add('no-gl');
      return;
    }
    heroState = hydrate(clone(p.state));
    const t0 = performance.now();
    const draw = (now) => {
      const r = heroCanvas.getBoundingClientRect();
      if (r.width < 2) {
        raf = requestAnimationFrame(draw);
        return;
      }
      const dpr = Math.min(1.5, window.devicePixelRatio || 1);
      const size = { width: Math.round(r.width * dpr), height: Math.round(r.height * dpr) };
      heroState.canvas.width = size.width;
      heroState.canvas.height = size.height;
      const loopT = (((now - t0) / 1000) / heroState.anim.duration + 0.15) % 1;
      try {
        renderFrame(heroRenderer, heroState, loopT, size);
      } catch {
        hero.classList.add('no-gl');
        return;
      }
      if (!reducedMotion()) raf = requestAnimationFrame(draw);
    };
    raf = requestAnimationFrame(draw);
  }
  function stopHero() {
    cancelAnimationFrame(raf);
    raf = 0;
  }

  async function activate() {
    keyError.hidden = true;
    activateBtn.disabled = true;
    activateBtn.textContent = 'Checking…';
    try {
      const planName = await pro.activate(keyInput.value);
      keyInput.value = '';
      toast(`Welcome to Hueloop Pro${planName ? ` (${planName})` : ''}!`, { ms: 4000 });
    } catch (e) {
      keyError.textContent = e.message;
      keyError.hidden = false;
      keyError.classList.remove('shake');
      void keyError.offsetWidth;
      keyError.classList.add('shake');
    } finally {
      activateBtn.disabled = false;
      activateBtn.textContent = 'Activate';
    }
  }
  activateBtn.addEventListener('click', activate);
  keyInput.addEventListener('keydown', (e) => e.key === 'Enter' && activate());

  function sync() {
    const own = pro.isPro();
    buyView.hidden = own;
    ownView.hidden = !own;
    tagline.textContent = own ? 'Thanks for supporting Hueloop.' : 'Unlock everything in Hueloop.';
    const lic = pro.license;
    signinRow.hidden = own || !pro.signInHint;
    for (const { a, url } of buyLinks) {
      a.href = pro.accountEmail ? `${url}${url.includes('?') ? '&' : '?'}checkout[email]=${encodeURIComponent(pro.accountEmail)}` : url;
    }
    if (removeBtn) {
      const acct = lic?.source === 'account';
      removeBtn.textContent = acct ? 'Remove from your account' : 'Remove from this device';
      removeBtn.title = acct ? 'Unlinks the key from your account (it stays linked if it was found by your purchase email)' : 'Frees this activation so you can use the key on another device';
    }
    if (own && lic) {
      planEl.textContent = lic.plan || '';
      keyEl.textContent = `${lic.key.slice(0, 8)}…${lic.key.slice(-4)}`;
      emailEl.textContent = lic.email || '—';
    }
  }
  pro.onChange(sync);

  let lastFocus = null;
  let hideTimer = 0;
  function open(reason) {
    clearTimeout(hideTimer);
    sync();
    reasonEl.textContent = reason || '';
    reasonEl.hidden = !reason || pro.isPro();
    lastFocus = document.activeElement;
    // Move to the end of the page so it sits above any other open dialog.
    document.body.append(backdrop);
    backdrop.hidden = false;
    // Restart the entrance animations on every opening.
    dialog.classList.remove('playing', 'leaving');
    void dialog.offsetWidth;
    dialog.classList.add('playing');
    requestAnimationFrame(() => backdrop.classList.add('show'));
    startHero();
    if (pro.isPro()) closeBtn.focus({ preventScroll: true });
    else if (window.matchMedia?.('(pointer: fine)').matches) keyInput.focus({ preventScroll: true });
  }
  function close() {
    if (backdrop.hidden) return;
    backdrop.classList.remove('show');
    dialog.classList.add('leaving');
    stopHero();
    hideTimer = setTimeout(() => {
      backdrop.hidden = true;
      dialog.classList.remove('leaving');
    }, reducedMotion() ? 0 : 200);
    lastFocus?.focus?.();
  }
  // Escape closes only this dialog, not the export dialog that may be open underneath.
  document.addEventListener('keydown', (e) => {
    if (e.key === 'Escape' && !backdrop.hidden && !dialog.classList.contains('leaving')) {
      e.stopPropagation();
      close();
    }
  }, true);
  pro.upgrade = open;
  return { open, close, get isOpen() { return !backdrop.hidden; } };
}
