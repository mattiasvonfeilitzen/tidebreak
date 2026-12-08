/**
 * Baked prop and item models (D121): once an atlas page of the asset index has
 * loaded (scripts/assets/bake.mjs), furniture, container models and loose
 * items whose prototype is on the page are drawn with the page's simplified
 * mesh and its baked colour / normal / ORM textures instead of the procedural
 * geometry. Every prototype of a page shares one material, so a chunk's baked
 * props cost one draw call per page. Glass and glowing parts stay procedural.
 *
 * Without the asset index (tests, offline) nothing registers and the
 * procedural models are drawn as before.
 */
import * as THREE from 'three';
import { assets, type BakedPage } from './assets';
import { addReplacementProvider, notifyReplacementsChanged, type Replacement } from './instancing';
import type { Proto } from './protos';

/** Procedural parts the bake leaves out (transparent or emissive); drawn on top of the baked model. */
export const BAKE_KEEP: ReadonlySet<string> = new Set(['glass', 'glow', 'glowWarm', 'glowRed', 'glowCyan']);

const materials = new Map<string, THREE.MeshStandardMaterial>();
const reps = new Map<string, Replacement | null>();
const geos = new Map<string, THREE.BufferGeometry>();

function pageMaterial(id: string, page: BakedPage): THREE.MeshStandardMaterial {
  let m = materials.get(id);
  if (!m) {
    m = new THREE.MeshStandardMaterial({
      map: page.map,
      normalMap: page.normalMap,
      aoMap: page.orm,
      roughnessMap: page.orm,
      metalnessMap: page.orm,
      roughness: 1,
      metalness: 1,
      vertexColors: true,
    });
    m.name = `baked-${id}`;
    materials.set(id, m);
  }
  return m;
}

/** One prototype's geometry cut out of the page mesh: float positions in prototype space, chart normals, tangents from the UVs. */
function cut(page: BakedPage, range: [number, number, number, number]): THREE.BufferGeometry {
  const [v0, vn, i0, ni] = range;
  const src = page.mesh.geometry;
  const pos = src.getAttribute('position'),
    uv = src.getAttribute('uv');
  const m = page.mesh.matrixWorld;
  const P = new Float32Array(vn * 3),
    U = new Float32Array(vn * 2),
    C = new Float32Array(vn * 3).fill(1);
  const v = new THREE.Vector3();
  for (let i = 0; i < vn; i++) {
    v.fromBufferAttribute(pos, v0 + i).applyMatrix4(m);
    P[i * 3] = v.x;
    P[i * 3 + 1] = v.y;
    P[i * 3 + 2] = v.z;
    U[i * 2] = uv.getX(v0 + i);
    U[i * 2 + 1] = uv.getY(v0 + i);
  }
  const idx = src.index!;
  const I = vn > 65535 ? new Uint32Array(ni) : new Uint16Array(ni);
  for (let k = 0; k < ni; k++) I[k] = idx.getX(i0 + k) - v0;
  const g = new THREE.BufferGeometry();
  g.setAttribute('position', new THREE.BufferAttribute(P, 3));
  g.setAttribute('uv', new THREE.BufferAttribute(U, 2));
  // White: the albedo is in the texture; instance tint multiplies it.
  g.setAttribute('color', new THREE.BufferAttribute(C, 3));
  g.setIndex(new THREE.BufferAttribute(I, 1));
  // Vertices are split per chart, so this gives the chart-smooth normals the bake used.
  g.computeVertexNormals();
  g.computeTangents();
  sanitize(g);
  g.computeBoundingSphere();
  return g;
}

/**
 * Degenerate triangles (zero area, or collapsed in UV) leave zero normals or
 * NaN tangents; one NaN pixel spreads through bloom to the whole screen.
 */
function sanitize(g: THREE.BufferGeometry): void {
  const n = g.getAttribute('normal') as THREE.BufferAttribute,
    t = g.getAttribute('tangent') as THREE.BufferAttribute;
  const N = n.array as Float32Array,
    T = t.array as Float32Array;
  for (let i = 0; i < n.count; i++) {
    let nx = N[i * 3]!,
      ny = N[i * 3 + 1]!,
      nz = N[i * 3 + 2]!;
    const nl = Math.hypot(nx, ny, nz);
    if (!(nl > 1e-6)) {
      nx = 0;
      ny = 1;
      nz = 0;
      N.set([0, 1, 0], i * 3);
    }
    let tx = T[i * 4]!,
      ty = T[i * 4 + 1]!,
      tz = T[i * 4 + 2]!;
    // Re-orthogonalise against the normal; fall back to any perpendicular.
    const d = tx * nx + ty * ny + tz * nz;
    tx -= nx * d;
    ty -= ny * d;
    tz -= nz * d;
    let tl = Math.hypot(tx, ty, tz);
    if (!(tl > 1e-6)) {
      if (Math.abs(ny) < 0.9) [tx, ty, tz] = [nz, 0, -nx];
      else [tx, ty, tz] = [1, 0, 0];
      tl = Math.hypot(tx, ty, tz);
    }
    const w = T[i * 4 + 3]! < 0 ? -1 : 1;
    T.set([tx / tl, ty / tl, tz / tl, w], i * 4);
  }
}

function provider(p: Proto): Replacement | null {
  const hit = reps.get(p.id);
  if (hit !== undefined) return hit;
  let rep: Replacement | null = null;
  for (const [id, page] of assets.bakedLoaded()) {
    const range = page.ranges[p.id];
    if (!range) continue;
    let geometry = geos.get(p.id);
    if (!geometry) geos.set(p.id, (geometry = cut(page, range)));
    rep = { parts: [{ geometry, material: pageMaterial(id, page), key: `baked-${id}` }], keep: BAKE_KEEP, instanced: page.inst.has(p.id) };
    break;
  }
  reps.set(p.id, rep);
  return rep;
}

let installed = false;
/** Register the baked models (idempotent). Chunks rebuild when a page arrives. */
export function installBaked(): void {
  if (installed) return;
  installed = true;
  // `?nobake` draws the procedural models (before/after comparisons).
  if (typeof location !== 'undefined' && location.search.includes('nobake')) return;
  addReplacementProvider(provider);
  assets.onLoaded(() => {
    if (!assets.bakedLoaded().size) return;
    reps.clear();
    notifyReplacementsChanged();
  });
}

/** Number of prototypes currently drawn from baked pages (debug / tests). */
export function bakedCount(): number {
  let n = 0;
  for (const r of reps.values()) if (r) n++;
  return n;
}
