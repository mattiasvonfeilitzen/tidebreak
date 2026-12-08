/**
 * Shared materials, all physically based. The city's surfaces (facades,
 * concrete, asphalt, sheet metal, planks, steel) use photographed CC0 PBR
 * sets once they have downloaded (surfaces.ts), sampled by box projection in
 * metres; until then, and without assets, procedural albedo, normal and
 * roughness maps (pbr.ts). Hue comes from vertex colours.
 *
 * Buildings use one facade material per style whose data texture encodes
 * R = wall albedo, G = window glass mask, B = lit-window mask. The glass is
 * interior-mapped: each window shows a room with depth (floor, ceiling, side
 * walls, back wall, sometimes blinds), lit warm at night when the mask says
 * someone is home. Static city geometry also gets the algae stain below the
 * high-water mark and a wet sheen near the water and in storms.
 */
import * as THREE from 'three';
import { Rng } from '../core/Rng';
import { dataTexture, normalFromHeight, pbrSet, TileNoise, type SurfaceKind } from './pbr';
import { bindSurface, setSurfaceDetail, surfaceUniforms, SURF_AO, SURF_COLOR, SURF_NORMAL, SURF_PARS, SURF_PUDDLE, SURF_ROUGH, type SurfaceSpec, type SurfaceUniforms } from './surfaces';

export const sharedUniforms = {
  uNight: { value: 0 },
  uStainTop: { value: 2.6 },
  uTime: { value: 0 },
  /** Rain on everything (0..1). */
  uWet: { value: 0 },
  /** Current water level: surfaces just above it are wet. */
  uWaterY: { value: 0 },
};

/** Low quality: plain dark glass instead of interior-mapped rooms, and no normal maps on the photographed surfaces. */
let cheap = false;
export function setMaterialDetail(high: boolean): void {
  setSurfaceDetail(high);
  if (cheap === !high) return;
  cheap = !high;
  for (const m of facadeMats ?? []) {
    const d = { ...(m.defines ?? {}) };
    if (cheap) d.CHEAP = 1;
    else delete d.CHEAP;
    m.defines = d;
    m.needsUpdate = true;
  }
}

/** Window layout per facade style: bays across 16 m, window size within its cell. */
const STYLE = [
  { bays: 4, winW: 0.62, winTop: 0.2, winBot: 0.72, lit: 0.28 },
  { bays: 6, winW: 0.74, winTop: 0.2, winBot: 0.78, lit: 0.28 },
  { bays: 8, winW: 0.94, winTop: 0.06, winBot: 0.97, lit: 0.12 },
  { bays: 16, winW: 1, winTop: 0.2, winBot: 0.32, lit: 0.05 },
];

