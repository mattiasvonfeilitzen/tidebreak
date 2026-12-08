/**
 * Procedural scrap that patches the scanned parts together (hose clamps,
 * tape, wire, scrap plates, bolts, batteries, coils) and the shared mod
 * attachments (muzzle devices, barrel extensions, sights, magazines,
 * stocks, receiver work). All in weapon space (+Y up, muzzle −Z).
 */
import * as THREE from 'three';
import { addv, alathe, chip, ring as kitRing, rod, roundPoly, screw, slab as kitSlab, sweep as kitSweep, helix, wrap, zrod, C, WUV, type V3 } from '../models/weapons';
import type { GeoBuilder, Xform } from '../GeoBuilder';
import type { Bench } from './bench';

const PI = Math.PI;

let coarse = false;
/** Third-person builds: no bevels on slabs, thin tubes with few sides (set by the Bench). */
export function setCoarse(v: boolean): void {
  coarse = v;
}

/** `slab` of the kit; unbevelled with fewer outline points when coarse. */
export function slab(b: GeoBuilder, outline: [number, number][], x: number, width: number, color: THREE.ColorRepresentation, bevel = 0.003, t: Xform = {}, at: V3 = [0, 0, 0], uvPerMetre = 6): void {
  if (coarse) {
    const o = outline.length > 10 ? outline.filter((_, i) => i % 2 === 0) : outline;
    return kitSlab(b, o, x, width, color, 0, t, at, uvPerMetre);
  }
  kitSlab(b, outline, x, width, color, bevel, t, at, uvPerMetre);
}

/** `sweep` of the kit; fewer sides and rings when coarse. */
export function sweep(b: GeoBuilder, pts: V3[], r: number, color: THREE.ColorRepresentation, radial = 8, per = 8, closed = false): void {
  kitSweep(b, pts, r, color, coarse ? Math.min(radial, 4) : radial, coarse ? Math.min(per, 3) : per, closed);
}

/** `ring` of the kit; a short open tube when coarse (a torus costs 16 triangles per segment). */
export function ring(b: GeoBuilder, at: V3, axis: V3, r: number, tube: number, color: THREE.ColorRepresentation, seg = 20, scale?: V3): void {
  if (!coarse) return kitRing(b, at, axis, r, tube, color, seg, scale);
  const w = tube * (scale?.[2] ?? 1);
  rod(b, addv(at, axis, -w), addv(at, axis, w), r + tube, r + tube, color, Math.max(5, Math.round(seg * 0.5)));
}

/** Trigger blade under the finger tip, with a guard loop (the kit's, coarse-aware). */
export function triggerGroup(k: GeoBuilder, t: V3, color: THREE.ColorRepresentation = C.dark, guard = true, guardBack = 0.03): void {
  sweep(k, [addv(t, [0, 0.016, 0.004]), addv(t, [0, 0.006, -0.002]), addv(t, [0, -0.006, 0.002])], 0.0028, color, 6, 6);
  if (guard) sweep(k, [addv(t, [0, 0.02, -0.022]), addv(t, [0, -0.004, -0.026]), addv(t, [0, -0.02, -0.006]), addv(t, [0, -0.022, guardBack])], 0.0032, color, 6, 6);
}

export const COL = {
  galv: '#a3a59c',
  steel: '#8e9396',
  dark: '#26292b',
  blued: '#2b3034',
  tape: '#2a2c2a',
  tapeGrey: '#6d6f68',
  tapeRed: '#8a2e24',
  cord: '#5d5a3c',
  brass: '#b08a48',
  copper: '#b0683e',
  rubber: '#171717',
  olive: '#4f553c',
  oliveD: '#383d2b',
  yellow: '#c99325',
  orange: '#b85a22',
  wood: C.wood,
  woodD: C.woodD,
  white: '#cfd2cc',
  rust: '#6a3a22',
};

