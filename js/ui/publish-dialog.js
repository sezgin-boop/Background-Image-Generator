// "Publish to the community": the open design as a community preset, with your name on it. The
// first time, you set up your creator profile (picture, name, @handle, a short bio and your links);
// "Edit your profile" in the Community view opens the same form. The server is
// functions/api/community.

import { h, icon, toast } from './dom.js';
import { encodeShare, clone } from '../state.js';
import { renderThumbnailAsync } from '../export.js';
import { proContent } from '../pro.js';
import { track } from '../track.js';
import { COMMUNITY_TAGS, SOCIAL, socialSvg, avatarHtml, initials, presetUrl, creatorUrl, escapeHtml as esc } from '../community.js';

const MAX_THUMB = 400 * 1024;

/** A picture file as a square, `size` px, WebP (or JPEG), as a data: URL under `max` characters. */
async function squarePicture(file, size = 256, max = 88 * 1024) {
  const bmp = await createImageBitmap(file);
  const s = Math.min(bmp.width, bmp.height);
  const c = document.createElement('canvas');
  c.width = size;
  c.height = size;
  c.getContext('2d').drawImage(bmp, (bmp.width - s) / 2, (bmp.height - s) / 2, s, s, 0, 0, size, size);
  bmp.close?.();
  for (const q of [0.86, 0.75, 0.62, 0.5]) {
    let url = c.toDataURL('image/webp', q);
    if (!url.startsWith('data:image/webp')) url = c.toDataURL('image/jpeg', q);
    if (url.length <= max) return url;
  }
  throw new Error('That picture is too big. Try another one.');
}

/** A data: URL picture again as JPEG, smaller, until it is under `max` characters. */
async function shrink(url, max) {
  if (url.length <= max) return url;
  const img = new Image();
  img.src = url;
  await img.decode();
  const c = document.createElement('canvas');
  let scale = 1;
  for (let i = 0; i < 6; i++) {
    c.width = Math.round(img.naturalWidth * scale);
    c.height = Math.round(img.naturalHeight * scale);
    c.getContext('2d').drawImage(img, 0, 0, c.width, c.height);
    const out = c.toDataURL('image/jpeg', 0.78);
    if (out.length <= max) return out;
    scale *= 0.8;
  }
  throw new Error('The picture of it is too big.');
}

/**
 * `made` (Edit): what is shared is a picture, with the look that made it, on the community's wall:
 * { picture: async () => ({ url, w, h }), data: () => 'e=…', name: () => '', base: () => styleId, pro: () => bool }.
 */