function facadeTextures(variant: number): { data: THREE.Texture; normal: THREE.Texture } {
  const W = 256,
    H = 512;
  const st = STYLE[variant]!;
  const rng = new Rng(77 + variant);
  // 8 floors per texture (3 m each → 24 m per V repeat), bays across 16 m.
  // 0 concrete panels, 1 brick, 2 glass curtain wall, 3 corrugated industrial (clerestory strip only).
  const floors = 8,
    bays = st.bays;
  const fh = H / floors,
    bw = W / bays;
  const lit: boolean[] = [];
  for (let i = 0; i < floors * bays; i++) lit.push(rng.chance(st.lit));
  const data = new Uint8Array(W * H * 4);
  const height = new Float32Array(W * H);
  const n1 = new TileNoise(16, `fac${variant}`),
    n2 = new TileNoise(64, `facf${variant}`);
  for (let y = 0; y < H; y++)
    for (let x = 0; x < W; x++) {
      // Data row 0 is v = 0 (bottom); floors are counted from the top of the repeat.
      const ty = H - 1 - y;
      const fy = (ty % fh) / fh,
        fx = (x % bw) / bw;
      const fl = Math.floor(ty / fh),
        bay = Math.floor(x / bw);
      const u = x / W,
        v = y / H;
      const inWin = (variant !== 3 || fl % 4 === 3) && fx > (1 - st.winW) / 2 && fx < 1 - (1 - st.winW) / 2 && fy > st.winTop && fy < st.winBot;
      // Frame: a band just outside the window opening.
      const fw = 0.035;
      const nearWin = (variant !== 3 || fl % 4 === 3) && variant !== 2 && fx > (1 - st.winW) / 2 - fw && fx < 1 - (1 - st.winW) / 2 + fw && fy > st.winTop - fw * 1.5 && fy < st.winBot + fw * 2.5;
      const sill = nearWin && fy > st.winBot && fy < st.winBot + fw * 2.5;
      const band = fy < (variant === 2 ? 0.04 : 0.07); // floor slab
      const noise = n1.get(u, v) * 0.6 + n2.get(u, v) * 0.4;
      let r = 200 + (noise - 0.5) * 50;
      let h = 0.5 + (n2.get(u, v) - 0.5) * 0.06;
      if (variant === 0) {
        // Precast panels: a joint every half bay and at each slab.
        const pj = Math.abs(((fx * 2) % 1) - 0.5) > 0.485;
        if (pj) {
          h -= 0.12;
          r *= 0.8;
        }
      } else if (variant === 1) {
        // Brick: 24 courses per floor, running bond.
        const course = Math.floor(fy * 24);
        const bx = (x / W) * 16 * 4 + (course % 2) * 0.5; // ~25 cm bricks
        const mortar = (fy * 24) % 1 < 0.14 || bx % 1 < 0.06;
        if (mortar) {
          h -= 0.1;
          r *= 0.78;
        } else r *= 0.9 + ((Math.sin(course * 91.7 + Math.floor(bx) * 17.3) * 43758.5) % 1) * 0.15;
      } else if (variant === 3) {
        // Corrugated ribs.
        const rib = Math.sin(x * 1.6);
        h += rib * 0.08;
        r *= 0.82 + 0.18 * Math.abs(rib);
      }
      if (band) {
        r *= 0.78;
        h += 0.12;
      }
      if (nearWin && !inWin) {
        h += sill ? 0.2 : 0.12;
        r *= sill ? 0.95 : 0.85;
      }
      // vertical grime streaks
      r *= 0.9 + 0.1 * Math.sin(x * 0.35 + Math.sin(x * 0.065) * 3);
      if (inWin) h = 0.15;
      const i = (y * W + x) * 4;
      data[i] = Math.max(0, Math.min(255, r));
      data[i + 1] = inWin ? 255 : 0;
      data[i + 2] = inWin && lit[fl * bays + bay] ? 255 : 0;
      // Alpha: 0 on window frames, sills and floor slabs (they keep their relief
      // and turn to cast stone when the photographed wall surface is on).
      data[i + 3] = (nearWin && !inWin) || band ? 0 : 255;
      height[y * W + x] = h;
    }
  const tex = dataTexture(data, W, H, false);
  tex.anisotropy = 8;
  const nm = dataTexture(normalFromHeight(height, W, H, 3), W, H, false);
  return { data: tex, normal: nm };
}

/**
 * Varyings and shared uniforms for the stain/wet effects: world height,
 * optionally world position and normal (`world`), and the object-space
 * position and normal the photographed surfaces are projected with
 * (`surf`: uniforms to bind).
 */
function addWorldY(shader: THREE.WebGLProgramParametersWithUniforms, world = false, surf: SurfaceUniforms | null = null): void {
  const w = world ? '\nvarying vec3 vWorldPos;\nvarying vec3 vWorldN;' : '';
  const sv = surf ? '\nvarying vec3 vSurfP;\nvarying vec3 vSurfN;' : '';
  shader.vertexShader = shader.vertexShader
    .replace('#include <common>', `#include <common>\nvarying float vWorldY;${w}${sv}`)
    .replace(
      '#include <worldpos_vertex>',
      `#include <worldpos_vertex>\nvWorldY = (modelMatrix * vec4(transformed, 1.0)).y;${world ? '\nvWorldPos = (modelMatrix * vec4(transformed, 1.0)).xyz;\nvWorldN = normalize(mat3(modelMatrix) * objectNormal);' : ''}${surf ? '\nvSurfP = transformed;\nvSurfN = objectNormal;' : ''}`,
    );
  shader.fragmentShader = shader.fragmentShader.replace(
    '#include <common>',
    `#include <common>\nvarying float vWorldY;${w}${sv}\nuniform float uNight;\nuniform float uStainTop;\nuniform float uWet;\nuniform float uWaterY;${surf ? SURF_PARS : ''}`,
  );
  if (surf) Object.assign(shader.uniforms, surf);
  shader.uniforms.uNight = sharedUniforms.uNight;
  shader.uniforms.uStainTop = sharedUniforms.uStainTop;
  shader.uniforms.uWet = sharedUniforms.uWet;
  shader.uniforms.uWaterY = sharedUniforms.uWaterY;
}

