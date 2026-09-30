# Hueloop: animated background studio

Hueloop is a browser app for designing detailed gradient backgrounds and exporting them as high-resolution images, seamlessly looping videos or live wallpapers. **Layouts** (hueloop.app/layouts) puts those backgrounds behind social media posts, stories and carousels, with your own photos and text. The idea comes from [Colir](https://colir.space/), a curve-driven gradient editor. Hueloop covers the same ground and adds animation, video export and many more effects.

Everything renders on the GPU with WebGL 2. The app is plain HTML, CSS and ES modules. There is no build step. The only server code is the Pro license check and optional email accounts; designs stay in the browser unless someone signs in and saves them to their account.

## Features

### The studio
- **Liquid glass.** The panels, top bar, motion bar, menus and windows are frosted glass lit from behind by a soft, blurred copy of the design you're working on, so the whole studio takes on its colors. When the colors change (a palette, a color variation, a new preset), the glow drifts to the new colors over a second or two instead of flashing, while the design itself changes at once. The glow is built to cost next to nothing while the preview plays: the renderer hands over a tiny, already averaged copy of each frame (one of the scene's mip levels, read in the background with a fence, so the page never waits for the GPU), the blur and extra color are applied to that 64 × 40 picture in JavaScript, and the panels that sit over it don't blur what is behind them (it is already soft). Bright designs glow more gently so text stays easy to read, and the glow turns off when the system asks for reduced transparency.
- **Side rail.** **Presets**, **Design** (canvas, colors, shape and curves) and **Saved** (My designs) each get the full height of the left panel. Click the open one again, or press `\`, to hide the panel for a bigger canvas. Effects and motion stay in the right panel, with chips at the top that jump to each section. Each rail button has its own color (violet presets, blue design, amber saved, pink What's new, mint shortcuts), so they read at a glance.
- **What's new.** The sparkle button at the bottom of the rail (or `N`; on phones, the sparkle next to the logo) opens the changelog: every release, newest first, with a colored tile per change, live thumbnails of the presets it added, and a **Try it** button that takes you straight to the feature (opens the preset, shows the New presets, opens Shapes or the Mono palettes, adds a 3D shape…). A pink dot on the button means there is something you haven't seen. Recently added features carry a **NEW** badge (the 3D shape object, the Shapes section, the Mono palettes, the New category and new preset cards) that goes away by itself six weeks after the feature arrived. The notes live in `js/whats-new.js`, which the home page reads too; everything added on the same day goes into one entry.
- **Preset browser.** Search by name, category or color ("blue", "gold", "pastel", "dark blue"; `/` jumps to the search box, Enter applies the first result). Categories sit in one scrolling strip; **New** gathers everything added recently. **All** shows one row per category (favorites first) with **See all** for the full grid, or switch to a grid of everything. The preset in use is outlined, and thumbnails are drawn for the cards on screen first, in the background (their pixels are read back once the GPU is done and encoded off the main thread), so they never make the playing preview stutter. It stays compact however many presets are added.
- **Motion bar.** Above the canvas: Still/Motion, back to the start, play, previous and next keyframe, **Keyframes** (amber, with the number of animated settings), Preview, Curves, handles and fullscreen. Under them is the timeline: the current time, a seconds ruler (click or drag it to move the playhead), the track with the keyframes marked on it, and the **Loop** length (3 to 60 s). The keyframe editor opens right under it.

### Color and shape
- **Gradient bar.** Up to 16 color stops. Click the bar to add a stop, drag a stop to move it, drag it off the bar to delete it. The bar also has reverse and distribute buttons.
- **Blend space.** Choose OKLab (smooth), OKLCH (vivid hues), linear RGB or sRGB, with linear or smooth easing between stops.
- **Cinematic palettes.** 67 palettes in six groups: film looks (Teal & Orange, Neon Noir, Desert Epic, Tungsten 800, Bleach Bypass…), neon & night, light & nature, Aura (Sunrise Drift, Aurora Nova, Phantom Arc, Cosmic Dust…), mono (18: black and white from Film Noir and Hard Contrast to Graphite and Pearl, toned prints like Selenium, Cyanotype and Gold Leaf, and tinted monos such as Charcoal & Cream, Mocha, Sage, Slate, Deep Teal, Dusty Rose and Plum), and thermal (Ironbow, Rainbow Heat, White Hot…). A palette is mapped onto your design by gradient order and lightness, so the image keeps its structure and only the colors change. Objects are recolored too, and film looks add a matching split-tone grade. The **Cinematic** button (or **R**) steps through them.
- **Palette generator.** 13 color harmonies: analogous, complementary, triadic, pastel, neon and more.
- **Colors from a picture.** Drop a photo on the box (or open one, a screenshot, or the image layer) and Hueloop finds its main colors by grouping similar pixels in OKLab. It offers three palettes (natural, vivid and night): apply one to recolor your design while keeping its lights and darks, or use its colors as the gradient directly.
- **Trying palettes in a row.** Each palette recolors the colors you had before the first one, so clicking through palettes never darkens or muddies the design. Once you change a color by hand, that becomes the new starting point.
- **16 shape modes:**
  - **Curves** (Colir-style): X and Y curves sculpt how color flows. They're combined with one of 11 modes: mix, multiply, screen, overlay, hard light, soft light, lighten, darken, difference, exclusion or add. Press **C** to edit both curves directly on the canvas, like Colir: the X curve runs across the image, the Y curve (dashed) runs down it. Each curve also has strength, repeat and shift controls, smooth or straight segments, numeric point editing, mirror and random buttons, and can scroll or wave over time.
  - **Mesh**: color points you drag directly on the canvas.
  - **Linear**, **Radial**, **Conic**, **Diamond** and **Spiral**. Radial has a **focal point** that shifts the inner colors toward one side, like light falling on a ball.
  - **Fluid**: an organic noise field.
  - **Sky**: soft clouds drifting over a sky that gets lighter toward the horizon. Its colors run from the clouds to the top of the sky. Controls: cloud size, cloud cover, billow, softness, horizon light, and in motion the wind, its direction and how often the clouds change shape.
  - **Aurora**: curtains of light rising from a folding band over a starry night, colored from the brightest light to the night. Controls: size, fold, curtain height, band height, stars, which way the curtains rise, drift along the band and how the rays dance.
  - **Flow**: a soft fluid blend where each color is a spot you drag on the canvas (like Mesh), pushed through a two-level warp with scale, distortion, swirl around the focus point and blend.
  - **Retro**: soft, grainy blobs of color on a ground, like a 70s poster. The first color is the ground; drag the dots to move the blobs, and set their size, softness, drift and grain.
  - **Mist**: mountain ranges one behind another, sinking into mist under a low sun or moon. Colors run from the sun through the haze and the sky to the nearest range. Controls: ranges, horizon, peaks, sharp peaks (rolling hills to jagged), haze, sun size and position, and drift (nearer ranges move faster).
  - **Watercolor**: washes of paint on paper. The first color is the paper; every other color is a wash around its own dot, which you drag on the canvas. Washes darken where they overlap, like real glazes. Choose Wet wash, Pools (hard, dark dried edges) or Glaze (smooth and even), and set wash size, wetness, pigment, dry edges, blooms, granulation, paper tooth and paper warmth; in motion the paint shifts and the washes drift.
  - **Silk**: fabric draped in folds, lit from one side, from highlights to the deepest folds. Controls: folds, depth, drape, gather, angle, close-up, light angle, lustre (satin to glossy), highlights, weave, and ripple (folds rolling past).
  - **Skyline**: a city against the sky (Downtown, Towers or Old town) in up to three rows fading into haze, with lit windows that can twinkle, a sun or moon, and an optional reflection in the water. Controls: rows, height, density, lit windows, ground line, haze, sun and reflection.
  - Each of these eight has its own palettes right under the mode, each shown as a small live preview of your design in those colors (drawn with your current settings while the browser is idle, only while on screen, and redrawn a moment after the style's settings change; the one in use has a check) (12 skies, 8 auroras, 12 flows, 8 retros, 10 mists, 10 watercolors, 10 silks and 8 skylines), and they all loop without a jump: clouds, curtains and ranges drift by blending with a copy one loop behind, and their shapes change a whole number of times per loop.
- **Curve bend (every other mode).** Outside Curves mode, the X and Y curves bend the design instead: raise a point of the X curve to lift that part of the image, move a Y curve point to shift it sideways. Each curve has its own **Bend** amount (at 1 the image follows the curve exactly), and editing a curve switches its bend on. Press **C** to drag them on the canvas in any mode; curve scroll and wave animate the bend too.
- **Mapping.** Edge handling (clamp, repeat or mirror), repeat count, offset, a tone curve, and posterized bands with adjustable feather.

### Distortion
- **Warp and Liquid.** Two passes of domain-warped fractal "flow noise", with controls for scale, detail, flow and seed. **Stretch** pulls the folds into long strands in one direction, for silk, flames or smoke.
- **Blur.** A smooth lens blur over the warped result (objects included), with an optional sharp area around the focus point. Patterns, dots and grain stay crisp.
- **Mirror.** Reflect one half of the image onto the other (top, bottom, left or right) with an adjustable mirror line, a tilt angle and a reflection scale. **Twin** reflects the half that faces the focus point, so whatever sits at the focus reappears on the opposite side, on any canvas shape.
- **Swirl**, **Waves**, **Ripple**, **Burst** (an ink splash of sharp spikes around the focus point, with spike count and sharpness), **Kaleidoscope** and **Pixelate**.

### Glass
A glass pane in front of the background, in 10 styles: **ribs** (fluted/reeded), **waves**, **rings**, **tiles** (glass blocks), **hex**, **prism**, **bubbles**, **shards** (crystal), **frosted**, and **clear** (a flat pane). A single glass ball is now a **Lens orb** object (below). Each textured style has controls for:
- refraction, density, angle and lens curve
- wave amount and irregular (hand-made) widths
- highlight and edge shadow
- frost and rainbow dispersion
- drift animation

**Mask.** The glass can cover just part of the canvas:
- **Shapes:** a **card** (rounded rectangle), a **circle** or ellipse, a **band** across the canvas, or one side of a line (**split**).
- **Controls:** position, width and height, corner radius, rotation, feather and invert (glass outside the shape). Large feathers on a split make a gradual fade into glass.
- **Pane look:** frosted blur, tint, a thin lit rim, a soft shadow underneath, and edge refraction that bends the background along the inside of the edge, like thick liquid glass.
- Drag the square handle on the canvas to move the mask and the corner handle to resize it. Every mask setting can be keyframed.

### Objects
Up to 6 objects on top of any background, of twelve kinds. Each has its own position, size, opacity and motion (float path, pulse, spin), independent of the background. Drag them on the canvas and resize with the ring handle.
- **Lens orb.** A glass ball that refracts whatever is behind it: magnify (0–1), flip like a crystal ball (above 1) or shrink (below 0). It has lens curve, **edge bend** (the glass bends light hardest near its rim, so the edge shows what is behind the middle: a horizon curls around the ball like a crystal ball at dusk), squash, dispersion, highlight, edge shadow, rim light and tint.
- **Sun.** Four styles: sun, eclipse, glowing ring and **window** (your design shows through a round opening in a sky of the disc color, with the glow running out into the sky and a little way into the opening). Controls include disc, glow and rim colors, glow size, glow that follows the bright arc, rim width, arc length and angle, a diamond-ring flare, a horizontal **lens streak** through the bright point, and rays.
- **Black hole.** A lensed accretion disk with an arch above and a ring below the shadow. It has hot, mid and cool colors, brightness, heat, disk tilt and length, ring size, streaks, Doppler brightening, a photon ring, angle and background lensing. **Thin arcs** draws the lensed light as thin loops instead of solid bands: a wide one over the disk and a tight one hugging the hole, like the classic edge-on picture.
- **Bubble.** Three styles: an Apple-style **bowl** (a dish with a ball, a lip that sweeps into wings, surround and side shadow), a glossy **sphere** and an iridescent **soap** bubble.
- **Halo.** An elliptical ring of light that is sharp and bright at its head and spreads into a soft, smoky trail. You can set squash, tilt and light angle, trail direction and length, core width, trail spread (with an outward bias), trail brightness and drift, and core, glow and tail colors. Spin sends the head around the ring.
- **Light line.** Up to 4 per design. A curve of light through up to 8 points you drag on the canvas. It has core, rim and haze colors, and controls for where the light peaks and how it fades in either direction, rim width, haze spread, falloff and side, and glow reach. **Rainbow** splits the haze into a spectrum, like light through a prism. Its motion is sway and a traveling bright point.
- **Particles.** Glowing specks arranged as a **ring**, a **disc**, **spiral** arms, **rays** or a **sphere** (a shell of specks, dense at the rim), plus two real 3D layouts: **Globe 3D** (a turning shell of dots, which can fold like cloth with **Waves** and **Wave size**, the folds moving a whole number of times per loop; **Fold color** gives the dots turned away from you, along the folds and the outline, the accent color) and **Slab 3D** (a block of dots in vertical columns with glowing edges and hollow faces that fold gently, turned to show its side, with dust streaming off it a whole number of times per loop). You can set density, speck size, spread, arm count and twist, a soft haze that follows the shape, and squash and tilt (a ring seen at an angle). They have inner, outer and accent colors, and they spin and twinkle.
- **Light beams.** Shafts of light (god rays) fanning out from a source, broken up by drifting fog. You can set direction, spread, **soft edges** (from a crisp-edged cone to a soft spotlight), reach and falloff, number and sharpness of the shafts, fog amount and scale, glinting dust and a glow at the source. The shafts and fog shimmer a whole number of times per loop.
- **Chrome blob.** A liquid-metal shape made of up to 5 drops that melt together and circle each other. It mirrors a studio sky and ground (or your own gradient) with a sharp horizon. You can set gooeyness, wobble, roundness, extra reflections, horizon, highlight, rim light and a soft shadow.
- **Planet.** A lit 3D sphere with a flowing surface: **marble** (bands pushed into swirls), a **dotted** mesh, **plain**, **chrome** (it mirrors your gradient) or **prism** (wedges of light fanning out from the middle, like a crystal ball splitting light; with the gradient on, each wedge takes its color from it; **Lit part** limits the fan to the side facing the light, and the wedges turn under it) or **voice** (a dark glass orb with two sheets of light folding past each other through its middle, a warm one glowing up from a bright edge and a cool one glowing down, burning white where they meet, like a voice assistant; set the two colors, wave height, ribbon width and brightness). You can set its colors (or use your gradient), pattern size, swirl, dot size, a wobbly outline, the light's direction and how far to the side it is (from front-lit to a thin crescent), rim light, atmosphere glow, gloss, a slice across it and tilt. It spins and its surface flows seamlessly.
- **Sparks.** Sparkles rising from a line (the bottom edge by default), like embers or fairy dust, in three depth layers: near sparks are bigger, softer and faster. You can set the amount, spark size, **feather** (from crisp points of light to soft, out-of-focus glows), glow, a four-pointed star flare, how high they rise, where they start fading, how much they shrink, depth, a warm glow along the bottom and wind. They sway and twinkle on the way up, and loop seamlessly. Drag the handle at the side to change the width.
- **3D shape.** A real 3D solid drawn into the background: sphere, donut, rounded cube, pill, cylinder, gem, cone or blob, or a symbol: **plus (+)**, **asterisk (*)**, **hash (#)** or **star (★)**, whose arms get thicker and softer with Roundness. **Glass** bends the design behind it (refraction, frost, color depth, a rainbow film), **chrome** mirrors the design's own colors with a horizon, **clay** is soft and matte in its own color, and **pearl** shimmers with thin-film color. You can set yaw, tilt and roll, perspective, thickness, twist, bumps, the light's angle, highlight, rim light and a soft contact shadow. It spins, tumbles or rocks a whole number of times per loop, so the loop is seamless.
- **Light streaks.** Sharp blades of prism light, each split like light through a prism: an orange upper edge, a white-hot core and a blue body below. They reach out in rows from a dark seam down the middle, and tilt more toward the right (the **fan**), so they sweep diagonally across the canvas. You can set the three colors, amount, length, thickness, angle, fan, angle variety, bend, sharpness, the prism split (how wide the colored edge is), focus depth (some streaks go soft and out of focus), glow, the center gap and the area they fill. Each streak slides outward and fades in and out a whole number of times per loop, with an optional shimmer.

### Shapes
Up to 16 drawn shapes over the background: lines, arrows, rectangles (with rounded corners), circles and ellipses, corner brackets, crosses, polygons, stars, squiggles and arcs. Each has a color, line width, glow, dashes, rotation and opacity. **Hand-drawn** turns clean lines into pencil strokes with a second, fainter pass, like a sketch. Pick a shape and turn on **Draw on the canvas** to drag it out where you want it (lines go from where you press to where you let go); drag a shape to move it, and use its handles to resize or turn it. Shapes can move too: draw themselves on, pulse, blink like a screen readout, drift, spin, run their dashes along the outline, or **wiggle** (a hand-drawn line redrawn a few times a second, like a cartoon). Their colors follow palettes and can have keyframes.

### Pattern layers
Stack up to 4 pattern layers on any design. There are 16 types:
- grid, perspective grid, lines, crosshatch, wavy lines and zigzag
- dots, halftone, checker, diamonds, hexagons, triangles and plus signs
- scanlines, rings, and contour lines that follow the gradient like a topographic map

Every layer has its own color, blend mode (13 modes), opacity, cell size, cell ratio, line width, rotation, X/Y position and edge fade. Line patterns add subdivisions (minor lines), dashes and a neon glow; the perspective grid adds a horizon. Rings can sit anywhere (even off the canvas) and can be limited to a band of arcs that fades outward. **Warp** bends any layer into smooth, flowing waves, with a size and a looping motion. Layers animate with scroll X/Y, spin, pulse and warp.

### Dots
A dedicated dots layer with:
- **Layouts:** grid, hex, scatter and radial rings
- **Shapes:** circle, square, diamond, ring, sparkle and plus
- **Size & position:** spacing, row spacing, dot size, size variation, position jitter, density, rotation and X/Y position
- **Look:** solid color or colors picked up from the background, halftone (size follows brightness), background dim for an LED-screen look, softness and edge fade
- **Warp:** bends the rows of dots into flowing waves, with a size and a looping motion
- **Wave edge:** keeps the dots below (or above) a wavy line that moves like a quiet sound wave, with its height on the canvas, wave height, detail (a few long swells or many small ripples), edge softness and how many times it rolls per loop
- **Animation:** flicker, a wave of growing and shrinking dots from the focus point, and scrolling or orbiting

### Image and text
- **Image layer.** Add a photo, logo or screenshot (pick a file or drop it on the canvas). Place it **behind the glass**, where glass, lens objects and blur act on it (and, if you like, the warp and other distortions too), or **on top** of everything. You can set fill or fit, scale, position, rotation, opacity and 13 blend modes. **Colorize** tints it like a duotone, and **Solid color** paints a logo in one color. Drag the ▣ handle to move it. Pictures are kept on your device (in the browser's storage), not in share links.
- **Text layer.** A title or a live clock: `{time}`, `{date}`, `{day}` and `{year}` update by themselves, also in the live wallpaper. It has system and web fonts (Space Grotesk, Syne, Bebas Neue, Playfair Display, Instrument Serif, Unbounded), weight, italic, uppercase, size, letter spacing, line height, alignment, color and glow. Like the image, it goes behind the glass (a frosted title) or on top. Drag the T handle to move it.
- **More text.** Under the text layer, add up to 12 more pieces of text (titles, names, dates, small labels), each with its own words, font, size, weight, italic, uppercase, spacing, line height, alignment, color, an optional rounded label behind it, position, rotation and opacity. Their position holds the edge they are aligned to, so left-aligned credits stay put as you retype them. Drag the numbered handles on the canvas to move them. With more text, all the text is drawn over the whole canvas at the output's resolution; SVG for Figma exports each piece as its own named text layer.

### Texture and lighting
- **Grain.** Film grain that is animated or static, mono or color, with 13 blend modes.
- **Stipple.** Redraws the picture as fine random specks, dense in the light and sparse in the dark, like sand or smoke photographed on film. It has speck size and contrast, and the specks boil when film grain is animated.
- **Glitter.** 6 sparkle shapes (4-ray star, 6-ray star, cross, dot, gem, bokeh) with color, background tint, spacing, size, size variation, ray length and angle, brightness, twinkle speed and depth.
- **Light and lens.** Glow (bloom), soft focus, chromatic aberration, vignette, and retro ordered dithering.
- **Color grading.** Exposure, contrast, brightness, saturation, hue shift (in OKLab), temperature and split toning (separate shadow and highlight tints).

### Still or Motion
A **Still / Motion** switch above the preview picks what you're making. Still turns animation off, lets you scrub to the exact moment you want, and exports images. Motion plays the loop and unlocks video, GIF and live-wallpaper export.

Every animated value is a whole number of cycles per loop, so every animation loops seamlessly. The animated values are:
- noise evolution
- warp drift
- gradient sway, curve scroll and curve waves
- object float, pulse, spin, line sway and light travel
- color flow through the gradient
- rotation
- mesh orbit
- wave and ripple travel
- hue cycling
- film grain
- pattern scroll, spin, pulse and warp
- dot flicker, waves, drift and warp
- glass drift and shard shimmer
- glitter twinkle

**Speed.** Every animated preset has a **Speed** control in Customize (and in Motion), from 0.2× to 3×. Slower motion stretches the loop (1× is a 12-second loop), so it stays seamless and videos get longer. Stipple Smoke starts at half speed.

**Pace.** "Ebb & flow" speeds the built-in motion up and slows it down during the loop, 1 to 8 times per loop, like breathing. The loop stays seamless.

### Keyframes
Any setting can be animated, not just the built-in motion:
- **Keyframe any setting.** Every slider and color has a ◆ button. Click it to add a keyframe at the playhead, move the playhead, then change the value: the setting animates between the keys. Once a setting is animated, every change you make (slider, color picker, or dragging on the canvas) sets a key at the current time.
- **What can be animated.** Numbers, colors (blended in OKLab), gradient stop colors and positions, the X, Y and tone curves (they morph from one shape to the next, even with different point counts), object positions (the motion path is drawn on the canvas), sizes and colors, and light-line shapes.
- **Waves.** Right-click a ◆ (or long-press it on touch) to make a setting swing between two values instead: sine, triangle, ramp up or down, square, pulse, bounce or smooth random, 1 to 16 cycles per loop, with an offset.
- **Keyframe editor.** **Keyframes** in the motion bar (or `K`) opens a dope sheet under the timeline. Keyframes are amber everywhere: the button, the diamonds on the timeline and in the editor, and the ◆ next to animated settings. It has one row per animated setting: drag keys to retime them, double-click a lane to add a key, double-click a key to delete it, and click a row to edit it. The inspector sets each key's time, value and easing (smooth, linear, ease in, ease out, strong, overshoot, elastic, bounce or hold) and whether the animation loops back to the first key. When keyframes end on a different look than they start, every other loop plays them backward (**Keyframes go back and forth** in Motion), so previews, videos with several loops and live wallpapers never jump; choose an even number of loops for a video that repeats seamlessly. Rows can be muted, switched between keys and wave, or removed. An "Animate a setting" menu adds new ones.
- Key times are stored as fractions of the loop, so changing the loop length keeps the timing. Keyframes play in the preview, every export and the live wallpaper, and they are saved in projects and share links.

### Export
The Export window lists every kind of export on the left (Make a post, Image, Video & GIF, Live wallpaper, Code, Project), with your plan and the free exports left underneath. The right side shows a large preview of the output shape and the settings, and the download button stays at the bottom with the output size, length and file size.
- **Make a post** (the send button in the top bar, or `P`). Pick where it's going, and the size, file type and loop length are set for you: Instagram Reels, Stories and posts, TikTok, YouTube Shorts, videos, thumbnails and banners, WhatsApp Status, X posts and headers, LinkedIn posts and banners, Facebook posts and covers, Pinterest Pins, phone and desktop wallpapers, and Zoom, Teams or Meet backgrounds. Videos are 1080p MP4 at 30 fps; the length defaults to the design's own loop when it suits the place (short videos replay best under 20 s), with a few other lengths to choose from, and keyframes that play back and forth get two loops, so the app's replay never jumps. A preview shows the design in that exact shape, and *Edit the design in this shape* switches the canvas to it for fine-tuning. It uses the same free limits and watermark rules as the rest of Export.
- **Shape.** Export horizontally (16:9), vertically (9:16), square, 4:5 or at a custom width and height, whatever shape you designed in. The design is laid out again for the new shape, and a preview shows the result before you download.
- **Image.** PNG, JPG or WebP (with a quality slider for JPG and WebP) at 1×, 2×, 3× or 4× the canvas (or chosen shape) size, up to your GPU's limit (usually 8K or more). **Copy** (or `Ctrl` `Shift` `C` anywhere in the studio) puts a PNG on the clipboard instead, to paste into Figma, Slack, Docs or a chat.
- **SVG for Figma.** An image format that Figma, Illustrator and other editors open as separate named layers: **Design** (the picture, rendered without the text), **Text** (the text layer as real, editable text in the same font, size, spacing and place) and, with Pro, **Gradient (editable)**, a vector version of the gradient under the picture (hide the picture to edit its colors).
- **Palette card.** A 1600 px wide PNG to share, in light or dark: the design on top, then every color as a swatch with its name, hex code, RGB values and AA/AAA grades for white and black text.
- **Wallpaper pack.** The same design rendered for several screens at once (desktop 4K, Full HD, ultrawide, MacBook, phone, tablet, square, video call) and downloaded as one `.zip`.
- **Video.** MP4 (H.264) or WebM (VP9) at 720p, 1080p, 1440p or 4K, and 24, 25, 30, 50 or 60 fps, with 1 to 5 loops per file. Each frame is rendered and encoded individually with WebCodecs (not screen-recorded), so the loop is frame-exact. If WebCodecs is missing, the app falls back to real-time recording.
  - **Quality**: Standard, High or Best (about 7, 19 or 37 Mbit/s at 1080p30), with the expected file size shown. Soft gradients and film grain need much more than ordinary footage; below High the encoder smooths the grain away and flat areas turn blocky.
  - Frames are converted to video colors (BT.709) by the app with a fine dither, instead of by the browser, so dark gradients don't band and colors match in every browser.
- **GIF.** An animated GIF (480 to 1080 px wide, 12 to 25 fps) that loops forever. It uses one palette for the whole loop plus ordered dithering, so gradients don't shimmer.
- **Live wallpaper.** A single self-contained `.html` file (about 100 KB, plus any picture you added) that renders the animation live at any screen size. Choose **Web page** to make it a landing page instead: your headline, a line of text and a button (with its link) over the moving design, with the text turned white or dark to stay readable. You can use the wallpaper with:
  - Lively Wallpaper or Wallpaper Engine on Windows
  - Plash on macOS
  - an OBS browser source or signage screen
  - an `<iframe>` hero background on a website
- **Code.** Your design as code for developers, designers and AI tools, ready to copy or download. **Copy prompt** sits next to Copy code in every format and copies an AI prompt that describes the design (for the AI target last chosen in the AI prompt format):
  - **CSS**, **Tailwind** and **React**: linear, radial and conic designs become real gradients whose colors are sampled from the design itself (blend space, tone curve, repeats and bands included). Mesh designs become layered soft blobs, suns and planets become circle layers, and line, grid and ring patterns become repeating gradients. It includes optional CSS motion (with `@property`, and it respects reduced-motion settings) and a film-grain overlay.
  - **SVG** (keeps radial focal points), **SwiftUI** and **Flutter** versions of the same.
  - **Design tokens** in the W3C format for Tokens Studio and Style Dictionary, plus CSS variables.
  - **Website embed**: a hero section with the live wallpaper (or an MP4) behind your content and a CSS fallback.
  - **AI prompt** for image models (ChatGPT, Gemini, Firefly, Flux, Stable Diffusion, with a negative prompt), **Midjourney** (with `--ar` for your canvas) or **video models** (Sora, Veo, Runway, Kling; describes the motion and the seamless loop). It names your colors, shapes, objects, glass, patterns, effects and text in plain words.
  - Anything a gradient can't express (glass, warps, particles) is approximated from a render of the design, and each file says what it leaves out.
- **Project.** Share links that contain the whole design, save and open `.json` files (which include your picture), and autosave in the browser.

### Workflow
- 188 curated presets in categories (New, Everyday, Clean, 3D, Signature, Moodboard, Chromatic, Aura, Sun & space, Light & chrome, Type, Bubbles, Thermal & warp, Gradients, Glass, Grids & lines, Neon, Dots, Sparkle), plus **Surprise me** for random scenes. A category holds only designs that look the part, and a preset can sit in several (Hash Night is 3D and Neon). Whether a preset is Pro is its own `pro: true` flag, not its category, so presets can move between categories without changing what is free. Your picture and text stay when you switch to a preset that has none of its own (a preset's own text, like a tagline, goes away with it).
  - **Everyday** (free) covers what most people use a background for, based on 2026 wallpaper and video-call trends: calm soft gradients (Cloud Dancer, after Pantone's 2026 color, Soft Pastel, Arctic Frost, Peach Mesh, Mint Fog), dark screens for always-on displays (Midnight Blue, True Black), warm earthy tones (Quiet Gold, Terracotta Dunes, Olive Grove), nature (Misty Mountains, Ocean Calm, Sunset Glow, Starry Night), video calls and slides (Studio Backdrop, Office Bokeh, Brand Wall, Slide Deck) and winter (Snowfall). Busier night and glitter designs are in their own tabs: Aurora Night in Sun & space, Sparko and Holiday Lights in Sparkle.
  - **New** gathers the presets added recently, each with a NEW badge. The newest four come from the user's references: **Ember Ribbon** (Pro; an orange-to-gold ribbon made of fine contour lines that sways across a dark poster, with drifting dust), **Green Glow** (Pro; a soft, tilted green glow with a bright core in heavy grain), **Glass Beam** (Pro; a wide red-orange beam bent by a flat glass disc, with a shadow cut in the beam below it) and **Dot Horizon** (free; a clean cream background with a field of gray dots under a slowly moving wave line; set the line, wave height, detail and motion in Customize). The five before them also came from references: **Dusk Lens** (free; a glass ball at dusk that curls the peach horizon line around its rim, built on the lens orb's Edge bend), **Voice Orb** (Pro; ribbons of warm and cool light folding through a dark glass orb, the planet's Voice surface), **Spectrum Eclipse** (Pro; a round window onto a blue-to-peach gradient inside an orange halo, in grainy film: the sun's Window style), **Event Horizon** (free; an edge-on black hole in grainy orange light, with thin lensed loops) and **Wave Sphere** (free; a sphere of dots folding like cloth, purple where it faces you and orange along the folds: Globe 3D with Waves).
  - **Clean** (free): only light, calm, minimal backgrounds: soft plain gradients (Cloud Dancer, Soft Pastel, Slide Deck, Studio Gray, Arctic Frost, Peach Mesh, Mint Fog), light paper with a few marks (Sketchbook, hand-drawn doodles that wiggle and draw themselves; Editorial, a thin circle, cross hairs and a turning accent arc on warm paper; Swiss Grid, black frames and a red ring around a clay ball on grid paper; Graph Paper; Dot Horizon), quiet 3D pieces on pastel or gray (Plus Field, Asterisk Pop, Glass Donut, Chrome Pill, Clay Pair) and Soft Horizon. Dark designs are never in Clean: Dusk Lens is in Glass, Blue Signal (a soft blue and gray arc of light on black with thin HUD lines, brackets and crosses) in Sun & space, and Studio Backdrop in Everyday.
  - **3D** (free except Chrome Drop and Liquid Metal): every design built around a 3D object: Plus Field (a glass 3D plus among drifting crosses), Asterisk Pop (a clay 3D asterisk with hand-drawn arrows, stars and squiggles), Hash Night (a chrome 3D hash between pink and cyan neon lines), Star Drift (a gold 3D star under twinkling stars), Swiss Grid, HUD Frame (a glass cube in turning brackets and arcs over scanlines), Glass Donut, Chrome Pill, Clay Pair, Soap Orb, Gem Light and the chrome blobs.
  - **Neon**: glowing, saturated lines and light on dark: Radar Sweep (rings, cross hairs and a glowing sweep that turns once per loop, with blinking targets), Hash Night, HUD Frame, Neon Outline, Neon Arcs, Neon Skyline, Neon Grid, Synthwave Grid, Neon Tokyo and Stage Lights. Neon Rain and Neon Refraction are soft, blurred color, so they are in Aura. Orbit Lines (a small sun, tilted orbits and moons) is in Sun & space, and Blueprint in Grids & lines.
  - **Chromatic** (Pro) is prism light, chrome and lit spheres: Marble Planet, Smoke Contour, Dot Sphere, Frosted Ring (a soft ring of light with bright spots at the top and bottom, seen through fluted glass), Sliced Moon, Chromatic Eclipse, Chrome Ribbons, Liquid Prism, Prism Leak, Diamond Eclipse and Rainbow Flame. A set made from GIF references adds Prism Orb (a crystal ball whose wedges of light turn slowly: the planet's Prism surface), Light Slab (a glowing 3D block of dots with dust streaming off it: the particles' Slab 3D layout), Blue Moon (an ice-white and deep-blue moon inside a faint halo ring) and Prism Streaks (sharp diagonal streaks of prism light, built on the Light streaks object); its fifth, Ember Vortex (six comet rings of fire spiraling in toward a dark center), is in Moodboard.
  - **Signature** (Horizon Burn, Sage Mist, Amber Pillar, Violet Seam, Chrome Swirl): curve-driven designs that show off the X/Y curve engine.
  - **Moodboard** (Aqua Chrome, Black Ribbons, Light Flutes, Blue Satin, Aura Ring, Teal Eclipse, Sliced Sun, Red Lens, LED Waves, Ember Mirror, Silver Halo) recreates a set of Pinterest reference wallpapers: chrome, glossy ribbons, fluted glass, grainy satin, glass orbs, LED screens, grainy ember lobes and a ring of light with a smoky trail. In Teal Eclipse and Red Lens the ball and the beam move independently. A third set adds Crimson Wave (a red silk fold), Neon Arcs (glowing arcs from two corners), Ember Edge (a glowing edge with a tagline), Stipple Smoke (smoke drawn in film specks), Molten Silk (vertical flame silk), Particle Sphere (a real 3D shell of white dots turning around its axis, crowded at the poles and the rim, with the far side showing through: the particles' Globe 3D layout, drawn as points after the scene), Deep Spotlight (a narrow, soft spotlight, white-hot at the source and deep blue below), Ink Bloom (an ink splash on paper) and Light Prism (a minimal prism of thin light lines).
  - **Styles** (8): one preset for each new style (Blue Sky, Northern Lights, Moonstone Flow, Sunset Pop, Blue Ridge, Garden Wash, Champagne Drape and City Dusk). Their other palettes are their color variations, so Blue Sky becomes golden hour, night or storm in one click.
  - **Glass** includes masked panes: Glass Card (frosted glassmorphism), Liquid Glass (edge refraction), Fluted Panel, Porthole, Frosted Window and Glass Band.
  - **Sun & space**: Comet Light, Eclipse, Black Hole, Red Giant, Ring of Fire, Sunset Mirror, Stardust Ring and Galaxy.
  - **Light & chrome**: God Rays, Stage Lights, Chrome Drop and Liquid Metal.
  - **Type**: Frosted Title (big letters behind a frosted glass card) and Lock Screen (a live clock).
  - **Bubbles**: Apple Silver, Apple White, Bubble Magnifier (a lens gliding between the bowls), Glossy Bubbles and Soap Bubbles.
  - **Thermal & warp**: Thermal, Heat Map, Infrared, Warp Haze, Liquid Focus and Ember Warp.
  - **Aura** (28 presets) brings soft, ambient layered-light gradients inspired by the [Aura Gradients](https://auragradients.vercel.app/) catalog, compared side by side with it: horizon glows (Sunrise Drift, Golden Hour, Midnight Sapphire, Aurora Nova, Neon Skyline…), glowing arcs (Phantom Arc, Silver Edge, Eclipse Bloom), mesh blobs, nebulae with floating orbs and stars, prisms (Rainbow Flare, Iris Halo, Splitlight), grain, glass, flux and lattice styles. Many use keyframes and waves for their motion.
- **Color variations.** Every preset shows itself in up to seven other color families (such as Ocean, Rose, Gold, Forest and Mono) at the top of Customize, with a live thumbnail each; one click applies it, and Original brings the preset's own colors back. The style presets show their style's own palettes instead (Blue Sky in Golden hour, Night sky, Storm, Cherry blossom…). They are made from the preset's own colors: every hue turns together and lightness stays, so each design keeps its look and mood, and mostly gray designs get a gentle tint instead. Text and pictures keep their colors.
- **Customize.** Every preset comes with its own short set of key controls (colors, shapes, object sizes and positions, motion) at the top of the effects panel.
- **Create a variation.** Under the color variations in Customize: **Remix** makes a new take on the design right away (free, in the browser). It moves the design's own Customize controls within their ranges and relative to their current values, often turns its colors to another family, and reshuffles the seeds that place sparks, dots and folds; Ctrl+Z goes back. **With AI** asks Claude (Anthropic's model) for a new version, optionally from a few words or idea chips ("silver sparks, calmer"); it names the result and says what changed, and Undo or **Another one** are right there. AI variations need an account: 2 a day free and 30 with Pro by default, counted on the server (see step 5 of the setup).
- Chips at the top of the effects panel jump to any section, and they light up when that effect is on.
- Keyboard shortcuts wait while another window (Pro, sign-in, Export) is open.
- Undo and redo, double-click a slider label to reset it, and arrow keys to nudge values.
- Canvas presets for desktop (up to 5K, ultrawide, MacBook and iMac), work (Zoom/Teams/Meet, slides, LinkedIn, X), and mobile or social sizes.
- **Preview on a device.** **Preview** in the motion bar shows your design as a phone lock screen (clock and date), a phone home screen (app icons and dock), a desktop (menu bar, window and dock), a video call (a person in front) or a website hero (menu, headline and button), so you can check nothing important is covered. It switches the canvas to a matching size (undo brings the old one back) and never appears in exports.
- **Color names and contrast.** **Colors** in the motion bar tags every color of the design on the canvas with a name (the nearest of about 200 named colors, matched in OKLab, such as Dusty rose, Cobalt or Sage), its hex code and how white and black text read on it, graded like WCAG 2: AAA (7:1), AA (4.5:1), AA+ (3:1, large or bold text only) or Fail. Click a tag to copy its hex code; in Mesh, Flow, Retro and Watercolor each tag sits next to its dot. **Contrast** renders the current frame small and shades where white, black or your own text color would be hard to read (red) or readable only when large (amber), with the share of each, and follows the frame you are on. Neither is ever exported.
- **Surprise within a style.** Under the palettes of Sky, Aurora, Flow, Retro, Mist, Watercolor, Silk and Skyline, **Surprise** picks another of the style's palettes, new settings within ranges that always look good, and a new seed. The top bar's **Surprise** (Shift+R) still makes a whole new scene.
- A fullscreen preview (free users see a small "Made with Hueloop" mark there on designs with Pro content, as on their free exports), a timeline above the canvas, and on-canvas handles for mesh points, the focus point, objects, object size, light-line points, the glass mask, the picture and the text.
- The preview automatically lowers its resolution to keep editing smooth.
- **On phones** the top bar and the live preview stay pinned at the top while you scroll the controls, so every change shows in real time. Tabs switch between Presets, Design and Effects, and the preview grows when the keyframe editor is open.

### Layouts
**hueloop.app/layouts** makes posts, stories and carousels for social media on Hueloop backgrounds, which can keep moving.
- **Formats.** A start screen asks where it will be posted: Instagram (post 4:5, carousel, square post, story, reel), TikTok (video, photo carousel), LinkedIn (post, carousel as a PDF), Facebook (post, story), X, Pinterest, YouTube thumbnails, or a custom size. Stories, reels and TikTok show the areas the app covers with its own buttons (hatched, toggle with **Show app areas**), snapping stops at their edges, and export warns about text inside them. The format can be changed at any time: pages made from a template are laid out again for the new shape, keeping your text, photos and colors; anything you added keeps its place and proportions.
- **Templates.** 22 page templates (photo card, full bleed, polaroid, arch window, portrait, split, big quote, announcement, sale, event, magazine cover, minimal title, glass card, review, product, big number, checklist, links, new post, ask me anything, bold headline, countdown) in Photo, Text, Promo, Event, Quote and Story tabs, and 8 carousels (tips, how-to, seamless panorama, quotes, product launch, photo dump, LinkedIn insights, collage dump) that build a cover, content pages and an end page. Each template is a small layout program: it arranges itself for 9:16, 4:5, square and 16:9 pages, loads its fonts first so text is measured right, shrinks a word that would not fit, and picks text colors from the background under each line (a sampled read of the page), so a title stays readable where a gradient turns from light to dark; an accent color comes from the background's own palette. Template thumbnails are drawn on your current background. Changing the background recolors template text the same way (never colors you picked). Templates start with sample pictures made from Hueloop presets (`samples/`); on the board a frame that still holds one says **Upload photo** (click it to choose yours; never drawn in exports), and your uploaded photos move into the new template's frames when you switch.
- **Collages.** A Collages tab with 39 photo collages for 2 to 12 photos, filtered by how many photos they hold (or **For stories**): grids and strips, one-and-two, one-and-three, mosaics, masonry, a nine grid and a photo wall, a grid with a title cell, photo-in-photo, three arches, circles, "day in my life", a film strip (a real strip with sprocket holes you see the background through), a polaroid pile, a scrapbook with washi tape and doodles, a printed grid, and a mood board with swatches in the background's own colors. Ten more are made for stories first: a diagonal split and slanted slices (photo frames of any outline, `shape: 'poly'` with points as shares of the frame, that follow the Spacing slider square to the cut), a photo booth strip, My week (a label on each day's photo), a magazine cover, a title band, a gallery wall of framed and matted photos, Top three, a checkerboard of photos and words, and a scattered photo dump with a sticker; on a 9:16 page the ones made for stories are listed first. Each lays itself out for 9:16, 4:5, square and 16:9. On a collage page the inspector has **Spacing**, **Corners** and **Margin** sliders (the page's collage look, kept when you switch to another collage) and **Add photos**, **Shuffle** and **Other layouts**. Adding or dropping several photos at once fills the empty or sample frames in order, from the page you are on; dragging one photo onto another swaps them (the frames stay). A new layout can start as a template, a photo collage or a blank page.
- **Animation.** Every text, photo, shape and icon can have an entrance (fade, rise, drop, from the left or right, zoom, pop, blur, wipe, and for text typewriter or word by word), an exit at the end of the page, a loop while it plays (float, pulse, sway, wiggle, blink, spin) and keyframes (`js/layout/anim.js`). Keyframes are offsets from where the element rests (moved, turned, sized, faded), eased between; the element's own place stays what pictures and PDFs show. A page's timeline is as long as its background's loop (on a still background, a length you pick), so videos loop seamlessly. **Animate** under the board opens the timeline (`js/layout/timeline.js`): a row per element with its entrance and exit bars (drag to start later, drag the end to make it slower), loops and keyframe diamonds (drag to move, double-click to remove), a playhead to play and scrub, and whole-page styles (rise, fade or pop in one by one, typewriter titles, word by word, slide in, gentle float). With the timeline open the board shows the page at the playhead and you select things where they show; moving, sizing or turning an element that has keyframes there adds a keyframe instead of moving it for good. The inspector has an Animation group for the selected element. The phone preview plays each page's animation from the start when you come to it, and MP4 exports draw animated pages frame by frame.
- **Niche kits.** Templates for a line of work, picked at the top of Templates or on the start screen (**Made for**). The first is **Beauty & makeup** (`js/layout/niche-beauty.js`): 16 page templates (new in, before & after, get the look, AM / PM routine, price list, now booking with open days, offer, client love, beauty tip, shade range, key ingredient, this or that, giveaway, meet the artist, beauty quote, lookbook) and 4 carousels (makeup tutorial, skincare routine, product review, services menu), filtered by kind (launches and offers, before and after, prices and booking, tips and tutorials, reviews and giveaways). A kit brings its own fonts (loaded the first time one of its templates is used), sample pictures (`samples/beauty-*.webp`, Hueloop presets with 3D shapes: pearls, a cream jar, a serum drop, a gold ring…), an accent for backgrounds that have no color of their own (deep rose, rose gold on dark), and backgrounds that suit it: its tiles are drawn on each template's own background and bring it along when used (a switch keeps yours instead). Eight more kits are made from shared blueprints (`js/layout/niche-kit.js`: a launch, before and after, a menu or price card, an offer, a review card, a tip, a numbered or checked list, an event with a date block, a schedule or timetable card, key-fact tiles, a framed quote, a three-photo gallery, a big announcement over a photo, three steps, meet someone, this or that, and open booking days; a tips carousel and a showcase carousel), each in its own style (fonts, photo frame, card colors) and words: Hair & nails (`niche-salon.js`), Food & café (`niche-food.js`), Fitness & coaching (`niche-fitness.js`), Real estate (`niche-realestate.js`), Fashion & boutique (`niche-fashion.js`), Weddings & events (`niche-wedding.js`), Small business & coaches (`niche-business.js`) and Travel (`niche-travel.js`), about a dozen page templates and two carousels each, with their own sample pictures (`samples/food-*`, `fit-*`, `home-*`, `wedding-*`… made by `tools/make-samples.mjs`). Accent-colored words turn lighter or deeper where they would not stand out from the background under them. `js/layout/niches.js` lists the kits; a new one is a file like `niche-food.js` plus an entry there.
- **Editing.** Every element can be selected, moved (with snapping to the page, its margins, the app areas and other elements; Alt turns snapping off), resized with eight handles (corners keep proportions for photos, text and icons; Shift for shapes; Alt from the middle) and rotated (15° steps with Shift). Text is typed right on the page (double-click or Enter) with wrapping, and its box grows with it; corners scale the letters. Photos: double-click (or **Move in frame**) to drag the picture inside its frame and scroll to zoom. Elements can be dragged onto another page. Undo/redo, copy/paste, duplicate, lock, hide, arrange, align and space evenly, a right-click menu, arrow-key nudges, and a Layers panel (drag to reorder).
- **Inspector.** Text: font (99: popular Google fonts in sans serif, serif, display, handwritten and mono groups, picked from a searchable list that shows each font in its own letters, with the ones you used last on top; only the weights a font has are offered), weight, size, alignment, italic, uppercase, letter spacing, line height, color (with swatches from the background), a box or per-line highlight behind it, shadow and glow. Photos (and videos): box, circle, arch, pill or heart frames, corners, zoom, fill or fit, mirror, border, shadow, brightness, contrast, saturation, warmth, blur, black and white and a color wash. Shapes: rectangle, ellipse, triangle, star, badge, heart, line and arrow, with solid or two-color fills (each with its own opacity, for fades behind text), outline, shadow and softness. Icons: 28, stroked or filled. 3D shapes: shape, material (glass, chrome, clay or rainbow), tint, highlight and rim colors, refraction, reflection, frost, thickness or roundness, twist, bumps, turn, tilt, depth, light, shine, shadow, and spin or tumble per loop. Videos: the part that plays (start and end, up to 60 s), sound on or off and volume.
- **Photos and videos.** Upload photos and videos (or drop them anywhere, or paste a picture), kept in the browser and listed under Your photos and videos; a click fills the selected frame or adds it. Photos: JPG, PNG, WebP, AVIF, GIF or HEIC where the browser opens it, up to 50 MB each and 30 at a time, kept at up to 3840 px on the long side (sharp even for a 2× story). Videos: MP4, MOV or WebM, up to 250 MB and 3 minutes each, stored as they are in IndexedDB; a frame plays up to 60 seconds of a clip (the part you choose, looping), and a layout holds up to 4 videos. Videos play in their frames while the layout plays; pictures and PDFs show the first frame of the part, and MP4 exports step through each clip frame by frame and mix its sound in (AAC, or Opus where the browser can't encode AAC).
- **Text and elements.** Text styles (bold sans, serif, editorial, display, condensed, handwritten, label, highlight, pill, glow, body, modern, classic, luxury, script, signature, marker, retro, thumbnail, bubble, typewriter). **Your details** (name, handle, website) fill `{name}`, `{handle}` and `{site}` in any text, and `{page}/{pages}` is the page number. Shapes, **3D shapes** (sphere, ring, cube, pill, cylinder, gem, cone, blob, plus, asterisk, hash, star: the studio's raymarched solids, drawn with the background so glass bends it and chrome mirrors it, behind photos and text; up to six objects per background, its own included; light backgrounds give new ones a tinted, slightly rainbow glass), photo frames, stickers (New, Swipe →, page number, handle, Link in bio, Sale…) and icons.
- **Backgrounds.** The studio's preset browser, applied to all pages or one page; each preset's color variations and its own Customize controls; motion speed; **Animated** on or off; the moment used for pictures; and **Edit in the studio**, which opens the background in the studio with a **Use in layout** bar that brings it back (your own studio design is left alone). From the studio, the **Layouts** button starts a layout with the design you're working on.
- **Carousels.** Set the number of pages (up to 20) below the board; carousel templates add content pages before their end page. Pages can be added, duplicated, deleted and reordered (drag the thumbnails). **Seamless** runs one background across every page: the board shows them side by side without gaps and the background is drawn once as a wide strip; elements can cross from one page onto the next and are cut at the seam on export.
- **Board.** Pages sit side by side; the page you work on plays its background live (at an adaptive resolution, like the studio's preview) and the others show stills drawn in the background, so the editor stays smooth. Zoom with Ctrl+wheel or the zoom buttons; scrolling a page to the middle makes it the one you work on.
- **Preview.** The layout on a phone, as a feed post you can swipe through (with dots) or a story with its progress bars.
- **Export.** PNG or JPG at 1× or 2× (a picture per page, numbered in a ZIP for carousels), a PDF with a page per slide for LinkedIn, or MP4 with the background (and your videos) moving (one or more loops, or as long as your videos, up to 60 s; 30 fps, 60 with Pro; all pages are encoded side by side from one strip when seamless, so they line up). Phones get a **Share** button that hands the files to the share sheet. A whole carousel counts as one free export. Free exports that use a Pro background or a Pro template carry the small "Made with Hueloop" mark.
- **Your layouts.** Everything is saved in the browser as you work (IndexedDB, with a thumbnail), so **New** never loses the last one; **Your layouts** reopens or deletes them.
- **On phones** the board fills the screen, the panels open as sheets from a tab bar at the bottom, and the inspector slides up when something is selected.

### Hueloop Pro
Hueloop is free to use, with a paid **Pro** plan: **€5.99 a month** (tagged as a launch price) or **€34.99 once** (lifetime).

| Free (with a free account) | Pro |
|---|---|
| Every editing tool, object and effect | Everything in Free |
| 5 exports a day and 20 a month | Unlimited exports |
| Images at 1× and 2× (up to 4K), in any standard shape | Images at 3× and 4× (up to 8K), custom sizes and the wallpaper pack |
| Video up to 1080p at 30 fps, one loop, Standard or High quality, and GIFs, with no watermark | Video in 1440p and 4K, 50 and 60 fps, several loops and Best quality |
| A preview of the code export (the first lines of code, or the opening words of an AI prompt; the rest is blurred) | Code and AI prompt export: copy and download |
| Most presets (Pro presets can be opened, edited and exported with a small "Made with Hueloop" mark) | Every preset (the Moodboard, Chromatic, Light & chrome and Type designs, marked PRO wherever they appear), with no mark |
| Image and text layers in the editor (exports with them carry the mark) | Live wallpapers |
| Layouts: every format, template, photo and text tool, pictures, PDF and 1080p video at 30 fps (Pro templates and Pro backgrounds export with the mark) | Layout videos at 60 fps, and Pro templates and backgrounds without the mark |

Buyers get a license key by email and paste it into **Go Pro → Already bought Pro?**. Members see their membership in the same window: the plan (Monthly or Lifetime) on a membership card with its status and masked license key (with a copy button), what's included, where it's activated and when it was last verified, **Manage subscription** (Monthly) or **Orders & invoices** (Lifetime) on Lemon Squeezy, a contact link, and **Deactivate on this device** (or **Unlink from account**) behind a confirmation. When they're signed in, the key is kept with their account, so every device they sign in on has Pro; buyers who sign in with the email they bought with get Pro by themselves (with `LS_API_KEY` set). Without an account the key stays in that browser. The app re-checks it about once a day. Links into the studio can open things directly: `/studio?upgrade` opens the Pro screen, `/studio?login` the sign-in window, and `/studio?preset=<id>&motion` opens a preset and plays it (Undo brings back what was open before). Old links to the home page with a shared design, a sign-in token or `?upgrade` are forwarded to the studio.

### Accounts
People sign in with their email: Hueloop emails a 6-digit code and a one-click link (no password). You can design without signing in; free exports need an account, so the daily and monthly limits apply to each person. The account keeps:
- **Favorites.** A heart on every preset card; favorites are shown first, and the ♥ Favorites chip shows only them. They are kept in the browser too, and merged into the account when you sign in.
- **Saved designs.** **Save** in the top bar (Ctrl/Cmd+S) keeps your version of a design under a name, and **Saved** in the side rail (or the **My designs** chip in Presets) lists them with thumbnails to open or delete (with Undo). The button lights up once a preset has changes. Signed out, designs are kept in the browser; on sign-in they move to the account (up to 100, stored the way share links encode them, so a picture in the image layer stays on the device it was added on).
- **Free exports.** 5 a day and 20 a month, counted on the server. A cancelled or failed export doesn't count.
- **Pro.** The linked license, on every device.

The account button in the top bar shows your plan and the free exports left today, and signs you out. If accounts aren't set up on the server, the app still works, and counts free exports in the browser. On phones the sign-in window opens in the middle of the screen, and the keyboard waits for a tap on the email field.

**How Pro is protected.** Pro turns on only after the license server confirms the key, or when the browser holds a license token signed by the server (valid for 10 days, so Pro keeps working offline). The app checks the signature with the public key in `js/config.js`, so a license can't be faked by editing the browser's storage, and a token only works with its own key. The license server only answers requests from Hueloop's own pages. Right-click saving of the preview is off for free users, and the debugging handle (`window.backdrop`) only exists on a local copy. Everything still renders in the user's browser, so these checks stop casual tampering, not someone who rewrites the app's code; `terms.html` forbids that, and copying the app, its presets or its code.

**Crawlers and copying.** `robots.txt` blocks AI training crawlers and AI assistants that fetch pages for their users (search engines are welcome), and `_headers` stops other sites from framing Hueloop and asks AI systems not to use it (`X-Robots-Tag: noai`). For stronger blocking, turn on Cloudflare's **Security → Bots → Block AI bots** and **AI Labyrinth** for hueloop.app.

## Keyboard shortcuts

| Key | Action |
| --- | --- |
| `Space` | Play / pause |
| `←` `→` | Step one frame (hold Shift to step one second) |
| `R` / `Shift+R` | Next cinematic palette / random scene |
| `C` | Edit the X/Y curves on the canvas |
| `E` | Export |
| `Ctrl` `Shift` `C` | Copy the image |
| `P` | Make a post (sized for Instagram, TikTok, YouTube…) |
| `F` | Fullscreen preview |
| `H` | Show / hide handles |
| `K` | Keyframe editor |
| `[` `]` | Previous / next keyframe |
| `Home` | Back to the start of the loop |
| `/` | Search presets |
| `N` | What's new |
| `\` | Show / hide the side panel |
| `Del` | Remove the selected color stop |
| `Ctrl/⌘+Z`, `Ctrl/⌘+Shift+Z` | Undo / redo |
| `?` | Show all shortcuts |

In **Layouts**: `Enter` types into the selected text (or moves the selected photo in its frame), `Esc` finishes or deselects, arrows nudge (Shift ×10) or switch pages when nothing is selected, `Del` deletes, `Ctrl/⌘+D` duplicates, `Ctrl/⌘+C`/`V` copy and paste (a pasted picture becomes a photo), `Ctrl/⌘+A` selects the page, `[` `]` send backward / bring forward, `T` adds a heading, `Space` plays or pauses the background, `+` `-` `0` zoom, `P` previews and `E` exports.

## Run locally

ES modules have to be served over HTTP. Opening the pages directly from disk won't work. The home page is `index.html` and the studio is `studio.html` (served at `/studio` on Cloudflare Pages). Any static server is fine:

```bash
npx serve .
# or
python3 -m http.server 8000
```

Then open the printed URL. You need Chrome, Edge, Firefox or Safari 15 or later, with hardware acceleration enabled. MP4 export needs H.264 encoding support, which Chrome, Edge and Safari 17+ have.

## Deploy

The app itself is static. The only server code is the license check in `functions/api/license.js`, a [Cloudflare Pages Function](https://developers.cloudflare.com/pages/functions/), so **Cloudflare Pages** is the recommended host: it runs both from one repo, allows commercial use, and deploys from private repositories.

The site is live at **https://hueloop.app** on Cloudflare Pages, which redeploys on every push to `main`.

## Selling Pro: setup checklist

1. **Lemon Squeezy store.** Sign up at [lemonsqueezy.com](https://www.lemonsqueezy.com/), create a store and complete identity and payout verification.
2. **Products.** Create two products (or one product with two variants):
   - *Hueloop Pro - Monthly*: subscription, €5.99 every month.
   - *Hueloop Pro – Lifetime*: single payment, €34.99.

   For both, turn on **Generate license keys** and set an activation limit (for example 3 browsers). Lemon Squeezy emails the key after purchase and shows it on the receipt.
3. **Checkout links.** For each plan, copy its checkout URL (**Share → Checkout URL**) into `js/config.js` (`checkoutMonthly`, `checkoutLifetime`), and its price into `priceMonthly` and `priceLifetime`.
4. **Cloudflare Pages.** In the Cloudflare dashboard: **Workers & Pages → Create → Pages → Connect to Git**, pick this repo, branch `main`, no build command, build output directory `/`. The store and product numbers are built into `functions/api/license.js` (`STORE_ID`, `PRO_PRODUCTS`; test-mode products in `TEST_PRODUCTS` are always refused), so no variables are needed for them. `LS_STORE_ID` and `LS_PRODUCT_ID` can list extra ones to accept. Then add `LICENSE_SIGNING_KEY` as an **encrypted secret**: the private key that signs license tokens, a one-line JSON object whose public half is `publicKey` in `js/config.js`. Keep it out of the repository. Without it, Pro still works but needs a connection each time the app opens.
5. **Accounts.** Three things in the Cloudflare dashboard, then redeploy:
   - **Database.** **Workers & Pages → D1 SQL database → Create** (name it `hueloop`), then in the Pages project **Settings → Bindings → Add → D1 database**, variable name `DB`, pick `hueloop`. The tables are created automatically.
   - **Sign-in emails.** Create a free account at [resend.com](https://resend.com), add the domain `hueloop.app` (Resend can add the DNS records to Cloudflare for you), create an API key and add it to the Pages project as the secret `RESEND_API_KEY`. Optionally set `EMAIL_FROM` (default `Hueloop <login@hueloop.app>`).
   - **Automatic Pro for buyers (optional).** In Lemon Squeezy **Settings → API**, create an API key and add it as the secret `LS_API_KEY`. Then buyers who sign in with the email they bought with get Pro without pasting their key.
   - **AI variations (optional).** Create an API key at [platform.claude.com](https://platform.claude.com) and add it as the secret `ANTHROPIC_API_KEY`; the **With AI** button appears once it is set. Each variation is one request to Claude Opus 5 with low effort, typically a few cents. Limits (optional variables): `AI_FREE_PER_DAY` (default 2), `AI_PRO_PER_DAY` (default 30) and `AI_MAX_PER_DAY` (default 300, for everyone together, a cap on the daily bill); `AI_EFFORT` can be `medium` or `high` for more considered (slower, costlier) answers. A request the model's safety checks decline is retried on its recommended fallback model; one that still fails, or times out, doesn't count against the limits. It's also worth setting a monthly spend limit in the Claude Console.
6. **Domain.** Register **hueloop.app** with Cloudflare Registrar (**Domain Registration → Register Domains**), then add it to the Pages project (**Custom domains**) and set it as the store's website in Lemon Squeezy. `.app` domains only work over HTTPS, which Cloudflare provides automatically.
7. **Legal pages.** `terms.html` and `privacy.html` are filled in (seller: Sezgin Kyazim, Bulgaria; support: sezginkyazim@gmail.com). Have them checked for your country; Lemon Squeezy asks for them before the store goes live.
8. **Private repo.** Make the GitHub repository private (**Settings → General → Danger Zone → Change visibility**), so the paid app can't simply be copied.
9. **Test.** Turn on Lemon Squeezy's test mode, buy both plans with a test card, activate the keys in the app, and cancel the test subscription to check it expires.
10. **Go live.** Test-mode and live-mode products are separate, with their own numbers and checkout links. Once the store is live: put the live checkout links in `js/config.js`, the live product numbers in `PRO_PRODUCTS` and the test ones in `TEST_PRODUCTS` (`functions/api/license.js`), so nobody gets Pro with a test card, and replace `LS_API_KEY` with a key made in live mode. Redeploy after changing the variables. To give yourself Pro, make a 100%-off discount code in live mode and buy with it.

## Project structure

```
index.html              Home page (hueloop.app): live hero, how it works, features, what's new, templates, pricing, FAQ
css/home.css            Home page styles
js/home.js              Home page: presets rendered live in the hero and boxes, scroll animations, What's new, gallery
og.jpg                  Link preview image for social media and chats
studio.html             The studio (hueloop.app/studio)
css/style.css           Studio styles (dark, responsive)
js/main.js              Studio bootstrap: store, preview loop, timeline, shortcuts, autosave
js/renderer.js          WebGL2 renderer (scene pass + post pass), self-contained
js/state.js             Default document, store with undo/redo, share-link encoding
js/color.js             sRGB / linear / OKLab / OKLCH math, gradient baking, harmonies
js/curves.js            Monotone cubic curves and curve presets
js/presets.js           Canvas sizes, scene presets and their Customize controls
js/preset-thumbs.js     Ready-made preset thumbnails: each preset's fingerprint, and the picture to use while it matches
js/thumb-hashes.js      Made by tools/make-thumbs.mjs: each preset's fingerprint when its thumbnail was made
thumbs/                 Ready-made preset thumbnails (240 × 150 WebP), one per preset
tools/make-thumbs.mjs   Makes thumbs/ and js/thumb-hashes.js (run it after adding or changing presets)
js/whats-new.js         Release notes (studio What's New window and home page) and the NEW badges' dates
js/palettes.js          Cinematic palettes and lightness-preserving recoloring
js/color-names.js       Color names (nearest named color in OKLab) and WCAG text contrast grades
js/styles.js            Style modes (Sky, Aurora, Flow, Retro, Mist, Watercolor, Silk, Skyline): palettes, applying one
js/keyframes.js         Keyframe and wave tracks: easing, OKLab color and curve-shape interpolation
js/config.js            Pro checkout links, prices and the license token public key
js/pro.js               Pro license (activation, signed tokens, daily re-check), what needs Pro
js/frame.js             One frame: applies keyframes and pacing, re-bakes lookup tables, renders
js/layers.js            Image and text layers: picture storage (IndexedDB), fonts, text drawing, clock
js/account.js           Email sign-in, favorites and saved-design sync, free export counts and account-linked Pro
js/favorites.js         Favorite presets (shown first)
js/design-controls.js   Each design's key controls (the preset's Customize controls, or general ones)
js/remix.js             Remix: a new take on a design within its own controls
js/designs.js           Saved designs ("My designs"): in the browser, or with the account when signed in
js/variations.js        Color variations of each preset (OKLCH hue turns and tints)
js/random.js            Palette and scene randomizers
js/export.js            Image, wallpaper pack, video (WebCodecs), GIF and live-wallpaper export
js/social.js            Make a post: the places people post to, with their sizes, file types and loop lengths
js/yuv.js               Dithered RGB to BT.709 video-color conversion for video export
js/codegen.js           Code export: CSS, Tailwind, SVG, React, SwiftUI, Flutter, tokens, embed and AI prompts
js/gif.js               Animated GIF encoder (median-cut palette, ordered dither, LZW)
js/zip.js               Minimal ZIP writer for the wallpaper pack
js/ui/*.js              Controls, panels, preset browser, gradient editor, curve editor, stage, keyframe editor, export dialog, Pro and sign-in windows, Save and My designs
layouts.html            Layouts (hueloop.app/layouts): posts, stories and carousels on Hueloop backgrounds
css/layouts.css         Layouts styles (on top of style.css)
js/layout/doc.js        Layout documents: formats, pages, elements, your details and {tokens}, moving to another format
js/layout/draw.js       Drawing elements with the 2D canvas (photos in frames, wrapped text, shapes, icons), hit testing
js/layout/templates.js  Page and carousel templates, themes, and text colors picked from the background under them
js/layout/tpl-kit.js    Template building blocks: text, photos, boxes, icons, stacks
js/layout/anim.js       Element animation: entrances, exits, loops, keyframes, and whole-page styles
js/layout/timeline.js   The timeline under the board: rows, bars, keyframes, playhead
js/layout/collages.js   Photo collages: grids, mosaics, masonry, film strip, polaroids, scrapbook, mood board, story collages, and their look
js/layout/niches.js     Niche kits: their tags, backgrounds, fonts, sample pictures and what a new layout starts from
js/layout/niche-beauty.js  The Beauty & makeup kit: its page templates and carousels
js/layout/niche-kit.js  Blueprints the other kits are made from (layouts that take a kit's style and words)
js/layout/niche-*.js    The kits: salon, food, fitness, real estate, fashion, wedding, business, travel
js/layout/media.js      Videos: kept in IndexedDB, played in frames, stepped through and mixed for export
js/layout/font-picker.js  The font picker (search, groups, recent fonts)
js/layout/bg.js         Backgrounds behind pages: stills, pixel reads, seamless strips, whole pages as pictures
js/layout/board.js      The board: pages side by side, live background, selection, snapping, typing, moving photos in frames
js/layout/store.js      The open layout, page, selection and undo/redo
js/layout/actions.js    Adding, arranging and aligning elements; templates, pages, formats and backgrounds
js/layout/panels.js     Side panels: Templates, Photos, Text, Elements, Background and Layers
js/layout/inspector.js  The inspector for what is selected, or the page
js/layout/export.js     Pictures, ZIP, PDF and MP4 export, Pro marks and free export counts
js/layout/pdf.js        Minimal PDF writer (a JPEG per page)
js/layout/preview.js    Phone preview: a swipeable feed post or a story
js/layout/formats.js    Format picker and the start screen
js/layout/library.js    Your layouts, saved in the browser (IndexedDB)
js/layout/open-dialog.js  Your layouts window
js/layout/app.js        Layouts bootstrap: live background loop, top bar, pages bar, drops and pastes, shortcuts, saving, studio hand-offs
samples/                Sample pictures for templates and the home page's Layouts pictures (made by tools/make-samples.mjs)
tools/make-samples.mjs  Makes samples/ from Hueloop presets (and the kits' presets with 3D shapes) and real layouts; --only=beauty makes one part
vendor/                 mp4-muxer and webm-muxer (MIT) for video containers
functions/api/license.js  Cloudflare Pages Function: checks Pro license keys with Lemon Squeezy and signs license tokens
functions/api/ai.js     AI variations: asks Claude for a new version of a design and checks its answer
functions/api/account/  Cloudflare Pages Function: accounts (sign-in codes, sessions, favorites, saved designs, export limits) on D1
robots.txt, _headers    Crawler rules (AI crawlers blocked) and security and caching headers
terms.html, privacy.html  Terms of service and privacy policy (templates to fill in)
```

**Shader variants.** The scene and post shaders are built for each design with only the features it uses (the style modes, each kind of object, drawn shapes, glass, pictures and text behind or on top, pattern layers, dots, glitter, blur, stipple, dithering), chosen from the design every frame and kept once built. A GPU sets aside what the heaviest code in a shader needs for every pixel, even code a design never runs, so one shader holding everything made simple designs several times slower (a plain gradient drew about 4.5 times slower than it does now). Where the browser can build shaders in the background (KHR_parallel_shader_compile), a version with every feature is built after the first frame, and a design whose own version is still being built borrows it for a moment, so switching presets never waits. Thumbnails of many presets (the home page tiles, variations) use that all-features version once it's ready, so one build serves them all. Every preset renders exactly as before.

**Preset thumbnails** come from `thumbs/`, made ahead of time, so the preset list appears at once without drawing anything. A picture is used only while its preset still has the fingerprint stored in `js/thumb-hashes.js`; a changed or new preset is drawn in the studio instead until `tools/make-thumbs.mjs` is run again (it needs Playwright with Chromium and a local server: `python3 -m http.server 8123 &` then `node tools/make-thumbs.mjs`).

Each frame first applies the keyframe tracks to the document (only the branches they touch are copied), and re-bakes the gradient and curve lookup tables if an animated color, stop or curve changed them. Rendering then happens in two passes:
1. **Scene pass.** Applies the distortions (pixelate → glass refraction → lens objects → mirror → kaleidoscope → swirl → waves → ripple → warp), evaluates the shape field, looks up the baked gradient, then places the picture and text that sit behind the glass and draws the objects (suns, black holes, bubbles, halos, light lines, particles, light beams, chrome blobs, planets, sparks, light streaks, raymarched 3D shapes and lens shading) and the drawn shapes (read from a small settings texture). A 3D shape also bends the design behind it, like the lens orb. It writes to a half-float texture, storing the field value in alpha so contour lines can follow it.
2. **Post pass.** Samples that texture's mipmaps for blur, glow and soft focus, then applies glass and lens dispersion, chromatic aberration, color grading and split toning, pattern layers, dots, vignette, glitter, the picture and text placed on top, grain and dithering.

## Credits

- 2D flow noise is based on psrdnoise by Stefan Gustavson and Ian McEwan (MIT).
- Video containers are written with [mp4-muxer](https://github.com/Vanilagy/mp4-muxer) and [webm-muxer](https://github.com/Vanilagy/webm-muxer) by Vanilagy (MIT).
- Inspired by [Colir](https://colir.space/).
- The Aura presets and palettes are inspired by [Aura Gradients](https://auragradients.vercel.app/) by Cristian Olivera (MIT).
