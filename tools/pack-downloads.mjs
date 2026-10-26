// Packs what people download from hueloop.app/plugins:
//   downloads/hueloop-after-effects.zip   the After Effects panel (integrations/after-effects), as
//                                          one folder, with the installers kept runnable on a Mac,
//                                          and the Claude connector beside them
//   downloads/hueloop-claude.mcpb         the Hueloop connector for the Claude desktop app
//                                          (integrations/claude): a zip with manifest.json on top,
//                                          which Claude installs with a double-click
// Each comes out the same byte for byte from the same files, so it can be checked.
//
//   node tools/pack-downloads.mjs           after changing anything in those folders
//   node tools/pack-downloads.mjs --check   fails if a download isn't what its folder makes

import fs from 'fs';
import path from 'path';

const root = path.resolve(path.dirname(new URL(import.meta.url).pathname), '..');
// The Claude connector first: the After Effects zip carries it too, so one download (and one
// installer, which offers to add it to the Claude app) gets both.
const PACKS = [
  { src: 'integrations/claude', out: 'downloads/hueloop-claude.mcpb', folder: '' },
  { src: 'integrations/after-effects', out: 'downloads/hueloop-after-effects.zip', folder: 'Hueloop for After Effects', with: { 'Hueloop for Claude.mcpb': 'downloads/hueloop-claude.mcpb' } },
];
/** The developer notes stay in the repository; the panel's live code is loaded from the site. */
const SKIP = new Set(['README.md', 'live']);

const CRC = new Uint32Array(256).map((_, n) => {
  let c = n;
  for (let k = 0; k < 8; k++) c = c & 1 ? 0xedb88320 ^ (c >>> 1) : c >>> 1;
  return c >>> 0;
});
function crc32(buf) {
  let c = 0xffffffff;
  for (const b of buf) c = CRC[(c ^ b) & 255] ^ (c >>> 8);
  return (c ^ 0xffffffff) >>> 0;
}

function walk(dir, rel = '') {
  return fs.readdirSync(dir).sort().flatMap((name) => {
    const p = path.join(dir, name);
    const r = rel ? `${rel}/${name}` : name;
    if (SKIP.has(r)) return [];
    return fs.statSync(p).isDirectory() ? walk(p, r) : [{ name: r, data: fs.readFileSync(p) }];
  });
}

/** A stored (uncompressed) zip; files made by Unix, so their permissions travel with them. */
function zip(files, folder) {
  // 1 January 2026, 00:00 (a fixed time, so the zip is the same each time).
  const date = ((2026 - 1980) << 9) | (1 << 5) | 1;
  const local = [];
  const central = [];
  let offset = 0;
  for (const f of files) {
    const name = Buffer.from(folder ? `${folder}/${f.name}` : f.name, 'utf8');
    const exec = /\.command$/.test(f.name);
    const mode = (exec ? 0o100755 : 0o100644) >>> 0;
    const crc = crc32(f.data);
    const head = Buffer.alloc(30);
    head.writeUInt32LE(0x04034b50, 0);
    head.writeUInt16LE(20, 4); // version needed
    head.writeUInt16LE(0x0800, 6); // names are UTF-8
    head.writeUInt16LE(0, 8); // stored
    head.writeUInt16LE(0, 10);
    head.writeUInt16LE(date, 12);
    head.writeUInt32LE(crc, 14);
    head.writeUInt32LE(f.data.length, 18);
    head.writeUInt32LE(f.data.length, 22);
    head.writeUInt16LE(name.length, 26);
    head.writeUInt16LE(0, 28);
    local.push(head, name, f.data);
    const c = Buffer.alloc(46);
    c.writeUInt32LE(0x02014b50, 0);
    c.writeUInt16LE((3 << 8) | 20, 4); // made by Unix
    c.writeUInt16LE(20, 6);
    c.writeUInt16LE(0x0800, 8);
    c.writeUInt16LE(0, 10);
    c.writeUInt16LE(0, 12);
    c.writeUInt16LE(date, 14);
    c.writeUInt32LE(crc, 16);
    c.writeUInt32LE(f.data.length, 20);
    c.writeUInt32LE(f.data.length, 24);
    c.writeUInt16LE(name.length, 28);
    c.writeUInt32LE((mode << 16) >>> 0, 38);
    c.writeUInt32LE(offset, 42);
    central.push(c, name);
    offset += head.length + name.length + f.data.length;
  }
  const dir = Buffer.concat(central);
  const end = Buffer.alloc(22);
  end.writeUInt32LE(0x06054b50, 0);
  end.writeUInt16LE(files.length, 8);
  end.writeUInt16LE(files.length, 10);
  end.writeUInt32LE(dir.length, 12);
  end.writeUInt32LE(offset, 16);
  return Buffer.concat([...local, dir, end]);
}

const check = process.argv.includes('--check');
let bad = 0;
const made_ = {};
for (const p of PACKS) {
  const extra = Object.entries(p.with || {}).map(([name, out]) => ({ name, data: made_[out] }));
  const made = zip([...walk(path.join(root, p.src)), ...extra].sort((a, b) => (a.name < b.name ? -1 : 1)), p.folder);
  made_[p.out] = made;
  const out = path.join(root, p.out);
  if (check) {
    if (!fs.existsSync(out) || !made.equals(fs.readFileSync(out))) {
      console.error(`${p.out} is out of date; run node tools/pack-downloads.mjs and commit it`);
      bad++;
    } else console.log(`${p.out} matches ${p.src}`);
  } else {
    fs.mkdirSync(path.dirname(out), { recursive: true });
    fs.writeFileSync(out, made);
    console.log(`${p.out} · ${(made.length / 1024).toFixed(0)} KB`);
  }
}
if (bad) process.exit(1);
