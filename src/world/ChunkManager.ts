/**
 * Streams the city in 64 m chunks around the camera.
 *
 *  - Near ring (quality-dependent radius): full detail meshes, colliders,
 *    containers, NPCs and lights.
 *  - Far ring (up to draw distance): a merged low-detail LOD mesh per chunk.
 *  - Beyond: fog + a static skyline of future zones.
 *
 * Chunk content is a pure function of the chunk coordinates (see City.ts),
 * so unloading simply discards meshes; reloading regenerates them. At most a
 * couple of chunks are generated per frame to avoid hitches.
 */
import * as THREE from 'three';
import { salvageInChunk, type SalvageSite } from './salvage';
import { ChunkCtx, type ContainerSpec, type FloaterSpec, type LightSpec, type NpcSpawn, type MatKey, type MarkerSpec, type PickupSpec } from './ChunkCtx';
import { PickupLayer } from './pickups';
import { buildBatches, onReplacementsChanged, RegionInstances, type Instance } from '../render/instancing';
import { installBaked } from '../render/baked';
import { installModels } from '../render/phModels';
import { containerModel } from './clutter';
import { blockBuildings, blockBridges, blockExists, groundY, locY, zoneAt, SEED } from './City';
import { buildBuilding, buildBridge, streetProps, kelp } from './buildings';
import { PREFABS as BASE_PREFABS } from './prefabs';
import { ZONE_PREFABS } from './zonePrefabs';

const PREFABS = { ...BASE_PREFABS, ...ZONE_PREFABS };
import { LOCATIONS, BLOCK } from '../data/locations';
import { SKYLINE } from '../data/zones';
import type { CollisionWorld, Collider } from '../game/physics';
import { facadeMaterials, corrugatedMaterial, groundMaterial, concreteMaterial, woodMaterial, metalMaterial, propMaterial, clothMaterial, glowMaterial, lodMaterial } from '../render/materials';
import { GeoBuilder } from '../render/GeoBuilder';
import { Rng, hash2 } from '../core/Rng';
import { waveHeight } from '../render/Water';

export const CHUNK = 64;

export interface WorldHooks {
  addContainer(spec: ContainerSpec, anchor: THREE.Object3D | null): void;
  removeContainer(id: string): void;
  addInteractable(i: ChunkCtx['interactables'][number], anchor: THREE.Object3D | null): void;
  removeInteractable(id: string): void;
  addNpc(n: NpcSpawn, anchor: THREE.Object3D | null): void;
  removeNpc(id: string): void;
  marker(m: MarkerSpec, anchor: THREE.Object3D | null): void;
  /** A loose item that can be picked up (decor is never passed here). */
  addPickup(p: PickupSpec, anchor: THREE.Object3D | null): void;
  removePickup(id: string): void;
  /** Already taken – leave it out of the meshes and interactables. */
  pickupHidden(id: string): boolean;
}

function materialFor(key: MatKey): THREE.Material {
  const [f0, f1, f2, f3] = facadeMaterials();
  switch (key) {
    case 'facade0':
      return f0!;
    case 'facade1':
      return f1!;
    case 'facade2':
      return f2!;
    case 'facade3':
      return f3!;
    case 'concrete':
    case 'trim':
      return concreteMaterial();
    case 'ground':
      return groundMaterial();
    case 'corrugated':
      return corrugatedMaterial();
    case 'wood':
      return woodMaterial();
    case 'metal':
      return metalMaterial();
    case 'cloth':
      return clothMaterial();
    case 'glowWarm':
      return glowMaterial('#ffc070');
    case 'glowRed':
      return glowMaterial('#ff3020');
    case 'glowCyan':
      return glowMaterial('#60f0ff');
    case 'prop':
    default:
      return propMaterial();
  }
}

interface Chunk {
  cx: number;
  cz: number;
  level: 'full' | 'lod';
  group: THREE.Group;
  colliders: Collider[];
  containers: string[];
  interactables: string[];
  npcs: string[];
  lights: THREE.PointLight[];
  lightSpecs: LightSpec[];
  pickups?: PickupLayer;
  pickupIds?: string[];
  /** Furniture and clutter meshes (ChunkCtx.pb and prototype pieces), drawn only within `propRange`. */
  props?: THREE.Group;
  /** What the props are built from (kept to rebuild them when baked or downloaded models arrive). */
  propSrc?: { pieces: Instance[]; extra: [string, THREE.BufferGeometry][] };
  /** Owner key in the region instancer (static chunks only). */
  key?: string;
}

