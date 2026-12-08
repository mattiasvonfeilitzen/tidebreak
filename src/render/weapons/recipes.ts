/**
 * How each weapon is kitbashed: which scanned parts (scripts/assets/weapons/
 * sources.mjs) go where, the procedural scrap that holds them together, and
 * what every mod changes. Each recipe consults `b.has(visual)` for the mods
 * it supports; tests/weaponParts.test.ts checks that every mod is handled.
 *
 * Part coordinates (PART_INFO) are in a shared weapon space with the bore of
 * the bore-aligned sources at y = 0; the sci-fi source (ar_*) has its bore
 * at y = AY, so its parts are lowered by AY.
 */
import * as THREE from 'three';
import { addv, alathe, attachHand, chip, fistArm, gripOutline, helix, leftCradle, leftPost, rod, roundPoly, screw, wrap, zrod, type P2, type V3 } from '../models/weapons';
import type { Bench } from './bench';
import type { GeoBuilder } from '../GeoBuilder';
import { COL, WUV, slab, sweep, ring, triggerGroup, barbs, bolt, calibration, capacitors, cell, cellPack, choke, clamp, compensator, cordWrap, drum, extension, hairTrigger, hardening, overcharge, plate, recoilStock, reflex, scope, shockCoil, suppressor, tape, tapeBand, twinMag, wire, woodStock } from './bits';

const PI = Math.PI;
/** Bore height of the ar_* parts in their own space. */
const AY = 0.074;
const ar = (x: number, y: number, z: number): V3 => [x, y - AY, z];

/** Shared muzzle mods for a single bore ending at `at` with radius r. */
function muzzleMods(b: Bench, at: V3, r: number, len = 0.14): void {
  b.muzzle = at;
  let m = at;
  if (b.has('longBarrel')) {
    extension(b, m, r, len);
    m = b.muzzle;
  } else if (b.has('portedBarrel')) {
    extension(b, m, r, len, true);
    m = b.muzzle;
  }
  if (b.has('suppressor')) suppressor(b, m, r);
  else if (b.has('compensator')) compensator(b, m, r);
  else if (b.has('choke')) choke(b, m, r);
}

/** Front post and rear notch. */
function irons(b: Bench, front: V3, rear: V3): void {
  const met = b.on('metal');
  met.rbox(front[0], front[1] + 0.006, front[2], 0.004, 0.012, 0.01, 0.001, '#2a2c2c', {}, 1);
  for (const s of [-1, 1]) met.rbox(rear[0] + s * 0.005, rear[1] + 0.006, rear[2], 0.004, 0.012, 0.008, 0.001, '#2a2c2c', {}, 1);
  if (b.fp) b.lit('#f0d050').sphere(front[0], front[1] + 0.0115, front[2] + 0.004, 0.0014, '#fff', {}, 6);
  b.sight ??= front[1] + 0.011;
}

/** Sight mods on a rail whose top is at `base`. */
function sightMods(b: Bench, base: V3, scopeLen = 0.24): boolean {
  if (b.has('scope')) {
    scope(b, base, scopeLen);
    return true;
  }
  if (b.has('reflex')) {
    reflex(b, base);
    return true;
  }
  return false;
}

/** Pistol grip of rubber-dipped sheet metal (no grip in the scans we can show). */
function slabGrip(b: Bench, GP: V3, rake: number, color = '#1d1e1c', len = 0.115, depth = 0.04): void {
  slab(b.on('rubber'), gripOutline(GP, rake, len, depth), 0, 0.034, color, 0.006);
  if (b.has('wrappedGrip')) cordWrap(b, addv(GP, [0, Math.cos(rake) * 0.045, -Math.sin(rake) * 0.045]), addv(GP, [0, -Math.cos(rake) * 0.05, Math.sin(rake) * 0.05]), 0.022, COL.cord);
}

// ================================================================ pistols

/** Pipe pistol: the scanned revolver's frame, cylinder and grip, a galvanised pipe for a barrel. */
function pipePistol(b: Bench): void {
  b.fpShift = [0, 0, -0.12];
  const S = 1.15;
  const P = (x: number, y: number, z: number): V3 => [x * S, y * S, z * S];
  b.part('rv_frame', { scale: S });
  // The cylinder is the magazine: a bigger one is welded up from two.
  b.part('rv_cylinder', { scale: S });
  // Grip: plates over the carved scan, or cord with the wrap mod.
  b.part('rv_grip', { scale: S });
  const g0 = P(0, -0.04, 0.142),
    g1 = P(0, -0.118, 0.172);
  if (b.has('wrappedGrip')) cordWrap(b, g0, g1, 0.026, COL.cord);
  else tapeBand(b, g0, g1, 0.024, [1, 1, 1.25], COL.tape);
  const T = b.grip(P(0, -0.072, 0.16), 0.42);
  // Galvanised pipe barrel, union nut and coupler.
  const met = b.on('metal');
  const R = 0.0165;
  zrod(met, 0, 0, 0.062, -0.25, R, R, COL.galv, b.n(16));
  zrod(met, 0, 0, -0.238, -0.28, 0.0205, 0.0205, COL.galv, b.n(16));
  zrod(met, 0, 0, 0.058, 0.03, 0.021, 0.021, '#8e908a', b.n(6));
  if (b.fp) for (const z of [-0.238, -0.28]) met.torus(0, 0, z, 0.0204, 0.0016, COL.steel, {}, 16);
  // Strap under the barrel, bolted to the frame and clamped on.
  plate(b, [[-0.2, -0.0175], [0.05, -0.0175], [0.06, -0.03], [0.05, -0.036], [-0.2, -0.026]], 0, 0.012, '#4a4438', [], undefined, 'metal');
  for (const z of [-0.06, -0.17]) clamp(b, [0, -0.004, z], [0, 0, 1], 0.0185);
  tape(b, [0, 0, -0.11], [0, 0, -1], R + 0.0004, 0.04, COL.tapeGrey);
  irons(b, [0, R, -0.26], [0, 0.0215, 0.045]);
  b.sight = R + 0.011;
  // Receiver work.
  if (b.has('calibratedReceiver')) calibration(b, P(0.023, -0.03, 0.09), 1);
  if (b.has('hardenedReceiver')) {
    plate(b, [[0.035, 0.019], [0.13, 0.019], [0.13, 0.03], [0.035, 0.03]], 0, 0.03, '#5a5c58', [[0.045, 0.024], [0.12, 0.024]], undefined, 'metal');
    hardening(b, 0.05, 0.14, -0.08, -0.045, 0.026);
  }
  if (b.has('autoReceiver')) {
    // Clockwork drive on the left: spring barrel, gear and a selector lever.
    const pnt = b.on('paint');
    pnt.rbox(-0.036, -0.018, 0.09, 0.016, 0.04, 0.06, 0.004, '#5b3a24', {}, 2);
    pnt.tube(-0.046, -0.018, 0.09, 0.016, 0.016, 0.006, '#2e2a24', { rot: [0, 0, PI / 2] }, b.n(16));
    if (b.fp) for (let i = 0; i < 10; i++) {
      const a = (i / 10) * PI * 2;
      met.rbox(-0.049, -0.018 + Math.cos(a) * 0.016, 0.09 + Math.sin(a) * 0.016, 0.004, 0.004, 0.004, 0.0005, '#8a8a80', { rot: [a, 0, 0] }, 1);
    }
    rod(met, [-0.044, 0.0, 0.11], [-0.044, 0.02, 0.125], 0.0022, 0.0022, '#b0302a', 6);
    wire(b, [[-0.03, 0.002, 0.066], [-0.022, 0.012, 0.04], [-0.012, 0.018, 0.03]], '#2a2a2a', 0.0016);
  }
  // Magazines: a spring-fed tube under the barrel (big) or a spare cylinder on a clip (quick).
  if (b.has('bigMag')) {
    zrod(met, 0, -0.04, 0.035, -0.19, 0.011, 0.011, COL.galv, b.n(14));
    zrod(met, 0, -0.04, -0.19, -0.2, 0.012, 0.012, '#5a5c58', b.n(14));
    for (const z of [-0.03, -0.14]) clamp(b, [0, -0.022, z], [0, 0, 1], 0.03, { housing: [0, -1, 0] });
  } else if (b.has('quickMag')) {
    b.part('rv_cylinder', { at: [-0.048, 0.016, -0.05], scale: S });
    b.on('metal').rbox(-0.03, 0.0, 0.01, 0.006, 0.012, 0.03, 0.002, '#4a4c48', {}, 1);
    tape(b, [-0.048, 0.0, -0.07], [0, 0, -1], 0.031, 0.012, COL.tapeRed);
  }
  if (b.has('braceStock')) {
    // Brace: the sci-fi butt pad (×0.8, z 0.233 … 0.375) hung behind the grip on a
    // steel strap bolted into the frame and a strut from the grip heel.
    b.part('ar_butt', { at: [0, -0.094, 0.007], scale: 0.8, tint: '#2c2e2a' });
    met.rbox(0, -0.008, 0.195, 0.014, 0.012, 0.13, 0.003, '#3a3c3a', {}, 1);
    for (const z of [0.15, 0.255]) screw(met, [0.0075, -0.008, z], [1, 0, 0], 0.0026);
    rod(met, [0, -0.13, 0.2], [0, -0.115, 0.26], 0.0055, 0.0055, '#3a3c3a', b.n(8));
    b.on('metal').rbox(0, -0.13, 0.203, 0.02, 0.014, 0.016, 0.003, '#4a4c48', {}, 1);
  }
  if (!sightMods(b, [0, R, -0.03])) b.sight = R + 0.011;
  triggerGroup(met, T, '#4a4a44', false);
  muzzleMods(b, [0, 0, -0.28], 0.0205);
}

