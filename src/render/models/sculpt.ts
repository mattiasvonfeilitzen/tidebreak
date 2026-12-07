/**
 * Sculpting kit for smooth characters and creatures: one GeoBuilder per
 * surface (skin, cloth, metal…), helpers that place limbs between two
 * points, and a tone pass that darkens undersides and adds grime so the
 * vertex colours read as weathered rather than flat.
 */
import * as THREE from 'three';
import { GeoBuilder, type Xform } from '../GeoBuilder';
import { modelMaterial, type ModelSurface } from '../materials';

export type V3 = [number, number, number];

const _q = new THREE.Quaternion(),
  _r = new THREE.Quaternion(),
  _e = new THREE.Euler(),
  _up = new THREE.Vector3(0, 1, 0),
  _d = new THREE.Vector3();

/** Euler angles (XYZ) that turn +Y onto the direction a → b, optionally rolled about it. */
export function aim(a: V3, b: V3, roll = 0): V3 {
  _d.set(b[0] - a[0], b[1] - a[1], b[2] - a[2]).normalize();
  _q.setFromUnitVectors(_up, _d);
  if (roll) _q.multiply(_r.setFromAxisAngle(_up, roll));
  _e.setFromQuaternion(_q, 'XYZ');
  return [_e.x, _e.y, _e.z];
}

export const mid = (a: V3, b: V3): V3 => [(a[0] + b[0]) / 2, (a[1] + b[1]) / 2, (a[2] + b[2]) / 2];
export const dist = (a: V3, b: V3): number => Math.hypot(b[0] - a[0], b[1] - a[1], b[2] - a[2]);
export const lerp3 = (a: V3, b: V3, t: number): V3 => [a[0] + (b[0] - a[0]) * t, a[1] + (b[1] - a[1]) * t, a[2] + (b[2] - a[2]) * t];

/** Blend two colours (0 = a, 1 = b) into a hex string. */
export function mix(a: THREE.ColorRepresentation, b: THREE.ColorRepresentation, t: number): string {
  return `#${new THREE.Color(a).lerp(new THREE.Color(b), t).getHexString()}`;
}
/** Scale a colour's brightness. */
export function shade(c: THREE.ColorRepresentation, k: number): string {
  const col = new THREE.Color(c).multiplyScalar(k);
  return `#${new THREE.Color(Math.min(1, col.r), Math.min(1, col.g), Math.min(1, col.b)).getHexString()}`;
}

// Shared template geometries that GeoBuilder has no primitive for.
const shapes = new Map<string, THREE.BufferGeometry>();
function shape(key: string, make: () => THREE.BufferGeometry): THREE.BufferGeometry {
  let g = shapes.get(key);
  if (!g) {
    g = make();
    shapes.set(key, g);
  }
  return g;
}

/** Append the back faces of a geometry so thin shells (hoods, coat tails, fins) show from both sides. */
function twoSided(g: THREE.BufferGeometry): THREE.BufferGeometry {
  const src = g.index ? g.toNonIndexed() : g;
  const pos = src.getAttribute('position'),
    nor = src.getAttribute('normal'),
    uv = src.getAttribute('uv');
  const n = pos.count;
  const P = new Float32Array(n * 6),
    N = new Float32Array(n * 6),
    U = new Float32Array(n * 4);
  for (let i = 0; i < n; i++) {
    for (let k = 0; k < 3; k++) {
      P[i * 3 + k] = pos.getComponent(i, k);
      N[i * 3 + k] = nor.getComponent(i, k);
    }
    U[i * 2] = uv ? uv.getX(i) : 0;
    U[i * 2 + 1] = uv ? uv.getY(i) : 0;
  }
  for (let t = 0; t < n; t += 3)
    for (let k = 0; k < 3; k++) {
      const s = t + [0, 2, 1][k]!,
        d = n + t + k;
      for (let c = 0; c < 3; c++) {
        P[d * 3 + c] = pos.getComponent(s, c);
        N[d * 3 + c] = -nor.getComponent(s, c);
      }
      U[d * 2] = uv ? uv.getX(s) : 0;
      U[d * 2 + 1] = uv ? uv.getY(s) : 0;
    }
  const out = new THREE.BufferGeometry();
  out.setAttribute('position', new THREE.BufferAttribute(P, 3));
  out.setAttribute('normal', new THREE.BufferAttribute(N, 3));
  out.setAttribute('uv', new THREE.BufferAttribute(U, 2));
  return out;
}

