/**
 * Interior generator. An interior is a seeded chain of rooms on a square
 * grid, drawn in a theme's style into a ChunkCtx that the ChunkManager turns
 * into meshes and colliders. Interiors live far from the city (each at its
 * own origin), so the outside world simply stays where it is while the
 * player is inside. Raised rooms are upper decks reached by stairs – in
 * flooded interiors they are the air pockets above the water line.
 */
import { ChunkCtx, type MatKey } from './ChunkCtx';
import type { InteriorDef, InteriorTheme } from '../data/types';
import { Rng } from '../core/Rng';
import { dressRoom } from './interiorDress';
import { type Rect, rectOf } from './dressing';

export interface InteriorLayout {
  ctx: ChunkCtx;
  origin: [number, number, number];
  /** Where the player appears (just inside the exit door) and which way they face. */
  spawn: { x: number; y: number; z: number; yaw: number };
  /** Enemy spawn spots, far rooms first. Flyers add height themselves. */
  spots: { x: number; y: number; z: number }[];
  /** Room rectangles (world XZ) with floor heights – used for tests and the map. */
  rooms: { x: number; z: number; size: number; y: number }[];
  height: number;
}

interface Theme {
  cell: number;
  h: number;
  wall: string;
  floor: string;
  ceil: string;
  strip: MatKey;
  light: string;
  flicker: number;
}

const THEMES: Record<InteriorTheme, Theme> = {
  metro: {
    cell: 12,
    h: 3.6,
    wall: '#b8b4a8',
    floor: '#6a6a62',
    ceil: '#4a4a46',
    strip: 'glowWarm',
    light: '#ffd8a0',
    flicker: 0.6,
  },
  pump: {
    cell: 11,
    h: 4,
    wall: '#8a5a44',
    floor: '#5a5a52',
    ceil: '#3a3a36',
    strip: 'glowWarm',
    light: '#ffc080',
    flicker: 0.4,
  },
  hull: {
    cell: 10,
    h: 3.4,
    wall: '#5a4034',
    floor: '#4a3a32',
    ceil: '#3a2e28',
    strip: 'glowRed',
    light: '#ff9060',
    flicker: 0.7,
  },
  fortress: {
    cell: 10,
    h: 3.6,
    wall: '#6a5a4a',
    floor: '#4a4238',
    ceil: '#3a342e',
    strip: 'glowWarm',
    light: '#ff9a4a',
    flicker: 0.8,
  },
  lab: {
    cell: 11,
    h: 3.6,
    wall: '#d0d6d8',
    floor: '#8a9294',
    ceil: '#a8b0b2',
    strip: 'glowCyan',
    light: '#a0f0ff',
    flicker: 0.3,
  },
  sub: {
    cell: 7,
    h: 2.8,
    wall: '#5a6264',
    floor: '#3a4042',
    ceil: '#4a5254',
    strip: 'glowRed',
    light: '#ff6040',
    flicker: 0.5,
  },
  office: {
    cell: 12,
    h: 3.4,
    wall: '#c8c4b8',
    floor: '#5a5a66',
    ceil: '#b8b8b0',
    strip: 'glowWarm',
    light: '#fff0d8',
    flicker: 0.2,
  },
  crypt: {
    cell: 9,
    h: 3.2,
    wall: '#4a4844',
    floor: '#3a3834',
    ceil: '#2a2826',
    strip: 'glowWarm',
    light: '#ff8a4a',
    flicker: 0.9,
  },
  cellar: {
    cell: 8,
    h: 2.6,
    wall: '#8a8274',
    floor: '#4a463e',
    ceil: '#5a564e',
    strip: 'glowWarm',
    light: '#ffd0a0',
    flicker: 0.6,
  },
  store: {
    cell: 10,
    h: 3.2,
    wall: '#a8a090',
    floor: '#6a6458',
    ceil: '#8a8678',
    strip: 'glowWarm',
    light: '#fff0c8',
    flicker: 0.5,
  },
  konsortiet: {
    cell: 11,
    h: 3.6,
    wall: '#e6eaec',
    floor: '#9aa2a6',
    ceil: '#d0d6d8',
    strip: 'glowCyan',
    light: '#c0f4ff',
    flicker: 0.1,
  },
  gondola: {
    cell: 9,
    h: 3,
    wall: '#6a6a62',
    floor: '#4a4a44',
    ceil: '#5a5a54',
    strip: 'glowWarm',
    light: '#ffd8a0',
    flicker: 0.8,
  },
};

const DIRS: [number, number][] = [
  [1, 0],
  [0, 1],
  [-1, 0],
  [0, -1],
];

