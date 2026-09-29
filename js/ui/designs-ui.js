// "Save" in the top bar and "My designs" in the presets panel: keep your own version of a preset
// and open it again later. The button lights up once the design has changes; Ctrl/Cmd+S saves the
// open design again (or asks for a name the first time).

import { h, icon, toast } from './dom.js';
import { renderThumbnail, renderThumbnailAsync } from '../export.js';
import { restoreAssets, usedAssets } from '../layers.js';

const CURRENT_KEY = 'hueloop:designs:current';
const idle = (fn) => (window.requestIdleCallback ? window.requestIdleCallback(fn, { timeout: 400 }) : setTimeout(fn, 16));

export function createDesignsUi({ store, designs, account, button, showDesigns, onOpen, onListChange }) {
  // The saved design that is open (if any), and whether it has changed since it was opened or saved.
  let current = { id: '', dirty: false };
  try {
    const c = JSON.parse(localStorage.getItem(CURRENT_KEY) || 'null');
    if (c && typeof c.id === 'string') current = { id: c.id, dirty: !!c.dirty };
  } catch {
    /* storage unavailable */
  }
  const keep = () => {
    try {
      localStorage.setItem(CURRENT_KEY, JSON.stringify(current));
    } catch {
      /* storage unavailable */
    }
  };
  const linked = () => (current.id ? designs.get(current.id) : null);

  let edits = 0;
  let quiet = false;
  let nudged = false;
  store.subscribe((s, info) => {
    if (quiet || info.path === '#history') return;
    edits++;
    if (current.dirty) return;
    current.dirty = true;
    keep();
    syncButton();
    // The first change to a preset: a soft glow on Save, so people see they can keep it.
    if (!nudged) {
      nudged = true;
      button.classList.remove('nudge');
      void button.offsetWidth;
      button.classList.add('nudge');
    }
  });

  // ---- Top-bar button
  const label = button.querySelector('.label');
  button.prepend(h('span', { class: 'save-icons' }, icon('save', 16), icon('check', 16)));
  let flashTimer = 0;
  function syncButton() {
    const d = linked();
    button.classList.toggle('unsaved', current.dirty);
    button.title = d
      ? current.dirty ? `Save the changes to “${d.name}” (Ctrl+S)` : `Saved in My designs as “${d.name}”`
      : 'Save this design to My designs (Ctrl+S)';
    button.setAttribute('aria-label', button.title);
  }
  function flashSaved() {
    clearTimeout(flashTimer);
    button.classList.add('just-saved');
    if (label) label.textContent = 'Saved';
    flashTimer = setTimeout(() => {
      button.classList.remove('just-saved');
      if (label) label.textContent = 'Save';
    }, 1600);
  }

  // ---- Save popover
  let pop = null;
  function closePop() {
    pop?.remove();
    pop = null;
    document.removeEventListener('pointerdown', outside, true);
  }
  function outside(e) {
    if (pop && !pop.contains(e.target) && !button.contains(e.target)) closePop();
  }
  function whereNote() {
    if (designs.where === 'account') return h('p', { class: 'save-where' }, icon('check', 13), h('span', null, 'Kept in your account: open it on any device.'));
    if (account.enabled) {
      return h('p', { class: 'save-where' }, h('span', null, 'Kept in this browser. ',
        h('button', { type: 'button', class: 'link-btn', onclick: () => {
          closePop();
          account.requestSignIn('Sign in to keep your saved designs on every device.');
        } }, 'Sign in'), ' to have them on every device.'));
    }
    return h('p', { class: 'save-where' }, h('span', null, 'Kept in this browser.'));
  }
  function openPop() {
    if (pop) return closePop();
    const d = linked();
    const input = h('input', { class: 'save-name', type: 'text', maxlength: 60, spellcheck: 'false', 'aria-label': 'Design name' });
    input.value = d ? d.name : store.state.name || 'Untitled';
    const thumb = h('img', { class: 'save-thumb', alt: '', width: 72, height: 45 });
    try {
      thumb.src = renderThumbnail(store.state, 216, 135);
    } catch {
      /* no preview */
    }
    const count = designs.list().length;
    pop = h('form', { class: 'key-menu save-pop', role: 'dialog', 'aria-label': 'Save design' },
      h('div', { class: 'save-head' }, thumb, h('div', null,
        h('div', { class: 'save-title' }, d ? 'Save your changes' : 'Save to My designs'),
        h('div', { class: 'save-sub' }, d ? 'Updates your saved design.' : 'Open it again any time from Presets.'))),
      h('label', { class: 'save-label' }, h('span', null, 'Name'), input),
      h('div', { class: 'save-actions' },
        d ? h('button', { type: 'button', class: 'btn', onclick: () => save(input.value, true) }, 'Save as new') : null,
        h('button', { type: 'submit', class: 'btn primary' }, icon('save', 14), d ? 'Save changes' : 'Save')),
      whereNote(),
      count ? h('button', { type: 'button', class: 'menu-item save-mine', onclick: () => {
        closePop();
        showDesigns();
      } }, icon('folder', 14), h('span', { class: 'save-mine-label' }, 'My designs'), h('span', { class: 'save-count' }, String(count))) : null);
    pop.addEventListener('submit', (e) => {
      e.preventDefault();
      save(input.value, false);
    });
    pop.addEventListener('keydown', (e) => {
      if (e.key === 'Escape') {
        e.stopPropagation();
        closePop();
        button.focus();
      }
    });
    document.body.append(pop);
    const r = button.getBoundingClientRect();
    const pr = pop.getBoundingClientRect();
    pop.style.left = `${Math.max(8, Math.min(window.innerWidth - pr.width - 8, r.right - pr.width))}px`;
    pop.style.top = `${r.bottom + 6}px`;
    document.addEventListener('pointerdown', outside, true);
    input.focus();
    input.select();
  }

  let saving = false;
  async function save(name, asNew) {
    if (saving) return;
    saving = true;
    const d = asNew ? null : linked();
    const cleanName = String(name || '').trim().slice(0, 60) || store.state.name || 'Untitled';
    try {
      if (cleanName !== store.state.name) {
        quiet = true;
        store.set('name', cleanName);
        quiet = false;
      }
      const at = edits;
      const saved = await designs.save({ id: d?.id, name: cleanName, state: store.state });
      try {
        thumbs.set(saved.id, { updated: saved.updated, src: renderThumbnail(store.state, 192, 120) });
      } catch {
        /* drawn later */
      }
      current = { id: saved.id, dirty: edits !== at };
      keep();
      closePop();
      syncButton();
      flashSaved();
      renderGrid();
      toast(d ? `Saved · ${saved.name}` : `Saved to My designs · ${saved.name}`);
    } catch (e) {
      quiet = false;
      toast(e.message || 'Couldn’t save the design.', { error: true, ms: 4500 });
    } finally {
      saving = false;
    }
  }

  /** Ctrl/Cmd+S: save the open design again, or ask for a name the first time. */
  function quickSave() {
    const d = linked();
    if (d) save(d.name, false);
    else if (!pop) openPop();
  }
  button.addEventListener('click', openPop);

  // ---- My designs grid (shown by the "My designs" filter in the presets panel)
  const grid = h('div', { class: 'preset-grid designs-grid', hidden: true });
  const thumbs = new Map(); // design id -> { updated, src }
  let queue = [];
  let drawing = false;
  function drawNext() {
    const d = queue.shift();
    if (!d) {
      drawing = false;
      return;
    }
    drawing = true;
    designs.read(d).then((s) => renderThumbnailAsync(s, 192, 120)).then((src) => {
      thumbs.set(d.id, { updated: d.updated, src });
      const img = grid.querySelector(`[data-id="${d.id}"] img`);
      if (img) img.src = src;
    }).catch(() => {}).finally(() => idle(drawNext));
  }
  function renderGrid() {
    const list = designs.list();
    grid.replaceChildren(...list.map((d) => {
      const img = h('img', { alt: '', width: 96, height: 60, decoding: 'async' });
      const t = thumbs.get(d.id);
      if (t && t.updated === d.updated) img.src = t.src;
      const item = h('div', { class: `preset-item design-item${d.id === current.id ? ' is-current' : ''}` },
        h('button', { type: 'button', class: 'preset-card', title: `Open “${d.name}”`, onclick: () => open(d) },
          h('span', { class: 'preset-thumb' }, img), h('span', { class: 'preset-name' }, d.name)),
        h('button', { type: 'button', class: 'fav-btn del-btn', title: 'Delete', 'aria-label': `Delete ${d.name}`, onclick: () => remove(d) }, icon('trash', 12)));
      item.dataset.id = d.id;
      return item;
    }));
    queue = list.filter((d) => thumbs.get(d.id)?.updated !== d.updated);
    if (!drawing && queue.length) idle(drawNext);
  }

  async function open(d) {
    let s;
    try {
      s = await designs.read(d);
    } catch {
      toast('This design couldn’t be opened.', { error: true });
      return;
    }
    restoreAssets(usedAssets(s));
    quiet = true;
    try {
      onOpen(s);
    } finally {
      quiet = false;
    }
    current = { id: d.id, dirty: false };
    keep();
    syncButton();
    renderGrid();
    toast(`Opened · ${d.name}`);
  }

  async function remove(d) {
    try {
      await designs.remove(d.id);
    } catch (e) {
      toast(e.message, { error: true });
      return;
    }
    const wasOpen = current.id === d.id;
    if (wasOpen) {
      current = { id: '', dirty: true };
      keep();
      syncButton();
    }
    toast(`Deleted · ${d.name}`, {
      action: {
        label: 'Undo',
        run: () => designs.restore(d).then(() => {
          if (wasOpen && !current.id) {
            current = { id: d.id, dirty: true };
            keep();
            syncButton();
            renderGrid();
          }
        }).catch((e) => toast(e.message, { error: true })),
      },
    });
  }

  designs.onChange(({ moved } = {}) => {
    renderGrid();
    syncButton();
    onListChange?.();
    if (moved) toast(`${moved === 1 ? 'Your saved design is' : `Your ${moved} saved designs are`} now in your account`);
  });
  renderGrid();
  syncButton();

  return {
    grid,
    quickSave,
    /** A new document (a preset, a shared link): not one of your saved designs. */
    detach() {
      current = { id: '', dirty: false };
      keep();
      syncButton();
      renderGrid();
    },
  };
}
