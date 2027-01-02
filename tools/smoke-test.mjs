// A quick check of the whole site in a real browser, run on every pull request (and before shipping):
// every main page and app opens without an error or a missing file, the studio draws its background
// and downloads an image, Layouts makes a post on a background from a link, Edit opens, the After
// Effects panel draws on its own (as a preview), and a background page plays its preview. It serves the site itself, the way Cloudflare Pages does (clean
// URLs, no server functions: /api/ answers 404, as when accounts aren't set up, so exports are
// counted in the browser).
//
//   cd tools && npm ci && npx playwright install chromium     (once)
//   node tools/smoke-test.mjs [--headed] [--only=studio]
//
// Exits with an error (and says what failed) if anything is wrong. Screenshots of failures go to
// tools/smoke-results/.

import { chromium } from 'playwright';
import http from 'http';
import fs from 'fs';
import path from 'path';

const root = path.resolve(path.dirname(new URL(import.meta.url).pathname), '..');
const OUT = path.join(root, 'tools', 'smoke-results');
const args = process.argv.slice(2);
const only = args.find((a) => a.startsWith('--only='))?.slice(7);

// ---------------------------------------------------------------- a static server like Pages

const TYPES = { '.html': 'text/html; charset=utf-8', '.js': 'text/javascript', '.mjs': 'text/javascript', '.css': 'text/css', '.json': 'application/json', '.svg': 'image/svg+xml', '.png': 'image/png', '.jpg': 'image/jpeg', '.webp': 'image/webp', '.xml': 'application/xml', '.txt': 'text/plain', '.webmanifest': 'application/manifest+json', '.woff2': 'font/woff2', '.ico': 'image/x-icon' };
function resolve(urlPath) {
  const clean = decodeURIComponent(urlPath.split('?')[0]);
  if (clean.includes('..')) return null;
  const p = path.join(root, clean);
  const tries = clean.endsWith('/') ? [path.join(p, 'index.html')] : [p, `${p}.html`, path.join(p, 'index.html')];
  return tries.find((f) => fs.existsSync(f) && fs.statSync(f).isFile()) || null;
}
const server = http.createServer((req, res) => {
  if (req.url.startsWith('/api/')) {
    // Not JSON: the app then knows accounts aren't set up, and counts free exports itself.
    res.writeHead(404, { 'Content-Type': 'text/plain' });
    return res.end('No server functions here');
  }
  // _redirects: every community address is the one page.
  const file = /^\/community\/./.test(req.url) ? path.join(root, 'community.html') : resolve(req.url);
  if (!file) {
    res.writeHead(404, { 'Content-Type': 'text/plain' });
    return res.end('Not found');
  }
  res.writeHead(200, { 'Content-Type': TYPES[path.extname(file)] || 'application/octet-stream' });
  fs.createReadStream(file).pipe(res);
});
await new Promise((r) => server.listen(0, '127.0.0.1', r));
const BASE = `http://127.0.0.1:${server.address().port}`;

// ---------------------------------------------------------------- the browser

const exe = ['/opt/pw-browsers/chromium', process.env.CHROMIUM_PATH].find((p) => p && fs.existsSync(p) && fs.statSync(p).isFile());
const browser = await chromium.launch({
  headless: !args.includes('--headed'),
  ...(exe ? { executablePath: exe } : {}),
  args: ['--use-gl=angle', '--use-angle=swiftshader', '--enable-unsafe-swiftshader', '--ignore-gpu-blocklist'],
});
const failures = [];
const passed = [];
let current = null; // the window the running check opened

/** Open `url` in a fresh window; every error and missing file in it is a failure of `name`. */
async function open(name, url, { before, ...opts } = {}) {
  const ctx = await browser.newContext({ viewport: { width: 1360, height: 860 }, acceptDownloads: true, ...opts });
  const page = await ctx.newPage();
  if (before) await before(page);
  const problems = [];
  page.on('pageerror', (e) => problems.push(`error: ${e.message}`));
  page.on('console', (m) => {
    // Missing files are reported below with their address; these are the same, without it.
    if (m.type() === 'error' && !/Failed to load resource/.test(m.text())) problems.push(`console: ${m.text().slice(0, 300)}`);
  });
  page.on('response', (r) => {
    const u = new URL(r.url());
    if (r.status() >= 400 && u.origin === BASE && !u.pathname.startsWith('/api/')) problems.push(`${r.status()} ${u.pathname}`);
  });
  page.on('requestfailed', (r) => {
    const u = new URL(r.url());
    // Fonts and other sites aren't ours to check (and there may be no network).
    if (u.origin === BASE && !/net::ERR_ABORTED/.test(r.failure()?.errorText || '')) problems.push(`failed ${u.pathname}`);
  });
  current = { page, ctx, problems };
  await page.goto(BASE + url, { waitUntil: 'load', timeout: 60000 });
  return current;
}

