// The Edit carousel (tools/posts/edit.html): eight slides that show photos turned into art.
//   01 the hook: one photo, half as it was and half in a look, under "Your photos, turned into art."
//   02–06 one photo each, before | after, with the look's name
//   07 what you can do (one photo in five looks, and four things Edit does)
//   08 the ask: comment a word for the link
// Every look is drawn by Edit's own engine on our sample photos (edit-looks.js).

import { look, photo } from './edit-looks.js';

export const POST = {
  hook: { photo: 'astronaut', look: 'preset:glow-ascii', at: 0.56 },
  pairs: [
    { photo: 'jellyfish', look: 'preset:glow-crosses', name: ['Glow', 'crosses.'], at: 0.46 },
    { photo: 'dancer', look: 'preset:long-exposure', name: ['Long', 'exposure.'], at: 0.52 },
    { photo: 'statue', look: 'halftone', name: ['Newspaper', 'halftone.'], at: 0.5 },
    { photo: 'neon', look: 'preset:amber-leds', name: ['Amber', 'LEDs.'], at: 0.5 },
    { photo: 'tokyo', look: 'preset:light-dots', name: ['Light', 'dots.'], at: 0.55, focus: [0.62, 0.5] },
  ],
  swatches: { photo: 'astronaut', looks: [['', 'Original'], ['preset:glow-ascii', 'Glow ASCII'], ['halftone', 'Halftone'], ['pico', 'Pixel art'], ['popart', 'Pop art']] },
  keyword: 'EDIT',
  link: 'https://hueloop.app/edit',
};

const q = new URLSearchParams(location.search);
const TT = q.get('size') === 'tiktok';
const H = TT ? 1920 : 1350;
if (TT) document.body.classList.add('tt');

const WM = '<div class="wm">huelo<span class="o">o</span>p</div>';
const ARROW = '<svg viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="2.2" stroke-linecap="round" stroke-linejoin="round"><path d="M5 12h14M13 6l6 6-6 6"/></svg>';
const KNOB = '<svg viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="2.4" stroke-linecap="round" stroke-linejoin="round"><path d="m9 7-5 5 5 5M15 7l5 5-5 5"/></svg>';
const ICON = {
  ai: '<path d="M12 3v3M12 18v3M3 12h3M18 12h3M5.6 5.6l2.1 2.1M16.3 16.3l2.1 2.1M5.6 18.4l2.1-2.1M16.3 7.7l2.1-2.1"/><circle cx="12" cy="12" r="3.2"/>',
  brush: '<path d="M18.4 2.6a2 2 0 0 1 2.9 2.9L11 15.8 8.2 13Z"/><path d="M7 14.5a3 3 0 0 0-3 3c0 1.7-1.3 2.5-2 3 3 .5 7-.5 7.6-3.6"/>',
  video: '<rect x="3" y="5" width="13" height="14" rx="2"/><path d="m16 10 5-3v10l-5-3"/>',
  dl: '<path d="M12 3v12M7 10l5 5 5-5M5 21h14"/>',
};
const icon = (k) => `<svg viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="1.9" stroke-linecap="round" stroke-linejoin="round">${ICON[k]}</svg>`;
const total = 8;
const page = (n) => `<span class="mono page">${String(n).padStart(2, '0')} / ${String(total).padStart(2, '0')}</span>`;

function split(x, ky = '50%') {
  return `<div class="split" style="--x:${x * 100}%"><canvas class="before"></canvas><canvas class="after"></canvas></div>
    <div class="line" style="--x:${x * 100}%"></div><div class="knob" style="--x:${x * 100}%;--ky:${ky}">${KNOB}</div>`;
}
function tags(x) {
  return `<div class="tags"><span class="chip glass tag" style="left:${(x / 2) * 100}%">After</span><span class="chip glass tag" style="left:${(x + (1 - x) / 2) * 100}%">Before</span></div>`;
}

const slides = [];
// 01: the hook
slides.push(`<section class="slide hook">${split(POST.hook.at, TT ? '27%' : '17%')}<div class="shade"></div>
  <div class="top">${WM}<span class="chip glass"><span class="dot"></span>New · Edit</span></div>
  <div class="words"><h1><span class="ln">Your photos,</span><span class="ln">turned into</span><span class="serif accent">art.</span></h1></div>
  <div class="foot"><div class="facts"><span class="chip glass">Free</span><span class="chip glass">190+ styles</span><span class="chip glass">Photos &amp; videos</span></div>
  <span class="swipe">Swipe <span class="arrow glass">${ARROW}</span></span></div></section>`);
