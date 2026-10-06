// Puts a Reel kit together in one folder for After Effects: the recordings, the plates,
// the logo and sounds, the fonts, the voiceover script and the brief.
//
//   node trailer/reel/pack-kit.mjs [--reel earth]
//
// Output: trailer/reel/out/<reel>/Hueloop-Reel-<Reel>-Kit/ (after record-site.mjs and
// render-plates.mjs have run for that Reel)

import fs from 'node:fs';
import path from 'node:path';
import { fileURLToPath } from 'node:url';

const here = path.dirname(fileURLToPath(import.meta.url));
const args = process.argv.slice(2);
const i = args.indexOf('--reel');
const REEL = i < 0 ? 'earth' : args[i + 1];
const Name = REEL[0].toUpperCase() + REEL.slice(1);
const src = REEL === 'clean' ? path.join(here, 'out') : path.join(here, 'out', REEL);
const kit = path.join(src, `Hueloop-Reel-${Name}-Kit`);
const suffix = REEL === 'clean' ? '' : `-${REEL.toUpperCase()}`;

const copyDir = (from, to, keep = () => true) => {
  if (!fs.existsSync(from)) throw new Error(`Missing ${path.relative(process.cwd(), from)}: run record-site.mjs and render-plates.mjs with --reel ${REEL} first`);
  fs.mkdirSync(to, { recursive: true });
  for (const f of fs.readdirSync(from).filter(keep)) fs.copyFileSync(path.join(from, f), path.join(to, f));
};
fs.rmSync(kit, { recursive: true, force: true });
copyDir(path.join(src, 'site'), path.join(kit, 'footage', 'site'), (f) => /\.(mp4|json)$/.test(f));
copyDir(path.join(src, 'plates'), path.join(kit, 'footage', 'plates'), (f) => f.endsWith('.mp4'));
copyDir(path.join(here, 'assets'), path.join(kit, 'footage', 'assets'));
// The brief (AE-PROMPT-<REEL>.md; the Clean Reel's is still AE-AGENT-PROMPT.md)
const briefFile = [`AE-PROMPT${suffix}.md`, `AE-AGENT-PROMPT${suffix}.md`].map((f) => path.join(here, f)).find((f) => fs.existsSync(f));
const brief = fs.readFileSync(briefFile, 'utf8');
// Briefs with a "Voiceover program" line have the voiceover made in After Effects' conversation.
const aeVoice = brief.includes('**Voiceover program on this Mac:**');
fs.mkdirSync(path.join(kit, 'footage', 'vo'), { recursive: true });
fs.writeFileSync(path.join(kit, 'footage', 'vo', 'PUT voiceover.wav HERE.txt'), aeVoice
  ? 'The voiceover is generated here while the Reel is built (voiceover.wav, and each line in lines/).\n'
  : 'Record the lines in VO-SCRIPT.txt and save them here as voiceover.wav.\n');
copyDir(path.join(here, 'fonts'), path.join(kit, 'fonts'));
fs.copyFileSync(briefFile, path.join(kit, 'AE-PROMPT.md'));
fs.copyFileSync(path.join(here, `VO-SCRIPT${suffix}.txt`), path.join(kit, 'VO-SCRIPT.txt'));
fs.writeFileSync(path.join(kit, 'START-HERE.txt'), `HUELOOP REEL KIT — "${Name}"

1. Install the fonts in fonts/ (double-click each .ttf > Install).
${aeVoice
    ? `2. Open AE-PROMPT.md and write the name of your voiceover program on the
   "Voiceover program on this Mac" line (or leave it blank: it will be looked for).
3. Paste the text of AE-PROMPT.md into your After Effects conversation, and tell it where this
   folder is. It makes the voiceover first (VO-SCRIPT.txt has the lines), then builds the Reel.`
    : `2. Generate the voiceover from VO-SCRIPT.txt, save it as footage/vo/voiceover.wav.
3. Paste the text of AE-PROMPT.md into your After Effects conversation, and tell it where this folder is.`}

footage/site/    screen recordings of hueloop.app and the studio (2880x1800, 30 fps) + cursor paths (.json)
footage/plates/  moving backgrounds, seamless 6 s loops (1080x1920, and one 1920x1080)
footage/assets/  hueloop wordmark (dark + white PNG), UI click and whoosh sounds
`);
console.log(`Kit: ${path.relative(process.cwd(), kit)}`);
