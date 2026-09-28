// Color check, drawn over the canvas (only the preview shows it; exports never do).
//
// Colors: a tag for every color in the design with its name, its hex code and how readable white and
// black text are on it (AAA, AA, AA for large text only, or hard to read). In designs where colors
// are dots on the canvas (Mesh, Flow, Retro, Watercolor) each tag sits next to its dot; otherwise
// they line up along the bottom. Click a tag to copy its hex code.
//
// Contrast: renders the current frame small, then shades where text in the chosen color would be
// hard to read (red) or only readable when large or bold (amber). Everywhere else passes AA.

import { h, icon, toast } from './dom.js';
import { colorName, textContrast, luminance, contrastRatio } from '../color-names.js';
import { hexToRgb } from '../color.js';
import { renderPixels } from '../export.js';
import { clone } from '../state.js';

const SPOT_MODES = ['mesh', 'flow', 'retro', 'watercolor'];
const GRADE_CLASS = { AAA: 'pass', AA: 'pass', 'AA Large': 'large', Fail: 'fail' };

function gradePill(hex, on, g) {
  return h('span', { class: `cc-pill ${GRADE_CLASS[g.grade]}`, title: `${on === 'white' ? 'White' : 'Black'} text: ${g.ratio.toFixed(1)}:1 contrast (${g.grade === 'Fail' ? 'hard to read' : g.grade})` },
    h('span', { class: 'cc-aa', style: { background: hex, color: on === 'white' ? '#fff' : '#000' } }, 'Aa'),
    h('span', { class: 'cc-grade' }, g.grade === 'AA Large' ? 'AA+' : g.grade));
}