/** Algae stain below the high-water mark; wetness near the water and in rain. */
const STAIN = /* glsl */ `
  float stain = smoothstep(uStainTop, uStainTop - 1.4, vWorldY);
  float wet = max(uWet * 0.8, smoothstep(uWaterY + 1.6, uWaterY + 0.1, vWorldY));
  wet = max(wet, stain * 0.55);
  diffuseColor.rgb *= mix(vec3(1.0), vec3(0.42, 0.48, 0.34), stain * 0.85);
  diffuseColor.rgb *= 1.0 - wet * 0.28;
`;
const WET_ROUGH = /* glsl */ `
  roughnessFactor = mix(roughnessFactor, 0.16, wet * 0.8);
`;

/** Wall surface per facade style: rendered plaster, brick, concrete spandrels, painted sheet that rusts through. */
const FACADE_SURFACE: SurfaceSpec[] = [{ main: 'plaster' }, { main: 'brick' }, { main: 'concrete' }, { main: 'corrugated', second: { name: 'rust', blend: 'patches' } }];

let facadeMats: THREE.MeshStandardMaterial[] | null = null;
export function facadeMaterials(): THREE.MeshStandardMaterial[] {
  if (facadeMats) return facadeMats;
  facadeMats = [0, 1, 2, 3].map((v) => {
    const st = STYLE[v]!;
    const tx = facadeTextures(v);
    const m = new THREE.MeshStandardMaterial({ map: tx.data, normalMap: tx.normal, normalScale: new THREE.Vector2(1, 1), vertexColors: true, roughness: 0.86, metalness: 0.02 });
    const f = (x: number) => x.toFixed(4);
    m.defines = { BAYS: f(st.bays), WIN_X0: f((1 - st.winW) / 2), WIN_X1: f(1 - (1 - st.winW) / 2), WIN_Y0: f(1 - st.winBot), WIN_Y1: f(1 - st.winTop), ...(cheap ? { CHEAP: 1 } : {}) };
    m.onBeforeCompile = (shader) => {
      // room() goes in first so the varyings that addWorldY adds land above it.
      shader.fragmentShader = shader.fragmentShader
        .replace(
          '#include <common>',
          /* glsl */ `#include <common>
          float fhash(vec2 p) { return fract(sin(dot(p, vec2(41.3, 289.1))) * 43758.5453); }
          // Interior mapping: march into a box room behind the window cell.
          vec3 room(vec2 cellUv, vec2 cid, float lit) {
            vec3 N = normalize(vWorldN);
            if (abs(N.y) > 0.5) return vec3(0.0);
            vec3 T = normalize(cross(vec3(0.0, 1.0, 0.0), N));
            vec3 V = normalize(vWorldPos - cameraPosition);
            vec3 d = vec3(dot(V, T), V.y, -dot(V, N));
            d.z = max(d.z, 0.02);
            float cw = 16.0 / BAYS;
            vec3 size = vec3(cw, 3.0, 4.5 + fhash(cid + 7.0) * 3.0);
            vec3 p = vec3(cellUv.x * cw, cellUv.y * 3.0, 0.0);
            float tx = d.x > 0.0 ? (size.x - p.x) / d.x : -p.x / min(d.x, -1e-4);
            float ty = d.y > 0.0 ? (size.y - p.y) / d.y : -p.y / min(d.y, -1e-4);
            float tz = size.z / d.z;
            float t = min(min(tx, ty), tz);
            vec3 hp = p + d * t;
            float h1 = fhash(cid), h2 = fhash(cid + 3.1);
            vec3 wall = mix(vec3(0.34, 0.31, 0.27), vec3(0.22, 0.27, 0.28), h1);
            vec3 c;
            if (t == tz) {
              c = wall * 0.9;
              // furniture silhouette against the back wall
              float shelf = step(hp.y, 0.9 + h2 * 0.9) * step(abs(hp.x - size.x * (0.3 + h1 * 0.4)), 0.4 + h2 * 0.5);
              c *= 1.0 - shelf * 0.55;
            } else if (t == ty) {
              c = d.y > 0.0 ? wall * 1.15 : vec3(0.16, 0.13, 0.11) * (0.8 + 0.4 * step(0.5, fract(hp.z * 0.8)));
            } else c = wall * 0.75;
            float fall = exp(-t * 0.12);
            vec3 lamp = vec3(1.0, 0.62, 0.32) * lit * (0.25 + uNight * 2.2);
            vec3 day = vec3(0.32, 0.36, 0.38) * (1.0 - uNight) * (1.0 - lit * 0.3);
            vec3 col = c * (day + lamp * (0.6 + 0.4 * (1.0 - hp.y / 3.0))) * fall;
            // ceiling lamp hotspot
            if (t == ty && d.y > 0.0) col += vec3(1.0, 0.7, 0.4) * lit * (0.2 + uNight) * smoothstep(1.2, 0.0, length(hp.xz - vec2(size.x * 0.5, 1.8)));
            // blinds
            float blind = fhash(cid + 11.0);
            if (blind > 0.7 && cellUv.y > 1.0 - (blind - 0.7) * 2.6) {
              float slat = 0.75 + 0.25 * step(0.5, fract(cellUv.y * 40.0));
              col = mix(vec3(0.2, 0.19, 0.17) * (1.0 - uNight) * 0.6, vec3(1.0, 0.68, 0.4) * (0.15 + uNight), lit) * slat;
            }
            return col;
          }`,
        )
        .replace(
          '#include <map_fragment>',
          /* glsl */ `
          vec4 fac = texture2D(map, vMapUv);
          float glass = smoothstep(0.35, 0.65, fac.g);
          float lit = fac.b;
          float frame = 1.0 - fac.a;
          vec3 interior = vec3(0.0);
          #ifndef CHEAP
          if (glass > 0.01) {
            vec2 cell = vec2(vMapUv.x * BAYS, vMapUv.y * 8.0);
            vec2 cid = floor(cell);
            vec2 f = fract(cell);
            vec2 wuv = vec2((f.x - WIN_X0) / (WIN_X1 - WIN_X0), (f.y - WIN_Y0) / (WIN_Y1 - WIN_Y0));
            interior = room(clamp(wuv, 0.0, 1.0), cid, step(0.5, lit));
            // mullion
            interior *= smoothstep(0.012, 0.02, abs(wuv.x - 0.5));
          }
          #endif
        `,
        )
        .replace(
          '#include <color_fragment>',
          /* glsl */ `#include <color_fragment>
          #ifdef WORLD_SURF
            ${SURF_COLOR}
            // Frames, sills and slabs in cast stone; the glass stays dark.
            float sVl = dot(vColor.rgb, vec3(0.2126, 0.7152, 0.0722));
            vec3 frameCol = vec3(0.5, 0.49, 0.46) * (0.7 + 0.5 * sVl) * (0.8 + 0.4 * sMacro);
            diffuseColor.rgb = mix(diffuseColor.rgb, frameCol, frame * 0.85);
            // Rain grime runs down from each sill.
            vec2 gCell = vec2(vMapUv.x * BAYS, vMapUv.y * 8.0);
            vec2 gF = fract(gCell);
            float gX = smoothstep(WIN_X0 - 0.02, WIN_X0 + 0.06, gF.x) * smoothstep(WIN_X1 + 0.02, WIN_X1 - 0.06, gF.x);
            float grime = gX * smoothstep(0.0, WIN_Y0, gF.y) * step(gF.y, WIN_Y0) * (0.5 + 0.5 * texture2D(tMacro, vec2(gCell.x * 3.1, gCell.y * 0.07)).r);
            diffuseColor.rgb *= 1.0 - grime * 0.35 * (1.0 - frame);
            sOrm.r = mix(sOrm.r, 1.0, glass);
            diffuseColor.rgb = mix(diffuseColor.rgb, vec3(0.03, 0.035, 0.04), glass);
          #else
            diffuseColor.rgb *= mix(vec3(0.45 + 0.55 * fac.r / 0.8), vec3(0.03, 0.035, 0.04), glass);
          #endif
          ${STAIN}`,
        )
        .replace('#include <metalnessmap_fragment>', `#include <metalnessmap_fragment>\n${SURF_ROUGH}\nroughnessFactor = mix(roughnessFactor, 0.06, glass);\nmetalnessFactor *= 1.0 - glass;\n${WET_ROUGH}`)
        .replace(
          '#include <normal_fragment_maps>',
          /* glsl */ `
          #ifdef WORLD_SURF
            ${SURF_NORMAL}
            // Frames keep the facade's own relief; glass is flat.
            vec3 facMapN = texture2D(normalMap, vNormalMapUv).xyz * 2.0 - 1.0;
            facMapN.xy *= normalScale;
            vec3 facN = normalize(tbn * facMapN);
            normal = normalize(mix(sNormal, facN, max(frame, glass)));
          #else
            #include <normal_fragment_maps>
          #endif`,
        )
        .replace('#include <aomap_fragment>', `#include <aomap_fragment>\n${SURF_AO}`)
        .replace(
          '#include <emissivemap_fragment>',
          /* glsl */ `
          #ifdef CHEAP
          totalEmissiveRadiance += vec3(1.0, 0.62, 0.32) * lit * (0.08 + uNight * 1.5) * (1.0 - stain);
          totalEmissiveRadiance += vec3(0.05, 0.07, 0.08) * glass * (1.0 - lit);
          #else
          totalEmissiveRadiance += interior * glass * (1.0 - stain * 0.9);
          #endif
        `,
        );
      addWorldY(shader, true, su);
    };
    m.customProgramCacheKey = () => `facade${v}${cheap ? 'c' : ''}`;
    m.name = `facade${v}`;
    const su = surfaceUniforms(FACADE_SURFACE[v]!);
    bindSurface(m, FACADE_SURFACE[v]!, su, true);
    return m;
  });
  return facadeMats;
}

