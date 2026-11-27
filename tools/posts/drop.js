// Draws one carousel drop (tools/posts/drops.js) for tools/make-drops.mjs: 1080 × 1350 slides with
// the backgrounds drawn by Hueloop's renderer. Sets window.__ready once every slide is drawn.

import { Renderer } from '/js/renderer.js';
import { renderFrame } from '/js/frame.js';
import { SCENE_PRESETS } from '/js/presets.js';
import { hydrate, clone } from '/js/state.js';
import { presetVariations } from '/js/variations.js';
import { whenAssetsReady } from '/js/layers.js';
import { DROPS } from './drops.js';

const q = new URLSearchParams(location.search);
const key = q.get('drop');
const TT = q.get('size') === 'tiktok';
const H = TT ? 1920 : 1350;
if (TT) document.body.classList.add('tt');
const d = DROPS[key];
if (!d) throw new Error(`No drop called ${key}: ${Object.keys(DROPS).join(', ')}`);
const P = (id) => {
  const p = SCENE_PRESETS.find((x) => x.id === id);
  if (!p) throw new Error(`No preset ${id}`);
  return p;
};
// Pictures that aren't Hueloop's (a game's own art for a post about its look): only when
// make-drops.mjs was given the folder that holds them (--art=<folder>, served at /art/).
const ART = q.get('art') === '1' ? d.art : null;
const total = 1 + (ART?.cover ? 1 : 0) + d.presets.length + 2;
const two = (n) => String(n).padStart(2, '0');
const WM = '<div class="wm">huelo<span class="o">o</span>p</div>';
const ARROW = '<svg viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="2.4" stroke-linecap="round" stroke-linejoin="round"><path d="M5 12h14M13 6l6 6-6 6"/></svg>';
const icon = (path) => `<svg viewBox="0 0 24 24" fill="none" stroke="#fff" stroke-width="1.9" stroke-linecap="round" stroke-linejoin="round">${path}</svg>`;
const I = {
  color: icon('<circle cx="12" cy="12" r="9"/><circle cx="8.5" cy="10" r="1.3" fill="#fff"/><circle cx="12" cy="7.5" r="1.3" fill="#fff"/><circle cx="15.5" cy="10" r="1.3" fill="#fff"/><path d="M12 21a2.5 2.5 0 0 1 0-5h1.5a3 3 0 0 0 3-3"/>'),
  loop: icon('<path d="M17 2l3 3-3 3"/><path d="M4 11V9a4 4 0 0 1 4-4h12"/><path d="M7 22l-3-3 3-3"/><path d="M20 13v2a4 4 0 0 1-4 4H4"/>'),
  sizes: icon('<rect x="3" y="6" width="11" height="13" rx="2"/><rect x="16" y="3" width="5" height="9" rx="1.5"/><rect x="16" y="15" width="5" height="6" rx="1.5"/>'),
};
const page = (i) => `<span class="mono page">${two(i)} / ${two(total)}</span>`;

// A group where some are Pro says how many are free (`free`), or "Free to try" (`someFree`).
const FREE = d.free ? `${d.free} free` : d.someFree ? 'Free to try' : 'Free';
const CREDIT = ART?.credit ? `<p class="credit">${ART.credit}</p>` : '';
// The hook: the best preset full screen, or (with art) the picture across the top, fading into a
// blurred copy of itself under the words.
let html = `
  <section class="slide hook${ART ? ' art' : ''}" ${ART ? '' : `data-preset="${d.hero}" data-t="0.3"`}>${ART ? `<img class="bg soft" src="/art/${ART.key}" alt=""><img class="pic" src="/art/${ART.key}" alt="" style="object-position:${ART.at || '50% 20%'}">` : '<canvas class="bg"></canvas>'}<div class="shade"></div>
    <div class="top">${WM}<span class="chip glass"><span class="dot"></span>New · ${d.count} presets</span></div>
    <div class="words"><h1>${d.hook.map((l) => `<span class="ln">${l}</span>`).join('')}<span class="serif accent">${d.accent}</span></h1></div>
    <div class="foot"><div class="facts"><span class="chip glass">${FREE}</span><span class="chip glass">Loops forever</span><span class="chip glass">Any color</span></div><span class="swipe">Swipe <span class="arrow glass">${ARROW}</span></span></div>
    ${CREDIT}
  </section>`;
