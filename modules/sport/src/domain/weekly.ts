import { shiftDay, weekStart } from "../shared/days.ts";
import { durationOf, loadOf } from "./load.ts";
import { totalsOf } from "./measure.ts";
import type { Workout } from "./model.ts";

export interface PeriodTotals {
  workouts: number;
  minutes: number;
  tonnage: number;
  /** meters */
  distance: number;
  load: number;
}

const NOTHING: PeriodTotals = { workouts: 0, minutes: 0, tonnage: 0, distance: 0, load: 0 };

const added = (sum: PeriodTotals, workout: Workout): PeriodTotals => {
  const { tonnage, distance } = totalsOf(workout);
  return {
    workouts: sum.workouts + 1,
    minutes: sum.minutes + durationOf(workout).minutes,
    tonnage: sum.tonnage + tonnage,
    distance: sum.distance + distance,
    load: sum.load + loadOf(workout),
  };
};

export const doneOnly = (workouts: readonly Workout[]): Workout[] =>
  workouts.filter((workout) => workout.status === "done");

/** done workouts of `[from, from + days)` added up */
export function totalsBetween(
  workouts: readonly Workout[],
  from: string,
  days: number,
): PeriodTotals {
  const end = shiftDay(from, days);
  return doneOnly(workouts)
    .filter((workout) => workout.date >= from && workout.date < end)
    .reduce(added, NOTHING);
}

export interface Week extends PeriodTotals {
  /** the Monday */
  from: string;
}

/** the last `count` weeks up to the one of `today`, empty ones included */
export function weeksOf(workouts: readonly Workout[], today: string, count: number): Week[] {
  const current = weekStart(today);
  return Array.from({ length: count }, (_, index) => {
    const from = shiftDay(current, (index - count + 1) * 7);
    return { from, ...totalsBetween(workouts, from, 7) };
  });
}

const LOOK_BACK = 4;
/** fewer weeks with a workout than this and an average would mislead */
const ENOUGH_WEEKS = 2;

export interface Usual extends PeriodTotals {
  /** weeks of the four before that had a workout */
  weeks: number;
}

/** the average week of the four before the one that starts at `from`, null while there is too little */
export function usualBefore(workouts: readonly Workout[], from: string): Usual | null {
  const weeks = weeksOf(workouts, shiftDay(from, -7), LOOK_BACK);
  const first = weeks.findIndex((week) => week.workouts > 0);
  const lived = first < 0 ? [] : weeks.slice(first);
  const trained = lived.filter((week) => week.workouts > 0).length;
  if (trained < ENOUGH_WEEKS) return null;
  const mean = (pick: (week: Week) => number): number =>
    Math.round(lived.reduce((sum, week) => sum + pick(week), 0) / lived.length);
  return {
    weeks: trained,
    workouts:
      Math.round((lived.reduce((sum, week) => sum + week.workouts, 0) / lived.length) * 10) / 10,
    minutes: mean((week) => week.minutes),
    tonnage: mean((week) => week.tonnage),
    distance: mean((week) => week.distance),
    load: mean((week) => week.load),
  };
}
