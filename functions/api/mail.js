// News emails: who asked for them, what they agreed to, and the emails themselves. Used by the
// accounts (functions/api/account: the boxes ticked when signing in, the switch in the account menu)
// and by functions/api/news (unsubscribe links, and sending from hueloop.app/stats).
//
// Consent is opt-in: the box starts unticked, and nobody gets news without ticking it (or saying yes
// later). Every yes and no is kept with its time, where it was given and the exact words shown, as a
// record of consent. Every news email carries a link (and the one-click header mail apps use) that
// unsubscribes at once, without signing in.
//
// Settings (Cloudflare → your Pages project → Settings):
//   NEWS_FROM     optional sender for news, e.g. "Hueloop <news@hueloop.app>" (a domain verified in Resend)
//   MAIL_ADDRESS  the postal address printed at the bottom of every news email (the law in the US and
//                 the EU asks for one in marketing email), e.g. "Hueloop, Street 1, 1000 City, Country"

/** The words shown next to each box, by version: what someone agreed to is kept with their answer. */
export const WORDING = {
  'news-v1': 'Email me when there are new presets and big updates. Unsubscribe at any time.',
  'news-prompt-v1': 'Get an email when there are new presets and big updates? Unsubscribe at any time.',
  'terms-v1': 'I agree to the Terms and the Privacy policy.',
};
export const NEWS_WORDING = 'news-v1';
export const TERMS_WORDING = 'terms-v1';
const SOURCES = ['signin', 'menu', 'prompt', 'unsubscribe', 'admin'];

const SCHEMA = [
  // Who gets news now (news 1) or said no (0); no row: never asked. `unsub` is the secret in their
  // unsubscribe link.
  `CREATE TABLE IF NOT EXISTS mail_prefs (
    user_id TEXT PRIMARY KEY, news INTEGER NOT NULL, changed INTEGER NOT NULL, source TEXT NOT NULL, unsub TEXT UNIQUE NOT NULL)`,
  // Every answer, kept: the record of consent (and of agreeing to the Terms).
  `CREATE TABLE IF NOT EXISTS mail_consents (
    user_id TEXT NOT NULL, kind TEXT NOT NULL, value INTEGER NOT NULL, at INTEGER NOT NULL, source TEXT NOT NULL, wording TEXT NOT NULL)`,
  // The boxes ticked when asking for a sign-in code, until the code (or the email's link) is used.
  'CREATE TABLE IF NOT EXISTS mail_pending (email TEXT PRIMARY KEY, news INTEGER NOT NULL, terms INTEGER NOT NULL, at INTEGER NOT NULL)',
  // News sent from /stats: how far each got (so a send that stopped carries on where it was).
  `CREATE TABLE IF NOT EXISTS mail_sends (
    id TEXT PRIMARY KEY, subject TEXT NOT NULL, data TEXT NOT NULL, created INTEGER NOT NULL, sent INTEGER NOT NULL DEFAULT 0,
    cursor TEXT NOT NULL DEFAULT '', done INTEGER NOT NULL DEFAULT 0, error TEXT NOT NULL DEFAULT '')`,
];
let mailReady = null;
export function readyMail(db) {
  mailReady ||= db.batch(SCHEMA.map((q) => db.prepare(q))).catch((e) => {
    mailReady = null;
    throw e;
  });
  return mailReady;
}

