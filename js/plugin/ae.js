// Hueloop for After Effects: where the panel puts the background, and putting it there (the rest
// of the panel, picking and remixing, is the same as in Figma: js/plugin/app.js). The background
// goes into the active comp, or a new one, as its bottom layer: one seamless loop rendered at the
// comp's size and frame rate, saved next to the project (in "Hueloop Backgrounds") and set to loop
// for the comp's whole length. Selecting a layer it added lets the panel open that design again and
// replace it. It can cover just a stretch: the selected layers' time (right above them), the work
// area, or from the playhead (Length; chosen for you from what is selected and marked).
// Afterwards, a brief for Claude names the files and the layer, so Claude builds on it.
// Or it goes in as a still image (a PNG of its first frame), for a background that doesn't move.
// Opened on its own (hueloop.app/ae), the page is a preview of the panel: the loop is downloaded.
//
// The same panel runs in Premiere Pro (hueloop.app/ae?app=ppro): there the words are sequence and
// track, the loop is laid on a video track for the sequence's length (live/hueloop-ppro.jsx) on the
// track picked here, and there's no quick version first.

import { clone, encodeShare, decodeShare, hydrate } from '../state.js';
import { exportLoop, exportImage, renderPixels, maxOutputSide, pickEncoderConfig, videoBitrate, videoSupport } from '../export.js';
import { proContent, FREE_MAX_FPS, FREE_VIDEO_SHORT } from '../pro.js';
import { trackJumps } from '../keyframes.js';
import { claudeBrief } from '../claude-brief.js';
import { h, icon, toast, downloadBlob, slug } from '../ui/dom.js';
import { findPresets, findPreset, presetState, designOptions, designFrom, summary } from './agent.js';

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
/** What the loop renders at, against the comp's own size; or a size typed in. */
const RENDER_SIZES = [
  { id: 'full', label: 'Full size', k: 1 },
  { id: 'three', label: '¾ size', k: 0.75 },
  { id: 'half', label: 'Half size (faster)', k: 0.5 },
  { id: 'custom', label: 'Custom size…' },
];
/** A side typed in: whole, even pixels, within what a comp or a sequence can be. */
const side = (v, fallback) => {
  const n = Math.round(Number(v));
  return Number.isFinite(n) && n >= 16 ? Math.min(8192, n - (n % 2)) : fallback;
};
const FREE_SHORT = Math.max(...FREE_VIDEO_SHORT);
/** H.264 (level 5.2) goes up to 4096 pixels a side. */
const MAX_SIDE = 4096;
const PREFS_KEY = 'hueloop:ae:new';
/** The quick version's shorter side, in pixels. */
const DRAFT_SHORT = 360;
/** The biggest loop file for Premiere Pro, in bytes (the panel hands it over in one piece). */
const MAX_FILE_BYTES = 200e6;

/** In Premiere Pro (the panel's page is opened with ?app=ppro). */
export const PPRO = new URLSearchParams(location.search).get('app') === 'ppro';
/** The app's words. */
const W = PPRO
  ? { app: 'Premiere Pro', comp: 'sequence', active: 'Active sequence', fresh: 'New sequence', add: 'Add to sequence', create: 'Create sequence and add', addStill: 'Add still to sequence', createStill: 'Create sequence with still', size: 'Sequence size' }
  : { app: 'After Effects', comp: 'comp', active: 'Active comp', fresh: 'New comp', add: 'Add to comp', create: 'Create comp and add', addStill: 'Add still to comp', createStill: 'Create comp with still', size: 'Comp size' };

/** Where it went: the comp, or in Premiere Pro the sequence and its track. */
const at = (placed) => (placed.track ? `${placed.comp} · ${placed.track}` : placed.comp);
const rateText = (f) => String(Number.isInteger(f) ? f : +f.toFixed(3));
/** m:ss (h:mm:ss past an hour), with tenths when it isn't on a whole second. */
const clock = (sec) => {
  const t = Math.round(sec * 10) / 10;
  const hrs = Math.floor(t / 3600);
  const m = Math.floor((t % 3600) / 60);
  const rest = t % 60;
  const ss = `${rest < 10 ? '0' : ''}${Number.isInteger(rest) ? rest : rest.toFixed(1)}`;
  return hrs ? `${hrs}:${String(m).padStart(2, '0')}:${ss}` : `${m}:${ss}`;
};
/** Seconds from "1:05", "1:02:03" or "12.5"; NaN when it isn't a time. */
const parseClock = (str) => {
  const parts = String(str).trim().split(':');
  if (!parts.length || parts.length > 3 || parts.some((x) => !/^\d+(\.\d+)?$/.test(x))) return NaN;
  return parts.reduce((acc, x) => acc * 60 + Number(x), 0);
};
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
 * setDesign, isPro, account, reserve({ quiet }), requireSignIn({ quiet }), release, setShape, syncNote, describe } where
 * describe(state) is a short description of the look for the brief. Returns { sync } (call it when the plan changes).
 */
