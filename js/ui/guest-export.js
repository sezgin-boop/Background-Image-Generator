// Exporting without an account: anyone can export at once (account.js counts a guest's exports in
// the browser), and the file carries a small "Made with hueloop.app" mark. Right after a guest's
// download, a card offers what a free account adds: no mark, and the design kept. The email is
// asked for once people have the file in hand, not before.
//
//   offerSignIn({ account, app })   // after a guest's export is saved
//   PRO_ADDS                        // what Pro adds, in a line (the export windows show it)

import { h, icon } from './dom.js';
import { track } from '../track.js';

export const PRO_ADDS = 'Pro: 4K and 60 fps video, 8K pictures, unlimited exports, every preset, no mark.';

const LATER = 'hueloop:guest-ask-later';
const LATER_MS = 2 * 24 * 3600e3;
let card = null;
let shownThisVisit = 0;

const later = () => {
  try {
    return Date.now() - Number(localStorage.getItem(LATER) || 0) < LATER_MS;
  } catch {
    return false;
  }
};

/** After a guest's download: "Remove the mark: sign in free". At most twice a visit; "Not now" waits two days. */
export function offerSignIn({ account, app = 'studio' }) {
  if (!account?.guest || card || shownThisVisit >= 2 || later()) return;
  shownThisVisit++;
  track('guest_ask_show');
  const close = () => {
    if (!card) return;
    const el = card;
    card = null;
    el.classList.remove('show');
    setTimeout(() => el.remove(), 300);
  };
  card = h('aside', { class: 'news-ask guest-ask', role: 'dialog', 'aria-label': 'Remove the mark' },
    h('button', {
      type: 'button', class: 'icon-btn news-ask-x', title: 'Not now', 'aria-label': 'Not now',
      onclick: () => {
        try {
          localStorage.setItem(LATER, String(Date.now()));
        } catch {
          /* private mode */
        }
        close();
      },
    }, icon('close', 14)),
    h('span', { class: 'news-ask-icon' }, icon('check', 18)),
    h('div', { class: 'news-ask-text' },
      h('b', null, 'Saved. Want it without the mark?'),
      h('span', null, `Sign in with your email, free and with no password: your exports have no “Made with hueloop.app” mark, and your designs are kept on every device.`)),
    h('div', { class: 'news-ask-row' },
      h('button', {
        type: 'button', class: 'btn primary',
        onclick: async () => {
          track('guest_ask_signin');
          close();
          await account.requestSignIn?.(app === 'layouts' ? 'Sign in free and your Layouts exports have no mark.' : 'Sign in free and your exports have no mark. Export again to get it clean.');
        },
      }, 'Remove the mark, free'),
      h('button', { type: 'button', class: 'btn', onclick: close }, 'Not now')));
  document.body.append(card);
  requestAnimationFrame(() => card?.classList.add('show'));
}
