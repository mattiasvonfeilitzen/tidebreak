/**
 * Baked prop and item models (D134): once an atlas page of the asset index has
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

/*
 * Photo detail (desktop): the bake's albedo is the procedural material's
 * average colour plus wear and occlusion; the tiling photo the procedural
 * props had (planks, steel plates, fabric …) is laid back on top, box-projected
 * in metres, from a 4 × 2 atlas (one cell per set, slot per vertex). It fades
 * out with distance (its mips average to neutral), where the baked texture alone is enough.
 */
const DET_VERT_HEAD = /* glsl */ `
attribute float detail;
uniform float uDetTile[8];
flat varying float vDetSlot;
varying vec2 vDetUv;
varying vec3 vDetT;
varying vec3 vDetB;
`;
const DET_VERT = /* glsl */ `
{
  vec3 dp = transformed;
  vec3 dn = objectNormal;
  #ifdef USE_INSTANCING
    dp = ( instanceMatrix * vec4( dp, 1.0 ) ).xyz;
    dn = mat3( instanceMatrix ) * dn;
  #endif
  vDetSlot = detail;
  float tile = uDetTile[ int( clamp( detail, 0.0, 7.0 ) + 0.5 ) ];
  vec3 a = abs( dn );
  vec3 T, B;
  vec2 q;
  if ( a.y > a.x && a.y > a.z ) { q = vec2( dp.x, -dp.z ); T = vec3( 1.0, 0.0, 0.0 ); B = vec3( 0.0, 0.0, -1.0 ); }
  else if ( a.x > a.z ) { float s = dn.x < 0.0 ? -1.0 : 1.0; q = vec2( -dp.z * s, dp.y ); T = vec3( 0.0, 0.0, -s ); B = vec3( 0.0, 1.0, 0.0 ); }
  else { float s = dn.z < 0.0 ? -1.0 : 1.0; q = vec2( dp.x * s, dp.y ); T = vec3( s, 0.0, 0.0 ); B = vec3( 0.0, 1.0, 0.0 ); }
  // Texture rows run downwards: v grows against B.
  vDetUv = vec2( q.x, -q.y ) / tile;
  vDetT = normalize( ( modelViewMatrix * vec4( T, 0.0 ) ).xyz );
  vDetB = normalize( ( modelViewMatrix * vec4( -B, 0.0 ) ).xyz );
}
`;
const DET_FRAG_HEAD = /* glsl */ `
uniform sampler2D tDet;
uniform sampler2D tDetN;
uniform vec3 uDetAmt;
flat varying float vDetSlot;
varying vec2 vDetUv;
varying vec3 vDetT;
varying vec3 vDetB;
`;
const DET_COLOR = /* glsl */ `
vec4 bDet = vec4( 0.5 );
vec2 bDetN = vec2( 0.0 );
float bDetFade = 0.0;
{
  const float P = 6.0 / 512.0;
  vec2 k = ( 1.0 - 2.0 * P ) / vec2( 4.0, 2.0 );
  vec2 gx = dFdx( vDetUv ) * k, gy = dFdy( vDetUv ) * k;
  // Footprint in atlas texels. Every cell averages to the same neutral value, so
  // coarse mips that blend neighbouring cells fade the detail out by themselves;
  // the explicit fade only stops the work far away.
  float L = max( length( gx ), length( gy ) ) * 2048.0;
  bDetFade = 1.0 - smoothstep( 64.0, 128.0, L );
  if ( vDetSlot >= 0.0 && bDetFade > 0.0 ) {
    vec2 cell = vec2( mod( vDetSlot, 4.0 ), floor( vDetSlot / 4.0 ) );
    vec2 st = ( cell + P + fract( vDetUv ) * ( 1.0 - 2.0 * P ) ) / vec2( 4.0, 2.0 );
    bDet = textureGrad( tDet, st, gx, gy );
    bDetN = textureGrad( tDetN, st, gx, gy ).xy * 2.0 - 1.0;
    diffuseColor.rgb *= clamp( mix( 1.0, bDet.r * 2.0, uDetAmt.x * bDetFade ), 0.0, 3.0 );
  } else bDetFade = 0.0;
}
`;

function addDetail(m: THREE.MeshStandardMaterial): void {
  const det = assets.bakedDetail();
  if (!det) return;
  const tiles = Array.from({ length: 8 }, (_, i) => det.tiles[i] ?? 1);
  const uniforms = { tDet: { value: det.map }, tDetN: { value: det.normalMap }, uDetTile: { value: tiles }, uDetAmt: { value: new THREE.Vector3(0.9, 0.8, 0.5) } };
  m.onBeforeCompile = (shader) => {
    Object.assign(shader.uniforms, uniforms);
    shader.vertexShader = DET_VERT_HEAD + shader.vertexShader.replace('#include <begin_vertex>', `#include <begin_vertex>\n${DET_VERT}`);
    shader.fragmentShader = (DET_FRAG_HEAD + shader.fragmentShader)
      .replace('#include <color_fragment>', `#include <color_fragment>\n${DET_COLOR}`)
      .replace('#include <roughnessmap_fragment>', '#include <roughnessmap_fragment>\nroughnessFactor = clamp( roughnessFactor * mix( 1.0, bDet.g * 2.0, uDetAmt.z * bDetFade ), 0.04, 1.0 );')
      .replace('#include <normal_fragment_maps>', '#include <normal_fragment_maps>\nnormal = normalize( normal + ( vDetT * bDetN.x + vDetB * bDetN.y ) * uDetAmt.y * bDetFade );');
  };
  m.customProgramCacheKey = () => 'baked-detail';
}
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
    addDetail(m);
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
    C = new Float32Array(vn * 3).fill(1),
    D = new Float32Array(vn).fill(-1);
  // Detail slots: runs of [firstVertex, slot] over the page.
  const sl = page.slots;
  for (let k = 0; k < sl.length; k += 2) {
    const a = Math.max(sl[k]!, v0),
      b = Math.min(k + 2 < sl.length ? sl[k + 2]! : Infinity, v0 + vn);
    for (let i = a; i < b; i++) D[i - v0] = sl[k + 1]!;
  }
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
  g.setAttribute('detail', new THREE.BufferAttribute(D, 1));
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
  // Any group may bring models (baked pages, the weapon part library for ground loot): rebuild.
  assets.onLoaded(() => {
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
