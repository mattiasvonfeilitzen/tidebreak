/**
 * Small triangle-soup toolkit for the weapon part pipeline: merge, transform,
 * cut by region, weld, simplify (meshoptimizer), recompute normals, bounds.
 *
 * A mesh here is { pos: Float32Array(3n), nrm: Float32Array(3n), uv: Float32Array(2n), idx: Uint32Array }.
 */
import { MeshoptSimplifier } from 'meshoptimizer';

export function merge(list) {
  let nv = 0,
    ni = 0;
  for (const m of list) {
    nv += m.pos.length / 3;
    ni += m.idx.length;
  }
  const out = { pos: new Float32Array(nv * 3), nrm: new Float32Array(nv * 3), uv: new Float32Array(nv * 2), idx: new Uint32Array(ni) };
  let v = 0,
    i = 0;
  for (const m of list) {
    out.pos.set(m.pos, v * 3);
    if (m.nrm) out.nrm.set(m.nrm, v * 3);
    out.uv.set(m.uv, v * 2);
    for (let k = 0; k < m.idx.length; k++) out.idx[i + k] = m.idx[k] + v;
    v += m.pos.length / 3;
    i += m.idx.length;
  }
  return out;
}

/** Apply a 4x4 column-major matrix (positions) and its rotation (normals). */
export function transform(m, e) {
  const pos = new Float32Array(m.pos.length),
    nrm = new Float32Array(m.nrm.length);
  for (let i = 0; i < m.pos.length; i += 3) {
    const x = m.pos[i],
      y = m.pos[i + 1],
      z = m.pos[i + 2];
    pos[i] = e[0] * x + e[4] * y + e[8] * z + e[12];
    pos[i + 1] = e[1] * x + e[5] * y + e[9] * z + e[13];
    pos[i + 2] = e[2] * x + e[6] * y + e[10] * z + e[14];
    const a = m.nrm[i],
      b = m.nrm[i + 1],
      c = m.nrm[i + 2];
    let nx = e[0] * a + e[4] * b + e[8] * c,
      ny = e[1] * a + e[5] * b + e[9] * c,
      nz = e[2] * a + e[6] * b + e[10] * c;
    const l = Math.hypot(nx, ny, nz) || 1;
    nrm[i] = nx / l;
    nrm[i + 1] = ny / l;
    nrm[i + 2] = nz / l;
  }
  const det = e[0] * (e[5] * e[10] - e[9] * e[6]) - e[4] * (e[1] * e[10] - e[9] * e[2]) + e[8] * (e[1] * e[6] - e[5] * e[2]);
  const idx = Uint32Array.from(m.idx);
  if (det < 0)
    for (let i = 0; i < idx.length; i += 3) {
      const t = idx[i + 1];
      idx[i + 1] = idx[i + 2];
      idx[i + 2] = t;
    }
  return { pos, nrm, uv: m.uv, idx };
}

/** Keep the triangles whose centroid passes `test(x, y, z)`; compacts the vertices. */
export function select(m, test) {
  const keep = [];
  for (let i = 0; i < m.idx.length; i += 3) {
    const a = m.idx[i] * 3,
      b = m.idx[i + 1] * 3,
      c = m.idx[i + 2] * 3;
    const x = (m.pos[a] + m.pos[b] + m.pos[c]) / 3,
      y = (m.pos[a + 1] + m.pos[b + 1] + m.pos[c + 1]) / 3,
      z = (m.pos[a + 2] + m.pos[b + 2] + m.pos[c + 2]) / 3;
    if (test(x, y, z)) keep.push(m.idx[i], m.idx[i + 1], m.idx[i + 2]);
  }
  return compact(m, Uint32Array.from(keep));
}

