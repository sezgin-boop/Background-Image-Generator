// Image and text layers. Pictures are kept as assets outside the document (so undo, autosave and
// share links stay small) and referenced by id; text is drawn into a tight bitmap that the renderer
// places, scales and rotates on the GPU. No imports: this module is also inlined into live wallpapers.

const assets = new Map(); // id → { url, img, ready, promise }
let fontsVersion = 0;
const listeners = new Set();

/** Called when an asset or a font finishes loading (the preview re-renders). */
export function onLayersChange(fn) {
  listeners.add(fn);
  return () => listeners.delete(fn);
}
const changed = () => listeners.forEach((fn) => fn());

/** Stable id for an image data URL (so the same picture is stored once). */
export function assetId(url) {
  let h = 0x811c9dc5;
  const step = Math.max(1, Math.floor(url.length / 4096));
  for (let i = 0; i < url.length; i += step) {
    h ^= url.charCodeAt(i);
    h = Math.imul(h, 0x01000193) >>> 0;
  }
  return `img-${h.toString(36)}-${url.length.toString(36)}`;
}

export function addAsset(url, id = assetId(url)) {
  if (assets.has(id)) return id;
  const img = new Image();
  const entry = { url, img, ready: false, promise: null };
  entry.promise = new Promise((resolve) => {
    img.onload = () => {
      entry.ready = true;
      changed();
      resolve(true);
    };
    img.onerror = () => resolve(false);
  });
  img.src = url;
  assets.set(id, entry);
  return id;
}

export const getAsset = (id) => assets.get(id);
export const hasAsset = (id) => assets.has(id);

export function assetUrls(ids) {
  const out = {};
  for (const id of ids) if (id && assets.has(id)) out[id] = assets.get(id).url;
  return out;
}

export function whenAssetsReady(ids) {
  return Promise.all(ids.filter((id) => assets.has(id)).map((id) => assets.get(id).promise));
}

/** Asset ids a document uses. */
export function usedAssets(state) {
  return state.image && state.image.asset ? [state.image.asset] : [];
}

// ---------------------------------------------------------------- fonts

export const FONTS = [
  { id: 'sans', label: 'Sans', css: 'ui-sans-serif, system-ui, -apple-system, "Segoe UI", Roboto, "Helvetica Neue", Arial, sans-serif' },
  { id: 'rounded', label: 'Rounded', css: 'ui-rounded, "SF Pro Rounded", "Nunito", system-ui, sans-serif' },
  { id: 'serif', label: 'Serif', css: '"Iowan Old Style", "Palatino Linotype", Georgia, serif' },
  { id: 'mono', label: 'Mono', css: 'ui-monospace, "SF Mono", "JetBrains Mono", Menlo, Consolas, monospace' },
  { id: 'grotesk', label: 'Space Grotesk', css: '"Space Grotesk", sans-serif', google: 'Space+Grotesk:wght@300..700' },
  { id: 'syne', label: 'Syne', css: '"Syne", sans-serif', google: 'Syne:wght@400..800' },
  { id: 'bebas', label: 'Bebas Neue', css: '"Bebas Neue", sans-serif', google: 'Bebas+Neue' },
  { id: 'playfair', label: 'Playfair Display', css: '"Playfair Display", serif', google: 'Playfair+Display:ital,wght@0,400..900;1,400..900' },
  { id: 'instrument', label: 'Instrument Serif', css: '"Instrument Serif", serif', google: 'Instrument+Serif:ital@0;1' },
  { id: 'unbounded', label: 'Unbounded', css: '"Unbounded", sans-serif', google: 'Unbounded:wght@300..800' },
];

const requested = new Set();

/** Stylesheet URL for the web fonts a document uses (for the live wallpaper). */
export function fontStylesheet(state) {
  const f = FONTS.find((x) => x.id === state.text?.font);
  return state.text?.on && f?.google ? `https://fonts.googleapis.com/css2?family=${f.google}&display=swap` : '';
}

