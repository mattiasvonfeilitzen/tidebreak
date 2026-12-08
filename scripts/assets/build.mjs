/**
 * Process cached downloads into shipped files under public/assets/ and write
 * public/assets/index.json (what the game loads, per group and variant).
 *
 *   node scripts/assets/build.mjs            build what is missing or stale
 *   node scripts/assets/build.mjs --force    rebuild everything
 *
 * Variants: "hi" (≤ 2048 px, Medium/High) and "lo" (≤ 1024 px, Low / mobile).
 * Textures → KTX2 (Basis), meshes → glTF binary with EXT_meshopt_compression.
 */
import fs from 'node:fs';
import path from 'node:path';
import { NodeIO } from '@gltf-transform/core';
import { ALL_EXTENSIONS, KHRTextureBasisu } from '@gltf-transform/extensions';
import { dedup, meshopt, prune, simplify, weld } from '@gltf-transform/functions';
import { MeshoptDecoder, MeshoptEncoder, MeshoptSimplifier } from 'meshoptimizer';
import { CACHE, MB, OUT, SIZES, ensureDir, readManifest } from './lib.mjs';
import { packOrm, toKtx2 } from './ktx.mjs';
import { finalizeIndex, loadIndex, saveIndex } from './indexFile.mjs';
import { decodeHdr, downscaleHdr, encodeHdr } from './hdr.mjs';

const FORCE = process.argv.includes('--force');
const VARIANTS = Object.keys(SIZES);
const rel = (p) => path.relative(OUT, p).split(path.sep).join('/');
const size = (p) => fs.statSync(p).size;
const fresh = (out, srcs) => !FORCE && fs.existsSync(out) && srcs.every((s) => !fs.existsSync(s) || fs.statSync(s).mtimeMs <= fs.statSync(out).mtimeMs);

await MeshoptEncoder.ready;
await MeshoptDecoder.ready;
await MeshoptSimplifier.ready;
const io = new NodeIO().registerExtensions(ALL_EXTENSIONS).registerDependencies({ 'meshopt.encoder': MeshoptEncoder, 'meshopt.decoder': MeshoptDecoder });

const manifest = readManifest();
const index = loadIndex();
const firstExisting = (...ps) => ps.find((p) => fs.existsSync(p));

// ---------------------------------------------------------------- materials
index.materials = {};
for (const e of manifest.materials) {
  const src = path.join(CACHE, 'mat', e.id);
  const color = firstExisting(path.join(src, 'color.jpg'), path.join(src, 'color.png'));
  const normal = firstExisting(path.join(src, 'normal.jpg'), path.join(src, 'normal.png'));
  if (!color) {
    console.error(`skip material ${e.id}: not fetched`);
    continue;
  }
  const arm = path.join(src, 'arm.jpg');
  const parts = { ao: firstExisting(path.join(src, 'ao.jpg'), path.join(src, 'ao.png')), rough: firstExisting(path.join(src, 'rough.jpg'), path.join(src, 'rough.png')), metal: firstExisting(path.join(src, 'metal.jpg'), path.join(src, 'metal.png')) };
  const entry = { group: e.group, files: {}, bytes: {}, metal: !!parts.metal || fs.existsSync(arm), tile: e.tile ?? 1 };
  for (const v of VARIANTS) {
    const dir = ensureDir(path.join(OUT, 'mat', e.id, v));
    const max = Math.min(SIZES[v], e.max ?? SIZES[v]);
    const files = { color: path.join(dir, 'color.ktx2'), orm: path.join(dir, 'orm.ktx2') };
    if (normal) files.normal = path.join(dir, 'normal.ktx2');
    if (!fresh(files.color, [color])) fs.writeFileSync(files.color, (await toKtx2(color, 'color', max)).data);
    if (normal && !fresh(files.normal, [normal])) fs.writeFileSync(files.normal, (await toKtx2(normal, 'normal', max)).data);
    if (!fresh(files.orm, [arm, ...Object.values(parts)].filter(Boolean))) {
      const orm = fs.existsSync(arm) ? arm : await packOrm(parts, Math.min(max, 2048));
      fs.writeFileSync(files.orm, (await toKtx2(orm, 'data', max)).data);
    }
    entry.files[v] = Object.fromEntries(Object.entries(files).map(([k, p]) => [k, rel(p)]));
    entry.bytes[v] = Object.values(files).reduce((a, p) => a + size(p), 0);
  }
  index.materials[e.id] = entry;
  console.log(`mat   ${e.id.padEnd(28)} hi ${MB(entry.bytes.hi)} MB  lo ${MB(entry.bytes.lo)} MB`);
}

