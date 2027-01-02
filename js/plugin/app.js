// Hueloop for Figma: the plugin's panel. Pick a background (a preset, a color look or one of your
// saved designs), remix it, and fill the selected frames and shapes with it at their own size, or
// add it as a new frame. The free and Pro plans work as on the site: sign in for 3 free
// backgrounds a day, Pro for unlimited ones at up to 4× (Figma keeps pictures up to 4096 pixels).
// Each layer remembers its design, so selecting it again lets you change it.
//
// The same page is the Hueloop panel in After Effects (hueloop.app/ae, <body data-app="ae">): there
// the background goes into a comp as a looping layer instead (js/plugin/ae.js).

import '../ui/no-zoom.js';
import { Renderer } from '../renderer.js';
import { renderFrame } from '../frame.js';
import { SCENE_PRESETS, PRESET_CATEGORIES, NEW_PRESETS } from '../presets.js';
import { groupArt } from '../ui/group-art.js';
import { hydrate, clone, encodeShare, decodeShare } from '../state.js';
import { remix } from '../remix.js';
import { PALETTES, PALETTE_GROUPS, applyPalette } from '../palettes.js';
import { palettesFromColor } from '../color-match.js';
import { staticThumb } from '../preset-thumbs.js';
import { exportImage, renderPixels } from '../export.js';
import { createPro, PRO_PRESETS, proContent, FREE_IMAGE_SCALE, FREE_IMAGE_SIDE, FREE_EXPORTS_DAY, FREE_EXPORTS_MONTH } from '../pro.js';
import { createProDialog } from '../ui/pro-dialog.js';
import { createAccount, useSessionToken } from '../account.js';
import { createAccountDialog } from '../ui/account-dialog.js';
import { createFavorites } from '../favorites.js';
import { h, icon, toast, downloadBlob, slug } from '../ui/dom.js';
import { createBridge } from './bridge.js';
import { createAETarget, PPRO } from './ae.js';
import { createAsk } from './ask.js';
import { paintCustomize } from './customize.js';
import { track, trackPreset } from '../track.js';

/** The After Effects panel's page (ae.html), rather than Figma's. */
const FOR_AE = document.body.dataset.app === 'ae';

// Counted for the site's stats (js/track.js).
track(FOR_AE ? (PPRO ? 'view_ppro' : 'view_ae') : 'view_plugin');

const $ = (id) => document.getElementById(id);
const TOKEN_KEY = 'hueloop:plugin:session';
const LAST_KEY = 'hueloop:plugin:last';
/** Figma keeps pictures up to 4096 pixels a side. */
const HOST_MAX = 4096;
/** Layers filled at once. */
const MAX_TARGETS = 12;
const byId = new Map(SCENE_PRESETS.map((p) => [p.id, p]));

/** New-frame sizes, in Figma's pixels. */
const FRAMES = [
  { id: 'desktop', label: 'Desktop', w: 1440, h: 1024 },
  { id: 'laptop', label: 'Laptop', w: 1280, h: 832 },
  { id: 'tablet', label: 'Tablet', w: 834, h: 1194 },
  { id: 'phone', label: 'Phone', w: 393, h: 852 },
  { id: 'slide', label: 'Slide 16:9', w: 1920, h: 1080 },
  { id: 'story', label: 'Story 9:16', w: 1080, h: 1920 },
  { id: 'post', label: 'Post 4:5', w: 1080, h: 1350 },
  { id: 'square', label: 'Square', w: 1080, h: 1080 },
  { id: 'banner', label: 'Banner', w: 1584, h: 396 },
  { id: 'a4', label: 'A4', w: 595, h: 842 },
];

const read = (k) => {
  try {
    return localStorage.getItem(k);
  } catch {
    return null;
  }
};
const write = (k, v) => {
  try {
    if (v) localStorage.setItem(k, v);
    else localStorage.removeItem(k);
  } catch {
    /* storage unavailable */
  }
};

function presetState(p) {
  const s = hydrate(clone(p.state));
  s.name = p.name;
  s.preset = p.id;
  return s;
}

// ---- Scrolling that glides: the wheel's turns are added up and the list moves there a little each
// frame (also what the panel does itself where the Adobe apps' browser doesn't scroll).
const gliding = new WeakMap();
/**
 * Glide `el` by `left`/`top` pixels. `onForeign()` is called (and the glide stops) when something
 * else moves it meanwhile, like the browser's own scrolling.
 */
function glide(el, left, top, onForeign) {
  let g = gliding.get(el);
  if (!g) gliding.set(el, (g = { x: null, y: null }));
  for (const [ax, d] of [['x', left], ['y', top]]) {
    if (!d) continue;
    const key = ax === 'x' ? 'scrollLeft' : 'scrollTop';
    const max = ax === 'x' ? el.scrollWidth - el.clientWidth : el.scrollHeight - el.clientHeight;
    const a = g[ax] || (g[ax] = { to: el[key], set: el[key], next: 0 });
    a.to = Math.max(0, Math.min(max, a.to + d));
    if (a.next) continue;
    const step = () => {
      a.next = 0;
      if (g[ax] !== a) return;
      if (Math.abs(el[key] - a.set) > 2) {
        // Moved by something else: let it.
        g[ax] = null;
        onForeign?.();
        return;
      }
      const r = a.to - el[key];
      const was = el[key];
      if (Math.abs(r) >= 1.5) el[key] += Math.sign(r) * Math.max(1, Math.abs(r) * 0.35);
      if (Math.abs(r) < 1.5 || el[key] === was) {
        if (Math.abs(r) < 1.5) el[key] = a.to;
        g[ax] = null;
        return;
      }
      a.set = el[key];
      a.next = soon(step);
    };
    a.next = soon(step);
  }
}
/** Run `fn` at the next frame, or after 50 ms if frames don't come (a busy or hidden panel). */
function soon(fn) {
  let done = false;
  const run = () => {
    if (done) return;
    done = true;
    fn();
  };
  requestAnimationFrame(run);
  setTimeout(run, 50);
  return 1;
}
/** A wheel event's movement in pixels (some browsers count it in lines or pages). */
const wheelPx = (e) => {
  const k = e.deltaMode === 1 ? 16 : e.deltaMode === 2 ? window.innerHeight : 1;
  return { dx: e.deltaX * k, dy: e.deltaY * k };
};
/**
 * A row of chips wider than the panel: the wheel over it scrolls it sideways, and arrows at its
 * ends move it a page at a time (shown while there is more that way).
 */
function chipRow(chips) {
  const page = (dir) => glide(chips, dir * Math.max(120, chips.clientWidth * 0.7), 0);
  const prev = h('button', { type: 'button', class: 'pl-chips-arrow prev', title: 'More', 'aria-label': 'Scroll the categories left', onclick: () => page(-1) }, h('span', { class: 'pl-chips-dot' }, icon('chevron', 14)));
  const next = h('button', { type: 'button', class: 'pl-chips-arrow next', title: 'More', 'aria-label': 'Scroll the categories right', onclick: () => page(1) }, h('span', { class: 'pl-chips-dot' }, icon('chevron', 14)));
  const sync = () => {
    prev.hidden = chips.scrollLeft <= 1;
    next.hidden = chips.scrollLeft >= chips.scrollWidth - chips.clientWidth - 1;
  };
  chips.addEventListener('scroll', sync, { passive: true });
  chips.addEventListener('wheel', (e) => {
    const { dx, dy } = wheelPx(e);
    const d = Math.abs(dy) > Math.abs(dx) ? dy : dx;
    if (!d) return;
    e.preventDefault();
    glide(chips, d, 0);
  }, { passive: false });
  new ResizeObserver(sync).observe(chips);
  requestAnimationFrame(sync);
  return h('div', { class: 'pl-chips-wrap' }, chips, prev, next);
}

