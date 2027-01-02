// The preset groups' buttons: each is a tiny scene made of the group's own material. Halftone is
// printed in dots, Dune has sand and a sun, Analog has film holes, Paper a torn edge, Crimson Haze
// scan lines. All drawn here as small SVGs (no pictures to load): 180 x 32, anchored to the right
// end of the button, with the scene on the right and a calm side on the left for the name.
//
// Each entry: [text color, glow (round the picked button), draw()].

const W = 180;
const H = 32;
let defs = '';
let ids = 0;
const f1 = (v) => +v.toFixed(1);
const stopsOf = (list) => list.map((c, i) => {
  const [color, at, o] = Array.isArray(c) ? c : [c];
  return `<stop offset="${at ?? f1(i / (list.length - 1) * 100) / 100}" stop-color="${color}"${o != null ? ` stop-opacity="${o}"` : ''}/>`;
}).join('');
/** A linear gradient of these colors ([color, place, opacity] or a color); down: top to bottom. */
const lin = (list, down = false, box = '') => {
  const id = `g${++ids}`;
  defs += `<linearGradient id="${id}" ${down ? 'x1="0" y1="0" x2="0" y2="1"' : ''} ${box}>${stopsOf(list)}</linearGradient>`;
  return `url(#${id})`;
};
const rad = (list, x, y, r) => {
  const id = `g${++ids}`;
  defs += `<radialGradient id="${id}" gradientUnits="userSpaceOnUse" cx="${x}" cy="${y}" r="${r}">${stopsOf(list)}</radialGradient>`;
  return `url(#${id})`;
};
const blur = (sd) => {
  const id = `b${++ids}`;
  defs += `<filter id="${id}" x="-50%" y="-50%" width="200%" height="200%"><feGaussianBlur stdDeviation="${sd}"/></filter>`;
  return `filter="url(#${id})"`;
};
/** Noise as a layer over everything: `m` is the color matrix that turns it into marks. */
const noise = (freq, octaves, m, seed = 3) => {
  const id = `n${++ids}`;
  defs += `<filter id="${id}" x="0" y="0" width="100%" height="100%"><feTurbulence type="fractalNoise" baseFrequency="${freq}" numOctaves="${octaves}" seed="${seed}"/><feColorMatrix values="${m}"/></filter>`;
  return `<rect width="${W}" height="${H}" filter="url(#${id})"/>`;
};
const bg = (fill) => `<rect width="${W}" height="${H}" fill="${fill}"/>`;
const rect = (x, y, w, h, fill, more = '') => `<rect x="${f1(x)}" y="${f1(y)}" width="${f1(w)}" height="${f1(h)}" fill="${fill}" ${more}/>`;
const dot = (x, y, r, fill, more = '') => `<circle cx="${f1(x)}" cy="${f1(y)}" r="${f1(r)}" fill="${fill}" ${more}/>`;
const ring = (x, y, r, color, w, more = '') => dot(x, y, r, 'none', `stroke="${color}" stroke-width="${w}" ${more}`);
const path = (d, fill, more = '') => `<path d="${d}" fill="${fill}" ${more}/>`;
const line = (d, color, w, more = '') => `<path d="${d}" fill="none" stroke="${color}" stroke-width="${w}" stroke-linecap="round" ${more}/>`;
const group = (more, body) => `<g ${more}>${body}</g>`;
const spark = (x, y, r, fill = '#fff', more = '') => path(`M${x} ${y - r}Q${x} ${y} ${x + r} ${y}Q${x} ${y} ${x} ${y + r}Q${x} ${y} ${x - r} ${y}Q${x} ${y} ${x} ${y - r}Z`, fill, more);
/** The same numbers every time: a small random generator. */
const dice = (seed) => () => {
  seed = (seed * 16807) % 2147483647;
  return seed / 2147483647;
};
const times = (n, fn) => Array.from({ length: n }, (_, i) => fn(i)).join('');
const stars = (n, seed, fill = '#fff') => {
  const r = dice(seed);
  return times(n, () => dot(r() * W, r() * H, 0.3 + r() * 0.5, fill, `opacity="${f1(0.35 + r() * 0.6)}"`));
};
/** A wavy surface from y down to the bottom. */
const swell = (y, amp, len, phase, fill, more = '') => {
  let d = `M0 ${H}`;
  for (let x = 0; x <= W; x += 6) d += `L${x} ${f1(y + amp * Math.sin((x / len) * Math.PI * 2 + phase))}`;
  return path(`${d}L${W} ${H}Z`, fill, more);
};
const leaf = (x, y, len, turn, fill, w = 0.36) => path(`M0 0Q${f1(len * 0.45)} ${f1(-len * w)} ${len} 0Q${f1(len * 0.45)} ${f1(len * w)} 0 0Z`, fill, `transform="translate(${x} ${y}) rotate(${turn})"`);
const sprig = (x, y, turn, n, len, color) => group(`transform="translate(${x} ${y}) rotate(${turn})"`, line(`M0 0Q${n * 2.6} -2 ${n * 5} 0`, color, 0.8) + times(n, (i) => leaf(3 + i * 5, -0.4, len * (1 - i / n / 1.6), -48, color) + leaf(3 + i * 5, 0.4, len * (1 - i / n / 1.6), 48, color)));
const burst = (x, y, r, n, color) => times(n, (i) => {
  const a = (i / n) * Math.PI * 2;
  const c = Math.cos(a);
  const s = Math.sin(a);
  return line(`M${f1(x + c * r * 0.3)} ${f1(y + s * r * 0.3)}L${f1(x + c * r)} ${f1(y + s * r)}`, color, 0.7) + dot(x + c * r, y + s * r, 0.8, '#fff', 'opacity=".9"');
});
const flower = (x, y, r, n, color, heart) => times(n, (i) => `<ellipse cx="${x}" cy="${f1(y - r * 0.55)}" rx="${f1(r * 0.3)}" ry="${f1(r * 0.55)}" fill="${color}" transform="rotate(${f1((i / n) * 360)} ${x} ${y})"/>`) + dot(x, y, r * 0.24, heart);
const ball = (x, y, r, light, mid, dark) => dot(x, y, r, rad([light, [mid, 0.45], dark], x - r * 0.35, y - r * 0.4, r * 1.5));

