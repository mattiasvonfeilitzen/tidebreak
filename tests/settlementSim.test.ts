import { describe, it, expect } from 'vitest';
import { createNewGame, type GameStateData } from '../src/state/GameState';
import { add } from '../src/game/inventory';
import { Rng } from '../src/core/Rng';
import { HOUR, DAY } from '../src/game/time';
import {
  ensure,
  isOwned,
  stats,
  tick,
  simulate,
  makeSettler,
  workRate,
  resolveAttack,
  repairAll,
  repairCost,
  collectCaps,
  population,
  assignJob,
  targetHappiness,
  giveRequest,
  settleConflict,
  caravanAt,
  dockPos,
} from '../src/game/settlementSim';
import { BUILDABLE } from '../src/data';

const game = (): GameStateData => createNewGame({ name: 'Test' });
const env = { tideRate: 0.5, storm: 0, present: false };
function place(s: GameStateData, sid: string, b: string, n = 1): void {
  const st = ensure(s, sid);
  for (let i = 0; i < n; i++) st.objects.push({ uid: st.nextUid++, b, x: 0, y: 0, z: 0, rot: 0 });
}

describe('settlement simulation', () => {
  it('Takbyn is the player’s from the start, with its villagers as settlers', () => {
    const s = game();
    expect(isOwned(s, 'takbyn')).toBe(true);
    expect(population(s, 'takbyn')).toBe(4);
    const st = ensure(s, 'takbyn');
    expect(st.settlers).toEqual([]);
    expect(st.food).toBeGreaterThan(0);
  });

  it('settlers eat and drink their stores down when nothing is produced', () => {
    const s = game();
    const st = ensure(s, 'takbyn');
    st.food = 4;
    st.water = 4;
    const rng = new Rng(1);
    for (let h = 0; h < 12; h++) tick(s, 'takbyn', rng, env);
    // 4 settlers × half a day
    expect(st.food).toBeCloseTo(2, 0);
    expect(st.water).toBeCloseTo(2, 0);
    for (let h = 0; h < 24; h++) tick(s, 'takbyn', rng, env);
    expect(st.food).toBe(0);
    expect(st.log.some((e) => e.key === 'hungry')).toBe(true);
  });

  it('production, beds and decor raise happiness; hunger lowers it', () => {
    const s = game();
    const st = ensure(s, 'takbyn');
    st.food = 0;
    st.water = 0;
    const poor = targetHappiness(s, 'takbyn', stats(s, 'takbyn'));
    place(s, 'takbyn', 'rain_collector', 5);
    place(s, 'takbyn', 'kelp_planter', 5);
    place(s, 'takbyn', 'bed_simple', 5);
    place(s, 'takbyn', 'flag_flottan', 4);
    st.food = 5;
    const rich = targetHappiness(s, 'takbyn', stats(s, 'takbyn'));
    expect(rich).toBeGreaterThan(poor + 25);
  });

  it('power shortage scales powered machines down', () => {
    const s = game();
    place(s, 'takbyn', 'water_purifier_small', 2); // 4 water each, 2 power each
    const off = stats(s, 'takbyn');
    place(s, 'takbyn', 'generator_small', 2); // 3 power each
    const on = stats(s, 'takbyn');
    expect(off.powerNeed).toBe(4);
    expect(off.water).toBe(0);
    expect(on.water).toBe(8);
  });

  it('free beds bring newcomers with names, two traits and a specialisation', () => {
    const s = game();
    place(s, 'takbyn', 'sleeping_bag', 10);
    place(s, 'takbyn', 'rain_collector', 6);
    place(s, 'takbyn', 'kelp_planter', 6);
    const rng = new Rng(7);
    for (let h = 0; h < 24 * 8; h++) tick(s, 'takbyn', rng, env);
    const st = ensure(s, 'takbyn');
    expect(st.settlers.length).toBeGreaterThan(0);
    const x = st.settlers[0]!;
    expect(x.name).toMatch(/\S+ \S+/);
    expect(x.traits[0]).not.toBe(x.traits[1]);
    expect(st.log.some((e) => e.key === 'arrive')).toBe(true);
  });

  it('a specialist works faster at their own job', () => {
    const s = game();
    const rng = new Rng(3);
    const farmer = makeSettler(rng, s, 'farmer');
    farmer.traits = ['curious', 'generous'];
    farmer.happiness = 50;
    const guard = { ...farmer, spec: 'guard' as const };
    expect(workRate(farmer, 'food')).toBeGreaterThan(workRate(guard, 'food'));
  });

  it('a lost raid halves the stores and breaks machines; repairs cost half the parts', () => {
    const s = game();
    const st = ensure(s, 'takbyn');
    place(s, 'takbyn', 'generator_small', 3);
    st.food = 10;
    st.water = 8;
    const e = resolveAttack(s, 'takbyn', new Rng(1), 'raid', 30, false);
    expect(e.key).toBe('raid.lost');
    expect(st.food).toBe(5);
    expect(st.damaged.length).toBeGreaterThan(0);
    expect(stats(s, 'takbyn').power).toBeLessThan(9);
    const cost = repairCost(s, 'takbyn');
    const gen = BUILDABLE.get('generator_small')!.cost;
    expect(cost.steel).toBe(Math.ceil(gen.steel! / 2) * st.damaged.length);
    for (const [k, v] of Object.entries(cost)) add(s.inventory, `c_${k}`, v);
    expect(repairAll(s, 'takbyn')).toBe(true);
    expect(st.damaged).toEqual([]);
  });

  it('shops earn caps for the player when staffed', () => {
    const s = game();
    const st = ensure(s, 'takbyn');
    st.caps = 37.6;
    const before = s.caps;
    expect(collectCaps(s, 'takbyn')).toBe(37);
    expect(s.caps).toBe(before + 37);
  });

  it('jobs can be assigned; routes need a partner settlement the player owns', () => {
    const s = game();
    const x = makeSettler(new Rng(2), s, 'smuggler');
    ensure(s, 'takbyn').settlers.push(x);
    expect(assignJob(s, x.id, 'defense')).toBe(true);
    expect(x.job).toBe('defense');
    expect(assignJob(s, x.id, 'route', 'takbyn')).toBe(false);
    expect(assignJob(s, x.id, 'route', 'nowhere')).toBe(false);
  });

  it('catches up hour by hour, at most two days after a long absence, deterministically', () => {
    const a = game(),
      b = game();
    for (const s of [a, b]) {
      ensure(s, 'takbyn').lastTick = s.world.time;
      place(s, 'takbyn', 'sleeping_bag', 6);
      s.world.time += 10 * DAY;
    }
    simulate(a, () => env, () => false);
    simulate(b, () => env, () => false);
    expect(ensure(a, 'takbyn').lastTick).toBe(a.world.time);
    expect(JSON.stringify(ensure(a, 'takbyn'))).toBe(JSON.stringify(ensure(b, 'takbyn')));
    // Nothing more to do until another hour passes.
    a.world.time += HOUR / 2;
    expect(simulate(a, () => env, () => false)).toEqual([]);
  });

  it('an attack while the player is there waits for them, then resolves on its own', () => {
    const s = game();
    const st = ensure(s, 'takbyn');
    st.food = 20;
    st.water = 20;
    const rng = new Rng(11);
    let h = 0;
    while (!st.attack && h++ < 24 * 200) tick(s, 'takbyn', rng, { ...env, present: true });
    expect(st.attack).toBeTruthy();
    expect(st.log.at(-1)!.key).toMatch(/incoming/);
    s.world.time = st.attack!.until;
    tick(s, 'takbyn', rng, { ...env, present: true });
    expect(st.attack).toBeUndefined();
    expect(st.log.at(-1)!.key).toMatch(/\.(won|lost)$/);
  });
});

