/**
 * Photographed PBR surfaces for the city's architecture (CC0 sets from
 * ambientCG and Poly Haven, see assets/manifest.json): plaster, brick,
 * concrete, corrugated sheet, asphalt, silt, planks and rusty steel.
 *
 * The shared city materials (materials.ts) keep their procedural maps as the
 * fallback. When a surface's set has loaded, `bindSurface` swaps in the
 * downloaded colour / normal / ORM maps and the shader samples them by box
 * projection in object space (metres): the city's UVs are per face and often
 * 0..1 over a whole roof, so they can't carry a real texel density. Chunk
 * meshes are built in world coordinates, so this is world space for the
 * static city and stays glued to rafts and boats that move.
 *
 * Colour: `chroma` decides how much of the photo's own colour survives; the
 * rest comes from the vertex colours (paint on sheet metal and plaster), and
 * the building's shade (vertex value) still varies the photo a little. Two
 * octaves of low-frequency noise break up the tiling. An optional second set
 * blends in by height (silt under the high-water mark on streets) or by
 * noise (rust through paint).
 *
 * Low quality samples colour and ORM only: no normal map, no second set.
 */
import * as THREE from 'three';
import { assets, type PbrSet } from './assets';
import { noiseTexture } from './textures';

export interface SurfaceDef {
  /** Asset id in the manifest. */
  id: string;
  /** Metres per texture repeat (the manifest's `tile` wins when it has one). */
  tile: number;
  /** 0: hue and value from vertex colours, photo as light/dark detail; 1: the photo's own colour. */
  chroma: number;
  /** With chroma: how much the vertex hue still tints the photo (0..1). */
  hue: number;
  /** Typical vertex-colour luminance on this surface; brighter vertices lighten the photo. */
  ref: number;
  /** Roughness channel multiplier. */
  rough: number;
  normal: number;
  /** Use the set's metalness channel. */
  metal?: boolean;
}

const S = (d: SurfaceDef) => d;
export const SURFACES = {
  plaster: S({ id: 'concrete_wall_008', tile: 3.2, chroma: 0.25, hue: 0.8, ref: 0.6, rough: 1, normal: 1 }),
  brick: S({ id: 'Bricks085', tile: 1.75, chroma: 1, hue: 0.25, ref: 0.6, rough: 1, normal: 1.1 }),
  concrete: S({ id: 'Concrete034', tile: 3, chroma: 0.6, hue: 0.5, ref: 0.5, rough: 1, normal: 1 }),
  corrugated: S({ id: 'CorrugatedSteel007A', tile: 2.5, chroma: 0, hue: 1, ref: 0.5, rough: 0.9, normal: 1.4 }),
  rust: S({ id: 'Rust004', tile: 2, chroma: 1, hue: 0, ref: 0.5, rough: 1, normal: 1, metal: true }),
  asphalt: S({ id: 'Asphalt026C', tile: 4, chroma: 1, hue: 0.2, ref: 0.34, rough: 1, normal: 1 }),
  silt: S({ id: 'Ground081', tile: 3, chroma: 0.35, hue: 0.6, ref: 0.3, rough: 0.95, normal: 1.1 }),
  planks: S({ id: 'Planks037A', tile: 1.6, chroma: 0.85, hue: 0.4, ref: 0.45, rough: 1, normal: 1.2 }),
  steel: S({ id: 'MetalPlates013', tile: 2, chroma: 0.7, hue: 0.6, ref: 0.45, rough: 1, normal: 1, metal: true }),
} satisfies Record<string, SurfaceDef>;
export type SurfaceName = keyof typeof SURFACES;

/** How the second set mixes in: under the high-water mark, or in noisy patches. */
export type SurfaceBlend = 'tide' | 'patches';

export interface SurfaceSpec {
  main: SurfaceName;
  second?: { name: SurfaceName; blend: SurfaceBlend };
}

type U = { value: unknown };
export interface SurfaceUniforms {
  tSurfAC: U;
  tSurfAN: U;
  tSurfAO: U;
  /** x: 1 / tile, y: chroma, z: hue, w: ref */
  uSurfA: { value: THREE.Vector4 };
  /** x: roughness, y: normal scale, z: metal (0/1) */
  uSurfA2: { value: THREE.Vector3 };
  tSurfBC: U;
  tSurfBN: U;
  tSurfBO: U;
  uSurfB: { value: THREE.Vector4 };
  uSurfB2: { value: THREE.Vector3 };
  tMacro: U;
}

