// Checks the community presets' server (functions/api/community) against a real SQLite database,
// through a stand-in for Cloudflare D1: publishing, the profile, likes, uses, reports hiding a
// preset, moderation, and what is and isn't public.
//
//   node tools/test-community.mjs

import { DatabaseSync } from 'node:sqlite';
import { onRequest, cleanLink, isHandle } from '../functions/api/community/[[path]].js';
import { sha256Hex } from '../functions/api/license.js';
import { OFFICIAL, OFFICIAL_POSTS } from '../js/community-official.js';

// ---- D1 on node:sqlite
const sqlite = new DatabaseSync(':memory:');
function d1() {
  const stmt = (sql, args = []) => ({
    bind: (...a) => stmt(sql, a),
    async first() {
      return sqlite.prepare(sql).get(...args) ?? null;
    },
    async all() {
      return { results: sqlite.prepare(sql).all(...args) };
    },
    async run() {
      const r = sqlite.prepare(sql).run(...args);
      return { meta: { changes: Number(r.changes) } };
    },
  });
  return {
    prepare: (sql) => stmt(sql),
    async batch(list) {
      const out = [];
      for (const s of list) out.push(await s.run());
      return out;
    },
  };
}
// The site's own files (Cloudflare's ASSETS binding), from this folder.
import fs from 'node:fs';
const ASSETS = {
  async fetch(u) {
    const file = new URL(`..${new URL(u).pathname}`, import.meta.url);
    if (!fs.existsSync(file)) return new Response('Not found', { status: 404 });
    return new Response(fs.readFileSync(file), { headers: { 'Content-Type': file.pathname.endsWith('.png') ? 'image/png' : 'image/webp' } });
  },
};
const env = { DB: d1(), STATS_KEY: 'r'.repeat(32), ASSETS };

let failed = 0;
const check = (c, m) => {
  console.log(`${c ? 'ok  ' : 'FAIL'}  ${m}`);
  if (!c) failed++;
};

const BASE = 'https://hueloop.app/api/community';
async function call(path, { method = 'GET', body, sid, key, ip = '1.2.3.4' } = {}) {
  const headers = { 'CF-Connecting-IP': ip, Origin: 'https://hueloop.app' };
  if (body !== undefined) headers['Content-Type'] = 'application/json';
  if (sid) headers.Authorization = `Bearer ${sid}`;
  if (key) headers.Authorization = `Bearer ${key}`;
  const request = new Request(BASE + path, { method, headers, body: body === undefined ? undefined : JSON.stringify(body) });
  const parts = new URL(request.url).pathname.replace(/^\/api\/community\/?/, '').split('/').filter(Boolean);
  const res = await onRequest({ request, env, params: { path: parts } });
  const type = res.headers.get('Content-Type') || '';
  return { status: res.status, headers: res.headers, data: type.includes('json') ? await res.json() : await res.arrayBuffer() };
}

// Two people, signed in (the accounts' tables are made by the first call).
await call('');
async function person(id, email) {
  const sid = `session-${id}-${'x'.repeat(30)}`;
  sqlite.prepare('INSERT INTO users (id, email, created) VALUES (?, ?, ?)').run(id, email, Date.now());
  sqlite.prepare('INSERT INTO sessions (id_hash, user_id, expires) VALUES (?, ?, ?)').run(await sha256Hex(sid), id, Date.now() + 864e5);
  return sid;
}
const ana = await person('u-ana', 'ana@example.com');
const ben = await person('u-ben', 'ben@example.com');
const cat = await person('u-cat', 'cat@example.com');
const dan = await person('u-dan', 'dan@example.com');

const THUMB = `data:image/jpeg;base64,${Buffer.from('fakejpegbytes'.repeat(20)).toString('base64')}`;
const AVATAR = `data:image/webp;base64,${Buffer.from('fakewebp'.repeat(10)).toString('base64')}`;
const preset = (name, extra = {}) => ({ name, description: 'Soft violet light', tag: 'glow', data: 's=abcDEF123_-xyz', thumb: THUMB, w: 800, h: 450, pro: false, motion: true, base: 'flame-orchid', ...extra });

// ---- Links and handles
check(cleanLink('instagram', '@ana.makes') === 'https://instagram.com/ana.makes', 'a bare @name becomes the Instagram address');
check(cleanLink('tiktok', 'ana') === 'https://tiktok.com/@ana', 'a TikTok name becomes its address');
check(cleanLink('instagram', 'https://evil.example/ana') === '', 'an Instagram link to another site is refused');
check(cleanLink('website', 'javascript:alert(1)') === '', 'a javascript: link is refused');
check(cleanLink('website', 'ana.studio') === 'https://ana.studio/', 'a website without https gets it');
check(isHandle('ana.makes') && !isHandle('a') && !isHandle('ana..x') && !isHandle('_ana') && !isHandle('Ana'), 'handles: 3–24 lower-case letters, numbers, dots or underscores');