/** Rivet pistol: the scanned pistol's slide and frame, a rivet nose, a compressor and a cordless battery. */
function rivetPistol(b: Bench): void {
  const S = 1.15;
  const slide = b.sub('slide');
  b.part('p35_slide', { scale: S, into: slide });
  b.part('p35_frame', { scale: S });
  const GP: V3 = [0, -0.088, -0.012];
  const T = b.grip(GP, 0.18);
  slabGrip(b, GP, 0.18, '#222321');
  // Cordless tool battery under the grip.
  const pla = b.on('plastic');
  pla.rbox(0, -0.166, 0.004, 0.062, 0.044, 0.1, 0.008, '#2b2d2f', {}, 2);
  pla.rbox(0, -0.145, 0.004, 0.056, 0.006, 0.09, 0.002, COL.yellow, {}, 1);
  if (b.fp) for (let i = 0; i < 3; i++) b.lit('#7aff6a').sphere(0.0315, -0.166, -0.02 + i * 0.01, 0.002, '#fff', {}, 6);
  wire(b, [[0.026, -0.15, -0.03], [0.03, -0.1, -0.075], [0.026, -0.03, -0.1]], '#8a2a1e', 0.002);
  // Compressor cylinder clamped under the dust cover.
  const met = b.on('metal');
  zrod(b.on('paint'), 0, -0.052, -0.06, -0.21, 0.016, 0.016, '#c23a22', b.n(16));
  for (const z of [-0.09, -0.18]) clamp(b, [0, -0.052, z], [0, 0, 1], 0.016, { housing: [0, -1, 0] });
  // Rivet nose and mandrel.
  zrod(met, 0, 0.002, -0.228, -0.27, 0.013, 0.009, '#55595c', b.n(16));
  zrod(met, 0, 0.002, -0.27, -0.3, 0.0055, 0.004, COL.brass, b.n(12));
  // Strip of rivets fed in from the left.
  const strip = b.sub('mag');
  const rivets = (dx: number) => {
    b.on('metal', strip).rbox(-0.028 - dx, 0.004, -0.16, 0.004, 0.016, 0.09, 0.0015, '#6a6c68', {}, 1);
    if (b.fp) for (let i = 0; i < 8; i++) b.on('metal', strip).tube(-0.034 - dx, 0.004, -0.2 + i * 0.011, 0.0032, 0.0032, 0.006, COL.brass, { rot: [0, 0, PI / 2] }, 8);
  };
  if (b.has('bigMag')) drum(b, [-0.045, 0.0, -0.15], 0.034, 0.03);
  else if (b.has('quickMag')) twinMag(b, (dx) => rivets(dx), [-0.03, 0.02, -0.16], 0.03);
  else rivets(0);
  if (b.has('longBarrel')) {
    zrod(met, 0, 0.002, -0.27, -0.37, 0.009, 0.008, '#55595c', b.n(14));
    clamp(b, [0, 0.002, -0.31], [0, 0, 1], 0.009);
    zrod(met, 0, 0.002, -0.37, -0.39, 0.0045, 0.004, COL.brass, b.n(12));
    b.muzzle = [0, 0.002, -0.39];
  } else b.muzzle = [0, 0.002, -0.3];
  if (b.has('calibratedReceiver')) calibration(b, [0.017, -0.002, -0.1], 1);
  if (b.has('hardenedReceiver')) hardening(b, -0.2, -0.02, -0.01, 0.016, 0.016);
  if (b.has('hairTrigger')) hairTrigger(b, T);
  if (!sightMods(b, [0, 0.0195, -0.07])) b.sight = 0.024;
}

/** Plasma pistol: white shell, copper coils round a glowing core, the sci-fi trigger and charging rail. */
function plasmaPistol(b: Bench): void {
  const pla = b.on('plastic'),
    met = b.on('metal');
  // Grip top seated 5 mm into the shell's underside.
  const GP: V3 = [0, -0.082, 0.04];
  const T = b.grip(GP, 0.28);
  slab(pla, roundPoly([[-0.13, -0.026], [-0.13, 0.024], [-0.05, 0.04, 0.03], [0.06, 0.036, 0.02], [0.08, 0.012], [0.07, -0.03], [0.0, -0.034]], 0.01), 0, 0.056, COL.white, 0.012);
  slabGrip(b, GP, 0.28, '#2c3236');
  b.part('ar_charge', { at: ar(0, 0.012, -0.05), tint: '#3a4044' });
  // Accelerator: copper coils on a glass tube with a glowing core between rails.
  b.lit('#7fffd0').tube(0, 0, -0.195, 0.006, 0.006, 0.13, '#fff', { rot: [PI / 2, 0, 0] }, b.n(12));
  zrod(b.on('glass'), 0, 0, -0.13, -0.258, 0.011, 0.011, '#9fe8e0', b.n(18));
  for (let i = 0; i < 4; i++) ring(met, [0, 0, -0.15 - i * 0.03], [0, 0, 1], 0.0145, 0.0034, COL.copper, b.n(18));
  for (const y of [-0.019, 0.019]) slab(met, [[-0.26, y - 0.004], [-0.12, y - 0.004], [-0.12, y + 0.004], [-0.26, y + 0.004]], 0, 0.016, '#9aa4a8', 0.002);
  zrod(met, 0, 0, -0.255, -0.27, 0.017, 0.015, '#5e686c', b.n(16));
  // Power: a salvaged cell taped to the side.
  cell(b, [0.034, -0.006, 0.02], [0, 0, -1], 0.011, 0.08, '#3a5a7a');
  tape(b, [0.034, -0.006, -0.015], [0, 0, -1], 0.0115, 0.02, COL.tapeGrey);
  wire(b, [[0.034, -0.006, -0.065], [0.026, 0.006, -0.1], [0.012, 0.012, -0.13]], '#8a2a1e', 0.0018);
  if (b.has('overcharge')) overcharge(b, [0, 0, -0.135], 0.018, 0.12);
  if (b.has('capacitor')) capacitors(b, [-0.03, 0.0, 0.03], 0.09, -1);
  b.muzzle = [0, 0, -0.27];
  if (b.has('longBarrel')) {
    for (let i = 0; i < 3; i++) ring(met, [0, 0, -0.28 - i * 0.025], [0, 0, 1], 0.0145, 0.0034, COL.copper, b.n(18));
    zrod(b.on('glass'), 0, 0, -0.27, -0.35, 0.011, 0.011, '#9fe8e0', b.n(18));
    zrod(met, 0, 0, -0.345, -0.36, 0.017, 0.015, '#5e686c', b.n(16));
    for (const y of [-0.019, 0.019]) slab(met, [[-0.36, y - 0.004], [-0.26, y - 0.004], [-0.26, y + 0.004], [-0.36, y + 0.004]], 0, 0.012, '#7a8488', 0.002);
    b.muzzle = [0, 0, -0.36];
  }
  if (!sightMods(b, [0, 0.04, -0.01])) irons(b, [0, 0.023, -0.24], [0, 0.04, 0.04]);
  triggerGroup(met, T, '#3a4246', true, 0.03);
}

// ================================================================ long guns on the scanned long gun

/** Barrel squeeze for a sawn-off barrel (the scan is uniform along its length). */
const sawn = (b: Bench, f = 0.58) => (b.has('sawnBarrel') ? f : 1);

/** Stock options for guns built on the scanned shoulder stock. Returns the grip to hold. */
function longStock(b: Bench, wristY = 0, at = 0.149): { GP: V3; rake: number; pistol: boolean } {
  if (b.has('recoilStock')) {
    recoilStock(b, [0, -0.01 + wristY, at]);
    const GP: V3 = [0, -0.085 + wristY, at - 0.03];
    slabGrip(b, GP, 0.28, '#222321');
    return { GP, rake: 0.28, pistol: true };
  }
  b.part('sg_stock', { at: [0, wristY, at - 0.149] });
  // Tape over the wrist (and the carving on it).
  tapeBand(b, [0, -0.04 + wristY, at + 0.005], [0, -0.06 + wristY, at + 0.075], 0.021, [0.8, 1, 1.25], COL.tape);
  if (b.has('fullStock')) {
    // Cheek riser and a rubber recoil pad screwed on.
    slab(b.on('wood'), roundPoly([[at + 0.1, -0.016 + wristY], [at + 0.3, -0.03 + wristY], [at + 0.3, -0.06 + wristY], [at + 0.1, -0.04 + wristY]], 0.01), -0.004, 0.036, COL.woodD, 0.008, {}, [0, 0, 0], WUV);
    b.on('rubber').rbox(0, -0.085 + wristY, at + 0.322, 0.044, 0.14, 0.02, 0.006, COL.rubber, { rot: [0.2, 0, 0] }, 1);
    for (const z of [at + 0.15, at + 0.25]) bolt(b, -0.03 + wristY, z, 0.02);
  }
  return { GP: [0, -0.05 + wristY, at + 0.04], rake: 1.0, pistol: false };
}