/** A floating object (raft, dock, debris pallet) that rides the tide and waves. */
export class Floater {
  readonly group = new THREE.Group();
  readonly colliders: { local: { minX: number; minY: number; minZ: number; maxX: number; maxY: number; maxZ: number }; c: Collider }[] = [];
  y = 0;
  lastDy = 0;
  constructor(readonly spec: FloaterSpec) {}

  update(level: number, t: number): void {
    const s = this.spec;
    const wave = waveHeight(s.x, s.z, t, 1) * 0.55;
    const ny = level + wave + s.yOffset;
    this.lastDy = ny - this.y;
    this.y = ny;
    this.group.position.set(s.x, ny, s.z);
    // gentle visual roll
    this.group.rotation.set(Math.sin(t * 0.7 + s.x) * 0.02, s.yaw, Math.cos(t * 0.6 + s.z) * 0.02);
    for (const { local: l, c } of this.colliders) {
      c.minX = s.x + l.minX;
      c.maxX = s.x + l.maxX;
      c.minZ = s.z + l.minZ;
      c.maxZ = s.z + l.maxZ;
      c.minY = ny + l.minY;
      c.maxY = ny + l.maxY;
    }
  }

  owns(c: Collider | null): boolean {
    return !!c && this.colliders.some((x) => x.c === c);
  }
}

export class ChunkManager {
  readonly root = new THREE.Group();
  /** Everything of the outside world (hidden while the player is in an interior). */
  readonly outside = new THREE.Group();
  private chunks = new Map<string, Chunk>();
  private interior: Chunk | null = null;
  readonly floaters = new Map<string, Floater>();
  private queue: { cx: number; cz: number; level: 'full' | 'lod' }[] = [];
  private activeLights: THREE.PointLight[] = [];
  /** Which layer draws each live pickup (to rebuild it when the item is taken). */
  private pickupLayers = new Map<string, PickupLayer>();
  fullRadius = 3;
  lodRadius = 7;
  /** Furniture and clutter are drawn (and cast shadows) only this close to the camera (m). */
  propRange = 80;
  /** Loose items are drawn only this close to the camera (m). */
  pickupRange = 44;
  /** Milliseconds a frame may spend building chunks (beyond the first one). */
  frameMs = 6;
  /** Generated chunk count since start (debug overlay). */
  generated = 0;
  /** Region-wide InstancedMeshes for props and items that repeat (render/instancing.ts). */
  readonly region: RegionInstances;
  /** Chunks whose prop batches must be rebuilt (replacement models arrived). */
  private propsDirty = new Set<Chunk>();
  private offReplacements: () => void;

  constructor(
    private world: CollisionWorld,
    private hooks: WorldHooks,
    private castShadows: boolean,
  ) {
    this.root.name = 'world';
    this.root.add(this.outside);
    this.outside.add(this.buildSkyline());
    installModels();
    installBaked();
    this.region = new RegionInstances(castShadows, (id) => hooks.pickupHidden(id));
    this.outside.add(this.region.group);
    this.offReplacements = onReplacementsChanged(() => {
      for (const ch of this.chunks.values()) if (ch.propSrc) this.propsDirty.add(ch);
      if (this.interior?.propSrc) this.propsDirty.add(this.interior);
      for (const ch of this.chunks.values()) ch.pickups?.rebuild();
      this.interior?.pickups?.rebuild();
      this.region.invalidate();
    });
  }

  setRadii(full: number, drawDistance: number): void {
    this.fullRadius = full;
    this.lodRadius = Math.max(full + 1, Math.ceil(drawDistance / CHUNK));
    // Low 56 / 32 m, Medium 80 / 44 m, High 104 / 56 m.
    this.propRange = 8 + full * 24;
    this.pickupRange = 8 + full * 12;
  }

  /** Show props and loose items only in chunks near the camera. */
  private cullDetail(x: number, z: number): void {
    for (const ch of this.chunks.values()) {
      if (ch.level !== 'full') continue;
      const x0 = ch.cx * CHUNK,
        z0 = ch.cz * CHUNK;
      const dx = Math.max(x0 - x, 0, x - (x0 + CHUNK)),
        dz = Math.max(z0 - z, 0, z - (z0 + CHUNK));
      const d = Math.hypot(dx, dz);
      if (ch.props) ch.props.visible = d < this.propRange;
      if (ch.pickups) ch.pickups.group.visible = d < this.pickupRange;
      if (ch.key) {
        this.region.show(`p:${ch.key}`, d < this.propRange);
        this.region.show(`i:${ch.key}`, d < this.pickupRange);
      }
    }
    this.region.update();
  }

