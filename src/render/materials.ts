/**
 * Shared materials. Buildings use one facade material whose texture encodes
 * R = wall albedo, G = window glass mask, B = lit-window mask, so a single
 * material can show tinted walls, dark glass and warm windows at night, plus
 * an algae/tide stain below the high-water mark. Everything else uses
 * vertex-coloured flat-shaded materials for the low-poly look.
 */
import * as THREE from 'three';
import { Rng } from '../core/Rng';
import { surfaceTexture } from './textures';

export const sharedUniforms = {
  uNight: { value: 0 },
  uStainTop: { value: 2.6 },
  uTime: { value: 0 },
};

function facadeDataTexture(variant: number): THREE.Texture {
  const W = 128,
    H = 256;
  const c = document.createElement('canvas');
  c.width = W;
  c.height = H;
  const g = c.getContext('2d')!;
  const img = g.createImageData(W, H);
  const rng = new Rng(77 + variant);
  // 8 floors per texture (3 m each → 24 m per V repeat), 4 window bays per U repeat (16 m).
  // 0/1 masonry, 2 glass curtain wall, 3 corrugated industrial (high clerestory strip only).
  const floors = 8,
    bays = variant === 0 ? 4 : variant === 1 ? 6 : variant === 2 ? 8 : 16;
  const fh = H / floors,
    bw = W / bays;
  const lit: boolean[] = [];
  for (let i = 0; i < floors * bays; i++) lit.push(rng.chance(variant === 2 ? 0.12 : variant === 3 ? 0.05 : 0.28));
  for (let y = 0; y < H; y++)
    for (let x = 0; x < W; x++) {
      const fy = (y % fh) / fh,
        fx = (x % bw) / bw;
      const fl = Math.floor(y / fh),
        bay = Math.floor(x / bw);
      const winW = variant === 0 ? 0.62 : variant === 1 ? 0.74 : variant === 2 ? 0.94 : 1,
        winTop = variant === 2 ? 0.06 : 0.2,
        winBot = variant === 0 ? 0.72 : variant === 1 ? 0.78 : variant === 2 ? 0.97 : 0.32;
      // Industrial: windows only in a strip on every fourth floor.
      const inWin = (variant !== 3 || fl % 4 === 3) && fx > (1 - winW) / 2 && fx < 1 - (1 - winW) / 2 && fy > winTop && fy < winBot;
      const band = fy < (variant === 2 ? 0.04 : 0.07); // floor slab
      let r = 200 + (rng.next() - 0.5) * 30;
      if (variant === 3) r *= 0.82 + 0.18 * Math.abs(Math.sin(x * 1.6)); // corrugation ribs
      if (band) r *= 0.78;
      // vertical grime streaks
      r *= 0.9 + 0.1 * Math.sin(x * 0.7 + Math.sin(x * 0.13) * 3);
      const i = (y * W + x) * 4;
      img.data[i] = Math.max(0, Math.min(255, r));
      img.data[i + 1] = inWin ? 255 : 0;
      img.data[i + 2] = inWin && lit[fl * bays + bay] ? 255 : 0;
      // mullion
      if (inWin && Math.abs(fx - 0.5) < 0.03) {
        img.data[i + 1] = 0;
        img.data[i + 2] = 0;
        img.data[i] = 120;
      }
      img.data[i + 3] = 255;
    }
  g.putImageData(img, 0, 0);
  const tex = new THREE.CanvasTexture(c);
  tex.wrapS = tex.wrapT = THREE.RepeatWrapping;
  tex.colorSpace = THREE.NoColorSpace;
  tex.magFilter = THREE.NearestFilter;
  tex.anisotropy = 4;
  return tex;
}

function addWorldY(shader: THREE.WebGLProgramParametersWithUniforms): void {
  shader.vertexShader = shader.vertexShader
    .replace('#include <common>', '#include <common>\nvarying float vWorldY;')
    .replace('#include <worldpos_vertex>', '#include <worldpos_vertex>\nvWorldY = (modelMatrix * vec4(transformed, 1.0)).y;');
  shader.fragmentShader = shader.fragmentShader.replace('#include <common>', '#include <common>\nvarying float vWorldY;\nuniform float uNight;\nuniform float uStainTop;');
  shader.uniforms.uNight = sharedUniforms.uNight;
  shader.uniforms.uStainTop = sharedUniforms.uStainTop;
}

