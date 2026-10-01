// Layouts on phones: the panels and the inspector are sheets over the board, from the bottom.
// A grab bar on top of each (and its title) drags it taller or shorter; let go and it settles at
// a third, half or nearly all of the room above the tabs. Dragged down to the bottom it goes
// away; a tap on the bar switches between half and tall. The size is remembered for next time.

import { h } from '../ui/dom.js';

const SIZES = ['low', 'half', 'tall'];
const SHARE = { low: 0.36, half: 0.6, tall: 1 };
// Where a drag may start: the bar, a panel's title row, the inspector's header (not its buttons).
const HANDLES = '.lp-grip, .view-title-row, .lp-insp-head';
const NOT_HANDLES = 'button, input, select, textarea, a, label, [contenteditable], .segmented, .cat-strip, .lp-quick';

/**
 * Make `sheet` resizable on narrow screens. `key` names its remembered size, `onClose` puts it
 * away, `gripHost` is where the bar goes (default: the sheet itself).
 */
export function sheetGrip(sheet, { key, onClose, gripHost = sheet }) {
  const narrow = window.matchMedia('(max-width: 1000px)');
  const grip = h('div', { class: 'lp-grip', role: 'button', tabindex: '0', 'aria-label': 'Drag to resize the panel, tap to make it taller or shorter', title: 'Drag up or down' });
  gripHost.prepend(grip);
  const storeKey = `hueloop:sheet:${key}`;
  let size = '';
  try {
    size = localStorage.getItem(storeKey) || '';
  } catch {
    /* no storage: the default size */
  }
  if (!SIZES.includes(size)) size = '';

  /** Room for the sheet: from the top bar's bottom to the sheet's own bottom (the tabs' top). */
  function room() {
    const top = document.querySelector('.topbar')?.getBoundingClientRect().bottom || 52;
    const bottom = sheet.getBoundingClientRect().bottom || window.innerHeight - 58;
    return Math.max(160, bottom - top - 8);
  }
  const px = (s) => Math.round(Math.max(150, room() * SHARE[s]));

  function apply() {
    if (!narrow.matches || !size) {
      sheet.style.removeProperty('--sheet-h');
      sheet.classList.remove('sized');
      return;
    }
    sheet.style.setProperty('--sheet-h', `${px(size)}px`);
    sheet.classList.add('sized');
  }
  function setSize(s) {
    size = s;
    try {
      localStorage.setItem(storeKey, s);
    } catch {
      /* not kept: fine for this visit */
    }
    apply();
  }

  // ---- dragging
  let drag = null;
  sheet.addEventListener('pointerdown', (e) => {
    if (!narrow.matches || e.button > 0) return;
    const handle = e.target.closest(HANDLES);
    if (!handle || !sheet.contains(handle) || (e.target.closest(NOT_HANDLES) && !e.target.closest('.lp-grip'))) return;
    // No text selection or native drag of whatever is under the finger: this is the sheet's drag.
    e.preventDefault();
    drag = { id: e.pointerId, y0: e.clientY, h0: sheet.getBoundingClientRect().height, moved: false, onGrip: !!e.target.closest('.lp-grip'), t: performance.now(), y: e.clientY, v: 0 };
    // Followed on the whole window: the finger (or mouse) soon leaves the sheet's edge.
    window.addEventListener('pointermove', move, { passive: false });
    window.addEventListener('pointerup', end);
    window.addEventListener('pointercancel', end);
  });
  function move(e) {
    if (!drag || e.pointerId !== drag.id) return;
    const dy = e.clientY - drag.y0;
    if (!drag.moved) {
      if (Math.abs(dy) < 6) return;
      drag.moved = true;
      sheet.classList.add('dragging');
    }
    e.preventDefault();
    const now = performance.now();
    // How fast it is going (px per ms, down is positive), smoothed.
    drag.v = drag.v * 0.6 + ((e.clientY - drag.y) / Math.max(1, now - drag.t)) * 0.4;
    drag.t = now;
    drag.y = e.clientY;
    const hgt = Math.min(room(), Math.max(60, drag.h0 - dy));
    sheet.style.setProperty('--sheet-h', `${hgt}px`);
    sheet.classList.add('sized');
  }
  function end(e) {
    if (!drag || e.pointerId !== drag.id) return;
    const d = drag;
    drag = null;
    window.removeEventListener('pointermove', move);
    window.removeEventListener('pointerup', end);
    window.removeEventListener('pointercancel', end);
    sheet.classList.remove('dragging');
    if (!d.moved) {
      // A tap on the bar: half <-> tall.
      if (d.onGrip && e.type === 'pointerup') setSize(size === 'tall' ? 'half' : 'tall');
      return;
    }
    // The click that follows this drag is not a tap on whatever it started on.
    sheet.dataset.dragged = '1';
    setTimeout(() => delete sheet.dataset.dragged, 0);
    const hgt = sheet.getBoundingClientRect().height;
    const r = room();
    // Flicked down, or dragged below the smallest size: put it away (it opens at its last size).
    if ((d.v > 0.9 && hgt < r * 0.55) || hgt < r * SHARE.low * 0.62) {
      apply();
      onClose?.();
      return;
    }
    // A flick up goes all the way; otherwise the nearest size.
    const next = d.v < -0.9 ? 'tall' : SIZES.reduce((a, b) => (Math.abs(px(b) - hgt) < Math.abs(px(a) - hgt) ? b : a));
    setSize(next);
  }
  // A drag from the title or the bar never also clicks what it started on (or what it ended over).
  window.addEventListener('click', (e) => {
    if (sheet.dataset.dragged) {
      e.stopPropagation();
      e.preventDefault();
      delete sheet.dataset.dragged;
    }
  }, true);

  grip.addEventListener('keydown', (e) => {
    const i = SIZES.indexOf(size || 'half');
    if (e.key === 'ArrowUp') setSize(SIZES[Math.min(SIZES.length - 1, i + 1)]);
    else if (e.key === 'ArrowDown') {
      if (i === 0) onClose?.();
      else setSize(SIZES[i - 1]);
    } else if (e.key === 'Enter' || e.key === ' ') setSize(size === 'tall' ? 'half' : 'tall');
    else return;
    e.preventDefault();
  });

  window.addEventListener('resize', apply);
  narrow.addEventListener?.('change', apply);
  apply();
  return { apply, setSize };
}

