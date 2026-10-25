// Hueloop for After Effects: where the panel puts the background, and putting it there (the rest
// of the panel, picking and remixing, is the same as in Figma: js/plugin/app.js). The background
// goes into the active comp, or a new one, as its bottom layer: one seamless loop rendered at the
// comp's size and frame rate, saved next to the project (in "Hueloop Backgrounds") and set to loop
// for the comp's whole length. Selecting a layer it added lets the panel open that design again and
// replace it. Afterwards, a brief for Claude names the files and the layer, so Claude builds on it.
// Opened on its own (hueloop.app/ae), the page is a preview of the panel: the loop is downloaded.

import { clone, encodeShare, decodeShare, hydrate } from '../state.js';
import { exportLoop, exportImage, maxOutputSide } from '../export.js';
import { proContent, FREE_MAX_FPS, FREE_VIDEO_SHORT } from '../pro.js';
import { trackJumps } from '../keyframes.js';
import { claudeBrief } from '../claude-brief.js';
import { h, icon, toast, downloadBlob, slug } from '../ui/dom.js';

/** Sizes for a new comp. */
const NEW_COMPS = [
  { id: 'hd', label: 'HD 16:9', w: 1920, h: 1080 },
  { id: '4k', label: '4K UHD', w: 3840, h: 2160 },
  { id: 'story', label: 'Vertical 9:16', w: 1080, h: 1920 },
  { id: 'post', label: 'Portrait 4:5', w: 1080, h: 1350 },
  { id: 'square', label: 'Square', w: 1080, h: 1080 },
  { id: '720', label: 'HD 720', w: 1280, h: 720 },
];
const RATES = [23.976, 24, 25, 29.97, 30, 50, 59.94, 60];
const FREE_SHORT = Math.max(...FREE_VIDEO_SHORT);
/** H.264 (level 5.2) goes up to 4096 pixels a side. */
const MAX_SIDE = 4096;
const PREFS_KEY = 'hueloop:ae:new';

const rateText = (f) => String(Number.isInteger(f) ? f : +f.toFixed(3));
const secsText = (s) => `${s < 10 ? s.toFixed(1).replace(/\.0$/, '') : Math.round(s)} s`;

/** A frame rate the plan allows: the comp's, or half of it (59.94 becomes 29.97 on the free plan). */
function loopRate(fps, pro) {
  const cap = pro ? 60 : FREE_MAX_FPS;
  if (fps <= cap + 0.01) return fps;
  return fps / 2 <= cap + 0.01 ? fps / 2 : cap;
}

/** The loop's pixel size for a comp of w × h: even, free up to 1080p, Pro up to 4096 a side. */
function loopSize(w, hh, pro) {
  const side = Math.min(MAX_SIDE, maxOutputSide());
  const k = Math.min(1, pro ? Infinity : FREE_SHORT / Math.min(w, hh), side / Math.max(w, hh));
  const even = (x) => Math.max(2, Math.floor((x * k) / 2) * 2);
  return { width: even(w), height: even(hh), scaled: k < 1 };
}

const read = (k) => {
  try {
    return JSON.parse(localStorage.getItem(k) || 'null');
  } catch {
    return null;
  }
};
const write = (k, v) => {
  try {
    localStorage.setItem(k, JSON.stringify(v));
  } catch {
    /* storage unavailable */
  }
};

/**
 * Build the target section and the button. `ctx`: { bridge, inAE, hello, target, insertBtn, getState,
 * setDesign, isPro, reserve, release, setShape, syncNote, describe } where describe(state) is a
 * short description of the look for the brief. Returns { sync } (call it when the plan changes).
 */
