/**
 * Accumulates low-poly primitives (boxes, prisms, cylinders) with per-vertex
 * colours and world-scaled UVs into a single BufferGeometry. One builder per
 * chunk & material keeps draw calls low (merged meshes).
 */
import * as THREE from 'three';
import { RoundedBoxGeometry } from 'three/examples/jsm/geometries/RoundedBoxGeometry.js';

export interface BoxOpts {
  color?: THREE.ColorRepresentation;
  /** UV scale in metres per texture repeat (u, v). 0 = 0..1 per face. */
  uvScale?: [number, number];
  /** Skip faces: px, nx, py, ny, pz, nz */
  skip?: Partial<Record<'px' | 'nx' | 'py' | 'ny' | 'pz' | 'nz', boolean>>;
  /** Rotation around Y in radians (about box centre). */
  rotY?: number;
  /** Random brightness jitter per face (0..1). */
  jitter?: number;
  /** Chamfer the edges by this much (m); ignored when faces are skipped or detail is off. */
  bevel?: number;
}

const tmpColor = new THREE.Color();

/**
 * Placement of a smooth primitive: position (centre unless stated), rotation
 * as XYZ Euler radians, and per-axis scale (stretch a sphere into an egg).
 */
export interface Xform {
  rot?: [number, number, number];
  scale?: [number, number, number];
  /** Random brightness jitter for the whole primitive (0..1). */
  jitter?: number;
  /** Multiply the source UVs (0..1) by this. */
  uv?: [number, number];
}

// Template geometries are shared between builders; they are only read.
const templates = new Map<string, THREE.BufferGeometry>();
function template(key: string, make: () => THREE.BufferGeometry): THREE.BufferGeometry {
  let g = templates.get(key);
  if (!g) {
    g = make();
    templates.set(key, g);
  }
  return g;
}
const _m = new THREE.Matrix4(),
  _q = new THREE.Quaternion(),
  _e = new THREE.Euler(),
  _p = new THREE.Vector3(),
  _s = new THREE.Vector3(),
  _n3 = new THREE.Matrix3(),
  _v = new THREE.Vector3();

export class GeoBuilder {
  /**
   * World detail: chamfered box edges and round cylinders. Off on Low, where
   * every triangle counts; set before chunks are generated.
   */
  static detail = true;
  /** Cylinders with 5+ sides get at least this many (smooth-shaded) when detail is on. */
  static minSeg = 14;
  /** Scales the segment count of smooth primitives (spheres, capsules, tubes…); 0.5 on Low. */
  static segScale = 1;
  static seg(n: number, min: number): number {
    return Math.max(min, Math.round(n * GeoBuilder.segScale));
  }

  pos: number[] = [];
  nor: number[] = [];
  uv: number[] = [];
  col: number[] = [];
  private idx: number[] = [];
  private seed = 1;

  get vertexCount(): number {
    return this.pos.length / 3;
  }

  private rand(): number {
    this.seed = (this.seed * 16807) % 2147483647;
    return this.seed / 2147483647;
  }

  /** Add a quad (4 corners CCW seen from the normal side). */
  quad(a: number[], b: number[], c: number[], d: number[], n: number[], uvs: number[][], color: THREE.Color): void {
    const base = this.vertexCount;
    for (const [i, p] of [a, b, c, d].entries()) {
      this.pos.push(p[0]!, p[1]!, p[2]!);
      this.nor.push(n[0]!, n[1]!, n[2]!);
      this.uv.push(uvs[i]![0]!, uvs[i]![1]!);
      this.col.push(color.r, color.g, color.b);
    }
    this.idx.push(base, base + 1, base + 2, base, base + 2, base + 3);
  }

  tri(a: number[], b: number[], c: number[], color: THREE.Color): void {
    const base = this.vertexCount;
    const ab = new THREE.Vector3(b[0]! - a[0]!, b[1]! - a[1]!, b[2]! - a[2]!);
    const ac = new THREE.Vector3(c[0]! - a[0]!, c[1]! - a[1]!, c[2]! - a[2]!);
    const n = ab.cross(ac).normalize();
    for (const p of [a, b, c]) {
      this.pos.push(p[0]!, p[1]!, p[2]!);
      this.nor.push(n.x, n.y, n.z);
      this.uv.push(0, 0);
      this.col.push(color.r, color.g, color.b);
    }
    this.idx.push(base, base + 1, base + 2);
  }

