/**
 * The deep-sea suit standing empty: a dark steel exoskeleton with whatever
 * parts are fitted (round diving helmet, barrel cuirass, armoured limbs),
 * coloured by mark, the back hatch swung open on the core, which glows when
 * charged. Front is +Z, feet on y = 0.
 */
import * as THREE from 'three';
import type { GeoBuilder } from '../GeoBuilder';
import type { SuitSlot } from '../../data/suit';
import { Kit, alathe, limb, rod, rotTo, roundPoly, slab, sweep, type V3 } from './weapons';

const MARK_COLOR: Record<number, { shell: string; trim: string }> = {
  1: { shell: '#8a4a2a', trim: '#c08a40' },
  2: { shell: '#c8a030', trim: '#3a3a36' },
  3: { shell: '#2a3a48', trim: '#7fd6c8' },
};
const BROKEN = { shell: '#3a2a24', trim: '#2a2020' };
const FRAME = '#2a2c2e';
const FRAME_DARK = '#1c1e20';
const CHROME = '#8a9094';
const HOSE = '#17181a';
const PI = Math.PI;
const HALF = PI / 2;
const FWD = new THREE.Vector3(0, 0, 1);

/** Hex bolt heads in a ring around the Y axis, facing out. */
function boltRing(b: GeoBuilder, y: number, r: number, n: number, color: string, scaleZ = 1, rad = 0.012): void {
  for (let i = 0; i < n; i++) {
    const a = (i / n) * PI * 2;
    b.tube(Math.sin(a) * r, y, Math.cos(a) * r * scaleZ, rad, rad * 0.85, rad, color, { rot: rotTo([Math.sin(a), 0, Math.cos(a) * scaleZ]) }, 6);
  }
}
/** A ring around the vertical body axis, squashed front to back. */
function hoop(b: GeoBuilder, x: number, y: number, z: number, r: number, tube: number, color: string, sz = 1, seg = 20): void {
  b.geo(torusGeo(tube / r, seg), x, y, z, color, { rot: [HALF, 0, 0], scale: [r, r * sz, r] });
}
const tori = new Map<string, THREE.BufferGeometry>();
/** Unit torus with a six-sided tube: bands and rims read fine at this size. */
function torusGeo(tube: number, seg: number): THREE.BufferGeometry {
  const key = `${tube.toFixed(3)}/${seg}`;
  let g = tori.get(key);
  if (!g) {
    g = new THREE.TorusGeometry(1, tube, 6, seg);
    tori.set(key, g);
  }
  return g;
}
/** A band around an axis. */
function band(b: GeoBuilder, at: V3, axis: V3, r: number, tube: number, color: string, seg = 16): void {
  b.geo(torusGeo(tube / r, seg), at[0], at[1], at[2], color, { rot: rotTo(axis, FWD), scale: [r, r, r] });
}
/** Ribbed rubber bellows between two points (elbows, knees, waist). */
function bellows(b: GeoBuilder, a: V3, c: V3, r: number, n: number, seg = 16, sz = 1): void {
  const d: V3 = [c[0] - a[0], c[1] - a[1], c[2] - a[2]];
  const len = Math.hypot(d[0], d[1], d[2]);
  const pts: [number, number][] = [[r * 0.8, 0]];
  for (let i = 0; i <= n * 2; i++) pts.push([i % 2 ? r * 0.84 : r, (i / (n * 2)) * len]);
  pts.push([r * 0.8, len]);
  alathe(b, pts, a, d, HOSE, seg, { scale: [1, 1, sz] });
}

