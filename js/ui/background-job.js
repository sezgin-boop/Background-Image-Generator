// A render that keeps going in the background. The export window can be closed while it runs: a small
// pill shows how far it is, opens the window again or cancels, and the file is saved when it's done.
// In another tab the page's title shows the progress (and the render isn't slowed: the export loops
// don't wait on timers, which browsers slow down in hidden tabs). The screen is kept awake while it
// renders, and closing or leaving the page asks first. One render at a time.

import { h, icon } from './dom.js';

let current = null;

/**
 * Start tracking a render. `label`: what it does ("Rendering video"); `onShow`: open its window again;
 * `onCancel`: stop it. Returns { set(progress 0..1), pill(show), end(doneLabel or null) }.
 */
export function startJob({ label, onShow, onCancel }) {
  current?.end(null);
  const title = document.title;
  const t0 = performance.now();
  let p = 0;
  let ended = false;

  const bar = h('span', { class: 'job-bar' });
  const text = h('span', { class: 'job-text' }, label);
  const pct = h('span', { class: 'job-pct' }, '0%');
  const el = h('div', { class: 'job-pill glass', role: 'status', 'aria-live': 'polite', hidden: true },
    h('span', { class: 'job-spin', 'aria-hidden': 'true' }),
    h('span', { class: 'job-label' }, text, pct),
    h('button', { type: 'button', class: 'btn small job-show', onclick: () => onShow?.() }, 'Show'),
    h('button', { type: 'button', class: 'icon-btn job-cancel', title: 'Cancel', 'aria-label': 'Cancel the render', onclick: () => onCancel?.() }, icon('close', 14)),
    h('span', { class: 'job-track', 'aria-hidden': 'true' }, bar));
  document.body.append(el);

  // The screen stays on while it renders (phones would lock and pause the page).
  let lock = null;
  const keepAwake = async () => {
    if (ended || document.hidden || lock || !navigator.wakeLock) return;
    try {
      lock = await navigator.wakeLock.request('screen');
      lock.addEventListener('release', () => (lock = null));
    } catch {
      lock = null;
    }
  };
  const showTitle = () => {
    if (!ended && document.hidden) document.title = `${Math.round(p * 100)}% · ${label} · Hueloop`;
  };
  const onVisible = () => {
    if (!document.hidden) {
      if (!ended) document.title = title;
      keepAwake();
    } else showTitle();
  };
  const onLeave = (e) => {
    e.preventDefault();
    e.returnValue = '';
  };
  document.addEventListener('visibilitychange', onVisible);
  addEventListener('beforeunload', onLeave);
  keepAwake();

  const job = {
    set(v) {
      p = Math.max(0, Math.min(1, v));
      bar.style.width = `${(p * 100).toFixed(1)}%`;
      const secs = (performance.now() - t0) / 1000;
      const eta = p > 0.03 ? Math.max(0, secs / p - secs) : null;
      pct.textContent = `${Math.round(p * 100)}%${eta != null ? ` · ${Math.ceil(eta)} s left` : ''}`;
      showTitle();
    },
    /** The pill shows while the export window is closed. */
    pill(show) {
      el.hidden = ended || !show;
      // A class, not \`body:has(.job-pill…)\`: that selector made every change anywhere restyle the page.
      document.body.classList.toggle('job-on', !el.hidden);
    },
    /** Done (`doneLabel`: what to say, e.g. "Video saved") or stopped (null). */
    end(doneLabel) {
      if (ended) return;
      ended = true;
      if (current === job) current = null;
      removeEventListener('beforeunload', onLeave);
      lock?.release().catch(() => {});
      lock = null;
      // Finished in another tab: the title says so until the page is looked at again.
      if (doneLabel && document.hidden) {
        document.title = `✓ ${doneLabel} · Hueloop`;
        const back = () => {
          if (document.hidden) return;
          document.title = title;
          document.removeEventListener('visibilitychange', back);
        };
        document.addEventListener('visibilitychange', back);
      } else document.title = title;
      document.removeEventListener('visibilitychange', onVisible);
      el.remove();
      document.body.classList.remove('job-on');
    },
  };
  current = job;
  return job;
}
