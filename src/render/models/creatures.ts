/**
 * Phase 4 enemy models: sea creatures, Consortium machines and the mech.
 * Same idea as characters.ts – smooth sculpted parts on named pivots that
 * the enemy animator drives procedurally (see game/enemies.ts `animate`).
 * Models face +Z.
 */
import * as THREE from 'three';
import { mergeVertices } from 'three/examples/jsm/utils/BufferGeometryUtils.js';
import { glow } from './util';
import { humanoid, giveWeapon, quadFrame, rotor, HEAD_DROP, type CharModel } from './characters';
import { Kit, sculpt, mix, shade, lerp3, type Tone, type V3 } from './sculpt';
import { kelpSerpent } from './boat';

/** Deterministic pseudo-random sequence for scattering details. */
function rng(seed: number): () => number {
  let s = seed >>> 0 || 1;
  return () => {
    s = Math.imul(s ^ (s >>> 15), 0x2c1b3c6d) + 0x6d2b79f5;
    s ^= s + Math.imul(s ^ (s >>> 7), 61);
    return ((s ^ (s >>> 14)) >>> 0) / 4294967296;
  };
}

const KELP = ['#2e4a2c', '#3e5e34', '#24381f', '#4a5a2a', '#3a4a22', '#56603a'];

/** Kelp creeper: a hunched mass of kelp with two whip arms. Pivots: body, armL, armR, legL, legR. */
export function kelpCreeper(tint = '#2e4a2c'): CharModel {
  const root = new THREE.Group();
  const tone: Tone = { ao: 0.5, grime: 0.25, freq: 6, uv: 0.5 };
  const body = sculpt(
    0,
    0.7,
    0,
    (k) => {
      const r = rng(7);
      const F = k.on('skin');
      // A sodden heap of rotting kelp around a dark core.
      F.sphere(0, 0.1, -0.02, 0.48, shade(tint, 0.8), { scale: [1, 0.95, 0.8], jitter: 0.1 }, 12);
      F.sphere(0, 0.42, -0.06, 0.4, mix(tint, '#3a3a1e', 0.4), { scale: [1.15, 0.72, 0.85], jitter: 0.1 }, 10);
      for (let i = 0; i < 4; i++) {
        const a = -1.2 + i * 0.8;
        F.sphere(Math.sin(a) * 0.3, 0.05 + (i % 2) * 0.25, Math.cos(a) * 0.22, 0.22, KELP[(i + 2) % KELP.length]!, { scale: [0.8, 1.3, 0.6], rot: [0.2, a, 0.3], jitter: 0.2 }, 8);
      }
      // Head lump with a drooping maw.
      F.sphere(0, 0.46, 0.25, 0.19, shade(tint, 0.9), { scale: [1.15, 0.65, 0.95] }, 12);
      F.sphere(0, 0.37, 0.38, 0.07, '#140e0a', { scale: [1.4, 0.45, 0.6] }, 8);
      for (const x of [-0.09, 0.09]) F.sphere(x, 0.5, 0.39, 0.03, '#101a0c', {}, 8);
      // Kelp blades draped over everything, longest at the back.
      for (let i = 0; i < 44; i++) {
        const a = (i / 44) * Math.PI * 2 * 1.618 * 7 + r() * 0.4;
        const ring = i % 3;
        const y0 = 0.72 - ring * 0.22 + r() * 0.08;
        const rad0 = 0.25 + ring * 0.1 + r() * 0.05;
        const front = Math.cos(a) > 0.6 && ring === 0;
        const p0: V3 = [Math.sin(a) * rad0, y0, Math.cos(a) * rad0 * 0.8 - 0.03];
        const len = (front ? 0.18 : 0.45) + r() * 0.45 + (Math.cos(a) < 0 ? 0.25 : 0);
        const p1: V3 = [p0[0] * 1.7, y0 - len, p0[2] * (front ? 1.2 : 1.6)];
        k.blade('flesh', p0, p1, [0.04, 0.1, 0.12, 0.1, 0.06, 0.015], KELP[(i * 5) % KELP.length]!, a + Math.PI / 2 + (r() - 0.5) * 0.6, { jitter: 0.25 });
      }
      for (let i = 0; i < 7; i++) {
        const a = r() * Math.PI * 2;
        const p0: V3 = [Math.sin(a) * 0.38, 0.3 + r() * 0.3, Math.cos(a) * 0.3];
        k.chain('flesh', [p0, [p0[0] * 1.3, p0[1] - 0.3, p0[2] * 1.3], [p0[0] * 1.35, p0[1] - 0.65, p0[2] * 1.4]], 0.016, 0.008, '#4a5a2a', {}, 4);
        if (i % 2 === 0) k.on('flesh').sphere(p0[0] * 1.3, p0[1] - 0.3, p0[2] * 1.3, 0.035, '#6a5a28', {}, 8);
      }
      // Stalks with gas bladders on the back.
      for (let i = 0; i < 5; i++) {
        const x = -0.3 + i * 0.15;
        const tip: V3 = [x * 1.25, 1.0 + (i % 2) * 0.12, -0.24 - (i % 3) * 0.05];
        k.chain('flesh', [[x, 0.5, -0.2], [x * 1.1, 0.82 + (i % 3) * 0.06, -0.32], tip], 0.022, 0.01, '#4a5a30', {}, 4);
        k.on('flesh').sphere(...tip, 0.04, '#7a6a30', { scale: [1, 1.3, 1] }, 8);
        k.blade('flesh', tip, [tip[0] * 1.6, tip[1] - 0.25, tip[2] - 0.15], [0.03, 0.08, 0.06, 0.01], '#56603a', i);
      }
    },
    tone,
    `creeper|${tint}`,
  );
  root.add(body);
  for (const x of [-0.1, 0.1]) {
    const eye = new THREE.Mesh(new THREE.SphereGeometry(0.018, 8, 6), glow('#e8ff70'));
    eye.position.set(x * 0.9, 0.5, 0.415);
    body.add(eye);
  }
  const arm = (side: number) =>
    sculpt(
      side * 0.48,
      0.25,
      0.1,
      (k) => {
        const r = rng(side > 0 ? 11 : 13);
        const pts: V3[] = [
          [0, 0, 0],
          [side * 0.06, -0.22, 0.05],
          [side * 0.04, -0.45, 0.1],
          [side * -0.02, -0.66, 0.18],
          [side * -0.03, -0.84, 0.24],
          [side * 0.02, -0.98, 0.3],
        ];
        k.chain('skin', pts, 0.075, 0.03, (i) => KELP[(i + 1) % 3]!, { jitter: 0.1 }, 6);
        // Frond club with hooked thorns.
        k.on('skin').sphere(side * 0.02, -0.95, 0.28, 0.11, '#24381f', { scale: [1, 1.3, 1.1] }, 10);
        for (let i = 0; i < 6; i++) {
          const a = (i / 6) * Math.PI * 2;
          const base: V3 = [side * 0.02 + Math.cos(a) * 0.1, -0.95 + Math.sin(a) * 0.12, 0.28 + Math.sin(a * 2) * 0.05];
          k.cone('chitin', base, [base[0] + Math.cos(a) * 0.08, base[1] + Math.sin(a) * 0.08 - 0.03, base[2] + 0.04], 0.018, 0.002, '#c8c09a', {}, 5);
        }
        for (let i = 0; i < 8; i++) {
          const p = pts[1 + (i % 4)]!;
          k.blade('flesh', p, [p[0] + side * (0.05 + r() * 0.1), p[1] - 0.35 - r() * 0.2, p[2] - 0.05], [0.04, 0.07, 0.04, 0.01], KELP[i % KELP.length]!, r() * 3);
        }
      },
      tone,
      `creeper-arm|${side}`,
    );
  const leg = (side: number) =>
    sculpt(
      side * 0.22,
      0.4,
      0,
      (k) => {
        for (let i = 0; i < 3; i++) {
          const a = (i / 3) * Math.PI * 2 + side;
          const o: V3 = [Math.cos(a) * 0.05, 0, Math.sin(a) * 0.05];
          k.chain('skin', [o, [o[0] * -0.6, -0.2, o[2] * -0.6], [o[0] * 1.2, -0.38, o[2] * 1.2]], 0.07, 0.055, KELP[i]!, { jitter: 0.15 }, 6);
        }
        for (let i = 0; i < 4; i++) {
          const a = (i / 4) * Math.PI * 2 + 0.4;
          k.cone('skin', [0, -0.34, 0], [Math.cos(a) * 0.2, -0.4, Math.sin(a) * 0.2 + 0.03], 0.05, 0.012, '#2a3e26', {}, 6);
        }
      },
      tone,
      `creeper-leg|${side}`,
    );
  const armL = arm(-1),
    armR = arm(1),
    legL = leg(-1),
    legR = leg(1);
  body.add(armL, armR);
  root.add(legL, legR);
  return { root, pivots: { body, armL, armR, legL, legR }, height: 1.6 };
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
    const y = (i % 3) * 0.15 - 0.15;
    const k = new Kit();
    // Each eel swims head-first along −Z (the swarm spins that way), bent in an S.
    const bend = (t: number): V3 => [0.55 + Math.sin(t * Math.PI * 1.6 + i) * 0.05, y + Math.sin(t * 5 + i) * 0.01, -0.3 + t * 0.62];
    const pts = [0, 0.15, 0.3, 0.45, 0.6, 0.75, 0.88, 1].map(bend);
    k.chain('flesh', pts, 0.042, 0.008, (j) => (j < 2 ? '#3a4a50' : '#2a3a44'), {}, 6);
    k.on('flesh').sphere(...bend(0), 0.045, '#34444c', { scale: [0.9, 0.8, 1.4] }, 8);
    for (let j = 1; j < 6; j++) {
      const p = pts[j]!;
      k.blade('flesh', [p[0], p[1] + 0.025, p[2] - 0.04], [p[0], p[1] + 0.035, p[2] + 0.1], [0.03, 0.025, 0.0], '#34444a', Math.PI / 2);
    }
    k.into(eel, { ao: 0.2, grime: 0.1, belly: '#8a9a90', uv: 0.15 });
    const g = new THREE.Mesh(new THREE.SphereGeometry(0.014, 6, 4), glowMat);
    const h = bend(0);
    for (const s of [-1, 1]) {
      const e = g.clone();
      e.position.set(h[0] + s * 0.028, h[1] + 0.01, h[2] - 0.02);
      eel.add(e);
    }
    // Photophores along the flank and a lure at the tail.
    for (let j = 2; j < 7; j += 2) {
      const p = pts[j]!;
      const e = g.clone();
      e.scale.setScalar(0.6);
      e.position.set(p[0] + 0.035 - j * 0.004, p[1], p[2]);
      eel.add(e);
    }
    const tip = new THREE.Mesh(new THREE.SphereGeometry(0.022, 8, 6), glowMat);
    tip.position.set(...pts[7]!);
    eel.add(tip);
    eel.rotation.y = (i / 6) * Math.PI * 2;
    core.add(eel);
    pivots[`eel${i}`] = eel;
  }
  return { root, pivots, height: 0.8 };
}

