/**
 * Salvage wrecks on the sea floor: deterministic per chunk, only in water
 * deep enough to hide them. Skärvan's winch lifts their cargo when it reaches
 * the depth (data/boat.ts boatStats.winchDepth). Each site can be salvaged
 * once (`world.salvaged`). The hull itself stays on the bottom.
 */
import { hash2 } from '../core/Rng';
import { groundY, SEED } from './City';
import { TIDE_MEAN } from '../game/time';

export type SalvageKind = 'boat' | 'container' | 'car' | 'drone';

export interface SalvageSite {
  id: string;
  x: number;
  z: number;
  /** Sea floor height. */
  floor: number;
  /** Depth below mean tide (m). */
  depth: number;
  kind: SalvageKind;
  yaw: number;
  loot: string;
}

/** Salvage grid cell – equal to the chunk size so each chunk builds its own wreck. */
export const SALVAGE_CELL = 64;
const CHUNK = SALVAGE_CELL;

const KINDS: SalvageKind[] = ['boat', 'container', 'car', 'drone'];
const LOOT: Record<SalvageKind, string> = { boat: 'salvage_boat', container: 'salvage_container', car: 'salvage_car', drone: 'salvage_drone' };

/** The wreck in a chunk, if any. */
export function salvageInChunk(cx: number, cz: number): SalvageSite | null {
  if (hash2(cx, cz, SEED + 501) > 0.3) return null;
  const x = cx * CHUNK + 8 + hash2(cx, cz, SEED + 502) * (CHUNK - 16);
  const z = cz * CHUNK + 8 + hash2(cx, cz, SEED + 503) * (CHUNK - 16);
  const floor = groundY(x, z);
  const depth = TIDE_MEAN - floor;
  if (depth < 5) return null;
  const kind = KINDS[Math.floor(hash2(cx, cz, SEED + 504) * KINDS.length)]!;
  return { id: `salv:${cx},${cz}`, x, z, floor, depth, kind, yaw: hash2(cx, cz, SEED + 505) * Math.PI * 2, loot: LOOT[kind] };
}

/** All wrecks within `r` metres of (x, z), nearest first. */
export function salvageNear(x: number, z: number, r: number): SalvageSite[] {
  const out: SalvageSite[] = [];
  for (let cx = Math.floor((x - r) / CHUNK); cx <= Math.floor((x + r) / CHUNK); cx++)
    for (let cz = Math.floor((z - r) / CHUNK); cz <= Math.floor((z + r) / CHUNK); cz++) {
      const s = salvageInChunk(cx, cz);
      if (s && Math.hypot(s.x - x, s.z - z) <= r) out.push(s);
    }
  return out.sort((a, b) => Math.hypot(a.x - x, a.z - z) - Math.hypot(b.x - x, b.z - z));
}
