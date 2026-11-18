// Bundles the site's code (js/) so a page loads a few files instead of a hundred, and so they can be
// kept by the browser: each page's own file is in build/app/ (checked on every visit, like the page)
// and everything it shares with other pages or loads later is in build/chunks/, under names that
// change with their contents, so those are kept for a year. The pages load build/app/*.js; js/ stays
// the source (and is still served, for the live wallpaper's HTML export and the template pages).
//
//   cd tools && npm ci              (once: esbuild and Playwright, pinned in tools/package.json)
//   node tools/build.mjs            after changing anything in js/ (commit build/ with it)
//   node tools/build.mjs --check    fails if build/ isn't what js/ makes (run on every pull request)
//
// Chunks of the last committed build (the one that is live) are kept too, so a page opened before a
// deploy can still load the parts it asks for later (a video export's muxer, say); older ones go.

import * as esbuild from 'esbuild';
import fs from 'fs';
import path from 'path';
import { execFileSync } from 'child_process';

const root = path.resolve(path.dirname(new URL(import.meta.url).pathname), '..');
const OUT = path.join(root, 'build');
const check = process.argv.includes('--check');

/** The pages' own files (build/app/<name>.js) and the source each starts from. */
export const ENTRIES = {
  home: 'js/home.js',
  studio: 'js/main.js',
  layouts: 'js/layout/app.js',
  edit: 'js/edit/app.js',
  plugin: 'js/plugin/app.js',
  'preset-page': 'js/preset-page.js',
  'canva-connect': 'js/canva-connect.js',
  wallpapers: 'js/wallpapers.js',
  community: 'js/community-page.js',
};
/** Which page loads which file (the script tag each page has). */
const PAGES = {
  'index.html': 'home',
  'studio.html': 'studio',
  'layouts.html': 'layouts',
  'edit.html': 'edit',
  'plugin.html': 'plugin',
  'ae.html': 'plugin',
  'canva/connect.html': 'canva-connect',
  'wallpapers.html': 'wallpapers',
  'community.html': 'community',
};

// Bumped to give every chunk a new name at once. A CDN edge can keep a wrong answer for a chunk's
// name: during a deploy, a chunk asked for before it had arrived came back as the home page (a 200
// with the page's HTML), and the edge kept that for a year under /build/chunks/*'s caching. New
// names are the way out (2: after the 2026-11-17 deploy).
// Since 2026-11-18 the site has a 404.html, so Pages answers an address with no file with a 404
// and no-store, and nothing wrong is kept; this stays as the way out should it happen again.
const GENERATION = 2;

async function bundle(outdir) {
  return esbuild.build({
    absWorkingDir: root,
    entryPoints: Object.fromEntries(Object.entries(ENTRIES).map(([k, v]) => [k, path.join(root, v)])),
    outdir,
    entryNames: 'app/[name]',
    chunkNames: 'chunks/[name]-[hash]',
    bundle: true,
    splitting: true,
    format: 'esm',
    target: ['es2022', 'safari16'],
    // Shorter, but names are kept, so an error report still says where it happened.
    minifyWhitespace: true,
    minifySyntax: true,
    keepNames: true,
    legalComments: 'none',
    banner: { js: `/*g${GENERATION}*/` },
    metafile: true,
    logLevel: 'warning',
  });
}

const list = (dir) => (fs.existsSync(dir) ? fs.readdirSync(dir).sort() : []);

if (check) {
  // Build into a scratch folder and compare with build/ (chunks of the build before may be extra).
  const tmp = fs.mkdtempSync(path.join(root, '.build-check-'));
  try {
    await bundle(tmp);
    const bad = [];
    for (const sub of ['app', 'chunks']) {
      for (const f of list(path.join(tmp, sub))) {
        const want = fs.readFileSync(path.join(tmp, sub, f));
        const have = path.join(OUT, sub, f);
        if (!fs.existsSync(have) || !want.equals(fs.readFileSync(have))) bad.push(`build/${sub}/${f}`);
      }
    }
    for (const [page, name] of Object.entries(PAGES)) {
      if (!fs.readFileSync(path.join(root, page), 'utf8').includes(`src="/build/app/${name}.js"`)) bad.push(`${page} (doesn't load /build/app/${name}.js)`);
    }
    if (bad.length) {
      console.error(`build/ is out of date with js/; run node tools/build.mjs and commit build/:\n  ${bad.join('\n  ')}`);
      process.exit(1);
    }
    console.log('build/ matches js/');
  } finally {
    fs.rmSync(tmp, { recursive: true, force: true });
  }
} else {
  const manifest = path.join(OUT, 'manifest.json');
  // The live build: build/manifest.json as committed (or as it is, outside git).
  let before = { chunks: [] };
  try {
    before = JSON.parse(execFileSync('git', ['show', 'HEAD:build/manifest.json'], { cwd: root, encoding: 'utf8', stdio: ['ignore', 'pipe', 'ignore'] }));
  } catch {
    if (fs.existsSync(manifest)) before = JSON.parse(fs.readFileSync(manifest, 'utf8'));
  }
  fs.rmSync(path.join(OUT, 'app'), { recursive: true, force: true });
  const result = await bundle(OUT);
  const chunks = Object.keys(result.metafile.outputs).filter((f) => f.startsWith('build/chunks/')).map((f) => path.basename(f));
  // Keep this build's chunks and the live one's; remove the rest.
  const keep = new Set([...chunks, ...(before.chunks || [])]);
  for (const f of list(path.join(OUT, 'chunks'))) if (!keep.has(f)) fs.rmSync(path.join(OUT, 'chunks', f));
  fs.writeFileSync(manifest, `${JSON.stringify({ chunks, previous: before.chunks || [] }, null, 1)}\n`);

  // Point each page at its file.
  for (const [page, name] of Object.entries(PAGES)) {
    const file = path.join(root, page);
    const html = fs.readFileSync(file, 'utf8');
    const next = html.replace(/<script type="module" src="\/(?:js\/[\w/-]+|build\/app\/[\w-]+)\.js"><\/script>/, `<script type="module" src="/build/app/${name}.js"></script>`);
    if (next === html && !html.includes(`/build/app/${name}.js`)) throw new Error(`${page}: no module script to point at /build/app/${name}.js`);
    if (next !== html) fs.writeFileSync(file, next);
  }

  const size = (f) => fs.statSync(path.join(root, f)).size;
  for (const [name] of Object.entries(ENTRIES)) {
    const out = `build/app/${name}.js`;
    const statics = result.metafile.outputs[out].imports.filter((i) => i.kind === 'import-statement').map((i) => i.path);
    const total = size(out) + statics.reduce((s, f) => s + size(f), 0);
    console.log(`${name.padEnd(14)} ${(total / 1024).toFixed(0).padStart(5)} KB in ${1 + statics.length} files`);
  }
  console.log(`${chunks.length} chunks (and ${keep.size - chunks.length} kept from the live build)`);
}
