/**
 * Materials backed by downloaded PBR sets (render/assets.ts), with a
 * procedural fallback until (or unless) the set arrives.
 *
 *   const m = assetMaterial('Rust004', { fallback: modelMaterial('metal') });
 *
 * Returns a MeshStandardMaterial immediately. When the asset group holding
 * the set finishes loading, the same material object gets the downloaded
 * maps (colour, normal, ORM → aoMap / roughnessMap / metalnessMap), so
 * meshes that already use it upgrade in place – no rebuild needed.
 *
 * ORM layout is glTF's: R = ambient occlusion, G = roughness, B = metalness.
 * aoMap reads the first UV set unless the geometry has `uv1`; three.js uses
 * channel 0 when `aoMap.channel` is 0 (the default here).
 *
 * Shared registry: one material per (id, option key), so many meshes share it.
 */
import * as THREE from 'three';
import { assets, type PbrSet } from './assets';

export interface AssetMaterialOptions {
  /** Used until the set loads (its colour, maps and settings are copied). */
  fallback?: THREE.MeshStandardMaterial;
  /** Multiplies the albedo map (tint / vertex-colour free variation). */
  color?: THREE.ColorRepresentation;
  /** Use mesh vertex colours as a tint on top of the map. */
  vertexColors?: boolean;
  /** Texture repeats (applied by cloning the shared textures' repeat into the material's own copies). */
  repeat?: [number, number];
  normalScale?: number;
  /** Metalness when the set has a metal channel (else 0). */
  metalness?: number;
  /** Multiplier for the roughness channel. */
  roughness?: number;
  side?: THREE.Side;
  /** Low quality: skip the normal map (one less texture fetch per pixel). */
  noNormal?: boolean;
}

const registry = new Map<string, THREE.MeshStandardMaterial>();
const pending = new Map<string, { m: THREE.MeshStandardMaterial; o: AssetMaterialOptions }[]>();
let listening = false;

function key(id: string, o: AssetMaterialOptions): string {
  return `${id}|${o.color ?? ''}|${o.vertexColors ? 1 : 0}|${o.repeat?.join('x') ?? ''}|${o.normalScale ?? ''}|${o.metalness ?? ''}|${o.roughness ?? ''}|${o.side ?? ''}|${o.noNormal ? 1 : 0}|${o.fallback?.uuid ?? ''}`;
}

function withRepeat(t: THREE.Texture, repeat?: [number, number]): THREE.Texture {
  if (!repeat || (repeat[0] === 1 && repeat[1] === 1)) return t;
  const c = t.clone();
  c.repeat.set(repeat[0], repeat[1]);
  c.needsUpdate = true;
  return c;
}

/** Put a loaded set's maps on a material. */
export function applyPbrSet(m: THREE.MeshStandardMaterial, set: PbrSet, o: AssetMaterialOptions = {}): void {
  m.map = withRepeat(set.map, o.repeat);
  m.normalMap = set.normalMap && !o.noNormal ? withRepeat(set.normalMap, o.repeat) : null;
  const orm = withRepeat(set.orm, o.repeat);
  m.aoMap = orm;
  m.aoMapIntensity = 1;
  m.roughnessMap = orm;
  m.metalnessMap = set.metal ? orm : null;
  m.metalness = set.metal ? (o.metalness ?? 1) : 0;
  m.roughness = o.roughness ?? 1;
  if (o.normalScale !== undefined) m.normalScale.setScalar(o.normalScale);
  m.color.set(o.color ?? 0xffffff);
  m.needsUpdate = true;
}

function upgradeLoaded(): void {
  for (const [id, list] of pending) {
    const set = assets.material(id);
    if (!set) continue;
    for (const { m, o } of list) applyPbrSet(m, set, o);
    pending.delete(id);
  }
}

/**
 * Shared material for a downloaded PBR set. Never returns null: before the
 * set is loaded it looks like `fallback` (or plain grey).
 */
export function assetMaterial(id: string, o: AssetMaterialOptions = {}): THREE.MeshStandardMaterial {
  const k = key(id, o);
  let m = registry.get(k);
  if (m) return m;
  m = o.fallback ? o.fallback.clone() : new THREE.MeshStandardMaterial({ color: 0x888888, roughness: 0.85 });
  m.name = `asset:${id}`;
  m.vertexColors = !!o.vertexColors;
  if (o.side !== undefined) m.side = o.side;
  const set = assets.material(id);
  if (set) applyPbrSet(m, set, o);
  else {
    const list = pending.get(id) ?? [];
    list.push({ m, o });
    pending.set(id, list);
    if (!listening) {
      listening = true;
      assets.onLoaded(upgradeLoaded);
    }
  }
  registry.set(k, m);
  return m;
}

/** True once the set is on the GPU side (for callers that want to wait). */
export function assetMaterialReady(id: string): boolean {
  return assets.material(id) !== null;
}
