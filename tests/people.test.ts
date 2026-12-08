/**
 * People (fas 10f): adult proportions, mostly masked or hooded faces,
 * triangle budgets per quality and the clothing materials they load.
 */
import { afterAll, describe, expect, it } from 'vitest';
import fs from 'node:fs';
import path from 'node:path';
import * as THREE from 'three';
import { humanoid, humanGear, raider, HEAD_DROP, type CharModel, type HumanOpts } from '../src/render/models/characters';
import { armedHuman } from '../src/render/models/creatures';
import { HIP_X, SHOULDER, FEMALE_SCALE } from '../src/render/models/body';
import { WEAR_ASSETS } from '../src/render/models/wear';
import { triangles } from '../src/render/models/sculpt';
import { GeoBuilder } from '../src/render/GeoBuilder';
import { NPCS } from '../src/data/npcs';

const ROOT = path.resolve(__dirname, '..');
const read = (p: string) => JSON.parse(fs.readFileSync(path.join(ROOT, p), 'utf8'));

const SETTLERS = ['diver', 'farmer', 'flottan', 'broker', 'medic', 'fisher'];
const ENEMIES = ['raider', 'brute', 'bomber', 'captain', 'tidewatch', 'consortium', 'deepchild'];
const OUTFITS = [...SETTLERS, ...ENEMIES, 'rost', 'player'];

function setDetail(q: 'high' | 'med' | 'low'): void {
  GeoBuilder.detail = q !== 'low';
  GeoBuilder.segScale = q === 'low' ? 0.5 : q === 'med' ? 0.75 : 1;
}
afterAll(() => setDetail('high'));

const worldY = (o: THREE.Object3D) => o.getWorldPosition(new THREE.Vector3()).y;

/** Head height from the chin (lowest skin at the front centre of the face) to the crown. */
function headHeight(m: CharModel): number {
  m.root.updateMatrixWorld(true);
  const head = m.pivots.head!;
  const inv = head.matrixWorld.clone().invert();
  let chin = Infinity,
    top = -Infinity;
  const v = new THREE.Vector3();
  head.traverse((o) => {
    const mesh = o as THREE.Mesh;
    if (!mesh.isMesh || !(mesh.material as THREE.Material).name.includes('skin')) return;
    const p = mesh.geometry.getAttribute('position');
    for (let i = 0; i < p.count; i++) {
      v.fromBufferAttribute(p, i).applyMatrix4(mesh.matrixWorld);
      const l = v.clone().applyMatrix4(inv);
      top = Math.max(top, v.y);
      // Front centre of the face, above the neck.
      if (Math.abs(l.x) < 0.012 && l.z > 0.05 && l.y > HEAD_DROP) chin = Math.min(chin, v.y);
    }
  });
  return top - chin;
}

describe('proportions', () => {
  setDetail('high');
  const bare: HumanOpts = { outfit: 'player', hair: 0, mask: false, hat: 'none', age: 0.2 };
  const man = humanoid(bare);
  const woman = humanoid({ ...bare, body: 'f' });

  it('stand about 1.78 m (men) and 1.66 m (women) tall', () => {
    for (const [m, h] of [
      [man, 1.78],
      [woman, 1.78 * FEMALE_SCALE],
    ] as const) {
      m.root.updateMatrixWorld(true);
      const top = new THREE.Box3().setFromObject(m.root).max.y;
      expect(m.height).toBeCloseTo(h, 2);
      expect(Math.abs(top - h)).toBeLessThan(0.05);
    }
  });

  it('are seven to seven and a half heads tall', () => {
    for (const m of [man, woman]) {
      const heads = m.height / headHeight(m);
      expect(heads).toBeGreaterThan(6.9);
      expect(heads).toBeLessThan(7.7);
    }
  });

  it('put the joints where adult joints are', () => {
    for (const m of [man, woman]) {
      m.root.updateMatrixWorld(true);
      const h = m.height;
      // Hip joints a little over half the height, shoulders near 80 %, wrists near the crotch.
      expect(worldY(m.pivots.legL!) / h).toBeGreaterThan(0.5);
      expect(worldY(m.pivots.legL!) / h).toBeLessThan(0.56);
      expect(worldY(m.pivots.armL!) / h).toBeGreaterThan(0.77);
      expect(worldY(m.pivots.armL!) / h).toBeLessThan(0.83);
      // The head pivot is the top of the neck, a little below the chin.
      expect(worldY(m.pivots.head!) / h).toBeGreaterThan(0.82);
      expect(worldY(m.pivots.head!) / h).toBeLessThan(0.9);
    }
  });

  it('give men broader shoulders and women wider hips for their size', () => {
    expect(SHOULDER.m[0] / 1).toBeGreaterThan(SHOULDER.f[0]);
    expect(HIP_X.f / SHOULDER.f[0]).toBeGreaterThan(HIP_X.m / SHOULDER.m[0]);
    // Shoulder joints about a fifth of the height apart.
    const w = (2 * SHOULDER.m[0]) / 1.78;
    expect(w).toBeGreaterThan(0.18);
    expect(w).toBeLessThan(0.23);
  });
});

