/**
 * Loose loot: a small procedural model for every item id, so the drowned
 * city can be strewn with tin cans, typewriters, toasters and ammo boxes the
 * player picks up and scraps (Fallout-style clutter).
 *
 * Each model is built in its own local space (origin at the bottom centre,
 * resting on y = 0, front towards +Z, real size in metres) as one geometry
 * per surface class; the renderer maps each class to one shared material so
 * a chunk full of junk costs one draw call per class. Models are cached per
 * id and detail level. Unknown ids get a plausible fallback by category.
 */
import * as THREE from 'three';
import { RoundedBoxGeometry } from 'three/examples/jsm/geometries/RoundedBoxGeometry.js';
import { GeoBuilder } from '../GeoBuilder';
import { ITEM, WEAPON } from '../../data';
import { helix, rotTo, slab, roundPoly, type V3 } from './weapons';
import { aim, bladeGeo, toneGeometry } from './sculpt';

/** Surface classes; the lead maps each to one shared material (one draw call per class per chunk). */
export type ItemMat = 'metal' | 'plastic' | 'glass' | 'paper' | 'wood' | 'cloth' | 'rubber' | 'ceramic' | 'glow';
export const ITEM_MATS: readonly ItemMat[] = ['metal', 'plastic', 'glass', 'paper', 'wood', 'cloth', 'rubber', 'ceramic', 'glow'];

type C = THREE.ColorRepresentation;
type LP = [number, number] | [number, number, C];
const PI = Math.PI;

// ================================================================ build state & primitives

let P = new Map<ItemMat, GeoBuilder>();
function on(m: ItemMat): GeoBuilder {
  let b = P.get(m);
  if (!b) {
    b = new GeoBuilder();
    P.set(m, b);
  }
  return b;
}
/** Fine details (screw heads, pips, tiny labels) are skipped on Low. */
const hi = (): boolean => GeoBuilder.detail;
/** Segment count scaled for the quality level. */
const sg = (n: number, min = 3): number => GeoBuilder.seg(n, min);

const _m = new THREE.Matrix4(),
  _n = new THREE.Matrix3(),
  _v = new THREE.Vector3(),
  _q = new THREE.Quaternion(),
  _e = new THREE.Euler(),
  _c = new THREE.Color();

function counts(): Map<ItemMat, number> {
  const s = new Map<ItemMat, number>();
  for (const [k, b] of P) s.set(k, b.vertexCount);
  return s;
}
/** Run `fn`, then move everything it drew by rotation `rot` (about the origin) and offset `pos`. */
function xf(fn: () => void, pos: V3 = [0, 0, 0], rot: V3 = [0, 0, 0], scale: V3 = [1, 1, 1]): void {
  const start = counts();
  fn();
  _e.set(rot[0], rot[1], rot[2]);
  _m.compose(_v.set(pos[0], pos[1], pos[2]), _q.setFromEuler(_e), new THREE.Vector3(scale[0], scale[1], scale[2]));
  _n.getNormalMatrix(_m);
  for (const [k, b] of P) {
    for (let i = start.get(k) ?? 0; i < b.vertexCount; i++) {
      _v.set(b.pos[i * 3]!, b.pos[i * 3 + 1]!, b.pos[i * 3 + 2]!).applyMatrix4(_m);
      b.pos[i * 3] = _v.x;
      b.pos[i * 3 + 1] = _v.y;
      b.pos[i * 3 + 2] = _v.z;
      _v.set(b.nor[i * 3]!, b.nor[i * 3 + 1]!, b.nor[i * 3 + 2]!).applyMatrix3(_n).normalize();
      b.nor[i * 3] = _v.x;
      b.nor[i * 3 + 1] = _v.y;
      b.nor[i * 3 + 2] = _v.z;
    }
  }
}
/** Run `fn`, then recolour what it drew: `f` gets position, normal and the colour to modify. */
function paint(fn: () => void, f: (p: THREE.Vector3, n: THREE.Vector3, c: THREE.Color) => void): void {
  const start = counts();
  fn();
  const p = new THREE.Vector3(),
    n = new THREE.Vector3();
  for (const [k, b] of P)
    for (let i = start.get(k) ?? 0; i < b.vertexCount; i++) {
      p.set(b.pos[i * 3]!, b.pos[i * 3 + 1]!, b.pos[i * 3 + 2]!);
      n.set(b.nor[i * 3]!, b.nor[i * 3 + 1]!, b.nor[i * 3 + 2]!);
      _c.setRGB(b.col[i * 3]!, b.col[i * 3 + 1]!, b.col[i * 3 + 2]!);
      f(p, n, _c);
      b.col[i * 3] = _c.r;
      b.col[i * 3 + 1] = _c.g;
      b.col[i * 3 + 2] = _c.b;
    }
}
/** Cheap deterministic noise in −1..1. */
function nz(x: number, y: number, z: number): number {
  return Math.sin(x * 1.7 + Math.sin(y * 2.3 + z * 0.7) * 1.3) * Math.sin(y * 1.9 + Math.sin(z * 2.1 + x * 0.5) * 1.1);
}
/** Rust/grime blotches: blend towards `to` where the noise (frequency `f` per metre) exceeds `th`. */
function blotch(fn: () => void, to: C, f = 40, th = 0.3, k = 0.85): void {
  const t = new THREE.Color(to);
  paint(fn, (p, _n, c) => {
    const v = nz(p.x * f + 3.1, p.y * f, p.z * f - 1.7);
    if (v > th) c.lerp(t, Math.min(1, (v - th) * 4) * k);
  });
}

/** Rust/grime blotches over everything drawn so far in the current model. */
function weather(to: C, f = 40, th = 0.3, k = 0.85): void {
  const t = new THREE.Color(to);
  for (const b of P.values())
    for (let i = 0; i < b.vertexCount; i++) {
      const v = nz(b.pos[i * 3]! * f + 3.1, b.pos[i * 3 + 1]! * f, b.pos[i * 3 + 2]! * f - 1.7);
      if (v <= th) continue;
      _c.setRGB(b.col[i * 3]!, b.col[i * 3 + 1]!, b.col[i * 3 + 2]!).lerp(t, Math.min(1, (v - th) * 4) * k);
      b.col[i * 3] = _c.r;
      b.col[i * 3 + 1] = _c.g;
      b.col[i * 3 + 2] = _c.b;
    }
}

/** Append a template geometry with one colour and a placement. */
function put(m: ItemMat, g: THREE.BufferGeometry, at: V3, c: C, rot?: V3, scale?: V3): void {
  const t: { rot?: [number, number, number]; scale?: [number, number, number] } = {};
  if (rot) t.rot = rot;
  if (scale) t.scale = scale;
  on(m).geo(g, at[0], at[1], at[2], c, t);
}
const boxG = new THREE.BoxGeometry(1, 1, 1);
/** Box centred on `at`. */
function bx(m: ItemMat, at: V3, s: V3, c: C, rot?: V3): void {
  put(m, boxG, at, c, rot, s);
}
/** Rounded box centred on `at`. */
function rb(m: ItemMat, at: V3, s: V3, r: number, c: C, rot?: V3, seg = 1): void {
  const g = new RoundedBoxGeometry(s[0], s[1], s[2], sg(seg, 1), Math.min(r, s[0] / 2, s[1] / 2, s[2] / 2) * 0.999);
  put(m, g, at, c, rot);
  g.dispose();
}
/** Upright cylinder/cone standing on (x, y, z); `r2` the top radius. */
function cyl(m: ItemMat, x: number, y: number, z: number, r: number, h: number, c: C, seg = 14, r2 = r, open = false): void {
  on(m).tube(x, y + h / 2, z, r, r2, h, c, {}, seg, open);
}
/** Cylinder/cone from a (radius r1) to b (radius r2). */
function rod(m: ItemMat, a: V3, b: V3, r1: number, r2: number, c: C, seg = 10, open = false): void {
  const d: V3 = [b[0] - a[0], b[1] - a[1], b[2] - a[2]];
  const len = Math.hypot(d[0], d[1], d[2]);
  if (len < 1e-6) return;
  on(m).tube((a[0] + b[0]) / 2, (a[1] + b[1]) / 2, (a[2] + b[2]) / 2, r1, r2, len, c, { rot: rotTo(d) }, seg, open);
}
/** Open band (label, stripe) around a vertical axis: optionally only an arc. */
function band(m: ItemMat, x: number, y: number, z: number, r: number, h: number, c: C, seg = 16, arc = PI * 2, start = 0, rot?: V3, base?: V3): void {
  const g = new THREE.CylinderGeometry(r, r, h, sg(seg, 6), 1, true, start, arc);
  g.translate(0, h / 2, 0);
  if (rot) {
    // Band along another axis: build at the origin, then place at `base`.
    put(m, g, base ?? [x, y, z], c, rot);
  } else put(m, g, [x, y, z], c);
  g.dispose();
}
/** Sphere / ellipsoid. */
function ball(m: ItemMat, at: V3, r: number, c: C, scale?: V3, seg = 12, rot?: V3): void {
  const t: { rot?: [number, number, number]; scale?: [number, number, number] } = {};
  if (rot) t.rot = rot;
  if (scale) t.scale = scale;
  on(m).sphere(at[0], at[1], at[2], r, c, t, seg);
}
/** Capsule between two end-cap centres. */
function capsule(m: ItemMat, a: V3, b: V3, r: number, c: C, seg = 8): void {
  const len = Math.max(1e-4, Math.hypot(b[0] - a[0], b[1] - a[1], b[2] - a[2]));
  const g = new THREE.CapsuleGeometry(r, len, Math.max(1, sg(seg, 4) >> 2), sg(seg, 4));
  put(m, g, [(a[0] + b[0]) / 2, (a[1] + b[1]) / 2, (a[2] + b[2]) / 2], c, aim(a, b));
  g.dispose();
}
/** Torus centred on `at`; ring in the XY plane before rotation. */
function torus(m: ItemMat, at: V3, r: number, tube: number, c: C, rot?: V3, seg = 16, arc = PI * 2, radial = 6): void {
  const g = new THREE.TorusGeometry(r, tube, sg(radial, 3), sg(seg, 6), arc);
  put(m, g, at, c, rot);
  g.dispose();
}
/** Surface of revolution, base at `at`, points [radius, height, colour?] – colour carries upward until the next one. */
function lathe(m: ItemMat, pts: LP[], at: V3, c: C, seg = 16, rot?: V3, scale?: V3): void {
  const g = new THREE.LatheGeometry(
    pts.map((p) => new THREE.Vector2(Math.max(0, p[0]), p[1])),
    sg(seg, 5),
  );
  const b = on(m);
  const s = b.vertexCount;
  put(m, g, at, '#ffffff', rot, scale);
  g.dispose();
  const cols: THREE.Color[] = [];
  let cur = new THREE.Color(c);
  for (const p of pts) {
    if (p[2] !== undefined) cur = new THREE.Color(p[2]);
    cols.push(cur);
  }
  const n = pts.length;
  for (let i = s; i < b.vertexCount; i++) {
    const col = cols[(i - s) % n]!;
    b.col[i * 3] = col.r;
    b.col[i * 3 + 1] = col.g;
    b.col[i * 3 + 2] = col.b;
  }
}
/** Tube swept along a smooth curve. */
function sweep(m: ItemMat, pts: V3[], r: number, c: C, radial = 5, per = 4, closed = false): void {
  const curve = new THREE.CatmullRomCurve3(
    pts.map((p) => new THREE.Vector3(p[0], p[1], p[2])),
    closed,
  );
  const g = new THREE.TubeGeometry(curve, Math.max(2, (pts.length - (closed ? 0 : 1)) * sg(per, 1)), r, sg(radial, 3), closed);
  put(m, g, [0, 0, 0], c);
  g.dispose();
}
/** Flat-shaded n-sided prism/frustum centred on `at` (hex nuts, ingots, pencils); a face towards +Z. */
function facet(m: ItemMat, n: number, at: V3, r1: number, r2: number, h: number, c: C, rot?: V3): void {
  const g0 = new THREE.CylinderGeometry(r2, r1, h, n, 1, false, PI / n);
  const g = g0.toNonIndexed();
  g.computeVertexNormals();
  put(m, g, at, c, rot);
  g0.dispose();
  g.dispose();
}
/** Extruded outline (x, y) of thickness `depth` along +Z before rotation, centred in depth. */
function extrude(m: ItemMat, shape: THREE.Shape, depth: number, at: V3, c: C, rot?: V3, bevel = 0): void {
  const g = new THREE.ExtrudeGeometry(shape, { depth, bevelEnabled: bevel > 0, bevelThickness: bevel, bevelSize: bevel, bevelSegments: 1, curveSegments: sg(8, 3), steps: 1 });
  g.translate(0, 0, -depth / 2);
  put(m, g, at, c, rot);
  g.dispose();
}
/** Profile slab from weapons.ts: outline in (z, y), extruded `width` across X. */
function slb(m: ItemMat, outline: [number, number][], width: number, c: C, at: V3 = [0, 0, 0], rot?: V3, bevel = 0.002): void {
  slab(on(m), outline, 0, width, c, bevel, rot ? { rot } : {}, at);
}
/** Flat two-sided blade (fins, fronds, sails) from a to b. */
function blade(m: ItemMat, a: V3, b: V3, widths: number[], c: C, roll = 0): void {
  const len = Math.hypot(b[0] - a[0], b[1] - a[1], b[2] - a[2]);
  put(m, bladeGeo(widths), a, c, aim(a, b, roll), [1, len, 1]);
}
/** Flat disc facing up (or along `rot`). */
function disc(m: ItemMat, at: V3, r: number, c: C, seg = 8, rot: V3 = [-PI / 2, 0, 0]): void {
  const g = new THREE.CircleGeometry(r, sg(seg, 5));
  put(m, g, at, c, rot);
  g.dispose();
}
/** Reverse a geometry's winding and normals (inside faces). */
function flipGeo(g: THREE.BufferGeometry): void {
  const idx = g.getIndex();
  if (idx) {
    const a = idx.array;
    for (let i = 0; i < a.length; i += 3) {
      const t = a[i + 1]!;
      a[i + 1] = a[i + 2]!;
      a[i + 2] = t;
    }
  }
  const n = g.getAttribute('normal');
  for (let i = 0; i < n.count; i++) n.setXYZ(i, -n.getX(i), -n.getY(i), -n.getZ(i));
}
/** Two-sided curved plate: a cylinder segment of `arc` radians centred on +Z, axis along Y before rotation. */
function shell(m: ItemMat, at: V3, r: number, h: number, arc: number, c: C, rot?: V3, scale?: V3): void {
  const g = new THREE.CylinderGeometry(r, r, h, sg(12, 6), 1, true, -arc / 2, arc);
  put(m, g, at, c, rot, scale);
  flipGeo(g);
  g.scale(0.97, 1, 0.97);
  put(m, g, at, `#${new THREE.Color(c).multiplyScalar(0.7).getHexString()}`, rot, scale);
  g.dispose();
}
/** Two-sided flat triangle (sails, flags, torn sheets). */
function tri2(m: ItemMat, a: V3, b: V3, c: V3, col: C): void {
  const k = new THREE.Color(col);
  on(m).tri(a, b, c, k);
  on(m).tri(a, c, b, k);
}
/** Irregular faceted lump (shards, fragments, rocks). */
function lump(m: ItemMat, at: V3, r: number, c: C, scale: V3 = [1, 1, 1], seed = 1, rot?: V3): void {
  const g0 = new THREE.IcosahedronGeometry(1, 0);
  const g = g0.index ? g0.toNonIndexed() : g0.clone();
  const pos = g.getAttribute('position');
  const key = new Map<string, number>();
  for (let i = 0; i < pos.count; i++) {
    const k = `${pos.getX(i).toFixed(3)},${pos.getY(i).toFixed(3)},${pos.getZ(i).toFixed(3)}`;
    let f = key.get(k);
    if (f === undefined) {
      f = 0.7 + 0.6 * Math.abs(Math.sin(seed * 12.9898 + key.size * 78.233) * 43758.5453 % 1);
      key.set(k, f);
    }
    pos.setXYZ(i, pos.getX(i) * f * scale[0], pos.getY(i) * f * scale[1], pos.getZ(i) * f * scale[2]);
  }
  g.computeVertexNormals();
  put(m, g, at, c, rot, [r, r, r]);
  g0.dispose();
  g.dispose();
}
/** Gear outline with `teeth`, extruded `thick` upward, lying flat centred on `at`. */
function gear(m: ItemMat, at: V3, ro: number, ri: number, hole: number, teeth: number, thick: number, c: C, rot: V3 = [-PI / 2, 0, 0]): void {
  const s = new THREE.Shape();
  for (let i = 0; i < teeth; i++) {
    const a0 = (i / teeth) * PI * 2,
      da = (PI * 2) / teeth;
    const pts: [number, number][] = [
      [ri, a0],
      [ro, a0 + da * 0.15],
      [ro, a0 + da * 0.45],
      [ri, a0 + da * 0.6],
    ];
    for (const [j, [r, a]] of pts.entries()) {
      if (i === 0 && j === 0) s.moveTo(Math.cos(a) * r, Math.sin(a) * r);
      else s.lineTo(Math.cos(a) * r, Math.sin(a) * r);
    }
  }
  s.closePath();
  if (hole > 0) {
    const h = new THREE.Path();
    h.absarc(0, 0, hole, 0, PI * 2, true);
    s.holes.push(h);
  }
  extrude(m, s, thick, at, c, rot);
}

// ================================================================ palette

const K = {
  steel: '#8a8c88',
  steelD: '#55585a',
  rust: '#7d4a2c',
  rustD: '#523020',
  rustL: '#9a6440',
  alu: '#b4b8ba',
  chrome: '#c4c8ca',
  copper: '#b06a3c',
  brass: '#a8894a',
  black: '#232325',
  plBlack: '#2c2c2e',
  bake: '#4a2c20',
  cream: '#d6cdb4',
  white: '#d8d6ce',
  paper: '#cbbf9e',
  card: '#a3865e',
  wood: '#7a5a3c',
  woodL: '#a3845c',
  woodD: '#4c3424',
  red: '#8c3a30',
  redF: '#a65a4c',
  blue: '#3e5a78',
  blueF: '#6a86a0',
  green: '#4a6a48',
  olive: '#5a5c3c',
  orange: '#c0652e',
  yellow: '#c4a240',
  teal: '#3f7a78',
  glass: '#cfe0dc',
  glassG: '#3a6646',
  glassB: '#6a4424',
  dark: '#1a1a1c',
  rubber: '#2a2a2a',
};

// ================================================================ reusable parts

/** Paper label band with a faded stripe. */
function label(x: number, y: number, z: number, r: number, h: number, c: C, stripe?: C, seg = 16): void {
  band('paper', x, y, z, r, h, c, seg);
  if (stripe) band('paper', x, y + h * 0.38, z, r + 0.0004, h * 0.24, stripe, seg);
}
/** Screw head (slotted dome) facing along `dir` at `at`. */
function screwHead(at: V3, dir: V3, r: number, c: C = K.steel): void {
  if (!hi()) return;
  const b: V3 = [at[0] + dir[0] * r * 0.5, at[1] + dir[1] * r * 0.5, at[2] + dir[2] * r * 0.5];
  rod('metal', at, b, r, r * 0.8, c, 6);
}
/** Cardboard box with a band, optional open top (flaps). */
function cardBox(w: number, h: number, d: number, c: C, bandC: C, open = false): void {
  if (!open) {
    bx('paper', [0, h / 2, 0], [w, h, d], c);
  } else {
    const t = 0.0025;
    bx('paper', [0, t / 2, 0], [w, t, d], c);
    bx('paper', [0, h / 2, d / 2 - t / 2], [w, h, t], c);
    bx('paper', [0, h / 2, -d / 2 + t / 2], [w, h, t], c);
    bx('paper', [w / 2 - t / 2, h / 2, 0], [t, h, d - 2 * t], c);
    bx('paper', [-w / 2 + t / 2, h / 2, 0], [t, h, d - 2 * t], c);
    // Flaps folded out.
    bx('paper', [0, h + 0.0012, -d / 2 - h * 0.18], [w, t, h * 0.4], c, [-0.9, 0, 0]);
    bx('paper', [0, h + 0.0012, d / 2 + h * 0.18], [w, t, h * 0.4], c, [0.9, 0, 0]);
  }
  bx('paper', [0, h * 0.52, d / 2 + 0.0006], [w * 1.002, h * 0.34, 0.001], bandC);
}
/** Cartridge standing at (x, y, z): case and bullet, height h. */
function cartridge(x: number, y: number, z: number, r: number, h: number, caseC: C = K.brass, tip: C = K.copper, rot?: V3): void {
  const pts: LP[] = [[r, 0, caseC], [r, h * 0.62], [r * 0.88, h * 0.64, tip], [r * 0.62, h * 0.88], [0, h]];
  lathe('metal', pts, [x, y, z], caseC, 7, rot);
}
/** Generic glass bottle profile (body radius r, height h, neck radius rn). */
function bottleProfile(r: number, h: number, rn: number, shoulder = 0.62, neck = 0.85): LP[] {
  return [
    [0, 0.004],
    [r * 0.85, 0],
    [r, h * 0.04],
    [r, h * shoulder],
    [r * 0.8, h * (shoulder + 0.08)],
    [rn * 1.1, h * neck],
    [rn, h * 0.94],
    [rn * 1.2, h * 0.95],
    [rn * 1.2, h],
    [rn * 0.7, h],
  ];
}
/** A thin curved cord lying loosely from `a` to `b`. */
function cord(a: V3, b: V3, r: number, c: C, wiggle = 0.05, seed = 1): void {
  const pts: V3[] = [];
  for (let i = 0; i <= 5; i++) {
    const t = i / 5;
    const s = Math.sin(t * PI * 2 + seed) * wiggle * Math.sin(t * PI);
    pts.push([a[0] + (b[0] - a[0]) * t + s, a[1] + (b[1] - a[1]) * t, a[2] + (b[2] - a[2]) * t + Math.cos(t * PI * 1.5 + seed) * wiggle * 0.6 * Math.sin(t * PI)]);
  }
  sweep('rubber', pts, r, c, 4, 3);
}

// ================================================================ the models

type Model = () => void;

