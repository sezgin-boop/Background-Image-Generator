# Hueloop carousel ("Preset Drop")

A 4-slide Instagram carousel (1080×1350, 4:5) for any preset, drawn with Hueloop's own engine. Every new preset drops into the same frame: `hueloop · DROP 012` top left, `1/4` top right.

| Slide | File | What it shows |
| --- | --- | --- |
| 1 | `1-cover.png` (or `1-cover.mp4`, moving) | The preset full-bleed, its name, a hook line, "Swipe to shape it →". A spark sits on the right edge and continues on slide 2. |
| 2 | `2-inside.png` | "What's inside": callouts found on the image itself (hot core color, glow, warp, grain) and a specs line. |
| 3 | `3-curves.mp4` | A cursor drags a point of the Y curve and the design bends with it. 6 s, loops seamlessly. |
| 4 | `4-yours.png` | Six color variations, numbered: "Which one's yours? Comment 1–6". |

Two looks share the layout: `ui` (the studio's smoked chips) and `glass` (liquid glass).

## Make a drop

```sh
node trailer/carousel/render-carousel.mjs --preset molten-silk --drop 1 --styles ui
```

Writes `trailer/carousel/out/drop-001-molten-silk/ui/`. Add the hook line and slide-3 title for the preset to `DROPS` in `carousel.js` (otherwise generic lines are used). Preview a slide at `carousel.html?preset=molten-silk&slide=2&style=glass` (served from the repository root). Needs Playwright and ffmpeg, like the other renderers here.

## Collection posts (moving inner slides)

A collection post shows a group of presets (for example "Clean") instead of a single drop. Its inner slides are numbered bands, three presets per slide, on a background that turns to a new color on every slide (Arctic Frost, recolored with the app's own color variations). Each band and the background move, so every slide is a seamless 6 s MP4.

```sh
node trailer/carousel/render-collection.mjs --c clean --slides 2,3,4
```

Writes `trailer/carousel/out/collection-clean/` with `2-slide.mp4` and a `2-slide.png` poster for each slide. Titles, background hues and the presets on each slide live in `COLLECTIONS` in `collection.js`. Preview a slide at `collection.html?c=clean&slide=3`.
