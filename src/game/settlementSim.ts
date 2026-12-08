/**
 * Settlement simulation (phase 5): settlers, jobs, the hourly economy, events
 * and trade routes. Pure logic on GameStateData so it can run for hours the
 * player was away and be unit-tested; Game calls `simulate` as time passes
 * and handles what needs the world (spawning raiders, settler NPCs).
 *
 * Units: food/water production and consumption are per day (one settler eats
 * 1 food and drinks 1 water a day); stockpiles are in the same units.
 */
import type { BuildableDef, SettlementDef, SettlerJob, SettlerSpec, SettlerTrait } from '../data/types';
import type { GameStateData, SettlementEvent, SettlementState, SettlerState } from '../state/GameState';
import { BUILDABLE, LOCATION, PLACEMENTS, SETTLEMENT, SETTLEMENT_DEFS, ZONE } from '../data';
import { evalCondition } from './rules';
import { perkStats } from './stats';
import { Rng, hashString } from '../core/Rng';
import { DAY, HOUR, TIDE_PERIOD, tidePhase } from './time';
import { settlementsText } from '../i18n/sv/settlements';
import { payShared, canAffordShared } from './boatLogic';
import { count, remove } from './inventory';
import type { Component } from '../data/types';

export const SETTLER_SPECS: readonly SettlerSpec[] = ['technician', 'farmer', 'guard', 'trader', 'doctor', 'smuggler'];
export const SETTLER_TRAITS: readonly SettlerTrait[] = ['diligent', 'lazy', 'suspicious', 'cheerful', 'gloomy', 'quarrelsome', 'brave', 'timid', 'generous', 'stingy', 'curious', 'seasick'];
export const SETTLER_JOBS: readonly SettlerJob[] = ['idle', 'food', 'water', 'defense', 'shop', 'clinic', 'route'];
/** Traits that can't be combined. */
const OPPOSITE: Partial<Record<SettlerTrait, SettlerTrait>> = { diligent: 'lazy', lazy: 'diligent', cheerful: 'gloomy', gloomy: 'cheerful', brave: 'timid', timid: 'brave', generous: 'stingy', stingy: 'generous' };
/** The job each specialisation is best at. */
export const SPEC_JOB: Record<SettlerSpec, SettlerJob> = { technician: 'water', farmer: 'food', guard: 'defense', trader: 'shop', doctor: 'clinic', smuggler: 'route' };
/** What a settler asks for now and then: [item, count]. */
const REQUESTS: [string, number][] = [
  ['clean_water', 3],
  ['salve', 2],
  ['filter_pill', 2],
  ['kelp_stew', 2],
  ['canned_fish', 3],
  ['antitox', 1],
  ['torn_sail', 2],
  ['rope_coil', 1],
  ['toy_boat', 1],
  ['ceramic_mug', 1],
];
/** How long an attack waits for the player before it resolves on its own. */
export const ATTACK_WINDOW = 2 * HOUR;
const LOG_MAX = 30;

// ---------------------------------------------------------------- ownership & state

export function isOwned(s: GameStateData, sid: string): boolean {
  const d = SETTLEMENT.get(sid);
  return !!d && (!d.claim || evalCondition(s, d.claim));
}

export function owned(s: GameStateData): SettlementDef[] {
  return SETTLEMENT_DEFS.filter((d) => isOwned(s, d.id));
}

/** The settlement's state with the simulation fields filled in. */
export function ensure(s: GameStateData, sid: string): SettlementState & Required<Pick<SettlementState, 'settlers' | 'food' | 'water' | 'caps' | 'happiness' | 'damaged' | 'log'>> {
  const st = (s.settlements[sid] ??= { objects: [], nextUid: 1 });
  st.settlers ??= [];
  st.food ??= 2;
  st.water ??= 2;
  st.caps ??= 0;
  st.happiness ??= 50;
  st.damaged ??= [];
  st.log ??= [];
  return st as ReturnType<typeof ensure>;
}

/** Story NPCs living there (Takbyn's villagers), as long as they are around. */
export function residents(s: GameStateData, sid: string): string[] {
  const d = SETTLEMENT.get(sid);
  return (d?.residents ?? []).filter((id) => !s.world.flags[`gone:${id}`] && livesThere(s, id, d!.location));
}

