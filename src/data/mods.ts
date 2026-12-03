/**
 * Weapon and armor mods. A weapon item stack stores `mods: { slot: modId }`;
 * an empty slot means the stock part. Mods are installed at a bench and cost
 * components; better mods need Vapensmed (gunsmith) / Rustningssmed (armorer)
 * and sometimes Elektriker. Text: mods.<id>.name / mods.<id>.desc.
 */
import type { ModDef } from './types';

const PIPE = ['pipe_pistol'];
const HARP = ['harpoon_gun'];
const HOOK = ['boathook'];
const ARMOR = ['head', 'chest', 'arm', 'leg'];

export const MODS: ModDef[] = [
  // ------------------------------------------------------------ pipe pistol
  { id: 'pp_rec_calibrated', kind: 'weapon', slot: 'receiver', fits: PIPE, weapon: { damageMul: 1.2 }, cost: { steel: 3, glue: 1 }, visual: 'receiver' },
  { id: 'pp_rec_hardened', kind: 'weapon', slot: 'receiver', fits: PIPE, weapon: { damageMul: 1.4, rateMul: 0.9 }, cost: { steel: 5, glue: 2, alloy: 1 }, perk: { id: 'gunsmith', rank: 2 }, visual: 'receiver' },
  { id: 'pp_rec_auto', kind: 'weapon', slot: 'receiver', fits: PIPE, weapon: { damageMul: 0.8, rateMul: 2.2, mode: 'auto', recoilMul: 0.7 }, cost: { steel: 4, copper: 2, glue: 1 }, perk: { id: 'gunsmith', rank: 1 }, visual: 'receiver' },
  { id: 'pp_bar_long', kind: 'weapon', slot: 'barrel', fits: PIPE, weapon: { rangeMul: 1.4, spreadMul: 0.75, noiseMul: 1.15 }, cost: { steel: 3 }, visual: 'longBarrel' },
  { id: 'pp_bar_ported', kind: 'weapon', slot: 'barrel', fits: PIPE, weapon: { recoilMul: 0.6, rangeMul: 1.15 }, cost: { steel: 4, glue: 1 }, perk: { id: 'gunsmith', rank: 1 }, visual: 'longBarrel' },
  { id: 'pp_grip_wrapped', kind: 'weapon', slot: 'grip', fits: PIPE, weapon: { spreadMul: 0.85, recoilMul: 0.85 }, cost: { cloth: 2, glue: 1 } },
  { id: 'pp_grip_stock', kind: 'weapon', slot: 'grip', fits: PIPE, weapon: { spreadMul: 0.65, recoilMul: 0.6, rateMul: 0.95 }, cost: { wood: 4, steel: 1 }, perk: { id: 'gunsmith', rank: 1 }, visual: 'stock' },
  { id: 'pp_mag_large', kind: 'weapon', slot: 'magazine', fits: PIPE, weapon: { magazineAdd: 6 }, cost: { steel: 3, glue: 1 }, visual: 'bigMag' },
  { id: 'pp_mag_quick', kind: 'weapon', slot: 'magazine', fits: PIPE, weapon: { magazineAdd: 4, reloadMul: 0.65 }, cost: { steel: 4, rubber: 1, glue: 1 }, perk: { id: 'gunsmith', rank: 2 }, visual: 'bigMag' },
  { id: 'pp_sight_reflex', kind: 'weapon', slot: 'sight', fits: PIPE, weapon: { spreadMul: 0.8, critAdd: 0.02 }, cost: { glass: 2, copper: 1, circuitry: 1 }, perk: { id: 'gunsmith', rank: 1 }, visual: 'reflex' },
  { id: 'pp_muzzle_suppressor', kind: 'weapon', slot: 'muzzle', fits: PIPE, weapon: { noiseMul: 0.25, damageMul: 0.95, rangeMul: 0.9 }, cost: { steel: 3, rubber: 2, cloth: 1 }, perk: { id: 'gunsmith', rank: 2 }, visual: 'suppressor' },
  { id: 'pp_muzzle_comp', kind: 'weapon', slot: 'muzzle', fits: PIPE, weapon: { recoilMul: 0.55 }, cost: { steel: 2 }, visual: 'compensator' },

  // ------------------------------------------------------------ harpoon gun
  { id: 'hg_rec_highpressure', kind: 'weapon', slot: 'receiver', fits: HARP, weapon: { damageMul: 1.25, speedMul: 1.15 }, cost: { steel: 4, rubber: 2, glue: 1 }, visual: 'receiver' },
  { id: 'hg_rec_repeater', kind: 'weapon', slot: 'receiver', fits: HARP, weapon: { magazineAdd: 2, reloadMul: 1.3, damageMul: 0.9 }, cost: { steel: 6, aluminium: 3, glue: 2 }, perk: { id: 'gunsmith', rank: 2 }, visual: 'bigMag' },
  { id: 'hg_bar_long', kind: 'weapon', slot: 'barrel', fits: HARP, weapon: { speedMul: 1.35, rangeMul: 1.3, spreadMul: 0.8 }, cost: { aluminium: 3, steel: 2 }, perk: { id: 'gunsmith', rank: 1 }, visual: 'longBarrel' },
  { id: 'hg_stock_padded', kind: 'weapon', slot: 'stock', fits: HARP, weapon: { recoilMul: 0.6, spreadMul: 0.85 }, cost: { rubber: 2, cloth: 2 }, visual: 'stock' },
  { id: 'hg_sight_scope', kind: 'weapon', slot: 'sight', fits: HARP, weapon: { spreadMul: 0.6, critAdd: 0.04 }, cost: { glass: 3, aluminium: 1, glue: 1 }, perk: { id: 'gunsmith', rank: 2 }, visual: 'scope' },
  { id: 'hg_tip_barbed', kind: 'weapon', slot: 'muzzle', fits: HARP, weapon: { damageMul: 1.15, critAdd: 0.03 }, cost: { steel: 2 }, visual: 'barbs' },
  { id: 'hg_tip_shock', kind: 'weapon', slot: 'muzzle', fits: HARP, weapon: { damageType: 'electric', damageMul: 1.1 }, cost: { copper: 3, battery: 2, circuitry: 1 }, perk: { id: 'electrician', rank: 1 }, visual: 'shock' },

  // ------------------------------------------------------------ boathook
  { id: 'bh_head_barbed', kind: 'weapon', slot: 'head', fits: HOOK, weapon: { damageMul: 1.25 }, cost: { steel: 3 }, visual: 'barbs' },
  { id: 'bh_head_shock', kind: 'weapon', slot: 'head', fits: HOOK, weapon: { damageType: 'electric', damageMul: 1.2 }, cost: { copper: 4, battery: 2, rubber: 1 }, perk: { id: 'electrician', rank: 1 }, visual: 'shock' },
  { id: 'bh_shaft_long', kind: 'weapon', slot: 'shaft', fits: HOOK, weapon: { reachAdd: 0.6, rateMul: 0.92 }, cost: { aluminium: 3 }, visual: 'longBarrel' },
  { id: 'bh_grip_wrapped', kind: 'weapon', slot: 'grip', fits: HOOK, weapon: { rateMul: 1.2 }, cost: { cloth: 2, rubber: 1 } },

  // ------------------------------------------------------------ armor pieces
  { id: 'ar_mat_hardened', kind: 'armor', slot: 'material', fits: ARMOR, armor: { dr: { ballistic: 4 } }, cost: { steel: 2, glue: 1 }, perk: { id: 'armorer', rank: 1 } },
  { id: 'ar_mat_layered', kind: 'armor', slot: 'material', fits: ARMOR, armor: { dr: { ballistic: 7, energy: 3 } }, cost: { steel: 3, aluminium: 2, glue: 2 }, perk: { id: 'armorer', rank: 2 } },
  { id: 'ar_mat_alloy', kind: 'armor', slot: 'material', fits: ARMOR, armor: { dr: { ballistic: 10, energy: 8 } }, cost: { alloy: 1, steel: 2, glue: 2 }, perk: { id: 'armorer', rank: 3 } },
  { id: 'ar_lin_sealed', kind: 'armor', slot: 'lining', fits: ARMOR, armor: { dr: { toxin: 6 } }, cost: { rubber: 2, glue: 1 } },
  { id: 'ar_lin_insulated', kind: 'armor', slot: 'lining', fits: ARMOR, armor: { dr: { electric: 10 } }, cost: { rubber: 3, cloth: 1 }, perk: { id: 'armorer', rank: 1 } },
  { id: 'ar_lin_pockets', kind: 'armor', slot: 'lining', fits: ['chest', 'leg'], armor: { stats: { carry: 10 } }, cost: { cloth: 3, glue: 1 }, perk: { id: 'armorer', rank: 1 } },
  { id: 'ar_lin_padded', kind: 'armor', slot: 'lining', fits: ARMOR, armor: { dr: { energy: 5 }, stats: { limbHeal: 0.1 } }, cost: { cloth: 3, plastic: 1 }, perk: { id: 'armorer', rank: 2 } },
];
