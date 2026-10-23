// "Create with AI" at the top of the preset browser: describe a background in a few words, or give
// a reference picture, and the AI makes it. It picks the presets closest to the description or the
// picture (from js/ai-catalog.js), opens the best one and reshapes its colors and settings into
// what was asked for. A picture is shrunk here first, and its main colors measured, so the AI
// matches them exactly. One AI use per design:
// a few a day with a free account, many more with Pro (functions/api/ai.js keeps count).

import { h, icon, toast } from './dom.js';
import { SCENE_PRESETS } from '../presets.js';
import { presetCatalog } from '../ai-catalog.js';
import { describeDesign, applyVariation } from './variation-maker.js';
import { palettesFromImage } from '../palettes.js';
import { renderThumbnailAsync } from '../export.js';
import { track } from '../track.js';

const REF_MAX = 1024; // longest side of the picture sent to the AI

/** The main colors plus the picture's brightest light (a sun, a glow), which is often too small to be one of them. */
function withHighlight(colors, canvas) {
  const S = 96;
  const k = S / Math.max(canvas.width, canvas.height);
  const c = document.createElement('canvas');
  c.width = Math.max(1, Math.round(canvas.width * k));
  c.height = Math.max(1, Math.round(canvas.height * k));
  const ctx = c.getContext('2d', { willReadFrequently: true });
  ctx.drawImage(canvas, 0, 0, c.width, c.height);
  const d = ctx.getImageData(0, 0, c.width, c.height).data;
  const px = [];
  for (let i = 0; i < d.length; i += 4) px.push([d[i], d[i + 1], d[i + 2], 0.2126 * d[i] + 0.7152 * d[i + 1] + 0.0722 * d[i + 2]]);
  px.sort((a, b) => b[3] - a[3]);
  const top = px.slice(0, Math.max(1, Math.round(px.length * 0.02)));
  const avg = [0, 1, 2].map((j) => Math.round(top.reduce((a, q) => a + q[j], 0) / top.length));
  const hex = `#${avg.map((v) => v.toString(16).padStart(2, '0')).join('')}`;
  const last = colors[colors.length - 1];
  const lum = (x) => 0.2126 * parseInt(x.slice(1, 3), 16) + 0.7152 * parseInt(x.slice(3, 5), 16) + 0.0722 * parseInt(x.slice(5, 7), 16);
  return last && lum(hex) - lum(last) < 25 ? colors : [...colors, hex].slice(-6);
}

/** A picture file, shrunk to REF_MAX as a JPEG, with its main colors (dark to light) and a preview. */
async function readReference(file) {
  const url = URL.createObjectURL(file);
  try {
    const img = new Image();
    img.decoding = 'async';
    img.src = url;
    await img.decode();
    const k = Math.min(1, REF_MAX / Math.max(img.naturalWidth, img.naturalHeight));
    const c = document.createElement('canvas');
    c.width = Math.max(1, Math.round(img.naturalWidth * k));
    c.height = Math.max(1, Math.round(img.naturalHeight * k));
    const ctx = c.getContext('2d');
    ctx.fillStyle = '#000';
    ctx.fillRect(0, 0, c.width, c.height);
    ctx.drawImage(img, 0, 0, c.width, c.height);
    const jpeg = c.toDataURL('image/jpeg', 0.86);
    return {
      preview: jpeg,
      image: { media_type: 'image/jpeg', data: jpeg.slice(jpeg.indexOf(',') + 1) },
      swatches: withHighlight(palettesFromImage(c)[0]?.colors || [], c),
    };
  } finally {
    URL.revokeObjectURL(url);
  }
}

const OBJECT_LAYERS = (s) => [
  ...(s.elements || []).map((e) => e.type),
  ...(s.patterns || []).map((p) => `${p.type} pattern`),
  ...(s.dots?.on ? ['dots'] : []),
  ...(s.glitter?.amount > 0 ? ['glitter'] : []),
  ...(s.shapes?.length ? ['drawn shapes'] : []),
  ...(s.shadows?.on ? ['cast shadows'] : []),
];

/** How a design is built, for the AI: its background, glass, objects and effects. */
function layoutOf(s) {
  const g = s.glass || {};
  return {
    background: { mode: s.shape?.mode, style: Object.keys(s.style || {})[0] || undefined, angle: s.shape?.angle, points: (s.gradient?.stops || []).map((p) => ({ color: p.color, x: p.x, y: p.y })) },
    glass: !g.style || g.style === 'none' ? { style: 'none' } : { style: g.style, count: g.count, strength: g.strength, curve: g.curve, light: g.light, shadow: g.shadow, angle: g.angle, wave: g.wave, irregular: g.irregular },
    objects: OBJECT_LAYERS(s),
    effects: { grain: s.effects?.grain, glow: s.effects?.glow, vignette: s.effects?.vignette, warp: s.distort?.warp },
  };
}

