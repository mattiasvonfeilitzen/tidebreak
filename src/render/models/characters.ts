/**
 * Procedural characters: humanoids (NPCs, raiders), mud crabs and drones.
 * Every model exposes named pivots so simple procedural animation (walk
 * cycles, claw snaps, rotor spin) can drive them without skeletons.
 */
import * as THREE from 'three';
import { part, pivot, glow } from './util';

export interface CharModel {
  root: THREE.Group;
  pivots: Record<string, THREE.Object3D>;
  /** Height for hit boxes / name tags. */
  height: number;
}

export const SKIN = ['#e8c4a8', '#c99a78', '#a0704e', '#6e4a32', '#4a3022'];
export const HAIR = ['#1a1410', '#4a3020', '#8a6a3a', '#c8b080', '#7a7a78', '#8a3a20'];
const OUTFITS: Record<string, { top: string; bottom: string; acc: string }> = {
  diver: { top: '#24404a', bottom: '#1c2a30', acc: '#e0a030' },
  flottan: { top: '#2a4a7a', bottom: '#3a3a36', acc: '#d8d0c0' },
  fisher: { top: '#c8a040', bottom: '#2f3a40', acc: '#6a4a2a' },
  farmer: { top: '#5a7a3a', bottom: '#5a4a3a', acc: '#c8b890' },
  raider: { top: '#5a3a2a', bottom: '#2a2620', acc: '#8a2a1a' },
  player: { top: '#3a4a4a', bottom: '#2a2a2a', acc: '#e0a030' },
  brute: { top: '#4a2a22', bottom: '#2a2420', acc: '#6a6a64' },
  bomber: { top: '#6a5a3a', bottom: '#2a2620', acc: '#c8a030' },
  captain: { top: '#2a2a3a', bottom: '#1e1e22', acc: '#c8a040' },
  tidewatch: { top: '#3a4a5a', bottom: '#2a3038', acc: '#b8c0c8' },
  consortium: { top: '#e2e6e8', bottom: '#b8c0c4', acc: '#c83a2a' },
  deepchild: { top: '#2a4a44', bottom: '#1e2e2a', acc: '#8ac0a0' },
  rost: { top: '#6a4a32', bottom: '#2e2a26', acc: '#c86a2a' },
  broker: { top: '#2a2a30', bottom: '#1e1e24', acc: '#a08a5a' },
  medic: { top: '#d8d4c8', bottom: '#3a4a48', acc: '#3a8a6a' },
};

export interface HumanOpts {
  skin?: number;
  hair?: number;
  hairColor?: number;
  outfit?: string;
  height?: number;
  mask?: boolean;
}

export function humanoid(o: HumanOpts = {}): CharModel {
  const skin = SKIN[o.skin ?? 1] ?? SKIN[1]!;
  const hairC = HAIR[o.hairColor ?? 0] ?? HAIR[0]!;
  const fit = OUTFITS[o.outfit ?? 'player'] ?? OUTFITS.player!;
  const s = o.height ?? 1;
  const root = new THREE.Group();
  const body = new THREE.Group();
  body.scale.setScalar(s);
  root.add(body);
  // torso (pivot at hips)
  const torso = pivot(
    0,
    0.95,
    0,
    part((b) => {
      b.box(0, 0, 0, 0.42, 0.58, 0.24, { color: fit.top, jitter: 0.08 });
      b.box(0, 0.42, 0, 0.36, 0.1, 0.2, { color: fit.top });
      b.box(0, 0.08, 0.125, 0.3, 0.12, 0.02, { color: fit.acc }); // belt/strap
    }),
  );
  body.add(torso);
  const head = pivot(
    0,
    0.6,
    0,
    part((b) => {
      b.box(0, 0, 0, 0.1, 0.08, 0.1, { color: skin }); // neck
      b.box(0, 0.06, 0, 0.22, 0.25, 0.23, { color: skin });
      b.box(-0.05, 0.17, 0.116, 0.04, 0.025, 0.01, { color: '#1a1a1a' }); // eyes
      b.box(0.05, 0.17, 0.116, 0.04, 0.025, 0.01, { color: '#1a1a1a' });
      if (o.mask) b.box(0, 0.05, 0.12, 0.22, 0.12, 0.03, { color: '#3a3a36' });
      const hs = o.hair ?? 1;
      if (hs > 0) b.box(0, 0.26, -0.01, 0.24, 0.07, 0.25, { color: hairC });
      if (hs === 2) b.box(0, 0.05, -0.12, 0.22, 0.24, 0.05, { color: hairC }); // long
      if (hs === 3) b.box(0, 0.32, -0.08, 0.12, 0.1, 0.12, { color: hairC }); // bun
    }),
  );
  torso.add(head);
  const arm = (side: number) => {
    const p = pivot(
      side * 0.27,
      0.5,
      0,
      part((b) => {
        b.box(0, -0.3, 0, 0.11, 0.32, 0.12, { color: fit.top });
        b.box(0, -0.58, 0, 0.09, 0.28, 0.1, { color: skin });
      }),
    );
    torso.add(p);
    return p;
  };
  const armL = arm(-1),
    armR = arm(1);
  const leg = (side: number) => {
    const p = pivot(
      side * 0.11,
      0.95,
      0,
      part((b) => {
        b.box(0, -0.9, 0, 0.15, 0.9, 0.17, { color: fit.bottom });
        b.box(0, -0.95, 0.04, 0.16, 0.08, 0.24, { color: '#2a2420' });
      }),
    );
    body.add(p);
    return p;
  };
  const legL = leg(-1),
    legR = leg(1);
  return { root, pivots: { body, torso, head, armL, armR, legL, legR }, height: 1.75 * s };
}

