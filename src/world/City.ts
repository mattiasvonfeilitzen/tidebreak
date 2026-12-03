/**
 * Deterministic city layout for Meridian. Everything here is a pure function
 * of (seed, coordinates) so any chunk can be (re)generated on demand and the
 * result is identical every time – which is what makes chunk streaming and
 * saving work without storing the city.
 *
 * Grid: blocks of 32 m separated by 12 m streets (pitch 44 m). Streets sit at
 * zone street level (≈ −1 m) and are exposed at low tide.
 */
import { hash2 } from '../core/Rng';
import { smoothstep } from '../core/math';
import { ZONES, LAGOONS } from '../data/zones';
import { LOCATIONS, BLOCK } from '../data/locations';
import type { LocationDef, ZoneDef } from '../data/types';

export const STREET = 12;
export const LOT = BLOCK - STREET; // 32
export const OPEN_SEA_FLOOR = -16;
export const SEED = 2189;

export interface Building {
  x: number;
  z: number;
  w: number;
  d: number;
  /** Bottom (street level) and roof height. */
  y0: number;
  y1: number;
  /** Facade material: 0/1 masonry, 2 glass curtain wall, 3 corrugated industrial. */
  variant: 0 | 1 | 2 | 3;
  /** Roof/massing: flat box, gabled house, saw-tooth warehouse. */
  shape: 'box' | 'house' | 'warehouse';
  /** Tall tower with an elevator door (Glasrevet). */
  elevator: boolean;
  tint: [number, number, number];
  /** Deterministic per-building random seed. */
  seed: number;
  fireEscape: number; // -1 none, 0..3 side
}

export function zoneAt(x: number, z: number): ZoneDef | null {
  for (const zn of ZONES) if (Math.hypot(x - zn.center[0], z - zn.center[1]) < zn.radius) return zn;
  return null;
}

export function lagoonAt(x: number, z: number): (typeof LAGOONS)[number] | null {
  for (const l of LAGOONS) if (Math.hypot(x - l.center[0], z - l.center[1]) < l.radius) return l;
  return null;
}

/** Sea/street floor height (the heightfield under everything). */
export function groundY(x: number, z: number): number {
  let best = OPEN_SEA_FLOOR;
  for (const zn of ZONES) {
    if (zn.style.streetLevel < OPEN_SEA_FLOOR) continue;
    const d = Math.hypot(x - zn.center[0], z - zn.center[1]);
    if (d > zn.radius + 50) continue;
    const t = smoothstep(zn.radius + 50, zn.radius - 10, d);
    const y = OPEN_SEA_FLOOR + (zn.style.streetLevel - OPEN_SEA_FLOOR) * t;
    if (y > best) best = y;
  }
  // Deep zones (Djupet) sink below the open sea floor.
  for (const zn of ZONES) {
    if (zn.style.streetLevel >= OPEN_SEA_FLOOR) continue;
    const d = Math.hypot(x - zn.center[0], z - zn.center[1]);
    if (d > zn.radius + 60) continue;
    const t = smoothstep(zn.radius + 60, zn.radius - 40, d);
    const y = OPEN_SEA_FLOOR + (zn.style.streetLevel - OPEN_SEA_FLOOR) * t + (hash2(Math.floor(x / 9), Math.floor(z / 9), 31) - 0.5) * 1.2 * t;
    if (y < best) best = y;
  }
  for (const l of LAGOONS) {
    const d = Math.hypot(x - l.center[0], z - l.center[1]);
    if (d < l.radius + 12) {
      const t = smoothstep(l.radius + 12, l.radius * 0.55, d);
      const lip = best;
      // gentle undulation on the lake bed
      const wob = (hash2(Math.floor(x / 6), Math.floor(z / 6), 9) - 0.5) * 0.8;
      best = lip + (l.depth + wob - lip) * t;
    }
  }
  return best;
}

const locationByBlock = new Map<string, LocationDef>();
for (const loc of LOCATIONS) {
  if (!loc.prefab || !(loc.replacesBlock ?? (loc.kind !== 'wreck' && loc.id !== 'family_raft'))) continue;
  locationByBlock.set(`${Math.floor(loc.pos[0] / BLOCK)},${Math.floor(loc.pos[2] / BLOCK)}`, loc);
}

export function blockLocation(i: number, j: number): LocationDef | undefined {
  return locationByBlock.get(`${i},${j}`);
}

