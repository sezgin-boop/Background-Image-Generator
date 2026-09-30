// Contact us: a window to share an idea, report a bug or ask a question, from the Contact button
// at the bottom of the side rail (studio and Layouts) and the What's New window. Messages go to
// /api/feedback (kept and emailed to us, with the sender's address to reply to); where that isn't
// set up, or fails, the person's own email app opens with the message filled in.

import { h, icon, toast } from './dom.js';
import { PRO } from '../config.js';

const KINDS = [
  { id: 'idea', label: 'Share an idea', desc: 'A feature, a template, a preset', icon: 'bulb', placeholder: 'What would make Hueloop better for you? A feature, a template for your work, a preset you would love…' },
  { id: 'bug', label: 'Report a bug', desc: 'Something broken or odd', icon: 'bug', placeholder: 'What happened, and what did you expect? The steps to make it happen again help us fix it fast.' },
  { id: 'question', label: 'Ask a question', desc: 'Anything else', icon: 'mail', placeholder: 'How can we help?' },
];

// The last few errors on the page, for bug reports.
const recentErrors = [];
if (typeof window !== 'undefined') {
  window.addEventListener('error', (e) => {
    recentErrors.push(`${e.message || 'Error'}${e.filename ? ` (${e.filename.split('/').pop()}:${e.lineno})` : ''}`);
    if (recentErrors.length > 3) recentErrors.shift();
  });
  window.addEventListener('unhandledrejection', (e) => {
    recentErrors.push(`Unhandled: ${String(e.reason?.message || e.reason).slice(0, 160)}`);
    if (recentErrors.length > 3) recentErrors.shift();
  });
}

/**
 * `app`: 'studio' or 'layouts'. `account` (optional) fills in the email of someone signed in.
 * `context()` (optional) describes what is open, for bug reports (the design, the layout).
 */
