// Checks news emails (functions/api/mail.js, functions/api/news, and the boxes in functions/api/account)
// on a real SQLite database standing in for D1, with Resend replaced by a stand-in that keeps what it
// was asked to send: consent is opt-in and recorded with its words, not ticking the box again doesn't
// unsubscribe anyone, the account menu turns news on and off, someone using an access link can't,
// unsubscribe links work (and a link checker opening one doesn't unsubscribe), the email's sign-in
// link opens the app it was asked from, and sending from /stats reaches everyone once, with each
// person's own unsubscribe link, carrying on where it stopped after a failure.
//
//   node tools/test-news.mjs

import { DatabaseSync } from 'node:sqlite';
import { onRequest as account } from '../functions/api/account/[[path]].js';
import { onRequest as news } from '../functions/api/news/[[path]].js';

function d1() {
  const sql = new DatabaseSync(':memory:');
  const stmt = (q, args = []) => ({
    bind: (...a) => stmt(q, a),
    first: async () => sql.prepare(q).get(...args) ?? null,
    all: async () => ({ results: sql.prepare(q).all(...args) }),
    run: async () => ({ meta: { changes: Number(sql.prepare(q).run(...args).changes) } }),
  });
  return { sql, prepare: (q) => stmt(q), batch: async (list) => Promise.all(list.map((s) => s.run())) };
}

const db = d1();
const ORIGIN = 'http://localhost:8788';
const STATS_KEY = 'k'.repeat(40);
const env = { DB: db, DEV_SHOW_LOGIN_CODE: '1', STATS_KEY, RESEND_API_KEY: 're_test', MAIL_ADDRESS: 'Hueloop, Test Street 1, Testtown' };
let failed = 0;
const check = (ok, what) => {
  console.log(`${ok ? 'ok  ' : 'FAIL'} ${what}`);
  if (!ok) failed++;
};

// Resend, stood in for: what was sent, and a switch to make the next batch fail.
const outbox = [];
let failNext = 0;
const realFetch = globalThis.fetch;
globalThis.fetch = async (url, opts = {}) => {
  const u = String(url);
  if (u.startsWith('https://api.resend.com/')) {
    if (failNext > 0) {
      failNext--;
      return new Response('{"message":"rate limited"}', { status: 429 });
    }
    const body = JSON.parse(opts.body);
    for (const m of Array.isArray(body) ? body : [body]) outbox.push(m);
    return new Response('{"data":[]}', { status: 200 });
  }
  return realFetch(url, opts);
};

async function call(handler, base, path, { method = 'GET', body, cookie, token, headers = {}, rawBody } = {}) {
  const h = { ...headers };
  if (body) h['Content-Type'] = 'application/json';
  if (cookie) h.Cookie = `hl_session=${cookie}`;
  if (token) h.Authorization = `Bearer ${token}`;
  const res = await handler({
    request: new Request(`${ORIGIN}${base}${path}`, { method, headers: h, body: rawBody ?? (body ? JSON.stringify(body) : undefined) }),
    env,
    params: { path: path.split('?')[0].split('/') },
  });
  const cookieOut = (res.headers.get('Set-Cookie') || '').match(/hl_session=([^;]*)/)?.[1];
  const text = await res.text();
  let data = null;
  try {
    data = JSON.parse(text);
  } catch {
    /* a page */
  }
  return { status: res.status, data, text, cookie: cookieOut };
}
const api = (path, o) => call(account, '/api/account/', path, o);
const newsApi = (path, o) => call(news, '/api/news/', path, o);

async function signIn(email, boxes = {}) {
  const s = await api('start', { method: 'POST', body: { email, ...boxes } });
  const v = await api('verify', { method: 'POST', body: { email, code: s.data.dev.code } });
  return v;
}
const consents = (email) => db.sql.prepare('SELECT c.* FROM mail_consents c JOIN users u ON u.id = c.user_id WHERE u.email = ? ORDER BY c.at').all(email);

