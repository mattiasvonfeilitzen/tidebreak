/**
 * Bake detail into textures on simpler meshes (Fas 10b, D134).
 *
 *   node scripts/assets/bake.mjs              bake everything (≈ a few minutes)
 *   node scripts/assets/bake.mjs --quick      small pages, few rays (look-dev)
 *   node scripts/assets/bake.mjs --page items only one page
 *
 * Input: the game's procedural prototypes (scripts/assets/bakeSource.ts,
 * loaded through Vite so the TypeScript model code runs as is): every loose
 * item model, every container model and the furniture the world places most
 * often, built at High and at Low detail.
 *
 * For each prototype and variant:
 *   hi  the High model simplified with meshoptimizer (≈ a third of the triangles)
 *   lo  the Low model as the game builds it today (same triangle count as before)
 * The mesh is cut into near-planar charts, charts of many prototypes are packed
 * into shared atlas pages, and every texel is found on the High model by a ray
 * along the low surface normal (three-mesh-bvh):
 *   colour  vertex colour × material-class detail (wood grain, chipped paint,
 *           rust, weave, speckle), grime in crevices, wear on edges
 *   normal  the High model's normal (bevels, slats, handles, round shapes) plus
 *           micro relief, in the tangent space the game's shader uses
 *   ORM     ambient occlusion (rays against the model and the floor),
 *           roughness and metalness per material class
 * Glass and glowing parts are not baked; the game keeps drawing them procedurally.
 *
 * Output: public/assets/baked/<page>/<variant>/{mesh.glb,color,normal,orm.ktx2}
 * and the `baked` section of public/assets/index.json.
 */
import fs from 'node:fs';
import path from 'node:path';
import sharp from 'sharp';
import * as THREE from 'three';
import { MeshBVH } from 'three-mesh-bvh';
import { createServer } from 'vite';
import { Document, NodeIO } from '@gltf-transform/core';
import { ALL_EXTENSIONS, EXTMeshoptCompression } from '@gltf-transform/extensions';
import { quantize } from '@gltf-transform/functions';
import { MeshoptDecoder, MeshoptEncoder, MeshoptSimplifier } from 'meshoptimizer';
import { MB, OUT, ROOT, ensureDir } from './lib.mjs';
import { toKtx2 } from './ktx.mjs';
import { finalizeIndex, loadIndex, saveIndex } from './indexFile.mjs';

const argv = process.argv.slice(2);
const QUICK = argv.includes('--quick');
const ONLY = argv.includes('--page') ? argv[argv.indexOf('--page') + 1] : null;

/**
 * Atlas pages: hi page size (lo is half). Container models (seen up close
 * while looting) get a page of their own; the other pieces by frequency
 * rank [from, to) among the non-containers.
 */
const PAGES = [
  { id: 'items', size: 1024, kind: 'items' },
  { id: 'containers', size: 2048, kind: 'containers' },
  { id: 'props', size: 2048, kind: 'pieces', from: 0, to: 110 },
  { id: 'props2', size: 1024, kind: 'pieces', from: 110, to: 230 },
];
/** Large soft props whose procedural cloth look a low-density bake loses: they stay procedural. */
const SOFT = new Set(['sandbags', 'trashBags', 'bedroll', 'laundry', 'tent', 'c:bag', 'netHeap', 'mattress']);
const kindOf = (id) => id.split('#')[0].split('(')[0];
const isContainer = (id) => id.startsWith('c:');
/** Procedural parts that stay procedural (transparent or emissive). */
const KEEP = new Set(['glass', 'glow', 'glowWarm', 'glowRed', 'glowCyan']);
/** Prototypes seen at least this often per scanned chunk are drawn with region-wide instancing. */
const INSTANCE_PER_CHUNK = 0.5;
const AO_RAYS = QUICK ? 6 : 10;
const PAD = { hi: 4, lo: 2 };

await MeshoptEncoder.ready;
await MeshoptDecoder.ready;
await MeshoptSimplifier.ready;

// ================================================================ input

const server = await createServer({
  root: ROOT,
  configFile: false,
  logLevel: 'error',
  appType: 'custom',
  server: { middlewareMode: true, hmr: false, ws: false },
  optimizeDeps: { noDiscovery: true, include: [] },
});
const src = await server.ssrLoadModule('/scripts/assets/bakeSource.ts');

console.log('collecting prototypes …');
const hiWorld = src.collectPieces('high');
const loWorld = src.collectPieces('low');
const loPieces = new Map(loWorld.protos.map((p) => [p.id, p]));
const byCount = hiWorld.protos.filter((p) => p.parts.some((q) => !KEEP.has(q.key)) && !SOFT.has(kindOf(p.id))).sort((a, b) => b.count - a.count || a.id.localeCompare(b.id));
const itemIds = src.itemIds();
src.resetItems();
const hiItems = itemIds.map((id) => src.collectItem(id, 'high'));
src.resetItems();
const loItems = new Map(itemIds.map((id) => [`item:${id}`, src.collectItem(id, 'low')]));
src.resetItems();
await server.close();
const itemCount = (id) => hiWorld.items[id.slice(5)] ?? 0;
console.log(`${byCount.length} piece prototypes over ${hiWorld.chunks} chunks, ${hiItems.length} items`);

// ================================================================ mesh helpers

/** Merge the bakeable parts into one mesh with a per-vertex material class. */
function merged(parts, classPrefix) {
  const keep = parts.filter((p) => !KEEP.has(p.key));
  let nv = 0,
    ni = 0;
  for (const p of keep) {
    nv += p.position.length / 3;
    ni += p.index.length;
  }
  const pos = new Float32Array(nv * 3),
    nor = new Float32Array(nv * 3),
    col = new Float32Array(nv * 3),
    cls = new Uint8Array(nv),
    idx = new Uint32Array(ni);
  let vo = 0,
    io = 0;
  for (const p of keep) {
    pos.set(p.position, vo * 3);
    nor.set(p.normal, vo * 3);
    col.set(p.color, vo * 3);
    cls.fill(classId(classPrefix + p.key), vo, vo + p.position.length / 3);
    for (let k = 0; k < p.index.length; k++) idx[io + k] = p.index[k] + vo;
    vo += p.position.length / 3;
    io += p.index.length;
  }
  return { pos, nor, col, cls, idx };
}

const CLASSES = [];
function classId(name) {
  let i = CLASSES.indexOf(name);
  if (i < 0) i = CLASSES.push(name) - 1;
  return i;
}

/** Weld vertices by position (normals/colours ignored): connectivity for simplification and charts. */
function weld(pos, idx, eps = 1e-4) {
  const map = new Map();
  const remap = new Uint32Array(pos.length / 3);
  const out = [];
  for (let i = 0; i < pos.length / 3; i++) {
    const k = `${Math.round(pos[i * 3] / eps)},${Math.round(pos[i * 3 + 1] / eps)},${Math.round(pos[i * 3 + 2] / eps)}`;
    let j = map.get(k);
    if (j === undefined) {
      j = out.length / 3;
      map.set(k, j);
      out.push(pos[i * 3], pos[i * 3 + 1], pos[i * 3 + 2]);
    }
    remap[i] = j;
  }
  const tri = [];
  for (let t = 0; t < idx.length; t += 3) {
    const a = remap[idx[t]],
      b = remap[idx[t + 1]],
      c = remap[idx[t + 2]];
    if (a !== b && b !== c && a !== c) tri.push(a, b, c);
  }
  return { pos: new Float32Array(out), idx: new Uint32Array(tri) };
}

