/**
 * Headgear for people: diving masks, respirators, gas masks, rebreathers,
 * scrap masks, face wraps, hoods and cowls, helmets, hats and goggles.
 *
 * Everything is fitted to the sculpted head (face.ts). Rigid gear is a
 * shell along rays from the skull centre: at each ray the shell sits at
 * `max(skin + hair + lift, dome)` (a smooth max), so it hugs the cheeks
 * and temples where it seals but runs as a clean moulded dome over the nose
 * and mouth instead of copying them. Straps follow the scalp over the hair.
 * Gear worn off the face (a mask pushed up onto the forehead, a respirator
 * hanging under the chin) is built in place and then rotated there.
 *
 * Head-local frame: +Y up from the neck joint, +Z forward (see face.ts).
 */
import * as THREE from 'three';
import { GeoBuilder } from '../GeoBuilder';
import { Acc, Kit, shade, type V3 } from './sculpt';
import { SKULL, type HeadFit } from './face';
import type { Wear } from './wear';

/** Over the face. */
export type FaceGear = 'none' | 'dive' | 'gas' | 'half' | 'rebreather' | 'scrap' | 'jaw' | 'wrap' | 'visor';
/** On the head. 'helmet' is the sealed Consortium helmet, 'combat' a ballistic helmet, 'scrap' a welded raider helmet. */
export type Hat = 'none' | 'knit' | 'souwester' | 'straw' | 'cap' | 'peaked' | 'hood' | 'cowl' | 'neohood' | 'helmet' | 'combat' | 'scrap';
export type Goggles = 'none' | 'eyes' | 'up';

export interface Gear {
  face: FaceGear;
  hat: Hat;
  goggles: Goggles;
  /** Face gear worn off the face: masks pushed up onto the forehead, respirators hanging under the chin, wraps pulled down round the neck. */
  off: boolean;
  /** Moulded mask parts: frames, respirator bodies, gas-mask rubber. */
  color: string;
  /** Helmet shells and officer caps. */
  shell: string;
  /** Filter caps, stripes, trim. */
  accent: string;
  /** Hoods, cowls and wraps. */
  cloth: string;
  clothSurf: Wear;
  /** Welding goggles (round metal cups) instead of diving goggles. */
  weld: boolean;
  seed: number;
}

/** Hats that hide all the hair. */
export const COVERS_HAIR: ReadonlySet<Hat> = new Set(['hood', 'cowl', 'neohood', 'helmet']);
/** Hats the hair is pressed flat under. */
export const FLATTENS_HAIR: ReadonlySet<Hat> = new Set(['knit', 'souwester', 'straw', 'cap', 'peaked', 'combat', 'scrap']);

const [CX, CY, CZ] = SKULL;
const sstep = (a: number, b: number, x: number) => {
  const t = Math.max(0, Math.min(1, (x - a) / (b - a)));
  return t * t * (3 - 2 * t);
};
const smax = (a: number, b: number, k: number) => {
  const h = Math.max(k - Math.abs(a - b), 0) / k;
  return Math.max(a, b) + h * h * k * 0.25;
};
const norm = (v: V3): V3 => {
  const l = Math.hypot(v[0], v[1], v[2]) || 1;
  return [v[0] / l, v[1] / l, v[2] / l];
};
const add = (a: V3, b: V3, k = 1): V3 => [a[0] + b[0] * k, a[1] + b[1] * k, a[2] + b[2] * k];
const col = (c: THREE.ColorRepresentation, k = 1) => new THREE.Color(c).multiplyScalar(k);
const seg = (hi: number, lo: number) => (GeoBuilder.detail ? GeoBuilder.seg(hi, lo) : lo);

/** Distance from the skull centre to the skin (plus hair) along a unit direction. */
function skinT(fit: HeadFit, d: V3, hair = true): number {
  const p = fit.surf(CX + d[0] * 0.1, CY + d[1] * 0.1, CZ + d[2] * 0.1);
  return Math.hypot(p[0] - CX, p[1] - CY, p[2] - CZ) + (hair ? fit.hairAt(p) : 0);
}

/** Far intersection of the ray from the skull centre with an ellipsoid (0 if it misses). */
function ellT(d: V3, c: V3, r: V3): number {
  const ox = (CX - c[0]) / r[0],
    oy = (CY - c[1]) / r[1],
    oz = (CZ - c[2]) / r[2];
  const dx = d[0] / r[0],
    dy = d[1] / r[1],
    dz = d[2] / r[2];
  const a = dx * dx + dy * dy + dz * dz,
    b = 2 * (ox * dx + oy * dy + oz * dz),
    cc = ox * ox + oy * oy + oz * oz - 1;
  const disc = b * b - 4 * a * cc;
  return disc < 0 ? 0 : (-b + Math.sqrt(disc)) / (2 * a);
}

const at = (d: V3, t: number): V3 => [CX + d[0] * t, CY + d[1] * t, CZ + d[2] * t];

/** Horizontal distance at height y from the axis (0, y, z0) out to the skin (plus hair), towards (sx, cz). */
function levelR(fit: HeadFit, y: number, sx: number, cz: number, z0: number, hair = true): number {
  let lo = 0,
    hi = 0.2;
  for (let i = 0; i < 14; i++) {
    const r = (lo + hi) / 2;
    const q: V3 = [sx * r - CX, y - CY, cz * r + z0 - CZ];
    const l = Math.hypot(q[0], q[1], q[2]);
    if (l < 1e-5 || l < skinT(fit, [q[0] / l, q[1] / l, q[2] / l], hair)) lo = r;
    else hi = r;
  }
  return lo;
}

// ------------------------------------------------------------------ face patches

/** A moulded piece over the face, outlined in the front plane z = 0.1. */
interface Patch {
  cx: number;
  cy: number;
  /** Outline point at angle th (0 = +x, counter-clockwise seen from the front). */
  outline: (th: number) => [number, number];
  /** Offset over skin and hair at ring fraction s (0 centre … 1 edge). */
  lift: (s: number, th: number) => number;
  /** Rigid shape the piece may not sink below. */
  dome?: { c: V3; r: V3 };
  /** Blend width of the smooth max (m). */
  k?: number;
  /** Lie on the hair (straps) or on the skin under it. */
  hair?: boolean;
}

/** Superellipse outline helper: half widths rx, ry (bottom ryb), exponent n. */
function oval(rx: number, ry: number, n = 2, ryb = ry, pinch = 0): (th: number) => [number, number] {
  return (th) => {
    const c = Math.cos(th),
      s = Math.sin(th);
    const e = 2 / n;
    const x = Math.sign(c) * Math.pow(Math.abs(c), e) * rx * (1 - pinch * Math.max(0, s) ** 2);
    const y = Math.sign(s) * Math.pow(Math.abs(s), e) * (s >= 0 ? ry : ryb);
    return [x, y];
  };
}

function patchDir(P: Patch, s: number, th: number): V3 {
  const [ox, oy] = P.outline(th);
  return norm([P.cx + ox * s - CX, P.cy + oy * s - CY, 0.1 - CZ]);
}

function patchAt(fit: HeadFit, P: Patch, s: number, th: number, extra = 0): V3 {
  const d = patchDir(P, s, th);
  let t = skinT(fit, d, P.hair ?? false) + P.lift(s, th);
  if (P.dome) t = smax(t, ellT(d, P.dome.c, P.dome.r), P.k ?? 0.008);
  return at(d, t + extra);
}