// ---------------------------------------------------------------- HDRIs
index.hdris = {};
for (const e of manifest.hdris) {
  const src = path.join(CACHE, 'hdri', `${e.id}.hdr`);
  if (!fs.existsSync(src)) {
    console.error(`skip hdri ${e.id}: not fetched`);
    continue;
  }
  // 1k equirect is plenty for a prefiltered environment map (`max` shrinks it
  // further, e.g. 512 for lighting only); shared by both variants.
  const out = path.join(ensureDir(path.join(OUT, 'hdri')), `${e.id}.hdr`);
  const width = (p) => +(fs.readFileSync(p).subarray(0, 256).toString('latin1').match(/\+X (\d+)/)?.[1] ?? 0);
  if (!fresh(out, [src]) || (e.max && width(out) > e.max)) {
    if (e.max && width(src) > e.max) fs.writeFileSync(out, encodeHdr(downscaleHdr(decodeHdr(fs.readFileSync(src)), e.max)));
    else fs.copyFileSync(src, out);
  }
  const b = size(out);
  index.hdris[e.id] = { group: e.group, files: { hi: rel(out), lo: rel(out) }, bytes: { hi: b, lo: b } };
  console.log(`hdri  ${e.id.padEnd(28)} ${MB(b)} MB`);
}

// ---------------------------------------------------------------- models
function textureKinds(doc) {
  const kinds = new Map();
  for (const m of doc.getRoot().listMaterials()) {
    const set = (t, k) => t && !kinds.has(t) && kinds.set(t, k);
    set(m.getBaseColorTexture(), 'color');
    set(m.getEmissiveTexture(), 'color');
    set(m.getNormalTexture(), 'normal');
    set(m.getMetallicRoughnessTexture(), 'data');
    set(m.getOcclusionTexture(), 'data');
  }
  return kinds;
}

function stats(doc) {
  let tris = 0;
  const min = [Infinity, Infinity, Infinity],
    max = [-Infinity, -Infinity, -Infinity];
  for (const mesh of doc.getRoot().listMeshes())
    for (const p of mesh.listPrimitives()) {
      const idx = p.getIndices();
      const pos = p.getAttribute('POSITION');
      tris += (idx ? idx.getCount() : pos.getCount()) / 3;
      const a = pos.getMin([]),
        b = pos.getMax([]);
      for (let i = 0; i < 3; i++) {
        min[i] = Math.min(min[i], a[i]);
        max[i] = Math.max(max[i], b[i]);
      }
    }
  return { tris: Math.round(tris), min, max };
}

index.models = {};
for (const e of manifest.models) {
  const src = path.join(CACHE, 'models', e.id, `${e.id}.gltf`);
  if (!fs.existsSync(src)) {
    console.error(`skip model ${e.id}: not fetched`);
    continue;
  }
  const entry = { group: e.group, files: {}, bytes: {}, tris: {} };
  // `variants: ["hi"]`: a model only Medium/High use is not built (nor downloaded) for Low.
  for (const v of e.variants ?? VARIANTS) {
    const out = path.join(ensureDir(path.join(OUT, 'models')), v === 'hi' ? `${e.id}.glb` : `${e.id}.${v}.glb`);
    const doc = await io.read(src);
    await doc.transform(dedup(), weld());
    // Simplify: per-asset ratio for hi, half again for lo (mobile).
    const ratio = (e.simplify ?? 1) * (v === 'lo' ? 0.5 : 1);
    if (ratio < 1) await doc.transform(simplify({ simplifier: MeshoptSimplifier, ratio, error: v === 'lo' ? 0.004 : 0.001, lockBorder: false }));
    const s = stats(doc);
    if (!fresh(out, [src])) {
      const max = Math.min(SIZES[v], e.max ?? SIZES[v]);
      for (const [tex, kind] of textureKinds(doc)) {
        const img = tex.getImage();
        if (!img) continue;
        const { data } = await toKtx2(Buffer.from(img), kind, max);
        tex.setImage(data).setMimeType('image/ktx2');
        if (tex.getURI()) tex.setURI(tex.getURI().replace(/\.(jpe?g|png|webp)$/i, '.ktx2'));
      }
      doc.createExtension(KHRTextureBasisu).setRequired(true);
      await doc.transform(prune(), meshopt({ encoder: MeshoptEncoder, level: 'medium' }));
      await io.write(out, doc);
    }
    entry.files[v] = rel(out);
    entry.bytes[v] = size(out);
    entry.tris[v] = s.tris;
    entry.size = s.max.map((x, i) => +(x - s.min[i]).toFixed(3));
  }
  index.models[e.id] = entry;
  console.log(`model ${e.id.padEnd(28)} hi ${MB(entry.bytes.hi ?? 0)} MB / ${entry.tris.hi} tris  lo ${MB(entry.bytes.lo ?? 0)} MB / ${entry.tris.lo ?? '-'} tris`);
}

finalizeIndex(index);
saveIndex(index);
for (const [g, b] of Object.entries(index.groups)) console.log(`group ${g.padEnd(12)} hi ${MB(b.hi)} MB  lo ${MB(b.lo)} MB`);
console.log(`total        hi ${MB(index.total.hi)} MB  lo ${MB(index.total.lo)} MB`);
