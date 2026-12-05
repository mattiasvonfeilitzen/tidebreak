/**
 * Boat models: Skärvan (rebuilt when an upgrade changes its look), the
 * raiders' skiffs and the kelp serpent. Boat local frame: forward is −Z,
 * y = 0 is the waterline, deck top at DECK_Y.
 */
import * as THREE from 'three';
import { glow } from './util';
import { raider, type CharModel } from './characters';
import { Kit, sculpt, hullGeo, mix, shade, lerp3, type Tone, type V3 } from './sculpt';
import type { BoatUpgrade } from '../../state/GameState';

import { mergeGeometries } from 'three/examples/jsm/utils/BufferGeometryUtils.js';
import type { GeoBuilder } from '../GeoBuilder';
import { clothMaterial, modelMaterial } from '../materials';
import { Kit as MKit, flatten, limb, rod, rotTo, roundPoly, slab, sweep, zrod, type V3 as P3 } from './weapons';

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

// ================================================================ hull surfaces

/** A displacement hull described by its lines (bow towards −Z). */
interface HullSpec {
  bow: number;
  stern: number;
  /** Half breadth at the sheer. */
  beam(z: number): number;
  keel(z: number): number;
  sheer(z: number): number;
  /** Sheer breadth over chine breadth, minus one. */
  flare(z: number): number;
  /** Bilge superellipse exponent: ~1.3 a V entry, 2.5 round, 5 boxy. */
  bilge(z: number): number;
  /** Height of the bilge top as a fraction from keel to sheer. */
  chine: number;
  deckY: number;
  /** Bulwark thickness. */
  wall: number;
  paint(x: number, y: number, z: number): THREE.Color;
  inner: string;
  stations: number;
}

const clamp01 = (v: number) => Math.max(0, Math.min(1, v));
function hash(n: number): number {
  const s = Math.sin(n * 127.1 + 311.7) * 43758.5453;
  return s - Math.floor(s);
}

/** Hull half-section (x, y), keel to sheer, at station z. */
function section(h: HullSpec, z: number, bilgePts = 8, sidePts = 4): [number, number][] {
  const B = h.beam(z),
    K = h.keel(z),
    H = h.sheer(z),
    fl = h.flare(z),
    m = h.bilge(z);
  const bc = B / (1 + fl),
    yc = K + (H - K) * h.chine;
  const out: [number, number][] = [];
  for (let i = 0; i < bilgePts; i++) {
    const phi = Math.pow(i / (bilgePts - 1), 0.85) * (Math.PI / 2);
    out.push([bc * Math.pow(Math.sin(phi), 2 / m), yc - (yc - K) * Math.pow(Math.cos(phi), 2 / m)]);
  }
  for (let j = 1; j <= sidePts; j++) {
    const t = j / sidePts;
    out.push([bc * (1 + fl * Math.pow(t, 1.3)), yc + (H - yc) * t]);
  }
  return out;
}
/** Half breadth of the hull at height y of station z. */
function halfAt(h: HullSpec, z: number, y: number): number {
  const B = h.beam(z),
    K = h.keel(z),
    H = h.sheer(z),
    fl = h.flare(z),
    m = h.bilge(z);
  const bc = B / (1 + fl),
    yc = K + (H - K) * h.chine;
  if (y >= yc) return bc * (1 + fl * Math.pow(clamp01((y - yc) / Math.max(1e-6, H - yc)), 1.3));
  const c = Math.pow(clamp01((yc - y) / Math.max(1e-6, yc - K)), m / 2);
  return bc * Math.pow(Math.max(0, 1 - c * c), 1 / m);
}

/** Indexed grid from rows of points; normals computed, flipped to face `out`. */
function grid(rows: THREE.Vector3[][], color: (p: THREE.Vector3) => THREE.Color, probe: { row: number; col: number; out: THREE.Vector3 }, uv = 0.5): THREE.BufferGeometry {
  const pos: number[] = [],
    col: number[] = [],
    uvs: number[] = [],
    idx: number[] = [];
  const W = rows[0]!.length;
  for (const r of rows)
    for (const p of r) {
      pos.push(p.x, p.y, p.z);
      const c = color(p);
      col.push(c.r, c.g, c.b);
      uvs.push((p.z + p.x * 0.3) * uv, p.y * uv);
    }
  for (let i = 0; i < rows.length - 1; i++)
    for (let j = 0; j < W - 1; j++) {
      const a = i * W + j,
        b = a + 1,
        c = a + W,
        d = c + 1;
      idx.push(a, c, b, b, c, d);
    }
  const g = new THREE.BufferGeometry();
  g.setAttribute('position', new THREE.Float32BufferAttribute(pos, 3));
  g.setAttribute('color', new THREE.Float32BufferAttribute(col, 3));
  g.setAttribute('uv', new THREE.Float32BufferAttribute(uvs, 2));
  g.setIndex(idx);
  g.computeVertexNormals();
  const n = new THREE.Vector3().fromBufferAttribute(g.getAttribute('normal') as THREE.BufferAttribute, probe.row * W + probe.col);
  if (n.dot(probe.out) < 0) {
    for (let i = 0; i < idx.length; i += 3) [idx[i + 1], idx[i + 2]] = [idx[i + 2]!, idx[i + 1]!];
    g.setIndex(idx);
    g.computeVertexNormals();
  }
  return g;
}

/** Closed polygon (both faces) for a transom; `n` the outward normal. */
function cap(ring: THREE.Vector3[], color: (p: THREE.Vector3) => THREE.Color, n: THREE.Vector3): THREE.BufferGeometry {
  const c = ring.reduce((a, p) => a.add(p), new THREE.Vector3()).divideScalar(ring.length);
  const pos: number[] = [],
    nor: number[] = [],
    col: number[] = [],
    uvs: number[] = [],
    idx: number[] = [];
  for (const side of [1, -1]) {
    const base = pos.length / 3;
    for (const p of [c, ...ring]) {
      pos.push(p.x, p.y, p.z);
      nor.push(n.x * side, n.y * side, n.z * side);
      const k = color(p);
      col.push(k.r, k.g, k.b);
      uvs.push(p.x * 0.5, p.y * 0.5);
    }
    for (let i = 0; i < ring.length; i++) {
      const a = base + 1 + i,
        b = base + 1 + ((i + 1) % ring.length);
      idx.push(base, a, b);
    }
  }
  const g = new THREE.BufferGeometry();
  g.setAttribute('position', new THREE.Float32BufferAttribute(pos, 3));
  g.setAttribute('normal', new THREE.Float32BufferAttribute(nor, 3));
  g.setAttribute('color', new THREE.Float32BufferAttribute(col, 3));
  g.setAttribute('uv', new THREE.Float32BufferAttribute(uvs, 2));
  // Orient each half so its triangles face its normal.
  const half = idx.length / 2;
  const t = new THREE.Vector3(),
    u = new THREE.Vector3(),
    v = new THREE.Vector3();
  for (let h = 0; h < 2; h++) {
    const i0 = h * half;
    const a = new THREE.Vector3().fromArray(pos, idx[i0]! * 3),
      b = new THREE.Vector3().fromArray(pos, idx[i0 + 1]! * 3),
      cc = new THREE.Vector3().fromArray(pos, idx[i0 + 2]! * 3);
    t.subVectors(b, a);
    u.subVectors(cc, a);
    v.crossVectors(t, u);
    const want = h === 0 ? 1 : -1;
    if (v.dot(n) * want < 0) for (let i = i0; i < i0 + half; i += 3) [idx[i + 1], idx[i + 2]] = [idx[i + 2]!, idx[i + 1]!];
  }
  g.setIndex(idx);
  return g;
}

/**
 * The hull shell: outside, inner bulwarks above the deck, a transom (and a
 * bow transom for blunt scows) and the dark deck bed under the planks. One
 * vertex-coloured mesh.
 */