/** Worm-drive hose clamp around an axis (band, housing and screw). */
export function clamp(b: Bench, at: V3, axis: V3, r: number, o: { into?: THREE.Object3D; housing?: V3 } = {}): void {
  if (!b.fp) return;
  const met = b.on('metal', o.into);
  ring(met, at, axis, r + 0.0012, 0.0016, '#b9bbb4', b.n(18), [1, 1, 3.2]);
  const out = o.housing ?? [1, 0, 0];
  const h = addv(at, out, r + 0.004);
  const d = new THREE.Vector3(...axis).normalize();
  const rot = new THREE.Euler().setFromQuaternion(new THREE.Quaternion().setFromUnitVectors(new THREE.Vector3(0, 0, 1), d));
  met.rbox(h[0], h[1], h[2], Math.abs(out[0]) > 0.5 ? 0.006 : 0.012, Math.abs(out[0]) > 0.5 ? 0.012 : 0.006, 0.011, 0.0015, '#a9aba4', { rot: [rot.x, rot.y, rot.z] }, 1);
  screw(met, addv(h, out, 0.003), out, 0.0026, '#c6c6be');
}

/** Tape wrapped around a cylinder. */
export function tape(b: Bench, base: V3, dir: V3, r: number, len: number, color = COL.tape, into?: THREE.Object3D): void {
  if (!b.fp) return rod(b.on('cloth', into), base, addv(base, dir, len), r + 0.0006, r + 0.0006, color, b.n(12));
  wrap(b.on('cloth', into), base, dir, r, len, Math.max(3, Math.round(len / 0.008)), color, b.n(14), 0.0011);
}

/** Thin insulated wire along a curve. */
export function wire(b: Bench, pts: V3[], color = '#1d1d1b', r = 0.0018, into?: THREE.Object3D): void {
  if (!b.fp && r < 0.003) return;
  sweep(b.on('rubber', into), pts, r, color, b.fp ? 6 : 4, b.fp ? 6 : 3);
}

/** Flat scrap plate from a side outline, riveted at `rivets`. */
export function plate(b: Bench, outline: [number, number][], x: number, w: number, color: string, rivets: [number, number][] = [], into?: THREE.Object3D, surface: 'paint' | 'metal' = 'paint'): void {
  slab(b.on(surface, into), roundPoly(outline, 0.004), x, w, color, Math.min(0.0015, w * 0.3));
  if (!b.fp) return;
  const s = Math.sign(x) || 1;
  for (const [z, y] of rivets) screw(b.on('metal', into), [x + (s * w) / 2, y, z], [s, 0, 0], 0.0022, '#9a9a90');
}

/** Bolt head + nut through a part along X at (y, z). */
export function bolt(b: Bench, y: number, z: number, half: number, r = 0.003, into?: THREE.Object3D): void {
  if (!b.fp) return;
  const met = b.on('metal', into);
  met.tube(half + 0.0012, y, z, r * 1.6, r * 1.6, 0.0025, '#8a8a82', { rot: [0, 0, PI / 2] }, 6);
  met.tube(-half - 0.0012, y, z, r * 1.6, r * 1.6, 0.0025, '#8a8a82', { rot: [0, 0, PI / 2] }, 6);
}

/** Cylindrical cell (salvaged battery) along `dir`. */
export function cell(b: Bench, base: V3, dir: V3, r: number, len: number, color: string, into?: THREE.Object3D): void {
  const top = addv(base, dir, len);
  rod(b.on('plastic', into), base, top, r, r, color, b.n(14));
  rod(b.on('metal', into), top, addv(top, dir, 0.003), r * 0.35, r * 0.35, '#c8c8c0', b.n(8));
  if (b.fp) ring(b.on('plastic', into), addv(base, dir, len * 0.75), dir, r + 0.0003, 0.0009, '#e0d8c0', b.n(14));
}

/** Copper coil around an axis. */
export function coil(b: Bench, base: V3, dir: V3, r: number, len: number, turns: number, wireR = 0.0016, into?: THREE.Object3D): void {
  if (!b.fp) {
    rod(b.on('metal', into), base, addv(base, dir, len), r + wireR, r + wireR, COL.copper, b.n(12));
    return;
  }
  sweep(b.on('metal', into), helix(base, dir, r, len, turns, 8), wireR, COL.copper, 5, 1);
}

