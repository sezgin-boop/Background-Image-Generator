// Tiny DOM helpers and inline icons.

/** A small "NEW" badge for recently added features. */
export function newBadge(extra = '') {
  return h('span', { class: `new-badge${extra ? ` ${extra}` : ''}`, title: 'New in Hueloop' }, 'NEW');
}

export function h(tag, attrs = {}, ...children) {
  const el = document.createElement(tag);
  for (const [k, v] of Object.entries(attrs || {})) {
    if (v == null || v === false) continue;
    if (k === 'class') el.className = v;
    else if (k === 'style' && typeof v === 'object') Object.assign(el.style, v);
    else if (k.startsWith('on') && typeof v === 'function') el.addEventListener(k.slice(2).toLowerCase(), v);
    else if (k === 'html') el.innerHTML = v;
    else if (v === true) el.setAttribute(k, '');
    else el.setAttribute(k, v);
  }
  for (const c of children.flat()) {
    if (c == null || c === false) continue;
    el.append(c instanceof Node ? c : document.createTextNode(String(c)));
  }
  return el;
}

/**
 * Write only what changed. Writing the value that is already there still makes the browser restyle
 * and lay the page out again, and the Studio's panels are brought up to date many times a second
 * while an animated design plays.
 */
export const setHidden = (el, v) => {
  if (el.hidden !== !!v) el.hidden = !!v;
};
export const setText = (el, v) => {
  if (el.textContent !== String(v)) el.textContent = v;
};
export const setVar = (el, name, v) => {
  if (el.style.getPropertyValue(name) !== v) el.style.setProperty(name, v);
};