function hullMesh(h: HullSpec): THREE.Mesh {
  const N = h.stations;
  const zs: number[] = [];
  for (let i = 0; i <= N; i++) zs.push(h.stern + (h.bow - h.stern) * (1 - Math.pow(1 - i / N, 1.3)));
  const paint = (p: THREE.Vector3) => h.paint(p.x, p.y, p.z);
  const rows = zs.map((z) => {
    const s = section(h, z);
    return [...s.slice(1).reverse().map(([x, y]) => new THREE.Vector3(-x, y, z)), ...s.map(([x, y]) => new THREE.Vector3(x, y, z))];
  });
  const M = rows[0]!.length;
  const parts = [grid(rows, paint, { row: Math.round(N / 2), col: M - 2, out: new THREE.Vector3(1, 0, 0) })];
  parts.push(cap(rows[0]!, paint, new THREE.Vector3(0, 0, Math.sign(h.stern - h.bow))));
  if (h.beam(h.bow) > 0.05) parts.push(cap(rows[N]!, paint, new THREE.Vector3(0, 0, Math.sign(h.bow - h.stern))));
  // Inner bulwarks.
  const innerCol = () => new THREE.Color(h.inner);
  for (const s of [1, -1]) {
    const r = zs.map((z) => {
      const H = h.sheer(z);
      return [h.deckY - 0.02, (h.deckY + H) / 2, H].map((y) => new THREE.Vector3(s * Math.max(0, halfAt(h, z, y) - h.wall), y, z));
    });
    parts.push(grid(r, innerCol, { row: Math.round(N / 2), col: 1, out: new THREE.Vector3(-s, 0, 0) }));
  }
  // Deck bed.
  const outline: THREE.Vector2[] = [];
  for (const z of zs) outline.push(new THREE.Vector2(Math.max(0, halfAt(h, z, h.deckY) - h.wall), -z));
  for (const z of [...zs].reverse()) outline.push(new THREE.Vector2(-Math.max(0, halfAt(h, z, h.deckY) - h.wall), -z));
  const bed = new THREE.ShapeGeometry(new THREE.Shape(outline));
  bed.rotateX(-Math.PI / 2);
  bed.translate(0, h.deckY - 0.012, 0);
  const bc = new THREE.Color('#231d17');
  const cols: number[] = [];
  for (let i = 0; i < bed.getAttribute('position').count; i++) cols.push(bc.r, bc.g, bc.b);
  bed.setAttribute('color', new THREE.Float32BufferAttribute(cols, 3));
  parts.push(bed);
  const merged = mergeGeometries(parts, false)!;
  for (const g of parts) g.dispose();
  const mesh = new THREE.Mesh(merged, modelMaterial('paint'));
  mesh.castShadow = mesh.receiveShadow = true;
  return mesh;
}

/** Deck planks between the bulwarks, butt joints staggered, from the transom forwards. */
function planks(b: GeoBuilder, h: HullSpec, w: number, from: number, to: number, color: string): void {
  const gap = 0.012;
  const half = Math.max(0, halfAt(h, (from + to) / 2, h.deckY) - h.wall);
  const n = Math.floor((half * 2) / (w + gap));
  for (let i = 0; i < n; i++) {
    const x = -half + (w + gap) * (i + 0.5) + (half * 2 - n * (w + gap)) / 2;
    const edge = Math.abs(x) + w / 2;
    // The run of this lane that fits between the bulwarks, walking forwards from the stern.
    const dir = Math.sign(from - to);
    let z0 = NaN,
      z1 = NaN;
    for (let z = to; (from - z) * dir >= 0; z += 0.03 * dir) {
      const fits = halfAt(h, z, h.deckY) - h.wall >= edge;
      if (fits && Number.isNaN(z0)) z0 = z;
      if (fits) z1 = z;
      else if (!Number.isNaN(z0)) break;
    }
    if (Number.isNaN(z0)) continue;
    const seg = 2.2 + hash(i) * 0.8;
    let z = z0;
    let k = 0;
    while ((z1 - z) * dir > 0.05) {
      const len = Math.min(seg - (k === 0 ? hash(i * 7) * 1.2 : 0), Math.abs(z1 - z));
      const zc = z + (dir * len) / 2;
      const c = new THREE.Color(color).multiplyScalar(0.82 + hash(i * 13 + k) * 0.3);
      b.box(x, h.deckY - 0.012, zc, len - 0.006, 0.024, w, { color: c, rotY: Math.PI / 2, uvScale: [1.6, 7], skip: { ny: true } });
      z += dir * len;
      k++;
    }
  }
}

// ================================================================ Skärvan

const SKV: HullSpec = {
  bow: -4.45,
  stern: 4.0,
  beam: (z) => (z > -1.2 ? 1.4 - 0.06 * Math.pow((z + 1.2) / 5.2, 2) : 1.4 * Math.pow(Math.max(0, 1 - Math.pow((-1.2 - z) / 3.25, 2.2)), 0.62)),
  keel: (z) => (z < -1.8 ? -0.6 + 0.85 * Math.pow(Math.min(1, (-1.8 - z) / 2.65), 2.2) : z > 1.5 ? -0.6 + 0.12 * Math.pow((z - 1.5) / 2.5, 2) : -0.6),
  sheer: (z) => (z < -0.5 ? 1.12 + 0.32 * Math.pow((-0.5 - z) / 3.95, 2) : 1.12 + 0.04 * Math.pow(Math.max(0, z - 2) / 2, 2)),
  flare: (z) => 0.03 + 0.16 * Math.pow(clamp01((-0.8 - z) / 3.65), 1.4),
  bilge: (z) => 2.4 - 1.1 * Math.pow(clamp01((-1.0 - z) / 3.45), 1.1),
  chine: 0.42,
  deckY: DECK_Y,
  wall: 0.06,
  inner: '#3d5559',
  stations: 36,
  paint: (x, y, z) => {
    const n = hash(Math.round(z * 6) + (x > 0 ? 500 : 0));
    if (y < -0.02) return new THREE.Color('#4a2620').multiplyScalar(0.8 + 0.25 * clamp01(y + 0.6) + n * 0.08);
    if (y < 0.1) return new THREE.Color(PAINT).multiplyScalar(0.92 + n * 0.1);
    const c = new THREE.Color(HULL);
    // Algae bloom just above the boot top, rust running down from the sheer.
    c.lerp(new THREE.Color('#1f3a2c'), clamp01(1 - (y - 0.1) / 0.35) * 0.6);
    const streak = hash(Math.round(z * 3.3) * 3.1 + (x > 0 ? 9 : 0));
    if (streak > 0.72 && y > 0.25) c.lerp(new THREE.Color(RUST), clamp01((y - 0.25) / 0.6) * (streak - 0.6) * 1.6);
    return c.multiplyScalar(0.9 + n * 0.16);
  },
};

/** Running light housing on the bulwark. */
function navLight(k: MKit, x: number, y: number, z: number, color: string): void {
  const s = Math.sign(x);
  k.on('paint').box(x + s * 0.03, y - 0.05, z, 0.06, 0.1, 0.16, { color: '#2a2e30' });
  k.lit(color).sphere(x + s * 0.062, y, z, 0.035, '#fff', { scale: [0.6, 1, 1.3] }, 8);
}

/** A tyre fender hanging on a rope from the rail. */
function fender(k: MKit, h: HullSpec, s: number, z: number): void {
  const y = 0.52;
  const x = s * (halfAt(h, z, y) + 0.09);
  k.on('rubber').torus(x, y, z, 0.2, 0.085, '#181818', { rot: [0, Math.PI / 2, 0], jitter: 0.1 }, 10);
  const top = s * (halfAt(h, z, h.sheer(z)) - 0.02);
  sweep(k.on('cloth'), [[x, y + 0.27, z], [top + s * 0.08, h.sheer(z) - 0.05, z], [top, h.sheer(z) + 0.05, z]], 0.012, '#8a7a5a', 5, 4);
}

/** A rope coil lying on the deck. */
function coil(k: MKit, x: number, y: number, z: number, r = 0.2): void {
  for (let i = 0; i < 1; i++) k.on('cloth').torus(x + i * 0.012, y + 0.018 + i * 0.03, z, r - i * 0.014, 0.018, '#8f7c58', { rot: [Math.PI / 2, 0, 0] }, 14);
}

/** A cargo crate: wood with battens or an olive ammo case. */
function crate(k: MKit, x: number, y: number, z: number, s: number, kind: number, rot = 0): void {
  if (kind % 3) {
    k.on('paint').rbox(x, y + s / 2, z, s, s * 0.85, s, 0.03, '#566134', { rot: [0, rot, 0], jitter: 0.08 }, 1);
    for (const d of [-1, 1]) k.on('metal').rbox(x + d * (s / 2 + 0.01) * Math.cos(rot), y + s * 0.6, z - d * (s / 2 + 0.01) * Math.sin(rot), 0.03, 0.05, 0.18, 0.01, '#3a3d38', { rot: [0, rot, 0] }, 1);
    k.on('paint').rbox(x, y + s * 0.86, z, s * 0.9, 0.012, s * 0.9, 0.004, '#c8b878', { rot: [0, rot, 0] }, 1);
  } else {
    k.on('wood').rbox(x, y + s / 2, z, s, s, s, 0.02, '#7b5a34', { rot: [0, rot, 0], jitter: 0.1, uv: [1.2, 1.2] }, 1);
    for (const yy of [0.12, 0.88]) k.on('wood').rbox(x, y + s * yy, z, s + 0.03, 0.08, s + 0.03, 0.012, '#5e4428', { rot: [0, rot, 0], uv: [1.5, 0.2] }, 1);
  }
}