let sacMat: THREE.MeshStandardMaterial | null = null;
/** Wet, half-translucent membrane; colour from vertex colours. */
function membrane(): THREE.MeshStandardMaterial {
  sacMat ??= new THREE.MeshStandardMaterial({ vertexColors: true, roughness: 0.22, metalness: 0, transparent: true, opacity: 0.82, emissive: '#2a3a08', emissiveIntensity: 0.7 });
  return sacMat;
}

const sacs = new Map<string, THREE.BufferGeometry>();
/** Swollen sac geometry: a lumpy ball with veins painted into the vertex colours. */
function sacGeometry(radius: number, tint: string): THREE.BufferGeometry {
  const key = `${radius}|${tint}`;
  const hit = sacs.get(key);
  if (hit) return hit;
  let g: THREE.BufferGeometry = new THREE.IcosahedronGeometry(radius, 8);
  g.deleteAttribute('normal');
  g.deleteAttribute('uv');
  g = mergeVertices(g);
  const pos = g.getAttribute('position');
  const col = new Float32Array(pos.count * 3);
  const base = new THREE.Color(tint),
    vein = new THREE.Color('#4a1a2a'),
    pale = new THREE.Color(tint).lerp(new THREE.Color('#f0f0c0'), 0.45),
    c = new THREE.Color();
  const v = new THREE.Vector3();
  for (let i = 0; i < pos.count; i++) {
    v.fromBufferAttribute(pos, i).normalize();
    // Lumps.
    const bump = 1 + Math.sin(v.x * 7 + v.y * 3) * Math.sin(v.z * 6 - v.y * 4) * 0.045 - Math.max(0, -v.y) * 0.08;
    pos.setXYZ(i, v.x * radius * bump, v.y * radius * bump * 0.95, v.z * radius * bump);
    // Branching veins: thin ridges of two warped sine fields.
    const w1 = Math.abs(Math.sin(v.x * 9 + Math.sin(v.y * 5) * 2.2 + v.z * 3));
    const w2 = Math.abs(Math.sin(v.z * 11 + Math.sin(v.x * 6) * 1.8 - v.y * 4));
    const veinK = Math.max(0, 1 - Math.min(w1, w2) * 9) * 0.85;
    c.copy(base).lerp(pale, 0.5 + v.y * 0.4);
    c.lerp(vein, veinK);
    col[i * 3] = c.r;
    col[i * 3 + 1] = c.g;
    col[i * 3 + 2] = c.b;
  }
  g.setAttribute('color', new THREE.BufferAttribute(col, 3));
  g.computeVertexNormals();
  sacs.set(key, g);
  return g;
}

