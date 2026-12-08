/**
 * Worn materials for the kitbashed weapons.
 *
 * Two kinds of surface share one shader patch:
 *  - scanned parts keep their own photo maps (colour / normal / ORM from the
 *    part library); parts that came without a colour map (the sci-fi source)
 *    get a tinted photo detail instead;
 *  - procedural parts (pipes, clamps, tape, plates, batteries, coils, hands)
 *    use the shared model materials with vertex colours, plus a photo detail
 *    from a downloaded CC0 set (scratched steel, chipped paint, worn wood,
 *    rubber, plastic, leather, canvas).
 *
 * On top of both: rust patches (Rust004) and salt crust
 * (white_rough_plaster) blended in by low-frequency masks. Everything is
 * projected triplanar in the mesh's own space (metres): viewmodels are
 * flattened into weapon space, so the pattern stays glued to the gun.
 * Low quality samples one projection axis instead of three.
 *
 * Materials are cached per base material + options. When a set is missing
 * (Node tests, offline) that layer is simply left out.
 */
import * as THREE from 'three';
import { assets, type PbrSet } from '../assets';
import { modelMaterial, type ModelSurface } from '../materials';

export interface WearSpec {
  /** Tiling set for photo detail (manifest id), or null to keep the material's own maps. */
  detail: string | null;
  /** Detail repeats per metre. */
  scale: number;
  /** 0: the detail only modulates brightness; 1: it brings its own colour too. */
  chroma: number;
  /** Strength of the detail. */
  contrast: number;
  /** How much the detail's roughness channel modulates the surface. */
  rough: number;
  /** Rust coverage (0..1). */
  rust: number;
  /** Salt crust coverage (0..1). */
  salt: number;
}

/** Photo detail and wear per procedural model surface. */
export const SURFACE_WEAR: Partial<Record<ModelSurface, WearSpec>> = {
  metal: { detail: 'Metal038', scale: 3.5, chroma: 0.15, contrast: 0.85, rough: 0.8, rust: 0.3, salt: 0.18 },
  paint: { detail: 'green_metal_rust', scale: 2.6, chroma: 0, contrast: 0.9, rough: 0.6, rust: 0.22, salt: 0.2 },
  wood: { detail: 'rough_wood', scale: 2.2, chroma: 0.55, contrast: 1, rough: 0.6, rust: 0, salt: 0.22 },
  rubber: { detail: 'Rubber004', scale: 5, chroma: 0, contrast: 0.6, rough: 0.5, rust: 0, salt: 0.16 },
  plastic: { detail: 'Plastic013B', scale: 3, chroma: 0, contrast: 0.7, rough: 0.6, rust: 0, salt: 0.18 },
  leather: { detail: 'brown_leather', scale: 6, chroma: 0, contrast: 0.8, rough: 0.6, rust: 0, salt: 0 },
  cloth: { detail: 'Fabric045', scale: 9, chroma: 0, contrast: 0.9, rough: 0.4, rust: 0, salt: 0.08 },
};

/** Wear on top of scanned parts (their own maps carry the detail). */
const SCAN_WEAR: WearSpec = { detail: null, scale: 3, chroma: 0, contrast: 0, rough: 0, rust: 0.2, salt: 0.15 };
/** Scanned parts without a colour map: painted, chipped sheet metal. */
const BARE_WEAR: WearSpec = { detail: 'green_metal_rust', scale: 3, chroma: 0, contrast: 1, rough: 0.7, rust: 0.22, salt: 0.18 };

const RUST = 'Rust004';
const SALT = 'white_rough_plaster';

const HEAD = /* glsl */ `
varying vec3 wPos;
varying vec3 wNrm;
`;