const MODELS: Record<string, Model> = {
  // ------------------------------------------------------------ cans, bottles, jars
  tin_can() {
    blotch(
      () =>
        lathe(
          'metal',
          [
            [0, 0.002, K.rustD],
            [0.033, 0],
            [0.036, 0.003, K.rust],
            [0.037, 0.008, K.steel],
            [0.0365, 0.012],
            [0.037, 0.016],
            [0.037, 0.096],
            [0.0365, 0.1],
            [0.037, 0.104, K.rust],
            [0.035, 0.105],
            [0.034, 0.1, '#2a2420'],
            [0, 0.098],
          ],
          [0, 0, 0],
          K.steel,
          18,
        ),
      K.rust,
      60,
      0.2,
    );
    // Torn, faded paper label.
    band('paper', 0, 0.018, 0, 0.0374, 0.074, '#a58a5c', 18, PI * 1.45, 0.4);
    band('paper', 0, 0.04, 0, 0.0378, 0.02, '#7a4a38', 18, PI * 1.3, 0.5);
    // Lid bent up on its hinge.
    xf(() => cyl('metal', 0, 0, 0.032, 0.032, 0.0008, '#9a9a94', 16), [0, 0.104, -0.031], [-1.95, 0, 0]);
  },
  aluminium_can() {
    lathe(
      'metal',
      [
        [0, 0.006, '#8a8c8e'],
        [0.022, 0.001],
        [0.027, 0],
        [0.033, 0.009, K.alu],
        [0.033, 0.012, '#9a3a34'],
        [0.033, 0.1],
        [0.0326, 0.104, K.alu],
        [0.027, 0.117],
        [0.0268, 0.121],
        [0.025, 0.121],
        [0.0245, 0.117, '#9a9c9e'],
        [0, 0.117],
      ],
      [0, 0, 0],
      K.alu,
      18,
    );
    band('plastic', 0, 0.045, 0, 0.0333, 0.022, '#d8d2c4', 18, PI * 0.9, 0);
    band('plastic', 0, 0.072, 0, 0.0333, 0.008, '#2a2a2a', 18);
    if (hi()) rb('metal', [0, 0.1185, 0.009], [0.012, 0.0012, 0.02], 0.004, '#b8bcc0');
  },
  canned_beans() {
    lathe(
      'metal',
      [
        [0, 0.003, K.steelD],
        [0.035, 0],
        [0.038, 0.004, K.steel],
        [0.038, 0.012],
        [0.038, 0.1],
        [0.0375, 0.108],
        [0.038, 0.112],
        [0.036, 0.113],
        [0.035, 0.111, '#9a9c98'],
        [0, 0.111],
      ],
      [0, 0, 0],
      K.steel,
      18,
    );
    label(0, 0.013, 0, 0.0384, 0.087, '#b06a34', '#e0d2a8', 18);
    // Beans painted on the label (a dark oval).
    if (hi()) ball('paper', [0, 0.05, 0.0372], 0.016, '#6a3020', [1, 0.7, 0.12], 8);
    if (hi()) for (const y of [0.03, 0.06, 0.09]) band('metal', 0, y, 0, 0.0376, 0.002, '#7a7c78', 18);
  },
  canned_fish() {
    // Flat oval sardine tin, lid rolled back on its key.
    const W = 0.1,
      D = 0.065,
      H = 0.026;
    xf(() => cyl('metal', 0, 0, 0, 0.5, H, '#9a9c96', 18), [0, 0, 0], [0, 0, 0], [W, 1, D]);
    xf(() => cyl('metal', 0, 0, 0, 0.5, H * 0.3, '#2e4e66', 18, 0.5, true), [0, H * 0.45, 0], [0, 0, 0], [W * 1.01, 1, D * 1.01]);
    // Opened top: dark oil, fish laid side by side.
    xf(() => cyl('plastic', 0, 0, 0, 0.46, 0.001, '#4a3c1c', 16), [0, H + 0.0002, 0], [0, 0, 0], [W, 1, D]);
    for (const z of [-0.018, 0, 0.018]) capsule('plastic', [-0.035, H + 0.004, z], [0.035, H + 0.004, z], 0.0075, '#9aa0a0', 6);
    if (hi()) for (const z of [-0.018, 0, 0.018]) ball('plastic', [0.04, H + 0.004, z], 0.007, '#6a6a5a', [1.2, 0.8, 1], 6);
    // Rolled lid on the key.
    rod('metal', [-0.05, H + 0.008, -0.03], [-0.05, H + 0.008, 0.03], 0.008, 0.008, '#a8aaa4', 12);
    rod('metal', [-0.05, H + 0.008, 0.03], [-0.05, H + 0.008, 0.05], 0.0015, 0.0015, K.steel, 5);
    if (hi()) torus('metal', [-0.05, H + 0.008, 0.056], 0.007, 0.0015, K.steel, [0, PI / 2, 0], 10);
  },
  plastic_bottle() {
    // Crumpled PET water bottle, lying.
    xf(
      () => {
        lathe('glass', [[0, 0.003], [0.028, 0], [0.032, 0.008], [0.03, 0.03], [0.032, 0.05], [0.029, 0.08], [0.032, 0.12], [0.031, 0.15], [0.02, 0.18], [0.013, 0.2], [0.012, 0.205]], [0, 0, 0], '#b8ccd0', 14, undefined, [1, 1, 0.8]);
        band('paper', 0, 0.07, 0, 0.0325, 0.04, '#5a86a8', 14, PI * 2, 0, undefined);
        cyl('plastic', 0, 0.203, 0, 0.0145, 0.016, '#3a6a9a', 12);
        if (hi()) band('plastic', 0, 0.2, 0, 0.016, 0.003, '#3a6a9a', 12);
      },
      [0, 0.026, 0],
      [0, 0.3, -PI / 2],
    );
  },
  clean_water() {
    lathe('glass', [[0, 0.004], [0.03, 0], [0.033, 0.008], [0.033, 0.02], [0.031, 0.026], [0.033, 0.032], [0.033, 0.13], [0.028, 0.16], [0.016, 0.19], [0.013, 0.205], [0.0128, 0.212]], [0, 0, 0], '#c8dce2', 16);
    // Water inside, a little below the shoulder.
    lathe('plastic', [[0, 0.006], [0.03, 0.004], [0.031, 0.01], [0.031, 0.14], [0, 0.14]], [0, 0, 0], '#7aa8c0', 14);
    label(0, 0.06, 0, 0.0336, 0.05, '#e6e4dc', '#2e6aa0', 16);
    cyl('plastic', 0, 0.208, 0, 0.0145, 0.017, '#2a5a9a', 12);
    if (hi()) band('plastic', 0, 0.204, 0, 0.0158, 0.004, '#2a5a9a', 12);
  },
  dirty_water() {
    // Old scratched glass bottle with murky water and a rag stopper.
    lathe('glass', bottleProfile(0.034, 0.22, 0.012, 0.55, 0.82), [0, 0, 0], '#9aaa8a', 16);
    lathe('plastic', [[0, 0.006], [0.031, 0.005], [0.031, 0.11], [0, 0.11]], [0, 0, 0], '#5a5434', 14);
    band('paper', 0, 0.05, 0, 0.0345, 0.035, '#8a7a5a', 16, PI * 1.1, 1.2);
    cyl('cloth', 0, 0.205, 0, 0.011, 0.022, '#7a6a52', 8, 0.013);
    if (hi()) ball('cloth', [0.004, 0.232, 0], 0.011, '#7a6a52', [1, 0.6, 1], 6);
  },
  glass_jar() {
    lathe('glass', [[0, 0.004], [0.036, 0], [0.04, 0.006], [0.04, 0.09], [0.036, 0.105], [0.03, 0.11], [0.03, 0.125], [0, 0.124]], [0, 0, 0], '#c8d8d0', 18);
    lathe('metal', [[0.031, 0.112], [0.0325, 0.113], [0.0325, 0.128], [0.03, 0.131], [0, 0.131]], [0, 0, 0], '#8a6a3a', 18);
    if (hi()) for (const y of [0.116, 0.121]) band('metal', 0, y, 0, 0.0328, 0.0015, '#6a5030', 18);
    // A finger of brackish sludge at the bottom.
    lathe('plastic', [[0, 0.004], [0.036, 0.004], [0.037, 0.018], [0, 0.018]], [0, 0, 0], '#4a4630', 14);
  },
  wine_bottle() {
    lathe('glass', [[0, 0.012], [0.008, 0.016], [0.026, 0.004], [0.036, 0], [0.037, 0.008], [0.037, 0.19], [0.03, 0.22], [0.016, 0.245], [0.014, 0.29], [0.0155, 0.292], [0.0155, 0.3], [0.012, 0.3]], [0, 0, 0], K.glassG, 18);
    label(0, 0.06, 0, 0.0374, 0.085, '#d2c8a8', '#6a2a30', 18);
    band('metal', 0, 0.258, 0, 0.0152, 0.044, '#6a2228', 12);
    cyl('metal', 0, 0.3, 0, 0.0153, 0.0015, '#6a2228', 12);
  },
  soda_bottle() {
    lathe('glass', [[0, 0.006], [0.022, 0], [0.028, 0.006], [0.029, 0.03], [0.025, 0.06], [0.029, 0.09], [0.028, 0.11], [0.016, 0.16], [0.011, 0.19], [0.012, 0.2], [0.0125, 0.205], [0.009, 0.205]], [0, 0, 0], '#5a8a6a', 16);
    band('paper', 0, 0.07, 0, 0.0274, 0.018, '#c8c0a4', 16, PI * 1.2, 0.3);
    lathe('metal', [[0.0125, 0.2], [0.0135, 0.201], [0.0135, 0.207], [0.011, 0.209], [0, 0.209]], [0, 0, 0], '#8a7a5a', 12);
  },
  salt_cola() {
    lathe('glass', [[0, 0.006], [0.022, 0], [0.028, 0.006], [0.029, 0.03], [0.025, 0.06], [0.029, 0.09], [0.028, 0.11], [0.016, 0.16], [0.011, 0.19], [0.012, 0.2], [0.0125, 0.205], [0.009, 0.205]], [0, 0, 0], '#b0bcb8', 16);
    lathe('plastic', [[0, 0.007], [0.026, 0.006], [0.026, 0.03], [0.023, 0.06], [0.027, 0.09], [0.026, 0.11], [0.015, 0.16], [0, 0.16]], [0, 0, 0], '#2a160e', 14);
    band('paper', 0, 0.035, 0, 0.0292, 0.04, '#b0302a', 16);
    if (hi()) band('paper', 0, 0.05, 0, 0.0295, 0.008, '#e0dccc', 16);
    lathe('metal', [[0.0125, 0.2], [0.0135, 0.201], [0.0135, 0.207], [0.011, 0.209], [0, 0.209]], [0, 0, 0], '#b03a30', 12);
  },
  cooking_oil() {
    lathe('glass', bottleProfile(0.038, 0.27, 0.013, 0.66, 0.86), [0, 0, 0], '#d8e0c8', 16);
    lathe('plastic', [[0, 0.006], [0.035, 0.005], [0.035, 0.15], [0, 0.15]], [0, 0, 0], '#c8a030', 14);
    label(0, 0.05, 0, 0.0384, 0.07, '#e8e0c0', '#6a8a3a', 16);
    cyl('plastic', 0, 0.265, 0, 0.0165, 0.018, '#c0b040', 12);
  },
  perfume_bottle() {
    rb('glass', [0, 0.04, 0], [0.06, 0.08, 0.03], 0.006, '#e0d0d8');
    rb('plastic', [0, 0.034, 0], [0.05, 0.06, 0.022], 0.004, '#c08aa0');
    cyl('metal', 0, 0.08, 0, 0.008, 0.012, K.brass, 12);
    ball('glass', [0, 0.103, 0], 0.016, '#e8d8e0', [1, 1, 0.55], 12);
    if (hi()) bx('paper', [0, 0.04, 0.0152], [0.03, 0.016, 0.001], '#e8dcc4');
  },
  pill_bottle() {
    lathe('plastic', [[0, 0.002], [0.019, 0], [0.02, 0.004], [0.02, 0.06], [0.018, 0.062], [0, 0.062]], [0, 0, 0], '#c87a2a', 14);
    band('paper', 0, 0.018, 0, 0.0203, 0.026, '#e0dccc', 14, PI * 1.2, -PI * 0.6);
    if (hi()) bx('paper', [0, 0.03, 0.0206], [0.02, 0.003, 0.0008], '#3a3a3a');
    lathe('plastic', [[0.021, 0.058], [0.0215, 0.06], [0.0215, 0.074], [0.02, 0.076], [0, 0.076]], [0, 0, 0], '#e6e4de', 14);
  },
  baby_bottle() {
    lathe('glass', [[0, 0.004], [0.026, 0], [0.028, 0.006], [0.028, 0.12], [0.022, 0.13], [0, 0.13]], [0, 0, 0], '#dce4e4', 14);
    lathe('plastic', [[0, 0.006], [0.025, 0.005], [0.025, 0.045], [0, 0.045]], [0, 0, 0], '#e8e4d4', 12);
    if (hi()) for (let i = 0; i < 4; i++) bx('paper', [0.014, 0.04 + i * 0.02, 0.0242], [0.01, 0.0015, 0.001], '#5a7aa0', [0, 0.5, 0]);
    lathe('plastic', [[0.028, 0.124], [0.029, 0.126], [0.029, 0.142], [0.02, 0.146], [0, 0.146]], [0, 0, 0], '#a8c8e0', 14);
    lathe('rubber', [[0.016, 0.144], [0.014, 0.155], [0.009, 0.165], [0.006, 0.178], [0.004, 0.186], [0, 0.188]], [0, 0, 0], '#c8a878', 12);
  },
  antifreeze() {
    rb('plastic', [0, 0.11, 0], [0.16, 0.22, 0.08], 0.018, '#b8c040', undefined, 2);
    // Handle loop over the shoulder.
    rb('plastic', [0.045, 0.235, 0], [0.06, 0.02, 0.028], 0.008, '#b8c040');
    rod('plastic', [0.02, 0.215, 0], [0.02, 0.235, 0], 0.01, 0.01, '#b8c040', 8);
    cyl('plastic', -0.045, 0.218, 0, 0.018, 0.02, '#c0b8a0', 12);
    cyl('plastic', -0.045, 0.236, 0, 0.02, 0.016, '#3a3a3a', 12);
    bx('paper', [0, 0.1, 0.0405], [0.12, 0.1, 0.002], '#e0dccc');
    bx('paper', [0, 0.12, 0.0418], [0.12, 0.025, 0.001], '#2a6a3a');
  },
  cleaning_fluid() {
    // Trigger spray bottle.
    lathe('plastic', [[0, 0.004], [0.034, 0], [0.036, 0.006], [0.036, 0.15], [0.03, 0.17], [0.016, 0.185], [0.016, 0.195], [0, 0.195]], [0, 0, 0], '#4a8ab0', 16, undefined, [1, 1, 0.7]);
    label(0, 0.04, 0, 0.0364, 0.08, '#e6e2d6', '#c03a2a', 16);
    // Sprayer head.
    rb('plastic', [0, 0.215, 0.01], [0.03, 0.04, 0.06], 0.008, '#e0dcd0');
    rb('plastic', [0, 0.232, 0.045], [0.016, 0.014, 0.02], 0.004, '#e0dcd0');
    rb('plastic', [0, 0.19, 0.03], [0.012, 0.04, 0.012], 0.004, '#e0dcd0', [-0.3, 0, 0]);
    if (hi()) rod('plastic', [0, 0.232, 0.055], [0, 0.232, 0.06], 0.004, 0.003, '#b03a2a', 6);
  },
  motor_oil() {
    rb('plastic', [0, 0.1, 0], [0.11, 0.2, 0.06], 0.012, '#2a2c30', undefined, 2);
    lathe('plastic', [[0.016, 0.19], [0.016, 0.225], [0, 0.225]], [-0.03, 0, 0], '#2a2c30', 12);
    cyl('plastic', -0.03, 0.22, 0, 0.018, 0.02, '#c0a030', 12);
    bx('paper', [0, 0.09, 0.0305], [0.09, 0.11, 0.002], '#c8a030');
    bx('paper', [0, 0.1, 0.0318], [0.09, 0.03, 0.001], '#2a3a6a');
    if (hi()) bx('glass', [0.045, 0.08, 0.02], [0.006, 0.12, 0.012], '#8a7a40');
  },
  paint_can() {
    blotch(
      () =>
        lathe(
          'metal',
          [
            [0, 0.002, K.steelD],
            [0.078, 0],
            [0.082, 0.004, K.steel],
            [0.082, 0.16],
            [0.084, 0.165],
            [0.08, 0.168],
            [0.078, 0.166, '#7a7c78'],
            [0, 0.166],
          ],
          [0, 0, 0],
          K.steel,
          20,
        ),
      K.rust,
      30,
      0.35,
    );
    label(0, 0.02, 0, 0.0825, 0.12, '#c8c0a8', '#3a6a8a', 20);
    // Drips of blue paint down the side.
    if (hi()) for (const a of [0.3, 0.9, 1.7, 2.6]) bx('plastic', [Math.sin(a) * 0.0832, 0.15 - (a % 1) * 0.03, Math.cos(a) * 0.0832], [0.008, 0.03 + (a % 1) * 0.04, 0.002], '#3a6a9a', [0, a, 0]);
    // Wire bail handle.
    torus('metal', [0, 0.14, 0], 0.084, 0.0018, K.steelD, [0.5, 0, 0], 14, PI, 4);
    for (const s of [-1, 1]) cyl('metal', s * 0.083, 0.13, 0, 0.006, 0.012, K.steel, 8);
  },
  oil_can() {
    // Pump oiler: squat cone body, long spout, thumb pump.
    blotch(
      () =>
        lathe(
          'metal',
          [
            [0, 0.002, K.steelD],
            [0.055, 0],
            [0.06, 0.006, '#6a6c50'],
            [0.06, 0.03],
            [0.04, 0.07],
            [0.016, 0.09],
            [0.012, 0.1],
            [0, 0.1],
          ],
          [0, 0, 0],
          '#6a6c50',
          18,
        ),
      K.rust,
      40,
      0.25,
    );
    rod('metal', [0, 0.095, 0], [0.1, 0.17, 0.0], 0.008, 0.003, '#8a7a4a', 8);
    rod('metal', [0.1, 0.17, 0], [0.12, 0.175, 0], 0.003, 0.0015, '#8a7a4a', 6);
    // Thumb pump at the back.
    rb('metal', [-0.05, 0.065, 0], [0.012, 0.03, 0.02], 0.004, K.steel, [0, 0, 0.6]);
    if (hi()) label(0, 0.008, 0, 0.0605, 0.02, '#b03a2a', undefined, 18);
  },
  air_canister() {
    lathe(
      'metal',
      [
        [0, 0, '#4a4a40'],
        [0.04, 0],
        [0.045, 0.01, '#c8902a'],
        [0.045, 0.2],
        [0.04, 0.23],
        [0.025, 0.245],
        [0.014, 0.25, K.steel],
        [0.014, 0.26],
        [0, 0.26],
      ],
      [0, 0, 0],
      '#c8902a',
      18,
    );
    band('paper', 0, 0.12, 0, 0.0455, 0.035, '#e8e0c8', 18);
    if (hi()) band('paper', 0, 0.13, 0, 0.0458, 0.012, '#2a2a2a', 18);
    // Valve, knob and a small gauge.
    cyl('metal', 0, 0.26, 0, 0.012, 0.02, K.chrome, 10);
    rod('metal', [0, 0.272, 0], [0.03, 0.272, 0], 0.005, 0.005, K.chrome, 8);
    cyl('rubber', 0, 0.28, 0, 0.016, 0.008, '#2a2a2a', 12);
    rod('metal', [0, 0.27, 0], [0, 0.27, 0.02], 0.012, 0.012, K.chrome, 12);
    if (hi()) rod('glass', [0, 0.27, 0.02], [0, 0.27, 0.0215], 0.01, 0.01, '#e8ecec', 12);
  },
  extinguisher() {
    lathe('metal', [[0, 0, '#3a1a18'], [0.058, 0], [0.062, 0.008, '#a8302a'], [0.062, 0.36], [0.05, 0.4], [0.02, 0.42], [0.016, 0.43, K.steelD], [0, 0.43]], [0, 0, 0], '#a8302a', 20);
    blotch(() => band('metal', 0, 0.02, 0, 0.0625, 0.05, '#8a3a2a', 20), K.rust, 40, 0.1);
    label(0, 0.16, 0, 0.0628, 0.11, '#e0d8c4', '#2a2a2a', 20);
    // Valve head, handle, lever and hose.
    rb('metal', [0, 0.445, 0], [0.03, 0.03, 0.04], 0.006, '#2a2a2a');
    rb('metal', [0, 0.465, -0.04], [0.02, 0.008, 0.1], 0.003, '#2a2a2a', [-0.15, 0, 0]);
    rb('metal', [0, 0.48, -0.03], [0.018, 0.008, 0.09], 0.003, '#2a2a2a', [-0.35, 0, 0]);
    if (hi()) torus('metal', [0.02, 0.45, 0], 0.01, 0.0015, K.chrome, [0, PI / 2, 0], 10);
    sweep('rubber', [[0, 0.45, 0.02], [0, 0.44, 0.06], [0.03, 0.38, 0.075], [0.06, 0.25, 0.07], [0.068, 0.15, 0.04]], 0.008, '#1e1e1e', 6, 3);
    rod('plastic', [0.068, 0.15, 0.04], [0.068, 0.1, 0.035], 0.011, 0.016, '#1e1e1e', 10);
    // Gauge.
    rod('metal', [0.015, 0.44, 0.02], [0.015, 0.44, 0.03], 0.012, 0.012, K.chrome, 12);
    if (hi()) rod('paper', [0.015, 0.44, 0.03], [0.015, 0.44, 0.0305], 0.01, 0.01, '#e8e4d8', 12);
  },
  // ------------------------------------------------------------ kitchen
  ceramic_mug() {
    lathe('ceramic', [[0, 0.002], [0.036, 0], [0.04, 0.004], [0.041, 0.09], [0.042, 0.095], [0.038, 0.096], [0.037, 0.09], [0.036, 0.012, '#4a3020'], [0, 0.01]], [0, 0, 0], '#3e6a8a', 18);
    if (hi()) band('ceramic', 0, 0.075, 0, 0.0412, 0.006, '#e0dccc', 18);
    torus('ceramic', [0.044, 0.05, 0], 0.024, 0.0055, '#3e6a8a', [0, 0, -PI / 2], 12, PI, 6);
    blotch(() => band('ceramic', 0, 0.0, 0, 0.0405, 0.004, '#c8c0aa', 18), '#5a4a3a', 60, 0.2);
  },
  tin_cup() {
    lathe('metal', [[0, 0.002], [0.034, 0], [0.036, 0.004], [0.04, 0.075], [0.0415, 0.078], [0.038, 0.077], [0.034, 0.008, '#6a6c6a'], [0, 0.006]], [0, 0, 0], K.alu, 18);
    blotch(() => band('metal', 0, 0.01, 0, 0.0365, 0.05, K.alu, 18), '#7a7a70', 50, 0.3);
    torus('metal', [0.044, 0.045, 0], 0.018, 0.0028, K.alu, [0, 0, -PI / 2], 12, PI, 5);
  },
  dinner_plate() {
    lathe(
      'ceramic',
      [
        [0, 0.0, '#c8c4b8'],
        [0.06, 0],
        [0.062, 0.004],
        [0.1, 0.006],
        [0.125, 0.014],
        [0.128, 0.017, '#3a5a8a'],
        [0.126, 0.019],
        [0.112, 0.016, '#e0ddd2'],
        [0.104, 0.013, '#3a5a8a'],
        [0.1, 0.011, '#e0ddd2'],
        [0.075, 0.006],
        [0, 0.006],
      ],
      [0, 0, 0],
      '#e0ddd2',
      24,
    );
    if (hi()) blotch(() => lathe('ceramic', [[0.05, 0.0062], [0, 0.0062]], [0, 0, 0], '#e0ddd2', 12), '#8a7a60', 50, 0.4);
  },
  teapot() {
    lathe(
      'ceramic',
      [
        [0, 0.002, '#b8b4a8'],
        [0.05, 0],
        [0.056, 0.006, '#dcd6c8'],
        [0.072, 0.03],
        [0.076, 0.055, '#3a5a8a'],
        [0.0762, 0.065, '#dcd6c8'],
        [0.07, 0.09],
        [0.055, 0.108],
        [0.045, 0.112],
        [0, 0.112],
      ],
      [0, 0, 0],
      '#dcd6c8',
      20,
    );
    // Lid and knob.
    lathe('ceramic', [[0.047, 0.11], [0.044, 0.122], [0.03, 0.13], [0.012, 0.132], [0.01, 0.138], [0.012, 0.146], [0, 0.148]], [0, 0, 0], '#dcd6c8', 16);
    // Spout curving up from the belly.
    sweep('ceramic', [[0.06, 0.04, 0], [0.085, 0.055, 0], [0.105, 0.08, 0], [0.12, 0.11, 0]], 0.011, '#dcd6c8', 8, 3);
    rod('ceramic', [0.12, 0.11, 0], [0.126, 0.12, 0], 0.0085, 0.008, '#dcd6c8', 8);
    // Handle.
    torus('ceramic', [-0.078, 0.07, 0], 0.03, 0.007, '#dcd6c8', [0, 0, PI / 2], 12, PI * 1.1, 6);
  },
  kettle() {
    blotch(
      () =>
        lathe(
          'metal',
          [
            [0, 0.002, K.steelD],
            [0.085, 0],
            [0.09, 0.008, '#a8aaa6'],
            [0.09, 0.05],
            [0.08, 0.1],
            [0.055, 0.135],
            [0.035, 0.145],
            [0, 0.146],
          ],
          [0, 0, 0],
          '#a8aaa6',
          22,
        ),
      '#6a5a44',
      30,
      0.35,
    );
    // Lid knob.
    lathe('metal', [[0.036, 0.143], [0.037, 0.148], [0.008, 0.15], [0.008, 0.158]], [0, 0, 0], '#8a8c88', 16);
    lathe('plastic', [[0, 0.158], [0.014, 0.158], [0.016, 0.166], [0.01, 0.172], [0, 0.173]], [0, 0, 0], K.plBlack, 12);
    // Spout.
    sweep('metal', [[0.07, 0.06, 0], [0.11, 0.09, 0], [0.135, 0.13, 0], [0.145, 0.16, 0]], 0.012, '#a0a29e', 10, 3);
    rod('metal', [0.145, 0.16, 0], [0.148, 0.172, 0], 0.01, 0.008, '#a0a29e', 10);
    // Handle on two posts.
    rod('metal', [-0.05, 0.12, 0], [-0.04, 0.19, 0], 0.005, 0.005, K.steel, 6);
    rod('metal', [0.05, 0.12, 0], [0.04, 0.19, 0], 0.005, 0.005, K.steel, 6);
    sweep('plastic', [[-0.05, 0.19, 0], [-0.02, 0.205, 0], [0.02, 0.205, 0], [0.05, 0.19, 0]], 0.009, K.plBlack, 8, 3);
  },
  cooking_pot() {
    lathe(
      'metal',
      [
        [0, 0.002, '#6a6c6a'],
        [0.1, 0],
        [0.104, 0.006, K.alu],
        [0.104, 0.11],
        [0.108, 0.114],
        [0.106, 0.116],
        [0.1, 0.112, '#5a5450'],
        [0.098, 0.012],
        [0, 0.01],
      ],
      [0, 0, 0],
      K.alu,
      24,
    );
    blotch(() => band('metal', 0, 0.006, 0, 0.1045, 0.05, K.alu, 24), '#4a3e34', 30, 0.2);
    // Lid sitting askew with a knob.
    xf(
      () => {
        lathe('metal', [[0.108, 0], [0.104, 0.008], [0.07, 0.02], [0.02, 0.026], [0, 0.026]], [0, 0, 0], K.alu, 24);
        lathe('plastic', [[0.012, 0.024], [0.012, 0.034], [0.018, 0.038], [0.016, 0.045], [0, 0.046]], [0, 0, 0], K.plBlack, 12);
      },
      [0.006, 0.112, 0],
      [0.06, 0, 0.05],
    );
    for (const s of [-1, 1]) rb('plastic', [s * 0.12, 0.095, 0], [0.04, 0.012, 0.045], 0.005, K.plBlack);
  },
  frying_pan() {
    lathe('metal', [[0, 0, '#1e1e1e'], [0.1, 0], [0.12, 0.035], [0.124, 0.038], [0.12, 0.04, '#2a2826'], [0.1, 0.007, '#3a3634'], [0, 0.006]], [0, 0, 0], '#232222', 24);
    blotch(() => lathe('metal', [[0.098, 0.0072], [0, 0.0062]], [0, 0, 0], '#3a3634', 16), K.rust, 30, 0.4);
    // Handle.
    rb('metal', [0.21, 0.042, 0], [0.18, 0.012, 0.03], 0.005, '#232222', [0, 0, 0.12]);
    if (hi()) torus('metal', [0.29, 0.053, 0], 0.007, 0.002, '#121212', [PI / 2, 0, 0.12], 10);
    rod('metal', [0.115, 0.03, 0], [0.13, 0.037, 0], 0.012, 0.009, '#232222', 8);
  },
  cutlery() {
    const st = K.chrome;
    // Fork.
    xf(
      () => {
        rb('metal', [0, 0.002, 0], [0.11, 0.003, 0.012], 0.0014, st);
        rb('metal', [0.075, 0.002, 0], [0.04, 0.003, 0.024], 0.002, st);
        for (let i = 0; i < 4; i++) bx('metal', [0.11, 0.002, -0.009 + i * 0.006], [0.035, 0.0025, 0.0025], st);
      },
      [-0.04, 0, -0.03],
      [0, 0.12, 0],
    );
    // Spoon.
    xf(
      () => {
        rb('metal', [0, 0.002, 0], [0.12, 0.003, 0.012], 0.0014, st);
        ball('metal', [0.085, 0.006, 0], 0.02, st, [1.3, 0.3, 0.9], 10);
      },
      [-0.03, 0, 0],
      [0, -0.05, 0],
    );
    // Knife.
    xf(
      () => {
        rb('wood', [-0.01, 0.006, 0], [0.09, 0.012, 0.016], 0.005, K.woodD);
        if (hi()) for (const x of [-0.035, 0.015]) screwHead([x, 0.012, 0], [0, 1, 0], 0.002, K.brass);
        bx('metal', [0.09, 0.006, -0.002], [0.11, 0.002, 0.018], st);
        bx('metal', [0.15, 0.006, -0.004], [0.012, 0.002, 0.011], st, [0, 0.5, 0]);
      },
      [-0.05, 0.0, 0.032],
      [0, -0.1, 0],
    );
  },
  toaster() {
    const body = '#b8bcbc';
    blotch(() => rb('metal', [0, 0.1, 0], [0.26, 0.18, 0.15], 0.035, body, undefined, 2), '#7a6a52', 30, 0.4);
    rb('plastic', [0, 0.012, 0], [0.27, 0.024, 0.16], 0.01, K.plBlack);
    // Bread slots.
    for (const z of [-0.03, 0.03]) bx('plastic', [0, 0.19, z], [0.2, 0.002, 0.024], '#121212');
    for (const z of [-0.03, 0.03]) bx('metal', [0, 0.1895, z], [0.21, 0.001, 0.032], '#8a8c8a');
    // Lever, browning knob.
    bx('metal', [0.132, 0.11, 0.03], [0.012, 0.1, 0.008], '#5a5c5a');
    rb('plastic', [0.142, 0.15, 0.03], [0.018, 0.016, 0.03], 0.005, K.plBlack);
    rod('plastic', [0.13, 0.06, -0.035], [0.145, 0.06, -0.035], 0.012, 0.011, K.plBlack, 12);
    if (hi()) bx('plastic', [0.146, 0.06, -0.035], [0.002, 0.016, 0.003], '#d0d0d0');
    // Cord.
    cord([-0.13, 0.02, 0], [-0.3, 0.006, 0.1], 0.004, '#2a2a2a', 0.04);
  },
  hot_plate() {
    rb('metal', [0, 0.03, 0], [0.48, 0.06, 0.28], 0.01, '#d0ccc0');
    blotch(() => bx('metal', [0, 0.0605, 0], [0.47, 0.001, 0.27], '#d0ccc0'), '#7a6a52', 25, 0.35);
    for (const x of [-0.11, 0.11]) {
      // Coil burner: a ridged disc.
      const pts: LP[] = [[0.085, 0.061, '#2a2826']];
      for (let i = 8; i >= 0; i--) pts.push([0.02 + i * 0.0075, 0.063 + (i % 2) * 0.005]);
      pts.push([0.012, 0.061, '#3a3a3a'], [0, 0.061]);
      lathe('metal', pts, [x, 0, 0], '#2a2826', 16);
      if (hi()) cyl('metal', x, 0.06, 0, 0.092, 0.002, '#9a9c9a', 16, 0.09, true);
    }
    for (const x of [-0.18, 0.18]) {
      rod('plastic', [x, 0.03, 0.14], [x, 0.03, 0.155], 0.014, 0.013, K.plBlack, 12);
      if (hi()) bx('plastic', [x, 0.03, 0.156], [0.003, 0.018, 0.002], '#e0e0e0');
    }
    cord([-0.24, 0.02, -0.05], [-0.4, 0.006, -0.1], 0.004, '#2a2a2a', 0.04, 2);
  },
  // ------------------------------------------------------------ household
  desk_fan() {
    const c = '#5a7a7a';
    lathe('metal', [[0, 0, '#3a4a4a'], [0.075, 0], [0.078, 0.008, c], [0.06, 0.02], [0.02, 0.03], [0, 0.031]], [0, 0, 0], c, 18);
    rod('metal', [0, 0.02, -0.01], [0, 0.16, -0.01], 0.01, 0.01, c, 8);
    // Motor housing.
    capsule('metal', [0, 0.19, -0.06], [0, 0.19, -0.01], 0.04, c, 12);
    rod('metal', [0, 0.19, -0.01], [0, 0.19, 0.025], 0.006, 0.006, K.steel, 6);
    // Blades.
    for (let i = 0; i < 4; i++) {
      const a = (i / 4) * PI * 2 + 0.3;
      xf(() => ball('metal', [0, 0.05, 0], 0.045, '#b0a070', [0.55, 1, 0.08], 8), [0, 0.19, 0.03], [0, 0, a]);
    }
    cyl('metal', 0, 0, 0, 0.014, 0.02, '#8a8a60', 10);
    xf(() => cyl('metal', 0, 0, 0, 0.014, 0.012, '#8a8a60', 10), [0, 0.19, 0.022], [PI / 2, 0, 0]);
    // Cage: rim and spokes front and back.
    torus('metal', [0, 0.19, 0.03], 0.11, 0.003, K.steel, [0, 0, 0], 24, PI * 2, 4);
    torus('metal', [0, 0.19, 0.05], 0.05, 0.002, K.steel, [0, 0, 0], 16, PI * 2, 4);
    for (let i = 0; i < 6; i++) {
      const a = (i / 6) * PI * 2;
      const cx = Math.cos(a),
        cy = Math.sin(a);
      sweep('metal', [[cx * 0.11, 0.19 + cy * 0.11, 0.03], [cx * 0.08, 0.19 + cy * 0.08, 0.055], [cx * 0.03, 0.19 + cy * 0.03, 0.062]], 0.0016, K.steel, 3, 1);
      rod('metal', [cx * 0.11, 0.19 + cy * 0.11, 0.03], [cx * 0.05, 0.19 + cy * 0.05, -0.02], 0.0016, 0.0016, K.steel, 3);
    }
    cyl('metal', 0, 0.19 - 0.0, 0.062, 0.012, 0.0, K.steel, 8);
    xf(() => cyl('metal', 0, 0, 0, 0.014, 0.008, K.chrome, 10), [0, 0.19, 0.06], [PI / 2, 0, 0]);
  },
  alarm_clock() {
    const body = '#8a3a30';
    // Drum body on its rim, face towards +Z.
    xf(
      () => {
        lathe('metal', [[0, -0.02], [0.05, -0.02], [0.055, -0.015], [0.055, 0.015], [0.052, 0.02], [0, 0.02]], [0, 0, 0], body, 22);
        cyl('paper', 0, 0.02, 0, 0.046, 0.001, '#e6dfcc', 20);
        cyl('glass', 0, 0.019, 0, 0.049, 0.008, '#e0eaea', 20, 0.044);
      },
      [0, 0.07, 0],
      [PI / 2, 0, 0],
    );
    if (hi())
      for (let i = 0; i < 12; i++) {
        const a = (i / 12) * PI * 2;
        bx('paper', [Math.sin(a) * 0.04, 0.07 + Math.cos(a) * 0.04, 0.0212], [0.003, 0.006, 0.0006], '#2a2a2a', [0, 0, -a]);
      }
    bx('metal', [0.012, 0.072, 0.0218], [0.026, 0.003, 0.001], '#1a1a1a', [0, 0, 0.7]);
    bx('metal', [-0.004, 0.084, 0.0218], [0.003, 0.03, 0.001], '#1a1a1a', [0, 0, 0.3]);
    // Twin bells, hammer, legs and the winding key.
    for (const s of [-1, 1]) {
      xf(() => lathe('metal', [[0, 0.022], [0.012, 0.021], [0.024, 0.012], [0.028, 0], [0.026, 0]], [0, 0, 0], '#b8a060', 16), [s * 0.035, 0.122, -0.002], [0, 0, s * 0.5]);
      rod('metal', [s * 0.035, 0.008, -0.005], [s * 0.025, 0.03, -0.005], 0.004, 0.003, '#b8a060', 6);
      ball('metal', [s * 0.036, 0.006, -0.005], 0.007, '#b8a060', [1, 0.8, 1], 8);
    }
    rod('metal', [0, 0.125, 0], [0, 0.145, 0], 0.002, 0.002, K.steel, 4);
    ball('metal', [0, 0.148, 0], 0.005, K.steel, undefined, 6);
    torus('metal', [0, 0.15, 0], 0.035, 0.0025, '#b8a060', [0, 0, 0], 14, PI, 4);
    if (hi()) rb('metal', [0, 0.07, -0.03], [0.02, 0.014, 0.004], 0.002, '#b8a060');
  },
  desk_lamp() {
    const c = '#2e4a3a';
    lathe('metal', [[0, 0, '#1e2a22'], [0.08, 0], [0.082, 0.01, c], [0.06, 0.02], [0.015, 0.026], [0, 0.026]], [0, 0, 0], c, 20);
    // Two-part arm with a spring.
    const j: V3 = [0.02, 0.2, -0.03],
      h: V3 = [0.13, 0.3, 0.0];
    rod('metal', [0, 0.02, 0], j, 0.006, 0.006, c, 8);
    rod('metal', j, h, 0.006, 0.006, c, 8);
    ball('metal', j, 0.01, K.steel, undefined, 8);
    if (hi()) sweep('metal', helix([0.008, 0.05, 0.004], [0.012, 0.15, -0.03], 0.005, 0.1, 10, 6), 0.0012, K.steel, 3, 1);
    // Shade cone tilted down with a bulb inside.
    xf(
      () => {
        lathe('metal', [[0.015, 0], [0.02, 0.02], [0.045, 0.07], [0.07, 0.1], [0.068, 0.101], [0.044, 0.072, '#d8d0b0'], [0.018, 0.022], [0.013, 0.002]], [0, 0, 0], c, 18);
        lathe('glass', [[0, 0.05], [0.015, 0.055], [0.025, 0.07], [0.022, 0.085], [0, 0.092]], [0, 0, 0], '#f0e8d0', 12);
      },
      h,
      [PI - 0.8, 0, 0.2],
    );
    ball('metal', h, 0.012, K.steel, undefined, 8);
    cord([0, 0.01, -0.07], [-0.15, 0.005, -0.2], 0.0035, '#2a2a2a', 0.05);
  },
  light_bulb() {
    xf(
      () => {
        lathe('metal', [[0, -0.004], [0.006, -0.003], [0.008, 0.0], [0.012, 0.002], [0.0135, 0.006], [0.0125, 0.009], [0.0135, 0.013], [0.0125, 0.016], [0.0135, 0.02], [0.0135, 0.024]], [0, 0, 0], '#b8b090', 14);
        if (hi()) lathe('glass', [[0, -0.007], [0.005, -0.004]], [0, 0, 0], '#2a2a2a', 8);
        lathe('glass', [[0.013, 0.024], [0.014, 0.032], [0.022, 0.05], [0.03, 0.07], [0.03, 0.085], [0.024, 0.098], [0.012, 0.105], [0, 0.106]], [0, 0, 0], '#e8ecea', 16);
        if (hi()) {
          rod('metal', [-0.004, 0.026, 0], [-0.006, 0.06, 0], 0.0006, 0.0006, '#6a5a4a', 3);
          rod('metal', [0.004, 0.026, 0], [0.006, 0.06, 0], 0.0006, 0.0006, '#6a5a4a', 3);
          rod('metal', [-0.006, 0.06, 0], [0.006, 0.06, 0], 0.0008, 0.0008, '#3a3028', 3);
        }
      },
      [0, 0.03, 0],
      [0, 0.4, -PI / 2 - 0.12],
    );
  },
  flower_vase() {
    lathe(
      'ceramic',
      [
        [0, 0.002, '#4a6a62'],
        [0.04, 0],
        [0.045, 0.006, '#6a9a8a'],
        [0.06, 0.06],
        [0.062, 0.1],
        [0.05, 0.16],
        [0.026, 0.2],
        [0.022, 0.23],
        [0.03, 0.26, '#5a8a7a'],
        [0.032, 0.265],
        [0.028, 0.265],
        [0.02, 0.24, '#2a2a22'],
        [0, 0.24],
      ],
      [0, 0, 0],
      '#6a9a8a',
      20,
    );
    if (hi()) band('ceramic', 0, 0.09, 0, 0.0625, 0.01, '#c8b878', 20);
    // Dried stems.
    for (const [a, l] of [
      [0.2, 0.18],
      [2.4, 0.15],
      [4.1, 0.2],
    ] as [number, number][]) {
      const top: V3 = [Math.cos(a) * 0.06, 0.26 + l, Math.sin(a) * 0.06];
      rod('wood', [0, 0.24, 0], top, 0.002, 0.0015, '#6a5a3a', 4);
      ball('cloth', top, 0.01, '#7a5a4a', [1, 0.7, 1], 6);
    }
  },
  ashtray() {
    lathe('glass', [[0, 0, '#a89a6a'], [0.05, 0], [0.058, 0.004], [0.058, 0.026], [0.055, 0.03], [0.045, 0.028], [0.04, 0.012], [0, 0.012]], [0, 0, 0], '#b8a878', 18);
    // Ash and butts.
    lathe('plastic', [[0, 0.012], [0.035, 0.012], [0, 0.016]], [0, 0, 0], '#6a6a66', 12);
    for (const [x, z, a] of [
      [-0.01, 0.01, 0.4],
      [0.012, -0.008, 2.1],
      [0.0, -0.015, 3.6],
    ] as [number, number, number][]) {
      const d: V3 = [Math.cos(a), 0.15, Math.sin(a)];
      rod('paper', [x, 0.018, z], [x + d[0] * 0.022, 0.018 + 0.003, z + d[2] * 0.022], 0.0035, 0.0035, '#d8d0c0', 6);
      rod('paper', [x + d[0] * 0.022, 0.021, z + d[2] * 0.022], [x + d[0] * 0.034, 0.023, z + d[2] * 0.034], 0.0036, 0.0036, '#c08a4a', 6);
    }
    if (hi()) for (let i = 0; i < 3; i++) bx('glass', [Math.cos(i * 2.094) * 0.052, 0.028, Math.sin(i * 2.094) * 0.052], [0.014, 0.006, 0.01], '#8a7a5a', [0, -i * 2.094, 0]);
  },
  picture_frame() {
    // Standing frame leaning on its strut, photo facing +Z.
    xf(
      () => {
        const w = 0.15,
          h = 0.2,
          t = 0.018,
          d = 0.015;
        const fc = '#6a4a30';
        bx('wood', [0, t / 2, 0], [w, t, d], fc);
        bx('wood', [0, h - t / 2, 0], [w, t, d], fc);
        bx('wood', [-w / 2 + t / 2, h / 2, 0], [t, h - 2 * t, d], fc);
        bx('wood', [w / 2 - t / 2, h / 2, 0], [t, h - 2 * t, d], fc);
        bx('paper', [0, h / 2, -0.002], [w - 2 * t, h - 2 * t, 0.002], '#a8a090');
        // A faded family snapshot: sky, sea, two figures.
        bx('paper', [0, h / 2 + 0.03, -0.0005], [w - 2 * t - 0.01, 0.06, 0.001], '#a8b4b4');
        bx('paper', [0, h / 2 - 0.035, -0.0005], [w - 2 * t - 0.01, 0.07, 0.001], '#5a6a6a');
        if (hi()) {
          ball('paper', [-0.02, h / 2 + 0.005, 0.0004], 0.008, '#8a6a52', [1, 1, 0.1], 6);
          bx('paper', [-0.02, h / 2 - 0.025, 0.0004], [0.018, 0.045, 0.001], '#6a4a3a');
          ball('paper', [0.02, h / 2 - 0.005, 0.0004], 0.007, '#8a6a52', [1, 1, 0.1], 6);
          bx('paper', [0.02, h / 2 - 0.035, 0.0004], [0.016, 0.04, 0.001], '#4a5a7a');
        }
        bx('glass', [0, h / 2, 0.002], [w - 2 * t + 0.004, h - 2 * t + 0.004, 0.002], '#d8e4e4');
        bx('paper', [0, h / 2, -0.006], [w - 0.01, h - 0.01, 0.003], K.card);
      },
      [0, 0, 0.02],
      [-0.2, 0, 0],
    );
    bx('paper', [0, 0.06, -0.035], [0.03, 0.13, 0.003], K.card, [0.45, 0, 0]);
  },
  teddy_bear() {
    const fur = '#8a6a4a',
      lite = '#b89a78';
    // Sitting bear.
    ball('cloth', [0, 0.075, 0], 0.06, fur, [1, 1.15, 0.85], 10);
    ball('cloth', [0, 0.08, 0.035], 0.04, lite, [1, 1.2, 0.5], 10);
    ball('cloth', [0, 0.18, 0.005], 0.048, fur, [1, 0.95, 0.95], 10);
    ball('cloth', [0, 0.17, 0.045], 0.02, lite, [1.1, 0.8, 0.9], 8);
    ball('plastic', [0, 0.178, 0.064], 0.006, '#1a1410', undefined, 6);
    ball('plastic', [-0.018, 0.192, 0.042], 0.0055, '#141414', undefined, 6);
    // One button eye lost; a cross-stitch instead.
    if (hi()) {
      bx('cloth', [0.018, 0.192, 0.043], [0.01, 0.0015, 0.002], '#2a2a2a', [0, 0, 0.7]);
      bx('cloth', [0.018, 0.192, 0.043], [0.01, 0.0015, 0.002], '#2a2a2a', [0, 0, -0.7]);
    }
    for (const s of [-1, 1]) {
      ball('cloth', [s * 0.038, 0.218, -0.002], 0.016, fur, [1, 1, 0.6], 8);
      capsule('cloth', [s * 0.055, 0.12, 0.01], [s * 0.075, 0.06, 0.04], 0.018, fur, 8);
      capsule('cloth', [s * 0.035, 0.03, 0.03], [s * 0.04, 0.025, 0.09], 0.022, fur, 8);
      ball('cloth', [s * 0.04, 0.027, 0.112], 0.016, lite, [1, 1, 0.4], 8);
    }
    if (hi()) bx('cloth', [0.03, 0.06, 0.05], [0.025, 0.025, 0.003], '#5a6a7a', [0.2, 0.4, 0.1]);
  },
  paperback() {
    const c = '#6a4a5a';
    bx('paper', [0, 0.0105, 0], [0.105, 0.019, 0.17], '#d8ceb0');
    bx('paper', [-0.002, 0.0205, 0], [0.11, 0.0015, 0.174], c);
    bx('paper', [-0.002, 0.00075, 0], [0.11, 0.0015, 0.174], c);
    bx('paper', [-0.0565, 0.0105, 0], [0.002, 0.021, 0.174], c);
    bx('paper', [0.0, 0.0215, 0.03], [0.09, 0.0006, 0.05], '#c8b890');
    if (hi()) bx('paper', [0.0, 0.0215, -0.05], [0.07, 0.0006, 0.01], '#c8b890');
  },
  hairdryer() {
    xf(
      () => {
        const c = '#c88a9a';
        // Barrel along +Z, handle down.
        rod('plastic', [0, 0.17, -0.07], [0, 0.17, 0.08], 0.042, 0.038, c, 16);
        rod('plastic', [0, 0.17, 0.08], [0, 0.17, 0.13], 0.03, 0.022, c, 14);
        rod('plastic', [0, 0.17, 0.13], [0, 0.17, 0.132], 0.02, 0.02, '#1a1a1a', 12);
        rod('plastic', [0, 0.17, -0.07], [0, 0.17, -0.075], 0.036, 0.036, '#3a3a3a', 14);
        if (hi()) for (const z of [-0.06, -0.05]) band('plastic', 0, 0, 0, 0.0425, 0.004, '#a87080', 16, PI * 2, 0, [PI / 2, 0, 0], [0, 0.17, z]);
        rb('plastic', [0, 0.08, -0.03], [0.034, 0.14, 0.045], 0.014, c, [-0.2, 0, 0], 2);
        rb('plastic', [0, 0.11, -0.006], [0.012, 0.02, 0.01], 0.003, '#e0e0e0', [-0.2, 0, 0]);
      },
      [0, 0.042, 0],
      [0, 0, PI / 2],
    );
    cord([-0.01, 0.01, -0.035], [-0.02, 0.004, -0.25], 0.0035, '#d8d0d0', 0.06, 1.5);
  },
  // ------------------------------------------------------------ tools
  screwdriver() {
    xf(
      () => {
        lathe('plastic', [[0, 0], [0.012, 0.002], [0.014, 0.01, '#c8a028'], [0.014, 0.045, K.plBlack], [0.014, 0.075, '#c8a028'], [0.0125, 0.085], [0.008, 0.095], [0, 0.096]], [0, 0, 0], '#c8a028', 12);
        rod('metal', [0, 0.095, 0], [0, 0.2, 0], 0.003, 0.003, K.chrome, 6);
        bx('metal', [0, 0.205, 0], [0.007, 0.012, 0.0015], K.chrome);
      },
      [0, 0.014, 0],
      [0, 0.3, -PI / 2 + 0.05],
    );
  },
  claw_hammer() {
    xf(
      () => {
        // Built standing: handle down −Y, head across Z at the top.
        rb('wood', [0, 0.14, 0], [0.024, 0.28, 0.032], 0.01, '#8a6a44', undefined, 2);
        rb('metal', [0, 0.295, 0.035], [0.024, 0.026, 0.07], 0.005, K.steelD);
        rod('metal', [0, 0.295, 0.07], [0, 0.295, 0.085], 0.015, 0.016, K.steelD, 12);
        slb('metal', roundPoly([[-0.005, 0.282], [-0.03, 0.28], [-0.06, 0.265], [-0.085, 0.24], [-0.08, 0.258], [-0.055, 0.29], [-0.03, 0.305], [-0.005, 0.308]], 0.004), 0.022, K.steelD);
        if (hi()) bx('metal', [0, 0.27, -0.06], [0.004, 0.03, 0.02], '#2a2a2a', [0.8, 0, 0]);
        if (hi()) bx('rubber', [0, 0.06, 0], [0.026, 0.06, 0.034], '#3a2a1e');
      },
      [0, 0.016, 0],
      [0, 0, PI / 2],
    );
  },
  rusty_wrench() {
    xf(
      () => {
        slb('metal', roundPoly([[-0.09, -0.008], [0.06, -0.006], [0.075, -0.013], [0.1, -0.016], [0.112, -0.005], [0.098, -0.005], [0.095, 0.004], [0.112, 0.005], [0.1, 0.016], [0.075, 0.013], [0.06, 0.006], [-0.09, 0.008]], 0.003), 0.008, K.rust);
        torus('metal', [0, 0, -0.1], 0.013, 0.0055, K.rust, [0, PI / 2, 0], 14, PI * 2, 5);
      },
      [0, 0.004, 0],
      [0, 0, PI / 2],
    );
    weather(K.rust);
  },
  pliers() {
    const st = '#7a7c78';
    for (const s of [-1, 1]) {
      xf(
        () => {
          slb('metal', roundPoly([[0.0, -0.006], [0.06, -0.004], [0.07, 0.0], [0.06, 0.004], [0.0, 0.006], [-0.01, 0.0]], 0.002), 0.007, st);
          slb('rubber', roundPoly([[-0.01, -0.007], [-0.12, -0.006], [-0.125, 0.0], [-0.12, 0.006], [-0.01, 0.007]], 0.003), 0.012, s > 0 ? '#a83a2a' : '#a83a2a');
        },
        [0, 0.006 + (s > 0 ? 0.007 : 0), 0],
        [0, s * 0.12, PI / 2],
      );
    }
    cyl('metal', 0, 0.0, 0, 0.008, 0.02, K.chrome, 10);
  },
  hand_drill() {
    xf(
      () => {
        const st = '#5a6a5a';
        // Frame along Y: chuck at the bottom, handle on top.
        rod('metal', [0, 0, 0], [0, 0.22, 0], 0.007, 0.007, st, 8);
        lathe('metal', [[0, -0.05], [0.004, -0.05], [0.01, -0.03], [0.012, 0], [0.008, 0.01], [0, 0.01]], [0, 0, 0], K.chrome, 12);
        rod('metal', [0, -0.05, 0], [0, -0.09, 0], 0.003, 0.002, K.steel, 6);
        lathe('wood', [[0, 0.22], [0.016, 0.225], [0.019, 0.26], [0.016, 0.3], [0, 0.305]], [0, 0, 0], '#8a5a3a', 12);
        // Drive wheel with a crank.
        gear('metal', [0.045, 0.13, 0.012], 0.05, 0.046, 0.0, 28, 0.008, '#8a3a2a', [0, 0, 0]);
        if (hi()) for (let i = 0; i < 4; i++) bx('metal', [0.045, 0.13, 0.017], [0.08, 0.006, 0.002], '#6a2a20', [0, 0, (i * PI) / 4]);
        rod('metal', [0.045, 0.13, 0.016], [0.045 + 0.035, 0.13 - 0.02, 0.03], 0.004, 0.004, st, 6);
        rod('wood', [0.08, 0.11, 0.03], [0.08, 0.11, 0.07], 0.008, 0.008, '#8a5a3a', 8);
        gear('metal', [0.0, 0.08, 0.012], 0.014, 0.011, 0, 10, 0.008, K.steel, [PI / 2, 0, 0]);
        // Side handle.
        rod('wood', [0, 0.17, 0], [-0.08, 0.17, 0], 0.009, 0.011, '#8a5a3a', 8);
      },
      [0, 0.02, 0],
      [0, 0.4, PI / 2],
    );
  },
  screw_box() {
    cardBox(0.08, 0.04, 0.06, '#b89a6a', '#3a5a8a', true);
    // A mound of screws.
    lathe('metal', [[0, 0.03], [0.03, 0.03], [0.02, 0.036], [0, 0.038]], [0, 0, 0], '#6a6a64', 10, undefined, [1.2, 1, 0.9]);
    const n = hi() ? 14 : 6;
    for (let i = 0; i < n; i++) {
      const a = i * 2.4,
        r = 0.006 + (i % 5) * 0.0055;
      const x = Math.cos(a) * r * 1.2,
        z = Math.sin(a) * r * 0.85;
      const y = 0.039 - r * 0.2;
      on('metal').tube(x, y, z, 0.0045, 0.004, 0.003, i % 3 ? K.chrome : K.brass, { rot: [Math.sin(i) * 0.4, 0, Math.cos(i) * 0.4] }, 7);
    }
    if (hi()) {
      rod('metal', [0.05, 0.003, 0.02], [0.08, 0.003, 0.03], 0.002, 0.0015, K.chrome, 5);
      rod('metal', [0.05, 0.003, 0.02], [0.048, 0.003, 0.019], 0.0045, 0.0045, K.chrome, 7);
    }
  },
  coil_spring() {
    sweep('metal', helix([0, 0.004, 0], [0, 1, 0], 0.032, 0.12, 6, 8), 0.0045, '#6a6a68', 5, 1);
    weather(K.rust);
    torus('metal', [0, 0.004, 0], 0.032, 0.0045, '#6a6a68', [PI / 2, 0, 0], 14, PI * 2, 5);
    torus('metal', [0, 0.124, 0], 0.032, 0.0045, '#6a6a68', [PI / 2, 0, 0], 14, PI * 2, 5);
  },
  padlock() {
    blotch(() => rb('metal', [0, 0.032, 0], [0.055, 0.064, 0.026], 0.006, K.brass, undefined, 2), '#5a6a4a', 60, 0.35);
    torus('metal', [0, 0.08, 0], 0.017, 0.0045, K.chrome, [0, 0, 0], 12, PI, 6);
    rod('metal', [0.017, 0.06, 0], [0.017, 0.08, 0], 0.0045, 0.0045, K.chrome, 8);
    rod('metal', [-0.017, 0.064, 0], [-0.017, 0.08, 0], 0.0045, 0.0045, K.chrome, 8);
    bx('metal', [0, 0.022, 0.0132], [0.006, 0.014, 0.001], '#1a1a1a');
    if (hi()) xf(() => cyl('metal', 0, 0, 0, 0.0048, 0.001, '#1a1a1a', 8), [0, 0.03, 0.013], [PI / 2, 0, 0]);
  },
  flashlight() {
    xf(
      () => {
        lathe(
          'metal',
          [
            [0, 0, '#2a2a2a'],
            [0.014, 0],
            [0.015, 0.004, '#3a3a40'],
            [0.015, 0.02, '#2a2a2e'],
            [0.015, 0.11, '#3a3a40'],
            [0.016, 0.12],
            [0.022, 0.14],
            [0.023, 0.16],
            [0.021, 0.161],
          ],
          [0, 0, 0],
          '#3a3a40',
          14,
        );
        if (hi()) for (let i = 0; i < 6; i++) band('metal', 0, 0.03 + i * 0.012, 0, 0.0153, 0.004, '#1e1e22', 14);
        cyl('glass', 0, 0.152, 0, 0.0205, 0.004, '#f0eedc', 14);
        cyl('metal', 0, 0.148, 0, 0.012, 0.006, K.chrome, 10, 0.02);
        rb('rubber', [0, 0.12, 0.016], [0.01, 0.018, 0.006], 0.003, '#8a2a20');
      },
      [0, 0.023, 0],
      [0, 0.3, -PI / 2 + 0.05],
    );
  },
  spark_plug() {
    xf(
      () => {
        lathe('metal', [[0, 0], [0.007, 0], [0.007, 0.018]], [0, 0, 0], '#8a8a88', 10);
        if (hi()) for (let i = 0; i < 5; i++) band('metal', 0, 0.002 + i * 0.0035, 0, 0.0074, 0.0015, '#6a6a68', 10);
        rod('metal', [0, 0, 0.0], [0.0, -0.006, 0.0], 0.0015, 0.0015, '#6a6a68', 4);
        facet('metal', 6, [0, 0.024, 0], 0.011, 0.011, 0.012, K.chrome);
        lathe('ceramic', [[0.009, 0.03], [0.008, 0.04], [0.0075, 0.06], [0.0065, 0.064], [0.0075, 0.068], [0.0065, 0.072], [0.005, 0.078], [0, 0.078]], [0, 0, 0], '#e6e2d8', 12);
        rod('metal', [0, 0.078, 0], [0, 0.088, 0], 0.003, 0.003, K.chrome, 6);
      },
      [0, 0.011, 0],
      [0, -0.6, -PI / 2],
    );
  },
  // ------------------------------------------------------------ electronics & gadgets
  circuit_board() {
    blotch(() => bx('plastic', [0, 0.0008, 0], [0.16, 0.0016, 0.1], '#2e5a3a'), '#4a4a2a', 30, 0.5);
    rb('plastic', [-0.03, 0.004, 0.0], [0.04, 0.005, 0.03], 0.001, '#1a1a1a');
    rb('plastic', [0.035, 0.0035, -0.025], [0.025, 0.004, 0.015], 0.001, '#1a1a1a');
    rb('plastic', [0.035, 0.0035, 0.018], [0.02, 0.004, 0.02], 0.001, '#1a1a1a');
    if (hi()) {
      for (let i = 0; i < 8; i++) bx('metal', [-0.048 + i * 0.005, 0.0018, 0.019], [0.0012, 0.0005, 0.008], K.chrome);
      for (let i = 0; i < 6; i++) bx('metal', [-0.07 + i * 0.012, 0.0017, -0.04], [0.008, 0.0003, 0.0012], '#b0a060');
      for (let i = 0; i < 5; i++) bx('metal', [0.06, 0.0017, -0.04 + i * 0.02], [0.0012, 0.0003, 0.012], '#b0a060');
    }
    for (const [x, z, r, h, c] of [
      [0.065, 0.035, 0.005, 0.012, '#2a3a6a'],
      [0.05, 0.04, 0.004, 0.009, '#2a3a6a'],
      [-0.065, -0.03, 0.006, 0.014, '#1a1a1a'],
    ] as [number, number, number, number, string][])
      cyl('plastic', x, 0.0016, z, r, h, c, 10);
    bx('metal', [0, 0.0012, 0.049], [0.12, 0.0024, 0.003], '#b8a050');
  },
  old_phone() {
    rb('plastic', [0, 0.0045, 0], [0.072, 0.009, 0.148], 0.008, '#2a2a2e', undefined, 2);
    bx('glass', [0, 0.0091, 0.003], [0.064, 0.0006, 0.128], '#1e2a32');
    // Cracks as pale streaks.
    if (hi()) {
      bx('glass', [0.01, 0.0096, 0.02], [0.002, 0.0003, 0.08], '#8a9aa0', [0, 0.5, 0]);
      bx('glass', [-0.01, 0.0096, 0.0], [0.002, 0.0003, 0.05], '#8a9aa0', [0, -0.9, 0]);
    }
    if (hi()) bx('metal', [0.0, 0.0094, -0.067], [0.012, 0.0004, 0.0016], '#111111');
  },
  keyboard() {
    const W = 0.44,
      D = 0.15;
    rb('plastic', [0, 0.012, 0], [W, 0.024, D], 0.006, '#c8c0a8', [0.04, 0, 0]);
    const rows = hi() ? 5 : 3;
    const key = 0.016;
    for (let r = 0; r < rows; r++) {
      const z = -0.05 + (r * 0.1) / (rows - 1);
      const y = 0.024 + 0.003 - z * 0.04;
      if (!hi()) {
        bx('plastic', [-0.03, y, z], [0.34, 0.008, key * 1.1], '#b8b098');
        continue;
      }
      if (r === rows - 1) {
        bx('plastic', [-0.03, y, z], [0.12, 0.008, key], '#b8b098');
        for (const x of [-0.16, -0.135, 0.06, 0.085]) bx('plastic', [x, y, z], [key, 0.008, key], '#b8b098');
      } else for (let i = 0; i < 14; i++) bx('plastic', [-0.17 + i * 0.0195 + (r % 2) * 0.005, y, z], [key, 0.008, key], '#b8b098');
    }
    // Arrow block and numpad hint.
    if (hi())
      for (let i = 0; i < 3; i++)
        for (let j = 0; j < 4; j++) bx('plastic', [0.15 + i * 0.0195, 0.03 - (-0.05 + j * 0.025) * 0.04, -0.05 + j * 0.025], [key, 0.008, key], '#a8a088');
    cord([-0.2, 0.01, -0.07], [-0.32, 0.004, -0.2], 0.003, '#c8c0a8', 0.05);
  },
  headphones() {
    // Standing on both ear cups, band arching over.
    const r = 0.085;
    torus('plastic', [0, 0.07, 0], r, 0.007, K.plBlack, [0, 0, 0], 18, PI, 5);
    torus('cloth', [0, 0.07, 0], r - 0.007, 0.005, '#3a3a3a', [0, 0, 0], 14, PI * 0.6, 4);
    for (const s of [-1, 1]) {
      rod('metal', [s * r, 0.07, 0], [s * r, 0.05, 0], 0.003, 0.003, K.chrome, 6);
      xf(
        () => {
          lathe('plastic', [[0, 0], [0.035, 0], [0.042, 0.006], [0.043, 0.02], [0.04, 0.026]], [0, 0, 0], '#3a3a3e', 16);
          torus('rubber', [0, 0.028, 0], 0.033, 0.009, '#1e1e20', [PI / 2, 0, 0], 16, PI * 2, 6);
        },
        [s * (r + 0.015), 0.045, 0],
        [0, 0, (s * PI) / 2],
      );
    }
    cord([0.1, 0.01, 0.02], [0.2, 0.004, 0.15], 0.0022, '#1a1a1a', 0.06);
  },
  camera() {
    rb('plastic', [0, 0.045, 0], [0.14, 0.08, 0.05], 0.008, '#222224', undefined, 2);
    rb('metal', [0, 0.087, 0], [0.135, 0.012, 0.045], 0.004, '#a8aaa8');
    // Prism hump.
    rb('metal', [0, 0.098, -0.002], [0.05, 0.03, 0.04], 0.006, '#a8aaa8');
    bx('plastic', [0, 0.06, 0.02], [0.03, 0.05, 0.03], '#222224');
    // Lens barrel.
    rod('metal', [0, 0.045, 0.025], [0, 0.045, 0.07], 0.028, 0.026, '#1a1a1a', 16);
    if (hi()) for (const z of [0.035, 0.05]) rod('metal', [0, 0.045, z], [0, 0.045, z + 0.006], 0.0285, 0.0285, '#5a5a5a', 16);
    rod('metal', [0, 0.045, 0.07], [0, 0.045, 0.073], 0.024, 0.024, K.chrome, 16);
    rod('glass', [0, 0.045, 0.072], [0, 0.045, 0.075], 0.02, 0.016, '#4a5a6a', 14);
    // Dials and strap lugs.
    cyl('metal', 0.045, 0.093, 0, 0.009, 0.006, K.chrome, 10);
    cyl('metal', -0.045, 0.093, 0, 0.01, 0.005, K.chrome, 10);
    cyl('metal', 0.03, 0.093, 0.01, 0.004, 0.006, K.chrome, 8);
    sweep('cloth', [[-0.07, 0.07, 0], [-0.1, 0.03, 0.02], [-0.12, 0.004, 0.08], [-0.05, 0.004, 0.14], [0.06, 0.004, 0.13], [0.11, 0.01, 0.05], [0.07, 0.07, 0]], 0.003, '#5a3a2a', 4, 3);
  },
  binoculars() {
    const body = '#2c2c2a';
    for (const s of [-1, 1]) {
      rb('rubber', [s * 0.04, 0.035, -0.01], [0.045, 0.06, 0.07], 0.012, body);
      rod('rubber', [s * 0.05, 0.03, 0.02], [s * 0.05, 0.03, 0.085], 0.03, 0.032, body, 16);
      rod('metal', [s * 0.05, 0.03, 0.085], [s * 0.05, 0.03, 0.09], 0.032, 0.032, '#5a5a58', 16);
      rod('glass', [s * 0.05, 0.03, 0.088], [s * 0.05, 0.03, 0.091], 0.026, 0.026, '#4a6a7a', 16);
      rod('rubber', [s * 0.03, 0.045, -0.045], [s * 0.03, 0.045, -0.075], 0.014, 0.016, '#1a1a1a', 12);
    }
    rod('metal', [-0.03, 0.06, -0.03], [0.03, 0.06, -0.03], 0.007, 0.007, '#5a5a58', 8);
    cyl('metal', 0, 0.06, -0.03, 0.009, 0.01, '#3a3a3a', 10);
  },
  vacuum_tube() {
    lathe('plastic', [[0, 0], [0.016, 0], [0.017, 0.004], [0.016, 0.012], [0, 0.012]], [0, 0, 0], '#2a2018', 12);
    lathe('glass', [[0.014, 0.012], [0.015, 0.02], [0.016, 0.06], [0.014, 0.072], [0.009, 0.078, '#4a5050'], [0, 0.08]], [0, 0, 0], '#d8e0e0', 14);
    if (hi()) {
      bx('metal', [0, 0.04, 0], [0.012, 0.03, 0.006], '#6a6a6a');
      rod('metal', [0, 0.012, 0.003], [0, 0.065, 0.003], 0.0006, 0.0006, '#8a8a8a', 3);
      bx('metal', [0, 0.06, 0], [0.016, 0.002, 0.012], '#8a8a8a');
    }
  },
  solar_cell() {
    const W = 0.36,
      D = 0.26;
    rb('metal', [0, 0.012, 0], [W, 0.024, D], 0.003, K.alu);
    bx('glass', [0, 0.0235, 0], [W - 0.016, 0.002, D - 0.016], '#1e2e4e');
    for (let i = 1; i < 6; i++) bx('glass', [-W / 2 + 0.008 + (i * (W - 0.016)) / 6, 0.0248, 0], [0.002, 0.0006, D - 0.016], '#8a9ab0');
    for (let i = 1; i < 4; i++) bx('glass', [0, 0.0248, -D / 2 + 0.008 + (i * (D - 0.016)) / 4], [W - 0.016, 0.0006, 0.002], '#8a9ab0');
    // A cracked corner.
    if (hi()) {
      bx('glass', [0.11, 0.0252, 0.07], [0.002, 0.0004, 0.08], '#c8d4e0', [0, 0.6, 0]);
      bx('glass', [0.12, 0.0252, 0.06], [0.002, 0.0004, 0.06], '#c8d4e0', [0, -0.4, 0]);
    }
    cord([-W / 2, 0.006, 0.05], [-W / 2 - 0.12, 0.004, 0.1], 0.003, '#1a1a1a', 0.03);
  },
  fan_motor() {
    const c = '#4a5e52';
    xf(
      () => {
        lathe('metal', [[0, 0, K.steelD], [0.05, 0], [0.055, 0.01, c], [0.055, 0.11], [0.05, 0.12, K.steelD], [0.02, 0.125], [0, 0.125]], [0, 0, 0], c, 18);
        if (hi()) for (let i = 0; i < 5; i++) band('metal', 0, 0.025 + i * 0.016, 0, 0.0575, 0.005, '#3a4a40', 18);
        rod('metal', [0, 0.125, 0], [0, 0.17, 0], 0.006, 0.006, K.chrome, 8);
        if (hi()) band('metal', 0, 0.112, 0, 0.051, 0.006, K.copper, 18);
      },
      [-0.06, 0.06, 0],
      [0, 0, -PI / 2],
    );
    // Feet and terminal box.
    bx('metal', [0, 0.004, 0], [0.09, 0.008, 0.12], c);
    for (const z of [-0.04, 0.04]) bx('metal', [0, 0.015, z], [0.08, 0.025, 0.01], c);
    rb('metal', [0, 0.12, 0], [0.04, 0.02, 0.035], 0.004, '#3a4a40');
    sweep('rubber', [[0.015, 0.125, 0.015], [0.03, 0.13, 0.05], [0.05, 0.02, 0.09], [0.09, 0.004, 0.1]], 0.003, '#8a2a20', 4, 3);
    sweep('rubber', [[0.005, 0.125, 0.015], [0.02, 0.128, 0.055], [0.035, 0.02, 0.1], [0.07, 0.004, 0.12]], 0.003, '#1a1a1a', 4, 3);
  },
  game_cartridge() {
    rb('plastic', [0, 0.008, 0], [0.11, 0.016, 0.12], 0.004, '#8a8a88');
    bx('paper', [0, 0.0163, 0.012], [0.08, 0.0008, 0.07], '#4a6aa0');
    if (hi()) {
      bx('paper', [0, 0.0167, 0.035], [0.07, 0.0004, 0.014], '#d0b040');
      ball('paper', [0.01, 0.0167, 0.0], 0.016, '#a83a2a', [1, 0.02, 1], 8);
      for (let i = 0; i < 5; i++) bx('plastic', [0, 0.0164, -0.035 - i * 0.004], [0.09, 0.0008, 0.0015], '#6a6a68');
    }
    bx('metal', [0, 0.008, -0.0605], [0.09, 0.004, 0.002], '#b8a050');
  },
  dice_pair() {
    const die = (at: V3, rot: number) => {
      xf(
        () => {
          rb('plastic', [0, 0.008, 0], [0.016, 0.016, 0.016], 0.003, '#e0dcd0');
          // Pips on the visible faces: top 5, front 2, right 3.
          const pip = (p: V3, n: V3) => disc('plastic', [p[0] + n[0] * 0.0002, p[1] + n[1] * 0.0002, p[2] + n[2] * 0.0002], 0.0016, '#1a1a1a', 6, n[1] ? [-PI / 2, 0, 0] : n[0] ? [0, PI / 2, 0] : [0, 0, 0]);
          for (const [x, z] of [[0, 0], [-0.004, -0.004], [0.004, 0.004], [-0.004, 0.004], [0.004, -0.004]]) pip([x!, 0.016, z!], [0, 1, 0]);
          for (const [x, y] of [[-0.004, 0.012], [0.004, 0.004]]) pip([x!, y!, 0.008], [0, 0, 1]);
          for (const [z, y] of [[-0.004, 0.012], [0, 0.008], [0.004, 0.004]]) pip([0.008, y!, z!], [1, 0, 0]);
        },
        at,
        [0, rot, 0],
      );
    };
    die([-0.012, 0, 0], 0.3);
    die([0.013, 0, 0.006], -0.5);
  },
  chess_set() {
    const S = 0.3;
    bx('wood', [0, 0.008, 0], [S + 0.02, 0.016, S + 0.02], '#5a3a24');
    const b = on('wood');
    const cs = S / 8;
    const lite = new THREE.Color('#c8aa7a'),
      dark = new THREE.Color('#4a2e1c');
    for (let i = 0; i < 8; i++)
      for (let j = 0; j < 8; j++) {
        const x0 = -S / 2 + i * cs,
          z0 = -S / 2 + j * cs,
          y = 0.0162;
        b.quad([x0, y, z0 + cs], [x0 + cs, y, z0 + cs], [x0 + cs, y, z0], [x0, y, z0], [0, 1, 0], [[0, 0], [1, 0], [1, 1], [0, 1]], (i + j) % 2 ? lite : dark);
      }
    const pawn: LP[] = [[0, 0], [0.011, 0], [0.011, 0.004], [0.007, 0.008], [0.004, 0.022], [0.007, 0.024], [0.0065, 0.03], [0.004, 0.036], [0, 0.037]];
    const king: LP[] = [[0, 0], [0.013, 0], [0.013, 0.005], [0.008, 0.01], [0.005, 0.04], [0.009, 0.044], [0.006, 0.058], [0.003, 0.062], [0.003, 0.068], [0, 0.07]];
    const rook: LP[] = [[0, 0], [0.012, 0], [0.012, 0.005], [0.008, 0.01], [0.008, 0.03], [0.011, 0.033], [0.011, 0.042], [0, 0.042]];
    const pieces: [LP[], number, number, boolean][] = [
      [king, 0.5, 3.5, true],
      [rook, -2.5, 3.5, true],
      [pawn, 0.5, 2.5, true],
      [pawn, -1.5, 2.5, true],
      [pawn, 1.5, 1.5, true],
      [king, -0.5, -3.5, false],
      [pawn, -0.5, -2.5, false],
      [pawn, 2.5, -1.5, false],
      [rook, 3.5, -3.5, false],
    ];
    for (const [pr, i, j, w] of pieces.slice(0, hi() ? 9 : 5)) lathe('wood', pr, [i * cs, 0.0162, j * cs], w ? '#d8c8a0' : '#2a1e16', 6);
    // A toppled pawn.
    lathe('wood', pawn, [-0.08, 0.0162 + 0.009, -0.05], '#d8c8a0', 6, [0, 0, PI / 2]);
  },
  globe() {
    lathe('wood', [[0, 0], [0.06, 0], [0.062, 0.01], [0.04, 0.02], [0.012, 0.03], [0.01, 0.06], [0, 0.06]], [0, 0, 0], '#5a3a24', 16);
    const c: V3 = [0, 0.17, 0];
    const tilt: V3 = [0, 0, 0.41];
    torus('metal', c, 0.112, 0.003, K.brass, [0, 0, 0.41 + PI / 2], 20, PI * 1.25, 4);
    xf(() => rod('metal', [0, -0.12, 0], [0, 0.12, 0], 0.0025, 0.0025, K.brass, 5), c, tilt);
    rod('metal', [0, 0.06, 0], [0.03, 0.07, 0], 0.004, 0.004, K.brass, 6);
    // Sphere painted with faded continents.
    paint(
      () => ball('plastic', c, 0.1, '#5a7a8a', undefined, 18, tilt),
      (p, n, col) => {
        const v = nz(n.x * 3.1 + 1, n.y * 2.7, n.z * 3.3 + 2) + 0.3 * nz(n.x * 7, n.y * 7 + 3, n.z * 7);
        if (v > 0.15) col.set(v > 0.45 ? '#a89a6a' : '#8a9a6a');
        if (Math.abs(n.y) > 0.92) col.set('#d8d8d0');
        void p;
      },
    );
  },
  wall_clock() {
    lathe('plastic', [[0, 0], [0.14, 0], [0.15, 0.01], [0.15, 0.04], [0.145, 0.045], [0.135, 0.04], [0.135, 0.035], [0, 0.035]], [0, 0, 0], '#3a2a20', 24);
    cyl('paper', 0, 0.035, 0, 0.134, 0.001, '#e0d8c0', 24);
    if (hi())
      for (let i = 0; i < 12; i++) {
        const a = (i / 12) * PI * 2;
        bx('paper', [Math.sin(a) * 0.115, 0.0362, Math.cos(a) * 0.115], [i % 3 ? 0.004 : 0.008, 0.0006, i % 3 ? 0.012 : 0.02], '#1a1a1a', [0, a, 0]);
      }
    bx('metal', [0.0, 0.037, 0.035], [0.006, 0.001, 0.075], '#1a1a1a', [0, -0.5, 0]);
    bx('metal', [0.0, 0.038, -0.03], [0.004, 0.001, 0.1], '#1a1a1a', [0, 0.3, 0]);
    cyl('metal', 0, 0.035, 0, 0.006, 0.005, '#1a1a1a', 8);
    cyl('glass', 0, 0.04, 0, 0.136, 0.004, '#d8e4e4', 24, 0.13);
  },
  pocket_watch() {
    lathe('metal', [[0, 0], [0.022, 0], [0.025, 0.004], [0.025, 0.008], [0.023, 0.011], [0.021, 0.01], [0, 0.01]], [0, 0, 0], '#b8984a', 18);
    cyl('paper', 0, 0.0095, 0, 0.0205, 0.0008, '#e8e0cc', 16);
    if (hi())
      for (let i = 0; i < 12; i++) {
        const a = (i / 12) * PI * 2;
        bx('paper', [Math.sin(a) * 0.017, 0.0105, Math.cos(a) * 0.017], [0.001, 0.0003, 0.003], '#2a2a2a', [0, a, 0]);
      }
    bx('metal', [0.003, 0.0107, 0.004], [0.0012, 0.0004, 0.012], '#1a1a1a', [0, 0.6, 0]);
    bx('metal', [-0.002, 0.0109, -0.006], [0.001, 0.0004, 0.016], '#1a1a1a', [0, -0.3, 0]);
    lathe('glass', [[0.021, 0.0098], [0.018, 0.0115], [0, 0.0125]], [0, 0, 0], '#e0e8e8', 16);
    // Crown, bow and chain.
    rod('metal', [0, 0.006, -0.025], [0, 0.006, -0.03], 0.003, 0.003, '#b8984a', 8);
    torus('metal', [0, 0.006, -0.036], 0.006, 0.0012, '#b8984a', [PI / 2, 0, 0], 12, PI * 2, 4);
    if (hi()) sweep('metal', [[0, 0.002, -0.042], [0.02, 0.0015, -0.06], [0.05, 0.0015, -0.055], [0.06, 0.0015, -0.03], [0.045, 0.0015, -0.01]], 0.0014, '#a8884a', 3, 3);
  },
  harmonica() {
    rb('wood', [0, 0.009, 0], [0.1, 0.008, 0.024], 0.001, '#8a6a44');
    rb('metal', [0, 0.0155, 0], [0.104, 0.005, 0.026], 0.002, K.chrome);
    rb('metal', [0, 0.0025, 0], [0.104, 0.005, 0.026], 0.002, K.chrome);
    if (hi()) for (let i = 0; i < 10; i++) bx('wood', [-0.045 + i * 0.01, 0.009, 0.0121], [0.005, 0.0045, 0.001], '#1a1410');
    if (hi()) bx('metal', [0.0, 0.0182, 0], [0.06, 0.0004, 0.012], '#8a8a88');
  },
  cigarettes() {
    bx('paper', [0, 0.0425, 0], [0.056, 0.085, 0.022], '#e0dccc');
    bx('paper', [0, 0.05, 0.0112], [0.0565, 0.05, 0.0008], '#9a2a28');
    if (hi()) bx('paper', [0, 0.06, 0.0118], [0.03, 0.012, 0.0006], '#d8c070');
    // Flip lid open with three cigarettes peeking out.
    xf(() => bx('paper', [0, 0.0, -0.011], [0.056, 0.003, 0.022], '#e0dccc'), [0, 0.085, 0.011], [-1.9, 0, 0]);
    for (const x of [-0.016, 0, 0.016]) {
      rod('paper', [x, 0.07, -0.003], [x, 0.095 + Math.abs(x) * 0.5, -0.003], 0.004, 0.004, '#c08a4a', 7);
    }
  },
  conch_shell() {
    xf(
      () => {
        // Tapered spiral body, apex towards +Y, with knobs on the shoulder.
        lathe('ceramic', [[0, 0, '#b89070'], [0.012, 0.012], [0.028, 0.05, '#e0c8a0'], [0.046, 0.1], [0.056, 0.13, '#c89c74'], [0.05, 0.148, '#e0c8a0'], [0.034, 0.162], [0.024, 0.178, '#c89c74'], [0.012, 0.198, '#e0c8a0'], [0, 0.215]], [0, 0, 0], '#e0c8a0', 14);
        for (let i = 0; i < 7; i++) {
          const a = (i / 7) * PI * 2;
          rod('ceramic', [Math.cos(a) * 0.05, 0.135, Math.sin(a) * 0.05], [Math.cos(a) * 0.068, 0.142, Math.sin(a) * 0.068], 0.008, 0.002, '#d8bc94', 5);
        }
        sweep('ceramic', helix([0, 0.15, 0], [0, 1, 0], 0.03, 0.06, 2.5, 8).map((p, i, a) => {
          const t = i / (a.length - 1);
          return [p[0] * (1 - t * 0.7), p[1], p[2] * (1 - t * 0.7)] as V3;
        }), 0.005, '#c09870', 4, 1);
        // Flared pink lip around the aperture.
        ball('ceramic', [0, 0.08, 0.035], 0.05, '#e09a84', [0.6, 1.15, 0.4], 10);
        ball('ceramic', [0, 0.08, 0.052], 0.036, '#a85a4a', [0.42, 0.95, 0.12], 8);
      },
      [0, 0.06, 0],
      [-0.7, 0, -PI / 2 + 0.1],
    );
  },
  ship_bell() {
    paint(
      () => {
        lathe('metal', [[0, 0.17], [0.03, 0.168], [0.05, 0.15], [0.058, 0.1], [0.07, 0.04], [0.088, 0.01], [0.092, 0.0], [0.085, 0.0], [0.08, 0.008], [0.064, 0.04], [0.052, 0.1], [0.045, 0.15], [0, 0.16]], [0, 0, 0], '#a8803a', 20);
        lathe('metal', [[0, 0.17], [0.014, 0.172], [0.014, 0.19], [0, 0.192]], [0, 0, 0], '#a8803a', 10);
        torus('metal', [0, 0.205, 0], 0.016, 0.005, '#a8803a', [0, 0, 0], 12, PI * 2, 6);
      },
      (p, _n, c) => {
        const v = nz(p.x * 30, p.y * 30 + 1, p.z * 30);
        if (v > 0.35) c.lerp(new THREE.Color('#4a7a62'), Math.min(1, (v - 0.35) * 3) * 0.8);
      },
    );
    if (hi()) band('metal', 0, 0.035, 0, 0.073, 0.006, '#8a6a2a', 20);
    // Clapper rope.
    sweep('cloth', [[0, 0.04, 0.07], [0.02, 0.02, 0.1], [0.04, 0.004, 0.14], [0.08, 0.004, 0.16]], 0.005, '#b8a080', 5, 3);
  },
  pulley_block() {
    xf(
      () => {
        // Built upright: hook on top, rope through the sheave.
        rb('wood', [0, 0.06, 0], [0.05, 0.1, 0.075], 0.02, '#7a5a3a', undefined, 2);
        for (const s of [-1, 1]) bx('metal', [s * 0.026, 0.06, 0], [0.003, 0.11, 0.02], K.steelD);
        rod('metal', [0, 0.06, -0.041], [0, 0.06, 0.041], 0.016, 0.016, K.steel, 14);
        rod('metal', [-0.03, 0.06, 0], [0.03, 0.06, 0], 0.005, 0.005, K.steel, 8);
        cyl('metal', 0, 0.11, 0, 0.01, 0.025, K.steelD, 8);
        torus('metal', [0, 0.155, 0], 0.02, 0.0055, K.steelD, [0, 0, 0], 12, PI * 1.6, 5);
        sweep('cloth', [[0, 0.06, 0.06], [0, 0.0, 0.1], [0, -0.06, 0.12]], 0.007, '#b89a6a', 5, 3);
        sweep('cloth', [[0, 0.06, -0.06], [0, 0.0, -0.08], [0, -0.07, -0.06]], 0.007, '#b89a6a', 5, 3);
      },
      [0, 0.028, 0],
      [0, 0.2, PI / 2],
    );
  },
  nail_jar() {
    lathe('glass', [[0, 0.004], [0.04, 0], [0.044, 0.006], [0.044, 0.11], [0.038, 0.12], [0.034, 0.125], [0.034, 0.135], [0, 0.134]], [0, 0, 0], '#c8d4cc', 18);
    lathe('metal', [[0.035, 0.124], [0.036, 0.126], [0.036, 0.142], [0.033, 0.145], [0, 0.145]], [0, 0, 0], '#6a5a4a', 18);
    // Rusty nails filling it two-thirds.
    lathe('metal', [[0, 0.004], [0.04, 0.004], [0.041, 0.07], [0.02, 0.078], [0, 0.08]], [0, 0, 0], '#5a4a3a', 14);
    if (hi())
      for (let i = 0; i < 7; i++) {
        const a = i * 0.9,
          r = 0.012 + (i % 3) * 0.008;
        const p: V3 = [Math.cos(a) * r, 0.07, Math.sin(a) * r];
        const q: V3 = [p[0] + Math.cos(a + 1.5) * 0.02, 0.085, p[2] + Math.sin(a + 1.5) * 0.02];
        rod('metal', p, q, 0.0012, 0.0012, '#7a6a5a', 4);
        rod('metal', q, [q[0], q[1] + 0.001, q[2]], 0.0028, 0.0028, '#7a6a5a', 6);
      }
  },
  sewing_kit() {
    // Round tin with a printed lid, spools and scissors beside it.
    lathe('metal', [[0, 0], [0.07, 0], [0.072, 0.005], [0.072, 0.04], [0.074, 0.042], [0.074, 0.046], [0.07, 0.048], [0, 0.048]], [0, 0, 0], '#3a5a7a', 22);
    cyl('paper', 0, 0.0481, 0, 0.06, 0.0005, '#c8b890', 20);
    if (hi()) for (const [x, z, c] of [[0.02, 0.01, '#a84a4a'], [-0.025, -0.01, '#d8a040'], [0.0, -0.03, '#6a8a5a']] as [number, number, string][]) ball('paper', [x, 0.0487, z], 0.012, c, [1, 0.05, 1], 8);
    for (const [x, z, c] of [[0.1, 0.03, '#a83a3a'], [0.095, -0.03, '#2a4a7a']] as [number, number, string][]) {
      lathe('wood', [[0, 0], [0.012, 0], [0.012, 0.004], [0.008, 0.005], [0.008, 0.031], [0.012, 0.032], [0.012, 0.036], [0, 0.036]], [x, 0, z], '#c8a878', 12);
      cyl('cloth', x, 0.005, z, 0.0105, 0.026, c, 12);
    }
    // Scissors on the lid.
    for (const s of [-1, 1]) {
      xf(
        () => {
          bx('metal', [0.035, 0, 0], [0.06, 0.002, 0.006], K.chrome);
          torus('plastic', [-0.012, 0, 0], 0.01, 0.0025, '#2a2a2a', [PI / 2, 0, 0], 12, PI * 2, 4);
        },
        [-0.01, 0.051 + (s > 0 ? 0.002 : 0), 0],
        [0, s * 0.22, 0],
      );
    }
  },
  gas_mask() {
    xf(
      () => {
        // Face piece facing +Z, built upright, laid on its back.
        paint(
          () => ball('rubber', [0, 0, 0], 0.09, '#3a4232', [0.9, 1.15, 0.7], 14),
          (p, _n, c) => {
            if (p.z < -0.01) c.multiplyScalar(0.6);
          },
        );
        for (const s of [-1, 1]) {
          rod('metal', [s * 0.035, 0.03, 0.045], [s * 0.035, 0.03, 0.062], 0.024, 0.023, '#6a6a5a', 14);
          rod('glass', [s * 0.035, 0.03, 0.06], [s * 0.035, 0.03, 0.064], 0.019, 0.019, '#5a6a6a', 14);
          sweep('rubber', [[s * 0.075, 0.03, -0.01], [s * 0.1, 0.03, -0.06], [s * 0.06, 0.04, -0.1], [0, 0.05, -0.11]], 0.004, '#2a2a22', 4, 3);
        }
        rod('metal', [0, -0.05, 0.05], [0, -0.06, 0.08], 0.02, 0.022, '#5a5a50', 12);
        rod('metal', [0, -0.06, 0.08], [0, -0.075, 0.13], 0.035, 0.035, '#5a6248', 14);
        if (hi()) rod('metal', [0, -0.075, 0.13], [0, -0.077, 0.136], 0.028, 0.028, '#2a2a2a', 12);
        if (hi()) band('paper', 0, 0, 0, 0.0355, 0.02, '#c8b060', 14, PI * 2, 0, [PI / 2 - 0.2, 0, 0], [0, -0.067, 0.095]);
      },
      [0, 0.07, 0],
      [-PI / 2 + 0.25, 0, 0],
    );
  },
  tool_belt() {
    // Belt loop flattened on the floor with two pouches.
    const pts: V3[] = [];
    for (let i = 0; i < 12; i++) {
      const a = (i / 12) * PI * 2;
      pts.push([Math.cos(a) * 0.17, 0, Math.sin(a) * 0.12]);
    }
    xf(() => sweep('cloth', pts, 0.03, '#6a4a2e', 4, 3, true), [0, 0.006, 0], [0, 0, 0], [1, 0.2, 1]);
    rb('metal', [0.0, 0.009, 0.12], [0.05, 0.006, 0.04], 0.003, K.chrome);
    bx('cloth', [0.0, 0.011, 0.12], [0.035, 0.004, 0.028], '#6a4a2e');
    for (const [x, z, a] of [
      [-0.1, 0.06, 0.3],
      [0.11, 0.04, -0.4],
    ] as [number, number, number][]) {
      rb('cloth', [x, 0.03, z], [0.09, 0.05, 0.1], 0.015, '#5a3e26', [0, a, 0]);
      rb('cloth', [x, 0.057, z], [0.092, 0.008, 0.06], 0.004, '#4a321e', [0, a, 0]);
    }
    rod('plastic', [-0.1, 0.05, 0.06], [-0.13, 0.12, 0.08], 0.012, 0.012, '#c8a028', 10);
    rod('wood', [0.11, 0.05, 0.04], [0.14, 0.11, 0.03], 0.01, 0.009, '#8a6a44', 8);
  },
  // ------------------------------------------------------------ marine & outdoors
  fishing_reel() {
    xf(
      () => {
        // Built upright on its foot, spool axis along X.
        rb('metal', [0, 0.006, 0], [0.012, 0.006, 0.08], 0.002, '#4a4a48');
        rb('metal', [0, 0.02, 0], [0.012, 0.03, 0.014], 0.003, '#4a4a48');
        for (const s of [-1, 1]) {
          xf(() => lathe('metal', [[0, 0], [0.04, 0], [0.042, 0.003], [0.042, 0.006], [0, 0.006]], [0, 0, 0], '#5a5e60', 20), [s * 0.016, 0.075, 0], [0, 0, (s * PI) / 2]);
        }
        rod('cloth', [-0.016, 0.075, 0], [0.016, 0.075, 0], 0.034, 0.034, '#c8c0a0', 16);
        rod('metal', [0.022, 0.075, 0], [0.03, 0.075, 0], 0.006, 0.006, K.chrome, 8);
        rb('metal', [0.032, 0.075, -0.015], [0.004, 0.008, 0.04], 0.002, K.chrome);
        rod('plastic', [0.032, 0.075, -0.033], [0.05, 0.075, -0.033], 0.006, 0.006, '#3a2a1a', 8);
      },
      [0, 0.0, 0],
      [0, 0, 0],
    );
  },
  buoy_float() {
    const pts: LP[] = [];
    for (let i = 0; i <= 10; i++) {
      const a = -PI / 2 + (i / 10) * PI;
      pts.push([Math.cos(a) * 0.1, 0.1 + Math.sin(a) * 0.1, i < 5 ? '#d8d0c0' : '#c84a2a']);
    }
    blotch(() => lathe('plastic', pts, [0, 0, 0], '#c84a2a', 18), '#7a7a5a', 20, 0.4, 0.6);
    cyl('plastic', 0, 0.195, 0, 0.012, 0.015, '#c84a2a', 10);
    torus('metal', [0, 0.222, 0], 0.012, 0.003, K.steel, [0, 0, 0], 10, PI * 2, 4);
    sweep('cloth', [[0, 0.234, 0], [0.04, 0.22, 0.02], [0.1, 0.1, 0.05], [0.14, 0.006, 0.08], [0.24, 0.006, 0.1]], 0.005, '#8a7a5a', 4, 3);
  },
  life_vest() {
    const o = '#c8602a';
    for (const s of [-1, 1]) {
      rb('cloth', [s * 0.09, 0.03, 0.04], [0.16, 0.06, 0.3], 0.025, o, [0, s * 0.05, 0]);
      if (hi()) bx('cloth', [s * 0.09, 0.0605, 0.08], [0.15, 0.002, 0.025], '#c8ccc8', [0, s * 0.05, 0]);
    }
    rb('cloth', [0, 0.02, -0.14], [0.3, 0.04, 0.12], 0.015, o, undefined, 2);
    capsule('cloth', [-0.08, 0.05, -0.17], [0.08, 0.05, -0.17], 0.03, o, 10);
    for (const z of [0.0, 0.1]) {
      bx('cloth', [0, 0.062, z], [0.3, 0.004, 0.025], '#1e1e1e');
      rb('plastic', [0, 0.066, z], [0.04, 0.008, 0.032], 0.003, '#1e1e1e');
    }
  },
  inner_tube() {
    torus('rubber', [0, 0.07, 0], 0.2, 0.07, '#2a2a2a', [PI / 2, 0, 0], 26, PI * 2, 10);
    // Patches and the valve.
    if (hi()) for (const a of [0.8, 2.6]) rb('rubber', [Math.cos(a) * 0.2, 0.139, Math.sin(a) * 0.2], [0.05, 0.003, 0.05], 0.001, '#4a4a46', [0, a, 0]);
    rod('metal', [0, 0.04, -0.14], [0, 0.04, -0.12], 0.005, 0.005, K.brass, 8);
    rod('rubber', [0, 0.04, -0.125], [0, 0.04, -0.133], 0.0055, 0.0055, '#1a1a1a', 8);
  },
  oil_lantern() {
    const red = '#7a2e24';
    lathe('metal', [[0, 0, K.rustD], [0.07, 0], [0.072, 0.006, red], [0.072, 0.05], [0.06, 0.065], [0.04, 0.07], [0, 0.07]], [0, 0, 0], red, 20);
    blotch(() => band('metal', 0, 0.006, 0, 0.0725, 0.044, red, 20), K.rust, 40, 0.25);
    lathe('glass', [[0.036, 0.07], [0.05, 0.09], [0.056, 0.13], [0.05, 0.17], [0.034, 0.19]], [0, 0, 0], '#e8dcb8', 18);
    lathe('plastic', [[0, 0.07], [0.012, 0.07], [0.012, 0.085], [0, 0.088]], [0, 0, 0], '#6a5a4a', 8);
    // Guard wires.
    for (let i = 0; i < 4; i++) {
      const a = (i / 4) * PI * 2 + PI / 4;
      sweep('metal', [[Math.cos(a) * 0.05, 0.07, Math.sin(a) * 0.05], [Math.cos(a) * 0.066, 0.13, Math.sin(a) * 0.066], [Math.cos(a) * 0.04, 0.195, Math.sin(a) * 0.04]], 0.0022, red, 3, 3);
    }
    torus('metal', [0, 0.13, 0], 0.066, 0.0025, red, [PI / 2, 0, 0], 18, PI * 2, 4);
    // Cap, chimney and bail.
    lathe('metal', [[0.045, 0.185], [0.05, 0.19], [0.03, 0.215], [0.018, 0.22], [0.018, 0.235], [0.024, 0.24], [0, 0.245]], [0, 0, 0], red, 16);
    torus('metal', [0, 0.235, 0], 0.075, 0.0025, K.steelD, [0, 0, 0], 16, PI, 4);
    rod('metal', [0.065, 0.03, 0.03], [0.075, 0.03, 0.03], 0.006, 0.006, K.brass, 8);
  },
  radio_set() {
    const wood = '#6a4428';
    rb('wood', [0, 0.1, 0], [0.32, 0.2, 0.16], 0.025, wood, undefined, 2);
    // Speaker grille cloth with wooden slats.
    bx('cloth', [-0.06, 0.11, 0.0805], [0.16, 0.14, 0.002], '#8a7a5a');
    for (let i = 0; i < 5; i++) bx('wood', [-0.06 - 0.064 + i * 0.032, 0.11, 0.083], [0.008, 0.14, 0.004], '#4a2e1a');
    // Dial window and knobs.
    bx('paper', [0.085, 0.14, 0.0805], [0.1, 0.05, 0.002], '#d8c890');
    bx('glass', [0.085, 0.14, 0.082], [0.104, 0.054, 0.002], '#e0e4d8');
    if (hi()) for (let i = 0; i < 7; i++) bx('paper', [0.045 + i * 0.013, 0.14, 0.0818], [0.0012, 0.02, 0.0004], '#3a2a1a');
    bx('metal', [0.1, 0.14, 0.0822], [0.0015, 0.04, 0.0004], '#8a2a1a');
    for (const x of [0.055, 0.115]) {
      rod('plastic', [x, 0.06, 0.08], [x, 0.06, 0.1], 0.016, 0.015, '#2a1e14', 12);
      if (hi()) bx('plastic', [x, 0.067, 0.1], [0.002, 0.008, 0.001], '#d8c890');
    }
    // Feet.
    for (const s of [-1, 1]) bx('wood', [s * 0.12, -0.002, 0], [0.04, 0.008, 0.14], '#3a2414');
  },
  typewriter() {
    const body = '#2e3a34';
    // Stepped body: low front keyboard deck rising to the carriage.
    rb('metal', [0, 0.045, 0.0], [0.32, 0.09, 0.3], 0.02, body);
    rb('metal', [0, 0.1, -0.06], [0.3, 0.04, 0.17], 0.015, body);
    // Keys: rows stepping back and up.
    const rows = hi() ? 4 : 3;
    for (let r = 0; r < rows; r++) {
      const z = 0.13 - r * 0.033,
        y = 0.088 + r * 0.012;
      const n = 10 - (r === 0 ? 1 : 0);
      if (hi()) {
        for (let i = 0; i < n; i++) {
          const x = -0.12 + i * 0.026 + (r % 2) * 0.008;
          paint(
            () => bx('plastic', [x, y + 0.003, z], [0.016, 0.006, 0.016], '#1a1a1a'),
            (_p, nn, col) => {
              if (nn.y > 0.5) col.set('#d8d0b8');
            },
          );
        }
      } else bx('plastic', [0, y + 0.003, z], [0.26, 0.006, 0.016], '#1a1a1a');
    }
    rb('plastic', [0, 0.083, 0.16], [0.16, 0.008, 0.012], 0.003, '#1a1a1a');
    // Carriage: rubber platen roller, knobs, return lever, a sheet of paper.
    rod('rubber', [-0.15, 0.135, -0.1], [0.15, 0.135, -0.1], 0.025, 0.025, '#1a1a1a', 14);
    rb('metal', [0, 0.125, -0.07], [0.3, 0.012, 0.02], 0.004, K.chrome);
    for (const s of [-1, 1]) rod('plastic', [s * 0.15, 0.135, -0.1], [s * 0.18, 0.135, -0.1], 0.016, 0.016, '#1a1a1a', 12);
    sweep('metal', [[-0.17, 0.14, -0.08], [-0.2, 0.15, -0.04], [-0.21, 0.155, 0.0]], 0.0035, K.chrome, 4, 3);
    xf(() => bx('paper', [0, 0.06, 0], [0.21, 0.12, 0.001], '#e0dccc'), [0, 0.15, -0.11], [-0.25, 0, 0]);
    // Type-bar basket hint and a bit of brand plate.
    bx('metal', [0, 0.121, -0.02], [0.12, 0.002, 0.04], '#4a4a48');
    if (hi()) bx('metal', [0, 0.08, 0.1505], [0.08, 0.012, 0.001], '#b8a060');
  },
  desk_phone() {
    const c = '#8a2a24';
    // Rotary desk phone body.
    rb('plastic', [0, 0.04, 0], [0.18, 0.08, 0.2], 0.03, c);
    xf(() => rb('plastic', [0, 0, 0], [0.14, 0.06, 0.1], 0.02, c), [0, 0.085, 0.03], [0.5, 0, 0]);
    // Dial.
    xf(
      () => {
        cyl('plastic', 0, 0, 0, 0.05, 0.006, '#e0d8c8', 18);
        cyl('metal', 0, 0.006, 0, 0.05, 0.002, K.chrome, 18, 0.048, true);
        for (let i = 0; i < 10; i++) {
          const a = (i / 12) * PI * 2 + 0.7;
          if (hi()) disc('plastic', [Math.cos(a) * 0.036, 0.0064, Math.sin(a) * 0.036], 0.007, '#1a1a1a', 8);
        }
        cyl('paper', 0, 0.006, 0, 0.018, 0.0012, '#e8e0cc', 12);
      },
      [0, 0.106, 0.075],
      [0.5, 0, 0],
    );
    // Handset across the cradle.
    const hs = () => {
      capsule('plastic', [-0.08, 0, 0], [0.08, 0, 0], 0.016, c, 10);
      for (const s of [-1, 1]) {
        xf(() => lathe('plastic', [[0, 0], [0.02, 0.0], [0.03, 0.02], [0.03, 0.03], [0, 0.03]], [0, 0, 0], c, 14), [s * 0.1, -0.015, 0], [0, 0, 0]);
      }
    };
    xf(hs, [0, 0.12, -0.04], [0, 0, PI]);
    for (const s of [-1, 1]) rb('plastic', [s * 0.07, 0.1, -0.04], [0.025, 0.03, 0.03], 0.008, c);
    // Coiled cord.
    if (hi()) sweep('rubber', helix([-0.11, 0.1, -0.04], [-0.3, -0.6, 0.5], 0.008, 0.12, 8, 5), 0.0025, '#3a1a18', 3, 1);
  },
  // ------------------------------------------------------------ odds
  copper_wire() {
    // Spool of copper wire with a loose end.
    lathe('wood', [[0.008, 0], [0.045, 0], [0.045, 0.008], [0.016, 0.008], [0.016, 0.062], [0.045, 0.062], [0.045, 0.07], [0.008, 0.07], [0.008, 0.0]], [0, 0, 0], '#8a6a44', 18);
    const pts: LP[] = [[0.016, 0.008]];
    for (let i = 0; i <= 12; i++) pts.push([0.036 + (i % 2) * 0.0015, 0.009 + (i / 12) * 0.052]);
    pts.push([0.016, 0.061]);
    lathe('metal', pts, [0, 0, 0], K.copper, 18);
    sweep('metal', [[0.036, 0.05, 0], [0.05, 0.05, 0.03], [0.07, 0.02, 0.06], [0.11, 0.003, 0.07], [0.15, 0.003, 0.04]], 0.0016, K.copper, 3, 4);
  },
  duct_tape() {
    lathe('plastic', [[0.035, 0], [0.058, 0], [0.059, 0.002], [0.059, 0.046], [0.058, 0.048], [0.035, 0.048]], [0, 0, 0], '#8a8c8e', 22);
    lathe('paper', [[0.035, 0.048], [0.031, 0.048], [0.031, 0], [0.035, 0]], [0, 0, 0], K.card, 18);
    // Loose flap.
    xf(() => bx('plastic', [0, 0.024, 0.03], [0.002, 0.048, 0.06], '#8a8c8e'), [0.059, 0, 0.0], [0, -0.5, 0]);
  },
  glue_tube() {
    xf(
      () => {
        lathe('metal', [[0, 0], [0.006, 0], [0.006, 0.012], [0.012, 0.016], [0.014, 0.03], [0.014, 0.08], [0.012, 0.09], [0.006, 0.098], [0, 0.1]], [0, 0, 0], '#d8d0c0', 14);
        band('paper', 0, 0.035, 0, 0.0143, 0.04, '#c8a028', 14);
        bx('metal', [0, 0.103, 0], [0.026, 0.012, 0.004], '#c8c0b0');
        cyl('plastic', 0, -0.016, 0, 0.0075, 0.018, '#c03a2a', 10);
      },
      [0, 0.014, 0],
      [0, 0.5, -PI / 2],
    );
  },
  rubber_boot() {
    const c = '#3a4632';
    // Shaft.
    lathe('rubber', [[0.05, 0.04], [0.052, 0.2], [0.055, 0.33], [0.058, 0.34], [0.052, 0.342], [0.05, 0.335, '#151815'], [0.045, 0.32], [0, 0.32]], [0, 0, -0.03], c, 16, undefined, [1, 1, 1.3]);
    // Foot and toe.
    rb('rubber', [0, 0.05, 0.02], [0.1, 0.09, 0.22], 0.04, c, undefined, 2);
    rb('rubber', [0, 0.012, 0.015], [0.105, 0.024, 0.265], 0.01, '#1e1e1c');
    if (hi()) bx('rubber', [0, 0.31, -0.03], [0.118, 0.01, 0.152], '#5a3a2a');
    weather('#6a6a5a');
  },
  torn_sail() {
    const c = '#c8bea4';
    ball('cloth', [0, 0.03, 0], 0.18, c, [1.1, 0.18, 0.8], 12, [0, 0.4, 0]);
    ball('cloth', [0.08, 0.055, 0.04], 0.12, '#bab096', [1, 0.25, 0.7], 10, [0, -0.3, 0.05]);
    ball('cloth', [-0.09, 0.05, -0.04], 0.1, '#d0c6ac', [1.2, 0.3, 0.8], 10, [0.05, 1, 0]);
    if (hi()) for (const [x, z] of [[0.15, 0.08], [-0.17, -0.06]]) torus('metal', [x!, 0.04, z!], 0.008, 0.0025, K.brass, [PI / 2, 0, 0], 10, PI * 2, 4);
    sweep('cloth', [[0.15, 0.04, 0.08], [0.22, 0.01, 0.14], [0.3, 0.005, 0.12]], 0.005, '#8a7a5a', 4, 3);
  },
  aluminium_tray() {
    const W = 0.36,
      D = 0.26,
      h = 0.022;
    blotch(() => bx('metal', [0, 0.001, 0], [W, 0.002, D], K.alu), '#7a7a70', 20, 0.4);
    for (const s of [-1, 1]) {
      bx('metal', [0, h / 2, s * (D / 2 + 0.004)], [W + 0.016, 0.002, h * 1.1], K.alu, [s * 0.35, 0, 0]);
      bx('metal', [s * (W / 2 + 0.004), h / 2, 0], [0.002, h * 1.1, D + 0.016], K.alu, [0, 0, -s * 0.35]);
    }
    // Dividers of a cafeteria tray.
    bx('metal', [0.06, h / 2, 0], [0.004, h, D], '#a4a8aa');
    bx('metal', [-0.06, h / 2, -0.04], [W / 2 + 0.06, h, 0.004], '#a4a8aa');
  },
  car_battery() {
    rb('plastic', [0, 0.085, 0], [0.26, 0.17, 0.17], 0.01, '#1e1e20', undefined, 1);
    rb('plastic', [0, 0.175, 0], [0.262, 0.016, 0.172], 0.004, '#2a2a2c');
    bx('paper', [0, 0.09, 0.0862], [0.2, 0.08, 0.002], '#c8b040');
    bx('paper', [-0.04, 0.09, 0.0875], [0.09, 0.05, 0.001], '#1e1e20');
    for (const [s, c] of [
      [-1, '#a8302a'],
      [1, '#2a2a2a'],
    ] as [number, string][]) {
      cyl('metal', s * 0.09, 0.183, 0.04, 0.009, 0.02, '#8a8a84', 10, 0.008);
      cyl('plastic', s * 0.09, 0.183, 0.04, 0.016, 0.008, c, 10);
    }
    if (hi()) for (let i = 0; i < 6; i++) cyl('plastic', -0.075 + i * 0.03, 0.183, -0.04, 0.008, 0.004, '#3a3a3a', 8);
    weather('#6a6a5a');
  },
  driftwood() {
    const c = '#a8a090';
    paint(
      () => {
        capsule('wood', [-0.28, 0.035, 0.02], [-0.05, 0.04, -0.01], 0.035, c, 8);
        capsule('wood', [-0.05, 0.04, -0.01], [0.2, 0.03, 0.04], 0.03, c, 8);
        capsule('wood', [0.2, 0.03, 0.04], [0.3, 0.022, 0.03], 0.02, c, 8);
        capsule('wood', [0.05, 0.035, 0.0], [0.15, 0.03, -0.1], 0.015, c, 6);
        capsule('wood', [-0.15, 0.035, 0.02], [-0.2, 0.025, 0.1], 0.012, c, 6);
      },
      (p, _n, col) => col.multiplyScalar(0.85 + 0.15 * Math.sin(p.x * 120 + p.z * 40)),
    );
  },
  fiber_cable() {
    const pts = helix([0, 0.008, 0], [0, 1, 0], 0.09, 0.012, 3, 10);
    sweep('rubber', pts, 0.006, '#2a2a2a', 5, 1);
    const end = pts[pts.length - 1]!;
    sweep('rubber', [end, [end[0] + 0.05, 0.008, end[2] + 0.03], [end[0] + 0.12, 0.007, end[2] + 0.02]], 0.006, '#2a2a2a', 5, 3);
    const tip: V3 = [end[0] + 0.12, 0.007, end[2] + 0.02];
    rb('plastic', [tip[0] + 0.015, 0.008, tip[2]], [0.03, 0.014, 0.014], 0.003, '#c8b040');
    rod('glow', [tip[0] + 0.03, 0.008, tip[2]], [tip[0] + 0.034, 0.008, tip[2]], 0.003, 0.003, '#6af0e0', 6);
    const st = pts[0]!;
    rb('plastic', [st[0], 0.008, st[2] - 0.015], [0.014, 0.014, 0.03], 0.003, '#c8b040');
  },
  drone_scrap() {
    // Broken drone arm: motor pod, snapped rotor, a chunk of shell, torn wires.
    rb('plastic', [0, 0.035, 0], [0.16, 0.07, 0.12], 0.025, '#b8bcbc', [0, 0.2, 0.08], 2);
    weather('#4a4a44', 30, 0.3);
    bx('plastic', [0.02, 0.071, 0.0], [0.06, 0.004, 0.05], '#2a2a2c', [0, 0.2, 0.08]);
    rb('metal', [0.15, 0.03, 0.05], [0.18, 0.02, 0.03], 0.006, '#5a5e60', [0, -0.3, 0]);
    cyl('metal', 0.23, 0.02, 0.08, 0.025, 0.04, '#3a3a3c', 14);
    if (hi()) band('metal', 0.23, 0.03, 0.08, 0.0255, 0.012, K.copper, 14);
    rod('metal', [0.23, 0.06, 0.08], [0.23, 0.07, 0.08], 0.004, 0.004, K.chrome, 6);
    bx('plastic', [0.25, 0.072, 0.075], [0.09, 0.003, 0.018], '#2a2a2c', [0, 0.4, 0.05]);
    bx('plastic', [0.2, 0.072, 0.09], [0.03, 0.003, 0.016], '#2a2a2c', [0, 0.4, 0]);
    cyl('glow', -0.04, 0.069, 0.04, 0.005, 0.004, '#c03020', 8);
    for (const [c, o] of [
      ['#a8302a', 0],
      ['#2a4a8a', 0.012],
      ['#c8b040', 0.024],
    ] as [string, number][])
      sweep('rubber', [[-0.07, 0.04, -0.03 + o], [-0.11, 0.05, -0.05 + o], [-0.14, 0.01, -0.03 + o * 2], [-0.17, 0.003, 0.0 + o]], 0.0022, c, 3, 3);
  },
  crab_shell() {
    const c = '#a8502e';
    lathe('ceramic', [[0.095, 0.0], [0.092, 0.012], [0.08, 0.028], [0.055, 0.04], [0.02, 0.046], [0, 0.047]], [0, 0, 0], c, 18, undefined, [1, 1, 0.72]);
    weather('#d8c8a8', 50, 0.4, 0.6);
    // Spikes along the front edge.
    for (let i = -3; i <= 3; i++) {
      const a = PI / 2 + i * 0.22;
      const p: V3 = [Math.cos(a) * 0.09, 0.008, Math.sin(a) * 0.09 * 0.72];
      rod('ceramic', p, [p[0] + Math.cos(a) * 0.012, 0.01, p[2] + Math.sin(a) * 0.012], 0.005, 0.0005, '#8a3a22', 5);
    }
    for (const s of [-1, 1]) capsule('ceramic', [s * 0.06, 0.012, 0.075], [s * 0.1, 0.01, 0.12], 0.012, c, 8);
  },
  pipe_section() {
    blotch(
      () => {
        rod('metal', [-0.25, 0.03, 0], [0.25, 0.03, 0], 0.03, 0.03, '#6a6c68', 16);
        rod('metal', [0.17, 0.03, 0], [0.24, 0.03, 0], 0.036, 0.036, '#6a6c68', 16);
      },
      K.rust,
      30,
      0.1,
    );
    for (const x of [-0.2502, 0.2502]) rod('metal', [x, 0.03, 0], [x + Math.sign(x) * 0.0005, 0.03, 0], 0.024, 0.024, '#1a1612', 14);
    if (hi()) for (let i = 0; i < 5; i++) rod('metal', [-0.24 + i * 0.006, 0.03, 0], [-0.237 + i * 0.006, 0.03, 0], 0.0305, 0.0305, '#5a4a3a', 14);
  },
  gear_set() {
    gear('metal', [-0.035, 0.005, 0], 0.06, 0.052, 0.012, 20, 0.01, '#6a6c68');
    gear('metal', [0.055, 0.015, 0.03], 0.04, 0.033, 0.008, 14, 0.01, '#a8884a', [-PI / 2 - 0.1, 0, 0.2]);
    gear('metal', [-0.03, 0.017, -0.01], 0.025, 0.02, 0.005, 10, 0.012, '#5a5c58');
    cyl('metal', -0.03, 0.023, -0.01, 0.005, 0.03, K.steel, 8);
    weather(K.rust, 50, 0.3);
  },
  rope_coil() {
    const pts = helix([0, 0.012, 0], [0, 1, 0], 0.1, 0.045, 3.5, 12);
    sweep('cloth', pts, 0.012, '#b09a6a', 6, 1);
    const end = pts[pts.length - 1]!;
    sweep('cloth', [end, [end[0] + 0.05, 0.04, end[2] + 0.05], [end[0] + 0.12, 0.012, end[2] + 0.1], [end[0] + 0.2, 0.012, end[2] + 0.08]], 0.012, '#b09a6a', 6, 3);
  },
  alloy_fragment() {
    lump('metal', [0, 0.03, 0], 0.05, '#6a86a8', [1.4, 0.55, 1], 3);
    lump('metal', [0.05, 0.02, 0.02], 0.03, '#5a7a9a', [1.2, 0.6, 1], 7, [0.4, 1, 0]);
    if (hi()) bx('glow', [0.0, 0.05, 0.01], [0.05, 0.002, 0.003], '#4ab0e0', [0.1, 0.5, 0.2]);
  },
  dead_corecell() {
    corecell(false);
  },
  toy_boat() {
    // Little painted wooden sailboat standing on its keel.
    lathe('wood', [[0, 0, '#5a2a20'], [0.02, 0.004], [0.036, 0.02, '#a83a2a'], [0.042, 0.038], [0.043, 0.042, '#d8d0b8'], [0.04, 0.044], [0, 0.044, '#c8a878']], [0, 0, 0], '#a83a2a', 16, undefined, [0.62, 1, 2.6]);
    rod('wood', [0, 0.04, 0.01], [0, 0.2, 0.01], 0.003, 0.0025, '#6a4a2a', 6);
    tri2('cloth', [0.002, 0.055, 0.004], [0.002, 0.195, 0.008], [0.002, 0.06, -0.085], '#d8d0c0');
    tri2('cloth', [0.002, 0.06, 0.018], [0.002, 0.18, 0.014], [0.002, 0.055, 0.095], '#c8c0b0');
    bx('cloth', [0, 0.205, 0.02], [0.002, 0.012, 0.02], '#3a5a8a');
    if (hi()) bx('wood', [0, 0.05, -0.04], [0.04, 0.012, 0.03], '#c8a878');
  },
  // ------------------------------------------------------------ aid
  salve() {
    lathe('metal', [[0, 0], [0.034, 0], [0.036, 0.004], [0.036, 0.022], [0, 0.022]], [0, 0, 0], '#c8c8c0', 18);
    lathe('metal', [[0.037, 0.016], [0.038, 0.018], [0.038, 0.032], [0.035, 0.034], [0, 0.034]], [0, 0, 0], '#e0dcd4', 18);
    bx('paper', [0, 0.0342, 0], [0.034, 0.0006, 0.01], '#b8302a');
    bx('paper', [0, 0.0342, 0], [0.01, 0.0006, 0.034], '#b8302a');
    if (hi()) band('paper', 0, 0.006, 0, 0.0364, 0.01, '#b8302a', 18);
  },
  filter_pill() {
    // Blister pack.
    bx('metal', [0, 0.001, 0], [0.09, 0.002, 0.05], '#c8ccd0');
    bx('paper', [0, 0.0022, 0], [0.09, 0.0004, 0.05], '#3a7a8a');
    for (let i = 0; i < 5; i++)
      for (let j = 0; j < 2; j++) {
        if (i === 3 && j === 0) continue; // one popped
        lathe('plastic', [[0.0085, 0], [0.008, 0.003], [0.005, 0.0055], [0, 0.0062]], [-0.036 + i * 0.018, 0.002, -0.011 + j * 0.022], '#d8e8e8', 8);
      }
    rb('plastic', [0.02, 0.003, -0.011], [0.01, 0.004, 0.006], 0.002, '#e8f0f0', [0, 0.6, 0]);
  },
  kelp_bar() {
    rb('paper', [0, 0.008, 0], [0.12, 0.016, 0.04], 0.006, '#5a6a3a');
    bx('paper', [-0.064, 0.008, 0], [0.012, 0.004, 0.04], '#5a6a3a');
    bx('paper', [0.064, 0.008, 0], [0.012, 0.004, 0.04], '#5a6a3a');
    bx('paper', [0, 0.0162, 0], [0.05, 0.0006, 0.041], '#d8c890');
    if (hi()) bx('paper', [0, 0.0166, 0], [0.03, 0.0005, 0.012], '#2a4a2a');
  },
  crab_meat_raw() {
    claw([0, 0, 0], '#6a5a4a', '#8a6a52');
    capsule('plastic', [-0.04, 0.012, 0.04], [0.03, 0.012, 0.07], 0.011, '#d8a090', 6);
  },
  crab_cooked() {
    crab('#c0482a');
  },
  raw_fish() {
    fish('#8a9aa0', '#4a5a62', false);
  },
  grilled_fish() {
    fish('#8a6a3a', '#4a3220', true);
  },
  kelp_raw() {
    const g = '#4a5a2a';
    for (const [a, l, w] of [
      [0.1, 0.3, 0.05],
      [0.5, 0.26, 0.04],
      [-0.3, 0.28, 0.045],
      [0.25, 0.22, 0.035],
    ] as [number, number, number][]) {
      const e: V3 = [Math.cos(a) * l, 0.008, Math.sin(a) * l];
      blade('plastic', [0, 0.012, 0], e, [w * 0.4, w, w * 1.1, w * 0.9, w * 0.4], g, PI / 2);
    }
    ball('plastic', [-0.02, 0.016, 0], 0.016, '#6a6a2a', undefined, 8);
    capsule('plastic', [-0.1, 0.008, 0.0], [-0.02, 0.012, 0], 0.006, '#3a3a1e', 6);
  },
  kelp_stew() {
    lathe('ceramic', [[0, 0, '#5a5248'], [0.04, 0], [0.042, 0.006, '#8a7a62'], [0.07, 0.04], [0.075, 0.055], [0.072, 0.056], [0.066, 0.042, '#6a5a48'], [0.038, 0.008], [0, 0.008]], [0, 0, 0], '#8a7a62', 20);
    lathe('plastic', [[0.068, 0.042], [0, 0.042]], [0, 0, 0], '#4a5a2a', 18);
    if (hi())
      for (let i = 0; i < 6; i++) {
        const a = i * 1.1;
        ball('plastic', [Math.cos(a) * 0.035, 0.043, Math.sin(a) * 0.035], 0.009, i % 2 ? '#b89060' : '#3a4a1e', [1, 0.4, 1], 6);
      }
    rb('metal', [0.05, 0.07, 0.0], [0.11, 0.003, 0.012], 0.0014, K.steel, [0, 0, 0.6]);
    ball('metal', [0.0, 0.043, 0.0], 0.014, K.steel, [1.2, 0.25, 0.9], 8, [0, 0, 0.6]);
  },
  potato() {
    const p0 = on('cloth').vertexCount;
    ball('cloth', [0, 0.03, 0], 0.035, '#8a6a42', [1.4, 0.8, 1], 10, [0, 0.5, 0]);
    const b = on('cloth');
    for (let i = p0; i < b.vertexCount; i++) {
      const x = b.pos[i * 3]!,
        y = b.pos[i * 3 + 1]!,
        z = b.pos[i * 3 + 2]!;
      const k = 1 + 0.08 * nz(x * 60, y * 60, z * 60);
      b.pos[i * 3] = x * k;
      b.pos[i * 3 + 1] = 0.03 + (y - 0.03) * k;
      b.pos[i * 3 + 2] = z * k;
    }
    weather('#5a4428', 120, 0.6);
    ball('cloth', [0.07, 0.022, 0.02], 0.025, '#8a6a42', [1.3, 0.8, 1], 8);
  },
  saltrush() {
    injector('#c8602a', '#e8a030');
  },
  antitox() {
    injector('#3a8a4a', '#8ad050');
  },
  deepbreath() {
    // Small round pill tin.
    lathe('metal', [[0, 0], [0.03, 0], [0.031, 0.002], [0.031, 0.014], [0.03, 0.016], [0, 0.016]], [0, 0, 0], '#3a7a8a', 18);
    cyl('paper', 0, 0.016, 0, 0.022, 0.0006, '#e0e0d8', 16);
    if (hi()) ball('paper', [0, 0.0168, 0], 0.012, '#3a7a8a', [1, 0.05, 1], 10);
    band('metal', 0, 0.009, 0, 0.0312, 0.002, '#e0e0d8', 18);
  },
  focus_tab() {
    // Roll of tablets in purple paper, one tablet beside.
    xf(
      () => {
        cyl('paper', 0, 0, 0, 0.011, 0.07, '#6a3a7a', 12);
        cyl('paper', 0, 0.02, 0, 0.0112, 0.012, '#e0d8c8', 12);
        cyl('plastic', 0, 0.07, 0, 0.0105, 0.004, '#e8e0f0', 12);
      },
      [0, 0.011, 0],
      [0, 0.3, -PI / 2],
    );
    cyl('plastic', 0.05, 0, 0.02, 0.0105, 0.004, '#e8e0f0', 12);
  },
  chitin_paste() {
    lathe('glass', [[0, 0.003], [0.03, 0], [0.034, 0.005], [0.034, 0.045], [0.03, 0.05], [0.03, 0.056], [0, 0.056]], [0, 0, 0], '#d8d0b8', 16);
    lathe('plastic', [[0, 0.004], [0.031, 0.004], [0.031, 0.04], [0, 0.044]], [0, 0, 0], '#a88a3a', 14);
    lathe('metal', [[0.031, 0.05], [0.032, 0.052], [0.032, 0.062], [0.03, 0.064], [0, 0.064]], [0, 0, 0], '#5a6a4a', 16);
    if (hi()) band('paper', 0, 0.015, 0, 0.0343, 0.02, '#d8cca8', 16);
  },
  instant_noodles() {
    lathe('paper', [[0, 0.002, '#b8b0a0'], [0.03, 0], [0.032, 0.004, '#e0d8c4'], [0.045, 0.1, '#e0d8c4'], [0.046, 0.102], [0.044, 0.101, '#e8e0d0'], [0, 0.098]], [0, 0, 0], '#e0d8c4', 18);
    band('paper', 0, 0.04, 0, 0.0393, 0.03, '#b8302a', 18);
    if (hi()) band('paper', 0, 0.06, 0, 0.0412, 0.006, '#d8b040', 18);
    // Foil lid half peeled.
    xf(() => cyl('metal', 0, 0, 0.044, 0.044, 0.0006, '#c8c8c4', 18), [0, 0.102, -0.044], [-0.6, 0, 0]);
  },
  // ------------------------------------------------------------ ammo
  ammo_pipe() {
    cardBox(0.07, 0.045, 0.05, '#8a7a5a', '#a8302a', true);
    for (let i = 0; i < 4; i++) for (let j = 0; j < 3; j++) cartridge(-0.024 + i * 0.016, 0.02, -0.014 + j * 0.014, 0.0055, 0.032);
    weather('#5a4a30', 50, 0.5, 0.5);
  },
  ammo_rifle() {
    cardBox(0.1, 0.035, 0.06, '#5a6248', '#c8b040');
    for (let i = 0; i < 3; i++) cartridge(0.0, 0.0065, 0.05 + i * 0.016, 0.0065, 0.07, K.brass, K.copper, [0, 0.3 * i, -PI / 2]);
  },
  ammo_shell() {
    for (let i = 0; i < 4; i++) {
      xf(
        () => {
          cyl('metal', 0, 0, 0, 0.0105, 0.014, K.brass, 12);
          cyl('plastic', 0, 0.014, 0, 0.0095, 0.054, i % 2 ? '#a8302a' : '#963028', 12);
          if (hi()) cyl('plastic', 0, 0.068, 0, 0.007, 0.0008, '#4a1a14', 10);
        },
        [-0.035 + i * 0.02, 0.0105, (i % 2) * 0.01],
        [0, 0.15 * i - 0.2, -PI / 2],
      );
    }
    cyl('metal', 0.045, 0, -0.04, 0.0105, 0.014, K.brass, 12);
    cyl('plastic', 0.045, 0.014, -0.04, 0.0095, 0.054, '#a8302a', 12);
  },
  ammo_rivet() {
    lathe('metal', [[0, 0], [0.04, 0], [0.042, 0.004], [0.042, 0.03], [0.04, 0.031], [0.039, 0.006, '#4a4a46'], [0, 0.006]], [0, 0, 0], '#6a6c68', 18);
    lathe('metal', [[0, 0.006], [0.039, 0.006], [0.035, 0.02], [0, 0.024]], [0, 0, 0], '#4a4a46', 12);
    const n = hi() ? 9 : 4;
    for (let i = 0; i < n; i++) {
      const a = i * 2.3,
        r = (i % 3) * 0.012;
      lathe('metal', [[0.008, 0], [0.007, 0.003], [0.004, 0.0045], [0, 0.005]], [Math.cos(a) * r, 0.0235 - r * 0.15, Math.sin(a) * r], K.chrome, 7);
    }
    label(0, 0.008, 0, 0.0423, 0.014, '#c8b040', undefined, 18);
  },
  ammo_nail() {
    // Two collated nail strips.
    for (const [z, a] of [
      [0, 0],
      [0.03, 0.15],
    ] as [number, number][]) {
      xf(
        () => {
          bx('metal', [0, 0.004, 0], [0.14, 0.008, 0.002], '#8a8c88');
          bx('metal', [0, 0.004, 0.0], [0.14, 0.003, 0.06], '#8a8c88', [0, 0, 0]);
          bx('paper', [0, 0.005, 0.01], [0.142, 0.009, 0.006], '#c8a040');
          bx('metal', [0, 0.004, -0.031], [0.142, 0.008, 0.004], '#a8aaa6');
        },
        [0, 0, z],
        [0, a, 0],
      );
    }
  },
  ammo_harpoon() {
    for (let i = 0; i < 3; i++) {
      xf(
        () => {
          rod('metal', [0, 0, -0.22], [0, 0, 0.2], 0.007, 0.007, '#6a6c68', 6);
          rod('metal', [0, 0, 0.2], [0, 0, 0.26], 0.012, 0.0005, K.chrome, 8);
          if (hi()) for (const s of [-1, 1]) rod('metal', [0, 0, 0.21], [s * 0.012, 0, 0.19], 0.0015, 0.001, K.chrome, 4);
          for (const r of [0, PI / 2]) blade('plastic', [0, 0, -0.22], [0, 0, -0.16], [0.045, 0.03, 0.006], '#c8502a', r);
        },
        [-0.016 + i * 0.016, 0.008 + (i === 1 ? 0.012 : 0), 0],
        [0, 0.03 * (i - 1), 0],
      );
    }
    for (const z of [-0.08, 0.08]) torus('cloth', [0, 0.012, z], 0.02, 0.003, '#8a7a5a', [0, 0, 0], 12, PI * 2, 4);
  },
  ammo_cell() {
    for (const [x, z, a] of [
      [0, 0, 0],
      [0.035, 0.02, 0.6],
    ] as [number, number, number][]) {
      xf(
        () => {
          lathe('metal', [[0, 0], [0.012, 0], [0.013, 0.004, '#3a3e44'], [0.013, 0.045, K.chrome], [0.012, 0.05], [0.005, 0.05], [0.005, 0.054], [0, 0.054]], [0, 0, 0], '#3a3e44', 12);
          band('glow', 0, 0.018, 0, 0.0133, 0.01, '#4ad0e0', 12);
        },
        [x, 0.013, z],
        [0, a, -PI / 2],
      );
    }
  },
  ammo_rocket() {
    xf(
      () => {
        lathe('metal', [[0, 0, '#3a3a34'], [0.03, 0], [0.035, 0.03, '#4e5638'], [0.035, 0.32], [0.032, 0.38, '#a8302a'], [0.022, 0.42], [0.008, 0.45], [0, 0.455]], [0, 0, 0], '#4e5638', 16);
        for (let i = 0; i < 4; i++) {
          const a = (i / 4) * PI * 2;
          bx('metal', [Math.cos(a) * 0.045, 0.03, Math.sin(a) * 0.045], [0.02, 0.06, 0.003], '#3a3e30', [0, -a, 0]);
        }
        if (hi()) band('paper', 0, 0.2, 0, 0.0352, 0.012, '#c8b040', 16);
      },
      [0, 0.035, 0],
      [0, 0.2, -PI / 2],
    );
  },
  // ------------------------------------------------------------ thrown
  grenade_pipe() {
    xf(
      () => {
        rod('metal', [0, -0.06, 0], [0, 0.06, 0], 0.022, 0.022, '#5a5c58', 14);
        for (const s of [-1, 1]) facet('metal', 8, [0, s * 0.068, 0], 0.027, 0.027, 0.018, '#4a4c48');
        for (const y of [-0.025, 0.02]) band('cloth', 0, y, 0, 0.0228, 0.016, '#2a2a28', 14);
        sweep('cloth', [[0, 0.077, 0], [0.005, 0.09, 0], [0.02, 0.1, 0.0], [0.03, 0.1, 0.01]], 0.0018, '#6a5a4a', 3, 3);
      },
      [0, 0.027, 0],
      [0, 0.3, PI / 2],
    );
  },
  grenade_emp() {
    lathe('metal', [[0, 0], [0.03, 0.0], [0.04, 0.012], [0.042, 0.04], [0.036, 0.06], [0.012, 0.07], [0, 0.07]], [0, 0, 0], '#3a4250', 16);
    band('glow', 0, 0.024, 0, 0.0422, 0.004, '#5ab0ff', 16);
    band('glow', 0, 0.044, 0, 0.0412, 0.004, '#5ab0ff', 16);
    cyl('metal', 0, 0.068, 0, 0.012, 0.016, K.steel, 10);
    rb('metal', [0.02, 0.066, 0], [0.04, 0.006, 0.012], 0.002, K.steel, [0, 0, -0.4]);
    torus('metal', [-0.02, 0.08, 0], 0.01, 0.0015, K.chrome, [0, PI / 2, 0], 10, PI * 2, 4);
  },
  grenade_toxin() {
    lathe('metal', [[0, 0], [0.028, 0], [0.03, 0.006], [0.03, 0.1], [0.026, 0.106], [0, 0.106]], [0, 0, 0], '#5a6a3a', 16);
    band('paper', 0, 0.05, 0, 0.0303, 0.016, '#c8b030', 16);
    if (hi()) for (let i = 0; i < 4; i++) bx('paper', [Math.sin(i * 1.57) * 0.0305, 0.058, Math.cos(i * 1.57) * 0.0305], [0.004, 0.018, 0.001], '#1a1a1a', [0, i * 1.57, 0.6]);
    cyl('metal', 0, 0.106, 0, 0.012, 0.016, K.steel, 10);
    rb('metal', [0.022, 0.1, 0], [0.006, 0.05, 0.012], 0.002, K.steel, [0, 0, -0.12]);
    torus('metal', [-0.02, 0.118, 0], 0.01, 0.0015, K.chrome, [0, PI / 2, 0], 10, PI * 2, 4);
  },
  mine_pressure() {
    lathe('metal', [[0, 0, '#3a3c2e'], [0.1, 0], [0.105, 0.008, '#4e5638'], [0.105, 0.04], [0.095, 0.05], [0.06, 0.052], [0.055, 0.06, '#3a3c2e'], [0.05, 0.065], [0, 0.066]], [0, 0, 0], '#4e5638', 20);
    if (hi()) for (let i = 0; i < 6; i++) cyl('metal', Math.cos(i * 1.047) * 0.08, 0.05, Math.sin(i * 1.047) * 0.08, 0.005, 0.003, K.steelD, 6);
    cyl('glow', 0.07, 0.048, 0.04, 0.005, 0.004, '#e03020', 8);
    if (hi()) band('paper', 0, 0.02, 0, 0.1055, 0.008, '#c8b030', 20);
  },
  sea_bomb() {
    blotch(() => ball('metal', [0, 0.14, 0], 0.13, '#3a3c38', undefined, 16), K.rustD, 25, 0.25, 0.6);
    for (const [x, y, z] of [
      [0, 1, 0],
      [0.7, 0.5, 0.0],
      [-0.7, 0.5, 0.0],
      [0, 0.5, 0.7],
      [0, 0.5, -0.7],
      [0.6, -0.2, 0.6],
      [-0.6, -0.2, -0.6],
    ] as [number, number, number][]) {
      const l = Math.hypot(x, y, z);
      const d: V3 = [x / l, y / l, z / l];
      rod('metal', [d[0] * 0.12, 0.14 + d[1] * 0.12, d[2] * 0.12], [d[0] * 0.165, 0.14 + d[1] * 0.165, d[2] * 0.165], 0.014, 0.008, '#6a6a60', 8);
      if (hi()) ball('metal', [d[0] * 0.168, 0.14 + d[1] * 0.168, d[2] * 0.168], 0.008, '#8a8a7a', undefined, 6);
    }
    band('metal', 0, 0.135, 0, 0.1305, 0.012, '#5a5a50', 18);
  },
  sonar_pulse() {
    lathe('plastic', [[0, 0, '#2a2a2a'], [0.04, 0], [0.042, 0.006, '#d8c040'], [0.042, 0.035], [0.035, 0.045], [0, 0.046]], [0, 0, 0], '#d8c040', 16);
    band('glow', 0, 0.02, 0, 0.0425, 0.006, '#5ae0d0', 16);
    rod('metal', [0.0, 0.045, 0], [0.0, 0.11, 0], 0.002, 0.0015, K.steelD, 5);
    ball('glow', [0, 0.112, 0], 0.004, '#e04030', undefined, 6);
  },
};