/** Bloater: a swollen, pale, toxin-filled thing on stubby legs. Pivots: body, sac, legL, legR. */
export function bloater(tint = '#8a9a5a'): CharModel {
  const root = new THREE.Group();
  const skin = '#7a7a5c';
  const tone: Tone = { ao: 0.4, grime: 0.22, freq: 9, belly: '#9a9a80', uv: 0.3 };
  const body = sculpt(
    0,
    0.5,
    0,
    (k) => {
      const F = k.on('skin');
      F.sphere(0, 0.12, 0.04, 0.32, skin, { scale: [1, 1.05, 0.9], jitter: 0.08 }, 12);
      F.sphere(0, -0.05, 0.08, 0.28, shade(skin, 0.95), { scale: [1.1, 0.8, 0.95] }, 10);
      // Head sunk into the shoulders, jaw hanging.
      F.sphere(0, 0.42, 0.24, 0.14, shade(skin, 1.08), { scale: [1, 0.95, 1.05] }, 10);
      F.sphere(0, 0.34, 0.3, 0.11, shade(skin, 0.95), { scale: [1, 0.6, 1.05] }, 12);
      F.sphere(0, 0.36, 0.33, 0.08, '#1e0e0a', { scale: [1.1, 0.55, 0.8] }, 10);
      for (const x of [-0.055, 0.055]) {
        k.on('plastic').sphere(x, 0.46, 0.355, 0.022, '#c8c8a8', {}, 8);
        F.sphere(x, 0.475, 0.35, 0.026, shade(skin, 0.85), { scale: [1.2, 0.5, 1] }, 8);
      }
      for (let i = 0; i < 4; i++) k.cone('chitin', [-0.045 + i * 0.03, 0.385, 0.37], [-0.045 + i * 0.03, 0.35, 0.375], 0.008, 0.001, '#c8c0a0', {}, 4);
      // Drool strands.
      k.chain('flesh', [[0.02, 0.32, 0.36], [0.03, 0.2, 0.37], [0.025, 0.1, 0.36]], 0.008, 0.004, '#a8b080', {}, 5);
      // Withered arms.
      for (const side of [-1, 1]) {
        k.chain('skin', [[side * 0.27, 0.25, 0.08], [side * 0.34, 0.0, 0.14], [side * 0.3, -0.18, 0.22]], 0.065, 0.045, skin, {}, 10);
        F.sphere(side * 0.3, -0.22, 0.24, 0.06, shade(skin, 0.9), { scale: [0.8, 1, 1.1] }, 10);
      }
      // Growths and blisters.
      const r = rng(3);
      for (let i = 0; i < 5; i++) {
        const a = r() * Math.PI * 2,
          y = -0.15 + r() * 0.45;
        F.sphere(Math.sin(a) * 0.29, y, Math.cos(a) * 0.25 + 0.04, 0.04 + r() * 0.05, mix(skin, '#a09060', r()), { scale: [1, 0.6 + r(), 0.7] }, 8);
      }
    },
    tone,
    `bloater|${tint}`,
  );
  root.add(body);
  const sac = new THREE.Group();
  sac.position.set(0, 0.55, -0.15);
  const membraneMesh = new THREE.Mesh(sacGeometry(0.55, tint), membrane());
  membraneMesh.renderOrder = 2;
  membraneMesh.castShadow = true;
  sac.add(membraneMesh);
  // The toxin glowing through the membrane.
  const core = new THREE.Mesh(new THREE.SphereGeometry(0.4, 16, 10), glow(mix(tint, '#c8ff40', 0.5), 0.45));
  core.renderOrder = 1;
  sac.add(core);
  const pk = new Kit();
  const r = rng(5);
  const pustule = glow('#d8ff50');
  for (let i = 0; i < 11; i++) {
    const v = new THREE.Vector3(r() - 0.5, r() * 0.9 - 0.2, r() - 0.6).normalize();
    pk.on(pustule).sphere(v.x * 0.54, v.y * 0.52, v.z * 0.54, 0.025 + r() * 0.035, '#ffffff', {}, 6);
  }
  pk.into(sac);
  body.add(sac);
  const leg = (side: number) =>
    sculpt(
      side * 0.18,
      0.45,
      0,
      (k) => {
        k.chain('skin', [[0, 0, 0], [side * 0.03, -0.2, 0.03], [0, -0.38, 0.02]], 0.1, 0.085, skin, {}, 12);
        k.on('skin').sphere(0, -0.41, 0.07, 0.085, shade(skin, 0.9), { scale: [1, 0.5, 1.5] }, 12);
        for (const x of [-0.04, 0, 0.04]) k.on('chitin').sphere(x, -0.42, 0.18, 0.022, '#5a5040', { scale: [1, 0.7, 1.3] }, 6);
      },
      tone,
      `bloater-leg|${side}`,
    );
  const legL = leg(-1),
    legR = leg(1);
  root.add(legL, legR);
  return { root, pivots: { body, sac, legL, legR }, height: 1.7 };
}

