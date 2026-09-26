// Hueloop sneak peek, finished: the backgrounds (edit.js) with every layer the After Effects script
// builds — the spark, the text, the curve and cursor, the logo, flashes and grain — drawn frame by
// frame from the same timings (comp frames at 30 fps), so it renders to the same 13-second video.
//
// ?f=200 shows one frame; ?play plays it in real time; render-story.mjs calls
// window.story.seek(frame) for every frame.

import { FPS, W, DRAG, DRAG_FRAMES, clipByName, curvePoints, createDrawer } from './edit.js';

const params = new URLSearchParams(location.search);
const SCALE = Number(params.get('scale')) || 1;
const $ = (s) => document.querySelector(s);

// ---- Timing (the After Effects script's keyframe styles)

const clamp01 = (x) => (x < 0 ? 0 : x > 1 ? 1 : x);
const EASE = {
  out: (x) => 1 - (1 - x) ** 4,
  in: (x) => x ** 3,
  both: (x) => (x < 0.5 ? 4 * x ** 3 : 1 - (-2 * x + 2) ** 3 / 2),
  linear: (x) => x,
};
const P = (f, a, b, ease = 'linear') => EASE[ease](clamp01((f - a) / (b - a)));
const lerp = (a, b, p) => a + (b - a) * p;
/** keys: [[frame, value], ...] with numbers or arrays, eased between neighbours. */
function at(f, keys, ease = 'out') {
  if (f <= keys[0][0]) return keys[0][1];
  for (let i = 1; i < keys.length; i++) {
    if (f <= keys[i][0]) {
      const [f0, a] = keys[i - 1];
      const [f1, b] = keys[i];
      const p = EASE[ease]((f - f0) / (f1 - f0));
      return Array.isArray(a) ? a.map((v, j) => lerp(v, b[j], p)) : lerp(a, b, p);
    }
  }
  return keys[keys.length - 1][1];
}
const on = (el, v) => (el.style.visibility = v ? 'visible' : 'hidden');

// ---- Text: split into words (or letters) that rise out of a clipped line

function split(el, byChars = false) {
  const units = [];
  const walk = (node, cls) => {
    for (const child of [...node.childNodes]) {
      if (child.nodeType === Node.TEXT_NODE) {
        const frag = document.createDocumentFragment();
        for (const part of byChars ? [...child.textContent] : child.textContent.split(/(\s+)/)) {
          if (!part) continue;
          if (/^\s+$/.test(part)) {
            frag.append(' ');
            continue;
          }
          const mask = document.createElement('span');
          mask.className = 'mask';
          const w = document.createElement('span');
          w.className = cls ? `w ${cls}` : 'w';
          w.textContent = part;
          mask.append(w);
          frag.append(mask);
          units.push(w);
        }
        child.replaceWith(frag);
      } else if (child.nodeType === Node.ELEMENT_NODE && child.tagName !== 'BR') {
        walk(child, child.className);
        if (!byChars) child.replaceWith(...child.childNodes);
      }
    }
  };
  walk(el, '');
  return units;
}

/** As an After Effects range selector sweeping across the words: in from fin over dur frames
    (eased out), then up and away from fout over 7 frames (eased in). */
function rise(units, f, fin, dur, fout = Infinity) {
  const n = units.length;
  const g = P(f, fin, fin + dur, 'out');
  const h = fout === Infinity ? 0 : P(f, fout, fout + 7, 'in');
  units.forEach((u, k) => {
    const a = clamp01(g * n - k);
    const b = clamp01(h * n - k);
    u.style.transform = `translate3d(0, ${((1 - a) * 120 - b * 120).toFixed(2)}%, 0)`;
  });
}

/** Moves a block so its first baseline sits at y. */
function placeAt(el, y) {
  const marker = document.createElement('span');
  marker.style.cssText = 'display:inline-block;width:0;height:0;vertical-align:baseline';
  el.prepend(marker);
  el.style.top = '0px';
  const offset = marker.getBoundingClientRect().top - el.getBoundingClientRect().top;
  marker.remove();
  el.style.top = `${(y - offset).toFixed(1)}px`;
  return y;
}

// ---- Setup

const S = {};
let draw;