// ---------------------------------------------------------------- shared organics / devices

function corecell(lit: boolean): void {
  xf(
    () => {
      lathe('metal', [[0, 0], [0.032, 0], [0.036, 0.006], [0.036, 0.03], [0.03, 0.034]], [0, 0, 0], '#4a5058', 16);
      lathe('metal', [[0.03, 0.126], [0.036, 0.13], [0.036, 0.154], [0.03, 0.16], [0.014, 0.16], [0.014, 0.17], [0, 0.17]], [0, 0, 0], '#4a5058', 16);
      cyl(lit ? 'glow' : 'plastic', 0, 0.034, 0, 0.022, 0.092, lit ? '#6af0ff' : '#2a4448', 12);
      cyl('glass', 0, 0.034, 0, 0.03, 0.092, '#a8d0d8', 16, 0.03, true);
      for (let i = 0; i < 4; i++) {
        const a = (i / 4) * PI * 2 + PI / 4;
        rod('metal', [Math.cos(a) * 0.032, 0.03, Math.sin(a) * 0.032], [Math.cos(a) * 0.032, 0.13, Math.sin(a) * 0.032], 0.004, 0.004, '#5a6068', 6);
      }
      if (!lit) band('paper', 0, 0.008, 0, 0.0362, 0.012, '#a8302a', 16);
    },
    [0, 0.036, 0],
    [0, 0.3, -PI / 2],
  );
}
function claw(at: V3, shell: C, lite: C): void {
  xf(
    () => {
      ball('ceramic', [0, 0.025, 0], 0.03, shell, [1.7, 0.8, 1], 10);
      // Pincer fingers.
      rod('ceramic', [0.04, 0.03, 0.008], [0.1, 0.028, 0.012], 0.012, 0.003, shell, 8);
      rod('ceramic', [0.04, 0.02, -0.01], [0.09, 0.016, -0.02], 0.009, 0.003, lite, 8);
      capsule('ceramic', [-0.04, 0.02, 0], [-0.09, 0.016, 0.01], 0.014, shell, 8);
    },
    at,
  );
}
function crab(c: C): void {
  lathe('ceramic', [[0, 0.01], [0.07, 0.012], [0.075, 0.025], [0.06, 0.042], [0.03, 0.05], [0, 0.052]], [0, 0, 0], c, 16, undefined, [1, 1, 0.72]);
  lathe('ceramic', [[0, 0.004], [0.06, 0.006], [0.07, 0.012]], [0, 0, 0], '#d8a080', 12, undefined, [1, 1, 0.72]);
  for (const s of [-1, 1]) {
    for (let i = 0; i < 4; i++) {
      const z = -0.03 + i * 0.018;
      const a: V3 = [s * 0.06, 0.018, z],
        k: V3 = [s * 0.1, 0.035, z - 0.01 + i * 0.006],
        f: V3 = [s * 0.13, 0.003, z - 0.02 + i * 0.012];
      rod('ceramic', a, k, 0.006, 0.005, c, 5);
      rod('ceramic', k, f, 0.005, 0.0015, c, 5);
    }
    // Claws forward.
    const sh: V3 = [s * 0.05, 0.02, 0.04],
      el: V3 = [s * 0.08, 0.025, 0.08];
    rod('ceramic', sh, el, 0.009, 0.01, c, 6);
    ball('ceramic', [s * 0.07, 0.025, 0.11], 0.022, c, [0.9, 0.7, 1.5], 8, [0, s * 0.4, 0]);
    rod('ceramic', [s * 0.065, 0.028, 0.135], [s * 0.055, 0.026, 0.16], 0.008, 0.002, '#e0c0a0', 5);
    if (hi()) ball('plastic', [s * 0.015, 0.05, 0.05], 0.004, '#1a1a1a', undefined, 6);
  }
}
function fish(c: C, back: C, grilled: boolean): void {
  // Fish lying on its side, head towards +X.
  xf(
    () => {
      paint(
        () => lathe('plastic', [[0, -0.13], [0.012, -0.11], [0.03, -0.06], [0.036, 0.0], [0.032, 0.04], [0.02, 0.075], [0.008, 0.09], [0, 0.092]], [0, 0, 0], c, 14, undefined, [1, 1, 0.42]),
        (p, n, col) => {
          if (n.x < -0.2) col.lerp(new THREE.Color(back), Math.min(1, -n.x));
          if (grilled && Math.abs(Math.sin(p.y * 90)) > 0.85 && n.z > 0) col.multiplyScalar(0.35);
        },
      );
      blade('plastic', [0, -0.12, 0], [0, -0.175, 0], [0.01, 0.04, 0.07], back, 0);
      blade('plastic', [-0.03, -0.02, 0], [-0.045, 0.02, 0], [0.03, 0.02, 0.0], back, 0);
      if (hi()) ball('plastic', [0.012, 0.068, 0.012], 0.0045, grilled ? '#e0d8c0' : '#1a1a1a', undefined, 6);
      if (grilled) rod('wood', [0, -0.2, 0], [0, 0.16, 0], 0.003, 0.0025, '#8a6a44', 5);
    },
    [0, 0.016, 0],
    [PI / 2, 0, -PI / 2],
  );
}
function injector(c: C, liquid: C): void {
  xf(
    () => {
      rod('glass', [0, 0, 0], [0, 0.08, 0], 0.009, 0.009, '#d8e0e0', 12);
      rod('plastic', [0, 0.004, 0], [0, 0.06, 0], 0.0075, 0.0075, liquid, 10);
      rod('plastic', [0, -0.03, 0], [0, 0.0, 0], 0.01, 0.01, c, 12);
      rod('plastic', [0, 0.08, 0], [0, 0.095, 0], 0.01, 0.007, c, 12);
      rod('metal', [0, 0.095, 0], [0, 0.11, 0], 0.001, 0.0008, K.chrome, 4);
      bx('plastic', [0, -0.028, 0], [0.03, 0.004, 0.012], c);
      cyl('plastic', 0, -0.045, 0, 0.004, 0.015, '#e0e0e0', 6);
      cyl('plastic', 0, -0.048, 0, 0.008, 0.003, '#e0e0e0', 8);
      band('paper', 0, 0.065, 0, 0.0093, 0.01, '#e0dccc', 12);
    },
    [0, 0.01, 0],
    [0, 0.4, -PI / 2],
  );
}

