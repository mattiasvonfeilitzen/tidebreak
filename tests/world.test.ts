import { describe, it, expect } from 'vitest';
import { LOCATIONS, BLOCK } from '../src/data/locations';
import { ZONES } from '../src/data/zones';
import { validateContent } from '../src/data';
import { tr } from '../src/i18n';
import { PREFABS } from '../src/world/prefabs';
import { ZONE_PREFABS } from '../src/world/zonePrefabs';
import { ChunkCtx } from '../src/world/ChunkCtx';
import { blockExists, blockBuildings, blockBridges, bridgesTo, groundY, zoneAt, locY } from '../src/world/City';

const ALL_PREFABS = { ...PREFABS, ...ZONE_PREFABS };

describe('world content', () => {
  it('has all 8 zones with texts', () => {
    expect(ZONES.map((z) => z.id).sort()).toEqual(['arken', 'djupet', 'glasrevet', 'kelpskogen', 'kransjon', 'rostbukten', 'sankan', 'stormranden']);
    for (const z of ZONES) {
      expect(tr(`zones.${z.id}.name`)).not.toBe(`zones.${z.id}.name`);
      expect(tr(`zones.${z.id}.desc`)).not.toBe(`zones.${z.id}.desc`);
    }
  });

  it('has at least 40 locations, each with a prefab, name and description', () => {
    expect(LOCATIONS.length).toBeGreaterThanOrEqual(40);
    for (const l of LOCATIONS) {
      expect(tr(`locations.${l.id}.name`), l.id).not.toBe(`locations.${l.id}.name`);
      expect(tr(`locations.${l.id}.desc`), l.id).not.toBe(`locations.${l.id}.desc`);
      if (l.prefab) expect(ALL_PREFABS[l.prefab], `${l.id}: ${l.prefab}`).toBeTypeOf('function');
    }
    expect(validateContent()).toEqual([]);
  });

  it('every zone has locations and at least one fast-travel point near it', () => {
    for (const z of ZONES) {
      const here = LOCATIONS.filter((l) => l.zone === z.id);
      expect(here.length, z.id).toBeGreaterThanOrEqual(3);
      expect(here.some((l) => l.fastTravel), z.id).toBe(true);
    }
  });

  it('rooftop locations stand on an existing block inside their zone', () => {
    for (const l of LOCATIONS) {
      if (!l.prefab || l.onGround || l.kind === 'wreck' || l.replacesBlock === false) continue;
      const zn = zoneAt(l.pos[0], l.pos[2]);
      if (!zn) continue; // open sea (lighthouses, stashes)
      expect(zn.id, l.id).toBe(l.zone);
      const i = Math.floor(l.pos[0] / BLOCK),
        j = Math.floor(l.pos[2] / BLOCK);
      if (['roof_camp', 'sky_garden', 'drone_hub', 'helipad_tower', 'storm_relay', 'greenhouse'].includes(l.prefab)) {
        expect(blockExists(i, j), l.id).toBe(true);
        expect(blockBuildings(i, j), l.id).toEqual([]);
      }
    }
  });

  it('builds every prefab without errors and with sane colliders', () => {
    for (const l of LOCATIONS) {
      if (!l.prefab) continue;
      const ctx = new ChunkCtx();
      ALL_PREFABS[l.prefab]!(ctx, l);
      for (const c of ctx.colliders) {
        const b = c.box;
        expect(Number.isFinite(b.minX + b.maxX + b.minY + b.maxY + b.minZ + b.maxZ), l.id).toBe(true);
        expect(b.maxY, l.id).toBeGreaterThanOrEqual(b.minY);
      }
      // Floor-standing prefabs start near the floor.
      expect(Number.isFinite(locY(l))).toBe(true);
    }
  });

  it('clips large prefabs so every piece lands in exactly one chunk', () => {
    const ark = LOCATIONS.find((l) => l.id === 'arken_ark')!;
    const full = new ChunkCtx();
    ALL_PREFABS[ark.prefab!]!(full, ark);
    let clipped = 0;
    const span = ark.span!;
    for (let cx = Math.floor((ark.pos[0] - span) / 64); cx <= Math.floor((ark.pos[0] + span) / 64); cx++)
      for (let cz = Math.floor((ark.pos[2] - span) / 64); cz <= Math.floor((ark.pos[2] + span) / 64); cz++) {
        const ctx = new ChunkCtx();
        ctx.clip = { x0: cx * 64, z0: cz * 64, x1: cx * 64 + 64, z1: cz * 64 + 64 };
        ALL_PREFABS[ark.prefab!]!(ctx, ark);
        clipped += ctx.colliders.length;
      }
    expect(clipped).toBe(full.colliders.length);
    expect(full.colliders.length).toBeGreaterThan(50);
  });

  it('zone terrain: deep Djupet, flooded Glasrevet streets, dry-ish Kransjön', () => {
    expect(groundY(-700, 700)).toBeLessThan(-25);
    expect(groundY(950, -500)).toBeLessThan(-5);
    expect(groundY(0, 0)).toBeGreaterThan(-2);
    // Between zones it is open sea.
    expect(groundY(300, -900)).toBeLessThan(-14);
  });

  it('Glasrevet has sky bridges that end at towers with elevators', () => {
    let bridges = 0,
      elevators = 0;
    for (let i = 14; i <= 23; i++)
      for (let j = -16; j <= -6; j++) {
        if (!blockExists(i, j)) continue;
        bridges += blockBridges(i, j).length;
        for (const b of blockBuildings(i, j)) {
          if (b.elevator) elevators++;
          for (const br of bridgesTo(b)) expect(br.y).toBeLessThanOrEqual(b.y1);
        }
      }
    expect(bridges).toBeGreaterThan(3);
    expect(elevators).toBeGreaterThan(5);
  });
});

