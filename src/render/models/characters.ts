/**
 * Procedural characters: humanoids (NPCs, raiders), mud crabs and drones.
 * Every model exposes named pivots so simple procedural animation (walk
 * cycles, claw snaps, rotor spin) can drive them without skeletons.
 * Bodies are sculpted from smooth primitives (see sculpt.ts); models face +Z.
 */
import * as THREE from 'three';
import { glow } from './util';
import { Kit, sculpt, mix, mid, shade, latheGeo, type Tone, type V3 } from './sculpt';
import type { ModelSurface } from '../materials';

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

/** How each outfit is cut: materials, coat length, sleeves, straps and kit. */
interface Style {
  top: ModelSurface;
  bottom: ModelSurface;
  /** Coat tails below the hips (m). */
  coat?: number;
  rolled?: boolean;
  gloves?: boolean;
  collar?: 'turn' | 'high';
  hood?: 'down' | 'up';
  strap?: 'sash' | 'harness' | 'bandolier';
  bag?: boolean;
  scarf?: boolean;
  plate?: string;
  pads?: boolean;
  tallBoots?: boolean;
  goggles?: boolean;
  pockets?: boolean;
  canisters?: boolean;
  epaulettes?: boolean;
  apron?: boolean;
  boots?: string;
}
const STYLE: Record<string, Style> = {
  diver: { top: 'rubber', bottom: 'rubber', collar: 'high', strap: 'harness', gloves: true, goggles: true, tallBoots: true, pockets: true, boots: '#1a1e20' },
  flottan: { top: 'cloth', bottom: 'cloth', coat: 0.24, collar: 'turn', scarf: true },
  fisher: { top: 'plastic', bottom: 'cloth', coat: 0.16, hood: 'down', tallBoots: true, boots: '#2e3530' },
  farmer: { top: 'cloth', bottom: 'cloth', rolled: true, strap: 'sash', bag: true, collar: 'turn', boots: '#3a2e24' },
  raider: { top: 'leather', bottom: 'cloth', gloves: true, strap: 'bandolier', pads: true, pockets: true, collar: 'turn' },
  player: { top: 'cloth', bottom: 'cloth', collar: 'high', gloves: true, pockets: true, strap: 'harness' },
  brute: { top: 'leather', bottom: 'cloth', rolled: true, gloves: true, plate: '#6a6a64', pads: true },
  bomber: { top: 'cloth', bottom: 'cloth', strap: 'bandolier', canisters: true, gloves: true, pockets: true },
  captain: { top: 'cloth', bottom: 'cloth', coat: 0.46, collar: 'high', epaulettes: true, gloves: true, tallBoots: true, boots: '#141416' },
  tidewatch: { top: 'cloth', bottom: 'cloth', plate: '#56646e', collar: 'high', pads: true, pockets: true, gloves: true },
  consortium: { top: 'plastic', bottom: 'cloth', plate: '#eef0f0', collar: 'high', gloves: true, pads: true, boots: '#3a3e42' },
  deepchild: { top: 'cloth', bottom: 'cloth', coat: 0.52, hood: 'up', strap: 'sash' },
  rost: { top: 'cloth', bottom: 'cloth', rolled: true, apron: true, pockets: true, collar: 'turn' },
  broker: { top: 'cloth', bottom: 'cloth', coat: 0.44, collar: 'turn', scarf: true, boots: '#1a1614' },
  medic: { top: 'cloth', bottom: 'cloth', coat: 0.3, collar: 'turn', bag: true, strap: 'sash' },
};

export interface HumanOpts {
  skin?: number;
  hair?: number;
  hairColor?: number;
  outfit?: string;
  height?: number;
  mask?: boolean;
  /** Build: 'f' narrower shoulders and waist, wider hips. */
  body?: string;
  /** 0 clean-shaven, 1 stubble and moustache, 2 full beard. Derived from the other options when left out. */
  beard?: number;
}

/** Everything the part builders share. */
interface Ctx {
  skin: string;
  hair: string;
  hairStyle: number;
  fit: { top: string; bottom: string; acc: string };
  st: Style;
  fem: boolean;
  beard: number;
  mask: boolean;
  seed: number;
}

/** The head is modelled a little below its pivot (the neck joint). */
export const HEAD_DROP = -0.025;
const TONE_CLOTH: Tone = { ao: 0.38, grime: 0.16, freq: 11, uv: 0.22 };
const TONE_HEAD: Tone = { ao: 0.22, grime: 0.05, freq: 24, uv: 0.16 };
/** Elliptic cross-section of the torso (x, z) relative to the lathe radius. */
const TX = 1.12,
  TZ = 0.72;

const PELVIS: [number, number][] = [
  [0, -0.125],
  [0.1, -0.118],
  [0.152, -0.078],
  [0.17, -0.01],
  [0.168, 0.08],
  [0.155, 0.16],
  [0.1, 0.2],
  [0, 0.21],
];
const JACKET_M: [number, number][] = [
  [0.177, -0.03],
  [0.181, 0.03],
  [0.168, 0.13],
  [0.16, 0.21],
  [0.172, 0.31],
  [0.185, 0.4],
  [0.18, 0.47],
  [0.155, 0.53],
  [0.105, 0.575],
  [0.064, 0.6],
  [0.052, 0.612],
];
const JACKET_F: [number, number][] = [
  [0.18, -0.03],
  [0.182, 0.03],
  [0.16, 0.13],
  [0.146, 0.21],
  [0.16, 0.31],
  [0.17, 0.4],
  [0.165, 0.47],
  [0.143, 0.53],
  [0.1, 0.572],
  [0.06, 0.6],
  [0.05, 0.612],
];

function radiusAt(profile: [number, number][], y: number): number {
  for (let i = 0; i < profile.length - 1; i++) {
    const [r0, y0] = profile[i]!,
      [r1, y1] = profile[i + 1]!;
    if (y >= y0 && y <= y1) return r0 + ((r1 - r0) * (y - y0)) / (y1 - y0);
  }
  return profile[y < profile[0]![1] ? 0 : profile.length - 1]![0];
}

/** Point on the torso surface at height y and angle a from the front (+Z), pushed out by `out`; with the facing yaw. */
function onTorso(profile: [number, number][], y: number, a: number, out = 0): [number, number, number] {
  const r = radiusAt(profile, y);
  const ax = r * TX,
    az = r * TZ;
  const x = Math.sin(a) * ax,
    z = Math.cos(a) * az;
  // Surface normal of the ellipse.
  const nx = x / (ax * ax),
    nz = z / (az * az);
  const l = Math.hypot(nx, nz) || 1;
  return [x + (nx / l) * out, z + (nz / l) * out, Math.atan2(nx, nz)];
}

function hashOpts(o: HumanOpts): number {
  let h = 2166136261;
  for (const c of `${o.skin}|${o.hair}|${o.hairColor}|${o.outfit}|${o.height}|${o.body}`) h = Math.imul(h ^ c.charCodeAt(0), 16777619);
  return h >>> 0;
}

