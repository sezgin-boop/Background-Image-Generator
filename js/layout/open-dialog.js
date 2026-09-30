// Layouts: "Your layouts", the ones saved in this browser: open one, delete one, or start a new one.

import { h, icon, toast } from '../ui/dom.js';
import { formatById } from './doc.js';
import { listLayouts, deleteLayout } from './library.js';

const ago = (t) => {
  const s = (Date.now() - t) / 1000;
  if (s < 60) return 'just now';
  if (s < 3600) return `${Math.round(s / 60)} min ago`;
  if (s < 86400) return `${Math.round(s / 3600)} h ago`;
  if (s < 7 * 86400) return `${Math.round(s / 86400)} days ago`;
  return new Date(t).toLocaleDateString();
};

export function createOpenDialog({ onOpen, onNew, currentId }) {
  const grid = h('div', { class: 'lp-lib-grid' });
  const empty = h('p', { class: 'note', hidden: true }, 'Nothing saved yet. Your layouts are kept in this browser as you work on them.');
  const modal = h('div', { class: 'modal lp-lib-modal', role: 'dialog', 'aria-modal': 'true', 'aria-labelledby': 'lp-lib-title' },
    h('header', { class: 'modal-head' }, h('h2', { id: 'lp-lib-title' }, 'Your layouts'), h('button', { class: 'icon-btn', type: 'button', 'aria-label': 'Close', onclick: () => close() }, icon('close', 16))),
    h('div', { class: 'lp-lib-body' }, h('p', { class: 'note' }, 'Saved in this browser as you work. Clearing your browser data removes them, so export what you want to keep.'), grid, empty));
  const backdrop = h('div', { class: 'modal-backdrop', hidden: true }, modal);
  document.body.append(backdrop);
  backdrop.addEventListener('pointerdown', (e) => e.target === backdrop && close());
  document.addEventListener('keydown', (e) => !backdrop.hidden && e.key === 'Escape' && close());

  async function render() {
    const list = await listLayouts();
    const cur = currentId();
    grid.replaceChildren(
      h('button', { type: 'button', class: 'lp-lib-card lp-lib-new', onclick: () => {
        close();
        onNew();
      } }, h('span', { class: 'lp-lib-thumb' }, icon('plus', 26)), h('b', null, 'New layout'), h('small', null, 'Pick a format')),
      ...list.map((it) => {
        const f = formatById(it.format);
        const card = h('div', { class: `lp-lib-card${it.id === cur ? ' current' : ''}` },
          h('button', { type: 'button', class: 'lp-lib-open', onclick: () => {
            close();
            if (it.id !== cur) onOpen(it.id);
          } },
          h('span', { class: 'lp-lib-thumb' }, it.thumb ? h('img', { src: it.thumb, alt: '' }) : icon('image', 24)),
          h('b', null, it.name || 'Untitled layout'),
          h('small', null, `${f.app === 'Custom' ? 'Custom' : `${f.app} ${f.name.toLowerCase()}`}${it.pages > 1 ? ` · ${it.pages} pages` : ''} · ${ago(it.updated)}`)),
          it.id === cur ? h('span', { class: 'lp-lib-badge' }, 'Open') : h('button', { type: 'button', class: 'icon-btn lp-lib-del', title: 'Delete', 'aria-label': 'Delete', onclick: async () => {
            await deleteLayout(it.id);
            toast(`Deleted “${it.name || 'Untitled layout'}”`);
            render();
          } }, icon('trash', 14)));
        return card;
      }));
    empty.hidden = list.length > 0;
  }

  function open() {
    render();
    backdrop.hidden = false;
    requestAnimationFrame(() => backdrop.classList.add('show'));
  }
  function close() {
    backdrop.classList.remove('show');
    backdrop.hidden = true;
  }
  return { open, close };
}
