/**
 * Weapon and armor mods. A weapon item stack stores `mods: { slot: modId }`;
 * an empty slot means the stock part. Mods are installed at a bench and cost
 * components; better mods need Vapensmed (gunsmith) / Rustningssmed (armorer)
 * and sometimes Elektriker. Text: mods.<id>.name / mods.<id>.desc.
 *
 * `visual` names the part the weapon assembler (render/weapons) builds for
 * the mod; every weapon mod has one, so each mod shows on the gun.
 */
import type { ModDef } from './types';

const PIPE = ['pipe_pistol'];
const HARP = ['harpoon_gun'];
const HOOK = ['boathook'];
const ARMOR = ['head', 'chest', 'arm', 'leg'];

export const MODS: ModDef[] = [
  // ------------------------------------------------------------ pipe pistol
  { id: 'pp_rec_calibrated', kind: 'weapon', slot: 'receiver', fits: PIPE, weapon: { damageMul: 1.2 }, cost: { steel: 3, glue: 1, spring: 1 }, visual: 'calibratedReceiver' },
  { id: 'pp_rec_hardened', kind: 'weapon', slot: 'receiver', fits: PIPE, weapon: { damageMul: 1.4, rateMul: 0.9 }, cost: { steel: 5, glue: 2, alloy: 1, spring: 1 }, perk: { id: 'gunsmith', rank: 2 }, visual: 'hardenedReceiver' },
  { id: 'pp_rec_auto', kind: 'weapon', slot: 'receiver', fits: PIPE, weapon: { damageMul: 0.8, rateMul: 2.2, mode: 'auto', recoilMul: 0.7 }, cost: { steel: 4, copper: 2, glue: 1, spring: 1, gears: 1 }, perk: { id: 'gunsmith', rank: 1 }, visual: 'autoReceiver' },
  { id: 'pp_bar_long', kind: 'weapon', slot: 'barrel', fits: PIPE, weapon: { rangeMul: 1.4, spreadMul: 0.75, noiseMul: 1.15 }, cost: { steel: 3 }, visual: 'longBarrel' },
  { id: 'pp_bar_ported', kind: 'weapon', slot: 'barrel', fits: PIPE, weapon: { recoilMul: 0.6, rangeMul: 1.15 }, cost: { steel: 4, glue: 1 }, perk: { id: 'gunsmith', rank: 1 }, visual: 'portedBarrel' },
  { id: 'pp_grip_wrapped', kind: 'weapon', slot: 'grip', fits: PIPE, weapon: { spreadMul: 0.85, recoilMul: 0.85 }, cost: { cloth: 2, glue: 1 }, visual: 'wrappedGrip' },
  { id: 'pp_grip_stock', kind: 'weapon', slot: 'grip', fits: PIPE, weapon: { spreadMul: 0.65, recoilMul: 0.6, rateMul: 0.95 }, cost: { wood: 4, steel: 1 }, perk: { id: 'gunsmith', rank: 1 }, visual: 'braceStock' },
  { id: 'pp_mag_large', kind: 'weapon', slot: 'magazine', fits: PIPE, weapon: { magazineAdd: 6 }, cost: { steel: 3, glue: 1, spring: 1 }, visual: 'bigMag' },
  { id: 'pp_mag_quick', kind: 'weapon', slot: 'magazine', fits: PIPE, weapon: { magazineAdd: 4, reloadMul: 0.65 }, cost: { steel: 4, rubber: 1, glue: 1, spring: 1 }, perk: { id: 'gunsmith', rank: 2 }, visual: 'quickMag' },
  { id: 'pp_sight_reflex', kind: 'weapon', slot: 'sight', fits: PIPE, weapon: { spreadMul: 0.8, critAdd: 0.02 }, cost: { glass: 2, copper: 1, circuitry: 1, screws: 1 }, perk: { id: 'gunsmith', rank: 1 }, visual: 'reflex' },
  { id: 'pp_muzzle_suppressor', kind: 'weapon', slot: 'muzzle', fits: PIPE, weapon: { noiseMul: 0.25, damageMul: 0.95, rangeMul: 0.9 }, cost: { steel: 3, rubber: 2, cloth: 1 }, perk: { id: 'gunsmith', rank: 2 }, visual: 'suppressor' },
  { id: 'pp_muzzle_comp', kind: 'weapon', slot: 'muzzle', fits: PIPE, weapon: { recoilMul: 0.55 }, cost: { steel: 2 }, visual: 'compensator' },

  // ------------------------------------------------------------ harpoon gun
  { id: 'hg_rec_highpressure', kind: 'weapon', slot: 'receiver', fits: HARP, weapon: { damageMul: 1.25, speedMul: 1.15 }, cost: { steel: 4, rubber: 2, glue: 1, spring: 1 }, visual: 'highPressure' },
  { id: 'hg_rec_repeater', kind: 'weapon', slot: 'receiver', fits: HARP, weapon: { magazineAdd: 2, reloadMul: 1.3, damageMul: 0.9 }, cost: { steel: 6, aluminium: 3, glue: 2, spring: 1 }, perk: { id: 'gunsmith', rank: 2 }, visual: 'repeater' },
  { id: 'hg_bar_long', kind: 'weapon', slot: 'barrel', fits: HARP, weapon: { speedMul: 1.35, rangeMul: 1.3, spreadMul: 0.8 }, cost: { aluminium: 3, steel: 2 }, perk: { id: 'gunsmith', rank: 1 }, visual: 'longBarrel' },
  { id: 'hg_stock_padded', kind: 'weapon', slot: 'stock', fits: HARP, weapon: { recoilMul: 0.6, spreadMul: 0.85 }, cost: { rubber: 2, cloth: 2, screws: 1 }, visual: 'paddedStock' },
  { id: 'hg_sight_scope', kind: 'weapon', slot: 'sight', fits: HARP, weapon: { spreadMul: 0.6, critAdd: 0.04 }, cost: { glass: 3, aluminium: 1, glue: 1, screws: 1 }, perk: { id: 'gunsmith', rank: 2 }, visual: 'scope' },
  { id: 'hg_tip_barbed', kind: 'weapon', slot: 'muzzle', fits: HARP, weapon: { damageMul: 1.15, critAdd: 0.03 }, cost: { steel: 2 }, visual: 'barbs' },
  { id: 'hg_tip_shock', kind: 'weapon', slot: 'muzzle', fits: HARP, weapon: { damageType: 'electric', damageMul: 1.1 }, cost: { copper: 3, battery: 2, circuitry: 1 }, perk: { id: 'electrician', rank: 1 }, visual: 'shock' },

  // ------------------------------------------------------------ boathook
  { id: 'bh_head_barbed', kind: 'weapon', slot: 'head', fits: HOOK, weapon: { damageMul: 1.25 }, cost: { steel: 3 }, visual: 'barbs' },
  { id: 'bh_head_shock', kind: 'weapon', slot: 'head', fits: HOOK, weapon: { damageType: 'electric', damageMul: 1.2 }, cost: { copper: 4, battery: 2, rubber: 1 }, perk: { id: 'electrician', rank: 1 }, visual: 'shock' },
  { id: 'bh_shaft_long', kind: 'weapon', slot: 'shaft', fits: HOOK, weapon: { reachAdd: 0.6, rateMul: 0.92 }, cost: { aluminium: 3 }, visual: 'longShaft' },
  { id: 'bh_grip_wrapped', kind: 'weapon', slot: 'grip', fits: HOOK, weapon: { rateMul: 1.2 }, cost: { cloth: 2, rubber: 1 }, visual: 'wrappedGrip' },

  // ------------------------------------------------------------ shared gun mods (phase 4 weapons)
  { id: 'g_rec_calibrated', kind: 'weapon', slot: 'receiver', fits: ['rivet_pistol', 'hunting_rifle', 'shotgun', 'smg', 'battle_rifle', 'nail_gun'], weapon: { damageMul: 1.2 }, cost: { steel: 4, glue: 1, spring: 1 }, visual: 'calibratedReceiver' },
  { id: 'g_rec_hardened', kind: 'weapon', slot: 'receiver', fits: ['rivet_pistol', 'hunting_rifle', 'shotgun', 'smg', 'battle_rifle'], weapon: { damageMul: 1.4, rateMul: 0.9 }, cost: { steel: 6, glue: 2, alloy: 1, spring: 1 }, perk: { id: 'gunsmith', rank: 2 }, visual: 'hardenedReceiver' },
  { id: 'g_rec_hairtrigger', kind: 'weapon', slot: 'receiver', fits: ['rivet_pistol', 'hunting_rifle', 'shotgun'], weapon: { rateMul: 1.35 }, cost: { steel: 3, copper: 2, spring: 1, gears: 1 }, perk: { id: 'gunsmith', rank: 1 }, visual: 'hairTrigger' },
  { id: 'e_rec_overcharge', kind: 'weapon', slot: 'receiver', fits: ['plasma_pistol', 'laser_rifle', 'arc_cannon'], weapon: { damageMul: 1.3 }, cost: { copper: 4, circuitry: 2, battery: 1, spring: 1 }, perk: { id: 'electrician', rank: 1 }, visual: 'overcharge' },
  { id: 'e_rec_capacitor', kind: 'weapon', slot: 'receiver', fits: ['plasma_pistol', 'laser_rifle', 'arc_cannon'], weapon: { damageMul: 1.55, rateMul: 0.85 }, cost: { copper: 5, circuitry: 3, fiberoptics: 2, alloy: 1, spring: 1 }, perk: { id: 'electrician', rank: 2 }, visual: 'capacitor' },
  { id: 'g_bar_long', kind: 'weapon', slot: 'barrel', fits: ['rivet_pistol', 'hunting_rifle', 'shotgun', 'smg', 'battle_rifle', 'nail_gun', 'plasma_pistol', 'laser_rifle'], weapon: { rangeMul: 1.4, spreadMul: 0.75, noiseMul: 1.1 }, cost: { steel: 3, aluminium: 1 }, visual: 'longBarrel' },
  { id: 'g_bar_sawn', kind: 'weapon', slot: 'barrel', fits: ['hunting_rifle', 'shotgun', 'smg', 'battle_rifle'], weapon: { rateMul: 1.1, spreadMul: 1.3, rangeMul: 0.75, damageMul: 1.1 }, cost: { steel: 1 }, visual: 'sawnBarrel' },
  { id: 'e_bar_focus', kind: 'weapon', slot: 'barrel', fits: ['arc_cannon'], weapon: { rangeMul: 1.5, damageMul: 0.9 }, cost: { copper: 3, glass: 2, fiberoptics: 1 }, perk: { id: 'electrician', rank: 1 }, visual: 'focusBarrel' },
  { id: 'rl_bar_rifled', kind: 'weapon', slot: 'barrel', fits: ['rocket_launcher'], weapon: { speedMul: 1.4, rangeMul: 1.3, spreadMul: 0.6 }, cost: { steel: 4, aluminium: 3 }, perk: { id: 'gunsmith', rank: 2 }, visual: 'rifledTube' },
  { id: 'g_stock_full', kind: 'weapon', slot: 'stock', fits: ['hunting_rifle', 'shotgun', 'smg', 'battle_rifle', 'laser_rifle'], weapon: { recoilMul: 0.6, spreadMul: 0.7 }, cost: { wood: 4, steel: 1, glue: 1, screws: 1 }, visual: 'fullStock' },
  { id: 'g_stock_recoil', kind: 'weapon', slot: 'stock', fits: ['hunting_rifle', 'shotgun', 'smg', 'battle_rifle'], weapon: { recoilMul: 0.4, spreadMul: 0.65 }, cost: { rubber: 3, aluminium: 2, glue: 1, screws: 1 }, perk: { id: 'gunsmith', rank: 2 }, visual: 'recoilStock' },
  { id: 'g_grip_wrapped', kind: 'weapon', slot: 'grip', fits: ['rivet_pistol', 'plasma_pistol'], weapon: { spreadMul: 0.85, recoilMul: 0.85 }, cost: { cloth: 2, glue: 1 }, visual: 'wrappedGrip' },
  { id: 'g_mag_large', kind: 'weapon', slot: 'magazine', fits: ['rivet_pistol', 'hunting_rifle', 'smg', 'battle_rifle', 'nail_gun'], weapon: { magazineMul: 1.6 }, cost: { steel: 3, glue: 1, spring: 1 }, visual: 'bigMag' },
  { id: 'g_mag_quick', kind: 'weapon', slot: 'magazine', fits: ['rivet_pistol', 'hunting_rifle', 'smg', 'battle_rifle', 'nail_gun'], weapon: { magazineMul: 1.25, reloadMul: 0.65 }, cost: { steel: 4, rubber: 1, glue: 1, spring: 1 }, perk: { id: 'gunsmith', rank: 2 }, visual: 'quickMag' },
  { id: 'g_sight_reflex', kind: 'weapon', slot: 'sight', fits: ['rivet_pistol', 'hunting_rifle', 'smg', 'battle_rifle', 'plasma_pistol', 'laser_rifle'], weapon: { spreadMul: 0.8, critAdd: 0.02 }, cost: { glass: 2, copper: 1, circuitry: 1, screws: 1 }, perk: { id: 'gunsmith', rank: 1 }, visual: 'reflex' },
  { id: 'g_sight_scope', kind: 'weapon', slot: 'sight', fits: ['hunting_rifle', 'battle_rifle', 'laser_rifle', 'rocket_launcher'], weapon: { spreadMul: 0.5, critAdd: 0.05, rangeMul: 1.2 }, cost: { glass: 3, aluminium: 2, glue: 1, screws: 1 }, perk: { id: 'gunsmith', rank: 2 }, visual: 'scope' },
  { id: 'g_muzzle_suppressor', kind: 'weapon', slot: 'muzzle', fits: ['hunting_rifle', 'smg', 'battle_rifle'], weapon: { noiseMul: 0.25, damageMul: 0.95 }, cost: { steel: 3, rubber: 2, cloth: 1 }, perk: { id: 'gunsmith', rank: 2 }, visual: 'suppressor' },
  { id: 'g_muzzle_comp', kind: 'weapon', slot: 'muzzle', fits: ['hunting_rifle', 'smg', 'battle_rifle', 'shotgun'], weapon: { recoilMul: 0.55 }, cost: { steel: 2 }, visual: 'compensator' },
  { id: 'g_muzzle_choke', kind: 'weapon', slot: 'muzzle', fits: ['shotgun'], weapon: { spreadMul: 0.6, rangeMul: 1.2 }, cost: { steel: 2, aluminium: 1 }, perk: { id: 'gunsmith', rank: 1 }, visual: 'choke' },

  // ------------------------------------------------------------ shared melee mods
  { id: 'm_head_serrated', kind: 'weapon', slot: 'head', fits: ['knife', 'machete'], weapon: { damageMul: 1.25 }, cost: { steel: 2 }, visual: 'serrated' },
  { id: 'm_head_shock', kind: 'weapon', slot: 'head', fits: ['knife', 'machete', 'power_fist'], weapon: { damageType: 'electric', damageMul: 1.15 }, cost: { copper: 3, battery: 2, rubber: 1 }, perk: { id: 'electrician', rank: 1 }, visual: 'shock' },
  { id: 'm_head_spiked', kind: 'weapon', slot: 'head', fits: ['power_fist', 'shock_baton'], weapon: { damageMul: 1.3 }, cost: { steel: 4, glue: 1 }, perk: { id: 'brawler', rank: 1 }, visual: 'spikes' },
  { id: 'm_head_overcharge', kind: 'weapon', slot: 'head', fits: ['shock_baton'], weapon: { damageMul: 1.5 }, cost: { copper: 4, battery: 3, circuitry: 1 }, perk: { id: 'electrician', rank: 2 }, visual: 'overchargeHead' },
  { id: 'm_grip_balanced', kind: 'weapon', slot: 'grip', fits: ['knife', 'machete', 'power_fist', 'shock_baton'], weapon: { rateMul: 1.2 }, cost: { cloth: 2, rubber: 1, glue: 1 }, visual: 'balancedGrip' },

  // ------------------------------------------------------------ armor pieces
  { id: 'ar_mat_hardened', kind: 'armor', slot: 'material', fits: ARMOR, armor: { dr: { ballistic: 4 } }, cost: { steel: 2, glue: 1 }, perk: { id: 'armorer', rank: 1 } },
  { id: 'ar_mat_layered', kind: 'armor', slot: 'material', fits: ARMOR, armor: { dr: { ballistic: 7, energy: 3 } }, cost: { steel: 3, aluminium: 2, glue: 2 }, perk: { id: 'armorer', rank: 2 } },
  { id: 'ar_mat_alloy', kind: 'armor', slot: 'material', fits: ARMOR, armor: { dr: { ballistic: 10, energy: 8 } }, cost: { alloy: 1, steel: 2, glue: 2 }, perk: { id: 'armorer', rank: 3 } },
  { id: 'ar_lin_sealed', kind: 'armor', slot: 'lining', fits: ARMOR, armor: { dr: { toxin: 6 } }, cost: { rubber: 2, glue: 1 } },
  { id: 'ar_lin_insulated', kind: 'armor', slot: 'lining', fits: ARMOR, armor: { dr: { electric: 10 } }, cost: { rubber: 3, cloth: 1 }, perk: { id: 'armorer', rank: 1 } },
  { id: 'ar_lin_pockets', kind: 'armor', slot: 'lining', fits: ['chest', 'leg'], armor: { stats: { carry: 10 } }, cost: { cloth: 3, glue: 1 }, perk: { id: 'armorer', rank: 1 } },
  { id: 'ar_lin_padded', kind: 'armor', slot: 'lining', fits: ARMOR, armor: { dr: { energy: 5 }, stats: { limbHeal: 0.1 } }, cost: { cloth: 3, plastic: 1 }, perk: { id: 'armorer', rank: 2 } },
];
