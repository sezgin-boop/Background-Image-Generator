// Packs the After Effects panel (integrations/after-effects) into the zip people download from
// hueloop.app/downloads/hueloop-after-effects.zip: one folder, with the installers kept runnable on
// a Mac. The zip comes out the same byte for byte from the same files, so it can be checked.
//
//   node tools/pack-after-effects.mjs           after changing anything in integrations/after-effects
//   node tools/pack-after-effects.mjs --check   fails if the zip isn't what the folder makes

import fs from 'fs';
import path from 'path';

const root = path.resolve(path.dirname(new URL(import.meta.url).pathname), '..');
const SRC = path.join(root, 'integrations', 'after-effects');
const OUT = path.join(root, 'downloads', 'hueloop-after-effects.zip');
const FOLDER = 'Hueloop for After Effects';
/** The developer notes stay in the repository. */
const SKIP = new Set(['README.md']);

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
function zip(files) {
  // 1 January 2026, 00:00 (a fixed time, so the zip is the same each time).
  const date = ((2026 - 1980) << 9) | (1 << 5) | 1;
  const local = [];
  const central = [];
  let offset = 0;
  for (const f of files) {
    const name = Buffer.from(`${FOLDER}/${f.name}`, 'utf8');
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

const made = zip(walk(SRC));
if (process.argv.includes('--check')) {
  if (!fs.existsSync(OUT) || !made.equals(fs.readFileSync(OUT))) {
    console.error('downloads/hueloop-after-effects.zip is out of date; run node tools/pack-after-effects.mjs and commit it');
    process.exit(1);
  }
  console.log('downloads/hueloop-after-effects.zip matches integrations/after-effects');
} else {
  fs.mkdirSync(path.dirname(OUT), { recursive: true });
  fs.writeFileSync(OUT, made);
  console.log(`downloads/hueloop-after-effects.zip · ${(made.length / 1024).toFixed(0)} KB`);
}
