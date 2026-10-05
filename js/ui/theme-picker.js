// Choosing the theme: three buttons (Dark, Light, Auto) to put in a window or menu, and a button
// for the side rail that opens them in a small popover.

import { h, icon } from './dom.js';
import { themeChoice, currentTheme, setTheme, onThemeChange } from '../theme.js';

const CHOICES = [
  ['dark', 'moon', 'Dark'],
  ['light', 'sun', 'Light'],
  ['auto', 'contrast', 'Auto'],
];

/** The three buttons, kept in step with the theme. */
export function themePicker() {
  const btns = CHOICES.map(([value, ic, label]) => h('button', {
    type: 'button', class: 'theme-opt', role: 'radio', 'data-value': value,
    title: value === 'auto' ? 'The same as your device' : `${label} theme`,
    onclick: () => setTheme(value),
  }, icon(ic, 15), h('span', null, label)));
  const el = h('div', { class: 'theme-seg', role: 'radiogroup', 'aria-label': 'Theme' }, ...btns);
  const sync = () => btns.forEach((b) => b.setAttribute('aria-checked', String(b.dataset.value === themeChoice())));
  sync();
  onThemeChange(sync);
  return el;
}

/**
 * A button that shows the theme in use (a moon or a sun) and opens the picker next to it. `label`:
 * the word under the icon (the side rails' big buttons), none for a small one. `extra`: a function
 * that may return more to show under the picker (its dispose(), if any, runs when it closes).
 */
export function themeButton({ className = 'rail-btn', label = '', extra = null } = {}) {
  const ic = h('span', { class: 'theme-ic' });
  const btn = h('button', {
    type: 'button', class: `${className} theme-btn`, title: 'Theme: dark or light', 'aria-label': 'Theme', 'aria-haspopup': 'dialog', 'aria-expanded': 'false',
  }, ic, label ? h('span', { class: 'rail-label' }, label) : null);
  const show = () => ic.replaceChildren(icon(currentTheme() === 'light' ? 'sun' : 'moon', label ? 20 : 17));
  show();
  onThemeChange(show);

  let pop = null;
  let more = null;
  const close = () => {
    if (!pop) return;
    more?.dispose?.();
    more = null;
    pop.remove();
    pop = null;
    btn.setAttribute('aria-expanded', 'false');
    removeEventListener('pointerdown', outside, true);
    removeEventListener('keydown', onKey);
  };
  const outside = (e) => !pop?.contains(e.target) && !btn.contains(e.target) && close();
  const onKey = (e) => e.key === 'Escape' && close();
  btn.addEventListener('click', () => {
    if (pop) return close();
    pop = h('div', { class: 'theme-pop glass', role: 'dialog', 'aria-label': 'Theme' },
      h('div', { class: 'theme-pop-title' }, 'Theme'),
      themePicker(),
      h('p', { class: 'theme-pop-note' }, 'Only Hueloop’s own look changes: your designs stay as they are.'));
    more = extra?.() || null;
    if (more) pop.append(more);
    document.body.append(pop);
    // Beside the button: to its right in a side rail, above it in a bar along the bottom.
    const r = btn.getBoundingClientRect();
    const pw = pop.offsetWidth;
    const ph = pop.offsetHeight;
    const right = r.right + 10 + pw <= innerWidth - 8;
    const x = right ? r.right + 10 : Math.min(Math.max(8, r.left + r.width / 2 - pw / 2), innerWidth - pw - 8);
    const y = right ? Math.min(Math.max(8, r.top + r.height / 2 - ph / 2), innerHeight - ph - 8) : Math.max(8, r.top - ph - 10);
    pop.style.left = `${x}px`;
    pop.style.top = `${y}px`;
    btn.setAttribute('aria-expanded', 'true');
    addEventListener('pointerdown', outside, true);
    addEventListener('keydown', onKey);
  });
  return btn;
}
