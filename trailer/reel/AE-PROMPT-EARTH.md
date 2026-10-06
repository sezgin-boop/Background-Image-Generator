# Prompt for your After Effects conversation — Hueloop Reel "Earth"

Paste everything below the line into the conversation where you work on After Effects. First write the name of your voiceover program on the **Voiceover program** line (or leave it blank and it will look for it).

---

**Voiceover program on this Mac:** ____________________

You are a senior motion designer working in Adobe After Effects (latest version, macOS). Build a complete, well-organized After Effects project for a vertical Instagram Reel that promotes **Hueloop** (hueloop.app), a browser app for making animated gradient backgrounds. The style is a calm, premium SaaS product video, in the spirit of Apple, Linear or Framer launch videos. It should **not** feel rushed: every shot breathes, the motion is smooth and eased, there are no whip pans or glitch effects, and the text is short and very readable. The editor will add extra effects afterwards, so keep everything editable: live text layers, precomps, and clearly named controls. Do not flatten anything.

## 1. Deliverables

1. `Hueloop Reel - Earth.aep`, saved next to the `footage/` folder, using relative paths.
2. A main comp `REEL_Earth_1080x1920` that plays the whole Reel.
3. Rendered `Hueloop-Reel-Earth.mp4` (H.264, 1080×1920, 30 fps, 16–20 Mbps VBR 2-pass, AAC 320 kbps, Rec.709). Also a ProRes 422 HQ master `.mov` if the render queue allows it.
4. The voiceover you generate (§5): `footage/vo/voiceover.wav`, plus each line on its own in `footage/vo/lines/` (`VO1.wav` … `VO9.wav`).
5. A short `EDIT-NOTES.txt` that lists the comps, where each text layer lives, the voice you chose and how you made the voiceover, and anything you could not do.

## 2. Comp settings

- 1080 × 1920, square pixels, **30 fps**, about **26 s** (780 frames). The final length follows the voiceover (see §5).
- Color: Rec.709, 8-bit is fine; use 16-bit if gradients band.
- Turn on **motion blur** for all moving layers (shutter 180°, 16 samples).
- **Instagram safe zones:** keep all text and important UI out of the top **250 px** and the bottom **340 px**, and keep 60 px from the left and right edges. Add a guide layer named `GUIDE_SafeZones` (guide layer, so it never renders).

## 3. Brand

- **Fonts** (in `fonts/`; install them first):
  - **Outfit** for headlines: SemiBold 600 at −50 tracking, and Black 900 for the wordmark.
  - **Inter** for small text and labels: Medium 500 or SemiBold 600.
- **Colors:**
  - Ink `#1D1D1F`; secondary ink `#3A3A3F`; muted `#6E6E73`.
  - Off-white `#F5F3EF`; site background `#060609`.
  - Brand gradient (buttons and accents only): `#7C5CFF → #C55CF0 → #FF5E8A` at 135°.
  - The logo's "o" is a color wheel: use `footage/assets/hueloop-logo-dark.png` or `hueloop-logo-white.png` as they are. Never recolor the logo.
- **Glass pill** (for captions and labels): white at 72% opacity with Gaussian blur 24 behind it (an Adjustment layer masked to the pill, or CC Composite plus Fast Box Blur). Corner radius equals full height, plus a 1.5 px inner highlight `rgba(255,255,255,0.95)` along the top edge and a soft shadow: 0 px distance down 20 px, blur 50 px, `#462D14` at 20% (a warm brown, to suit the earth tones; use it for every shadow in this Reel).
- **Easing:** everything eases in and out. Use a speed graph like a cubic-bezier (0.2, 0.8, 0.2, 1): Easy Ease with 75–85% influence on the outgoing handle. Typical move: 14–20 frames. Text fades in and moves up 24 px over 12 frames, and fades out over 8 frames.

## 4. Footage (all in `footage/`)

All video is 30 fps and loops or plays cleanly.