const ART = {
  new: ['#ffffff', '#d05af0', () => bg(lin(['#3b1f86', '#8b3bdc', '#ec4899'])) + spark(150, 15, 10) + spark(166, 8, 4.5, '#ffe3f4') + spark(136, 24, 4, '#e6d4ff') + spark(168, 25, 3, '#fff')],
  afterbloom: ['#fff3e6', '#ff9a70', () => {
    // A windflower in focus, a warm blossom close to the lens, one more far behind, at dusk.
    const near = blur(3.2);
    const far = blur(1.7);
    const petals = (x, y, r, n, c, lean, extra = '') => times(n, (i) => `<ellipse cx="${x}" cy="${f1(y - r * 0.56)}" rx="${f1(r * 0.27)}" ry="${f1(r * 0.54)}" fill="${c}" transform="translate(${x} ${y}) scale(1 .72) translate(${-x} ${-y}) rotate(${f1((i / n) * 360 + lean)} ${x} ${y})" ${extra}/>`);
    return bg(lin(['#163049', '#4f7f9c', '#e39a86'], false)) + group(far, petals(118, 11, 12, 8, '#ff8f7c', 10)) + group(near, dot(176, 30, 15, '#ffab54', 'opacity=".95"') + dot(164, 36, 9, '#ffd29a')) + `<path d="M146 20Q150 30 143 42" fill="none" stroke="#2c4a3a" stroke-width="1.5"/>` + group(`${blur(2.4)} opacity=".75"`, petals(146, 18, 15, 9, '#fff', 0)) + petals(146, 18, 14, 9, lin(['#ffffff', '#f3c9e0'], true), 0, 'opacity=".94"') + dot(146, 17.6, 3, '#ffc24a');
  }],
  afterlight: ['#eef3ff', '#5a84ff', () => {
    const soft = blur(3.4);
    const edge = blur(1.1);
    return bg(lin(['#0b0d1c', '#0a0b14'])) + stars(20, 7) + dot(157, 39, 34, '#2b46c8', `${soft} opacity=".55"`) + dot(157, 39, 27, '#05060c') + ring(157, 39, 24.5, '#4f7cf0', 7, `${soft}`) + ring(157, 39, 26.5, '#b9ccff', 3, edge) + ring(157, 39, 24.6, '#ffb58a', 1.6, `${edge} opacity=".9"`) + ring(157, 39, 27.2, '#fff', 1.1);
  }],
  newyear: ['#ffe7b8', '#e8b04a', () => bg(lin(['#050a24', '#1d1446'], true)) + stars(12, 21) + burst(151, 15, 12, 18, '#ffcf70') + burst(171, 22, 7, 12, '#ff8fb4') + burst(133, 7, 4, 9, '#9fc4ff')],
  halftone: ['#6a1206', '#ff6a3c', () => {
    let d = '';
    for (let x = 62, c = 0; x < W + 4; x += 4.4, c++) for (let y = c % 2 ? 0 : 2.2; y < H + 2; y += 4.4) d += dot(x, y, Math.max(0, ((x - 62) / 118) ** 2.1 * 3.1), '#e5431f');
    return bg('#fbeedd') + d;
  }],
  storm: ['#eaf2fb', '#7fa6cf', () => {
    const soft = blur(2.6);
    return bg(lin(['#16202c', '#33465a'])) + group(soft, dot(140, 2, 14, '#5c7389') + dot(160, 0, 15, '#8299ad') + dot(178, 5, 12, '#4c6276') + dot(150, 10, 8, '#2b3a49')) + group('stroke="#a9c0d6" stroke-width=".5" opacity=".45"', times(16, (i) => `<path d="M${112 + i * 4.6} ${18 + (i % 4) * 2}l-3 9"/>`)) + path('M154 8L146 19L151.4 18.2L146.6 30L159 15.6L152.8 16.6L157.6 8Z', '#dcebff', blur(1.6)) + path('M154 8L146 19L151.4 18.2L146.6 30L159 15.6L152.8 16.6L157.6 8Z', '#fff');
  }],
  dune: ['#5a230c', '#f0a050', () => bg(lin(['#f9dcae', '#f0a964'], true)) + dot(146, 10, 6, '#fff4d8') + path(`M70 ${H}Q112 20 138 21Q162 22 ${W} 12V${H}Z`, '#d98243') + path(`M0 ${H}Q60 25 104 28Q140 31 162 19Q172 14 ${W} 18V${H}Z`, '#b65d2c') + path(`M120 ${H}Q150 31 162 19Q160 27 ${W} 27V${H}Z`, '#7d3817')],
  coast: ['#fff0f7', '#ff4f9e', () => {
    const palm = '#23083a';
    return bg(lin(['#5a22b8', '#e0368f', '#ff8f3e'])) + dot(147, 19, 11, lin(['#fff0a0', '#ff6a8a'], true)) + times(4, (i) => rect(135, 17 + i * 3.3, 24, 0.7 + i * 0.35, '#f0568a')) + line('M170 34Q167 22 171 11', palm, 1.9) + [[-14, 4], [-9, -5], [2, -9], [11, -3], [13, 6]].map(([x, y]) => line(`M171 11Q${171 + x * 0.6} ${11 + y - 3} ${171 + x} ${11 + y + 3}`, palm, 2)).join('');
  }],
  holiday: ['#ffeecb', '#e8a848', () => {
    const glow = blur(1.8);
    const bulbs = [[104, 10.5, '#ffcf6a'], [120, 15.5, '#ff6a5a'], [136, 14.8, '#8affc0'], [151, 9.5, '#ffcf6a'], [164, 11.6, '#8ac4ff'], [176, 17, '#ff6a5a']];
    return bg(lin(['#5d0f1d', '#8f1c2a', '#0f4b36'])) + line('M86 3Q112 20 140 12T184 18', '#1d0609', 0.9) + bulbs.map(([x, y, c]) => dot(x, y + 3, 4, c, `${glow} opacity=".8"`) + dot(x, y + 3, 2.1, c) + dot(x - 0.6, y + 2.3, 0.7, '#fff')).join('') + stars(8, 9);
  }],
  flame: ['#ffe6d6', '#ff5a3a', () => {
    const a = blur(3.2);
    const b = blur(1.7);
    return bg(lin(['#0e0612', '#1c0a1c'])) + path('M112 36Q128 8 146 20Q150 0 172 4Q164 16 176 36Z', '#ff3c2c', a) + path('M128 36Q140 16 152 24Q156 8 168 10Q162 22 170 36Z', '#ff9a4c', b) + path('M142 36Q150 24 157 27Q160 18 165 19Q161 28 164 36Z', '#fff0cc', b) + path('M100 36Q112 22 126 32Z', '#c03a9a', a);
  }],
  blooms: ['#7a2450', '#f08ab4', () => group(blur(0.6), bg(lin(['#f8e6ec', '#ecd6ea'])) + line('M153 34Q151 22 150 14', '#7a9a68', 1.2) + line('M172 34Q172 26 170 20', '#7a9a68', 1.2) + flower(150, 12, 11, 8, '#f284ac', '#ffd070') + flower(171, 20, 9, 7, '#c79af0', '#fff0a8') + flower(140, 28, 5, 7, '#ffb7c8', '#ffd070'))],
  linefield: ['#eef2ff', '#8fa4ff', () => {
    let d = '';
    for (let x = 66; x < W + 4; x += 6.2) for (let y = 2.6; y < H; y += 5.4) {
      const a = Math.sin(x * 0.045 + y * 0.09) * 1.3 + 0.4;
      const o = Math.max(0.06, Math.min(1, (x - 66) / 70)) * (0.35 + 0.65 * Math.max(0, Math.sin(x * 0.07 - y * 0.12)));
      d += `<path d="M${f1(x - Math.cos(a) * 2.3)} ${f1(y - Math.sin(a) * 2.3)}L${f1(x + Math.cos(a) * 2.3)} ${f1(y + Math.sin(a) * 2.3)}" opacity="${f1(o)}"/>`;
    }
    return bg('#0b0e1a') + group('stroke="#dfe6ff" stroke-width="1" stroke-linecap="round"', d);
  }],
  dither: ['#d6f4ff', '#4ac8ff', () => {
    const M = [0, 8, 2, 10, 12, 4, 14, 6, 3, 11, 1, 9, 15, 7, 13, 5];
    let d = '';
    for (let i = 0; i < 46; i++) for (let j = 0; j < 11; j++) {
      const v = (i / 46) ** 1.9 * (0.75 + 0.35 * Math.sin(j * 0.5 + i * 0.14));
      if (v > (M[(j % 4) * 4 + (i % 4)] + 0.5) / 16) d += `M${f1(44 + i * 3)} ${j * 3}h2.1v2.1h-2.1z`;
    }
    return bg('#060a14') + path(d, lin(['#2a6af0', '#5ae0ff']));
  }],
  analog: ['#f2fbff', '#5ab0e0', () => bg(lin(['#0c3558', '#1b6596', '#8fc4dc'])) + group('opacity=".92"', sprig(137, 24, -18, 7, 9, '#eef8fb')) + rect(0, 0, W, 5, '#071c30') + rect(0, 27, W, 5, '#071c30') + times(23, (i) => rect(3 + i * 8, 1.3, 4.4, 2.4, '#dcecf2', 'rx=".7"') + rect(3 + i * 8, 28.3, 4.4, 2.4, '#dcecf2', 'rx=".7"')) + line('M112 5L109 27', '#fff', 0.4, 'opacity=".5"')],
  grunge: ['#f4ead8', '#b89a6a', () => bg(lin(['#3a332a', '#8b7656'])) + noise('.035 .09', 4, '0 0 0 0 .09  0 0 0 0 .07  0 0 0 0 .05  0 0 0 4.2 -1.9', 5) + noise('.5', 2, '0 0 0 0 .96  0 0 0 0 .88  0 0 0 0 .72  0 0 0 9 -5.9', 8) + ring(158, 15, 10, '#2a1f14', 1.3, 'opacity=".55" stroke-dasharray="40 6 9 5"')],
  sheets: ['#4a3a28', '#e6cfa4', () => {
    const r = dice(11);
    let edge = '';
    for (let y = 0; y <= H; y += 1.8) edge += `L${f1(150 + Math.sin(y * 0.35) * 4 + r() * 4)} ${f1(y)}`;
    return bg('#a5814f') + noise('.6 .05', 2, '0 0 0 0 .3  0 0 0 0 .2  0 0 0 0 .1  0 0 0 2 -.9') + path(`M0 0${edge}L0 ${H}Z`, '#3a2510', `${blur(1.6)} opacity=".6" transform="translate(2 1)"`) + path(`M0 0${edge}L0 ${H}Z`, '#fffdf8', 'transform="translate(1.6 0)"') + path(`M0 0${edge}L0 ${H}Z`, lin(['#faf5ea', '#f2ead9'])) + line('M96 0L110 32M110 32L128 6', '#d9ccb4', 0.7);
  }],
  paper: ['#5c1238', '#f0707a', () => {
    const sh = blur(1.5);
    const cuts = [[116, '#ffc9b0'], [128, '#ff9c8e'], [140, '#ea6679'], [153, '#b53e6b'], [166, '#64245a']];
    return bg('#ffe9da') + cuts.map(([x, c], i) => {
      let d = `M${W + 6} 0L${x} 0`;
      for (let y = 0; y <= H; y += 2) d += `L${f1(x + 5 * Math.sin(y * 0.24 + i * 1.3))} ${y}`;
      d += `L${W + 6} ${H}Z`;
      return path(d, '#5a1030', `${sh} opacity=".45" transform="translate(-2 1)"`) + path(d, c);
    }).join('');
  }],
  longexp: ['#fff2e6', '#ff5a3a', () => {
    const glow = blur(1.8);
    const trails = [['#ff3b2f', 28, 8], ['#ff6a3c', 30, 12], ['#ffb45a', 33, 16], ['#fff4e0', 24, 4], ['#6ab4ff', 21, 1]];
    return bg('#07070c') + trails.map(([c, y, e]) => {
      const d = `M108 ${y + 5}C134 ${y + 3} 150 ${y - 3} ${W + 4} ${e}`;
      return line(d, c, 3, `${glow} opacity=".7"`) + line(d, c, 1.1) + line(d, '#fff', 0.35, 'opacity=".8"');
    }).join('');
  }],
  fluted: ['#ffffff', '#c86af0', () => {
    const reed = lin([['#fff', 0, 0.5], ['#fff', 0.25, 0.06], ['#000', 0.8, 0.12], ['#000', 1, 0.42]]);
    return bg(lin(['#2b1f9c', '#a63fd8', '#ff7f8e', '#ffc07a'])) + times(20, (i) => rect(i * 9, 0, 9, H, reed));
  }],
  lightgrid: ['#efe6ff', '#9a5cff', () => {
    const on = lin([['#b48cff', 0, 0], ['#b48cff', 0.55, 0.35], ['#fff', 0.84, 1], ['#b48cff', 1, 0.5]], false, 'gradientUnits="userSpaceOnUse" x1="0" x2="180"');
    return bg('#0a0618') + rect(0, 0, W, H, rad([['#8a3cff', 0, 0.95], ['#5a1fd0', 0.5, 0.35], ['#5a1fd0', 1, 0]], 150, 16, 46)) + group(`stroke="${on}" stroke-width=".8"`, times(5, (i) => `<path d="M0 ${f1(0.2 + i * 7.9)}H180.1"/>`) + times(23, (i) => `<path d="M${i * 8} 0L${i * 8 + 0.01} 32"/>`)) + dot(152, 16, 1.7, '#fff') + dot(144, 8, 1.1, '#fff') + dot(160, 24, 1.1, '#fff');
  }],
  cosmic: ['#ffeaf4', '#e85aa8', () => bg('#0c0722') + rect(0, 0, W, H, rad([['#fff0d8', 0], ['#ff9a7a', 0.18], ['#f0408e', 0.38], ['#5a2ad0', 0.68, 0.7], ['#2a1480', 1, 0]], 152, 17, 44)) + stars(14, 31)],
  relief: ['#f1f3f7', '#a8b2c4', () => {
    const face = lin(['#1c1f26', '#8f98a8']);
    return bg(lin(['#2a2e37', '#4a505d'])) + times(3, (i) => rect(132 + i * 16, 4 + (i % 2) * 2, 13, 24 - (i % 2) * 4, '#14161b', 'rx="6.5" transform="translate(1.4 1.4)" opacity=".6"') + rect(132 + i * 16, 4 + (i % 2) * 2, 13, 24 - (i % 2) * 4, face, 'rx="6.5"'));
  }],
  ambience: ['#fff6ea', '#ff9a6a', () => bg(lin(['#7a3f86', '#e26a62', '#ffb884'])) + dot(154, 14, 13, '#ffe9c4', blur(5)) + dot(118, 30, 12, '#ff6a8a', `${blur(6)} opacity=".7"`)],
  black: ['#e8e8ee', '#9a9aa8', () => bg(lin(['#060607', '#141518'])) + path(`M108 0H134L112 ${H}H86Z`, lin([['#fff', 0, 0], ['#fff', 0.5, 0.13], ['#fff', 1, 0]])) + ball(156, 17, 10.5, '#5a5c66', '#17181c', '#020203') + ring(156, 17, 10.5, '#8a8d99', 0.5, 'opacity=".55"')],
  sea: ['#effaf6', '#5ab8b8', () => bg(lin(['#123846', '#3a8a90', '#bfe4da'], true)) + swell(15, 2, 70, 0, '#5fb0ae', 'opacity=".55"') + swell(20, 2.2, 58, 2, '#2f8288', 'opacity=".75"') + swell(25, 1.8, 46, 4, '#15505c') + line('M118 19Q138 15 158 19T186 18', '#f0fffa', 0.8, 'opacity=".8"')],
  petals: ['#8a2450', '#ff9ab8', () => bg(lin(['#fff0f3', '#ffd0dc'])) + [[138, 9, 14, 20, '#ff9dba'], [150, 25, 16, -35, '#ffb9cd'], [166, 8, 15, 70, '#f97fa4'], [172, 28, 12, 190, '#ffa6c0'], [140, 29, 8, 40, '#ffd9e3']].map(([x, y, l, t, c]) => leaf(x, y, l, t, c, 0.5)).join('')],
  waves: ['#49407a', '#b8b0ff', () => bg('#dfe4ff') + swell(6, 3.4, 84, 0, '#ddcaff') + swell(13, 3.4, 78, 1.1, '#ffcfe4') + swell(20, 3.2, 72, 2.2, '#ffe2c6') + swell(26, 2.6, 66, 3.3, '#c9f2e2')],
  'garden-haze': ['#fff5ee', '#e88aa0', () => {
    const b = blur(4.4);
    return bg(lin(['#2c3c26', '#5d7a48'])) + group(b, dot(136, 8, 11, '#f08aa4') + dot(160, 24, 13, '#ffc0cc') + dot(176, 4, 10, '#fff0c8') + dot(114, 28, 9, '#8fb46a')) + noise('.9', 1, '0 0 0 0 1  0 0 0 0 1  0 0 0 0 1  0 0 0 1.5 -.72');
  }],
  folds: ['#eef2ff', '#6a88ff', () => bg('#101a4a') + times(6, (i) => {
    const x = 74 + i * 19;
    return path(`M${x} -2C${x + 16} 8 ${x - 8} 22 ${x + 10} 34H${x + 32}C${x + 12} 22 ${x + 38} 8 ${x + 20} -2Z`, lin(['#0c1440', '#3f5ce8', '#cdd8ff', '#2436a0']));
  })],
  terra: ['#e6f0d2', '#6a9a6a', () => bg(lin(['#0e1d17', '#24402f'])) + group('opacity=".8"', sprig(112, 34, -48, 7, 11, '#3a6a48')) + sprig(138, 36, -66, 7, 12, '#6a9a5c') + sprig(182, 32, -142, 7, 11, '#8a5a3c')],
  ocean: ['#0a4b5c', '#4ad0d8', () => {
    const edge = (x, a) => {
      let d = `M${W} 0L${x} 0`;
      for (let y = 0; y <= H; y += 2) d += `L${f1(x + a * Math.sin(y * 0.3) + 2 * Math.sin(y * 0.11 + 1))} ${y}`;
      return `${d}L${W} ${H}Z`;
    };
    return bg(lin(['#f7e6c2', '#eccf9a'])) + path(edge(117, 3), '#ffffff', 'opacity=".75"') + path(edge(123, 3.4), '#9fe9e2') + path(edge(133, 3.2), '#45cdd0') + path(edge(147, 3), '#1499b0') + path(edge(163, 2.6), '#0c6a92') + line('M138 4Q141 12 137 20', '#fff', 0.9, 'opacity=".75"');
  }],
  ink: ['#1a3c68', '#6aa0d8', () => {
    const d = 'M128 4C142 -2 168 0 174 9C181 20 168 31 150 29C134 32 118 24 120 15C121 9 124 6 128 4Z';
    return bg('#fbfaf5') + group('transform="translate(31 2) scale(.84)"', path(d, '#8fc0e4', `opacity=".65" ${blur(1)} transform="translate(-7 1)"`) + path(d, '#3b73b8', `opacity=".72" ${blur(0.5)}`) + path('M140 8C154 4 170 9 166 18C160 26 142 24 138 17C137 13 137 10 140 8Z', '#173f80', `opacity=".65" ${blur(1.6)}`) + line(d, '#1f4f92', 0.7, 'opacity=".7"') + dot(113, 8, 1.5, '#3b73b8', 'opacity=".7"') + dot(108, 24, 1, '#3b73b8', 'opacity=".7"'));
  }],
  rust: ['#ffe9d0', '#d8743a', () => bg(lin(['#1b4f52', '#3b7a74', '#d0763c', '#7c2f18'], true)) + noise('.02 .22', 3, '0 0 0 0 .2  0 0 0 0 .08  0 0 0 0 .03  0 0 0 3.4 -1.6', 9) + line('M0 15.5H180', '#ffd9a8', 0.5, 'opacity=".5"')],
  crimson: ['#ffe3df', '#ff3a3a', () => bg(lin(['#1c0207', '#8a0b1f', '#ff4436'])) + dot(154, 16, 12, '#ffb29a', `${blur(5)} opacity=".8"`) + times(16, (i) => rect(0, i * 2, W, 0.9, '#000', 'opacity=".3"'))],
  earth: ['#fff0dc', '#c08a5a', () => bg(lin(['#5f3b24', '#70452a'])) + [[92, '#8f5e3a'], [112, '#b98355'], [132, '#dab07e'], [151, '#a5673e'], [167, '#4a2b1a']].map(([x, c], i) => path(`M${W + 4} -2H${x + 12}C${x - 8} ${8 + i} ${x + 16} ${18 - i} ${x - 4} 34H${W + 4}Z`, c)).join('') + noise('.8', 1, '0 0 0 0 .1  0 0 0 0 .05  0 0 0 0 .02  0 0 0 1.6 -.8')],
  jewel: ['#f6ecff', '#3ad0a0', () => {
    const gem = (x, y, s, a, b, c, d) => group(`transform="translate(${x} ${y}) scale(${s})"`, path('M-10 -4L-5 -10H5L10 -4L0 11Z', a) + path('M-5 -10L-4 -4H4L5 -10Z', b) + path('M-10 -4H-4L0 11Z', c) + path('M4 -4H10L0 11Z', d) + path('M-10 -4L-5 -10L-4 -4Z', d));
    return bg(lin(['#170840', '#3c0f55'])) + gem(150, 16, 1.15, '#1fb07c', '#b6ffdf', '#0c7a58', '#3fdba4') + gem(170, 21, 0.75, '#e0284e', '#ffc0c8', '#96102e', '#ff5f78') + gem(134, 23, 0.55, '#2f62f0', '#c4d6ff', '#153aa8', '#6a94ff') + spark(158, 6, 3.4) + spark(173, 11, 2.2);
  }],
  sorbet: ['#a63358', '#ffa0a8', () => {
    const scoop = (x, c) => path(`M${x - 9} -2H${x + 9}V14Q${x + 8} 20 ${x + 6} 16Q${x + 4} 14 ${x + 3} 20Q${x + 1} 28 ${x - 2} 20Q${x - 4} 14 ${x - 6} 17Q${x - 8} 20 ${x - 9} 13Z`, c);
    return bg('#fff4e4') + scoop(139, '#ffd98a') + scoop(156, '#ff9fae') + scoop(173, '#a5e4c4') + dot(152, 5, 1.5, '#fff', 'opacity=".7"') + dot(169, 5, 1.5, '#fff', 'opacity=".7"');
  }],
  coastal: ['#1d4868', '#6ab0d8', () => bg(lin(['#f8ecd6', '#eed9b2'])) + path(`M${W} 32V20Q160 25 132 29Q122 30.5 112 32Z`, '#7cc4d8') + line('M110 31Q132 28 156 24T182 18', '#fff', 1.6) + group('transform="translate(150 13)"', times(8, (i) => `<path d="M0 0L${f1(11 * Math.cos(i * Math.PI / 4))} ${f1(11 * Math.sin(i * Math.PI / 4))}A11 11 0 0 1 ${f1(11 * Math.cos((i + 1) * Math.PI / 4))} ${f1(11 * Math.sin((i + 1) * Math.PI / 4))}Z" fill="${i % 2 ? '#ffffff' : '#2b6a9c'}"/>`) + dot(0, 0, 1.3, '#f0c060'))],
  cafe: ['#f8e6cf', '#c89060', () => bg(lin(['#3c2316', '#5f3b26'])) + group('transform="translate(5 0)"', dot(151, 17, 14, '#1c0f08', `${blur(2)} opacity=".6"`) + line('M163 12Q174 9 173 17Q172 22 163 21', '#f4ece0', 2.4) + dot(150, 16, 13, '#fbf5ea') + dot(150, 16, 10.6, '#8a5330') + path('M150 23C143 18 142 12 146 11C148.6 10.5 150 12.5 150 14C150 12.5 151.4 10.5 154 11C158 12 157 18 150 23Z', '#f0d4a6') + line('M145 20Q150 24.5 155 20', '#c88f58', 0.7))],
  autumn: ['#fff0d2', '#f08a3a', () => bg(lin(['#6a230d', '#c2571e', '#f0a440'])) + [[132, 9, 15, 24, '#f6c05a'], [150, 26, 16, -42, '#8a2410'], [164, 6, 15, 62, '#d8401c'], [174, 26, 13, 200, '#ffd27a']].map(([x, y, l, t, c]) => leaf(x, y, l, t, c, 0.42) + group(`transform="translate(${x} ${y}) rotate(${t})"`, line(`M-3 0H${l - 2}`, '#3a1206', 0.5, 'opacity=".6"'))).join('')],
  botanical: ['#2c5238', '#8ab07a', () => bg(lin(['#f5f7ec', '#dfe9d2'])) + sprig(137, 29, -30, 6, 9, '#6f9a68') + sprig(184, 34, -132, 6, 10, '#a5c493')],
  neutrals: ['#584636', '#d8c4a8', () => bg('#f0e8dc') + path('M92 32V16A14 14 0 0 1 120 16V32Z', '#e2d3bf') + path('M112 32V12A15 15 0 0 1 142 12V32Z', '#cdb79d') + path('M134 32V17A13 13 0 0 1 160 17V32Z', '#b59b80') + dot(166, 11, 8, '#e8d9c4')],
  y2k: ['#101736', '#9ab4f0', () => {
    const chrome = lin(['#ffffff', '#a9bce4', '#33406e', '#e9f0ff', '#8296c8', '#f6f9ff'], true);
    return bg(lin(['#eef3ff', '#c5d2f0', '#a8b8e0'])) + spark(153, 16, 14, chrome, 'stroke="#55649a" stroke-width=".5"') + spark(170, 8, 6, lin(['#ffe2f6', '#ff8ad0', '#fff'], true)) + dot(137, 26, 3.4, chrome) + dot(172, 25, 3.5, chrome);
  }],
  film: ['#fff0df', '#e07a4c', () => bg(lin(['#141d46', '#8a3550', '#e8703c', '#f8c78a'])) + noise('.85', 2, '0 0 0 0 0  0 0 0 0 0  0 0 0 0 0  0 0 0 1.7 -.95') + noise('.9', 2, '0 0 0 0 1  0 0 0 0 1  0 0 0 0 1  0 0 0 1.9 -1.15', 17)],
  lumen: ['#f2eeff', '#8a7cff', () => bg(lin(['#120b30', '#2b1a66'])) + dot(147, 20, 9, '#ff5fb8', blur(4)) + dot(164, 11, 9, '#4ad0ff', blur(4)) + rect(135, 6, 40, 20, lin([['#fff', 0, 0.42], ['#fff', 0.45, 0.06], ['#fff', 1, 0.26]], true), 'rx="10" stroke="#fff" stroke-width=".8" stroke-opacity=".75"') + line('M143 9.500H162', '#fff', 1.1, 'opacity=".85"')],
  everyday: ['#3c4868', '#b8c8ec', () => bg(lin(['#e4ecfa', '#f8e8f0', '#fff4e0'])) + dot(150, 18, 12, '#ffd9b8', blur(3.5)) + dot(150, 17, 7.5, '#fff6ea')],
  clean: ['#1a1a22', '#ffffff', () => bg('#fcfcfe') + ring(152, 16, 9.5, '#1a1a22', 0.8) + dot(152, 16, 1.6, '#ff5a3c')],
  shadow: ['#4b3624', '#d8b890', () => bg(lin(['#efdfc9', '#e2c9a6'])) + group(`${blur(0.7)} opacity=".55"`, times(6, (i) => path(`M${128 + i * 2} ${1 + i * 5.3}L${W} ${-3 + i * 5.3}V${f1(-0.4 + i * 5.3)}L${128 + i * 2} ${f1(3.8 + i * 5.3)}Z`, '#9a7650')) + rect(156, -2, 2.6, 38, '#9a7650', 'transform="rotate(4 156 16)"'))],
  '3d': ['#342a74', '#a89aff', () => bg(lin(['#efeaff', '#cfdcff'])) + `<ellipse cx="156" cy="28.5" rx="22" ry="3" fill="#5a50a8" opacity=".3" ${blur(1.5)}/>` + ball(171, 20, 7.5, '#c9fff0', '#33c7a8', '#0c6a60') + ball(140, 22, 6.5, '#ffe6b0', '#ff9a3c', '#c04a10') + ball(154, 15, 11, '#e6dcff', '#8a62ff', '#3a1cae')],
  styles: ['#ffffff', '#8ab4ff', () => {
    const panel = (x, body) => {
      const id = `c${++ids}`;
      defs += `<clipPath id="${id}"><path d="M${x + 7} 0H${x + 27}L${x + 20} 32H${x}Z"/></clipPath>`;
      return group(`clip-path="url(#${id})"`, body);
    };
    return bg(lin(['#2a3566', '#4a5a9a'])) + panel(106, bg(lin(['#8ec9ff', '#e8f6ff'], true)) + dot(118, 20, 6, '#fff') + dot(127, 22, 5, '#fff')) + panel(125, bg(lin(['#ffd07a', '#ff7a6a', '#8a3a8a'], true)) + dot(139, 16, 5, '#fff2c0')) + panel(144, bg('#061a2c') + path('M144 24Q154 4 166 14T180 6V20Q162 22 144 30Z', '#3af0b0', blur(2))) + panel(163, bg(lin(['#ffe0c8', '#f2a8a0'], true)) + path('M158 32L170 14L178 24L186 15V32Z', '#6a4a7a'));
  }],
  signature: ['#ffffff', '#b07aff', () => bg(lin(['#0c0c12', '#16141f'])) + group('transform="translate(53 2) scale(.7 .86)"', line('M108 22C114 4 122 4 120 16C118 26 112 26 116 18C122 8 128 12 127 18C126 24 131 22 134 15C137 9 139 14 138 19C137 24 143 20 146 14C149 8 151 14 149 19C147 25 156 20 161 11C164 5 168 8 162 17C158 24 168 22 176 15', lin(['#8a6aff', '#ff6ac0', '#ffc06a'], false, 'gradientUnits="userSpaceOnUse" x1="108" x2="176"'), 1.7))],
  moodboard: ['#3a3228', '#e0c8a0', () => bg('#f3ede3') + [[134, 7, -9, ['#ffb38a', '#ff6f7f']], [148, 9, 5, ['#25324f', '#6f8fc4']], [163, 5, -6, ['#f4d1ff', '#8a5cf0']]].map(([x, y, t, c]) => group(`transform="rotate(${t} ${x + 8} 16)"`, rect(x + 0.8, y + 1.2, 16, 18, '#6a5a44', 'opacity=".3"') + rect(x, y, 16, 18, '#fff') + rect(x + 1.5, y + 1.5, 13, 12, lin(c, true)))).join('') + rect(152, 6.5, 8, 2.6, '#e8c877', 'opacity=".85" transform="rotate(-10 156 8)"')],
  chromatic: ['#ffffff', '#8affd0', () => bg('#08080d') + group('style="mix-blend-mode:screen"', dot(144, 13, 10, '#ff2a4a') + `<circle cx="158" cy="13" r="10" fill="#20f080" style="mix-blend-mode:screen"/><circle cx="151" cy="23" r="10" fill="#2a5aff" style="mix-blend-mode:screen"/>`)],
  aura: ['#fff4e4', '#ff7ab0', () => bg('#1b0e34') + rect(0, 0, W, H, rad([['#fff6c8', 0], ['#ffc04c', 0.2], ['#ff5c9c', 0.42], ['#7a4cff', 0.68, 0.85], ['#1b0e34', 1, 0]], 150, 16, 42))],
  horizon: ['#fff2ea', '#ff8a5a', () => bg(lin(['#1c1546', '#8c3a86', '#ff8a58', '#ffd29a'], true)) + dot(150, 22, 9, '#fff3cf') + rect(0, 22.5, W, 10, '#1a0f30') + times(4, (i) => rect(143 + i * 1.4, 24 + i * 2.1, 14 - i * 2.8, 0.9, '#ffb27a', 'opacity=".85" rx=".4"'))],
  rings: ['#fff3e0', '#ffb45a', () => bg('#09090f') + times(5, (i) => ring(155, 16, 9 + i * 3.8, ['#fff6e4', '#ffc86a', '#ff8a4a', '#d0486a', '#6a3a9a'][i], 1.6 - i * 0.2, `opacity="${f1(1 - i * 0.16)}"`)) + dot(155, 16, 8.2, '#000') + ring(155, 16, 8.4, '#ffe9c0', 2, blur(1.2))],
  space: ['#f0ecff', '#ff9a6a', () => bg(lin(['#070816', '#14103a'])) + stars(26, 5) + `<ellipse cx="150" cy="16" rx="18" ry="5" fill="none" stroke="#ffe3ba" stroke-width="1.4" transform="rotate(-18 150 16)"/>` + ball(150, 16, 9.5, '#ffe0a8', '#ff8a5a', '#7a2460') + line('M133.4 21.600Q150 25 166.6 11', '#ffe3ba', 1.5) + dot(172, 7, 1.8, '#c9d4ff')],
  light: ['#f6f6fa', '#d0dcff', () => bg(lin(['#0b0c11', '#1d2029'])) + path('M182 -6L96 34H150Z', lin([['#fff', 0, 0.02], ['#cfe0ff', 1, 0.75]]), blur(1.4)) + rect(112, 21, 74, 7, lin(['#fff', '#8b94a8', '#22262f', '#dfe6f4', '#6a7284'], true), 'rx="3.5"')],
  type: ['#101010', '#e8ff5a', () => bg('#e6ff4f') + `<text x="137" y="27" font-family="Georgia, serif" font-size="29" font-weight="700" font-style="italic" fill="#101010">Aa</text><text x="172" y="13" font-family="Arial, sans-serif" font-size="12" font-weight="900" fill="#ff3d2e">*</text>`],
  bubbles: ['#17305e', '#9ad4ff', () => bg(lin(['#c9f0ff', '#b6b4ff'])) + [[154, 16, 11], [172, 9, 5.5], [137, 25, 4.5], [168, 26, 4.5], [139, 8, 2.6]].map(([x, y, r]) => dot(x, y, r, rad([['#fff', 0, 0.1], ['#fff', 0.7, 0.18], ['#ff9ae0', 0.88, 0.5], ['#fff', 1, 0.95]], x, y, r)) + dot(x - r * 0.38, y - r * 0.42, r * 0.17, '#fff')).join('')],
  thermal: ['#fffbe8', '#ff8a2a', () => {
    const b = blur(3.4);
    return bg(lin(['#150a5c', '#5a18a8'])) + group(b, `<ellipse cx="150" cy="17" rx="36" ry="17" fill="#d0207a"/><ellipse cx="152" cy="17" rx="26" ry="12" fill="#ff6a20"/><ellipse cx="154" cy="16" rx="16" ry="8" fill="#ffd028"/><ellipse cx="155" cy="16" rx="7" ry="4" fill="#fffbe0"/>`);
  }],
  gradient: ['#ffffff', '#c07aff', () => {
    const b = blur(7);
    return bg(lin(['#3a5cff', '#8a5cff'])) + group(b, dot(120, 2, 16, '#4ad8ff') + dot(148, 30, 17, '#ff5fa8') + dot(174, 4, 16, '#ffb45a'));
  }],
  glass: ['#ffffff', '#8ab0ff', () => bg(lin(['#ff74ae', '#7c6cff', '#49c4ff'])) + dot(143, 11, 8, '#ffe07a') + dot(168, 24, 9, '#ff5f9a') + rect(140, 5, 32, 22, '#fff', 'rx="7" fill-opacity=".34" stroke="#fff" stroke-width=".9" stroke-opacity=".9"') + line('M146 8.500H160', '#fff', 1.2, 'opacity=".9"')],
  grid: ['#e8eefc', '#7a9aff', () => bg('#0f121b') + group('stroke="#39435c" stroke-width=".7"', times(23, (i) => `<path d="M${i * 8 + 4} 0V32"/>`) + times(4, (i) => `<path d="M0 ${i * 8 + 4}H180"/>`)) + [[132, 12], [156, 20], [172, 4], [108, 28]].map(([x, y]) => line(`M${x - 2.6} ${y}H${x + 2.6}M${x} ${y - 2.6}V${y + 2.6}`, '#9ab6ff', 1.3)).join('') + line('M100 28C124 26 132 8 180 6', '#ffb45a', 1.2)],
  neon: ['#ffe2f8', '#ff4fd0', () => {
    const g = blur(2.2);
    const heart = 'M150 25C138 17 138 8 144 7C148 6.5 150 10 150 12C150 10 152 6.5 156 7C162 8 162 17 150 25Z';
    const wave = 'M164 24L170 10L176 24L182 10';
    return bg(lin(['#0b0614', '#170a24'])) + line(heart, '#ff3cc8', 3.4, g) + line(heart, '#ff8ae2', 1.7) + line(heart, '#fff', 0.6) + line(wave, '#2ad4ff', 3, g) + line(wave, '#8aeaff', 1.4);
  }],
  dots: ['#ffffff', '#5a78ff', () => bg('#2541ea') + times(13, (i) => times(4, (j) => dot(88 + i * 7.7, 4 + j * 8, 0.7 + 2.5 * Math.max(0, Math.sin(i * 0.24 - 1 + j * 0.28)), '#f4f0e2')))],
  sparkle: ['#fff0c2', '#f0c050', () => {
    const r = dice(13);
    return bg(lin(['#2a1a08', '#7a5216', '#c89232'])) + times(46, () => {
      const x = 70 + 112 * Math.sqrt(r());
      return spark(f1(x), f1(r() * H), f1(0.8 + r() * r() * 4), r() > 0.4 ? '#fff6d8' : '#ffd878', `opacity="${f1(0.4 + r() * 0.6)}"`);
    });
  }],
};

