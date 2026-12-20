import type { SetData } from "../shared/input.ts";
import type { Measure, RecordType } from "../shared/kinds.ts";
import { measureOf, oneRepMax, volumeOf } from "./measure.ts";
import type { Workout } from "./model.ts";

/** everything of one exercise within one done workout */
export interface Session {
  workoutId: string;
  date: string;
  sets: SetData[];
}

export interface PersonalRecord {
  type: RecordType;
  /** kilograms, repetitions, meters or seconds; seconds per kilometre for a pace */
  value: number;
  date: string;
  workoutId: string;
  /** the set that made it, absent for a volume which is a whole session */
  set: SetData | null;
}

/** oldest first, which makes a tie belong to the day it was first reached */
export function sessionsOf(workouts: readonly Workout[], exerciseId: string): Session[] {
  return workouts
    .filter((workout) => workout.status === "done")
    .toSorted(
      (a, b) =>
        a.date.localeCompare(b.date) ||
        (a.time ?? "").localeCompare(b.time ?? "") ||
        a.id.localeCompare(b.id),
    )
    .flatMap((workout) => {
      const sets = workout.entries
        .filter((entry) => entry.exerciseId === exerciseId)
        .flatMap((entry) => entry.sets);
      return sets.length === 0 ? [] : [{ workoutId: workout.id, date: workout.date, sets }];
    });
}

export const measureOfSessions = (sessions: readonly Session[]): Measure =>
  measureOf(sessions.flatMap((session) => session.sets));

/** a shorter piece is a sprint and says nothing about a pace */
const PACE_FROM_METERS = 1000;

export const paceOf = (set: SetData): number | null =>
  set.distance && set.seconds && set.distance >= PACE_FROM_METERS
    ? Math.round((set.seconds * 1000) / set.distance)
    : null;

type SetValue = (set: SetData) => number | null;

const BY_SET = {
  weight: (set) => set.weight ?? null,
  e1rm: oneRepMax,
  reps: (set) => set.reps ?? null,
  distance: (set) => set.distance ?? null,
  pace: paceOf,
  duration: (set) => set.seconds ?? null,
} satisfies Record<Exclude<RecordType, "volume">, SetValue>;

const TYPES = {
  load: ["weight", "e1rm", "volume"],
  distance: ["distance", "pace", "duration"],
  reps: ["reps"],
  time: ["duration"],
} as const satisfies Record<Measure, readonly RecordType[]>;

function valuesOf(type: RecordType, session: Session): Omit<PersonalRecord, "type">[] {
  const at = { date: session.date, workoutId: session.workoutId };
  if (type === "volume") {
    const value = Math.round(volumeOf(session.sets));
    return value > 0 ? [{ ...at, value, set: null }] : [];
  }
  return session.sets.flatMap((set) => {
    const value = BY_SET[type](set);
    return value === null || value <= 0 ? [] : [{ ...at, value, set }];
  });
}

/** a pace is better the lower it is, everything else the higher */
const beats = (type: RecordType, value: number, held: number): boolean =>
  type === "pace" ? value < held : value > held;

/** at equal weight the set with more repetitions is the one to remember */
const outdoes = (type: RecordType, next: PersonalRecord, held: PersonalRecord): boolean =>
  beats(type, next.value, held.value) ||
  (type === "weight" &&
    next.value === held.value &&
    next.workoutId === held.workoutId &&
    (next.set?.reps ?? 0) > (held.set?.reps ?? 0));

export function recordsOf(sessions: readonly Session[]): PersonalRecord[] {
  return TYPES[measureOfSessions(sessions)].flatMap((type) => {
    let best: PersonalRecord | null = null;
    for (const session of sessions) {
      for (const found of valuesOf(type, session)) {
        const next: PersonalRecord = { type, ...found };
        if (best === null || outdoes(type, next, best)) best = next;
      }
    }
    return best ? [best] : [];
  });
}

/** the records a workout holds that beat something earlier: the first time is not a record yet */
export function beatenIn(sessions: readonly Session[], workoutId: string): RecordType[] {
  const at = sessions.findIndex((session) => session.workoutId === workoutId);
  if (at <= 0) return [];
  const before = new Map(recordsOf(sessions.slice(0, at)).map((record) => [record.type, record]));
  return recordsOf(sessions.slice(0, at + 1))
    .filter((record) => record.workoutId === workoutId && before.has(record.type))
    .map((record) => record.type);
}
