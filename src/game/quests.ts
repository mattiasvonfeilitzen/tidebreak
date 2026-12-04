/**
 * Quest engine – a state machine per quest:
 *   stage → objectives (+ optional ones) → next stage | branch | done.
 * Progress counters live in world flags as `q:<quest>:<objective>`.
 * The engine is driven by notifications from gameplay (kill, talk, goto,
 * collect, build, interact) and by effects from dialogue.
 */
import type { GameStateData } from '../state/GameState';
import type { ObjectiveDef, QuestStageDef } from '../data/types';
import { QUEST, DIALOGUES, quest as questDef } from '../data';
import { applyEffects, evalCondition, resolveVar, type RulesEvents } from './rules';
import { count } from './inventory';
import { tidePhase } from './time';

export interface QuestEvents {
  started(id: string): void;
  stage(id: string, stage: number): void;
  objective(id: string, obj: string): void;
  completed(id: string): void;
  failed(id: string): void;
}

export class QuestEngine {
  constructor(
    private s: GameStateData,
    private ev: QuestEvents,
    private rules: Omit<RulesEvents, 'startQuest' | 'setStage' | 'completeObjective' | 'completeQuest' | 'failQuest'>,
  ) {}

  /** Rules events with quest-related callbacks routed back into the engine. */
  get rulesEvents(): RulesEvents {
    return {
      ...this.rules,
      startQuest: (id) => this.start(id),
      setStage: (q, n) => this.setStage(q, n),
      completeObjective: (q, o) => this.completeObjective(q, o),
      completeQuest: (id) => this.complete(id),
      failQuest: (id) => this.fail(id),
    };
  }

  setState(s: GameStateData): void {
    this.s = s;
  }

  start(id: string): void {
    if (this.s.quests[id]) return;
    const def = questDef(id);
    const first = def.stages[0]!;
    this.s.quests[id] = { stage: first.n, done: [], status: 'active', startedAt: this.s.world.time };
    if (!this.s.trackedQuest || def.type === 'main') this.s.trackedQuest = id;
    this.ev.started(id);
    applyEffects(this.s, first.onEnter, this.rulesEvents);
    this.check(id);
  }

  setStage(id: string, n: number): void {
    const q = this.s.quests[id];
    if (!q) {
      this.start(id);
      return this.setStage(id, n);
    }
    const st = this.stageDef(id, n);
    if (!st) return;
    q.stage = n;
    q.done = [];
    this.ev.stage(id, n);
    applyEffects(this.s, st.onEnter, this.rulesEvents);
    this.check(id);
  }

  stageDef(id: string, n?: number): QuestStageDef | undefined {
    const q = this.s.quests[id];
    return QUEST.get(id)?.stages.find((s) => s.n === (n ?? q?.stage));
  }

  /** Visible objectives of the current stage. */
  objectives(id: string): (ObjectiveDef & { done: boolean; progress: number })[] {
    const q = this.s.quests[id];
    const st = this.stageDef(id);
    if (!q || !st || q.status !== 'active') return [];
    return st.objectives
      .filter((o) => !o.hidden || this.s.world.flags[`reveal:${id}:${o.id}`])
      .map((o) => ({ ...o, done: q.done.includes(o.id), progress: this.progress(id, o) }));
  }

  progress(id: string, o: ObjectiveDef): number {
    if (o.kind === 'collect') return Math.min(o.count ?? 1, count(this.s.inventory, o.target));
    return (this.s.world.flags[`q:${id}:${o.id}`] as number) || 0;
  }

  completeObjective(id: string, objId: string): void {
    const q = this.s.quests[id];
    if (!q || q.status !== 'active' || q.done.includes(objId)) return;
    const st = this.stageDef(id);
    const o = st?.objectives.find((x) => x.id === objId);
    if (!o) return;
    q.done.push(objId);
    this.ev.objective(id, objId);
    applyEffects(this.s, o.effects, this.rulesEvents);
    this.check(id);
  }