  /** Axis-aligned (optionally Y-rotated) box from centre-bottom (x, y, z) and size. */
  box(x: number, y: number, z: number, w: number, h: number, d: number, o: BoxOpts = {}): this {
    // Thin plates (treads, sheets, rails) gain nothing from a chamfer.
    if (GeoBuilder.detail && o.bevel && !o.skip && Math.min(w, h, d) >= 0.15) {
      const b = Math.min(o.bevel, w / 4, h / 4, d / 4);
      if (b > 0.004) return this.bevelBox(x, y, z, w, h, d, o, b);
    }
    const base = tmpColor.set(o.color ?? '#ffffff').clone();
    const hw = w / 2,
      hd = d / 2;
    const rot = o.rotY ?? 0;
    const cs = Math.cos(rot),
      sn = Math.sin(rot);
    const P = (lx: number, ly: number, lz: number) => [x + lx * cs + lz * sn, y + ly, z - lx * sn + lz * cs];
    const N = (nx: number, ny: number, nz: number) => [nx * cs + nz * sn, ny, -nx * sn + nz * cs];
    const [us, vs] = o.uvScale ?? [0, 0];
    const U = (len: number) => (us ? len / us : 1);
    const V = (len: number) => (vs ? len / vs : 1);
    const v0 = vs ? y / vs : 0; // world-anchored V so floors line up between buildings
    const face = (key: keyof NonNullable<BoxOpts['skip']>, pts: number[][], n: number[], uLen: number, vLen: number, vStart = 0) => {
      if (o.skip?.[key]) return;
      const c = base.clone();
      if (o.jitter) c.multiplyScalar(1 - o.jitter / 2 + this.rand() * o.jitter);
      const u1 = U(uLen),
        vA = vStart,
        vB = vStart + V(vLen);
      this.quad(pts[0]!, pts[1]!, pts[2]!, pts[3]!, n, [
        [0, vA],
        [u1, vA],
        [u1, vB],
        [0, vB],
      ], c);
    };
    face('pz', [P(-hw, 0, hd), P(hw, 0, hd), P(hw, h, hd), P(-hw, h, hd)], N(0, 0, 1), w, h, v0);
    face('nz', [P(hw, 0, -hd), P(-hw, 0, -hd), P(-hw, h, -hd), P(hw, h, -hd)], N(0, 0, -1), w, h, v0);
    face('px', [P(hw, 0, hd), P(hw, 0, -hd), P(hw, h, -hd), P(hw, h, hd)], N(1, 0, 0), d, h, v0);
    face('nx', [P(-hw, 0, -hd), P(-hw, 0, hd), P(-hw, h, hd), P(-hw, h, -hd)], N(-1, 0, 0), d, h, v0);
    face('py', [P(-hw, h, hd), P(hw, h, hd), P(hw, h, -hd), P(-hw, h, -hd)], N(0, 1, 0), w, d);
    face('ny', [P(-hw, 0, -hd), P(hw, 0, -hd), P(hw, 0, hd), P(-hw, 0, hd)], N(0, -1, 0), w, d);
    return this;
  }

  /**
   * Cylinder (or cone when r2 differs) standing on (x,y,z). With detail on,
   * round ones (5+ sides) get more sides and smooth normals; 3–4 sides stay
   * faceted (posts, pyramids).
   */
  cylinder(x: number, y: number, z: number, r1: number, r2: number, h: number, seg: number, color: THREE.ColorRepresentation, caps = true): this {
    const c = new THREE.Color(color);
    const round = GeoBuilder.detail && seg >= 5;
    if (round) seg = Math.max(seg, GeoBuilder.minSeg);
    const slope = (r1 - r2) / h;
    for (let i = 0; i < seg; i++) {
      const a0 = (i / seg) * Math.PI * 2,
        a1 = ((i + 1) / seg) * Math.PI * 2;
      const am = (a0 + a1) / 2;
      const p = (a: number, r: number, yy: number) => [x + Math.cos(a) * r, y + yy, z + Math.sin(a) * r];
      const cc = round ? c : c.clone().multiplyScalar(0.85 + 0.15 * Math.cos(am - 0.8));
      // Wind a1→a0 so the face is counter-clockwise seen from outside.
      const uvs = [[(i + 1) / seg, 0], [i / seg, 0], [i / seg, 1], [(i + 1) / seg, 1]];
      if (round) {
        const n = (a: number) => {
          const l = Math.hypot(1, slope);
          return [Math.cos(a) / l, slope / l, Math.sin(a) / l];
        };
        this.quadN(p(a1, r1, 0), p(a0, r1, 0), p(a0, r2, h), p(a1, r2, h), [n(a1), n(a0), n(a0), n(a1)], uvs, cc);
      } else this.quad(p(a1, r1, 0), p(a0, r1, 0), p(a0, r2, h), p(a1, r2, h), [Math.cos(am), slope, Math.sin(am)], uvs, cc);
      if (caps) {
        if (r2 > 0) this.tri([x, y + h, z], p(a1, r2, h), p(a0, r2, h), c);
        if (r1 > 0) this.tri([x, y, z], p(a0, r1, 0), p(a1, r1, 0), c.clone().multiplyScalar(0.6));
      }
    }
    return this;
  }

