import { describe, it, expect } from 'vitest';
import { CollisionWorld, moveCharacter, rayBox, type Mover } from '../src/game/physics';
import { tideLevel, tideTable, tidePhase, timeUntilTide, clockString, HOUR, TIDE_MEAN, TIDE_AMP, gameSecondsPerRealSecond } from '../src/game/time';

const mover = (x: number, y: number, z: number): Mover => ({ x, y, z, vx: 0, vy: 0, vz: 0, radius: 0.35, height: 1.75, grounded: false, ground: null });

describe('physics', () => {
  it('lands on a floor and stays grounded', () => {
    const w = new CollisionWorld();
    w.add({ minX: -10, minY: -1, minZ: -10, maxX: 10, maxY: 0, maxZ: 10 });
    const m = mover(0, 3, 0);
    for (let i = 0; i < 120; i++) {
      m.vy -= 19 / 60;
      moveCharacter(w, m, 1 / 60);
    }
    expect(m.grounded).toBe(true);
    expect(m.y).toBeCloseTo(0, 5);
  });
  it('is blocked by walls and steps up low ledges', () => {
    const w = new CollisionWorld();
    w.add({ minX: -10, minY: -1, minZ: -10, maxX: 10, maxY: 0, maxZ: 10 });
    w.add({ minX: 2, minY: 0, minZ: -5, maxX: 3, maxY: 3, maxZ: 5 }); // wall
    const m = mover(0, 0, 0);
    m.grounded = true;
    for (let i = 0; i < 120; i++) {
      m.vx = 5;
      m.vy -= 19 / 60;
      moveCharacter(w, m, 1 / 60);
    }
    expect(m.x).toBeLessThanOrEqual(2 - 0.35 + 1e-6);
    const w2 = new CollisionWorld();
    w2.add({ minX: -10, minY: -1, minZ: -10, maxX: 10, maxY: 0, maxZ: 10 });
    w2.add({ minX: 2, minY: 0, minZ: -5, maxX: 6, maxY: 0.3, maxZ: 5 }); // step
    const s = mover(0, 0, 0);
    s.grounded = true;
    for (let i = 0; i < 90; i++) {
      s.vx = 4;
      s.vy -= 19 / 60;
      moveCharacter(w2, s, 1 / 60);
    }
    expect(s.x).toBeGreaterThan(3);
    expect(s.y).toBeCloseTo(0.3, 3);
  });
  it('raycasts the nearest box with the correct normal', () => {
    const w = new CollisionWorld();
    const near = w.add({ minX: 5, minY: -1, minZ: -1, maxX: 6, maxY: 1, maxZ: 1 });
    w.add({ minX: 40, minY: -1, minZ: -1, maxX: 41, maxY: 1, maxZ: 1 });
    const hit = w.raycast(0, 0, 0, 1, 0, 0, 100);
    expect(hit?.collider).toBe(near);
    expect(hit?.dist).toBeCloseTo(5);
    expect(hit?.nx).toBe(-1);
    expect(w.raycast(0, 0, 0, -1, 0, 0, 100)).toBeNull();
    expect(rayBox(0, 5, 0, 0, -1, 0, { minX: -1, minY: -1, minZ: -1, maxX: 1, maxY: 0, maxZ: 1 }, 10)?.ny).toBe(1);
  });
  it('raycasts across many grid cells', () => {
    const w = new CollisionWorld();
    w.add({ minX: 200, minY: 0, minZ: 150, maxX: 202, maxY: 4, maxZ: 152 });
    const d = Math.hypot(201, 151);
    const hit = w.raycast(0, 2, 0, 201 / d, 0, 151 / d, 400);
    expect(hit).not.toBeNull();
  });
});

describe('tides & clock', () => {
  it('has two floods and two ebbs per day', () => {
    const table = tideTable(0, 4);
    expect(table.map((e) => e.kind)).toEqual(['high', 'low', 'high', 'low']);
    expect(table[0]!.time).toBe(3 * HOUR);
    expect(table[1]!.time).toBe(9 * HOUR);
    expect(tideLevel(3 * HOUR)).toBeCloseTo(TIDE_MEAN + TIDE_AMP);
    expect(tideLevel(9 * HOUR)).toBeCloseTo(TIDE_MEAN - TIDE_AMP);
  });
  it('reports phases and waiting time', () => {
    expect(tidePhase(3 * HOUR)).toBe('high');
    expect(tidePhase(9 * HOUR)).toBe('low');
    expect(tidePhase(6 * HOUR)).toBe('falling');
    expect(tidePhase(12 * HOUR)).toBe('rising');
    expect(timeUntilTide(6 * HOUR, 'low')).toBe(3 * HOUR);
    expect(timeUntilTide(9 * HOUR, 'low')).toBe(12 * HOUR);
  });
  it('formats clock and day speed', () => {
    expect(clockString(13 * HOUR + 5 * 60)).toBe('13:05');
    expect(gameSecondsPerRealSecond(24)).toBe(60);
  });
});
