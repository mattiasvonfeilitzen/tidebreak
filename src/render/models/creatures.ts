/**
 * Phase 4 enemy models: sea creatures, Consortium machines and the mech.
 * Same idea as characters.ts – boxes and cylinders on named pivots that the
 * enemy animator drives procedurally (see game/enemies.ts `animate`).
 */
import * as THREE from 'three';
import { part, pivot, glow } from './util';
import { humanoid, type CharModel } from './characters';
import { kelpSerpent } from './boat';

/** Kelp creeper: a hunched mass of kelp with two whip arms. Pivots: body, armL, armR, legL, legR. */
export function kelpCreeper(tint = '#2e4a2c'): CharModel {
  const root = new THREE.Group();
  const body = pivot(
    0,
    0.7,
    0,
    part((b) => {
      b.box(0, 0, 0, 0.9, 0.8, 0.7, { color: tint, jitter: 0.25 });
      b.box(0, 0.45, 0.1, 0.6, 0.35, 0.5, { color: '#3e5e34', jitter: 0.25 });
      for (let i = 0; i < 7; i++) b.box(-0.4 + i * 0.13, 0.55 + (i % 3) * 0.1, -0.2, 0.06, 0.5, 0.06, { color: '#4a6a3a', rotY: i });
    }),
  );
  root.add(body);
  for (const x of [-0.14, 0.14]) {
    const eye = new THREE.Mesh(new THREE.BoxGeometry(0.06, 0.04, 0.04), glow('#e8ff70'));
    eye.position.set(x, 0.5, 0.36);
    body.add(eye);
  }
  const arm = (side: number) => {
    const p = pivot(
      side * 0.48,
      0.25,
      0.1,
      part((b) => {
        b.box(0, -0.4, 0.1, 0.12, 0.8, 0.12, { color: '#3a5a30', jitter: 0.2 });
        b.box(0, -0.85, 0.2, 0.2, 0.2, 0.25, { color: '#24381f' });
      }),
    );
    body.add(p);
    return p;
  };
  const leg = (side: number) => {
    const p = pivot(side * 0.22, 0.4, 0, part((b) => b.box(0, -0.2, 0, 0.2, 0.42, 0.2, { color: '#2a3e26', jitter: 0.2 })));
    root.add(p);
    return p;
  };
  return { root, pivots: { body, armL: arm(-1), armR: arm(1), legL: leg(-1), legR: leg(1) }, height: 1.6 };
}

/** Eel swarm: a loose ball of small glowing eels. Pivots: eel0..eel5 (orbiting). */
export function eelSwarm(): CharModel {
  const root = new THREE.Group();
  const pivots: Record<string, THREE.Object3D> = {};
  const core = new THREE.Group();
  core.position.y = 0.4;
  root.add(core);
  pivots.body = core;
  const glowMat = glow('#80f0ff');
  for (let i = 0; i < 6; i++) {
    const eel = new THREE.Group();
    const m = part((b) => {
      b.box(0, 0, 0, 0.08, 0.1, 0.5, { color: '#2a3a44' });
      b.box(0, 0, -0.32, 0.05, 0.07, 0.2, { color: '#22303a' });
    });
    m.position.set(0.55, (i % 3) * 0.15 - 0.15, 0);
    eel.add(m);
    const tip = new THREE.Mesh(new THREE.BoxGeometry(0.03, 0.03, 0.03), glowMat);
    tip.position.set(0.55, (i % 3) * 0.15 - 0.15, 0.26);
    eel.add(tip);
    eel.rotation.y = (i / 6) * Math.PI * 2;
    core.add(eel);
    pivots[`eel${i}`] = eel;
  }
  return { root, pivots, height: 0.8 };
}

