// Hueloop as an app on the home screen (or in the dock or start menu): the service worker that
// makes the site installable and shows a page of its own without a connection, the browser's own
// install prompt where there is one (Android, Chrome, Edge), and the steps to add it on iPhone and
// iPad, where there isn't. A small banner offers it once on phones and tablets; pages can also
// show their own "Get the app" (canInstall, install, onInstallChange).

const BANNER_KEY = 'hueloop:app-banner'; // when the banner was last closed or used (ms)
const VISITS_KEY = 'hueloop:visits'; // visits (browser sessions, not pages), so the banner waits for a second one
const LAST_TOOL_KEY = 'hueloop:last-tool'; // studio or layouts: where /app (the app's start) opens
const BANNER_AGAIN = 30 * 864e5; // a closed banner comes back after 30 days

let deferred = null; // the browser's install prompt, kept until it is used
const listeners = new Set();
const emit = () => listeners.forEach((fn) => fn(canInstall()));

const read = (k) => {
  try {
    return localStorage.getItem(k);
  } catch {
    return null;
  }
};
const write = (k, v) => {
  try {
    localStorage.setItem(k, v);
  } catch {
    /* private mode: fine */
  }
};

/** True when Hueloop was opened as an installed app (not in a browser tab). */
export function standalone() {
  return matchMedia('(display-mode: standalone)').matches || matchMedia('(display-mode: fullscreen)').matches || navigator.standalone === true;
}

/** iPhone and iPad (iPads say they are Macs, but Macs have no touch screen). */
export function isApple() {
  return /iPhone|iPad|iPod/.test(navigator.userAgent) || (navigator.platform === 'MacIntel' && navigator.maxTouchPoints > 1);
}

/** The browser inside Instagram, TikTok, Facebook and the like: it can't add to the home screen. */
const inAppBrowser = () => /Instagram|FBAN|FBAV|FB_IAB|TikTok|musical_ly|BytedanceWebview|Snapchat|Pinterest|Line\//i.test(navigator.userAgent);

/** Whether this browser can add Hueloop as an app now (and it isn't one already). */
export function canInstall() {
  return !standalone() && (!!deferred || isApple());
}

/** Calls fn(canInstall()) when that changes (the prompt arrives, or the app was installed). */
export function onInstallChange(fn) {
  listeners.add(fn);
  return () => listeners.delete(fn);
}

addEventListener('beforeinstallprompt', (e) => {
  e.preventDefault(); // offered by Hueloop's own button and banner instead of the browser's bar
  deferred = e;
  emit();
});
addEventListener('appinstalled', () => {
  deferred = null;
  write(BANNER_KEY, String(Date.now()));
  hideBanner();
  emit();
});

// Not inside another app's window (the Figma plugin's panel): there it would only get in the way.
if ('serviceWorker' in navigator && window.top === window && (location.protocol === 'https:' || location.hostname === 'localhost' || location.hostname === '127.0.0.1')) {
  addEventListener('load', () => navigator.serviceWorker.register('/sw.js').catch(() => {}));
}

/** Remember which tool this is, so the app opens where you were last (see app.html). */
export function rememberTool(tool) {
  write(LAST_TOOL_KEY, tool);
}

/** Install: the browser's prompt where there is one, else how to add it (iPhone and iPad). */
export async function install() {
  if (deferred) {
    const d = deferred;
    deferred = null;
    try {
      await d.prompt();
      await d.userChoice;
    } catch {
      /* already used */
    }
    emit();
    return;
  }
  showSteps();
}

// ---------------------------------------------------------------- looks

const ICON = {
  share: '<path d="M12 15V3"/><path d="m7.5 7.5 4.5-4.5 4.5 4.5"/><path d="M8 10H6a2 2 0 0 0-2 2v7a2 2 0 0 0 2 2h12a2 2 0 0 0 2-2v-7a2 2 0 0 0-2-2h-2"/>',
  add: '<rect x="3.5" y="3.5" width="17" height="17" rx="4"/><path d="M12 8v8M8 12h8"/>',
  dots: '<circle cx="5" cy="12" r="1.6"/><circle cx="12" cy="12" r="1.6"/><circle cx="19" cy="12" r="1.6"/>',
  check: '<path d="m5 12.5 4.5 4.5L19 7.5"/>',
  close: '<path d="M6 6l12 12M18 6 6 18"/>',
};
const svg = (name, size = 20) => `<svg viewBox="0 0 24 24" width="${size}" height="${size}" fill="none" stroke="currentColor" stroke-width="1.8" stroke-linecap="round" stroke-linejoin="round" aria-hidden="true">${ICON[name]}</svg>`;

