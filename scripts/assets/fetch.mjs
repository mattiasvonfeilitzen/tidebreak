/**
 * Download every remote asset in assets/manifest.json into assets/cache/ and
 * record source, URL, authors and licence in assets/credits.json.
 *
 *   node scripts/assets/fetch.mjs            fetch what is missing
 *   node scripts/assets/fetch.mjs Rust004    fetch only these ids
 *
 * Sources: Poly Haven (api.polyhaven.com / dl.polyhaven.org) and ambientCG.
 * Both publish everything as CC0; the licence is still written per asset.
 */
import fs from 'node:fs';
import path from 'node:path';
import { unzipSync } from '../../node_modules/three/examples/jsm/libs/fflate.module.js';
import { CACHE, ROOT, cached, ensureDir, get, readJson, readManifest, writeJson } from './lib.mjs';

const CREDITS = path.join(ROOT, 'assets/credits.json');
const only = new Set(process.argv.slice(2));
const want = (e) => !only.size || only.has(e.id);

const credits = readJson(CREDITS, {});
const PH_RES = '2k';

async function polyhavenInfo(id) {
  const info = await get(`https://api.polyhaven.com/info/${id}`, { json: true });
  if (!info || !info.name) throw new Error(`Poly Haven: unknown asset ${id}`);
  const files = await get(`https://api.polyhaven.com/files/${id}`, { json: true });
  credits[id] = {
    source: 'Poly Haven',
    title: info.name,
    url: `https://polyhaven.com/a/${id}`,
    authors: Object.keys(info.authors ?? {}),
    license: 'CC0-1.0',
  };
  return files;
}

function pick(files, key, res, fmt) {
  const f = files[key]?.[res]?.[fmt] ?? files[key]?.['1k']?.[fmt];
  if (!f) throw new Error(`missing ${key} ${res} ${fmt}`);
  return f.url;
}

async function fetchPolyhavenMaterial(e) {
  const files = await polyhavenInfo(e.id);
  const dir = `mat/${e.id}`;
  await cached(`${dir}/color.jpg`, pick(files, 'Diffuse', PH_RES, 'jpg'));
  await cached(`${dir}/normal.jpg`, pick(files, 'nor_gl', PH_RES, 'jpg'));
  // "arm" is AO / roughness / metalness packed in R / G / B – the glTF ORM layout.
  await cached(`${dir}/arm.jpg`, pick(files, 'arm', PH_RES, 'jpg'));
}

async function fetchAmbientMaterial(e) {
  const meta = await get(`https://ambientcg.com/api/v2/full_json?id=${e.id}&include=displayData`, { json: true });
  const a = meta.foundAssets?.[0];
  if (!a) throw new Error(`ambientCG: unknown asset ${e.id}`);
  credits[e.id] = {
    source: 'ambientCG',
    title: a.displayName ?? e.id,
    url: `https://ambientcg.com/view?id=${e.id}`,
    authors: ['ambientCG (Lennart Demes)'],
    license: 'CC0-1.0',
  };
  const zipPath = await cached(`mat/${e.id}/${e.id}_2K-JPG.zip`, `https://ambientcg.com/get?file=${e.id}_2K-JPG.zip`);
  const zip = unzipSync(new Uint8Array(fs.readFileSync(zipPath)));
  const dir = ensureDir(path.join(CACHE, 'mat', e.id));
  const map = { Color: 'color', NormalGL: 'normal', Roughness: 'rough', AmbientOcclusion: 'ao', Metalness: 'metal', Opacity: 'opacity' };
  for (const [name, data] of Object.entries(zip)) {
    const m = name.match(/_([A-Za-z]+)\.(jpg|png)$/);
    if (m && map[m[1]]) fs.writeFileSync(path.join(dir, `${map[m[1]]}.${m[2]}`), data);
  }
  if (!fs.existsSync(path.join(dir, 'color.jpg')) && !fs.existsSync(path.join(dir, 'color.png'))) throw new Error(`ambientCG ${e.id}: no colour map in zip`);
}

async function fetchHdri(e) {
  const files = await polyhavenInfo(e.id);
  await cached(`hdri/${e.id}.hdr`, pick(files, 'hdri', '1k', 'hdr'));
}

async function fetchModel(e) {
  const files = await polyhavenInfo(e.id);
  const g = files.gltf?.[PH_RES]?.gltf ?? files.gltf?.['1k']?.gltf;
  if (!g) throw new Error(`Poly Haven ${e.id}: no glTF`);
  const dir = `models/${e.id}`;
  await cached(`${dir}/${e.id}.gltf`, g.url);
  for (const [rel, f] of Object.entries(g.include ?? {})) await cached(`${dir}/${rel}`, f.url);
}

const m = readManifest();
const jobs = [
  ...m.materials.filter(want).map((e) => [e, e.source === 'polyhaven' ? fetchPolyhavenMaterial : fetchAmbientMaterial]),
  ...m.hdris.filter(want).map((e) => [e, fetchHdri]),
  ...m.models.filter(want).map((e) => [e, fetchModel]),
];
let failed = 0;
for (const [e, fn] of jobs) {
  try {
    await fn(e);
    console.log(`ok   ${e.id}`);
  } catch (err) {
    failed++;
    console.error(`FAIL ${e.id}: ${err.message}`);
  }
}
for (const l of m.local) {
  credits[l.id] = { source: 'Uppladdat vapenpaket (Sketchfab)', title: l.title, url: l.url, authors: [l.author], license: l.license, file: l.file };
}
writeJson(CREDITS, Object.fromEntries(Object.entries(credits).sort(([a], [b]) => a.localeCompare(b))));
if (failed) process.exit(1);
