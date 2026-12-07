/**
 * public/assets/index.json – the runtime catalogue. Sections (materials,
 * hdris, models, and any section other build scripts add, e.g. weapons) hold
 * entries with { group, files: { hi, lo }, bytes: { hi, lo } }. Group and
 * total byte counts are recomputed from every section on save.
 */
import path from 'node:path';
import { OUT, readJson, writeJson } from './lib.mjs';

export const INDEX = path.join(OUT, 'index.json');

export function loadIndex() {
  return readJson(INDEX, { version: 1 });
}

export function finalizeIndex(index) {
  const groups = {};
  const total = { hi: 0, lo: 0 };
  for (const [key, section] of Object.entries(index)) {
    if (!section || typeof section !== 'object' || key === 'groups' || key === 'total') continue;
    for (const e of Object.values(section)) {
      if (!e?.bytes || !e.group) continue;
      const g = (groups[e.group] ??= { hi: 0, lo: 0 });
      for (const v of ['hi', 'lo']) {
        g[v] += e.bytes[v] ?? 0;
        total[v] += e.bytes[v] ?? 0;
      }
    }
  }
  index.groups = Object.fromEntries(Object.entries(groups).sort(([a], [b]) => a.localeCompare(b)));
  index.total = total;
  return index;
}

export function saveIndex(index) {
  writeJson(INDEX, index);
}
