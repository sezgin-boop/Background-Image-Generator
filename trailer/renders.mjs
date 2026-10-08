// The menu behind "Hueloop Renders.command" (the icon on the Desktop): pick what to make, it
// renders, and the finished files land in one folder on the Desktop, "Hueloop Renders".
//
//   node trailer/renders.mjs           the menu
//   node trailer/renders.mjs 2         straight to choice 2
//
// To add something to the menu, add it to JOBS: its name, its folder on the Desktop, the render
// steps (scripts in trailer/ and their options), and the folder (or file) they make.

import fs from 'node:fs';
import os from 'node:os';
import path from 'node:path';
import readline from 'node:readline/promises';
import { spawnSync } from 'node:child_process';
import { fileURLToPath } from 'node:url';

const here = path.dirname(fileURLToPath(import.meta.url));
const DESKTOP = path.join(os.homedir(), 'Desktop', 'Hueloop Renders');

const JOBS = [
  {
    name: 'Brand kit (logo, app icon, profile picture, banners, fonts)',
    folder: 'Hueloop Brand Kit',
    steps: [['brand/render-brand.mjs']],
    out: 'brand/out/Hueloop Brand Kit',
  },
  {
    name: 'Ambience post (carousel, 6 slides)',
    folder: 'Ambience post',
    steps: [['carousel/render-collection.mjs', '--c', 'ambience', '--slides', 'cover,2,3,4,5,cta']],
    out: 'carousel/out/collection-ambience',
  },
  {
    name: 'Earth post (carousel, 6 slides)',
    folder: 'Earth post',
    steps: [['carousel/render-collection.mjs', '--c', 'earth', '--slides', 'cover,2,3,4,5,cta']],
    out: 'carousel/out/collection-earth',
  },
  {
    name: 'Earth reel kit (for After Effects)',
    folder: 'Earth reel kit',
    steps: [['reel/record-site.mjs', '--reel', 'earth'], ['reel/render-plates.mjs', '--reel', 'earth'], ['reel/pack-kit.mjs', '--reel', 'earth']],
    out: 'reel/out/earth/Hueloop-Reel-Earth-Kit',
  },
];
// Files left out of the Desktop folder: the stills of the moving slides (the videos are what you post).
const SKIP = /^\d+-slide\.png$/;

async function choose() {
  const arg = process.argv[2];
  if (arg) return Number(arg);
  console.log('\nWhat do you want to make?\n');
  JOBS.forEach((j, i) => console.log(`  ${i + 1}  ${j.name}`));
  const rl = readline.createInterface({ input: process.stdin, output: process.stdout });
  const answer = await rl.question('\nType a number and press Return: ');
  rl.close();
  return Number(answer.trim());
}

const n = await choose();
const job = JOBS[n - 1];
if (!job) {
  console.log('That number is not on the list.');
  process.exit(1);
}
console.log(`\nMaking: ${job.name}. This can take a few minutes…\n`);
for (const step of job.steps) {
  const r = spawnSync(process.execPath, step, { cwd: here, stdio: 'inherit' });
  if (r.status !== 0) {
    console.log('\nSomething went wrong (see the messages above). Send them to Claude.');
    process.exit(1);
  }
}
const from = path.join(here, job.out);
const to = path.join(DESKTOP, job.folder);
fs.rmSync(to, { recursive: true, force: true });
fs.mkdirSync(DESKTOP, { recursive: true });
fs.cpSync(from, to, { recursive: true, filter: (src) => !SKIP.test(path.basename(src)) });
console.log(`\nDone! Your files are in: Desktop › Hueloop Renders › ${job.folder}\n`);
if (process.platform === 'darwin') spawnSync('open', [to]);
