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

type Builder = Parameters<typeof part>[0];

/** A gun built from boxes along −Z with hands under the grip. */
function gun(body: Builder, muzzleZ: number, opts: { muzzleY?: number; glowParts?: { fn: Builder; color: string }[]; handZ?: number; glove?: string } = {}): ViewModel {
  const g = new THREE.Group();
  g.add(part(body));
  for (const gp of opts.glowParts ?? []) g.add(part(gp.fn, glow(gp.color, 0.9)));
  hands(g, opts.glove);
  g.children[g.children.length - 1]!.position.set(0, -0.08, opts.handZ ?? 0.06);
  const muzzle = new THREE.Object3D();
  muzzle.position.set(0, opts.muzzleY ?? 0, muzzleZ);
  g.add(muzzle);
  return { group: g, muzzle };
}

/** A one-handed melee weapon held out to the right, blade/head up and forward. */
function melee(head: Builder, tilt = -1.0): ViewModel {
  const g = new THREE.Group();
  const w = part(head);
  w.rotation.set(tilt, 0, -0.3);
  g.add(w);
  hands(g);
  g.children[g.children.length - 1]!.position.set(0, -0.1, 0.08);
  const muzzle = new THREE.Object3D();
  muzzle.position.set(0, 0.2, -0.45);
  g.add(muzzle);
  return { group: g, muzzle, extra: { shaft: w } };
}

export function rivetPistol(): ViewModel {
  return gun((b) => {
    b.box(0, 0.0, -0.08, 0.06, 0.07, 0.3, { color: '#c8a030' }); // yellow tool body
    b.box(0, 0.0, -0.26, 0.03, 0.03, 0.08, { color: '#5a5a5a' }); // nose
    b.box(0, -0.1, 0.03, 0.05, 0.13, 0.06, { color: '#2a2a2a' }); // grip
    b.box(0, -0.18, 0.03, 0.06, 0.05, 0.09, { color: '#3a3a3a' }); // battery
    b.box(0, 0.05, -0.1, 0.02, 0.02, 0.18, { color: '#444' });
  }, -0.31);
}

export function plasmaPistol(): ViewModel {
  return gun(
    (b) => {
      b.box(0, 0.0, -0.06, 0.055, 0.075, 0.26, { color: '#d8dcdc' });
      b.box(0, -0.01, -0.22, 0.04, 0.05, 0.08, { color: '#9aa4a8' });
      b.box(0, -0.1, 0.04, 0.045, 0.13, 0.06, { color: '#2f3438' });
      b.box(0, 0.05, -0.04, 0.03, 0.025, 0.14, { color: '#9aa4a8' });
    },
    -0.27,
    { glowParts: [{ fn: (b) => b.box(0.031, 0.0, -0.08, 0.004, 0.03, 0.16, {}), color: '#7fffd0' }] },
  );
}

export function huntingRifle(): ViewModel {
  return gun((b) => {
    b.box(0, 0.0, -0.32, 0.026, 0.026, 0.56, { color: '#4a4a48' }); // barrel
    b.box(0, -0.02, -0.04, 0.05, 0.06, 0.2, { color: '#3a3a38' }); // receiver
    b.box(0.03, 0.01, -0.02, 0.03, 0.01, 0.01, { color: '#8a8a80' }); // bolt
    b.box(0, -0.035, -0.28, 0.05, 0.04, 0.4, { color: '#6b4a2e' }); // fore-end
    b.box(0, -0.06, 0.16, 0.05, 0.09, 0.26, { color: '#6b4a2e' }); // stock
    b.box(0, -0.1, 0.03, 0.04, 0.08, 0.05, { color: '#5a3a24' }); // grip
  }, -0.6, { handZ: 0.05 });
}

export function shotgun(): ViewModel {
  return gun((b) => {
    b.box(-0.016, 0.0, -0.28, 0.03, 0.03, 0.5, { color: '#3a3a3a' });
    b.box(0.016, 0.0, -0.28, 0.03, 0.03, 0.5, { color: '#3a3a3a' });
    b.box(0, -0.03, -0.18, 0.06, 0.035, 0.24, { color: '#7a5030' }); // fore-end
    b.box(0, -0.01, 0.0, 0.06, 0.06, 0.12, { color: '#5a5a56' }); // breech
    b.box(0, -0.06, 0.16, 0.055, 0.09, 0.24, { color: '#7a5030' }); // stock
  }, -0.53);
}