const vec4Of = (d: SurfaceDef, tile: number) => new THREE.Vector4(1 / tile, d.chroma, d.hue, d.ref);
const vec3Of = (d: SurfaceDef) => new THREE.Vector3(d.rough, d.normal, d.metal ? 1 : 0);

/** GLSL declarations (fragment). Needs the vSurfP / vSurfN varyings. */
export const SURF_PARS = /* glsl */ `
#ifdef WORLD_SURF
  uniform sampler2D tSurfAC, tSurfAO, tMacro;
  uniform vec4 uSurfA;
  uniform vec3 uSurfA2;
  #ifndef SURF_LOW
    uniform sampler2D tSurfAN;
  #endif
  #if defined(SURF_B) && !defined(SURF_LOW)
    uniform sampler2D tSurfBC, tSurfBN, tSurfBO;
    uniform vec4 uSurfB;
    uniform vec3 uSurfB2;
  #elif defined(SURF_B)
    // Low reads only the second set's average colour.
    uniform sampler2D tSurfBC;
    uniform vec4 uSurfB;
  #endif
  // Box projection in object-space metres; the dominant normal axis picks the plane.
  vec2 surfUv(vec3 p, vec3 n) {
    vec3 a = abs(n);
    if (a.y > a.x && a.y > a.z) return vec2(p.x, -p.z);
    if (a.x > a.z) return vec2(-p.z * sign(n.x), p.y);
    return vec2(p.x * sign(n.z), p.y);
  }
  // Photo colour, re-lit by the vertex colour (see surfaces.ts).
  vec3 surfAlbedo(sampler2D tex, vec2 uv, vec4 cfg, vec3 vc) {
    vec3 photo = texture2D(tex, uv).rgb;
    // The last mip level is the texture's average colour.
    vec3 avgC = max(textureLod(tex, vec2(0.5), 16.0).rgb, vec3(0.01));
    float avgL = dot(avgC, vec3(0.2126, 0.7152, 0.0722));
    float vl = max(dot(vc, vec3(0.2126, 0.7152, 0.0722)), 0.01);
    vec3 hue = vc / vl;
    vec3 own = vec3(avgL) * mix(1.0, vl / cfg.w, 0.55) * mix(vec3(1.0), hue, cfg.z);
    vec3 base = mix(vc, own, cfg.y);
    vec3 det = mix(vec3(dot(photo, vec3(0.2126, 0.7152, 0.0722))), photo, cfg.y) / avgL;
    return base * det;
  }
#endif
`;

/**
 * Sample the surface (goes after <color_fragment>): defines sUv, sOrm, sMixB
 * and replaces diffuseColor.rgb. `extra` may adjust sAlb before it is written.
 */