export function createAETarget(ctx) {
  const { bridge, inAE, target, insertBtn, getState, setDesign, isPro } = ctx;
  let comp = ctx.hello?.comp || null;
  let mode = comp ? 'comp' : 'new';
  const saved = read(PREFS_KEY) || {};
  let newId = NEW_COMPS.some((c) => c.id === saved.id) ? saved.id : 'hd';
  let newFps = RATES.includes(saved.fps) ? saved.fps : 30;
  let abort = null;
  let last = null; // what was added last, for the brief

  if (inAE) {
    bridge.on('comp', (m) => {
      const had = !!comp;
      comp = m.comp || null;
      if (!comp && mode === 'comp') mode = 'new';
      if (comp && !had) mode = 'comp';
      if (!abort) sync();
    });
  }

  const modeSeg = h('div', { class: 'seg pl-mode' });
  const sizeSel = h('select', { class: 'pl-select', 'aria-label': 'Comp size', onchange: () => { newId = sizeSel.value; keep(); sync(); } },
    NEW_COMPS.map((c) => h('option', { value: c.id }, `${c.label} · ${c.w} × ${c.h}`)));
  const fpsSel = h('select', { class: 'pl-select pl-fps', 'aria-label': 'Frame rate', onchange: () => { newFps = Number(fpsSel.value); keep(); sync(); } },
    RATES.map((f) => h('option', { value: String(f) }, `${rateText(f)} fps`)));
  const targetInfo = h('div', { class: 'pl-target-info' });
  const editRow = h('div', { class: 'pl-edit-row', hidden: true });
  const pxInfo = h('span', { class: 'pl-dim' });
  const afterRow = h('div', { class: 'pl-edit-row pl-after', hidden: true });
  target.append(editRow, h('div', { class: 'pl-row' }, modeSeg), targetInfo, h('div', { class: 'pl-row pl-res' }, h('span', { class: 'pl-label' }, 'Renders'), pxInfo), afterRow);
  const keep = () => write(PREFS_KEY, { id: newId, fps: newFps });

  /** What the background is for: { w, h, fps, name, duration }. */
  function current() {
    if (mode === 'comp' && comp) return { w: comp.width, h: comp.height, fps: comp.fps, name: comp.name, duration: comp.duration };
    const c = NEW_COMPS.find((x) => x.id === newId) || NEW_COMPS[0];
    return { w: c.w, h: c.h, fps: newFps, name: '', duration: 0 };
  }
  const replacing = () => inAE && mode === 'comp' && !!comp?.selected?.share;
  const bounces = (s) => s.anim.keyBounce !== false && (s.tracks || []).some((tr) => tr.on !== false && trackJumps(tr));

  function label(text, ic) {
    insertBtn.replaceChildren(icon(ic, 16), h('span', null, text));
  }

  function sync() {
    const t = current();
    modeSeg.replaceChildren(
      h('button', { type: 'button', class: `seg-btn${mode === 'comp' ? ' active' : ''}`, disabled: !comp, title: comp ? 'The comp open in After Effects' : 'Open a comp in After Effects to add to it', onclick: () => { mode = 'comp'; sync(); } }, 'Active comp'),
      h('button', { type: 'button', class: `seg-btn${mode === 'new' ? ' active' : ''}`, onclick: () => { mode = 'new'; sync(); } }, 'New comp'));
    if (mode === 'comp' && comp) {
      targetInfo.replaceChildren(icon('film', 14), h('span', { class: 'pl-target-name' }, comp.name), h('span', { class: 'pl-dim' }, `${comp.width} × ${comp.height} · ${rateText(comp.fps)} fps · ${secsText(comp.duration)}`));
    } else {
      sizeSel.value = newId;
      fpsSel.value = String(newFps);
      targetInfo.replaceChildren(sizeSel, fpsSel);
    }
    const pro = isPro();
    const px = loopSize(t.w, t.h, pro);
    const fps = loopRate(t.fps, pro);
    const s = getState();
    const secs = s.anim.duration * (bounces(s) ? 2 : 1);
    pxInfo.textContent = `${px.width}×${px.height} · ${rateText(fps)} fps · ${secsText(secs)} loop`;
    pxInfo.title = px.scaled || fps !== t.fps
      ? (pro ? 'Loops are up to 4096 pixels a side and 60 fps; After Effects scales it to fill the comp' : `Free loops are up to ${FREE_SHORT}p at ${FREE_MAX_FPS} fps, scaled to fill the comp. Pro renders at the comp’s full size and frame rate.`)
      : 'At the comp’s own size and frame rate: nothing is resampled';
    // A layer the panel added: its design can be opened again, and replaced.
    const sel = mode === 'comp' ? comp?.selected : null;
    editRow.hidden = !sel?.share;
    if (sel?.share) {
      editRow.replaceChildren(icon('sparkles', 14), h('span', null, `${sel.name} is a Hueloop background`), h('button', {
        type: 'button', class: 'link-btn', onclick: async () => {
          try {
            const raw = await decodeShare(sel.share);
            if (!raw) throw new Error('bad');
            setDesign(hydrate(raw));
            toast('Its background is open: change it, then replace it');
          } catch {
            toast('That background can’t be opened', { error: true });
          }
        },
      }, 'Edit it'));
    }
    ctx.setShape(t.w, t.h);
    if (!abort) {
      if (!inAE) label('Download loop', 'download');
      else if (replacing()) label('Replace it', 'replace');
      else label(mode === 'comp' ? 'Add to comp' : 'Create comp and add', 'plus');
    }
  }

  // ---- The brief for Claude, once a background is in.
  async function copyBrief() {
    if (!last) return;
    let look = '';
    try {
      look = (await ctx.describe?.(last.state)) || '';
    } catch {
      /* no description */
    }
    const text = claudeBrief(last.state, { target: 'ae', files: last.files, look });
    let ok = false;
    try {
      await navigator.clipboard.writeText(text);
      ok = true;
    } catch {
      // The panel's own page can copy when this one isn't allowed to.
      if (inAE) ok = await bridge.request({ type: 'copy', text }, 10000).then(() => true, () => false);
    }
    if (ok) toast('Copied. Paste it into Claude with your request.');
    else showBrief(text);
  }
  function showBrief(text) {
    const box = h('textarea', { class: 'pl-brief', readonly: true, rows: 6, 'aria-label': 'The brief for Claude' }, text);
    afterRow.after(box);
    box.focus();
    box.select();
    toast('Copy it from the box (Ctrl+C / ⌘C)');
  }
  function showAfter() {
    afterRow.hidden = !last;
    if (!last) return;
    afterRow.replaceChildren(icon('check', 14), h('span', null, last.files.placed ? `In “${last.files.placed.comp}”` : 'Downloaded'),
      h('button', { type: 'button', class: 'link-btn', title: 'A brief that tells Claude to build on this exact background', onclick: copyBrief }, 'Copy brief for Claude'));
  }

  // ---- Render it and put it in.
  async function send(folder, name, blob, sub = '') {
    const bytes = await blob.arrayBuffer();
    await bridge.request({ type: 'write', folder, sub, name, bytes }, 120000, [bytes]);
  }

  async function run() {
    abort = new AbortController();
    insertBtn.classList.add('busy');
    let ticket = null;
    const progress = (p) => label(`Rendering ${Math.round(p * 100)}% · Cancel`, 'stop');
    try {
      ticket = await ctx.reserve();
      if (!ticket) return;
      progress(0);
      const state = clone(getState());
      const t = current();
      const pro = isPro();
      const size = loopSize(t.w, t.h, pro);
      const fps = loopRate(t.fps, pro);
      const loops = bounces(state) ? 2 : 1;
      const s = { ...clone(state), canvas: { ...state.canvas, preset: 'custom', width: size.width, height: size.height } };
      const watermark = !pro && proContent(state).length > 0;
      const base = `${slug(state.name || 'hueloop')}-${size.width}x${size.height}-${Date.now().toString(36).slice(-4)}`;
      const opts = { size, fps, loops, watermark, onProgress: progress, signal: abort.signal };
      const files = { base, still: { w: size.width, h: size.height } };

      if (!inAE) {
        const res = await exportLoop(s, opts);
        files.video = { w: size.width, h: size.height, fps, secs: res.frames / fps, seamless: true };
        await downloadBlob(res.blob, `${base}-loop.mp4`);
        last = { state, files };
        toast('Downloaded. In After Effects, the panel adds it to your comp instead.');
        ticket = null;
        return;
      }

      const { folder } = await bridge.request({ type: 'folder' }, 20000);
      const seq = `${base}-frames`;
      const frameName = (i) => `${base}_${String(i).padStart(5, '0')}.jpg`;
      // As H.264 MP4, or (where this After Effects can't make one) as JPEG frames, saved one by one.
      const res = await exportLoop(s, { ...opts, onFrame: (i, blob) => send(folder, frameName(i), blob, seq) });
      const sequence = !res.blob;
      if (res.blob) await send(folder, `${base}-loop.mp4`, res.blob);
      const still = await exportImage(s, 0, { format: 'png', size, watermark });
      await send(folder, `${base}-still.png`, still.blob);

      label('Adding it…', 'plus');
      const secs = res.frames / fps;
      const placed = await bridge.request({
        type: 'import', folder, sequence, fps, share: await encodeShare(state),
        file: sequence ? `${seq}/${frameName(0)}` : `${base}-loop.mp4`,
        still: `${base}-still.png`,
        name: state.name || 'Hueloop',
        replace: replacing(),
        compId: mode === 'comp' && comp ? comp.id : 0,
        // A new comp: at least 10 s, a whole number of loops.
        newComp: mode === 'new' || !comp ? { name: state.name || 'Hueloop', width: t.w, height: t.h, fps: t.fps, duration: secs * Math.max(1, Math.ceil(10 / secs)) } : null,
      }, 60000);
      files.video = { w: size.width, h: size.height, fps, secs, seamless: true, sequence };
      files.names = { video: sequence ? `${seq}/${base}_[00000-${String(res.frames - 1).padStart(5, '0')}].jpg` : `${base}-loop.mp4`, still: `${base}-still.png` };
      files.folder = folder;
      files.placed = { comp: placed.comp, layer: placed.layer };
      last = { state, files };
      toast(placed.replaced ? `Replaced in ${placed.comp}` : `Added to ${placed.comp}`);
      ticket = null;
    } catch (e) {
      if (e.name === 'AbortError') toast('Cancelled');
      else {
        console.error(e);
        toast(e.message || 'That didn’t work', { error: true, ms: 6000 });
      }
    } finally {
      if (ticket && !ticket.pro) ctx.release(ticket);
      abort = null;
      insertBtn.classList.remove('busy');
      sync();
      showAfter();
      ctx.syncNote();
    }
  }

  insertBtn.addEventListener('click', () => {
    if (abort) abort.abort();
    else run();
  });

  sync();
  return { sync };
}
