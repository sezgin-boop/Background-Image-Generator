// Cloudflare Pages Function at /api/community/*: presets people made in the studio and published
// for everyone, with the person who made them. Anyone signed in can publish; a preset is public at
// once. Anyone signed in can like or report one; three reports from different people take it off the
// site until it is looked at on hueloop.app/stats, where it can be put back or removed for good, and
// a creator can be hidden with everything they published.
//
// Endpoints:
//   GET    /api/community?sort=trending|new|top&tag=&q=&offset=   presets (public)
//   GET    /api/community?kind=made&sort=…   pictures people made in Edit and shared, with their look (public)
//   GET    /api/community/p/<id>             one preset with its design and creator (public)
//   GET    /api/community/img/<id>           its picture (public)
//   GET    /api/community/avatar/<handle>    a creator's picture (public)
//   GET    /api/community/creator/<handle>   a creator and their presets (public)
//   POST   /api/community/p/<id>/use         someone opened it in the studio (counted, anonymous)
//   GET    /api/community/me                 your profile, your presets and the ones you liked (signed in)
//   PUT    /api/community/me                 {handle, name, bio, links, avatar?} (signed in)
//   POST   /api/community                    {name, description, tag, data, thumb, w, h, pro, base} (signed in)
//                                            with kind: 'made', a picture made in Edit: thumb is the picture itself,
//                                            data its look ("e=" + the Stylize settings), base the style's id
//   PATCH  /api/community/p/<id>             {name, description, tag} (yours)
//   DELETE /api/community/p/<id>             (yours)
//   POST   /api/community/p/<id>/like        {on} (signed in)
//   POST   /api/community/p/<id>/report      {reason} (signed in)
//   GET    /api/community/review             newest, reported and hidden (stats key)
//   POST   /api/community/review             {id, action: remove|restore|delete} or {handle, action: hide|unhide} (stats key)
//
// Hueloop's own profile and posts (js/community-official.js) are put on the wall once each, the first
// time the community is used after they are added (seedOfficial, with the site's files: ASSETS).
//
// Settings: DB (shared with accounts) and STATS_KEY (functions/api/stats.js) for reviewing.

import { json, fromOwnSite } from '../license.js';
import { ready, currentUser, throttled } from '../account/[[path]].js';
import { sameKey } from '../stats.js';
import { OFFICIAL, OFFICIAL_POSTED, OFFICIAL_POSTS } from '../../../js/community-official.js';

const SCHEMA = [
  `CREATE TABLE IF NOT EXISTS creators (
    user_id TEXT PRIMARY KEY, handle TEXT UNIQUE NOT NULL, name TEXT NOT NULL, bio TEXT NOT NULL DEFAULT '',
    links TEXT NOT NULL DEFAULT '{}', avatar TEXT NOT NULL DEFAULT '', avatar_mime TEXT NOT NULL DEFAULT '',
    hue INTEGER NOT NULL DEFAULT 0, created INTEGER NOT NULL, updated INTEGER NOT NULL, hidden INTEGER NOT NULL DEFAULT 0)`,
  `CREATE TABLE IF NOT EXISTS community (
    id TEXT PRIMARY KEY, user_id TEXT NOT NULL, created INTEGER NOT NULL, updated INTEGER NOT NULL,
    name TEXT NOT NULL, description TEXT NOT NULL DEFAULT '', tag TEXT NOT NULL DEFAULT '', base TEXT NOT NULL DEFAULT '',
    pro INTEGER NOT NULL DEFAULT 0, motion INTEGER NOT NULL DEFAULT 1, data TEXT NOT NULL,
    thumb TEXT NOT NULL, thumb_mime TEXT NOT NULL, w INTEGER NOT NULL, h INTEGER NOT NULL,
    likes INTEGER NOT NULL DEFAULT 0, uses INTEGER NOT NULL DEFAULT 0, reports INTEGER NOT NULL DEFAULT 0,
    status TEXT NOT NULL DEFAULT 'live')`,
  'CREATE INDEX IF NOT EXISTS community_status ON community (status, created)',
  'CREATE INDEX IF NOT EXISTS community_user ON community (user_id, created)',
  'CREATE TABLE IF NOT EXISTS community_likes (preset_id TEXT NOT NULL, user_id TEXT NOT NULL, created INTEGER NOT NULL, PRIMARY KEY (preset_id, user_id))',
  'CREATE TABLE IF NOT EXISTS community_reports (preset_id TEXT NOT NULL, user_id TEXT NOT NULL, reason TEXT NOT NULL, created INTEGER NOT NULL, PRIMARY KEY (preset_id, user_id))',
  // Hueloop's own posts already put on the wall (so one taken down stays down).
  'CREATE TABLE IF NOT EXISTS community_seeded (id TEXT PRIMARY KEY, created INTEGER NOT NULL)',
];
let schemaReady = null;
export function readyCommunity(db) {
  schemaReady ||= db.batch(SCHEMA.map((q) => db.prepare(q))).catch((e) => {
    schemaReady = null;
    throw e;
  });
  return schemaReady;
}

