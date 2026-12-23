// Bundles the site's code (js/) so a page loads a few files instead of a hundred, and so they can be
// kept by the browser: each page's own file is in build/app/ (checked on every visit, like the page)
// and everything it shares with other pages or loads later is in build/chunks/, under names that
// change with their contents, so those are kept for a year. The pages load build/app/*.js; js/ stays
// the source (and is still served, for the live wallpaper's HTML export and the template pages).
//
// The styles (css/) too: each page's stylesheets are copied to build/css/ without their notes and
// spacing, under names with their contents' fingerprint, and the page links those. And each page says
// up front which parts its file will load, so the browser fetches them all at once.
//
//   cd tools && npm ci              (once: esbuild and Playwright, pinned in tools/package.json)
//   node tools/build.mjs            after changing anything in js/ or css/ (commit build/ and the pages with it)
//   node tools/build.mjs --check    fails if build/ isn't what js/ and css/ make (run on every pull request)
//
// Chunks of the last committed build (the one that is live) are kept too, so a page opened before a
// deploy can still load the parts it asks for later (a video export's muxer, say); older ones go.

import * as esbuild from 'esbuild';
import fs from 'fs';
import path from 'path';
import { createHash } from 'crypto';
import { execFileSync } from 'child_process';
import { squeezeGlsl } from './squeeze-glsl.mjs';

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

/** The shaders' notes and indentation stay out of the bundles (tools/squeeze-glsl.mjs). */
const shaders = {
  name: 'shaders',
  setup(b) {
    b.onLoad({ filter: /js\/(?:renderer|edit\/develop|edit\/art\/shaders2?)\.js$/ }, (a) => ({ contents: squeezeGlsl(fs.readFileSync(a.path, 'utf8')), loader: 'js' }));
  },
};

/** A stylesheet without its notes and spacing (nothing else changes), and the name it's kept under. */
const styles = new Map();
function stylesheet(name) {
  if (!styles.has(name)) {
    const { code } = esbuild.transformSync(fs.readFileSync(path.join(root, 'css', `${name}.css`), 'utf8'), { loader: 'css', minifyWhitespace: true, legalComments: 'none' });
    styles.set(name, { file: `${name}-${createHash('sha256').update(code).digest('hex').slice(0, 8)}.css`, code });
  }
  return styles.get(name);
}

/**
 * A page with its links to what this build made: its styles, the parts to fetch early, its file. (The
 * parts say "low": they come after the styles, which the page can't be drawn without; asked for as
 * equals, half a megabyte of code held the studio's start screen back for seconds on a slow line.)
 */
function linkPage(html, name, metafile) {
  const out = `build/app/${name}.js`;
  const parts = metafile.outputs[Object.keys(metafile.outputs).find((f) => f.endsWith(`app/${name}.js`))].imports
    .filter((i) => i.kind === 'import-statement').map((i) => path.basename(i.path)).sort();
  const early = ['<!-- parts of the page\u2019s code, fetched along with it (tools/build.mjs) -->', ...parts.map((f) => `<link rel="modulepreload" href="/build/chunks/${f}" fetchpriority="low">`)];
  const begin = '  <!-- build -->\n';
  const end = '  <!-- /build -->\n';
  const at = html.indexOf(begin);
  if (at >= 0) html = html.slice(0, at) + html.slice(html.indexOf(end) + end.length);
  return html
    .replace(/<link rel="stylesheet" href="\/(?:css\/([\w-]+)|build\/css\/([\w-]+)-[0-9a-f]{8})\.css">/g, (_, a, b) => `<link rel="stylesheet" href="/build/css/${stylesheet(a || b).file}">`)
    .replace(/<script type="module" src="\/(?:js\/[\w/-]+|build\/app\/[\w-]+)\.js"><\/script>/, `<script type="module" src="/${out}"></script>`)
    .replace('</head>', `${begin}${early.map((l) => `  ${l}\n`).join('')}${end}</head>`);
}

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
    plugins: [shaders],
  });
}

const list = (dir) => (fs.existsSync(dir) ? fs.readdirSync(dir).sort() : []);