// ================================================================ components (c_<component>)

const COMPONENT_MODELS: Record<string, Model> = {
  steel() {
    for (let i = 0; i < 3; i++) bx('metal', [0, 0.006 + (i === 2 ? 0.012 : 0), -0.02 + i * 0.02 - (i === 2 ? 0.01 : 0)], [0.18, 0.012, 0.018], i === 1 ? '#6a6c68' : '#7a7c78', [0, i === 2 ? 0.3 : 0.05 * i, 0]);
    weather(K.rust, 40, 0.3);
  },
  copper() {
    MODELS.copper_wire!();
  },
  aluminium() {
    for (let i = 0; i < 4; i++) bx('metal', [i * 0.004, 0.001 + i * 0.002, i * 0.003], [0.16, 0.0015, 0.12], i % 2 ? '#a8acae' : K.alu, [0, i * 0.12, 0]);
    xf(() => bx('metal', [0, 0, 0], [0.1, 0.0015, 0.06], K.alu), [0.03, 0.025, 0.01], [0.4, 0.2, 0.2]);
  },
  plastic() {
    sack('#d8d4c8', 0.08);
    if (hi()) for (let i = 0; i < 5; i++) ball('plastic', [0.06 + (i % 3) * 0.01, 0.004, 0.04 + i * 0.006], 0.004, ['#c84a2a', '#2a6a9a', '#d8c040'][i % 3]!, undefined, 6);
  },
  rubber() {
    xf(
      () => {
        const pts: LP[] = [];
        for (let i = 0; i <= 6; i++) pts.push([0.006 + i * 0.006, 0, i % 2 ? '#1e1e1e' : '#2e2e2c']);
        lathe('rubber', [[0.006, 0], ...pts.slice(1), [0.042, 0.05], [0.006, 0.05]], [0, 0, 0], '#2a2a2a', 18);
      },
      [0, 0.042, -0.025],
      [PI / 2, 0, 0],
    );
    bx('rubber', [0, 0.002, 0.08], [0.05, 0.004, 0.08], '#2a2a2a');
  },
  glass() {
    lathe('glass', [[0, 0.003], [0.03, 0], [0.033, 0.005], [0.033, 0.07], [0.028, 0.08], [0.028, 0.09], [0, 0.09]], [0, 0, 0], '#c8d8d0', 16);
    for (let i = 0; i < (hi() ? 6 : 3); i++) lump('glass', [Math.cos(i * 2.1) * 0.015, 0.012 + (i % 3) * 0.012, Math.sin(i * 2.1) * 0.015], 0.012, ['#6aa07a', '#a0c8c0', '#8a6a3a'][i % 3]!, [1, 0.5, 1], i + 2);
  },
  cloth() {
    xf(
      () => {
        cyl('cloth', 0, -0.09, 0, 0.04, 0.18, '#6a7a8a', 14);
        if (hi()) for (const y of [-0.0901, 0.0901]) cyl('cloth', 0, y - 0.0003, 0, 0.026, 0.0006, '#5a6a7a', 12);
        for (const y of [-0.05, 0.05]) band('cloth', 0, y, 0, 0.0405, 0.006, '#8a7a5a', 14);
      },
      [0, 0.04, 0],
      [0, 0.3, PI / 2],
    );
  },
  glue() {
    lathe('metal', [[0, 0], [0.032, 0], [0.034, 0.004], [0.034, 0.05], [0.036, 0.054], [0.032, 0.055], [0.031, 0.045, '#c8b070'], [0, 0.045]], [0, 0, 0], '#7a7c78', 16);
    label(0, 0.012, 0, 0.0344, 0.028, '#d8c890', '#a8302a', 16);
    rod('wood', [0.0, 0.04, 0], [0.03, 0.12, 0.01], 0.004, 0.004, '#a8845a', 6);
    rod('cloth', [-0.004, 0.03, -0.001], [0.0, 0.045, 0.0], 0.007, 0.005, '#c8b070', 6);
  },
  circuitry() {
    bx('plastic', [0, 0.0008, 0], [0.07, 0.0016, 0.05], '#2e5a3a');
    for (const [x, z, w] of [
      [-0.012, 0, 0.026],
      [0.022, 0.012, 0.014],
    ] as [number, number, number][]) {
      rb('plastic', [x, 0.004, z], [w, 0.004, w * 0.7], 0.0008, '#1a1a1a');
      if (hi()) for (let i = 0; i < 5; i++) for (const s of [-1, 1]) bx('metal', [x - w * 0.4 + i * w * 0.2, 0.0025, z + s * w * 0.4], [0.0015, 0.0008, 0.004], K.chrome);
    }
    rb('plastic', [0.06, 0.0025, -0.03], [0.022, 0.003, 0.016], 0.0008, '#1a1a1a', [0, 0.5, 0]);
  },
  fiberoptics() {
    for (let i = 0; i < 6; i++) {
      const o = (i - 2.5) * 0.004;
      sweep('plastic', [[-0.1, 0.005, o], [-0.02, 0.005 + (i % 2) * 0.002, o * 1.5], [0.06, 0.005, o * 3], [0.1, 0.004, o * 5]], 0.002, '#2a2a2a', 3, 3);
      ball('glow', [0.1, 0.004, o * 5], 0.0025, '#6af0e0', undefined, 6);
    }
    for (const x of [-0.04, 0.02]) torus('cloth', [x, 0.006, 0], 0.012, 0.002, '#c8402a', [0, PI / 2, 0], 10, PI * 2, 4);
  },
  battery() {
    for (const [x, a] of [
      [0, 0],
      [0.03, 0.4],
    ] as [number, number][]) {
      xf(
        () => {
          lathe('metal', [[0, 0], [0.013, 0], [0.0135, 0.002, '#3a6a3a'], [0.0135, 0.048, '#c8b040'], [0.0135, 0.058], [0.012, 0.06, K.chrome], [0.005, 0.06], [0.005, 0.063], [0, 0.063]], [0, 0, 0], '#3a6a3a', 12);
        },
        [x, 0.0135, 0],
        [0, a, -PI / 2],
      );
    }
  },
  chemicals() {
    lathe('glass', [[0, 0.002], [0.045, 0], [0.047, 0.006], [0.02, 0.09], [0.014, 0.1], [0.014, 0.125], [0.016, 0.128], [0, 0.128]], [0, 0, 0], '#d0e0dc', 16);
    lathe('plastic', [[0, 0.003], [0.043, 0.002], [0.043, 0.008], [0.03, 0.045], [0, 0.045]], [0, 0, 0], '#6ac05a', 14);
    lathe('rubber', [[0.012, 0.118], [0.014, 0.14], [0, 0.14]], [0, 0, 0], '#5a4a3a', 10);
    if (hi()) band('paper', 0, 0.07, 0, 0.0275, 0.012, '#e8e0c8', 14, PI, 0, undefined);
  },
  alloy() {
    xf(() => facet('metal', 4, [0, 0.016, 0], 0.07, 0.055, 0.032, '#6a86a8'), [0, 0, 0], [0, 0, 0], [1.5, 1, 0.75]);
    if (hi()) bx('glow', [0, 0.0322, 0], [0.04, 0.0005, 0.006], '#5ac0f0');
  },
  corecell() {
    corecell(true);
  },
  wood() {
    for (let i = 0; i < 3; i++) bx('wood', [0, 0.008 + i * 0.016, 0], [0.22, 0.016, 0.05], i % 2 ? '#8a6a44' : '#a3845c', [0, i % 2 ? PI / 2 - 0.1 : 0.05 * i, 0]);
    if (hi()) for (const z of [-0.012, 0.012]) screwHead([0.08, 0.016, z], [0, 1, 0], 0.003, '#5a5a58');
  },
  screws() {
    const n = hi() ? 8 : 4;
    for (let i = 0; i < n; i++) {
      const a = i * 2.4;
      const p: V3 = [Math.cos(a) * 0.025 * ((i % 3) + 1) * 0.5, 0.004, Math.sin(a) * 0.02 * ((i % 3) + 1) * 0.5];
      const d: V3 = [Math.cos(a * 1.7), 0, Math.sin(a * 1.7)];
      rod('metal', p, [p[0] + d[0] * 0.035, 0.0035, p[2] + d[2] * 0.035], 0.0025, 0.0008, K.chrome, 6);
      rod('metal', [p[0] - d[0] * 0.003, 0.0045, p[2] - d[2] * 0.003], p, 0.0045, 0.0045, K.chrome, 8);
    }
  },
  spring() {
    for (const [x, z, a] of [
      [0, 0, 0],
      [0.04, 0.02, 0.7],
    ] as [number, number, number][])
      xf(() => sweep('metal', helix([0, 0, 0], [0, 1, 0], 0.01, 0.05, 7, 7), 0.0015, '#8a8c88', 4, 1), [x, 0.012, z], [0, a, PI / 2]);
  },
  gears() {
    gear('metal', [0, 0.004, 0], 0.035, 0.029, 0.006, 14, 0.008, '#8a8c88');
    gear('metal', [0.04, 0.012, 0.02], 0.022, 0.017, 0.004, 10, 0.008, '#a8884a', [-PI / 2 - 0.15, 0, 0.1]);
  },
  ceramic() {
    for (let i = 0; i < (hi() ? 5 : 3); i++) {
      const a = i * 1.3;
      lump('ceramic', [Math.cos(a) * 0.03, 0.006, Math.sin(a) * 0.025], 0.025, i % 2 ? '#e0dcd0' : '#d8d4c8', [1, 0.18, 0.8], i + 11, [0, a, 0.1]);
      if (hi() && i % 2 === 0) bx('ceramic', [Math.cos(a) * 0.03, 0.0095, Math.sin(a) * 0.025], [0.02, 0.0006, 0.004], '#3a5a8a', [0, a, 0]);
    }
  },
  oil() {
    rb('metal', [0, 0.06, 0], [0.08, 0.12, 0.035], 0.01, '#3a3a34', undefined, 2);
    lathe('metal', [[0.012, 0.115], [0.012, 0.14], [0, 0.14]], [0.02, 0, 0], '#5a5a50', 10);
    cyl('metal', 0.02, 0.135, 0, 0.014, 0.012, '#a8302a', 10);
    bx('paper', [0, 0.06, 0.0182], [0.06, 0.05, 0.001], '#c8a030');
    weather('#1a1410', 40, 0.4);
  },
};

