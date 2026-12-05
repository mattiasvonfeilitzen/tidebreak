import { describe, it, expect } from 'vitest';
import { createNewGame, type GameStateData } from '../src/state/GameState';
import { derive, effectiveWeapon, perkAvailability, takePerk, raiseAttribute, carryCapacityOf, oxygenCapacity, validStartAttributes, damageBonus, toxinMul, START_POINTS } from '../src/game/stats';
import { equipWeaponId, wear, takeOff, equippedStack } from '../src/game/equipment';
import { craft, recipeStatus, installMod, modsFor, modSlots } from '../src/game/crafting';
import { buyPrice, sellPrice, vendorState, buy, sell, priceContext } from '../src/game/trade';
import { HackGame, likeness, canAttempt } from '../src/game/hacking';
import { LockPick, canPick } from '../src/game/lockpick';
import { add, count } from '../src/game/inventory';
import { weapon, RECIPE, PERKS, MODS, TERMINALS } from '../src/data';
import { Rng } from '../src/core/Rng';
import { tr, tList } from '../src/i18n';
import { migrate, SAVE_VERSION } from '../src/save/schema';

const game = (): GameStateData => createNewGame({ name: 'Test', attributes: { str: 3, end: 4, pre: 4, tec: 4, cha: 3, ins: 3 } });

describe('perk board', () => {
  it('has 36 perks, 6 per attribute, one per row', () => {
    expect(PERKS.length).toBe(36);
    for (const a of ['str', 'end', 'pre', 'tec', 'cha', 'ins']) {
      const col = PERKS.filter((p) => p.attr === a);
      expect(col.map((p) => p.row).sort()).toEqual([1, 2, 3, 4, 5, 6]);
    }
  });
  it('requires attribute ≥ row, level for ranks, and points', () => {
    const s = game();
    expect(perkAvailability(s, 'gunsmith')).toBe('points');
    s.player.perkPoints = 3;
    expect(takePerk(s, 'gunsmith')).toBe(true); // tec 4 ≥ row 1
    expect(perkAvailability(s, 'gunsmith')).toBe('level'); // rank 2 needs level 10
    expect(perkAvailability(s, 'corephysicist')).toBe('attr'); // row 6 needs tec 6
    s.player.level = 10;
    expect(takePerk(s, 'gunsmith')).toBe(true);
    expect(s.player.perks.gunsmith).toBe(2);
    expect(s.player.perkPoints).toBe(1);
    expect(raiseAttribute(s, 'tec')).toBe(true);
    expect(s.player.attributes.tec).toBe(5);
    expect(raiseAttribute(s, 'tec')).toBe(false); // no points left
  });
  it('perk ranks stack into derived stats', () => {
    const s = game();
    s.player.perks = { packmule: 2, freediver: 1, saltblood: 3 };
    const d = derive(s);
    expect(carryCapacityOf(d)).toBe(150 + 30 + 50);
    expect(oxygenCapacity(d)).toBe(45 + 20 + 15);
    expect(toxinMul(d)).toBeCloseTo((1 - 0.45) * (1 - 0.08));
  });
  it('every perk rank and mod has text', () => {
    for (const p of PERKS) {
      expect(tr(`perks.${p.id}.name`)).not.toBe(`perks.${p.id}.name`);
      p.ranks.forEach((_, i) => expect(tr(`perks.${p.id}.r${i + 1}`)).not.toBe(`perks.${p.id}.r${i + 1}`));
    }
    for (const m of MODS) expect(tr(`mods.${m.id}.name`)).not.toBe(`mods.${m.id}.name`);
    for (const t of TERMINALS) for (const e of t.entries) expect(tr(`terminals.${t.id}.${e}.body`)).not.toBe(`terminals.${t.id}.${e}.body`);
  });
});

describe('character creation', () => {
  it('validates the 21-point budget', () => {
    expect(START_POINTS).toBe(21);
    expect(validStartAttributes({ str: 3, end: 4, pre: 4, tec: 4, cha: 3, ins: 3 })).toBe(true);
    expect(validStartAttributes({ str: 10, end: 7, pre: 1, tec: 1, cha: 1, ins: 1 })).toBe(true);
    expect(validStartAttributes({ str: 11, end: 5, pre: 1, tec: 1, cha: 1, ins: 1 })).toBe(false);
    expect(validStartAttributes({ str: 3, end: 3, pre: 3, tec: 3, cha: 3, ins: 3 })).toBe(false);
  });
});

