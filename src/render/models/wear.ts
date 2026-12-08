/**
 * Materials for people: clothing, gear and skin.
 *
 * Fabrics, leather, rubber, neoprene and plastic use downloaded CC0 PBR sets
 * (assets/manifest.json, group "core") through `assetMaterial`, with the
 * procedural model materials as the fallback until (or unless) they load.
 * The garment's hue still comes from vertex colours: the photo albedo is
 * used as detail – divided by its own average (the 1×1 mip level), so a
 * brown leather scan can dress a black jacket and a grey canvas a yellow
 * raincoat. UVs are the tone pass's box projection in metres (characters
 * use `WEAR_UV` metres per UV unit); each surface sets its own repeat.
 *
 * Skin stays procedural but gets a soft red wrap term (light bleeding past
 * the terminator) so it reads less like plastic.
 */
import * as THREE from 'three';
import { GeoBuilder } from '../GeoBuilder';
import { modelMaterial, type ModelSurface } from '../materials';
import { assetMaterial } from '../assetMaterials';
import { assets } from '../assets';

/** Character surfaces: the shared model surfaces plus fabrics, glass and hair. */
export type Wear =
  | ModelSurface
  | 'canvas'
  | 'twill'
  | 'denim'
  | 'knit'
  | 'neoprene'
  | 'oilcloth'
  | 'rust'
  | 'hair'
  | 'visor'
  | 'smoked'
  | 'lens';

/** Metres per UV unit of the box projection on character parts (Tone.uv). */
export const WEAR_UV = 0.25;

interface WearDef {
  /** Asset id (manifest material) or null for procedural only. */
  id: string | null;
  base: ModelSurface;
  /** Texture repeats per UV unit (bigger: finer weave). */
  repeat: number;
  roughness?: number;
  normalScale?: number;
  /** 0: the photo only adds light/dark detail; 1: it also keeps its own colour. */
  chroma?: number;
  /** Strength of the photo detail (0 = flat vertex colour, 1 = as scanned). */
  contrast?: number;
  metalness?: number;
}

const DEFS: Partial<Record<Wear, WearDef>> = {
  cloth: { id: 'Fabric045', base: 'cloth', repeat: 1.6, normalScale: 0.8, contrast: 0.6 },
  canvas: { id: 'Fabric045', base: 'cloth', repeat: 1.6, normalScale: 0.9, contrast: 0.65 },
  twill: { id: 'Fabric062', base: 'cloth', repeat: 1.8, normalScale: 0.8, contrast: 0.6 },
  denim: { id: 'denim_fabric_05', base: 'cloth', repeat: 1.4, normalScale: 1, contrast: 1.1 },
  knit: { id: 'Fabric019', base: 'cloth', repeat: 1.6, normalScale: 1.2, contrast: 0.9 },
  oilcloth: { id: 'Fabric045', base: 'plastic', repeat: 1.4, roughness: 0.48, normalScale: 0.35, contrast: 0.35 },
  leather: { id: 'brown_leather', base: 'leather', repeat: 1.2, roughness: 0.85, normalScale: 1, contrast: 1 },
  rubber: { id: 'Rubber004', base: 'rubber', repeat: 1.2, roughness: 0.9, normalScale: 0.5, contrast: 0.5 },
  neoprene: { id: 'scuba_suede', base: 'rubber', repeat: 0.8, roughness: 0.95, normalScale: 0.9, contrast: 0.8 },
  plastic: { id: 'Plastic013B', base: 'plastic', repeat: 0.35, roughness: 0.75, normalScale: 0.6, contrast: 0.7 },
  rust: { id: 'Rust004', base: 'metal', repeat: 0.5, normalScale: 1, contrast: 0.9, chroma: 0.85, metalness: 0.7 },
};

/** Asset ids the clothing materials load (manifest materials, group core). */
export const WEAR_ASSETS: readonly string[] = [...new Set(Object.values(DEFS).flatMap((d) => (d?.id ? [d.id] : [])))];

const cache = new Map<string, THREE.Material>();