/** Outward normal of the patch surface at (s, th), by finite differences. */
function patchNormal(fit: HeadFit, P: Patch, s: number, th: number): V3 {
  const e = 0.03;
  const a = patchAt(fit, P, s, th),
    b = patchAt(fit, P, Math.min(1, s + e), th),
    c = patchAt(fit, P, s, th + e / Math.max(0.2, s));
  const u = [b[0] - a[0], b[1] - a[1], b[2] - a[2]],
    v = [c[0] - a[0], c[1] - a[1], c[2] - a[2]];
  let n: V3 = norm([u[1]! * v[2]! - u[2]! * v[1]!, u[2]! * v[0]! - u[0]! * v[2]!, u[0]! * v[1]! - u[1]! * v[0]!]);
  // Make it point away from the skull.
  const out = norm([a[0] - CX, a[1] - CY, a[2] - CZ]);
  if (n[0] * out[0] + n[1] * out[1] + n[2] * out[2] < 0) n = [-n[0], -n[1], -n[2]];
  return n;
}

/** Rings of the patch from s0 to s1 (cols points round, not repeated). */
function patchRings(fit: HeadFit, P: Patch, s0: number, s1: number, rows: number, cols: number, extra = 0): V3[][] {
  const out: V3[][] = [];
  for (let i = 0; i <= rows; i++) {
    const s = rows > 0 ? s0 + ((s1 - s0) * i) / rows : s0;
    const ring: V3[] = [];
    for (let j = 0; j < cols; j++) ring.push(patchAt(fit, P, s, (j / cols) * Math.PI * 2, extra));
    out.push(ring);
  }
  return out;
}

/** A closed loop along a ring (rims, frames, seals). */
function loop(ring: V3[]): V3[] {
  return [...ring, ring[0]!];
}

/** Strap over the scalp from a point on the face gear to a direction at the back of the head. */
function strap(fit: HeadFit, from: V3, to: V3, lift: number, n = 8): { pts: V3[]; up: V3[] } {
  const d0 = norm([from[0] - CX, from[1] - CY, from[2] - CZ]);
  const d1 = norm(to);
  const pts: V3[] = [from],
    up: V3[] = [d0];
  const ang = Math.acos(Math.max(-1, Math.min(1, d0[0] * d1[0] + d0[1] * d1[1] + d0[2] * d1[2])));
  const sn = Math.sin(ang) || 1;
  for (let i = 1; i <= n; i++) {
    const t = i / n;
    // Slerp the direction, then sit on the hair.
    const a = Math.sin((1 - t) * ang) / sn,
      b = Math.sin(t * ang) / sn;
    const d = norm([d0[0] * a + d1[0] * b, d0[1] * a + d1[1] * b, d0[2] * a + d1[2] * b]);
    pts.push(at(d, skinT(fit, d, true) + lift));
    up.push(d);
  }
  return { pts, up };
}

function strapTo(A: Acc, fit: HeadFit, from: V3, to: V3, w: number, color: THREE.ColorRepresentation, lift = 0.004): void {
  const s = strap(fit, from, to, lift, GeoBuilder.detail ? 9 : 5);
  A.sweep(s.pts, w, color, { sides: 4, flat: 0.28, up: s.up });
}

/** A loop round the head at height y(a), `out` metres above skin and hair, for hat bands and brims. */
export function rimLoop(fit: HeadFit, y: (a: number) => number, out: number, n: number): V3[] {
  const ps: V3[] = [];
  for (let i = 0; i <= n; i++) {
    const a = (i / n) * Math.PI * 2;
    const p = fit.surf(Math.sin(a) * 0.1, y(a), Math.cos(a) * 0.1 - 0.012);
    const h = fit.hairAt(p) + out;
    const l = Math.hypot(p[0], p[2] + 0.012) || 1;
    ps.push([p[0] + (p[0] / l) * h, p[1], p[2] + ((p[2] + 0.012) / l) * h]);
  }
  return ps;
}

/** Horizontal outward directions for a loop around a vertical axis at (0, ·, cz). */
function radial(pts: V3[], cz = 0): V3[] {
  return pts.map((p) => {
    const l = Math.hypot(p[0], p[2] - cz) || 1;
    return [p[0] / l, 0, (p[2] - cz) / l];
  });
}

/** Orient a cylinder (built along +Y) along `axis`. */
function alongRot(axis: V3): [number, number, number] {
  const q = new THREE.Quaternion().setFromUnitVectors(new THREE.Vector3(0, 1, 0), new THREE.Vector3(...axis));
  const e = new THREE.Euler().setFromQuaternion(q, 'XYZ');
  return [e.x, e.y, e.z];
}

/** Filter cartridge / canister on a mask: body, threaded collar and a grille face. */
function filter(k: Kit, p: V3, axis: V3, r: number, len: number, body: string, surf: Wear = 'plastic'): void {
  const rot = alongRot(axis);
  const n = seg(16, 8);
  const mid = add(p, axis, len * 0.5);
  k.on(surf).tube(mid[0], mid[1], mid[2], r, r * 0.98, len, body, { rot }, n);
  const col0 = add(p, axis, 0.004);
  k.on('metal').tube(col0[0], col0[1], col0[2], r * 0.72, r * 0.72, 0.008, '#4a4a46', { rot }, n);
  if (GeoBuilder.detail) {
    const end = add(p, axis, len + 0.0015);
    k.on('metal').tube(end[0], end[1], end[2], r * 0.8, r * 0.8, 0.003, '#2a2a28', { rot }, n);
    for (const f of [0.25, 0.5, 0.75]) {
      const q = add(p, axis, len * f);
      // Grip ribs: short tubes are far cheaper than tori.
      k.on(surf).tube(q[0], q[1], q[2], r * 1.05, r * 1.05, 0.0025, shade(body, 0.8), { rot }, n);
    }
  }
}

// ------------------------------------------------------------------ masks

/** A low domed rivet head facing out from the skull centre. */
function rivet(k: Kit, p: V3, r: number, color: string): void {
  k.on('metal').tube(p[0], p[1], p[2], r, r * 0.7, r * 0.6, color, { rot: alongRot(norm([p[0] - CX, p[1] - CY, p[2] - CZ])) }, 5);
}

