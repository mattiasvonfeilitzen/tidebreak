/**
 * Set dressing for hand-placed prefabs (camps, wrecks, stations, settlements).
 * Each prefab is built once into a scratch context to learn its walkable
 * decks and obstacles (deterministic: no clip, cached per location); junk,
 * containers and loose items are then laid out on those decks, clear of the
 * prefab's doors, terminals, NPC spots and quest containers. Friendly places
 * (settlements, markets, Vera's stall) get set dressing only – nothing to take.
 */
import { ChunkCtx } from './ChunkCtx';
import type { ContainerKind, LocationDef } from '../data/types';
import type { LootTheme } from '../data/worldLoot';
import { Rng, hashString } from '../core/Rng';
import { groundY, locY } from './City';
import type { AABB } from '../game/physics';
import { type AreaPiece, type Rect, AREA_SIZE, drawArea, hits, lootFor, rectOf } from './dressing';
import { type Surface, CONTAINER_SIZE, onSurfaces, placeContainer, prop, putLoot } from './clutter';

type Prefab = (ctx: ChunkCtx, loc: LocationDef) => void;

interface DressCfg {
  theme: LootTheme;
  pieces: [AreaPiece, number][];
  /** Pieces to try to place. */
  n: number;
  /** Loose items. */
  items: number;
  /** Containers: kind and chance each (ignored when friendly). */
  boxes?: [ContainerKind, number][];
  friendly?: boolean;
  /** Half-size of the dressed square around the location (default: span or 12). */
  r?: number;
  /** Highest deck used, above the location height (default 4). */
  up?: number;
  /** Lowest deck used, below the location height (default 3). */
  down?: number;
}

const CAMP: [AreaPiece, number][] = [
  ['bedroll', 2],
  ['mattress', 1.5],
  ['campfire', 1],
  ['sandbags', 1.5],
  ['crates', 2],
  ['drum', 1.5],
  ['tyres', 1],
  ['trashbags', 1],
  ['junk', 0.8],
  ['chair', 1],
  ['table', 0.6],
  ['litter', 1.5],
];
const INDUSTRY: [AreaPiece, number][] = [
  ['drum', 2],
  ['pallet', 2],
  ['reel', 1.2],
  ['crates', 1.5],
  ['tyres', 1],
  ['planks', 1],
  ['rubble', 1],
  ['cardboard', 1],
  ['litter', 1.5],
  ['cone', 0.6],
];
const DOCK: [AreaPiece, number][] = [
  ['net', 2],
  ['buoy', 1.5],
  ['crates', 1.5],
  ['drum', 1.5],
  ['goods', 1],
  ['planks', 1],
  ['tyres', 1],
  ['rubble', 0.8],
  ['litter', 1.2],
];
const STREET: [AreaPiece, number][] = [
  ['trashbags', 1.5],
  ['cardboard', 1.2],
  ['rubble', 1.5],
  ['glass', 1],
  ['papers', 1.5],
  ['litter', 1.5],
  ['tyres', 1],
  ['cone', 0.8],
];
const SETTLE: [AreaPiece, number][] = [
  ['chair', 2],
  ['stool', 1.5],
  ['table', 1.5],
  ['bench', 1],
  ['pot', 2],
  ['bucket', 1.5],
  ['laundry', 0.8],
  ['crates', 1.5],
  ['goods', 1.5],
  ['drum', 1],
  ['workbench', 0.6],
  ['net', 0.6],
];
const GARDEN: [AreaPiece, number][] = [
  ['pot', 3],
  ['bucket', 2],
  ['crates', 1],
  ['chair', 0.6],
  ['planks', 0.6],
  ['litter', 1],
];