describe('equipment', () => {
  it('wears apparel per slot and sums resistance', () => {
    const s = game();
    add(s.inventory, 'armor_scrap_arm', 2);
    add(s.inventory, 'armor_plate_chest', 1);
    add(s.inventory, 'flottan_coat', 1);
    const arms = s.inventory.find((x) => x.id === 'armor_scrap_arm')!;
    expect(wear(s, arms)).toBe('armL');
    expect(wear(s, s.inventory.find((x) => x.id === 'armor_scrap_arm' && !x.eq)!)).toBe('armR');
    wear(s, s.inventory.find((x) => x.id === 'armor_plate_chest')!);
    wear(s, s.inventory.find((x) => x.id === 'flottan_coat')!);
    const d = derive(s);
    expect(d.dr.ballistic).toBe(2 + 2 + 12 + 3);
    expect(d.attrs.cha).toBe(4); // coat +1 Karisma
    takeOff(s, equippedStack(s, 'armL')!);
    takeOff(s, equippedStack(s, 'armR')!);
    expect(count(s.inventory, 'armor_scrap_arm')).toBe(2);
    expect(s.inventory.filter((x) => x.id === 'armor_scrap_arm').length).toBe(1); // merged back
  });
  it('equips a single weapon instance', () => {
    const s = game();
    add(s.inventory, 'w_pipe_pistol', 2);
    equipWeaponId(s, 'w_pipe_pistol');
    expect(equippedStack(s, 'weapon')!.count).toBe(1);
    expect(count(s.inventory, 'w_pipe_pistol')).toBe(2);
    equipWeaponId(s, null);
    expect(s.inventory.filter((x) => x.id === 'w_pipe_pistol').length).toBe(1);
  });
});

describe('crafting and mods', () => {
  it('crafts from junk and ingredients, gated by perks', () => {
    const s = game();
    const r = RECIPE.get('r_crab_cooked')!;
    expect(recipeStatus(s, r).ok).toBe(false);
    add(s.inventory, 'crab_meat_raw', 1);
    add(s.inventory, 'driftwood', 1); // 3 wood
    expect(craft(s, r)).toBe(true);
    expect(count(s.inventory, 'crab_cooked')).toBe(1);
    expect(count(s.inventory, 'crab_meat_raw')).toBe(0);
    expect(count(s.inventory, 'c_wood')).toBe(2); // leftover from scrapped driftwood
    const pill = RECIPE.get('r_filter_pill')!;
    add(s.inventory, 'cleaning_fluid', 2);
    add(s.inventory, 'glass_jar', 1);
    expect(recipeStatus(s, pill).perk).toEqual({ id: 'chemist', rank: 1 });
    expect(craft(s, pill)).toBe(false);
    s.player.perks.chemist = 1;
    expect(craft(s, pill)).toBe(true);
    expect(count(s.inventory, 'filter_pill')).toBe(2);
  });
  it('installs a weapon mod on one instance and changes stats', () => {
    const s = game();
    add(s.inventory, 'w_pipe_pistol', 2);
    add(s.inventory, 'rusty_wrench', 2); // 6 steel
    add(s.inventory, 'glue_tube', 1);
    add(s.inventory, 'coil_spring', 1); // receivers need springs (phase 9)
    const st = s.inventory.find((x) => x.id === 'w_pipe_pistol')!;
    expect(modSlots(st)).toContain('receiver');
    expect(modsFor(st, 'receiver').map((m) => m.id)).toContain('pp_rec_calibrated');
    const one = installMod(s, st, 'receiver', 'pp_rec_calibrated')!;
    expect(one.mods).toEqual({ receiver: 'pp_rec_calibrated' });
    expect(s.inventory.filter((x) => x.id === 'w_pipe_pistol').length).toBe(2);
    const base = weapon('pipe_pistol');
    expect(effectiveWeapon(base, one.mods).damage).toBeCloseTo(base.damage * 1.2);
    // Perk-gated mod refused without the perk.
    expect(installMod(s, one, 'muzzle', 'pp_muzzle_suppressor')).toBeNull();
  });
  it('mod and perk bonuses combine', () => {
    const s = game();
    s.player.perks.gunslinger = 2;
    const d = derive(s);
    expect(damageBonus(d, 'pistol', 'ballistic')).toBeCloseTo(0.4);
    const w = effectiveWeapon(weapon('harpoon_gun'), { muzzle: 'hg_tip_shock' }, d);
    expect(w.damageType).toBe('electric');
  });
});