/** Simplified copy of a mesh (welded), aiming at `ratio` of the triangles. */
function simplified(m, ratio) {
  const w = m;
  const target = Math.max(12 * 3, Math.floor((w.idx.length * ratio) / 3) * 3);
  if (target >= w.idx.length) return w;
  const [idx] = MeshoptSimplifier.simplify(w.idx, w.pos, 3, target, 0.012, []);
  return { pos: w.pos, idx: new Uint32Array(idx) };
}

/**
 * The bake's low mesh: per material class (so every chart has one class and
 * one photo detail at runtime), welded and – for the hi variant – simplified.
 * Returns positions, indices and the class of every triangle.
 */
function lowMesh(m, simplify) {
  const groups = new Map();
  for (let t = 0; t < m.idx.length; t += 3) {
    const c = m.cls[m.idx[t]];
    let g = groups.get(c);
    if (!g) groups.set(c, (g = []));
    g.push(m.idx[t], m.idx[t + 1], m.idx[t + 2]);
  }
  const P = [],
    I = [],
    C = [];
  for (const [c, tris] of [...groups].sort((a, b) => a[0] - b[0])) {
    let w = weld(m.pos, Uint32Array.from(tris));
    if (simplify) w = simplified(w, w.idx.length / 3 > 300 ? 0.3 : 0.45);
    const o = P.length / 3;
    for (const v of w.pos) P.push(v);
    for (const i of w.idx) I.push(i + o);
    for (let k = 0; k < w.idx.length / 3; k++) C.push(c);
  }
  return { pos: new Float32Array(P), idx: new Uint32Array(I), tcls: Uint8Array.from(C) };
}

function bounds(pos) {
  const b = new THREE.Box3();
  for (let i = 0; i < pos.length; i += 3) b.expandByPoint(new THREE.Vector3(pos[i], pos[i + 1], pos[i + 2]));
  return b;
}

// ================================================================ charts

/**
 * Cut a welded mesh into near-planar charts (region growing over shared
 * edges, normals within ~40° of the chart's), each projected onto its plane
 * with an axis-aligned minimum-area-ish frame. Returns charts with their 2D
 * coordinates (metres) and size.
 */
function charts(mesh) {
  const { pos, idx } = mesh;
  const nt = idx.length / 3;
  const fn = new Float32Array(nt * 3),
    area = new Float32Array(nt);
  const a = new THREE.Vector3(),
    b = new THREE.Vector3(),
    c = new THREE.Vector3(),
    n = new THREE.Vector3();
  for (let t = 0; t < nt; t++) {
    a.fromArray(pos, idx[t * 3] * 3);
    b.fromArray(pos, idx[t * 3 + 1] * 3);
    c.fromArray(pos, idx[t * 3 + 2] * 3);
    n.subVectors(b, a).cross(c.sub(a));
    area[t] = n.length() / 2;
    n.normalize();
    fn.set([n.x, n.y, n.z], t * 3);
  }
  const edges = new Map();
  for (let t = 0; t < nt; t++)
    for (let e = 0; e < 3; e++) {
      const u = idx[t * 3 + e],
        v = idx[t * 3 + ((e + 1) % 3)];
      const k = u < v ? `${u}_${v}` : `${v}_${u}`;
      const l = edges.get(k);
      if (l) l.push(t);
      else edges.set(k, [t]);
    }
  const nb = (t) => {
    const out = [];
    for (let e = 0; e < 3; e++) {
      const u = idx[t * 3 + e],
        v = idx[t * 3 + ((e + 1) % 3)];
      for (const o of edges.get(u < v ? `${u}_${v}` : `${v}_${u}`)) if (o !== t) out.push(o);
    }
    return out;
  };
  const chartOf = new Int32Array(nt).fill(-1);
  const order = [...Array(nt).keys()].sort((x, y) => area[y] - area[x]);
  const list = [];
  const cos40 = Math.cos((48 * Math.PI) / 180),
    cos65 = Math.cos((72 * Math.PI) / 180);
  for (const seed of order) {
    if (chartOf[seed] >= 0 || area[seed] < 1e-10) continue;
    const id = list.length;
    const sum = new THREE.Vector3(fn[seed * 3], fn[seed * 3 + 1], fn[seed * 3 + 2]).multiplyScalar(area[seed]);
    const sn = new THREE.Vector3(fn[seed * 3], fn[seed * 3 + 1], fn[seed * 3 + 2]);
    const tris = [seed];
    chartOf[seed] = id;
    for (let q = 0; q < tris.length; q++)
      for (const o of nb(tris[q])) {
        if (chartOf[o] >= 0 || area[o] < 1e-10 || mesh.tcls[o] !== mesh.tcls[seed]) continue;
        const on = new THREE.Vector3(fn[o * 3], fn[o * 3 + 1], fn[o * 3 + 2]);
        const avg = sum.clone().normalize();
        if (on.dot(avg) < cos40 || on.dot(sn) < cos65) continue;
        chartOf[o] = id;
        tris.push(o);
        sum.addScaledVector(on, area[o]);
      }
    list.push({ tris, normal: sum.normalize(), cls: mesh.tcls[seed] });
  }
  // Tiny slivers left over join nothing; every non-degenerate triangle has a chart now.
  for (const ch of list) {
    const N = ch.normal;
    const ref = Math.abs(N.y) < 0.9 ? new THREE.Vector3(0, 1, 0) : new THREE.Vector3(1, 0, 0);
    let U = new THREE.Vector3().crossVectors(ref, N).normalize();
    let V = new THREE.Vector3().crossVectors(N, U).normalize();
    // Rotate the frame in-plane to the principal axis of the chart's points (tighter boxes).
    const verts = [...new Set(ch.tris.flatMap((t) => [idx[t * 3], idx[t * 3 + 1], idx[t * 3 + 2]]))];
    const p = new THREE.Vector3();
    let sx = 0,
      sy = 0,
      sxx = 0,
      syy = 0,
      sxy = 0;
    for (const v of verts) {
      p.fromArray(pos, v * 3);
      const x = p.dot(U),
        y = p.dot(V);
      sx += x;
      sy += y;
      sxx += x * x;
      syy += y * y;
      sxy += x * y;
    }
    const m = verts.length;
    const cxx = sxx / m - (sx / m) ** 2,
      cyy = syy / m - (sy / m) ** 2,
      cxy = sxy / m - (sx / m) * (sy / m);
    const ang = 0.5 * Math.atan2(2 * cxy, cxx - cyy);
    const U2 = U.clone().multiplyScalar(Math.cos(ang)).addScaledVector(V, Math.sin(ang));
    const V2 = new THREE.Vector3().crossVectors(N, U2).normalize();
    U = U2;
    V = V2;
    let x0 = Infinity,
      y0 = Infinity,
      x1 = -Infinity,
      y1 = -Infinity,
      minY = Infinity;
    const uv = new Map();
    for (const v of verts) {
      p.fromArray(pos, v * 3);
      const x = p.dot(U),
        y = p.dot(V);
      uv.set(v, [x, y]);
      x0 = Math.min(x0, x);
      y0 = Math.min(y0, y);
      x1 = Math.max(x1, x);
      y1 = Math.max(y1, y);
      minY = Math.min(minY, p.y);
    }
    Object.assign(ch, { U, V, uv, x0, y0, w: x1 - x0, h: y1 - y0, verts, bottom: N.y < -0.9 && minY < 0.03 });
  }
  return list;
}

