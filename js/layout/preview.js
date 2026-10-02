// Layouts: a preview of the post as people will see it, on a phone, in the app its format is for:
// an Instagram feed post, story or reel, a TikTok, a Facebook post or story, a LinkedIn post or
// document, an X post, a Pinterest pin or a YouTube thumbnail in the home feed. Pages swipe (with
// dots, story bars or a page count), and animated pages play.

import { h, icon } from '../ui/dom.js';
import { formatById, timelineLength } from './doc.js';
import { composePage, pageStill } from './bg.js';
import { drawPage, picturesReady } from './draw.js';
import { pageAnimated } from './anim.js';

// Icons the apps use that the studio's set doesn't have (24 × 24, stroked like the others).
const PATHS = {
  home: '<path d="M3 11l9-7 9 7"/><path d="M5 10v10h14V10"/>',
  inbox: '<path d="M4 5h16v11H9l-5 4z"/>',
  thumb: '<path d="M7 11v9H4v-9z"/><path d="M7 11l4-8c1.4 0 2.4 1.2 2.1 2.6L12.5 10H19a2 2 0 0 1 2 2.3l-1.2 6.2A2 2 0 0 1 17.8 20H7"/>',
  repost: '<path d="M17 2l4 4-4 4"/><path d="M3 11V9a3 3 0 0 1 3-3h15"/><path d="M7 22l-4-4 4-4"/><path d="M21 13v2a3 3 0 0 1-3 3H3"/>',
  views: '<path d="M5 20V11M12 20V4M19 20v-6"/>',
  camera: '<path d="M3 8h4l2-3h6l2 3h4v11H3z"/><circle cx="12" cy="13" r="3.5"/>',
  bag: '<path d="M5 8h14l-1 12H6z"/><path d="M9 8a3 3 0 0 1 6 0"/>',
  reels: '<rect x="3" y="3" width="18" height="18" rx="5"/><path d="M3 8h18M8 3l3 5M14 3l3 5"/><path d="M10 12v5l4-2.5z"/>',
  users: '<circle cx="9" cy="8" r="3.5"/><path d="M2.5 20a6.5 6.5 0 0 1 13 0"/><path d="M16 4.5a3.5 3.5 0 0 1 0 7M18 14a6.5 6.5 0 0 1 3.5 6"/>',
  disc: '<circle cx="12" cy="12" r="9"/><circle cx="12" cy="12" r="2.5"/>',
  cast: '<path d="M3 17a4 4 0 0 1 4 4M3 13a8 8 0 0 1 8 8"/><path d="M3 9V6a2 2 0 0 1 2-2h14a2 2 0 0 1 2 2v12a2 2 0 0 1-2 2h-6"/>',
  pin: '<path d="M12 21s-6-5.6-6-11a6 6 0 0 1 12 0c0 5.4-6 11-6 11z"/>',
};
const svg = (name, size = 22) => {
  const span = document.createElement('span');
  span.className = 'icon';
  span.innerHTML = `<svg width="${size}" height="${size}" viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="1.8" stroke-linecap="round" stroke-linejoin="round" aria-hidden="true">${PATHS[name] || ''}</svg>`;
  return span;
};
const ic = (name, size = 22) => (PATHS[name] ? svg(name, size) : icon(name, size));
/** An icon with a count under it (TikTok, Reels), or beside it (X). */
const stat = (name, n, cls = '') => h('span', { class: `lp-pv-stat ${cls}` }, ic(name, 26), n ? h('small', null, n) : null);