/** Sphere cap from the +Y pole down to `theta` radians; with `gap` a front opening (around +Z) of that half-angle. */
export function capGeo(theta: number, seg = 16, gap = 0, both = false): THREE.BufferGeometry {
  seg = GeoBuilder.seg(seg, 6);
  return shape(`cap${theta.toFixed(3)}/${seg}/${gap.toFixed(3)}/${both}`, () => {
    const rows = Math.max(4, Math.round((seg * theta) / Math.PI));
    // SphereGeometry puts +Z at phi = π/2.
    const g = gap ? new THREE.SphereGeometry(1, seg, rows, Math.PI / 2 + gap, Math.PI * 2 - gap * 2, 0, theta) : new THREE.SphereGeometry(1, seg, rows, 0, Math.PI * 2, 0, theta);
    return both ? twoSided(g) : g;
  });
}

/** Lathe with an optional opening around +Z (coat fronts), optionally two-sided. */
export function latheGeo(points: [number, number][], seg = 16, gap = 0, both = false): THREE.BufferGeometry {
  seg = GeoBuilder.seg(seg, 6);
  return shape(`lg${seg}/${gap.toFixed(3)}/${both}:${points.map((p) => `${p[0].toFixed(3)},${p[1].toFixed(3)}`).join(';')}`, () => {
    const pts = points.map(([r, y]) => new THREE.Vector2(Math.max(0, r), y));
    const g = gap ? new THREE.LatheGeometry(pts, seg, gap, Math.PI * 2 - gap * 2) : new THREE.LatheGeometry(pts, seg);
    return both ? twoSided(g) : g;
  });
}

/** Flat leaf/blade lying in the XY plane, pointing +Y, two-sided: fins, kelp fronds, rotor blades. */
export function bladeGeo(widths: number[], seg = 1): THREE.BufferGeometry {
  return shape(`bl${seg}:${widths.map((w) => w.toFixed(3)).join(',')}`, () => {
    const pos: number[] = [],
      idx: number[] = [],
      uv: number[] = [];
    const n = widths.length;
    for (let i = 0; i < n; i++) {
      const y = i / (n - 1),
        w = widths[i]! / 2;
      for (let j = 0; j <= seg; j++) {
        const u = j / seg;
        // Slight camber so lighting varies across the blade.
        pos.push(-w + u * 2 * w, y, Math.sin(u * Math.PI) * w * 0.25);
        uv.push(u, y);
      }
    }
    const row = seg + 1;
    for (let i = 0; i < n - 1; i++)
      for (let j = 0; j < seg; j++) {
        const a = i * row + j;
        idx.push(a, a + 1, a + row + 1, a, a + row + 1, a + row);
      }
    const g = new THREE.BufferGeometry();
    g.setAttribute('position', new THREE.Float32BufferAttribute(pos, 3));
    g.setAttribute('uv', new THREE.Float32BufferAttribute(uv, 2));
    g.setIndex(idx);
    g.computeVertexNormals();
    return twoSided(g);
  });
}

/**
 * Lofted hull along Z from cross-sections. Each section is [z, halfWidth,
 * keelDepth, sheerHeight, flare]; the outline is a rounded U shape. Open on
 * top (gunwale) and two-sided so the inside of the boat shows.
 */
