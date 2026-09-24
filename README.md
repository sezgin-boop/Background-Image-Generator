# Backdrop: animated background studio

Backdrop is a browser app for designing detailed gradient backgrounds and exporting them as high-resolution images, seamlessly looping videos or live wallpapers. The idea comes from [Colir](https://colir.space/), a curve-driven gradient editor. Backdrop covers the same ground and adds animation, video export and many more effects.

Everything renders on the GPU with WebGL 2. The app is plain HTML, CSS and ES modules. There is no build step and no server code, and nothing is uploaded anywhere.

## Features

### Color and shape
- **Gradient bar.** Up to 16 color stops. Click the bar to add a stop, drag a stop to move it, drag it off the bar to delete it. The bar also has reverse and distribute buttons.
- **Blend space.** Choose OKLab (smooth), OKLCH (vivid hues), linear RGB or sRGB, with linear or smooth easing between stops.
- **Palette generator.** 13 color harmonies: analogous, complementary, triadic, pastel, neon and more.
- **8 shape modes:**
  - **Curves** (Colir-style): X and Y curves sculpt how color flows. They're combined with one of 11 modes: mix, multiply, screen, overlay, hard light, soft light, lighten, darken, difference, exclusion or add.
  - **Mesh**: color points you drag directly on the canvas.
  - **Linear**, **Radial**, **Conic**, **Diamond** and **Spiral**.
  - **Fluid**: an organic noise field.
- **Mapping.** Edge handling (clamp, repeat or mirror), repeat count, offset, a tone curve, and posterized bands with adjustable feather.

### Distortion
- **Warp and Liquid.** Two passes of domain-warped fractal "flow noise", with controls for scale, detail, flow and seed.
- **Swirl**, **Waves**, **Ripple**, **Kaleidoscope** and **Pixelate**.

### Glass
A textured glass pane in front of the background, in 10 styles: **ribs** (fluted/reeded), **waves**, **rings**, **tiles** (glass blocks), **hex**, **prism**, **bubbles**, **shards** (crystal), **frosted**, and a single glass **orb** that you place with the focus point. Each style has controls for:
- refraction, density, angle and lens curve
- wave amount and irregular (hand-made) widths
- highlight and edge shadow
- frost and rainbow dispersion
- drift animation

### Pattern layers
Stack up to 4 pattern layers on any design. There are 16 types:
- grid, perspective grid, lines, crosshatch, wavy lines and zigzag
- dots, halftone, checker, diamonds, hexagons, triangles and plus signs
- scanlines, rings, and contour lines that follow the gradient like a topographic map

Every layer has its own color, blend mode (13 modes), opacity, cell size, cell ratio, line width, rotation, X/Y position and edge fade. Line patterns add subdivisions (minor lines), dashes and a neon glow; the perspective grid adds a horizon. Layers animate with scroll X/Y, spin and pulse.

### Dots
A dedicated dots layer with:
- **Layouts:** grid, hex, scatter and radial rings
- **Shapes:** circle, square, diamond, ring, sparkle and plus
- **Size & position:** spacing, row spacing, dot size, size variation, position jitter, density, rotation and X/Y position
- **Look:** solid color or colors picked up from the background, halftone (size follows brightness), background dim for an LED-screen look, softness and edge fade
- **Animation:** flicker, a wave of growing and shrinking dots from the focus point, and scrolling or orbiting

### Texture and lighting
- **Grain.** Film grain that is animated or static, mono or color, with 13 blend modes.
- **Glitter.** 6 sparkle shapes (4-ray star, 6-ray star, cross, dot, gem, bokeh) with color, background tint, spacing, size, size variation, ray length and angle, brightness, twinkle speed and depth.
- **Light and lens.** Glow (bloom), soft focus, chromatic aberration, vignette, and retro ordered dithering.
- **Color grading.** Exposure, contrast, brightness, saturation, hue shift (in OKLab) and temperature.

### Still or Motion
A **Still / Motion** switch under the preview picks what you're making. Still turns animation off, lets you scrub to the exact moment you want, and exports images. Motion plays the loop and unlocks video, GIF and live-wallpaper export.

Every animated value is a whole number of cycles per loop, so every animation loops seamlessly. The animated values are:
- noise evolution
- warp drift
- color flow through the gradient
- rotation
- mesh orbit
- wave and ripple travel
- hue cycling
- film grain
- pattern scroll, spin and pulse
- dot flicker, waves and drift
- glass drift and shard shimmer
- glitter twinkle

### Export
- **Image.** PNG, JPG or WebP at 1×, 2×, 3× or 4× the canvas size, up to your GPU's limit (usually 8K or more).
- **Wallpaper pack.** The same design rendered for several screens at once (desktop 4K, Full HD, ultrawide, MacBook, phone, tablet, square, video call) and downloaded as one `.zip`.
- **Video.** MP4 (H.264) or WebM (VP9) at 720p, 1080p, 1440p or 4K, and 24, 25, 30, 50 or 60 fps, with 1 to 5 loops per file. Each frame is rendered and encoded individually with WebCodecs (not screen-recorded), so the loop is frame-exact. If WebCodecs is missing, the app falls back to real-time recording.
- **GIF.** An animated GIF (480 to 1080 px wide, 12 to 25 fps) that loops forever. It uses one palette for the whole loop plus ordered dithering, so gradients don't shimmer.
- **Live wallpaper.** A single self-contained `.html` file (about 70 KB) that renders the animation live at any screen size. You can use it with:
  - Lively Wallpaper or Wallpaper Engine on Windows
  - Plash on macOS
  - an OBS browser source or signage screen
  - an `<iframe>` hero background on a website
- **Project.** Share links that contain the whole design, save and open `.json` files, and autosave in the browser.

### Workflow
- 47 curated presets in categories (Signature, Moodboard, Gradients, Glass, Grids & lines, Dots, Sparkle), plus **Surprise me** for random scenes and **R** for random palettes.
  - **Signature** (Friday, Lau, Promin, Vertex, Giger) recreates Colir's templates of the same names in Backdrop's engine, matched side by side against screenshots of the originals.
  - **Moodboard** (Aqua Chrome, Black Ribbons, Light Flutes, Blue Satin, Aura Ring, Teal Eclipse, Sliced Sun, Red Lens, LED Waves) recreates a set of Pinterest reference wallpapers: chrome, glossy ribbons, fluted glass, grainy satin, glass orbs and LED screens.
- Chips at the top of the effects panel jump to any section, and they light up when that effect is on.
- Undo and redo, double-click a slider label to reset it, and arrow keys to nudge values.
- Canvas presets for desktop (up to 5K, ultrawide, MacBook and iMac), work (Zoom/Teams/Meet, slides, LinkedIn, X), and mobile or social sizes.
- A fullscreen preview, a timeline scrubber, and on-canvas handles for mesh points and the focus point.
- The preview automatically lowers its resolution to keep editing smooth.

## Keyboard shortcuts

| Key | Action |
| --- | --- |
| `Space` | Play / pause |
| `←` `→` | Step one frame (hold Shift to step one second) |
| `R` / `Shift+R` | Random palette / random scene |
| `E` | Export |
| `F` | Fullscreen preview |
| `H` | Show / hide handles |
| `Del` | Remove the selected color stop |
| `Ctrl/⌘+Z`, `Ctrl/⌘+Shift+Z` | Undo / redo |
| `?` | Show all shortcuts |

## Run locally

ES modules have to be served over HTTP. Opening `index.html` directly from disk won't work. Any static server is fine:

```bash
npx serve .
# or
python3 -m http.server 8000
```

Then open the printed URL. You need Chrome, Edge, Firefox or Safari 15 or later, with hardware acceleration enabled. MP4 export needs H.264 encoding support, which Chrome, Edge and Safari 17+ have.

## Deploy

The site is fully static, so it runs on any static host: GitHub Pages, Netlify, Vercel or Cloudflare Pages.
This repo includes `.github/workflows/pages.yml`, which publishes the site to GitHub Pages on every push to `main`. To turn it on, go to **Settings → Pages → Build and deployment → Source** and choose **GitHub Actions**.

## Project structure

```
index.html              App shell
css/style.css           UI styles (dark, responsive)
js/main.js              Bootstrap: store, preview loop, timeline, shortcuts, autosave
js/renderer.js          WebGL2 renderer (scene pass + post pass), self-contained
js/state.js             Default document, store with undo/redo, share-link encoding
js/color.js             sRGB / linear / OKLab / OKLCH math, gradient baking, harmonies
js/curves.js            Monotone cubic curves and curve presets
js/presets.js           Canvas sizes and scene presets
js/random.js            Palette and scene randomizers
js/export.js            Image, wallpaper pack, video (WebCodecs), GIF and live-wallpaper export
js/gif.js               Animated GIF encoder (median-cut palette, ordered dither, LZW)
js/zip.js               Minimal ZIP writer for the wallpaper pack
js/ui/*.js              Controls, panels, gradient editor, curve editor, stage, export dialog
vendor/                 mp4-muxer and webm-muxer (MIT) for video containers
```

Rendering happens in two passes:
1. **Scene pass.** Applies the distortions (pixelate → glass refraction → kaleidoscope → swirl → waves → ripple → warp), evaluates the shape field, and looks up the baked gradient. It writes to a half-float texture, storing the field value in alpha so contour lines can follow it.
2. **Post pass.** Samples that texture's mipmaps for glow and soft focus, then applies glass dispersion, chromatic aberration, color grading, pattern layers, dots, vignette, glitter, grain and dithering.

## Credits

- 2D flow noise is based on psrdnoise by Stefan Gustavson and Ian McEwan (MIT).
- Video containers are written with [mp4-muxer](https://github.com/Vanilagy/mp4-muxer) and [webm-muxer](https://github.com/Vanilagy/webm-muxer) by Vanilagy (MIT).
- Inspired by [Colir](https://colir.space/).
