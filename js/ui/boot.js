// The start screen (`.boot` in studio.html, layouts.html and edit.html; styled in css/style.css).

/**
 * Put the start screen up now and wait until it is on screen. The page's scripts have arrived and
 * the heavy part of starting is next: building the page, then the renderer and its shaders, which
 * can hold a phone's whole screen for seconds. Whatever is on screen when that begins is what stays
 * there, so it should be the Hueloop name and not a black page. (The styles alone bring it in after
 * a moment, which is what shows while the scripts are still loading.)
 */
export async function showBoot() {
  document.documentElement.classList.add('boot-now');
  clearWhenDone();
  // Two frames (one to draw it, one that says the first was handed over) and a moment more for it
  // to reach the screen: a frame that was only handed over can still get stuck behind the renderer
  // being set up. And, with the scripts arriving along with the page, this can be the page's very
  // first frame: then until the browser says it has painted something. Not waited for long in a tab
  // that isn't showing (there are no frames there).
  const wait = (ms) => new Promise((resolve) => setTimeout(resolve, ms));
  await Promise.race([
    Promise.all([
      new Promise((resolve) => requestAnimationFrame(() => requestAnimationFrame(() => setTimeout(resolve, 60)))),
      painted(),
    ]),
    wait(document.hidden ? 300 : 1000),
  ]);
}

/** Resolves once the page has shown something (at once where the browser doesn't tell). */
function painted() {
  return new Promise((resolve) => {
    try {
      if (performance.getEntriesByName('first-contentful-paint').length || !PerformanceObserver.supportedEntryTypes?.includes('paint')) return void resolve();
      const po = new PerformanceObserver((list) => {
        if (!list.getEntriesByName('first-contentful-paint').length) return;
        po.disconnect();
        resolve();
      });
      po.observe({ type: 'paint', buffered: true });
    } catch {
      resolve();
    }
  });
}

/**
 * Take the start screen out of the page once it has faded. Hidden is not enough: its orb, ripples and
 * letters are some hundred animations that never end, and a hidden element's animations still run, so
 * the browser went on restyling them on every frame for as long as the app was open.
 */
function clearWhenDone() {
  const boot = document.querySelector('.boot');
  if (!boot) return;
  const done = () => setTimeout(() => boot.remove(), 900); // (it fades for half a second)
  if (document.body.classList.contains('ready')) return void done();
  const mo = new MutationObserver(() => {
    if (!document.body.classList.contains('ready')) return;
    mo.disconnect();
    done();
  });
  mo.observe(document.body, { attributes: true, attributeFilter: ['class'] });
}
