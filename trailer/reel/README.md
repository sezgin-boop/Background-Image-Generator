# Hueloop Reel kit

The raw material for a vertical Instagram Reel (1080×1920, 30 fps, about 26 s): real screen recordings of hueloop.app and the studio, moving background plates made with Hueloop's own engine, the logo, UI sounds, a voiceover script, and a full brief for an After Effects agent that builds the editable project.

| File | What it is |
| --- | --- |
| `AE-AGENT-PROMPT.md` | The brief to paste into your After Effects conversation: comp settings, brand, footage, VO timings, and all 9 shots. |
| `VO-SCRIPT.txt` | The voiceover lines with start times and delivery notes. |
| `record-site.mjs` | Records the six site and studio shots (`out/site/*.mp4` + `*.cursor.json`). |
| `render-plates.mjs` + `plate.html` | Renders the moving backgrounds (`out/plates/*.mp4`, seamless 6 s loops). |
| `assets/` | Wordmark PNGs (dark and white, transparent), `ui-click.wav`, `soft-whoosh.wav`. |

## Recordings

`record-site.mjs` serves this repository, opens a 1440×900 browser at 2× scale (2880×1800 video) and plays a scripted cursor through each shot. Animation runs on a virtual clock (the page's `requestAnimationFrame` and `performance.now` are stepped 1/30 s per frame), so every frame is exact even when rendering is slow. The cursor is drawn into the video, and its path is saved per frame so an editor can follow it with zooms.

```sh
node trailer/reel/record-site.mjs            # all shots
node trailer/reel/record-site.mjs --shots 04 # one shot (the studio shots continue from each other, so earlier ones still play)
node trailer/reel/render-plates.mjs          # all plates
```

Shots and cursor moves are listed in `SHOTS` at the top of `record-site.mjs`; plates in `PLATES` in `render-plates.mjs`. Both need Playwright and ffmpeg, like the other renderers here; set `GL=swiftshader` on a machine without a GPU (on a Mac it uses Metal and runs much faster).

## The Earth Reel

The same Reel for the Earth backgrounds collection: the hook and the site shot stay, the studio shots use Earth presets (the Earth backgrounds filter, Terracotta Clay → Sage Mist → Teal Clay; a color point of Teal Clay dragged across the canvas instead of a curve; Terracotta Clay in Forest, Ocean and Gold; the export dialog), the plates are Desert Sand in sand, blush, sage and teal like the Earth carousel, and the collection shot shows all ten. Its brief is `AE-PROMPT-EARTH.md` and its voiceover `VO-SCRIPT-EARTH.txt`.

```sh
node trailer/reel/record-site.mjs --reel earth     # → out/earth/site/
node trailer/reel/render-plates.mjs --reel earth   # → out/earth/plates/
node trailer/reel/pack-kit.mjs --reel earth        # → out/earth/Hueloop-Reel-Earth-Kit/ (footage, fonts, brief, script)
```

On a Mac, all three in one go: `npm --prefix trailer run reel:earth`. The kit folder is what you work from in After Effects (start with its `START-HERE.txt`, and paste its `AE-PROMPT.md` into your After Effects conversation). The Earth brief also has the voiceover made there, with the free open-source text-to-speech program on the Mac (write its name on the brief's first line): each line separately, spelled for the voice ("Hue-loop", "four K"), timed, mixed to −14 LUFS, and the cuts follow the real voice. The fonts in `fonts/` (Outfit and Inter, SIL Open Font License) go into every kit.
