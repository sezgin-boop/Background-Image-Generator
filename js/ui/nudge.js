// The pop-up card: one small card that slides up in a corner to tell someone what they'd like to
// know, picked for them from what they're doing. At most one a page view, never over a dialog,
// gone for days once closed:
//   trend    while the GTA 6 style collection is new (COAST in js/presets.js): the game is out, here
//            are backgrounds for edits about it. First of all, once; the others follow on later pages.
//   newyear  while the New Year collection is (NEWYEAR in js/presets.js): fireworks and countdowns.
//   holiday  while the Holiday glow drop is on: its backgrounds and a countdown to when they go.
//   deal     while a Pro deal is on (js/deal.js: a listed code Lemon Squeezy has published), to
//            someone who isn't Pro: everyone during a sale (Black Friday), else those who showed
//            interest: tried a Pro preset, ran out of free exports, or came back. The words follow
//            the reason.
//   more     on the home page, to someone scrolling through it: there are hundreds more.
// It comes on the home page once they've scrolled a third of the way or after half a minute (after 8
// seconds during a sale), and in the studio after 40 seconds (20 during a sale, or a few seconds
// after a signal, such as trying a Pro preset), not on a phone-sized studio. What's shown, opened and closed is counted (track: nudge_show_<kind>…).
//
//   const nudge = createNudge({ where: 'home' | 'studio', isPro, open: { newyear, trend, holiday, deal, more } });
//   nudgeSignal('pro-preset', { name })    from anywhere (also remembered for the next visit)

import { SCENE_PRESETS, HOLIDAY, holidayOn, COAST, coastTrendOn, NEWYEAR, newYearOn } from '../presets.js';
import { dealOn, loadDeal, timeLeft, copyCode } from '../deal.js';
import { staticThumb } from '../preset-thumbs.js';
import { track } from '../track.js';
import { loadNudge, saveNudge, nudgeListeners, nudgeSignal } from '../nudge-signal.js';

const DAY = 864e5;
// How long a closed card stays away, and the least time between two showings of the same card.
const REST = { newyear: 3 * DAY, trend: 5 * DAY, holiday: 4 * DAY, deal: 3 * DAY, more: 14 * DAY };
const GAP = DAY;
const load = loadNudge;
const save = saveNudge;
const listeners = nudgeListeners;
export { nudgeSignal };

