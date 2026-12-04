/**
 * Boat models: Skärvan (rebuilt when an upgrade changes its look), the
 * raiders' skiffs and the kelp serpent. Boat local frame: forward is −Z,
 * y = 0 is the waterline, deck top at DECK_Y.
 */
import * as THREE from 'three';
import { part, pivot, glow } from './util';
import { raider, type CharModel } from './characters';
import type { BoatUpgrade } from '../../state/GameState';

export const DECK_Y = 0.75;
/** Driver position (feet) relative to the boat. */
export const HELM: [number, number, number] = [0, DECK_Y, 1.3];
export const HULL_LEN = 8.6;
export const HULL_W = 2.8;

export interface SkarvanModel {
  root: THREE.Group;
  /** Visual pitch/roll group (root holds position + yaw). */
  body: THREE.Group;
  gun: THREE.Object3D | null;
  muzzle: THREE.Object3D | null;
  prop: THREE.Object3D;
  /** Anchor points for interactables. */
  helm: THREE.Object3D;
  cargo: THREE.Object3D;
  bench: THREE.Object3D | null;
  winchHook: THREE.Object3D | null;
}

const HULL = '#2c4a4f',
  HULL_DARK = '#1e3235',
  DECK = '#6e5c45',
  RUST = '#7a4a2c',
  STEEL = '#7d8588',
  PAINT = '#c9b48a';

/** Local collision boxes for the parked boat (deck, wheelhouse roof, console). */
export function skarvanColliders(): { minX: number; minY: number; minZ: number; maxX: number; maxY: number; maxZ: number }[] {
  const out = [];
  // Deck, in segments along the length so rotated AABBs stay tight.
  const segs: [number, number, number][] = [
    [-4.1, -3.2, 0.7],
    [-3.2, -2.2, 1.05],
    [-2.2, -1.0, 1.3],
    [-1.0, 0.2, 1.4],
    [0.2, 1.4, 1.4],
    [1.4, 2.6, 1.4],
    [2.6, 3.8, 1.35],
  ];
  for (const [z0, z1, hw] of segs) out.push({ minX: -hw, maxX: hw, minY: -0.6, maxY: DECK_Y, minZ: z0, maxZ: z1 });
  // Helm console
  out.push({ minX: -0.45, maxX: 0.45, minY: DECK_Y, maxY: DECK_Y + 0.78, minZ: 0.05, maxZ: 0.5 });
  // Canopy roof (stand on it if you must)
  out.push({ minX: -1.1, maxX: 1.1, minY: 3.0, maxY: 3.1, minZ: 0.25, maxZ: 2.45 });
  return out;
}