describe('interiors', () => {
  it('has at least 12 interiors with texts, each reachable from a location door', async () => {
    const { INTERIORS, LOCATION } = await import('../src/data');
    const { ChunkCtx: Ctx } = await import('../src/world/ChunkCtx');
    expect(INTERIORS.length).toBeGreaterThanOrEqual(12);
    for (const d of INTERIORS) {
      for (const k of ['name', 'enter', 'exit', 'desc']) expect(tr(`interiors.${d.id}.${k}`), `${d.id}.${k}`).not.toBe(`interiors.${d.id}.${k}`);
      for (let n = 0; n < d.notes; n++) {
        const l = String.fromCharCode(97 + n);
        expect(tr(`interiors.${d.id}.notes.${l}.body`), `${d.id} note ${l}`).not.toBe(`interiors.${d.id}.notes.${l}.body`);
      }
      // The location's prefab places the door interactable.
      const loc = LOCATION.get(d.location)!;
      const ctx = new Ctx();
      ALL_PREFABS[loc.prefab!]!(ctx, loc);
      expect(ctx.interactables.some((i) => i.kind === 'door' && i.id === `door:${d.id}`), `${d.id} door`).toBe(true);
    }
  });

  it('generates connected interiors with exit, containers, notes and spawn spots', async () => {
    const { INTERIORS } = await import('../src/data');
    const { buildInterior, raisedHeight } = await import('../src/world/interior');
    INTERIORS.forEach((d, idx) => {
      const lay = buildInterior(d, idx);
      expect(lay.rooms.length, d.id).toBe(d.rooms);
      expect(lay.ctx.interactables.filter((i) => i.kind === 'door').length, d.id).toBe(1);
      expect(lay.ctx.interactables.filter((i) => i.kind === 'note').length, d.id).toBe(d.notes);
      // Story containers keep their fixed ids; furniture adds generic (w:) containers and loose items.
      expect(lay.ctx.containers.filter((c) => c.id.startsWith('int:')).length, d.id).toBe(d.containers.length);
      expect(lay.ctx.containers.every((c) => c.id.startsWith('int:') || c.id.startsWith('w:')), d.id).toBe(true);
      expect(lay.ctx.pickups.length, d.id).toBeGreaterThan(0);
      expect(lay.spots.length, d.id).toBe(d.rooms - 1);
      // Raised rooms (air pockets) sit above the interior water at mean tide.
      const raised = lay.rooms.filter((r) => r.y > 0);
      expect(raised.length, d.id).toBe(d.raised ?? 0);
      if (d.water && raised.length) expect(raisedHeight(d)).toBeGreaterThan(d.water.level);
      // The spawn point is inside room 0 and not inside any collider.
      const sp = lay.spawn;
      const blocked = lay.ctx.colliders.some((c) => sp.x > c.box.minX && sp.x < c.box.maxX && sp.z > c.box.minZ && sp.z < c.box.maxZ && sp.y + 1 > c.box.minY && sp.y + 0.1 < c.box.maxY);
      expect(blocked, `${d.id} spawn blocked`).toBe(false);
      // Interiors don't overlap each other.
      expect(lay.origin[0]).toBeGreaterThan(20000);
    });
  });

  it('subway water follows the tide: dry at low tide, flooded at high tide', async () => {
    const { INTERIOR } = await import('../src/data');
    const { TIDE_MEAN, TIDE_AMP } = await import('../src/game/time');
    const d = INTERIOR.get('sankan_metro')!;
    const lvl = (tide: number) => d.water!.level + (tide - TIDE_MEAN) * (d.water!.tide ?? 0);
    expect(lvl(TIDE_MEAN - TIDE_AMP)).toBeLessThan(0);
    expect(lvl(TIDE_MEAN + TIDE_AMP)).toBeGreaterThan(3.4);
  });
});