/** Bloater: a swollen, pale, toxin-filled thing on stubby legs. Pivots: body, sac, legL, legR. */
export function bloater(tint = '#8a9a5a'): CharModel {
  const root = new THREE.Group();
  const body = pivot(
    0,
    0.5,
    0,
    part((b) => {
      b.box(0, 0.1, 0, 0.6, 0.5, 0.5, { color: '#6a6a4a', jitter: 0.15 });
      b.box(0, 0.42, 0.22, 0.28, 0.24, 0.24, { color: '#7a7058' }); // head
      b.box(0, 0.36, 0.35, 0.2, 0.06, 0.02, { color: '#2a1a12' });
    }),
  );
  root.add(body);
  const sac = new THREE.Mesh(new THREE.SphereGeometry(0.55, 10, 8), new THREE.MeshLambertMaterial({ color: tint, emissive: '#3a4a10', emissiveIntensity: 0.4 }));
  sac.position.set(0, 0.55, -0.15);
  body.add(sac);
  const leg = (side: number) => {
    const p = pivot(side * 0.18, 0.45, 0, part((b) => b.box(0, -0.22, 0, 0.18, 0.45, 0.2, { color: '#5a5a40' })));
    root.add(p);
    return p;
  };
  return { root, pivots: { body, sac, legL: leg(-1), legR: leg(1) }, height: 1.7 };
}

/** Deepneck: armored long-necked bottom crawler. Pivots: body, neck, head, jaw, leg0..leg3. */
export function deepneck(tint = '#4a5658'): CharModel {
  const root = new THREE.Group();
  const body = pivot(
    0,
    1.0,
    0,
    part((b) => {
      b.box(0, 0, -0.3, 1.8, 1.0, 2.4, { color: tint, jitter: 0.12 });
      for (let i = 0; i < 4; i++) b.box(0, 0.55, -1.2 + i * 0.6, 1.5 - i * 0.1, 0.15, 0.5, { color: '#5e6a6a', jitter: 0.1 }); // plates
      b.box(0, -0.1, -1.8, 0.8, 0.5, 1.0, { color: tint }); // tail stub
    }),
  );
  root.add(body);
  const neck = pivot(0, 0.2, 0.9, part((b) => b.box(0, 0.3, 0.6, 0.5, 0.5, 1.4, { color: '#3e4a4c', jitter: 0.15 })));
  body.add(neck);
  const head = pivot(
    0,
    0.35,
    1.3,
    part((b) => {
      b.box(0, 0, 0.3, 0.7, 0.5, 0.8, { color: tint });
      b.box(0, 0.28, 0.2, 0.5, 0.12, 0.6, { color: '#2e3a3a' });
    }),
  );
  neck.add(head);
  const jaw = pivot(0, -0.2, 0, part((b) => {
    b.box(0, -0.08, 0.35, 0.6, 0.16, 0.7, { color: '#2e3838' });
    for (const x of [-0.2, 0, 0.2]) b.box(x, 0.06, 0.65, 0.05, 0.14, 0.05, { color: '#e0d8c0' });
  }));
  head.add(jaw);
  for (const x of [-0.22, 0.22]) {
    const eye = new THREE.Mesh(new THREE.BoxGeometry(0.08, 0.06, 0.06), glow('#ff9a40'));
    eye.position.set(x, 0.12, 0.68);
    head.add(eye);
  }
  const pivots: Record<string, THREE.Object3D> = { body, neck, head, jaw };
  let i = 0;
  for (const side of [-1, 1])
    for (const z of [0.4, -1.0]) {
      const p = pivot(side * 0.9, -0.2, z, part((b) => {
        b.box(side * 0.25, 0, 0, 0.5, 0.25, 0.3, { color: '#3a4446' });
        b.box(side * 0.5, -0.45, 0, 0.25, 0.7, 0.25, { color: '#3a4446' });
      }));
      body.add(p);
      pivots[`leg${i++}`] = p;
    }
  return { root, pivots, height: 2.2 };
}

/** Leviathan: the kelp serpent, grown old and enormous. */
export function leviathan(): CharModel {
  return kelpSerpent('#2a3e34');
}