function torsoParts(k: Kit, c: Ctx): void {
  const { fit, st, fem } = c;
  const J = fem ? JACKET_F : JACKET_M;
  const top = st.top;
  const topCol = fit.top;
  // Hips and trousers, then the jacket over them.
  k.on(st.bottom).lathe(PELVIS, 0, 0, 0, fit.bottom, { scale: [TX * (fem ? 1.05 : 1), 1, TZ * (fem ? 1.04 : 1)] }, 14);
  k.on(top).lathe(J, 0, 0, 0, topCol, { scale: [TX, 1, TZ] }, 18);
  // Chest and shoulder line.
  if (fem) {
    k.on(top).sphere(0, 0.37, 0.025, 0.15, topCol, { scale: [1.1, 0.72, 0.62] }, 14);
    for (const x of [-0.066, 0.066]) k.on(top).sphere(x, 0.355, 0.072, 0.066, topCol, { scale: [1, 0.92, 0.85] }, 12);
  } else k.on(top).sphere(0, 0.37, 0.031, 0.16, topCol, { scale: [1.12, 0.75, 0.65] }, 12);
  k.on(top).sphere(0, 0.42, -0.03, 0.15, topCol, { scale: [fem ? 1.12 : 1.22, 0.75, 0.62] }, 10);
  k.limb(top, [-0.17, 0.53, -0.01], [0.17, 0.53, -0.01], fem ? 0.05 : 0.056, topCol, {}, 10);
  for (const side of [-1, 1]) k.on(top).sphere(side * 0.19, 0.49, -0.005, 0.07, topCol, { scale: [1, 1.1, 1.05] }, 8);
  // Front seam / zip.
  k.limb(top, [0, 0.05, onTorso(J, 0.05, 0)[1] + 0.002], [0, 0.3, onTorso(J, 0.3, 0)[1] + 0.003], 0.006, shade(topCol, 0.7), {}, 6);
  // Collar.
  if (st.collar === 'turn') k.on(top).torus(0, 0.572, 0.004, 0.072, 0.024, shade(topCol, 1.08), { rot: [Math.PI / 2 + 0.32, 0, 0], scale: [1.12, 1, 1] }, 10);
  else if (st.collar === 'high')
    k.on(top).lathe(
      [
        [0.088, 0],
        [0.086, 0.06],
        [0.079, 0.1],
        [0.07, 0.106],
      ],
      0,
      0.545,
      0,
      shade(topCol, 0.92),
      { scale: [1.08, 1, 1.02] },
      16,
    );
  // Coat tails, open at the front.
  if (st.coat) {
    const L = st.coat;
    k.on(top).geo(
      latheGeo(
        [
          [0.205 + L * 0.06, -L],
          [0.19, -L * 0.45],
          [0.183, 0],
          [0.182, 0.1],
        ],
        20,
        0.32,
        true,
      ),
      0,
      0,
      0,
      shade(topCol, 0.92),
      { scale: [TX, 1, TZ + 0.03], uv: [3, 2] },
    );
  }
  // Hood lying on the shoulders.
  if (st.hood === 'down') {
    k.on(top).sphere(0, 0.56, -0.1, 0.11, shade(topCol, 0.9), { scale: [1.3, 0.62, 0.85] }, 12);
    k.on(top).torus(0, 0.565, -0.01, 0.085, 0.025, shade(topCol, 0.95), { rot: [Math.PI / 2 + 0.2, 0, 0], scale: [1.15, 1.05, 1] }, 16);
  } else if (st.hood === 'up') k.on(top).torus(0, 0.565, 0, 0.085, 0.035, shade(topCol, 0.85), { rot: [Math.PI / 2 + 0.15, 0, 0], scale: [1.2, 1.1, 1] }, 16);
  // Chest pockets with flaps.
  if (!st.plate && !st.apron)
    for (const side of [-1, 1]) {
      const [x, z, ry] = onTorso(J, 0.42, side * 0.45, 0.004);
      k.on(top).rbox(x, 0.415, z, 0.085, 0.075, 0.016, 0.007, shade(topCol, 0.9), { rot: [-0.08, ry, 0] }, 1);
    }
  // Armour plate on the chest.
  if (st.plate) {
    k.on('paint').sphere(0, 0.36, 0.022, 0.17, st.plate, { scale: [1.1, 0.95, 0.78], jitter: 0.05 }, 18);
    k.on('paint').rbox(0, 0.2, 0.118, 0.22, 0.07, 0.03, 0.012, shade(st.plate, 0.85), { rot: [0.12, 0, 0] }, 1);
    if (c.fit.acc && (c.st.top === 'plastic' || c.fit.acc === '#c83a2a')) k.on('paint').rbox(0, 0.46, 0.13, 0.14, 0.025, 0.02, 0.008, c.fit.acc, { rot: [-0.3, 0, 0] }, 1);
    for (const x of [-0.07, 0.07]) k.on('metal').sphere(x, 0.21, 0.135, 0.008, '#8a8a84', {}, 6);
  }
  // Belt with buckle and pouches.
  const belt = st.top === 'plastic' && st.plate ? '#3a3e42' : '#2e2420';
  k.on('leather').torus(0, 0.068, 0, 0.18, 0.02, belt, { rot: [Math.PI / 2, 0, 0], scale: [TX, TZ + (st.coat ? 0.03 : 0), 1] }, 14);
  k.on('metal').rbox(0, 0.068, onTorso(J, 0.068, 0)[1] + 0.02, 0.05, 0.04, 0.012, 0.005, '#9a8a68', {}, 1);
  {
    const [x, z, ry] = onTorso(J, 0.04, 0.95, 0.024);
    k.on('leather').rbox(x, 0.035, z, 0.075, 0.08, 0.042, 0.012, shade(belt, 1.4), { rot: [0, ry, 0] }, 1);
  }
  {
    const [x, z, ry] = onTorso(J, 0.04, Math.PI * 0.85, 0.022);
    k.on('leather').rbox(x, 0.03, z, 0.1, 0.07, 0.04, 0.012, shade(belt, 1.3), { rot: [0, ry, 0] }, 1);
  }
  // Straps.
  if (st.strap === 'sash' || st.strap === 'bandolier') {
    const a = st.strap === 'sash' ? -1.08 : 1.08;
    const col = st.strap === 'sash' ? shade(fit.acc, 0.8) : '#3a2a1e';
    k.on('leather').torus(0.0, 0.3, 0.0, 0.2, 0.016, col, { rot: [Math.PI / 2, a, 0], scale: [1.6, 0.72, 1] }, 16);
    if (st.strap === 'bandolier')
      for (let i = -3; i <= 3; i++) {
        const t = i * 0.16;
        const dx = Math.cos(a) * 0.32 * t,
          dy = Math.sin(a) * 0.32 * t;
        const zz = 0.2 * 0.72 * Math.sqrt(1 - t * t) + 0.006;
        k.on('metal').tube(dx, 0.3 + dy, zz, 0.011, 0.009, 0.05, '#b08840', { rot: [0, 0, a + Math.PI / 2] }, 5);
      }
    if (c.st.bag) {
      const side = st.strap === 'sash' ? 1 : -1;
      k.on('leather').rbox(side * 0.21, 0.02, 0.03, 0.07, 0.17, 0.22, 0.03, '#5a4632', { rot: [0, 0, side * 0.08] }, 2);
      k.on('leather').rbox(side * 0.235, 0.07, 0.03, 0.03, 0.08, 0.225, 0.012, '#4a3828', { rot: [0, 0, side * 0.08] }, 1);
    }
  } else if (st.strap === 'harness') {
    const col = '#2a2622';
    for (const side of [-1, 1]) {
      for (const f of [1, -1]) {
        const top: V3 = [side * 0.1, 0.585, 0];
        const p1: V3 = [side * 0.098, 0.48, f * (onTorso(J, 0.48, side * 0.45)[1] + 0.006)];
        const p2: V3 = [side * 0.092, 0.08, f * (onTorso(J, 0.08, side * 0.45)[1] + 0.008)];
        k.chain('leather', [top, p1, p2], 0.016, 0.016, col, {}, 6);
      }
    }
    k.limb('leather', [-0.1, 0.36, 0.137], [0.1, 0.36, 0.137], 0.013, col, {}, 6);
    k.on('metal').rbox(0, 0.36, 0.15, 0.04, 0.03, 0.012, 0.004, '#a0a29e', {}, 1);
  }
  if (st.scarf) {
    k.on('cloth').torus(0, 0.57, 0.012, 0.074, 0.034, fit.acc, { rot: [Math.PI / 2 + 0.15, 0, 0], scale: [1.18, 1.05, 1] }, 18);
    k.limb('cloth', [0.05, 0.55, 0.11], [0.075, 0.36, onTorso(J, 0.36, 0.35)[1] + 0.02], 0.028, shade(fit.acc, 0.92), { scale: [1, 1, 0.45] }, 8);
  }
  if (st.canisters)
    for (const x of [-0.12, -0.04, 0.04, 0.12]) {
      const [px, pz] = onTorso(J, 0.0, x * 3.2, 0.03);
      k.on('metal').tube(px, -0.01, pz, 0.026, 0.026, 0.11, fit.acc, { jitter: 0.1 }, 10);
      k.on('paint').tube(px, 0.02, pz, 0.028, 0.028, 0.015, '#8a2a1a', {}, 10);
    }
  if (st.apron) {
    k.on('leather').rbox(0, 0.02, 0.15, 0.3, 0.86, 0.012, 0.006, '#4a3a2a', { rot: [0.04, 0, 0], jitter: 0.1 }, 1);
    k.limb('leather', [-0.12, 0.44, 0.15], [-0.08, 0.6, 0.02], 0.01, '#3a2a1e', {}, 6);
    k.limb('leather', [0.12, 0.44, 0.15], [0.08, 0.6, 0.02], 0.01, '#3a2a1e', {}, 6);
    k.on('leather').rbox(0, 0.08, 0.16, 0.18, 0.1, 0.02, 0.008, '#3e3022', {}, 1);
  }
}

