// Community presets: what the studio's Community view, the creator bar and the public /community
// page share. The server is functions/api/community.

/** Collections a community preset can be filed in (the server's TAGS, in the same order). */
export const COMMUNITY_TAGS = [
  { id: 'gradient', label: 'Gradients' },
  { id: 'glow', label: 'Glow' },
  { id: 'glass', label: 'Glass' },
  { id: 'grain', label: 'Grain & film' },
  { id: 'flowers', label: 'Flowers' },
  { id: 'cosmic', label: 'Cosmic' },
  { id: 'texture', label: 'Textures' },
  { id: 'pattern', label: 'Patterns' },
  { id: 'minimal', label: 'Minimal' },
  { id: 'dark', label: 'Dark' },
  { id: 'pastel', label: 'Pastel' },
  { id: 'vivid', label: 'Vivid' },
  { id: 'other', label: 'Other' },
];
export const tagLabel = (id) => COMMUNITY_TAGS.find((t) => t.id === id)?.label || 'Other';

/** The places a creator can link to, in the order they're shown, with their marks (24 × 24). */
export const SOCIAL = [
  { id: 'instagram', label: 'Instagram', placeholder: '@yourname', path: '<rect x="3" y="3" width="18" height="18" rx="5" fill="none" stroke="currentColor" stroke-width="2"/><circle cx="12" cy="12" r="4.2" fill="none" stroke="currentColor" stroke-width="2"/><circle cx="17.4" cy="6.6" r="1.3" fill="currentColor"/>' },
  { id: 'tiktok', label: 'TikTok', placeholder: '@yourname', path: '<path fill="currentColor" d="M16.6 3c.4 2.2 1.8 3.7 4.1 3.9v3.2c-1.5.1-2.9-.3-4.1-1.1v6.3c0 3.5-2.6 5.7-5.7 5.7-3.2 0-5.6-2.4-5.6-5.4 0-3.4 2.9-5.9 6.5-5.4v3.3c-1.5-.4-3.1.5-3.1 2.1 0 1.2 1 2.2 2.2 2.2 1.4 0 2.3-.9 2.3-2.6V3h3.4Z"/>' },
  { id: 'youtube', label: 'YouTube', placeholder: '@yourchannel', path: '<path fill="currentColor" d="M21.6 7.2c-.2-.9-.9-1.6-1.8-1.8C18.2 5 12 5 12 5s-6.2 0-7.8.4c-.9.2-1.6.9-1.8 1.8C2 8.8 2 12 2 12s0 3.2.4 4.8c.2.9.9 1.6 1.8 1.8C5.8 19 12 19 12 19s6.2 0 7.8-.4c.9-.2 1.6-.9 1.8-1.8.4-1.6.4-4.8.4-4.8s0-3.2-.4-4.8ZM10 15V9l5.2 3L10 15Z"/>' },
  { id: 'x', label: 'X', placeholder: '@yourname', path: '<path fill="currentColor" d="M17.8 3h3.2l-7 8 8.2 10h-6.4l-5-6.2L5 21H1.8l7.5-8.6L1.4 3H8l4.5 5.7L17.8 3Zm-1.1 16.2h1.8L7.4 4.7H5.5l11.2 14.5Z"/>' },
  { id: 'behance', label: 'Behance', placeholder: 'yourname', path: '<path fill="currentColor" d="M8.2 11.4c1-.5 1.6-1.3 1.6-2.5C9.8 6.6 8.1 6 6.2 6H1v12h5.4c2 0 4-1 4-3.4 0-1.4-.7-2.6-2.2-3.2ZM3.4 8h2.3c.9 0 1.7.2 1.7 1.2 0 .9-.6 1.3-1.5 1.3H3.4V8Zm2.6 8H3.4v-3.3h2.7c1.1 0 1.8.5 1.8 1.6 0 1.2-.8 1.7-1.9 1.7ZM15.6 7h5V5.8h-5V7Zm6.4 7.2c0-2.7-1.6-4.9-4.4-4.9-2.8 0-4.7 2.1-4.7 4.8 0 2.8 1.8 4.8 4.7 4.8 2.2 0 3.6-1 4.3-3.1h-2.2c-.3.8-1.2 1.2-2 1.2-1.6 0-2.4-.9-2.4-2.4H22v-.4Zm-6.6-1.2c.1-1.2.9-2 2.2-2 1.2 0 1.9.7 2 2h-4.2Z"/>' },
  { id: 'dribbble', label: 'Dribbble', placeholder: 'yourname', path: '<circle cx="12" cy="12" r="9.2" fill="none" stroke="currentColor" stroke-width="1.9"/><path d="M8.2 3.8c3.4 4.4 5.6 9.4 6.7 16.6M2.9 10.6c4.9.3 10.1-.6 15.2-3.9M5.6 18.5c3-4 8.1-6 15.6-4.6" fill="none" stroke="currentColor" stroke-width="1.7"/>' },
  { id: 'website', label: 'Website', placeholder: 'yoursite.com', path: '<circle cx="12" cy="12" r="9" fill="none" stroke="currentColor" stroke-width="1.9"/><path d="M3 12h18M12 3c2.6 2.8 3.8 5.8 3.8 9s-1.2 6.2-3.8 9c-2.6-2.8-3.8-5.8-3.8-9S9.4 5.8 12 3Z" fill="none" stroke="currentColor" stroke-width="1.7"/>' },
];
export const socialSvg = (id, size = 16) => `<svg width="${size}" height="${size}" viewBox="0 0 24 24" aria-hidden="true">${SOCIAL.find((s) => s.id === id)?.path || ''}</svg>`;

