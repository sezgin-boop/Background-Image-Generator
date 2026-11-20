// Cloudflare Pages Function at /api/news/*: news emails to the people who asked for them.
//
//   GET  unsubscribe?t=<secret>   a page with one button that unsubscribes (a link checker opening
//                                 the link doesn't unsubscribe anyone)
//   POST unsubscribe?t=<secret>   unsubscribes at once: the button above, and the one-click
//                                 unsubscribe mail apps send (List-Unsubscribe-Post)
//   GET  admin                    for hueloop.app/stats (Authorization: Bearer <STATS_KEY>): how many
//                                 people get news, and the news sent so far
//   POST admin {action: 'test', to, mail}         send the email to one address first, to look at it
//   POST admin {action: 'send', mail, expect}     start sending to everyone (expect: the count shown,
//                                                 so a send never goes to more people than you saw)
//   POST admin {action: 'continue', id}           send the next part (the page calls it until done)
//
// See functions/api/mail.js for the consent records and the email itself. Settings: DB, RESEND_API_KEY
// (as for accounts), STATS_KEY, and optionally NEWS_FROM and MAIL_ADDRESS.

import { json } from '../license.js';
import { sameKey } from '../stats.js';
import { ready } from '../account/[[path]].js';
import { readyMail, unsubscribe, subscriberCount, subscribers, cleanMail, newsEmail, sendBatch, newsFrom } from '../mail.js';

const BATCH = 100; // Resend takes up to 100 emails per request
const BATCHES_PER_CALL = 8; // then the page asks for the next part (a function has a limited time)
const PAUSE_MS = 600; // Resend allows about 2 requests a second

const sleep = (ms) => new Promise((r) => setTimeout(r, ms));

