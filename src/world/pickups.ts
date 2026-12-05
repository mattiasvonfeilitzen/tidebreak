/**
 * Meshes for loose items and set-dressing goods (ChunkCtx.item / decor).
 * Each chunk, floater or interior gets one PickupLayer: the item models of
 * everything not yet taken, merged into one mesh per surface class. Taking an
 * item rebuilds the layer (a few hundred small models – well under a
 * millisecond for the merge).
 */
import * as THREE from 'three';
import { GeoBuilder } from '../render/GeoBuilder';
import { modelMaterial } from '../render/materials';
import type { PickupSpec } from './ChunkCtx';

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

const _m = new THREE.Matrix4();
const _q = new THREE.Quaternion();
const _p = new THREE.Vector3();
const _s = new THREE.Vector3(1, 1, 1);
const UP = new THREE.Vector3(0, 1, 0);

export class PickupLayer {
  readonly group = new THREE.Group();
  private meshes: THREE.Mesh[] = [];

  constructor(
    parent: THREE.Object3D,
    readonly specs: PickupSpec[],
    private hidden: (id: string) => boolean,
  ) {
    this.group.name = 'pickups';
    parent.add(this.group);
    this.rebuild();
  }

  /** Rebuild the merged meshes from the specs that are not hidden. */
  rebuild(): void {
    this.clearMeshes();
    if (!partsFn) return;
    const builders = new Map<string, GeoBuilder>();
    for (const sp of this.specs) {
      if (!sp.decor && this.hidden(sp.id)) continue;
      _q.setFromAxisAngle(UP, sp.yaw);
      _p.set(sp.x, sp.y, sp.z);
      _m.compose(_p, _q, _s);
      for (const [kind, g] of partsFn(sp.item)) {
        let b = builders.get(kind);
        if (!b) builders.set(kind, (b = new GeoBuilder()));
        b.append(g, _m);
      }
    }
    for (const [kind, b] of builders) {
      if (b.empty) continue;
      const mesh = new THREE.Mesh(b.build(), itemMaterial(kind));
      mesh.matrixAutoUpdate = false;
      mesh.receiveShadow = true;
      mesh.renderOrder = kind === 'glass' ? 2 : 0;
      this.group.add(mesh);
      this.meshes.push(mesh);
    }
  }

  private clearMeshes(): void {
    for (const m of this.meshes) {
      m.geometry.dispose();
      this.group.remove(m);
    }
    this.meshes = [];
  }

  dispose(): void {
    this.clearMeshes();
    this.group.removeFromParent();
  }
}