export function skarvanModel(up: Record<BoatUpgrade, number>): SkarvanModel {
  const root = new THREE.Group();
  const body = new THREE.Group();
  root.add(body);
  body.add(
    part((b) => {
      const plated = up.hull >= 1;
      const side = plated ? STEEL : HULL;
      // Hull: stepped bow for a low-poly pointed shape.
      b.box(0, 0.05, 0.6, HULL_W, 1.3, 6.6, { color: HULL, jitter: 0.08 });
      b.box(0, 0.05, -3.2, HULL_W * 0.78, 1.3, 1.0, { color: HULL, jitter: 0.08 });
      b.box(0, 0.12, -3.9, HULL_W * 0.48, 1.2, 0.7, { color: HULL, jitter: 0.08 });
      b.box(0, 0.22, -4.35, HULL_W * 0.2, 1.05, 0.4, { color: HULL_DARK });
      b.box(0, -0.55, 0.3, HULL_W * 0.7, 0.2, 7.2, { color: HULL_DARK }); // keel
      // Waterline stripe + rust streaks
      b.box(0, 0.2, 0.6, HULL_W + 0.02, 0.12, 6.62, { color: PAINT });
      for (let i = 0; i < 6; i++) b.box(HULL_W / 2 + 0.01, 0.35, -2 + i * 1.1, 0.02, 0.5, 0.12, { color: RUST });
      // Gunwales
      b.box(HULL_W / 2 - 0.06, DECK_Y + 0.18, 0.6, 0.12, 0.36, 6.6, { color: side });
      b.box(-HULL_W / 2 + 0.06, DECK_Y + 0.18, 0.6, 0.12, 0.36, 6.6, { color: side });
      b.box(0.86, DECK_Y + 0.18, -3.35, 0.12, 0.36, 1.2, { color: side, rotY: 0.55 });
      b.box(-0.86, DECK_Y + 0.18, -3.35, 0.12, 0.36, 1.2, { color: side, rotY: -0.55 });
      b.box(0, DECK_Y + 0.18, 3.9, HULL_W, 0.36, 0.12, { color: side });
      // Deck planks
      b.box(0, DECK_Y - 0.05, 0.4, HULL_W - 0.2, 0.1, 7.0, { color: DECK, uvScale: [1, 1], jitter: 0.12 });
      for (let i = 0; i < 7; i++) b.box(-1.1 + i * 0.37, DECK_Y + 0.001, 0.4, 0.02, 0.01, 7.0, { color: '#4d4032' });
      // Helm console + wheel post
      b.box(0, DECK_Y + 0.37, 0.28, 0.9, 0.74, 0.45, { color: '#3a3f40' });
      b.box(0, DECK_Y + 0.76, 0.36, 0.8, 0.05, 0.32, { color: '#202425' });
      b.cylinder(0, DECK_Y + 0.82, 0.56, 0.035, 0.035, 0.12, 6, '#2a2a2a');
      b.cylinder(0, DECK_Y + 0.9, 0.6, 0.2, 0.2, 0.03, 10, '#4a3a2a'); // wheel
      // Canopy on four posts
      for (const [x, z] of [[-1.05, 0.2], [1.05, 0.2], [-1.05, 2.3], [1.05, 2.3]] as const) b.cylinder(x, DECK_Y + 1.15, z, 0.05, 0.05, 2.3, 6, '#2b2f30');
      b.box(0, 3.05, 1.35, 2.3, 0.1, 2.2, { color: '#8a3b2a', jitter: 0.1 });
      // Low windscreen on the console
      b.box(0, DECK_Y + 0.98, 0.12, 0.9, 0.4, 0.04, { color: '#2b3a40' });
      // Tire fenders
      for (const z of [-1.5, 0.6, 2.7]) {
        b.cylinder(HULL_W / 2 + 0.12, 0.45, z, 0.28, 0.28, 0.16, 8, '#1a1a1a');
        b.cylinder(-HULL_W / 2 - 0.12, 0.45, z, 0.28, 0.28, 0.16, 8, '#1a1a1a');
      }
      // Hull plating and ram
      if (plated) for (let i = 0; i < 5; i++) {
        b.box(HULL_W / 2 + 0.04, 0.1, -1.8 + i * 1.3, 0.06, 0.7, 1.2, { color: i % 2 ? STEEL : '#6d7477', jitter: 0.1 });
        b.box(-HULL_W / 2 - 0.04, 0.1, -1.8 + i * 1.3, 0.06, 0.7, 1.2, { color: i % 2 ? '#6d7477' : STEEL, jitter: 0.1 });
      }
      if (up.hull >= 3) b.box(0, -0.1, -4.6, 0.35, 0.5, 0.6, { color: '#4b5154' });
      // Mast with lamp (+ sonar antenna)
      b.cylinder(0, 3.55, 2.1, 0.04, 0.04, 1.0, 6, '#2b2f30');
      if (up.sonar >= 1) {
        b.cylinder(0, -0.7, -2.6, 0.32, 0.22, 0.3, 8, '#3c4446'); // sonar dome under the bow
        b.box(0, 3.95, 2.1, 0.9, 0.05, 0.08, { color: '#c0c4c4' });
        if (up.sonar >= 3) b.box(0, 3.75, 2.1, 0.08, 0.05, 0.7, { color: '#c0c4c4' });
      }
      // Cargo crates on the aft deck
      const crates: [number, number, number][] = [
        [-0.75, 0, 2.6],
        [-0.75, 0, 3.35],
        [-0.75, 0.6, 2.95],
        [0.0, 0, 3.4],
      ];
      for (let i = 0; i <= up.cargo; i++) {
        const [x, y, z] = crates[i]!;
        b.box(x, DECK_Y + 0.3 + y, z, 0.7, 0.6, 0.7, { color: i % 3 ? '#5f6b3a' : '#7b5a34', jitter: 0.12 });
      }
      // Outboard motor(s)
      const twin = up.engine >= 2;
      for (const x of twin ? [-0.55, 0.55] : [0]) {
        b.box(x, DECK_Y + 0.25, 4.25, 0.45, 0.6, 0.55, { color: up.engine >= 3 ? '#b03a2a' : '#2e3436' });
        b.box(x, 0.0, 4.35, 0.14, 1.1, 0.2, { color: '#2a2a2a' });
      }
    }),
  );
  // Running lights
  for (const [x, c] of [[HULL_W / 2, '#30ff60'], [-HULL_W / 2, '#ff3030']] as const) {
    const l = new THREE.Mesh(new THREE.SphereGeometry(0.06, 6, 4), glow(c));
    l.position.set(x, DECK_Y + 0.42, -2.2);
    body.add(l);
  }
  const lamp = new THREE.Mesh(new THREE.SphereGeometry(0.09, 6, 4), glow('#ffe7b0'));
  lamp.position.set(0, 4.1, 2.1);
  body.add(lamp);

  const prop = new THREE.Object3D();
  prop.position.set(0, -0.5, 4.45);
  body.add(prop);
  const helm = new THREE.Object3D();
  helm.position.set(0, DECK_Y + 0.95, 0.6);
  body.add(helm);
  const cargo = new THREE.Object3D();
  cargo.position.set(-0.75, DECK_Y + 0.7, 2.6);
  body.add(cargo);

  // Mounted gun on the foredeck
  let gun: THREE.Object3D | null = null,
    muzzle: THREE.Object3D | null = null;
  if (up.gun >= 1) {
    body.add(
      part((b) => {
        b.cylinder(0, DECK_Y + 0.35, -2.7, 0.28, 0.34, 0.7, 8, '#3a3f40');
      }),
    );
    const len = [0, 1.3, 1.1, 1.7][up.gun]!;
    const barrel = part((b) => {
      b.box(0, 0.1, 0, 0.5, 0.35, 0.6, { color: up.gun === 3 ? '#4b5154' : '#5a5f52' });
      b.box(-0.32, 0.3, 0.2, 0.06, 0.5, 0.5, { color: '#2b2f30' }); // shield
      b.box(0.32, 0.3, 0.2, 0.06, 0.5, 0.5, { color: '#2b2f30' });
      if (up.gun === 2) for (const x of [-0.09, 0.09]) b.box(x, 0.12, -len / 2 - 0.2, 0.09, 0.09, len, { color: '#222' });
      else b.box(0, 0.12, -len / 2 - 0.2, up.gun === 3 ? 0.2 : 0.12, up.gun === 3 ? 0.2 : 0.12, len, { color: '#222' });
      if (up.gun === 1) b.box(0, 0.12, -len - 0.25, 0.3, 0.06, 0.06, { color: '#888' }); // harpoon barb
    });
    gun = pivot(0, DECK_Y + 0.72, -2.7, barrel);
    body.add(gun);
    muzzle = new THREE.Object3D();
    muzzle.position.set(0, 0.12, -len - 0.3);
    gun.add(muzzle);
  }
  // Winch crane on the stern quarter
  let winchHook: THREE.Object3D | null = null;
  if (up.winch >= 1) {
    body.add(
      part((b) => {
        b.cylinder(1.05, DECK_Y + 0.9, 3.4, 0.08, 0.08, 1.8, 6, '#e0a020');
        b.box(1.05, DECK_Y + 0.35, 3.1, 0.4, 0.4, 0.4, { color: '#3a3f40' }); // drum
        b.box(1.6, DECK_Y + 1.75, 3.4, 1.2, 0.1, 0.1, { color: '#e0a020' }); // jib
      }),
    );
    winchHook = new THREE.Object3D();
    winchHook.position.set(2.15, DECK_Y + 1.6, 3.4);
    body.add(winchHook);
  }
  // Workbench on the port side
  let bench: THREE.Object3D | null = null;
  if (up.workshop >= 1) {
    body.add(
      part((b) => {
        b.box(-0.95, DECK_Y + 0.45, -1.4, 0.7, 0.9, 1.4, { color: '#5b4632', jitter: 0.1 });
        b.box(-0.95, DECK_Y + 0.92, -1.4, 0.78, 0.06, 1.5, { color: '#3d3024' });
        b.box(-0.95, DECK_Y + 1.05, -1.75, 0.2, 0.2, 0.2, { color: '#8a2f22' }); // vice
      }),
    );
    bench = new THREE.Object3D();
    bench.position.set(-0.95, DECK_Y + 1.1, -1.4);
    body.add(bench);
  }
  return { root, body, gun, muzzle, prop, helm, cargo, bench, winchHook };
}

