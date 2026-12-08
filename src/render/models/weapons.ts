/**
 * First-person viewmodels. Built in camera space: +X right, −Z forward.
 * Each returns a group with a `muzzle` child (Object3D) at the barrel tip.
 *
 * The first half of the file is a small smooth-modelling kit shared with
 * the boat and suit models: per-material builders that end up as one mesh
 * per material, swept tubes, bevelled profile slabs, rounded outlines and
 * the gloved hands that hold every weapon.
 */
import * as THREE from 'three';
import { mergeGeometries, toCreasedNormals } from 'three/examples/jsm/utils/BufferGeometryUtils.js';
import { GeoBuilder, type Xform } from '../GeoBuilder';
import { modelMaterial, woodMaterial, type ModelSurface } from '../materials';
import { glow } from './util';

export interface ViewModel {
  group: THREE.Group;
  muzzle: THREE.Object3D;
  /** Optional animated parts. */
  extra?: Record<string, THREE.Object3D>;
  /** Height of the sight line above the viewmodel origin (aim-down-sights lines the eye up with it). */
  sight?: number;
}

// ================================================================ modelling kit

export type V3 = [number, number, number];
/** Outline point (z, y) with an optional corner radius. */
export type P2 = [number, number] | [number, number, number];
export type Surface = ModelSurface | 'glass' | 'deck';

const PI = Math.PI;
const UP = new THREE.Vector3(0, 1, 0);
const FWD = new THREE.Vector3(0, 0, 1);
const _q = new THREE.Quaternion(),
  _e = new THREE.Euler(),
  _v = new THREE.Vector3(),
  _m4 = new THREE.Matrix4();

let glassMat: THREE.MeshStandardMaterial | null = null;
/** Tinted, slightly reflective glass (windows, lenses, portholes). */
export function glassMaterial(): THREE.MeshStandardMaterial {
  glassMat ??= new THREE.MeshStandardMaterial({ vertexColors: true, roughness: 0.06, metalness: 0.3, transparent: true, opacity: 0.42, depthWrite: false });
  return glassMat;
}
const glowCache = new Map<string, THREE.Material>();
function glowMat(color: string, opacity: number): THREE.Material {
  const key = `${color}/${opacity}`;
  let m = glowCache.get(key);
  if (!m) {
    m = glow(color, opacity);
    glowCache.set(key, m);
  }
  return m;
}
function surfaceMaterial(s: Surface): THREE.Material {
  if (s === 'glass') return glassMaterial();
  if (s === 'deck') return woodMaterial();
  return modelMaterial(s);
}

/** One GeoBuilder per material; `build` turns each into a mesh. */
export class Kit {
  private parts = new Map<string, { b: GeoBuilder; mat: THREE.Material }>();
  private get(key: string, mat: () => THREE.Material): GeoBuilder {
    let p = this.parts.get(key);
    if (!p) {
      p = { b: new GeoBuilder(), mat: mat() };
      this.parts.set(key, p);
    }
    return p.b;
  }
  on(s: Surface): GeoBuilder {
    return this.get(s, () => surfaceMaterial(s));
  }
  /** Unlit glowing parts (bloom makes them shine). */
  lit(color: string, opacity = 1): GeoBuilder {
    return this.get(`lit:${color}:${opacity}`, () => glowMat(color, opacity));
  }
  build(into: THREE.Group = new THREE.Group(), shadows = false): THREE.Group {
    for (const { b, mat } of this.parts.values()) {
      if (b.empty) continue;
      const m = new THREE.Mesh(b.build(), mat);
      const solid = !(mat instanceof THREE.MeshBasicMaterial) && !mat.transparent;
      m.castShadow = shadows && solid;
      m.receiveShadow = shadows && solid;
      into.add(m);
    }
    return into;
  }
}

/** Euler rotation that turns `from` (default +Y) onto direction `d`. */
export function rotTo(d: V3 | THREE.Vector3, from: THREE.Vector3 = UP): V3 {
  if (Array.isArray(d)) _v.set(d[0], d[1], d[2]);
  else _v.copy(d);
  _q.setFromUnitVectors(from, _v.normalize());
  _e.setFromQuaternion(_q);
  return [_e.x, _e.y, _e.z];
}
/** Euler rotation of an orthonormal basis (local X, Y, Z axes). */
export function rotBasis(x: THREE.Vector3, y: THREE.Vector3, z: THREE.Vector3): V3 {
  _m4.makeBasis(x, y, z);
  _e.setFromRotationMatrix(_m4);
  return [_e.x, _e.y, _e.z];
}
const sub = (a: V3, b: V3): V3 => [a[0] - b[0], a[1] - b[1], a[2] - b[2]];
export const addv = (a: V3, b: V3, s = 1): V3 => [a[0] + b[0] * s, a[1] + b[1] * s, a[2] + b[2] * s];
const mid = (a: V3, b: V3): V3 => [(a[0] + b[0]) / 2, (a[1] + b[1]) / 2, (a[2] + b[2]) / 2];
const v3 = (v: THREE.Vector3): V3 => [v.x, v.y, v.z];

/** Smooth cylinder/cone from point a (radius r1) to point c (radius r2). */
export function rod(b: GeoBuilder, a: V3, c: V3, r1: number, r2: number, color: THREE.ColorRepresentation, seg = 12, open = false): void {
  const d = sub(c, a);
  const len = Math.hypot(d[0], d[1], d[2]);
  if (len < 1e-6) return;
  const m = mid(a, c);
  b.tube(m[0], m[1], m[2], r1, r2, len, color, { rot: rotTo(d) }, seg, open);
}
const capsules = new Map<string, THREE.BufferGeometry>();
/** Capsule spanning a → c (round ends overlap the neighbours: fingers, hoses). */
export function limb(b: GeoBuilder, a: V3, c: V3, r: number, color: THREE.ColorRepresentation, seg = 8, uv?: [number, number]): void {
  const d = sub(c, a);
  const len = Math.max(1e-4, Math.hypot(d[0], d[1], d[2]));
  const m = mid(a, c);
  const key = `${r.toFixed(4)}/${len.toFixed(4)}/${seg}`;
  let g = capsules.get(key);
  if (!g) {
    g = new THREE.CapsuleGeometry(r, len, seg >= 12 ? 2 : 1, seg);
    capsules.set(key, g);
  }
  b.geo(g, m[0], m[1], m[2], color, { rot: rotTo(len > 1e-4 ? d : [0, 1, 0]), uv });
}
/** Cylinder along Z from z0 to z1. */
export function zrod(b: GeoBuilder, x: number, y: number, z0: number, z1: number, r0: number, r1: number, color: THREE.ColorRepresentation, seg = 16, open = false): void {
  rod(b, [x, y, z0], [x, y, z1], r0, r1, color, seg, open);
}
/** Surface of revolution whose axis (profile y) runs from `base` along `dir`. */
export function alathe(b: GeoBuilder, pts: [number, number][], base: V3, dir: V3, color: THREE.ColorRepresentation, seg = 16, t: Xform = {}): void {
  b.lathe(pts, base[0], base[1], base[2], color, { ...t, rot: rotTo(dir) }, seg);
}
/** Ring around an axis. */
export function ring(b: GeoBuilder, at: V3, axis: V3, r: number, tube: number, color: THREE.ColorRepresentation, seg = 20, scale?: V3): void {
  b.torus(at[0], at[1], at[2], r, tube, color, { rot: rotTo(axis, FWD), scale }, seg);
}
/** Wrapped tape/cord: a ridged sleeve of `n` turns. */
export function wrap(b: GeoBuilder, base: V3, dir: V3, r: number, len: number, n: number, color: THREE.ColorRepresentation, seg = 14, depth = 0.0012): void {
  const pts: [number, number][] = [[r - depth, 0]];
  const steps = n * 2;
  for (let i = 0; i <= steps; i++) pts.push([r + (i % 2 ? depth * 0.6 : -depth * 0.2), (i / steps) * len]);
  pts.push([r - depth, len]);
  alathe(b, pts, base, dir, color, seg);
}
/** Tube swept along a smooth curve through `pts`. */
export function sweep(b: GeoBuilder, pts: V3[], r: number, color: THREE.ColorRepresentation, radial = 8, per = 8, closed = false): void {
  const curve = new THREE.CatmullRomCurve3(
    pts.map((p) => new THREE.Vector3(p[0], p[1], p[2])),
    closed,
  );
  const g = new THREE.TubeGeometry(curve, Math.max(2, (pts.length - (closed ? 0 : 1)) * per), r, radial, closed);
  b.geo(g, 0, 0, 0, color);
  g.dispose();
}
/** Points of a helix (springs, coils, rope) from `base` along `dir`. */
export function helix(base: V3, dir: V3, r: number, len: number, turns: number, per = 10): V3[] {
  const d = new THREE.Vector3(...dir).normalize();
  const a = Math.abs(d.y) < 0.9 ? new THREE.Vector3(0, 1, 0) : new THREE.Vector3(1, 0, 0);
  const u = a.cross(d).normalize();
  const w = new THREE.Vector3().crossVectors(d, u);
  const out: V3[] = [];
  const n = Math.max(2, Math.round(turns * per));
  for (let i = 0; i <= n; i++) {
    const t = i / n,
      ang = t * turns * PI * 2;
    out.push([base[0] + d.x * len * t + (u.x * Math.cos(ang) + w.x * Math.sin(ang)) * r, base[1] + d.y * len * t + (u.y * Math.cos(ang) + w.y * Math.sin(ang)) * r, base[2] + d.z * len * t + (u.z * Math.cos(ang) + w.z * Math.sin(ang)) * r]);
  }
  return out;
}

/** Round every corner of an outline (radius per point or default `r`). */
export function roundPoly(pts: P2[], r = 0.006, n = 3): [number, number][] {
  const out: [number, number][] = [];
  const N = pts.length;
  for (let i = 0; i < N; i++) {
    const p = pts[i]!,
      a = pts[(i + N - 1) % N]!,
      c = pts[(i + 1) % N]!;
    const rr = p[2] ?? r;
    const la = Math.hypot(a[0] - p[0], a[1] - p[1]),
      lc = Math.hypot(c[0] - p[0], c[1] - p[1]);
    const cut = Math.min(rr, la * 0.49, lc * 0.49);
    if (cut <= 1e-6 || la < 1e-9 || lc < 1e-9) {
      out.push([p[0], p[1]]);
      continue;
    }
    // Gentle bends need fewer points than sharp corners.
    const turn = Math.acos(Math.max(-1, Math.min(1, ((p[0] - a[0]) * (c[0] - p[0]) + (p[1] - a[1]) * (c[1] - p[1])) / (la * lc))));
    if (turn < 0.2) {
      out.push([p[0], p[1]]);
      continue;
    }
    const m = turn > 1.2 ? n : Math.max(1, Math.min(n, turn > 0.6 ? 2 : 1));
    const s: [number, number] = [p[0] + ((a[0] - p[0]) / la) * cut, p[1] + ((a[1] - p[1]) / la) * cut];
    const e: [number, number] = [p[0] + ((c[0] - p[0]) / lc) * cut, p[1] + ((c[1] - p[1]) / lc) * cut];
    for (let k = 0; k <= m; k++) {
      const t = k / m,
        u = 1 - t;
      out.push([u * u * s[0] + 2 * u * t * p[0] + t * t * e[0], u * u * s[1] + 2 * u * t * p[1] + t * t * e[1]]);
    }
  }
  return out;
}

/**
 * A flat part cut from a side profile: outline in (z, y), extruded `width`
 * across X centred on `x`, with bevelled edges. Stocks, grips, receivers,
 * blades, brackets.
 */