/** Use the photo albedo as normalised detail on top of the vertex colour. */
function detailPatch(m: THREE.MeshStandardMaterial, chroma: number, contrast: number, name: string): void {
  m.onBeforeCompile = (shader) => {
    shader.fragmentShader = shader.fragmentShader.replace(
      '#include <map_fragment>',
      /* glsl */ `
      #ifdef USE_MAP
        vec4 sampledDiffuseColor = texture2D( map, vMapUv );
        #ifdef WEAR_DETAIL
          // The last mip level is the texture's average colour.
          vec3 avgC = max( textureLod( map, vec2( 0.5 ), 16.0 ).rgb, vec3( 0.02 ) );
          float avgL = dot( avgC, vec3( 0.2126, 0.7152, 0.0722 ) );
          vec3 lumD = vec3( dot( sampledDiffuseColor.rgb, vec3( 0.2126, 0.7152, 0.0722 ) ) / avgL );
          vec3 detail = mix( lumD, sampledDiffuseColor.rgb / avgL, ${chroma.toFixed(3)} );
          diffuseColor.rgb *= clamp( mix( vec3( 1.0 ), detail, ${contrast.toFixed(3)} ), 0.0, 3.0 );
        #else
          diffuseColor *= sampledDiffuseColor;
        #endif
      #endif
      `,
    );
  };
  // The upgrade swaps the procedural map for a compressed (KTX2) one: compile the detail path then.
  const detailed = () => !!(m.map as THREE.CompressedTexture | null)?.isCompressedTexture;
  m.customProgramCacheKey = () => `${name}${detailed() ? 'D' : 'P'}`;
  const sync = () => {
    const want = detailed();
    if (want === !!m.defines?.WEAR_DETAIL) return;
    m.defines = { ...(m.defines ?? {}) };
    if (want) m.defines.WEAR_DETAIL = 1;
    else delete m.defines.WEAR_DETAIL;
    m.needsUpdate = true;
  };
  sync();
  if (!detailed()) {
    // Registered after assetMaterial's own listener, so the maps are in place when this runs.
    const off = assets.onLoaded(() => {
      sync();
      if (detailed()) off();
    });
  }
}

function skinMaterial(): THREE.MeshStandardMaterial {
  const m = modelMaterial('skin').clone();
  m.name = 'wear-skin';
  m.roughness = 0.66;
  m.onBeforeCompile = (shader) => {
    // Soft wrap lighting with a red tint: a cheap stand-in for light scattering under the skin.
    const chunk = THREE.ShaderChunk.lights_physical_pars_fragment.replace(
      'vec3 irradiance = dotNL * directLight.color;',
      `vec3 irradiance = dotNL * directLight.color;
      float wrapNL = saturate( ( dot( geometryNormal, directLight.direction ) + 0.5 ) / 1.5 );
      reflectedLight.directDiffuse += max( wrapNL - dotNL, 0.0 ) * directLight.color * vec3( 0.62, 0.26, 0.16 ) * BRDF_Lambert( material.diffuseColor );`,
    );
    shader.fragmentShader = shader.fragmentShader.replace('#include <lights_physical_pars_fragment>', chunk);
  };
  m.customProgramCacheKey = () => 'wear-skin';
  return m;
}

/** Glass for visors and goggle lenses: tinted, glossy, partly see-through ('smoked': a dark mirrored helmet visor). */
function glass(kind: 'visor' | 'smoked' | 'lens'): THREE.MeshStandardMaterial {
  const m = new THREE.MeshStandardMaterial({
    vertexColors: true,
    roughness: kind === 'lens' ? 0.1 : 0.05,
    metalness: kind === 'smoked' ? 0.6 : 0.15,
    transparent: true,
    opacity: kind === 'visor' ? 0.4 : kind === 'smoked' ? 0.86 : 0.7,
    depthWrite: false,
    envMapIntensity: 1.6,
  });
  m.name = `wear-${kind}`;
  return m;
}

/**
 * Material for a character surface, or null to use the shared model
 * material. Shared per surface and quality.
 */
export function wearMaterial(surface: string): THREE.Material | null {
  const low = !GeoBuilder.detail;
  const key = `${surface}|${low ? 'lo' : 'hi'}`;
  const hit = cache.get(key);
  if (hit) return hit;
  let m: THREE.Material | null = null;
  if (surface === 'skin') m = skinMaterial();
  else if (surface === 'hair') m = modelMaterial('cloth');
  else if (surface === 'visor' || surface === 'smoked' || surface === 'lens') m = glass(surface);
  else {
    const d = DEFS[surface as Wear];
    if (d?.id) {
      // A private fallback per surface: the registry keys on its uuid, so the detail patch stays ours.
      const fallback = modelMaterial(d.base).clone();
      if (d.roughness !== undefined) fallback.roughness = Math.min(1, d.roughness * 1.1);
      const a = assetMaterial(d.id, {
        fallback,
        vertexColors: true,
        repeat: [d.repeat, d.repeat],
        normalScale: d.normalScale ?? 1,
        roughness: d.roughness ?? 1,
        metalness: d.metalness ?? 0,
        noNormal: low,
      });
      a.name = `wear-${surface}`;
      detailPatch(a, d.chroma ?? 0, d.contrast ?? 1, a.name);
      m = a;
    }
  }
  if (m) cache.set(key, m);
  return m;
}
