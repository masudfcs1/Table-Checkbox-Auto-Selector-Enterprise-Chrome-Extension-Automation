import { writeFileSync, mkdirSync } from 'fs';
import { deflateSync } from 'zlib';
import { resolve } from 'path';

function crc32(buf) {
  let c = 0xffffffff;
  for (let i = 0; i < buf.length; i++) {
    c ^= buf[i];
    for (let k = 0; k < 8; k++) {
      c = c & 1 ? 0xedb88320 ^ (c >>> 1) : c >>> 1;
    }
  }
  return (c ^ 0xffffffff) >>> 0;
}

function makeChunk(type, data) {
  const len = Buffer.alloc(4);
  len.writeUInt32BE(data.length, 0);
  const typeBuf = Buffer.from(type, 'ascii');
  const crcBuf = Buffer.alloc(4);
  const combined = Buffer.concat([typeBuf, data]);
  crcBuf.writeUInt32BE(crc32(combined), 0);
  return Buffer.concat([len, typeBuf, data, crcBuf]);
}

function createIconPng(size) {
  const raw = Buffer.alloc((size * 4 + 1) * size);
  const radius = size * 0.22;

  for (let y = 0; y < size; y++) {
    const rowStart = y * (size * 4 + 1);
    raw[rowStart] = 0; // filter none
    for (let x = 0; x < size; x++) {
      const px = rowStart + 1 + x * 4;
      // Rounded rect mask
      const dx = Math.max(radius - x, 0, x - (size - 1 - radius));
      const dy = Math.max(radius - y, 0, y - (size - 1 - radius));
      const inRect = dx * dx + dy * dy <= radius * radius;

      if (!inRect) {
        raw[px] = 0;
        raw[px + 1] = 0;
        raw[px + 2] = 0;
        raw[px + 3] = 0;
        continue;
      }

      // Indigo-to-blue gradient background (#4F46E5 -> #2563EB)
      const t = (x + y) / (2 * size);
      let r = Math.round(79 * (1 - t) + 37 * t);
      let g = Math.round(70 * (1 - t) + 99 * t);
      let b = Math.round(229 * (1 - t) + 235 * t);

      // Draw simplified table + checkmark in white
      const nx = x / size;
      const ny = y / size;

      // White checkmark strokes
      const onCheck1 =
        nx >= 0.26 && nx <= 0.45 && Math.abs(ny - (0.52 + (nx - 0.26) * 0.95)) < 0.085;
      const onCheck2 =
        nx >= 0.42 && nx <= 0.76 && Math.abs(ny - (0.7 - (nx - 0.42) * 1.15)) < 0.085;

      // Subtle top table bar
      const onHeader = ny >= 0.2 && ny <= 0.28 && nx >= 0.22 && nx <= 0.78;

      if (onCheck1 || onCheck2 || onHeader) {
        r = 255;
        g = 255;
        b = 255;
      }

      raw[px] = r;
      raw[px + 1] = g;
      raw[px + 2] = b;
      raw[px + 3] = 255;
    }
  }

  const ihdr = Buffer.alloc(13);
  ihdr.writeUInt32BE(size, 0);
  ihdr.writeUInt32BE(size, 4);
  ihdr[8] = 8; // bit depth
  ihdr[9] = 6; // RGBA
  ihdr[10] = 0;
  ihdr[11] = 0;
  ihdr[12] = 0;

  const idat = deflateSync(raw);
  const sig = Buffer.from([137, 80, 78, 71, 13, 10, 26, 10]);

  return Buffer.concat([
    sig,
    makeChunk('IHDR', ihdr),
    makeChunk('IDAT', idat),
    makeChunk('IEND', Buffer.alloc(0)),
  ]);
}

const outDir = resolve(process.cwd(), 'src/assets/icons');
mkdirSync(outDir, { recursive: true });
for (const size of [16, 32, 48, 128]) {
  writeFileSync(resolve(outDir, `icon-${size}.png`), createIconPng(size));
}
console.log('Generated PNG icons in src/assets/icons');
