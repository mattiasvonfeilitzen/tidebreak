/**
 * The game's own weapons, kitbashed from scanned parts (see recipes.ts).
 *
 *   weaponViewModel(model, visuals, unique)  first person, or null until the
 *                                            part library has loaded (the
 *                                            procedural VIEWMODELS stay the
 *                                            fallback)
 *   heldWeaponModel(model, unique)           third person, in a character's
 *                                            right-arm frame
 *   weaponGroundModel(itemId)                loot on the ground
 *
 * Third-person and ground models are built once per model (+ unique) and
 * cloned (shared geometry and materials).
 */
import * as THREE from 'three';
import { assets } from '../assets';
import type { V3, ViewModel } from '../models/weapons';
import { ITEM, WEAPON } from '../../data';
import { Bench, type Lod } from './bench';
import { HOLD, RECIPES } from './recipes';

export { RECIPES, HOLD };

export interface BuiltWeapon extends ViewModel {
  /** Library parts used. */
  parts: string[];
  /** Real bounds of every placed part, in the same space as the group. */
  placed: { id: string; box: THREE.Box3 }[];
  /** Mod visuals the recipe handled. */
  handled: Set<string>;
}

/** Build a weapon model. Works without the part library (boxes stand in for parts). */
export function buildWeapon(model: string, visuals: readonly string[], o: { lod: Lod; unique?: string | null; hands?: boolean } = { lod: 'fp' }): BuiltWeapon {
  const recipe = RECIPES[model];
  if (!recipe) throw new Error(`no weapon recipe for ${model}`);
  const b = new Bench(model, new Set(visuals), o);
  let vm: ViewModel;
  try {
    recipe(b);
  } finally {
    vm = b.finish();
  }
  return { ...vm, parts: b.parts, placed: b.placed, handled: b.handled };
}

/** True once the first-person part library is loaded. */
export function weaponPartsReady(): boolean {
  return !!assets.weaponParts('fp');
}

/** First-person viewmodel, or null while the part library is missing. */
export function weaponViewModel(model: string, visuals: readonly string[], unique?: string | null): ViewModel | null {
  if (!weaponPartsReady() || !RECIPES[model]) return null;
  return buildWeapon(model, visuals, { lod: 'fp', unique });
}

const tpCache = new Map<string, THREE.Group>();

function tpTemplate(model: string, unique: string | null): THREE.Group | null {
  if (!assets.weaponParts('tp') || !RECIPES[model]) return null;
  const key = `${model}|${unique ?? ''}`;
  let t = tpCache.get(key);
  if (!t) {
    const vm = buildWeapon(model, [], { lod: 'tp', unique });
    t = new THREE.Group();
    t.add(vm.group);
    t.updateMatrixWorld(true);
    t.userData.muzzle = vm.muzzle.getWorldPosition(new THREE.Vector3());
    tpCache.set(key, t);
  }
  return t;
}

/** Which kitbashed weapon stands in for each kind of characters.ts heldWeapon. */
export const HELD_MODEL: Record<'rifle' | 'shotgun' | 'club', string> = { rifle: 'battle_rifle', shotgun: 'shotgun', club: 'machete' };

/** Arm-local hand point of characters.ts (right arm hangs along −Y, gun top faces +Z). */
const HAND: V3 = [0, -0.575, 0.035];

/**
 * Third-person weapon in a character's right-arm frame (characters.ts
 * heldWeapon): barrel along −Y, top towards +Z, grip in the hand. Null until
 * the library has loaded.
 */
export function heldWeaponModel(model: string, unique: string | null = null): { group: THREE.Group; muzzle: V3 } | null {
  const t = tpTemplate(model, unique);
  if (!t) return null;
  const hold = HOLD[model] ?? { at: [0, 0, 0] };
  const g = new THREE.Group();
  const inner = t.clone();
  // Basis: weapon X → −X, Y → +Z, Z → +Y for guns; melee: +Y (the blade) → −Y.
  const m = new THREE.Matrix4();
  if (hold.melee) m.makeBasis(new THREE.Vector3(1, 0, 0), new THREE.Vector3(0, -1, 0), new THREE.Vector3(0, 0, -1));
  else m.makeBasis(new THREE.Vector3(-1, 0, 0), new THREE.Vector3(0, 0, 1), new THREE.Vector3(0, 1, 0));
  const at = new THREE.Vector3(...hold.at).applyMatrix4(m);
  m.setPosition(HAND[0] - at.x, HAND[1] - at.y, HAND[2] - at.z);
  inner.matrixAutoUpdate = false;
  inner.matrix.copy(m);
  g.add(inner);
  const mz = (t.userData.muzzle as THREE.Vector3).clone().applyMatrix4(m);
  return { group: g, muzzle: [mz.x, mz.y, mz.z] };
}

const groundCache = new Map<string, THREE.Group>();

/**
 * Loot model for a weapon item (ground LOD), lying on its right side with
 * its lowest point at y = 0 and centred on the origin in X/Z, barrel towards
 * −Z. Returns a fresh clone (shared geometry/materials), or null when the
 * item is not a weapon or the library has not loaded.
 */
export function weaponGroundModel(itemId: string): THREE.Group | null {
  const def = WEAPON.get(ITEM.get(itemId)?.weapon ?? '');
  if (!def) return null;
  const unique = def.base ? def.id : null;
  const key = `${def.model}|${unique ?? ''}`;
  let t = groundCache.get(key);
  if (!t) {
    const src = tpTemplate(def.model, unique);
    if (!src) return null;
    t = new THREE.Group();
    const inner = src.clone();
    inner.rotation.z = Math.PI / 2;
    inner.updateMatrixWorld(true);
    const box = new THREE.Box3().setFromObject(inner);
    inner.position.set(-(box.min.x + box.max.x) / 2, -box.min.y, -(box.min.z + box.max.z) / 2);
    t.add(inner);
    groundCache.set(key, t);
  }
  return t.clone();
}

/** Drop cached third-person / ground templates (quality change). */
export function clearWeaponCache(): void {
  tpCache.clear();
  groundCache.clear();
}
