# Hueloop for Canva

The Hueloop app inside Canva's editor. It bundles the same engine as the site (the repository's
`js/` folder, imported as `hueloop/…`, see `canva-app.config.ts`), so backgrounds are drawn
right in Canva's side panel with Canva's own App UI Kit around them. It started from Canva's
starter kit (its `LICENSE.md` covers that code).

- `src/intents/design_editor/app.tsx`: the panel.
- `src/engine.ts`: presets, color looks, remix, the live preview and the pictures.
- `src/api.ts`: talking to hueloop.app (`functions/api/canva`) and linking a Hueloop account.
- `canva-app.json`: the permissions the app asks for (read and change the design, upload pictures).

## What people can do

- Pick any preset (search, categories; presets with a text or photo layer stay in the Studio,
  since Canva has its own), **Remix** it, step back with **Undo**, or give it another color look
  (**Colors**, or **Original colors** to go back). The preview moves, at the page's shape.
- **Set as page background**, or **Add to design** as a picture filling the page. Or drag a preset
  straight onto the page.
- Pictures are made at twice the page's size (up to 3840 pixels a side, 4096 with Pro), as PNG
  when it fits in what Canva takes (10 MB) and as a fine JPEG otherwise.
- **Open in Hueloop Studio** to change everything else.

## Plans

No account is needed to start: Canva tells the app who is using it (a signed user token, checked
by `functions/api/canva` against Canva's public keys), and each Canva user gets **3 free
backgrounds a day, 15 a month**, as on the site. Pro presets carry the small Hueloop mark on free
backgrounds.

**Link Hueloop account** opens Canva's sign-in window with Hueloop's connect page in it
(`/canva/connect`): people sign in with their email code and press **Connect** (Hueloop is the
OAuth provider, `functions/api/oauth`). With Hueloop Pro on that account, backgrounds are
unlimited and unmarked. **Get Hueloop Pro** opens the site's pricing, and is hidden where Canva
doesn't allow links to payments.

## Set it up (once)

The app is registered in Canva's Developer Portal as **Hueloop**, App ID `AAHOGObZpWs`.

1. **Canva Developer Portal** ([canva.com/developers](https://www.canva.com/developers/apps)):
   **Create an app** → *Public* (for everyone) → name it **Hueloop**. From **Configure your app**
   copy the **App ID** and, under **Security**, the **App origin** (`https://app-….canva-apps.com`).
2. **Cloudflare** → the Pages project → **Settings → Variables and secrets** (production):
   - `CANVA_APP_ID`: the App ID.
   - `CANVA_APP_ORIGIN`: the App origin (only this origin may call `/api/canva`).
   - `OAUTH_CLIENT_ID`: any long id, for example `hueloop-canva`.
   - `OAUTH_CLIENT_SECRET` (as a *secret*): a long random string (`openssl rand -hex 32`).
   - `OAUTH_REDIRECT_URI` (optional): Canva's **Redirect URL** from the next step, so codes are
     only sent there.

   Then redeploy (any push to `main` does it).
3. **Developer Portal → Configure your app → Authentication** (the app's auth provider):
   - Provider name: `hueloop` (the app asks Canva for this provider, see `PROVIDER` in `src/api.ts`).
   - Client ID and Client secret: the two values above.
   - Authorization server URL: `https://hueloop.app/canva/connect`
   - Token exchange URL: `https://hueloop.app/api/oauth/token`
   - Revocation URL: `https://hueloop.app/api/oauth/revoke`
   - Scope: `account`. PKCE: on. Credentials: either way works (basic header or in the body).
4. **Build**: in this folder, `npm ci` once, then `npm run build`. Upload `dist/app.js` under
   **App source → JavaScript file** in the portal. `dist/messages_en.json` holds the app's
   English text for Canva's translations.

## Try it in Canva

The quickest way: the site serves the built app at `https://hueloop.app/canva/app.js`
(`npm run build:site` here rebuilds it into `canva/app.js`; it ships with the site). Put that
address in the portal's **Code upload → Development URL** and press **Preview**.

To work on the app itself: `npm start` runs the app at `http://localhost:8080`. In the portal, set **App source →
Development URL** to that address and press **Preview**: Canva opens an editor with the app.
For changes to show up without reopening it, put the App ID and origin in `.env` (made from
`.env.template` on install) and set `CANVA_HMR_ENABLED=TRUE`.

The app talks to `https://hueloop.app`. To try it against the site running locally
(`npx wrangler pages dev .` at the repository root), start it with
`HUELOOP_HOST=http://localhost:8788 npm start` and give wrangler the same settings as step 2,
with `CANVA_APP_ORIGIN` set to the app's origin.

`npm run lint`, `npm run lint:types` and `npm run format:check` check the code.

## Send it to Canva for review

In the portal, **Submit for review** after filling in the listing:

- **Name**: Hueloop
- **Tagline**: Beautiful gradient, glass and film backgrounds for every page.
- **Description**: Pick from hundreds of Hueloop backgrounds (soft gradients, glass, grain, light,
  watercolor and 3D), remix them or give them a new color look, then set one as your page's
  background in a click, or drag it onto the page. Backgrounds are made at your page's size, sharp
  enough to print. Free: 3 backgrounds a day. Link a Hueloop Pro account for unlimited backgrounds
  without the mark.
- **Icon**: `icons/icon-512.png` from the repository.
- **Screenshots**: the panel next to a page with a Hueloop background (Canva asks for 1600 × 1200).
- **Category**: Design elements / Backgrounds.
- **Privacy policy**: `https://hueloop.app/privacy` · **Terms**: `https://hueloop.app/terms`.
- **Notes for reviewers**: the app works without an account (3 backgrounds a day). To try
  linking, press **Link Hueloop account** and sign in with any email address: Hueloop sends a
  6-digit code. Pro needs a Hueloop Pro license on that account.

Canva reviews apps in about two weeks. Updates to the app's code need a new review; the server
parts (`/api/canva`, `/api/oauth`, `/canva/connect`) ship with the site.