function headParts(k: Kit, c: Ctx): void {
  const sk = c.skin;
  const fem = c.fem;
  const flush = mix(sk, '#a04838', 0.05);
  const lip = mix(sk, '#7a3030', fem ? 0.32 : 0.2);
  const dark = shade(sk, 0.75);
  const S = k.on('skin');
  // Neck and skull.
  S.tube(0, 0.02, 0.004, fem ? 0.054 : 0.062, fem ? 0.049 : 0.056, 0.13, sk, {}, 12);
  S.sphere(0, 0.205, -0.012, 0.1, sk, { scale: [0.9, 1.02, 1.08] }, 14);
  S.sphere(0, 0.142, 0.028, 0.078, sk, { scale: [fem ? 0.88 : 0.96, 0.95, 0.92] }, 12);
  S.sphere(0, 0.087, 0.066, 0.03, sk, { scale: [fem ? 1.05 : 1.3, 0.85, 0.9] }, 8);
  // Cheekbones, brow, nose.
  for (const side of [-1, 1]) {
    S.sphere(side * 0.036, 0.206, 0.066, 0.042, sk, { scale: [1.05, fem ? 0.26 : 0.32, 0.55], rot: [0, side * 0.4, side * -0.12] }, 8);
  }
  k.limb('skin', [0, 0.198, 0.093], [0, 0.152, 0.112], 0.0115, sk, {}, 8);
  S.sphere(0, 0.148, 0.109, 0.0165, flush, { scale: [1.1, 0.9, 1] }, 8);
  // Eyes under heavy lids.
  const iris = ['#3a2a1c', '#4a5a66', '#3a4630'][c.seed % 3]!;
  for (const side of [-1, 1]) {
    k.on('plastic').sphere(side * 0.035, 0.185, 0.08, 0.0148, '#a89e90', { scale: [1.1, 0.85, 1] }, 8);
    k.on('plastic').sphere(side * 0.035, 0.1845, 0.0915, 0.0075, iris, { scale: [1, 1, 0.55] }, 6);
    S.sphere(side * 0.035, 0.1915, 0.0805, 0.0165, sk, { scale: [1.12, 0.5, 1] }, 6);
    S.sphere(side * 0.035, 0.177, 0.079, 0.0155, dark, { scale: [1.1, 0.36, 0.98] }, 6);
    // Ears.
    S.sphere(side * 0.087, 0.182, -0.008, 0.03, sk, { scale: [0.38, 1, 0.66] }, 6);
  }
  // Mouth (hidden under a mask).
  if (!c.mask) k.limb('skin', [-0.016, 0.118, 0.095], [0.016, 0.118, 0.095], 0.006, lip, {}, 6);
  if (!c.mask) k.limb('skin', [-0.014, 0.109, 0.093], [0.014, 0.109, 0.093], fem ? 0.0075 : 0.0068, lip, {}, 6);
  if (!c.mask) k.limb('skin', [-0.019, 0.1135, 0.0985], [0.019, 0.1135, 0.0985], 0.0022, '#2a1612', {}, 5);
  // Beard.
  if (c.beard && !c.mask) {
    const bc = c.beard === 1 ? mix(c.hair, sk, 0.45) : c.hair;
    if (c.beard === 2) {
      k.on('cloth').sphere(0, 0.112, 0.036, 0.078, bc, { scale: [0.98, 0.78, 0.95] }, 14);
      k.on('cloth').sphere(0, 0.082, 0.07, 0.038, bc, { scale: [1.35, 1.1, 0.95] }, 10);
    } else k.on('cloth').sphere(0, 0.118, 0.03, 0.077, bc, { scale: [0.96, 0.7, 0.93] }, 14);
    k.limb('cloth', [-0.024, 0.126, 0.1], [0.024, 0.126, 0.1], 0.0075, c.hair, {}, 6);
  }
  // Hair: 0 shaved, 1 short crop, 2 long, 3 bun.
  if (c.st.hood !== 'up') {
    const hs = c.hairStyle;
    const hc = hs === 0 ? mix(sk, c.hair, 0.4) : c.hair;
    const H = k.on('cloth');
    k.cap('cloth', 0, 0.209, -0.014, hs === 0 ? 0.1025 : 0.107, hs === 0 ? 1.5 : 1.62, hc, { rot: [-0.5, 0, 0], scale: [0.91, 1.0, 1.08] }, 14);
    if (hs === 2) {
      H.sphere(0, 0.13, -0.072, 0.1, c.hair, { scale: [0.98, 1.55, 0.55] }, 14);
      for (const side of [-1, 1]) H.sphere(side * 0.076, 0.17, -0.01, 0.07, c.hair, { scale: [0.38, 1.25, 0.8], rot: [0.15, 0, side * -0.08] }, 10);
    }
    if (hs === 3) {
      H.sphere(0, 0.3, -0.085, 0.048, c.hair, {}, 12);
      H.torus(0, 0.285, -0.078, 0.033, 0.008, '#6a4a3a', { rot: [Math.PI / 2 - 0.6, 0, 0] }, 12);
    }
  }
  // Hood up.
  if (c.st.hood === 'up') {
    k.cap('cloth', 0, 0.2, -0.018, 0.133, 2.25, shade(c.fit.top, 0.9), { scale: [0.98, 1.08, 1.12] }, 18, 0.8, true);
    k.on('cloth').torus(0, 0.18, 0.07, 0.1, 0.014, shade(c.fit.top, 0.8), { rot: [-0.3, 0, 0], scale: [0.95, 1.15, 1] }, 18, Math.PI * 1.15);
  }
  // Goggles pushed up on the forehead.
  if (c.st.goggles && !c.mask) {
    k.on('rubber').torus(0, 0.24, -0.01, 0.1, 0.008, '#1a1a1a', { rot: [Math.PI / 2 + 0.25, 0, 0], scale: [0.95, 1.12, 1] }, 12);
    for (const side of [-1, 1]) {
      k.on('metal').tube(side * 0.035, 0.252, 0.088, 0.024, 0.022, 0.022, '#5a5650', { rot: [Math.PI / 2 - 0.35, 0, 0] }, 12);
      k.on('plastic').sphere(side * 0.035, 0.256, 0.099, 0.019, '#3a5a5a', { scale: [1, 1, 0.35], rot: [-0.35, 0, 0] }, 8);
    }
  }
  // Rebreather mask.
  if (c.mask) {
    const R = k.on('rubber');
    R.sphere(0, 0.128, 0.064, 0.064, '#34342f', { scale: [1.08, 0.88, 0.8] }, 12);
    for (const side of [-1, 1]) {
      k.on('metal').tube(side * 0.046, 0.108, 0.104, 0.022, 0.024, 0.04, '#5a5a52', { rot: [Math.PI / 2 - 0.35, side * 0.5, 0] }, 12);
      k.on('metal').tube(side * 0.054, 0.1, 0.118, 0.016, 0.016, 0.012, '#2a2a26', { rot: [Math.PI / 2 - 0.35, side * 0.5, 0] }, 10);
    }
    R.torus(0, 0.165, -0.0, 0.095, 0.006, '#22221e', { rot: [Math.PI / 2 - 0.15, 0, 0], scale: [0.98, 1.15, 1] }, 10);
    k.on('metal').tube(0, 0.118, 0.115, 0.014, 0.016, 0.015, '#6a6a62', { rot: [Math.PI / 2, 0, 0] }, 10);
  }
}