  /** Quad with a normal per corner (smooth surfaces, terrain). */
  quadN(a: number[], b: number[], c: number[], d: number[], ns: number[][], uvs: number[][], color: THREE.Color): void {
    const base = this.vertexCount;
    for (const [i, p] of [a, b, c, d].entries()) {
      this.pos.push(p[0]!, p[1]!, p[2]!);
      const n = ns[i]!;
      this.nor.push(n[0]!, n[1]!, n[2]!);
      this.uv.push(uvs[i]![0]!, uvs[i]![1]!);
      this.col.push(color.r, color.g, color.b);
    }
    this.idx.push(base, base + 1, base + 2, base, base + 2, base + 3);
  }

  /**
   * Box with 45° chamfered edges and corners: the edges catch the light, so
   * crates, slabs and containers stop reading as untextured cubes.
   */
  private bevelBox(x: number, y: number, z: number, w: number, h: number, d: number, o: BoxOpts, b: number): this {
    const hw = w / 2,
      hh = h / 2,
      hd = d / 2;
    const rot = o.rotY ?? 0;
    const cs = Math.cos(rot),
      sn = Math.sin(rot);
    const base = new THREE.Color(o.color ?? '#ffffff');
    const [us, vs] = o.uvScale ?? [0, 0];
    // Local centre-origin coordinates → world.
    const P = (l: number[]) => [x + l[0]! * cs + l[2]! * sn, y + hh + l[1]!, z - l[0]! * sn + l[2]! * cs];
    const UV = (l: number[], n: THREE.Vector3): number[] => {
      const ax = Math.abs(n.x),
        ay = Math.abs(n.y),
        az = Math.abs(n.z);
      const ly = l[1]! + hh;
      if (ay >= ax && ay >= az) return [us ? (l[0]! + hw) / us : (l[0]! + hw) / w, vs ? (l[2]! + hd) / vs : (l[2]! + hd) / d];
      const v = vs ? (y + ly) / vs : ly / h;
      return ax > az ? [us ? (l[2]! + hd) / us : (l[2]! + hd) / d, v] : [us ? (l[0]! + hw) / us : (l[0]! + hw) / w, v];
    };
    const ex = hw - b,
      ey = hh - b,
      ez = hd - b;
    // The three inset points around box corner (sx, sy, sz), one on each face.
    const X = (sx: number, sy: number, sz: number) => [sx * hw, sy * ey, sz * ez];
    const Y = (sx: number, sy: number, sz: number) => [sx * ex, sy * hh, sz * ez];
    const Z = (sx: number, sy: number, sz: number) => [sx * ex, sy * ey, sz * hd];
    const out = new THREE.Vector3(),
      e1 = new THREE.Vector3(),
      e2 = new THREE.Vector3(),
      nn = new THREE.Vector3();
    const poly = (pts: number[][], jitter: boolean) => {
      // Face normal, flipped outward; winding follows.
      e1.set(pts[1]![0]! - pts[0]![0]!, pts[1]![1]! - pts[0]![1]!, pts[1]![2]! - pts[0]![2]!);
      e2.set(pts[2]![0]! - pts[0]![0]!, pts[2]![1]! - pts[0]![1]!, pts[2]![2]! - pts[0]![2]!);
      nn.crossVectors(e1, e2).normalize();
      out.set(0, 0, 0);
      for (const p of pts) out.add(new THREE.Vector3(p[0], p[1], p[2]));
      if (nn.dot(out) < 0) {
        pts = [...pts].reverse();
        nn.negate();
      }
      const c = base.clone();
      if (jitter && o.jitter) c.multiplyScalar(1 - o.jitter / 2 + this.rand() * o.jitter);
      const wn = [nn.x * cs + nn.z * sn, nn.y, -nn.x * sn + nn.z * cs];
      const start = this.vertexCount;
      for (const p of pts) {
        const wp = P(p);
        this.pos.push(wp[0]!, wp[1]!, wp[2]!);
        this.nor.push(wn[0]!, wn[1]!, wn[2]!);
        const uv = UV(p, nn);
        this.uv.push(uv[0]!, uv[1]!);
        this.col.push(c.r, c.g, c.b);
      }
      if (pts.length === 4) this.idx.push(start, start + 1, start + 2, start, start + 2, start + 3);
      else this.idx.push(start, start + 1, start + 2);
    };
    const S = [-1, 1];
    // Main faces.
    for (const s of S) {
      poly([X(s, -1, -1), X(s, 1, -1), X(s, 1, 1), X(s, -1, 1)], true);
      poly([Y(-1, s, -1), Y(1, s, -1), Y(1, s, 1), Y(-1, s, 1)], true);
      poly([Z(-1, -1, s), Z(1, -1, s), Z(1, 1, s), Z(-1, 1, s)], true);
    }
    // Edge chamfers.
    for (const a of S)
      for (const c of S) {
        poly([Y(-1, a, c), Y(1, a, c), Z(1, a, c), Z(-1, a, c)], false); // along X
        poly([X(a, -1, c), X(a, 1, c), Z(a, 1, c), Z(a, -1, c)], false); // along Y
        poly([X(a, c, -1), X(a, c, 1), Y(a, c, 1), Y(a, c, -1)], false); // along Z
      }
    // Corners.
    for (const sx of S) for (const sy of S) for (const sz of S) poly([X(sx, sy, sz), Y(sx, sy, sz), Z(sx, sy, sz)], false);
    return this;
  }