const ICON_PATHS = {
  undo: '<path d="M9 14 4 9l5-5"/><path d="M4 9h10.5a5.5 5.5 0 0 1 0 11H11"/>',
  redo: '<path d="m15 14 5-5-5-5"/><path d="M20 9H9.5a5.5 5.5 0 0 0 0 11H13"/>',
  palette: '<circle cx="13.5" cy="6.5" r="1.5"/><circle cx="17.5" cy="10.5" r="1.5"/><circle cx="8.5" cy="7.5" r="1.5"/><circle cx="6.5" cy="12.5" r="1.5"/><path d="M12 2a10 10 0 0 0 0 20c1.1 0 2-.9 2-2 0-.5-.2-1-.5-1.3-.3-.4-.5-.8-.5-1.3 0-1.1.9-2 2-2h2.4A5.6 5.6 0 0 0 22 9.8C22 5.5 17.5 2 12 2Z"/>',
  dice: '<rect x="3" y="3" width="18" height="18" rx="3"/><circle cx="8.5" cy="8.5" r="1.2" fill="currentColor"/><circle cx="15.5" cy="15.5" r="1.2" fill="currentColor"/><circle cx="15.5" cy="8.5" r="1.2" fill="currentColor"/><circle cx="8.5" cy="15.5" r="1.2" fill="currentColor"/><circle cx="12" cy="12" r="1.2" fill="currentColor"/>',
  share: '<path d="M10 13a5 5 0 0 0 7.5.5l3-3a5 5 0 0 0-7-7l-1.7 1.7"/><path d="M14 11a5 5 0 0 0-7.5-.5l-3 3a5 5 0 0 0 7 7l1.7-1.7"/>',
  download: '<path d="M12 3v12"/><path d="m7 10 5 5 5-5"/><path d="M5 21h14"/>',
  heart: '<path d="M12 20.3s-7.6-4.6-9.4-9.3C1.3 7.7 3.4 4.3 6.9 4.3c2.1 0 3.7 1.2 5.1 3 1.4-1.8 3-3 5.1-3 3.5 0 5.6 3.4 4.3 6.7-1.8 4.7-9.4 9.3-9.4 9.3Z"/>',
  user: '<circle cx="12" cy="8" r="4"/><path d="M4 21a8 8 0 0 1 16 0"/>',
  mail: '<rect x="3" y="5" width="18" height="14" rx="2"/><path d="m3.5 6.5 8.5 6.5 8.5-6.5"/>',
  play: '<path d="M7 4.5v15a1 1 0 0 0 1.5.9l12-7.5a1 1 0 0 0 0-1.8l-12-7.5A1 1 0 0 0 7 4.5Z" fill="currentColor" stroke="none"/>',
  pause: '<rect x="6" y="4.5" width="4" height="15" rx="1" fill="currentColor" stroke="none"/><rect x="14" y="4.5" width="4" height="15" rx="1" fill="currentColor" stroke="none"/>',
  expand: '<path d="M15 3h6v6"/><path d="M9 21H3v-6"/><path d="M21 3l-7 7"/><path d="M3 21l7-7"/>',
  target: '<circle cx="12" cy="12" r="8"/><circle cx="12" cy="12" r="2.5"/><path d="M12 1v4M12 19v4M1 12h4M19 12h4"/>',
  chevron: '<path d="m6 9 6 6 6-6"/>',
  close: '<path d="M18 6 6 18M6 6l12 12"/>',
  trash: '<path d="M3 6h18"/><path d="M8 6V4h8v2"/><path d="M19 6l-1 14H6L5 6"/>',
  swap: '<path d="M7 4v16"/><path d="m3 8 4-4 4 4"/><path d="M17 20V4"/><path d="m21 16-4 4-4-4"/>',
  reverse: '<path d="M4 12h16"/><path d="m8 8-4 4 4 4"/><path d="m16 8 4 4-4 4"/>',
  distribute: '<path d="M4 4v16M20 4v16"/><rect x="9" y="8" width="6" height="8" rx="1"/>',
  cube: '<path d="M12 2.5 20.5 7v10L12 21.5 3.5 17V7Z"/><path d="M3.5 7 12 11.5 20.5 7"/><path d="M12 11.5v10"/>',
  shapes: '<circle cx="7.5" cy="7.5" r="4.5"/><rect x="13" y="13" width="8" height="8" rx="1.5"/><path d="M17 3l4 7h-8Z"/><path d="M3.5 20.5l7-7"/>',
  calendar: '<rect x="3.5" y="5" width="17" height="15.5" rx="2.5"/><path d="M3.5 10h17M8 3v4M16 3v4"/>',
  bell: '<path d="M6 16V11a6 6 0 0 1 12 0v5l1.5 2h-15Z"/><path d="M10 20.5a2.2 2.2 0 0 0 4 0"/>',
  gift: '<rect x="3.5" y="8" width="17" height="4" rx="1"/><path d="M5 12v8.5h14V12"/><path d="M12 8v12.5"/><path d="M12 8C10.5 4.5 7 4.5 7 6.5S10 8 12 8Zm0 0c1.5-3.5 5-3.5 5-1.5S14 8 12 8Z"/>',
  sparkles: '<path d="M12 3l1.8 4.7L18.5 9.5l-4.7 1.8L12 16l-1.8-4.7L5.5 9.5l4.7-1.8Z"/><path d="M19 15l.8 2.2L22 18l-2.2.8L19 21l-.8-2.2L16 18l2.2-.8Z"/>',
  keyboard: '<rect x="2" y="6" width="20" height="12" rx="2"/><path d="M6 10h.01M10 10h.01M14 10h.01M18 10h.01M7 14h10"/>',
  upload: '<path d="M12 21V9"/><path d="m7 14 5-5 5 5"/><path d="M5 3h14"/>',
  copy: '<rect x="9" y="9" width="12" height="12" rx="2"/><path d="M5 15V5a2 2 0 0 1 2-2h10"/>',
  image: '<rect x="3" y="3" width="18" height="18" rx="2"/><circle cx="9" cy="9" r="2"/><path d="m21 15-5-5L5 21"/>',
  film: '<rect x="3" y="3" width="18" height="18" rx="2"/><path d="M7 3v18M17 3v18M3 7.5h4M3 12h18M3 16.5h4M17 7.5h4M17 16.5h4"/>',
  code: '<path d="m16 18 6-6-6-6"/><path d="m8 6-6 6 6 6"/>',
  file: '<path d="M14 3H6a2 2 0 0 0-2 2v14a2 2 0 0 0 2 2h12a2 2 0 0 0 2-2V9Z"/><path d="M14 3v6h6"/>',
  eye: '<path d="M2 12s3.6-7 10-7 10 7 10 7-3.6 7-10 7S2 12 2 12Z"/><circle cx="12" cy="12" r="3"/>',
  reset: '<path d="M3 12a9 9 0 1 0 3-6.7L3 8"/><path d="M3 3v5h5"/>',
  plus: '<path d="M12 5v14M5 12h14"/>',
  arrowUp: '<path d="M12 19V5"/><path d="m5 12 7-7 7 7"/>',
  grip: '<circle cx="9" cy="6" r="1.4" fill="currentColor" stroke="none"/><circle cx="15" cy="6" r="1.4" fill="currentColor" stroke="none"/><circle cx="9" cy="12" r="1.4" fill="currentColor" stroke="none"/><circle cx="15" cy="12" r="1.4" fill="currentColor" stroke="none"/><circle cx="9" cy="18" r="1.4" fill="currentColor" stroke="none"/><circle cx="15" cy="18" r="1.4" fill="currentColor" stroke="none"/>',
  still: '<rect x="3" y="5" width="18" height="14" rx="2"/><circle cx="9" cy="10" r="1.6"/><path d="m21 16-5-5-8 8"/>',
  motion: '<circle cx="12" cy="12" r="9"/><path d="M10 8.5v7l6-3.5Z" fill="currentColor"/>',
  curve: '<path d="M3 19c4 0 5-14 9-14s5 14 9 14"/><circle cx="12" cy="5" r="1.6" fill="currentColor"/>',
  key: '<path d="M12 3.5 20.5 12 12 20.5 3.5 12Z"/>',
  keys: '<path d="M7 7.5 11.5 12 7 16.5 2.5 12Z"/><path d="M17 7.5 21.5 12 17 16.5 12.5 12Z"/>',
  wave: '<path d="M2 12c2.5-6 5.5-6 8 0s5.5 6 8 0 2-4 4-4"/>',
  music: '<path d="M9 18V5l11-2v13"/><circle cx="6" cy="18" r="3"/><circle cx="17" cy="16" r="3"/>',
  mic: '<rect x="9" y="3" width="6" height="11" rx="3"/><path d="M5 11a7 7 0 0 0 14 0"/><path d="M12 18v3"/>',
  stop: '<rect x="6" y="6" width="12" height="12" rx="2" fill="currentColor" stroke="none"/>',
  prev: '<path d="m14 6-6 6 6 6"/>',
  next: '<path d="m10 6 6 6-6 6"/>',
  phone: '<rect x="6" y="2.5" width="12" height="19" rx="2.5"/><path d="M10.5 18.5h3"/>',
  send: '<path d="M21 3 10 14"/><path d="m21 3-6.5 18-4.5-7-7-4.5z"/>',
  monitor: '<rect x="2.5" y="4" width="19" height="13" rx="2"/><path d="M8.5 21h7M12 17v4"/>',
  video: '<rect x="2.5" y="6" width="13" height="12" rx="2"/><path d="m15.5 10.5 6-3.5v10l-6-3.5"/>',
  people: '<circle cx="9" cy="8" r="3.4"/><path d="M2.8 20a6.2 6.2 0 0 1 12.4 0"/><circle cx="17" cy="9.5" r="2.7"/><path d="M15.6 14.2A5 5 0 0 1 21.6 19"/>',
  flag: '<path d="M5 21V4"/><path d="M5 4h11l-2 4 2 4H5"/>',
  globe: '<circle cx="12" cy="12" r="9"/><path d="M3 12h18"/><path d="M12 3a14 14 0 0 1 0 18a14 14 0 0 1 0-18"/>',
  grid: '<rect x="4" y="4" width="6" height="6" rx="1.5"/><rect x="14" y="4" width="6" height="6" rx="1.5"/><rect x="4" y="14" width="6" height="6" rx="1.5"/><rect x="14" y="14" width="6" height="6" rx="1.5"/>',
  lock: '<rect x="5" y="11" width="14" height="10" rx="2.5"/><path d="M8 11V8a4 4 0 0 1 8 0v3"/>',
  save: '<path d="M6 4h9l4 4v11a1 1 0 0 1-1 1H6a1 1 0 0 1-1-1V5a1 1 0 0 1 1-1z"/><path d="M8 4v5h7V4M8 20v-6h8v6"/>',
  folder: '<path d="M3 7a2 2 0 0 1 2-2h4l2 2h8a2 2 0 0 1 2 2v8a2 2 0 0 1-2 2H5a2 2 0 0 1-2-2z"/>',
  check: '<path d="M5 12.5l4.5 4.5L19 7.5"/>',
  toStart: '<path d="M6 5v14"/><path d="M18 5.5v13a.8.8 0 0 1-1.2.7l-9-6.5a.8.8 0 0 1 0-1.4l9-6.5a.8.8 0 0 1 1.2.7Z" fill="currentColor" stroke="none"/>',
  keyPrev: '<path d="m15 6-6 6 6 6"/><path d="M19 9.5 21.5 12 19 14.5 16.5 12Z" fill="currentColor" stroke="none"/>',
  keyNext: '<path d="m9 6 6 6-6 6"/><path d="M5 9.5 7.5 12 5 14.5 2.5 12Z" fill="currentColor" stroke="none"/>',
  pencil: '<path d="M4 20l1-4.5L15.5 5a2.1 2.1 0 0 1 3 3L8 18.5Z"/><path d="M13.5 7l3 3"/>',
  search: '<circle cx="11" cy="11" r="6.5"/><path d="m20 20-4.4-4.4"/>',
  rows: '<rect x="3" y="4" width="18" height="6" rx="1.5"/><rect x="3" y="14" width="18" height="6" rx="1.5"/>',
  sliders: '<path d="M4 7h9M17 7h3M4 17h3M11 17h9"/><circle cx="15" cy="7" r="2"/><circle cx="9" cy="17" r="2"/>',
  sidebar: '<rect x="3" y="4" width="18" height="16" rx="2.5"/><path d="M9 4v16"/>',
  external: '<path d="M14 4h6v6"/><path d="M20 4 11 13"/><path d="M18 14v4a2 2 0 0 1-2 2H6a2 2 0 0 1-2-2V8a2 2 0 0 1 2-2h4"/>',
  shield: '<path d="M12 3 5 6v5c0 4.5 3 8.3 7 10 4-1.7 7-5.5 7-10V6Z"/><path d="m9 12 2 2 4-4"/>',
  card: '<rect x="2.5" y="5" width="19" height="14" rx="2.5"/><path d="M2.5 10h19M6 15h4"/>',
  receipt: '<path d="M6 3h12v18l-3-2-3 2-3-2-3 2Z"/><path d="M9 8h6M9 12h6"/>',
  power: '<path d="M12 3v8"/><path d="M6.3 6.8a8 8 0 1 0 11.4 0"/>',
  unlink: '<path d="M9 17H7a5 5 0 0 1 0-10h2M15 7h2a5 5 0 0 1 4 8M8 12h3"/><path d="m3 3 18 18"/>',
  infinity: '<path d="M12 12c-2-2.7-4-4-6-4a4 4 0 0 0 0 8c2 0 4-1.3 6-4s4-4 6-4a4 4 0 0 1 0 8c-2 0-4-1.3-6-4z"/>',
  cloud: '<path d="M7 18.5h10.5a4 4 0 0 0 .6-8A6 6 0 0 0 6.6 9 4.8 4.8 0 0 0 7 18.5Z"/>',
  aurora: '<path d="M3 20V11c3-3 5 2 9-1s5-6 9-4v14"/><path d="M7 20v-6M11.5 20v-7M16 20v-9"/>',
  tag: '<path d="M3 12V4a1 1 0 0 1 1-1h8l9 9-9 9Z"/><circle cx="7.5" cy="7.5" r="1.5"/>',
  contrast: '<circle cx="12" cy="12" r="9"/><path d="M12 3a9 9 0 0 1 0 18Z" fill="currentColor"/>',
  sun: '<circle cx="12" cy="12" r="4"/><path d="M12 2.5v2M12 19.5v2M4.6 4.6l1.4 1.4M18 18l1.4 1.4M2.5 12h2M19.5 12h2M4.6 19.4 6 18M18 6l1.4-1.4"/>',
  moon: '<path d="M20.5 14.2A8.5 8.5 0 1 1 9.8 3.5a6.8 6.8 0 0 0 10.7 10.7Z"/>',
  mountain: '<path d="m2.5 19 6-9 3.5 5 2.5-3.5 7 7.5Z"/><circle cx="17" cy="6" r="2"/>',
  brush: '<path d="M19.5 3.5 10 13"/><path d="M10 13c-2.5-.5-5 1-5.2 3.8-.1 1.5-1 2.7-2.3 3.2 3.8 1 8.3-.4 8.9-4.3.2-1.1-.4-2.1-1.4-2.7Z"/>',
  city: '<path d="M3 21V11h5v10M8 21V5h7v16M15 21v-8h6v8"/><path d="M2 21h20M11 9h1M11 13h1M11 17h1"/>',
  text: '<path d="M5 6V4.5h14V6"/><path d="M12 4.5v15"/><path d="M9 19.5h6"/>',
  layers: '<path d="M12 3.5 21 8l-9 4.5L3 8Z"/><path d="m3 12 9 4.5 9-4.5"/><path d="m3 16 9 4.5 9-4.5"/>',
  layout: '<rect x="3" y="3" width="18" height="18" rx="2.5"/><path d="M3 9h18M10 9v12"/>',
  pages: '<rect x="7" y="3" width="13" height="16" rx="2"/><path d="M4 7v12a2 2 0 0 0 2 2h9"/>',
  minus: '<path d="M5 12h14"/>',
  more: '<circle cx="5.5" cy="12" r="1.3" fill="currentColor"/><circle cx="12" cy="12" r="1.3" fill="currentColor"/><circle cx="18.5" cy="12" r="1.3" fill="currentColor"/>',
  alignL: '<path d="M4 3v18"/><rect x="7" y="6" width="12" height="4" rx="1"/><rect x="7" y="14" width="7" height="4" rx="1"/>',
  alignC: '<path d="M12 3v18"/><rect x="5" y="6" width="14" height="4" rx="1"/><rect x="8" y="14" width="8" height="4" rx="1"/>',
  alignR: '<path d="M20 3v18"/><rect x="5" y="6" width="12" height="4" rx="1"/><rect x="10" y="14" width="7" height="4" rx="1"/>',
  alignT: '<path d="M3 4h18"/><rect x="6" y="7" width="4" height="12" rx="1"/><rect x="14" y="7" width="4" height="7" rx="1"/>',
  alignM: '<path d="M3 12h18"/><rect x="6" y="5" width="4" height="14" rx="1"/><rect x="14" y="8" width="4" height="8" rx="1"/>',
  alignB: '<path d="M3 20h18"/><rect x="6" y="5" width="4" height="12" rx="1"/><rect x="14" y="10" width="4" height="7" rx="1"/>',
  distH: '<path d="M4 4v16M20 4v16"/><rect x="9.5" y="7" width="5" height="10" rx="1"/>',
  distV: '<path d="M4 4h16M4 20h16"/><rect x="7" y="9.5" width="10" height="5" rx="1"/>',
  front: '<rect x="8" y="8" width="12" height="12" rx="2" fill="currentColor" fill-opacity=".25"/><path d="M4 16V6a2 2 0 0 1 2-2h10"/>',
  back: '<rect x="4" y="4" width="12" height="12" rx="2"/><path d="M8 20h10a2 2 0 0 0 2-2V8"/>',
  eyeOff: '<path d="M3 3l18 18"/><path d="M10.6 5.1A10 10 0 0 1 12 5c6.4 0 10 7 10 7a17 17 0 0 1-3.1 3.9M6.6 6.6C3.8 8.4 2 12 2 12s3.6 7 10 7a9.6 9.6 0 0 0 5.4-1.6"/><path d="M9.9 9.9a3 3 0 0 0 4.2 4.2"/>',
  unlock: '<rect x="5" y="11" width="14" height="10" rx="2.5"/><path d="M8 11V8a4 4 0 0 1 7.8-1.2"/>',
  crop: '<path d="M6 2v14a2 2 0 0 0 2 2h14"/><path d="M18 22V8a2 2 0 0 0-2-2H2"/>',
  flip: '<path d="M12 3v18"/><path d="M8 7 3 12l5 5Z"/><path d="M16 7l5 5-5 5Z" fill="currentColor"/>',
  replace: '<path d="M4 7h11l-3-3M20 17H9l3 3"/>',
  swipe: '<path d="M3 12h13M11 7l5 5-5 5M18 7l4 5-4 5"/>',
  comment: '<path d="M20.5 11.5a8.5 8.5 0 0 1-12.4 7.6L3.5 20.5l1.4-4.6A8.5 8.5 0 1 1 20.5 11.5Z"/>',
  bookmark: '<path d="M6.5 3.5h11a1 1 0 0 1 1 1v16l-6.5-4.2-6.5 4.2v-16a1 1 0 0 1 1-1Z"/>',
  bulb: '<path d="M9 18h6M10 21h4"/><path d="M12 3a6 6 0 0 0-3.6 10.8c.7.5 1.1 1.3 1.1 2.1V16h5v-.1c0-.8.4-1.6 1.1-2.1A6 6 0 0 0 12 3Z"/>',
  brand: '<path d="M12 2.8l2.3 1.7 2.8-.2.9 2.7 2.3 1.6-.9 2.7.9 2.7-2.3 1.6-.9 2.7-2.8-.2L12 21.2l-2.3-1.7-2.8.2-.9-2.7-2.3-1.6.9-2.7-.9-2.7 2.3-1.6.9-2.7 2.8.2Z"/><path d="M8.8 12.2l2.2 2.2 4.2-4.4"/>',
  aperture: '<circle cx="12" cy="12" r="9"/><path d="M14.3 3.3 9.6 11.4M20.6 9.4h-9.3M18.6 18.1l-4.6-8M9.7 20.7l4.7-8.1M3.4 14.6h9.3M5.4 5.9l4.6 8"/>',
  bug: '<rect x="7" y="7" width="10" height="13" rx="5"/><path d="M9.5 7.5a2.5 2.5 0 0 1 5 0M12 11v9M3.5 12H7M17 12h3.5M4.5 7.5l3 2M19.5 7.5l-3 2M4.5 18.5l3-2M19.5 18.5l-3-2"/>',
  // The phone tool bar's adjustments.
  grain: '<circle cx="6" cy="6" r="1.2"/><circle cx="12" cy="5" r="1.2"/><circle cx="18" cy="7" r="1.2"/><circle cx="8" cy="12" r="1.2"/><circle cx="15" cy="11" r="1.2"/><circle cx="5" cy="18" r="1.2"/><circle cx="11" cy="18" r="1.2"/><circle cx="18" cy="16" r="1.2"/>',
  drop: '<path d="M12 3c3.5 4.2 6 7.6 6 10.8A6 6 0 0 1 6 13.8C6 10.6 8.5 7.2 12 3Z"/><path d="M9.5 14.5a2.6 2.6 0 0 0 2.5 2.4" opacity=".6"/>',
  vignette: '<rect x="3" y="4" width="18" height="16" rx="3"/><ellipse cx="12" cy="12" rx="5.5" ry="4.5"/>',
  soft: '<circle cx="12" cy="12" r="3.5"/><circle cx="12" cy="12" r="7" opacity=".55"/><circle cx="12" cy="12" r="10" opacity=".25"/>',
  prism: '<path d="M12 4 3.5 19h17L12 4Z"/><path d="M20 9.5l2-1M20.5 12.5l2 0.3" opacity=".7"/>',
  gauge: '<path d="M4 17a8 8 0 1 1 16 0"/><path d="M12 17l4-5"/><circle cx="12" cy="17" r="1.3"/>',
  paper: '<path d="M6 3h9l4 4v14H6z"/><path d="M15 3v4h4M9 12h6M9 16h4"/>',
  ebb: '<path d="M3 15c3 0 3-6 6-6s3 6 6 6 3-6 6-6"/><path d="M3 19h18" opacity=".45"/>',
  ratio: '<rect x="3" y="6" width="11" height="12" rx="1.5"/><rect x="16" y="3" width="5" height="9" rx="1.2"/><path d="M16 15h5v6h-5z"/>',
};

