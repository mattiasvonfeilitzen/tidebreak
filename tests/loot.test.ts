import { describe, it, expect } from 'vitest';
import { createNewGame } from '../src/state/GameState';
import { ITEM, ITEMS_LIST, LOOT_TABLE, MAGAZINES, validateContent } from '../src/data';
import { WORLD_LOOT, pickWorldLoot, type LootTheme } from '../src/data/worldLoot';
import { COMPONENTS, CONTAINER_KINDS } from '../src/data/types';
import { RESTOCK, isTaken, takePickup, pruneTaken, containerRestocked, toggleTag, tagAll, taggedIn, readMagazine, magazinePlacements, magazineProgress } from '../src/game/loot';
import { count, scrap } from '../src/game/inventory';
import { derive, stat, oxygenCapacity, carryCapacityOf } from '../src/game/stats';
import { ChunkCtx } from '../src/world/ChunkCtx';

const game = () => createNewGame({ name: 'Test' });

describe('loose world items', () => {
  it('a taken item stays gone for a week, then washes back', () => {
    const s = game();
    const p = { id: 'i:1.00,2.00,3.00', item: 'tin_can', count: 1 };
    expect(isTaken(s, p.id)).toBe(false);
    takePickup(s, p);
    expect(count(s.inventory, 'tin_can')).toBe(1);
    expect(s.stats.itemsLooted).toBe(1);
    expect(isTaken(s, p.id)).toBe(true);
    expect(isTaken(s, p.id, s.world.time + RESTOCK - 1)).toBe(true);
    expect(isTaken(s, p.id, s.world.time + RESTOCK)).toBe(false);
    expect(pruneTaken(s, s.world.time + RESTOCK)).toBe(1);
    expect(s.world.taken[p.id]).toBeUndefined();
  });

  it('unique items never return and are never pruned', () => {
    const s = game();
    takePickup(s, { id: 'i:mag', item: 'mag_dykaren_1', count: 1, unique: true });
    expect(isTaken(s, 'i:mag', s.world.time + RESTOCK * 50)).toBe(true);
    expect(pruneTaken(s, s.world.time + RESTOCK * 50)).toBe(0);
  });

  it('pickup and container ids come from positions and respect the clip', () => {
    const a = new ChunkCtx();
    a.item('tin_can', 1, 2, 3);
    a.decor('kettle', 1, 2, 3.5);
    a.container('desk', 'c_desk', 4, 0, 5);
    const b = new ChunkCtx();
    b.item('tin_can', 1, 2, 3);
    expect(a.pickups[0]!.id).toBe(b.pickups[0]!.id);
    expect(a.pickups[1]!.decor).toBe(true);
    expect(a.containers[0]!.id.startsWith('w:')).toBe(true);
    const c = new ChunkCtx();
    c.clip = { x0: 10, z0: 10, x1: 20, z1: 20 };
    c.item('tin_can', 1, 2, 3);
    c.container('desk', 'c_desk', 4, 0, 5);
    expect(c.pickups.length + c.containers.length).toBe(0);
  });
});

describe('containers', () => {
  it('generic world containers restock after a week, placed ones never', () => {
    const s = game();
    s.world.containers['w:1.0,0.0,1.0'] = { items: [], caps: 0, at: s.world.time };
    s.world.containers['loc:c0'] = { items: [], caps: 0, at: s.world.time };
    expect(containerRestocked(s, 'w:1.0,0.0,1.0')).toBe(false);
    expect(containerRestocked(s, 'w:1.0,0.0,1.0', s.world.time + RESTOCK)).toBe(true);
    expect(s.world.containers['w:1.0,0.0,1.0']).toBeUndefined();
    expect(containerRestocked(s, 'loc:c0', s.world.time + RESTOCK * 9)).toBe(false);
  });

  it('every container kind has a loot table and a name', async () => {
    const { tr } = await import('../src/i18n');
    const tables: Record<string, string> = { crate: 'crate', locker: 'locker', chest: 'crate', safe: 'konsum_safe', ammo: 'c_ammo' };
    for (const k of CONTAINER_KINDS) {
      expect(LOOT_TABLE.has(tables[k] ?? `c_${k}`), k).toBe(true);
      expect(tr(`containers.${k}`), k).not.toBe(`containers.${k}`);
    }
  });
});

