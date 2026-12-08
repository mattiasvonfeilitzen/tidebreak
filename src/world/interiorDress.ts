/**
 * Furnishing for interior rooms. Each room picks a sub-style of its theme
 * (an office floor, a break room, a washroom …), lines its walls with
 * furniture facing in, may get a centre piece, floor junk, 0–2 furniture
 * containers and 6–15 loose items on surfaces and floor. Door gaps, stairs,
 * story corners and the spawn point are kept clear (rectangles given by the
 * caller); everything is seeded from the room so a layout never changes.
 */
import type { ChunkCtx } from './ChunkCtx';
import type { ContainerKind, InteriorTheme } from '../data/types';
import type { LootTheme } from '../data/worldLoot';
import { Rng } from '../core/Rng';
import * as K from './clutter';
import { Frame, hrng, onSurfaces, placeContainer, putLoot, type Surface } from './clutter';
import { type Rect, hits, rectOf } from './dressing';

const TAU = Math.PI * 2;
const DIRS: readonly (readonly [number, number])[] = [
  [1, 0],
  [0, 1],
  [-1, 0],
  [0, -1],
];

export interface RoomSpec {
  /** Room centre and floor height (world). */
  x: number;
  z: number;
  y: number;
  /** Cell size (wall centre to wall centre). */
  S: number;
  /** Free height above this floor. */
  ceil: number;
  theme: InteriorTheme;
  /** Rectangles to keep clear: door gaps, stairs, story corners, spawn. */
  keep: Rect[];
  /** Sides (0..3 as DIRS) with a door or opening – no pipes or posters there. */
  doors: number[];
  /** Flooded at mean tide. */
  wet: boolean;
  /** Seed for this room. */
  seed: number;
}

type Draw = (ctx: ChunkCtx, x: number, y: number, z: number, yaw: number, sp: RoomSpec) => Surface[];
interface Piece {
  w: number;
  d: number;
  draw: Draw;
  wt: number;
}
interface BoxDef {
  kind: ContainerKind;
  loot: string;
  wt: number;
  locked?: number;
}
interface Style {
  loot: LootTheme;
  wall: Piece[];
  boxes: BoxDef[];
  floor: Piece[];
  center?: Piece & { min: number };
  pipes?: boolean;
  posters?: boolean;
  panels?: boolean;
}

const P = (w: number, d: number, draw: Draw, wt = 1): Piece => ({ w, d, draw, wt });
const B = (kind: ContainerKind, loot: string, wt = 1, locked?: number): BoxDef => ({ kind, loot, wt, locked });
const W = (x: number, z: number, yaw: number, lx: number, lz: number): [number, number] => [x + lx * Math.cos(yaw) + lz * Math.sin(yaw), z - lx * Math.sin(yaw) + lz * Math.cos(yaw)];

// ---------------------------------------------------------------- composite pieces

/** Desk against the wall with a chair pulled out and (High) a dead monitor. */
const deskSet =
  (style: 'wood' | 'metal' = 'wood'): Draw =>
  (c, x, y, z, yaw) => {
    const [tx, tz] = W(x, z, yaw, 0, -0.35);
    const s = K.table(c, tx, y, tz, yaw, 1.4, 0.7, 0.76, style);
    const j = hrng(x, y, z, 501);
    if (hrng(x, y, z, 512).chance(0.6)) {
      // A dead monitor on the desk (a prototype of its own; four looks).
      const f = new Frame(c, tx, y, tz, yaw, K.sig('deskMonitor'), K.VARIANTS);
      const m = f.rng(501);
      if (f.hi) {
        const mx = m.range(-0.35, 0.35);
        f.box('prop', mx, 0.76, -0.2, 0.2, 0.03, 0.16, '#2a2c2e');
        f.box('prop', mx, 0.79, -0.22, 0.04, 0.16, 0.04, '#2a2c2e');
        f.box('prop', mx, 0.9, -0.2, 0.52, 0.32, 0.04, '#1e2022', m.range(-0.1, 0.1));
      }
    }
    const [cx, cz] = W(x, z, yaw, j.range(-0.3, 0.3), 0.3);
    K.chair(c, cx, y, cz, yaw + Math.PI + j.range(-0.6, 0.6), style === 'wood' ? 'office' : 'plastic', j.chance(0.15));
    return s.map((q) => ({ ...q, w: q.w * 0.6 }));
  };

/** Table with two or three chairs (centre piece). */
const diningSet =
  (w: number, d: number, style: 'wood' | 'metal' | 'plastic' = 'wood', chairs: 'wood' | 'office' | 'plastic' = 'wood'): Draw =>
  (c, x, y, z, yaw) => {
    const s = K.table(c, x, y, z, yaw, w, d, 0.76, style);
    const j = hrng(x, y, z, 502);
    const n = Math.max(2, Math.round(w / 0.7));
    for (let k = 0; k < n; k++) {
      if (!j.chance(0.75)) continue;
      const side = k % 2 ? 1 : -1;
      const lx = -w / 2 + ((Math.floor(k / 2) + 0.5) * w) / Math.ceil(n / 2);
      const [cx, cz] = W(x, z, yaw, lx + j.range(-0.1, 0.1), side * (d / 2 + 0.2));
      K.chair(c, cx, y, cz, yaw + (side > 0 ? Math.PI : 0) + j.range(-0.5, 0.5), chairs, j.chance(0.12));
    }
    return s;
  };

