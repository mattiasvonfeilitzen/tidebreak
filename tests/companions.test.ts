import { describe, it, expect } from 'vitest';
import { createNewGame, type GameStateData } from '../src/state/GameState';
import { COMPANIONS, AFFINITY_PERK } from '../src/data/companions';
import { FACTIONS } from '../src/data/factions';
import { DIALOGUE, NPC, LOCATION, ITEM, RECIPES } from '../src/data';
import { NPCS } from '../src/data/npcs';
import { changeRep, hostileTo, factionDiscount, standing } from '../src/game/factions';
import { recruit, dismiss, reactTo, adjustAffinity, activeCompanion } from '../src/game/affinity';
import { evalCondition } from '../src/game/rules';
import { companionStats, derive, stat, toxinMul } from '../src/game/stats';
import { doing } from '../src/game/schedule';
import { tr } from '../src/i18n';

const game = (): GameStateData => createNewGame({ name: 'Test', difficulty: 'normal' } as never);

describe('factions', () => {
  it('start where the design puts them', () => {
    const s = game();
    for (const f of FACTIONS) expect(s.factions[f.id], f.id).toBe(f.start);
    expect(standing(s, 'rostkrok')).toBe('hostile');
    expect(standing(s, 'flottan')).toBe('neutral');
  });

  it('gaining favour with one faction costs standing with its rivals', () => {
    const s = game();
    const changes = changeRep(s, 'tidvakt', 30);
    expect(s.factions.tidvakt).toBe(30);
    expect(changes.length).toBeGreaterThan(1);
    for (const rival of Object.keys(FACTIONS.find((f) => f.id === 'tidvakt')!.rivals)) expect(s.factions[rival]).toBeLessThan(FACTIONS.find((f) => f.id === rival)!.start);
    // Losses don't ripple.
    const before = { ...s.factions };
    changeRep(s, 'tidvakt', -10);
    for (const f of FACTIONS) if (f.id !== 'tidvakt') expect(s.factions[f.id]).toBe(before[f.id]);
    changeRep(s, 'flottan', 500);
    expect(s.factions.flottan).toBe(100);
  });

  it('people attack only when hostile; Konsortiet machines only stand down for allies', () => {
    const s = game();
    expect(hostileTo(s, { faction: 'rostkrok', kind: 'human' })).toBe(true);
    expect(hostileTo(s, { faction: 'tidvakt', kind: 'human' })).toBe(false);
    expect(hostileTo(s, { faction: 'creature', kind: 'creature' })).toBe(true);
    s.factions.konsortiet = 40;
    expect(hostileTo(s, { faction: 'konsortiet', kind: 'human' })).toBe(false);
    expect(hostileTo(s, { faction: 'konsortiet', kind: 'machine' })).toBe(true);
    s.factions.konsortiet = 80;
    expect(hostileTo(s, { faction: 'konsortiet', kind: 'machine' })).toBe(false);
  });

  it('allies get better prices, enemies worse', () => {
    const s = game();
    s.factions.flottan = 80;
    expect(factionDiscount(s, 'flottan')).toBeGreaterThan(0);
    expect(factionDiscount(s, 'rostkrok')).toBeLessThan(0);
    expect(factionDiscount(s, undefined)).toBe(0);
  });

  it('every faction has a name and a description', () => {
    for (const f of FACTIONS) {
      expect(tr(`factions.${f.id}`)).not.toBe(`factions.${f.id}`);
      expect(tr(`factionInfo.${f.id}`)).not.toBe(`factionInfo.${f.id}`);
      expect(LOCATION.has(f.home), f.home).toBe(true);
    }
  });
});

