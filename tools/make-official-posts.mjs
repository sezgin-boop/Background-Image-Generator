// Makes Hueloop's own posts on the community wall (functions/api/community, kind "made"): each of
// our sample photos with an Edit look on it, drawn by Edit's own engine, as the picture people see
// (pictures/community/hueloop-<slug>.webp, under the size a shared picture may be), and the look as Edit shares it ("e=" + the Stylize
// settings that differ from a fresh start), so Try this look works as on anyone's post. It writes
// js/community-official.js, which the server reads to put them on the wall under @hueloop.
//
//   cd tools && npm ci              (once)
//   node tools/make-official-posts.mjs

import { chromium } from 'playwright';
import http from 'http';
import fs from 'fs';
import path from 'path';
import { createHash } from 'crypto';

const root = path.resolve(path.dirname(new URL(import.meta.url).pathname), '..');

// Newest first on the wall. `src` is the photo when it isn't the sample itself.
const POSTS = [
  { slug: 'jellyfish-city', sample: 'jelly-city', look: 'sky-letters', name: 'Jellyfish city', description: 'Giant jellyfish glowing over a city at night, with Sky letters on their light.' },
  { slug: 'planet-sea', sample: 'planet-sea', look: 'underwater', name: 'Planet sea', description: 'A car sinking into a dark sea under a rising planet, seen as if under water.' },
  { slug: 'moon-stairs', sample: 'moon-stairs', look: 'light-dots', name: 'Moon stairs', description: 'A staircase of light rising out of the sea into the moon, its light turned into dots.' },
  { slug: 'monolith', sample: 'monolith', look: 'night-screen', name: 'Monolith', description: 'A mirror monolith holding a galaxy on the salt flats at dawn, soft as a night screen.' },
  { slug: 'sky-whale', sample: 'whale', look: 'sky-letters', name: 'Sky whale', description: 'A whale gliding through sunset clouds over a lighthouse, the sky written in letters.' },
  { slug: 'rings-of-light', sample: 'rings', look: 'light-trails', name: 'Rings of light', description: 'Rings of light spiralling over a flower field, with long light trails.' },
  { slug: 'door-to-the-stars', sample: 'door', look: 'aura-haze', name: 'Door to the stars', description: 'An open door on a flower hill with the night sky inside it, in a violet haze.' },
  { slug: 'falling', sample: 'falling', look: 'glow-crosses', name: 'Falling', description: 'An astronaut falling through deep blue water toward the light, with glowing crosses.' },
  { slug: 'sunflowers', sample: 'sunflowers', look: 'sunset-map', name: 'Sunflowers', description: 'An astronaut among giant sunflowers, in sunset tones.' },
  { slug: 'floating-island', sample: 'island', look: 'light-dots', name: 'Floating island', description: 'A floating island with a pond and a tree over the dunes, with light dots.' },
  { slug: 'glass-sphere', sample: 'sphere', look: 'light-trails', name: 'Glass sphere', description: 'A glass sphere of light over oak hills at golden hour, with light trails.' },
  { slug: 'cloud-train', sample: 'monorail', look: 'sky-letters', name: 'Cloud train', description: 'A monorail crossing a sea of pink clouds at dawn, the sky in letters.' },
];
const idOf = (slug) => createHash('sha1').update(`hueloop:${slug}`).digest('hex').slice(0, 12);

const TYPES = { '.html': 'text/html; charset=utf-8', '.js': 'text/javascript', '.css': 'text/css', '.json': 'application/json', '.png': 'image/png', '.webp': 'image/webp', '.jpg': 'image/jpeg' };
const server = http.createServer((q, r) => {
  const c = decodeURIComponent(q.url.split('?')[0]);
  const p = path.join(root, c);
  if (c.includes('..') || !fs.existsSync(p) || !fs.statSync(p).isFile()) {
    r.writeHead(404);
    return r.end();
  }
  r.writeHead(200, { 'Content-Type': TYPES[path.extname(p)] || 'application/octet-stream' });
  fs.createReadStream(p).pipe(r);
});
await new Promise((r) => server.listen(0, '127.0.0.1', r));
const BASE = `http://127.0.0.1:${server.address().port}`;
const exe = ['/opt/pw-browsers/chromium', process.env.CHROMIUM_PATH].find((p) => p && fs.existsSync(p) && fs.statSync(p).isFile());
const browser = await chromium.launch({ ...(exe ? { executablePath: exe } : {}), args: ['--use-gl=angle', '--use-angle=swiftshader', '--enable-unsafe-swiftshader', '--ignore-gpu-blocklist'] });
const page = await browser.newPage({ viewport: { width: 400, height: 300 } });
page.on('pageerror', (e) => console.error(`  ${e.message}`));
await page.goto(`${BASE}/privacy.html`);