// ================================================================ packing

/** Shelf packing; returns false if it does not fit. Sets ch.px, ch.py, ch.pw, ch.ph, ch.s (px per metre). */
function pack(all, size, density, pad) {
  for (const ch of all) {
    const s = density * (ch.bottom ? 0.12 : 1) * (ch.scale ?? 1);
    ch.s = s;
    // Charts smaller than a couple of texels are a flat colour: one texel ring is enough padding.
    ch.pad = ch.w * s < 2.5 && ch.h * s < 2.5 ? 1 : pad;
    ch.pw = Math.max(1, Math.ceil(ch.w * s)) + ch.pad * 2;
    ch.ph = Math.max(1, Math.ceil(ch.h * s)) + ch.pad * 2;
  }
  const order = [...all].sort((a, b) => b.ph - a.ph || b.pw - a.pw);
  let x = 0,
    y = 0,
    row = 0;
  for (const ch of order) {
    if (ch.pw > size) return false;
    if (x + ch.pw > size) {
      x = 0;
      y += row;
      row = 0;
    }
    if (y + ch.ph > size) return false;
    ch.px = x;
    ch.py = y;
    x += ch.pw;
    row = Math.max(row, ch.ph);
  }
  return true;
}

function packBest(all, size, pad) {
  let lo = 1,
    hi = 4096;
  while (hi - lo > 0.5) {
    const mid = (lo + hi) / 2;
    if (pack(all, size, mid, pad)) lo = mid;
    else hi = mid;
  }
  pack(all, size, lo, pad);
  return lo;
}

// ================================================================ procedural material detail

function hash3(x, y, z) {
  let h = Math.imul(x | 0, 374761393) ^ Math.imul(y | 0, 668265263) ^ Math.imul(z | 0, 2147483647);
  h = Math.imul(h ^ (h >>> 13), 1274126177);
  return ((h ^ (h >>> 16)) >>> 0) / 4294967296;
}
function vnoise(x, y, z) {
  const xi = Math.floor(x),
    yi = Math.floor(y),
    zi = Math.floor(z);
  const xf = x - xi,
    yf = y - yi,
    zf = z - zi;
  const u = xf * xf * (3 - 2 * xf),
    v = yf * yf * (3 - 2 * yf),
    w = zf * zf * (3 - 2 * zf);
  const L = (a, b, t) => a + (b - a) * t;
  const c = (i, j, k) => hash3(xi + i, yi + j, zi + k);
  return L(L(L(c(0, 0, 0), c(1, 0, 0), u), L(c(0, 1, 0), c(1, 1, 0), u), v), L(L(c(0, 0, 1), c(1, 0, 1), u), L(c(0, 1, 1), c(1, 1, 1), u), v), w);
}
function fbm(x, y, z, oct = 4) {
  let s = 0,
    a = 0.5,
    f = 1;
  for (let i = 0; i < oct; i++) {
    s += a * vnoise(x * f, y * f, z * f);
    f *= 2.03;
    a *= 0.5;
  }
  return s / (1 - 0.5 ** oct);
}
const sstep = (a, b, x) => {
  const t = Math.min(1, Math.max(0, (x - a) / (b - a)));
  return t * t * (3 - 2 * t);
};

/**
 * Surface look per material class at a point (metres, prototype space):
 * returns albedo multiplier / replacement, roughness, metalness and a height
 * (metres) for micro relief. `g` is the grain direction, `edge` 0..1 wear,
 * `ao` 0..1 occlusion, `seed` per prototype.
 */