/** Per-prefab dressing. Prefabs not listed are left as they are. */
const CFG: Record<string, DressCfg> = {
  // Friendly: decor only.
  takbyn: { theme: 'camp', pieces: SETTLE, n: 16, items: 14, friendly: true, r: 14 },
  settlement_pontoon: { theme: 'dock', pieces: SETTLE, n: 12, items: 10, friendly: true },
  settlement_tanker: { theme: 'camp', pieces: SETTLE, n: 14, items: 12, friendly: true },
  water_tower: { theme: 'camp', pieces: SETTLE, n: 10, items: 8, friendly: true },
  observation_deck: { theme: 'camp', pieces: SETTLE, n: 10, items: 8, friendly: true },
  tanker: { theme: 'dock', pieces: DOCK, n: 14, items: 8, friendly: true, r: 30, up: 6 },
  // Hostile / abandoned: loot.
  raider_roof: { theme: 'camp', pieces: CAMP, n: 12, items: 9, boxes: [['ammo', 0.6], ['crate', 0.5], ['bag', 0.5]] },
  roof_camp: { theme: 'camp', pieces: CAMP, n: 12, items: 8, boxes: [['ammo', 0.5], ['crate', 0.5], ['bag', 0.6]] },
  crab_flats: { theme: 'dock', pieces: DOCK, n: 10, items: 6, boxes: [['barrel', 0.5], ['chest', 0.3]], down: 6 },
  drone_mast: { theme: 'industrial', pieces: INDUSTRY, n: 8, items: 5, boxes: [['toolbox', 0.6]] },
  sunken_store: { theme: 'store', pieces: [...STREET, ['cardboard', 3], ['goods', 1.5]], n: 10, items: 8, boxes: [['trash', 0.5], ['vending', 0.4]] },
  crane: { theme: 'industrial', pieces: INDUSTRY, n: 8, items: 4, boxes: [['toolbox', 0.5], ['barrel', 0.4]] },
  bus_wreck: { theme: 'street', pieces: STREET, n: 8, items: 6, boxes: [['suitcase', 0.7], ['bag', 0.5]] },
  sky_garden: { theme: 'roof', pieces: GARDEN, n: 12, items: 6, boxes: [['crate', 0.4], ['bag', 0.4]] },
  drone_hub: { theme: 'industrial', pieces: INDUSTRY, n: 10, items: 6, boxes: [['toolbox', 0.6], ['crate', 0.4]] },
  helipad_tower: { theme: 'industrial', pieces: INDUSTRY, n: 8, items: 5, boxes: [['toolbox', 0.5], ['ammo', 0.4]] },
  storm_relay: { theme: 'industrial', pieces: INDUSTRY, n: 8, items: 5, boxes: [['toolbox', 0.6]] },
  greenhouse: { theme: 'kitchen', pieces: GARDEN, n: 12, items: 6, boxes: [['crate', 0.4]] },
  boat_wreck: { theme: 'dock', pieces: DOCK, n: 9, items: 6, boxes: [['chest', 0.4], ['barrel', 0.5]], down: 6 },
  subway_entrance: { theme: 'street', pieces: STREET, n: 10, items: 6, boxes: [['trash', 0.5], ['suitcase', 0.4]], down: 6 },
  metro_viaduct: { theme: 'street', pieces: STREET, n: 14, items: 8, boxes: [['suitcase', 0.6], ['bag', 0.5], ['trash', 0.4]], r: 24 },
  pump_station: { theme: 'industrial', pieces: INDUSTRY, n: 12, items: 7, boxes: [['toolbox', 0.6], ['barrel', 0.5]] },
  container_yard: { theme: 'industrial', pieces: INDUSTRY, n: 16, items: 10, boxes: [['crate', 0.6], ['toolbox', 0.5], ['barrel', 0.5]], r: 18 },
  container_ship: { theme: 'dock', pieces: DOCK, n: 18, items: 10, boxes: [['crate', 0.6], ['barrel', 0.5], ['ammo', 0.3]], r: 30, up: 6 },
  lighthouse: { theme: 'dock', pieces: DOCK, n: 8, items: 5, boxes: [['chest', 0.4]] },
  lab_dome: { theme: 'lab', pieces: [...INDUSTRY.filter(([p]) => p !== 'tyres'), ['papers', 2], ['glass', 1.5]], n: 8, items: 6, boxes: [['medkit', 0.6], ['crate', 0.4]] },
  sea_platform: { theme: 'industrial', pieces: INDUSTRY, n: 12, items: 7, boxes: [['toolbox', 0.6], ['barrel', 0.5], ['ammo', 0.3]] },
  chapel: { theme: 'cult', pieces: [['bedroll', 1], ['rubble', 1], ['litter', 1], ['bench', 1.5], ['crates', 0.6], ['papers', 1]], n: 8, items: 6, boxes: [['chest', 0.5], ['bag', 0.4]] },
  mutant_nest: { theme: 'cult', pieces: [['junk', 2], ['rubble', 2], ['net', 1], ['trashbags', 1.5], ['tyres', 1], ['litter', 1.5]], n: 10, items: 6, boxes: [['bag', 0.6], ['suitcase', 0.4]] },
  crashed_airship: { theme: 'street', pieces: [...STREET, ['planks', 1], ['junk', 1]], n: 12, items: 8, boxes: [['suitcase', 0.7], ['bag', 0.6], ['crate', 0.4]], r: 18 },
};

