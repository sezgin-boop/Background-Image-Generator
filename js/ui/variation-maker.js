// "Create a variation" in Customize: Remix (free, instant, in the browser) and AI variations (Claude
// designs a new version, optionally from a few words). AI variations need an account: a few a day
// for free, many more with Pro; the server keeps count (functions/api/ai.js).

import { h, icon, toast } from './dom.js';
import { custom } from './controls.js';
import { getPath, setPath } from '../state.js';
import { designControls, numberControls } from '../design-controls.js';
import { colorPaths } from '../variations.js';
import { remix } from '../remix.js';

const IDEAS = ['Warmer', 'Cooler', 'Calmer', 'Bolder', 'Minimal', 'Neon', 'Pastel', 'Dark and moody'];

/** A readable name for a color the Customize controls don't name. */
function colorLabel(state, path) {
  const p = path.split('.');
  if (p[0] === 'gradient') return `Background color ${Number(p[2]) + 1}`;
  if (p[0] === 'elements') return `${state.elements[Number(p[1])]?.type || 'Object'} ${p.slice(2).join(' ')}`;
  return p.join(' ');
}

/** What the AI gets: the design's name and kind, its main settings with their ranges, and its colors. */
export function describeDesign(state) {
  const { preset, controls } = designControls(state);
  const named = new Map();
  for (const c of controls) {
    if (c.kind !== 'color') continue;
    for (const p of c.paths || [typeof c.path === 'function' ? c.path(state) : c.path]) named.set(p, c.label);
  }
  return {
    name: state.name || preset?.name || 'Untitled',
    kind: preset ? `${preset.name} preset (${(preset.tags || []).join(', ')})` : 'custom design',
    numbers: numberControls(state).map(({ label, path, min, max, integer, value }) => ({ label, path, min, max, integer, value })),
    colors: colorPaths(state).slice(0, 48).map((path) => ({ path, label: named.get(path) || colorLabel(state, path), value: getPath(state, path) })),
  };
}

