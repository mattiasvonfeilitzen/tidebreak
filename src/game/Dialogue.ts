/**
 * Dialogue runner: walks a DialogueDef graph, resolves redirects, filters
 * options by condition, rolls attribute checks and applies effects.
 * UI-agnostic – DialogueUi renders `view()` and calls `choose()`.
 */
import type { DialogueDef, DialogueNode, DialogueOption } from '../data/types';
import { dialogue as dialogueDef } from '../data';
import type { AttributeId, GameStateData } from '../state/GameState';
import { applyEffects, evalCondition, type RulesEvents } from './rules';
import { clamp } from '../core/math';

export interface DialogueView {
  npc: string;
  speaker: string;
  textKey: string;
  options: { opt: DialogueOption; labelKey: string; chance: number | null }[];
}

/** Success chance of an attribute check (Fallout 4-style colour bands in UI). */
export function checkChance(attr: number, difficulty: number): number {
  return clamp(0.5 + (attr - difficulty) * 0.18, 0.05, 0.95);
}

export class DialogueRunner {
  private def: DialogueDef;
  private node: DialogueNode | null = null;
  /** Result of the last check, for UI feedback. */
  lastCheck: { success: boolean } | null = null;

  constructor(
    id: string,
    readonly npc: string,
    private s: GameStateData,
    private ev: RulesEvents,
    private rand: () => number = Math.random,
    /** Effective attribute for checks (apparel/perks/Charmör); defaults to the base value. */
    private attr: (a: AttributeId) => number = (a) => s.player.attributes[a],
  ) {
    this.def = dialogueDef(id);
    this.goto(this.def.start);
  }

  get active(): boolean {
    return this.node !== null;
  }

  private goto(id: string | undefined): void {
    let guard = 0;
    let node = id ? this.def.nodes.find((n) => n.id === id) ?? null : null;
    while (node && guard++ < 10) {
      const r = node.redirect?.find((x) => evalCondition(this.s, x.if));
      if (!r) break;
      node = this.def.nodes.find((n) => n.id === r.to) ?? null;
    }
    this.node = node;
    if (node) applyEffects(this.s, node.effects, this.ev);
  }

  view(): DialogueView | null {
    const n = this.node;
    if (!n) return null;
    const options = n.options
      .filter((o) => !o.if || evalCondition(this.s, o.if))
      .slice(0, 4)
      .map((opt) => ({
        opt,
        labelKey: `dlg.${this.def.id}.${n.id}.${opt.id}`,
        chance: opt.check ? checkChance(this.attr(opt.check.attr), opt.check.difficulty) : null,
      }));
    return { npc: this.npc, speaker: n.speaker ?? this.npc, textKey: `dlg.${this.def.id}.${n.id}.text`, options };
  }

  choose(optId: string): void {
    const v = this.view();
    const o = v?.options.find((x) => x.opt.id === optId);
    if (!o) return;
    this.lastCheck = null;
    if (o.opt.check) {
      const ok = this.rand() < (o.chance ?? 0);
      this.lastCheck = { success: ok };
      if (!ok) {
        this.goto(o.opt.check.fail);
        return;
      }
    }
    applyEffects(this.s, o.opt.effects, this.ev);
    this.goto(o.opt.next);
  }

  end(): void {
    this.node = null;
  }
}
