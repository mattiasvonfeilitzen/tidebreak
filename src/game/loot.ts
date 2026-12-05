/**
 * Phase 9 looting rules (pure, unit-tested): loose items lying in the world,
 * restocking of generic containers, "tag for search" and magazines.
 *
 * Loose items and generic world containers (ids "i:" / "w:", placed by the
 * world dressing) come back a week of game time after they were emptied –
 * the city keeps washing things up. Unique pickups never return.
 */
import { ITEM, MAGAZINES, INTERIORS } from '../data';
import { LOCATIONS } from '../data/locations';
import type { GameStateData } from '../state/GameState';
import { add } from './inventory';
export { magazineStats } from './stats';

/** Game seconds until generic loot is back. */
export const RESTOCK = 7 * 24 * 3600;
/** `taken` value of a pickup that never returns. */
const FOREVER = -1;

export interface PickupRef {
  id: string;
  item: string;
  count: number;
  unique?: boolean;
}

/** Has this pickup been taken (and not yet washed back)? */
export function isTaken(s: GameStateData, id: string, now = s.world.time): boolean {
  const t = s.world.taken[id];
  if (t === undefined) return false;
  return t === FOREVER || now - t < RESTOCK;
}

/** Move a pickup into the inventory and remember it. */
export function takePickup(s: GameStateData, p: PickupRef, now = s.world.time): void {
  add(s.inventory, p.item, p.count);
  s.world.taken[p.id] = p.unique ? FOREVER : now;
  s.stats.itemsLooted += p.count;
}

/** Forget pickups that have come back, so the save does not grow forever. */
export function pruneTaken(s: GameStateData, now = s.world.time): number {
  let n = 0;
  for (const [id, t] of Object.entries(s.world.taken))
    if (t !== FOREVER && now - t >= RESTOCK) {
      delete s.world.taken[id];
      n++;
    }
  return n;
}

/** Generic world containers refill a week after they were first searched. */
export function containerRestocked(s: GameStateData, id: string, now = s.world.time): boolean {
  const st = s.world.containers[id];
  if (!id.startsWith('w:') || !st) return false;
  st.at ??= now;
  if (now - st.at < RESTOCK) return false;
  delete s.world.containers[id];
  return true;
}

// ------------------------------------------------------------------ tag for search

export function toggleTag(s: GameStateData, component: string): boolean {
  const i = s.player.tagged.indexOf(component);
  if (i >= 0) s.player.tagged.splice(i, 1);
  else s.player.tagged.push(component);
  return i < 0;
}

/** Tag every component in a cost (the "tag missing" button). */
export function tagAll(s: GameStateData, components: string[]): number {
  let n = 0;
  for (const c of components)
    if (!s.player.tagged.includes(c)) {
      s.player.tagged.push(c);
      n++;
    }
  return n;
}

/** Tagged components an item contains (or is). */
export function taggedIn(s: GameStateData, itemId: string): string[] {
  if (!s.player.tagged.length) return [];
  const d = ITEM.get(itemId);
  if (!d) return [];
  if (d.componentOf) return s.player.tagged.includes(d.componentOf) ? [d.componentOf] : [];
  return Object.keys(d.components ?? {}).filter((c) => s.player.tagged.includes(c));
}

// ------------------------------------------------------------------ magazines

/** Read a magazine issue (the item is consumed). */
export function readMagazine(s: GameStateData, itemId: string): 'ok' | 'read' | 'no' {
  const m = ITEM.get(itemId)?.magazine;
  if (!m) return 'no';
  if (s.player.read.includes(itemId)) return 'read';
  s.player.read.push(itemId);
  return 'ok';
}

/** Issues read per series. */
export function magazineProgress(s: GameStateData): { series: string; read: number; of: number }[] {
  return MAGAZINES.map((m) => ({ series: m.id, of: m.issues, read: s.player.read.filter((id) => ITEM.get(id)?.magazine?.series === m.id).length }));
}

let placed: Map<string, string> | null = null;
/**
 * Where each magazine issue lies: the first container of each interior, then
 * of each location that has one, in data order – fixed, so every issue can be
 * found exactly once.
 */
export function magazinePlacements(): Map<string, string> {
  if (placed) return placed;
  const spots = [...INTERIORS.filter((i) => i.containers.length).map((i) => `int:${i.id}:c0`), ...LOCATIONS.filter((l) => l.containers?.length).map((l) => `${l.id}:c0`)];
  const issues = MAGAZINES.flatMap((m) => Array.from({ length: m.issues }, (_, n) => `mag_${m.id}_${n + 1}`));
  // Spread series across the spots: issue k goes to spot k * step.
  const step = Math.max(1, Math.floor(spots.length / issues.length));
  placed = new Map();
  issues.forEach((id, k) => {
    const spot = spots[(k * step) % spots.length];
    if (spot && !placed!.has(spot)) placed!.set(spot, id);
  });
  return placed;
}