export function hullGeo(sections: [number, number, number, number, number][], around = 14): THREE.BufferGeometry {
  return shape(`hull${around}:${sections.map((s) => s.map((v) => v.toFixed(3)).join(',')).join(';')}`, () => {
    const pos: number[] = [],
      uv: number[] = [],
      idx: number[] = [];
    for (const [si, [z, hw, keel, sheer, flare]] of sections.entries()) {
      for (let j = 0; j <= around; j++) {
        // a runs from the port gunwale (−π/2) under the keel to starboard (+π/2).
        const a = -Math.PI / 2 + (j / around) * Math.PI;
        const s = Math.sin(a),
          c = Math.cos(a);
        const x = s * hw * (1 + flare * (1 - c));
        const y = c > 0 ? -keel * Math.pow(c, 0.7) : 0;
        pos.push(x, y + (1 - c) * sheer, z);
        uv.push(j / around, si / (sections.length - 1));
      }
    }
    const row = around + 1;
    for (let i = 0; i < sections.length - 1; i++)
      for (let j = 0; j < around; j++) {
        const a = i * row + j;
        idx.push(a, a + row, a + row + 1, a, a + row + 1, a + 1);
      }
    const g = new THREE.BufferGeometry();
    g.setAttribute('position', new THREE.Float32BufferAttribute(pos, 3));
    g.setAttribute('uv', new THREE.Float32BufferAttribute(uv, 2));
    g.setIndex(idx);
    g.computeVertexNormals();
    return twoSided(g);
  });
}

export interface Tone {
  /** How much darker downward-facing surfaces get (0..1). */
  ao?: number;
  /** Strength of the blotchy grime/salt variation (0..1). */
  grime?: number;
  /** Pale belly colour blended onto downward faces (countershading). */
  belly?: THREE.ColorRepresentation;
  /** Scale of the grime noise in 1/metres. */
  freq?: number;
  /**
   * Metres per UV unit for a box projection that replaces the primitives'
   * own UVs, so the surface detail keeps one size on big and small parts.
   * 0 keeps the original UVs.
   */
  uv?: number;
}

/** Cheap smooth 3-D value noise in −1..1 (sum of skewed sines). */
function noise3(x: number, y: number, z: number): number {
  return (Math.sin(x * 1.7 + Math.sin(y * 2.3 + z * 0.7) * 1.3) * Math.sin(y * 1.9 + Math.sin(z * 2.1 + x * 0.5) * 1.1) + Math.sin(z * 2.9 + x * 1.3) * 0.35) / 1.35;
}

/** Darken undersides, add grime and optional belly colour to a built geometry's vertex colours. */
export function toneGeometry(g: THREE.BufferGeometry, t: Tone): void {
  const pos = g.getAttribute('position'),
    nor = g.getAttribute('normal'),
    col = g.getAttribute('color');
  if (!col) return;
  const ao = t.ao ?? 0.3,
    grime = t.grime ?? 0.12,
    f = t.freq ?? 9;
  const belly = t.belly !== undefined ? new THREE.Color(t.belly) : null;
  const uvs = g.getAttribute('uv');
  const tile = t.uv ?? 0.4;
  if (tile && uvs)
    for (let i = 0; i < pos.count; i++) {
      const ax = Math.abs(nor.getX(i)),
        ay = Math.abs(nor.getY(i)),
        az = Math.abs(nor.getZ(i));
      const x = pos.getX(i) / tile,
        y = pos.getY(i) / tile,
        z = pos.getZ(i) / tile;
      if (ax >= ay && ax >= az) uvs.setXY(i, z, y);
      else if (ay >= az) uvs.setXY(i, x, z);
      else uvs.setXY(i, x, y);
    }
  for (let i = 0; i < pos.count; i++) {
    const ny = nor.getY(i);
    let r = col.getX(i),
      gg = col.getY(i),
      b = col.getZ(i);
    if (belly && ny < 0) {
      const k = Math.min(1, -ny * 1.3) * 0.75;
      r += (belly.r - r) * k;
      gg += (belly.g - gg) * k;
      b += (belly.b - b) * k;
    }
    const n = noise3(pos.getX(i) * f, pos.getY(i) * f, pos.getZ(i) * f);
    const k = (1 - ao * (0.5 - 0.5 * ny)) * (1 + grime * n);
    col.setXYZ(i, r * k, gg * k, b * k);
  }
  col.needsUpdate = true;
}