| File | Size | What it is |
|---|---|---|
| `site/01-home-hero.mp4` | 2880×1800 (a 1440×900 browser at 2×) | hueloop.app hero. The cursor glides to **Start creating — free** and rests on it (3.5 s). |
| `site/03-studio-presets.mp4` | same | The studio with the **Earth backgrounds** filter open. Clicks **Terracotta Clay**, then **Sage Mist**, then **Teal Clay** (5 s). |
| `site/04-studio-move-color.mp4` | same | Teal Clay: the cursor grabs one of the design's **color points** on the canvas and drags it; the tones flow with it live (6.3 s). |
| `site/05-studio-colors.mp4` | same | Terracotta Clay's color variations: **Forest → Ocean → Gold** (5 s). |
| `site/06-studio-export.mp4` | same | Opens **Export** (on Terracotta Clay), switches to **Video**, rests on **4K** (4.5 s). |
| `site/*.cursor.json` | — | For each recording: the cursor tip position per frame (video pixels) and the frames where it clicks. Use it for zooms that follow the cursor (§7). |
| `plates/bg-sand.mp4`, `bg-blush.mp4`, `bg-sage.mp4`, `bg-teal.mp4` | 1080×1920 | Moving background plates (6 s seamless loops): the Desert Sand preset and three recolored versions, the same backgrounds as the Earth carousel. Loop them with Time Remap or `loopOut()`. |
| `plates/slide-terracotta-16x9.mp4` | 1920×1080 | The "Terracotta Clay" preset, a moving slide background (6 s loop). |
| `plates/earth-01-stone.mp4` … `earth-10-cocoa.mp4` | 1080×1920 | The ten presets of the Earth collection, full screen (6 s loops). |
| `assets/hueloop-logo-dark.png`, `hueloop-logo-white.png` | transparent | Wordmark. |
| `assets/ui-click.wav`, `assets/soft-whoosh.wav` | — | UI click (place on every cursor click) and a soft transition whoosh. |
| `vo/voiceover.wav` | — | **You generate it first** (§5), with the open-source voiceover program on this Mac. |

The screen recordings are real captures of hueloop.app and its studio, with the cursor already drawn in. Do not add a second cursor.

## 5. Voiceover: generate it first, then build to it

Make the voiceover **before** you build the shots, so the cuts follow the real voice.

### 5.1 The program
- Use the **free, open-source text-to-speech program** named at the top of this brief. It runs locally on this Mac.
- If that line is blank, find the one that is installed: look for an app in `/Applications`, or a command in the Terminal such as `kokoro`, `piper`, `tts` (Coqui), `f5-tts` or `chatterbox`. Use its own documentation (`--help`) to learn its options.
- **Do not** use paid or online voice services.
- **Do not** use the robotic macOS `say` voice.
- **If you can't run programs on this Mac yourself,** don't skip the voiceover: tell me, step by step, exactly what to type and click in the program to make each line (the voice, the settings and the text), and which file name to save it as. Wait for me to make the files, then carry on from §5.4. If the program won't run at all, make a clearly labeled placeholder with `say`, finish the project, and explain the problem in `EDIT-NOTES.txt`.

### 5.2 The voice
- A natural adult voice, **calm, warm and confident**, like a premium product launch video. Not a hype ad, not a news reader. US or UK English, mid to low pitch.
- If the program has several voices, generate VO1 and VO3 with **two or three candidates**. Keep the most natural and least robotic one, and use **that same voice for every line**. Name the voice in `EDIT-NOTES.txt`.
- Pace about **150 words per minute**. If the program has a speed setting, start at its normal speed. Never go faster than 1.1×.

### 5.3 The lines
Generate **each line as its own file** (`footage/vo/lines/VO1.wav` … `VO9.wav`). Feed the program the **"Text to speak"** column: it is spelled so the voice pronounces it right. "Hueloop" is said "HUE-loop" (rhymes with "blue loop"). The **Caption** column is what appears on screen.

| # | Starts | Text to speak | Caption / meaning |
|---|---|---|---|
| VO1 | 0:00.3 | Your slides are boring. | "Your slides are boring." |
| VO2 | 0:02.3 | Your background doesn't have to be. | "Your background doesn't have to be." |
| VO3 | 0:04.8 | Hue-loop makes animated backgrounds, with zero design skills. | "Hueloop makes animated backgrounds, with zero design skills." |
| VO4 | 0:08.2 | Pick a preset… | "Pick a preset…" |
| VO5 | 0:11.2 | …move the color where you want it… | "…move the color where you want it…" |
| VO6 | 0:14.6 | …swap the mood in one click… | "…swap the mood in one click…" |
| VO7 | 0:17.1 | …and export a seamless four K loop. | "…and export a seamless 4K loop." |
| VO8 | 0:19.8 | New this week: Earth. Ten calm earth tones. Every one moves. | "New this week: Earth. Ten calm earth tones. Every one moves." |
| VO9 | 0:23.3 | Try it free at Hue-loop dot app. | "Try it free at hueloop.app." |