function surface(cls, p, g, edge, ao, seed, out) {
  const x = p.x + seed * 13.1,
    y = p.y,
    z = p.z - seed * 7.7;
  const grime = (1 - ao) * 0.6 + sstep(0.55, 0.85, fbm(x * 2.1, y * 2.1, z * 2.1, 3)) * 0.25;
  out.mul = 1;
  out.tint = null;
  out.h = 0;
  out.grime = grime;
  switch (cls) {
    case 'wood':
    case 'i.wood': {
      // Grain: long streaks along g, rings across, darker in the pores.
      const along = p.x * g.x + p.y * g.y + p.z * g.z;
      const q = fbm(x * 3 + along * 0.4, y * 3, z * 3, 3);
      const ring = Math.sin((x * (1 - Math.abs(g.x)) + y * (1 - Math.abs(g.y)) + z * (1 - Math.abs(g.z))) * 90 + q * 9);
      const fine = vnoise(x * 160 + along * 4, y * 160, z * 160);
      out.mul = 0.86 + 0.1 * ring + 0.1 * (fine - 0.5) + 0.12 * (q - 0.5);
      out.h = 0.0008 * ring + 0.0005 * fine;
      out.rough = 0.72 + 0.12 * q;
      out.metal = 0;
      // Worn edges go pale and dry.
      out.mul *= 1 + edge * 0.25;
      break;
    }
    case 'metal': {
      // Painted steel: chipped at edges and in noisy patches, rust blooming from the chips.
      const chip = sstep(0.55, 0.75, edge * 0.9 + fbm(x * 9, y * 9, z * 9, 3) * 0.55) ;
      const rust = sstep(0.5, 0.8, fbm(x * 3.3 + 5, y * 4.1, z * 3.3, 4) + (1 - ao) * 0.3);
      const streak = sstep(0.6, 0.9, fbm(x * 7, y * 0.8, z * 7, 3)) * 0.5;
      out.mul = 0.92 + 0.08 * vnoise(x * 60, y * 60, z * 60);
      out.rough = 0.5 + 0.2 * fbm(x * 20, y * 20, z * 20, 2);
      out.metal = 0.15;
      const r = Math.max(rust * 0.85, streak);
      if (r > 0) {
        out.tint = [0.24, 0.11, 0.05, r];
        out.rough = out.rough * (1 - r) + 0.9 * r;
        out.metal *= 1 - r;
      }
      if (chip > 0) {
        out.tint = [0.32, 0.3, 0.28, Math.max(out.tint?.[3] ?? 0, chip)];
        out.metal = out.metal * (1 - chip) + 0.85 * chip;
        out.rough = out.rough * (1 - chip) + 0.4 * chip;
        out.h -= chip * 0.0006;
      }
      out.h += 0.0004 * fbm(x * 40, y * 40, z * 40, 2);
      break;
    }
    case 'i.metal': {
      // Bare metal: brushed, with rust spots in the crevices.
      const brush = vnoise(x * 400, y * 12, z * 400);
      const rust = sstep(0.62, 0.85, fbm(x * 9, y * 9, z * 9, 4) + (1 - ao) * 0.4);
      out.mul = 0.9 + 0.12 * brush;
      out.rough = 0.32 + 0.15 * brush;
      out.metal = 0.9;
      if (rust > 0) {
        out.tint = [0.3, 0.14, 0.06, rust * 0.9];
        out.metal *= 1 - rust * 0.85;
        out.rough = out.rough * (1 - rust) + 0.88 * rust;
        out.h += rust * 0.0005 * vnoise(x * 200, y * 200, z * 200);
      }
      break;
    }
    case 'cloth':
    case 'i.cloth': {
      const weave = Math.sin(x * 900) * Math.sin(z * 900 + y * 900);
      out.mul = 0.9 + 0.06 * weave + 0.12 * (fbm(x * 6, y * 6, z * 6, 3) - 0.5);
      out.h = 0.0003 * weave;
      out.rough = 0.95;
      out.metal = 0;
      break;
    }
    case 'concrete':
    case 'trim':
    case 'i.ceramic': {
      const sp = vnoise(x * 120, y * 120, z * 120);
      const big = fbm(x * 4, y * 4, z * 4, 3);
      if (cls === 'i.ceramic') {
        out.mul = 0.97 + 0.05 * (big - 0.5);
        out.rough = 0.22 + 0.1 * big;
        out.metal = 0;
        out.h = 0.0001 * sp;
      } else {
        out.mul = 0.85 + 0.15 * sp + 0.15 * (big - 0.5);
        out.rough = 0.92;
        out.metal = 0;
        out.h = 0.0012 * sp;
      }
      break;
    }
    case 'corrugated': {
      out.mul = 0.9 + 0.1 * fbm(x * 8, y * 8, z * 8, 3);
      out.rough = 0.6;
      out.metal = 0.35;
      break;
    }
    case 'i.rubber': {
      out.mul = 0.95 + 0.08 * vnoise(x * 150, y * 150, z * 150);
      out.rough = 0.85;
      out.metal = 0;
      out.h = 0.0002 * vnoise(x * 300, y * 300, z * 300);
      break;
    }
    case 'i.paper': {
      const fib = vnoise(x * 500, y * 500, z * 80);
      out.mul = 0.95 + 0.06 * fib + 0.08 * (fbm(x * 10, y * 10, z * 10, 3) - 0.5);
      out.rough = 0.88;
      out.metal = 0;
      out.h = 0.00015 * fib;
      break;
    }
    case 'i.plastic':
    case 'prop':
    default: {
      const n = fbm(x * 12, y * 12, z * 12, 3);
      out.mul = 0.95 + 0.08 * (n - 0.5) + 0.04 * vnoise(x * 200, y * 200, z * 200);
      out.rough = cls === 'prop' ? 0.62 + 0.15 * n : 0.42 + 0.12 * n;
      out.metal = 0;
      out.h = 0.0002 * vnoise(x * 150, y * 150, z * 150);
      // Scuffed, lighter edges.
      out.mul *= 1 + edge * 0.18;
    }
  }
  return out;
}

// ================================================================ photo detail (runtime) and base colour

/**
 * Photo detail the game lays over the baked colour (render/baked.ts): one
 * 512² cell per set in a 4 × 2 atlas, box-projected in metres at runtime, so
 * close-ups keep the sharpness of the tiling photos the procedural props had.
 * `photo`: the class was drawn with this world surface before (surfaces.ts
 * SURFACES: chroma, hue, ref) – the baked base colour follows the same
 * formula. `proc`: the class used a procedural map; its mean (measured from
 * render/pbr.ts) scales the vertex colour.
 */
const DETAIL = [
  { id: 'Planks037A', tile: 1.6, classes: ['wood'], photo: { chroma: 0.85, hue: 0.4, ref: 0.45 } },
  { id: 'MetalPlates013', tile: 2, classes: ['metal'], photo: { chroma: 0.7, hue: 0.6, ref: 0.45 } },
  { id: 'CorrugatedSteel007A', tile: 2.5, classes: ['corrugated'], photo: { chroma: 0, hue: 1, ref: 0.5 } },
  { id: 'Concrete034', tile: 3, classes: ['concrete', 'trim'], photo: { chroma: 0.6, hue: 0.5, ref: 0.5 } },
  { id: 'rough_wood', tile: 0.45, classes: ['i.wood'] },
  { id: 'Metal038', tile: 0.3, classes: ['i.metal'] },
  { id: 'Fabric019', tile: 0.5, classes: ['cloth', 'i.cloth'] },
  { id: 'Plastic013B', tile: 0.35, classes: ['prop', 'i.plastic', 'i.ceramic', 'i.paper', 'i.rubber'] },
];
/** Mean of the procedural albedo map each class was drawn with (pbr.ts, linear). */
const PROC_MEAN = { prop: 0.856, cloth: 0.82, 'i.wood': 0.647, 'i.metal': 0.895, 'i.plastic': 0.856, 'i.ceramic': 0.856, 'i.rubber': 0.856, 'i.paper': 0.784, 'i.cloth': 0.82 };
const slotOf = (cls) => DETAIL.findIndex((d) => d.classes.includes(cls));

const srgb2lin = (c) => (c <= 0.04045 ? c / 12.92 : ((c + 0.055) / 1.055) ** 2.4);
const LUM = [0.2126, 0.7152, 0.0722];
/** Linear mean colour of a cached photo set. */
async function photoMean(id) {
  const f = path.join(ROOT, 'assets/cache/mat', id, 'color.jpg');
  const { data, info } = await sharp(f).resize(64, 64, { fit: 'fill' }).removeAlpha().raw().toBuffer({ resolveWithObject: true });
  const m = [0, 0, 0];
  for (let i = 0; i < info.width * info.height; i++) for (let c = 0; c < 3; c++) m[c] += srgb2lin(data[i * 3 + c] / 255);
  return m.map((v) => v / (info.width * info.height));
}
const MEANS = {};
for (const d of DETAIL) if (d.photo) MEANS[d.id] = await photoMean(d.id);

/** What the procedural material showed on average for a vertex colour (linear), written into `c`. */
function classBase(cls, c) {
  const d = DETAIL[slotOf(cls)];
  if (d?.photo) {
    const avg = MEANS[d.id];
    const avgL = Math.max(0.01, avg[0] * LUM[0] + avg[1] * LUM[1] + avg[2] * LUM[2]);
    const vl = Math.max(0.01, c.r * LUM[0] + c.g * LUM[1] + c.b * LUM[2]);
    const { chroma, hue, ref } = d.photo;
    const own = avgL * (1 + (vl / ref - 1) * 0.55);
    const ch = [c.r, c.g, c.b].map((v, k) => {
      const ownK = own * (1 + (v / vl - 1) * hue);
      // surfaces.ts: base = mix(vc, own, chroma), times the photo's mean colour relative to its luminance.
      return (v + (ownK - v) * chroma) * (1 + (avg[k] / avgL - 1) * chroma);
    });
    c.setRGB(ch[0], ch[1], ch[2]);
  } else c.multiplyScalar(PROC_MEAN[cls] ?? 0.85);
  return c;
}