describe('trade', () => {
  it('prices favour Karisma and never allow arbitrage', () => {
    for (let cha = 1; cha <= 15; cha++)
      for (const bonus of [0, 0.24, 0.5]) {
        const c = { cha, bonus };
        expect(sellPrice(100, c)).toBeLessThan(buyPrice(100, c));
      }
    expect(buyPrice(100, { cha: 10, bonus: 0 })).toBeLessThan(buyPrice(100, { cha: 1, bonus: 0 }));
  });
  it('buys, sells and restocks', () => {
    const s = game();
    s.caps = 500;
    const v = vendorState(s, 'bosse');
    expect(v.items.length).toBeGreaterThan(5);
    const c = priceContext(s);
    const idx = v.items.findIndex((x) => x.id === 'salve');
    const before = s.caps;
    expect(buy(s, 'bosse', idx, 1, c)).toBe('ok');
    expect(s.caps).toBeLessThan(before);
    expect(count(s.inventory, 'salve')).toBe(1);
    add(s.inventory, 'ilse_toolkit', 1);
    expect(sell(s, 'bosse', s.inventory.findIndex((x) => x.id === 'ilse_toolkit'), 1, c)).toBe('refused');
    expect(sell(s, 'bosse', s.inventory.findIndex((x) => x.id === 'salve'), 1, c)).toBe('ok');
    const stamp = vendorState(s, 'bosse').restockAt;
    s.world.time = stamp + 1;
    expect(vendorState(s, 'bosse').restockAt).toBeGreaterThan(stamp);
  });
});

describe('hacking', () => {
  it('likeness counts positional matches', () => {
    expect(likeness('BOJAR', 'BOJAR')).toBe(5);
    expect(likeness('BOJAR', 'BOXAR')).toBe(4);
    expect(likeness('AAAAA', 'BBBBB')).toBe(0);
  });
  it('word lists are long enough for every level', () => {
    for (const n of [5, 6, 7, 8]) {
      const words = tList(`hackWords.w${n}` as 'hackWords.w5');
      expect(words.length).toBeGreaterThanOrEqual(30);
      expect(words.every((w) => w.length === n)).toBe(true);
    }
  });
  it('wins with the password and locks after four misses', () => {
    const pool = tList('hackWords.w6');
    const g = new HackGame(pool, 1, 1, new Rng(5));
    expect(g.words.length).toBe(10);
    expect(g.guess(g.password)!.result).toBe('won');
    const g2 = new HackGame(pool, 1, 0, new Rng(9));
    const wrong = g2.words.filter((w) => w !== g2.password);
    for (let i = 0; i < 3; i++) expect(g2.guess(wrong[i]!)!.result).toBe('wrong');
    expect(g2.guess(wrong[3]!)!.result).toBe('locked');
    expect(g2.guess(g2.password)).toBeNull();
  });
  it('hints remove duds, rank gates levels', () => {
    const g = new HackGame(tList('hackWords.w5'), 0, 2, new Rng(3));
    const w = g.hint(new Rng(1));
    expect(w).not.toBe(g.password);
    expect(g.hints).toBe(1);
    expect(canAttempt(2, 1, false)).toBe('no');
    expect(canAttempt(2, 1, true)).toBe('breaker');
    expect(canAttempt(1, 1, false)).toBe('ok');
  });
});

describe('lockpicking', () => {
  it('opens at the sweet spot, strains and breaks elsewhere', () => {
    const lp = new LockPick(1, 1, new Rng(4));
    lp.setAngle(lp.sweet);
    let r = null;
    for (let i = 0; i < 120 && !r; i++) r = lp.update(1 / 60, true);
    expect(r).toBe('open');
    const lp2 = new LockPick(3, 3, new Rng(8));
    lp2.setAngle(lp2.sweet > 90 ? 0 : 180);
    r = null;
    for (let i = 0; i < 200 && !r; i++) r = lp2.update(1 / 60, true);
    expect(r).toBe('broke');
    expect(canPick(2, 1)).toBe(false);
  });
});

describe('save v3', () => {
  it('migrates v2 saves (buffs, vendors, tagged weapon)', () => {
    const g = createNewGame({ name: 'V2' }) as unknown as Record<string, Record<string, unknown>>;
    delete g.player!.buffs;
    delete g.world!.vendors;
    delete g.world!.unlocked;
    (g.inventory as unknown as unknown[]).push({ id: 'w_pipe_pistol', count: 2 });
    g.equipped!.weapon = 'w_pipe_pistol';
    const f = migrate({ format: 'tidebreak-save', version: 2, meta: { slot: 'x' }, game: g });
    expect(f.version).toBe(SAVE_VERSION);
    expect(f.game.player.buffs).toEqual([]);
    expect(f.game.world.vendors).toEqual({});
    expect(f.game.inventory.find((x) => x.eq === 'weapon')?.count).toBe(1);
    expect(count(f.game.inventory, 'w_pipe_pistol')).toBe(2);
  });
});