// ================================================================ magazines, apparel, weapons, quest & fallbacks

function hash(s: string): number {
  let h = 2166136261;
  for (let i = 0; i < s.length; i++) h = Math.imul(h ^ s.charCodeAt(i), 16777619);
  return h >>> 0;
}
function hsl(h: number, s: number, l: number): string {
  return `#${new THREE.Color().setHSL(h, s, l, THREE.SRGBColorSpace).getHexString(THREE.SRGBColorSpace)}`;
}

function magazine(series: string, issue: number): void {
  const h = hash(series);
  const cover = hsl((h % 360) / 360, 0.45, 0.38);
  const accent = hsl(((h >> 9) % 360) / 360, 0.5, 0.6);
  const W = 0.21,
    D = 0.28;
  bx('paper', [0, 0.0032, 0], [W - 0.004, 0.0052, D - 0.004], '#d8d0bc');
  bx('paper', [0, 0.0062, 0], [W, 0.0006, D], cover);
  bx('paper', [0, 0.0003, 0], [W, 0.0006, D], cover);
  bx('paper', [-W / 2 + 0.0003, 0.0032, 0], [0.0006, 0.0064, D], cover);
  // Masthead and cover picture.
  bx('paper', [0, 0.0066, -D / 2 + 0.03], [W - 0.02, 0.0004, 0.04], accent);
  bx('paper', [0.01, 0.0066, 0.04], [W - 0.06, 0.0004, 0.14], hsl((((h >> 5) + issue * 70) % 360) / 360, 0.3, 0.5));
  if (hi()) {
    bx('paper', [-0.06, 0.0069, 0.04], [0.04, 0.0003, 0.05], '#d8d0bc');
    bx('paper', [0.07, 0.0066, -D / 2 + 0.07], [0.04, 0.0004, 0.012], '#e8e0cc');
    for (let i = 0; i < issue; i++) bx('paper', [0.08 - i * 0.008, 0.0068, D / 2 - 0.015], [0.005, 0.0003, 0.008], '#e8e0cc');
  }
}