/** Hunting rifle: the long gun's octagon barrel, fore-end and stock on a home-made bolt action. */
function huntingRifle(b: Bench): void {
  b.fpShift = [0, 0, -0.13];
  const f = sawn(b);
  // Sawn off at the muzzle: scale about the breech (z 0.031) so the barrel stays in the receiver.
  const bz = 0.031 * (1 - f);
  b.part('sg_barrel', { at: [0, 0, bz], scale: [1, 1, f] });
  b.part('sg_forend', { at: [0, 0, bz], scale: [1, 1, f] });
  if (f < 1) tape(b, [0, 0, -0.625 * f + bz + 0.02], [0, 0, -1], 0.0135, 0.016, COL.tapeRed);
  const met = b.on('metal'),
    pnt = b.on('paint');
  // Bolt action: a steel tube receiver bedded in a wood block where the lock was.
  zrod(pnt, 0, 0, 0.03, 0.155, 0.0165, 0.0165, COL.blued, b.n(16));
  alathe(pnt, [[0.0165, 0], [0.015, 0.008], [0.008, 0.013], [0, 0.014]], [0, 0, 0.155], [0, 0, 1], COL.blued, b.n(16));
  slab(b.on('wood'), roundPoly([[0.025, -0.012], [0.16, -0.012], [0.16, -0.05], [0.12, -0.05], [0.025, -0.045]], 0.006), 0, 0.034, COL.wood, 0.006, {}, [0, 0, 0], WUV);
  if (b.fp) chip(pnt, 0.0158, 0.004, 0.075, 0.003, 0.014, 0.045, '#0c0d0e');
  const bolt_ = b.sub('slide');
  rod(b.on('metal', bolt_), [0.012, 0.004, 0.13], [0.042, -0.012, 0.142], 0.0035, 0.0032, '#6d7276', b.n(8));
  b.on(b.unique ? 'paint' : 'metal', bolt_).sphere(0.046, -0.015, 0.144, 0.008, b.unique ? '#8a1e18' : '#6d7276', {}, b.n(12));
  const st = longStock(b, 0, 0.16);
  const T = b.grip(st.GP, st.rake);
  if (b.hands) leftCradle(b.g, [0, -0.022, -0.24 * f], 0.019);
  triggerGroup(met, st.pistol ? T : [0, -0.052, 0.13], '#2a2c2e', true, 0.035);
  // Magazine: a small box, a drum, or two taped boxes.
  const box = (dx: number) => b.on('metal').rbox(dx * 0.9, -0.058, 0.08, 0.024, 0.03, 0.05, 0.003, '#2b2e30', {}, 1);
  if (b.has('bigMag')) drum(b, [0, -0.09, 0.08], 0.042, 0.04);
  else if (b.has('quickMag')) twinMag(b, (dx) => box(dx), [0, -0.045, 0.08], 0.03);
  else box(0);
  if (b.has('calibratedReceiver')) calibration(b, [0.018, -0.002, 0.1], 1);
  if (b.has('hardenedReceiver')) hardening(b, 0.03, 0.16, -0.045, -0.014, 0.017);
  if (b.has('hairTrigger')) hairTrigger(b, T);
  // Default glass is a short salvaged scope; the scope mod a long one with a sunshade.
  if (b.has('reflex')) reflex(b, [0, 0.0165, 0.08]);
  else if (b.has('scope')) scope(b, [0, 0.0165, 0.07], 0.34, 0.036);
  else {
    const sc = b.sub('scope');
    const sk = b.on('paint', sc);
    zrod(sk, 0, 0.044, 0.15, -0.03, 0.011, 0.011, '#1c1f21', b.n(16));
    alathe(sk, [[0.011, 0], [0.016, 0.02], [0.016, 0.03]], [0, 0.044, -0.03], [0, 0, -1], '#1c1f21', b.n(16));
    for (const z of [0.12, 0.02]) b.on('metal', sc).rbox(0, 0.03, z, 0.01, 0.02, 0.01, 0.002, '#3a3d3f', {}, 1);
    if (b.fp) zrod(b.lit('#5fc8e8', 0.8, sc), 0, 0.044, -0.0615, -0.0625, 0.015, 0.015, '#fff', 14);
    b.sight = 0.044;
  }
  if (!b.has('scope') && !b.has('reflex')) irons(b, [0, 0.013, -0.6 * f], [0, 0.017, -0.05]);
  if (b.unique) {
    // Sista ordet: brass bands, a red bolt knob and a tally of notches in the fore-end.
    for (const z of [-0.12, -0.3]) ring(met, [0, -0.004, z * f], [0, 0, 1], 0.0175, 0.0022, COL.brass, b.n(18), [1, 1.3, 1.6]);
    if (b.fp) for (let i = 0; i < 6; i++) chip(b.on('wood'), 0.016, -0.03, -0.05 - i * 0.008, 0.002, 0.012, 0.0018, '#1a0e06');
    sweep(b.on('cloth'), [[0.02, -0.03, 0.16], [0.03, -0.07, 0.18], [0.028, -0.1, 0.2]], 0.0016, '#8a2a1e', 5, 6);
    b.on('plastic').sphere(0.028, -0.104, 0.2, 0.007, '#d8d0b8', { scale: [0.6, 1.4, 0.6] }, 8);
  }
  muzzleMods(b, [0, 0, -0.625 * f + bz], 0.0125);
}

/**
 * Over-and-under shotgun: two copies of the scanned barrel stacked and
 * soldered, a sci-fi butt plate and a pistol-grip wrist on the scanned lock,
 * the scanned stock only as an option.
 */
function shotgun(b: Bench): void {
  b.fpShift = [0, 0, -0.12];
  const f = sawn(b, 0.55);
  const D = 0.031;
  // Sawn off at the muzzle: scale about the breech (z 0.031) so the barrels stay in the lock.
  const bz = 0.031 * (1 - f);
  b.part('sg_barrel', { at: [0, 0, bz], scale: [1, 1, f] });
  b.part('sg_barrel', { at: [0, -D, bz], scale: [-1, 1, f] });
  b.part('sg_forend', { at: [0, -D + 0.002, 0.031 * 0.75 * (1 - f)], scale: [1.25, 1.1, f * 0.75] });
  b.part('sg_lock', { at: [0, -0.004, 0] });
  const met = b.on('metal');
  // Solder rib between the barrels and bands round both.
  for (const s of [-1, 1]) met.rbox(s * 0.0085, -D / 2, -0.3 * f, 0.004, 0.012, 0.6 * f, 0.001, '#3a3c3a', {}, 1);
  for (const z of [-0.08, -0.52 * f]) ring(met, [0, -D / 2, z], [0, 0, 1], 0.017, 0.0022, b.unique ? COL.brass : '#7a7c76', b.n(18), [1.05, 1.95, 2.2]);
  if (f < 1) tape(b, [0, -D / 2, -0.625 * f + bz + 0.03], [0, 0, -1], 0.022, 0.02, COL.tapeRed);
  let GP: V3, rake: number;
  if (b.has('fullStock')) {
    const st = longStock(b, -0.004, 0.149);
    GP = st.GP;
    rake = st.rake;
  } else if (b.has('recoilStock')) {
    const st = longStock(b, -0.004, 0.149);
    GP = st.GP;
    rake = st.rake;
  } else {
    // Short pistol-grip stock: a wood grip block, two tubes and the sci-fi butt plate.
    GP = [0, -0.085, 0.175];
    rake = 0.38;
    slab(b.on('wood'), gripOutline(GP, rake, 0.12, 0.044), 0, 0.034, COL.wood, 0.006, {}, [0, 0, 0], WUV);
    slab(b.on('wood'), roundPoly([[0.14, -0.008], [0.2, -0.012], [0.2, -0.05], [0.14, -0.05]], 0.006), 0, 0.036, COL.wood, 0.006, {}, [0, 0, 0], WUV);
    for (const y of [-0.016, -0.062]) zrod(met, 0, y, 0.19, 0.33, 0.0065, 0.0065, '#3c3f40', b.n(10));
    b.part('ar_butt', { at: ar(0, -0.035, 0.03), scale: [0.9, 0.75, 0.8], tint: '#2c2e2a' });
    tape(b, [0, -0.016, 0.24], [0, 0, 1], 0.0072, 0.04, COL.tapeGrey);
  }
  const T = b.grip(GP, rake);
  if (b.hands) leftCradle(b.g, [0, -0.04, -0.22 * f], 0.022);
  if (b.has('calibratedReceiver')) calibration(b, [0.04, -0.02, 0.09], 1);
  if (b.has('hardenedReceiver')) hardening(b, 0.03, 0.15, -0.075, -0.02, 0.03);
  if (b.has('hairTrigger')) hairTrigger(b, T);
  irons(b, [0, 0.015, -0.6 * f], [0, 0.017, 0.02]);
  if (b.unique) {
    // Gamla Bettan: brass bands, a leather sleeve of red shells on the stock and warning tape.
    b.on('leather').rbox(0.026, -0.03, 0.25, 0.012, 0.045, 0.09, 0.004, '#4a2e1c', {}, 1);
    for (let i = 0; i < 4; i++) b.on('paint').tube(0.034, -0.03, 0.217 + i * 0.022, 0.0085, 0.0085, 0.03, '#b02a1e', {}, b.n(10));
    tape(b, [0, -D / 2, -0.2 * f], [0, 0, -1], 0.024, 0.02, '#c8a020');
  }
  // Muzzle devices cover both bores.
  const mz = -0.625 * f + bz;
  if (b.has('longBarrel')) {
    for (const y of [0, -D]) zrod(met, 0, y, mz + 0.015, mz - 0.14, 0.012, 0.0115, COL.galv, b.n(14));
    clamp(b, [0, -D / 2, mz - 0.07], [0, 0, 1], 0.026);
    b.muzzle = [0, 0, mz - 0.14];
  } else b.muzzle = [0, 0, mz];
  const m = b.muzzle;
  if (b.has('choke')) {
    for (const y of [0, -D]) alathe(met, [[0.009, 0], [0.0135, 0.002], [0.0135, 0.02], [0.016, 0.04], [0.012, 0.042]], [0, y, m[2]], [0, 0, -1], '#5d5f58', b.n(16));
    b.muzzle = [0, 0, m[2] - 0.042];
  } else if (b.has('compensator')) {
    met.rbox(0, -D / 2, m[2] - 0.025, 0.034, 0.064, 0.05, 0.006, '#4a4c48', {}, 2);
    if (b.fp) for (let i = 0; i < 3; i++) for (const s of [-1, 1]) chip(met, s * 0.017, -D / 2, m[2] - 0.01 - i * 0.014, 0.003, 0.05, 0.006, '#0b0b0a');
    b.muzzle = [0, 0, m[2] - 0.05];
  }
}

// ================================================================ the pistol action as a machine pistol