const drums: Draw = (c, x, y, z, yaw) => {
  const j = hrng(x, y, z, 503);
  for (const lx of [-0.35, 0.35]) {
    const [dx, dz] = W(x, z, yaw, lx, j.range(-0.05, 0.05));
    K.drum(c, dx, y, dz);
  }
  return [];
};

const coffin: Draw = (c, x, y, z, yaw) => {
  const f = new Frame(c, x, y, z, yaw, K.sig('coffin'), K.VARIANTS);
  const j = f.rng(504);
  f.solidC(0.75, 2.0, 0.6);
  f.box('wood', 0, 0, 0, 0.7, 0.5, 1.95, '#2a1e18', j.range(-0.05, 0.05), { jitter: 0.1 });
  if (f.hi) {
    f.box('wood', j.range(-0.1, 0.1), 0.5, 0.05, 0.74, 0.06, 2.0, '#3a2a20', j.range(-0.15, 0.15));
    f.box('metal', 0, 0.28, 0.98, 0.3, 0.04, 0.03, '#8a7a4a');
  }
  return [f.surf(0, 0.56, 0, 0.5, 1.6)];
};

const whiteCrate: Draw = (c, x, y, z, yaw) => {
  const f = new Frame(c, x, y, z, yaw, K.sig('whiteCrate'));
  f.solidC(1.6, 1.1, 1.1, 'metal');
  f.box('metal', 0, 0, 0, 1.6, 1.1, 1.1, '#e6eaec');
  f.box('glowCyan', 0, 0.5, 0.555, 1.5, 0.06, 0.01, '#bff', 0, { bevel: 0 });
  if (f.hi) for (const s of [-1, 1]) f.box('metal', s * 0.6, 0.85, 0.56, 0.2, 0.08, 0.04, '#8a9296');
  return [f.surf(0, 1.1, 0, 1.4, 0.9)];
};

const seatRow: Draw = (c, x, y, z, yaw) => {
  const f = new Frame(c, x, y, z, yaw, K.sig('seatRow'), K.VARIANTS);
  const j = f.rng(505);
  const col = j.pick(['#4a5a6a', '#5a4a4a', '#4a5a4a']);
  f.solidC(2.4, 0.75, 0.5, 'cloth');
  for (let k = -1; k <= 1; k++) {
    if (f.hi) {
      f.rb('cloth', k * 0.8, 0.28, 0.05, 0.72, 0.16, 0.6, 0.05, col);
      f.rb('cloth', k * 0.8, 0.44, -0.27, 0.72, 0.7, 0.14, 0.05, K.shade(col, 0.9), { tilt: k === 1 && j.chance(0.3) ? 0.2 : 0 });
    } else {
      f.box('cloth', k * 0.8, 0, 0, 0.75, 0.45, 0.7, col);
      f.box('cloth', k * 0.8, 0.45, -0.28, 0.75, 0.7, 0.12, col);
    }
  }
  f.box('metal', 0, 0, 0.05, 2.3, 0.28, 0.4, '#3a3a3a');
  return [];
};

const kelpClump: Draw = (c, x, y, z) => {
  const f = new Frame(c, x, y, z, 0, K.sig('kelpClump'), K.VARIANTS);
  const j = f.rng(506);
  if (!f.hi) {
    f.box('cloth', 0, 0, 0, 0.15, 1.4, 0.4, '#3c5a2a', 0.5);
    return [];
  }
  for (let k = 0; k < 5; k++) f.cap('cloth', j.range(-0.6, 0.6), j.range(0.4, 1.0), j.range(-0.6, 0.6), 0.06, j.range(0.8, 1.8), j.pick(['#3c5a2a', '#4a6a2a', '#2e4a22']), 'y', 5, { tilt: j.range(-0.3, 0.3), turn: j.range(0, TAU), scale: [2.4, 1, 0.5] });
  return [];
};

const fireBarrel: Draw = (c, x, y, z) => {
  const f = new Frame(c, x, y, z, 0, K.sig('fireBarrel'));
  f.solidC(0.62, 0.62, 0.9, 'metal');
  f.cyl('metal', 0, 0, 0, 0.32, 0.32, 0.9, 10, '#3a2a22');
  f.cyl('glowWarm', 0, 0.85, 0, 0.27, 0.05, 0.35, 6, '#fff');
  c.light({ x, y: y + 1.4, z, color: '#ff8a3a', intensity: 1.4, distance: 6, flicker: true });
  return [];
};