/** A story NPC counts as a villager while one of their placements puts them at the place (outcomes move people). */
function livesThere(s: GameStateData, npc: string, location: string): boolean {
  const ps = PLACEMENTS.filter((p) => p.kind === 'npc' && p.npc === npc);
  return !ps.length || ps.some((p) => p.at === location && (!p.if || evalCondition(s, p.if)));
}

export function population(s: GameStateData, sid: string): number {
  return residents(s, sid).length + ensure(s, sid).settlers.length;
}

/** Does any of the player's settlements have a settler with this specialisation? */
export function hasSpec(s: GameStateData, spec: SettlerSpec): boolean {
  return owned(s).some((d) => ensure(s, d.id).settlers.some((x) => x.spec === spec));
}

// ---------------------------------------------------------------- settlers

const FALLBACK_FIRST = ['Alva', 'Ebbe', 'Ingrid', 'Sixten', 'Majvor', 'Tore', 'Runa', 'Gösta'];
const FALLBACK_LAST = ['Tång', 'Saltsjö', 'Bryggare', 'Vrakvik'];

export function makeSettler(rng: Rng, s: GameStateData, spec?: SettlerSpec): SettlerState {
  const first = settlementsText.names.first.length ? settlementsText.names.first : FALLBACK_FIRST;
  const last = settlementsText.names.last.length ? settlementsText.names.last : FALLBACK_LAST;
  const taken = new Set(SETTLEMENT_DEFS.flatMap((d) => s.settlements[d.id]?.settlers ?? []).map((x) => x.name));
  let name = '';
  for (let i = 0; i < 20 && (!name || taken.has(name)); i++) name = `${rng.pick(first)} ${rng.pick(last)}`;
  const t1 = rng.pick(SETTLER_TRAITS);
  let t2 = rng.pick(SETTLER_TRAITS);
  while (t2 === t1 || OPPOSITE[t1] === t2) t2 = rng.pick(SETTLER_TRAITS);
  const n = (s.world.flags['settler:next'] as number) || 1;
  s.world.flags['settler:next'] = n + 1;
  return { id: `settler:${n}`, name, seed: Math.floor(rng.next() * 1e9), traits: [t1, t2], spec: spec ?? rng.pick(SETTLER_SPECS), job: 'idle', happiness: 55 };
}

export function findSettler(s: GameStateData, id: string): { sid: string; settler: SettlerState } | null {
  for (const d of SETTLEMENT_DEFS) {
    const x = s.settlements[d.id]?.settlers?.find((y) => y.id === id);
    if (x) return { sid: d.id, settler: x };
  }
  return null;
}

/** How much one settler gets done at a job (crop food units, defence points…). */
export function workRate(x: SettlerState, job: SettlerJob): number {
  let r = 6;
  if (SPEC_JOB[x.spec] === job) r *= 1.5;
  if (x.traits.includes('diligent')) r *= 1.25;
  if (x.traits.includes('lazy')) r *= 0.75;
  return r * (0.75 + x.happiness / 200);
}

// ---------------------------------------------------------------- economy

export interface SimEnv {
  /** 0–1: how hard the tide is running (tidal turbines). */
  tideRate: number;
  /** 0–1 storm intensity. */
  storm: number;
  /** The player is in or near this settlement. */
  present: boolean;
}

export interface SettlementStats {
  settlers: number;
  /** Per day. */
  food: number;
  water: number;
  foodUse: number;
  waterUse: number;
  power: number;
  powerNeed: number;
  defense: number;
  beds: number;
  happiness: number;
  /** Caps per day from staffed stalls. */
  income: number;
  /** Work capacity vs what the objects could give, per job. */
  jobs: Record<'food' | 'defense' | 'shop' | 'clinic', { have: number; want: number }>;
  clinic: boolean;
  beacon: boolean;
  damaged: number;
  /** Comfort from decor, lights and furniture (feeds happiness). */
  decor: number;
}

