/**
 * Collectible magazines – old-world periodicals that survived in drawers and
 * lockers. Each issue read gives its series' bonus once, for good. Issues are
 * placed in fixed containers (game/magazines.ts), so every one can be found.
 * Text: i18n `magazines.<series>.name` / `.bonus`; item names are generated.
 */
import type { StatMods } from './types';

export interface MagazineSeries {
  id: string;
  issues: number;
  /** Bonus per issue read (adds up). */
  per: StatMods;
}

export const MAGAZINES: MagazineSeries[] = [
  { id: 'skrotbladet', issues: 3, per: { scrap: 0.1 } },
  { id: 'dykaren', issues: 3, per: { oxygen: 8 } },
  { id: 'pipans_varld', issues: 3, per: { 'dmg.all': 0.03 } },
  { id: 'rost_ranta', issues: 3, per: { prices: 0.03 } },
  { id: 'barlast', issues: 3, per: { carry: 10 } },
  { id: 'faltlakaren', issues: 3, per: { heal: 0.08 } },
  { id: 'tidvattnet', issues: 3, per: { focusMax: 5 } },
];
