import { MeshoptSimplifier } from 'meshoptimizer';
import { readUsdz } from './usd.mjs';
import { merge, weld, transform, bounds, mat, boreAlign, components, tris } from './mesh.mjs';
import { SOURCES } from './sources.mjs';
await MeshoptSimplifier.ready;
for (const s of SOURCES.filter((s) => s.id !== 'ar181')) {
  const src = readUsdz(s.file);
  const rough = transform(merge(src.meshes.map((m) => ({ ...m, nrm: m.nrm ?? new Float32Array(m.pos.length) }))), s.rough);
  const M = mat.mul(boreAlign(rough, s.bore.barrel, s.bore.below), s.rough);
  const byMat = {};
  for (const m of src.meshes) (byMat[m.material] ??= []).push(m);
  for (const [mid, list] of Object.entries(byMat)) {
    const g = transform(weld(merge(list)), M);
    const cs = components(g).filter((c) => tris(c) > 200);
    console.log(s.id, mid, 'components>200:', cs.length);
    for (const c of cs) { const b = bounds(c); console.log('  ', tris(c), b.min.map((v) => v.toFixed(3)).join(','), '..', b.max.map((v) => v.toFixed(3)).join(',')); }
  }
}
