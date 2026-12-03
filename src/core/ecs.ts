/**
 * Minimal ECS. Entities are numbers, components are plain objects stored per
 * type in Maps. Systems are objects with an `update` method that query the
 * world. Deliberately simple: our entity counts are in the hundreds, and the
 * heavy lifting (rendering, instancing) happens in render-side pools.
 */
export type Entity = number;

export interface System {
  readonly name: string;
  update(world: World, dt: number): void;
}

export class World {
  private nextId = 1;
  private stores = new Map<string, Map<Entity, unknown>>();
  private alive = new Set<Entity>();
  private pendingDestroy: Entity[] = [];
  readonly systems: System[] = [];

  create(): Entity {
    const id = this.nextId++;
    this.alive.add(id);
    return id;
  }

  isAlive(e: Entity): boolean {
    return this.alive.has(e);
  }

  /** Destruction is deferred until `flush()` so systems can iterate safely. */
  destroy(e: Entity): void {
    this.pendingDestroy.push(e);
  }

  flush(): void {
    for (const e of this.pendingDestroy) {
      this.alive.delete(e);
      for (const store of this.stores.values()) store.delete(e);
    }
    this.pendingDestroy.length = 0;
  }

  add<T>(e: Entity, type: string, data: T): T {
    let store = this.stores.get(type);
    if (!store) {
      store = new Map();
      this.stores.set(type, store);
    }
    store.set(e, data);
    return data;
  }

  get<T>(e: Entity, type: string): T | undefined {
    return this.stores.get(type)?.get(e) as T | undefined;
  }

  has(e: Entity, type: string): boolean {
    return this.stores.get(type)?.has(e) ?? false;
  }

  remove(e: Entity, type: string): void {
    this.stores.get(type)?.delete(e);
  }

  /** Iterate entities that have every listed component. */
  *query(...types: string[]): Generator<Entity> {
    if (types.length === 0) return;
    const [first, ...rest] = types;
    const base = this.stores.get(first!);
    if (!base) return;
    outer: for (const e of base.keys()) {
      for (const t of rest) if (!this.stores.get(t)?.has(e)) continue outer;
      yield e;
    }
  }

  count(type: string): number {
    return this.stores.get(type)?.size ?? 0;
  }

  addSystem(s: System): void {
    this.systems.push(s);
  }

  update(dt: number): void {
    for (const s of this.systems) s.update(this, dt);
    this.flush();
  }
}