let styled = false;
function style() {
  if (styled) return;
  styled = true;
  const s = document.createElement('style');
  s.textContent = `
.hl-app-banner { position: fixed; left: 12px; right: 12px; bottom: calc(var(--hl-app-bottom, 12px) + env(safe-area-inset-bottom, 0px)); z-index: 90; display: flex; align-items: center; gap: 12px; max-width: 460px; margin: 0 auto; padding: 10px 10px 10px 12px; border-radius: 18px; background: rgba(22, 22, 28, 0.92); border: 1px solid rgba(255, 255, 255, 0.1); box-shadow: 0 18px 50px rgba(0, 0, 0, 0.5); color: #f4f4f8; font: 500 14px/1.3 ui-sans-serif, system-ui, -apple-system, "Segoe UI", sans-serif; -webkit-backdrop-filter: blur(18px); backdrop-filter: blur(18px); transform: translateY(calc(100% + 40px)); opacity: 0; transition: transform 0.45s cubic-bezier(0.2, 0.9, 0.2, 1), opacity 0.3s; }
.hl-app-banner.in { transform: none; opacity: 1; }
.hl-app-banner img { width: 42px; height: 42px; border-radius: 10px; flex: none; }
.hl-app-banner .t { flex: 1; min-width: 0; }
.hl-app-banner b { display: block; font-weight: 700; font-size: 14.5px; }
.hl-app-banner span { color: #a9a9b8; font-size: 12.5px; }
.hl-app-banner .go { flex: none; border: 0; border-radius: 999px; padding: 9px 16px; background: #f4f4f8; color: #0a0a0d; font-family: inherit; font-weight: 700; font-size: 13.5px; line-height: 1; cursor: pointer; }
.hl-app-banner .x { flex: none; display: grid; place-items: center; width: 32px; height: 32px; border: 0; border-radius: 50%; background: transparent; color: #9a9aa8; cursor: pointer; }
.hl-app-steps { position: fixed; inset: 0; z-index: 1000; display: flex; align-items: flex-end; justify-content: center; padding: 12px; padding-bottom: max(12px, env(safe-area-inset-bottom, 0px)); overscroll-behavior: contain; touch-action: none; background: rgba(4, 4, 8, 0.6); font: 400 15px/1.45 ui-sans-serif, system-ui, -apple-system, "Segoe UI", sans-serif; color: #f4f4f8; opacity: 0; transition: opacity 0.25s; }
.hl-app-steps.in { opacity: 1; }
.hl-app-steps .hl-card { position: relative; flex: none; box-sizing: border-box; width: 100%; max-width: 420px; max-height: calc(100dvh - 24px - env(safe-area-inset-top, 0px)); overflow-y: auto; overscroll-behavior: contain; touch-action: pan-y; scrollbar-width: thin; scrollbar-color: rgba(255, 255, 255, 0.28) transparent; padding: 26px 20px 18px; border-radius: 24px; background: #16161c; border: 1px solid rgba(255, 255, 255, 0.09); box-shadow: 0 30px 80px rgba(0, 0, 0, 0.6); transform: translateY(30px); transition: transform 0.35s cubic-bezier(0.2, 0.9, 0.2, 1); }
.hl-app-steps.in .card { transform: none; }
.hl-app-steps .hl-card::-webkit-scrollbar { width: 6px; }
.hl-app-steps .hl-card::-webkit-scrollbar-thumb { border-radius: 3px; background: rgba(255, 255, 255, 0.28); }
.hl-app-steps .grab { position: absolute; top: 0; left: 0; right: 0; height: 24px; display: grid; place-items: center; cursor: grab; touch-action: none; }
.hl-app-steps .grab::before { content: ''; width: 40px; height: 5px; border-radius: 3px; background: rgba(255, 255, 255, 0.28); }
@media (min-width: 700px) { .hl-app-steps .grab { display: none; } }
@media (min-width: 700px) { .hl-app-steps { align-items: center; } }
.hl-app-steps .head { display: flex; align-items: center; gap: 12px; margin-bottom: 16px; }
.hl-app-steps .head img { width: 48px; height: 48px; border-radius: 12px; }
.hl-app-steps h2 { margin: 0; font-size: 18px; line-height: 1.25; font-weight: 700; }
.hl-app-steps .sub { margin: 2px 0 0; color: #a9a9b8; font-size: 13.5px; }
.hl-app-steps ol { list-style: none; margin: 0; padding: 0; display: grid; gap: 10px; }
.hl-app-steps li { display: flex; align-items: center; gap: 12px; padding: 10px 12px; border-radius: 14px; background: rgba(255, 255, 255, 0.05); }
.hl-app-steps li i { flex: none; display: grid; place-items: center; width: 36px; height: 36px; border-radius: 10px; background: rgba(255, 255, 255, 0.08); color: #6aa8ff; font-style: normal; }
.hl-app-steps li em { font-style: normal; font-weight: 700; }
.hl-app-steps .note { margin: 12px 2px 0; color: #a9a9b8; font-size: 13px; }
.hl-app-steps .warn { margin: 0 0 12px; padding: 10px 12px; border-radius: 12px; background: rgba(255, 196, 0, 0.12); color: #ffd86b; font-size: 13.5px; }
.hl-app-steps .ok { width: 100%; margin-top: 16px; border: 0; border-radius: 14px; padding: 13px; background: #f4f4f8; color: #0a0a0d; font-family: inherit; font-weight: 700; font-size: 15px; line-height: 1; cursor: pointer; }
@media (prefers-reduced-motion: reduce) { .hl-app-banner, .hl-app-steps, .hl-app-steps .hl-card { transition: none; } }
`;
  document.head.append(s);
}

