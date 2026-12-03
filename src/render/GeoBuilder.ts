/**
 * Accumulates low-poly primitives (boxes, prisms, cylinders) with per-vertex
 * colours and world-scaled UVs into a single BufferGeometry. One builder per
 * chunk & material keeps draw calls low (merged meshes).
 */
import * as THREE from 'three';

export interface BoxOpts {
  color?: THREE.ColorRepresentation;
  /** UV scale in metres per texture repeat (u, v). 0 = 0..1 per face. */
  uvScale?: [number, number];
  /** Skip faces: px, nx, py, ny, pz, nz */
  skip?: Partial<Record<'px' | 'nx' | 'py' | 'ny' | 'pz' | 'nz', boolean>>;
  /** Rotation around Y in radians (about box centre). */
  rotY?: number;
  /** Random brightness jitter per face (0..1) – gives low-poly facets life. */
  jitter?: number;
}

const tmpColor = new THREE.Color();

export class GeoBuilder {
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

  /** Low-poly cylinder (or cone when r2 differs) standing on (x,y,z). */
  cylinder(x: number, y: number, z: number, r1: number, r2: number, h: number, seg: number, color: THREE.ColorRepresentation, caps = true): this {
    const c = new THREE.Color(color);
    for (let i = 0; i < seg; i++) {
      const a0 = (i / seg) * Math.PI * 2,
        a1 = ((i + 1) / seg) * Math.PI * 2;
      const am = (a0 + a1) / 2;
      const p = (a: number, r: number, yy: number) => [x + Math.cos(a) * r, y + yy, z + Math.sin(a) * r];
      const cc = c.clone().multiplyScalar(0.85 + 0.15 * Math.cos(am - 0.8));
      // Wind a1→a0 so the face is counter-clockwise seen from outside.
      this.quad(p(a1, r1, 0), p(a0, r1, 0), p(a0, r2, h), p(a1, r2, h), [Math.cos(am), (r1 - r2) / h, Math.sin(am)], [[0, 0], [1, 0], [1, 1], [0, 1]], cc);
      if (caps) {
        this.tri([x, y + h, z], p(a1, r2, h), p(a0, r2, h), c);
        if (r1 > 0) this.tri([x, y, z], p(a0, r1, 0), p(a1, r1, 0), c.clone().multiplyScalar(0.6));
      }
    }
    return this;
  }

  /** Sloped roof / wedge: a triangular prism along X. */
  prism(x: number, y: number, z: number, w: number, h: number, d: number, color: THREE.ColorRepresentation, rotY = 0): this {
    const c = new THREE.Color(color);
    const cs = Math.cos(rotY),
      sn = Math.sin(rotY);
    const P = (lx: number, ly: number, lz: number) => [x + lx * cs + lz * sn, y + ly, z - lx * sn + lz * cs];
    const hw = w / 2,
      hd = d / 2;
    // two slopes
    this.quadAuto(P(-hw, 0, hd), P(hw, 0, hd), P(hw, h, 0), P(-hw, h, 0), c);
    this.quadAuto(P(hw, 0, -hd), P(-hw, 0, -hd), P(-hw, h, 0), P(hw, h, 0), c.clone().multiplyScalar(0.8));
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
