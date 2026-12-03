import { describe, it, expect } from 'vitest';
import { BOAT_TRACKS, boatStats, SHIPYARDS, BOAT_GUNS } from '../src/data/boat';
import { BOAT_UPGRADES, createNewGame, START_BOAT } from '../src/state/GameState';
import { COMPONENTS } from '../src/data/types';
import { LOCATION, ENEMY, validateContent } from '../src/data';
import { tr } from '../src/i18n';
import { buyUpgrade, upgradeStatus, payShared, transfer, cargoCapacity, repair, repairCost, salvage, salvageStatus, storeJunk } from '../src/game/boatLogic';
import { add, count, componentsAvailable, weight } from '../src/game/inventory';
import { salvageInChunk, salvageNear, SALVAGE_CELL } from '../src/world/salvage';
import { CHUNK } from '../src/world/ChunkManager';
import { Boat, DRAFT } from '../src/game/Boat';
import { CollisionWorld } from '../src/game/physics';
import { groundY } from '../src/world/City';
import { Rng } from '../src/core/Rng';
import { TIDE_MEAN, TIDE_AMP } from '../src/game/time';

function game() {
  return createNewGame({ name: 'Test', difficulty: 'normal' } as never);
}

describe('Skärvan data', () => {
  it('has seven upgrade tracks with three levels, valid costs and texts', () => {
    expect(BOAT_TRACKS.map((t) => t.id).sort()).toEqual([...BOAT_UPGRADES].sort());
    for (const t of BOAT_TRACKS) {
      expect(t.levels.length, t.id).toBe(3);
      expect(tr(`boat.up.${t.id}.name`)).not.toBe(`boat.up.${t.id}.name`);
      for (let l = 0; l <= 3; l++) expect(tr(`boat.up.${t.id}.l${l}`), `${t.id} l${l}`).not.toBe(`boat.up.${t.id}.l${l}`);
      let lastCaps = 0;
      for (const lv of t.levels) {
        for (const c of Object.keys(lv.cost)) expect(COMPONENTS, `${t.id}: ${c}`).toContain(c);
        expect(lv.caps).toBeGreaterThan(lastCaps);
        lastCaps = lv.caps;
      }
    }
  });

  it('stats improve with every level', () => {
    const up = { hull: 0, engine: 0, cargo: 0, gun: 0, sonar: 0, winch: 0, workshop: 0 };
    let prev = boatStats(up);
    for (let l = 1; l <= 3; l++) {
      const cur = boatStats({ hull: l, engine: l, cargo: l, gun: l, sonar: l, winch: l, workshop: l });
      expect(cur.maxHp).toBeGreaterThan(prev.maxHp);
      expect(cur.topSpeed).toBeGreaterThan(prev.topSpeed);
      expect(cur.cargoCap).toBeGreaterThan(prev.cargoCap);
      expect(cur.sonar).toBeGreaterThan(prev.sonar);
      expect(cur.winchDepth).toBeGreaterThan(prev.winchDepth);
      expect(cur.benches.length).toBeGreaterThan(prev.benches.length);
      expect(cur.gun).toBe(BOAT_GUNS[l]);
      prev = cur;
    }
    expect(boatStats(up).gun).toBeNull();
    // Sjöbjörn perk adds speed and armour.
    expect(boatStats(up, { speed: 0.2, armor: 0.2 }).topSpeed).toBeCloseTo(boatStats(up).topSpeed * 1.2);
  });

  it('shipyards name real locations and sit in navigable water at mean tide', () => {
    for (const y of SHIPYARDS) {
      expect(LOCATION.get(y.location), y.location).toBeTruthy();
      expect(groundY(y.x, y.z), y.location).toBeLessThan(TIDE_MEAN - DRAFT);
    }
  });

  it('Skärvan starts in water deep enough even at low tide', () => {
    expect(groundY(START_BOAT[0], START_BOAT[2])).toBeLessThan(TIDE_MEAN - TIDE_AMP - DRAFT);
  });

  it('defines raider skiffs and kelp serpents with names and loot', () => {
    for (const id of ['raider_skiff', 'kelp_serpent']) {
      const d = ENEMY.get(id)!;
      expect(d, id).toBeTruthy();
      expect(d.swims).toBe(true);
      expect(tr(`enemies.${id}.name`)).not.toBe(`enemies.${id}.name`);
    }
    expect(validateContent()).toEqual([]);
  });
});