export function slab(b: GeoBuilder, outline: [number, number][], x: number, width: number, color: THREE.ColorRepresentation, bevel = 0.003, t: Xform = {}, at: V3 = [0, 0, 0], uvPerMetre = 6): void {
  const bev = Math.min(bevel, width * 0.4);
  const depth = Math.max(1e-4, width - 2 * bev);
  const shape = new THREE.Shape(outline.map(([z, y]) => new THREE.Vector2(z, y)));
  const g = new THREE.ExtrudeGeometry(shape, { depth, bevelEnabled: bev > 0, bevelThickness: bev, bevelSize: bev, bevelOffset: -bev, bevelSegments: 2, curveSegments: 3, steps: 1 });
  g.translate(0, 0, -depth / 2);
  g.rotateY(-PI / 2);
  const s = toCreasedNormals(g, 0.6);
  g.dispose();
  b.geo(s, x + at[0], at[1], at[2], color, { uv: [uvPerMetre, uvPerMetre], ...t });
  s.dispose();
}

function flipWinding(g: THREE.BufferGeometry): void {
  const idx = g.getIndex();
  if (!idx) return;
  const a = idx.array;
  for (let i = 0; i < a.length; i += 3) {
    const t = a[i + 1]!;
    a[i + 1] = a[i + 2]!;
    a[i + 2] = t;
  }
  idx.needsUpdate = true;
}

/**
 * Merge every mesh below `root` (except the `keep` subtrees) into one mesh
 * per material, in root space. Keeps draw calls low for nested hands/parts.
 */
export function flatten(root: THREE.Object3D, keep: THREE.Object3D[] = []): void {
  root.updateMatrixWorld(true);
  const inv = root.matrixWorld.clone().invert();
  const byMat = new Map<THREE.Material, THREE.BufferGeometry[]>();
  const done: THREE.Mesh[] = [];
  const walk = (o: THREE.Object3D) => {
    for (const c of o.children) {
      if (keep.includes(c)) continue;
      const m = c as THREE.Mesh;
      if (m.isMesh && !Array.isArray(m.material)) {
        _m4.multiplyMatrices(inv, m.matrixWorld);
        const g = m.geometry.clone().applyMatrix4(_m4);
        if (_m4.determinant() < 0) flipWinding(g);
        const list = byMat.get(m.material) ?? [];
        list.push(g);
        byMat.set(m.material, list);
        done.push(m);
      }
      walk(c);
    }
  };
  walk(root);
  for (const m of done) {
    m.removeFromParent();
    m.geometry.dispose();
  }
  for (const [mat, list] of byMat) {
    const merged = list.length === 1 ? list[0]! : mergeGeometries(list, false);
    const geos = merged ? [merged] : list;
    if (merged && merged !== list[0]) for (const g of list) g.dispose();
    for (const g of geos) {
      g.computeBoundingSphere();
      root.add(new THREE.Mesh(g, mat));
    }
  }
}

/** Count triangles below an object (for budgets in tests and tuning). */
export function triangles(o: THREE.Object3D): number {
  let n = 0;
  o.traverse((c) => {
    const m = c as THREE.Mesh;
    if (!m.isMesh) return;
    const idx = m.geometry.getIndex();
    n += (idx ? idx.count : m.geometry.getAttribute('position').count) / 3;
  });
  return n;
}

// ================================================================ hands

const GLOVE = '#2d2925',
  GLOVE_DARK = '#1a1918',
  KNUCKLE = '#121212',
  GLOVE_PANEL = '#3b352f',
  SKIN = '#b5876b',
  SLEEVE = '#39403a',
  SLEEVE_DARK = '#272c28';

/** Rolled sleeve with a few folds (radius, length along the forearm). */
const SLEEVE_PROFILE: [number, number][] = [
  [0.027, 0],
  [0.033, 0.006],
  [0.033, 0.018],
  [0.037, 0.034],
  [0.037, 0.054],
  [0.041, 0.08],
  [0.042, 0.112],
  [0.046, 0.15],
  [0.047, 0.2],
  [0.051, 0.25],
  [0.055, 0.36],
];
/** Detail-map tiling for the tiny hand parts. */
const HUV: [number, number] = [5, 5];

type Pose = 'pistol' | 'cradle' | 'fist';

/**
 * A gloved hand closed around a bar along local +Y of radius `gr`
 * (fingerless glove: fingertips and thumb tip are bare skin).
 * pistol: right hand, palm on +X, fingers wrap via −Z to −X, wrist to +Z.
 * cradle: left hand under a fore-end (bar along −Z after the caller's
 *         rotation), thumb along the left side, fingertips up the right.
 * fist: pistol pose on an empty bar.
 */
function handMesh(pose: Pose, gr: number, trigger: boolean): { obj: THREE.Group; wrist: V3; trigger: V3 } {
  const k = new Kit();
  const lea = k.on('leather'),
    skin = k.on('skin'),
    rub = k.on('rubber');
  const Rj = (gr + 0.0118) * 1.1;
  const at = (th: number, r: number, y: number): V3 => [r * Math.cos(th), y, r * Math.sin(th)];
  const cradle = pose === 'cradle';
  const dir = cradle ? 1 : -1;
  const th0 = cradle ? -2.25 : -0.22;
  const F: [number, number, number][] = [
    [0.031, 0.009, 1],
    [0.0105, 0.0094, 1.07],
    [-0.0095, 0.0089, 1],
    [-0.028, 0.0078, 0.84],
  ];
  let trig: V3 = [0, 0, -0.06];
  const knuckles: V3[] = [];
  const xr = new THREE.Vector3(Math.cos(th0), 0, Math.sin(th0));
  const kRot = rotBasis(xr, UP, new THREE.Vector3().crossVectors(xr, UP));
  /** Glove edge where the bare finger comes out. */
  const rim = (a: V3, c: V3, r: number) => {
    const d = sub(c, a);
    const l = Math.hypot(d[0], d[1], d[2]);
    rod(lea, addv(c, d, -0.006 / l), addv(c, d, 0.0015 / l), r * 1.12, r * 1.08, GLOVE, 8, true);
  };
  F.forEach(([y, rf, s], i) => {
    const p0 = at(th0, Rj + 0.008, y);
    knuckles.push(p0);
    lea.sphere(p0[0], p0[1], p0[2], rf * 1.22, GLOVE, { uv: HUV }, 6);
    // Rubber knuckle pad.
    const kp = addv(p0, v3(xr), rf * 0.95);
    rub.sphere(kp[0], kp[1], kp[2], rf * 0.95, KNUCKLE, { rot: kRot, scale: [0.45, 1, 0.9], uv: HUV }, 6);
    if (trigger && i === 0) {
      const p1 = addv(p0, [-0.011, 0.001, -0.037]),
        p2 = addv(p1, [-0.016, -0.005, -0.015]),
        p3 = addv(p2, [-0.005, -0.014, -0.003]);
      limb(lea, p0, p1, rf * 1.04, GLOVE, 8, HUV);
      rim(p0, p1, rf);
      limb(skin, p1, p2, rf, SKIN, 8, HUV);
      limb(skin, p2, p3, rf * 0.9, SKIN, 8, HUV);
      trig = addv(p3, [-0.004, -0.004, -0.006]);
      return;
    }
    let th = th0,
      prev = p0;
    [0.043, 0.026, 0.02].forEach((l, j) => {
      th += dir * 2 * Math.asin(Math.min(0.95, (l * s) / (2 * Rj)));
      const p = at(th, Rj, y - (cradle ? 0 : (j + 1) * 0.0016));
      const r = rf * [1.04, 1, 0.9][j]!;
      limb(j === 0 ? lea : skin, prev, p, r, j === 0 ? GLOVE : SKIN, 8, HUV);
      if (j === 0) rim(prev, p, rf);
      prev = p;
    });
  });
  const kn = knuckles.reduce((a, p) => addv(a, p, 0.25), [0, 0, 0] as V3);
  let wrist: V3, thumb: V3[];
  if (cradle) {
    const th = -2.75;
    const pr = new THREE.Vector3(Math.cos(th), 0, Math.sin(th));
    const rot = rotBasis(pr, UP, new THREE.Vector3().crossVectors(pr, UP));
    const c = at(th, gr + 0.018, -0.008);
    lea.sphere(c[0], c[1], c[2], 1, GLOVE, { rot, scale: [0.016, 0.047, 0.032], uv: HUV }, 12);
    wrist = at(-2.68, gr + 0.022, -0.074);
    const heel = at(-2.6, gr + 0.02, -0.05);
    lea.sphere(heel[0], heel[1], heel[2], 0.021, GLOVE, { scale: [1, 1.2, 1], uv: HUV }, 8);
    thumb = [at(-2.95, gr + 0.02, -0.032), at(3.06, gr + 0.015, -0.002), at(2.82, gr + 0.012, 0.026), at(2.66, gr + 0.011, 0.048)];
  } else {
    const fist = pose === 'fist';
    const heel: V3 = [gr * 0.4 + 0.013, -0.016, 0.042];
    const zl = new THREE.Vector3(heel[0] - kn[0], 0, heel[2] - kn[2]);
    const len = zl.length();
    zl.normalize();
    const xl = new THREE.Vector3().crossVectors(UP, zl);
    const rot = rotBasis(xl, UP, zl);
    const c = addv(mid(heel, kn), v3(xl), 0.004);
    lea.sphere(c[0], c[1] + 0.002, c[2], 1, GLOVE, { rot, scale: [0.018, 0.047, len / 2 + 0.012], uv: HUV }, 12);
    // Stitched panel on the back of the glove.
    const pad = addv(c, v3(xl), 0.0145);
    lea.sphere(pad[0], pad[1] + 0.002, pad[2], 1, GLOVE_PANEL, { rot, scale: [0.0055, 0.032, len / 2 - 0.006], uv: HUV }, 8);
    lea.sphere(heel[0], heel[1], heel[2], 0.02, GLOVE, { scale: [1, 1.15, 1], uv: HUV }, 8);
    lea.sphere(gr * 0.3 + 0.009, 0.02, 0.036, 0.017, GLOVE, { scale: [1, 1.2, 1], uv: HUV }, 8);
    wrist = [gr * 0.4 + 0.012, -0.008, 0.066];
    thumb = fist
      ? [[gr + 0.012, 0.03, 0.026], [gr * 0.4 + 0.006, 0.05, -0.006], [-0.004, 0.038, -Rj - 0.008], [-0.008, 0.016, -Rj - 0.01]]
      : [[gr * 0.5 + 0.013, 0.01, 0.034], [0.006, 0.036, gr + 0.017], [-gr - 0.009, 0.045, 0.012], [-gr - 0.011, 0.047, -0.015]];
  }
  limb(lea, thumb[0]!, thumb[1]!, 0.0128, GLOVE, 8, HUV);
  limb(lea, thumb[1]!, thumb[2]!, 0.0108, GLOVE, 8, HUV);
  rim(thumb[1]!, thumb[2]!, 0.0098);
  limb(skin, thumb[2]!, thumb[3]!, 0.0094, SKIN, 8, HUV);
  return { obj: k.build(), wrist, trigger: trig };
}

interface Hold {
  pos: V3;
  rot?: V3;
  /** -1 mirrors a pistol/fist hand into a left hand. */
  side?: 1 | -1;
  /** Forearm direction in viewmodel space. */
  arm: V3;
  /** Wrist device face direction (viewmodel space); none if omitted. */
  device?: V3;
  /** Leave out the sleeve (gauntlets). */
  bare?: boolean;
}