/** Rubber-banded bundle of cells with a wire to `to` (power for energy mods). */
export function cellPack(b: Bench, at: V3, n: number, to: V3 | null, into?: THREE.Object3D): void {
  for (let i = 0; i < n; i++) cell(b, [at[0], at[1] + (i - (n - 1) / 2) * 0.019, at[2]], [0, 0, -1], 0.009, 0.05, i % 2 ? '#2e5a8a' : '#2a2a2a', into);
  ring(b.on('rubber', into), [at[0], at[1], at[2] - 0.02], [0, 0, 1], 0.0095, 0.0015, '#1a1a1a', b.n(12), [1, n * 0.95, 1]);
  if (to) wire(b, [[at[0], at[1], at[2] - 0.052], addv(to, [0, 0.01, -0.01]), to], '#8a2a1e', 0.0016, into);
}

// ================================================================ mods

/** Suppressor: a can of washers in a pipe, clamped on. Returns its length. */
export function suppressor(b: Bench, at: V3, r: number, len = 0.17): number {
  const pnt = b.on('paint');
  const R = Math.max(r + 0.012, 0.024);
  alathe(pnt, [[r * 0.6, 0], [R, 0.006], [R, len - 0.008], [R * 0.85, len], [r * 0.6, len]], at, [0, 0, -1], '#34362f', b.n(18));
  for (let i = 0; i < 3; i++) clamp(b, addv(at, [0, 0, -0.03 - i * (len - 0.06) / 2]), [0, 0, 1], R, { housing: [1, 0, 0] });
  tape(b, addv(at, [0, 0, -len * 0.38]), [0, 0, -1], R + 0.0004, 0.035, COL.tapeGrey);
  b.muzzle = addv(at, [0, 0, -len]);
  return len;
}

/** Compensator: slotted sleeve on the muzzle. */
export function compensator(b: Bench, at: V3, r: number): void {
  const met = b.on('metal');
  const R = r + 0.005;
  zrod(met, at[0], at[1], at[2] + 0.004, at[2] - 0.055, R, R, '#4a4c48', b.n(16));
  if (b.fp)
    for (let i = 0; i < 3; i++)
      for (const s of [-1, 1]) chip(met, at[0] + s * R * 0.55, at[1] + R * 0.82, at[2] - 0.012 - i * 0.015, 0.004, 0.004, 0.007, '#0b0b0a', { rot: [0, 0, -s * 0.6] });
  b.muzzle = addv(at, [0, 0, -0.055]);
}

/** Choke: a flared cone with set screws. */
export function choke(b: Bench, at: V3, r: number): void {
  const met = b.on('metal');
  alathe(met, [[r * 0.7, 0], [r + 0.004, 0.002], [r + 0.004, 0.02], [r + 0.0075, 0.04], [r + 0.0075, 0.045], [r * 0.85, 0.046]], at, [0, 0, -1], '#5d5f58', b.n(18));
  if (b.fp) for (const a of [0, (2 * PI) / 3, (4 * PI) / 3]) screw(met, addv(at, [Math.sin(a) * (r + 0.004), Math.cos(a) * (r + 0.004), -0.01]), [Math.sin(a), Math.cos(a), 0], 0.0022, '#b0b0a6');
  b.muzzle = addv(at, [0, 0, -0.046]);
}

/** Barrel extension: a longer pipe joined with a coupler and a clamp. */
export function extension(b: Bench, at: V3, r: number, len: number, ported = false): void {
  const met = b.on('metal');
  zrod(met, at[0], at[1], at[2] + 0.02, at[2] - len, r, r * 0.95, COL.galv, b.n(16));
  zrod(met, at[0], at[1], at[2] + 0.015, at[2] - 0.02, r + 0.004, r + 0.004, '#8d8f88', b.n(16));
  clamp(b, addv(at, [0, 0, -len * 0.55]), [0, 0, 1], r);
  if (ported && b.fp)
    for (let i = 0; i < 5; i++) for (const s of [-1, 1]) rod(met, [at[0] + s * 0.004, at[1] + r * 0.93, at[2] - len + 0.02 + i * 0.013], [at[0] + s * 0.004, at[1] + r * 0.93 + 0.0008, at[2] - len + 0.02 + i * 0.013], 0.0022, 0.0022, '#090909', 6);
  b.muzzle = addv(at, [0, 0, -len]);
}

