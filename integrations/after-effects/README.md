# Hueloop for After Effects

The After Effects panel (**Window → Extensions → Hueloop**). Like the Figma plugin, its panel is the
Hueloop page itself, at **hueloop.app/ae** (`ae.html`, `js/plugin/`, with the After Effects part in
`js/plugin/ae.js`), so new presets and fixes reach everyone the moment the site is deployed; this
folder holds only the small part that runs inside After Effects. People download it as
**hueloop.app/downloads/hueloop-after-effects.zip** (made from this folder by
`node tools/pack-downloads.mjs`; run it after changing anything here and commit the zip).

**It updates itself.** What gets installed is only `index.html` (and the manifest and icon): each
time the panel opens, it loads `live/panel.js` from hueloop.app, which loads `live/hueloop.jsx`
into After Effects and shows the Hueloop page. So every deploy of the site updates the whole
panel, with nothing to reinstall; `tools/test-ae-panel.mjs` checks it end to end on every pull
request (CI), since a change here reaches everyone at once. Only a change to the manifest or
`index.html` needs a reinstall (keep them as they are). A panel installed before it updated itself
says once, in the panel, to reinstall (`hello.shell` is missing).

- `CSXS/manifest.xml`: the panel's description for After Effects 2023 and newer (CEP 11+).
- `index.html`: the installed page, which loads the rest from the site (`live/`, served with
  `Cache-Control: no-cache` and open to any origin, `_headers`).
- `live/panel.js`: the code of the panel's own page. It shows hueloop.app/ae in a frame and does what
  only the panel can: tells that page which comp is open (and whether a Hueloop layer is selected),
  saves the files it renders, imports them and opens links in the browser. It answers only
  messages from hueloop.app, writes only into the folders it handed out, and keeps the sign-in.
- `live/hueloop.jsx`: runs in After Effects (ExtendScript, loaded by `panel.js` with `evalScript`). It reads the comp, says where to save
  (`Hueloop Backgrounds` next to the project, or in Documents while it's unsaved), and imports a
  loop: into the project's **Hueloop** folder, conformed to its frame rate, set to loop (Interpret
  Footage → Loop) for the comp's length and 10 minutes at least, as the comp's bottom layer scaled
  to fill. With a Hueloop layer selected it replaces that layer's footage instead, keeping its
  transforms, timing and effects. One undo step each. The footage's comment holds the design, so
  selecting the layer again lets the panel open it. Also `hlComps` and `hlLayer` (every comp and
  its Hueloop layers, one layer's design: for Claude) and `hlSwap` (the full-quality loop in place
  of the quick version: every layer using it keeps its size on screen).
- `install-mac.command`, `install-windows.cmd`: copy the panel (replacing an older one) into the user's CEP extensions
  folder and let After Effects load it (`PlayerDebugMode`, as the panel isn't signed for Adobe
  Exchange yet). `HOW-TO-INSTALL.txt` is the same in plain words.

## What people can do

- Pick a preset (search, categories, favorites), **Remix** it, give it another color look, or use a
  design saved in the Hueloop Studio.
- **Add to comp**: the active comp (its name, size, frame rate and length show in the panel), or
  **New comp** (HD, 4K, 9:16, 4:5, square or 720, at 23.976 to 60 fps). The loop is rendered frame
  by frame at the comp's size and frame rate, its frames spread evenly over the loop so it joins up
  at any frame rate (29.97 too), as H.264 MP4, or as a JPEG sequence where the panel's browser
  can't make H.264. A PNG still of its first frame is saved and imported with it.
- **Replace it**: select a Hueloop layer, **Edit it** to open its design, change it, and replace it.
- **Ask Claude** under the preview ("darker, teal and orange, slower", or a new background from
  words) and a **Customize** tab with the design's own colors, sliders and loop length.
- A loop bigger than about 720 × 400 goes in at once as a quick 360p version, and the full-quality
  loop replaces it when it's ready; a design made before at the same size is put in again from its
  saved files, without rendering or counting.
- **Claude** (the Hueloop connector for the Claude desktop app, `integrations/claude`): `panel.js`
  connects to it on this computer and carries out its requests (find the comp and layer, then
  the page makes and puts in the background, `js/plugin/agent.js`).
- **Copy brief for Claude**: the brief from Export → For Claude (`js/claude-brief.js`), naming the
  saved files, their folder, the comp and the layer, so Claude builds on this exact background.

Free accounts get loops up to 1080p at 30 fps (a 59.94 comp gets 29.97), counted like other
exports (5 a day); Pro renders at the comp's full size (up to 4096 pixels a side) and up to 60 fps.
The sign-in is a token, as in Figma: the frame's page hands it only to a parent that is a local
file (`bridge.trusted`), never to a website framing hueloop.app/ae.

## Try it

1. Run the installer for your system (it copies this folder; or link the folder itself into
   `~/Library/Application Support/Adobe/CEP/extensions/` or `%APPDATA%\Adobe\CEP\extensions\` to
   work on it), then restart After Effects.
2. To try changes before they are deployed, run the site locally (`npx wrangler pages dev .`,
   port 8788) and set `window.HUELOOP_SITE` in the installed `index.html` to
   `'http://localhost:8788'`; or run `node tools/test-ae-panel.mjs`, which does it with a stand-in
   for After Effects (`tools/ae-mock.js`).
3. To inspect the panel, add a `.debug` file here naming a port for `app.hueloop.ae.panel` and open
   `http://localhost:<port>` in Chrome (don't ship it: it opens a debugging port on the computer).