function el(html) {
  const t = document.createElement('template');
  t.innerHTML = html.trim();
  return t.content.firstElementChild;
}

/** How to add Hueloop on iPhone and iPad (Safari, and the other browsers there, share the steps). */
function showSteps() {
  style();
  const ipad = /iPad/.test(navigator.userAgent) || (navigator.maxTouchPoints > 1 && !/iPhone|iPod/.test(navigator.userAgent));
  const wrap = el(`
<div class="hl-app-steps" role="dialog" aria-modal="true" aria-labelledby="hl-app-steps-title">
  <div class="hl-card">
    <div class="grab" aria-hidden="true"></div>
    <div class="head"><img src="/icons/icon-192.png" alt=""><div><h2 id="hl-app-steps-title">Add Hueloop to your Home Screen</h2><p class="sub">It opens full screen, like any app.</p></div></div>
    ${inAppBrowser() ? '<p class="warn">First open <b>hueloop.app</b> in Safari: tap the ••• menu here and choose <b>Open in browser</b>.</p>' : ''}
    <ol>
      <li><i>${svg('share')}</i><span>Tap <em>Share</em> ${ipad ? 'at the top of Safari' : 'in Safari'} (or <em>•••</em>, then <em>Share</em>).</span></li>
      <li><i>${svg('add')}</i><span>Choose <em>Add to Home Screen</em>.</span></li>
      <li><i>${svg('check')}</i><span>Tap <em>Add</em>. Hueloop is on your Home Screen.</span></li>
    </ol>
    <p class="note">Your designs and layouts stay on this ${ipad ? 'iPad' : 'iPhone'}. Sign in once in the app to bring your account and Pro.</p>
    <button class="ok" type="button">Got it</button>
  </div>
</div>`);
  // While it is open the page behind stays put (a swipe scrolls the card, never the page).
  // (iPhones ignore overflow: hidden on the page, so it is pinned where it is and put back after.)
  const body = document.body;
  const y = window.scrollY;
  const before = body.getAttribute('style') || '';
  Object.assign(body.style, { position: 'fixed', top: `-${y}px`, left: '0', right: '0', width: '100%' });
  let closed = false;
  const close = () => {
    if (closed) return;
    closed = true;
    wrap.classList.remove('in');
    setTimeout(() => wrap.remove(), 260);
    if (before) body.setAttribute('style', before);
    else body.removeAttribute('style');
    window.scrollTo(0, y);
    removeEventListener('keydown', onKey);
  };
  // Pull the bar at the top down to close it, like a sheet.
  const card = wrap.querySelector(".hl-card");
  const grab = wrap.querySelector('.grab');
  grab.addEventListener('pointerdown', (e) => {
    const y0 = e.clientY;
    grab.setPointerCapture(e.pointerId);
    card.style.transition = 'none';
    const move = (ev) => { card.style.transform = `translateY(${Math.max(0, ev.clientY - y0)}px)`; };
    const up = (ev) => {
      grab.removeEventListener('pointermove', move);
      grab.removeEventListener('pointerup', up);
      grab.removeEventListener('pointercancel', up);
      card.style.transition = '';
      if (ev.clientY - y0 > 80) close();
      else card.style.transform = '';
    };
    grab.addEventListener('pointermove', move);
    grab.addEventListener('pointerup', up);
    grab.addEventListener('pointercancel', up);
  });
  const onKey = (e) => e.key === 'Escape' && close();
  wrap.addEventListener('click', (e) => e.target === wrap && close());
  wrap.querySelector('.ok').addEventListener('click', close);
  addEventListener('keydown', onKey);
  document.body.append(wrap);
  requestAnimationFrame(() => wrap.classList.add('in'));
  wrap.querySelector('.ok').focus({ preventScroll: true });
}