/** Kamikaze drone: a small red-striped quadcopter with a charge slung underneath. Same pivots as the scout drone. */
export function kamikazeDrone(): CharModel {
  const root = new THREE.Group();
  const body = pivot(
    0,
    0,
    0,
    part((b) => {
      b.box(0, 0, 0, 0.4, 0.16, 0.4, { color: '#d8dcde' });
      b.box(0, 0.09, 0, 0.42, 0.03, 0.08, { color: '#c83a2a' });
      b.cylinder(0, -0.18, 0, 0.12, 0.12, 0.22, 8, '#4a4a40'); // the charge
      for (const [x, z] of [[0.35, 0.35], [-0.35, 0.35], [0.35, -0.35], [-0.35, -0.35]] as const) b.box(x / 2, 0, z / 2, 0.5, 0.03, 0.05, { color: '#9aa0a4', rotY: Math.atan2(z, x) });
    }),
  );
  root.add(body);
  const eye = new THREE.Mesh(new THREE.SphereGeometry(0.05, 6, 4), glow('#40f0ff'));
  eye.position.set(0, 0, 0.21);
  body.add(eye);
  const stripe = new THREE.Mesh(new THREE.BoxGeometry(0.06, 0.06, 0.06), glow('#ff3020'));
  stripe.position.set(0, -0.3, 0);
  body.add(stripe);
  const rotorMat = new THREE.MeshBasicMaterial({ color: '#202428', transparent: true, opacity: 0.45, depthWrite: false });
  const pivots: Record<string, THREE.Object3D> = { body, eye, stripe };
  [[0.35, 0.35], [-0.35, 0.35], [0.35, -0.35], [-0.35, -0.35]].forEach(([x, z], i) => {
    const r = new THREE.Mesh(new THREE.CircleGeometry(0.16, 8), rotorMat);
    r.rotation.x = -Math.PI / 2;
    r.position.set(x!, 0.05, z!);
    body.add(r);
    pivots[`rotor${i}`] = r;
  });
  return { root, pivots, height: 0.5 };
}

/** Sentry turret: tripod, swivelling head with twin barrels. Pivots: head, eye, muzzle. */
export function sentryTurret(): CharModel {
  const root = new THREE.Group();
  root.add(
    part((b) => {
      for (let i = 0; i < 3; i++) {
        const a = (i / 3) * Math.PI * 2;
        b.box(Math.sin(a) * 0.35, 0.3, Math.cos(a) * 0.35, 0.08, 0.7, 0.08, { color: '#5a6064', rotY: a });
      }
      b.cylinder(0, 0.7, 0, 0.22, 0.28, 0.2, 8, '#c8ced2');
    }),
  );
  const head = pivot(
    0,
    0.95,
    0,
    part((b) => {
      b.box(0, 0.05, 0, 0.55, 0.36, 0.55, { color: '#e2e6e8' });
      b.box(0, 0.25, -0.05, 0.4, 0.06, 0.4, { color: '#c83a2a' });
      b.box(-0.1, 0.02, 0.45, 0.06, 0.06, 0.5, { color: '#2a2e32' });
      b.box(0.1, 0.02, 0.45, 0.06, 0.06, 0.5, { color: '#2a2e32' });
    }),
  );
  root.add(head);
  const eye = new THREE.Mesh(new THREE.BoxGeometry(0.16, 0.06, 0.02), glow('#40f0ff'));
  eye.position.set(0, 0.14, 0.28);
  head.add(eye);
  const muzzle = new THREE.Object3D();
  muzzle.position.set(0, 0.02, 0.72);
  head.add(muzzle);
  return { root, pivots: { head, eye, muzzle }, height: 1.5 };
}

/** Water robot: a torpedo-shaped Consortium maintenance unit with a stinger. Pivots: body, prop, eye, muzzle. */
export function waterRobot(): CharModel {
  const root = new THREE.Group();
  const body = pivot(
    0,
    0.4,
    0,
    part((b) => {
      b.box(0, 0, 0, 0.6, 0.5, 1.4, { color: '#e0e4e6' });
      b.box(0, 0.28, -0.1, 0.12, 0.2, 0.6, { color: '#c8ced2' }); // fin
      b.box(0.36, 0, 0.1, 0.12, 0.12, 0.7, { color: '#9aa2a8' });
      b.box(-0.36, 0, 0.1, 0.12, 0.12, 0.7, { color: '#9aa2a8' });
      b.box(0, -0.2, 0.75, 0.1, 0.1, 0.3, { color: '#2a2e32' }); // stinger
    }),
  );
  root.add(body);
  const eye = new THREE.Mesh(new THREE.BoxGeometry(0.4, 0.08, 0.02), glow('#40f0ff'));
  eye.position.set(0, 0.08, 0.71);
  body.add(eye);
  const prop = new THREE.Mesh(new THREE.BoxGeometry(0.5, 0.06, 0.04), new THREE.MeshLambertMaterial({ color: '#3a3e42' }));
  prop.position.set(0, 0, -0.75);
  body.add(prop);
  const muzzle = new THREE.Object3D();
  muzzle.position.set(0, -0.2, 0.95);
  body.add(muzzle);
  return { root, pivots: { body, prop, eye, muzzle }, height: 0.8 };
}

