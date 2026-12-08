import { it } from 'vitest';
import { ChunkManager, CHUNK } from '../../src/world/ChunkManager';
import { protosAtDetail } from '../../src/render/protos';
it('stats', () => {
  const cm = new ChunkManager({} as never, {} as never, false);
  const cnt = new Map<string, number>(); let items = new Map<string, number>();
  let chunks = 0;
  for (const [x, z] of [[-60, 120], [300, -200], [780, -420], [-720, -330]]) for (let dx = -3; dx <= 3; dx++) for (let dz = -3; dz <= 3; dz++) {
    const ctx = (cm as any).generate(Math.floor(x / CHUNK) + dx, Math.floor(z / CHUNK) + dz);
    chunks++;
    for (const p of ctx.pieces) cnt.set(p.proto.id, (cnt.get(p.proto.id) ?? 0) + 1);
    for (const p of ctx.pickups) items.set(p.item, (items.get(p.item) ?? 0) + 1);
  }
  const arr = [...cnt].sort((a, b) => b[1] - a[1]);
  const tot = arr.reduce((a, b) => a + b[1], 0);
  console.log('chunks', chunks, 'protos', arr.length, 'instances', tot, 'singletons', arr.filter((a) => a[1] === 1).length);
  console.log(arr.slice(0, 40).map((a) => a.join(':')).join('  '));
  const it2 = [...items].sort((a, b) => b[1] - a[1]);
  console.log('items', it2.length, it2.reduce((a, b) => a + b[1], 0), it2.slice(0, 30).map((a) => a.join(':')).join(' '));
  console.log('protos built', protosAtDetail().length);
});
