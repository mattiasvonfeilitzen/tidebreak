// Temporary: export each source (simplified) to GLB for inspection.
import fs from 'node:fs';
import sharp from 'sharp';
import { Document, NodeIO } from '@gltf-transform/core';
import { MeshoptSimplifier } from 'meshoptimizer';
import { readUsdz } from './usd.mjs';
import { merge, weld, simplify, bounds, tris } from './mesh.mjs';
await MeshoptSimplifier.ready;
const OUT = process.argv[2];
for (const [id, file] of [['ar181', 'AR-181'], ['revolver', 'Colt-type_revolver'], ['shotgun', 'Shotgun'], ['p35', 'Vis_P35p_pistol']]) {
  const src = readUsdz(`assets/source/${file}.usdz`);
  const doc = new Document();
  const buf = doc.createBuffer();
  const scene = doc.createScene();
  const byMat = {};
  for (const m of src.meshes) (byMat[m.material] ??= []).push(m);
  for (const [mid, list] of Object.entries(byMat)) {
    const t = src.materials[mid];
    const img = await sharp(Buffer.from(t.color.bytes)).resize(1024, 1024, { fit: 'inside' }).jpeg({ quality: 80 }).toBuffer();
    const meta = await sharp(Buffer.from(t.color.bytes)).metadata();
    console.log(id, mid, 'color', meta.width, meta.height, Object.keys(t).join(','), JSON.stringify(Object.fromEntries(Object.entries(t).map(([k, v]) => [k, v.scale]))));
    const tex = doc.createTexture().setImage(img).setMimeType('image/jpeg');
    const mat = doc.createMaterial(mid).setBaseColorTexture(tex).setMetallicFactor(0).setRoughnessFactor(0.7);
    const per = id === 'ar181' && !process.env.ALIGN ? list.map((m) => [m.node || m.name, [m]]) : [[mid, list]];
    for (const [name, ms] of per) {
      let g = weld(merge(ms));
      const before = tris(g);
      g = simplify(g, id === 'ar181' || process.env.FULL ? 1e9 : 60000, 0.002);
      console.log('  ', name, before, '->', tris(g), JSON.stringify(bounds(g)));
      const prim = doc.createPrimitive()
        .setAttribute('POSITION', doc.createAccessor().setType('VEC3').setArray(g.pos).setBuffer(buf))
        .setAttribute('NORMAL', doc.createAccessor().setType('VEC3').setArray(g.nrm).setBuffer(buf))
        .setAttribute('TEXCOORD_0', doc.createAccessor().setType('VEC2').setArray(g.uv).setBuffer(buf))
        .setIndices(doc.createAccessor().setType('SCALAR').setArray(g.idx).setBuffer(buf))
        .setMaterial(mat);
      scene.addChild(doc.createNode(name).setMesh(doc.createMesh(name).addPrimitive(prim)));
    }
  }
  await new NodeIO().write(`${OUT}/${id}.glb`, doc);
}