async function test(name, fn) {
  if (only && !name.includes(only)) return;
  const t = Date.now();
  current = null;
  let opened;
  try {
    await fn();
    opened = current;
    if (opened?.problems.length) throw new Error(opened.problems.join('\n    '));
    passed.push(`${name} (${((Date.now() - t) / 1000).toFixed(1)} s)`);
    console.log(`ok    ${name}`);
  } catch (e) {
    opened = current;
    failures.push(`${name}\n    ${e.message.split('\n')[0]}${opened?.problems.length ? `\n    ${opened.problems.join('\n    ')}` : ''}`);
    console.log(`FAIL  ${name}: ${e.message.split('\n')[0]}`);
    if (opened?.page) {
      fs.mkdirSync(OUT, { recursive: true });
      await opened.page.screenshot({ path: path.join(OUT, `${name.replace(/\W+/g, '-')}.png`) }).catch(() => {});
    }
  } finally {
    await opened?.ctx.close().catch(() => {});
  }
}

/** True once the canvas matching `sel` shows more than one color (it was drawn). */
const drawn = (page, sel) => page.waitForFunction((s) => {
  // The canvas is read in a frame asked for from a timer (the check runs on one), so the read comes
  // after the page's own drawing in that frame. A WebGL canvas read before the page has drawn it
  // again is empty, and whether a check that ran every frame came before or after the page's
  // drawing was down to which of the two had started first.
  const seen = (window.__drawn ||= {});
  requestAnimationFrame(() => {
    const c = document.querySelector(s);
    if (!c || !c.width) return;
    const t = document.createElement('canvas');
    t.width = 24;
    t.height = 24;
    const x = t.getContext('2d');
    x.drawImage(c, 0, 0, 24, 24);
    const d = x.getImageData(0, 0, 24, 24).data;
    let min = 765;
    let max = 0;
    for (let i = 0; i < d.length; i += 4) {
      const v = d[i] + d[i + 1] + d[i + 2];
      min = Math.min(min, v);
      max = Math.max(max, v);
    }
    if (max - min > 12) seen[s] = true;
  });
  return seen[s] === true;
}, sel, { timeout: 45000, polling: 200 });

// ---------------------------------------------------------------- the checks

for (const [name, url] of [
  ['page: privacy', '/privacy.html'],
  ['page: terms', '/terms.html'],
  ['page: stats', '/stats'],
  ['page: templates', '/templates/'],
  ['page: template kit', '/templates/fitness'],
  ['page: backgrounds hub', '/backgrounds/'],
  ['page: background collection', '/backgrounds/collection/glass'],
  ['page: plugins', '/plugins'],
  ['page: wallpapers', '/wallpapers'],
  ['page: community', '/community'],
  ['page: a community creator', '/community/@someone'],
  ['page: Figma panel', '/plugin'],
]) {
  await test(name, async () => {
    const o = await open(name, url);
    await o.page.waitForTimeout(1500);
    return o;
  });
}

await test('home', async () => {
  const o = await open('home', '/');
  await drawn(o.page, '#hero-canvas');
  const href = await o.page.getAttribute('#hero-start', 'href');
  if (!/^\/studio\?preset=/.test(href || '')) throw new Error(`Start creating goes to ${href}, not a preset in the studio`);
  return o;
});

await test('background page plays', async () => {
  const o = await open('background page', '/backgrounds/aura-phantom-arc');
  await o.page.waitForSelector('.bg-stage.live', { timeout: 45000 });
  return o;
});

await test('studio: draws and downloads an image, and the For Claude still', async () => {
  const o = await open('studio', '/studio');
  await drawn(o.page, '#view');
  await o.page.click('#export');
  const button = o.page.getByRole('button', { name: /Download image/ });
  await button.waitFor({ timeout: 15000 });
  const [download] = await Promise.all([o.page.waitForEvent('download', { timeout: 60000 }), button.click()]);
  const file = await download.path();
  const size = file ? fs.statSync(file).size : 0;
  if (size < 10000) throw new Error(`the downloaded image is only ${size} bytes`);
  // For Claude: the brief names the two files, and the still downloads under its name.
  await o.page.click('.xnav-claude');
  const brief = await o.page.textContent('.claude-brief');
  if (!/-loop\.mp4/.test(brief) || !/-still\.png/.test(brief)) throw new Error('the For Claude brief doesn’t name the loop and the still');
  const [still] = await Promise.all([o.page.waitForEvent('download', { timeout: 60000 }), o.page.getByRole('button', { name: /Download still/ }).click()]);
  if (!/-still\.png$/.test(still.suggestedFilename())) throw new Error(`the still downloaded as ${still.suggestedFilename()}`);
  return o;
});