const CSS = `
.hl-nudge { position: fixed; left: 18px; bottom: 18px; z-index: 950; width: min(360px, calc(100vw - 24px)); padding: 14px; border-radius: 18px;
  color: #f5f3ef; font: 400 14px/1.45 Inter, ui-sans-serif, system-ui, sans-serif; background: rgba(16, 15, 22, 0.86);
  box-shadow: inset 0 0 0 1px rgba(255, 255, 255, 0.12), 0 24px 60px rgba(0, 0, 0, 0.45); backdrop-filter: blur(18px) saturate(1.3);
  -webkit-backdrop-filter: blur(18px) saturate(1.3); opacity: 0; transform: translateY(16px) scale(0.98); transition: opacity 0.35s ease, transform 0.45s cubic-bezier(0.2, 0.9, 0.25, 1.15); }
.hl-nudge.in { opacity: 1; transform: none; }
.hl-nudge.in.aside { opacity: 0; transform: translateY(16px) scale(0.98); pointer-events: none; visibility: hidden; transition: opacity 0.3s ease, transform 0.3s ease, visibility 0s 0.3s; }
.hl-nudge-x { position: absolute; top: 8px; right: 8px; width: 28px; height: 28px; border: 0; border-radius: 50%; background: rgba(255, 255, 255, 0.08); color: inherit; cursor: pointer; font-size: 16px; line-height: 28px; }
.hl-nudge-x:hover { background: rgba(255, 255, 255, 0.16); }
.hl-nudge-pics { display: grid; grid-template-columns: repeat(3, 1fr); gap: 6px; margin: 0 34px 12px 0; }
.hl-nudge-pics img { width: 100%; aspect-ratio: 16 / 10; object-fit: cover; border-radius: 9px; background: #000; box-shadow: inset 0 0 0 1px rgba(255, 255, 255, 0.1); }
.hl-nudge-kicker { display: inline-flex; align-items: center; gap: 7px; font: 600 11.5px/1 Inter, sans-serif; letter-spacing: 0.06em; text-transform: uppercase; color: #ffd28a; }
.hl-nudge-kicker i { width: 7px; height: 7px; border-radius: 50%; background: currentColor; box-shadow: 0 0 10px currentColor; }
.hl-nudge b.hl-nudge-title { display: block; margin: 6px 34px 4px 0; font: 700 18px/1.2 Outfit, ui-sans-serif, sans-serif; letter-spacing: -0.01em; }
.hl-nudge p { margin: 0; color: rgba(245, 243, 239, 0.75); }
.hl-nudge-foot { display: flex; align-items: center; justify-content: space-between; gap: 10px; margin-top: 12px; }
.hl-nudge-clock { font: 600 12.5px/1.2 ui-monospace, 'SF Mono', Menlo, monospace; color: rgba(245, 243, 239, 0.7); font-variant-numeric: tabular-nums; }
.hl-nudge-clock b { color: #fff; font-weight: 700; }
.hl-nudge-go { flex: none; display: inline-flex; align-items: center; height: 36px; padding: 0 16px; border: 0; border-radius: 999px; cursor: pointer; text-decoration: none;
  font: 700 14px/1 Inter, sans-serif; color: #fff; background: linear-gradient(135deg, #7c5cff 0%, #c55cf0 50%, #ff5e8a 100%); box-shadow: 0 8px 22px rgba(197, 92, 240, 0.35); }
.hl-nudge-go:hover { filter: brightness(1.08); }
.hl-nudge-code { display: inline-flex; align-items: center; gap: 10px; margin-top: 10px; padding: 6px 6px 6px 10px; border-radius: 9px; border: 1px dashed rgba(255, 255, 255, 0.4); background: rgba(255, 255, 255, 0.04);
  color: inherit; cursor: pointer; font: 700 13px/1.2 ui-monospace, Menlo, monospace; letter-spacing: 0.06em; }
.hl-nudge-code span { padding: 4px 8px; border-radius: 6px; background: rgba(255, 255, 255, 0.12); font: 700 11.5px/1 Inter, sans-serif; letter-spacing: 0; }
.hl-nudge-code:hover span, .hl-nudge-code.copied span { background: rgba(255, 255, 255, 0.22); }
.hl-nudge-how { display: block; margin-top: 6px; color: rgba(245, 243, 239, 0.6); font-size: 12px; }
/* A sale (Black Friday): wine-dark glass with a warm rim, the offer in gold, a pulsing dot. */
.hl-nudge.sale { background: radial-gradient(120% 90% at 100% 0%, rgba(150, 20, 40, 0.5), rgba(20, 8, 12, 0) 60%), rgba(12, 6, 9, 0.92);
  box-shadow: inset 0 0 0 1px rgba(255, 196, 140, 0.28), 0 24px 70px rgba(0, 0, 0, 0.5), 0 0 60px rgba(255, 77, 109, 0.12); }
.hl-nudge.sale .hl-nudge-kicker { color: #ffd28a; }
.hl-nudge.sale .hl-nudge-kicker i { background: #ff4d6d; box-shadow: 0 0 12px #ff4d6d; animation: hl-pulse 1.6s ease-in-out infinite; }
@keyframes hl-pulse { 50% { opacity: 0.35; } }
.hl-nudge.sale b.hl-nudge-title { font-size: 26px; font-weight: 900; letter-spacing: -0.03em; background: linear-gradient(100deg, #fff4dc, #ffd28a 40%, #ff8a6b 75%, #ff4d8d);
  -webkit-background-clip: text; background-clip: text; color: transparent; }
.hl-nudge.sale .hl-nudge-go { color: #170a06; background: linear-gradient(100deg, #fff1d6, #ffd28a 45%, #ff9a7a); box-shadow: 0 8px 24px rgba(255, 150, 100, 0.35); }
.hl-nudge.sale .hl-nudge-code { border-color: rgba(255, 210, 138, 0.55); color: #ffe2b0; }
.hl-nudge.sale .hl-nudge-code span { color: #170a06; background: linear-gradient(100deg, #fff1d6, #ffd28a); }
/* The trend card (GTA 6 style): a sunset, pink into orange. */
.hl-nudge.trend { background: radial-gradient(130% 100% at 100% 0%, rgba(255, 61, 154, 0.38), rgba(26, 10, 51, 0) 62%), radial-gradient(120% 90% at 0% 100%, rgba(255, 154, 60, 0.22), rgba(26, 10, 51, 0) 60%), rgba(20, 8, 38, 0.94);
  box-shadow: inset 0 0 0 1px rgba(255, 122, 184, 0.34), 0 24px 70px rgba(0, 0, 0, 0.5), 0 0 60px rgba(255, 61, 154, 0.16); }
.hl-nudge.trend .hl-nudge-kicker { color: #ffb347; }
.hl-nudge.trend .hl-nudge-kicker i { background: #ff3d9a; box-shadow: 0 0 12px #ff3d9a; animation: hl-pulse 1.6s ease-in-out infinite; }
.hl-nudge.trend b.hl-nudge-title { font-size: 24px; font-weight: 900; letter-spacing: -0.03em; background: linear-gradient(100deg, #fff0b8, #ffb347 35%, #ff5a8a 70%, #c06bff);
  -webkit-background-clip: text; background-clip: text; color: transparent; }
.hl-nudge.trend .hl-nudge-go { color: #1a0a33; background: linear-gradient(100deg, #ffe08a, #ff9a3c 45%, #ff5a8a); box-shadow: 0 8px 24px rgba(255, 90, 138, 0.4); }
.hl-nudge-fine { display: block; margin-top: 8px; color: rgba(245, 243, 239, 0.5); font-size: 11px; }
@media (max-width: 600px) { .hl-nudge { left: 12px; right: 12px; bottom: 12px; width: auto; } }
@media (prefers-reduced-motion: reduce) { .hl-nudge { transition: opacity 0.2s ease; transform: none; } }
`;