export function compact(m, idx) {
  const map = new Int32Array(m.pos.length / 3).fill(-1);
  let n = 0;
  for (const v of idx) if (map[v] < 0) map[v] = n++;
  const out = { pos: new Float32Array(n * 3), nrm: new Float32Array(n * 3), uv: new Float32Array(n * 2), idx: new Uint32Array(idx.length) };
  for (let v = 0; v < map.length; v++) {
    const t = map[v];
    if (t < 0) continue;
    out.pos.set(m.pos.subarray(v * 3, v * 3 + 3), t * 3);
    out.nrm.set(m.nrm.subarray(v * 3, v * 3 + 3), t * 3);
    out.uv.set(m.uv.subarray(v * 2, v * 2 + 2), t * 2);
  }
  for (let i = 0; i < idx.length; i++) out.idx[i] = map[idx[i]];
  return out;
}

/** Merge vertices with identical position + uv (exports often split every triangle). */
export function weld(m, eps = 1e-6) {
  const key = new Map();
  const remap = new Uint32Array(m.pos.length / 3);
  const q = (v) => Math.round(v / eps);
  let n = 0;
  const first = [];
  for (let v = 0; v < remap.length; v++) {
    const k = `${q(m.pos[v * 3])},${q(m.pos[v * 3 + 1])},${q(m.pos[v * 3 + 2])},${Math.round(m.uv[v * 2] * 1e5)},${Math.round(m.uv[v * 2 + 1] * 1e5)}`;
    let t = key.get(k);
    if (t === undefined) {
      t = n++;
      key.set(k, t);
      first.push(v);
    }
    remap[v] = t;
  }
  const out = { pos: new Float32Array(n * 3), nrm: new Float32Array(n * 3), uv: new Float32Array(n * 2), idx: new Uint32Array(m.idx.length) };
  first.forEach((v, t) => {
    out.pos.set(m.pos.subarray(v * 3, v * 3 + 3), t * 3);
    out.nrm.set(m.nrm.subarray(v * 3, v * 3 + 3), t * 3);
    out.uv.set(m.uv.subarray(v * 2, v * 2 + 2), t * 2);
  });
  let w = 0;
  for (let i = 0; i < m.idx.length; i += 3) {
    const a = remap[m.idx[i]],
      b = remap[m.idx[i + 1]],
      c = remap[m.idx[i + 2]];
    if (a === b || b === c || a === c) continue;
    out.idx[w++] = a;
    out.idx[w++] = b;
    out.idx[w++] = c;
  }
  out.idx = out.idx.slice(0, w);
  return out;
}

export const tris = (m) => m.idx.length / 3;

/**
 * Simplify to about `target` triangles. Attribute seams (UV splits) are kept by
 * meshoptimizer's position remap; `error` is relative to the mesh extent.
 */
export function simplify(m, target, error = 0.02, flags = []) {
  if (tris(m) <= target) return m;
  const [idx] = MeshoptSimplifier.simplify(m.idx, m.pos, 3, Math.max(3, Math.floor(target) * 3), error, flags);
  let out = compact(m, idx);
  // Still far over budget (locked seams): fall back to the sloppy simplifier.
  if (tris(out) > target * 1.6) {
    const [s] = MeshoptSimplifier.simplifySloppy(m.idx, m.pos, 3, null, Math.floor(target) * 3, error * 4);
    out = compact(m, s);
  }
  return out;
}

