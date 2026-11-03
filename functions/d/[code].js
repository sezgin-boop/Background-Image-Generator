// Cloudflare Pages Function at /d/<code>: a short share link (functions/api/link). Opens the design
// in the studio, the way the long link does (/studio#s=…); an unknown code opens the studio as it is.

import { load } from '../api/link/[[path]].js';

export async function onRequestGet({ env, params }) {
  const data = await load(env, String(params.code || '')).catch(() => null);
  return new Response(null, {
    status: 302,
    headers: { Location: data ? `/studio#${data}` : '/studio?link=gone', 'Cache-Control': data ? 'public, max-age=86400' : 'no-store' },
  });
}
