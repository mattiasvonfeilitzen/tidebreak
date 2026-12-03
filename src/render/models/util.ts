/** Helpers for assembling low-poly models from boxes/cylinders with vertex colours. */
import * as THREE from 'three';
import { GeoBuilder } from '../GeoBuilder';
import { propMaterial } from '../materials';

/** Build a mesh from a GeoBuilder callback, using the shared flat prop material unless given. */
export function part(fn: (g: GeoBuilder) => void, mat: THREE.Material = propMaterial()): THREE.Mesh {
  const g = new GeoBuilder();
  fn(g);
  const m = new THREE.Mesh(g.build(), mat);
  m.castShadow = true;
  return m;
}

/** A pivot group at (x,y,z) containing a mesh – used for animated limbs. */
export function pivot(x: number, y: number, z: number, child: THREE.Object3D): THREE.Group {
  const g = new THREE.Group();
  g.position.set(x, y, z);
  g.add(child);
  return g;
}

/** Unlit additive-ish glow material for eyes, lights, muzzle flashes. */
export function glow(color: THREE.ColorRepresentation, opacity = 1): THREE.MeshBasicMaterial {
  return new THREE.MeshBasicMaterial({ color, transparent: opacity < 1, opacity, toneMapped: false, depthWrite: opacity >= 1 });
}