/** SMG: the scanned pistol's action lengthened with the sci-fi shroud, magazine and a wire stock. */
function smg(b: Bench): void {
  const S = 1.25;
  const slide = b.sub('slide');
  b.part('p35_slide', { scale: S, into: slide });
  b.part('p35_frame', { scale: S });
  const zs = 0.6 * sawn(b, 0.55);
  // ar_shroud spans z −0.389 … −0.06 around the bore.
  const shroudBack = -0.2 * S;
  b.part('ar_shroud', { at: [0, -AY * 0.55, shroudBack + 0.06 * zs], scale: [0.55, 0.55, zs], tint: b.unique ? '#2a3640' : '#34372f' });
  const front = shroudBack - 0.329 * zs;
  const met = b.on('metal');
  zrod(met, 0, 0, shroudBack + 0.01, front - 0.015, 0.008, 0.008, COL.blued, b.n(12));
  clamp(b, [0, 0, shroudBack - 0.004], [0, 0, 1], 0.019);
  // Welded magazine well under the dust cover and the scanned magazine.
  b.on('metal').rbox(0, -0.045, -0.17, 0.026, 0.036, 0.05, 0.003, '#2b2d2b', {}, 1);
  const mag = b.sub('mag');
  const magAt = (dx: number) => b.part('ar_mag', { at: [dx, -0.06 - 0.012 * 0.85, -0.17 + 0.01 * 0.85], scale: [0.9, 0.85, 0.85], tint: '#2a2c2a', into: mag });
  if (b.has('bigMag')) drum(b, [0, -0.11, -0.17], 0.05, 0.046);
  else if (b.has('quickMag')) twinMag(b, (dx) => magAt(-dx), [0, -0.06, -0.17], 0.18);
  else magAt(0);
  const GP: V3 = [0, -0.082, 0.0];
  const T = b.grip(GP, 0.2);
  slabGrip(b, GP, 0.2, '#1e1f1d');
  if (b.hands) leftCradle(b.g, [0, -0.03, -0.3], 0.02);
  void T;
  // Stock: folding wire by default.
  if (b.has('fullStock')) woodStock(b, [0, -0.01, 0.02], -0.03);
  else if (b.has('recoilStock')) recoilStock(b, [0, -0.0, 0.01]);
  else {
    for (const s of [-1, 1]) sweep(met, [[s * 0.016, -0.0, 0.0], [s * 0.017, -0.01, 0.12], [s * 0.017, -0.03, 0.24]], 0.0035, '#3a3d40', b.n(8), 8);
    rod(met, [-0.017, -0.03, 0.24], [0.017, -0.03, 0.24], 0.0038, 0.0038, '#3a3d40', b.n(8));
    b.on('rubber').rbox(0, -0.045, 0.245, 0.044, 0.05, 0.014, 0.006, COL.rubber, {}, 2);
  }
  if (b.has('calibratedReceiver')) calibration(b, [0.02, -0.03, -0.12], 1);
  if (b.has('hardenedReceiver')) hardening(b, -0.25, -0.02, -0.012, 0.02, 0.018);
  if (!sightMods(b, [0, 0.021, -0.12])) irons(b, [0, 0.03, front + 0.02], [0, 0.021, -0.02]);
  if (b.unique) {
    // Tyst vatten: an integral can wound with net cord, blue-grey paint.
    suppressor(b, [0, 0, front - 0.015], 0.008, 0.15);
    if (b.fp) for (let i = 0; i < 6; i++) ring(b.on('cloth'), [0, 0, front - 0.04 - i * 0.02], [0.3, 0, 1], 0.026, 0.0009, '#5a6a6a', 12);
    if (b.has('suppressor')) return;
  }
  muzzleMods(b, b.unique ? b.muzzle : [0, 0, front - 0.015], 0.008);
}

// ================================================================ the sci-fi receiver

/** Battle rifle: the sci-fi receiver with a heavy steel barrel, taped handguard and scrap plates. */
function battleRifle(b: Bench): void {
  b.fpShift = [0, 0, -0.13];
  const tint = '#4c5240';
  b.part('ar_lower', { at: ar(0, 0, 0), tint });
  b.part('ar_cover', { at: ar(0, 0, 0), tint: '#3a3e32' });
  b.part('ar_trigger', { at: ar(0, 0, 0), tint: '#222' });
  b.part('ar_charge', { at: ar(0, 0, 0), tint: '#2e302c' });
  b.part('ar_knob', { at: ar(0, 0, 0), tint: '#2e302c' });
  const f = sawn(b, 0.5);
  // A wooden fore-end from the long gun under a heavy barrel (the sci-fi handguard goes on the sawn-off).
  if (f < 1) b.part('ar_handguard', { at: ar(0, 0, -0.069 * (1 - f)), scale: [1, 1, f], tint: '#3a3e32' });
  else b.part('sg_forend', { at: [0, 0.004, -0.075 - 0.031 * 0.8], scale: [1.35, 1.6, 0.8] });
  if (b.has('recoilStock')) {
    b.part('ar_butt', { at: ar(0, 0, 0.05), tint: '#2e302c' });
    const met = b.on('metal');
    for (const y of [0.02, -0.04]) zrod(met, 0, y, 0.3, 0.36, 0.006, 0.006, '#4a4d4f', b.n(10));
    if (b.fp) sweep(met, helix([0, -0.01, 0.3], [0, 0, 1], 0.012, 0.055, 6, 8), 0.0018, '#b8b8b0', 5, 1);
  } else b.part('ar_butt', { at: ar(0, 0, 0), tint: '#2e302c' });
  if (b.has('fullStock')) {
    slab(b.on('wood'), roundPoly([[0.2, 0.02], [0.42, 0.02], [0.42, -0.035], [0.2, -0.02]], 0.01), 0, 0.05, COL.wood, 0.008, {}, [0, 0, 0], WUV);
    b.on('leather').rbox(0, 0.026, 0.33, 0.052, 0.012, 0.12, 0.005, '#4a2e1c', {}, 1);
    for (const z of [0.25, 0.38]) bolt(b, -0.005, z, 0.026);
  }
  // Tape round the fore-end, scrap plates riveted on the receiver and the butt.
  if (f < 1) tape(b, [0, -0.015, -0.12 * f - 0.07], [0, 0, -1], 0.03, 0.05 * f + 0.01, COL.tapeGrey);
  else for (const z of [-0.16, -0.3]) tape(b, [0, -0.02, z], [0, 0, -1], 0.024, 0.025, COL.tapeGrey);
  plate(b, [[0.0, -0.035], [0.1, -0.035], [0.1, 0.0], [0.02, 0.0]], 0.031, 0.003, '#6a5a40', [[0.008, -0.03], [0.092, -0.03], [0.092, -0.006]]);
  for (const sd of [-1, 1]) plate(b, [[0.3, -0.07], [0.43, -0.075], [0.43, 0.03], [0.32, 0.03]], sd * 0.032, 0.003, sd > 0 ? '#5a4c38' : '#4a4e44', [[0.31, -0.06], [0.42, -0.065], [0.42, 0.02], [0.33, 0.02]]);
  // Heavy barrel through the handguard.
  const met = b.on('metal');
  const end = -0.355 * f - 0.069 * (1 - f) - 0.12 * f;
  zrod(met, 0, 0, -0.06, end, 0.0105, 0.0095, COL.blued, b.n(16));
  ring(met, [0, 0, end + 0.02], [0, 0, 1], 0.012, 0.002, '#4a4c48', b.n(16));
  // Magazine.
  const mag = b.sub('mag');
  const magAt = (dx: number) => b.part('ar_mag', { at: ar(-dx, 0, 0), tint: '#2a2c26', into: mag });
  if (b.has('bigMag')) drum(b, [0, -0.11, -0.01], 0.055, 0.05);
  else if (b.has('quickMag')) twinMag(b, magAt, [0, -0.05, -0.01], 0.2);
  else magAt(0);
  const GP: V3 = [0, -0.118, 0.19];
  b.grip(GP, 0.55);
  if (b.hands) leftCradle(b.g, [0, -0.02, -0.25 * f - 0.05], 0.026);
  if (b.has('calibratedReceiver')) calibration(b, [0.035, -0.0, -0.02], 1);
  if (b.has('hardenedReceiver')) hardening(b, -0.1, 0.12, -0.045, 0.02, 0.031);
  if (!sightMods(b, [0, 0.063, 0.03], 0.26)) {
    b.part('ar_post', { at: ar(0, -0.03, -0.04 * f - 0.05 * (1 - f)), tint: '#2a2c26' });
    b.sight = 0.059;
  }
  muzzleMods(b, [0, 0, end], 0.0105);
}

// ================================================================ tools and energy