const esc = (s) => String(s ?? '').replace(/[&<>"']/g, (c) => ({ '&': '&amp;', '<': '&lt;', '>': '&gt;', '"': '&quot;', "'": '&#39;' })[c]);
export { esc as escapeHtml };

export const imgUrl = (id) => `/api/community/img/${encodeURIComponent(id)}`;
export const avatarUrl = (c) => (c?.avatar ? `/api/community/avatar/${encodeURIComponent(c.handle)}?v=${c.v || 0}` : '');
export const creatorUrl = (handle) => `/community/@${encodeURIComponent(handle)}`;
export const presetUrl = (id) => `/community/p/${encodeURIComponent(id)}`;
export const studioUrl = (id) => `/studio?c=${encodeURIComponent(id)}`;

/** Their initials, for a creator without a picture. */
export const initials = (name) => (String(name || '?').trim().split(/\s+/).slice(0, 2).map((w) => w[0]).join('') || '?').toUpperCase();

/** A creator's picture as HTML: their photo, or their initials on a gradient in their own color. */
export function avatarHtml(c, size = 32, cls = '') {
  const hue = Number(c?.hue) || 0;
  const style = `width:${size}px;height:${size}px;font-size:${Math.round(size * 0.4)}px;--hue:${hue}`;
  const src = avatarUrl(c);
  return src
    ? `<span class="cm-av ${cls}" style="${style}"><img src="${esc(src)}" alt="" loading="lazy" decoding="async" width="${size}" height="${size}"></span>`
    : `<span class="cm-av cm-av-none ${cls}" style="${style}" aria-hidden="true">${esc(initials(c?.name))}</span>`;
}

/** A check after the name of Hueloop's own profile (@hueloop: the server marks it, nobody else can be). */
export const officialMark = (c, size = 14) => (c?.official
  ? `<span class="cm-official" title="Hueloop’s own" aria-label="Hueloop’s own"><svg width="${size}" height="${size}" viewBox="0 0 24 24" aria-hidden="true"><path fill="currentColor" d="m12 1.8 2.6 2.2 3.4-.4 1 3.3 3 1.7-1.4 3.2 1.4 3.2-3 1.7-1 3.3-3.4-.4-2.6 2.2-2.6-2.2-3.4.4-1-3.3-3-1.7L3.4 12 2 8.8l3-1.7 1-3.3 3.4.4z"/><path d="m7.9 12.3 2.7 2.7 5.6-5.8" fill="none" stroke="#fff" stroke-width="2.2" stroke-linecap="round" stroke-linejoin="round"/></svg></span>`
  : '');

/** A creator's links as a row of icon buttons (HTML). */
export function linksHtml(links = {}, size = 15) {
  return SOCIAL.filter((s) => links[s.id]).map((s) => `<a class="cm-social cm-${s.id}" href="${esc(links[s.id])}" target="_blank" rel="noopener nofollow ugc" title="${esc(s.label)}" aria-label="${esc(s.label)}">${socialSvg(s.id, size)}</a>`).join('');
}

/** 1.2k, 34, 5.6M. */
export function count(n) {
  n = Number(n) || 0;
  if (n < 1000) return String(n);
  if (n < 1e6) return `${(n / 1000).toFixed(n < 1e4 ? 1 : 0).replace(/\.0$/, '')}k`;
  return `${(n / 1e6).toFixed(1).replace(/\.0$/, '')}M`;
}

/** "3 days ago", "just now". */
export function ago(t) {
  const s = Math.max(0, (Date.now() - t) / 1000);
  const units = [[31536000, 'year'], [2592000, 'month'], [604800, 'week'], [86400, 'day'], [3600, 'hour'], [60, 'minute']];
  for (const [u, name] of units) if (s >= u) {
    const n = Math.floor(s / u);
    return `${n} ${name}${n === 1 ? '' : 's'} ago`;
  }
  return 'just now';
}

/** A public list or page (no account needed): ?sort=&tag=&q=&offset=, or a path like 'creator/ana'. */
export async function communityGet(path = '', params = {}) {
  const qs = new URLSearchParams(Object.entries(params).filter(([, v]) => v !== '' && v != null)).toString();
  let res;
  try {
    res = await fetch(`/api/community/${path}${qs ? `?${qs}` : ''}`, { credentials: 'same-origin' });
  } catch {
    throw new Error('Couldn’t reach Hueloop. Check your connection.');
  }
  const data = await res.json().catch(() => null);
  if (!data?.ok) {
    const e = new Error(data?.error || 'The community isn’t available right now.');
    e.status = res.status;
    throw e;
  }
  return data;
}

/** Count that a community preset was opened in the studio (anonymous; at most once a minute). */
export function countUse(id) {
  fetch(`/api/community/p/${encodeURIComponent(id)}/use`, { method: 'POST', credentials: 'same-origin' }).catch(() => {});
}
