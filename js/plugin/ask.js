// The plugin panels' "Ask Claude" bar, under the preview: say what to change ("darker, teal and
// orange, slower") and Claude reshapes the background, or describe a new one and Claude starts
// from the closest preset (js/ai-design.js; the server keeps the daily count, functions/api/ai.js).
// It shows only once AI designs are switched on for the site.

import { aiChange, aiNew } from '../ai-design.js';
import { h, icon, toast } from '../ui/dom.js';
import { track } from '../track.js';

/** `ctx`: { account, pro, getState, setDesign }. Returns { el }. */
export function createAsk({ account, pro, getState, setDesign }) {
  let mode = 'change';
  const input = h('input', { type: 'text', class: 'pl-ask-input', maxlength: 240, spellcheck: 'true', 'aria-label': 'Ask Claude to change the background' });
  const go = h('button', { type: 'button', class: 'pl-ask-go', title: 'Ask Claude', 'aria-label': 'Ask Claude' }, icon('send', 14));
  const seg = h('div', { class: 'pl-ask-seg', role: 'group', 'aria-label': 'What Claude does' });
  const left = h('span', { class: 'pl-ask-left' });
  const el = h('div', { class: 'pl-ask', hidden: true },
    h('div', { class: 'pl-ask-row' }, icon('sparkles', 14), input, go),
    h('div', { class: 'pl-ask-meta' }, seg, left));

  function paintSeg() {
    seg.replaceChildren(...[['change', 'Change this'], ['new', 'New from words']].map(([id, label]) => h('button', {
      type: 'button', class: mode === id ? 'active' : '',
      onclick: () => {
        mode = id;
        paintSeg();
        input.focus();
      },
    }, label)));
    input.placeholder = mode === 'change' ? 'Ask Claude: darker, teal, slower…' : 'Ask Claude: calm ocean at dusk…';
  }
  paintSeg();

  function sync() {
    const ai = account.ai;
    el.hidden = !ai.on;
    if (!account.signedIn) left.textContent = 'Free with an account';
    else if (typeof ai.left === 'number') left.textContent = ai.pro ? `${ai.left} left today` : `${ai.left} of ${ai.limit} free today`;
    else left.textContent = '';
  }
  account.onChange(sync);
  sync();

  let busy = false;
  async function ask() {
    const prompt = input.value.trim();
    if (busy) return;
    if (!prompt) {
      input.focus();
      return;
    }
    if (!account.signedIn) {
      const ok = await account.requestSignIn('Sign in to change backgrounds with Claude. Free accounts get one a day, and Pro gets many more.');
      if (!ok) return;
    }
    if (account.ai.left === 0) {
      if (account.ai.pro) toast('You’ve used today’s AI designs. More tomorrow.', { error: true });
      else pro.upgrade('You’ve used today’s free AI design. Pro gives you many more every day.');
      return;
    }
    busy = true;
    el.classList.add('busy');
    input.disabled = true;
    go.replaceChildren(h('span', { class: 'pl-ask-spin' }));
    try {
      const res = mode === 'new' ? await aiNew(account, prompt) : await aiChange(account, getState(), prompt);
      track('ai_create');
      setDesign(res.state);
      input.value = '';
      toast(res.idea ? `${res.state.name}: ${res.idea}` : `Claude made ${res.state.name}`, { ms: 4500 });
    } catch (e) {
      if (e.reason === 'free-limit') pro.upgrade(e.message);
      else if (e.reason === 'signin') account.requestSignIn('Please sign in again to change backgrounds with Claude.');
      else toast(e.message || 'Claude isn’t available right now.', { error: true, ms: 4500 });
    } finally {
      busy = false;
      el.classList.remove('busy');
      input.disabled = false;
      go.replaceChildren(icon('send', 14));
      sync();
    }
  }
  go.addEventListener('click', ask);
  input.addEventListener('keydown', (e) => {
    if (e.key === 'Enter') {
      e.preventDefault();
      ask();
    }
    e.stopPropagation(); // typing here never triggers the panel's shortcuts
  });

  return { el };
}