describe('faces and headgear', () => {
  /** A mask over the face, or a hood: hats, caps and open helmets don't count. */
  const HOODS = new Set(['hood', 'cowl', 'neohood']);
  const covered = (o: HumanOpts) => {
    const g = humanGear(o);
    return (g.face !== 'none' && !g.off) || HOODS.has(g.hat);
  };
  const crowd = (outfit: string, n = 120) => Array.from({ length: n }, (_, i): HumanOpts => ({ outfit, skin: i % 5, hair: i % 4, hairColor: (i * 7) % 6, body: i % 2 ? 'f' : undefined, face: i }));

  it('cover most faces with masks, hoods or helmets', () => {
    let all = 0,
      n = 0;
    for (const outfit of [...SETTLERS, ...ENEMIES]) {
      const c = crowd(outfit).filter(covered).length;
      all += c;
      n += 120;
    }
    expect(all / n).toBeGreaterThan(0.75);
    const settlers = SETTLERS.reduce((s, o) => s + crowd(o).filter(covered).length, 0) / (SETTLERS.length * 120);
    expect(settlers).toBeGreaterThan(0.65);
    // Raiders and the Consortium almost never show their faces.
    for (const o of ['raider', 'brute', 'bomber', 'consortium']) expect(crowd(o).filter(covered).length / 120, o).toBeGreaterThan(0.85);
  });

  it('put masks or hoods on most generic people (settlers, crew, raiders)', () => {
    const people = [...SETTLERS, ...ENEMIES].flatMap((o) => crowd(o, 200));
    expect(people.filter(covered).length / people.length).toBeGreaterThanOrEqual(0.6);
    // Each kind of settler on its own as well.
    for (const o of SETTLERS) expect(crowd(o, 200).filter(covered).length / 200, o).toBeGreaterThanOrEqual(0.6);
  });

  it('pick gear that suits the outfit', () => {
    for (const o of crowd('consortium', 20)) expect(humanGear(o)).toMatchObject({ face: 'visor', hat: 'helmet' });
    for (const o of crowd('tidewatch', 20)) expect(humanGear(o).hat).toBe('combat');
    for (const o of crowd('captain', 20)) expect(humanGear(o).hat).toBe('peaked');
    for (const o of crowd('deepchild', 20)) expect(humanGear(o).hat).toBe('cowl');
    const diverFaces = new Set(crowd('diver').map((o) => humanGear(o).face));
    expect(diverFaces.has('dive') && diverFaces.has('rebreather')).toBe(true);
  });

  it('let options override the seed', () => {
    for (const o of crowd('raider', 30)) {
      expect(humanGear({ ...o, mask: false }).face).toBe('none');
      expect(humanGear({ ...o, mask: true }).face).not.toBe('none');
      expect(humanGear({ ...o, mask: 'gas', maskOff: true })).toMatchObject({ face: 'gas', off: true });
      expect(humanGear({ ...o, hat: 'knit' }).hat).toBe('knit');
    }
    // The same options always give the same gear.
    expect(humanGear({ outfit: 'fisher', face: 3 })).toEqual(humanGear({ outfit: 'fisher', face: 3 }));
  });

  it('keep the story characters recognisable', () => {
    for (const n of NPCS) {
      if (n.model.body === 'drone') continue;
      const g = humanGear({ ...n.model, body: n.model.body === 'f' ? 'f' : undefined });
      expect(g.face === 'none' || g.off, n.id).toBe(true);
      expect(['helmet', 'neohood'], n.id).not.toContain(g.hat);
    }
  });
});

