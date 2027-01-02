// What's new: the release notes shown in the studio's What's New window and on the home page. They are
// long, so nothing loads this file at the start: the window and the home page ask for it later
// (js/ui/whats-new-later.js, js/home.js). The NEW badges' dates are in js/new-badges.js.
//
// Each item can have a "try" action the studio knows how to run: open a preset, show the New
// presets, open a section (optionally adding an object or a shape), show a palette group, or open
// the Export window on a tab. "presets" lists preset ids shown as live thumbnails.

export const RELEASES = [
  {
    id: '2027-01-02-afterlight',
    date: '2027-01-02',
    title: 'Afterbloom and Afterlight',
    summary: 'Two new groups, 36 backgrounds: real flowers in blooming light, and soft light in space. Each one has color variations of its own. And every preset group has a button made of its own material.',
    items: [
      {
        icon: 'sparkle', tone: 'pink', title: 'Afterbloom: 18 backgrounds of real flowers',
        short: 'Crocuses at dusk, prism daisies, glowing orchids, petals of glass.',
        text: 'Real petals in dreamy light: a windflower on faded film, daisies ghosted by a prism, orchids with low sun on their edges, buds in a dark room, a hillside melting into haze, flowers behind a wet window. They sway slowly and loop without a jump.',
        try: { type: 'category', id: 'afterbloom', label: 'See Afterbloom' },
      },
      {
        icon: 'sliders', tone: 'mint', title: 'Change anything, even the flower',
        short: 'Six real flowers, nine scenes, and the whole lens in your hands.',
        text: 'Put daisies where the crocuses were, or orchids, or chrysanthemums. Color the petals, the sky and the light; turn up the bloom, move the focus, add ghosts and color fringes, choose where the light comes from. Each background also has six color variations made by hand for it.',
        try: { type: 'preset', id: 'ab-dusk-garden', label: 'Open Dusk Garden' },
      },
      {
        icon: 'sparkle', tone: 'violet', title: 'Afterlight: 18 new backgrounds',
        short: 'Planets, eclipses, light trails and prism clouds under film grain.',
        text: 'The edge of a cobalt planet, an eclipse that burns orange where it opens, two comets that meet in a point, ridges folded out of light, a river that winds to one bright star, clouds with a spectrum along their tops. They breathe slowly and loop without a jump.',
        try: { type: 'category', id: 'afterlight', label: 'See Afterlight' },
      },
      {
        icon: 'sliders', tone: 'blue', title: 'The Afterlight style',
        short: 'Eight scenes, and every part of the light has its own color.',
        text: 'In Customize, pick a scene and set how far the light spreads, how crisp its edge is, how warm its fringe glows, and how many stars there are. Space, haze, body, glow, core, warm, ember and accent are each their own color, so one click on a palette changes the whole mood.',
        try: { type: 'preset', id: 'af-soft-eclipse', label: 'Open Soft Eclipse' },
      },
      {
        icon: 'palette', tone: 'pink', title: 'Color variations made for each one',
        short: 'A Blood Moon for the eclipse, a Harvest Moon for the moon: 126 in all.',
        text: 'Each Afterlight background has seven color variations made by hand for it, at the top of Customize: Soft Eclipse turns into a Blood Moon or a Corona, Lodestar into a Lava River, Blue Giant into Neptune. Remix picks from them too.',
        try: { type: 'preset', id: 'af-pearl-moon', label: 'Open Pearl Moon' },
      },
      {
        icon: 'grid', tone: 'mint', title: 'Preset groups you can see',
        short: 'Every group’s button is now a tiny scene of what’s inside.',
        text: 'Halftone is printed in dots, Dune has sand and a sun, Analog has film holes, Paper a torn edge, Neon a glowing heart. Every group has its own, in the studio, on the phone, in the plugin and on the home page.',
      },
    ],
  },
  {
    id: '2026-12-30-original-colors',
    date: '2026-12-30',
    title: 'Your photo keeps its colors',
    summary: 'In Edit, a style now adds its letters, dots, lines or tiles and leaves the colors of your photo exactly as they were. Want the style’s own inks back? One switch.',
    items: [
      {
        icon: 'palette', tone: 'pink', title: 'Original colors in Edit',
        short: 'Pick any style and your photo keeps its own colors and light.',
        text: 'Most styles used to draw your photo again in one ink or on black, so a red flower came out grey. Now Original colors is on for every style: each letter, dot and line is a lighter or darker shade of the color that was there. The switch sits over the styles, and the small pictures follow it. Styles that are about color, such as Duotone and Thermal, keep theirs.',
        try: { type: 'link', href: '/edit?sample=cafe', label: 'Try it on a photo' },
      },
      {
        icon: 'sliders', tone: 'violet', title: 'As much as you like',
        short: 'A slider in Tune goes from the style’s colors to your photo’s.',
        text: 'Turn Original colors down in Tune to mix in the style’s own ink and paper. Presets still come with their own colors, as whole looks; their tab has the same switch if you want the photo’s instead.',
      },
      {
        icon: 'reset', tone: 'mint', title: 'A preset’s glow and tint leave with it',
        short: 'Picking a style after a preset starts clean.',
        text: 'A preset’s tint, glow or grain used to stay on when you picked a style after it, and colored every style that followed. Now they go when the preset goes. What you set yourself in Finish still stays.',
      },
    ],
  },
  {
    id: '2026-12-23-new-year',
    date: '2026-12-23',
    title: 'Fireworks for New Year',
    summary: 'Twelve moving backgrounds for the last night of the year, fireworks you can put in any design, a countdown to midnight that ticks by itself, and New Year templates in Layouts, with your 2026 as a recap carousel.',
    items: [
      {
        icon: 'sparkles', tone: 'amber', title: 'New Year backgrounds',
        short: 'Twelve of them: golden fireworks, a city at midnight, champagne, a live countdown.',
        text: 'Golden Willows, Rose Peonies and a Grand Finale fill the sky, and City at Midnight mirrors the show in the water. Champagne Rise, Black Tie and Sparkler Trails are for the party, First Light for the morning after. All of them move and loop, and every color can change.',
        presets: ['ny-golden-willows', 'ny-hello-year', 'ny-city-midnight', 'ny-grand-finale', 'ny-rose-peonies', 'ny-countdown', 'ny-champagne-rise', 'ny-black-tie'],
        try: { type: 'filter', id: 'newyear', label: 'See them all' },
      },
      {
        icon: 'sun', tone: 'pink', title: 'Fireworks in any design',
        short: 'A new object: round bursts, golden willows, rings, or a mix.',
        text: 'Add Fireworks from Objects. Choose the shells, how many burst in a loop, their size, trails, glitter and crackle, how far the sparks fall, and three colors. The smoke lights up with every burst, rockets climb to the next one, and it loops without a seam.',
        try: { type: 'section', id: 'objects', add: 'fireworks', label: 'Add fireworks' },
      },
      {
        icon: 'text', tone: 'violet', title: 'Words that count down',
        short: 'The time to midnight, the days left, or ten to one.',
        text: 'Under the Text box, tap Countdown for the days, hours, minutes and seconds left to New Year. It ticks in the live wallpaper and runs on in a video. 10 to 1 counts the seconds left in the loop. And Fit to canvas keeps wide words whole on a phone.',
        try: { type: 'preset', id: 'ny-ten-to-one', label: 'Try Ten to One' },
      },
      {
        icon: 'layout', tone: 'mint', title: 'New Year templates in Layouts',
        short: 'Happy New Year posts, party invites, 2027 goals and a 2026 recap carousel.',
        text: 'Twelve templates and two carousels over the new backgrounds: the year in huge numerals, goodbye 2026, a New Year’s Eve invitation, days left, goals, in and out, a word for the year, your 2026 in numbers or six photos, a thank-you with your holiday hours, and your year month by month.',
        try: { type: 'link', href: '/layouts?template=ny-big-year&format=ig-story', label: 'Open one' },
      },
    ],
  },
  {
    id: '2026-12-22-faster',
    date: '2026-12-22',
    title: 'A faster, smoother Hueloop',
    summary: 'The whole site got a tune-up, the Studio most of all: sliders, scrolling and playback take a fraction of the work they did. The dots that ran over buttons and windows on every click are gone. Your designs look exactly the same.',
    items: [
      {
        icon: 'gauge', tone: 'violet', title: 'A much lighter Studio',
        short: 'Moving a slider takes about a fifth of the work it did, and scrolling the panels a fifth or less.',
        text: 'Every slider step and every bit of scrolling used to make the browser put the whole Studio together again, sixty times a second or more. Now only what you touch changes. The timeline’s playhead is moved by the browser itself, small pictures wait until you let go, rows of presets off screen rest, and on fast displays the preview leaves the graphics card room for everything else.',
      },
      {
        icon: 'play', tone: 'amber', title: 'A clean preview while it plays',
        short: 'Handles step aside during playback; bring the pointer over the design and they’re back.',
        text: 'The little handles for objects and focus points hide while a design plays, so you see the design and nothing else. Move the pointer over it, tap it or pause, and they’re there again.',
      },
      {
        icon: 'sparkles', tone: 'pink', title: 'No more dots on clicks',
        short: 'The wave of dots over buttons and windows is gone everywhere.',
        text: 'Pressing a button in the top bar, or opening a window, used to send a wave of colored dots across it. It’s gone from the Studio, Layouts, Edit and Home: windows simply open, right away.',
      },
      {
        icon: 'globe', tone: 'blue', title: 'Home without hitches',
        short: 'Backgrounds get ready before they show, and what you can’t see rests.',
        text: 'The big backgrounds at the top of Home are now prepared ahead of time, so changing from one to the next no longer makes the page stop for a moment. Sections you’ve scrolled past rest until you come back to them, and pages open sooner: their code, styles and typefaces all come from hueloop.app, together.',
      },
      {
        icon: 'brush', tone: 'pink', title: 'A tidier look',
        short: 'A cleaner menu bar, words that read well over photos, and new Support, Terms and Privacy pages.',
        text: 'The menu bar holds all its buttons, the headline stays easy to read over photos, the groups of presets on Home fit in two rows (with the rest one click away), and the card on phones shows every control. Support, Terms and Privacy now look like the rest of Hueloop.',
      },
    ],
  },
  {
    id: '2026-12-20-stripe-checkout',
    date: '2026-12-20',
    title: 'Pro checkout through Stripe',
    summary: 'Buying Pro now goes through Stripe, the same prices in euros, with VAT taken care of. Pro turns on by itself on the account you bought from.',
    items: [
      {
        icon: 'key', tone: 'violet', title: 'Pro checkout through Stripe',
        short: 'Monthly and Lifetime are bought through Stripe, at the same prices.',
        text: 'The Buy buttons now open Stripe’s checkout (€5.99 a month or €34.99 once), with your email filled in and any sale’s code already applied. Pro turns on by itself on the account you bought from, and your license key comes by email. Manage subscription opens Stripe’s billing page, to change or cancel the plan and download invoices. Bought before? Nothing changes: your Lemon Squeezy license keeps working.',
      },
    ],
  },
  {
    id: '2026-12-15-panel-signin-lines',
    date: '2026-12-15',
    title: 'A bigger panel preview, lines that look the same at every size, and a sign-in to add',
    summary: 'Grids, marks and contour lines now keep their weight in a big render: a 1080p loop or still in After Effects or Premiere Pro looks like the preview. And the panel asks you to sign in (free) before a background goes into your comp or sequence.',
    items: [
      {
        icon: 'grid', tone: 'blue', title: 'Lines that match the preview',
        short: 'Grid lines, marks and contour lines keep their weight at any size.',
        text: 'A thin line in a background’s pattern (Teal Blinds’ grid, Cobalt Blinds’ marks, Topographic’s contour lines) was drawn about a pixel wide whatever the size, so it looked bold in a small preview and faint in a 1080p or 4K render. Now it’s never thinner than a pixel at 360p, so it keeps the same weight from the preview to the comp, in exports from the Studio and Layouts too.',
      },
      {
        icon: 'user', tone: 'violet', title: 'Sign in to add backgrounds',
        short: 'Adding to a comp or sequence takes a free sign-in.',
        text: 'In the After Effects and Premiere Pro panel, Add to comp (or sequence) now asks you to sign in first, with Pro too and for a background made before. It’s free, with 3 backgrounds a day.',
      },
      {
        icon: 'layout', tone: 'pink', title: 'A big preview, and no dots',
        short: 'The panel’s preview never shrinks to a strip; waiting buttons stay solid.',
        text: 'In the After Effects and Premiere Pro panel the preview now fills the panel’s width and never gets smaller than a third of its height, whatever the bar under it was set to before. And no button breaks into dots while it waits any more (Create with AI, Ask Claude, exports): it stays solid and gently brightens.',
      },
    ],
  },
  {
    id: '2026-12-14-panel-sizes',
    date: '2026-12-14',
    title: 'The After Effects and Premiere Pro panel: any size, a bigger preview, no dots',
    summary: 'The panel can now be made any size, the preview grows with the bars you drag, the dots are gone while a background goes in, and a still image always matches the preview.',
    items: [
      {
        icon: 'layout', tone: 'violet', title: 'Size it your way',
        short: 'Any size, a preview that follows the bars, and a double-click to reset.',
        text: 'The panel can be docked or floated at any size, from a narrow strip to a whole screen (install the new version from the Plugins page for this). In a narrow panel, drag the bar under the preview down for a bigger preview or up for more presets: the preview now takes all the room you give it. In a wide panel, a new bar beside the preview makes it wider or narrower. Double-click a bar to go back to the usual layout; the panel remembers how you left it.',
        try: { type: 'link', href: '/plugins', label: 'Get the panel' },
      },
      {
        icon: 'check', tone: 'blue', title: 'No dots, and stills that match',
        short: 'The button stays solid while a background goes in; stills match the preview.',
        text: 'While a background renders and goes in, the button stays solid with its progress instead of breaking into dots. And a still image (PNG) now always matches the preview: before, a still saved before an update of Hueloop could go in again for a design that now looks different.',
      },
    ],
  },
  {
    id: '2026-12-06-soft-code',
    date: '2026-12-06',
    title: 'Soft code: a drifting light that turns your photo into flickering characters',
    summary: 'A new moving look in Edit for website headers and covers: the photo goes far out of focus, a colored light drifts and breathes over it, and only inside the light does it turn into thin characters that flicker, with fine sparkling dust. Also: a new Blur the rest control, cleaner letters in every text style, and twelve new photos to try in Edit, some of them moving on the home page.',
    items: [
      {
        icon: 'sparkles', tone: 'violet', title: 'Soft code',
        short: 'A drifting colored light with flickering characters inside it, over your photo out of focus.',
        text: 'Open a photo or a video in Edit, go to Stylize and pick Soft code in the Glow group of Presets (the style is Light code, under Color). Your picture goes far out of focus and sinks into a deep blue; a colored light (orange at its edge, yellow and lime inside, pale cyan at its heart) drifts and breathes over it, and inside the light thin characters (+ = * / 2 t) flicker all the time, with fine sparkling dust. Put the light on the face or the subject with Light across and Light down, and set its size and strength, how many characters, how often they change, and the ground color. Save it as a Loop (MP4): it repeats with no jump, ready to sit behind the headline of a website.',
        try: { type: 'link', href: '/edit?sample=neon&preset=soft-code', label: 'Try Soft code' },
      },
      {
        icon: 'sliders', tone: 'blue', title: 'Blur the rest, and cleaner letters',
        short: 'Where a style doesn’t show, the picture can go out of focus.',
        text: 'In Where it shows there is a new Blur the rest slider: where the style doesn’t show (outside its area, or off the lights), the picture goes soft, so the style is the only sharp thing. And every text style (ASCII, your own words, emoji) no longer draws a faint line round each letter at some sizes.',
      },
      {
        icon: 'image', tone: 'pink', title: 'Twelve new photos to try',
        short: 'Surreal, futuristic scenes to start from in Edit, and moving on the home page.',
        text: 'Edit has twelve new photos to start from, first in the list (and under Samples in the top bar): a jellyfish city at night, a car sinking in a sea under a planet, stairs of light into the moon, a mirror monolith on salt flats, a whale over a lighthouse, rings of light, a door to the stars and more. On the home page, some of them now come between the live backgrounds with an Edit look on them, moving (choose day or night with the switch beside the dots), and Try it in Edit opens that photo with that look. They are on the community wall too, posted by Hueloop (@hueloop, with a check by its name): try any of their looks on your own photo.',
        try: { type: 'link', href: '/edit?sample=jelly-city&preset=sky-letters', label: 'Try a new photo' },
      },
    ],
  },
  {
    id: '2026-12-05-aura-waves-home-5',
    date: '2026-12-05',
    title: 'Aura: a light that melts your subject into color',
    summary: 'A new style in Edit turns the subject of a photo into a soft dark shape and puts a light behind it. Where the light comes round, the edge melts: nearly white, then yellow and orange, then red, violet and blue down into the dark. An AI model in your browser finds the subject, the light moves, and it comes in 12 ready colors.',
    items: [
      {
        icon: 'sparkles', tone: 'amber', title: 'The Aura style',
        short: 'Your subject as a soft silhouette, its edge burning from orange through violet to blue.',
        text: 'Open a photo in Edit, go to Stylize and pick Aura (under Color), or one of the five looks in the new Aura group of Presets: Silhouette (a dark shape on a light ground), Cut-out (your photo kept inside the shape), Night aura (a blue light on a dark ground), and Ember and Ice (Pro). The subject is found by an AI model that runs in your browser (it downloads once, about 27 MB; your photo stays on your device). Until it is ready, and on a video, the picture’s light and dark parts are used. In Tune, a row of 12 ready colors changes the light, the ground and the shape in one click: six on light grounds (Amber, Ember, Rose, Violet, Cobalt, Mint) and six on dark ones (Night blue, Ice, Sunset, Magenta, Gold, Moon). Then set the side the light comes from, its size and strength, and how the light spreads: Glow outside (how far it spills out past the subject), Feather (how softly that glow fades out) and Burn inside (how deep it eats into the shape). With Motion on, choose how the light moves: it sways along the edge, orbits once round the subject, pulses in place, or sweeps from side to side. Sparks adds small lights that leave the lit edge and drift away. Also Rainbow (how far the color travels round the wheel as it dies into the shape), fine screen lines, and a fade toward the bottom. With Motion on, the light sways along the edge and breathes; save it as a Loop (MP4) and it loops with no jump, ready to sit behind the headline of a website.',
        try: { type: 'link', href: '/edit?sample=statue&preset=aura-silhouette', label: 'Try Aura in Edit' },
      },
      {
        icon: 'layout', tone: 'pink', title: 'A livelier home page, and a wave of dots in the apps',
        short: 'Backgrounds shown through Edit’s styles, a day and night switch, and a dither wave on windows.',
        text: 'On the home page the headline now arrives word by word and its last word is filled with a moving background. New, livelier backgrounds play at the top (soft flames, smoke and light), and a sun and moon switch beside the dots changes them to light, liquid ones. In the Studio, Edit and Layouts, a cloud of colored pixels (orange through magenta to violet, like an LED screen) grows from the button you pressed across every window, each time it opens, and over the buttons of the top bar (Export, Make a post, Layouts and the rest), and across the screen when one takes you to another of the apps; its words splitting into red, green and blue for a moment, and leaves a dotted edge that fades; a button that waits breaks into a checker of dots, and when you sign in or unlock Pro the cloud crosses the whole screen.',
      },
      {
        icon: 'sparkles', tone: 'blue', title: 'Glass wave',
        short: 'A band of bent glass travels across your picture.',
        text: 'A new moving style in Edit, under Glass. A band of glass crosses the picture and bends what is under it, with a rainbow fringe on its slopes and a bright line at its edges. Set how much it bends, how wide it is, how liquid its edge is and which way it travels. It crosses once per loop, so a Loop (MP4) repeats with no jump.',
        try: { type: 'link', href: '/edit?sample=astronaut&style=glasswave', label: 'Try Glass wave' },
      },
      {
        icon: 'sparkles', tone: 'violet', title: 'Dither wave',
        short: 'A cloud of colored pixels grows across your picture from one point.',
        text: 'A new moving style in Edit, under Color. From a point you choose, like a pressed button, a soft cloud of color grows across the picture, drawn as dithered square pixels like an LED screen: orange at its edge, then red, magenta and violet. Under it your picture breaks into the same squares and its colors pull apart; behind it the picture is whole again. Choose Reveals to start from an empty background. Set the pixel size, the cloud’s width, how much color, and where it starts.',
        try: { type: 'link', href: '/edit?sample=portrait&style=ditherwave', label: 'Try Dither wave' },
      },
    ],
  },
  {
    id: '2026-12-04-halftone-loops',
    date: '2026-12-04',
    title: 'Halftone: color printed in dots, lines and triangles',
    summary: 'Twelve new backgrounds: soft pools of color printed through a halftone screen on paper. Round dots, line screens, squares, diamonds, rings, plus signs and triangles swell where the color deepens, and the color drifts slowly under the screen.',
    items: [
      {
        icon: 'sparkles', tone: 'amber', title: 'Halftone',
        short: 'Twelve backgrounds in four inks on paper, light and dark.',
        text: 'Ember Dots (round dots at 45°, red ink on warm paper), Sage Lines (a line screen in greens), Indigo Squares, Ink Plus (plus signs that close into a grid), Amber Diamonds, Tide Dots (dots packed like a honeycomb) and Night Dots (dots of light on dark paper) are free; Rose Rings, Lilac Hatch, Moss Triangles, Neon Lines and Gold Rings are Pro. In Customize, change the paper, each of the four inks, the mark, the screen size and its angle, how much ink the marks carry and where the color lies.',
        presets: ['ht-ember-dots', 'ht-sage-lines', 'ht-indigo-squares', 'ht-night-dots', 'ht-amber-diamonds', 'ht-moss-triangles', 'ht-rose-rings', 'ht-neon-lines'],
        try: { type: 'filter', id: 'halftone', label: 'See Halftone' },
      },
      {
        icon: 'sliders', tone: 'amber', title: 'Print any design in halftone',
        short: 'Dots has two new shapes, Line and Triangle, and an On paper switch.',
        text: 'In Design, open Dots: with On paper, the space between the dots becomes a paper color and your background shows only through the dots. Turn Halftone up and set Color to From background, and your own gradient is printed in dots, lines (a new shape: rows of them make a line screen whose lines swell and thin), triangles (new too), squares, diamonds, rings or plus signs.',
        try: { type: 'preset', id: 'ht-ember-dots', label: 'Open Ember Dots' },
      },
      {
        icon: 'reset', tone: 'violet', title: 'Loops from Edit now loop without a jump',
        short: 'A photo with a moving style, saved as Loop (MP4), ends exactly where it began.',
        text: 'In Edit, a photo whose style moves (Water, Ripples, Heat haze, Rain on glass, Wave bend, Bad TV, the Wave, Pulse, Breathe and Rain animations of the letter and dot styles, the Rolling band finish, Parallax) can be saved as a Loop (MP4). Before, the last frame did not lead into the first, so the video jumped each time it started over. Now every motion makes a whole number of turns in the loop, at the length you pick (3 to 20 seconds), so it plays round and round with no seam. What you see while editing is that same loop.',
        try: { type: 'link', href: '/edit?sample=tokyo&style=water', label: 'Try Water in Edit' },
      },
    ],
  },
  {
    id: '2026-11-28-looks',
    date: '2026-11-28',
    title: 'Finish sliders that go both ways, and a fresher Layouts',
    summary: 'In Edit, Finish effects with an opposite now start in the middle: Sharpen goes softer to the left, Corners go light, Curved glass bulges like a fisheye. In Layouts, every kit has its own picture.',
    items: [
      {
        icon: 'sliders', tone: 'violet', title: 'Below zero in Finish',
        short: 'Sharpen, Blur, Corners, Curved glass, Bloom, Soft glow, Color fringe and RGB split go both ways.',
        text: 'These sliders now start in the middle, at 0, and fill toward where you drag. Left of the middle does the opposite: Sharpen softens, Blur sharpens, Corners turn light instead of dark, Curved glass bulges out like a fisheye, Bloom tones bright parts down, Soft glow makes details crisper, and Color fringe and RGB split swap sides. Adjust › Sharpen goes softer below 0 too.',
        try: { type: 'link', href: '/edit?sample=tokyo', label: 'Try it in Edit' },
      },
      {
        icon: 'layout', tone: 'pink', title: 'Kits with their own pictures',
        short: 'The kit list in Layouts shows a picture for each kit, and a picked kit gets a header.',
        text: 'Pick a kit (Beauty, Fitness, Travel…) and each one now shows its own picture, with its name in full. The kit you pick opens with a header saying what it is for and how many templates and carousels it has. The formats when you start show pictures too, and the upload boxes are lighter.',
        try: { type: 'link', href: '/layouts', label: 'Open Layouts' },
      },
    ],
  },
  {
    id: '2026-11-27-guest',
    date: '2026-11-27',
    title: 'Export right away, no account needed',
    summary: 'Make a design and download it at once: no sign-in first. Exports without an account carry a small “Made with hueloop.app” mark; sign in free, with just your email, and they come out clean.',
    items: [
      {
        icon: 'download', tone: 'mint', title: 'No sign-in before your first export',
        short: 'Pictures, videos, GIFs, posts and Layouts download straight away, with a small mark.',
        text: 'In the Studio and in Layouts, Export now works without an account: the same free allowance (3 exports a day, 2 in Layouts), with a small “Made with hueloop.app” mark in the corner. Sign in free with your email (no password) and the mark goes. Under the Export button you can see how many are left today and what Pro adds: 4K and 60 fps video, 8K pictures, unlimited exports and every preset.',
      },
    ],
  },
  {
    id: '2026-11-21-keys',
    date: '2026-11-21',
    title: 'Palettes on animated colors change only the moment you are on',
    summary: 'With your colors keyframed, picking a cinematic palette (or a look from your color, or a color variation) now changes the colors only where the playhead is. Before, it repainted every keyframe, your first look included.',
    items: [
      {
        icon: 'palette', tone: 'violet', title: 'Your first look stays',
        short: 'A palette picked on keyframed colors becomes keyframes at the playhead only, so the scene fades from your look to the new one.',
        text: 'Key your colors, move the playhead, then pick a cinematic palette, a look from your color or a color variation: the colors change there, as keyframes, and every other keyframe keeps the colors you gave it, so the scene fades from one look to the next. Before, the palette also repainted every keyframe on the timeline. A color that waves back and forth is still recolored whole.',
      },
    ],
  },
  {
    id: '2026-11-20-edit-9',
    date: '2026-11-20',
    title: 'A new Edit: photos to start from, styles and settings side by side',
    summary: 'Share what you make in Edit on the community wall, and try anyone’s look on your own photo. New Glow looks in Edit keep your photo and turn only its light into glowing letters, dots, crosses and long light trails. In Edit, click anything on your photo and the AI selects all of it, so a style goes exactly there, on the subject or only behind it. Motion keeps the style’s look, with its settings right under the switch. The studio shows where you are at the top (Hueloop / Dither dots / Sage Waves), and the group opens all its presets. Edit opens on photos to try, and its styles have many more settings: where Pixel stretch starts and which way it runs, where the Mirror folds, the band, edge and lights of Tilt-shift, and for every style a Where setting that shows it only in part of the picture. The studio opens on a new animated loading screen. Edit opens on photos to try, with bigger tiles and the settings beside the picture. Keyframes: one ◆ keys every color, and a palette picked later animates the whole scene to it; groups, box selection and a location bar in the keyframe editor; keyframes for text in Layouts; and Space always plays. Also new today: a tab in Edit with 191 art styles and 92 ready-made looks, each shown on your own picture before you pick it: text and ASCII, pixel art and dithering, halftone and print, line art, drawing, color, glitch, glass, blur and paint. Everything can be tuned, it works on videos too, and a photo can be exported as a moving loop.',
    items: [
      {
        icon: 'mail', tone: 'violet', title: 'New presets in your inbox, if you want them',
        short: 'Tick a box when you sign in, or turn on Email me news in the account menu. Unsubscribe in one click.',
        text: 'When you sign in there is a new box, unticked to start: Email me when there are new presets and big updates. You can also turn it on or off at any time in the account menu (Email me news), and every email has an Unsubscribe link that works in one click. Edit now needs a free account: look round as much as you like, and sign in with your email (no password) when you open a photo.',
      },
      {
        icon: 'image', tone: 'blue', title: 'Five new photos to try the styles on',
        short: 'A dancer, an astronaut, Tokyo rain, a jellyfish and a concert: strong light on dark, made for the Glow looks.',
        text: 'Edit’s photos to start from have five new ones at the front: a ballet dancer in a spotlight, an astronaut with a neon city in the visor, a rainy Tokyo street, a glowing jellyfish and a concert in stage lights. Strong light on dark is what Glow looks like Light letters, Light dots and Long exposure turn into art.',
        try: { type: 'link', href: '/edit?sample=jellyfish&preset=glow-crosses', label: 'Try the jellyfish' },
      },
      {
        icon: 'brush', tone: 'pink', title: 'Paint where the style goes, place lights, add depth',
        short: 'A brush for the style, up to four lights you place on the photo, and fog, falloff and parallax from depth.',
        text: 'In Edit › Stylize › Tune: Where it shows › Brush lets you paint where the style goes (and erase). Lights places up to four lights on your photo, with size, brightness and color: letters and dots gather round them. Depth has Fade with distance, Fog and Parallax, which makes the photo sway as if it had depth (export it as a loop). Marks get their own glow and color fringe (in Colors), and Finish › Texture has Diffuse, Fragment and Threshold.',
        try: { type: 'link', href: '/edit', label: 'Open Edit' },
      },
      {
        icon: 'upload', tone: 'mint', title: 'The wall: share what you make',
        short: 'Share a picture from Edit on the community wall, with your name on it. Anyone can try its look.',
        text: 'Edit has a Share button, and after you save something it offers to put it on the community wall, with your name, bio and links. The wall is on the Community page: every picture has a “Try this look on your photo” button that opens Edit with the same style and settings, on your own photo. You can take yours down any time.',
        try: { type: 'link', href: '/community#wall', label: 'See the wall' },
      },
      {
        icon: 'sparkles', tone: 'amber', title: 'Glow: the light in your photo becomes the art',
        short: 'Eleven new looks keep the photo and turn only its light into glowing letters, dots, crosses and trails.',
        text: 'Presets › Glow, first in the list: Light letters, Light trails, Glow crosses, Light dots, Amber LEDs, Glow ASCII, Sky letters, Night screen, Long exposure and more. The photo stays, a little darker, and only its bright parts turn into the style, glowing. Behind them are new settings every style has: By light (Everything, Lights or Shadows, with how bright and how soft), Darken the rest, Picture behind the marks, Blend (Screen, Lighter, Color dodge, Overlay), Mark opacity, Coverage and Brighten marks. And in Finish › Light, Light streaks: the lights smear one way like a long exposure, with length, angle and color fringes.',
        try: { type: 'link', href: '/edit?sample=car&preset=light-letters', label: 'Try Light letters' },
      },
      {
        icon: 'target', tone: 'pink', title: 'Select on the picture, like in Photoshop',
        short: 'Click a thing on your photo: the AI selects all of it, and the style goes only there.',
        text: 'In Edit › Stylize, Where it shows › Selection: click anything on your photo (a face, a car, the sky) and an AI model selects all of it with its edges, shown in purple while you pick. Click more to add, Remove or Alt-click to take parts away, Last click to undo, and Outside the selection to put the style on everything else.',
        try: { type: 'link', href: '/edit', label: 'Open Edit' },
      },
      {
        icon: 'sparkles', tone: 'pink', title: 'A style on the subject, or behind it',
        short: 'AI finds the subject of your photo and traces its edges: put the style on it, or only behind it.',
        text: 'Where it shows › Subject or Background: an AI model works out how near each part of the photo is, and a second one traces the nearest thing exactly (people, pets, cars, flowers, anything). Depth cut takes in more or less, Soft edge softens the edge. The AI runs in your browser: the models (about 27 and 14 MB) download once and your photo never leaves your device.',
        try: { type: 'link', href: '/edit', label: 'Open Edit' },
      },
      {
        icon: 'layers', tone: 'amber', title: 'Where you are, at the top of the studio',
        short: 'Hueloop / the preset’s group / its name. Click the group to see all its presets.',
        text: 'The top bar now shows the preset’s group next to its name: Hueloop / Dither dots / Sage Waves. Click the group to open every preset in it and switch with a click, or show them all in the Presets panel.',
      },
      {
        icon: 'play', tone: 'mint', title: 'Motion keeps the style’s look',
        short: 'Motion adds a gentle shimmer instead of changing the picture, with its settings right under the switch.',
        text: 'Switching a style from Still to Motion used to lay a strong wave over it. Now it keeps the look and adds a light shimmer, and Motion’s settings (the kind of motion, how much, how fast) open right under Still | Motion, at the top of Tune, with Where it shows after them.',
      },
      {
        icon: 'sliders', tone: 'pink', title: 'More settings for the styles in Edit',
        short: 'Pixel stretch, Mirror, Tilt-shift and the other glass and blur styles, and Where for every style.',
        text: 'Pixel stretch: where it starts, Forward, Back or Both ways, any angle, how far the streaks run, fading out and a wavy line. Mirror: Left | right, Top | bottom, Both or Corner, which half is kept, where the mirror line is, turned, slid, and repeated like a row of mirrors. Tilt-shift: the band’s position and turn, a soft or sudden edge, more blur above or below, round bright lights and dark corners. Spot focus, Lens blur, Motion, Zoom and Spin blur, Fluted glass, Glass blocks, Wave, Twirl, Bulge, Fisheye, Polar, Prism, Kaleidoscope, Tunnel, Rain, Duotone and more have new settings too. And a new Where section under any style shows it only on one side of a line, in a circle or in a band, with a soft edge; the rest stays as it was.',
        try: { type: 'link', href: '/edit', label: 'Open Edit' },
      },
      {
        icon: 'sparkles', tone: 'mint', title: 'A new loading screen',
        short: 'The studio opens on a moving orb of light and says what it is getting ready.',
        text: 'While the studio gets your design ready, an orb of light turns and sends out ripples, color drifts behind it, and a line says what is happening, letter by letter. It stays until the first frame is drawn, so the studio appears ready to use instead of catching up.',
      },
      {
        icon: 'brush', tone: 'pink', title: 'Edit, made easier',
        short: 'Ten photos to start from, bigger style tiles, and the settings next to the picture.',
        text: 'Edit opens on ten photos you can try the styles on, next to the button for your own. The style tiles are bigger. On a computer the styles are on the left of the picture and their settings (Tune and Finish) on its right, so you pick a style and adjust it without switching tabs. Still or Motion at the top of Tune holds a moving style on one moment or lets it play. Scrolling over the picture no longer zooms it: that happens only in Frame. And letter styles such as ASCII now read well on dark photos.',
        try: { type: 'link', href: '/edit', label: 'Open Edit' },
      },
      {
        icon: 'keys', tone: 'amber', title: 'Animate every color at once',
        short: 'One ◆ keys all the colors; then a palette picked later animates the whole scene to it.',
        text: 'The ◆ next to All colors (in Design › Colors), Cinematic palettes, Colors from one color, Color variations and From your color keyframes every color of the design in one click. Move the playhead and pick a cinematic palette, a look from one color, a color variation, a harmony or random colors: every color changes there together, so the whole scene fades from one look to the next (before, only the color you had keyed changed).',
        try: { type: 'section', id: 'colors', label: 'Show Colors' },
      },
      {
        icon: 'sliders', tone: 'amber', title: 'A better keyframe editor',
        short: 'Groups, a location bar, box selection, moving many keys, and a size you choose.',
        text: 'All the colors sit in one Colors row with a diamond for each moment (it shows the colors then); click it to see every color. Drag a box over the keys to select many and move them together, ease them alike, move them to the playhead or delete them. The bar at the top says where you are (your design / Colors / the color), and the bar under the editor makes it taller or shorter, with the rows scrolling inside.',
      },
      {
        icon: 'text', tone: 'pink', title: 'Keyframes for text in Layouts',
        short: 'Size, color, letter spacing, line height, slant and more, each with its own ◆.',
        text: 'In Layouts, a text’s settings (and a shape’s colors) now have a ◆ like in the studio: key the size at the start, move the timeline’s playhead, make it bigger, and it grows. Each keyed setting gets its own row under its layer in the timeline.',
        try: { type: 'link', href: '/layouts', label: 'Open Layouts' },
      },
      {
        icon: 'play', tone: 'mint', title: 'Space always plays',
        short: 'Space plays and pauses, even right after you clicked a button.',
        text: 'Before, Space pressed the last button you clicked again: apply a palette, press Space to watch it, and the palette was applied a second time. Now Space plays and pauses in the studio, Layouts and Edit whatever you clicked last (in a dialog it still presses the button).',
      },
      {
        icon: 'brush', tone: 'violet', title: 'Stylize, in Edit',
        short: '191 art styles for your photo or video, each previewed on your own picture.',
        text: 'Open a photo or a video in Edit and pick the new Stylize tab. Every style is drawn on a small copy of your own picture, so you see what it does before you choose. Ten families: Text (ASCII in 32 kinds, from classic to color, edges, Matrix rain, katakana, emoji and your own words), Pixels (pixel art, Game Boy, PICO-8, mosaics, toy bricks, LED walls, cross-stitch, beads and ten kinds of dithering), Print (halftone, newsprint, CMYK, engraving, woodcut, risograph, stipple), Lines (ridge lines, spirals, contours, hatching), Drawing (pencil, ink, comic, blueprint, chalk, charcoal, neon, chrome), Color (duotone, gradient maps, thermal, night vision, pop art), Glitch (VHS, datamosh, pixel sort, hologram, bad TV), Glass (fluted glass, rain on glass, shatter, kaleidoscope, prism), Blur (tilt-shift, lens blur, dream glow) and Paint (oil, watercolor, pastel, paper cut). Search them, filter by family, save the ones you like, or press Surprise me.',
        try: { type: 'link', href: '/edit?sample', label: 'Try it on a sample' },
      },
      {
        icon: 'sparkles', tone: 'pink', title: '92 presets',
        short: 'Whole looks in one click: Green terminal, Arcade cabinet, Newspaper, Rental tape, Cathedral window.',
        text: 'A preset is a style with its settings tuned and a finish on top. Screens (Green terminal, Amber monitor, Digital rain, Arcade cabinet, LED billboard, Old TV), Text (Typewriter, Neon letters, Star map, Word poster), Print (Newspaper, Comic book, Riso zine, Banknote, Rubber stamp), Art (Oil on canvas, Pencil study, Cathedral window, Roman mosaic, Cut paper, Brick build), Retro (Pixel hero, Desktop 1984, Rental tape, Home movie, Instant photo, Thermal camera), Glitch (Signal lost, Moshed, Hologram, Cracked screen) and Dream (Rainy window, Underwater, Miniature world, Vaporwave, Mandala).',
        try: { type: 'link', href: '/edit?sample', label: 'Open Edit' },
      },
      {
        icon: 'sliders', tone: 'blue', title: 'Tune every style',
        short: 'Size, characters, fonts, colors, palettes, dither patterns, animation: all of it can change.',
        text: 'The Tune tab shows the settings of the style you picked. For text: 30 character sets or your own, five fonts, how letters are matched to the shapes in the picture, edge lines, key caps. For color: the picture’s own colors, one ink, a palette (39 of them, from Game Boy and PICO-8 to riso inks, plus every Hueloop palette, colors taken from your own picture, or a palette you build yourself) or a gradient. For dithering: 22 patterns, from Bayer and blue noise to Floyd–Steinberg and Atkinson. What shows behind the marks: paper, your picture dimmed or blurred, or nothing at all (a see-through PNG). Text, pixel and dot styles can move: shimmer, wave, rain, pulse, type on, sweep and breathe. Shuffle gives another take on the same style.',
        try: { type: 'link', href: '/edit?sample', label: 'Open Edit' },
      },
      {
        icon: 'aperture', tone: 'amber', title: 'Finish',
        short: '31 effects over any style, or on their own: bloom, scan lines, curved glass, grain, glitch.',
        text: 'The Finish tab goes over the picture last. Light: bloom, soft glow, sharpen, blur, dark corners. Screen: scan lines, curved glass, a color mask, dot grid, interlace, print dots, pixelate. Signal: color fringe, RGB split, glitch, jitter, a rolling band, flicker. Texture: grain, static, dust and scratches, a white border. Color: brightness, contrast, saturation, hue, tint, posterize, invert and mirror. They work without a style too.',
        try: { type: 'link', href: '/edit?sample', label: 'Open Edit' },
      },
      {
        icon: 'video', tone: 'mint', title: 'Videos, loops and real text',
        short: 'Style a whole video, export a photo as a moving loop, or copy ASCII art as text.',
        text: 'Every style works on a video, frame by frame, and exports as an MP4 with its sound. A photo with a moving style (Matrix rain, a shimmer, VHS wobble, rain on glass) can be exported as a loop: an MP4 of 3 to 20 seconds. Pictures export as PNG or JPG up to 4096 pixels with a style on. And a text style can be copied as real characters, or saved as a .txt file or a web page with its colors, to paste into a message or a README. All free; 76 of the styles and 24 of the presets need Pro to export, and you can try them as much as you like first.',
        try: { type: 'link', href: '/edit?sample', label: 'Open Edit' },
      },
    ],
  },
  {
    id: '2026-11-19-storm',
    date: '2026-11-19',
    title: 'Storm and Dune: weather and desert sand that move',
    summary: 'Two new styles. Storm: fourteen backgrounds of thunderclouds, lightning and rain, where every strike is a new bolt that grows, flickers and forks. And a new Dune style and twelve backgrounds made with it: soft swells of sand with fine wind lines, a dark dune under a pale sky, a red dune half in light and half in shade, dunes fading into mist, the sun going down between two dunes, wind ripples in gold sand. The wind shifts the sand and carries it across.',
    items: [
      {
        icon: 'sparkles', tone: 'blue', title: 'Storm',
        short: 'Fourteen backgrounds of thunderclouds, lightning and rain.',
        text: 'Thunderhead (dark clouds lit from inside by lightning), Gilded Strike (a white bolt through gold clouds on black), Storm Front (a dark cloud deck over a band of pale light on the horizon), Silver Lining (a moon behind black and silver clouds), Violet Storm (a bolt striking the horizon in the rain), Sunset Front (a dark deck over an orange horizon, with shafts of rain hanging from it), Eye of the Storm (clouds winding in a swirl round a bright eye), Supercell (a green storm sky), Anvil Crawler (lightning that crawls across the sky), Twister (a funnel hanging from the clouds, swaying), Strike, Crimson Sky, Storm Glass (a strike seen through fluted glass) and Downpour (heavy slanted rain). The lightning is alive: every strike is a new bolt in a new place that grows down from the cloud, flickers, and its forks come and go. Gilded Strike, Silver Lining, Violet Storm, Sunset Front, Eye of the Storm and Twister are Pro.',
        presets: ['storm-thunderhead', 'storm-gilded-strike', 'storm-front', 'storm-silver-lining', 'storm-violet', 'storm-sunset-front', 'storm-eye', 'storm-twister'],
        try: { type: 'filter', id: 'storm', label: 'See Storm' },
      },
      {
        icon: 'sliders', tone: 'blue', title: 'The Storm style',
        short: 'Make your own storm: move the moon, change the lightning, add rain or a twister.',
        text: 'Storm is a new style in Design, and everything in it can change. Pick a scene (clouds that fill the picture, or a cloud deck over a horizon), then set the clouds (their size, how dark and thick they are, how torn), the lightning (how brightly it lights the clouds, a bolt that strikes down or crawls across the sky, where it falls and how far it wanders, its forks, how jagged and how wide it is, how alive it is, how many times it strikes per loop and how long it stays lit), a moon behind the clouds (its size and its place across and down the picture), a swirl that winds the clouds round an eye, the light on the horizon, rain shafts, a twister and where it stands, and the rain (how heavy, how slanted, how long its streaks). First strike sets when in the loop the lightning falls, so a still image catches it. Ten color sets, from Night and Violet to Gold, Sunset and Crimson.',
        try: { type: 'preset', id: 'storm-thunderhead', label: 'Open Thunderhead' },
      },
      {
        icon: 'sun', tone: 'amber', title: 'Dune',
        short: 'Twelve backgrounds of desert sand, moving slowly under the wind.',
        text: 'Sand Sea (soft swells of sand from cream to deep brown, combed with fine wind lines), Ember Crest (a dark dune with a sharp crest against a pale sky, ripples down its slope and sand lifting off it), Red Dune (its crest winding down in an S, one side in the last light and the other in deep shade), Desert Dusk (a peach sky over a plum dune), Mist Valley (dunes one behind another, fading into mist), Dune Pass (the sun going down in the dip between two dunes), Sandstorm (the wind carrying sand across the dunes), Moon Dune (a silver crest under a deep blue night), Copper Dunes (a field of dunes, each with a side in the light and a side in the shade), Desert Sun (a huge pale sun sinking into the haze behind red dunes), Gold Ripples (wind ripples in gold sand, seen low and close, creeping with the wind) and Bone Dunes (a pale dune under a white sun). The dunes travel with the wind, the ripples creep and the sand flies, in a loop with no jump. Ember Crest, Red Dune, Mist Valley, Sandstorm and Moon Dune are Pro.',
        presets: ['dune-sand-sea', 'dune-ember-crest', 'dune-red', 'dune-desert-dusk', 'dune-pass', 'dune-copper', 'dune-sun', 'dune-gold-ripples'],
        try: { type: 'filter', id: 'dune', label: 'See Dune' },
      },
      {
        icon: 'sliders', tone: 'violet', title: 'The Dune style',
        short: 'Make your own desert: waves, a crest against the sky, layers in mist, or ripples close up.',
        text: 'Dune is a new style in Design. Pick a scene (Waves, Crest, Layers or Ripples), then set how many dunes there are and how far they wind, how sharp their crests are, the light and shade and where the light comes from, the fine wind lines, the haze, a sun behind the dunes (its size and place), and how much sand blows in the wind and which way. A crest can have a sharp spine winding down from its peak, or be a valley between two dunes; layers can have a lit side and a shaded side. In motion the sand breathes, the dunes travel, the ripples creep and the blowing sand flies, each as far as you like. Every color can change, and there are seven sets of colors to start from: Sahara, Ember, Rust, Dusk, Bone, Arrakis and Night.',
        try: { type: 'preset', id: 'dune-sand-sea', label: 'Open Sand Sea' },
      },
      {
        icon: 'sparkles', tone: 'mint', title: 'Shorter group names',
        short: 'GTA 6, Analog, Grunge, Paper and Earth: the groups are named in a word or two.',
        text: 'The preset groups have simpler names: GTA 6 style is now GTA 6, Analog textures is Analog, Grunge textures is Grunge, Paper textures is Paper and Earth backgrounds is Earth. Nothing else about them changed.',
      },
    ],
  },
  {
    id: '2026-11-18-fit',
    date: '2026-11-18',
    title: 'GTA 6 backgrounds, and stories that keep what matters',
    summary: 'Sixteen new backgrounds from a sunset coast after dark: palms in front of a huge low sun, pink clouds, a neon skyline, light trails and pool light. And on a story, titles, glass cards and round objects are no longer cut at the sides.',
    items: [
      {
        icon: 'sun', tone: 'pink', title: 'GTA 6',
        short: 'For your GTA 6 edits: hot pink sunsets, palm silhouettes, a neon skyline and pool light. Sixteen new backgrounds.',
        text: 'A coast city at sunset and after dark, in sixteen backgrounds: Ocean Drive (the sun going down behind a row of palms), Twin Palms (two leaning palms in front of a huge low sun), Palm Frame (palms around an empty sky, with room for a title), Sun on the Water, Pink Clouds, Neon Skyline and Bayfront (the city mirrored in the bay), Night Drive (light trails in pink, amber and teal), Heat Wave, Poolside (pool light through wavy glass), Deco Glass, Neon Flutes, Blinds at Dusk, Pink Stucco, Dotted Sun and Sliced Sunset. The palms are silhouettes that take any color (Customize › Palms), and every sky, sun and light can be recolored. They’re in their own GTA 6 style tab. Made by Hueloop: not affiliated with Rockstar Games.',
        presets: ['coast-twin-palms', 'coast-ocean-drive', 'coast-neon-skyline', 'coast-pink-clouds', 'coast-sun-on-water', 'coast-sliced-sunset', 'coast-blinds', 'coast-poolside'],
        try: { type: 'filter', id: 'coast', label: 'See GTA 6' },
      },
      {
        icon: 'phone', tone: 'violet', title: 'Stories keep what matters',
        short: 'On a tall canvas a title, a glass card or a round object is no longer cut at the sides.',
        text: 'Switch a background to Story or another tall size and it used to keep its height and lose its sides: an eclipse ran off the edges and a title was cut to its middle letters. Now the design zooms out just as far as its own content needs (a title, a glass card, a planet), and everything else fills the screen as before. Under Canvas › Tall canvas (Size on phones) you can pick Fit to see the whole wide design, or Fill for the old look. It’s the same drawing, scaled, so nothing gets slower.',
        try: { type: 'section', id: 'canvas', label: 'Open Canvas' },
      },
      {
        icon: 'sparkles', tone: 'amber', title: 'New icons in the phone menu',
        short: 'Studio, Layouts, Edit and Community each have their own glass icon.',
        text: 'Open the menu on a phone and the four apps now have icons of their own: a glowing orb for the Studio, stacked posts for Layouts, a photo with a slider for Edit, and avatars for Community.',
      },
      {
        icon: 'phone', tone: 'blue', title: 'The sizes you use most come first',
        short: 'Story / Reel / TikTok, Instagram post and Square now sit at the top of the size list.',
        text: 'The canvas size list used to start with seven desktop sizes, and the vertical ones were at the very bottom. It now opens with the most used: Full HD 16:9, Story / Reel / TikTok 9:16, Instagram post 4:5, Square 1:1, YouTube thumbnail, 4K and iPhone wallpaper. The other desktop, phone and work sizes follow.',
        try: { type: 'section', id: 'canvas', label: 'Open Canvas' },
      },
    ],
  },
  {
    id: '2026-11-17-holiday',
    date: '2026-11-17',
    title: 'Holiday glow: a limited holiday drop',
    summary: 'Sixteen new holiday backgrounds in Hueloop’s own styles, here until January 6: fairy lights through glass, velvet pine, mulled wine, champagne bokeh, a dotted bauble, candlelight, sparklers and snow behind glass.',
    items: [
      {
        icon: 'sparkles', tone: 'amber', title: 'Holiday glow',
        short: 'Christmas and New Year backgrounds without the clip art, for a limited time.',
        text: 'The holidays brought in through color and light, in the styles you already use: Window Lights (fairy lights through ribbed glass), Velvet Pine and Mulled Wine (velvet flames in evergreen and burgundy with gold), Silver Tinsel, Ruby Glass, Frosted Window (snow behind frosted glass), Champagne Bokeh, Pine Lights, Dither Bauble and Snow Globe (an ornament made of dots), Candlelight, Polar Aurora, Silver Sparkler, Golden Candles, Gold Firework and Gold Stardust. They’re in their own Holiday glow tab, with Holiday Lights and Gold Sparkler, until January 6; then they leave the preset lists (anything you made with them keeps working). Change every color in Customize, like any preset.',
        presets: ['hol-window-lights', 'hol-velvet-pine', 'hol-mulled-wine', 'hol-dither-bauble', 'hol-champagne', 'hol-candlelight', 'hol-polar-aurora', 'hol-firework'],
        try: { type: 'filter', id: 'holiday', label: 'See Holiday glow' },
      },
      {
        icon: 'sparkles', tone: 'amber', title: 'Black Friday: 30% off Pro',
        short: 'Pro is 30% off with a code you copy and enter at checkout, and the sale shows every time you open the page.',
        text: 'While the sale is on, the home page opens in its colors with a countdown, both plans with their sale prices, the code to copy, six of the best Pro looks and what Pro gives next to what Free gives. Copy the code and enter it at checkout yourself; it isn’t added for you. Everyone sees the sale, members too. It used to stay hidden when you opened the page again within a few minutes; it now shows every time.',
      },
      {
        icon: 'phone', tone: 'blue', title: 'The home page fits small phones',
        short: 'The words at the top no longer run off the right edge of a phone.',
        text: 'On a phone about 390 pixels wide, the line under the headline ran a little past the right edge and lost its last letters, because the top of the page took the width of its widest part. It now keeps to the screen, and the Layouts, Edit photos and Community buttons under it share the width on the narrowest phones.',
      },
    ],
  },
  {
    id: '2026-11-16-all',
    date: '2026-11-16',
    title: 'Community presets, and a quicker start',
    summary: 'Publish your designs as presets for everyone, with your name, picture, bio and links, and open what others made. Plus: the Studio, Layouts and the photo editor show the Hueloop name while they load, and the home page shows up sooner on phones.',
    items: [
      {
        icon: 'people', tone: 'violet', title: 'Community presets',
        short: 'Presets made and published by people using Hueloop. Open one, make it yours, or publish your own.',
        text: 'The new Community button in the Studio’s side rail shows presets other people made and published: what’s trending, the newest and the most loved, by collection, and searchable. Open one and it goes on the canvas as its maker made it, with a bar under it saying who made it: their picture, name, bio and links, a heart to like it, and their page. Everything is also on hueloop.app/community, where every creator has a page of their own (hueloop.app/community/@yourname).',
      },
      {
        icon: 'user', tone: 'mint', title: 'Your profile, in the Account menu',
        short: 'Set your name, picture, bio and links once (Account › Your profile); publishing uses them.',
        text: 'Your creator profile now lives in the Account menu (Account › Your profile, or Your profile in the ⋯ menu on a phone), so you set it up once and change it any time, not in the middle of publishing. It starts with a name and a handle taken from your email, and only those two are needed; add a picture, a line about you and your links when you like. Your picture and name then show on the Account button and in its menu, and Publish goes straight to naming your preset.',
      },
      {
        icon: 'upload', tone: 'pink', title: 'Publish your own',
        short: 'Press Publish in the Community panel: your design becomes a preset everyone can use, with your name on it.',
        text: 'Made something you love? Open the Community panel and press Publish. The first time, you set up your creator profile: a picture, your name, an @handle, a line or two about you, and where people can follow you (Instagram, TikTok, YouTube, X, Behance, Dribbble or your website). Then give it a name and a collection, and it’s live, with a picture made from your design. Free with any account. You can edit your profile and delete your presets at any time, and see how many people liked and used them.',
      },
      {
        icon: 'key', tone: 'blue', title: 'Your Pro purchase, kept safe with Hueloop',
        short: 'Pro purchases are now kept in Hueloop’s own records, so Lifetime Pro keeps working whatever happens to the payment provider.',
        text: 'Lemon Squeezy, which sells Hueloop Pro for us, is closing in 2027 and moving to Stripe. So every Pro purchase is now also kept in Hueloop’s own records, and your Pro is checked against them first. A Lifetime license is confirmed from them straight away, and will keep working after the change, on every device you sign in on. Nothing changes for you: your key, your account and your plan stay as they are.',
      },
      {
        icon: 'phone', tone: 'pink', title: 'The home page shows up sooner on phones',
        short: 'The headline and the Start creating button no longer wait for everything else to load.',
        text: 'On a slow phone or connection the home page showed its menu and a background, and nothing else, for six or seven seconds: the headline and the buttons waited until every script had loaded and the first animated frame was drawn. They now come in by themselves a moment after the page appears (about three seconds on the same slow phone), and the animated backgrounds further down start only after the top of the page is moving.',
      },
      {
        icon: 'bolt', tone: 'amber', title: 'No more black page while it loads',
        short: 'On a slow phone or connection you now see the Hueloop name and a moving line while the app starts.',
        text: 'Opening the Studio, Layouts or the photo editor on a slow phone or connection used to show a black page for a few seconds, with nothing to say it was coming. Now the Hueloop name and a small moving line show while the app starts, and the app fades in when it is ready. It is put on screen before the heavy part of starting begins, so a slower phone shows it within about a second.',
      },
      {
        icon: 'gauge', tone: 'violet', title: 'Smoother right after opening',
        short: 'The small pictures (color variations, template previews) now wait until your preview is on screen.',
        text: 'Right after opening, the small pictures in the panels (color variations in the Studio, template previews and the other pages in Layouts) were being drawn at the same moment as your main preview, and the page could freeze for a few seconds on a slower computer or phone. They now wait until the preview is on screen and the graphics card has finished it, then fill in one by one.',
      },
      {
        icon: 'sliders', tone: 'mint', title: 'Sliders respond faster in the Studio',
        short: 'Every change to a design now costs the page about a quarter of the work it did.',
        text: 'Dragging a slider, picking a color or moving a point in the Studio made the page measure its whole layout again, three times for every change (for the timeline’s ruler, the curve editor and the curve overlay, even when none of them had changed). With the Studio’s many controls that was most of the cost of a change, and on a phone it made sliders feel sticky. Each change now takes about a quarter of the time, so the preview follows your finger more closely.',
      },
      {
        icon: 'phone', tone: 'teal', title: 'Fits the smallest phones',
        short: 'On 320-pixel-wide phones the home menu button and the background pages’ picture no longer stick out.',
        text: 'Every page was checked on small phones. At 360 pixels wide everything fit already. On the smallest ones (320 pixels, like the first iPhone SE) the home page’s menu button was pushed half out of the bar, and on a background’s page the picture ran past the right edge. Both fit now.',
      },
      {
        icon: 'check', tone: 'green', title: 'A clear message when a browser can’t run it',
        short: 'A browser without WebGL 2 now shows why the Studio can’t start, not a black page.',
        text: 'In a browser that can’t run the renderer (WebGL 2 turned off, or a very old browser), the Studio stayed black: the message explaining what to do was written but never shown. It shows now, as it already did in Layouts.',
      },
    ],
  },
  {
    id: '2026-11-13-all',
    date: '2026-11-13',
    title: 'More room for presets in After Effects and Premiere Pro',
    summary: 'In a narrow panel a bar between the preview and the presets now lets you drag the presets bigger, or click to switch.',
    items: [
      {
        icon: 'layout', tone: 'violet', title: 'Drag the presets bigger',
        short: 'A bar between the preview and the presets: drag it up for more presets, or click it to switch.',
        text: 'In After Effects and Premiere Pro, when the panel is narrow, there is now a bar between the preview and the presets (the small handle just above the Presets tab). Drag it up and the presets get the room: the preview shrinks first, then the settings above scroll, and the Add button stays in reach at the bottom. Drag it down to give the room back. Or just click it: one click makes the presets big, another puts everything back. The panel remembers where you left it. With the keyboard: focus the bar and use the up and down arrows, or Enter to switch. (In a wide panel the presets are already beside the preview, so the bar doesn\'t show there.)',
      },
    ],
  },
  {
    id: '2026-11-12-all',
    date: '2026-11-12',
    title: 'Velvet flames, new fluted glass and Ambience',
    summary: 'A new group, Velvet flames: 13 soft flames, smoke and liquid light under film grain, in a new Soft flame style. Seven new Fluted glass presets: veils, peaks and spires. And three new Ambience presets.',
    items: [
      {
        icon: 'sparkles', tone: 'violet', title: 'Velvet flames: 13 new presets',
        short: 'Soft flames, smoke and liquid light under film grain: a pink flame on indigo, teal marbling, a cream wave, red tongues under a pale sky.',
        text: 'A new group, Velvet flames, made after your references of grainy, blurred flames and liquid gradients: Orchid Flame (pink on indigo), Opal Smoke (pastel smoke on black), Ember Signal (red and periwinkle), Solar Tongues (red tongues under a cream sky), Tidal Marble (cream ribbons folding through teal), Moon Wave (one pale wave of light), Indigo Drift, Blue Limb (the lit edge of a planet), Rust Tulip, Emerald Plume, Gilded Ribbons, Rose Wave and Cobalt Tongues. They use a new style, Soft flame (Design › Mode): one soft shape of light (a plume, ribbons, a wave, a bloom or tongues) melted into smoke by a slow flowing warp. It is drawn soft, with no blur to wait for, so it plays smoothly even on a slow computer. In Customize: every color from the ground to the core, the shape, its size, width and reach, softness, how small the core is, turbulence, the wisps, color drift, lean, grain, and in motion how far the smoke flows and sways. Each loops seamlessly.',
        presets: ['flame-orchid', 'flame-teal-marble', 'flame-solar-tongues', 'flame-moon-wave', 'flame-blue-limb', 'flame-opal-smoke'],
      },
      {
        icon: 'layers', tone: 'rose', title: 'Fluted glass: 7 new presets',
        short: 'Fine ribs fading into a smooth grainy middle, a peak of light behind the glass, a pink pane, and reeds that pull the light into tall spires.',
        text: 'Seven new presets in Fluted glass, made after your references. Crimson Veil and Solar Veil: fine ribs in red or amber that fade into a smooth, grainy band down the middle (in Customize: where the band is, how wide and how soft). Blue Peak and Aurora Peak: bands of color rising to a peak behind the glass, black at the top, a pale light in the middle. Pink Pane: hot pink, rose and cream behind slanted ribs. Periwinkle Spires and Mint Spires: wide reeds with a new setting, Spires, that draws every soft edge behind the glass into tall thin spikes of light at the seams (also in Design › Glass for reeded glass). The light behind the glass sways slowly, so the bands roll through the ribs; change every color, the number of ribs and how much they stretch the light.',
        presets: ['fluted-crimson-veil', 'fluted-blue-peak', 'fluted-periwinkle', 'fluted-pink-pane', 'fluted-aurora-peak', 'fluted-mint-spires'],
      },
      {
        icon: 'sun', tone: 'amber', title: 'Ambience: 3 new presets',
        short: 'Burnt Glow, Peach Lantern and Crimson Spray: soft glows under grain, and red sprayed onto white.',
        text: 'Three new presets in Ambience, made after your references. Burnt Glow: a burnt orange glow between pale light and a dark corner. Peach Lantern: a warm peach light on grey, with a pale band across it. Both are soft spots of color under film grain with no blur to wait for, so they play smoothly; change every color, the softness, the grain and how far the spots wander. Crimson Spray: crimson sprayed in from the corners onto white paper, dissolving in fine specks. It uses a new Spray setting of the Soft flame style (Design › Mode), which turns any soft flame into specks.',
        presets: ['amb-burnt-glow', 'amb-peach-lantern', 'amb-crimson-spray'],
      },
    ],
  },
  {
    id: '2026-11-08-all',
    date: '2026-11-08',
    title: 'Flower blur, Line fields, colors from one color, and tidier presets',
    summary: 'Two new styles (Flower blur and Line field, 18 presets), light leaks in Cosmic glow, looks built from one color of yours, presets sorted into tidier categories, and in After Effects and Premiere Pro a background just where you want it.',
    items: [
      {
        icon: 'sparkles', tone: 'rose', title: 'Flower blur: 8 new presets',
        short: 'Real-looking photos of flowers shot while the camera moved, brought to life: cosmos, dahlias, daisies and more, in any color you pick.',
        text: 'Flower blur: 8 presets made from real-looking photographs of flowers shot with intentional camera movement (cosmos, dahlias, daisies, marigolds and peonies, in pink, peach, red, lilac, white, magenta, gold and blush), brought to life by Hueloop: the camera’s motion blur swells and eases and the picture breathes and sways, all looping seamlessly. In Customize pick any color for the flowers and for the background (or the meadow, or the white flowers) and the photo takes it, keeping its light and its petals; the color variations, palettes and colors from one color recolor them too. Change the camera movement (a spin, a sweep or a zoom), the soft focus, the zoom, brightness, saturation and warmth, the glow (and how much of the picture glows), grain and vignette. They’re free, like every Hueloop preset that isn’t marked Pro.',
        presets: ['blooms-cosmos-blur', 'blooms-peach-dahlia', 'blooms-magenta-night', 'blooms-golden-field', 'blooms-daisy-sweep', 'blooms-red-swirl'],
      },
      {
        icon: 'curve', tone: 'violet', title: 'Line fields: 10 new presets',
        short: 'Fine strokes along waves, swirls, flows and bursts, bright where the light is: minimal line art that moves.',
        text: 'A new style, Line field (Design › Mode): a fine grid of short strokes, each one turned along a flowing field and lit by a soft light, so the strokes draw the light’s shape and the grid gives a soft moiré. Pick the field (Waves, Swirl, Flow or Burst), the spacing, the strokes’ length and weight, the light’s bands, bend, width and contrast, and four colors: the ground and the strokes from dim to bright. The grid is locked to the pixels and scales with the size, so 4K looks the same as 1080p; the light rolls along the strokes as it loops. 10 presets, from Silver Wave and Mono Swirl to Ink Lines on paper.',
        presets: ['lines-silver-wave', 'lines-mono-swirl', 'lines-violet-waves', 'lines-copper-swirl', 'lines-paper-wave', 'lines-ember-burst'],
      },
      {
        icon: 'sun', tone: 'amber', title: 'Light leaks and molten glows',
        short: 'Halo Leak and Violet Leak: a soft arc of light on black. Molten Glow and Molten Gold: a hot glow over a black wave.',
        text: 'Four new presets in Cosmic glow. Halo Leak is a soft, grainy arc of light on black, orange fading to a pale grey, like a light leak on film; Violet Leak is the same in violet and pink. Molten Glow is a hot white-to-orange glow pouring down over a black wave, with a red rim where they meet; Molten Gold is the same in gold and cream. Each one sways gently as it loops, and every color can change in Customize (the leak, its hot spot and far end, the dark; the hot core, the glow, the rim light and the black).',
        presets: ['cosmic-halo-leak', 'cosmic-molten-glow', 'cosmic-violet-leak', 'cosmic-molten-gold'],
      },
      {
        icon: 'palette', tone: 'violet', title: 'Pick a color, get looks for this background',
        short: 'One color in, eight cinematic looks out: Tonal, Cinematic, Glow, Split tone, Neon night, Pastel, Golden or Silver, Muted film.',
        text: 'Pick one color (pink, say) and Hueloop builds cinematic looks around it for the background you’re on: Tonal, Cinematic (the opposite color in the shadows, like teal under orange), Glow, Split tone, Neon night, Pastel, Golden (Silver for a warm color) and Muted film. It reads the background first: your color goes where its main color is, so it’s the color you see, and the design keeps its lights and darks. Each look shows as a small picture of your background in it; click one to use it, Ctrl+Z to undo. In the studio it’s under Customize (From your color) and Design › Colors; in the After Effects and Premiere Pro panels, under Customize › Color and as Your color in the Colors tab.',
        try: { type: 'section', id: 'colors', label: 'Try it' },
      },
      {
        icon: 'grid', tone: 'teal', title: 'Tidier categories: Horizons, Rings & eclipses',
        short: 'Aura is soft glows only; horizon gradients and rings of light have categories of their own.',
        text: 'The older presets are sorted so each category shows what its name says. Aura now holds only soft aura glows; the sunrise and horizon gradients that were in it have a category of their own, Horizons, and the rings, arcs and eclipses spread over Aura, Sun & space, Light and Chromatic are together in Rings & eclipses. Light & chrome is beams, strands and prisms; Chromatic is rainbow light; Neon, Sparkle, Dots and Thermal & warp lost the presets that didn’t fit. Nothing was removed and every preset keeps its link.',
        presets: ['aura-cotton-candy', 'aura-sunrise', 'aura-golden-hour', 'aura-phantom-arc', 'ring-of-fire', 'prism-ring'],
      },
      {
        icon: 'film', tone: 'violet', title: 'Over the selected clip, In to Out, or from the playhead',
        short: 'Select a clip and Add: the background goes above it, for exactly its length. Or In to Out, or from the playhead.',
        text: 'In Premiere Pro and After Effects, the panel’s Length now picks itself from what you’ve done in the timeline: select a clip (or a layer) and the background goes right above it, for exactly that clip’s length; mark In and Out (I and O in Premiere Pro, the work area in After Effects) and it fills just that stretch; with neither, the whole sequence or comp, as before. There’s also From the playhead: it starts where the playhead is and runs to the end of the clip under it. You can always pick another in the Length menu, or type a start and a length. In After Effects the loop starts from its first frame where the layer begins, so it stays seamless.',
        try: { type: 'link', href: '/plugins', label: 'Get the panel' },
      },
      {
        icon: 'layers', tone: 'teal', title: 'On top of your clips, never under them',
        short: 'In Premiere Pro the background goes on the first free track above your clips, not on an empty one under them.',
        text: 'In Premiere Pro the panel now puts the background on the first free track above every track with clips where it goes, so it shows: with a clip on V2 and V1 empty, it goes on V3, not on V1 where the clip would hide it. You can still pick any empty track, or a new one on top. Claude does the same.',
        try: { type: 'link', href: '/plugins', label: 'Get the panel' },
      },
      {
        icon: 'sparkles', tone: 'violet', title: 'Claude works in the app you’re in',
        short: 'With After Effects and Premiere Pro both open, Claude uses the one you worked in last.',
        text: 'With the Hueloop panel open in both After Effects and Premiere Pro, Claude no longer tries After Effects while you’re editing in Premiere Pro (or asks which): the panel tells it which app you worked in last, and it puts the background there, unless you name the other. Get the latest Claude connector from the Plugins page for this.',
        try: { type: 'link', href: '/plugins', label: 'Get the connector' },
      },
    ],
  },
  {
    id: '2026-11-05',
    date: '2026-11-05',
    title: 'Live wallpapers on a Mac',
    summary: 'Live wallpaper now gives you a link to paste into Plash, the free Mac app that puts a web page behind your desktop, so your background can move on a Mac too.',
    items: [
      {
        icon: 'globe', tone: 'violet', title: 'Live wallpapers on a Mac',
        short: 'Get link, then paste it into Plash (free): your background moves behind your desktop.',
        text: 'A Mac can only use a picture as its wallpaper by itself, and the free app that can show a live one, Plash, takes a web address rather than a file, so the .html file couldn’t be used there. Export › Live wallpaper now has Get link: it puts your live wallpaper online at a short address (hueloop.app/live/…) and copies it. On a Mac, get Plash from the Mac App Store, choose Add Website in its menu and paste the link. The link also works in Lively Wallpaper on Windows, in OBS and as an <iframe> on a website. It plays just your background, full screen, and the same design always gets the same link. Part of Pro, like the live wallpaper file.',
        try: { type: 'export', tab: 'wallpaper', label: 'Get a link' },
      },
    ],
  },
  {
    id: '2026-11-03',
    date: '2026-11-03',
    title: 'Short share links, and a smoother studio: style presets and the slowest presets sped up',
    summary: 'Copy share link now gives a short link, like hueloop.app/d/AbC12xY, instead of one thousands of characters long. And presets in a style (Watercolor, Paper, Analog, Grunge, Relief, Dither dots and more) play much more smoothly, as do the slowest presets we found by timing all 618.',
    items: [
      {
        icon: 'gauge', tone: 'mint', title: 'Style presets play smoothly',
        short: 'Watercolor, Paper, Analog, Grunge, Relief, Sky, Dither dots and the other styles draw up to several times faster.',
        text: 'Presets in a style (Watercolor like Garden Wash, Paper, Paper sheet, Analog, Grunge, Relief, Ocean, Sky, Aurora, Mist, Silk, Folds, Dither dots…) were drawn with the code of every style at once, and a graphics chip budgets for the heaviest code in a shader even where it never runs. Now each style is drawn with only its own: in our tests the same frames came out 5 to 14 times faster, so they play smoothly on more laptops and PCs, and look exactly the same.',
      },
      {
        icon: 'gauge', tone: 'violet', title: 'Every preset checked for lag',
        short: 'We timed all 618 presets and sped up the slowest: blurred designs, light lines and watercolor flowers.',
        text: 'We timed every one of the 618 presets and went after the slowest. Blurred designs (about 250 of them, like the Aura, Long exposure and Cosmic presets) are now drawn smaller before the blur, since the blur smooths that detail away anyway: the picture is the same, with a fraction of the work. Light lines (Light Prism, Rainbow Flame, Blue Crossing, the Cosmic arcs) skip the parts that are turned off and do much less math for the rest, and watercolor flowers (Baby\'s Breath, Watercolor Canopy, Dew Bokeh) no longer paint washes that are too far away to reach a pixel. These came out up to twice as fast in our tests, and look exactly the same. The preview also adjusts its resolution sooner on a slower computer, and keeps it from one preset to the next instead of stuttering again on every preset.',
        presets: ['light-prism', 'babys-breath', 'cosmic-solar-flare', 'lx-city-pan'],
      },
      {
        icon: 'share', tone: 'blue', title: 'Short share links',
        short: 'hueloop.app/d/AbC12xY instead of a link thousands of characters long.',
        text: 'Copy share link (Export › Project) now copies a short link, like hueloop.app/d/AbC12xY: easy to paste in a message, a caption or a bio. It opens the design in the studio as an editable copy, as before. The same design always gets the same link. Old long links keep working.',
      },
    ],
  },
  {
    id: '2026-11-02',
    date: '2026-11-02',
    title: 'Dither dots, and Hueloop on your phone: wallpapers, story videos and a quicker start',
    summary: 'A new style, Dither dots, with 10 presets: soft light read through a screen of square dots. And on phones: a new Wallpapers page, a Wallpaper and a Story video button on every background on a phone, the studio opening upright with a picture right away, and a shorter home page on phones.',
    items: [
      {
        icon: 'grain', tone: 'amber', title: 'Dither dots: 10 new presets',
        short: 'Soft light through a fine screen of square dots: copper ribbons, cream glows, waves, ripples and orbs.',
        text: 'A new style, Dither dots (Design › Mode): a soft light read through a screen of square dots, like ordered dithering in print, dense where the light is bright, a checker in the middle, a sprinkle where it fades. The dots are locked to the pixels (3 px at 1080p, 6 px at 4K, so it looks the same at any size) and only the light moves: it drifts and breathes over the loop, and pulses can ripple through it. Pick the light (a ribbon over a dome, glows, waves, ripples or an orb), the dot size, a fine or coarse screen, and four colors: the ground and the dots from shadow to highlight. 10 presets, from Copper Dots and Cream Dots to Ember Orb and Ink Ripples.',
        presets: ['dither-copper-dots', 'dither-cream-dots', 'dither-ember-orb', 'dither-ink-ripples', 'dither-lilac-ribbon', 'dither-mono-glow'],
      },
      {
        icon: 'phone', tone: 'violet', title: 'Wallpapers for your phone',
        short: 'A Wallpapers page, and on every background page on a phone: Wallpaper or Story video.',
        text: 'The new Wallpapers page shows a background moving behind a phone’s lock screen; pick one and get it as a wallpaper (an image at your phone’s size) or a story video (a 9:16 loop). On a phone, every background page now has the same two buttons first. Each opens the studio at the right size with Export ready.',
        presets: ['analog-pink-toner', 'lx-neon-rain', 'paper-lavender-dream', 'grunge-sunset-spray'],
      },
      {
        icon: 'swipe', tone: 'pink', title: 'A quicker studio on phones',
        short: 'Opens upright (9:16) with a picture of the background at once, and one card at a time.',
        text: 'On a phone, the studio now opens on a 9:16 canvas that fills the screen, shows a picture of the background the moment it opens while the editor gets ready, and never puts the "Get the app" banner and the tour card on screen together (the banner now waits for a second visit, not the next page).',
      },
      {
        icon: 'layout', tone: 'mint', title: 'A shorter home page on phones',
        short: 'Backgrounds to tap right under the top, four features with Show all, and less to scroll.',
        text: 'On a phone, the home page now has backgrounds to tap right under the top (each opens in the studio), Wallpapers for your phone next to Start creating, four features with Show all features, the people it’s for in a row to swipe, and the news and the plugins left to the computer: about 40% less to scroll.',
      },
    ],
  },
  {
    id: '2026-10-30',
    date: '2026-10-30',
    title: 'The After Effects and Premiere Pro panel: your own sizes, quicker sends, steady scrolling',
    summary: 'Pick the size a background renders at, or type your own, also for a new comp or sequence. A design sent from the Studio arrives in a second or two, and the Studio’s button names Premiere Pro too. Scrolling in Premiere Pro’s panel no longer gets stuck, and the site and panel show the apps’ own icons.',
    items: [
      {
        icon: 'ratio', tone: 'violet', title: 'Your own sizes',
        short: 'Render at full, ¾ or half size, or at a width × height you type; and new comps and sequences of any size.',
        text: 'In the After Effects and Premiere Pro panel, Renders now has a size: Full size (the comp’s or sequence’s own), ¾, Half (faster), or Custom, a width × height you type; the app scales it to fill. And a new comp or sequence can be any size: pick Custom size and type it. The panel remembers your choices.',
      },
      {
        icon: 'send', tone: 'mint', title: 'Quicker sends from the Studio',
        short: 'A design sent from the Studio opens in the panel in a second or two, and the button names the right app.',
        text: 'Send from the Studio now reaches the panel in a second or two: the panel checks every 2 seconds while you’re working, and at once when you come back to it. Once you’ve opened the Studio from both apps, its button reads Send to Pr / Ae (the same send reaches either), instead of only After Effects.',
      },
      {
        icon: 'swipe', tone: 'pink', title: 'Steady scrolling in Premiere Pro',
        short: 'The preset list keeps scrolling after you visit the Colors tab or add a background.',
        text: 'In Premiere Pro’s panel the preset list could stop scrolling with the wheel, after the Colors tab or after adding a background, until you dragged the scrollbar. Now the panel watches each list on its own and never stops helping for good, and its smooth scrolling keeps going even while Premiere Pro is busy.',
      },
      {
        icon: 'brand', tone: 'blue', title: 'The apps’ own icons',
        short: 'The Plugins page, the home page and the panel show the After Effects and Premiere Pro icons.',
        text: 'The Plugins page now shows the After Effects and Premiere Pro icons beside each download, the home page’s plugins card shows Premiere Pro, After Effects, Figma and Canva (Premiere Pro is out now, Canva is next), and the panel shows the icon of the app it’s in beside its name.',
      },
      {
        icon: 'phone', tone: 'violet', title: 'On your phone? Send yourself the link',
        short: 'The Plugins page tells you on a phone that the plugins install on a computer, and sends you the link.',
        text: 'Opening the Plugins page on a phone, you now see that the plugins install on your Mac or Windows computer, with Send me the link (your phone’s share sheet, or an email) and Copy link, so you can open it there. The button in the page’s top bar now leads to the downloads (Download free; Get it free on a phone) instead of the Studio.',
      },
    ],
  },
  {
    id: '2026-10-29',
    date: '2026-10-29',
    title: 'Pro picks in every collection, and the panel: color variations, newest first, smooth scrolling',
    summary: 'Every collection now has Pro picks, and members no longer see the PRO badges. In the panel for After Effects and Premiere Pro, Customize › Color has the preset’s color variations, the presets open on the newest, and the list scrolls smoothly with the mouse wheel however many presets you go through.',
    items: [
      {
        icon: 'sparkles', tone: 'pink', title: 'Pro picks in every collection',
        short: '80 more Pro presets, from Analog and Paper to Ambience, Café and Sun & space.',
        text: 'Each collection now has a few Pro picks, 133 Pro presets in all: among them Blue Smoke, Photocopy and Blue Scan in Analog, Navy Fold, Rose Portal and Midnight Ridge, Moon Tide and Dusk Drive, Violet Halo and Orchid Glass, Event Horizon and Stellar Arc, Black Silk and Graphite Glow, Red Dahlia, White Surf, Espresso, Horizon Burn, Silver Edge and Aurora Night. You can still open, change and try every one of them free (free exports carry the small Hueloop mark). And with Pro, the PRO badges are gone: members see the presets without them, in the studio, the panels and on the site.',
        presets: ['analog-blue-smoke', 'paper-rose-portal', 'fluted-violet-halo', 'cosmic-stellar-arc', 'black-silk', 'red-dahlia', 'friday', 'aurora-night'],
      },
      {
        icon: 'swipe', tone: 'violet', title: 'Smooth scrolling in Premiere Pro’s panel',
        short: 'The panel scrolls at once and glides, and the row of categories scrolls under the wheel, with arrows.',
        text: 'In Premiere Pro, the panel scrolled late and in jumps. Now, once it sees that Premiere Pro’s browser doesn’t scroll by itself, the panel scrolls each turn of the wheel at once, gliding smoothly. Whatever is under the pointer scrolls: over the row of categories (All, New, Analog textures…), the wheel moves it sideways, and arrows at its ends move it a page at a time. And the preset list comes in batches as you scroll down, so there is less to draw.',
      },
      {
        icon: 'download', tone: 'mint', title: 'The free plan: 3 exports a day',
        short: 'Free accounts get 3 exports a day and 15 a month; Pro stays unlimited.',
        text: 'A free account now gets 3 exports a day and 15 a month, in the studio and in the After Effects, Premiere Pro, Figma and Canva apps (Layouts keeps its own 2 a day). Designing, every preset and every setting stay free, and Pro stays unlimited.',
      },
      {
        icon: 'palette', tone: 'violet', title: 'See the colors in the panel',
        short: 'The Colors tab shows each color story’s colors as on the website, and Customize › Color has the color variations.',
        text: 'In the After Effects and Premiere Pro panel, the Colors tab now shows each color story (Teal & Orange, Neon Noir, Golden Hour…) as on the website: a card with a smooth strip of its colors, the one in use marked, drawn in a way Premiere Pro’s panel shows too; before, it showed only the names. And Customize › Color starts with the preset’s color variations, as in the Studio: the same background in ocean, violet, rose, ember, gold, forest or mono colors, with a little picture of each. One click recolors it; Ctrl+Z goes back.',
      },
      {
        icon: 'grid', tone: 'mint', title: 'Newest presets first',
        short: 'The panel’s presets open on the newest ones, then the rest.',
        text: 'The panel’s preset list (and each category in it) now starts with the newest presets, newest at the front, so the latest textures are the first thing you see, and goes on to the rest below.',
      },
      {
        icon: 'swipe', tone: 'pink', title: 'Smooth scrolling in the panel',
        short: 'The mouse wheel keeps scrolling after you go through a lot of presets.',
        text: 'After going through a lot of presets, especially heavy ones like the Analog textures, the panel could get too busy drawing to scroll, so the mouse wheel stopped working and only dragging the scrollbar did. Now the preview holds still while you scroll, draws fewer and smaller frames when your computer is slow at drawing it, and draws a still image only once; pictures never wait on the graphics card; and where Premiere Pro’s browser gets the wheel but doesn’t scroll, the panel scrolls the list itself.',
      },
    ],
  },
  {
    id: '2026-10-28',
    date: '2026-10-28',
    title: 'Share access with your editor, Remix everywhere, and Send to After Effects or Premiere',
    summary: 'Share access lets your video editor use your account on their computer with a link, no email needed. Remix now works on every preset and always gives a clearly new version. A design sent from the Studio now opens in the After Effects or Premiere Pro panel, as a still image or a loop.',
    items: [
      {
        icon: 'key', tone: 'violet', title: 'Share access with your editor',
        short: 'A link that lets your editor or a teammate use your account, Pro included, on their computer.',
        text: 'In the account menu, Share access makes a link for someone else, like the editor who puts the backgrounds into your videos: they open it (or paste it into Sign in, “Use it”, on the site or in the After Effects and Premiere Pro panels) and they’re in your account, with your Pro, saved designs and brand kit, without your email or a code. Choose how long it works (7 days to a year), see when each link was last used, and take one back at any time: it stops working and signs them out everywhere. Someone using a link can’t change your membership or make links of their own.',
      },
      {
        icon: 'dice', tone: 'violet', title: 'Remix on every preset',
        short: 'Remix works on all 608 presets, and every click looks clearly different.',
        text: 'Remix (under the color variations in Customize) didn’t do anything on 47 presets, among them every Long exposure one, the Ambience ones and the grids: now it works on all of them, moving sliders that change several settings together as one. Every remix now changes the colors too, so it never looks like nothing happened, and black, grey and white designs take on a tint of color instead of staying the same.',
      },
      {
        icon: 'send', tone: 'mint', title: 'Send to After Effects or Premiere Pro works',
        short: 'A design sent from the Studio now opens in the panel, as a still or a loop.',
        text: 'Open the Studio from the panel’s Studio button, change the design, and press Send in the top bar: it now opens in the panel within seconds (before, the panel’s built-in browser couldn’t unpack it, so nothing happened). A design set to a still in the Studio goes in as a still image, one in motion as a video loop. And with Still image chosen, the panel’s preview holds still on the frame that goes in.',
      },
    ],
  },
  {
    id: '2026-10-27-analog',
    date: '2026-10-27',
    title: 'Analog: cyanotype, film, photocopy and paint',
    summary: 'A new Analog style and sixteen Analog textures, each made to match a reference: cyanotype blues on canvas, smoke, burnt and scratched film, tape on a scanner\u2019s glass, a scanner\u2019s light, motion-blurred photocopies, squeegee paintings and sprayed paint, from the colors you pick. And two more Grunge textures: Acid Denim and Patina Wall.',
    items: [
      {
        icon: 'sparkles', tone: 'violet', title: 'Analog',
        short: 'Sixteen photographic and print textures: cyanotype, smoke, film, scanner glass, photocopy, squeegee paint and spray.',
        text: 'Cyanotype and Rose Print (an airbrushed cyanotype on canvas, in bands of deep blue, or rose, with sprayed edges and the weave showing); Blue Smoke (grainy smoke rising into a dark slate sky); Teal Film and Amber Leak (burnt film, lit like a camera sees it: a hole melting through with bubbled edges and light flaring out of it, a soft bloom of light from the edge and an uneven strip of light down the other side, overexposing from red through orange and yellow to white); Black Film (long scratches, a haze and a scuffed edge); Scanner Glass (pieces of clear tape on dusty glass); Blue Scan (a scanner\u2019s light spilling in, with a flare and long lines); Photocopy and Pink Toner (a motion-blurred photocopy in grain, or toner); Red Smear and Glitch Smear (paint dragged with a squeegee in straight-edged bands, or smeared with a splatter of specks); Ink Roll (a speckled rolled-ink print); Magenta Spray (sprayed paint meeting navy along a rough diagonal); and Gold Stroke and Chalk Stroke (one dry brush stroke). In motion they drift slowly, film grain boils, leaks flicker and a scanner light passes, as seamless loops. Plus two Grunge textures: Acid Denim (bleached denim with its twill) and Patina Wall.',
        presets: ['analog-cyanotype', 'analog-teal-film', 'analog-red-smear', 'analog-magenta-stroke', 'analog-blue-smoke', 'analog-scanner-glass', 'analog-black-film', 'analog-glitch-smear'],
        try: { type: 'filter', id: 'analog', label: 'See Analog' },
      },
      {
        icon: 'grid', tone: 'pink', title: 'On your phone, the newest first',
        short: 'On a phone, the presets open on New, newest first, and the studio starts on the newest one.',
        text: 'On a phone, the preset lists in the studio and on the home page open on New, with the newest at the front, so the latest textures are the first thing you see. A first visit to the studio starts on the newest preset; when you come back, your own design is there as you left it.',
      },
      {
        icon: 'sparkles', tone: 'mint', title: 'Analog style',
        short: 'A new style in Design: cyanotype, film, photocopy, smear or brush, in your own colors.',
        text: 'In Design, the Analog style makes a photographic or print texture from your colors, lightest to darkest. Pick its surface: Cyanotype, Film, Photocopy, Smear or Brush. Then set the size, contrast, roughness and warp, how long the streaks are and which way they run, how much is ink or paint, which way the tone deepens, grain, dust, scratches, flecks of color, a light leak (on film, a strip of light and a jagged burn; on a photocopy, the scanner’s light and flare), pieces of clear tape and a thin, scuffed border. In motion, choose how often it drifts and how often the film flickers or the scanner light passes.',
      },
    ],
  },
  {
    id: '2026-10-27',
    date: '2026-10-27',
    title: 'Premiere Pro: just the part of the timeline you want',
    summary: 'In Premiere Pro, a background no longer has to cover the whole sequence. Choose its length in the panel: between your In and Out marks, under the clips you select, or from a time for so many seconds. And it’s one clip, not many short copies.',
    items: [
      {
        icon: 'film', tone: 'violet', title: 'Choose how long it is on the timeline',
        short: 'Whole sequence, In to Out, the selected clips’ time, or a start and a length: one clip, right where you want it.',
        text: 'In the Premiere Pro panel, Length sets how much of the timeline the background covers. Whole sequence, as before; In to Out, between the marks you set with I and O; Selected clips, from the start of the first clip you select to the end of the last (select your interview, and the background sits exactly under it); or Custom, from a time (like 0:12) for so many seconds. The panel then picks the lowest track that’s empty for that stretch, even one with clips elsewhere, and the background is cut to end exactly on time, so it never covers the clip after it. It’s one clip: Premiere Pro can’t loop a clip, so the file itself plays the loop over and over, seamlessly. Stills work the same way. Claude can do it too: ask for a background between the In and Out marks, or from one time to another.',
        try: { type: 'link', href: '/plugins#premiere', label: 'Get it' },
      },
    ],
  },
  {
    id: '2026-10-26',
    date: '2026-10-26',
    title: 'Grunge, and Hueloop in Premiere Pro',
    summary: 'Grunge textures: twenty-five worn, stained backgrounds like the scanned paper, concrete and plaster textures designers put under their work, in many colors: stained paper, watercolor washes, sponged and suede specks, brushed plaster, corduroy ribs, sprayed fades and grainy light. A new Grunge style in Design makes them in your own colors, and in motion the stains drift slowly over the grain. And the After Effects panel fits however you dock it, with Claude in the same download.',
    items: [
      {
        icon: 'sparkles', tone: 'violet', title: 'Grunge',
        short: 'Twenty-five stained, speckled and brushed textures: paper, concrete, plaster, suede, corduroy, spray and grain.',
        text: 'Soft textures to put under your words and photos: Powder Blue, Lavender Stain, Kraft Stain, Moss Grunge, Rust Grunge, Concrete and Charcoal Grunge (stained paper and concrete, with fine grain, specks, faint cracks and burnt edges); Mist Wash, Blush Wash and Mint Wash (watercolor washes with drops); Maroon Suede, Mustard Suede, Forest Suede and Sea Salt (sponged and suede specks); Sage Plaster, Terracotta Plaster and Stone Plaster (brushed plaster with chalky strokes); Lime Corduroy and Navy Corduroy (ribs over soft tone); Spray Fade, Sunset Spray and Ink Spray (a fade sprayed in fine specks); and Cobalt Grain, Ember Grain and Violet Grain (bands of light in heavy grain). In motion the stains drift slowly over the still grain, and the light drifts round. In Customize, change the colors, the surface, the size, contrast and roughness of the stains, the grain and speck size, a fade from one side, a band of light, burnt edges, specks, scratches and relief.',
        presets: ['grunge-powder-blue', 'grunge-maroon-suede', 'grunge-sea-salt', 'grunge-moss', 'grunge-sage-plaster', 'grunge-spray-fade', 'grunge-cobalt-grain', 'grunge-kraft-stain'],
        try: { type: 'filter', id: 'grunge', label: 'See Grunge' },
      },
      {
        icon: 'sparkles', tone: 'mint', title: 'Grunge style',
        short: 'A new style in Design: a worn, stained surface in your own colors.',
        text: 'In Design, the Grunge style draws a worn surface from your colors, lightest to darkest. Pick its surface: Stained (soft clouds of tone, like old paper or concrete), Wash (watercolor blotches with darker edges, and drops), Speckle (sponged or suede specks, thicker in the clouds), Plaster (brush strokes and chalky patches), Ribbed (like corduroy), Spray (a fade sprayed in fine specks) or Glow (bands of light in grain). Then set the size, contrast and roughness of the stains, the grain and the size of the specks, a fade across the picture, a band of light, burnt edges, specks of dirt, cracks and scratches, and how much the surface catches a low light.',
      },
      {
        icon: 'film', tone: 'violet', title: 'Hueloop in Premiere Pro',
        short: 'The same panel in Premiere Pro: a seamless background on your sequence, in one click.',
        text: 'Install the panel once and it’s in After Effects and Premiere Pro (2023 or newer, Mac and Windows): Window → Extensions → Hueloop. In Premiere Pro, pick a background and press Add to sequence: it’s made at the sequence’s size and frame rate, saved next to your project, imported into a Hueloop bin and laid on the video track you pick (an empty one, or a new track on top) as one clip for the whole sequence: Premiere Pro can’t loop a clip, so the file itself plays the loop over and over, seamlessly, and ends where your sequence ends. A still is one clip that long too. A quick version is in within seconds and full quality takes its place by itself. Make a new sequence with it, add a still instead, or select one of its clips and press Replace it. Customize, color looks, Ask Claude and the Studio’s Send button work there too, and so does Hueloop for Claude: ask in the Claude app and it adds or changes backgrounds in your sequences (with both apps open, it asks which).',
        try: { type: 'link', href: '/plugins#premiere', label: 'Get it' },
      },
      {
        icon: 'film', tone: 'pink', title: 'A better After Effects panel',
        short: 'It fits any size, scrolls with the mouse wheel, adds stills too, and Customize has much more.',
        text: 'In a short panel everything now scrolls together, with the tabs staying at the top; make it wide and the presets sit beside the preview. The mouse wheel scrolls it on a Mac too, and scrolls the row of categories sideways; All now shows every preset. Add a background as a Video loop or as a Still image (a PNG held for the whole comp). Customize now has the background’s own choices (like its surface or shape) and sections for Color (hue, saturation, brightness, contrast, warmth), Effects (grain, glow, soft focus, vignette, blur, prism, warp), Texture (paper, film, plaster, canvas…) and Motion; double-click a slider’s name to put it back. The Pro and sign-in windows keep their close button in reach. Nothing to reinstall: the panel loads the newest version each time it opens.',
        try: { type: 'link', href: '/plugins', label: 'See the panel' },
      },
      {
        icon: 'sparkles', tone: 'violet', title: 'One download for After Effects and Claude',
        short: 'The After Effects zip now includes the Claude part, and the installer offers to add it.',
        text: 'Hueloop for After Effects and Hueloop for Claude are one plugin in two apps: the panel does the work in your comp, and the Claude part lets Claude ask it to. Now they come in one download, and the installer asks if you want Claude too. On a Mac or PC that asks to confirm the installer, paste one line in Terminal or PowerShell instead (shown on the Plugins page), or follow the Privacy & Security steps there.',
        try: { type: 'link', href: '/plugins#install', label: 'How to install' },
      },
      {
        icon: 'send', tone: 'violet', title: 'Send to After Effects',
        short: 'Customize a background in the full Studio, then send it straight to the After Effects panel.',
        text: 'In the panel, the button on the preview opens the background in the Studio, where you can change everything. There, Send to After Effects (in the top bar) puts it in the panel within a few seconds, ready to add to your comp: the Studio and the panel just need to be signed in with the same email. Or copy a link with Share and paste it in the panel’s Saved tab.',
      },
    ],
  },
  {
    id: '2026-10-25',
    date: '2026-10-25',
    title: 'For Claude, and Hueloop in After Effects',
    summary: 'A new place in Export for editors who build with Claude: download your background as a seamless loop and its first frame, and copy a brief that tells Claude to use exactly that background in your motion graphics code, After Effects comp or edit, with its size, frame rate, loop length and colors. And a Hueloop panel for After Effects: pick any background and it goes straight into your comp, looping, with nothing to download or upload.',
    items: [
      {
        icon: 'sparkles', tone: 'violet', title: 'Your exact background, in what Claude makes',
        short: 'Export → For Claude: the loop, the still and a brief to paste into Claude with them.',
        text: 'Pick what you work in (code such as HTML, React or Remotion; After Effects; or Premiere, DaVinci and CapCut), download the loop (MP4, with your Video settings) and the still (its first frame at the same size), and copy the brief. Paste it into Claude with the two files: it tells Claude to use them as they are instead of drawing something similar, and gives it the size, frame rate and loop length to set up and time everything to, the colors with their codes, and which text color reads on them.',
        try: { type: 'export', tab: 'claude', label: 'Open For Claude' },
      },
      {
        icon: 'film', tone: 'pink', title: 'Hueloop in After Effects',
        short: 'A panel that puts any Hueloop background into your comp as a seamless loop, in one click.',
        text: 'Download it from the new Plugins page (hueloop.app/plugins, in the menu on the home page), install it (After Effects 2023 or newer, Mac or Windows) and open Window → Extensions → Hueloop. Pick a preset, remix it or change its colors, and press Add to comp: it is rendered at the comp’s size and frame rate, saved next to your project and added as the bottom layer, looping for the whole comp. Select it later to edit and replace it, and Copy brief for Claude to have Claude build on it.',
        try: { type: 'link', href: '/plugins', label: 'Get the panel' },
      },
      {
        icon: 'sparkles', tone: 'violet', title: 'Claude puts backgrounds in your comps',
        short: 'With the Hueloop connector for the Claude app, ask Claude to add a background to a comp or change one.',
        text: 'Install Hueloop for Claude from the Plugins page (one double-click in the Claude desktop app), keep the After Effects panel open, and ask: “put a slow dark-blue background under Main title in our brand colors”, “make the outro warmer and calmer”. Claude finds a background, sets its colors, pace and settings, adds it or replaces it in the comp, and builds titles on top with colors that read on it.',
        try: { type: 'link', href: '/plugins#claude', label: 'Get it for Claude' },
      },
      {
        icon: 'bookmark', tone: 'pink', title: 'Save backgrounds to Pinterest',
        short: 'Every background’s page has a Save button that pins a tall picture of it.',
        text: 'On any background’s page (hueloop.app/backgrounds), Save puts it on one of your Pinterest boards as a tall pin made for Pinterest, with its name and a link back to it, so you can collect the ones you like for later.',
        try: { type: 'link', href: '/backgrounds/', label: 'See the backgrounds' },
      },
      {
        icon: 'sliders', tone: 'pink', title: 'Ask Claude and Customize, in the panels',
        short: 'Change a background in words or with its own sliders in the panels; the After Effects panel now updates itself.',
        text: 'The After Effects panel now updates itself, like the Figma plugin: install it once more (it tells you), and from then on new features and fixes arrive whenever you open it. Under the preview, Ask Claude: “darker, teal and orange, slower” changes the background, or describe a new one. The new Customize tab has the background’s own colors and sliders and its loop length, with Ctrl+Z to step back. In After Effects, a big comp gets a quick version in seconds, and the full-quality loop replaces it by itself; a background you made before goes in again at once, without rendering or counting.',
      },
    ],
  },
  {
    id: '2026-10-23',
    date: '2026-10-23',
    title: 'A page for every background',
    summary: 'Every one of Hueloop\'s backgrounds now has its own page, moving live, with its colors by name, what you can change and backgrounds like it, grouped in collections at hueloop.app/backgrounds. The studio now opens on a moving background, Start creating opens the one you were looking at, and New shows the backgrounds of the last two weeks.',
    items: [
      {
        icon: 'globe', tone: 'violet', title: 'A page for every background',
        short: 'See any background move, its colors by name and what you can change, then open it in the studio or put it in a post.',
        text: 'hueloop.app/backgrounds lists every background, in collections like Glass, Cosmic glow, Florals or Neutrals. Each one has its own page: it moves live (tap play on a phone), names its colors with their codes, says how long its loop is and what its Customize panel changes, and shows backgrounds like it. Open it in the studio, or Use it in a post to start a post in Layouts with it behind.',
        try: { type: 'link', href: '/backgrounds/', label: 'See the backgrounds' },
      },
      {
        icon: 'sparkles', tone: 'pink', title: 'A moving start',
        short: 'The studio opens on Phantom Arc, and Start creating opens the background you were watching on the home page.',
        text: 'The first time you open the studio it starts on Phantom Arc, a deep blue eclipse that moves, instead of a still gradient. On the home page, Start creating opens the background playing at the top at that moment, so what you liked is what you get.',
      },
      {
        icon: 'image', tone: 'amber', title: 'Share it in the showcase',
        short: 'After an export, share a picture of your work: the ones we pick appear on hueloop.app.',
        text: 'After you export an image or a video in the studio, or a post in Layouts, a small card asks whether you\'d like to share a picture of it in the Hueloop showcase, with your name or @handle if you like. We look at each one, and the ones we pick appear on the home page in What people make. Nothing is shared unless you tick the box and tap Share, and Don\'t ask again turns the question off.',
      },
      {
        icon: 'gauge', tone: 'blue', title: 'Faster to open',
        short: 'The studio and Layouts load a few files instead of nearly a hundred, and open almost at once on your next visit.',
        text: 'Each page now loads its code as a handful of compact files instead of up to a hundred small ones, and your browser keeps them, so coming back to the studio or Layouts only checks one small file before you\'re working. The top of the home page is tidier too: Open Studio leads, with Layouts and Edit beside it.',
      },
      {
        icon: 'tag', tone: 'mint', title: 'New means new',
        short: 'The New tab and badges show the backgrounds added in the last two weeks.',
        text: 'The New tab in the presets, and the New badges, now show the backgrounds added in the last two weeks (always at least the latest twelve), so it stays a short list of what\'s really new.',
      },
    ],
  },
  {
    id: '2026-10-22',
    date: '2026-10-22',
    title: 'Layouts on phones, easier',
    summary: 'On a phone, drag the Layouts panels taller by their bar to see more at once, find collages by number of photos and shape together, change a collage right after picking it, and see every kit for your business. And signing in has a new code screen with a padlock that opens.',
    items: [
      {
        icon: 'lock', tone: 'violet', title: 'A new sign-in code screen',
        short: 'Type your 6-digit code under a glowing padlock: it lights up digit by digit and springs open when the code is right.',
        text: 'The screen for the code we email you is new: six glass boxes under a padlock in Hueloop\'s violet and pink, with our spark set into it. The spark lights up as you type, the lock shakes if a code is wrong and opens when it\'s right, and the code checks itself once all six digits are in (Verify is there too). Having trouble? Resend code counts down its 30 seconds and sends a new one.',
      },
      {
        icon: 'layout', tone: 'blue', title: 'Bigger panels on phones',
        short: 'Drag a panel up by the bar on top to see more at once: templates, photos and elements become a grid.',
        text: 'Every panel in Layouts on a phone has a bar on top: drag it up and the panel grows (a tap makes it tall or back to half), and the templates, photos, text styles and elements show as a grid you scroll, instead of one row. Drag it down to make it smaller or put it away; your size is remembered. Kits for your business now lists all 18 kits, scrolling in the panel.',
      },
      {
        icon: 'grid', tone: 'mint', title: 'Collage filters together, and customize on phones',
        short: 'Pick 3 then Shapes for shaped collages with 3 photos; Customize this collage opens its settings on a phone.',
        text: 'The collage filters now work together: pick a number of photos and then Shapes, With words or For stories, and you see only those (tap it again to drop it). On a phone, Customize this collage under the filters opens the collage\'s own settings: more or fewer photos, its variations, the edges, the shape, spacing, corners and margin. A selected photo of a collage has the same Collage tab.',
        try: { type: 'link', href: '/layouts', label: 'Open Layouts' },
      },
    ],
  },
  {
    id: '2026-10-21',
    date: '2026-10-21',
    title: 'Paper cut and paper textures',
    summary: 'Paper: twelve backgrounds of layered cut paper, and fifteen paper textures: crumpled, folded and torn paper, and fine papers (watercolor, kraft, handmade with petals, old laid paper). Two new styles in Design, Paper and Paper sheet, make them in your own colors. And the Code tab now writes code that looks like your design, and every preset\'s color variations were checked and made better.',
    items: [
      {
        icon: 'sparkles', tone: 'pink', title: 'Paper',
        short: 'Fifteen paper backgrounds: crumpled, folded and torn paper, and watercolor, kraft, handmade and old paper.',
        text: 'Real paper, lit from the side: Crumpled White, Crumpled Kraft, Black Crumple and Blush Crumple (crumpled and smoothed out again, every facet catching the light its own way); Old Letter, Folded Note and Navy Fold (folded like a letter or a map, worn pale along the folds); Torn Pastels, Torn Collage, Torn Sunset and Torn Forest (strips torn across and laid one over another, the white core of the paper showing along each tear, with a fringe of fibres and a soft shadow); and Watercolor Paper, Kraft Paper, Petal Paper (handmade, with bits of petal and thread) and Parchment (old laid paper with stains and foxing). In Customize, change the colors, the form, the paper, the wrinkles, the folds or strips, where the light comes from, the grain, fibres, specks and age; in motion the light sways across the paper.',
        presets: ['sheet-crumpled-white', 'sheet-crumpled-kraft', 'sheet-black-crumple', 'sheet-old-letter', 'sheet-torn-pastels', 'sheet-torn-collage', 'sheet-petal-paper', 'sheet-watercolor-paper'],
        try: { type: 'filter', id: 'sheets', label: 'See Paper' },
      },
      {
        icon: 'sparkles', tone: 'mint', title: 'Paper sheet style',
        short: 'A new style in Design: one sheet of paper, crumpled, folded or torn, in your own colors.',
        text: 'In Design, the Paper sheet style draws one sheet of paper lit from the side. Pick its form (flat, crumpled, folded like a letter or a map, or torn into strips laid one over another) and its paper (smooth, cold-pressed watercolor, kraft, handmade with flecks in your colors, or laid paper with the fine lines of old paper), then set the wrinkles and their size, the folds, the strips and how rough the tears are, the white edges, where the light comes from and how low it is, the grain, fibres, specks and age.',
      },
      {
        icon: 'sparkles', tone: 'amber', title: 'Paper cut',
        short: 'Twelve backgrounds of layered cut paper, each sheet casting a soft shadow on the ones behind it.',
        text: 'Sheets of cut paper stacked one in front of another: Teal Portal, Peach Hills, White Paper, Midnight Ridge, Rose Portal, Desert Arches, Sunset Paper, Sage Layers, Ocean Paper, Lavender Dream, Mint Arches and Autumn Cut. Every sheet has a crisp, slightly hand-cut edge catching the light, casts a soft shadow on the sheets behind it, and has fine paper fibres, under a paper texture. In Customize, change the color of each sheet, the layout (waves, rings or arches), how many sheets there are, how far their edges curve, the shadow and its depth, where the light comes from and the paper texture; in motion the sheets breathe and drift gently.',
        presets: ['paper-teal-portal', 'paper-peach-hills', 'paper-white-paper', 'paper-midnight-ridge', 'paper-rose-portal', 'paper-desert-arches', 'paper-sunset-paper', 'paper-mint-arches'],
        try: { type: 'filter', id: 'paper', label: 'See Paper cut' },
      },
      {
        icon: 'sparkles', tone: 'violet', title: 'Paper style',
        short: 'A new style in Design: sheets of cut paper with soft shadows, in your own colors.',
        text: 'In Design, the Paper style turns your colors into stacked sheets of cut paper, the first color at the back and the last at the front: layered hills (Waves), a tunnel of frames (Rings) or nested arches (Arches). Set the number of sheets, how far and how finely their edges curve, how different the sheets are, the shadow, its softness and depth, where the light comes from, the light on the cut edges, a hand-cut wobble and the paper fibres.',
      },
      {
        icon: 'code', tone: 'blue', title: 'Code that looks like your design',
        short: 'CSS, Tailwind, SVG, React, SwiftUI and Flutter now match your design much more closely.',
        text: 'Every gradient the Code tab writes is now checked against your design before you get it. Plain gradients stay real gradients, with suns, eclipses, rings, planets and the vignette drawn the way they look in the studio. Designs with more going on (shadows, textures, styles like Paper or Ocean, objects that aren\'t round) become a smooth version of the whole picture instead of a few soft blobs, so the colors are where they are in your design. Film grain now sits under your content, the website embed picks black or white text to suit your colors, and the SwiftUI and Flutter files build on older versions too.',
      },
      {
        icon: 'palette', tone: 'mint', title: 'Better color variations',
        short: 'Every color variation now looks clearly different from the original and from the others, and keeps the design\'s look.',
        text: 'The color variations at the top of Customize were checked on every preset. Rainbow designs (Holographic, Heat Map, Liquid Glass, Candy Swirl…) now gather their colors into the family you pick instead of turning into the same rainbow again, so Heat Map in Ember glows red and gold. White light on black (Horizon Arc, Particle Sphere, Grain Ring…) turns properly colored. Torn and confetti paper keep their colored strips and flecks, the Ambience presets and the dark watercolor flowers keep their look, the Teal and Rose portals keep their dark middle in every palette, and variations that looked the same as the original or as each other are gone. The thumbnails also fill in quickly while the preview plays.',
        presets: ['heat-map', 'holographic', 'horizon-arc', 'sheet-torn-sunset', 'muted-tide', 'paper-teal-portal'],
      },
    ],
  },
  {
    id: '2026-10-19',
    date: '2026-10-19',
    title: 'Long exposure',
    summary: 'Long exposure: thirteen backgrounds that look like photographs taken while the camera moves, with light and color dragged into streaks under film grain, from a meadow seen from a moving train to neon streaks and gold sparkler trails. Motion blur can now zoom or spin as well as sweep.',
    items: [
      {
        icon: 'sparkles', tone: 'amber', title: 'Long exposure',
        short: 'Thirteen grainy backgrounds of light and color dragged into streaks by a moving camera.',
        text: 'A new group that looks like intentional camera movement photography: Meadow Pan, Neon Streak, Light Trails, Ember Smear, Green Sweep, Gold Flare, Amber Room and Pine Haze, plus five of our own, Gold Sparkler, City Pan, Dusk Drive, Moon Tide and Champagne Trail. Colors are smeared along the sweep and blurred by the motion, with blades of light and light trails riding in it, under film grain and a soft bloom. In Customize, change the colors, the light, the motion blur and its direction, the streaks, warp, grain and glow; in motion the colors wander slowly and the light drifts.',
        presets: ['lx-meadow-pan', 'lx-neon-rain', 'lx-gold-sparkler', 'lx-light-trails', 'lx-city-pan', 'lx-dusk-drive', 'lx-ember-smear', 'lx-champagne-trail'],
        try: { type: 'filter', id: 'longexp', label: 'See Long exposure' },
      },
      {
        icon: 'sparkles', tone: 'violet', title: 'Zoom and spin blur, and light trails',
        short: 'Motion blur can zoom in or spin around a point, and a light ribbon can become a light trail.',
        text: 'In Warp, Motion blur has a Camera move: Sweep drags everything along one direction as before, Zoom streaks it out from a center point as if the lens zoomed during the exposure, and Spin turns it around the center, sharp in the middle and more blurred toward the edges. Move the center with Center X and Center Y. And in Objects, a Light ribbon has a new Light trail setting: its strands start at a bright head and fade, spreading, behind it, like a light dragged across a long exposure (Light Trails and Gold Sparkler are made of them).',
      },
    ],
  },
  {
    id: '2026-10-13',
    date: '2026-10-13',
    title: 'Cosmic glow, Fluted glass, and Create with AI from words or a picture',
    summary: 'Cosmic glow: thirteen grainy glows split by a curve of light, like the lit edge of a planet. Fluted glass: fourteen premium glows behind reeded glass, from Orchid Glass with purple and pink corners to Olive Flute and Indigo Hourglass. Light grids: eleven clean grids, marks and dots over soft light. And Create with AI: describe any background in a few words, such as “a calm ocean at dusk” or “neon city glow”, or give it a reference picture, and AI makes it for you: it picks the closest kind of design from every preset, then reshapes its colors, light and motion into what you described or showed. It’s at the top of the presets, on phones too.',
    items: [
      {
        icon: 'sparkles', tone: 'pink', title: 'Cosmic glow',
        short: 'Thirteen grainy glows split by a glowing curve of light, like the lit edge of a planet.',
        text: 'A new group of rich, grainy backgrounds where a soft curve of light divides two colors, like the lit edge of a planet or a solar flare: Ember Arc, Solar Flare, Olive Eclipse, Red Giant, Green Aurora, Event Horizon, Crimson Nebula, Golden Orbit, Saturn Rings, Rose Planet, Deep Space Flare, Stellar Arc and Green Nova. Ember Edge joins them, and no longer has text on it. Change every color, the light edge, its glow and the grain in Customize; in motion the edge of light sways gently.',
        presets: ['cosmic-rose-planet', 'cosmic-ember-arc', 'cosmic-saturn-rings', 'cosmic-green-aurora', 'cosmic-stellar-arc', 'cosmic-deep-space-flare', 'cosmic-golden-orbit', 'cosmic-green-nova'],
        try: { type: 'filter', id: 'cosmic', label: 'See Cosmic glow' },
      },
      {
        icon: 'sparkles', tone: 'amber', title: 'Fluted glass',
        short: 'Fourteen premium glows behind reeded glass, every rib with a bright sweep and a dark seam.',
        text: 'A new group of ten backgrounds: soft glows of color behind fluted (reeded) glass, each rib catching a bright sweep of light with a dark seam beside it. Red Flute and Navy Amber in warm ember light, Silver Flute, Violet Flute, Ember Column, Amber Dusk, Crimson Band, Pearl Flute with a hint of rainbow and Tiger Flute with gently sliding ribs, plus Orchid Glass: white glass with purple and pink glows in its corners, Olive Flute, Indigo Hourglass (two deep blue glows meeting behind pale glass) and Amber and Violet Halo, a dark middle ringed with light. Change the ribs, their light and shadow and every color in Customize; in motion the light sways slowly behind the glass.',
        presets: ['fluted-red', 'fluted-navy', 'fluted-orchid', 'fluted-hourglass', 'fluted-olive', 'fluted-violet-halo', 'fluted-silver', 'fluted-crimson'],
        try: { type: 'filter', id: 'fluted', label: 'See Fluted glass' },
      },
      {
        icon: 'grid', tone: 'mint', title: 'Light grids',
        short: 'Eleven clean grids, plus marks and dots over soft light, with no texture.',
        text: 'A new group of clean backgrounds: fine grids, plus marks and dots over soft light, with no paper or grain. Ember Marks and Cobalt Blinds with light falling through blinds, Teal Blinds, Lime Glow Grid and Olive Grid with soft glows, a Graphite Grid with major and minor lines, Mint Halftone fading into black, and Amber and Violet Edge, Amber Halftone and Violet Marks, with a dark middle ringed with warm or violet light. Change the colors, the grid or marks, the light stripes and the dots in Customize.',
        presets: ['lg-ember-marks', 'lg-teal-blinds', 'lg-lime-grid', 'lg-mint-halftone', 'lg-amber-edge', 'lg-violet-marks', 'lg-cobalt-blinds', 'lg-olive-grid'],
        try: { type: 'filter', id: 'lightgrid', label: 'See Light grids' },
      },
      {
        icon: 'sparkles', tone: 'violet', title: 'Create with AI',
        short: 'Describe a background or add a picture, and AI designs it from the best of 590 presets.',
        text: 'At the top of the presets, Create with AI turns a few words into a finished background. The AI reads every preset (what it is made of and its mood), opens the best starting point and then reshapes its colors, light, density and motion into what you asked for, and names it. Or add a reference picture (pick one, drop it or paste it): the AI looks at it, picks the closest kind of design (or starts from a blank canvas), rebuilds it to match: places the light and dark where the picture has them, adds glass like reeded ribs, removes objects the picture doesn’t have and matches its colors, measured from the picture, its grain and glow; then it checks its result against your picture and corrects it once, and Make it closer runs another round whenever you want; add a few words to change something. Save it to My designs, ask for another one, or Undo to go back. On phones it is at the top of the Presets tool. Each design counts as one of your AI designs for the day: 1 with a free account and 10 with Pro, shared with With AI in Customize.',
      },
    ],
  },
  {
    id: '2026-10-10',
    date: '2026-10-10',
    title: 'Sculpted light, and cleaner Rusted Horizons',
    summary: 'Sculpted light: fourteen dark, premium wallpapers in a new Relief style, drawn in soft lines of light: pockets with light pooled in their wells, slabs with hairline edges (interlocking, steps, arches and capsules), liquid neon metal and the glowing crest of a wave, like the wallpapers on a new phone. And the Rusted Horizons backgrounds are now clean and smooth, without the paper texture or the long drips, and Magenta Line (which keeps its paper) leads the group.',
    items: [
      {
        icon: 'sparkles', tone: 'blue', title: 'Sculpted light',
        short: 'Lit pockets, slabs in four kinds, liquid neon metal and a glowing wave crest, in the style of new-phone wallpapers.',
        text: 'A new style, Relief, and fourteen dark wallpapers in the spirit of the ones that come with a new phone or laptop, each drawn in soft lines of light. Wells: rounded pockets pressed into a black surface, a narrow channel winding to and fro and deep wells whose floor catches a line of light, a cool haze over it and a warm glow under it (Navy Wells, Copper Wells, Silver Wells). Slabs, in four kinds: interlocking S shapes (Graphite Slabs, Desert Slabs), terraced steps (Midnight Steps), a colonnade of arches (Titanium Arches) and rows of capsules (Onyx Capsules), their edges fine hairlines of light. Liquid: liquid metal reflecting strips of light, so thin neon lines run along its folds (Liquid Neon, Liquid Ember, Liquid Aurora). Crest: the crest of a dark wave with a hot line of light along it, warm under it and a cool glow over it (Ember Crest, Violet Crest, Ice Crest). They are made for phones too. In motion a glint travels along the lines, light pools breathe, the metal flows and the crest sways, all in seamless loops. In Customize and in Design → Style: the five colors, the shape and the kind of slabs, size, width, depth, the light, gloss, warm light, falloff, glow and a seed.',
        presets: ['navy-wells', 'copper-wells', 'graphite-slabs', 'midnight-steps', 'titanium-arches', 'onyx-capsules', 'liquid-neon', 'ember-crest'],
        try: { type: 'filter', id: 'relief', label: 'See Sculpted light' },
      },
      {
        icon: 'palette', tone: 'amber', title: 'Cleaner Rusted Horizons',
        short: 'No paper or drips; Magenta Line first, with its paper.',
        text: 'Rust Bleed, Copper Drip, Ember Dye and Lavender Ash now bleed softly into each other instead of running down in long drips, and every Rusted Horizons background is clean, without the paper texture, so they play smoother too. Magenta Line keeps its paper and now comes first in the group. Want the paper back on any of them? Raise its Texture slider.',
        try: { type: 'preset', id: 'magenta-line' },
      },
    ],
  },
  {
    id: '2026-10-09',
    date: '2026-10-09',
    title: 'Hueloop for Figma, and a simpler Studio on phones',
    summary: 'Hueloop is in Figma: fill your frames and shapes with any Hueloop background at their own size, up to 4×, or add it as a new frame. Remix it, give it another color look or use a design you saved in the Studio, and select a filled layer later to change it. Free with your Hueloop account (5 backgrounds a day); Pro is unlimited. And on phones the Studio is now a full-screen editor with a tool bar at the bottom.',
    items: [
      {
        icon: 'gauge', tone: 'amber', title: 'Smoother textures, glass on soft designs, a lighter first visit',
        short: 'Textured presets play several times faster, and glass now shows on blurred designs.',
        text: 'Paper, scratches and other textures are now worked out once and reused instead of on every frame, so textured designs such as Rusted Horizons play several times faster and look the same; their grain is also softer. Glass (ribs, reeds and the rest) now shows over blurred designs such as Ambience, where the blur used to smooth it away. And the site does less work on your first visit, which is the slowest because your browser prepares the graphics that it keeps for next time: phones no longer prepare every effect in advance, and computers do it later, once the page is idle.',
      },
      {
        icon: 'layout', tone: 'pink', title: 'Layouts on phones, like the Studio',
        short: 'Tools along the bottom, a bigger page, and tabs for what you select.',
        text: 'On a phone, Layouts now has the same tool bar as the Studio: Templates, Brand, Photos, Text, Elements, Background and Layers along the bottom, each an icon with its name. Like the Studio, a tool opens a small sheet with a close arrow, where templates, text styles, shapes, 3D shapes and your photos come in rows you swipe sideways, so your page stays big above it. Select a text, a photo or a shape and its settings come as tabs (Edit, Font, Color, Outline, Effects, Animation, Position…), one at a time. Sheets are only about two rows tall, so your page stays big; scroll inside a sheet for the rest. In Layers, drag a layer by its dots to move it in front of or behind the others (on a computer, drag the whole row). The top bar keeps undo, play and Export; everything else is under ⋯. Export progress bars fill again as videos render.',
      },
      {
        icon: 'bulb', tone: 'mint', title: 'A quick tour for new people',
        short: 'A one-minute look at presets, colors, effects, textures and keyframes.',
        text: 'The first time you open the Studio, a small card next to the presets offers a quick tour: it lights up presets, colors, effects, textures, keyframes and Export one at a time, with a short note on each. Skip it if you like; it won’t ask again. Take it any time from the bulb in the left rail, or Take the tour under ⋯ on a phone.',
      },
      {
        icon: 'phone', tone: 'blue', title: 'A simpler Studio on phones',
        short: 'Big preview, a tool bar at the bottom, one slider at a time.',
        text: 'On a phone the Studio now works like a photo editor: the design fills the screen and a tool bar sits at the bottom: Presets, Adjust, Colors (with Remix), Effects, Texture, Motion and Size. Tap a tool, pick an adjustment from its row of icons and drag one big slider; a small dot shows what you changed. Under the preview a timeline shows your keyframes: tap the ◆ next to a slider to add one, move the playhead, change the value, and it animates. Light (exposure, contrast, warmth and more) and Glass have their own tools, and Text (your words, fonts and colors), Objects (orbs, suns, halos…) and Photo have simple tools of their own. Layouts is one tap away at the top, Make a post and Edit a photo or video lead the ⋯ menu, and All settings still opens every control (the back gesture or Simple tools brings you back).',
      },
      {
        icon: 'layers', tone: 'violet', title: 'Hueloop for Figma',
        short: 'Fill frames and shapes with Hueloop backgrounds right inside Figma, at their own size.',
        text: 'Install Hueloop from the Figma Community, select frames or shapes and pick a background: presets with search and categories, Remix, color looks, or the designs you saved in the Studio. It fills every selected layer at its own size and shape (1× to 4×), or adds a new frame for desktop, phone, story, post, slides or A4. Each filled layer remembers its background: select it again, or use its Edit with Hueloop button, to change it. Sign in with your Hueloop account inside Figma: 5 free backgrounds a day, unlimited with Pro.',
        try: { type: 'link', href: 'https://www.figma.com/community/plugin/1690294746921944402', label: 'Get it on Figma' },
      },
    ],
  },
  {
    id: '2026-10-08',
    date: '2026-10-08',
    title: 'Edit: your photos and videos, with film looks and LUTs',
    summary: 'A new part of Hueloop, Edit, next to the Studio and Layouts: open one photo or one video, frame it for a story, a post or a video, fix its light and color, and develop it like film: camera log profiles, 18 film stocks shown on your own picture, one-click film profiles (35mm, 16mm, Super 8 and more), your own .cube LUTs, grain, halation, bloom, breath, gate weave, damage, overscan, compression and vignette; then fade, light leaks, textures, a CRT screen, motion blur and a color grade from any of the palettes. Trim a video, change its speed and its sound, and export a picture or an MP4 with sound. It all happens on your device: nothing is uploaded.',
    items: [
      {
        icon: 'image', tone: 'pink', title: 'Edit photos and videos',
        short: 'Open a photo or a video, frame it, fix its light and color, give it film looks, and export it.',
        text: 'Edit (hueloop.app/edit, and the Edit button next to Layouts) works on one photo or one video at a time. Frame: the format (your own shape, Story 9:16, Post 4:5, Square, Wide 16:9, Classic 3:2), filling the frame or the whole photo on a color, zoom, straighten, turn and flip, and drag it into place. Adjust: exposure, contrast, highlights, shadows, whites and blacks; warmth, tint, vibrance, saturation and hue; sharpen and soft focus. Hold Before to see the original. Your look stays when you open the next file.',
        try: { type: 'link', href: '/edit?sample', label: 'Open Edit' },
      },
      {
        icon: 'aperture', tone: 'amber', title: 'Film: stocks, LUTs and camera log',
        short: 'Film stocks and profiles, your own .cube LUTs, camera log, grain, halation, bloom, gate weave and more.',
        text: 'The Film panel develops your picture like film. Camera: footage shot in Apple Log, S-Log3, V-Log, C-Log3, LogC3, F-Log or D-Log is turned into a finished picture. Film stock: 18 stocks (color negative, cinema, slide, creative and black and white), each shown on a small copy of your own picture, as strong as you like. Film profiles: one click for 35mm cinema, 16mm, Super 8, Portrait, Night city, Slide, Expired or Noir. LUT: import .cube files from Resolve, Premiere, After Effects or your camera maker (they stay in this browser), for the finished picture or for camera log. Then grain (size, roughness and color), halation (spread and color), bloom, breath, gate weave, damage, overscan (the whole frame inside the film’s rounded gate), film compression for soft highlights, and vignette. Breath, weave and damage move frame by frame in a video.',
        try: { type: 'link', href: '/edit?sample', label: 'Try the film' },
      },
      {
        icon: 'sparkles', tone: 'violet', title: 'Film looks and color grades',
        short: 'Fade, light leaks, textures, CRT and motion blur, and a palette as a color grade.',
        text: 'Looks gives your photo or video the Studio’s finish: a matte fade and color fringes; old film, dust, scratches, paper, canvas and frost textures; a light leak from any edge, which drifts in a video; motion blur and a CRT screen. Grade reads the picture’s light through any of the palettes, from Teal & Orange to Neon Noir and Bleach Bypass, as strong as you like.',
        try: { type: 'link', href: '/edit?sample', label: 'Try the looks' },
      },
      {
        icon: 'film', tone: 'blue', title: 'Videos: trim, speed and sound',
        short: 'Trim a clip, speed it up or slow it down, set its volume, and export an MP4 with its sound.',
        text: 'Open a video (up to 10 minutes) and drag the ends of the bar under it to trim it; play it with your looks on. Speed from a quarter to four times, volume up to twice as loud, or mute it. The export is an MP4 of up to 60 seconds with its sound, made frame by frame at 720p or 1080p (1440p, 4K and 60 frames a second with Pro). Pictures export as PNG or JPG, and on iPhone they go straight to Photos.',
        try: { type: 'link', href: '/edit', label: 'Edit a video' },
      },
    ],
  },
  {
    id: '2026-10-06',
    date: '2026-10-06',
    title: 'Ambience, Black, Garden Haze, Flowing folds and more',
    summary: 'Ambience, muted blurs swept along a diagonal with dark corners and fine grain, and Black, smoke, soft light, fog and folds in black and grey; Garden Haze, flowers swept past the lens under fine grain (with a new Motion blur); Flowing folds, smooth sheets of light in a new Folds style; and four more groups: Sea, grainy sea mist, an opal wash and a hazy shore (with a new Seascape style); Moody botanicals, soft-focus flowers, foliage and pressed plants like your nature references; Petals, watercolor flowers on soft paper (the Watercolor style can now paint flowers with round translucent petals and hearts of their own, stems with buds, slender leaves, foliage and lily pads); and Pastel waves, soft matte silk on paper. A new Ocean style and thirteen Ocean backgrounds: the sea seen from orbit, mottled and flecked like your references, with coasts, atolls, sand banks, surf, waves rolling in, and a sea chart. Trending carousels in Layouts: split photos under one huge title, incredibly chic lists, red cards, gift guides, golden rules and life lately. A Daily stories kit with today’s day, date and time filled in. A Frost texture, strikethrough text, and a smoother timeline in the studio and in Layouts. The Winter frost backgrounds are gone.',
    items: [
      {
        icon: 'cloud', tone: 'violet', title: 'Ambience',
        short: 'Muted blurs swept along a diagonal: soft bands and glows of color with dark corners, under fine film grain.',
        text: 'A new group, Ambience, made from your muted blur references: soft spots of color on a dark ground, swept along a rising diagonal like a long exposure and melted far past the usual blur, with dark corners and fine grain. Muted Tide (teal, sage and pearl bands) and Quiet Mood (a cream glow running into coral on navy), like the references, and ten more: Sage Ambience, Honey Dusk, Mocha Ambience, Rose Smoke, Midnight Ambience, Lilac Dusk, Pearl Ambience, Ember Mood, Lagoon Ambience and Blue Hour Haze. In Customize: each color, motion blur, direction, softness, spot size, warp, grain and dark corners, and how far the spots wander in motion.',
        presets: ['muted-tide', 'quiet-mood', 'honey-dusk', 'rose-smoke', 'midnight-ambience', 'lilac-dusk', 'ember-mood', 'lagoon-ambience'],
        try: { type: 'preset', id: 'muted-tide', label: 'Open Muted Tide' },
      },
      {
        icon: 'sparkles', tone: 'blue', title: 'Black',
        short: 'Black and grey backgrounds: smoke drifting on black, soft vertical light, a grey sky melting into black, ragged curtains of smoke.',
        text: 'A new group, Black, made from your black reference tiles: Black Smoke, Charcoal Veil (soft vertical light), Ash Fade (a grey sky melting into black through a cloudy edge) and Smoke Curtain (ragged curtains of grey smoke), and eight more in black and grey: Graphite Glow, Ink Fog, Shadow Beam, Onyx Bands, Storm Grey, Carbon Grain, Obsidian Glow and Black Silk. Made for dark mode, quotes and moody posts. In Customize: the colors, cloud size, smoke, liquid, softness, fall (how far light and smoke are drawn down), grain, dark corners and a seed.',
        presets: ['black-smoke', 'charcoal-veil', 'ash-fade', 'smoke-curtain', 'graphite-glow', 'shadow-beam', 'onyx-bands', 'black-silk'],
        try: { type: 'preset', id: 'smoke-curtain', label: 'Open Smoke Curtain' },
      },
      {
        icon: 'sparkles', tone: 'pink', title: 'Garden Haze',
        short: 'Flowers swept past the lens: petal and leaf colors streaked by motion blur, under fine film grain.',
        text: 'A new group, Garden Haze, made from your motion-blurred flower references: petals and leaves smeared into long streaks as if the camera moved while the shutter was open, softly blurred under fine grain. Twelve backgrounds: Garden Light (lavender blue with gold), Lilac Motion, Rose Color, Peony Streaks, Blush Sweep, Fern Light, Lavender Field, Indigo Night, Apricot Bloom, Red Dahlia, Crocus Glow and Sage Meadow. In Customize: each color, motion blur, direction, streaks, streak size (wide bands or fine petal-like streaks), warp, blur, grain and a seed, and the drift in motion.',
        presets: ['garden-light', 'lilac-motion', 'rose-color', 'peony-streaks', 'blush-sweep', 'apricot-bloom', 'crocus-glow', 'red-dahlia'],
        try: { type: 'preset', id: 'peony-streaks', label: 'Open Peony Streaks' },
      },
      {
        icon: 'curve', tone: 'blue', title: 'Flowing folds',
        short: 'Smooth sheets of light curving over one another, with crisp edges and a thin filament: elegant phone wallpapers.',
        text: 'A new style, Folds, and a group of ten backgrounds made from your flowing wallpaper reference: smooth sheets curving over one another, each with a crisp edge where the light rolls along it, fading into deep soft shade, a soft shadow on what lies beneath and a thin bright filament beside the front one. In slate and sage like the reference (Slate Fold, Sage Curve, Teal Ribbon, Mist Layers) and in other elegant colors (Night Fold, Plum Fold, Forest Fold, Mocha Fold, Graphite Fold, Rose Gold Fold). In Customize and in Design → Style: the six colors, sheets, angle, bend, wave, spacing, position, light, light width, depth, shadow, filament and a seed, and the sheets swaying in motion.',
        presets: ['slate-fold', 'sage-curve', 'teal-ribbon', 'mist-layers', 'night-fold', 'plum-fold', 'mocha-fold', 'rose-gold-fold'],
        try: { type: 'preset', id: 'slate-fold', label: 'Open Slate Fold' },
      },
      {
        icon: 'sliders', tone: 'violet', title: 'Motion blur',
        short: 'Warp → Motion blur streaks any background along one direction, like a camera swept past it.',
        text: 'Warp has a new Motion blur with its own direction: the whole background (objects too) is streaked along one direction, as if the camera were swept past it, on top of the usual blur. Garden Haze uses it.',
        try: { type: 'section', id: 'warp', label: 'Open Warp' },
      },
      {
        icon: 'cloud', tone: 'blue', title: 'Sea',
        short: 'Grainy curtains of sea mist, a pearly opal wash and a hazy shore.',
        text: 'A new group, Sea, made from your misty sea references: four grainy curtains of sea mist hanging in soft folds, Grain Mist, Pearl Mist, Sea Veil and Rain Light; Opal Tide, a pearly wash between teal; and Shore Haze, a soft horizon in haze over a calm sea painted in watercolor, in a new style, Seascape. In Design → Style, Seascape paints thin, broken lines of foam on the waves and patches of glints, or the sea seen from above with its lines slanting in the wind. In Customize: the colors, fold size, hang, warp, blur, grain and a seed (Shore Haze: horizon, haze, foam, glints, softness, washes and paper). The stroke-painted seas are gone; old links to them open the closest of these.',
        presets: ['grain-mist', 'pearl-mist', 'sea-veil', 'rain-light', 'shore-haze', 'opal-tide'],
        try: { type: 'preset', id: 'pearl-mist', label: 'Open Pearl Mist' },
      },
      {
        icon: 'sparkles', tone: 'mint', title: 'Moody botanicals',
        short: 'Soft-focus flowers, foliage and pressed plants in sage, moss, navy and amber, on paper.',
        text: 'A new group, Moody botanicals, made from your nature references: a pale flower with a dark, fuzzy heart, an anemone bursting from an inky center, blue petals close up, moss and amber out of focus, tidal streaks, a watercolor canopy dabbed like leaves, dew catching the light, moss marbling, baby\'s breath on dark green, amber dusk, fern shadows, white poppies on sage, a lily pond of translucent pads, a peach veil, ink sprigs with buds, and deep sea silk. Watercolor can now paint round petals that are each a translucent layer (darker where they overlap), a heart of its own color with bristly stamens, slender blades, foliage in small sponge-like dabs (Sparse scatters them), lily pads with fine veins, buds on the stems, and plain backdrop washes behind the shapes, in Customize and in Design → Style.',
        presets: ['pale-bloom', 'ink-anemone', 'moss-focus', 'watercolor-canopy', 'lily-pond', 'ink-sprigs', 'sage-poppies', 'amber-dusk'],
        try: { type: 'preset', id: 'pale-bloom', label: 'Open Pale Bloom' },
      },
      {
        icon: 'sparkles', tone: 'pink', title: 'Petals',
        short: 'Loose watercolor flowers on soft paper, in blush, lilac, peach, sage and ink.',
        text: 'A new group, Petals, made from your pressed-flower watercolor references: loose, soft-edged flowers with a deeper center and faint veins, flowers on thin stems, leaves, and gardens of flowers among leaves, on soft paper; on dark or colored paper, the paint is light and laid on top. Twelve backgrounds: Sage Bloom, Blush Peony, Pressed Sprigs, Lilac Dream, Midnight Iris, Peach Blossom, Wild Garden, Rose Sprigs, Moonlit Daisies, Amber Poppies, Sage Leaves and Single Bloom, and the flowers of Moody botanicals are here too. The Watercolor style has a new Shape setting (Washes, Flowers, On stems, Leaves, Garden, Foliage or Lily pads) and a petal count from 3 to 9, so any watercolor can bloom. Each flower is a point you can drag on the canvas and recolor.',
        presets: ['blush-peony', 'lilac-dream', 'sage-bloom', 'peach-blossom', 'rose-sprigs', 'moonlit-daisies', 'midnight-iris', 'wild-garden'],
        try: { type: 'preset', id: 'blush-peony', label: 'Open Blush Peony' },
      },
      {
        icon: 'palette', tone: 'violet', title: 'Pastel waves',
        short: 'Soft, matte silk in wide gentle waves on paper: deep teal and nine pastels.',
        text: 'A new group, Pastel waves, made from your soft silk reference: wide, gentle waves of matte satin with only a little sheen, on paper with fine grain. Teal Silk, like the reference, and nine pastels: Lavender, Peach, Mint, Baby Blue, Rose, Butter, Lilac Haze, Sage and Candy. In Customize: the light, silk and shadow colors, waves, depth, drape, angle, light angle, sheen, paper, grain, blur and a seed, and the waves rolling past in motion.',
        presets: ['teal-silk', 'lavender-silk', 'peach-silk', 'mint-silk', 'baby-blue-silk', 'rose-silk', 'butter-silk', 'cotton-candy-silk'],
        try: { type: 'preset', id: 'lavender-silk', label: 'Open Lavender Silk' },
      },
      {
        icon: 'globe', tone: 'blue', title: 'Ocean from orbit',
        short: 'Thirteen views of the sea from high above, soft and flecked like a painting: coasts, atolls, fjords and a sea chart.',
        text: 'Ocean is a new style: the sea as you see it from orbit or on a map. The land and the sea floor come from one height field, so the water runs from the shallows to the deep, white surf breaks along a finely ragged shore, waves roll in over the shallows, the sun glints on the water and clouds can drift over it all. Like your references, the water can be mottled like a wash, with grain and flecks of pigment and spray by the shore, and its depth can be drawn in bands like a chart. Thirteen backgrounds: Turquoise Coast, Coral Atoll, Cold Coast, Sea Chart, Ice Fjords, White Surf, Sand Banks, Archipelago, Fjords, Polar Sea, Volcanic Isle, Desert Shore and Open Swell. In Customize and in Design → Style: the land, surf, shallows, sea and deep colors, the shore (a coast, islands, an atoll or open sea), zoom, land, coast detail, shallows, surf, waves, sun glint, clouds, mottle, specks, contours and a seed, and the swell in motion. The watercolor seas from yesterday are now in their own group, Watercolor ink.',
        presets: ['cold-coast', 'sea-chart', 'ice-fjords', 'white-surf', 'turquoise-coast', 'coral-atoll', 'fjords', 'archipelago'],
        try: { type: 'preset', id: 'cold-coast', label: 'Open Cold Coast' },
      },
      {
        icon: 'sparkles', tone: 'mint', title: 'A Frost texture',
        short: 'Ice crystals with feathered arms creep in from the edges, with rime and glints.',
        text: 'Texture has Frost: frost on a window, thickest at the edges of the frame and clearing toward the middle, made of ice crystals with six feathered arms, fine needles of rime between them, a frosted veil and glints. It shows best on mid and dark colors. The Winter frost backgrounds are gone; old links to them open Polar Sea.',
        try: { type: 'section', id: 'texture', label: 'Open Texture' },
      },
      {
        icon: 'layout', tone: 'violet', title: 'Trending carousels in Layouts',
        short: 'Split photos under one huge title, chic lists, red cards, gift guides, golden rules and life lately.',
        text: 'A new Layouts kit with the carousel formats people make in Canva now, and your split-photo reference: two photos side by side under one huge condensed title (Weekend Outfit), a line above and a credit below, as a story and as a carousel with a page per piece. Then: things I find incredibly chic (an oversized serif and photos cropped where you wouldn’t expect), things that deserve a red card, a white note that’s just checking if…, the golden rules I don’t believe in (each rule struck through in red, then what I do instead), a gift guide with a price on every photo and a Shop button, my life lately (prints with their dates written under them), things I’ve said out loud, and a starter pack. Text can now be struck through, too (Strikethrough in the text settings).',
        try: { type: 'link', href: '/layouts?carousel=trc-split&format=ig-carousel', label: 'Try Weekend outfit' },
      },
      {
        icon: 'sun', tone: 'amber', title: 'Daily stories in Layouts',
        short: 'Good morning, status, dateline, now playing, good night and more, with today filled in.',
        text: 'A new Layouts kit for the stories people post every day: your photo filling the page with the day written over it. Good morning over the week with today marked in a white box, the time over the weekday with a status, a dateline, “and just like that it’s Monday again” with a coffee sticker, now playing, weekend mode with its switch on, a location stamp, an orange film date in the corner, good night, a day count for a challenge, hello to the new month, a mood slider, and a my-week carousel with a page for every day. The day, the date and the time fill themselves in, so a story always shows today. You can write them in any text too: {weekday}, {date}, {day}, {month}, {year} and {time}.',
        try: { type: 'link', href: '/layouts?template=dy-morning&format=ig-story', label: 'Try Good morning' },
      },
      {
        icon: 'film', tone: 'violet', title: 'A smoother timeline',
        short: 'Playing and scrubbing do far less work on the page, in the studio and in Layouts.',
        text: 'The timeline was redrawing much of the page on every frame: the NEW badges’ shimmer, some page-wide style rules and the playheads moving by position. Now the badges shine a few times and settle, the playheads glide on the graphics card, and only what changed is written each frame, so playing and scrubbing use about a tenth of the page work they did. In Layouts the selection box follows an animated element without being rebuilt every frame.',
      },
      {
        icon: 'layout', tone: 'pink', title: 'Kit names fit',
        short: 'Long kit names in Layouts (Photographers) wrap instead of running into the next tile.',
        text: 'In the Layouts kit list, a long name now wraps onto two lines and its description is cut short with an ellipsis, so names like Photographers no longer run into the tile beside them.',
      },
    ],
  },
  {
    id: '2026-10-05',
    date: '2026-10-05',
    title: 'Ocean Ink, Rusted Horizons, color stories and new Layouts kits',
    summary: 'Ten watercolor Ocean Ink backgrounds and twelve textured Rusted Horizons, nine clean grid backgrounds, a CRT screen effect, the Crimson Haze group (red, black and white sweeps, four on a CRT), ten Earth backgrounds and nine new color stories: Jewel tones, Sorbet, Coastal, Café, Autumn, Winter frost, Botanical, Quiet neutrals and Y2K chrome. Seven new Layouts kits (creators, UGC, lifestyle, photographers, marketing, wellness, finance) with seamless carousels. Videos keep rendering when you close the Export window or switch tabs. And on phones: a tidier top bar, your account and the theme in the Pro window, fullscreen on iPhone, and a Studio button in Layouts.',
    items: [
      {
        icon: 'palette', tone: 'blue', title: 'Ocean Ink and Rusted Horizons',
        short: 'Ten watercolor seas in indigo and teal, and twelve textured bleeds and horizons in rust, ochre and burgundy.',
        text: 'Ocean Ink is watercolor from your references: washes of teal, indigo and slate on white paper, with dark dry edges where a wash stopped, blooms, pigment settling into the paper and specks of it. Ink Tide, Salt Coast, Sea Foam, Low Tide, Deep Water, Abyss, Rain Front, Glacier, Storm Swell and Night Harbor. In Customize: every color, the kind of wash, its size, wetness, dry edges, blooms, granulation, specks and paper, and how far the washes drift in motion. Rusted Horizons: Rust Bleed, Copper Drip, Ember Dye and Lavender Ash run down in fine vertical drips over scratched, speckled plaster; Magenta Line, Ochre Line, Golden Dusk, Desert Mirage, Burgundy Tide, Olive Fog, Sienna Field and Peach Mist are soft painted horizons on paper. In Customize: the colors, how far they bleed, the drips, softness, texture and grain.',
        presets: ['ink-tide', 'salt-coast', 'deep-water', 'night-harbor', 'rust-bleed', 'magenta-line', 'golden-dusk', 'ochre-line'],
        try: { type: 'preset', id: 'salt-coast', label: 'Open Salt Coast' },
      },
      {
        icon: 'grid', tone: 'mono', title: 'Grid paper and spec sheets',
        short: 'Light dot grids and graph paper, dark technical grids with plus marks, and a sheet lit from above.',
        text: 'Dot Grid is light grey paper with a fine grid and a soft grey dot where every 14th line crosses. Spec Sheet is a near-black page with faint lines, small plus marks where they cross and a dark glass sheet in the middle, lit from above with a fine light edge. Then their variations: Engineer Paper (blue graph paper), Dot Journal (dots on warm, textured paper), Plus Grid (a design-canvas grid), Crosshair Grid (dark, gliding slowly up the screen), Night Blueprint (navy with glowing cyan marks), White Spec Sheet (a white card on a grey page) and Dark Dot Grid. In Customize: the colors, how strong the lines are, the fine lines, the mark (plus, dot or cross) and its size, and one Grid size that keeps the marks on the lines.',
        presets: ['dot-grid', 'spec-sheet', 'engineer-paper', 'night-blueprint', 'white-spec-sheet', 'dark-dot-grid'],
        try: { type: 'preset', id: 'spec-sheet', label: 'Open Spec Sheet' },
      },
      {
        icon: 'sliders', tone: 'blue', title: 'Grid marks and a lit glass sheet',
        short: 'Plus signs, dots or crosses where grid lines cross, and glass panes lit from above.',
        text: 'Pattern has a new type, Grid marks: plus signs, dots or × crosses exactly where the lines of a grid of the same cell size cross, with their own size and a hairline width that stays crisp at any export size. Add a Grid layer with the same cell size for the lines between them. Glass panes get Top light: the pane glows along its top and darkens toward the bottom, like a sheet of dark glass under a lamp.',
        try: { type: 'section', id: 'pattern', label: 'Open Pattern' },
      },
      {
        icon: 'monitor', tone: 'pink', title: 'CRT screen',
        short: 'Your design on a picture tube up close: phosphor dots, scanlines, curved glass and a moiré.',
        text: 'Effects has a CRT screen: the design shown on an old TV, seen up close. Pick the mask (Dots like most TVs, a Trinitron grille, an arcade slot mask or an LCD), its size, scanlines, a glow that lets bright parts bloom over the gaps, a color fringe, curved glass with dark rounded corners, a moiré like a photographed screen and, in motion, a bright bar rolling down. Colors stay true: reds stay red and whites stay white.',
        try: { type: 'section', id: 'crt', label: 'Open CRT screen' },
      },
      {
        icon: 'film', tone: 'pink', title: 'Crimson Haze and Earth backgrounds',
        short: 'Eight red, black and white long-exposure sweeps (four on a CRT), and ten calm earth tones.',
        text: 'Crimson Haze is a new group from your reference: bold sweeps of black, white and red smeared like light burned into the eye, under fine grain. Crimson Haze, Red Shutter, Cold Burn and Blush Exposure, and four on a CRT screen: Pink Static, Signal Flare, Night Transmission and Scarlet Drift. Earth backgrounds are ten calm earth tones with a subtle grain: Stone, Blush Clay, Sage Valley, Dusty Mauve, Desert Sand, Terracotta Clay, Driftwood, Slate, Teal Clay and Cocoa. Plus Butter Yellow and Burgundy Velvet in Everyday.',
        presets: ['crimson-haze', 'pink-static', 'signal-flare', 'night-transmission', 'stone', 'terracotta-clay', 'teal-clay', 'cocoa'],
        try: { type: 'preset', id: 'pink-static', label: 'Open Pink Static' },
      },
      {
        icon: 'palette', tone: 'amber', title: 'Nine new color stories',
        short: 'Tone groups like Earth backgrounds, eight each: Jewel tones, Sorbet, Coastal, Café, Autumn, Winter frost, Botanical, Quiet neutrals and Y2K chrome.',
        text: 'Four new groups of calm backgrounds, eight in each, every one with its own feel. Jewel tones: deep emerald, sapphire, amethyst, ruby, topaz, peacock, tanzanite and onyx, folded like satin with a soft sheen and darker edges. Sorbet: airy pastels, from Strawberry Milk and Pistachio to Candy Cloud and Rainbow Sherbet. Coastal: sky, water and sand in soft bands, from Sea Glass and Lagoon to Harbor and Sunset Shore. Café: coffee and milk folding into each other, from Latte and Mocha Mousse to Espresso, Matcha Latte and Pumpkin Spice. Then five more: Autumn (pumpkin, maple, ochre, cranberry on fine paper), Winter frost (icy flowing bands, two by night), Botanical (green tones under a big palm, branch or monstera shadow that sways in motion), Quiet neutrals (ivory, oat, linen, greige, taupe) and Y2K chrome (pastel holographic liquid chrome with a glow and a color fringe). In Customize: each color, how evenly they blend, the velvet edge, waves or swirl, the leaf shadow, the bands and flow of the chrome, the grain and how they breathe in motion.',
        presets: ['sapphire', 'candy-cloud', 'lagoon', 'latte', 'maple-leaf', 'ivory', 'monstera', 'holo-pearl'],
        try: { type: 'preset', id: 'sapphire', label: 'Open Sapphire' },
      },
      {
        icon: 'layout', tone: 'violet', title: 'Seven new Layouts kits',
        short: 'Creators, UGC, lifestyle, photographers, marketing, wellness and finance, with the carousel styles people post now.',
        text: 'Layouts has seven new kits. Creators & social media: a note from the Notes app, a search-bar hook, a client chat, scrapbook polaroids, rates and results. UGC creators, in pink or black: a media kit, a phone with your video on it, the brands you’ve worked with, rates, ad results and a phone portfolio. Lifestyle & summer: Currently, a day in the life, a postcard, a photo dump and a bucket list. Photographers: a contact sheet with the pick circled, what to wear, packages and open dates. Social media & marketing: an analytics card, a week of posts, the best time to post, case studies and a free audit. Wellness & therapy: gentle reminders, how sessions work and myth vs fact. Finance & professionals: a newspaper front page, big numbers and money myths. Five carousels are seamless: a line, a strip of film or photos taped across the joins run on from slide to slide, so people keep swiping.',
        try: { type: 'link', href: '/layouts?carousel=lsc-dump&format=ig-carousel', label: 'Try the scrapbook carousel' },
      },
      {
        icon: 'download', tone: 'mint', title: 'Renders keep going in the background',
        short: 'Close the Export window or switch tabs while a video renders: it goes on and saves when it’s done.',
        text: 'Start a video, GIF, post or wallpaper pack and close the Export window: it keeps rendering, in the Studio and in Layouts. A small bar under the preview shows how far it is and the time left, Show opens the window again and × cancels it, and the file is saved as soon as it’s ready. It renders the design as it was when you started, so you can go on editing, and the preview keeps playing. In another tab it renders just as fast (before, a hidden tab slowed it to a crawl), and the tab’s title shows the progress, then a ✓ when it’s saved. The screen stays awake while it renders, and closing the page asks first. On iPhone, the render pauses while you’re in another app or the screen is locked, and goes on when you come back.',
      },
      {
        icon: 'phone', tone: 'violet', title: 'Better on phones',
        short: 'A tidier top bar, your account and the theme in the Pro window, fullscreen on iPhone, a Studio button in Layouts.',
        text: 'In the Studio on a phone, the account button made way so the top bar no longer crowds: Go Pro now opens with a You card at the top, with your email, plan and free exports left, Sign in or Sign out, and the Dark, Light or Auto theme. The fullscreen button works on iPhone: the preview fills the screen, the whole design shown, and × (or Escape) closes it. In Layouts, the brush button at the top goes back to the Studio, the Theme tab shows your account too, and in the app on the home screen the tabs along the bottom are no longer cut off.',
      },
    ],
  },
  {
    id: '2026-10-04',
    date: '2026-10-04',
    title: 'Dark or light, colors that move',
    summary: 'A light theme for the Studio and Layouts, colors you can keyframe, and on iPhone and iPad your pictures and videos save straight to Photos.',
    items: [
      {
        icon: 'sun', tone: 'amber', title: 'A light theme',
        short: 'Dark, Light or Auto for the Studio and Layouts, from the sun and moon button.',
        text: 'Hueloop’s panels, menus and windows now come in light as well as dark. Choose Dark, Light or Auto (it follows your device, light by day and dark at night if your phone does) with the sun and moon button in the side rail, in Theme at the bottom of Layouts’ bar on phones, or in What’s New on a phone in the Studio. Your choice is kept on this device and applies to the Studio and Layouts straight away. Only Hueloop’s own look changes: your designs, templates and exports stay exactly as they are, and the Pro and sign-in windows keep their dark look.',
      },
      {
        icon: 'key', tone: 'violet', title: 'Animate the colors',
        short: 'Keyframe a color variation, a palette or any single color: the design fades from one to the next.',
        text: 'Colors can now be keyframed like everything else. In Color variations, tap the ◆ next to the title to keep the design’s colors at the playhead, move the playhead, and pick another variation: the design fades smoothly from one to the other as it plays (in OKLab, so the colors in between stay rich). Each color in Customize has its own ◆ too, and once colors move, a palette, a harmony, Random or Reverse picked later is keyed at the playhead instead of replacing the colors for the whole loop. Tap ◆ again on a key to remove it, and Undo takes back any change. If the preview is playing when you change an animated color (or any animated setting) or tap its ◆, it stops on the moment you see, so the change is keyed right there, and the color you’re picking is never swapped back while you pick it (this used to happen on iPhone, where the picker stays open over the page).',
      },
      {
        icon: 'download', tone: 'mint', title: 'Save to Photos on iPhone',
        short: 'Exports on iPhone and iPad go to Photos, not only to Files.',
        text: 'On iPhone and iPad, Safari puts downloads in the Files app. Now, when a picture or an MP4 is ready, a window offers Save to Photos: tap it, then Save Image (or Save Video) and it lands in your Photos library. Save to Files is still there. A carousel from Layouts arrives as separate pictures, ready to post, instead of a ZIP.',
      },
    ],
  },
  {
    id: '2026-10-02',
    date: '2026-10-02',
    title: 'Hueloop as an app, and previews in the right app',
    summary: 'Hueloop is now an app on your Home Screen: add it from your browser and it opens full screen from its own icon. Layouts previews each format in its own app (TikTok, Reels, Facebook, LinkedIn, X, Pinterest, YouTube), template, page and studio thumbnails show your background again instead of black, on iPhone and iPad most of all, and empty photo frames say “Upload your photo”.',
    items: [
      {
        icon: 'phone', tone: 'violet', title: 'Hueloop as an app',
        short: 'Add Hueloop to your Home Screen and open it full screen from its own icon.',
        text: 'Hueloop now installs as an app, straight from your browser, no app store needed. On iPhone and iPad, tap Share in Safari, then Add to Home Screen; on Android, and in Chrome or Edge on a computer, choose Install app. It opens full screen from its own icon, starts in the tool you used last (Studio or Layouts), and keeps itself up to date. Phones and tablets get a small offer once in a while, and the home page has Get the app. Without a connection it shows a page of its own instead of an error; your designs and layouts stay on the device.',
      },
      {
        icon: 'eye', tone: 'blue', title: 'Previews in the right app',
        short: 'TikTok, Reels, Facebook, LinkedIn, X, Pinterest and YouTube each previewed as they really look.',
        text: 'Preview in Layouts now shows your post in the app its format is for: a TikTok on the For You page with its side buttons, caption and sound over it (so you see what they cover), an Instagram reel, a Facebook post or story, a LinkedIn post (a carousel shown as a document with its page count), an X post, a Pinterest pin with Save and more pins below, and a YouTube thumbnail in the home feed. Instagram posts, carousels and stories look as before.',
      },
      {
        icon: 'image', tone: 'mint', title: 'Backgrounds on iPhone and iPad',
        short: 'Template and page pictures showed black, on iPhone most of all. They show your background again.',
        text: 'The pictures of templates, pages and previews in Layouts, and the small thumbnails in the studio, could come out black. The one version of the shaders that draws every thumbnail stopped drawing when a design had no shadows, in browsers that build shaders in the background (Safari on iPhone and iPad among them). It draws every design again, it is checked against the design’s own drawing the first time it is used, and a picture that comes back empty is drawn again, so every picture shows your background.',
      },
      {
        icon: 'upload', tone: 'violet', title: '“Upload your photo” on empty frames',
        short: 'Black photo frames now say where your photo goes, in template cards and on the page.',
        text: 'A photo frame still waiting for your photo is plain black, which was hard to read in a small picture. Template cards (and the Layouts previews in the studio) now show an upload arrow with “Upload your photo” in it (on two or three lines in a narrow frame, just the arrow in a small one), sized to stay readable on any screen. On the page the button says “Upload your photo” too, and on phones it now fits: where the one-line button is too wide, the arrow sits above the words. It never shows in exports or in Preview.',
      },
    ],
  },
  {
    id: '2026-10-01',
    date: '2026-10-01',
    title: 'Film grain, Lumen glass, light ribbons, textures and photo collages',
    summary: 'Thirteen more presets from your references: soft pools of color on folded paper, light leaks, the lit edge of a dark planet and prism rings, with a new Pools gradient, a Prism ring, a frame-shaped vignette and a Folded paper texture to make your own. Film grain: twelve new presets of soft, out-of-focus color under heavy grain (a licking flame, a glowing wave, a chevron stroke, a moon in static) in cinematic looks, every one slowly moving. A sharper preview and better MP4 exports. Seven light and particle presets with a new Light ribbon object; Ribbon Halo and Ember Halo are open rings of fine particle strands around a bright core, turning, fraying and glittering as they move. Lumen glass: twelve new presets of glass lit from within (stacked glass pills, reeded glass over glowing circles, nested arches of light), with the Light rings and Glass stack objects and Reeded glass to make your own; Violet and Steel Reeds follow their references closely and every reeded preset moves, with its motion in Customize. Textures over any design: paper, crumpled paper, scratches, dust, old film, canvas and plaster, picked from Texture at the top of the right panel, and animated if you like. And in Layouts: more than 75 photo collages you can change, pinch to zoom photos on phones, transparent PNGs and videos, and photo adjustments that work everywhere.',
    items: [
      {
        icon: 'sparkles', tone: 'amber', title: 'Pools, light leaks, horizon arcs and prism rings',
        short: 'Thirteen presets: pools of color on folded paper, film light leaks, a planet’s lit edge, a ring of prismatic light.',
        text: 'From your newest references, each with cinematic looks of its own. Eclipse Pools (soft pools of dark, red and orange running together over teal, on folded, pebbled paper), Sodium Pools, Ultraviolet Pools and Paper Moons; Light Leak (a spectrum from navy to amber seen through a rounded film gate, in color grain), Ember Leak and Lagoon Leak; Horizon Arc (the thin lit edge of a dark planet, brightest where the light comes from), Blue Limb and Solar Rise; and Prism Ring (a thin ring pressed into a grey surface, catching the light with rainbow edges as the light goes round), Prism Noir and Prism Sand. They all move within a 12-second loop.',
        presets: ['eclipse-pools', 'light-leak', 'horizon-arc', 'prism-ring', 'ultraviolet-pools', 'solar-rise'],
        try: { type: 'preset', id: 'eclipse-pools', label: 'Open Eclipse Pools' },
      },
      {
        icon: 'cube', tone: 'mint', title: 'Pools gradient, Prism ring, frame vignette, Folded paper',
        short: 'The pieces those presets are made of, ready for your own designs.',
        text: 'Pools (in Shape): soft round pools of the gradient, the last color at each middle, that run together where they meet; add up to six and place and size each one, and in motion they wander and breathe. Prism (a Sun style in Objects): a thin raised ring lit from one side, its edges splitting into color, and Spin carries the light round it. Vignette shape Frame (in Light): the dark edge follows the picture with rounded corners, like light through a film gate. Folded (in Texture): pebbled paper folded down and across, worn white along its folds.',
        try: { type: 'section', id: 'shape', label: 'Open Shape' },
      },
      {
        icon: 'sparkles', tone: 'pink', title: 'Film grain presets',
        short: 'Soft, out-of-focus color under heavy grain: a flame, a glowing wave, a chevron, a moon in static.',
        text: 'A new group of presets, Film grain, made from your references and in cinematic colors: Ember Veil (a licking flame in cream, orange and navy), Tidal Glow (a pale glowing wave through teal), Rose Chevron (a dark stroke bent into a chevron with a rose glow) and Static Moon (a dark moon in black-and-white static), then Teal & Amber, Neon Noir, Amber Chevron, Midnight Chevron, Blood Moon, Dune Haze, Moss Film and Violet Hour. They all move slowly within a 12-second loop: the shapes drift and settle, the chevrons sway and the grain and static flicker like film, every loop seamless. Customize has their colors, warp, blur, grain, drift and an optional swirl.',
        presets: ['ember-veil', 'tidal-glow', 'rose-chevron', 'static-moon', 'neon-noir', 'midnight-chevron'],
        try: { type: 'filter', id: 'film', label: 'See Film grain' },
      },
      {
        icon: 'sparkles', tone: 'mint', title: 'Sharper preview and better MP4 exports',
        short: 'The preview stays sharp, and MP4 videos use the better encoder again.',
        text: 'Paused or in Still, the preview is now always drawn at full resolution. While playing it only lowers its resolution when frames really come late, not because a laptop saving power holds the browser to 30 frames a second. MP4 exports use your computer’s H.264 encoder again (High profile, which the software one can’t make), held to a steady bitrate so soft gradients and grain stay clean instead of turning blocky.',
      },
      {
        icon: 'sparkles', tone: 'violet', title: 'Light and particle presets',
        short: 'Crossing blue beams, a ring and a wave of twisting light strands, a stippled planet, a ring of grain.',
        text: 'Seven new presets: Blue Crossing (soft blue beams crossing in grainy light), Ribbon Halo (an open band of fine particle strands around a bright ring of light that doesn’t close either: they turn at different speeds, their ends fray, and the particles orbit and twinkle), Violet Strands (a twisted violet sheet of strands drifting across), Stipple Planet (a planet drawn in specks on crosshairs), Grain Ring (a ring of grain lit from above, the light circling it), Aqua Strands and Ember Halo (the same in fire). All of them move, and each has its colors and motion in Customize. The phone-shaped ones keep their layout on a wide canvas.',
        presets: ['ribbon-halo', 'violet-strands', 'blue-crossing', 'stipple-planet', 'grain-ring', 'ember-halo'],
        try: { type: 'preset', id: 'ribbon-halo', label: 'Open Ribbon Halo' },
      },
      {
        icon: 'cube', tone: 'amber', title: 'Light ribbon',
        short: 'A new object: fine strands of light twisting around one another, as a wave or a ring.',
        text: 'Light ribbon (in Objects) draws fine strands of light that twist around one another, across the canvas as a wave or around a ring. Where they cross, the light adds up and turns to the core color. Set the number of strands, thickness, twists, wave or wobble, an open side for a ring, dots instead of lines, haze, and particles that break the haze and fine strands into specks. A ring can also be left open, its ends tapering and fraying, and wind outward as a spiral; in motion its particles orbit and twinkle. In motion the twist flows along it, the wave rolls and a ring turns, every loop seamless.',
        try: { type: 'section', id: 'objects', add: 'ribbon', label: 'Add a light ribbon' },
      },
      {
        icon: 'sparkles', tone: 'violet', title: 'Lumen glass presets',
        short: 'Glass lit from within: stacked glass pills, reeded glass over glowing circles, arches of light.',
        text: 'A new group of presets, Lumen glass: a stack of glass pills lit from one side (in mono, ember red and mint), reeded glass stretching glowing circles into stepped, curving light (violet, steel, rose and noir with old film), nested arches of light in blue, amber and clay, a halo tunnel and frosted glass columns. Violet and Steel Reeds are built like their references: wide reeds, each magnifying a slice of the circles behind it and seen a little from one side, laid out as a phone wallpaper and kept centred on wide canvases. Each one moves: the light sweeps across the glass, the arches flow outward, the light sways behind the reeds as they slide, and Customize has the sliders for all of it (sway, slide motion, drift, float, loop length).',
        presets: ['lumen-pill-stack', 'lumen-ember-pills', 'lumen-violet-reeds', 'lumen-steel-reeds', 'lumen-blue-arches', 'lumen-halo-tunnel'],
        try: { type: 'filter', id: 'lumen', label: 'See Lumen glass' },
      },
      {
        icon: 'layers', tone: 'amber', title: 'Textures over any design',
        short: 'Paper, crumpled paper, scratches, dust, old film, canvas or plaster, and they can move.',
        text: 'Pick a texture in Texture, at the top of the right panel, and it lies over whatever preset you choose, and stays as you switch presets: fine paper, crumpled paper that catches the light, scratches, dust and hairs, old film with scratches that jump, woven canvas or plaster. Set how strong and how big it is, light or dark marks, where the light falls on creases and a paper tone. In motion it can flicker (dust and scratches jump, paper and canvas boil like hand-drawn film), drift in a slow circle, shake like film in a projector and fade in and out, every loop seamless and every slider ready to keyframe.',
        try: { type: 'section', id: 'texture', label: 'Open Texture' },
      },
      {
        icon: 'cube', tone: 'mint', title: 'Light rings, Glass stack and reeded glass',
        short: 'Two new objects and a new glass, the pieces the Lumen presets are made of.',
        text: 'Light rings: one ring of light or up to 24 nested ones, glowing inward, as full circles, arcs or stacked arches, flowing outward in motion. Glass stack: glass pills stacked one over another with lit rims, their thickness showing below, a paler top and light that sweeps across. Reeded glass (in Glass): each reed magnifies its middle and stretches the light toward its edges, seen straight on or from one side (View angle); the reeds can slide, and in motion the slide travels across them and the light behind sways.',
        try: { type: 'section', id: 'objects', add: 'pills', label: 'Add a glass stack' },
      },
      {
        icon: 'grid', tone: 'violet', title: 'Collage library',
        short: '77 photo collages for 2 to 16 photos, by how many photos they hold.',
        text: 'The Collages tab in Layouts now has 77 photo collages, in sections by how many photos they hold (2 to 16): rows and columns, one big photo with smaller ones, mosaics, slanted, wavy, zigzag and chevron cuts, slices from a point, and a heart, circle, diamond, hexagon or star in the middle. Filters show the ones with shapes, the ones with words and frames, and the ones made for stories.',
        try: { type: 'link', href: '/layouts?template=k5-heart&format=ig-post', label: 'Try the heart collage' },
      },
      {
        icon: 'sparkles', tone: 'mint', title: 'Variations',
        short: 'Pick a collage, then see variations of it and switch in one click.',
        text: 'Pick a collage and the panel on the right shows variations of it: other edges, other shapes, a photo more or fewer, mirrored, flipped or turned, and the other collages with as many photos. One click switches, and your photos stay in their frames.',
        try: { type: 'link', href: '/layouts?template=k4-grid&format=ig-post', label: 'Open a collage' },
      },
      {
        icon: 'sliders', tone: 'amber', title: 'Change any collage',
        short: 'More or fewer photos, the edges, the shape, the balance, spacing and corners.',
        text: 'Every collage in the library can be changed: add or remove photos with + and −, make the edges straight, slanted, wavy, zigzag, a chevron or a curve (and how much), pick the shape in the middle and its size, give the big photo more or less room, mirror, flip or turn it, and set the spacing, the corners (round on every shape, not only boxes) and the margin. Photos left over when there are fewer frames come back when you add frames again.',
        try: { type: 'link', href: '/layouts?template=k3-wave&format=ig-post', label: 'Try the wave collage' },
      },
      {
        icon: 'rows', tone: 'violet', title: 'Stacked strips, up to 12',
        short: 'Photos stacked in strips, from 2 up to 12, for posts and stories.',
        text: 'Photos stacked one under another in strips, now from 2 up to 12 of them: a story of your day, a recipe step by step, a whole trip. They can be columns instead, and their edges slanted or wavy like any other collage.',
        try: { type: 'link', href: '/layouts?template=k6-rows&format=ig-story', label: 'Try six strips' },
      },
      {
        icon: 'rows', tone: 'mint', title: 'Edit on a phone and see it',
        short: 'Your design fits above the open panel, and grab bars resize panels and preview.',
        text: 'On phones in Layouts, your design now shrinks to fit above the open panel, so you see every change as you make it. The panels and the settings for what you selected have a grab bar on top: drag it (or the panel’s title) up for more controls or down for a bigger design; it settles at a third, half or nearly the whole screen and remembers the size you like. Flick it down to put it away, or tap the bar to switch between half and tall. In the studio, a grab bar under the preview makes it bigger or smaller.',
        try: { type: 'link', href: '/layouts', label: 'Open Layouts' },
      },
      {
        icon: 'crop', tone: 'pink', title: 'Zoom and resize photos with your fingers',
        short: 'Pinch a photo bigger or smaller, and zoom it in its frame with a slider.',
        text: 'On phones, pinch with two fingers to make what you selected bigger or smaller; on a collage’s photo, the pinch zooms the photo in its frame instead. Move in frame brings the photo up close with a zoom slider, − and +, a button to fill the frame again and Done, so you can drag it any way and zoom in or out (on a computer the same bar is there, and scrolling zooms too). The handles are easier to catch with a finger, and the tabs at the bottom open their panel while a photo is selected.',
        try: { type: 'link', href: '/layouts?template=k4-grid&format=ig-post', label: 'Open a collage' },
      },
      {
        icon: 'palette', tone: 'blue', title: 'No background: a plain color',
        short: 'White, cream, gray, black or any color instead of a background design.',
        text: 'The Background panel in Layouts now starts with a plain color for when you want no design behind your page: white, cream, light gray, charcoal, black, or any color you pick. It is the exact color (no grain, glow or movement), the text turns dark or light to stay readable, and you can change the color later under Adjust.',
        try: { type: 'link', href: '/layouts', label: 'Open Layouts' },
      },
      {
        icon: 'image', tone: 'violet', title: 'Transparent PNG',
        short: 'Export PNGs with no background: only your photos, text, shapes and icons.',
        text: 'In Layouts’ Export, turn on Transparent background under PNG and the pictures leave the background out: what you put on the page is all there is, see-through around it, ready to go over a video, a slide or another design. The preview shows the see-through part as gray squares.',
        try: { type: 'link', href: '/layouts', label: 'Open Layouts' },
      },
      {
        icon: 'phone', tone: 'amber', title: 'No more zooming by accident',
        short: 'A double tap or a pinch no longer zooms the whole page in the studio and Layouts.',
        text: 'On phones and tablets the studio and Layouts stay at their size: tapping a button twice, pinching, or tapping a small field on an iPhone no longer zooms the whole page (pinching the design in Layouts still sizes and zooms it). In the Layouts timeline, bars and keyframes follow your finger, a bar of something not selected yet moves on the first try, and selecting something keeps the timeline in view (Settings brings up its settings).',
        try: { type: 'link', href: '/layouts', label: 'Open Layouts' },
      },
      {
        icon: 'image', tone: 'pink', title: 'Photos you can really adjust',
        short: 'Brightness, contrast and the rest now work on iPhone and iPad, plus hue, fade, vignette and grain.',
        text: 'On iPhone, iPad and Safari, a photo’s brightness, contrast, saturation, black and white and blur did nothing; they work everywhere now, and so do soft glow shapes. New: hue, a matte fade, a vignette and film grain, a Reset button, Show the whole photo or fill the frame, and Frame to photo, which gives the frame the photo’s shape. In a collage, Photo width and Photo height make one photo bigger (the photos beside it make room), and a photo keeps its adjustments when you change the collage.',
        try: { type: 'link', href: '/layouts?template=k4-grid&format=ig-post', label: 'Open a collage' },
      },
      {
        icon: 'film', tone: 'violet', title: 'Transparent videos',
        short: 'Export videos with no background: a see-through WebM, or every frame as a PNG.',
        text: 'Turn on Transparent background under Video in Layouts’ Export: your animated text, photos and shapes move over nothing. A WebM video plays see-through in Chrome, Edge and Firefox, on websites, in Canva and OBS; PNG frames (every frame, numbered, in a ZIP) go into Premiere, After Effects, DaVinci Resolve or Final Cut as an image sequence.',
        try: { type: 'link', href: '/layouts', label: 'Open Layouts' },
      },
      {
        icon: 'sliders', tone: 'blue', title: 'Sliders that go as far as you need',
        short: 'A preset’s values are never cut back by a slider, and objects can be much bigger.',
        text: 'Some presets use values beyond what their sliders showed (Phantom Arc’s second moon is 1.46, its slider stopped at 1.2), and touching the slider cut them back. Now a slider grows to hold its value with room to go further, you can type a value past its end, keyframes take those values too, and an object’s size goes up to 2.5. While a keyframed design plays, the tabs for its objects, patterns, text, shadows and shapes now take the first click (they were rebuilt several times a second, which could swallow a tap).',
        try: { type: 'preset', id: 'aura-phantom-arc', label: 'Open Phantom Arc' },
      },
      {
        icon: 'film', tone: 'mint', title: 'Sharper video exports',
        short: 'Videos use the browser’s software encoder, which keeps to the quality asked for.',
        text: 'Many devices’ hardware video encoders spend far fewer bits than asked on soft gradients, and the video came out blocky and smeared. Exports from the studio and Layouts now use the browser’s software encoder where it has one (an export isn’t live, so it can take its time), and the hardware one only where it doesn’t.',
        try: { type: 'link', href: '/studio', label: 'Open the studio' },
      },
    ],
  },
  {
    id: '2026-09-30',
    date: '2026-09-30',
    title: 'Layouts: posts, stories and carousels',
    summary: 'A new part of Hueloop for social media, on your moving backgrounds: templates, kits for nine lines of work with bold signature designs, your own brand kit, photo collages, animation with keyframes, videos, 3D shapes, 3D letters and 99 fonts. And in the studio: shadows of leaves, windows, detailed plants and objects, or your own picture.',
    items: [
      {
        icon: 'layout', tone: 'violet', title: 'Layouts',
        short: 'Posts, stories and carousels for every app, on backgrounds that move.',
        text: 'Pick where you are posting (Instagram, TikTok, LinkedIn, Facebook, X, Pinterest or YouTube), start from a template, add your photos and your words, and export. Every part can be changed, and the background can move.',
        try: { type: 'link', href: '/layouts', label: 'Open Layouts' },
      },
      {
        icon: 'contrast', tone: 'amber', title: 'Shadows',
        short: 'Shadows of leaves, windows, detailed plants and objects, or your own picture.',
        text: 'A new Shadows layer in the studio casts soft shadows over any design, as if the light came through palm fronds, a leafy branch, monstera leaves, a window, blinds, an arched window or a whole arcade, or a garden trellis, or past a shape like a #, a star, an asterisk or a triangle. Sixteen detailed silhouettes cast true-to-life shadows: a fern, pampas, eucalyptus, olive, banana and fan palm leaves, monstera, a trailing vine, grass, ginkgo, tulips in a vase, dried flowers, a window grille, lace, a pendant lamp and a wine glass. Or use your own picture: a PNG cut-out, or a photo of something on a plain background, casts its outline. Move, turn and size each one, make it softer (as if it were farther from the wall) or darker, and watch it sway in the breeze in a seamless loop. Mix soft and sharp ones for depth.',
        try: { type: 'section', id: 'shadows', label: 'Open Shadows' },
      },
      {
        icon: 'image', tone: 'mint', title: 'Shadow play presets',
        short: 'Twenty-three light-and-shadow backgrounds, from ferns to floating 3D shapes.',
        text: 'Twenty-three backgrounds of light and shadow, with room for your words: Palm Grid (a white wall with a dotted grid, palm shadows and a big soft #), Depth Marks, Fern Depth (ferns at three depths over graph paper), Floating Plus and Glass Ring (a 3D object hovering over grid paper with its shadow below), Eucalyptus, Pampas Hour, Tulip Still Life, Vine Wall, Meadow Dusk, Fan Palm Noon, Wine Hour, Arch Light, Sun Arcade, Moon Arch, Garden Trellis, Blush Shapes, Blueprint Palms, Window Light, Monstera Blinds, Noir Blinds, Golden Palms and Shadow Geometry. Every leaf, window, object and shape in them can be moved and changed.',
        presets: ['palm-grid', 'fern-depth', 'floating-plus', 'pampas-hour', 'depth-marks'],
        try: { type: 'preset', id: 'palm-grid', label: 'Try Palm Grid' },
      },
      {
        icon: 'text', tone: 'violet', title: '3D letters',
        short: 'Text that stands off the page like letters on a wall, with its own shadow.',
        text: 'Text in Layouts can now stand off the page like letters on a wall: give it depth, with its sides in a color of their own, and a shadow on the background that falls the way you choose. Four new text styles use them (Wall letters, Paper letters, Floating and Retro 3D), and two new templates, Shadow wall and Paper letters, come on the shadow backgrounds. Find them under 3D when a text is selected.',
        try: { type: 'link', href: '/templates/instagram-post', label: 'See the templates' },
      },
      {
        icon: 'brand', tone: 'mint', title: 'Your brand kit',
        short: 'Your logo, colors and fonts in every template, on every device.',
        text: 'Add your logo, colors and fonts once in the new Brand panel in Layouts. Every template you pick is then built in your fonts and your main color, with your logo in a free corner (in white or black where its own colors wouldn’t show) and your name and handle filled in. Put your brand on a layout you already made in one click, keeping your words and photos. Signed in, your kit is the same on every device.',
        try: { type: 'link', href: '/layouts', label: 'Set up your brand' },
      },
      {
        icon: 'globe', tone: 'violet', title: 'Template pages',
        short: 'Every template by line of work and by format, one click from Layouts.',
        text: 'Browse every template by line of work (fitness, beauty, salons, restaurants, real estate and more) and by format (Instagram posts, stories and carousels, TikTok, YouTube thumbnails, LinkedIn carousels, Pinterest pins and photo collages). One click opens a template in Layouts, ready for your photos.',
        try: { type: 'link', href: '/templates/', label: 'Browse templates' },
      },
      {
        icon: 'comment', tone: 'mint', title: 'Contact us',
        text: 'Share an idea, report a bug or ask a question from the new Contact button at the bottom of the side rail, in the studio and in Layouts (on phones: in this window, below). Bug reports can include the technical details that help us fix things fast, and if you leave your email we’ll write back.',
        try: { type: 'tool', id: 'contact', label: 'Contact us' },
      },
      {
        icon: 'gift', tone: 'mint', title: 'Layouts is free',
        text: 'Every template, kit, background and export option in Layouts is free to use, with no mark on your posts. Free accounts get 2 exports a day (a whole carousel counts as one); Pro exports are unlimited.',
        try: { type: 'link', href: '/layouts', label: 'Make a post' },
      },
      {
        icon: 'pages', tone: 'pink', title: 'Carousels',
        text: 'Choose how many pages. Carousel templates build a cover, content pages and an end page, with page numbers that update themselves. Turn on Seamless and one background runs across every page, with photos that cross from one page to the next.',
        try: { type: 'link', href: '/layouts', label: 'Make a carousel' },
      },
      {
        icon: 'grid', tone: 'violet', title: 'Photo collages',
        text: 'Collages for 2 to 12 photos: grids, mosaics, strips, masonry, a film strip, a polaroid pile, a scrapbook and a mood board in your background’s colors. Add several photos at once and they fill the frames in order, drag one photo onto another to swap them, and set the spacing, corners and margin with a slider. Or start a new layout as a collage.',
        try: { type: 'link', href: '/layouts', label: 'Make a collage' },
      },
      {
        icon: 'grid', tone: 'pink', title: 'Collages made for stories',
        text: 'Ten more collages designed for 9:16 first: diagonal and slanted splits, a photo booth strip, My week with a label for each day, a magazine cover, a title band, a gallery wall, Top three, a checkerboard of photos and words, and a scattered photo dump. Pick “For stories” to see them, and on a story they come first.',
        try: { type: 'link', href: '/layouts', label: 'Make a story' },
      },
      {
        icon: 'sparkles', tone: 'pink', title: 'Beauty & makeup kit',
        text: 'Templates for makeup artists, skincare brands, salons, lash and brow studios and nail techs: new launches, before and after, get the look, AM and PM routines, price lists, open booking days, offers, client reviews, tips, shade ranges, key ingredients, this or that, giveaways, meet the artist and a lookbook, plus tutorial, routine, review and services carousels. They come with soft serif and script type, and pastel, peach, gold and velvet backgrounds. Pick it when you start a new layout, or at the top of Templates.',
        try: { type: 'link', href: '/layouts', label: 'Open the kit' },
      },
      {
        icon: 'layout', tone: 'amber', title: 'Kits for eight more lines of work',
        text: 'Hair & nails, Food & café, Fitness & coaching, Real estate, Fashion & boutique, Weddings & events, Small business & coaches, and Travel: about a dozen page templates and two carousels each, in their own type, colors and backgrounds. Menus and price lists, opening hours, class schedules, itineraries and wedding timelines, open houses and save-the-dates, key facts for a listing or a trip budget, offers, reviews, tips, lookbooks, polls and open booking days. Pick one under Kits in Templates, or with Made for when you start a layout.',
        try: { type: 'link', href: '/layouts', label: 'Browse the kits' },
      },
      {
        icon: 'sparkles', tone: 'pink', title: 'Bold signature designs for every kit',
        text: 'Each kit now opens with designs in the style people save for that line of work. Fitness goes bold and cinematic: huge leaning capitals, words echoed in outline, photos cut on the diagonal, a movie poster, a new PR, a class drop, a sale and a weekly-split carousel, on new red-lit and stage-light backgrounds. Their photos leave room for the background, so it shows (and changes) behind the words. Food gets retro sign lettering and a black and white daily paper; real estate a quiet-luxury listing and a Sold poster; fashion a magazine cover and an editorial crop; weddings an oversized date and a photo invite; business a bento grid and a big statement; travel a postcard with a stamp and a retro poster; beauty and salons a word behind the photo.',
        try: { type: 'link', href: '/layouts', label: 'See the new designs' },
      },
      {
        icon: 'text', tone: 'violet', title: 'Outlined, hollow and slanted text',
        text: 'Give any text an outline in its own color, make the letters hollow (just the outline), or lean them forward like italic in any font, box and all. Find them under Outline and Slant when a text is selected.',
      },
      {
        icon: 'layout', tone: 'blue', title: 'Layouts in the studio',
        text: 'The studio’s Layouts button now shows what it makes: real templates drawn on the design you are working on, the format to start in (post, story, carousel, square, thumbnail or pin) and the kits. Pick one and it opens in Layouts with your design as the background. The same, bigger, is in the new Layouts panel in the side rail.',
        try: { type: 'tool', id: 'layouts', label: 'Open the Layouts panel' },
      },
      {
        icon: 'motion', tone: 'violet', title: 'Animation and keyframes',
        text: 'Make text, photos, shapes and icons come in (fade, rise, slide, zoom, pop, blur, wipe, typewriter or word by word), go out, or float, pulse, sway and spin while the page plays. Open Animate for a timeline: drag the bars to change when and how fast, animate a whole page in one click, or add keyframes and move things at other moments to give them a path. Preview plays it, and video exports carry it, even on a still background.',
        try: { type: 'link', href: '/layouts', label: 'Animate a layout' },
      },
      {
        icon: 'image', tone: 'blue', title: 'Your photos and videos in any frame',
        text: 'Template frames are plain black until your photo goes in, and say “Upload photo”: click it to put yours in. Upload or drop photos and videos, put them in boxes, circles, arches, pills or hearts, move and zoom them inside their frames, and adjust brightness, contrast, warmth, black and white and more.',
      },
      {
        icon: 'video', tone: 'pink', title: 'Videos',
        text: 'MP4, MOV or WebM clips up to 250 MB and 3 minutes play right in their frames. Pick the part to play (up to 60 seconds), and video exports carry it frame by frame, with its sound. Everything stays in your browser.',
      },
      {
        icon: 'cube', tone: 'blue', title: '3D shapes',
        text: 'Twelve 3D shapes in glass, chrome, clay or rainbow film: they bend and mirror your background, and turn as it plays. Move, size and roll them on the page like anything else.',
      },
      {
        icon: 'text', tone: 'amber', title: '99 fonts',
        text: 'Popular fonts from Inter, Poppins and Playfair to Bebas Neue, Pacifico and Permanent Marker, with a picker that shows each in its own letters, grouped by kind and searchable. Twenty ready-made text styles use them.',
      },
      {
        icon: 'text', tone: 'mint', title: 'Templates that stay readable',
        text: 'Page templates lay themselves out for each shape and pick dark or light text for the part of the background each line sits on. Change the background and the text colors follow. Your name, handle and website fill themselves in.',
      },
      {
        icon: 'download', tone: 'amber', title: 'Ready for every app',
        text: 'A PNG or JPG per page, a numbered ZIP for carousels, a PDF for LinkedIn document posts, or MP4 video with the background moving. The app areas of stories and reels are marked, and on phones files go straight to the share sheet.',
      },
      {
        icon: 'sliders', tone: 'mono', title: 'Backgrounds from the studio',
        text: 'Every preset is a background, with its colors and controls in Layouts. For more, open a background in the studio and bring it back with one click, or send any studio design to Layouts from its Layouts button or panel.',
      },
    ],
  },
  {
    id: '2026-09-29',
    date: '2026-09-29',
    title: '3D symbols, 12 new presets and palette previews',
    summary: 'Everything that arrived on September 29, in one place.',
    items: [
      {
        icon: 'grid', tone: 'mint', title: '8 new presets with background marks',
        text: 'In the spirit of Blue Signal, each with its own drawn marks and objects: Radar Sweep, Plus Field, Asterisk Pop, Hash Night, Star Drift, Swiss Grid, Orbit Lines and HUD Frame.',
        presets: ['radar-sweep', 'plus-field', 'asterisk-pop', 'hash-night', 'swiss-grid', 'orbit-lines'],
        try: { type: 'filter', id: 'new', label: 'See the New presets' },
      },
      {
        icon: 'sparkles', tone: 'violet', title: 'Four presets from your references',
        text: 'Ember Ribbon, a flowing ribbon of fine lines with drifting dust; Green Glow, a soft grainy glow; Glass Beam, a beam of light bent by a glass disc; and Dot Horizon, a quiet field of dots under a moving wave line.',
        presets: ['ember-ribbon', 'green-glow', 'glass-beam', 'dot-horizon'],
        try: { type: 'filter', id: 'new', label: 'See the New presets' },
      },
      {
        icon: 'cube', tone: 'blue', title: '3D + * # and ★',
        text: 'Plus, asterisk, hash and star join the 3D shapes, in glass, chrome, clay or pearl. Roundness makes their arms thicker and softer.',
        try: { type: 'section', id: 'objects', add: 'shape3d', label: 'Add a 3D shape' },
      },
      {
        icon: 'curve', tone: 'pink', title: 'Dots with a wave edge',
        text: 'In Dots, Wave edge keeps the dots below (or above) a wavy line that moves like a sound wave. Set its height, how tall and detailed the waves are, how soft the edge is and how many times it rolls per loop.',
        try: { type: 'preset', id: 'dot-horizon', label: 'Try Dot Horizon' },
      },
      {
        icon: 'film', tone: 'amber', title: 'A faster, smoother studio',
        text: 'Designs now draw several times faster, so motion stays smooth and sharp: each design is drawn with only the features it uses. The studio opens about twice as fast, the preset list appears at once, and the glow behind the panels, the thumbnails and the glass panels no longer make the page wait for the graphics card while the preview plays. When you pick a palette, a color variation or another preset, the glow drifts to the new colors instead of flashing, and the design itself changes at once.',
        try: { type: 'section', id: 'colors', label: 'Open Colors' },
      },
      {
        icon: 'grid', tone: 'mint', title: 'Tidier preset categories',
        text: 'Clean now holds only light, calm, minimal designs; darker ones like Dusk Lens and Blue Signal moved to Glass and Sun & space. Two new categories: 3D, every design built around a 3D object, and Neon, glowing lines and light on dark. Every tab was checked, so each preset sits where it looks like it belongs.',
        try: { type: 'filter', id: 'clean', label: 'See Clean presets' },
      },
      {
        icon: 'image', tone: 'blue', title: 'See each palette before you pick it',
        text: 'The palettes of Sky, Aurora, Flow, Retro, Mist, Watercolor, Silk and Skyline show as small previews of your design in those colors, drawn with your current settings. The one in use has a check.',
        try: { type: 'preset', id: 'garden-wash', label: 'Try Garden Wash' },
      },
      {
        icon: 'film', tone: 'mono', title: 'Smoother loops',
        text: 'A few presets whose colors flowed a fraction of a cycle per loop now flow whole cycles, so the end of the loop leads straight back into the start.',
      },
    ],
  },
  {
    id: '2026-09-28',
    date: '2026-09-28',
    title: 'A big update: 3D shapes, eight new styles and color tools',
    summary: 'Everything that arrived on September 28, in one place.',
    items: [
      {
        icon: 'sparkles', tone: 'violet', title: 'Five new presets',
        text: 'Dusk Lens, a glass ball holding the horizon; Voice Orb, ribbons of light in dark glass; Spectrum Eclipse; Event Horizon, a black hole in grainy light; and Wave Sphere, a sphere of dots folding like cloth.',
        presets: ['dusk-lens', 'voice-orb', 'spectrum-eclipse', 'event-horizon', 'wave-sphere'],
        try: { type: 'filter', id: 'new', label: 'See the New presets' },
      },
      {
        icon: 'cloud', tone: 'blue', title: 'Eight new styles',
        text: 'Sky (drifting clouds), Aurora (curtains of light over a starry night), Flow, Retro, Mist (mountain ranges in haze), Watercolor (washes of paint on paper), Silk (draped fabric) and Skyline (a city with lit windows and a reflection). Each has one preset in Styles, and its other palettes are its color variations: Blue Sky at golden hour, at night or in a storm. Pick them in Shape, with their own controls.',
        presets: ['blue-sky', 'northern-lights', 'blue-ridge', 'garden-wash', 'city-dusk'],
        try: { type: 'filter', id: 'styles', label: 'See the Styles' },
      },
      {
        icon: 'cube', tone: 'blue', title: '3D shapes',
        text: 'A sphere, donut, cube, pill, gem and more, in glass (it bends the design behind it), chrome (it mirrors it), clay or pearl, with a soft shadow. They spin, tumble or rock without a jump when the loop starts again.',
        try: { type: 'section', id: 'objects', add: 'shape3d', label: 'Add a 3D shape' },
      },
      {
        icon: 'shapes', tone: 'pink', title: 'Shapes',
        text: 'Lines, arrows, rectangles, circles, corner brackets, crosses, stars, squiggles and arcs, clean or hand-drawn. Draw them right on the canvas, and let them draw themselves on, pulse, blink, drift or wiggle.',
        try: { type: 'section', id: 'shapes', label: 'Open Shapes' },
      },
      {
        icon: 'tag', tone: 'pink', title: 'Color names and contrast',
        text: 'Colors, above the canvas, tags every color with a name, its hex code and how white and black text read on it (AAA, AA, AA+ or Fail); click one to copy it. Contrast shades the parts of the design where text would be hard to read.',
        try: { type: 'tool', id: 'labels', label: 'Show color names' },
      },
      {
        icon: 'copy', tone: 'blue', title: 'Copy, Figma and palette cards',
        text: 'Copy the image (Ctrl+Shift+C) to paste anywhere, export SVG for Figma with the picture and your text as separate layers, or download a palette card with every color’s name, codes and contrast.',
        try: { type: 'export', tab: 'image', label: 'Open Image export' },
      },
      {
        icon: 'globe', tone: 'mint', title: 'Your design as a web page',
        text: 'The live wallpaper can be a whole web page: your headline, a line of text and a button over the moving design, in one HTML file.',
        try: { type: 'export', tab: 'wallpaper', label: 'Make a web page' },
      },
      {
        icon: 'sliders', tone: 'violet', title: 'More text',
        text: 'Add titles, names, dates and small labels next to the main text, each with its own font, size, color, rounded label and place. Drag the numbered handles on the canvas to move them.',
        try: { type: 'section', id: 'text', label: 'Open Text' },
      },
      {
        icon: 'dice', tone: 'amber', title: 'Surprise within a style',
        text: 'Under the palettes of each new style, one click for another palette, new settings and a new seed of the same style.',
        try: { type: 'section', id: 'shape', label: 'Open Shape' },
      },
      {
        icon: 'palette', tone: 'mono', title: '14 mono palettes',
        text: 'Film Noir, Hard Contrast, Graphite, Pearl, Selenium, Cyanotype, Charcoal & Cream, Mocha, Gold Leaf, Sage, Slate, Deep Teal, Dusty Rose and Plum. They keep your lights and darks and turn everything to one tone.',
        try: { type: 'palettes', group: 'mono', label: 'Open Mono palettes' },
      },
      {
        icon: 'grid', tone: 'mint', title: '12 clean presets',
        text: 'Blue Signal, Sketchbook, Glass Donut, Chrome Pill, Clay Pair, Soap Orb, Gem Light, Editorial, Neon Outline, Soft Horizon, Studio Gray and Blueprint.',
        try: { type: 'filter', id: 'clean', label: 'See Clean presets' },
      },
      {
        icon: 'globe', tone: 'blue', title: 'New looks for objects',
        text: 'Planet has a Voice surface (a dark glass orb with flowing ribbons of light), Sun has a Window style that shows your design through a round opening, the lens orb has Edge bend, Globe 3D particles fold in Waves, and black holes can draw their light as thin loops.',
        try: { type: 'preset', id: 'voice-orb', label: 'Try Voice Orb' },
      },
      {
        icon: 'image', tone: 'amber', title: 'Drop a photo for its colors',
        text: 'Drop a photo on “Colors from a picture” to take its palette. Trying palettes one after another no longer darkens the design.',
        try: { type: 'section', id: 'colors', label: 'Open Colors' },
      },
      {
        icon: 'bell', tone: 'amber', title: 'This window',
        text: 'Everything new in Hueloop, in one place. A dot on the What’s new button tells you when something arrives, and NEW badges mark fresh features for a few weeks.',
      },
    ],
  },
  {
    id: '2026-09-27',
    date: '2026-09-27',
    title: 'Motion bar on top, Copy prompt',
    items: [
      {
        icon: 'film', tone: 'violet', title: 'A motion bar above the canvas',
        text: 'A ruler with seconds, back to the start, jump to the previous or next keyframe, and how many times the loop plays.',
      },
      {
        icon: 'copy', tone: 'blue', title: 'Copy prompt',
        text: 'Every code format has a Copy prompt button that copies an AI prompt describing your design.',
        try: { type: 'export', tab: 'code', label: 'Open Code export' },
      },
    ],
  },
  {
    id: '2026-09-26',
    date: '2026-09-26',
    title: 'A new studio',
    items: [
      {
        icon: 'sparkles', tone: 'pink', title: 'Liquid glass',
        text: 'Panels, menus and windows are frosted glass lit by a soft copy of your design, so the studio takes on its colors.',
      },
      {
        icon: 'search', tone: 'blue', title: 'Preset browser',
        text: 'Search by name, category or color, and browse one row per category, with favorites first.',
        try: { type: 'filter', id: 'all', label: 'Browse presets' },
      },
      {
        icon: 'send', tone: 'amber', title: 'Make a post',
        text: 'Pick where it is going (Instagram, TikTok, YouTube and more) and get the right size, length and file type.',
        try: { type: 'export', tab: 'post', label: 'Make a post' },
      },
      {
        icon: 'dice', tone: 'mint', title: 'Remix',
        text: 'A new take on any design within its own controls, colors and seeds, in one click.',
      },
      {
        icon: 'globe', tone: 'violet', title: 'Prism Orb, Light Slab, Prism Streaks',
        text: 'A crystal ball splitting light, a 3D block of dots, and sharp diagonal streaks of prism light.',
        presets: ['prism-orb', 'light-slab', 'prism-streaks'],
      },
    ],
  },
  {
    id: '2026-09-25',
    date: '2026-09-25',
    title: 'Accounts, code export and a home page',
    items: [
      { icon: 'user', tone: 'violet', title: 'Accounts', text: 'Sign in with your email to keep favorites and saved designs on every device.' },
      { icon: 'code', tone: 'blue', title: 'Code export', text: 'CSS, Tailwind, SVG, React, SwiftUI, Flutter, design tokens, an embed and AI prompts.' },
      { icon: 'palette', tone: 'pink', title: 'Color variations', text: 'Every preset in up to seven other color families, with a live thumbnail each.' },
      { icon: 'sparkles', tone: 'amber', title: 'Sparks and Everyday presets', text: 'Rising sparkles, and calm backgrounds for phones, desktops, calls and slides.' },
    ],
  },
  {
    id: '2026-09-24',
    date: '2026-09-24',
    title: 'Hueloop is born',
    items: [
      { icon: 'curve', tone: 'violet', title: 'Curves, mesh and eight shape modes', text: 'Sculpt how color flows with X and Y curves, or drag mesh points on the canvas.' },
      { icon: 'key', tone: 'amber', title: 'Keyframes and waves', text: 'Animate almost anything, with seamless loops for video and live wallpapers.' },
      { icon: 'globe', tone: 'blue', title: 'Objects, glass and layers', text: 'Suns, black holes, bubbles, halos, light lines, glass panes, patterns, dots, pictures and text.' },
    ],
  },
];

export const LATEST = RELEASES[0].id;

export function formatDate(iso) {
  const d = new Date(`${iso}T12:00:00Z`);
  return d.toLocaleDateString('en', { month: 'long', day: 'numeric', year: 'numeric', timeZone: 'UTC' });
}

const SEEN_KEY = 'hueloop:seenRelease';
export function hasUnseen() {
  try {
    return localStorage.getItem(SEEN_KEY) !== LATEST;
  } catch {
    return false;
  }
}
export function markSeen() {
  try {
    localStorage.setItem(SEEN_KEY, LATEST);
  } catch {
    /* storage unavailable */
  }
}