/** 0–1: how fast the tide is changing now (turbines peak between tides). */
export function tideRate(time: number): number {
  return Math.abs(Math.sin((time / TIDE_PERIOD) * Math.PI * 2));
}

export function stats(s: GameStateData, sid: string, env: Pick<SimEnv, 'tideRate'> = { tideRate: 0.5 }): SettlementStats {
  const st = ensure(s, sid);
  const broken = new Set(st.damaged);
  const live: BuildableDef[] = [];
  for (const o of st.objects) {
    const d = BUILDABLE.get(o.b);
    if (d && !broken.has(o.uid)) live.push(d);
  }
  const n = population(s, sid);
  // Power: settlement-wide grid; short supply scales every consumer down.
  let power = 0,
    powerNeed = 0;
  for (const d of live) {
    const p = d.provides?.power ?? 0;
    power += d.tidal ? p * (0.3 + 1.2 * env.tideRate) : p;
    powerNeed += d.power ?? 0;
  }
  const grid = powerNeed > 0 ? Math.min(1, power / powerNeed) : 1;
  const eff = (d: BuildableDef) => (d.power ? grid : 1);
  // Work capacity: generated settlers by job; residents help wherever needed.
  const cap = { food: 0, water: 0, defense: 0, shop: 0, clinic: 0 };
  const guards = { n: 0, bonus: 0 };
  for (const x of st.settlers) {
    if (x.job === 'food' || x.job === 'defense') cap[x.job] += workRate(x, x.job);
    if (x.job === 'water') cap.water += 1 + (x.spec === 'technician' ? 1 : 0);
    if (x.job === 'shop') cap.shop += x.spec === 'trader' ? 2 : 1;
    if (x.job === 'clinic' && x.spec === 'doctor') cap.clinic += 1;
    if (x.job === 'defense') {
      guards.n++;
      guards.bonus += x.spec === 'guard' ? 4 : 2;
      if (x.traits.includes('brave')) guards.bonus += 1;
      if (x.traits.includes('timid')) guards.bonus -= 1;
    }
  }
  let resident = residents(s, sid).length * 4;
  const want = { food: 0, defense: 0, shop: 0, clinic: 0 };
  let food = 0,
    water = 0,
    defense = 0,
    beds = 0,
    happy = 0,
    beacon = false;
  for (const d of live) {
    const p = d.provides ?? {};
    const e = eff(d);
    beds += p.beds ?? 0;
    happy += (p.happiness ?? 0) * e;
    if (d.beacon && e >= 1) beacon = true;
    if (d.work === 'food') want.food += (p.food ?? 0) * e;
    else food += (p.food ?? 0) * e;
    if (d.work === 'defense') want.defense += (p.defense ?? 0) * e;
    else defense += (p.defense ?? 0) * e;
    if (d.work === 'shop') want.shop += 1;
    if (d.work === 'clinic') want.clinic += 1;
    water += (p.water ?? 0) * e;
  }
  // Residents fill in on crops first, then on guard duty.
  const fillFood = Math.max(0, Math.min(resident, want.food - cap.food));
  resident -= fillFood;
  const fillDef = Math.max(0, Math.min(resident, want.defense - cap.defense));
  food += Math.min(want.food, cap.food + fillFood);
  defense += Math.min(want.defense, cap.defense + fillDef) + guards.bonus;
  water *= 1 + 0.2 * Math.min(2, cap.water);
  const shops = Math.min(want.shop, cap.shop);
  const clinic = Math.min(want.clinic, cap.clinic) > 0;
  const income = shops * 15 * (st.settlers.some((x) => x.job === 'shop' && x.spec === 'trader') ? 2 : 1);
  return {
    settlers: n,
    food: round(food),
    water: round(water),
    foodUse: n,
    waterUse: n,
    power: round(power),
    powerNeed: round(powerNeed),
    defense: Math.round(defense),
    beds,
    happiness: Math.round(st.happiness),
    income,
    jobs: {
      food: { have: round(cap.food + fillFood), want: round(want.food) },
      defense: { have: round(cap.defense + fillDef), want: round(want.defense) },
      shop: { have: cap.shop, want: want.shop },
      clinic: { have: cap.clinic, want: want.clinic },
    },
    clinic,
    beacon,
    damaged: st.damaged.length,
    decor: round(happy),
  };
}

