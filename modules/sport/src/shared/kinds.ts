export const EXERCISE_KINDS = [
  "strength",
  "run",
  "bike",
  "swim",
  "walk",
  "yoga",
  "cardio",
  "game",
  "other",
] as const;
export type ExerciseKind = (typeof EXERCISE_KINDS)[number];

/** a workout of several kinds at once is `mixed` */
export const WORKOUT_KINDS = [...EXERCISE_KINDS, "mixed"] as const;
export type WorkoutKind = (typeof WORKOUT_KINDS)[number];

export const WORKOUT_STATUSES = ["planned", "done", "skipped"] as const;
export type WorkoutStatus = (typeof WORKOUT_STATUSES)[number];

/** what the progress of an exercise is counted in */
export const MEASURES = ["load", "distance", "reps", "time"] as const;
export type Measure = (typeof MEASURES)[number];

export const METRICS = [
  "e1rm",
  "weight",
  "volume",
  "reps",
  "totalReps",
  "speed",
  "distance",
  "minutes",
] as const;
export type Metric = (typeof METRICS)[number];

export const RECORD_TYPES = [
  "weight",
  "e1rm",
  "volume",
  "reps",
  "distance",
  "pace",
  "duration",
] as const;
export type RecordType = (typeof RECORD_TYPES)[number];

export const LOAD_LEVELS = ["rest", "light", "moderate", "hard"] as const;
export type LoadLevel = (typeof LOAD_LEVELS)[number];