/** Which app screen a format is shown in. */
export function previewKind(format, w, h) {
  const f = format || {};
  if (f.app === 'TikTok') return 'tiktok';
  if (f.id === 'ig-reel') return 'reel';
  if (f.id === 'ig-story') return 'story';
  if (f.id === 'fb-story') return 'fbstory';
  if (f.app === 'Facebook') return 'facebook';
  if (f.app === 'LinkedIn') return 'linkedin';
  if (f.app === 'X') return 'x';
  if (f.app === 'Pinterest') return 'pinterest';
  if (f.app === 'YouTube') return 'youtube';
  if (f.app === 'Instagram') return 'feed';
  return h / w > 1.6 ? 'plaintall' : 'plain';
}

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
  let counter = null;
  let tapNav = false;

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
    if (counter) counter.textContent = `${at + 1} / ${pics.length}`;
    prevBtn.disabled = at === 0;
    nextBtn.disabled = at >= pics.length - 1;
    cap.textContent = pics.length > 1 ? `Page ${at + 1} of ${pics.length} · swipe, or use the arrows` : '';
  }

  async function open(start = 0) {
    const d = store.doc;
    const f = formatById(d.format);
    const b = getBrand();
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
    const media = h('div', { class: `lp-pv-media${d.h / d.w > 1.6 ? ' story' : ''}`, style: { aspectRatio: `${d.w} / ${d.h}` } }, track);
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
      else if (tapNav) go(e.offsetX > media.clientWidth / 2 ? 1 : -1);
    });
    const handle = (b.handle || '@you').replace(/^@/, '');
    const name = b.name || handle;
    const caption = d.name || 'My post';
    const kind = previewKind(f, d.w, d.h);
    const avatar = (cls = '') => h('span', { class: `lp-pv-avatar ${cls}` });
    const many = pics.length > 1;
    dots = many ? h('div', { class: 'lp-pv-dots' }, pics.map(() => h('span'))) : null;
    bars = null;
    counter = null;
    // Taps on the left or right half of a story go back or on, as in the apps.
    tapNav = ['story', 'fbstory'].includes(kind);
    // Vertical video apps: the design fills the screen between their top and bottom bars, with the
    // app's buttons over it (kept inside the pointer-free overlay, so swiping still works).
    const over = (...kids) => h('div', { class: 'lp-pv-over' }, ...kids);
    const full = (cls, overlay, nav) => {
      media.append(overlay);
      return h('div', { class: `lp-pv-full ${cls}` }, h('div', { class: 'lp-pv-stage' }, media), nav);
    };
    let root;
    if (kind === 'story' || kind === 'fbstory') {
      bars = h('div', { class: 'lp-pv-bars' }, pics.map(() => h('span')));
      const fb = kind === 'fbstory';
      root = h('div', { class: `lp-pv-story${fb ? ' fb' : ''}` }, media, bars,
        h('div', { class: 'lp-pv-story-head' }, avatar(fb ? 'fb' : ''), h('b', null, fb ? name : handle), h('span', null, fb ? '2h · ' : '2h'), fb ? ic('globe', 13) : null, h('span', { class: 'grow' }), ic('more', 18), ic('close', 18)),
        fb
          ? h('div', { class: 'lp-pv-story-foot' }, h('span', { class: 'lp-pv-reply' }, `Reply to ${name}…`), h('span', { class: 'lp-pv-emoji' }, '👍'), h('span', { class: 'lp-pv-emoji' }, '❤️'), h('span', { class: 'lp-pv-emoji' }, '😆'))
          : h('div', { class: 'lp-pv-story-foot' }, h('span', { class: 'lp-pv-reply' }, 'Send message'), icon('heart', 22), icon('send', 22)));
      if (f.safe && f.w === d.w && f.h === d.h) root.classList.add('safe');
    } else if (kind === 'tiktok') {
      root = full('tiktok', over(
        h('div', { class: 'lp-pv-tt-top' }, h('span', { class: 'live' }, 'LIVE'), h('span', null, 'Following'), h('b', null, 'For You'), ic('search', 20)),
        h('div', { class: 'lp-pv-rail' },
          h('span', { class: 'lp-pv-follow' }, avatar('tt'), h('i', null, '+')),
          stat('heart', '128.4K', 'fill'), stat('comment', '1,024', 'fill'), stat('bookmark', '8,312', 'fill'), stat('share', '2,045'),
          h('span', { class: 'lp-pv-disc' })),
        h('div', { class: 'lp-pv-cap-box' }, dots, h('b', null, handle), h('p', null, `${caption} `, h('span', { class: 'tag' }, '#fyp #design')), h('p', { class: 'snd' }, ic('music', 13), h('span', null, `original sound - ${handle}`)))),
      h('div', { class: 'lp-pv-nav-bar' }, h('span', null, ic('home', 22), 'Home'), h('span', null, ic('users', 22), 'Friends'), h('span', { class: 'tt-plus' }, h('i', null, '+')), h('span', null, ic('inbox', 22), 'Inbox'), h('span', null, ic('user', 22), 'Profile')));
    } else if (kind === 'reel') {
      root = full('reel', over(
        h('div', { class: 'lp-pv-tt-top reel' }, h('b', null, 'Reels'), h('span', { class: 'grow' }), ic('camera', 22)),
        h('div', { class: 'lp-pv-rail' }, stat('heart', '24.5K'), stat('comment', '312'), stat('repost', '1,203'), stat('send', '845'), ic('more', 22), h('span', { class: 'lp-pv-audio' })),
        h('div', { class: 'lp-pv-cap-box' }, dots, h('div', { class: 'who' }, avatar(), h('b', null, handle), h('span', { class: 'follow' }, 'Follow')), h('p', null, caption), h('p', { class: 'snd pill' }, ic('music', 12), h('span', null, `${handle} · Original audio`)))),
      h('div', { class: 'lp-pv-nav-bar icons' }, ic('home', 24), ic('search', 24), ic('reels', 24), ic('bag', 24), avatar('me')));
    } else if (kind === 'linkedin') {
      if (f.pdf || f.id === 'li-carousel') {
        counter = h('span', { class: 'lp-pv-count' });
        media.append(h('div', { class: 'lp-pv-doc-bar' }, h('b', null, caption), h('span', null, `${pics.length} pages`)), counter);
      }
      root = h('div', { class: 'lp-pv-card-feed li' },
        h('div', { class: 'lp-pv-appbar' }, avatar('sq'), h('span', { class: 'lp-pv-search' }, ic('search', 15), 'Search'), ic('comment', 22)),
        h('div', { class: 'lp-pv-card' },
          h('div', { class: 'lp-pv-head' }, avatar('sq'), h('span', null, h('b', null, name, h('small', null, ' • 1st')), h('small', null, 'Designer · Creator'), h('small', null, '1h • ', ic('globe', 11))), ic('more', 18)),
          h('p', { class: 'lp-pv-text' }, caption),
          media,
          h('div', { class: 'lp-pv-reacts' }, h('span', null, '👍❤️👏 1,248'), h('span', null, '86 comments · 12 reposts')),
          h('div', { class: 'lp-pv-bar4' }, h('span', null, ic('thumb', 18), 'Like'), h('span', null, ic('comment', 18), 'Comment'), h('span', null, ic('repost', 18), 'Repost'), h('span', null, ic('send', 18), 'Send'))),
        h('div', { class: 'lp-pv-card ghost' }));
      if (!counter && dots) root.querySelector('.lp-pv-reacts').before(h('div', { class: 'lp-pv-dots-row' }, dots));
    } else if (kind === 'facebook') {
      root = h('div', { class: 'lp-pv-card-feed fb' },
        h('div', { class: 'lp-pv-appbar' }, h('b', { class: 'fb-logo' }, 'facebook'), h('span', { class: 'grow' }), ic('plus', 20), ic('search', 20), ic('comment', 20)),
        h('div', { class: 'lp-pv-card' },
          h('div', { class: 'lp-pv-head' }, avatar('fb'), h('span', null, h('b', null, name), h('small', null, '2h · ', ic('globe', 11))), ic('more', 18), ic('close', 18)),
          h('p', { class: 'lp-pv-text' }, caption),
          media,
          dots ? h('div', { class: 'lp-pv-dots-row' }, dots) : null,
          h('div', { class: 'lp-pv-reacts' }, h('span', null, '👍❤️😮 1.2K'), h('span', null, '84 comments  12 shares')),
          h('div', { class: 'lp-pv-bar4' }, h('span', null, ic('thumb', 18), 'Like'), h('span', null, ic('comment', 18), 'Comment'), h('span', null, ic('share', 18), 'Share'))),
        h('div', { class: 'lp-pv-card ghost' }));
    } else if (kind === 'x') {
      root = h('div', { class: 'lp-pv-x' },
        h('div', { class: 'lp-pv-x-top' }, avatar(), h('b', { class: 'x-logo' }, '𝕏'), h('span', null)),
        h('div', { class: 'lp-pv-x-tabs' }, h('b', null, 'For you'), h('span', null, 'Following')),
        h('div', { class: 'lp-pv-x-post' }, avatar(),
          h('div', { class: 'body' },
            h('div', { class: 'who' }, h('b', null, name), h('span', { class: 'ok' }), h('span', null, `@${handle} · 1h`)),
            h('p', null, caption),
            media,
            dots ? h('div', { class: 'lp-pv-dots-row' }, dots) : null,
            h('div', { class: 'acts' }, stat('comment', '24'), stat('repost', '112'), stat('heart', '1.2K'), stat('views', '48K'), ic('bookmark', 18), ic('share', 18)))),
        h('div', { class: 'lp-pv-x-post ghost' }));
    } else if (kind === 'pinterest') {
      root = h('div', { class: 'lp-pv-pin' },
        h('div', { class: 'lp-pv-pin-top' }, ic('prev', 22), h('span', { class: 'grow' }), ic('more', 22)),
        h('div', { class: 'lp-pv-pin-media' }, media),
        dots ? h('div', { class: 'lp-pv-dots-row' }, dots) : null,
        h('div', { class: 'lp-pv-pin-acts' }, ic('heart', 22), ic('comment', 22), ic('share', 22), ic('more', 22), h('span', { class: 'grow' }), h('b', { class: 'save' }, 'Save')),
        h('h3', null, caption),
        h('div', { class: 'lp-pv-head' }, avatar(), h('span', null, h('b', null, name), h('small', null, '1.2k followers')), h('span', { class: 'follow' }, 'Follow')),
        h('p', { class: 'more' }, 'More to explore'),
        h('div', { class: 'lp-pv-masonry' }, [150, 90, 120, 170, 110, 140].map((ht, i) => h('span', { style: { height: `${ht}px`, background: ['#e7e3dd', '#d9dfe6', '#e6dbe1', '#dde5dc', '#e9e1d4', '#dcd9e6'][i] } }))));
    } else if (kind === 'youtube') {
      if (many) media.append((counter = h('span', { class: 'lp-pv-dur' })));
      else media.append(h('span', { class: 'lp-pv-dur' }, '12:34'));
      root = h('div', { class: 'lp-pv-yt' },
        h('div', { class: 'lp-pv-yt-top' }, h('span', { class: 'yt-logo' }, h('i'), 'YouTube'), h('span', { class: 'grow' }), ic('cast', 20), ic('bell', 20), ic('search', 20)),
        h('div', { class: 'lp-pv-chips' }, ['All', 'Music', 'Design', 'Live', 'News'].map((c, i) => h('span', { class: i === 0 ? 'on' : '' }, c))),
        media,
        h('div', { class: 'lp-pv-yt-info' }, avatar(), h('span', null, h('b', null, caption), h('small', null, `${name} · 24K views · 2 days ago`)), ic('more', 18)),
        h('div', { class: 'lp-pv-yt-ghost' }, h('span'), h('i'), h('i')));
    } else if (kind === 'plain' || kind === 'plaintall') {
      root = h('div', { class: `lp-pv-plain${kind === 'plaintall' ? ' tall' : ''}` }, media, dots ? h('div', { class: 'lp-pv-dots-row' }, dots) : null);
    } else {
      root = h('div', { class: 'lp-pv-feed' },
        h('div', { class: 'lp-pv-top' }, h('b', null, 'Instagram')),
        h('div', { class: 'lp-pv-head' }, avatar(), h('span', null, h('b', null, handle), h('small', null, 'Original audio')), icon('more', 18)),
        media,
        h('div', { class: 'lp-pv-actions' }, icon('heart', 22), icon('comment', 22), icon('send', 22), h('span', { class: 'grow' }), dots, h('span', { class: 'grow' }), icon('folder', 22)),
        h('p', { class: 'lp-pv-text' }, h('b', null, handle), ` ${caption}`),
        h('div', { class: 'lp-pv-feed-next' }));
    }
    root.classList.add('lp-pv-app');
    screen.replaceChildren(root);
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
