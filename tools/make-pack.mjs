// Makes a pack of backgrounds to sell (on Gumroad): one private HTML file that, opened on a computer
// with a graphics card, makes every 4K video and picture of the pack and saves them as ZIP files,
// with the shop page's covers, preview video and words beside them (tools/packs/maker.js, the pack
// itself in tools/packs/new-year.mjs).
//
//   node tools/make-pack.mjs            (needs Playwright with Chromium, and the internet for fonts)
//
// Everything goes to tools/packs/out/, which is not committed: this site serves its whole
// repository, and that file makes 4K videos for anyone who opens it. The covers (covers/*.jpg) and
// the preview video (preview.mp4, preview.mov) are put in out/new-year/ beforehand when there are any.

import * as esbuild from 'esbuild';
import { chromium } from 'playwright';
import http from 'http';
import fs from 'fs';
import path from 'path';

const root = path.resolve(path.dirname(new URL(import.meta.url).pathname), '..');
const OUT = path.join(root, 'tools/packs/out/new-year');
fs.mkdirSync(path.join(OUT, 'covers'), { recursive: true });
const b64 = (f) => fs.readFileSync(f).toString('base64');

// ---------------------------------------------------------------- fonts, kept in the file

const UA = 'Mozilla/5.0 (Windows NT 10.0; Win64; x64) AppleWebKit/537.36 (KHTML, like Gecko) Chrome/140.0 Safari/537.36';
async function fontCss(family) {
  const file = path.join(OUT, `font-${family.replace(/\W+/g, '-')}.css`);
  if (!fs.existsSync(file)) {
    const css = await (await fetch(`https://fonts.googleapis.com/css2?family=${family}&display=block`, { headers: { 'user-agent': UA } })).text();
    // The Latin part is all the pack's words need.
    const faces = css.split('/* ').filter((x) => x.startsWith('latin */')).map((x) => x.slice(8).trim());
    let out = '';
    for (const face of faces) {
      const url = face.match(/url\((https:[^)]+)\)/)[1];
      const data = Buffer.from(await (await fetch(url)).arrayBuffer()).toString('base64');
      out += `${face.replace(url, `data:font/woff2;base64,${data}`)}\n`;
    }
    if (!out) throw new Error(`No font for ${family}`);
    fs.writeFileSync(file, out);
  }
  return fs.readFileSync(file, 'utf8');
}
const instrument = await fontCss('Instrument+Serif:ital@0;1');
const bebas = await fontCss('Bebas+Neue');
const inter = `@font-face{font-family:Inter;font-weight:300 900;src:url(data:font/woff2;base64,${b64(path.join(root, 'fonts/inter-latin.woff2'))}) format('woff2')}`;
const outfit = `@font-face{font-family:Outfit;font-weight:300 900;src:url(data:font/woff2;base64,${b64(path.join(root, 'fonts/outfit-latin.woff2'))}) format('woff2')}`;
// The app looks for these links before it asks Google for a font.
const fontLinks = [['instrument', instrument], ['bebas', bebas]].map(([id, css]) => `<link rel="stylesheet" data-font="${id}" href="data:text/css;base64,${Buffer.from(css).toString('base64')}">`).join('\n');

// ---------------------------------------------------------------- the live countdown and the guide