/** Hueloop's profile (@hueloop, a handle nobody else can take) and each of its posts
 * (js/community-official.js), put on the wall once: a post taken down or deleted on /stats isn't put
 * back. Their pictures are the site's own files, read through the ASSETS binding and kept in the
 * database like a shared picture, so the wall (and an older copy of this code) shows them as any. */
let officialDone = false;
async function seedOfficial(db, env, url) {
  if (officialDone || !env.ASSETS) return;
  const file = async (path) => {
    const res = await env.ASSETS.fetch(new URL(path, url));
    if (!res.ok) throw new Error(`${path}: ${res.status}`);
    const bytes = new Uint8Array(await res.arrayBuffer());
    let bin = '';
    for (let i = 0; i < bytes.length; i += 0x8000) bin += String.fromCharCode(...bytes.subarray(i, i + 0x8000));
    return { mime: res.headers.get('Content-Type')?.split(';')[0] || 'image/webp', b64: btoa(bin) };
  };
  const done = new Set(((await db.prepare('SELECT id FROM community_seeded').all()).results || []).map((r) => r.id));
  if (!(await db.prepare('SELECT 1 FROM creators WHERE user_id = ?').bind(OFFICIAL.userId).first())) {
    const av = await file(OFFICIAL.avatar);
    await db.prepare('INSERT OR IGNORE INTO creators (user_id, handle, name, bio, links, avatar, avatar_mime, hue, created, updated) VALUES (?, ?, ?, ?, ?, ?, ?, ?, ?, ?)')
      .bind(OFFICIAL.userId, OFFICIAL.handle, OFFICIAL.name, OFFICIAL.bio, JSON.stringify(OFFICIAL.links), av.b64, av.mime, hueOf(OFFICIAL.handle), OFFICIAL_POSTED, OFFICIAL_POSTED).run();
  }
  for (const [i, p] of OFFICIAL_POSTS.entries()) {
    if (done.has(p.id)) continue;
    const pic = await file(p.pic);
    const at = OFFICIAL_POSTED - i * 60e3; // a minute apart, so the wall keeps their order
    await db.batch([
      db.prepare('INSERT OR IGNORE INTO community (id, user_id, created, updated, name, description, tag, base, pro, motion, data, thumb, thumb_mime, w, h) VALUES (?, ?, ?, ?, ?, ?, ?, ?, ?, 0, ?, ?, ?, ?, ?)')
        .bind(p.id, OFFICIAL.userId, at, at, p.name, p.description, MADE, p.base, p.pro ? 1 : 0, p.data, pic.b64, pic.mime, p.w, p.h),
      db.prepare('INSERT OR IGNORE INTO community_seeded (id, created) VALUES (?, ?)').bind(p.id, Date.now()),
    ]);
  }
  officialDone = true;
}

const MAX_THUMB = 420 * 1024; // base64 characters: a picture of about 300 KB
const MAX_AVATAR = 90 * 1024;
const MAX_DATA = 60000; // a design as a share-link payload, usually 2 to 8 KB
const PUBLISH_PER_DAY = 10;
const MAX_PER_CREATOR = 300;
const REPORTS_TO_HIDE = 3;
const PAGE = 30;
// Pictures made in Edit and shared (the wall) are kept in the same table under this tag: they are
// never listed with the studio's presets, which open as designs.
export const MADE = 'made';
export const TAGS = ['gradient', 'glow', 'glass', 'grain', 'flowers', 'cosmic', 'texture', 'pattern', 'minimal', 'dark', 'pastel', 'vivid', 'other'];
// Names a creator can't take: they'd look like the site's own.
const RESERVED = new Set(['hueloop', 'admin', 'official', 'support', 'team', 'staff', 'mod', 'moderator', 'community', 'help', 'studio', 'layouts', 'stats', 'api', 'about', 'new', 'top', 'trending', 'me']);
// Where a creator can link to: label, and the hosts each may point at ('' = any https site).
export const LINKS = {
  instagram: ['instagram.com'],
  tiktok: ['tiktok.com'],
  youtube: ['youtube.com', 'youtu.be'],
  x: ['x.com', 'twitter.com'],
  behance: ['behance.net'],
  dribbble: ['dribbble.com'],
  website: [''],
};