/** Roughness from a Poly Haven AO/rough/metal pack (green channel), at cell size. */
async function armRough(file) {
  if (!fs.existsSync(file)) return null;
  return sharp(file).resize(512, 512, { fit: 'fill' }).extractChannel('green').raw().toBuffer();
}

/** The detail atlas: R = photo luminance / mean (× 0.5), G = roughness / mean (× 0.5); normal map separately. */
async function writeDetail(dir) {
  const CELL = 512;
  const W = CELL * 4,
    H = CELL * 2;
  const col = Buffer.alloc(W * H * 3),
    nor = Buffer.alloc(W * H * 3);
  for (const [k, d] of DETAIL.entries()) {
    const base = path.join(ROOT, 'assets/cache/mat', d.id);
    const grab = async (f, ch) => {
      const file = path.join(base, f);
      if (!fs.existsSync(file)) return null;
      return sharp(file).resize(CELL, CELL, { fit: 'fill', kernel: 'lanczos3' }).removeAlpha().toColourspace(ch === 1 ? 'b-w' : 'srgb').raw().toBuffer();
    };
    const c = await grab('color.jpg', 3),
      r = (await grab('rough.jpg', 1)) ?? (await armRough(path.join(base, 'arm.jpg'))),
      n = await grab('normal.jpg', 3);
    let mL = 0,
      mR = 0;
    const L = new Float32Array(CELL * CELL);
    for (let i = 0; i < CELL * CELL; i++) {
      L[i] = srgb2lin(c[i * 3] / 255) * LUM[0] + srgb2lin(c[i * 3 + 1] / 255) * LUM[1] + srgb2lin(c[i * 3 + 2] / 255) * LUM[2];
      mL += L[i];
      mR += r ? r[i] : 128;
    }
    mL /= CELL * CELL;
    mR /= CELL * CELL;
    const ox = (k % 4) * CELL,
      oy = Math.floor(k / 4) * CELL;
    for (let y = 0; y < CELL; y++)
      for (let x = 0; x < CELL; x++) {
        const i = y * CELL + x,
          o = ((oy + y) * W + ox + x) * 3;
        col[o] = to8(Math.min(1, (L[i] / mL) * 0.5));
        col[o + 1] = to8(Math.min(1, ((r ? r[i] : 128) / mR) * 0.5));
        col[o + 2] = 128;
        nor[o] = n ? n[i * 3] : 128;
        // The sets are OpenGL-style (Y up); the game samples them with V down.
        nor[o + 1] = n ? 255 - n[i * 3 + 1] : 128;
        nor[o + 2] = n ? n[i * 3 + 2] : 255;
      }
  }
  const files = { detail: path.join(dir, 'detail.ktx2'), detailNormal: path.join(dir, 'detailNormal.ktx2') };
  const png = (b) => sharp(b, { raw: { width: W, height: H, channels: 3 } }).png().toBuffer();
  fs.writeFileSync(files.detail, (await toKtx2(await png(col), 'data', W * 2)).data);
  fs.writeFileSync(files.detailNormal, (await toKtx2(await png(nor), 'normal', W * 2)).data);
  return files;
}

// ================================================================ baking

const lin2srgb = (c) => (c <= 0.0031308 ? 12.92 * c : 1.055 * c ** (1 / 2.4) - 0.055);
const to8 = (v) => Math.max(0, Math.min(255, Math.round(v * 255)));

/** Low-mesh output for one prototype: vertices per chart, uv in the page, tangents. */
function layoutMesh(low, cs, size) {
  const P = [],
    N = [],
    UV = [],
    T = [],
    K = [],
    I = [];
  const a = new THREE.Vector3(),
    b = new THREE.Vector3(),
    c = new THREE.Vector3(),
    fnrm = new THREE.Vector3();
  for (const ch of cs) {
    const local = new Map();
    // Smooth normal within the chart: area-weighted face normals at each vertex.
    const acc = new Map();
    for (const t of ch.tris) {
      const ids = [low.idx[t * 3], low.idx[t * 3 + 1], low.idx[t * 3 + 2]];
      a.fromArray(low.pos, ids[0] * 3);
      b.fromArray(low.pos, ids[1] * 3);
      c.fromArray(low.pos, ids[2] * 3);
      fnrm.subVectors(b, a).cross(c.clone().sub(a));
      for (const v of ids) {
        const s = acc.get(v) ?? new THREE.Vector3();
        acc.set(v, s.add(fnrm));
      }
    }
    for (const t of ch.tris)
      for (let e = 0; e < 3; e++) {
        const v = low.idx[t * 3 + e];
        let o = local.get(v);
        if (o === undefined) {
          o = P.length / 3;
          local.set(v, o);
          P.push(low.pos[v * 3], low.pos[v * 3 + 1], low.pos[v * 3 + 2]);
          const n = acc.get(v).normalize();
          N.push(n.x, n.y, n.z);
          const [x, y] = ch.uv.get(v);
          UV.push((ch.px + ch.pad + (x - ch.x0) * ch.s) / size, (ch.py + ch.pad + (y - ch.y0) * ch.s) / size);
          const tg = ch.U.clone().addScaledVector(n, -n.dot(ch.U)).normalize();
          const w = new THREE.Vector3().crossVectors(n, tg).dot(ch.V) < 0 ? -1 : 1;
          T.push(tg.x, tg.y, tg.z, w);
          K.push(ch.cls);
        }
        I.push(o);
      }
  }
  return { pos: new Float32Array(P), nor: new Float32Array(N), uv: new Float32Array(UV), tan: new Float32Array(T), cls: Uint8Array.from(K), idx: new Uint32Array(I) };
}
let PADS;