export const SURF_COLOR = /* glsl */ `
#ifdef WORLD_SURF
  vec3 sN0 = normalize(vSurfN);
  vec2 sUv = surfUv(vSurfP, sN0);
  vec2 sUvA = sUv * uSurfA.x;
  vec3 sAlb = surfAlbedo(tSurfAC, sUvA, uSurfA, diffuseColor.rgb);
  #ifndef SURF_LOW
    // Two octaves of large-scale variation hide the repeat.
    float sMacro = texture2D(tMacro, (vSurfP.xz + vSurfP.yy * vec2(0.71, -0.53)) * 0.011).r * 0.6 + texture2D(tMacro, sUv * 0.043 + 0.37).r * 0.4;
    vec3 sOrm = texture2D(tSurfAO, sUvA).rgb;
    sOrm.g *= uSurfA2.x;
    sOrm.b *= uSurfA2.z;
  #else
    // Low (mobile): one noise octave and no ORM fetch – the set's typical
    // roughness and metalness as constants. Two texture reads fewer per pixel.
    float sMacro = texture2D(tMacro, (vSurfP.xz + vSurfP.yy * vec2(0.71, -0.53)) * 0.011).r;
    vec3 sOrm = vec3(1.0, 0.75 * uSurfA2.x, 0.8 * uSurfA2.z);
  #endif
  float sMixB = 0.0;
  #if defined(SURF_B) && !defined(SURF_LOW)
    vec2 sUvB = sUv * uSurfB.x;
    #if SURF_B == 1
      // Drifts of silt and gravel wherever the tide reaches: patchy, thicker the deeper it floods.
      float sDeep = smoothstep(uStainTop - 0.2, uStainTop - 4.0, vWorldY);
      // Below the low-tide line (lake beds) it is all silt.
      float sBed = smoothstep(uStainTop - 5.5, uStainTop - 8.0, vWorldY);
      sMixB = smoothstep(0.62, 0.42, sMacro + texture2D(tMacro, sUv * 0.13).r * 0.3 - sDeep * 0.15 - sBed * 0.7) * step(0.01, sDeep);
    #else
      // Rust eating through paint: patches, heavier low down near the water.
      sMixB = smoothstep(0.52, 0.68, sMacro + texture2D(tMacro, sUv * 0.21).r * 0.25 + smoothstep(uStainTop + 3.0, uStainTop - 1.0, vWorldY) * 0.2 - 0.12);
    #endif
    if (sMixB > 0.001) {
      sAlb = mix(sAlb, surfAlbedo(tSurfBC, sUvB, uSurfB, diffuseColor.rgb), sMixB);
      vec3 ormB = texture2D(tSurfBO, sUvB).rgb;
      ormB.g *= uSurfB2.x;
      ormB.b *= uSurfB2.z;
      sOrm = mix(sOrm, ormB, sMixB);
    }
  #elif defined(SURF_B) && SURF_B == 1
    // Low: no second texture, but ground the tide reaches still takes the
    // silt's average colour (its last mip: one fetch), so flooded and
    // waterline streets read as pale shallows, not dark wet asphalt.
    sMixB = smoothstep(uStainTop - 0.2, uStainTop - 2.5, vWorldY) * 0.85;
    vec3 sSilt = mix(diffuseColor.rgb, textureLod(tSurfBC, vec2(0.5), 16.0).rgb, uSurfB.y);
    sAlb = mix(sAlb, sSilt, sMixB);
  #endif
  sAlb *= 0.8 + 0.4 * sMacro;
  diffuseColor.rgb = sAlb;
#endif
`;

/** Roughness / metalness from the ORM map (after <metalnessmap_fragment>). */
export const SURF_ROUGH = /* glsl */ `
#ifdef WORLD_SURF
  roughnessFactor = clamp(sOrm.g * (0.9 + 0.2 * sMacro), 0.04, 1.0);
  metalnessFactor = max(metalnessFactor * (1.0 - uSurfA2.z), sOrm.b);
#endif
`;

/**
 * Rain puddles on upward-facing surfaces (after the wet-roughness step): the
 * texture's cavities and low spots in the large-scale noise fill first, go
 * dark and mirror-smooth, and lose their normal detail (see SURF_NORMAL).
 */
export const SURF_PUDDLE = /* glsl */ `
#ifdef WORLD_SURF
  float sPuddle = uWet * smoothstep(0.7, 0.95, sN0.y) * smoothstep(0.62, 0.78, sMacro + (1.0 - sOrm.r) * 0.6 + uWet * 0.12);
  roughnessFactor = mix(roughnessFactor, 0.03, sPuddle);
  diffuseColor.rgb *= 1.0 - sPuddle * 0.45;
#endif
`;

/**
 * Normal mapping with the projected UV (replaces <normal_fragment_maps>
 * inside `#ifdef WORLD_SURF`). The tangent frame comes from screen-space
 * derivatives of the projected UV, so any projection plane works.
 */
export const SURF_NORMAL = /* glsl */ `
  #ifndef SURF_LOW
    vec3 sMapN = texture2D(tSurfAN, sUvA).xyz * 2.0 - 1.0;
    sMapN.xy *= uSurfA2.y;
    #if defined(SURF_B)
      if (sMixB > 0.001) {
        vec3 nB = texture2D(tSurfBN, sUvB).xyz * 2.0 - 1.0;
        nB.xy *= uSurfB2.y;
        sMapN = normalize(mix(sMapN, nB, sMixB));
      }
    #endif
    #ifdef SURF_WET
      // Standing water is flat.
      sMapN.xy *= 1.0 - sPuddle;
    #endif
    mat3 sTbn = getTangentFrame(-vViewPosition, normal, sUvA);
    vec3 sNormal = normalize(sTbn * sMapN);
  #else
    vec3 sNormal = normal;
  #endif
`;

