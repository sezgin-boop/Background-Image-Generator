// Where you are, in the studio's top bar: Hueloop / the preset's group / the design's name. The
// group is a button: it opens every preset of that group, to switch to another of them in a click
// (Pro ones open the unlock window, as anywhere else), or to see them all in the Presets panel.
//
//   const crumbs = createCrumbs({ nameEl, presets, categories, thumb, isPro, onPick, onSeeAll });
//   crumbs.sync(state);   // after the design changes

import { h, icon } from './dom.js';

export function createCrumbs({ nameEl, presets, categories, thumb, isPro, onPick, onSeeAll }) {
  const groups = categories.filter((c) => c.id !== 'all' && c.id !== 'new');
  /** The group a preset is listed under first (the order of the Presets panel's chips). */
  const groupOf = (p) => (p ? groups.find((c) => p.tags?.includes(c.id)) || null : null);

  const label = h('span', { class: 'crumb-label' });
  const btn = h('button', { type: 'button', class: 'crumb-group', 'aria-haspopup': 'dialog', 'aria-expanded': 'false', title: 'Every preset in this group' },
    label, icon('chevron', 12));
  const sepA = h('span', { class: 'crumb-sep', 'aria-hidden': 'true' }, '/');
  const sepB = h('span', { class: 'crumb-sep', 'aria-hidden': 'true' }, '/');
  const wrap = h('nav', { class: 'crumbs', 'aria-label': 'Where you are' }, sepA, btn, sepB);
  nameEl.before(wrap);

  let group = null;
  let current = '';
  let pop = null;
  let offDoc = null;

  function close() {
    if (!pop) return;
    pop.remove();
    pop = null;
    btn.setAttribute('aria-expanded', 'false');
    offDoc?.();
    offDoc = null;
  }

  function open() {
    if (!group) return;
    close();
    const list = presets.filter((p) => p.tags?.includes(group.id));
    const pro = isPro();
    const tile = (p) => {
      const src = thumb(p);
      const t = h('button', { type: 'button', class: `crumb-tile${p.id === current ? ' on' : ''}`, title: p.name, onclick: () => {
        close();
        onPick(p);
      } },
      h('span', { class: 'crumb-pic' }, src ? h('img', { src, alt: '', loading: 'lazy', decoding: 'async' }) : null,
        p.pro && !pro ? h('span', { class: 'pro-chip on-thumb' }, 'PRO') : null),
      h('span', { class: 'crumb-name' }, p.name));
      return t;
    };
    pop = h('div', { class: 'crumb-pop glass', role: 'dialog', 'aria-label': group.label },
      h('div', { class: 'crumb-head' },
        h('div', null, h('strong', null, group.label), h('span', null, `${list.length} preset${list.length === 1 ? '' : 's'}`)),
        h('button', { type: 'button', class: 'link-btn', onclick: () => {
          const id = group.id;
          close();
          onSeeAll(id);
        } }, 'Show in Presets')),
      h('div', { class: 'crumb-grid' }, list.map(tile)));
    document.body.append(pop);
    const r = btn.getBoundingClientRect();
    const w = Math.min(520, window.innerWidth - 24);
    pop.style.width = `${w}px`;
    pop.style.left = `${Math.max(12, Math.min(r.left - 12, window.innerWidth - w - 12))}px`;
    pop.style.top = `${r.bottom + 8}px`;
    btn.setAttribute('aria-expanded', 'true');
    pop.querySelector('.crumb-tile.on')?.scrollIntoView({ block: 'nearest' });
    const onDown = (e) => {
      if (!pop?.contains(e.target) && !btn.contains(e.target)) close();
    };
    const onKey = (e) => {
      if (e.key === 'Escape') {
        e.stopPropagation();
        close();
        btn.focus();
      }
    };
    document.addEventListener('pointerdown', onDown, true);
    document.addEventListener('keydown', onKey, true);
    window.addEventListener('resize', close);
    offDoc = () => {
      document.removeEventListener('pointerdown', onDown, true);
      document.removeEventListener('keydown', onKey, true);
      window.removeEventListener('resize', close);
    };
  }

  btn.addEventListener('click', () => (pop ? close() : open()));

  return {
    sync(state) {
      if (state.preset === current && wrap.dataset.ready) return;
      wrap.dataset.ready = '1';
      current = state.preset || '';
      group = groupOf(presets.find((p) => p.id === current));
      wrap.classList.toggle('no-group', !group);
      label.textContent = group ? group.label : '';
      btn.hidden = !group;
      document.body.classList.toggle('with-crumb', !!group);
      sepB.hidden = !group;
      if (pop && !group) close();
    },
    close,
  };
}
