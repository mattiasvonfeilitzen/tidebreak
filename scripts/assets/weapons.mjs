/**
 * Weapon part library: cut the licensed weapon sources (assets/source/*.usdz,
 * see assets/manifest.json `local`) into parts, align them to weapon space,
 * simplify per LOD and write glTF + Meshopt with KTX2 textures.
 *
 *   node scripts/assets/weapons.mjs
 *
 * Output (public/assets/weapons/):
 *   parts.glb      first person, Medium/High (colour ≤ 1024 px, normals 1024 px)
 *   parts.lo.glb   first person, Low (40 % triangles, half-size textures)
 *   parts.tp.glb   third person and loot on the ground: a few dozen to a few
 *                  hundred triangles per part, no textures of its own – the
 *                  runtime gives it the first-person file's materials.
 * and the `weapons` section of public/assets/index.json, plus
 * src/render/weapons/partBounds.ts (bounding boxes for proxies and tests).
 *
 * The parts are never shipped as the original weapons: the game assembles
 * its own weapons from them (src/render/weapons/). Regions that could carry
 * a maker's stamp are blurred over in the textures (sources.mjs WIPE), and
 * the P35 grip panels (logo) are left out altogether.
 */
import fs from 'node:fs';
import path from 'node:path';
import sharp from 'sharp';
import { Document, NodeIO } from '@gltf-transform/core';
import { ALL_EXTENSIONS, KHRTextureBasisu } from '@gltf-transform/extensions';
import { meshopt, prune } from '@gltf-transform/functions';
import { MeshoptDecoder, MeshoptEncoder, MeshoptSimplifier } from 'meshoptimizer';
import { MB, OUT, ROOT, ensureDir } from './lib.mjs';
import { toKtx2 } from './ktx.mjs';
import { finalizeIndex, loadIndex, saveIndex } from './indexFile.mjs';
import { readUsdz } from './weapons/usd.mjs';
import { merge, weld, select, simplify, transform, bounds, mat, boreAlign, components, tris } from './weapons/mesh.mjs';
import { SOURCES, PARTS, DROP, WIPE, inBox } from './weapons/sources.mjs';

await MeshoptEncoder.ready;
await MeshoptDecoder.ready;
await MeshoptSimplifier.ready;
const io = new NodeIO().registerExtensions(ALL_EXTENSIONS).registerDependencies({ 'meshopt.encoder': MeshoptEncoder, 'meshopt.decoder': MeshoptDecoder });
const DIR = ensureDir(path.join(OUT, 'weapons'));

/** Texture sizes per variant and map. AR-181 ships no colour (flat grey): the runtime tints it with worn materials. */
const TEX = {
  hi: { color: 1024, normal: 1024, orm: 512 },
  lo: { color: 512, normal: 512, orm: 256 },
};
/** Small atlases (the revolver's second scan chunk) get a quarter of the area. */
const SMALL = new Set(['revolver:mat0']);

// ---------------------------------------------------------------- read + align
const sources = {};
for (const s of SOURCES) {
  const src = readUsdz(path.join(ROOT, s.file));
  for (const m of src.meshes) m.nrm ??= new Float32Array(m.pos.length);
  let M = s.rough;
  if (s.bore) {
    const rough = transform(merge(src.meshes), s.rough);
    M = mat.mul(boreAlign(rough, s.bore.barrel, s.bore.below), s.rough);
  }
  // Per material: per node (AR-181) or one welded soup (scans), with dropped pieces removed.
  const byMat = {};
  for (const m of src.meshes) (byMat[m.material] ??= []).push(m);
  const groups = [];
  for (const [mid, list] of Object.entries(byMat)) {
    const nodes = s.id === 'ar181' ? list.map((m) => [m.node, [m]]) : [['*', list]];
    for (const [node, ms] of nodes) {
      let g = transform(weld(merge(ms)), M);
      const drop = DROP[s.id];
      if (drop) g = merge(components(g).filter((c) => !drop(bounds(c), tris(c))));
      groups.push({ material: mid, node, mesh: g });
    }
  }
  sources[s.id] = { ...s, src, groups };
  console.log(`source ${s.id.padEnd(9)} ${groups.reduce((a, g) => a + tris(g.mesh), 0)} tris, ${Object.keys(byMat).length} materials`);
}