const pumpCore: Draw = (c, x, y, z, _yaw, sp) => {
  const f = new Frame(c, x, y, z, 0, K.sig('pumpCore', sp.ceil));
  c.cyl('metal', x, y, z, 1.4, 1.4, 2.4, 14, '#4a5a5a');
  f.cyl('metal', 0, 2.4, 0, 0.4, 0.4, Math.min(1.2, sp.ceil - 2.4), 10, '#5a6a6a');
  if (f.hi) {
    f.ring('metal', 0, 1.2, 0, 1.43, 0.05, '#3a4444', true, 20);
    f.box('glowRed', 1.38, 1.4, 0, 0.08, 0.3, 0.3, '#fff', 0, { bevel: 0 });
    f.tube('metal', 1.9, 0.9, 0, 0.16, 1.2, '#6a5a4a', 'x', 10);
  }
  return [];
};

const pillars: Draw = (c, x, y, z, yaw, sp) => {
  const f = new Frame(c, x, y, z, yaw, K.sig('pillarGlow'));
  for (const s of [-1, 1]) {
    const [px, pz] = W(x, z, yaw, s * 2.5, 0);
    c.box('concrete', px, y, pz, 0.7, sp.ceil, 0.7, { color: '#9a968a' });
  }
  if (f.hi) f.box('glowCyan', 0, 2.5, 0, 2.4, 0.4, 0.06, '#6af', 0, { bevel: 0 });
  const [bx, bz] = W(x, z, yaw, 0, 0.6);
  K.bench(c, bx, y, bz, yaw, 1.8, 'metal');
  return [];
};

const altar: Draw = (c, x, y, z, yaw) => {
  const f = new Frame(c, x, y, z, yaw, K.sig('altar'));
  f.solidC(1.6, 1.0, 0.9, 'concrete');
  f.box('concrete', 0, 0, 0, 1.6, 0.9, 1.0, '#2a2a28', 0, { jitter: 0.15 });
  if (f.hi) f.box('cloth', 0, 0.9, 0, 1.0, 0.01, 1.04, '#5a1a1a');
  K.candles(c, x, y + 0.91, z, 7, 0.4);
  const [ox, oz] = W(x, z, yaw, 0, 0.9);
  K.offerings(c, ox, y, oz, 0.45);
  return [];
};

const consortium: Draw = (c, x, y, z, yaw) => {
  const f = new Frame(c, x, y, z, yaw, K.sig('consortiumGlow'));
  for (const s of [-1, 1]) c.box('metal', f.wx(s * 1.2, 0), y, f.wz(s * 1.2, 0), 0.3, 2.6, 0.3, { color: '#e6eaec' });
  f.box('glowCyan', 0, 2.6, 0, 2.7, 0.2, 0.3, '#fff', 0, { bevel: 0 });
  return K.controlConsole(c, x, y, z, yaw, 1.4, true);
};

/** A pallet of goods with boxes beside it (shop floor centre). */
const displayStack: Draw = (c, x, y, z, yaw) => {
  const s = K.pallet(c, x, y, z, yaw, 2);
  const [bx, bz] = W(x, z, yaw, 0.9, 0.4);
  K.cardboard(c, bx, y, bz, yaw + 0.3, 2);
  return s;
};

const ceilingFall: Draw = (c, x, y, z, _yaw, sp) => K.ceilingPanel(c, x, y, z, sp.ceil);