export function raider(variant = 0): CharModel {
  const m = humanoid({ outfit: 'raider', skin: variant % 5, hair: variant % 3, hairColor: (variant * 3) % 6, mask: variant % 2 === 0 });
  // pipe rifle in hands
  const gun = part((b) => {
    b.box(0, 0, -0.3, 0.05, 0.06, 0.7, { color: '#5a5a54' });
    b.box(0, -0.08, -0.05, 0.05, 0.12, 0.06, { color: '#5a3a2a' });
    b.box(0, -0.02, 0.12, 0.05, 0.08, 0.22, { color: '#5a3a2a' });
  });
  gun.position.set(0.05, -0.5, 0.25);
  m.pivots.armR!.add(gun);
  // shoulder pads made of scrap
  m.pivots.torso!.add(part((b) => b.box(0.24, 0.44, 0, 0.16, 0.06, 0.26, { color: '#7a4a2a', jitter: 0.3 })));
  const muzzle = new THREE.Object3D();
  muzzle.position.set(0.05, -0.5, -0.4);
  m.pivots.armR!.add(muzzle);
  m.pivots.muzzle = muzzle;
  return m;
}

export function mudcrab(tint?: string): CharModel {
  const root = new THREE.Group();
  const shellCol = tint ?? '#5a4a3a';
  const body = pivot(
    0,
    0.45,
    0,
    part((b) => {
      b.box(0, -0.15, 0, 1.1, 0.35, 0.9, { color: shellCol, jitter: 0.15 });
      b.box(0, 0.15, -0.05, 0.85, 0.2, 0.7, { color: shellCol, jitter: 0.2 });
      b.box(0, 0.3, -0.05, 0.5, 0.1, 0.45, { color: '#6a5a44' });
      // barnacles
      b.box(0.2, 0.36, 0.1, 0.12, 0.08, 0.12, { color: '#c8c0a8' });
      b.box(-0.25, 0.25, -0.2, 0.1, 0.1, 0.1, { color: '#c8c0a8' });
      // eye stalks
      b.box(-0.15, 0.15, 0.45, 0.05, 0.2, 0.05, { color: '#4a3a2a' });
      b.box(0.15, 0.15, 0.45, 0.05, 0.2, 0.05, { color: '#4a3a2a' });
    }),
  );
  root.add(body);
  const eyeMat = glow('#ffcc40');
  for (const sx of [-0.15, 0.15]) {
    const e = new THREE.Mesh(new THREE.BoxGeometry(0.07, 0.07, 0.07), eyeMat);
    e.position.set(sx, 0.38, 0.45);
    body.add(e);
  }
  const claw = (side: number) => {
    const p = pivot(
      side * 0.5,
      -0.1,
      0.4,
      part((b) => {
        b.box(0, 0, 0.2, 0.18, 0.16, 0.4, { color: shellCol });
        b.box(0, 0.02, 0.5, 0.3, 0.22, 0.35, { color: '#7a3a2a', jitter: 0.1 });
        b.box(side * 0.06, 0.12, 0.72, 0.08, 0.06, 0.2, { color: '#8a4a32' });
      }),
    );
    body.add(p);
    return p;
  };
  const clawL = claw(-1),
    clawR = claw(1);
  const legs: THREE.Object3D[] = [];
  for (const side of [-1, 1])
    for (let i = 0; i < 3; i++) {
      const p = pivot(
        side * 0.5,
        -0.15,
        -0.25 + i * 0.25,
        part((b) => {
          b.box(side * 0.25, -0.05, 0, 0.5, 0.07, 0.07, { color: '#4a3a2a' });
          b.box(side * 0.5, -0.25, 0, 0.06, 0.4, 0.06, { color: '#4a3a2a' });
        }),
      );
      body.add(p);
      legs.push(p);
    }
  const pivots: Record<string, THREE.Object3D> = { body, clawL, clawR };
  legs.forEach((l, i) => (pivots[`leg${i}`] = l));
  return { root, pivots, height: 0.9 };
}

