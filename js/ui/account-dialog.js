// Sign in with your email: a 6-digit code (or the link in the same email), no password, or with an
// access link the account's owner shared. Also the account button in the top bar and its menu (plan,
// free exports left, Share access, sign out).

import { h, icon, toast, ditherWave } from './dom.js';
import { FREE_EXPORTS_DAY, FREE_EXPORTS_MONTH, LAYOUT_EXPORTS_DAY } from '../pro.js';
import { createLiveHero } from './live-hero.js';
import { themePicker } from './theme-picker.js';
import { standalone } from '../app-install.js';
import { padlock } from './padlock.js';

const HERO_PRESETS = ['aurora-night', 'aura-galactic-bloom', 'aura-aurora-mesh', 'sparko', 'aura-phantom-arc'];
const SPARK = 'M0-10C1-2 2-1 10 0 2 1 1 2 0 10-1 2-2 1-10 0-2-1-1-2 0-10Z';
const RESEND_S = 30;
// The Terms box stays ticked on this device once ticked (it is agreeing to the Terms, not to email).
const TERMS_OK = 'hueloop:terms-ok';
// "Not now" on the card asking about news: it asks again after a while.
const NEWS_LATER = 'hueloop:news-later';
const NEWS_LATER_MS = 21 * 24 * 3600e3;
const readLocal = (k) => {
  try {
    return localStorage.getItem(k);
  } catch {
    return null;
  }
};
const writeLocal = (k, v) => {
  try {
    localStorage.setItem(k, v);
  } catch {
    /* private mode */
  }
};

/** A checkbox with its words: { el, input }. */
function checkRow(cls, ...words) {
  const input = h('input', { type: 'checkbox', class: 'acct-check-input' });
  const el = h('label', { class: `acct-check ${cls}` }, input, h('span', { class: 'acct-check-box', 'aria-hidden': 'true' }, icon('check', 13)), h('span', { class: 'acct-check-text' }, ...words));
  return { el, input };
}

function wordmark() {
  const svg = document.createElementNS('http://www.w3.org/2000/svg', 'svg');
  svg.setAttribute('viewBox', '-10 -10 20 20');
  svg.setAttribute('aria-hidden', 'true');
  const path = document.createElementNS('http://www.w3.org/2000/svg', 'path');
  path.setAttribute('d', SPARK);
  svg.append(path);
  return h('span', { class: 'wordmark acct-wm', 'aria-hidden': 'true' }, 'huelo', h('span', { class: 'wm-o' }, 'o', svg), 'p');
}