export function createPublishDialog({ store, account, onPublished, onProfile, made = null }) {
  let el = null;
  let card = null;
  let me = null; // { creator, items }
  let step = 'publish';
  let afterProfile = null;
  let busy = false;
  let thumb = null; // { url, w, h }
  const P = {};

  function build() {
    card = h('div', { class: 'modal pub-modal', role: 'dialog', 'aria-modal': 'true', 'aria-labelledby': 'pub-title' });
    el = h('div', { class: 'modal-backdrop pub-backdrop', hidden: true }, card);
    el.addEventListener('pointerdown', (e) => e.target === el && !busy && hide());
    el.addEventListener('keydown', (e) => {
      if (e.key === 'Escape' && !busy) {
        e.stopPropagation();
        hide();
      }
    });
    document.body.append(el);
  }
  const head = (title, sub) => h('header', { class: 'modal-head pub-head' },
    h('div', null, h('h2', { id: 'pub-title' }, title), sub ? h('p', { class: 'pub-sub' }, sub) : null),
    h('button', { type: 'button', class: 'icon-btn', 'aria-label': 'Close', onclick: () => !busy && hide() }, icon('close', 16)));
  const field = (label, input, extra) => h('label', { class: 'pub-field' }, h('span', { class: 'pub-label' }, label, extra || null), input);
  const errorEl = () => h('p', { class: 'pub-error', role: 'alert', hidden: true });
  function fail(msg, fieldEl) {
    P.error.textContent = msg;
    P.error.hidden = false;
    fieldEl?.focus();
    fieldEl?.classList.add('bad');
  }

  // ---------------------------------------------------------------- profile

  function profileStep(first) {
    step = 'profile';
    // No profile yet: a name and a handle to start from, taken from the email (ana.lima@… → Ana Lima, @ana.lima).
    const local = (account.email || '').split('@')[0].toLowerCase();
    const guessHandle = local.replace(/[^a-z0-9_.]/g, '').replace(/[_.]{2,}/g, '.').replace(/^[_.]+|[_.]+$/g, '').slice(0, 24);
    const guessName = local.split(/[._\-+\d]+/).filter(Boolean).slice(0, 3).map((w) => w[0].toUpperCase() + w.slice(1)).join(' ').slice(0, 40);
    const c = me?.creator || { name: guessName, handle: guessHandle.length >= 3 ? guessHandle : '' };
    let avatar; // undefined: unchanged; '': removed; data: URL: new
    let hasAvatar = !!c.avatar;
    P.name = h('input', { type: 'text', maxlength: 40, value: c.name || '', placeholder: 'Your name', autocomplete: 'name' });
    P.handle = h('input', { type: 'text', maxlength: 24, value: c.handle || '', placeholder: 'yourname', autocapitalize: 'off', spellcheck: 'false', autocomplete: 'username' });
    P.bio = h('textarea', { rows: 2, maxlength: 160, placeholder: 'What you make, in a line or two' });
    P.bio.value = c.bio || '';
    const bioCount = h('span', { class: 'pub-count' });
    const syncCount = () => (bioCount.textContent = `${P.bio.value.length}/160`);
    P.bio.addEventListener('input', syncCount);
    syncCount();
    P.links = {};
    const linkRows = SOCIAL.map((s) => {
      const input = h('input', { type: 'text', maxlength: 200, placeholder: s.placeholder, value: (c.links?.[s.id] || '').replace(/^https:\/\/(www\.)?/, ''), 'aria-label': s.label, autocapitalize: 'off', spellcheck: 'false' });
      P.links[s.id] = input;
      const mark = h('span', { class: `pub-link-mark cm-${s.id}`, title: s.label });
      mark.innerHTML = socialSvg(s.id, 16);
      return h('label', { class: 'pub-link' }, mark, input);
    });
    // The picture: yours, or your initials in your color.
    const avBox = h('span', { class: 'pub-av' });
    const file = h('input', { type: 'file', accept: 'image/*', hidden: true });
    const removeAv = h('button', { type: 'button', class: 'link-btn', onclick: () => {
      avatar = '';
      hasAvatar = false;
      syncPreview();
    } }, 'Remove');
    const pickAv = h('button', { type: 'button', class: 'btn small', onclick: () => file.click() }, icon('upload', 14), 'Upload a picture');
    file.addEventListener('change', async () => {
      const f = file.files?.[0];
      file.value = '';
      if (!f) return;
      try {
        avatar = await squarePicture(f);
        hasAvatar = true;
        syncPreview();
      } catch (e) {
        toast(e.message || 'That picture can’t be used.', { error: true });
      }
    });
    // A live preview of how people see you.
    const preview = h('div', { class: 'pub-preview-card' });
    function syncPreview() {
      const name = P.name.value.trim() || 'Your name';
      const handle = P.handle.value.trim().replace(/^@/, '').toLowerCase() || 'yourname';
      const hue = c.hue ?? [...handle].reduce((a, ch) => (a * 31 + ch.charCodeAt(0)) % 360, 7);
      const pic = typeof avatar === 'string' && avatar ? `<span class="cm-av" style="width:64px;height:64px;--hue:${hue}"><img src="${esc(avatar)}" alt=""></span>`
        : hasAvatar && c.handle ? avatarHtml({ ...c }, 64) : `<span class="cm-av cm-av-none" style="width:64px;height:64px;font-size:26px;--hue:${hue}">${esc(initials(name))}</span>`;
      avBox.innerHTML = pic;
      removeAv.hidden = !hasAvatar;
      const links = SOCIAL.filter((s) => P.links[s.id].value.trim()).map((s) => `<span class="cm-social cm-${s.id}">${socialSvg(s.id, 14)}</span>`).join('');
      preview.innerHTML = `<span class="pub-preview-label">How people see you</span>${pic.replace(/64px/g, '52px').replace(/font-size:26px/, 'font-size:21px')}
        <b>${esc(name)}</b><span class="cm-handle">@${esc(handle)}</span>${P.bio.value.trim() ? `<p>${esc(P.bio.value.trim())}</p>` : ''}<span class="pub-preview-links">${links}</span>`;
    }
    [P.name, P.handle, P.bio, ...Object.values(P.links)].forEach((i) => i.addEventListener('input', () => {
      i.classList.remove('bad');
      syncPreview();
    }));
    P.handle.addEventListener('input', () => {
      const v = P.handle.value.toLowerCase().replace(/^@/, '').replace(/[^a-z0-9_.]/g, '');
      if (v !== P.handle.value) P.handle.value = v;
    });
    P.error = errorEl();
    const save = h('button', { type: 'submit', class: 'btn primary' }, afterProfile ? 'Continue' : 'Save');
    const form = h('form', { class: 'pub-body pub-profile', novalidate: true },
      h('div', { class: 'pub-cols' },
        h('div', { class: 'pub-col' },
          h('div', { class: 'pub-av-row' }, avBox, h('div', { class: 'pub-av-btns' }, pickAv, removeAv), file),
          field('Name', P.name),
          field('Handle', h('span', { class: 'pub-at' }, h('span', null, '@'), P.handle), h('span', { class: 'pub-hint' }, 'hueloop.app/community/@…')),
          field('Bio', P.bio, bioCount),
          h('div', { class: 'pub-field' }, h('span', { class: 'pub-label' }, 'Links ', h('span', { class: 'pub-hint' }, 'optional: where people can follow you')), h('div', { class: 'pub-links' }, ...linkRows))),
        h('div', { class: 'pub-col pub-side' }, preview)),
      P.error,
      h('div', { class: 'pub-actions' }, first ? h('span', { class: 'pub-note' }, 'Shown with every preset you publish. You can change it any time.') : h('span'), save));
    form.addEventListener('submit', async (e) => {
      e.preventDefault();
      if (busy) return;
      P.error.hidden = true;
      const links = Object.fromEntries(Object.entries(P.links).map(([k, i]) => [k, i.value.trim()]).filter(([, v]) => v));
      const body = { handle: P.handle.value.trim(), name: P.name.value.trim(), bio: P.bio.value.trim(), links };
      if (avatar !== undefined) body.avatar = avatar;
      busy = true;
      save.disabled = true;
      try {
        const r = await account.community('me', { method: 'PUT', body });
        me = { ...(me || { items: [] }), creator: r.creator };
        account.setProfile?.(r.creator);
        onProfile?.(r.creator);
        if (afterProfile) {
          const next = afterProfile;
          afterProfile = null;
          busy = false;
          next();
        } else {
          toast('Profile saved');
          hide();
        }
      } catch (err) {
        const map = { handle: P.handle, name: P.name };
        fail(err.message, map[err.field] || P.links[String(err.field).replace('link-', '')]);
      } finally {
        busy = false;
        save.disabled = false;
      }
    });
    const sub = 'Your name, picture and links: shown on the presets you publish to the community, and on your own page. Only the name and handle are needed.';
    const pageLink = me?.creator ? h('a', { class: 'pub-page-link', href: creatorUrl(me.creator.handle), target: '_blank', rel: 'noopener' }, icon('external', 13), 'See your page') : null;
    card.replaceChildren(head(first ? 'Set up your profile' : 'Your profile', sub), form);
    if (pageLink) form.querySelector('.pub-actions > span')?.replaceWith(pageLink);
    syncPreview();
    setTimeout(() => (c.name ? P.handle : P.name).focus(), 60);
  }

  // ---------------------------------------------------------------- publish

  async function publishStep() {
    step = 'publish';
    const s = made ? { name: made.name?.() || '' } : store.state;
    const ownPicture = !made && !!(s.image?.on && s.image.asset && !/^img-pic-/.test(s.image.asset));
    P.name = h('input', { type: 'text', maxlength: 40, value: (s.name && s.name !== 'Untitled' ? s.name : '').slice(0, 40), placeholder: 'Give it a name' });
    P.desc = h('textarea', { rows: 2, maxlength: 240, placeholder: 'What makes it special? (optional)' });
    let tag = made ? 'made' : '';
    const tagBtns = COMMUNITY_TAGS.map((t) => h('button', { type: 'button', class: 'cm-chip', 'data-tag': t.id, onclick: () => {
      tag = t.id;
      tagBtns.forEach((b) => b.classList.toggle('active', b.dataset.tag === tag));
    } }, t.label));
    P.mine = h('input', { type: 'checkbox' });
    P.error = errorEl();
    const pic = h('div', { class: 'pub-shot' }, h('span', { class: 'pub-shot-wait' }, 'Making its picture…'));
    const c = me.creator;
    const who = h('div', { class: 'pub-who' });
    who.innerHTML = `${avatarHtml(c, 30)}<span><b>${esc(c.name)}</b><span class="cm-handle">@${esc(c.handle)}</span></span>`;
    who.append(h('button', { type: 'button', class: 'link-btn', onclick: () => {
      afterProfile = () => publishStep();
      profileStep(false);
    } }, 'Edit profile'));
    const pro = made ? !!made.pro?.() : proContent(s).length > 0 || (ownPicture && proContent({ ...s, image: { on: false } }).length > 0);
    const notes = [];
    if (made) notes.push('Your picture goes on the wall as you see it here, with the look that made it, so anyone can try that look on their own photo.');
    if (ownPicture) notes.push('Your own picture isn’t published: the preset goes out without the image layer.');
    if (pro) notes.push('It uses Pro looks, so it’s marked PRO: free users can try it and export it with a small watermark.');
    const go = h('button', { type: 'submit', class: 'btn primary pub-go' }, icon('upload', 15), h('span', null, 'Publish'));
    const form = h('form', { class: 'pub-body', novalidate: true },
      h('div', { class: 'pub-cols' },
        h('div', { class: 'pub-col' }, pic, who),
        h('div', { class: 'pub-col' },
          field('Name', P.name),
          field('Description', P.desc, h('span', { class: 'pub-hint' }, 'optional')),
          made ? null : h('div', { class: 'pub-field' }, h('span', { class: 'pub-label' }, 'Collection'), h('div', { class: 'cm-chips pub-tags' }, ...tagBtns)),
          notes.length ? h('ul', { class: 'pub-notes' }, ...notes.map((n) => h('li', null, n))) : null,
          h('label', { class: 'pub-check' }, P.mine, h('span', null, made ? 'This is my picture (or I may share it), and I’m happy for it to be shown here and for anyone to use its look.' : 'I made this design, and I’m happy for anyone to use it, change it and export it.')))),
      P.error,
      h('div', { class: 'pub-actions' }, h('span', { class: 'pub-note' }, 'It goes live at once, with your name on it. You can delete it any time.'), go));
    card.replaceChildren(made ? head('Share to the community', 'Put what you made on the Hueloop wall, with your name on it.') : head('Publish to the community', 'Share this design as a preset anyone can open in the studio.'), form);
    if (made) go.lastChild.textContent = 'Share';
    setTimeout(() => P.name.focus(), 60);

    // Its picture: the canvas's own shape, at most 960 px on the long side.
    thumb = null;
    if (made) {
      Promise.resolve().then(() => made.picture()).then((t) => {
        if (!t) throw new Error('none');
        thumb = t;
        pic.replaceChildren(h('img', { src: t.url, alt: '' }));
        pic.style.aspectRatio = `${t.w} / ${t.h}`;
      }).catch(() => pic.replaceChildren(h('span', { class: 'pub-shot-wait' }, 'Its picture couldn’t be made.')));
    }
    const ratio = made ? 1 : Math.max(0.5, Math.min(2, s.canvas.width / s.canvas.height));
    const w = ratio >= 1 ? 960 : Math.round(960 * ratio);
    const hgt = ratio >= 1 ? Math.round(960 / ratio) : 960;
    const shown = made ? null : clone(s);
    if (ownPicture) shown.image.on = false;
    if (!made) renderThumbnailAsync(shown, w, hgt, 0.12)
      .then((url) => shrink(url, MAX_THUMB))
      .then((url) => {
        thumb = { url, w, h: hgt };
        pic.replaceChildren(h('img', { src: url, alt: '' }));
        pic.style.aspectRatio = `${w} / ${hgt}`;
      })
      .catch(() => pic.replaceChildren(h('span', { class: 'pub-shot-wait' }, 'Its picture couldn’t be made.')));

    form.addEventListener('submit', async (e) => {
      e.preventDefault();
      if (busy) return;
      P.error.hidden = true;
      const name = P.name.value.trim();
      if (name.length < 2) return fail('Please give it a name.', P.name);
      if (!tag) return fail('Pick the collection it fits best.');
      if (!P.mine.checked) return fail('Please confirm you made it and are happy to share it.');
      if (!thumb) return fail('Its picture is still being made. One moment…');
      busy = true;
      go.disabled = true;
      go.lastChild.textContent = made ? 'Sharing…' : 'Publishing…';
      try {
        const out = made ? null : clone(store.state);
        if (ownPicture) out.image.on = false;
        if (out) out.name = name;
        const r = await account.community('', {
          method: 'POST',
          body: made
            ? { kind: 'made', name, description: P.desc.value.trim(), data: made.data(), thumb: thumb.url, w: thumb.w, h: thumb.h, pro, motion: false, base: made.base?.() || '' }
            : { name, description: P.desc.value.trim(), tag, data: await encodeShare(out), thumb: thumb.url, w: thumb.w, h: thumb.h, pro, motion: out.output !== 'still', base: out.preset || '' },
        });
        track(made ? 'community_share_made' : 'community_publish');
        done(r.id, name);
        onPublished?.(r.id);
      } catch (err) {
        if (err.needsProfile) {
          busy = false;
          afterProfile = () => publishStep();
          return profileStep(true);
        }
        fail(err.message, err.field === 'name' ? P.name : null);
      } finally {
        busy = false;
        go.disabled = false;
        if (go.isConnected) go.lastChild.textContent = made ? 'Share' : 'Publish';
      }
    });
  }

  function done(id, name) {
    step = 'done';
    const url = new URL(presetUrl(id), location.origin).href;
    const copy = h('button', { type: 'button', class: 'btn', onclick: async () => {
      try {
        await navigator.clipboard.writeText(url);
        toast('Link copied');
      } catch {
        prompt('Copy this link:', url);
      }
    } }, icon('copy', 14), 'Copy link');
    card.replaceChildren(
      head(made ? 'Shared!' : 'Published!'),
      h('div', { class: 'pub-body pub-done' },
        thumb ? h('img', { class: 'pub-done-img', src: thumb.url, alt: '' }) : null,
        h('h3', null, `“${name}” is in the community`),
        h('p', null, made ? 'It’s on the community wall now, with your name and links on it. Anyone can try its look on their own photo.' : 'Anyone can find it now, open it in the studio and make it their own, with your name and links on it.'),
        h('div', { class: 'pub-done-btns' },
          copy,
          h('a', { class: 'btn', href: url, target: '_blank', rel: 'noopener' }, icon('external', 14), 'See its page'),
          h('a', { class: 'btn', href: creatorUrl(me.creator.handle), target: '_blank', rel: 'noopener' }, icon('user', 14), 'Your page'),
          h('button', { type: 'button', class: 'btn primary', onclick: () => hide() }, 'Done'))));
  }

  // ---------------------------------------------------------------- open

  async function start(mode) {
    // (Right after the page opens, who is signed in may not be known yet.)
    await account?.ready?.catch?.(() => {});
    if (!account?.enabled) {
      toast('Publishing needs Hueloop accounts, which aren’t on here.', { error: true });
      return;
    }
    if (!account.signedIn && !(await account.requestSignIn(mode === 'profile' ? 'Sign in to set up your creator profile.' : made ? 'Sign in to share what you made. It’s free.' : 'Sign in to publish your preset. It’s free.'))) return;
    if (!el) build();
    // Signed in with a shared access link (Share access: an editor, a teammate, or the owner opening
    // their own link): publishing would put the owner's name on it, so it asks for the owner's own
    // sign-in, with the way there one click away.
    if (account.viaLink) {
      const go = h('button', { type: 'button', class: 'btn primary', onclick: async () => {
        go.disabled = true;
        hide();
        await account.signOut();
        if (await account.requestSignIn('Sign in with your email to publish. Your designs and Pro stay as they are.')) start(mode);
      } }, icon('mail', 15), h('span', null, 'Sign in with my email'));
      card.replaceChildren(
        head('Sign in with your email to publish'),
        h('div', { class: 'pub-body' },
          h('p', { class: 'pub-lead' }, 'This browser is signed in with a shared access link (from Account › Share access), not with the account’s own email. Shared access can use the account but can’t publish in its name.'),
          h('p', { class: 'pub-note' }, 'If this is your account, sign in with your email: it takes a minute, with a code we email you.'),
          h('div', { class: 'pub-actions' }, h('button', { type: 'button', class: 'btn', onclick: () => hide() }, 'Not now'), go)));
      el.hidden = false;
      requestAnimationFrame(() => el.classList.add('show'));
      return;
    }
    card.replaceChildren(head(mode === 'profile' ? 'Your creator profile' : 'Publish to the community'), h('div', { class: 'pub-body' }, h('p', { class: 'pub-note' }, 'Loading…')));
    el.hidden = false;
    requestAnimationFrame(() => el.classList.add('show'));
    try {
      me = await account.community('me');
    } catch (e) {
      card.replaceChildren(head('Publish to the community'), h('div', { class: 'pub-body' }, h('p', { class: 'pub-error' }, e.message)));
      return;
    }
    if (me.creator?.hidden) {
      card.replaceChildren(head('Publish to the community'), h('div', { class: 'pub-body' }, h('p', { class: 'pub-error' }, 'Your profile has been taken off the community. Contact us if you think that’s a mistake.')));
      return;
    }
    if (mode === 'profile') {
      afterProfile = null;
      profileStep(!me.creator);
    } else if (!me.creator) {
      afterProfile = () => publishStep();
      profileStep(true);
    } else publishStep();
  }
  function hide() {
    if (!el) return;
    el.classList.remove('show');
    setTimeout(() => (el.hidden = true), 180);
    afterProfile = null;
  }

  return {
    open: () => start('publish'),
    editProfile: () => start('profile'),
    get step() {
      return step;
    },
  };
}
