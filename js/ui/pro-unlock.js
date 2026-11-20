// The unlock window: what someone on the free plan sees when they pick something that is part
// of Pro (a Stylize style in Edit, a background in the studio). It shows the thing itself, big:
// for a style, their own picture with a bar to drag between before and after. Then what Pro
// gives and what it costs, and two ways on: Go Pro, or try it first. It is made to look like
// something worth having: a light that travels its border, streaks of light in its corners.
//
//   const unlock = createUnlock({ pro });
//   unlock.open({ name, tags, text, title, before, after, picture, perks, reason, tryLabel, onTry });

import { h, icon } from './dom.js';
import { PRO } from '../config.js';
import { dealOn } from '../deal.js';
import { track } from '../track.js';

const STAR = 'M0-10C1-2 2-1 10 0 2 1 1 2 0 10-1 2-2 1-10 0-2-1-1-2 0-10Z';
const star = (cls) => {
  const svg = document.createElementNS('http://www.w3.org/2000/svg', 'svg');
  svg.setAttribute('viewBox', '-10 -10 20 20');
  svg.setAttribute('class', `unlock-star ${cls}`);
  const p = document.createElementNS('http://www.w3.org/2000/svg', 'path');
  p.setAttribute('d', STAR);
  svg.append(p);
  return svg;
};
/** Light for a part of the window: soft glows, thin streaks across its corners, a few stars. */
const lights = (cls, parts) => h('div', { class: `unlock-fx ${cls}`, 'aria-hidden': 'true' }, parts.map((c) => (c.startsWith('t') ? star(c) : h('i', { class: c.startsWith('g') ? `unlock-glow ${c}` : c.startsWith('b') ? `unlock-beam ${c}` : `unlock-streak ${c}` }))));