export function createFeedback({ app = 'studio', account = null, context = () => '' } = {}) {
  let el = null;
  let kind = 'idea';
  let sending = false;
  const parts = {};

  function details() {
    const lines = [
      `Page: ${location.pathname} (${app === 'layouts' ? 'Layouts' : 'Studio'})`,
      `Browser: ${navigator.userAgent}`,
      `Window: ${innerWidth} × ${innerHeight} at ${devicePixelRatio || 1}×, screen ${screen.width} × ${screen.height}, ${navigator.language || ''}`,
    ];
    let c = '';
    try {
      c = context() || '';
    } catch {
      /* nothing to add */
    }
    if (c) lines.push(`Open: ${c}`);
    if (recentErrors.length) lines.push(`Recent errors: ${recentErrors.join(' | ')}`);
    return lines.join('\n');
  }

  function build() {
    const close = h('button', { type: 'button', class: 'icon-btn', 'aria-label': 'Close', onclick: () => hide() }, icon('close', 16));
    parts.kinds = KINDS.map((k) => h('button', {
      type: 'button', class: 'fb-kind', role: 'radio', 'aria-checked': 'false', 'data-kind': k.id,
      onclick: () => setKind(k.id),
    }, h('span', { class: `fb-kind-icon fb-${k.id}` }, icon(k.icon, 18)), h('b', null, k.label), h('span', null, k.desc)));
    parts.message = h('textarea', { class: 'fb-message', rows: 6, maxlength: 5000, 'aria-label': 'Your message' });
    parts.email = h('input', { class: 'fb-email', type: 'email', autocomplete: 'email', placeholder: 'you@example.com', 'aria-label': 'Your email', maxlength: 254 });
    parts.honey = h('input', { class: 'fb-hp', type: 'text', name: 'website', tabindex: '-1', autocomplete: 'off', 'aria-hidden': 'true' });
    parts.withDetails = h('input', { type: 'checkbox', checked: true });
    parts.detailsPre = h('pre', { class: 'fb-details-text', hidden: true });
    const showDetails = h('button', { type: 'button', class: 'link-btn', onclick: () => {
      parts.detailsPre.textContent = details();
      parts.detailsPre.hidden = !parts.detailsPre.hidden;
    } }, 'See what’s sent');
    parts.detailsRow = h('div', { class: 'fb-details' },
      h('label', { class: 'fb-check' }, parts.withDetails, h('span', null, 'Include technical details (browser, window size, what’s open)')),
      showDetails, parts.detailsPre);
    parts.error = h('p', { class: 'fb-error', role: 'alert', hidden: true });
    parts.send = h('button', { type: 'submit', class: 'btn primary fb-send' }, icon('send', 15), h('span', null, 'Send'));
    const mail = h('a', { class: 'fb-mail', href: `mailto:${PRO.supportEmail}` }, icon('mail', 13), `Or email ${PRO.supportEmail}`);
    parts.form = h('form', { class: 'fb-form', novalidate: true },
      h('p', { class: 'fb-lead' }, 'We read every message. Tell us what would make Hueloop better, what went wrong, or ask us anything.'),
      h('div', { class: 'fb-kinds', role: 'radiogroup', 'aria-label': 'What is it about?' }, ...parts.kinds),
      h('label', { class: 'fb-field' }, h('span', { class: 'fb-label' }, 'Your message'), parts.message),
      h('label', { class: 'fb-field' }, h('span', { class: 'fb-label' }, 'Your email ', h('span', { class: 'fb-opt' }, 'optional, so we can reply')), parts.email),
      parts.detailsRow, parts.honey, parts.error,
      h('div', { class: 'fb-actions' }, mail, parts.send));
    parts.form.addEventListener('submit', (e) => {
      e.preventDefault();
      send();
    });
    parts.doneText = h('p', null, '');
    parts.done = h('div', { class: 'fb-done', hidden: true },
      h('span', { class: 'fb-done-icon' }, icon('check', 26)),
      h('h3', null, 'Thank you!'),
      parts.doneText,
      h('button', { type: 'button', class: 'btn', onclick: () => hide() }, 'Close'));
    const modal = h('div', { class: 'modal fb-modal', role: 'dialog', 'aria-modal': 'true', 'aria-labelledby': 'fb-title' },
      h('header', { class: 'modal-head' }, h('h2', { id: 'fb-title' }, icon('comment', 16), 'Contact us'), close),
      parts.form, parts.done);
    el = h('div', { class: 'modal-backdrop fb-backdrop', hidden: true }, modal);
    el.addEventListener('pointerdown', (e) => e.target === el && hide());
    el.addEventListener('keydown', (e) => {
      if (e.key === 'Escape') {
        e.stopPropagation();
        hide();
      }
    });
    document.body.append(el);
  }

  function setKind(k) {
    kind = KINDS.some((x) => x.id === k) ? k : 'idea';
    const K = KINDS.find((x) => x.id === kind);
    parts.kinds.forEach((b) => {
      const on = b.dataset.kind === kind;
      b.classList.toggle('active', on);
      b.setAttribute('aria-checked', String(on));
    });
    parts.message.placeholder = K.placeholder;
    parts.detailsRow.hidden = kind !== 'bug';
    parts.send.lastChild.textContent = kind === 'bug' ? 'Send the report' : kind === 'idea' ? 'Send the idea' : 'Send';
  }

  /** Open the window, on an idea, a bug report or a question. */
  function open(k = kind) {
    if (!el) build();
    parts.form.hidden = false;
    parts.done.hidden = true;
    parts.error.hidden = true;
    if (!parts.email.value && account?.signedIn) parts.email.value = account.email || '';
    setKind(k);
    el.hidden = false;
    requestAnimationFrame(() => el.classList.add('show'));
    // Not on touch screens: the keyboard would cover the choices before they're seen.
    if (!matchMedia('(pointer: coarse)').matches) setTimeout(() => parts.message.focus(), 60);
  }
  function hide() {
    if (!el) return;
    el.classList.remove('show');
    setTimeout(() => (el.hidden = true), 180);
  }

  function mailtoFallback(message, extra) {
    const K = KINDS.find((x) => x.id === kind);
    const subject = `Hueloop: ${K.label.replace(/^(Share|Report|Ask) (an? )?/, '')}`;
    const body = `${message}${extra ? `\n\n---\n${extra}` : ''}`;
    location.href = `mailto:${PRO.supportEmail}?subject=${encodeURIComponent(subject)}&body=${encodeURIComponent(body.slice(0, 1800))}`;
  }

  async function send() {
    if (sending) return;
    const message = parts.message.value.trim();
    const email = parts.email.value.trim();
    const fail = (msg) => {
      parts.error.textContent = msg;
      parts.error.hidden = false;
    };
    parts.error.hidden = true;
    if (message.length < 3) {
      fail('Please write a few words first.');
      parts.message.focus();
      return;
    }
    if (email && !/^[^\s@]+@[^\s@]+\.[^\s@]{2,}$/.test(email)) {
      fail('That email address doesn’t look right.');
      parts.email.focus();
      return;
    }
    const extra = kind === 'bug' && parts.withDetails.checked ? details() : '';
    sending = true;
    parts.send.disabled = true;
    parts.send.lastChild.textContent = 'Sending…';
    let res = null;
    let data = null;
    try {
      res = await fetch('/api/feedback', {
        method: 'POST',
        headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify({ kind, message, email, details: extra, app, website: parts.honey.value }),
      });
      data = await res.json().catch(() => null);
    } catch {
      /* offline, or no server: email instead */
    }
    sending = false;
    parts.send.disabled = false;
    setKind(kind);
    if (data?.ok) {
      parts.message.value = '';
      parts.form.hidden = true;
      parts.done.hidden = false;
      parts.doneText.textContent = email
        ? `We got your ${kind === 'bug' ? 'report' : kind === 'idea' ? 'idea' : 'message'}, and we’ll reply to ${email} if there’s anything to ask.`
        : `We got your ${kind === 'bug' ? 'report' : kind === 'idea' ? 'idea' : 'message'}. Add your email next time if you’d like an answer.`;
      return;
    }
    if (res && res.status >= 400 && res.status < 500 && data?.error) {
      fail(data.error);
      return;
    }
    // Messages aren't set up on this server (or it failed): the email app, with the message in it.
    toast('Opening your email app with the message…');
    mailtoFallback(message, extra);
  }

  return { open };
}
