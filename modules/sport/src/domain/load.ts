import type { LoadLevel, WorkoutKind } from "../shared/kinds.ts";
import type { Workout } from "./model.ts";

// a session-RPE load: minutes times how hard it felt, with a usual figure per kind when not told
const USUAL_EFFORT = {
  strength: 6,
  run: 7,
  bike: 5,
  swim: 6,
  walk: 2,
  yoga: 3,
  cardio: 6,
  game: 6,
  mixed: 6,
  other: 5,
} as const satisfies Record<WorkoutKind, number>;

const MINUTES_PER_UNTIMED_SET = 3;
const DEFAULT_MINUTES = 45;
const MODERATE = 150;
const HARD = 400;

export interface Duration {
  minutes: number;
  /** counted from the sets or assumed, not told by the owner */
  estimated: boolean;
}

export function durationOf(workout: Pick<Workout, "minutes" | "entries">): Duration {
  if (workout.minutes !== null) return { minutes: workout.minutes, estimated: false };
  const sets = workout.entries.flatMap((entry) => entry.sets);
  if (sets.length === 0) return { minutes: DEFAULT_MINUTES, estimated: true };
  const seconds = sets.reduce((sum, set) => sum + (set.seconds ?? MINUTES_PER_UNTIMED_SET * 60), 0);
  return { minutes: Math.max(1, Math.round(seconds / 60)), estimated: true };
}

export const loadFrom = (minutes: number, kind: WorkoutKind, effort: number | null): number =>
  Math.round(minutes * (effort ?? USUAL_EFFORT[kind]));

export const loadOf = (workout: Pick<Workout, "minutes" | "entries" | "kind" | "effort">): number =>
  loadFrom(durationOf(workout).minutes, workout.kind, workout.effort);

export function levelOf(load: number): LoadLevel {
  if (load <= 0) return "rest";
  if (load < MODERATE) return "light";
  return load < HARD ? "moderate" : "hard";
}
