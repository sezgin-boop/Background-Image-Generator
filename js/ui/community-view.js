// The studio's Community view (the rail's Community button): presets other people made and
// published, by trending, newest, most loved, the ones you liked and your own, with their creators.
// Opening one puts it on the canvas and shows the creator bar over the stage: who made it, their
// bio and links, a like, their page and a report. Publishing is in js/ui/publish-dialog.js.

import { h, icon, toast } from './dom.js';
import { decodeShare, hydrate } from '../state.js';
import { track } from '../track.js';
import {
  COMMUNITY_TAGS, tagLabel, imgUrl, avatarHtml, linksHtml, count, ago, communityGet, countUse, creatorUrl, presetUrl, escapeHtml as esc,
} from '../community.js';

const SORTS = [
  { id: 'trending', label: 'Trending' },
  { id: 'new', label: 'New' },
  { id: 'top', label: 'Top' },
  { id: 'liked', label: 'Liked', signedIn: true },
  { id: 'mine', label: 'Yours', signedIn: true },
];

export function createCommunity({ store, account, openDesign, publish }) {
  let sort = 'trending';
  let tag = '';
  let q = '';
  let items = [];
  let offset = 0;
  let more = false;
  let loading = 0;
  let mine = null; // { creator, items, liked }
  const liked = new Set();

  // ---------------------------------------------------------------- the view

  const countEl = h('span', { class: 'view-count' });
  const publishBtn = h('button', { type: 'button', class: 'btn primary small cm-publish', onclick: () => publish.open() }, icon('upload', 14), h('span', null, 'Publish'));
  const tabs = h('div', { class: 'cm-tabs', role: 'tablist', 'aria-label': 'Sort' });
  const chips = h('div', { class: 'cm-chips', role: 'group', 'aria-label': 'Collections' });
  const search = h('input', { type: 'search', class: 'cm-search', placeholder: 'Search presets or creators', 'aria-label': 'Search the community' });
  const grid = h('div', { class: 'cm-grid' });
  const status = h('div', { class: 'cm-status' });
  const moreBtn = h('button', { type: 'button', class: 'btn small cm-more', hidden: true, onclick: () => load(true) }, 'Show more');
  const intro = h('div', { class: 'cm-intro' },
    h('span', { class: 'cm-intro-icon' }, icon('people', 18)),
    h('div', null, h('b', null, 'Made by the community'), h('span', null, 'Open any of them, change it, make it yours. Made something you love? Publish it with your name and links.')));
  const profileRow = h('div', { class: 'cm-me', hidden: true });

  let searchTimer = 0;
  search.addEventListener('input', () => {
    clearTimeout(searchTimer);
    searchTimer = setTimeout(() => {
      q = search.value.trim();
      load();
    }, 280);
  });

  function renderTabs() {
    tabs.replaceChildren(...SORTS.filter((s) => !s.signedIn || account?.signedIn).map((s) => h('button', {
      type: 'button', role: 'tab', class: `cm-tab${s.id === sort ? ' active' : ''}`, 'aria-selected': String(s.id === sort),
      onclick: () => {
        if (sort === s.id) return;
        sort = s.id;
        renderTabs();
        load();
      },
    }, s.label)));
    chips.hidden = sort === 'mine' || sort === 'liked';
    search.hidden = sort === 'mine' || sort === 'liked';
    intro.hidden = sort === 'mine' || sort === 'liked' || !!mine?.creator;
  }
  function renderChips() {
    chips.replaceChildren(...[{ id: '', label: 'All' }, ...COMMUNITY_TAGS].map((t) => h('button', {
      type: 'button', class: `cm-chip${t.id === tag ? ' active' : ''}`,
      onclick: () => {
        tag = t.id;
        renderChips();
        load();
      },
    }, t.label)));
  }

  function card(p, { own = false } = {}) {
    const el = h('button', { type: 'button', class: `cm-card${p.status && p.status !== 'live' ? ' off' : ''}`, title: `${p.name} by ${p.creator?.name || 'you'}`, onclick: () => openPreset(p.id) });
    const ratio = Math.max(0.56, Math.min(1.8, p.w / p.h));
    el.innerHTML = `
      <span class="cm-thumb" style="aspect-ratio:${ratio > 1 ? '16 / 10' : '4 / 5'}"><img src="${imgUrl(p.id)}?v=${p.updated || p.created}" alt="" loading="lazy" decoding="async">
        ${p.pro ? '<span class="cm-pro">PRO</span>' : ''}
        ${p.status === 'hidden' ? '<span class="cm-flag">Hidden after reports</span>' : p.status === 'removed' ? '<span class="cm-flag">Removed</span>' : ''}
      </span>
      <span class="cm-name">${esc(p.name)}</span>
      <span class="cm-by">${own ? `<span class="cm-by-name">${count(p.uses)} uses</span>` : `${avatarHtml(p.creator, 18)}<span class="cm-by-name">${esc(p.creator?.name || '')}</span>`}<span class="cm-likes${liked.has(p.id) ? ' on' : ''}">${heart(12)}${count(p.likes)}</span></span>`;
    return el;
  }
  const heart = (s) => `<svg width="${s}" height="${s}" viewBox="0 0 24 24" aria-hidden="true"><path d="M12 20.3s-7.6-4.6-9.4-9.3C1.3 7.7 3.4 4.3 6.9 4.3c2.1 0 3.7 1.2 5.1 3 1.4-1.8 3-3 5.1-3 3.5 0 5.6 3.4 4.3 6.7-1.8 4.7-9.4 9.3-9.4 9.3Z"/></svg>`;

  function showStatus(text, action) {
    status.replaceChildren();
    status.hidden = !text;
    if (!text) return;
    status.append(h('p', null, text));
    if (action) status.append(h('button', { type: 'button', class: 'btn small', onclick: action.run }, action.label));
  }

  async function loadMine() {
    if (!account?.signedIn) return null;
    try {
      mine = await account.community('me');
      liked.clear();
      mine.liked.forEach((id) => liked.add(id));
    } catch {
      mine = null;
    }
    renderProfileRow();
    renderTabs();
    return mine;
  }
  function renderProfileRow() {
    const c = mine?.creator;
    profileRow.hidden = !c;
    if (!c) return;
    profileRow.innerHTML = `${avatarHtml(c, 30)}<span class="cm-me-text"><b>${esc(c.name)}</b><span>@${esc(c.handle)} · ${mine.items.filter((p) => p.status === 'live').length} published</span></span>`;
    profileRow.append(
      h('a', { class: 'icon-btn', href: creatorUrl(c.handle), target: '_blank', rel: 'noopener', title: 'Your public page' }, icon('external', 15)),
      h('button', { type: 'button', class: 'icon-btn', title: 'Edit your profile', onclick: () => publish.editProfile() }, icon('pencil', 15)));
  }

  async function load(append = false) {
    const mineNow = ++loading;
    if (!append) {
      offset = 0;
      items = [];
      grid.replaceChildren();
      showStatus('Loading…');
    }
    moreBtn.hidden = true;
    try {
      if (sort === 'mine' || sort === 'liked') {
        const m = await loadMine();
        if (mineNow !== loading) return;
        if (sort === 'mine') {
          items = m?.items || [];
          grid.replaceChildren(...items.map((p) => card(p, { own: true })));
          showStatus(items.length ? '' : 'You haven’t published a preset yet. Make one you love, then press Publish.', items.length ? null : { label: 'Publish this design', run: () => publish.open() });
        } else {
          // The ones you liked: each one's card from its own page.
          const ids = (m?.liked || []).slice(0, 60);
          const got = await Promise.all(ids.map((id) => communityGet(`p/${id}`).then((d) => d.preset).catch(() => null)));
          if (mineNow !== loading) return;
          items = got.filter(Boolean);
          grid.replaceChildren(...items.map((p) => card(p)));
          showStatus(items.length ? '' : 'Presets you like (the heart on the creator bar) are kept here.');
        }
        return;
      }
      const data = await communityGet('', { sort, tag, q, offset });
      if (mineNow !== loading) return;
      if (data.total != null) countEl.textContent = data.total ? count(data.total) : '';
      items = append ? [...items, ...data.items] : data.items;
      offset = items.length;
      more = data.more;
      grid.append(...data.items.map((p) => card(p)));
      moreBtn.hidden = !more;
      if (!items.length) {
        showStatus(q || tag ? 'Nothing matches yet.' : 'Nobody has published a preset yet. Be the first!', q || tag ? null : { label: 'Publish this design', run: () => publish.open() });
      } else showStatus('');
    } catch (e) {
      if (mineNow !== loading) return;
      showStatus(e.message || 'The community couldn’t be loaded.', { label: 'Try again', run: () => load() });
    }
  }

  function mountView(el) {
    el.append(
      h('header', { class: 'view-head cm-head' },
        h('div', { class: 'view-title-row' }, h('h2', { class: 'view-title' }, 'Community', countEl), publishBtn),
        profileRow, tabs, search, chips),
      h('div', { class: 'view-body cm-body' }, intro, grid, status, moreBtn));
    renderTabs();
    renderChips();
  }

  let shown = false;
  /** Called when the view is shown: loads it the first time. */
  function shownView() {
    if (shown) return;
    shown = true;
    loadMine().then(() => load());
  }
  account?.onChange?.(() => {
    renderTabs();
    if (!account.signedIn) {
      mine = null;
      renderProfileRow();
      if (sort === 'mine' || sort === 'liked') {
        sort = 'trending';
        renderTabs();
        if (shown) load();
      }
    } else if (shown) loadMine();
  });

  // ---------------------------------------------------------------- opening one

  let openId = '';
  async function openPreset(id, { fromLink = false } = {}) {
    let p;
    try {
      p = account?.signedIn ? (await account.community(`p/${id}`)).preset : (await communityGet(`p/${id}`)).preset;
    } catch (e) {
      toast(e.message || 'Couldn’t open it.', { error: true });
      return false;
    }
    let s;
    try {
      s = hydrate(await decodeShare(p.data));
    } catch {
      toast('This preset couldn’t be read.', { error: true });
      return false;
    }
    s.name = p.name;
    openId = p.id;
    openDesign(s, p);
    if (p.liked) liked.add(p.id);
    bar.show(p);
    if (!p.mine) countUse(p.id);
    track('community_use');
    if (!fromLink) toast(`${p.name} by ${p.creator?.name}`);
    return true;
  }

  // ---------------------------------------------------------------- the creator bar

  const bar = createCreatorBar({
    account,
    isLiked: (id) => liked.has(id),
    onLike: (id, on, n) => {
      if (on) liked.add(id);
      else liked.delete(id);
      // The card's count too.
      const i = items.find((x) => x.id === id);
      if (i) i.likes = n;
      grid.querySelectorAll('.cm-card').forEach((c, k) => {
        const it = items[k];
        if (it?.id === id) c.replaceWith(card(it, { own: sort === 'mine' }));
      });
    },
  });
  // Another design opened (a preset, a saved one, Undo back): the bar goes. Changes to this one keep it.
  store.subscribe((s, info) => {
    if (info.path === '*' && !bar.opening) bar.hide();
  });

  return {
    mountView,
    shownView,
    openPreset,
    mountBar: (el) => el.append(bar.el),
    reload: () => {
      if (shown) loadMine().then(() => load());
    },
    get openId() {
      return openId;
    },
  };
}