export function icon(name, size = 16) {
  const span = document.createElement('span');
  span.className = 'icon';
  span.innerHTML = `<svg width="${size}" height="${size}" viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="1.8" stroke-linecap="round" stroke-linejoin="round" aria-hidden="true">${ICON_PATHS[name] || ''}</svg>`;
  return span;
}

let toastTimer = null;
/** A short message at the bottom. `action: { label, run }` adds a button (e.g. Undo). */
// A ring of rainbow dots over the open window or the screen, from the last press (./dither-wave.js).
export { ditherWave } from './dither-wave.js';

export function toast(message, { error = false, ms = 2600, action = null } = {}) {
  const el = document.getElementById('toast');
  if (!el) return;
  const hide = () => el.classList.remove('show');
  el.replaceChildren(message);
  if (action) {
    el.append(h('button', { type: 'button', class: 'toast-action', onclick: () => {
      hide();
      action.run();
    } }, action.label));
  }
  el.classList.toggle('has-action', !!action);
  el.classList.toggle('error', error);
  el.classList.add('show');
  clearTimeout(toastTimer);
  toastTimer = setTimeout(hide, action ? Math.max(ms, 5000) : ms);
}

function plainDownload(blob, filename) {
  const url = URL.createObjectURL(blob);
  const a = h('a', { href: url, download: filename });
  document.body.append(a);
  a.click();
  a.remove();
  setTimeout(() => URL.revokeObjectURL(url), 30000);
}