/** Deepneck: armored long-necked bottom crawler. Pivots: body, neck, head, jaw, leg0..leg3. */
export function deepneck(tint = '#4a5658'): CharModel {
  const root = new THREE.Group();
  const plate = shade(tint, 1.18),
    dark = shade(tint, 0.7);
  const tone: Tone = { ao: 0.5, grime: 0.2, freq: 3, belly: '#8a8a78', uv: 0.6 };
  const body = sculpt(
    0,
    1.0,
    0,
    (k) => {
      const F = k.on('leather');
      const C = k.on('chitin');
      F.sphere(0, 0, -0.3, 1.0, tint, { scale: [0.95, 0.58, 1.35], jitter: 0.05 }, 24);
      F.sphere(0, -0.1, 0.55, 0.62, tint, { scale: [1.05, 0.75, 0.9] }, 18);
      // Overlapping dorsal plates with a spine ridge.
      for (let i = 0; i < 6; i++) {
        const z = 0.75 - i * 0.42,
          w = 0.95 - Math.abs(i - 2) * 0.1;
        C.sphere(0, 0.34 - Math.abs(i - 2) * 0.04, z, w * 0.75, i % 2 ? plate : shade(plate, 0.92), { scale: [1.1, 0.32, 0.55], rot: [0.25, 0, 0], jitter: 0.06 }, 16);
        k.cone('chitin', [0, 0.5 - Math.abs(i - 2) * 0.05, z], [0, 0.78 - Math.abs(i - 2) * 0.06, z - 0.18], 0.08, 0.005, '#c8c0a0', {}, 6);
        for (const side of [-1, 1]) C.sphere(side * w * 0.72, 0.12 - Math.abs(i - 2) * 0.03, z, w * 0.32, shade(plate, 0.85), { scale: [0.6, 0.5, 0.9], rot: [0.2, 0, side * 0.6] }, 10);
      }
      // Tail.
      const tail: V3[] = [
        [0, -0.05, -1.4],
        [0, -0.12, -1.95],
        [0, -0.2, -2.45],
        [0, -0.3, -2.9],
      ];
      k.chain('leather', tail, 0.42, 0.12, tint, {}, 14);
      for (const p of tail.slice(1)) k.cone('chitin', [p[0], p[1] + 0.25 - (p[2] + 1.4) * -0.06, p[2]], [p[0], p[1] + 0.45 + (p[2] + 1.4) * 0.05, p[2] - 0.15], 0.06, 0.004, '#b0a890', {}, 6);
      k.cone('chitin', tail[3]!, [0, -0.35, -3.3], 0.13, 0.01, dark, {}, 10);
      // Barnacles and hanging weed.
      const r = rng(17);
      for (let i = 0; i < 12; i++) {
        const a = r() * Math.PI - Math.PI / 2,
          z = -1.1 + r() * 1.6;
        const s = 0.6 + r() * 0.6;
        k.on('chitin').lathe(
          [
            [0.07 * s, 0],
            [0.06 * s, 0.05 * s],
            [0.03 * s, 0.07 * s],
            [0.015 * s, 0.05 * s],
          ],
          Math.sin(a) * 0.85,
          Math.cos(a) * 0.5 - 0.05,
          z,
          '#c0b8a0',
          { rot: [0, 0, -a * 0.8], jitter: 0.2 },
          8,
        );
      }
      for (let i = 0; i < 10; i++) {
        const side = i % 2 ? 1 : -1,
          z = -1.2 + (i / 10) * 2.0;
        k.blade('flesh', [side * 0.85, -0.05, z], [side * 0.95, -0.55 - r() * 0.3, z - 0.05], [0.08, 0.12, 0.07, 0.01], KELP[i % KELP.length]!, Math.PI / 2);
      }
    },
    tone,
    `deepneck|${tint}`,
  );
  root.add(body);
  // Neck from the shoulders out and up to the head joint at (0, 0.35, 1.3).
  const neck = sculpt(
    0,
    0.2,
    0.9,
    (k) => {
      const pts: V3[] = [
        [0, -0.05, -0.15],
        [0, 0.08, 0.35],
        [0, 0.22, 0.8],
        [0, 0.35, 1.3],
      ];
      k.chain('leather', pts, 0.36, 0.24, tint, {}, 16);
      for (let i = 0; i < 6; i++) {
        const p = lerp3(pts[0]!, pts[3]!, (i + 0.5) / 6);
        const w = 0.36 - i * 0.022;
        k.on('chitin').sphere(p[0], p[1] + w * 0.62, p[2], w * 0.85, i % 2 ? plate : shade(plate, 0.9), { scale: [1, 0.35, 0.6], rot: [0.35, 0, 0] }, 12);
        k.cone('chitin', [p[0], p[1] + w * 0.85, p[2]], [p[0], p[1] + w * 0.85 + 0.2, p[2] - 0.12], 0.05, 0.004, '#c8c0a0', {}, 6);
      }
      for (const p of pts.slice(1)) k.on('leather').torus(p[0], p[1] - 0.05, p[2], 0.25, 0.025, dark, { rot: [0.3, 0, 0], scale: [1, 1, 1] }, 16, Math.PI);
    },
    tone,
    `deepneck-neck|${tint}`,
  );
  body.add(neck);
  const head = sculpt(
    0,
    0.35,
    1.3,
    (k) => {
      const F = k.on('leather');
      F.sphere(0, 0.06, 0.25, 0.42, tint, { scale: [0.82, 0.55, 1.0] }, 20);
      F.sphere(0, 0.02, 0.62, 0.24, tint, { scale: [1.05, 0.62, 1.15] }, 16);
      // Brow ridges and horns sweeping back.
      for (const side of [-1, 1]) {
        k.on('chitin').sphere(side * 0.2, 0.2, 0.5, 0.14, plate, { scale: [0.75, 0.45, 1.5], rot: [0, side * 0.2, 0] }, 12);
        k.cone('chitin', [side * 0.22, 0.2, 0.2], [side * 0.3, 0.32, -0.12], 0.075, 0.045, '#5a5a50', {}, 8);
        k.cone('chitin', [side * 0.3, 0.32, -0.12], [side * 0.36, 0.5, -0.4], 0.045, 0.004, '#8a8270', {}, 8);
        k.on('flesh').sphere(side * 0.07, 0.12, 0.86, 0.025, '#121010', {}, 6);
      }
      k.on('chitin').sphere(0, 0.24, 0.2, 0.22, plate, { scale: [1, 0.35, 1.3] }, 14);
      // Upper fangs.
      for (let i = 0; i < 8; i++) {
        const a = -1.1 + (i / 7) * 2.2;
        const p: V3 = [Math.sin(a) * 0.23, -0.1, 0.55 + Math.cos(a) * 0.3];
        k.cone('chitin', p, [p[0] * 0.95, p[1] - 0.1 - (i % 2) * 0.05, p[2] + 0.01], 0.022, 0.002, '#e0d8c0', {}, 5);
      }
      // Mouth lining.
      k.on('flesh').sphere(0, -0.12, 0.45, 0.28, '#3a1414', { scale: [0.75, 0.3, 1.1] }, 12);
    },
    tone,
    `deepneck-head|${tint}`,
  );
  neck.add(head);
  const jaw = sculpt(
    0,
    -0.2,
    0,
    (k) => {
      k.on('leather').sphere(0, -0.06, 0.4, 0.34, shade(tint, 0.85), { scale: [0.72, 0.32, 1.25] }, 16);
      for (let i = 0; i < 8; i++) {
        const a = -1.1 + (i / 7) * 2.2;
        const p: V3 = [Math.sin(a) * 0.2, 0.0, 0.42 + Math.cos(a) * 0.3];
        k.cone('chitin', p, [p[0] * 0.95, p[1] + 0.09 + (i % 2) * 0.05, p[2]], 0.02, 0.002, '#e0d8c0', {}, 5);
      }
      k.on('flesh').sphere(0, 0.0, 0.42, 0.22, '#4a1818', { scale: [0.75, 0.2, 1.15] }, 10);
    },
    tone,
    `deepneck-jaw|${tint}`,
  );
  head.add(jaw);
  for (const x of [-0.22, 0.22]) {
    const eye = new THREE.Mesh(new THREE.SphereGeometry(0.05, 12, 8), glow('#ff9a40'));
    eye.position.set(x, 0.14, 0.62);
    eye.scale.set(1, 0.7, 1);
    head.add(eye);
  }
  const pivots: Record<string, THREE.Object3D> = { body, neck, head, jaw };
  let i = 0;
  for (const side of [-1, 1])
    for (const z of [0.4, -1.0]) {
      const p = sculpt(
        side * 0.9,
        -0.2,
        z,
        (k) => {
          const hip: V3 = [0, 0, 0],
            knee: V3 = [side * 0.42, 0.05, 0.08],
            ankle: V3 = [side * 0.55, -0.66, 0.12];
          k.on('leather').sphere(0, 0, 0, 0.24, tint, { scale: [1, 0.85, 1.1] }, 12);
          k.cone('leather', hip, knee, 0.21, 0.15, tint, {}, 12);
          k.on('chitin').sphere(...knee, 0.16, plate, { scale: [1, 0.85, 1] }, 12);
          k.cone('leather', knee, ankle, 0.14, 0.09, shade(tint, 0.9), {}, 12);
          k.on('leather').sphere(...ankle, 0.1, shade(tint, 0.85), {}, 10);
          k.on('leather').sphere(side * 0.56, -0.74, 0.2, 0.15, dark, { scale: [0.9, 0.38, 1.25] }, 12);
          for (let t = -1; t <= 1; t++) {
            k.limb('leather', [side * 0.56 + t * 0.07, -0.75, 0.24], [side * 0.56 + t * 0.12, -0.77, 0.38], 0.04, dark, {}, 6);
            k.cone('chitin', [side * 0.56 + t * 0.12, -0.77, 0.38], [side * 0.56 + t * 0.14, -0.8, 0.5], 0.035, 0.004, '#d0c8b0', {}, 6);
          }
        },
        tone,
        `deepneck-leg|${tint}|${side}`,
      );
      body.add(p);
      pivots[`leg${i++}`] = p;
    }
  return { root, pivots, height: 2.2 };
}