/**
 * A surface: one of the shared model surfaces, any other name a resolver
 * knows (characters use extra fabric names, see wear.ts), or a material.
 */
type Key = ModelSurface | (string & {}) | THREE.Material;

/** Maps surface names to materials (null: the shared model material). */
export type SurfaceResolver = (surface: string) => THREE.Material | null;

/**
 * A set of builders, one per surface. Everything drawn into a kit ends up as
 * one mesh per surface, so a pivot costs a handful of draw calls at most.
 */
export class Kit {
  private builders = new Map<Key, GeoBuilder>();

  /** `resolve` picks materials for surface names (default: the shared model materials). */
  constructor(private readonly resolve?: SurfaceResolver) {}

  /** Builder for a surface kind (or a specific material such as a glow). */
  on(s: Key): GeoBuilder {
    let b = this.builders.get(s);
    if (!b) {
      b = new GeoBuilder();
      this.builders.set(s, b);
    }
    return b;
  }

  /** Capsule from a to b (end-cap centres) of radius r. */
  limb(s: Key, a: V3, b: V3, r: number, color: THREE.ColorRepresentation, t: Xform = {}, seg = 10): this {
    const m = mid(a, b);
    this.on(s).capsule(m[0], m[1], m[2], r, Math.max(0.002, dist(a, b)), color, { ...t, rot: aim(a, b) }, seg);
    return this;
  }

  /** Tapered tube (cone) from a (radius r1) to b (radius r2). */
  cone(s: Key, a: V3, b: V3, r1: number, r2: number, color: THREE.ColorRepresentation, t: Xform = {}, seg = 10, open = false): this {
    const m = mid(a, b);
    this.on(s).tube(m[0], m[1], m[2], r1, r2, dist(a, b), color, { ...t, rot: aim(a, b) }, seg, open);
    return this;
  }

  /** A chain of capsules through the points with radii tapering r0 → r1: tails, tendrils, necks. */
  chain(s: Key, pts: V3[], r0: number, r1: number, color: THREE.ColorRepresentation | ((i: number) => THREE.ColorRepresentation), t: Xform = {}, seg = 10): this {
    for (let i = 0; i < pts.length - 1; i++) {
      const r = r0 + (r1 - r0) * (i / Math.max(1, pts.length - 2));
      this.limb(s, pts[i]!, pts[i + 1]!, r, typeof color === 'function' ? color(i) : color, t, seg);
    }
    return this;
  }

  /** Sphere cap (helmets, hair, shells); `r` scales the unit cap. */
  cap(s: Key, x: number, y: number, z: number, r: number, theta: number, color: THREE.ColorRepresentation, t: Xform = {}, seg = 16, gap = 0, both = false): this {
    const sc = t.scale ?? [1, 1, 1];
    this.on(s).geo(capGeo(theta, seg, gap, both), x, y, z, color, { ...t, scale: [sc[0] * r, sc[1] * r, sc[2] * r] });
    return this;
  }

  /** Flat two-sided blade pointing from a to b, `widths` sampled along it, rolled about its axis. */
  blade(s: Key, a: V3, b: V3, widths: number[], color: THREE.ColorRepresentation, roll = 0, t: Xform = {}): this {
    const len = dist(a, b);
    const sc = t.scale ?? [1, 1, 1];
    this.on(s).geo(bladeGeo(widths), a[0], a[1], a[2], color, { ...t, rot: aim(a, b, roll), scale: [sc[0], sc[1] * len, sc[2]] });
    return this;
  }