export function smg(): ViewModel {
  return gun((b) => {
    b.box(0, 0.0, -0.1, 0.05, 0.07, 0.3, { color: '#2e3134' });
    b.box(0, 0.005, -0.3, 0.025, 0.025, 0.12, { color: '#1e2022' }); // barrel
    b.box(0, -0.1, -0.08, 0.035, 0.14, 0.04, { color: '#1e2022' }); // magazine
    b.box(0, -0.1, 0.05, 0.04, 0.11, 0.05, { color: '#2a2a2a' }); // grip
    b.box(0, -0.01, 0.15, 0.02, 0.02, 0.18, { color: '#444' }); // wire stock
  }, -0.36);
}

export function battleRifle(): ViewModel {
  return gun((b) => {
    b.box(0, 0.0, -0.14, 0.055, 0.08, 0.36, { color: '#4a5040' });
    b.box(0, 0.01, -0.42, 0.028, 0.028, 0.24, { color: '#2a2a28' }); // barrel
    b.box(0, -0.005, -0.38, 0.045, 0.045, 0.14, { color: '#3a4034' }); // handguard
    b.box(0, -0.11, -0.12, 0.04, 0.13, 0.06, { color: '#2a2a28', rotY: 0 }); // magazine
    b.box(0, -0.1, 0.05, 0.04, 0.11, 0.05, { color: '#2a2a28' }); // grip
    b.box(0, -0.03, 0.18, 0.05, 0.09, 0.22, { color: '#4a5040' }); // stock
    b.box(0, 0.055, -0.1, 0.012, 0.03, 0.2, { color: '#2a2a28' }); // carry rail
  }, -0.55);
}

export function nailGun(): ViewModel {
  return gun((b) => {
    b.box(0, 0.0, -0.08, 0.07, 0.09, 0.26, { color: '#c04030' });
    b.box(0, -0.02, -0.24, 0.04, 0.04, 0.08, { color: '#4a4a4a' }); // nose
    b.box(0, -0.06, -0.16, 0.03, 0.03, 0.2, { color: '#6a6a6a', rotY: 0.0 }); // nail strip
    b.box(0, -0.11, 0.04, 0.05, 0.13, 0.06, { color: '#2a2a2a' });
    b.box(0, -0.02, 0.12, 0.03, 0.03, 0.06, { color: '#2a2a2a' }); // air hose stub
  }, -0.29);
}

export function laserRifle(): ViewModel {
  return gun(
    (b) => {
      b.box(0, 0.0, -0.16, 0.06, 0.08, 0.42, { color: '#5a3a30' });
      b.box(0, 0.01, -0.44, 0.04, 0.04, 0.16, { color: '#2a2a2a' });
      b.box(0, 0.06, -0.16, 0.03, 0.03, 0.3, { color: '#8a6a40' }); // condenser tube
      b.box(0, -0.1, 0.04, 0.04, 0.11, 0.05, { color: '#2a2a2a' });
      b.box(0, -0.04, 0.18, 0.05, 0.08, 0.2, { color: '#5a3a30' });
    },
    -0.53,
    { glowParts: [{ fn: (b) => b.box(0, 0.08, -0.16, 0.012, 0.006, 0.26, {}), color: '#ff5040' }] },
  );
}

export function arcCannon(): ViewModel {
  return gun(
    (b) => {
      b.box(0, -0.02, -0.12, 0.11, 0.12, 0.34, { color: '#3a3a36' });
      b.box(0, -0.0, -0.36, 0.06, 0.06, 0.16, { color: '#7a6a3a' }); // copper coil housing
      for (let i = 0; i < 4; i++) b.box(0, 0, -0.3 - i * 0.04, 0.08, 0.08, 0.012, { color: '#b07040' }); // coil rings
      b.box(0, -0.14, -0.02, 0.05, 0.12, 0.06, { color: '#2a2a2a' });
      b.box(0.07, 0.02, -0.06, 0.04, 0.1, 0.16, { color: '#c8a030' }); // cell pack
    },
    -0.46,
    { glowParts: [{ fn: (b) => b.box(0, 0, -0.45, 0.03, 0.03, 0.02, {}), color: '#7ff0ff' }], handZ: 0.08 },
  );
}

