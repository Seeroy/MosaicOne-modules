import { daysBetween, minutesOf, shiftDay, timeOf, weekdayOf } from "../shared/days.ts";
import type { ProgramRef } from "../shared/input.ts";
import type { WorkoutKind } from "../shared/kinds.ts";
import { loadFrom } from "./load.ts";

export interface Wanted {
  title: string;
  kind: WorkoutKind;
  minutes: number;
  weekday: number | null;
  time: string | null;
  program: ProgramRef | null;
}

/** a gap of the owner's calendar on one day, `HH:mm` on their clock */
export interface Gap {
  date: string;
  start: string;
  end: string;
}

export interface PlanRequest {
  from: string;
  days: number;
  wanted: readonly Wanted[];
  /** days that already hold a workout, planned or done */
  taken: readonly string[];
  /** null when the calendar could not be read: no time is promised then */
  gaps: readonly Gap[] | null;
  preferredTime: string | null;
}

export interface Placed {
  date: string;
  time: string | null;
  title: string;
  kind: WorkoutKind;
  minutes: number;
  program: ProgramRef | null;
}

export type Unplaced = { title: string; reason: "no_day" | "no_time" };

export interface Plan {
  placed: Placed[];
  unplaced: Unplaced[];
}

const STEP = 15;
const DEFAULT_TIME = "18:00";

const up = (minutes: number): number => Math.ceil(minutes / STEP) * STEP;

/** the start inside a gap of the day that lies closest to the wished time; null when nothing fits */
export function startIn(
  gaps: readonly Gap[],
  date: string,
  minutes: number,
  wished: string,
): string | null {
  const target = minutesOf(wished);
  const starts = gaps
    .filter((gap) => gap.date === date)
    .flatMap((gap) => {
      const first = up(minutesOf(gap.start));
      const last = Math.floor((minutesOf(gap.end) - minutes) / STEP) * STEP;
      return first > last ? [] : [Math.min(Math.max(up(target), first), last)];
    });
  const best = starts.toSorted((a, b) => Math.abs(a - target) - Math.abs(b - target))[0];
  return best === undefined ? null : timeOf(best);
}

/** how far a day stands from the nearest workout, a long way when there is none */
const spaceAround = (date: string, busy: ReadonlySet<string>): number =>
  Math.min(14, ...[...busy].map((other) => Math.abs(daysBetween(other, date))));

/** one a day and only in free gaps, spread over the week; a weekday of its own is kept when open */
export function planWeek(request: PlanRequest): Plan {
  const days = Array.from({ length: request.days }, (_, index) => shiftDay(request.from, index));
  const busy = new Set(request.taken);
  const plan: Plan = { placed: [], unplaced: [] };
  // sessions tied to a weekday go first, so the free ones spread around them
  const ordered = request.wanted.toSorted(
    (a, b) => Number(a.weekday === null) - Number(b.weekday === null),
  );

  for (const session of ordered) {
    const open = days.filter((date) => !busy.has(date));
    if (open.length === 0) {
      plan.unplaced.push({ title: session.title, reason: "no_day" });
      continue;
    }
    const wished = session.time ?? request.preferredTime ?? DEFAULT_TIME;
    const fitting = open.flatMap((date) => {
      if (request.gaps === null) return [{ date, time: session.time }];
      const time = startIn(request.gaps, date, session.minutes, wished);
      return time === null ? [] : [{ date, time }];
    });
    const rank = (date: string): number =>
      (weekdayOf(date) === session.weekday ? 100 : 0) + spaceAround(date, busy);
    const chosen = fitting.toSorted(
      (a, b) => rank(b.date) - rank(a.date) || a.date.localeCompare(b.date),
    )[0];
    if (!chosen) {
      plan.unplaced.push({ title: session.title, reason: "no_time" });
      continue;
    }
    busy.add(chosen.date);
    const { title, kind, minutes, program } = session;
    plan.placed.push({ ...chosen, title, kind, minutes, program });
  }
  plan.placed.sort((a, b) => a.date.localeCompare(b.date));
  return plan;
}

const SPIKE = 1.3;

export interface LoadOutlook {
  planned: number;
  /** the average week of the four before, null while there is too little history */
  usual: number | null;
  /** the week asks noticeably more than the owner has been doing */
  spike: boolean;
}

export function outlookOf(
  placed: ReadonlyArray<{ minutes: number; kind: WorkoutKind }>,
  alreadyThere: number,
  usual: number | null,
): LoadOutlook {
  const planned = placed.reduce(
    (sum, item) => sum + loadFrom(item.minutes, item.kind, null),
    alreadyThere,
  );
  return { planned, usual, spike: usual !== null && usual > 0 && planned > usual * SPIKE };
}