if (check) {
  // Build into a scratch folder and compare with build/ (chunks of the build before may be extra).
  const tmp = fs.mkdtempSync(path.join(root, '.build-check-'));
  try {
    const { metafile } = await bundle(tmp);
    const bad = [];
    for (const sub of ['app', 'chunks']) {
      for (const f of list(path.join(tmp, sub))) {
        const want = fs.readFileSync(path.join(tmp, sub, f));
        const have = path.join(OUT, sub, f);
        if (!fs.existsSync(have) || !want.equals(fs.readFileSync(have))) bad.push(`build/${sub}/${f}`);
      }
    }
    for (const [page, name] of Object.entries(PAGES)) {
      const html = fs.readFileSync(path.join(root, page), 'utf8');
      if (!html.includes(`src="/build/app/${name}.js"`)) bad.push(`${page} (doesn't load /build/app/${name}.js)`);
      else if (linkPage(html, name, metafile) !== html) bad.push(`${page} (its links to styles and parts)`);
    }
    for (const { file, code } of styles.values()) {
      const have = path.join(OUT, 'css', file);
      if (!fs.existsSync(have) || fs.readFileSync(have, 'utf8') !== code) bad.push(`build/css/${file}`);
    }
    if (bad.length) {
      console.error(`build/ is out of date with js/ or css/; run node tools/build.mjs and commit build/:\n  ${bad.join('\n  ')}`);
      process.exit(1);
    }
    console.log('build/ matches js/');
  } finally {
    fs.rmSync(tmp, { recursive: true, force: true });
  }
} else {
  const manifest = path.join(OUT, 'manifest.json');
  // The live build: build/manifest.json on main (a branch may have been built more than once since),
  // else as committed here, else as it is, outside git.
  const show = (ref, file, encoding = 'utf8') => execFileSync('git', ['show', `${ref}:${file}`], { cwd: root, encoding, maxBuffer: 64e6, stdio: ['ignore', 'pipe', 'ignore'] });
  let before = null;
  let live = '';
  for (const ref of ['origin/main', 'HEAD']) {
    if (before) break;
    try {
      before = JSON.parse(show(ref, 'build/manifest.json'));
      live = ref;
    } catch { /* no such ref here */ }
  }
  before ||= fs.existsSync(manifest) ? JSON.parse(fs.readFileSync(manifest, 'utf8')) : { chunks: [] };
  /** Put back the live build's files an earlier build on this branch removed. */
  const restore = (dir, files) => {
    if (!live) return;
    for (const f of files || []) {
      const to = path.join(OUT, dir, f);
      if (!fs.existsSync(to)) fs.writeFileSync(to, show(live, `build/${dir}/${f}`, 'buffer'));
    }
  };
  fs.rmSync(path.join(OUT, 'app'), { recursive: true, force: true });
  const result = await bundle(OUT);
  const chunks = Object.keys(result.metafile.outputs).filter((f) => f.startsWith('build/chunks/')).map((f) => path.basename(f));
  // Keep this build's chunks and the live one's; remove the rest.
  const keep = new Set([...chunks, ...(before.chunks || [])]);
  for (const f of list(path.join(OUT, 'chunks'))) if (!keep.has(f)) fs.rmSync(path.join(OUT, 'chunks', f));
  restore('chunks', before.chunks);

  // Point each page at its file, its parts and its styles.
  for (const [page, name] of Object.entries(PAGES)) {
    const file = path.join(root, page);
    const html = fs.readFileSync(file, 'utf8');
    const next = linkPage(html, name, result.metafile);
    if (!next.includes(`src="/build/app/${name}.js"`)) throw new Error(`${page}: no module script to point at /build/app/${name}.js`);
    if (next !== html) fs.writeFileSync(file, next);
  }

  // The styles those link, beside the live build's (a page opened just before a deploy may still ask).
  fs.mkdirSync(path.join(OUT, 'css'), { recursive: true });
  const css = [...styles.values()].map((x) => x.file);
  for (const { file, code } of styles.values()) fs.writeFileSync(path.join(OUT, 'css', file), code);
  const keepCss = new Set([...css, ...(before.css || [])]);
  for (const f of list(path.join(OUT, 'css'))) if (!keepCss.has(f)) fs.rmSync(path.join(OUT, 'css', f));
  restore('css', before.css);
  fs.writeFileSync(manifest, `${JSON.stringify({ chunks, previous: before.chunks || [], css }, null, 1)}\n`);

  const size = (f) => fs.statSync(path.join(root, f)).size;
  for (const [name] of Object.entries(ENTRIES)) {
    const out = `build/app/${name}.js`;
    const statics = result.metafile.outputs[out].imports.filter((i) => i.kind === 'import-statement').map((i) => i.path);
    const total = size(out) + statics.reduce((s, f) => s + size(f), 0);
    console.log(`${name.padEnd(14)} ${(total / 1024).toFixed(0).padStart(5)} KB in ${1 + statics.length} files`);
  }
  console.log(`${chunks.length} chunks (and ${keep.size - chunks.length} kept from the live build)`);
}
