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

## Collection posts

A collection post shows a group of presets (for example "Clean" or "Earth") instead of a single drop:

| Slide | File | What it shows |
| --- | --- | --- |
| 1 | `1-cover.png` | The collection's name over a mosaic of its presets |
| 2… | `2-slide.mp4` (+ `2-slide.png` poster) | The presets as numbered bands, two or three per slide, on a background that turns a new color on every slide (the collection's background preset, recolored with the app's own color variations). Every band and the background move: a seamless 6 s MP4. Bands on dark presets get light text. |
| last | `<n>-make-one-yours.png` | Every preset in a ring, "Make one yours.", hueloop.app and "Open the studio" |

```sh
node trailer/carousel/render-collection.mjs --c earth --slides cover,2,3,4,5,cta             # the whole post
node trailer/carousel/render-collection.mjs --c earth --slides cover,2,3,4,5,cta --posters   # stills only, to check it
```

Writes `trailer/carousel/out/collection-<c>/`, numbered in posting order. A collection with `theme: 'dark'` (Ambience) gets light text and a dark glass pill. Each collection (`COLLECTIONS` in `collection.js`) has its background preset, name and cover line, the cover's mosaic, and per inner slide a hue, title, line and its bands (preset, number, uses). Preview a slide at `collection.html?c=earth&slide=3` (or `slide=cover`, `slide=cta`). On a Mac: `npm --prefix trailer run collection:earth` (or `collection:ambience`).