/** Does block (i, j) contain procedural buildings? */
export function blockExists(i: number, j: number): boolean {
  const cx = i * BLOCK + BLOCK / 2,
    cz = j * BLOCK + BLOCK / 2;
  const zn = zoneAt(cx, cz);
  if (!zn || zn.style.kind === 'none') return false;
  if (Math.hypot(cx - zn.center[0], cz - zn.center[1]) > zn.radius - 25) return false;
  for (const l of LAGOONS) if (Math.hypot(cx - l.center[0], cz - l.center[1]) < l.radius + 18) return false;
  if (blockLocation(i, j)) return true;
  return hash2(i, j, SEED) < zn.style.density;
}

const cache = new Map<string, Building[]>();

/** Procedural buildings of a block (empty if a prefab replaces it). */
export function blockBuildings(i: number, j: number): Building[] {
  const key = `${i},${j}`;
  const hit = cache.get(key);
  if (hit) return hit;
  const out: Building[] = [];
  if (blockExists(i, j) && !blockLocation(i, j)) {
    const x0 = i * BLOCK + STREET / 2,
      z0 = j * BLOCK + STREET / 2;
    const zn = zoneAt(x0, z0)!;
    const kind = zn.style.kind ?? 'mixed';
    const r = (k: number) => hash2(i * 7 + k, j * 13 - k, SEED + 101);
    const split = r(1);
    const lots: [number, number, number, number][] = [];
    const h = LOT / 2;
    if (kind === 'tower' || kind === 'sparse') {
      if (split < 0.65) lots.push([x0, z0, LOT, LOT]);
      else lots.push([x0, z0, h, LOT], [x0 + h, z0, h, LOT]);
    } else if (kind === 'industrial') {
      if (split < 0.55) lots.push([x0, z0, LOT, LOT]);
      else lots.push([x0, z0, LOT, h], [x0, z0 + h, LOT, h]);
    } else if (kind === 'suburb') {
      const t = LOT / 3;
      for (let a = 0; a < 3; a++) for (let c = 0; c < 2; c++) lots.push([x0 + a * t, z0 + c * h, t, h]);
    } else if (split < 0.3) lots.push([x0, z0, LOT, LOT]);
    else if (split < 0.55) {
      const sp = LOT * (0.4 + r(2) * 0.2);
      lots.push([x0, z0, sp, LOT], [x0 + sp, z0, LOT - sp, LOT]);
    } else if (split < 0.8) {
      const sp = LOT * (0.4 + r(2) * 0.2);
      lots.push([x0, z0, LOT, sp], [x0, z0 + sp, LOT, LOT - sp]);
    } else lots.push([x0, z0, h, h], [x0 + h, z0, h, h], [x0, z0 + h, h, h], [x0 + h, z0 + h, h, h]);
    const empty = kind === 'suburb' ? 0.22 : kind === 'sparse' ? 0 : 0.08;
    lots.forEach(([lx, lz, lw, ld], k) => {
      if (r(10 + k) < empty) return; // collapsed lot → open water/rubble
      const tall = kind === 'tower' || kind === 'sparse';
      const inset = tall ? 2.5 + r(20 + k) * 3 : kind === 'suburb' ? 1.4 + r(20 + k) * 1.2 : 0.8 + r(20 + k) * 1.6;
      // Towers skew short-with-a-few-giants; ruins can be broken stubs.
      const f = tall ? Math.pow(r(30 + k), 1.6) : r(30 + k);
      let floors = zn.style.minFloors + Math.floor(f * (zn.style.maxFloors - zn.style.minFloors + 1));
      if (kind === 'ruins' && r(35 + k) < 0.3) floors = Math.max(1, Math.floor(floors * 0.25));
      const shade = (kind === 'ruins' ? 0.38 : 0.55) + r(40 + k) * 0.4;
      const warm = r(50 + k);
      const tint: [number, number, number] =
        kind === 'industrial' ? (warm < 0.5 ? [shade * 1.1, shade * 0.75, shade * 0.6] : [shade * 0.7, shade * 0.8, shade * 0.85]) : warm < 0.33 ? [shade * 1.08, shade * 0.95, shade * 0.82] : warm < 0.66 ? [shade * 0.85, shade * 0.95, shade * 1.0] : [shade, shade, shade * 0.95];
      const variant: Building['variant'] = kind === 'tower' ? (r(60 + k) < 0.7 ? 2 : 0) : kind === 'industrial' ? 3 : kind === 'sparse' ? (r(60 + k) < 0.5 ? 2 : 1) : r(60 + k) < 0.5 ? 0 : 1;
      const y1 = zn.style.streetLevel + floors * 3 + 0.4;
      out.push({
        x: lx + lw / 2,
        z: lz + ld / 2,
        w: lw - inset * 2,
        d: ld - inset * 2,
        y0: zn.style.streetLevel - 0.3,
        y1,
        variant,
        shape: kind === 'suburb' ? 'house' : kind === 'industrial' ? 'warehouse' : 'box',
        // Towers too tall for fire escapes get an elevator door instead.
        elevator: tall && y1 > 24 && r(85 + k) < 0.55,
        tint,
        seed: Math.floor(r(70 + k) * 1e9),
        fireEscape: tall && y1 > 24 ? -1 : r(80 + k) < (kind === 'suburb' ? 0.1 : 0.45) ? Math.floor(r(90 + k) * 4) : -1,
      });
    });
  }
  cache.set(key, out);
  return out;
}

