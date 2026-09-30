// Cloudflare Pages Function at /api/feedback: messages from the Contact button in the studio and in
// Layouts (an idea, a bug report or a question). Each is kept in the database (the feedback table,
// when DB is bound) and emailed to FEEDBACK_TO, with the sender's address as Reply-To so a reply goes
// straight back to them (when RESEND_API_KEY is set). With neither, it answers 503 and the app opens
// the person's own email app instead.
//
// Settings (Cloudflare → your Pages project → Settings), shared with accounts:
//   DB              the D1 database binding (optional here: without it messages are only emailed)
//   RESEND_API_KEY  (secret) sends the messages by email
//   EMAIL_FROM      optional sender, e.g. "Hueloop <login@hueloop.app>" (a domain verified in Resend)
//   FEEDBACK_TO     optional: where messages go (default: the contact address on the legal pages)

import { json, fromOwnSite, sha256Hex } from './license.js';

const KINDS = { idea: 'Idea', bug: 'Bug report', question: 'Question' };
const DEFAULT_TO = 'sezginkyazim@gmail.com';
const PER_HOUR = 6; // messages an hour from one connection

const clean = (v, n) => (typeof v === 'string' ? v.replace(/\r\n?/g, '\n').replace(/[\u0000-\u0008\u000b-\u001f\u007f]/g, '').trim().slice(0, n) : '');
const validEmail = (e) => e.length <= 254 && /^[^\s@]+@[^\s@]+\.[^\s@]{2,}$/.test(e);
const esc = (s) => s.replace(/[&<>"']/g, (c) => ({ '&': '&amp;', '<': '&lt;', '>': '&gt;', '"': '&quot;', "'": '&#39;' })[c]);

const SCHEMA = [
  `CREATE TABLE IF NOT EXISTS feedback (
    id TEXT PRIMARY KEY, created INTEGER NOT NULL, kind TEXT NOT NULL, message TEXT NOT NULL,
    email TEXT, details TEXT, app TEXT, sent INTEGER NOT NULL DEFAULT 0)`,
  'CREATE TABLE IF NOT EXISTS feedback_throttle (k TEXT PRIMARY KEY, count INTEGER NOT NULL, reset INTEGER NOT NULL)',
];
let schemaReady = null;
function ready(db) {
  schemaReady ||= db.batch(SCHEMA.map((q) => db.prepare(q))).catch((e) => {
    schemaReady = null;
    throw e;
  });
  return schemaReady;
}

async function tooMany(db, k) {
  const t = Date.now();
  const row = await db.prepare('SELECT count, reset FROM feedback_throttle WHERE k = ?').bind(k).first();
  if (!row || row.reset < t) {
    await db.prepare('INSERT OR REPLACE INTO feedback_throttle (k, count, reset) VALUES (?, 1, ?)').bind(k, t + 3600e3).run();
    return false;
  }
  if (row.count >= PER_HOUR) return true;
  await db.prepare('UPDATE feedback_throttle SET count = count + 1 WHERE k = ?').bind(k).run();
  return false;
}

async function sendEmail(env, { kind, message, email, details, app }) {
  const label = KINDS[kind];
  const first = message.split('\n')[0].slice(0, 70);
  const where = app === 'layouts' ? 'Layouts' : 'Studio';
  const text = `${message}\n\n— ${label} from ${email || 'someone who left no email'} · ${where}${details ? `\n\n${details}` : ''}`;
  const html = `<!doctype html><html><body style="margin:0;font-family:-apple-system,Segoe UI,Roboto,Arial,sans-serif;color:#1a1a22">
<div style="max-width:560px;margin:0 auto;padding:24px">
<p style="margin:0 0 14px;font-size:13px;color:#6b6b78">${esc(label)} · ${esc(where)} · ${email ? `<a href="mailto:${esc(email)}">${esc(email)}</a>` : 'no email left'}</p>
<div style="white-space:pre-wrap;font-size:15px;line-height:1.55">${esc(message)}</div>
${details ? `<pre style="margin-top:22px;padding:12px;border-radius:8px;background:#f3f3f6;font-size:12px;line-height:1.5;white-space:pre-wrap;color:#44444f">${esc(details)}</pre>` : ''}
</div></body></html>`;
  const res = await fetch('https://api.resend.com/emails', {
    method: 'POST',
    headers: { Authorization: `Bearer ${env.RESEND_API_KEY}`, 'Content-Type': 'application/json' },
    body: JSON.stringify({
      from: env.EMAIL_FROM || 'Hueloop <login@hueloop.app>',
      to: [env.FEEDBACK_TO || DEFAULT_TO],
      ...(email ? { reply_to: email } : {}),
      subject: `[Hueloop ${label}] ${first}`,
      text,
      html,
    }),
  });
  if (!res.ok) throw new Error(`email ${res.status}`);
}

export async function onRequestPost({ request, env }) {
  if (!fromOwnSite(request)) return json({ ok: false, error: 'Not allowed.' }, 403);
  if (!(request.headers.get('Content-Type') || '').includes('application/json')) return json({ ok: false, error: 'Bad request.' }, 415);
  let body;
  try {
    body = (await request.json()) || {};
  } catch {
    return json({ ok: false, error: 'Bad request.' }, 400);
  }
  // A field people never see: bots fill in everything.
  if (body.website) return json({ ok: true });
  const kind = KINDS[body.kind] ? body.kind : 'question';
  const message = clean(body.message, 5000);
  if (message.length < 3) return json({ ok: false, error: 'Please write a few words first.' }, 400);
  const email = clean(body.email, 254).toLowerCase();
  if (email && !validEmail(email)) return json({ ok: false, error: 'That email address doesn’t look right.' }, 400);
  const details = clean(body.details, 2000);
  const app = body.app === 'layouts' ? 'layouts' : 'studio';

  const db = env.DB;
  if (!db && !env.RESEND_API_KEY) return json({ ok: false, unavailable: true, error: 'Messages aren’t set up yet.' }, 503);
  const id = crypto.randomUUID();
  if (db) {
    await ready(db);
    const ip = request.headers.get('CF-Connecting-IP') || 'local';
    if (await tooMany(db, await sha256Hex(`feedback:${ip}`))) return json({ ok: false, error: 'That’s a lot of messages. Please try again in an hour.' }, 429);
    await db.prepare('INSERT INTO feedback (id, created, kind, message, email, details, app) VALUES (?, ?, ?, ?, ?, ?, ?)')
      .bind(id, Date.now(), kind, message, email || null, details || null, app).run();
  }
  let sent = false;
  if (env.RESEND_API_KEY) {
    try {
      await sendEmail(env, { kind, message, email, details, app });
      sent = true;
      if (db) await db.prepare('UPDATE feedback SET sent = 1 WHERE id = ?').bind(id).run();
    } catch (e) {
      // Kept in the database, it isn't lost; without one, say so and let the app offer email.
      if (!db) return json({ ok: false, unavailable: true, error: 'The message couldn’t be sent.' }, 502);
      console.warn('feedback email failed', e.message);
    }
  }
  return json({ ok: true, sent });
}
