// "Connect Hueloop to Canva" (canva/connect.html): the page Canva opens in its sign-in window when
// someone links their Hueloop account in the Hueloop app in Canva. They sign in with their email
// code, press Connect, and go back to Canva with a one-time code (see functions/api/oauth).

import { createPro, FREE_EXPORTS_DAY } from './pro.js';
import { createAccount } from './account.js';
import { createAccountDialog } from './ui/account-dialog.js';
import { createFavorites } from './favorites.js';
import { h, icon } from './ui/dom.js';

const $ = (id) => document.getElementById(id);
const q = new URLSearchParams(location.search);
const request = {
  client_id: q.get('client_id') || '',
  redirect_uri: q.get('redirect_uri') || '',
  state: q.get('state') || '',
  scope: q.get('scope') || '',
  code_challenge: q.get('code_challenge') || '',
  code_challenge_method: q.get('code_challenge_method') || '',
};

const pro = createPro();
const account = createAccount({ pro, favorites: createFavorites() });
createAccountDialog({ account, pro, button: $('account'), codeOnly: true });

function showError(text) {
  $('error').textContent = text;
  $('error').hidden = !text;
}

/** Back to Canva without connecting. */
function cancel() {
  if (!/^https:\/\/(www\.)?canva\.com\//.test(request.redirect_uri)) return window.close();
  const back = new URL(request.redirect_uri);
  back.searchParams.set('error', 'access_denied');
  if (request.state) back.searchParams.set('state', request.state);
  location.href = back.toString();
}

async function connect() {
  showError('');
  const go = $('go');
  go.disabled = true;
  try {
    const res = await fetch('/api/oauth/authorize', {
      method: 'POST', credentials: 'same-origin', headers: { 'Content-Type': 'application/json' }, body: JSON.stringify(request),
    });
    const data = await res.json().catch(() => ({}));
    if (!data.ok) throw new Error(data.error || 'Hueloop couldn’t connect. Please try again.');
    go.textContent = 'Connected. Going back to Canva…';
    location.href = data.redirect;
  } catch (e) {
    showError(e.message);
    go.disabled = false;
  }
}

function render() {
  const signedIn = account.signedIn;
  $('who').hidden = !signedIn;
  $('other').hidden = !signedIn;
  if (signedIn) {
    $('who').replaceChildren(icon('user', 18), h('div', null, h('b', null, account.email), h('span', null, pro.isPro() ? 'Hueloop Pro' : `Free account: ${FREE_EXPORTS_DAY} backgrounds a day in Canva, unlimited with Pro`)));
    $('lead').textContent = 'Use this account in the Hueloop app in Canva?';
    $('go').textContent = 'Connect';
  } else {
    $('lead').textContent = 'Sign in to your Hueloop account to use your Pro plan in the Hueloop app in Canva.';
    $('go').textContent = 'Sign in with email';
  }
}

$('go').addEventListener('click', async () => {
  if (account.signedIn) return connect();
  const ok = await account.requestSignIn('Sign in to connect Hueloop to Canva.');
  if (ok) render();
});
$('other').addEventListener('click', async () => {
  await account.signOut();
  render();
  await account.requestSignIn('Sign in with the account to use in Canva.');
  render();
});
$('cancel').addEventListener('click', cancel);
account.onChange(render);
pro.onChange(render);
if (!request.client_id || !request.redirect_uri) {
  showError('Open this page from the Hueloop app in Canva.');
  $('go').disabled = true;
}
account.init().then(render, render);