// iPhone and iPad (iPads say they are Macs, but Macs have no touch screen).
const APPLE_TOUCH = typeof navigator !== 'undefined' && (/iPhone|iPad|iPod/.test(navigator.userAgent) || (navigator.platform === 'MacIntel' && navigator.maxTouchPoints > 1));
// What the Photos app takes.
const PHOTO_TYPES = /^(image\/(png|jpeg|gif|webp|heic)|video\/(mp4|quicktime))$/;

/**
 * Pictures and videos for the Photos app, on iPhone and iPad: a download there only reaches the Files
 * app, and the share sheet (which has Save Image and Save Video) opens only straight after a tap, so
 * a window offers it once the file is ready. Resolves true once saved (either way), false if closed.
 */
export function saveSheet(files) {
  // Safari takes one download per tap, so several files go to Files as one ZIP.
  const saveToFiles = async () => {
    if (files.length === 1) return plainDownload(files[0], files[0].name);
    const { zipStore } = await import('../zip.js');
    const zip = zipStore(await Promise.all(files.map(async (f) => ({ name: f.name, data: new Uint8Array(await f.arrayBuffer()) }))));
    plainDownload(zip, `${files[0].name.replace(/(-\d+)?\.\w+$/, '')}.zip`);
  };
  const video = files.some((f) => f.type.startsWith('video/'));
  const many = files.length > 1;
  const what = video ? (many ? `${files.length} videos` : 'video') : many ? `${files.length} pictures` : 'picture';
  return new Promise((resolve) => {
    const done = (ok) => {
      back.remove();
      removeEventListener('keydown', onKey);
      resolve(ok);
    };
    const onKey = (e) => e.key === 'Escape' && done(false);
    const photos = h('button', { type: 'button', class: 'btn primary ss-photos' }, icon('download', 17), h('span', null, 'Save to Photos'));
    const filesBtn = h('button', { type: 'button', class: 'btn ss-files' }, icon('folder', 16), h('span', null, 'Save to Files'));
    const close = h('button', { type: 'button', class: 'icon-btn ss-close', 'aria-label': 'Close' }, icon('close', 16));
    const sheet = h('div', { class: 'save-sheet', role: 'dialog', 'aria-modal': 'true', 'aria-labelledby': 'ss-title' },
      close,
      h('span', { class: 'ss-icon' }, icon(video ? 'film' : 'image', 24)),
      h('h3', { id: 'ss-title' }, `Your ${what} ${many ? 'are' : 'is'} ready`),
      h('p', null, 'Tap ', h('b', null, 'Save to Photos'), ', then ', h('b', null, `Save ${many ? `${files.length} ` : ''}${video ? 'Video' : 'Image'}${many ? 's' : ''}`), ' in the next window.'),
      photos, filesBtn);
    const back = h('div', { class: 'save-sheet-backdrop' }, sheet);
    photos.addEventListener('click', async () => {
      try {
        await navigator.share({ files });
        done(true);
      } catch (e) {
        if (e.name === 'AbortError') return; // the share window was closed: choose again
        await saveToFiles();
        done(true);
      }
    });
    filesBtn.addEventListener('click', async () => {
      await saveToFiles();
      done(true);
    });
    close.addEventListener('click', () => done(false));
    back.addEventListener('click', (e) => e.target === back && done(false));
    addEventListener('keydown', onKey);
    document.body.append(back);
    photos.focus({ preventScroll: true });
  });
}

