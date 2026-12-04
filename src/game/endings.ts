/**
 * Epilogue slideshow content: the chosen ending's own slides, then lines on
 * Takbyn, the companions, side stories (data/story `epilogue`) and the
 * HALCYON tapes, and a closing slide. Pure – unit tested.
 */
import { ENDING } from '../data';
import { STORY_EPILOGUE } from '../data/story';
import { COMPANIONS } from '../data/companions';
import type { GameStateData } from '../state/GameState';
import { evalCondition } from './rules';

export interface Slide {
  /** i18n key of the slide text. */
  key: string;
  /** Colour mood: the ending's own, or a neutral one for shared lines. */
  tone: string;
}

export const TAPES = 12;

/** The ending the player chose (world flag `ending`), if any. */
export function chosenEnding(s: GameStateData): string | null {
  const e = s.world.flags.ending;
  return typeof e === 'string' && ENDING.has(e) ? e : null;
}

export function epilogueSlides(s: GameStateData, ending: string): Slide[] {
  const def = ENDING.get(ending);
  if (!def) return [];
  const out: Slide[] = [{ key: `endings.${ending}.title`, tone: ending }];
  for (const sl of def.slides) if (!sl.if || evalCondition(s, sl.if)) out.push({ key: `endings.${ending}.${sl.id}`, tone: ending });
  // Takbyn: how much the player built there.
  const built = s.settlements.takbyn?.objects.length ?? 0;
  out.push({ key: `epilogue.takbyn.${built >= 15 ? 'thriving' : built >= 4 ? 'modest' : 'bare'}`, tone: 'flottan' });
  // Companions the player got to know.
  for (const c of COMPANIONS) {
    const st = s.companions[c.id];
    if (!st?.recruited && !st?.left) continue;
    const mood = st.left && !st.active ? 'left' : st.perk ? 'close' : 'known';
    out.push({ key: `epilogue.companion.${c.id}.${mood}`, tone: 'neutral' });
  }
  for (const x of STORY_EPILOGUE) if (evalCondition(s, x.if)) out.push({ key: `endings.extra.${x.id}`, tone: 'neutral' });
  if (((s.world.flags.halcyon_tapes as number) || 0) >= TAPES) out.push({ key: 'epilogue.tapes', tone: 'neutral' });
  out.push({ key: 'epilogue.closing', tone: ending });
  return out;
}
