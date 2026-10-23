// "Made with Hueloop": after an export, the studio and Layouts ask (now and then, and only people
// who are signed in) whether to add a picture of it to the showcase on hueloop.app. Nothing is sent
// without a tap on Share and the box ticked; nothing is shown until it is approved (hueloop.app/stats).
// The server side is functions/api/showcase.

import { h, toast } from './ui/dom.js';
import { track } from './track.js';

const OFF = 'hueloop:showcase-off'; // "Don't ask again"
const LATER = 'hueloop:showcase-later'; // when "Not now" was last tapped
const CREDIT = 'hueloop:showcase-credit';
const QUIET_DAYS = 3;
let askedThisVisit = false;

const store = {
  get: (k) => {
    try {
      return localStorage.getItem(k);
    } catch {
      return null;
    }
  },
  set: (k, v) => {
    try {
      localStorage.setItem(k, v);
    } catch {
      /* not kept */
    }
  },
};

/** Whether to ask after this export: signed in, not turned off, at most once a visit, quiet after "Not now". */
function shouldAsk(account) {
  if (askedThisVisit || !account?.enabled || !account.signedIn || store.get(OFF)) return false;
  const later = Number(store.get(LATER)) || 0;
  return Date.now() - later > QUIET_DAYS * 864e5;
}

/** A canvas or picture as a JPEG of at most `max` px on its long side. */
export async function smallPicture(src, max = 960) {
  let img = src;
  if (src instanceof Blob) img = await createImageBitmap(src);
  const W = img.width;
  const H = img.height;
  const k = Math.min(1, max / Math.max(W, H));
  const c = document.createElement('canvas');
  c.width = Math.round(W * k);
  c.height = Math.round(H * k);
  c.getContext('2d').drawImage(img, 0, 0, c.width, c.height);
  img.close?.();
  return { data: c.toDataURL('image/jpeg', 0.86), w: c.width, h: c.height };
}

let styled = false;
function addStyles() {
  if (styled) return;
  styled = true;
  document.head.append(h('style', {}, `
.sc-card { position: fixed; right: 18px; bottom: 18px; z-index: 900; width: min(340px, calc(100vw - 24px)); padding: 16px; border-radius: 18px;
  background: rgba(16, 15, 24, 0.94); color: #f2f1f7; box-shadow: 0 0 0 1px rgba(255, 255, 255, 0.1), 0 24px 60px rgba(0, 0, 0, 0.55);
  font: 14px/1.45 Inter, ui-sans-serif, system-ui, -apple-system, "Segoe UI", sans-serif; -webkit-backdrop-filter: blur(18px); backdrop-filter: blur(18px);
  animation: sc-in 0.35s cubic-bezier(0.2, 0.8, 0.2, 1); }
@keyframes sc-in { from { opacity: 0; transform: translateY(12px); } }
.sc-card h3 { margin: 0 0 4px; font: 700 16px/1.25 Outfit, Inter, sans-serif; letter-spacing: -0.01em; }
.sc-card p { margin: 0 0 12px; color: #b9b6c8; font-size: 13px; }
.sc-card .sc-pic { display: block; width: 100%; max-height: 180px; object-fit: contain; margin-bottom: 12px; border-radius: 10px; background: #000; }
.sc-card input[type=text] { box-sizing: border-box; width: 100%; height: 36px; padding: 0 10px; margin-bottom: 10px; border: 1px solid rgba(255, 255, 255, 0.14);
  border-radius: 9px; background: rgba(255, 255, 255, 0.06); color: inherit; font: inherit; }
.sc-card label.sc-ok { display: flex; gap: 8px; align-items: flex-start; margin-bottom: 12px; color: #d4d1e0; font-size: 12.5px; cursor: pointer; }
.sc-card label.sc-ok input { margin-top: 2px; accent-color: #a78bfa; }
.sc-card .sc-row { display: flex; gap: 8px; }
.sc-card button { height: 36px; padding: 0 14px; border: 0; border-radius: 999px; font: 600 13.5px Inter, sans-serif; cursor: pointer; }
.sc-card .sc-share { flex: 1; background: linear-gradient(135deg, #8b6cff, #c85cf0 55%, #ff5ea8); color: #fff; }
.sc-card .sc-share:disabled { opacity: 0.45; cursor: default; }
.sc-card .sc-later { background: rgba(255, 255, 255, 0.08); color: #f2f1f7; }
.sc-card .sc-never { display: block; margin: 10px auto 0; height: auto; padding: 0; background: none; color: #8f8c9c; font-size: 12px; font-weight: 500; text-decoration: underline; }
.sc-card .sc-x { position: absolute; top: 8px; right: 8px; width: 28px; height: 28px; padding: 0; background: none; color: #8f8c9c; font-size: 18px; }
@media (max-width: 600px) { .sc-card { right: 12px; left: 12px; width: auto; bottom: calc(12px + env(safe-area-inset-bottom)); } }
`));
}

