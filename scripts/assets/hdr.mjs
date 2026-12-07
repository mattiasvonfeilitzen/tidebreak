/**
 * Radiance .hdr (RGBE) read, downscale and write, for shrinking HDRIs below
 * Poly Haven's smallest download (1k). The game only uses them for
 * prefiltered image-based lighting, where 512 × 256 is plenty and a third of
 * the bytes.
 *
 * Reads flat and new-style run-length-encoded scanlines; writes run-length
 * encoded scanlines (what three.js' HDRLoader and every other reader expect).
 */

/** Decode an RGBE file into linear float RGB. */
export function decodeHdr(buf) {
  let i = 0;
  const line = () => {
    let s = '';
    while (i < buf.length && buf[i] !== 0x0a) s += String.fromCharCode(buf[i++]);
    i++;
    return s;
  };
  if (!line().startsWith('#?')) throw new Error('not a Radiance HDR file');
  for (let l = line(); l !== ''; l = line()) if (/^FORMAT=/.test(l) && !l.includes('32-bit_rle_rgbe')) throw new Error(`unsupported HDR format: ${l}`);
  const m = line().match(/^-Y (\d+) \+X (\d+)$/);
  if (!m) throw new Error('unsupported HDR orientation');
  const h = +m[1],
    w = +m[2];
  const rgbe = new Uint8Array(w * h * 4);
  const scan = new Uint8Array(w * 4);
  for (let y = 0; y < h; y++) {
    if (w >= 8 && w < 32768 && buf[i] === 2 && buf[i + 1] === 2 && ((buf[i + 2] << 8) | buf[i + 3]) === w) {
      i += 4;
      for (let c = 0; c < 4; c++)
        for (let x = 0; x < w; ) {
          let n = buf[i++];
          if (n > 128) {
            n -= 128;
            const v = buf[i++];
            for (let k = 0; k < n; k++) scan[(x++) * 4 + c] = v;
          } else for (let k = 0; k < n; k++) scan[(x++) * 4 + c] = buf[i++];
        }
    } else {
      scan.set(buf.subarray(i, i + w * 4));
      i += w * 4;
    }
    rgbe.set(scan, y * w * 4);
  }
  const rgb = new Float32Array(w * h * 3);
  for (let p = 0; p < w * h; p++) {
    const e = rgbe[p * 4 + 3];
    const f = e ? 2 ** (e - 136) : 0;
    rgb[p * 3] = rgbe[p * 4] * f;
    rgb[p * 3 + 1] = rgbe[p * 4 + 1] * f;
    rgb[p * 3 + 2] = rgbe[p * 4 + 2] * f;
  }
  return { w, h, rgb };
}

/** Box-filter down to `maxW` wide (integer factor), keeping 2:1. */
export function downscaleHdr(img, maxW) {
  let { w, h, rgb } = img;
  while (w > maxW && w % 2 === 0 && h % 2 === 0) {
    const nw = w / 2,
      nh = h / 2;
    const out = new Float32Array(nw * nh * 3);
    for (let y = 0; y < nh; y++)
      for (let x = 0; x < nw; x++)
        for (let c = 0; c < 3; c++) {
          const a = ((y * 2) * w + x * 2) * 3 + c;
          out[(y * nw + x) * 3 + c] = (rgb[a] + rgb[a + 3] + rgb[a + w * 3] + rgb[a + w * 3 + 3]) / 4;
        }
    w = nw;
    h = nh;
    rgb = out;
  }
  return { w, h, rgb };
}

function toRgbe(r, g, b, out, o) {
  const v = Math.max(r, g, b);
  if (v < 1e-32) {
    out[o] = out[o + 1] = out[o + 2] = out[o + 3] = 0;
    return;
  }
  const e = Math.ceil(Math.log2(v) + 1e-9);
  const f = 256 / 2 ** e;
  out[o] = Math.min(255, Math.floor(r * f));
  out[o + 1] = Math.min(255, Math.floor(g * f));
  out[o + 2] = Math.min(255, Math.floor(b * f));
  out[o + 3] = e + 128;
}

/** Encode float RGB as an RLE Radiance file. */
export function encodeHdr({ w, h, rgb }) {
  const chunks = [Buffer.from(`#?RADIANCE\nFORMAT=32-bit_rle_rgbe\n\n-Y ${h} +X ${w}\n`, 'latin1')];
  const scan = new Uint8Array(w * 4);
  for (let y = 0; y < h; y++) {
    for (let x = 0; x < w; x++) {
      const p = (y * w + x) * 3;
      toRgbe(rgb[p], rgb[p + 1], rgb[p + 2], scan, x * 4);
    }
    const bytes = [2, 2, w >> 8, w & 255];
    for (let c = 0; c < 4; c++) {
      let x = 0;
      while (x < w) {
        // A run of 3+ equal bytes is worth encoding as a run.
        let run = 1;
        while (x + run < w && run < 127 && scan[(x + run) * 4 + c] === scan[x * 4 + c]) run++;
        if (run >= 3) {
          bytes.push(128 + run, scan[x * 4 + c]);
          x += run;
          continue;
        }
        const start = x;
        while (x < w && x - start < 128) {
          if (x + 2 < w && scan[x * 4 + c] === scan[(x + 1) * 4 + c] && scan[x * 4 + c] === scan[(x + 2) * 4 + c]) break;
          x++;
        }
        bytes.push(x - start);
        for (let k = start; k < x; k++) bytes.push(scan[k * 4 + c]);
      }
    }
    chunks.push(Buffer.from(bytes));
  }
  return Buffer.concat(chunks);
}
