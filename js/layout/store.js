// Layouts: the open document, which page is showing, what is selected, and undo/redo.

import { clone } from '../state.js';
import { hydrateDoc, uid } from './doc.js';

export class LayoutStore {
  constructor(doc) {
    this.doc = hydrateDoc(doc);
    this.page = 0;
    this.sel = []; // element ids
    this.listeners = new Set();
    this.past = [];
    this.future = [];
    this.last = this.snapshot();
    this.lastDoc = JSON.stringify(this.doc);
    this.timer = null;
  }

  snapshot() {
    return JSON.stringify({ doc: this.doc, page: this.page, sel: this.sel });
  }

  subscribe(fn) {
    this.listeners.add(fn);
    return () => this.listeners.delete(fn);
  }

  /** kind: 'elements' (what is on the pages), 'bg', 'pages', 'format', 'sel', 'page', 'doc' (all). */
  emit(kind, info = {}) {
    for (const fn of this.listeners) fn(kind, info);
  }

  get activePage() {
    return this.doc.pages[this.page];
  }

  /** Where an element is: { page index, element }. */
  find(id) {
    const pages = this.doc.pages;
    for (let i = 0; i < pages.length; i++) {
      const el = pages[i].elements.find((e) => e.id === id);
      if (el) return { page: i, el };
    }
    return null;
  }

  selected() {
    return this.sel.map((id) => this.find(id)?.el).filter(Boolean);
  }

  /** Change the document. `commit` adds an undo step (after a moment, so a drag is one step). */
  update(fn, { kind = 'elements', commit = true, info } = {}) {
    fn(this.doc);
    // A change that removed pages never leaves you on one that is gone (an empty board).
    const n = this.doc.pages.length;
    if (this.page >= n) {
      this.page = Math.max(0, n - 1);
      this.sel = [];
    }
    this.emit(kind, info);
    if (commit) this.scheduleCommit();
  }

  scheduleCommit() {
    clearTimeout(this.timer);
    this.timer = setTimeout(() => this.commit(), 300);
  }

  commit() {
    clearTimeout(this.timer);
    // Only document changes are undo steps; a new selection alone is not.
    const docJson = JSON.stringify(this.doc);
    if (docJson === this.lastDoc) {
      this.last = this.snapshot();
      return;
    }
    const snap = this.snapshot();
    this.lastDoc = docJson;
    this.past.push(this.last);
    if (this.past.length > 100) this.past.shift();
    this.future = [];
    this.last = snap;
    this.emit('history');
  }

  restore(snap) {
    const s = JSON.parse(snap);
    this.doc = hydrateDoc(s.doc);
    this.page = Math.min(this.doc.pages.length - 1, s.page || 0);
    this.sel = (s.sel || []).filter((id) => this.find(id));
    this.last = snap;
    this.lastDoc = JSON.stringify(this.doc);
    this.emit('doc');
  }

  undo() {
    this.commit();
    if (!this.past.length) return false;
    this.future.push(this.last);
    this.restore(this.past.pop());
    return true;
  }

  redo() {
    if (!this.future.length) return false;
    this.past.push(this.last);
    this.restore(this.future.pop());
    return true;
  }

  get canUndo() {
    return this.past.length > 0;
  }

  get canRedo() {
    return this.future.length > 0;
  }

  /** Replace the whole document (a new layout, a template set). */
  replace(doc, { page = 0 } = {}) {
    this.commit();
    this.doc = hydrateDoc(doc);
    this.page = Math.min(this.doc.pages.length - 1, page);
    this.sel = [];
    this.emit('doc');
    this.commit();
  }

  setPage(i) {
    const n = Math.max(0, Math.min(this.doc.pages.length - 1, i));
    if (n === this.page) return;
    this.page = n;
    this.sel = this.sel.filter((id) => this.find(id)?.page === n);
    this.emit('page');
  }

  select(ids, { add = false } = {}) {
    const list = Array.isArray(ids) ? ids : ids ? [ids] : [];
    if (add) {
      for (const id of list) {
        const i = this.sel.indexOf(id);
        if (i >= 0) this.sel.splice(i, 1);
        else this.sel.push(id);
      }
    } else this.sel = [...list];
    // Selecting something shows its page.
    const first = this.sel.length ? this.find(this.sel[this.sel.length - 1]) : null;
    if (first && first.page !== this.page) {
      this.page = first.page;
      this.sel = this.sel.filter((id) => this.find(id)?.page === first.page);
      this.emit('page');
    }
    this.emit('sel');
  }

  /** Copies of elements with new ids (for duplicate and paste). */
  static copies(els, dx = 0, dy = 0) {
    return els.map((el) => ({ ...clone(el), id: uid(), x: el.x + dx, y: el.y + dy, role: '' }));
  }
}
