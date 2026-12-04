import type { QuestDef, DialogueDef, PlacementDef, NpcDef, ItemDef, Condition } from '../types';

/** A self-contained piece of story content: its quests, dialogues, world placements, NPCs and quest items. */
export interface StoryModule {
  quests: QuestDef[];
  dialogues: DialogueDef[];
  placements: PlacementDef[];
  npcs: NpcDef[];
  items: ItemDef[];
  /**
   * Epilogue lines about this module's side stories, shown after the ending's
   * own slides when the condition holds. Text: `endings.extra.<id>`.
   */
  epilogue?: { id: string; if: Condition }[];
}