/** Put the parts the AI rebuilt (see functions/api/ai.js, cleanCompose) on the design. */
function applyCompose(s, c) {
  const bg = c.background;
  if (bg.mode !== 'keep' && bg.points.length >= 2) {
    s.shape.mode = bg.mode;
    if (bg.mode === 'linear') s.shape.angle = bg.angle;
    s.gradient.stops = bg.points.map((p, i) => ({ id: i + 1, pos: i / (bg.points.length - 1), color: p.color, x: p.x, y: p.y }));
  }
  if (c.glass.style === 'none') s.glass.style = 'none';
  else if (c.glass.style !== 'keep') Object.assign(s.glass, c.glass);
  if (c.objects === 'remove') {
    s.elements = [];
    s.patterns = [];
    s.shapes = [];
    if (s.dots) s.dots.on = false;
    if (s.glitter) s.glitter.amount = 0;
    if (s.shadows) s.shadows.on = false;
  }
  Object.assign(s.effects, { grain: c.effects.grain, glow: c.effects.glow, vignette: c.effects.vignette });
  s.distort.warp = c.effects.warp;
  if (c.effects.warp === 0) s.distort.liquid = 0;
}

/** "blank": an empty canvas for the AI to build on (a soft gradient, nothing else). */
const BLANK = {
  id: '', name: 'Blank canvas',
  state: {
    gradient: { space: 'oklab', stops: [{ pos: 0, color: '#101018', x: 0.2, y: 0.2 }, { pos: 1, color: '#e8e4dc', x: 0.8, y: 0.8 }] },
    shape: { mode: 'mesh', zoom: 1, wrap: 'clamp', repeat: 1, cx: 0.5, cy: 0.5 },
    distort: { warp: 0, liquid: 0 },
    effects: { grain: 0.04, glow: 0.15, vignette: 0.1 },
    anim: { duration: 12 },
  },
};

/** A small picture of the design as it is now (same shape as the canvas), for the AI's correction pass. */
async function snapshot(state) {
  const W = state.canvas?.width || 16;
  const H = state.canvas?.height || 9;
  const w = W >= H ? 640 : Math.round((640 * W) / H);
  const h = W >= H ? Math.round((640 * H) / W) : 640;
  const url = await renderThumbnailAsync(state, w, h);
  return { media_type: 'image/jpeg', data: url.slice(url.indexOf(',') + 1) };
}

const IDEAS = ['Calm ocean at dusk', 'Neon city glow', 'Soft pastel clouds', 'Golden sunrise', 'Dark luxury', 'Aurora over snow', 'Retro 80s sunset', 'Minimal and clean'];