// ---- Publishing needs a sign-in and a profile
let r = await call('', { method: 'POST', body: preset('Violet Hour') });
check(r.status === 401, 'publishing signed out is refused');
r = await call('', { method: 'POST', body: preset('Violet Hour'), sid: ana });
check(r.status === 400 && r.data.needsProfile, 'publishing without a profile asks for one');

r = await call('me', { method: 'PUT', body: { handle: 'hueloop', name: 'Ana' }, sid: ana });
check(r.status === 400 && r.data.field === 'handle', 'a handle that looks like the site’s own is refused');
r = await call('me', { method: 'PUT', body: { handle: '@Ana.Makes', name: 'Ana Lima', bio: 'Gradients <b>and</b> glow', links: { instagram: '@ana.makes', website: 'ana.studio' }, avatar: AVATAR }, sid: ana });
check(r.ok !== false && r.data.ok && r.data.creator.handle === 'ana.makes', 'a profile is saved with its handle in lower case');
check(r.data.creator.bio === 'Gradients band/b glow' || !/[<>]/.test(r.data.creator.bio), 'no angle brackets survive in a bio');
check(r.data.creator.links.instagram === 'https://instagram.com/ana.makes' && r.data.creator.avatar, 'its links and picture are kept');
r = await call('me', { method: 'PUT', body: { handle: 'ana.makes', name: 'Ben' }, sid: ben });
check(r.status === 409, 'someone else can’t take the same handle');
await call('me', { method: 'PUT', body: { handle: 'ben', name: 'Ben Ortiz' }, sid: ben });
await call('me', { method: 'PUT', body: { handle: 'cat', name: 'Cat' }, sid: cat });
await call('me', { method: 'PUT', body: { handle: 'dan', name: 'Dan' }, sid: dan });

r = await call('', { method: 'POST', body: preset('Violet Hour'), sid: ana });
check(r.data.ok && /^[a-f0-9]{12}$/.test(r.data.id), 'a signed-in creator publishes a preset');
const violet = r.data.id;
r = await call('', { method: 'POST', body: preset('x', { data: 'not a design' }), sid: ana });
check(r.status === 400, 'a preset without a name or a real design is refused');
r = await call('', { method: 'POST', body: preset('Pro Glass', { pro: true, tag: 'glass', description: 'Clear panes of light' }), sid: ben });
const glass = r.data.id;

// ---- Public
r = await call('?sort=new');
check(r.data.items.length === 2 && r.data.items[0].id === glass && r.data.total === 2, 'the list shows both, newest first');
check(r.data.items[1].creator.handle === 'ana.makes' && r.data.items[1].creator.avatar === true, 'each with its creator');
check(!('data' in r.data.items[0]) && !('thumb' in r.data.items[0]), 'the list carries no design or picture');
r = await call('?tag=glass');
check(r.data.items.length === 1 && r.data.items[0].pro === true, 'a collection filter, with the PRO mark');
r = await call('?q=violet');
check(r.data.items.length === 1 && r.data.items[0].name === 'Violet Hour', 'search by name');
r = await call('?q=ben');
check(r.data.items.length === 1 && r.data.items[0].id === glass, 'search by creator');
r = await call(`p/${violet}`);
check(r.data.preset.data === 's=abcDEF123_-xyz' && r.data.preset.creator.links.instagram, 'one preset comes with its design and its creator’s profile');
r = await call(`img/${violet}`);
check(r.status === 200 && r.headers.get('Content-Type') === 'image/jpeg', 'its picture is served');
r = await call('avatar/ana.makes');
check(r.status === 200 && r.headers.get('Content-Type') === 'image/webp', 'the creator’s picture is served');