interface Cell {
  i: number;
  j: number;
  parent: number;
  raised: boolean;
}

/** World origin of interior number `index` – far outside the city. */
export function interiorOrigin(index: number): [number, number, number] {
  return [30000 + (index % 8) * 700, 0, 30000 + Math.floor(index / 8) * 700];
}

/** Raised (air pocket / upper deck) floor height for an interior. */
export function raisedHeight(def: InteriorDef): number {
  return def.water ? def.water.level + 0.5 : 2.4;
}

export function buildInterior(def: InteriorDef, index: number): InteriorLayout {
  const th = THEMES[def.theme];
  const rng = new Rng(def.seed * 7919 + 13);
  const origin = interiorOrigin(index);
  const [ox, oy, oz] = origin;
  const S = th.cell;
  const straight = def.straight ?? 0.35;

  // --- layout: a random tree of cells
  const cells: Cell[] = [{ i: 0, j: 0, parent: -1, raised: false }];
  const at = new Map<string, number>([['0,0', 0]]);
  let lastDir = 0;
  for (let guard = 0; cells.length < def.rooms && guard < 2000; guard++) {
    const from = rng.chance(straight) ? cells.length - 1 : rng.int(0, cells.length - 1);
    const d = rng.chance(straight) ? lastDir : rng.int(0, 3);
    const c = cells[from]!;
    const ni = c.i + DIRS[d]![0],
      nj = c.j + DIRS[d]![1];
    if (at.has(`${ni},${nj}`)) continue;
    at.set(`${ni},${nj}`, cells.length);
    cells.push({ i: ni, j: nj, parent: from, raised: false });
    lastDir = d;
  }
  // Raised rooms: leaves far from the entrance.
  const hasChild = new Set(cells.map((c) => c.parent));
  const leaves = cells
    .map((c, k) => ({ c, k }))
    .filter(({ k }) => k > 0 && !hasChild.has(k))
    .sort((a, b) => b.k - a.k);
  // Not enough leaves (straight corridors): raise the farthest rooms too.
  const extra = cells
    .map((c, k) => ({ c, k }))
    .filter(({ k }) => k > 1 && !leaves.some((l) => l.k === k))
    .sort((a, b) => b.k - a.k);
  for (const { c } of [...leaves, ...extra].slice(0, def.raised ?? 0)) c.raised = true;
  const RY = raisedHeight(def);
  const H = def.raised ? Math.max(th.h, RY + 3.2) : th.h;
  const floorOf = (k: number) => (cells[k]!.raised ? RY : 0);
  const cx = (c: Cell) => ox + c.i * S;
  const cz = (c: Cell) => oz + c.j * S;
  const linked = (a: number, b: number) => cells[a]!.parent === b || cells[b]!.parent === a;

  const ctx = new ChunkCtx();
  const wallOpts = { color: th.wall, uvScale: [3, 3] as [number, number] };
  const T = 0.3;
  const DOOR = 1.8;
  const DOOR_H = 2.4;

  // Exit door: a side of room 0 without a neighbour, preferring the side away from its first child.
  const firstChild = cells.findIndex((c) => c.parent === 0);
  const childDir = firstChild > 0 ? DIRS.findIndex(([di, dj]) => di === cells[firstChild]!.i && dj === cells[firstChild]!.j) : 0;
  const exitDir = [(childDir + 2) % 4, (childDir + 1) % 4, (childDir + 3) % 4, childDir].find((d) => !at.has(`${DIRS[d]![0]},${DIRS[d]![1]}`))!;

  /** A wall on side d of cell c, with an optional door gap at height doorY. */
  const wall = (c: Cell, d: number, doorY: number | null) => {
    const alongZ = d === 0 || d === 2; // wall plane is perpendicular to x
    const wx = cx(c) + (DIRS[d]![0] * S) / 2,
      wz = cz(c) + (DIRS[d]![1] * S) / 2;
    const L = S + T;
    const seg = (off: number, len: number, y0: number, h: number) => {
      if (len <= 0.01 || h <= 0.01) return;
      if (alongZ) ctx.box('concrete', wx, oy + y0, wz + off, T, h, len, wallOpts);
      else ctx.box('concrete', wx + off, oy + y0, wz, len, h, T, wallOpts);
    };
    if (doorY === null) return seg(0, L, 0, H);
    const side = (L - DOOR) / 2;
    seg(-(DOOR / 2 + side / 2), side, 0, H);
    seg(DOOR / 2 + side / 2, side, 0, H);
    seg(0, DOOR, doorY + DOOR_H, H - doorY - DOOR_H);
    seg(0, DOOR, 0, doorY);
  };

  cells.forEach((c, k) => {
    const x = cx(c),
      z = cz(c);
    const fy = floorOf(k);
    // Floor (raised rooms are a solid deck), ceiling
    ctx.box('concrete', x, oy - 0.3, z, S, 0.3, S, { color: th.floor, uvScale: [3, 3] });
    if (c.raised) ctx.box('concrete', x, oy, z, S - T, fy, S - T, { color: th.floor, uvScale: [3, 3] });
    ctx.box('concrete', x, oy + H, z, S, 0.3, S, { color: th.ceil, uvScale: [3, 3] });
    ctx.box(th.strip, x, oy + H - 0.06, z, S * 0.3, 0.05, 0.16, {}, false);
    // Walls: +x and +z always (shared walls drawn once); -x/-z only on the outside.
    for (let d = 0; d < 4; d++) {
      const nk = at.get(`${c.i + DIRS[d]![0]},${c.j + DIRS[d]![1]}`);
      if (nk !== undefined && d >= 2) continue;
      if (nk !== undefined && linked(k, nk)) wall(c, d, Math.max(fy, floorOf(nk)));
      else if (k === 0 && d === exitDir) wall(c, d, 0);
      else wall(c, d, null);
      // Stairs up to a raised neighbour
      if (nk !== undefined && linked(k, nk) && floorOf(nk) > fy + 0.01) stairs(c, d, floorOf(nk) - fy);
      if (nk !== undefined && d < 2 && linked(k, nk) && fy > floorOf(nk) + 0.01) stairs(cells[nk]!, (d + 2) % 4, fy - floorOf(nk));
    }
    ctx.light({ x, y: oy + H - 0.6, z, color: th.light, intensity: 3.5, distance: S * 1.3, flicker: rng.chance(th.flicker) });
  });

  function stairs(c: Cell, d: number, rise: number): void {
    const n = Math.ceil(rise / 0.4);
    const step = rise / n;
    const depth = Math.min(0.55, (S / 2 - 0.8) / n);
    for (let k = 0; k < n; k++) {
      const dist = S / 2 - T / 2 - (n - k) * depth + depth / 2;
      const x = cx(c) + DIRS[d]![0] * dist,
        z = cz(c) + DIRS[d]![1] * dist;
      const along = d === 0 || d === 2;
      ctx.box('concrete', x, oy, z, along ? depth : DOOR, (k + 1) * step, along ? DOOR : depth, { color: th.floor });
    }
  }

  // Exit door panel + interactable
  const c0 = cells[0]!;
  const ex = cx(c0) + (DIRS[exitDir]![0] * (S / 2 - 0.25)),
    ez = cz(c0) + (DIRS[exitDir]![1] * (S / 2 - 0.25));
  const exAlongZ = exitDir === 0 || exitDir === 2;
  ctx.box('metal', ex + DIRS[exitDir]![0] * 0.2, oy, ez + DIRS[exitDir]![1] * 0.2, exAlongZ ? 0.1 : DOOR, DOOR_H, exAlongZ ? DOOR : 0.1, { color: '#4a5258' });
  ctx.box('glowCyan', ex + DIRS[exitDir]![0] * 0.1, oy + DOOR_H + 0.1, ez + DIRS[exitDir]![1] * 0.1, exAlongZ ? 0.06 : 0.6, 0.12, exAlongZ ? 0.6 : 0.06, { color: '#bfb' }, false);
  ctx.interactables.push({ id: `exit:${def.id}`, kind: 'door', x: ex, y: oy + 1.2, z: ez, data: { interior: def.id, exit: true } });
  const spawn = {
    x: cx(c0) + DIRS[exitDir]![0] * (S / 2 - 1.6),
    y: oy + 0.05,
    z: cz(c0) + DIRS[exitDir]![1] * (S / 2 - 1.6),
    yaw: Math.atan2(DIRS[exitDir]![0], DIRS[exitDir]![1]),
  };

  // Corners: story containers and notes. Corner (sx, sz) of room k.
  const corners: { k: number; x: number; z: number; sx: number; sz: number }[] = [];
  cells.forEach((c, k) => {
    for (const sx of [-1, 1]) for (const sz of [-1, 1]) corners.push({ k, x: cx(c) + sx * (S / 2 - 1.5), z: cz(c) + sz * (S / 2 - 1.5), sx, sz });
  });
  const free = corners.filter((q) => q.k !== 0 || Math.hypot(q.x - spawn.x, q.z - spawn.z) > 2.5);
  const used: typeof corners = [];
  const take = (pred: (q: (typeof free)[number]) => boolean) => {
    const opts = free.filter(pred);
    if (!opts.length) return null;
    const q = rng.pick(opts);
    free.splice(free.indexOf(q), 1);
    used.push(q);
    return q;
  };
  def.containers.forEach((cd, n) => {
    const q = take((p) => p.k > 0) ?? take(() => true);
    if (!q) return;
    // Turned to face the room centre so the front is reachable.
    ctx.containers.push({ id: `int:${def.id}:c${n}`, loot: cd.loot, x: q.x, y: oy + floorOf(q.k), z: q.z, yaw: Math.atan2(-q.sx, -q.sz), kind: cd.kind ?? 'crate', locked: cd.locked });
  });
  for (let n = 0; n < def.notes; n++) {
    const q = take((p) => p.k > 0 && p.k % 2 === n % 2) ?? take(() => true);
    if (!q) break;
    const y = oy + floorOf(q.k);
    ctx.box('wood', q.x, y, q.z, 0.9, 0.8, 0.6, { color: '#5a4a3a' });
    ctx.geo('prop').box(q.x, y + 0.8, q.z, 0.3, 0.02, 0.4, { color: '#e8e0c8' });
    const letter = String.fromCharCode(97 + n);
    ctx.interactables.push({ id: `note:${def.id}:${letter}`, kind: 'note', x: q.x, y: y + 0.9, z: q.z, data: { interior: def.id, note: letter } });
  }

  // Furniture, junk and loose loot per room, keeping doors, stairs, story corners and the spawn clear.
  const side = (c: Cell, d: number, width: number, depth: number): Rect => {
    const [dx, dz] = DIRS[d]!;
    const off = S / 2 - 0.15 - depth / 2;
    return rectOf(cx(c) + dx * off, cz(c) + dz * off, dx ? depth : width, dx ? width : depth);
  };
  cells.forEach((c, k) => {
    const fy = floorOf(k);
    const keep: Rect[] = [];
    const doors: number[] = [];
    for (let d = 0; d < 4; d++) {
      const nk = at.get(`${c.i + DIRS[d]![0]},${c.j + DIRS[d]![1]}`);
      const exit = k === 0 && d === exitDir;
      if (!exit && (nk === undefined || !linked(k, nk))) continue;
      doors.push(d);
      keep.push(side(c, d, DOOR + 1.4, exit ? 2.6 : 1.5));
      if (nk !== undefined && floorOf(nk) > fy + 0.01) {
        const n = Math.ceil((floorOf(nk) - fy) / 0.4);
        const depth = Math.min(0.55, (S / 2 - 0.8) / n);
        keep.push(side(c, d, DOOR + 0.8, n * depth + 1.4));
      }
    }
    for (const q of used) if (q.k === k) keep.push(rectOf(q.x - q.sx * 0.2, q.z - q.sz * 0.2, 2.0, 2.0));
    if (k === 0) keep.push(rectOf(spawn.x, spawn.z, 1.6, 1.6));
    dressRoom(ctx, {
      x: cx(c),
      z: cz(c),
      y: oy + fy,
      S,
      ceil: H - fy,
      theme: def.theme,
      keep,
      doors,
      wet: !!def.water && def.water.level > fy + 0.2,
      seed: def.seed * 31 + k * 977 + 5,
    });
  });

  // Enemy spots near room centres, nudged off any furniture.
  const clear = (x: number, y: number, z: number) =>
    !ctx.colliders.some((c) => x + 0.45 > c.box.minX && x - 0.45 < c.box.maxX && z + 0.45 > c.box.minZ && z - 0.45 < c.box.maxZ && y + 1.6 > c.box.minY && y + 0.3 < c.box.maxY);
  const spots = cells
    .map((c, k) => {
      const y = oy + floorOf(k);
      let x = cx(c) + rng.range(-1.5, 1.5),
        z = cz(c) + rng.range(-1.5, 1.5);
      if (!clear(x, y, z)) {
        search: for (let r = 0.8; r < S / 2 - 1; r += 0.8)
          for (let a = 0; a < 8; a++) {
            const tx = cx(c) + Math.cos((a * Math.PI) / 4) * r,
              tz = cz(c) + Math.sin((a * Math.PI) / 4) * r;
            if (clear(tx, y, tz)) {
              x = tx;
              z = tz;
              break search;
            }
          }
      }
      return { x, y, z, k };
    })
    .filter((s) => s.k > 0)
    .sort((a, b) => b.k - a.k)
    .map(({ x, y, z }) => ({ x, y, z }));
  return { ctx, origin, spawn, spots, rooms: cells.map((c, k) => ({ x: cx(c), z: cz(c), size: S, y: floorOf(k) })), height: H };
}