/** A raider skiff with a pilot and a mounted gun. Pivots: body, gun, muzzle. */
export function raiderSkiff(): CharModel {
  const root = new THREE.Group();
  const body = new THREE.Group();
  root.add(body);
  body.add(
    part((b) => {
      b.box(0, 0.1, 0, 1.9, 0.8, 4.2, { color: '#4a3b2b', jitter: 0.15 });
      b.box(0, 0.15, 2.4, 1.3, 0.7, 0.8, { color: '#4a3b2b', jitter: 0.15 });
      b.box(0, 0.2, 2.95, 0.6, 0.6, 0.5, { color: '#3a2e22' });
      b.box(0, 0.52, 0, 1.7, 0.06, 4.0, { color: '#5c4c38' });
      // Scrap plating and spikes
      for (let i = 0; i < 4; i++) b.box(0.97, 0.2, -1.3 + i * 0.9, 0.05, 0.5, 0.7, { color: i % 2 ? '#7d6a4a' : '#6b6f70', jitter: 0.2 });
      for (let i = 0; i < 4; i++) b.box(-0.97, 0.2, -1.3 + i * 0.9, 0.05, 0.5, 0.7, { color: i % 2 ? '#6b6f70' : '#7d6a4a', jitter: 0.2 });
      for (const x of [-0.5, 0, 0.5]) b.box(x, 0.3, 3.35, 0.06, 0.06, 0.5, { color: '#999' });
      // Outboard at the stern (−Z is the stern for this model: it faces +Z like the other enemy models)
      b.box(0, 0.7, -2.2, 0.45, 0.5, 0.5, { color: '#2a2a2a' });
      b.box(0, 0.05, -2.3, 0.12, 0.9, 0.16, { color: '#222' });
      // Gun mount
      b.cylinder(0, 0.85, 1.3, 0.16, 0.2, 0.6, 6, '#333');
      // Tattered flag
      b.cylinder(-0.7, 1.6, -1.7, 0.03, 0.03, 2.0, 5, '#333');
      b.box(-0.7, 2.35, -1.35, 0.02, 0.45, 0.7, { color: '#9a2a20' });
    }),
  );
  const pilot = raider(3);
  pilot.root.position.set(0, 0.25, -1.3);
  pilot.root.scale.setScalar(0.95);
  body.add(pilot.root);
  const gunner = raider(5);
  gunner.root.position.set(0, 0.25, 0.5);
  gunner.pivots.armR!.rotation.x = -1.4;
  gunner.pivots.armL!.rotation.x = -1.3;
  body.add(gunner.root);
  const gun = pivot(
    0,
    1.25,
    1.3,
    part((b) => {
      b.box(0, 0, 0.2, 0.22, 0.22, 0.6, { color: '#2a2a2a' });
      b.box(0, 0, 0.8, 0.08, 0.08, 0.8, { color: '#151515' });
    }),
  );
  body.add(gun);
  const muzzle = new THREE.Object3D();
  muzzle.position.set(0, 0, 1.25);
  gun.add(muzzle);
  const lamp = new THREE.Mesh(new THREE.SphereGeometry(0.08, 6, 4), glow('#ff9040'));
  lamp.position.set(0, 0.8, 2.6);
  body.add(lamp);
  return { root, pivots: { body, gun, muzzle }, height: 1.6 };
}