/** Full-face diving mask: rubber skirt, coloured frame, curved visor, regulator and spider straps. */
function diveMask(k: Kit, fit: HeadFit, g: Gear): void {
  const W = fit.width;
  const P: Patch = {
    cx: 0,
    cy: 0.152,
    outline: oval(0.067 * W, 0.095, 2.7, 0.098),
    lift: (s) => 0.003 + 0.01 * (1 - s),
    dome: { c: [0, 0.15, -0.006], r: [0.084 * W, 0.114, 0.152] },
    k: 0.012,
  };
  const cols = seg(30, 14);
  const S = new Acc(),
    V = new Acc(),
    F = new Acc();
  // Skirt from the frame to the seal on the skin.
  const skirt = patchRings(fit, P, 0.8, 1, GeoBuilder.detail ? 3 : 1, cols);
  S.grid(skirt, (i) => col('#1e2022', 1 - i * 0.08), false, true);
  // Visor.
  const vis = patchRings(fit, P, 0, 0.8, GeoBuilder.detail ? 5 : 2, cols, 0.002);
  V.grid(vis, (i) => col('#9ab4bc', 1 - i * 0.04), false, true);
  // Frame.
  const fr = patchRings(fit, P, 0.8, 0.8, 0, cols, 0.004)[0]!;
  F.sweep(loop(fr), 0.0068, g.color, { sides: 6, flat: 0.75, up: loop(fr).map((p) => norm([p[0] - CX, p[1] - CY, p[2] - CZ])) });
  k.mesh('rubber', S);
  k.mesh('visor', V);
  k.mesh('plastic', F);
  // Regulator pod on the lower visor, with a purge cover and a hose port.
  const s0 = 0.62,
    th0 = -Math.PI / 2;
  const rp = patchAt(fit, P, s0, th0, 0.004);
  const rn = patchNormal(fit, P, s0, th0);
  const pod = add(rp, rn, 0.014);
  const rot: [number, number, number] = [-Math.asin(Math.max(-1, Math.min(1, rn[1]))), 0, 0];
  k.on('plastic').rbox(pod[0], pod[1], pod[2], 0.05, 0.042, 0.028, 0.01, '#2a2c2e', { rot }, GeoBuilder.detail ? 2 : 1);
  const cap = add(pod, rn, 0.015);
  k.on('plastic').tube(cap[0], cap[1], cap[2], 0.016, 0.017, 0.008, g.color, { rot: alongRot(rn) }, seg(14, 8));
  if (!g.off) {
    const port: V3 = [pod[0] + 0.026, pod[1] - 0.004, pod[2] - 0.004];
    const hose: V3[] = [port, [0.06, port[1] - 0.012, port[2] - 0.012], [0.085, 0.045, 0.07], [0.098, -0.01, 0.045], [0.1, -0.06, 0.02]];
    const H = new Acc();
    H.sweep(hose, 0.0085, (i) => col('#1a1c1e', i % 2 ? 0.85 : 1), { sides: seg(8, 5) });
    k.mesh('rubber', H);
  }
  // Spider straps to a pad at the back of the head.
  const R = new Acc();
  const hub: V3 = [0, 0.15, -1];
  const ths = GeoBuilder.detail ? [0.35, -0.35, Math.PI - 0.35, Math.PI + 0.35, Math.PI / 2] : [0.1, Math.PI - 0.1];
  // Pushed up on the forehead, the lower straps would cut across the face.
  for (const th of ths.filter((t) => !g.off || Math.sin(t) > -0.05)) strapTo(R, fit, patchAt(fit, P, 0.97, th, 0.002), th === Math.PI / 2 ? [0, 0.75, -0.6] : hub, 0.011, '#1c1e20');
  if (GeoBuilder.detail) strapTo(R, fit, at(norm([0, 0.75, -0.6]), skinT(fit, norm([0, 0.75, -0.6])) + 0.004), hub, 0.011, '#1c1e20');
  const hp = at(norm(hub), skinT(fit, norm(hub)) + 0.005);
  k.on('rubber').sphere(hp[0], hp[1], hp[2], 0.026, '#1c1e20', { scale: [1, 1.2, 0.3] }, seg(10, 6));
  k.mesh('rubber', R);
}

/** Military gas mask: full rubber facepiece, twin eyepieces, a side filter canister and a speech diaphragm. */
function gasMask(k: Kit, fit: HeadFit, g: Gear): void {
  const W = fit.width;
  const P: Patch = {
    cx: 0,
    cy: 0.162,
    outline: oval(0.072 * W, 0.1, 2.2, 0.104),
    lift: (s) => 0.004 + 0.003 * (1 - s),
    dome: { c: [0, 0.118, 0.018], r: [0.058 * W, 0.075, 0.13] },
    k: 0.016,
  };
  const cols = seg(26, 12);
  const A = new Acc();
  const rings = patchRings(fit, P, 0, 1, GeoBuilder.detail ? 7 : 3, cols);
  A.grid(rings, (i, j) => col(g.color, 0.94 + 0.06 * Math.sin(j * 1.3 + i)), false, true);
  // Rolled edge.
  const edge = rings[rings.length - 1]!;
  A.sweep(loop(edge), 0.005, shade(g.color, 0.8), { sides: 4 });
  k.mesh('rubber', A);
  // Eyepieces: metal rings with glass, set just proud of the rubber over the eyes.
  for (const sx of [-1, 1]) {
    const e: V3 = [sx * fit.eye[0] * 1.05, fit.eye[1] + 0.002, 0.1];
    const d = norm([e[0] - CX, e[1] - CY, e[2] - CZ]);
    let t = skinT(fit, d, false) + P.lift(0.5, 0);
    if (P.dome) t = smax(t, ellT(d, P.dome.c, P.dome.r), P.k!);
    const c = at(d, t + 0.006);
    const ax = norm([sx * 0.28, 0.05, 1]);
    const rot = alongRot(ax);
    k.on('metal').tube(c[0], c[1], c[2], 0.023, 0.023, 0.012, '#3a3c3a', { rot }, seg(18, 10));
    const l = add(c, ax, 0.006);
    k.on('lens').tube(l[0], l[1], l[2], 0.019, 0.019, 0.002, '#6a8088', { rot }, seg(16, 8));
  }
  // Speech diaphragm at the front, filter canister on the left cheek.
  const v = patchAt(fit, P, 0.45, -Math.PI / 2, 0.002);
  const vn = patchNormal(fit, P, 0.45, -Math.PI / 2);
  const vc = add(v, vn, 0.008);
  k.on('metal').tube(vc[0], vc[1], vc[2], 0.022, 0.024, 0.016, '#34363a', { rot: alongRot(vn) }, seg(16, 8));
  if (GeoBuilder.detail) {
    const g2 = add(vc, vn, 0.009);
    k.on('metal').tube(g2[0], g2[1], g2[2], 0.016, 0.016, 0.003, '#1e2022', { rot: alongRot(vn) }, 12);
  }
  const fth = Math.PI + 0.55;
  const fp = patchAt(fit, P, 0.6, fth, 0.0);
  const fnn = patchNormal(fit, P, 0.6, fth);
  const fax = norm([fnn[0] * 0.9 - 0.25, fnn[1] - 0.45, fnn[2] * 0.9]);
  filter(k, fp, fax, 0.036, 0.05, g.accent);
  // Head harness: five straps to a pad at the back.
  const R = new Acc();
  const hub: V3 = [0, 0.25, -1];
  for (const th of (GeoBuilder.detail ? [0.2, -0.45, Math.PI - 0.2, Math.PI + 0.45, Math.PI / 2] : [0.1, Math.PI - 0.1]).filter((t) => !g.off || Math.sin(t) > -0.05)) strapTo(R, fit, patchAt(fit, P, 0.98, th, 0.002), th === Math.PI / 2 ? [0, 0.9, -0.4] : hub, 0.012, shade(g.color, 0.75));
  k.mesh('rubber', R);
}

/** Half-face respirator: moulded body over nose and mouth, two filter cartridges, an exhalation valve and two straps. */
function halfMask(k: Kit, fit: HeadFit, g: Gear): void {
  const W = fit.width;
  const P: Patch = {
    cx: 0,
    cy: 0.12,
    outline: oval(0.058 * W, 0.052, 2.3, 0.062, 0.55),
    lift: (s) => 0.004 + 0.004 * (1 - s),
    dome: { c: [0, 0.124, 0.034], r: [0.05 * W, 0.066, 0.096] },
    k: 0.012,
  };
  const cols = seg(26, 12);
  const A = new Acc();
  const rings = patchRings(fit, P, 0, 1, GeoBuilder.detail ? 6 : 2, cols);
  A.grid(rings, (i) => col(g.color, 1 - i * 0.02), false, true);
  A.sweep(loop(rings[rings.length - 1]!), 0.004, shade(g.color, 0.7), { sides: 4 });
  k.mesh(g.color === '#d8d8d0' ? 'plastic' : 'rubber', A);
  // Cartridges low on each cheek, angled out and down.
  for (const sx of [-1, 1]) {
    const th = sx > 0 ? -0.32 : Math.PI + 0.32;
    const p = patchAt(fit, P, 0.66, th, 0);
    const n = patchNormal(fit, P, 0.66, th);
    filter(k, p, norm([n[0] * 0.8 + sx * 0.25, n[1] - 0.25, n[2] * 0.8]), 0.029, 0.022, g.accent);
  }
  const v = patchAt(fit, P, 0.35, -Math.PI / 2, 0.002);
  const vn = patchNormal(fit, P, 0.35, -Math.PI / 2);
  const vc = add(v, vn, 0.006);
  k.on('plastic').tube(vc[0], vc[1], vc[2], 0.015, 0.017, 0.011, shade(g.color, 0.85), { rot: alongRot(vn) }, seg(14, 8));
  if (!g.off) {
    const R = new Acc();
    for (const sx of [-1, 1]) {
      strapTo(R, fit, patchAt(fit, P, 0.98, sx > 0 ? 0.45 : Math.PI - 0.45, 0.002), [0, 0.6, -0.8], 0.01, '#202022');
      strapTo(R, fit, patchAt(fit, P, 0.98, sx > 0 ? -0.15 : Math.PI + 0.15, 0.002), [0, -0.55, -0.85], 0.01, '#202022');
    }
    k.mesh('rubber', R);
  }
}