const cache = new Map<string, THREE.Material>();

/** Texture set with its own repeat (textures share the image, so this is cheap). */
function maps(kind: SurfaceKind, repeat = 1): { map: THREE.Texture; normalMap: THREE.Texture; roughnessMap: THREE.Texture } {
  const s = pbrSet(kind);
  if (repeat === 1) return s;
  const r = (t: THREE.Texture) => {
    const c = t.clone();
    c.repeat.set(repeat, repeat);
    return c;
  };
  return { map: r(s.map), normalMap: r(s.normalMap), roughnessMap: r(s.roughnessMap) };
}

/**
 * Cached material; `stain` adds the tide-line algae stain and wetness (static city
 * geometry only – floating and moving things ride the tide, so a world-height stain would be wrong).
 * `surf` puts a photographed surface on it once the set has downloaded (surfaces.ts).
 */
function stained(key: string, make: () => THREE.MeshStandardMaterial, stain = true, surf: SurfaceSpec | null = null): THREE.MeshStandardMaterial {
  const hit = cache.get(key);
  if (hit) return hit as THREE.MeshStandardMaterial;
  const m = make();
  m.name = key;
  if (!stain && !surf) {
    cache.set(key, m);
    return m;
  }
  const su = surf ? surfaceUniforms(surf) : null;
  m.onBeforeCompile = (shader) => {
    addWorldY(shader, false, su);
    shader.fragmentShader = shader.fragmentShader
      .replace('#include <color_fragment>', `#include <color_fragment>\n${su ? SURF_COLOR : ''}\n${stain ? STAIN : ''}`)
      .replace('#include <metalnessmap_fragment>', `#include <metalnessmap_fragment>\n${su ? SURF_ROUGH : ''}\n${stain ? WET_ROUGH : ''}\n${su && stain ? `#define SURF_WET\n${SURF_PUDDLE}` : ''}`);
    if (su)
      shader.fragmentShader = shader.fragmentShader
        .replace('#include <normal_fragment_maps>', `#ifdef WORLD_SURF\n${SURF_NORMAL}\nnormal = sNormal;\n#else\n#include <normal_fragment_maps>\n#endif`)
        .replace('#include <aomap_fragment>', `#include <aomap_fragment>\n${SURF_AO}`);
  };
  m.customProgramCacheKey = () => key;
  if (surf && su) bindSurface(m, surf, su);
  cache.set(key, m);
  return m;
}

const std = (kind: SurfaceKind, o: THREE.MeshStandardMaterialParameters, repeat = 1, normal = 1) => new THREE.MeshStandardMaterial({ ...maps(kind, repeat), normalScale: new THREE.Vector2(normal, normal), vertexColors: true, ...o });

/** Concrete (roofs, streets, piers). */
export const concreteMaterial = () => stained('concrete', () => std('concrete', { roughness: 1 }), true, { main: 'concrete' });
/** Corrugated sheet metal (containers, sheds, roofs): ribs along U. */
export const corrugatedMaterial = () => stained('corrugated', () => std('corrugated', { roughness: 1, metalness: 0.25 }), true, { main: 'corrugated', second: { name: 'rust', blend: 'patches' } });
/** Streets and yards: cracked asphalt, silted over wherever the tide reaches. */
export const groundMaterial = () => stained('ground', () => std('asphalt', { roughness: 1 }, 1, 1), true, { main: 'asphalt', second: { name: 'silt', blend: 'tide' } });
/** Weathered planks (piers, decks, rafts). */
export const woodMaterial = () => stained('wood', () => std('wood', { roughness: 1 }, 1, 1.2), false, { main: 'planks' });
/** Rusty steel plate (beams, railings, hulls). */
export const metalMaterial = () => stained('metal', () => std('metal', { roughness: 1, metalness: 0.25 }), true, { main: 'steel' });
/** Vertex-coloured material for props and models; smooth geometry shades round, boxes stay crisp. */
export const propMaterial = () => stained('prop', () => std('grain', { roughness: 1 }, 1, 0.6), false);
/** Cloth/tarp, double-sided. */
export const clothMaterial = () => stained('cloth', () => std('tarp', { roughness: 1, side: THREE.DoubleSide }), false);

export type ModelSurface = 'skin' | 'cloth' | 'leather' | 'metal' | 'paint' | 'rubber' | 'wood' | 'flesh' | 'chitin' | 'plastic';
/**
 * Materials for characters, creatures, weapons and vehicles. All take their
 * colour from vertex colours; the surface decides roughness, metalness and
 * the detail normal map.
 */
export function modelMaterial(kind: ModelSurface): THREE.MeshStandardMaterial {
  return stained(
    `model-${kind}`,
    () => {
      switch (kind) {
        case 'skin':
          return std('skin', { roughness: 0.62 }, 3, 0.5);
        case 'cloth':
          return std('fabric', { roughness: 1 }, 4, 0.8);
        case 'leather':
          return std('grain', { roughness: 0.7 }, 2, 0.9);
        case 'metal':
          return std('brushed', { roughness: 1, metalness: 0.85 }, 1, 0.6);
        case 'paint':
          return std('metal', { roughness: 0.85, metalness: 0.35 }, 1, 0.7);
        case 'rubber':
          return std('grain', { roughness: 0.95 }, 3, 0.5);
        case 'wood':
          return std('wood', { roughness: 0.9 }, 1, 1);
        case 'flesh':
          return std('skin', { roughness: 0.32 }, 2, 1);
        case 'chitin':
          return std('grain', { roughness: 0.28, metalness: 0.1 }, 2, 1.2);
        case 'plastic':
        default:
          return std('grain', { roughness: 0.5 }, 2, 0.3);
      }
    },
    false,
  );
}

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
export const lodMaterial = () => stained('lod', () => new THREE.MeshStandardMaterial({ vertexColors: true, roughness: 0.95 }));