/** Kelp serpent: segmented eel-thing. Pivots: seg0..seg5, head, jaw. */
export function kelpSerpent(tint = '#3c5a3a'): CharModel {
  const root = new THREE.Group();
  const pivots: Record<string, THREE.Object3D> = {};
  const head = pivot(
    0,
    0.5,
    0,
    part((b) => {
      b.box(0, 0, 0.35, 0.75, 0.6, 0.9, { color: tint, jitter: 0.15 });
      b.box(0, 0.25, 0.1, 0.5, 0.15, 0.6, { color: '#22351f' }); // brow ridge
      for (const x of [-0.25, 0, 0.25]) b.box(x, 0.38, -0.2 + Math.abs(x), 0.05, 0.3, 0.12, { color: '#6c7c52' }); // frill spines
    }),
  );
  root.add(head);
  pivots.head = head;
  const jaw = pivot(
    0,
    -0.2,
    0.1,
    part((b) => {
      b.box(0, -0.1, 0.35, 0.65, 0.2, 0.75, { color: '#2e4630' });
      for (const x of [-0.24, -0.08, 0.08, 0.24]) b.box(x, 0.05, 0.65, 0.04, 0.12, 0.04, { color: '#e8e0c8' });
    }),
  );
  head.add(jaw);
  pivots.jaw = jaw;
  for (const x of [-0.3, 0.3]) {
    const eye = new THREE.Mesh(new THREE.SphereGeometry(0.06, 6, 4), glow('#d0ff60'));
    eye.position.set(x, 0.12, 0.7);
    head.add(eye);
  }
  let parent: THREE.Object3D = head;
  for (let i = 0; i < 6; i++) {
    const r = 0.36 - i * 0.04;
    const seg = pivot(
      0,
      0,
      -0.8,
      part((b) => {
        b.box(0, 0, -0.4, r * 2, r * 1.6, 0.9, { color: i % 2 ? tint : '#335033', jitter: 0.15 });
        b.box(0, r * 0.9, -0.4, 0.05, 0.25, 0.5, { color: '#6c7c52' });
      }),
    );
    if (i === 0) seg.position.z = -0.05;
    parent.add(seg);
    pivots[`seg${i}`] = seg;
    parent = seg;
  }
  return { root, pivots, height: 1.0 };
}

