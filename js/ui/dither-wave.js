// Dither wave, after a reference the owner picked (a card changing state when its button is
// pressed). From the button a soft cloud of color rises across the card, drawn as an ordered
// dither on a fine grid of small squares (an LED screen): orange and red at its edge, then
// magenta, violet and blue inside, fading out behind, with a few stray squares ahead of it. The
// card's content splits into red, green and blue copies while it passes, and its edge is left as a
// dotted line that cools to grey and goes. Drawn on a canvas laid over the element for 1.5 s.
//
//   ditherWave()                    // over the open window, or the whole screen, from the last press
//   ditherWave(el, { x, y })        // over el, from the point x, y (on the screen)
//
// Every window (.modal, .unlock) gets one as it opens (watchWindows, started on import).

const reduced = () => typeof matchMedia !== 'undefined' && matchMedia('(prefers-reduced-motion: reduce)').matches;

// The last press, so a wave can start where the person pressed.
let press = null;
if (typeof document !== 'undefined') {
  document.addEventListener('pointerdown', (e) => {
    press = { x: e.clientX, y: e.clientY, at: performance.now() };
  }, { capture: true, passive: true });
}

const hash = (x, y) => {
  const h = Math.sin(x * 127.1 + y * 311.7) * 43758.5453;
  return h - Math.floor(h);
};
const smooth = (a, b, x) => {
  const t = Math.min(1, Math.max(0, (x - a) / (b - a)));
  return t * t * (3 - 2 * t);
};

/** The window open now (the topmost), or null. */
function openWindow() {
  const all = [...document.querySelectorAll('.modal-backdrop.show .modal, .unlock-back.show .unlock')];
  return all.at(-1) || null;
}

/**
 * Run a wave over `el` (default: the open window, else the screen), from the point x, y (default:
 * the last press if it was recent, kept on the element's edge if it was outside it; else the
 * middle of its bottom edge).
 */
// Not in the After Effects and Premiere Pro panel (ae.html, html.pl-html): no dots there.
const inPanel = () => document.documentElement.classList.contains('pl-html');

