// Giving the page a turn between the frames of a render, without waiting on a timer: browsers slow
// timers in hidden tabs down to about once a second, which would make a render in another tab crawl.
// A message to ourselves is answered at once, hidden or not.

const channel = typeof MessageChannel === 'function' ? new MessageChannel() : null;
const waiting = [];
if (channel) channel.port1.onmessage = () => waiting.shift()?.();

const sleep = (ms) => new Promise((r) => setTimeout(r, ms));

/** Resolve on the next task: other work (input, drawing the page) gets its turn first. */
export function nextTask() {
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
