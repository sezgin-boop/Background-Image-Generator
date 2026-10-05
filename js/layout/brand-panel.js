// Layouts: the Brand panel. Your logo, your colors and your fonts, set once: templates are built
// with them from then on, and a button puts them on the layout you already have. Your name, handle
// and website are here too (templates write them wherever they say {name}, {handle} or {site}).

import { h, icon, toast } from '../ui/dom.js';
import { colorInput } from '../ui/controls.js';
import { FONTS, loadFont } from '../layers.js';
import { palettesFromImage } from '../palettes.js';
import { hexToOklch } from '../color.js';
import { fontPicker } from './font-picker.js';
import { nearestWeight } from './brand.js';
import { hasKit, MAX_BRAND_COLORS } from './doc.js';

const LOGO_TYPES = 'image/png,image/svg+xml,image/webp,image/jpeg';
const fontLabel = (id) => FONTS.find((f) => f.id === id)?.label || '';
const fontCss = (id) => FONTS.find((f) => f.id === id)?.css || '';

/** A logo's own colors, the most colorful first (that one becomes your main color). */
function logoColors(img) {
  const p = palettesFromImage(img, 'Logo')[0];
  if (!p) return [];
  const cols = p.colors.map((c) => {
    const [L, C, hh] = hexToOklch(c);
    return { c, L, C, h: hh };
  });
  const keep = cols.filter((x) => x.L < 0.96);
  const colorful = keep.filter((x) => x.C > 0.04).sort((a, b) => b.C - a.C);
  const plain = keep.filter((x) => x.C <= 0.04).sort((a, b) => a.L - b.L);
  // Soft edges blend a logo's colors with its background: a paler copy of a color already
  // picked (same hue, a little lighter) is one of those, not a color of its own.
  const picked = [];
  const hueGap = (a, b) => Math.min(Math.abs(a - b), 360 - Math.abs(a - b));
  for (const x of [...colorful, ...plain]) {
    const same = picked.some((y) => (x.C > 0.04 && y.C > 0.04 ? hueGap(x.h, y.h) < 28 && Math.abs(x.L - y.L) < 0.22 : Math.abs(x.L - y.L) < 0.12 && Math.abs(x.C - y.C) < 0.05));
    if (!same) picked.push(x);
  }
  return picked.map((x) => x.c).slice(0, 4);
}

