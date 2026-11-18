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

// A preset's own picture (the Flower blur photos): its asset id is img-pic-<name> and the picture is
// the site's /pictures/<name>.webp, loaded the first time it's needed, so a design using it stays
// small and works anywhere on the site without being stored.
const PRESET_PICTURE = /^img-pic-([a-z0-9-]+)$/;
// Part of each picture's address. Raise it when a picture is replaced, or to get past a wrong answer
// a CDN edge kept for an address (a file asked for a moment before its deploy went live).
const PICTURE_VERSION = 2;
export const isPresetPicture = (id) => PRESET_PICTURE.test(id || '');
export const presetPictureUrl = (id) => {
  const m = PRESET_PICTURE.exec(id || '');
  return m ? `/pictures/${m[1]}.webp?v=${PICTURE_VERSION}` : '';
};
/** Starts loading a preset's picture the first time it's asked for. */
function ensureAsset(id) {
  if (id && !assets.has(id) && isPresetPicture(id) && typeof Image !== 'undefined') addAsset(presetPictureUrl(id), id);
}

export const getAsset = (id) => {
  ensureAsset(id);
  return assets.get(id);
};
export const hasAsset = (id) => assets.has(id);

export function assetUrls(ids) {
  const out = {};
  for (const id of ids) {
    ensureAsset(id);
    if (id && assets.has(id)) out[id] = assets.get(id).url;
  }
  return out;
}

export function whenAssetsReady(ids) {
  ids.forEach(ensureAsset);
  return Promise.all(ids.filter((id) => assets.has(id)).map((id) => assets.get(id).promise));
}

/** Your pictures that cast shadows (their asset ids). */
export function shadowPictures(state) {
  const items = state.shadows && state.shadows.on && Array.isArray(state.shadows.items) ? state.shadows.items : [];
  return items.filter((it) => it && it.type === 'picture' && it.asset && it.on !== false).map((it) => it.asset);
}

/** Asset ids a document uses. */
export function usedAssets(state) {
  const ids = state.image && state.image.asset ? [state.image.asset] : [];
  for (const id of shadowPictures(state)) if (!ids.includes(id)) ids.push(id);
  return ids;
}

// ---------------------------------------------------------------- fonts

/**
 * Fonts for text. `google` is the Google Fonts family spec (loaded when first used); `cat` groups
 * them in font pickers (sans, serif, display, script, mono); `weights` are the weights it has.
 */