// ---- Hueloop's own posts (js/community-official.js): on the wall under @hueloop, from the start
const N = OFFICIAL_POSTS.length;
const notOurs = (items) => items.filter((p) => p.creator?.handle !== OFFICIAL.handle);
r = await call('?kind=made&sort=new');
check(r.data.total === N && r.data.items.length === N && r.data.items.every((p) => p.creator.handle === 'hueloop' && p.creator.official && p.tag === 'made'), `Hueloop’s ${N} posts are on the wall, marked as Hueloop’s`);
check(r.data.items.map((p) => p.id).join() === OFFICIAL_POSTS.map((p) => p.id).join(), 'newest first, in the order they were made');
r = await call('?sort=new');
check(!r.data.items.some((p) => p.creator?.handle === 'hueloop'), 'and not among the studio’s presets');
r = await call(`img/${OFFICIAL_POSTS[0].id}`);
check(r.status === 200 && r.headers.get('Content-Type') === 'image/webp' && Buffer.from(r.data).equals(fs.readFileSync(new URL(`..${OFFICIAL_POSTS[0].pic}`, import.meta.url))), 'their pictures are copied from the site, like a shared picture');
check(OFFICIAL_POSTS.every((p) => fs.statSync(new URL(`..${p.pic}`, import.meta.url)).size * 4 / 3 < 420 * 1024), 'and each is small enough to be one');
r = await call('avatar/hueloop');
check(r.status === 200 && r.headers.get('Content-Type') === 'image/png', 'and so is Hueloop’s picture');
check(sqlite.prepare('SELECT COUNT(*) AS n FROM community_seeded').get().n === N, 'each is noted as added, so one taken down stays down');
r = await call(`p/${OFFICIAL_POSTS[0].id}`);
check(r.data.preset.data === OFFICIAL_POSTS[0].data && r.data.preset.creator.official && r.data.preset.creator.links.website === 'https://hueloop.app', 'one comes with its look, and Hueloop’s profile');
r = await call('creator/hueloop');
check(r.data.creator.official && r.data.made.length === N && r.data.items.length === 0, 'Hueloop’s page lists them');
r = await call('me', { method: 'PUT', body: { handle: 'hueloop', name: 'Not Hueloop' }, sid: dan });
check(r.status === 400 && r.data.field === 'handle', 'nobody can take the handle');

// ---- The wall: pictures made in Edit and shared (kind "made")
r = await call('', { method: 'POST', body: { kind: 'made', name: 'Neon rider', data: 's=abc', thumb: THUMB, w: 900, h: 1100 }, sid: ana });
check(r.status === 400, 'a shared picture needs a look (e=…), not a design');
r = await call('', { method: 'POST', body: { kind: 'made', name: 'Neon rider', description: 'Light letters on my car', tag: 'glow', data: 'e=eyJzdHlsZSI6ImFzY2lpIn0', thumb: THUMB, w: 900, h: 1100, base: 'ascii-color' }, sid: ana });
check(r.data.ok && /^[a-f0-9]{12}$/.test(r.data.id), 'a picture made in Edit is shared');
const madeId = r.data.id;
r = await call('?sort=new');
check(r.data.items.length === 2 && r.data.total === 2 && !r.data.items.some((p) => p.id === madeId), 'it is not listed with the studio’s presets');
r = await call('?kind=made&sort=new');
check(r.data.items[0].id === madeId && notOurs(r.data.items).length === 1 && r.data.items[0].tag === 'made' && r.data.total === N + 1 && r.data.items[0].motion === false && !r.data.items[0].creator.official, 'the wall lists it, with its maker');
r = await call('?kind=made&tag=glass');
check(notOurs(r.data.items).length === 1, 'a collection filter doesn’t apply to the wall');
r = await call(`p/${madeId}`);
check(r.data.preset.tag === 'made' && r.data.preset.data === 'e=eyJzdHlsZSI6ImFzY2lpIn0', 'one shared picture comes with its look');
r = await call('creator/ana.makes');
check(r.data.items.every((p) => p.tag !== 'made') && r.data.made.length === 1 && r.data.made[0].id === madeId, 'a creator’s page keeps presets and shared pictures apart');
r = await call('me', { sid: ana });
check(r.data.items.every((p) => p.tag !== 'made') && r.data.made.length === 1, 'and so does your own list');
r = await call(`p/${madeId}`, { method: 'PATCH', body: { name: 'Neon rider II', tag: 'glass' }, sid: ana });
r = await call(`p/${madeId}`);
check(r.data.preset.name === 'Neon rider II' && r.data.preset.tag === 'made', 'renaming one keeps it on the wall');
r = await call(`p/${madeId}`, { method: 'DELETE', sid: ana });
r = await call('?kind=made');
check(notOurs(r.data.items).length === 0, 'and it can be taken down');
r = await call('creator/ana.makes');
check(r.data.creator.name === 'Ana Lima' && r.data.items.length === 1, 'a creator’s page lists their presets');

