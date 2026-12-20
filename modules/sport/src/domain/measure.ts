import type { SetData } from "../shared/input.ts";
import type { Measure } from "../shared/kinds.ts";
import type { Workout } from "./model.ts";

/** above this the estimate of a one-rep maximum says little */
const MAX_REPS_FOR_E1RM = 12;

export const setVolume = (set: SetData): number => (set.weight ?? 0) * (set.reps ?? 0);

export const volumeOf = (sets: readonly SetData[]): number =>
  sets.reduce((sum, set) => sum + setVolume(set), 0);

/** the formula of Epley; null when the set cannot tell */
export function oneRepMax(set: SetData): number | null {
  if (!set.weight || !set.reps || set.reps > MAX_REPS_FOR_E1RM) return null;
  const estimate = set.reps === 1 ? set.weight : set.weight * (1 + set.reps / 30);
  return Math.round(estimate * 10) / 10;
}

/** weight outranks distance, distance outranks repetitions, time is what is left */
export function measureOf(sets: readonly SetData[]): Measure {
  if (sets.some((set) => set.weight)) return "load";
  if (sets.some((set) => set.distance)) return "distance";
  if (sets.some((set) => set.reps)) return "reps";
  return "time";
}

export interface Totals {
  sets: number;
  tonnage: number;
  distance: number;
  seconds: number;
}

export function totalsOf(workout: Pick<Workout, "entries">): Totals {
  const sets = workout.entries.flatMap((entry) => entry.sets);
  return {
    sets: sets.length,
    tonnage: Math.round(volumeOf(sets)),
    distance: sets.reduce((sum, set) => sum + (set.distance ?? 0), 0),
    seconds: sets.reduce((sum, set) => sum + (set.seconds ?? 0), 0),
  };
}
