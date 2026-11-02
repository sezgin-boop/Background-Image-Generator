// The sitemap, in parts: sitemap.xml lists sitemap-pages.xml (the home page and the apps) and one
// file per page generator (sitemap-templates.xml from make-template-pages.mjs, sitemap-backgrounds.xml
// from make-background-pages.mjs). Each generator rewrites its own part and the list.

import fs from 'fs';
import path from 'path';

export const SITE = 'https://hueloop.app';
const PAGES = ['/', '/studio', '/layouts', '/edit', '/templates/', '/backgrounds/', '/plugins', '/wallpapers'];
const today = () => new Date().toISOString().slice(0, 10);

function urlset(urls) {
  return `<?xml version="1.0" encoding="UTF-8"?>
<urlset xmlns="http://www.sitemaps.org/schemas/sitemap/0.9">
${urls.map((u) => `  <url><loc>${u.startsWith('http') ? u : SITE + u}</loc><lastmod>${today()}</lastmod></url>`).join('\n')}
</urlset>
`;
}

/** Write sitemap-<part>.xml with these addresses (paths or full URLs), then the list of parts. */
export function writeSitemap(root, part, urls) {
  fs.writeFileSync(path.join(root, `sitemap-${part}.xml`), urlset(urls));
  fs.writeFileSync(path.join(root, 'sitemap-pages.xml'), urlset(PAGES));
  const parts = fs.readdirSync(root).filter((f) => /^sitemap-[a-z-]+\.xml$/.test(f)).sort();
  fs.writeFileSync(path.join(root, 'sitemap.xml'), `<?xml version="1.0" encoding="UTF-8"?>
<sitemapindex xmlns="http://www.sitemaps.org/schemas/sitemap/0.9">
${parts.map((f) => `  <sitemap><loc>${SITE}/${f}</loc><lastmod>${new Date(fs.statSync(path.join(root, f)).mtime).toISOString().slice(0, 10)}</lastmod></sitemap>`).join('\n')}
</sitemapindex>
`);
}