/** Wrist cuff, bare wrist, folded sleeve and optionally the Vågen on the wrist. */
function forearm(w: V3, d: THREE.Vector3, face: THREE.Vector3 | null, bare: boolean): THREE.Group {
  const k = new Kit();
  const lea = k.on('leather'),
    D = v3(d);
  alathe(lea, [[0.02, -0.006], [0.0262, -0.004], [0.0262, 0.006], [0.0275, 0.009], [0.0262, 0.012], [0.0252, 0.02], [0.02, 0.022]], w, D, GLOVE_DARK, 14, { uv: HUV });
  if (bare) return k.build();
  limb(k.on('skin'), addv(w, D, 0.012), addv(w, D, 0.05), 0.0215, SKIN, 10, HUV);
  const s0 = addv(w, D, 0.046);
  const cloth = k.on('cloth');
  alathe(cloth, SLEEVE_PROFILE, s0, D, SLEEVE, 12);
  ring(cloth, addv(s0, D, 0.004), D, 0.031, 0.0048, SLEEVE_DARK, 12);
  if (face) {
    // Vågen: the handheld strapped to the wrist, screen up.
    const f = face.clone().addScaledVector(d, -face.dot(d)).normalize();
    const x = new THREE.Vector3().crossVectors(f, d);
    const rot = rotBasis(x, f, d);
    const c = addv(w, D, 0.03);
    rod(k.on('rubber'), addv(c, D, -0.009), addv(c, D, 0.009), 0.0236, 0.0236, '#1c1d1c', 14, true);
    const dev = addv(c, v3(f), 0.0238);
    k.on('plastic').rbox(dev[0], dev[1], dev[2], 0.032, 0.012, 0.04, 0.004, '#3a3d38', { rot }, 1);
    const scr = addv(dev, v3(f), 0.0058);
    chip(k.on('plastic'), scr[0], scr[1], scr[2], 0.024, 0.0012, 0.03, '#0c1c18', { rot });
    // The tide trace and two readouts on the screen.
    const P = (u: number, v: number): V3 => addv(addv(addv(scr, v3(x), u), D, v), v3(f), 0.0008);
    const wave: V3[] = [];
    for (let i = 0; i <= 10; i++) wave.push(P(-0.009 + i * 0.0018, 0.004 + Math.sin(i * 0.9) * 0.003));
    sweep(k.lit('#4fd8b0'), wave, 0.0004, '#fff', 3, 3);
    for (const [u, l] of [[-0.004, 0.012], [-0.0075, 0.008]] as const) rod(k.lit('#d8b04f'), P(u - l / 2 + 0.005, -0.009), P(u + l / 2 + 0.005, -0.009 - (l === 0.008 ? 0.003 : 0)), 0.0005, 0.0005, '#fff', 3);
    const btn = addv(addv(dev, v3(x), 0.017), D, -0.008);
    chip(k.on('metal'), btn[0], btn[1], btn[2], 0.004, 0.005, 0.008, '#8a8a80', { rot });
  }
  return k.build();
}

/** Put a hand with its forearm into `parent`; returns the trigger finger tip in parent space. */
export function attachHand(parent: THREE.Object3D, pose: Pose, gr: number, o: Hold & { trigger?: boolean }): V3 {
  const h = handMesh(pose, gr, !!o.trigger);
  h.obj.position.set(...o.pos);
  if (o.rot) h.obj.rotation.set(...o.rot);
  if (o.side === -1) h.obj.scale.x = -1;
  parent.add(h.obj);
  h.obj.updateMatrix();
  parent.updateWorldMatrix(true, false);
  const toLocal = parent.getWorldQuaternion(new THREE.Quaternion()).invert();
  const w = new THREE.Vector3(...h.wrist).applyMatrix4(h.obj.matrix);
  const d = new THREE.Vector3(...o.arm).normalize().applyQuaternion(toLocal);
  const face = o.device ? new THREE.Vector3(...o.device).normalize().applyQuaternion(toLocal) : null;
  parent.add(forearm(v3(w), d, face, !!o.bare));
  return v3(new THREE.Vector3(...h.trigger).applyMatrix4(h.obj.matrix));
}

/** Right hand on a pistol grip centred at `pos`, raked back by `rake`. */
export function rightGrip(parent: THREE.Object3D, pos: V3, rake = 0.26, o: Partial<Hold> = {}): V3 {
  return attachHand(parent, 'pistol', 0.016, { pos, rot: [-rake, 0, 0.0], arm: [0.22, -0.3, 1], trigger: true, ...o });
}
/** Left hand cradling a fore-end of radius `gr` centred at `pos` (along Z). */
export function leftCradle(parent: THREE.Object3D, pos: V3, gr: number, o: Partial<Hold> = {}): void {
  attachHand(parent, 'cradle', gr, { pos, rot: [-PI / 2, 0, 0], arm: [-0.55, -0.42, 1], device: [-0.3, 1, 0.1], ...o });
}
/** Left hand on a vertical fore-grip. */
export function leftPost(parent: THREE.Object3D, pos: V3, rake = 0.1): void {
  attachHand(parent, 'pistol', 0.016, { pos, rot: [-rake, 0, 0], side: -1, arm: [-0.5, -0.38, 1], device: [-0.3, 1, 0.1] });
}

// ================================================================ viewmodel helpers

export const C = {
  steel: '#8d9295',
  galv: '#9c9e96',
  blued: '#2a2e32',
  dark: '#1a1c1e',
  gun: '#3a3e41',
  brass: '#b8924d',
  copper: '#b56c40',
  wood: '#6a3f22',
  woodD: '#553419',
  rubber: '#151515',
  tape: '#232523',
  olive: '#4a5038',
  oliveD: '#353a29',
  yellow: '#d39a25',
  red: '#a3362a',
  white: '#d6dada',
};

const O: V3 = [0, 0, 0];
/** Wood grain tiling for stocks and handles (one board across the part). */
export const WUV = 1.3;

function start(): { g: THREE.Group; k: Kit } {
  return { g: new THREE.Group(), k: new Kit() };
}
function finish(g: THREE.Group, k: Kit, muzzle: V3, extra?: Record<string, THREE.Object3D>): ViewModel {
  k.build(g);
  const m = new THREE.Object3D();
  m.position.set(...muzzle);
  g.add(m);
  const keep = Object.values(extra ?? {});
  for (const e of keep) flatten(e);
  flatten(g, keep);
  return { group: g, muzzle: m, extra };
}

/** Outline of a raked pistol grip centred at `pos` (for slab). */
export function gripOutline(pos: V3, rake: number, len = 0.115, depth = 0.04, up = 0.055, flare = 0.004): [number, number][] {
  const ay = Math.cos(rake),
    az = -Math.sin(rake);
  const py = -az,
    pz = ay; // perpendicular (towards the back)
  const top: [number, number] = [pos[2] + az * up, pos[1] + ay * up];
  const bot: [number, number] = [pos[2] - az * (len - up), pos[1] - ay * (len - up)];
  const h = depth / 2;
  const fg = (t: number, bump: number): [number, number] => [top[0] + (bot[0] - top[0]) * t - pz * (h + bump), top[1] + (bot[1] - top[1]) * t - py * (h + bump)];
  return roundPoly(
    [
      [top[0] - pz * h, top[1] - py * h, 0.004],
      fg(0.3, -0.002),
      fg(0.48, 0.001),
      fg(0.66, -0.002),
      [bot[0] - pz * (h + flare), bot[1] - py * (h + flare), 0.008],
      [bot[0] + pz * (h + flare), bot[1] + py * (h + flare), 0.01],
      [top[0] + pz * h, top[1] + py * h, 0.012],
    ],
    0.006,
  );
}

/** Trigger blade under the finger tip, with a guard loop around it. */
export function triggerGroup(b: GeoBuilder, t: V3, color = C.dark, guard = true, guardBack = 0.03): void {
  sweep(b, [addv(t, [0, 0.016, 0.004]), addv(t, [0, 0.006, -0.002]), addv(t, [0, -0.006, 0.002])], 0.0028, color, 6, 6);
  if (guard) sweep(b, [addv(t, [0, 0.02, -0.022]), addv(t, [0, -0.004, -0.026]), addv(t, [0, -0.02, -0.006]), addv(t, [0, -0.022, guardBack])], 0.0032, color, 6, 6);
}

export function screw(b: GeoBuilder, at: V3, axis: V3, r = 0.003, color = '#7a7a72'): void {
  rod(b, at, addv(at, axis, 0.0018), r, r * 0.85, color, 6);
}

const unitBox = new THREE.BoxGeometry(1, 1, 1);
/** Small flat-shaded block (slots, ribs, lights): a rounded box would waste triangles at this size. */
export function chip(b: GeoBuilder, x: number, y: number, z: number, w: number, h: number, d: number, color: THREE.ColorRepresentation, t: Xform = {}): void {
  b.geo(unitBox, x, y, z, color, { ...t, scale: [w, h, d] });
}

/** Dark disc marking the bore at a muzzle. */
export function bore(b: GeoBuilder, x: number, y: number, z: number, r: number): void {
  zrod(b, x, y, z + 0.0008, z - 0.0004, r, r, '#050505', 14);
}

// ================================================================ firearms

export function pipePistol(): ViewModel {
  const { g, k } = start();
  const met = k.on('metal'),
    pnt = k.on('paint'),
    wood = k.on('wood'),
    rub = k.on('rubber');
  const GP: V3 = [0, -0.088, 0.05];
  const T = rightGrip(g, GP, 0.26);
  // Galvanised pipe barrel with a threaded coupler at the muzzle.
  zrod(met, 0, 0, 0.03, -0.28, 0.0165, 0.0165, C.galv, 16);
  zrod(met, 0, 0, -0.268, -0.31, 0.0205, 0.0205, C.galv, 16);
  for (const z of [-0.268, -0.31]) met.torus(0, 0, z, 0.0204, 0.0016, C.steel, {}, 16);
  bore(pnt, 0, 0, -0.31, 0.0125);
  wrap(rub, [0, 0, -0.11], [0, 0, -1], 0.0172, 0.045, 7, C.tape);
  // Breech: union nut, end cap, striker spring and cocking knob.
  zrod(met, 0, 0, 0.025, 0.07, 0.0215, 0.0215, C.galv, 16);
  met.tube(0, 0, 0.048, 0.027, 0.027, 0.018, C.steel, { rot: [PI / 2, 0, 0] }, 6);
  alathe(met, [[0.0225, 0], [0.0225, 0.01], [0.018, 0.016], [0.007, 0.019], [0, 0.0195]], [0, 0, 0.07], [0, 0, 1], C.galv, 16);
  zrod(met, 0, 0, 0.085, 0.125, 0.0032, 0.0032, C.steel, 8);
  sweep(met, helix([0, 0, 0.09], [0, 0, 1], 0.0072, 0.028, 6, 8), 0.0011, '#6a6a64', 5, 1);
  pnt.sphere(0, 0, 0.13, 0.0088, C.red, {}, 12);
  // Frame strap under the barrel, hose-clamped on, running down to the grip.
  slab(pnt, roundPoly([[-0.2, -0.0175], [0.03, -0.0175], [0.068, -0.03], [0.068, -0.05], [0.03, -0.05], [0.002, -0.031], [-0.2, -0.026]], 0.005), 0, 0.012, '#4c463d', 0.002);
  for (const z of [-0.07, -0.19]) {
    met.torus(0, -0.004, z, 0.0195, 0.0022, '#b4b6b0', { scale: [1, 1.18, 1] }, 16);
    met.rbox(0.021, -0.006, z, 0.008, 0.013, 0.012, 0.002, '#a4a6a0', {}, 1);
    screw(met, [0.025, -0.006, z], [1, 0, 0], 0.0034, '#c0c0b8');
  }
  // Grip: wood, with a bolt through it.
  slab(wood, gripOutline(GP, 0.26), 0, 0.03, C.wood, 0.004, {}, O, WUV);
  for (const s of [-1, 1]) screw(met, [s * 0.0152, GP[1] + 0.012, GP[2]], [s, 0, 0], 0.004, '#8a8a80');
  met.rbox(0, -0.026, 0.034, 0.03, 0.022, 0.052, 0.005, '#7e807a', {}, 2);
  triggerGroup(met, T, '#5a5a54', true, 0.028);
  // Sights.
  chip(met, 0, 0.026, -0.288, 0.004, 0.012, 0.012, C.steel);
  for (const x of [-0.006, 0.006]) chip(met, x, 0.028, 0.058, 0.004, 0.012, 0.01, C.steel);
  return finish(g, k, [0, 0, -0.32]);
}

