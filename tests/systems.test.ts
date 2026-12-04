import { describe, it, expect } from 'vitest';
import { stepWeather, stormAt } from '../src/game/weather';
import { newWeather, createNewGame } from '../src/state/GameState';
import { HOUR } from '../src/game/time';
import { ZONE, ENEMY } from '../src/data';
import { ZONES } from '../src/data/zones';
import { pickEncounter, spawnable, levelBand, inHaven } from '../src/game/encounters';
import { Rng } from '../src/core/Rng';
import { travelTargets, travelBlock, travelSeconds } from '../src/game/travel';
import { LOCATION } from '../src/data';
import { tr } from '../src/i18n';

function game() {
  return createNewGame({ name: 'Test', difficulty: 'normal' } as never);
}

describe('saltstorms', () => {
  it('alternates calm spells and storms over game time, ramping smoothly', () => {
    const w = newWeather(0);
    let t = 0,
      starts = 0,
      ends = 0,
      maxStorm = 0,
      maxStep = 0;
    const rng = new Rng(4);
    for (let i = 0; i < 24 * 30 * 6; i++) {
      // ten game-minute steps for 30 days
      const before = w.storm;
      const ev = stepWeather(w, t, 600, () => rng.next());
      if (ev === 'start') starts++;
      if (ev === 'end') ends++;
      maxStorm = Math.max(maxStorm, w.storm);
      maxStep = Math.max(maxStep, Math.abs(w.storm - before));
      t += 600;
    }
    expect(starts).toBeGreaterThan(5);
    expect(ends).toBeGreaterThanOrEqual(starts - 1);
    expect(maxStorm).toBeGreaterThan(0.6);
    expect(maxStorm).toBeLessThanOrEqual(1);
    expect(maxStep).toBeLessThan(0.5);
  });

  it('first change waits for the opening calm', () => {
    const w = newWeather(0);
    expect(stepWeather(w, 5 * HOUR, 60, () => 0)).toBeNull();
    expect(w.storm).toBe(0);
  });

  it('Stormranden never clears completely', () => {
    const w = newWeather(0);
    expect(stormAt(w, ZONE.get('stormranden')!)).toBeGreaterThan(0.5);
    expect(stormAt(w, ZONE.get('kransjon')!)).toBe(0);
    expect(stormAt(w, null)).toBe(0);
  });
});

describe('random encounters', () => {
  it('sea encounters bring skiffs, serpents or flotsam; skiffs only from level 2', () => {
    const rng = new Rng(9);
    const seen = new Set<string>();
    for (let i = 0; i < 400; i++) {
      const p = pickEncounter({ atSea: true, zone: null, level: 5, storm: 0 }, rng)!;
      seen.add(p.kind === 'hostile' ? p.enemy : 'flotsam');
    }
    expect([...seen].sort()).toEqual(['flotsam', 'kelp_serpent', 'raider_skiff']);
    for (let i = 0; i < 200; i++) {
      const p = pickEncounter({ atSea: true, zone: null, level: 1, storm: 0 }, rng)!;
      expect(p.kind === 'hostile' && p.enemy === 'raider_skiff').toBe(false);
    }
  });

  it('zone encounters only use swimmers, fliers or boats (never walkers on random roofs)', () => {
    const rng = new Rng(2);
    for (const zone of ZONES)
      for (let i = 0; i < 200; i++) {
        const p = pickEncounter({ atSea: false, zone, level: 3, storm: 0 }, rng);
        if (p?.kind !== 'hostile') continue;
        const def = ENEMY.get(p.enemy)!;
        expect(p.enemy === 'raider_skiff' || !!def.swims || !!def.flies, `${zone.id}: ${p.enemy}`).toBe(true);
      }
  });

  it('checks the water for boats and serpents', () => {
    expect(spawnable('raider_skiff', 300, -900, 0.3)).toBe(true);
    expect(spawnable('raider_skiff', 0, 0, 0.3)).toBe(false);
    expect(spawnable('scout_drone', 0, 0, 0.3)).toBe(true);
  });

  it('levels follow the zone, or the nearest zone at sea; havens are quiet', () => {
    expect(levelBand(0, 0)).toEqual(ZONE.get('kransjon')!.levelRange);
    const sea = levelBand(300, -900);
    expect(sea[0]).toBeGreaterThanOrEqual(1);
    expect(sea[1]).toBeGreaterThan(sea[0]);
    const takbyn = LOCATION.get('takbyn')!;
    expect(inHaven(takbyn.pos[0], takbyn.pos[2])).toBe(true);
    expect(inHaven(300, -900)).toBe(false);
  });
});

describe('fast travel', () => {
  it('lists only discovered fast-travel points and blocks bad moments', () => {
    const s = game();
    expect(travelTargets(s)).toEqual([]);
    s.world.discovered.push('takbyn', 'rust_lookout', 'djupet_rig');
    const ids = travelTargets(s).map((l) => l.id);
    expect(ids).toContain('takbyn');
    expect(ids).toContain('djupet_rig');
    expect(ids).not.toContain('rust_lookout'); // not a fast-travel point
    const ctx = { inCombat: false, indoors: false, overweight: false, x: -110, z: 150 };
    expect(travelBlock(s, 'takbyn', ctx, false)).toBeNull();
    expect(travelBlock(s, 'takbyn', { ...ctx, inCombat: true }, false)).toBe('combat');
    expect(travelBlock(s, 'takbyn', { ...ctx, indoors: true }, false)).toBe('indoors');
    expect(travelBlock(s, 'takbyn', { ...ctx, overweight: true }, false)).toBe('encumbered');
    expect(travelBlock(s, 'takbyn', { ...ctx, overweight: true }, true)).toBeNull(); // the hold carries it
    const tb = LOCATION.get('takbyn')!;
    expect(travelBlock(s, 'takbyn', { ...ctx, x: tb.pos[0], z: tb.pos[2] }, false)).toBe('here');
    expect(travelBlock(s, 'kelp_chapel', ctx, false)).toBe('unknown');
    for (const b of ['combat', 'indoors', 'encumbered', 'dead', 'here']) expect(tr(`travel.block.${b}`)).not.toBe(`travel.block.${b}`);
  });

  it('takes longer on foot than by boat', () => {
    expect(travelSeconds(1000, false)).toBeGreaterThan(travelSeconds(1000, true));
    expect(travelSeconds(1000, true)).toBeGreaterThan(60);
  });
});