function page(title, message, form = '') {
  const html = `<!doctype html><html lang="en"><head><meta charset="utf-8"><meta name="viewport" content="width=device-width, initial-scale=1">
<meta name="robots" content="noindex"><title>${title} · Hueloop</title>
<style>body{margin:0;min-height:100vh;display:grid;place-items:center;background:#0b0b10;color:#e6e6ee;font:16px/1.6 -apple-system,Segoe UI,Roboto,Arial,sans-serif;padding:24px;box-sizing:border-box}
main{max-width:420px;text-align:center}.wm{font-size:28px;font-weight:900;letter-spacing:-.02em;color:#fff;text-decoration:none}
h1{font-size:22px;margin:26px 0 8px;color:#fff}p{color:#b9b9c6;margin:0 0 20px}
button{font:inherit;font-weight:600;color:#fff;border:0;border-radius:10px;padding:12px 22px;background:linear-gradient(90deg,#8b5cf6,#f43f8e);cursor:pointer}
a.back{color:#c4a8ff}</style></head><body><main><a class="wm" href="/">hueloop</a><h1>${title}</h1><p>${message}</p>${form}</main></body></html>`;
  return new Response(html, { headers: { 'Content-Type': 'text/html; charset=utf-8', 'Cache-Control': 'no-store', 'X-Robots-Tag': 'noindex' } });
}
const escHtml = (s) => String(s).replace(/[&<>"']/g, (c) => ({ '&': '&amp;', '<': '&lt;', '>': '&gt;', '"': '&quot;', "'": '&#39;' })[c]);

async function unsubscribeRoute(request, env) {
  const url = new URL(request.url);
  const secret = url.searchParams.get('t') || '';
  if (!env.DB) return page('Something went wrong', 'Please try again later.');
  await ready(env.DB);
  if (request.method === 'POST') {
    const email = await unsubscribe(env.DB, secret);
    if (!email) return page('This link doesn’t work', 'It may be from an old email. Sign in to Hueloop and turn news off in the account menu instead.', '<a class="back" href="/studio">Open Hueloop</a>');
    return page('You’re unsubscribed', `${escHtml(email)} won’t get news from Hueloop any more. Sign-in codes still arrive when you ask for them. Changed your mind? Turn news on again in the account menu.`, '<a class="back" href="/">Back to Hueloop</a>');
  }
  return page('Unsubscribe from Hueloop news?', 'You won’t get emails about new presets and updates any more.',
    `<form method="post" action="/api/news/unsubscribe?t=${encodeURIComponent(secret)}"><button type="submit">Unsubscribe</button></form>`);
}

/** Send the next part of a send: up to BATCHES_PER_CALL batches, from where it stopped. */
async function sendPart(env, db, origin, sendRow) {
  const mail = JSON.parse(sendRow.data);
  let cursor = sendRow.cursor;
  let sent = sendRow.sent;
  for (let b = 0; b < BATCHES_PER_CALL; b++) {
    const people = await subscribers(db, cursor, BATCH);
    if (!people.length) {
      await db.prepare("UPDATE mail_sends SET done = 1, error = '' WHERE id = ?").bind(sendRow.id).run();
      return { id: sendRow.id, sent, done: true };
    }
    const emails = people.map((p) => ({ from: newsFrom(env), to: [p.email], ...newsEmail(env, origin, mail, `${origin}/api/news/unsubscribe?t=${p.unsub}`) }));
    try {
      await sendBatch(env, emails);
    } catch (e) {
      await db.prepare('UPDATE mail_sends SET error = ? WHERE id = ?').bind(String(e.message).slice(0, 300), sendRow.id).run();
      return { id: sendRow.id, sent, done: false, error: e.message };
    }
    cursor = people[people.length - 1].id;
    sent += people.length;
    await db.prepare("UPDATE mail_sends SET cursor = ?, sent = ?, error = '' WHERE id = ?").bind(cursor, sent, sendRow.id).run();
    if (people.length < BATCH) {
      await db.prepare('UPDATE mail_sends SET done = 1 WHERE id = ?').bind(sendRow.id).run();
      return { id: sendRow.id, sent, done: true };
    }
    await sleep(PAUSE_MS);
  }
  return { id: sendRow.id, sent, done: false };
}

async function admin(request, env) {
  if (!env.STATS_KEY) return json({ ok: false, error: 'Not found.' }, 404);
  const key = (request.headers.get('Authorization') || '').replace(/^Bearer\s+/i, '');
  if (!sameKey(key, env.STATS_KEY)) return json({ ok: false, error: 'That key isn’t right.' }, 401);
  const db = env.DB;
  if (!db) return json({ ok: false, error: 'No database is connected (DB).' }, 503);
  await ready(db);
  await readyMail(db);
  const origin = new URL(request.url).origin;
  const canSend = !!env.RESEND_API_KEY;
  if (request.method === 'GET') {
    const sends = (await db.prepare('SELECT id, subject, created, sent, done, error FROM mail_sends ORDER BY created DESC LIMIT 20').all()).results || [];
    return json({ ok: true, subscribers: await subscriberCount(db), sends, canSend, address: !!env.MAIL_ADDRESS, from: newsFrom(env) });
  }
  if (!(request.headers.get('Content-Type') || '').includes('application/json')) return json({ ok: false, error: 'Bad request.' }, 415);
  const body = await request.json().catch(() => ({}));
  if (!canSend) return json({ ok: false, error: 'Emails can’t be sent: RESEND_API_KEY isn’t set.' }, 503);
  if (body.action === 'continue') {
    const row = await db.prepare('SELECT * FROM mail_sends WHERE id = ?').bind(String(body.id || '')).first();
    if (!row) return json({ ok: false, error: 'That send isn’t here.' }, 404);
    if (row.done) return json({ ok: true, id: row.id, sent: row.sent, done: true });
    const r = await sendPart(env, db, origin, row);
    return json({ ok: !r.error, ...r }, r.error ? 502 : 200);
  }
  let mail;
  try {
    mail = cleanMail(body.mail);
  } catch (e) {
    return json({ ok: false, error: e.message }, 400);
  }
  if (body.action === 'test') {
    const to = String(body.to || '').trim().toLowerCase();
    if (!/^[^\s@]+@[^\s@]+\.[^\s@]{2,}$/.test(to)) return json({ ok: false, error: 'Type the address to send the test to.' }, 400);
    try {
      await sendBatch(env, [{ from: newsFrom(env), to: [to], ...newsEmail(env, origin, { ...mail, subject: `[Test] ${mail.subject}` }, `${origin}/api/news/unsubscribe?t=test-link-does-nothing`) }]);
    } catch (e) {
      return json({ ok: false, error: e.message }, 502);
    }
    return json({ ok: true, tested: to });
  }
  if (body.action === 'send') {
    const count = await subscriberCount(db);
    if (!count) return json({ ok: false, error: 'Nobody has asked for news yet.' }, 400);
    // The count you saw on the page: if more people subscribed since, look again first.
    if (Number(body.expect) !== count) return json({ ok: false, error: `${count} people get news now, not ${body.expect}. Look at the number again and send.`, subscribers: count }, 409);
    const id = crypto.randomUUID();
    await db.prepare('INSERT INTO mail_sends (id, subject, data, created) VALUES (?, ?, ?, ?)').bind(id, mail.subject, JSON.stringify(mail), Date.now()).run();
    const row = await db.prepare('SELECT * FROM mail_sends WHERE id = ?').bind(id).first();
    const r = await sendPart(env, db, origin, row);
    return json({ ok: !r.error, total: count, ...r }, r.error ? 502 : 200);
  }
  return json({ ok: false, error: 'Bad request.' }, 400);
}

export async function onRequest({ request, env, params }) {
  const route = (Array.isArray(params.path) ? params.path : [params.path]).filter(Boolean).join('/');
  if (route === 'unsubscribe' && (request.method === 'GET' || request.method === 'POST')) return unsubscribeRoute(request, env);
  if (route === 'admin' && (request.method === 'GET' || request.method === 'POST')) return admin(request, env);
  return json({ ok: false, error: 'Not found.' }, 404);
}