describe('settlers asking and quarrelling', () => {
  it('a request handed over makes the settler happier and clears it', () => {
    const s = game();
    const st = ensure(s, 'takbyn');
    const x = makeSettler(new Rng(5), s, 'farmer');
    x.happiness = 40;
    st.settlers.push(x);
    st.request = { settler: x.id, item: 'clean_water', count: 2, until: s.world.time + DAY };
    expect(giveRequest(s, 'takbyn')).toBeNull();
    add(s.inventory, 'clean_water', 2);
    expect(giveRequest(s, 'takbyn')).toBe(x);
    expect(x.happiness).toBe(55);
    expect(st.request).toBeUndefined();
    expect(st.log.at(-1)!.key).toBe('request.done');
  });

  it('a failed word sours a quarrel and cannot be tried twice', () => {
    const s = game();
    const st = ensure(s, 'takbyn');
    const a = makeSettler(new Rng(1), s),
      b = makeSettler(new Rng(2), s);
    a.happiness = b.happiness = 50;
    st.settlers.push(a, b);
    st.conflict = { a: a.id, b: b.id, until: s.world.time + DAY };
    expect(settleConflict(s, 'takbyn', false)).toBe(false);
    expect(a.happiness).toBe(45);
    expect(settleConflict(s, 'takbyn', true)).toBe(false);
    st.conflict.tried = false;
    expect(settleConflict(s, 'takbyn', true)).toBe(true);
    expect(st.conflict).toBeUndefined();
    expect(b.happiness).toBe(53);
  });
});

describe('caravans', () => {
  it('keep a daily round: moored at each end, out on the water in between', () => {
    const seen = new Set<string>();
    let moving = 0;
    for (let h = 0; h < 24; h++) {
      const c = caravanAt('takbyn', 'pontonen', h * HOUR)!;
      if (c.docked) seen.add(c.docked);
      else moving++;
    }
    expect([...seen].sort()).toEqual(['pontonen', 'takbyn']);
    expect(moving).toBe(12);
    // Travelling, it stays on the line between the docks.
    const A = dockPos('takbyn')!,
      B = dockPos('pontonen')!;
    for (let h = 0; h < 24; h++) {
      const c = caravanAt('takbyn', 'pontonen', h * HOUR + 1800)!;
      if (c.docked) continue;
      const cross = (B[0] - A[0]) * (c.z - A[2]) - (B[2] - A[2]) * (c.x - A[0]);
      expect(Math.abs(cross) / Math.hypot(B[0] - A[0], B[2] - A[2])).toBeLessThan(0.01);
    }
  });
});