// ---------------------------------------------------------------- shared pieces
const bookshelf = P(1.0, 0.36, (c, x, y, z, yaw) => K.bookshelf(c, x, y, z, yaw), 1);
const files = P(1.2, 0.5, (c, x, y, z, yaw) => K.metalShelf(c, x, y, z, yaw, 1.2, 1.9, 0.5, true), 1);
const rack = P(1.8, 0.5, (c, x, y, z, yaw) => K.metalShelf(c, x, y, z, yaw, 1.8, 1.9, 0.5, true), 1);
const rackBare = P(1.8, 0.5, (c, x, y, z, yaw) => K.metalShelf(c, x, y, z, yaw, 1.8, 1.9, 0.5, false), 1);
const cooler = P(0.45, 0.45, (c, x, y, z, yaw) => K.waterCooler(c, x, y, z, yaw), 0.5);
const plant = P(0.55, 0.55, (c, x, y, z) => K.planterPot(c, x, y, z, 'pot'), 0.6);
const sofa = P(2.0, 0.9, (c, x, y, z, yaw) => K.sofa(c, x, y, z, yaw, 2.0), 0.8);
const armchair = P(1.0, 0.9, (c, x, y, z, yaw) => K.sofa(c, x, y, z, yaw, 1, true), 0.7);
const lamp = P(0.45, 0.45, (c, x, y, z) => K.floorLamp(c, x, y, z), 0.4);
const tv = P(1.2, 0.5, (c, x, y, z, yaw) => K.tv(c, x, y, z, yaw), 0.6);
const kitchen = P(2.4, 0.64, (c, x, y, z, yaw) => K.kitchen(c, x, y, z, yaw, 2.4), 1.4);
const counter = P(2.0, 0.6, (c, x, y, z, yaw) => K.counter(c, x, y, z, yaw, 2.0), 1);
const stove = P(0.62, 0.62, (c, x, y, z, yaw) => K.stove(c, x, y, z, yaw), 0.6);
const toilet = P(0.5, 0.72, (c, x, y, z, yaw) => K.toilet(c, x, y, z, yaw), 1.2);
const basin = P(0.62, 0.46, (c, x, y, z, yaw) => K.basin(c, x, y, z, yaw), 1);
const tub = P(1.72, 0.8, (c, x, y, z, yaw) => K.bathtub(c, x, y, z, yaw), 0.6);
const bunk = P(2.0, 0.95, (c, x, y, z, yaw) => K.bunk(c, x, y, z, yaw), 1.4);
const bed = P(1.4, 2.05, (c, x, y, z, yaw) => K.bed(c, x, y, z, yaw), 1);
const cot = P(0.95, 2.0, (c, x, y, z, yaw) => K.bed(c, x, y, z, yaw, 0.9, 1.95), 1);
const mattress = P(0.95, 1.95, (c, x, y, z, yaw) => K.mattress(c, x, y, z, yaw), 0.8);
const bedroll = P(0.85, 1.95, (c, x, y, z, yaw) => K.bedroll(c, x, y, z, yaw), 0.8);
const bench = P(2.0, 0.6, (c, x, y, z, yaw) => K.bench(c, x, y, z, yaw, 2.0, 'wood'), 1);
const benchMetal = P(2.0, 0.6, (c, x, y, z, yaw) => K.bench(c, x, y, z, yaw, 2.0, 'metal'), 1);
const workbench = P(2.0, 0.82, (c, x, y, z, yaw) => K.workbench(c, x, y, z, yaw, 2.0), 1.2);
const guns = P(1.4, 0.42, (c, x, y, z, yaw) => K.weaponRack(c, x, y, z, yaw), 0.7);
const console_ = P(1.6, 0.72, (c, x, y, z, yaw) => K.controlConsole(c, x, y, z, yaw, 1.6), 0.9);
const consoleClean = P(1.6, 0.72, (c, x, y, z, yaw) => K.controlConsole(c, x, y, z, yaw, 1.6, true), 1);
const labBench = P(2.0, 0.76, (c, x, y, z, yaw) => K.labBench(c, x, y, z, yaw, 2.0), 1.4);
const tank = P(1.35, 1.35, (c, x, y, z, _yaw) => K.tankProp(c, x, y, z, hrng(x, y, z, 507).pick(['#4af', '#6fa', '#8ff'])), 0.8);
const radio = P(0.72, 0.42, (c, x, y, z, yaw) => K.radio(c, x, y, z, yaw), 0.5);
const crates = P(1.05, 1.05, (c, x, y, z, yaw) => K.crateStack(c, x, y, z, yaw, 1 + (hrng(x, y, z, 508).int(0, 1))), 1);
const drumPair = P(1.4, 0.7, drums, 0.9);
const reel = P(0.92, 0.92, (c, x, y, z) => K.cableReel(c, x, y, z), 0.5);
const pallets = P(1.25, 0.85, (c, x, y, z, yaw) => K.pallet(c, x, y, z, yaw, 1 + hrng(x, y, z, 509).int(0, 2)), 0.8);
const boxes = P(0.8, 0.8, (c, x, y, z, yaw) => K.cardboard(c, x, y, z, yaw, 2 + hrng(x, y, z, 510).int(0, 2)), 0.9);
const goods = (g: 'fish' | 'produce' | 'scrap' | 'bottles', wt = 0.6) => P(0.75, 0.55, (c, x, y, z, yaw) => K.goodsCrate(c, x, y, z, yaw, g), wt);
const nets = P(1.5, 1.5, (c, x, y, z) => K.netHeap(c, x, y, z), 0.6);
const buoys = P(0.65, 0.65, (c, x, y, z) => K.buoyProp(c, x, y, z), 0.4);
const ticket = P(0.72, 0.52, (c, x, y, z, yaw) => K.ticketMachine(c, x, y, z, yaw), 0.6);
const sandbag = P(2.4, 0.55, (c, x, y, z, yaw) => K.sandbags(c, x, y, z, yaw, 2.4, 2), 0.6);
const chart = P(1.65, 1.05, (c, x, y, z, yaw) => K.chartTable(c, x, y, z, yaw), 0.6);
const coffinP = P(0.8, 2.05, coffin, 1.4);
const whiteCrateP = P(1.62, 1.12, whiteCrate, 1.2);
const seatsP = P(2.45, 0.8, seatRow, 1.4);
const kelpP = P(1.4, 1.4, kelpClump, 0.6);
const fire = P(0.7, 0.7, fireBarrel, 0.6);
const desk = P(1.45, 1.4, deskSet('wood'), 1.6);
const deskMetal = P(1.45, 1.4, deskSet('metal'), 1.4);
const candleP = P(0.8, 0.8, (c, x, y, z) => K.candles(c, x, y, z, 6, 0.3), 0.8);