export function harpoonGun(): ViewModel {
  const { g, k } = start();
  const met = k.on('metal'),
    pnt = k.on('paint'),
    pla = k.on('plastic'),
    rub = k.on('rubber');
  const GP: V3 = [0, -0.088, 0.075];
  const T = rightGrip(g, GP, 0.22);
  leftCradle(g, [0, 0, -0.33], 0.019);
  // Aluminium barrel with the spear track on top.
  zrod(pnt, 0, 0, 0.1, -0.5, 0.0175, 0.0175, '#2b4a52', 16);
  slab(pnt, [[-0.5, 0.012], [0.08, 0.012], [0.08, 0.021], [-0.5, 0.021]], 0, 0.01, '#22383e', 0.002);
  // Muzzle head with band holes.
  slab(pla, roundPoly([[-0.565, -0.02], [-0.5, -0.022], [-0.49, 0.01], [-0.5, 0.028], [-0.56, 0.03]], 0.008), 0, 0.064, '#1e2224', 0.006);
  for (const s of [-1, 1]) ring(rub, [s * 0.034, 0.008, -0.53], [1, 0, 0], 0.009, 0.0035, '#121212', 14);
  // Handle block and grip.
  slab(pla, roundPoly([[0.02, -0.016], [0.13, -0.016], [0.13, 0.016], [0.02, 0.018]], 0.008), 0, 0.044, '#24292b', 0.006);
  slab(pla, gripOutline(GP, 0.22, 0.12, 0.042), 0, 0.034, '#1d2123', 0.005);
  // Yellow buttstock with a rubber pad.
  slab(pla, roundPoly([[0.12, -0.02], [0.3, -0.04], [0.3, 0.012], [0.12, 0.018]], 0.012), 0, 0.05, C.yellow, 0.01);
  slab(rub, roundPoly([[0.296, -0.042], [0.318, -0.044], [0.318, 0.016], [0.296, 0.014]], 0.008), 0, 0.054, C.rubber, 0.008);
  triggerGroup(met, T, C.dark, true, 0.03);
  // Line reel under the barrel with a crank.
  const R: V3 = [0, -0.052, -0.12];
  met.rbox(0, -0.028, -0.12, 0.012, 0.03, 0.03, 0.003, C.gun, {}, 1);
  pla.tube(R[0], R[1], R[2], 0.034, 0.034, 0.004, '#22282a', { rot: [0, 0, PI / 2] }, 18);
  k.on('cloth').tube(R[0] - 0.012, R[1], R[2], 0.027, 0.027, 0.02, '#e0bd3a', { rot: [0, 0, PI / 2] }, 18);
  pla.tube(R[0] - 0.024, R[1], R[2], 0.034, 0.034, 0.004, '#22282a', { rot: [0, 0, PI / 2] }, 18);
  rod(met, [0.004, R[1], R[2]], [0.022, R[1], R[2]], 0.004, 0.004, C.steel, 8);
  rod(met, [0.022, R[1], R[2]], [0.022, R[1] - 0.026, R[2] + 0.006], 0.003, 0.003, C.steel, 8);
  limb(pla, [0.03, R[1] - 0.026, R[2] + 0.006], [0.042, R[1] - 0.026, R[2] + 0.006], 0.005, C.red, 8);
  // The spear (hidden while empty), its bands and the line.
  const spear = new THREE.Group();
  const sk = new Kit();
  const sm = sk.on('metal'),
    sr = sk.on('rubber');
  zrod(sm, 0, 0.026, 0.07, -0.6, 0.0042, 0.0042, '#c6cacc', 12);
  zrod(sm, 0, 0.026, -0.6, -0.69, 0.0058, 0.0004, '#d8dcde', 12);
  slab(sm, [[-0.655, 0.026], [-0.62, 0.026], [-0.63, 0.036]], 0, 0.003, '#c0c4c6', 0.001);
  for (const s of [-1, 1]) sweep(sr, [[s * 0.034, 0.008, -0.53], [s * 0.03, 0.02, -0.42], [s * 0.016, 0.03, -0.3], [s * 0.004, 0.034, -0.245]], 0.0058, '#3a2420', 8, 6);
  sk.on('metal').torus(0, 0.03, -0.245, 0.006, 0.0022, '#9a9a94', { rot: [PI / 2, 0, 0] }, 12);
  sweep(sk.on('cloth'), [[-0.014, R[1] + 0.02, R[2]], [-0.008, 0.005, -0.2], [0, 0.024, 0.06]], 0.0012, '#e0bd3a', 4, 6);
  sk.build(spear);
  g.add(spear);
  return finish(g, k, [0, 0, -0.66], { spear });
}

export function rivetPistol(): ViewModel {
  const { g, k } = start();
  const met = k.on('metal'),
    pla = k.on('plastic'),
    rub = k.on('rubber');
  const GP: V3 = [0, -0.09, 0.03];
  const T = rightGrip(g, GP, 0.2);
  // Cordless tool body.
  slab(pla, roundPoly([[-0.2, -0.022], [-0.2, 0.02], [-0.12, 0.036, 0.03], [0.05, 0.036, 0.02], [0.075, 0.018], [0.075, -0.028], [0.02, -0.032], [-0.08, -0.03]], 0.01), 0, 0.058, C.yellow, 0.009);
  for (const s of [-1, 1]) {
    slab(rub, roundPoly([[-0.17, -0.012], [-0.1, -0.016], [-0.08, 0.012], [-0.17, 0.014]], 0.006), s * 0.028, 0.006, '#1a1a1a', 0.002);
    for (let i = 0; i < 4; i++) chip(rub, s * 0.029, 0.004, 0.022 + i * 0.012, 0.004, 0.032, 0.005, '#0e0e0e');
  }
  // Nose and mandrel.
  zrod(met, 0, 0, -0.2, -0.262, 0.015, 0.011, '#55595c', 16);
  zrod(met, 0, 0, -0.262, -0.305, 0.0065, 0.0045, C.brass, 16);
  zrod(met, 0, 0, -0.305, -0.312, 0.0016, 0.0016, C.steel, 8);
  ring(met, [0, 0, -0.226], [0, 0, 1], 0.0142, 0.0018, '#3a3d40', 16);
  // Grip and battery.
  slab(rub, gripOutline(GP, 0.2, 0.12, 0.042), 0, 0.036, '#1d1d1d', 0.006);
  pla.rbox(0, -0.168, 0.05, 0.066, 0.046, 0.11, 0.009, '#2c2e30', {}, 2);
  pla.rbox(0, -0.147, 0.05, 0.06, 0.006, 0.1, 0.002, C.yellow, {}, 1);
  for (let i = 0; i < 3; i++) k.lit('#7aff6a').sphere(0.0335, -0.168, 0.025 + i * 0.01, 0.0022, '#fff', {}, 6);
  pla.rbox(0, -0.142, 0.1, 0.03, 0.008, 0.012, 0.003, C.red, {}, 1);
  triggerGroup(pla, T, '#202020', false);
  // Work light under the nose.
  pla.rbox(0, -0.03, -0.16, 0.02, 0.012, 0.02, 0.004, '#202020', {}, 1);
  chip(k.lit('#fff2d0'), 0, -0.0365, -0.16, 0.012, 0.002, 0.012, '#fff');
  return finish(g, k, [0, 0, -0.31]);
}

export function plasmaPistol(): ViewModel {
  const { g, k } = start();
  const met = k.on('metal'),
    pla = k.on('plastic'),
    rub = k.on('rubber');
  const GP: V3 = [0, -0.09, 0.04];
  const T = rightGrip(g, GP, 0.28);
  // Shell: two halves with a seam, flared at the back.
  slab(pla, roundPoly([[-0.13, -0.026], [-0.13, 0.024], [-0.05, 0.04, 0.03], [0.06, 0.036, 0.02], [0.08, 0.012], [0.07, -0.03], [0.0, -0.034]], 0.01), 0, 0.056, C.white, 0.012);
  pla.rbox(0, 0.008, -0.03, 0.0575, 0.003, 0.15, 0.0012, '#8c969a', {}, 1);
  slab(rub, gripOutline(GP, 0.28, 0.12, 0.04), 0, 0.036, '#2c3236', 0.007);
  triggerGroup(pla, T, '#3a4246', true, 0.03);
  // Exposed accelerator: copper coils around a glowing core between two rails.
  k.lit('#7fffd0').tube(0, 0, -0.195, 0.006, 0.006, 0.13, '#fff', { rot: [PI / 2, 0, 0] }, 12);
  zrod(k.on('glass'), 0, 0, -0.13, -0.258, 0.011, 0.011, '#9fe8e0', 18);
  for (let i = 0; i < 4; i++) met.torus(0, 0, -0.15 - i * 0.03, 0.0145, 0.0034, C.copper, {}, 18);
  for (const y of [-0.019, 0.019]) slab(met, [[-0.26, y - 0.004], [-0.12, y - 0.004], [-0.12, y + 0.004], [-0.26, y + 0.004]], 0, 0.016, '#9aa4a8', 0.002);
  zrod(met, 0, 0, -0.255, -0.27, 0.017, 0.015, '#5e686c', 16);
  bore(pla, 0, 0, -0.27, 0.009);
  // Side cell with charge window, heat fins on top.
  zrod(met, 0.034, -0.006, 0.01, -0.07, 0.011, 0.011, '#6e787c', 16);
  chip(k.lit('#7fffd0'), 0.0446, -0.006, -0.03, 0.002, 0.008, 0.05, '#fff');
  for (let i = 0; i < 5; i++) chip(met, 0, 0.043, -0.02 + i * 0.014, 0.034, 0.008, 0.004, '#9aa4a8');
  return finish(g, k, [0, 0, -0.27]);
}

