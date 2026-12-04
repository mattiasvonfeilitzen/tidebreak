/**
 * Story content, split into modules so the main story, faction lines and
 * side quests can grow independently. The registry (data/index.ts) merges
 * them into QUESTS / DIALOGUES / NPCS / ITEMS / PLACEMENTS.
 */
import type { StoryModule } from './types';
import { story as main } from './main';
import { story as factions } from './factions';
import { story as sideA } from './sideA';
import { story as sideB } from './sideB';
import { story as radiant } from './radiant';
import { story as settlements } from './settlements';

export const STORY: StoryModule[] = [main, factions, sideA, sideB, radiant, settlements];
const all = <K extends keyof StoryModule>(k: K): StoryModule[K] => STORY.flatMap((m) => m[k] as never[]) as StoryModule[K];
export const STORY_QUESTS = all('quests');
export const STORY_DIALOGUES = all('dialogues');
export const STORY_PLACEMENTS = all('placements');
export const STORY_NPCS = all('npcs');
export const STORY_ITEMS = all('items');
export const STORY_EPILOGUE = STORY.flatMap((m) => m.epilogue ?? []);