describe('Skärvan rules', () => {
  it('buys upgrades with caps, level and components from inventory + hold', () => {
    const s = game();
    expect(upgradeStatus(s, 'hull')).toEqual({ ok: false, reason: 'level', need: 2 });
    s.player.level = 5;
    s.caps = 0;
    expect(upgradeStatus(s, 'hull').ok).toBe(false);
    s.caps = 500;
    expect(upgradeStatus(s, 'hull')).toMatchObject({ ok: false, reason: 'components' });
    // Steel in the hold, wood and glue on the player.
    add(s.boat.cargo, 'c_steel', 10);
    add(s.inventory, 'c_wood', 8);
    add(s.inventory, 'c_glue', 2);
    expect(upgradeStatus(s, 'hull').ok).toBe(true);
    expect(buyUpgrade(s, 'hull')).toBe(true);
    expect(s.boat.upgrades.hull).toBe(1);
    expect(s.caps).toBe(500 - BOAT_TRACKS[0]!.levels[0]!.caps);
    expect(count(s.boat.cargo, 'c_steel')).toBe(4);
    expect(count(s.inventory, 'c_wood')).toBe(0);
  });

  it('crafting and building draw on the hold, which goes first', async () => {
    const { craft, recipeStatus } = await import('../src/game/crafting');
    const { RECIPES } = await import('../src/data');
    const s = game();
    const r = RECIPES.find((x) => !x.perk && !x.items?.length && Object.keys(x.cost).length)!;
    for (const [c, n] of Object.entries(r.cost)) {
      add(s.inventory, `c_${c}`, n!);
      add(s.boat.cargo, `c_${c}`, n!);
    }
    expect(recipeStatus(s, r).ok).toBe(true);
    expect(craft(s, r)).toBe(true);
    for (const [c, n] of Object.entries(r.cost)) {
      expect(count(s.boat.cargo, `c_${c}`), c).toBe(0);
      expect(count(s.inventory, `c_${c}`), c).toBe(n);
    }
    // Only the hold left: still enough.
    s.inventory = s.inventory.filter((x) => !x.id.startsWith('c_'));
    for (const [c, n] of Object.entries(r.cost)) add(s.boat.cargo, `c_${c}`, n!);
    expect(craft(s, r)).toBe(true);
  });

  it('payShared changes nothing when unaffordable and breaks junk otherwise', () => {
    const s = game();
    const before = JSON.stringify([s.inventory, s.boat.cargo]);
    expect(payShared(s, { alloy: 50 })).toBe(false);
    expect(JSON.stringify([s.inventory, s.boat.cargo])).toBe(before);
    add(s.boat.cargo, 'gear_set', 3);
    const have = componentsAvailable(s.boat.cargo);
    const [comp] = Object.keys(have);
    expect(payShared(s, { [comp!]: 1 })).toBe(true);
  });

  it('transfers between inventory and hold within the weight cap, never equipped items', () => {
    const s = game();
    add(s.inventory, 'car_battery', 40);
    const i = s.inventory.findIndex((x) => x.id === 'car_battery');
    const moved = transfer(s, 'store', i);
    expect(moved).toBeGreaterThan(0);
    expect(weight(s.boat.cargo)).toBeLessThanOrEqual(cargoCapacity(s));
    expect(count(s.inventory, 'car_battery') + count(s.boat.cargo, 'car_battery')).toBe(40);
    // Equipped stacks stay.
    s.inventory.push({ id: 'w_pipe_pistol', count: 1, eq: 'weapon' });
    expect(transfer(s, 'store', s.inventory.length - 1)).toBe(0);
    // Take back.
    const back = transfer(s, 'take', s.boat.cargo.findIndex((x) => x.id === 'car_battery'));
    expect(back).toBe(moved);
    expect(count(s.inventory, 'car_battery')).toBe(40);
    add(s.inventory, 'tin_can', 3);
    expect(storeJunk(s)).toBeGreaterThan(0);
  });

  it('repairs the hull for caps', () => {
    const s = game();
    s.boat.hp = 0.5;
    const c = repairCost(s);
    expect(c).toBe(25);
    s.caps = 10;
    expect(repair(s)).toBe(false);
    s.caps = 100;
    expect(repair(s)).toBe(true);
    expect(s.boat.hp).toBe(1);
    expect(s.caps).toBe(75);
    expect(repairCost(s)).toBe(0);
  });
});