/**
 * On narrow screens the board makes room for the open sheet: it ends where the sheet begins, so
 * the page fits (and stays in view) above it and changes made in the sheet show as they happen.
 * When a sheet is so tall that hardly any board would be left, the board stays whole under it.
 */
export function fitBoardAbove(stage, boardEl, sheets) {
  const narrow = window.matchMedia('(max-width: 1000px)');
  let timer = 0;
  let last = -1;
  function fit() {
    timer = 0;
    // While a sheet is being dragged the board waits: it lays out again once the sheet settles.
    if (sheets.some((s) => s.classList.contains('dragging'))) return;
    let cover = 0;
    if (narrow.matches) {
      const st = stage.getBoundingClientRect();
      let top = st.bottom;
      for (const s of sheets) {
        if (getComputedStyle(s).display === 'none') continue;
        const r = s.getBoundingClientRect();
        if (r.height > 0) top = Math.min(top, r.top);
      }
      cover = Math.max(0, Math.round(st.bottom - top));
      if (st.height - cover < 150) cover = 0;
    }
    if (cover === last) return;
    last = cover;
    boardEl.style.bottom = cover ? `${cover}px` : '';
  }
  const later = () => {
    clearTimeout(timer);
    timer = setTimeout(fit, 70);
  };
  const ro = new ResizeObserver(later);
  sheets.forEach((s) => ro.observe(s));
  ro.observe(stage);
  // Opening or closing a sheet shows or hides it (no size change to observe on the way out).
  new MutationObserver(later).observe(document.body, { attributes: true, attributeFilter: ['class'] });
  sheets.forEach((s) => s.addEventListener('transitionend', later));
  window.addEventListener('pointerup', later);
  narrow.addEventListener?.('change', later);
  later();
  return { fit };
}
