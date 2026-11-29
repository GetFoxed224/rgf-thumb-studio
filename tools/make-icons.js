// Draws the app icon as PNG (192 and 512) with no extra packages.
const fs = require('fs'), path = require('path'), zlib = require('zlib');
function png(size) {
  const s = size / 512, px = Buffer.alloc(size * size * 4);
  const inRR = (x, y, x0, y0, w, h, r) => { if (x < x0 || y < y0 || x > x0 + w || y > y0 + h) return false; const cx = Math.max(x0 + r, Math.min(x, x0 + w - r)), cy = Math.max(y0 + r, Math.min(y, y0 + h - r)); return (x - cx) ** 2 + (y - cy) ** 2 <= r * r; };
  for (let j = 0; j < size; j++) for (let i = 0; i < size; i++) {
    let r = 0, g = 0, b = 0, a = 0; const sub = 4; // 4x4 supersampling
    for (let sy = 0; sy < sub; sy++) for (let sx = 0; sx < sub; sx++) {
      const x = (i + (sx + .5) / sub) / s, y = (j + (sy + .5) / sub) / s;
      let c = null;
      if (inRR(x, y, 0, 0, 512, 512, 110)) c = [20, 18, 26];
      if (inRR(x, y, 56, 120, 400, 272, 30)) { const t = (y - 120) / 272; c = [255, Math.round(210 - 104 * t), Math.round(63 - 63 * t)]; }
      const inT = (x >= 150 && x <= 362 && y >= 190 && y <= 242) || (x >= 228 && x <= 284 && y >= 242 && y <= 348);
      if (inT) c = [20, 18, 26];
      if (c) { r += c[0]; g += c[1]; b += c[2]; a += 255; }
    }
    const n = sub * sub, k = (j * size + i) * 4, cov = a / n / 255;
    px[k] = cov ? r / n / cov : 0; px[k + 1] = cov ? g / n / cov : 0; px[k + 2] = cov ? b / n / cov : 0; px[k + 3] = a / n;
  }
  const raw = Buffer.alloc(size * (size * 4 + 1));
  for (let j = 0; j < size; j++) { raw[j * (size * 4 + 1)] = 0; px.copy(raw, j * (size * 4 + 1) + 1, j * size * 4, (j + 1) * size * 4); }
  const crcT = []; for (let n = 0; n < 256; n++) { let c = n; for (let k = 0; k < 8; k++) c = c & 1 ? 0xedb88320 ^ (c >>> 1) : c >>> 1; crcT[n] = c >>> 0; }
  const crc = b => { let c = 0xffffffff; for (const v of b) c = crcT[(c ^ v) & 255] ^ (c >>> 8); return (c ^ 0xffffffff) >>> 0; };
  const chunk = (t, d) => { const l = Buffer.alloc(4); l.writeUInt32BE(d.length); const td = Buffer.concat([Buffer.from(t), d]); const c = Buffer.alloc(4); c.writeUInt32BE(crc(td)); return Buffer.concat([l, td, c]); };
  const ih = Buffer.alloc(13); ih.writeUInt32BE(size, 0); ih.writeUInt32BE(size, 4); ih[8] = 8; ih[9] = 6;
  return Buffer.concat([Buffer.from([137, 80, 78, 71, 13, 10, 26, 10]), chunk('IHDR', ih), chunk('IDAT', zlib.deflateSync(raw)), chunk('IEND', Buffer.alloc(0))]);
}
for (const n of [180, 192, 512]) fs.writeFileSync(path.join(__dirname, '..', `icon-${n}.png`), png(n));
console.log('icons written');