describe('companions', () => {
  it('four companions, each with an NPC, a dialogue, a place to be found and barks', () => {
    expect(COMPANIONS.map((c) => c.id).sort()).toEqual(['maren', 'orca', 'rost', 'vera']);
    for (const c of COMPANIONS) {
      expect(NPC.has(c.id)).toBe(true);
      expect(DIALOGUE.has(NPC.get(c.id)!.dialogue)).toBe(true);
      expect(LOCATION.has(c.found.at), c.found.at).toBe(true);
      for (const k of ['like', 'dislike', 'perk', 'leave', 'down', 'up', 'order_attack', 'order_goto', 'order_follow']) expect(tr(`companion.${c.id}.${k}`), `${c.id}.${k}`).not.toBe(`companion.${c.id}.${k}`);
    }
  });

  it('only one travels with you; recruiting another sends the first home', () => {
    const s = game();
    expect(recruit(s, 'rost')).toBe(true);
    expect(activeCompanion(s)).toBe('rost');
    recruit(s, 'maren');
    expect(activeCompanion(s)).toBe('maren');
    expect(s.companions.rost!.recruited).toBe(true);
    expect(s.companions.rost!.active).toBe(false);
    expect(evalCondition(s, { companion: 'rost', is: 'home' })).toBe(true);
    expect(evalCondition(s, { companion: 'maren', is: 'active' })).toBe(true);
    dismiss(s, 'maren');
    expect(activeCompanion(s)).toBe(null);
  });

  it('likes and dislikes move affinity; the perk unlocks for good at the threshold', () => {
    const s = game();
    recruit(s, 'rost');
    const r = reactTo(s, 'greedy');
    expect(r?.delta).toBeGreaterThan(0);
    expect(reactTo(s, 'kill_innocent')!.delta).toBeLessThan(0);
    expect(reactTo(s, 'hack')).toBe(null);
    const up = adjustAffinity(s, 'rost', AFFINITY_PERK);
    expect(up.perk).toBe(true);
    expect(stat(derive(s), 'dmg.melee')).toBeGreaterThan(0);
    dismiss(s, 'rost');
    // The perk stays when they go home; the active bonus doesn't.
    expect(stat(derive(s), 'dmg.melee')).toBeGreaterThan(0);
    expect(companionStats(s).carry ?? 0).toBe(0);
  });

  it('a falling-out makes them leave, and they need making up to before they return', () => {
    const s = game();
    recruit(s, 'vera');
    const r = adjustAffinity(s, 'vera', -60);
    expect(r.left).toBe(true);
    expect(activeCompanion(s)).toBe(null);
    expect(evalCondition(s, { companion: 'vera', is: 'left' })).toBe(true);
    expect(recruit(s, 'vera')).toBe(false);
    adjustAffinity(s, 'vera', 45);
    expect(recruit(s, 'vera')).toBe(true);
  });

  it('Syster Maren makes you immune to toxin once she trusts you', () => {
    const s = game();
    recruit(s, 'maren');
    expect(toxinMul(derive(s))).toBeGreaterThan(0);
    adjustAffinity(s, 'maren', 80);
    expect(toxinMul(derive(s))).toBe(0);
  });

  it('ORCA-7 modules are craftable at the electronics bench and help while ORCA travels with you', () => {
    for (const m of ['orca_mod_armor', 'orca_mod_arc', 'orca_mod_sonar']) {
      expect(ITEM.has(m)).toBe(true);
      expect(RECIPES.find((r) => r.out === m)?.bench).toBe('electronics');
    }
    const s = game();
    recruit(s, 'orca');
    const base = stat(derive(s), 'attr.per');
    s.companions.orca!.mods = ['orca_mod_sonar'];
    expect(stat(derive(s), 'attr.per')).toBe(base + 1);
  });

  it('dialogues route by status and every line has text', () => {
    const s = game();
    for (const c of COMPANIONS) {
      const d = DIALOGUE.get(c.id)!;
      for (const n of d.nodes) {
        expect(tr(`dlg.${d.id}.${n.id}.text`), `${d.id}.${n.id}`).not.toBe(`dlg.${d.id}.${n.id}.text`);
        expect(n.options.length).toBeLessThanOrEqual(4);
        for (const o of n.options) expect(tr(`dlg.${d.id}.${n.id}.${o.id}`), `${d.id}.${n.id}.${o.id}`).not.toBe(`dlg.${d.id}.${n.id}.${o.id}`);
      }
      const start = d.nodes.find((n) => n.id === d.start)!;
      const route = () => start.redirect!.find((r) => evalCondition(s, r.if))?.to;
      expect(route()).toBe('intro');
      recruit(s, c.id);
      expect(route()).toBe('hub');
      s.companions[c.id]!.waiting = true;
      expect(route()).toBe('waiting');
      dismiss(s, c.id);
      expect(route()).toBe('home');
    }
  });
});

describe('NPC schedules', () => {
  const hedda = NPCS.find((n) => n.id === 'hedda')!;
  const tomas = NPCS.find((n) => n.id === 'tomas')!;

  it('sleep at night, eat at meals and work by day', () => {
    expect(doing(hedda, { hour: 2, storm: 0, tide: 'low' })?.activity).toBe('sleep');
    expect(doing(hedda, { hour: 12.5, storm: 0, tide: 'low' })?.activity).toBe('eat');
    expect(doing(hedda, { hour: 10, storm: 0, tide: 'low' })).toEqual({ activity: 'work', at: 'post' });
  });

  it('take shelter in storms and follow the tide', () => {
    expect(doing(tomas, { hour: 10, storm: 0.9, tide: 'high' })?.activity).toBe('shelter');
    expect(doing(tomas, { hour: 10, storm: 0, tide: 'high' })?.at).toBe('dock');
    expect(doing(tomas, { hour: 10, storm: 0, tide: 'low' })?.at).toBe('nets');
  });

  it('every scheduled NPC covers the whole day', () => {
    for (const n of NPCS.filter((x) => x.schedule))
      for (let h = 0; h < 24; h += 0.5) {
        const d = doing(n, { hour: h, storm: 0, tide: 'low' })!;
        const hit = n.schedule!.some((e) => (e.from <= e.to ? h >= e.from && h < e.to : h >= e.from || h < e.to));
        expect(hit, `${n.id} @ ${h}`).toBe(true);
        expect(d.at).toBeTruthy();
      }
  });
});
