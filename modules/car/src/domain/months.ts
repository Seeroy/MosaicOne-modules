import { addMonthsToDay, dayOf, daysBetween } from "../shared/days.ts";
import type { MonthBucket } from "./stats.ts";

/** how many days of a month have passed by now, all of them for a month that is over */
export function daysOfMonth(key: string, now: Date, timeZone: string): number {
  const today = dayOf(now, timeZone);
  const first = `${key}-01`;
  if (today.startsWith(key)) return daysBetween(first, today) + 1;
  return daysBetween(first, addMonthsToDay(first, 1));
}

export const emptyMonth = (key: string): MonthBucket => ({
  key,
  total: 0,
  byType: {},
  insurance: 0,
  distanceKm: 0,
});

/** the last `count` months up to this one, those without records included */
export function lastMonths(
  months: readonly MonthBucket[],
  count: number,
  now: Date,
  timeZone: string,
): MonthBucket[] {
  const first = `${dayOf(now, timeZone).slice(0, 7)}-01`;
  return Array.from({ length: count }, (_, index) => {
    const key = addMonthsToDay(first, index - count + 1).slice(0, 7);
    return months.find((month) => month.key === key) ?? emptyMonth(key);
  });
}
