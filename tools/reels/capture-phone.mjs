// Pictures of the real studio on a phone, for the 'phone' reels (tools/reels/native-reels.js): the
// site at 360 × 640 points, 3× (so 1080 × 1920), as an iPhone. For each screen it saves the picture
// and where things are on it (in points): the preview the background plays in, the preset card and
// color looks the reel taps, and the Render video button. tools/reels/native.js draws the moving
// backgrounds into those places and the taps over them.
//
// Used by tools/make-reels.mjs: capturePhone(browser, base, capture, dir) → writes dir/<screen>.png
// and dir/screens.json.

import fs from 'fs';
import path from 'path';

const IPHONE = 'Mozilla/5.0 (iPhone; CPU iPhone OS 18_0 like Mac OS X) AppleWebKit/605.1.15 (KHTML, like Gecko) Version/18.0 Mobile/15E148 Safari/604.1';

export async function capturePhone(browser, base, cap, dir) {
  fs.mkdirSync(dir, { recursive: true });
  const ctx = await browser.newContext({ viewport: { width: 360, height: 640 }, deviceScaleFactor: 3, isMobile: true, hasTouch: true, userAgent: IPHONE });
  const page = await ctx.newPage();
  page.on('pageerror', (e) => console.error(`  studio: ${e.message}`));
  await page.goto(`${base}/studio?preset=${encodeURIComponent(cap.start)}`, { waitUntil: 'load', timeout: 120000 });
  await page.waitForSelector('#view');
  await page.waitForTimeout(6000);
  await page.click('.tour-skip', { timeout: 5000 }).catch(() => {});
  await page.waitForTimeout(800);

  /** Where an element is, in points, and how round its corners are. */
  const box = (fn, arg) => page.evaluate(([src, a]) => {
    const el = new Function('a', `return (${src})(a)`)(a);
    if (!el) return null;
    const b = el.getBoundingClientRect();
    return { x: b.x, y: b.y, w: b.width, h: b.height, r: parseFloat(getComputedStyle(el).borderTopLeftRadius) || 0 };
  }, [fn.toString(), arg]);
  const view = () => box(() => document.querySelector('#view'));
  const byText = (sel, text) => box(([s, t]) => [...document.querySelectorAll(s)].find((e) => e.offsetParent && e.textContent.includes(t)), [sel, text]);
  const screens = {};
  const shot = async (name, extra) => {
    await page.screenshot({ path: path.join(dir, `${name}.png`) });
    screens[name] = { file: `${name}.png`, ...extra };
  };

  await shot('main', { view: await view() });

  // Presets, on the category with the preset to pick.
  await page.click('.ph-tool:has-text("Presets")');
  await page.waitForTimeout(1500);
  await page.evaluate((c) => {
    const e = [...document.querySelectorAll('button')].find((x) => x.offsetParent && x.textContent.trim() === c);
    if (!e) throw new Error(`no category ${c}`);
    e.scrollIntoView({ inline: 'center', block: 'nearest' });
    e.click();
  }, cap.category);
  await page.waitForTimeout(3500);
  const card = await byText('.ph-preset, .preset-card', cap.pick);
  if (!card) throw new Error(`no preset called ${cap.pick} in ${cap.category}`);
  await shot('presets', { view: await view(), cards: { [cap.pick]: card } });
  await page.click('.ph-tool:has-text("Presets")');
  await page.waitForTimeout(1000);

  // Colors, with the color looks to tap.
  await page.click('.ph-tool:has-text("Colors")');
  await page.waitForTimeout(2500);
  const palettes = {};
  for (const name of cap.palettes || []) {
    // The look's swatch: the button whose words are its name.
    const b = await box((n) => [...document.querySelectorAll('button')].find((e) => e.offsetParent && e.textContent.trim().startsWith(n)), name);
    if (!b) throw new Error(`no color look called ${name} on the Colors sheet`);
    palettes[name] = b;
  }
  await shot('colors', { view: await view(), palettes });
  await page.click('.ph-tool:has-text("Colors")');
  await page.waitForTimeout(1000);

  // Export › Video, with its preview and the Render video button.
  await page.click('.ph-export');
  await page.waitForTimeout(2000);
  await page.click('.xnav-video');
  await page.waitForTimeout(2500);
  const preview = await box(() => [...document.querySelectorAll('.shape-preview img, .shape-preview canvas')].find((e) => e.offsetParent && e.getBoundingClientRect().width > 50));
  const render = await byText('button', 'Render video');
  if (!preview || !render) throw new Error('the Export window looked different than expected');
  await shot('export', { view: preview, buttons: { render } });

  fs.writeFileSync(path.join(dir, 'screens.json'), JSON.stringify({ scale: 3, ...screens }, null, 1));
  await ctx.close();
  return screens;
}
