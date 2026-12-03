/**
 * i18n: `t('menu.newGame')` returns the string for the active locale, falling
 * back to Swedish. Keys are type-checked against sv.ts.
 */
import { sv, type Strings } from './sv';
import { en } from './en';

export type Locale = 'sv' | 'en';

type Join<K, P> = K extends string ? (P extends string ? `${K}.${P}` : never) : never;
/** All dot-paths in Strings that lead to a string leaf. */
export type TextKey = Paths<Strings>;
type Paths<T> = T extends string
  ? never
  : T extends readonly string[]
    ? never
    : { [K in keyof T & string]: T[K] extends string ? K : Join<K, Paths<T[K]>> }[keyof T & string];
/** Dot-paths to string arrays (tips etc). */
export type ListKey = ListPaths<Strings>;
type ListPaths<T> = T extends string
  ? never
  : { [K in keyof T & string]: T[K] extends readonly string[] ? K : T[K] extends string ? never : Join<K, ListPaths<T[K]>> }[keyof T & string];

const locales: Record<Locale, unknown> = { sv, en };
let current: Locale = 'sv';
const listeners = new Set<() => void>();

export function setLocale(l: Locale): void {
  current = l;
  if (typeof document !== 'undefined') document.documentElement.lang = l;
  listeners.forEach((f) => f());
}
export const getLocale = (): Locale => current;
export const onLocaleChange = (f: () => void): (() => void) => {
  listeners.add(f);
  return () => listeners.delete(f);
};

function lookup(root: unknown, key: string): unknown {
  let node: unknown = root;
  for (const part of key.split('.')) {
    if (node && typeof node === 'object' && part in (node as object)) node = (node as Record<string, unknown>)[part];
    else return undefined;
  }
  return node;
}

/** Look up any key (untyped variant, used for data-driven text keys like `items.pipe_pistol.name`). */
export function tr(key: string, params?: Record<string, string | number>): string {
  let s = lookup(locales[current], key);
  if (typeof s !== 'string') s = lookup(sv, key);
  if (typeof s !== 'string') return key;
  return params ? interpolate(s as string, params) : (s as string);
}

export function t(key: TextKey, params?: Record<string, string | number>): string {
  return tr(key, params);
}

export function tList(key: ListKey): readonly string[] {
  const s = lookup(locales[current], key) ?? lookup(sv, key);
  return Array.isArray(s) ? (s as string[]) : [];
}

export function interpolate(s: string, params: Record<string, string | number>): string {
  return s.replace(/\{(\w+)\}/g, (m, k: string) => (k in params ? String(params[k]) : m));
}

/** Extra string tables registered by content modules (items, dialogue…) per locale. */
export function registerStrings(locale: Locale, namespace: string, table: unknown): void {
  const root = locales[locale] as Record<string, unknown>;
  root[namespace] = { ...((root[namespace] as object) ?? {}), ...(table as object) };
}

export const LOCALES: { id: Locale; name: string }[] = [
  { id: 'sv', name: 'Svenska' },
  { id: 'en', name: 'English' },
];
