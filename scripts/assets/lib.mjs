/**
 * Shared helpers for the asset pipeline (fetch → build → credits).
 *
 *   assets/manifest.json   what we use (hand-edited, the source of truth)
 *   assets/cache/          raw downloads (git-ignored, re-fetchable)
 *   public/assets/         processed, shipped files + index.json (committed)
 *
 * Only two remote sources are allowed: Poly Haven and ambientCG, both CC0.
 */
import fs from 'node:fs';
import path from 'node:path';
import { fileURLToPath } from 'node:url';

export const ROOT = path.resolve(path.dirname(fileURLToPath(import.meta.url)), '../..');
export const CACHE = path.join(ROOT, 'assets/cache');
export const OUT = path.join(ROOT, 'public/assets');
export const MANIFEST = path.join(ROOT, 'assets/manifest.json');

/** Texture sizes per variant: hi (Medium/High) and lo (Low / mobile). */
export const SIZES = { hi: 2048, lo: 1024 };

export const ALLOWED_HOSTS = ['api.polyhaven.com', 'dl.polyhaven.org', 'ambientcg.com', 'acg-download.struffelproductions.com'];

export function readManifest() {
  return JSON.parse(fs.readFileSync(MANIFEST, 'utf8'));
}

export function ensureDir(d) {
  fs.mkdirSync(d, { recursive: true });
  return d;
}

/** fetch with retries; refuses hosts outside the two allowed sources. */
export async function get(url, { json = false, tries = 4 } = {}) {
  const host = new URL(url).host;
  if (!ALLOWED_HOSTS.includes(host)) throw new Error(`host not allowed: ${host}`);
  let err;
  for (let i = 0; i < tries; i++) {
    try {
      const res = await fetch(url, { redirect: 'follow', headers: { 'user-agent': 'tidebreak-asset-pipeline' } });
      if (!res.ok) throw new Error(`${res.status} ${url}`);
      const final = new URL(res.url).host;
      if (!ALLOWED_HOSTS.includes(final)) throw new Error(`redirected to disallowed host: ${final}`);
      return json ? await res.json() : new Uint8Array(await res.arrayBuffer());
    } catch (e) {
      err = e;
      await new Promise((r) => setTimeout(r, 800 * 2 ** i));
    }
  }
  throw err;
}

/** Download to the cache once; returns the local path. */
export async function cached(rel, url) {
  const p = path.join(CACHE, rel);
  if (fs.existsSync(p) && fs.statSync(p).size > 0) return p;
  ensureDir(path.dirname(p));
  const data = await get(url);
  fs.writeFileSync(p, data);
  return p;
}

export function writeJson(p, v) {
  ensureDir(path.dirname(p));
  fs.writeFileSync(p, JSON.stringify(v, null, 2) + '\n');
}

export function readJson(p, fallback) {
  return fs.existsSync(p) ? JSON.parse(fs.readFileSync(p, 'utf8')) : fallback;
}

export const MB = (b) => (b / 1048576).toFixed(2);