export function aiCreator({ store, account, pro, applyPreset, saveDesign }) {
  const soon = h('span', { class: 'vm-soon' }, 'Soon');
  const openBtn = h('button', { type: 'button', class: 'btn ai-create-open', 'aria-expanded': 'false' },
    icon('sparkles', 15), h('span', { class: 'ai-create-label' }, h('b', null, 'Create with AI'), h('small', null, 'Describe it, or start from a picture')), soon);
  const input = h('textarea', { class: 'vm-input', rows: 2, maxlength: 300, spellcheck: 'true', placeholder: 'A calm teal ocean at dusk with soft light, slow waves…', 'aria-label': 'Describe the background' });
  // A reference picture: pick, drop or paste one; the AI makes a background that looks like it.
  let ref = null;
  const file = h('input', { type: 'file', accept: 'image/*', hidden: true });
  const refThumb = h('img', { class: 'ai-ref-thumb', alt: 'Your reference picture' });
  const refSwatches = h('span', { class: 'ai-ref-swatches' });
  const refRemove = h('button', { type: 'button', class: 'ai-ref-remove', title: 'Remove the picture', 'aria-label': 'Remove the picture', onclick: () => setRef(null) }, icon('close', 12));
  const refChip = h('div', { class: 'ai-ref', hidden: true }, refThumb, h('span', { class: 'ai-ref-text' }, h('b', null, 'Reference picture'), refSwatches), refRemove);
  const picBtn = h('button', { type: 'button', class: 'btn small ai-ref-add', onclick: () => file.click() }, icon('image', 14), h('span', null, 'Add a picture'));
  const refRow = h('div', { class: 'ai-ref-row' }, picBtn, h('span', { class: 'ai-ref-hint' }, 'or drop / paste one: AI makes a background like it'), file);
  function setRef(r) {
    ref = r;
    refChip.hidden = !r;
    refRow.hidden = !!r;
    if (r) {
      refThumb.src = r.preview;
      refSwatches.replaceChildren(...r.swatches.map((c) => h('i', { style: { background: c }, title: c })));
    } else refThumb.removeAttribute('src');
    input.placeholder = r ? 'Optional: anything to keep or change, e.g. darker, more glow…' : 'A calm teal ocean at dusk with soft light, slow waves…';
  }
  async function takeFile(f) {
    if (!f || !/^image\//.test(f.type)) return toast('That isn’t a picture', { error: true });
    try {
      setRef(await readReference(f));
      if (panel.hidden) openBtn.click();
    } catch {
      toast('Couldn’t read that picture. Try a JPEG or PNG.', { error: true });
    }
  }
  file.addEventListener('change', () => {
    takeFile(file.files[0]);
    file.value = '';
  });
  const chips = h('div', { class: 'vm-ideas' }, IDEAS.map((idea) => h('button', {
    type: 'button', class: 'vm-idea',
    onclick: () => {
      input.value = idea;
      input.focus();
    },
  }, idea)));
  const goLabel = h('span', null, 'Create');
  const goBtn = h('button', { type: 'button', class: 'btn primary vm-go' }, icon('sparkles', 15), goLabel);
  const left = h('span', { class: 'vm-left' });
  const result = h('div', { class: 'vm-result', hidden: true });
  const panel = h('div', { class: 'vm-panel ai-create-panel', hidden: true }, refChip, input, refRow, chips, h('div', { class: 'vm-row' }, goBtn, left), result);
  const el = h('div', { class: 'ai-create' }, openBtn, panel);
  // Drop or paste a picture anywhere on Create with AI.
  const over = (e) => {
    if (![...(e.dataTransfer?.types || [])].includes('Files')) return;
    e.preventDefault();
    el.classList.add('drop');
  };
  el.addEventListener('dragover', over);
  el.addEventListener('dragleave', () => el.classList.remove('drop'));
  el.addEventListener('drop', (e) => {
    if (!e.dataTransfer?.files?.length) return;
    e.preventDefault();
    e.stopPropagation();
    el.classList.remove('drop');
    takeFile(e.dataTransfer.files[0]);
  });
  input.addEventListener('paste', (e) => {
    const f = [...(e.clipboardData?.files || [])].find((x) => /^image\//.test(x.type));
    if (f) {
      e.preventDefault();
      takeFile(f);
    }
  });

  openBtn.addEventListener('click', () => {
    // Until AI is switched on (an API key on the server), the button says it's coming.
    if (!account.ai.on) {
      toast('Create with AI is coming soon: describe a background and AI designs it for you.');
      return;
    }
    panel.hidden = !panel.hidden;
    openBtn.setAttribute('aria-expanded', String(!panel.hidden));
    openBtn.classList.toggle('active', !panel.hidden);
    if (!panel.hidden) input.focus({ preventScroll: true });
  });
  input.addEventListener('keydown', (e) => {
    if (e.key === 'Enter' && !e.shiftKey) {
      e.preventDefault();
      create();
    }
    e.stopPropagation(); // typing here never triggers the studio's shortcuts
  });
  goBtn.addEventListener('click', () => create());

  function sync() {
    const ai = account.ai;
    openBtn.classList.toggle('is-soon', !ai.on);
    soon.hidden = ai.on;
    if (!ai.on) {
      panel.hidden = true;
      openBtn.classList.remove('active');
      openBtn.setAttribute('aria-expanded', 'false');
    }
    if (!account.signedIn) left.textContent = 'Free with an account';
    else if (typeof ai.left === 'number') left.textContent = ai.pro ? `${ai.left} left today` : `${ai.left} of ${ai.limit} free today`;
    else left.textContent = '';
  }
  account.onChange(sync);
  sync();

  let busy = false;
  function setBusy(label) {
    busy = !!label;
    goBtn.disabled = busy;
    input.disabled = busy;
    picBtn.disabled = busy;
    refRemove.disabled = busy;
    goBtn.classList.toggle('busy', busy);
    goLabel.textContent = label || 'Create';
    document.body.classList.toggle('ai-working', busy);
  }

  // Undo goes back past both steps: the preset that was opened and the AI's changes to it.
  // Undo goes back to the design open before Create (the history depth then), however many steps followed.
  let startDepth = -1;
  /** The AI's colors and settings, and the parts it rebuilt, as one Undo step. */
  function applyAi(v) {
    track('ai_create');
    if (v.compose) store.update((s) => applyCompose(s, v.compose), { path: '*' });
    applyVariation(store, v);
  }
  // What the last design was made from, for Make it closer.
  let lastPic = null;
  let lastPrompt = '';
  let lastBase = null;
  let closerRuns = 0;
  function showResult(v, base, fromPic) {
    result.replaceChildren(
      h('div', { class: 'vm-result-head' }, icon('sparkles', 14), h('b', null, v.name)),
      h('p', null, [v.idea, `Started from ${base.name}${fromPic ? ', made from your picture' : ''}.`].filter(Boolean).join(' ')),
      h('div', { class: 'vm-result-actions' },
        lastPic ? h('button', { type: 'button', class: 'link-btn ai-closer', onclick: () => closer() }, icon('sparkles', 12), 'Make it closer') : null,
        h('button', { type: 'button', class: 'link-btn', onclick: () => saveDesign() }, 'Save'),
        h('button', { type: 'button', class: 'link-btn', onclick: () => create() }, 'Another one'),
        h('button', {
          type: 'button', class: 'link-btn',
          onclick: () => {
            store.commit();
            while (startDepth >= 0 && store.past.length > startDepth) store.undo();
            result.hidden = true;
          },
        }, 'Undo')));
    result.hidden = false;
    result.classList.remove('in');
    void result.offsetWidth;
    result.classList.add('in');
  }

  /** Make it closer: one more correction pass against the picture (one AI use each time). */
  async function closer() {
    if (busy || !lastPic) return;
    if (!account.signedIn) {
      const ok = await account.requestSignIn('Sign in to keep working on this design with AI.');
      if (!ok) return;
    }
    if (account.ai.left === 0) {
      if (account.ai.pro) toast('You’ve used today’s AI designs. More tomorrow.', { error: true });
      else pro.upgrade('You’ve used today’s free AI designs. Pro gives you many more every day.');
      return;
    }
    setBusy('Making it closer…');
    try {
      const v = await account.aiVariation({ ...describeDesign(store.state), layout: layoutOf(store.state), prompt: lastPrompt, ...lastPic, closer: true, refine: true, current: await snapshot(store.state) });
      applyAi(v);
      closerRuns++;
      showResult({ ...v, idea: `${v.idea || 'Closer to your picture.'}${closerRuns > 1 ? ` (pass ${closerRuns + 1})` : ''}` }, lastBase, true);
      toast(`Closer · ${v.name}`);
    } catch (e) {
      if (e.reason === 'free-limit') pro.upgrade(e.message);
      else if (e.reason === 'signin') account.requestSignIn('Please sign in again to keep working on this design with AI.');
      else toast(e.message || 'Create with AI isn’t working right now.', { error: true, ms: 4500 });
    } finally {
      setBusy('');
      sync();
    }
  }

  async function create() {
    if (busy) return;
    const prompt = input.value.trim();
    if (!prompt && !ref) {
      input.focus();
      toast('Describe the background you want, or add a picture');
      return;
    }
    const sent = ref ? { image: ref.image, swatches: ref.swatches } : null;
    if (!account.signedIn) {
      const ok = await account.requestSignIn('Sign in to create backgrounds with AI. Free accounts get a few every day, and Pro gets many more.');
      if (!ok) return;
    }
    if (!account.ai.on) {
      toast('Create with AI isn’t switched on yet.', { error: true });
      return;
    }
    if (account.ai.left === 0) {
      if (account.ai.pro) toast('You’ve used today’s AI designs. More tomorrow.', { error: true });
      else pro.upgrade('You’ve used today’s free AI designs. Pro gives you many more every day.');
      return;
    }
    store.commit();
    startDepth = store.past.length;
    result.hidden = true;
    setBusy(ref ? 'Looking at it…' : 'Finding a start…');
    try {
      const { picks, ticket } = await account.aiPick(prompt, presetCatalog().map((c) => c.line), sent);
      const base = picks[0] === 'blank' ? BLANK : SCENE_PRESETS.find((p) => p.id === picks[0]);
      if (!base) throw new Error('The AI couldn’t find a starting point. Try describing it differently.');
      applyPreset(base, { quiet: true });
      setBusy('Designing…');
      let v = await account.aiVariation({ ...describeDesign(store.state), layout: layoutOf(store.state), prompt, ticket, ...(sent || {}) });
      applyAi(v);
      // From a picture: show the AI what it made next to the picture, and let it correct it once.
      if (sent && v.next) {
        setBusy('Checking it…');
        try {
          const fixed = await account.aiVariation({ ...describeDesign(store.state), layout: layoutOf(store.state), prompt, ticket: v.next, ...sent, refine: true, current: await snapshot(store.state) });
          applyAi(fixed);
          v = { ...fixed, idea: fixed.idea || v.idea };
        } catch (e) {
          console.warn('Create with AI: correction pass skipped', e);
        }
      }
      lastPic = sent;
      lastPrompt = prompt;
      lastBase = base;
      closerRuns = 0;
      showResult(v, base, !!sent);
      toast(`Created with AI · ${v.name}`);
    } catch (e) {
      if (e.reason === 'free-limit') pro.upgrade(e.message);
      else if (e.reason === 'signin') account.requestSignIn('Please sign in again to create backgrounds with AI.');
      else toast(e.message || 'Create with AI isn’t working right now.', { error: true, ms: 4500 });
    } finally {
      setBusy('');
      sync();
    }
  }

  return { el };
}
