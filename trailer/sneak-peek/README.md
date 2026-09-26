# Hueloop sneak peek

A 13-second vertical story (1080×1920, 30 fps) teasing Hueloop's launch, built in After Effects. The backgrounds are real presets rendered by Hueloop's own engine; everything else is native, editable After Effects layers.

## The finished video

`story.html` is the whole sneak peek (backgrounds, text, spark, curve and cursor, logo), drawn from the same timings as the After Effects project. `node render-story.mjs` renders it with the music to `out/hueloop-sneak-peek.mp4`. Open `story.html?play` (served from the repository root) to watch it live, or `?f=200` for one frame.

## Make the After Effects project (on a Mac)

1. Install [Node.js](https://nodejs.org) (LTS) if you don't have it.
2. Double-click **Make Sneak Peek.command**. The first time, macOS may block it: right-click it and choose **Open**.

It takes a few minutes, and:
1. gets the renderer ready (Playwright's Chromium, and ffmpeg);
2. installs the fonts (Outfit, Inter and JetBrains Mono, SIL Open Font License) into your user fonts;
3. renders the nine background clips on your Mac's GPU into **~/Desktop/Hueloop Sneak Peek/footage/**;
4. opens After Effects, builds the project and saves **Hueloop Sneak Peek.aep** in that folder, with the comp in the Render Queue.

Then press **Render**. `Hueloop Sneak Peek.mp4` goes next to the project.

If After Effects was already open before the fonts were installed, quit it and run `Build Hueloop Sneak Peek.jsx` again from **File › Scripts › Run Script File…**. If a step of the build has a problem, the script finishes the rest and lists what went wrong.

## The story

The beat is 128.6 BPM, so a beat is exactly 14 frames and every cut lands on one.

| Frames | Time | Shot |
| --- | --- | --- |
| 0–91 | 0:00 | **The void.** A spark in the dark. "Every intro." "Every stream." "Every slide." → "It all starts with *a background.*" |
| 91–112 | 0:03 | **Ignition.** The spark flares and bursts open into Phantom Arc, with a ring of light racing out. |
| 112–182 | 0:03.7 | **"Shape the light."** A cursor grabs Comet Light's curve and drags it; the light follows. |
| 182–252 | 0:06 | **"Every design moves."** Molten Silk, Liquid Glass, Galaxy, Aurora and Soap Bubbles, one per beat. |
| 252–308 | 0:08.4 | **"Coming soon"** closes in out of a blur over Light Prism, and a line of light draws under it. |
| 308–390 | 0:10.3 | **The logo.** The spark flies in and lands in the "o" of hueloop, with a rainbow wheel. "Backgrounds that come alive." **Follow for launch** · hueloop.app |

## Changing it

- **Text.** Every line is a text layer: retype it in After Effects.
- **Timing.** Layers are trimmed to the cuts, and the comp markers name each scene. The music layer has a marker on every beat.
- **Backgrounds.** Swap a clip with Alt/Option-drag in After Effects. To change which preset renders, edit `CLIPS` in `plates.js`, then run the command again.
- **The curve's drag.** `ROUTE` in `plates.js`: the light and the After Effects curve and cursor all follow it (through `footage/clips.json`).
- **Music.** `python3 soundtrack.py hueloop-sneak-peek.wav` (needs numpy and scipy) after editing it.

## Files

```
Make Sneak Peek.command        Builds the After Effects project (above)
edit.js                        The shots: which preset plays where, and the curve drag
story.html / story.js          The finished video; render-story.mjs renders it
render-plates.mjs              Renders the footage (plates.html / plates.js) and footage/clips.json
Build Hueloop Sneak Peek.jsx   Builds and saves the After Effects project
soundtrack.py                  The music, synthesized in code → hueloop-sneak-peek.wav
wheel.png                      The color wheel inside the logo's "o"
fonts/                         Outfit, Inter, JetBrains Mono (SIL Open Font License)
```
