// The background pages (/backgrounds/…, made by tools/make-background-pages.mjs): the picture at the
// top comes alive. On a computer it starts by itself; on a phone, or when the browser asks for less
// motion or less data, it waits for the Play button. It pauses when scrolled away or in a hidden tab.
// Also counts the page view and the clicks on its buttons (js/track.js).

import { track } from './track.js';
import { markPro } from './pro-mark.js';

markPro(); // members don't see the PRO badges
track('view_backgrounds');
for (const a of document.querySelectorAll('[data-track]')) a.addEventListener('click', () => track(a.dataset.track));
// The wallpaper at the phone's own shape: Android phones are taller than the iPhone size.
if (/Android/i.test(navigator.userAgent)) for (const a of document.querySelectorAll('[data-phone-size]')) a.href = a.href.replace('size=iphone', 'size=android');

const stage = document.querySelector('.bg-stage[data-preset]');
const canvas = stage?.querySelector('canvas');
const button = stage?.querySelector('.bg-play');
const motion = { r: null, state: null, on: false, seen: true, start: 0, raf: 0, loading: null };

async function load() {
  motion.loading ||= (async () => {
    const [{ Renderer }, { renderFrame, frameReady }, { SCENE_PRESETS }, { hydrate, clone }] = await Promise.all([
      import('./renderer.js'), import('./frame.js'), import('./presets.js'), import('./state.js'),
    ]);
    const p = SCENE_PRESETS.find((x) => x.id === stage.dataset.preset);
    if (!p) throw new Error('No such preset');
    motion.state = hydrate(clone(p.state));
    motion.state.preset = p.id;
    motion.r = new Renderer(canvas, { preserveDrawingBuffer: true });
    motion.draw = renderFrame;
    motion.ready = frameReady;
  })();
  return motion.loading;
}

function frame(now) {
  motion.raf = 0;
  if (!motion.on || !motion.seen || document.hidden) return;
  const w = canvas.clientWidth;
  const h = canvas.clientHeight;
  if (w > 1 && h > 1) {
    let k = Math.min(1.5, window.devicePixelRatio || 1);
    k = Math.min(k, Math.sqrt(1.6e6 / (w * h)));
    const size = { width: Math.round(w * k), height: Math.round(h * k) };
    motion.state.canvas.width = size.width;
    motion.state.canvas.height = size.height;
    // Start where the still picture was taken, so the change from picture to motion is seamless.
    const t = ((now - motion.start) / 1000 / (motion.state.anim.duration || 12) + 0.15) % 1;
    try {
      // Its shaders are built in the background first, with the picture showing (6 s at most).
      if (!stage.classList.contains('live') && now - motion.start < 6000 && !motion.ready(motion.r, motion.state, t, size)) {
        motion.raf = requestAnimationFrame(frame);
        return;
      }
      motion.draw(motion.r, motion.state, t, size);
    } catch (e) {
      console.warn('Preview failed', e);
      stop();
      return;
    }
    stage.classList.add('live');
  }
  motion.raf = requestAnimationFrame(frame);
}

async function play() {
  if (motion.on) return;
  button.disabled = true;
  try {
    await load();
  } catch (e) {
    console.warn('No live preview', e);
    button.hidden = true;
    return;
  }
  motion.on = true;
  motion.start = performance.now();
  stage.classList.add('playing');
  button.disabled = false;
  button.setAttribute('aria-label', 'Pause');
  wake();
}

function stop() {
  motion.on = false;
  stage.classList.remove('playing');
  button.setAttribute('aria-label', 'Play');
}

function wake() {
  if (motion.on && motion.seen && !document.hidden && !motion.raf) motion.raf = requestAnimationFrame(frame);
}

if (stage && canvas && button) {
  button.addEventListener('click', () => (motion.on ? stop() : play()));
  new IntersectionObserver(([e]) => {
    motion.seen = e.isIntersecting;
    wake();
  }).observe(stage);
  document.addEventListener('visibilitychange', wake);
  const calm = window.matchMedia('(prefers-reduced-motion: reduce)').matches || navigator.connection?.saveData;
  const desktop = window.matchMedia('(pointer: fine)').matches && window.innerWidth > 700;
  if (desktop && !calm) {
    const go = () => play();
    if (window.requestIdleCallback) requestIdleCallback(go, { timeout: 1500 });
    else setTimeout(go, 400);
  }
}