interface Scan {
  cols: AABB[];
  avoid: [number, number][];
}
const scans = new Map<string, Scan>();

/** Colliders and points to keep clear, from an unclipped scratch build (cached per location). */
function scan(loc: LocationDef, build: Prefab): Scan {
  let s = scans.get(loc.id);
  if (s) return s;
  const c = new ChunkCtx();
  build(c, loc);
  const [lx, , lz] = loc.pos;
  const avoid: [number, number][] = [];
  for (const i of c.interactables) avoid.push([i.x, i.z]);
  for (const m of c.markers) avoid.push([m.x, m.z]);
  for (const n of c.npcs) {
    avoid.push([n.x, n.z]);
    for (const p of Object.values(n.spots ?? {})) {
      avoid.push([p.x, p.z]);
      if (p.via) avoid.push(p.via);
    }
  }
  for (const k of c.containers) avoid.push([k.x, k.z]);
  for (const k of loc.containers ?? []) avoid.push([lx + k.offset[0], lz + k.offset[2]]);
  for (const t of loc.terminals ?? []) avoid.push([lx + t.offset[0], lz + t.offset[2]]);
  s = { cols: c.colliders.map((k) => k.box), avoid };
  scans.set(loc.id, s);
  return s;
}

/** Walkable floor height at (x, z): a collider top wide enough to stand on with headroom, or the ground. */
function floorAt(cols: AABB[], x: number, z: number, lo: number, hi: number): number | null {
  const blocked = (y: number) => cols.some((b) => x > b.minX && x < b.maxX && z > b.minZ && z < b.maxZ && b.maxY > y + 0.05 && b.minY < y + 1.9);
  let best: number | null = null;
  for (const b of cols) {
    if (!(x > b.minX + 0.05 && x < b.maxX - 0.05 && z > b.minZ + 0.05 && z < b.maxZ - 0.05)) continue;
    if (b.maxX - b.minX < 0.9 || b.maxZ - b.minZ < 0.9) continue;
    const y = b.maxY;
    if (y < lo || y > hi || (best !== null && y <= best)) continue;
    if (!blocked(y)) best = y;
  }
  if (best !== null) return best;
  const g = groundY(x, z);
  return g >= lo && g <= hi && !blocked(g) ? g : null;
}

