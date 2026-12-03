/**
 * World clock and tides – pure functions so they are unit-testable and the
 * tide table in the handheld can be computed for any future time.
 *
 * Game time is measured in in-game seconds (86 400 per day). With the default
 * 24-minute day, one real second = 60 game seconds.
 *
 * Tides are semi-diurnal: two floods and two ebbs per day.
 *   flood (high) at 03:00 and 15:00, ebb (low) at 09:00 and 21:00.
 */
export const DAY = 86_400;
export const HOUR = 3_600;
export const TIDE_PERIOD = 12 * HOUR;
export const TIDE_MEAN = 0.3;
export const TIDE_AMP = 2.1;
/** Time of the first high tide after midnight. */
export const TIDE_HIGH_OFFSET = 3 * HOUR;

export function gameSecondsPerRealSecond(dayLengthMin: number): number {
  return DAY / (Math.max(1, dayLengthMin) * 60);
}

export function tideLevel(time: number): number {
  return TIDE_MEAN + TIDE_AMP * Math.cos(((time - TIDE_HIGH_OFFSET) / TIDE_PERIOD) * Math.PI * 2);
}

/** d(level)/dt sign: positive = rising. */
export function tideRising(time: number): boolean {
  return Math.sin(((time - TIDE_HIGH_OFFSET) / TIDE_PERIOD) * Math.PI * 2) < 0;
}

/** 0 = lowest ebb, 1 = highest flood. */
export function tideNormalized(time: number): number {
  return (tideLevel(time) - (TIDE_MEAN - TIDE_AMP)) / (2 * TIDE_AMP);
}

export type TidePhase = 'low' | 'rising' | 'high' | 'falling';
export function tidePhase(time: number): TidePhase {
  const n = tideNormalized(time);
  if (n > 0.85) return 'high';
  if (n < 0.15) return 'low';
  return tideRising(time) ? 'rising' : 'falling';
}

export interface TideEvent {
  time: number;
  kind: 'high' | 'low';
  level: number;
}

/** The next `count` tide extremes at or after `time`. */
export function tideTable(time: number, count = 4): TideEvent[] {
  const half = TIDE_PERIOD / 2;
  // extremes occur at TIDE_HIGH_OFFSET + k*half; even k = high
  let k = Math.ceil((time - TIDE_HIGH_OFFSET) / half);
  const out: TideEvent[] = [];
  while (out.length < count) {
    const t = TIDE_HIGH_OFFSET + k * half;
    const kind = ((k % 2) + 2) % 2 === 0 ? 'high' : 'low';
    out.push({ time: t, kind, level: tideLevel(t) });
    k++;
  }
  return out;
}

/** Seconds to wait from `time` until the next tide of `kind`. */
export function timeUntilTide(time: number, kind: 'high' | 'low'): number {
  const ev = tideTable(time, 3).find((e) => e.kind === kind && e.time > time + 1)!;
  return ev.time - time;
}

export const dayOf = (time: number): number => Math.floor(time / DAY) + 1;
export const hourOf = (time: number): number => (time % DAY) / HOUR;
export function clockString(time: number): string {
  const h = Math.floor(hourOf(time));
  const m = Math.floor(((time % HOUR) + HOUR) % HOUR / 60);
  return `${String(h).padStart(2, '0')}:${String(m).padStart(2, '0')}`;
}