  /**
   * Sloped roof / wedge: a triangular prism along X. With `sag` (m) and
   * detail on, the slopes are subdivided and droop between the ridge and
   * the eaves like a tarp tied over poles.
   */
  prism(x: number, y: number, z: number, w: number, h: number, d: number, color: THREE.ColorRepresentation, rotY = 0, sag = 0): this {
    const c = new THREE.Color(color);
    const cs = Math.cos(rotY),
      sn = Math.sin(rotY);
    const P = (lx: number, ly: number, lz: number) => [x + lx * cs + lz * sn, y + ly, z - lx * sn + lz * cs];
    const hw = w / 2,
      hd = d / 2;
    if (sag > 0 && GeoBuilder.detail) {
      const nx = 6,
        nt = 3;
      for (const side of [1, -1]) {
        const shade = side > 0 ? c : c.clone().multiplyScalar(0.8);
        // t = 0 at the eave, 1 at the ridge; s across the width.
        const at = (i: number, j: number) => {
          const s = i / nx,
            t = j / nt;
          const droop = sag * Math.sin(Math.PI * s) * Math.sin(Math.PI * t);
          return P(-hw + s * w, t * h - droop, side * hd * (1 - t));
        };
        for (let i = 0; i < nx; i++)
          for (let j = 0; j < nt; j++) {
            const a = at(i, j),
              b = at(i + 1, j),
              cc = at(i + 1, j + 1),
              dd = at(i, j + 1);
            if (side > 0) this.quadAuto(a, b, cc, dd, shade);
            else this.quadAuto(b, a, dd, cc, shade);
          }
      }
    } else {
      // two slopes
      this.quadAuto(P(-hw, 0, hd), P(hw, 0, hd), P(hw, h, 0), P(-hw, h, 0), c);
      this.quadAuto(P(hw, 0, -hd), P(-hw, 0, -hd), P(-hw, h, 0), P(hw, h, 0), c.clone().multiplyScalar(0.8));
    }
    this.tri(P(-hw, 0, -hd), P(-hw, 0, hd), P(-hw, h, 0), c.clone().multiplyScalar(0.7));
    this.tri(P(hw, 0, hd), P(hw, 0, -hd), P(hw, h, 0), c.clone().multiplyScalar(0.7));
    return this;
  }