/** Whether these files go to Photos through saveSheet on this device. */
export function photosFiles(files) {
  return APPLE_TOUCH && files.length > 0 && files.every((f) => PHOTO_TYPES.test(f.type)) && !!navigator.canShare?.({ files });
}

/**
 * Save a file. Resolves true once it has been handed to the browser (or, on iPhone and iPad, saved to
 * Photos or Files: see saveSheet), false if that was declined.
 */
export async function downloadBlob(blob, filename) {
  if (APPLE_TOUCH && PHOTO_TYPES.test(blob.type)) {
    const file = new File([blob], filename, { type: blob.type });
    if (photosFiles([file])) return saveSheet([file]);
  }
  plainDownload(blob, filename);
  return true;
}

export function slug(str) {
  return String(str || 'hueloop')
    .toLowerCase()
    .replace(/[^a-z0-9]+/g, '-')
    .replace(/^-|-$/g, '') || 'hueloop';
}

const filledWith = new WeakMap();

/**
 * Fill `parent` with what `make()` returns, but only when `key` is not what it was filled for last
 * time: a button built anew under a finger loses the tap (animated designs keep syncing the panels
 * while they play), and building nothing is cheaper.
 */
export function fillOnChange(parent, key, make) {
  if (filledWith.get(parent) === key) return;
  filledWith.set(parent, key);
  parent.replaceChildren(...make());
}