export function rocketLauncher(): ViewModel {
  const vm = gun((b) => {
    b.box(0, 0.04, -0.15, 0.13, 0.13, 0.8, { color: '#4a5038' });
    b.box(0, 0.04, -0.56, 0.15, 0.15, 0.04, { color: '#2a2a28' }); // mouth ring
    b.box(0, 0.04, 0.26, 0.15, 0.15, 0.04, { color: '#2a2a28' });
    b.box(0, -0.08, -0.02, 0.04, 0.12, 0.05, { color: '#2a2a28' }); // grip
    b.box(-0.08, 0.1, -0.12, 0.03, 0.06, 0.08, { color: '#2a2a28' }); // sight
  }, -0.58, { muzzleY: 0.04 });
  vm.group.position.x = 0.05;
  return vm;
}

export function knife(): ViewModel {
  return melee((b) => {
    b.box(0, 0, 0, 0.025, 0.11, 0.03, { color: '#2a2420' }); // handle
    b.box(0, 0.1, 0, 0.008, 0.16, 0.035, { color: '#c8ccd0' }); // blade
    b.box(0, 0.035, 0, 0.03, 0.012, 0.05, { color: '#6a6a60' }); // guard
  }, -1.3);
}

export function machete(): ViewModel {
  return melee((b) => {
    b.box(0, 0, 0, 0.03, 0.13, 0.035, { color: '#3a2a1a' });
    b.box(0, 0.24, 0.01, 0.008, 0.36, 0.06, { color: '#a8aca8' });
    b.box(0, 0.42, 0.02, 0.008, 0.05, 0.05, { color: '#a8aca8' });
  }, -1.1);
}

export function powerFist(): ViewModel {
  const g = new THREE.Group();
  const fist = part((b) => {
    b.box(0.17, -0.12, -0.06, 0.11, 0.11, 0.14, { color: '#5a5a54' }); // knuckle plate
    b.box(0.17, -0.12, -0.15, 0.12, 0.04, 0.03, { color: '#8a8a80' }); // striker
    b.box(0.17, -0.13, 0.1, 0.12, 0.12, 0.22, { color: '#4a4440' }); // gauntlet
    b.box(0.17, -0.05, 0.12, 0.05, 0.05, 0.2, { color: '#7a5a30' }); // piston
  });
  const left = part((b) => {
    b.box(-0.17, -0.12, -0.05, 0.08, 0.08, 0.1, { color: '#3a3530' });
    b.box(-0.17, -0.14, 0.12, 0.08, 0.08, 0.26, { color: '#4a4a52' });
  });
  g.add(fist, left);
  const muzzle = new THREE.Object3D();
  muzzle.position.set(0.17, -0.12, -0.3);
  g.add(muzzle);
  return { group: g, muzzle, extra: { r: fist, l: left } };
}

export function shockBaton(): ViewModel {
  const vm = melee((b) => {
    b.box(0, 0, 0, 0.035, 0.14, 0.035, { color: '#1e1e1e' });
    b.box(0, 0.25, 0, 0.03, 0.36, 0.03, { color: '#3a3a3a' });
  }, -1.05);
  const tip = part((b) => b.box(0, 0.45, 0, 0.04, 0.06, 0.04, {}), glow('#7ff0ff', 0.9));
  vm.extra!.shaft!.add(tip);
  return vm;
}

export const VIEWMODELS: Record<string, () => ViewModel> = {
  pipe_pistol: pipePistol,
  harpoon_gun: harpoonGun,
  boathook: boathook,
  rivet_pistol: rivetPistol,
  plasma_pistol: plasmaPistol,
  hunting_rifle: huntingRifle,
  shotgun,
  smg,
  battle_rifle: battleRifle,
  nail_gun: nailGun,
  laser_rifle: laserRifle,
  arc_cannon: arcCannon,
  rocket_launcher: rocketLauncher,
  knife,
  machete,
  power_fist: powerFist,
  shock_baton: shockBaton,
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
