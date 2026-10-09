# Hueloop for Figma

The Figma plugin. Its panel is the Hueloop page at **hueloop.app/plugin** (`plugin.html`,
`js/plugin/`), so new presets and fixes reach every user the moment the site is deployed; this
folder holds only the small part that runs inside Figma.

- `manifest.json`: the plugin's description for Figma (name, id, network access, the
  "Edit with Hueloop" relaunch button).
- `code.js`: runs in Figma's sandbox. It opens the panel, tells it what is selected, and puts the
  pictures the panel makes into the document: as the fill of the selected frames and shapes (a
  layer's earlier Hueloop fill is replaced, its other fills stay), or as a new frame in the middle
  of the view. Each filled layer remembers its design, so selecting it again (or its
  **Edit with Hueloop** button in Figma's right panel) opens that design to change it.

## What people can do

- Pick any preset (search, categories, their favorites), **Remix** it, or give it another color
  look; use a design they saved in the Hueloop Studio.
- **Fill selection**: every selected frame, rectangle, ellipse, polygon, star, vector, component or
  section (up to 12 at once) gets the background at its own size and shape.
- **New frame**: Desktop, Laptop, Tablet, Phone, Slide, Story, Post, Square, Banner or A4.
- **Resolution** 1× to 4× of the layer's size (Figma keeps pictures up to 4096 pixels a side).
- **Open in the Studio** to change everything, then fill the layer again.

The plans work as on the site: people sign in with their Hueloop account (an emailed code) and get
5 free backgrounds a day (20 a month) at 1× and 2×; Pro is unlimited, with 3× and 4×. Pro
presets carry a small watermark for free accounts. Inside Figma the browser keeps no cookie for
hueloop.app, so the sign-in is a token kept by the plugin (`figma.clientStorage`) and sent as
`Authorization: Bearer …` (see `functions/api/account/[[path]].js`).

## Try it in Figma

1. Open the **Figma desktop app** (plugins in development run there).
2. **Plugins → Development → Import plugin from manifest…** and choose `integrations/figma/manifest.json`.
3. Run it from **Plugins → Development → Hueloop**.

To try changes to the panel before they are deployed, run the site locally
(`npx wrangler pages dev .` from the repository, port 8788) and set `SITE` at the top of `code.js`
to `'http://localhost:8788'` (the manifest already allows it while developing).

## Publish it to the Figma Community

1. In the Figma desktop app: **Plugins → Development → Manage plugins in development**, then
   **Publish** next to Hueloop. Figma gives the plugin its id: put it in `manifest.json` as `"id"`
   (replacing `hueloop-dev`) and import the manifest again.
2. Fill in the listing:
   - **Name**: Hueloop
   - **Tagline**: Animated-quality gradient, glass and film backgrounds for your frames.
   - **Description**: Pick from hundreds of Hueloop backgrounds (gradients, glass, grain, light and
     3D), remix them or change their colors, and fill your frames and shapes at their own size, up
     to 4×. Selecting a filled layer lets you change its background again. Free with a Hueloop
     account (5 backgrounds a day); Hueloop Pro is unlimited.
   - **Icon**: `icons/icon-512.png` from the repository (Figma asks for 128 × 128; it scales it).
   - **Cover art**: 1920 × 960, a screenshot of the panel next to a filled frame.
   - **Category**: Design tools · **Support contact**: the Hueloop contact email.
   - **Network access** reasoning is already in the manifest.
3. Submit. Figma reviews new plugins (usually within a few days to two weeks); once approved it is
   on the Community page and in everyone's **Plugins** menu.

Updates to the panel need no new review: they ship with the site. Only changes to `code.js` or
`manifest.json` need **Publish new version**.