/**
 * Telescopic sight on two ring mounts whose feet stand on `base` (rail top
 * at y, centre z). Sets the sight line.
 */
export function scope(b: Bench, base: V3, len = 0.24, high = 0.032): void {
  const pnt = b.on('paint');
  const y = base[1] + high,
    z = base[2];
  const seg = b.n(18);
  zrod(pnt, base[0], y, z + len * 0.32, z - len * 0.3, 0.0125, 0.0125, '#1c1f21', seg);
  alathe(pnt, [[0.0125, 0], [0.0195, 0.04], [0.02, len * 0.2], [0.018, len * 0.2 + 0.003]], [base[0], y, z - len * 0.3], [0, 0, -1], '#1c1f21', seg);
  alathe(pnt, [[0.0125, 0], [0.0165, 0.03], [0.017, len * 0.18], [0.015, len * 0.18 + 0.003]], [base[0], y, z + len * 0.32], [0, 0, 1], '#1c1f21', seg);
  for (const dz of [len * 0.2, -len * 0.18]) {
    ring(b.on('metal'), [base[0], y, z + dz], [0, 0, 1], 0.0135, 0.0025, '#3a3d3f', seg);
    b.on('metal').rbox(base[0], (y + base[1]) / 2 - 0.004, z + dz, 0.012, high - 0.008, 0.012, 0.002, '#3a3d3f', {}, 1);
  }
  if (b.fp) {
    pnt.tube(base[0], y + 0.017, z, 0.008, 0.008, 0.012, '#24272a', {}, 14);
    pnt.tube(base[0] + 0.017, y, z, 0.008, 0.008, 0.012, '#24272a', { rot: [0, 0, PI / 2] }, 14);
    // Lens caps tied on with cord, and the glint of the objective.
    tape(b, [base[0], y, z - 0.02], [0, 0, 1], 0.0127, 0.03, COL.tapeGrey);
    zrod(b.lit('#5fc8e8', 0.85), base[0], y, z - len * 0.5 - 0.0015, z - len * 0.5 - 0.0025, 0.017, 0.017, '#fff', 16);
    zrod(b.lit('#164a58', 1), base[0], y, z + len * 0.5 + 0.0015, z + len * 0.5 + 0.0025, 0.0145, 0.0145, '#fff', 16);
  }
  b.sight = y;
}

/** Reflex sight (the scanned sight head) on a clamp block. Sets the sight line. */
export function reflex(b: Bench, base: V3): void {
  // ar_reflex: base at y 0.109, centre z 0.106; the window is ~0.03 above its base.
  b.part('ar_reflex', { at: [base[0], base[1] - 0.109 + 0.004, base[2] - 0.106], tint: '#3a3d38' });
  b.on('metal').rbox(base[0], base[1] + 0.002, base[2], 0.028, 0.006, 0.05, 0.0015, '#2d302e', {}, 1);
  if (b.fp) {
    chip(b.on('glass'), base[0], base[1] + 0.033, base[2] - 0.02, 0.026, 0.022, 0.0015, '#7ad8b0');
    b.lit('#ff3a30').sphere(base[0], base[1] + 0.033, base[2] - 0.02, 0.0016, '#fff', {}, 6);
  }
  b.sight = base[1] + 0.033;
}

