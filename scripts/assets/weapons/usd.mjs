/**
 * Read a .usdz (Sketchfab export) in Node with three.js' own USD parser and
 * return plain data: triangle meshes baked to world space and the raw texture
 * bytes per material. Textures are not decoded here (no DOM in Node): the
 * composer's texture hook is replaced so it records the image bytes instead.
 */
import fs from 'node:fs';
import * as THREE from 'three';
import { USDLoader } from 'three/examples/jsm/loaders/USDLoader.js';
import { USDComposer } from 'three/examples/jsm/loaders/usd/USDComposer.js';

USDComposer.prototype._createTextureFromData = function (data) {
  const t = new THREE.Texture();
  t.userData.bytes = data instanceof Uint8Array ? data : null;
  return t;
};

const SLOTS = { map: 'color', normalMap: 'normal', roughnessMap: 'rough', metalnessMap: 'metal', aoMap: 'occl', emissiveMap: 'emissive' };

/**
 * @returns {{ meshes: { name: string, material: string, pos: Float32Array, nrm: Float32Array, uv: Float32Array, idx: Uint32Array }[],
 *            materials: Record<string, Record<string, { bytes: Uint8Array, scale?: number[] }>> }}
 */
export function readUsdz(file) {
  const buf = fs.readFileSync(file);
  const ab = buf.buffer.slice(buf.byteOffset, buf.byteOffset + buf.byteLength);
  const root = new USDLoader().parse(ab, '');
  root.updateMatrixWorld(true);
  const meshes = [];
  const materials = {};
  const nm = new THREE.Matrix3();
  root.traverse((o) => {
    if (!o.isMesh) return;
    const mat = Array.isArray(o.material) ? o.material[0] : o.material;
    const key = mat.name || `mat${Object.keys(materials).length}`;
    // Material identity: share by the colour texture bytes (Sketchfab exports name them per mesh).
    const id = Object.entries(materials).find(([, m]) => m.color?.bytes === mat.map?.userData.bytes)?.[0] ?? key;
    if (!materials[id]) {
      const m = {};
      for (const [prop, slot] of Object.entries(SLOTS)) {
        const t = mat[prop];
        if (t?.userData.bytes) m[slot] = { bytes: t.userData.bytes, scale: t.userData.scale };
      }
      materials[id] = m;
    }
    const g = o.geometry.index ? o.geometry : o.geometry; // keep indexed or not
    const pos = g.attributes.position.clone().applyMatrix4(o.matrixWorld);
    nm.getNormalMatrix(o.matrixWorld);
    const nrm = g.attributes.normal ? g.attributes.normal.clone().applyNormalMatrix(nm) : null;
    const n = pos.count;
    let idx;
    if (g.index) idx = Uint32Array.from(g.index.array);
    else idx = Uint32Array.from({ length: n }, (_, i) => i);
    // Mirrored transforms flip the winding.
    if (o.matrixWorld.determinant() < 0)
      for (let i = 0; i < idx.length; i += 3) {
        const t = idx[i + 1];
        idx[i + 1] = idx[i + 2];
        idx[i + 2] = t;
      }
    meshes.push({
      name: o.name || o.parent?.name || '',
      node: o.parent?.parent?.name || o.parent?.name || '',
      material: id,
      pos: Float32Array.from(pos.array),
      nrm: nrm ? Float32Array.from(nrm.array) : null,
      // USD has V up; glTF and our atlases have V down.
      uv: g.attributes.uv ? Float32Array.from(g.attributes.uv.array, (v, i) => (i % 2 ? 1 - v : v)) : new Float32Array(n * 2),
      idx,
    });
  });
  return { meshes, materials };
}