function armParts(k: Kit, side: number, c: Ctx): void {
  const { fit, st } = c;
  const R = c.fem ? 0.88 : 1;
  const top = st.top;
  const T = k.on(top);
  T.sphere(side * 0.002, -0.045, 0, 0.06 * R, fit.top, { scale: [0.98, 1.4, 1.04] }, 10);
  k.cone(top, [0, -0.06, 0], [0, -0.29, -0.004], 0.058 * R, 0.047 * R, fit.top, {}, 12);
  T.sphere(0, -0.29, -0.006, 0.048 * R, fit.top, {}, 8);
  const foreSurf: ModelSurface = st.rolled ? 'skin' : top;
  const fore = st.rolled ? c.skin : fit.top;
  k.cone(foreSurf, [0, -0.3, -0.004], [0, -0.52, 0.01], 0.049 * R, 0.036 * R, fore, {}, 12);
  k.on(foreSurf).sphere(0, -0.37, 0.002, 0.048 * R, fore, { scale: [0.96, 1.6, 1.05] }, 8);
  if (st.rolled) T.torus(0, -0.31, -0.004, 0.056 * R, 0.02, shade(fit.top, 1.1), { rot: [Math.PI / 2, 0, 0] }, 12);
  else T.tube(0, -0.5, 0.01, 0.046 * R, 0.044 * R, 0.035, shade(fit.top, 0.85), {}, 12);
  if (st.epaulettes) k.on('cloth').rbox(side * 0.01, 0.05, 0, 0.11, 0.022, 0.11, 0.008, fit.acc, { rot: [0, 0, -side * 0.25] }, 1);
  // Hand: palm, finger mass, thumb.
  const hs: ModelSurface = st.gloves ? 'leather' : 'skin';
  const hc = st.gloves ? '#2a2622' : c.skin;
  const H = k.on(hs);
  k.limb(hs, [0, -0.51, 0.01], [0, -0.55, 0.012], 0.03 * R, hc, {}, 6);
  H.rbox(0, -0.6, 0.012, 0.034 * R, 0.085, 0.08 * R, 0.015, hc, { rot: [0, 0, side * 0.05] }, 1);
  H.rbox(-side * 0.008, -0.668, 0.014, 0.026 * R, 0.07, 0.076 * R, 0.012, hc, { rot: [0.05, 0, side * 0.22] }, 1);
  k.limb(hs, [-side * 0.012, -0.572, 0.046 * R + 0.01], [-side * 0.024, -0.622, 0.066 * R + 0.01], 0.0125 * R, hc, {}, 6);
}

