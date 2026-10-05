// Layouts: your brand kit, kept in this browser and, once you sign in, with your account (so it is
// the same on every device). The newest copy wins: a kit changed on your phone shows up on your
// laptop the next time you open Layouts there.

import { addAsset, getAsset, persistAsset } from '../layers.js';
import { loadBrand, saveBrand, cleanBrand, savedBrand, hasKit, BRAND_DEFAULTS } from './doc.js';
import { brandFonts, logoInfo, logoFromFile } from './brand.js';
import { setBrandFonts } from './actions.js';

/** Has the kit anything of yours in it (details or a look)? */
const isYours = (b) => hasKit(b) || Object.keys(BRAND_DEFAULTS).some((k) => b[k] !== BRAND_DEFAULTS[k]);

export function createBrandKit({ account = null } = {}) {
  let brand = loadBrand();
  const listeners = new Set();
  const emit = (what) => listeners.forEach((fn) => fn(what, brand));
  setBrandFonts(brandFonts(brand));

  /** The logo as a picture in memory (its id, shape and brightness, for placing it). */
  let logoJob = null;
  function loadLogo() {
    const url = brand.logo;
    if (!url) {
      brand = { ...brand, logoId: '', logoAr: 1, logoLo: 0.5, logoHi: 0.5 };
      return Promise.resolve();
    }
    logoJob = (async () => {
      const id = addAsset(url);
      const a = getAsset(id);
      await a.promise;
      if (brand.logo !== url) return; // changed again meanwhile
      if (!a.ready) {
        brand = { ...brand, logoId: '' };
        return;
      }
      persistAsset(id);
      const info = logoInfo(a.img);
      brand = { ...brand, logoId: id, logoAr: info.ar, logoLo: info.lo, logoHi: info.hi };
    })();
    return logoJob;
  }
  const ready = loadLogo().then(() => emit('logo'));

  // ---- the account copy
  let pushTimer = 0;
  let status = ''; // '', 'saving', 'saved', 'error'
  function push() {
    if (!account?.signedIn) return;
    clearTimeout(pushTimer);
    pushTimer = setTimeout(async () => {
      status = 'saving';
      emit('status');
      try {
        await account.putBrandKit(savedBrand(brand));
        status = 'saved';
      } catch {
        status = 'error';
      }
      emit('status');
    }, 900);
  }
  let pulledFor = '';
  async function pull() {
    if (!account?.signedIn || pulledFor === account.email) return;
    pulledFor = account.email;
    try {
      const remote = await account.getBrandKit();
      const theirs = remote ? cleanBrand(remote) : null;
      if (theirs && isYours(theirs) && (theirs.updated > brand.updated || !isYours(brand))) {
        adopt(theirs);
        status = 'saved';
        emit('account');
      } else if (isYours(brand)) push();
      else {
        status = 'saved';
        emit('status');
      }
    } catch {
      pulledFor = '';
    }
  }
  account?.onChange(() => {
    if (account.signedIn) pull();
    else {
      pulledFor = '';
      status = '';
      emit('status');
    }
  });

  function adopt(b) {
    const logoChanged = b.logo !== brand.logo;
    brand = { ...b, logoId: logoChanged ? '' : brand.logoId, logoAr: brand.logoAr, logoLo: brand.logoLo, logoHi: brand.logoHi };
    saveBrand(brand);
    setBrandFonts(brandFonts(brand));
    if (logoChanged) loadLogo().then(() => emit('logo'));
  }

  /**
   * Change the kit. `what` says what changed ('details' for your name, handle and site; 'look'
   * for colors, fonts and what is switched on), for the app to update the right things.
   */
  function set(patch, what = 'look') {
    const prev = brand;
    const logoChanged = 'logo' in patch && patch.logo !== prev.logo;
    brand = cleanBrand({ ...savedBrand(prev), ...patch, updated: Date.now() });
    if (!logoChanged) Object.assign(brand, { logoId: prev.logoId, logoAr: prev.logoAr, logoLo: prev.logoLo, logoHi: prev.logoHi });
    const kept = saveBrand(brand);
    setBrandFonts(brandFonts(brand));
    push();
    if (logoChanged) loadLogo().then(() => emit('logo'));
    else emit(what);
    return kept;
  }

  return {
    ready,
    get: () => brand,
    set,
    /** Your logo from a picture file (resized, its blank border trimmed). */
    async setLogo(file) {
      const url = await logoFromFile(file);
      if (url.length > 400000) throw new Error('That logo is too detailed to keep: try a simpler picture (a PNG or SVG)');
      return set({ logo: url, useLogo: true }, 'logo');
    },
    removeLogo: () => set({ logo: '' }, 'logo'),
    /** Where the account copy is: '' (not signed in), 'saving', 'saved' or 'error'. */
    get status() {
      return account?.signedIn ? status : '';
    },
    onChange(fn) {
      listeners.add(fn);
      return () => listeners.delete(fn);
    },
  };
}
