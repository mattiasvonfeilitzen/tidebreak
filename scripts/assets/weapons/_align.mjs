// Temporary: aligned (weapon space) previews of each source.
import sharp from 'sharp';
import { Document, NodeIO } from '@gltf-transform/core';
import { MeshoptSimplifier } from 'meshoptimizer';
import { readUsdz } from './usd.mjs';
import { merge, weld, simplify, transform, bounds, mat, boreAlign } from './mesh.mjs';
import { SOURCES } from './sources.mjs';
await MeshoptSimplifier.ready;
const OUT = process.argv[2];
for (const s of SOURCES) {
  const src = readUsdz(s.file);
  const doc = new Document();
  const buf = doc.createBuffer();
  const scene = doc.createScene();
  const rough = transform(merge(src.meshes.map((m) => ({ ...m, nrm: m.nrm ?? new Float32Array(m.pos.length) }))), s.rough);
  const M = s.bore ? mat.mul(boreAlign(rough, s.bore.barrel, s.bore.below), s.rough) : s.rough;
  const mats = {};
  for (const m of src.meshes) {
    if (!mats[m.material]) {
      const img = await sharp(Buffer.from(src.materials[m.material].color.bytes)).resize(+(process.env.TEX || 1024), +(process.env.TEX || 1024), { fit: 'inside' }).jpeg({ quality: 80 }).toBuffer();
      mats[m.material] = doc.createMaterial(m.material).setBaseColorTexture(doc.createTexture().setImage(img).setMimeType('image/jpeg')).setMetallicFactor(0).setRoughnessFactor(0.7);
    }
  }
  const byMat = {};
  for (const m of src.meshes) (byMat[m.material] ??= []).push(m);
  const groups = s.id === 'ar181' ? src.meshes.map((m) => [m.node, m.material, [m]]) : Object.entries(byMat).map(([k, l]) => [k, k, l]);
  for (const [name, mid, list] of groups) {
    let g = transform(weld(merge(list)), M);
    g = simplify(g, 80000, 0.001);
    console.log(s.id, name, JSON.stringify(bounds(g)));
    const prim = doc.createPrimitive()
      .setAttribute('POSITION', doc.createAccessor().setType('VEC3').setArray(g.pos).setBuffer(buf))
      .setAttribute('NORMAL', doc.createAccessor().setType('VEC3').setArray(g.nrm).setBuffer(buf))
      .setAttribute('TEXCOORD_0', doc.createAccessor().setType('VEC2').setArray(g.uv).setBuffer(buf))
      .setIndices(doc.createAccessor().setType('SCALAR').setArray(g.idx).setBuffer(buf))
      .setMaterial(mats[mid]);
    scene.addChild(doc.createNode(name).setMesh(doc.createMesh(name).addPrimitive(prim)));
  }
  await new NodeIO().write(`${OUT}/${s.id}.glb`, doc);
}