// With art, a slide that sets it next to the presets: the look, and the backgrounds made in it.
if (ART?.cover) {
  html += `
  <section class="slide match" data-preset="${d.recolor}" data-t="0.5" data-soft><canvas class="bg soft"></canvas>
    <div class="top">${page(2)}${WM}</div>
    <div class="head"><h2>The look. <span class="serif">Now it moves.</span></h2></div>
    <figure class="theirs"><img src="/art/${ART.cover}" alt=""><figcaption class="chip glass">${ART.name}</figcaption></figure>
    <div class="ours">${[d.hero, ...d.presets].slice(0, 3).map((id) => `<figure><canvas data-wide="${id}"></canvas></figure>`).join('')}<span class="chip glass"><span class="dot"></span>${d.count} moving backgrounds in that look</span></div>
    ${CREDIT}
  </section>`;
}
const first = ART?.cover ? 3 : 2;
d.presets.forEach((id, i) => {
  html += `
  <section class="slide clean" data-preset="${id}" data-t="0.35"><canvas class="bg"></canvas><div class="shade"></div>
    <div class="top">${page(i + first)}${WM}</div>
    <div class="name"><div><h2>${P(id).name}</h2><small>${d.label} · loops forever</small></div><span class="arrow glass">${ARROW}</span></div>
  </section>`;
});
html += `
  <section class="slide feat" data-preset="${d.recolor}" data-t="0.5" data-soft><canvas class="bg soft"></canvas>
    <div class="top">${page(total - 1)}${WM}</div>
    <div class="head"><h2>Make it <span class="serif">yours.</span></h2><p class="lead">Every one of them, in any colors you want. Then download it, or drop it straight into your edit.</p></div>
    <div class="swatches"><div class="sw orig"><canvas data-var="0"></canvas><span>Original</span></div><div class="sw"><canvas data-var="1"></canvas></div><div class="sw"><canvas data-var="2"></canvas></div><div class="sw"><canvas data-var="3"></canvas></div><div class="sw"><canvas data-var="4"></canvas></div></div>
    <div class="feats">
      <div class="f glass"><span class="ic">${I.color}</span><div><b>Any color</b><small>Recolor it in one tap</small></div></div>
      <div class="f glass"><span class="ic">${I.loop}</span><div><b>Seamless loops</b><small>Video up to 4K, no jump</small></div></div>
      <div class="f glass"><span class="ic">${I.sizes}</span><div><b>Every format</b><small>Reels, stories, wallpapers</small></div></div>
      <div class="f glass"><span class="ic"><img src="/icons/apps/after-effects.png" alt=""></span><div><b>Your editor</b><small>Free AE &amp; Premiere plugin</small></div></div>
    </div>
  </section>
  <section class="slide ask"><div class="wall">${[d.hero, ...d.presets, d.hero, ...d.presets, d.hero, ...d.presets, d.hero, ...d.presets].slice(0, TT ? 20 : 16).map((id) => `<canvas data-tile="${id}"></canvas>`).join('')}</div><div class="shade"></div>
    <div class="top">${page(total)}<span class="chip glass"><span class="dot"></span>${d.free ? `${d.free} of ${d.count} free` : 'Free to try'}</span></div>
    <div class="card glass">
      ${WM}
      <h2>Want all <span class="serif">${d.count}?</span></h2>
      <div class="say"><small>Comment</small><div class="kw">${d.keyword}</div></div>
      <p class="dm">and I’ll send you the link 📩</p>
    </div>
    <div class="foot"><span class="save"><svg viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="2" stroke-linejoin="round"><path d="M6 3h12v18l-6-4-6 4z"/></svg>Save this for your next edit</span><span class="mono page">hueloop.app</span></div>
  </section>`;
document.body.insertAdjacentHTML('beforeend', html);

await document.fonts.ready;
await Promise.all(['900 40px Outfit', '800 40px Outfit', '400 40px "Instrument Serif"', 'italic 400 40px "Instrument Serif"', '500 20px "JetBrains Mono"'].map((f) => document.fonts.load(f)));
await Promise.all([...document.images].map((im) => im.decode().catch(() => {})));
// The hook's lines shrink to fit the width.
for (const h of document.querySelectorAll('.hook h1')) {
  let size = 126;
  const wide = () => [...h.querySelectorAll('.ln')].some((l) => l.scrollWidth > h.clientWidth);
  while (wide() && size > 60) h.style.fontSize = `${(size -= 2)}px`;
}

// Presets that carry a picture of Hueloop's own (palms, flowers): loaded before anything is drawn.
await whenAssetsReady([d.hero, d.recolor, ...d.presets, ...[...document.querySelectorAll('[data-preset], [data-tile]')].map((el) => el.dataset.preset || el.dataset.tile)].map((id) => P(id)?.state.image).filter((im) => im?.on && im.asset).map((im) => im.asset));

const gl = document.createElement('canvas');
const r = new Renderer(gl, { preserveDrawingBuffer: true });
function draw(state, w, h, t, c) {
  const s = hydrate(clone(state));
  s.canvas = { ...s.canvas, width: w, height: h };
  renderFrame(r, s, t, { width: w, height: h });
  c.width = w;
  c.height = h;
  c.getContext('2d').drawImage(gl, 0, 0, w, h);
}
// The recolor strip's pictures are drawn at the shape they are shown in (twice the size, for
// sharpness), so the preset is framed for that shape and never stretched to fill it: the strip
// is narrower on a TikTok slide than on a post.
function drawFit(state, t, c, w0, h0) {
  const w = c.offsetWidth, h = c.offsetHeight;
  if (w > 0 && h > 0) draw(state, Math.round(w * 2), Math.round(h * 2), t, c);
  else draw(state, w0, h0, t, c);
}
for (const slide of document.querySelectorAll('.slide[data-preset]')) draw(P(slide.dataset.preset).state, 1080, H, Number(slide.dataset.t || 0.3), slide.querySelector('canvas.bg'));
// The recolor strip: the preset itself, then four of its color variations.
const vars = presetVariations(hydrate(clone(P(d.recolor).state)));
for (const c of document.querySelectorAll('canvas[data-var]')) {
  const k = Number(c.dataset.var);
  const s = hydrate(clone(P(d.recolor).state));
  const v = k === 0 ? null : vars[Math.min(vars.length - 1, Math.round((k * (vars.length - 1)) / 4))];
  if (v) v.apply(s);
  drawFit(s, 0.3, c, 360, 720);
  if (v) c.parentElement.insertAdjacentHTML('beforeend', `<span>${v.name}</span>`);
}
for (const c of document.querySelectorAll('canvas[data-tile]')) draw(P(c.dataset.tile).state, 300, 420, 0.4, c);
for (const c of document.querySelectorAll('canvas[data-wide]')) draw(P(c.dataset.wide).state, 640, 800, 0.4, c);
window.__slides = document.querySelectorAll('.slide').length;
window.__ready = true;