// ---------------------------------------------------------------- parts
const parts = [];
for (const p of PARTS) {
  const s = sources[p.src];
  const prims = [];
  for (const g of s.groups) {
    if (p.nodes && !p.nodes.includes(g.node)) continue;
    const m = p.test ? select(g.mesh, p.test) : g.mesh;
    if (tris(m) > 0) prims.push({ material: `${p.src}:${g.material}`, mesh: m });
  }
  if (!prims.length) throw new Error(`part ${p.id}: empty selection`);
  const total = prims.reduce((a, q) => a + tris(q.mesh), 0);
  const lod = (target, error) =>
    prims
      .map((q) => ({ ...q, mesh: target ? simplify(q.mesh, Math.max(12, (target * tris(q.mesh)) / total), error) : null }))
      .filter((q) => q.mesh && tris(q.mesh) > 0);
  const all = merge(prims.map((q) => q.mesh));
  const b = bounds(all);
  parts.push({
    ...p,
    bounds: { min: b.min.map((v) => +v.toFixed(4)), max: b.max.map((v) => +v.toFixed(4)) },
    lods: { hi: lod(p.fp, 0.05), lo: lod(Math.round(p.fp * 0.4), 0.2), tp: p.tp ? lod(p.tp, 1) : [] },
  });
}

// ---------------------------------------------------------------- textures
/** Rasterise UV triangles of `m` whose centroid lies in one of `boxes` into a mask. */
function uvMask(meshes, boxes, w, h) {
  const mask = new Uint8Array(w * h);
  for (const m of meshes)
    for (let i = 0; i < m.idx.length; i += 3) {
      const a = m.idx[i],
        b = m.idx[i + 1],
        c = m.idx[i + 2];
      const cx = (m.pos[a * 3] + m.pos[b * 3] + m.pos[c * 3]) / 3,
        cy = (m.pos[a * 3 + 1] + m.pos[b * 3 + 1] + m.pos[c * 3 + 1]) / 3,
        cz = (m.pos[a * 3 + 2] + m.pos[b * 3 + 2] + m.pos[c * 3 + 2]) / 3;
      if (!boxes.some((bx) => inBox(cx, cy, cz, bx))) continue;
      const P = [a, b, c].map((v) => [m.uv[v * 2] * w, m.uv[v * 2 + 1] * h]);
      const x0 = Math.max(0, Math.floor(Math.min(P[0][0], P[1][0], P[2][0])) - 3),
        x1 = Math.min(w - 1, Math.ceil(Math.max(P[0][0], P[1][0], P[2][0])) + 3);
      const y0 = Math.max(0, Math.floor(Math.min(P[0][1], P[1][1], P[2][1])) - 3),
        y1 = Math.min(h - 1, Math.ceil(Math.max(P[0][1], P[1][1], P[2][1])) + 3);
      const area = (P[1][0] - P[0][0]) * (P[2][1] - P[0][1]) - (P[2][0] - P[0][0]) * (P[1][1] - P[0][1]);
      if (Math.abs(area) < 1e-9) continue;
      for (let y = y0; y <= y1; y++)
        for (let x = x0; x <= x1; x++) {
          const px = x + 0.5,
            py = y + 0.5;
          const u = ((P[1][0] - px) * (P[2][1] - py) - (P[2][0] - px) * (P[1][1] - py)) / area;
          const v = ((P[2][0] - px) * (P[0][1] - py) - (P[0][0] - px) * (P[2][1] - py)) / area;
          const t = 1 - u - v;
          // Grow the triangle by a few pixels so seams do not keep a rim of the old texture.
          const pad = 3 / Math.sqrt(Math.abs(area));
          if (u >= -pad && v >= -pad && t >= -pad) mask[y * w + x] = 255;
        }
    }
  return mask;
}

async function raw(bytes) {
  const { data, info } = await sharp(Buffer.from(bytes)).removeAlpha().raw().toBuffer({ resolveWithObject: true });
  return { data, w: info.width, h: info.height };
}
const png = (r) => sharp(r.data, { raw: { width: r.w, height: r.h, channels: 3 } }).png().toBuffer();

