// Layouts: what you can do to a layout (add, duplicate, arrange, align, templates, pages, formats,
// backgrounds). Shared by the panels, the inspector, the menus and the keyboard.

import { clone } from '../state.js';
import { loadFont } from '../layers.js';
import { toast } from '../ui/dom.js';
import { makeElement, newPage, formatById, remapElement, contentOf, pageBg, MAX_PAGES, MAX_ELEMENTS, MAX_OBJECTS, uid } from './doc.js';
import { fitText, bounds, photoImage } from './draw.js';
import { makeTheme, bgLook, buildPage, carouselRoles, carouselById, templateById, recolor, kitTheme, TEMPLATE_FONTS } from './templates.js';
import { pagePixels, objectCount } from './bg.js';
import { isVideo, clipOf, VIDEO_LIMITS } from './media.js';
import { LayoutStore } from './store.js';
import { scaleAnim, animOf, isAnimated, keysAt, setKey, stylePage } from './anim.js';

const fontSets = new Map();
/**
 * The fonts templates use, loaded once (so text is measured with the right letters); a niche kit
 * passes its own list.
 */
export function templateFonts(fonts = TEMPLATE_FONTS) {
  const key = fonts.map((f) => f.join(':')).join(',');
  if (!fontSets.has(key)) {
    fontSets.set(key, Promise.race([
      Promise.all(fonts.map(([f, w, it]) => loadFont(f, w, it))).then(() => document.fonts?.ready),
      new Promise((r) => setTimeout(r, 2500)),
    ]));
  }
  return fontSets.get(key);
}

// The brand kit's fonts (when it is on), loaded with every template's.
let brandSet = [];
export function setBrandFonts(list = []) {
  brandSet = list;
}

/** The fonts a template or carousel needs: the templates' own, its niche kit's and your brand's. */
export const fontsFor = (t) => Promise.all([templateFonts(), t?.fonts ? templateFonts(t.fonts) : null, brandSet.length ? templateFonts(brandSet) : null]);

/** The fonts every template on a layout needs (before it is laid out again). */
const docFonts = (d) => Promise.all([templateFonts(), fontsFor(d.carousel ? carouselById(d.carousel) : null), ...d.pages.map((p) => (p.template ? fontsFor(templateById(p.template)) : null))]);