async function main() {
  const bridge = createBridge();
  const inFigma = bridge.host === 'figma' && !FOR_AE;
  const inAE = bridge.host === 'ae' && FOR_AE;
  const inHost = inFigma || inAE;
  document.body.classList.toggle('pl-web', !inHost);
  // After Effects hands over the mouse wheel when its browser doesn't pass it to this page
  // (integrations/after-effects/live/panel.js): scroll what's under the pointer, as the wheel would.
  if (inAE) {
    const scrolls = (el, ax) => {
      const cs = getComputedStyle(el);
      return ax === 'y' ? /(auto|scroll)/.test(cs.overflowY) && el.scrollHeight > el.clientHeight + 1 : /(auto|scroll)/.test(cs.overflowX) && el.scrollWidth > el.clientWidth + 1;
    };
    /** What the wheel at (x, y) scrolls, and by how much: { el, left, top }. */
    const wheelTarget = (x, y, dx, dy) => {
      const ax = Math.abs(dx) > Math.abs(dy) ? 'x' : 'y';
      let el = document.elementFromPoint(x, y);
      // Over the row of categories, the wheel scrolls it sideways (as it does there by itself).
      const row = el?.closest('.pl-chips-wrap')?.querySelector('.pl-chips');
      if (row) return { el: row, left: ax === 'y' ? dy : dx, top: 0 };
      while (el && el !== document.body && el !== document.documentElement && !scrolls(el, ax)) el = el.parentElement;
      return { el: el && el !== document.body && el !== document.documentElement ? el : document.scrollingElement, left: dx, top: dy };
    };
    bridge.on('wheel', ({ x, y, dx, dy }) => {
      const t = wheelTarget(x, y, dx, dy);
      if (t.el) glide(t.el, t.left, t.top);
    });
    // And where the wheel does reach this page but nothing scrolls (it happens in Premiere Pro's
    // browser): the panel scrolls it. Each scroller is watched on its own, and never once and for
    // all: one that didn't move on a turn of the wheel is scrolled by the panel from then on, at
    // once; one the browser turns out to scroll itself (it moves while the panel glides) is left
    // to it again, and checked on each turn. (Listening only: a scroll that does happen isn't held up.)
    const ours = new WeakSet(); // scrollers the panel scrolls itself
    const checking = new WeakMap(); // scroller → the turns while it's being checked: { left, top }
    document.addEventListener('wheel', (e) => {
      if (e.ctrlKey || e.defaultPrevented) return;
      const { dx, dy } = wheelPx(e);
      const t = wheelTarget(e.clientX, e.clientY, dx, dy);
      const el = t.el;
      if (!el || el.closest?.('.pl-chips')) return; // the rows of chips scroll themselves (chipRow)
      if (ours.has(el)) return glide(el, t.left, t.top, () => ours.delete(el));
      const w = checking.get(el);
      if (w) {
        w.left += t.left;
        w.top += t.top;
        return;
      }
      checking.set(el, { left: t.left, top: t.top });
      const before = [el.scrollLeft, el.scrollTop];
      setTimeout(() => {
        const turns = checking.get(el);
        checking.delete(el);
        // Only a scroller that could have moved tells: one at its end stays still either way.
        const room = turns.top ? (turns.top > 0 ? el.scrollTop < el.scrollHeight - el.clientHeight - 1 : el.scrollTop > 0) : true;
        if (el.scrollLeft !== before[0] || el.scrollTop !== before[1] || !room) return;
        ours.add(el);
        glide(el, turns.left, turns.top, () => ours.delete(el));
      }, 200);
    }, { passive: true });
  }
  const hostName = FOR_AE ? (PPRO ? 'for Premiere Pro' : 'for After Effects') : 'for Figma';
  // In After Effects and Premiere Pro, the app's own icon beside its name.
  $('host-label').replaceChildren(...[FOR_AE ? h('img', { class: 'pl-host-icon', src: PPRO ? '/icons/apps/premiere-pro.png' : '/icons/apps/after-effects.png', alt: '' }) : null, inHost ? hostName : `${hostName} · preview`].filter(Boolean));
  if (PPRO) document.title = 'Hueloop for Premiere Pro';

  const body = $('body');
  let tab = 'presets';
  let aeTarget = null; // After Effects: where the background goes (js/plugin/ae.js)

  // ---- What Figma tells us: the selection, and a sign-in kept by the plugin (After Effects: the
  // active comp, and a sign-in kept by the panel).
  let selection = [];
  let hello = null;
  if (inHost) {
    hello = await new Promise((resolve) => {
      bridge.on('hello', resolve);
      // After Effects may be busy for a moment; the comp is sent again anyway.
      setTimeout(() => resolve(null), inAE ? 5000 : 2500);
      bridge.send({ type: 'ready' });
    });
    selection = hello?.selection || [];
    if (inFigma) {
      bridge.on('selection', (m) => {
        selection = m.selection || [];
        syncTarget();
      });
    }
    // Links open in the browser, not inside the panel.
    document.addEventListener('click', (e) => {
      const a = e.target.closest?.('a[href]');
      if (!a || a.target !== '_blank') return;
      e.preventDefault();
      bridge.send({ type: 'open', url: new URL(a.getAttribute('href'), location.href).href });
    }, true);
    // The panel keeps no cookie for hueloop.app: the session is a token, kept by the plugin too
    // (only by the plugin's own code: never by a website that frames this page).
    const token = (bridge.trusted && hello?.token) || read(TOKEN_KEY) || '';
    useSessionToken(token, (t) => {
      write(TOKEN_KEY, t);
      if (bridge.trusted) bridge.send({ type: 'token', token: t });
    });
  }

  // ---- Pro and accounts (the same plans as the site).
  const pro = createPro();
  let accountDialog = null;
  createProDialog({ pro, me: () => accountDialog?.me });
  pro.refresh().catch(() => {});
  const favorites = createFavorites();
  const account = createAccount({ pro, favorites });
  accountDialog = createAccountDialog({ account, pro, button: $('account'), codeOnly: inHost });
  account.onChange(() => {
    pro.linkToAccount = account.signedIn ? (key) => account.linkLicense(key) : null;
    pro.unlinkFromAccount = account.signedIn ? () => account.unlinkLicense() : null;
    pro.accountEmail = account.signedIn ? account.email : '';
    pro.checkPurchase = account.signedIn ? () => account.checkPurchase() : null;
    pro.signInHint = account.enabled && !account.signedIn ? () => account.requestSignIn('Sign in with the email you used to buy Pro, and Pro turns on by itself.') : null;
    syncNote();
    if (tab === 'saved') paintBody();
  });
  account.ready = account.init().catch(() => ({}));
  const isPro = () => !!pro.isPro();
  const proBtn = $('pro');
  proBtn.prepend(icon('sparkles', 15));
  proBtn.addEventListener('click', () => pro.upgrade());
  const syncPro = () => {
    proBtn.classList.toggle('active', isPro());
    proBtn.querySelector('.label').textContent = isPro() ? 'Pro' : 'Go Pro';
    if (aeTarget) aeTarget.sync();
    else syncScale();
    syncNote();
  };
  pro.onChange(syncPro);

  // ---- The design, with a short history (Ctrl+Z steps back through picks and remixes).
  let state = null;
  let base = null; // the design before any color look, for "Original colors"
  const past = [];
  const future = [];
  /** `keepPanel`: the Customize tab made this change, so it stays as it is (a drag goes on). */
  function setDesign(next, { keepBase = false, record = true, keepPanel = false } = {}) {
    if (record && state) {
      past.push({ state, base });
      if (past.length > 40) past.shift();
      future.length = 0;
    }
    state = next;
    if (!keepBase) base = clone(next);
    write(LAST_KEY, state.preset || '');
    $('preview-name').replaceChildren(...[h('span', null, state.name || 'Untitled'), PRO_PRESETS.has(state.preset) ? h('span', { class: 'pro-chip' }, 'PRO') : null].filter(Boolean));
    syncNote();
    syncActive();
    aeTarget?.sync(); // the loop's length is the design's
    if (tab === 'customize' && !keepPanel && body.isConnected) paintBody();
  }
  function step(from, to) {
    if (!from.length) return;
    to.push({ state, base });
    const s = from.pop();
    state = s.state;
    base = s.base;
    setDesign(state, { keepBase: true, record: false });
  }
  const last = byId.get(read(LAST_KEY) || '') || SCENE_PRESETS[0];
  setDesign(presetState(last), { record: false });

  // ---- Live preview, at the shape of what will be filled.
  const canvas = $('canvas');
  let renderer = null;
  try {
    renderer = new Renderer(canvas);
  } catch (e) {
    $('preview').append(h('p', { class: 'pl-nogl' }, 'This browser can’t draw Hueloop backgrounds (WebGL 2 is off).'));
    console.error(e);
  }
  const preview = $('preview');
  let aspect = 16 / 10;
  let size = { width: 320, height: 200 };
  let previewScale = 1; // below 1 when this computer draws the design slowly (see frame)
  function layoutPreview() {
    // The room inside the stage's padding (clientWidth includes it).
    const box = preview.parentElement;
    const pad = parseFloat(getComputedStyle(box).paddingLeft) + parseFloat(getComputedStyle(box).paddingRight);
    const maxW = box.clientWidth - pad - 2;
    // As tall as the panel can spare: smaller in a short panel (which then scrolls), bigger beside
    // the presets in a wide one.
    // (Wide: beside the presets, as tall as the column's width allows, up to most of the panel.)
    const vh = window.innerHeight || 600;
    const fullH = maxW / aspect; // as tall as the panel's width allows
    // The preview never goes below this: a third of the panel's height (at least 150 px), or its full
    // size if that is smaller. (It used to give way to the bar down to a 64 px strip.)
    const floor = Math.min(fullH, Math.max(150, vh * 0.33));
    let maxH = window.innerWidth >= 620 ? Math.max(110, vh * 0.62) : Math.max(floor, Math.min(340, vh * 0.4));
    // Sized by the bar under it: the preview takes the room the bar gives the stage, but never less
    // than the floor (the rest of the stage scrolls instead, with the button kept in reach).
    const capped = stageCap();
    if (capped) maxH = Math.max(floor, capped - (box.scrollHeight - preview.offsetHeight));
    let w = maxW;
    let hh = w / aspect;
    if (hh > maxH) {
      hh = maxH;
      w = hh * aspect;
    }
    preview.style.width = `${Math.round(w)}px`;
    preview.style.height = `${Math.round(hh)}px`;
    const dpr = Math.min(2, window.devicePixelRatio || 1) * previewScale;
    const next = { width: Math.max(2, Math.round(w * dpr)), height: Math.max(2, Math.round(hh * dpr)) };
    // The body grows and shrinks with its content when the whole panel scrolls: only a new size
    // clears the canvas.
    if (next.width === size.width && next.height === size.height && canvas.width === next.width) return;
    size = next;
    canvas.width = size.width;
    canvas.height = size.height;
  }
  new ResizeObserver(layoutPreview).observe(document.body);
  window.addEventListener('resize', layoutPreview);

  // ---- The bar between the preview and the presets (a narrow panel): drag it up to give the
  // presets more room, down to give it back; a click switches between big presets and the usual
  // layout. Remembered. (A wide panel puts them side by side, so it doesn't show there.) A short
  // panel scrolls as one until the bar is used; then it keeps the presets in view like a tall one.
  // The drag follows the mouse over the whole page (no pointer capture: some panels' browsers drop
  // it at once), by pointer or mouse events, whichever the browser sends.
  function stageCap() {
    const stage = preview.parentElement;
    const on = splitOn() && stageH > 0;
    stage.classList.toggle('sized', on);
    document.documentElement.classList.toggle('pl-fixed', on);
    stage.style.height = on ? `${Math.round(stageH)}px` : '';
    return on ? stageH : 0;
  }
  const split = $('split');
  const splitOn = () => !!split && getComputedStyle(split).display !== 'none';
  // (A new key: heights saved before could leave the preview a strip.)
  let stageH = Number(read('hueloop:stageH2')) || 0;
  const stageLimits = () => {
    const top = document.querySelector('.pl-top')?.offsetHeight || 46;
    const tabs = document.querySelector('.pl-tabs')?.offsetHeight || 40;
    // The stage keeps at least the preview at its smallest and the button; the presets keep at least a row.
    const vh = window.innerHeight || 600;
    const min = Math.round(Math.max(150, vh * 0.33) + 90);
    return { min, max: Math.max(min, vh - top - tabs - 70) };
  };
  const setStage = (h, save) => {
    const { min, max } = stageLimits();
    stageH = h ? Math.min(max, Math.max(min, h)) : 0;
    layoutPreview();
    if (save) write('hueloop:stageH2', stageH ? String(Math.round(stageH)) : '');
  };
  if (split) {
    let drag = null;
    let pending = 0;
    const stageNow = () => preview.parentElement.getBoundingClientRect().height;
    const begin = (y) => {
      drag = { y, h: stageNow(), moved: false };
      split.classList.add('dragging');
      document.body.classList.add('pl-resizing');
    };
    const move = (y) => {
      if (!drag) return;
      if (Math.abs(y - drag.y) > 3) drag.moved = true;
      if (!drag.moved) return;
      const h = drag.h + y - drag.y;
      cancelAnimationFrame(pending);
      pending = requestAnimationFrame(() => setStage(h, false));
    };
    const finish = () => {
      if (!drag) return;
      const { moved } = drag;
      drag = null;
      cancelAnimationFrame(pending);
      split.classList.remove('dragging');
      document.body.classList.remove('pl-resizing');
      // A click without a drag: big presets, or back to the usual layout.
      if (!moved) setStage(stageH ? 0 : stageLimits().min, true);
      else setStage(stageH, true);
    };
    split.addEventListener('pointerdown', (e) => {
      if (e.button !== 0 || drag) return;
      e.preventDefault();
      begin(e.clientY);
    });
    split.addEventListener('mousedown', (e) => {
      if (e.button !== 0 || drag) return;
      e.preventDefault();
      begin(e.clientY);
    });
    split.addEventListener('touchstart', (e) => {
      if (drag || !e.touches[0]) return;
      e.preventDefault();
      begin(e.touches[0].clientY);
    }, { passive: false });
    for (const t of ['pointermove', 'mousemove']) window.addEventListener(t, (e) => move(e.clientY));
    window.addEventListener('touchmove', (e) => e.touches[0] && move(e.touches[0].clientY), { passive: true });
    for (const t of ['pointerup', 'mouseup', 'pointercancel', 'touchend', 'touchcancel', 'blur']) window.addEventListener(t, finish);
    document.addEventListener('mouseleave', finish);
    split.addEventListener('dblclick', () => setStage(0, true));
    split.addEventListener('keydown', (e) => {
      const step = e.shiftKey ? 80 : 24;
      if (e.key === 'ArrowUp') setStage(stageNow() - step, true);
      else if (e.key === 'ArrowDown') setStage(stageNow() + step, true);
      else if (e.key === 'Home') setStage(stageLimits().min, true);
      else if (e.key === 'End' || e.key === 'Escape') setStage(0, true);
      else if (e.key === 'Enter' || e.key === ' ') setStage(stageH ? 0 : stageLimits().min, true);
      else return;
      e.preventDefault();
    });
    // A smaller panel than when it was set: keep the presets' row.
    window.addEventListener('resize', () => {
      if (stageH) setStage(stageH, false);
    });
    if (stageH) setStage(stageH, false);
  }
  // ---- The bar beside the preview (a wide panel, where the preview and the presets sit side by
  // side): drag it to make the preview's column wider or narrower. Remembered; a double-click (or
  // Escape) goes back to the usual width.
  const vsplit = $('vsplit');
  const appEl = $('app');
  if (vsplit && appEl) {
    let colW = Number(read('hueloop:colW')) || 0;
    const setCol = (w, save) => {
      const max = Math.max(260, (window.innerWidth || 900) - 300);
      colW = w ? Math.min(max, Math.max(240, w)) : 0;
      appEl.style.setProperty('--pl-col', colW ? `${Math.round(colW)}px` : '');
      layoutPreview();
      if (save) write('hueloop:colW', colW ? String(Math.round(colW)) : '');
    };
    let drag = null;
    let pending = 0;
    const colNow = () => preview.parentElement.getBoundingClientRect().width;
    const begin = (x) => {
      drag = { x, w: colNow() };
      vsplit.classList.add('dragging');
      document.body.classList.add('pl-resizing-x');
    };
    const move = (x) => {
      if (!drag) return;
      cancelAnimationFrame(pending);
      pending = requestAnimationFrame(() => setCol(drag ? drag.w + x - drag.x : colW, false));
    };
    const finish = () => {
      if (!drag) return;
      drag = null;
      cancelAnimationFrame(pending);
      vsplit.classList.remove('dragging');
      document.body.classList.remove('pl-resizing-x');
      setCol(colW, true);
    };
    for (const t of ['pointerdown', 'mousedown']) {
      vsplit.addEventListener(t, (e) => {
        if (e.button !== 0 || drag) return;
        e.preventDefault();
        begin(e.clientX);
      });
    }
    for (const t of ['pointermove', 'mousemove']) window.addEventListener(t, (e) => move(e.clientX));
    for (const t of ['pointerup', 'mouseup', 'pointercancel', 'blur']) window.addEventListener(t, finish);
    document.addEventListener('mouseleave', finish);
    vsplit.addEventListener('dblclick', () => setCol(0, true));
    vsplit.addEventListener('keydown', (e) => {
      const step = e.shiftKey ? 80 : 24;
      if (e.key === 'ArrowLeft') setCol(colNow() - step, true);
      else if (e.key === 'ArrowRight') setCol(colNow() + step, true);
      else if (e.key === 'Escape' || e.key === 'Home') setCol(0, true);
      else return;
      e.preventDefault();
    });
    // A narrower panel than when it was set: the presets keep their room.
    window.addEventListener('resize', () => {
      if (colW) setCol(colW, false);
    });
    if (colW) setCol(colW, false);
  }

  // The preview gives way to scrolling and to a slow graphics card: while the panel scrolls it
  // holds still, and when frames come slowly (a heavy design, like the Analog ones, in a panel whose
  // browser is slow at drawing) it draws fewer frames, then smaller ones, so the panel is never too
  // busy drawing to scroll. A new design starts again at full size.
  let lastFrame = 0;
  let lastTick = 0;
  let gap = 33;
  let quietUntil = 0;
  let quick = 0; // quick frames in a row
  let slow = 0; // up with each late frame, slowly down with quick ones
  let drawn = null;
  let stillOf = null;
  let stillSize = null;
  const quiet = () => {
    quietUntil = performance.now() + 350;
  };
  document.addEventListener('scroll', quiet, { capture: true, passive: true });
  document.addEventListener('wheel', quiet, { capture: true, passive: true });
  bridge.on('wheel', quiet);
  const setScale = (v) => {
    previewScale = v;
    layoutPreview();
    lastFrame = 0; // a new size clears the canvas: draw it again at once
  };
  function frame(now) {
    requestAnimationFrame(frame);
    // Frames that keep coming late: the drawing is too much for this computer. (One late frame is a
    // one-off, like a new design's first drawing; and not while scrolling, or back from being hidden.)
    // (Nor for a still, drawn once: a new size would only draw it again.)
    const late = lastTick && now >= quietUntil && now - lastTick < 2000 && !aeTarget?.isStill?.() ? now - lastTick : 0;
    lastTick = now;
    if (late > 50) {
      quick = 0;
      if ((slow += 1) >= 2) {
        gap = Math.min(400, Math.max(gap, late * 2.5));
        if (late > 90 && previewScale > 0.4) setScale(Math.max(0.4, previewScale * 0.7));
      }
    } else if (late) {
      slow = Math.max(0, slow - 0.25);
      if (++quick > 15) {
        quick = 0;
        gap = Math.max(33, gap * 0.6);
        if (gap <= 40 && previewScale < 1) setScale(Math.min(1, previewScale * 1.15));
      }
    }
    if (!renderer || document.hidden || now < quietUntil) return;
    if (drawn !== state.preset) {
      drawn = state.preset;
      gap = 33;
      if (previewScale < 1) setScale(1);
    }
    if (now - lastFrame < gap) return;
    // A still image holds the first frame (it is what goes in): drawn once, again only when it changes.
    const still = !!aeTarget?.isStill?.();
    if (still && stillOf === state && stillSize === size) return;
    stillOf = still ? state : null;
    stillSize = size;
    lastFrame = now;
    const s = { ...state, canvas: { ...state.canvas, width: size.width, height: size.height } };
    try {
      renderFrame(renderer, s, still ? 0 : ((now / 1000) / (state.anim.duration || 12)) % 1, size);
    } catch (e) {
      console.warn(e);
    }
  }
  requestAnimationFrame(frame);

  // ---- Preview tools
  const remixBtn = $('remix');
  remixBtn.append(icon('dice', 16));
  remixBtn.addEventListener('click', () => setDesign(remix(clone(state)), { keepBase: false }));
  const studioBtn = $('studio');
  studioBtn.append(icon('external', 15));
  // From the After Effects panel, the Studio shows Send to After Effects, which sends the design back.
  let studioOpened = 0;
  studioBtn.addEventListener('click', async () => {
    studioOpened = Date.now();
    const url = `${location.origin}/studio${FOR_AE ? `?from=${PPRO ? 'ppro' : 'ae'}` : ''}#${await encodeShare(state)}`;
    if (inHost) bridge.send({ type: 'open', url });
    else window.open(url, '_blank', 'noopener');
  });

  // ---- Ask Claude, under the preview (shows once AI designs are on).
  $('preview').after(createAsk({ account, pro, getState: () => state, setDesign }).el);

  // ---- After Effects: the comp, and the loop that goes in it (js/plugin/ae.js).
  if (FOR_AE) {
    aeTarget = createAETarget({
      bridge, inAE, hello, target: $('target'), insertBtn: $('insert'),
      getState: () => state, setDesign, isPro,
      account,
      reserve: (o) => reserve('video', o),
      // Putting a background into a comp or sequence takes a signed-in account (free), always: also
      // with Pro, and also for one made before (which isn't counted again). `quiet` (Claude): says
      // so instead of opening the sign-in window. Resolves true when it may go ahead.
      requireSignIn: async ({ quiet = false } = {}) => {
        if (account.enabled === false || account.signedIn) return true;
        const where = PPRO ? 'Premiere Pro' : 'After Effects';
        if (quiet) throw new Error(`Hueloop needs a sign-in for this: sign in in the Hueloop panel in ${where} (top right, free), then try again.`);
        return account.requestSignIn(`Sign in to add backgrounds to your ${PPRO ? 'sequence' : 'comp'}. It’s free: ${FREE_EXPORTS_DAY} a day, ${FREE_EXPORTS_MONTH} a month.`);
      },
      release: (t) => account.releaseExport(t).catch(() => {}),
      setShape: (w, hh) => {
        aspect = Math.max(0.2, Math.min(5, w / Math.max(1, hh)));
        layoutPreview();
      },
      syncNote: () => syncNote(),
      // What it looks like, in words (loaded when a brief is copied: Figma's panel never needs it).
      describe: async (s) => {
        const [{ buildModel, sampleGrid, gridFor, aiPrompt }, { lookFromPrompt }] = await Promise.all([import('../codegen.js'), import('../claude-brief.js')]);
        const g = gridFor(s.canvas.width / s.canvas.height);
        const px = renderPixels(s, g.cols * 16, g.rows * 16, 0);
        return lookFromPrompt(aiPrompt(s, buildModel(s, sampleGrid(px.data, px.width, px.height, g.cols, g.rows)), 'image'));
      },
    });
  }

  // ---- What gets filled: the selection, or a new frame (Figma; After Effects has its own, above).
  let mode = 'frame';
  let frameId = 'desktop';
  let scale = 2;
  const target = $('target');
  const fillable = () => selection.filter((n) => n.canFill).slice(0, MAX_TARGETS);
  const modeSeg = h('div', { class: 'seg pl-mode' });
  const frameSel = h('select', { class: 'pl-select', 'aria-label': 'Frame size', onchange: () => { frameId = frameSel.value; syncTarget(); } },
    FRAMES.map((f) => h('option', { value: f.id }, `${f.label} · ${f.w} × ${f.h}`)));
  const scaleSeg = h('div', { class: 'seg pl-scale', role: 'group', 'aria-label': 'Resolution' });
  const targetInfo = h('div', { class: 'pl-target-info' });
  const editRow = h('div', { class: 'pl-edit-row', hidden: true });
  const pxInfo = h('span', { class: 'pl-dim' });
  if (!FOR_AE) target.append(editRow, h('div', { class: 'pl-row' }, modeSeg), targetInfo, h('div', { class: 'pl-row pl-res' }, h('span', { class: 'pl-label' }, 'Resolution'), scaleSeg, pxInfo));

  function syncScale() {
    scaleSeg.replaceChildren(...[1, 2, 3, 4].map((k) => {
      const locked = k > FREE_IMAGE_SCALE && !isPro();
      return h('button', {
        type: 'button', class: `seg-btn${scale === k ? ' active' : ''}${locked ? ' locked' : ''}`, title: locked ? `${k}× is part of Pro` : `${k}× the layer’s size`,
        onclick: () => {
          if (locked) return pro.upgrade(`Fill layers at ${k}× their size with Pro, and insert as many backgrounds as you like.`);
          scale = k;
          syncScale();
          syncTarget();
        },
      }, `${k}×`);
    }));
  }
  if (scale > FREE_IMAGE_SCALE && !isPro()) scale = FREE_IMAGE_SCALE;

  /** Pixel size of the picture for a layer of w × h. */
  function pixels(w, hh) {
    const cap = Math.min(HOST_MAX, isPro() ? HOST_MAX : FREE_IMAGE_SIDE);
    let pw = Math.max(1, Math.round(w * scale));
    let ph = Math.max(1, Math.round(hh * scale));
    const k = Math.min(1, cap / Math.max(pw, ph));
    if (k < 1) {
      pw = Math.max(1, Math.floor(pw * k));
      ph = Math.max(1, Math.floor(ph * k));
    }
    return { width: pw, height: ph, capped: k < 1 };
  }

  function syncTarget() {
    const fills = fillable();
    if (!fills.length && mode === 'fill') mode = 'frame';
    if (fills.length && !syncTarget.seen) mode = 'fill';
    syncTarget.seen = fills.length > 0;
    modeSeg.replaceChildren(
      h('button', { type: 'button', class: `seg-btn${mode === 'fill' ? ' active' : ''}`, disabled: !fills.length, title: fills.length ? 'Fill the selected frames and shapes' : 'Select frames or shapes in Figma to fill them', onclick: () => { mode = 'fill'; syncTarget(); } }, 'Fill selection'),
      h('button', { type: 'button', class: `seg-btn${mode === 'frame' ? ' active' : ''}`, onclick: () => { mode = 'frame'; syncTarget(); } }, 'New frame'));
    const f = FRAMES.find((x) => x.id === frameId) || FRAMES[0];
    frameSel.value = f.id;
    let w;
    let hh;
    if (mode === 'fill') {
      w = fills[0].width;
      hh = fills[0].height;
      const more = fills.length > 1 ? ` + ${fills.length - 1} more` : '';
      targetInfo.replaceChildren(icon('image', 14), h('span', { class: 'pl-target-name' }, fills[0].name), h('span', { class: 'pl-dim' }, `${Math.round(w)} × ${Math.round(hh)}${more}`));
    } else {
      w = f.w;
      hh = f.h;
      targetInfo.replaceChildren(frameSel);
    }
    const px = pixels(w, hh);
    pxInfo.textContent = `${px.width}×${px.height}`;
    pxInfo.title = px.capped ? (isPro() ? 'Figma keeps pictures up to 4096 pixels a side' : `Free pictures are up to ${FREE_IMAGE_SIDE} pixels a side`) : '';
    const skipped = selection.length - fills.length;
    if (mode === 'fill' && skipped > 0) targetInfo.append(h('span', { class: 'pl-dim warn' }, `${skipped} selected layer${skipped > 1 ? 's' : ''} can’t take a fill (text, groups…)`));
    // A layer Hueloop filled before: its design can be opened again.
    const known = selection.find((n) => n.hueloop);
    editRow.hidden = !known;
    if (known) {
      editRow.replaceChildren(icon('sparkles', 14), h('span', null, `${known.name} has a Hueloop background`), h('button', {
        type: 'button', class: 'link-btn', onclick: async () => {
          try {
            const s = await decodeShare(known.hueloop);
            if (!s) throw new Error('bad');
            setDesign(hydrate(s));
            toast('Its background is open: change it, then fill it again');
          } catch {
            toast('That background can’t be opened', { error: true });
          }
        },
      }, 'Edit it'));
    }
    aspect = Math.max(0.2, Math.min(5, w / Math.max(1, hh)));
    layoutPreview();
    const insertBtn = $('insert');
    insertBtn.replaceChildren(icon(mode === 'fill' ? 'image' : 'plus', 16), h('span', null, mode === 'fill' ? (fills.length > 1 ? `Fill ${fills.length} layers` : 'Fill selection') : (inFigma ? 'Add as a new frame' : 'Download picture')));
  }
  if (!FOR_AE) {
    syncScale();
    syncTarget();
  }
  // Opened from a layer's "Edit with Hueloop" button: its design opens straight away.
  if (inFigma && (hello?.command === 'edit' || new URLSearchParams(location.search).has('edit'))) {
    editRow.querySelector('.link-btn')?.click();
  }

  // ---- The note under the button: the free allowance, and the watermark on Pro presets.
  function syncNote() {
    const note = $('note');
    if (!note || !state) return;
    const parts = [];
    if (!isPro()) {
      if (account.enabled && !account.signedIn) parts.push(`Sign in free to add ${FREE_EXPORTS_DAY} backgrounds a day.`);
      else if (account.enabled) {
        const left = account.remaining();
        if (left) parts.push(`${left.day} of ${FREE_EXPORTS_DAY} free today. Pro is unlimited.`);
      }
      const uses = proContent(state);
      if (uses.length) parts.push(`This is ${uses.join(' and ')}: free backgrounds carry a small watermark.`);
    }
    note.textContent = parts.join(' ');
    note.hidden = !parts.length;
  }

  // ---- Insert
  /** `quiet` (a request from Claude): no sign-in or Pro window, just { ok: false, message }. */
  async function reserve(kind = 'image', opts = {}) {
    const ticket = await reserveExport(kind, opts);
    // Counted for /stats: which preset this design came from (free and Pro alike).
    if (ticket?.ok) trackPreset('export', state.preset);
    return ticket;
  }
  async function reserveExport(kind, { quiet = false } = {}) {
    if (isPro()) return { ok: true, pro: true };
    let r = await account.reserveExport(kind);
    if (quiet && !r.ok) {
      return {
        ok: false,
        message: r.reason === 'signin'
          ? 'Hueloop needs a sign-in for this: sign in in the Hueloop panel in After Effects (top right, free), then try again.'
          : `Today's free backgrounds are used up (${FREE_EXPORTS_DAY} a day, ${FREE_EXPORTS_MONTH} a month). Hueloop Pro is unlimited; backgrounds already made can be added again without counting.`,
      };
    }
    if (r.reason === 'signin') {
      const ok = await account.requestSignIn(`Sign in to add backgrounds. It’s free: ${FREE_EXPORTS_DAY} a day, ${FREE_EXPORTS_MONTH} a month.`);
      if (!ok) return null;
      if (isPro()) return { ok: true, pro: true };
      r = await account.reserveExport(kind);
    }
    if (r.ok) return r;
    pro.upgrade(r.reason === 'month'
      ? `You’ve used this month’s ${FREE_EXPORTS_MONTH} free backgrounds. Pro is unlimited.`
      : `You’ve used today’s ${FREE_EXPORTS_DAY} free backgrounds. Pro is unlimited.`);
    return null;
  }

  /** The design as a PNG for a layer of w × h. */
  async function picture(w, hh) {
    const px = pixels(w, hh);
    const s = { ...clone(state), canvas: { ...state.canvas, preset: 'custom', width: px.width, height: px.height } };
    const watermark = !isPro() && proContent(state).length > 0;
    const out = await exportImage(s, 0, { format: 'png', scale: 1, watermark });
    return { ...out, bytes: new Uint8Array(await out.blob.arrayBuffer()) };
  }

  let busy = false;
  if (!FOR_AE) $('insert').addEventListener('click', async () => {
    if (busy) return;
    busy = true;
    const btn = $('insert');
    btn.disabled = true;
    btn.classList.add('busy');
    let ticket = null;
    try {
      ticket = await reserve();
      if (!ticket) return;
      const data = { share: await encodeShare(state), preset: state.preset || '', name: state.name || 'Hueloop' };
      if (!inFigma) {
        const f = FRAMES.find((x) => x.id === frameId) || FRAMES[0];
        const out = await picture(f.w, f.h);
        await downloadBlob(out.blob, `${slug(state.name)}-${out.width}x${out.height}.png`);
        toast('Downloaded. In Figma, this fills your layers instead.');
      } else if (mode === 'fill') {
        // One picture per layer shape (layers of the same size share it).
        const items = [];
        const made = new Map();
        for (const n of fillable()) {
          const key = `${Math.round(n.width)}x${Math.round(n.height)}`;
          if (!made.has(key)) made.set(key, await picture(n.width, n.height));
          items.push({ nodeId: n.id, bytes: made.get(key).bytes });
        }
        const res = await bridge.request({ type: 'insert', mode: 'fill', items, data });
        toast(res.count > 1 ? `Filled ${res.count} layers` : 'Filled');
      } else {
        const f = FRAMES.find((x) => x.id === frameId) || FRAMES[0];
        const out = await picture(f.w, f.h);
        await bridge.request({ type: 'insert', mode: 'frame', items: [{ bytes: out.bytes }], frame: { width: f.w, height: f.h }, data });
        toast('Added a new frame');
      }
      ticket = null;
    } catch (e) {
      toast(e.message || 'That didn’t work', { error: true, ms: 5000 });
    } finally {
      if (ticket && !ticket.pro) account.releaseExport(ticket).catch(() => {});
      busy = false;
      btn.disabled = false;
      btn.classList.remove('busy');
      syncNote();
    }
  });

  // ---- Tabs: presets, color looks, saved designs
  let cat = 'all';
  let query = '';
  let palGroup = 'film';
  document.querySelectorAll('.pl-tab').forEach((b) => b.addEventListener('click', () => {
    tab = b.dataset.tab;
    document.querySelectorAll('.pl-tab').forEach((x) => x.classList.toggle('active', x === b));
    paintBody();
    body.scrollTop = 0;
    // When the whole panel scrolls (a short one), a new tab starts just under the tabs.
    const tabs = document.querySelector('.pl-tabs');
    const scroller = document.scrollingElement;
    if (scroller && scroller.scrollTop > tabs.offsetTop) scroller.scrollTop = tabs.offsetTop;
  }));

  // Thumbnails for designs without a ready-made picture, drawn a few at a time.
  let thumbR;
  const thumbQueue = [];
  function drawThumb(s, img) {
    thumbQueue.push({ s, img });
    if (thumbQueue.length === 1) setTimeout(pumpThumbs, 0);
  }
  function pumpThumbs() {
    const job = thumbQueue.shift();
    if (!job) return;
    try {
      thumbR ||= new Renderer(document.createElement('canvas'), { preserveDrawingBuffer: true });
      const sz = { width: 240, height: 160 };
      renderFrame(thumbR, { ...job.s, canvas: { ...job.s.canvas, ...sz } }, 0.12, sz);
      job.img.src = thumbR.canvas.toDataURL('image/webp', 0.85);
    } catch {
      /* leave it blank */
    }
    if (thumbQueue.length) setTimeout(pumpThumbs, 16);
  }

  const words = (p) => `${p.name} ${p.id} ${(p.tags || []).join(' ')}`.toLowerCase();
  // Newest first: the new presets (newest at the front), then the rest in their usual order.
  const NEWEST = [...NEW_PRESETS, ...SCENE_PRESETS.filter((p) => !p.tags?.includes('new'))];
  function presetList() {
    let list = NEWEST;
    if (cat === 'favorites') list = favorites.list.map((id) => byId.get(id)).filter(Boolean);
    else if (cat !== 'all') list = list.filter((p) => (p.tags || []).includes(cat));
    const q = query.trim().toLowerCase();
    if (q) list = SCENE_PRESETS.filter((p) => q.split(/\s+/).every((w) => words(p).includes(w)));
    return list;
  }
  function presetCard(p) {
    const img = h('img', { alt: '', loading: 'lazy', decoding: 'async' });
    const url = staticThumb(p);
    if (url) img.src = url;
    else drawThumb(presetState(p), img);
    return h('button', { type: 'button', class: 'pl-card', 'data-id': p.id, title: p.name, onclick: () => { setDesign(presetState(p)); trackPreset('pick', p.id); } },
      h('span', { class: 'pl-card-pic' }, img, PRO_PRESETS.has(p.id) ? h('span', { class: 'pro-chip on-thumb' }, 'PRO') : null),
      h('span', { class: 'pl-card-name' }, p.name));
  }
  function syncActive() {
    body.querySelectorAll('.pl-card').forEach((b) => b.classList.toggle('active', b.dataset.id === state?.preset));
  }

  function paintBody() {
    if (tab === 'presets') {
      const search = h('input', { type: 'search', class: 'pl-search', placeholder: 'Search: blue, glass, sunset…', value: query, 'aria-label': 'Search presets' });
      const grid = h('div', { class: 'pl-grid' });
      let more = null;
      const fill = () => {
        const list = presetList();
        // Every one (600 and counting), a batch at a time: the next comes as the end of the list
        // scrolls near (so the page stays light to scroll); their pictures are ready-made.
        more?.disconnect();
        grid.replaceChildren();
        if (!list.length) grid.append(h('p', { class: 'pl-empty' }, query ? 'Nothing found. Try a color, a mood or a style.' : 'Nothing here yet.'));
        let shown = 0;
        more = new IntersectionObserver((seen) => {
          if (!seen.some((x) => x.isIntersecting)) return;
          more.disconnect();
          add();
        });
        // A card some way before the end of what's there brings the next batch before it's reached
        // (and the last one, should a fast scroll jump past it).
        const add = () => {
          const cards = list.slice(shown, shown + 60).map(presetCard);
          grid.append(...cards);
          shown += cards.length;
          syncActive();
          if (shown < list.length) {
            more.observe(cards[Math.max(0, cards.length - 24)]);
            more.observe(cards[cards.length - 1]);
          }
        };
        add();
      };
      search.addEventListener('input', () => {
        query = search.value;
        fill();
      });
      const cats = [{ id: 'all', label: 'All' }, ...(favorites.list.length ? [{ id: 'favorites', label: 'Favorites' }] : []), ...PRESET_CATEGORIES.filter((c) => c.id !== 'all')];
      const chips = h('div', { class: 'pl-chips' }, cats.map((c) => groupArt(h('button', {
        type: 'button', class: `filter-chip${cat === c.id ? ' active' : ''}`,
        onclick: (e) => {
          cat = c.id;
          query = '';
          search.value = '';
          chips.querySelectorAll('.filter-chip').forEach((x) => x.classList.toggle('active', x === e.currentTarget));
          fill();
        },
      }, c.label), c.id)));
      body.replaceChildren(search, chipRow(chips), grid);
      fill();
    } else if (tab === 'customize') {
      paintCustomize(body, {
        getState: () => state,
        setDesign: (s, { record, repaint }) => setDesign(s, { record, keepPanel: !repaint }),
        reset: () => byId.get(state.preset) && setDesign(presetState(byId.get(state.preset))),
        thumb: canvasThumb,
      });
    } else if (tab === 'colors') {
      // "Your color" first: looks built around one color, fitted to this background (js/color-match.js).
      const groups = h('div', { class: 'pl-chips' }, [{ id: 'yours', label: 'Your color' }, ...PALETTE_GROUPS].map((g) => h('button', {
        type: 'button', class: `filter-chip${palGroup === g.id ? ' active' : ''}`, onclick: () => { palGroup = g.id; paintBody(); },
      }, g.label)));
      // Each color story as on the website: a card with a smooth strip of its colors and its name.
      // The strip is drawn on a canvas (Premiere Pro's panel shows no gradient set on the page).
      const strip = (colors) => {
        const cv = h('canvas', { class: 'palette-strip pl-pal-strip', width: 240, height: 20, 'aria-hidden': 'true' });
        const g = cv.getContext('2d');
        if (colors) {
          const grad = g.createLinearGradient(0, 0, cv.width, 0);
          colors.forEach((c, i) => grad.addColorStop(i / (colors.length - 1), c));
          g.fillStyle = grad;
          g.fillRect(0, 0, cv.width, cv.height);
        } else {
          // Original colors: faint stripes, as nothing is changed.
          g.strokeStyle = 'rgba(255, 255, 255, 0.14)';
          g.lineWidth = 4;
          for (let x = -cv.height; x < cv.width; x += 12) {
            g.beginPath();
            g.moveTo(x, cv.height);
            g.lineTo(x + cv.height, 0);
            g.stroke();
          }
        }
        return cv;
      };
      const card = (name, colors, active, onclick) => h('button', { type: 'button', class: `palette-card pl-pal${active ? ' active' : ''}`, title: name, onclick }, strip(colors), name);
      const original = card('Original colors', null, !state.palette, () => {
        setDesign(clone(base), { keepBase: true });
        body.querySelectorAll('.pl-pal').forEach((c) => c.classList.toggle('active', c.title === 'Original colors'));
      });
      let yours = null;
      let list = PALETTES.filter((p) => p.group === palGroup);
      if (palGroup === 'yours') {
        let one = '#ff6fa8';
        try {
          one = localStorage.getItem('hueloop:oneColor') || one;
        } catch {
          /* storage unavailable */
        }
        const input = h('input', { type: 'color', value: one, 'aria-label': 'Your color' });
        let timer = 0;
        input.addEventListener('input', () => {
          clearTimeout(timer);
          timer = setTimeout(() => {
            try {
              localStorage.setItem('hueloop:oneColor', input.value);
            } catch {
              /* storage unavailable */
            }
            paintBody();
          }, 250);
        });
        yours = h('label', { class: 'onecolor-pick' }, input, h('span', null, h('b', null, 'Your color'), h('span', { class: 'onecolor-hex' }, `${one.toUpperCase()} · looks fitted to this background`)));
        list = palettesFromColor(one, base).map((p) => ({ ...p, name: p.look }));
      }
      const pals = list.map((p) => card(p.name, p.colors, state.palette === p.id, () => {
        const s = clone(base);
        applyPalette(s, p);
        s.name = `${base.name || 'Hueloop'} · ${p.name}`;
        setDesign(s, { keepBase: true });
        body.querySelectorAll('.pl-pal').forEach((c) => c.classList.toggle('active', c.title === p.name));
      }));
      body.replaceChildren(h('p', { class: 'pl-hint' }, 'The same background in another color story.'), chipRow(groups), ...(yours ? [yours] : []), h('div', { class: 'palette-grid pl-pals' }, original, ...pals));
    } else {
      paintSaved();
    }
  }

  // Pictures of a design drawn onto a canvas on the page (Customize's color variations): one at a
  // time, never while the panel scrolls, with the thumbnail renderer and copied straight across, so
  // nothing waits on the graphics card. `cache` keeps them by `key`.
  const canvasQueue = [];
  let canvasDrawing = false;
  function canvasThumb(cv, cache, key, make, height = cv.height) {
    const hit = cache?.get(key);
    if (hit) {
      cv.getContext('2d').drawImage(hit, 0, 0, cv.width, height);
      return;
    }
    canvasQueue.push({ cv, cache, key, make, height });
    if (!canvasDrawing) {
      canvasDrawing = true;
      setTimeout(nextCanvasThumb, 80);
    }
  }
  function nextCanvasThumb() {
    if (performance.now() < quietUntil) return setTimeout(nextCanvasThumb, 200);
    const job = canvasQueue.shift();
    if (!job) {
      canvasDrawing = false;
      return;
    }
    if (!job.cv.isConnected) return nextCanvasThumb();
    try {
      thumbR ||= new Renderer(document.createElement('canvas'), { preserveDrawingBuffer: true });
      const sz = { width: job.cv.width, height: job.height };
      const s = job.make();
      renderFrame(thumbR, { ...s, canvas: { ...s.canvas, ...sz } }, 0.12, sz);
      const copy = document.createElement('canvas');
      copy.width = sz.width;
      copy.height = sz.height;
      copy.getContext('2d').drawImage(thumbR.canvas, 0, 0, sz.width, sz.height);
      job.cache?.set(job.key, copy);
      job.cv.getContext('2d').drawImage(copy, 0, 0, job.cv.width, job.height);
    } catch (e) {
      console.warn(e); // the colors and the name still say it
    }
    setTimeout(nextCanvasThumb, 40);
  }

  // A Hueloop link pasted in (a share link from the Studio, or a design someone sent): opened here.
  function pasteBox() {
    const input = h('input', { class: 'pl-search', type: 'text', placeholder: 'Paste a Hueloop link to open it here', spellcheck: 'false', 'aria-label': 'A Hueloop link' });
    const open = async () => {
      const text = input.value.trim();
      const hash = text.includes('#') ? text.slice(text.indexOf('#') + 1) : text;
      try {
        const raw = /^[sj]=/.test(hash) ? await decodeShare(hash) : null;
        if (!raw) throw new Error('bad');
        setDesign(hydrate(raw));
        input.value = '';
        toast(`Opened ${raw.name || 'the design'}`);
      } catch {
        toast('That isn’t a Hueloop link. In the Studio, press Share to copy one.', { error: true });
      }
    };
    input.addEventListener('keydown', (e) => e.key === 'Enter' && open());
    return h('div', { class: 'pl-paste' }, input, h('button', { type: 'button', class: 'btn', onclick: open }, 'Open'));
  }
  const showSaved = (...nodes) => body.replaceChildren(pasteBox(), ...nodes);

  async function paintSaved() {
    if (account.enabled === false) {
      showSaved(h('p', { class: 'pl-empty' }, 'Saved designs come with a Hueloop account.'));
      return;
    }
    if (!account.signedIn) {
      showSaved(h('div', { class: 'pl-empty' },
        h('p', null, 'Sign in to use the designs you saved in the Hueloop Studio.'),
        h('button', { type: 'button', class: 'btn primary', onclick: () => account.requestSignIn('Sign in to see your saved designs.') }, 'Sign in')));
      return;
    }
    showSaved(h('p', { class: 'pl-empty' }, 'Loading your designs…'));
    let list = [];
    try {
      list = await account.listDesigns();
    } catch (e) {
      if (tab === 'saved') showSaved(h('p', { class: 'pl-empty' }, e.message || 'Couldn’t load your designs.'));
      return;
    }
    if (tab !== 'saved') return;
    if (!list.length) {
      showSaved(h('div', { class: 'pl-empty' }, h('p', null, 'No saved designs yet. Save one in the Studio and it shows here.'),
        h('a', { class: 'btn', href: '/studio', target: '_blank', rel: 'noopener' }, 'Open the Studio')));
      return;
    }
    const grid = h('div', { class: 'pl-grid' });
    for (const d of list) {
      const img = h('img', { alt: '' });
      const card = h('button', { type: 'button', class: 'pl-card', title: d.name }, h('span', { class: 'pl-card-pic' }, img), h('span', { class: 'pl-card-name' }, d.name));
      grid.append(card);
      decodeShare(d.data).then((raw) => {
        if (!raw) return;
        const s = hydrate(raw);
        s.name = d.name;
        drawThumb(s, img);
        card.addEventListener('click', () => {
          const next = hydrate(clone(raw));
          next.name = d.name;
          setDesign(next);
        });
      }).catch(() => card.remove());
    }
    showSaved(grid);
  }
  paintBody();

  // ---- Send to After Effects / Premiere Pro (the Studio's button): a design sent from the Studio
  // to this account opens here. Checked every 2 seconds for 10 minutes after the Studio was opened
  // from the panel or the panel was last used, every 15 seconds otherwise; and at once when the
  // pointer comes back to the panel or it gets the focus (back from the browser after sending).
  // One sent before the panel opened opens too, if it's recent.
  if (FOR_AE) {
    const SENT_KEY = 'hueloop:ae:sent';
    let lastSent = Number(read(SENT_KEY)) || Date.now() - 10 * 60e3;
    let busySend = false;
    let nextCheck = 0;
    let lastUsed = Date.now();
    const back = () => {
      lastUsed = Date.now();
      if (nextCheck - Date.now() > 800) nextCheck = Date.now() + 300; // soon, not on every move
    };
    window.addEventListener('focus', back);
    document.addEventListener('pointerenter', back);
    document.addEventListener('pointerdown', back, { passive: true });
    document.addEventListener('visibilitychange', () => !document.hidden && back());
    setInterval(async () => {
      const t = Date.now();
      if (busySend || t < nextCheck || !account.signedIn || document.hidden) return;
      busySend = true;
      nextCheck = t + (t - Math.max(studioOpened, lastUsed) < 10 * 60e3 ? 2000 : 15000);
      try {
        const sent = await account.sentTo('ae', lastSent);
        if (sent && sent.sent > lastSent) {
          lastSent = sent.sent;
          write(SENT_KEY, String(lastSent));
          const raw = await decodeShare(sent.data);
          if (raw) {
            const next = hydrate(raw);
            next.name = sent.name;
            setDesign(next);
            // A still in the Studio goes in as a still image, a design in motion as a video loop.
            aeTarget?.setOutput(raw.output === 'still' ? 'still' : 'video');
            toast(`From the Studio: ${sent.name}${raw.output === 'still' ? ' (still image)' : ''}`, { ms: 4000 });
          }
        }
      } catch (e) {
        console.warn('Couldn’t open the design sent from the Studio', e);
        nextCheck = Date.now() + 60000; // offline or signed out: try again later
      } finally {
        busySend = false;
      }
    }, 250);
  }

  // ---- Keys: Ctrl+Z steps back through what you picked, Ctrl+Shift+Z or Ctrl+Y forward.
  window.addEventListener('keydown', (e) => {
    const t = e.target;
    if ((t instanceof HTMLInputElement && t.type !== 'range') || t instanceof HTMLTextAreaElement) return;
    const mod = e.metaKey || e.ctrlKey;
    if (mod && e.key.toLowerCase() === 'z') {
      e.preventDefault();
      if (e.shiftKey) step(future, past);
      else step(past, future);
    } else if (mod && e.key.toLowerCase() === 'y') {
      e.preventDefault();
      step(future, past);
    }
  });

  syncPro();
  document.body.classList.add('ready');
}

main();
