// Checks access links (functions/api/account, "access links") on a real SQLite database standing in
// for D1: the owner makes a link, someone signs in with it (cookie and panel token), uses the account,
// can't manage links or the license, and taking the link back signs them out; a link past its date
// doesn't work.
//
//   node tools/test-access-links.mjs

import { DatabaseSync } from 'node:sqlite';
import { onRequest } from '../functions/api/account/[[path]].js';

// D1's API over node:sqlite: prepare().bind().first() / all() / run(), and batch().
function d1() {
  const sql = new DatabaseSync(':memory:');
  const stmt = (q, args = []) => ({
    bind: (...a) => stmt(q, a),
    first: async () => sql.prepare(q).get(...args) ?? null,
    all: async () => ({ results: sql.prepare(q).all(...args) }),
    run: async () => ({ meta: { changes: Number(sql.prepare(q).run(...args).changes) } }),
  });
  return {
    sql,
    prepare: (q) => stmt(q),
    batch: async (list) => Promise.all(list.map((s) => s.run())),
  };
}

const db = d1();
const env = { DB: db, DEV_SHOW_LOGIN_CODE: '1' };
const ORIGIN = 'http://localhost:8788';
let failed = 0;
const check = (ok, what) => {
  console.log(`${ok ? 'ok  ' : 'FAIL'} ${what}`);
  if (!ok) failed++;
};

async function api(path, { method = 'GET', body, cookie, token } = {}) {
  const headers = {};
  if (body) headers['Content-Type'] = 'application/json';
  if (cookie) headers.Cookie = `hl_session=${cookie}`;
  if (token) headers.Authorization = `Bearer ${token}`;
  const res = await onRequest({
    request: new Request(`${ORIGIN}/api/account/${path}`, { method, headers, body: body ? JSON.stringify(body) : undefined }),
    env,
    params: { path: path.split('?')[0].split('/') },
  });
  const cookieOut = (res.headers.get('Set-Cookie') || '').match(/hl_session=([^;]*)/)?.[1];
  return { status: res.status, data: await res.json(), cookie: cookieOut };
}

// The owner signs in with an email code.
const started = await api('start', { method: 'POST', body: { email: 'owner@example.com' } });
const owner = (await api('verify', { method: 'POST', body: { email: 'owner@example.com', code: started.data.dev.code } })).cookie;
check(!!owner, 'the owner signs in with a code');

// Makes a link for their editor.
const made = await api('access-links', { method: 'POST', body: { label: 'Editor', days: 30 }, cookie: owner });
const url = made.data.url || '';
const token = url.split('#access=')[1] || '';
check(made.data.ok && url.startsWith(`${ORIGIN}/studio#access=`) && token.length >= 20, 'the owner makes a link (…/studio#access=<token>)');
check(made.data.link.expires - made.data.link.created === 30 * 24 * 3600e3, 'it works for the days chosen');
const stored = db.sql.prepare('SELECT token_hash FROM access_links').get();
check(stored && !stored.token_hash.includes(token), 'only the token’s hash is kept');

// The editor opens it on the site (a cookie) and in a panel (a token).
const site = await api('access', { method: 'POST', body: { token } });
check(site.data.signedIn && site.data.email === 'owner@example.com' && site.data.viaLink === true && !!site.cookie, 'the editor signs in with the link on the site');
const panel = await api('access', { method: 'POST', body: { token, client: 'token' } });
check(panel.data.signedIn && !!panel.data.sessionToken, 'and in a panel, with a session token');
const me = await api('me', { cookie: site.cookie });
check(me.data.signedIn && me.data.viaLink === true, '/me says the session came from a link');
const ownerMe = await api('me', { cookie: owner });
check(ownerMe.data.signedIn && !ownerMe.data.viaLink, 'the owner’s own session doesn’t');

// The editor uses the account: saved designs, sends to the panel.
const saved = await api('designs/abcdefgh12', { method: 'PUT', body: { name: 'For a video', data: 's=AbC' }, cookie: owner });
const list = await api('designs', { token: panel.data.sessionToken });
check(saved.data.ok && list.data.designs?.length === 1, 'the editor sees the owner’s saved designs');
const sent = await api('send/ae', { method: 'PUT', body: { name: 'Bg', data: 's=XyZ' }, cookie: site.cookie });
const got = await api('send/ae?after=0', { token: panel.data.sessionToken });
check(sent.data.ok && got.data.send?.name === 'Bg', 'the editor sends from the site to their panel');

// …but can't manage links or the license.
check((await api('access-links', { cookie: site.cookie })).status === 403, 'the editor can’t list the links');
check((await api('access-links', { method: 'POST', body: { label: 'Me too' }, cookie: site.cookie })).status === 403, 'or make one');
check((await api('license', { method: 'DELETE', body: {}, cookie: site.cookie })).status === 403, 'or remove the license');

// The owner sees when it was used, then takes it back.
const links = await api('access-links', { cookie: owner });
check(links.data.links?.length === 1 && links.data.links[0].last_used > 0 && !('token_hash' in links.data.links[0]), 'the owner sees the link and when it was last used');
const del = await api(`access-links/${made.data.link.id}`, { method: 'DELETE', body: {}, cookie: owner });
check(del.data.ok, 'the owner takes it back');
check(!(await api('me', { cookie: site.cookie })).data.signedIn, 'the editor’s site session ends');
check(!(await api('me', { token: panel.data.sessionToken })).data.signedIn, 'and their panel session');
check((await api('me', { cookie: owner })).data.signedIn, 'the owner stays signed in');
const again = await api('access', { method: 'POST', body: { token } });
check(!again.data.signedIn && again.status === 400, 'the link no longer works');

// A link past its date doesn't work, and a bad token is turned away.
const old = await api('access-links', { method: 'POST', body: { label: 'Old', days: 7 }, cookie: owner });
db.sql.prepare('UPDATE access_links SET expires = ? WHERE id = ?').run(Date.now() - 1000, old.data.link.id);
check(!(await api('access', { method: 'POST', body: { token: old.data.url.split('#access=')[1] } })).data.signedIn, 'a link past its date doesn’t work');
check((await api('access', { method: 'POST', body: { token: 'not-a-token' } })).status === 400, 'a bad token is turned away');

// Signing out of a link session clears it.
const fresh = await api('access-links', { method: 'POST', body: { label: 'Fresh', days: 7 }, cookie: owner });
const s2 = await api('access', { method: 'POST', body: { token: fresh.data.url.split('#access=')[1] } });
await api('logout', { method: 'POST', body: {}, cookie: s2.cookie });
check(!(await api('me', { cookie: s2.cookie })).data.signedIn && !db.sql.prepare('SELECT COUNT(*) AS n FROM link_sessions').get().n, 'signing out of a link session clears it');

console.log(failed ? `\n${failed} failed` : '\nAll access-link checks passed');
process.exit(failed ? 1 : 0);