export const FONTS = [
  { id: 'sans', label: 'Sans', css: 'ui-sans-serif, system-ui, -apple-system, "Segoe UI", Roboto, "Helvetica Neue", Arial, sans-serif', cat: 'sans', weights: [100, 200, 300, 400, 500, 600, 700, 800, 900] },
  { id: 'rounded', label: 'Rounded', css: 'ui-rounded, "SF Pro Rounded", "Nunito", system-ui, sans-serif', cat: 'sans', weights: [100, 200, 300, 400, 500, 600, 700, 800, 900] },
  { id: 'serif', label: 'Serif', css: '"Iowan Old Style", "Palatino Linotype", Georgia, serif', cat: 'serif', weights: [100, 200, 300, 400, 500, 600, 700, 800, 900] },
  { id: 'mono', label: 'Mono', css: 'ui-monospace, "SF Mono", "JetBrains Mono", Menlo, Consolas, monospace', cat: 'mono', weights: [100, 200, 300, 400, 500, 600, 700, 800, 900] },
  { id: 'grotesk', label: 'Space Grotesk', css: '"Space Grotesk", sans-serif', google: 'Space+Grotesk:wght@300..700', cat: 'sans', weights: [300, 400, 500, 600, 700] },
  { id: 'syne', label: 'Syne', css: '"Syne", sans-serif', google: 'Syne:wght@400..800', cat: 'display', weights: [400, 500, 600, 700, 800] },
  { id: 'bebas', label: 'Bebas Neue', css: '"Bebas Neue", sans-serif', google: 'Bebas+Neue', cat: 'display', weights: [400] },
  { id: 'playfair', label: 'Playfair Display', css: '"Playfair Display", serif', google: 'Playfair+Display:ital,wght@0,400..900;1,400..900', cat: 'serif', weights: [400, 500, 600, 700, 800, 900] },
  { id: 'instrument', label: 'Instrument Serif', css: '"Instrument Serif", serif', google: 'Instrument+Serif:ital@0;1', cat: 'serif', weights: [400] },
  { id: 'unbounded', label: 'Unbounded', css: '"Unbounded", sans-serif', google: 'Unbounded:wght@300..800', cat: 'display', weights: [300, 400, 500, 600, 700, 800] },
  { id: 'inter', label: 'Inter', css: '"Inter", ui-sans-serif, system-ui, sans-serif', google: 'Inter:ital,wght@0,300..900;1,300..900', cat: 'sans', weights: [300, 400, 500, 600, 700, 800, 900] },
  { id: 'poppins', label: 'Poppins', css: '"Poppins", sans-serif', google: 'Poppins:ital,wght@0,300;0,400;0,500;0,600;0,700;0,800;0,900;1,400;1,600;1,800', cat: 'sans', weights: [300, 400, 500, 600, 700, 800, 900] },
  { id: 'montserrat', label: 'Montserrat', css: '"Montserrat", sans-serif', google: 'Montserrat:ital,wght@0,300..900;1,300..900', cat: 'sans', weights: [300, 400, 500, 600, 700, 800, 900] },
  { id: 'dmserif', label: 'DM Serif Display', css: '"DM Serif Display", serif', google: 'DM+Serif+Display:ital@0;1', cat: 'serif', weights: [400] },
  { id: 'fraunces', label: 'Fraunces', css: '"Fraunces", serif', google: 'Fraunces:ital,opsz,wght@0,9..144,300..900;1,9..144,300..900', cat: 'serif', weights: [300, 400, 500, 600, 700, 800, 900] },
  { id: 'archivo', label: 'Archivo Black', css: '"Archivo Black", sans-serif', google: 'Archivo+Black', cat: 'display', weights: [400] },
  { id: 'anton', label: 'Anton', css: '"Anton", sans-serif', google: 'Anton', cat: 'display', weights: [400] },
  { id: 'caveat', label: 'Caveat', css: '"Caveat", cursive', google: 'Caveat:wght@400..700', cat: 'script', weights: [400, 500, 600, 700] },
  { id: 'roboto', label: 'Roboto', css: '"Roboto", sans-serif', google: 'Roboto:ital,wght@0,100..900;1,100..900', cat: 'sans', weights: [100, 200, 300, 400, 500, 600, 700, 800, 900] },
  { id: 'opensans', label: 'Open Sans', css: '"Open Sans", sans-serif', google: 'Open+Sans:ital,wght@0,300..800;1,300..800', cat: 'sans', weights: [300, 400, 500, 600, 700, 800] },
  { id: 'lato', label: 'Lato', css: '"Lato", sans-serif', google: 'Lato:ital,wght@0,300;0,400;0,700;0,900;1,400;1,700', cat: 'sans', weights: [300, 400, 700, 900] },
  { id: 'raleway', label: 'Raleway', css: '"Raleway", sans-serif', google: 'Raleway:ital,wght@0,100..900;1,100..900', cat: 'sans', weights: [100, 200, 300, 400, 500, 600, 700, 800, 900] },
  { id: 'nunito', label: 'Nunito', css: '"Nunito", sans-serif', google: 'Nunito:ital,wght@0,200..1000;1,200..1000', cat: 'sans', weights: [200, 300, 400, 500, 600, 700, 800, 900] },
  { id: 'worksans', label: 'Work Sans', css: '"Work Sans", sans-serif', google: 'Work+Sans:ital,wght@0,100..900;1,100..900', cat: 'sans', weights: [100, 200, 300, 400, 500, 600, 700, 800, 900] },
  { id: 'dmsans', label: 'DM Sans', css: '"DM Sans", sans-serif', google: 'DM+Sans:ital,wght@0,100..1000;1,100..1000', cat: 'sans', weights: [100, 200, 300, 400, 500, 600, 700, 800, 900] },
  { id: 'manrope', label: 'Manrope', css: '"Manrope", sans-serif', google: 'Manrope:wght@200..800', cat: 'sans', weights: [200, 300, 400, 500, 600, 700, 800] },
  { id: 'jakarta', label: 'Plus Jakarta Sans', css: '"Plus Jakarta Sans", sans-serif', google: 'Plus+Jakarta+Sans:ital,wght@0,200..800;1,200..800', cat: 'sans', weights: [200, 300, 400, 500, 600, 700, 800] },
  { id: 'outfit', label: 'Outfit', css: '"Outfit", sans-serif', google: 'Outfit:wght@100..900', cat: 'sans', weights: [100, 200, 300, 400, 500, 600, 700, 800, 900] },
  { id: 'sora', label: 'Sora', css: '"Sora", sans-serif', google: 'Sora:wght@100..800', cat: 'sans', weights: [100, 200, 300, 400, 500, 600, 700, 800] },
  { id: 'figtree', label: 'Figtree', css: '"Figtree", sans-serif', google: 'Figtree:ital,wght@0,300..900;1,300..900', cat: 'sans', weights: [300, 400, 500, 600, 700, 800, 900] },
  { id: 'rubik', label: 'Rubik', css: '"Rubik", sans-serif', google: 'Rubik:ital,wght@0,300..900;1,300..900', cat: 'sans', weights: [300, 400, 500, 600, 700, 800, 900] },
  { id: 'josefin', label: 'Josefin Sans', css: '"Josefin Sans", sans-serif', google: 'Josefin+Sans:ital,wght@0,100..700;1,100..700', cat: 'sans', weights: [100, 200, 300, 400, 500, 600, 700] },
  { id: 'quicksand', label: 'Quicksand', css: '"Quicksand", sans-serif', google: 'Quicksand:wght@300..700', cat: 'sans', weights: [300, 400, 500, 600, 700] },
  { id: 'urbanist', label: 'Urbanist', css: '"Urbanist", sans-serif', google: 'Urbanist:ital,wght@0,100..900;1,100..900', cat: 'sans', weights: [100, 200, 300, 400, 500, 600, 700, 800, 900] },
  { id: 'lexend', label: 'Lexend', css: '"Lexend", sans-serif', google: 'Lexend:wght@100..900', cat: 'sans', weights: [100, 200, 300, 400, 500, 600, 700, 800, 900] },
  { id: 'mulish', label: 'Mulish', css: '"Mulish", sans-serif', google: 'Mulish:ital,wght@0,200..1000;1,200..1000', cat: 'sans', weights: [200, 300, 400, 500, 600, 700, 800, 900] },
  { id: 'archivo2', label: 'Archivo', css: '"Archivo", sans-serif', google: 'Archivo:ital,wght@0,100..900;1,100..900', cat: 'sans', weights: [100, 200, 300, 400, 500, 600, 700, 800, 900] },
  { id: 'barlow', label: 'Barlow', css: '"Barlow", sans-serif', google: 'Barlow:ital,wght@0,300;0,400;0,500;0,600;0,700;0,800;0,900;1,400;1,700', cat: 'sans', weights: [300, 400, 500, 600, 700, 800, 900] },
  { id: 'lora', label: 'Lora', css: '"Lora", serif', google: 'Lora:ital,wght@0,400..700;1,400..700', cat: 'serif', weights: [400, 500, 600, 700] },
  { id: 'merriweather', label: 'Merriweather', css: '"Merriweather", serif', google: 'Merriweather:ital,wght@0,300..900;1,300..900', cat: 'serif', weights: [300, 400, 500, 600, 700, 800, 900] },
  { id: 'cormorant', label: 'Cormorant Garamond', css: '"Cormorant Garamond", serif', google: 'Cormorant+Garamond:ital,wght@0,300..700;1,300..700', cat: 'serif', weights: [300, 400, 500, 600, 700] },
  { id: 'garamond', label: 'EB Garamond', css: '"EB Garamond", serif', google: 'EB+Garamond:ital,wght@0,400..800;1,400..800', cat: 'serif', weights: [400, 500, 600, 700, 800] },
  { id: 'baskerville', label: 'Libre Baskerville', css: '"Libre Baskerville", serif', google: 'Libre+Baskerville:ital,wght@0,400;0,700;1,400', cat: 'serif', weights: [400, 700] },
  { id: 'crimson', label: 'Crimson Pro', css: '"Crimson Pro", serif', google: 'Crimson+Pro:ital,wght@0,200..900;1,200..900', cat: 'serif', weights: [200, 300, 400, 500, 600, 700, 800, 900] },
  { id: 'bodoni', label: 'Bodoni Moda', css: '"Bodoni Moda", serif', google: 'Bodoni+Moda:ital,wght@0,400..900;1,400..900', cat: 'serif', weights: [400, 500, 600, 700, 800, 900] },
  { id: 'newsreader', label: 'Newsreader', css: '"Newsreader", serif', google: 'Newsreader:ital,wght@0,200..800;1,200..800', cat: 'serif', weights: [200, 300, 400, 500, 600, 700, 800] },
  { id: 'prata', label: 'Prata', css: '"Prata", serif', google: 'Prata', cat: 'serif', weights: [400] },
  { id: 'cinzel', label: 'Cinzel', css: '"Cinzel", serif', google: 'Cinzel:wght@400..900', cat: 'serif', weights: [400, 500, 600, 700, 800, 900] },
  { id: 'youngserif', label: 'Young Serif', css: '"Young Serif", serif', google: 'Young+Serif', cat: 'serif', weights: [400] },
  { id: 'gloock', label: 'Gloock', css: '"Gloock", serif', google: 'Gloock', cat: 'serif', weights: [400] },
  { id: 'abril', label: 'Abril Fatface', css: '"Abril Fatface", sans-serif', google: 'Abril+Fatface', cat: 'display', weights: [400] },
  { id: 'oswald', label: 'Oswald', css: '"Oswald", sans-serif', google: 'Oswald:wght@200..700', cat: 'display', weights: [200, 300, 400, 500, 600, 700] },
  { id: 'bricolage', label: 'Bricolage Grotesque', css: '"Bricolage Grotesque", sans-serif', google: 'Bricolage+Grotesque:wght@200..800', cat: 'display', weights: [200, 300, 400, 500, 600, 700, 800] },
  { id: 'alfaslab', label: 'Alfa Slab One', css: '"Alfa Slab One", sans-serif', google: 'Alfa+Slab+One', cat: 'display', weights: [400] },
  { id: 'righteous', label: 'Righteous', css: '"Righteous", sans-serif', google: 'Righteous', cat: 'display', weights: [400] },
  { id: 'bungee', label: 'Bungee', css: '"Bungee", sans-serif', google: 'Bungee', cat: 'display', weights: [400] },
  { id: 'lilita', label: 'Lilita One', css: '"Lilita One", sans-serif', google: 'Lilita+One', cat: 'display', weights: [400] },
  { id: 'titan', label: 'Titan One', css: '"Titan One", sans-serif', google: 'Titan+One', cat: 'display', weights: [400] },
  { id: 'luckiest', label: 'Luckiest Guy', css: '"Luckiest Guy", sans-serif', google: 'Luckiest+Guy', cat: 'display', weights: [400] },
  { id: 'bangers', label: 'Bangers', css: '"Bangers", sans-serif', google: 'Bangers', cat: 'display', weights: [400] },
  { id: 'dela', label: 'Dela Gothic One', css: '"Dela Gothic One", sans-serif', google: 'Dela+Gothic+One', cat: 'display', weights: [400] },
  { id: 'staatliches', label: 'Staatliches', css: '"Staatliches", sans-serif', google: 'Staatliches', cat: 'display', weights: [400] },
  { id: 'russo', label: 'Russo One', css: '"Russo One", sans-serif', google: 'Russo+One', cat: 'display', weights: [400] },
  { id: 'rubikmono', label: 'Rubik Mono One', css: '"Rubik Mono One", sans-serif', google: 'Rubik+Mono+One', cat: 'display', weights: [400] },
  { id: 'shrikhand', label: 'Shrikhand', css: '"Shrikhand", sans-serif', google: 'Shrikhand', cat: 'display', weights: [400] },
  { id: 'fredoka', label: 'Fredoka', css: '"Fredoka", sans-serif', google: 'Fredoka:wght@300..700', cat: 'display', weights: [300, 400, 500, 600, 700] },
  { id: 'baloo', label: 'Baloo 2', css: '"Baloo 2", sans-serif', google: 'Baloo+2:wght@400..800', cat: 'display', weights: [400, 500, 600, 700, 800] },
  { id: 'teko', label: 'Teko', css: '"Teko", sans-serif', google: 'Teko:wght@300..700', cat: 'display', weights: [300, 400, 500, 600, 700] },
  { id: 'passion', label: 'Passion One', css: '"Passion One", sans-serif', google: 'Passion+One:wght@400;700;900', cat: 'display', weights: [400, 700, 900] },
  { id: 'paytone', label: 'Paytone One', css: '"Paytone One", sans-serif', google: 'Paytone+One', cat: 'display', weights: [400] },
  { id: 'orbitron', label: 'Orbitron', css: '"Orbitron", sans-serif', google: 'Orbitron:wght@400..900', cat: 'display', weights: [400, 500, 600, 700, 800, 900] },
  { id: 'monoton', label: 'Monoton', css: '"Monoton", sans-serif', google: 'Monoton', cat: 'display', weights: [400] },
  { id: 'audiowide', label: 'Audiowide', css: '"Audiowide", sans-serif', google: 'Audiowide', cat: 'display', weights: [400] },
  { id: 'pressstart', label: 'Press Start 2P', css: '"Press Start 2P", sans-serif', google: 'Press+Start+2P', cat: 'display', weights: [400] },
  { id: 'dancing', label: 'Dancing Script', css: '"Dancing Script", cursive', google: 'Dancing+Script:wght@400..700', cat: 'script', weights: [400, 500, 600, 700] },
  { id: 'pacifico', label: 'Pacifico', css: '"Pacifico", cursive', google: 'Pacifico', cat: 'script', weights: [400] },
  { id: 'greatvibes', label: 'Great Vibes', css: '"Great Vibes", cursive', google: 'Great+Vibes', cat: 'script', weights: [400] },
  { id: 'lobster', label: 'Lobster', css: '"Lobster", cursive', google: 'Lobster', cat: 'script', weights: [400] },
  { id: 'satisfy', label: 'Satisfy', css: '"Satisfy", cursive', google: 'Satisfy', cat: 'script', weights: [400] },
  { id: 'sacramento', label: 'Sacramento', css: '"Sacramento", cursive', google: 'Sacramento', cat: 'script', weights: [400] },
  { id: 'allura', label: 'Allura', css: '"Allura", cursive', google: 'Allura', cat: 'script', weights: [400] },
  { id: 'kaushan', label: 'Kaushan Script', css: '"Kaushan Script", cursive', google: 'Kaushan+Script', cat: 'script', weights: [400] },
  { id: 'marker', label: 'Permanent Marker', css: '"Permanent Marker", cursive', google: 'Permanent+Marker', cat: 'script', weights: [400] },
  { id: 'shadows', label: 'Shadows Into Light', css: '"Shadows Into Light", cursive', google: 'Shadows+Into+Light', cat: 'script', weights: [400] },
  { id: 'indie', label: 'Indie Flower', css: '"Indie Flower", cursive', google: 'Indie+Flower', cat: 'script', weights: [400] },
  { id: 'amatic', label: 'Amatic SC', css: '"Amatic SC", cursive', google: 'Amatic+SC:wght@400;700', cat: 'script', weights: [400, 700] },
  { id: 'homemade', label: 'Homemade Apple', css: '"Homemade Apple", cursive', google: 'Homemade+Apple', cat: 'script', weights: [400] },
  { id: 'yellowtail', label: 'Yellowtail', css: '"Yellowtail", cursive', google: 'Yellowtail', cat: 'script', weights: [400] },
  { id: 'parisienne', label: 'Parisienne', css: '"Parisienne", cursive', google: 'Parisienne', cat: 'script', weights: [400] },
  { id: 'patrick', label: 'Patrick Hand', css: '"Patrick Hand", cursive', google: 'Patrick+Hand', cat: 'script', weights: [400] },
  { id: 'gochi', label: 'Gochi Hand', css: '"Gochi Hand", cursive', google: 'Gochi+Hand', cat: 'script', weights: [400] },
  { id: 'alexbrush', label: 'Alex Brush', css: '"Alex Brush", cursive', google: 'Alex+Brush', cat: 'script', weights: [400] },
  { id: 'rocksalt', label: 'Rock Salt', css: '"Rock Salt", cursive', google: 'Rock+Salt', cat: 'script', weights: [400] },
  { id: 'delafield', label: 'Mrs Saint Delafield', css: '"Mrs Saint Delafield", cursive', google: 'Mrs+Saint+Delafield', cat: 'script', weights: [400] },
  { id: 'jetbrains', label: 'JetBrains Mono', css: '"JetBrains Mono", monospace', google: 'JetBrains+Mono:ital,wght@0,100..800;1,100..800', cat: 'mono', weights: [100, 200, 300, 400, 500, 600, 700, 800] },
  { id: 'spacemono', label: 'Space Mono', css: '"Space Mono", monospace', google: 'Space+Mono:ital,wght@0,400;0,700;1,400;1,700', cat: 'mono', weights: [400, 700] },
  { id: 'plexmono', label: 'IBM Plex Mono', css: '"IBM Plex Mono", monospace', google: 'IBM+Plex+Mono:ital,wght@0,300;0,400;0,500;0,600;0,700;1,400', cat: 'mono', weights: [300, 400, 500, 600, 700] },
  { id: 'dmmono', label: 'DM Mono', css: '"DM Mono", monospace', google: 'DM+Mono:wght@300;400;500', cat: 'mono', weights: [300, 400, 500] },
  { id: 'courier', label: 'Courier Prime', css: '"Courier Prime", monospace', google: 'Courier+Prime:ital,wght@0,400;0,700;1,400;1,700', cat: 'mono', weights: [400, 700] },
];