function outboard(k: MKit, x: number, tier: number, prop: THREE.Object3D | null): void {
  const z = 4.32;
  const cowl = tier >= 3 ? '#b03a2a' : tier >= 1 ? '#c8c8c0' : '#2e3436';
  const pnt = k.on('paint');
  // Transom bracket and clamp screws.
  pnt.box(x, 1.04, 4.08, 0.26, 0.16, 0.2, { color: '#2a2c2e' });
  for (const s of [-1, 1]) rod(k.on('metal'), [x + s * 0.08, 1.05, 3.96], [x + s * 0.08, 1.05, 3.9], 0.015, 0.015, '#8a8a80', 8);
  // Cowling with a dark lower pan and a stripe.
  pnt.rbox(x, 1.38, z, 0.44, 0.36, 0.62, 0.15, cowl, {}, 2);
  pnt.rbox(x, 1.16, z, 0.46, 0.12, 0.64, 0.05, '#1e2022', {}, 1);
  pnt.box(x, 1.4, z + 0.01, 0.447, 0.04, 0.5, { color: tier >= 2 ? '#e0a020' : '#3a6a7a', skip: { py: true, ny: true } });
  // Leg, cavitation plate, gearcase.
  slab(pnt, roundPoly([[4.18, 1.1], [4.5, 1.1], [4.44, 0.3], [4.42, -0.38], [4.24, -0.42], [4.22, 0.3]], 0.03), x, 0.11, '#25282a', 0.02);
  pnt.box(x, -0.27, 4.36, 0.3, 0.025, 0.42, { color: '#2a2d30' });
  limb(pnt, [x, -0.5, 4.2], [x, -0.5, 4.52], 0.065, '#25282a', 10);
  slab(pnt, [[4.36, -0.42], [4.46, -0.42], [4.42, -0.62], [4.38, -0.62]], x, 0.03, '#25282a', 0.008);
  // Propeller (spins on the prop pivot when it is this engine).
  const pk = prop ? new MKit() : k;
  const px = prop ? 0 : x,
    pz = prop ? 0 : 4.57;
  pk.on('metal').tube(px, prop ? 0 : -0.5, pz, 0.035, 0.022, 0.08, '#8a8c88', { rot: [Math.PI / 2, 0, 0] }, 12);
  for (let i = 0; i < 3; i++) {
    const a = (i / 3) * Math.PI * 2;
    const q = new THREE.Quaternion().setFromAxisAngle(new THREE.Vector3(0, 0, 1), a).multiply(new THREE.Quaternion().setFromAxisAngle(new THREE.Vector3(1, 0, 0), 0.55));
    const e = new THREE.Euler().setFromQuaternion(q);
    pk.on('metal').sphere(px + Math.cos(a) * 0.1, (prop ? 0 : -0.5) + Math.sin(a) * 0.1, pz, 1, '#b08d4a', { rot: [e.x, e.y, e.z], scale: [0.1, 0.045, 0.012] }, 8);
  }
  if (prop) prop.add(pk.build());
}

