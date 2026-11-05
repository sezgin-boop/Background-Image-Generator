// Cloudflare Pages Function at /live/<code>: a live wallpaper kept online (functions/api/live), the
// address to paste into Plash on a Mac or Lively on Windows. It is the very file the studio makes,
// served sandboxed: it runs as a page from nowhere, so it can't reach hueloop.app's cookies, storage
// or accounts, whatever it holds.

import { loadLive } from '../api/live/[[path]].js';

const GONE = `<!doctype html><html lang="en"><head><meta charset="utf-8"><meta name="viewport" content="width=device-width, initial-scale=1"><title>Hueloop</title>
<style>html,body{margin:0;height:100%;background:#0b0b10;color:#d8d6e0;font:16px system-ui,sans-serif;display:grid;place-items:center;text-align:center}a{color:#b69cff}</style></head>
<body><p>This live wallpaper isn’t here any more.<br><a href="https://hueloop.app/studio">Make another on hueloop.app</a></p></body></html>`;

export async function onRequestGet({ env, params }) {
  const html = await loadLive(env, String(params.code || '')).catch(() => null);
  return new Response(html || GONE, {
    status: html ? 200 : 404,
    headers: {
      'Content-Type': 'text/html; charset=utf-8',
      'Content-Security-Policy': 'sandbox allow-scripts allow-popups allow-popups-to-escape-sandbox',
      'X-Content-Type-Options': 'nosniff',
      'Referrer-Policy': 'no-referrer',
      'Cache-Control': html ? 'public, max-age=31536000, immutable' : 'no-store',
    },
  });
}