/** Folded garment bundle. */
function garment(c: C, trim: C, mat: ItemMat = 'cloth', layers = 3): void {
  for (let i = 0; i < layers; i++) rb(mat, [0.004 * (i % 2), 0.012 + i * 0.022, 0.003 * i], [0.3 - i * 0.02, 0.024, 0.22 - i * 0.015], 0.01, i === layers - 1 ? c : `#${new THREE.Color(c).multiplyScalar(0.88 + i * 0.05).getHexString()}`, [0, i * 0.04, 0], 2);
  // A sleeve folded over the top and a trim band.
  capsule(mat, [-0.12, layers * 0.022 + 0.008, 0.06], [0.1, layers * 0.022 + 0.01, 0.07], 0.016, c, 8);
  bx(mat, [0, layers * 0.022 + 0.0015, -0.07], [0.24, 0.003, 0.02], trim);
}
function apparel(id: string, slot: string): void {
  const set = id.startsWith('armor_') ? id.split('_')[1] : '';
  const base = set === 'scrap' ? K.rust : set === 'rubber' ? '#2a2c2a' : set === 'plate' ? '#7a7e80' : '';
  const mat: ItemMat = set === 'rubber' ? 'rubber' : 'metal';
  if (base) {
    if (slot === 'head') {
      lathe(mat, [[0.115, 0], [0.112, 0.03], [0.1, 0.075], [0.07, 0.11], [0.03, 0.125], [0, 0.127]], [0, 0, 0], base, 18);
      lathe(mat, [[0.11, 0.002], [0.13, 0.0], [0.13, 0.006], [0.112, 0.008]], [0, 0, 0], base, 18);
      bx('glass', [0, 0.05, 0.105], [0.13, 0.03, 0.012], '#2a3a3a', [-0.25, 0, 0]);
    } else if (slot === 'chest') {
      shell(mat, [0, 0, 0], 0.17, 0.34, PI * 0.85, base, [-PI / 2, 0, 0], [1, 1, 0.55]);
      for (const s of [-1, 1]) xf(() => shell('cloth', [0, 0, 0], 0.172, 0.03, PI * 0.85, '#4a3424', [-PI / 2, 0, 0], [1, 1, 0.56]), [0, 0, s * 0.1]);
      for (const s of [-1, 1]) bx('cloth', [s * 0.07, 0.085, -0.19], [0.03, 0.006, 0.08], '#4a3424', [0.5, 0, 0]);
    } else {
      shell(mat, [0, 0, 0], 0.055, slot === 'leg' ? 0.26 : 0.2, PI * 1.25, base, [-PI / 2, 0, 0]);
      for (const z of [-0.05, 0.05]) torus('cloth', [0, 0.0, z], 0.057, 0.005, '#4a3424', [0, 0, PI / 2 - PI * 0.625], 12, PI * 1.25, 4);
    }
    weather(set === 'scrap' ? K.rustD : '#4a4a44', 30, 0.3);
    if (hi() && set !== 'rubber') for (let i = 0; i < 4; i++) screwHead([Math.cos(i * 1.57) * 0.05, 0.08, 0.06 + Math.sin(i * 1.57) * 0.01], [0, 1, 0], 0.004);
    return;
  }
  if (id === 'diver_hood') {
    xf(() => ball('rubber', [0, 0, 0], 0.1, '#1e2226', [0.9, 1.1, 1], 14), [0, 0.06, 0], [0, 0, 0], [1, 0.55, 1]);
    rod('metal', [0, 0.04, 0.09], [0, 0.04, 0.11], 0.015, 0.015, K.chrome, 10);
    return;
  }
  const c: Record<string, [C, C, ItemMat]> = {
    wetsuit: ['#1e2228', '#3a6a8a', 'rubber'],
    padded_underlayer: ['#8a8a7a', '#6a6a5a', 'cloth'],
    salvager_overalls: ['#4a5a6a', '#c8a040', 'cloth'],
    flottan_coat: ['#2a3a5a', '#b8a060', 'cloth'],
    raider_leathers: ['#5a3a24', '#8a8a84', 'cloth'],
  };
  const [col, trim, m] = c[id] ?? (slot === 'under' ? ['#7a7a6a', '#5a5a4a', 'cloth'] : slot === 'head' ? ['#4a4a42', '#2a2a2a', 'cloth'] : ['#5a5a4e', '#8a7a5a', 'cloth']);
  garment(col, trim, m);
}

