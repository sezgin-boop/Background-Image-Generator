// The timeline's playhead while a design plays: the filled part of the track and the knob, moved by
// the browser itself (two animations as long as the loop) instead of by the page on every frame.
// Moving anything from the page's code, even one slider, makes the browser put all of the Studio's
// layers together again, 3 to 4 ms each time: half of a frame's time went to a moving dot. While it
// plays the slider under it (#scrub) keeps still; paused, the slider shows the moment as before.

import { h } from './dom.js';

export function createPlayhead(scrub) {
  const bar = h('i', { class: 'scrub-head-bar' });
  const knob = h('span', { class: 'scrub-head-knob' }, h('i'));
  const el = h('div', { class: 'scrub-head', 'aria-hidden': 'true', hidden: true }, h('span', { class: 'scrub-head-track' }, bar), knob);
  scrub.after(el);
  let anims = null;
  let ms = 0;
  let on = false;
  const stop = () => {
    anims?.forEach((a) => a.cancel());
    anims = null;
  };
  return {
    /** Each frame: whether it plays, the time shown and the loop's length (seconds). */
    update(playing, time, duration) {
      if (playing !== on) {
        on = playing;
        el.hidden = !on;
        scrub.classList.toggle('playing', on);
        if (!on) stop();
      }
      if (!on) return;
      const at = time * 1000;
      if (!anims || ms !== duration * 1000) {
        stop();
        ms = duration * 1000;
        const opts = { duration: ms, iterations: Infinity };
        anims = [
          bar.animate([{ transform: 'scaleX(0)' }, { transform: 'scaleX(1)' }], opts),
          knob.animate([{ transform: 'translateX(0)' }, { transform: 'translateX(100%)' }], opts),
        ];
        anims.forEach((a) => (a.currentTime = at));
        return;
      }
      // The design's clock can fall behind (a slow moment, a tab left in the background): follow it.
      const off = Math.abs(((anims[0].currentTime || 0) % ms) - at);
      if (Math.min(off, ms - off) > 80) anims.forEach((a) => (a.currentTime = at));
    },
  };
}