Listen to every file. Re-generate any line that has a wrong pronunciation (especially "Hue-loop"), a glitch, a strange pause or a rising "question" tone at the end.

### 5.4 Timing and the final file
1. **Trim** the silence at the start and end of each line, leaving about 60 ms.
2. **Measure** each line's length.
3. **Place** each line at its start time. A line must end at least 0.2 s before the next one starts.
   - If a line runs long, first try the program's speed at up to 1.1×.
   - If it still runs long, move the following lines later. The Reel may grow to **28 s at most**. Move the shot cuts with the lines.
4. **Mix** all lines into one mono file, `footage/vo/voiceover.wav`: 48 kHz, 24-bit.
5. **Set the loudness** to **−14 LUFS integrated**, with peaks no higher than **−1 dBTP**. With ffmpeg, for example: `ffmpeg -i mix.wav -af loudnorm=I=-14:TP=-1:LRA=7 -ar 48000 -ac 1 -c:a pcm_s24le voiceover.wav`.
6. **In After Effects:**
   - Put `voiceover.wav` on a layer named `VO`, with a **layer marker at the real start of every line** (named VO1 … VO9).
   - Start each shot (§6) on its line's marker. The times in §6 are the plan; the real voice wins.
   - Keep each caption on screen while its line is spoken.

## 6. Shot list

Build each shot as its own precomp (`S01_Hook_Boring`, `S02_Hook_Reveal`, …), all 1080×1920, sequenced in the main comp. On-screen text repeats the key words of the VO (many people watch muted), and there is only one caption on screen at a time.

### S01 · Hook, part 1 · 0:00.0–0:02.2 · "Your slides are boring."
- **Background:** a flat, lifeless gray `#E6E6EA` with a very slight vignette.
- **Center:** a **16:9 presentation slide** (900 × 506 px, radius 18, soft shadow), plain white. On it: the title "Q3 Update" (Inter SemiBold 44, `#9A9AA0`, left aligned at 56 px) and three gray bullet bars (`#E3E3E8`, 14 px tall, widths 70% / 55% / 62%). It should look dull on purpose.
- **Motion:** the slide starts at 96% scale and drifts slowly to 100% over the whole shot (linear ease). No other motion. This stillness is the hook.
- **Caption** above the slide, in the upper safe area at about y = 520: **"Your slides are boring."** in Outfit 600, 84 px, `#1D1D1F`, centered.

### S02 · Hook, part 2 (the reveal) · 0:02.2–0:04.6 · "Your background doesn't have to be."
- The same slide stays in place. Its white background **comes alive**: `plates/slide-terracotta-16x9.mp4` fills the slide (masked to the rounded rect), revealed with a soft **radial wipe** from the center (Radial Wipe or a feathered, expanding mask, feather 120, 16 frames). At the same moment, the gray room crossfades to `plates/bg-sand.mp4` (12 frames).
- The slide's text turns crisp and dark: the title becomes "Q3 Update" in `#1D1D1F`, and the bars become white glass at 60% opacity.
- **Caption** changes, with the old one fading out over 8 frames and the new one moving up and fading in: **"Your background doesn't have to be."** Outfit 600, 76 px, two lines.
- **Sound:** `soft-whoosh.wav` under the wipe, at −14 dB.

