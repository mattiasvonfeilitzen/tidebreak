/** Merges the story modules' texts (one file per src/data/story module). */
import { text as main } from './main';
import { text as factions } from './factions';
import { text as sideA } from './sideA';
import { text as sideB } from './sideB';
import { text as radiant } from './radiant';
import { text as settlements } from './settlements';

type Text = { quests: object; dlg: object; npcs: object; items: object; story: object; endings?: object };
const mods: Text[] = [main, factions, sideA, sideB, radiant, settlements];
// endings.extra is shared: every module may add its own epilogue lines there.
const merge = (k: keyof Text) => {
  const out = Object.assign({}, ...mods.map((m) => m[k] ?? {})) as Record<string, unknown>;
  if (k === 'endings') out.extra = Object.assign({}, ...mods.map((m) => (m.endings as { extra?: object } | undefined)?.extra ?? {}));
  return out;
};
export const storyText = { quests: merge('quests'), dlg: merge('dlg'), npcs: merge('npcs'), items: merge('items'), story: merge('story'), endings: merge('endings') };