export function createUnlock({ pro }) {
  let back = null;
  let lastFocus = null;
  let onKey = null;

  function close() {
    if (!back) return;
    const el = back;
    back = null;
    document.removeEventListener('keydown', onKey, true);
    el.classList.remove('show');
    setTimeout(() => el.remove(), 220);
    lastFocus?.focus?.();
  }

  /** The picture with a bar to drag: `before` on its left, `after` on its right. */
  function split(before, after) {
    const top = h('div', { class: 'unlock-before' }, before);
    const bar = h('div', { class: 'unlock-bar', role: 'slider', tabindex: '0', 'aria-label': 'Drag to compare before and after', 'aria-valuemin': '0', 'aria-valuemax': '100' }, h('span', { class: 'unlock-knob' }, icon('reverse', 15)));
    const el = h('div', { class: 'unlock-split' }, after, top, bar, h('span', { class: 'unlock-tag before' }, 'Before'), h('span', { class: 'unlock-tag after' }, 'After'));
    let x = 0.5;
    const set = (v, smooth = false) => {
      x = Math.max(0.02, Math.min(0.98, v));
      el.classList.toggle('glide', smooth);
      el.style.setProperty('--x', `${(x * 100).toFixed(2)}%`);
      bar.setAttribute('aria-valuenow', String(Math.round(x * 100)));
    };
    const at = (e) => {
      const r = el.getBoundingClientRect();
      return (e.clientX - r.left) / Math.max(1, r.width);
    };
    el.addEventListener('pointerdown', (e) => {
      e.preventDefault();
      el.setPointerCapture(e.pointerId);
      set(at(e));
      const move = (ev) => set(at(ev));
      const up = () => {
        el.removeEventListener('pointermove', move);
        el.removeEventListener('pointerup', up);
        el.removeEventListener('pointercancel', up);
      };
      el.addEventListener('pointermove', move);
      el.addEventListener('pointerup', up);
      el.addEventListener('pointercancel', up);
    });
    bar.addEventListener('keydown', (e) => {
      if (e.key === 'ArrowLeft') set(x - 0.05);
      if (e.key === 'ArrowRight') set(x + 0.05);
    });
    // It opens on the picture as it was, then sweeps to show the style.
    set(0.92);
    setTimeout(() => back && set(0.42, true), 320);
    return el;
  }

  function open({ name, tags = [], text = '', title = '', before = null, after = null, picture = null, perks = [], reason = '', tryLabel = 'Try it first', tryNote = '', onTry = null, kind = 'style' }) {
    close();
    lastFocus = document.activeElement;
    const goPro = (from) => {
      track(`unlock_go_${kind}${from ? `_${from}` : ''}`);
      close();
      pro.upgrade(reason || `“${name}” is part of Pro.`);
    };
    const view = h('div', { class: 'unlock-view' },
      before && after ? split(before, after) : h('div', { class: 'unlock-single' }, picture),
      h('i', { class: 'unlock-sheen', 'aria-hidden': 'true' }),
      h('div', { class: 'unlock-cap' }, h('b', null, name), tags.length ? h('span', null, tags.join(' · ')) : null));
    const deal = dealOn();
    // The two ways to pay, each a button that goes on to the checkout window.
    const plan = (label, price, per, tag, cls) => h('button', { type: 'button', class: `unlock-plan ${cls}`, onclick: () => goPro(cls) },
      h('span', { class: 'unlock-plan-label' }, label, tag ? h('em', null, tag) : null),
      h('span', { class: 'unlock-plan-price' }, h('b', null, price), h('small', null, per)));
    const plans = h('div', { class: 'unlock-plans' },
      plan('Monthly', PRO.priceMonthly, '/ month', '', 'monthly'),
      plan('Lifetime', PRO.priceLifetime, 'once', 'Pay once', 'lifetime'));
    const go = h('button', { type: 'button', class: 'unlock-go', onclick: () => goPro('') }, icon('sparkles', 17), h('span', null, 'Go Pro'), h('i', { class: 'unlock-go-sheen', 'aria-hidden': 'true' }));
    const tryBtn = onTry ? h('button', { type: 'button', class: 'unlock-try', onclick: () => {
      track(`unlock_try_${kind}`);
      close();
      onTry();
    } }, h('span', null, tryLabel)) : null;
    // The name stands out in the title.
    const heading = title || `Unlock ${name}`;
    const at = heading.indexOf(name);
    const titleEl = h('h2', { class: 'unlock-title' }, at < 0 ? heading : [heading.slice(0, at), h('em', null, name), heading.slice(at + name.length)]);
    const info = h('div', { class: 'unlock-info' },
      lights('info', ['g1', 'g2', 'b1', 'b2', 's1', 's2', 's3', 's4', 't1', 't2', 't3']),
      h('button', { type: 'button', class: 'icon-btn unlock-x', 'aria-label': 'Close', onclick: () => close() }, icon('close', 16)),
      h('span', { class: 'unlock-chip' }, icon('sparkles', 12), 'Hueloop Pro'),
      titleEl,
      text ? h('p', { class: 'unlock-text' }, text) : null,
      plans,
      deal ? h('p', { class: 'unlock-deal' }, `${deal.name}: ${deal.percent}% off with the code ${deal.code}`) : null,
      h('ul', { class: 'unlock-perks' }, perks.map((p) => h('li', null, h('i', null, icon('check', 11)), h('span', null, p)))),
      h('div', { class: `unlock-actions${tryBtn ? '' : ' one'}` }, go, tryBtn),
      tryNote ? h('p', { class: 'unlock-note' }, tryNote) : null);
    const dlg = h('div', { class: 'unlock', role: 'dialog', 'aria-modal': 'true', 'aria-label': heading }, view, info, h('i', { class: 'unlock-edge', 'aria-hidden': 'true' }));
    back = h('div', { class: 'unlock-back', onclick: (e) => e.target === back && close() }, lights('room', ['b1', 'b2', 's1', 's2', 's3', 's4']), dlg);
    document.body.append(back);
    requestAnimationFrame(() => back?.classList.add('show'));
    onKey = (e) => {
      if (e.key === 'Escape') {
        e.stopPropagation();
        close();
      }
    };
    document.addEventListener('keydown', onKey, true);
    go.focus({ preventScroll: true });
    track(`unlock_show_${kind}`);
  }

  return {
    open,
    close,
    get isOpen() {
      return !!back;
    },
  };
}