function legParts(k: Kit, side: number, c: Ctx): void {
  const { fit, st } = c;
  const P = k.on(st.bottom);
  const pc = fit.bottom;
  k.limb(st.bottom, [0, -0.06, 0.004], [0, -0.43, 0.012], c.fem ? 0.088 : 0.085, pc, { scale: [0.98, 1, 1.04] }, 10);
  P.sphere(0, -0.475, 0.02, 0.064, pc, {}, 6);
  k.limb(st.bottom, [0, -0.5, 0.012], [0, -0.82, -0.004], 0.058, pc, {}, 10);
  P.sphere(0, -0.6, -0.022, 0.06, pc, { scale: [0.96, 1.5, 1] }, 6);
  if (st.pockets) {
    P.rbox(side * 0.08, -0.27, 0.02, 0.035, 0.13, 0.12, 0.012, shade(pc, 1.1), {}, 1);
  }
  if (st.pads) k.cap('paint', 0, -0.475, 0.04, 0.072, 1.15, st.plate ?? '#4a3a2a', { rot: [Math.PI / 2, 0, 0], jitter: 0.1 }, 12);
  // Boots.
  const bc = st.boots ?? '#2a2420';
  const bs: ModelSurface = st.top === 'rubber' || st.boots === '#2e3530' ? 'rubber' : 'leather';
  const topY = st.tallBoots ? -0.6 : -0.74;
  k.cone(bs, [0, -0.9, -0.004], [0, topY, -0.002], 0.064, 0.068, bc, {}, 12);
  k.on(bs).tube(0, topY, -0.002, 0.075, 0.075, 0.03, shade(bc, 1.15), {}, 12);
  k.on(bs).rbox(0, -0.893, 0.052, 0.104, 0.09, 0.23, 0.035, bc, {}, 1);
  k.on(bs).sphere(0, -0.9, 0.145, 0.052, bc, { scale: [1, 0.8, 1] }, 6);
  k.on('rubber').rbox(0, -0.937, 0.05, 0.108, 0.026, 0.26, 0.01, '#161412', {}, 1);
  for (let i = 0; i < 2; i++) k.limb('leather', [-0.035, -0.845 + i * 0.035, 0.105 - i * 0.025], [0.035, -0.845 + i * 0.035, 0.105 - i * 0.025], 0.005, shade(bc, 0.6), {}, 4);
}

export function humanoid(o: HumanOpts = {}): CharModel {
  const outfit = o.outfit ?? 'player';
  const seed = hashOpts(o);
  const fem = o.body === 'f';
  const c: Ctx = {
    skin: SKIN[o.skin ?? 1] ?? SKIN[1]!,
    hair: HAIR[o.hairColor ?? 0] ?? HAIR[0]!,
    hairStyle: o.hair ?? 1,
    fit: OUTFITS[outfit] ?? OUTFITS.player!,
    st: STYLE[outfit] ?? STYLE.player!,
    fem,
    beard: o.beard ?? (fem || (o.hair ?? 1) >= 2 ? 0 : [0, 1, 2, 0, 1][seed % 5]!),
    mask: !!o.mask,
    seed,
  };
  const s = o.height ?? 1;
  const root = new THREE.Group();
  const body = new THREE.Group();
  body.scale.setScalar(s);
  root.add(body);
  const look = `${outfit}|${fem}`;
  const torso = sculpt(0, 0.95, 0, (k) => torsoParts(k, c), TONE_CLOTH, `torso|${look}`);
  body.add(torso);
  const head = sculpt(0, 0.6, 0, (k) => headParts(k, c), TONE_HEAD, `head|${look}|${c.skin}|${c.hair}|${c.hairStyle}|${c.beard}|${c.mask}|${seed % 3}`);
  for (const m of head.children) m.position.y = HEAD_DROP;
  torso.add(head);
  const arm = (side: number) => {
    const p = sculpt(side * 0.238, 0.5, 0, (k) => armParts(k, side, c), TONE_CLOTH, `arm|${look}|${c.skin}|${side}`);
    torso.add(p);
    return p;
  };
  const armL = arm(-1),
    armR = arm(1);
  const leg = (side: number) => {
    const p = sculpt(side * 0.105, 0.95, 0, (k) => legParts(k, side, c), TONE_CLOTH, `leg|${look}|${side}`);
    body.add(p);
    return p;
  };
  const legL = leg(-1),
    legR = leg(1);
  return { root, pivots: { body, torso, head, armL, armR, legL, legR }, height: 1.75 * s };
}

/**
 * A weapon for the right hand. Arm-local frame: the hanging arm points −Y,
 * so the barrel runs along −Y (down at rest, forward once the arm is raised)
 * and the top of the gun faces +Z. Returns the mesh group and its muzzle point.
 */
export function heldWeapon(kind: 'rifle' | 'shotgun' | 'club'): { group: THREE.Group; muzzle: V3 } {
  const muzzle: V3 = kind === 'club' ? [0, -1.1, 0.02] : kind === 'shotgun' ? [0, -1.04, 0.085] : [0, -1.19, 0.088];
  const group = sculpt(0, 0, 0, (k) => weaponParts(k, kind), { ao: 0.25, grime: 0.2, freq: 30 }, `weapon|${kind}`);
  return { group, muzzle };
}

function weaponParts(k: Kit, kind: 'rifle' | 'shotgun' | 'club'): void {
  const steel = '#3a3c3e',
    wood = '#5a3a26';
  if (kind === 'club') {
    k.cone('metal', [0, -0.48, 0.02], [0, -1.08, 0.02], 0.017, 0.017, '#6a5444', { jitter: 0.1 }, 10);
    k.cone('leather', [0, -0.53, 0.02], [0, -0.68, 0.02], 0.022, 0.022, '#2a2420', {}, 10);
    
    // Heavy pipe fitting with nails.
    k.on('metal').tube(0, -1.07, 0.02, 0.045, 0.045, 0.13, '#5a4a3a', { jitter: 0.15 }, 12);
    k.on('metal').torus(0, -1.01, 0.02, 0.046, 0.012, '#4a3a2e', { rot: [Math.PI / 2, 0, 0] }, 12);
    k.on('metal').torus(0, -1.13, 0.02, 0.046, 0.012, '#4a3a2e', { rot: [Math.PI / 2, 0, 0] }, 12);
    for (let i = 0; i < 7; i++) {
      const a = (i / 7) * Math.PI * 2;
      const y = -1.04 - (i % 3) * 0.025;
      k.cone('metal', [Math.cos(a) * 0.04, y, 0.02 + Math.sin(a) * 0.04], [Math.cos(a) * 0.085, y - 0.01, 0.02 + Math.sin(a) * 0.085], 0.006, 0.001, '#8a8478', {}, 5);
    }
  } else if (kind === 'shotgun') {
    for (const x of [-0.0145, 0.0145]) k.cone('metal', [x, -0.62, 0.085], [x, -1.02, 0.085], 0.0145, 0.0145, steel, {}, 10);
    k.on('metal').rbox(0, -0.6, 0.072, 0.05, 0.12, 0.07, 0.012, '#2e2e2c', {}, 1);
    k.on('wood').rbox(0, -0.78, 0.058, 0.052, 0.18, 0.04, 0.012, wood, {}, 1);
    k.on('wood').rbox(0, -0.56, 0.035, 0.034, 0.05, 0.085, 0.012, wood, { rot: [-0.35, 0, 0] }, 1);
    k.on('wood').rbox(0, -0.43, 0.055, 0.042, 0.2, 0.075, 0.018, wood, { rot: [0.12, 0, 0] }, 1);
    k.on('rubber').rbox(0, -0.325, 0.05, 0.044, 0.02, 0.08, 0.008, '#1a1a1a', { rot: [0.12, 0, 0] }, 1);
    k.on('metal').tube(0, -0.62, 0.108, 0.006, 0.006, 0.02, '#888', {}, 6);
  } else {
    k.on('metal').rbox(0, -0.62, 0.075, 0.045, 0.2, 0.062, 0.01, steel, {}, 1);
    k.cone('metal', [0, -0.7, 0.088], [0, -1.16, 0.088], 0.0135, 0.012, '#2e3032', {}, 10);
    k.on('metal').tube(0, -1.16, 0.088, 0.02, 0.02, 0.045, '#262626', {}, 10);
    k.on('wood').rbox(0, -0.83, 0.078, 0.05, 0.19, 0.05, 0.015, wood, { jitter: 0.1 }, 1);
    for (let i = 0; i < 2; i++) k.on('cloth').tube(0, -0.78 - i * 0.08, 0.078, 0.03, 0.03, 0.03, '#5a5446', { scale: [1, 1, 1.15] }, 8);
    // Scope.
    k.cone('metal', [0, -0.56, 0.135], [0, -0.7, 0.135], 0.016, 0.018, '#1e2022', {}, 10);
    k.on('plastic').sphere(0, -0.7, 0.135, 0.016, '#2a4a52', { scale: [1, 0.3, 1] }, 6);
    k.on('metal').rbox(0, -0.69, 0.02, 0.028, 0.05, 0.1, 0.008, '#2a2a28', { rot: [0.25, 0, 0] }, 1);
    k.on('wood').rbox(0, -0.565, 0.035, 0.032, 0.045, 0.085, 0.012, wood, { rot: [-0.35, 0, 0] }, 1);
    k.on('wood').rbox(0, -0.42, 0.06, 0.04, 0.2, 0.07, 0.016, wood, { rot: [0.1, 0, 0] }, 1);
    k.on('rubber').rbox(0, -0.318, 0.055, 0.042, 0.02, 0.078, 0.008, '#1a1a1a', { rot: [0.1, 0, 0] }, 1);
  }
}