/** Rasterise every prototype of a page into colour / normal / ORM buffers. */
function bakePage(entries, size) {
  const color = new Float32Array(size * size * 3),
    normal = new Float32Array(size * size * 3),
    orm = new Float32Array(size * size * 3),
    mask = new Uint8Array(size * size);
  const ray = new THREE.Ray(),
    tri = new THREE.Triangle(),
    bary = new THREE.Vector3(),
    va = new THREE.Vector3(),
    vb = new THREE.Vector3(),
    vc = new THREE.Vector3(),
    p = new THREE.Vector3(),
    n = new THREE.Vector3(),
    t = new THREE.Vector3(),
    bt = new THREE.Vector3(),
    nh = new THREE.Vector3(),
    q = new THREE.Vector3(),
    tmp = new THREE.Vector3(),
    dir = new THREE.Vector3(),
    ch = new THREE.Color();
  const surf = {};
  let texels = 0;
  for (const [ei, e] of entries.entries()) {
    const H = e.high;
    const geo = new THREE.BufferGeometry();
    geo.setAttribute('position', new THREE.BufferAttribute(H.pos, 3));
    geo.setIndex(new THREE.BufferAttribute(H.idx.slice(), 1));
    const bvh = new MeshBVH(geo);
    const hidx = geo.index.array;
    const bb = bounds(H.pos);
    const diag = bb.getSize(tmp).length();
    const reach = Math.min(0.12, Math.max(0.012, diag * 0.06));
    const aoDist = Math.min(0.6, Math.max(0.05, diag * 0.3));
    const seed = (ei * 0.6180339) % 1;
    const L = e.mesh;
    for (let tt = 0; tt < L.idx.length; tt += 3) {
      const i0 = L.idx[tt],
        i1 = L.idx[tt + 1],
        i2 = L.idx[tt + 2];
      const x0 = L.uv[i0 * 2] * size,
        y0 = L.uv[i0 * 2 + 1] * size,
        x1 = L.uv[i1 * 2] * size,
        y1 = L.uv[i1 * 2 + 1] * size,
        x2 = L.uv[i2 * 2] * size,
        y2 = L.uv[i2 * 2 + 1] * size;
      const den = (y1 - y2) * (x0 - x2) + (x2 - x1) * (y0 - y2);
      if (Math.abs(den) < 1e-9) continue;
      // Grain along the longer extent of this triangle's chart (approximation: the tangent).
      const gx = Math.max(0, Math.floor(Math.min(x0, x1, x2) - 1)),
        gy = Math.max(0, Math.floor(Math.min(y0, y1, y2) - 1)),
        hx = Math.min(size - 1, Math.ceil(Math.max(x0, x1, x2) + 1)),
        hy = Math.min(size - 1, Math.ceil(Math.max(y0, y1, y2) + 1));
      for (let py = gy; py <= hy; py++)
        for (let px = gx; px <= hx; px++) {
          const cx = px + 0.5,
            cy = py + 0.5;
          let w0 = ((y1 - y2) * (cx - x2) + (x2 - x1) * (cy - y2)) / den;
          let w1 = ((y2 - y0) * (cx - x2) + (x0 - x2) * (cy - y2)) / den;
          let w2 = 1 - w0 - w1;
          // Accept texels whose centre is within ~0.7 px outside the triangle (seam coverage); clamp the weights.
          const eps = -0.7 / Math.max(1, Math.sqrt(Math.abs(den)));
          if (w0 < eps || w1 < eps || w2 < eps) continue;
          const o = py * size + px;
          if (mask[o] === 2) continue;
          w0 = Math.max(0, w0);
          w1 = Math.max(0, w1);
          w2 = Math.max(0, w2);
          const ws = w0 + w1 + w2;
          w0 /= ws;
          w1 /= ws;
          w2 /= ws;
          const inside = w0 > 0 && w1 > 0 && w2 > 0;
          const I3 = (arr, k) => arr[i0 * 3 + k] * w0 + arr[i1 * 3 + k] * w1 + arr[i2 * 3 + k] * w2;
          p.set(I3(L.pos, 0), I3(L.pos, 1), I3(L.pos, 2));
          n.set(I3(L.nor, 0), I3(L.nor, 1), I3(L.nor, 2)).normalize();
          t.set(L.tan[i0 * 4] * w0 + L.tan[i1 * 4] * w1 + L.tan[i2 * 4] * w2, L.tan[i0 * 4 + 1] * w0 + L.tan[i1 * 4 + 1] * w1 + L.tan[i2 * 4 + 1] * w2, L.tan[i0 * 4 + 2] * w0 + L.tan[i1 * 4 + 2] * w1 + L.tan[i2 * 4 + 2] * w2);
          t.addScaledVector(n, -n.dot(t)).normalize();
          bt.crossVectors(n, t).multiplyScalar(L.tan[i0 * 4 + 3]);
          // Find the High surface: from outside along −n, else the closest point.
          ray.origin.copy(p).addScaledVector(n, reach);
          ray.direction.copy(n).negate();
          let face = -1;
          const hit = bvh.raycastFirst(ray, THREE.DoubleSide, 0, reach * 2.2);
          if (hit) {
            q.copy(hit.point);
            face = hit.faceIndex;
          } else {
            const cp = bvh.closestPointToPoint(p, {});
            if (cp) {
              q.copy(cp.point);
              face = cp.faceIndex;
            }
          }
          const cls = L.cls[i0];
          if (face >= 0) {
            const a = hidx[face * 3],
              b = hidx[face * 3 + 1],
              c = hidx[face * 3 + 2];
            va.fromArray(H.pos, a * 3);
            vb.fromArray(H.pos, b * 3);
            vc.fromArray(H.pos, c * 3);
            tri.set(va, vb, vc).getBarycoord(q, bary);
            const B = (arr, k) => arr[a * 3 + k] * bary.x + arr[b * 3 + k] * bary.y + arr[c * 3 + k] * bary.z;
            nh.set(B(H.nor, 0), B(H.nor, 1), B(H.nor, 2)).normalize();
            ch.setRGB(B(H.col, 0), B(H.col, 1), B(H.col, 2));
            if (nh.dot(n) < -0.1) nh.copy(n);
          } else {
            nh.copy(n);
            q.copy(p);
            ch.setRGB(0.5, 0.5, 0.5);
          }
          // Ambient occlusion: cosine-weighted rays against the model and the floor (y = 0).
          let occ = 0;
          const ox = q.x + nh.x * 0.002,
            oy = q.y + nh.y * 0.002,
            oz = q.z + nh.z * 0.002;
          for (let r = 0; r < AO_RAYS; r++) {
            const u1 = (r + hash3(px, py, r) * 0.999) / AO_RAYS,
              u2 = hash3(py, px, r + 17);
            const rr = Math.sqrt(u1),
              th = 2 * Math.PI * u2;
            const lx = rr * Math.cos(th),
              ly = rr * Math.sin(th),
              lz = Math.sqrt(1 - u1);
            // Build a frame around nh.
            const up = Math.abs(nh.y) < 0.99 ? tmp.set(0, 1, 0) : tmp.set(1, 0, 0);
            const ax = new THREE.Vector3().crossVectors(up, nh).normalize();
            const ay = new THREE.Vector3().crossVectors(nh, ax);
            dir.set(0, 0, 0).addScaledVector(ax, lx).addScaledVector(ay, ly).addScaledVector(nh, lz).normalize();
            ray.origin.set(ox, oy, oz);
            ray.direction.copy(dir);
            let d = Infinity;
            if (dir.y < -1e-4 && oy > -0.01) d = oy / -dir.y;
            const h2 = bvh.raycastFirst(ray, THREE.DoubleSide, 0, Math.min(d, aoDist));
            if (h2) d = Math.min(d, h2.distance);
            if (d < aoDist) occ += 1 - (d / aoDist) ** 0.7;
          }
          const ao = 1 - occ / AO_RAYS;
          // Edge wear: where the detailed normal bends away from the simple one (bevels, rims).
          const edge = sstep(0.04, 0.35, 1 - nh.dot(n));
          const g = e.grainX ? t : bt;
          surface(CLASSES[cls], q, g, edge, ao, seed, surf);
          // The photo detail at runtime brings the fine pattern; keep only its broad variation here.
          surf.mul = 1 + (surf.mul - 1) * 0.3;
          surf.h *= 0.3;
          classBase(CLASSES[cls], ch);
          let r = ch.r * surf.mul,
            gg = ch.g * surf.mul,
            bb2 = ch.b * surf.mul;
          if (surf.tint) {
            const k = surf.tint[3];
            r = r * (1 - k) + surf.tint[0] * k;
            gg = gg * (1 - k) + surf.tint[1] * k;
            bb2 = bb2 * (1 - k) + surf.tint[2] * k;
          }
          const dark = 1 - Math.min(0.45, surf.grime * 0.4);
          // Mostly through the ORM map (indirect light); a little in the colour for contact shadow.
          const aoMul = 0.85 + 0.15 * ao;
          color[o * 3] = r * dark * aoMul;
          color[o * 3 + 1] = gg * dark * aoMul;
          color[o * 3 + 2] = bb2 * dark * aoMul * 0.98;
          // Micro relief: finite differences of the height along the tangent frame.
          if (surf.h) {
            const e2 = 0.002;
            const hc = surf.h;
            const sOut = {};
            surface(CLASSES[cls], tmp.copy(q).addScaledVector(t, e2), g, edge, ao, seed, sOut);
            const dhx = (sOut.h - hc) / e2;
            surface(CLASSES[cls], tmp.copy(q).addScaledVector(bt, e2), g, edge, ao, seed, sOut);
            const dhy = (sOut.h - hc) / e2;
            nh.addScaledVector(t, -dhx * 0.8).addScaledVector(bt, -dhy * 0.8).normalize();
          }
          normal[o * 3] = nh.dot(t);
          normal[o * 3 + 1] = nh.dot(bt);
          normal[o * 3 + 2] = Math.max(0.05, nh.dot(n));
          const rough = Math.min(1, surf.rough + surf.grime * 0.15);
          orm[o * 3] = 0.25 + 0.75 * ao;
          orm[o * 3 + 1] = rough;
          orm[o * 3 + 2] = surf.metal;
          mask[o] = inside ? 2 : 1;
          texels++;
        }
    }
    geo.dispose();
  }
  return { color, normal, orm, mask, texels };
}