function ensureFont(font, weight, italic) {
  if (!font.google || typeof document === 'undefined') return;
  const key = `${font.id}|${weight}|${italic}`;
  if (requested.has(key)) return;
  requested.add(key);
  if (!document.querySelector(`link[data-font="${font.id}"]`)) {
    const link = document.createElement('link');
    link.rel = 'stylesheet';
    link.href = `https://fonts.googleapis.com/css2?family=${font.google}&display=swap`;
    link.dataset.font = font.id;
    document.head.append(link);
  }
  const family = font.css.split(',')[0];
  document.fonts?.load(`${italic ? 'italic ' : ''}${weight} 64px ${family}`).then(() => {
    fontsVersion++;
    changed();
  }).catch(() => {});
}

// ---------------------------------------------------------------- text

const pad2 = (n) => String(n).padStart(2, '0');

/** Replace {time}, {date}, {day}, {month} and {year} with the current values. */
export function resolveText(content, now = new Date()) {
  return String(content || '')
    .replace(/\{time\}/g, `${pad2(now.getHours())}:${pad2(now.getMinutes())}`)
    .replace(/\{date\}/g, now.toLocaleDateString(undefined, { weekday: 'long', month: 'long', day: 'numeric' }))
    .replace(/\{day\}/g, now.toLocaleDateString(undefined, { weekday: 'long' }))
    .replace(/\{month\}/g, now.toLocaleDateString(undefined, { month: 'long' }))
    .replace(/\{year\}/g, String(now.getFullYear()));
}

/** True when the text layer shows the time or date (it has to be redrawn as the clock ticks). */
export function hasClock(state) {
  return !!(state.text && state.text.on && /\{(time|date|day|month|year)\}/.test(state.text.content));
}

/** Font size in pixels to draw at, in steps so small preview-size changes don't redraw the text. */
function fontPxFor(t, renderH) {
  const want = Math.max(12, (t.size || 0.1) * renderH);
  return Math.min(640, Math.max(16, Math.ceil(want / 16) * 16));
}

function textKey(t, content, fontPx) {
  return JSON.stringify([content, t.font, t.weight, t.italic, t.upper, t.spacing, t.lineHeight, t.align, t.color, t.glow, t.glowColor, fontPx, fontsVersion]);
}

/** Draw a text layer into a tight canvas. Returns { canvas, fontPx }. */
export function renderText(t, content, fontPx) {
  const font = FONTS.find((f) => f.id === t.font) || FONTS[0];
  const weight = Math.round(t.weight || 600);
  ensureFont(font, weight, !!t.italic);
  const text = t.upper ? content.toUpperCase() : content;
  const lines = text.split('\n');
  const c = document.createElement('canvas');
  let ctx = c.getContext('2d');
  const fontCss = `${t.italic ? 'italic ' : ''}${weight} ${fontPx}px ${font.css}`;
  const spacing = (t.spacing || 0) * fontPx;
  const measure = (s) => {
    ctx.font = fontCss;
    if ('letterSpacing' in ctx) ctx.letterSpacing = `${spacing}px`;
    return ctx.measureText(s).width;
  };
  const widths = lines.map(measure);
  const lineH = fontPx * (t.lineHeight || 1.1);
  const glowPx = (t.glow || 0) * fontPx * 0.5;
  const pad = Math.ceil(fontPx * 0.25 + glowPx * 2);
  const w = Math.ceil(Math.max(1, ...widths) + pad * 2);
  const h = Math.ceil(lineH * (lines.length - 1) + fontPx * 1.25 + pad * 2);
  c.width = Math.min(8192, w);
  c.height = Math.min(8192, h);
  ctx = c.getContext('2d');
  ctx.font = fontCss;
  if ('letterSpacing' in ctx) ctx.letterSpacing = `${spacing}px`;
  ctx.textBaseline = 'alphabetic';
  ctx.fillStyle = t.color || '#ffffff';
  if (glowPx > 0) {
    ctx.shadowColor = t.glowColor || t.color || '#ffffff';
    ctx.shadowBlur = glowPx;
  }
  const ascent = fontPx * 0.95;
  lines.forEach((line, i) => {
    const lw = widths[i];
    const x = t.align === 'left' ? pad : t.align === 'right' ? c.width - pad - lw : (c.width - lw) / 2;
    const y = pad + ascent + i * lineH;
    ctx.fillText(line, x, y);
    // A second pass makes the glow stronger without blurring the letters.
    if (glowPx > 0) ctx.fillText(line, x, y);
  });
  return { canvas: c, fontPx };
}