/** Nail gun: a pneumatic nailer with the sci-fi charging rail as its top handle. */
function nailGun(b: Bench): void {
  const pnt = b.on('paint'),
    met = b.on('metal');
  const GP: V3 = [0, -0.1, 0.035];
  const T = b.grip(GP, 0.12);
  slab(pnt, roundPoly([[-0.2, -0.04], [-0.2, 0.0], [-0.12, 0.048, 0.04], [0.05, 0.048, 0.02], [0.07, 0.01], [0.07, -0.04]], 0.01), 0, 0.07, '#a8382a', 0.01);
  b.part('ar_charge', { at: ar(0, 0.0, -0.05), scale: [1.2, 1, 1], tint: '#2a2a2a' });
  b.part('ar_knob', { at: ar(0, -0.045, 0.31), tint: '#5a5a50' });
  if (b.fp) for (const s of [-1, 1]) for (let i = 0; i < 3; i++) screw(met, [s * 0.035, 0.02, -0.1 + i * 0.06], [s, 0, 0], 0.0035, '#3a3a3a');
  slab(met, roundPoly([[-0.27, -0.05], [-0.2, -0.05], [-0.2, 0.0], [-0.26, -0.01]], 0.006), 0, 0.034, '#4a4d50', 0.004);
  slabGrip(b, GP, 0.12, '#1a1a1a', 0.12, 0.044);
  triggerGroup(met, T, '#2a2a2a', false);
  // Air fitting and hose.
  zrod(met, 0, -0.158, 0.05, 0.09, 0.0085, 0.0085, COL.brass, b.n(12));
  if (b.fp) sweep(b.on('plastic'), helix([0, -0.17, 0.11], [0.3, -0.5, 1], 0.03, 0.4, 3.5, 12).map((p, i) => (i === 0 ? ([0, -0.158, 0.09] as V3) : p)), 0.0055, '#c8b020', 8, 1);
  // Nose (longer with the barrel mod).
  const nose = b.has('longBarrel') ? 0.1 : 0;
  for (const s of [-1, 1]) zrod(met, s * 0.008, -0.03, -0.26, -0.288 - nose, 0.0026, 0.0026, '#9a9e9e', b.n(8));
  rod(met, [-0.008, -0.03, -0.288 - nose], [0.008, -0.03, -0.288 - nose], 0.0026, 0.0026, '#9a9e9e', b.n(8));
  if (nose) {
    zrod(met, 0, -0.03, -0.26, -0.28 - nose, 0.007, 0.007, '#6a6c68', b.n(12));
    clamp(b, [0, -0.03, -0.3], [0, 0, 1], 0.008);
  }
  b.muzzle = [0, -0.03, -0.29 - nose];
  // Magazine: a nail stick, a coil drum, or two sticks taped.
  const mag = b.sub('mag');
  const stick = (dx: number) => {
    slab(b.on('metal', mag), roundPoly([[-0.24, -0.05], [-0.22, -0.05], [0.02, -0.13], [0.02, -0.15], [-0.01, -0.15]], 0.004), -dx, 0.024, '#5a5e60', 0.003);
    if (b.fp) for (let i = 0; i < 12; i++) b.on('metal', mag).tube(-dx, -0.064 - (i / 11) * 0.075, -0.205 + (i / 11) * 0.215, 0.0042, 0.0042, 0.003, '#b0b4b0', { rot: [0, 0, PI / 2] }, 8);
  };
  if (b.has('bigMag')) {
    drum(b, [0, -0.09, -0.16], 0.05, 0.03);
    b.on('metal').rbox(0, -0.05, -0.2, 0.03, 0.03, 0.03, 0.004, '#4a4d50', {}, 1);
  } else if (b.has('quickMag')) twinMag(b, stick, [0, -0.06, -0.12], 0.06);
  else stick(0);
  if (b.has('calibratedReceiver')) calibration(b, [0.036, 0.01, -0.05], 1);
  irons(b, [0, 0.05, -0.18], [0, 0.056, 0.02]);
}

/** Laser rifle: a body shell around a glass condenser, with the sci-fi side plates and butt. */
function laserRifle(b: Bench): void {
  const pnt = b.on('paint'),
    met = b.on('metal');
  const GP: V3 = [0, -0.09, 0.05];
  const T = b.grip(GP, 0.25);
  if (b.hands) leftCradle(b.g, [0, -0.014, -0.3], 0.022);
  const shell = b.unique ? '#d8d6cc' : '#5a3529';
  slab(pnt, roundPoly([[-0.38, -0.034], [-0.38, 0.02], [-0.3, 0.032], [0.05, 0.032, 0.02], [0.08, 0.01], [0.08, -0.034], [0.0, -0.04]], 0.008), 0, 0.054, shell, 0.008);
  if (b.unique) for (let i = 0; i < 4; i++) pnt.rbox(0, -0.002, -0.33 + i * 0.09, 0.0556, 0.06, 0.04, 0.002, '#b02a22', {}, 1);
  b.part('ar_plate', { at: [0, -0.082 * 0.62, -0.38], scale: [0.78, 0.62, 0.8], tint: '#3a3430' });
  // Condenser.
  zrod(b.on('glass'), 0, 0.048, 0.02, -0.3, 0.012, 0.012, '#ffb0a0', b.n(18));
  b.lit(b.unique ? '#ffe0a0' : '#ff5040').tube(0, 0.048, -0.14, 0.0035, 0.0035, 0.31, '#fff', { rot: [PI / 2, 0, 0] }, b.n(8));
  for (const z of [0.02, -0.3]) zrod(met, 0, 0.048, z + 0.008, z - 0.008, 0.0145, 0.0145, COL.brass, b.n(18));
  // Focusing barrel with fins, emitter lens.
  zrod(met, 0, 0.002, -0.38, -0.5, 0.0145, 0.0125, '#3a3d40', b.n(16));
  for (let i = 0; i < (b.fp ? 7 : 3); i++) met.tube(0, 0.002, -0.39 - i * 0.015 * (b.fp ? 1 : 2.3), 0.024, 0.024, 0.004, '#8c9094', { rot: [PI / 2, 0, 0] }, b.n(16));
  let mz = -0.53;
  if (b.has('longBarrel')) {
    zrod(met, 0, 0.002, -0.5, -0.62, 0.0135, 0.012, '#4a4d50', b.n(16));
    for (let i = 0; i < 4; i++) met.tube(0, 0.002, -0.53 - i * 0.022, 0.02, 0.02, 0.004, '#8c9094', { rot: [PI / 2, 0, 0] }, b.n(16));
    mz = -0.65;
  }
  zrod(met, 0, 0.002, mz + 0.03, mz, 0.019, 0.016, COL.brass, b.n(16));
  zrod(b.lit('#ff6a50'), 0, 0.002, mz - 0.0005, mz - 0.002, 0.01, 0.01, '#fff', b.n(16));
  if (b.unique) {
    // Fyrljuset: a lighthouse lens of stacked glass rings round the emitter.
    for (let i = 0; i < 4; i++) zrod(b.on('glass'), 0, 0.002, mz + 0.01 - i * 0.008, mz + 0.004 - i * 0.008, 0.024 - i * 0.003, 0.022 - i * 0.003, '#fff4d0', b.n(18));
    mz -= 0.03;
  }
  b.muzzle = [0, 0.002, mz];
  // Battery pack in place of a magazine.
  const mag = b.sub('mag');
  cellPack(b, [0, -0.065, -0.07], 3, [0.0, -0.035, -0.1], mag);
  slabGrip(b, GP, 0.25, '#1e1e1e');
  triggerGroup(met, T, '#2a2a2a', true, 0.03);
  if (b.has('overcharge')) overcharge(b, [0, 0.048, -0.05], 0.016, 0.2);
  if (b.has('capacitor')) capacitors(b, [0.032, -0.0, -0.1], 0.14, 1);
  // Stock: skeleton by default, a wood butt with the mod; the scanned butt plate either way.
  if (b.has('fullStock')) {
    slab(b.on('wood'), roundPoly([[0.08, 0.02], [0.3, 0.012], [0.3, -0.1], [0.18, -0.08, 0.03], [0.08, -0.04]], 0.01), 0, 0.044, COL.wood, 0.008, {}, [0, 0, 0], WUV);
  } else {
    for (const y of [0.016, -0.07]) zrod(met, 0, y, 0.08, 0.28, 0.006, 0.006, '#3a3d40', b.n(10));
    rod(met, [0, 0.016, 0.18], [0, -0.07, 0.24], 0.005, 0.005, '#3a3d40', b.n(8));
  }
  b.part('ar_butt', { at: ar(0, -0.03, -0.0), scale: [0.9, 0.8, 0.6], tint: '#2e2a28' });
  if (!sightMods(b, [0, 0.062, -0.12], 0.26)) b.sight = 0.07;
  if (!b.has('scope') && !b.has('reflex')) b.part('ar_post', { at: ar(0, 0.0, -0.01), tint: '#2a2626' });
}

/** Arc cannon: heavy body, cell pack, ceramic and copper emitter, the sci-fi rail as a carry handle. */
function arcCannon(b: Bench): void {
  const pnt = b.on('paint'),
    met = b.on('metal'),
    pla = b.on('plastic');
  const GP: V3 = [0, -0.125, 0.07];
  const T = b.grip(GP, 0.2);
  if (b.hands) leftPost(b.g, [0, -0.13, -0.17], 0.06);
  pnt.rbox(0, -0.02, -0.1, 0.11, 0.12, 0.34, 0.02, '#36383a', {}, 2);
  for (const s of [-1, 1]) b.part('ar_plate', { at: ar(s * 0.022, -0.06, -0.33), scale: [1.1, 1, 0.95], tint: '#4a4a44' });
  b.part('ar_cover', { at: ar(0, 0.026, -0.05), tint: '#2a2c2e' });
  pla.rbox(0.07, 0.0, -0.06, 0.04, 0.1, 0.16, 0.01, COL.yellow, {}, 2);
  if (b.fp) for (let i = 0; i < 4; i++) chip(b.lit(i < 3 ? '#7ff0ff' : '#2a4a50'), 0.0905, 0.03 - i * 0.018, -0.02, 0.002, 0.01, 0.024, '#fff');
  // Emitter.
  const focus = b.has('focusBarrel');
  const L = focus ? 0.24 : 0.16;
  zrod(met, 0, -0.01, -0.27, -0.27 - L, 0.026, 0.026, '#4a3a2c', b.n(16));
  const n = Math.round(L / 0.032);
  for (let i = 0; i < n; i++) {
    ring(met, [0, -0.01, -0.29 - i * 0.032], [0, 0, 1], 0.033, 0.0068, COL.copper, b.n(14));
    if (i < n - 1) pla.tube(0, -0.01, -0.306 - i * 0.032, 0.03, 0.03, 0.01, '#e4e0d6', { rot: [PI / 2, 0, 0] }, b.n(14));
  }
  const tip = -0.27 - L;
  b.lit('#7ff0ff').tube(0, -0.01, tip - 0.015, 0.01, 0.006, 0.03, '#fff', { rot: [-PI / 2, 0, 0] }, b.n(12));
  for (let i = 0; i < 3; i++) {
    const a = (i / 3) * PI * 2 + PI / 2;
    const p: V3 = [Math.cos(a) * 0.022, -0.01 + Math.sin(a) * 0.022, tip];
    rod(met, p, addv(p, [-Math.cos(a) * 0.01, -Math.sin(a) * 0.01, -0.04]), 0.004, 0.0025, COL.copper, b.n(8));
  }
  if (focus) {
    zrod(b.on('glass'), 0, -0.01, tip - 0.042, tip - 0.05, 0.03, 0.03, '#bff8ff', b.n(18));
    ring(met, [0, -0.01, tip - 0.046], [0, 0, 1], 0.031, 0.003, COL.brass, b.n(18));
    for (let i = 0; i < 3; i++) {
      const a = (i / 3) * PI * 2 + PI / 2;
      rod(met, [Math.cos(a) * 0.03, -0.01 + Math.sin(a) * 0.03, tip], [Math.cos(a) * 0.031, -0.01 + Math.sin(a) * 0.031, tip - 0.046], 0.0025, 0.0025, '#6a6c68', b.n(6));
    }
  }
  b.muzzle = [0, -0.01, tip - 0.05];
  wire(b, [[0.07, 0.04, -0.14], [0.05, 0.06, -0.24], [0.02, 0.03, -0.3]], '#141414', 0.006);
  slabGrip(b, GP, 0.2, '#1c1c1c', 0.11, 0.044);
  slab(b.on('rubber'), gripOutline([0, -0.13, -0.17], 0.06, 0.1, 0.038, 0.05), 0, 0.034, '#1c1c1c', 0.006);
  triggerGroup(met, T, '#2a2a2a', true, 0.03);
  if (b.has('overcharge')) overcharge(b, [0, 0.055, -0.03], 0.012, 0.16);
  if (b.has('capacitor')) capacitors(b, [-0.06, -0.0, -0.02], 0.16, -1);
  b.sight = 0.075;
}

