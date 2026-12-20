// "Hueloop Pro" window: a live Hueloop design behind the logo, the two plans, license-key
// activation, and the license on this device. Everything animates in; reduced motion is respected.

import { h, icon, toast, ditherWave } from './dom.js';
import { PRO } from '../config.js';
import { dealOn, onDeal, checkoutUrl, checkoutFor, copyCode } from '../deal.js';
import { SCENE_PRESETS } from '../presets.js';
import { createLiveHero } from './live-hero.js';
import { hydrate, clone } from '../state.js';
import { renderThumbnail } from '../export.js';
import { staticThumb } from '../preset-thumbs.js';
import { FREE_EXPORTS_DAY } from '../pro.js';
import { track } from '../track.js';

// Pro presets shown fanned out on the "Every Pro preset" tile.
const PERK_PRESETS = ['chrome-ribbons', 'deep-spotlight', 'crimson-wave'];
const svgEl = (markup) => {
  const t = document.createElement('template');
  t.innerHTML = markup.trim();
  return t.content.firstChild;
};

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

/**
 * `me`: a function returning the "You" card (account and theme), shown at the top on phones, which
 * have no account button.
 */
export function createProDialog({ pro, me = null }) {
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
  const buyLink = (name, url, best, kind) => {
    const a = h('a', {
      class: `btn wide pro-buy-btn${best ? ' primary' : ''}`, href: url, target: '_blank', rel: 'noopener',
      onclick: () => {
        checkoutAt = Date.now();
        track(`checkout_${best ? 'lifetime' : 'monthly'}`);
      },
    }, h('span', null, `Get ${name}`));
    buyLinks.push({ a, kind });
    return a;
  };
  // Each plan's tag: the deal while one is on (Lemon Squeezy's, js/deal.js), else the monthly launch tag.
  const dealTags = [];
  const tagFor = (kind) => {
    const deal = dealOn();
    return deal ? `${deal.name}: −${deal.percent}% with code ${deal.code}` : kind === 'monthly' ? PRO.priceMonthlyTag || '' : '';
  };
  const plan = (name, price, per, blurb, url, best, was, kind) => anim(h('div', { class: `pro-plan ${best ? 'best' : 'pro-plan-monthly'}` },
    best ? h('span', { class: 'pro-flag' }, 'Best value') : null,
    h('div', { class: 'pro-plan-name' }, name, (() => {
      const t = h('span', { class: 'pro-deal' }, tagFor(kind));
      t.hidden = !t.textContent;
      dealTags.push({ t, kind });
      return t;
    })()),
    h('div', { class: 'pro-price' }, was ? h('s', { class: 'pro-was' }, was) : null, h('b', null, price), h('span', null, per)),
    h('p', { class: 'pro-blurb' }, blurb),
    url
      ? buyLink(name, url, best, kind)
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
          track('pro_on');
          ditherWave();
          toast('Payment confirmed. Welcome to Hueloop Pro: every feature is now unlocked.', { ms: 5000 });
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
  const num = (v) => parseFloat(String(v).replace(/[^0-9.,]/g, '').replace(',', '.'));
  const payback = Math.round(num(PRO.priceLifetime) / num(PRO.priceMonthly));
  // While a deal is on, both plans say so and their checkout links carry its code (see sync).
  const plans = h('div', { class: 'pro-plans' },
    plan('Monthly', PRO.priceMonthly, '/ month', 'Everything in Pro. Cancel any time.', checkoutUrl('monthly'), false, PRO.priceMonthlyWas, 'monthly'),
    plan('Lifetime', PRO.priceLifetime, 'once', `Pay once, keep Pro and every update.${payback > 1 ? ` Pays for itself in about ${payback} months.` : ''}`, checkoutUrl('lifetime'), true, '', 'lifetime'));

  // ---- What Pro adds, as tiles with a small picture each and the free → Pro difference.
  const perk = (cls, visual, title, free, pro_) => anim(h('div', { class: `perk perk-${cls}` },
    h('div', { class: 'perk-visual', 'aria-hidden': 'true' }, visual),
    h('div', { class: 'perk-title' }, title),
    h('div', { class: 'perk-cmp' }, h('span', { class: 'perk-free' }, free), h('span', { class: 'perk-arrow', 'aria-hidden': 'true' }, '→'), h('b', null, pro_))));
  const presetThumbs = PERK_PRESETS.map(() => h('img', { alt: '', width: 96, height: 60 }));
  let thumbsDrawn = false;
  const perks = h('div', { class: 'perks' },
    perk('exports', svgEl(`<svg viewBox="0 0 120 60"><defs><linearGradient id="pk-inf" x1="0" x2="1"><stop offset="0" stop-color="#7c5cff"/><stop offset=".5" stop-color="#c55cf0"/><stop offset="1" stop-color="#ff5e8a"/></linearGradient></defs><path class="pk-inf" d="M60 30c-10-14-22-20-32-20a20 20 0 0 0 0 40c10 0 22-6 32-20s22-20 32-20a20 20 0 0 1 0 40c-10 0-22-6-32-20z"/></svg>`),
      'Unlimited exports', `${FREE_EXPORTS_DAY} a day`, 'Unlimited'),
    perk('video', h('div', { class: 'pk-res' }, h('span', { class: 'pk-4k' }, h('b', null, '4K'), h('i', null, '60 fps')), h('span', { class: 'pk-hd' }, '1080p')),
      'Sharper, smoother video', '1080p · 30 fps', '4K · 60 fps'),
    perk('images', h('div', { class: 'pk-scale' }, ...['1×', '2×', '3×', '4×'].map((t) => h('span', null, t))),
      '8K images, any size', '4K', '8K + custom'),
    perk('code', h('div', { class: 'pk-code' }, h('div', { class: 'pk-tabs' }, h('b', null, 'CSS'), h('span', null, 'React'), h('span', null, 'SwiftUI')), h('i'), h('i'), h('i'), h('i')),
      'Code & AI prompts', 'Preview', 'Copy & download'),
    perk('wall', h('div', { class: 'pk-frame pk-desk' }, h('span', { class: 'pk-bar' }), h('span', { class: 'pk-dock' }, h('i'), h('i'), h('i'), h('i'))),
      'Live wallpapers', 'None', 'Mac, Windows, OBS'),
    perk('presets', h('div', { class: 'pk-fan' }, ...presetThumbs, h('span', { class: 'pro-chip' }, 'PRO')),
      'Every Pro preset', 'Try them', 'Export them'));
  const perksNote = anim(h('p', { class: 'perks-note' }, 'Also in Pro: the wallpaper pack, several loops and Best video quality, animated website backgrounds, and no watermark on Pro presets, pictures or text.'));
  const features = h('div', { class: 'pro-perks' }, anim(h('div', { class: 'perks-head' }, 'What you get with Pro')), perks, perksNote);
  function drawPerkThumbs() {
    if (thumbsDrawn) return;
    thumbsDrawn = true;
    PERK_PRESETS.forEach((id, i) => {
      const p = SCENE_PRESETS.find((x) => x.id === id);
      if (!p) return;
      try {
        presetThumbs[i].src = staticThumb(p) || renderThumbnail(hydrate(clone(p.state)), 192, 120);
      } catch {
        /* no WebGL: the tile keeps its colors */
      }
    });
  }
  const signinRow = h('p', { class: 'pro-signin', hidden: true }, 'Or ',
    h('button', { type: 'button', class: 'link-btn', onclick: () => pro.signInHint?.() }, 'sign in with the email you bought with'),
    ' and Pro turns on by itself on every device.');
  const keyBox = anim(h('div', { class: 'pro-key' },
    h('div', { class: 'field-label' }, 'Already bought Pro?', h('span', { class: 'field-hint' }, 'the key is in your receipt email')),
    h('div', { class: 'pro-key-row' }, keyInput, activateBtn),
    keyError,
    signinRow));
  // During a sale (a deal for everyone): a ribbon over the plans with its name, how much off and its end.
  const saleRibbon = h('div', { class: 'pro-sale', hidden: true });
  const buyView = h('div', { class: 'pro-buy' }, reasonEl, saleRibbon, plans, features, keyBox);

  // ---- Members: the membership card, what's included, billing and this device's activation.
  const planKind = (lic) => {
    const p = String(lic?.plan || '').toLowerCase();
    return /month|subscri/.test(p) ? 'monthly' : /life|once|forever/.test(p) ? 'lifetime' : 'pro';
  };
  const fmtDate = (ms) => {
    try {
      return new Intl.DateTimeFormat(undefined, { day: 'numeric', month: 'long', year: 'numeric' }).format(new Date(ms));
    } catch {
      return new Date(ms).toDateString();
    }
  };
  const cardPlan = h('div', { class: 'pm-plan' });
  const cardDesc = h('p', { class: 'pm-desc' });
  const cardKey = h('code', { class: 'pm-key' });
  const copyKeyBtn = h('button', {
    type: 'button', class: 'pm-copy', title: 'Copy license key', 'aria-label': 'Copy license key',
    onclick: async () => {
      const k = pro.license?.key;
      if (!k) return;
      try {
        await navigator.clipboard.writeText(k);
        toast('License key copied');
      } catch {
        toast('Couldn’t copy the key. It is also in your receipt email.', { error: true });
      }
    },
  }, icon('copy', 14));
  const card = h('div', { class: 'pm-card' },
    h('div', { class: 'pm-card-top' },
      h('span', { class: 'pm-brand' }, h('span', { class: 'pro-own-ring', 'aria-hidden': 'true' }), 'Hueloop Pro'),
      h('span', { class: 'pm-status' }, h('i', { 'aria-hidden': 'true' }), 'Active')),
    cardPlan,
    cardDesc,
    h('div', { class: 'pm-card-key' }, h('span', { class: 'pm-label' }, 'License key'), h('span', { class: 'pm-key-row' }, cardKey, copyKeyBtn)));
  const rowVal = () => h('dd');
  const dPlan = rowVal();
  const dEmail = rowVal();
  const dWhere = rowVal();
  const dChecked = rowVal();
  const details = h('dl', { class: 'pm-details' },
    h('dt', null, 'Plan'), dPlan,
    h('dt', null, 'Registered to'), dEmail,
    h('dt', null, 'Activated on'), dWhere,
    h('dt', null, 'Last verified'), dChecked);
  const included = h('div', { class: 'pm-included' },
    h('div', { class: 'pm-h' }, 'Included in your membership'),
    h('ul', null, ...[
      'Unlimited exports',
      '4K video at up to 60 fps',
      '8K images and custom sizes',
      'Code export and AI prompts',
      'Live wallpapers and the wallpaper pack',
      'Every Pro preset, without a watermark',
    ].map((t) => h('li', null, icon('check', 14), t))));
  const manageBtn = h('a', { class: 'btn pm-manage', href: PRO.manageUrl, target: '_blank', rel: 'noopener' }, h('span', { class: 'pm-manage-label' }), icon('external', 14));
  const deactivateBtn = h('button', { type: 'button', class: 'btn pm-deactivate', onclick: () => setConfirm(true) });
  const confirmTitle = h('b');
  const confirmText = h('p');
  const confirmGo = h('button', {
    type: 'button', class: 'btn pm-danger',
    onclick: async () => {
      const fromAccount = pro.license?.source === 'account';
      confirmGo.disabled = true;
      try {
        await pro.deactivate();
        toast(fromAccount ? 'Your license was unlinked from this account.' : 'Hueloop Pro was deactivated on this device.', { ms: 4000 });
      } catch (e) {
        toast(e.message || 'Couldn’t deactivate the license. Please try again.', { error: true });
      } finally {
        confirmGo.disabled = false;
        setConfirm(false);
      }
    },
  });
  const confirmBox = h('div', { class: 'pm-confirm', hidden: true, role: 'alertdialog', 'aria-live': 'polite' },
    h('span', { class: 'pm-confirm-icon' }, icon('power', 16)),
    h('div', { class: 'pm-confirm-text' }, confirmTitle, confirmText,
      h('div', { class: 'pm-confirm-actions' },
        h('button', { type: 'button', class: 'btn', onclick: () => setConfirm(false) }, 'Keep Pro active'),
        confirmGo)));
  // Signed in with a Stripe purchase: straight to its billing page, without asking for the email again
  // (functions/api/stripe portal). Opened at once (a window opened after waiting would be blocked).
  manageBtn.addEventListener('click', (e) => {
    if (!manageBtn.dataset.stripe || !pro.accountEmail) return;
    e.preventDefault();
    const w = window.open('', '_blank');
    fetch('/api/stripe/portal', { method: 'POST', credentials: 'same-origin' })
      .then((r) => r.json())
      .then((d) => {
        const url = d?.url || manageBtn.href;
        if (w) w.location.href = url;
        else location.href = url;
      })
      .catch(() => {
        if (w) w.location.href = manageBtn.href;
      });
  });
  const actions = h('div', { class: 'pm-actions' }, manageBtn, deactivateBtn);
  function setConfirm(on) {
    confirmBox.hidden = !on;
    actions.hidden = on;
    if (on) confirmGo.focus({ preventScroll: true });
  }
  const supportLink = PRO.supportEmail ? h('a', { href: `mailto:${PRO.supportEmail}?subject=${encodeURIComponent('Hueloop Pro support')}` }, 'Contact support') : null;
  const ownView = h('div', { class: 'pro-own' },
    h('div', { class: 'pm-grid' }, card, included),
    details,
    actions,
    confirmBox,
    h('p', { class: 'pm-note' },
      'Billing, invoices and payment methods are managed securely by Lemon Squeezy, our payment partner. ',
      'Your license can be active in a few browsers at once; deactivate it in one to use it in another.',
      supportLink ? ' Questions about your membership? ' : '', supportLink, supportLink ? '.' : ''));

  // ---- Hero: a live Hueloop design behind the logo.
  const heroCanvas = h('canvas', { class: 'pro-hero-canvas', 'aria-hidden': 'true' });
  const tagline = h('p', { class: 'pro-tagline' }, 'Unlock everything in Hueloop.');
  const closeBtn = h('button', { type: 'button', class: 'icon-btn pro-close', title: 'Close (Esc)', 'aria-label': 'Close', onclick: () => close() }, icon('close', 16));
  const hero = h('header', { class: 'pro-hero' },
    heroCanvas,
    h('div', { class: 'pro-hero-shade' }),
    h('div', { class: 'pro-hero-text' }, h('h2', { id: 'pro-title', class: 'pro-title' }, proWordmark()), tagline));

  const meSlot = h('div', { class: 'pro-me', hidden: true });
  const dialog = h('div', { class: 'modal pro-modal', role: 'dialog', 'aria-modal': 'true', 'aria-labelledby': 'pro-title' },
    // Close stays in reach however far down the window is scrolled (a small window scrolls).
    h('div', { class: 'modal-pin' }, closeBtn),
    hero,
    h('div', { class: 'pro-body' }, meSlot, buyView, ownView),
    h('footer', { class: 'pro-foot' },
      h('a', { href: 'terms.html', target: '_blank' }, 'Terms'),
      h('a', { href: 'privacy.html', target: '_blank' }, 'Privacy'),
      h('span', null, 'Payments are handled by Lemon Squeezy, which also takes care of sales tax.')));
  const backdrop = h('div', { class: 'modal-backdrop pro-backdrop', hidden: true }, dialog);
  backdrop.addEventListener('pointerdown', (e) => e.target === backdrop && close());
  document.body.append(backdrop);

  const liveHero = createLiveHero(hero, heroCanvas, HERO_PRESETS);
  const startHero = () => liveHero.start();
  const stopHero = () => liveHero.stop();

  async function activate() {
    keyError.hidden = true;
    activateBtn.disabled = true;
    activateBtn.textContent = 'Checking…';
    try {
      const planName = await pro.activate(keyInput.value);
      keyInput.value = '';
      ditherWave();
      toast(`License activated${planName ? ` · ${planName}` : ''}. Every Pro feature is now unlocked.`, { ms: 4500 });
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
    tagline.textContent = own ? 'Your membership' : 'Unlock everything in Hueloop.';
    const lic = pro.license;
    signinRow.hidden = own || !pro.signInHint;
    for (const { a, kind } of buyLinks) {
      a.href = checkoutFor(kind, { email: pro.accountEmail || '', code: dealOn()?.code || '' });
    }
    for (const { t, kind } of dealTags) {
      t.textContent = tagFor(kind);
      t.hidden = !t.textContent;
    }
    const deal = dealOn();
    saleRibbon.hidden = !deal?.everyone || own;
    if (!saleRibbon.hidden) {
      const until = deal.ends ? ` · ends ${new Date(deal.ends).toLocaleString('en', { month: 'short', day: 'numeric', hour: 'numeric', minute: '2-digit' })}` : '';
      const copy = h('button', { type: 'button', class: 'pro-sale-copy', title: 'Copy the code, then enter it at checkout', onclick: (e) => { copyCode(deal.code, e.currentTarget); track('deal_copy'); } },
        deal.code, h('span', { 'data-copy-label': '' }, 'Copy'));
      saleRibbon.replaceChildren(h('i', { 'aria-hidden': 'true' }), h('b', null, deal.name), h('span', null, `${deal.percent}% off both plans with the code`), copy, h('span', null, `enter it at checkout${until}`));
    }
    if (own && lic) {
      const kind = planKind(lic);
      const acct = lic.source === 'account';
      cardPlan.textContent = kind === 'monthly' ? 'Monthly membership' : kind === 'lifetime' ? 'Lifetime license' : (lic.plan || 'Pro license');
      cardDesc.textContent = kind === 'monthly'
        ? 'Billed monthly. Every Pro feature and update while your subscription is active.'
        : kind === 'lifetime'
          ? 'One-time purchase. Every Pro feature and every future update, for good.'
          : 'Every Pro feature is unlocked.';
      cardKey.textContent = `${lic.key.slice(0, 4)}••••••••${lic.key.slice(-4)}`.toUpperCase();
      card.dataset.kind = kind;
      dPlan.textContent = kind === 'monthly' ? 'Hueloop Pro · Monthly' : kind === 'lifetime' ? 'Hueloop Pro · Lifetime' : `Hueloop Pro${lic.plan ? ` · ${lic.plan}` : ''}`;
      dEmail.textContent = lic.email || pro.accountEmail || 'Not provided';
      dWhere.textContent = acct ? 'Your Hueloop account (every signed-in device)' : 'This browser';
      dChecked.textContent = lic.checkedAt ? fmtDate(lic.checkedAt) : 'Today';
      // Bought through Stripe (HL-… keys): Stripe's billing page; else Lemon Squeezy's orders.
      const viaStripe = /^HL-/i.test(lic.key || '');
      const where = viaStripe ? 'Stripe' : 'Lemon Squeezy';
      manageBtn.href = viaStripe ? PRO.manageUrlStripe || PRO.manageUrl : PRO.manageUrl;
      manageBtn.dataset.stripe = viaStripe ? '1' : '';
      manageBtn.querySelector('.pm-manage-label').textContent = kind === 'monthly' ? 'Manage subscription' : 'Orders & invoices';
      manageBtn.title = kind === 'monthly' ? `Change or cancel your plan, update your payment method and download invoices (${where})` : `Your receipts, invoices and license key (${where})`;
      deactivateBtn.replaceChildren(icon(acct ? 'unlink' : 'power', 14), acct ? 'Unlink from account' : 'Deactivate on this device');
      deactivateBtn.title = acct ? 'Remove the license from your Hueloop account' : 'Turn Pro off in this browser and free the activation for another device';
      confirmTitle.textContent = acct ? 'Unlink the license from your account?' : 'Deactivate Hueloop Pro on this device?';
      confirmText.textContent = acct
        ? 'Pro turns off wherever you’re signed in with this account. Your license stays valid: link it again at any time with your license key. A license bought with this account’s email is found again automatically.'
        : 'Pro turns off in this browser and the activation is freed for another device. Your license stays valid: reactivate at any time with the same key.';
      confirmGo.textContent = acct ? 'Unlink license' : 'Deactivate';
    }
    if (!own) setConfirm(false);
  }
  pro.onChange(sync);
  onDeal(sync);

  let lastFocus = null;
  let hideTimer = 0;
  function open(reason) {
    clearTimeout(hideTimer);
    sync();
    const card = me?.();
    if (card && card.parentNode !== meSlot) meSlot.replaceChildren(card);
    meSlot.hidden = !card;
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
    if (!pro.isPro()) drawPerkThumbs();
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
