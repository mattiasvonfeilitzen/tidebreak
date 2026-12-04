import { describe, it, expect } from 'vitest';
import { validateContent, weapon, enemy, ITEMS_FOR_TEST } from './helpers';
import { add, remove, count, weight, payComponents, canAfford, componentsAvailable, scrap, rollLoot } from '../src/game/inventory';
import { playerDamage, enemyDamage, maxHp, applyArmor, focusHitChance, xpForLevel, levelForXp } from '../src/game/combat';
import { QuestEngine } from '../src/game/quests';
import { evalCondition, applyEffect, reputation } from '../src/game/rules';
import { createNewGame } from '../src/state/GameState';
import { Rng } from '../src/core/Rng';
import type { RulesEvents } from '../src/game/rules';

const noop: Omit<RulesEvents, 'startQuest' | 'setStage' | 'completeObjective' | 'completeQuest' | 'failQuest'> = {
  item() {},
  caps() {},
  xp() {},
  levelUp() {},
  faction() {},
  event() {},
  spawn() {},
  openTrade() {},
  teleport() {},
  heal() {},
  toxin() {},
  recruit() {},
};

describe('content', () => {
  it('has no broken references', () => {
    expect(validateContent()).toEqual([]);
    expect(ITEMS_FOR_TEST.length).toBeGreaterThan(40);
  });
});

describe('inventory', () => {
  it('stacks, removes and weighs', () => {
    const inv: { id: string; count: number }[] = [];
    add(inv, 'tin_can', 3);
    add(inv, 'tin_can', 2);
    expect(inv.length).toBe(1);
    expect(count(inv, 'tin_can')).toBe(5);
    expect(remove(inv, 'tin_can', 7)).toBe(5);
    expect(inv.length).toBe(0);
    add(inv, 'car_battery', 2);
    expect(weight(inv)).toBe(12);
  });
  it('pays component costs by scrapping junk and keeps leftovers', () => {
    const inv: { id: string; count: number }[] = [];
    add(inv, 'rusty_wrench', 1); // steel 3
    add(inv, 'duct_tape', 1); // glue 1, cloth 1
    expect(componentsAvailable(inv).steel).toBe(3);
    expect(canAfford(inv, { steel: 2, glue: 1 })).toBe(true);
    expect(canAfford(inv, { steel: 4 })).toBe(false);
    expect(payComponents(inv, { steel: 4 })).toBe(false);
    expect(count(inv, 'rusty_wrench')).toBe(1); // nothing consumed on failure
    expect(payComponents(inv, { steel: 2, glue: 1 })).toBe(true);
    expect(count(inv, 'rusty_wrench')).toBe(0);
    expect(count(inv, 'c_steel')).toBe(1); // leftover
    expect(count(inv, 'c_cloth')).toBe(1);
  });
  it('scraps junk into components', () => {
    const inv = [{ id: 'circuit_board', count: 1 }];
    expect(scrap(inv, 'circuit_board')).toBe(true);
    expect(count(inv, 'c_circuitry')).toBe(1);
    expect(scrap(inv, 'circuit_board')).toBe(false);
  });
  it('rolls loot deterministically with guaranteed items', () => {
    const a = rollLoot('raft_chest', new Rng(1));
    expect(count(a.items, 'w_pipe_pistol')).toBe(1);
    expect(a.caps).toBe(40);
    const b1 = rollLoot('crate', new Rng(9)),
      b2 = rollLoot('crate', new Rng(9));
    expect(b1).toEqual(b2);
  });
});

