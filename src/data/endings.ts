/**
 * The five endings (one per faction plus Ilse's secret one) and their
 * epilogue slides. Slides show in order when their condition holds; shared
 * slides (settlements, companions) are appended by game/endings.ts.
 * Text: endings.<id>.title, endings.<id>.<slide>.
 */
import type { Condition, EndingDef } from './types';

/** Ilse trusts you (dialogue choices in mq07/mq09, see data/story/main.ts). */
const CLOSE: Condition = { flag: 'ilse_bond', gte: 3 };
const DISTANT: Condition = { not: CLOSE };

export const ENDINGS: EndingDef[] = [
  {
    id: 'flottan',
    slides: [{ id: 's1' }, { id: 's2' }, { id: 's3', if: CLOSE }, { id: 's3b', if: DISTANT }, { id: 's4', if: { flag: 'kaptenen_dod' } }, { id: 's5' }],
  },
  {
    id: 'tidvakt',
    slides: [{ id: 's1' }, { id: 's2' }, { id: 's3', if: CLOSE }, { id: 's3b', if: DISTANT }, { id: 's4', if: { flag: 'mq04_lyssnare_placed' } }, { id: 's5' }],
  },
  {
    id: 'konsortiet',
    slides: [{ id: 's1' }, { id: 's2' }, { id: 's3', if: CLOSE }, { id: 's3b', if: DISTANT }, { id: 's4', if: { flag: 'mq06_vag', eq: 'vald' } }, { id: 's5' }],
  },
  {
    id: 'barn',
    slides: [{ id: 's1' }, { id: 's2' }, { id: 's3', if: CLOSE }, { id: 's3b', if: DISTANT }, { id: 's4', if: { companion: 'maren', is: 'recruited' } }, { id: 's5' }],
  },
  {
    id: 'ilse',
    slides: [{ id: 's1' }, { id: 's2' }, { id: 's3' }, { id: 's4', if: { flag: 'kaptenen_dod' } }, { id: 's4b', if: { not: { flag: 'kaptenen_dod' } } }, { id: 's5' }],
  },
];