/** Put a weapon in the right hand and register its muzzle pivot. */
export function giveWeapon(m: CharModel, kind: 'rifle' | 'shotgun' | 'club'): void {
  const w = heldWeapon(kind);
  m.pivots.armR!.add(w.group);
  const muzzle = new THREE.Object3D();
  muzzle.position.set(...w.muzzle);
  m.pivots.armR!.add(muzzle);
  m.pivots.muzzle = muzzle;
}

export function raider(variant = 0): CharModel {
  const m = humanoid({ outfit: 'raider', skin: variant % 5, hair: variant % 3, hairColor: (variant * 3) % 6, mask: variant % 2 === 0 });
  giveWeapon(m, 'rifle');
  // Scrap shoulder pad riveted over the right shoulder.
  m.pivots.armR!.add(
    sculpt(
      0,
      0,
      0,
      (k) => {
        k.cap('metal', 0.012, 0.0, 0, 0.092, 1.25, '#7a4a2a', { rot: [0, 0, -0.35], jitter: 0.2 }, 10, 0, true);
        for (const a of [-0.6, 0, 0.6]) k.on('metal').sphere(0.04 + Math.abs(a) * 0.01, 0.07 - Math.abs(a) * 0.02, Math.sin(a) * 0.07, 0.008, '#9a8a70', {}, 6);
      },
      { grime: 0.3, freq: 40 },
      'raider-pad',
    ),
  );
  return m;
}

// ---------------------------------------------------------------- creatures

