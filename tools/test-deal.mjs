// Checks /api/deal (functions/api/deal.js) against a stand-in for Lemon Squeezy's discounts: only
// codes listed in PRO.deals, published, live, not test mode and a percentage are offered, the first
// listed wins, and with no API key or no answer there's no deal.
//
//   node --no-warnings tools/test-deal.mjs

import http from 'node:http';
import { liveDeals, onRequestGet } from '../functions/api/deal.js';

let failed = 0;
const check = (c, m) => {
  console.log(`${c ? 'ok  ' : 'FAIL'}  ${m}`);
  if (!c) failed++;
};

const day = 864e5;
const iso = (t) => new Date(t).toISOString();
const disc = (code, a = {}) => ({ id: code, attributes: { store_id: 482323, code, name: code, amount: 40, amount_type: 'percent', status: 'published', test_mode: false, starts_at: iso(Date.now() - day), expires_at: iso(Date.now() + 3 * day), ...a } });
let DISCOUNTS = [];
let down = false;
let asked = 0;
const server = http.createServer((req, res) => {
  asked++;
  if (down) return req.socket.destroy();
  if (req.headers.authorization !== 'Bearer ls-key') {
    res.writeHead(401);
    return res.end('{}');
  }
  res.writeHead(200, { 'Content-Type': 'application/json' });
  res.end(JSON.stringify({ data: DISCOUNTS }));
});
await new Promise((r) => server.listen(0, r));
const env = { LS_API_URL: `http://127.0.0.1:${server.address().port}`, LS_API_KEY: 'ls-key' };
const LIST = [{ code: 'BLACKFRIDAY', name: 'Black Friday', everyone: true }, { code: 'HOLIDAY', name: 'Holiday deal' }];

try {
  DISCOUNTS = [disc('FREEPRO', { amount: 100 }), disc('BLACKFRIDAY'), disc('HOLIDAY', { amount: 30 })];
  let d = await liveDeals(env, LIST);
  check(d.length === 2 && d[0].code === 'BLACKFRIDAY' && d[0].percent === 40 && d[0].everyone && d[0].name === 'Black Friday', 'a listed, published code is offered with Lemon Squeezy’s percent');
  check(!d.some((x) => x.code === 'FREEPRO'), 'an unlisted code (a private 100% one) is never offered');
  check(d[0].ends > Date.now() + 2 * day, 'its end comes from Lemon Squeezy');
  DISCOUNTS = [disc('BLACKFRIDAY', { duration: 'repeating', duration_in_months: 3 })];
  d = await liveDeals(env, LIST);
  check(d[0].duration === 'repeating' && d[0].months === 3, 'how long a subscription keeps it comes from Lemon Squeezy');
  DISCOUNTS = [disc('BLACKFRIDAY')];
  check((await liveDeals(env, LIST))[0].duration === 'once', 'with no duration given, it’s the first payment only');

  DISCOUNTS = [disc('BLACKFRIDAY', { status: 'draft' }), disc('HOLIDAY', { test_mode: true })];
  check((await liveDeals(env, LIST)).length === 0, 'drafts and test-mode codes aren’t offered');
  DISCOUNTS = [disc('BLACKFRIDAY', { amount_type: 'fixed', amount: 500 }), disc('HOLIDAY', { amount: 95 })];
  check((await liveDeals(env, LIST)).length === 0, 'fixed amounts and silly percents aren’t offered');
  DISCOUNTS = [disc('blackfriday')];
  check((await liveDeals(env, LIST))[0]?.code === 'blackfriday', 'codes match whatever their case (the link carries Lemon Squeezy’s own)');

  // The endpoint: the first live one now.
  DISCOUNTS = [disc('BLACKFRIDAY', { expires_at: iso(Date.now() - 1000) }), disc('HOLIDAY', { amount: 30 })];
  let res = await onRequestGet({ env: { ...env } });
  let body = await res.json();
  check(body.deal?.code === 'HOLIDAY' && body.deal.percent === 30, 'an expired sale gives way to the next listed deal');
  check(/max-age=120/.test(res.headers.get('Cache-Control') || ''), 'the CDN keeps the answer for two minutes');
  const before = asked;
  await onRequestGet({ env });
  check(asked === before, 'Lemon Squeezy isn’t asked again within a few minutes');

  res = await onRequestGet({ env: { LS_API_URL: env.LS_API_URL } });
  check((await res.json()).deal === null, 'no API key: no deal');
  res = await onRequestGet({ env: { ...env, LS_CLOSED: '1' } });
  check((await res.json()).deal === null, 'Lemon Squeezy closed: no deal');

  down = true;
  d = await liveDeals(env, LIST).catch(() => 'threw');
  check(d === 'threw', 'Lemon Squeezy down: the lookup fails (and the endpoint keeps what it knew)');
} finally {
  server.close();
}
// The page's side (js/deal.js): a deal kept from earlier in the visit reaches every subscriber, even
// ones that subscribe after it was read (the sale didn't show on a page opened again).
{
  const store = new Map([['hueloop:deal', JSON.stringify({ at: Date.now(), deal: { code: 'BLACKFRIDAY', name: 'Black Friday', percent: 30, everyone: true, ends: Date.now() + day } })]]);
  globalThis.sessionStorage = { getItem: (k) => store.get(k) ?? null, setItem: (k, v) => store.set(k, v) };
  globalThis.fetch = async () => { throw new Error('no fetch expected'); };
  const { loadDeal, onDeal } = await import('../js/deal.js');
  const seen = [];
  loadDeal();
  onDeal((d) => seen.push(['late', d?.code]));
  await new Promise((r) => setTimeout(r, 10));
  check(seen.length === 1 && seen[0][1] === 'BLACKFRIDAY', 'a kept deal reaches a page part that subscribes after it was read');
}
console.log(failed ? `\n${failed} check(s) failed` : '\nAll deal checks passed');
process.exit(failed ? 1 : 0);