/** Colour, normal and ORM images (PNG buffers at source size) per material, with stamps wiped. */
async function materialImages(srcId, mid) {
  const s = sources[srcId];
  const t = s.src.materials[mid];
  const out = {};
  const wipe = WIPE[srcId];
  const meshes = s.groups.filter((g) => g.material === mid).map((g) => g.mesh);
  if (t.color && srcId !== 'ar181') {
    const c = await raw(t.color.bytes);
    if (wipe) {
      const mask = uvMask(meshes, wipe, c.w, c.h);
      const blur = await sharp(c.data, { raw: { width: c.w, height: c.h, channels: 3 } }).blur(c.w / 160).raw().toBuffer();
      for (let i = 0; i < mask.length; i++) if (mask[i]) for (let k = 0; k < 3; k++) c.data[i * 3 + k] = blur[i * 3 + k];
    }
    out.color = await png(c);
  }
  if (t.normal) {
    const n = await raw(t.normal.bytes);
    if (wipe) {
      const mask = uvMask(meshes, wipe, n.w, n.h);
      for (let i = 0; i < mask.length; i++) if (mask[i]) n.data.set([128, 128, 255], i * 3);
    }
    out.normal = await png(n);
  }
  // ORM: R = occlusion, G = roughness, B = metalness (glTF layout).
  const size = 1024;
  const grey = async (m, fill) => (m ? sharp(Buffer.from(m.bytes)).resize(size, size, { fit: 'fill' }).greyscale().raw().toBuffer() : Buffer.alloc(size * size, fill));
  const [r, g, b] = await Promise.all([grey(t.occl, 255), grey(t.rough, 200), grey(t.metal, 0)]);
  const orm = Buffer.alloc(size * size * 3);
  for (let i = 0; i < size * size; i++) {
    orm[i * 3] = r[i];
    orm[i * 3 + 1] = g[i];
    orm[i * 3 + 2] = b[i];
  }
  out.orm = await sharp(orm, { raw: { width: size, height: size, channels: 3 } }).png().toBuffer();
  return out;
}

const usedMaterials = [...new Set(parts.flatMap((p) => p.lods.hi.map((q) => q.material)))].sort();
const images = {};
for (const key of usedMaterials) {
  const [srcId, mid] = key.split(':');
  images[key] = await materialImages(srcId, mid);
}

// ---------------------------------------------------------------- write
async function writeLod(file, lod, variant) {
  const doc = new Document();
  const buf = doc.createBuffer();
  const scene = doc.createScene('parts');
  const mats = {};
  const material = async (key) => {
    if (mats[key]) return mats[key];
    const m = doc.createMaterial(key).setMetallicFactor(1).setRoughnessFactor(1);
    if (variant) {
      const sz = TEX[variant];
      const small = SMALL.has(key) ? 0.5 : 1;
      const img = images[key];
      const tex = async (input, kind, max, name) => doc.createTexture(name).setImage((await toKtx2(input, kind, max)).data).setMimeType('image/ktx2');
      if (img.color) m.setBaseColorTexture(await tex(img.color, 'color', sz.color * small, `${key}:color`));
      else m.setBaseColorFactor([0.42, 0.43, 0.44, 1]);
      // ktx.mjs halves normal and data maps; ask for double to get the sizes in TEX.
      if (img.normal) m.setNormalTexture(await tex(img.normal, 'normal', sz.normal * 2 * small, `${key}:normal`));
      const orm = await tex(img.orm, 'data', sz.orm * 2 * small, `${key}:orm`);
      m.setMetallicRoughnessTexture(orm).setOcclusionTexture(orm);
    } else {
      // Third person / ground: no textures, the maps' averages as flat factors.
      const img = images[key];
      const lin = (c) => ((c /= 255) <= 0.04045 ? c / 12.92 : ((c + 0.055) / 1.055) ** 2.4);
      if (img.color) m.setBaseColorFactor([...(await sharp(img.color).stats()).channels.slice(0, 3).map((c) => +lin(c.mean).toFixed(4)), 1]);
      else m.setBaseColorFactor([0.42, 0.43, 0.44, 1]);
      const st = (await sharp(img.orm).stats()).channels;
      m.setRoughnessFactor(+(st[1].mean / 255).toFixed(3)).setMetallicFactor(+(st[2].mean / 255).toFixed(3));
    }
    m.setExtras({ source: key.split(':')[0] });
    return (mats[key] = m);
  };
  let count = 0;
  for (const p of parts) {
    const prims = p.lods[lod];
    if (!prims.length) continue;
    const mesh = doc.createMesh(p.id);
    for (const q of prims) {
      const g = q.mesh;
      count += tris(g);
      mesh.addPrimitive(
        doc
          .createPrimitive()
          .setAttribute('POSITION', doc.createAccessor().setType('VEC3').setArray(g.pos).setBuffer(buf))
          .setAttribute('NORMAL', doc.createAccessor().setType('VEC3').setArray(g.nrm).setBuffer(buf))
          .setAttribute('TEXCOORD_0', doc.createAccessor().setType('VEC2').setArray(g.uv).setBuffer(buf))
          .setIndices(doc.createAccessor().setType('SCALAR').setArray(g.idx).setBuffer(buf))
          .setMaterial(await material(q.material)),
      );
    }
    scene.addChild(doc.createNode(p.id).setMesh(mesh).setExtras({ part: p.id, source: p.src, bounds: p.bounds }));
  }
  if (variant) doc.createExtension(KHRTextureBasisu).setRequired(true);
  await doc.transform(prune(), meshopt({ encoder: MeshoptEncoder, level: 'medium' }));
  const out = path.join(DIR, file);
  await io.write(out, doc);
  return { file: `weapons/${file}`, bytes: fs.statSync(out).size, tris: count };
}