/** Closed-circuit rebreather: a low-volume mask over eyes and nose and a mouthpiece with twin hoses. */
function rebreather(k: Kit, fit: HeadFit, g: Gear): void {
  const W = fit.width;
  const P: Patch = {
    cx: 0,
    cy: 0.172,
    outline: (th) => {
      const c = Math.cos(th),
        s = Math.sin(th);
      const x = Math.sign(c) * Math.pow(Math.abs(c), 0.75) * 0.063 * W;
      // A nose pocket drops the lower edge in the middle.
      const y = s >= 0 ? Math.pow(s, 0.75) * 0.034 : -Math.pow(-s, 0.75) * (0.024 + 0.02 * (1 - Math.abs(c)) ** 2);
      return [x, y];
    },
    lift: (s) => 0.003 + 0.006 * (1 - s),
    dome: { c: [0, 0.168, -0.004], r: [0.076 * W, 0.07, 0.136] },
    k: 0.01,
  };
  const cols = seg(26, 12);
  const S = new Acc(),
    V = new Acc(),
    F = new Acc();
  S.grid(patchRings(fit, P, 0.78, 1, GeoBuilder.detail ? 2 : 1, cols), () => col('#1a1c1e'), false, true);
  V.grid(patchRings(fit, P, 0, 0.78, GeoBuilder.detail ? 4 : 2, cols, 0.002), () => col('#8aa4ac'), false, true);
  const fr = patchRings(fit, P, 0.78, 0.78, 0, cols, 0.004)[0]!;
  F.sweep(loop(fr), 0.0058, g.color, { sides: 5, flat: 0.75, up: loop(fr).map((p) => norm([p[0] - CX, p[1] - CY, p[2] - CZ])) });
  k.mesh('rubber', S);
  k.mesh('visor', V);
  k.mesh('plastic', F);
  const R = new Acc();
  for (const th of [0, Math.PI]) strapTo(R, fit, patchAt(fit, P, 0.98, th, 0.002), [0, 0.12, -1], 0.012, '#1c1e20');
  k.mesh('rubber', R);
  if (g.off) return;
  // Mouthpiece (dive/surface valve) with hoses down to the counterlungs on the chest.
  const m = fit.surf(0, fit.mouth[1], 0.2);
  const box: V3 = [0, m[1] - 0.004, m[2] + 0.02];
  k.on('plastic').rbox(box[0], box[1], box[2], 0.06, 0.03, 0.03, 0.01, '#2a2c2e', {}, GeoBuilder.detail ? 2 : 1);
  k.on('plastic').tube(box[0], box[1], box[2] + 0.016, 0.011, 0.011, 0.006, g.accent, { rot: [Math.PI / 2, 0, 0] }, 10);
  const H = new Acc();
  for (const sx of [-1, 1]) {
    const hose: V3[] = [
      [sx * 0.03, box[1], box[2]],
      [sx * 0.062, box[1] - 0.02, box[2] - 0.006],
      [sx * 0.078, 0.03, box[2] - 0.02],
      [sx * 0.07, -0.05, 0.08],
    ];
    H.sweep(hose, 0.011, (i) => col('#16181a', i % 2 ? 0.8 : 1), { sides: seg(8, 5) });
  }
  k.mesh('rubber', H);
}

/** Raider face plate cut from scrap: rusty, riveted, with eye slits and breathing holes or a welded filter can. */
function scrapMask(k: Kit, fit: HeadFit, g: Gear): void {
  const W = fit.width;
  const P: Patch = {
    cx: 0,
    cy: 0.158,
    outline: oval(0.07 * W, 0.098, 2.4, 0.102),
    lift: () => 0.012,
    dome: { c: [0, 0.16, -0.035], r: [0.1 * W, 0.138, 0.148] },
    k: 0.02,
  };
  const cols = seg(24, 12);
  const A = new Acc();
  const rings = patchRings(fit, P, 0, 1, GeoBuilder.detail ? 6 : 2, cols);
  A.grid(rings, (i, j) => col(g.color, 0.85 + 0.15 * Math.sin(j * 2.7 + i * 1.9)), false, true);
  A.sweep(loop(rings[rings.length - 1]!), 0.004, shade(g.color, 0.7), { sides: 4 });
  k.mesh('rust', A);
  const pt = (x: number, y: number, out = 0) => {
    const d = norm([x - CX, y - CY, 0.1 - CZ]);
    const t = smax(skinT(fit, d) + 0.012, ellT(d, P.dome!.c, P.dome!.r), P.k!);
    return at(d, t + out);
  };
  // Eye slits.
  for (const sx of [-1, 1]) {
    const p = pt(sx * 0.033, fit.eye[1] + 0.002, 0.001);
    k.on('metal').rbox(p[0], p[1], p[2], 0.042, 0.009, 0.006, 0.002, '#060606', { rot: [0, sx * 0.3, sx * -0.08] }, 1);
  }
  if (g.seed % 2) {
    // A filter can welded over the mouth.
    const p = pt(0, 0.108, -0.004);
    filter(k, p, norm([0, -0.35, 1]), 0.03, 0.05, '#5a5448', 'metal');
  } else
    for (let i = 0; i < (GeoBuilder.detail ? 6 : 0); i++) {
      const p = pt(-0.018 + (i % 3) * 0.018, 0.104 + Math.floor(i / 3) * 0.016, 0.0005);
      k.on('metal').tube(p[0], p[1], p[2], 0.004, 0.004, 0.003, '#080808', { rot: [Math.PI / 2, 0, 0] }, 6);
    }
  if (GeoBuilder.detail)
    for (let i = 0; i < 10; i++) {
      const p = patchAt(fit, P, 0.9, (i / 10) * Math.PI * 2 + 0.3, 0.002);
      rivet(k, p, 0.004, '#8a8070');
    }
  const R = new Acc();
  for (const th of [0.2, Math.PI - 0.2, -0.3, Math.PI + 0.3].filter((t) => !g.off || Math.sin(t) > -0.05)) strapTo(R, fit, patchAt(fit, P, 0.97, th, 0.002), th > 0 && th < Math.PI ? [0, 0.4, -1] : [0, -0.2, -1], 0.013, '#2e241c');
  k.mesh('leather', R);
}

/** Lower-face scrap plate (mouth and chin) – worn with goggles. */
function jawPlate(k: Kit, fit: HeadFit, g: Gear): void {
  const W = fit.width;
  const P: Patch = {
    cx: 0,
    cy: 0.105,
    outline: oval(0.064 * W, 0.044, 2.4, 0.05),
    lift: () => 0.008,
    dome: { c: [0, 0.112, -0.01], r: [0.076 * W, 0.085, 0.13] },
    k: 0.016,
  };
  const cols = seg(22, 10);
  const A = new Acc();
  const rings = patchRings(fit, P, 0, 1, GeoBuilder.detail ? 4 : 2, cols);
  A.grid(rings, (i, j) => col(g.color, 0.85 + 0.15 * Math.sin(j * 2.3 + i)), false, true);
  A.sweep(loop(rings[rings.length - 1]!), 0.004, shade(g.color, 0.7), { sides: 4 });
  k.mesh('rust', A);
  // Painted teeth across the mouth.
  if (GeoBuilder.detail)
    for (let i = -3; i <= 3; i++) {
      const th = -Math.PI / 2 + i * 0.12;
      const p = patchAt(fit, P, 0.35, th, 0.0015);
      k.on('paint').rbox(p[0] + i * 0.008, p[1] + 0.004, p[2], 0.006, 0.016, 0.002, 0.001, '#d0c8b0', { rot: [0, i * 0.09, 0] }, 1);
    }
  const R = new Acc();
  for (const th of [0.1, Math.PI - 0.1]) strapTo(R, fit, patchAt(fit, P, 0.97, th, 0.002), [0, -0.1, -1], 0.012, '#2e241c');
  k.mesh('leather', R);
}