// Floor clutter (small, walk-over or knee-high).
const papers = P(1.2, 1.2, (c, x, y, z) => K.papers(c, x, y, z, 0.7, 6), 1);
const litter = P(1.2, 1.2, (c, x, y, z) => K.litter(c, x, y, z, 0.6, 5), 1);
const glass = P(1.0, 1.0, (c, x, y, z) => K.glass(c, x, y, z, 0.5), 0.6);
const bags = P(1.0, 1.0, (c, x, y, z) => K.trashBags(c, x, y, z, 2), 0.6);
const rubble = P(1.0, 1.0, (c, x, y, z) => K.rubble(c, x, y, z, 0.5), 0.6);
const panel = P(1.3, 1.3, ceilingFall, 0.6);
const planks = P(2.1, 0.7, (c, x, y, z, yaw) => K.planks(c, x, y, z, yaw, 2), 0.4);
const rug = P(2.0, 1.4, (c, x, y, z, yaw) => K.rug(c, x, y, z, yaw, 2.0, 1.4), 0.8);
const offer = P(0.9, 0.9, (c, x, y, z) => K.offerings(c, x, y, z, 0.4), 1);
const tyre = P(0.8, 0.8, (c, x, y, z) => K.tyres(c, x, y, z, 1), 0.4);