// ---- Signing in with the boxes.
const ann = await signIn('ann@example.com', { news: true, terms: true });
check(ann.data.signedIn && ann.data.news === true, 'ticking the news box signs up for news');
const annRecords = consents('ann@example.com');
check(annRecords.some((c) => c.kind === 'terms' && c.value === 1 && c.wording === 'terms-v1') && annRecords.some((c) => c.kind === 'news' && c.value === 1 && c.source === 'signin' && c.wording === 'news-v1'), 'agreeing to the Terms and to news are both recorded, with the words shown');

const bob = await signIn('bob@example.com', { news: false, terms: true });
check(bob.data.news === false, 'not ticking it is a no, so nobody asks again');

const old = await signIn('old@example.com');
check(old.data.news === null, 'an account never asked says so (null): the card asks once');

const annAgain = await signIn('ann@example.com', { news: false, terms: true });
check(annAgain.data.news === true, 'signing in on another device without ticking it again doesn’t unsubscribe');

// ---- The account menu.
const off = await api('news', { method: 'PUT', body: { on: false }, cookie: ann.cookie });
const me = await api('me', { cookie: ann.cookie });
check(off.data.ok && me.data.news === false, 'the account menu turns news off');
await api('news', { method: 'PUT', body: { on: true }, cookie: ann.cookie });
check((await api('me', { cookie: ann.cookie })).data.news === true, 'and on again');
const said = await api('news', { method: 'PUT', body: { on: true, source: 'prompt' }, cookie: old.cookie });
check(said.data.news === true && consents('old@example.com').at(-1).wording === 'news-prompt-v1', 'a yes on the card is kept with the card’s words');
check((await api('news', { method: 'PUT', body: { on: 'yes' }, cookie: ann.cookie })).status === 400, 'only true or false');
check((await api('news', { method: 'PUT', body: { on: true } })).status === 401, 'signed out: no');

// Someone using the owner's access link doesn't see or change the owner's email choices.
const link = await api('access-links', { method: 'POST', body: { label: 'Editor', days: 7 }, cookie: ann.cookie });
const editor = await api('access', { method: 'POST', body: { token: link.data.url.split('#access=')[1] } });
check(editor.data.signedIn && !('news' in editor.data), 'an access link’s user doesn’t see the owner’s news choice');
check((await api('news', { method: 'PUT', body: { on: false }, cookie: editor.cookie })).status === 403, 'and can’t change it');

// ---- The email's sign-in link opens the app the code was asked from.
const live = { ...env, DEV_SHOW_LOGIN_CODE: '0' };
const sent = await account({ request: new Request(`${ORIGIN}/api/account/start`, { method: 'POST', headers: { 'Content-Type': 'application/json' }, body: JSON.stringify({ email: 'cat@example.com', app: 'edit', terms: true }) }), env: live, params: { path: ['start'] } });
const signInMail = outbox.pop();
check(sent.status === 200 && /\/edit\?signin=/.test(signInMail?.text || ''), 'asked from Edit, the email’s link opens Edit');
outbox.length = 0;

// ---- Unsubscribe links.
const annUnsub = db.sql.prepare('SELECT p.unsub FROM mail_prefs p JOIN users u ON u.id = p.user_id WHERE u.email = ?').get('ann@example.com').unsub;
const look = await newsApi(`unsubscribe?t=${annUnsub}`);
check(look.status === 200 && /<form method="post"/.test(look.text) && (await api('me', { cookie: ann.cookie })).data.news === true, 'opening the link shows a button and unsubscribes nobody (link checkers open links)');
const oneClick = await newsApi(`unsubscribe?t=${annUnsub}`, { method: 'POST', headers: { 'Content-Type': 'application/x-www-form-urlencoded' }, rawBody: 'List-Unsubscribe=One-Click' });
check(oneClick.status === 200 && /unsubscribed/.test(oneClick.text) && (await api('me', { cookie: ann.cookie })).data.news === false, 'the one-click POST (mail apps) and the button unsubscribe at once');
check(consents('ann@example.com').at(-1).source === 'unsubscribe', 'and it is recorded');
const bad = await newsApi('unsubscribe?t=not-a-real-secret-at-all', { method: 'POST' });
check(bad.status === 200 && /doesn’t work/.test(bad.text), 'a link that isn’t ours says so');
await api('news', { method: 'PUT', body: { on: true }, cookie: ann.cookie });

