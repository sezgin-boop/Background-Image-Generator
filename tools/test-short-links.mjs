// Checks short share links (functions/api/link and functions/d/[code].js) on a real SQLite database
// standing in for D1: a design is kept under a 7-character code, the same design gets the same code,
// /d/<code> opens it in the studio, an unknown code opens the studio as it is, and what isn't a design
// (or comes from another site) is turned away.
//
//   node tools/test-short-links.mjs

import { DatabaseSync } from 'node:sqlite';
import { onRequest } from '../functions/api/link/[[path]].js';
import { onRequestGet as openCode } from '../functions/d/[code].js';
import { encodeShare, decodeShare, hydrate, clone } from '../js/state.js';
import { SCENE_PRESETS } from '../js/presets.js';

const sql = new DatabaseSync(':memory:');
const stmt = (q, args = []) => ({
  bind: (...a) => stmt(q, a),
  first: async () => sql.prepare(q).get(...args) ?? null,
  all: async () => ({ results: sql.prepare(q).all(...args) }),
  run: async () => ({ meta: { changes: Number(sql.prepare(q).run(...args).changes) } }),
});
const env = { DB: { prepare: (q) => stmt(q), batch: async (l) => Promise.all(l.map((s) => s.run())) } };
const ORIGIN = 'http://localhost:8788';
let failed = 0;
const check = (ok, what) => {
  console.log(`${ok ? 'ok  ' : 'FAIL'} ${what}`);
  if (!ok) failed++;
};
const post = async (body, headers = {}) => {
  const res = await onRequest({ request: new Request(`${ORIGIN}/api/link`, { method: 'POST', headers: { 'Content-Type': 'application/json', Origin: ORIGIN, ...headers }, body: JSON.stringify(body) }), env, params: {} });
  return { status: res.status, data: await res.json() };
};

// A real design: a preset as the studio keeps it.
const design = { ...hydrate(clone(SCENE_PRESETS.find((p) => p.id === 'dither-copper-dots').state)), name: 'Copper' };
const data = await encodeShare(design);
const long = `https://hueloop.app/studio#${data}`;
const a = await post({ data });
check(a.status === 200 && /^[0-9A-Za-z]{7}$/.test(a.data.id), `a design gets a 7-character code (${a.data.id})`);
check(`https://hueloop.app/d/${a.data.id}`.length < 40 && long.length > 200, `the link is ${`https://hueloop.app/d/${a.data.id}`.length} characters instead of ${long.length}`);
const b = await post({ data });
check(b.data.id === a.data.id && sql.prepare('SELECT COUNT(*) AS n FROM links').get().n === 1, 'the same design gets the same code, kept once');
const other = await post({ data: await encodeShare({ ...design, name: 'Cream' }) });
check(other.data.id && other.data.id !== a.data.id, 'another design gets another code');

const got = await onRequest({ request: new Request(`${ORIGIN}/api/link/${a.data.id}`), env, params: { path: [a.data.id] } });
const gotData = (await got.json()).data;
check(got.status === 200 && gotData === data && (await decodeShare(gotData)).name === 'Copper', 'its code gives the design back');

const open = await openCode({ env, params: { code: a.data.id } });
check(open.status === 302 && open.headers.get('Location') === `/studio#${data}`, '/d/<code> opens it in the studio');
const gone = await openCode({ env, params: { code: 'Zzzzzzz' } });
check(gone.status === 302 && gone.headers.get('Location') === '/studio?link=gone', 'an unknown code opens the studio as it is');

check((await post({ data: 'not a design' })).status === 400, 'what isn’t a design is turned away');
check((await post({ data: `s=${'A'.repeat(70000)}` })).status === 400, 'so is one far too big');
check((await post({ data }, { Origin: 'https://example.com' })).status === 403, 'and a request from another site');
const off = await onRequest({ request: new Request(`${ORIGIN}/api/link`, { method: 'POST', headers: { Origin: ORIGIN }, body: JSON.stringify({ data }) }), env: {}, params: {} });
check(off.status === 503, 'without the database it says so (the app then copies the long link)');

console.log(failed ? `\n${failed} failed` : '\nAll short-link checks passed');
process.exit(failed ? 1 : 0);