  /** Rebuild a couple of chunks' prop batches per frame after new models arrived. */
  private rebuildDirtyProps(): void {
    let n = 0;
    for (const ch of this.propsDirty) {
      this.propsDirty.delete(ch);
      if (ch.propSrc) this.buildProps(ch);
      if (++n >= 2) break;
    }
  }

  /** (Re)build a chunk's prop meshes from its prototype pieces and unsigned clutter. */
  private buildProps(chunk: Chunk): void {
    const src = chunk.propSrc!;
    if (chunk.props) {
      for (const m of [...chunk.props.children]) {
        (m as THREE.Mesh).geometry?.dispose();
        chunk.props.remove(m);
      }
    }
    const meshes = buildBatches(src.pieces, {
      material: (k) => materialFor(k as MatKey),
      castShadow: (k) => this.castShadows && !k.startsWith('glow'),
      receiveShadow: this.castShadows,
      extra: src.extra,
      region: chunk.key ? this.region : undefined,
      owner: chunk.key ? `p:${chunk.key}` : undefined,
    });
    if (!meshes.length) return;
    if (!chunk.props) {
      chunk.props = new THREE.Group();
      chunk.props.name = 'props';
      chunk.group.add(chunk.props);
    }
    for (const m of meshes) {
      if (m.name.startsWith('batch glow')) m.receiveShadow = false;
      chunk.props.add(m);
    }
  }

  /** Synchronously load everything around a point (used behind the loading screen). */
  preload(x: number, z: number): void {
    this.update(x, z, Infinity);
  }

  get indoors(): boolean {
    return this.interior !== null;
  }

  /** Show an interior scene (built by world/interior.ts) and hide the outside. */
  enterInterior(ctx: ChunkCtx): void {
    this.exitInterior();
    for (const c of ctx.containers) containerModel(ctx, c);
    const chunk: Chunk = { cx: 0, cz: 0, level: 'full', group: new THREE.Group(), colliders: [], containers: [], interactables: [], npcs: [], lights: [], lightSpecs: [] };
    chunk.group.name = 'interior';
    this.realize(ctx, chunk);
    this.root.add(chunk.group);
    this.interior = chunk;
    this.outside.visible = false;
  }

  exitInterior(): void {
    if (!this.interior) return;
    this.root.remove(this.interior.group);
    this.disposeChunk(this.interior);
    this.interior = null;
    this.outside.visible = true;
  }

  /** Call every frame with the camera position. */
  update(x: number, z: number, budget = 2): void {
    if (this.interior) {
      this.updateLights(x, z);
      return;
    }
    const ccx = Math.floor(x / CHUNK),
      ccz = Math.floor(z / CHUNK);
    const want = new Map<string, 'full' | 'lod'>();
    const R = this.lodRadius;
    for (let dz = -R; dz <= R; dz++)
      for (let dx = -R; dx <= R; dx++) {
        const d = Math.hypot(dx, dz);
        if (d > R + 0.5) continue;
        want.set(`${ccx + dx},${ccz + dz}`, d <= this.fullRadius + 0.5 ? 'full' : 'lod');
      }
    // unload / downgrade
    for (const [k, ch] of this.chunks) {
      const w = want.get(k);
      if (!w || w !== ch.level) this.unload(k);
    }
    // queue missing, nearest first
    this.queue = [];
    for (const [k, level] of want) {
      if (this.chunks.has(k)) continue;
      const [cx, cz] = k.split(',').map(Number) as [number, number];
      this.queue.push({ cx, cz, level });
    }
    const pri = (q: { cx: number; cz: number; level: string }) => Math.hypot(q.cx - ccx, q.cz - ccz) + (q.level === 'full' ? 0 : 100);
    this.queue.sort((a, b) => pri(a) - pri(b));
    // Stream nearest first: at least one chunk a frame, then more while the
    // frame's time budget lasts (a far LOD chunk costs about as much to build
    // as a near one, so counting them cheaper caused hitches on the move).
    const t0 = performance.now();
    let n = 0;
    while (this.queue.length && n < budget) {
      const q = this.queue.shift()!;
      this.load(q.cx, q.cz, q.level);
      n += q.level === 'full' ? 1 : 0.34;
      if (performance.now() - t0 > this.frameMs) break;
    }
    this.rebuildDirtyProps();
    this.cullDetail(x, z);
    this.updateLights(x, z);
  }

  /** Redraw the layer holding a pickup (after it was taken). */
  refreshPickup(id: string): void {
    this.pickupLayers.get(id)?.rebuild();
    this.region.invalidate();
  }