export function ditherWave(el = undefined, { x, y, ms = 1500 } = {}) {
  if (typeof document === 'undefined' || reduced() || inPanel()) return;
  const target = el === undefined ? openWindow() : el;
  const screen = !target;
  const r = screen ? { left: 0, top: 0, width: innerWidth, height: innerHeight } : target.getBoundingClientRect();
  if (r.width < 8 || r.height < 8) return;
  const recent = press && performance.now() - press.at < 1500;
  let ox = x ?? (recent ? press.x : r.left + r.width / 2);
  let oy = y ?? (recent ? press.y : r.top + r.height * 0.92);
  ox = Math.min(r.left + r.width, Math.max(r.left, ox)) - r.left;
  oy = Math.min(r.top + r.height, Math.max(r.top, oy)) - r.top;

  const cs = screen ? null : getComputedStyle(target);
  const radius = screen ? 0 : parseFloat(cs.borderTopLeftRadius) || 0;
  const k = Math.min(2, window.devicePixelRatio || 1);
  const c = document.createElement('canvas');
  c.className = 'hl-dw';
  c.setAttribute('aria-hidden', 'true');
  c.width = Math.round(r.width * k);
  c.height = Math.round(r.height * k);
  Object.assign(c.style, { left: `${r.left}px`, top: `${r.top}px`, width: `${r.width}px`, height: `${r.height}px`, borderRadius: `${radius}px` });
  document.body.append(c);
  const g = c.getContext('2d');
  if (!g) return c.remove();

  const W = r.width;
  const H = r.height;
  // (Chunky enough to read as pixels: about 100 across a window.)
  const pitch = screen ? 8 : Math.min(8, Math.max(5, Math.round(r.width / 100)));
  const cols = Math.ceil(W / pitch);
  const rows = Math.ceil(H / pitch);
  const far = Math.max(Math.hypot(ox, oy), Math.hypot(W - ox, oy), Math.hypot(ox, H - oy), Math.hypot(W - ox, H - oy));
  const band = Math.max(90, far * 0.5);
  const reach = far * 1.1 + band * 1.25;
  // The edge, for the dotted line the ring leaves: points round the rounded rectangle.
  const edge = [];
  const rr = Math.min(radius, W / 2, H / 2);
  const per = 2 * (W + H - 4 * rr) + 2 * Math.PI * rr;
  const step = pitch * 0.9;
  for (let s = 0; s < per; s += step) {
    let q = s;
    let px;
    let py;
    const seg = [W - 2 * rr, Math.PI * rr / 2, H - 2 * rr, Math.PI * rr / 2, W - 2 * rr, Math.PI * rr / 2, H - 2 * rr, Math.PI * rr / 2];
    let i = 0;
    while (i < 7 && q > seg[i]) q -= seg[i++];
    const arc = (cx, cy, a0) => [cx + rr * Math.cos(a0 + q / Math.max(rr, 1e-3)), cy + rr * Math.sin(a0 + q / Math.max(rr, 1e-3))];
    if (i === 0) [px, py] = [rr + q, 0.8];
    else if (i === 1) [px, py] = arc(W - rr, rr, -Math.PI / 2);
    else if (i === 2) [px, py] = [W - 0.8, rr + q];
    else if (i === 3) [px, py] = arc(W - rr, H - rr, 0);
    else if (i === 4) [px, py] = [W - rr - q, H - 0.8];
    else if (i === 5) [px, py] = arc(rr, H - rr, Math.PI / 2);
    else if (i === 6) [px, py] = [0.8, H - rr - q];
    else [px, py] = arc(rr, rr, Math.PI);
    edge.push([px, py, Math.hypot(px - ox, py - oy)]);
  }

  // The window's content splits into red, green and blue copies while the wave crosses it (an SVG
  // filter, made once), most when the wave is over its middle.
  const split = screen ? null : splitFilter();
  if (split) target.style.filter = `url(#${split.id})`;
  // A blotchy edge, not a perfect circle: the distance stretched a little by direction.
  const lobes = [Math.random() * 6.28, Math.random() * 6.28, Math.random() * 6.28];
  const bend = (cx, cy) => {
    const a = Math.atan2(cy - oy, cx - ox);
    return 1 + 0.07 * Math.sin(a * 2 + lobes[0]) + 0.05 * Math.sin(a * 3 + lobes[1]) + 0.04 * Math.sin(a * 5 + lobes[2]);
  };
  // Its colors from the front inward: orange, red, magenta, violet, blue.
  const STOPS = [[0, 30, 100, 62], [0.18, 355, 92, 60], [0.4, 322, 78, 66], [0.65, 276, 80, 68], [0.88, 234, 88, 64], [1, 232, 88, 58]];
  const colorAt = (u) => {
    let a = STOPS[0];
    let b = STOPS[STOPS.length - 1];
    for (let n = 0; n < STOPS.length - 1; n++) if (u >= STOPS[n][0] && u <= STOPS[n + 1][0]) [a, b] = [STOPS[n], STOPS[n + 1]];
    const f = (u - a[0]) / Math.max(1e-3, b[0] - a[0]);
    let dh = b[1] - a[1];
    if (dh > 180) dh -= 360;
    if (dh < -180) dh += 360;
    return [(a[1] + dh * f + 360) % 360, a[2] + (b[2] - a[2]) * f, a[3] + (b[3] - a[3]) * f];
  };
  // An ordered (Bayer) dither: a square is lit where the light is above its cell's threshold.
  const BAYER = [0, 8, 2, 10, 12, 4, 14, 6, 3, 11, 1, 9, 15, 7, 13, 5].map((v) => (v + 0.5) / 16);
  const sq = pitch * 0.62;
  const t0 = performance.now();
  const frame = (now) => {
    const t = Math.min(1, (now - t0) / ms);
    const wv = Math.min(1, t / 0.7);
    const R = (1 - (1 - wv) ** 2) * reach;
    g.setTransform(k, 0, 0, k, 0, 0);
    g.clearRect(0, 0, W, H);
    const fills = new Map();
    const lo = Math.max(0, R - band * 1.3);
    const hi = R + band * 0.45;
    for (let j = 0; j < rows; j++) {
      const cy = (j + 0.5) * pitch;
      for (let i = 0; i < cols; i++) {
        const cx = (i + 0.5) * pitch;
        const d = Math.hypot(cx - ox, cy - oy) * bend(cx, cy);
        if (d < lo || d > hi) continue;
        const u = (R - d) / band;
        // The light: a few stray squares ahead, full at the front, fading inward to nothing.
        let L;
        if (u < 0) L = 0.28 * smooth(-0.4, 0, u) ** 2;
        else L = smooth(0, 0.05, u) * (1 - smooth(0.4, 1.12, u)) + 0.04 * (1 - smooth(0.9, 1.2, u));
        L *= smooth(0, 0.05, wv);
        if (L <= BAYER[(j % 4) * 4 + (i % 4)]) continue;
        let [hh, ss, ll] = colorAt(Math.min(1, Math.max(0, u)));
        // Each square a little its own: its hue and light nudged, and now and then one nearly white.
        const n1 = hash(i, j);
        const n2 = hash(j + 71, i + 13);
        hh = (hh + (n1 - 0.5) * 18 + 360) % 360;
        ll = Math.min(92, ll + (n2 - 0.5) * 16 + (n1 > 0.96 ? 22 : 0));
        ss = n1 > 0.96 ? ss * 0.5 : ss;
        const key = `${Math.round(hh / 3) * 3}:${Math.round(ss / 4) * 4}:${Math.round(ll / 3) * 3}:${Math.round(Math.min(1, (0.4 + L * 0.75) * (0.75 + 0.5 * n2)) * 10)}`;
        let p = fills.get(key);
        if (!p) fills.set(key, (p = new Path2D()));
        p.rect(cx - sq / 2, cy - sq / 2, sq, sq);
      }
    }
    for (const [key, p] of fills) {
      const [hh, ss, ll, aa] = key.split(':').map(Number);
      g.fillStyle = `hsla(${hh}, ${ss}%, ${ll}%, ${aa / 10})`;
      g.fill(p);
    }
    // The edge, once the wave has passed it: a dotted line, colored where the wave left it, cooling
    // to grey and going.
    const ed = new Map();
    for (const [px, py, d0] of edge) {
      const since = (R - d0 * bend(px, py)) / band - 0.2;
      if (since < 0) continue;
      const fade = 1 - smooth(0.3, 1.6, since * 0.7 + t * 1.3 - 0.2);
      if (fade < 0.04) continue;
      const [hh] = colorAt(Math.min(1, since));
      const grey = smooth(0, 1, since);
      const key = `${Math.round(hh / 6) * 6}:${Math.round(grey * 4)}:${Math.round(fade * 6)}`;
      let p = ed.get(key);
      if (!p) ed.set(key, (p = new Path2D()));
      p.rect(px - 1, py - 1, 2, 2);
    }
    for (const [key, p] of ed) {
      const [hh, grey, fade] = key.split(':').map(Number);
      g.fillStyle = `hsla(${hh}, ${Math.round(85 * (1 - grey / 4))}%, ${60 + grey * 5}%, ${fade / 6})`;
      g.fill(p);
    }
    // The split: strongest while the wave is over the middle of the window.
    if (split) {
      const mid = Math.hypot(W / 2 - ox, H / 2 - oy);
      const near = Math.max(0, 1 - Math.abs(R - mid - band * 0.2) / (band * 1.1));
      const amt = near * near * (3 - 2 * near) * 4 * (1 - smooth(0.85, 1, t));
      split.set(amt);
    }
    if (t < 1) requestAnimationFrame(frame);
    else {
      c.remove();
      if (split && target.style.filter.includes(split.id)) target.style.filter = '';
    }
  };
  requestAnimationFrame(frame);
}