const made = new Map();
/** The group's picture as a CSS image, drawn once. */
function art(id) {
  if (!made.has(id)) {
    defs = '';
    ids = 0;
    const body = ART[id][2]();
    made.set(id, `url("data:image/svg+xml,${encodeURIComponent(`<svg xmlns="http://www.w3.org/2000/svg" width="${W}" height="${H}" viewBox="0 0 ${W} ${H}" preserveAspectRatio="xMaxYMid slice"><defs>${defs}</defs>${body}</svg>`).replace(/%20/g, ' ').replace(/%3D/g, '=').replace(/%3A/g, ':').replace(/%2F/g, '/').replace(/%22/g, "'")}")`);
  }
  return made.get(id);
}
/** Light pictures carry dark names. */
const isDarkInk = (hex) => parseInt(hex.slice(1, 3), 16) * 0.3 + parseInt(hex.slice(3, 5), 16) * 0.59 + parseInt(hex.slice(5, 7), 16) * 0.11 < 128;

const waiting = [];
export const hasGroupArt = (id) => !!ART[id];

/**
 * Gives a group's button its picture (groups without one stay plain). The pictures are drawn when
 * the page has a moment, the ones in view first, so a bar of sixty doesn't hold anything up.
 */
export function groupArt(button, id) {
  const a = ART[id];
  if (!a) return button;
  button.classList.add('art-chip');
  if (isDarkInk(a[0])) button.classList.add('on-light');
  button.style.setProperty('--art-ink', a[0]);
  button.style.setProperty('--art-glow', a[1]);
  waiting.push([button, id]);
  if (waiting.length === 1) requestAnimationFrame(() => draw(10));
  return button;
}
/** The scene alone, as a small tile (beside the group's name over its row). */
export function groupTile(id) {
  if (!ART[id]) return null;
  const el = document.createElement('span');
  el.className = 'group-tile';
  el.setAttribute('aria-hidden', 'true');
  waiting.push([el, id]);
  if (waiting.length === 1) requestAnimationFrame(() => draw(10));
  return el;
}
function draw(n) {
  for (const [b, id] of waiting.splice(0, n)) b.style.setProperty('--art', art(id));
  // (A busy page is never idle: then they come in small lots all the same.)
  if (waiting.length) (window.requestIdleCallback ? (fn) => requestIdleCallback(fn, { timeout: 60 }) : (fn) => setTimeout(fn, 20))(() => draw(20));
}
