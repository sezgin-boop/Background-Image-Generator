// Sign in with your email: a 6-digit code (or the link in the same email), no password. Also the
// account button in the top bar and its menu (plan, free exports left, sign out).

import { h, icon, toast } from './dom.js';
import { FREE_EXPORTS_DAY, FREE_EXPORTS_MONTH, LAYOUT_EXPORTS_DAY } from '../pro.js';
import { createLiveHero } from './live-hero.js';
import { themePicker } from './theme-picker.js';
import { standalone } from '../app-install.js';
import { padlock } from './padlock.js';

const HERO_PRESETS = ['aurora-night', 'aura-galactic-bloom', 'aura-aurora-mesh', 'sparko', 'aura-phantom-arc'];
const SPARK = 'M0-10C1-2 2-1 10 0 2 1 1 2 0 10-1 2-2 1-10 0-2-1-1-2 0-10Z';
const RESEND_S = 30;

function wordmark() {
  const svg = document.createElementNS('http://www.w3.org/2000/svg', 'svg');
  svg.setAttribute('viewBox', '-10 -10 20 20');
  svg.setAttribute('aria-hidden', 'true');
  const path = document.createElementNS('http://www.w3.org/2000/svg', 'path');
  path.setAttribute('d', SPARK);
  svg.append(path);
  return h('span', { class: 'wordmark acct-wm', 'aria-hidden': 'true' }, 'huelo', h('span', { class: 'wm-o' }, 'o', svg), 'p');
}

export function createAccountDialog({ account, pro, button, app = '', codeOnly = false }) {
  // In Layouts the free allowance is its own: everything free, with a few exports a day.
  const layouts = app === 'layouts';
  const reasonEl = h('p', { class: 'acct-reason', hidden: true });
  const errorEl = h('p', { class: 'pro-error acct-error', hidden: true });

  // Step 1: email
  const emailInput = h('input', { type: 'email', class: 'acct-email', placeholder: 'you@example.com', autocomplete: 'email', 'aria-label': 'Email', spellcheck: 'false' });
  const sendBtn = h('button', { type: 'submit', class: 'btn primary wide acct-go' }, h('span', null, 'Continue with email'), icon('chevron', 15));
  const perk = (ic, text) => h('li', null, h('span', { class: 'acct-perk-icon' }, icon(ic, 14)), text);
  const emailStep = h('form', { class: 'acct-step' },
    h('h3', { class: 'acct-h' }, 'Sign in or create your account'),
    h('p', { class: 'acct-sub' }, 'Just your email. No password: we send you a 6-digit code.'),
    h('ul', { class: 'acct-perks' },
      perk('heart', 'Favorites and saved designs on every device'),
      perk('sparkles', 'Pro follows you when you sign in'),
      perk('download', layouts ? `Everything in Layouts free, ${LAYOUT_EXPORTS_DAY} exports a day` : `${FREE_EXPORTS_DAY} free exports a day, ${FREE_EXPORTS_MONTH} a month`)),
    h('label', { class: 'acct-field' }, icon('mail', 16), emailInput),
    sendBtn);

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
    h('div', { class: 'acct-body' }, reasonEl, emailStep, codeStep, errorEl,
      h('p', { class: 'acct-legal' }, 'By signing in you agree to the ', h('a', { href: 'terms.html', target: '_blank' }, 'Terms'), ' and ', h('a', { href: 'privacy.html', target: '_blank' }, 'Privacy policy'), '.')));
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
    dialog.classList.toggle('on-code', which === 'code');
    if (which === 'code') lock.reset();
    showError('');
    if (focus) (which === 'email' ? emailInput : codeInput).focus({ preventScroll: true });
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
    sendBtn.disabled = true;
    sendBtn.classList.add('busy');
    showError('');
    try {
      const res = await account.start(value);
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
      toast(`Signed in as ${account.email}${pro.isPro() ? ' · Pro' : ''}`);
      close(true);
      otp.classList.remove('done');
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
  function open(reason) {
    if (account.signedIn) return Promise.resolve(true);
    resolveOpen?.(false);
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
    showStep(email && !codeStep.hidden ? 'code' : 'email', !window.matchMedia?.('(pointer: coarse)').matches);
    return new Promise((resolve) => {
      resolveOpen = resolve;
    });
  }
  function close(ok) {
    if (backdrop.hidden) return;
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
    if (pro.isPro()) return 'Pro membership · Unlimited exports';
    const left = account.remaining(layouts ? 'layouts' : '');
    if (!left) return 'Free plan';
    if (layouts) return `Free plan · ${left.day} of ${LAYOUT_EXPORTS_DAY} Layouts exports left today`;
    return `Free plan · ${left.day} of ${FREE_EXPORTS_DAY} exports left today, ${left.month} of ${FREE_EXPORTS_MONTH} this month`;
  }
  function openMenu() {
    if (menuEl) return closeMenu();
    menuEl = h('div', { class: 'key-menu acct-menu', role: 'menu' },
      h('div', { class: 'acct-menu-head' }, h('span', { class: 'acct-avatar big' }, (account.email[0] || '?').toUpperCase()),
        h('div', null, h('div', { class: 'acct-menu-email' }, account.email), h('div', { class: 'acct-menu-plan' }, usageLine()))),
      pro.isPro()
        ? h('button', { type: 'button', class: 'menu-item', role: 'menuitem', onclick: () => { closeMenu(); pro.upgrade(); } }, icon('sparkles', 14), 'Manage membership')
        : h('button', { type: 'button', class: 'menu-item', role: 'menuitem', onclick: () => { closeMenu(); pro.upgrade('Unlimited exports, 4K video, code export and every preset.'); } }, icon('sparkles', 14), 'Upgrade to Pro'),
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
  document.addEventListener('keydown', (e) => e.key === 'Escape' && closeMenu());

  function sync() {
    button.hidden = account.enabled === false;
    button.classList.toggle('signed-in', account.signedIn);
    avatar.textContent = account.signedIn ? (account.email[0] || '?').toUpperCase() : '';
    label.textContent = account.signedIn ? 'Account' : 'Sign in';
    button.title = account.signedIn ? `Signed in as ${account.email}` : 'Sign in with your email';
    if (account.signedIn && !backdrop.hidden) close(true);
  }
  account.onChange(sync);
  pro.onChange(() => menuEl && closeMenu());
  sync();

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
      av.replaceChildren(inn ? (account.email[0] || '?').toUpperCase() : icon('user', 17));
      name.textContent = inn ? account.email : 'Not signed in';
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
  return { open, close, me, accountRow };
}