// A Halftone preset (the Dots layer on paper, with the Line shape) opens from a link and draws.
await test('studio: a Halftone preset draws', async () => {
  const o = await open('studio halftone', '/studio?preset=ht-sage-lines');
  await drawn(o.page, '#view');
  // The Halftone group is in the preset list, with the preset in it.
  if (!(await o.page.locator('.filter-chip:has-text("Halftone"), .cat-chip:has-text("Halftone"), button:has-text("Halftone")').count())) throw new Error('no Halftone group in the presets');
  return o;
});

// The New Year countdown (fireworks, and words that tick) opens from a link, draws and moves on.
await test('studio: an Afterlight preset has its own variations, and the groups their scenes', async () => {
  const o = await open('studio afterlight', '/studio?preset=af-soft-eclipse');
  await o.page.locator('.var-chip:has-text("Blood moon")').first().waitFor({ timeout: 20000 });
  await o.page.locator('.var-chip:has-text("Blood moon")').first().click();
  await o.page.waitForFunction(() => document.querySelector('.var-chip.active')?.textContent.includes('Blood moon'), null, { timeout: 5000 });
  const plain = () => [...document.querySelectorAll('.cat-strip [data-cat]')].filter((b) => !['all', 'favorites'].includes(b.dataset.cat) && !b.style.getPropertyValue('--art').startsWith('url(')).map((b) => b.dataset.cat);
  await o.page.waitForFunction(`(${plain})().length === 0`, null, { timeout: 10000 }).catch(async () => {
    throw new Error(`groups without a picture: ${(await o.page.evaluate(plain)).join(', ')}`);
  });
  return o;
});