  /** Item meshes for a context: one merged layer under `parent`, plus interactables for takeable items. */
  private realizePickups(specs: PickupSpec[], parent: THREE.Object3D, anchored: boolean, key?: string): { layer?: PickupLayer; ids: string[] } {
    if (!specs.length) return { ids: [] };
    const layer = new PickupLayer(parent, specs, (id) => this.hooks.pickupHidden(id), key ? this.region : undefined, key ? `i:${key}` : undefined);
    const ids: string[] = [];
    for (const sp of specs) {
      if (sp.decor || this.hooks.pickupHidden(sp.id)) continue;
      let anchor: THREE.Object3D | null = null;
      if (anchored) {
        anchor = new THREE.Object3D();
        anchor.position.set(sp.x, sp.y, sp.z);
        parent.add(anchor);
      }
      this.hooks.addPickup(sp, anchor);
      this.pickupLayers.set(sp.id, layer);
      ids.push(sp.id);
    }
    return { layer, ids };
  }

  get pending(): number {
    return this.queue.length;
  }

  private generate(cx: number, cz: number): ChunkCtx {
    const ctx = new ChunkCtx();
    const x0 = cx * CHUNK,
      z0 = cz * CHUNK;
    // Blocks whose centre lies in this chunk
    const i0 = Math.floor(x0 / BLOCK) - 1,
      i1 = Math.floor((x0 + CHUNK) / BLOCK) + 1;
    const j0 = Math.floor(z0 / BLOCK) - 1,
      j1 = Math.floor((z0 + CHUNK) / BLOCK) + 1;
    for (let i = i0; i <= i1; i++)
      for (let j = j0; j <= j1; j++) {
        const bcx = i * BLOCK + BLOCK / 2,
          bcz = j * BLOCK + BLOCK / 2;
        if (bcx < x0 || bcx >= x0 + CHUNK || bcz < z0 || bcz >= z0 + CHUNK) continue;
        if (!blockExists(i, j)) continue;
        for (const b of blockBuildings(i, j)) buildBuilding(ctx, b);
        for (const br of blockBridges(i, j)) buildBridge(ctx, br);
        const zk = zoneAt(bcx, bcz)?.style.kind ?? 'mixed';
        if (zk === 'mixed' || zk === 'ruins' || zk === 'industrial') streetProps(ctx, i, j, i * BLOCK, j * BLOCK, groundY(bcx, bcz));
        else if (zk === 'suburb') {
          const kr = new Rng(i * 7919 + j * 104729);
          for (let k = 0; k < 6; k++) kelp(ctx, i * BLOCK + kr.range(0, BLOCK), j * BLOCK + kr.range(0, BLOCK), groundY(bcx, bcz), kr);
        }
      }
    // Hand-placed locations
    for (const loc of LOCATIONS) {
      const [lx, , lz] = loc.pos;
      const inside = lx >= x0 && lx < x0 + CHUNK && lz >= z0 && lz < z0 + CHUNK;
      const span = loc.span ?? 0;
      if (!inside && !(span > 0 && lx + span >= x0 && lx - span < x0 + CHUNK && lz + span >= z0 && lz - span < z0 + CHUNK)) continue;
      if (loc.prefab && span > 0) {
        // Large prefab: generate clipped to this chunk; keep only the extras that fall inside.
        const n0 = { i: ctx.interactables.length, m: ctx.markers.length, l: ctx.lights.length, f: ctx.floaters.length, n: ctx.npcs.length, c: ctx.containers.length };
        ctx.clip = { x0, z0, x1: x0 + CHUNK, z1: z0 + CHUNK };
        PREFABS[loc.prefab]?.(ctx, loc);
        ctx.clip = null;
        const keep = <T extends { x: number; z: number }>(arr: T[], from: number) => {
          const extra = arr.splice(from).filter((e) => e.x >= x0 && e.x < x0 + CHUNK && e.z >= z0 && e.z < z0 + CHUNK);
          arr.push(...extra);
        };
        keep(ctx.interactables, n0.i);
        keep(ctx.markers, n0.m);
        keep(ctx.lights, n0.l);
        keep(ctx.floaters, n0.f);
        keep(ctx.npcs, n0.n);
        keep(ctx.containers, n0.c);
      } else if (loc.prefab && inside) PREFABS[loc.prefab]?.(ctx, loc);
      if (!inside) continue;
      const ly = locY(loc);
      loc.containers?.forEach((c, n) =>
        ctx.containers.push({ id: `${loc.id}:c${n}`, loot: c.loot, x: lx + c.offset[0], y: ly + c.offset[1], z: lz + c.offset[2], yaw: 0, kind: c.kind ?? 'crate', locked: c.locked, requiresTide: c.requiresTide, terminal: c.terminal }),
      );
      for (const tm of loc.terminals ?? []) {
        const tx = lx + tm.offset[0],
          ty = ly + tm.offset[1],
          tz = lz + tm.offset[2];
        terminalMesh(ctx, tx, ty, tz, tm.yaw ?? 0);
        ctx.interactables.push({ id: `term:${tm.id}`, kind: 'terminal', x: tx, y: ty + 1.2, z: tz, data: tm.id });
      }
    }
    const wreck = salvageInChunk(cx, cz);
    if (wreck) wreckMesh(ctx, wreck);
    // Containers get a simple mesh
    for (const c of ctx.containers) containerModel(ctx, c);
    this.ground(ctx, cx, cz);
    this.generated++;
    return ctx;
  }