async function setup() {
  await Promise.all(['700 100px Outfit', '900 100px Outfit', '600 20px Inter', '500 20px "JetBrains Mono"'].map((f) => document.fonts.load(f)));
  await document.fonts.ready;
  draw = createDrawer(SCALE);
  S.bg = $('#bg').getContext('2d');

  // Text blocks at their baselines (as in the After Effects script).
  for (const [id, y] of [['v1', 940], ['v2', 940], ['v3', 940], ['v4', 880], ['shape', 1540], ['moves', 900], ['soon', 1500], ['tagline', 1110], ['url', 1395]]) {
    placeAt($(`#${id}`), y);
  }
  for (const id of ['v1', 'v2', 'v3', 'v4', 'shape', 'moves', 'tagline']) S[id] = split($(`#${id}`));

  // The wordmark: "hueloop", its second "o" filled with the color wheel.
  const wm = $('#wordmark');
  wm.innerHTML = 'huelo<span class="o2">o</span>p';
  S.letters = split(wm, true);
  S.o2 = S.letters[5];
  placeAt($('#logo'), 1000);
  // Where the spark lands: the middle of the second "o".
  const box = S.o2.getBoundingClientRect();
  const ctx = document.createElement('canvas').getContext('2d');
  ctx.font = '900 230px Outfit';
  const m = ctx.measureText('o');
  S.star = [box.left + (box.width + 0.04 * 230) / 2, 1000 - (m.actualBoundingBoxAscent - m.actualBoundingBoxDescent) / 2];

  // The curve's points.
  const g = $('#curve-points');
  S.points = curvePoints(112).map((_, i) => {
    const c = document.createElementNS('http://www.w3.org/2000/svg', 'circle');
    c.setAttribute('r', '12');
    if (i === DRAG) c.classList.add('hot');
    g.append(c);
    return c;
  });

  // Grain: one noise tile, moved every frame.
  const tile = document.createElement('canvas');
  tile.width = tile.height = 256;
  const tg = tile.getContext('2d');
  const img = tg.createImageData(256, 256);
  let seed = 7;
  for (let i = 0; i < img.data.length; i += 4) {
    seed = (seed * 16807) % 2147483647;
    img.data[i] = img.data[i + 1] = img.data[i + 2] = (seed / 2147483647) * 255;
    img.data[i + 3] = 255;
  }
  tg.putImageData(img, 0, 0);
  $('#grain').style.backgroundImage = `url(${tile.toDataURL()})`;
}

// ---- Pieces

/** The background: which clip shows at frame f, and how. */
function background(f) {
  const canvas = $('#bg');
  let clip = null;
  let scale = 1;
  let opacity = 1;
  let clipPath = 'none';
  if (f >= 91 && f < 112) {
    clip = clipByName('ignite');
    scale = at(f, [[91, 1.18], [112, 1.04]]);
    // The spark bursts it open: a circle growing from the spark (drawn in the canvas's own space).
    const r = 8 + at(f, [[91, 0], [106, 2400]]);
    clipPath = `circle(${(r / scale).toFixed(1)}px at 540px ${(960 + 190 / scale).toFixed(1)}px)`;
  } else if (f >= 112 && f < 182) {
    clip = clipByName('curve');
    scale = at(f, [[112, 1.06], [182, 1]]);
  } else if (f >= 182 && f < 252) {
    const k = Math.floor((f - 182) / 14);
    clip = clipByName(`move-${k + 1}`);
    scale = at(f, [[182 + k * 14, 1.08], [196 + k * 14, 1]]);
  } else if (f >= 252 && f < 308) {
    clip = clipByName('soon');
    scale = at(f, [[252, 1.1], [308, 1]]);
    opacity = at(f, [[252, 0], [264, 1], [296, 1], [308, 0]], 'both');
  } else if (f >= 308) {
    clip = clipByName('final');
    scale = at(f, [[308, 1.12], [390, 1]]);
    opacity = at(f, [[308, 0], [320, 1]]);
  }
  on(canvas, !!clip);
  if (!clip) return;
  draw(S.bg, clip, f - clip.start);
  canvas.style.transform = `scale(${scale.toFixed(4)})`;
  canvas.style.opacity = opacity.toFixed(3);
  canvas.style.clipPath = clipPath;
}

/** A spark: 40 px at scale 1, twinkling and turning on top of its keyframes. */
function spark(el, f, pos, scale, rot, glow) {
  on(el, scale > 0.005);
  if (scale <= 0.005) return;
  const t = f / FPS;
  const k = 1 + 0.12 * Math.sin(t * 6.3) + 0.05 * Math.sin(t * 17);
  el.style.transform = `translate(${pos[0].toFixed(2)}px, ${pos[1].toFixed(2)}px) rotate(${(rot + t * 25).toFixed(2)}deg) scale(${(scale * k).toFixed(4)})`;
  el.querySelector('.glow').style.opacity = glow.toFixed(3);
}

