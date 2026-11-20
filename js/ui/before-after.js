// A picture before and after a style, with a bar to drag between them and a chip for each style
// (the home page's Edit section and Edit's own start screen). It plays by itself (the bar sweeps
// across, then the next style comes) until someone takes the bar or picks a chip.
//
//   const show = createBeforeAfter({ items: SHOWCASE, onTry: (item) => … });
//   host.append(show.el);

/** The styles shown: the picture as it was, as it becomes, and what to open to make it. */
export const SHOWCASE = [
  { id: 'light-letters', name: 'Light letters', before: '/samples/edit/car.webp', after: '/samples/edit/show/light-letters.webp', sample: 'car', preset: 'light-letters' },
  { id: 'glow-crosses', name: 'Glow crosses', before: '/samples/edit/mountain.webp', after: '/samples/edit/show/glow-crosses.webp', sample: 'mountain', preset: 'glow-crosses' },
  { id: 'light-dots', name: 'Light dots', before: '/samples/edit/car.webp', after: '/samples/edit/show/light-dots.webp', sample: 'car', preset: 'light-dots' },
  { id: 'amber-leds', name: 'Amber LEDs', before: '/samples/edit/show/peony-w.webp', after: '/samples/edit/show/amber-leds.webp', sample: 'peony', preset: 'amber-leds' },
  { id: 'glow-ascii', name: 'Glow ASCII', before: '/samples/edit/show/neon-w.webp', after: '/samples/edit/show/glow-ascii.webp', sample: 'neon', preset: 'glow-ascii' },
  { id: 'light-trails', name: 'Light trails', before: '/samples/edit/wave.webp', after: '/samples/edit/show/light-trails.webp', sample: 'wave', preset: 'long-exposure' },
  { id: 'halftone', name: 'Halftone', before: '/samples/edit/show/statue-w.webp', after: '/samples/edit/show/halftone.webp', sample: 'statue', style: 'halftone' },
  { id: 'pixel', name: 'Pixel art', before: '/samples/edit/show/cat-w.webp', after: '/samples/edit/show/pixel.webp', sample: 'cat', style: 'pico' },
];

const el = (tag, cls, ...kids) => {
  const e = document.createElement(tag);
  if (cls) e.className = cls;
  for (const k of kids) if (k != null) e.append(k);
  return e;
};

export function createBeforeAfter({ items = SHOWCASE, onTry = null, tryLabel = 'Try it on your photo', more = '' } = {}) {
  const after = el('img', 'ba-after');
  const beforeImg = el('img');
  const before = el('div', 'ba-before', beforeImg);
  for (const im of [after, beforeImg]) {
    im.alt = '';
    im.decoding = 'async';
    im.draggable = false;
  }
  const knob = el('span', 'ba-knob');
  knob.innerHTML = '<svg viewBox="0 0 24 24" width="18" height="18" fill="none" stroke="currentColor" stroke-width="2" stroke-linecap="round" stroke-linejoin="round" aria-hidden="true"><path d="m9 7-5 5 5 5M15 7l5 5-5 5"/></svg>';
  const bar = el('div', 'ba-bar', knob);
  bar.setAttribute('role', 'slider');
  bar.setAttribute('tabindex', '0');
  bar.setAttribute('aria-label', 'Drag to compare before and after');
  const name = el('b', 'ba-name');
  const frame = el('div', 'ba-frame', after, before, bar, el('span', 'ba-tag ba-tag-before', 'Before'), el('span', 'ba-tag ba-tag-after', 'After'), name);
  const chips = items.map((it, i) => {
    const b = el('button', 'ba-chip', it.name);
    b.type = 'button';
    b.addEventListener('click', () => {
      hold();
      show(i);
    });
    return b;
  });
  const tryBtn = onTry ? el('button', 'ba-try', tryLabel) : null;
  if (tryBtn) {
    tryBtn.type = 'button';
    tryBtn.addEventListener('click', () => onTry(items[cur]));
  }
  const moreEl = more ? el('span', 'ba-more', more) : null;
  const root = el('div', 'ba', frame, el('div', 'ba-row', el('div', 'ba-chips', ...chips), moreEl, tryBtn));

  let cur = -1;
  let x = 0.5;
  let heldUntil = 0;
  let timer = 0;
  const hold = (ms = 12000) => {
    heldUntil = performance.now() + ms;
  };
  const set = (v, glide = false) => {
    x = Math.max(0.03, Math.min(0.97, v));
    frame.classList.toggle('glide', glide);
    frame.style.setProperty('--x', `${(x * 100).toFixed(2)}%`);
    bar.setAttribute('aria-valuenow', String(Math.round(x * 100)));
  };
  function show(i) {
    cur = (i + items.length) % items.length;
    const it = items[cur];
    beforeImg.src = it.before;
    after.src = it.after;
    name.textContent = it.name;
    chips.forEach((c, k) => c.classList.toggle('on', k === cur));
    revealChip(chips[cur]);
    // The picture as it was, then the style sweeps over it.
    set(0.9);
    setTimeout(() => set(0.36, true), 380);
    // The next one's pictures, ready before they are needed.
    const nx = items[(cur + 1) % items.length];
    new Image().src = nx.after;
    new Image().src = nx.before;
  }
  // The chosen chip, brought into view by scrolling the row of chips sideways only. (scrollIntoView
  // would scroll the page too, pulling it down to the showcase every few seconds while it plays.)
  function revealChip(c) {
    const row = c.parentElement;
    if (!row || row.scrollWidth <= row.clientWidth + 1) return;
    const rr = row.getBoundingClientRect();
    const cr = c.getBoundingClientRect();
    if (cr.left >= rr.left && cr.right <= rr.right) return;
    row.scrollTo({ left: row.scrollLeft + (cr.left - rr.left) - (rr.width - cr.width) / 2, behavior: 'smooth' });
  }
  const at = (e) => {
    const r = frame.getBoundingClientRect();
    return (e.clientX - r.left) / Math.max(1, r.width);
  };
  frame.addEventListener('pointerdown', (e) => {
    e.preventDefault();
    frame.setPointerCapture(e.pointerId);
    hold();
    set(at(e));
    const move = (ev) => {
      hold();
      set(at(ev));
    };
    const up = () => {
      frame.removeEventListener('pointermove', move);
      frame.removeEventListener('pointerup', up);
      frame.removeEventListener('pointercancel', up);
    };
    frame.addEventListener('pointermove', move);
    frame.addEventListener('pointerup', up);
    frame.addEventListener('pointercancel', up);
  });
  bar.addEventListener('keydown', (e) => {
    if (e.key === 'ArrowLeft') set(x - 0.05);
    if (e.key === 'ArrowRight') set(x + 0.05);
    hold();
  });
  function start() {
    if (timer) return;
    if (cur < 0) show(0);
    timer = setInterval(() => {
      if (performance.now() < heldUntil || document.hidden || !root.isConnected || !root.offsetParent) return;
      show(cur + 1);
    }, 4600);
  }
  function stop() {
    clearInterval(timer);
    timer = 0;
  }
  return { el: root, start, stop, show };
}
