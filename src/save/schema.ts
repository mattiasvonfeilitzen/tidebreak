/**
 * Versioned save format with forward migrations.
 *
 * To change the save format:
 *  1. bump SAVE_VERSION,
 *  2. append a migration that converts version N-1 → N,
 *  3. add a test in tests/save.test.ts.
 * Old saves are migrated step by step on load.
 */
import { createNewGame, newBoat, newWeather, type GameStateData } from '../state/GameState';

export const SAVE_VERSION = 5;

export interface SaveMeta {
  slot: string;
  label: string;
  playerName: string;
  level: number;
  zone: string;
  playtime: number;
  savedAt: number;
  difficulty: string;
}

export interface SaveFile {
  format: 'tidebreak-save';
  version: number;
  meta: SaveMeta;
  game: GameStateData;
}

type AnySave = { version: number; [k: string]: unknown };
type Migration = (old: AnySave) => AnySave;

/**
 * migrations[i] converts version i → i+1.
 * v0 was the pre-release prototype layout: flat `{ version: 0, name, pos, hp, time }`.
 */
export const migrations: Migration[] = [
  (old) => {
    const o = old as AnySave & { name?: string; pos?: [number, number, number]; hp?: number; time?: number; savedAt?: number };
    return {
      format: 'tidebreak-save',
      version: 1,
      meta: {
        slot: 'imported',
        label: 'Migrerad',
        playerName: o.name ?? 'Bärgare',
        level: 1,
        zone: 'kransjon',
        playtime: 0,
        savedAt: o.savedAt ?? Date.now(),
        difficulty: 'normal',
      },
      game: legacyGame(o.name ?? 'Bärgare', o.pos ?? [0, 2, 0], o.hp ?? 100, o.time ?? 6 * 3600),
    };
  },
  // v1 → v2: loaded magazines per weapon and typed settlement layouts.
  (old) => {
    const o = old as AnySave & { game: GameStateData };
    const g = o.game as GameStateData & { equipped: Partial<GameStateData['equipped']> };
    g.equipped.mags ??= {};
    g.world.containers ??= {};
    const sets = (g.settlements ?? {}) as Record<string, unknown>;
    for (const k of Object.keys(sets)) {
      const v = sets[k] as Partial<{ objects: unknown[]; nextUid: number }> | null;
      if (!v || !Array.isArray(v.objects)) sets[k] = { objects: [], nextUid: 1 };
    }
    g.settlements = sets as GameStateData['settlements'];
    return { ...o, version: 2, game: g };
  },
  // v2 → v3 (phase 2 RPG systems): buffs, vendors, unlocked locks, and the
  // equipped weapon becomes a tagged inventory stack (so mods follow the instance).
  (old) => {
    const o = old as AnySave & { game: GameStateData };
    const g = o.game;
    g.player.buffs ??= [];
    g.world.unlocked ??= [];
    g.world.vendors ??= {};
    g.equipped.armor = {};
    const w = g.equipped.weapon;
    if (w) {
      const st = g.inventory.find((x) => x.id === w);
      if (st) {
        if (st.count > 1) {
          st.count--;
          g.inventory.push({ id: w, count: 1, eq: 'weapon' });
        } else st.eq = 'weapon';
      }
    }
    return { ...o, version: 3, game: g };
  },
  // v3 → v4 (phase 3 world): interiors, weather, the boat and salvaged wrecks.
  (old) => {
    const o = old as AnySave & { game: GameStateData };
    const g = o.game;
    g.world.interior ??= null;
    g.world.weather ??= newWeather(g.world.time);
    g.world.salvaged ??= [];
    g.boat ??= newBoat();
    return { ...o, version: 4, game: g };
  },
  // v4 → v5 (phase 9 loot): picked-up world items, tagged components, magazines read.
  (old) => {
    const o = old as AnySave & { game: GameStateData };
    const g = o.game;
    g.world.taken ??= {};
    g.player.tagged ??= [];
    g.player.read ??= [];
    return { ...o, version: 5, game: g };
  },
];

function legacyGame(name: string, pos: [number, number, number], hp: number, time: number): GameStateData {
  const g = createNewGame({ name });
  g.player.pos = pos;
  g.player.hp = hp;
  g.world.time = time;
  // v1 shape (the v1→v2 migration adds the newer fields).
  delete (g.equipped as Partial<GameStateData['equipped']>).mags;
  delete (g.world as Partial<GameStateData['world']>).containers;
  delete (g.world as Partial<GameStateData['world']>).unlocked;
  delete (g.world as Partial<GameStateData['world']>).vendors;
  delete (g.player as Partial<GameStateData['player']>).buffs;
  delete (g.world as Partial<GameStateData['world']>).interior;
  delete (g.world as Partial<GameStateData['world']>).weather;
  delete (g.world as Partial<GameStateData['world']>).salvaged;
  delete (g as Partial<GameStateData>).boat;
  delete (g.world as Partial<GameStateData['world']>).taken;
  delete (g.player as Partial<GameStateData['player']>).tagged;
  delete (g.player as Partial<GameStateData['player']>).read;
  return g;
}

export class SaveError extends Error {}

/** Validate shape and migrate any supported older version to SAVE_VERSION. */
export function migrate(raw: unknown): SaveFile {
  if (!raw || typeof raw !== 'object') throw new SaveError('not an object');
  let data = raw as AnySave;
  if (typeof data.version !== 'number') throw new SaveError('missing version');
  if (data.version > SAVE_VERSION) throw new SaveError(`save version ${data.version} is newer than game (${SAVE_VERSION})`);
  while (data.version < SAVE_VERSION) {
    const m = migrations[data.version];
    if (!m) throw new SaveError(`no migration from version ${data.version}`);
    data = m(data);
  }
  const f = data as unknown as SaveFile;
  if (f.format !== 'tidebreak-save') throw new SaveError('wrong format tag');
  if (!f.game?.player || !Array.isArray(f.game.inventory)) throw new SaveError('corrupt game state');
  return f;
}