export function variationMaker(store, { account, pro }) {
  // ---- Remix
  const remixBtn = h('button', { type: 'button', class: 'btn vm-remix', title: 'A new take on this design, right away (free). Ctrl+Z goes back.' }, icon('dice', 15), h('span', null, 'Remix'));
  remixBtn.addEventListener('click', () => {
    store.update((s) => remix(s), { path: '*' });
    store.commit();
    remixBtn.classList.remove('spin');
    void remixBtn.offsetWidth;
    remixBtn.classList.add('spin');
    toast('Remixed · press again for another, Ctrl+Z to go back');
  });

  // ---- AI
  const soon = h('span', { class: 'vm-soon' }, 'Soon');
  const aiBtn = h('button', { type: 'button', class: 'btn vm-ai', 'aria-expanded': 'false' }, icon('sparkles', 15), h('span', null, 'With AI'), soon);
  const input = h('textarea', { class: 'vm-input', rows: 2, maxlength: 240, spellcheck: 'true', placeholder: 'Describe it, or leave empty to be surprised: silver sparks, calmer, more of them…', 'aria-label': 'Describe the variation' });
  const chips = h('div', { class: 'vm-ideas' }, IDEAS.map((idea) => h('button', {
    type: 'button', class: 'vm-idea',
    onclick: () => {
      const cur = input.value.trim();
      input.value = cur ? `${cur.replace(/[,.\s]+$/, '')}, ${idea.toLowerCase()}` : idea;
      input.focus();
    },
  }, idea)));
  const goLabel = h('span', null, 'Create variation');
  const goBtn = h('button', { type: 'button', class: 'btn primary vm-go' }, icon('sparkles', 15), goLabel);
  const left = h('span', { class: 'vm-left' });
  const result = h('div', { class: 'vm-result', hidden: true });
  const panel = h('div', { class: 'vm-panel', hidden: true }, input, chips, h('div', { class: 'vm-row' }, goBtn, left), result);
  const row = h('div', { class: 'vm-buttons' }, remixBtn, aiBtn);
  const el = h('div', { class: 'ctl vm' }, h('div', { class: 'ctl-label' }, 'Create a variation'), row, panel);

  aiBtn.addEventListener('click', () => {
    // Until AI variations are switched on (an API key on the server), the button says they're coming.
    if (!account.ai.on) {
      toast('AI variations are coming soon: describe a change and AI designs it for you.');
      return;
    }
    panel.hidden = !panel.hidden;
    aiBtn.setAttribute('aria-expanded', String(!panel.hidden));
    aiBtn.classList.toggle('active', !panel.hidden);
    if (!panel.hidden) input.focus({ preventScroll: true });
  });
  input.addEventListener('keydown', (e) => {
    if (e.key === 'Enter' && !e.shiftKey) {
      e.preventDefault();
      create();
    }
  });
  goBtn.addEventListener('click', () => create());

  function syncAi() {
    const ai = account.ai;
    aiBtn.classList.toggle('is-soon', !ai.on);
    soon.hidden = ai.on;
    aiBtn.title = ai.on ? 'Describe a change, or leave it to the AI: a new version of this design' : 'AI variations are coming soon';
    if (!ai.on) {
      panel.hidden = true;
      aiBtn.classList.remove('active');
      aiBtn.setAttribute('aria-expanded', 'false');
    }
    if (!account.signedIn) left.textContent = 'Free with an account';
    else if (typeof ai.left === 'number') left.textContent = ai.pro ? `${ai.left} left today` : `${ai.left} of ${ai.limit} free today`;
    else left.textContent = '';
  }
  account.onChange(syncAi);
  syncAi();

  function showResult(v) {
    result.replaceChildren(
      h('div', { class: 'vm-result-head' }, icon('sparkles', 14), h('b', null, v.name)),
      v.idea ? h('p', null, v.idea) : null,
      h('div', { class: 'vm-result-actions' },
        h('button', { type: 'button', class: 'link-btn', onclick: () => create() }, 'Another one'),
        h('button', { type: 'button', class: 'link-btn', onclick: () => store.undo() }, 'Undo')));
    result.hidden = false;
    result.classList.remove('in');
    void result.offsetWidth;
    result.classList.add('in');
  }

  let busy = false;
  function setBusy(on) {
    busy = on;
    goBtn.disabled = on;
    goBtn.classList.toggle('busy', on);
    goLabel.textContent = on ? 'Designing…' : 'Create variation';
    document.body.classList.toggle('ai-working', on);
  }

  async function create() {
    if (busy) return;
    if (!account.signedIn) {
      const ok = await account.requestSignIn('Sign in to create variations with AI. Free accounts get a few every day, and Pro gets many more.');
      if (!ok) return;
    }
    if (!account.ai.on) {
      toast('AI variations aren’t switched on yet.', { error: true });
      return;
    }
    if (account.ai.left === 0) {
      if (account.ai.pro) toast('You’ve made today’s AI variations. More tomorrow.', { error: true });
      else pro.upgrade('You’ve used today’s free AI variations. Pro gives you many more every day.');
      return;
    }
    setBusy(true);
    try {
      const v = await account.aiVariation({ ...describeDesign(store.state), prompt: input.value.trim() });
      applyVariation(store, v);
      showResult(v);
      toast(`AI variation · ${v.name}`);
    } catch (e) {
      if (e.reason === 'free-limit') pro.upgrade(e.message);
      else if (e.reason === 'signin') account.requestSignIn('Please sign in again to create variations with AI.');
      else toast(e.message || 'AI variations aren’t working right now.', { error: true, ms: 4500 });
    } finally {
      setBusy(false);
      syncAi();
    }
  }

  return custom(el, { sync() {} });
}

/** Put an AI variation's settings and colors on the open design (one Undo step). */
export function applyVariation(store, v) {
  store.update((s) => {
    for (const n of v.numbers) if (typeof getPath(s, n.path) === 'number') setPath(s, n.path, n.value);
    for (const c of v.colors) if (typeof getPath(s, c.path) === 'string') setPath(s, c.path, c.value);
    s.name = v.name;
    s.variation = '';
    s.palette = '';
  }, { path: '*' });
  store.commit();
}
