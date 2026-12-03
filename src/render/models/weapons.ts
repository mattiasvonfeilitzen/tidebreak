/**
 * First-person viewmodels. Built in camera space: +X right, −Z forward.
 * Each returns a group with a `muzzle` child (Object3D) at the barrel tip.
 */
import * as THREE from 'three';
import { part, glow } from './util';

export interface ViewModel {
  group: THREE.Group;
  muzzle: THREE.Object3D;
  /** Optional animated parts. */
  extra?: Record<string, THREE.Object3D>;
}

function hands(g: THREE.Group, gloveCol = '#3a3530', skin = '#b88a6a'): void {
  g.add(
    part((b) => {
      b.box(0.0, -0.09, 0.08, 0.07, 0.09, 0.12, { color: gloveCol });
      b.box(0.0, -0.13, 0.22, 0.08, 0.08, 0.2, { color: '#4a4a52' }); // sleeve
      b.box(0.0, -0.03, 0.05, 0.05, 0.04, 0.05, { color: skin });
    }),
  );
}

export function pipePistol(): ViewModel {
  const g = new THREE.Group();
  const body = part((b) => {
    b.cylinder(0, 0, 0, 0.022, 0.022, 0.3, 6, '#7a7a74'); // barrel (along Y, rotated below)
    b.box(0, 0.05, 0.0, 0.05, 0.06, 0.07, { color: '#5a3a2a' }); // receiver clamp
    b.cylinder(0, 0.18, 0, 0.03, 0.03, 0.05, 6, '#5a5a50');
  });
  body.rotation.x = -Math.PI / 2;
  body.position.set(0, 0, 0);
  g.add(body);
  g.add(
    part((b) => {
      b.box(0, -0.1, 0.05, 0.045, 0.12, 0.06, { color: '#6b4a2e', rotY: 0 }); // grip
      b.box(0, -0.03, -0.02, 0.012, 0.03, 0.05, { color: '#333' }); // trigger guard
      b.box(0, 0.03, -0.27, 0.01, 0.025, 0.01, { color: '#c0c0b0' }); // front sight
    }),
  );
  hands(g);
  g.children[g.children.length - 1]!.position.set(0, -0.08, 0.06);
  const muzzle = new THREE.Object3D();
  muzzle.position.set(0, 0.0, -0.32);
  g.add(muzzle);
  return { group: g, muzzle };
}

export function harpoonGun(): ViewModel {
  const g = new THREE.Group();
  const tube = part((b) => {
    b.cylinder(0, 0, 0, 0.032, 0.032, 0.62, 8, '#2f4f5a');
    b.cylinder(0, 0.62, 0, 0.012, 0.012, 0.12, 4, '#c0c0b8'); // spear tip shaft
    b.cylinder(0, 0.74, 0, 0.022, 0.0, 0.06, 4, '#e0e0d8'); // tip
  });
  tube.rotation.x = -Math.PI / 2;
  tube.position.set(0, 0, 0.12);
  g.add(tube);
  g.add(
    part((b) => {
      b.box(0, -0.1, 0.12, 0.05, 0.13, 0.06, { color: '#222' }); // grip
      b.box(0, -0.05, 0.3, 0.055, 0.08, 0.16, { color: '#e0a030' }); // yellow buttstock
      b.box(0, 0.045, 0.02, 0.01, 0.02, 0.2, { color: '#333' });
    }),
  );
  hands(g, '#1f2a30');
  g.children[g.children.length - 1]!.position.set(0, -0.08, 0.14);
  const spear = tube;
  const muzzle = new THREE.Object3D();
  muzzle.position.set(0, 0, -0.66);
  g.add(muzzle);
  return { group: g, muzzle, extra: { spear } };
}

export function boathook(): ViewModel {
  const g = new THREE.Group();
  const shaft = part((b) => {
    b.cylinder(0, -0.6, 0, 0.018, 0.018, 1.5, 6, '#8a8a80');
    b.box(0, 0.86, 0, 0.02, 0.18, 0.02, { color: '#6a6a60' });
    b.box(0.05, 0.92, 0, 0.1, 0.02, 0.02, { color: '#6a6a60' });
    b.box(0.1, 0.84, 0, 0.02, 0.1, 0.02, { color: '#6a6a60' });
  });
  shaft.rotation.set(-1.15, 0, -0.35);
  g.add(shaft);
  hands(g);
  g.children[g.children.length - 1]!.position.set(0.0, -0.1, 0.1);
  const muzzle = new THREE.Object3D();
  muzzle.position.set(0, 0.3, -0.7);
  g.add(muzzle);
  return { group: g, muzzle, extra: { shaft } };
}

export const VIEWMODELS: Record<string, () => ViewModel> = {
  pipe_pistol: pipePistol,
  harpoon_gun: harpoonGun,
  boathook: boathook,
};

/** Muzzle flash: two crossed additive quads. */
export function muzzleFlash(): THREE.Group {
  const g = new THREE.Group();
  const mat = glow('#ffd28a', 0.9);
  mat.blending = THREE.AdditiveBlending;
  mat.side = THREE.DoubleSide;
  for (let i = 0; i < 3; i++) {
    const q = new THREE.Mesh(new THREE.PlaneGeometry(0.16, 0.16), mat);
    q.rotation.z = (i * Math.PI) / 3;
    g.add(q);
  }
  const side = new THREE.Mesh(new THREE.PlaneGeometry(0.06, 0.22), mat);
  side.rotation.x = Math.PI / 2;
  g.add(side);
  g.visible = false;
  return g;
}