/** Font groups, in the order pickers show them. */
export const FONT_CATS = [['sans', 'Sans serif'], ['serif', 'Serif'], ['display', 'Display'], ['script', 'Handwritten'], ['mono', 'Mono']];

/** Stylesheet URL for the web fonts a document uses (for the live wallpaper). */
export function fontStylesheet(state) {
  const f = FONTS.find((x) => x.id === state.text?.font);
  return state.text?.on && f?.google ? `https://fonts.googleapis.com/css2?family=${f.google}&display=swap` : '';
}

const sheets = new Map(); // font id -> promise of its stylesheet
const loading = new Map(); // font|weight|italic -> promise of the font

/** The web font's stylesheet, added once; resolves when it has loaded (or failed). */
function fontSheet(font) {
  if (!sheets.has(font.id)) {
    sheets.set(font.id, new Promise((resolve) => {
      const found = document.querySelector(`link[data-font="${font.id}"]`);
      const link = found || document.createElement('link');
      link.addEventListener('load', resolve, { once: true });
      link.addEventListener('error', resolve, { once: true });
      if (!found) {
        link.rel = 'stylesheet';
        link.href = `https://fonts.googleapis.com/css2?family=${font.google}&display=swap`;
        link.dataset.font = font.id;
        document.head.append(link);
      } else if (link.sheet) resolve();
    }));
  }
  return sheets.get(font.id);
}