const FRAG_HEAD = /* glsl */ `
${HEAD}
uniform sampler2D wDetail;
uniform sampler2D wDetailOrm;
uniform sampler2D wRust;
uniform sampler2D wSalt;
uniform vec4 wParams;
uniform vec4 wWear;
vec4 wTri( sampler2D t, vec3 p, vec3 b ) {
#ifdef W_LOW
  if ( b.x > b.y && b.x > b.z ) return texture2D( t, p.zy );
  if ( b.y > b.z ) return texture2D( t, p.xz );
  return texture2D( t, p.xy );
#else
  return texture2D( t, p.zy ) * b.x + texture2D( t, p.xz ) * b.y + texture2D( t, p.xy ) * b.z;
#endif
}
// Blurred lookup (mip bias) for soft, low-frequency masks.
float wMask( sampler2D t, vec3 p, vec3 b ) {
  const vec3 L = vec3( 0.2126, 0.7152, 0.0722 );
  float avg = max( dot( textureLod( t, vec2( 0.5 ), 16.0 ).rgb, L ), 0.02 );
  return dot( texture( t, p.zy, 3.5 ).rgb * b.x + texture( t, p.xz, 3.5 ).rgb * b.y + texture( t, p.xy, 3.5 ).rgb * b.z, L ) / avg;
}
`;

const FRAG_COLOR = /* glsl */ `
vec3 wN = normalize( wNrm );
vec3 wB = pow( abs( wN ), vec3( 4.0 ) );
wB /= ( wB.x + wB.y + wB.z );
vec3 wP = wPos * wParams.x;
const vec3 wLum = vec3( 0.2126, 0.7152, 0.0722 );
float wRough = 1.0;
#ifdef W_DETAIL
{
  vec3 dC = wTri( wDetail, wP, wB ).rgb;
  // The last mip level is the set's average colour.
  vec3 avgC = max( textureLod( wDetail, vec2( 0.5 ), 16.0 ).rgb, vec3( 0.02 ) );
  float avgL = dot( avgC, wLum );
  vec3 det = mix( vec3( dot( dC, wLum ) / avgL ), dC / avgL, wParams.y );
  diffuseColor.rgb *= clamp( mix( vec3( 1.0 ), det, wParams.z ), 0.0, 3.0 );
  wRough = wTri( wDetailOrm, wP, wB ).g / max( textureLod( wDetailOrm, vec2( 0.5 ), 16.0 ).g, 0.05 );
}
#endif
float wRustM = 0.0;
float wSaltM = 0.0;
#ifdef W_RUST
{
  // Coarse samples of the rust photo make the patch mask; fine ones the rust itself.
  float n = wMask( wRust, wPos * 3.1 + vec3( 0.37, 0.11, 0.73 ), wB );
  float t = 1.3 - wWear.x * 0.9 - max( -wN.y, 0.0 ) * 0.15;
  wRustM = smoothstep( t, t + 0.12, n ) * step( 0.001, wWear.x ) * 0.85;
  vec3 rc = wTri( wRust, wP * 1.3, wB ).rgb;
  diffuseColor.rgb = mix( diffuseColor.rgb, rc, wRustM );
}
#endif
#ifdef W_SALT
{
  // The crust gathers in patches, more on faces turned down or sideways (dried drips).
  float n = wMask( wRust, wPos * 2.3 + vec3( 0.61, 0.29, 0.17 ), wB );
  float t = 1.38 - wWear.y * 0.7 + wN.y * 0.1;
  float fine = dot( wTri( wSalt, wP * 2.1, wB ).rgb, wLum );
  wSaltM = smoothstep( t, t + 0.16, n ) * step( 0.001, wWear.y ) * clamp( fine * 1.4 - 0.2, 0.0, 1.0 ) * 0.75;
  vec3 sc = wTri( wSalt, wP * 1.7, wB ).rgb * vec3( 0.93, 0.92, 0.87 );
  diffuseColor.rgb = mix( diffuseColor.rgb, sc, wSaltM );
}
#endif
`;

const FRAG_ROUGH = /* glsl */ `
roughnessFactor = clamp( roughnessFactor * mix( 1.0, wRough, wParams.w ), 0.04, 1.0 );
roughnessFactor = mix( roughnessFactor, 0.85, wRustM );
metalnessFactor = mix( metalnessFactor, 0.2, wRustM );
roughnessFactor = mix( roughnessFactor, 1.0, wSaltM );
metalnessFactor *= 1.0 - wSaltM;
`;

const blank = (() => {
  const t = new THREE.DataTexture(new Uint8Array([255, 255, 255, 255]), 1, 1);
  t.needsUpdate = true;
  return t;
})();

const low = () => assets.variant === 'lo';

