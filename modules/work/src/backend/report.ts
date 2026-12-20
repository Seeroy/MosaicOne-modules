import type { Entry } from "./entries-store.ts";
import { boundsOf, type Days, listDays, minutesBetween, toMinute } from "./time.ts";

/** The part of an entry that falls on one day of the owner */
export interface Slice {
  entry: Entry;
  day: string;
  from: Date;
  to: Date;
  minutes: number;
}

export interface Report {
  first: string;
  last: string;
  totalMinutes: number;
  days: Array<{ date: string; minutes: number }>;
  /** the busiest first; `name` is null for time without a project */
  projects: Array<{ name: string | null; minutes: number }>;
}

/** An entry over midnight gives a slice to each day; a running one counts up to `now` */
export function sliceByDay(
  entries: readonly Entry[],
  days: Days,
  timeZone: string,
  now: Date,
): Slice[] {
  return listDays(days).flatMap((day) => {
    const [start, end] = boundsOf({ first: day, last: day }, timeZone);
    return entries.flatMap((entry) => {
      const until = entry.endedAt ?? toMinute(now);
      const from = entry.startedAt > start ? entry.startedAt : start;
      const to = until < end ? until : end;
      const minutes = minutesBetween(from, to);
      return minutes > 0 ? [{ entry, day, from, to, minutes }] : [];
    });
  });
}

const totalOf = (slices: readonly Slice[]): number =>
  slices.reduce((total, slice) => total + slice.minutes, 0);

export function buildReport(
  entries: readonly Entry[],
  days: Days,
  timeZone: string,
  now: Date,
): Report {
  const slices = sliceByDay(entries, days, timeZone, now);
  const projects = new Map<string | null, number>();
  for (const { entry, minutes } of slices)
    projects.set(entry.project, (projects.get(entry.project) ?? 0) + minutes);
  return {
    ...days,
    totalMinutes: totalOf(slices),
    days: listDays(days).map((date) => ({
      date,
      minutes: totalOf(slices.filter((slice) => slice.day === date)),
    })),
    projects: [...projects]
      .map(([name, minutes]) => ({ name, minutes }))
      .toSorted((left, right) => right.minutes - left.minutes),
  };
}