// ---------------------------------------------------------------- styles
const STYLES: Record<string, Style> = {
  office: {
    loot: 'office',
    wall: [desk, desk, bookshelf, files, cooler, plant, sofa, lamp],
    boxes: [B('desk', 'c_desk', 2), B('cabinet', 'c_cabinet', 2), B('safe', 'crate', 0.3, 1), B('trash', 'c_trash', 0.6)],
    floor: [papers, papers, litter, glass, panel, boxes],
    center: { ...P(3.6, 2.4, diningSet(3.0, 1.2, 'wood', 'office')), min: 10 },
    posters: true,
    panels: true,
  },
  breakroom: {
    loot: 'kitchen',
    wall: [kitchen, counter, cooler, sofa, plant, tv],
    boxes: [B('fridge', 'c_fridge', 2), B('vending', 'c_vending', 1), B('trash', 'c_trash', 1), B('cabinet', 'c_cabinet', 0.6)],
    floor: [litter, papers, glass, bags],
    center: { ...P(2.4, 2.0, diningSet(1.6, 0.9, 'plastic', 'plastic')), min: 8 },
    posters: true,
  },
  washroom: {
    loot: 'bathroom',
    wall: [toilet, toilet, basin, basin, tub],
    boxes: [B('medkit', 'c_medkit', 2), B('trash', 'c_trash', 1), B('cabinet', 'c_cabinet', 0.5)],
    floor: [litter, glass, papers],
  },
  shopfloor: {
    loot: 'store',
    wall: [rack, rack, counter, boxes, goods('bottles'), goods('produce'), cooler],
    boxes: [B('register', 'c_register', 2), B('vending', 'c_vending', 1), B('fridge', 'c_fridge', 1), B('trash', 'c_trash', 0.5)],
    floor: [boxes, litter, glass, papers, bags],
    center: { ...P(2.6, 1.8, displayStack), min: 9 },
    posters: true,
    panels: true,
  },
  stockroom: {
    loot: 'store',
    wall: [rack, rackBare, crates, pallets, boxes, drumPair],
    boxes: [B('crate', 'crate', 2), B('toolbox', 'c_toolbox', 1), B('locker', 'locker', 0.6)],
    floor: [boxes, pallets, litter, tyre],
  },
  platform: {
    loot: 'street',
    wall: [benchMetal, benchMetal, ticket, plant, boxes],
    boxes: [B('vending', 'c_vending', 1.5), B('trash', 'c_trash', 2), B('suitcase', 'c_suitcase', 1), B('bag', 'c_bag', 1)],
    floor: [papers, litter, bags, glass, rubble, kelpP],
    center: { ...P(6.2, 1.6, pillars), min: 11 },
    posters: true,
    panels: true,
  },
  metroOffice: {
    loot: 'office',
    wall: [deskMetal, files, console_, radio, bookshelf],
    boxes: [B('cabinet', 'c_cabinet', 2), B('desk', 'c_desk', 1), B('locker', 'locker', 1), B('medkit', 'c_medkit', 0.5)],
    floor: [papers, litter, panel],
    posters: true,
  },
  pumphall: {
    loot: 'industrial',
    wall: [console_, workbench, drumPair, reel, rackBare, crates],
    boxes: [B('toolbox', 'c_toolbox', 2), B('locker', 'locker', 1.5), B('barrel', 'c_barrel', 1)],
    floor: [rubble, litter, tyre, planks],
    center: { ...P(3.8, 3.2, pumpCore), min: 10 },
    pipes: true,
  },
  workshop: {
    loot: 'workshop',
    wall: [workbench, workbench, rack, drumPair, reel, guns],
    boxes: [B('toolbox', 'c_toolbox', 2), B('crate', 'industrial', 1), B('locker', 'locker', 1)],
    floor: [planks, litter, tyre, rubble],
    pipes: true,
  },
  bunkroom: {
    loot: 'bedroom',
    wall: [bunk, bunk, cot, radio, crates],
    boxes: [B('locker', 'locker', 2), B('chest', 'wreck_stash', 0.8), B('suitcase', 'c_suitcase', 1), B('bag', 'c_bag', 1)],
    floor: [litter, papers, rug, bags],
    center: { ...P(2.2, 1.8, diningSet(1.2, 0.8, 'metal', 'wood')), min: 9 },
    pipes: true,
  },
  galley: {
    loot: 'kitchen',
    wall: [kitchen, stove, counter, rackBare],
    boxes: [B('fridge', 'c_fridge', 2), B('cabinet', 'c_cabinet', 1), B('trash', 'c_trash', 1)],
    floor: [litter, glass, bags],
    center: { ...P(2.6, 2.0, diningSet(2.0, 0.9, 'wood', 'wood')), min: 8 },
    pipes: true,
  },
  hold: {
    loot: 'dock',
    wall: [crates, crates, drumPair, nets, buoys, pallets, goods('fish', 0.8), goods('scrap')],
    boxes: [B('crate', 'crate', 2), B('barrel', 'c_barrel', 1.5), B('chest', 'wreck_stash', 0.6)],
    floor: [nets, litter, tyre, planks, kelpP],
    pipes: true,
  },
  lab: {
    loot: 'lab',
    wall: [labBench, labBench, tank, rack, consoleClean],
    boxes: [B('cabinet', 'c_cabinet', 1.5), B('medkit', 'c_medkit', 1.5), B('locker', 'locker', 1), B('fridge', 'c_fridge', 0.6)],
    floor: [papers, glass, litter, panel],
    center: { ...P(1.6, 1.6, (c, x, y, z) => K.tankProp(c, x, y, z, hrng(x, y, z, 511).pick(['#4af', '#6fa', '#8ff']))), min: 10 },
    posters: true,
    panels: true,
  },
  clinic: {
    loot: 'clinic',
    wall: [cot, cot, basin, rack, labBench],
    boxes: [B('medkit', 'c_medkit', 2), B('cabinet', 'c_cabinet', 1.5), B('trash', 'c_trash', 0.6)],
    floor: [papers, glass, litter],
    posters: true,
  },
  sub: {
    loot: 'dock',
    wall: [bunk, console_, radio, rackBare, crates],
    boxes: [B('locker', 'locker', 2), B('toolbox', 'c_toolbox', 1), B('ammo', 'c_ammo', 0.6), B('medkit', 'c_medkit', 0.6)],
    floor: [litter, papers, kelpP],
    center: { ...chart, min: 7 },
    pipes: true,
  },
  crypt: {
    loot: 'cult',
    wall: [coffinP, coffinP, bench, candleP, kelpP],
    boxes: [B('chest', 'wreck_stash', 1.5), B('bag', 'c_bag', 1), B('suitcase', 'c_suitcase', 0.6)],
    floor: [offer, offer, candleP, rubble, kelpP],
    center: { ...P(1.8, 2.2, altar), min: 8 },
  },
  cellar: {
    loot: 'kitchen',
    wall: [bookshelf, rackBare, crates, drumPair, mattress, boxes],
    boxes: [B('fridge', 'c_fridge', 1), B('wardrobe', 'c_wardrobe', 1), B('suitcase', 'c_suitcase', 1), B('toolbox', 'c_toolbox', 1)],
    floor: [boxes, litter, bags, kelpP, rubble],
  },
  livingCellar: {
    loot: 'living',
    wall: [sofa, armchair, tv, bookshelf, lamp, mattress],
    boxes: [B('wardrobe', 'c_wardrobe', 1.5), B('cabinet', 'c_cabinet', 1), B('suitcase', 'c_suitcase', 1)],
    floor: [rug, litter, papers, boxes],
  },
  konsortiet: {
    loot: 'office',
    wall: [whiteCrateP, consoleClean, deskMetal, files, rack],
    boxes: [B('locker', 'locker', 1.5), B('cabinet', 'c_cabinet', 1.5), B('desk', 'c_desk', 1), B('safe', 'crate', 0.4, 2)],
    floor: [papers, boxes],
    center: { ...P(3.2, 1.2, consortium), min: 10 },
  },
  cabin: {
    loot: 'living',
    wall: [seatsP, seatsP, sofa, tv, kitchen, bed],
    boxes: [B('suitcase', 'c_suitcase', 2), B('bag', 'c_bag', 1), B('wardrobe', 'c_wardrobe', 1), B('fridge', 'c_fridge', 0.6)],
    floor: [litter, papers, glass, rug],
    center: { ...P(2.2, 1.8, diningSet(1.2, 0.8, 'wood', 'wood')), min: 9 },
  },
  barracks: {
    loot: 'camp',
    wall: [bunk, mattress, bedroll, guns, workbench, sandbag, fire, crates],
    boxes: [B('ammo', 'c_ammo', 1.5), B('crate', 'crate', 1.5), B('locker', 'locker', 1), B('chest', 'wreck_stash', 0.6)],
    floor: [bedroll, litter, bags, tyre, rubble],
    center: { ...P(2.8, 2.0, diningSet(2.4, 1.0, 'wood', 'wood')), min: 9 },
  },
};