  private ground(ctx: ChunkCtx, cx: number, cz: number): void {
    const g = ctx.geo('ground');
    const N = 16,
      s = CHUNK / N;
    const x0 = cx * CHUNK,
      z0 = cz * CHUNK;
    const col = new THREE.Color();
    // Smooth normals from the height field, and world-anchored UVs (one texture per 8 m)
    // so the paving runs on across chunk borders.
    const nrm = (x: number, z: number) => {
      const e = 0.75;
      const dx = groundY(x + e, z) - groundY(x - e, z),
        dz = groundY(x, z + e) - groundY(x, z - e);
      const l = Math.hypot(dx, 2 * e, dz);
      return [-dx / l, (2 * e) / l, -dz / l];
    };
    const T = 8;
    for (let i = 0; i < N; i++)
      for (let j = 0; j < N; j++) {
        const xa = x0 + i * s,
          xb = xa + s,
          za = z0 + j * s,
          zb = za + s;
        const ya = groundY(xa, za),
          yb = groundY(xb, za),
          yc = groundY(xb, zb),
          yd = groundY(xa, zb);
        const avg = (ya + yb + yc + yd) / 4;
        const n = hash2(i + cx * N, j + cz * N, 3);
        if (avg > -2) col.setRGB(0.36 + n * 0.04, 0.35 + n * 0.035, 0.31 + n * 0.03); // silted asphalt
        else col.setRGB(0.3 + n * 0.06, 0.3 + n * 0.045, 0.22 + n * 0.03); // lake mud
        g.quadN([xa, yd, zb], [xb, yc, zb], [xb, yb, za], [xa, ya, za], [nrm(xa, zb), nrm(xb, zb), nrm(xb, za), nrm(xa, za)], [[xa / T, zb / T], [xb / T, zb / T], [xb / T, za / T], [xa / T, za / T]], col);
      }
  }

  private load(cx: number, cz: number, level: 'full' | 'lod'): void {
    const key = `${cx},${cz}`;
    const ctx = this.generate(cx, cz);
    const group = new THREE.Group();
    group.name = `chunk ${key} ${level}`;
    const chunk: Chunk = { cx, cz, level, group, colliders: [], containers: [], interactables: [], npcs: [], lights: [], lightSpecs: [], key };
    if (level === 'full') {
      this.realize(ctx, chunk);
    } else {
      // LOD: merge facades into one mesh, roofs + concrete into another, plus coarse ground.
      const facade = new GeoBuilder();
      const glass = new GeoBuilder();
      const rest = new GeoBuilder();
      for (const [k, gb] of ctx.b) {
        const target = k === 'facade0' || k === 'facade1' || k === 'facade3' ? facade : k === 'facade2' ? glass : k === 'concrete' || k === 'ground' ? rest : null;
        if (!target || gb.empty) continue;
        appendBuilder(target, gb);
      }
      if (!facade.empty) group.add(staticMesh(facade.build(), facadeMaterials()[0]!));
      if (!glass.empty) group.add(staticMesh(glass.build(), facadeMaterials()[2]!));
      if (!rest.empty) group.add(staticMesh(rest.build(), lodMaterial()));
      for (const f of ctx.floaters) this.ensureFloater(f);
      for (const m of ctx.markers) this.hooks.marker(m, null);
    }
    this.outside.add(group);
    this.chunks.set(key, chunk);
  }