/**
 * After a saved export, maybe ask to share it. `picture()` makes the picture to send (only called
 * once the card shows): a canvas, an ImageBitmap or a Blob.
 */
export async function offerShowcase({ account, app, preset = '', name = '', picture }) {
  if (!shouldAsk(account)) return;
  askedThisVisit = true;
  let pic;
  try {
    pic = await smallPicture(await picture());
  } catch (e) {
    console.warn('No picture for the showcase', e);
    return;
  }
  addStyles();
  document.querySelector('.sc-card')?.remove();
  const credit = h('input', { type: 'text', maxlength: '40', placeholder: 'Name or @handle to credit (optional)', value: store.get(CREDIT) || '' });
  const ok = h('input', { type: 'checkbox' });
  const share = h('button', { type: 'button', class: 'sc-share', disabled: true }, 'Share it');
  const close = () => card.remove();
  const later = () => {
    store.set(LATER, String(Date.now()));
    close();
  };
  ok.addEventListener('change', () => (share.disabled = !ok.checked));
  share.addEventListener('click', async () => {
    share.disabled = true;
    share.textContent = 'Sending…';
    store.set(CREDIT, credit.value.trim());
    try {
      const res = await fetch('/api/showcase', {
        method: 'POST',
        credentials: 'same-origin',
        headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify({ image: pic.data, w: pic.w, h: pic.h, app, preset, name, credit: credit.value.trim(), consent: true }),
      });
      const data = await res.json().catch(() => ({}));
      if (!res.ok || !data.ok) throw new Error(data.error || 'It couldn’t be sent.');
      track('showcase_shared');
      close();
      toast('Thanks! We’ll take a look, and it may appear on hueloop.app soon.', { ms: 4500 });
    } catch (e) {
      share.disabled = false;
      share.textContent = 'Share it';
      toast(e.message, { error: true });
    }
  });
  const card = h('div', { class: 'sc-card', role: 'dialog', 'aria-label': 'Share in the Hueloop showcase' },
    h('button', { type: 'button', class: 'sc-x', 'aria-label': 'Close', onclick: later }, '×'),
    h('h3', {}, 'Show it in the Hueloop showcase?'),
    h('p', {}, 'Share a picture of what you made. We look at each one, and the best appear on hueloop.app.'),
    h('img', { class: 'sc-pic', src: pic.data, alt: '' }),
    credit,
    h('label', { class: 'sc-ok' }, ok, h('span', {}, 'I made this, and Hueloop may show this picture on hueloop.app with the name above.')),
    h('div', { class: 'sc-row' }, share, h('button', { type: 'button', class: 'sc-later', onclick: later }, 'Not now')),
    h('button', { type: 'button', class: 'sc-never', onclick: () => {
      store.set(OFF, '1');
      close();
    } }, 'Don’t ask again'));
  document.body.append(card);
  track('showcase_asked');
}