/** Sub-styles per theme with weights. */
const THEME_STYLES: Record<InteriorTheme, [string, number][]> = {
  office: [
    ['office', 4],
    ['breakroom', 1.2],
    ['washroom', 0.8],
  ],
  store: [
    ['shopfloor', 3],
    ['stockroom', 2],
    ['breakroom', 0.6],
  ],
  metro: [
    ['platform', 4],
    ['metroOffice', 1],
    ['stockroom', 0.6],
  ],
  pump: [
    ['pumphall', 3],
    ['workshop', 1.5],
  ],
  hull: [
    ['hold', 3],
    ['bunkroom', 2],
    ['galley', 1],
    ['workshop', 1],
  ],
  lab: [
    ['lab', 4],
    ['clinic', 1.5],
    ['office', 1],
  ],
  sub: [
    ['sub', 3],
    ['hold', 1],
    ['workshop', 0.6],
  ],
  crypt: [['crypt', 1]],
  cellar: [
    ['cellar', 3],
    ['livingCellar', 1.5],
    ['workshop', 0.8],
  ],
  konsortiet: [
    ['konsortiet', 3],
    ['office', 1],
    ['lab', 1],
  ],
  gondola: [
    ['cabin', 3],
    ['galley', 0.8],
    ['bunkroom', 0.8],
  ],
  fortress: [
    ['barracks', 3],
    ['workshop', 1.2],
    ['stockroom', 0.8],
  ],
};

function pickW<T extends { wt: number }>(xs: readonly T[], rng: Rng): T {
  let t = 0;
  for (const x of xs) t += x.wt;
  let r = rng.range(0, t);
  for (const x of xs) if ((r -= x.wt) <= 0) return x;
  return xs[xs.length - 1]!;
}

/**
 * Furnish one room. `keep` rectangles are never covered; furniture lines the
 * walls facing in, the centre piece (if any) sits in the middle of big rooms.
 * Returns the number of loose items and containers placed.
 */
