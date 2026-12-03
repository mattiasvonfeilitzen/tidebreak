/**
 * Generates the PWA icons procedurally (no external assets).
 * Pure Node: rasterises a small scene per pixel and encodes PNG with zlib.
 * Motif: drowned skyscrapers against a low sun, with a wave line cutting through.
 */
import { deflateSync } from 'node:zlib';
import { writeFileSync, mkdirSync } from 'node:fs';

const crcTable = new Uint32Array(256).map((_, n) => {
  let c = n;
  for (let k = 0; k < 8; k++) c = c & 1 ? 0xedb88320 ^ (c >>> 1) : c >>> 1;
  return c >>> 0;
});
function crc32(buf) {
  let c = 0xffffffff;
  for (const b of buf) c = crcTable[(c ^ b) & 0xff] ^ (c >>> 8);
  return (c ^ 0xffffffff) >>> 0;
}
function chunk(type, data) {
  const len = Buffer.alloc(4); len.writeUInt32BE(data.length);
  const td = Buffer.concat([Buffer.from(type), data]);
  const crc = Buffer.alloc(4); crc.writeUInt32BE(crc32(td));
  return Buffer.concat([len, td, crc]);
}
function png(w, h, px) {
  const raw = Buffer.alloc((w * 4 + 1) * h);
  for (let y = 0; y < h; y++) {
    raw[y * (w * 4 + 1)] = 0;
    for (let x = 0; x < w * 4; x++) raw[y * (w * 4 + 1) + 1 + x] = px[y * w * 4 + x];
  }
  const ihdr = Buffer.alloc(13);
  ihdr.writeUInt32BE(w, 0); ihdr.writeUInt32BE(h, 4);
  ihdr[8] = 8; ihdr[9] = 6; ihdr[10] = 0; ihdr[11] = 0; ihdr[12] = 0;
  return Buffer.concat([Buffer.from([137, 80, 78, 71, 13, 10, 26, 10]), chunk('IHDR', ihdr), chunk('IDAT', deflateSync(raw)), chunk('IEND', Buffer.alloc(0))]);
}
const mix = (a, b, t) => a + (b - a) * t;
function scene(u, v, pad) {
  // u,v in 0..1 ; pad shrinks the motif for maskable safe-zone
  u = (u - 0.5) / pad + 0.5; v = (v - 0.5) / pad + 0.5;
  // sky gradient
  let r = mix(232, 40, v), g = mix(140, 70, v), b = mix(90, 90, v);
  // sun
  const d = Math.hypot(u - 0.5, v - 0.52);
  if (d < 0.17) { r = 255; g = 205; b = 140; }
  else if (d < 0.25) { const t = (d - 0.17) / 0.08; r = mix(255, r, t); g = mix(190, g, t); b = mix(130, b, t); }
  // towers
  const towers = [[0.12, 0.26, 0.35], [0.24, 0.36, 0.18], [0.58, 0.7, 0.28], [0.72, 0.86, 0.12], [0.4, 0.48, 0.42]];
  for (const [x0, x1, top] of towers) if (u > x0 && u < x1 && v > top) {
    r = 22; g = 34; b = 44;
    const wx = ((u - x0) * 40) % 1, wy = ((v - top) * 40) % 1;
    if (wx > 0.55 && wy > 0.5 && ((Math.floor(u * 40) + Math.floor(v * 40)) % 3 === 0)) { r = 255; g = 190; b = 110; }
  }
  // water with wave
  const wave = 0.66 + Math.sin(u * 18) * 0.012;
  if (v > wave) {
    const t = (v - wave) / (1 - wave);
    r = mix(18, 6, t); g = mix(84, 30, t); b = mix(86, 40, t);
    if (v - wave < 0.018) { r = 190; g = 240; b = 225; }
    // reflection streak
    if (Math.abs(u - 0.5) < 0.08 * (1 - t) && Math.sin(v * 160) > 0.2) { r = mix(r, 255, 0.6); g = mix(g, 200, 0.6); b = mix(b, 140, 0.5); }
  }
  if (u < 0 || u > 1 || v < 0 || v > 1) { r = 10; g = 28; b = 34; }
  return [r, g, b];
}
function render(size, pad, rounded) {
  const px = new Uint8Array(size * size * 4);
  const ss = 3;
  for (let y = 0; y < size; y++) for (let x = 0; x < size; x++) {
    let r = 0, g = 0, b = 0;
    for (let sy = 0; sy < ss; sy++) for (let sx = 0; sx < ss; sx++) {
      const c = scene((x + (sx + 0.5) / ss) / size, (y + (sy + 0.5) / ss) / size, pad);
      r += c[0]; g += c[1]; b += c[2];
    }
    const n = ss * ss, i = (y * size + x) * 4;
    px[i] = r / n; px[i + 1] = g / n; px[i + 2] = b / n;
    let a = 255;
    if (rounded) {
      const rr = size * 0.18, cx = Math.min(Math.max(x, rr), size - rr), cy = Math.min(Math.max(y, rr), size - rr);
      const dd = Math.hypot(x - cx, y - cy);
      a = dd > rr ? 0 : dd > rr - 1 ? 255 * (rr - dd) : 255;
    }
    px[i + 3] = a;
  }
  return png(size, size, px);
}
mkdirSync('public/icons', { recursive: true });
writeFileSync('public/icons/icon-192.png', render(192, 1, true));
writeFileSync('public/icons/icon-512.png', render(512, 1, true));
writeFileSync('public/icons/icon-maskable-512.png', render(512, 0.8, false));
writeFileSync('public/icons/apple-touch-icon.png', render(180, 1, false));
console.log('icons written');
