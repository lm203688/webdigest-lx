#!/usr/bin/env node
// zip.cjs - package the browser extension folders into store-ready ZIPs.
// Uses the ZIP store method (no compression) with forward-slash entry names and
// manifest.json at the archive root, so AMO/Edge accept the archive.
'use strict';
const fs = require('fs');
const path = require('path');

// CRC-32 (IEEE 802.3).
const CRC_TABLE = (() => {
  const t = new Array(256);
  for (let n = 0; n < 256; n++) {
    let c = n;
    for (let k = 0; k < 8; k++) c = c & 1 ? 0xedb88320 ^ (c >>> 1) : c >>> 1;
    t[n] = c >>> 0;
  }
  return t;
})();
function crc32(buf) {
  let c = 0xffffffff;
  for (let i = 0; i < buf.length; i++) c = CRC_TABLE[(c ^ buf[i]) & 0xff] ^ (c >>> 8);
  return (c ^ 0xffffffff) >>> 0;
}
const LE = (v, n) => Buffer.concat(Array.from({ length: n }, (_, i) => Buffer.alloc(1, (v >>> (8 * i)) & 0xff)));

function walk(dir, base, out) {
  for (const name of fs.readdirSync(dir)) {
    const full = path.join(dir, name);
    const rel = path.relative(base, full).split(path.sep).join('/');
    if (fs.statSync(full).isDirectory()) walk(full, base, out);
    else out.push({ full, rel });
  }
  return out;
}
function dosDateTime(d) {
  const t = ((d.getHours() & 0x1f) << 11) | ((d.getMinutes() & 0x3f) << 5) | ((d.getSeconds() & 0x1f) >> 1);
  const da = (((d.getFullYear() - 1980) & 0x7f) << 9) | (((d.getMonth() + 1) & 0x0f) << 5) | (d.getDate() & 0x1f);
  return { time: t, date: da };
}

function makeZip(srcDir, outFile) {
  const files = walk(srcDir, srcDir, []).sort((a, b) => a.rel.localeCompare(b.rel));
  const chunks = [];
  const entries = [];
  let offset = 0;
  for (const f of files) {
    const data = fs.readFileSync(f.full);
    const crc = crc32(data);
    const name = Buffer.from(f.rel, 'utf8');
    const { time, date } = dosDateTime(new Date());
    const header = Buffer.concat([
      LE(0x04034b50, 4), LE(20, 2), LE(0x0800, 2), LE(0, 2), LE(time, 2), LE(date, 2),
      LE(crc, 4), LE(data.length, 4), LE(data.length, 4), LE(name.length, 2), LE(0, 2)
    ]);
    chunks.push(header, name, data);
    entries.push({ name, crc, size: data.length, offset });
    offset += header.length + name.length + data.length;
  }
  const cdStart = offset;
  for (const e of entries) {
    chunks.push(Buffer.concat([
      LE(0x02014b50, 4), LE(20, 2), LE(20, 2), LE(0x0800, 2), LE(0, 2), LE(0, 2), LE(0, 2),
      LE(e.crc, 4), LE(e.size, 4), LE(e.size, 4), LE(e.name.length, 2), LE(0, 2), LE(0, 2),
      LE(0, 2), LE(0, 2), LE(0, 4), LE(e.offset, 4)
    ]), e.name);
    offset += 46 + e.name.length;
  }
  const cdSize = offset - cdStart;
  chunks.push(Buffer.concat([
    LE(0x06054b50, 4), LE(0, 2), LE(0, 2), LE(entries.length, 2), LE(entries.length, 2),
    LE(cdSize, 4), LE(cdStart, 4), LE(0, 2)
  ]));
  fs.mkdirSync(path.dirname(outFile), { recursive: true });
  fs.writeFileSync(outFile, Buffer.concat(chunks));
  return entries.length;
}

function main() {
  const root = path.resolve(__dirname);
  const targets = [
    ['edge', path.join(root, 'edge.zip')],
    ['firefox', path.join(root, 'firefox.zip')]
  ];
  for (const [folder, out] of targets) {
    const dir = path.join(root, folder);
    if (!fs.existsSync(dir)) { console.error('missing folder: ' + dir); process.exitCode = 1; continue; }
    const n = makeZip(dir, out);
    console.log('ZIP ' + path.basename(out) + ': ' + n + ' entries, ' + fs.statSync(out).size + ' B');
  }
}
main();
