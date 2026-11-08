// Hueloop Pro: the license a buyer activated in this browser, and which features need it.
// Pro turns on only after the license server confirms the key in this session, or when the
// browser holds a license token signed by that server (checked here with its public key), so
// editing the browser's storage can't fake a license. Everything still renders on the user's
// device: these checks stop casual tampering, not someone who rewrites the page's code.

import { PRO } from './config.js';
import { SCENE_PRESETS } from './presets.js';
import { markPro } from './pro-mark.js';

// This browser's own license (a key pasted here) and the signed-in account's license are kept
// apart: signing out only drops the account's, so a key activated on this device keeps working.
const KEY = 'backdrop:license:v1';
const ACCT_KEY = 'backdrop:license:account';
const RECHECK_MS = 24 * 3600 * 1000; // ask the license server again after a day

/** Presets that are part of Pro (free users can open and edit them; exports carry a watermark). */
// Pro presets carry `pro: true` (not a category), so moving a preset to another tab never changes
// whether it is free.
export const PRO_PRESETS = new Set(SCENE_PRESETS.filter((p) => p.pro).map((p) => p.id));

/** Free images: up to 2× the canvas size, and no side longer than 4K. */
export const FREE_IMAGE_SCALE = 2;
export const FREE_IMAGE_SIDE = 3840;
/** Video resolutions (shorter side) available without Pro: 720p and 1080p. */
export const FREE_VIDEO_SHORT = [720, 1080];
/** Free videos: up to 30 fps, one loop per file, Standard or High quality. */
export const FREE_MAX_FPS = 30;
export const FREE_VIDEO_QUALITY = ['standard', 'high'];
/** Free exports (images, videos and GIFs) allowed per day and per month. */
export const FREE_EXPORTS_DAY = 3;
export const FREE_EXPORTS_MONTH = 15;
/** Layouts is free to use, with this many exports a day (a whole carousel is one); Pro: unlimited. */
export const LAYOUT_EXPORTS_DAY = 2;

/** The Pro content a design uses, as short labels (empty for a free design). */
export function proContent(state) {
  const out = [];
  if (state.preset && PRO_PRESETS.has(state.preset)) out.push('a Pro preset');
  // A preset's own picture (Flower blur's photos) is part of the preset, not your image layer.
  if (state.image?.on && state.image.asset && !/^img-pic-/.test(state.image.asset)) out.push('the image layer');
  if (state.text?.on) out.push('the text layer');
  return out;
}

function load(key) {
  try {
    const v = JSON.parse(localStorage.getItem(key) || 'null');
    return v && typeof v.key === 'string' ? v : null;
  } catch {
    return null;
  }
}

function store(key, v) {
  try {
    if (v) localStorage.setItem(key, JSON.stringify(v));
    else localStorage.removeItem(key);
  } catch {
    /* storage unavailable: Pro lasts until the page closes */
  }
}

function fromB64url(s) {
  const bin = atob(s.replace(/-/g, '+').replace(/_/g, '/') + '==='.slice((s.length + 3) % 4));
  return Uint8Array.from(bin, (c) => c.charCodeAt(0));
}

async function sha256Hex(text) {
  const d = await crypto.subtle.digest('SHA-256', new TextEncoder().encode(text));
  return [...new Uint8Array(d)].map((b) => b.toString(16).padStart(2, '0')).join('');
}

let pubKey = null;
/** True when the license carries an unexpired token, signed by our server, for this very key. */
async function tokenValid(lic) {
  try {
    if (!lic?.token || !PRO.publicKey || !crypto?.subtle) return false;
    const [body, sig] = lic.token.split('.');
    if (!body || !sig) return false;
    pubKey ||= crypto.subtle.importKey('jwk', PRO.publicKey, { name: 'ECDSA', namedCurve: 'P-256' }, false, ['verify']);
    const ok = await crypto.subtle.verify({ name: 'ECDSA', hash: 'SHA-256' }, await pubKey, fromB64url(sig), new TextEncoder().encode(body));
    if (!ok) return false;
    const p = JSON.parse(new TextDecoder().decode(fromB64url(body)));
    return p.kh === (await sha256Hex(lic.key)).slice(0, 32) && p.exp > Date.now();
  } catch {
    return false;
  }
}

async function call(action, body) {
  let res;
  try {
    res = await fetch(PRO.licenseApi, {
      method: 'POST',
      headers: { 'Content-Type': 'application/json' },
      body: JSON.stringify({ action, ...body }),
    });
  } catch {
    const e = new Error('Couldn’t reach the license server. Check your connection and try again.');
    e.offline = true;
    throw e;
  }
  let data = null;
  try {
    data = await res.json();
  } catch {
    /* not JSON */
  }
  if (!data || (res.status >= 500 && !data.error)) {
    const e = new Error('The license server isn’t available right now. Please try again later.');
    e.offline = true;
    throw e;
  }
  return data;
}

