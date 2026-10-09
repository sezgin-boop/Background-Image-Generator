// Layouts on phones (up to 760px wide), like the Studio on phones: a slim top bar (format, undo,
// redo, play, a ⋯ menu and Export), the tools at the bottom as icons with their names, and shorter
// sheets so the page stays big. Everything else the top bar had on a computer is in the ⋯ menu.
// The look is in css/layouts-phone.css; this adds the menu.

import { h, icon } from '../ui/dom.js';

const PHONE = '(max-width: 760px)';

export function createLayoutsPhone() {
  const mq = window.matchMedia(PHONE);
  const $ = (id) => document.getElementById(id);
  const click = (id) => $(id)?.click();
  const railBtn = (sel) => document.querySelector(`#rail ${sel}`);

  const menu = h('div', { class: 'ph-menu lph-menu', hidden: true, role: 'menu' });
  const moreBtn = h('button', {
    type: 'button', class: 'icon-btn lph-more', 'aria-label': 'More', 'aria-haspopup': 'menu', 'aria-expanded': 'false',
    onclick: (e) => {
      e.stopPropagation();
      toggle();
    },
  }, icon('more', 18));

  const FEATURED = [
    ['image', 'Edit a photo or video', 'Film looks, light', 'tone-amber', () => { location.href = '/edit'; }],
    ['palette', 'Background studio', 'Make your own', 'tone-violet', () => { location.href = '/studio'; }],
  ];
  const MENU = [
    ['folder', 'Your layouts', 'tone-blue', () => click('open-layouts')],
    ['plus', 'New layout', 'tone-mint', () => click('new-layout')],
    ['phone', 'Preview on a phone', 'tone-blue', () => click('preview')],
    ['sparkles', 'Hueloop Pro', 'tone-violet', () => click('pro')],
    ['user', 'Account', 'tone-mono', () => ($('account') && !$('account').hidden ? click('account') : click('pro'))],
    ['moon', 'Theme: dark or light', 'tone-mono', () => railBtn('.theme-btn')?.click()],
    ['comment', 'Contact us', 'tone-amber', () => railBtn('.rail-contact')?.click()],
  ];
  const pick = (run) => () => {
    toggle(false);
    run();
  };
  menu.append(
    h('div', { class: 'ph-menu-feature' }, FEATURED.map(([ic, label, sub, tone, run]) => h('button', { type: 'button', role: 'menuitem', class: `ph-feature ${tone}`, onclick: pick(run) },
      h('span', { class: 'ph-feature-ic' }, icon(ic, 20)), h('b', null, label), h('span', null, sub)))),
    ...MENU.map(([ic, label, tone, run]) => h('button', { type: 'button', role: 'menuitem', class: 'ph-menu-item', onclick: pick(run) },
      h('span', { class: `ph-menu-ic ${tone}` }, icon(ic, 16)), h('span', null, label))));

  function toggle(open = menu.hidden) {
    menu.hidden = !open;
    moreBtn.setAttribute('aria-expanded', String(open));
  }
  document.addEventListener('pointerdown', (e) => {
    if (!menu.hidden && !menu.contains(e.target) && !moreBtn.contains(e.target)) toggle(false);
  }, true);

  function apply() {
    const on = mq.matches;
    document.body.classList.toggle('lpph', on);
    if (!on) toggle(false);
  }
  // Each panel's title gets a close arrow, as on the Studio's sheets.
  document.querySelectorAll('#panel-views .view-title-row').forEach((row) => row.append(h('button', {
    type: 'button', class: 'lph-close', 'aria-label': 'Close',
    onclick: () => document.querySelector('#rail .rail-btn.active')?.click(),
  }, icon('chevron', 18))));
  $('export')?.before(moreBtn);
  document.body.append(menu);
  mq.addEventListener('change', apply);
  apply();
  return { get active() { return mq.matches; } };
}