const OUT = path.join(root, 'pictures', 'community');
fs.mkdirSync(OUT, { recursive: true });
const made = [];
for (const p of POSTS) {
  const r = await page.evaluate(async (p) => {
    const { Stylize } = await import('/js/edit/art/stylize.js');
    const { artDefaults, hydrateArt } = await import('/js/edit/art/data.js');
    const { withPreset, presetIsPro, presetById } = await import('/js/edit/art/presets.js');
    const im = new Image();
    im.src = `/samples/edit/${p.sample}.webp`;
    await im.decode();
    const W = im.naturalWidth;
    const H = im.naturalHeight;
    const src = document.createElement('canvas');
    src.width = W;
    src.height = H;
    src.getContext('2d').drawImage(im, 0, 0);
    const art = withPreset(artDefaults(), p.look);
    const out = new Stylize().render(src, art, { width: W, height: H, time: 1.2, loop: 6, scale: 0, id: p.slug });
    const c = document.createElement('canvas');
    c.width = W;
    c.height = H;
    const g = c.getContext('2d');
    g.fillStyle = '#000';
    g.fillRect(0, 0, W, H);
    g.drawImage(out, 0, 0);
    // The look as Edit shares it (js/edit/app.js encodeLook).
    const SKIP = ['areaPts', 'areaPaint', 'areaLights', 'play', 'freeze', 'preset'];
    const d = hydrateArt(null);
    const diff = {};
    for (const k of Object.keys(d)) if (!SKIP.includes(k) && JSON.stringify(art[k]) !== JSON.stringify(d[k])) diff[k] = art[k];
    let bin = '';
    for (const b of new TextEncoder().encode(JSON.stringify(diff))) bin += String.fromCharCode(b);
    return {
      // As small as a shared picture has to be (the server keeps it in the database): as Edit's sharePicture.
      pic: [0.86, 0.78, 0.68, 0.56].map((q) => c.toDataURL('image/webp', q)).find((u) => u.length < 400 * 1024) || c.toDataURL('image/webp', 0.44),
      w: W, h: H, base: art.style, pro: presetIsPro(presetById(p.look)),
      data: `e=${btoa(bin).replace(/\+/g, '-').replace(/\//g, '_').replace(/=+$/, '')}`,
    };
  }, p);
  const file = `hueloop-${p.slug}.webp`;
  fs.writeFileSync(path.join(OUT, file), Buffer.from(r.pic.split(',')[1], 'base64'));
  made.push({ id: idOf(p.slug), name: p.name, description: p.description, pic: `/pictures/community/${file}`, w: r.w, h: r.h, base: r.base, pro: r.pro, data: r.data });
  console.log(`  ${p.name}: ${r.w} × ${r.h}, ${(fs.statSync(path.join(OUT, file)).size / 1e3).toFixed(0)} KB, look ${r.data.length} characters`);
}
await browser.close();
server.close();

fs.writeFileSync(path.join(root, 'js', 'community-official.js'), `// Hueloop's own creator profile and posts on the community, made by tools/make-official-posts.mjs
// (don't edit the posts by hand: change the list there and run it again). The server
// (functions/api/community) puts them on the wall once each, under @hueloop, a handle nobody else
// can take, copying each picture from the site into the database as if it had been shared (so the
// wall works the same for them); the pages show a check beside that name. A post taken down on
// /stats stays down.

export const OFFICIAL = {
  userId: 'hueloop-official',
  handle: 'hueloop',
  name: 'Hueloop',
  bio: 'Looks and pictures from the Hueloop team, made with Hueloop Edit. Try any look on your own photo.',
  links: { website: 'https://hueloop.app' },
  avatar: '/icons/icon-192.png',
};

/** When they were posted: the first is the newest (a minute apart, so the wall keeps this order). */
export const OFFICIAL_POSTED = ${Date.UTC(2026, 11, 6, 18)};

export const OFFICIAL_POSTS = ${JSON.stringify(made, null, 2).replace(/"([a-z]+)":/g, '$1:').replace(/"/g, "'")};
`);
console.log(`  → js/community-official.js (${made.length} posts)`);
