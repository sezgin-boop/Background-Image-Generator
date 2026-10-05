// A live Hueloop design behind a window's title (the Pro and sign-in windows): a different preset
// each time the window opens, drawn only while it's open. Without WebGL the header gets the
// `no-gl` class and keeps its CSS colors.

import { Renderer } from '../renderer.js';
import { renderFrame } from '../frame.js';
import { SCENE_PRESETS } from '../presets.js';
import { hydrate, clone } from '../state.js';

const reducedMotion = () => window.matchMedia?.('(prefers-reduced-motion: reduce)').matches;

export function createLiveHero(header, canvas, presetIds) {
  let renderer = null;
  let state = null;
  let raf = 0;
  let index = Math.floor(Math.random() * presetIds.length);
  const fail = () => header.classList.add('no-gl');

  function start() {
    stop();
    const p = SCENE_PRESETS.find((x) => x.id === presetIds[index++ % presetIds.length]);
    if (!p) return;
    try {
      renderer = renderer || new Renderer(canvas);
    } catch {
      fail();
      return;
    }
    state = hydrate(clone(p.state));
    const t0 = performance.now();
    const draw = (now) => {
      const r = canvas.getBoundingClientRect();
      if (r.width < 2) {
        raf = requestAnimationFrame(draw);
        return;
      }
      const dpr = Math.min(1.5, window.devicePixelRatio || 1);
      const size = { width: Math.round(r.width * dpr), height: Math.round(r.height * dpr) };
      state.canvas.width = size.width;
      state.canvas.height = size.height;
      const loopT = (((now - t0) / 1000) / state.anim.duration + 0.15) % 1;
      try {
        renderFrame(renderer, state, loopT, size);
      } catch {
        fail();
        return;
      }
      if (!reducedMotion()) raf = requestAnimationFrame(draw);
    };
    raf = requestAnimationFrame(draw);
  }
  function stop() {
    cancelAnimationFrame(raf);
    raf = 0;
  }
  return { start, stop };
}
