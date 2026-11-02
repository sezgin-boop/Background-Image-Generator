// The first-visit tour: a small card next to the presets (above the tools on phones) asks new
// people whether they want a quick look around. The tour then lights up one part of the Studio at a
// time (presets, colors, effects, texture, keyframes, export) with a short note next to it. Once it
// is taken or skipped it never asks again; "Take the tour" runs it any time.

import { h, icon } from './dom.js';

const KEY = 'hueloop:tour'; // 'done' | 'skipped' | number of times the card was shown
const MAX_INVITES = 2; // ignored (page left without choosing): asked once more, then never

const read = () => {
  try {
    return localStorage.getItem(KEY);
  } catch {
    return 'done';
  }
};
const write = (v) => {
  try {
    localStorage.setItem(KEY, v);
  } catch {
    /* storage unavailable */
  }
};

const wait = (ms) => new Promise((r) => setTimeout(r, ms));
const isPhone = () => document.body.classList.contains('ph');

/**
 * `desktopSteps()` / `phoneSteps()`: [{ target: () => Element, title, text, prepare?: async () => {} }].
 * `onEnd()`: tidy up after the tour (back to the presets).
 */
export function createTour({ desktopSteps, phoneSteps, onEnd = () => {} }) {
  let card = null;
  let layer = null;
  let steps = [];
  let at = 0;

  // ---------------------------------------------------------------- the invite
  function closeCard() {
    if (!card) return;
    const c = card;
    card = null;
    c.classList.remove('in');
    setTimeout(() => c.remove(), 260);
    removeEventListener('resize', placeCard);
  }
  function placeCard() {
    if (!card) return;
    card.classList.toggle('phone', isPhone());
    if (isPhone()) {
      const bottom = document.getElementById('ph-bottom');
      const b = bottom ? window.innerHeight - bottom.getBoundingClientRect().top : 120;
      Object.assign(card.style, { left: '12px', right: '12px', top: '', bottom: `${b + 12}px` });
      return;
    }
    // Next to the presets panel, pointing at it.
    const panel = document.getElementById('panel-left');
    const r = panel?.getBoundingClientRect();
    if (!r || r.width < 10) {
      Object.assign(card.style, { left: '24px', right: '', top: '', bottom: '24px' });
      return;
    }
    Object.assign(card.style, { left: `${r.right + 14}px`, right: '', top: `${Math.max(70, r.top + 64)}px`, bottom: '' });
  }

  /** Ask a first-time visitor, once (or twice if they leave without choosing). */
  function maybeInvite() {
    const v = read();
    if (v === 'done' || v === 'skipped' || (Number(v) || 0) >= MAX_INVITES) return;
    // Not over a window (sign-in, Pro, a shared design's notice): try again a little later.
    if (document.querySelector('dialog[open], .modal.open, .modal-backdrop:not([hidden]), .hl-app-steps, .hl-app-banner')) {
      setTimeout(maybeInvite, 4000);
      return;
    }
    write(String((Number(v) || 0) + 1));
    invite();
  }

  function invite() {
    if (card || layer) return;
    const skip = () => {
      write('skipped');
      closeCard();
    };
    card = h('div', { class: 'tour-card', role: 'dialog', 'aria-label': 'Take a quick tour' },
      h('button', { type: 'button', class: 'tour-x', 'aria-label': 'Skip the tour', onclick: skip }, icon('close', 14)),
      h('span', { class: 'tour-badge tone-violet' }, icon('sparkles', 20)),
      h('div', { class: 'tour-card-text' },
        h('b', null, 'New here? Take a quick tour'),
        h('span', null, 'See presets, colors, effects, textures and keyframes. It takes a minute.')),
      h('div', { class: 'tour-card-btns' },
        h('button', { type: 'button', class: 'tour-go', onclick: () => { closeCard(); start(); } }, icon('play', 14), 'Start the tour'),
        h('button', { type: 'button', class: 'tour-skip', onclick: skip }, 'Skip')));
    document.body.append(card);
    placeCard();
    addEventListener('resize', placeCard);
    requestAnimationFrame(() => requestAnimationFrame(() => card?.classList.add('in')));
  }

  // ---------------------------------------------------------------- the tour
  const spot = h('div', { class: 'tour-spot' });
  const count = h('span', { class: 'tour-count' });
  const title = h('b', { class: 'tour-title' });
  const text = h('p', { class: 'tour-text' });
  const back = h('button', { type: 'button', class: 'tour-back', onclick: () => go(at - 1) }, 'Back');
  const next = h('button', { type: 'button', class: 'tour-next', onclick: () => go(at + 1) });
  const tip = h('div', { class: 'tour-tip', role: 'dialog', 'aria-live': 'polite' },
    h('div', { class: 'tour-tip-top' }, count, h('button', { type: 'button', class: 'tour-end', onclick: () => end(true) }, 'Skip tour')),
    title, text,
    h('div', { class: 'tour-tip-btns' }, back, next));

  const onKey = (e) => {
    if (e.key === 'Escape') end(true);
    else if (e.key === 'ArrowRight' || e.key === 'Enter') go(at + 1);
    else if (e.key === 'ArrowLeft') go(at - 1);
    else return;
    e.preventDefault();
    e.stopPropagation();
  };

  async function start() {
    closeCard();
    if (layer) return;
    steps = (isPhone() ? phoneSteps : desktopSteps)();
    layer = h('div', { class: 'tour-layer' }, spot, tip);
    // The page stays as it is under the tour: clicks land on the layer, not the Studio.
    layer.addEventListener('pointerdown', (e) => e.target === layer && e.preventDefault());
    document.body.append(layer);
    addEventListener('keydown', onKey, true);
    addEventListener('resize', place);
    requestAnimationFrame(() => layer?.classList.add('in'));
    go(0);
  }

  let goId = 0;
  async function go(i) {
    if (!layer) return;
    if (i >= steps.length) {
      end(false);
      return;
    }
    at = Math.max(0, i);
    const id = ++goId;
    const st = steps[at];
    tip.classList.add('moving');
    await st.prepare?.();
    await wait(st.prepare ? 420 : 60);
    if (id !== goId || !layer) return;
    count.textContent = `${at + 1} of ${steps.length}`;
    title.textContent = st.title;
    text.textContent = st.text;
    back.hidden = at === 0;
    next.textContent = at === steps.length - 1 ? 'Done' : 'Next';
    place();
    tip.classList.remove('moving');
    next.focus({ preventScroll: true });
  }

  function place() {
    if (!layer) return;
    const st = steps[at];
    const el = st?.target();
    const vw = window.innerWidth;
    const vh = window.innerHeight;
    const pad = 6;
    let r = el?.getBoundingClientRect();
    if (!r || r.width < 2) r = { left: vw / 2 - 1, top: vh / 2 - 1, right: vw / 2 + 1, bottom: vh / 2 + 1, width: 2, height: 2 };
    // Only what is on screen is lit up.
    const L = Math.max(8, r.left - pad);
    const T = Math.max(8, r.top - pad);
    const R = Math.min(vw - 8, r.right + pad);
    const B = Math.min(vh - 8, r.bottom + pad);
    Object.assign(spot.style, { left: `${L}px`, top: `${T}px`, width: `${Math.max(0, R - L)}px`, height: `${Math.max(0, B - T)}px` });

    // The note goes beside it when there is room, else above or below.
    const tw = Math.min(330, vw - 24);
    tip.style.width = `${tw}px`;
    const th = tip.offsetHeight || 180;
    let x;
    let y;
    if (!isPhone() && vw - R >= tw + 28) {
      x = R + 16;
      y = Math.min(Math.max(12, T), vh - th - 12);
    } else if (!isPhone() && L >= tw + 28) {
      x = L - 16 - tw;
      y = Math.min(Math.max(12, T), vh - th - 12);
    } else {
      x = Math.min(Math.max(12, (L + R) / 2 - tw / 2), vw - tw - 12);
      y = T - th - 14 >= 12 ? T - th - 14 : Math.min(B + 14, vh - th - 12);
      if (isPhone()) x = (vw - tw) / 2;
    }
    Object.assign(tip.style, { left: `${x}px`, top: `${y}px` });
  }

  function end(skipped) {
    if (!layer) return;
    const l = layer;
    layer = null;
    goId++;
    write(skipped ? 'skipped' : 'done');
    l.classList.remove('in');
    setTimeout(() => l.remove(), 260);
    removeEventListener('keydown', onKey, true);
    removeEventListener('resize', place);
    onEnd(skipped);
  }

  return { maybeInvite, start, invite, get running() { return !!layer; } };
}