const STAIN = /* glsl */ `
  float stain = smoothstep(uStainTop, uStainTop - 1.4, vWorldY);
  diffuseColor.rgb *= mix(vec3(1.0), vec3(0.42, 0.48, 0.34), stain * 0.85);
`;

let facadeMats: THREE.MeshStandardMaterial[] | null = null;
export function facadeMaterials(): THREE.MeshStandardMaterial[] {
  if (facadeMats) return facadeMats;
  facadeMats = [0, 1, 2, 3].map((v) => {
    const m = new THREE.MeshStandardMaterial({ map: facadeDataTexture(v), vertexColors: true, roughness: 0.88, metalness: 0.02 });
    m.onBeforeCompile = (shader) => {
      addWorldY(shader);
      shader.fragmentShader = shader.fragmentShader
        .replace(
          '#include <map_fragment>',
          /* glsl */ `
          vec4 fac = texture2D(map, vMapUv);
          float glass = fac.g;
          float lit = fac.b;
          diffuseColor.rgb *= mix(vec3(0.45 + 0.55 * fac.r / 0.8), vec3(0.06, 0.08, 0.1), glass);
          ${STAIN}
        `,
        )
        .replace(
          '#include <emissivemap_fragment>',
          /* glsl */ `
          totalEmissiveRadiance += vec3(1.0, 0.62, 0.32) * lit * (0.08 + uNight * 1.5) * (1.0 - stain);
          totalEmissiveRadiance += vec3(0.05, 0.07, 0.08) * glass * (1.0 - lit);
        `,
        )
        .replace('#include <roughnessmap_fragment>', '#include <roughnessmap_fragment>\nroughnessFactor = mix(roughnessFactor, 0.25, glass);');
    };
    m.customProgramCacheKey = () => `facade${v}`;
    return m;
  });
  return facadeMats;
}

const cache = new Map<string, THREE.Material>();
/** Cached material; `stain` adds the tide-line algae stain (static city geometry only –
 * floating and moving things ride the tide, so a world-height stain would be wrong). */
function stained(key: string, make: () => THREE.MeshStandardMaterial, stain = true): THREE.MeshStandardMaterial {
  const hit = cache.get(key);
  if (hit) return hit as THREE.MeshStandardMaterial;
  const m = make();
  if (!stain) {
    cache.set(key, m);
    return m;
  }
  m.onBeforeCompile = (shader) => {
    addWorldY(shader);
    shader.fragmentShader = shader.fragmentShader.replace('#include <color_fragment>', `#include <color_fragment>\n${STAIN}`);
  };
  m.customProgramCacheKey = () => key;
  cache.set(key, m);
  return m;
}

/** Concrete-textured, vertex-coloured (roofs, streets, piers). */
export const concreteMaterial = () => stained('concrete', () => new THREE.MeshStandardMaterial({ map: surfaceTexture('concrete'), vertexColors: true, roughness: 0.95 }));
export const woodMaterial = () => stained('wood', () => new THREE.MeshStandardMaterial({ map: surfaceTexture('wood'), vertexColors: true, roughness: 0.9 }), false);
export const metalMaterial = () => stained('metal', () => new THREE.MeshStandardMaterial({ map: surfaceTexture('metal'), vertexColors: true, roughness: 0.6, metalness: 0.15 }));
/** Plain vertex-coloured flat-shaded material for props. */
export const propMaterial = () => stained('prop', () => new THREE.MeshStandardMaterial({ vertexColors: true, roughness: 0.85, flatShading: true }), false);
/** Cloth/tarp, double-sided. */
export const clothMaterial = () => stained('cloth', () => new THREE.MeshStandardMaterial({ map: surfaceTexture('tarp'), vertexColors: true, roughness: 1, side: THREE.DoubleSide }), false);
/** Emissive bulbs/lamps (string lights, signs). */
export function glowMaterial(color: THREE.ColorRepresentation): THREE.MeshBasicMaterial {
  const key = `glow-${new THREE.Color(color).getHexString()}`;
  const hit = cache.get(key);
  if (hit) return hit as THREE.MeshBasicMaterial;
  const m = new THREE.MeshBasicMaterial({ color, toneMapped: false });
  cache.set(key, m);
  return m;
}
/** Simple far-LOD material (no textures). */
export const lodMaterial = () => stained('lod', () => new THREE.MeshStandardMaterial({ vertexColors: true, roughness: 1 }));