/** Leviathan: the kelp serpent, grown old and enormous. */
export function leviathan(): CharModel {
  return kelpSerpent('#2a3e34');
}

const ROTOR_BLUR = () => new THREE.MeshBasicMaterial({ color: '#202428', transparent: true, opacity: 0.3, depthWrite: false });

/** Kamikaze drone: a small red-striped quadcopter with a charge slung underneath. Same pivots as the scout drone. */
export function kamikazeDrone(): CharModel {
  const root = new THREE.Group();
  const body = sculpt(
    0,
    0,
    0,
    (k) => {
      k.on('paint').rbox(0, 0.0, 0, 0.4, 0.16, 0.42, 0.06, '#d8dcde', { jitter: 0.05 }, 3);
      k.on('paint').rbox(0, 0.085, 0, 0.42, 0.03, 0.09, 0.012, '#c83a2a', {}, 1);
      k.on('plastic').sphere(0, 0.0, 0.18, 0.07, '#1a1e22', { scale: [1.3, 0.7, 0.6] }, 12);
      // The charge, taped on.
      k.on('metal').tube(0, -0.18, 0, 0.11, 0.11, 0.2, '#4a4a40', {}, 16);
      for (const y of [-0.24, -0.12]) k.on('paint').tube(0, y, 0, 0.113, 0.113, 0.03, '#c8a030', {}, 16);
      k.on('cloth').tube(0, -0.18, 0, 0.115, 0.115, 0.05, '#6a6a5a', { rot: [0, 0, 0.1] }, 16);
      k.limb('rubber', [0.05, -0.08, 0.1], [0.08, -0.16, 0.115], 0.008, '#c83a2a', {}, 4);
      k.limb('rubber', [-0.05, -0.08, 0.1], [-0.08, -0.2, 0.115], 0.008, '#2a6ac8', {}, 4);
      for (const [x, z] of [
        [0.35, 0.35],
        [-0.35, 0.35],
        [0.35, -0.35],
        [-0.35, -0.35],
      ] as const) {
        k.on('paint').rbox(x / 2, 0, z / 2, 0.06, 0.035, Math.hypot(x, z), 0.015, '#9aa0a4', { rot: [0, Math.atan2(x, z), 0] }, 1);
        k.on('metal').tube(x, 0.0, z, 0.045, 0.04, 0.08, '#3a3e42', {}, 10);
        k.on('paint').torus(x, 0.04, z, 0.17, 0.014, '#c8ced2', { rot: [Math.PI / 2, 0, 0], scale: [1, 1, 1.4] }, 20);
      }
    },
    { ao: 0.35, grime: 0.15, freq: 8, uv: 1 },
    'kamikaze',
  );
  root.add(body);
  const eye = new THREE.Mesh(new THREE.SphereGeometry(0.035, 10, 8), glow('#40f0ff'));
  eye.position.set(0, 0, 0.215);
  body.add(eye);
  const stripe = new THREE.Mesh(new THREE.SphereGeometry(0.035, 10, 8), glow('#ff3020'));
  stripe.position.set(0, -0.3, 0);
  body.add(stripe);
  const rotorMat = ROTOR_BLUR();
  const pivots: Record<string, THREE.Object3D> = { body, eye, stripe };
  [
    [0.35, 0.35],
    [-0.35, 0.35],
    [0.35, -0.35],
    [-0.35, -0.35],
  ].forEach(([x, z], i) => {
    const r = rotor(0.155, rotorMat);
    r.position.set(x!, 0.05, z!);
    body.add(r);
    pivots[`rotor${i}`] = r;
  });
  return { root, pivots, height: 0.5 };
}

const HARD: Tone = { ao: 0.35, grime: 0.12, freq: 4, uv: 1.6 };

