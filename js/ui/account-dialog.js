// Sign in with your email: a 6-digit code (or the link in the same email), no password. Also the
// account button in the top bar and its menu (plan, free exports left, sign out).

import { h, icon, toast } from './dom.js';
import { FREE_EXPORTS_DAY, FREE_EXPORTS_MONTH } from '../pro.js';

export function createAccountDialog({ account, pro, button }) {
  const reasonEl = h('p', { class: 'acct-reason', hidden: true });
  const errorEl = h('p', { class: 'pro-error', hidden: true });

  // Step 1: email
  const emailInput = h('input', { type: 'email', class: 'text-input acct-email', placeholder: 'you@example.com', autocomplete: 'email', 'aria-label': 'Email', spellcheck: 'false' });
  const sendBtn = h('button', { type: 'submit', class: 'btn primary wide' }, icon('mail', 15), 'Email me a sign-in code');
  const emailStep = h('form', { class: 'acct-step' },
    h('label', { class: 'field-label' }, 'Email'),
    emailInput,
    sendBtn,
    h('p', { class: 'note' }, 'No password needed. Your account keeps your favorite presets and Pro on every device. ',
      `Free accounts can export ${FREE_EXPORTS_DAY} times a day and ${FREE_EXPORTS_MONTH} times a month.`));

  // Step 2: code
  const sentTo = h('b');
  const codeInput = h('input', { type: 'text', class: 'text-input acct-code', inputmode: 'numeric', autocomplete: 'one-time-code', maxlength: 6, placeholder: '000000', 'aria-label': 'Sign-in code', spellcheck: 'false' });
  const verifyBtn = h('button', { type: 'submit', class: 'btn primary wide' }, 'Sign in');
  const devNote = h('p', { class: 'note', hidden: true });
  const codeStep = h('form', { class: 'acct-step', hidden: true },
    h('p', { class: 'lead' }, 'We sent a 6-digit code to ', sentTo, '. Enter it here, or click the link in the email.'),
    codeInput,
    verifyBtn,
    devNote,
    h('div', { class: 'acct-links' },
      h('button', { type: 'button', class: 'link-btn', onclick: () => showStep('email') }, 'Use a different email'),
      h('button', { type: 'button', class: 'link-btn', onclick: () => send(true) }, 'Send a new code')));

  const closeBtn = h('button', { type: 'button', class: 'icon-btn', title: 'Close (Esc)', 'aria-label': 'Close', onclick: () => close(false) }, icon('close', 16));
  const dialog = h('div', { class: 'modal small acct-modal', role: 'dialog', 'aria-modal': 'true', 'aria-labelledby': 'acct-title' },
    h('header', { class: 'modal-head' }, h('h2', { id: 'acct-title' }, 'Sign in to Hueloop'), closeBtn),
    h('div', { class: 'acct-body' }, reasonEl, emailStep, codeStep, errorEl,
      h('p', { class: 'acct-legal' }, 'By signing in you agree to the ', h('a', { href: 'terms.html', target: '_blank' }, 'Terms'), ' and ', h('a', { href: 'privacy.html', target: '_blank' }, 'Privacy policy'), '.')));
  const backdrop = h('div', { class: 'modal-backdrop acct-backdrop', hidden: true }, dialog);
  backdrop.addEventListener('pointerdown', (e) => e.target === backdrop && close(false));
  document.body.append(backdrop);

  let resolveOpen = null;
  let email = '';

  function showError(msg) {
    errorEl.textContent = msg || '';
    errorEl.hidden = !msg;
  }
  function showStep(which) {
    emailStep.hidden = which !== 'email';
    codeStep.hidden = which !== 'code';
    showError('');
    (which === 'email' ? emailInput : codeInput).focus({ preventScroll: true });
  }
  async function send(again = false) {
    const value = (again ? email : emailInput.value).trim();
    if (!value) {
      emailInput.focus();
      return;
    }
    sendBtn.disabled = true;
    showError('');
    try {
      const res = await account.start(value);
      email = value;
      sentTo.textContent = value;
      codeInput.value = '';
      devNote.hidden = !res.dev;
      devNote.textContent = res.dev ? `Test server: your code is ${res.dev.code}` : '';
      showStep('code');
      if (again) toast('We sent you a new code');
    } catch (e) {
      showError(e.message);
    } finally {
      sendBtn.disabled = false;
    }
  }
  async function verify() {
    const code = codeInput.value.replace(/\D/g, '');
    if (code.length !== 6) {
      showError('The code has 6 digits.');
      return;
    }
    verifyBtn.disabled = true;
    showError('');
    try {
      await account.verify(email, code);
      toast(`Signed in as ${account.email}${pro.isPro() ? ' · Pro' : ''}`);
      close(true);
    } catch (e) {
      showError(e.message);
      codeInput.select();
    } finally {
      verifyBtn.disabled = false;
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
    requestAnimationFrame(() => backdrop.classList.add('show'));
    showStep(email && !codeStep.hidden ? 'code' : 'email');
    return new Promise((resolve) => {
      resolveOpen = resolve;
    });
  }
  function close(ok) {
    if (backdrop.hidden) return;
    backdrop.classList.remove('show');
    backdrop.hidden = true;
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
    if (pro.isPro()) return 'Hueloop Pro · unlimited exports';
    const left = account.remaining();
    if (!left) return 'Free plan';
    return `Free plan · ${left.day} of ${FREE_EXPORTS_DAY} exports left today, ${left.month} of ${FREE_EXPORTS_MONTH} this month`;
  }
  function openMenu() {
    if (menuEl) return closeMenu();
    menuEl = h('div', { class: 'key-menu acct-menu', role: 'menu' },
      h('div', { class: 'acct-menu-head' }, h('span', { class: 'acct-avatar big' }, (account.email[0] || '?').toUpperCase()),
        h('div', null, h('div', { class: 'acct-menu-email' }, account.email), h('div', { class: 'acct-menu-plan' }, usageLine()))),
      pro.isPro()
        ? h('button', { type: 'button', class: 'menu-item', role: 'menuitem', onclick: () => { closeMenu(); pro.upgrade(); } }, icon('sparkles', 14), 'Your Pro plan')
        : h('button', { type: 'button', class: 'menu-item', role: 'menuitem', onclick: () => { closeMenu(); pro.upgrade('Unlimited exports, 4K video, code export and every preset.'); } }, icon('sparkles', 14), 'Go Pro: unlimited exports'),
      h('button', {
        type: 'button', class: 'menu-item', role: 'menuitem',
        onclick: async () => {
          closeMenu();
          await account.signOut();
          toast('Signed out');
        },
      }, icon('close', 14), 'Sign out'));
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
  return { open, close };
}
