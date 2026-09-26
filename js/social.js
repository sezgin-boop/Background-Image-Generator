// "Make a post": where people post, with the size, file type and loop length each place wants.
// Sizes are the ones each app recommends for uploads; videos are 1080p MP4 at 30 fps, which every
// app accepts and plays as a seamless loop.

// Loop lengths (seconds) that suit each kind of place: short videos replay best when they're short.
const SHORT = [6, 20];
const FEED = [6, 30];
const LONG = [6, 60];

export const PLATFORMS = [
  { group: 'Short videos', items: [
    { id: 'reel', name: 'Instagram Reel', brand: 'instagram', w: 1080, h: 1920, kinds: ['video'], len: SHORT },
    { id: 'tiktok', name: 'TikTok', brand: 'tiktok', w: 1080, h: 1920, kinds: ['video'], len: SHORT },
    { id: 'shorts', name: 'YouTube Short', brand: 'youtube', w: 1080, h: 1920, kinds: ['video'], len: SHORT },
    { id: 'story', name: 'Instagram Story', brand: 'instagram', w: 1080, h: 1920, kinds: ['video', 'image'], len: SHORT },
    { id: 'status', name: 'WhatsApp Status', brand: 'whatsapp', w: 1080, h: 1920, kinds: ['video', 'image'], len: SHORT },
  ] },
  { group: 'Posts', items: [
    { id: 'igpost', name: 'Instagram post', brand: 'instagram', w: 1080, h: 1350, kinds: ['image', 'video'], len: FEED },
    { id: 'xpost', name: 'X post', brand: 'x', w: 1920, h: 1080, kinds: ['image', 'video'], len: FEED },
    { id: 'lipost', name: 'LinkedIn post', brand: 'linkedin', w: 1080, h: 1350, kinds: ['image', 'video'], len: FEED },
    { id: 'fbpost', name: 'Facebook post', brand: 'facebook', w: 1080, h: 1350, kinds: ['image', 'video'], len: FEED },
    { id: 'pin', name: 'Pinterest Pin', brand: 'pinterest', w: 1000, h: 1500, kinds: ['image', 'video'], len: FEED },
  ] },
  { group: 'Profiles & banners', items: [
    { id: 'xheader', name: 'X header', brand: 'x', w: 1500, h: 500, kinds: ['image'] },
    { id: 'libanner', name: 'LinkedIn banner', brand: 'linkedin', w: 1584, h: 396, kinds: ['image'] },
    { id: 'ytthumb', name: 'YouTube thumbnail', brand: 'youtube', w: 1280, h: 720, kinds: ['image'] },
    { id: 'ytbanner', name: 'YouTube banner', brand: 'youtube', w: 2560, h: 1440, kinds: ['image'] },
    { id: 'fbcover', name: 'Facebook cover', brand: 'facebook', w: 1640, h: 624, kinds: ['image'] },
  ] },
  { group: 'Screens & calls', items: [
    { id: 'phone', name: 'Phone wallpaper', icon: 'phone', w: 1179, h: 2556, kinds: ['image', 'video'], len: LONG, png: true },
    { id: 'desktop', name: 'Desktop wallpaper', icon: 'monitor', w: 3840, h: 2160, kinds: ['image'], png: true },
    { id: 'call', name: 'Zoom, Teams or Meet', icon: 'video', w: 1920, h: 1080, kinds: ['image', 'video'], len: LONG },
    { id: 'ytvideo', name: 'YouTube video', brand: 'youtube', w: 1920, h: 1080, kinds: ['video'], len: LONG },
  ] },
];

export const ALL_PLATFORMS = PLATFORMS.flatMap((g) => g.items);

/** "9:16", "4:5", "3:1"… (or "1.91:1") for a size. */
export function ratioLabel(w, h) {
  const gcd = (a, b) => (b ? gcd(b, a % b) : a);
  const g = gcd(w, h);
  const [a, b] = [w / g, h / g];
  if (a <= 21 && b <= 21) return `${a}:${b}`;
  // Near-standard sizes (1080×2340, 1179×2556…) read better rounded.
  for (const [x, y] of [[9, 16], [16, 9], [4, 5], [2, 3], [4, 1], [3, 1], [21, 8], [9, 19.5]]) {
    if (Math.abs(w / h - x / y) < 0.015) return `${x}:${y}`;
  }
  return `${(w / h).toFixed(2)}:1`;
}

