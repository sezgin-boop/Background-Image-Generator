// Writes how many presets there are into the home page's own HTML (its description for search
// engines and link previews, and the numbers on the page before its script runs), so they never
// say an old number. Run after adding or removing presets:
//
//   node tools/sync-preset-count.mjs
//
// (tools/make-background-pages.mjs runs it too.)

import fs from 'fs';
import path from 'path';

const root = path.resolve(path.dirname(new URL(import.meta.url).pathname), '..');
const { SCENE_PRESETS } = await import(path.join(root, 'js/presets.js'));
const n = SCENE_PRESETS.length;

export function syncPresetCount(count = n) {
  const file = path.join(root, 'index.html');
  let s = fs.readFileSync(file, 'utf8');
  const before = s;
  s = s
    // "565 presets" in the description and link-preview text
    .replace(/(<meta (?:name="description"|property="og:description"|name="twitter:description") content="[^"]*?)\b\d+\+? presets/g, `$1${count} presets`)
    // the numbers on the page (the script counts up to the same number)
    .replace(/(<b data-count-presets(?: data-count="\d+")?>)[^<]*(<\/b>)/g, (m, a, b) => `${a.replace(/data-count="\d+"/, `data-count="${count}"`)}${count}${b}`)
    .replace(/(<span data-count-presets>)[^<]*(<\/span>)/g, `$1${count}$2`)
    .replace(/Start from \d+\+? designs/g, `Start from ${count} designs`);
  if (s !== before) fs.writeFileSync(file, s);
  return s !== before;
}

if (import.meta.url === `file://${process.argv[1]}`) {
  console.log(syncPresetCount() ? `index.html now says ${n} presets` : `index.html already says ${n} presets`);
}