/** A settlement caravan barge: flat hull, crates and water drums under an awning, a lantern on a pole. Forward is +Z. */
export function caravanBarge(): THREE.Group {
  const g = new THREE.Group();
  g.add(
    part((b) => {
      b.box(0, 0.05, 0, 2.4, 0.6, 5.2, { color: '#3e4a46', jitter: 0.12 });
      b.box(0, 0.38, 0, 2.2, 0.06, 5.0, { color: '#6a5a44' });
      b.box(0, 0.1, 2.85, 1.6, 0.5, 0.6, { color: '#3e4a46' });
      // Cargo: crates and blue water drums
      for (const [x, z] of [[-0.55, -0.9], [0.55, -0.9], [-0.55, 0.2], [0.55, 0.2]] as const) b.box(x, 0.75, z, 0.9, 0.7, 0.9, { color: '#7a6040', jitter: 0.2 });
      b.box(0, 1.45, -0.35, 0.8, 0.6, 0.8, { color: '#8a7050', jitter: 0.2 });
      for (const x of [-0.6, 0.6]) b.cylinder(x, 0.8, 1.45, 0.3, 0.3, 0.8, 8, '#2f5a8a');
      // Awning on four poles
      for (const [x, z] of [[-1, -1.6], [1, -1.6], [-1, 1.9], [1, 1.9]] as const) b.cylinder(x, 1.4, z, 0.04, 0.04, 2.0, 5, '#3a3a36');
      b.box(0, 2.42, 0.15, 2.3, 0.05, 3.8, { color: '#a08860', jitter: 0.1 });
      // Outboard and tiller at the stern
      b.box(0, 0.55, -2.75, 0.4, 0.45, 0.45, { color: '#2a2a2a' });
      b.box(0, 0.0, -2.85, 0.1, 0.8, 0.14, { color: '#222' });
      b.cylinder(0.9, 2.0, 2.4, 0.03, 0.03, 1.4, 5, '#333');
    }),
  );
  const lamp = new THREE.Mesh(new THREE.SphereGeometry(0.1, 6, 4), glow('#ffb850'));
  lamp.position.set(0.9, 2.75, 2.4);
  g.add(lamp);
  return g;
}