  /** Advance if all required objectives at the current stage are done. */
  check(id: string): void {
    const q = this.s.quests[id];
    const st = this.stageDef(id);
    if (!q || !st || q.status !== 'active') return;
    // Collect objectives are satisfied by inventory state, flag objectives by world flags.
    for (const o of st.objectives) {
      if (q.done.includes(o.id)) continue;
      if ((o.kind === 'collect' && count(this.s.inventory, o.target) >= (o.count ?? 1)) || (o.kind === 'flag' && this.s.world.flags[o.target])) {
        q.done.push(o.id);
        this.ev.objective(id, o.id);
        applyEffects(this.s, o.effects, this.rulesEvents);
        if (this.s.quests[id]?.stage !== st.n || this.s.quests[id]?.status !== 'active') return;
      }
    }
    const required = st.objectives.filter((o) => !o.optional);
    if (!required.every((o) => q.done.includes(o.id))) return;
    applyEffects(this.s, st.onComplete, this.rulesEvents);
    if (this.s.quests[id]?.stage !== st.n) return; // an effect moved the stage
    let next = st.next;
    for (const b of st.branches ?? [])
      if (evalCondition(this.s, b.when)) {
        next = b.next;
        break;
      }
    if (next === 'done') this.complete(id);
    else this.setStage(id, next);
  }

  complete(id: string): void {
    const q = this.s.quests[id];
    if (!q || q.status !== 'active') return;
    q.status = 'completed';
    if (this.s.trackedQuest === id) this.s.trackedQuest = this.firstActive();
    this.ev.completed(id);
    applyEffects(this.s, questDef(id).rewards, this.rulesEvents);
  }

  fail(id: string): void {
    const q = this.s.quests[id];
    if (!q || q.status !== 'active') return;
    q.status = 'failed';
    if (this.s.trackedQuest === id) this.s.trackedQuest = this.firstActive();
    this.ev.failed(id);
  }

  firstActive(): string | null {
    return Object.entries(this.s.quests).find(([, q]) => q.status === 'active')?.[0] ?? null;
  }

  active(): string[] {
    return Object.entries(this.s.quests)
      .filter(([, q]) => q.status === 'active')
      .map(([k]) => k);
  }

  // ---------------------------------------------------------------- notifications
  private bump(kind: ObjectiveDef['kind'], target: string, n = 1, skip?: Set<string>): void {
    for (const id of this.active()) {
      const st = this.stageDef(id);
      const q = this.s.quests[id]!;
      for (const o of st?.objectives ?? []) {
        if (o.kind !== kind || o.target !== target || q.done.includes(o.id) || skip?.has(`${id}/${o.id}`)) continue;
        if (o.requiresTide && tidePhase(this.s.world.time) !== o.requiresTide && kind !== 'collect') continue;
        const key = `q:${id}:${o.id}`;
        const v = ((this.s.world.flags[key] as number) || 0) + n;
        this.s.world.flags[key] = v;
        if (v >= (o.count ?? 1)) this.completeObjective(id, o.id);
      }
    }
  }

  onKill(tag: string): void {
    this.bump('kill', tag);
  }
  onTalk(npc: string): void {
    // A talk objective that some dialogue choice completes explicitly waits for that
    // choice; any other talk objective completes when the conversation ends.
    this.bump('talk', npc, 1, explicitTalk());
  }
  onInteract(id: string): void {
    this.bump('interact', id);
  }
  onBuild(buildable: string): void {
    this.bump('build', buildable);
  }
  onFlag(): void {
    for (const id of this.active()) this.check(id);
  }
  onInventoryChanged(): void {
    for (const id of this.active()) this.check(id);
  }
  /** goto objectives: called with a resolver from location/marker id to a position. */
  onPosition(x: number, z: number, y: number, resolve: (target: string) => [number, number, number] | null): void {
    for (const id of this.active()) {
      const st = this.stageDef(id);
      const q = this.s.quests[id]!;
      for (const o of st?.objectives ?? []) {
        if ((o.kind !== 'goto' && o.kind !== 'dive') || q.done.includes(o.id)) continue;
        const p = resolve(resolveVar(this.s, o.target));
        if (!p) continue;
        if (Math.hypot(p[0] - x, p[2] - z) < (o.radius ?? 10) && Math.abs(p[1] - y) < Math.max(12, o.radius ?? 10)) this.completeObjective(id, o.id);
      }
    }
  }
}

let explicit: Set<string> | null = null;
/** "quest/objective" pairs that a dialogue effect completes explicitly. */
function explicitTalk(): Set<string> {
  if (explicit) return explicit;
  explicit = new Set();
  for (const d of DIALOGUES)
    for (const n of d.nodes)
      for (const e of [...(n.effects ?? []), ...n.options.flatMap((o) => o.effects ?? [])])
        if ('completeObjective' in e) explicit.add(`${e.completeObjective.quest}/${e.completeObjective.objective}`);
  return explicit;
}
