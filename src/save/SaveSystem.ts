/**
 * Save slots in IndexedDB, plus JSON export/import.
 * Slot ids: 'auto', 'quick', 'slot1'..'slotN'. Each record is a full SaveFile;
 * a separate index is unnecessary because metadata is small and slots are few.
 */
import type { GameStateData } from '../state/GameState';
import { KvStore } from './idb';
import { migrate, SAVE_VERSION, type SaveFile, type SaveMeta } from './schema';

export const MANUAL_SLOTS = 6;
export const SLOT_IDS = ['auto', 'quick', ...Array.from({ length: MANUAL_SLOTS }, (_, i) => `slot${i + 1}`)];

export class SaveSystem {
  constructor(private kv: KvStore = new KvStore('tidebreak', 'saves')) {}

  build(slot: string, label: string, game: GameStateData): SaveFile {
    return {
      format: 'tidebreak-save',
      version: SAVE_VERSION,
      meta: {
        slot,
        label,
        playerName: game.player.name,
        level: game.player.level,
        zone: game.player.zone,
        playtime: Math.round(game.stats.playtime),
        savedAt: Date.now(),
        difficulty: game.difficulty,
      },
      // Deep copy so later mutation of live state can't corrupt the stored save.
      game: structuredClone(game),
    };
  }

  async save(slot: string, label: string, game: GameStateData): Promise<SaveMeta> {
    const file = this.build(slot, label, game);
    await this.kv.set(slot, file);
    return file.meta;
  }

  async load(slot: string): Promise<SaveFile | null> {
    const raw = await this.kv.get<unknown>(slot);
    if (!raw) return null;
    const file = migrate(raw);
    if (file.version !== (raw as SaveFile).version) await this.kv.set(slot, file); // persist migration
    return file;
  }

  async list(): Promise<SaveMeta[]> {
    const out: SaveMeta[] = [];
    for (const key of await this.kv.keys()) {
      try {
        const f = await this.load(key);
        if (f) out.push({ ...f.meta, slot: key });
      } catch {
        /* skip corrupt slot */
      }
    }
    return out.sort((a, b) => b.savedAt - a.savedAt);
  }

  delete(slot: string): Promise<void> {
    return this.kv.delete(slot);
  }

  async latest(): Promise<SaveMeta | null> {
    return (await this.list())[0] ?? null;
  }

  async exportJson(slot: string): Promise<string> {
    const f = await this.load(slot);
    if (!f) throw new Error('empty slot');
    return JSON.stringify(f, null, 1);
  }

  /** Parse, migrate and store an exported save into `slot`. */
  async importJson(json: string, slot: string): Promise<SaveMeta> {
    const file = migrate(JSON.parse(json));
    file.meta.slot = slot;
    await this.kv.set(slot, file);
    return file.meta;
  }
}