export function huntingRifle(): ViewModel {
  const { g, k } = start();
  const met = k.on('metal'),
    pnt = k.on('paint'),
    wood = k.on('wood'),
    rub = k.on('rubber');
  const GP: V3 = [0, -0.078, 0.05];
  const T = rightGrip(g, GP, 0.4);
  leftCradle(g, [0, -0.018, -0.3], 0.021);
  // Barrel and receiver.
  zrod(pnt, 0, 0, -0.12, -0.6, 0.0125, 0.0095, C.blued, 16);
  bore(pnt, 0, 0, -0.6, 0.006);
  zrod(pnt, 0, 0, 0.06, -0.13, 0.017, 0.017, C.blued, 16);
  alathe(pnt, [[0.017, 0], [0.016, 0.008], [0.009, 0.014], [0, 0.015]], [0, 0, 0.06], [0, 0, 1], C.blued, 16);
  chip(pnt, 0.0155, 0.004, -0.03, 0.004, 0.014, 0.05, '#0c0d0e');
  // Bolt handle with a round knob.
  rod(met, [0.012, 0.004, 0.035], [0.042, -0.012, 0.048], 0.0035, 0.0032, '#6d7276', 8);
  met.sphere(0.046, -0.015, 0.05, 0.008, '#6d7276', {}, 12);
  // Walnut stock: fore-end and butt with a pistol grip.
  slab(wood, roundPoly([[-0.44, -0.008], [-0.13, -0.006], [-0.13, -0.036], [-0.2, -0.04], [-0.43, -0.03]], 0.008), 0, 0.034, C.wood, 0.007, {}, O, WUV);
  slab(
    wood,
    roundPoly(
      [
        [-0.135, -0.006],
        [0.07, -0.008],
        [0.13, 0.008, 0.02],
        [0.3, 0.006],
        [0.305, -0.11],
        [0.17, -0.072, 0.04],
        [0.095, -0.066, 0.02],
        [0.085, -0.142, 0.01],
        [0.05, -0.148, 0.01],
        [0.025, -0.04, 0.012],
        [-0.135, -0.04],
      ],
      0.008,
    ),
    0,
    0.04,
    C.wood,
    0.008,
    {},
    O,
    WUV,
  );
  slab(rub, roundPoly([[0.3, 0.008], [0.318, 0.008], [0.322, -0.114], [0.304, -0.114]], 0.006), 0, 0.044, '#1a1512', 0.006);
  wood.rbox(0, -0.15, 0.067, 0.03, 0.008, 0.04, 0.003, C.woodD, {}, 1);
  triggerGroup(met, T, '#2a2c2e', true, 0.04);
  ring(met, [0, -0.032, -0.4], [1, 0, 0], 0.006, 0.0015, '#8a8a80', 10);
  // Iron sights.
  chip(met, 0, 0.016, -0.585, 0.004, 0.012, 0.01, C.blued);
  chip(met, 0, 0.017, -0.18, 0.016, 0.01, 0.006, C.blued);
  // Scope with lens glint (removable: a reflex mod replaces it).
  const scope = new THREE.Group();
  const sk = new Kit();
  const sp = sk.on('paint');
  const sy = 0.052;
  zrod(sp, 0, sy, 0.06, -0.15, 0.0125, 0.0125, '#16181a', 18);
  alathe(sp, [[0.0125, 0], [0.02, 0.04], [0.0205, 0.065], [0.018, 0.068]], [0, sy, -0.15], [0, 0, -1], '#16181a', 18);
  alathe(sp, [[0.0125, 0], [0.0165, 0.03], [0.0175, 0.055], [0.015, 0.058]], [0, sy, 0.055], [0, 0, 1], '#16181a', 18);
  sp.tube(0, sy + 0.017, -0.04, 0.009, 0.009, 0.012, '#202326', {}, 16);
  sp.tube(0.017, sy, -0.04, 0.008, 0.008, 0.012, '#202326', { rot: [0, 0, PI / 2] }, 16);
  for (const z of [0.02, -0.11]) {
    sp.torus(0, sy, z, 0.0138, 0.0026, '#2e3134', {}, 16);
    sp.rbox(0, (sy + 0.012) / 2, z, 0.014, sy - 0.022, 0.012, 0.003, '#2e3134', {}, 1);
  }
  zrod(sk.lit('#1f6a80'), 0, sy, 0.115, 0.1135, 0.013, 0.013, '#fff', 16);
  zrod(sk.lit('#5fd0ff'), 0, sy, -0.218, -0.2195, 0.017, 0.017, '#fff', 16);
  sk.build(scope);
  g.add(scope);
  return finish(g, k, [0, 0, -0.6], { scope });
}

export function shotgun(): ViewModel {
  const { g, k } = start();
  const met = k.on('metal'),
    pnt = k.on('paint'),
    wood = k.on('wood'),
    rub = k.on('rubber');
  const GP: V3 = [0, -0.092, 0.07];
  const T = rightGrip(g, GP, 0.3);
  leftCradle(g, [0, -0.026, -0.26], 0.021);
  // Barrel with a vent rib, magazine tube under it.
  zrod(pnt, 0, 0.002, -0.06, -0.53, 0.0122, 0.0122, C.blued, 16);
  bore(pnt, 0, 0.002, -0.53, 0.009);
  slab(pnt, [[-0.52, 0.012], [-0.07, 0.012], [-0.07, 0.019], [-0.52, 0.019]], 0, 0.008, '#22262a', 0.0015);
  met.sphere(0, 0.022, -0.515, 0.0028, C.brass, {}, 8);
  zrod(pnt, 0, -0.026, -0.06, -0.47, 0.0108, 0.0108, C.blued, 18);
  alathe(pnt, [[0.012, 0], [0.012, 0.012], [0.009, 0.018], [0, 0.02]], [0, -0.026, -0.47], [0, 0, -1], '#30353a', 18);
  slab(pnt, roundPoly([[-0.462, -0.04], [-0.44, -0.04], [-0.44, 0.012], [-0.462, 0.012]], 0.006), 0, 0.03, '#30353a', 0.004);
  // Ribbed pump around the magazine tube, action bars to the receiver.
  {
    const pts: [number, number][] = [[0.012, 0]];
    for (let i = 0; i <= 18; i++) pts.push([i % 2 ? 0.0215 : 0.0235, 0.004 + (i / 18) * 0.17]);
    pts.push([0.012, 0.178]);
    alathe(wood, pts, [0, -0.028, -0.16], [0, 0, -1], C.wood, 18, { scale: [1.15, 1, 1] });
  }
  for (const s of [-1, 1]) zrod(met, s * 0.012, -0.022, -0.16, -0.06, 0.0022, 0.0022, '#6a6e70', 6);
  // Receiver with ejection port.
  slab(pnt, roundPoly([[-0.065, -0.04], [-0.065, 0.018], [0.06, 0.018], [0.08, 0.0], [0.08, -0.04]], 0.006), 0, 0.038, '#2c3034', 0.004);
  chip(pnt, 0.0186, 0.002, -0.0, 0.003, 0.018, 0.05, '#0b0c0d');
  // Grip and stock.
  slab(wood, gripOutline(GP, 0.3, 0.12, 0.042), 0, 0.032, C.wood, 0.006, {}, O, WUV);
  slab(wood, roundPoly([[0.075, 0.012], [0.3, 0.0], [0.3, -0.108], [0.18, -0.085, 0.03], [0.095, -0.05], [0.075, -0.04]], 0.01), 0, 0.042, C.wood, 0.008, {}, O, WUV);
  slab(rub, roundPoly([[0.298, 0.002], [0.318, 0.002], [0.318, -0.11], [0.298, -0.11]], 0.006), 0, 0.046, '#141210', 0.006);
  triggerGroup(met, T, '#25282a', true, 0.03);
  for (let i = 0; i < 4; i++) k.on('paint').tube(-0.0225, -0.05, 0.12 + i * 0.022, 0.006, 0.006, 0.024, i % 2 ? '#9a2a20' : '#8a2a20', { rot: [0, 0, PI / 2] }, 10);
  rub.rbox(-0.012, -0.05, 0.152, 0.012, 0.026, 0.1, 0.004, '#1c1c1a', {}, 1);
  return finish(g, k, [0, 0, -0.53]);
}

export function smg(): ViewModel {
  const { g, k } = start();
  const met = k.on('metal'),
    pnt = k.on('paint'),
    rub = k.on('rubber');
  const GP: V3 = [0, -0.088, 0.05];
  const T = rightGrip(g, GP, 0.22);
  leftCradle(g, [0, -0.002, -0.215], 0.018);
  // Stamped receiver and perforated barrel shroud.
  slab(pnt, roundPoly([[-0.17, -0.032], [-0.17, 0.026], [0.07, 0.026], [0.085, 0.01], [0.085, -0.032]], 0.006), 0, 0.046, '#2b2e31', 0.004);
  zrod(pnt, 0, -0.002, -0.17, -0.3, 0.0175, 0.0175, '#26292c', 16);
  for (let i = 0; i < 5; i++)
    for (const a of [-0.6, 0.3, 1.2]) {
      const z = -0.185 - i * 0.022;
      const p: V3 = [Math.sin(a) * 0.0176, -0.002 + Math.cos(a) * 0.0176, z];
      rod(pnt, p, addv(p, [Math.sin(a), Math.cos(a), 0], 0.0006), 0.0042, 0.0042, '#070707', 8);
    }
  zrod(met, 0, -0.002, -0.3, -0.355, 0.0085, 0.0085, C.blued, 16);
  bore(met, 0, -0.002, -0.355, 0.005);
  // Sight hood and aperture.
  met.torus(0, 0.024, -0.29, 0.007, 0.0018, '#2b2e31', { rot: [0, 0, 0] }, 12, PI);
  chip(met, 0, 0.02, -0.29, 0.002, 0.01, 0.003, '#2b2e31');
  met.torus(0, 0.038, 0.055, 0.005, 0.0018, '#2b2e31', {}, 12);
  chip(met, 0, 0.03, 0.055, 0.006, 0.012, 0.004, '#2b2e31');
  // Curved magazine in front of the grip.
  slab(met, roundPoly([[-0.092, -0.03], [-0.048, -0.03], [-0.044, -0.1], [-0.03, -0.17], [-0.064, -0.178], [-0.078, -0.105]], 0.006), 0, 0.026, '#1d1f21', 0.004);
  slab(met, roundPoly([[-0.098, -0.03], [-0.042, -0.03], [-0.042, -0.046], [-0.098, -0.046]], 0.003), 0, 0.034, '#2b2e31', 0.003);
  slab(rub, gripOutline(GP, 0.22, 0.115, 0.04), 0, 0.034, '#1c1c1c', 0.006);
  triggerGroup(met, T, '#2b2e31', true, 0.032);
  // Cocking knob on the left, folding wire stock.
  rod(met, [-0.023, 0.012, -0.04], [-0.036, 0.012, -0.04], 0.0035, 0.0035, C.steel, 8);
  met.sphere(-0.038, 0.012, -0.04, 0.006, '#2a2a2a', {}, 10);
  for (const s of [-1, 1]) sweep(met, [[s * 0.016, 0.004, 0.07], [s * 0.017, -0.004, 0.16], [s * 0.017, -0.02, 0.27]], 0.0035, '#3a3d40', 8, 8);
  rod(met, [-0.017, -0.02, 0.27], [0.017, -0.02, 0.27], 0.0038, 0.0038, '#3a3d40', 8);
  rub.rbox(0, -0.035, 0.275, 0.044, 0.05, 0.014, 0.006, '#1a1a1a', {}, 2);
  return finish(g, k, [0, -0.002, -0.36]);
}

