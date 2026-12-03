/**
 * Phase-0 test arena: a cluster of drowned rooftops, a pier and some stairs
 * so movement, swimming and tides can be exercised. Replaced by the real
 * Kransjön zone in phase 1 (kept for tests/debug).
 */
import * as THREE from 'three';
import type { CollisionWorld } from './physics';
import { facadeTexture, surfaceTexture } from '../render/textures';
import { Rng } from '../core/Rng';

export function buildTestArena(scene: THREE.Scene, world: CollisionWorld): void {
  const rng = new Rng(42);
  const roofMat = new THREE.MeshStandardMaterial({ map: surfaceTexture('concrete'), roughness: 0.95 });
  const woodMat = new THREE.MeshStandardMaterial({ map: surfaceTexture('wood'), roughness: 0.9 });
  const addBox = (x: number, y: number, z: number, w: number, hgt: number, d: number, mat: THREE.Material, solid = true) => {
    const geo = new THREE.BoxGeometry(w, hgt, d);
    const m = new THREE.Mesh(geo, mat);
    m.position.set(x, y + hgt / 2, z);
    m.castShadow = m.receiveShadow = true;
    scene.add(m);
    if (solid) world.add({ minX: x - w / 2, minY: y, minZ: z - d / 2, maxX: x + w / 2, maxY: y + hgt, maxZ: z + d / 2 });
    return m;
  };
  // Buildings rising out of the water.
  for (let i = 0; i < 14; i++) {
    const a = (i / 14) * Math.PI * 2 + rng.range(-0.2, 0.2);
    const r = rng.range(28, 90);
    const w = rng.range(12, 22),
      d = rng.range(12, 22),
      hgt = rng.range(4, 40);
    const mat = new THREE.MeshStandardMaterial({ map: facadeTexture(i % 4), roughness: 0.85 });
    (mat.map as THREE.Texture).repeat.set(1, Math.max(1, hgt / 14));
    addBox(Math.cos(a) * r, -20, Math.sin(a) * r, w, hgt + 20, d, mat);
  }
  // Central rooftop (start)
  addBox(0, -20, 0, 18, 21, 18, roofMat);
  // Stairs down to a pier
  for (let s = 0; s < 6; s++) addBox(9 + 0.5 + s * 0.6, -20, 0, 0.6, 20.7 - s * 0.3, 3, roofMat);
  addBox(18, -0.6, 0, 10, 0.4, 3, woodMat);
  // Floating platform
  addBox(-22, -0.5, 14, 8, 0.6, 8, woodMat);
  // Crates
  for (let i = 0; i < 5; i++) addBox(rng.range(-7, 7), 1, rng.range(-7, 7), 1.2, 1.2, 1.2, woodMat);
}