// ---- Sending from /stats.
check((await newsApi('admin')).status === 401, 'the admin side needs the stats key');
check((await newsApi('admin', { token: 'x'.repeat(40) })).status === 401, 'the right stats key');
// 248 more people who said yes (ann and old already did): 250 in all, three batches of up to 100.
for (let i = 0; i < 248; i++) {
  const id = `zz-${String(i).padStart(4, '0')}`;
  db.sql.prepare('INSERT INTO users (id, email, created) VALUES (?, ?, ?)').run(id, `p${i}@example.com`, Date.now());
  db.sql.prepare("INSERT INTO mail_prefs (user_id, news, changed, source, unsub) VALUES (?, 1, ?, 'signin', ?)").run(id, Date.now(), `unsub-${id}-${'x'.repeat(20)}`);
}
const info = await newsApi('admin', { token: STATS_KEY });
check(info.data.ok && info.data.subscribers === 250 && info.data.address === true, '/stats sees 250 people who get news');

const mail = { subject: 'New presets', heading: 'Fresh presets', body: 'Hello.\n\nNew presets are in: https://hueloop.app/studio', button: 'See them', url: 'https://hueloop.app/studio' };
check((await newsApi('admin', { method: 'POST', token: STATS_KEY, body: { action: 'test', to: 'me@example.com', mail: { ...mail, button: 'x', url: 'http://not-https' } } })).status === 400, 'a button needs an https address');
const test = await newsApi('admin', { method: 'POST', token: STATS_KEY, body: { action: 'test', to: 'me@example.com', mail } });
check(test.data.ok && outbox.length === 1 && outbox[0].to[0] === 'me@example.com' && outbox[0].subject === '[Test] New presets', 'a test goes to one address, marked as a test');
outbox.length = 0;

const wrongCount = await newsApi('admin', { method: 'POST', token: STATS_KEY, body: { action: 'send', mail, expect: 200 } });
check(wrongCount.status === 409 && outbox.length === 0, 'a send never goes out when the count changed since it was shown');

failNext = 0;
// The second batch fails: the send stops after the first 100, then carries on.
let calls = 0;
const before = globalThis.fetch;
globalThis.fetch = async (url, opts) => {
  if (String(url).startsWith('https://api.resend.com/') && ++calls === 2) failNext = 1;
  return before(url, opts);
};
const first = await newsApi('admin', { method: 'POST', token: STATS_KEY, body: { action: 'send', mail, expect: 250 } });
check(first.status === 502 && first.data.sent === 100 && outbox.length === 100, 'a failed batch stops the send after the people already sent to');
globalThis.fetch = before;
const rest = await newsApi('admin', { method: 'POST', token: STATS_KEY, body: { action: 'continue', id: first.data.id } });
check(rest.data.ok && rest.data.done && rest.data.sent === 250, 'carrying on sends the rest');
const to = outbox.map((m) => m.to[0]);
check(to.length === 250 && new Set(to).size === 250, 'everyone got it exactly once');
check(!to.includes('bob@example.com'), 'nobody who said no');
const one = outbox.find((m) => m.to[0] === 'p7@example.com');
check(one.headers['List-Unsubscribe'] === `<${ORIGIN}/api/news/unsubscribe?t=unsub-zz-0007-${'x'.repeat(20)}>` && one.headers['List-Unsubscribe-Post'] === 'List-Unsubscribe=One-Click', 'each email has its own one-click unsubscribe header');
check(one.html.includes('/api/news/unsubscribe?t=unsub-zz-0007-') && one.html.includes('Test Street 1') && one.text.includes('Unsubscribe:'), 'and an unsubscribe link and the postal address in the email itself');
check(one.html.includes('<a href="https://hueloop.app/studio"') && !one.html.includes('<script'), 'links in the message are linked, and nothing in it runs');
const done = await newsApi('admin', { token: STATS_KEY });
check(done.data.sends[0].done === 1 && done.data.sends[0].sent === 250, 'the send is listed as done, with its count');

globalThis.fetch = realFetch;
console.log(failed ? `\n${failed} failed` : '\nall passed');
process.exit(failed ? 1 : 0);