export function battleRifle(): ViewModel {
  const { g, k } = start();
  const met = k.on('metal'),
    pnt = k.on('paint'),
    rub = k.on('rubber');
  const GP: V3 = [0, -0.092, 0.05];
  const T = rightGrip(g, GP, 0.28);
  leftCradle(g, [0, -0.008, -0.34], 0.024);
  // Receiver and handguard.
  slab(pnt, roundPoly([[-0.25, -0.036], [-0.25, 0.026], [0.06, 0.03], [0.08, 0.012], [0.08, -0.036], [0.0, -0.04]], 0.006), 0, 0.05, C.olive, 0.005);
  pnt.rbox(0, -0.006, -0.36, 0.05, 0.05, 0.22, 0.016, C.oliveD, {}, 2);
  for (const s of [-1, 1]) for (let i = 0; i < 5; i++) chip(pnt, s * 0.0245, -0.002, -0.29 - i * 0.034, 0.003, 0.02, 0.018, '#0d0e0b');
  // Barrel, front sight, slotted flash hider.
  zrod(met, 0, 0.004, -0.47, -0.52, 0.0095, 0.0095, C.blued, 16);
  zrod(met, 0, 0.004, -0.52, -0.56, 0.0122, 0.0122, '#222528', 18);
  for (let i = 0; i < 4; i++) {
    const a = (i / 4) * PI * 2 + PI / 4;
    chip(met, Math.cos(a) * 0.0118, 0.004 + Math.sin(a) * 0.0118, -0.548, 0.003, 0.003, 0.02, '#050505');
  }
  bore(met, 0, 0.004, -0.56, 0.007);
  slab(pnt, roundPoly([[-0.49, 0.0], [-0.462, 0.0], [-0.47, 0.052], [-0.476, 0.052]], 0.003), 0, 0.012, '#24271f', 0.002);
  // Carry handle with rear sight drum.
  slab(pnt, roundPoly([[-0.17, 0.026], [-0.15, 0.068], [0.03, 0.068], [0.05, 0.026], [0.025, 0.026], [0.005, 0.052], [-0.13, 0.052], [-0.145, 0.026]], 0.006), 0, 0.016, C.oliveD, 0.003);
  met.tube(0, 0.076, 0.02, 0.008, 0.008, 0.016, '#1d1f1a', { rot: [0, 0, PI / 2] }, 14);
  // Magazine and grip.
  slab(met, roundPoly([[-0.13, -0.036], [-0.075, -0.036], [-0.068, -0.11], [-0.05, -0.175], [-0.09, -0.182], [-0.112, -0.115]], 0.006), 0, 0.03, '#25281f', 0.004);
  for (let i = 0; i < 4; i++) chip(met, 0, -0.07 - i * 0.026, -0.108 + i * 0.008, 0.031, 0.004, 0.044, '#1b1d17', { rot: [-0.18, 0, 0] });
  slab(rub, gripOutline(GP, 0.28, 0.115, 0.042), 0, 0.034, '#22241e', 0.006);
  triggerGroup(met, T, '#1d1f1a', true, 0.03);
  rod(met, [0.025, 0.018, -0.08], [0.04, 0.02, -0.08], 0.004, 0.0045, '#1d1f1a', 8);
  // Fixed stock with a cheek riser and rubber pad.
  slab(pnt, roundPoly([[0.075, 0.02], [0.17, 0.03, 0.02], [0.3, 0.03], [0.3, -0.1], [0.17, -0.07, 0.03], [0.075, -0.034]], 0.01), 0, 0.044, C.olive, 0.008);
  slab(rub, roundPoly([[0.298, 0.032], [0.318, 0.032], [0.318, -0.102], [0.298, -0.102]], 0.006), 0, 0.048, '#161714', 0.006);
  ring(met, [0, -0.06, 0.2], [1, 0, 0], 0.007, 0.0016, '#4a4a44', 10);
  return finish(g, k, [0, 0.004, -0.56]);
}

export function nailGun(): ViewModel {
  const { g, k } = start();
  const met = k.on('metal'),
    pnt = k.on('paint'),
    rub = k.on('rubber');
  const GP: V3 = [0, -0.1, 0.035];
  const T = rightGrip(g, GP, 0.12);
  // Cylinder head and body.
  slab(pnt, roundPoly([[-0.2, -0.04], [-0.2, 0.0], [-0.12, 0.048, 0.04], [0.05, 0.048, 0.02], [0.07, 0.01], [0.07, -0.04]], 0.01), 0, 0.07, '#b23a2b', 0.01);
  pnt.rbox(0, 0.05, 0.0, 0.05, 0.014, 0.06, 0.006, '#2a2a2a', {}, 2);
  rub.rbox(0, 0.06, 0.04, 0.036, 0.008, 0.024, 0.003, '#1a1a1a', {}, 1);
  for (const s of [-1, 1]) for (let i = 0; i < 3; i++) screw(met, [s * 0.035, 0.02, -0.1 + i * 0.06], [s, 0, 0], 0.0035, '#3a3a3a');
  // Nose with the contact trip.
  slab(met, roundPoly([[-0.27, -0.05], [-0.2, -0.05], [-0.2, 0.0], [-0.26, -0.01]], 0.006), 0, 0.034, '#4a4d50', 0.004);
  for (const s of [-1, 1]) zrod(met, s * 0.008, -0.03, -0.26, -0.288, 0.0026, 0.0026, '#9a9e9e', 8);
  rod(met, [-0.008, -0.03, -0.288], [0.008, -0.03, -0.288], 0.0026, 0.0026, '#9a9e9e', 8);
  // Stick magazine with a row of nail heads.
  slab(met, roundPoly([[-0.24, -0.05], [-0.22, -0.05], [0.02, -0.13], [0.02, -0.15], [-0.01, -0.15]], 0.004), 0, 0.024, '#5a5e60', 0.003);
  for (let i = 0; i < 12; i++) {
    const t = i / 11;
    met.tube(0, -0.064 - t * 0.075, -0.205 + t * 0.215, 0.0042, 0.0042, 0.003, '#b0b4b0', { rot: [0, 0, PI / 2] }, 8);
  }
  slab(rub, gripOutline(GP, 0.12, 0.12, 0.044), 0, 0.036, '#1a1a1a', 0.006);
  triggerGroup(met, T, '#2a2a2a', false);
  // Air fitting and coiled hose going out of view.
  zrod(met, 0, -0.158, 0.05, 0.075, 0.007, 0.007, C.brass, 6);
  zrod(met, 0, -0.158, 0.075, 0.09, 0.0085, 0.0085, C.brass, 12);
  sweep(k.on('plastic'), helix([0, -0.17, 0.11], [0.3, -0.5, 1], 0.03, 0.4, 3.5, 12).map((p, i) => (i === 0 ? ([0, -0.158, 0.09] as V3) : p)), 0.0055, '#c8b020', 8, 1);
  return finish(g, k, [0, -0.03, -0.29]);
}

export function laserRifle(): ViewModel {
  const { g, k } = start();
  const met = k.on('metal'),
    pnt = k.on('paint'),
    rub = k.on('rubber');
  const GP: V3 = [0, -0.09, 0.05];
  const T = rightGrip(g, GP, 0.25);
  leftCradle(g, [0, -0.012, -0.3], 0.022);
  // Body shell.
  slab(pnt, roundPoly([[-0.38, -0.034], [-0.38, 0.02], [-0.3, 0.032], [0.05, 0.032, 0.02], [0.08, 0.01], [0.08, -0.034], [0.0, -0.04]], 0.008), 0, 0.054, '#5a3529', 0.008);
  pnt.rbox(0, -0.002, -0.12, 0.0555, 0.004, 0.3, 0.0015, '#2a1c16', {}, 1);
  // Condenser: glass tube with a glowing filament, brass end caps.
  zrod(k.on('glass'), 0, 0.048, 0.02, -0.3, 0.012, 0.012, '#ffb0a0', 18);
  k.lit('#ff5040').tube(0, 0.048, -0.14, 0.0035, 0.0035, 0.31, '#fff', { rot: [PI / 2, 0, 0] }, 8);
  for (const z of [0.02, -0.3]) zrod(met, 0, 0.048, z + 0.008, z - 0.008, 0.0145, 0.0145, C.brass, 18);
  for (const z of [-0.02, -0.26]) met.rbox(0, 0.038, z, 0.01, 0.012, 0.012, 0.003, C.brass, {}, 1);
  // Focusing barrel with cooling fins and an emitter lens.
  zrod(met, 0, 0.002, -0.38, -0.5, 0.0145, 0.0125, '#3a3d40', 16);
  for (let i = 0; i < 7; i++) met.tube(0, 0.002, -0.39 - i * 0.015, 0.024, 0.024, 0.004, '#8c9094', { rot: [PI / 2, 0, 0] }, 16);
  zrod(met, 0, 0.002, -0.5, -0.53, 0.019, 0.016, C.brass, 16);
  zrod(k.lit('#ff6a50'), 0, 0.002, -0.5305, -0.532, 0.01, 0.01, '#fff', 16);
  // Capacitors and cables.
  for (const y of [-0.012, 0.012]) {
    zrod(met, 0.032, y, -0.1, -0.24, 0.0095, 0.0095, '#7a6a52', 16);
    met.torus(0.032, y, -0.17, 0.0098, 0.0018, C.copper, {}, 14);
  }
  sweep(rub, [[0.032, 0.0, -0.24], [0.03, 0.02, -0.31], [0.016, 0.03, -0.37], [0.0, 0.018, -0.4]], 0.004, '#1a1a1a', 8, 6);
  slab(rub, gripOutline(GP, 0.25, 0.115, 0.042), 0, 0.034, '#1e1e1e', 0.006);
  triggerGroup(met, T, '#2a2a2a', true, 0.03);
  // Skeleton stock.
  for (const y of [0.016, -0.07]) zrod(met, 0, y, 0.08, 0.28, 0.006, 0.006, '#3a3d40', 10);
  rod(met, [0, 0.016, 0.18], [0, -0.07, 0.24], 0.005, 0.005, '#3a3d40', 8);
  rub.rbox(0, -0.027, 0.29, 0.04, 0.12, 0.022, 0.008, '#1a1a1a', {}, 2);
  return finish(g, k, [0, 0.002, -0.53]);
}

export function arcCannon(): ViewModel {
  const { g, k } = start();
  const met = k.on('metal'),
    pnt = k.on('paint'),
    pla = k.on('plastic'),
    rub = k.on('rubber');
  const GP: V3 = [0, -0.125, 0.07];
  const T = rightGrip(g, GP, 0.2);
  leftPost(g, [0, -0.13, -0.17], 0.06);
  // Heavy body with a top handle.
  pnt.rbox(0, -0.02, -0.1, 0.11, 0.12, 0.34, 0.02, '#36383a', {}, 2);
  for (let i = 0; i < 6; i++) chip(pnt, -0.056, -0.02, -0.2 + i * 0.03, 0.004, 0.08, 0.012, '#1b1c1d');
  sweep(met, [[0, 0.04, 0.0], [0, 0.085, -0.03], [0, 0.088, -0.15], [0, 0.04, -0.2]], 0.008, '#25272a', 10, 8);
  // Yellow cell pack with charge lights.
  pla.rbox(0.07, 0.0, -0.06, 0.04, 0.1, 0.16, 0.01, C.yellow, {}, 2);
  for (let i = 0; i < 4; i++) chip(k.lit(i < 3 ? '#7ff0ff' : '#2a4a50'), 0.0905, 0.03 - i * 0.018, -0.02, 0.002, 0.01, 0.024, '#fff');
  // Emitter: ceramic insulators, copper coils, a glowing core and three prongs.
  zrod(met, 0, -0.01, -0.27, -0.43, 0.026, 0.026, '#4a3a2c', 16);
  for (let i = 0; i < 5; i++) {
    met.torus(0, -0.01, -0.29 - i * 0.032, 0.033, 0.0068, C.copper, {}, 14);
    if (i < 4) pla.tube(0, -0.01, -0.306 - i * 0.032, 0.03, 0.03, 0.01, '#e4e0d6', { rot: [PI / 2, 0, 0] }, 14);
  }
  k.lit('#7ff0ff').tube(0, -0.01, -0.445, 0.01, 0.006, 0.03, '#fff', { rot: [-PI / 2, 0, 0] }, 12);
  for (let i = 0; i < 3; i++) {
    const a = (i / 3) * PI * 2 + PI / 2;
    const p: V3 = [Math.cos(a) * 0.022, -0.01 + Math.sin(a) * 0.022, -0.43];
    rod(met, p, addv(p, [-Math.cos(a) * 0.01, -Math.sin(a) * 0.01, -0.04]), 0.004, 0.0025, C.copper, 8);
    k.lit('#bff8ff').sphere(p[0] - Math.cos(a) * 0.01, p[1] - Math.sin(a) * 0.01, -0.47, 0.004, '#fff', {}, 8);
  }
  sweep(rub, [[0.07, 0.04, -0.14], [0.05, 0.06, -0.24], [0.02, 0.03, -0.3]], 0.006, '#141414', 8, 6);
  // Grips.
  slab(rub, gripOutline(GP, 0.2, 0.11, 0.044), 0, 0.036, '#1c1c1c', 0.006);
  slab(rub, gripOutline([0, -0.13, -0.17], 0.06, 0.1, 0.038, 0.05), 0, 0.034, '#1c1c1c', 0.006);
  triggerGroup(met, T, '#2a2a2a', true, 0.03);
  return finish(g, k, [0, -0.01, -0.46]);
}