export function createBrandPanel({ getBrand, brandKit, actions, store, account, setView }) {
  const set = (patch, what = 'look') => {
    if (!brandKit.set(patch, what) && getBrand().logo) toast('Your brand kit is too large to keep in this browser: try a smaller logo', { error: true, ms: 5000 });
  };

  // ---- logo
  const file = h('input', { type: 'file', accept: LOGO_TYPES, hidden: true });
  const logoImg = h('img', { class: 'lp-bk-logo-img', alt: 'Your logo' });
  const logoEmpty = h('span', { class: 'lp-bk-logo-empty' }, icon('upload', 18), h('b', null, 'Add your logo'), h('small', null, 'PNG with a see-through background or SVG'));
  const logoBox = h('button', { type: 'button', class: 'lp-bk-logo', title: 'Add or replace your logo', onclick: () => file.click() }, logoImg, logoEmpty);
  const removeLogo = h('button', { type: 'button', class: 'btn small', onclick: () => brandKit.removeLogo() }, icon('trash', 13), h('span', null, 'Remove'));
  const replaceLogo = h('button', { type: 'button', class: 'btn small', onclick: () => file.click() }, icon('replace', 13), h('span', null, 'Replace'));
  const fromLogo = h('button', { type: 'button', class: 'btn small', title: 'Your colors from your logo', onclick: () => colorsFromLogo() }, icon('palette', 13), h('span', null, 'Colors from logo'));
  const logoBtns = h('div', { class: 'btn-row lp-bk-logo-btns' }, replaceLogo, removeLogo);
  async function takeLogo(f) {
    if (!f) return;
    if (!/^image\//.test(f.type) && !/\.(png|svg|webp|jpe?g)$/i.test(f.name)) {
      toast('That file is not a picture', { error: true });
      return;
    }
    if (f.size > 8 * 1024 * 1024) {
      toast('That logo file is over 8 MB', { error: true });
      return;
    }
    try {
      const hadColors = getBrand().colors.length > 0;
      await brandKit.setLogo(f);
      toast('Your logo is in your brand kit');
      // No colors yet: take them from the logo.
      if (!hadColors) colorsFromLogo(true);
    } catch (e) {
      toast(e.message || 'That logo could not be opened', { error: true, ms: 5000 });
    }
  }
  file.addEventListener('change', () => {
    takeLogo(file.files[0]);
    file.value = '';
  });
  logoBox.addEventListener('dragover', (e) => {
    e.preventDefault();
    logoBox.classList.add('drop');
  });
  logoBox.addEventListener('dragleave', () => logoBox.classList.remove('drop'));
  logoBox.addEventListener('drop', (e) => {
    e.preventDefault();
    e.stopPropagation();
    logoBox.classList.remove('drop');
    takeLogo(e.dataTransfer?.files?.[0]);
  });
  async function colorsFromLogo(quiet = false) {
    const url = getBrand().logo;
    if (!url) return;
    const img = new Image();
    img.src = url;
    try {
      await img.decode();
    } catch {
      return;
    }
    const cols = logoColors(img);
    if (!cols.length) {
      if (!quiet) toast('No colors to take from this logo');
      return;
    }
    set({ colors: cols });
    toast(quiet ? 'Your colors are from your logo: change them any time' : 'Your colors are from your logo');
  }

  // ---- switches
  function switchRow(key, label) {
    const inp = h('input', { type: 'checkbox', role: 'switch' });
    inp.addEventListener('change', () => set({ [key]: inp.checked }));
    const el = h('label', { class: 'lp-switch small lp-bk-switch' }, inp, h('span', { class: 'lp-switch-ui' }), h('span', null, label));
    return { el, sync: () => (inp.checked = !!getBrand()[key]) };
  }
  const useLogo = switchRow('useLogo', 'Put my logo on templates');
  const useColors = switchRow('useColors', 'Use my main color in templates');
  const useFonts = switchRow('useFonts', 'Use my fonts in templates');

  // ---- colors
  const colorRow = h('div', { class: 'lp-bk-colors' });
  const addColor = h('button', { type: 'button', class: 'lp-bk-add', title: 'Add a color', 'aria-label': 'Add a color', onclick: () => {
    const cols = getBrand().colors;
    if (cols.length >= MAX_BRAND_COLORS) return;
    const next = ['#3050ff', '#ff5a36', '#15151a', '#f4efe6', '#2bb673', '#ffc93c'].find((c) => !cols.includes(c)) || '#888888';
    set({ colors: [...cols, next] });
  } }, icon('plus', 16));
  let colorKey = '';
  function renderColors() {
    const cols = getBrand().colors;
    const key = cols.join();
    if (key === colorKey && colorRow.childElementCount) return;
    colorKey = key;
    colorRow.replaceChildren(...cols.map((c, i) => {
      const ci = colorInput({
        value: c,
        label: i === 0 ? 'Main color' : `Color ${i + 1}`,
        onInput: () => {},
        onChange: (v) => {
          const list = [...getBrand().colors];
          list[i] = v.toLowerCase();
          set({ colors: list });
        },
      });
      const del = h('button', { type: 'button', class: 'lp-bk-del', title: 'Remove this color', 'aria-label': 'Remove this color', onclick: () => set({ colors: getBrand().colors.filter((_, j) => j !== i) }) }, icon('close', 11));
      const first = i > 0 ? h('button', { type: 'button', class: 'lp-bk-main', title: 'Make this your main color', onclick: () => {
        const list = [...getBrand().colors];
        list.unshift(...list.splice(i, 1));
        set({ colors: list });
      } }, 'Make main') : h('span', { class: 'lp-bk-main is' }, 'Main');
      return h('div', { class: `lp-bk-color${i === 0 ? ' main' : ''}` }, ci.el, first, del);
    }), ...(cols.length < MAX_BRAND_COLORS ? [addColor] : []));
  }

  // ---- fonts
  const headingPick = fontPicker({ label: 'Headings', get: () => getBrand().heading, set: (id) => set({ heading: id }), empty: 'Each template’s own' });
  const bodyPick = fontPicker({ label: 'Text', get: () => getBrand().body, set: (id) => set({ body: id }), empty: 'Each template’s own' });
  const sampleHead = h('div', { class: 'lp-bk-sample-h' }, 'Big news');
  const sampleBody = h('div', { class: 'lp-bk-sample-b' }, 'A line of text in your brand, the way your posts will read.');
  const sample = h('div', { class: 'lp-bk-sample' }, sampleHead, sampleBody);

  // ---- details
  const fields = [['name', 'Name', 'Your business or your name'], ['handle', 'Handle', '@yourhandle'], ['site', 'Website', 'yourwebsite.com']].map(([k, label, ph]) => {
    const inp = h('input', { type: 'text', class: 'lp-input', maxlength: 60, spellcheck: 'false', placeholder: ph, 'data-k': k, 'aria-label': label });
    inp.addEventListener('change', () => brandKit.set({ [k]: inp.value.trim() }, 'details'));
    return { k, inp, el: h('label', null, h('span', null, label), inp) };
  });

  // ---- apply
  const applyBtn = h('button', { type: 'button', class: 'btn primary lp-bk-apply', onclick: async () => {
    applyBtn.disabled = true;
    try {
      const n = await actions.applyBrand();
      if (n) toast(n === 1 ? 'Your brand is on this page' : `Your brand is on all ${n} pages`, { action: { label: 'Undo', run: () => store.undo() } });
      else toast('Pick a template first: your brand goes on pages made from templates', { ms: 4200 });
    } finally {
      applyBtn.disabled = false;
    }
  } }, icon('brand', 15), h('span', null, 'Put my brand on this layout'));
  const status = h('p', { class: 'lp-bk-status' });
  const signIn = h('button', { type: 'button', class: 'link-btn', onclick: () => account?.requestSignIn('Sign in to keep your brand kit with your account, on every device.') }, 'Sign in');

  const body = h('div', { class: 'view-body lp-pad lp-bk' },
    h('p', { class: 'lp-bk-lead' }, 'Add your logo, colors and fonts once. Every template you pick uses them, and writes in your name and handle.'),
    h('div', { class: 'subhead' }, 'Logo'),
    logoBox, logoBtns, useLogo.el,
    h('div', { class: 'subhead' }, 'Colors'),
    colorRow,
    h('div', { class: 'btn-row lp-bk-color-btns' }, fromLogo),
    h('p', { class: 'note' }, 'The first is your main color: templates use it for buttons, highlights and lines. All of them are one click away in every color picker.'),
    useColors.el,
    h('div', { class: 'subhead' }, 'Fonts'),
    headingPick.el, bodyPick.el, sample, useFonts.el,
    h('div', { class: 'subhead' }, 'Your details'),
    h('div', { class: 'lp-brand' }, ...fields.map((f) => f.el)),
    h('div', { class: 'lp-bk-foot' },
      applyBtn,
      h('p', { class: 'note' }, 'Templates you pick from now on use your brand. This puts it on the pages you already have, keeping your words and photos (Undo brings them back).'),
      status),
    file);

  function syncStatus() {
    const s = brandKit.status;
    status.replaceChildren();
    if (!account?.enabled) {
      status.append(icon('lock', 12), 'Kept in this browser');
    } else if (!account.signedIn) {
      status.append(icon('cloud', 12), 'Kept in this browser. ', signIn, ' to use it on every device.');
    } else {
      status.append(icon('cloud', 12), s === 'saving' ? 'Saving to your account…' : s === 'error' ? 'Couldn’t save to your account: it will try again on your next change' : 'Kept with your account, on every device');
    }
  }

  function sync() {
    const b = getBrand();
    logoBox.classList.toggle('has', !!b.logo);
    if (b.logo && logoImg.getAttribute('src') !== b.logo) logoImg.src = b.logo;
    if (!b.logo) logoImg.removeAttribute('src');
    logoBtns.hidden = !b.logo;
    fromLogo.hidden = !b.logo;
    useLogo.el.hidden = !b.logo;
    useColors.el.hidden = !b.colors.length;
    useFonts.el.hidden = !(b.heading || b.body);
    [useLogo, useColors, useFonts].forEach((s) => s.sync());
    renderColors();
    headingPick.sync();
    bodyPick.sync();
    sampleHead.style.fontFamily = fontCss(b.heading);
    sampleHead.style.fontWeight = b.heading ? String(nearestWeight(b.heading, 800)) : '800';
    sampleBody.style.fontFamily = fontCss(b.body);
    sample.style.setProperty('--bk-main', b.colors[0] || '');
    sample.classList.toggle('has-main', !!b.colors[0]);
    if (b.heading) loadFont(b.heading, nearestWeight(b.heading, 800));
    if (b.body) loadFont(b.body, nearestWeight(b.body, 400));
    sample.title = [fontLabel(b.heading), fontLabel(b.body)].filter(Boolean).join(' · ');
    fields.forEach((f) => document.activeElement !== f.inp && (f.inp.value = b[f.k] === undefined ? '' : b[f.k]));
    applyBtn.disabled = !hasKit(b) && !store.doc.pages.some((p) => p.template || p.role);
    syncStatus();
  }
  account?.onChange(() => syncStatus());

  return { body, sync, syncStatus, open: () => setView('brand') };
}