/** Load a web font; text is redrawn once it arrives. Resolves when it can be drawn. */
function ensureFont(font, weight, italic) {
  if (!font.google || typeof document === 'undefined') return Promise.resolve();
  const key = `${font.id}|${weight}|${italic}`;
  if (!loading.has(key)) {
    const family = font.css.split(',')[0];
    // Only ask for the font once its stylesheet is in: before that the browser doesn't know it.
    loading.set(key, fontSheet(font)
      .then(() => document.fonts?.load(`${italic ? 'italic ' : ''}${weight} 64px ${family}`))
      .then(() => {
        fontsVersion++;
        changed();
      })
      .catch(() => {}));
  }
  return loading.get(key);
}

/** Load one of FONTS (by id) at a weight; listeners hear about it once it can be drawn. */
export function loadFont(id, weight = 400, italic = false) {
  const font = FONTS.find((f) => f.id === id);
  return font ? ensureFont(font, Math.round(weight), !!italic) : Promise.resolve();
}

/** Resolves when every web font a design's text uses has loaded (for thumbnails and exports). */
export function fontsReady(state) {
  const t = state.text;
  // A preset's own picture is waited for too, so thumbnails and exports have it.
  const pic = state.image && state.image.on && isPresetPicture(state.image.asset) ? whenAssetsReady([state.image.asset]) : null;
  if (!t?.on || typeof document === 'undefined') return pic ? pic.then(() => {}) : Promise.resolve();
  return Promise.all([pic, ...[t, ...(t.blocks || [])].map((b) => {
    const font = FONTS.find((f) => f.id === b.font);
    return font?.google ? ensureFont(font, Math.round(b.weight || 600), !!b.italic) : null;
  })]).then(() => {});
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
  const t = state.text;
  const clock = (s) => /\{(time|date|day|month|year)\}/.test(s || '');
  return !!(t && t.on && (clock(t.content) || (t.blocks || []).some((b) => clock(b.content))));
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

/**
 * Draw one piece of text onto a full-canvas 2D context (W x H). Text blocks are placed by their
 * aligned edge (x) and middle (y); the main text (`centered`) by its middle, as the text layer is.
 */
function drawTextBlock(ctx, b, W, H, centered = false) {
  const content = resolveText(b.content);
  if (!content) return;
  const font = FONTS.find((f) => f.id === b.font) || FONTS[0];
  const weight = Math.round(b.weight || 600);
  ensureFont(font, weight, !!b.italic);
  const px = Math.max(1, (b.size || 0.05) * H);
  const lines = (b.upper ? content.toUpperCase() : content).split('\n');
  ctx.save();
  ctx.font = `${b.italic ? 'italic ' : ''}${weight} ${px}px ${font.css}`;
  if ('letterSpacing' in ctx) ctx.letterSpacing = `${(b.spacing || 0) * px}px`;
  const widths = lines.map((l) => ctx.measureText(l).width);
  const maxW = Math.max(...widths);
  const lineH = px * (b.lineHeight || 1.1);
  const blockH = lineH * (lines.length - 1) + px * 1.2;
  const ax = (b.x ?? 0.5) * W;
  const ay = (b.y ?? 0.5) * H;
  const left = centered || b.align === 'center' || !b.align ? ax - maxW / 2 : b.align === 'right' ? ax - maxW : ax;
  const top = ay - blockH / 2;
  ctx.translate(ax, ay);
  ctx.rotate(((b.rotation || 0) * Math.PI) / 180);
  ctx.translate(-ax, -ay);
  ctx.globalAlpha = b.opacity ?? 1;
  if (b.pill) {
    const padX = px * 0.55;
    const padY = px * 0.32;
    const w = maxW + padX * 2;
    const hh = blockH + padY * 2;
    const r = Math.min(hh / 2, px * 0.7);
    const x0 = left - padX;
    const y0 = top - padY;
    ctx.fillStyle = b.bg || '#111111';
    ctx.beginPath();
    ctx.moveTo(x0 + r, y0);
    ctx.arcTo(x0 + w, y0, x0 + w, y0 + hh, r);
    ctx.arcTo(x0 + w, y0 + hh, x0, y0 + hh, r);
    ctx.arcTo(x0, y0 + hh, x0, y0, r);
    ctx.arcTo(x0, y0, x0 + w, y0, r);
    ctx.fill();
  }
  ctx.fillStyle = b.color || '#ffffff';
  const glow = (b.glow || 0) * px * 0.5;
  if (glow > 0) {
    ctx.shadowColor = b.glowColor || b.color || '#ffffff';
    ctx.shadowBlur = glow;
  }
  lines.forEach((line, i) => {
    const lw = widths[i];
    const x = b.align === 'left' ? left : b.align === 'right' ? left + maxW - lw : left + (maxW - lw) / 2;
    const y = top + px * 0.93 + i * lineH;
    ctx.fillText(line, x, y);
    if (glow > 0) ctx.fillText(line, x, y);
  });
  ctx.restore();
}

/** The main text and every text block, drawn over the whole canvas. */
export function renderTextPage(t, W, H) {
  const c = document.createElement('canvas');
  c.width = W;
  c.height = H;
  const ctx = c.getContext('2d');
  ctx.textBaseline = 'alphabetic';
  if (t.content) drawTextBlock(ctx, t, W, H, true);
  (t.blocks || []).forEach((b) => drawTextBlock(ctx, b, W, H));
  return c;
}

/** Make the renderer's layer textures match the document (called once per frame). */
export function syncLayers(renderer, state, renderH) {
  // Pictures that cast shadows go into the renderer's picture layers once they have loaded.
  for (const id of shadowPictures(state)) {
    const a = assets.get(id);
    if (a && a.ready && !renderer.hasShadowPicture(id)) renderer.setShadowPicture(id, a.img);
  }
  const im = state.image;
  const wantImg = im && im.on && im.asset ? im.asset : '';
  if (renderer.layerImage !== wantImg) {
    ensureAsset(wantImg);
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
  if (t && t.on && t.blocks?.length) {
    // With text blocks, all the text is drawn over the whole canvas at the output's height.
    const H = Math.min(2880, Math.max(360, Math.ceil((renderH || 1080) / 180) * 180));
    const aspect = state.canvas.width / state.canvas.height;
    const W = Math.max(1, Math.round(H * aspect));
    const blocks = t.blocks.map((b) => ({ ...b, content: resolveText(b.content) }));
    const key = JSON.stringify(['page', resolveText(t.content), t.font, t.weight, t.italic, t.upper, t.spacing, t.lineHeight, t.align, t.color, t.glow, t.glowColor,
      t.size, t.x, t.y, t.rotation, blocks, W, H, fontsVersion]);
    if (renderer.layerText !== key) {
      renderer.setSprite(1, renderTextPage({ ...t, content: resolveText(t.content), opacity: 1 }, W, H), { full: true, aspect });
      renderer.layerText = key;
    }
  } else if (t && t.on && t.content) {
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
  ids.forEach(ensureAsset);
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
