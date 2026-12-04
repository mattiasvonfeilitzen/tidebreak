import { describe, expect, it } from 'vitest';
import { analyse, craftLoops, median, timeToDie, timeToKill, weaponTier, zoneIncome } from '../src/tools/balance';
import { levelScale, playerArmor } from '../src/game/combat';
import { ENEMY, WEAPON, ZONE } from '../src/data';

const r = analyse();
const WEAPONS = [...WEAPON.values()].filter((w) => w.class !== 'thrown');

describe('balance: formulas', () => {
  it('player armour scales with the size of the hit and never drops below 20 %', () => {
    expect(playerArmor(10, 0)).toBe(10);
    expect(playerArmor(10, 1000)).toBe(2);
    expect(playerArmor(10, 10)).toBe(5);
    // Armour helps more against small hits than big ones (relative).
    expect(playerArmor(6, 20) / 6).toBeLessThan(playerArmor(60, 20) / 60);
    for (let a = 0; a < 80; a += 5) expect(playerArmor(30, a + 5)).toBeLessThanOrEqual(playerArmor(30, a));
  });

  it('enemies grow with level, bosses do not', () => {
    expect(levelScale(1)).toBe(1);
    expect(levelScale(21)).toBeCloseTo(1.6);
    expect(levelScale(30, true)).toBe(1);
  });
});

describe('balance: curves', () => {
  it('better weapons hit harder (median DPS rises with tier)', () => {
    const tiers = [1, 2, 3, 4].map((t) => median(r.weapons.filter((w) => w.tier === t).map((w) => w.dps)));
    for (let i = 1; i < tiers.length; i++) expect(tiers[i]!).toBeGreaterThan(tiers[i - 1]!);
  });

  it('regular enemies die in seconds to late weapons, bosses take a fight', () => {
    const late = new Set(r.weapons.filter((w) => w.tier >= 3).map((w) => w.id));
    const early = new Set(r.weapons.filter((w) => w.tier <= 2).map((w) => w.id));
    for (const th of r.threat) {
      // Bosses against what the player carries by then; others against late weapons.
      const kit = th.boss && th.level < 12 ? early : late;
      const ttk = median(r.ttk.filter((x) => x.enemy === th.enemy && kit.has(x.weapon)).map((x) => x.seconds));
      if (th.boss) {
        expect(ttk, th.enemy).toBeGreaterThan(15);
        expect(ttk, th.enemy).toBeLessThan(75);
      } else expect(ttk, th.enemy).toBeLessThan(20);
    }
  });

  it('no regular enemy shreds a same-level player, and together they are a threat', () => {
    const regular = r.threat.filter((x) => !x.boss && Number.isFinite(x.seconds));
    for (const th of regular) expect(th.seconds, th.enemy).toBeGreaterThan(8);
    const m = median(regular.map((x) => x.seconds));
    expect(m).toBeGreaterThan(10);
    expect(m).toBeLessThan(40);
  });

  it('the first zone is fair at level 1 with a starter weapon', () => {
    const z = ZONE.get('kransjon')!;
    const starters = WEAPONS.filter((w) => weaponTier(w) === 1);
    for (const { id } of z.enemies) {
      const e = ENEMY.get(id)!;
      expect(timeToDie(e, 1), id).toBeGreaterThan(10);
      expect(median(starters.map((w) => timeToKill(w, e, 1))), id).toBeLessThan(3);
    }
  });

  it('the story and the placed enemies carry the player to the last zone, not past the cap', () => {
    const last = Math.max(...[...ZONE.values()].map((z) => z.levelRange[0]));
    expect(r.xp.level).toBeGreaterThanOrEqual(last);
    expect(r.xp.level).toBeLessThanOrEqual(35);
  });

  it('every zone pays something for clearing it', () => {
    for (const z of ZONE.values()) expect(zoneIncome(z.id), z.id).toBeGreaterThan(200);
  });

  it('there is no buy–craft–sell money loop', () => {
    expect(craftLoops()).toEqual([]);
  });
});
