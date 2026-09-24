# Backdrop: animated background studio

Backdrop is a browser app for designing detailed gradient backgrounds and exporting them as high-resolution images, seamlessly looping videos or live wallpapers. The idea comes from [Colir](https://colir.space/), a curve-driven gradient editor. Backdrop covers the same ground and adds animation, video export and many more effects.

Everything renders on the GPU with WebGL 2. The app is plain HTML, CSS and ES modules. There is no build step and no server code, and nothing is uploaded anywhere.

## Features

### Color and shape
- **Gradient bar.** Up to 16 color stops. Click the bar to add a stop, drag a stop to move it, drag it off the bar to delete it. The bar also has reverse and distribute buttons.
- **Blend space.** Choose OKLab (smooth), OKLCH (vivid hues), linear RGB or sRGB, with linear or smooth easing between stops.
- **Palette generator.** 13 color harmonies: analogous, complementary, triadic, pastel, neon and more.
- **8 shape modes:**
  - **Curves** (Colir-style): X and Y curves sculpt how color flows. They can be combined with mix, multiply, screen, max, difference or add.
  - **Mesh**: color points you drag directly on the canvas.
  - **Linear**, **Radial**, **Conic**, **Diamond** and **Spiral**.
  - **Fluid**: an organic noise field.
- **Mapping.** Edge handling (clamp, repeat or mirror), repeat count, offset, a tone curve, and posterized bands with adjustable feather.

### Distortion
- **Warp and Liquid.** Two passes of domain-warped fractal "flow noise", with controls for scale, detail, flow and seed.
- **Swirl**, **Waves**, **Ripple**, **Kaleidoscope** and **Pixelate**.
- **Fluted glass.** A reeded-glass refraction effect with a rib count, an angle, and rib lighting.

### Texture and lighting
- **Grain.** Film grain that is animated or static, mono or color, with 13 blend modes.
- **Glitter.** Star sparkles with twinkle, rays, tint, density and size controls.
- **12 patterns:** dots, grid, lines, wavy lines, checker, hexagons, plus signs, halftone, scanlines, rings, and contour lines that follow the gradient like a topographic map.
- **Light and lens.** Glow (bloom), soft focus, chromatic aberration, vignette, and retro ordered dithering.
- **Color grading.** Exposure, contrast, brightness, saturation, hue shift (in OKLab) and temperature.

### Motion
Every animated value is a whole number of cycles per loop, so every animation loops seamlessly. The animated values are:
- noise evolution
- warp drift
- color flow through the gradient
- rotation
- mesh orbit
- wave and ripple travel
- glitter twinkle
- hue cycling
- film grain

### Export
- **Image.** PNG, JPG or WebP at 1×, 2×, 3× or 4× the canvas size, up to your GPU's limit (usually 8K or more).
- **Video.** MP4 (H.264) or WebM (VP9) at 24, 30 or 60 fps, up to 4K. Each frame is rendered and encoded individually with WebCodecs (not screen-recorded), so the loop is frame-exact. If WebCodecs is missing, the app falls back to real-time recording.
- **Live wallpaper.** A single self-contained `.html` file (about 70 KB) that renders the animation live at any screen size. You can use it with:
  - Lively Wallpaper or Wallpaper Engine on Windows
  - Plash on macOS
  - an OBS browser source or signage screen
  - an `<iframe>` hero background on a website
- **Project.** Share links that contain the whole design, save and open `.json` files, and autosave in the browser.

### Workflow
- 19 curated presets, plus **Surprise me** for random scenes and **R** for random palettes.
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
js/export.js            Image, video (WebCodecs) and live-wallpaper export
js/ui/*.js              Controls, panels, gradient editor, curve editor, stage, export dialog
vendor/                 mp4-muxer and webm-muxer (MIT) for video containers
```

Rendering happens in two passes:
1. **Scene pass.** Applies the distortions (pixelate → glass → kaleidoscope → swirl → waves → ripple → warp), evaluates the shape field, and looks up the baked gradient. It writes to a half-float texture, storing the field value in alpha so contour lines can follow it.
2. **Post pass.** Samples that texture's mipmaps for glow and soft focus, then applies chromatic aberration, color grading, patterns, vignette, glitter, grain and dithering.

## Credits

- 2D flow noise is based on psrdnoise by Stefan Gustavson and Ian McEwan (MIT).
- Video containers are written with [mp4-muxer](https://github.com/Vanilagy/mp4-muxer) and [webm-muxer](https://github.com/Vanilagy/webm-muxer) by Vanilagy (MIT).
- Inspired by [Colir](https://colir.space/).
