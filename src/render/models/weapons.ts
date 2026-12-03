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

/**
 * Visual attachments for installed mods (ids from ModDef.visual). Built
 * around the viewmodel's muzzle so they work for every gun model; barrel
 * extensions move the muzzle forward.
 */
export function attachMods(vm: ViewModel, visuals: string[]): void {
  const m = vm.muzzle.position;
  const z0 = m.z;
  const add = (fn: Parameters<typeof part>[0], mat?: THREE.Material) => {
    const p = part(fn, mat);
    p.castShadow = false;
    vm.group.add(p);
    return p;
  };
  const set = new Set(visuals);
  if (set.has('longBarrel')) {
    add((b) => b.box(m.x, m.y - 0.018, z0 - 0.07, 0.034, 0.036, 0.14, { color: '#6a6a64' }));
    m.z -= 0.14;
  }
  if (set.has('suppressor')) {
    add((b) => b.box(m.x, m.y - 0.032, m.z - 0.09, 0.064, 0.064, 0.18, { color: '#2a2c2e' }));
    m.z -= 0.18;
  } else if (set.has('compensator')) {
    add((b) => {
      b.box(m.x, m.y - 0.026, m.z - 0.03, 0.052, 0.052, 0.06, { color: '#3a3a36' });
      b.box(m.x, m.y + 0.02, m.z - 0.03, 0.01, 0.012, 0.04, { color: '#111' });
    });
    m.z -= 0.06;
  }
  if (set.has('scope')) {
    add((b) => {
      b.box(m.x, m.y + 0.06, z0 * 0.35, 0.05, 0.05, 0.2, { color: '#1e2224' });
      b.box(m.x, m.y + 0.035, z0 * 0.35, 0.02, 0.03, 0.05, { color: '#333' });
    });
    add((b) => b.box(m.x, m.y + 0.06, z0 * 0.35 - 0.101, 0.036, 0.036, 0.004, {}), glow('#5fd0ff', 0.8));
  } else if (set.has('reflex')) {
    add((b) => {
      b.box(m.x, m.y + 0.045, z0 * 0.3, 0.05, 0.006, 0.05, { color: '#222' });
      b.box(m.x - 0.022, m.y + 0.07, z0 * 0.3, 0.006, 0.05, 0.006, { color: '#222' });
      b.box(m.x + 0.022, m.y + 0.07, z0 * 0.3, 0.006, 0.05, 0.006, { color: '#222' });
    });
    add((b) => b.box(m.x, m.y + 0.07, z0 * 0.3, 0.004, 0.004, 0.004, {}), glow('#ff4040'));
  }
  if (set.has('bigMag')) add((b) => b.box(m.x, m.y - 0.1, z0 * 0.15, 0.04, 0.12, 0.06, { color: '#4a4a44' }));
  if (set.has('stock')) add((b) => b.box(m.x, m.y - 0.04, 0.22, 0.045, 0.07, 0.2, { color: '#6b4a2e' }));
  if (set.has('receiver')) add((b) => b.box(m.x, m.y + 0.002, z0 * 0.1, 0.06, 0.06, 0.08, { color: '#9a7a3a' }));
  if (set.has('barbs'))
    add((b) => {
      b.box(m.x - 0.025, m.y, m.z + 0.03, 0.01, 0.01, 0.06, { color: '#d0d0c8', rotY: 0.5 });
      b.box(m.x + 0.025, m.y, m.z + 0.03, 0.01, 0.01, 0.06, { color: '#d0d0c8', rotY: -0.5 });
    });
  if (set.has('shock')) {
    const coil = add((b) => b.box(m.x, m.y, m.z + 0.04, 0.05, 0.05, 0.03, {}), glow('#7ff0ff', 0.85));
    coil.name = 'shockCoil';
  }
}
