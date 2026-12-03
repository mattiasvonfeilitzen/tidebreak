/**
 * Terminal hacking (pure, unit-tested). A touch-friendly word game:
 * pick the password among same-length words; each wrong guess reports its
 * likeness (letters in the right position). Four attempts; failing locks
 * the terminal for a while. Hackare ranks give "trace" hints that remove
 * wrong words. Lock levels: 0 Enkel, 1 Avancerad, 2 Expert, 3 Mästare.
 */
import type { Rng } from '../core/Rng';

export const HACK_LEVELS = [
  { len: 5, words: 8 },
  { len: 6, words: 10 },
  { len: 7, words: 12 },
  { len: 8, words: 14 },
] as const;
export const HACK_ATTEMPTS = 4;
/** Game seconds a terminal stays locked after a failed hack. */
export const HACK_LOCKOUT = 10 * 60;

export function likeness(a: string, b: string): number {
  let n = 0;
  for (let i = 0; i < Math.min(a.length, b.length); i++) if (a[i] === b[i]) n++;
  return n;
}

/** Can a player with Hackare `rank` try a terminal of `level`? 'breaker' = only with a Kodbrytare. */
export function canAttempt(level: number, rank: number, hasBreaker: boolean): 'ok' | 'breaker' | 'no' {
  if (rank >= level) return 'ok';
  if (hasBreaker && rank + 1 >= level) return 'breaker';
  return 'no';
}

export class HackGame {
  readonly words: string[];
  readonly password: string;
  attempts = HACK_ATTEMPTS;
  hints: number;
  readonly removed = new Set<string>();
  readonly log: { word: string; likeness: number }[] = [];
  status: 'play' | 'won' | 'locked' = 'play';

  constructor(pool: readonly string[], level: number, rank: number, rng: Rng) {
    const L = HACK_LEVELS[Math.max(0, Math.min(3, level))]!;
    const cands = [...new Set(pool.filter((w) => w.length === L.len))];
    if (cands.length < 4) throw new Error(`hack word pool too small for length ${L.len}`);
    const pw = rng.pick(cands);
    // Prefer words that share letters with the password (useful likeness feedback).
    const others = cands
      .filter((w) => w !== pw)
      .map((w) => ({ w, k: likeness(w, pw) + rng.next() * 1.5 }))
      .sort((a, b) => b.k - a.k)
      .slice(0, L.words - 1)
      .map((x) => x.w);
    const words = [pw, ...others];
    for (let i = words.length - 1; i > 0; i--) {
      const j = Math.floor(rng.next() * (i + 1));
      [words[i], words[j]] = [words[j]!, words[i]!];
    }
    this.words = words;
    this.password = pw;
    this.hints = rank;
  }

  guess(w: string): { likeness: number; result: 'won' | 'wrong' | 'locked' } | null {
    if (this.status !== 'play' || !this.words.includes(w) || this.removed.has(w)) return null;
    if (w === this.password) {
      this.status = 'won';
      this.log.push({ word: w, likeness: w.length });
      return { likeness: w.length, result: 'won' };
    }
    const l = likeness(w, this.password);
    this.log.push({ word: w, likeness: l });
    this.removed.add(w);
    this.attempts--;
    if (this.attempts <= 0) {
      this.status = 'locked';
      return { likeness: l, result: 'locked' };
    }
    return { likeness: l, result: 'wrong' };
  }

  /** Use a hint: removes one wrong word. Returns the removed word. */
  hint(rng: Rng): string | null {
    if (this.hints <= 0 || this.status !== 'play') return null;
    const duds = this.words.filter((w) => w !== this.password && !this.removed.has(w));
    if (!duds.length) return null;
    const w = rng.pick(duds);
    this.removed.add(w);
    this.hints--;
    return w;
  }
}