  /** Append a free-form mesh (or geometry) keeping its per-vertex colours. */
  mesh(s: Key, g: Acc | THREE.BufferGeometry): this {
    const geo = g instanceof Acc ? g.geometry() : g;
    const b = this.on(s);
    const base = b.vertexCount;
    b.geo(geo, 0, 0, 0, '#ffffff');
    const col = geo.getAttribute('color');
    if (col) for (let i = 0; i < col.count; i++) for (let c = 0; c < 3; c++) b.col[(base + i) * 3 + c] = col.getComponent(i, c);
    return this;
  }

  /**
   * Append everything drawn into this kit to another kit, transformed by `m`
   * (vertex colours kept): build a part in its own frame, then place it.
   */
  transferTo(into: Kit, m: THREE.Matrix4): void {
    for (const [s, b] of this.builders) if (!b.empty) into.on(s).append(b.build(), m);
  }

  /** Meshes (one per surface) with the tone pass applied. */
  meshes(tone: Tone = {}): THREE.Mesh[] {
    const out: THREE.Mesh[] = [];
    for (const [k, b] of this.builders) {
      if (b.empty) continue;
      const g = b.build();
      const mat = typeof k === 'string' ? (this.resolve?.(k) ?? modelMaterial(k as ModelSurface)) : k;
      if (typeof k === 'string') toneGeometry(g, tone);
      const m = new THREE.Mesh(g, mat);
      m.castShadow = typeof k === 'string';
      out.push(m);
    }
    return out;
  }

  /** Add the meshes to a parent and return it. */
  into<T extends THREE.Object3D>(parent: T, tone?: Tone): T {
    for (const m of this.meshes(tone)) parent.add(m);
    return parent;
  }
}

const _t = new THREE.Vector3(),
  _n = new THREE.Vector3(),
  _b = new THREE.Vector3(),
  _u = new THREE.Vector3(),
  _c = new THREE.Color();

/**
 * Free-form triangle mesh with a colour per vertex, for shapes no primitive
 * covers: sculpted heads, lofted garments, hair strands. Hand it to
 * `Kit.mesh` to merge it into a surface.
 */
export class Acc {
  readonly pos: number[] = [];
  readonly nor: number[] = [];
  readonly col: number[] = [];
  readonly idx: number[] = [];

  get count(): number {
    return this.pos.length / 3;
  }

  /** Add a vertex; returns its index. */
  vert(x: number, y: number, z: number, nx: number, ny: number, nz: number, c: THREE.Color): number {
    this.pos.push(x, y, z);
    this.nor.push(nx, ny, nz);
    this.col.push(c.r, c.g, c.b);
    return this.count - 1;
  }

  tri(a: number, b: number, c: number): void {
    this.idx.push(a, b, c);
  }

  /** Quad a b c d, counter-clockwise seen from outside. */
  quad(a: number, b: number, c: number, d: number): void {
    this.idx.push(a, b, c, a, c, d);
  }

  /**
   * Rings of points joined into a surface: `rings[i][j]`, every ring the same
   * length and wrapping around unless `open`. Rings run so that walking
   * along a ring then to the next ring is counter-clockwise from outside
   * (pass `flip` otherwise). Normals are smoothed from the faces.
   */
  grid(rings: V3[][], color: THREE.ColorRepresentation | ((i: number, j: number) => THREE.Color), open = false, flip = false): this {
    const base = this.count;
    const n = rings[0]!.length;
    for (let i = 0; i < rings.length; i++)
      for (let j = 0; j < n; j++) {
        const p = rings[i]![j]!;
        const c = typeof color === 'function' ? color(i, j) : _c.set(color);
        this.vert(p[0], p[1], p[2], 0, 0, 0, c);
      }
    const cols = open ? n - 1 : n;
    for (let i = 0; i < rings.length - 1; i++)
      for (let j = 0; j < cols; j++) {
        const a = base + i * n + j,
          b = base + i * n + ((j + 1) % n),
          c = base + (i + 1) * n + ((j + 1) % n),
          d = base + (i + 1) * n + j;
        if (flip) this.quad(a, d, c, b);
        else this.quad(a, b, c, d);
      }
    this.smooth(base);
    return this;
  }

