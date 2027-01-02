// The pack's one-page guide (Start here.pdf) and its license, for the people who buy it.

export const LICENSE = `NEW YEAR FIREWORKS · LICENSE

Thank you for buying this pack from Hueloop (hueloop.app).

YOU CAN
- use the videos, images and the live countdown in your own projects and in projects for clients,
  personal or commercial: videos, ads, social posts, streams, events, screens, websites, apps,
  presentations and prints
- use them in as many projects as you like, for as long as you like
- cut, crop, recolor and combine them with your own work
- share the finished work anywhere, with or without a credit

PLEASE DON'T
- sell, give away or share the files themselves, changed or not
- put them in another pack, template, stock library, wallpaper app or NFT
- register them as a logo or trademark, or claim you made them

The license is for one person or one company, and your team can use it on your projects. The files
stay the property of Hueloop. They come as they are, without a guarantee for a special purpose.

Questions: hueloop.app/support
`;

export const GUIDE = ({ fonts, clips, film }) => `<!doctype html><html><head><meta charset="utf-8"><title>New Year Fireworks: start here</title><style>${fonts}
@page { size: A4; margin: 0; }
* { box-sizing: border-box; margin: 0; }
body { width: 210mm; height: 296mm; padding: 17mm 18mm 13mm; color: #1b1712; background: #fbf7ee; font: 400 10.4pt/1.5 Inter, sans-serif; display: flex; flex-direction: column; }
h1 { font: 400 46pt/0.95 'Instrument Serif', serif; letter-spacing: -0.02em; }
.sub { margin-top: 3mm; font-size: 11.5pt; color: #6d6354; }
.rule { flex: none; height: 1.1mm; margin: 7mm 0 6mm; border-radius: 1mm; background: linear-gradient(90deg, #14102a, #7a2850 45%, #e2a24a); }
.cols { display: grid; grid-template-columns: 1fr 1fr; gap: 6mm 10mm; }
h2 { margin-bottom: 1.6mm; font: 400 18pt/1.1 'Instrument Serif', serif; }
p + p { margin-top: 1.6mm; }
ol { padding-left: 5mm; } li + li { margin-top: 0.8mm; }
b { font-weight: 650; }
.list { columns: 2; padding: 0; list-style: none; font-size: 9.6pt; line-height: 1.65; }
.license { margin-top: 7mm; padding: 5.5mm 6mm; border-radius: 4mm; background: #f1e8d6; font-size: 9.8pt; }
.license .cols { gap: 3mm 8mm; }
footer { margin-top: auto; padding-top: 5mm; display: flex; justify-content: space-between; font-size: 9pt; color: #6d6354; }
a { color: inherit; }
</style></head><body>
<h1>Start here</h1>
<p class="sub">New Year Fireworks: ${clips.length} looping backgrounds, wide and tall, and a countdown to ${film.year}.</p>
<div class="rule"></div>
<div class="cols">
  <section><h2>Loop a video</h2><p>Every numbered background runs from its last frame straight into its first. Put copies one after another and there is no visible cut. For a full minute, use five or six.</p><p>In CapCut, Premiere Pro and Final Cut, duplicate the clip. In After Effects, use Interpret Footage and Loop. In OBS, tick Loop.</p></section>
  <section><h2>Play the countdown</h2><p><b>${film.file}</b> is ${film.count + film.finale} seconds long. It counts from ${film.count} to 1, flashes, then holds ${film.year} for ${film.finale} seconds and fades to black.</p><p>Press play at <b>23:59:50</b> and the flash lands on midnight.</p></section>
  <section><h2>The live countdown</h2><p>Open <b>Live countdown.html</b> in a browser and press F11 for full screen. It shows the time left to midnight on that computer’s clock, and needs no internet.</p><p>In OBS: add a Browser source, tick Local file and choose it. Set the size to 1920 × 1080.</p></section>
  <section><h2>Which file to use</h2><ol><li><b>Wide</b>: videos, YouTube, TVs, projectors, streams.</li><li><b>Tall</b>: stories, reels, TikTok, phones.</li><li><b>Images</b>: thumbnails, posts, slides, wallpapers.</li></ol><p>The videos have no sound, so you can add your own music.</p></section>
  <section style="grid-column:1/-1"><h2>In the pack</h2><ul class="list">${clips.map((c, i) => `<li>${String(i + 1).padStart(2, '0')} ${c.file}</li>`).join('')}<li>${String(clips.length + 1).padStart(2, '0')} ${film.file}</li></ul></section>
</div>
<div class="license"><h2>What you can do with them</h2><div class="cols"><p><b>Yes:</b> your own work and client work, personal or commercial, in as many projects as you like. No credit needed.</p><p><b>No:</b> selling or sharing the files themselves, changed or not, alone or in another pack, template or stock library.</p></div><p style="margin-top:2mm">The full license is in License.txt.</p></div>
<footer><span>Want other colors? Open these backgrounds at <a href="https://hueloop.app/backgrounds/collection/newyear">hueloop.app/backgrounds/collection/newyear</a></span><span>Made with Hueloop</span></footer>
</body></html>`;