export function createAccountDialog({ account, pro, button, app = '', codeOnly = false, onProfile = null }) {
  // In Layouts the free allowance is its own: everything free, with a few exports a day.
  const layouts = app === 'layouts';
  const reasonEl = h('p', { class: 'acct-reason', hidden: true });
  const errorEl = h('p', { class: 'pro-error acct-error', hidden: true });

  // Step 1: email
  const emailInput = h('input', { type: 'email', class: 'acct-email', placeholder: 'you@example.com', autocomplete: 'email', 'aria-label': 'Email', spellcheck: 'false' });
  const sendBtn = h('button', { type: 'submit', class: 'btn primary wide acct-go' }, h('span', null, 'Continue with email'), icon('chevron', 15));
  const perk = (ic, text) => h('li', null, h('span', { class: 'acct-perk-icon' }, icon(ic, 14)), text);
  // Two boxes: agreeing to the Terms (needed to make an account), and news by email (optional, so it
  // starts unticked: nobody is signed up for email without saying so).
  const termsLink = (href, text) => h('a', { href, target: '_blank', rel: 'noopener' }, text);
  const termsRow = checkRow('acct-terms', 'I agree to the ', termsLink('/terms', 'Terms'), ' and the ', termsLink('/privacy', 'Privacy policy'), '.');
  termsRow.input.checked = readLocal(TERMS_OK) === '1';
  termsRow.input.addEventListener('change', () => termsRow.el.classList.remove('want'));
  const newsRow = checkRow('acct-news', 'Email me when there are new presets and big updates. Unsubscribe at any time.');
  const emailStep = h('form', { class: 'acct-step' },
    h('h3', { class: 'acct-h' }, 'Sign in or create your account'),
    h('p', { class: 'acct-sub' }, 'Just your email. No password: we send you a 6-digit code.'),
    h('ul', { class: 'acct-perks' },
      perk('heart', 'Favorites and saved designs on every device'),
      perk('sparkles', 'Pro follows you when you sign in'),
      perk('download', layouts ? `Everything in Layouts free, ${LAYOUT_EXPORTS_DAY} exports a day` : `${FREE_EXPORTS_DAY} free exports a day, ${FREE_EXPORTS_MONTH} a month`)),
    h('label', { class: 'acct-field' }, icon('mail', 16), emailInput),
    h('div', { class: 'acct-checks' }, termsRow.el, newsRow.el),
    sendBtn,
    h('p', { class: 'acct-alt' }, 'Got an access link from the account’s owner? ', h('button', { type: 'button', class: 'link-btn', onclick: () => showStep('link') }, 'Use it')));

  // Or: an access link someone shared (their video editor, say), pasted in. In a plugin's panel
  // this is the way in, as the link would open in the browser instead.
  const linkInput = h('input', { type: 'text', class: 'acct-email', placeholder: 'https://hueloop.app/studio#access=…', autocomplete: 'off', 'aria-label': 'Access link', spellcheck: 'false' });
  const linkBtn = h('button', { type: 'submit', class: 'btn primary wide acct-go' }, h('span', null, 'Sign in with the link'), icon('chevron', 15));
  const linkStep = h('form', { class: 'acct-step', hidden: true },
    h('h3', { class: 'acct-h' }, 'Sign in with an access link'),
    h('p', { class: 'acct-sub' }, 'Paste the link the account’s owner sent you. You get their account here: their Pro, saved designs and brand kit.'),
    h('label', { class: 'acct-field' }, icon('key', 16), linkInput),
    linkBtn,
    h('p', { class: 'acct-alt' }, h('button', { type: 'button', class: 'link-btn', onclick: () => showStep('email') }, 'Sign in with your email instead')));

  // Step 2: the code, typed into six boxes (one real input underneath, so pasting and the
  // phone's "code from Messages/Mail" suggestion both work).
  const sentTo = h('b');
  const codeInput = h('input', { type: 'text', class: 'otp-input', inputmode: 'numeric', autocomplete: 'one-time-code', maxlength: 6, 'aria-label': 'Sign-in code', spellcheck: 'false' });
  const boxes = Array.from({ length: 6 }, () => h('span', { class: 'otp-box' }));
  const otp = h('label', { class: 'otp' }, ...boxes, codeInput);
  // The code checks itself once all six digits are in; Enter (or this button) checks it too.
  const verifyBtn = h('button', { type: 'submit', class: 'acct-verify' }, 'Verify');
  const resendBtn = h('button', { type: 'button', class: 'link-btn acct-resend-btn', onclick: () => send(true) }, 'Resend code');
  const devNote = h('p', { class: 'note', hidden: true });
  // A padlock over the code: it lights up digit by digit and opens at the right code.
  const lock = padlock();
  const codeStep = h('form', { class: 'acct-step acct-code', hidden: true },
    h('div', { class: 'acct-lockstage' }, lock.el),
    h('h3', { class: 'acct-h' }, '6-digit code'),
    // In the app on the home screen, the email's link would open in the browser instead (an
    // iPhone keeps the app's sign-in apart from Safari's), and so would it from the Figma plugin:
    // there it's the code.
    h('p', { class: 'acct-sub' }, 'Enter the code we sent to ', sentTo, standalone() || codeOnly ? '.' : ', or click the link in the email.'),
    otp,
    devNote,
    h('p', { class: 'acct-resend' }, 'Having trouble? ', resendBtn),
    h('div', { class: 'acct-links' },
      h('button', { type: 'button', class: 'link-btn', onclick: () => showStep('email') }, 'Use a different email'),
      verifyBtn));
  function syncBoxes() {
    const v = codeInput.value;
    const focused = document.activeElement === codeInput;
    boxes.forEach((b, i) => {
      b.textContent = v[i] || '';
      b.classList.toggle('filled', i < v.length);
      b.classList.toggle('active', focused && i === Math.min(v.length, 5));
    });
    lock.progress(v.length / 6);
  }
  ['focus', 'blur', 'keyup', 'select'].forEach((ev) => codeInput.addEventListener(ev, syncBoxes));

  // With the access link the Terms are agreed to by signing in (the box is on the email step).
  const legalEl = h('p', { class: 'acct-legal', hidden: true }, 'By signing in you agree to the ', h('a', { href: '/terms', target: '_blank', rel: 'noopener' }, 'Terms'), ' and ', h('a', { href: '/privacy', target: '_blank', rel: 'noopener' }, 'Privacy policy'), '.');
  // When signing in is the way in (Edit): no close button, a way back home instead.
  const leaveEl = h('p', { class: 'acct-leave', hidden: true }, h('a', { href: '/' }, 'Back to Hueloop'), ' · ', h('a', { href: '/studio' }, 'Open the Studio'));
  const heroCanvas = h('canvas', { class: 'acct-hero-canvas', 'aria-hidden': 'true' });
  const closeBtn = h('button', { type: 'button', class: 'icon-btn acct-close', title: 'Close (Esc)', 'aria-label': 'Close', onclick: () => close(false) }, icon('close', 16));
  const hero = h('header', { class: 'acct-hero' },
    heroCanvas,
    h('div', { class: 'acct-hero-shade' }),
    h('h2', { id: 'acct-title', class: 'acct-title' }, wordmark(), h('span', { class: 'sr-only' }, 'Sign in to Hueloop')));
  const liveHero = createLiveHero(hero, heroCanvas, HERO_PRESETS);
  const dialog = h('div', { class: 'modal acct-modal', role: 'dialog', 'aria-modal': 'true', 'aria-labelledby': 'acct-title' },
    // Close stays in reach however far down the window is scrolled (a small window scrolls).
    h('div', { class: 'modal-pin' }, closeBtn),
    hero,
    h('div', { class: 'acct-body' }, reasonEl, emailStep, codeStep, linkStep, errorEl,
      legalEl, leaveEl));
  const backdrop = h('div', { class: 'modal-backdrop acct-backdrop', hidden: true }, dialog);
  backdrop.addEventListener('pointerdown', (e) => e.target === backdrop && close(false));
  document.body.append(backdrop);

  let resolveOpen = null;
  let email = '';
  let resendTimer = 0;

  function showError(msg) {
    errorEl.textContent = msg || '';
    errorEl.hidden = !msg;
    if (msg) {
      errorEl.classList.remove('shake');
      void errorEl.offsetWidth;
      errorEl.classList.add('shake');
    }
  }
  function showStep(which, focus = true) {
    emailStep.hidden = which !== 'email';
    codeStep.hidden = which !== 'code';
    linkStep.hidden = which !== 'link';
    legalEl.hidden = which !== 'link';
    dialog.classList.toggle('on-code', which === 'code');
    if (which === 'code') lock.reset();
    showError('');
    if (focus) ({ email: emailInput, code: codeInput, link: linkInput })[which].focus({ preventScroll: true });
    syncBoxes();
  }
  /** "Send a new code" waits a little between codes (the server does too). */
  function holdResend() {
    clearInterval(resendTimer);
    let left = RESEND_S;
    const tick = () => {
      resendBtn.disabled = left > 0;
      resendBtn.textContent = left > 0 ? `Resend code in ${left} sec` : 'Resend code';
      left--;
      if (left < -1) clearInterval(resendTimer);
    };
    tick();
    resendTimer = setInterval(tick, 1000);
  }
  async function send(again = false) {
    const value = (again ? email : emailInput.value).trim();
    if (!value) {
      emailInput.focus();
      return;
    }
    if (!again && !termsRow.input.checked) {
      showError('Tick the box to agree to the Terms and the Privacy policy.');
      termsRow.el.classList.remove('want');
      void termsRow.el.offsetWidth;
      termsRow.el.classList.add('want');
      termsRow.input.focus();
      return;
    }
    if (!again) writeLocal(TERMS_OK, '1');
    sendBtn.disabled = true;
    sendBtn.classList.add('busy');
    showError('');
    try {
      const res = await account.start(value, again ? {} : { news: newsRow.input.checked, terms: true, app: ['edit', 'layouts'].includes(app) ? app : 'studio' });
      email = value;
      sentTo.textContent = value;
      codeInput.value = '';
      devNote.hidden = !res.dev;
      devNote.textContent = res.dev ? `Test server: your code is ${res.dev.code}` : '';
      showStep('code');
      holdResend();
      if (again) toast('We sent you a new code');
    } catch (e) {
      showError(e.message);
    } finally {
      sendBtn.disabled = false;
      sendBtn.classList.remove('busy');
    }
  }
  async function verify() {
    const code = codeInput.value.replace(/\D/g, '');
    if (code.length !== 6) {
      showError('The code has 6 digits.');
      return;
    }
    verifyBtn.disabled = true;
    otp.classList.add('checking');
    showError('');
    try {
      await account.verify(email, code);
      // The lock springs open, then the window goes.
      otp.classList.remove('checking');
      otp.classList.add('done');
      await lock.unlock();
      ditherWave();
      toast(`Signed in as ${account.email}${pro.isPro() ? ' · Pro' : ''}`);
      close(true);
      otp.classList.remove('done');
      // No profile yet: offer to add one (it's what people see on the presets you publish).
      if (onProfile) {
        account.loadProfile().then((p) => {
          if (p === null) setTimeout(() => toast('Add your name and picture to your profile?', { ms: 7000, action: { label: 'Set up', run: () => onProfile() } }), 2700);
        });
      }
    } catch (e) {
      showError(e.message);
      lock.shake();
      otp.classList.remove('shake');
      void otp.offsetWidth;
      otp.classList.add('shake');
      codeInput.select();
    } finally {
      verifyBtn.disabled = false;
      otp.classList.remove('checking');
    }
  }
  async function useLink() {
    if (!linkInput.value.trim()) {
      linkInput.focus();
      return;
    }
    linkBtn.disabled = true;
    linkBtn.classList.add('busy');
    showError('');
    try {
      await account.useAccessLink(linkInput.value);
      linkInput.value = '';
      ditherWave();
      toast(`Signed in to ${account.email}’s account${pro.isPro() ? ' · Pro' : ''}`);
      close(true);
    } catch (e) {
      showError(e.message);
    } finally {
      linkBtn.disabled = false;
      linkBtn.classList.remove('busy');
    }
  }
  linkStep.addEventListener('submit', (e) => {
    e.preventDefault();
    useLink();
  });
  emailStep.addEventListener('submit', (e) => {
    e.preventDefault();
    send();
  });
  codeStep.addEventListener('submit', (e) => {
    e.preventDefault();
    verify();
  });
  codeInput.addEventListener('input', () => {
    codeInput.value = codeInput.value.replace(/\D/g, '').slice(0, 6);
    syncBoxes();
    if (codeInput.value.length === 6) verify();
  });

  let lastFocus = null;
  let required = false;
  /** Open the window; `required`: signing in is the way in (no closing it, a way back home instead). */
  function open(reason, opts = {}) {
    if (account.signedIn) return Promise.resolve(true);
    resolveOpen?.(false);
    required = !!opts.required;
    dialog.classList.toggle('required', required);
    backdrop.classList.toggle('required', required);
    closeBtn.hidden = required;
    leaveEl.hidden = !required;
    reasonEl.textContent = reason || '';
    reasonEl.hidden = !reason;
    lastFocus = document.activeElement;
    document.body.append(backdrop); // above any dialog that is already open
    backdrop.hidden = false;
    dialog.classList.remove('playing');
    void dialog.offsetWidth;
    dialog.classList.add('playing');
    requestAnimationFrame(() => backdrop.classList.add('show'));
    liveHero.start();
    // On phones the keyboard would cover half the window as it opens: wait for a tap on the field.
    showStep(email && !codeStep.hidden ? 'code' : !linkStep.hidden ? 'link' : 'email', !window.matchMedia?.('(pointer: coarse)').matches);
    return new Promise((resolve) => {
      resolveOpen = resolve;
    });
  }
  function close(ok) {
    if (backdrop.hidden) return;
    if (required && !ok && !account.signedIn) return;
    required = false;
    backdrop.classList.remove('show');
    backdrop.hidden = true;
    liveHero.stop();
    resolveOpen?.(!!ok);
    resolveOpen = null;
    lastFocus?.focus?.();
  }
  document.addEventListener('keydown', (e) => {
    if (e.key === 'Escape' && !backdrop.hidden) {
      e.stopPropagation();
      close(false);
    }
  }, true);
  account.requestSignIn = open;

  // ---- Top-bar button: "Sign in", or your initial with a menu once signed in.
  const avatar = h('span', { class: 'acct-avatar', 'aria-hidden': 'true' });
  const label = h('span', { class: 'label' }, 'Sign in');
  button.append(icon('user', 16), avatar, label);
  let menuEl = null;
  function closeMenu() {
    menuEl?.remove();
    menuEl = null;
    document.removeEventListener('pointerdown', outside, true);
  }
  function outside(e) {
    if (menuEl && !menuEl.contains(e.target) && !button.contains(e.target)) closeMenu();
  }
  function usageLine() {
    if (account.viaLink) return `Shared access · ${pro.isPro() ? 'Pro, unlimited exports' : 'Free plan'}`;
    if (pro.isPro()) return 'Pro membership · Unlimited exports';
    const left = account.remaining(layouts ? 'layouts' : '');
    if (!left) return 'Free plan';
    if (layouts) return `Free plan · ${left.day} of ${LAYOUT_EXPORTS_DAY} Layouts exports left today`;
    return `Free plan · ${left.day} of ${FREE_EXPORTS_DAY} exports left today, ${left.month} of ${FREE_EXPORTS_MONTH} this month`;
  }
  function openMenu() {
    if (menuEl) return closeMenu();
    menuEl = h('div', { class: 'key-menu acct-menu', role: 'menu' },
      h('div', { class: 'acct-menu-head' }, avatarOf(true),
        h('div', null,
          account.profile ? h('div', { class: 'acct-menu-name' }, account.profile.name, h('span', null, ` @${account.profile.handle}`)) : null,
          h('div', { class: 'acct-menu-email' }, account.email), h('div', { class: 'acct-menu-plan' }, usageLine()))),
      // Your name, picture and links: shown on the presets you publish (Community).
      onProfile && !account.viaLink ? h('button', { type: 'button', class: 'menu-item', role: 'menuitem', onclick: () => { closeMenu(); onProfile(); } }, icon('user', 14), account.profile ? 'Your profile' : 'Set up your profile') : null,
      // Someone using the owner's access link doesn't manage the owner's membership or links.
      account.viaLink ? null : pro.isPro()
        ? h('button', { type: 'button', class: 'menu-item', role: 'menuitem', onclick: () => { closeMenu(); pro.upgrade(); } }, icon('sparkles', 14), 'Manage membership')
        : h('button', { type: 'button', class: 'menu-item', role: 'menuitem', onclick: () => { closeMenu(); pro.upgrade('Unlimited exports, 4K video, code export and every preset.'); } }, icon('sparkles', 14), 'Upgrade to Pro'),
      account.viaLink ? null : h('button', { type: 'button', class: 'menu-item', role: 'menuitem', onclick: () => { closeMenu(); openAccess(); } }, icon('key', 14), 'Share access (editor, team)'),
      // News by email: on or off, at any time.
      account.viaLink || account.news === undefined ? null : h('button', {
        type: 'button', class: `menu-item acct-news-item${account.news ? ' on' : ''}`, role: 'menuitemcheckbox', 'aria-checked': account.news ? 'true' : 'false',
        title: 'An email when there are new presets and big updates',
        onclick: async () => {
          closeMenu();
          const on = !account.news;
          try {
            await account.setNews(on);
            toast(on ? 'You’ll get an email when there are new presets and big updates' : 'No more news emails');
          } catch (e) {
            toast(e.message, { error: true });
          }
        },
      }, icon('mail', 14), h('span', { class: 'acct-news-label' }, 'Email me news'), h('span', { class: 'acct-switch', 'aria-hidden': 'true' })),
      h('button', {
        type: 'button', class: 'menu-item', role: 'menuitem',
        onclick: async () => {
          closeMenu();
          await account.signOut();
          toast('Signed out');
        },
      }, icon('power', 14), 'Sign out'));
    document.body.append(menuEl);
    const r = button.getBoundingClientRect();
    const mr = menuEl.getBoundingClientRect();
    menuEl.style.left = `${Math.max(8, Math.min(window.innerWidth - mr.width - 8, r.right - mr.width))}px`;
    menuEl.style.top = `${r.bottom + 4}px`;
    document.addEventListener('pointerdown', outside, true);
  }
  button.addEventListener('click', () => (account.signedIn ? openMenu() : open()));

  // ---- Share access: links that let someone else (a video editor, a teammate) use this account
  // on their own computer, without its email. Made, listed and taken back here.
  let accessEl = null;
  const ax = {};
  const dateOf = (t) => new Date(t).toLocaleDateString(undefined, { day: 'numeric', month: 'short', year: new Date(t).getFullYear() === new Date().getFullYear() ? undefined : 'numeric' });
  function ago(t) {
    const m = Math.round((Date.now() - t) / 60e3);
    if (m < 2) return 'just now';
    if (m < 60) return `${m} min ago`;
    if (m < 48 * 60) return `${Math.round(m / 60)} h ago`;
    return dateOf(t);
  }
  function buildAccess() {
    ax.label = h('input', { type: 'text', class: 'ax-input', maxlength: 40, placeholder: 'Who is it for? e.g. Editor', 'aria-label': 'Who is it for?' });
    ax.days = h('select', { class: 'ax-select', 'aria-label': 'Works for' },
      ...[[7, '7 days'], [30, '30 days'], [90, '90 days'], [365, '1 year']].map(([d, t]) => h('option', { value: d, selected: d === 30 }, `Works for ${t}`)));
    ax.create = h('button', { type: 'submit', class: 'btn primary ax-create' }, icon('plus', 14), h('span', null, 'Make a link'));
    ax.url = h('input', { type: 'text', class: 'ax-input ax-url', readonly: true, 'aria-label': 'The new access link', onfocus: (e) => e.target.select() });
    ax.copy = h('button', { type: 'button', class: 'btn primary ax-copy', onclick: copyLink }, icon('copy', 14), h('span', null, 'Copy'));
    ax.made = h('div', { class: 'ax-made', hidden: true },
      h('div', { class: 'ax-made-row' }, ax.url, ax.copy),
      h('p', { class: 'ax-note' }, 'Send it to them now: for safety it’s shown only this once. They open it, or paste it into Sign in › “Use it”, on the site or in the After Effects and Premiere Pro panels.'));
    ax.error = h('p', { class: 'pro-error ax-error', hidden: true });
    ax.list = h('ul', { class: 'ax-list' });
    ax.form = h('form', { class: 'ax-form' }, ax.label, ax.days, ax.create);
    ax.form.addEventListener('submit', (e) => {
      e.preventDefault();
      createLink();
    });
    const closeX = h('button', { type: 'button', class: 'icon-btn', title: 'Close (Esc)', 'aria-label': 'Close', onclick: hideAccess }, icon('close', 16));
    const modal = h('div', { class: 'modal ax-modal', role: 'dialog', 'aria-modal': 'true', 'aria-labelledby': 'ax-title' },
      h('header', { class: 'modal-head' }, h('h2', { id: 'ax-title' }, icon('key', 16), 'Share access'), closeX),
      h('div', { class: 'ax-body' },
        h('p', { class: 'ax-lead' }, 'Let someone else, like the editor who puts the backgrounds into your videos, use your account on their computer: your Pro, saved designs and brand kit, on the site and in the After Effects and Premiere Pro panels. They don’t need your email, and they can’t change your membership. Take a link back at any time: it signs them out everywhere.'),
        ax.form, ax.made, ax.error,
        h('h3', { class: 'ax-h' }, 'Your links'),
        ax.list));
    accessEl = h('div', { class: 'modal-backdrop ax-backdrop', hidden: true }, modal);
    accessEl.addEventListener('pointerdown', (e) => e.target === accessEl && hideAccess());
    accessEl.addEventListener('keydown', (e) => {
      if (e.key === 'Escape') {
        e.stopPropagation();
        hideAccess();
      }
    });
    document.body.append(accessEl);
  }
  function axError(msg) {
    ax.error.textContent = msg || '';
    ax.error.hidden = !msg;
  }
  function renderLinks(links) {
    ax.list.replaceChildren(...(links.length ? links.map((l) => h('li', { class: 'ax-item' },
      h('span', { class: 'ax-item-icon' }, icon('user', 14)),
      h('div', { class: 'ax-item-text' },
        h('b', null, l.label),
        h('span', null, `${l.last_used ? `Used ${ago(l.last_used)}` : 'Not used yet'} · works until ${dateOf(l.expires)}`)),
      h('button', {
        type: 'button', class: 'btn ax-revoke', title: 'Take the link back: it stops working and signs them out',
        onclick: async (e) => {
          const b = e.currentTarget;
          b.disabled = true;
          try {
            await account.deleteAccessLink(l.id);
            toast(`“${l.label}” can’t use your account any more`);
            loadLinks();
          } catch (err) {
            axError(err.message);
            b.disabled = false;
          }
        },
      }, icon('unlink', 13), h('span', null, 'Take back')))) : [h('li', { class: 'ax-empty' }, 'No links yet.')]));
  }
  async function loadLinks() {
    try {
      renderLinks(await account.listAccessLinks());
    } catch (e) {
      axError(e.message);
    }
  }
  async function createLink() {
    ax.create.disabled = true;
    axError('');
    try {
      const link = await account.createAccessLink(ax.label.value.trim() || 'Editor', Number(ax.days.value));
      ax.url.value = link.url;
      ax.made.hidden = false;
      ax.label.value = '';
      ax.url.focus();
      loadLinks();
    } catch (e) {
      axError(e.message);
    } finally {
      ax.create.disabled = false;
    }
  }
  async function copyLink() {
    ax.url.select();
    try {
      await navigator.clipboard.writeText(ax.url.value);
    } catch {
      document.execCommand?.('copy'); // older panels without the clipboard API
    }
    toast('Link copied. Send it to them');
  }
  function openAccess() {
    if (!account.signedIn || account.viaLink) return;
    if (!accessEl) buildAccess();
    ax.made.hidden = true;
    ax.url.value = '';
    axError('');
    ax.list.replaceChildren(h('li', { class: 'ax-empty' }, 'Loading…'));
    accessEl.hidden = false;
    requestAnimationFrame(() => accessEl.classList.add('show'));
    loadLinks();
    if (!matchMedia('(pointer: coarse)').matches) setTimeout(() => ax.label.focus(), 60);
  }
  function hideAccess() {
    if (!accessEl) return;
    accessEl.classList.remove('show');
    accessEl.hidden = true;
    ax.url.value = '';
  }
  account.onChange(() => !account.signedIn && hideAccess());
  document.addEventListener('keydown', (e) => e.key === 'Escape' && closeMenu());

  /** The account's picture: the profile's photo, else its initials (or the email's) on a color. */
  function avatarOf(big = false) {
    const p = account.profile;
    const el = h('span', { class: `acct-avatar${big ? ' big' : ''}`, 'aria-hidden': 'true' });
    if (p?.avatar) el.append(h('img', { src: `/api/community/avatar/${encodeURIComponent(p.handle)}?v=${p.v || 0}`, alt: '' }));
    else el.textContent = ((p?.name || account.email || '?').trim()[0] || '?').toUpperCase();
    return el;
  }
  function sync() {
    button.hidden = account.enabled === false;
    button.classList.toggle('signed-in', account.signedIn);
    if (account.signedIn && onProfile && account.profile === undefined) account.loadProfile();
    avatar.replaceChildren(...(account.signedIn ? avatarOf().childNodes : []));
    label.textContent = account.signedIn ? 'Account' : 'Sign in';
    button.title = account.signedIn ? `Signed in as ${account.email}` : 'Sign in with your email';
    if (account.signedIn && !backdrop.hidden) close(true);
  }
  account.onChange(sync);
  pro.onChange(() => menuEl && closeMenu());
  sync();

  // ---- Someone signed in who was never asked about news (accounts from before the box): a small
  // card asks once. "Yes" and "No thanks" are kept with the account; closing it asks again later.
  let askEl = null;
  let askTimer = 0;
  let asked = false;
  function hideAsk() {
    if (!askEl) return;
    const el = askEl;
    askEl = null;
    el.classList.remove('show');
    setTimeout(() => el.remove(), 300);
  }
  function showAsk() {
    if (askEl || asked || !account.signedIn || account.viaLink || account.news !== null || !backdrop.hidden) return;
    asked = true;
    const answer = async (on) => {
      hideAsk();
      try {
        await account.setNews(on, 'prompt');
        if (on) toast('Done. You’ll get an email when there are new presets and big updates');
      } catch (e) {
        toast(e.message, { error: true });
      }
    };
    askEl = h('aside', { class: 'news-ask', role: 'dialog', 'aria-label': 'News by email' },
      h('button', { type: 'button', class: 'icon-btn news-ask-x', title: 'Not now', 'aria-label': 'Not now', onclick: () => { writeLocal(NEWS_LATER, String(Date.now())); hideAsk(); } }, icon('close', 14)),
      h('span', { class: 'news-ask-icon' }, icon('mail', 18)),
      h('div', { class: 'news-ask-text' },
        h('b', null, 'New presets in your inbox?'),
        h('span', null, 'An email when we add new presets or ship something big. No spam, and you can unsubscribe at any time.')),
      h('div', { class: 'news-ask-row' },
        h('button', { type: 'button', class: 'btn primary', onclick: () => answer(true) }, 'Yes, email me'),
        h('button', { type: 'button', class: 'btn', onclick: () => answer(false) }, 'No thanks')));
    document.body.append(askEl);
    requestAnimationFrame(() => askEl?.classList.add('show'));
  }
  function maybeAsk() {
    clearTimeout(askTimer);
    if (!account.signedIn) return hideAsk();
    if (codeOnly || asked || account.viaLink || account.news !== null) return;
    if (Date.now() - Number(readLocal(NEWS_LATER) || 0) < NEWS_LATER_MS) return;
    askTimer = setTimeout(showAsk, 6000);
  }
  account.onChange(maybeAsk);
  maybeAsk();

  // ---- "You", for phones (no room for the account button): who is signed in and their plan, and
  // Sign in or Sign out. The Pro window shows it with the theme at the top; Layouts in its Theme tab.
  function accountRow() {
    const av = h('span', { class: 'acct-avatar big me-avatar', 'aria-hidden': 'true' });
    const name = h('div', { class: 'me-name' });
    const sub = h('div', { class: 'me-sub' });
    const btn = h('button', {
      type: 'button', class: 'btn me-btn',
      onclick: async () => {
        if (!account.signedIn) return open();
        await account.signOut();
        toast('Signed out');
      },
    });
    const row = h('div', { class: 'me-row me-account' }, av, h('div', { class: 'me-text' }, name, sub), btn);
    const syncRow = () => {
      row.hidden = account.enabled === false;
      const inn = account.signedIn;
      av.replaceChildren(...(inn ? avatarOf(true).childNodes : [icon('user', 17)]));
      name.textContent = inn ? account.profile?.name || account.email : 'Not signed in';
      sub.textContent = inn ? usageLine() : 'Sign in to keep your designs on every device.';
      btn.replaceChildren(icon(inn ? 'power' : 'user', 14), h('span', null, inn ? 'Sign out' : 'Sign in'));
    };
    const offs = [account.onChange(syncRow), pro.onChange(syncRow)];
    syncRow();
    row.dispose = () => offs.forEach((off) => off?.());
    return row;
  }
  const me = h('section', { class: 'me-card', 'aria-label': 'You' },
    accountRow(),
    h('div', { class: 'me-row me-theme' }, h('span', { class: 'me-label' }, icon('contrast', 15), 'Theme'), themePicker()));
  return { open, close, me, accountRow, openAccess };
}