describe('tag for search', () => {
  it('flags junk that contains a tagged component', () => {
    const s = game();
    expect(taggedIn(s, 'typewriter')).toEqual([]);
    expect(toggleTag(s, 'spring')).toBe(true);
    expect(taggedIn(s, 'typewriter')).toEqual(['spring']);
    expect(taggedIn(s, 'c_spring')).toEqual(['spring']);
    expect(taggedIn(s, 'tin_can')).toEqual([]);
    expect(tagAll(s, ['spring', 'gears'])).toBe(1);
    expect(taggedIn(s, 'typewriter').sort()).toEqual(['gears', 'spring']);
    expect(toggleTag(s, 'spring')).toBe(false);
    expect(taggedIn(s, 'typewriter')).toEqual(['gears']);
  });
});

describe('magazines', () => {
  it('reading gives the bonus once, for good', () => {
    const s = game();
    const d0 = derive(s);
    expect(readMagazine(s, 'mag_dykaren_1')).toBe('ok');
    expect(readMagazine(s, 'mag_dykaren_1')).toBe('read');
    expect(readMagazine(s, 'tin_can')).toBe('no');
    readMagazine(s, 'mag_dykaren_2');
    readMagazine(s, 'mag_barlast_1');
    const d1 = derive(s);
    expect(oxygenCapacity(d1) - oxygenCapacity(d0)).toBe(16);
    expect(carryCapacityOf(d1) - carryCapacityOf(d0)).toBe(10);
    expect(magazineProgress(s).find((m) => m.series === 'dykaren')).toEqual({ series: 'dykaren', read: 2, of: 3 });
  });

  it('every issue lies in exactly one fixed container', () => {
    const placed = magazinePlacements();
    const issues = MAGAZINES.flatMap((m) => Array.from({ length: m.issues }, (_, n) => `mag_${m.id}_${n + 1}`));
    expect(new Set(placed.values())).toEqual(new Set(issues));
    expect(placed.size).toBe(issues.length);
    for (const id of issues) expect(ITEM.get(id)?.magazine).toBeTruthy();
  });

  it('Skrotbladet sometimes gives an extra component when scrapping', () => {
    const s = game();
    readMagazine(s, 'mag_skrotbladet_1');
    readMagazine(s, 'mag_skrotbladet_2');
    readMagazine(s, 'mag_skrotbladet_3');
    expect(stat(derive(s), 'scrap')).toBeCloseTo(0.3);
    const inv = [{ id: 'typewriter', count: 1 }];
    const out = { extra: 0 };
    expect(scrap(inv, 'typewriter', 0.3, () => 0, out)).toBe(true);
    expect(out.extra).toBe(4); // one per component type
    expect(count(inv, 'c_gears')).toBe(4);
  });
});

describe('loot content', () => {
  it('validates', () => {
    expect(validateContent()).toEqual([]);
  });

  it('every component comes from some junk, and every junk can be found somewhere', () => {
    const junk = ITEMS_LIST.filter((i) => i.category === 'junk');
    for (const c of COMPONENTS) expect(junk.some((j) => j.components?.[c]), c).toBe(true);
    const sources = new Set<string>();
    for (const pool of Object.values(WORLD_LOOT)) for (const e of pool) sources.add(e.item);
    for (const t of LOOT_TABLE.values()) for (const e of [...t.entries, ...(t.guaranteed ?? [])]) sources.add(e.item);
    const lost = junk.filter((j) => !sources.has(j.id)).map((j) => j.id);
    expect(lost).toEqual([]);
  });

  it('world loot picks are deterministic and cover the pool', () => {
    for (const theme of Object.keys(WORLD_LOOT) as LootTheme[]) {
      const seen = new Set<string>();
      for (let i = 0; i < 400; i++) seen.add(pickWorldLoot(theme, (i + 0.5) / 400).item);
      expect(seen.size, theme).toBe(new Set(WORLD_LOOT[theme].map((e) => e.item)).size);
      expect(pickWorldLoot(theme, 0.37, 0.2)).toEqual(pickWorldLoot(theme, 0.37, 0.2));
    }
  });

  it('junk is never worth less than a third of its components (no free money from scrapping)', () => {
    const val = (id: string) => ITEM.get(id)!.value;
    for (const j of ITEMS_LIST.filter((i) => i.category === 'junk' && i.components)) {
      const comp = Object.entries(j.components!).reduce((a, [c, n]) => a + val(`c_${c}`) * n!, 0);
      expect(j.value, j.id).toBeGreaterThanOrEqual(Math.floor(comp / 3));
    }
  });
});