export function skarvanModel(up: Record<BoatUpgrade, number>): SkarvanModel {
  const root = new THREE.Group();
  const body = new THREE.Group();
  root.add(body);
  const h = SKV;
  body.add(hullMesh(h));
  const k = new MKit();
  const met = k.on('metal'),
    pnt = k.on('paint'),
    rub = k.on('rubber'),
    deck = k.on('deck');
  // Deck planks and the keel.
  planks(deck, h, 0.13, -4.0, 3.9, DECK);
  slab(pnt, roundPoly([[-3.9, -0.1], [3.7, -0.58], [3.85, -0.68], [-1.6, -0.7], [-3.3, -0.45]], 0.1), 0, 0.09, '#3a2320', 0.03);
  // Capping rail along the sheer, rubbing strake below it.
  const rail: P3[] = [],
    strake: P3[] = [];
  const zs: number[] = [];
  for (let i = 0; i <= 26; i++) zs.push(3.98 - (8.4 * (1 - Math.pow(1 - i / 26, 1.4))));
  for (const s of [-1, 1]) {
    const list = s < 0 ? zs : [...zs].reverse();
    for (const z of list) {
      const H = h.sheer(z);
      rail.push([s * Math.max(0, halfAt(h, z, H) - 0.025), H + 0.03, z]);
      strake.push([s * (halfAt(h, z, H - 0.2) + 0.025), H - 0.2, z]);
    }
  }
  sweep(k.on('wood'), rail.filter((_, i) => i !== 27), 0.05, '#6a5038', 6, 1);
  sweep(rub, strake.filter((_, i) => i !== 27), 0.04, '#1c1d1c', 5, 1);
  // Transom cap.
  pnt.rbox(0, h.sheer(4.0) + 0.02, 3.98, 2.6, 0.06, 0.1, 0.03, '#2a3a3c', {}, 1);
  // Cleats on the rail.
  for (const [s, z] of [[-1, -2.6], [1, -2.6], [-1, 3.4], [1, 3.4]] as const) {
    const x = s * (halfAt(h, z, h.sheer(z)) - 0.16);
    met.box(x, DECK_Y, z, 0.06, 0.07, 0.08, { color: '#8a8e90' });
    rod(met, [x, DECK_Y + 0.08, z - 0.12], [x, DECK_Y + 0.08, z + 0.12], 0.02, 0.02, '#8a8e90', 8);
  }
  // Bow roller and anchor.
  rod(met, [-0.08, h.sheer(-4.4) + 0.04, -4.45], [0.08, h.sheer(-4.4) + 0.04, -4.45], 0.05, 0.05, '#6a6e70', 12);
  rod(met, [0, h.sheer(-4.4) + 0.02, -4.52], [0, 0.82, -4.56], 0.03, 0.026, '#4a4c4e', 8);
  met.torus(0, 0.92, -4.56, 0.16, 0.026, '#4a4c4e', { rot: [0, 0, Math.PI * 1.08] }, 14, Math.PI * 0.84);
  for (const s of [-1, 1]) rod(met, [s * 0.15, 0.94, -4.56], [s * 0.17, 1.04, -4.56], 0.026, 0.004, '#4a4c4e', 8);
  // Bow pulpit rail.
  {
    const y = (z: number) => h.sheer(z) + 0.55;
    const pts: P3[] = [[-0.98, y(-2.6) - 0.5, -2.6], [-0.9, y(-2.9), -2.9], [-0.62, y(-3.7), -3.7], [0, y(-4.25), -4.25], [0.62, y(-3.7), -3.7], [0.9, y(-2.9), -2.9], [0.98, y(-2.6) - 0.5, -2.6]];
    sweep(met, pts, 0.022, '#9a9e9e', 6, 4);
    for (const z of [-3.3, -4.0]) for (const s of [-1, 1]) {
      if (z === -4.0 && s > 0) continue;
      const x = z === -4.0 ? 0 : s * (halfAt(h, z, h.sheer(z)) - 0.05);
      rod(met, [x, h.sheer(z), z], [x * 0.95, y(z) - 0.02, z], 0.016, 0.016, '#9a9e9e', 8);
    }
  }
  // Fenders.
  for (const z of [-1.5, 0.6, 2.7]) for (const s of [-1, 1]) fender(k, h, s, z);
  // Helm console: slanted dash, gauges, a spoked wheel and the throttle.
  {
    slab(pnt, roundPoly([[0.05, DECK_Y], [0.5, DECK_Y], [0.5, DECK_Y + 0.6], [0.36, DECK_Y + 0.78], [0.05, DECK_Y + 0.8]], 0.03), 0, 0.9, '#3a4042', 0.02);
    const dash = (u: number, v: number): P3 => [u, DECK_Y + 0.6 + (0.5 - v) * (0.18 / 0.14), v];
    pnt.rbox(0, DECK_Y + 0.705, 0.43, 0.8, 0.012, 0.16, 0.004, '#15181a', { rot: [0.9, 0, 0] }, 1);
    for (const u of [-0.25, 0.25]) {
      const p = dash(u, 0.43);
      met.tube(p[0], p[1] + 0.008, p[2], 0.056, 0.056, 0.016, '#b08d4a', { rot: [0.9, 0, 0] }, 12, true);
      k.lit('#e8c880', 1).tube(p[0], p[1] + 0.008, p[2], 0.05, 0.05, 0.004, '#fff', { rot: [0.9, 0, 0] }, 12);
    }
    const sc = dash(0, 0.42);
    k.lit('#3fc0a0').rbox(sc[0], sc[1] + 0.009, sc[2], 0.16, 0.003, 0.08, 0.002, '#fff', { rot: [0.9, 0, 0] }, 1);
    const hub: P3 = [0, DECK_Y + 0.88, 0.56];
    const ax = new THREE.Vector3(0, 0.45, 1).normalize();
    rod(met, [0, DECK_Y + 0.72, 0.42], hub, 0.025, 0.025, '#2a2a2a', 10);
    const wood = k.on('wood');
    const rot = rotTo(ax, new THREE.Vector3(0, 0, 1));
    wood.torus(hub[0], hub[1], hub[2], 0.19, 0.015, '#6a4a2e', { rot }, 18);
    met.sphere(hub[0], hub[1], hub[2], 0.035, '#9a8a60', { scale: [1, 1, 0.6], rot }, 8);
    const u = new THREE.Vector3(1, 0, 0),
      v = new THREE.Vector3().crossVectors(ax, u);
    for (let i = 0; i < 6; i++) {
      const a = (i / 6) * Math.PI * 2;
      const d = u.clone().multiplyScalar(Math.cos(a)).addScaledVector(v, Math.sin(a));
      rod(wood, hub, [hub[0] + d.x * 0.19, hub[1] + d.y * 0.19, hub[2] + d.z * 0.19], 0.009, 0.009, '#6a4a2e', 6);
      limb(wood, [hub[0] + d.x * 0.2, hub[1] + d.y * 0.2, hub[2] + d.z * 0.2], [hub[0] + d.x * 0.27, hub[1] + d.y * 0.27, hub[2] + d.z * 0.27], 0.014, '#5a3c24', 6);
    }
    rod(met, [0.34, DECK_Y + 0.74, 0.4], [0.34, DECK_Y + 0.92, 0.46], 0.012, 0.012, '#8a8a80', 8);
    pnt.sphere(0.34, DECK_Y + 0.93, 0.465, 0.03, '#a83a2a', {}, 8);
    // Compass binnacle.
    met.tube(0, DECK_Y + 0.83, 0.12, 0.07, 0.08, 0.06, '#2a2c2e', {}, 16);
    k.on('glass').sphere(0, DECK_Y + 0.86, 0.12, 0.065, '#aaccdd', { scale: [1, 0.6, 1] }, 10);
  }
  // Wheelhouse: four posts, windscreen over the console, wing windows, roof.
  {
    const top = 3.0;
    for (const [x, z] of [[-1.08, 0.22], [1.08, 0.22], [-1.08, 2.32], [1.08, 2.32]] as const) {
      rod(pnt, [x, DECK_Y, z], [x, top, z], 0.045, 0.045, '#2b2f30', 12);
      met.box(x, DECK_Y, z, 0.14, 0.04, 0.14, { color: '#3a3d3e' });
    }
    pnt.rbox(0, top + 0.05, 1.33, 2.36, 0.1, 2.32, 0.04, '#7a3528', { jitter: 0.06 }, 1);
    pnt.box(0, top + 0.1, 1.33, 2.2, 0.015, 2.16, { color: '#8a8478' });
    // Solar panels on the roof.
    for (const s of [-1, 1]) {
      pnt.box(s * 0.5, top + 0.115, 1.0, 0.9, 0.04, 1.2, { color: '#3a3d40', skip: { ny: true } });
      k.on('glass').box(s * 0.5, top + 0.156, 1.0, 0.84, 0.006, 1.14, { color: '#1a3a6a', skip: { ny: true } });
    }
    // Header beam with spotlights.
    pnt.box(0, 2.64, 0.22, 2.24, 0.36, 0.06, { color: '#2f3638' });
    for (const s of [-1, 1]) {
      met.tube(s * 0.6, top + 0.2, 0.3, 0.07, 0.06, 0.12, '#2a2c2e', { rot: [Math.PI / 2, 0, 0] }, 14);
      k.lit('#fff0c8').tube(s * 0.6, top + 0.2, 0.238, 0.055, 0.055, 0.004, '#fff', { rot: [Math.PI / 2, 0, 0] }, 14);
    }
    // Windscreen over the console, raked back, with a wiper.
    const ws = new THREE.Group();
    const wk = new MKit();
    const wf = wk.on('paint');
    const y0 = DECK_Y + 0.8,
      y1 = 2.64;
    for (const x of [-0.53, 0.53]) wf.box(x, y0, 0, 0.05, y1 - y0, 0.06, { color: '#2b2f30' });
    for (const y of [y0 - 0.005, y1 - 0.045]) wf.box(0, y, 0, 1.12, 0.05, 0.06, { color: '#2b2f30' });
    wk.on('glass').box(0, y0 + 0.04, 0, 1.02, y1 - y0 - 0.08, 0.012, { color: '#6a8a90' });
    rod(wk.on('metal'), [0.26, y0 + 0.06, -0.02], [0.08, y0 + 0.5, -0.02], 0.006, 0.006, '#1a1a1a', 6);
    wk.build(ws);
    ws.position.set(0, 0, 0.08);
    ws.rotation.x = 0.1;
    body.add(ws);
    // Wing windows on both sides of the front.
    for (const s of [-1, 1]) {
      const x = s * 1.08;
      pnt.box(x, DECK_Y, 0.62, 0.05, 1.0, 0.8, { color: '#355052' });
      for (const y of [DECK_Y + 0.975, 2.595]) pnt.box(x, y, 0.62, 0.06, 0.05, 0.8, { color: '#2b2f30' });
      pnt.box(x, DECK_Y + 1.0, 1.0, 0.06, 2.62 - DECK_Y - 1.0, 0.05, { color: '#2b2f30' });
      k.on('glass').box(x, DECK_Y + 1.02, 0.62, 0.012, 2.62 - DECK_Y - 1.05, 0.72, { color: '#6a8a90' });
    }
    // Life ring on the aft post.
    for (let i = 0; i < 4; i++) k.on('plastic').torus(1.15, 1.7, 2.32, 0.24, 0.055, i % 2 ? '#e8e0d0' : '#d8501e', { rot: [0, Math.PI / 2, i * (Math.PI / 2)] }, 6, Math.PI / 2);
  }
  // Mast with the lamp, aerial and sonar antennas.
  rod(met, [0, 3.1, 2.1], [0, 4.0, 2.1], 0.04, 0.03, '#2b2f30', 10);
  rod(met, [0.3, 3.1, 2.25], [0.3, 4.6, 2.25], 0.008, 0.004, '#1a1a1a', 6);
  met.tube(0, 4.0, 2.1, 0.07, 0.07, 0.03, '#2a2c2e', {}, 14);
  k.on('glass').tube(0, 4.1, 2.1, 0.065, 0.065, 0.17, '#ffe8b0', {}, 14);
  met.lathe([[0.08, 0], [0.08, 0.02], [0.04, 0.07], [0, 0.08]], 0, 4.185, 2.1, '#2a2c2e', {}, 14);
  for (let i = 0; i < 4; i++) rod(met, [Math.cos(i * 1.57) * 0.068, 4.015, 2.1 + Math.sin(i * 1.57) * 0.068], [Math.cos(i * 1.57) * 0.068, 4.185, 2.1 + Math.sin(i * 1.57) * 0.068], 0.006, 0.006, '#2a2c2e', 5);
  k.lit('#ffe7b0').sphere(0, 4.1, 2.1, 0.045, '#fff', {}, 10);
  if (up.sonar >= 1) {
    pnt.sphere(0, -0.58, -2.6, 0.3, '#3c4446', { scale: [0.8, 0.45, 1.3] }, 16);
    rod(met, [-0.45, 3.95, 2.1], [0.45, 3.95, 2.1], 0.02, 0.02, '#c0c4c4', 8);
    for (const s of [-1, 1]) met.sphere(s * 0.45, 3.95, 2.1, 0.035, '#d0d4d4', {}, 10);
    if (up.sonar >= 3) {
      rod(met, [0, 3.75, 1.75], [0, 3.75, 2.45], 0.018, 0.018, '#c0c4c4', 8);
      met.tube(0, 3.86, 1.75, 0.09, 0.12, 0.05, '#d0d4d4', {}, 16);
    }
  }
  // Running lights.
  navLight(k, halfAt(h, -2.2, DECK_Y + 0.42) + 0.01, DECK_Y + 0.42, -2.2, '#30ff60');
  navLight(k, -halfAt(h, -2.2, DECK_Y + 0.42) - 0.01, DECK_Y + 0.42, -2.2, '#ff3030');
  // Hull plating and the ram.
  if (up.hull >= 1)
    for (const s of [-1, 1])
      for (let i = 0; i < 5; i++) {
        const z = -1.8 + i * 1.3,
          y = 0.55;
        const x = s * (halfAt(h, z, y) + 0.025);
        const slope = (halfAt(h, z - 0.3, y) - halfAt(h, z + 0.3, y)) / 0.6;
        const ry = s * Math.atan(slope);
        const c = i % 2 === (s > 0 ? 1 : 0) ? STEEL : '#6d7477';
        met.rbox(x, y, z, 0.04, 0.72, 1.22, 0.015, c, { rot: [0, ry, 0], jitter: 0.12 }, 1);
        for (const dz of [-0.52, 0.52]) for (const dy of [0.28]) met.tube(x + s * 0.02, y + dy, z + dz, 0.018, 0.012, 0.012, '#5a5e60', { rot: [0, 0, (-s * Math.PI) / 2] }, 6);
      }
  if (up.hull >= 3) slab(met, roundPoly([[-4.15, 0.45], [-4.95, -0.02], [-4.15, -0.42], [-3.8, -0.3], [-3.8, 0.35]], 0.06), 0, 0.26, '#4b5154', 0.05);
  // Cargo on the aft deck, rope coils, fuel tank.
  const crates: [number, number, number][] = [
    [-0.72, 0, 2.62],
    [-0.72, 0, 3.32],
    [-0.72, 0.6, 2.96],
    [0.05, 0, 3.4],
  ];
  for (let i = 0; i <= Math.min(3, up.cargo); i++) {
    const [x, y, z] = crates[i]!;
    crate(k, x, DECK_Y + y, z, 0.62, i, (hash(i) - 0.5) * 0.2);
  }
  if (up.cargo >= 1) k.on('cloth').rbox(-0.72, DECK_Y + 0.62, 2.97, 0.66, 0.02, 1.36, 0.01, '#c06020', {}, 1);
  coil(k, 0.75, DECK_Y, 3.3);
  coil(k, -0.55, DECK_Y, -3.0, 0.16);
  pnt.rbox(0.75, DECK_Y + 0.17, 2.55, 0.5, 0.34, 0.34, 0.05, '#a8301e', {}, 1);
  pnt.tube(0.82, DECK_Y + 0.37, 2.5, 0.035, 0.035, 0.05, '#1a1a1a', {}, 10);
  sweep(rub, [[0.82, DECK_Y + 0.38, 2.5], [0.6, DECK_Y + 0.5, 3.2], [0.3, DECK_Y + 0.75, 3.9], [0, 1.2, 4.15]], 0.014, '#151515', 5, 4);
  // Outboard motor(s).
  const prop = new THREE.Object3D();
  const twin = up.engine >= 2;
  if (twin) for (const x of [-0.55, 0.55]) outboard(k, x, up.engine, null);
  else {
    prop.position.set(0, -0.5, 4.57);
    outboard(k, 0, up.engine, prop);
  }
  if (twin) prop.position.set(0, -0.5, 4.57);
  body.add(prop);

  const helm = new THREE.Object3D();
  helm.position.set(0, DECK_Y + 0.95, 0.6);
  body.add(helm);
  const cargo = new THREE.Object3D();
  cargo.position.set(-0.75, DECK_Y + 0.7, 2.6);
  body.add(cargo);

  // Mounted gun on the foredeck.
  let gun: THREE.Object3D | null = null,
    muzzle: THREE.Object3D | null = null;
  if (up.gun >= 1) {
    pnt.lathe([[0.36, 0], [0.36, 0.06], [0.3, 0.1], [0.2, 0.14], [0.17, 0.5], [0.24, 0.62], [0.26, 0.7]], 0, DECK_Y, -2.7, '#3a3f40', {}, 20);
    for (let i = 0; i < 8; i++) met.tube(Math.cos(i * 0.785) * 0.32, DECK_Y + 0.07, -2.7 + Math.sin(i * 0.785) * 0.32, 0.022, 0.022, 0.02, '#6a6e70', {}, 6);
    const len = [0, 1.3, 1.1, 1.7][up.gun]!;
    const gk = new MKit();
    const gm = gk.on('metal'),
      gp = gk.on('paint');
    gp.rbox(0, 0.1, 0.05, 0.5, 0.3, 0.6, 0.06, up.gun === 3 ? '#4b5154' : '#5a5f52', {}, 1);
    for (const s of [-1, 1]) slab(gp, roundPoly([[-0.05, 0.0], [0.45, 0.0], [0.45, 0.55], [0.15, 0.62], [-0.05, 0.5]], 0.04), s * 0.34, 0.05, '#2b2f30', 0.015);
    for (const s of [-1, 1]) {
      rod(gm, [s * 0.12, 0.08, 0.35], [s * 0.12, 0.08, 0.55], 0.018, 0.018, '#2a2a2a', 8);
      limb(gk.on('rubber'), [s * 0.12, 0.08, 0.55], [s * 0.12, -0.05, 0.62], 0.022, '#151515', 8);
    }
    if (up.gun === 1) {
      zrod(gm, 0, 0.12, -0.2, -len - 0.2, 0.07, 0.06, '#3a3d40', 18);
      zrod(gm, 0, 0.12, -len - 0.2, -len - 0.3, 0.075, 0.075, '#2a2a2a', 18);
      zrod(gm, 0, 0.12, -len - 0.3, -len - 0.55, 0.03, 0.002, '#c8ccce', 12);
      for (const s of [-1, 1]) rod(gm, [0, 0.12, -len - 0.4], [s * 0.12, 0.12, -len - 0.3], 0.012, 0.004, '#c8ccce', 6);
      gk.on('cloth').tube(0.2, 0.2, 0.15, 0.1, 0.1, 0.14, '#d0c040', { rot: [0, 0, Math.PI / 2] }, 16);
    } else if (up.gun === 2) {
      for (const x of [-0.09, 0.09]) {
        zrod(gp, x, 0.12, -0.2, -len - 0.1, 0.05, 0.05, '#222', 16);
        for (let i = 0; i < 3; i++) gm.torus(x, 0.12, -0.3 - i * (len / 3), 0.052, 0.008, '#3a3a3a', {}, 10);
        zrod(gm, x, 0.12, -len - 0.1, -len - 0.3, 0.02, 0.022, '#2a2a2a', 12);
      }
      gp.rbox(0.32, 0.05, 0.05, 0.16, 0.2, 0.3, 0.02, '#4a5038', {}, 1);
      sweep(gm, [[0.25, 0.15, 0.05], [0.2, 0.25, -0.05], [0.12, 0.2, -0.1]], 0.03, '#b08d4a', 6, 6);
    } else {
      zrod(gp, 0, 0.12, -0.2, -len - 0.1, 0.11, 0.09, '#2a2c2e', 20);
      zrod(gm, 0, 0.12, -0.2, -0.7, 0.13, 0.13, '#4b5154', 20);
      for (let i = 0; i < 3; i++) gm.torus(0, 0.12, -0.25 - i * 0.2, 0.135, 0.012, '#3a3d40', {}, 18);
      zrod(gm, 0, 0.12, -len - 0.1, -len - 0.3, 0.13, 0.13, '#3a3d40', 18);
      for (const s of [-1, 1]) gm.rbox(s * 0.13, 0.12, -len - 0.2, 0.03, 0.12, 0.08, 0.01, '#111', {}, 1);
    }
    const barrel = gk.build();
    flatten(barrel);
    barrel.traverse((o) => (o.castShadow = true));
    gun = new THREE.Group();
    gun.position.set(0, DECK_Y + 0.72, -2.7);
    gun.add(barrel);
    body.add(gun);
    muzzle = new THREE.Object3D();
    muzzle.position.set(0, 0.12, -len - 0.3);
    gun.add(muzzle);
  }
  // Winch crane on the stern quarter.
  let winchHook: THREE.Object3D | null = null;
  if (up.winch >= 1) {
    const yel = '#e0a020';
    pnt.lathe([[0.22, 0], [0.22, 0.05], [0.1, 0.1], [0.09, 1.8], [0.11, 1.85], [0.11, 1.9]], 1.05, DECK_Y, 3.4, yel, {}, 16);
    rod(pnt, [1.05, DECK_Y + 1.82, 3.4], [2.2, DECK_Y + 1.78, 3.4], 0.07, 0.05, yel, 12);
    rod(pnt, [1.05, DECK_Y + 1.2, 3.4], [1.8, DECK_Y + 1.76, 3.4], 0.04, 0.035, yel, 10);
    pnt.tube(1.05, DECK_Y + 0.35, 3.05, 0.16, 0.16, 0.36, '#3a3f40', { rot: [0, 0, Math.PI / 2] }, 16);
    for (let i = 0; i < 2; i++) met.torus(0.97 + i * 0.16, DECK_Y + 0.35, 3.05, 0.17, 0.014, '#5a5a56', { rot: [0, Math.PI / 2, 0] }, 10);
    sweep(met, [[1.05, DECK_Y + 0.5, 3.05], [1.1, DECK_Y + 1.85, 3.38], [2.2, DECK_Y + 1.84, 3.4]], 0.01, '#3a3a36', 5, 8);
    rod(met, [2.2, DECK_Y + 1.78, 3.4], [2.15, DECK_Y + 1.62, 3.4], 0.01, 0.01, '#3a3a36', 6);
    met.rbox(2.15, DECK_Y + 1.6, 3.4, 0.08, 0.06, 0.06, 0.015, '#3a3a36', {}, 1);
    met.torus(2.15, DECK_Y + 1.48, 3.4, 0.06, 0.016, '#9a9a90', { rot: [0, 0, Math.PI * 0.3] }, 10, Math.PI * 1.4);
    winchHook = new THREE.Object3D();
    winchHook.position.set(2.15, DECK_Y + 1.6, 3.4);
    body.add(winchHook);
  }
  // Workbench on the port side.
  let bench: THREE.Object3D | null = null;
  if (up.workshop >= 1) {
    const x = -0.95,
      z = -1.4;
    pnt.rbox(x, DECK_Y + 0.42, z, 0.62, 0.84, 1.3, 0.03, '#4a4f50', {}, 1);
    for (let i = 0; i < 3; i++) {
      pnt.box(x + 0.315, DECK_Y + 0.1 + i * 0.25, z, 0.01, 0.2, 1.2, { color: '#5a6062' });
      met.box(x + 0.33, DECK_Y + 0.24 + i * 0.25, z, 0.02, 0.025, 0.2, { color: '#9a9a90' });
    }
    k.on('wood').rbox(x, DECK_Y + 0.88, z, 0.74, 0.07, 1.46, 0.02, '#5d4630', { uv: [1, 1.5] }, 1);
    // Vice, hammer, wrench, a work lamp.
    met.rbox(x, DECK_Y + 0.98, z - 0.5, 0.18, 0.12, 0.16, 0.02, '#8a2f22', {}, 1);
    rod(met, [x, DECK_Y + 1.0, z - 0.6], [x, DECK_Y + 1.0, z - 0.72], 0.012, 0.012, '#8a8a80', 6);
    rod(k.on('wood'), [x - 0.1, DECK_Y + 0.93, z + 0.1], [x + 0.12, DECK_Y + 0.93, z + 0.3], 0.014, 0.014, '#8a6a3a', 8);
    met.rbox(x + 0.13, DECK_Y + 0.94, z + 0.31, 0.06, 0.04, 0.12, 0.01, '#4a4c4e', { rot: [0, 0.73, 0] }, 1);
    met.rbox(x + 0.08, DECK_Y + 0.93, z + 0.55, 0.035, 0.01, 0.22, 0.005, '#9a9ea0', { rot: [0, 0.3, 0] }, 1);
    rod(met, [x - 0.3, DECK_Y + 0.92, z + 0.6], [x - 0.3, DECK_Y + 1.3, z + 0.5], 0.01, 0.01, '#2a2a2a', 6);
    met.tube(x - 0.3, DECK_Y + 1.3, z + 0.42, 0.05, 0.03, 0.1, '#2a2a2a', { rot: [Math.PI / 2 + 0.6, 0, 0] }, 12);
    k.lit('#ffe0a0').sphere(x - 0.3, DECK_Y + 1.27, z + 0.38, 0.025, '#fff', {}, 8);
    bench = new THREE.Object3D();
    bench.position.set(x, DECK_Y + 1.1, z);
    body.add(bench);
  }
  const parts = k.build(new THREE.Group(), true);
  for (const c of [...parts.children]) body.add(c);
  return { root, body, gun, muzzle, prop, helm, cargo, bench, winchHook };
}