describe('salvage', () => {
  it('uses the chunk grid and is deterministic', () => {
    expect(SALVAGE_CELL).toBe(CHUNK);
    let n = 0;
    for (let cx = -20; cx < 20; cx++)
      for (let cz = -20; cz < 20; cz++) {
        const a = salvageInChunk(cx, cz);
        expect(a).toEqual(salvageInChunk(cx, cz));
        if (!a) continue;
        n++;
        expect(Math.floor(a.x / CHUNK)).toBe(cx);
        expect(Math.floor(a.z / CHUNK)).toBe(cz);
        expect(a.depth).toBeGreaterThanOrEqual(5);
      }
    expect(n).toBeGreaterThan(40);
  });

  it('needs a winch that reaches, lifts once, and fills the hold first', () => {
    const s = game();
    const all = salvageNear(0, 0, 1400);
    const site = all.find((w) => TIDE_MEAN - w.floor < 14)!;
    expect(site).toBeTruthy();
    expect(salvageStatus(s, site, TIDE_MEAN)).toEqual({ ok: false, reason: 'winch' });
    s.boat.upgrades.winch = 1;
    expect(salvageStatus(s, site, TIDE_MEAN).ok).toBe(true);
    const deep = all.find((w) => TIDE_MEAN - w.floor > 14);
    if (deep) expect(salvageStatus(s, deep, TIDE_MEAN)).toMatchObject({ ok: false, reason: 'deep', max: 14 });
    const res = salvage(s, site, TIDE_MEAN, new Rng(5))!;
    expect(res.items.length).toBeGreaterThan(0);
    expect(s.boat.cargo.length).toBeGreaterThan(0);
    expect(salvage(s, site, TIDE_MEAN, new Rng(5))).toBeNull();
    expect(salvageStatus(s, site, TIDE_MEAN)).toEqual({ ok: false, reason: 'done' });
  });
});

describe('boat physics', () => {
  const env = { water: TIDE_MEAN, time: 0, storm: 0, perk: { speed: 0, armor: 0 } };
  const open: [number, number] = [300, -900];

  it('accelerates in open water, steers, and has parked deck colliders', () => {
    const world = new CollisionWorld();
    const s = game();
    s.boat.x = open[0];
    s.boat.z = open[1];
    s.boat.yaw = 0;
    const boat = new Boat(world, s.boat);
    boat.teleport(open[0], open[1], 0, env.water);
    expect(world.size).toBeGreaterThan(5); // parked deck
    boat.setDriving(true);
    expect(world.size).toBe(0);
    for (let i = 0; i < 300; i++) boat.update(1 / 60, { throttle: 1, steer: 0, boost: false }, env);
    expect(s.boat.z).toBeLessThan(open[1] - 20); // forward is −Z at yaw 0
    expect(boat.speed).toBeGreaterThan(5);
    const yaw0 = s.boat.yaw;
    for (let i = 0; i < 60; i++) boat.update(1 / 60, { throttle: 1, steer: 1, boost: false }, env);
    expect(s.boat.yaw).toBeLessThan(yaw0); // D turns right (clockwise from above)
    expect(Math.abs(boat.y - env.water)).toBeLessThan(1.2);
  });

  it('stops against walls with an impact, and against the sea floor in shallows', () => {
    const world = new CollisionWorld();
    const s = game();
    const boat = new Boat(world, s.boat);
    boat.teleport(open[0], open[1], 0, env.water);
    boat.setDriving(true);
    world.add({ minX: open[0] - 10, maxX: open[0] + 10, minY: -20, maxY: 20, minZ: open[1] - 40, maxZ: open[1] - 38 });
    let impact = 0;
    for (let i = 0; i < 600 && !impact; i++) impact = boat.update(1 / 60, { throttle: 1, steer: 0, boost: false }, env);
    expect(impact).toBeGreaterThan(3);
    expect(s.boat.z).toBeGreaterThan(open[1] - 38);
    expect(boat.speed).toBeLessThanOrEqual(0);
    // Hull damage from the impact scales with armour.
    const hp = s.boat.hp;
    boat.damage(50);
    expect(s.boat.hp).toBeCloseTo(hp - 0.5);
    s.boat.upgrades.hull = 3;
    const hp2 = s.boat.hp;
    boat.damage(50);
    expect(hp2 - s.boat.hp).toBeLessThan(0.1);
    // Kransjön streets are too shallow at low tide.
    expect(boat.blocked(45, -27, 0, TIDE_MEAN - TIDE_AMP)?.ground).toBe(true);
    expect(boat.blocked(45, -27, 0, TIDE_MEAN + TIDE_AMP)).toBeNull();
  });
});
