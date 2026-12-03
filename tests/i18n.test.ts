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
