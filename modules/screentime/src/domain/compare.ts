import { type Range, rangeOf, shiftDay, stepPeriod } from "../shared/days.ts";
import type { Period } from "../shared/kinds.ts";
import { average, type DayTally, type SliceKey, sum, within } from "./tally.ts";

/** days with figures a week or a month needs on both sides before a change is worth naming */
const ENOUGH_DAYS = 3;
const BEFORE_A_DAY = 7;

export interface Comparison {
  /** minutes a day, this period against the one before */
  total: number;
  slices: ReadonlyMap<SliceKey, number>;
  /** days with figures the earlier side is averaged over */
  days: number;
}

/** a day is held against the week before it, a longer period against the one before */
export const earlierRange = (period: Period, date: string): Range =>
  period === "day"
    ? { from: shiftDay(date, -BEFORE_A_DAY), to: date }
    : rangeOf(period, stepPeriod(period, date, -1));

/** averages of days with figures only, so a day nobody sent does not look like a quiet one */
export function compare(
  tallies: readonly DayTally[],
  period: Period,
  date: string,
): Comparison | null {
  const now = sum(within(tallies, rangeOf(period, date)));
  const before = sum(within(tallies, earlierRange(period, date)));
  const needed = period === "day" ? 1 : ENOUGH_DAYS;
  if (now.days < needed || before.days < ENOUGH_DAYS) return null;
  const change = (current: number, earlier: number): number =>
    average(current, now.days) - average(earlier, before.days);
  const keys = new Set([...now.slices.keys(), ...before.slices.keys()]);
  return {
    total: change(now.total, before.total),
    slices: new Map(
      [...keys].map((key) => [key, change(now.slices.get(key) ?? 0, before.slices.get(key) ?? 0)]),
    ),
    days: before.days,
  };
}
