import { describe, it, expect } from 'vitest';
import * as THREE from 'three';
import { LOOT_TABLE, ITEM, LEGENDARY } from '../src/data';
import { ENEMIES } from '../src/data/enemies';
import { ZONES } from '../src/data/zones';
import { LOCATIONS } from '../src/data/locations';
import { tr } from '../src/i18n';
import { EnemyManager, legendaryChance, type EnemyHost, type Enemy } from '../src/game/enemies';
import { CollisionWorld } from '../src/game/physics';
import { legendaryDrop } from '../src/game/inventory';
import { Rng } from '../src/core/Rng';
import type { ThrownInfo } from '../src/data/types';

/** A flat test arena far out at sea (x, z ≈ 5000), dry: the water level is far below. */
function arena(player = { x: 5000, z: 5010 }) {
  const world = new CollisionWorld();
  world.add({ minX: 4900, minY: -1, minZ: 4900, maxX: 5100, maxY: 0, maxZ: 5100 });
  const log = { hits: [] as number[], killed: [] as Enemy[], lobs: [] as ThrownInfo[], shakes: 0 };
  const host: EnemyHost = {
    world,
    player: { x: player.x, y: 0, z: player.z, eyeY: 1.6, visibility: 1, inWater: false, dead: false },
    waterLevel: -60,
    playerLevel: 10,
    hitPlayer: (d) => log.hits.push(d),
    tracer: () => {},
    fireBolt: () => {},
    lob: (_f, _t, info) => log.lobs.push(info),
    shake: () => log.shakes++,
    onKilled: (e) => log.killed.push(e),
    effects: { sparks() {}, ichor() {}, blood() {}, splash() {}, smoke() {}, bubbles() {} },
  };
  const mgr = new EnemyManager(host);
  const run = (seconds: number) => {
    for (let t = 0; t < seconds; t += 1 / 60) mgr.update(1 / 60);
  };
  return { mgr, host, log, run };
}

describe('enemy roster (phase 4)', () => {
  it('has at least 14 types, all with names, loot and variant names', () => {
    expect(ENEMIES.length).toBeGreaterThanOrEqual(19);
    for (const e of ENEMIES) {
      expect(tr(`enemies.${e.id}.name`), e.id).not.toBe(`enemies.${e.id}.name`);
      expect(LOOT_TABLE.has(e.loot), e.id).toBe(true);
      for (const v of e.variants ?? []) if (v.suffix) expect(tr(`enemies.variant.${v.suffix}`), `${e.id}/${v.suffix}`).not.toBe(`enemies.variant.${v.suffix}`);
    }
  });

  it('has three bosses, each dropping a unique weapon', () => {
    const bosses = ENEMIES.filter((e) => e.boss);
    expect(bosses.map((b) => b.id).sort()).toEqual(['consortium_mech', 'leviathan', 'raider_captain']);
    for (const b of bosses) {
      const g = LOOT_TABLE.get(b.loot)!.guaranteed ?? [];
      expect(g.some((x) => x.item.startsWith('w_u_')), b.id).toBe(true);
      expect(b.fleeAt).toBeUndefined();
    }
  });

  it('every enemy appears somewhere in the world (zone table or location)', () => {
    // Skiffs and serpents are open-sea encounters (game/encounters.ts).
    const placed = new Set<string>(['raider_skiff', 'kelp_serpent']);
    for (const z of ZONES) for (const e of z.enemies) placed.add(e.id);
    for (const l of LOCATIONS) for (const s of l.spawns ?? []) placed.add(s.enemy);
    // Tidvaktare are a faction you can befriend; they turn up through quests and reputation.
    for (const e of ENEMIES) if (e.id !== 'tidewatch_soldier') expect(placed.has(e.id), e.id).toBe(true);
  });

  it('story bosses wait for their quest flag', () => {
    for (const id of ['leviathan', 'consortium_mech']) {
      const sp = LOCATIONS.flatMap((l) => l.spawns ?? []).find((s) => s.enemy === id);
      expect(sp?.requires, id).toBeTruthy();
    }
  });

  it('builds every model with a scale and the pivots its animation needs', () => {
    const { mgr, run } = arena();
    for (const def of ENEMIES) {
      const e = mgr.spawn(def.id, `t:${def.id}`, 'test', new THREE.Vector3(5000 + Math.random() * 20, 0.1, 4960), 8);
      expect(e.model.root.children.length, def.id).toBeGreaterThan(0);
      if (def.scale) expect(e.model.root.scale.x).toBeGreaterThanOrEqual(def.scale);
    }
    // Every archetype thinks and animates for a few seconds without throwing.
    expect(() => run(3)).not.toThrow();
  });
});