export function createPro() {
  let lic = load(KEY);
  let acct = load(ACCT_KEY);
  // Members don't see the PRO badges: hidden at once from the licenses kept here (so they don't
  // flash), then as the checked Pro status says.
  markPro();
  // An account license saved by an earlier version in this browser's slot moves to its own.
  if (lic?.source === 'account') {
    if (!acct) acct = lic;
    lic = null;
    store(KEY, null);
    store(ACCT_KEY, acct);
  }
  // Confirmed by the license server in this session, or by a valid signed token.
  let trusted = false;
  let acctTrusted = false;
  const listeners = new Set();
  const changed = () => {
    markPro(isPro());
    listeners.forEach((fn) => fn(api));
  };

  const deviceOn = () => !!(lic && lic.active && trusted);
  const accountOn = () => !!(acct && acctTrusted);
  function isPro() {
    return deviceOn() || accountOn();
  }

  function accept(key, data) {
    lic = {
      key,
      instanceId: data.instanceId || lic?.instanceId || '',
      active: !!data.valid,
      status: data.status || '',
      plan: data.plan || '',
      email: data.email || '',
      token: data.valid ? data.token || '' : '',
      source: 'device',
      checkedAt: Date.now(),
    };
    trusted = !!data.valid;
    store(KEY, lic);
    changed();
  }

  /** Activate a license key (with the account when signed in, else in this browser). Resolves with the plan name, or throws. */
  async function activate(rawKey) {
    const key = String(rawKey || '').trim();
    if (!/^[A-Za-z0-9-]{8,80}$/.test(key)) throw new Error('That doesn’t look like a license key. Copy it from your receipt email.');
    if (api.linkToAccount) return api.linkToAccount(key);
    const data = await call('activate', { key, name: `Hueloop on ${navigator.platform || 'web'}`.slice(0, 60) });
    if (!data.valid) throw new Error(data.error || 'This license key isn’t active.');
    accept(key, data);
    return data.plan;
  }

  /**
   * Check the licenses: a signed token turns Pro on right away (and offline); this browser's key is
   * asked about again after a day, or right now when there is no valid token. The account's license
   * is renewed whenever the account is loaded.
   */
  async function refresh(force = false) {
    if (acct && !acctTrusted && (await tokenValid(acct))) {
      acctTrusted = true;
      changed();
    }
    if (!lic) return;
    if (!trusted && lic.active && (await tokenValid(lic))) {
      trusted = true;
      changed();
    }
    if (!force && trusted && Date.now() - (lic.checkedAt || 0) < RECHECK_MS) return;
    try {
      const data = await call('validate', { key: lic.key, instanceId: lic.instanceId });
      accept(lic.key, data);
    } catch (e) {
      // Offline or server trouble: a signed token keeps Pro on until it expires.
      if (!e.offline) throw e;
    }
  }

  /** Use the license kept with the signed-in account (the server has just confirmed it). */
  function adopt(l) {
    if (!l?.key) return;
    acct = { key: l.key, instanceId: l.instanceId || 'account', active: true, status: 'active', plan: l.plan || '', email: '', token: l.token || '', source: 'account', checkedAt: Date.now() };
    acctTrusted = true;
    store(ACCT_KEY, acct);
    changed();
  }

  /** Forget the account's license (on sign-out, or when the account has none). This browser's own key stays. */
  function dropAccountLicense() {
    if (!acct) return;
    acct = null;
    acctTrusted = false;
    store(ACCT_KEY, null);
    changed();
  }

  /** Remove Pro: from the account when it comes from there, else from this browser (freeing its activation). */
  async function deactivate() {
    if (accountOn()) {
      await api.unlinkFromAccount?.();
      dropAccountLicense();
      return;
    }
    const old = lic;
    lic = null;
    trusted = false;
    store(KEY, null);
    changed();
    if (old?.instanceId) call('deactivate', { key: old.key, instanceId: old.instanceId }).catch(() => {});
  }

  const api = {
    isPro,
    activate,
    // Once checked, the badges follow what the check found (a stale license shows them again).
    refresh: (force) => refresh(force).finally(() => markPro(isPro())),
    deactivate,
    adopt,
    dropAccountLicense,
    /** Set by the account module while signed in: keys are linked to the account instead. */
    linkToAccount: null,
    unlinkFromAccount: null,
    /** The license in use: the account's when signed in with one, else this browser's. */
    get license() {
      if (accountOn()) return { ...acct };
      return lic ? { ...lic } : null;
    },
    /** This browser's own confirmed key (so signing in can add it to the account), or ''. */
    get deviceKey() {
      return deviceOn() ? lic.key : '';
    },
    onChange(fn) {
      listeners.add(fn);
      return () => listeners.delete(fn);
    },
    /** Set by the upgrade dialog: open it, explaining what needs Pro. */
    upgrade: () => {},
  };
  return api;
}