/** Make the renderer's layer textures match the document (called once per frame). */
export function syncLayers(renderer, state, renderH) {
  const im = state.image;
  const wantImg = im && im.on && im.asset ? im.asset : '';
  if (renderer.layerImage !== wantImg) {
    const a = wantImg && assets.get(wantImg);
    if (!wantImg) {
      renderer.setSprite(0, null);
      renderer.layerImage = '';
    } else if (a && a.ready) {
      renderer.setSprite(0, a.img);
      renderer.layerImage = wantImg;
    }
  }
  const t = state.text;
  if (t && t.on && t.content) {
    const content = resolveText(t.content);
    const fontPx = fontPxFor(t, renderH || 1080);
    const key = textKey(t, content, fontPx);
    if (renderer.layerText !== key) {
      const bm = renderText(t, content, fontPx);
      renderer.setSprite(1, bm.canvas, { fontPx: bm.fontPx });
      renderer.layerText = key;
    }
  } else if (renderer.layerText) {
    renderer.setSprite(1, null);
    renderer.layerText = '';
  }
}

// ---------------------------------------------------------------- persistence (IndexedDB)

const DB_NAME = 'backdrop-assets';

function db() {
  return new Promise((resolve, reject) => {
    if (typeof indexedDB === 'undefined') return reject(new Error('no IndexedDB'));
    const req = indexedDB.open(DB_NAME, 1);
    req.onupgradeneeded = () => req.result.createObjectStore('assets');
    req.onsuccess = () => resolve(req.result);
    req.onerror = () => reject(req.error);
  });
}

export async function persistAsset(id) {
  const a = assets.get(id);
  if (!a) return;
  try {
    const d = await db();
    d.transaction('assets', 'readwrite').objectStore('assets').put(a.url, id);
  } catch {
    /* storage unavailable: the picture lives until the page closes */
  }
}

export async function restoreAssets(ids) {
  const missing = ids.filter((id) => id && !assets.has(id));
  if (!missing.length) return;
  try {
    const d = await db();
    await Promise.all(missing.map((id) => new Promise((resolve) => {
      const req = d.transaction('assets').objectStore('assets').get(id);
      req.onsuccess = () => {
        if (typeof req.result === 'string') addAsset(req.result, id);
        resolve();
      };
      req.onerror = () => resolve();
    })));
  } catch {
    /* storage unavailable */
  }
}

/** A file's contents as a data URL (works where blob: URLs are not allowed). */
export function readFileAsDataUrl(file) {
  return new Promise((resolve, reject) => {
    const r = new FileReader();
    r.onload = () => resolve(r.result);
    r.onerror = () => reject(new Error('That file could not be read.'));
    r.readAsDataURL(file);
  });
}

/** Load a picked image file into an <img>. */
export async function loadImageFile(file) {
  const url = await readFileAsDataUrl(file);
  return new Promise((resolve, reject) => {
    const img = new Image();
    img.onload = () => resolve(img);
    img.onerror = () => reject(new Error('That file could not be opened as an image.'));
    img.src = url;
  });
}

/** Downscale a picked file to at most `max` px and return a data URL (PNG keeps transparency). */
export async function fileToDataUrl(file, max = 2560) {
  const img = await loadImageFile(file);
  const k = Math.min(1, max / Math.max(img.naturalWidth, img.naturalHeight));
  const c = document.createElement('canvas');
  c.width = Math.max(1, Math.round(img.naturalWidth * k));
  c.height = Math.max(1, Math.round(img.naturalHeight * k));
  c.getContext('2d').drawImage(img, 0, 0, c.width, c.height);
  const png = /png|webp|gif|svg/.test(file.type);
  return c.toDataURL(png ? 'image/png' : 'image/jpeg', 0.92);
}