const clean = (v, n) => (typeof v === 'string' ? v.replace(/[\u0000-\u001f\u007f<>]/g, '').replace(/\s+/g, ' ').trim().slice(0, n) : '');
const reviewer = (request, env) => !!env.STATS_KEY && sameKey((request.headers.get('Authorization') || '').replace(/^Bearer\s+/i, ''), env.STATS_KEY);
const newId = () => crypto.randomUUID().replace(/-/g, '').slice(0, 12);
const isId = (id) => typeof id === 'string' && /^[a-f0-9]{12}$/.test(id);
export const isHandle = (h) => typeof h === 'string' && /^[a-z0-9](?:[a-z0-9_.]{1,22}[a-z0-9])$/.test(h) && !/[_.]{2}/.test(h);

/** A link the creator gave, as a clean https address on a site it may point at, or ''. */
export function cleanLink(kind, value) {
  const hosts = LINKS[kind];
  let v = clean(value, 200);
  if (!hosts || !v) return '';
  // A bare @name for the social sites.
  if (kind !== 'website' && /^@?[A-Za-z0-9_.]{1,40}$/.test(v)) {
    const name = v.replace(/^@/, '');
    v = { instagram: `https://instagram.com/${name}`, tiktok: `https://tiktok.com/@${name}`, youtube: `https://youtube.com/@${name}`, x: `https://x.com/${name}`, behance: `https://behance.net/${name}`, dribbble: `https://dribbble.com/${name}` }[kind];
  }
  if (!/^https?:\/\//i.test(v)) v = `https://${v}`;
  let u;
  try {
    u = new URL(v);
  } catch {
    return '';
  }
  if (u.protocol !== 'https:' && u.protocol !== 'http:') return '';
  u.protocol = 'https:';
  const host = u.hostname.replace(/^www\./, '').toLowerCase();
  if (hosts[0] && !hosts.some((h) => host === h || host.endsWith(`.${h}`))) return '';
  if (!hosts[0] && (!host.includes('.') || /^[\d.]+$/.test(host) || host === 'localhost')) return '';
  u.username = '';
  u.password = '';
  return u.toString().slice(0, 200);
}

/** A picture sent as a data: URL, as { mime, b64 }, or null. */
function picture(v, max) {
  const m = typeof v === 'string' && v.match(/^data:(image\/(?:jpeg|webp|png));base64,([A-Za-z0-9+/=]+)$/);
  return m && m[2].length <= max ? { mime: m[1], b64: m[2] } : null;
}

// The same color for a creator wherever their picture is drawn without a photo.
const hueOf = (s) => [...s].reduce((a, c) => (a * 31 + c.charCodeAt(0)) % 360, 7);

function creatorOut(c) {
  if (!c) return null;
  let links = {};
  try {
    links = JSON.parse(c.links || '{}');
  } catch {
    links = {};
  }
  return { handle: c.handle, name: c.name, bio: c.bio, links, avatar: !!c.avatar, hue: c.hue, since: c.created, v: c.updated, ...(c.handle === OFFICIAL.handle ? { official: true } : {}) };
}
function presetOut(p, c) {
  return {
    id: p.id, name: p.name, description: p.description, tag: p.tag, base: p.base, pro: !!p.pro, motion: !!p.motion,
    w: p.w, h: p.h, likes: p.likes, uses: p.uses, created: p.created, updated: p.updated,
    creator: c ? { handle: c.handle, name: c.name, avatar: !!c.avatar, hue: c.hue, v: c.updated, ...(c.handle === OFFICIAL.handle ? { official: true } : {}) } : null,
  };
}
const LIST_FIELDS = 'p.id, p.name, p.description, p.tag, p.base, p.pro, p.motion, p.w, p.h, p.likes, p.uses, p.created, p.updated, c.handle, c.name AS c_name, c.avatar != \'\' AS c_avatar, c.hue AS c_hue, c.updated AS c_updated';
const rowOut = (r) => presetOut(r, { handle: r.handle, name: r.c_name, avatar: !!r.c_avatar, hue: r.c_hue, updated: r.c_updated });
const LIVE = "p.status = 'live' AND c.hidden = 0";

async function readJson(request) {
  if (!(request.headers.get('Content-Type') || '').includes('application/json')) return null;
  try {
    return await request.json();
  } catch {
    return null;
  }
}

// ---------------------------------------------------------------- public

async function list(db, url) {
  const sort = ['trending', 'new', 'top'].includes(url.searchParams.get('sort')) ? url.searchParams.get('sort') : 'trending';
  const tag = TAGS.includes(url.searchParams.get('tag')) ? url.searchParams.get('tag') : '';
  const q = clean(url.searchParams.get('q') || '', 40).toLowerCase();
  const offset = Math.max(0, Math.min(3000, parseInt(url.searchParams.get('offset'), 10) || 0));
  const made = url.searchParams.get('kind') === MADE;
  const where = [LIVE, made ? `p.tag = '${MADE}'` : `p.tag != '${MADE}'`];
  const args = [];
  if (tag && !made) {
    where.push('p.tag = ?');
    args.push(tag);
  }
  if (q) {
    where.push('(LOWER(p.name) LIKE ? OR LOWER(p.description) LIKE ? OR c.handle LIKE ? OR LOWER(c.name) LIKE ?)');
    const like = `%${q.replace(/[%_]/g, '')}%`;
    args.push(like, like, like, like);
  }
  // Trending: likes and uses, the newer the more they weigh (half as much a week later).
  const ageDays = `((${Date.now()} - p.created) / 86400000.0)`;
  const order = sort === 'new' ? 'p.created DESC'
    : sort === 'top' ? '(p.likes * 3 + p.uses) DESC, p.created DESC'
      : `((p.likes * 3 + p.uses + 1) / ((${ageDays} + 2) * (${ageDays} + 2))) DESC, p.created DESC`;
  const { results } = await db.prepare(`SELECT ${LIST_FIELDS} FROM community p JOIN creators c ON c.user_id = p.user_id WHERE ${where.join(' AND ')} ORDER BY ${order} LIMIT ? OFFSET ?`)
    .bind(...args, PAGE + 1, offset).all();
  const rows = results || [];
  const total = offset ? null : (await db.prepare(`SELECT COUNT(*) AS n FROM community p JOIN creators c ON c.user_id = p.user_id WHERE ${LIVE} AND p.tag ${made ? '=' : '!='} '${MADE}'`).first())?.n || 0;
  return json({ ok: true, items: rows.slice(0, PAGE).map(rowOut), more: rows.length > PAGE, total }, 200, { 'Cache-Control': 'public, max-age=60' });
}

async function one(db, request, id) {
  if (!isId(id)) return json({ ok: false, error: 'Not found.' }, 404);
  const p = await db.prepare(`SELECT p.*, c.handle, c.name AS c_name, c.bio AS c_bio, c.links AS c_links, c.avatar != '' AS c_avatar, c.hue AS c_hue, c.created AS c_created, c.updated AS c_updated, c.hidden AS c_hidden FROM community p JOIN creators c ON c.user_id = p.user_id WHERE p.id = ?`).bind(id).first();
  const user = await currentUser(db, request);
  const mine = !!user && user.id === p?.user_id;
  if (!p || ((p.status !== 'live' || p.c_hidden) && !mine)) return json({ ok: false, error: 'This preset isn’t in the community any more.' }, 404);
  const liked = user ? !!(await db.prepare('SELECT 1 FROM community_likes WHERE preset_id = ? AND user_id = ?').bind(id, user.id).first()) : false;
  const creator = creatorOut({ handle: p.handle, name: p.c_name, bio: p.c_bio, links: p.c_links, avatar: p.c_avatar, hue: p.c_hue, created: p.c_created, updated: p.c_updated });
  return json({ ok: true, preset: { ...presetOut(p, null), creator, data: p.data, liked, mine, status: p.status } });
}

async function img(db, id) {
  if (!isId(id)) return new Response('Not found', { status: 404 });
  const row = await db.prepare("SELECT thumb, thumb_mime, status FROM community WHERE id = ?").bind(id).first();
  if (!row || !row.thumb || row.status === 'removed') return new Response('Not found', { status: 404 });
  return new Response(Uint8Array.from(atob(row.thumb), (c) => c.charCodeAt(0)), {
    headers: { 'Content-Type': row.thumb_mime, 'Cache-Control': 'public, max-age=86400', 'X-Content-Type-Options': 'nosniff' },
  });
}

async function avatar(db, handle) {
  if (!isHandle(handle)) return new Response('Not found', { status: 404 });
  const row = await db.prepare('SELECT avatar, avatar_mime, hidden FROM creators WHERE handle = ?').bind(handle).first();
  if (!row || !row.avatar || row.hidden) return new Response('Not found', { status: 404 });
  return new Response(Uint8Array.from(atob(row.avatar), (c) => c.charCodeAt(0)), {
    // The address carries ?v=<updated>, so a new picture is a new address.
    headers: { 'Content-Type': row.avatar_mime, 'Cache-Control': 'public, max-age=604800', 'X-Content-Type-Options': 'nosniff' },
  });
}

async function creatorPage(db, handle) {
  if (!isHandle(handle)) return json({ ok: false, error: 'Not found.' }, 404);
  const c = await db.prepare('SELECT * FROM creators WHERE handle = ?').bind(handle).first();
  if (!c || c.hidden) return json({ ok: false, error: 'There’s no creator called @' + handle + '.' }, 404);
  const { results } = await db.prepare(`SELECT ${LIST_FIELDS} FROM community p JOIN creators c ON c.user_id = p.user_id WHERE ${LIVE} AND p.user_id = ? ORDER BY p.created DESC LIMIT 300`).bind(c.user_id).all();
  const all = (results || []).map(rowOut);
  const items = all.filter((p) => p.tag !== MADE);
  const made = all.filter((p) => p.tag === MADE);
  const totals = all.reduce((t, p) => ({ likes: t.likes + p.likes, uses: t.uses + p.uses }), { likes: 0, uses: 0 });
  return json({ ok: true, creator: { ...creatorOut(c), presets: items.length, ...totals }, items, made }, 200, { 'Cache-Control': 'public, max-age=60' });
}

// Uses: counted per connection at most once a minute per preset, kept in this worker's memory only.
const recentUses = new Map();
async function use(db, request, id) {
  if (!isId(id)) return json({ ok: false }, 404);
  const k = `${request.headers.get('CF-Connecting-IP') || 'local'}|${id}`;
  const minute = Math.floor(Date.now() / 60e3);
  if (recentUses.get(k) === minute) return json({ ok: true });
  recentUses.set(k, minute);
  if (recentUses.size > 5000) recentUses.clear();
  await db.prepare("UPDATE community SET uses = uses + 1 WHERE id = ? AND status = 'live'").bind(id).run();
  return json({ ok: true });
}

// ---------------------------------------------------------------- signed in

async function me(db, user) {
  const c = await db.prepare('SELECT * FROM creators WHERE user_id = ?').bind(user.id).first();
  const { results } = await db.prepare('SELECT id, name, description, tag, base, pro, motion, w, h, likes, uses, created, updated, status FROM community WHERE user_id = ? ORDER BY created DESC LIMIT 300').bind(user.id).all();
  const liked = await db.prepare('SELECT preset_id FROM community_likes WHERE user_id = ? ORDER BY created DESC LIMIT 500').bind(user.id).all();
  const all = (results || []).map((p) => ({ ...presetOut(p, c), status: p.status }));
  const items = all.filter((p) => p.tag !== MADE);
  const made = all.filter((p) => p.tag === MADE);
  return json({ ok: true, creator: c ? { ...creatorOut(c), hidden: !!c.hidden } : null, items, made, liked: (liked.results || []).map((r) => r.preset_id) });
}

async function saveProfile(db, user, body) {
  const handle = typeof body.handle === 'string' ? body.handle.trim().replace(/^@/, '').toLowerCase() : '';
  if (!isHandle(handle)) return json({ ok: false, field: 'handle', error: 'A handle is 3 to 24 letters, numbers, dots or underscores, starting and ending with a letter or number.' }, 400);
  if (RESERVED.has(handle) || handle.includes('hueloop')) return json({ ok: false, field: 'handle', error: 'That handle is kept for Hueloop. Try another.' }, 400);
  const name = clean(body.name, 40);
  if (name.length < 2) return json({ ok: false, field: 'name', error: 'Please add your name (as you want it shown).' }, 400);
  const bio = clean(body.bio, 160);
  const links = {};
  for (const k of Object.keys(LINKS)) {
    if (!body.links?.[k]) continue;
    const v = cleanLink(k, body.links[k]);
    if (!v) return json({ ok: false, field: `link-${k}`, error: `That ${k === 'website' ? 'website' : k[0].toUpperCase() + k.slice(1)} link doesn’t look right.` }, 400);
    links[k] = v;
  }
  const taken = await db.prepare('SELECT user_id FROM creators WHERE handle = ?').bind(handle).first();
  if (taken && taken.user_id !== user.id) return json({ ok: false, field: 'handle', error: `@${handle} is taken. Try another.` }, 409);
  const old = await db.prepare('SELECT * FROM creators WHERE user_id = ?').bind(user.id).first();
  // The picture: a new one, none ('' to remove it), or the one there is (undefined).
  let av = old ? { mime: old.avatar_mime, b64: old.avatar } : { mime: '', b64: '' };
  if (body.avatar === '') av = { mime: '', b64: '' };
  else if (body.avatar !== undefined) {
    const p = picture(body.avatar, MAX_AVATAR);
    if (!p) return json({ ok: false, field: 'avatar', error: 'That picture can’t be used. Try a smaller one.' }, 400);
    av = p;
  }
  const t = Date.now();
  if (old) {
    await db.prepare('UPDATE creators SET handle = ?, name = ?, bio = ?, links = ?, avatar = ?, avatar_mime = ?, updated = ? WHERE user_id = ?')
      .bind(handle, name, bio, JSON.stringify(links), av.b64, av.mime, t, user.id).run();
  } else {
    await db.prepare('INSERT INTO creators (user_id, handle, name, bio, links, avatar, avatar_mime, hue, created, updated) VALUES (?, ?, ?, ?, ?, ?, ?, ?, ?, ?)')
      .bind(user.id, handle, name, bio, JSON.stringify(links), av.b64, av.mime, hueOf(handle), t, t).run();
  }
  const c = await db.prepare('SELECT * FROM creators WHERE user_id = ?').bind(user.id).first();
  return json({ ok: true, creator: creatorOut(c) });
}

async function publish(db, user, body) {
  const c = await db.prepare('SELECT * FROM creators WHERE user_id = ?').bind(user.id).first();
  if (!c) return json({ ok: false, error: 'Set up your creator profile first.', needsProfile: true }, 400);
  if (c.hidden) return json({ ok: false, error: 'Your profile has been taken off the community. Contact us if you think that’s a mistake.' }, 403);
  const name = clean(body.name, 40);
  if (name.length < 2) return json({ ok: false, field: 'name', error: 'Please give it a name.' }, 400);
  const description = clean(body.description, 240);
  const made = body.kind === MADE;
  const tag = made ? MADE : TAGS.includes(body.tag) ? body.tag : 'other';
  const data = typeof body.data === 'string' && body.data.length <= MAX_DATA && (made ? /^e=[A-Za-z0-9_-]+$/ : /^[sj]=[A-Za-z0-9_-]+$/).test(body.data) ? body.data : '';
  if (!data) return json({ ok: false, error: made ? 'This picture can’t be shared (its settings may be too big).' : 'This design can’t be published (it may be too big).' }, 400);
  const thumb = picture(body.thumb, MAX_THUMB);
  const w = Math.round(Number(body.w));
  const h = Math.round(Number(body.h));
  if (!thumb || !(w >= 64 && w <= 2000 && h >= 64 && h <= 2000)) return json({ ok: false, error: 'The picture of it couldn’t be made. Try again.' }, 400);
  const base = typeof body.base === 'string' && /^[a-z0-9][a-z0-9-]{1,59}$/.test(body.base) ? body.base : '';
  if (await throttled(db, `community:${user.id}`, PUBLISH_PER_DAY, 864e5)) return json({ ok: false, error: `You can publish ${PUBLISH_PER_DAY} a day. Try again tomorrow.` }, 429);
  const count = await db.prepare("SELECT COUNT(*) AS n FROM community WHERE user_id = ? AND status != 'removed'").bind(user.id).first();
  if ((count?.n || 0) >= MAX_PER_CREATOR) return json({ ok: false, error: `You have ${MAX_PER_CREATOR} things published. Delete one to publish another.` }, 429);
  const id = newId();
  const t = Date.now();
  await db.prepare('INSERT INTO community (id, user_id, created, updated, name, description, tag, base, pro, motion, data, thumb, thumb_mime, w, h) VALUES (?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?)')
    .bind(id, user.id, t, t, name, description, tag, base, body.pro ? 1 : 0, made || body.motion === false ? 0 : 1, data, thumb.b64, thumb.mime, w, h).run();
  return json({ ok: true, id, url: `/community/p/${id}` });
}

async function edit(db, user, id, body) {
  const p = await db.prepare('SELECT user_id, tag FROM community WHERE id = ?').bind(id).first();
  if (!p || p.user_id !== user.id) return json({ ok: false, error: 'Not found.' }, 404);
  const name = clean(body.name, 40);
  if (name.length < 2) return json({ ok: false, field: 'name', error: 'Please give it a name.' }, 400);
  // (A shared picture stays a shared picture.)
  await db.prepare('UPDATE community SET name = ?, description = ?, tag = ?, updated = ? WHERE id = ?')
    .bind(name, clean(body.description, 240), p.tag === MADE ? MADE : TAGS.includes(body.tag) ? body.tag : 'other', Date.now(), id).run();
  return json({ ok: true });
}

async function like(db, user, id, on) {
  const p = await db.prepare("SELECT status FROM community WHERE id = ?").bind(id).first();
  if (!p || p.status !== 'live') return json({ ok: false, error: 'Not found.' }, 404);
  if (on) {
    const res = await db.prepare('INSERT OR IGNORE INTO community_likes (preset_id, user_id, created) VALUES (?, ?, ?)').bind(id, user.id, Date.now()).run();
    if (res?.meta?.changes) await db.prepare('UPDATE community SET likes = likes + 1 WHERE id = ?').bind(id).run();
  } else {
    const res = await db.prepare('DELETE FROM community_likes WHERE preset_id = ? AND user_id = ?').bind(id, user.id).run();
    if (res?.meta?.changes) await db.prepare('UPDATE community SET likes = MAX(0, likes - 1) WHERE id = ?').bind(id).run();
  }
  const n = await db.prepare('SELECT likes FROM community WHERE id = ?').bind(id).first();
  return json({ ok: true, liked: !!on, likes: n?.likes || 0 });
}

async function report(db, user, id, body) {
  const p = await db.prepare('SELECT user_id, status FROM community WHERE id = ?').bind(id).first();
  if (!p || p.status === 'removed') return json({ ok: false, error: 'Not found.' }, 404);
  if (p.user_id === user.id) return json({ ok: false, error: 'This one is yours: you can delete it instead.' }, 400);
  if (await throttled(db, `community-report:${user.id}`, 20, 864e5)) return json({ ok: false, error: 'Thank you: that’s enough reports for today.' }, 429);
  const res = await db.prepare('INSERT OR IGNORE INTO community_reports (preset_id, user_id, reason, created) VALUES (?, ?, ?, ?)').bind(id, user.id, clean(body?.reason, 200), Date.now()).run();
  if (res?.meta?.changes) {
    await db.prepare('UPDATE community SET reports = reports + 1 WHERE id = ?').bind(id).run();
    // Enough people: off the site until it is looked at.
    await db.prepare("UPDATE community SET status = 'hidden' WHERE id = ? AND status = 'live' AND reports >= ?").bind(id, REPORTS_TO_HIDE).run();
  }
  return json({ ok: true });
}

// ---------------------------------------------------------------- review (stats key)

async function review(db, request) {
  if (request.method === 'GET') {
    const fields = `p.id, p.name, p.description, p.tag, p.likes, p.uses, p.reports, p.status, p.created, c.handle, c.name AS c_name, c.hidden AS c_hidden`;
    const newest = await db.prepare(`SELECT ${fields} FROM community p JOIN creators c ON c.user_id = p.user_id ORDER BY p.created DESC LIMIT 60`).all();
    const flagged = await db.prepare(`SELECT ${fields} FROM community p JOIN creators c ON c.user_id = p.user_id WHERE p.reports > 0 OR p.status != 'live' ORDER BY p.status = 'hidden' DESC, p.reports DESC, p.created DESC LIMIT 100`).all();
    const reasons = await db.prepare('SELECT preset_id, reason FROM community_reports WHERE reason != \'\' ORDER BY created DESC LIMIT 300').all();
    const counts = await db.prepare("SELECT COUNT(*) AS presets, COUNT(DISTINCT user_id) AS creators, SUM(likes) AS likes, SUM(uses) AS uses FROM community WHERE status = 'live'").first();
    return json({ ok: true, newest: newest.results || [], flagged: flagged.results || [], reasons: reasons.results || [], counts: counts || {} });
  }
  const body = await readJson(request);
  if (!body) return json({ ok: false, error: 'Bad request.' }, 400);
  if (body.handle !== undefined) {
    if (!isHandle(body.handle) || !['hide', 'unhide'].includes(body.action)) return json({ ok: false, error: 'Bad request.' }, 400);
    await db.prepare('UPDATE creators SET hidden = ? WHERE handle = ?').bind(body.action === 'hide' ? 1 : 0, body.handle).run();
    return json({ ok: true });
  }
  if (!isId(body.id)) return json({ ok: false, error: 'Bad request.' }, 400);
  if (body.action === 'remove') await db.prepare("UPDATE community SET status = 'removed' WHERE id = ?").bind(body.id).run();
  else if (body.action === 'restore') {
    // Looked at and fine: its reports are cleared so they don't hide it again.
    await db.prepare("UPDATE community SET status = 'live', reports = 0 WHERE id = ?").bind(body.id).run();
    await db.prepare('DELETE FROM community_reports WHERE preset_id = ?').bind(body.id).run();
  } else if (body.action === 'delete') {
    await db.batch([
      db.prepare('DELETE FROM community WHERE id = ?').bind(body.id),
      db.prepare('DELETE FROM community_likes WHERE preset_id = ?').bind(body.id),
      db.prepare('DELETE FROM community_reports WHERE preset_id = ?').bind(body.id),
    ]);
  } else return json({ ok: false, error: 'Bad request.' }, 400);
  return json({ ok: true });
}

// ---------------------------------------------------------------- routing

export async function onRequest({ request, env, params }) {
  const parts = (Array.isArray(params.path) ? params.path : [params.path]).filter(Boolean);
  const route = parts.join('/');
  const method = request.method;
  if (!env.DB) return json({ ok: false, error: 'The community isn’t set up.' }, 503);
  const db = env.DB;
  await ready(db);
  await readyCommunity(db);
  const url = new URL(request.url);
  // (A picture that can't be read now is tried again on a later request.)
  await seedOfficial(db, env, url).catch((e) => console.warn('Hueloop posts not added yet', e));

  if (method === 'GET') {
    if (route === '') return list(db, url);
    if (parts[0] === 'p' && parts.length === 2) return one(db, request, parts[1]);
    if (parts[0] === 'img' && parts.length === 2) return img(db, parts[1]);
    if (parts[0] === 'avatar' && parts.length === 2) return avatar(db, parts[1].toLowerCase());
    if (parts[0] === 'creator' && parts.length === 2) return creatorPage(db, parts[1].toLowerCase().replace(/^@/, ''));
  }
  if (!fromOwnSite(request)) return json({ ok: false, error: 'Not allowed.' }, 403);
  if (parts[0] === 'p' && parts[2] === 'use' && method === 'POST') return use(db, request, parts[1]);
  if (route === 'review') {
    if (!reviewer(request, env)) return json({ ok: false, error: env.STATS_KEY ? 'That key isn’t right.' : 'Not found.' }, env.STATS_KEY ? 401 : 404);
    return review(db, request);
  }

  const user = await currentUser(db, request);
  if (!user) return json({ ok: false, error: 'Please sign in first.' }, 401);
  if (route === 'me' && method === 'GET') return me(db, user);
  // Someone using the account through its owner's access link can look, not publish in the owner's name.
  if (user.via_link && method !== 'GET') return json({ ok: false, error: 'You’re signed in with a shared access link. Sign out and sign in with the account’s email to do this.' }, 403);
  const body = method === 'DELETE' ? {} : await readJson(request);
  if (!body) return json({ ok: false, error: 'Bad request.' }, 400);
  if (route === 'me' && method === 'PUT') return saveProfile(db, user, body);
  if (route === '' && method === 'POST') return publish(db, user, body);
  if (parts[0] === 'p' && isId(parts[1])) {
    const id = parts[1];
    if (parts.length === 2 && method === 'PATCH') return edit(db, user, id, body);
    if (parts.length === 2 && method === 'DELETE') {
      const res = await db.prepare('DELETE FROM community WHERE id = ? AND user_id = ?').bind(id, user.id).run();
      if (res?.meta?.changes) await db.batch([db.prepare('DELETE FROM community_likes WHERE preset_id = ?').bind(id), db.prepare('DELETE FROM community_reports WHERE preset_id = ?').bind(id)]);
      return json({ ok: !!res?.meta?.changes });
    }
    if (parts[2] === 'like' && method === 'POST') return like(db, user, id, body.on !== false);
    if (parts[2] === 'report' && method === 'POST') return report(db, user, id, body);
  }
  return json({ ok: false, error: 'Not found.' }, 404);
}
