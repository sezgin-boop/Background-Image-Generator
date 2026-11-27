// Hueloop accounts: sign in with your email (a code or a link, no password). The account keeps your
// favorite presets, your saved designs, your Layouts brand kit, your free export count and your Pro
// license on every device you sign in on.
// The server side is functions/api/account. If accounts aren't set up on the server, the app works
// without them and counts free exports in this browser instead.

import { FREE_EXPORTS_DAY, FREE_EXPORTS_MONTH, LAYOUT_EXPORTS_DAY } from './pro.js';
import { cleanFavorites } from './favorites.js';
import { track, appName } from './track.js';
import { nudgeSignal } from './nudge-signal.js';

const API = '/api/account/';

/** The token in an access link (…/studio#access=<token>), or the token itself pasted alone. */
export function accessToken(text) {
  const v = String(text || '').trim();
  const m = v.match(/[#&?]access=([A-Za-z0-9_-]{20,100})/);
  if (m) return m[1];
  return /^[A-Za-z0-9_-]{20,100}$/.test(v) ? v : '';
}

// Inside a Figma plugin's panel the browser keeps no sign-in cookie for hueloop.app, so the session
// is a token the plugin keeps, sent with every request (see useSessionToken).
let sessionToken = '';
let saveSessionToken = null;
/** Sign in with a token instead of the cookie; `save(token)` keeps a new one ('' when signed out). */
export function useSessionToken(token, save) {
  sessionToken = typeof token === 'string' ? token : '';
  saveSessionToken = save;
}
function keepToken(token) {
  if (!saveSessionToken) return;
  sessionToken = token || '';
  saveSessionToken(sessionToken);
}
const LOCAL_USAGE = 'hueloop:usage';
const LOCAL_LAYOUT_USAGE = 'hueloop:usage:layouts';

async function call(path, { method = 'GET', body, base = API } = {}) {
  let res;
  try {
    res = await fetch(base + path, {
      method,
      credentials: 'same-origin',
      headers: { ...(body ? { 'Content-Type': 'application/json' } : {}), ...(sessionToken ? { Authorization: `Bearer ${sessionToken}` } : {}) },
      body: body ? JSON.stringify(body) : undefined,
    });
  } catch {
    const e = new Error('Couldn’t reach Hueloop. Check your connection and try again.');
    e.offline = true;
    throw e;
  }
  let data = null;
  try {
    data = await res.json();
  } catch {
    /* not JSON: accounts aren't deployed on this server */
  }
  if (!data) {
    const e = new Error('Accounts aren’t available right now.');
    e.unavailable = true;
    throw e;
  }
  data.status = res.status;
  return data;
}

// Without accounts on the server: count free exports in this browser.
function localUsage(key = LOCAL_USAGE) {
  const day = new Date().toISOString().slice(0, 10);
  let u = null;
  try {
    u = JSON.parse(localStorage.getItem(key) || 'null');
  } catch {
    /* ignore */
  }
  if (!u || typeof u !== 'object') u = {};
  if (u.monthKey !== day.slice(0, 7)) u = { monthKey: day.slice(0, 7), month: 0, dayKey: day, day: 0 };
  if (u.dayKey !== day) Object.assign(u, { dayKey: day, day: 0 });
  return u;
}
function saveLocalUsage(u, key = LOCAL_USAGE) {
  try {
    localStorage.setItem(key, JSON.stringify(u));
  } catch {
    /* ignore */
  }
}

export function createAccount({ pro, favorites }) {
  let enabled = null; // null: not known yet; false: the server has no accounts
  let me = { signedIn: false };
  let ai = { on: false }; // AI variations: { on, pro, left, limit } (the counts once signed in)
  // The creator profile (name, @handle, bio, links, picture: functions/api/community), once asked
  // for: undefined until then, null when there is none yet.
  let profile;
  let profileLoading = null;
  const listeners = new Set();
  const changed = () => listeners.forEach((fn) => fn(api));

  /** Take in the account from the server: its Pro license, favorites and export count. */
  function apply(data) {
    const wasSignedIn = me.signedIn;
    const wasEmail = me.email;
    me = data?.signedIn ? data : { signedIn: false };
    // Another person (or nobody): their profile is asked for again.
    if (!me.signedIn || me.email !== wasEmail) profile = undefined;
    ai = data?.ai || { on: false };
    if (me.signedIn) {
      if (me.license) pro.adopt(me.license);
      else pro.dropAccountLicense();
      // Favorites from both places, the account's first; then save the merged list.
      const merged = cleanFavorites([...(me.favorites || []), ...(wasSignedIn ? [] : favorites.list)]);
      applyingFavorites = true;
      favorites.replace(merged);
      applyingFavorites = false;
      if (JSON.stringify(merged) !== JSON.stringify(me.favorites || [])) saveFavorites(merged);
    }
    changed();
    linkDeviceKey();
  }

  // A key activated in this browser before signing in goes to the account too, so the account
  // (and every device signed in to it) has Pro. Tried once per page; a failure changes nothing here.
  let linkTried = false;
  function linkDeviceKey() {
    if (linkTried || !me.signedIn || me.license || !pro.deviceKey) return;
    linkTried = true;
    linkLicense(pro.deviceKey).catch(() => {});
  }
  pro.onChange(() => linkDeviceKey());

  let applyingFavorites = false;
  let favTimer = 0;
  function saveFavorites(list) {
    clearTimeout(favTimer);
    favTimer = setTimeout(() => call('favorites', { method: 'PUT', body: { ids: list } }).catch(() => {}), 400);
  }
  favorites.onChange((list, byUser) => {
    if (byUser && me.signedIn && !applyingFavorites) saveFavorites(list);
  });

  async function refresh() {
    try {
      const data = await call('me');
      enabled = data.accounts !== false;
      apply(data);
    } catch (e) {
      if (e.unavailable) enabled = false;
      changed();
    }
  }

  async function init() {
    // An access link from the account's owner: …#access=<token>
    const access = accessToken(location.hash);
    if (access) {
      history.replaceState(null, '', location.pathname + location.search);
      try {
        await useAccessLink(access);
        enabled = true;
        return { signedInByLink: true };
      } catch (e) {
        await refresh();
        return { linkError: e.message };
      }
    }
    // A sign-in link from the email: ?signin=<token>
    const q = new URLSearchParams(location.search);
    const token = q.get('signin');
    if (token) {
      q.delete('signin');
      history.replaceState(null, '', `${location.pathname}${q.toString() ? `?${q}` : ''}${location.hash}`);
      try {
        const data = await call('verify', { method: 'POST', body: { token } });
        if (data.signedIn) {
          enabled = true;
          apply(data);
          return { signedInByLink: true };
        }
        await refresh();
        return { linkError: data.error || 'This sign-in link has expired. Ask for a new one.' };
      } catch (e) {
        await refresh();
        return { linkError: e.message };
      }
    }
    await refresh();
    return {};
  }

  /** Right after a checkout: ask the server to look for the purchase now. Resolves true once Pro is on. */
  async function checkPurchase() {
    if (!me.signedIn) return pro.isPro();
    try {
      apply(await call('me?check=1'));
    } catch {
      /* offline: try again later */
    }
    return pro.isPro();
  }

  /**
   * Email a sign-in code. `news` and `terms` are the boxes ticked next to the email (kept with the
   * account once the code is used); `app` is where the email's link opens. Resolves with the
   * server's answer ({ ok, error, dev }).
   */
  async function start(email, { news, terms, app } = {}) {
    const data = await call('start', { method: 'POST', body: { email, ...(typeof news === 'boolean' ? { news } : {}), ...(terms ? { terms: true } : {}), ...(app ? { app } : {}) } });
    if (!data.ok) throw new Error(data.error || 'Couldn’t send the code.');
    track('signin_code');
    return data;
  }

  async function verify(email, code) {
    const data = await call('verify', { method: 'POST', body: { email, code, ...(saveSessionToken ? { client: 'token' } : {}) } });
    if (!data.signedIn) throw new Error(data.error || 'That code didn’t work.');
    track('signin_done');
    if (data.sessionToken) keepToken(data.sessionToken);
    delete data.sessionToken;
    apply(data);
    return data;
  }

  /** Sign in with an access link someone shared (the link, or just its token). */
  async function useAccessLink(text) {
    const token = accessToken(text);
    if (!token) throw new Error('That doesn’t look like a Hueloop access link.');
    const data = await call('access', { method: 'POST', body: { token, ...(saveSessionToken ? { client: 'token' } : {}) } });
    if (!data.signedIn) throw new Error(data.error || 'This access link doesn’t work any more. Ask for a new one.');
    track('signin_access');
    if (data.sessionToken) keepToken(data.sessionToken);
    delete data.sessionToken;
    apply(data);
    return data;
  }

  // Access links: the owner lets someone else (their video editor, say) use the account.
  const listAccessLinks = async () => (await designCall('access-links', {}, 'Couldn’t load your access links.')).links || [];
  const createAccessLink = async (label, days) => {
    const data = await designCall('access-links', { method: 'POST', body: { label, days } }, 'Couldn’t make the link.');
    return { ...data.link, url: data.url };
  };
  const deleteAccessLink = (id) => designCall(`access-links/${id}`, { method: 'DELETE', body: {} }, 'Couldn’t take the link back.');

  async function signOut() {
    await call('logout', { method: 'POST', body: {} }).catch(() => {});
    keepToken('');
    pro.dropAccountLicense();
    me = { signedIn: false };
    ai = { on: ai.on };
    profile = undefined;
    changed();
  }

  /**
   * Before a free export: count it. Resolves { ok } or { ok: false, reason: 'signin' | 'day' |
   * 'month' | 'layout-day' }. `app: 'layouts'` counts it against Layouts' own daily allowance.
   * Pro exports are unlimited and need no account. Signed out, the export goes ahead at once as a
   * guest's ({ ok, guest: true }, counted in this browser): the file carries a small "Made with
   * hueloop.app" mark, which signing in (free) takes away. ('signin' only comes back when a session
   * ran out on the server.)
   */
  async function reserveExport(kind, opts = {}) {
    const res = await reserve(kind, opts);
    // Counted for the site's stats: an export, or what stopped one (sign in first, a limit reached).
    track(res.ok ? `export_${opts.app || appName()}` : `blocked_${String(res.reason || 'other').replace(/-/g, '_')}`);
    // Out of free exports: a reason to mention a Pro deal (the pop-up card, js/ui/nudge.js).
    if (!res.ok && ['day', 'month', 'layout-day'].includes(res.reason)) nudgeSignal('limit');
    return res;
  }
  async function reserve(kind, { app = '' } = {}) {
    if (pro.isPro()) return { ok: true, pro: true };
    if (enabled === null) await refresh();
    const layouts = app === 'layouts';
    if (!enabled && layouts) {
      const u = localUsage(LOCAL_LAYOUT_USAGE);
      if (u.day >= LAYOUT_EXPORTS_DAY) return { ok: false, reason: 'layout-day' };
      u.day++;
      saveLocalUsage(u, LOCAL_LAYOUT_USAGE);
      return { ok: true, local: true, app };
    }
    if (!enabled) {
      const u = localUsage();
      if (u.day >= FREE_EXPORTS_DAY) return { ok: false, reason: 'day' };
      if (u.month >= FREE_EXPORTS_MONTH) return { ok: false, reason: 'month' };
      u.day++;
      u.month++;
      saveLocalUsage(u);
      return { ok: true, local: true };
    }
    if (!me.signedIn) {
      // A guest: no account needed to try it; the same allowance, counted in this browser.
      const key = layouts ? LOCAL_LAYOUT_USAGE : LOCAL_USAGE;
      const u = localUsage(key);
      if (layouts && u.day >= LAYOUT_EXPORTS_DAY) return { ok: false, reason: 'layout-day', guest: true };
      if (!layouts && u.day >= FREE_EXPORTS_DAY) return { ok: false, reason: 'day', guest: true };
      if (!layouts && u.month >= FREE_EXPORTS_MONTH) return { ok: false, reason: 'month', guest: true };
      u.day++;
      if (!layouts) u.month++;
      saveLocalUsage(u, key);
      track('export_guest');
      return { ok: true, local: true, guest: true, app: layouts ? 'layouts' : '' };
    }
    const data = await call('export', { method: 'POST', body: layouts ? { kind, app } : { kind } });
    if (data.status === 401) {
      me = { signedIn: false };
      changed();
      return { ok: false, reason: 'signin' };
    }
    if (data.usage) me.usage = data.usage;
    changed();
    if (data.pro) return { ok: true, pro: true };
    return data.ok ? { ok: true, app } : { ok: false, reason: data.reason || (layouts ? 'layout-day' : 'day') };
  }

  /** A cancelled or failed export gives its count back. */
  async function releaseExport(res) {
    if (!res?.ok || res.pro) return;
    const layouts = res.app === 'layouts';
    if (res.local) {
      const key = layouts ? LOCAL_LAYOUT_USAGE : LOCAL_USAGE;
      const u = localUsage(key);
      u.day = Math.max(0, u.day - 1);
      if (!layouts) u.month = Math.max(0, u.month - 1);
      saveLocalUsage(u, key);
      return;
    }
    const data = await call('export-release', { method: 'POST', body: layouts ? { app: 'layouts' } : {} }).catch(() => null);
    if (data?.usage) me.usage = data.usage;
    changed();
  }

  /** Link a Pro key to the account (instead of this browser only). */
  async function linkLicense(key) {
    const data = await call('license', { method: 'POST', body: { key } });
    if (!data.ok) throw new Error(data.error || 'This license key isn’t active.');
    apply(data.account);
    return data.account?.license?.plan || '';
  }

  async function unlinkLicense() {
    const data = await call('license', { method: 'DELETE', body: {} });
    if (data.account) apply(data.account);
  }

  // Saved designs kept with the account (js/designs.js decides when to use them).
  async function designCall(path, opts, fallback) {
    const data = await call(path, opts);
    if (data.status === 401) {
      me = { signedIn: false };
      changed();
    }
    if (!data.ok) throw new Error(data.error || fallback);
    return data;
  }
  /** The community presets' API (functions/api/community), signed in as this account. Throws its error. */
  async function community(path, { method = 'GET', body, fallback = 'Something went wrong. Try again.' } = {}) {
    const data = await call(path, { method, body, base: '/api/community/' });
    if (data.status === 401 && me.signedIn) {
      me = { signedIn: false };
      changed();
    }
    if (!data.ok) {
      const e = new Error(data.error || fallback);
      e.field = data.field;
      e.needsProfile = !!data.needsProfile;
      e.status = data.status;
      throw e;
    }
    return data;
  }
  /** The creator profile (loaded once; `force` asks again). Null when there is none, or signed out. */
  function loadProfile(force = false) {
    if (!me.signedIn) return Promise.resolve(null);
    if (profile !== undefined && !force) return Promise.resolve(profile);
    profileLoading ||= community('me')
      .then((d) => (profile = d.creator || null))
      .catch(() => (profile = profile ?? null))
      .finally(() => {
        profileLoading = null;
        changed();
      });
    return profileLoading;
  }
  /** Keep a profile just saved (so the account menu shows it at once). */
  function setProfile(c) {
    profile = c || null;
    changed();
  }
  const listDesigns = async () => (await designCall('designs', {}, 'Couldn’t load your saved designs.')).designs || [];
  const putDesign = async (d) => (await designCall(`designs/${d.id}`, { method: 'PUT', body: { name: d.name, data: d.data } }, 'Couldn’t save the design.')).design;
  const deleteDesign = (id) => designCall(`designs/${id}`, { method: 'DELETE', body: {} }, 'Couldn’t delete the design.');
  // The Layouts brand kit kept with the account (js/layout/app.js decides which copy wins).
  const getBrandKit = async () => (await designCall('brand', {}, 'Couldn’t load your brand kit.')).brand || null;
  const putBrandKit = async (brand) => (await designCall('brand', { method: 'PUT', body: { brand } }, 'Couldn’t save your brand kit.')).brand;
  // Send to After Effects: the studio hands a design to the panel signed in to the same account.
  const sendTo = async (app, d) => (await designCall(`send/${app}`, { method: 'PUT', body: { name: d.name, data: d.data } }, 'Couldn’t send it.')).sent;
  const sentTo = async (app, after = 0) => (await designCall(`send/${app}?after=${Math.floor(Number(after) || 0)}`, {}, 'Couldn’t check for designs sent from the studio.')).send || null;

  /** One AI request; throws with the server's message and `reason` ('signin', 'free-limit', 'limit', 'off', 'busy', 'expired'). */
  async function aiCall(route, body) {
    const data = await call(route, { method: 'POST', body });
    if (data.ai) ai = data.ai;
    if (data.status === 401) {
      me = { signedIn: false };
      changed();
      throw Object.assign(new Error('Please sign in again.'), { reason: 'signin' });
    }
    changed();
    if (!data.ok) throw Object.assign(new Error(data.error || 'AI designs aren’t working right now.'), { reason: data.reason || '' });
    return data;
  }

  /**
   * An AI variation of a design (see js/ui/variation-maker.js for what `design` holds). Resolves
   * { name, idea, colors, numbers }. With `design.ticket` (from aiPick) it is the second half of
   * Create with AI and isn't counted again.
   */
  const aiVariation = async (design) => {
    const data = await aiCall('ai-variation', design);
    // From a picture, Create with AI gets a ticket for its correction pass too.
    return data.ticket ? { ...data.variation, next: data.ticket } : data.variation;
  };

  /**
   * Create with AI, first half: the presets closest to `prompt` and/or a reference picture
   * (`ref`: { image: { media_type, data }, swatches }), best first, and the ticket for aiVariation.
   */
  const aiPick = async (prompt, catalog, ref = null) => {
    const { picks, ticket } = await aiCall('ai-pick', { prompt, catalog, ...(ref || {}) });
    return { picks, ticket };
  };

  /** News emails on or off for this account. `source`: 'menu' (the account menu) or 'prompt' (the card that asks). */
  async function setNews(on, source = 'menu') {
    const data = await call('news', { method: 'PUT', body: { on: !!on, source } });
    if (!data.ok) throw new Error(data.error || 'Couldn’t save that. Try again.');
    me = { ...me, news: data.news };
    track(on ? 'news_on' : 'news_off');
    changed();
    return data.news;
  }

  /** Free exports left: { day, month } (null when unlimited or unknown); for Layouts, { day }. */
  function remaining(app = '') {
    if (pro.isPro()) return null;
    if (app === 'layouts') {
      if (enabled === false || (enabled && !me.signedIn)) return { day: Math.max(0, LAYOUT_EXPORTS_DAY - localUsage(LOCAL_LAYOUT_USAGE).day) };
      if (!me.signedIn || !me.usage) return null;
      return { day: Math.max(0, (me.usage.layoutDayLimit ?? LAYOUT_EXPORTS_DAY) - (me.usage.layoutDay || 0)) };
    }
    if (enabled === false || (enabled && !me.signedIn)) {
      const u = localUsage();
      return { day: Math.max(0, FREE_EXPORTS_DAY - u.day), month: Math.max(0, FREE_EXPORTS_MONTH - u.month) };
    }
    if (!me.signedIn || !me.usage) return null;
    return { day: Math.max(0, me.usage.dayLimit - me.usage.day), month: Math.max(0, me.usage.monthLimit - me.usage.month) };
  }

  const api = {
    init,
    refresh,
    checkPurchase,
    start,
    verify,
    signOut,
    reserveExport,
    releaseExport,
    linkLicense,
    unlinkLicense,
    remaining,
    listDesigns,
    community,
    loadProfile,
    setProfile,
    putDesign,
    deleteDesign,
    getBrandKit,
    putBrandKit,
    sendTo,
    sentTo,
    useAccessLink,
    listAccessLinks,
    createAccessLink,
    deleteAccessLink,
    aiVariation,
    aiPick,
    setNews,
    /** News emails: true, false, or null when never asked (undefined when signed out). */
    get news() {
      return me.signedIn ? (me.news ?? null) : undefined;
    },
    /** AI variations: { on } and, once signed in, { pro, left, limit } for today. */
    get ai() {
      return ai;
    },
    get enabled() {
      return enabled;
    },
    get signedIn() {
      return !!me.signedIn;
    },
    /** Exporting as a guest: accounts are on and nobody is signed in (exports carry the mark). */
    get guest() {
      return enabled === true && !me.signedIn;
    },
    get email() {
      return me.email || '';
    },
    /** The creator profile: undefined until loaded (loadProfile), null when there is none. */
    get profile() {
      return profile;
    },
    /** Signed in with someone's access link (not as the account's owner). */
    get viaLink() {
      return !!me.viaLink;
    },
    onChange(fn) {
      listeners.add(fn);
      return () => listeners.delete(fn);
    },
    /** Set by the sign-in dialog: open it, explaining why. Resolves true once signed in. */
    requestSignIn: async () => false,
  };
  return api;
}