  /** Turn a generated context into meshes, colliders, containers, interactables and NPCs. */
  private realize(ctx: ChunkCtx, chunk: Chunk): void {
    const group = chunk.group;
    for (const [k, gb] of ctx.b) {
      if (gb.empty) continue;
      const mesh = new THREE.Mesh(gb.build(), materialFor(k));
      mesh.castShadow = this.castShadows && !k.startsWith('glow') && k !== 'ground';
      mesh.receiveShadow = this.castShadows && !k.startsWith('glow');
      mesh.matrixAutoUpdate = false;
      mesh.updateMatrix();
      group.add(mesh);
    }
    // Props: prototype pieces plus the unsigned clutter, batched per material (D132).
    const extra: [string, THREE.BufferGeometry][] = [];
    for (const [k, gb] of ctx.pb) if (!gb.empty) extra.push([k, gb.build()]);
    chunk.propSrc = { pieces: ctx.pieces.filter((p) => !p.proto.empty), extra };
    this.buildProps(chunk);
    for (const c of ctx.colliders) chunk.colliders.push(this.world.add(c.box, { material: c.material }));
    for (const c of ctx.containers) {
      this.hooks.addContainer(c, null);
      chunk.containers.push(c.id);
    }
    for (const it of ctx.interactables) {
      this.hooks.addInteractable(it, null);
      chunk.interactables.push(it.id);
    }
    for (const n of ctx.npcs) {
      this.hooks.addNpc(n, null);
      chunk.npcs.push(n.id);
    }
    for (const m of ctx.markers) this.hooks.marker(m, null);
    const pk = this.realizePickups(ctx.pickups, group, false, chunk.key);
    chunk.pickups = pk.layer;
    chunk.pickupIds = pk.ids;
    chunk.lightSpecs = ctx.lights;
    for (const f of ctx.floaters) this.ensureFloater(f);
  }

  private ensureFloater(spec: FloaterSpec): void {
    if (this.floaters.has(spec.id)) return;
    const f = new Floater(spec);
    const ctx = new ChunkCtx();
    spec.build(ctx);
    for (const c of ctx.containers) containerModel(ctx, c);
    for (const [k, gb] of ctx.b) {
      if (gb.empty) continue;
      const m = new THREE.Mesh(gb.build(), materialFor(k));
      m.castShadow = m.receiveShadow = this.castShadows;
      f.group.add(m);
    }
    // Furniture on rafts rides with them: batched under the floater group (never region-instanced).
    const extra: [string, THREE.BufferGeometry][] = [];
    for (const [k, gb] of ctx.pb) if (!gb.empty) extra.push([k, gb.build()]);
    const props = buildBatches(ctx.pieces, { material: (k) => materialFor(k as MatKey), castShadow: () => this.castShadows, receiveShadow: this.castShadows, extra });
    for (const m of props) f.group.add(m);
    for (const [, g] of extra) g.dispose();
    for (const c of ctx.containers) {
      const anchor = new THREE.Object3D();
      anchor.position.set(c.x, c.y, c.z);
      f.group.add(anchor);
      this.hooks.addContainer({ ...c }, anchor);
    }
    for (const it of ctx.interactables) {
      const anchor = new THREE.Object3D();
      anchor.position.set(it.x, it.y, it.z);
      f.group.add(anchor);
      this.hooks.addInteractable(it, anchor);
    }
    for (const n of ctx.npcs) {
      const anchor = new THREE.Object3D();
      anchor.position.set(n.x, n.y, n.z);
      anchor.rotation.y = n.yaw;
      f.group.add(anchor);
      this.hooks.addNpc(n, anchor);
    }
    for (const m of ctx.markers) {
      const anchor = new THREE.Object3D();
      anchor.position.set(m.x, m.y, m.z);
      f.group.add(anchor);
      this.hooks.marker(m, anchor);
    }
    // Pickup ids come from local positions: prefix them with the floater so two rafts never share one.
    for (const p of ctx.pickups) p.id = `${spec.id}/${p.id}`;
    this.realizePickups(ctx.pickups, f.group, true);
    // Colliders: local boxes rotated by the floater's yaw (enclosing AABB), hashed at
    // their world XZ position once – floaters only move vertically afterwards.
    const cs = Math.cos(spec.yaw),
      sn = Math.sin(spec.yaw);
    for (const c of ctx.colliders) {
      const b = c.box;
      const cx = (b.minX + b.maxX) / 2,
        cz = (b.minZ + b.maxZ) / 2;
      const hw = (b.maxX - b.minX) / 2,
        hd = (b.maxZ - b.minZ) / 2;
      // Three.js Y rotation: x' = x cos + z sin, z' = −x sin + z cos
      const rx = cx * cs + cz * sn,
        rz = -cx * sn + cz * cs;
      const ew = hw * Math.abs(cs) + hd * Math.abs(sn),
        ed = hw * Math.abs(sn) + hd * Math.abs(cs);
      const local = { minX: rx - ew, maxX: rx + ew, minY: b.minY, maxY: b.maxY, minZ: rz - ed, maxZ: rz + ed };
      const world = { minX: spec.x + local.minX, maxX: spec.x + local.maxX, minY: local.minY, maxY: local.maxY, minZ: spec.z + local.minZ, maxZ: spec.z + local.maxZ };
      f.colliders.push({ local, c: this.world.add(world, { material: c.material }) });
    }
    this.floaters.set(spec.id, f);
    this.outside.add(f.group);
  }

