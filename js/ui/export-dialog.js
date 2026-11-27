// Export dialog: make a post (sized for each app), image (+ wallpaper pack), video (MP4 / WebM / GIF),
// live wallpaper, code and project tabs.

import { h, icon, toast, downloadBlob, slug } from './dom.js';
import { addAsset, persistAsset, assetUrls, usedAssets } from '../layers.js';
import {
  exportImage, exportVideo, exportGif, exportPack, exportHTML, exportFigmaSVG, exportPaletteCard, outputSize, sizeForShortSide, videoSupport,
  videoBitrate, PACK_SIZES, renderPixels, renderThumbnail, renderThumbnailAsync,
} from '../export.js';
import { luminance } from '../color-names.js';
import { buildModel, sampleGrid, gridFor, generate, CODE_FORMATS, aiPrompt } from '../codegen.js';
import { hydrate, clone } from '../state.js';
import { shareUrl } from '../share-link.js';
import { startJob } from './background-job.js';
import { offerShowcase } from '../showcase.js';
import { offerSignIn, PRO_ADDS } from './guest-export.js';
import { claudeBrief, lookFromPrompt, CLAUDE_TARGETS } from '../claude-brief.js';
import { proContent, FREE_IMAGE_SCALE, FREE_IMAGE_SIDE, FREE_VIDEO_SHORT, FREE_MAX_FPS, FREE_VIDEO_QUALITY, FREE_EXPORTS_DAY, FREE_EXPORTS_MONTH } from '../pro.js';
import { trackJumps } from '../keyframes.js';
import { track, trackPreset } from '../track.js';
import { ALL_SIZES } from '../presets.js';
import { PLATFORMS, ALL_PLATFORMS, ratioLabel, recommendedLength, lengthOptions, brandMark, BRAND_BG } from '../social.js';

const PREFS_KEY = 'backdrop:export';

function loadPrefs() {
  const base = {
    tab: 'image', format: 'png', scale: 1, quality: 0.92,
    vformat: 'mp4', vshort: 1080, fps: 30, loops: 1, vquality: 'high', gifWidth: 640, gifFps: 20,
    wmax: 2560, wfps: 60, pack: ['desktop4k', 'laptop', 'phone', 'tablet'],
    wkind: 'wallpaper', pageHeadline: 'Make something beautiful', pageText: 'A few words about what you do, over a background that moves.', pageButton: 'Get started', pageLink: '#',
    cardTheme: 'light',
    codeFmt: 'css', aiTarget: 'image', codeAnim: true,
    shape: 'canvas', shapeW: 1080, shapeH: 1350,
    claudeTarget: 'code',
    post: '', postKind: 'video', postLen: 0,
  };
  try {
    const saved = JSON.parse(localStorage.getItem(PREFS_KEY) || '{}');
    return { ...base, ...saved, pack: Array.isArray(saved.pack) ? saved.pack : base.pack };
  } catch {
    return base;
  }
}

function seg(options, get, set) {
  const btns = options.map((o) => h('button', { type: 'button', class: 'seg-btn', title: o.title || '', onclick: () => { set(o.value); refresh(); } }, o.label));
  const refresh = () => btns.forEach((b, i) => b.classList.toggle('active', options[i].value === get()));
  refresh();
  return { el: h('div', { class: 'segmented wrap' }, btns), refresh, btns, options };
}

/** Mark the options of a segmented control that need Pro. Returns a function that shows/hides the marks. */
function proMarks(segObj, locked) {
  const marks = [];
  segObj.options.forEach((o, i) => {
    if (!locked(o.value)) return;
    const m = h('span', { class: 'pro-chip' }, 'PRO');
    segObj.btns[i].append(m);
    marks.push(m);
  });
  return (isPro) => marks.forEach((m) => (m.hidden = isPro));
}

// Export shapes. The design is laid out again for the new shape (like the wallpaper pack).
const SHAPES = [
  { value: 'canvas', label: 'Canvas', title: 'The size you designed at' },
  { value: 'landscape', label: 'Horizontal', ratio: 16 / 9, title: '16:9 · desktops, YouTube, slides, TVs' },
  { value: 'portrait', label: 'Vertical', ratio: 9 / 16, title: '9:16 · phones, Reels, TikTok, Stories' },
  { value: 'square', label: 'Square', ratio: 1, title: '1:1 · posts and profile headers' },
  { value: 'feed', label: '4:5', ratio: 4 / 5, title: '4:5 · Instagram and feed posts' },
  { value: 'custom', label: 'Custom', title: 'Your own width and height in pixels' },
];
const SHAPE_MIN = 16;
const SHAPE_MAX = 8192;
const clampPx = (v, d) => Math.max(SHAPE_MIN, Math.min(SHAPE_MAX, Math.round(+v) || d));

/** A small rectangle drawn in the shape's proportions. */
function shapeGlyph(ratio) {
  const k = 13;
  return h('span', { class: 'shape-glyph', 'aria-hidden': 'true', style: { width: `${Math.round(ratio >= 1 ? k : k * ratio)}px`, height: `${Math.round(ratio >= 1 ? k / ratio : k)}px` } });
}

const field = (label, control, hint) =>
  h('div', { class: 'field' }, h('div', { class: 'field-label' }, label, hint ? h('span', { class: 'field-hint' }, hint) : null), control);

function progressUI() {
  const bar = h('div', { class: 'progress-bar' });
  const text = h('span', { class: 'progress-text' }, '0%');
  const el = h('div', { class: 'progress', hidden: true }, h('div', { class: 'progress-track' }, bar), text);
  let t0 = 0;
  return {
    el,
    start() {
      t0 = performance.now();
      el.hidden = false;
      this.set(0);
    },
    set(p) {
      bar.style.width = `${(p * 100).toFixed(1)}%`;
      const secs = (performance.now() - t0) / 1000;
      const eta = p > 0.02 ? Math.max(0, secs / p - secs) : null;
      text.textContent = `${Math.round(p * 100)}%${eta != null ? ` · ${Math.ceil(eta)} s left` : ''}`;
    },
    stop() {
      el.hidden = true;
    },
  };
}

/** A still of a design (its first frame), 960 px on the long side: what the showcase gets for a video. */
async function stillOf(st) {
  const s = clone(st);
  const k = 960 / Math.max(s.canvas.width, s.canvas.height);
  s.canvas.width = Math.max(64, Math.round(s.canvas.width * k));
  s.canvas.height = Math.max(64, Math.round(s.canvas.height * k));
  return (await fetch(await renderThumbnailAsync(s, s.canvas.width, s.canvas.height))).blob();
}