const round = (v: number) => Math.round(v * 10) / 10;

/** Where a settler's happiness is heading. */
export function targetHappiness(s: GameStateData, sid: string, st: SettlementStats, x?: SettlerState): number {
  const set = ensure(s, sid);
  const decor = st.decor;
  let h = 35;
  h += st.food >= st.foodUse || set.food > 0.5 ? 10 : -15;
  h += st.water >= st.waterUse || set.water > 0.5 ? 10 : -15;
  h += st.beds >= st.settlers ? 10 : -10 * ((st.settlers - st.beds) / Math.max(1, st.settlers));
  h += Math.min(20, decor * 2);
  if (st.defense >= st.settlers * 2) h += 5;
  if (st.income > 0) h += 5;
  if (st.clinic) h += 5;
  h -= Math.min(15, st.damaged * 3);
  h += perkStats(s).settlerHappiness ?? 0;
  if (x) {
    if (x.traits.includes('cheerful')) h += 8;
    if (x.traits.includes('gloomy')) h -= 8;
    if (x.traits.includes('quarrelsome')) h -= 3;
    if (x.traits.includes('seasick')) h -= 4;
    if (x.traits.includes('lazy') && x.job === 'idle') h += 4;
    if (x.job === 'idle' && x.traits.includes('diligent')) h -= 6;
    if (set.conflict && (set.conflict.a === x.id || set.conflict.b === x.id)) h -= 12;
  }
  return Math.max(0, Math.min(100, h));
}

// ---------------------------------------------------------------- the hourly tick

function log(st: SettlementState, t: number, key: string, params?: SettlementEvent['params']): SettlementEvent {
  const e: SettlementEvent = { t, key, params };
  st.log!.push(e);
  if (st.log!.length > LOG_MAX) st.log!.splice(0, st.log!.length - LOG_MAX);
  return e;
}

function name(sid: string): string {
  return SETTLEMENT.get(sid)?.location ?? sid;
}

/** Strength of an attack on a settlement, in defence points. */
export function attackStrength(s: GameStateData, sid: string, rng: Rng): number {
  const d = SETTLEMENT.get(sid)!;
  const zone = ZONE.get(LOCATION.get(d.location)?.zone ?? '');
  const lvl = Math.max(s.player.level, zone?.levelRange[0] ?? 1);
  return Math.round(4 + lvl * 0.7 + d.danger * 8 + rng.range(0, 4));
}

/** Damage `n` random productive objects (not walls and floors). */
function breakThings(st: SettlementState, rng: Rng, n: number): string[] {
  const broken = new Set(st.damaged);
  const can = st.objects.filter((o) => {
    const d = BUILDABLE.get(o.b);
    return d && !broken.has(o.uid) && d.category !== 'structure' && (d.provides || d.power || d.work);
  });
  const out: string[] = [];
  for (let i = 0; i < n && can.length; i++) {
    const o = can.splice(Math.floor(rng.next() * can.length), 1)[0]!;
    st.damaged!.push(o.uid);
    out.push(o.b);
  }
  return out;
}

/** Settle an attack the player wasn't there for (or left): defence against strength. */
export function resolveAttack(s: GameStateData, sid: string, rng: Rng, kind: 'raid' | 'creatures', strength: number, won?: boolean): SettlementEvent {
  const st = ensure(s, sid);
  const def = stats(s, sid).defense;
  st.attack = undefined;
  const win = won ?? rng.chance(Math.min(0.95, def <= 0 ? 0.05 : (def / (def + strength)) * 1.15));
  const t = s.world.time;
  if (win) {
    for (const x of st.settlers) x.happiness = Math.min(100, x.happiness + 3);
    return log(st, t, `${kind}.won`, { s: name(sid) });
  }
  st.food = round(st.food * 0.5);
  st.water = round(st.water * 0.5);
  st.caps = Math.floor(st.caps * 0.5);
  const lost = breakThings(st, rng, rng.int(1, 3));
  for (const x of st.settlers) x.happiness = Math.max(0, x.happiness - 10);
  return log(st, t, `${kind}.lost`, { s: name(sid), x: lost.length });
}

