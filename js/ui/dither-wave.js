// Dither wave: a ring of rainbow halftone dots that grows from a point (the button just pressed)
// across a window or the whole screen, after a reference the owner picked (a card changing state:
// the pressed button breaks into dots, a rainbow ring spreads out from it, the new content shows
// behind it, and the card's edge is left lit by a dotted line that cools to grey and goes).
//
// Drawn on a canvas laid over the element for about a second and a half, then removed. The ring's
// colors run from yellow at its front through orange, red and magenta to violet and blue behind;
// its dots are largest at the front. Ahead of it the window's own ground shows through a screen of
// dots, so what is in the window seems to dissolve; behind it the window is as it is.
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
export function ditherWave(el = undefined, { x, y, ms = 1500 } = {}) {
  if (typeof document === 'undefined' || reduced()) return;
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
  const pitch = screen ? 9 : 6;
  const cols = Math.ceil(W / pitch);
  const rows = Math.ceil(H / pitch);
  const far = Math.max(Math.hypot(ox, oy), Math.hypot(W - ox, oy), Math.hypot(ox, H - oy), Math.hypot(W - ox, H - oy));
  const band = Math.max(90, far * 0.55);
  const reach = far + band * 1.05;
  // The window's own ground, for the screen of dots ahead of the ring.
  const ground = screen ? 'rgba(8,8,12,0.9)' : 'rgba(12,12,18,0.92)';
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

  // Dots are filled in batches of the same color: hue in 30 steps, strength in 8.
  const HUES = 30;
  const LEV = 8;
  const t0 = performance.now();
  const frame = (now) => {
    const t = Math.min(1, (now - t0) / ms);
    const wv = Math.min(1, t / 0.68);
    const R = (1 - (1 - wv) ** 2.2) * reach;
    g.setTransform(k, 0, 0, k, 0, 0);
    g.clearRect(0, 0, W, H);
    const paths = new Map();
    const add = (key, cx, cy, rad) => {
      let p = paths.get(key);
      if (!p) paths.set(key, (p = new Path2D()));
      p.moveTo(cx + rad, cy);
      p.arc(cx, cy, rad, 0, Math.PI * 2);
    };
    const cover = new Path2D();
    const lo = Math.max(0, R - band * 1.05);
    const hi = R + band * 0.5;
    for (let j = 0; j < rows; j++) {
      const cy = (j + 0.5) * pitch;
      for (let i = 0; i < cols; i++) {
        const cx = (i + 0.5) * pitch;
        const d = Math.hypot(cx - ox, cy - oy);
        if (d < lo || d > hi) continue;
        const u = (R - d) / band;
        if (u < 0) {
          // Ahead of the ring: the window's ground over it, through a screen of dots that grows
          // denser toward the ring (the content dissolving). Every other cell, as a checker.
          const a = smooth(-0.5, 0, u) * smooth(0, 0.06, wv);
          if (a > 0.02 && (i + j) % 2 === 0) {
            const rad = pitch * 0.62 * a;
            cover.moveTo(cx + rad, cy);
            cover.arc(cx, cy, rad, 0, Math.PI * 2);
          }
          continue;
        }
        if (u > 1) continue;
        // In the ring: strongest at its front, its color turning from yellow toward blue behind.
        const s = (1 - u) ** 1.3 * smooth(0, 0.04, u);
        if (s < 0.04) continue;
        const hue = Math.round((((0.155 - u * 0.535) % 1) + 1) % 1 * HUES) % HUES;
        const lev = Math.min(LEV - 1, Math.round(s * (LEV - 1)));
        add(`${hue}:${lev}`, cx, cy, pitch * 0.5 * Math.sqrt(0.2 + 0.8 * s) * 0.95);
      }
    }
    g.fillStyle = ground;
    g.fill(cover);
    for (const [key, p] of paths) {
      const [hue, lev] = key.split(':').map(Number);
      g.fillStyle = `hsla(${(hue / HUES) * 360}, 92%, ${50 + lev * 3}%, ${0.35 + (lev / (LEV - 1)) * 0.65})`;
      g.fill(p);
    }
    // The edge, once the ring has passed: a dotted line, colored where the ring left it, cooling to
    // grey and going.
    const ed = new Map();
    for (const [px, py, d] of edge) {
      const since = (R - d) / band - 0.25;
      if (since < 0) continue;
      const fade = 1 - smooth(0.4, 2.2, since + t * 1.2 - 0.3);
      if (fade < 0.03) continue;
      const grey = smooth(0, 1.2, since);
      const hue = Math.round((((0.155 - Math.min(1, since) * 0.535) % 1) + 1) % 1 * HUES) % HUES;
      const key = `${hue}:${Math.round(grey * 4)}:${Math.round(fade * 6)}`;
      let p = ed.get(key);
      if (!p) ed.set(key, (p = new Path2D()));
      p.moveTo(px + 1.1, py);
      p.arc(px, py, 1.1, 0, Math.PI * 2);
    }
    for (const [key, p] of ed) {
      const [hue, grey, fade] = key.split(':').map(Number);
      g.fillStyle = `hsla(${(hue / HUES) * 360}, ${Math.round(90 * (1 - grey / 4))}%, ${62 + grey * 4}%, ${fade / 6})`;
      g.fill(p);
    }
    if (t < 1) requestAnimationFrame(frame);
    else c.remove();
  };
  requestAnimationFrame(frame);
}

/** A wave over every window as it opens. */
function watchWindows() {
  if (typeof MutationObserver === 'undefined' || !document.body) return;
  const seen = new WeakSet();
  const check = () => {
    for (const w of document.querySelectorAll('.modal-backdrop.show .modal, .unlock-back.show .unlock')) {
      if (seen.has(w)) continue;
      seen.add(w);
      // (Once it has its size: the window grows in for a moment.)
      setTimeout(() => ditherWave(w), 60);
    }
  };
  new MutationObserver(check).observe(document.body, { subtree: true, attributes: true, attributeFilter: ['class'], childList: true });
}
if (typeof document !== 'undefined') {
  if (document.body) watchWindows();
  else document.addEventListener('DOMContentLoaded', watchWindows, { once: true });
}