/** Rocket launcher: a pipe tube with the sci-fi grip loop and reflex head as its sight. */
function rocketLauncher(b: Bench): void {
  const pnt = b.on('paint'),
    met = b.on('metal');
  const Y = 0.07;
  const GP: V3 = [0, -0.04, 0.03];
  const T = b.grip(GP, 0.15);
  triggerGroup(met, T, '#1e1e1e', false);
  if (b.hands) leftPost(b.g, [0, -0.045, -0.26], 0.05);
  const long = b.has('rifledTube');
  const front = long ? -0.68 : -0.53;
  zrod(pnt, 0, Y, 0.24, front, 0.062, 0.062, '#4a5137', b.n(18), true);
  const bell: [number, number][] = [[0.055, -0.02], [0.056, 0], [0.068, 0.004], [0.074, 0.02], [0.075, 0.035], [0.07, 0.04], [0.06, 0.036], [0.056, 0.02]];
  alathe(pnt, bell, [0, Y, front], [0, 0, -1], '#2a2d24', b.n(18));
  alathe(pnt, bell, [0, Y, 0.24], [0, 0, 1], '#2a2d24', b.n(18));
  zrod(pnt, 0, Y, front + 0.03, front, 0.056, 0.056, '#14150f', b.n(20), true);
  alathe(pnt, [[0.06, 0.06], [0.06, 0]], [0, Y, 0.2], [0, 0, 1], '#14150f', b.n(16));
  alathe(pnt, [[0.03, 0], [0.058, 0.004], [0.058, 0.03]], [0, Y, 0.17], [0, 0, 1], '#1e2018', b.n(16));
  alathe(pnt, [[0.05, 0], [0.05, 0.02], [0.044, 0.04], [0.026, 0.058], [0.008, 0.066], [0, 0.067]], [0, Y, front + 0.04], [0, 0, -1], '#6b6a4e', b.n(18));
  if (long) {
    // Rifled extension: a second tube section with a helical rib, joined by a flange.
    if (b.fp) sweep(met, helix([0, Y, -0.53], [0, 0, -1], 0.064, 0.15, 1.5, 16), 0.004, '#3a3d2c', 6, 1);
    ring(met, [0, Y, -0.53], [0, 0, 1], 0.066, 0.006, '#2a2d24', b.n(20));
    if (b.fp) for (let i = 0; i < 8; i++) screw(met, [Math.cos((i / 8) * PI * 2) * 0.07, Y + Math.sin((i / 8) * PI * 2) * 0.07, -0.53], [0, 0, -1], 0.003, '#8a8a80');
  }
  for (const z of [-0.35, 0.1]) ring(b.on('cloth'), [0, Y, z], [0, 0, 1], 0.064, 0.004, '#2a2a22', b.n(20), [1, 1, 4]);
  // Grip and trigger: the sci-fi grip loop under the tube.
  b.part('ar_guard', { at: [0, 0.033, -0.13], tint: '#2a2c26' });
  slab(pnt, roundPoly([[-0.03, Y - 0.07], [0.07, Y - 0.07], [0.07, Y - 0.058], [-0.03, Y - 0.058]], 0.004), 0, 0.04, '#2a2d24', 0.004);
  slab(pnt, roundPoly([[-0.3, Y - 0.07], [-0.2, Y - 0.07], [-0.2, Y - 0.058], [-0.3, Y - 0.058]], 0.004), 0, 0.04, '#2a2d24', 0.004);
  slab(b.on('rubber'), gripOutline([0, -0.045, -0.26], 0.05, 0.1, 0.04, 0.045), 0, 0.034, '#1c1c1a', 0.006);
  b.on('rubber').rbox(0, Y - 0.074, 0.16, 0.05, 0.03, 0.13, 0.012, '#1a1a18', {}, 1);
  // Sight on the left of the tube.
  if (b.has('scope')) scope(b, [-0.08, Y + 0.04, -0.1], 0.22, 0.03);
  else {
    b.part('ar_reflex', { at: [-0.075, Y + 0.035 - 0.109, -0.1 - 0.106], tint: '#2a2d24' });
    b.on('metal').rbox(-0.068, Y + 0.035, -0.1, 0.03, 0.012, 0.05, 0.003, '#22241e', {}, 1);
    b.sight = Y + 0.065;
  }
  b.muzzle = [0, 0.04, front - 0.05];
  const vmShift = 0.05;
  b.g.position.x = vmShift;
}

// ================================================================ harpoon

function harpoonGun(b: Bench): void {
  const pnt = b.on('paint'),
    pla = b.on('plastic'),
    met = b.on('metal');
  const GP: V3 = [0, -0.088, 0.075];
  const T = b.grip(GP, 0.22);
  if (b.hands) leftCradle(b.g, [0, 0, -0.33], 0.019);
  const long = b.has('longBarrel') ? 0.14 : 0;
  const end = -0.5 - long;
  const col = b.unique ? '#2a5a5a' : '#2b4a52';
  zrod(pnt, 0, 0, 0.1, end, 0.0175, 0.0175, col, b.n(16));
  if (long) clamp(b, [0, 0, -0.5], [0, 0, 1], 0.0175);
  slab(pnt, [[end, 0.012], [0.08, 0.012], [0.08, 0.021], [end, 0.021]], 0, 0.01, '#22383e', 0.002);
  slab(pla, roundPoly([[end - 0.065, -0.02], [end, -0.022], [end + 0.01, 0.01], [end, 0.028], [end - 0.06, 0.03]], 0.008), 0, 0.064, '#1e2224', 0.006);
  for (const s of [-1, 1]) ring(b.on('rubber'), [s * 0.034, 0.008, end - 0.03], [1, 0, 0], 0.009, 0.0035, '#121212', b.n(14));
  // Trigger mechanism from the scanned pistol frame, handle block, grip, butt.
  b.part('p35_frame', { at: [0, 0.006, 0.17], scale: 1.1 });
  slab(pla, roundPoly([[0.0, -0.016], [0.13, -0.016], [0.13, 0.016], [0.0, 0.018]], 0.008), 0, 0.044, '#24292b', 0.006);
  slabGrip(b, GP, 0.22, '#1d2123', 0.12, 0.042);
  triggerGroup(met, T, '#202020', false);
  if (b.has('paddedStock')) {
    slab(pla, roundPoly([[0.12, -0.02], [0.33, -0.05], [0.33, 0.016], [0.12, 0.018]], 0.012), 0, 0.05, COL.yellow, 0.01);
    b.on('rubber').rbox(0, -0.016, 0.345, 0.06, 0.08, 0.03, 0.012, COL.rubber, {}, 2);
    tape(b, [0, -0.01, 0.2], [0, 0, 1], 0.03, 0.06, COL.tapeGrey);
  } else slab(pla, roundPoly([[0.12, -0.02], [0.26, -0.035], [0.26, 0.012], [0.12, 0.018]], 0.012), 0, 0.05, COL.yellow, 0.01);
  // Reel.
  const R: V3 = [0, -0.052, -0.12];
  met.rbox(0, -0.028, -0.12, 0.012, 0.03, 0.03, 0.003, '#3a3e41', {}, 1);
  pla.tube(R[0], R[1], R[2], 0.034, 0.034, 0.004, '#22282a', { rot: [0, 0, PI / 2] }, b.n(18));
  b.on('cloth').tube(R[0] - 0.012, R[1], R[2], 0.027, 0.027, 0.02, '#e0bd3a', { rot: [0, 0, PI / 2] }, b.n(18));
  pla.tube(R[0] - 0.024, R[1], R[2], 0.034, 0.034, 0.004, '#22282a', { rot: [0, 0, PI / 2] }, b.n(18));
  if (b.has('highPressure')) {
    // Air tank under the barrel, a gauge and reinforcing bands.
    zrod(b.on('paint'), 0.0, -0.035, -0.2, -0.42, 0.016, 0.016, '#b0b2a8', b.n(16));
    for (const z of [-0.24, -0.38]) clamp(b, [0, -0.02, z], [0, 0, 1], 0.033, { housing: [0, -1, 0] });
    met.tube(0.02, 0.03, 0.04, 0.012, 0.012, 0.008, '#2a2a28', { rot: [0, 0, PI / 2] }, b.n(16));
    if (b.fp) b.on('glass').tube(0.0245, 0.03, 0.04, 0.0105, 0.0105, 0.001, '#e8e4d0', { rot: [0, 0, PI / 2] }, 16);
    wire(b, [[0.014, 0.02, 0.04], [0.01, -0.03, -0.1], [0.008, -0.035, -0.2]], '#1a1a1a', 0.0025);
  }
  if (b.has('repeater')) {
    // Side rack with two spare spears.
    for (const y of [0.0, 0.016]) {
      zrod(met, 0.03, y, 0.06, -0.45, 0.0035, 0.0035, '#c6cacc', b.n(8));
      zrod(met, 0.03, y, -0.45, -0.5, 0.005, 0.0004, '#d8dcde', b.n(8));
    }
    for (const z of [0.0, -0.3]) met.rbox(0.022, 0.008, z, 0.02, 0.036, 0.01, 0.002, '#3a3e41', {}, 1);
  }
  if (b.has('scope')) scope(b, [0, 0.021, -0.02], 0.22, 0.03);
  else irons(b, [0, 0.021, end + 0.02], [0, 0.021, 0.06]);
  // The spear (hidden while empty) with bands and line.
  const spear = b.sub('spear');
  const sm = b.on('metal', spear);
  const tip = end - 0.1 - long * 0.2;
  zrod(sm, 0, 0.026, 0.07, tip + 0.09, 0.0042, 0.0042, '#c6cacc', b.n(12));
  if (b.unique) {
    // Leviatans tand: a long serrated tooth for a tip.
    zrod(b.on('plastic', spear), 0, 0.026, tip + 0.1, tip - 0.02, 0.008, 0.0008, '#e8e0c8', b.n(12));
    for (let i = 0; i < 4; i++) slab(b.on('plastic', spear), [[tip + 0.08 - i * 0.025, 0.026], [tip + 0.06 - i * 0.025, 0.026], [tip + 0.075 - i * 0.025, 0.036]], 0, 0.003, '#e8e0c8', 0.0008);
    for (let i = 0; i < 3; i++) b.on('plastic').sphere(0.0, -0.03, -0.3 - i * 0.02, 0.005, '#e8e0c8', { scale: [0.6, 1.6, 0.6] }, 8);
  } else zrod(sm, 0, 0.026, tip + 0.09, tip, 0.0058, 0.0004, '#d8dcde', b.n(12));
  if (b.has('barbs')) barbs(b, [0, 0.026, tip + 0.06], [0, 0, -1], 0.005, 3, spear);
  for (const s of [-1, 1]) sweep(b.on('rubber', spear), [[s * 0.034, 0.008, end - 0.03], [s * 0.03, 0.02, end + 0.08], [s * 0.016, 0.03, -0.3], [s * 0.004, 0.034, -0.245]], 0.0058, '#3a2420', b.n(8), 6);
  if (b.fp) sweep(b.on('cloth', spear), [[-0.014, R[1] + 0.02, R[2]], [-0.008, 0.005, -0.2], [0, 0.024, 0.06]], 0.0012, '#e0bd3a', 4, 6);
  if (b.has('shock')) shockCoil(b, [0, 0, end - 0.065], [0, 0, -1], 0.012);
  b.muzzle = [0, 0, tip];
}

