/**
 * Meshes for loose items and set-dressing goods (ChunkCtx.item / decor).
 * Each chunk, floater or interior gets one PickupLayer: the item models of
 * everything not yet taken, as prototype instances (render/instancing.ts) –
 * merged into one mesh per material (one for all baked items), or, for items
 * that repeat a lot, instances of a region-wide InstancedMesh. Taking an item
 * rebuilds the layer (a few hundred small models – well under a millisecond).
 */
import * as THREE from 'three';
import { modelMaterial } from '../render/materials';
import type { PickupSpec } from './ChunkCtx';
import { sourcedProto, type Proto } from '../render/protos';
import { buildBatches, type Instance, type RegionInstances } from '../render/instancing';
import { weaponGroundModel } from '../render/weapons';

/** Item model provider: geometry per surface class in local item space (render/models/items.ts). */
export type ItemPartsFn = (id: string) => ReadonlyMap<string, THREE.BufferGeometry>;
let partsFn: ItemPartsFn | null = null;
export function setItemModels(fn: ItemPartsFn): void {
  partsFn = fn;
}

const mats = new Map<string, THREE.Material>();
/** One shared material per surface class (one draw call per class per layer). */
export function itemMaterial(kind: string): THREE.Material {
  let m = mats.get(kind);
  if (m) return m;
  switch (kind) {
    case 'metal':
      m = modelMaterial('metal');
      break;
    case 'plastic':
    case 'ceramic':
      m = modelMaterial('plastic');
      break;
    case 'paper':
      m = modelMaterial('paint');
      break;
    case 'wood':
      m = modelMaterial('wood');
      break;
    case 'cloth':
      m = modelMaterial('cloth');
      break;
    case 'rubber':
      m = modelMaterial('rubber');
      break;
    case 'glass':
      m = new THREE.MeshStandardMaterial({ vertexColors: true, roughness: 0.08, metalness: 0.1, transparent: true, opacity: 0.62, depthWrite: false });
      break;
    case 'glow':
      m = new THREE.MeshBasicMaterial({ vertexColors: true, toneMapped: false });
      break;
    default:
      m = modelMaterial('plastic');
  }
  m.name = `item-${kind}`;
  mats.set(kind, m);
  return m;
}

/** Item prototype (geometry comes from the item model cache). */
export function itemProto(item: string): Proto {
  return sourcedProto(`item:${item}`, () => (partsFn ? partsFn(item) : EMPTY));
}
const EMPTY: ReadonlyMap<string, THREE.BufferGeometry> = new Map();

export class PickupLayer {
  readonly group = new THREE.Group();
  private meshes: THREE.Mesh[] = [];
  /** Ground weapon models (shared geometry; only the clones are removed). */
  private models: THREE.Object3D[] = [];

  /**
   * @param region  shared instancer for items that repeat (static chunks only;
   *                floaters and interiors batch everything under `parent`)
   * @param owner   key of this layer in the region instancer
   */
  constructor(
    parent: THREE.Object3D,
    readonly specs: PickupSpec[],
    private hidden: (id: string) => boolean,
    private region?: RegionInstances,
    private owner?: string,
  ) {
    this.group.name = 'pickups';
    parent.add(this.group);
    this.rebuild();
  }

  /** Rebuild the merged meshes from the specs that are not hidden. */
  rebuild(): void {
    this.clearMeshes();
    if (!partsFn) return;
    const list: Instance[] = [];
    for (const sp of this.specs) {
      if (!sp.decor && this.hidden(sp.id)) continue;
      // Weapons on the ground use the kitbashed part library once it has loaded.
      const gun = weaponGroundModel(sp.item);
      if (gun) {
        gun.position.set(sp.x, sp.y, sp.z);
        gun.rotation.y = sp.yaw;
        this.group.add(gun);
        this.models.push(gun);
        continue;
      }
      list.push({ proto: itemProto(sp.item), x: sp.x, y: sp.y, z: sp.z, yaw: sp.yaw, tint: 1, id: sp.decor ? undefined : sp.id });
    }
    this.meshes = buildBatches(list, { material: itemMaterial, castShadow: () => false, receiveShadow: true, region: this.region, owner: this.owner });
    for (const m of this.meshes) this.group.add(m);
  }

  private clearMeshes(): void {
    for (const m of this.models) this.group.remove(m);
    this.models = [];
    for (const m of this.meshes) {
      m.geometry.dispose();
      this.group.remove(m);
    }
    this.meshes = [];
  }

  dispose(): void {
    this.clearMeshes();
    if (this.owner) this.region?.remove(this.owner);
    this.group.removeFromParent();
  }
}