### S03 · The site · 0:04.6–0:08.0 · "Hueloop makes animated backgrounds, with zero design skills."
- **Background:** `plates/bg-sand.mp4` continues.
- **Browser window precomp** (`PRECOMP_Browser`, reused in S03–S07):
  - Window width 980 px, centered; the content keeps the recording's 16:10 ratio (content 980 × 612).
  - Top bar 44 px, `#15151C`, with macOS traffic lights (12 px dots `#FF5F57`, `#FEBC2E`, `#28C840`, 8 px apart, 18 px from the left) and a centered URL pill "🔒 hueloop.app" (Inter 16, `#CFCCD8`, pill `rgba(255,255,255,0.07)`).
  - Corner radius 22, a 1 px inner stroke white at 10%, and a drop shadow of 34 px down, 80 px blur, `#462D14` at 35%.
  - Put the footage in a slot so shots can swap recordings.
- **Enter:** the window rises from y + 220 px and 92% scale to its place (window center at y ≈ 900) over 18 frames, with ease.
- **Footage:** `site/01-home-hero.mp4`. At 0:06.5, a gentle **zoom toward the cursor**: 100% → 125% over 20 frames, centered on the cursor position from `01-home-hero.cursor.json` (the button "Start creating — free").
- **Caption** in the upper area, y ≈ 430: **"Zero design skills."** Outfit 600, 80 px. Above it, the dark wordmark `hueloop-logo-dark.png` at 300 px wide, y ≈ 300, fading in 6 frames before the caption.

### S04 · Pick a preset · 0:08.0–0:11.0 · "Pick a preset…"
- The browser window stays. The footage cross-cuts (a straight cut inside the window, not a transition) to `site/03-studio-presets.mp4`, **starting at its frame 20**. Speed 100%; trim to fit.
- **Background** crossfades to `plates/bg-blush.mp4` over 15 frames.
- **Cursor zoom:** follow the cursor from the JSON with a slow 118% zoom so the Earth presets on the left are readable. Keep the zoom **smoothed**: build it as a follow with an expression that averages the cursor over ±8 frames, and never move the camera faster than the cursor.
- **Caption pill** (glass, §3) at the bottom of the safe area, y ≈ 1500: **"Pick a preset"** in Outfit 600, 44 px.
- `ui-click.wav` at every click frame from the JSON, at −10 dB.

### S05 · Move the color · 0:11.0–0:14.5 · "…move the color where you want it…"
- Footage: `site/04-studio-move-color.mp4` from frame 30 to about frame 150. This is the **hero moment of the product**.
- **Zoom** to 140% on the canvas area of the studio (the preview in the middle of the recording) while the color point is dragged (frames 40–148 of the recording), easing back to 100% at the end.
- **Background** → `plates/bg-sage.mp4`.
- **Caption pill:** **"Move the color"**.
- *Optional flourish:* a very soft glow (Glow, threshold 80%, radius 60, intensity 0.3) on the recording only while dragging.

### S06 · Swap the mood · 0:14.5–0:17.0 · "…swap the mood in one click…"
- Footage: `site/05-studio-colors.mp4` from frame 20 to the end.
- **Zoom** 120% toward the right-hand panel ("Color variations"), following the cursor.
- **Background** → `plates/bg-teal.mp4`.
- **Caption pill:** **"Swap the mood"**.
- Click sounds on each click.

### S07 · Export · 0:17.0–0:19.6 · "…and export a seamless 4K loop."
- Footage: `site/06-studio-export.mp4` from frame 20 to the end. The export dialog opens.
- **Background** → `plates/bg-sand.mp4`.
- **Caption pill:** **"Export a seamless 4K loop"**.
- **Exit:** the browser window scales to 96% and fades out over 12 frames at the end of the shot.

### S08 · The Earth collection · 0:19.6–0:23.2 · "New this week: Earth. Ten calm earth tones. Every one moves."
- **Layout:** a **mosaic of ten rounded tiles in three staggered columns**, like the Earth carousel's cover: 3 tiles on the left (column starts 70 px lower), 4 in the middle, 3 on the right (starts 140 px lower). Each column is 320 px wide with 18 px gaps; tile heights vary between 280 and 340 px; radius 28, soft warm shadow. The mosaic may run off the bottom of the frame. Put the ten `plates/earth-XX-*.mp4` loops inside (left: 01 Stone, 06 Terracotta Clay, 08 Slate; middle: 02 Blush Clay, 07 Driftwood, 05 Desert Sand, 10 Cocoa; right: 03 Sage Mist, 04 Dusty Mauve, 09 Teal Clay), over `plates/bg-sand.mp4`.
- **Motion:** the tiles pop in one after another, column by column from the top, every 3 frames: scale 85% → 100% with a little overshoot (max 102%) and opacity 0 → 100, 14 frames each.
- **Top caption:** **"Earth."** in Outfit 600, 150 px, at y ≈ 360. Under it, "Ten calm earth tones. Every one moves." in Outfit 500, 38 px.
- In the last 1 s, the grid slowly pushes in to 106%.