const pics = (ids) => ids.map((id) => SCENE_PRESETS.find((p) => p.id === id)).filter(Boolean).map((p) => staticThumb(p)).filter(Boolean);

export function createNudge({ where, isPro = () => false, open = {} }) {
  let shown = false;
  let card = null;
  let tick = 0;
  const v0 = load();
  // A visit is a day with a page of Hueloop open: "came back" is a second one.
  const today = new Date().toISOString().slice(0, 10);
  if (v0.lastDay !== today) save({ ...v0, lastDay: today, visits: (v0.visits || 0) + 1 });

  const rested = (v, kind) => Date.now() - (v.closed?.[kind] || 0) > REST[kind] && Date.now() - (v.seen?.[kind] || 0) > GAP;

  /** The card for this person now, or null. */
  function pick() {
    const v = load();
    const deal = dealOn();
    const interest = v.interest && Date.now() - v.interest.at < 14 * DAY ? v.interest : null;
    if (newYearOn() && rested(v, 'newyear')) {
      const n = SCENE_PRESETS.filter((p) => p.tags?.includes(NEWYEAR.id)).length;
      return { kind: 'newyear', kicker: 'New Year pack', title: 'Fireworks for midnight',
        text: `${n} moving backgrounds: golden fireworks, a city at midnight, champagne, and a live countdown to New Year. Free to try, in any colors.`,
        go: 'See them', pics: pics(['ny-golden-willows', 'ny-hello-year', 'ny-city-midnight']) };
    }
    if (coastTrendOn() && rested(v, 'trend')) {
      const n = SCENE_PRESETS.filter((p) => p.tags?.includes(COAST.id)).length;
      // The reader's own day: "out" from the game's day where they are.
      const d = new Date();
      const day = `${d.getFullYear()}-${String(d.getMonth() + 1).padStart(2, '0')}-${String(d.getDate()).padStart(2, '0')}`;
      return { kind: 'trend', trend: true, kicker: day >= COAST.out ? 'GTA 6 is out' : 'GTA 6 is almost here', title: 'Backgrounds for your GTA\u00a06 edits',
        text: `${n} new animated backgrounds in that sunset-coast look: palms on a huge low sun, a neon skyline, pink clouds. Free to try, in any colors.`,
        fine: 'Made by Hueloop. Not affiliated with Rockstar Games.', go: 'See them', pics: pics(['coast-twin-palms', 'coast-neon-skyline', 'coast-ocean-drive']) };
    }
    if (deal && !isPro() && rested(v, 'deal') && (deal.everyone || interest || (v.visits || 0) >= 2)) {
      const off = `${deal.percent}% off`;
      const text = interest?.kind === 'pro-preset' && interest.name
        ? `You tried ${interest.name}, a Pro look. Unlock it and every Pro preset for ${off}.`
        : interest?.kind === 'limit'
          ? `Out of free exports? With Pro they’re unlimited, in 4K, with no watermark. ${deal.name}: ${off}.`
          : (v.visits || 0) >= 2
            ? `Welcome back. ${deal.name}: Pro is ${off}, with unlimited exports, 4K video and every Pro preset.`
            : `Unlimited exports, 4K video at 60 fps, 8K images and every Pro preset, with no watermark. Monthly or Lifetime.`;
      const looks = deal.everyone ? ['chrome-ribbons', 'deep-spotlight', 'crimson-wave'] : ['hol-window-lights', 'hol-golden-candles', 'hol-snow-globe'];
      return { kind: 'deal', sale: !!deal.everyone, kicker: deal.name, title: `${off} Hueloop Pro`, text, code: deal.code, ends: deal.ends, go: `Get ${off}`, pics: pics(looks) };
    }
    if (holidayOn() && rested(v, 'holiday')) {
      const n = SCENE_PRESETS.filter((p) => p.tags?.includes(HOLIDAY.id)).length;
      return { kind: 'holiday', kicker: 'Limited holiday drop', title: `${HOLIDAY.label} is here`, text: `${n} holiday backgrounds: fairy lights through glass, velvet pine, champagne, candlelight. Free to try, here until January 6.`, ends: HOLIDAY.ends, go: 'See them', pics: pics(['hol-window-lights', 'hol-velvet-pine', 'hol-dither-bauble']) };
    }
    if (where === 'home' && rested(v, 'more')) {
      const n = Math.floor(SCENE_PRESETS.length / 10) * 10;
      return { kind: 'more', kicker: 'Free to use', title: 'Liked these?', text: `There are ${n}+ more backgrounds in the studio. Change any of them to your colors and download it as a video loop or a wallpaper.`, go: 'Open the studio', pics: pics(['flame-orchid', 'cosmic-rose-planet', 'fluted-blue-peak']) };
    }
    return null;
  }

  function close(kind, how) {
    if (!card) return;
    clearInterval(tick);
    const v = load();
    if (how === 'close') save({ ...v, closed: { ...v.closed, [kind]: Date.now() } });
    track(`nudge_${how}_${kind}`);
    const el = card;
    card = null;
    el.classList.remove('in');
    setTimeout(() => el.remove(), 400);
  }

  async function show() {
    if (shown) return;
    await loadDeal();
    if (shown) return;
    // Never over a window or the studio's tour: try again a little later.
    if (document.querySelector('dialog[open], .modal.open, .backdrop:not([hidden]), .tour-card, .tour-layer')) {
      setTimeout(show, 15000);
      return;
    }
    const n = pick();
    if (!n) return;
    shown = true;
    if (!document.getElementById('hl-nudge-css')) document.head.append(Object.assign(document.createElement('style'), { id: 'hl-nudge-css', textContent: CSS }));
    const el = document.createElement('aside');
    el.className = `hl-nudge${n.sale ? ' sale' : ''}${n.trend ? ' trend' : ''}`;
    el.setAttribute('aria-label', n.title);
    const esc = (s) => String(s).replace(/[&<>"]/g, (c) => ({ '&': '&amp;', '<': '&lt;', '>': '&gt;', '"': '&quot;' })[c]);
    el.innerHTML = `<button type="button" class="hl-nudge-x" aria-label="Close">×</button>
      ${n.pics.length === 3 ? `<div class="hl-nudge-pics">${n.pics.map((src) => `<img src="${esc(src)}" alt="">`).join('')}</div>` : ''}
      <span class="hl-nudge-kicker"><i></i>${esc(n.kicker)}</span>
      <b class="hl-nudge-title">${esc(n.title)}</b>
      <p>${esc(n.text)}</p>
      ${n.fine ? `<small class="hl-nudge-fine">${esc(n.fine)}</small>` : ''}
      ${n.code ? `<button type="button" class="hl-nudge-code" title="Copy the code, then enter it at checkout">${esc(n.code)}<span data-copy-label>Copy code</span></button><small class="hl-nudge-how">Enter it at checkout.</small>` : ''}
      <div class="hl-nudge-foot"><span class="hl-nudge-clock">${n.ends ? `Ends in <b></b>` : ''}</span><button type="button" class="hl-nudge-go">${esc(n.go)}</button></div>`;
    const clock = el.querySelector('.hl-nudge-clock b');
    const update = () => {
      if (clock) clock.textContent = timeLeft(n.ends);
    };
    update();
    if (clock) tick = setInterval(update, 1000);
    el.querySelector('.hl-nudge-x').addEventListener('click', () => close(n.kind, 'close'));
    el.querySelector('.hl-nudge-code')?.addEventListener('click', (e) => {
      copyCode(n.code, e.currentTarget);
      track('deal_copy');
    });
    el.querySelector('.hl-nudge-go').addEventListener('click', () => {
      close(n.kind, 'open');
      open[n.kind]?.();
    });
    document.body.append(el);
    card = el;
    // It steps aside while the plans are on screen: it would lie right over one of them.
    const plans = where === 'home' && document.querySelector('#pricing .plans');
    if (plans && 'IntersectionObserver' in window) {
      new IntersectionObserver((l, io) => {
        if (card !== el) return io.disconnect();
        el.classList.toggle('aside', l[l.length - 1].isIntersecting);
      }).observe(plans);
    }
    requestAnimationFrame(() => requestAnimationFrame(() => el.classList.add('in')));
    const v = load();
    save({ ...v, seen: { ...v.seen, [n.kind]: Date.now() } });
    track(`nudge_show_${n.kind}`);
  }

  // When it comes.
  const later = (ms) => setTimeout(show, ms);
  if (where === 'home') {
    const onScroll = () => {
      const deep = scrollY / Math.max(1, document.documentElement.scrollHeight - innerHeight);
      if (deep > 0.33) {
        removeEventListener('scroll', onScroll);
        later(600);
      }
    };
    addEventListener('scroll', onScroll, { passive: true });
    later(30000);
    // The trend card comes soon, while it's new to them.
    if (coastTrendOn() && rested(load(), 'trend')) later(5000);
    // During a sale it comes sooner.
    loadDeal().then((d) => d?.everyone && !isPro() && later(8000));
  } else if (innerWidth >= 760) {
    later(40000);
    if (coastTrendOn() && rested(load(), 'trend')) later(12000);
    loadDeal().then((d) => d?.everyone && !isPro() && later(20000));
    // A signal (a Pro preset tried, the free exports run out) brings the deal sooner.
    listeners.add(() => dealOn() && !isPro() && later(4000));
  }
  return { show, signal: nudgeSignal };
}