/**
 * Simulate one hour. Returns the events that happened (also kept in the log).
 * An attack while the player is present is only announced (st.attack); Game
 * spawns the attackers and calls resolveAttack when it is over.
 */
export function tick(s: GameStateData, sid: string, rng: Rng, env: SimEnv): SettlementEvent[] {
  const d = SETTLEMENT.get(sid)!;
  const st = ensure(s, sid);
  const t = s.world.time;
  const out: SettlementEvent[] = [];
  const now = stats(s, sid, env);
  // ---- stockpiles
  const cap = 20 + 5 * now.settlers;
  const wasFood = st.food,
    wasWater = st.water;
  st.food = round(Math.max(0, Math.min(cap, st.food + (now.food - now.foodUse) / 24)));
  st.water = round(Math.max(0, Math.min(cap, st.water + (now.water - now.waterUse) / 24)));
  if (st.food === 0 && wasFood > 0 && now.settlers > 0) out.push(log(st, t, 'hungry', { s: name(sid) }));
  if (st.water === 0 && wasWater > 0 && now.settlers > 0) out.push(log(st, t, 'thirsty', { s: name(sid) }));
  st.caps += now.income / 24;
  // ---- happiness eases towards its target; long unhappiness makes people leave
  let sum = 0;
  for (const x of [...st.settlers]) {
    const target = targetHappiness(s, sid, now, x);
    x.happiness += Math.sign(target - x.happiness) * Math.min(2, Math.abs(target - x.happiness));
    sum += x.happiness;
    x.sulk = x.happiness < 20 ? (x.sulk ?? 0) + 1 : 0;
    if ((x.sulk ?? 0) > 24 && rng.chance(0.1)) {
      st.settlers.splice(st.settlers.indexOf(x), 1);
      out.push(log(st, t, 'leave', { s: name(sid), n: x.name }));
    }
  }
  const resid = residents(s, sid).length;
  sum += resid * targetHappiness(s, sid, now);
  st.happiness = now.settlers ? Math.round(sum / Math.max(1, st.settlers.length + resid)) : 50;
  // ---- arrivals: free beds and room bring people, the radio brings them faster
  const n = population(s, sid);
  if (now.beds > n && n < d.maxSettlers && rng.chance((now.beacon ? 1 / 10 : 1 / 72) * (st.happiness >= 40 ? 1 : 0.3))) {
    const x = makeSettler(rng, s);
    x.job = autoJob(s, sid, x);
    st.settlers.push(x);
    out.push(log(st, t, 'arrive', { s: name(sid), n: x.name }));
  }
  // ---- attacks: more likely when the stores are tempting and the walls thin
  if (!st.attack) {
    const lure = Math.min(1, (st.food + st.water + st.caps / 20) / (now.defense * 3 + 5));
    const pDay = 0.12 * d.danger * (0.5 + lure);
    if (n > 0 && rng.chance(pDay / 24)) {
      const kind = tidePhase(t) === 'high' && rng.chance(0.6) ? 'creatures' : 'raid';
      const strength = attackStrength(s, sid, rng);
      if (env.present) {
        st.attack = { kind, strength, until: t + ATTACK_WINDOW };
        out.push(log(st, t, `${kind}.incoming`, { s: name(sid) }));
      } else out.push(resolveAttack(s, sid, rng, kind, strength));
    }
  } else if (t >= st.attack.until || !env.present) out.push(resolveAttack(s, sid, rng, st.attack.kind, st.attack.strength));
  // ---- storms break exposed machinery
  if (env.storm > 0.5 && rng.chance(0.04)) {
    const b = breakThings(st, rng, 1);
    if (b.length) out.push(log(st, t, 'storm.damage', { s: name(sid), item: b[0]! }));
  }
  // ---- quarrels and requests
  if (st.conflict && t >= st.conflict.until) {
    st.conflict = undefined;
    out.push(log(st, t, 'conflict.resolved', { s: name(sid) }));
  }
  const hothead = st.settlers.find((x) => x.traits.includes('quarrelsome'));
  if (!st.conflict && hothead && st.settlers.length >= 2 && rng.chance(0.15 / 24)) {
    const other = rng.pick(st.settlers.filter((x) => x !== hothead));
    st.conflict = { a: hothead.id, b: other.id, until: t + 2 * DAY };
    out.push(log(st, t, 'conflict.start', { s: name(sid), n: hothead.name, m: other.name }));
  }
  if (st.request && t >= st.request.until) st.request = undefined;
  if (!st.request && st.settlers.length && rng.chance(0.2 / 24)) {
    const x = rng.pick(st.settlers);
    const [item, count] = rng.pick(REQUESTS);
    st.request = { settler: x.id, item, count, until: t + 3 * DAY };
    out.push(log(st, t, 'request.ask', { s: name(sid), n: x.name, item, x: count }));
  }
  return out;
}