const fpHi = await writeLod('parts.glb', 'hi', 'hi');
const fpLo = await writeLod('parts.lo.glb', 'lo', 'lo');
const tp = await writeLod('parts.tp.glb', 'tp', null);

const index = loadIndex();
index.weapons = {
  fp: { group: 'core', files: { hi: fpHi.file, lo: fpLo.file }, bytes: { hi: fpHi.bytes, lo: fpLo.bytes }, tris: { hi: fpHi.tris, lo: fpLo.tris } },
  tp: { group: 'core', files: { hi: tp.file, lo: tp.file }, bytes: { hi: tp.bytes, lo: tp.bytes }, tris: { hi: tp.tris, lo: tp.tris } },
  // Loot on the ground uses the third-person meshes (same file, no extra bytes).
  ground: { group: 'core', alias: 'tp', files: { hi: tp.file, lo: tp.file }, bytes: { hi: 0, lo: 0 } },
};
finalizeIndex(index);
saveIndex(index);

// Bounds for the runtime (proxy parts when the files are missing, and tests).
const ts = `/**
 * Generated by scripts/assets/weapons.mjs – do not edit.
 * Bounding boxes of the weapon parts in weapon space (metres, +Y up, muzzle
 * towards −Z) and triangle counts per LOD.
 */
export interface PartInfo {
  src: string;
  min: [number, number, number];
  max: [number, number, number];
  tris: { hi: number; lo: number; tp: number };
}

export const PART_INFO: Record<string, PartInfo> = ${JSON.stringify(
  Object.fromEntries(
    parts.map((p) => [
      p.id,
      {
        src: p.src,
        min: p.bounds.min,
        max: p.bounds.max,
        tris: Object.fromEntries(['hi', 'lo', 'tp'].map((l) => [l, p.lods[l].reduce((a, q) => a + tris(q.mesh), 0)])),
      },
    ]),
  ),
  null,
  2,
)};
`;
fs.writeFileSync(path.join(ROOT, 'src/render/weapons/partBounds.ts'), ts);

for (const p of parts) console.log(`part ${p.id.padEnd(12)} hi ${String(p.lods.hi.reduce((a, q) => a + tris(q.mesh), 0)).padStart(5)}  lo ${String(p.lods.lo.reduce((a, q) => a + tris(q.mesh), 0)).padStart(5)}  tp ${String(p.lods.tp.reduce((a, q) => a + tris(q.mesh), 0)).padStart(4)}`);
console.log(`fp hi ${MB(fpHi.bytes)} MB / ${fpHi.tris} tris   fp lo ${MB(fpLo.bytes)} MB / ${fpLo.tris} tris   tp ${MB(tp.bytes)} MB / ${tp.tris} tris`);
for (const [g, b] of Object.entries(index.groups)) console.log(`group ${g.padEnd(12)} hi ${MB(b.hi)} MB  lo ${MB(b.lo)} MB`);
