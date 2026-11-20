// Stylize › Where › Brush: a mask painted on the picture. It is a small picture of its own (192 px
// on its long side, soft-edged strokes), kept in the edit as a data: address so it is saved and
// undone with the rest. Stylize reads it as a mask (white: the style shows).
//
//   paint.load(url, aspect)        // the mask kept in the edit (or '' for none)
//   paint.stroke(x0, y0, x1, y1, size, erase)   // 0..1 across and down
//   paint.url()                    // to keep in the edit after a stroke
//   paintMap()                     // { data, w, h, id } for Stylize, or null when nothing is painted

const SIDE = 192;
let canvas = null;
let g = null;
let map = null;
let ver = 0;
let shown = '';
const subs = new Set();

function ensure(aspect = 1) {
  const w = aspect >= 1 ? SIDE : Math.max(8, Math.round(SIDE * aspect));
  const h = aspect >= 1 ? Math.max(8, Math.round(SIDE / aspect)) : SIDE;
  if (canvas && canvas.width === w && canvas.height === h) return;
  const old = canvas;
  canvas = document.createElement('canvas');
  canvas.width = w;
  canvas.height = h;
  g = canvas.getContext('2d', { willReadFrequently: true });
  if (old) g.drawImage(old, 0, 0, w, h);
}

function sync() {
  const d = g.getImageData(0, 0, canvas.width, canvas.height).data;
  const out = new Uint8Array(canvas.width * canvas.height);
  let any = false;
  for (let i = 0; i < out.length; i++) {
    out[i] = d[i * 4 + 3];
    if (out[i] > 8) any = true;
  }
  map = any ? { data: out, w: canvas.width, h: canvas.height, id: `p${++ver}` } : null;
  for (const fn of subs) fn();
}

export const paintMap = () => map;

export const paint = {
  onChange(fn) {
    subs.add(fn);
    return () => subs.delete(fn);
  },
  /** The mask kept in the edit: drawn afresh when it isn't the one already here (an undo, a reload). */
  load(url, aspect = 1) {
    ensure(aspect);
    if (url === shown) return;
    shown = url;
    g.clearRect(0, 0, canvas.width, canvas.height);
    if (!url) return sync();
    const img = new Image();
    img.onload = () => {
      if (shown !== url) return;
      g.clearRect(0, 0, canvas.width, canvas.height);
      g.drawImage(img, 0, 0, canvas.width, canvas.height);
      sync();
    };
    img.onerror = () => sync();
    img.src = url;
  },
  /** A stroke from one point to the next (0..1 across and down); `size` is the brush's width, 0..1 of the short side. */
  stroke(x0, y0, x1, y1, size, erase) {
    ensure(canvas ? canvas.width / canvas.height : 1);
    const r = Math.max(1.5, size * Math.min(canvas.width, canvas.height) * 0.5);
    g.globalCompositeOperation = erase ? 'destination-out' : 'source-over';
    g.strokeStyle = '#fff';
    g.fillStyle = '#fff';
    g.lineCap = 'round';
    g.lineJoin = 'round';
    g.lineWidth = r * 2;
    g.shadowColor = '#fff';
    g.shadowBlur = erase ? 0 : r * 0.35;
    g.beginPath();
    g.moveTo(x0 * canvas.width, y0 * canvas.height);
    g.lineTo(x1 * canvas.width + 0.01, y1 * canvas.height + 0.01);
    g.stroke();
    g.shadowBlur = 0;
    g.globalCompositeOperation = 'source-over';
    sync();
  },
  url() {
    shown = map ? canvas.toDataURL('image/png') : '';
    return shown;
  },
  clear() {
    if (!canvas) return;
    g.clearRect(0, 0, canvas.width, canvas.height);
    shown = '';
    sync();
  },
};
