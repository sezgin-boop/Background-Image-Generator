// Layouts: a preview of the post as people will see it, on a phone: a feed post you can swipe
// through (with the dots under it), or a story with its progress bars and buttons.

import { h, icon } from '../ui/dom.js';
import { formatById, timelineLength } from './doc.js';
import { composePage, pageStill } from './bg.js';
import { drawPage, picturesReady } from './draw.js';
import { pageAnimated } from './anim.js';

export function createPreview({ store, getBrand }) {
  const screen = h('div', { class: 'lp-phone-screen' });
  const phone = h('div', { class: 'lp-phone' }, screen);
  const prevBtn = h('button', { type: 'button', class: 'icon-btn lp-pv-nav', 'aria-label': 'Previous page', onclick: () => go(-1) }, icon('prev', 20));
  const nextBtn = h('button', { type: 'button', class: 'icon-btn lp-pv-nav', 'aria-label': 'Next page', onclick: () => go(1) }, icon('next', 20));
  const closeBtn = h('button', { class: 'icon-btn lp-pv-close', type: 'button', 'aria-label': 'Close', onclick: () => close() }, icon('close', 18));
  const cap = h('p', { class: 'lp-pv-cap' });
  const wrap = h('div', { class: 'lp-pv' }, closeBtn, h('div', { class: 'lp-pv-row' }, prevBtn, phone, nextBtn), cap);
  const backdrop = h('div', { class: 'modal-backdrop lp-pv-backdrop', hidden: true }, wrap);
  document.body.append(backdrop);
  backdrop.addEventListener('pointerdown', (e) => e.target === backdrop && close());
  document.addEventListener('keydown', (e) => {
    if (backdrop.hidden) return;
    if (e.key === 'Escape') close();
    if (e.key === 'ArrowLeft') go(-1);
    if (e.key === 'ArrowRight') go(1);
  });

  let pics = [];
  let anims = [];
  let raf = 0;
  let at = 0;
  let track = null;
  let dots = null;
  let bars = null;

  function go(dir) {
    at = Math.max(0, Math.min(pics.length - 1, at + dir));
    show();
  }
  function show() {
    if (track) track.style.transform = `translateX(${-at * 100}%)`;
    dots?.querySelectorAll('span').forEach((d, i) => d.classList.toggle('on', i === at));
    bars?.querySelectorAll('span').forEach((b, i) => {
      b.classList.toggle('done', i < at);
      b.classList.toggle('on', i === at);
    });
    prevBtn.disabled = at === 0;
    nextBtn.disabled = at >= pics.length - 1;
    cap.textContent = pics.length > 1 ? `Page ${at + 1} of ${pics.length} · swipe, or use the arrows` : '';
  }

  async function open(start = 0) {
    const d = store.doc;
    const f = formatById(d.format);
    const b = getBrand();
    const story = d.h / d.w > 1.6;
    backdrop.hidden = false;
    requestAnimationFrame(() => backdrop.classList.add('show'));
    screen.replaceChildren(h('div', { class: 'lp-pv-loading' }, 'Preparing the preview…'));
    const W = 540;
    const H = Math.round((W * d.h) / d.w);
    pics = [];
    anims = [];
    // Pages with animations play them, from the start each time you come to one.
    const moving = (i) => [i - 1, i, i + 1].some((j) => (j === i || d.seamless) && pageAnimated(d.pages[j]));
    for (let i = 0; i < d.pages.length; i++) {
      if (moving(i)) {
        await picturesReady(d.seamless ? d.pages : [d.pages[i]]);
        const c = h('canvas', { width: W, height: H });
        anims.push({ i, c, bg: await pageStill(d, i, W, H) });
        pics.push(c);
      } else pics.push(await composePage(d, i, W, H, { brand: b }));
    }
    cancelAnimationFrame(raf);
    let t0 = performance.now();
    let showing = -1;
    const play = (now) => {
      if (backdrop.hidden) return;
      raf = requestAnimationFrame(play);
      if (showing !== at) {
        showing = at;
        t0 = now;
      }
      const a = anims.find((x) => x.i === at);
      if (!a) return;
      const dur = timelineLength(d, at);
      const ctx = a.c.getContext('2d');
      ctx.setTransform(1, 0, 0, 1, 0, 0);
      ctx.drawImage(a.bg, 0, 0, W, H);
      drawPage(ctx, d, at, { scale: W / d.w, brand: b, time: ((now - t0) / 1000) % dur, dur });
    };
    if (anims.length) raf = requestAnimationFrame(play);
    at = Math.min(start, pics.length - 1);
    track = h('div', { class: 'lp-pv-track' }, pics.map((c) => h('div', { class: 'lp-pv-slide' }, c)));
    const media = h('div', { class: `lp-pv-media${story ? ' story' : ''}`, style: { aspectRatio: `${d.w} / ${d.h}` } }, track);
    // Swipe with a finger or the mouse.
    let sx = null;
    media.addEventListener('pointerdown', (e) => {
      sx = e.clientX;
      media.setPointerCapture(e.pointerId);
    });
    media.addEventListener('pointerup', (e) => {
      if (sx == null) return;
      const dx = e.clientX - sx;
      sx = null;
      if (Math.abs(dx) > 30) go(dx < 0 ? 1 : -1);
      else if (story) go(e.offsetX > media.clientWidth / 2 ? 1 : -1);
    });
    const avatar = h('span', { class: 'lp-pv-avatar' });
    const handle = (b.handle || '@you').replace(/^@/, '');
    if (story) {
      bars = h('div', { class: 'lp-pv-bars' }, pics.map(() => h('span')));
      dots = null;
      screen.replaceChildren(h('div', { class: 'lp-pv-story' }, media, bars,
        h('div', { class: 'lp-pv-story-head' }, avatar, h('b', null, handle), h('span', null, '2h')),
        h('div', { class: 'lp-pv-story-foot' }, h('span', { class: 'lp-pv-reply' }, 'Send message'), icon('heart', 22), icon('send', 22))));
      if (f.safe && f.w === d.w && f.h === d.h) screen.querySelector('.lp-pv-story').classList.add('safe');
    } else {
      bars = null;
      dots = pics.length > 1 ? h('div', { class: 'lp-pv-dots' }, pics.map(() => h('span'))) : null;
      screen.replaceChildren(h('div', { class: 'lp-pv-feed' },
        h('div', { class: 'lp-pv-top' }, h('b', null, f.app === 'LinkedIn' ? 'LinkedIn' : f.app === 'X' ? 'X' : f.app === 'Facebook' ? 'facebook' : 'Instagram')),
        h('div', { class: 'lp-pv-head' }, avatar, h('span', null, h('b', null, handle), h('small', null, 'Original audio')), icon('more', 18)),
        media,
        h('div', { class: 'lp-pv-actions' }, icon('heart', 22), icon('comment', 22), icon('send', 22), h('span', { class: 'grow' }), dots, h('span', { class: 'grow' }), icon('folder', 22)),
        h('p', { class: 'lp-pv-text' }, h('b', null, handle), ` ${d.name}`),
        h('div', { class: 'lp-pv-feed-next' })));
    }
    show();
  }
  function close() {
    cancelAnimationFrame(raf);
    backdrop.classList.remove('show');
    backdrop.hidden = true;
    screen.replaceChildren();
  }
  return { open, close };
}