describe('legendary enemies', () => {
  it('roll deterministically at roughly 4–10 %', () => {
    let n = 0;
    for (let i = 0; i < 4000; i++) if (legendaryChance(`loc:${i}`, 5)) n++;
    expect(n / 4000).toBeGreaterThan(0.025);
    expect(n / 4000).toBeLessThan(0.06);
    let hi = 0;
    for (let i = 0; i < 4000; i++) if (legendaryChance(`loc:${i}`, 30)) hi++;
    expect(hi).toBeGreaterThan(n);
    expect(legendaryChance('x:1', 12)).toBe(legendaryChance('x:1', 12));
  });

  it('are tougher, never bosses, and their drop carries a matching legendary', () => {
    const { mgr } = arena();
    const e = mgr.spawn('raider', 'leg:1', 'test', new THREE.Vector3(5000, 0, 4990), 6);
    const hp = e.maxHp;
    mgr.makeLegendary(e);
    expect(e.legendary).toBe(true);
    expect(e.maxHp).toBe(hp * 3);
    let bossLegendary = false;
    for (let i = 0; i < 300; i++) if (mgr.spawn('raider_captain', `cap:${i}`, 'x', new THREE.Vector3(5000, 0, 4990), 30).legendary) bossLegendary = true;
    expect(bossLegendary).toBe(false);
    const rng = new Rng(9);
    for (let i = 0; i < 50; i++) {
      const d = legendaryDrop(rng, 1 + (i % 25))!;
      const it = ITEM.get(d.id)!;
      expect(it.weapon?.startsWith('u_')).not.toBe(true);
      expect(LEGENDARY.get(d.legendary!)!.kind).toBe(it.weapon ? 'weapon' : 'armor');
    }
  });
});

describe('enemy behaviours', () => {
  const aggro = (e: Enemy) => {
    e.awareness = 1;
    e.state = 'combat';
    e.aggressive = true;
  };

  it('kamikaze drones dive at the player and blow themselves up', () => {
    const { mgr, log, run } = arena();
    const e = mgr.spawn('kamikaze_drone', 'k:1', 'test', new THREE.Vector3(5000, 0, 4985), 5);
    aggro(e);
    run(5);
    expect(e.alive).toBe(false);
    expect(log.killed).toContain(e);
    expect(Math.hypot(e.body.x - 5000, e.body.z - 5010)).toBeLessThan(4);
  });

  it('sentry turrets stay put while they fire', () => {
    const { mgr, log, run } = arena();
    const e = mgr.spawn('sentry_turret', 't:1', 'test', new THREE.Vector3(5000, 0.1, 4990), 5);
    aggro(e);
    run(6);
    expect(Math.hypot(e.body.x - 5000, e.body.z - 4990)).toBeLessThan(0.01);
    expect(log.hits.length).toBeGreaterThan(0);
  });

  it('bombers and the Captain lob explosives; bosses never flee', () => {
    const { mgr, log, run } = arena();
    const cap = mgr.spawn('raider_captain', 'c:1', 'test', new THREE.Vector3(5000, 0.1, 4990), 10);
    aggro(cap);
    run(12);
    expect(log.lobs.length).toBeGreaterThan(0);
    mgr.damage(cap, cap.maxHp * 0.95, new THREE.Vector3(5000, 1, 5010), cap.center.clone());
    run(1);
    expect(cap.state).toBe('combat');
  });

  it('the mech stomps when you get close', () => {
    const { mgr, log, run } = arena({ x: 5000, z: 4993 });
    const e = mgr.spawn('consortium_mech', 'm:1', 'test', new THREE.Vector3(5000, 0.1, 4990), 20);
    aggro(e);
    run(3);
    expect(log.shakes).toBeGreaterThan(0);
  });

  it('kelp creepers lie in ambush until you come close', () => {
    const { mgr } = arena();
    const e = mgr.spawn('kelp_creeper', 'kc:1', 'test', new THREE.Vector3(5000, 0.1, 4990), 5);
    expect(e.state).toBe('ambush');
  });
});
