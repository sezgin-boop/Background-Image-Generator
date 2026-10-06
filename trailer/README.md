# Hueloop trailer

> **Making posts and videos on a Mac:** use `Hueloop Renders.command`. Put it on the Desktop once (see below) and double-click it: it updates its own hidden copy of these tools (`~/.hueloop-renders`), asks what to make (the menu is `JOBS` in `renders.mjs`), renders it, and puts the finished files in `Desktop/Hueloop Renders/<name>/`. One-time setup, in Terminal:
>
> ```sh
> git -C ~/Desktop/Background-Image-Generator fetch origin claude/intelligent-clarke-26w16a
> git -C ~/Desktop/Background-Image-Generator show "origin/claude/intelligent-clarke-26w16a:trailer/Hueloop Renders.command" > ~/Desktop/"Hueloop Renders.command"
> chmod +x ~/Desktop/"Hueloop Renders.command"
> ```

A 48-second launch trailer for hueloop.app. Every background in it is a real Hueloop preset, rendered live by the app's own WebGL engine (`js/renderer.js`), so the trailer shows exactly what the product makes.

## The story

The thread through the trailer is a **spark**: the four-pointed star from the logo's "o".

| Time | Scene | What happens |
| --- | --- | --- |
| 0:00 | **Void** | A lone spark in the dark. "Every intro. Every stream. Every slide." → "It all starts with *a background.*" |
| 0:05 | **Flat** | The background everyone settles for: flat gray, `background_final_FINAL_v7.jpg`. "Most of them just… sit there." |
| 0:07 | **Ignition** | The spark returns, flares, and bursts open into a live preset (Phantom Arc). |
| 0:08 | **Title** | "Backgrounds that **come alive.**" |
| 0:13 | **Montage** | Presets cut on the beat: *Auroras. Glass. Chrome. Space. Sparkles.*, then eight fast cuts with a preset counter racing to 146. |
| 0:22 | **01 Pick a preset** | The camera pulls back from the last shot into a tilted wall of 99 presets: "146 presets." It then dives into another one. |
| 0:25 | **02 Make it yours** | That preset lands in a studio window. A cursor swaps its colors in one click (three moods), drags Warp, then drags a light's curve. |
| 0:32 | **03 Bring it to life** | Teal Eclipse on real keyframes, with the timeline running and the loop counter ticking over. |
| 0:37 | **04 Export anywhere** | A laptop and a phone running presets; MP4 4K, PNG 8K, live wallpaper and React exports fill up and check off. |
| 0:42 | **Finale** | The spark flies in and lands in the "o" of the wordmark. "Backgrounds that come alive." · **Start creating — free** · hueloop.app. The spark is the last light to go out. |

The edit sits on a 120 BPM grid (a beat is 0.5 s), and the soundtrack is written to it.

## Files

```
trailer.html, trailer.css, trailer.js   The trailer: one 1920×1080 stage, drawn from a single time value
render.mjs                              Frame-exact video renderer (Playwright + ffmpeg)
soundtrack.py                           The soundtrack, synthesized in code (numpy + scipy)
after-effects/build-hueloop-trailer.jsx After Effects project builder
fonts/                                  Outfit, Inter, JetBrains Mono and Caveat (SIL Open Font License)
out/                                    Rendered videos and audio (not committed)
```

## Watch it live

Serve the repository root (for example `npx http-server -p 8080`), then open:

- `http://localhost:8080/trailer/trailer.html?play` plays the trailer in real time, rendered live on your GPU.
- `?t=26.5` shows a single moment (in seconds), and `?play&t=40` plays from there.
- `?scale=1` renders presets at full resolution (the default, 0.75, is lighter).
- `?plates` hides the headlines (see After Effects below).

The stage is a fixed 1920×1080, so size the browser window to match, or zoom out.

## Render the video

```sh
npm i -g playwright                       # once; also needs ffmpeg on PATH
python3 trailer/soundtrack.py trailer/out/hueloop-trailer.wav
node trailer/render.mjs --audio trailer/out/hueloop-trailer.wav
```

This writes `trailer/out/hueloop-trailer.mp4` (the finished trailer with sound) and `trailer/out/hueloop-trailer-plates.mp4` (the same picture without the headlines) in one pass: each frame is rendered once and captured twice. Every frame is rendered on its own and captured exactly, so the video never drops a frame whatever the machine. Options: `--fps 60`, `--scale 1` (sharpest), `--workers N`, and `--from 22 --to 26` for part of the timeline. On a machine without a GPU, set `GL=swiftshader` (slow: a few seconds a frame).

## After Effects

1. Render the videos (above), or use the ones you were sent.
2. Put `hueloop-trailer-plates.mp4` (or its four 12-second parts, `hueloop-trailer-plates-1.mp4` … `-4.mp4`) and `hueloop-trailer.wav` next to `build-hueloop-trailer.jsx` (or in `trailer/out/`).
3. Install **Outfit** and **Inter** (free on Google Fonts).
4. In After Effects: **File → Scripts → Run Script File…** and pick `build-hueloop-trailer.jsx`.

You get a comp **Hueloop Trailer** (1920×1080, 30 fps, 48 s). It has:
- the plates video (locked) and the soundtrack;
- every headline as a live text layer, animated as in the finished trailer: words rise out of their line, the montage words scale and blur in, and the title leaves in a blur;
- a marker at every scene.

Retype a line, change a font or slide a layer, and it stays in sync with the cut. The small labels, UI, devices and logo are part of the plates. To change those, or the presets themselves, edit `trailer.js` and re-render.

## Making changes

- **Presets.** Every shot names its preset by id in `trailer.js`: the `CUTS` list for the montage, and `presetState('…')` for the title (`aura-phantom-arc`), studio (`aurora`, `comet-light`), life (`teal-eclipse`), devices (`aura-nova`, `molten-silk`) and finale (`aura-galactic-bloom`). The ids are listed in `js/presets.js`.
- **Timing.** Scene windows are in `SCENES`, and each scene's moments are written as times in seconds next to it.
- **Copy.** Headlines are plain text in `trailer.html`; they're split into words automatically.
- **Sound.** Section levels, chords (`CHORDS`) and hits are in `soundtrack.py`. Keep hits on the 0.5 s grid so they stay on the cuts.