/** Sentry turret: tripod, swivelling head with twin barrels. Pivots: head, eye, muzzle. */
export function sentryTurret(): CharModel {
  const root = new THREE.Group();
  const k = new Kit();
  for (let i = 0; i < 3; i++) {
    const a = (i / 3) * Math.PI * 2;
    const foot: V3 = [Math.sin(a) * 0.55, 0.03, Math.cos(a) * 0.55];
    const knee: V3 = [Math.sin(a) * 0.38, 0.38, Math.cos(a) * 0.38];
    k.limb('metal', [Math.sin(a) * 0.12, 0.68, Math.cos(a) * 0.12], knee, 0.035, '#5a6064', {}, 8);
    k.limb('metal', knee, foot, 0.03, '#4a5054', {}, 8);
    k.on('metal').sphere(...knee, 0.045, '#3a3e42', {}, 8);
    k.on('rubber').tube(foot[0], 0.02, foot[2], 0.07, 0.06, 0.04, '#1e1e1e', {}, 12);
  }
  k.on('metal').tube(0, 0.5, 0, 0.06, 0.05, 0.5, '#5a6064', {}, 12);
  k.on('paint').tube(0, 0.78, 0, 0.26, 0.22, 0.18, '#c8ced2', {}, 24);
  k.on('paint').tube(0, 0.86, 0, 0.225, 0.225, 0.03, '#c83a2a', {}, 24);
  k.on('metal').tube(0, 0.9, 0, 0.16, 0.16, 0.06, '#3a3e42', {}, 20);
  k.chain('rubber', [[0.15, 0.7, -0.15], [0.3, 0.4, -0.3], [0.45, 0.05, -0.2]], 0.015, 0.015, '#1a1a1a', {}, 5);
  root.add(k.into(new THREE.Group(), HARD));
  const head = sculpt(
    0,
    0.95,
    0,
    (h) => {
      h.on('paint').rbox(0, 0.06, -0.02, 0.55, 0.34, 0.56, 0.1, '#e2e6e8', { jitter: 0.03 }, 3);
      h.on('paint').rbox(0, 0.06, 0.24, 0.48, 0.26, 0.1, 0.06, '#d0d6da', { rot: [-0.3, 0, 0] }, 2);
      h.on('paint').rbox(0, 0.24, -0.05, 0.4, 0.04, 0.4, 0.015, '#c83a2a', {}, 1);
      // Sensor housing around the eye.
      h.on('metal').tube(0, 0.14, 0.28, 0.05, 0.05, 0.05, '#2a2e32', { rot: [Math.PI / 2, 0, 0] }, 14);
      for (const x of [-0.1, 0.1]) {
        h.on('metal').tube(x, 0.0, 0.33, 0.06, 0.06, 0.14, '#3a3e42', { rot: [Math.PI / 2, 0, 0] }, 14);
        h.on('metal').tube(x, 0.0, 0.5, 0.032, 0.032, 0.42, '#2a2e32', { rot: [Math.PI / 2, 0, 0] }, 12);
        h.on('metal').tube(x, 0.0, 0.69, 0.045, 0.045, 0.07, '#1e2022', { rot: [Math.PI / 2, 0, 0] }, 12);
      }
      h.on('paint').rbox(0.33, -0.02, -0.05, 0.1, 0.2, 0.28, 0.03, '#5a6a4a', {}, 1);
      for (const s of [-1, 1]) h.on('metal').sphere(s * 0.27, 0.06, 0.15, 0.012, '#8a9094', {}, 6);
    },
    HARD,
    'turret-head',
  );
  root.add(head);
  const eye = new THREE.Mesh(new THREE.SphereGeometry(0.038, 12, 8), glow('#40f0ff'));
  eye.position.set(0, 0.14, 0.3);
  head.add(eye);
  const muzzle = new THREE.Object3D();
  muzzle.position.set(0, 0.02, 0.72);
  head.add(muzzle);
  return { root, pivots: { head, eye, muzzle }, height: 1.5 };
}

