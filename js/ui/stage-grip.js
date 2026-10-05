// The studio on phones: a grab bar under the pinned preview. Drag it down for a bigger preview,
// up for more room for the controls; a tap switches between the usual size and a big one. The
// size is remembered for next time.

import { h } from './dom.js';

const KEY = 'hueloop:stage-h';
const MIN = 0.24; // shares of the screen's height
const MAX = 0.72;
const USUAL = 0.4;
const BIG = 0.62;

export function stageGrip(stage) {
  const narrow = window.matchMedia('(max-width: 1000px)');
  const root = document.documentElement;
  const grip = h('div', { class: 'stage-grip', role: 'button', tabindex: '0', 'aria-label': 'Drag to make the preview bigger or smaller, tap to switch sizes', title: 'Drag up or down' });
  stage.append(grip);
  let share = null;
  try {
    const v = parseFloat(localStorage.getItem(KEY));
    if (Number.isFinite(v)) share = Math.min(MAX, Math.max(MIN, v));
  } catch {
    /* no storage: the usual size */
  }

  function apply() {
    if (!narrow.matches || share == null) root.style.removeProperty('--m-stage');
    else root.style.setProperty('--m-stage', `${(share * 100).toFixed(1)}dvh`);
  }
  function save() {
    try {
      if (share == null) localStorage.removeItem(KEY);
      else localStorage.setItem(KEY, share.toFixed(3));
    } catch {
      /* not kept: fine for this visit */
    }
  }

  let drag = null;
  let raf = 0;
  grip.addEventListener('pointerdown', (e) => {
    if (!narrow.matches || e.button > 0) return;
    e.preventDefault();
    drag = { id: e.pointerId, y0: e.clientY, h0: stage.getBoundingClientRect().height, moved: false };
    grip.classList.add('dragging');
    window.addEventListener('pointermove', move, { passive: false });
    window.addEventListener('pointerup', end);
    window.addEventListener('pointercancel', end);
  });
  function move(e) {
    if (!drag || e.pointerId !== drag.id) return;
    const dy = e.clientY - drag.y0;
    if (!drag.moved && Math.abs(dy) < 5) return;
    drag.moved = true;
    e.preventDefault();
    share = Math.min(MAX, Math.max(MIN, (drag.h0 + dy) / window.innerHeight));
    // At most once a frame: the preview is drawn again at its new size.
    if (!raf) raf = requestAnimationFrame(() => {
      raf = 0;
      apply();
    });
  }
  function end(e) {
    if (!drag || e.pointerId !== drag.id) return;
    const moved = drag.moved;
    drag = null;
    grip.classList.remove('dragging');
    window.removeEventListener('pointermove', move);
    window.removeEventListener('pointerup', end);
    window.removeEventListener('pointercancel', end);
    if (!moved && e.type === 'pointerup') share = (share ?? USUAL) >= (USUAL + BIG) / 2 ? USUAL : BIG;
    apply();
    save();
  }
  grip.addEventListener('keydown', (e) => {
    if (e.key === 'ArrowDown') share = Math.min(MAX, (share ?? USUAL) + 0.06);
    else if (e.key === 'ArrowUp') share = Math.max(MIN, (share ?? USUAL) - 0.06);
    else if (e.key === 'Enter' || e.key === ' ') share = (share ?? USUAL) >= (USUAL + BIG) / 2 ? USUAL : BIG;
    else return;
    e.preventDefault();
    apply();
    save();
  });
  narrow.addEventListener?.('change', apply);
  apply();
}