/** Cloth wrapped over nose and mouth and knotted at the back (or pulled down round the neck). */
function wrap(k: Kit, fit: HeadFit, g: Gear): void {
  const W = fit.width;
  const rows = GeoBuilder.detail ? 7 : 3;
  const cols = seg(26, 12);
  const y0 = g.off ? -0.045 : 0.03,
    y1 = g.off ? 0.045 : 0.168;
  const dome = g.off ? { c: [0, 0.0, -0.012] as V3, r: [0.078 * W, 0.12, 0.082] as V3 } : { c: [0, 0.122, -0.01] as V3, r: [0.072 * W, 0.135, 0.128] as V3 };
  const rings: V3[][] = [];
  for (let i = 0; i <= rows; i++) {
    const y = y0 + ((y1 - y0) * i) / rows;
    const ring: V3[] = [];
    for (let j = 0; j < cols; j++) {
      const a = (j / cols) * Math.PI * 2;
      const d = norm([Math.sin(a) * 0.1, y - CY, Math.cos(a) * 0.1 - 0.012 - CZ]);
      // Folds: loose wrinkles, more where the cloth hangs.
      const fold = 0.0025 * Math.sin(a * 9 + i * 0.7) * (GeoBuilder.detail ? 1 : 0);
      const t = smax(skinT(fit, d) + 0.006 + fold, ellT(d, dome.c, dome.r), 0.012);
      ring.push(at(d, t));
    }
    rings.push(ring);
  }
  const A = new Acc();
  A.grid(rings, (i, j) => col(g.cloth, 0.9 + 0.1 * Math.sin((j / cols) * Math.PI * 18 + i * 0.7)), false, false);
  // Rolled top and bottom edges.
  for (const r of [rings[0]!, rings[rings.length - 1]!]) A.sweep(loop(r), 0.0045, shade(g.cloth, 0.85), { sides: 4 });
  // Knot and tails at the back.
  if (!g.off) {
    const kd = norm([0, 0.12 - CY, -1]);
    const kp = at(kd, skinT(fit, kd) + 0.012);
    A.sweep([kp, [kp[0], kp[1] - 0.006, kp[2] - 0.008]], 0.014, shade(g.cloth, 0.9), { sides: 6 });
    k.mesh(g.clothSurf, A);
    for (const s of [-1, 1]) k.blade(g.clothSurf, [kp[0] + s * 0.008, kp[1] - 0.004, kp[2] - 0.006], [kp[0] + s * 0.03, kp[1] - 0.12, kp[2] - 0.02], [0.03, 0.028, 0.02], shade(g.cloth, 0.88), s * 0.3);
  } else k.mesh(g.clothSurf, A);
}

/** Goggles on the eyes: two cups (round metal ones for welding), a bridge and a strap. */
function gogglesOn(k: Kit, fit: HeadFit, g: Gear, up = false): void {
  const weld = g.weld;
  const cups: V3[] = [];
  // Pushed up, they rest on the forehead (or the hair), tilted to the sky.
  const ey = up ? fit.eye[1] + 0.066 : fit.eye[1];
  for (const sx of [-1, 1]) {
    const e: V3 = [sx * fit.eye[0] * (up ? 1.05 : 1), ey, fit.eye[2]];
    const d = norm([e[0] - CX, e[1] - CY + 0.004, 0.1 - CZ]);
    const p = at(d, skinT(fit, d, up) + (up ? 0.016 : 0.012));
    const ax = norm([sx * 0.22, up ? 0.75 : 0.02, 1]);
    const rot = alongRot(ax);
    const r = weld ? 0.021 : 0.023;
    k.on(weld ? 'metal' : 'rubber').tube(p[0], p[1], p[2], r, r * 1.05, 0.02, weld ? '#3a3a36' : '#1a1a1a', { rot }, seg(16, 8));
    const l = add(p, ax, 0.0105);
    k.on('lens').tube(l[0], l[1], l[2], r * 0.82, r * 0.82, 0.002, weld ? '#1a3020' : '#5a8a90', { rot }, seg(14, 8));
    if (GeoBuilder.detail) k.on('metal').torus(l[0], l[1], l[2], r * 0.86, 0.0028, weld ? '#6a6a60' : '#4a4a44', { rot: [rot[0] + Math.PI / 2, rot[1], rot[2]] }, 12);
    cups.push(p);
  }
  const B = new Acc();
  B.sweep([add(cups[0]!, [0.016, 0.002, 0.004]), [0, cups[0]![1] + 0.004, cups[0]![2] + 0.006], add(cups[1]!, [-0.016, 0.002, 0.004])], 0.004, '#2a2a28', { sides: 4 });
  const band = rimLoop(fit, () => ey + 0.006, 0.004, seg(24, 12)).filter((p) => p[2] < 0.05);
  B.sweep(band, 0.008, '#1e1e1c', { sides: 4, flat: 0.35, up: radial(band, -0.012) });
  k.mesh('rubber', B);
}

// ------------------------------------------------------------------ hoods and helmets

/**
 * A hood (or cowl) as rings by height: over the head it keeps `lift` off
 * skin and hair, below the jaw it drapes out to the shoulders. The face
 * opening is a half-angle per height.
 */