/** Area-weighted smooth normals across shared positions (keeps UV seams smooth). */
export function smoothNormals(m, creaseCos = 0.5) {
  const n = m.pos.length / 3;
  const fn = new Float32Array(m.idx.length); // face normals per triangle (x3)
  const acc = new Float32Array(n * 3);
  for (let i = 0; i < m.idx.length; i += 3) {
    const a = m.idx[i] * 3,
      b = m.idx[i + 1] * 3,
      c = m.idx[i + 2] * 3;
    const ux = m.pos[b] - m.pos[a],
      uy = m.pos[b + 1] - m.pos[a + 1],
      uz = m.pos[b + 2] - m.pos[a + 2];
    const vx = m.pos[c] - m.pos[a],
      vy = m.pos[c + 1] - m.pos[a + 1],
      vz = m.pos[c + 2] - m.pos[a + 2];
    const x = uy * vz - uz * vy,
      y = uz * vx - ux * vz,
      z = ux * vy - uy * vx;
    fn[i] = x;
    fn[i + 1] = y;
    fn[i + 2] = z;
  }
  // Group vertices by position so seams share normals.
  const groups = new Map();
  const gid = new Uint32Array(n);
  for (let v = 0; v < n; v++) {
    const k = `${Math.round(m.pos[v * 3] * 1e5)},${Math.round(m.pos[v * 3 + 1] * 1e5)},${Math.round(m.pos[v * 3 + 2] * 1e5)}`;
    let g = groups.get(k);
    if (g === undefined) {
      g = groups.size;
      groups.set(k, g);
    }
    gid[v] = g;
  }
  const gacc = new Float32Array(groups.size * 3);
  for (let i = 0; i < m.idx.length; i += 3)
    for (let k = 0; k < 3; k++) {
      const g = gid[m.idx[i + k]] * 3;
      gacc[g] += fn[i];
      gacc[g + 1] += fn[i + 1];
      gacc[g + 2] += fn[i + 2];
    }
  // Crease: per corner, average only faces within the crease angle of this face.
  const nrm = new Float32Array(n * 3);
  for (let i = 0; i < m.idx.length; i += 3) {
    const l = Math.hypot(fn[i], fn[i + 1], fn[i + 2]) || 1;
    for (let k = 0; k < 3; k++) {
      const v = m.idx[i + k];
      const g = gid[v] * 3;
      const gl = Math.hypot(gacc[g], gacc[g + 1], gacc[g + 2]) || 1;
      const dot = (gacc[g] * fn[i] + gacc[g + 1] * fn[i + 1] + gacc[g + 2] * fn[i + 2]) / (gl * l);
      const src = dot >= creaseCos ? [gacc[g], gacc[g + 1], gacc[g + 2]] : [fn[i], fn[i + 1], fn[i + 2]];
      acc[v * 3] += src[0];
      acc[v * 3 + 1] += src[1];
      acc[v * 3 + 2] += src[2];
    }
  }
  for (let v = 0; v < n; v++) {
    const l = Math.hypot(acc[v * 3], acc[v * 3 + 1], acc[v * 3 + 2]) || 1;
    nrm[v * 3] = acc[v * 3] / l;
    nrm[v * 3 + 1] = acc[v * 3 + 1] / l;
    nrm[v * 3 + 2] = acc[v * 3 + 2] / l;
  }
  return { ...m, nrm };
}

export function bounds(m) {
  const min = [Infinity, Infinity, Infinity],
    max = [-Infinity, -Infinity, -Infinity];
  for (let i = 0; i < m.pos.length; i += 3)
    for (let k = 0; k < 3; k++) {
      min[k] = Math.min(min[k], m.pos[i + k]);
      max[k] = Math.max(max[k], m.pos[i + k]);
    }
  return { min, max };
}

/** Column-major matrix helpers. */
export const mat = {
  identity: () => [1, 0, 0, 0, 0, 1, 0, 0, 0, 0, 1, 0, 0, 0, 0, 1],
  mul(a, b) {
    const o = new Array(16).fill(0);
    for (let c = 0; c < 4; c++) for (let r = 0; r < 4; r++) for (let k = 0; k < 4; k++) o[c * 4 + r] += a[k * 4 + r] * b[c * 4 + k];
    return o;
  },
  scale: (s) => [s, 0, 0, 0, 0, s, 0, 0, 0, 0, s, 0, 0, 0, 0, 1],
  translate: (x, y, z) => [1, 0, 0, 0, 0, 1, 0, 0, 0, 0, 1, 0, x, y, z, 1],
  rotX(a) {
    const c = Math.cos(a),
      s = Math.sin(a);
    return [1, 0, 0, 0, 0, c, s, 0, 0, -s, c, 0, 0, 0, 0, 1];
  },
  rotY(a) {
    const c = Math.cos(a),
      s = Math.sin(a);
    return [c, 0, -s, 0, 0, 1, 0, 0, s, 0, c, 0, 0, 0, 0, 1];
  },
  rotZ(a) {
    const c = Math.cos(a),
      s = Math.sin(a);
    return [c, s, 0, 0, -s, c, 0, 0, 0, 0, 1, 0, 0, 0, 0, 1];
  },
};

