import { durationOf, loadOf } from "../domain/load.ts";
import { totalsOf } from "../domain/measure.ts";
import type { Workout } from "../domain/model.ts";
import { beatenIn, type Session, sessionsOf } from "../domain/records.ts";
import type { WorkoutView } from "../shared/contract.ts";
import type { RecordType } from "../shared/kinds.ts";
import { exerciseText, wordsOf } from "./words.ts";

const NAMED = 3;

export function titleOf(
  workout: Pick<Workout, "title" | "kind" | "entries">,
  locale: string,
): string {
  if (workout.title !== "") return workout.title;
  const names = [...new Set(workout.entries.map((entry) => entry.name))];
  if (names.length === 0) return wordsOf(locale).kinds[workout.kind];
  const rest = names.length - NAMED;
  const shown = names.slice(0, NAMED).join(", ");
  return rest > 0 ? `${shown} ${wordsOf(locale).more(rest)}` : shown;
}

/** which records a workout set, answered from the whole journal once per exercise */
export function recordBook(journal: readonly Workout[]) {
  const sessions = new Map<string, Session[]>();
  return (workoutId: string, exerciseId: string): RecordType[] => {
    const known = sessions.get(exerciseId) ?? sessionsOf(journal, exerciseId);
    sessions.set(exerciseId, known);
    return beatenIn(known, workoutId);
  };
}

export type RecordBook = ReturnType<typeof recordBook>;

export function viewOf(
  workout: Workout,
  { today, locale, records }: { today: string; locale: string; records: RecordBook },
): WorkoutView {
  const { minutes, estimated } = durationOf(workout);
  const { tonnage, distance } = totalsOf(workout);
  return {
    id: workout.id,
    date: workout.date,
    time: workout.time,
    title: titleOf(workout, locale),
    name: workout.title,
    kind: workout.kind,
    status: workout.status,
    minutes: workout.minutes,
    duration: minutes,
    estimated,
    effort: workout.effort,
    avgHr: workout.avgHr,
    maxHr: workout.maxHr,
    note: workout.note,
    programId: workout.programId,
    source: workout.source,
    load: loadOf(workout),
    tonnage,
    distance,
    overdue: workout.status === "planned" && workout.date < today,
    exercises: workout.entries.map((entry, index) => ({
      ...entry,
      // an exercise done twice in one workout names its records once
      records:
        workout.entries.findIndex((other) => other.exerciseId === entry.exerciseId) === index
          ? records(workout.id, entry.exerciseId)
          : [],
    })),
  };
}

/** a workout as the model reads it: short, with each exercise on a line */
export function briefOf(workout: Workout, locale: string, records?: RecordBook) {
  const words = wordsOf(locale);
  const { minutes, estimated } = durationOf(workout);
  const beaten = records
    ? workout.entries.flatMap((entry) =>
        records(workout.id, entry.exerciseId).map(
          (type) => `${entry.name}: ${words.records[type]}`,
        ),
      )
    : [];
  return {
    id: workout.id,
    date: workout.date,
    ...(workout.time && { time: workout.time }),
    title: titleOf(workout, locale),
    kind: workout.kind,
    status: workout.status,
    minutes,
    ...(estimated && { minutesAreEstimated: true }),
    ...(workout.effort !== null && { effort: workout.effort }),
    ...(workout.avgHr !== null && { avgHr: workout.avgHr }),
    ...(workout.note && { note: workout.note }),
    exercises: workout.entries.map((entry) => exerciseText(entry, locale)),
    ...(beaten.length > 0 && { newRecords: [...new Set(beaten)] }),
  };
}