function suitPart(id: string): void {
  // suit_m<mark>_<slot>: heavy diving-suit pieces; sm_*: small suit modules.
  const mark = Number(/suit_m(\d)/.exec(id)?.[1] ?? 1);
  const metal = mark === 3 ? '#8a9098' : mark === 2 ? '#7a6a4a' : '#6a5a44';
  if (id.startsWith('sm_')) {
    rb('metal', [0, 0.025, 0], [0.1, 0.05, 0.07], 0.008, '#4a5058');
    bx('plastic', [0, 0.051, 0], [0.07, 0.002, 0.045], '#2a2a2a');
    cyl('glow', 0.03, 0.05, 0.02, 0.005, 0.004, id.includes('core') ? '#6af0ff' : '#6af080', 8);
    for (const s of [-1, 1]) bx('metal', [s * 0.055, 0.015, 0], [0.012, 0.01, 0.05], K.steelD);
    sweep('rubber', [[-0.05, 0.02, -0.03], [-0.08, 0.01, -0.06], [-0.12, 0.004, -0.05]], 0.003, '#1a1a1a', 3, 3);
    return;
  }
  if (id.endsWith('_head')) {
    lathe('metal', [[0.13, 0], [0.14, 0.02], [0.14, 0.12], [0.12, 0.2], [0.07, 0.25], [0, 0.26]], [0, 0, 0], metal, 18);
    rod('metal', [0, 0.12, 0.12], [0, 0.12, 0.15], 0.06, 0.06, K.brass, 16);
    rod('glass', [0, 0.12, 0.148], [0, 0.12, 0.152], 0.048, 0.048, '#3a5a5a', 14);
    for (const s of [-1, 1]) rod('metal', [s * 0.12, 0.13, 0.03], [s * 0.15, 0.13, 0.03], 0.035, 0.035, K.brass, 12);
    torus('metal', [0, 0.02, 0], 0.135, 0.012, K.steelD, [PI / 2, 0, 0], 20, PI * 2, 6);
  } else if (id.endsWith('_torso')) {
    xf(() => lathe('metal', [[0.16, 0], [0.18, 0.12], [0.17, 0.26], [0.12, 0.34]], [0, 0, 0], metal, 16, undefined, [1, 1, 0.55]), [0, 0.05, -0.16], [-PI / 2, 0, 0]);
    rod('metal', [0, 0.1, 0.0], [0, 0.1, 0.06], 0.04, 0.04, K.steelD, 12);
    cyl('glow', 0, 0.098, 0.06, 0.025, 0.004, '#6af0ff', 12);
  } else {
    xf(
      () => {
        lathe('metal', [[0.055, 0], [0.06, 0.12], [0.05, 0.25]], [0, 0, 0], metal, 14);
        for (const y of [0.06, 0.14, 0.2]) band('rubber', 0, y, 0, 0.061, 0.012, '#2a2a2a', 14);
      },
      [0, 0.058, -0.12],
      [PI / 2, 0, 0],
    );
  }
  weather(K.rust, 30, 0.35);
}

// ---------------------------------------------------------------- weapons on the floor (simplified silhouettes)