// Afterbloom's flowers are pictures the style paints with: they load, and another flower takes their place.
await test('studio: an Afterbloom preset draws its real flowers, and swaps them', async () => {
  const o = await open('studio afterbloom', '/studio?preset=ab-dusk-garden');
  await drawn(o.page, '#view');
  const [own, none, daisy] = await o.page.evaluate(async () => {
    const { SCENE_PRESETS } = await import('/js/presets.js');
    const { hydrate, clone } = await import('/js/state.js');
    const { renderPixels } = await import('/js/export.js');
    const { fontsReady } = await import('/js/layers.js');
    const sum = async (edit) => {
      const s = hydrate(clone(SCENE_PRESETS.find((p) => p.id === 'ab-dusk-garden').state));
      s.effects.grain = 0;
      edit(s.style.garden);
      await fontsReady(s);
      const { data } = renderPixels(s, 90, 160, 0.1);
      return Array.from(data).filter((_, i) => i % 97 === 0);
    };
    return [await sum(() => {}), await sum((k) => { k.size = 0.1; k.cx = 9; }), await sum((k) => { k.flower = 'daisy'; })];
  });
  const far = (a, b) => a.reduce((t, v, i) => t + Math.abs(v - b[i]), 0) / a.length;
  if (far(own, none) < 8) throw new Error(`no flowers in the picture (${far(own, none).toFixed(1)})`);
  if (far(own, daisy) < 2) throw new Error(`daisies changed nothing (${far(own, daisy).toFixed(1)})`);
  // An exported live page carries its flowers inside, and the code that hands them to the renderer.
  const inside = await o.page.evaluate(async () => {
    const { SCENE_PRESETS } = await import('/js/presets.js');
    const { hydrate, clone } = await import('/js/state.js');
    const { exportHTML } = await import('/js/export.js');
    const r = await exportHTML(hydrate(clone(SCENE_PRESETS.find((p) => p.id === 'ab-dusk-garden').state)));
    const html = typeof r === 'string' ? r : await (r.blob || r).text();
    return [(html.match(/"img-pic-petals-[a-z]+":"data:image/g) || []).length, html.includes('M_frame.prepareFrame(r')];
  });
  if (inside[0] !== 2 || !inside[1]) throw new Error(`the live page lacks its flowers (${inside.join(', ')})`);
  return o;
});

await test('studio: the New Year countdown draws and ticks', async () => {
  const o = await open('studio countdown', '/studio?preset=ny-countdown');
  await drawn(o.page, '#view');
  const [now, eve, one] = await o.page.evaluate(async () => {
    const { resolveText } = await import('/js/layers.js');
    return [resolveText('{countdown}'), resolveText('{countdown}', new Date(2026, 11, 31, 23, 59, 50)), resolveText('{count}', new Date(), { t: 0.95, duration: 10 })];
  });
  if (!/^(\d+d )?\d\d:\d\d:\d\d$/.test(now) || eve !== '00:00:10' || one !== '1') throw new Error(`the countdown says ${now}, ${eve} and ${one}`);
  return o;
});

// Accounts set up but nobody signed in (a guest): the export goes ahead at once, with the mark, and
// right after the download a card offers a free sign-in to lose it.
await test('studio: a guest exports at once, with the mark, then is asked to sign in', async () => {
  const o = await open('studio guest', '/studio', {
    before: (page) => page.route('**/api/account/me', (r) => r.fulfill({ status: 200, contentType: 'application/json', body: JSON.stringify({ signedIn: false, accounts: true }) })),
  });
  await drawn(o.page, '#view');
  await o.page.click('#export');
  const button = o.page.getByRole('button', { name: /Download image/ });
  await button.waitFor({ timeout: 15000 });
  const line = await o.page.locator('.export-foot .quota-line').first().textContent();
  if (!/No account needed/.test(line || '')) throw new Error(`the line under Export says “${line}”`);
  const [download] = await Promise.all([o.page.waitForEvent('download', { timeout: 60000 }), button.click()]);
  const file = await download.path();
  if (!file || fs.statSync(file).size < 10000) throw new Error('no image downloaded');
  await o.page.locator('.guest-ask').waitFor({ timeout: 10000 });
  const used = await o.page.evaluate(() => JSON.parse(localStorage.getItem('hueloop:usage') || '{}').day);
  if (used !== 1) throw new Error(`the guest’s export was counted as ${used}`);
  return o;
});

await test('studio: a palette on keyframed colors keys only the playhead', async () => {
  // Colors keyed at 0, a different look at 0.5 by hand, then a cinematic palette picked at 0.5:
  // the look at 0 must stay (a palette used to repaint every keyframe), the one at 0.5 changes.
  const { page } = await open('keys', '/terms.html');
  const r = await page.evaluate(async () => {
    const { Store, defaultState } = await import('/js/state.js');
    const { createKeys } = await import('/js/ui/keys.js');
    const { PALETTES, applyPalette } = await import('/js/palettes.js');
    const { animate } = await import('/js/keyframes.js');
    const ui = { loopT: 0 };
    const store = new Store(defaultState());
    store.keys = createKeys({ store, ui });
    const paths = store.keys.colorPaths();
    store.keys.toggleMany(paths, { label: 'All colors' });
    ui.loopT = 0.5;
    store.setMany(Object.fromEntries(paths.slice(0, 2).map((p) => [p, '#00ff88'])));
    const at = (t) => JSON.stringify(paths.map((p) => p.split('.').reduce((o, k) => o?.[k], animate(store.state, t))));
    const a0 = at(0);
    const a5 = at(0.5);
    store.keys.applyMany((s) => applyPalette(s, PALETTES.find((p) => p.group === 'film')), { path: 'gradient.stops' });
    return { first: at(0) === a0, playhead: at(0.5) !== a5 };
  });
  if (!r.first) throw new Error('the palette changed the keyframe at 0 too');
  if (!r.playhead) throw new Error('the palette didn’t change the colors at the playhead');
});

await test('layouts: a post on a background from a link', async () => {
  const o = await open('layouts', '/layouts?bg=cloud-dancer');
  await o.page.getByText('Square post').first().click({ timeout: 30000 });
  await o.page.locator('text=Cloud Dancer >> visible=true').first().waitFor({ timeout: 30000 });
  return o;
});

await test('after effects panel: draws, and offers a new comp outside After Effects', async () => {
  const o = await open('after effects', '/ae');
  await drawn(o.page, '#canvas');
  await o.page.locator('#insert:has-text("Download loop")').waitFor({ timeout: 15000 });
  const label = await o.page.textContent('#host-label');
  if (!/After Effects/.test(label)) throw new Error(`the panel says it is ${label}`);
  const res = await o.page.textContent('.pl-renders');
  if (!/1920×1080 · 30 fps/.test(res)) throw new Error(`a new HD comp renders ${res}`);
  // Customize: the design's own sliders, and its loop length changes what is rendered.
  await o.page.click('.pl-tab[data-tab="customize"]');
  await o.page.locator('.pl-cz-slider', { hasText: 'Loop length' }).locator('input').fill('20');
  if (!/20 s loop/.test(await o.page.textContent('.pl-renders'))) throw new Error('the loop length in Customize doesn’t reach the render');
  return o;
});

await test('edit: opens', async () => {
  const o = await open('edit', '/edit');
  await o.page.waitForTimeout(3000);
  return o;
});

await test('edit: Stylize draws a style and a preset on the sample photo', async () => {
  const o = await open('edit stylize', '/edit?sample');
  await o.page.waitForFunction(() => document.body.classList.contains('has-media'), null, { timeout: 30000 });
  // A sample opens on the styles (clicking Stylize again would close the panel).
  await o.page.waitForFunction(() => document.body.classList.contains('art-open'), null, { timeout: 15000 });
  await o.page.click('.ed-art-tile:has(.ed-art-label:text-is("ASCII")) .ed-art-pick');
  await o.page.waitForSelector('.ed-frame.art-on', { timeout: 15000 });
  await drawn(o.page, '.ed-art-canvas');
  // Original colors is on: under the letters every part of the photo keeps its color and light (and
  // without it, ASCII is white on black).
  const shift = () => o.page.evaluate(() => {
    const small = (sel) => {
      const c = document.createElement('canvas');
      c.width = c.height = 8;
      const x = c.getContext('2d');
      x.imageSmoothingQuality = 'high';
      x.drawImage(document.querySelector(sel), 0, 0, 8, 8);
      return x.getImageData(0, 0, 8, 8).data;
    };
    const a = small('.ed-canvas');
    const b = small('.ed-art-canvas');
    return a.reduce((n, v, i) => n + (i % 4 === 3 ? 0 : Math.abs(v - b[i])), 0) / 192;
  });
  const kept = await shift();
  await o.page.click('.ed-art-keep:visible');
  await o.page.waitForTimeout(600);
  const own = await shift();
  await o.page.click('.ed-art-keep:visible');
  await o.page.waitForTimeout(400);
  if (kept > 9 || own < kept * 2) throw new Error(`Original colors: the photo moved by ${kept.toFixed(1)} with it on, ${own.toFixed(1)} with it off`);
  // A preset adds the finish (a second pass); Tune then shows the style's own settings.
  await o.page.click('.ed-art-tabs .seg-btn[data-t="presets"]');
  await o.page.click('.ed-art-tile:has(.ed-art-label:text-is("Arcade cabinet")) .ed-art-pick');
  await o.page.waitForTimeout(500);
  await drawn(o.page, '.ed-art-canvas');
  // (On a wide screen Tune has its own panel on the right; on a narrow one it is a tab.)
  await o.page.click('.ed-art-tabs .seg-btn[data-t="tune"]:visible');
  await o.page.locator('.ed-art-title:has-text("PICO-8")').waitFor({ timeout: 10000 });
  // Only in part of the picture: Where › Circle draws the style through a mask (one more pass).
  await o.page.click('.ed-art-tabs .seg-btn[data-t="styles"]:visible');
  await o.page.click('.ed-art-tile:has(.ed-art-label:text-is("Pixel stretch")) .ed-art-pick');
  await o.page.locator('.ed-art-title:has-text("Pixel stretch")').waitFor({ timeout: 10000 });
  await o.page.click('.section[data-id="art-where"] .seg-btn[data-v="circle"]');
  await o.page.waitForTimeout(400);
  await drawn(o.page, '.ed-art-canvas');
  // A Pro style shows the unlock window, with Go Pro only: the style isn't put on.
  await o.page.click('.ed-art-tile:has(.ed-art-label:text-is("Bars")) .ed-art-pick');
  await o.page.locator('.unlock-back.show .unlock-title:has-text("Bars")').waitFor({ timeout: 10000 });
  if (await o.page.locator('.unlock-try').count()) throw new Error('the unlock window still offers to try');
  await o.page.keyboard.press('Escape');
  await o.page.waitForTimeout(300);
  if (await o.page.locator('.ed-art-title:has-text("Bars")').count()) throw new Error('a Pro style was put on without Pro');
  return o;
});

await test('studio on a phone', async () => {
  const o = await open('studio phone', '/studio', { viewport: { width: 390, height: 844 }, isMobile: true, hasTouch: true, deviceScaleFactor: 2 });
  await o.page.waitForTimeout(4000);
  return o;
});

await browser.close();
server.close();
console.log(`\n${passed.length} passed, ${failures.length} failed`);
if (failures.length) {
  console.log(`\n${failures.join('\n\n')}`);
  process.exit(1);
}