export function dressRoom(ctx: ChunkCtx, sp: RoomSpec): { items: number; containers: number } {
  const rng = new Rng(sp.seed);
  const pool = THEME_STYLES[sp.theme];
  let r = rng.range(0, pool.reduce((a, [, w]) => a + w, 0));
  let key = pool[0]![0];
  for (const [k, w] of pool) if ((r -= w) <= 0) {
    key = k;
    break;
  }
  const st = STYLES[key]!;
  const occ: Rect[] = [...sp.keep];
  const surfaces: Surface[] = [];
  const { x: X, z: Z, y: Y, S } = sp;
  const inner = S / 2 - 0.17;
  let containers = 0,
    items = 0;

  // Centre piece first (it decides what is left for the walls), never over the keep rects.
  if (st.center && S >= st.center.min && rng.chance(0.6)) {
    const yaw = rng.chance(0.5) ? 0 : Math.PI / 2;
    const rc = rectOf(X, Z, st.center.w, st.center.d, yaw);
    if (!hits(occ, rc, 0.6)) {
      surfaces.push(...st.center.draw(ctx, X, Y, Z, yaw, sp));
      occ.push(rc);
    }
  }

  // Furniture containers for this room: 0–2.
  const want = rng.chance(0.2) ? 0 : rng.chance(0.7) ? 1 : 2;
  const boxQueue: BoxDef[] = [];
  for (let k = 0; k < want; k++) boxQueue.push(pickW(st.boxes, rng));

  // Walls in a seeded order; a cursor walks each wall placing pieces back-to-wall.
  const order = [0, 1, 2, 3].sort(() => rng.next() - 0.5);
  const cap = Math.round(S * 0.75);
  let placed = 0;
  const L = S / 2 - 0.2;
  for (const d of order) {
    const [dx, dz] = DIRS[d]!;
    const ux = -dz,
      uz = dx;
    const yaw = Math.atan2(-dx, -dz);
    let t = -L + rng.range(0, 0.7);
    for (let guard = 0; guard < 24 && t < L && placed < cap; guard++) {
      const useBox = boxQueue.length > 0 && rng.chance(0.45);
      const bd = useBox ? boxQueue[0]! : null;
      const pc = pickW(st.wall, rng);
      const gap = rng.range(0.1, 0.9);
      const skip = rng.chance(0.2);
      const [w, , dd] = bd ? K.CONTAINER_SIZE[bd.kind] : [pc.w, 0, pc.d];
      if (skip) {
        t += rng.range(0.6, 1.4);
        continue;
      }
      if (t + w > L) {
        t += 0.5;
        continue;
      }
      const c = t + w / 2;
      const off = inner - dd / 2 - 0.02;
      const px = X + dx * off + ux * c,
        pz = Z + dz * off + uz * c;
      const foot = rectOf(px, pz, w, dd, yaw);
      // Footprint plus a strip in front that must stay reachable.
      const reach = rectOf(px - dx * (dd / 2 + 0.35), pz - dz * (dd / 2 + 0.35), w, 0.7, yaw);
      if (hits(occ, foot, 0.04) || hits(occ, reach, 0)) {
        t += 0.45;
        continue;
      }
      occ.push(foot);
      if (bd) {
        boxQueue.shift();
        const s = placeContainer(ctx, bd.kind, bd.loot, px, Y, pz, yaw, bd.locked);
        if (s) surfaces.push(s);
        containers++;
      } else surfaces.push(...pc.draw(ctx, px, Y, pz, yaw, sp));
      placed++;
      t += w + gap;
    }
    // Pipes / posters on walls without an opening.
    if (!sp.doors.includes(d)) {
      const wx = X + dx * (inner - 0.05),
        wz = Z + dz * (inner - 0.05);
      if (st.pipes && rng.chance(0.6)) K.pipeRun(ctx, X + dx * (inner - 0.2), Y, Z + dz * (inner - 0.2), yaw, S - 0.6, Math.min(sp.ceil - 0.35, 2.7), rng.int(1, 3));
      if (st.posters && rng.chance(0.5)) K.poster(ctx, wx + ux * rng.range(-L / 2, L / 2), Y, wz + uz * rng.range(-L / 2, L / 2), yaw, 1.3);
    }
  }
  // Containers that found no wall slot stand free near a wall.
  for (const bd of boxQueue) {
    for (let a = 0; a < 8; a++) {
      const d = rng.int(0, 3);
      const [dx, dz] = DIRS[d]!;
      const t = rng.range(-L + 0.6, L - 0.6);
      const [w, , dd] = K.CONTAINER_SIZE[bd.kind];
      const off = inner - dd / 2 - 0.3;
      const px = X + dx * off - dz * t,
        pz = Z + dz * off + dx * t;
      const yaw = Math.atan2(-dx, -dz);
      const foot = rectOf(px, pz, w, dd, yaw);
      if (hits(occ, foot, 0.1)) continue;
      occ.push(foot);
      const s = placeContainer(ctx, bd.kind, bd.loot, px, Y, pz, yaw, bd.locked);
      if (s) surfaces.push(s);
      containers++;
      break;
    }
  }

  // Floor junk in the band between furniture and centre.
  const nf = rng.int(2, 4) + (S >= 10 ? 1 : 0);
  const band = S / 2 - 1.0;
  for (let k = 0; k < nf; k++) {
    let pc = pickW(st.floor, rng);
    if (pc.draw === kelpClump && !sp.wet) pc = papers;
    if (pc.draw === ceilingFall && !st.panels) pc = litter;
    const fx = X + rng.range(-band, band),
      fz = Z + rng.range(-band, band);
    const yaw = rng.range(0, TAU);
    const foot = rectOf(fx, fz, pc.w, pc.d, yaw);
    if (hits(occ, foot, 0.1)) continue;
    // Big flat junk only where nothing stands; small litter may touch furniture.
    occ.push(foot);
    surfaces.push(...pc.draw(ctx, fx, Y, fz, yaw, sp));
  }

  // Loose items: most on surfaces, the rest on the floor.
  const n = rng.int(6, 12) + (S >= 10 ? 2 : 0);
  const onFurniture = Math.min(n - 2, Math.round(n * 0.7));
  items += onSurfaces(ctx, st.loot, surfaces, onFurniture, rng);
  for (let a = 0; a < (n - items) * 4 && items < n; a++) {
    const fx = X + rng.range(-band - 0.3, band + 0.3),
      fz = Z + rng.range(-band - 0.3, band + 0.3);
    const rt = rectOf(fx, fz, 0.3, 0.3);
    if (hits(occ, rt, 0.05)) {
      rng.next();
      rng.next();
      rng.next();
      continue;
    }
    putLoot(ctx, st.loot, fx, Y, fz, rng);
    occ.push(rt);
    items++;
  }
  return { items, containers };
}