// The SVG filter that splits an element's colors: red one way, blue the other, by `set(px)`.
let splitSvg = null;
function splitFilter() {
  if (!splitSvg) {
    const ns = 'http://www.w3.org/2000/svg';
    const svg = document.createElementNS(ns, 'svg');
    svg.setAttribute('width', '0');
    svg.setAttribute('height', '0');
    svg.setAttribute('aria-hidden', 'true');
    svg.style.position = 'absolute';
    svg.innerHTML = `<filter id="hl-dw-split" x="-5%" y="-5%" width="110%" height="110%" color-interpolation-filters="sRGB">
      <feColorMatrix in="SourceGraphic" type="matrix" values="1 0 0 0 0  0 0 0 0 0  0 0 0 0 0  0 0 0 1 0" result="r"/>
      <feOffset in="r" dx="0" dy="0" result="ro"/>
      <feColorMatrix in="SourceGraphic" type="matrix" values="0 0 0 0 0  0 1 0 0 0  0 0 0 0 0  0 0 0 1 0" result="g"/>
      <feColorMatrix in="SourceGraphic" type="matrix" values="0 0 0 0 0  0 0 0 0 0  0 0 1 0 0  0 0 0 1 0" result="b"/>
      <feOffset in="b" dx="0" dy="0" result="bo"/>
      <feBlend in="ro" in2="g" mode="screen" result="rg"/>
      <feBlend in="rg" in2="bo" mode="screen"/>
    </filter>`;
    document.body.append(svg);
    const [ro, bo] = svg.querySelectorAll('feOffset');
    splitSvg = {
      id: 'hl-dw-split',
      set(px) {
        ro.setAttribute('dx', (-px).toFixed(2));
        ro.setAttribute('dy', (px * 0.5).toFixed(2));
        bo.setAttribute('dx', px.toFixed(2));
        bo.setAttribute('dy', (-px * 0.5).toFixed(2));
      },
    };
  }
  splitSvg.set(0);
  return splitSvg;
}