/** Ambient occlusion from the ORM map (after <aomap_fragment>). */
export const SURF_AO = /* glsl */ `
#ifdef WORLD_SURF
  reflectedLight.indirectDiffuse *= sOrm.r;
  reflectedLight.indirectSpecular *= mix(1.0, sOrm.r, 0.6);
#endif
`;

export function surfaceUniforms(spec: SurfaceSpec): SurfaceUniforms {
  const a = SURFACES[spec.main];
  const b = spec.second ? SURFACES[spec.second.name] : a;
  return {
    tSurfAC: { value: null },
    tSurfAN: { value: null },
    tSurfAO: { value: null },
    uSurfA: { value: vec4Of(a, a.tile) },
    uSurfA2: { value: vec3Of(a) },
    tSurfBC: { value: null },
    tSurfBN: { value: null },
    tSurfBO: { value: null },
    uSurfB: { value: vec4Of(b, b.tile) },
    uSurfB2: { value: vec3Of(b) },
    tMacro: { value: noiseTexture(256, 23) },
  };
}

/** Every material with a bound surface, for the Low/High switch. */
const bound = new Set<THREE.Material>();
let low = false;

/** Low quality: colour + ORM only (no normal map, no second set). */
export function setSurfaceDetail(high: boolean): void {
  low = !high;
  for (const m of bound) syncDefines(m);
}

function syncDefines(m: THREE.Material): void {
  const d = { ...(m.defines ?? {}) };
  const want = !!m.userData.surfReady;
  const changed = !!d.WORLD_SURF !== want || !!d.SURF_LOW !== low || (d.SURF_B ?? 0) !== (m.userData.surfB ?? 0);
  if (!changed) return;
  if (want) d.WORLD_SURF = 1;
  else delete d.WORLD_SURF;
  if (low) d.SURF_LOW = 1;
  else delete d.SURF_LOW;
  if (m.userData.surfB) d.SURF_B = m.userData.surfB;
  else delete d.SURF_B;
  m.defines = d;
  m.needsUpdate = true;
}

/** Tile from the asset index (metres per repeat) if the manifest gives one. */
function tileOf(name: SurfaceName, set: PbrSet): number {
  return set.tile > 1.001 || set.tile < 0.999 ? set.tile : SURFACES[name].tile;
}

/**
 * Hook a material up to its downloaded surface(s). Until the sets load (or
 * forever, without assets) the material keeps its procedural maps.
 * `keepMaps`: facades keep their own data and normal maps (windows, frames).
 */
export function bindSurface(m: THREE.MeshStandardMaterial, spec: SurfaceSpec, u: SurfaceUniforms, keepMaps = false): void {
  bound.add(m);
  const apply = (): boolean => {
    const a = assets.material(SURFACES[spec.main].id);
    if (!a) return false;
    u.tSurfAC.value = a.map;
    u.tSurfAO.value = a.orm;
    u.tSurfAN.value = a.normalMap;
    u.uSurfA.value.x = 1 / tileOf(spec.main, a);
    if (!a.normalMap) u.uSurfA2.value.y = 0;
    if (!keepMaps) {
      // The projected maps replace the procedural ones; a normal map stays bound
      // so three.js builds the tangent-frame helpers the projection reuses.
      m.map = null;
      m.roughnessMap = null;
      if (a.normalMap) m.normalMap = a.normalMap;
    }
    const b = spec.second ? assets.material(SURFACES[spec.second.name].id) : null;
    if (b && spec.second && b.normalMap) {
      u.tSurfBC.value = b.map;
      u.tSurfBO.value = b.orm;
      u.tSurfBN.value = b.normalMap;
      u.uSurfB.value.x = 1 / tileOf(spec.second.name, b);
      m.userData.surfB = spec.second.blend === 'tide' ? 1 : 2;
    }
    m.userData.surfReady = true;
    syncDefines(m);
    return !spec.second || !!b;
  };
  syncDefines(m);
  if (apply()) return;
  const off = assets.onLoaded(() => {
    if (apply()) off();
  });
}