function patch(m: THREE.MeshStandardMaterial, w: WearSpec, key: string): void {
  const set = (id: string | null): PbrSet | null => (id ? assets.material(id) : null);
  const det = set(w.detail),
    rust = set(RUST),
    salt = set(SALT);
  const defines: Record<string, number> = {};
  if (det) defines.W_DETAIL = 1;
  // The rust photo also drives the salt mask.
  if (rust && w.rust > 0) defines.W_RUST = 1;
  if (rust && salt && w.salt > 0) defines.W_SALT = 1;
  if (low()) defines.W_LOW = 1;
  m.defines = { ...(m.defines ?? {}), ...defines };
  const uniforms = {
    wDetail: { value: det?.map ?? blank },
    wDetailOrm: { value: det?.orm ?? blank },
    wRust: { value: rust?.map ?? blank },
    wSalt: { value: salt?.map ?? blank },
    wParams: { value: new THREE.Vector4(w.scale, w.chroma, w.contrast, det ? w.rough : 0) },
    wWear: { value: new THREE.Vector4(w.rust, w.salt, 0, 0) },
  };
  m.userData.wear = uniforms;
  m.onBeforeCompile = (shader) => {
    Object.assign(shader.uniforms, uniforms);
    shader.vertexShader = HEAD + shader.vertexShader.replace('#include <begin_vertex>', '#include <begin_vertex>\nwPos = position;\nwNrm = objectNormal;');
    shader.fragmentShader = (FRAG_HEAD + shader.fragmentShader)
      .replace('#include <color_fragment>', `#include <color_fragment>\n${FRAG_COLOR}`)
      .replace('#include <metalnessmap_fragment>', `#include <metalnessmap_fragment>\n${FRAG_ROUGH}`);
  };
  const dk = Object.keys(defines).sort().join(',');
  m.customProgramCacheKey = () => `wwear|${key}|${dk}`;
  m.needsUpdate = true;
}

const cache = new Map<string, THREE.MeshStandardMaterial>();

/** Worn version of a procedural model surface (shared). Surfaces without a spec come back unchanged. */
export function wornSurface(s: ModelSurface): THREE.MeshStandardMaterial {
  const w = SURFACE_WEAR[s];
  const base = modelMaterial(s);
  if (!w) return base;
  const key = `s:${s}|${low() ? 'lo' : 'hi'}|${ready()}`;
  let m = cache.get(key);
  if (!m) {
    m = base.clone();
    m.name = `weapon-${s}`;
    patch(m, w, `s:${s}`);
    cache.set(key, m);
  }
  return m;
}

/**
 * Worn version of a part library material (shared per material + tint).
 * `tint` multiplies the colour (paint on parts without a colour map).
 */
export function wornScan(src: THREE.Material, tint?: THREE.ColorRepresentation): THREE.Material {
  const std = src as THREE.MeshStandardMaterial;
  if (!std.isMeshStandardMaterial) return src;
  const key = `p:${std.name}|${tint ?? ''}|${std.uuid}|${low() ? 'lo' : 'hi'}|${ready()}`;
  let m = cache.get(key);
  if (!m) {
    m = std.clone();
    m.name = `weapon-${std.name}`;
    if (tint !== undefined) m.color.set(tint);
    const bare = !std.map && !!std.roughnessMap;
    patch(m, bare ? BARE_WEAR : SCAN_WEAR, bare ? 'bare' : 'scan');
    cache.set(key, m);
  }
  return m;
}

/** Third-person / ground material for a library material: flat factors plus a tint. */
export function flatScan(src: THREE.Material, tint?: THREE.ColorRepresentation): THREE.Material {
  if (tint === undefined) return src;
  const key = `f:${src.uuid}|${tint}`;
  let m = cache.get(key);
  if (!m) {
    m = (src as THREE.MeshStandardMaterial).clone();
    m.color.set(tint);
    cache.set(key, m);
  }
  return m;
}

/** Which overlay sets are loaded (part of the cache key, so materials pick them up once they land). */
function ready(): string {
  return [RUST, SALT, ...Object.values(SURFACE_WEAR).map((w) => w!.detail!)].map((id) => (assets.material(id) ? 1 : 0)).join('');
}