/** A raider skiff with a pilot and a mounted gun. Pivots: body, gun, muzzle. */
export function raiderSkiff(): CharModel {
  const root = new THREE.Group();
  const body = new THREE.Group();
  root.add(body);
  // This model faces +Z: the bow is at +Z, the outboard at the stern (−Z), like the other enemy models.
  const sections: [number, number, number, number, number][] = [
    [-2.3, 0.82, 0.3, 0.36, 0.12],
    [-1.6, 0.92, 0.4, 0.36, 0.12],
    [-0.5, 0.95, 0.44, 0.37, 0.12],
    [0.6, 0.93, 0.44, 0.39, 0.13],
    [1.6, 0.8, 0.4, 0.43, 0.14],
    [2.4, 0.56, 0.32, 0.48, 0.15],
    [3.0, 0.28, 0.2, 0.53, 0.15],
    [3.4, 0.03, 0.08, 0.58, 0.1],
  ];
  const HY = 0.5;
  const k = new Kit();
  k.on('paint').geo(hullGeo(sections, 16), 0, HY, 0, '#4a3b2b', { jitter: 0.1 });
  k.on('paint').geo(hullGeo(sections.map(([z, w, kk, sh, f]) => [z, w * 1.012, kk * 1.025, sh * 0.35, f]), 16), 0, HY - 0.02, 0, '#2a2620');
  // Transom, deck and thwarts.
  k.on('paint').rbox(0, HY + 0.08, -2.3, 1.7, 0.62, 0.06, 0.03, '#3a2e22', {}, 1);
  k.on('wood').rbox(0, 0.58, -0.3, 1.6, 0.05, 3.7, 0.02, '#5c4c38', { jitter: 0.1 }, 1);
  for (const z of [-1.3, 0.5, 1.8]) k.on('wood').rbox(0, 0.72, z, z > 1 ? 1.3 : 1.75, 0.05, 0.28, 0.02, '#6a5840', {}, 1);
  // Rubbing strake along the gunwale on both sides.
  for (const side of [-1, 1]) {
    const pts: V3[] = sections.map(([z, w, , sh, f]) => [side * w * (1 + f) * 1.01, HY + sh + 0.01, z]);
    k.chain('rubber', pts, 0.045, 0.035, '#1e1c1a', {}, 8);
    // Welded scrap plating and spikes.
    for (let i = 0; i < 4; i++) {
      const z = -1.4 + i * 0.85;
      const w = 0.95 * (1 + 0.12 * 0.4);
      k.on('metal').rbox(side * w, HY + 0.05, z, 0.04, 0.42, 0.72, 0.015, (i + (side > 0 ? 1 : 0)) % 2 ? '#7d6a4a' : '#6b6f70', { rot: [0, 0, side * -0.25], jitter: 0.25 }, 1);
      for (const dz of [-0.28, 0.28]) k.on('metal').sphere(side * (w + 0.03), HY + 0.2, z + dz, 0.018, '#9a8a70', {}, 6);
    }
  }
  for (const x of [-0.4, 0, 0.4]) k.cone('metal', [x * 0.5, HY + 0.35, 2.95], [x, HY + 0.45, 3.55], 0.04, 0.004, '#9a9a94', {}, 6);
  // Outboard motor at the stern.
  k.on('paint').rbox(0, 0.85, -2.5, 0.42, 0.42, 0.5, 0.12, '#2a2a2a', { jitter: 0.1 }, 2);
  k.on('paint').rbox(0, 1.03, -2.5, 0.38, 0.08, 0.46, 0.04, '#8a2a1a', {}, 1);
  k.on('metal').tube(0, 0.35, -2.58, 0.06, 0.06, 0.8, '#222', {}, 10);
  k.on('metal').sphere(0, -0.05, -2.58, 0.09, '#222', { scale: [0.8, 0.8, 1.6] }, 10);
  k.limb('metal', [0, 0.9, -2.25], [0, 0.95, -1.75], 0.025, '#3a3a3a', {}, 6);
  // Gun mount.
  k.on('metal').tube(0, 0.95, 1.3, 0.12, 0.2, 0.6, '#333', {}, 14);
  k.on('metal').tube(0, 1.22, 1.3, 0.16, 0.16, 0.06, '#2a2a2a', {}, 14);
  // Tattered flag on a pole.
  k.on('metal').tube(-0.7, 1.6, -1.7, 0.03, 0.025, 2.0, '#333', {}, 6);
  k.blade('cloth', [-0.7, 2.58, -1.35], [-0.7, 2.12, -1.35], [0.7, 0.66, 0.6, 0.5, 0.3], '#9a2a20', Math.PI / 2, { jitter: 0.15 });
  // Clutter: fuel can, tyres, rope.
  k.on('paint').rbox(0.55, 0.78, -1.9, 0.22, 0.32, 0.14, 0.03, '#8a3a1a', {}, 1);
  for (const side of [-1, 1]) k.on('rubber').torus(side * 1.06, HY + 0.12, 0.9, 0.16, 0.06, '#1a1a1a', { rot: [0, Math.PI / 2, 0] }, 14);
  k.on('cloth').torus(-0.5, 0.65, 2.0, 0.16, 0.03, '#8a7a5a', { rot: [Math.PI / 2, 0, 0] }, 14);
  k.into(body, { ao: 0.45, grime: 0.25, freq: 2.5, uv: 0.8 });
  const pilot = raider(3);
  pilot.root.position.set(0, 0.25, -1.3);
  pilot.root.scale.setScalar(0.95);
  body.add(pilot.root);
  const gunner = raider(5);
  gunner.root.position.set(0, 0.25, 0.5);
  gunner.pivots.armR!.rotation.x = -1.4;
  gunner.pivots.armL!.rotation.x = -1.3;
  body.add(gunner.root);
  const gun = sculpt(
    0,
    1.25,
    1.3,
    (g) => {
      g.on('metal').rbox(0, 0, 0.2, 0.22, 0.22, 0.6, 0.05, '#2a2a2a', {}, 2);
      g.on('metal').tube(0, 0, 0.75, 0.07, 0.07, 0.55, '#3a3a3a', { rot: [Math.PI / 2, 0, 0] }, 12);
      for (let i = 0; i < 4; i++) g.on('metal').torus(0, 0, 0.55 + i * 0.12, 0.072, 0.012, '#1e1e1e', {}, 12);
      g.on('metal').tube(0, 0, 1.12, 0.03, 0.03, 0.3, '#151515', { rot: [Math.PI / 2, 0, 0] }, 8);
      g.on('metal').tube(0, 0, 1.25, 0.045, 0.04, 0.06, '#151515', { rot: [Math.PI / 2, 0, 0] }, 8);
      g.on('metal').rbox(0, 0.1, 0.45, 0.6, 0.45, 0.04, 0.02, '#5a5a50', { rot: [-0.15, 0, 0], jitter: 0.2 }, 1);
      g.on('metal').rbox(0.17, -0.06, 0.15, 0.12, 0.16, 0.24, 0.02, '#4a5a3a', {}, 1);
      for (const s of [-1, 1]) g.limb('metal', [s * 0.08, 0, -0.1], [s * 0.1, -0.05, -0.32], 0.02, '#222', {}, 6);
    },
    { ao: 0.3, grime: 0.2, freq: 8, uv: 0.5 },
    'skiff-gun',
  );
  body.add(gun);
  const muzzle = new THREE.Object3D();
  muzzle.position.set(0, 0, 1.25);
  gun.add(muzzle);
  const lamp = new THREE.Mesh(new THREE.SphereGeometry(0.08, 10, 8), glow('#ff9040'));
  lamp.position.set(0, 0.8, 2.6);
  body.add(lamp);
  return { root, pivots: { body, gun, muzzle }, height: 1.6 };
}