export function mudcrab(tint?: string): CharModel {
  const root = new THREE.Group();
  const shell = tint ?? '#5a4a3a';
  const under = mix(shell, '#c8b490', 0.45);
  const rim = shade(shell, 1.25);
  const tone: Tone = { ao: 0.45, grime: 0.22, freq: 7, belly: under };
  const body = sculpt(
    0,
    0.45,
    0,
    (k) => {
      const C = k.on('chitin');
      // Carapace: a broad dome made of overlapping plates.
      C.sphere(0, -0.02, -0.02, 0.56, shell, { scale: [1.02, 0.44, 0.82], jitter: 0.05 }, 16);
      C.sphere(0, 0.1, -0.06, 0.44, shade(shell, 1.08), { scale: [1, 0.45, 0.85] }, 12);
      for (let i = 0; i < 3; i++) C.sphere(0, 0.17 + i * 0.01, 0.12 - i * 0.2, 0.26 - i * 0.03, shade(shell, 1.1 - i * 0.06), { scale: [1.35, 0.42, 0.62], jitter: 0.1 }, 10);
      for (const side of [-1, 1]) C.sphere(side * 0.3, 0.1, -0.02, 0.22, shade(shell, 0.95), { scale: [0.8, 0.45, 1.3], rot: [0, 0, side * 0.4], jitter: 0.1 }, 6);
      // Frontal rim with spines.
      C.torus(0, -0.03, 0.0, 0.5, 0.03, rim, { rot: [Math.PI / 2, 0, 0], scale: [1.04, 0.82, 0.7] }, 20, Math.PI * 1.1);
      for (let i = 0; i < 9; i++) {
        const a = -1.2 + (i / 8) * 2.4;
        const p: V3 = [Math.sin(a) * 0.52, 0.0, Math.cos(a) * 0.41];
        k.cone('chitin', p, [p[0] * 1.14, 0.03, p[2] * 1.14 + 0.02], 0.03, 0.002, rim, {}, 6);
      }
      // Underside and mouthparts.
      C.sphere(0, -0.14, 0, 0.46, under, { scale: [1, 0.28, 0.85] }, 12);
      for (const x of [-0.05, 0.05]) k.limb('chitin', [x, -0.06, 0.4], [x * 1.2, -0.14, 0.44], 0.03, shade(under, 0.8), {}, 6);
      // Eye stalks.
      for (const x of [-0.13, 0.13]) {
        k.limb('chitin', [x, 0.1, 0.36], [x * 1.15, 0.3, 0.45], 0.024, shade(shell, 0.85), {}, 6);
        C.sphere(x * 1.15, 0.34, 0.45, 0.045, '#1a1612', {}, 6);
      }
      // Barnacles and weed.
      const barn: [number, number, number][] = [
        [0.22, 0.17, 0.08],
        [-0.26, 0.13, -0.18],
        [0.05, 0.2, -0.22],
        [-0.12, 0.19, 0.12],
        [0.32, 0.06, -0.25],
      ];
      for (const [x, y, z] of barn) {
        const s = 0.7 + Math.abs(Math.sin(x * 31 + z * 17)) * 0.4;
        k.on('chitin').lathe(
          [
            [0.05 * s, 0],
            [0.042 * s, 0.035 * s],
            [0.022 * s, 0.05 * s],
            [0.012 * s, 0.035 * s],
          ],
          x,
          y - 0.01,
          z,
          '#c8c0a8',
          { jitter: 0.2 },
          8,
        );
      }
      for (let i = 0; i < 5; i++) k.blade('cloth', [-0.3 + i * 0.13, 0.06, -0.38], [-0.32 + i * 0.13, -0.18, -0.48], [0.04, 0.05, 0.02], '#3a5030', i);
    },
    tone,
    `crab|${shell}`,
  );
  root.add(body);
  const eyeMat = glow('#ffcc40');
  for (const sx of [-0.15, 0.15]) {
    const e = new THREE.Mesh(new THREE.SphereGeometry(0.03, 10, 8), eyeMat);
    e.position.set(sx, 0.365, 0.47);
    body.add(e);
  }
  const claw = (side: number) =>
    sculpt(
      side * 0.5,
      -0.1,
      0.4,
      (k) => {
        const red = mix(shell, '#8a3a26', 0.55);
        k.limb('chitin', [0, 0, 0], [side * 0.06, 0.02, 0.2], 0.075, shell, {}, 6);
        k.on('chitin').sphere(side * 0.06, 0.02, 0.22, 0.07, shade(shell, 0.9), {}, 6);
        k.limb('chitin', [side * 0.06, 0.02, 0.22], [side * 0.02, 0.03, 0.38], 0.08, red, {}, 6);
        // The palm of the claw and two fingers.
        k.on('chitin').sphere(0, 0.03, 0.5, 0.15, red, { scale: [0.72, 0.72, 1.05], jitter: 0.06 }, 12);
        k.on('chitin').sphere(side * 0.03, 0.09, 0.47, 0.08, shade(red, 1.15), { scale: [0.8, 0.5, 1.3] }, 6);
        const f0: V3 = [-side * 0.01, -0.03, 0.6],
          f1: V3 = [side * 0.01, 0.07, 0.6];
        k.chain('chitin', [f0, [-side * 0.01, -0.035, 0.72], [0, 0.0, 0.83]], 0.05, 0.022, shade(red, 1.1), {}, 6);
        k.cone('chitin', [0, 0.0, 0.83], [0, 0.03, 0.88], 0.022, 0.003, '#e0d0b0', {}, 6);
        k.chain('chitin', [f1, [side * 0.01, 0.13, 0.7], [0, 0.11, 0.81]], 0.045, 0.02, shade(red, 1.2), {}, 6);
        k.cone('chitin', [0, 0.11, 0.81], [0, 0.08, 0.86], 0.02, 0.003, '#e0d0b0', {}, 6);
        for (let i = 0; i < 4; i++) k.on('chitin').sphere(0, 0.03 + i * 0.002, 0.67 + i * 0.04, 0.012, '#e8dcc0', {}, 6);
      },
      tone,
      `crab-claw|${shell}|${side}`,
    );
  const clawL = claw(-1),
    clawR = claw(1);
  body.add(clawL, clawR);
  const legs: THREE.Object3D[] = [];
  for (const side of [-1, 1])
    for (let i = 0; i < 3; i++) {
      const sweep = (i - 1) * 0.35;
      const p = sculpt(
        side * 0.5,
        -0.15,
        -0.25 + i * 0.25,
        (k) => {
          const d = (x: number, y: number): V3 => [side * x * Math.cos(sweep), y, x * Math.sin(sweep) * -1];
          const knee = d(0.3, 0.14),
            ankle = d(0.55, -0.12),
            tip = d(0.62, -0.32);
          k.limb('chitin', d(0, 0), knee, 0.045, shell, {}, 6);
          k.on('chitin').sphere(...knee, 0.05, shade(shell, 1.15), {}, 6);
          k.limb('chitin', knee, ankle, 0.038, shade(shell, 0.92), {}, 6);
          k.on('chitin').sphere(...ankle, 0.04, shade(shell, 1.1), {}, 6);
          k.cone('chitin', ankle, tip, 0.033, 0.006, '#3a2e24', {}, 6);
          for (const t of [0.3, 0.6]) {
            const q: V3 = [knee[0] + (ankle[0] - knee[0]) * t, knee[1] + (ankle[1] - knee[1]) * t + 0.035, knee[2] + (ankle[2] - knee[2]) * t];
            k.cone('chitin', q, [q[0], q[1] + 0.05, q[2]], 0.008, 0.001, '#d0c0a0', {}, 4);
          }
        },
        tone,
        `crab-leg|${shell}|${side}|${i}`,
      );
      body.add(p);
      legs.push(p);
    }
  const pivots: Record<string, THREE.Object3D> = { body, clawL, clawR };
  legs.forEach((l, i) => (pivots[`leg${i}`] = l));
  return { root, pivots, height: 0.9 };
}

/** Quadcopter frame shared by the scout and ORCA drones: hull, arms, ducted motors. */
export function quadFrame(k: Kit, shell: string, trim: string, R = 0.5): void {
  const P = k.on('paint');
  P.lathe(
    [
      [0, -0.2],
      [0.18, -0.19],
      [0.32, -0.12],
      [0.38, -0.03],
      [0.37, 0.04],
    ],
    0,
    0,
    0,
    trim,
    {},
    24,
  );
  P.lathe(
    [
      [0.37, 0.04],
      [0.36, 0.1],
      [0.3, 0.16],
      [0.18, 0.2],
      [0, 0.215],
    ],
    0,
    0,
    0,
    shell,
    { jitter: 0.04 },
    24,
  );
  // Panel seams and bolts.
  k.on('metal').torus(0, 0.04, 0, 0.372, 0.008, '#2a2e32', { rot: [Math.PI / 2, 0, 0] }, 24);
  for (let i = 0; i < 8; i++) {
    const a = (i / 8) * Math.PI * 2 + 0.2;
    k.on('metal').sphere(Math.cos(a) * 0.32, 0.15, Math.sin(a) * 0.32, 0.012, '#8a9094', {}, 6);
  }
  // Camera gimbal.
  k.on('metal').sphere(0, -0.14, 0.27, 0.1, '#2a3036', {}, 14);
  k.on('metal').torus(0, -0.14, 0.27, 0.1, 0.012, '#5a6064', { rot: [0, Math.PI / 2, 0] }, 12);
  for (const [x, z] of [
    [R, R],
    [-R, R],
    [R, -R],
    [-R, -R],
  ] as const) {
    const a: V3 = [x * 0.5, 0.02, z * 0.5],
      b: V3 = [x, 0.0, z];
    k.on('paint').rbox(...mid(a, b), 0.07, 0.05, Math.hypot(x, z) * 0.6, 0.02, shell, { rot: [0, Math.atan2(x, z), 0] }, 1);
    // Ducted motor.
    k.on('metal').tube(x, -0.0, z, 0.06, 0.055, 0.1, '#3a3e42', {}, 12);
    k.on('paint').torus(x, 0.06, z, R * 0.5, 0.025, trim, { rot: [Math.PI / 2, 0, 0], scale: [1, 1, 1.6] }, 16);
    k.limb('rubber', [x * 0.55, -0.04, z * 0.55], [x * 0.92, -0.04, z * 0.92], 0.008, '#1a1a1a', {}, 5);
    k.on('metal').tube(x, -0.1, z, 0.012, 0.008, 0.12, '#5a6064', {}, 6);
  }
  // Antenna.
  k.cone('metal', [-0.1, 0.2, -0.15], [-0.14, 0.45, -0.2], 0.008, 0.004, '#3a3a3a', {}, 6);
  k.on('paint').sphere(-0.14, 0.45, -0.2, 0.014, '#c83a2a', {}, 6);
}