/** Highest walkable surface of procedural buildings at (x, z), or null. */
export function roofAt(x: number, z: number): number | null {
  const i = Math.floor(x / BLOCK),
    j = Math.floor(z / BLOCK);
  for (const b of blockBuildings(i, j)) if (Math.abs(x - b.x) < b.w / 2 && Math.abs(z - b.z) < b.d / 2) return b.y1;
  return null;
}

/**
 * Sky bridges in tower zones: from the roof of a block's lowest tower to the
 * facade of the neighbouring (+X or +Z) block's tower, where an elevator
 * stop lets you continue up or down.
 */
export interface SkyBridge {
  x0: number;
  z0: number;
  x1: number;
  z1: number;
  y: number;
  /** Building at the far end (gets an elevator stop at `y`). */
  to: Building;
}

const bridgeCache = new Map<string, SkyBridge[]>();
export function blockBridges(i: number, j: number): SkyBridge[] {
  const key = `${i},${j}`;
  const hit = bridgeCache.get(key);
  if (hit) return hit;
  const out: SkyBridge[] = [];
  const zn = zoneAt(i * BLOCK + BLOCK / 2, j * BLOCK + BLOCK / 2);
  if (zn?.style.kind === 'tower') {
    const here = blockBuildings(i, j);
    for (const [di, dj, k] of [[1, 0, 1], [0, 1, 2]] as const) {
      if (hash2(i * 3 + k, j * 5 - k, SEED + 303) > 0.4) continue;
      const there = blockBuildings(i + di, j + dj);
      if (!here.length || !there.length) continue;
      const a = here.reduce((m, b) => (b.y1 < m.y1 ? b : m));
      const b = there.reduce((m, x) => (x.y1 > m.y1 ? x : m));
      if (b.y1 < a.y1 + 6) continue;
      // Bridge along the axis, at the lower roof's height.
      const y = a.y1;
      if (di) {
        const z = Math.max(a.z - a.d / 2 + 2, Math.min(a.z + a.d / 2 - 2, b.z));
        if (Math.abs(z - b.z) > b.d / 2 - 2) continue;
        out.push({ x0: a.x + a.w / 2, z0: z, x1: b.x - b.w / 2, z1: z, y, to: b });
      } else {
        const x = Math.max(a.x - a.w / 2 + 2, Math.min(a.x + a.w / 2 - 2, b.x));
        if (Math.abs(x - b.x) > b.w / 2 - 2) continue;
        out.push({ x0: x, z0: a.z + a.d / 2, x1: x, z1: b.z - b.d / 2, y, to: b });
      }
    }
  }
  bridgeCache.set(key, out);
  return out;
}

/** All bridges that end at a building (for its elevator stops). */
export function bridgesTo(b: Building): SkyBridge[] {
  const i = Math.floor(b.x / BLOCK),
    j = Math.floor(b.z / BLOCK);
  return [...blockBridges(i - 1, j), ...blockBridges(i, j - 1)].filter((br) => br.to === b);
}

/** Base height of a location (its floor for onGround locations). */
export function locY(loc: LocationDef): number {
  return loc.onGround ? groundY(loc.pos[0], loc.pos[2]) : loc.pos[1];
}