/** Kelp serpent: segmented eel-thing. Pivots: seg0..seg5, head, jaw. */
export function kelpSerpent(tint = '#3c5a3a'): CharModel {
  const root = new THREE.Group();
  const pivots: Record<string, THREE.Object3D> = {};
  const belly = mix(tint, '#b8b48a', 0.55);
  const dark = shade(tint, 0.62);
  const frill = '#6c7c52';
  const tone: Tone = { ao: 0.35, grime: 0.2, freq: 4, belly, uv: 0.45 };
  const head = sculpt(
    0,
    0.5,
    0,
    (k) => {
      const F = k.on('flesh');
      F.sphere(0, 0.02, 0.28, 0.4, tint, { scale: [0.88, 0.55, 1.12] }, 18);
      F.sphere(0, -0.02, 0.6, 0.22, tint, { scale: [1.15, 0.62, 1.05] }, 14);
      for (const side of [-1, 1]) {
        F.sphere(side * 0.2, 0.13, 0.48, 0.13, dark, { scale: [0.75, 0.5, 1.6], rot: [0, side * 0.25, 0] }, 10);
        F.sphere(side * 0.08, 0.1, 0.78, 0.022, '#0e0c0a', {}, 6);
        // Gill slits.
        for (let i = 0; i < 3; i++) k.limb('flesh', [side * 0.33, 0.06 - i * 0.02, 0.05 - i * 0.08], [side * 0.3, -0.1 - i * 0.02, 0.08 - i * 0.08], 0.012, '#1e2a1a', {}, 5);
      }
      // Frill of spines with webbing, fanning back.
      for (let i = 0; i < 7; i++) {
        const t = (i - 3) / 3;
        const base: V3 = [t * 0.26, 0.2 - Math.abs(t) * 0.06, 0.12 - Math.abs(t) * 0.05];
        const tip: V3 = [t * 0.5, 0.55 - Math.abs(t) * 0.18, -0.25];
        k.cone('chitin', base, tip, 0.025, 0.004, '#c8c0a0', {}, 5);
        k.blade('flesh', base, lerp3(base, tip, 0.95), [0.14, 0.12, 0.08, 0.02], frill, Math.PI / 2 - t * 0.6, { jitter: 0.1 });
      }
      // Upper teeth along the snout.
      for (let i = 0; i < 10; i++) {
        const a = -1.2 + (i / 9) * 2.4;
        const p: V3 = [Math.sin(a) * 0.23, -0.1, 0.5 + Math.cos(a) * 0.27];
        k.cone('chitin', p, [p[0] * 0.95, -0.2 - (i % 2) * 0.04, p[2] + 0.01], 0.018, 0.002, '#e8e0c8', {}, 5);
      }
      k.on('flesh').sphere(0, -0.12, 0.4, 0.26, '#3a1414', { scale: [0.78, 0.3, 1.1] }, 10);
      // Kelp trailing from the jaw line.
      for (let i = 0; i < 6; i++) {
        const side = i % 2 ? 1 : -1;
        const z = 0.45 - (i >> 1) * 0.2;
        k.blade('flesh', [side * 0.3, -0.05, z], [side * 0.42, -0.45, z - 0.25], [0.06, 0.09, 0.06, 0.01], KELP_S[i % KELP_S.length]!, Math.PI / 2);
      }
    },
    tone,
    `serpent-head|${tint}`,
  );
  root.add(head);
  pivots.head = head;
  const jaw = sculpt(
    0,
    -0.2,
    0.1,
    (k) => {
      k.on('flesh').sphere(0, -0.04, 0.3, 0.33, shade(tint, 0.85), { scale: [0.88, 0.32, 1.2] }, 14);
      k.on('flesh').sphere(0, 0.02, 0.34, 0.25, '#4a1818', { scale: [0.8, 0.2, 1.1] }, 10);
      for (let i = 0; i < 9; i++) {
        const a = -1.15 + (i / 8) * 2.3;
        const p: V3 = [Math.sin(a) * 0.22, 0.03, 0.32 + Math.cos(a) * 0.3];
        k.cone('chitin', p, [p[0] * 0.95, 0.13 + (i % 2) * 0.04, p[2]], 0.017, 0.002, '#e8e0c8', {}, 5);
      }
      k.chain('flesh', [[0, -0.12, 0.25], [0, -0.3, 0.2], [0.03, -0.45, 0.1]], 0.025, 0.008, frill, {}, 5);
    },
    tone,
    `serpent-jaw|${tint}`,
  );
  head.add(jaw);
  pivots.jaw = jaw;
  for (const x of [-0.24, 0.24]) {
    const eye = new THREE.Mesh(new THREE.SphereGeometry(0.055, 12, 8), glow('#d0ff60'));
    eye.position.set(x, 0.1, 0.56);
    eye.scale.set(0.8, 0.7, 1);
    head.add(eye);
  }
  let parent: THREE.Object3D = head;
  for (let i = 0; i < 6; i++) {
    const r = 0.31 - i * 0.035;
    const seg = sculpt(
      0,
      0,
      -0.8,
      (k) => {
        const F = k.on('flesh');
        F.capsule(0, 0, -0.4, r, 0.8, i % 2 ? tint : mix(tint, '#335033', 0.5), { rot: [Math.PI / 2, 0, 0], scale: [1, 1, 0.86], jitter: 0.06 }, 14);
        // Dark bands and pale scutes.
        F.torus(0, 0, -0.62, r * 0.97, r * 0.08, dark, { scale: [1, 0.86, 1] }, 16);
        // Dorsal fin blades and spines.
        for (const z of [-0.15, -0.5]) {
          k.blade('flesh', [0, r * 0.75, z], [0, r * 0.75 + 0.3 - i * 0.03, z - 0.3], [0.32, 0.26, 0.14, 0.02], frill, Math.PI / 2, { jitter: 0.1 });
          k.cone('chitin', [0, r * 0.7, z], [0, r * 0.75 + 0.34 - i * 0.03, z - 0.32], 0.02, 0.003, '#c8c0a0', {}, 5);
        }
        if (i === 0)
          for (const side of [-1, 1]) k.blade('flesh', [side * r * 0.85, -0.05, -0.2], [side * (r + 0.45), -0.18, -0.55], [0.3, 0.28, 0.18, 0.04], frill, 0.3 * side, { jitter: 0.1 });
        // Kelp and barnacles clinging on.
        for (let j = 0; j < 3; j++) {
          const side = (i + j) % 2 ? 1 : -1;
          const z = -0.15 - j * 0.25;
          k.blade('flesh', [side * r * 0.9, r * 0.2, z], [side * (r + 0.15), -r - 0.35, z - 0.25], [0.05, 0.09, 0.07, 0.01], KELP_S[(i + j) % KELP_S.length]!, Math.PI / 2);
        }
        if (i % 2 === 1)
          for (let j = 0; j < 3; j++)
            k.on('chitin').lathe(
              [
                [0.05, 0],
                [0.04, 0.035],
                [0.02, 0.05],
                [0.01, 0.035],
              ],
              (j - 1) * 0.08,
              r * 0.82,
              -0.3 - j * 0.1,
              '#c8c0a8',
              { rot: [0, 0, (j - 1) * -0.5], jitter: 0.2 },
              8,
            );
        if (i === 5) {
          k.cone('flesh', [0, 0, -0.8], [0, 0, -1.6], r * 0.95, 0.02, tint, { rot: [0, 0, 0], scale: [1, 1, 0.86] }, 12);
          k.blade('flesh', [0, 0.02, -0.9], [0, 0.05, -1.9], [0.05, 0.4, 0.55, 0.5, 0.2], frill, Math.PI / 2, { jitter: 0.1 });
        }
      },
      tone,
      `serpent-seg|${tint}|${i}`,
    );
    if (i === 0) seg.position.z = -0.05;
    parent.add(seg);
    pivots[`seg${i}`] = seg;
    parent = seg;
  }
  return { root, pivots, height: 1.0 };
}