let banner = null;
function hideBanner() {
  if (!banner) return;
  const b = banner;
  banner = null;
  b.classList.remove('in');
  setTimeout(() => b.remove(), 450);
}

/**
 * Offer the app once in a while on phones and tablets: from the second visit (another day or
 * session, not the next page of this one), a few seconds in, and not again for 30 days once
 * closed. Never with another card on screen (the studio's tour). `bottom`: the room to leave under
 * it (CSS length, above the safe area), for a page with a bar at the bottom.
 */
export function offerBanner({ bottom = '12px', delay = 4000 } = {}) {
  let visits = Number(read(VISITS_KEY)) || 0;
  let counted = false;
  try {
    counted = !!sessionStorage.getItem(VISITS_KEY);
    sessionStorage.setItem(VISITS_KEY, '1');
  } catch {
    /* no session storage: count the page */
  }
  if (!counted) write(VISITS_KEY, String(++visits));
  if (standalone() || !matchMedia('(pointer: coarse)').matches) return;
  const show = () => {
    if (banner || !canInstall() || visits < 2) return;
    if (Date.now() - (Number(read(BANNER_KEY)) || 0) < BANNER_AGAIN) return;
    if (document.querySelector('dialog[open], .modal-backdrop:not([hidden]), .hl-app-steps, .tour-card, .tour-layer')) return; // not over a window or the tour
    style();
    banner = el(`
<div class="hl-app-banner" role="region" aria-label="Get the Hueloop app">
  <img src="/icons/icon-192.png" alt="">
  <div class="t"><b>Get the Hueloop app</b><span>Full screen, one tap away.</span></div>
  <button class="go" type="button">${isApple() ? 'Add' : 'Install'}</button>
  <button class="x" type="button" aria-label="Not now">${svg('close', 18)}</button>
</div>`);
    banner.style.setProperty('--hl-app-bottom', bottom);
    const done = () => {
      write(BANNER_KEY, String(Date.now()));
      hideBanner();
    };
    banner.querySelector('.go').addEventListener('click', () => {
      done();
      install();
    });
    banner.querySelector('.x').addEventListener('click', done);
    document.body.append(banner);
    requestAnimationFrame(() => requestAnimationFrame(() => banner?.classList.add('in')));
  };
  // The browser's prompt can arrive after the page has loaded: try then too.
  setTimeout(() => {
    show();
    onInstallChange(() => show());
  }, delay);
}
