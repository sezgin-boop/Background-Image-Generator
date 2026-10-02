// Layouts in miniature: templates and carousels drawn on a background as finished pictures, for
// previews outside the editor (the studio's Layouts card and panel).

import { newDoc, formatById } from './doc.js';
import { TEMPLATES, CAROUSELS, makeTheme, bgLook, buildPage, carouselRoles, carouselById, templateById } from './templates.js';
import { pagePixels, composePage } from './bg.js';
import { fontsFor } from './actions.js';
import { NICHES } from './niches.js';

export { NICHES };

/** Templates that suit a page shape without a kit: a few favourites for each. */
const PICKS = {
  single: ['photo-card', 'big-quote', 'announce', 'product'],
  tall: ['new-post', 'links', 'announce', 'portrait'],
  wide: ['thumbnail', 'split', 'minimal', 'big-number'],
  square: ['photo-card', 'big-quote', 'glass', 'announce'],
};

/**
 * What to show for a format (and a kit): n templates ({ template }) or, for a carousel format, the
 * kit's (or a favourite) carousel ({ carousel }).
 */
export function picksFor(formatId, niche = '', n = 3) {
  const f = formatById(formatId);
  if (f.pages) {
    const c = niche ? CAROUSELS.find((x) => x.niche === niche) : carouselById('tips');
    return c ? [{ carousel: c.id, name: c.name }] : [];
  }
  if (niche) return TEMPLATES.filter((t) => t.niche === niche).slice(0, n).map((t) => ({ template: t.id, name: t.name }));
  const r = f.h / f.w;
  const ids = r >= 1.6 ? PICKS.tall : r < 0.85 ? PICKS.wide : r < 1.15 ? PICKS.square : PICKS.single;
  return ids.slice(0, n).map((id) => templateById(id)).filter(Boolean).map((t) => ({ template: t.id, name: t.name }));
}

/**
 * The pages of a template or carousel ({ template } or { carousel, pages }) on a background state,
 * each `width` px wide, as canvases.
 */
export async function miniPages(state, { format = 'ig-post', template, carousel, pages = 3, width = 200, pxRatio = 0, mock = false }) {
  const f = formatById(format);
  const t = carousel ? carouselById(carousel) : templateById(template);
  if (!t) return [];
  await fontsFor(t);
  const n = carousel ? Math.max(2, pages) : 1;
  const doc = newDoc({ format: f.id, bg: state, pages: n });
  doc.seamless = !!t.seamless;
  const roles = carousel ? carouselRoles(n) : [{}];
  doc.pages.forEach((p, i) => {
    const px = pagePixels(doc, i);
    const look = bgLook(state, px.data);
    const T = makeTheme(doc.w, doc.h, { ...look, safe: f.safe, seed: i * 3, page: i + 1, pages: n, bgPx: px });
    p.role = roles[i].role || '';
    p.elements = buildPage(T, carousel ? { carousel, role: roles[i].role, k: roles[i].k } : { template });
  });
  const h = Math.round((width * doc.h) / doc.w);
  const out = [];
  // `mock`: photo frames as "Your photo" (the site's template pages), else as in the app, with
  // "Upload your photo" sized for the screen (pxRatio: canvas pixels per CSS pixel).
  for (let i = 0; i < doc.pages.length; i++) out.push(await composePage(doc, i, width, h, { frames: !mock, labels: !mock, pxRatio, mock }));
  return out;
}