/** Drum magazine (cut-down paint can) under a magazine well. */
export function drum(b: Bench, at: V3, r = 0.048, w = 0.042): void {
  const pnt = b.on('paint');
  pnt.tube(at[0], at[1], at[2], r, r, w, '#4a4f3b', { rot: [0, 0, PI / 2] }, b.n(22));
  for (const s of [-1, 1]) ring(b.on('metal'), [at[0] + (s * w) / 2, at[1], at[2]], [1, 0, 0], r, 0.0028, '#6a6c64', b.n(22));
  b.on('metal').rbox(at[0], at[1] + r * 0.95, at[2], 0.022, 0.03, 0.034, 0.003, '#2a2c28', {}, 1);
  if (b.fp) {
    pnt.tube(at[0] - w / 2 - 0.004, at[1], at[2], 0.012, 0.012, 0.008, '#2a2c28', { rot: [0, 0, PI / 2] }, 12);
    rod(b.on('metal'), [at[0] - w / 2 - 0.008, at[1], at[2]], [at[0] - w / 2 - 0.008, at[1] - 0.022, at[2] + 0.006], 0.0025, 0.0025, '#8a8a82', 6);
  }
}

/** Quick-change: two magazines taped together, with a pull loop. */
export function twinMag(b: Bench, place: (dx: number, flip: boolean) => void, at: V3, h: number): void {
  place(0, false);
  place(0.028, true);
  tape(b, addv(at, [0.014, -h * 0.45, 0]), [0, 1, 0], 0.024, 0.03, COL.tapeRed);
  if (b.fp) sweep(b.on('cloth'), [addv(at, [0.014, -h, 0.012]), addv(at, [0.014, -h - 0.018, 0]), addv(at, [0.014, -h, -0.012])], 0.002, '#b8a040', 5, 5);
}

/** Butt pad / stock built from the scanned shoulder stock. `at` is the front of the stock at the bore line. */
export function woodStock(b: Bench, at: V3, drop = 0): void {
  // sg_stock: wrist at z 0.149 (y −0.02 … −0.06), butt to z 0.463, bottom y −0.148.
  b.part('sg_stock', { at: [at[0], at[1] + drop, at[2] - 0.149], rot: [drop * 1.5, 0, 0] });
  clamp(b, [at[0], at[1] - 0.04 + drop, at[2] + 0.012], [0, 0, 1], 0.018, { housing: [1, 0, 0] });
}

/**
 * Spring-damped recoil stock: a buffer block bolted to the back of the
 * receiver, two guide tubes and a top spine running into the scanned butt pad,
 * and a spring on a centre rod. `at` is the rear face of the receiver at the bore line.
 */
export function recoilStock(b: Bench, at: V3): void {
  const met = b.on('metal');
  const L = 0.11; // buffer block to the front of the butt
  // Buffer block: overlaps the receiver by a centimetre so the stock never floats.
  met.rbox(at[0], at[1] - 0.025, at[2] + 0.012, 0.03, 0.072, 0.044, 0.004, '#3a3c3e', {}, 1);
  for (const y of [0, -0.05]) zrod(met, at[0], at[1] + y, at[2] + 0.02, at[2] + L + 0.03, 0.0065, 0.0065, '#4a4d4f', b.n(10));
  // Top spine from the block into the butt.
  met.rbox(at[0], at[1] + 0.012, at[2] + (L + 0.03) / 2, 0.016, 0.012, L + 0.05, 0.003, '#2e302c', {}, 1);
  zrod(met, at[0], at[1] - 0.025, at[2] + 0.03, at[2] + L + 0.02, 0.0085, 0.0085, '#3a3c3e', b.n(12));
  if (b.fp) sweep(met, helix([at[0], at[1] - 0.025, at[2] + 0.036], [0, 0, 1], 0.012, L - 0.03, 5, 8), 0.0018, '#b8b8b0', 5, 1);
  // ar_butt spans z 0.291 … 0.469, y −0.056 … 0.117.
  b.part('ar_butt', { at: [at[0], at[1] - 0.055, at[2] + L - 0.291], tint: '#2e302c' });
  b.on('rubber').rbox(at[0], at[1] - 0.025, at[2] + L + 0.185, 0.05, 0.15, 0.014, 0.005, COL.rubber, {}, 1);
}