const now = () => Date.now();
function token() {
  const a = crypto.getRandomValues(new Uint8Array(24));
  return btoa(String.fromCharCode(...a)).replace(/\+/g, '-').replace(/\//g, '_').replace(/=+$/, '');
}

/** News for this account: true (yes), false (said no) or null (never asked). */
export async function newsOf(db, userId) {
  await readyMail(db);
  const row = await db.prepare('SELECT news FROM mail_prefs WHERE user_id = ?').bind(userId).first();
  return row ? !!row.news : null;
}

/** Yes or no to news, kept with when, where and the words shown. */
export async function setNews(db, userId, on, source, wording = NEWS_WORDING) {
  await readyMail(db);
  const src = SOURCES.includes(source) ? source : 'menu';
  const words = WORDING[wording] ? wording : NEWS_WORDING;
  const t = now();
  await db.batch([
    db.prepare(`INSERT INTO mail_prefs (user_id, news, changed, source, unsub) VALUES (?, ?, ?, ?, ?)
      ON CONFLICT(user_id) DO UPDATE SET news = excluded.news, changed = excluded.changed, source = excluded.source`).bind(userId, on ? 1 : 0, t, src, token()),
    db.prepare('INSERT INTO mail_consents (user_id, kind, value, at, source, wording) VALUES (?, ?, ?, ?, ?, ?)').bind(userId, 'news', on ? 1 : 0, t, src, words),
  ]);
  return !!on;
}

/** The boxes ticked when asking for a code: kept until the sign-in, then applied (applyPending). */
export async function savePending(db, email, { news, terms }) {
  if (typeof news !== 'boolean' && terms !== true) return;
  await readyMail(db);
  await db.prepare('INSERT OR REPLACE INTO mail_pending (email, news, terms, at) VALUES (?, ?, ?, ?)')
    .bind(email, news === true ? 1 : news === false ? 0 : -1, terms === true ? 1 : 0, now()).run();
}

/**
 * On signing in: what the boxes said. A tick turns news on. No tick turns it off only for someone
 * never asked before (it is how they said no); someone who already gets news keeps getting it, as
 * not ticking the box again on a new device isn't unsubscribing.
 */
export async function applyPending(db, user) {
  await readyMail(db);
  const p = await db.prepare('SELECT * FROM mail_pending WHERE email = ?').bind(user.email).first();
  if (!p) return;
  await db.prepare('DELETE FROM mail_pending WHERE email = ?').bind(user.email).run();
  if (now() - p.at > 24 * 3600e3) return;
  if (p.terms === 1) {
    await db.prepare('INSERT INTO mail_consents (user_id, kind, value, at, source, wording) VALUES (?, ?, 1, ?, ?, ?)').bind(user.id, 'terms', p.at, 'signin', TERMS_WORDING).run();
  }
  if (p.news === 1) await setNews(db, user.id, true, 'signin');
  else if (p.news === 0 && (await newsOf(db, user.id)) === null) await setNews(db, user.id, false, 'signin');
}

/** Unsubscribe by the link's secret. Resolves the email unsubscribed, or '' for a link that isn't ours. */
export async function unsubscribe(db, secret) {
  await readyMail(db);
  if (typeof secret !== 'string' || !/^[A-Za-z0-9_-]{20,64}$/.test(secret)) return '';
  const row = await db.prepare('SELECT p.user_id, p.news, u.email FROM mail_prefs p JOIN users u ON u.id = p.user_id WHERE p.unsub = ?').bind(secret).first();
  if (!row) return '';
  if (row.news) await setNews(db, row.user_id, false, 'unsubscribe');
  return row.email;
}

export async function subscriberCount(db) {
  await readyMail(db);
  const r = await db.prepare('SELECT COUNT(*) AS n FROM mail_prefs WHERE news = 1').first();
  return r?.n || 0;
}

/** The next people to email, in a steady order, after `cursor` (a user id). */
export async function subscribers(db, cursor, limit) {
  await readyMail(db);
  const r = await db.prepare(`SELECT u.id, u.email, p.unsub FROM mail_prefs p JOIN users u ON u.id = p.user_id
    WHERE p.news = 1 AND u.id > ? ORDER BY u.id LIMIT ?`).bind(cursor || '', limit).all();
  return r.results || [];
}

// ---------------------------------------------------------------- the email

const esc = (s) => String(s).replace(/[&<>"']/g, (c) => ({ '&': '&amp;', '<': '&lt;', '>': '&gt;', '"': '&quot;', "'": '&#39;' })[c]);
const httpsUrl = (u) => {
  try {
    const x = new URL(String(u || '').trim());
    return x.protocol === 'https:' ? x.href : '';
  } catch {
    return '';
  }
};
const clip = (s, n) => String(s || '').replace(/\r/g, '').trim().slice(0, n);

/** What /stats sends: { subject, heading, body, image, button, url }. Throws with a message when something is missing. */
export function cleanMail(m = {}) {
  const mail = {
    subject: clip(m.subject, 150).replace(/\n/g, ' '),
    heading: clip(m.heading, 150).replace(/\n/g, ' '),
    body: clip(m.body, 8000),
    image: httpsUrl(m.image),
    button: clip(m.button, 60).replace(/\n/g, ' '),
    url: httpsUrl(m.url),
  };
  if (!mail.subject) throw new Error('Give the email a subject.');
  if (!mail.body) throw new Error('Write the message.');
  if (m.image && !mail.image) throw new Error('The picture has to be an https:// address.');
  if (mail.button && !mail.url) throw new Error('The button needs an https:// address to open.');
  return mail;
}

/** Paragraphs from the text: a blank line starts a new one, addresses become links. */
function paragraphs(text) {
  return text.split(/\n{2,}/).map((p) => {
    const html = esc(p).replace(/https:\/\/[^\s<]+[^\s<.,;:!?)]/g, (u) => `<a href="${u}" style="color:#c4a8ff">${u}</a>`).replace(/\n/g, '<br>');
    return `<p style="margin:0 0 16px;color:#d6d6e0;font-size:15.5px;line-height:1.65;text-align:left">${html}</p>`;
  }).join('');
}

/** The news email for one person: { subject, html, text, headers } (with their own unsubscribe link). */
export function newsEmail(env, origin, mail, unsubUrl) {
  const address = clip(env.MAIL_ADDRESS, 300);
  const why = 'You get this because you asked for news from Hueloop when you signed in.';
  const html = `<!doctype html><html><body style="margin:0;background:#0b0b10;font-family:-apple-system,Segoe UI,Roboto,Arial,sans-serif;color:#e6e6ee">
<div style="max-width:560px;margin:0 auto;padding:36px 24px">
<div style="font-size:26px;font-weight:900;letter-spacing:-0.02em;color:#fff;text-align:center"><a href="${origin}/" style="color:#fff;text-decoration:none">hueloop</a></div>
${mail.heading ? `<h1 style="margin:28px 0 18px;color:#fff;font-size:26px;line-height:1.25;letter-spacing:-0.01em;text-align:left">${esc(mail.heading)}</h1>` : '<div style="height:24px"></div>'}
${mail.image ? `<p style="margin:0 0 20px"><img src="${esc(mail.image)}" alt="" width="512" style="display:block;width:100%;max-width:512px;height:auto;border-radius:14px"></p>` : ''}
${paragraphs(mail.body)}
${mail.button ? `<p style="margin:26px 0 8px;text-align:center"><a href="${esc(mail.url)}" style="display:inline-block;padding:13px 24px;border-radius:10px;background:linear-gradient(90deg,#8b5cf6,#f43f8e);color:#fff;text-decoration:none;font-weight:600">${esc(mail.button)}</a></p>` : ''}
<hr style="border:0;border-top:1px solid #23232e;margin:32px 0 18px">
<p style="color:#8a8a99;font-size:12px;line-height:1.6;text-align:center;margin:0">${why}<br><a href="${esc(unsubUrl)}" style="color:#b9b9c6">Unsubscribe</a>${address ? `<br>${esc(address)}` : ''}</p>
</div></body></html>`;
  const text = [mail.heading, mail.body, mail.button ? `${mail.button}: ${mail.url}` : '', '—', why, `Unsubscribe: ${unsubUrl}`, address].filter(Boolean).join('\n\n');
  return {
    subject: mail.subject,
    html,
    text,
    // Mail apps show their own Unsubscribe button from these (Gmail and Yahoo ask for them).
    headers: { 'List-Unsubscribe': `<${unsubUrl}>`, 'List-Unsubscribe-Post': 'List-Unsubscribe=One-Click' },
  };
}

/** Send up to 100 emails in one request to Resend. Throws with Resend's answer when it fails. */
export async function sendBatch(env, emails) {
  const res = await fetch('https://api.resend.com/emails/batch', {
    method: 'POST',
    headers: { Authorization: `Bearer ${env.RESEND_API_KEY}`, 'Content-Type': 'application/json' },
    body: JSON.stringify(emails),
  });
  if (!res.ok) {
    const t = await res.text().catch(() => '');
    throw new Error(`Resend said ${res.status}${t ? `: ${t.slice(0, 200)}` : ''}`);
  }
}

export const newsFrom = (env) => env.NEWS_FROM || env.EMAIL_FROM || 'Hueloop <news@hueloop.app>';
