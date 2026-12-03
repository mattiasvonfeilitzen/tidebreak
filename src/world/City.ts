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
  variant: 0 | 1;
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
    const d = Math.hypot(x - zn.center[0], z - zn.center[1]);
    const t = smoothstep(zn.radius + 50, zn.radius - 10, d);
    const y = OPEN_SEA_FLOOR + (zn.style.streetLevel - OPEN_SEA_FLOOR) * t;
    if (y > best) best = y;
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
  if (!loc.prefab || loc.kind === 'wreck' || loc.id === 'family_raft') continue;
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
  if (!zn) return false;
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
    const r = (k: number) => hash2(i * 7 + k, j * 13 - k, SEED + 101);
    const split = r(1);
    const lots: [number, number, number, number][] = [];
    if (split < 0.3) lots.push([x0, z0, LOT, LOT]);
    else if (split < 0.55) {
      const s = LOT * (0.4 + r(2) * 0.2);
      lots.push([x0, z0, s, LOT], [x0 + s, z0, LOT - s, LOT]);
    } else if (split < 0.8) {
      const s = LOT * (0.4 + r(2) * 0.2);
      lots.push([x0, z0, LOT, s], [x0, z0 + s, LOT, LOT - s]);
    } else {
      const h = LOT / 2;
      lots.push([x0, z0, h, h], [x0 + h, z0, h, h], [x0, z0 + h, h, h], [x0 + h, z0 + h, h, h]);
    }
    lots.forEach(([lx, lz, lw, ld], k) => {
      if (r(10 + k) < 0.08) return; // collapsed lot → open water/rubble
      const inset = 0.8 + r(20 + k) * 1.6;
      const floors = zn.style.minFloors + Math.floor(r(30 + k) * (zn.style.maxFloors - zn.style.minFloors + 1));
      const shade = 0.55 + r(40 + k) * 0.4;
      const warm = r(50 + k);
      const tint: [number, number, number] = warm < 0.33 ? [shade * 1.08, shade * 0.95, shade * 0.82] : warm < 0.66 ? [shade * 0.85, shade * 0.95, shade * 1.0] : [shade, shade, shade * 0.95];
      out.push({
        x: lx + lw / 2,
        z: lz + ld / 2,
        w: lw - inset * 2,
        d: ld - inset * 2,
        y0: zn.style.streetLevel - 0.3,
        y1: zn.style.streetLevel + floors * 3 + 0.4,
        variant: r(60 + k) < 0.5 ? 0 : 1,
        tint,
        seed: Math.floor(r(70 + k) * 1e9),
        fireEscape: r(80 + k) < 0.45 ? Math.floor(r(90 + k) * 4) : -1,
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