  /** Quad with normal computed from the corners. */
  quadAuto(a: number[], b: number[], c: number[], d: number[], color: THREE.Color): this {
    const ab = new THREE.Vector3(b[0]! - a[0]!, b[1]! - a[1]!, b[2]! - a[2]!);
    const ad = new THREE.Vector3(d[0]! - a[0]!, d[1]! - a[1]!, d[2]! - a[2]!);
    const n = ab.cross(ad).normalize();
    this.quad(a, b, c, d, [n.x, n.y, n.z], [[0, 0], [1, 0], [1, 1], [0, 1]], color);
    return this;
  }

  /**
   * Append any geometry, transformed and painted one colour. Smooth normals
   * of the source are kept, so spheres and capsules shade round.
   */
  geo(src: THREE.BufferGeometry, x: number, y: number, z: number, color: THREE.ColorRepresentation, t: Xform = {}): this {
    const c = new THREE.Color(color);
    if (t.jitter) c.multiplyScalar(1 - t.jitter / 2 + this.rand() * t.jitter);
    _e.set(t.rot?.[0] ?? 0, t.rot?.[1] ?? 0, t.rot?.[2] ?? 0);
    _q.setFromEuler(_e);
    _p.set(x, y, z);
    _s.set(t.scale?.[0] ?? 1, t.scale?.[1] ?? 1, t.scale?.[2] ?? 1);
    _m.compose(_p, _q, _s);
    _n3.getNormalMatrix(_m);
    const pos = src.getAttribute('position'),
      nor = src.getAttribute('normal'),
      uv = src.getAttribute('uv');
    const base = this.vertexCount;
    const [uu, vv] = t.uv ?? [1, 1];
    for (let i = 0; i < pos.count; i++) {
      _v.fromBufferAttribute(pos, i).applyMatrix4(_m);
      this.pos.push(_v.x, _v.y, _v.z);
      _v.fromBufferAttribute(nor, i).applyMatrix3(_n3).normalize();
      this.nor.push(_v.x, _v.y, _v.z);
      this.uv.push(uv ? uv.getX(i) * uu : 0, uv ? uv.getY(i) * vv : 0);
      this.col.push(c.r, c.g, c.b);
    }
    const idx = src.getIndex();
    // A mirroring scale flips the winding.
    const flip = _s.x * _s.y * _s.z < 0;
    const n = idx ? idx.count : pos.count;
    for (let i = 0; i < n; i += 3) {
      const a = idx ? idx.getX(i) : i,
        b = idx ? idx.getX(i + 1) : i + 1,
        d = idx ? idx.getX(i + 2) : i + 2;
      if (flip) this.idx.push(base + a, base + d, base + b);
      else this.idx.push(base + a, base + b, base + d);
    }
    return this;
  }

  /** Append a geometry transformed by `m`, keeping its own vertex colours (white if it has none). */
  append(src: THREE.BufferGeometry, m: THREE.Matrix4): this {
    _n3.getNormalMatrix(m);
    const pos = src.getAttribute('position'),
      nor = src.getAttribute('normal'),
      uv = src.getAttribute('uv'),
      col = src.getAttribute('color');
    const base = this.vertexCount;
    for (let i = 0; i < pos.count; i++) {
      _v.fromBufferAttribute(pos, i).applyMatrix4(m);
      this.pos.push(_v.x, _v.y, _v.z);
      _v.fromBufferAttribute(nor, i).applyMatrix3(_n3).normalize();
      this.nor.push(_v.x, _v.y, _v.z);
      this.uv.push(uv ? uv.getX(i) : 0, uv ? uv.getY(i) : 0);
      if (col) this.col.push(col.getX(i), col.getY(i), col.getZ(i));
      else this.col.push(1, 1, 1);
    }
    const idx = src.getIndex();
    const n = idx ? idx.count : pos.count;
    for (let i = 0; i < n; i++) this.idx.push(base + (idx ? idx.getX(i) : i));
    return this;
  }

