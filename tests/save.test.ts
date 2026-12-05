import 'fake-indexeddb/auto';
import { describe, it, expect, beforeEach } from 'vitest';
import { SaveSystem } from '../src/save/SaveSystem';
import { KvStore } from '../src/save/idb';
import { migrate, SAVE_VERSION, SaveError } from '../src/save/schema';
import { createNewGame } from '../src/state/GameState';

let n = 0;
let saves: SaveSystem;
beforeEach(() => {
  saves = new SaveSystem(new KvStore(`test-${n++}`, 'saves'));
});

describe('SaveSystem', () => {
  it('saves, lists and loads slots', async () => {
    const g = createNewGame({ name: 'Ada' });
    g.player.pos = [1, 2, 3];
    await saves.save('slot1', 'Plats 1', g);
    g.player.name = 'mutated after save';
    const f = await saves.load('slot1');
    expect(f?.game.player.name).toBe('Ada');
    expect(f?.game.player.pos).toEqual([1, 2, 3]);
    expect(f?.version).toBe(SAVE_VERSION);
    const list = await saves.list();
    expect(list.map((m) => m.slot)).toEqual(['slot1']);
  });

  it('round-trips through JSON export/import', async () => {
    const g = createNewGame({ name: 'Bo' });
    g.caps = 999;
    await saves.save('slot2', 'x', g);
    const json = await saves.exportJson('slot2');
    await saves.importJson(json, 'slot3');
    expect((await saves.load('slot3'))?.game.caps).toBe(999);
  });

  it('deletes slots and returns latest', async () => {
    await saves.save('slot1', 'a', createNewGame({ name: 'A' }));
    await new Promise((r) => setTimeout(r, 5));
    await saves.save('slot2', 'b', createNewGame({ name: 'B' }));
    expect((await saves.latest())?.playerName).toBe('B');
    await saves.delete('slot2');
    expect((await saves.latest())?.playerName).toBe('A');
  });
});

describe('migrations', () => {
  it('migrates a v0 prototype save', () => {
    const f = migrate({ version: 0, name: 'Gammal', pos: [5, 6, 7], hp: 40, time: 1000 });
    expect(f.version).toBe(SAVE_VERSION);
    expect(f.game.player.name).toBe('Gammal');
    expect(f.game.player.pos).toEqual([5, 6, 7]);
    expect(f.game.player.hp).toBe(40);
  });
  it('migrates v1 saves to v2 (magazines + settlement layouts)', () => {
    const g = createNewGame({ name: 'V1' }) as unknown as { equipped: Record<string, unknown>; settlements: Record<string, unknown> };
    delete g.equipped.mags;
    g.settlements = { takbyn: { junk: true } };
    const f = migrate({ format: 'tidebreak-save', version: 1, meta: { slot: 'x' }, game: g });
    expect(f.game.equipped.mags).toEqual({});
    expect(f.game.settlements.takbyn).toEqual({ objects: [], nextUid: 1 });
  });

  it('migrates v3 saves through v4 (interiors, weather, boat)', () => {
    const g = createNewGame({ name: 'V3' }) as unknown as { world: Record<string, unknown>; boat?: unknown };
    delete g.world.interior;
    delete g.world.weather;
    delete g.world.salvaged;
    delete g.boat;
    const f = migrate({ format: 'tidebreak-save', version: 3, meta: { slot: 'x' }, game: g });
    expect(f.version).toBe(SAVE_VERSION);
    expect(f.game.world.interior).toBeNull();
    expect(f.game.world.salvaged).toEqual([]);
    expect(f.game.world.weather.storm).toBe(0);
    expect(f.game.boat.upgrades.hull).toBe(0);
    expect(f.game.boat.cargo).toEqual([]);
  });

  it('migrates v4 saves to v5 (picked-up items, tagged components, magazines)', () => {
    const g = createNewGame({ name: 'V4' }) as unknown as { world: Record<string, unknown>; player: Record<string, unknown> };
    delete g.world.taken;
    delete g.player.tagged;
    delete g.player.read;
    const f = migrate({ format: 'tidebreak-save', version: 4, meta: { slot: 'x' }, game: g });
    expect(f.version).toBe(5);
    expect(f.game.world.taken).toEqual({});
    expect(f.game.player.tagged).toEqual([]);
    expect(f.game.player.read).toEqual([]);
  });

  it('rejects garbage and future versions', () => {
    expect(() => migrate(null)).toThrow(SaveError);
    expect(() => migrate({})).toThrow(SaveError);
    expect(() => migrate({ version: SAVE_VERSION + 1 })).toThrow(/newer/);
    expect(() => migrate({ version: SAVE_VERSION, format: 'tidebreak-save' })).toThrow(/corrupt/);
  });
  it('import rejects invalid JSON', async () => {
    await expect(saves.importJson('{nope', 'slot1')).rejects.toThrow();
  });
});
