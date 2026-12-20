import type { Range } from "../shared/days.ts";
import { type ItemKind, UNLISTED, UNSORTED } from "../shared/kinds.ts";
import { categoryOf } from "./classify.ts";
import type { Rule, Usage, UsageDay } from "./model.ts";

/** a category id, `unsorted` or `unlisted` */
export type SliceKey = string;

export interface DayTally {
  date: string;
  total: number;
  slices: ReadonlyMap<SliceKey, number>;
}

export interface Sum {
  total: number;
  /** days that have any figures, which an average is taken over */
  days: number;
  slices: ReadonlyMap<SliceKey, number>;
}

export interface AppTotal {
  key: string;
  name: string;
  kind: ItemKind;
  minutes: number;
  categoryId: string | null;
}

const add = (map: Map<string, number>, key: string, value: number): void => {
  if (value > 0) map.set(key, (map.get(key) ?? 0) + value);
};

const placeOf = (day: { date: string; device: string }): string => `${day.date} ${day.device}`;

/** one tally per day that has figures, oldest first, the devices of a day added up */
export function tally(
  days: readonly UsageDay[],
  usage: readonly Usage[],
  rules: readonly Rule[],
): DayTally[] {
  const listed = new Map<string, number>();
  const byDate = new Map<string, { total: number; slices: Map<SliceKey, number> }>();
  const dayAt = (date: string) => {
    const found = byDate.get(date) ?? { total: 0, slices: new Map<SliceKey, number>() };
    byDate.set(date, found);
    return found;
  };
  for (const item of usage) {
    add(listed, placeOf(item), item.minutes);
    add(dayAt(item.date).slices, categoryOf(item.key, rules) ?? UNSORTED, item.minutes);
  }
  for (const day of days) {
    const named = listed.get(placeOf(day)) ?? 0;
    const total = Math.max(day.totalMinutes ?? 0, named);
    const at = dayAt(day.date);
    at.total += total;
    add(at.slices, UNLISTED, total - named);
  }
  return [...byDate]
    .filter(([, day]) => day.total > 0)
    .map(([date, day]) => ({ date, ...day }))
    .toSorted((left, right) => left.date.localeCompare(right.date));
}

export const within = (tallies: readonly DayTally[], { from, to }: Range): DayTally[] =>
  tallies.filter((day) => day.date >= from && day.date < to);

export function sum(tallies: readonly DayTally[]): Sum {
  const slices = new Map<SliceKey, number>();
  let total = 0;
  for (const day of tallies) {
    total += day.total;
    for (const [key, minutes] of day.slices) add(slices, key, minutes);
  }
  return { total, days: tallies.length, slices };
}

export const average = (minutes: number, days: number): number =>
  days === 0 ? 0 : Math.round(minutes / days);

/** the same app of several days and devices as one line, longest first */
export function appTotals(usage: readonly Usage[], rules: readonly Rule[]): AppTotal[] {
  const found = new Map<string, AppTotal>();
  for (const item of usage) {
    const id = `${item.kind} ${item.key}`;
    const known = found.get(id);
    if (known) known.minutes += item.minutes;
    else {
      found.set(id, {
        key: item.key,
        name: item.name,
        kind: item.kind,
        minutes: item.minutes,
        categoryId: categoryOf(item.key, rules),
      });
    }
  }
  return [...found.values()].toSorted(
    (left, right) => right.minutes - left.minutes || left.name.localeCompare(right.name),
  );
}
