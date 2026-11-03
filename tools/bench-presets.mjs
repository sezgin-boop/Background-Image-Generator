// Times every preset (or some) and lists the slowest, with the shader features each one uses, to
// find what makes the studio lag. It draws in software (SwiftShader), so the times only compare
// presets with one another: a real graphics chip is many times faster, but what is slow here is
// slow there too.
//
//   node tools/bench-presets.mjs                     every preset, the 40 slowest listed
//   node tools/bench-presets.mjs --only=a,b          just these
//   --size=320x180   the frame size (default)        --top=40   how many to list
//   --json=<file>    every result, for comparing before and after a change

import { chromium } from 'playwright';
import http from 'http';
import fs from 'fs';
import path from 'path';

const root = path.resolve(path.dirname(new URL(import.meta.url).pathname), '..');
const arg = (k) => process.argv.find((a) => a.startsWith(`--${k}=`))?.slice(k.length + 3);
const [W, H] = (arg('size') || '320x180').split('x').map(Number);
const TOP = Number(arg('top') || 40);
const { SCENE_PRESETS } = await import(path.join(root, 'js/presets.js'));
const ids = arg('only') ? arg('only').split(',') : SCENE_PRESETS.map((p) => p.id);

const PAGE = `<!doctype html><script type="module">
import { Renderer } from '/js/renderer.js';
import { renderFrame } from '/js/frame.js';
import { hydrate, clone } from '/js/state.js';
import { SCENE_PRESETS } from '/js/presets.js';
const r = new Renderer(document.createElement('canvas'), { preserveDrawingBuffer: true });
const gl = r.gl, px = new Uint8Array(4), W = ${W}, H = ${H};
const draw = (s, t) => { renderFrame(r, s, t, { width: W, height: H }); gl.readPixels(0, 0, 1, 1, gl.RGBA, gl.UNSIGNED_BYTE, px); };
window.bench = (ids) => ids.map((id) => {
  const p = SCENE_PRESETS.find((x) => x.id === id);
  if (!p) return { id, err: 'no such preset' };
  try {
    const s = hydrate(clone(p.state));
    s.preset = p.id;
    s.canvas = { ...s.canvas, width: W, height: H };
    draw(s, 0.1); draw(s, 0.11);
    const t0 = performance.now();
    for (let i = 0; i < 3; i++) draw(s, 0.2 + i * 0.05);
    const f = r._features(s);
    return { id, ms: Math.round((performance.now() - t0) / 3), mode: s.shape.mode, scene: f.scene.join(' '), post: f.post.join(' ') };
  } catch (e) { return { id, err: String(e.message || e) }; }
});
window.ready = true;
</script>`;
const TYPES = { '.js': 'text/javascript', '.json': 'application/json', '.png': 'image/png', '.webp': 'image/webp', '.svg': 'image/svg+xml' };
const server = http.createServer((q, r) => {
  const c = decodeURIComponent(q.url.split('?')[0]);
  if (c === '/bench.html') {
    r.writeHead(200, { 'Content-Type': 'text/html' });
    return r.end(PAGE);
  }
  const p = path.join(root, c);
  if (c.includes('..') || !fs.existsSync(p) || !fs.statSync(p).isFile()) {
    r.writeHead(404);
    return r.end();
  }
  r.writeHead(200, { 'Content-Type': TYPES[path.extname(p)] || 'application/octet-stream' });
  fs.createReadStream(p).pipe(r);
});
await new Promise((r) => server.listen(0, '127.0.0.1', r));

const exe = ['/opt/pw-browsers/chromium', process.env.CHROMIUM_PATH].find((p) => p && fs.existsSync(p) && fs.statSync(p).isFile());
const browser = await chromium.launch({ ...(exe ? { executablePath: exe } : {}), args: ['--use-gl=angle', '--use-angle=swiftshader', '--enable-unsafe-swiftshader', '--ignore-gpu-blocklist'] });
const page = await browser.newPage();
page.on('pageerror', (e) => console.error(e.message));
await page.goto(`http://127.0.0.1:${server.address().port}/bench.html`, { waitUntil: 'commit' });
await page.waitForFunction(() => window.ready, null, { timeout: 600000 });
const results = [];
// A batch at a time, so a long run shows progress and no single call waits too long.
for (let i = 0; i < ids.length; i += 25) {
  results.push(...(await page.evaluate((b) => window.bench(b), ids.slice(i, i + 25))));
  process.stderr.write(`\r${Math.min(i + 25, ids.length)} / ${ids.length}`);
}
process.stderr.write('\n');
await browser.close();
server.close();

const ok = results.filter((x) => !x.err).sort((a, b) => b.ms - a.ms);
for (const x of results.filter((x) => x.err)) console.log(`FAILED ${x.id}: ${x.err}`);
const ms = ok.map((x) => x.ms).sort((a, b) => a - b);
const q = (f) => ms[Math.floor(f * (ms.length - 1))];
console.log(`${ok.length} presets at ${W}×${H}: median ${q(0.5)} ms, 90% under ${q(0.9)} ms, slowest ${q(1)} ms\n`);
for (const x of ok.slice(0, TOP)) console.log(`${String(x.ms).padStart(5)} ms  ${x.id.padEnd(28)} ${x.mode.padEnd(10)} ${x.scene} | ${x.post}`);
if (arg('json')) fs.writeFileSync(arg('json'), JSON.stringify(results, null, 1));