export function rocketLauncher(): ViewModel {
  const { g, k } = start();
  const met = k.on('metal'),
    pnt = k.on('paint'),
    rub = k.on('rubber');
  const Y = 0.07;
  const GP: V3 = [0, -0.04, 0.03];
  const T = rightGrip(g, GP, 0.15);
  leftPost(g, [0, -0.045, -0.26], 0.05);
  // Launch tube with bells at both ends.
  zrod(pnt, 0, Y, 0.24, -0.53, 0.062, 0.062, '#4a5137', 18, true);
  const bell: [number, number][] = [[0.055, -0.02], [0.056, 0], [0.068, 0.004], [0.074, 0.02], [0.075, 0.035], [0.07, 0.04], [0.06, 0.036], [0.056, 0.02]];
  alathe(pnt, bell, [0, Y, -0.53], [0, 0, -1], '#2a2d24', 18);
  alathe(pnt, bell, [0, Y, 0.24], [0, 0, 1], '#2a2d24', 18);
  zrod(pnt, 0, Y, -0.5, -0.53, 0.056, 0.056, '#14150f', 20, true);
  // Rear: a dark inner sleeve and the venturi plate, so the tube is not see-through.
  alathe(pnt, [[0.06, 0.06], [0.06, 0]], [0, Y, 0.2], [0, 0, 1], '#14150f', 16);
  alathe(pnt, [[0.03, 0], [0.058, 0.004], [0.058, 0.03]], [0, Y, 0.17], [0, 0, 1], '#1e2018', 16);
  zrod(met, 0, Y, 0.165, 0.175, 0.03, 0.03, '#0b0b09', 12);
  // Warhead waiting in the mouth.
  alathe(pnt, [[0.05, 0], [0.05, 0.02], [0.044, 0.04], [0.026, 0.058], [0.008, 0.066], [0, 0.067]], [0, Y, -0.49], [0, 0, -1], '#6b6a4e', 18);
  zrod(pnt, 0, Y, -0.43, -0.49, 0.054, 0.054, '#0b0b09', 18);
  // Straps, sight, grips, shoulder pad.
  for (const z of [-0.35, 0.1]) ring(k.on('cloth'), [0, Y, z], [0, 0, 1], 0.064, 0.004, '#2a2a22', 20, [1, 1, 4]);
  pnt.rbox(-0.08, Y + 0.035, -0.12, 0.034, 0.05, 0.09, 0.008, '#22241e', {}, 2);
  zrod(k.lit('#ff7040'), -0.08, Y + 0.04, -0.166, -0.1665, 0.009, 0.009, '#fff', 14);
  zrod(k.lit('#40201a'), -0.08, Y + 0.04, -0.074, -0.0735, 0.009, 0.009, '#fff', 14);
  rod(met, [-0.062, Y + 0.035, -0.12], [-0.045, Y + 0.03, -0.12], 0.008, 0.008, '#22241e', 10);
  slab(pnt, roundPoly([[-0.03, Y - 0.07], [0.07, Y - 0.07], [0.07, Y - 0.058], [-0.03, Y - 0.058]], 0.004), 0, 0.04, '#2a2d24', 0.004);
  slab(pnt, roundPoly([[-0.3, Y - 0.07], [-0.2, Y - 0.07], [-0.2, Y - 0.058], [-0.3, Y - 0.058]], 0.004), 0, 0.04, '#2a2d24', 0.004);
  slab(rub, gripOutline(GP, 0.15, 0.1, 0.042, 0.045), 0, 0.034, '#1c1c1a', 0.006);
  slab(rub, gripOutline([0, -0.045, -0.26], 0.05, 0.1, 0.04, 0.045), 0, 0.034, '#1c1c1a', 0.006);
  triggerGroup(met, T, '#2a2a28', true, 0.03);
  rub.rbox(0, Y - 0.074, 0.16, 0.05, 0.03, 0.13, 0.012, '#1a1a18', {}, 1);
  const vm = finish(g, k, [0, 0.04, -0.58]);
  vm.group.position.x = 0.05;
  return vm;
}

// ================================================================ melee

/**
 * A one-handed melee weapon held out to the right: built along +Y in the
 * weapon's own frame with the hand around the handle at the origin.
 */
function melee(build: (k: Kit, w: THREE.Group) => void, tilt = -1.0, roll = -0.3, handRot = 0.4): ViewModel {
  const g = new THREE.Group();
  const w = new THREE.Group();
  w.rotation.set(tilt, 0, roll);
  g.add(w);
  attachHand(w, 'pistol', 0.014, { pos: [0, 0, 0], rot: [0, handRot, 0], arm: [0.25, -0.35, 1] });
  const k = new Kit();
  build(k, w);
  k.build(w);
  const muzzle = new THREE.Object3D();
  muzzle.position.set(0, 0.2, -0.45);
  g.add(muzzle);
  flatten(w);
  return { group: g, muzzle, extra: { shaft: w } };
}

/** Blade outline in the weapon frame (z across the blade, y along it), thickness across X. */
export function blade(b: GeoBuilder, outline: P2[], thick: number, color: string, spine?: [number, number][]): void {
  slab(b, roundPoly(outline, 0.004), 0, thick, color, thick * 0.45);
  if (spine) slab(b, spine, 0, thick * 1.25, '#5a5e60', thick * 0.3);
}

export function knife(): ViewModel {
  return melee(
    (k) => {
      const met = k.on('metal'),
        rub = k.on('rubber');
      wrap(k.on('cloth'), [0, -0.062, 0], [0, 1, 0], 0.0145, 0.11, 16, '#2a2a26', 14, 0.0014);
      alathe(met, [[0, 0], [0.012, 0.002], [0.016, 0.01], [0.0145, 0.016]], [0, -0.078, 0], [0, 1, 0], '#4a4c4e', 16);
      rub.sphere(0, -0.062, 0, 0.0155, '#1c1c1a', { scale: [1, 0.5, 1] }, 12);
      slab(met, roundPoly([[-0.026, 0.05], [0.03, 0.05], [0.03, 0.06], [-0.026, 0.06]], 0.004), 0, 0.012, '#5a5c5e', 0.003);
      blade(met, [[-0.013, 0.058, 0], [0.016, 0.058, 0], [0.017, 0.15], [0.01, 0.2, 0.02], [-0.002, 0.236, 0.002], [-0.008, 0.205], [-0.013, 0.17, 0]], 0.0055, '#c4c9cc', [[-0.013, 0.07], [-0.009, 0.07], [-0.009, 0.16], [-0.013, 0.16]]);
    },
    -1.3,
    -0.3,
    0.3,
  );
}

export function machete(): ViewModel {
  return melee(
    (k) => {
      const met = k.on('metal'),
        wood = k.on('wood');
      slab(wood, roundPoly([[-0.018, -0.075], [0.016, -0.072], [0.016, 0.055], [-0.017, 0.055]], 0.01), 0, 0.026, C.wood, 0.007, {}, O, WUV);
      for (const y of [-0.04, 0.0, 0.035]) met.tube(0, y, 0, 0.0045, 0.0045, 0.028, C.brass, { rot: [0, 0, PI / 2] }, 10);
      met.torus(0, -0.064, 0, 0.006, 0.0018, '#8a8a80', { rot: [0, PI / 2, 0] }, 10);
      blade(met, [[-0.019, 0.052, 0], [0.024, 0.052, 0], [0.034, 0.2], [0.042, 0.37, 0.03], [0.03, 0.46, 0.04], [0.0, 0.47, 0.02], [-0.016, 0.42], [-0.019, 0.2]], 0.0045, '#a8aeb0');
      slab(met, [[-0.019, 0.05], [-0.014, 0.05], [-0.014, 0.42], [-0.019, 0.42]], 0, 0.0056, '#6a6e70', 0.0012);
    },
    -1.1,
  );
}

export function shockBaton(): ViewModel {
  const vm = melee(
    (k) => {
      const met = k.on('metal'),
        rub = k.on('rubber');
      wrap(rub, [0, -0.07, 0], [0, 1, 0], 0.0165, 0.14, 12, '#191919', 16, 0.0016);
      alathe(rub, [[0, 0], [0.016, 0.002], [0.019, 0.012], [0.0165, 0.02]], [0, -0.09, 0], [0, 1, 0], '#111', 16);
      met.torus(0, -0.1, 0, 0.012, 0.0028, '#5a5a56', { rot: [0, PI / 2, 0] }, 14);
      rod(met, [0, 0.068, 0], [0, 0.2, 0], 0.0135, 0.0135, '#3a3c3e', 18);
      rod(met, [0, 0.2, 0], [0, 0.33, 0], 0.011, 0.011, '#55585a', 18);
      rod(met, [0, 0.33, 0], [0, 0.43, 0], 0.0088, 0.0088, '#6e7274', 18);
      for (const y of [0.2, 0.33]) met.torus(0, y, 0, y < 0.3 ? 0.0135 : 0.011, 0.0018, '#25272a', { rot: [PI / 2, 0, 0] }, 16);
      alathe(rub, [[0.0095, 0], [0.012, 0.006], [0.012, 0.022], [0.006, 0.028], [0, 0.029]], [0, 0.43, 0], [0, 1, 0], '#202020', 16);
      for (const z of [-0.006, 0.006]) rod(met, [0, 0.452, z], [0, 0.47, z], 0.0022, 0.0018, C.copper, 6);
      k.lit('#7ff0ff', 0.9).sphere(0, 0.472, 0, 0.0085, '#fff', { scale: [0.7, 0.5, 1.2] }, 10);
      chip(k.lit('#7ff0ff'), 0.0168, 0.035, 0, 0.003, 0.008, 0.008, '#fff');
    },
    -1.05,
  );
  return vm;
}

export function boathook(): ViewModel {
  const g = new THREE.Group();
  const w = new THREE.Group();
  w.rotation.set(-1.15, 0, -0.35);
  g.add(w);
  attachHand(w, 'pistol', 0.017, { pos: [0, 0, 0], rot: [0, 0.5, 0], arm: [0.25, -0.35, 1] });
  attachHand(w, 'pistol', 0.017, { pos: [0, -0.34, 0], rot: [0, -0.6, 0], side: -1, arm: [-0.4, -0.45, 1] });
  const k = new Kit();
  const met = k.on('metal'),
    wood = k.on('wood');
  rod(wood, [0, -0.62, 0], [0, 0.86, 0], 0.017, 0.016, '#8a6a46', 16);
  wrap(k.on('cloth'), [0, -0.07, 0], [0, 1, 0], 0.0182, 0.14, 14, '#7a6a4a', 14, 0.0015);
  // Galvanised head: ferrule, spike and a curved hook.
  rod(met, [0, 0.83, 0], [0, 0.96, 0], 0.02, 0.018, C.galv, 16);
  for (let i = 0; i < 2; i++) screw(met, [0.02, 0.86 + i * 0.06, 0], [1, 0, 0], 0.004, '#7a7a72');
  rod(met, [0, 0.96, 0], [0, 1.1, 0], 0.012, 0.0015, C.galv, 12);
  met.torus(0.052, 0.95, 0, 0.05, 0.0085, C.galv, { rot: [0, 0, -PI / 2] }, 20, PI * 1.05);
  rod(met, [0.1, 0.95, 0], [0.098, 0.99, 0], 0.0085, 0.002, C.galv, 10);
  k.build(w);
  flatten(w);
  const muzzle = new THREE.Object3D();
  muzzle.position.set(0, 0.3, -0.7);
  g.add(muzzle);
  return { group: g, muzzle, extra: { shaft: w } };
}

/** A bare gloved fist with its forearm (x = ±0.17 like the unarmed pose). */
export function fistArm(side: 1 | -1, bare = false): THREE.Group {
  const grp = new THREE.Group();
  attachHand(grp, 'fist', 0.013, { pos: [side * 0.17, -0.12, -0.05], rot: [0, 0, side * PI / 2], side, arm: [side * 0.12, -0.25, 1], bare, device: side < 0 ? [-0.2, 1, 0] : undefined });
  return grp;
}