export function scoutDrone(): CharModel {
  const root = new THREE.Group();
  const body = pivot(
    0,
    0,
    0,
    part((b) => {
      b.cylinder(0, -0.1, 0, 0.32, 0.38, 0.2, 8, '#e6eaec');
      b.cylinder(0, 0.1, 0, 0.38, 0.2, 0.12, 8, '#d0d6da');
      b.box(0, -0.12, 0.3, 0.16, 0.12, 0.16, { color: '#2a3036' }); // camera housing
      for (const [x, z] of [[0.5, 0.5], [-0.5, 0.5], [0.5, -0.5], [-0.5, -0.5]] as const) {
        b.box(x / 2, 0, z / 2, Math.abs(x) * 1.2, 0.04, 0.06, { color: '#b0b6ba', rotY: Math.atan2(z, x) });
        b.cylinder(x, -0.02, z, 0.05, 0.05, 0.08, 6, '#3a3a3a');
      }
    }),
  );
  root.add(body);
  const eye = new THREE.Mesh(new THREE.SphereGeometry(0.06, 8, 6), glow('#40f0ff'));
  eye.position.set(0, -0.12, 0.39);
  body.add(eye);
  const stripe = new THREE.Mesh(new THREE.TorusGeometry(0.36, 0.015, 4, 16), glow('#40f0ff'));
  stripe.rotation.x = Math.PI / 2;
  stripe.position.y = -0.02;
  body.add(stripe);
  const rotors: THREE.Object3D[] = [];
  const rotorMat = new THREE.MeshBasicMaterial({ color: '#202428', transparent: true, opacity: 0.45, depthWrite: false });
  for (const [x, z] of [[0.5, 0.5], [-0.5, 0.5], [0.5, -0.5], [-0.5, -0.5]] as const) {
    const r = new THREE.Mesh(new THREE.CircleGeometry(0.24, 10), rotorMat);
    r.rotation.x = -Math.PI / 2;
    r.position.set(x, 0.07, z);
    body.add(r);
    rotors.push(r);
  }
  return { root, pivots: { body, eye, stripe, rotor0: rotors[0]!, rotor1: rotors[1]!, rotor2: rotors[2]!, rotor3: rotors[3]! }, height: 0.5 };
}

/** The big Consortium transport drone from the prologue. */
export function transportDrone(): CharModel {
  const root = new THREE.Group();
  const body = part((b) => {
    b.box(0, 0, 0, 3.2, 0.9, 5, { color: '#e6eaec' });
    b.box(0, 0.6, -0.5, 2.2, 0.5, 3, { color: '#d6dade' });
    b.box(0, -0.6, 0, 1.6, 0.4, 2.2, { color: '#9aa2a8' }); // cargo clamp
    for (const [x, z] of [[2.6, 2], [-2.6, 2], [2.6, -2], [-2.6, -2]] as const) {
      b.box(x / 1.6, 0.2, z, 1.4, 0.15, 0.3, { color: '#c0c6ca' });
      b.cylinder(x, 0.1, z, 1.0, 1.0, 0.25, 12, '#c8ced2');
    }
  });
  root.add(body);
  const light = new THREE.Mesh(new THREE.BoxGeometry(2.4, 0.06, 0.06), glow('#40f0ff'));
  light.position.set(0, -0.1, 2.52);
  root.add(light);
  const spot = new THREE.SpotLight('#bff6ff', 30, 40, 0.5, 0.4, 1.5);
  spot.position.set(0, -0.7, 0);
  spot.target.position.set(0, -20, 0);
  root.add(spot, spot.target);
  return { root, pivots: { body }, height: 1.5 };
}
