import { describe, it, expect } from 'vitest';
import { Rng, hash2, hashString } from '../src/core/Rng';
import { Loop } from '../src/core/Loop';
import { World } from '../src/core/ecs';
import { EventBus } from '../src/core/EventBus';
import { Pool } from '../src/core/Pool';
import { SettingsStore, defaultSettings } from '../src/core/Settings';

describe('Rng', () => {
  it('is deterministic per seed', () => {
    const a = new Rng(5),
      b = new Rng(5);
    for (let i = 0; i < 50; i++) expect(a.next()).toBe(b.next());
    expect(new Rng('meridian').next()).toBe(new Rng(hashString('meridian')).next());
  });
  it('int stays in range and covers both ends', () => {
    const r = new Rng(1);
    const seen = new Set<number>();
    for (let i = 0; i < 2000; i++) {
      const v = r.int(2, 5);
      expect(v).toBeGreaterThanOrEqual(2);
      expect(v).toBeLessThanOrEqual(5);
      seen.add(v);
    }
    expect([...seen].sort()).toEqual([2, 3, 4, 5]);
  });
  it('weighted respects zero weights', () => {
    const r = new Rng(3);
    for (let i = 0; i < 200; i++) expect(r.weighted([['a', 1], ['b', 0]])).toBe('a');
  });
  it('hash2 is stable and in [0,1)', () => {
    expect(hash2(3, 4, 1)).toBe(hash2(3, 4, 1));
    expect(hash2(3, 4, 1)).not.toBe(hash2(4, 3, 1));
    const v = hash2(-100, 77);
    expect(v).toBeGreaterThanOrEqual(0);
    expect(v).toBeLessThan(1);
  });
});

describe('Loop', () => {
  it('runs fixed steps and respects timeScale', () => {
    let steps = 0;
    const loop = new Loop({ update: () => steps++, render: () => {} }, 60);
    loop.advance(1 / 30);
    expect(steps).toBe(2);
    loop.timeScale = 0.1; // Fokus-läge
    steps = 0;
    for (let i = 0; i < 10; i++) loop.advance(1 / 60);
    expect(steps).toBe(1);
  });
  it('clamps long frames (no spiral of death)', () => {
    let steps = 0;
    const loop = new Loop({ update: () => steps++, render: () => {} }, 60, 5);
    loop.advance(10);
    expect(steps).toBeLessThanOrEqual(5);
  });
});

describe('ECS', () => {
  it('queries entities with all components and defers destroy', () => {
    const w = new World();
    const a = w.create(),
      b = w.create();
    w.add(a, 'pos', { x: 0 });
    w.add(a, 'vel', { x: 1 });
    w.add(b, 'pos', { x: 5 });
    expect([...w.query('pos', 'vel')]).toEqual([a]);
    w.addSystem({
      name: 'move',
      update: (world, dt) => {
        for (const e of world.query('pos', 'vel')) world.get<{ x: number }>(e, 'pos')!.x += world.get<{ x: number }>(e, 'vel')!.x * dt;
      },
    });
    w.update(2);
    expect(w.get<{ x: number }>(a, 'pos')!.x).toBe(2);
    w.destroy(a);
    expect(w.isAlive(a)).toBe(true);
    w.flush();
    expect(w.isAlive(a)).toBe(false);
    expect(w.count('pos')).toBe(1);
  });
});

describe('EventBus & Pool', () => {
  it('emits and unsubscribes', () => {
    const bus = new EventBus<{ hit: number }>();
    let total = 0;
    const off = bus.on('hit', (n) => (total += n));
    bus.once('hit', (n) => (total += n * 10));
    bus.emit('hit', 1);
    bus.emit('hit', 1);
    off();
    bus.emit('hit', 1);
    expect(total).toBe(12);
  });
  it('reuses pooled objects', () => {
    let made = 0;
    const p = new Pool(() => ({ n: made++ }), (o) => (o.n = -1));
    const a = p.acquire();
    p.release(a);
    const b = p.acquire();
    expect(b).toBe(a);
    expect(made).toBe(1);
  });
});

describe('Settings', () => {
  it('defaults to low quality and aim assist on mobile', () => {
    expect(defaultSettings(true).quality).toBe('low');
    expect(defaultSettings(true).aimAssist).toBeGreaterThan(0);
    expect(defaultSettings(false).quality).toBe('high');
  });
  it('persists and merges missing keys from defaults', () => {
    const mem = new Map<string, string>();
    const storage = { getItem: (k: string) => mem.get(k) ?? null, setItem: (k: string, v: string) => void mem.set(k, v) };
    const s = new SettingsStore(false, storage);
    s.set('fov', 90);
    // Simulate an old settings blob missing a newer key.
    const blob = JSON.parse(mem.get('tidebreak.settings.v1')!);
    delete blob.colorblind;
    mem.set('tidebreak.settings.v1', JSON.stringify(blob));
    const s2 = new SettingsStore(false, storage);
    expect(s2.data.fov).toBe(90);
    expect(s2.data.colorblind).toBe('off');
  });
});