export function createColorCheck({ store, ui, frame, labelsBtn, contrastBtn }) {
  const tags = h('div', { class: 'cc-tags' });
  const heat = h('canvas', { class: 'cc-heat' });
  const hctx = heat.getContext('2d');
  const segBtns = {};
  const seg = h('div', { class: 'segmented cc-seg' }, ['white', 'black', 'text'].map((v) => {
    segBtns[v] = h('button', { type: 'button', class: 'seg-btn', onclick: () => setTextColor(v) }, v === 'text' ? 'Your text' : v === 'white' ? 'White' : 'Black');
    return segBtns[v];
  }));
  const summary = h('div', { class: 'cc-summary' });
  const legend = h('div', { class: 'cc-legend glass' },
    h('div', { class: 'cc-legend-head' }, icon('eye', 13), h('b', null, 'Contrast'), h('span', { class: 'cc-legend-for' }, 'for'), seg,
      h('button', { type: 'button', class: 'icon-btn cc-close', 'aria-label': 'Close contrast view', onclick: () => setContrast(false) }, icon('close', 12))),
    summary,
    h('div', { class: 'cc-key' },
      h('span', null, h('i', { class: 'k-pass' }), 'Readable (AA)'),
      h('span', null, h('i', { class: 'k-large' }), 'Large text only'),
      h('span', null, h('i', { class: 'k-fail' }), 'Hard to read')));
  tags.hidden = true;
  heat.hidden = true;
  legend.hidden = true;
  frame.append(heat, tags, legend);

  let labelsOn = false;
  let contrastOn = false;
  let textColor = 'white';
  let dirty = true;
  let lastT = -1;
  let timer = 0;

  function textHex(s) {
    if (textColor === 'white') return '#ffffff';
    if (textColor === 'black') return '#000000';
    return s.text?.color || '#ffffff';
  }

  // ---- Colors
  function drawTags() {
    if (!labelsOn) return;
    const s = store.state;
    const spot = SPOT_MODES.includes(s.shape.mode);
    tags.classList.toggle('spots', spot);
    tags.replaceChildren();
    const seen = new Set();
    s.gradient.stops.forEach((st) => {
      const hex = st.color.toLowerCase();
      if (!spot && seen.has(hex)) return;
      seen.add(hex);
      const c = textContrast(hex);
      const tag = h('button', { type: 'button', class: 'cc-tag', title: `Copy ${hex.toUpperCase()}`, onclick: () => copy(hex) },
        h('span', { class: 'cc-sw', style: { background: hex } }),
        h('span', { class: 'cc-text' }, h('span', { class: 'cc-name' }, colorName(hex)), h('span', { class: 'cc-hex' }, hex.toUpperCase())),
        h('span', { class: 'cc-pills' }, gradePill(hex, 'white', c.white), gradePill(hex, 'black', c.black)));
      if (spot) {
        tag.style.left = `${(st.x ?? 0.5) * 100}%`;
        tag.style.top = `${(st.y ?? 0.5) * 100}%`;
        tag.classList.toggle('flip', (st.x ?? 0.5) > 0.62);
      }
      tags.append(tag);
    });
  }
  async function copy(hex) {
    try {
      await navigator.clipboard.writeText(hex.toUpperCase());
      toast(`Copied ${hex.toUpperCase()}`);
    } catch {
      toast(hex.toUpperCase());
    }
  }

  // ---- Contrast
  function drawHeat() {
    if (!contrastOn) return;
    const s = store.state;
    // The design without its own text (the text is what we're checking for).
    const d = clone(s);
    if (d.text) d.text.on = false;
    const aspect = s.canvas.width / s.canvas.height;
    const w = aspect >= 1 ? 128 : Math.max(24, Math.round(128 * aspect));
    const hgt = aspect >= 1 ? Math.max(24, Math.round(128 / aspect)) : 128;
    let px;
    try {
      px = renderPixels(d, w, hgt, ui.loopT || 0).data;
    } catch {
      summary.textContent = 'The contrast check could not read this design.';
      return;
    }
    const lt = luminance(hexToRgb(textHex(s)));
    heat.width = w;
    heat.height = hgt;
    const img = hctx.createImageData(w, hgt);
    let pass = 0;
    let large = 0;
    let fail = 0;
    for (let i = 0; i < w * hgt; i++) {
      const r = px[i * 4] / 255;
      const g = px[i * 4 + 1] / 255;
      const b = px[i * 4 + 2] / 255;
      const ratio = contrastRatio(luminance([r, g, b]), lt);
      const o = i * 4;
      if (ratio >= 4.5) {
        pass++;
      } else if (ratio >= 3) {
        large++;
        img.data.set([255, 176, 32, 120], o);
      } else {
        fail++;
        img.data.set([240, 40, 60, 150], o);
      }
    }
    hctx.putImageData(img, 0, 0);
    const n = w * hgt;
    const pct = (v) => `${Math.round((v / n) * 100)}%`;
    summary.replaceChildren(
      h('span', { class: 'cc-sum pass' }, h('b', null, pct(pass)), ' readable'),
      h('span', { class: 'cc-sum large' }, h('b', null, pct(large)), ' large only'),
      h('span', { class: 'cc-sum fail' }, h('b', null, pct(fail)), ' hard to read'));
    lastT = ui.loopT;
    dirty = false;
  }

  function setTextColor(v) {
    textColor = v;
    syncSeg();
    dirty = true;
    drawHeat();
  }
  function syncSeg() {
    const hasText = !!store.state.text?.on;
    segBtns.text.hidden = !hasText;
    if (!hasText && textColor === 'text') textColor = 'white';
    Object.entries(segBtns).forEach(([k, b]) => b.classList.toggle('active', k === textColor));
  }

  function tick() {
    if (!contrastOn) return;
    if (dirty || Math.abs((ui.loopT || 0) - lastT) > 0.015) drawHeat();
  }

  function setLabels(v) {
    labelsOn = v;
    tags.hidden = !v;
    labelsBtn.classList.toggle('active', v);
    labelsBtn.setAttribute('aria-pressed', String(v));
    if (v) drawTags();
  }
  function setContrast(v) {
    contrastOn = v;
    heat.hidden = !v;
    legend.hidden = !v;
    contrastBtn.classList.toggle('active', v);
    contrastBtn.setAttribute('aria-pressed', String(v));
    clearInterval(timer);
    if (v) {
      if (store.state.text?.on) textColor = 'text';
      syncSeg();
      dirty = true;
      drawHeat();
      timer = setInterval(tick, 450);
    }
  }

  labelsBtn.addEventListener('click', () => setLabels(!labelsOn));
  contrastBtn.addEventListener('click', () => setContrast(!contrastOn));
  let raf = 0;
  store.subscribe(() => {
    if (!labelsOn && !contrastOn) return;
    cancelAnimationFrame(raf);
    raf = requestAnimationFrame(() => {
      drawTags();
      if (contrastOn) {
        syncSeg();
        dirty = true;
      }
    });
  });

  return {
    get labels() { return labelsOn; },
    get contrast() { return contrastOn; },
    setLabels,
    setContrast,
  };
}