// ================================================================ melee

/**
 * Melee weapons are built along +Y with the hand round the handle at the
 * origin; in first person the whole thing is tilted out to the right.
 */
function meleeFrame(b: Bench, tilt: number, roll: number, handRot: number, gr = 0.014): THREE.Group {
  const w = b.sub('shaft');
  if (b.fp) w.rotation.set(tilt, 0, roll);
  if (b.hands) attachHand(w, 'pistol', gr, { pos: [0, 0, 0], rot: [0, handRot, 0], arm: [0.25, -0.35, 1] });
  // First person: the strike point the game uses; third person: the blade tip.
  b.muzzle = b.fp ? [0, 0.2, -0.45] : [0, 0.3, 0];
  return w;
}

/** Shared melee mods: grip weight, serrations/spikes along a blade or head, shock coil. */
function handleMods(b: Bench, w: THREE.Group, r: number, bottom: number): void {
  if (b.has('balancedGrip')) {
    b.on('metal', w).sphere(0, bottom - 0.012, 0, r * 1.25, '#8a8a80', {}, b.n(12));
    wrap(b.on('cloth', w), [0, bottom + 0.002, 0], [0, 1, 0], r + 0.0012, 0.05, 8, '#7a2a22', b.n(14), 0.0014);
  }
}

/** Blade outline (z across, y along), thickness across X, optional spine. */
function blade(k: GeoBuilder, outline: P2[], thick: number, color: string, spine?: [number, number][]): void {
  slab(k, roundPoly(outline, 0.004), 0, thick, color, thick * 0.45);
  if (spine) slab(k, spine, 0, thick * 1.25, '#5a5e60', thick * 0.3);
}

function knife(b: Bench): void {
  const w = meleeFrame(b, -1.3, -0.3, 0.3);
  wrap(b.on('cloth', w), [0, -0.062, 0], [0, 1, 0], 0.0145, 0.11, 16, b.unique ? '#3a4a3a' : '#2a2a26', b.n(14), 0.0014);
  alathe(b.on('metal', w), [[0, 0], [0.012, 0.002], [0.016, 0.01], [0.0145, 0.016]], [0, -0.078, 0], [0, 1, 0], '#4a4c4e', b.n(16));
  slab(b.on('metal', w), roundPoly([[-0.026, 0.05], [0.03, 0.05], [0.03, 0.06], [-0.026, 0.06]], 0.004), 0, 0.012, '#5a5c5e', 0.003);
  const col = b.unique ? '#dfe4e0' : '#c4c9cc';
  blade(b.on('metal', w), [[-0.013, 0.058, 0], [0.016, 0.058, 0], [0.017, 0.15], [0.01, 0.2, 0.02], [-0.002, 0.236, 0.002], [-0.008, 0.205], [-0.013, 0.17, 0]], 0.0055, col, [[-0.013, 0.07], [-0.009, 0.07], [-0.009, 0.16], [-0.013, 0.16]]);
  if (b.has('serrated')) for (let i = 0; i < 7; i++) slab(b.on('metal', w), [[-0.013, 0.08 + i * 0.012], [-0.019, 0.086 + i * 0.012], [-0.013, 0.09 + i * 0.012]], 0, 0.004, '#a8aeb0', 0.0008);
  if (b.has('shock')) {
    shockCoil(b, [0, 0.062, 0], [0, 1, 0], 0.012, w);
    cell(b, [0.018, -0.06, 0], [0, 1, 0], 0.007, 0.05, '#2e5a8a', w);
  }
  if (b.unique) {
    // Saltkyssen: salt-crusted blade and a vial of green poison set in the pommel.
    zrod(b.lit('#6aff5a', 0.9, w), 0, -0.09, 0.0, 0.0, 0.006, 0.006, '#fff', 8);
    b.lit('#6aff5a', 0.9, w).sphere(0, -0.088, 0, 0.0065, '#fff', { scale: [1, 1.8, 1] }, 10);
    if (b.fp) for (let i = 0; i < 5; i++) b.on('plastic', w).sphere(0.0028, 0.1 + i * 0.022, 0.006 - (i % 2) * 0.01, 0.003, '#eeeee8', { scale: [0.3, 1, 1.4] }, 6);
  }
  handleMods(b, w, 0.0145, -0.078);
}

function machete(b: Bench): void {
  const w = meleeFrame(b, -1.1, -0.3, 0.4);
  tapeBand(b, [0, -0.06, 0], [0, 0.04, 0], 0.017, [1.15, 1, 1.4], COL.tape);
  const met = b.on('metal', w);
  blade(met, [[-0.019, 0.052, 0], [0.024, 0.052, 0], [0.034, 0.2], [0.042, 0.37, 0.03], [0.03, 0.46, 0.04], [0.0, 0.47, 0.02], [-0.016, 0.42], [-0.019, 0.2]], 0.0045, '#a8aeb0');
  slab(met, [[-0.019, 0.05], [-0.014, 0.05], [-0.014, 0.42], [-0.019, 0.42]], 0, 0.0056, '#6a6e70', 0.0012);
  slab(met, roundPoly([[-0.028, 0.044], [0.032, 0.044], [0.032, 0.054], [-0.028, 0.054]], 0.003), 0, 0.016, '#4a4c48', 0.003);
  if (b.has('serrated')) for (let i = 0; i < 12; i++) slab(met, [[-0.019, 0.1 + i * 0.024], [-0.028, 0.11 + i * 0.024], [-0.019, 0.118 + i * 0.024]], 0, 0.004, '#9aa0a2', 0.0008);
  if (b.has('shock')) {
    shockCoil(b, [0, 0.06, 0], [0, 1, 0], 0.018, w);
    cell(b, [0.02, -0.05, 0], [0, 1, 0], 0.008, 0.06, '#2e5a8a', w);
  }
  handleMods(b, w, 0.017, -0.07);
}

