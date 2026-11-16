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
  // Two frames (one to draw it, one that says the first was handed over) and a moment more for it
  // to reach the screen: a frame that was only handed over can still get stuck behind the renderer
  // being set up. Not waited for in a tab that isn't showing (there are no frames there).
  await Promise.race([
    new Promise((resolve) => requestAnimationFrame(() => requestAnimationFrame(() => setTimeout(resolve, 60)))),
    new Promise((resolve) => setTimeout(resolve, 1000)),
  ]);
}
