/** Hackable terminals. Text: terminals.<id>.title, terminals.<id>.<entry>.title / .body */
import type { TerminalDef } from './types';

export const TERMINALS: TerminalDef[] = [
  { id: 'konsum_office', level: 0, entries: ['memo', 'inventory', 'last'], unlocks: { flag: 'konsum_safe_code' } },
  { id: 'lookout_radio', level: 1, entries: ['orders', 'tally', 'kapten'] },
  { id: 'relay_mast', level: 2, entries: ['diag', 'flightlog', 'halcyon'], unlocks: { flag: 'relay_mast_hacked' } },
  { id: 'takbyn_ledger', level: 0, entries: ['ledger', 'rules'] },
];
