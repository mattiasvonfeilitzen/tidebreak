import { describe, it, expect } from 'vitest';
import { createNewGame } from '../src/state/GameState';
import { add, count } from '../src/game/inventory';
import { derive, stat, carryCapacityOf } from '../src/game/stats';
import { findFrame, enter, exit, enterBlock, drainCore, hitPart, installPart, removePart, repairCost, repairPart, installMod, modBlock, sealed, CORE_ITEM } from '../src/game/suit';
import { SUIT_PARTS, SUIT_SLOTS, SUIT_PART, SUIT_MODS } from '../src/data/suit';
import { ITEM } from '../src/data';

const game = () => createNewGame({ name: 'Test' });
const AT: [number, number, number, number] = [0, 0, 0, 0];

describe('deep-sea suit', () => {
  it('has six parts in three marks, each an item, and mods that fit real slots', () => {
    expect(SUIT_PARTS.length).toBe(18);
    for (const p of SUIT_PARTS) expect(ITEM.has(p.id)).toBe(true);
    for (const m of SUIT_MODS) for (const sl of m.slots) expect(SUIT_SLOTS).toContain(sl);
    expect(SUIT_PART.get('suit_m3_torso')!.hp).toBeGreaterThan(SUIT_PART.get('suit_m1_torso')!.hp);
  });

  it('is found with a torso, a helmet and a little charge, and can be entered and left', () => {
    const s = game();
    const st = findFrame(s, AT);
    expect(st.parts.torso).toBeTruthy();
    expect(enterBlock(s)).toBeNull();
    const before = derive(s);
    expect(enter(s)).toBe(true);
    const d = derive(s);
    expect(carryCapacityOf(d)).toBeGreaterThan(carryCapacityOf(before) + 100);
    expect(stat(d, 'safeDepth')).toBeGreaterThan(100);
    expect(d.dr.ballistic).toBeGreaterThan(before.dr.ballistic);
    expect(exit(s, [1, 2, 3, 0])).toBe(true);
    expect(st.at).toEqual([1, 2, 3, 0]);
  });

  it('drains the core faster while swimming and swaps in a spare cell', () => {
    const s = game();
    const st = findFrame(s, AT);
    enter(s);
    st.core = 50;
    drainCore(s, 100, 'idle');
    const idle = 50 - st.core;
    st.core = 50;
    drainCore(s, 100, 'swim');
    expect(50 - st.core).toBeGreaterThan(idle * 3);
    st.core = 0.01;
    expect(drainCore(s, 10, 'move')).toBe('empty');
    add(s.inventory, CORE_ITEM, 1);
    st.core = 0.01;
    expect(drainCore(s, 10, 'move')).toBe('swapped');
    expect(st.core).toBe(100);
    expect(count(s.inventory, CORE_ITEM)).toBe(0);
  });

  it('cannot be entered without a torso or any charge', () => {
    const s = game();
    const st = findFrame(s, AT);
    st.core = 0;
    expect(enterBlock(s)).toBe('core');
    removePart(s, 'torso');
    expect(enterBlock(s)).toBe('torso');
    expect(count(s.inventory, 'suit_m1_torso')).toBe(1);
  });

  it('takes hits on its parts until they break, then the seal is gone', () => {
    const s = game();
    const st = findFrame(s, AT);
    enter(s);
    expect(hitPart(s, 'armL', 10).absorbed).toBe(false); // no arm fitted
    const r = hitPart(s, 'head', 1000);
    expect(r).toEqual({ absorbed: true, broke: true });
    expect(sealed(st)).toBe(false);
    expect(stat(derive(s), 'safeDepth')).toBeLessThan(50);
  });

  it('parts keep their wear as items; repairs cost parts in proportion', () => {
    const s = game();
    const st = findFrame(s, AT);
    st.parts.torso!.hp = SUIT_PART.get('suit_m1_torso')!.hp / 2;
    const cost = repairCost(s, 'torso');
    expect(cost.steel).toBe(2);
    removePart(s, 'torso');
    const stack = s.inventory.find((x) => x.id === 'suit_m1_torso')!;
    expect(stack.condition).toBe(0.5);
    expect(installPart(s, stack)).toBe(true);
    expect(st.parts.torso!.hp).toBe(45);
    add(s.inventory, 'c_steel', 5);
    add(s.inventory, 'c_rubber', 2);
    add(s.inventory, 'c_glue', 2);
    expect(repairPart(s, 'torso')).toBe(true);
    expect(st.parts.torso!.hp).toBe(90);
  });

  it('mods need the right slot, the Rustmästare rank and the parts', () => {
    const s = game();
    findFrame(s, AT);
    expect(modBlock(s, 'head', 'sm_torso_plating')).toBe('slot');
    expect(modBlock(s, 'torso', 'sm_torso_plating')).toBe('perk');
    s.player.perks.armorer = 1;
    expect(modBlock(s, 'torso', 'sm_torso_plating')).toBe('cost');
    add(s.inventory, 'c_steel', 6);
    add(s.inventory, 'c_glue', 2);
    expect(installMod(s, 'torso', 'sm_torso_plating')).toBe(true);
    expect(modBlock(s, 'torso', 'sm_torso_plating')).toBe('installed');
  });
});