/** Grow filled texels outward so mipmaps and filtering never pull in the background. */
function dilate(buf, mask, size, passes) {
  const m = Uint8Array.from(mask, (v) => (v ? 1 : 0));
  for (let k = 0; k < passes; k++) {
    const add = [];
    for (let y = 0; y < size; y++)
      for (let x = 0; x < size; x++) {
        const o = y * size + x;
        if (m[o]) continue;
        let n = 0;
        const s = [0, 0, 0, 0, 0, 0, 0, 0, 0];
        for (const [dx, dy] of [[1, 0], [-1, 0], [0, 1], [0, -1]]) {
          const xx = x + dx,
            yy = y + dy;
          if (xx < 0 || yy < 0 || xx >= size || yy >= size) continue;
          const q = yy * size + xx;
          if (!m[q]) continue;
          for (let b = 0; b < 3; b++) for (let c = 0; c < 3; c++) s[b * 3 + c] += buf[b][q * 3 + c];
          n++;
        }
        if (n) add.push([o, s.map((v) => v / n)]);
      }
    for (const [o, s] of add) {
      m[o] = 1;
      for (let b = 0; b < 3; b++) for (let c = 0; c < 3; c++) buf[b][o * 3 + c] = s[b * 3 + c];
    }
  }
  return m;
}

async function writePng(rgbFloat, size, enc) {
  const out = Buffer.alloc(size * size * 3);
  for (let i = 0; i < size * size * 3; i++) out[i] = to8(enc(rgbFloat[i], i % 3));
  return sharp(out, { raw: { width: size, height: size, channels: 3 } }).png().toBuffer();
}

// ================================================================ glTF

const io = new NodeIO().registerExtensions(ALL_EXTENSIONS).registerDependencies({ 'meshopt.encoder': MeshoptEncoder, 'meshopt.decoder': MeshoptDecoder });

/**
 * One primitive per page (every prototype's vertices and triangles contiguous,
 * ranges in the node's extras), quantised and meshopt-compressed. Positions
 * and UVs only: vertices are split per chart and the normals are the chart's
 * smooth area-weighted normals, which the game recomputes exactly the same
 * way; the charts are planar projections, so tangents follow from the UVs.
 */
async function writeGlb(file, entries, size) {
  let nv = 0,
    ni = 0;
  for (const e of entries) {
    nv += e.mesh.pos.length / 3;
    ni += e.mesh.idx.length;
  }
  const pos = new Float32Array(nv * 3),
    nor = new Float32Array(nv * 3),
    uv = new Float32Array(nv * 2),
    idx = new Uint32Array(ni);
  const ranges = {};
  const slot = new Int8Array(nv).fill(-1);
  let vo = 0,
    io2 = 0;
  for (const e of entries) {
    const m = e.mesh;
    const n = m.pos.length / 3;
    // Vertex-cache / fetch order within the prototype (the ranges stay contiguous).
    const local = m.idx.slice();
    const [remap, unique] = MeshoptEncoder.reorderMesh(local, true, true);
    for (let i = 0; i < n; i++) {
      const r = remap[i];
      if (r === 0xffffffff) continue;
      pos.set(m.pos.subarray(i * 3, i * 3 + 3), (vo + r) * 3);
      nor.set(m.nor.subarray(i * 3, i * 3 + 3), (vo + r) * 3);
      uv.set(m.uv.subarray(i * 2, i * 2 + 2), (vo + r) * 2);
      slot[vo + r] = slotOf(CLASSES[m.cls[i]]);
    }
    for (let k = 0; k < local.length; k++) idx[io2 + k] = local[k] + vo;
    ranges[e.id] = [vo, unique, io2, local.length];
    vo += unique;
    io2 += local.length;
  }
  const doc = new Document();
  const buf = doc.createBuffer();
  const acc = (type, arr) => doc.createAccessor().setType(type).setArray(arr).setBuffer(buf);
  const prim = doc
    .createPrimitive()
    .setAttribute('POSITION', acc('VEC3', pos.subarray(0, vo * 3)))
    .setAttribute('TEXCOORD_0', acc('VEC2', uv.subarray(0, vo * 2)))
    .setIndices(acc('SCALAR', vo > 65535 ? idx : new Uint16Array(idx)));
  // Photo-detail slot per vertex, run-length coded: [firstVertex, slot, …].
  const slots = [];
  for (let i = 0; i < vo; i++) if (i === 0 || slot[i] !== slot[i - 1]) slots.push(i, slot[i]);
  const node = doc.createNode('protos').setMesh(doc.createMesh('protos').addPrimitive(prim)).setExtras({ ranges, slots });
  doc.createScene('protos').addChild(node);
  await doc.transform(quantize({ quantizePosition: 12, quantizeTexcoord: Math.round(Math.log2(size)) + 2 }));
  doc.createExtension(EXTMeshoptCompression).setRequired(true).setEncoderOptions({ method: EXTMeshoptCompression.EncoderMethod.FILTER });
  await io.write(file, doc);
  return vo;
}

