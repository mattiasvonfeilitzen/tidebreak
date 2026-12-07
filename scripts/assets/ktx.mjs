/**
 * Texture encoding: resize with sharp, compress to KTX2 (Basis Universal).
 *
 *   color   ETC1S, sRGB                       (albedo / emissive)
 *   data    ETC1S, linear                     (ORM: AO, roughness, metalness)
 *   normal  ETC1S at max quality, normal-map preset, linear (environment; tiles, so half size suffices)
 *   hqnormal UASTC + RDO + Zstandard, linear  (first-person weapons, seen up close)
 *
 * Normal and ORM maps are built at half the colour size (see build.mjs): the
 * benchmark gave 0.24 MB for a 1k ETC1S normal map against 0.84 MB UASTC.
 */
import sharp from 'sharp';
import { encodeToKTX2 } from 'ktx2-encoder';

const decoder = async (buf) => {
  const { data, info } = await sharp(buf).ensureAlpha().raw().toBuffer({ resolveWithObject: true });
  return { data: new Uint8Array(data), width: info.width, height: info.height };
};

const OPTS = {
  color: { isUASTC: false, qualityLevel: 170, compressionLevel: 2, isPerceptual: true, isSetKTX2SRGBTransferFunc: true },
  data: { isUASTC: false, qualityLevel: 200, compressionLevel: 2, isPerceptual: false, isSetKTX2SRGBTransferFunc: false },
  normal: { isUASTC: false, isNormalMap: true, qualityLevel: 255, compressionLevel: 2, isPerceptual: false, isSetKTX2SRGBTransferFunc: false },
  hqnormal: { isUASTC: true, isNormalMap: true, enableRDO: true, rdoQualityLevel: 3, needSupercompression: true, uastcLDRQualityLevel: 0, isPerceptual: false, isSetKTX2SRGBTransferFunc: false },
};

/** Largest power of two ≤ n. */
const pot = (n) => 2 ** Math.floor(Math.log2(Math.max(4, n)));

/**
 * Encode an image (any sharp input) as KTX2 no larger than `max` px on its
 * longest side. Dimensions are rounded down to powers of two (mipmaps).
 */
export async function toKtx2(input, kind, max) {
  if (kind === 'normal' || kind === 'data') max = Math.max(256, max / 2);
  const meta = await sharp(input).metadata();
  const w = pot(Math.min(max, meta.width)),
    h = pot(Math.min(max, meta.height));
  const png = await sharp(input).resize(w, h, { fit: 'fill', kernel: 'lanczos3' }).png().toBuffer();
  const out = await encodeToKTX2(new Uint8Array(png), { ...OPTS[kind], generateMipmap: true, enableDebug: false, imageDecoder: decoder });
  return { data: out, w, h };
}

/** Pack separate greyscale maps into one ORM image (R = AO, G = roughness, B = metalness). */
export async function packOrm({ ao, rough, metal }, size) {
  const grey = async (p, fill) => {
    if (!p) return Buffer.alloc(size * size, fill);
    return sharp(p).resize(size, size, { fit: 'fill' }).greyscale().raw().toBuffer();
  };
  const [r, g, b] = await Promise.all([grey(ao, 255), grey(rough, 200), grey(metal, 0)]);
  const out = Buffer.alloc(size * size * 3);
  for (let i = 0; i < size * size; i++) {
    out[i * 3] = r[i];
    out[i * 3 + 1] = g[i];
    out[i * 3 + 2] = b[i];
  }
  return sharp(out, { raw: { width: size, height: size, channels: 3 } }).png().toBuffer();
}