const TYPES = { '.html': 'text/html', '.js': 'text/javascript', '.mjs': 'text/javascript', '.css': 'text/css', '.woff2': 'font/woff2', '.json': 'application/json', '.webp': 'image/webp' };
const server = http.createServer((q, res) => {
  const f = path.join(root, decodeURIComponent(q.url.split('?')[0]));
  if (!f.startsWith(root) || !fs.existsSync(f) || !fs.statSync(f).isFile()) return res.writeHead(404).end();
  res.writeHead(200, { 'content-type': TYPES[path.extname(f)] || 'application/octet-stream' });
  fs.createReadStream(f).pipe(res);
}).listen(0, '127.0.0.1');
await new Promise((r) => server.once('listening', r));
const base = `http://127.0.0.1:${server.address().port}`;
const exe = ['/opt/pw-browsers/chromium', process.env.CHROMIUM_PATH].find((p) => p && fs.existsSync(p) && fs.statSync(p).isFile());
const browser = await chromium.launch({ ...(exe ? { executablePath: exe } : {}), args: ['--use-gl=angle', '--use-angle=swiftshader', '--enable-unsafe-swiftshader', '--ignore-gpu-blocklist'] });
const page = await browser.newPage();
await page.goto(`${base}/offline.html`);
let live = await page.evaluate(async () => {
  const [{ SCENE_PRESETS }, { hydrate, clone }, { exportHTML }, { fontsReady }] = await Promise.all(['/js/presets.js', '/js/state.js', '/js/export.js', '/js/layers.js'].map((u) => import(u)));
  const s = hydrate(clone(SCENE_PRESETS.find((p) => p.id === 'ny-countdown').state));
  s.name = 'Live countdown to the New Year';
  await fontsReady(s);
  const out = await exportHTML(s, {});
  return (out.blob || out).text();
});
// Its serif comes with it, so it works with no internet: the app looks for this link before it asks Google.
live = live.replace('</head>', `<link rel="stylesheet" data-font="instrument" href="data:text/css;base64,${Buffer.from(instrument).toString('base64')}">\n</head>`);
if (!live.includes('data-font="instrument" href="data:')) throw new Error('the live countdown has no head to put its font in');

const { PRODUCT, CLIPS, FILM } = await import('./packs/new-year.mjs');
const { GUIDE, LICENSE } = await import('./packs/guide.mjs');
await page.setContent(GUIDE({ fonts: instrument + inter + outfit, clips: CLIPS, film: FILM }), { waitUntil: 'load' });
await page.evaluate(() => document.fonts.ready);
await page.pdf({ path: path.join(OUT, 'Start here.pdf'), format: 'A4', printBackground: true, margin: { top: 0, right: 0, bottom: 0, left: 0 } });
await browser.close();
server.close();
fs.writeFileSync(path.join(OUT, 'Live countdown.html'), live);
fs.writeFileSync(path.join(OUT, 'License.txt'), LICENSE);

// ---------------------------------------------------------------- the code, in one script

const js = await esbuild.build({
  entryPoints: [path.join(root, 'tools/packs/maker.js')],
  bundle: true, format: 'iife', minify: true, write: false, target: 'es2022', charset: 'utf8', legalComments: 'none', logLevel: 'warning',
  define: { 'import.meta.url': 'document.baseURI' },
  plugins: [{
    // Two parts of the exporter the site keeps to itself: exact colors for each frame of a video.
    name: 'exporter-parts',
    setup(b) {
      b.onLoad({ filter: /[\\/]js[\\/]export\.js$/ }, (a) => ({ contents: `${fs.readFileSync(a.path, 'utf8')}\nexport { frameI420, I420_COLOR_SPACE };\n`, loader: 'js' }));
    },
  }],
});
const code = js.outputFiles[0].text.replaceAll('</script', '<\\/script');

const COVER_LABELS = { '1': 'Cover 1 (first)', '2': 'Cover 2', '3': 'Cover 3', '4': 'Cover 4', '5': 'Cover 5', thumbnail: 'Thumbnail (square)' };
const coverDir = path.join(OUT, 'covers');
const pictures = fs.readdirSync(coverDir).filter((f) => f.endsWith('.jpg')).sort().map((f) => {
  const id = f.replace('.jpg', '').replace('cover-', '');
  return { name: f, label: COVER_LABELS[id] || f, type: 'image/jpeg', square: id === 'thumbnail', data: b64(path.join(coverDir, f)) };
});
const videos = ['preview.mp4', 'preview.mov'].filter((f) => fs.existsSync(path.join(OUT, f))).map((f) => ({ name: f, data: b64(path.join(OUT, f)) }));
const assets = JSON.stringify({ guide: b64(path.join(OUT, 'Start here.pdf')), license: LICENSE, live, pictures, videos }).replaceAll('<', '\\u003c');

const { PAGE } = await import('./packs/page.mjs');
const html = PAGE({ fonts: instrument + inter + outfit, fontLinks, assets, code, product: PRODUCT });
const file = path.join(OUT, 'Hueloop New Year pack.html');
fs.writeFileSync(file, html);
console.log(`${path.relative(root, file)}  ${(html.length / 1e6).toFixed(1)} MB  (${pictures.length} pictures, ${videos.length} videos)`);