/**
 * Bore alignment for scans: the principal axis of the barrel vertices
 * (`barrel(x,y,z)` in roughly aligned space) becomes −Z, the centroid of
 * `below(x,y,z)` vertices ends up straight under the axis (−Y), and the
 * rear end of the barrel selection becomes the origin. Returns a matrix.
 */
export function boreAlign(m, barrel, below) {
  const pts = [],
    ref = [0, 0, 0];
  let nref = 0;
  for (let i = 0; i < m.pos.length; i += 3) {
    const x = m.pos[i],
      y = m.pos[i + 1],
      z = m.pos[i + 2];
    if (barrel(x, y, z)) pts.push([x, y, z]);
    if (below(x, y, z)) {
      ref[0] += x;
      ref[1] += y;
      ref[2] += z;
      nref++;
    }
  }
  const c = [0, 0, 0];
  for (const p of pts) for (let k = 0; k < 3; k++) c[k] += p[k] / pts.length;
  const cov = [0, 0, 0, 0, 0, 0, 0, 0, 0];
  for (const p of pts) for (let a = 0; a < 3; a++) for (let b = 0; b < 3; b++) cov[a * 3 + b] += (p[a] - c[a]) * (p[b] - c[b]);
  let d = [0, 0, -1];
  for (let it = 0; it < 64; it++) {
    const n = [0, 1, 2].map((a) => cov[a * 3] * d[0] + cov[a * 3 + 1] * d[1] + cov[a * 3 + 2] * d[2]);
    const l = Math.hypot(...n);
    d = n.map((v) => v / l);
  }
  if (d[2] > 0) d = d.map((v) => -v); // towards the muzzle
  const r = ref.map((v, k) => v / nref - c[k]);
  const dot = r[0] * d[0] + r[1] * d[1] + r[2] * d[2];
  let u = r.map((v, k) => -(v - dot * d[k]));
  const ul = Math.hypot(...u);
  u = u.map((v) => v / ul);
  const Z = d.map((v) => -v);
  const X = [u[1] * Z[2] - u[2] * Z[1], u[2] * Z[0] - u[0] * Z[2], u[0] * Z[1] - u[1] * Z[0]];
  // Rotation rows X, Y(=u), Z; then the barrel's rear end to z = 0.
  const R = [X[0], u[0], Z[0], 0, X[1], u[1], Z[1], 0, X[2], u[2], Z[2], 0, 0, 0, 0, 1];
  const T = mat.translate(-c[0], -c[1], -c[2]);
  let M = mat.mul(R, T);
  let zmax = -Infinity;
  for (const p of pts) {
    const z = M[2] * p[0] + M[6] * p[1] + M[10] * p[2] + M[14];
    zmax = Math.max(zmax, z);
  }
  return mat.mul(mat.translate(0, 0, -zmax), M);
}

/** Split into connected pieces (vertices joined by position). Returns meshes. */
export function components(m) {
  const n = m.pos.length / 3;
  const parent = new Int32Array(n).map((_, i) => i);
  const find = (a) => {
    while (parent[a] !== a) a = parent[a] = parent[parent[a]];
    return a;
  };
  const join = (a, b) => {
    a = find(a);
    b = find(b);
    if (a !== b) parent[a] = b;
  };
  const byPos = new Map();
  for (let v = 0; v < n; v++) {
    const k = `${Math.round(m.pos[v * 3] * 1e5)},${Math.round(m.pos[v * 3 + 1] * 1e5)},${Math.round(m.pos[v * 3 + 2] * 1e5)}`;
    const o = byPos.get(k);
    if (o === undefined) byPos.set(k, v);
    else join(v, o);
  }
  for (let i = 0; i < m.idx.length; i += 3) {
    join(m.idx[i], m.idx[i + 1]);
    join(m.idx[i], m.idx[i + 2]);
  }
  const groups = new Map();
  for (let i = 0; i < m.idx.length; i += 3) {
    const r = find(m.idx[i]);
    let g = groups.get(r);
    if (!g) groups.set(r, (g = []));
    g.push(m.idx[i], m.idx[i + 1], m.idx[i + 2]);
  }
  return [...groups.values()].map((idx) => compact(m, Uint32Array.from(idx)));
}