function hood(k: Kit, fit: HeadFit, g: Gear, cowl: boolean, neo: boolean): void {
  const W = fit.width;
  const rows = GeoBuilder.detail ? (cowl ? 13 : 10) : 5;
  const cols = seg(22, 10);
  const yBot = neo ? -0.035 : cowl ? -0.11 : -0.075;
  const lift = neo ? 0.003 : cowl ? 0.03 : 0.02;
  // Face opening: half-angle by height (0 = closed), centred on the face.
  const open = (y: number) => {
    const yc = neo ? 0.15 : 0.152,
      ry = neo ? 0.098 : cowl ? 0.1 : 0.108;
    const u = (y - yc) / ry;
    return u * u >= 1 ? 0 : (neo ? 0.78 : cowl ? 0.72 : 0.92) * Math.sqrt(1 - u * u);
  };
  // Drape radius below the head, out over the neck and onto the shoulders.
  const drape = (y: number) => (neo ? 0.062 : 0.074 + (cowl ? 0.07 : 0.05) * sstep(0.08, yBot, y)) * (0.95 + 0.05 * W);
  const top = fit.top;
  const rings: V3[][] = [];
  const ys: number[] = [];
  for (let i = 0; i <= rows; i++) {
    // Denser near the crown where the rings shrink fast.
    const t = i / rows;
    ys.push(yBot + (top + lift + (cowl ? 0.012 : 0) - yBot) * (1 - (1 - t) ** 1.35));
  }
  for (let i = 0; i < ys.length; i++) {
    const y = ys[i]!;
    const last = i === ys.length - 1;
    const a0 = open(y);
    const ring: V3[] = [];
    for (let j = 0; j <= cols; j++) {
      // Open grid from one edge of the face opening round the back to the other.
      const a = a0 + (j / cols) * (Math.PI * 2 - a0 * 2);
      const sx = Math.sin(a),
        cz = Math.cos(a);
      if (last) {
        ring.push([0, y, -0.015]);
        continue;
      }
      let r = levelR(fit, y, sx, cz, -0.008, !neo) + lift;
      // Gathered volume at the back of the head; folds below.
      if (!neo) r += 0.012 * sstep(0.2, -0.6, cz) * sstep(0.05, 0.2, y) + (GeoBuilder.detail ? 0.003 * Math.sin(a * 7 + y * 30) * sstep(0.12, yBot, y) : 0);
      if (y < 0.12) r = smax(r, drape(y), 0.02);
      // The cowl's brim reaches forward past the face.
      const brim = cowl ? 0.035 * sstep(0.6, 0, Math.abs(a - Math.PI) < 3 ? Math.min(a, Math.PI * 2 - a) - a0 : 1) * sstep(0.04, 0.12, y) : 0;
      // The crown rises to a soft point on cowls.
      ring.push([sx * r * (cowl ? 1.03 : 1), y, cz * r - 0.008 + brim * Math.max(0, cz)]);
    }
    rings.push(ring);
  }
  const A = new Acc();
  const cc = (i: number, j: number) => col(g.cloth, (0.9 + 0.08 * Math.sin((j / cols) * 30 + i)) * (1 - 0.18 * sstep(0.3, 0, ys[i]! - yBot)));
  A.grid(rings, cc, true, false);
  // Inside: darker, seen through the opening.
  if (GeoBuilder.detail || cowl) A.grid(rings, (i) => col(g.cloth, 0.38 + 0.1 * (i / rows)), true, true);
  // Rolled edge round the face opening and along the hem.
  const edge: V3[] = [];
  for (const r of rings) edge.push(r[0]!);
  const other: V3[] = [];
  for (const r of rings) other.push(r[r.length - 1]!);
  const rim = [...edge.slice().reverse(), ...other].filter((p, i, arr) => i === 0 || Math.hypot(p[0] - arr[i - 1]![0], p[1] - arr[i - 1]![1], p[2] - arr[i - 1]![2]) > 1e-4);
  A.sweep(rim.filter((p) => p[1] > yBot + 0.01), neo ? 0.004 : 0.007, shade(g.cloth, 0.82), { sides: 5 });
  A.sweep(rings[0]!, neo ? 0.004 : 0.006, shade(g.cloth, 0.8), { sides: 4 });
  k.mesh(g.clothSurf, A);
  if (cowl && GeoBuilder.detail)
    // Frayed strips of kelp-cloth hanging from the hem.
    for (let i = 0; i < 9; i++) {
      const j = Math.round((i / 9) * cols + 1);
      const p = rings[0]![Math.min(cols, j)]!;
      k.blade(g.clothSurf, p, [p[0] * 1.08, p[1] - 0.06 - (i % 3) * 0.025, p[2] * 1.08], [0.02, 0.016, 0.006], shade(g.cloth, 0.75 + (i % 2) * 0.1), i * 0.6);
    }
  if (neo && GeoBuilder.detail) {
    // Seam over the crown.
    const seam: V3[] = [];
    for (let i = 0; i <= 10; i++) {
      const a = Math.PI * (0.62 + i * 0.076);
      const d = norm([0, Math.sin(a), Math.cos(a)]);
      seam.push(at(d, skinT(fit, d, false) + lift + 0.0012));
    }
    const S = new Acc();
    S.sweep(seam, 0.0015, shade(g.cloth, 0.6), { sides: 3 });
    k.mesh(g.clothSurf, S);
  }
}

/** Shell over the skull down to an edge height per azimuth (helmets). */
function skullShell(fit: HeadFit, edge: (a: number) => number, lift: number, dome: { c: V3; r: V3 }, rows: number, cols: number, k = 0.012): { rings: V3[][]; dirs: V3[][] } {
  const rings: V3[][] = [],
    dirs: V3[][] = [];
  for (let i = 0; i <= rows; i++) {
    const ring: V3[] = [],
      dr: V3[] = [];
    for (let j = 0; j < cols; j++) {
      const a = (j / cols) * Math.PI * 2;
      // Polar angle from the crown down to where this azimuth's edge lies.
      const yEdge = edge(a);
      const th1 = Math.acos(Math.max(-0.99, Math.min(0.99, (yEdge - CY) / 0.13)));
      const th = Math.max(0.02, (i / rows) * th1);
      const d = norm([Math.sin(th) * Math.sin(a), Math.cos(th), Math.sin(th) * Math.cos(a)]);
      const t = smax(skinT(fit, d) + lift, ellT(d, dome.c, dome.r), k);
      ring.push(at(d, t));
      dr.push(d);
    }
    rings.push(ring);
    dirs.push(dr);
  }
  return { rings, dirs };
}

/** Sealed Consortium helmet: white shell, smoked wrap-round visor, breathing module, neck seal. */
function sealedHelmet(k: Kit, fit: HeadFit, g: Gear): void {
  const W = fit.width;
  const rows = GeoBuilder.detail ? 10 : 5;
  const cols = seg(28, 12);
  const dome = { c: [0, 0.178, -0.004] as V3, r: [0.122 * W, 0.15, 0.138] as V3 };
  const edge = (a: number) => 0.05 + 0.03 * sstep(0.5, -0.9, Math.cos(a));
  const { rings } = skullShell(fit, edge, 0.024, dome, rows, cols, 0.02);
  // Visor window in (row, azimuth) space: a rounded rectangle on the front.
  const inVisor = (i: number, j: number) => {
    const a = ((j / cols) * Math.PI * 2 + Math.PI) % (Math.PI * 2) - Math.PI;
    const v = i / rows;
    const u = a / 1.2,
      w = (v - 0.6) / 0.17;
    return Math.pow(Math.abs(u), 4) + Math.pow(Math.abs(w), 4) < 1;
  };
  const A = new Acc();
  const base = A.count;
  for (const r of rings) for (const p of r) A.vert(p[0], p[1], p[2], 0, 0, 0, col(g.shell));
  for (let i = 0; i < rings.length - 1; i++)
    for (let j = 0; j < cols; j++) {
      const jj = (j + 1) % cols;
      if (inVisor(i + 0.5, j + 0.5)) continue;
      const a = base + i * cols + j,
        b = base + i * cols + jj,
        c = base + (i + 1) * cols + jj,
        d = base + (i + 1) * cols + j;
      A.quad(a, d, c, b);
    }
  A.smooth(base);
  k.mesh('plastic', A);
  // Visor: its own surface, slightly proud of the shell, framed.
  const V = new Acc();
  const vr = GeoBuilder.detail ? 6 : 3,
    vc = seg(28, 12);
  const vRings: V3[][] = [];
  for (let i = 0; i <= vr; i++) {
    const s = i / vr;
    const ring: V3[] = [];
    for (let j = 0; j < vc; j++) {
      const t = (j / vc) * Math.PI * 2;
      const c = Math.cos(t),
        sn = Math.sin(t);
      const u = Math.sign(c) * Math.pow(Math.abs(c), 0.5) * 1.22 * s,
        v = 0.6 + Math.sign(sn) * Math.pow(Math.abs(sn), 0.5) * 0.185 * s;
      const yEdge = edge(u);
      const th = v * Math.acos(Math.max(-0.99, Math.min(0.99, (yEdge - CY) / 0.13)));
      const d = norm([Math.sin(th) * Math.sin(u), Math.cos(th), Math.sin(th) * Math.cos(u)]);
      ring.push(at(d, smax(skinT(fit, d) + 0.024, ellT(d, dome.c, dome.r), 0.02) + 0.003));
    }
    vRings.push(ring);
  }
  V.grid(vRings, () => col('#1c2630'), false, true);
  k.mesh('smoked', V);
  const F = new Acc();
  const fr = vRings[vRings.length - 1]!;
  F.sweep(loop(fr), 0.007, '#3a3e42', { sides: 5, flat: 0.7, up: loop(fr).map((p) => norm([p[0] - CX, p[1] - CY, p[2] - CZ])) });
  // Neck seal down into the collar.
  const bottom = rings[rings.length - 1]!;
  const seal: V3[][] = [bottom, bottom.map((p) => [p[0] * 0.72, -0.035, p[2] * 0.72 - 0.01] as V3), bottom.map((p) => [p[0] * 0.66, -0.07, p[2] * 0.66 - 0.012] as V3)];
  F.grid(seal, (i) => col('#2a2e32', 1 - i * 0.15), false, false);
  k.mesh('rubber', F);
  // Breathing module under the visor, side modules, a red stripe over the crown.
  const md = norm([0, -0.42, 1]);
  const mp = at(md, smax(skinT(fit, md) + 0.024, ellT(md, dome.c, dome.r), 0.02) + 0.012);
  k.on('plastic').rbox(mp[0], mp[1], mp[2], 0.07, 0.04, 0.03, 0.012, '#c8ccd0', { rot: [0.4, 0, 0] }, GeoBuilder.detail ? 2 : 1);
  if (GeoBuilder.detail)
    for (let i = -2; i <= 2; i++) k.on('metal').rbox(mp[0] + i * 0.011, mp[1] - 0.002, mp[2] + 0.016, 0.005, 0.022, 0.004, 0.001, '#2a2e32', { rot: [0.4, 0, 0] }, 1);
  for (const sx of [-1, 1]) {
    const sd = norm([sx, 0.02, -0.05]);
    const sp = at(sd, smax(skinT(fit, sd) + 0.024, ellT(sd, dome.c, dome.r), 0.02) + 0.004);
    k.on('plastic').tube(sp[0], sp[1], sp[2], 0.03, 0.032, 0.014, '#b8bec2', { rot: [0, 0, Math.PI / 2] }, seg(16, 8));
    k.on('paint').tube(sp[0] + sx * 0.008, sp[1], sp[2], 0.012, 0.012, 0.004, g.accent, { rot: [0, 0, Math.PI / 2] }, 10);
  }
  if (GeoBuilder.detail) {
    const st: V3[] = [];
    for (let i = 0; i <= 8; i++) {
      const th = -0.5 + i * 0.16;
      const d = norm([0, Math.cos(th), -Math.sin(th)]);
      st.push(at(d, smax(skinT(fit, d) + 0.024, ellT(d, dome.c, dome.r), 0.02) + 0.0012));
    }
    const S = new Acc();
    S.sweep(st, 0.008, g.accent, { sides: 4, flat: 0.15, up: st.map((p) => norm([p[0] - CX, p[1] - CY, p[2] - CZ])) });
    k.mesh('paint', S);
  }
}

