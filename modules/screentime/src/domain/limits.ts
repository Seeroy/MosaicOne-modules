import { rangeOf } from "../shared/days.ts";
import type { Limit } from "./model.ts";
import { type DayTally, sum, within } from "./tally.ts";

export interface LimitState {
  limit: Limit;
  /** the day, or the Monday of the week */
  from: string;
  used: number;
  over: boolean;
}

export function limitState(limit: Limit, tallies: readonly DayTally[], date: string): LimitState {
  const range = rangeOf(limit.period, date);
  const found = sum(within(tallies, range));
  const used = limit.categoryId === null ? found.total : (found.slices.get(limit.categoryId) ?? 0);
  return { limit, from: range.from, used, over: used > limit.minutes };
}

/** the limits switched on, the most used up first */
export const limitStates = (
  limits: readonly Limit[],
  tallies: readonly DayTally[],
  date: string,
): LimitState[] =>
  limits
    .filter((limit) => limit.enabled)
    .map((limit) => limitState(limit, tallies, date))
    .toSorted((left, right) => right.used / right.limit.minutes - left.used / left.limit.minutes);
