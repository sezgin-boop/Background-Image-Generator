// Preview on a device: draws a phone lock screen, a home screen, a desktop, a video call or a website
// hero over the canvas, so you can check that clocks, icons and people don't cover the design.
// Only the preview shows it; exports never include it.

import { h, icon, toast } from './dom.js';
import { ALL_SIZES } from '../presets.js';

export const DEVICE_MODES = [
  { value: 'off', label: 'No preview', icon: 'eye' },
  { value: 'lock', label: 'Phone lock screen', icon: 'phone', shape: 'tall', size: 'iphone' },
  { value: 'home', label: 'Phone home screen', icon: 'grid', shape: 'tall', size: 'iphone' },
  { value: 'desktop', label: 'Desktop', icon: 'monitor', shape: 'wide', size: 'fhd' },
  { value: 'call', label: 'Video call', icon: 'video', shape: 'wide', size: 'call' },
  { value: 'web', label: 'Website hero', icon: 'globe', shape: 'wide', size: 'fhd' },
];

const MONTHS = ['January', 'February', 'March', 'April', 'May', 'June', 'July', 'August', 'September', 'October', 'November', 'December'];
const DAYS = ['Sunday', 'Monday', 'Tuesday', 'Wednesday', 'Thursday', 'Friday', 'Saturday'];

function lockScreen() {
  const now = new Date();
  const time = `${now.getHours() % 12 || 12}:${String(now.getMinutes()).padStart(2, '0')}`;
  return [
    h('div', { class: 'dv-status' }, h('span', null, time), h('span', { class: 'dv-status-r' }, '●●● ▮')),
    h('div', { class: 'dv-lock-date' }, `${DAYS[now.getDay()]}, ${MONTHS[now.getMonth()]} ${now.getDate()}`),
    h('div', { class: 'dv-lock-time' }, time),
    h('div', { class: 'dv-lock-bottom' }, h('span', { class: 'dv-round' }), h('span', { class: 'dv-round' })),
    h('div', { class: 'dv-home-bar' }),
  ];
}

function homeScreen() {
  const apps = Array.from({ length: 20 }, () => h('span', { class: 'dv-app' }));
  const dock = Array.from({ length: 4 }, () => h('span', { class: 'dv-app' }));
  return [
    h('div', { class: 'dv-status' }, h('span', null, '9:41'), h('span', { class: 'dv-status-r' }, '●●● ▮')),
    h('div', { class: 'dv-apps' }, apps),
    h('div', { class: 'dv-dock' }, dock),
    h('div', { class: 'dv-home-bar' }),
  ];
}

function desktop() {
  const icons = Array.from({ length: 9 }, () => h('span', { class: 'dv-dock-icon' }));
  return [
    h('div', { class: 'dv-menubar' }, h('b', null, '●'), h('span', null, 'Finder'), h('span', null, 'File'), h('span', null, 'Edit'), h('span', null, 'View'), h('span', { class: 'dv-menubar-r' }, 'Tue 9:41')),
    h('div', { class: 'dv-window' }, h('div', { class: 'dv-window-bar' }, h('i'), h('i'), h('i'))),
    h('div', { class: 'dv-desk-dock' }, icons),
  ];
}

function videoCall() {
  const svg = '<svg viewBox="0 0 100 100" preserveAspectRatio="xMidYMax meet" aria-hidden="true"><circle cx="50" cy="42" r="17"/><path d="M14 100c2-24 17-36 36-36s34 12 36 36Z"/></svg>';
  const person = h('div', { class: 'dv-person' });
  person.innerHTML = svg;
  return [
    person,
    h('div', { class: 'dv-name' }, 'You'),
    h('div', { class: 'dv-call-bar' }, h('span', { class: 'dv-call-btn' }), h('span', { class: 'dv-call-btn' }), h('span', { class: 'dv-call-btn' }), h('span', { class: 'dv-call-btn end' })),
  ];
}

function website() {
  return [
    h('div', { class: 'dv-nav' }, h('b', null, 'Brand'), h('span', null, 'Product'), h('span', null, 'Pricing'), h('span', null, 'About'), h('span', { class: 'dv-nav-btn' }, 'Sign up')),
    h('div', { class: 'dv-hero' },
      h('div', { class: 'dv-hero-title' }, 'Make something beautiful'),
      h('div', { class: 'dv-hero-sub' }, 'A short line that explains what you do, sitting right on your background.'),
      h('span', { class: 'dv-hero-btn' }, 'Get started')),
  ];
}

const BUILD = { lock: lockScreen, home: homeScreen, desktop, call: videoCall, web: website };

export function createDevicePreview({ store, frame, button }) {
  const layer = h('div', { class: 'device-mock', 'aria-hidden': 'true' });
  frame.insertBefore(layer, frame.querySelector('.overlay'));
  let mode = 'off';
  let menuEl = null;
  let clock = 0;

  function render() {
    layer.className = `device-mock dv-${mode}`;
    layer.replaceChildren(...(BUILD[mode]?.() || []));
    layer.hidden = mode === 'off';
    button.classList.toggle('active', mode !== 'off');
    clearInterval(clock);
    if (mode === 'lock') clock = setInterval(render, 30000);
  }

  function set(next) {
    const m = DEVICE_MODES.find((d) => d.value === next) || DEVICE_MODES[0];
    mode = m.value;
    // Match the canvas to the device, so the preview shows the real framing.
    const { width: w, height: hh } = store.state.canvas;
    if (m.shape && (m.shape === 'tall') !== hh > w) {
      const size = ALL_SIZES.find((s) => s.id === m.size);
      if (size) {
        store.update((s) => {
          s.canvas.preset = size.id;
          s.canvas.width = size.w;
          s.canvas.height = size.h;
        }, { path: 'canvas' });
        store.commit?.();
        toast(`Canvas set to ${size.label} (${size.w}×${size.h}) to match the preview`, { ms: 3500 });
      }
    }
    render();
  }

  function closeMenu() {
    menuEl?.remove();
    menuEl = null;
    document.removeEventListener('pointerdown', outside, true);
  }
  function outside(e) {
    if (menuEl && !menuEl.contains(e.target) && e.target !== button && !button.contains(e.target)) closeMenu();
  }
  function openMenu() {
    if (menuEl) return closeMenu();
    menuEl = h('div', { class: 'key-menu device-menu', role: 'menu' },
      h('div', { class: 'menu-title' }, 'Preview on a device'),
      DEVICE_MODES.map((d) => h('button', {
        type: 'button', class: `menu-item${d.value === mode ? ' checked' : ''}`, role: 'menuitemradio', 'aria-checked': String(d.value === mode),
        onclick: () => {
          closeMenu();
          set(d.value);
        },
      }, icon(d.icon, 14), d.label)),
      h('div', { class: 'menu-note' }, 'Only shown here. Exports never include it.'));
    document.body.append(menuEl);
    const r = button.getBoundingClientRect();
    const mr = menuEl.getBoundingClientRect();
    menuEl.style.left = `${Math.max(8, Math.min(window.innerWidth - mr.width - 8, r.right - mr.width))}px`;
    menuEl.style.top = `${r.bottom + 4}px`;
    document.addEventListener('pointerdown', outside, true);
  }
  button.addEventListener('click', openMenu);
  document.addEventListener('keydown', (e) => e.key === 'Escape' && closeMenu());
  render();
  return { set, get mode() { return mode; } };
}