function shockBaton(b: Bench): void {
  const w = meleeFrame(b, -1.05, -0.3, 0.4);
  const met = b.on('metal', w),
    rub = b.on('rubber', w);
  wrap(rub, [0, -0.07, 0], [0, 1, 0], 0.0165, 0.14, 12, '#191919', b.n(16), 0.0016);
  alathe(rub, [[0, 0], [0.016, 0.002], [0.019, 0.012], [0.0165, 0.02]], [0, -0.09, 0], [0, 1, 0], '#111', b.n(16));
  // Cells stacked in a pipe for a shaft.
  rod(met, [0, 0.068, 0], [0, 0.33, 0], 0.0135, 0.0135, COL.galv, b.n(18));
  for (const y of [0.12, 0.26]) clamp(b, [0, y, 0], [0, 1, 0], 0.0135, { into: w, housing: [1, 0, 0] });
  rod(met, [0, 0.33, 0], [0, 0.43, 0], 0.0095, 0.0095, '#6e7274', b.n(18));
  alathe(rub, [[0.0095, 0], [0.012, 0.006], [0.012, 0.022], [0.006, 0.028], [0, 0.029]], [0, 0.43, 0], [0, 1, 0], '#202020', b.n(16));
  for (const z of [-0.006, 0.006]) rod(met, [0, 0.452, z], [0, 0.47, z], 0.0022, 0.0018, COL.copper, b.n(6));
  b.lit('#7ff0ff', 0.9, w).sphere(0, 0.472, 0, 0.0085, '#fff', { scale: [0.7, 0.5, 1.2] }, b.n(10));
  cell(b, [0.02, 0.07, 0], [0, 1, 0], 0.008, 0.06, COL.yellow, w);
  tape(b, [0.02, 0.09, 0], [0, 1, 0], 0.0085, 0.02, COL.tapeGrey, w);
  if (b.has('spikes')) for (let i = 0; i < 8; i++) {
    const a = (i / 4) * PI;
    const y = 0.34 + (i % 2) * 0.05;
    rod(met, [Math.cos(a) * 0.009, y, Math.sin(a) * 0.009], [Math.cos(a) * 0.028, y + 0.006, Math.sin(a) * 0.028], 0.003, 0.0005, '#c0c0b8', b.n(6));
  }
  if (b.has('overchargeHead')) {
    shockCoil(b, [0, 0.36, 0], [0, 1, 0], 0.01, w, true);
    cellPack(b, [0, 0.16, 0.025], 2, null, w);
  }
  handleMods(b, w, 0.0165, -0.09);
}

function boathook(b: Bench): void {
  const w = b.sub('shaft');
  if (b.fp) w.rotation.set(-1.15, 0, -0.35);
  if (b.hands) {
    attachHand(w, 'pistol', 0.017, { pos: [0, 0, 0], rot: [0, 0.5, 0], arm: [0.25, -0.35, 1] });
    attachHand(w, 'pistol', 0.017, { pos: [0, -0.34, 0], rot: [0, -0.6, 0], side: -1, arm: [-0.4, -0.45, 1] });
  }
  b.muzzle = b.fp ? [0, 0.3, -0.7] : [0, 1.05, 0];
  const met = b.on('metal', w);
  const top = b.has('longShaft') ? 1.2 : 0.86;
  rod(b.on('wood', w), [0, -0.62, 0], [0, top, 0], 0.017, 0.016, '#8a6a46', b.n(16));
  if (top > 0.9) {
    // Aluminium extension joined with a sleeve and two clamps.
    rod(met, [0, 0.8, 0], [0, 0.9, 0], 0.02, 0.02, '#8e908a', b.n(16));
    for (const y of [0.82, 0.88]) clamp(b, [0, y, 0], [0, 1, 0], 0.02, { into: w });
    rod(met, [0, 0.9, 0], [0, top, 0], 0.0175, 0.0175, '#b0b4b4', b.n(16));
  }
  const wrapCol = b.has('wrappedGrip') ? '#2a2a26' : '#7a6a4a';
  wrap(b.on('cloth', w), [0, -0.07, 0], [0, 1, 0], 0.0182, b.has('wrappedGrip') ? 0.22 : 0.14, 14, wrapCol, b.n(14), 0.0015);
  if (b.has('wrappedGrip')) wrap(b.on('cloth', w), [0, -0.4, 0], [0, 1, 0], 0.0182, 0.12, 9, wrapCol, b.n(14), 0.0015);
  const H = top - 0.03;
  const headCol = b.unique ? COL.brass : COL.galv;
  rod(met, [0, H, 0], [0, H + 0.13, 0], 0.02, 0.018, headCol, b.n(16));
  if (b.fp) for (let i = 0; i < 2; i++) screw(met, [0.02, H + 0.03 + i * 0.06, 0], [1, 0, 0], 0.004, '#7a7a72');
  rod(met, [0, H + 0.13, 0], [0, H + 0.27, 0], 0.012, 0.0015, headCol, b.n(12));
  met.torus(0.052, H + 0.12, 0, 0.05, 0.0085, headCol, { rot: [0, 0, -PI / 2] }, b.n(20), PI * 1.05);
  rod(met, [0.1, H + 0.12, 0], [0.098, H + 0.16, 0], 0.0085, 0.002, headCol, b.n(10));
  if (b.has('barbs')) barbs(b, [0, H + 0.2, 0], [0, 1, 0], 0.008, 4, w);
  if (b.has('shock')) {
    shockCoil(b, [0, H + 0.14, 0], [0, 1, 0], 0.012, w);
    cellPack(b, [0, H - 0.1, 0.03], 2, [0, H + 0.13, 0.015], w);
  }
  if (b.unique) {
    // Kaptenens krok: brass head, tarred rope wound below it and a knot.
    wrap(b.on('cloth', w), [0, H - 0.12, 0], [0, 1, 0], 0.0185, 0.1, 12, '#3a2c1c', b.n(14), 0.0022);
    b.on('cloth', w).sphere(0, H - 0.125, 0, 0.022, '#3a2c1c', {}, b.n(10));
  }
}

function powerFist(b: Bench): void {
  const right = b.fp ? fistArm(1, true) : new THREE.Group();
  b.g.add(right);
  b.extra.r = right;
  const x = b.fp ? 0.17 : 0;
  const pnt = b.on('paint', right),
    met = b.on('metal', right);
  // Knuckle plate and striker.
  slab(pnt, roundPoly([[-0.105, -0.14], [-0.092, -0.086], [-0.02, -0.077], [0.03, -0.09], [0.03, -0.12], [-0.02, -0.15], [-0.085, -0.16]], 0.01), x, 0.1, '#5a5a52', 0.01);
  slab(met, roundPoly([[-0.12, -0.155], [-0.103, -0.155], [-0.103, -0.082], [-0.12, -0.082]], 0.006), x, 0.098, '#8a8c88', 0.006);
  alathe(pnt, [[0.042, 0], [0.05, 0.01], [0.054, 0.08], [0.058, 0.2], [0.064, 0.3]], [x, -0.13, 0.03], [0.12, -0.25, 1], '#4a4440', b.n(16));
  for (const s of [-1, 1]) {
    const a: V3 = [x + s * 0.028, -0.07, 0.17],
      c: V3 = [x + s * 0.028, -0.085, 0.0];
    rod(pnt, a, addv(a, [0, 0.008, -0.09]), 0.012, 0.012, '#2a2a28', b.n(16));
    rod(met, addv(a, [0, 0.008, -0.09]), c, 0.0068, 0.0068, '#c8ccce', b.n(14));
  }
  wire(b, [[x + 0.05, -0.1, 0.2], [x + 0.07, -0.08, 0.1], [x + 0.05, -0.1, -0.02]], '#151515', 0.007, right);
  if (b.fp) chip(b.lit('#ffb840', 1, right), x + 0.058, -0.12, 0.12, 0.003, 0.02, 0.05, '#fff');
  if (b.has('spikes')) for (let i = 0; i < 4; i++) rod(met, [x - 0.036 + i * 0.024, -0.1, -0.12], [x - 0.036 + i * 0.024, -0.1, -0.15], 0.004, 0.0006, '#c0c0b8', b.n(8));
  if (b.has('shock')) {
    for (let i = 0; i < 2; i++) ring(b.lit('#7ff0ff', 0.85, right), [x, -0.118, -0.124 - i * 0.004], [0, 0, 1], 0.03 + i * 0.006, 0.0018, '#fff', b.n(16), [1.6, 1, 1]);
    cellPack(b, [x + 0.06, -0.12, 0.08], 2, [x + 0.05, -0.115, -0.08], right);
  }
  if (b.has('balancedGrip')) {
    b.on('metal', right).rbox(x, -0.185, 0.05, 0.06, 0.03, 0.08, 0.006, '#5a5c58', {}, 1);
    for (let i = 0; i < 3; i++) b.on('metal', right).tube(x, -0.2, 0.02 + i * 0.03, 0.012, 0.012, 0.064, '#8a8a80', { rot: [0, 0, PI / 2] }, b.n(10));
  }
  if (b.fp) {
    const left = fistArm(-1);
    b.g.add(left);
    b.extra.l = left;
  }
  b.muzzle = [x, -0.12, -0.3];
}

export const RECIPES: Record<string, (b: Bench) => void> = {
  pipe_pistol: pipePistol,
  rivet_pistol: rivetPistol,
  plasma_pistol: plasmaPistol,
  hunting_rifle: huntingRifle,
  shotgun,
  smg,
  battle_rifle: battleRifle,
  nail_gun: nailGun,
  harpoon_gun: harpoonGun,
  laser_rifle: laserRifle,
  arc_cannon: arcCannon,
  rocket_launcher: rocketLauncher,
  knife,
  machete,
  boathook,
  power_fist: powerFist,
  shock_baton: shockBaton,
};

/** How each model is held in third person (hand point in weapon space, melee: along +Y). */
export const HOLD: Record<string, { at: V3; melee?: boolean }> = {
  pipe_pistol: { at: [0, -0.083, 0.184] },
  rivet_pistol: { at: [0, -0.088, -0.012] },
  plasma_pistol: { at: [0, -0.09, 0.04] },
  hunting_rifle: { at: [0, -0.05, 0.2] },
  shotgun: { at: [0, -0.05, 0.19] },
  smg: { at: [0, -0.082, 0.0] },
  battle_rifle: { at: [0, -0.118, 0.19] },
  nail_gun: { at: [0, -0.1, 0.035] },
  harpoon_gun: { at: [0, -0.088, 0.075] },
  laser_rifle: { at: [0, -0.09, 0.05] },
  arc_cannon: { at: [0, -0.125, 0.07] },
  rocket_launcher: { at: [0, -0.04, 0.03] },
  knife: { at: [0, 0, 0], melee: true },
  machete: { at: [0, 0, 0], melee: true },
  boathook: { at: [0, 0, 0], melee: true },
  power_fist: { at: [0, -0.1, 0.05] },
  shock_baton: { at: [0, 0, 0], melee: true },
};