// What counts as a window: the app's own windows and anything marked as a dialog, once it is at
// least this big (small popups and tips are left alone).
const WINDOWS = '.modal-backdrop.show .modal, .unlock-back.show .unlock, [role="dialog"], [aria-modal="true"]';
const shown = (el) => {
  if (!el.isConnected || el.hidden || el.closest('[hidden]')) return false;
  const r = el.getBoundingClientRect();
  if (r.width < 220 || r.height < 140) return false;
  const cs = getComputedStyle(el);
  return cs.display !== 'none' && cs.visibility !== 'hidden';
};

/**
 * A wave over every window each time it opens (it may be the same element, hidden and shown again),
 * over a top bar button when it is pressed, and across the screen when a top bar button has just
 * brought you to another of the apps (Edit, Layouts, the Studio).
 */
function watchWindows() {
  if (typeof MutationObserver === 'undefined' || !document.body || inPanel()) return;
  const open = new Set();
  let queued = false;
  const check = () => {
    queued = false;
    const now = new Set();
    for (const w of document.querySelectorAll(WINDOWS)) {
      // (A dialog inside another counts once, as the outer one.)
      if (now.has(w) || [...now].some((o) => o.contains(w))) continue;
      if (!shown(w)) continue;
      now.add(w);
      // (Once it has its size: the window grows in for a moment.)
      if (!open.has(w)) setTimeout(() => shown(w) && ditherWave(w), 60);
    }
    open.clear();
    for (const w of now) open.add(w);
  };
  const soon = () => {
    if (queued) return;
    queued = true;
    requestAnimationFrame(check);
  };
  // Only changes that can open or close a window are looked at (a page changes classes and adds
  // nodes all the time; measuring on each would cost a layout every frame).
  const WIN = '.modal-backdrop, .unlock-back, .modal, .unlock, [role="dialog"], [aria-modal="true"]';
  const matters = (n) => n.nodeType === 1 && (n.matches(WIN) || !!n.querySelector?.(WIN));
  new MutationObserver((list) => {
    for (const m of list) {
      if (m.type === 'attributes' ? m.target.matches?.(WIN) : [...m.addedNodes, ...m.removedNodes].some(matters)) return soon();
    }
  }).observe(document.body, { subtree: true, attributes: true, attributeFilter: ['class', 'hidden', 'open', 'aria-hidden'], childList: true });
  check();

  // The top bar: a short wave over the button pressed; and, if it leads to another page, one
  // across the screen there as it appears (the press is kept for a few seconds to know).
  document.addEventListener('click', (e) => {
    const b = e.target.closest?.('.topbar button, .topbar a[href]');
    if (!b || b.disabled) return;
    ditherWave(b, { x: e.clientX, y: e.clientY, ms: 750 });
    try {
      sessionStorage.setItem('hl-dw-arrive', JSON.stringify({ x: e.clientX / innerWidth, y: e.clientY / innerHeight, at: Date.now(), from: location.pathname }));
    } catch { /* private mode */ }
  }, { capture: true });
  let arrive = null;
  try {
    arrive = JSON.parse(sessionStorage.getItem('hl-dw-arrive') || 'null');
    sessionStorage.removeItem('hl-dw-arrive');
  } catch { /* private mode */ }
  if (arrive && Date.now() - arrive.at < 6000 && arrive.from !== location.pathname) {
    const go = () => ditherWave(null, { x: arrive.x * innerWidth, y: arrive.y * innerHeight, ms: 1300 });
    if (document.readyState === 'complete') setTimeout(go, 150);
    else addEventListener('load', () => setTimeout(go, 150), { once: true });
  }
}
if (typeof document !== 'undefined') {
  if (document.body) watchWindows();
  else document.addEventListener('DOMContentLoaded', watchWindows, { once: true });
}
