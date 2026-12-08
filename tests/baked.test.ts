/**
 * Baked prop/item atlas pages (scripts/assets/bake.mjs, D134): the index
 * section exists, every listed prototype is in its page's mesh, item pages
 * only name items the game knows, and the pages stay within their share of
 * the core download.
 */
import { describe, expect, it } from 'vitest';
import fs from 'node:fs';
import path from 'node:path';
import { ITEM } from '../src/data';
import { MODEL_RULES } from '../src/render/phModels';

const ROOT = path.resolve(__dirname, '..');
const OUT = path.join(ROOT, 'public/assets');
type Variant = 'hi' | 'lo';
interface Page {
  group: string;
  files: Record<Variant, { mesh: string; color: string; normal: string; orm: string }>;
  bytes: Record<Variant, number>;
  protos: Record<Variant, string[]>;
  inst: string[];
}
const index = JSON.parse(fs.readFileSync(path.join(OUT, 'index.json'), 'utf8')) as { baked?: Record<string, Page>; models?: Record<string, { group: string }> };
const manifest = JSON.parse(fs.readFileSync(path.join(ROOT, 'assets/manifest.json'), 'utf8')) as { models: { id: string; source: string; group: string }[] };
const MB = 1048576;

/** The JSON chunk of a .glb. */
function glbJson(file: string): { nodes: { extras?: { ranges?: Record<string, number[]> } }[]; accessors: { count: number }[] } {
  const b = fs.readFileSync(file);
  const len = b.readUInt32LE(12);
  return JSON.parse(b.subarray(20, 20 + len).toString('utf8'));
}

describe('baked atlas pages', () => {
  // The photo-detail atlas is an entry of its own (desktop only), not a page.
  const pages = Object.entries(index.baked ?? {}).filter(([id]) => id !== 'detail');

  it('has an item page and furniture pages in core', () => {
    expect(pages.map(([id]) => id)).toEqual(expect.arrayContaining(['items', 'props']));
    for (const [id, p] of pages) {
      expect(p.group, id).toBe('core');
      expect(p.protos.hi.length, id).toBeGreaterThan(20);
      for (const v of ['hi', 'lo'] as const) for (const f of Object.values(p.files[v])) expect(fs.existsSync(path.join(OUT, f)), f).toBe(true);
    }
  });

  it('every listed prototype has a vertex and index range in its page mesh', () => {
    for (const [id, p] of pages)
      for (const v of ['hi', 'lo'] as const) {
        const j = glbJson(path.join(OUT, p.files[v].mesh));
        const ranges = j.nodes.find((n) => n.extras?.ranges)?.extras?.ranges ?? {};
        for (const pid of p.protos[v]) {
          const r = ranges[pid];
          expect(r, `${id}/${v} ${pid}`).toBeDefined();
          expect(r![1]! > 0 && r![3]! > 0 && r![3]! % 3 === 0, pid).toBe(true);
        }
        // Instanced prototypes are on the page.
        for (const pid of p.inst) expect(p.protos.hi.includes(pid) || p.protos.lo.includes(pid), pid).toBe(true);
      }
  });

  it('item pages only name known items, never weapons', () => {
    for (const [, p] of pages)
      for (const pid of [...p.protos.hi, ...p.protos.lo].filter((x) => x.startsWith('item:'))) {
        const def = ITEM.get(pid.slice(5));
        expect(def, pid).toBeDefined();
        expect(def!.category, pid).not.toBe('weapon');
      }
  });

  it('stays within its share of the core budget', () => {
    const sum = (v: Variant) => Object.values(index.baked ?? {}).reduce((a, p) => a + (p.bytes[v] ?? 0), 0) / MB;
    expect(sum('hi')).toBeLessThan(4.6);
    expect(sum('lo')).toBeLessThan(2);
  });

  it('has the photo-detail atlas for desktop', () => {
    const d = index.baked?.detail as unknown as { files: { hi: Record<string, string> }; bytes: { lo: number } } | undefined;
    expect(d).toBeDefined();
    for (const f of Object.values(d!.files.hi)) expect(fs.existsSync(path.join(OUT, f)), f).toBe(true);
    expect(d!.bytes.lo).toBe(0);
  });
});

describe('downloaded furniture', () => {
  it('every model a prototype rule uses is a core Poly Haven model in the index', () => {
    for (const r of MODEL_RULES) {
      const m = manifest.models.find((x) => x.id === r.model);
      expect(m, r.model).toBeDefined();
      expect(m!.source).toBe('polyhaven');
      expect(m!.group).toBe('core');
      expect(index.models?.[r.model], r.model).toBeDefined();
    }
  });
});
