// Giving the page a turn between the frames of a render, without waiting on a timer: browsers slow
// timers in hidden tabs down to about once a second, which would make a render in another tab crawl.
// A message to ourselves is answered at once, hidden or not. In a tab in front, the page is also
// drawn at least every PAINT_EVERY ms of render work, so the preview, the progress and taps keep
// going while it renders (a chain of messages alone can keep some browsers from drawing the page).

const channel = typeof MessageChannel === 'function' ? new MessageChannel() : null;
const waiting = [];
if (channel) channel.port1.onmessage = () => waiting.shift()?.();

const sleep = (ms) => new Promise((r) => setTimeout(r, ms));
const PAINT_EVERY = 50;
let painted = 0;

/** Resolve once the page has been drawn (or at once when it's hidden: no drawing then). */
function afterPaint() {
  return new Promise((resolve) => {
    let done = false;
    const go = () => {
      if (done) return;
      done = true;
      document.removeEventListener('visibilitychange', go);
      painted = performance.now();
      resolve();
    };
    document.addEventListener('visibilitychange', go);
    // The frame callback runs just before the page is drawn; the timeout, just after.
    requestAnimationFrame(() => setTimeout(go, 0));
  });
}

/** Resolve on the next task: other work (input, drawing the page) gets its turn first. */
export function nextTask() {
  if (typeof document !== 'undefined' && !document.hidden && typeof requestAnimationFrame === 'function' && performance.now() - painted > PAINT_EVERY) return afterPaint();
  if (!channel) return sleep(0);
  return new Promise((r) => {
    waiting.push(r);
    channel.port2.postMessage(0);
  });
}

/** Wait until a video or audio encoder has room for more (at most `max` waiting to be encoded). */
export async function encoderRoom(enc, max) {
  while (enc.encodeQueueSize > max) {
    if ('ondequeue' in enc) await Promise.race([new Promise((r) => enc.addEventListener('dequeue', r, { once: true })), sleep(100)]);
    else await (document.hidden ? nextTask() : sleep(2));
  }
}