/** The Consortium's mech: a walking gun platform. Pivots: body, torso, gunL, gunR, pod, legL, legR, eye, muzzle, pod_muzzle. */
export function consortiumMech(): CharModel {
  const root = new THREE.Group();
  const body = new THREE.Group();
  root.add(body);
  const torso = pivot(
    0,
    2.5,
    0,
    part((b) => {
      b.box(0, 0.4, 0, 2.0, 1.2, 1.6, { color: '#e6eaec' });
      b.box(0, 1.1, -0.1, 1.4, 0.3, 1.2, { color: '#d0d6da' });
      b.box(0, 0.4, 0.82, 1.2, 0.5, 0.05, { color: '#2a3036' }); // visor
      b.box(0, -0.25, 0, 1.2, 0.3, 1.1, { color: '#9aa2a8' }); // hip
      b.box(0, 0.9, -0.85, 1.0, 0.8, 0.3, { color: '#b8c0c4' }); // reactor
    }),
  );
  body.add(torso);
  const eye = new THREE.Mesh(new THREE.BoxGeometry(1.0, 0.1, 0.02), glow('#ff3020'));
  eye.position.set(0, 0.45, 0.86);
  torso.add(eye);
  const gun = (side: number) => {
    const p = pivot(
      side * 1.25,
      0.4,
      0,
      part((b) => {
        b.box(0, 0, 0, 0.5, 0.6, 0.6, { color: '#c8ced2' });
        b.box(0, -0.1, 0.8, 0.22, 0.22, 1.2, { color: '#3a3e42' });
        b.box(0, -0.1, 1.45, 0.3, 0.3, 0.12, { color: '#c83a2a' });
      }),
    );
    torso.add(p);
    return p;
  };
  const gunL = gun(-1),
    gunR = gun(1);
  const pod = pivot(
    0.7,
    1.35,
    -0.2,
    part((b) => {
      b.box(0, 0, 0, 0.6, 0.45, 0.8, { color: '#d0d6da' });
      for (const x of [-0.15, 0.15]) for (const y of [-0.1, 0.1]) b.box(x, y, 0.41, 0.12, 0.12, 0.02, { color: '#1a1a1a' });
    }),
  );
  torso.add(pod);
  const muzzle = new THREE.Object3D();
  muzzle.position.set(0, -0.1, 1.55);
  gunR.add(muzzle);
  const podMuzzle = new THREE.Object3D();
  podMuzzle.position.set(0, 0, 0.5);
  pod.add(podMuzzle);
  const leg = (side: number) => {
    const p = pivot(
      side * 0.7,
      2.2,
      0,
      part((b) => {
        b.box(0, -0.6, 0.15, 0.45, 1.2, 0.5, { color: '#c8ced2' });
        b.box(0, -1.5, -0.1, 0.38, 0.9, 0.42, { color: '#9aa2a8' });
        b.box(0, -2.1, 0.15, 0.7, 0.2, 1.0, { color: '#5a6064' }); // foot
      }),
    );
    body.add(p);
    return p;
  };
  return { root, pivots: { body, torso, gunL, gunR, pod, legL: leg(-1), legR: leg(1), eye, muzzle, pod_muzzle: podMuzzle }, height: 4.2 };
}