/** Open helmet over the skull: a ballistic helmet (Tidewatch) or a welded scrap helmet (raiders). */
function openHelmet(k: Kit, fit: HeadFit, g: Gear, scrap: boolean): void {
  const W = fit.width;
  const rows = GeoBuilder.detail ? 7 : 4;
  const cols = seg(24, 12);
  // Low at the back, above the ears at the sides, a brow line at the front.
  const edge = (a: number) => {
    const c = Math.cos(a);
    return scrap ? 0.2 + 0.035 * c : 0.214 + 0.04 * sstep(0.2, 0.9, c) - 0.05 * sstep(-0.3, -0.9, c) - 0.03 * (1 - Math.abs(c)) ** 3;
  };
  const dome = { c: [0, 0.19, -0.008] as V3, r: [0.118 * W, 0.126, 0.128] as V3 };
  const { rings } = skullShell(fit, edge, scrap ? 0.014 : 0.018, dome, rows, cols, 0.014);
  const A = new Acc();
  A.grid(rings, (i, j) => col(g.shell, scrap ? 0.82 + 0.18 * Math.sin(j * 1.9 + i * 2.3) : 0.96 + 0.04 * Math.sin(j)), false, true);
  // Inner face of the rim so the edge has thickness.
  const rim = rings[rings.length - 1]!;
  A.sweep(loop(rim), 0.006, scrap ? shade(g.shell, 0.7) : '#1e2022', { sides: 5 });
  k.mesh(scrap ? 'rust' : 'paint', A);
  // Chin strap.
  const S = new Acc();
  for (const sx of [-1, 1]) {
    const j = Math.round(((sx > 0 ? Math.PI / 2 : Math.PI * 1.5) / (Math.PI * 2)) * cols) % cols;
    const p = rim[j]!;
    S.sweep([p, [sx * 0.074 * W, 0.12, 0.018], [sx * 0.05, 0.072, 0.05], [0, 0.058, 0.066]], 0.008, scrap ? '#2e241c' : '#2a2a26', { sides: 4, flat: 0.3, up: [sx, 0, 0] });
  }
  k.mesh(scrap ? 'leather' : 'canvas', S);
  if (scrap) {
    // Riveted seams and a crest.
    if (GeoBuilder.detail)
      for (let i = 0; i < 12; i++) {
        const p = rings[Math.round(rows * 0.6)]![Math.round((i / 12) * cols) % cols]!;
        rivet(k, p, 0.0045, '#7a7060');
      }
    const crest: V3[] = [];
    for (let i = 0; i <= 6; i++) crest.push(rings[Math.min(rows, Math.round(i * 0.5 * (rows / 3)))]![0]!);
    const top = rings[0]![0]!;
    k.cone('rust', [top[0], top[1] - 0.01, top[2] + 0.05], [top[0], top[1] + 0.035, top[2] - 0.01], 0.012, 0.002, shade(g.shell, 0.9), {}, 5);
    k.cone('rust', [top[0], top[1] - 0.01, top[2] - 0.04], [top[0], top[1] + 0.045, top[2] - 0.08], 0.012, 0.002, shade(g.shell, 0.85), {}, 5);
  } else if (GeoBuilder.detail) {
    // Front mount plate, side rails and a cover band.
    const f = rings[Math.round(rows * 0.7)]![0]!;
    k.on('paint').rbox(f[0], f[1], f[2] + 0.004, 0.04, 0.026, 0.01, 0.004, shade(g.shell, 0.7), { rot: [-0.5, 0, 0] }, 1);
    for (const sx of [-1, 1]) {
      const p = rings[Math.round(rows * 0.8)]![Math.round(((sx > 0 ? 0.25 : 0.75) * cols)) % cols]!;
      k.on('paint').rbox(p[0] + sx * 0.004, p[1], p[2], 0.008, 0.014, 0.07, 0.003, '#2a2e30', {}, 1);
    }
    const band = rings[Math.round(rows * 0.55)]!.map((p) => [p[0] * 1.02, p[1], p[2] * 1.02 - 0.0002] as V3);
    const B = new Acc();
    B.sweep(loop(band), 0.009, '#2e3a2a', { sides: 4, flat: 0.25, up: radial(band, -0.008) });
    k.mesh('canvas', B);
  }
}

// ------------------------------------------------------------------ hats

/** A two-sided brim from a loop: width and droop per point (by angle from the front). */
function brim(A: Acc, lp: V3[], width: (a: number) => number, drop: (a: number) => number, color: THREE.ColorRepresentation, under: THREE.ColorRepresentation): void {
  const n = lp.length - 1;
  const outer = lp.map((p, i) => {
    const a = (i / n) * Math.PI * 2;
    const l = Math.hypot(p[0], p[2] + 0.012) || 1;
    const w = width(a);
    return [p[0] + (p[0] / l) * w, p[1] - drop(a), p[2] + ((p[2] + 0.012) / l) * w] as V3;
  });
  A.grid([lp, outer], color, true, true);
  A.grid([lp, outer], under, true, false);
  A.sweep(outer, 0.003, color, { sides: 4 });
}