### S09 · End card · 0:23.2–0:26.0 · "Try it free at hueloop.app."
- **Background:** `plates/bg-sand.mp4`.
- **Center:** the wordmark `hueloop-logo-dark.png` large, **760 px wide**, at y ≈ 820. It scales 94% → 100% and fades in over 16 frames.
- **Below it**, at y ≈ 1000: "Free to start. Nothing to install." in Inter Medium 36, `#1D1D1F`.
- **CTA pill** at y ≈ 1400, 18 frames after the logo: a glass pill containing "hueloop.app" in Inter SemiBold 34 and a dark button `#1D1D1F` with white text "Open the studio — it's free →" (Inter SemiBold 30, padding 22 / 36). This should match the carousel's last slide.
- **Loop:** in the last 10 frames, crossfade the logo out to the S01 gray so the Reel loops back into its hook.

## 7. Cursor-following zooms (S03–S07)

Each `*.cursor.json` looks like this:

```json
{ "fps": 30, "size": [W, H], "scale": 2, "clicks": [38, 82, 122], "frames": [[x, y], …] }
```

`frames[i]` is the cursor tip in the recording's pixels at frame *i*. Import it as a JSON footage item and drive the zoom's anchor point with an expression:

```js
// On the footage layer inside PRECOMP_Browser: anchor follows the cursor, averaged for calm motion.
var d = footage("04-studio-move-color.cursor.json").sourceData;
var f = Math.round((time - inPoint) * d.fps) + /* trim offset in frames */ 30;
var n = 8, sx = 0, sy = 0, c = 0;
for (var i = f - n; i <= f + n; i++) {
  var k = Math.max(0, Math.min(d.frames.length - 1, i));
  sx += d.frames[k][0]; sy += d.frames[k][1]; c++;
}
[sx / c, sy / c];
```

Put the matching position expression on the layer so that the anchor point stays centered. Animate **Scale** by hand with keyframes (100 → 118–140 → 100) using the easing from §3. If the JSON approach fails, keyframe the zoom manually, using the click frames listed in the JSON as reference points.

## 8. Sound

- A music bed track named `MUSIC (replace)`. Leave it empty; the editor will pick trending audio in Instagram. If you add a temporary track, keep it at −18 LUFS integrated and **duck it by −10 dB** under the VO with keyframes.
- **VO** (the one you generated in §5) at −14 LUFS integrated, peaks at −1 dBTP.
- **SFX:** clicks at −10 dB and the whoosh at −14 dB.

## 9. Project organization

```
01_MAIN        REEL_Earth_1080x1920
02_SHOTS       S01_Hook_Boring … S09_EndCard
03_PRECOMPS    PRECOMP_Browser, PRECOMP_GlassPill, PRECOMP_Slide16x9, PRECOMP_TileGrid
04_FOOTAGE     site/, plates/, assets/, vo/
05_GUIDES      GUIDE_SafeZones
VO layer       voiceover.wav with a marker per line (VO1 … VO9)
```

- Name every layer.
- **Captions:** use one `CTRL_Captions` null with Slider and Color controls (caption size, color, pill opacity) that the caption layers link to, so the editor can restyle all captions at once.
- Put all caption text on layers whose names start with `TXT_`.

## 10. Before you render

- Scrub the whole Reel and check that no text overlaps the safe zones.
- Check that the loop from the end card back to S01 is smooth.
- Check that the text is legible on a phone: smallest text 34 px, and contrast is fine on every background.
- Check that the recordings are never shown above 100% of their own pixels. They are 2880×1800, so a 980 px window can zoom to about 290% and stay sharp.
- Listen to the whole Reel with the voiceover. Every cut should land on its line, and no line should be cut off.
- Render, then write `EDIT-NOTES.txt`.