/** Humanoid enemy dressed per faction, with a gun in the right hand (muzzle pivot). */
export function armedHuman(outfit: string, opts: { variant?: number; mask?: boolean; height?: number; weapon?: 'rifle' | 'shotgun' | 'club' | 'none'; helmet?: string; pack?: string } = {}): CharModel {
  const v = opts.variant ?? 0;
  const m = humanoid({ outfit, skin: v % 5, hair: v % 3, hairColor: (v * 3) % 6, mask: opts.mask, height: opts.height });
  const P = m.pivots;
  const wep = opts.weapon ?? 'rifle';
  if (wep !== 'none') {
    const gun = part((b) => {
      if (wep === 'club') {
        b.box(0, 0, -0.2, 0.06, 0.06, 0.65, { color: '#5a4a3a' });
        b.box(0, 0, -0.5, 0.12, 0.12, 0.18, { color: '#6a6a64' });
      } else {
        b.box(0, 0, -0.3, 0.06, 0.07, wep === 'shotgun' ? 0.6 : 0.75, { color: '#4a4c4e' });
        b.box(0, -0.08, -0.05, 0.05, 0.12, 0.06, { color: '#3a3430' });
        b.box(0, -0.02, 0.14, 0.05, 0.09, 0.24, { color: wep === 'shotgun' ? '#5a3a2a' : '#3a3e42' });
      }
    });
    gun.position.set(0.05, -0.5, 0.25);
    P.armR!.add(gun);
    const muzzle = new THREE.Object3D();
    muzzle.position.set(0.05, -0.5, -0.45);
    P.armR!.add(muzzle);
    P.muzzle = muzzle;
  }
  if (opts.helmet) P.head!.add(part((b) => {
    b.box(0, 0.25, 0, 0.27, 0.1, 0.28, { color: opts.helmet! });
    b.box(0, 0.17, 0.13, 0.24, 0.05, 0.04, { color: opts.helmet! });
  }));
  if (opts.pack) P.torso!.add(part((b) => b.box(0, 0.15, -0.2, 0.34, 0.4, 0.16, { color: opts.pack! })));
  return m;
}

/** ORCA-7: a Consortium scout drone repainted in salvage orange, with a stubby arc emitter. */
export function orcaDrone(): CharModel {
  const root = new THREE.Group();
  const body = pivot(
    0,
    0,
    0,
    part((b) => {
      b.cylinder(0, -0.1, 0, 0.32, 0.38, 0.22, 8, '#d8823a');
      b.cylinder(0, 0.1, 0, 0.36, 0.2, 0.12, 8, '#e8e2d4');
      b.box(0, -0.12, 0.3, 0.16, 0.12, 0.16, { color: '#2a3036' });
      b.box(0, -0.28, 0.12, 0.06, 0.14, 0.3, { color: '#3a3e42' }); // emitter
      b.box(0.2, 0.17, -0.1, 0.12, 0.04, 0.2, { color: '#2a4a7a' }); // a Flottan patch
      for (const [x, z] of [[0.5, 0.5], [-0.5, 0.5], [0.5, -0.5], [-0.5, -0.5]] as const) {
        b.box(x / 2, 0, z / 2, Math.abs(x) * 1.2, 0.04, 0.06, { color: '#b0b6ba', rotY: Math.atan2(z, x) });
        b.cylinder(x, -0.02, z, 0.05, 0.05, 0.08, 6, '#3a3a3a');
      }
    }),
  );
  root.add(body);
  const eye = new THREE.Mesh(new THREE.SphereGeometry(0.06, 8, 6), glow('#ffb040'));
  eye.position.set(0, -0.12, 0.39);
  body.add(eye);
  const rotorMat = new THREE.MeshBasicMaterial({ color: '#202428', transparent: true, opacity: 0.45, depthWrite: false });
  const pivots: Record<string, THREE.Object3D> = { body, eye };
  [[0.5, 0.5], [-0.5, 0.5], [0.5, -0.5], [-0.5, -0.5]].forEach(([x, z], i) => {
    const r = new THREE.Mesh(new THREE.CircleGeometry(0.24, 10), rotorMat);
    r.rotation.x = -Math.PI / 2;
    r.position.set(x!, 0.07, z!);
    body.add(r);
    pivots[`rotor${i}`] = r;
  });
  const muzzle = new THREE.Object3D();
  muzzle.position.set(0, -0.3, 0.3);
  body.add(muzzle);
  pivots.muzzle = muzzle;
  return { root, pivots, height: 0.6 };
}
