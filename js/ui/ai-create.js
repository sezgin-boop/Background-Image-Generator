// "Create with AI" at the top of the preset browser: describe a background in a few words and the
// AI makes it. It picks the presets closest to the description (from js/ai-catalog.js), opens the
// best one and reshapes its colors and settings into what was described. One AI use per design:
// a few a day with a free account, many more with Pro (functions/api/ai.js keeps count).

import { h, icon, toast } from './dom.js';
import { SCENE_PRESETS } from '../presets.js';
import { presetCatalog } from '../ai-catalog.js';
import { describeDesign, applyVariation } from './variation-maker.js';

const IDEAS = ['Calm ocean at dusk', 'Neon city glow', 'Soft pastel clouds', 'Golden sunrise', 'Dark luxury', 'Aurora over snow', 'Retro 80s sunset', 'Minimal and clean'];

export function aiCreator({ store, account, pro, applyPreset, saveDesign }) {
  const soon = h('span', { class: 'vm-soon' }, 'Soon');
  const openBtn = h('button', { type: 'button', class: 'btn ai-create-open', 'aria-expanded': 'false' },
    icon('sparkles', 15), h('span', { class: 'ai-create-label' }, h('b', null, 'Create with AI'), h('small', null, 'Describe any background')), soon);
  const input = h('textarea', { class: 'vm-input', rows: 2, maxlength: 300, spellcheck: 'true', placeholder: 'A calm teal ocean at dusk with soft light, slow waves…', 'aria-label': 'Describe the background' });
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
  const panel = h('div', { class: 'vm-panel ai-create-panel', hidden: true }, input, chips, h('div', { class: 'vm-row' }, goBtn, left), result);
  const el = h('div', { class: 'ai-create' }, openBtn, panel);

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
    goBtn.classList.toggle('busy', busy);
    goLabel.textContent = label || 'Create';
    document.body.classList.toggle('ai-working', busy);
  }

  // Undo goes back past both steps: the preset that was opened and the AI's changes to it.
  let undoSteps = 0;
  function showResult(v, base) {
    result.replaceChildren(
      h('div', { class: 'vm-result-head' }, icon('sparkles', 14), h('b', null, v.name)),
      h('p', null, [v.idea, `Started from ${base.name}.`].filter(Boolean).join(' ')),
      h('div', { class: 'vm-result-actions' },
        h('button', { type: 'button', class: 'link-btn', onclick: () => saveDesign() }, 'Save'),
        h('button', { type: 'button', class: 'link-btn', onclick: () => create() }, 'Another one'),
        h('button', {
          type: 'button', class: 'link-btn',
          onclick: () => {
            for (; undoSteps > 0; undoSteps--) store.undo();
            result.hidden = true;
          },
        }, 'Undo')));
    result.hidden = false;
    result.classList.remove('in');
    void result.offsetWidth;
    result.classList.add('in');
  }

  async function create() {
    if (busy) return;
    const prompt = input.value.trim();
    if (!prompt) {
      input.focus();
      toast('Describe the background you want first');
      return;
    }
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
    undoSteps = 0;
    result.hidden = true;
    setBusy('Finding a start…');
    try {
      const { picks, ticket } = await account.aiPick(prompt, presetCatalog().map((c) => c.line));
      const base = SCENE_PRESETS.find((p) => p.id === picks[0]);
      if (!base) throw new Error('The AI couldn’t find a starting point. Try describing it differently.');
      applyPreset(base, { quiet: true });
      undoSteps = 1;
      setBusy('Designing…');
      const v = await account.aiVariation({ ...describeDesign(store.state), prompt, ticket });
      applyVariation(store, v);
      undoSteps = 2;
      showResult(v, base);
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
