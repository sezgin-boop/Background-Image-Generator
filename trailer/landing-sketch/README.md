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

```sh
node trailer/landing-sketch/render-sketch.mjs                      # 16:9 → out/hueloop-landing-sketch.mp4
node trailer/landing-sketch/render-sketch.mjs --format story       # 9:16 → out/hueloop-landing-sketch-story.mp4
node trailer/landing-sketch/render-sketch.mjs --stills 120,230,389 # single frames as PNG, to check a change
```

On a Mac: `npm --prefix trailer run landing-sketch` or `npm --prefix trailer run landing-sketch:story` (after `bash trailer/mac-test.sh` once).

Open `sketch.html` from a local server at the repository root to preview it in real time. The renderer runs the home page on a virtual clock, so every frame is exact. It needs Playwright and ffmpeg, like the other renderers here; set `GL=swiftshader` on a machine without a GPU.

The handwriting font is Caveat (`../fonts/Caveat.woff2`, SIL Open Font License).
