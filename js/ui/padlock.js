// A glossy padlock for the sign-in code: a chrome shackle over a dark violet body with the Hueloop
// spark set into it. The spark glows brighter with each digit typed (progress), the lock shakes at
// a wrong code and its shackle springs open at the right one. Drawn in SVG, styled in style.css.

const NS = 'http://www.w3.org/2000/svg';
const SPARK = 'M0-10C1-2 2-1 10 0 2 1 1 2 0 10-1 2-2 1-10 0-2-1-1-2 0-10Z';
let uid = 0;

function el(name, attrs = {}, ...kids) {
  const n = document.createElementNS(NS, name);
  for (const [k, v] of Object.entries(attrs)) n.setAttribute(k, v);
  n.append(...kids);
  return n;
}
const stops = (...s) => s.map(([o, c, a = 1]) => el('stop', { offset: o, 'stop-color': c, 'stop-opacity': a }));

export function padlock() {
  const id = `pl${++uid}`;
  const u = (n) => `url(#${id}-${n})`;
  const defs = el('defs', {},
    // The glow behind it, in the brand's violet and pink.
    el('radialGradient', { id: `${id}-glow`, cx: '50%', cy: '55%', r: '50%' }, ...stops([0, '#8b5cf6', 0.6], [0.4, '#a35cf0', 0.26], [0.7, '#ff5e8a', 0.08], [1, '#ff5e8a', 0])),
    el('radialGradient', { id: `${id}-floor`, cx: '50%', cy: '50%', r: '50%' }, ...stops([0, '#000000', 0.6], [1, '#000000', 0])),
    // Polished metal across the shackle: dark edge, a bright band, then shade.
    el('linearGradient', { id: `${id}-chrome`, x1: '48', y1: '0', x2: '112', y2: '0', gradientUnits: 'userSpaceOnUse' },
      ...stops([0, '#2a2450'], [0.16, '#e9e5ff'], [0.3, '#a49bdc'], [0.55, '#4b4282'], [0.8, '#211c40'], [0.93, '#8f86c8'], [1, '#3a3368'])),
    el('linearGradient', { id: `${id}-body`, x1: '0', y1: '84', x2: '0', y2: '162', gradientUnits: 'userSpaceOnUse' },
      ...stops([0, '#30276a'], [0.38, '#18123a'], [1, '#07051a'])),
    el('linearGradient', { id: `${id}-side`, x1: '30', y1: '0', x2: '130', y2: '0', gradientUnits: 'userSpaceOnUse' },
      ...stops([0, '#ffffff', 0.14], [0.12, '#ffffff', 0.04], [0.5, '#ffffff', 0], [0.88, '#000000', 0.22], [1, '#000000', 0.35])),
    el('linearGradient', { id: `${id}-rim`, x1: '0', y1: '84', x2: '0', y2: '162', gradientUnits: 'userSpaceOnUse' },
      ...stops([0, '#d8ceff', 0.75], [0.25, '#a78bfa', 0.18], [1, '#ff5e8a', 0.22])),
    el('linearGradient', { id: `${id}-spark`, x1: '-10', y1: '-10', x2: '10', y2: '10', gradientUnits: 'userSpaceOnUse' },
      ...stops([0, '#a78bfa'], [0.5, '#e07bf2'], [1, '#ff7aa2'])),
    // Fine lines in the metal, like the brushed finish of a real lock.
    el('pattern', { id: `${id}-lines`, width: '4', height: '3', patternUnits: 'userSpaceOnUse' }, el('rect', { width: '4', height: '1', fill: '#ffffff', 'fill-opacity': '0.035' })),
    el('clipPath', { id: `${id}-clip` }, el('rect', { x: '30', y: '84', width: '100', height: '78', rx: '15' })));

  const shackle = el('g', { class: 'pl-shackle' },
    // The right leg is the long one: lifted, it stays in the body and the left one comes free.
    el('path', { d: 'M50 92V60a30 30 0 0 1 60 0v62', fill: 'none', stroke: u('chrome'), 'stroke-width': '13', 'stroke-linecap': 'round' }),
    // Its own highlight along the inside of the bend.
    el('path', { d: 'M47 93V60a33 33 0 0 1 33-33', fill: 'none', stroke: '#ffffff', 'stroke-opacity': '0.28', 'stroke-width': '1.6', 'stroke-linecap': 'round' }));

  const spark = el('g', { class: 'pl-spark', transform: 'translate(80 123) scale(1.45)' },
    // Pressed into the metal: a dark edge below, the lit spark on it.
    el('path', { d: SPARK, transform: 'translate(0 0.9)', fill: '#05040c', 'fill-opacity': '0.8' }),
    el('path', { d: SPARK, fill: u('spark'), class: 'pl-spark-lit' }));

  const body = el('g', { class: 'pl-body' },
    el('rect', { x: '30', y: '84', width: '100', height: '78', rx: '15', fill: u('body') }),
    el('g', { 'clip-path': u('clip') },
      el('rect', { x: '30', y: '84', width: '100', height: '78', fill: u('lines') }),
      el('rect', { x: '30', y: '84', width: '100', height: '78', fill: u('side') }),
      // A soft reflection across the top.
      el('path', { d: 'M30 84h100v14c-34 9-66 9-100 0Z', fill: '#ffffff', 'fill-opacity': '0.07' })),
    el('rect', { x: '30.6', y: '84.6', width: '98.8', height: '76.8', rx: '14.4', fill: 'none', stroke: u('rim'), 'stroke-width': '1.2' }),
    spark);

  const svg = el('svg', { class: 'pl-svg', viewBox: '0 0 160 176', 'aria-hidden': 'true' },
    defs,
    el('ellipse', { class: 'pl-glow', cx: '80', cy: '108', rx: '104', ry: '84', fill: u('glow') }),
    el('ellipse', { cx: '80', cy: '167', rx: '58', ry: '8', fill: u('floor'), class: 'pl-floor' }),
    shackle,
    body);

  const wrap = document.createElement('div');
  wrap.className = 'padlock';
  wrap.append(svg);

  let timer = 0;
  return {
    el: wrap,
    /** How much of the code is typed, 0 to 1: the spark and the glow brighten. */
    progress(p) {
      wrap.style.setProperty('--pl-p', String(Math.max(0, Math.min(1, p))));
    },
    shake() {
      wrap.classList.remove('shake');
      void wrap.offsetWidth;
      wrap.classList.add('shake');
    },
    /** The shackle springs open; resolves once it has. */
    unlock() {
      wrap.classList.add('open');
      clearTimeout(timer);
      return new Promise((resolve) => {
        timer = setTimeout(resolve, window.matchMedia?.('(prefers-reduced-motion: reduce)').matches ? 150 : 650);
      });
    },
    reset() {
      clearTimeout(timer);
      wrap.classList.remove('open', 'shake');
      wrap.style.setProperty('--pl-p', '0');
    },
  };
}