/** The job a newcomer takes: their speciality if there is work for it, else what is short. */
export function autoJob(s: GameStateData, sid: string, x: SettlerState): SettlerJob {
  const st = stats(s, sid);
  const own = SPEC_JOB[x.spec];
  const short = (j: 'food' | 'defense' | 'shop' | 'clinic') => st.jobs[j].want > st.jobs[j].have;
  if ((own === 'food' || own === 'defense' || own === 'shop' || own === 'clinic') && short(own)) return own;
  if (own === 'water' && st.water > 0) return 'water';
  for (const j of ['food', 'defense', 'shop'] as const) if (short(j)) return j;
  return 'idle';
}

// ---------------------------------------------------------------- trade routes

/** Can this settler run a caravan? Smugglers can; anyone with Kvartermästare. */
export function canRunRoute(s: GameStateData, x: SettlerState): boolean {
  return x.spec === 'smuggler' || (perkStats(s).settlementSupply ?? 0) > 0;
}

/** Pairs of owned settlements linked by a caravan. */
export function routes(s: GameStateData): [string, string][] {
  const out: [string, string][] = [];
  for (const d of owned(s))
    for (const x of ensure(s, d.id).settlers)
      if (x.job === 'route' && x.route && x.route !== d.id && isOwned(s, x.route)) {
        const pair = [d.id, x.route].sort() as [string, string];
        if (!out.some((p) => p[0] === pair[0] && p[1] === pair[1])) out.push(pair);
      }
  return out;
}

/** Where a settlement's caravan boat moors (world position at the water line). */
export function dockPos(sid: string): [number, number, number] | null {
  const d = SETTLEMENT.get(sid);
  const loc = d && LOCATION.get(d.location);
  if (!d || !loc) return null;
  return [loc.pos[0] + d.dock[0], loc.pos[1] + d.dock[1], loc.pos[2] + d.dock[2]];
}

/**
 * The caravan on a route keeps a daily round: six hours moored at each end and
 * six hours out on the water each way (its hour offset comes from the route).
 */
export function caravanAt(a: string, b: string, time: number): { docked: string | null; x: number; z: number; heading: number } | null {
  const A = dockPos(a),
    B = dockPos(b);
  if (!A || !B) return null;
  const offset = (hashString(`${a}|${b}`) % 24) * HOUR;
  const f = (((time + offset) % DAY) + DAY) % DAY / DAY;
  const heading = Math.atan2(B[0] - A[0], B[2] - A[2]);
  if (f < 0.25) return { docked: a, x: A[0], z: A[2], heading };
  if (f >= 0.5 && f < 0.75) return { docked: b, x: B[0], z: B[2], heading: heading + Math.PI };
  const out = f < 0.5;
  const k = out ? (f - 0.25) / 0.25 : (f - 0.75) / 0.25;
  const [P, Q] = out ? [A, B] : [B, A];
  return { docked: null, x: P[0] + (Q[0] - P[0]) * k, z: P[2] + (Q[2] - P[2]) * k, heading: out ? heading : heading + Math.PI };
}