/** Water robot: a torpedo-shaped Consortium maintenance unit with a stinger. Pivots: body, prop, eye, muzzle. */
export function waterRobot(): CharModel {
  const root = new THREE.Group();
  const body = sculpt(
    0,
    0.4,
    0,
    (k) => {
      k.on('paint').lathe(
        [
          [0, 0],
          [0.14, 0.03],
          [0.24, 0.16],
          [0.29, 0.4],
          [0.3, 0.8],
          [0.28, 1.1],
          [0.22, 1.3],
          [0.12, 1.4],
          [0, 1.43],
        ],
        0,
        0,
        -0.72,
        '#e0e4e6',
        { rot: [Math.PI / 2, 0, 0], scale: [1.05, 1, 0.85], jitter: 0.03 },
        24,
      );
      k.on('paint').tube(0, 0, 0.18, 0.3, 0.3, 0.05, '#c83a2a', { rot: [Math.PI / 2, 0, 0], scale: [1.06, 1, 0.86] }, 24);
      k.on('metal').torus(0, 0, -0.35, 0.29, 0.01, '#3a3e42', { scale: [1.04, 0.86, 1] }, 24);
      // Fin, thruster pods and stinger.
      k.blade('paint', [0, 0.22, 0.2], [0, 0.45, -0.25], [0.5, 0.42, 0.25, 0.08], '#c8ced2', Math.PI / 2);
      for (const s of [-1, 1]) {
        k.on('paint').capsule(s * 0.36, -0.02, 0.05, 0.07, 0.5, '#9aa2a8', { rot: [Math.PI / 2, 0, 0] }, 12);
        k.on('metal').tube(s * 0.36, -0.02, -0.28, 0.06, 0.07, 0.08, '#2a2e32', { rot: [Math.PI / 2, 0, 0] }, 12);
        k.on('paint').rbox(s * 0.29, -0.02, 0.05, 0.12, 0.05, 0.3, 0.02, '#b8c0c4', {}, 1);
      }
      k.cone('metal', [0, -0.18, 0.5], [0, -0.2, 0.95], 0.05, 0.008, '#2a2e32', {}, 10);
      k.limb('metal', [0, -0.16, 0.3], [0, -0.19, 0.55], 0.04, '#5a6064', {}, 8);
      k.on('plastic').sphere(0, 0.07, 0.6, 0.12, '#1a2228', { scale: [1.4, 0.6, 0.7] }, 14);
      k.on('metal').torus(0, 0, -0.75, 0.2, 0.025, '#5a6064', {}, 20);
    },
    HARD,
    'water-robot',
  );
  root.add(body);
  const eye = new THREE.Mesh(new THREE.SphereGeometry(0.07, 14, 8), glow('#40f0ff'));
  eye.scale.set(2, 0.45, 0.6);
  eye.position.set(0, 0.07, 0.655);
  body.add(eye);
  const prop = new THREE.Group();
  const pk = new Kit();
  for (let i = 0; i < 3; i++) {
    const a = (i / 3) * Math.PI * 2;
    pk.blade('metal', [0, 0, 0], [Math.cos(a) * 0.18, Math.sin(a) * 0.18, 0], [0.06, 0.09, 0.07, 0.03], '#3a3e42', 0.5);
  }
  pk.on('metal').sphere(0, 0, -0.02, 0.045, '#2a2e32', { scale: [1, 1, 1.4] }, 10);
  pk.into(prop, HARD);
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
  const white = '#e6eaec',
    grey = '#9aa2a8',
    dark = '#3a3e42',
    red = '#c83a2a';
  const torso = sculpt(
    0,
    2.5,
    0,
    (k) => {
      const P = k.on('paint');
      P.rbox(0, 0.4, -0.05, 2.0, 1.15, 1.5, 0.28, white, { jitter: 0.03 }, 3);
      // Angled chest armour.
      for (const s of [-1, 1]) P.rbox(s * 0.5, 0.55, 0.68, 0.95, 0.75, 0.25, 0.1, shade(white, 0.96), { rot: [-0.15, s * 0.28, 0] }, 2);
      P.rbox(0, 1.1, -0.15, 1.4, 0.32, 1.2, 0.12, '#d0d6da', {}, 2);
      P.rbox(0, 1.29, -0.15, 0.9, 0.06, 0.8, 0.03, red, {}, 1);
      // Visor slot.
      k.on('plastic').rbox(0, 0.42, 0.8, 1.15, 0.38, 0.14, 0.08, '#141a20', {}, 2);
      // Hips and waist.
      k.on('metal').rbox(0, -0.25, 0, 1.25, 0.36, 1.1, 0.1, grey, {}, 2);
      k.on('metal').tube(0, -0.05, 0, 0.45, 0.45, 0.25, dark, {}, 24);
      for (const s of [-1, 1]) {
        k.on('metal').tube(s * 1.0, 0.4, 0, 0.3, 0.3, 0.3, dark, { rot: [0, 0, Math.PI / 2] }, 20);
        P.rbox(s * 1.02, 0.95, 0, 0.5, 0.18, 0.9, 0.06, white, { rot: [0, 0, -s * 0.3] }, 2);
        P.rbox(s * 0.9, 0.1, 0.62, 0.08, 0.5, 0.05, 0.02, red, {}, 1);
      }
      // Reactor on the back with exhausts and cables.
      k.on('metal').tube(0, 0.85, -0.88, 0.38, 0.38, 1.0, '#b8c0c4', { rot: [0, 0, Math.PI / 2] }, 24);
      for (const x of [-0.35, 0, 0.35]) k.on('metal').torus(x, 0.85, -0.88, 0.39, 0.03, dark, { rot: [0, Math.PI / 2, 0] }, 20);
      for (const s of [-1, 1]) {
        k.cone('metal', [s * 0.35, 1.1, -1.05], [s * 0.4, 1.6, -1.15], 0.09, 0.11, '#4a4e52', {}, 12, true);
        k.chain('rubber', [[s * 0.45, 0.7, -1.1], [s * 0.85, 0.5, -0.85], [s * 1.05, 0.45, -0.3]], 0.04, 0.04, '#1a1a1a', {}, 6);
      }
      for (let i = 0; i < 10; i++) k.on('metal').sphere(-0.85 + i * 0.19, 0.95, 0.68, 0.025, '#8a9094', {}, 6);
    },
    HARD,
    'mech-torso',
  );
  body.add(torso);
  const vents = new Kit();
  const ventGlow = glow('#ff6030');
  for (const x of [-0.3, 0, 0.3]) vents.on(ventGlow).rbox(x, 0.85, -1.27, 0.12, 0.5, 0.02, 0.01, '#ffffff', {}, 1);
  vents.into(torso);
  const eye = new THREE.Mesh(new THREE.CapsuleGeometry(0.05, 0.9, 4, 10), glow('#ff3020'));
  eye.rotation.z = Math.PI / 2;
  eye.position.set(0, 0.45, 0.86);
  torso.add(eye);
  const gun = (side: number) =>
    sculpt(
      side * 1.25,
      0.4,
      0,
      (k) => {
        k.on('paint').rbox(0, 0, 0, 0.5, 0.6, 0.65, 0.1, '#c8ced2', {}, 2);
        k.on('metal').tube(0, -0.1, 0.4, 0.22, 0.2, 0.2, dark, { rot: [Math.PI / 2, 0, 0] }, 18);
        for (let i = 0; i < 6; i++) {
          const a = (i / 6) * Math.PI * 2;
          k.on('metal').tube(Math.cos(a) * 0.1, -0.1 + Math.sin(a) * 0.1, 0.9, 0.04, 0.04, 1.0, '#2a2c2e', { rot: [Math.PI / 2, 0, 0] }, 8);
        }
        k.on('metal').tube(0, -0.1, 0.9, 0.06, 0.06, 1.0, '#4a4e52', { rot: [Math.PI / 2, 0, 0] }, 10);
        for (const z of [0.7, 1.1]) k.on('metal').tube(0, -0.1, z, 0.17, 0.17, 0.06, grey, { rot: [Math.PI / 2, 0, 0] }, 18);
        k.on('paint').tube(0, -0.1, 1.45, 0.18, 0.16, 0.14, red, { rot: [Math.PI / 2, 0, 0] }, 18, true);
        k.on('metal').tube(side * 0.33, -0.15, 0.05, 0.22, 0.22, 0.18, '#5a6064', { rot: [0, 0, Math.PI / 2] }, 18);
        k.chain('rubber', [[side * 0.3, -0.05, 0.15], [side * 0.15, -0.25, 0.35], [0, -0.2, 0.5]], 0.035, 0.035, '#1a1a1a', {}, 6);
      },
      HARD,
      `mech-gun|${side}`,
    );
  const gunL = gun(-1),
    gunR = gun(1);
  torso.add(gunL, gunR);
  const pod = sculpt(
    0.7,
    1.35,
    -0.2,
    (k) => {
      k.on('paint').rbox(0, 0, 0, 0.6, 0.45, 0.8, 0.08, '#d0d6da', {}, 2);
      k.on('paint').rbox(0, 0.24, -0.05, 0.5, 0.04, 0.6, 0.02, red, {}, 1);
      for (const x of [-0.15, 0.15])
        for (const y of [-0.1, 0.1]) {
          k.on('metal').tube(x, y, 0.38, 0.075, 0.075, 0.06, '#2a2c2e', { rot: [Math.PI / 2, 0, 0] }, 14);
          k.on('plastic').sphere(x, y, 0.39, 0.055, '#0e0e10', { scale: [1, 1, 0.3] }, 10);
        }
    },
    HARD,
    'mech-pod',
  );
  torso.add(pod);
  const muzzle = new THREE.Object3D();
  muzzle.position.set(0, -0.1, 1.55);
  gunR.add(muzzle);
  const podMuzzle = new THREE.Object3D();
  podMuzzle.position.set(0, 0, 0.5);
  pod.add(podMuzzle);
  const leg = (side: number) =>
    sculpt(
      side * 0.7,
      2.2,
      0,
      (k) => {
        k.on('metal').tube(0, 0, 0, 0.26, 0.26, 0.5, dark, { rot: [0, 0, Math.PI / 2] }, 18);
        k.on('paint').rbox(0, -0.58, 0.1, 0.46, 1.0, 0.56, 0.12, '#c8ced2', { jitter: 0.03 }, 2);
        k.on('paint').rbox(side * 0.25, -0.55, 0.1, 0.06, 0.7, 0.45, 0.03, white, {}, 1);
        k.on('metal').tube(0, -1.15, 0.12, 0.22, 0.22, 0.5, dark, { rot: [0, 0, Math.PI / 2] }, 18);
        k.on('paint').rbox(0, -1.13, 0.36, 0.36, 0.32, 0.12, 0.05, white, { rot: [0.2, 0, 0] }, 2);
        k.on('paint').rbox(0, -1.6, -0.05, 0.4, 0.8, 0.44, 0.1, grey, {}, 2);
        k.limb('metal', [0, -1.25, -0.26], [0, -1.95, -0.2], 0.06, '#c0c6ca', {}, 10);
        k.limb('metal', [0, -1.3, -0.26], [0, -1.6, -0.24], 0.085, '#5a6064', {}, 10);
        k.on('metal').sphere(0, -2.0, 0, 0.18, dark, {}, 14);
        k.on('metal').rbox(0, -2.1, 0.15, 0.7, 0.2, 1.0, 0.06, '#5a6064', {}, 2);
        for (const x of [-0.22, 0, 0.22]) k.on('metal').rbox(x, -2.13, 0.72, 0.18, 0.14, 0.3, 0.05, '#4a4e52', { rot: [0.25, 0, 0] }, 1);
        k.on('metal').rbox(0, -2.12, -0.42, 0.3, 0.14, 0.25, 0.05, '#4a4e52', { rot: [-0.25, 0, 0] }, 1);
        k.on('paint').rbox(0, -1.6, 0.18, 0.3, 0.1, 0.02, 0.01, red, {}, 1);
      },
      HARD,
      `mech-leg|${side}`,
    );
  const legL = leg(-1),
    legR = leg(1);
  body.add(legL, legR);
  return { root, pivots: { body, torso, gunL, gunR, pod, legL, legR, eye, muzzle, pod_muzzle: podMuzzle }, height: 4.2 };
}