export function powerFist(): ViewModel {
  const g = new THREE.Group();
  const right = fistArm(1, true);
  const k = new Kit();
  const met = k.on('metal'),
    pnt = k.on('paint'),
    rub = k.on('rubber');
  const x = 0.17;
  // Armoured knuckle plate with a striker face.
  slab(pnt, roundPoly([[-0.105, -0.14], [-0.092, -0.086], [-0.02, -0.077], [0.03, -0.09], [0.03, -0.12], [-0.02, -0.15], [-0.085, -0.16]], 0.01), x, 0.1, '#5a5a52', 0.01);
  slab(met, roundPoly([[-0.12, -0.155], [-0.103, -0.155], [-0.103, -0.082], [-0.12, -0.082]], 0.006), x, 0.098, '#8a8c88', 0.006);
  for (let i = 0; i < 4; i++) screw(met, [x - 0.036 + i * 0.024, -0.0775, -0.05], [0, 1, 0], 0.004, '#b0b0a8');
  // Gauntlet around the forearm with twin pistons and a hydraulic hose.
  alathe(pnt, [[0.042, 0], [0.05, 0.01], [0.054, 0.08], [0.058, 0.2], [0.064, 0.3]], [x, -0.13, 0.03], [0.12, -0.25, 1], '#4a4440', 16);
  for (const s of [-1, 1]) {
    const a: V3 = [x + s * 0.028, -0.07, 0.17],
      c: V3 = [x + s * 0.028, -0.085, 0.0];
    rod(pnt, a, addv(a, [0, 0.008, -0.09]), 0.012, 0.012, '#2a2a28', 16);
    rod(met, addv(a, [0, 0.008, -0.09]), c, 0.0068, 0.0068, '#c8ccce', 14);
  }
  sweep(rub, [[x + 0.05, -0.1, 0.2], [x + 0.07, -0.08, 0.1], [x + 0.05, -0.1, -0.02]], 0.007, '#151515', 8, 6);
  chip(k.lit('#ffb840'), x + 0.058, -0.12, 0.12, 0.003, 0.02, 0.05, '#fff');
  k.build(right);
  flatten(right);
  const left = fistArm(-1);
  flatten(left);
  g.add(right, left);
  const muzzle = new THREE.Object3D();
  muzzle.position.set(0.17, -0.12, -0.3);
  g.add(muzzle);
  return { group: g, muzzle, extra: { r: right, l: left } };
}

/** Unarmed viewmodel (two gloved fists); same pivots as the power fist. */
export function fistsViewModel(): ViewModel {
  const g = new THREE.Group();
  const l = fistArm(-1),
    r = fistArm(1);
  flatten(l);
  flatten(r);
  g.add(l, r);
  const muzzle = new THREE.Object3D();
  muzzle.position.set(0, -0.1, -0.3);
  g.add(muzzle);
  return { group: g, muzzle, extra: { l, r } };
}

export const VIEWMODELS: Record<string, () => ViewModel> = {
  pipe_pistol: pipePistol,
  harpoon_gun: harpoonGun,
  boathook: boathook,
  rivet_pistol: rivetPistol,
  plasma_pistol: plasmaPistol,
  hunting_rifle: huntingRifle,
  shotgun,
  smg,
  battle_rifle: battleRifle,
  nail_gun: nailGun,
  laser_rifle: laserRifle,
  arc_cannon: arcCannon,
  rocket_launcher: rocketLauncher,
  knife,
  machete,
  power_fist: powerFist,
  shock_baton: shockBaton,
};

/** Muzzle flash: crossed additive quads around a hot core. */
export function muzzleFlash(): THREE.Group {
  const g = new THREE.Group();
  const mat = glow('#ffd28a', 0.9);
  mat.blending = THREE.AdditiveBlending;
  mat.side = THREE.DoubleSide;
  for (let i = 0; i < 3; i++) {
    const q = new THREE.Mesh(new THREE.PlaneGeometry(0.16, 0.16), mat);
    q.rotation.z = (i * Math.PI) / 3;
    g.add(q);
  }
  const side = new THREE.Mesh(new THREE.PlaneGeometry(0.06, 0.22), mat);
  side.rotation.x = Math.PI / 2;
  g.add(side);
  const side2 = new THREE.Mesh(new THREE.PlaneGeometry(0.06, 0.22), mat);
  side2.rotation.set(Math.PI / 2, Math.PI / 2, 0);
  g.add(side2);
  g.visible = false;
  return g;
}

/**
 * The kitbashed weapons (render/weapons) give every mod its own look; this
 * procedural fallback only knows a few generic shapes.
 */
const LEGACY_VISUAL: Record<string, string> = {
  calibratedReceiver: 'receiver',
  hardenedReceiver: 'receiver',
  autoReceiver: 'receiver',
  highPressure: 'receiver',
  overcharge: 'receiver',
  capacitor: 'receiver',
  portedBarrel: 'longBarrel',
  longShaft: 'longBarrel',
  focusBarrel: 'longBarrel',
  rifledTube: 'longBarrel',
  braceStock: 'stock',
  paddedStock: 'stock',
  fullStock: 'stock',
  recoilStock: 'stock',
  quickMag: 'bigMag',
  repeater: 'bigMag',
  choke: 'compensator',
  serrated: 'barbs',
  spikes: 'barbs',
  overchargeHead: 'shock',
};

/**
 * Visual attachments for installed mods (ids from ModDef.visual). Built
 * around the viewmodel's muzzle so they work for every gun model; barrel
 * extensions move the muzzle forward.
 */
export function attachMods(vm: ViewModel, visuals: string[]): void {
  const m = vm.muzzle.position;
  const z0 = m.z;
  const set = new Set(visuals.map((v) => LEGACY_VISUAL[v] ?? v));
  const k = new Kit();
  const met = k.on('metal'),
    pnt = k.on('paint');
  if (set.has('longBarrel')) {
    zrod(met, m.x, m.y, z0 + 0.004, z0 - 0.14, 0.0135, 0.012, '#6a6e70', 16);
    ring(met, [m.x, m.y, z0 - 0.01], [0, 0, 1], 0.0145, 0.002, '#4a4c4e', 16);
    m.z -= 0.14;
  }
  if (set.has('suppressor')) {
    alathe(pnt, [[0.012, 0], [0.026, 0.006], [0.029, 0.02], [0.029, 0.16], [0.026, 0.174], [0.008, 0.18]], [m.x, m.y, m.z + 0.002], [0, 0, -1], '#26282a', 18);
    for (let i = 0; i < 3; i++) pnt.torus(m.x, m.y, m.z - 0.05 - i * 0.04, 0.0292, 0.0016, '#1a1b1c', {}, 18);
    m.z -= 0.18;
  } else if (set.has('compensator')) {
    zrod(met, m.x, m.y, m.z + 0.002, m.z - 0.06, 0.017, 0.017, '#3a3a36', 18);
    for (let i = 0; i < 3; i++) chip(met, m.x, m.y + 0.016, m.z - 0.012 - i * 0.017, 0.012, 0.004, 0.006, '#0a0a0a');
    m.z -= 0.06;
  }
  const builtIn = vm.extra?.scope;
  if (set.has('scope')) {
    if (!builtIn) {
      const sy = m.y + 0.06,
        sz = z0 * 0.35;
      zrod(pnt, m.x, sy, sz + 0.1, sz - 0.08, 0.0125, 0.0125, '#1e2224', 18);
      alathe(pnt, [[0.0125, 0], [0.019, 0.03], [0.019, 0.05]], [m.x, sy, sz - 0.08], [0, 0, -1], '#1e2224', 18);
      for (const z of [sz + 0.06, sz - 0.05]) {
        pnt.torus(m.x, sy, z, 0.0138, 0.0026, '#2e3134', {}, 16);
        pnt.rbox(m.x, sy - 0.02, z, 0.012, 0.022, 0.012, 0.003, '#2e3134', {}, 1);
      }
      pnt.tube(m.x, sy + 0.017, sz, 0.008, 0.008, 0.012, '#2a2d30', {}, 14);
      zrod(k.lit('#5fd0ff', 0.8), m.x, sy, sz - 0.1305, sz - 0.132, 0.0175, 0.0175, '#fff', 16);
    }
  } else if (set.has('reflex')) {
    if (builtIn) builtIn.visible = false;
    const sz = z0 * 0.3,
      sy = m.y + 0.045;
    pnt.rbox(m.x, sy, sz, 0.034, 0.008, 0.05, 0.003, '#222', {}, 1);
    sweep(pnt, [[m.x - 0.02, sy, sz], [m.x - 0.018, sy + 0.032, sz], [m.x, sy + 0.042, sz], [m.x + 0.018, sy + 0.032, sz], [m.x + 0.02, sy, sz]], 0.003, '#222', 8, 6);
    chip(k.on('glass'), m.x, sy + 0.02, sz, 0.034, 0.03, 0.002, '#6ad0a0');
    k.lit('#ff4040').sphere(m.x, sy + 0.02, sz, 0.0018, '#fff', {}, 6);
  }
  if (set.has('bigMag')) {
    const c: V3 = [m.x, m.y - 0.09, z0 * 0.15];
    met.tube(c[0], c[1], c[2], 0.05, 0.05, 0.04, '#3a3c38', { rot: [0, 0, PI / 2] }, 20);
    for (const s of [-1, 1]) met.torus(c[0] + s * 0.02, c[1], c[2], 0.05, 0.0025, '#4e504a', { rot: [0, PI / 2, 0] }, 20);
    met.rbox(c[0], c[1] + 0.05, c[2], 0.024, 0.03, 0.03, 0.004, '#2a2c28', {}, 1);
  }
  if (set.has('stock')) {
    slab(k.on('wood'), roundPoly([[0.12, m.y - 0.01], [0.3, m.y - 0.012], [0.3, m.y - 0.11], [0.2, m.y - 0.09, 0.03], [0.12, m.y - 0.06]], 0.01), m.x, 0.044, C.wood, 0.008, {}, O, WUV);
    slab(k.on('rubber'), roundPoly([[0.298, m.y - 0.01], [0.318, m.y - 0.01], [0.318, m.y - 0.114], [0.298, m.y - 0.114]], 0.006), m.x, 0.048, '#151515', 0.006);
  }
  if (set.has('receiver')) {
    met.rbox(m.x, m.y + 0.002, z0 * 0.1, 0.062, 0.05, 0.08, 0.008, '#9a7a3a', {}, 2);
    for (const s of [-1, 1]) for (let i = 0; i < 2; i++) screw(met, [m.x + s * 0.031, m.y + 0.01, z0 * 0.1 - 0.02 + i * 0.04], [s, 0, 0], 0.0035, '#d0c090');
  }
  if (set.has('barbs'))
    for (const s of [-1, 1]) {
      const a: V3 = [m.x + s * 0.008, m.y, m.z + 0.04];
      rod(met, a, addv(a, [s * 0.022, 0, 0.03]), 0.004, 0.0008, '#d0d0c8', 8);
    }
  const meshes = k.build();
  meshes.traverse((o) => (o.castShadow = false));
  for (const c of [...meshes.children]) vm.group.add(c);
  if (set.has('shock')) {
    const ck = new Kit();
    ck.lit('#7ff0ff', 0.85).torus(m.x, m.y, m.z + 0.04, 0.022, 0.005, '#fff', {}, 16);
    ck.on('metal').torus(m.x, m.y, m.z + 0.048, 0.024, 0.003, C.copper, {}, 16);
    const coil = ck.build();
    coil.name = 'shockCoil';
    vm.group.add(coil);
  }
}