// ---- Likes and uses
r = await call(`p/${violet}/like`, { method: 'POST', body: { on: true }, sid: ben });
check(r.data.likes === 1 && r.data.liked, 'a like counts');
r = await call(`p/${violet}/like`, { method: 'POST', body: { on: true }, sid: ben });
check(r.data.likes === 1, 'liking twice counts once');
r = await call(`p/${violet}/like`, { method: 'POST', body: { on: false }, sid: ben });
check(r.data.likes === 0, 'a like can be taken back');
await call(`p/${violet}/like`, { method: 'POST', body: { on: true }, sid: cat });
r = await call(`p/${violet}`, { sid: cat });
check(r.data.preset.liked === true, 'a preset says whether you liked it');
await call(`p/${violet}/use`, { method: 'POST' });
await call(`p/${violet}/use`, { method: 'POST' });
await call(`p/${violet}/use`, { method: 'POST', ip: '5.6.7.8' });
r = await call(`p/${violet}`);
check(r.data.preset.uses === 2, 'uses count once a minute per connection');
r = await call('?sort=top');
check(r.data.items[0].id === violet, 'Top puts the liked and used one first');

// ---- Editing and deleting are the creator's own
r = await call(`p/${violet}`, { method: 'PATCH', body: { name: 'Violet Hours', tag: 'glow' }, sid: ben });
check(r.status === 404, 'someone else can’t edit it');
r = await call(`p/${violet}`, { method: 'PATCH', body: { name: 'Violet Hours', description: 'New words', tag: 'glow' }, sid: ana });
check(r.data.ok, 'its creator can rename it');
r = await call(`p/${glass}`, { method: 'DELETE', sid: ana });
check(r.data.ok === false, 'someone else can’t delete it');

// ---- Reports: three people take it off the site until it is looked at
r = await call(`p/${violet}/report`, { method: 'POST', body: { reason: 'spam' }, sid: ana });
check(r.status === 400, 'you can’t report your own');
for (const sid of [ben, cat]) await call(`p/${violet}/report`, { method: 'POST', body: { reason: 'not nice' }, sid });
await call(`p/${violet}/report`, { method: 'POST', body: { reason: 'again' }, sid: ben });
r = await call('?sort=new');
check(r.data.items.some((p) => p.id === violet), 'two reports (one person twice) leave it up');
await call(`p/${violet}/report`, { method: 'POST', body: { reason: 'off topic' }, sid: dan });
r = await call('?sort=new');
check(!r.data.items.some((p) => p.id === violet), 'the third person’s report takes it off the list');
r = await call(`p/${violet}`);
check(r.status === 404, 'and off its own page');
r = await call(`p/${violet}`, { sid: ana });
check(r.data.preset?.status === 'hidden', 'its creator still sees it, marked as hidden');

// ---- Review with the stats key
r = await call('review', { key: 'wrong'.repeat(7) });
check(r.status === 401, 'review needs the stats key');
r = await call('review', { key: env.STATS_KEY });
check(r.data.flagged[0].id === violet && r.data.flagged[0].status === 'hidden' && r.data.reasons.length >= 3, 'review lists the hidden one first, with the reasons');
await call('review', { method: 'POST', body: { id: violet, action: 'restore' }, key: env.STATS_KEY });
r = await call('?sort=new');
check(r.data.items.some((p) => p.id === violet), 'putting it back shows it again');
r = await call(`p/${violet}`);
check(r.data.preset.uses === 2 && r.data.preset.likes === 1, 'with its likes and uses');
await call('review', { method: 'POST', body: { handle: 'ben', action: 'hide' }, key: env.STATS_KEY });
r = await call('?sort=new');
check(!r.data.items.some((p) => p.id === glass), 'a hidden creator’s presets leave the list');
r = await call('creator/ben');
check(r.status === 404, 'and their page');
r = await call('', { method: 'POST', body: preset('Again'), sid: ben });
check(r.status === 403, 'and they can’t publish');
await call('review', { method: 'POST', body: { id: violet, action: 'remove' }, key: env.STATS_KEY });
r = await call(`img/${violet}`);
check(r.status === 404, 'a removed preset’s picture is gone');

// ---- Your own
r = await call('me', { sid: ana });
check(r.data.creator.handle === 'ana.makes' && r.data.items.length === 1 && r.data.items[0].status === 'removed', 'your profile lists your presets with their state');
r = await call(`p/${violet}`, { method: 'DELETE', sid: ana });
check(r.data.ok, 'and you can delete one');
r = await call('me', { sid: cat });
check(r.data.liked.length === 0, 'its likes go with it');

// ---- From another site
r = await call('', { method: 'POST', body: preset('x'), sid: ana, ip: '9.9.9.9' });
const other = await onRequest({ request: new Request(BASE, { method: 'POST', headers: { Origin: 'https://evil.example', 'Content-Type': 'application/json', Authorization: `Bearer ${ana}` }, body: '{}' }), env, params: { path: [] } });
check(other.status === 403, 'a request from another site is refused');

console.log(failed ? `\n${failed} failed` : '\nthe community works');
process.exit(failed ? 1 : 0);
