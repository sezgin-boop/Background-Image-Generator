// What's New window: every release, newest first, with a colored tile per change, live thumbnails
// of the presets it added and a "Try it" button that takes you straight to the feature.

import { h, icon, newBadge } from './dom.js';
import { RELEASES, LATEST, formatDate, hasUnseen, markSeen } from '../whats-new.js';

const idle = (fn) => (window.requestIdleCallback ? window.requestIdleCallback(fn, { timeout: 400 }) : setTimeout(fn, 30));

/**
 * run(action) performs an item's "try" action. thumb(presetId) returns a data URL (or '') and
 * name(presetId) its display name. buttons: the elements that open the window (they get the dot).
 */
export function createWhatsNew({ run, thumb, name, buttons = [], onContact = null, theme = null }) {
  const closeBtn = h('button', { type: 'button', class: 'icon-btn wn-close', 'aria-label': 'Close' }, icon('close', 16));
  const body = h('div', { class: 'wn-body' });
  const dialog = h('div', { class: 'modal wn-modal', role: 'dialog', 'aria-modal': 'true', 'aria-labelledby': 'wn-title' },
    h('header', { class: 'wn-hero' },
      h('span', { class: 'wn-orb o1' }), h('span', { class: 'wn-orb o2' }), h('span', { class: 'wn-orb o3' }),
      h('div', { class: 'wn-hero-text' },
        h('span', { class: 'wn-kicker' }, icon('sparkles', 13), 'Changelog'),
        h('h2', { id: 'wn-title' }, 'What’s new'),
        h('p', null, 'Everything we’ve added to Hueloop, newest first. Try any of it in one click.')),
      closeBtn),
    body,
    // Ideas and bug reports: the way to tell us, on phones too (they have no side rail).
    // The theme too (phones have no rail to keep it in).
    theme ? h('div', { class: 'wn-foot wn-theme' }, icon('contrast', 15), h('span', null, 'Theme'), theme) : null,
    onContact ? h('footer', { class: 'wn-foot' }, icon('comment', 15), h('span', null, 'Have an idea, or found a bug? Tell us.'),
      h('button', { type: 'button', class: 'btn small', onclick: () => {
        close();
        onContact();
      } }, 'Contact us')) : null);
  const backdrop = h('div', { class: 'modal-backdrop wn-backdrop', hidden: true }, dialog);
  document.body.append(backdrop);

  let built = false;
  const pending = [];
  function build() {
    built = true;
    for (const r of RELEASES) {
      const latest = r.id === LATEST;
      const items = r.items.map((it, i) => {
        const strip = it.presets?.length
          ? h('div', { class: 'wn-thumbs' }, it.presets.map((id) => {
            const img = h('img', { alt: '', width: 96, height: 60, decoding: 'async' });
            pending.push({ img, id });
            return h('button', { type: 'button', class: 'wn-thumb', title: `Open ${name(id)}`, onclick: () => go({ type: 'preset', id }) },
              img, h('span', null, name(id)));
          }))
          : null;
        return h('article', { class: `wn-item tone-${it.tone || 'violet'}`, style: { '--i': String(i) } },
          h('span', { class: 'wn-icon' }, icon(it.icon || 'sparkles', 18)),
          h('div', { class: 'wn-item-body' },
            h('h4', null, it.title, latest ? newBadge('mini') : null),
            h('p', null, it.text),
            strip,
            it.try ? h('button', { type: 'button', class: 'btn small wn-try', onclick: () => go(it.try) }, it.try.label, icon('next', 12)) : null));
      });
      body.append(h('section', { class: `wn-release${latest ? ' latest' : ''}` },
        h('div', { class: 'wn-rail' }, h('span', { class: 'wn-dot' })),
        h('div', { class: 'wn-release-main' },
          h('div', { class: 'wn-meta' },
            h('time', { datetime: r.date }, formatDate(r.date)),
            latest ? h('span', { class: 'wn-latest' }, 'Latest') : null),
          h('h3', null, r.title),
          r.summary ? h('p', { class: 'wn-summary' }, r.summary) : null,
          h('div', { class: 'wn-items' }, items))));
    }
  }
  // Thumbnails are drawn one at a time while the window is open, so opening it stays instant.
  function drawThumbs() {
    const next = pending.shift();
    if (!next || backdrop.hidden) return;
    Promise.resolve(thumb(next.id))
      .then((src) => {
        if (src) next.img.src = src;
      })
      .catch(() => {})
      .finally(() => idle(drawThumbs));
  }

  function syncDots() {
    const unseen = hasUnseen();
    buttons.forEach((b) => b.classList.toggle('has-news', unseen));
  }
  let lastFocus = null;
  function open() {
    if (!built) build();
    lastFocus = document.activeElement;
    document.body.append(backdrop);
    backdrop.hidden = false;
    requestAnimationFrame(() => backdrop.classList.add('show'));
    body.scrollTop = 0;
    markSeen();
    syncDots();
    idle(drawThumbs);
    closeBtn.focus({ preventScroll: true });
  }
  function close() {
    if (backdrop.hidden) return;
    backdrop.classList.remove('show');
    backdrop.hidden = true;
    lastFocus?.focus?.({ preventScroll: true });
  }
  function go(action) {
    close();
    run(action);
  }
  closeBtn.addEventListener('click', close);
  backdrop.addEventListener('pointerdown', (e) => e.target === backdrop && close());
  document.addEventListener('keydown', (e) => {
    if (e.key === 'Escape' && !backdrop.hidden) {
      e.stopPropagation();
      close();
    }
  }, true);
  buttons.forEach((b) => b.addEventListener('click', () => (backdrop.hidden ? open() : close())));
  syncDots();
  return { open, close, get isOpen() { return !backdrop.hidden; } };
}
