// Draws one group's carousel (tools/posts/groups.js) for tools/make-posts.mjs: 1080 × 1350 slides,
// the backgrounds drawn by Hueloop's renderer. 01 the cover (the group's name and its presets side
// by side), 02–05 four favorites full size, 06 where to use them (with the apps' icons) and
// hueloop.app. Sets window.__ready once every slide is drawn.

import { Renderer } from '/js/renderer.js';
import { renderFrame } from '/js/frame.js';
import { SCENE_PRESETS } from '/js/presets.js';
import { hydrate, clone } from '/js/state.js';
import { GROUPS } from './groups.js';

const key = new URLSearchParams(location.search).get('group');
const g = GROUPS[key];
if (!g) throw new Error(`No group called ${key}: ${Object.keys(GROUPS).join(', ')}`);
const P = (id) => {
  const p = SCENE_PRESETS.find((x) => x.id === id);
  if (!p) throw new Error(`No preset ${id}`);
  return p;
};
const svg = async (name) => (await (await fetch(`logos/${name}.svg`)).text()).replace(/<title>.*?<\/title>/, '');
const [IG, TT, YT] = await Promise.all(['instagram', 'tiktok', 'youtubeshorts'].map(svg));
const FIGMA = '<svg viewBox="0 0 200 300"><path fill="#0acf83" d="M50 300c27.6 0 50-22.4 50-50v-50H50c-27.6 0-50 22.4-50 50s22.4 50 50 50z"/><path fill="#a259ff" d="M0 150c0-27.6 22.4-50 50-50h50v100H50c-27.6 0-50-22.4-50-50z"/><path fill="#f24e1e" d="M0 50C0 22.4 22.4 0 50 0h50v100H50C22.4 100 0 77.6 0 50z"/><path fill="#ff7262" d="M100 0h50c27.6 0 50 22.4 50 50s-22.4 50-50 50h-50V0z"/><path fill="#1abcfe" d="M200 150c0 27.6-22.4 50-50 50s-50-22.4-50-50 22.4-50 50-50 50 22.4 50 50z"/></svg>';
const WM = '<div class="wm">huelo<span class="o">o</span>p</div>';
const PILL = `<span class="pill"><span class="dot"></span>New · ${g.label}</span>`;
const SWIPE = '<span class="swipe">Swipe<span></span></span>';

// The cover's grid: 3 across for a few presets, 5 across for more.
const n = g.mosaic.length;
const cols = n <= 6 ? 3 : 5;
const rows = Math.ceil(n / cols);
const tileW = (936 - 14 * (cols - 1)) / cols;
const tileH = (538 - 14 * (rows - 1)) / rows;

let html = `
  <section class="slide" data-preset="${g.featured[0].id}" data-t="0.5"><canvas class="bg soft"></canvas>
    <div class="top">${WM}${PILL}</div>
    <div class="cover-h"><h1>${g.title.join('<br>')}</h1><p class="lead">${g.lead}</p></div>
    <div class="mosaic${cols === 3 ? ' big' : ''}" style="grid-template-columns: repeat(${cols}, 1fr); grid-template-rows: repeat(${rows}, 1fr)">${g.mosaic.map((id) => `<div class="tile"><canvas class="mini" data-preset="${id}"></canvas><span>${P(id).name}</span></div>`).join('')}</div>
    <div class="bottom"><div class="row"><div class="tags"><span class="free">Free</span><span class="tag">Seamless loops</span><span class="tag">Up to 4K</span></div>${SWIPE}</div></div>
  </section>`;
for (const f of g.featured) {
  const p = P(f.id);
  html += `
  <section class="slide" data-preset="${f.id}"><canvas class="bg"></canvas><div class="shade feature"></div>
    <div class="top">${WM}${PILL}</div>
    <div class="bottom">
      <h1>${p.name}</h1>
      <p class="lead">${f.line}</p>
      <div class="row"><div class="tags">${p.pro ? '' : '<span class="free">Free</span>'}<span class="tag">Seamless loop</span><span class="tag">Up to 4K</span></div>${SWIPE}</div>
    </div>
  </section>`;
}
html += `
  <section class="slide" data-preset="${g.mosaic[n - 1]}" data-t="0.8"><canvas class="bg"></canvas><div class="shade end"></div>
    <div class="top">${WM}${PILL}</div>
    <div class="head"><h2>Use them<br>anywhere.</h2></div>
    <div class="bottom">
      <div class="uses">
        <div class="use"><span class="logos"><span class="lg white hl"><img src="logos/hueloop-white.png" alt=""></span><span class="lg white"><img src="logos/chrome.png" alt=""></span><span class="lg white"><img src="logos/safari.png" alt=""></span></span><div><b>In your browser</b><small>Video loop, wallpaper or image · 9:16, 16:9, 1:1</small></div></div>
        <div class="use"><span class="logos"><span class="lg pr"><img src="/icons/apps/premiere-pro.png" alt=""></span><span class="lg ae"><img src="/icons/apps/after-effects.png" alt=""></span><span class="lg figma">${FIGMA}</span></span><div><b>Premiere Pro, After Effects &amp; Figma</b><small>Free plugins: one click into your sequence, comp or frame</small></div></div>
        <div class="use"><span class="logos"><span class="lg ig">${IG}</span><span class="lg tt">${TT}</span><span class="lg yt">${YT}</span></span><div><b>Reels, stories &amp; posts</b><small>Behind your text, logo or product</small></div></div>
      </div>
      <div class="row"><span class="url">hueloop.app →</span></div>
    </div>
  </section>`;
document.body.insertAdjacentHTML('beforeend', html);

await document.fonts.ready;
await Promise.all([...document.images].map((im) => im.decode().catch(() => {})));
// The cover's big lines shrink to fit.
for (const h of document.querySelectorAll('.cover-h h1')) {
  let size = 118;
  while (h.scrollWidth > h.clientWidth && size > 60) h.style.fontSize = `${(size -= 2)}px`;
}

const gl = document.createElement('canvas');
const r = new Renderer(gl, { preserveDrawingBuffer: true });
function draw(id, w, h, t, c) {
  const s = hydrate(clone(P(id).state));
  s.canvas = { ...s.canvas, width: w, height: h };
  renderFrame(r, s, t, { width: w, height: h });
  c.width = w;
  c.height = h;
  c.getContext('2d').drawImage(gl, 0, 0, w, h);
}
for (const slide of document.querySelectorAll('.slide')) draw(slide.dataset.preset, 1080, 1350, Number(slide.dataset.t || 0.3), slide.querySelector('canvas.bg'));
for (const c of document.querySelectorAll('canvas.mini')) draw(c.dataset.preset, Math.round(tileW * 2), Math.round(tileH * 2), 0.35, c);
window.__slides = document.querySelectorAll('.slide').length;
window.__ready = true;