export function createActions({ store, board, getBrand }) {
  const tokens = (i) => ({ page: i + 1, pages: store.doc.pages.length, brand: getBrand() });
  const safeOf = (d) => {
    const f = formatById(d.format);
    return f.safe && f.w === d.w && f.h === d.h ? f.safe : null;
  };

  /** A template theme for page i: its size, safe areas and colors that read on its background. */
  function themeFor(i, doc = store.doc) {
    let px = null;
    try {
      px = pagePixels(doc, i);
    } catch {
      /* no pixels: fall back to the theme's defaults */
    }
    const bg = pageBg(doc, doc.pages[i]);
    const look = bgLook(bg, px?.data);
    const palette = [...new Set((bg.gradient?.stops || []).map((s) => s.color.toLowerCase()))].slice(0, 5);
    return makeTheme(doc.w, doc.h, {
      dark: look.dark, accent: look.accent, safe: safeOf(doc), seed: i * 3, brand: getBrand(), page: i + 1, pages: doc.pages.length, bgPx: px,
      collage: doc.pages[i]?.collage || null, palette,
    });
  }

  const fitAll = (doc = store.doc) => doc.pages.forEach((p, i) => p.elements.forEach((el) => el.type === 'text' && fitText(el, { ...tokens(i), pages: doc.pages.length })));

  // ---------------------------------------------------------------- elements

  function add(type, props = {}, { at = null, select = true } = {}) {
    const d = store.doc;
    const page = d.pages[store.page];
    if (page.elements.length >= MAX_ELEMENTS) {
      toast(`A page holds up to ${MAX_ELEMENTS} elements`, { error: true });
      return null;
    }
    const el = makeElement(type, props);
    if (type === 'text') fitText(el, tokens(store.page));
    const cx = at ? at.x : d.w / 2;
    const cy = at ? at.y : d.h / 2;
    if (props.x == null) el.x = Math.round(cx - el.w / 2);
    if (props.y == null) el.y = Math.round(cy - el.h / 2);
    store.update((doc) => doc.pages[store.page].elements.push(el));
    if (select) store.select([el.id]);
    return el;
  }

  function addText(style = {}) {
    const d = store.doc;
    const u = Math.min(d.w, d.h) / 1080;
    const w = Math.round(d.w * 0.72);
    return add('text', { w, text: 'Add a heading', size: 72 * u, weight: 700, color: themeFor(store.page).ink, ...style, ...(style.size ? { size: style.size * u } : {}) });
  }

  /** What a frame starts with for a picture: a video plays its first minute at most. */
  const mediaStart = (src) => (isVideo(src) ? { trimStart: 0, trimEnd: Math.min(clipOf(src)?.duration || 0, VIDEO_LIMITS.use) } : {});

  /** A photo (or video): into the selected (or given) frame, or as a new element sized to it. */
  function addPhoto(src, { at = null, into = null } = {}) {
    const target = into ? store.find(into)?.el : store.selected().length === 1 && store.selected()[0].type === 'photo' ? store.selected()[0] : null;
    if (target) {
      store.update(() => Object.assign(target, { src, fx: 0.5, fy: 0.5, zoom: 1, ...mediaStart(src) }));
      store.select([target.id]);
      return target;
    }
    const d = store.doc;
    const clip = isVideo(src) ? clipOf(src) : null;
    const img = clip ? null : photoImage(src);
    const ar = clip ? clip.w / clip.h : img ? img.naturalWidth / img.naturalHeight : 4 / 5;
    let w = d.w * 0.62;
    let hh = w / ar;
    if (hh > d.h * 0.7) {
      hh = d.h * 0.7;
      w = hh * ar;
    }
    return add('photo', { src, w: Math.round(w), h: Math.round(hh), radius: Math.round(Math.min(d.w, d.h) * 0.02), ...mediaStart(src) }, { at });
  }

  function addShape(props) {
    const d = store.doc;
    const u = Math.min(d.w, d.h) / 1080;
    const s = Math.round(360 * u);
    const kind = props.kind || 'rect';
    const size = kind === 'line' ? { w: Math.round(d.w * 0.5), h: Math.max(2, Math.round(6 * u)) } : kind === 'arrow' ? { w: Math.round(420 * u), h: Math.round(120 * u) } : { w: s, h: s };
    return add('shape', { ...size, fill: themeFor(store.page).ink, ...props });
  }

  /**
   * A 3D shape (drawn with the background, behind photos and text). The renderer has room for six
   * objects in all, the background's own included.
   */
  function addSolid(shape, props = {}) {
    const d = store.doc;
    const { own, solids } = objectCount(d, store.page);
    if (own + solids >= MAX_OBJECTS) {
      toast(own ? `This background already uses ${own} of the ${MAX_OBJECTS} objects it can show: remove a 3D shape, or pick a simpler background` : `Up to ${MAX_OBJECTS} 3D shapes on a page`, { error: true, ms: 5000 });
      return null;
    }
    const s = Math.round(Math.min(d.w, d.h) * 0.46);
    // Clear glass reads on dark backgrounds; on light ones it gets the background's accent and a
    // touch of rainbow, so it doesn't vanish.
    const T = themeFor(store.page);
    const look = T.dark ? {} : { color: T.accent, absorb: 0.9, iridescence: 0.45, rim: 1.2 };
    return add('solid', { shape, w: s, h: s, seed: 1 + Math.floor(Math.random() * 90), ...look, ...props });
  }

  function addIcon(glyph, props = {}) {
    const d = store.doc;
    const s = Math.round((Math.min(d.w, d.h) / 1080) * 120);
    return add('icon', { glyph, w: s, h: s, color: themeFor(store.page).ink, ...props });
  }

  function remove(ids = store.sel) {
    if (!ids.length) return;
    store.update((doc) => doc.pages.forEach((p) => (p.elements = p.elements.filter((el) => !ids.includes(el.id)))));
    store.select([]);
  }

  function duplicate(ids = store.sel) {
    const found = ids.map((id) => store.find(id)).filter(Boolean);
    if (!found.length) return;
    const off = Math.round(Math.min(store.doc.w, store.doc.h) * 0.025);
    const copies = LayoutStore.copies(found.map((f) => f.el), off, off);
    store.update((doc) => {
      found.forEach((f, k) => doc.pages[f.page].elements.push(copies[k]));
    });
    store.select(copies.map((c) => c.id));
  }

  let clipboard = [];
  function copy() {
    clipboard = store.selected().map((el) => clone(el));
    if (clipboard.length) toast(clipboard.length === 1 ? 'Copied' : `Copied ${clipboard.length} elements`);
  }
  function paste() {
    if (!clipboard.length) return false;
    const off = Math.round(Math.min(store.doc.w, store.doc.h) * 0.025);
    const copies = LayoutStore.copies(clipboard, off, off);
    clipboard = copies.map((c) => clone(c));
    store.update((doc) => doc.pages[store.page].elements.push(...copies));
    store.select(copies.map((c) => c.id));
    return true;
  }

  /** Move the selection up or down the stack: +1/-1 one step, 'front' or 'back'. */
  function arrange(dir) {
    const sel = new Set(store.sel);
    if (!sel.size) return;
    store.update((doc) => {
      for (const p of doc.pages) {
        const els = p.elements;
        if (!els.some((el) => sel.has(el.id))) continue;
        if (dir === 'front') p.elements = [...els.filter((el) => !sel.has(el.id)), ...els.filter((el) => sel.has(el.id))];
        else if (dir === 'back') p.elements = [...els.filter((el) => sel.has(el.id)), ...els.filter((el) => !sel.has(el.id))];
        else if (dir > 0) {
          for (let i = els.length - 2; i >= 0; i--) if (sel.has(els[i].id) && !sel.has(els[i + 1].id)) [els[i], els[i + 1]] = [els[i + 1], els[i]];
        } else {
          for (let i = 1; i < els.length; i++) if (sel.has(els[i].id) && !sel.has(els[i - 1].id)) [els[i], els[i - 1]] = [els[i - 1], els[i]];
        }
      }
    });
  }

  /** Line elements up: with one selected, on the page; with several, with each other. */
  function align(where) {
    const els = store.selected().filter((el) => !el.locked);
    if (!els.length) return;
    const d = store.doc;
    const area = els.length > 1 ? bounds(els) : { x: 0, y: 0, w: d.w, h: d.h };
    store.update(() => {
      for (const el of els) {
        const b = bounds([el]);
        if (where === 'left') el.x += area.x - b.x;
        if (where === 'center') el.x += area.x + area.w / 2 - (b.x + b.w / 2);
        if (where === 'right') el.x += area.x + area.w - (b.x + b.w);
        if (where === 'top') el.y += area.y - b.y;
        if (where === 'middle') el.y += area.y + area.h / 2 - (b.y + b.h / 2);
        if (where === 'bottom') el.y += area.y + area.h - (b.y + b.h);
      }
    });
  }

  /** Space three or more elements evenly, across ('h') or down ('v'). */
  function distribute(axis) {
    const els = store.selected().filter((el) => !el.locked);
    if (els.length < 3) return;
    const key = axis === 'h' ? 'x' : 'y';
    const size = axis === 'h' ? 'w' : 'h';
    const list = els.map((el) => ({ el, b: bounds([el]) })).sort((a, b) => a.b[key] - b.b[key]);
    const first = list[0].b;
    const last = list[list.length - 1].b;
    const total = list.reduce((s, x) => s + x.b[size], 0);
    const gap = (last[key] + last[size] - first[key] - total) / (list.length - 1);
    let pos = first[key];
    store.update(() => {
      for (const { el, b } of list) {
        el[key] += pos - b[key];
        pos += b[size] + gap;
      }
    });
  }

  function nudge(dx, dy) {
    const els = store.selected().filter((el) => !el.locked);
    if (!els.length) return;
    store.update(() => els.forEach((el) => {
      el.x += dx;
      el.y += dy;
    }));
  }

  function toggle(key) {
    const els = store.selected();
    if (!els.length) return;
    const v = !els.every((el) => el[key]);
    store.update(() => els.forEach((el) => (el[key] = v)));
  }

  // ---------------------------------------------------------------- templates

  /** Your own photos (not the samples) on these pages, in order. */
  const ownPhotos = (pages) => pages.flatMap((p) => p.elements.filter((el) => el.type === 'photo' && el.role !== 'logo' && el.src && !el.src.startsWith('sample:')).map((el) => el.src));
  /** Put your photos into a new layout's frames, first frame first, so changing templates keeps them. */
  function carryPhotos(pagesEls, srcs) {
    let k = 0;
    for (const els of pagesEls) {
      for (const el of els) {
        if (k >= srcs.length) return;
        if (el.type === 'photo' && el.role !== 'avatar' && el.role !== 'logo') Object.assign(el, { src: srcs[k], ...mediaStart(srcs[k++]) });
      }
    }
  }

  /**
   * Put a template on the current page. `bg` (a niche kit's template with its own background) goes
   * on this page, or on the whole layout when it has one page or one seamless background.
   */
  async function applyTemplate(id, { bg = null } = {}) {
    const t = templateById(id);
    if (!t) return;
    await fontsFor(t);
    const i = store.page;
    const setBg = (doc) => {
      if (doc.pages.length > 1 && !doc.seamless) doc.pages[i].bg = clone(bg);
      else {
        doc.bg = clone(bg);
        doc.pages.forEach((p) => (p.bg = null));
      }
    };
    let d = store.doc;
    if (bg) {
      d = clone(d);
      setBg(d);
    }
    const els = buildPage(themeFor(i, d), { template: id });
    carryPhotos([els], ownPhotos([store.doc.pages[i]]));
    // Your 3D shapes stay (templates don't have any).
    els.unshift(...store.doc.pages[i].elements.filter((el) => el.type === 'solid'));
    store.update((doc) => {
      if (bg) setBg(doc);
      doc.pages[i].elements = els;
      doc.pages[i].template = id;
      doc.pages[i].role = '';
      // Another collage starts from its own layout (spacing, corners and margin stay).
      if (doc.pages[i].collage) {
        delete doc.pages[i].collage.opt;
        delete doc.pages[i].collage.spare;
      }
    }, { kind: 'elements' });
    if (bg) {
      store.emit('bg');
      // On a seamless layout the background is everyone's: the other pages' text follows it too.
      if (d.seamless && d.pages.length > 1) recolorPages(d.pages.map((_, j) => j).filter((j) => j !== i));
    }
    store.select([]);
    store.commit();
    toast(`Template · ${t.name}`, { action: { label: 'Undo', run: () => store.undo() } });
  }

  /**
   * Build every page of a carousel template (n pages: a cover, content and an end page); `bg` (a
   * niche kit's) becomes the whole carousel's background.
   */
  async function applyCarousel(id, n, { bg = null } = {}) {
    const c = carouselById(id);
    if (!c) return;
    await fontsFor(c);
    const d = store.doc;
    const count = Math.max(2, Math.min(MAX_PAGES, n || (d.pages.length > 1 ? d.pages.length : c.count)));
    const roles = carouselRoles(count);
    const next = clone(d);
    next.seamless = !!c.seamless;
    next.carousel = id;
    if (bg) next.bg = clone(bg);
    next.pages = roles.map((r, i) => newPage({ role: r.role, k: r.k || 0, bg: bg ? null : d.pages[i]?.bg || null }));
    next.pages.forEach((p, i) => {
      p.elements = buildPage(themeFor(i, next), { carousel: id, role: p.role, k: p.k });
    });
    carryPhotos(next.pages.map((p) => p.elements), ownPhotos(d.pages));
    next.pages.forEach((p, i) => p.elements.unshift(...(d.pages[i]?.elements || []).filter((el) => el.type === 'solid')));
    store.replace(next, { page: 0 });
    board?.reveal(0);
    toast(`Carousel · ${c.name} · ${count} pages`, { action: { label: 'Undo', run: () => store.undo() } });
  }

  /**
   * Lay page i out again from its template (or carousel page) on doc, keeping what is in each
   * element; elements the template doesn't have keep their place (moved from a W0 × H0 page).
   * `keepText` keeps the size of text you may have changed and only moves it.
   */
  function relayoutPage(doc, i, { W0 = doc.w, H0 = doc.h, keepText = false } = {}) {
    const p = doc.pages[i];
    const fresh = p.template ? buildPage(themeFor(i, doc), { template: p.template })
      : doc.carousel && p.role ? buildPage(themeFor(i, doc), { carousel: doc.carousel, role: p.role, k: p.k }) : [];
    const byRole = new Map(fresh.map((el) => [el.role, el]));
    p.elements = p.elements.map((el) => {
      const t = el.role && byRole.get(el.role);
      if (t && t.type === el.type) {
        if (keepText && el.type === 'text') {
          const out = { ...el, x: t.x, y: t.y, w: t.w, rot: t.rot };
          fitText(out, tokens(i));
          return out;
        }
        const out = { ...contentOf(el), id: el.id, x: t.x, y: t.y, w: t.w, h: t.h, radius: t.radius, rot: t.rot };
        // Keyframes move it by page pixels: as far, for the page's new size.
        if (el.anim) out.anim = scaleAnim(el.anim, Math.min(doc.w / W0, doc.h / H0));
        if (el.type === 'text') out.size = t.size;
        // A slanted or shaped frame's outline follows the layout too.
        if (t.pts && el.shape === 'poly') {
          out.pts = t.pts;
          if (t.holes) out.holes = t.holes;
          else delete out.holes;
        }
        return out;
      }
      return W0 === doc.w && H0 === doc.h ? el : remapElement(el, W0, H0, doc.w, doc.h);
    });
  }

  // ---------------------------------------------------------------- collages

  /** Is page i a collage (a collage template, or a page of the collage carousel)? */
  const collageOf = (doc, i) => {
    const p = doc.pages[i];
    if (!p) return null;
    if (p.template) return templateById(p.template)?.cat === 'collage' ? templateById(p.template) : null;
    return doc.carousel && carouselById(doc.carousel)?.collage ? carouselById(doc.carousel) : null;
  };

  /**
   * Change the collage look of the page you are on (spacing, corners, margin: `patch`); the
   * photos are laid out again and keep their pictures. `live` while a slider is dragged.
   */
  function setCollage(patch, { live = false } = {}) {
    const i = store.page;
    if (!collageOf(store.doc, i)) return;
    store.update((doc) => {
      const p = doc.pages[i];
      p.collage = { ...(p.collage || {}), ...patch };
      relayoutPage(doc, i, { keepText: true });
    }, { kind: 'elements', commit: false, info: { live, redraw: true } });
    if (live) store.scheduleCommit();
    else {
      store.commit();
      store.emit('collage');
    }
  }

  const FRAME_ROLE = /^photo(\d*)$/;
  const frameN = (el) => {
    const m = el.role?.match(FRAME_ROLE);
    return m ? Number(m[1] || 1) : 0;
  };

  /**
   * Change the layout of the collage on the page you are on (`spec`: a library collage's layout,
   * see collage-geo.js): its frames are made again and the photos go back in, in order. Photos
   * left over when there are fewer frames are kept aside and come back when there are more again.
   */
  function setCollageLayout(spec, { live = false } = {}) {
    const i = store.page;
    const t = collageOf(store.doc, i);
    if (!t?.kit) return;
    store.update((doc) => {
      const p = doc.pages[i];
      p.collage = { ...(p.collage || {}), opt: { ...spec, of: t.id } };
      const fresh = buildPage(themeFor(i, doc), { template: p.template });
      const isFrame = (el) => el.type === 'photo' && frameN(el) > 0;
      const old = p.elements.filter(isFrame).sort((a, b) => frameN(a) - frameN(b));
      const own = (el) => el.src && !el.src.startsWith('sample:');
      const media = [...old.map((el) => Object.fromEntries(MEDIA.filter((k) => k in el).map((k) => [k, el[k]]))), ...(p.collage.spare || [])];
      const frames = fresh.filter(isFrame);
      frames.forEach((el, k) => {
        const m = media[k];
        if (m && own(m)) Object.assign(el, m);
        else if (old[k] && !own(old[k])) el.src = old[k].src || el.src;
      });
      const spare = media.slice(frames.length).filter(own).slice(0, 24);
      if (spare.length) p.collage.spare = spare;
      else delete p.collage.spare;
      // Frames keep their ids where they can (selection, keyframes); your own elements stay on top.
      frames.forEach((el, k) => {
        if (old[k]) {
          el.id = old[k].id;
          if (old[k].anim) el.anim = old[k].anim;
        }
      });
      const firstFrame = p.elements.findIndex(isFrame);
      const before = p.elements.slice(0, Math.max(0, firstFrame)).filter((el) => !isFrame(el));
      const after = p.elements.slice(Math.max(0, firstFrame)).filter((el) => !isFrame(el));
      p.elements = [...before, ...frames, ...after];
    }, { kind: 'elements', commit: false, info: { live, redraw: true } });
    if (live) store.scheduleCommit();
    else {
      store.commit();
      store.emit('collage');
    }
  }

  /** The photo frames of page i in order (your own layout's frames, not avatars). */
  const framesOf = (doc, i) => doc.pages[i].elements.filter((el) => el.type === 'photo' && el.role !== 'avatar' && el.role !== 'logo' && !el.locked);
  const MEDIA = ['src', 'fx', 'fy', 'zoom', 'flipX', 'trimStart', 'trimEnd', 'sound', 'volume'];

  /** Swap two photos between their frames (each keeps its frame). */
  function swapPhotos(aId, bId) {
    const a = store.find(aId)?.el;
    const b = store.find(bId)?.el;
    if (!a || !b || a === b) return;
    store.update(() => {
      for (const k of MEDIA) [a[k], b[k]] = [b[k], a[k]];
    });
    store.commit();
  }

  /** Shuffle the photos of the page you are on between its frames. */
  function shufflePhotos() {
    const frames = framesOf(store.doc, store.page).filter((el) => el.src);
    if (frames.length < 2) return;
    const media = frames.map((el) => Object.fromEntries(MEDIA.map((k) => [k, el[k]])));
    // A shuffle that moves every photo (rotate by a random step).
    const step = 1 + Math.floor(Math.random() * (frames.length - 1));
    store.update(() => frames.forEach((el, j) => Object.assign(el, media[(j + step) % frames.length])));
    store.commit();
  }

  /**
   * Put photos into the empty (or sample) frames, from the page you are on onwards: how several
   * photos fill a collage at once. Returns how many were placed.
   */
  function fillFrames(srcs) {
    let k = 0;
    const d = store.doc;
    const targets = [];
    for (let i = store.page; i < d.pages.length && targets.length < srcs.length; i++) {
      for (const el of framesOf(d, i)) if (!el.src || el.src.startsWith('sample:')) targets.push(el);
    }
    if (!targets.length) return 0;
    store.update(() => {
      for (const el of targets) {
        if (k >= srcs.length) break;
        const src = srcs[k++];
        Object.assign(el, { src, fx: 0.5, fy: 0.5, zoom: 1, ...mediaStart(src) });
      }
    });
    store.commit();
    return k;
  }

  // ---------------------------------------------------------------- pages

  function pageFromCarousel(doc, i, role, k) {
    const p = newPage({ role, k });
    p.elements = buildPage(themeFor(i, { ...doc, pages: [...doc.pages.slice(0, i), p, ...doc.pages.slice(i)] }), { carousel: doc.carousel, role, k });
    return p;
  }

  /** A new page after the one you are on: the carousel's next content page, the same template, or blank. */
  function addPage({ at = store.page + 1, blank = false } = {}) {
    const d = store.doc;
    if (d.pages.length >= MAX_PAGES) {
      toast(`A layout holds up to ${MAX_PAGES} pages`, { error: true });
      return;
    }
    let p;
    const cur = d.pages[store.page];
    if (!blank && d.carousel && carouselById(d.carousel)) {
      const k = d.pages.filter((x) => x.role === 'content').length + 1;
      // Content pages go before the end page.
      if (d.pages[d.pages.length - 1]?.role === 'end' && at >= d.pages.length) at = d.pages.length - 1;
      p = pageFromCarousel(d, at, 'content', k);
    } else if (!blank && cur?.template) {
      p = newPage({ template: cur.template });
      const tmp = { ...d, pages: [...d.pages.slice(0, at), p, ...d.pages.slice(at)] };
      p.elements = buildPage(themeFor(at, tmp), { template: cur.template });
    } else p = newPage();
    store.update((doc) => doc.pages.splice(at, 0, p), { kind: 'pages' });
    store.setPage(at);
    store.select([]);
    board?.reveal(at);
  }

  function duplicatePage(i = store.page) {
    const d = store.doc;
    if (d.pages.length >= MAX_PAGES) return toast(`A layout holds up to ${MAX_PAGES} pages`, { error: true });
    const src = d.pages[i];
    const copy = { ...clone(src), id: uid(), elements: src.elements.map((el) => ({ ...clone(el), id: uid() })) };
    store.update((doc) => doc.pages.splice(i + 1, 0, copy), { kind: 'pages' });
    store.setPage(i + 1);
    board?.reveal(i + 1);
  }

  function deletePage(i = store.page) {
    const d = store.doc;
    if (d.pages.length <= 1) {
      store.update((doc) => (doc.pages[0].elements = []));
      return;
    }
    store.update((doc) => doc.pages.splice(i, 1), { kind: 'pages' });
    store.page = Math.min(store.page, store.doc.pages.length - 1);
    store.select([]);
    store.emit('page');
    toast('Page deleted', { action: { label: 'Undo', run: () => store.undo() } });
  }

  function movePage(i, dir) {
    const j = i + dir;
    const d = store.doc;
    if (j < 0 || j >= d.pages.length) return;
    store.update((doc) => {
      [doc.pages[i], doc.pages[j]] = [doc.pages[j], doc.pages[i]];
    }, { kind: 'pages' });
    store.page = j;
    store.emit('page');
    board?.reveal(j);
  }

  /** Set how many pages: carousels add content pages before their end page and remove from there. */
  function setPageCount(n) {
    const d = store.doc;
    const want = Math.max(1, Math.min(MAX_PAGES, n));
    while (store.doc.pages.length < want) addPage({ at: store.doc.pages.length });
    if (store.doc.pages.length > want) {
      store.update((doc) => {
        while (doc.pages.length > want) {
          const end = doc.pages[doc.pages.length - 1]?.role === 'end';
          doc.pages.splice(end && doc.pages.length > 2 ? doc.pages.length - 2 : doc.pages.length - 1, 1);
        }
      }, { kind: 'pages' });
      store.page = Math.min(store.page, store.doc.pages.length - 1);
      store.select([]);
      store.emit('page');
    }
    void d;
  }

  // ---------------------------------------------------------------- format

  /**
   * Change the format. Pages made from a template are laid out again for the new shape (keeping
   * what you wrote, your photos and colors); everything else keeps its place and proportions.
   */
  async function setFormat(id, w, h) {
    const f = formatById(id);
    const W = Math.round(w || f.w);
    const H = Math.round(h || f.h);
    const d = store.doc;
    if (W === d.w && H === d.h && id === d.format) return;
    await docFonts(d);
    const next = clone(d);
    const W0 = d.w;
    const H0 = d.h;
    next.format = f.id;
    next.w = W;
    next.h = H;
    next.pages.forEach((p, i) => relayoutPage(next, i, { W0, H0 }));
    fitAll(next);
    store.replace(next, { page: store.page });
    toast(`${f.app === 'Custom' ? 'Custom size' : `${f.app} ${f.name.toLowerCase()}`} · ${W} × ${H}`, { action: { label: 'Undo', run: () => store.undo() } });
  }

  // ---------------------------------------------------------------- backgrounds

  /** Set a background for all pages ('all') or only the page you are on ('page'). */
  function setBackground(state, scope = 'all') {
    const only = scope === 'page' && !store.doc.seamless ? store.page : null;
    store.update((doc) => {
      if (only != null) doc.pages[only].bg = clone(state);
      else {
        doc.bg = clone(state);
        if (scope === 'all-reset') doc.pages.forEach((p) => (p.bg = null));
      }
    }, { kind: 'bg' });
    recolorPages(only == null ? null : [only]);
    store.commit();
    return { covered: coveredPage(store.doc.pages[store.page]) };
  }

  /** Does a photo cover (almost) all of a page, so a new background would not show on it? */
  function coveredPage(page) {
    const { w: W, h: H } = store.doc;
    return !!page?.elements.some((el) => el.type === 'photo' && !el.hidden && el.opacity > 0.9 && !el.rot && el.shape !== 'poly'
      && el.x <= W * 0.04 && el.y <= H * 0.04 && el.x + el.w >= W * 0.96 && el.y + el.h >= H * 0.96);
  }

  /**
   * A day on a booking page open (filled with the accent) or booked (outlined and faded): its tile
   * `day-bg<n>`, its name `day<n>` and its date `date<n>`.
   */
  function setDayOpen(n, on) {
    const i = store.page;
    const page = store.doc.pages[i];
    const kit = page.template ? templateById(page.template) : store.doc.carousel && page.role ? carouselById(store.doc.carousel) : null;
    const T = kitTheme(themeFor(i), kit);
    store.update((doc) => {
      for (const el of doc.pages[i].elements) {
        if (el.role === `day-bg${n}`) {
          Object.assign(el, on ? { fill: T.accent, stroke: 0, opacity: 1, auto: 'accent', autoStroke: '' } : { fill: 'none', stroke: 2 * T.u, strokeColor: T.ink, opacity: 0.4, auto: '', autoStroke: 'ink' });
        } else if (el.role === `day${n}` || el.role === `date${n}`) {
          Object.assign(el, on ? { color: T.onAccent, opacity: 1, auto: 'onAccent' } : { color: T.ink, opacity: 0.55, auto: 'ink' });
        }
      }
    });
    store.commit();
  }

  // ---------------------------------------------------------------- animation

  /** Change the animation of the selected elements (or those listed): { in: 'rise', inFor: 1 }… */
  function setAnim(patch, { ids = store.sel, live = false } = {}) {
    store.update((doc) => {
      for (const id of ids) {
        const el = doc.pages.flatMap((p) => p.elements).find((e) => e.id === id);
        if (!el) continue;
        el.anim = { ...animOf(el), ...patch };
        if (!isAnimated(el)) delete el.anim;
      }
    }, { commit: false, info: { live } });
    if (!live) store.commit();
  }
  /** Every element on the page comes in one way, one after another (a style of PAGE_STYLES). */
  function animatePage(styleId) {
    const i = store.page;
    store.update((doc) => stylePage(doc.pages[i], doc.w, doc.h, styleId), { commit: false });
    store.commit();
  }
  /** A keyframe at t for the selected elements, where they are then. */
  function addKeyframe(t) {
    store.update((doc) => {
      for (const id of store.sel) {
        const el = doc.pages.flatMap((p) => p.elements).find((e) => e.id === id);
        if (!el || el.type === 'solid') continue;
        el.anim = animOf(el);
        setKey(el.anim, t, keysAt(el.anim.keys, t));
      }
    }, { commit: false });
    store.commit();
  }
  /** Remove an element's keyframe (by index), or all of them. */
  function removeKeyframe(id, index = -1) {
    store.update((doc) => {
      const el = doc.pages.flatMap((p) => p.elements).find((e) => e.id === id);
      if (!el?.anim) return;
      el.anim.keys = index < 0 ? [] : el.anim.keys.filter((_, k) => k !== index);
      if (!isAnimated(el)) delete el.anim;
    }, { commit: false });
    store.commit();
  }

  /** Template colors follow the background: text stays readable on the new one. */
  function recolorPages(list = null) {
    store.update((doc) => doc.pages.forEach((p, i) => {
      // A niche kit's page keeps its kit's accent where the background has none.
      const kit = p.template ? templateById(p.template) : doc.carousel && p.role ? carouselById(doc.carousel) : null;
      if (!list || list.includes(i)) recolor(p.elements, kitTheme(themeFor(i, doc), kit));
    }), { kind: 'elements', commit: false });
  }

  /**
   * Put your brand kit on every page made from a template: each is built again in your fonts,
   * colors and logo, keeping what you wrote and your photos. Things you added yourself stay.
   * Returns how many pages changed.
   */
  async function applyBrand() {
    await docFonts(store.doc);
    await fontsFor(null);
    let n = 0;
    const next = clone(store.doc);
    next.pages.forEach((p, i) => {
      const fresh = p.template ? buildPage(themeFor(i, next), { template: p.template })
        : next.carousel && p.role ? buildPage(themeFor(i, next), { carousel: next.carousel, role: p.role, k: p.k }) : null;
      if (!fresh) return;
      n++;
      const old = new Map();
      for (const el of p.elements) if (el.role && !old.has(el.role)) old.set(el.role, el);
      const used = new Set();
      const out = fresh.map((el) => {
        const o = old.get(el.role);
        if (!o || o.type !== el.type || el.role === 'logo') return el;
        used.add(o);
        if (el.type === 'text') {
          // A kit's sample business name becomes yours ({name}); other words stay as you wrote them.
          const text = el.role === 'brand' && el.text === '{name}' ? el.text : o.text;
          const t = { ...el, id: o.id, text, anim: o.anim, hidden: o.hidden, locked: o.locked };
          if (!t.anim) delete t.anim;
          fitText(t, { ...tokens(i), pages: next.pages.length });
          return t;
        }
        if (el.type === 'photo') {
          const t = { ...el, id: o.id, hidden: o.hidden, locked: o.locked };
          for (const k of [...MEDIA, 'bright', 'contrast', 'sat', 'warmth', 'blur', 'bw', 'tint', 'tintAmount']) if (k in o) t[k] = o[k];
          if (o.anim) t.anim = o.anim;
          return t;
        }
        return { ...el, id: o.id, hidden: o.hidden, locked: o.locked, ...(o.anim ? { anim: o.anim } : {}) };
      });
      // Your own additions (and your 3D shapes) stay where they are; an old logo goes.
      const fromTpl = new Set(fresh.map((el) => el.role));
      const mine = p.elements.filter((el) => !used.has(el) && el.role !== 'logo' && (!el.role || !fromTpl.has(el.role)));
      p.elements = [...mine.filter((el) => el.type === 'solid'), ...out, ...mine.filter((el) => el.type !== 'solid')];
    });
    if (!n) return 0;
    store.replace(next, { page: store.page });
    return n;
  }

  function setSeamless(v) {
    store.update((doc) => (doc.seamless = !!v), { kind: 'pages' });
    recolorPages();
    store.commit();
  }

  return {
    themeFor, add, addText, addPhoto, addShape, addIcon, addSolid, remove, duplicate, copy, paste, arrange, align, distribute, nudge, toggle,
    applyTemplate, applyCarousel, addPage, duplicatePage, deletePage, movePage, setPageCount, setFormat, setBackground, setSeamless, recolorPages,
    fitAll, collageOf, setCollage, setCollageLayout, swapPhotos, shufflePhotos, fillFrames, setDayOpen, applyBrand,
    setAnim, animatePage, addKeyframe, removeKeyframe,
  };
}
