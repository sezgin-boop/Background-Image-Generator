// "Backdrop Pro" dialog: the two plans, license-key activation, and the license on this device.

import { h, icon, toast } from './dom.js';
import { PRO } from '../config.js';

const FEATURES = [
  ['image', 'Full-size images up to 8K, and the wallpaper pack for every screen'],
  ['film', 'Videos up to 4K and GIFs, with no watermark'],
  ['code', 'Live wallpapers for Windows, macOS, OBS and websites'],
  ['sparkles', 'Every preset, including Moodboard, Light & chrome and Type'],
  ['music', 'Music mode: designs that react to your microphone or songs'],
  ['file', 'Image and text layers in your exports without a watermark'],
];

export function createProDialog({ pro }) {
  const reasonEl = h('p', { class: 'pro-reason', hidden: true });

  const plan = (name, price, per, blurb, url, best) => h('div', { class: `pro-plan${best ? ' best' : ''}` },
    best ? h('span', { class: 'pro-flag' }, 'Best value') : null,
    h('div', { class: 'pro-plan-name' }, name),
    h('div', { class: 'pro-price' }, h('b', null, price), h('span', null, per)),
    h('p', { class: 'pro-blurb' }, blurb),
    url
      ? h('a', { class: `btn wide${best ? ' primary' : ''}`, href: url, target: '_blank', rel: 'noopener' }, `Get ${name}`)
      : h('button', { type: 'button', class: 'btn wide', disabled: true, title: 'The store isn’t open yet' }, 'Checkout opens soon'));

  const keyInput = h('input', { type: 'text', class: 'text-input', placeholder: 'Paste your license key', spellcheck: 'false', autocomplete: 'off', 'aria-label': 'License key' });
  const activateBtn = h('button', { type: 'button', class: 'btn primary' }, 'Activate');
  const keyError = h('p', { class: 'pro-error', hidden: true });
  const buyView = h('div', { class: 'pro-buy' },
    reasonEl,
    h('div', { class: 'pro-plans' },
      plan('Monthly', PRO.priceMonthly, '/ month', 'Everything in Pro. Cancel anytime.', PRO.checkoutMonthly, false),
      plan('Lifetime', PRO.priceLifetime, 'once', 'Pay once, keep Pro and every future update.', PRO.checkoutLifetime, true)),
    h('ul', { class: 'pro-features' }, FEATURES.map(([ic, text]) => h('li', null, icon(ic, 15), text))),
    h('div', { class: 'pro-key' },
      h('div', { class: 'field-label' }, 'Already bought Pro?', h('span', { class: 'field-hint' }, 'the key is in your receipt email')),
      h('div', { class: 'pro-key-row' }, keyInput, activateBtn),
      keyError));

  const planEl = h('b');
  const keyEl = h('code');
  const emailEl = h('span');
  const ownView = h('div', { class: 'pro-own' },
    h('div', { class: 'pro-own-head' }, icon('sparkles', 18), h('span', null, 'Backdrop Pro is active'), planEl),
    h('dl', { class: 'pro-own-list' }, h('dt', null, 'License'), h('dd', null, keyEl), h('dt', null, 'Email'), h('dd', null, emailEl)),
    h('div', { class: 'btn-row' },
      h('a', { class: 'btn wide', href: PRO.manageUrl, target: '_blank', rel: 'noopener' }, 'Manage plan'),
      h('button', {
        type: 'button', class: 'btn wide', title: 'Frees this activation so you can use the key on another device',
        onclick: async () => {
          await pro.deactivate();
          toast('Pro removed from this browser');
        },
      }, 'Remove from this device')),
    h('p', { class: 'note' }, 'Monthly plans renew each month and can be cancelled anytime from “Manage plan”. A license key works in a few browsers at once; remove it from one to use it on another.'));

  const closeBtn = h('button', { type: 'button', class: 'icon-btn', title: 'Close (Esc)', 'aria-label': 'Close', onclick: () => close() }, icon('close', 16));
  const dialog = h('div', { class: 'modal pro-modal', role: 'dialog', 'aria-modal': 'true', 'aria-labelledby': 'pro-title' },
    h('header', { class: 'modal-head' }, h('h2', { id: 'pro-title' }, h('span', { class: 'pro-mark' }, 'PRO'), 'Backdrop Pro'), closeBtn),
    h('div', { class: 'pro-body' }, buyView, ownView),
    h('footer', { class: 'pro-foot' },
      h('a', { href: 'terms.html', target: '_blank' }, 'Terms & refunds'),
      h('a', { href: 'privacy.html', target: '_blank' }, 'Privacy'),
      h('span', null, 'Payments are handled by Lemon Squeezy, which also takes care of sales tax.')));
  const backdrop = h('div', { class: 'modal-backdrop', hidden: true }, dialog);
  backdrop.addEventListener('pointerdown', (e) => e.target === backdrop && close());
  document.body.append(backdrop);

  async function activate() {
    keyError.hidden = true;
    activateBtn.disabled = true;
    activateBtn.textContent = 'Checking…';
    try {
      const planName = await pro.activate(keyInput.value);
      keyInput.value = '';
      toast(`Welcome to Backdrop Pro${planName ? ` (${planName})` : ''}!`, { ms: 4000 });
    } catch (e) {
      keyError.textContent = e.message;
      keyError.hidden = false;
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
    const lic = pro.license;
    if (own && lic) {
      planEl.textContent = lic.plan || '';
      keyEl.textContent = `${lic.key.slice(0, 8)}…${lic.key.slice(-4)}`;
      emailEl.textContent = lic.email || '—';
    }
  }
  pro.onChange(sync);

  let lastFocus = null;
  function open(reason) {
    sync();
    reasonEl.textContent = reason || '';
    reasonEl.hidden = !reason || pro.isPro();
    lastFocus = document.activeElement;
    // Move to the end of the page so it sits above any other open dialog.
    document.body.append(backdrop);
    backdrop.hidden = false;
    requestAnimationFrame(() => backdrop.classList.add('show'));
    if (pro.isPro()) closeBtn.focus();
    else keyInput.focus({ preventScroll: true });
  }
  function close() {
    backdrop.classList.remove('show');
    backdrop.hidden = true;
    lastFocus?.focus?.();
  }
  // Escape closes only this dialog, not the export dialog that may be open underneath.
  document.addEventListener('keydown', (e) => {
    if (e.key === 'Escape' && !backdrop.hidden) {
      e.stopPropagation();
      close();
    }
  }, true);
  pro.upgrade = open;
  return { open, close, get isOpen() { return !backdrop.hidden; } };
}