  /** Recompute normals of the vertices from `from` on as the average of their faces. */
  smooth(from = 0): void {
    const P = this.pos,
      N = this.nor;
    for (let i = from * 3; i < N.length; i++) N[i] = 0;
    for (let t = 0; t < this.idx.length; t += 3) {
      const a = this.idx[t]!,
        b = this.idx[t + 1]!,
        c = this.idx[t + 2]!;
      if (a < from && b < from && c < from) continue;
      _t.set(P[b * 3]! - P[a * 3]!, P[b * 3 + 1]! - P[a * 3 + 1]!, P[b * 3 + 2]! - P[a * 3 + 2]!);
      _u.set(P[c * 3]! - P[a * 3]!, P[c * 3 + 1]! - P[a * 3 + 1]!, P[c * 3 + 2]! - P[a * 3 + 2]!);
      _n.crossVectors(_t, _u);
      for (const v of [a, b, c])
        if (v >= from) {
          N[v * 3] += _n.x;
          N[v * 3 + 1] += _n.y;
          N[v * 3 + 2] += _n.z;
        }
    }
    for (let v = from; v < this.count; v++) {
      _n.set(N[v * 3]!, N[v * 3 + 1]!, N[v * 3 + 2]!).normalize();
      N[v * 3] = _n.x;
      N[v * 3 + 1] = _n.y;
      N[v * 3 + 2] = _n.z;
    }
  }

  /**
   * A tube swept through `pts` with a radius per point (or one radius),
   * closed at both ends. `flat` squashes the cross-section along `up` (the
   * surface normal for hair lying on a scalp); `sides` sets the roundness.
   */
  sweep(pts: V3[], radii: number[] | number, color: THREE.ColorRepresentation | ((i: number) => THREE.Color), o: { sides?: number; flat?: number; up?: V3 | V3[] } = {}): this {
    const sides = Math.max(3, o.sides ?? 5),
      flat = o.flat ?? 1;
    const n = pts.length;
    if (n < 2) return this;
    const ring: number[] = [];
    for (let i = 0; i < n; i++) {
      const p = pts[i]!,
        q = pts[Math.min(n - 1, i + 1)]!,
        r = pts[Math.max(0, i - 1)]!;
      _t.set(q[0] - r[0], q[1] - r[1], q[2] - r[2]).normalize();
      const up = o.up ? (Array.isArray(o.up[0]) ? (o.up as V3[])[i]! : (o.up as V3)) : null;
      if (up) _u.set(up[0], up[1], up[2]);
      else _u.set(0, 1, 0);
      if (Math.abs(_u.dot(_t)) > 0.95) _u.set(1, 0, 0);
      _n.copy(_u).addScaledVector(_t, -_u.dot(_t)).normalize();
      _b.crossVectors(_t, _n);
      const rad = typeof radii === 'number' ? radii : radii[i]!;
      const c = typeof color === 'function' ? color(i) : _c.set(color);
      for (let s = 0; s < sides; s++) {
        const a = (s / sides) * Math.PI * 2;
        const ca = Math.cos(a),
          sa = Math.sin(a);
        const ox = _n.x * ca * rad * flat + _b.x * sa * rad,
          oy = _n.y * ca * rad * flat + _b.y * sa * rad,
          oz = _n.z * ca * rad * flat + _b.z * sa * rad;
        const nx = _n.x * ca * flat + _b.x * sa,
          ny = _n.y * ca * flat + _b.y * sa,
          nz = _n.z * ca * flat + _b.z * sa;
        const l = Math.hypot(nx, ny, nz) || 1;
        ring.push(this.vert(p[0] + ox, p[1] + oy, p[2] + oz, nx / l, ny / l, nz / l, c));
      }
    }
    for (let i = 0; i < n - 1; i++)
      for (let s = 0; s < sides; s++) {
        const a = ring[i * sides + s]!,
          b = ring[i * sides + ((s + 1) % sides)]!,
          c = ring[(i + 1) * sides + ((s + 1) % sides)]!,
          d = ring[(i + 1) * sides + s]!;
        this.quad(a, b, c, d);
      }
    // End caps: fans to the end points.
    for (const [end, k, dir] of [
      [0, 0, -1],
      [n - 1, n - 1, 1],
    ] as const) {
      const p = pts[end]!,
        q = pts[end === 0 ? 1 : n - 2]!;
      _t.set(p[0] - q[0], p[1] - q[1], p[2] - q[2]).normalize();
      const rad = typeof radii === 'number' ? radii : radii[end]!;
      const c = typeof color === 'function' ? color(end) : _c.set(color);
      const tip = this.vert(p[0] + _t.x * rad * 0.5, p[1] + _t.y * rad * 0.5, p[2] + _t.z * rad * 0.5, _t.x, _t.y, _t.z, c);
      for (let s = 0; s < sides; s++) {
        const a = ring[k * sides + s]!,
          b = ring[k * sides + ((s + 1) % sides)]!;
        if (dir > 0) this.tri(a, b, tip);
        else this.tri(b, a, tip);
      }
    }
    return this;
  }