/** The bar over the stage while a community preset is open: its creator, a like, and a report. */
function createCreatorBar({ account, isLiked, onLike }) {
  const el = h('div', { class: 'cm-bar glass', hidden: true, role: 'region', 'aria-label': 'About this community preset' });
  let p = null;
  let collapsed = false;
  const self = { el, opening: false, show, hide };

  function render() {
    if (!p) return;
    const c = p.creator || {};
    const on = isLiked(p.id);
    el.classList.toggle('collapsed', collapsed);
    el.innerHTML = `
      <a class="cm-bar-av" href="${esc(creatorUrl(c.handle))}" target="_blank" rel="noopener" title="${esc(c.name)} on Hueloop">${avatarHtml(c, collapsed ? 26 : 40)}</a>
      <div class="cm-bar-text">
        <div class="cm-bar-title"><b>${esc(p.name)}</b>${p.pro ? '<span class="cm-pro">PRO</span>' : ''}</div>
        <div class="cm-bar-by">by <a href="${esc(creatorUrl(c.handle))}" target="_blank" rel="noopener">${esc(c.name)}</a> <span class="cm-handle">@${esc(c.handle)}</span></div>
        ${collapsed ? '' : `${c.bio ? `<p class="cm-bar-bio">${esc(c.bio)}</p>` : ''}${p.description ? `<p class="cm-bar-desc">“${esc(p.description)}”</p>` : ''}
        <div class="cm-bar-meta"><span>${esc(tagLabel(p.tag))}</span><span>${count(p.uses)} uses</span><span>${esc(ago(p.created))}</span></div>`}
      </div>
      ${collapsed ? '' : `<div class="cm-bar-links">${linksHtml(c.links, 15)}</div>`}
      <div class="cm-bar-actions">
        <button type="button" class="cm-like${on ? ' on' : ''}" data-act="like" aria-pressed="${on}" title="${on ? 'Liked' : 'Like it'}"><svg width="16" height="16" viewBox="0 0 24 24" aria-hidden="true"><path d="M12 20.3s-7.6-4.6-9.4-9.3C1.3 7.7 3.4 4.3 6.9 4.3c2.1 0 3.7 1.2 5.1 3 1.4-1.8 3-3 5.1-3 3.5 0 5.6 3.4 4.3 6.7-1.8 4.7-9.4 9.3-9.4 9.3Z"/></svg><span>${count(p.likes)}</span></button>
        <button type="button" class="icon-btn" data-act="more" title="More" aria-label="More">${icon('more', 16).innerHTML}</button>
        <button type="button" class="icon-btn" data-act="fold" title="${collapsed ? 'Show more' : 'Make it smaller'}" aria-label="${collapsed ? 'Show more' : 'Make it smaller'}">${icon(collapsed ? 'arrowUp' : 'minus', 15).innerHTML}</button>
        <button type="button" class="icon-btn" data-act="close" title="Close" aria-label="Close">${icon('close', 15).innerHTML}</button>
      </div>`;
  }

  el.addEventListener('click', async (e) => {
    const b = e.target.closest('[data-act]');
    if (!b || !p) return;
    const act = b.dataset.act;
    if (act === 'close') hide();
    else if (act === 'fold') {
      collapsed = !collapsed;
      render();
    } else if (act === 'like') like(b);
    else if (act === 'more') menu(b);
  });

  async function like(b) {
    if (p.mine) return toast('This one is yours.');
    if (!account?.enabled) return toast('Likes need Hueloop accounts, which aren’t on here.', { error: true });
    if (!account.signedIn && !(await account.requestSignIn('Sign in to like presets and keep the ones you like.'))) return;
    const on = !isLiked(p.id);
    b.classList.toggle('on', on);
    try {
      const r = await account.community(`p/${p.id}/like`, { method: 'POST', body: { on } });
      p.likes = r.likes;
      onLike(p.id, r.liked, r.likes);
      if (on) track('community_like');
    } catch (err) {
      toast(err.message, { error: true });
    }
    render();
  }

  function menu(anchor) {
    document.querySelector('.cm-menu')?.remove();
    const m = h('div', { class: 'cm-menu glass', role: 'menu' },
      h('a', { role: 'menuitem', href: presetUrl(p.id), target: '_blank', rel: 'noopener' }, icon('external', 14), 'Open its page'),
      h('button', { type: 'button', role: 'menuitem', onclick: async () => {
        m.remove();
        try {
          await navigator.clipboard.writeText(new URL(presetUrl(p.id), location.origin).href);
          toast('Link copied');
        } catch {
          toast('Couldn’t copy the link.', { error: true });
        }
      } }, icon('copy', 14), 'Copy its link'),
      p.mine ? null : h('button', { type: 'button', role: 'menuitem', class: 'cm-report', onclick: () => {
        m.remove();
        report();
      } }, icon('flag', 14), 'Report it'));
    document.body.append(m);
    const r = anchor.getBoundingClientRect();
    m.style.left = `${Math.min(innerWidth - m.offsetWidth - 8, r.left)}px`;
    m.style.top = `${r.top - m.offsetHeight - 6 > 8 ? r.top - m.offsetHeight - 6 : r.bottom + 6}px`;
    setTimeout(() => document.addEventListener('pointerdown', function off(ev) {
      if (!m.contains(ev.target)) {
        m.remove();
        document.removeEventListener('pointerdown', off);
      }
    }), 0);
  }

  async function report() {
    if (!account?.enabled) return toast('Reports need Hueloop accounts, which aren’t on here.', { error: true });
    if (!account.signedIn && !(await account.requestSignIn('Sign in to report a preset.'))) return;
    const reason = prompt(`What’s wrong with “${p.name}”? (For example: offensive, spam, copied from someone else.)`);
    if (reason === null) return;
    try {
      await account.community(`p/${p.id}/report`, { method: 'POST', body: { reason } });
      toast('Thank you. We’ll take a look.');
    } catch (err) {
      toast(err.message, { error: true });
    }
  }

  function show(preset) {
    p = preset;
    collapsed = matchMedia('(max-width: 1000px)').matches;
    render();
    el.hidden = false;
    requestAnimationFrame(() => el.classList.add('show'));
  }
  function hide() {
    el.classList.remove('show');
    el.hidden = true;
    p = null;
  }
  return self;
}