function gunBody(len: number, stockC: C | null, barrelR: number, opts: { mag?: boolean; scope?: boolean; drum?: boolean; glow?: C; tube?: boolean; wide?: number } = {}): void {
  // Built in profile (z forward, y up), then laid on its side.
  xf(
    () => {
      const w = opts.wide ?? 0.03;
      // Receiver.
      rb('metal', [0, 0.0, 0], [w, 0.05, len * 0.3], 0.008, '#3a3c3c');
      // Barrel.
      rod('metal', [0, 0.012, len * 0.15], [0, 0.012, len * 0.62], barrelR, barrelR, '#2a2c2c', 10);
      if (opts.tube) rod('metal', [0, -0.012, len * 0.15], [0, -0.012, len * 0.5], barrelR * 0.9, barrelR * 0.9, '#4a3a2a', 10);
      // Grip and trigger guard.
      rb(stockC ? 'wood' : 'plastic', [0, -0.055, -len * 0.06], [w * 0.9, 0.08, 0.035], 0.008, stockC ?? '#2a2a2a', [0.3, 0, 0]);
      torus('metal', [0, -0.03, 0.0], 0.016, 0.002, '#2a2a2a', [0, PI / 2, 0], 8, PI, 3);
      if (stockC) slb('wood', roundPoly([[-len * 0.14, 0.015], [-len * 0.4, 0.0], [-len * 0.4, -0.06], [-len * 0.3, -0.055], [-len * 0.14, -0.02]], 0.01), w * 0.95, stockC);
      if (opts.mag) rb('metal', [0, -0.06, len * 0.08], [w * 0.8, 0.08, 0.03], 0.004, '#2a2a2a', [-0.15, 0, 0]);
      if (opts.drum) rod('metal', [-w * 0.6, -0.04, len * 0.08], [w * 0.6, -0.04, len * 0.08], 0.04, 0.04, '#2a2a2a', 14);
      if (opts.scope) {
        rod('metal', [0, 0.05, -len * 0.05], [0, 0.05, len * 0.18], 0.014, 0.014, '#1e1e1e', 10);
        rod('glass', [0, 0.05, len * 0.18], [0, 0.05, len * 0.185], 0.012, 0.012, '#3a5a6a', 10);
        for (const z of [0, len * 0.12]) bx('metal', [0, 0.033, z], [0.01, 0.02, 0.012], '#1e1e1e');
      }
      if (opts.glow) {
        for (let i = 0; i < 3; i++) band('glow', 0, 0, 0, barrelR * 1.6, 0.006, opts.glow, 10, PI * 2, 0, [PI / 2, 0, 0], [0, 0.012, len * (0.3 + i * 0.08)]);
      }
    },
    [0, 0.016, 0],
    [0, 0.4, PI / 2],
  );
}
function weaponModel(model: string): void {
  switch (model) {
    case 'pipe_pistol':
    case 'rivet_pistol':
    case 'plasma_pistol':
    case 'nail_gun':
      xf(
        () => {
          const pl = model === 'plasma_pistol';
          rod('metal', [0, 0.02, -0.04], [0, 0.02, 0.14], pl ? 0.014 : 0.011, pl ? 0.01 : 0.011, model === 'pipe_pistol' ? '#7a7c78' : model === 'nail_gun' ? '#c8a028' : '#3a3c40', 12);
          rb('metal', [0, 0.0, 0.0], [0.03, 0.04, 0.1], 0.008, model === 'nail_gun' ? '#c8a028' : '#3a3c3c');
          rb(model === 'pipe_pistol' ? 'wood' : 'plastic', [0, -0.05, -0.03], [0.028, 0.09, 0.035], 0.008, model === 'pipe_pistol' ? '#6a4a2e' : '#2a2a2a', [0.3, 0, 0]);
          torus('metal', [0, -0.025, 0.012], 0.016, 0.002, '#2a2a2a', [0, PI / 2, 0], 8, PI, 3);
          if (pl) for (let i = 0; i < 3; i++) band('glow', 0, 0, 0, 0.0155, 0.005, '#5ae0a0', 10, PI * 2, 0, [PI / 2, 0, 0], [0, 0.02, 0.03 + i * 0.03]);
          if (model === 'nail_gun') rb('metal', [0, -0.03, 0.09], [0.02, 0.05, 0.016], 0.003, '#3a3a3a');
        },
        [0, 0.016, 0],
        [0, 0.5, PI / 2],
      );
      return;
    case 'hunting_rifle':
      gunBody(0.9, '#6a4a2e', 0.009, { scope: true });
      return;
    case 'shotgun':
      gunBody(0.85, '#5a3a24', 0.013, { tube: true });
      return;
    case 'smg':
      gunBody(0.55, null, 0.009, { mag: true });
      return;
    case 'battle_rifle':
      gunBody(0.95, '#3a3c34', 0.01, { mag: true, scope: true });
      return;
    case 'laser_rifle':
      gunBody(0.85, '#4a4e52', 0.012, { glow: '#e04040' });
      return;
    case 'arc_cannon':
      gunBody(0.95, null, 0.025, { glow: '#5ab0ff', wide: 0.06, drum: true });
      return;
    case 'rocket_launcher':
      xf(
        () => {
          rod('metal', [0, 0, -0.5], [0, 0, 0.5], 0.05, 0.05, '#4e5638', 16);
          rod('metal', [0, 0, 0.5], [0, 0, 0.53], 0.055, 0.058, '#3a3e30', 16);
          rod('metal', [0, 0, -0.5], [0, 0, -0.53], 0.055, 0.058, '#3a3e30', 16);
          rb('plastic', [0, -0.08, 0.05], [0.03, 0.08, 0.035], 0.008, '#2a2a2a', [0.3, 0, 0]);
          rb('metal', [0, 0.06, 0.1], [0.02, 0.03, 0.06], 0.004, '#2a2a2a');
        },
        [0, 0.05, 0],
        [0, 0.4, 0],
      );
      return;
    case 'knife':
    case 'machete': {
      const L = model === 'knife' ? 0.13 : 0.42;
      xf(
        () => {
          rb('wood', [0, 0.0, -0.06], [0.025, 0.02, 0.11], 0.008, '#3a2a1e');
          slb('metal', roundPoly([[0, -0.01], [L * 0.85, -0.012], [L, model === 'knife' ? 0.008 : 0.02], [L * 0.7, 0.016], [0, 0.012]], 0.004), 0.003, K.chrome);
          bx('metal', [0, 0.0, 0.0], [0.03, 0.028, 0.006], K.steelD);
        },
        [0, 0.013, 0],
        [0, 0.3, PI / 2],
      );
      return;
    }
    case 'boathook':
      xf(
        () => {
          rod('wood', [0, 0, -0.7], [0, 0, 0.6], 0.016, 0.016, '#7a5a3c', 10);
          rod('metal', [0, 0, 0.6], [0, 0, 0.72], 0.014, 0.01, '#5a5c58', 10);
          torus('metal', [0, 0.04, 0.68], 0.04, 0.007, '#5a5c58', [0, PI / 2, 0], 12, PI * 1.2, 5);
        },
        [0, 0.016, 0],
        [0, 0.4, 0],
      );
      return;
    case 'shock_baton':
      xf(
        () => {
          rod('rubber', [0, 0, -0.25], [0, 0, 0.0], 0.016, 0.016, '#1e1e1e', 12);
          rod('metal', [0, 0, 0.0], [0, 0, 0.25], 0.013, 0.012, '#3a3c40', 12);
          band('glow', 0, 0, 0, 0.0135, 0.02, '#6ab0ff', 10, PI * 2, 0, [PI / 2, 0, 0], [0, 0, 0.2]);
        },
        [0, 0.016, 0],
        [0, 0.4, 0],
      );
      return;
    case 'power_fist':
      rb('metal', [0, 0.06, 0], [0.14, 0.12, 0.18], 0.03, '#5a5e60', undefined, 2);
      for (let i = 0; i < 4; i++) rb('metal', [-0.045 + i * 0.03, 0.07, 0.1], [0.026, 0.06, 0.04], 0.008, '#3a3c3c');
      for (const s of [-1, 1]) rod('metal', [s * 0.05, 0.12, -0.08], [s * 0.05, 0.12, 0.06], 0.015, 0.015, K.chrome, 10);
      return;
    default:
      gunBody(0.6, '#5a4030', 0.01);
  }
}

/** Generic sack (fallback, salt, pellets). */
function sack(c: C, s = 0.1): void {
  ball('cloth', [0, s * 0.55, 0], s, c, [1, 0.62, 0.8], 12);
  rod('cloth', [0, s * 1.0, 0], [0, s * 1.25, 0], s * 0.18, s * 0.3, c, 10);
  torus('cloth', [0, s * 1.05, 0], s * 0.17, s * 0.03, '#6a5a3a', [PI / 2, 0, 0], 10, PI * 2, 4);
}
function envelope(c: C = '#d8ceb0'): void {
  bx('paper', [0, 0.0015, 0], [0.16, 0.003, 0.11], c);
  xf(() => bx('paper', [0, 0, 0], [0.08, 0.0006, 0.08], '#cbc0a0'), [0, 0.0034, -0.02], [0, PI / 4, 0], [1.4, 1, 0.9]);
  if (hi()) bx('paper', [0.05, 0.0034, 0.03], [0.022, 0.0006, 0.026], '#8a4a3a');
}
function card(c: C, stripe: C): void {
  rb('plastic', [0, 0.0006, 0], [0.086, 0.0012, 0.054], 0.0006, c);
  bx('paper', [0.02, 0.0013, 0.0], [0.035, 0.0004, 0.03], '#e0dccc');
  bx('paper', [0, 0.0013, -0.02], [0.086, 0.0004, 0.008], stripe);
  if (hi()) bx('paper', [-0.025, 0.0013, 0.005], [0.022, 0.0004, 0.028], '#8a7a6a');
}
function device(c: C, glowC: C, w = 0.14, h = 0.06, d = 0.1): void {
  rb('metal', [0, h / 2, 0], [w, h, d], 0.01, c, undefined, 2);
  bx('plastic', [0, h + 0.001, 0], [w * 0.6, 0.002, d * 0.5], '#1e1e1e');
  cyl('glow', w * 0.35, h, d * 0.3, 0.006, 0.004, glowC, 8);
  if (hi()) for (const s of [-1, 1]) screwHead([s * w * 0.42, h, -d * 0.4], [0, 1, 0], 0.004);
}
function crate(w: number, h: number, d: number): void {
  rb('wood', [0, h / 2, 0], [w, h, d], 0.006, '#7a5a3a');
  for (const s of [-1, 1]) {
    bx('wood', [0, h * 0.25, s * (d / 2 + 0.003)], [w, 0.04, 0.006], '#5a4028');
    bx('wood', [0, h * 0.75, s * (d / 2 + 0.003)], [w, 0.04, 0.006], '#5a4028');
  }
  bx('paper', [0, h * 0.5, d / 2 + 0.007], [w * 0.4, h * 0.2, 0.001], '#c8b890');
}

const SPECIAL: Record<string, Model> = {
  family_photo() {
    bx('paper', [0, 0.0005, 0], [0.1, 0.001, 0.075], '#e0dccc');
    bx('paper', [0, 0.0012, 0], [0.09, 0.0006, 0.065], '#7a8a8a');
    bx('paper', [0, 0.0016, 0.012], [0.09, 0.0004, 0.04], '#4a5a5a');
    if (hi()) for (const x of [-0.025, 0, 0.022]) bx('paper', [x, 0.0019, -0.002], [0.008, 0.0004, 0.022], '#5a4436');
  },
  bobby_pin() {
    rod('metal', [-0.025, 0.001, -0.002], [0.025, 0.001, -0.002], 0.0008, 0.0008, '#2a2a2a', 4);
    rod('metal', [-0.025, 0.001, 0.002], [0.022, 0.001, 0.0025], 0.0008, 0.0008, '#2a2a2a', 4);
    torus('metal', [-0.025, 0.001, 0], 0.002, 0.0008, '#2a2a2a', [PI / 2, 0, PI / 2], 6, PI, 3);
  },
  code_breaker() {
    device('#5a5a4a', '#6af080', 0.12, 0.04, 0.08);
    if (hi()) for (let i = 0; i < 3; i++) for (let j = 0; j < 3; j++) bx('plastic', [-0.02 + i * 0.012, 0.042, -0.012 + j * 0.012], [0.009, 0.003, 0.009], '#c8c0a8');
    rod('metal', [0.05, 0.04, -0.03], [0.07, 0.15, -0.04], 0.0025, 0.0018, K.steelD, 5);
    sweep('rubber', [[-0.06, 0.02, 0.0], [-0.1, 0.01, 0.03], [-0.15, 0.003, 0.01]], 0.003, '#a8302a', 3, 3);
  },
  ilse_toolkit() {
    rb('cloth', [0, 0.07, 0], [0.34, 0.14, 0.16], 0.03, '#3a4a3a', undefined, 2);
    torus('rubber', [0, 0.14, 0], 0.06, 0.008, '#1e1e1e', [0, 0, 0], 12, PI, 4);
    bx('metal', [0, 0.141, 0], [0.3, 0.004, 0.01], K.chrome);
    bx('paper', [0.1, 0.08, 0.081], [0.05, 0.03, 0.002], '#c8b040');
  },
  drone_core() {
    device('#b8bcbc', '#5ab0ff', 0.08, 0.05, 0.08);
    sweep('rubber', [[0.04, 0.03, 0.0], [0.07, 0.02, 0.03], [0.1, 0.003, 0.02]], 0.003, '#c8b040', 3, 3);
  },
  orca_mod_armor() {
    xf(() => lathe('metal', [[0.12, 0], [0.13, 0.08], [0.12, 0.16]], [0, 0, 0], '#6a6e70', 12, undefined, [1, 1, 0.4]), [0, 0.04, -0.08], [PI / 2, 0, 0]);
    for (const s of [-1, 1]) bx('metal', [s * 0.1, 0.03, 0], [0.02, 0.02, 0.06], K.steelD);
    weather(K.rust, 30, 0.4);
  },
  orca_mod_arc() {
    rb('metal', [0, 0.01, 0], [0.14, 0.02, 0.1], 0.004, '#3a3c40');
    for (let i = 0; i < 3; i++) cyl('plastic', -0.04 + i * 0.03, 0.02, -0.02, 0.012, 0.05, '#2a4a8a', 12);
    lathe('metal', [[0.01, 0], [0.025, 0], [0.025, 0.04], [0.01, 0.04]], [0.045, 0.02, 0.02], K.copper, 14);
    cyl('glow', 0.045, 0.06, 0.02, 0.006, 0.004, '#5ab0ff', 8);
  },
  orca_mod_sonar() {
    lathe('plastic', [[0, 0], [0.07, 0], [0.072, 0.01], [0.06, 0.05], [0.03, 0.07], [0, 0.074]], [0, 0, 0], '#c8ccc8', 18);
    lathe('metal', [[0.072, 0], [0.074, 0.012], [0, 0.012]], [0, 0, 0], K.steelD, 18);
  },
  mq04_lyssnare() {
    rb('plastic', [0, 0.018, 0], [0.07, 0.036, 0.12], 0.008, '#4a4e48');
    bx('glass', [0, 0.0365, 0.02], [0.05, 0.001, 0.04], '#2a4a3a');
    cyl('glow', 0.02, 0.036, -0.03, 0.004, 0.003, '#6af080', 8);
    rod('metal', [-0.025, 0.03, -0.05], [-0.04, 0.05, -0.25], 0.0025, 0.0018, K.steelD, 5);
    for (const x of [-0.015, 0.01]) rod('plastic', [x, 0.036, -0.03], [x, 0.044, -0.03], 0.006, 0.006, '#1e1e1e', 10);
  },
  rq_supplies() {
    crate(0.4, 0.26, 0.3);
  },
  fl_flottan_1_ror() {
    xf(() => MODELS.vacuum_tube!(), [0, 0, 0], [0, 0, 0], [1.6, 1.6, 1.6]);
  },
  fl_flottan_2_filter() {
    rb('plastic', [0, 0.08, 0], [0.4, 0.16, 0.28], 0.02, '#3a5a7a', undefined, 2);
    for (const s of [-1, 1]) rb('plastic', [s * 0.12, 0.165, 0], [0.04, 0.012, 0.29], 0.004, '#c8b040');
    bx('paper', [0, 0.09, 0.141], [0.12, 0.06, 0.002], '#e0dccc');
  },
  fl_tidvakt_1_modul() {
    device('#4a5058', '#ffa040', 0.16, 0.06, 0.12);
    bx('paper', [0, 0.0615, 0.03], [0.06, 0.001, 0.02], '#c8c0a8');
    sweep('rubber', [[0.08, 0.03, 0.0], [0.12, 0.02, 0.05], [0.18, 0.003, 0.06]], 0.004, '#a8302a', 3, 3);
  },
  fl_konsortiet_3_matris() {
    rb('plastic', [0, 0.04, 0], [0.24, 0.08, 0.18], 0.015, '#d8dcdc', undefined, 2);
    bx('glass', [0, 0.081, 0], [0.16, 0.002, 0.11], '#a8c8d8');
    lump('glow', [0, 0.06, 0], 0.03, '#d8f0ff', [1.4, 0.5, 1], 5);
  },
  fl_barn_3_laddning() {
    for (const [x, z] of [
      [-0.08, 0],
      [0.08, 0],
      [0, 0.12],
    ] as [number, number][]) {
      lathe('metal', [[0, 0], [0.07, 0], [0.075, 0.01], [0.075, 0.2], [0.07, 0.21], [0, 0.21]], [x, 0, z], '#4a4e44', 16);
      if (hi()) for (const y of [0.05, 0.16]) band('metal', x, y, z, 0.0765, 0.008, '#3a3e34', 16);
      cyl('metal', x, 0.21, z, 0.02, 0.025, '#a8302a', 10);
    }
    weather(K.rust, 25, 0.2);
  },
  fl_rostkrok_muta_sida() {
    bx('paper', [0, 0.0005, 0], [0.15, 0.001, 0.21], '#d0c4a0');
    if (hi()) for (let i = 0; i < 9; i++) bx('paper', [-0.01, 0.0012, -0.08 + i * 0.018], [0.11, 0.0004, 0.002], '#4a3a2a');
  },
  sq_orkide_filter() {
    rb('plastic', [0, 0.03, 0], [0.18, 0.06, 0.12], 0.008, '#d8d8d0');
    for (let i = 0; i < 8; i++) bx('plastic', [-0.07 + i * 0.02, 0.0605, 0], [0.008, 0.002, 0.1], '#8a8a84');
  },
  sq_orkide_orkide() {
    lathe('glass', [[0, 0.004], [0.06, 0], [0.065, 0.006], [0.065, 0.2], [0.058, 0.215], [0.05, 0.22], [0, 0.22]], [0, 0, 0], '#d0e0dc', 18);
    lathe('wood', [[0, 0.004], [0.06, 0.004], [0.06, 0.04], [0, 0.04]], [0, 0, 0], '#3a2a1e', 14);
    rod('plastic', [0, 0.04, 0], [0.01, 0.16, 0], 0.003, 0.002, '#4a6a3a', 5);
    for (let i = 0; i < 3; i++) ball('plastic', [0.01 + Math.cos(i * 2) * 0.02, 0.15 + i * 0.012, Math.sin(i * 2) * 0.02], 0.014, '#d8a8d0', [1, 0.6, 1], 8);
    blade('plastic', [0, 0.045, 0], [0.05, 0.05, 0.02], [0.01, 0.025, 0.01], '#3a6a2a', PI / 2);
    lathe('metal', [[0.05, 0.218], [0.052, 0.232], [0, 0.234]], [0, 0, 0], '#8a8a84', 18);
  },
  sq_skuld_kompass() {
    lathe('metal', [[0, 0], [0.026, 0], [0.028, 0.004], [0.028, 0.01], [0.025, 0.012], [0, 0.012]], [0, 0, 0], K.brass, 18);
    cyl('paper', 0, 0.011, 0, 0.023, 0.0008, '#e0d8c4', 16);
    bx('metal', [0, 0.0125, 0], [0.003, 0.0006, 0.036], '#a8302a', [0, 0.3, 0]);
    lathe('glass', [[0.024, 0.0115], [0, 0.0135]], [0, 0, 0], '#e0e8e8', 16);
    xf(() => lathe('metal', [[0, 0], [0.028, 0], [0.028, 0.004], [0, 0.005]], [0, 0, 0], K.brass, 18), [0, 0.008, -0.028], [-1.9, 0, 0]);
  },
  sq_ekot_passerkort() {
    card('#d8dcdc', '#3a6a9a');
  },
  sq_flykting_bricka() {
    card('#e0e0d8', '#a8302a');
  },
  sq_saltmarknad_saltprov() {
    sack('#9a968a', 0.09);
  },
  sq_flykting_lista() {
    lump('glow', [0, 0.02, 0], 0.025, '#a8e0ff', [0.6, 1.6, 0.6], 9, [0, 0, PI / 2 - 0.2]);
    rb('metal', [0.045, 0.012, 0], [0.02, 0.024, 0.03], 0.004, K.steelD);
  },
  sq_luftskepp_skrivaren() {
    rb('plastic', [0, 0.06, 0], [0.3, 0.12, 0.22], 0.015, '#c8c4b8', undefined, 2);
    bx('plastic', [0, 0.121, -0.04], [0.24, 0.002, 0.06], '#2a2a2a');
    xf(() => bx('paper', [0, 0.05, 0], [0.2, 0.1, 0.001], '#e8e4d8'), [0, 0.12, -0.08], [-0.3, 0, 0]);
    bx('plastic', [0.1, 0.06, 0.111], [0.05, 0.02, 0.002], '#3a3a3a');
  },
  sq_ubaten_karna() {
    xf(() => corecell(true), [0, 0, 0], [0, 0, 0], [1.8, 1.8, 1.8]);
  },
  sq_tvillingar_pump() {
    MODELS.fan_motor!();
    xf(
      () => {
        lathe('metal', [[0, 0], [0.07, 0], [0.07, 0.06], [0, 0.06]], [0, 0, 0], '#3a5a7a', 16);
        rod('metal', [0, 0.03, 0.06], [0, 0.03, 0.14], 0.02, 0.02, '#3a5a7a', 10);
      },
      [0.14, 0.07, 0],
      [0, 0, -PI / 2],
    );
  },
  sq_koren_notbok() {
    MODELS.paperback!();
    bx('paper', [0, 0.0219, 0.0], [0.07, 0.0005, 0.12], '#2a2a2a');
  },
  sq_koren_inspelning() {
    rb('plastic', [0, 0.006, 0], [0.1, 0.012, 0.064], 0.002, '#2a2a2c');
    bx('paper', [0, 0.0123, 0.0], [0.09, 0.0006, 0.04], '#e0dccc');
    bx('glass', [0, 0.0126, -0.002], [0.05, 0.0006, 0.016], '#6a5a4a');
    for (const x of [-0.02, 0.02]) cyl('plastic', x, 0.012, -0.002, 0.007, 0.001, '#e0e0e0', 10);
  },
  quest_sack() {
    sack('#7a6a4a');
  },
};

/** Name-hint fallback for unknown ids: pick a fitting stand-in by keyword. */
function byHint(id: string): Model | null {
  const has = (...k: string[]) => k.some((s) => id.includes(s));
  if (has('brev', 'letter', 'sida', 'page', 'note', 'lista_papper')) return () => envelope();
  if (has('kort', 'card', 'bricka', 'badge', 'pass')) return () => card('#d8dcdc', '#3a6a9a');
  if (has('karna', 'core', 'cell')) return () => corecell(true);
  if (has('filter')) return SPECIAL.sq_orkide_filter!;
  if (has('photo', 'foto', 'bild')) return SPECIAL.family_photo!;
  if (has('kompass', 'compass', 'watch', 'klocka')) return SPECIAL.sq_skuld_kompass!;
  if (has('ror', 'tube')) return MODELS.vacuum_tube!;
  if (has('bok', 'book', 'journal', 'log')) return MODELS.paperback!;
  if (has('salt', 'sack', 'saeck', 'bag')) return SPECIAL.quest_sack!;
  if (has('modul', 'module', 'chip', 'drive', 'data', 'matris')) return () => device('#4a5058', '#6af080');
  if (has('key', 'nyckel')) return SPECIAL.bobby_pin!;
  return null;
}

function fallback(id: string): void {
  const def = ITEM.get(id);
  if (id.startsWith('mag_')) {
    const m = /^mag_(.+)_(\d+)$/.exec(id);
    magazine(def?.magazine?.series ?? m?.[1] ?? id, def?.magazine?.issue ?? Number(m?.[2] ?? 1));
    return;
  }
  if (id.startsWith('c_')) {
    const f = COMPONENT_MODELS[def?.componentOf ?? id.slice(2)];
    if (f) return f();
  }
  if (id.startsWith('suit_') || id.startsWith('sm_')) return suitPart(id);
  if (def?.category === 'apparel' || id.startsWith('armor_')) return apparel(id, def?.apparel?.slot ?? (id.split('_').pop() as string));
  if (def?.category === 'weapon' || id.startsWith('w_')) {
    const w = def?.weapon ? WEAPON.get(def.weapon) : undefined;
    return weaponModel(w?.model ?? def?.weapon ?? id.slice(2));
  }
  const hint = byHint(id);
  if (hint) return hint();
  switch (def?.category) {
    case 'aid':
      return MODELS.salve!();
    case 'ammo':
      return cardBox(0.07, 0.04, 0.05, '#8a7a5a', '#a8302a');
    case 'thrown':
      return MODELS.grenade_toxin!();
    case 'junk':
      return crate(0.12, 0.08, 0.1);
    case 'quest':
      return device('#4a5058', '#ffa040', 0.1, 0.05, 0.08);
    default:
      return sack('#7a6a4a', 0.08);
  }
}

// ================================================================ assembly & cache

interface Built {
  parts: Map<ItemMat, THREE.BufferGeometry>;
  bounds: { w: number; h: number; d: number };
  tris: number;
}
const cache = new Map<string, Built>();

function assemble(fn: () => void): Built {
  P = new Map();
  fn();
  // Normalise: bottom centre at the origin, resting on y = 0.
  let x0 = Infinity,
    y0 = Infinity,
    z0 = Infinity,
    x1 = -Infinity,
    y1 = -Infinity,
    z1 = -Infinity;
  for (const b of P.values())
    for (let i = 0; i < b.pos.length; i += 3) {
      const x = b.pos[i]!,
        y = b.pos[i + 1]!,
        z = b.pos[i + 2]!;
      if (x < x0) x0 = x;
      if (x > x1) x1 = x;
      if (y < y0) y0 = y;
      if (y > y1) y1 = y;
      if (z < z0) z0 = z;
      if (z > z1) z1 = z;
    }
  if (!Number.isFinite(x0)) throw new Error('empty item model');
  const cx = (x0 + x1) / 2,
    cz = (z0 + z1) / 2;
  const parts = new Map<ItemMat, THREE.BufferGeometry>();
  let tris = 0;
  for (const m of ITEM_MATS) {
    const b = P.get(m);
    if (!b || b.empty) continue;
    for (let i = 0; i < b.pos.length; i += 3) {
      b.pos[i] = b.pos[i]! - cx;
      b.pos[i + 1] = b.pos[i + 1]! - y0;
      b.pos[i + 2] = b.pos[i + 2]! - cz;
    }
    const g = b.build();
    for (const v of g.getAttribute('position').array) if (!Number.isFinite(v)) throw new Error('bad vertex');
    // Worn look: darker undersides and blotchy grime (none on glass and glows); box-projected UVs in metres.
    if (m === 'glass' || m === 'glow') toneGeometry(g, { ao: 0, grime: 0, uv: 0.15 });
    else toneGeometry(g, { ao: 0.22, grime: m === 'paper' ? 0.06 : 0.1, freq: 35, uv: 0.15 });
    tris += (g.index ? g.index.count : g.getAttribute('position').count) / 3;
    parts.set(m, g);
  }
  P = new Map();
  return { parts, bounds: { w: x1 - x0, h: y1 - y0, d: z1 - z0 }, tris };
}

function make(id: string): Built {
  const f = MODELS[id] ?? SPECIAL[id];
  try {
    return assemble(f ?? (() => fallback(id)));
  } catch {
    try {
      return assemble(() => sack('#7a6a4a', 0.08));
    } catch {
      return assemble(() => bx('cloth', [0, 0.05, 0], [0.1, 0.1, 0.1], '#7a6a4a'));
    }
  }
}

function get(id: string): Built {
  const key = `${id}@${GeoBuilder.segScale}/${GeoBuilder.detail ? 1 : 0}`;
  let b = cache.get(key);
  if (!b) {
    b = make(id);
    cache.set(key, b);
  }
  return b;
}

/**
 * Geometry for an item id, one BufferGeometry per surface class, in LOCAL item space:
 * origin at the bottom centre, resting on y = 0, facing +Z, real-world size in metres.
 * Every geometry carries position, normal, uv and color (vertex colour = albedo tint).
 * Cached per id and GeoBuilder.segScale/detail; never throws – unknown ids get a fallback.
 * The returned geometries are shared: do not dispose or mutate them.
 */
export function itemParts(id: string): ReadonlyMap<ItemMat, THREE.BufferGeometry> {
  return get(id).parts;
}
/** Axis-aligned size of the model (w along x, h, d along z), for placing items on shelves without overlap. */
export function itemBounds(id: string): { w: number; h: number; d: number } {
  const b = get(id).bounds;
  return { w: b.w, h: b.h, d: b.d };
}
/** Approximate triangle count of the model (sum over parts) – used by tests/budgets. */
export function itemTriangles(id: string): number {
  return get(id).tris;
}
/** True when the id has a hand-made model (not a category fallback). */
export function hasItemModel(id: string): boolean {
  return id in MODELS || id in SPECIAL || id.startsWith('c_') || id.startsWith('mag_');
}
/** Drop cached geometry (e.g. after a quality change); disposes it. */
export function clearItemCache(): void {
  for (const b of cache.values()) for (const g of b.parts.values()) g.dispose();
  cache.clear();
}