export function createExportDialog({ store, getLoopT, setBusy, onSwitchToMotion, pro, account }) {
  const prefs = loadPrefs();
  const isPro = () => (pro ? pro.isPro() : true);
  // Free users keep the settings they chose, but exports use the largest free option.
  const effScale = () => (isPro() ? prefs.scale : Math.min(prefs.scale, FREE_IMAGE_SCALE));
  const effShort = () => (isPro() || FREE_VIDEO_SHORT.includes(prefs.vshort) ? prefs.vshort : Math.max(...FREE_VIDEO_SHORT));
  const effFps = () => (isPro() ? prefs.fps : Math.min(prefs.fps, FREE_MAX_FPS));
  const effLoops = () => (isPro() ? prefs.loops : 1);
  const effQuality = () => (isPro() || FREE_VIDEO_QUALITY.includes(prefs.vquality) ? prefs.vquality : 'high');
  const effShape = () => (isPro() || prefs.shape !== 'custom' ? prefs.shape : 'canvas');
  const guard = (setter, freeOk, reason) => (v) => {
    if (!isPro() && !freeOk(v)) {
      pro?.upgrade(reason);
      return;
    }
    setter(v);
  };
  const needPro = (reason, fn) => (...args) => {
    if (!isPro()) {
      pro?.upgrade(reason);
      return;
    }
    fn(...args);
  };
  const save = () => {
    try {
      localStorage.setItem(PREFS_KEY, JSON.stringify(prefs));
    } catch {
      /* ignore */
    }
  };
  const set = (k) => (v) => {
    prefs[k] = v;
    save();
    update();
  };
  const get = (k) => () => prefs[k];
  let busy = false;
  let abort = null;
  // A video, GIF or pack render: it keeps going when the window is closed (see background-job.js).
  let job = null;
  // The preview rests while this window is open on a render (the render gets the graphics chip) and
  // plays again once it's closed: the render goes on behind while you work.
  const syncBusy = () => setBusy?.(busy && !backdrop.hidden);
  function startRender(label) {
    job = startJob({ label, onShow: () => open(), onCancel: () => abort?.abort() });
    closeBtn.disabled = false;
  }

  // ---- Free exports: 3 a day and 15 a month (FREE_EXPORTS_DAY, FREE_EXPORTS_MONTH), counted with the account (Pro is unlimited).
  const quotaNotes = [];
  // Under each export button: how many free exports are left (a guest's carry a small mark, with a
  // link to sign in free and lose it), and what Pro adds, shown while it is being decided.
  function quotaNote() {
    const text = h('span');
    const signIn = h('button', { type: 'button', class: 'link-btn', hidden: true, onclick: () => account?.requestSignIn?.('Sign in free and your exports have no mark.') }, 'Sign in free');
    const line = h('p', { class: 'note quota-line' }, text, ' ', signIn);
    const adds = h('p', { class: 'note pro-adds' }, icon('sparkles', 12), h('span', null, PRO_ADDS), ' ',
      h('button', { type: 'button', class: 'link-btn', onclick: () => pro?.upgrade('Unlimited exports, 4K and 60 fps video, 8K pictures and every Pro preset.') }, 'See Pro'));
    const el = h('div', { class: 'quota-note', hidden: true }, line, adds);
    quotaNotes.push({ el, line, text, signIn, adds });
    return el;
  }
  function syncQuota() {
    const free = !isPro() && account;
    let words = '';
    const asGuest = free && account.guest;
    const left = free ? account.remaining() : null;
    if (asGuest) words = `No account needed: export now${left ? ` (${left.day} of ${FREE_EXPORTS_DAY} left today)` : ''}. Your files carry a small “Made with hueloop.app” mark.`;
    else if (free && left) words = `${left.day} of ${FREE_EXPORTS_DAY} free exports left today (${left.month} of ${FREE_EXPORTS_MONTH} this month).`;
    for (const q of quotaNotes) {
      q.text.textContent = words;
      q.line.hidden = !words;
      q.signIn.hidden = !asGuest;
      q.adds.hidden = !free;
      q.el.hidden = !free || (!words && !free);
    }
    syncPlan();
  }
  /** Whether this export carries the mark: a guest's, or Pro content on the free plan. */
  function markFor(st) {
    return !isPro() && (!!account?.guest || proContent(st).length > 0);
  }
  /** Count a free export before it starts. Resolves with a ticket, or null when it can't go ahead. */
  async function beginExport(kind) {
    const ticket = await reserveExport(kind);
    // Counted for /stats: which preset this design came from (free and Pro exports alike).
    if (ticket) trackPreset('export', store.state.preset);
    return ticket;
  }
  async function reserveExport(kind) {
    if (!account || isPro()) return { ok: true, pro: true };
    let r;
    try {
      r = await account.reserveExport(kind);
      if (r.reason === 'signin') {
        const ok = await account.requestSignIn(`Sign in to export. It’s free: ${FREE_EXPORTS_DAY} exports a day, ${FREE_EXPORTS_MONTH} a month.`);
        if (!ok) return null;
        if (isPro()) return { ok: true, pro: true };
        r = await account.reserveExport(kind);
      }
    } catch (e) {
      toast(e.message || 'Couldn’t start the export', { error: true });
      return null;
    }
    syncQuota();
    if (r.ok) return r;
    pro?.upgrade(r.reason === 'month'
      ? `You’ve used this month’s ${FREE_EXPORTS_MONTH} free exports. Pro exports are unlimited.`
      : `You’ve used today’s ${FREE_EXPORTS_DAY} free exports. Pro exports are unlimited.`);
    return null;
  }

  /** The design at the export shape: the canvas, a standard ratio at the same longer side, or a custom size. */
  function shaped(s) {
    const f = SHAPES.find((x) => x.value === effShape());
    if (!f || f.value === 'canvas') return s;
    let w;
    let hh;
    if (f.value === 'custom') {
      w = clampPx(prefs.shapeW, 1080);
      hh = clampPx(prefs.shapeH, 1350);
    } else {
      const long = Math.max(s.canvas.width, s.canvas.height);
      w = f.ratio >= 1 ? long : Math.round(long * f.ratio);
      hh = f.ratio >= 1 ? Math.round(long / f.ratio) : long;
    }
    if (w === s.canvas.width && hh === s.canvas.height) return s;
    return { ...s, canvas: { ...s.canvas, preset: 'custom', width: w, height: hh } };
  }

  // The Shape field appears on the Image and Video tabs; both copies share one setting and preview.
  const shapeViews = [];
  const shapeMarks = [];
  function shapeField() {
    const sg = seg(SHAPES.map((o) => ({ value: o.value, title: o.title, label: [o.ratio ? shapeGlyph(o.ratio) : null, o.label] })), effShape,
      guard(set('shape'), (v) => v !== 'custom', 'Custom export sizes are part of Pro.'));
    sg.el.classList.add('shape-seg');
    shapeMarks.push(proMarks(sg, (v) => v === 'custom'));
    const num = (k, label) => {
      const el = h('input', { type: 'number', class: 'text-input num', min: SHAPE_MIN, max: SHAPE_MAX, step: 1, inputmode: 'numeric', 'aria-label': label });
      el.addEventListener('change', () => set(k)(clampPx(el.value, prefs[k])));
      return el;
    };
    const wIn = num('shapeW', 'Width in pixels');
    const hIn = num('shapeH', 'Height in pixels');
    const swap = h('button', {
      type: 'button', class: 'icon-btn', title: 'Swap width and height', 'aria-label': 'Swap width and height',
      onclick: () => {
        const w = prefs.shapeW;
        prefs.shapeW = prefs.shapeH;
        set('shapeH')(w);
      },
    }, icon('swap', 14));
    const custom = h('div', { class: 'shape-custom' }, wIn, h('span', { class: 'shape-x' }, '×'), hIn, h('span', { class: 'field-hint' }, 'px'), swap);
    const img = h('img', { class: 'shape-thumb', alt: '' });
    const box = h('div', { class: 'shape-preview' }, img);
    const view = { sg, wIn, hIn, custom, img, box, key: '' };
    shapeViews.push(view);
    return {
      box,
      field: h('div', { class: 'field' },
        h('div', { class: 'field-label' }, 'Shape', h('span', { class: 'field-hint' }, 'the design is re-fitted; check the preview')),
        sg.el, custom),
    };
  }
  function refreshShapes(visibleOnly) {
    const s = shaped(store.state);
    const { width: cw, height: ch } = s.canvas;
    const k = Math.min(460 / cw, 210 / ch);
    const tw = Math.max(8, Math.round(cw * k));
    const th = Math.max(8, Math.round(ch * k));
    for (const v of shapeViews) {
      v.sg.refresh();
      v.custom.hidden = effShape() !== 'custom';
      if (document.activeElement !== v.wIn) v.wIn.value = prefs.shapeW;
      if (document.activeElement !== v.hIn) v.hIn.value = prefs.shapeH;
      if (visibleOnly && !v.box.offsetParent) continue;
      const key = `${store.rev}|${cw}x${ch}|${getLoopT().toFixed(3)}`;
      if (v.key === key) continue;
      v.key = key;
      v.img.style.width = `${tw}px`;
      v.img.style.height = `${th}px`;
      try {
        v.img.src = renderThumbnail(s, Math.round(tw * 2), Math.round(th * 2), getLoopT());
      } catch {
        v.box.hidden = true;
      }
    }
  }

  // ---- Make a post: pick where it's going; the size, file type and loop length follow. The design
  // is re-fitted to that shape (like the Shape setting), so the canvas itself doesn't change.
  let postView = 'grid';
  const curPlatform = () => ALL_PLATFORMS.find((p) => p.id === prefs.post) || null;
  const curKind = () => {
    const p = curPlatform();
    return p && p.kinds.includes(prefs.postKind) ? prefs.postKind : p?.kinds[0] || 'video';
  };
  const curLen = () => {
    const p = curPlatform();
    const d = store.state.anim.duration;
    return p && lengthOptions(p, d).includes(prefs.postLen) ? prefs.postLen : p ? recommendedLength(p, d) : d;
  };
  /** The design as it goes out for place `p`: its shape, and for a video its loop length. */
  function postState(p, kind) {
    const s = store.state;
    const st = { ...s, canvas: { ...s.canvas, preset: 'custom', width: p.w, height: p.h } };
    if (kind === 'video') st.anim = { ...s.anim, duration: curLen() };
    return st;
  }
  // Keyframes that end on a different look play backward every other loop: two loops make the
  // video end where it starts, so the app's replay has no jump.
  const bounces = (s) => s.anim.keyBounce !== false && s.tracks.some((tr) => tr.on !== false && trackJumps(tr));
  const badge = (p, size = 30) => {
    const el = h('span', { class: 'post-badge', style: { width: `${size}px`, height: `${size}px`, background: p.brand ? BRAND_BG[p.brand] : '' } });
    if (p.brand) el.innerHTML = brandMark(p.brand);
    else el.append(icon(p.icon, Math.round(size * 0.55)));
    return el;
  };
  const kindText = (p) => (p.kinds.length > 1 ? 'video or image' : p.kinds[0]);
  const postCards = new Map();
  function pickPlatform(id) {
    const p = ALL_PLATFORMS.find((x) => x.id === id);
    if (!p) return;
    prefs.post = id;
    prefs.postLen = 0;
    // A moving design makes a video wherever the place takes one; a Still design, an image.
    const want = store.state.output === 'still' ? 'image' : 'video';
    prefs.postKind = p.kinds.includes(want) ? want : p.kinds[0];
    postView = 'detail';
    save();
    update();
    body.scrollTop = 0;
  }
  const postGrid = h('div', { class: 'post-pick' },
    h('p', { class: 'lead' }, 'Where is it going? Pick a place, and the size, length and file type are set for you.'),
    PLATFORMS.map((g) => h('div', { class: 'post-group' },
      h('div', { class: 'post-group-label' }, g.group),
      h('div', { class: 'post-grid' }, g.items.map((p) => {
        const b = h('button', { type: 'button', class: 'post-card', onclick: () => pickPlatform(p.id) },
          badge(p),
          h('span', { class: 'post-card-text' }, h('span', { class: 'post-name' }, p.name), h('span', { class: 'post-meta' }, `${ratioLabel(p.w, p.h)} · ${kindText(p)}`)));
        postCards.set(p.id, b);
        return b;
      })))));
  const postBadge = h('span', { class: 'post-head-badge' });
  const postTitle = h('b', { class: 'post-title' });
  const postSize = h('span', { class: 'post-size' });
  const postImg = h('img', { class: 'post-thumb', alt: '' });
  const postPreview = h('div', { class: 'post-preview' }, postImg);
  const postKind = seg([{ value: 'video', label: [icon('film', 14), 'Video'] }, { value: 'image', label: [icon('image', 14), 'Image'] }], curKind, (v) => {
    prefs.postKind = v;
    save();
    update();
  });
  const fPostKind = field('Type', postKind.el);
  const lenWrap = h('div', { class: 'segmented wrap' });
  const fPostLen = field('Length', lenWrap, 'plays on repeat without a jump');
  let lenKey = '';
  function renderLen(p) {
    const d = store.state.anim.duration;
    const rec = recommendedLength(p, d);
    const cur = curLen();
    const key = `${p.id}|${d}|${cur}`;
    if (key === lenKey) return;
    lenKey = key;
    lenWrap.replaceChildren(...lengthOptions(p, d).map((v) => h('button', {
      type: 'button', class: `seg-btn${v === cur ? ' active' : ''}`, title: v === rec ? 'Best for this place' : Math.abs(v - d) < 0.05 ? 'Your design’s own loop' : '',
      onclick: () => {
        prefs.postLen = v;
        save();
        update();
      },
    }, `${v} s`, v === rec ? h('span', { class: 'post-best' }, 'best') : null)));
  }
  const postInfo = h('div', { class: 'out-size' });
  const postNote = h('p', { class: 'note' });
  const postProText = h('span');
  const postPro = h('p', { class: 'note pro-note', hidden: true }, postProText, ' ',
    h('button', { type: 'button', class: 'link-btn', onclick: () => pro?.upgrade('Pro exports Pro presets, pictures and text without the watermark.') }, 'Remove it with Pro'));
  const postStill = h('div', { class: 'still-notice' },
    h('p', { class: 'lead' }, 'This design is set to Still. Switch to Motion to make a video, or choose Image.'),
    h('button', { type: 'button', class: 'btn primary wide', onclick: () => { onSwitchToMotion?.(); update(); } }, icon('motion', 16), 'Switch to Motion'));
  const postProgress = progressUI();
  const postBtnLabel = h('span');
  const postBtn = h('button', { type: 'button', class: 'btn primary wide post-go', onclick: doPost }, icon('download', 16), postBtnLabel);
  const postCancel = h('button', { type: 'button', class: 'btn wide', hidden: true, onclick: () => abort?.abort() }, 'Cancel');
  const postEdit = h('button', { type: 'button', class: 'link-btn', onclick: editInShape }, 'Edit the design in this shape');
  const postDetail = h('div', { class: 'post-detail', hidden: true },
    h('div', { class: 'post-top' },
      h('button', { type: 'button', class: 'link-btn post-back', onclick: () => { postView = 'grid'; update(); } }, '← All places'),
      h('div', { class: 'post-title-row' }, postBadge, h('div', { class: 'post-title-text' }, postTitle, postSize))),
    postPreview, fPostKind, fPostLen, postStill, postNote, postPro, quotaNote(),
    h('p', { class: 'note' }, 'Your design is fitted to this shape. ', postEdit, ' to move things around first.'));
  const postTab = h('div', { class: 'tab-pane' }, postGrid, postDetail);
  const postFoot = h('div', { class: 'export-foot' }, postProgress.el, quotaNote(),
    h('div', { class: 'foot-row' }, h('div', { class: 'foot-info' }, postInfo), h('div', { class: 'foot-actions' }, postCancel, postBtn)));
  let postThumbKey = '';

  function updatePost() {
    const p = curPlatform();
    const detail = postView === 'detail' && !!p;
    postGrid.hidden = detail;
    postDetail.hidden = !detail;
    postCards.forEach((b, id) => b.classList.toggle('active', id === prefs.post));
    if (!detail) return;
    const s = store.state;
    const pro_ = isPro();
    const kind = curKind();
    const video = kind === 'video';
    const still = s.output === 'still';
    postBadge.replaceChildren(badge(p, 38));
    postTitle.textContent = p.name;
    postSize.textContent = `${p.w} × ${p.h} · ${ratioLabel(p.w, p.h)}`;
    fPostKind.hidden = p.kinds.length < 2;
    postKind.refresh();
    fPostLen.hidden = !video || still;
    if (video) renderLen(p);
    postStill.hidden = !(video && still);
    postBtn.disabled = busy || (video && still);
    postBtnLabel.textContent = `Download for ${p.name}`;
    const ps = postState(p, kind);
    if (video) {
      const len = curLen();
      const loops = bounces(s) ? 2 : 1;
      const vs = sizeForShortSide(ps, 1080);
      const mb = (videoBitrate(vs.width, vs.height, 30, 'high') * len * loops) / 8 / 1048576;
      postInfo.textContent = `${vs.width} × ${vs.height} · MP4 · ${(len * loops).toFixed(len * loops % 1 ? 1 : 0)} s · 30 fps · up to ${mb < 10 ? mb.toFixed(1) : Math.round(mb)} MB`;
      const d = s.anim.duration;
      const k = d / len;
      postNote.textContent = (Math.abs(len - d) > 0.05
        ? `Your design loops every ${+d.toFixed(1)} s, so at ${len} s it moves ${k > 1 ? `${k.toFixed(1)}× faster` : `${(1 / k).toFixed(1)}× slower`}. `
        : '')
        + (loops > 1 ? 'Your keyframes play forward, then backward, so the video holds two loops. ' : '')
        + 'Apps play it on repeat, and the end joins the start seamlessly.';
    } else {
      const is = outputSize(ps, 1, { max: pro_ ? undefined : FREE_IMAGE_SIDE });
      postInfo.textContent = `${is.width} × ${is.height} · ${p.png ? 'PNG' : 'JPG'}`;
      postNote.textContent = still ? '' : `The frame at ${(getLoopT() * s.anim.duration).toFixed(1)} s. Pause and scrub the timeline to pick another moment.`;
    }
    const uses = proContent(s);
    postPro.hidden = pro_ || !uses.length;
    postProText.textContent = uses.length ? `This design uses ${uses.join(' and ')}, so free ${video ? 'videos' : 'images'} carry a small “Made with Hueloop” mark.` : '';
    // The preview, in the place's shape.
    const k = Math.min(420 / p.w, 230 / p.h);
    const tw = Math.max(8, Math.round(p.w * k));
    const th = Math.max(8, Math.round(p.h * k));
    const key = `${store.rev}|${p.id}|${getLoopT().toFixed(3)}`;
    if (key !== postThumbKey && postPreview.offsetParent) {
      postThumbKey = key;
      postImg.style.width = `${tw}px`;
      postImg.style.height = `${th}px`;
      try {
        postImg.src = renderThumbnail(postState(p, 'image'), tw * 2, th * 2, getLoopT());
      } catch {
        postPreview.hidden = true;
      }
    }
  }

  async function doPost() {
    const p = curPlatform();
    if (!p) return;
    const video = curKind() === 'video';
    if (video && store.state.output === 'still') return;
    const ticket = await beginExport(video ? 'video' : 'image');
    if (!ticket) return;
    let saved = false;
    setWorking(true);
    const free = !isPro();
    const watermark = markFor(store.state);
    const name = `${slug(store.state.name)}-${p.id}`;
    try {
      if (video) {
        abort = new AbortController();
        postProgress.start();
        postCancel.hidden = false;
        postBtn.hidden = true;
        // A copy: the design can be edited while it renders.
        const st = clone(postState(p, 'video'));
        startRender(`Rendering for ${p.name}`);
        const res = await exportVideo(st, {
          container: 'mp4', short: 1080, fps: 30, quality: 'high', loops: bounces(st) ? 2 : 1, watermark,
          onProgress: (v) => {
            postProgress.set(v);
            job?.set(v);
          },
          signal: abort.signal,
        });
        saved = await downloadBlob(res.blob, `${name}.${res.ext}`);
        const mb = (res.blob.size / 1048576).toFixed(1);
        if (saved && res.ext === 'mp4' && !String(res.codec).startsWith('avc1')) {
          toast(`Saved MP4 (${mb} MB) using VP9: this browser can’t encode H.264, and some apps may not accept it. Chrome, Edge or Safari make one every app takes.`, { ms: 8000 });
        } else if (saved) toast(`Ready for ${p.name} · ${res.width} × ${res.height} ${res.ext.toUpperCase()} · ${mb} MB`);
      } else {
        const res = await exportImage(postState(p, 'image'), getLoopT(), {
          format: p.png ? 'png' : 'jpeg', scale: 1, quality: 0.95, maxSide: free ? FREE_IMAGE_SIDE : undefined, watermark,
        });
        saved = await downloadBlob(res.blob, `${name}.${res.ext}`);
        if (saved) toast(`Ready for ${p.name} · ${res.width} × ${res.height} ${res.ext.toUpperCase()}`);
      }
      if (saved && ticket.guest) offerSignIn({ account, app: 'studio' });
    } catch (e) {
      if (e.name === 'AbortError') toast('Export cancelled');
      else {
        console.error(e);
        toast(e.message || 'Export failed', { error: true, ms: 5000 });
      }
    } finally {
      postProgress.stop();
      postCancel.hidden = true;
      postBtn.hidden = false;
      abort = null;
      job?.end(saved ? 'Video saved' : null);
      job = null;
      setWorking(false);
      if (!saved) await account?.releaseExport(ticket);
      syncQuota();
      update();
    }
  }

  /** Set the canvas to the place's size, so the design can be adjusted in that shape. */
  function editInShape() {
    const p = curPlatform();
    if (!p) return;
    const known = ALL_SIZES.find((z) => z.w === p.w && z.h === p.h);
    store.update((s) => {
      s.canvas.width = p.w;
      s.canvas.height = p.h;
      s.canvas.preset = known ? known.id : 'custom';
    }, { path: 'canvas' });
    store.commit();
    close();
    toast(`Canvas set to ${p.name} (${p.w} × ${p.h}). Make a post again when it’s ready.`, { ms: 4500 });
  }

  // ---- Image tab
  const imgFormat = seg([
    { value: 'png', label: 'PNG' }, { value: 'jpeg', label: 'JPG' }, { value: 'webp', label: 'WebP' },
    { value: 'svg', label: 'SVG for Figma', title: 'Separate layers for Figma: the picture, your text as real text and, with Pro, an editable gradient' },
  ], get('format'), set('format'));
  const svgNote = h('p', { class: 'note' });
  const imgScale = seg([1, 2, 3, 4].map((v) => ({ value: v, label: `${v}×` })), effScale,
    guard(set('scale'), (v) => v <= FREE_IMAGE_SCALE, 'Images at 3× and 4× (up to 8K) are part of Pro.'));
  const scaleMarks = proMarks(imgScale, (v) => v > FREE_IMAGE_SCALE);
  const qRange = h('input', { type: 'range', min: 0.5, max: 1, step: 0.01, 'aria-label': 'Quality' });
  const qVal = h('span', { class: 'field-value' });
  /** The slider's filled part and the number follow the value. */
  const syncQuality = () => {
    if (document.activeElement !== qRange) qRange.value = prefs.quality;
    qRange.style.setProperty('--p', `${((prefs.quality - 0.5) / 0.5) * 100}%`);
    qVal.textContent = `${Math.round(prefs.quality * 100)}%`;
  };
  qRange.addEventListener('input', () => set('quality')(parseFloat(qRange.value)));
  const qField = h('div', { class: 'field' }, h('div', { class: 'field-label field-label-row' }, 'Quality', h('span', { class: 'field-hint' }, 'JPG and WebP'), qVal), qRange);
  const imgSize = h('div', { class: 'out-size' });
  const frameNote = h('p', { class: 'note' });
  const imgPro = h('p', { class: 'note pro-note', hidden: true });
  const imgBtn = h('button', { type: 'button', class: 'btn primary wide', onclick: doImage }, icon('download', 16), 'Download image');
  const copyBtn = h('button', { type: 'button', class: 'btn', title: 'Copy the image (PNG) to paste into Figma, Slack, Docs or a chat', onclick: copyImage }, icon('copy', 16), 'Copy');
  const cardTheme = seg([{ value: 'light', label: 'Light' }, { value: 'dark', label: 'Dark' }], get('cardTheme'), set('cardTheme'));
  const cardBtn = h('button', { type: 'button', class: 'btn wide', onclick: doCard }, icon('palette', 16), 'Download palette card');

  const packChips = PACK_SIZES.map((p) => {
    const b = h('button', {
      type: 'button', class: 'pack-chip', title: `${p.w} × ${p.h}`,
      onclick: () => {
        const on = prefs.pack.includes(p.id);
        set('pack')(on ? prefs.pack.filter((x) => x !== p.id) : [...prefs.pack, p.id]);
      },
    }, h('span', { class: 'pack-name' }, p.label), h('span', { class: 'pack-size' }, `${p.w}×${p.h}`));
    return { b, p };
  });
  const packProgress = progressUI();
  const packLock = h('span', { class: 'pro-chip' }, 'PRO');
  const packBtn = h('button', { type: 'button', class: 'btn wide', onclick: needPro('The wallpaper pack is part of Pro.', doPack) }, icon('download', 16), 'Download pack (.zip)', packLock);
  const imgShape = shapeField();
  const imageTab = h('div', { class: 'tab-pane' },
    imgShape.box,
    field('Format', imgFormat.el),
    imgShape.field,
    field('Resolution', imgScale.el),
    qField,
    svgNote,
    frameNote,
    imgPro,
    quotaNote(),
    h('div', { class: 'pane-divider' }),
    h('div', { class: 'field' },
      h('div', { class: 'field-label' }, 'Wallpaper pack', h('span', { class: 'field-hint' }, 'same design, sized for each screen')),
      h('div', { class: 'pack-grid' }, packChips.map((c) => c.b))),
    packProgress.el,
    packBtn,
    h('div', { class: 'pane-divider' }),
    h('div', { class: 'field' },
      h('div', { class: 'field-label' }, 'Palette card', h('span', { class: 'field-hint' }, 'the design and its colors with names, codes and contrast, to share')),
      cardTheme.el),
    cardBtn);
  const imageFoot = h('div', { class: 'export-foot' }, quotaNote(),
    h('div', { class: 'foot-row' }, h('div', { class: 'foot-info' }, imgSize), h('div', { class: 'foot-actions' }, copyBtn, imgBtn)));

  // ---- Video tab
  const vFormat = seg([
    { value: 'mp4', label: 'MP4', title: 'H.264 — plays everywhere' },
    { value: 'webm', label: 'WebM', title: 'VP9 — great for the web' },
    { value: 'gif', label: 'GIF', title: 'Animated GIF — for slides, email and chat' },
  ], get('vformat'), set('vformat'));
  const vShort = seg([720, 1080, 1440, 2160].map((v) => ({ value: v, label: v === 2160 ? '4K' : `${v}p` })), effShort,
    guard(set('vshort'), (v) => FREE_VIDEO_SHORT.includes(v), 'Videos in 1440p and 4K are part of Pro.'));
  const shortMarks = proMarks(vShort, (v) => !FREE_VIDEO_SHORT.includes(v));
  const vFps = seg([24, 25, 30, 50, 60].map((v) => ({ value: v, label: `${v}` })), effFps,
    guard(set('fps'), (v) => v <= FREE_MAX_FPS, 'Videos at 50 and 60 fps are part of Pro.'));
  const fpsMarks = proMarks(vFps, (v) => v > FREE_MAX_FPS);
  const gifWidth = seg([480, 640, 800, 1080].map((v) => ({ value: v, label: `${v}px` })), get('gifWidth'), set('gifWidth'));
  const gifFps = seg([12, 15, 20, 25].map((v) => ({ value: v, label: `${v}` })), get('gifFps'), set('gifFps'));
  const vLoops = seg([1, 2, 3, 4, 5].map((v) => ({ value: v, label: `${v}×` })), effLoops,
    guard(set('loops'), (v) => v === 1, 'Several loops in one video are part of Pro.'));
  const loopMarks = proMarks(vLoops, (v) => v > 1);
  const vQuality = seg([
    { value: 'standard', label: 'Standard', title: 'Smaller files; fine grain may soften' },
    { value: 'high', label: 'High', title: 'Keeps grain and soft gradients crisp' },
    { value: 'ultra', label: 'Best', title: 'The most detail, for editing and big screens (large files)' },
  ], effQuality, guard(set('vquality'), (v) => FREE_VIDEO_QUALITY.includes(v), 'Best quality video is part of Pro.'));
  const qualityMarks = proMarks(vQuality, (v) => !FREE_VIDEO_QUALITY.includes(v));
  const fShort = field('Resolution', vShort.el, 'shorter side');
  const fFps = field('Frame rate', vFps.el, 'fps');
  const fGifW = field('Width', gifWidth.el);
  const fGifFps = field('Frame rate', gifFps.el, 'fps');
  const fQuality = field('Quality', vQuality.el);
  const vInfo = h('div', { class: 'out-size' });
  const vProgress = progressUI();
  const vBtn = h('button', { type: 'button', class: 'btn primary wide', onclick: doVideo }, icon('film', 16), 'Render video');
  const cancelBtn = h('button', { type: 'button', class: 'btn wide', hidden: true, onclick: () => abort?.abort() }, 'Cancel');
  const support = videoSupport();
  const vNote = h('p', { class: 'note' });
  // Free videos and GIFs have no watermark, unless the design uses Pro content (like images).
  const vProText = h('span');
  const vPro = h('p', { class: 'note pro-note', hidden: true }, vProText, ' ',
    h('button', { type: 'button', class: 'link-btn', onclick: () => pro?.upgrade('Pro exports Pro presets, pictures and text without the watermark.') }, 'Remove it with Pro'));
  const stillNotice = h('div', { class: 'still-notice' },
    h('p', { class: 'lead' }, 'This design is set to Still, so it has no animation to record.'),
    h('button', { type: 'button', class: 'btn primary wide', onclick: () => { onSwitchToMotion?.(); update(); } }, icon('motion', 16), 'Switch to Motion'));
  const vShape = shapeField();
  const videoControls = h('div', { class: 'tab-stack' },
    vShape.box, field('Format', vFormat.el), vShape.field, fShort, fGifW, fFps, fGifFps, field('Loops', vLoops.el, 'repeats in one file'), fQuality,
    vNote, vPro, quotaNote());
  const videoTab = h('div', { class: 'tab-pane' }, stillNotice, videoControls);
  const videoFoot = h('div', { class: 'export-foot' }, vProgress.el, quotaNote(),
    h('div', { class: 'foot-row' }, h('div', { class: 'foot-info' }, vInfo), h('div', { class: 'foot-actions' }, cancelBtn, vBtn)));

  // ---- Live wallpaper tab
  const wMax = seg([{ value: 1920, label: '1080p' }, { value: 2560, label: '1440p' }, { value: 3840, label: '4K' }], get('wmax'), set('wmax'));
  const wFps = seg([{ value: 30, label: '30 fps' }, { value: 60, label: '60 fps' }], get('wfps'), set('wfps'));
  const wallReason = 'Live wallpapers are part of Pro.';
  const wallLock = h('span', { class: 'pro-chip' }, 'PRO');
  const wKind = seg([
    { value: 'wallpaper', label: 'Wallpaper', title: 'Just the design, full screen' },
    { value: 'page', label: 'Web page', title: 'A headline, a line of text and a button over the live design' },
  ], get('wkind'), set('wkind'));
  const pageInput = (key, label, max) => {
    const el = h('input', { type: 'text', class: 'text-input', maxlength: max, 'aria-label': label, value: prefs[key] });
    el.addEventListener('input', () => set(key)(el.value));
    return field(label, el);
  };
  const pageFields = h('div', { class: 'tab-stack page-fields' },
    pageInput('pageHeadline', 'Headline', 90), pageInput('pageText', 'Text', 200), pageInput('pageButton', 'Button', 40), pageInput('pageLink', 'Button link', 300),
    h('p', { class: 'note' }, 'The text turns white or dark to stay readable on your design. Open the file in any editor to change it later.'));
  // A Mac can't use a web page (or a video) as its wallpaper by itself, and Plash, the free app
  // that can, takes an address rather than a file: so on a Mac the tab leads with a link
  // (hueloop.app/live/<code>, functions/api/live) and how to use it.
  const onMac = /Macintosh|Mac OS X/.test(navigator.userAgent) && !(navigator.maxTouchPoints > 1);
  const PLASH = 'https://apps.apple.com/app/plash/id1494023538';
  const LIVELY = 'https://www.rocksdanister.com/lively/';
  const liveUrl = h('input', { type: 'text', class: 'text-input live-url', readonly: '', 'aria-label': 'Live wallpaper link', onfocus: (e) => e.target.select() });
  const liveCopy = h('button', { type: 'button', class: 'btn', onclick: () => copyText(liveUrl.value, 'Link copied') }, icon('copy', 16), 'Copy');
  const liveBox = h('div', { class: 'live-link', hidden: '' }, liveUrl, liveCopy);
  const macSteps = h('div', { class: 'live-steps' },
    h('b', null, 'On a Mac'),
    h('ol', null,
      h('li', null, 'Get ', h('a', { href: PLASH, target: '_blank', rel: 'noopener' }, 'Plash'), ', free on the Mac App Store.'),
      h('li', null, 'Press ', h('b', null, 'Get link'), ' below: the link is copied.'),
      h('li', null, 'In Plash (in the menu bar), choose ', h('b', null, 'Add Website'), ', paste the link and press Add.')),
    h('p', { class: 'note' }, 'A Mac can only use a picture as wallpaper by itself. For a still one, download an Image and pick it in System Settings › Wallpaper › Add Photo.'));
  const wallTab = h('div', { class: 'tab-pane' },
    h('p', { class: 'lead' }, 'Your background, live on your screen: a link to paste into a wallpaper app, or a single self-contained HTML file that renders it on the GPU at any screen size, in a few hundred KB.'),
    onMac ? macSteps : null,
    liveBox,
    field('Make', wKind.el),
    pageFields,
    field('Max resolution', wMax.el),
    field('Frame-rate cap', wFps.el),
    h('ul', { class: 'uses' },
      h('li', null, h('b', null, 'macOS'), ' — ', h('a', { href: PLASH, target: '_blank', rel: 'noopener' }, 'Plash'), ' (free): Add Website, then paste the link from Get link'),
      h('li', null, h('b', null, 'Windows'), ' — ', h('a', { href: LIVELY, target: '_blank', rel: 'noopener' }, 'Lively Wallpaper'), ' (free): add the link or the .html file; or Wallpaper Engine (web wallpaper)'),
      h('li', null, h('b', null, 'Streaming & signage'), ' — OBS browser source, lobby screens, kiosks: the link or the file'),
      h('li', null, h('b', null, 'Websites'), ' — embed the link with an <iframe> as a hero background')));
  const linkBtn = h('button', { type: 'button', class: `btn${onMac ? ' primary' : ''}`, onclick: needPro(wallReason, () => doLiveLink()) }, icon('globe', 16), 'Get link', onMac ? wallLock : null);
  const wallFoot = h('div', { class: 'export-foot' },
    h('div', { class: 'foot-row' },
      h('div', { class: 'foot-info' }, onMac ? 'A link for Plash, or one .html file' : 'One .html file, or a link · renders live on the GPU'),
      h('div', { class: 'foot-actions' },
        h('button', { type: 'button', class: 'btn', onclick: needPro(wallReason, () => doHTML(true)) }, icon('eye', 16), 'Preview'),
        linkBtn,
        h('button', { type: 'button', class: `btn${onMac ? '' : ' primary'}`, onclick: needPro(wallReason, () => doHTML(false)) }, icon('download', 16), 'Download .html', onMac ? null : wallLock))));

  // ---- Code tab: the design as CSS, Tailwind, SVG, React, SwiftUI, Flutter, tokens, an embed or an AI prompt
  const codeFmt = seg(CODE_FORMATS.map((f) => ({ value: f.value, label: f.label })), get('codeFmt'), set('codeFmt'));
  codeFmt.el.classList.add('code-formats');
  const aiTarget = seg([
    { value: 'image', label: 'Image AI', title: 'ChatGPT, Gemini, Firefly, Flux, Stable Diffusion' },
    { value: 'midjourney', label: 'Midjourney', title: 'With --ar and --style raw' },
    { value: 'video', label: 'Video AI', title: 'Sora, Veo, Runway, Kling: describes the motion and the loop' },
  ], get('aiTarget'), set('aiTarget'));
  const codeAnim = seg([{ value: true, label: 'Animated' }, { value: false, label: 'Still' }], get('codeAnim'), set('codeAnim'));
  const fAi = field('For', aiTarget.el);
  const fAnim = field('Motion', codeAnim.el, 'CSS animation');
  const codeEl = h('code');
  const blurEl = h('code', { class: 'code-blur', 'aria-hidden': 'true' });
  const codeBox = h('pre', { class: 'code-box', tabindex: '0', 'aria-label': 'Generated code' }, codeEl, blurEl);
  // Free users see the start of the code clearly and the rest blurred; copying and downloading it
  // is part of Pro.
  const codeReason = 'Copying code and AI prompts is part of Pro.';
  const codeLock = h('div', { class: 'code-lock', hidden: true },
    h('span', { class: 'code-lock-icon' }, icon('lock', 16)),
    h('p', null, h('b', null, 'The full code is in Pro'), h('span', null, 'Copy or download it, and every AI prompt.')),
    h('button', { type: 'button', class: 'btn primary', onclick: () => pro?.upgrade(codeReason) }, icon('sparkles', 15), 'Unlock with Pro'));
  const codeWrap = h('div', { class: 'code-wrap' }, codeBox, codeLock);
  const copyLock = h('span', { class: 'pro-chip' }, 'PRO');
  const dlLock = h('span', { class: 'pro-chip' }, 'PRO');
  const promptLock = h('span', { class: 'pro-chip' }, 'PRO');
  const codeMarks = (on) => {
    copyLock.hidden = on;
    dlLock.hidden = on;
    promptLock.hidden = on;
  };
  // The clear part, and the next lines for the blur. Those are scrambled (same shape, other
  // letters), so the full code isn't in the page.
  const CLEAR_LINES = 5;
  const scramble = (text) => text.replace(/[a-z]/g, () => 'abcdefghijklmnopqrstuvwxyz'[Math.floor(Math.random() * 26)])
    .replace(/[A-Z]/g, () => 'ABCDEFGHIJKLMNOPQRSTUVWXYZ'[Math.floor(Math.random() * 26)])
    .replace(/[0-9]/g, () => String(Math.floor(Math.random() * 10)));
  // Code: the first lines, each cut short (one long line can hold a whole gradient). A prompt is
  // prose, so only its first few words stay clear.
  const codePreview = (text, prose) => {
    if (prose) {
      const cut = text.slice(0, 64).replace(/\s+\S*$/, '');
      return { clear: `${cut}…\n`, blurred: scramble(text.slice(cut.length, cut.length + 900)) };
    }
    const lines = text.split('\n');
    const clear = lines.slice(0, CLEAR_LINES).map((l) => (l.length > 64 ? `${l.slice(0, 64)}…` : l)).join('\n');
    return { clear: `${clear}\n`, blurred: scramble(lines.slice(CLEAR_LINES, CLEAR_LINES + 14).join('\n')) };
  };
  const codeNote = h('p', { class: 'note' });
  const CODE_NOTES = {
    css: 'Paste it into your stylesheet and add class="hueloop-bg" to any element. Plain gradients come out as real CSS gradients, checked against your design; designs with more going on come out as a smooth version of the whole picture.',
    tailwind: 'Needs Tailwind CSS 3.3 or newer (it uses arbitrary values). Your palette is included as theme colors.',
    svg: 'A scalable vector file: opens in Figma, Illustrator, Sketch and every browser.',
    react: 'Save it as HueloopBackground.jsx and wrap your page with <HueloopBackground>. Works with Next.js, Vite and friends.',
    swiftui: 'For iOS 15+ and macOS 12+. Add the file to your Xcode project and use HueloopBackground() as a background, e.g. .background(HueloopBackground()).',
    flutter: 'Save it as hueloop_background.dart and wrap any widget: HueloopBackground(child: …).',
    tokens: 'Import the JSON into Tokens Studio for Figma or Style Dictionary, or use the CSS variables directly.',
    embed: 'A hero section with your design moving behind the content, using the live wallpaper (or a video) with a CSS fallback.',
    ai: 'Paste it into your favorite AI generator. Each model reads prompts a little differently, so treat it as a starting point.',
  };
  // The design sampled once per edit and moment; each format is written from it.
  let modelCache = { key: '', m: null };
  const codeCache = new Map();
  function codeModel() {
    const s = store.state;
    const key = `${store.rev}|${getLoopT().toFixed(3)}`;
    if (modelCache.key !== key) {
      const g = gridFor(s.canvas.width / s.canvas.height);
      const px = renderPixels(s, g.cols * 16, g.rows * 16, getLoopT());
      modelCache = { key, m: buildModel(s, sampleGrid(px.data, px.width, px.height, g.cols, g.rows)) };
      codeCache.clear();
    }
    return modelCache.m;
  }
  function codeText(fmt = prefs.codeFmt) {
    const s = store.state;
    let m;
    try {
      m = codeModel();
    } catch (e) {
      return `Couldn’t create the code: ${e.message}`;
    }
    const key = `${fmt}|${prefs.aiTarget}|${prefs.codeAnim}`;
    if (codeCache.has(key)) return codeCache.get(key);
    let text;
    try {
      text = generate(fmt, s, m, { animate: prefs.codeAnim, aiTarget: prefs.aiTarget, slugName: slug(s.name) });
    } catch (e) {
      text = `Couldn’t create the code: ${e.message}`;
    }
    codeCache.set(key, text);
    return text;
  }
  async function copyText(text, done) {
    try {
      await navigator.clipboard.writeText(text);
      toast(done);
    } catch {
      window.prompt('Copy this:', text);
    }
  }
  const AI_FOR = { image: 'image AI (ChatGPT, Gemini, Firefly, Flux)', midjourney: 'Midjourney', video: 'video AI (Sora, Veo, Runway, Kling)' };
  const copyCode = () => copyText(codeText(), prefs.codeFmt === 'ai' ? 'Prompt copied' : 'Code copied');
  const copyPrompt = () => copyText(codeText('ai'), `Prompt for ${AI_FOR[prefs.aiTarget]?.split(' (')[0] || 'AI'} copied`);
  function downloadCode() {
    const f = CODE_FORMATS.find((x) => x.value === prefs.codeFmt) || CODE_FORMATS[0];
    const name = prefs.codeFmt === 'ai' ? `${slug(store.state.name)}-prompt.txt` : prefs.codeFmt === 'react' ? 'HueloopBackground.jsx'
      : prefs.codeFmt === 'swiftui' ? 'HueloopBackground.swift' : prefs.codeFmt === 'flutter' ? 'hueloop_background.dart'
        : prefs.codeFmt === 'tokens' ? `${slug(store.state.name)}-tokens.txt` : `${slug(store.state.name)}.${f.ext}`;
    downloadBlob(new Blob([codeText()], { type: `${f.mime};charset=utf-8` }), name).then((ok) => ok && toast('Saved'));
  }
  const codeTab = h('div', { class: 'tab-pane' },
    h('p', { class: 'lead' }, 'Use your design in code: websites, apps, design tools and AI image or video generators.'),
    field('Format', codeFmt.el), fAi, fAnim, codeWrap,
    codeNote);
  // "Copy prompt" works from every format: an AI prompt that describes this design.
  const copyLabel = h('span', null, 'Copy');
  const promptBtn = h('button', { type: 'button', class: 'btn prompt-btn', onclick: needPro(codeReason, copyPrompt) }, icon('sparkles', 16), 'Copy prompt', promptLock);
  const codeFoot = h('div', { class: 'export-foot' },
    h('div', { class: 'foot-row' },
      h('div', { class: 'foot-info' }),
      h('div', { class: 'foot-actions' },
        h('button', { type: 'button', class: 'btn', onclick: needPro(codeReason, downloadCode) }, icon('download', 16), 'Download', dlLock),
        promptBtn,
        h('button', { type: 'button', class: 'btn primary', onclick: needPro(codeReason, copyCode) }, icon('copy', 16), copyLabel, copyLock))));

  // ---- Project tab
  const nameInput = h('input', { type: 'text', class: 'text-input', maxlength: 60, 'aria-label': 'Project name' });
  nameInput.addEventListener('change', () => store.set('name', nameInput.value.trim() || 'Untitled'));
  const fileInput = h('input', { type: 'file', accept: 'application/json,.json', hidden: true });
  fileInput.addEventListener('change', async () => {
    const f = fileInput.files?.[0];
    if (!f) return;
    try {
      const data = JSON.parse(await f.text());
      if (data && typeof data.assets === 'object') {
        for (const [id, url] of Object.entries(data.assets)) {
          if (/^img-[a-z0-9-]{1,40}$/.test(id) && typeof url === 'string' && url.startsWith('data:image/')) {
            addAsset(url, id);
            persistAsset(id);
          }
        }
      }
      store.replace(hydrate(data));
      toast(`Imported “${store.state.name}”`);
      close();
    } catch {
      toast('That file is not a valid Hueloop project.', { error: true });
    }
    fileInput.value = '';
  });
  const projectTab = h('div', { class: 'tab-pane' },
    field('Name', nameInput),
    h('div', { class: 'btn-row' },
      h('button', { type: 'button', class: 'btn wide', onclick: copyLink }, icon('share', 16), 'Copy share link'),
      h('button', {
        type: 'button', class: 'btn wide', onclick: () => {
          // Pictures used by the image layer travel inside the project file.
          const blob = new Blob([JSON.stringify({ ...store.state, assets: assetUrls(usedAssets(store.state)) }, null, 2)], { type: 'application/json' });
          downloadBlob(blob, `${slug(store.state.name)}.hueloop.json`).then((ok) => ok && toast('Project saved'));
        },
      }, icon('download', 16), 'Save .json')),
    h('button', { type: 'button', class: 'btn wide', onclick: () => fileInput.click() }, icon('upload', 16), 'Open project (.json)'),
    fileInput,
    h('p', { class: 'note' }, 'Share links contain the whole design — anyone who opens one gets an editable copy. Your latest work is also autosaved in this browser.'));

  // ---- For Claude: the exact background, as files, and a brief to paste into Claude with them.
  const claudeTarget = seg(CLAUDE_TARGETS, get('claudeTarget'), set('claudeTarget'));
  const cProgress = progressUI();
  const cCancel = h('button', { type: 'button', class: 'btn wide', hidden: true, onclick: () => abort?.abort() }, 'Cancel');
  const cBase = () => slug(store.state.name || 'background');
  /** The loop's size, frame rate and length: the Video & GIF settings (always MP4 here). */
  function claudeFiles() {
    const st = shaped(store.state);
    const v = sizeForShortSide(st, effShort());
    const secs = st.anim.duration * effLoops();
    const bounces = st.anim.keyBounce !== false && st.tracks.some((tr) => tr.on !== false && trackJumps(tr));
    return {
      base: cBase(),
      video: { w: v.width, h: v.height, fps: effFps(), secs, seamless: st.output !== 'still' && !(bounces && effLoops() % 2 === 1) },
      still: { w: v.width, h: v.height },
      live: isPro(),
    };
  }
  function claudeText() {
    const st = store.state;
    let look = '';
    try {
      look = lookFromPrompt(aiPrompt(st, codeModel(), 'image'));
    } catch {
      /* no description */
    }
    return claudeBrief(st, { target: prefs.claudeTarget || 'code', files: claudeFiles(), look });
  }
  const cBrief = h('pre', { class: 'code-box wrap claude-brief', tabindex: '0', 'aria-label': 'The brief for Claude' });
  const cLoopInfo = h('small');
  const cStillInfo = h('small');
  async function doClaudeStill() {
    const ticket = await beginExport('image');
    if (!ticket) return;
    let saved = false;
    setWorking(true);
    try {
      const st = clone(shaped(store.state));
      const f = claudeFiles();
      const free = !isPro();
      // Exactly the loop's first frame, at the loop's size.
      const res = await exportImage(st, 0, { format: 'png', size: { width: f.still.w, height: f.still.h }, watermark: markFor(st) });
      saved = await downloadBlob(res.blob, `${f.base}-still.png`);
      if (saved) toast(`Saved ${f.base}-still.png · ${res.width} × ${res.height}`);
    } catch (e) {
      console.error(e);
      toast(e.message || 'Image export failed', { error: true });
    } finally {
      setWorking(false);
      if (!saved) await account?.releaseExport(ticket);
      syncQuota();
    }
  }
  const cLoopBtn = h('button', { type: 'button', class: 'btn primary', onclick: () => doVideo(null, { name: `${cBase()}-loop`, progress: cProgress, cancel: cCancel }) }, icon('film', 16), 'Download loop (MP4)');
  const cStillBtn = h('button', { type: 'button', class: 'btn', onclick: doClaudeStill }, icon('image', 16), 'Download still (PNG)');
  async function copyBrief() {
    const text = claudeText();
    try {
      await navigator.clipboard.writeText(text);
      toast('Copied. Paste it into Claude and attach the two files.', { ms: 4000 });
    } catch {
      window.prompt('Copy this brief:', text);
    }
  }
  // In After Effects the panel does all of this in one click: say so there.
  const cAePanel = h('p', { class: 'claude-plugin', hidden: true }, icon('film', 15),
    h('span', null, 'In After Effects? The Hueloop panel adds the background straight to your comp, no downloads. '),
    h('a', { href: '/plugins#after-effects', target: '_blank', rel: 'noopener' }, 'Get the panel'));
  const claudeTab = h('div', { class: 'tab-pane' },
    h('p', { class: 'lead' }, 'Use this exact background in what you make with Claude. Download the loop and the still, then paste the brief into Claude with the two files: it builds your graphics on top of the real background instead of drawing a lookalike.'),
    field('Working in', claudeTarget.el),
    cAePanel,
    h('div', { class: 'claude-step' },
      h('b', null, '1 · Download the background'),
      h('ul', { class: 'claude-files' }, h('li', null, cLoopInfo), h('li', null, cStillInfo)),
      h('div', { class: 'btn-row' }, cLoopBtn, cStillBtn),
      cProgress.el, cCancel,
      h('p', { class: 'note' }, 'The loop uses your Video & GIF settings (resolution, frame rate, quality, loops), always as MP4; the still is its first frame at the same size. ',
        h('button', { type: 'button', class: 'link-btn', onclick: () => set('tab')('video') }, 'Change the video settings'))),
    h('div', { class: 'claude-step' },
      h('b', null, '2 · Paste this into Claude, with the two files'),
      cBrief,
      h('p', { class: 'note' }, 'Ask for what you want after it, for example "Make a 15 s lower third in my brand colors over this background". If you rename the files, rename them in the brief too.')),
    quotaNote());
  const claudeFoot = h('div', { class: 'export-foot' },
    h('div', { class: 'foot-row' },
      h('div', { class: 'foot-info' }, 'The real background, not a description of it'),
      h('div', { class: 'foot-actions' },
        h('button', { type: 'button', class: 'btn primary', onclick: copyBrief }, icon('copy', 16), 'Copy brief for Claude'))));
  function updateClaude() {
    const f = claudeFiles();
    cLoopInfo.textContent = `${f.base}-loop.mp4 · ${f.video.w} × ${f.video.h} · ${f.video.fps} fps · ${f.video.secs.toFixed(f.video.secs % 1 ? 1 : 0)} s${f.video.seamless ? ' · seamless loop' : ''}`;
    cStillInfo.textContent = `${f.base}-still.png · ${f.still.w} × ${f.still.h} · its first frame`;
    cBrief.textContent = claudeText();
    cAePanel.hidden = prefs.claudeTarget !== 'ae';
  }

  const tabs = [
    { id: 'post', label: 'Make a post', desc: 'Instagram, TikTok, YouTube…', title: 'Sized for Instagram, TikTok, YouTube and more', icon: 'send', el: postTab, foot: postFoot },
    { id: 'image', label: 'Image', desc: 'PNG, JPG or WebP, up to 8K', icon: 'image', el: imageTab, foot: imageFoot },
    { id: 'video', label: 'Video & GIF', desc: 'Seamless MP4, WebM or GIF', title: 'Video (MP4, WebM) and GIF', icon: 'film', el: videoTab, foot: videoFoot },
    { id: 'wallpaper', label: 'Live wallpaper', desc: 'Wallpaper or web page', icon: 'monitor', el: wallTab, foot: wallFoot },
    { id: 'claude', label: 'For Claude', desc: 'Exact background for edits', title: 'Files and a brief for Claude: motion graphics code, After Effects or your edit', icon: 'sparkles', el: claudeTab, foot: claudeFoot },
    { id: 'code', label: 'Code', desc: 'CSS, React, SwiftUI, AI prompts', icon: 'code', el: codeTab, foot: codeFoot },
    { id: 'project', label: 'Project', desc: 'Share link or .json file', icon: 'file', el: projectTab, foot: null },
  ];
  const tabBtns = tabs.map((t) => h('button', { type: 'button', class: `tab xnav-item xnav-${t.id}`, role: 'tab', title: t.title || '', onclick: () => set('tab')(t.id) },
    h('span', { class: 'xnav-icon' }, icon(t.icon, 17)),
    h('span', { class: 'xnav-text' }, h('b', null, t.label), h('small', null, t.desc))));
  const body = h('div', { class: 'tab-body' }, tabs.map((t) => t.el));
  const feet = h('div', { class: 'export-feet' }, tabs.map((t) => t.foot).filter(Boolean));
  const closeBtn = h('button', { type: 'button', class: 'icon-btn export-close', title: 'Close (Esc)', 'aria-label': 'Close', onclick: () => close() }, icon('close', 16));
  const titleEl = h('h2', { id: 'export-title', class: 'export-title' }, 'Export');
  const subEl = h('p', { class: 'export-sub' });
  const docEl = h('span', { class: 'export-doc' });

  // The plan card at the foot of the sidebar: exports left today, or Pro.
  const planTitle = h('b');
  const planText = h('span');
  const planBtn = h('button', { type: 'button', class: 'btn small primary' });
  const planCard = h('div', { class: 'export-plan' }, h('span', { class: 'export-plan-icon' }, icon('sparkles', 15)), h('div', { class: 'export-plan-text' }, planTitle, planText), planBtn);
  planBtn.addEventListener('click', () => {
    if (account?.enabled && !account.signedIn && !isPro()) account.requestSignIn?.();
    else pro?.upgrade('Unlimited exports, 4K video, 8K images, code and every Pro preset.');
  });
  function syncPlan() {
    const pro_ = isPro();
    planCard.classList.toggle('is-pro', pro_);
    planBtn.hidden = pro_;
    if (pro_) {
      planTitle.textContent = 'Hueloop Pro';
      planText.textContent = 'Unlimited exports, 4K 60 fps video and 8K images.';
    } else if (account?.guest) {
      planTitle.textContent = 'No account needed';
      planText.textContent = `Export now, with a small “Made with hueloop.app” mark. Sign in free to export without it: ${FREE_EXPORTS_DAY} a day.`;
      planBtn.textContent = 'Sign in free';
    } else {
      const left = account?.remaining?.();
      planTitle.textContent = 'Free plan';
      planText.textContent = `${left ? `${left.day} of ${FREE_EXPORTS_DAY} exports left today · ${left.month} this month` : `${FREE_EXPORTS_DAY} exports a day, up to 1080p video.`} Pro: 4K, 60 fps, unlimited.`;
      planBtn.textContent = 'Upgrade to Pro';
    }
  }

  const dialog = h('div', { class: 'modal export-modal', role: 'dialog', 'aria-modal': 'true', 'aria-labelledby': 'export-title' },
    h('aside', { class: 'export-side' },
      h('div', { class: 'export-side-head' }, h('span', { class: 'export-kicker' }, 'Export'), docEl),
      h('nav', { class: 'tabs xnav', role: 'tablist', 'aria-label': 'Export as' }, tabBtns),
      planCard),
    h('section', { class: 'export-main' },
      h('header', { class: 'export-head' }, h('div', { class: 'export-head-text' }, titleEl, subEl), closeBtn),
      body,
      feet));
  const backdrop = h('div', { class: 'modal-backdrop', hidden: true }, dialog);
  backdrop.addEventListener('pointerdown', (e) => {
    if (e.target === backdrop) close();
  });
  document.body.append(backdrop);

  const SUBS = {
    post: 'Pick where it’s going: the size, length and file type are set for you.',
    image: 'A still frame with every effect, at full resolution.',
    video: 'Rendered frame by frame, so the loop is perfectly smooth.',
    wallpaper: 'Your background, running live on any screen.',
    code: 'Use your design in websites, apps, design tools and AI generators.',
    claude: 'For motion graphics code, After Effects and your edit: the real background, ready to build on.',
    project: 'Keep an editable copy, or send it to someone.',
  };

  function update() {
    tabBtns.forEach((b, i) => {
      b.classList.toggle('active', tabs[i].id === prefs.tab);
      b.setAttribute('aria-selected', String(tabs[i].id === prefs.tab));
    });
    tabs.forEach((t) => {
      t.el.hidden = t.id !== prefs.tab;
      if (t.foot) t.foot.hidden = t.id !== prefs.tab;
    });
    const tab = tabs.find((t) => t.id === prefs.tab) || tabs[0];
    titleEl.textContent = tab.label;
    subEl.textContent = SUBS[tab.id] || '';
    docEl.textContent = store.state.name;
    syncPlan();
    [imgFormat, imgScale, vFormat, vShort, vFps, gifWidth, gifFps, vLoops, vQuality, wMax, wFps, wKind, cardTheme, codeFmt, aiTarget, codeAnim, claudeTarget].forEach((x) => x.refresh());
    if (prefs.tab === 'claude') updateClaude();
    pageFields.hidden = prefs.wkind !== 'page';
    if (prefs.tab === 'code') {
      fAi.hidden = prefs.codeFmt !== 'ai';
      fAnim.hidden = !['css', 'react'].includes(prefs.codeFmt) || store.state.output !== 'motion';
      codeBox.classList.toggle('wrap', prefs.codeFmt === 'ai');
      if (isPro()) {
        codeEl.textContent = codeText();
        blurEl.textContent = '';
      } else {
        const { clear, blurred } = codePreview(codeText(), prefs.codeFmt === 'ai');
        codeEl.textContent = clear;
        blurEl.textContent = blurred;
      }
      codeLock.hidden = isPro();
      codeWrap.classList.toggle('locked', !isPro());
      codeNote.textContent = CODE_NOTES[prefs.codeFmt] || '';
      const isAi = prefs.codeFmt === 'ai';
      promptBtn.hidden = isAi;
      promptBtn.title = `Copy a prompt that describes this design, for ${AI_FOR[prefs.aiTarget] || 'AI image and video tools'}`;
      copyLabel.textContent = isAi ? 'Copy prompt' : 'Copy code';
    }
    if (prefs.tab === 'post') updatePost();
    postFoot.hidden = prefs.tab !== 'post' || postView !== 'detail' || !curPlatform();
    const s = store.state;
    qField.hidden = prefs.format === 'png' || prefs.format === 'svg';
    svgNote.hidden = prefs.format !== 'svg';
    svgNote.textContent = isPro()
      ? 'Opens in Figma as separate layers: the picture, your text as real text, and an editable vector gradient under the picture (hide the picture to edit it).'
      : 'Opens in Figma as separate layers: the picture and your text as real text. Pro adds an editable vector gradient layer.';
    syncQuality();
    const pro_ = isPro();
    [scaleMarks, shortMarks, fpsMarks, loopMarks, qualityMarks, ...shapeMarks, codeMarks].forEach((f) => f(pro_));
    packLock.hidden = pro_;
    wallLock.hidden = pro_;
    const ss = shaped(s);
    const is = outputSize(ss, effScale(), { max: pro_ ? undefined : FREE_IMAGE_SIDE });
    const full = outputSize(ss, 1);
    imgSize.textContent = `${is.width} × ${is.height} px${is.clamped && pro_ ? ' (limited by your GPU)' : ''}${!pro_ && full.width > is.width ? ` · ${full.width} × ${full.height} with Pro` : ''}`;
    const uses = proContent(s);
    imgPro.hidden = pro_ || !uses.length;
    imgPro.textContent = uses.length ? `This design uses ${uses.join(' and ')}, so free images carry a small watermark.` : '';
    imgBtn.lastChild.textContent = prefs.format === 'svg' ? 'Download SVG' : 'Download image';
    vPro.hidden = pro_ || !uses.length;
    vProText.textContent = uses.length ? `This design uses ${uses.join(' and ')}, so free videos and GIFs carry a small “Made with hueloop.app” mark.` : '';
    frameNote.textContent = s.output === 'still'
      ? 'Exports the still frame shown in the preview, with every effect, at full resolution.'
      : `Exports the frame at ${(getLoopT() * s.anim.duration).toFixed(1)} s, with every effect, at full resolution. Pause and scrub the timeline to pick another moment.`;
    packChips.forEach(({ b, p }) => b.classList.toggle('active', prefs.pack.includes(p.id)));
    packBtn.disabled = busy || prefs.pack.length === 0;

    const isGif = prefs.vformat === 'gif';
    stillNotice.hidden = s.output !== 'still';
    videoControls.hidden = s.output === 'still';
    if (prefs.tab === 'video') videoFoot.hidden = s.output === 'still';
    fShort.hidden = isGif;
    fFps.hidden = isGif;
    fQuality.hidden = isGif;
    fGifW.hidden = !isGif;
    fGifFps.hidden = !isGif;
    const secs = s.anim.duration * effLoops();
    // Keyframes that end on a different look play backward every other loop, so an odd number of
    // loops ends away from the start: say so, and suggest an even count for a seamless repeat.
    const bounces = s.anim.keyBounce !== false && s.tracks.some((tr) => tr.on !== false && trackJumps(tr));
    const oddBounce = bounces && effLoops() % 2 === 1;
    const bounceTip = bounces
      ? (oddBounce
        ? 'Your keyframes play forward, then backward on the next loop. Choose 2× or 4× so the video repeats without a jump. '
        : 'Your keyframes play forward, then backward, so the video repeats without a jump. ')
      : '';
    if (isGif) {
      const gh = Math.round((prefs.gifWidth * ss.canvas.height) / ss.canvas.width);
      vInfo.textContent = `${prefs.gifWidth} × ${gh} · ${secs.toFixed(1)} s · ${Math.round(secs * prefs.gifFps)} frames · ${oddBounce ? 'jumps when it repeats' : 'loops forever'}`;
      vNote.textContent = bounceTip + 'GIFs are limited to 256 colors. Hueloop builds one palette for the whole loop and uses ordered dithering, so gradients stay smooth and don’t shimmer. Keep GIFs short and small; use MP4 for anything large.';
    } else {
      const vs = sizeForShortSide(ss, effShort());
      const mb = (videoBitrate(vs.width, vs.height, effFps(), effQuality()) * secs) / 8 / 1048576;
      vInfo.textContent = `${vs.width} × ${vs.height} · ${secs.toFixed(1)} s · ${Math.round(secs * effFps())} frames · up to ${mb < 10 ? mb.toFixed(1) : Math.round(mb)} MB · ${oddBounce ? 'ends on the last keyframe' : 'seamless loop'}`;
      vNote.textContent = bounceTip + (support.webcodecs
        ? 'Rendered frame by frame (not screen-recorded), so motion is perfectly smooth and the end joins the start seamlessly — ideal for looping video backgrounds.'
        : 'This browser lacks WebCodecs, so the video is recorded in real time as WebM. For MP4 use Chrome, Edge or Safari 17+.');
    }
    vBtn.lastChild.textContent = isGif ? 'Render GIF' : 'Render video';
    syncQuota();
    refreshShapes(true);
    if (document.activeElement !== nameInput) nameInput.value = s.name;
  }

  function setWorking(on) {
    busy = on;
    syncBusy();
    [imgBtn, copyBtn, cardBtn, vBtn, packBtn, postBtn, cLoopBtn, cStillBtn].forEach((b) => (b.disabled = on));
    // An image is quick: the window stays until it's done. A render can be left to run (job).
    closeBtn.disabled = on && !job;
  }

  async function doImage() {
    const ticket = await beginExport('image');
    if (!ticket) return;
    let saved = false;
    setWorking(true);
    try {
      const free = !isPro();
      const opts = { scale: effScale(), maxSide: free ? FREE_IMAGE_SIDE : undefined, watermark: markFor(store.state) };
      const res = prefs.format === 'svg'
        ? { ...(await exportFigmaSVG(shaped(store.state), getLoopT(), { ...opts, model: free ? null : codeModel() })), ext: 'svg' }
        : await exportImage(shaped(store.state), getLoopT(), { ...opts, format: prefs.format, quality: prefs.quality });
      saved = await downloadBlob(res.blob, `${slug(store.state.name)}-${res.width}x${res.height}.${res.ext}`);
      if (saved) {
        toast(`Saved ${res.width} × ${res.height} ${res.ext.toUpperCase()}`);
        if (res.ext !== 'svg') offerShowcase({ account, app: 'studio', preset: store.state.preset, name: store.state.name, picture: () => res.blob });
        if (ticket.guest) offerSignIn({ account, app: 'studio' });
      }
    } catch (e) {
      console.error(e);
      toast(e.message || 'Image export failed', { error: true });
    } finally {
      setWorking(false);
      // Nothing was saved: the free export counts again.
      if (!saved) await account?.releaseExport(ticket);
      syncQuota();
    }
  }

  /** The web page's words, and whether dark or white text reads better on this design. */
  function pageSpec() {
    const px = renderPixels(store.state, 48, 27, getLoopT()).data;
    let sum = 0;
    for (let i = 0; i < px.length; i += 4) sum += luminance([px[i] / 255, px[i + 1] / 255, px[i + 2] / 255]);
    const avg = sum / (px.length / 4);
    // White text wins unless the design is light (contrast with white < contrast with black).
    const ink = (1.05 / (avg + 0.05)) < ((avg + 0.05) / 0.05) ? 'dark' : 'light';
    return { headline: prefs.pageHeadline, text: prefs.pageText, button: prefs.pageButton, link: prefs.pageLink, ink };
  }

  /** Copy a PNG of the design to the clipboard (counts as an image export). */
  async function copyImage() {
    if (!navigator.clipboard?.write || typeof ClipboardItem === 'undefined') {
      toast('Copying images isn’t supported in this browser. Use Download instead.', { error: true });
      return;
    }
    let ticket = null;
    let size = null;
    // The clipboard write starts right away (Safari needs it inside the click); the image follows.
    const png = (async () => {
      ticket = await beginExport('image');
      if (!ticket) throw new Error('cancelled');
      const free = !isPro();
      const res = await exportImage(shaped(store.state), getLoopT(), {
        format: 'png', scale: effScale(), maxSide: free ? FREE_IMAGE_SIDE : undefined, watermark: markFor(store.state),
      });
      size = res;
      return res.blob;
    })();
    setWorking(true);
    try {
      await navigator.clipboard.write([new ClipboardItem({ 'image/png': png })]);
      toast(`Copied ${size.width} × ${size.height} PNG`);
    } catch (e) {
      if (ticket) await account?.releaseExport(ticket);
      if (e.message !== 'cancelled') toast('Could not copy the image. Use Download instead.', { error: true });
    } finally {
      setWorking(false);
      syncQuota();
    }
  }

  async function doCard() {
    setWorking(true);
    try {
      const free = !isPro();
      const res = await exportPaletteCard(store.state, getLoopT(), { theme: prefs.cardTheme, watermark: markFor(store.state) });
      if (await downloadBlob(res.blob, `${slug(store.state.name)}-palette.png`)) toast('Saved palette card');
    } catch (e) {
      console.error(e);
      toast(e.message || 'Palette card failed', { error: true });
    } finally {
      setWorking(false);
    }
  }

  async function doPack() {
    setWorking(true);
    packProgress.start();
    const st = clone(store.state);
    const name = `${slug(st.name)}-wallpapers.zip`;
    abort = new AbortController();
    startRender('Making the wallpaper pack');
    let saved = false;
    try {
      const res = await exportPack(st, getLoopT(), {
        ids: prefs.pack, format: prefs.format, quality: prefs.quality, signal: abort.signal,
        onProgress: (p) => {
          packProgress.set(p);
          job?.set(p);
        },
      });
      saved = await downloadBlob(res.blob, name);
      if (saved) toast(`Saved ${res.count} wallpapers · ${(res.blob.size / 1048576).toFixed(1)} MB`);
    } catch (e) {
      if (e.name === 'AbortError') toast('Export cancelled');
      else {
        console.error(e);
        toast(e.message || 'Pack export failed', { error: true });
      }
    } finally {
      packProgress.stop();
      abort = null;
      job?.end(saved ? 'Pack saved' : null);
      job = null;
      setWorking(false);
      update();
    }
  }

  /** Render the video. From the For Claude tab (`over`): always MP4, under its own file name, with its own progress. */
  async function doVideo(_e, over = {}) {
    const forClaude = !!over.name;
    const isGif = !forClaude && prefs.vformat === 'gif';
    const progress = over.progress || vProgress;
    const cancel = over.cancel || cancelBtn;
    const ticket = await beginExport(isGif ? 'gif' : 'video');
    if (!ticket) return;
    let saved = false;
    setWorking(true);
    abort = new AbortController();
    progress.start();
    cancel.hidden = false;
    if (!forClaude) vBtn.hidden = true;
    // A copy: the design can be edited while it renders.
    const st = clone(shaped(store.state));
    const fps = isGif ? prefs.gifFps : effFps();
    startRender(isGif ? 'Rendering GIF' : 'Rendering video');
    try {
      const opts = {
        loops: effLoops(), watermark: markFor(st), signal: abort.signal,
        onProgress: (p) => {
          progress.set(p);
          job?.set(p);
        },
      };
      const res = isGif
        ? await exportGif(st, { ...opts, width: prefs.gifWidth, fps: prefs.gifFps })
        : await exportVideo(st, { ...opts, container: forClaude ? 'mp4' : prefs.vformat, short: effShort(), fps, quality: effQuality() });
      saved = await downloadBlob(res.blob, forClaude ? `${over.name}.${res.ext}` : `${slug(st.name)}-${res.width}x${res.height}-${fps}fps.${res.ext}`);
      const mb = (res.blob.size / 1048576).toFixed(1);
      if (!saved) {
        // The save was declined or failed; downloadBlob already said why.
      } else if (res.ext === 'mp4' && !String(res.codec).startsWith('avc1')) {
        toast(`Saved MP4 (${mb} MB) using VP9 — this browser can’t encode H.264, so some players (e.g. QuickTime) may not open it.`, { ms: 7000 });
      } else if (res.realtime) {
        toast(`Saved ${res.ext.toUpperCase()} (${mb} MB, recorded in real time)`);
      } else {
        toast(`Saved ${res.ext.toUpperCase()} · ${res.width}×${res.height} · ${mb} MB`);
      }
      if (saved) offerShowcase({ account, app: 'studio', preset: st.preset, name: st.name, picture: () => stillOf(st) });
      if (saved && ticket?.guest) offerSignIn({ account, app: 'studio' });
    } catch (e) {
      if (e.name === 'AbortError') toast('Export cancelled');
      else {
        console.error(e);
        toast(e.message || 'Video export failed', { error: true, ms: 5000 });
      }
    } finally {
      progress.stop();
      cancel.hidden = true;
      vBtn.hidden = false;
      abort = null;
      job?.end(saved ? (isGif ? 'GIF saved' : 'Video saved') : null);
      job = null;
      setWorking(false);
      if (!saved) await account?.releaseExport(ticket);
      syncQuota();
    }
  }

  async function doHTML(preview) {
    // Open the preview tab right away: pop-up blockers only allow it during the click.
    const win = preview ? window.open('about:blank', '_blank') : null;
    let blob;
    try {
      blob = await exportHTML(store.state, { maxSide: prefs.wmax, fps: prefs.wfps, loopT: getLoopT(), page: prefs.wkind === 'page' ? pageSpec() : null });
    } catch (e) {
      win?.close();
      toast(e.message || 'Could not build the live wallpaper', { error: true, ms: 5000 });
      return;
    }
    if (preview) {
      const url = URL.createObjectURL(blob);
      if (win) {
        win.opener = null;
        win.location.href = url;
      } else window.open(url, '_blank', 'noopener');
      setTimeout(() => URL.revokeObjectURL(url), 60000);
    } else {
      const page = prefs.wkind === 'page';
      if (await downloadBlob(blob, `${slug(store.state.name)}-${page ? 'page' : 'live'}.html`)) {
        toast(`Saved ${page ? 'web page' : 'live wallpaper'} · ${(blob.size / 1024).toFixed(0)} KB`);
      }
    }
  }

  /**
   * Put the live wallpaper online and copy its address (hueloop.app/live/<code>), for apps that take
   * a web address: Plash on a Mac, Lively on Windows. Safari only lets a click copy right away, so
   * the link goes to the clipboard as a promise there.
   */
  async function doLiveLink() {
    const lic = pro?.license;
    const link = (async () => {
      const blob = await exportHTML(store.state, { maxSide: prefs.wmax, fps: prefs.wfps, loopT: getLoopT(), page: prefs.wkind === 'page' ? pageSpec() : null });
      const res = await fetch('/api/live', {
        method: 'POST',
        headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify({ html: await blob.text(), key: lic?.key || '', token: lic?.token || '', instanceId: lic?.instanceId || '' }),
      });
      const data = await res.json().catch(() => null);
      if (!data?.ok) throw new Error(data?.error || 'Couldn’t put it online. Please try again, or download the file.');
      return `${location.origin}/live/${data.id}`;
    })();
    linkBtn.disabled = true;
    let copied = false;
    try {
      if (window.ClipboardItem && navigator.clipboard?.write) {
        await navigator.clipboard.write([new ClipboardItem({ 'text/plain': link.then((u) => new Blob([u], { type: 'text/plain' })) })]);
        copied = true;
      } else {
        await navigator.clipboard.writeText(await link);
        copied = true;
      }
    } catch {
      /* not copied: the link is still shown to copy by hand */
    }
    try {
      const url = await link;
      liveUrl.value = url;
      liveBox.hidden = false;
      track(onMac ? 'live_link_mac' : 'live_link');
      toast(copied ? `Link copied${onMac ? ' · paste it into Plash › Add Website' : ''}` : 'Your link is ready: copy it from the box', { ms: 5000 });
    } catch (e) {
      toast(e.message, { error: true, ms: 6000 });
    } finally {
      linkBtn.disabled = false;
    }
  }

  async function copyLink() {
    // A short link (hueloop.app/d/<code>) when the server can keep it, else the long one. Safari
    // only lets a click copy right away, so the link goes to the clipboard as a promise there.
    const link = shareUrl(store.state);
    try {
      if (window.ClipboardItem && navigator.clipboard?.write) {
        await navigator.clipboard.write([new ClipboardItem({ 'text/plain': link.then((u) => new Blob([u], { type: 'text/plain' })) })]);
      } else await navigator.clipboard.writeText(await link);
      const url = await link;
      const short = url.includes('/d/') ? ` · ${url.replace(/^https?:\/\//, '')}` : '';
      toast(store.state.image.on && store.state.image.asset
        ? `Share link copied${short}. Your picture isn’t included; save a .json project to keep it.`
        : `Share link copied${short}`, { ms: 4000 });
    } catch {
      window.prompt('Copy this link:', await link);
    }
  }

  let lastFocus = null;
  function open(tab) {
    // While a render runs, the window opens where it is, to show it.
    if (job) {
      job.pill(false);
      tab = null;
    } else if (tab) prefs.tab = tab;
    // The Export button opens a regular export tab, even after a post was made.
    else if (prefs.tab === 'post') prefs.tab = store.state.output === 'still' ? 'image' : 'video';
    // "Make a post" starts from the list of places, with the last one picked highlighted.
    if (tab === 'post') postView = 'grid';
    lastFocus = document.activeElement;
    backdrop.hidden = false;
    syncBusy();
    update();
    requestAnimationFrame(() => backdrop.classList.add('show'));
    tabBtns.find((_, i) => tabs[i].id === prefs.tab)?.focus();
  }
  function close() {
    // A render goes on with the window closed; an image or a copy is done in a moment.
    if (busy && !job) return;
    backdrop.classList.remove('show');
    backdrop.hidden = true;
    syncBusy();
    job?.pill(true);
    lastFocus?.focus?.();
  }
  document.addEventListener('keydown', (e) => {
    if (e.key === 'Escape' && !backdrop.hidden) close();
  });
  store.subscribe(() => {
    if (!backdrop.hidden) update();
  });
  pro?.onChange(() => {
    if (!backdrop.hidden) update();
  });
  account?.onChange(() => {
    if (!backdrop.hidden) update();
  });

  return { open, close, copyLink, copyImage, get isOpen() { return !backdrop.hidden; } };
}
