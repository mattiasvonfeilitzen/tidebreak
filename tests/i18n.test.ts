import { describe, it, expect, afterEach } from 'vitest';
import { t, tr, setLocale, interpolate, tList } from '../src/i18n';
import { sv } from '../src/i18n/sv';
import { en } from '../src/i18n/en';

afterEach(() => setLocale('sv'));

/** Every key in `b` must exist in `a` (no stray/typo keys in translations). */
function unknownKeys(a: unknown, b: unknown, prefix = ''): string[] {
  if (typeof b !== 'object' || b === null || Array.isArray(b)) return [];
  const out: string[] = [];
  for (const k of Object.keys(b)) {
    const av = (a as Record<string, unknown>)?.[k];
    if (av === undefined) out.push(prefix + k);
    else out.push(...unknownKeys(av, (b as Record<string, unknown>)[k], `${prefix}${k}.`));
  }
  return out;
}

describe('i18n', () => {
  it('returns Swedish by default and interpolates', () => {
    expect(t('menu.newGame')).toBe('Nytt spel');
    expect(t('save.slot', { n: 3 })).toBe('Plats 3');
  });
  it('switches locale and falls back to Swedish for missing keys', () => {
    setLocale('en');
    expect(t('menu.newGame')).toBe('New game');
    expect(t('save.autosave')).toBe('Autospar');
  });
  it('returns the key for unknown paths', () => {
    expect(tr('does.not.exist')).toBe('does.not.exist');
  });
  it('English has no keys that Swedish lacks', () => {
    expect(unknownKeys(sv, en)).toEqual([]);
  });
  it('lists work', () => {
    expect(tList('loading.tips').length).toBeGreaterThan(3);
    expect(interpolate('{a}-{b}-{c}', { a: 1, b: 'x' })).toBe('1-x-{c}');
  });
});

describe('RPG content texts', () => {
  const missing = (keys: string[]) => keys.filter((k) => tr(k) === k);
  it('every perk rank, mod, buff, terminal entry and item has Swedish text', async () => {
    const { PERKS, MODS, BUFFS, TERMINALS, ITEM, RECIPES, VENDORS } = await import('../src/data');
    const { BUILDABLES } = await import('../src/data/buildables');
    const keys: string[] = [];
    for (const p of PERKS) {
      keys.push(`perks.${p.id}.name`);
      p.ranks.forEach((_, i) => keys.push(`perks.${p.id}.r${i + 1}`));
    }
    for (const m of MODS) keys.push(`mods.${m.id}.name`, `mods.${m.id}.desc`);
    for (const b of BUFFS) keys.push(`buffs.${b.id}`);
    for (const tm of TERMINALS) {
      keys.push(`terminals.${tm.id}.title`);
      for (const e of tm.entries) keys.push(`terminals.${tm.id}.${e}.title`, `terminals.${tm.id}.${e}.body`);
    }
    for (const it of ITEM.values()) keys.push(`items.${it.id}.name`);
    for (const r of RECIPES) keys.push(`items.${r.out}.name`);
    for (const v of VENDORS) keys.push(`npcs.${v.id}.name`);
    for (const b of BUILDABLES) keys.push(`build.${b.id}.name`);
    expect(missing(keys)).toEqual([]);
  });
  it('hacking word lists have enough words of each length', () => {
    for (const [n, list] of [[5, tList('hackWords.w5')], [6, tList('hackWords.w6')], [7, tList('hackWords.w7')], [8, tList('hackWords.w8')]] as const) {
      const ok = list.filter((w) => w.length === n);
      expect(ok.length, `w${n}`).toBeGreaterThanOrEqual(30);
    }
  });
});