// ================================================================ main

const rel = (p) => path.relative(OUT, p).split(path.sep).join('/');
const index = loadIndex();
index.baked ??= {};
const t0 = Date.now();

if (!ONLY || ONLY === 'detail') {
  const dir = ensureDir(path.join(OUT, 'baked', 'detail'));
  const files = await writeDetail(dir);
  const bytes = Object.values(files).reduce((n, f) => n + fs.statSync(f).size, 0);
  // Desktop only: Low draws the baked colour without photo detail.
  index.baked.detail = {
    group: 'core',
    files: { hi: Object.fromEntries(Object.entries(files).map(([k, f]) => [k, rel(f)])) },
    bytes: { hi: bytes, lo: 0 },
    sets: DETAIL.map((d) => ({ id: d.id, tile: d.tile })),
  };
  console.log(`detail atlas: ${MB(bytes)} MB`);
}

for (const page of PAGES) {
  if (ONLY && page.id !== ONLY) continue;
  const chosen =
    page.kind === 'items'
      ? hiItems.filter((p) => p.parts.some((q) => !KEEP.has(q.key))).map((p) => ({ ...p, count: itemCount(p.id), lo: loItems.get(p.id), prefix: 'i.' }))
      : (page.kind === 'containers' ? byCount.filter((p) => isContainer(p.id)).slice(0, 100) : byCount.filter((p) => !isContainer(p.id)).slice(page.from, page.to)).map((p) => ({ ...p, lo: loPieces.get(p.id), prefix: '' }));
  const entry = { group: 'core', files: {}, bytes: {}, tris: {}, protos: {}, inst: [] };
  for (const variant of ['hi', 'lo']) {
    const size = (QUICK ? 0.5 : 1) * (variant === 'hi' ? page.size : page.size / 2);
    PADS = PAD[variant];
    const list = [];
    for (const p of chosen) {
      const srcParts = variant === 'hi' ? p.parts : p.lo?.parts;
      if (!srcParts || !srcParts.some((q) => !KEEP.has(q.key))) continue;
      const high = merged(p.parts, p.prefix);
      if (!high.idx.length) continue;
      const lowSrc = merged(srcParts, p.prefix);
      if (!lowSrc.idx.length) continue;
      const low = variant === 'hi' ? lowMesh(high, true) : lowMesh(lowSrc, false);
      if (!low.idx.length) continue;
      const cs = charts(low);
      list.push({ id: p.id, high, low, charts: cs, count: p.count });
    }
    const all = list.flatMap((e) => e.charts);
    const density = packBest(all, size, PADS);
    if (argv.includes('--stats')) {
      const area = all.reduce((a, c) => a + c.w * c.h, 0);
      const worst = [...list].sort((a, b) => b.charts.length - a.charts.length).slice(0, 8).map((e) => `${e.id}:${e.charts.length}`);
      const big = [...all].sort((a, b) => b.w * b.h - a.w * a.h).slice(0, 5).map((c) => `${c.w.toFixed(2)}x${c.h.toFixed(2)}`);
      console.log(`  ${all.length} charts, ${area.toFixed(2)} m², most charts ${worst.join(' ')}, biggest ${big.join(' ')}`);
    }
    for (const e of list) {
      e.mesh = layoutMesh(e.low, e.charts, size);
      // Grain follows the chart's longer side in most furniture; boxes were laid out with U along the principal axis.
      e.grainX = true;
    }
    const t1 = Date.now();
    const baked = bakePage(list, size);
    const filled = dilate([baked.color, baked.normal, baked.orm], baked.mask, size, PADS * 2 + 2);
    // Background: neutral values.
    for (let o = 0; o < size * size; o++)
      if (!filled[o]) {
        baked.color.set([0.4, 0.4, 0.4], o * 3);
        baked.normal.set([0, 0, 1], o * 3);
        baked.orm.set([1, 0.8, 0], o * 3);
      }
    const dir = ensureDir(path.join(OUT, 'baked', page.id, variant));
    const files = { mesh: path.join(dir, 'mesh.glb'), color: path.join(dir, 'color.ktx2'), normal: path.join(dir, 'normal.ktx2'), orm: path.join(dir, 'orm.ktx2') };
    const colorPng = await writePng(baked.color, size, (v) => lin2srgb(Math.max(0, Math.min(1, v))));
    const normalPng = await writePng(baked.normal, size, (v) => v * 0.5 + 0.5);
    const ormPng = await writePng(baked.orm, size, (v) => v);
    if (argv.includes('--png')) {
      // Look-dev previews go to the (ignored) cache, never into the shipped files.
      const prev = ensureDir(path.join(ROOT, 'assets/cache/baked-preview', page.id, variant));
      fs.writeFileSync(path.join(prev, 'color.png'), colorPng);
      fs.writeFileSync(path.join(prev, 'normal.png'), normalPng);
      fs.writeFileSync(path.join(prev, 'orm.png'), ormPng);
    }
    fs.writeFileSync(files.color, (await toKtx2(colorPng, 'color', size)).data);
    // Normal and ORM at half the page size (the encoder's default): the photo detail carries the fine relief.
    fs.writeFileSync(files.normal, (await toKtx2(normalPng, 'normal', size)).data);
    fs.writeFileSync(files.orm, (await toKtx2(ormPng, 'data', size)).data);
    await writeGlb(files.mesh, list, size);
    entry.files[variant] = Object.fromEntries(Object.entries(files).map(([k, p]) => [k, rel(p)]));
    entry.bytes[variant] = Object.values(files).reduce((a, p) => a + fs.statSync(p).size, 0);
    entry.tris[variant] = list.reduce((a, e) => a + e.mesh.idx.length / 3, 0);
    entry.protos[variant] = list.map((e) => e.id);
    console.log(
      `${page.id}/${variant}: ${list.length} models, ${size}² at ${density.toFixed(0)} px/m, ${baked.texels} texels in ${((Date.now() - t1) / 1000).toFixed(1)} s, ${MB(entry.bytes[variant])} MB, ${entry.tris[variant]} tris`,
    );
  }
  const chunks = hiWorld.chunks;
  entry.inst = chosen.filter((p) => p.count / chunks >= INSTANCE_PER_CHUNK).map((p) => p.id);
  index.baked[page.id] = entry;
}

finalizeIndex(index);
saveIndex(index);
for (const [g, b] of Object.entries(index.groups)) console.log(`group ${g.padEnd(12)} hi ${MB(b.hi)} MB  lo ${MB(b.lo)} MB`);
console.log(`baked in ${((Date.now() - t0) / 1000).toFixed(0)} s`);