// 02–06: before | after
POST.pairs.forEach((p, i) => {
  slides.push(`<section class="slide pair">${split(p.at)}<div class="shade"></div>${tags(p.at)}
    <div class="top">${WM}${page(i + 2)}</div>
    <div class="name"><div><h2>${p.name[0]} <span class="serif">${p.name[1]}</span></h2><small>One tap in Edit · on your own photo</small></div><span class="arrow glass">${ARROW}</span></div></section>`);
});
// 07: what you can do
slides.push(`<section class="slide feat"><canvas class="bg"></canvas><div class="shade" style="background:linear-gradient(180deg,rgba(5,5,9,.55),rgba(5,5,9,.3) 40%,rgba(5,5,9,.7))"></div>
  <div class="top">${WM}${page(7)}</div>
  <div class="head"><h2>Make it <span class="serif">yours.</span></h2><p class="lead">One photo, five looks. Pick from 190+ styles, then shape it: where it shows, its light, its colors, even how it moves.</p></div>
  <div class="swatches">${POST.swatches.looks.map(([, n], k) => `<div class="sw${k ? '' : ' orig'}"><canvas></canvas><span>${n}</span></div>`).join('')}</div>
  <div class="feats">
    <div class="f glass"><span class="ic">${icon('ai')}</span><div><b>AI selection</b><small>The style on the subject, or behind it</small></div></div>
    <div class="f glass"><span class="ic">${icon('brush')}</span><div><b>Brush</b><small>Paint exactly where it goes</small></div></div>
    <div class="f glass"><span class="ic">${icon('video')}</span><div><b>Videos too</b><small>Every frame, with its sound</small></div></div>
    <div class="f glass"><span class="ic">${icon('dl')}</span><div><b>No watermark</b><small>PNG, JPG or MP4</small></div></div>
  </div></section>`);
// 08: the ask
slides.push(`<section class="slide ask"><div class="wall">${Array.from({ length: TT ? 20 : 16 }, () => '<canvas></canvas>').join('')}</div><div class="shade"></div>
  <div class="top">${page(8)}<span class="chip glass"><span class="dot"></span>Free to use</span></div>
  <div class="card glass">${WM}<h2>Try it on <span class="serif">your photo.</span></h2>
    <div class="say"><small>Comment</small><span class="kw">${POST.keyword}</span></div>
    <p class="dm">and I’ll send you the link 📩</p></div>
  <div class="foot"><span class="save"><svg viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="2" stroke-linecap="round" stroke-linejoin="round"><path d="M6 3h12v18l-6-4-6 4Z"/></svg>Save this for your next post</span><span class="mono page">hueloop.app/edit</span></div></section>`);

document.body.innerHTML = slides.join('');
const sec = [...document.querySelectorAll('.slide')];

// Draw canvases into the elements' own sizes (in slide pixels).
const put = (cv, src) => {
  cv.width = src.width;
  cv.height = src.height;
  cv.getContext('2d').drawImage(src, 0, 0);
};

async function draw() {
  const W = 1080;
  // 01 and 02–06
  const pairs = [POST.hook, ...POST.pairs];
  for (let i = 0; i < pairs.length; i++) {
    const p = pairs[i];
    put(sec[i].querySelector('.before'), await photo(p.photo, W, H, p.focus));
    put(sec[i].querySelector('.after'), await look(p.photo, p.look, W, H, p.focus));
  }
  // 07: the background is the first look, soft; the swatches are tall tiles.
  const f = sec[6];
  const bg = await look(POST.swatches.photo, 'preset:glow-ascii', W, H);
  const bgc = f.querySelector('.bg');
  bgc.width = W;
  bgc.height = H;
  const g = bgc.getContext('2d');
  g.filter = 'blur(50px) brightness(0.4) saturate(1.3)';
  g.drawImage(bg, -150, -150, W + 300, H + 300);
  const swEls = [...f.querySelectorAll('.sw canvas')];
  const box = f.querySelector('.sw').getBoundingClientRect();
  const sw = Math.round(box.width * 2);
  const sh = Math.round(box.height * 2);
  for (let k = 0; k < swEls.length; k++) put(swEls[k], await look(POST.swatches.photo, POST.swatches.looks[k][0], sw, sh, [0.5, 0.42]));
  // 08: a wall of looks
  const wall = [...sec[7].querySelectorAll('.wall canvas')];
  const all = [POST.hook, ...POST.pairs];
  for (let k = 0; k < wall.length; k++) {
    const p = all[k % all.length];
    put(wall[k], await look(p.photo, p.look, 300, 400, p.focus));
  }
}

await document.fonts.ready;
await draw();
window.__slides = sec.length;
window.__ready = true;
