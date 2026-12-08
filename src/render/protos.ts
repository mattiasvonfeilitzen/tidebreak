/**
 * Prototype registry for repeated props and items: every distinct model
 * (a furniture piece kind + parameters + cosmetic variant, a container kind +
 * variant, or a loose item id) is built once per detail level, in its own
 * local space, and chunks only store where its instances stand.
 *
 *   const p = proto('c:crate#2');           // look up / create
 *   if (!p.recorded) draw into p.sink(key)  // first use records the geometry
 *   p.parts()                               // Map<material key, BufferGeometry>
 *
 * A prototype may also have a baked replacement (render/baked.ts): a simpler
 * mesh with an atlas material that carries the detail in its textures. The
 * procedural parts stay as the fallback (tests, offline, before the asset
 * group has loaded).
 *
 * Prototype ids never depend on the quality level; the geometry does, so the
 * registry keys by id + detail level.
 */
import * as THREE from 'three';
import { GeoBuilder } from './GeoBuilder';

/** Detail level the procedural geometry is built at (GeoBuilder settings). */
export function detailKey(): string {
  return `${GeoBuilder.detail ? 1 : 0}/${GeoBuilder.segScale}`;
}

export class Proto {
  /** Recording builders (local space), dropped once the parts are built. */
  private builders: Map<string, GeoBuilder> | null = new Map();
  private built: Map<string, THREE.BufferGeometry> | null = null;
  private radius = -1;
  /** True once some piece has drawn (or started drawing) this prototype. */
  recorded = false;

  constructor(
    readonly id: string,
    readonly detail: string,
    private source?: () => ReadonlyMap<string, THREE.BufferGeometry>,
  ) {
    if (source) this.recorded = true;
  }

  /** Local-space builder for a material key while recording. */
  sink(key: string): GeoBuilder {
    if (!this.builders) throw new Error(`prototype ${this.id} is already built`);
    let g = this.builders.get(key);
    if (!g) this.builders.set(key, (g = new GeoBuilder()));
    return g;
  }

  /** Geometry per material key (local space, shared – do not mutate or dispose). */
  parts(): ReadonlyMap<string, THREE.BufferGeometry> {
    if (this.source) return this.source();
    if (!this.built) {
      this.built = new Map();
      for (const [k, b] of this.builders ?? []) if (!b.empty) this.built.set(k, b.build());
      this.builders = null;
    }
    return this.built;
  }

  get empty(): boolean {
    for (const g of this.parts().values()) if (g.getAttribute('position').count) return false;
    return true;
  }

  /** Bounding radius about the local origin (for culling instance groups). */
  get boundRadius(): number {
    if (this.radius < 0) {
      let r = 0;
      const v = new THREE.Vector3();
      for (const g of this.parts().values()) {
        const p = g.getAttribute('position');
        for (let i = 0; i < p.count; i++) r = Math.max(r, v.fromBufferAttribute(p, i).length());
      }
      this.radius = r;
    }
    return this.radius;
  }

  dispose(): void {
    if (this.source) return;
    for (const g of this.built?.values() ?? []) g.dispose();
    this.built = null;
  }
}

const registry = new Map<string, Proto>();

/** The prototype for an id at the current detail level (created empty if new). */
export function proto(id: string): Proto {
  const k = `${detailKey()}|${id}`;
  let p = registry.get(k);
  if (!p) registry.set(k, (p = new Proto(id, detailKey())));
  return p;
}

/** A prototype whose parts come from elsewhere (item models are cached by items.ts). */
export function sourcedProto(id: string, source: () => ReadonlyMap<string, THREE.BufferGeometry>): Proto {
  const k = `${detailKey()}|${id}`;
  let p = registry.get(k);
  if (!p) registry.set(k, (p = new Proto(id, detailKey(), source)));
  return p;
}

/** Every prototype built so far at the current detail level (bake tooling, tests). */
export function protosAtDetail(): Proto[] {
  const d = detailKey();
  return [...registry.values()].filter((p) => p.detail === d);
}

/** Drop all prototypes (quality change, tests). */
export function clearProtos(): void {
  for (const p of registry.values()) p.dispose();
  registry.clear();
}