/** The best loop length for a place: the design's own when it fits, else the nearest that does. */
export function recommendedLength(platform, designSeconds) {
  const [lo, hi] = platform.len || LONG;
  return Math.round(Math.min(hi, Math.max(lo, designSeconds)) * 10) / 10;
}

/** Loop lengths to offer: the recommended one, the design's own (if it fits) and a few short ones. */
export function lengthOptions(platform, designSeconds) {
  const [lo, hi] = platform.len || LONG;
  const rec = recommendedLength(platform, designSeconds);
  const set = new Set([rec, 6, 10, 15]);
  if (designSeconds >= lo && designSeconds <= hi) set.add(Math.round(designSeconds * 10) / 10);
  return [...set].filter((v) => v >= lo && v <= hi).sort((a, b) => a - b).slice(0, 5);
}

// Small badges for each app, drawn in its colors (white marks on a colored tile).
const MARKS = {
  instagram: '<rect x="4.5" y="4.5" width="15" height="15" rx="4.5" fill="none" stroke="#fff" stroke-width="2"/><circle cx="12" cy="12" r="3.5" fill="none" stroke="#fff" stroke-width="2"/><circle cx="16.4" cy="7.6" r="1.15" fill="#fff"/>',
  tiktok: ['#25f4ee', '#fe2c55', '#fff'].map((c, i) => `<path transform="translate(${[-0.7, 0.7, 0][i]} ${[-0.5, 0.5, 0][i]})" d="M13.6 4.6v9.6a3 3 0 1 1-3-3M13.6 4.6c.5 2.2 2 3.5 4.1 3.7" fill="none" stroke="${c}" stroke-width="2.1" stroke-linecap="round"/>`).join(''),
  youtube: '<rect x="3.5" y="6.5" width="17" height="11" rx="3.2" fill="#fff"/><path d="M10.6 9.4v5.2l4.4-2.6z" fill="#ff0033"/>',
  x: '<path d="M6.5 5.5 17.5 18.5M17.5 5.5 6.5 18.5" stroke="#fff" stroke-width="2.2" stroke-linecap="round"/>',
  linkedin: '<text x="12" y="16.6" text-anchor="middle" font-family="Arial, Helvetica, sans-serif" font-weight="700" font-size="12.5" fill="#fff">in</text>',
  facebook: '<text x="12.6" y="19" text-anchor="middle" font-family="Arial, Helvetica, sans-serif" font-weight="700" font-size="17" fill="#fff">f</text>',
  pinterest: '<text x="12" y="17.2" text-anchor="middle" font-family="Georgia, serif" font-weight="700" font-size="15" fill="#fff">P</text>',
  whatsapp: '<path d="M12 4.3a7.7 7.7 0 0 0-6.6 11.6l-1.1 3.8 3.9-1a7.7 7.7 0 1 0 3.8-14.4z" fill="none" stroke="#fff" stroke-width="1.8" stroke-linejoin="round"/><path d="M9.3 8.6c-.4.7-.2 1.8.8 3 1 1.3 2.2 2.1 3.2 2.4.8.2 1.4 0 1.7-.5l.3-.5-1.5-.9-.6.6c-.8-.3-1.6-1.1-2-1.9l.5-.6-.7-1.6z" fill="#fff"/>',
};
export const BRAND_BG = {
  instagram: 'linear-gradient(45deg, #f9ce34, #ee2a7b 55%, #6228d7)',
  tiktok: '#000000',
  youtube: '#ff0033',
  x: '#000000',
  linkedin: '#0a66c2',
  facebook: '#1877f2',
  pinterest: '#e60023',
  whatsapp: '#25d366',
};

/** The badge's inner SVG markup for a brand (empty for places shown with an icon). */
export function brandMark(brand) {
  return MARKS[brand] ? `<svg viewBox="0 0 24 24" aria-hidden="true">${MARKS[brand]}</svg>` : '';
}
