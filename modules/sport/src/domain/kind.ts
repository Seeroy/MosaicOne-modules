import type { SetData } from "../shared/input.ts";
import type { ExerciseKind, WorkoutKind } from "../shared/kinds.ts";

/** of an exercise nobody named a kind for: what its sets are measured in */
export function kindFromSets(sets: readonly SetData[]): ExerciseKind {
  if (sets.some((set) => set.weight || set.reps)) return "strength";
  return sets.some((set) => set.distance) ? "cardio" : "other";
}

export function workoutKindOf(kinds: readonly ExerciseKind[]): WorkoutKind {
  const [first, ...rest] = new Set(kinds);
  if (first === undefined) return "other";
  return rest.length === 0 ? first : "mixed";
}