const KELP_S = ['#2e4a2c', '#3e5e34', '#4a5a2a', '#56603a'];

/** A settlement caravan barge: flat hull, crates and water drums under an awning, a lantern on a pole. Forward is +Z. */
export function caravanBarge(): THREE.Group {
  const g = new THREE.Group();
  // Modelled bow-forward along −Z like Skärvan, then turned around.
  const inner = new THREE.Group();
  inner.rotation.y = Math.PI;
  g.add(inner);
  const bowT = (z: number) => clamp01((-1.9 - z) / 1.2);
  const h: HullSpec = {
    bow: -3.1,
    stern: 2.6,
    beam: (z) => 1.2 - 0.33 * Math.pow(bowT(z), 2),
    keel: (z) => -0.22 + 0.55 * Math.pow(bowT(z), 1.6),
    sheer: (z) => 0.6 + 0.1 * Math.pow(bowT(z), 2),
    flare: () => 0.02,
    bilge: (z) => 4.5 - 1.5 * bowT(z),
    chine: 0.25,
    deckY: 0.44,
    wall: 0.05,
    inner: '#4a524c',
    stations: 26,
    paint: (x, y, z) => {
      const n = hash(Math.round(z * 5) + (x > 0 ? 300 : 0));
      if (y < 0.02) return new THREE.Color('#2a2c26').multiplyScalar(0.85 + n * 0.2);
      const c = new THREE.Color('#3e4a46').lerp(new THREE.Color('#2a3a2c'), clamp01(1 - y / 0.3) * 0.6);
      const streak = hash(Math.round(z * 2.7) * 5.3 + (x > 0 ? 4 : 0));
      if (streak > 0.6) c.lerp(new THREE.Color(RUST), clamp01(y / 0.6) * (streak - 0.5));
      return c.multiplyScalar(0.88 + n * 0.18);
    },
  };
  inner.add(hullMesh(h));
  const k = new MKit();
  const met = k.on('metal'),
    pnt = k.on('paint'),
    pla = k.on('plastic'),
    cloth = k.on('cloth');
  planks(k.on('deck'), h, 0.16, -2.95, 2.55, '#6a5a44');
  // Gunwale rail.
  const rail: P3[] = [];
  for (const s of [-1, 1]) {
    const zs = [2.58, 1.8, 0.8, -0.4, -1.4, -1.95, -2.4, -2.8, -3.08];
    for (const z of s < 0 ? zs : [...zs].reverse()) rail.push([s * (halfAt(h, z, h.sheer(z)) - 0.02), h.sheer(z) + 0.03, z]);
  }
  sweep(k.on('wood'), rail, 0.04, '#5a4834', 6, 3);
  rod(k.on('wood'), [-halfAt(h, 2.58, 0.6), 0.63, 2.58], [halfAt(h, 2.58, 0.6), 0.63, 2.58], 0.04, 0.04, '#5a4834', 6);
  rod(k.on('wood'), [-halfAt(h, -3.08, 0.7), h.sheer(-3.08) + 0.03, -3.08], [halfAt(h, -3.08, 0.7), h.sheer(-3.08) + 0.03, -3.08], 0.04, 0.04, '#5a4834', 6);
  for (const z of [-1.2, 1.4]) for (const s of [-1, 1]) fender(k, h, s, z);
  // Cargo: crates, a tarp bundle and blue water drums.
  const D = h.deckY;
  crate(k, -0.55, D, 0.9, 0.82, 0, 0.05);
  crate(k, 0.55, D, 0.9, 0.82, 1, -0.04);
  crate(k, -0.55, D, -0.2, 0.82, 2, 0.02);
  crate(k, 0.55, D, -0.2, 0.82, 3, 0.06);
  crate(k, 0.0, D + 0.82, 0.35, 0.7, 4, 0.3);
  cloth.sphere(0.5, D + 0.82, 0.0, 0.3, '#7a6a48', { scale: [1.2, 0.5, 1.6] }, 12);
  for (const x of [-0.6, 0.6]) {
    const pts: [number, number][] = [[0, 0], [0.28, 0.0], [0.3, 0.02], [0.3, 0.2], [0.315, 0.22], [0.3, 0.24], [0.3, 0.56], [0.315, 0.58], [0.3, 0.6], [0.3, 0.78], [0.28, 0.8], [0, 0.8]];
    pla.lathe(pts, x, D, -1.45, '#2f5a8a', {}, 20);
    pla.tube(x + 0.12, D + 0.81, -1.45, 0.04, 0.04, 0.03, '#e0e0d0', {}, 10);
  }
  // Awning on four poles: a sagging canvas roof over the cargo, guy lines to the deck.
  const poles: [number, number][] = [
    [-1.0, -1.9],
    [1.0, -1.9],
    [-1.0, 1.6],
    [1.0, 1.6],
  ];
  for (const [x, z] of poles) {
    rod(k.on('wood'), [x, D, z], [x, 2.42, z], 0.04, 0.035, '#4a3a2a', 8);
    met.rbox(x, D + 0.05, z, 0.12, 0.1, 0.12, 0.015, '#3a3a36', {}, 1);
  }
  rod(k.on('wood'), [0, 2.62, -2.05], [0, 2.62, 1.75], 0.035, 0.035, '#4a3a2a', 8);
  for (const z of [-1.9, 1.6]) for (const s of [-1, 1]) rod(k.on('wood'), [s * 1.0, 2.42, z], [0, 2.62, z], 0.03, 0.03, '#4a3a2a', 6);
  const awn: THREE.Vector3[][] = [];
  for (let i = 0; i <= 10; i++) {
    const z = -2.05 + (3.8 * i) / 10;
    const row: THREE.Vector3[] = [];
    for (let j = 0; j <= 10; j++) {
      const x = -1.18 + (2.36 * j) / 10;
      const sag = 0.07 * Math.sin((Math.PI * (z + 2.05)) / 3.8) * (Math.abs(x) / 1.18) * (1 - Math.abs(x) / 1.18) * 4;
      row.push(new THREE.Vector3(x, 2.64 - 0.24 * (Math.abs(x) / 1.0) - sag + (Math.abs(x) > 1.0 ? -0.05 : 0), z));
    }
    awn.push(row);
  }
  const canvas = grid(awn, (p) => new THREE.Color('#a08860').multiplyScalar(0.8 + hash(Math.round(p.x * 4) + Math.round(p.z * 3) * 17) * 0.3), { row: 5, col: 2, out: new THREE.Vector3(0, 1, 0) }, 1);
  const cm = new THREE.Mesh(canvas, clothMaterial());
  cm.castShadow = cm.receiveShadow = true;
  inner.add(cm);
  for (const [x, z] of poles) sweep(cloth, [[x, 2.4, z], [x * 1.12, 1.4, z + Math.sign(z) * 0.25], [x * 1.12, h.sheer(z) + 0.05, z + Math.sign(z) * 0.45]], 0.008, '#8a7a5a', 4, 4);
  // Lantern pole at the bow.
  const L: P3 = [-0.9, 2.75, -2.4];
  rod(met, [L[0], D, L[2]], [L[0], 2.95, L[2]], 0.03, 0.025, '#333', 8);
  rod(met, [L[0], 2.95, L[2]], [L[0] + 0.1, 2.97, L[2]], 0.015, 0.015, '#333', 6);
  met.tube(L[0] + 0.1, 2.9, L[2], 0.07, 0.05, 0.03, '#2a2a28', {}, 12);
  k.on('glass').tube(L[0] + 0.1, L[1] + 0.03, L[2], 0.06, 0.06, 0.18, '#ffd890', {}, 12);
  met.tube(L[0] + 0.1, L[1] - 0.07, L[2], 0.065, 0.065, 0.02, '#2a2a28', {}, 12);
  k.lit('#ffb850').sphere(L[0] + 0.1, L[1] + 0.03, L[2], 0.045, '#fff', {}, 10);
  coil(k, 0.6, D, -2.4, 0.18);
  // Small outboard with a tiller at the stern.
  pnt.rbox(0, 0.62, 2.62, 0.2, 0.14, 0.14, 0.02, '#2a2c2e', {}, 1);
  pnt.rbox(0, 0.86, 2.8, 0.34, 0.3, 0.44, 0.1, '#2e3436', {}, 2);
  pnt.rbox(0, 0.88, 2.8, 0.345, 0.04, 0.36, 0.01, '#9a3a2a', {}, 1);
  slab(pnt, roundPoly([[2.68, 0.75], [2.92, 0.75], [2.88, -0.3], [2.74, -0.32]], 0.02), 0, 0.08, '#25282a', 0.015);
  limb(pnt, [0, -0.36, 2.7], [0, -0.36, 2.95], 0.045, '#25282a', 12);
  pnt.rbox(0, -0.18, 2.82, 0.22, 0.02, 0.3, 0.01, '#2a2d30', {}, 1);
  rod(met, [0, 0.95, 2.62], [0.1, 0.92, 1.95], 0.018, 0.018, '#3a3a3a', 8);
  limb(k.on('rubber'), [0.1, 0.92, 1.95], [0.12, 0.91, 1.8], 0.024, '#151515', 8);
  const parts = k.build(new THREE.Group(), true);
  for (const c of [...parts.children]) inner.add(c);
  return g;
}