  private unload(key: string): void {
    const ch = this.chunks.get(key);
    if (!ch) return;
    this.outside.remove(ch.group);
    this.disposeChunk(ch);
    this.chunks.delete(key);
  }

  private disposeChunk(ch: Chunk): void {
    ch.group.traverse((o) => (o as THREE.Mesh).geometry?.dispose());
    for (const [, g] of ch.propSrc?.extra ?? []) g.dispose();
    this.propsDirty.delete(ch);
    if (ch.key) {
      this.region.remove(`p:${ch.key}`);
      this.region.remove(`i:${ch.key}`);
    }
    for (const c of ch.colliders) this.world.remove(c);
    for (const id of ch.containers) this.hooks.removeContainer(id);
    for (const id of ch.interactables) this.hooks.removeInteractable(id);
    for (const id of ch.npcs) this.hooks.removeNpc(id);
    for (const id of ch.pickupIds ?? []) {
      this.hooks.removePickup(id);
      this.pickupLayers.delete(id);
    }
    ch.pickups?.dispose();
  }

  updateFloaters(level: number, t: number): void {
    for (const f of this.floaters.values()) f.update(level, t);
  }

  /** Only the nearest few point lights are real lights (mobile budget). */
  private updateLights(x: number, z: number): void {
    const specs: LightSpec[] = [];
    if (this.interior) specs.push(...this.interior.lightSpecs);
    else for (const ch of this.chunks.values()) specs.push(...ch.lightSpecs);
    specs.sort((a, b) => Math.hypot(a.x - x, a.z - z) - Math.hypot(b.x - x, b.z - z));
    const max = this.interior ? 6 : 4;
    while (this.activeLights.length < max) {
      const l = new THREE.PointLight('#fff', 0, 10, 2);
      l.castShadow = false;
      this.activeLights.push(l);
      this.root.add(l);
    }
    this.activeLights.forEach((l, i) => {
      const s = specs[i];
      if (!s || Math.hypot(s.x - x, s.z - z) > 90) {
        l.intensity = 0;
        l.userData.spec = null;
        return;
      }
      l.position.set(s.x, s.y, s.z);
      l.color.set(s.color);
      l.distance = s.distance;
      l.userData.spec = s;
    });
  }

  /** Per-frame light flicker and night boost. */
  animateLights(t: number, night: number): void {
    for (const l of this.activeLights) {
      const s = l.userData.spec as LightSpec | null;
      if (!s) continue;
      const fl = s.flicker ? 0.8 + Math.sin(t * 13 + s.x) * 0.1 + Math.sin(t * 31 + s.z) * 0.1 : 1;
      // Physically based point lights need a much larger raw intensity than the spec values.
      l.intensity = s.intensity * 5 * fl * (this.interior ? 1.1 : 0.3 + night * 0.9);
    }
  }

  private buildSkyline(): THREE.Object3D {
    const g = new GeoBuilder();
    const rng = new Rng(SEED + 7);
    for (const s of SKYLINE)
      for (let i = 0; i < s.count; i++) {
        const a = rng.range(0, Math.PI * 2),
          r = Math.sqrt(rng.next()) * s.radius;
        const x = s.center[0] + Math.cos(a) * r,
          z = s.center[1] + Math.sin(a) * r;
        const w = rng.range(14, 34),
          h = rng.range(s.minH, s.maxH);
        const c = 0.35 + rng.next() * 0.15;
        g.box(x, -14, z, w, h + 14, w * rng.range(0.7, 1.3), { color: new THREE.Color(c, c * 1.02, c * 1.06), uvScale: [16, 24], skip: { ny: true } });
        if (h > 80 && rng.chance(0.5)) g.box(x, h - 14, z, w * 0.5, 18, w * 0.5, { color: new THREE.Color(c, c, c), uvScale: [16, 24] });
      }
    const m = staticMesh(g.build(), facadeMaterials()[1]!);
    m.name = 'skyline';
    return m;
  }

  dispose(): void {
    this.offReplacements();
    this.region.dispose();
    this.exitInterior();
    for (const k of [...this.chunks.keys()]) this.unload(k);
    for (const f of this.floaters.values()) for (const c of f.colliders) this.world.remove(c.c);
    this.floaters.clear();
  }

  get loadedCount(): number {
    return this.chunks.size;
  }
}