export function createAETarget(ctx) {
  const { bridge, inAE, target, insertBtn, getState, setDesign, isPro } = ctx;
  let comp = ctx.hello?.comp || null;
  let mode = comp ? 'comp' : 'new';
  const saved = read(PREFS_KEY) || {};
  let newId = NEW_COMPS.some((c) => c.id === saved.id) || saved.id === 'custom' ? saved.id : 'hd';
  // A new comp's own size (Custom size), and the size the loop renders at (Full, ¾, half or typed in).
  let newW = side(saved.nw, 1920);
  let newH = side(saved.nh, 1080);
  let res = RENDER_SIZES.some((r) => r.id === saved.res) ? saved.res : 'full';
  let resW = side(saved.rw, 1920);
  let resH = side(saved.rh, 1080);
  let newFps = RATES.includes(saved.fps) ? saved.fps : 30;
  let output = saved.output === 'still' ? 'still' : 'video'; // a looping video, or a still image
  let track = null; // Premiere Pro: the video track it goes on (an index, -1 for a new one; null: the best one)
  // How much of the timeline it covers: all, marks (In to Out; After Effects: the work area), picked
  // (the selected clips' or layers' time, right above them), playhead (from it to the end of the
  // clip under it) or custom. null: chosen for you, from what is selected and marked (spanChoice).
  let span = null;
  let spanFor = ''; // what was selected and marked when it was picked (selectionKey): it holds only for that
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
  const outSeg = h('div', { class: 'seg pl-mode' });
  const sizeSel = h('select', { class: 'pl-select', 'aria-label': W.size, onchange: () => { newId = sizeSel.value; keep(); sync(); } },
    NEW_COMPS.map((c) => h('option', { value: c.id }, `${c.label} · ${c.w} × ${c.h}`)), h('option', { value: 'custom' }, 'Custom size…'));
  // Width × height typed in: kept as they are typed (the fields aren't rebuilt, so typing isn't cut off).
  const sizeFields = (w, hh, label, set) => {
    const field = (v, name) => h('input', { class: 'pl-select pl-px', type: 'number', min: '16', max: '8192', step: '2', value: String(v), 'aria-label': `${label} ${name}`, title: `${label}: ${name} in pixels` });
    const wIn = field(w, 'width');
    const hIn = field(hh, 'height');
    const changed = () => {
      set(side(wIn.value, w), side(hIn.value, hh));
      keep();
      sync();
    };
    wIn.addEventListener('change', changed);
    hIn.addEventListener('change', changed);
    return h('span', { class: 'pl-size-fields' }, wIn, h('span', { class: 'pl-dim' }, '×'), hIn);
  };
  const newFields = sizeFields(newW, newH, W.size, (w, hh) => { newW = w; newH = hh; });
  const resSel = h('select', { class: 'pl-select pl-ressel', 'aria-label': 'Render size', title: `The size the background is rendered at; ${PPRO ? 'Premiere Pro' : 'After Effects'} scales it to fill the ${PPRO ? 'sequence' : 'comp'}`, onchange: () => { res = resSel.value; keep(); sync(); } },
    RENDER_SIZES.map((r) => h('option', { value: r.id }, r.label)));
  resSel.value = res;
  const resFields = sizeFields(resW, resH, 'Render size', (w, hh) => { resW = w; resH = hh; });
  const fpsSel = h('select', { class: 'pl-select pl-fps', 'aria-label': 'Frame rate', onchange: () => { newFps = Number(fpsSel.value); keep(); sync(); } },
    RATES.map((f) => h('option', { value: String(f) }, `${rateText(f)} fps`)));
  const targetInfo = h('div', { class: 'pl-target-info' });
  const editRow = h('div', { class: 'pl-edit-row', hidden: true });
  const pxInfo = h('span', { class: 'pl-dim pl-renders' });
  const afterRow = h('div', { class: 'pl-edit-row pl-after', hidden: true });
  // Premiere Pro: how long it is on the timeline. (Kept, not rebuilt, so typing in it isn't cut off.)
  // Another stretch picks the track again: the first free one above the clips there.
  const spanSel = h('select', { class: 'pl-select pl-span', 'aria-label': 'Length on the timeline', title: 'How much of the timeline the background covers', onchange: () => { span = spanSel.value; spanFor = selectionKey(); track = null; sync(); } });
  const spanNote = h('span', { class: 'pl-dim pl-span-note' });
  const fromIn = h('input', { class: 'pl-select pl-time', type: 'text', value: '0:00', 'aria-label': 'Starts at', title: 'Where it starts on the timeline: minutes:seconds, or seconds', oninput: () => { track = null; sync(); } });
  const secsIn = h('input', { class: 'pl-select pl-time', type: 'number', min: '0.5', max: '3600', step: '0.5', value: '10', 'aria-label': 'Seconds long', title: 'How many seconds it lasts', oninput: () => { track = null; sync(); } });
  const customRow = h('span', { class: 'pl-span-custom', hidden: true }, h('span', { class: 'pl-dim' }, 'from'), fromIn, h('span', { class: 'pl-dim' }, 'for'), secsIn, h('span', { class: 'pl-dim' }, 's'));
  const spanRow = h('div', { class: 'pl-span-row', hidden: true }, h('span', { class: 'pl-label' }, 'Length'), spanSel, customRow, spanNote);
  const trackRow = h('div');
  target.append(editRow, h('div', { class: 'pl-row' }, modeSeg), targetInfo, spanRow, trackRow, h('div', { class: 'pl-row' }, outSeg),
    h('div', { class: 'pl-row pl-res' }, h('span', { class: 'pl-label' }, 'Renders'), resSel, resFields, pxInfo), afterRow);
  const keep = () => write(PREFS_KEY, { id: newId, fps: newFps, output, nw: newW, nh: newH, res, rw: resW, rh: resH });
  // A panel installed before it updated itself (no `shell` in its hello): one last reinstall.
  if (inAE && ctx.hello && !ctx.hello.shell) {
    target.prepend(h('div', { class: 'pl-edit-row pl-update' }, icon('download', 14),
      h('span', { title: 'A new panel is ready: reinstall it once, and from then on it updates itself.' }, 'Reinstall once: then it updates itself'),
      h('a', { class: 'link-btn', href: 'https://hueloop.app/plugins#after-effects', target: '_blank', rel: 'noopener' }, 'Get it')));
  }

  /**
   * How much of the timeline it covers. Chosen for you until you pick: the selected clips' (or
   * layers') time when some are selected, else In to Out (the work area) when they're marked, else
   * the whole sequence (comp). A choice whose clips or marks are gone falls back the same way.
   */
  /** What is selected and marked: a Length picked by hand holds while this stays the same. */
  function selectionKey() {
    return JSON.stringify([comp?.id, comp?.marks?.start, comp?.marks?.end, comp?.picked?.start, comp?.picked?.end, comp?.picked?.track, comp?.picked?.above]);
  }
  function spanChoice() {
    const ok = (v) => v === 'all' || v === 'custom' || (v === 'marks' && !!comp?.marks) || (v === 'picked' && !!comp?.picked) || (v === 'playhead' && comp?.playhead >= 0);
    if (span && spanFor === selectionKey() && ok(span)) return span;
    if (comp?.picked) return 'picked';
    if (comp?.marks) return 'marks';
    return 'all';
  }
  /** From the playhead to the end of the clip (layer) under it; or for 10 s where there's none. */
  function playheadRange() {
    const from = comp.playhead;
    const end = comp.playheadEnd > from + 0.05 ? comp.playheadEnd : from + 10;
    return { from, until: end };
  }
  /** That stretch, { from, until } in seconds; null for the whole sequence, 'bad' for a time that isn't one. */
  function rangeChoice() {
    const now = spanChoice();
    if (now === 'marks') return { from: comp.marks.start, until: comp.marks.end };
    if (now === 'picked') return { from: comp.picked.start, until: comp.picked.end };
    if (now === 'playhead') return playheadRange();
    if (now === 'custom') {
      const from = parseClock(fromIn.value);
      const secs = Number(secsIn.value);
      return from >= 0 && secs > 0 ? { from, until: from + secs } : 'bad';
    }
    return null;
  }
  function spanPicker() {
    const m = comp.marks;
    const p = comp.picked;
    const marks = PPRO ? 'In to Out' : 'Work area';
    const sel = PPRO ? 'Selected clip' : 'Selected layer';
    const ph = comp.playhead >= 0 ? playheadRange() : null;
    spanSel.replaceChildren(
      h('option', { value: 'all' }, `Whole ${W.comp} · ${secsText(Math.max(comp.duration, 10))}`),
      h('option', { value: 'picked', disabled: !p }, p ? `${sel} · ${clock(p.start)}–${clock(p.end)} · above it` : `${sel} (select ${PPRO ? 'a clip' : 'a layer'} first)`),
      h('option', { value: 'marks', disabled: !m }, m ? `${marks} · ${clock(m.start)}–${clock(m.end)}` : `${marks} (${PPRO ? 'mark them first: I and O' : 'set it first: B and N'})`),
      h('option', { value: 'playhead', disabled: !ph }, ph ? `From the playhead · ${clock(ph.from)}–${clock(ph.until)}` : 'From the playhead'),
      h('option', { value: 'custom' }, 'Custom: from a time, for a length'));
    const now = spanChoice();
    spanSel.value = now;
    customRow.hidden = now !== 'custom';
    // Said when it was chosen for you, so it's clear why it isn't the whole timeline.
    spanNote.textContent = span && spanFor === selectionKey() ? '' : now === 'picked' ? `the time of ${p.name ? `“${p.name}”` : `the selected ${PPRO ? 'clips' : 'layers'}`}` : now === 'marks' ? `your ${PPRO ? 'In and Out marks' : 'work area'}` : '';
  }

  /** Whether video track `x` has clips in `r` (seconds; null: the whole sequence). */
  function busyIn(x, r) {
    if (!x.spans) return x.clips > 0;
    const range = r && r !== 'bad' ? r : { from: 0, until: Math.max(comp?.duration || 0, 10) };
    return x.spans.some(([a, b]) => a < range.until - 0.001 && b > range.from + 0.001);
  }

  /**
   * Premiere Pro: which video track it goes on. Tracks with no clips where it goes can be picked (a
   * background never overwrites clips), or a new track on top. To start with, the first free track
   * above every track with clips there (and above the selected clips), so it shows on top of them
   * and never hides under them on a free track below (clips on V2, V1 free: V3, not V1).
   */
  function trackChoice() {
    const tracks = comp?.tracks || [];
    const r = rangeChoice();
    if (track !== null && (track === -1 || tracks.some((x) => x.index === track && !busyIn(x, r)))) return track;
    let above = spanChoice() === 'picked' && comp?.picked?.track >= 0 ? comp.picked.track : -1;
    for (const x of tracks) if (busyIn(x, r)) above = Math.max(above, x.index);
    const free = tracks.find((x) => x.index > above && !busyIn(x, r));
    return free ? free.index : -1;
  }
  function trackPicker() {
    const tracks = comp.tracks;
    const r = rangeChoice();
    const now = trackChoice();
    const there = r ? ' there' : '';
    const sel = h('select', { class: 'pl-select pl-track', 'aria-label': 'Video track', title: 'The video track the background goes on', onchange: () => { track = Number(sel.value); sync(); } },
      ...tracks.map((x) => h('option', { value: String(x.index), disabled: busyIn(x, r) }, `${x.name}${busyIn(x, r) ? ` · has clips${there}` : ''}`)),
      h('option', { value: '-1' }, 'New track on top'));
    sel.value = String(now);
    const under = tracks.filter((x) => (now === -1 || x.index < now) && busyIn(x, r));
    return h('span', { class: 'pl-track-row' }, h('span', { class: 'pl-label' }, 'Track'), sel, under.length ? h('span', { class: 'pl-dim warn' }, `It goes above ${under.map((x) => x.name).join(', ')}, which ${under.length > 1 ? 'have' : 'has'} clips${there}: it may cover them.`) : null);
  }

  /** What the background is for: { w, h, fps, name, duration }. */
  function current() {
    if (mode === 'comp' && comp) return { w: comp.width, h: comp.height, fps: comp.fps, name: comp.name, duration: comp.duration };
    if (newId === 'custom') return { w: newW, h: newH, fps: newFps, name: '', duration: 0 };
    const c = NEW_COMPS.find((x) => x.id === newId) || NEW_COMPS[0];
    return { w: c.w, h: c.h, fps: newFps, name: '', duration: 0 };
  }
  /** The size the loop renders at, for what it's for (`t` from current()), within the plan's limits. */
  function renderSize(t, pro) {
    if (res === 'custom') return loopSize(resW, resH, pro);
    const k = RENDER_SIZES.find((r) => r.id === res)?.k || 1;
    return loopSize(Math.max(16, Math.round(t.w * k)), Math.max(16, Math.round(t.h * k)), pro);
  }
  const replacing = () => inAE && mode === 'comp' && !!comp?.selected?.share;
  const bounces = (s) => s.anim.keyBounce !== false && (s.tracks || []).some((tr) => tr.on !== false && trackJumps(tr));

  function label(text, ic) {
    insertBtn.replaceChildren(icon(ic, 16), h('span', null, text));
  }

  function sync() {
    const t = current();
    modeSeg.replaceChildren(
      h('button', { type: 'button', class: `seg-btn${mode === 'comp' ? ' active' : ''}`, disabled: !comp, title: comp ? `The ${W.comp} open in ${W.app}` : `Open a ${W.comp} in ${W.app} to add to it`, onclick: () => { mode = 'comp'; sync(); } }, W.active),
      h('button', { type: 'button', class: `seg-btn${mode === 'new' ? ' active' : ''}`, onclick: () => { mode = 'new'; sync(); } }, W.fresh));
    outSeg.replaceChildren(
      h('button', { type: 'button', class: `seg-btn${output === 'video' ? ' active' : ''}`, title: `A seamless loop that moves, at the ${W.comp}’s frame rate`, onclick: () => { output = 'video'; keep(); sync(); } }, icon('motion', 13), ' Video loop'),
      h('button', { type: 'button', class: `seg-btn${output === 'still' ? ' active' : ''}`, title: `A still image (PNG) of its first frame, for the whole ${W.comp}`, onclick: () => { output = 'still'; keep(); sync(); } }, icon('image', 13), ' Still image'));
    if (mode === 'comp' && comp) {
      targetInfo.replaceChildren(icon('film', 14), h('span', { class: 'pl-target-name' }, comp.name), h('span', { class: 'pl-dim' }, `${comp.width} × ${comp.height} · ${rateText(comp.fps)} fps · ${secsText(comp.duration)}`));
      // The length on the timeline in both apps; the track in Premiere Pro.
      const spanned = !replacing() && (!PPRO || comp.tracks?.length);
      spanRow.hidden = !spanned;
      if (spanned) spanPicker();
      const pick = PPRO && spanned;
      trackRow.replaceChildren(...(pick ? [trackPicker()] : []));
      trackRow.hidden = !pick;
    } else {
      spanRow.hidden = true;
      trackRow.replaceChildren();
      trackRow.hidden = true;
      sizeSel.value = newId;
      fpsSel.value = String(newFps);
      // (Left as it is when nothing changed: moving a field being typed in would end the typing.)
      const want = [sizeSel, fpsSel, ...(newId === 'custom' ? [newFields] : [])];
      if (want.length !== targetInfo.children.length || want.some((el, i) => targetInfo.children[i] !== el)) targetInfo.replaceChildren(...want);
    }
    const pro = isPro();
    resFields.hidden = res !== 'custom';
    const px = renderSize(t, pro);
    const fps = loopRate(t.fps, pro);
    const s = getState();
    const secs = s.anim.duration * (bounces(s) ? 2 : 1);
    pxInfo.textContent = output === 'still' ? `${px.width}×${px.height} · PNG still` : `${px.width}×${px.height} · ${rateText(fps)} fps · ${secsText(secs)} loop`;
    pxInfo.title = px.scaled || fps !== t.fps
      ? (pro ? `Loops are up to 4096 pixels a side and 60 fps; ${W.app} scales it to fill the ${W.comp}` : `Free loops are up to ${FREE_SHORT}p at ${FREE_MAX_FPS} fps, scaled to fill the ${W.comp}. Pro renders at the ${W.comp}’s full size and frame rate.`)
      : px.width !== t.w || px.height !== t.h
        ? `Rendered at the size chosen; ${W.app} scales it to fill the ${W.comp}`
        : `At the ${W.comp}’s own size and frame rate: nothing is resampled`;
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
      const still = output === 'still';
      if (!inAE) label(still ? 'Download still' : 'Download loop', 'download');
      else if (replacing()) label(still ? 'Replace it with a still' : 'Replace it', 'replace');
      else label(mode === 'comp' ? (still ? W.addStill : W.add) : (still ? W.createStill : W.create), 'plus');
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
    const text = claudeBrief(last.state, { target: PPRO ? 'nle' : 'ae', files: last.files, look });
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
    // (replaceChildren would write out a null as the word "null": only what's there goes in.)
    afterRow.replaceChildren(...[icon('check', 14), h('span', null, last.files.placed ? `In “${last.files.placed.comp}”` : 'Downloaded'),
      last.files.video ? h('button', { type: 'button', class: 'link-btn', title: 'A brief that tells Claude to build on this exact background', onclick: copyBrief }, 'Copy brief for Claude') : null].filter(Boolean));
  }

  // ---- Render it and put it in. One job at a time (a click, or a request from Claude, waits for the
  // one before it). A design rendered before at the same size is put in again without rendering.
  // A big loop goes in twice: a quick small version at once (the layer is there to work with in
  // seconds), then the full-quality loop takes its place when it's ready.
  async function send(folder, name, blob, sub = '') {
    const bytes = await blob.arrayBuffer();
    await bridge.request({ type: 'write', folder, sub, name, bytes }, 120000, [bytes]);
  }
  /**
   * A print of how the design draws now: a tiny frame of it, as text for a file's name. A file saved
   * before a site update could otherwise be put in again for a design that now draws differently
   * (a still in After Effects or Premiere Pro that didn't match the preview); with the print in its
   * name, only a file of the very same picture is used again.
   */
  function lookPrint(state) {
    try {
      const { data } = renderPixels({ ...state, canvas: { ...state.canvas, preset: 'custom', width: 48, height: 27 } }, 48, 27, 0);
      let x = '';
      for (let i = 0; i < data.length; i += 4) x += String.fromCharCode(65 + (data[i] >> 4), 65 + (data[i + 1] >> 4), 65 + (data[i + 2] >> 4));
      return x;
    } catch {
      return String(Date.now()); // can't tell: draw it afresh
    }
  }
  let chain = Promise.resolve();
  function enqueue(fn) {
    const p = chain.then(fn, fn);
    chain = p.catch(() => {});
    return p;
  }

  /**
   * Render `job.state` for a comp of t = { w, h, fps } and put it in: `where` = { compId, newComp,
   * replace (the selected Hueloop layer), layerIndex }. `quiet` (Claude): errors are thrown, not
   * shown. `onPlaced(info)` is called as soon as a layer is in (the quick version, if there is one).
   * Resolves the info of the finished layer, or null when it was stopped.
   */
  async function place({ state, t, where = {}, quiet = false, onPlaced, still = false }) {
    // Signed in first, always, before anything goes into the comp (requireSignIn in app.js).
    if (inAE && !(await ctx.requireSignIn({ quiet }))) return null;
    if (still) return placeStill({ state, t, where, quiet });
    abort = new AbortController();
    const signal = abort.signal;
    insertBtn.classList.add('busy');
    let ticket = null;
    let draft = null;
    const progress = (what) => (p) => label(`${what} ${Math.round(p * 100)}% · Cancel`, 'stop');
    try {
      label('Getting ready… · Cancel', 'stop');
      const pro = isPro();
      const size = renderSize(t, pro);
      const fps = loopRate(t.fps, pro);
      const loops = bounces(state) ? 2 : 1;
      const frames = Math.max(2, Math.round(state.anim.duration * loops * fps));
      const secs = frames / fps;
      const sized = (sz) => ({ ...clone(state), canvas: { ...state.canvas, preset: 'custom', width: sz.width, height: sz.height } });
      const s = sized(size);
      const watermark = !pro && proContent(state).length > 0;
      const share = await encodeShare(state);
      // The same design, size, frame rate and mark make the same file: its name says so.
      const base = `${slug(state.name || 'hueloop')}-${size.width}x${size.height}-${await shortHash(`${share}|${size.width}x${size.height}|${fps}|${loops}|${watermark ? 1 : 0}|${lookPrint(state)}`)}`;
      const files = { base, still: { w: size.width, h: size.height } };
      const opts = { size, fps, loops, watermark, signal };

      if (!inAE) {
        ticket = await ctx.reserve({ quiet });
        if (!ticket?.ok) return null;
        const res = await exportLoop(s, { ...opts, onProgress: progress('Rendering') });
        files.video = { w: size.width, h: size.height, fps, secs: res.frames / fps, seamless: true };
        await downloadBlob(res.blob, `${base}-loop.mp4`);
        last = { state, files };
        toast(`Downloaded. In ${W.app}, the panel adds it to your ${W.comp} instead.`);
        ticket = null;
        return { downloaded: `${base}-loop.mp4` };
      }

      const { folder } = await bridge.request({ type: 'folder' }, 20000);
      const newComp = where.newComp ? { name: where.newComp.name || state.name || 'Hueloop', width: t.w, height: t.h, fps: t.fps, duration: where.newComp.duration || secs * Math.max(1, Math.ceil(10 / secs)) } : null;
      // Premiere Pro can't loop a clip, so its file plays the loop over and over for as long as it's
      // needed: one clip, not many short copies (up to about 200 MB or 10 minutes; past that, copies
      // of the long one).
      let repeat = 1;
      if (PPRO) {
        const range = where.range || null;
        const span = newComp || range ? null : await bridge.request({ type: 'span', compId: where.compId || '', replace: !!where.replace, replaceItem: where.replaceItem || '', track: where.track ?? 0 }, 8000).catch(() => null);
        const want = newComp ? newComp.duration : range ? range.until - range.from : span?.seconds || t.duration || 10;
        const perLoop = (videoBitrate(size.width, size.height, fps, 'high') / 8) * secs;
        repeat = Math.max(1, Math.min(Math.ceil(want / secs - 1e-3), Math.floor(MAX_FILE_BYTES / perLoop), Math.ceil(600 / secs)));
      }
      const times = repeat > 1 ? `-${repeat}x` : '';
      const loopName = `${base}${times}-loop.mp4`;
      const draftName = `${base}${times}-draft.mp4`;
      const stillName = `${base}-still.png`;
      const seq = `${base}-frames`;
      const frameName = (i) => `${base}_${String(i).padStart(5, '0')}.jpg`;
      // `sz`: the file's own size (the quick version's is smaller), so it's scaled to fill.
      const importArgs = (file, sequence, still, sz = size) => ({
        type: 'import', folder, sequence, fps, loopSecs: secs, share, file, still, name: state.name || 'Hueloop',
        replace: !!where.replace, layerIndex: where.layerIndex || 0, compId: where.compId || 0, newComp,
        track: where.track ?? 0, width: sz.width, height: sz.height, replaceItem: where.replaceItem || '', range: where.range || null, above: where.above || 0,
      });
      const info = (placed, { sequence, quality }) => {
        files.video = { w: size.width, h: size.height, fps, secs, seamless: true, sequence };
        files.names = { video: sequence ? `${seq}/${base}_[00000-${String(frames - 1).padStart(5, '0')}].jpg` : loopName, still: stillName };
        files.folder = folder;
        files.placed = { comp: placed.comp, layer: placed.layer };
        last = { state, files };
        return { comp: placed.comp, compId: placed.compId, layer: placed.layer, replaced: !!placed.replaced, size: `${size.width}×${size.height}`, fps, loopSeconds: secs, quality, folder };
      };

      // Made before: put the saved files in again.
      // (The first panel, 1.0, can't check files or swap them: no reuse and no quick version there.)
      const legacy = !ctx.hello?.shell && (await bridge.request({ type: 'exists', folder, names: [] }, 4000).then(() => false, () => true));
      const have = legacy ? [] : (await bridge.request({ type: 'exists', folder, names: [stillName, loopName, `${seq}/${frameName(0)}`] }, 10000)).exists || [];
      if (have[0] && (have[1] || have[2])) {
        const sequence = !have[1];
        const placed = await bridge.request(importArgs(sequence ? `${seq}/${frameName(0)}` : loopName, sequence, stillName), 60000);
        const out = info(placed, { sequence, quality: 'full (made before, not rendered again)' });
        onPlaced?.(out);
        toast(placed.replaced ? `Replaced in ${placed.comp}` : `Added to ${at(placed)}`);
        return out;
      }

      ticket = await ctx.reserve({ quiet });
      if (!ticket?.ok) {
        if (quiet) throw new Error(ticket?.message || 'Hueloop couldn’t count this background.');
        return null;
      }

      // A quick version first, for loops bigger than about 720 × 400 (H.264 only).
      const avc = videoSupport().webcodecs && (await pickEncoderConfig('mp4', size.width, size.height, fps, videoBitrate(size.width, size.height, fps, 'high')))?.mux === 'avc';
      // (In Premiere Pro, not for a new sequence: it takes the size of the loop it's made from.)
      if (avc && !legacy && !(PPRO && where.newComp) && size.width * size.height > 720 * 400) {
        const k = DRAFT_SHORT / Math.min(size.width, size.height);
        const dsize = { width: Math.max(2, Math.round((size.width * k) / 2) * 2), height: Math.max(2, Math.round((size.height * k) / 2) * 2) };
        const dres = await exportLoop(sized(dsize), { ...opts, repeat, size: dsize, quality: 'standard', onProgress: progress('Quick version') });
        if (dres.blob) {
          await send(folder, draftName, dres.blob);
          const placed = await bridge.request(importArgs(draftName, false, '', dsize), 60000);
          draft = placed;
          ticket = null; // it's in: counted
          onPlaced?.(info(placed, { sequence: false, quality: 'quick version now; full quality replaces it by itself when ready' }));
          toast(`${placed.replaced ? 'Replaced' : 'Added'} in ${placed.comp} · finishing full quality`);
        }
      }

      // Full quality: H.264, or JPEG frames where this After Effects can't make H.264.
      const res = await exportLoop(s, { ...opts, repeat, onProgress: progress(draft ? 'Full quality' : 'Rendering'), onFrame: (i, blob) => send(folder, frameName(i), blob, seq) });
      const sequence = !res.blob;
      if (res.blob) await send(folder, loopName, res.blob);
      const still = await exportImage(s, 0, { format: 'png', size, watermark });
      await send(folder, stillName, still.blob); // last: a still means the loop beside it is complete
      label('Putting it in…', 'plus');
      let placed;
      if (draft) {
        await bridge.request({ type: 'swap', folder, itemId: draft.itemId, file: sequence ? `${seq}/${frameName(0)}` : loopName, sequence, fps, loopSecs: secs, still: stillName, name: state.name || 'Hueloop', share, width: size.width, height: size.height }, 60000);
        bridge.request({ type: 'remove', folder, name: draftName }, 10000).catch(() => {});
        placed = draft;
        toast(`Full quality is in ${placed.comp}`);
      } else {
        placed = await bridge.request(importArgs(sequence ? `${seq}/${frameName(0)}` : loopName, sequence, stillName), 60000);
        toast(placed.replaced ? `Replaced in ${placed.comp}` : `Added to ${at(placed)}`);
      }
      ticket = null;
      const out = info(placed, { sequence, quality: 'full' });
      if (!draft) onPlaced?.(out);
      return out;
    } catch (e) {
      if (e.name === 'AbortError') {
        toast(draft ? 'Stopped: the quick version stays in. Add it again for full quality.' : 'Cancelled');
        if (quiet && !draft) throw new Error('The person stopped the render in the panel.');
        return null;
      }
      console.error(e);
      if (quiet && !draft) throw e; // Claude hears about it; after the quick version only the panel can say
      toast(e.message || 'That didn’t work', { error: true, ms: 6000 });
      return null;
    } finally {
      if (ticket?.ok && !ticket.pro) ctx.release(ticket);
      abort = null;
      insertBtn.classList.remove('busy');
      sync();
      showAfter();
      ctx.syncNote();
    }
  }

  /** The same, as a still image: one PNG of its first frame, held for the whole comp. */
  async function placeStill({ state, t, where = {}, quiet = false }) {
    abort = new AbortController();
    insertBtn.classList.add('busy');
    let ticket = null;
    try {
      label('Drawing the still…', 'image');
      const pro = isPro();
      const size = renderSize(t, pro);
      const s = { ...clone(state), canvas: { ...state.canvas, preset: 'custom', width: size.width, height: size.height } };
      const watermark = !pro && proContent(state).length > 0;
      const share = await encodeShare(state);
      const base = `${slug(state.name || 'hueloop')}-${size.width}x${size.height}-${await shortHash(`${share}|${size.width}x${size.height}|still|${watermark ? 1 : 0}|${lookPrint(state)}`)}`;
      const name = `${base}-image.png`;
      const files = { base, still: { w: size.width, h: size.height }, names: { still: name } };
      if (!inAE) {
        ticket = await ctx.reserve({ quiet });
        if (!ticket?.ok) return null;
        const img = await exportImage(s, 0, { format: 'png', size, watermark });
        await downloadBlob(img.blob, name);
        last = { state, files };
        ticket = null;
        toast(`Downloaded. In ${W.app}, the panel adds it to your ${W.comp} instead.`);
        return { downloaded: name };
      }
      const { folder } = await bridge.request({ type: 'folder' }, 20000);
      const have = (await bridge.request({ type: 'exists', folder, names: [name] }, 10000).catch(() => ({}))).exists || [];
      if (!have[0]) {
        ticket = await ctx.reserve({ quiet });
        if (!ticket?.ok) return null;
        const img = await exportImage(s, 0, { format: 'png', size, watermark });
        await send(folder, name, img.blob);
      }
      label('Putting it in…', 'plus');
      const newComp = where.newComp ? { name: where.newComp.name || state.name || 'Hueloop', width: t.w, height: t.h, fps: t.fps, duration: where.newComp.duration || 10 } : null;
      const placed = await bridge.request({
        type: 'import', folder, file: name, image: true, sequence: false, fps: t.fps, loopSecs: 0, still: '', share, name: state.name || 'Hueloop',
        replace: !!where.replace, layerIndex: where.layerIndex || 0, compId: where.compId || 0, newComp,
        track: where.track ?? 0, width: size.width, height: size.height, replaceItem: where.replaceItem || '', range: where.range || null, above: where.above || 0,
      }, 60000);
      ticket = null;
      files.folder = folder;
      files.placed = { comp: placed.comp, layer: placed.layer };
      last = { state, files };
      toast(placed.replaced ? `Replaced with a still in ${placed.comp}` : `Still added to ${at(placed)}`);
      return { comp: placed.comp, compId: placed.compId, layer: placed.layer, replaced: !!placed.replaced, size: `${size.width}×${size.height}`, still: true, folder };
    } catch (e) {
      if (e.name === 'AbortError') return null;
      console.error(e);
      if (quiet) throw e;
      toast(e.message || 'That didn’t work', { error: true, ms: 6000 });
      return null;
    } finally {
      if (ticket?.ok && !ticket.pro) ctx.release(ticket);
      abort = null;
      insertBtn.classList.remove('busy');
      sync();
      showAfter();
      ctx.syncNote();
    }
  }

  function placeFromPanel() {
    const t = current();
    if (mode === 'comp' && comp && !replacing() && rangeChoice() === 'bad') {
      toast('Type where it starts (like 0:12) and how many seconds it lasts', { error: true });
      fromIn.focus();
      return null;
    }
    return place({
      still: output === 'still',
      state: clone(getState()), t,
      where: mode === 'new' || !comp ? { newComp: { name: getState().name } } : {
        compId: comp.id, replace: replacing(), track: PPRO ? trackChoice() : 0, range: !replacing() ? rangeChoice() : null,
        // After Effects: over the selected layer, right above it.
        above: !PPRO && !replacing() && spanChoice() === 'picked' ? comp.picked.above || 0 : 0,
      },
    });
  }

  insertBtn.addEventListener('click', () => {
    if (abort) abort.abort();
    else enqueue(placeFromPanel);
  });

  // ---- Claude, through the Hueloop connector (integrations/claude): the panel's page passes its
  // requests on with the comp they are for already found (integrations/after-effects/panel.js).
  async function agentOp(op, a) {
    if (op === 'status') {
      return {
        design: summary(getState()), signedIn: ctx.account.signedIn, pro: isPro(),
        freeLeftToday: isPro() ? 'unlimited (Pro)' : ctx.account.remaining()?.day ?? null,
        aiDesigns: ctx.account.ai.on ? { left: ctx.account.ai.left ?? null } : 'off', rendering: !!abort,
        limits: isPro() ? `Pro: the ${W.comp}’s full size up to 4096 px, up to 60 fps` : `Free: up to ${FREE_SHORT}p at ${FREE_MAX_FPS} fps, scaled to fill the ${W.comp}`,
      };
    }
    if (op === 'find') return { backgrounds: findPresets(a.query || '', a.limit || 12) };
    if (op === 'options') {
      const p = a.preset ? findPreset(a.preset) : null;
      if (a.preset && !p) throw new Error(`There's no background called "${a.preset}".`);
      return designOptions(p ? presetState(p) : getState());
    }
    if (op === 'add') {
      const { state, notes } = await designFrom(a, getState(), ctx.account);
      setDesign(state);
      const t = a.newComp ? { w: a.newComp.width, h: a.newComp.height, fps: a.newComp.fps } : { w: a.comp.width, h: a.comp.height, fps: a.comp.fps };
      // Premiere Pro: the track it goes on (or the loop it replaces there), as the panel's page found them.
      const where = a.newComp ? { newComp: a.newComp } : { compId: a.comp.id, layerIndex: a.layerIndex || 0, track: a.track ?? 0, replaceItem: a.replaceItem || '', range: a.range || null };
      let early = null;
      const done = await new Promise((resolve, reject) => {
        enqueue(() => place({ state, t, where, quiet: true, onPlaced: (i) => resolve((early = i)) })).then((i) => resolve(i), reject);
      });
      if (!done) throw new Error('The render was stopped in the panel.');
      let look = '';
      try {
        look = (await ctx.describe?.(state)) || '';
      } catch {
        /* no description */
      }
      return {
        ...done, design: summary(state), notes, early: !!early,
        brief: claudeBrief(state, { target: PPRO ? 'nle' : 'ae', files: last?.files || { base: 'hueloop', video: { w: t.w, h: t.h, fps: t.fps, secs: state.anim.duration, seamless: true }, still: { w: t.w, h: t.h } }, look }),
      };
    }
    throw new Error(`Unknown request: ${op}`);
  }
  if (inAE) {
    bridge.on('agent', async (m) => {
      try {
        bridge.send({ type: 'agent-result', aid: m.aid, ok: true, result: await agentOp(m.op, m.args || {}) });
      } catch (e) {
        bridge.send({ type: 'agent-result', aid: m.aid, ok: false, error: e.message || String(e) });
      }
    });
  }

  sync();
  return {
    sync,
    /** Whether a still image is chosen (the preview then holds the first frame, which is what goes in). */
    isStill: () => output === 'still',
    /** Choose a video loop or a still image (a design sent from the Studio brings its own). */
    setOutput(o) {
      output = o === 'still' ? 'still' : 'video';
      keep();
      if (!abort) sync();
    },
  };
}

/** 8 hex characters that change with `text`. */
async function shortHash(text) {
  try {
    const d = await crypto.subtle.digest('SHA-1', new TextEncoder().encode(text));
    return [...new Uint8Array(d).slice(0, 4)].map((b) => b.toString(16).padStart(2, '0')).join('');
  } catch {
    let h = 2166136261;
    for (let i = 0; i < text.length; i++) h = Math.imul(h ^ text.charCodeAt(i), 16777619);
    return (h >>> 0).toString(16).padStart(8, '0');
  }
}