/** A spinning rotor: two blades and a translucent blur disc in the rotor's XY plane (spins about Z). */
export function rotor(radius: number, blurMat: THREE.Material): THREE.Group {
  const r = new THREE.Group();
  r.rotation.x = -Math.PI / 2;
  const k = new Kit();
  for (const a of [0, Math.PI]) k.blade('plastic', [0, 0, 0], [Math.cos(a) * radius * 0.95, Math.sin(a) * radius * 0.95, 0], [0.05, 0.06, 0.045, 0.03], '#1e2226', 0.3);
  k.on('metal').tube(0, 0, 0, 0.025, 0.02, 0.04, '#5a6064', { rot: [Math.PI / 2, 0, 0] }, 8);
  k.into(r, { ao: 0 });
  const disc = new THREE.Mesh(new THREE.CircleGeometry(radius, 24), blurMat);
  disc.position.z = 0.005;
  r.add(disc);
  return r;
}

export function scoutDrone(): CharModel {
  const root = new THREE.Group();
  const body = sculpt(0, 0, 0, (k) => quadFrame(k, '#e6eaec', '#b8c0c6'), { ao: 0.35, grime: 0.08, freq: 6, uv: 1 }, 'scout');
  root.add(body);
  const eye = new THREE.Mesh(new THREE.SphereGeometry(0.05, 12, 8), glow('#40f0ff'));
  eye.position.set(0, -0.14, 0.355);
  body.add(eye);
  const stripe = new THREE.Mesh(new THREE.TorusGeometry(0.374, 0.012, 6, 40), glow('#40f0ff'));
  stripe.rotation.x = Math.PI / 2;
  stripe.position.y = -0.02;
  body.add(stripe);
  const rotors: THREE.Object3D[] = [];
  const rotorMat = new THREE.MeshBasicMaterial({ color: '#202428', transparent: true, opacity: 0.3, depthWrite: false });
  for (const [x, z] of [
    [0.5, 0.5],
    [-0.5, 0.5],
    [0.5, -0.5],
    [-0.5, -0.5],
  ] as const) {
    const r = rotor(0.23, rotorMat);
    r.position.set(x, 0.07, z);
    body.add(r);
    rotors.push(r);
  }
  return { root, pivots: { body, eye, stripe, rotor0: rotors[0]!, rotor1: rotors[1]!, rotor2: rotors[2]!, rotor3: rotors[3]! }, height: 0.5 };
}

/** The big Consortium transport drone from the prologue. */
export function transportDrone(): CharModel {
  const root = new THREE.Group();
  const k = new Kit();
  const P = k.on('paint');
  const white = '#e6eaec',
    grey = '#b8c0c6';
  P.rbox(0, 0, 0, 3.2, 0.9, 5, 0.32, white, { uv: [3, 4] }, 3);
  P.rbox(0, 0.55, -0.4, 2.2, 0.5, 3.2, 0.22, '#d6dade', { uv: [2, 3] }, 3);
  P.sphere(0, 0.05, 2.35, 0.9, white, { scale: [1.6, 0.48, 0.5] }, 20);
  // Sensor blister and panel lines.
  k.on('plastic').sphere(0, -0.32, 2.0, 0.32, '#1a2228', { scale: [1.4, 0.6, 1] }, 16);
  for (const z of [-1.5, -0.5, 0.5, 1.5]) k.on('metal').rbox(0, 0.452, z, 2.9, 0.012, 0.03, 0.005, '#8a9298', {}, 1);
  for (const x of [-1.4, 1.4]) k.on('paint').rbox(x, -0.05, 0, 0.42, 0.5, 4.2, 0.15, grey, {}, 2);
  // Cargo clamp.
  k.on('metal').rbox(0, -0.55, 0, 1.7, 0.3, 2.3, 0.1, '#7a848a', {}, 2);
  for (const z of [-0.9, 0.9])
    for (const x of [-0.75, 0.75]) {
      k.limb('metal', [x, -0.6, z], [x * 1.05, -1.25, z], 0.07, '#5a6064', {}, 10);
      k.limb('metal', [x * 1.05, -1.25, z], [x * 0.8, -1.5, z], 0.055, '#3a3e42', {}, 10);
    }
  k.on('paint').rbox(0, -0.5, 0, 1.4, 0.06, 2.4, 0.03, '#c83a2a', {}, 1);
  for (const [x, z] of [
    [2.6, 2],
    [-2.6, 2],
    [2.6, -2],
    [-2.6, -2],
  ] as const) {
    k.on('paint').rbox(x / 1.6, 0.2, z, 1.4, 0.2, 0.36, 0.08, grey, {}, 2);
    k.on('paint').torus(x, 0.2, z, 1.0, 0.12, '#c8ced2', { rot: [Math.PI / 2, 0, 0], scale: [1, 1, 1.6] }, 40);
    k.on('metal').tube(x, 0.2, z, 0.22, 0.18, 0.34, '#3a3e42', {}, 16);
    for (let i = 0; i < 3; i++) {
      const a = (i / 3) * Math.PI * 2;
      k.limb('metal', [x, 0.2, z], [x + Math.cos(a) * 0.95, 0.2, z + Math.sin(a) * 0.95], 0.025, '#4a4e52', {}, 6);
    }
    for (let i = 0; i < 5; i++) {
      const a = (i / 5) * Math.PI * 2 + 0.3;
      k.blade('plastic', [x, 0.26, z], [x + Math.cos(a) * 0.9, 0.26, z + Math.sin(a) * 0.9], [0.22, 0.24, 0.16], '#2a2e32', 1.2);
    }
  }
  root.add(k.into(new THREE.Group(), { ao: 0.4, grime: 0.1, freq: 2, uv: 2 }));
  const light = new THREE.Mesh(new THREE.BoxGeometry(2.4, 0.06, 0.06), glow('#40f0ff'));
  light.position.set(0, -0.1, 2.52);
  root.add(light);
  const spot = new THREE.SpotLight('#bff6ff', 30, 40, 0.5, 0.4, 1.5);
  spot.position.set(0, -0.7, 0);
  spot.target.position.set(0, -20, 0);
  root.add(spot, spot.target);
  return { root, pivots: { body: root.children[0]! }, height: 1.5 };
}