function dress(ctx: ChunkCtx, loc: LocationDef, build: Prefab, o: DressCfg): void {
  const { cols, avoid } = scan(loc, build);
  const rng = new Rng((hashString(loc.id) ^ 0x5eed1e) >>> 0);
  const [lx, , lz] = loc.pos;
  const ly = locY(loc);
  const R = o.r ?? Math.min(loc.span ?? 12, 14);
  const lo = ly - (o.down ?? 3),
    hi = ly + (o.up ?? 4);
  const occ: Rect[] = avoid.map(([x, z]) => [x - 1.3, z - 1.3, x + 1.3, z + 1.3] as Rect);
  const surfaces: Surface[] = [];
  /** A spot whose footprint has one flat floor; fixed rng use per call. */
  const spot = (w: number, d: number, yaw: number): [number, number, number] | null => {
    let got: [number, number, number] | null = null;
    for (let a = 0; a < 10; a++) {
      const x = lx + rng.range(-R, R),
        z = lz + rng.range(-R, R);
      if (got) continue;
      const r = rectOf(x, z, Math.max(w, 0.4), Math.max(d, 0.4), yaw);
      if (hits(occ, r, 0.2)) continue;
      const y = floorAt(cols, x, z, lo, hi);
      if (y === null) continue;
      let flat = true;
      for (const [px, pz] of [
        [r[0], r[1]],
        [r[2], r[1]],
        [r[0], r[3]],
        [r[2], r[3]],
      ] as const) {
        const fy = floorAt(cols, px, pz, lo, hi);
        if (fy === null || Math.abs(fy - y) > 0.06) flat = false;
      }
      if (flat) got = [x, y, z];
    }
    return got;
  };
  for (let k = 0; k < o.n; k++) {
    const p = rng.weighted(o.pieces);
    const yaw = rng.int(0, 3) * (Math.PI / 2) + rng.range(-0.25, 0.25);
    const r = rng.next();
    const [w, d] = AREA_SIZE[p];
    const at = spot(w + 0.3, d + 0.3, yaw);
    if (!at) continue;
    if (w > 0) occ.push(rectOf(at[0], at[2], w, d, yaw));
    surfaces.push(...drawArea(ctx, p, at[0], at[1], at[2], yaw, r));
  }
  for (const [kind, p] of o.boxes ?? []) {
    const yaw = rng.int(0, 3) * (Math.PI / 2);
    const roll = rng.next();
    const [w, , d] = CONTAINER_SIZE[kind];
    const at = spot(w + 0.6, d + 0.6, yaw);
    if (!at) continue;
    occ.push(rectOf(at[0], at[2], w, d, yaw));
    if (!o.friendly && roll < p) {
      const s = placeContainer(ctx, kind, lootFor(kind, rng), at[0], at[1], at[2], yaw);
      if (s) surfaces.push(s);
    } else surfaces.push(...prop(ctx, kind, at[0], at[1], at[2], yaw));
  }
  const onTop = Math.round(o.items * 0.6);
  onSurfaces(ctx, o.theme, surfaces, onTop, rng, !!o.friendly);
  for (let k = 0; k < o.items - onTop; k++) {
    const at = spot(0.3, 0.3, 0);
    if (!at) {
      rng.next();
      rng.next();
      rng.next();
      continue;
    }
    occ.push(rectOf(at[0], at[2], 0.4, 0.4));
    putLoot(ctx, o.theme, at[0], at[1], at[2], rng, !!o.friendly);
  }
}

/** Wrap a prefab registry so each listed prefab gets dressed after it is built. */
export function withDressing(reg: Record<string, Prefab>): Record<string, Prefab> {
  const out: Record<string, Prefab> = {};
  for (const [key, build] of Object.entries(reg)) {
    const base = CFG[key];
    out[key] = base
      ? (ctx, loc) => {
          build(ctx, loc);
          dress(ctx, loc, build, loc.kind === 'settlement' ? { ...base, friendly: true } : base);
        }
      : build;
  }
  return out;
}

/** Forget cached prefab scans (tests, or after a content reload). */
export function resetPrefabScans(): void {
  scans.clear();
}