/** Humanoid enemy dressed per faction, with a gun in the right hand (muzzle pivot). */
export function armedHuman(outfit: string, opts: { variant?: number; mask?: boolean; height?: number; weapon?: 'rifle' | 'shotgun' | 'club' | 'none'; helmet?: string; pack?: string } = {}): CharModel {
  const v = opts.variant ?? 0;
  const m = humanoid({ outfit, skin: v % 5, hair: v % 3, hairColor: (v * 3) % 6, mask: opts.mask, height: opts.height });
  const P = m.pivots;
  const wep = opts.weapon ?? 'rifle';
  if (wep !== 'none') giveWeapon(m, wep);
  if (opts.helmet) {
    const col = opts.helmet;
    const g = sculpt(
      0,
      HEAD_DROP,
      0,
      (k) => {
        k.cap('paint', 0, 0.212, -0.012, 0.124, 1.72, col, { rot: [-0.22, 0, 0], scale: [0.95, 0.95, 1.06], jitter: 0.05 }, 16);
        k.on('paint').torus(0, 0.17, -0.03, 0.118, 0.012, shade(col, 0.8), { rot: [Math.PI / 2 + 0.22, 0, 0], scale: [0.95, 1.08, 1] }, 16);
        k.on('paint').rbox(0, 0.272, 0.105, 0.16, 0.03, 0.05, 0.012, shade(col, 0.9), { rot: [-0.5, 0, 0] }, 1);
        for (const s of [-1, 1]) {
          k.on('metal').sphere(s * 0.112, 0.2, 0.0, 0.016, '#6a6e70', {}, 8);
          k.limb('leather', [s * 0.1, 0.18, 0.02], [s * 0.07, 0.08, 0.05], 0.007, '#2a2622', {}, 5);
        }
        if (opts.mask) k.cap('plastic', 0, 0.165, 0.0, 0.135, 0.95, '#141c22', { rot: [1.5, 0, 0], scale: [1, 1, 0.95] }, 14);
      },
      { ao: 0.3, grime: 0.12, freq: 14, uv: 0.2 },
      `helmet|${col}|${!!opts.mask}`,
    );
    P.head!.add(g);
  }
  if (opts.pack) {
    const col = opts.pack;
    P.torso!.add(
      sculpt(
        0,
        0,
        0,
        (k) => {
          k.on('cloth').rbox(0, 0.32, -0.2, 0.32, 0.38, 0.15, 0.05, col, { jitter: 0.08 }, 1);
          k.on('cloth').rbox(0, 0.42, -0.27, 0.3, 0.14, 0.04, 0.02, shade(col, 0.85), { rot: [0.2, 0, 0] }, 1);
          k.on('cloth').capsule(0, 0.55, -0.2, 0.06, 0.26, '#5a5446', { rot: [0, 0, Math.PI / 2] }, 10);
          k.on('metal').tube(0.19, 0.25, -0.2, 0.04, 0.04, 0.2, '#4a5a4a', {}, 10);
          for (const s of [-1, 1]) k.chain('leather', [[s * 0.1, 0.5, -0.13], [s * 0.11, 0.585, 0], [s * 0.1, 0.45, 0.13]], 0.014, 0.014, '#2a2420', {}, 5);
        },
        { ao: 0.4, grime: 0.2, freq: 12, uv: 0.22 },
        `pack|${col}`,
      ),
    );
  }
  return m;
}

/** ORCA-7: a Consortium scout drone repainted in salvage orange, with a stubby arc emitter. */
export function orcaDrone(): CharModel {
  const root = new THREE.Group();
  const body = sculpt(
    0,
    0,
    0,
    (k) => {
      quadFrame(k, '#d8823a', '#e8e2d4');
      k.cone('metal', [0, -0.18, 0.05], [0, -0.3, 0.3], 0.05, 0.03, '#3a3e42', {}, 10);
      for (let i = 0; i < 3; i++) k.on('metal').torus(0, -0.2 - i * 0.04, 0.1 + i * 0.08, 0.045, 0.01, '#b08840', { rot: [Math.PI / 2 - 0.5, 0, 0] }, 10);
      k.on('paint').rbox(0.2, 0.17, -0.1, 0.12, 0.02, 0.2, 0.008, '#2a4a7a', { rot: [0.25, 0, -0.2] }, 1);
      k.on('cloth').rbox(-0.18, 0.16, 0.12, 0.14, 0.015, 0.06, 0.005, '#8a8070', { rot: [0.2, 0.6, 0.2] }, 1);
    },
    { ao: 0.35, grime: 0.22, freq: 7, uv: 1 },
    'orca',
  );
  root.add(body);
  const eye = new THREE.Mesh(new THREE.SphereGeometry(0.05, 12, 8), glow('#ffb040'));
  eye.position.set(0, -0.14, 0.355);
  body.add(eye);
  const rotorMat = ROTOR_BLUR();
  const pivots: Record<string, THREE.Object3D> = { body, eye };
  [
    [0.5, 0.5],
    [-0.5, 0.5],
    [0.5, -0.5],
    [-0.5, -0.5],
  ].forEach(([x, z], i) => {
    const r = rotor(0.23, rotorMat);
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