  geometry(): THREE.BufferGeometry {
    const g = new THREE.BufferGeometry();
    g.setAttribute('position', new THREE.Float32BufferAttribute(this.pos, 3));
    g.setAttribute('normal', new THREE.Float32BufferAttribute(this.nor, 3));
    g.setAttribute('color', new THREE.Float32BufferAttribute(this.col, 3));
    g.setIndex(this.idx);
    return g;
  }
}

interface Baked {
  geo: THREE.BufferGeometry;
  mat: THREE.Material;
  shadow: boolean;
}
const baked = new Map<string, Baked[]>();

/**
 * A pivot group at (x, y, z) whose contents are sculpted with a kit. With a
 * `key` the built geometry is cached and shared by every later model with the
 * same key (geometry is never mutated after building), so spawning a crowd
 * costs a few mesh objects instead of a rebuild each. A `resolve`r swaps
 * materials per surface name; the key must then cover what it depends on.
 */
export function sculpt(x: number, y: number, z: number, fn: (k: Kit) => void, tone?: Tone, key?: string, resolve?: SurfaceResolver): THREE.Group {
  const g = new THREE.Group();
  g.position.set(x, y, z);
  // Segment detail is part of the key: Low builds the same shapes with fewer sides.
  if (key) key = `${key}@${GeoBuilder.segScale}`;
  let parts = key ? baked.get(key) : undefined;
  if (!parts) {
    const k = new Kit(resolve);
    fn(k);
    parts = k.meshes(tone).map((m) => ({ geo: m.geometry, mat: m.material as THREE.Material, shadow: m.castShadow }));
    if (key) baked.set(key, parts);
  }
  for (const p of parts) {
    const m = new THREE.Mesh(p.geo, p.mat);
    m.castShadow = p.shadow;
    g.add(m);
  }
  return g;
}

/** Total triangles under an object (for budgets and tests). */
export function triangles(o: THREE.Object3D): number {
  let n = 0;
  o.traverse((c) => {
    const m = c as THREE.Mesh;
    if (!m.isMesh) return;
    const g = m.geometry;
    n += (g.index ? g.index.count : g.getAttribute('position').count) / 3;
  });
  return n;
}