function ring(el, f, from, to, center, size, opacity) {
  const v = f >= from && f < to;
  on(el, v);
  if (!v) return;
  el.style.width = el.style.height = `${size}px`;
  el.style.transform = `translate(${(center[0] - size / 2).toFixed(1)}px, ${(center[1] - size / 2).toFixed(1)}px)`;
  el.style.opacity = opacity.toFixed(3);
}

function curvePath(pts) {
  let d = `M${pts[0][0]} ${pts[0][1]}`;
  for (let i = 0; i < pts.length - 1; i++) {
    const [p0, p1, p2, p3] = [pts[i - 1] || pts[i], pts[i], pts[i + 1], pts[i + 2] || pts[i + 1]];
    d += ` C${p1[0] + (p2[0] - p0[0]) / 6} ${p1[1] + (p2[1] - p0[1]) / 6} ${p2[0] - (p3[0] - p1[0]) / 6} ${p2[1] - (p3[1] - p1[1]) / 6} ${p2[0]} ${p2[1]}`;
  }
  return d;
}

// ---- One frame

function frame(f) {
  background(f);

  // 1. The void
  spark($('#spark-a'), f, [540, 1150],
    f < 100 ? at(f, [[2, 0], [14, 1], [80, 1], [89, 4.6], [98, 0]]) : 0,
    at(f, [[80, 0], [96, 90]]),
    at(f, [[2, 0], [14, 0.7], [80, 0.7], [89, 1], [98, 0]]));
  for (const [id, fin, fout] of [['v1', 7, 18], ['v2', 21, 32], ['v3', 35, 46]]) {
    on($(`#${id}`), f >= fin && f < fout + 8);
    rise(S[id], f, fin, 10, fout);
  }
  on($('#v4'), f >= 49 && f < 90);
  rise(S.v4, f, 49, 14, 80);

  // 2. Ignition
  ring($('#ignite-ring'), f, 91, 107, [540, 1150], at(f, [[91, 16], [106, 4816]]), at(f, [[91, 1], [106, 0]], 'linear'));

  // 3. Shape the light
  const cv = f >= 112 && f < 182;
  on($('#curve'), cv);
  if (cv) {
    const pts = curvePoints(f).map(([x, y]) => [x * W, y * 1920]);
    $('#curve-path').setAttribute('d', curvePath(pts));
    S.points.forEach((c, i) => {
      c.setAttribute('cx', pts[i][0].toFixed(1));
      c.setAttribute('cy', pts[i][1].toFixed(1));
    });
    $('#curve').style.opacity = at(f, [[112, 0], [118, 1], [176, 1], [182, 0]], 'linear').toFixed(3);
  }
  const cursor = $('#cursor');
  on(cursor, cv);
  if (cv) {
    const dragged = (g) => curvePoints(g)[DRAG].map((v, i) => v * (i ? 1920 : W));
    const grab = dragged(126);
    let pos;
    if (f <= 126) pos = at(f, [[112, [980, 1760]], [123, grab], [126, grab]]);
    else if (f <= DRAG_FRAMES[1]) pos = dragged(f);
    else pos = at(f, [[DRAG_FRAMES[1], dragged(DRAG_FRAMES[1])], [182, [1000, 1500]]], 'in');
    const s = at(f, [[123, 1], [126, 0.86], [175, 0.86], [178, 1]], 'both');
    cursor.style.transform = `translate(${pos[0].toFixed(1)}px, ${pos[1].toFixed(1)}px) scale(${s.toFixed(3)})`;
    cursor.style.opacity = at(f, [[112, 0], [116, 1], [177, 1], [182, 0]], 'linear').toFixed(3);
    ring($('#click'), f, 124, 138, grab, at(f, [[124, 10], [137, 150]]), at(f, [[124, 1], [137, 0]], 'linear'));
  } else {
    on($('#click'), false);
  }
  on($('#shape'), f >= 114 && f < 182);
  rise(S.shape, f, 115, 12);

  // 4. Every design moves: the words punch on every cut.
  const mv = $('#moves');
  on(mv, f >= 182 && f < 252);
  rise(S.moves, f, 183, 12);
  let punch = 1;
  for (let k = 1; k < 5; k++) {
    const c = 182 + k * 14;
    if (f >= c && f < c + 6) punch = at(f, [[c, 1.06], [c + 6, 1]]);
  }
  mv.style.transform = `scale(${punch.toFixed(4)})`;

  // 5. Coming soon
  const soon = $('#soon');
  on(soon, f >= 252 && f < 308);
  const track = 1 - P(f, 254, 284, 'out');
  soon.style.letterSpacing = `${(-0.04 + 0.42 * track).toFixed(4)}em`;
  soon.style.filter = `blur(${((1 - P(f, 254, 278, 'out')) * 40).toFixed(2)}px)`;
  soon.style.opacity = (P(f, 254, 268, 'out') * (1 - P(f, 296, 306, 'in'))).toFixed(3);
  soon.style.transform = `scale(${at(f, [[252, 1.08], [308, 1]]).toFixed(4)})`;
  const line = $('#light-line');
  on(line, f >= 262 && f < 308);
  const lw = at(f, [[262, 0], [288, 720]]);
  line.style.width = `${lw.toFixed(1)}px`;
  line.style.marginLeft = `${(-lw / 2).toFixed(1)}px`;
  line.style.opacity = (1 - P(f, 296, 306)).toFixed(3);

  // 6. The logo
  on($('#logo'), f >= 314);
  rise(S.letters, f, 316, 14);
  const turn = at(f, [[316, -300], [350, 0]]) + (f / FPS) * 14;
  S.o2.style.backgroundImage = `conic-gradient(from ${(200 + turn).toFixed(2)}deg at 49.2% 62%, #ff3d77, #ffb300, #2ee6a6, #3d7dff, #a45cff, #ff3d77)`;
  on($('#tagline'), f >= 334);
  rise(S.tagline, f, 336, 12);
  const pill = $('#pill');
  on(pill, f >= 343);
  pill.style.transform = `scale(${at(f, [[343, 0.6], [352, 1.04], [357, 1]]).toFixed(4)})`;
  pill.style.opacity = at(f, [[343, 0], [349, 1]], 'linear').toFixed(3);
  const url = $('#url');
  on(url, f >= 350);
  url.style.opacity = at(f, [[350, 0], [362, 1]]).toFixed(3);

  // The spark flies in and lands in the "o".
  const P0 = [150, 2040];
  const P2 = S.star;
  const C = [2 * 300 - (P0[0] + P2[0]) / 2, 2 * 1300 - (P0[1] + P2[1]) / 2]; // passes (300, 1300)
  const q = P(f, 306, 329, 'out');
  const pos = [0, 1].map((i) => (1 - q) ** 2 * P0[i] + 2 * (1 - q) * q * C[i] + q * q * P2[i]);
  spark($('#spark-b'), f, pos,
    f >= 305 ? at(f, [[306, 0], [310, 1.5], [328, 1.1], [329, 1], [331, 3.3], [342, 1]]) : 0,
    at(f, [[306, 0], [329, 360]]),
    at(f, [[306, 0], [310, 0.8], [329, 0.8], [331, 1], [342, 0.45]]));
  ring($('#land-ring'), f, 329, 346, S.star, at(f, [[329, 10], [345, 620]]), at(f, [[329, 1], [345, 0]], 'linear'));

  // Flashes on the cuts, and grain.
  let flash = 0;
  for (const [c, k] of [[91, 0.85], [112, 0.45], [182, 0.4], [196, 0.28], [210, 0.28], [224, 0.28], [238, 0.28], [252, 0.55], [329, 0.8]]) {
    if (f >= c && f < c + 6) flash = Math.max(flash, k * (1 - (f - c) / 6));
  }
  $('#flash').style.opacity = flash.toFixed(3);
  $('#grain').style.backgroundPosition = `${(f * 97) % 256}px ${(f * 61) % 256}px`;
}

// ---- Controls

const ready = setup();
window.story = {
  frames: 390,
  ready,
  async seek(f) {
    await ready;
    frame(f);
  },
};
ready.then(() => {
  if (params.has('play')) {
    const start = performance.now() - (Number(params.get('f')) || 0) * (1000 / FPS);
    const loop = (now) => {
      frame(Math.floor(((now - start) / 1000) * FPS) % 390);
      requestAnimationFrame(loop);
    };
    requestAnimationFrame(loop);
  } else {
    frame(Number(params.get('f')) || 0);
  }
  document.title = 'Hueloop sneak peek · ready';
});
