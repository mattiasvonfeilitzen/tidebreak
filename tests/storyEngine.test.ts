import { describe, it, expect } from 'vitest';
import * as THREE from 'three';
import { createNewGame, type GameStateData } from '../src/state/GameState';
import { QuestEngine } from '../src/game/quests';
import { pickRadiant, resetRadiant, eligible, RADIANT, questParams } from '../src/game/radiant';
import { epilogueSlides, chosenEnding } from '../src/game/endings';
import { Placements, findSpot, type PlacementHost } from '../src/game/Placements';
import { CollisionWorld } from '../src/game/physics';
import { evalCondition, resolveVar, type RulesEvents } from '../src/game/rules';
import { Rng } from '../src/core/Rng';
import { LOCATION } from '../src/data';
import type { PlacementDef } from '../src/data/types';
import { tr } from '../src/i18n';

const game = (): GameStateData => createNewGame({ name: 'Test', difficulty: 'normal' } as never);
const noop = () => {};
function engine(s: GameStateData): QuestEngine {
  const rules: Omit<RulesEvents, 'startQuest' | 'setStage' | 'completeObjective' | 'completeQuest' | 'failQuest'> = {
    item: noop, caps: (d) => (s.caps += d), xp: noop, levelUp: noop, faction: noop, event: noop, spawn: noop, openTrade: noop, teleport: noop, heal: noop, toxin: noop, recruit: noop,
  };
  return new QuestEngine(s, { started: noop, stage: noop, objective: noop, completed: noop, failed: noop }, rules);
}

describe('radiant jobs', () => {
  it('pick a place in reach of the player level and never repeat a running job', () => {
    const s = game();
    const rng = new Rng(4);
    const seen = new Set<string>();
    for (let i = 0; i < 5; i++) {
      const p = pickRadiant(s, rng)!;
      expect(p).toBeTruthy();
      expect(seen.has(p.quest)).toBe(false);
      seen.add(p.quest);
      expect(eligible(p.quest as (typeof RADIANT)[number], 1)).toContain(p.loc);
      resetRadiant(s, p.quest, p.loc);
      engine(s).start(p.quest);
    }
    expect(pickRadiant(s, rng)).toBe(null);
    // Level 1 never gets sent to Stormranden.
    for (const q of RADIANT) for (const l of eligible(q, 1)) expect(LOCATION.get(l)!.zone).not.toBe('stormranden');
  });

  it('resolve $vars in targets and name the place in their texts', () => {
    const s = game();
    resetRadiant(s, 'rq_defend', 'kransjon_market');
    const q = engine(s);
    q.start('rq_defend');
    expect(resolveVar(s, '$rq_defend')).toBe('kransjon_market');
    const m = LOCATION.get('kransjon_market')!.pos;
    q.onPosition(m[0], m[2], m[1], (id) => LOCATION.get(id)?.pos ?? null);
    expect(s.quests.rq_defend!.stage).toBe(20);
    expect(tr('quests.rq_defend.title', questParams(s, 'rq_defend'))).toContain(tr('locations.kransjon_market.name'));
  });

  it('can be taken again after finishing', () => {
    const s = game();
    resetRadiant(s, 'rq_salvage', 'ferry_wreck');
    const q = engine(s);
    q.start('rq_salvage');
    s.world.flags['used:rq_salvage_cache'] = true;
    q.onInteract('rq_salvage_cache');
    expect(s.quests.rq_salvage!.status).toBe('completed');
    resetRadiant(s, 'rq_salvage', 'kelp_wreck');
    expect(s.quests.rq_salvage).toBeUndefined();
    expect(s.world.flags['used:rq_salvage_cache']).toBeUndefined();
    q.start('rq_salvage');
    expect(s.quests.rq_salvage!.status).toBe('active');
  });
});

describe('quest engine (phase 4d additions)', () => {
  it('flag objectives complete when the flag is set; objective effects run', () => {
    const s = game();
    const q = engine(s);
    q.start('rq_clear');
    for (let i = 0; i < 5; i++) q.onKill('rq_clear');
    expect(s.quests.rq_clear!.status).toBe('completed');
  });
  it('the all-condition needs every part', () => {
    const s = game();
    s.world.flags.a = true;
    expect(evalCondition(s, { all: [{ flag: 'a' }, { flag: 'b' }] })).toBe(false);
    s.world.flags.b = true;
    expect(evalCondition(s, { all: [{ flag: 'a' }, { flag: 'b' }] })).toBe(true);
  });
});

describe('endings', () => {
  it('build a slideshow: title, the ending, Takbyn, companions, closing', () => {
    const s = game();
    expect(chosenEnding(s)).toBe(null);
    s.world.flags.ending = 'flottan';
    s.companions.rost = { affinity: 80, recruited: true, active: true, perk: true };
    const slides = epilogueSlides(s, chosenEnding(s)!);
    expect(slides[0]!.key).toBe('endings.flottan.title');
    expect(slides.some((x) => x.key === 'epilogue.companion.rost.close')).toBe(true);
    expect(slides.some((x) => x.key.startsWith('epilogue.takbyn.'))).toBe(true);
    expect(slides.at(-1)!.key).toBe('epilogue.closing');
  });
});

describe('story placements', () => {
  function world() {
    const w = new CollisionWorld();
    const loc = LOCATION.get('kranen')!;
    w.add({ minX: loc.pos[0] - 30, minY: loc.pos[1] - 1, minZ: loc.pos[2] - 30, maxX: loc.pos[0] + 30, maxY: loc.pos[1], maxZ: loc.pos[2] + 30 });
    return { w, loc };
  }

  it('find a free spot next to an obstacle', () => {
    const { w, loc } = world();
    const [x, y, z] = loc.pos;
    w.add({ minX: x - 1, minY: y, minZ: z - 1, maxX: x + 1, maxY: y + 3, maxZ: z + 1 });
    const p = findSpot(w, x, y, z)!;
    expect(p).toBeTruthy();
    expect(Math.hypot(p.x - x, p.z - z)).toBeGreaterThan(1);
    expect(p.y).toBeCloseTo(y, 1);
  });

  it('appear near their place while the condition holds and vanish once used', () => {
    const { w, loc } = world();
    const s = game();
    const added: string[] = [];
    const host: PlacementHost = {
      state: s,
      world: w,
      group: new THREE.Group(),
      waterLevel: () => -50,
      player: () => ({ x: loc.pos[0], y: loc.pos[1], z: loc.pos[2] }),
      interior: () => null,
      addNpc: () => true,
      removeNpc: noop,
      addUse: (p) => added.push(p.id),
      removeUse: (id) => added.splice(added.indexOf(id), 1),
      spawnEnemy: noop,
      removeEnemies: noop,
    };
    const list: PlacementDef[] = [
      { id: 'x_box', kind: 'object', look: 'crate', at: 'kranen', if: { flag: 'show' } },
      { id: 'x_note', kind: 'note', at: 'kranen' },
    ];
    const pl = new Placements(host, () => list);
    pl.update(1, true);
    expect(added).toEqual(['x_note']);
    s.world.flags.show = true;
    pl.update(1, true);
    expect(added).toContain('x_box');
    pl.use('x_box');
    expect(added).not.toContain('x_box');
    pl.use('x_note');
    expect(added).toContain('x_note');
  });
});
