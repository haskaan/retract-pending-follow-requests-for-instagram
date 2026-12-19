// Eklenti ve bildirim simgelerini üretir: renkli yuvarlatılmış kare üzerinde beyaz şekil.
// Kullanım: node tools/make-icons.mjs
import { deflateSync } from 'node:zlib';
import { writeFileSync } from 'node:fs';

const crcTable = Array.from({ length: 256 }, (_, n) => {
  let c = n;
  for (let k = 0; k < 8; k++) c = c & 1 ? 0xedb88320 ^ (c >>> 1) : c >>> 1;
  return c >>> 0;
});
const crc = (b) => {
  let c = 0xffffffff;
  for (const x of b) c = crcTable[(c ^ x) & 255] ^ (c >>> 8);
  return (c ^ 0xffffffff) >>> 0;
};
const chunk = (type, data) => {
  const out = Buffer.alloc(12 + data.length);
  out.writeUInt32BE(data.length, 0);
  out.write(type, 4, 'ascii');
  data.copy(out, 8);
  out.writeUInt32BE(crc(out.subarray(4, 8 + data.length)), 8 + data.length);
  return out;
};

const seg = (px, py, [ax, ay], [bx, by]) => {
  const t = Math.max(0, Math.min(1, ((px - ax) * (bx - ax) + (py - ay) * (by - ay)) / ((bx - ax) ** 2 + (by - ay) ** 2)));
  return Math.hypot(px - (ax + t * (bx - ax)), py - (ay + t * (by - ay)));
};
const dot = (px, py, [cx, cy], r) => Math.hypot(px - cx, py - cy) < r;

// Şekiller 0–1 aralığında bir noktanın beyaz olup olmadığını söyler.
const GLYPHS = {
  check: (x, y) => seg(x, y, [0.26, 0.53], [0.43, 0.7]) < 0.065 || seg(x, y, [0.43, 0.7], [0.76, 0.34]) < 0.065,
  cross: (x, y) => seg(x, y, [0.3, 0.3], [0.7, 0.7]) < 0.065 || seg(x, y, [0.7, 0.3], [0.3, 0.7]) < 0.065,
  bang: (x, y) => seg(x, y, [0.5, 0.24], [0.5, 0.54]) < 0.07 || dot(x, y, [0.5, 0.73], 0.085),
  person: (x, y) => dot(x, y, [0.5, 0.36], 0.14) || (y <= 0.84 && ((x - 0.5) / 0.28) ** 2 + ((y - 0.84) / 0.25) ** 2 <= 1),
  clock: (x, y) => Math.abs(Math.hypot(x - 0.5, y - 0.5) - 0.27) < 0.05 || seg(x, y, [0.5, 0.5], [0.5, 0.31]) < 0.045
    || seg(x, y, [0.5, 0.5], [0.65, 0.58]) < 0.045,
};
const COLORS = { blue: [0, 105, 217], green: [22, 163, 74], amber: [217, 119, 6], red: [220, 38, 38], slate: [71, 85, 105] };

function icon(size, [r0, g0, b0], glyph) {
  const S = 4;
  const raw = Buffer.alloc(size * (size * 4 + 1));
  const rad = size * 0.22;
  const half = size / 2;
  for (let y = 0; y < size; y++) {
    for (let x = 0; x < size; x++) {
      let cover = 0;
      let white = 0;
      for (let sy = 0; sy < S; sy++) {
        for (let sx = 0; sx < S; sx++) {
          const px = (x + (sx + 0.5) / S) / size;
          const py = (y + (sy + 0.5) / S) / size;
          const dx = Math.max(Math.abs(px * size - half) - (half - rad), 0);
          const dy = Math.max(Math.abs(py * size - half) - (half - rad), 0);
          if (Math.hypot(dx, dy) > rad) continue;
          cover++;
          if (glyph(px, py)) white++;
        }
      }
      const o = y * (size * 4 + 1) + 1 + x * 4;
      const w = cover ? white / cover : 0;
      raw[o] = Math.round(r0 * (1 - w) + 255 * w);
      raw[o + 1] = Math.round(g0 * (1 - w) + 255 * w);
      raw[o + 2] = Math.round(b0 * (1 - w) + 255 * w);
      raw[o + 3] = Math.round((cover / (S * S)) * 255);
    }
  }
  const ihdr = Buffer.alloc(13);
  ihdr.writeUInt32BE(size, 0);
  ihdr.writeUInt32BE(size, 4);
  ihdr.set([8, 6, 0, 0, 0], 8);
  return Buffer.concat([Buffer.from([137, 80, 78, 71, 13, 10, 26, 10]), chunk('IHDR', ihdr), chunk('IDAT', deflateSync(raw)), chunk('IEND', Buffer.alloc(0))]);
}

const out = (name, buf) => writeFileSync(new URL(`../extension/icons/${name}.png`, import.meta.url), buf);
for (const s of [16, 48, 128]) out(`icon${s}`, icon(s, COLORS.blue, GLYPHS.check));
// Bildirim türleri (extension/notify.js içindeki anahtarlarla aynı adlar)
const KIND_ICONS = {
  done: ['green', 'check'], needsLogin: ['amber', 'person'], blocked: ['red', 'cross'],
  errors: ['red', 'bang'], dailyLimit: ['slate', 'clock'], trial: ['blue', 'check'],
};
const data = { base: icon(128, COLORS.blue, GLYPHS.check) };
for (const [kind, [color, glyph]] of Object.entries(KIND_ICONS)) {
  data[kind] = icon(128, COLORS[color], GLYPHS[glyph]);
  out(kind, data[kind]);
}
// Bildirimler simgeyi dosya yolu yerine data URL olarak alır: Chrome'un dosyayı yükleyememe ihtimalini ortadan kaldırır.
writeFileSync(new URL('../extension/icon-data.js', import.meta.url), `// tools/make-icons.mjs tarafından üretilir; elle düzenlemeyin.\nexport const ICON_DATA = ${JSON.stringify(
  Object.fromEntries(Object.entries(data).map(([k, v]) => [k, `data:image/png;base64,${v.toString('base64')}`])), null, 2)};\n`);