/** Caravans even out food and water along each route (a quarter of the gap an hour). */
function shareStores(s: GameStateData): void {
  for (const [a, b] of routes(s)) {
    const A = ensure(s, a),
      B = ensure(s, b);
    for (const k of ['food', 'water'] as const) {
      const move = (A[k] - B[k]) / 8;
      A[k] = round(A[k] - move);
      B[k] = round(B[k] + move);
    }
  }
}

/** Once a day per route: the caravan arrives, or is lost on the way (dangerous waters). */
function caravanDay(s: GameStateData, rng: Rng): SettlementEvent[] {
  const out: SettlementEvent[] = [];
  for (const [a, b] of routes(s)) {
    const da = SETTLEMENT.get(a)!,
      db = SETTLEMENT.get(b)!;
    const A = ensure(s, a);
    if (rng.chance(0.06 * ((da.danger + db.danger) / 2))) {
      A.food = round(A.food * 0.7);
      out.push(log(A, s.world.time, 'caravan.lost', { s: name(a), m: name(b) }));
    } else out.push(log(A, s.world.time, 'caravan.arrived', { s: name(a), m: name(b) }));
  }
  return out;
}

// ---------------------------------------------------------------- driving the clock

/**
 * Run every owned settlement up to the current world time, an hour at a time
 * (at most two days are simulated in detail after a long absence).
 * `present(sid)` tells whether the player is there. Returns all new events.
 */
export function simulate(s: GameStateData, envAt: (time: number) => Omit<SimEnv, 'present'>, present: (sid: string) => boolean): { sid: string; e: SettlementEvent }[] {
  const out: { sid: string; e: SettlementEvent }[] = [];
  const now = s.world.time;
  for (const d of owned(s)) {
    const st = ensure(s, d.id);
    st.lastTick ??= now;
    if (now - st.lastTick > 2 * DAY) st.lastTick = now - 2 * DAY;
  }
  // Step all settlements together so caravans see each other's stores.
  for (;;) {
    const due = owned(s).filter((d) => now - ensure(s, d.id).lastTick! >= HOUR);
    if (!due.length) break;
    for (const d of due) {
      const st = ensure(s, d.id);
      const t = st.lastTick! + HOUR;
      const saved = s.world.time;
      s.world.time = t;
      const rng = new Rng((Math.floor(t / HOUR) * 2654435761) ^ s.world.seed ^ d.id.length * 97);
      for (const e of tick(s, d.id, rng, { ...envAt(t), present: present(d.id) })) out.push({ sid: d.id, e });
      st.lastTick = t;
      if (Math.floor(t / DAY) !== Math.floor((t - HOUR) / DAY) && d === due[0]) for (const e of caravanDay(s, rng)) out.push({ sid: d.id, e });
      s.world.time = saved;
    }
    shareStores(s);
  }
  return out;
}

// ---------------------------------------------------------------- player actions

/** Components needed to repair everything broken (half the build cost). */
export function repairCost(s: GameStateData, sid: string): Partial<Record<Component, number>> {
  const st = ensure(s, sid);
  const cost: Partial<Record<Component, number>> = {};
  for (const uid of st.damaged) {
    const o = st.objects.find((x) => x.uid === uid);
    const d = o && BUILDABLE.get(o.b);
    for (const [k, v] of Object.entries(d?.cost ?? {})) cost[k as Component] = (cost[k as Component] ?? 0) + Math.ceil((v as number) / 2);
  }
  return cost;
}

export function canRepair(s: GameStateData, sid: string): boolean {
  return ensure(s, sid).damaged.length > 0 && canAffordShared(s, repairCost(s, sid));
}

export function repairAll(s: GameStateData, sid: string): boolean {
  const st = ensure(s, sid);
  if (!st.damaged.length || !payShared(s, repairCost(s, sid))) return false;
  st.damaged = [];
  return true;
}

/** Hand the shops' takings to the player. */
export function collectCaps(s: GameStateData, sid: string): number {
  const st = ensure(s, sid);
  const n = Math.floor(st.caps);
  st.caps -= n;
  s.caps += n;
  return n;
}

export function assignJob(s: GameStateData, id: string, job: SettlerJob, route?: string): boolean {
  const f = findSettler(s, id);
  if (!f) return false;
  if (job === 'route' && (!route || route === f.sid || !isOwned(s, route) || !canRunRoute(s, f.settler))) return false;
  f.settler.job = job;
  f.settler.route = job === 'route' ? route : undefined;
  return true;
}

