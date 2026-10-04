# Landing page sketch animation

A 13 s, 1920×1080 video of the hueloop.app hero being designed. It starts from an empty canvas, a chalk sketch of the page draws itself (with margin notes), then every sketched part turns into the real one while the live Phantom Arc preset blooms in behind it, and the camera settles very slowly.

| Time | What happens |
| --- | --- |
| 0–0.8 s | Empty dark canvas, a dot grid fades in |
| 0.6–5.4 s | The sketch draws: nav bar, the preset's arcs of light, chip, the handwritten headline, text lines, buttons, fine print, then yellow margin notes |
| 5–7.8 s | The real page takes over: the preset blooms out from the arc, each part sharpens into place as its sketch fades |
| 4.8–13 s | A slow push-in that keeps slowing down to the end, with the preset moving live |

`sketch.html` loads the real home page (`/index.html`) in an iframe and measures it, so the sketch always matches the current page: change the headline or a button and the sketch follows. Timings are in `sketch.js` (`REVEAL` and each part's `start`).

There is also a **Story** version (9:16, 1080×1920, 14 s): the same desktop page on a dotted design canvas, cut together like an edit. Four close shots with hard cuts (the nav, the chip and "Backgrounds", "that come alive." and the text, the buttons), each with one smooth zoom in or out, then a wide shot of the whole page that comes alive as it zooms out, slower and slower to the end. The shots are `shots` in `sketch.js`.

## Teasers ("coming soon" posts)

Six 16:9 teasers in the same style, one per feature, for posting before the launch. Each one: close shots of a page being sketched (hard cuts, each with one smooth zoom), a wide shot where it comes alive, a cursor using the real studio, then a fade through black to a "coming soon" card with the wordmark, which fades out at the end (about 14.5 s, 1920×1080).

The zooms are made after the browser draws the page: each shot is captured with a still camera at 1.25× the resolution, and the camera's view is cut out of it with smooth resampling. (Zooming with CSS alone moves the page in whole-pixel jumps, which shows as shaking on small text.)

| # | Scene | What it shows |
| --- | --- | --- |
| 1 | `home` | The home page sketch, cut for 16:9 |
| 2 | `presets` | The preset grid ("150+ presets"), then three clicks, three looks |
| 3 | `curves` | Curves on the canvas: the light's X and Y curves are dragged |
| 4 | `colors` | Color variations: Violet, Rose, Teal, Gold, one click each |
| 5 | `motion` | Molten Silk moving; Drift and Color flow are dragged while it plays |
| 6 | `export` | The export dialog: Video (4K · 60 fps), then Code |

The scenes are in `scenes.mjs`: what each one loads, how it's sketched (`autoSketch` in `sketch.js` draws any part of the page: boxes, handwritten labels, scribbled text, images as crossed boxes, sliders), the shots, and what the cursor does. The clicks and drags happen on the real studio.

```sh
node trailer/landing-sketch/render-sketch.mjs --scene all              # → out/teasers/hueloop-teaser-<n>-<scene>.mp4
node trailer/landing-sketch/render-sketch.mjs --scene curves --scale 2.4   # one teaser in 4K
```

On a Mac: `npm --prefix trailer run teasers` (all six, 1080p) or `npm --prefix trailer run teasers:4k`; one at a time: `npm --prefix trailer run teaser -- curves`.

### Cover

The teasers start on an empty black canvas, so the carousel of all six gets a cover as its first slide: the home page's sketch turning into the real page (split on a diagonal), "6 teasers · swipe →", the wordmark and "coming soon", over the whole page dimmed behind. It's 1920×1080 like the videos, with everything in the middle 810 px, so it still reads when the profile grid crops it to 3:4.

```sh
node trailer/landing-sketch/render-sketch.mjs --covers                 # → out/covers/hueloop-teasers-cover.png
node trailer/landing-sketch/render-sketch.mjs --covers --recompose     # only the layout again (after editing cover.html)
node trailer/landing-sketch/render-sketch.mjs --covers --scene curves  # one teaser's own covers, 3:4 and 16:9
```

On a Mac: `npm --prefix trailer run covers`. The layout is `cover.html`; each scene's `cover` in `scenes.mjs` has its title, the moment shown and the part of the page.

## Commands

```sh
node trailer/landing-sketch/render-sketch.mjs                      # 16:9 → out/hueloop-landing-sketch.mp4
node trailer/landing-sketch/render-sketch.mjs --format story       # 9:16 → out/hueloop-landing-sketch-story.mp4
node trailer/landing-sketch/render-sketch.mjs --stills 120,230,389 # single frames as PNG, to check a change
```

On a Mac: `npm --prefix trailer run landing-sketch` or `npm --prefix trailer run landing-sketch:story` (after `bash trailer/mac-test.sh` once).

Open `sketch.html` from a local server at the repository root to preview it in real time. The renderer runs the home page on a virtual clock, so every frame is exact. It needs Playwright and ffmpeg, like the other renderers here; set `GL=swiftshader` on a machine without a GPU.

The handwriting font is Caveat (`../fonts/Caveat.woff2`, SIL Open Font License).