function staticMesh(geo: THREE.BufferGeometry, mat: THREE.Material): THREE.Mesh {
  const m = new THREE.Mesh(geo, mat);
  m.matrixAutoUpdate = false;
  m.updateMatrix();
  return m;
}

function appendBuilder(target: GeoBuilder, src: GeoBuilder): void {
  // Re-emit src quads into target (src is quads/tris already in world space).
  const base = target.vertexCount;
  target.pos.push(...src.pos);
  target.nor.push(...src.nor);
  target.uv.push(...src.uv);
  target.col.push(...src.col);
  const idx = (src as unknown as { idx: number[] }).idx;
  (target as unknown as { idx: number[] }).idx.push(...idx.map((i) => i + base));
}

/** A salvaged desk terminal: stand, chunky CRT with a cyan glowing screen. */
function terminalMesh(ctx: ChunkCtx, x: number, y: number, z: number, yaw: number): void {
  const c = Math.cos(yaw),
    sn = Math.sin(yaw);
  // local (lx,lz) → world; screen faces local +Z
  const at = (lx: number, lz: number): [number, number] => [x + lx * c + lz * sn, z - lx * sn + lz * c];
  ctx.box('metal', x, y, z, 0.9, 0.85, 0.6, { color: '#3d4448', rotY: yaw });
  const [mx, mz] = at(0, -0.05);
  ctx.geo('metal').box(mx, y + 0.85, mz, 0.7, 0.55, 0.5, { color: '#4b5458', rotY: yaw });
  const [sx, sz] = at(0, 0.21);
  ctx.geo('glowCyan').box(sx, y + 0.93, sz, 0.52, 0.38, 0.02, { rotY: yaw });
  const [kx, kz] = at(0, 0.24);
  ctx.geo('prop').box(kx, y + 0.85, kz, 0.6, 0.04, 0.16, { color: '#2a2e30', rotY: yaw });
}

/** A sunken wreck on the sea floor (winch salvage target). Rotated pieces are visual only. */
function wreckMesh(ctx: ChunkCtx, w: SalvageSite): void {
  const y = w.floor,
    r = w.yaw;
  const c = Math.cos(r),
    sn = Math.sin(r);
  const at = (lx: number, lz: number): [number, number] => [w.x + lx * c + lz * sn, w.z - lx * sn + lz * c];
  switch (w.kind) {
    case 'boat': {
      ctx.geo('wood').box(w.x, y + 0.5, w.z, 2.6, 1.2, 7, { color: '#3d4a3a', rotY: r, jitter: 0.2 });
      const [bx, bz] = at(0, -4);
      ctx.geo('wood').box(bx, y + 0.6, bz, 1.4, 1.0, 1.4, { color: '#36402f', rotY: r + 0.78 });
      const [mx, mz] = at(0.2, 0.5);
      ctx.geo('wood').box(mx, y + 2.2, mz, 0.18, 3.6, 0.18, { color: '#2e3328', rotY: r });
      break;
    }
    case 'container': {
      ctx.geo('metal').box(w.x, y + 1.2, w.z, 2.4, 2.5, 6, { color: '#7a3a2a', rotY: r, jitter: 0.15 });
      const [dx, dz] = at(1.5, 3.4);
      ctx.geo('metal').box(dx, y + 1.0, dz, 0.1, 2.2, 1.1, { color: '#6a3224', rotY: r + 0.9 });
      break;
    }
    case 'car': {
      ctx.geo('metal').box(w.x, y + 0.45, w.z, 1.8, 0.8, 4.2, { color: '#4a5a6a', rotY: r, jitter: 0.2 });
      const [tx, tz] = at(0, 0.3);
      ctx.geo('metal').box(tx, y + 1.1, tz, 1.6, 0.6, 2.2, { color: '#3e4c5a', rotY: r });
      break;
    }
    default: {
      ctx.geo('metal').box(w.x, y + 0.6, w.z, 3.2, 1.1, 4.8, { color: '#c8ccce', rotY: r, jitter: 0.15 });
      const [fx, fz] = at(2.6, 0.5);
      ctx.geo('metal').box(fx, y + 0.3, fz, 2.6, 0.12, 1.2, { color: '#b0b4b6', rotY: r + 0.4 });
    }
  }
  // Kelp and the winch's lifting eye: a rusted ring on a buoy line.
  ctx.geo('glowWarm').box(w.x, y + 1.6, w.z, 0.12, 0.12, 0.12, {});
  for (let i = 0; i < 4; i++) {
    const [kx, kz] = at(-2 + i * 1.3, 2 - i);
    ctx.geo('prop').box(kx, y + 1.5, kz, 0.12, 3 + i * 0.4, 0.12, { color: '#2f5a2a' });
  }
}