/** Brass shims, adjusting screws and a dial on a receiver side (calibrated). */
export function calibration(b: Bench, at: V3, side = 1): void {
  const met = b.on('metal');
  met.rbox(at[0], at[1], at[2], 0.003, 0.026, 0.05, 0.001, COL.brass, {}, 1);
  if (!b.fp) return;
  for (let i = 0; i < 3; i++) screw(met, [at[0] + side * 0.0015, at[1] + (i - 1) * 0.008, at[2] + 0.018], [side, 0, 0], 0.0022, '#d8c890');
  b.on('metal').tube(at[0] + side * 0.004, at[1] + 0.002, at[2] - 0.01, 0.009, 0.009, 0.005, '#2a2a28', { rot: [0, 0, PI / 2] }, 16);
  b.on('glass').tube(at[0] + side * 0.0068, at[1] + 0.002, at[2] - 0.01, 0.0075, 0.0075, 0.0008, '#e8e4d0', { rot: [0, 0, PI / 2] }, 16);
  rod(b.lit('#d04020'), [at[0] + side * 0.0075, at[1] + 0.002, at[2] - 0.01], [at[0] + side * 0.0075, at[1] + 0.008, at[2] - 0.006], 0.0005, 0.0005, '#fff', 3);
}

/** Bolted armour plates over a receiver (hardened). */
export function hardening(b: Bench, z0: number, z1: number, y0: number, y1: number, half: number): void {
  for (const s of [-1, 1])
    plate(
      b,
      [
        [z0, y0],
        [z1, y0],
        [z1, y1],
        [z0 + 0.01, y1],
      ],
      s * (half + 0.0022),
      0.004,
      '#5a5c58',
      [
        [z0 + 0.008, y0 + 0.006],
        [z1 - 0.008, y0 + 0.006],
        [z1 - 0.008, y1 - 0.006],
        [z0 + 0.016, y1 - 0.006],
      ],
      undefined,
      'metal',
    );
  b.on('metal').rbox(0, y1 + 0.002, (z0 + z1) / 2, half * 2 + 0.01, 0.004, z1 - z0, 0.0015, '#55574f', {}, 1);
}

/** Exposed trigger tuning: set screw and a spring behind the blade (hair trigger). */
export function hairTrigger(b: Bench, t: V3): void {
  const met = b.on('metal');
  rod(met, addv(t, [0, 0.006, 0.006]), addv(t, [0, 0.006, 0.03]), 0.0018, 0.0018, '#c8b070', 6);
  if (b.fp) sweep(met, helix(addv(t, [0, 0.014, 0.004]), [0, 0, 1], 0.0028, 0.02, 5, 8), 0.0007, '#c0c0b8', 4, 1);
  met.rbox(t[0], t[1] + 0.006, t[2] + 0.033, 0.008, 0.008, 0.006, 0.001, COL.brass, {}, 1);
  chip(b.lit('#e0b040'), t[0], t[1] - 0.004, t[2] - 0.0045, 0.0062, 0.003, 0.001, '#fff');
}

/** Wrapped grip: cord wound round a grip whose centre line runs from a to c. */
export function cordWrap(b: Bench, a: V3, c: V3, r: number, color = COL.cord): void {
  if (!b.fp) return rod(b.on('cloth'), a, c, r, r, color, b.n(12));
  const d: V3 = [c[0] - a[0], c[1] - a[1], c[2] - a[2]];
  const len = Math.hypot(d[0], d[1], d[2]);
  wrap(b.on('cloth'), a, d, r, len, Math.round(len / 0.006), color, b.n(16), 0.0016);
}

/** Overcharge: a second coil, a heat sink and a warning stripe. */
export function overcharge(b: Bench, at: V3, r: number, len: number): void {
  coil(b, addv(at, [0, 0, 0]), [0, 0, -1], r, len, Math.round(len / 0.006), 0.0019);
  const met = b.on('metal');
  for (let i = 0; i < (b.fp ? 6 : 3); i++) met.rbox(at[0], at[1] + r + 0.006, at[2] - 0.01 - i * (len / 6), 0.03, 0.01, 0.003, 0.001, '#9aa0a4', {}, 1);
  b.on('paint').rbox(at[0], at[1] - r - 0.004, at[2] - len / 2, 0.02, 0.004, len * 0.8, 0.001, COL.yellow, {}, 1);
  b.lit('#ff9a40', 0.9).tube(at[0], at[1], at[2] - len / 2, r * 0.55, r * 0.55, len * 0.9, '#fff', { rot: [PI / 2, 0, 0] }, b.n(10));
}

