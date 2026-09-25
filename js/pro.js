// Hueloop Pro: the license a buyer activated in this browser, and which features need it.
// Everything renders on the user's device, so these checks keep honest people honest; they are
// not meant to stop someone who edits the page's code.

import { PRO } from './config.js';
import { SCENE_PRESETS } from './presets.js';

const KEY = 'backdrop:license:v1';
const RECHECK_MS = 24 * 3600 * 1000; // ask the license server again after a day
const GRACE_MS = 14 * 24 * 3600 * 1000; // keep Pro this long when the server can't be reached

/** Presets that are part of Pro (free users can open and edit them; exports carry a watermark). */
export const PRO_PRESETS = new Set(SCENE_PRESETS.filter((p) => (p.tags || []).some((t) => ['moodboard', 'chromatic', 'light', 'type'].includes(t))).map((p) => p.id));

/** Largest side of an image exported without Pro. */
export const FREE_IMAGE_SIDE = 1920;
/** Video resolutions (shorter side) available without Pro. */
export const FREE_VIDEO_SHORT = [720, 1080];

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
  const listeners = new Set();
  const changed = () => listeners.forEach((fn) => fn(api));

  function isPro() {
    if (!lic || !lic.active) return false;
    return Date.now() - (lic.checkedAt || 0) < GRACE_MS;
  }

  function accept(key, data) {
    lic = {
      key,
      instanceId: data.instanceId || lic?.instanceId || '',
      active: !!data.valid,
      status: data.status || '',
      plan: data.plan || '',
      email: data.email || '',
      checkedAt: Date.now(),
    };
    store(lic);
    changed();
  }

  /** Activate a license key in this browser. Resolves with the plan name, or throws. */
  async function activate(rawKey) {
    const key = String(rawKey || '').trim();
    if (!/^[A-Za-z0-9-]{8,80}$/.test(key)) throw new Error('That doesn’t look like a license key. Copy it from your receipt email.');
    const data = await call('activate', { key, name: `Hueloop on ${navigator.platform || 'web'}`.slice(0, 60) });
    if (!data.valid) throw new Error(data.error || 'This license key isn’t active.');
    accept(key, data);
    return data.plan;
  }

  /** Re-check the license now and then (subscriptions end, refunds happen). */
  async function refresh(force = false) {
    if (!lic) return;
    if (!force && Date.now() - (lic.checkedAt || 0) < RECHECK_MS) return;
    try {
      const data = await call('validate', { key: lic.key, instanceId: lic.instanceId });
      accept(lic.key, data);
    } catch (e) {
      // Offline or server trouble: keep what we know until the grace period runs out.
      if (!e.offline) throw e;
    }
  }

  /** Remove the license from this browser (frees the activation for another device). */
  async function deactivate() {
    const old = lic;
    lic = null;
    store(null);
    changed();
    if (old?.instanceId) call('deactivate', { key: old.key, instanceId: old.instanceId }).catch(() => {});
  }

  const api = {
    isPro,
    activate,
    refresh,
    deactivate,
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