const SPEC_OUTFIT: Record<SettlerSpec, string> = { technician: 'diver', farmer: 'farmer', guard: 'flottan', trader: 'broker', doctor: 'medic', smuggler: 'fisher' };

/** A settler's look, from their seed and work clothes. */
export function settlerLook(x: SettlerState): { skin: number; hair: number; hairColor: number; outfit: string; height: number; body: 'm' | 'f' } {
  const r = new Rng(x.seed);
  const look = { skin: r.int(0, 4), hair: r.int(0, 3), hairColor: r.int(0, 5), outfit: SPEC_OUTFIT[x.spec], height: 0.92 + r.next() * 0.14 };
  // Drawn last so the earlier looks stay what they were. The body follows the
  // first name when it is clearly female or male, else the seed decides.
  const seeded: 'm' | 'f' = r.next() < 0.5 ? 'f' : 'm';
  return { ...look, body: nameBody(x.name) ?? seeded };
}

/** Female names in the mixed tail of the name list (after the 30 female and 30 male names). */
const FEMALE_TAIL = new Set(['Bodil', 'Eira', 'Freja', 'Idun', 'Linnéa', 'Noomi', 'Ingrid', 'Majvor', 'Runa']);
const MALE_TAIL = new Set(['Alrik', 'Dag', 'Rasmus', 'Ebbe', 'Sixten', 'Tore', 'Gösta']);

/** 'f' / 'm' when a settler's first name says so, null for neutral or unknown names. */
export function nameBody(name: string): 'm' | 'f' | null {
  const fn = name.split(' ')[0] ?? '';
  if (FEMALE_TAIL.has(fn)) return 'f';
  if (MALE_TAIL.has(fn)) return 'm';
  const i = settlementsText.names.first.indexOf(fn);
  if (i < 0 || i >= 60) return null;
  return i < 30 ? 'f' : 'm';
}

/** Difficulty of talking a quarrel down (Charisma check). */
export const CALM_DIFFICULTY = 4;

/**
 * Try to talk the quarrel down; `success` is the Charisma check's outcome.
 * A failed try sours both parties and can't be repeated for this quarrel.
 */
export function settleConflict(s: GameStateData, sid: string, success = true): boolean {
  const st = ensure(s, sid);
  const c = st.conflict;
  if (!c || c.tried) return false;
  const both = st.settlers.filter((x) => x.id === c.a || x.id === c.b);
  if (!success) {
    c.tried = true;
    for (const x of both) x.happiness = Math.max(0, x.happiness - 5);
    return false;
  }
  for (const x of both) x.happiness = Math.min(100, x.happiness + 8);
  st.conflict = undefined;
  log(st, s.world.time, 'conflict.resolved', { s: name(sid) });
  return true;
}

/** Hand over what a settler asked for. */
export function giveRequest(s: GameStateData, sid: string): SettlerState | null {
  const st = ensure(s, sid);
  const r = st.request;
  const x = r && findSettler(s, r.settler)?.settler;
  if (!r || !x || count(s.inventory, r.item) < r.count) return null;
  remove(s.inventory, r.item, r.count);
  x.happiness = Math.min(100, x.happiness + 15);
  for (const o of st.settlers) if (o !== x) o.happiness = Math.min(100, o.happiness + 3);
  st.request = undefined;
  log(st, s.world.time, 'request.done', { s: name(sid), n: x.name, item: r.item, x: r.count });
  return x;
}

/** Send a settler to live in another settlement. */
export function moveSettler(s: GameStateData, id: string, to: string): boolean {
  const f = findSettler(s, id);
  if (!f || f.sid === to || !isOwned(s, to) || population(s, to) >= SETTLEMENT.get(to)!.maxSettlers) return false;
  const from = ensure(s, f.sid).settlers;
  from.splice(from.indexOf(f.settler), 1);
  f.settler.job = 'idle';
  f.settler.route = undefined;
  ensure(s, to).settlers.push(f.settler);
  return true;
}
