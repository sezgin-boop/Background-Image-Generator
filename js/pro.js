// Hueloop Pro: the license a buyer activated in this browser, and which features need it.
// Pro turns on only after the license server confirms the key in this session, or when the
// browser holds a license token signed by that server (checked here with its public key), so
// editing the browser's storage can't fake a license. Everything still renders on the user's
// device: these checks stop casual tampering, not someone who rewrites the page's code.

import { PRO } from './config.js';
import { SCENE_PRESETS } from './presets.js';

const KEY = 'backdrop:license:v1';
const RECHECK_MS = 24 * 3600 * 1000; // ask the license server again after a day

/** Presets that are part of Pro (free users can open and edit them; exports carry a watermark). */
export const PRO_PRESETS = new Set(SCENE_PRESETS.filter((p) => (p.tags || []).some((t) => ['moodboard', 'chromatic', 'light', 'type'].includes(t))).map((p) => p.id));

/** Free images: up to 2× the canvas size, and no side longer than 4K. */
export const FREE_IMAGE_SCALE = 2;
export const FREE_IMAGE_SIDE = 3840;
/** Video resolutions (shorter side) available without Pro: everything up to 1440p. */
export const FREE_VIDEO_SHORT = [720, 1080, 1440];
/** Free videos: up to 30 fps, one loop per file, Standard or High quality. */
export const FREE_MAX_FPS = 30;
export const FREE_VIDEO_QUALITY = ['standard', 'high'];
/** Free exports (images, videos and GIFs) allowed per day and per month. */
export const FREE_EXPORTS_DAY = 5;
export const FREE_EXPORTS_MONTH = 20;

/** The Pro content a design uses, as short labels (empty for a free design). */
export function proContent(state) {
  const out = [];
  if (state.preset && PRO_PRESETS.has(state.preset)) out.push('a Pro preset');
  if (state.image?.on && state.image.asset) out.push('the image layer');
  if (state.text?.on) out.push('the text layer');
  return out;
}

function load() {
  try {
    const v = JSON.parse(localStorage.getItem(KEY) || 'null');
    return v && typeof v.key === 'string' ? v : null;
  } catch {
    return null;
  }
}

function store(v) {
  try {
    if (v) localStorage.setItem(KEY, JSON.stringify(v));
    else localStorage.removeItem(KEY);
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
  let lic = load();
  // Confirmed by the license server in this session, or by a valid signed token.
  let trusted = false;
  const listeners = new Set();
  const changed = () => listeners.forEach((fn) => fn(api));

  function isPro() {
    return !!(lic && lic.active && trusted);
  }

  function accept(key, data, source = 'device') {
    lic = {
      key,
      instanceId: data.instanceId || lic?.instanceId || '',
      active: !!data.valid,
      status: data.status || '',
      plan: data.plan || '',
      email: data.email || '',
      token: data.valid ? data.token || '' : '',
      source,
      checkedAt: Date.now(),
    };
    trusted = !!data.valid;
    store(lic);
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
   * Check the license: a signed token turns Pro on right away (and offline); the server is asked
   * again after a day, or right now when there is no valid token.
   */
  async function refresh(force = false) {
    if (!lic) return;
    if (!trusted && lic.active && (await tokenValid(lic))) {
      trusted = true;
      changed();
    }
    // A license that came with the account is renewed when the account is loaded.
    if (lic.source === 'account') return;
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
    accept(l.key, { valid: true, instanceId: l.instanceId, plan: l.plan, token: l.token, status: 'active' }, 'account');
  }

  /** Forget a license that came with an account (on sign-out, or when it was removed). */
  function dropAccountLicense() {
    if (lic?.source !== 'account') return;
    lic = null;
    trusted = false;
    store(null);
    changed();
  }

  /** Remove the license from this browser (frees the activation for another device). */
  async function deactivate() {
    if (lic?.source === 'account') {
      await api.unlinkFromAccount?.();
      dropAccountLicense();
      return;
    }
    const old = lic;
    lic = null;
    trusted = false;
    store(null);
    changed();
    if (old?.instanceId) call('deactivate', { key: old.key, instanceId: old.instanceId }).catch(() => {});
  }

  const api = {
    isPro,
    activate,
    refresh,
    deactivate,
    adopt,
    dropAccountLicense,
    /** Set by the account module while signed in: keys are linked to the account instead. */
    linkToAccount: null,
    unlinkFromAccount: null,
    get license() {
      return lic ? { ...lic } : null;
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