describe('builds', () => {
  it('build every outfit, build and quality without broken geometry', { timeout: 60000 }, () => {
    for (const q of ['high', 'med', 'low'] as const) {
      setDetail(q);
      for (const outfit of OUTFITS)
        for (const body of [undefined, 'f']) {
          const m = humanoid({ outfit, body, face: 7, build: body ? -0.4 : 0.6 });
          for (const p of ['body', 'torso', 'head', 'armL', 'armR', 'legL', 'legR']) expect(m.pivots[p], `${outfit} ${p}`).toBeDefined();
          m.root.traverse((o) => {
            const g = (o as THREE.Mesh).geometry;
            if (!g) return;
            const a = g.getAttribute('position').array;
            for (let i = 0; i < a.length; i++) if (!Number.isFinite(a[i])) throw new Error(`${q} ${outfit} ${body ?? 'm'}: bad vertex`);
          });
        }
    }
    setDetail('high');
  });

  it('stay within the triangle budget per quality', { timeout: 60000 }, () => {
    // Budgets for the character alone; a held weapon (weapons.ts) comes on top.
    const budget = { high: 19000, med: 14000, low: 5000 };
    const typical = { high: 17500, med: 12500, low: 4400 };
    for (const q of ['high', 'med', 'low'] as const) {
      setDetail(q);
      const counts: number[] = [];
      for (const outfit of OUTFITS) for (let i = 0; i < 6; i++) counts.push(triangles(humanoid({ outfit, skin: i % 5, hair: i % 4, body: i % 2 ? 'f' : undefined, face: i }).root));
      counts.sort((a, b) => a - b);
      expect(counts[counts.length - 1], q).toBeLessThanOrEqual(budget[q]);
      expect(counts[counts.length >> 1], q).toBeLessThanOrEqual(typical[q]);
    }
    setDetail('high');
  });

  it('share geometry between people who look the same', () => {
    const geos = (m: CharModel) => {
      const out: THREE.BufferGeometry[] = [];
      m.root.traverse((o) => {
        if ((o as THREE.Mesh).isMesh) out.push((o as THREE.Mesh).geometry);
      });
      return out;
    };
    const a = geos(humanoid({ outfit: 'fisher', face: 11 })),
      b = geos(humanoid({ outfit: 'fisher', face: 11 }));
    expect(a.length).toBe(b.length);
    a.forEach((g, i) => expect(g).toBe(b[i]));
  });

  it('keep the enemy and raider builders working with weapons in hand', () => {
    for (const m of [raider(0), raider(3), armedHuman('consortium', { helmet: '#e8ecee', mask: true }), armedHuman('captain', { helmet: '#1a1a22', weapon: 'shotgun', pack: '#5a3a2a' })]) {
      expect(m.pivots.muzzle).toBeDefined();
      m.root.updateMatrixWorld(true);
      // The weapon sits in the hand, below the elbow.
      expect(worldY(m.pivots.muzzle!)).toBeLessThan(worldY(m.pivots.armR!));
    }
  });
});

describe('clothing materials', () => {
  const manifest = read('assets/manifest.json') as { materials: { id: string; source: string; group: string }[] };
  const index = read('public/assets/index.json') as { materials: Record<string, { group: string; bytes: { hi: number; lo: number } }> };

  it('come from the manifest, load with the core group and stay small', () => {
    let hi = 0,
      lo = 0;
    for (const id of WEAR_ASSETS) {
      const e = manifest.materials.find((m) => m.id === id);
      expect(e, id).toBeDefined();
      expect(e!.group, id).toBe('core');
      expect(['polyhaven', 'ambientcg']).toContain(e!.source);
      const built = index.materials[id];
      expect(built, id).toBeDefined();
      // Rust004 is shared with the world; count only the clothing sets.
      if (id !== 'Rust004') {
        hi += built!.bytes.hi;
        lo += built!.bytes.lo;
      }
    }
    expect(hi).toBeLessThan(2.5 * 1048576);
    expect(lo).toBeLessThan(1.2 * 1048576);
  });
});

describe('settler body follows the first name', () => {
  it('maps gendered names and leaves neutral ones to the seed', async () => {
    const { nameBody } = await import('../src/game/settlementSim');
    expect(nameBody('Agda Berg')).toBe('f');
    expect(nameBody('Åsa Vik')).toBe('f');
    expect(nameBody('Arne Holm')).toBe('m');
    expect(nameBody('Yngve Ek')).toBe('m');
    expect(nameBody('Freja Ström')).toBe('f');
    expect(nameBody('Rasmus Udd')).toBe('m');
    expect(nameBody('Kai Sand')).toBeNull();
    expect(nameBody('Okänd Namnsson')).toBeNull();
  });
});