function hat(k: Kit, fit: HeadFit, g: Gear, coat: string): void {
  const n = GeoBuilder.seg(28, 14);
  const A = new Acc();
  // Hat line: just above the brows at the front, lower at the back.
  const line = (h: number) => (p: V3) => p[1] - (h - 0.022 * Math.max(0, -(p[2] - 0.0) / 0.1));
  const lineY = (h: number) => (a: number) => h - 0.022 * Math.max(0, -Math.cos(a));
  let surf: Wear = 'knit';
  if (g.hat === 'knit') {
    const c0 = ['#8a3a2a', '#3a4a5a', '#5a5a4a', '#c8b890', '#2a2a2a', '#6a5a3a'][g.seed % 6]!;
    const cc = new THREE.Color(c0);
    fit.cover(A, line(0.222), (p) => 0.007 + 0.006 * Math.max(0, p[1] - 0.26) * 20, (p) => cc.clone().multiplyScalar(0.92 + 0.12 * Math.sin(Math.atan2(p[0], p[2]) * 40)));
    const lp = rimLoop(fit, lineY(0.232), 0.012, n);
    A.sweep(lp, 0.015, (i) => new THREE.Color(c0).multiplyScalar(0.85 + 0.1 * (i % 2)), { sides: 6, flat: 0.8, up: radial(lp, -0.012) });
  } else if (g.hat === 'souwester') {
    surf = 'oilcloth';
    const c0 = ['#c8a040', '#d8b030', '#c85a20', '#d0c48a'][g.seed % 4]!;
    fit.cover(A, line(0.212), () => 0.009, () => new THREE.Color(c0));
    const lp = rimLoop(fit, lineY(0.222), 0.009, n);
    // Short brim at the front, long at the back to shed the rain.
    brim(A, lp, (a) => 0.03 + 0.055 * (1 - Math.cos(a)) * 0.5, (a) => -0.004 + 0.052 * ((1 - Math.cos(a)) * 0.5) ** 0.8, c0, shade(c0, 0.7));
    for (const s of [-1, 1]) k.limb('leather', lp[Math.round(n * (s > 0 ? 0.25 : 0.75))]!, [s * 0.035, 0.075, 0.062], 0.003, '#3a2a1e', {}, 4);
  } else if (g.hat === 'straw') {
    surf = 'canvas';
    const c0 = '#c8b070';
    const lp = rimLoop(fit, lineY(0.225), 0.012, n);
    // Straight crown rising from the band, a flat top, and a wide brim.
    const crown = lp.map((p) => [p[0] * 0.95, fit.top + 0.022, (p[2] + 0.012) * 0.95 - 0.012] as V3);
    const lid = lp.map(() => [0, fit.top + 0.03, -0.012] as V3);
    A.grid([crown, lp], (i) => new THREE.Color(c0).multiplyScalar(0.95 + i * 0.05), true, true);
    A.grid([lid, crown], () => new THREE.Color(c0), true, true);
    A.sweep(lp.map((p) => [p[0] * 1.01, p[1] + 0.012, (p[2] + 0.012) * 1.01 - 0.012] as V3), 0.009, '#6a3a2a', { sides: 4, flat: 0.4, up: [1, 0, 0] });
    brim(A, lp, () => 0.075, () => 0.012, shade(c0, 0.95), shade(c0, 0.75));
  } else if (g.hat === 'cap' || g.hat === 'peaked') {
    surf = 'twill';
    const peaked = g.hat === 'peaked';
    const c0 = peaked ? g.shell : shade(coat, 0.8);
    const lp = rimLoop(fit, lineY(0.226), 0.007, n);
    if (peaked) {
      // Officer's cap: a band, a wide flat crown and a black peak with a badge.
      const crown = lp.map((p) => [p[0] * 1.3, fit.top - 0.028 + 0.012 * Math.max(0, p[2]) * 10, (p[2] + 0.012) * 1.36 - 0.004] as V3);
      const lid = lp.map(() => [0, fit.top - 0.016, 0.0] as V3);
      A.grid([lp, crown], (i) => col(c0, 1 - i * 0.05), true, false);
      A.grid([crown, lid], () => col(c0, 1.05), true, false);
      A.sweep(lp.map((p) => [p[0] * 1.01, p[1] + 0.012, (p[2] + 0.012) * 1.01 - 0.012] as V3), 0.012, g.accent, { sides: 4, flat: 0.3, up: radial(lp, -0.012) });
      const front = lp.filter((_, i) => Math.cos((i / n) * Math.PI * 2) > 0.5);
      const vis = front.map((p) => [p[0] * 1.04, p[1] - 0.018, p[2] + 0.05] as V3);
      const P = new Acc();
      P.grid([front, vis], '#121214', true, true);
      P.grid([front, vis], '#0a0a0c', true, false);
      k.mesh('leather', P);
      const b = lp[0]!;
      k.on('metal').sphere(b[0], b[1] + 0.03, b[2] + 0.012, 0.011, g.accent, { scale: [1, 0.8, 0.3] }, 8);
    } else {
      fit.cover(A, line(0.218), () => 0.006, () => new THREE.Color(c0));
      A.sweep(lp, 0.005, shade(c0, 0.8), { sides: 4 });
      const front = lp.filter((_, i) => Math.cos((i / n) * Math.PI * 2) > 0.55);
      const vis = front.map((p) => [p[0] * 1.05, p[1] - 0.012, p[2] + 0.045] as V3);
      A.grid([front, vis], shade(c0, 0.75), true, true);
      A.grid([front, vis], shade(c0, 0.5), true, false);
    }
  }
  if (A.count) k.mesh(surf, A);
}

// ------------------------------------------------------------------ assembly

/** Rotate gear built on the face about a pivot (pushed up or hanging down), a little outward. */
function moved(k: Kit, build: (t: Kit) => void, angle: number, pivot: V3, grow: number): void {
  const t = new Kit();
  build(t);
  const m = new THREE.Matrix4()
    .makeTranslation(pivot[0], pivot[1], pivot[2])
    .multiply(new THREE.Matrix4().makeRotationX(angle))
    .multiply(new THREE.Matrix4().makeScale(grow, grow, grow))
    .multiply(new THREE.Matrix4().makeTranslation(-pivot[0], -pivot[1], -pivot[2]));
  t.transferTo(k, m);
}

const FACE: Record<Exclude<FaceGear, 'none' | 'visor'>, (k: Kit, fit: HeadFit, g: Gear) => void> = {
  dive: diveMask,
  gas: gasMask,
  half: halfMask,
  rebreather,
  scrap: scrapMask,
  jaw: jawPlate,
  wrap,
};

/** Build all headgear for a head into its kit. `coat` is the outfit's top colour (caps match it). */
export function headgear(k: Kit, fit: HeadFit, g: Gear, coat: string): void {
  // Head first, so masks' straps can sit over hoods where both are worn.
  if (g.hat === 'hood' || g.hat === 'cowl' || g.hat === 'neohood') hood(k, fit, g, g.hat === 'cowl', g.hat === 'neohood');
  else if (g.hat === 'helmet') sealedHelmet(k, fit, g);
  else if (g.hat === 'combat' || g.hat === 'scrap') openHelmet(k, fit, g, g.hat === 'scrap');
  else if (g.hat !== 'none') hat(k, fit, g, coat);
  const f = g.face;
  if (f !== 'none' && f !== 'visor') {
    const build = FACE[f];
    if (!g.off) build(k, fit, g);
    else if (f === 'wrap') build(k, fit, g);
    // Respirators and jaw plates hang under the chin; masks are pushed up onto the forehead.
    else if (f === 'half' || f === 'jaw') moved(k, (t) => build(t, fit, g), 0.95, [0, 0.11, -0.03], 1.06);
    else moved(k, (t) => build(t, fit, g), -1.12, [0, 0.168, -0.01], 1.07);
  }
  const goggles = g.goggles !== 'none' && g.hat !== 'helmet' && f !== 'dive' && f !== 'gas' && f !== 'rebreather' && (f !== 'scrap' || g.off);
  if (goggles) {
    if (g.goggles === 'eyes') gogglesOn(k, fit, g);
    else gogglesOn(k, fit, g, true);
  }
}