describe('combat', () => {
  const base = { attributes: { str: 1, end: 1, pre: 1, tec: 1, cha: 1, ins: 1 } };
  it('applies attribute scaling, body parts, weakness and armor', () => {
    const pistol = weapon('pipe_pistol');
    const crab = enemy('mudcrab');
    const torso = playerDamage(pistol, base, crab, 'torso', 'normal');
    const head = playerDamage(pistol, base, crab, 'head', 'normal');
    expect(head).toBeGreaterThan(torso * 1.8);
    const skilled = playerDamage(pistol, { attributes: { ...base.attributes, pre: 9 } }, crab, 'torso', 'normal');
    expect(skilled).toBeGreaterThan(torso);
    const drone = enemy('scout_drone');
    const elec = playerDamage(pistol, base, drone, 'torso', 'normal', false, 'electric');
    const bal = playerDamage(pistol, base, drone, 'torso', 'normal');
    expect(elec).toBeGreaterThan(bal * 2);
  });
  it('armor never reduces below 20 %', () => {
    expect(applyArmor(10, 100)).toBe(2);
    expect(applyArmor(10, 3)).toBe(7);
  });
  it('electric damage hurts more when standing in water', () => {
    expect(enemyDamage(10, 'electric', 0, 'normal', true)).toBeGreaterThan(enemyDamage(10, 'electric', 0, 'normal', false));
    expect(enemyDamage(10, 'ballistic', 0, 'hard', false)).toBe(15);
  });
  it('toxin eats max HP but never below 10', () => {
    const m = maxHp(5, 1, 0);
    expect(maxHp(5, 1, 30).effective).toBe(m.base - 30);
    expect(maxHp(1, 1, 999).effective).toBe(10);
  });
  it('focus hit chance falls with distance and part size', () => {
    expect(focusHitChance(5, 5, 'torso', 60)).toBeGreaterThan(focusHitChance(5, 50, 'torso', 60));
    expect(focusHitChance(5, 10, 'head', 60)).toBeLessThan(focusHitChance(5, 10, 'torso', 60));
  });
  it('xp curve is monotonic and invertible', () => {
    for (let l = 1; l < 30; l++) {
      expect(xpForLevel(l + 1)).toBeGreaterThan(xpForLevel(l));
      expect(levelForXp(xpForLevel(l))).toBe(l);
    }
  });
});

describe('quests', () => {
  function engine() {
    const s = createNewGame({ name: 'T' });
    const log: string[] = [];
    const q = new QuestEngine(
      s,
      {
        started: (id) => log.push(`start ${id}`),
        stage: (id, n) => log.push(`stage ${id} ${n}`),
        objective: (id, o) => log.push(`obj ${id} ${o}`),
        completed: (id) => log.push(`done ${id}`),
        failed: (id) => log.push(`fail ${id}`),
      },
      noop,
    );
    return { s, q, log };
  }
  it('runs the prologue through all stages', () => {
    const { s, q, log } = engine();
    q.start('mq01_flotten');
    expect(s.quests.mq01_flotten!.stage).toBe(10);
    // Closing the talk without the dialogue's choice is not enough: Ilse's dialogue completes it.
    q.onTalk('ilse');
    expect(s.quests.mq01_flotten!.stage).toBe(10);
    q.completeObjective('mq01_flotten', 'talk_ilse');
    expect(s.quests.mq01_flotten!.stage).toBe(20);
    add(s.inventory, 'ilse_toolkit');
    q.onInventoryChanged();
    expect(s.quests.mq01_flotten!.stage).toBe(30);
    q.onPosition(-110, 150, 0, (t) => (t === 'family_raft' ? [-110, 0, 150] : null));
    expect(s.quests.mq01_flotten!.stage).toBe(40);
    q.onKill('prologue_drones');
    q.onKill('prologue_drones');
    expect(s.quests.mq01_flotten!.stage).toBe(40);
    q.onKill('prologue_drones');
    expect(s.quests.mq01_flotten!.stage).toBe(50);
    expect(s.world.flags.prologue_fight_done).toBe(true);
    q.onPosition(66, 22, 10, (t) => (t === 'takbyn' ? [66, 10, 22] : null));
    expect(s.quests.mq01_flotten!.status).toBe('completed');
    // reward starts the next quest
    expect(s.quests.mq02_takbyn?.status).toBe('active');
    expect(log).toContain('done mq01_flotten');
  });
  it('optional objectives do not block and build objectives count', () => {
    const { s, q } = engine();
    q.start('mq02_takbyn');
    q.completeObjective('mq02_takbyn', 'talk_hedda');
    q.onBuild('bed_simple');
    expect(s.quests.mq02_takbyn!.stage).toBe(20);
    q.onBuild('rain_collector');
    expect(s.quests.mq02_takbyn!.stage).toBe(30);
  });
  it('evaluates conditions and effects', () => {
    const s = createNewGame({ name: 'T' });
    expect(evalCondition(s, { flag: 'x' })).toBe(false);
    applyEffect(s, { setFlag: 'x', value: 3 }, { ...noop } as RulesEvents);
    expect(evalCondition(s, { flag: 'x', gte: 2 })).toBe(true);
    expect(evalCondition(s, { not: { flag: 'x' } })).toBe(false);
    expect(evalCondition(s, { attr: 'cha', gte: 1 })).toBe(true);
    expect(evalCondition(s, { any: [{ caps: 9999 }, { level: 1 }] })).toBe(true);
    expect(reputation(-50)).toBe('hostile');
    expect(reputation(80)).toBe('allied');
  });
});
