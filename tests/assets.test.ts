/**
 * Asset rules (docs/GAME_DESIGN.md §1, ASSETS.md): sources, licences,
 * registration, shipped files and the download budget.
 */
import { describe, expect, it } from 'vitest';
import fs from 'node:fs';
import path from 'node:path';
import { ZONES } from '../src/data/zones';
import { ASSET_CREDITS } from '../src/data/assetCredits';

const ROOT = path.resolve(__dirname, '..');
const read = (p: string) => JSON.parse(fs.readFileSync(path.join(ROOT, p), 'utf8'));
const manifest = read('assets/manifest.json') as {
  materials: { id: string; source: string; group: string }[];
  hdris: { id: string; source: string; group: string }[];
  models: { id: string; source: string; group: string }[];
  local: { id: string; file: string; license: string }[];
};
const credits = read('assets/credits.json') as Record<string, { license: string; authors: string[]; url: string; source: string }>;
const index = read('public/assets/index.json') as Record<string, unknown> & { groups: Record<string, { hi: number; lo: number }>; total: { hi: number; lo: number } };
const MB = 1048576;
/** The JS/CSS/HTML bundle the first scene also needs (measured ~2.2 MB in fas 10; margin included). */
const BUNDLE = 4 * MB;

const remote = [...manifest.materials, ...manifest.hdris, ...manifest.models];

describe('asset rules', () => {
  it('downloads only from Poly Haven and ambientCG, and only CC0', () => {
    for (const e of remote) {
      expect(['polyhaven', 'ambientcg'], e.id).toContain(e.source);
      if (e.source === 'ambientcg') expect(remote.find((x) => x.id === e.id && x.source === 'ambientcg')).toBeTruthy();
      expect(credits[e.id]?.license, e.id).toBe('CC0-1.0');
    }
    for (const e of manifest.materials) if (e.source === 'ambientcg') expect(credits[e.id]?.source).toBe('ambientCG');
    for (const e of [...manifest.hdris, ...manifest.models]) expect(e.source, `${e.id}: HDRI and models only from Poly Haven`).toBe('polyhaven');
  });

  it('uses uploaded packs only under CC0 or CC BY, and they exist', () => {
    for (const l of manifest.local) {
      expect(['CC0-1.0', 'CC-BY-4.0'], l.id).toContain(l.license);
      expect(fs.existsSync(path.join(ROOT, l.file)), l.file).toBe(true);
    }
  });

  it('registers every asset in ASSETS.md and the in-game credits', () => {
    const md = fs.readFileSync(path.join(ROOT, 'ASSETS.md'), 'utf8');
    for (const e of [...remote, ...manifest.local]) {
      expect(md, e.id).toContain(`\`${e.id}\``);
      const c = credits[e.id];
      expect(c?.authors.length, e.id).toBeGreaterThan(0);
      expect(c?.url, e.id).toMatch(/^https:\/\//);
      expect(ASSET_CREDITS.some((x) => x.id === e.id), e.id).toBe(true);
    }
    // Every CC BY asset is credited by name in the game.
    for (const c of ASSET_CREDITS.filter((x) => x.license.startsWith('CC-BY'))) expect(c.authors.join('').length).toBeGreaterThan(0);
  });

  it('groups are core or a zone id', () => {
    const zones = new Set(ZONES.map((z) => z.id));
    for (const e of remote) expect(e.group === 'core' || zones.has(e.group), `${e.id}: ${e.group}`).toBe(true);
    for (const g of Object.keys(index.groups)) expect(g === 'core' || zones.has(g), g).toBe(true);
  });

  it('ships every file the index names', () => {
    const files: string[] = [];
    const walk = (v: unknown, key = ''): void => {
      if (typeof v === 'string' && /\.(ktx2|glb|hdr|bin)$/.test(v)) files.push(v);
      else if (v && typeof v === 'object' && key !== 'groups' && key !== 'total') for (const [k, x] of Object.entries(v)) walk(x, k);
    };
    walk(index);
    expect(files.length).toBeGreaterThan(0);
    for (const f of files) expect(fs.existsSync(path.join(ROOT, 'public/assets', f)), f).toBe(true);
  });

  it('stays within budget: < 25 MB before the first playable scene, < 200 MB in total', () => {
    const zones = Object.keys(index.groups).filter((g) => g !== 'core');
    for (const v of ['hi', 'lo'] as const) {
      const core = index.groups.core?.[v] ?? 0;
      // First scene = bundle + core + the largest zone group (the start zone).
      const zone = Math.max(0, ...zones.map((z) => index.groups[z]![v]));
      expect((BUNDLE + core + zone) / MB, `first scene (${v})`).toBeLessThan(25);
      expect((BUNDLE + index.total[v]) / MB, `total (${v})`).toBeLessThan(200);
    }
  });
});