  /** Sphere (or ellipsoid via `t.scale`) centred on (x, y, z). */
  sphere(x: number, y: number, z: number, r: number, color: THREE.ColorRepresentation, t: Xform = {}, seg = 16): this {
    seg = GeoBuilder.seg(seg, 6);
    const g = template(`sph${seg}`, () => new THREE.SphereGeometry(1, seg, Math.max(6, Math.round(seg * 0.75))));
    const s = t.scale ?? [1, 1, 1];
    return this.geo(g, x, y, z, color, { ...t, scale: [s[0] * r, s[1] * r, s[2] * r] });
  }

  /**
   * Capsule centred on (x, y, z), `len` the straight middle part, along Y
   * before rotation. Limbs, fingers, hoses, sandbags.
   */
  capsule(x: number, y: number, z: number, r: number, len: number, color: THREE.ColorRepresentation, t: Xform = {}, seg = 12): this {
    seg = GeoBuilder.seg(seg, 6);
    const g = template(`cap${len.toFixed(3)}/${r.toFixed(3)}/${seg}`, () => new THREE.CapsuleGeometry(r, len, Math.max(2, seg >> 2), seg));
    return this.geo(g, x, y, z, color, t);
  }

  /** Smooth-shaded cylinder or cone centred on (x, y, z), along Y before rotation. */
  tube(x: number, y: number, z: number, r1: number, r2: number, h: number, color: THREE.ColorRepresentation, t: Xform = {}, seg = 16, open = false): this {
    seg = GeoBuilder.seg(seg, 5);
    const g = template(`cyl${seg}${open ? 'o' : ''}/${(r2 / Math.max(1e-6, r1)).toFixed(3)}`, () => new THREE.CylinderGeometry(r2 / Math.max(1e-6, r1), 1, 1, seg, 1, open));
    const s = t.scale ?? [1, 1, 1];
    return this.geo(g, x, y, z, color, { ...t, scale: [s[0] * r1, s[1] * h, s[2] * r1] });
  }

  /** Box with rounded edges, centred on (x, y, z). `r` is the edge radius. */
  rbox(x: number, y: number, z: number, w: number, h: number, d: number, r: number, color: THREE.ColorRepresentation, t: Xform = {}, seg = 2): this {
    seg = GeoBuilder.seg(seg, 1);
    const g = template(`rb${w.toFixed(3)}/${h.toFixed(3)}/${d.toFixed(3)}/${r.toFixed(3)}/${seg}`, () => new RoundedBoxGeometry(w, h, d, seg, Math.min(r, w / 2, h / 2, d / 2) * 0.999));
    return this.geo(g, x, y, z, color, t);
  }

  /** Surface of revolution around Y from (radius, height) points, base at (x, y, z). */
  lathe(points: [number, number][], x: number, y: number, z: number, color: THREE.ColorRepresentation, t: Xform = {}, seg = 16): this {
    seg = GeoBuilder.seg(seg, 6);
    const key = `la${seg}:${points.map((p) => `${p[0].toFixed(3)},${p[1].toFixed(3)}`).join(';')}`;
    const g = template(key, () => new THREE.LatheGeometry(points.map(([r, yy]) => new THREE.Vector2(Math.max(0, r), yy)), seg));
    return this.geo(g, x, y, z, color, t);
  }

  /** Torus centred on (x, y, z), ring in the XY plane before rotation. */
  torus(x: number, y: number, z: number, r: number, tube: number, color: THREE.ColorRepresentation, t: Xform = {}, seg = 20, arc = Math.PI * 2): this {
    seg = GeoBuilder.seg(seg, 8);
    const g = template(`to${(tube / r).toFixed(3)}/${seg}/${arc.toFixed(3)}`, () => new THREE.TorusGeometry(1, tube / r, 8, seg, arc));
    const s = t.scale ?? [1, 1, 1];
    return this.geo(g, x, y, z, color, { ...t, scale: [s[0] * r, s[1] * r, s[2] * r] });
  }

  build(): THREE.BufferGeometry {
    const g = new THREE.BufferGeometry();
    g.setAttribute('position', new THREE.Float32BufferAttribute(this.pos, 3));
    g.setAttribute('normal', new THREE.Float32BufferAttribute(this.nor, 3));
    g.setAttribute('uv', new THREE.Float32BufferAttribute(this.uv, 2));
    g.setAttribute('color', new THREE.Float32BufferAttribute(this.col, 3));
    g.setIndex(this.idx);
    g.computeBoundingSphere();
    g.computeBoundingBox();
    return g;
  }

  get empty(): boolean {
    return this.pos.length === 0;
  }
}