/** `parts`: mark per fitted slot; `broken`: slots at zero durability; `core`: charge 0–1. */
export function suitFrameModel(parts: Partial<Record<SuitSlot, number>>, broken: SuitSlot[], core: number): THREE.Group {
  const k = new Kit();
  const met = k.on('metal'),
    rub = k.on('rubber'),
    pla = k.on('plastic'),
    gls = k.on('glass');
  const colours = (slot: SuitSlot) => {
    const mark = parts[slot];
    if (!mark) return null;
    if (broken.includes(slot)) return { ...BROKEN, sb: met };
    const c = MARK_COLOR[mark] ?? MARK_COLOR[1]!;
    // Mark I is bare hammered copper; the later marks are painted plate.
    return { ...c, sb: mark === 1 ? met : k.on('paint') };
  };

  // ── The bare frame: feet, struts with pistons, pelvis, spine, yoke ──
  const legX = 0.17;
  for (const s of [-1, 1]) {
    // Struts inside a fitted shell would only be hidden (and z-fight), so skip them.
    if (parts[s < 0 ? 'legL' : 'legR']) continue;
    const x = s * legX;
    const ankle: V3 = [x, 0.11, 0.0],
      knee: V3 = [x * 1.04, 0.52, 0.035],
      hip: V3 = [x * 0.95, 0.93, 0.0];
    slab(met, roundPoly([[-0.13, 0], [0.19, 0], [0.21, 0.025], [0.17, 0.05], [-0.1, 0.06], [-0.13, 0.04]], 0.012), x, 0.15, FRAME, 0.008);
    met.sphere(ankle[0], ankle[1], ankle[2], 0.04, FRAME_DARK, {}, 12);
    rod(met, [x - 0.06, 0.11, 0], [x + 0.06, 0.11, 0], 0.025, 0.025, FRAME, 12);
    rod(met, ankle, knee, 0.024, 0.026, FRAME, 10);
    rod(met, knee, hip, 0.028, 0.03, FRAME, 10);
    // knee and hip axles
    rod(met, [knee[0] - 0.065, knee[1], knee[2]], [knee[0] + 0.065, knee[1], knee[2]], 0.042, 0.042, FRAME_DARK, 16);
    rod(met, [hip[0] - 0.07, hip[1], hip[2]], [hip[0] + 0.07, hip[1], hip[2]], 0.045, 0.045, FRAME_DARK, 16);
    // hydraulic rams behind the shin and in front of the thigh
    rod(met, [x, 0.16, -0.065], [x, 0.34, -0.06], 0.017, 0.017, FRAME_DARK, 10);
    rod(met, [x, 0.34, -0.06], [x, 0.47, -0.045], 0.009, 0.009, CHROME, 8);
    rod(met, [x, 0.88, 0.07], [x, 0.72, 0.075], 0.019, 0.019, FRAME_DARK, 10);
    rod(met, [x, 0.72, 0.075], [x, 0.57, 0.07], 0.01, 0.01, CHROME, 8);
  }
  met.rbox(0, 0.95, -0.03, 0.42, 0.1, 0.2, 0.04, FRAME, {}, 1);
  // spine: a column of vertebrae on a rod
  if (!parts.torso) {
    rod(met, [0, 0.96, -0.17], [0, 1.68, -0.17], 0.02, 0.02, CHROME, 10);
    for (let i = 0; i < 7; i++) met.rbox(0, 1.02 + i * 0.1, -0.17, 0.11, 0.055, 0.08, 0.018, FRAME, {}, 1);
  }
  // shoulder yoke and neck ring
  sweep(met, [[-0.4, 1.6, -0.02], [-0.22, 1.67, -0.12], [0, 1.69, -0.16], [0.22, 1.67, -0.12], [0.4, 1.6, -0.02]], 0.032, FRAME, 10, 5);
  hoop(met, 0, 1.69, -0.01, 0.15, 0.02, FRAME, 0.85, 20);
  // arms: shoulder ball, struts, elbow axle, a three-finger clamp hand
  for (const s of [-1, 1]) {
    if (parts[s < 0 ? 'armL' : 'armR']) continue;
    const sh: V3 = [s * 0.4, 1.58, -0.01],
      el: V3 = [s * 0.44, 1.25, 0.02],
      wr: V3 = [s * 0.45, 0.96, 0.07];
    met.sphere(sh[0], sh[1], sh[2], 0.055, FRAME_DARK, {}, 14);
    rod(met, sh, el, 0.022, 0.022, FRAME, 10);
    rod(met, el, wr, 0.02, 0.02, FRAME, 10);
    rod(met, [el[0] - 0.05, el[1], el[2]], [el[0] + 0.05, el[1], el[2]], 0.034, 0.034, FRAME_DARK, 14);
    band(met, wr, [0, 1, 0.15], 0.04, 0.012, FRAME_DARK, 14);
    const pw: V3 = [wr[0], wr[1] - 0.04, wr[2]];
    met.rbox(pw[0], pw[1] - 0.04, pw[2], 0.035, 0.08, 0.08, 0.015, FRAME_DARK, {}, 1);
    for (const dz of [-0.025, 0.0, 0.025]) {
      const a: V3 = [pw[0], pw[1] - 0.08, pw[2] + dz],
        m: V3 = [pw[0] - s * 0.012, pw[1] - 0.13, pw[2] + dz * 1.1],
        e: V3 = [pw[0] - s * 0.03, pw[1] - 0.16, pw[2] + dz * 1.1];
      limb(met, a, m, 0.011, FRAME, 8);
      limb(met, m, e, 0.01, FRAME, 8);
    }
    limb(met, [pw[0] - s * 0.02, pw[1] - 0.05, pw[2] + 0.04], [pw[0] - s * 0.05, pw[1] - 0.1, pw[2] + 0.06], 0.011, FRAME, 8);
  }

  // ── Back pack: a cage holding the core cell, the hatch swung open ──
  const pk: V3 = [0, 1.31, -0.29];
  met.rbox(pk[0], pk[1], pk[2] + 0.06, 0.38, 0.52, 0.03, 0.012, FRAME_DARK, {}, 1);
  for (const sx of [-1, 1]) met.rbox(sx * 0.18, pk[1], pk[2] - 0.005, 0.03, 0.52, 0.12, 0.012, FRAME, {}, 1);
  for (const dy of [-1, 1]) met.rbox(0, pk[1] + dy * 0.25, pk[2] - 0.005, 0.38, 0.03, 0.12, 0.012, FRAME, {}, 1);
  // core cell: end caps, glass sleeve, a cage of bars and the charge glowing inside
  met.tube(0, 1.18, -0.26, 0.075, 0.07, 0.04, FRAME_DARK, {}, 16);
  met.tube(0, 1.42, -0.26, 0.07, 0.075, 0.04, FRAME_DARK, {}, 16);
  met.tube(0, 1.455, -0.26, 0.04, 0.05, 0.03, CHROME, {}, 12);
  gls.tube(0, 1.3, -0.26, 0.064, 0.064, 0.2, '#d8e8e0', {}, 16, true);
  for (let i = 0; i < 4; i++) {
    const a = (i / 4) * PI * 2 + PI / 4;
    rod(met, [Math.sin(a) * 0.072, 1.2, -0.26 + Math.cos(a) * 0.072], [Math.sin(a) * 0.072, 1.4, -0.26 + Math.cos(a) * 0.072], 0.007, 0.007, FRAME, 6);
  }
  const charged = core > 0;
  k.lit(charged ? '#ffb840' : '#3a3a3a', charged ? 0.4 + core * 0.6 : 1).capsule(0, 1.3, -0.26, 0.048, 0.13, '#ffffff', {}, 14);
  // feed cables from the cell into the frame
  for (const sx of [-1, 1]) sweep(rub, [[sx * 0.05, 1.44, -0.26], [sx * 0.1, 1.52, -0.24], [sx * 0.13, 1.6, -0.17], [sx * 0.12, 1.66, -0.08]], 0.014, HOSE, 8, 5);
  // open hatch, hinged on the right edge and swung back
  const torsoC = colours('torso');
  const hinge = new THREE.Vector3(0.21, 1.31, -0.31);
  const th = -1.85;
  const hp = (lx: number, ly: number, lz: number): [number, number, number] => {
    const v = new THREE.Vector3(lx, ly, lz).applyAxisAngle(new THREE.Vector3(0, 1, 0), th).add(hinge);
    return [v.x, v.y, v.z];
  };
  const [hx, hy, hz] = hp(-0.21, 0, 0);
  met.rbox(hx, hy, hz, 0.4, 0.5, 0.025, 0.02, FRAME, { rot: [0, th, 0] }, 1);
  const [ox, oy, oz] = hp(-0.21, 0, -0.022);
  (torsoC?.sb ?? met).rbox(ox, oy, oz, 0.38, 0.48, 0.03, 0.03, torsoC?.shell ?? '#3a3c3e', { rot: [0, th, 0] }, 2);
  for (const ly of [-0.15, 0.15]) {
    const [rx, ry, rz] = hp(-0.21, ly, 0.02);
    met.rbox(rx, ry, rz, 0.34, 0.03, 0.02, 0.008, FRAME_DARK, { rot: [0, th, 0] }, 1);
  }
  for (const ly of [-0.2, 0.2]) met.tube(hinge.x, hinge.y + ly, hinge.z, 0.016, 0.016, 0.08, CHROME, {}, 10);
  const [lx2, ly2, lz2] = hp(-0.39, 0, -0.04);
  met.rbox(lx2, ly2, lz2, 0.03, 0.12, 0.03, 0.01, CHROME, { rot: [0, th, 0] }, 1);

  // ── Cuirass: a barrel chest with collar, chest plate, bands and gauges ──
  if (torsoC) {
    const { shell, trim, sb } = torsoC;
    const prof: [number, number][] = [[0.18, 0.99], [0.235, 1.0], [0.27, 1.05], [0.295, 1.15], [0.31, 1.27], [0.315, 1.38], [0.305, 1.49], [0.28, 1.58], [0.235, 1.645], [0.17, 1.68], [0.16, 1.69]];
    sb.lathe(prof, 0, 0, 0.0, shell, { scale: [1, 1, 0.68], uv: [3, 0.35] }, 28);
    // raised chest plate and the belt of rubber at the waist
    hoop(met, 0, 1.39, 0.0, 0.3, 0.012, trim, 0.68, 22);
    hoop(met, 0, 1.08, 0.0, 0.285, 0.022, trim, 0.68, 22);
    bellows(rub, [0, 0.96, -0.01], [0, 1.02, -0.01], 0.25, 2, 24, 0.7);
    hoop(met, 0, 1.69, 0.0, 0.17, 0.028, trim, 0.9, 24);
    boltRing(met, 1.665, 0.205, 14, trim, 0.82);
    // two round gauges on the chest
    for (const [gx, gy] of [[-0.12, 1.47], [0.12, 1.47]] as const) {
      const gz = 0.31 * 0.68 + 0.004;
      band(met, [gx, gy, gz - 0.01], [0, 0.15, 1], 0.03, 0.007, trim, 14);
      pla.tube(gx, gy, gz - 0.016, 0.03, 0.03, 0.006, '#e6e0cc', { rot: [HALF + 0.15, 0, 0] }, 14);
      pla.rbox(gx + 0.008, gy + 0.004, gz - 0.01, 0.022, 0.003, 0.002, 0.001, '#1a1a1a', { rot: [0.15, 0, 0.6] }, 1);
      gls.sphere(gx, gy, gz - 0.012, 0.028, '#e0f0ff', { scale: [1, 1, 0.3], rot: [0.15, 0, 0] }, 10);
    }
    // valve block below the collar
    met.rbox(0, 1.57, 0.2, 0.09, 0.05, 0.04, 0.012, trim, { rot: [0.5, 0, 0] }, 1);
    met.tube(0, 1.61, 0.2, 0.012, 0.012, 0.05, CHROME, {}, 8);
    met.torus(0, 1.64, 0.2, 0.025, 0.006, trim, { rot: [HALF, 0, 0] }, 12);
    // side bolts down the seams
    for (const sx of [-1, 1]) for (let i = 0; i < 5; i++) met.tube(sx * 0.3, 1.13 + i * 0.09, 0.0, 0.011, 0.009, 0.016, trim, { rot: [0, 0, -sx * HALF] }, 6);
  }

  // ── Helmet: a round copper-style dome with portholes, grilles and valves ──
  const headC = colours('head');
  if (headC) {
    const { shell, trim, sb } = headC;
    const cy = 1.9;
    const dome: [number, number][] = [[0.16, 1.71], [0.185, 1.73], [0.2, 1.78], [0.208, 1.86], [0.206, 1.94], [0.19, 2.02], [0.155, 2.075], [0.1, 2.105], [0.04, 2.118], [0, 2.12]];
    sb.lathe(dome, 0, 0, 0, shell, { uv: [2, 0.3] }, 28);
    hoop(met, 0, 1.72, 0, 0.19, 0.026, trim, 1, 22);
    boltRing(met, 1.735, 0.21, 12, trim, 1, 0.013);
    // front porthole: thick rim, dark glass, three guard bars
    const fz = 0.2;
    band(met, [0, cy, fz], [0, 0, 1], 0.088, 0.02, trim, 24);
    pla.tube(0, cy, fz - 0.01, 0.088, 0.088, 0.008, '#081216', { rot: [HALF, 0, 0] }, 24);
    gls.sphere(0, cy, fz - 0.004, 0.086, '#a8d0d8', { scale: [1, 1, 0.25] }, 18);
    for (const bx of [-0.04, 0, 0.04]) rod(met, [bx, cy - 0.085 + Math.abs(bx) * 0.3, fz + 0.02], [bx, cy + 0.085 - Math.abs(bx) * 0.3, fz + 0.02], 0.006, 0.006, trim, 8);
    met.sphere(0, cy + 0.098, fz + 0.012, 0.014, trim, {}, 8);
    met.sphere(0, cy - 0.098, fz + 0.012, 0.014, trim, {}, 8);
    // side portholes
    for (const sx of [-1, 1]) {
      const at: V3 = [sx * 0.2, cy + 0.01, 0.01];
      band(met, at, [sx, 0, 0], 0.055, 0.014, trim, 16);
      pla.tube(at[0] - sx * 0.008, at[1], at[2], 0.055, 0.055, 0.006, '#081216', { rot: [0, 0, HALF] }, 20);
      gls.sphere(at[0] - sx * 0.004, at[1], at[2], 0.054, '#a8d0d8', { scale: [0.25, 1, 1] }, 14);
      // hose fittings at the back of the helmet
      const f: V3 = [sx * 0.12, 1.88, -0.16];
      rod(met, [sx * 0.1, 1.88, -0.14], f, 0.02, 0.02, trim, 10);
      met.tube(f[0], f[1], f[2], 0.026, 0.026, 0.02, trim, { rot: [HALF, 0, 0] }, 12);
    }
    // crown valve and lifting eye
    met.tube(0, 2.135, 0, 0.035, 0.045, 0.03, trim, {}, 14);
    met.torus(0, 2.18, 0, 0.03, 0.008, trim, {}, 12);
    // breathing hoses from the back pack into the helmet
    for (const sx of [-1, 1]) sweep(rub, [[sx * 0.12, 1.88, -0.17], [sx * 0.15, 1.8, -0.24], [sx * 0.13, 1.62, -0.3], [sx * 0.1, 1.56, -0.3]], 0.018, HOSE, 8, 5);
  }

  // ── Arms: shoulder bell, upper arm, bellows elbow, forearm, gauntlet ──
  for (const [slot, s] of [['armL', -1], ['armR', 1]] as const) {
    const c = colours(slot);
    if (!c) continue;
    const { shell, trim, sb } = c;
    const sh: V3 = [s * 0.42, 1.59, -0.01],
      el: V3 = [s * 0.44, 1.25, 0.02],
      wr: V3 = [s * 0.45, 0.98, 0.07];
    sb.sphere(sh[0], sh[1] + 0.01, sh[2], 0.115, shell, { scale: [1, 0.85, 1] }, 18);
    band(met, [sh[0], sh[1] - 0.06, sh[2]], [0, 1, 0], 0.105, 0.014, trim, 18);
    rod(sb, [sh[0], sh[1] - 0.06, sh[2]], [el[0], el[1] + 0.06, el[2]], 0.078, 0.07, shell, 16);
    bellows(rub, [el[0], el[1] + 0.065, el[2]], [el[0], el[1] - 0.05, el[2] + 0.01], 0.07, 3);
    rod(sb, [el[0], el[1] - 0.045, el[2] + 0.01], [wr[0], wr[1] + 0.03, wr[2]], 0.072, 0.062, shell, 16);
    band(met, [wr[0], wr[1] + 0.035, wr[2]], [0, 1, 0.2], 0.064, 0.012, trim, 16);
    band(met, [(el[0] + wr[0]) / 2, el[1] - 0.12, (el[2] + wr[2]) / 2], [0, 1, 0.15], 0.071, 0.009, trim, 16);
    // armoured gauntlet: a back-of-hand plate over the clamp fingers
    sb.rbox(wr[0], wr[1] - 0.05, wr[2], 0.06, 0.1, 0.1, 0.025, shell, { rot: [0, 0, s * 0.05] }, 1);
    for (const dz of [-0.028, 0.0, 0.028]) {
      const a: V3 = [wr[0], wr[1] - 0.1, wr[2] + dz],
        m: V3 = [wr[0] - s * 0.014, wr[1] - 0.16, wr[2] + dz * 1.1],
        e: V3 = [wr[0] - s * 0.034, wr[1] - 0.2, wr[2] + dz * 1.1];
      limb(sb, a, m, 0.017, shell, 10);
      limb(met, m, e, 0.015, trim, 10);
    }
    limb(sb, [wr[0] - s * 0.025, wr[1] - 0.06, wr[2] + 0.05], [wr[0] - s * 0.055, wr[1] - 0.12, wr[2] + 0.07], 0.017, shell, 10);
  }

  // ── Legs: hip ring, thigh, knee cup, shin, weighted boot ──
  for (const [slot, s] of [['legL', -1], ['legR', 1]] as const) {
    const c = colours(slot);
    if (!c) continue;
    const { shell, trim, sb } = c;
    const x = s * legX;
    rod(sb, [x * 0.97, 0.9, 0], [x * 1.03, 0.58, 0.03], 0.1, 0.085, shell, 18);
    band(met, [x * 0.97, 0.88, 0], [0, 1, 0], 0.098, 0.014, trim, 16);
    bellows(rub, [x * 1.03, 0.59, 0.03], [x * 1.03, 0.45, 0.03], 0.08, 3);
    sb.sphere(x * 1.03, 0.52, 0.09, 0.07, trim, { scale: [1, 1.1, 0.6] }, 16);
    rod(sb, [x * 1.03, 0.46, 0.03], [x, 0.19, 0.0], 0.082, 0.07, shell, 18);
    band(met, [x, 0.21, 0], [0, 1, 0], 0.072, 0.012, trim, 16);
    band(met, [x * 1.015, 0.36, 0.015], [0, 1, 0], 0.08, 0.009, trim, 16);
    // lead-weighted boot with a toe cap and a thick sole
    sb.rbox(x, 0.115, 0.01, 0.17, 0.12, 0.26, 0.05, shell, {}, 2);
    sb.sphere(x, 0.09, 0.12, 0.085, shell, { scale: [1, 0.75, 1] }, 14);
    met.rbox(x, 0.03, 0.03, 0.18, 0.06, 0.34, 0.025, trim, {}, 1);
    for (const sz of [-0.08, 0.04]) met.rbox(x, 0.155, sz, 0.175, 0.025, 0.04, 0.01, trim, {}, 1);
  }

  return k.build(new THREE.Group(), true);
}