/** Capacitor bank: three cans zip-tied to the side, cabled forward. */
export function capacitors(b: Bench, at: V3, len: number, side = 1): void {
  for (let i = 0; i < 3; i++) {
    const p: V3 = [at[0] + side * (0.004 + (i % 2) * 0.012), at[1] + (i - 1) * 0.017, at[2]];
    zrod(b.on('metal'), p[0], p[1], p[2], p[2] - len, 0.0085, 0.0085, i === 1 ? '#3a5a7a' : '#6a7078', b.n(14));
    if (b.fp) zrod(b.on('plastic'), p[0], p[1], p[2] - len, p[2] - len - 0.003, 0.0075, 0.0075, '#1a1a1a', 12);
  }
  for (const f of [0.25, 0.75]) ring(b.on('plastic'), [at[0] + side * 0.01, at[1], at[2] - len * f], [0, 0, 1], 0.03, 0.0015, '#e8e4d8', b.n(16), [0.75, 1, 1]);
  wire(b, [[at[0] + side * 0.004, at[1] + 0.017, at[2] - len - 0.004], [at[0] + side * 0.006, at[1] + 0.03, at[2] - len - 0.03], [at[0], at[1] + 0.03, at[2] - len - 0.06]], '#8a2a1e', 0.002);
}

/** Barbs: a ring of backward hooks. */
export function barbs(b: Bench, at: V3, dir: V3, r: number, n = 3, into?: THREE.Object3D): void {
  const d = new THREE.Vector3(...dir).normalize();
  const u = new THREE.Vector3(0, 1, 0);
  if (Math.abs(d.y) > 0.9) u.set(1, 0, 0);
  const v = new THREE.Vector3().crossVectors(d, u).normalize();
  u.crossVectors(v, d).normalize();
  const met = b.on('metal', into);
  for (let i = 0; i < n; i++) {
    const a = (i / n) * PI * 2;
    const o = u.clone().multiplyScalar(Math.cos(a)).addScaledVector(v, Math.sin(a));
    const p = addv(at, [o.x * r, o.y * r, o.z * r]);
    const q = addv(addv(p, [o.x, o.y, o.z], 0.016), [d.x, d.y, d.z], -0.026);
    rod(met, p, q, 0.0032, 0.0006, '#c9c9c0', b.n(8));
  }
}

/** Shock coil with glowing electrodes around an axis (built into `into`). */
export function shockCoil(b: Bench, at: V3, dir: V3, r: number, into?: THREE.Object3D, big = false): void {
  const d: V3 = dir;
  coil(b, at, d, r + 0.004, big ? 0.05 : 0.03, big ? 9 : 6, 0.0018, into);
  ring(b.lit('#7ff0ff', 0.85, into), addv(at, d, big ? 0.055 : 0.034), d, r + 0.006, 0.0025, '#fff', b.n(16));
}

/** Grip of a rifle stock or pistol, wrapped with tape to cover what was carved into the scan. */
export function tapeBand(b: Bench, a: V3, c: V3, r: number, scale: V3, color = COL.tape): void {
  const d: V3 = [c[0] - a[0], c[1] - a[1], c[2] - a[2]];
  const len = Math.hypot(d[0], d[1], d[2]);
  if (!b.fp) return alathe(b.on('cloth'), [[r - 0.002, 0], [r, 0.002], [r, len - 0.002], [r - 0.002, len]], a, d, color, b.n(12), { scale });
  const n = Math.max(3, Math.round(len / 0.007));
  const pts: [number, number][] = [[r - 0.002, 0]];
  for (let i = 0; i <= n * 2; i++) pts.push([r + (i % 2 ? 0.0007 : -0.0002), (i / (n * 2)) * len]);
  pts.push([r - 0.002, len]);
  alathe(b.on('cloth'), pts, a, d, color, b.n(16), { scale });
}

export { WUV };
