import { isDay, isTime } from "../../shared/days.ts";
import { workoutKindOf } from "../../domain/kind.ts";
import { groupSets } from "../../domain/sets.ts";
import type { WorkoutView } from "../../shared/contract.ts";
import { formatClock } from "../../shared/format.ts";
import type {
  ExerciseInput,
  ProgramRef,
  SetData,
  SetInput,
  WorkoutFields,
} from "../../shared/input.ts";
import type { ExerciseKind, WorkoutKind, WorkoutStatus } from "../../shared/kinds.ts";

/** What the form of a workout holds: text, as it is typed */

export interface SetRow {
  key: string;
  count: string;
  reps: string;
  weight: string;
  km: string;
  /** minutes, or `m:ss` */
  time: string;
  hr: number | undefined;
}

export interface ExerciseRow {
  key: string;
  name: string;
  kind: ExerciseKind;
  sets: SetRow[];
  note: string;
}

export interface WorkoutForm {
  date: string;
  time: string;
  title: string;
  kind: WorkoutKind | "auto";
  status: WorkoutStatus;
  minutes: string;
  effort: string;
  avgHr: string;
  note: string;
  program: ProgramRef | null;
  exercises: ExerciseRow[];
}

const key = (): string => crypto.randomUUID();

const text = (value: number | null | undefined): string =>
  value === null || value === undefined ? "" : String(value);

export const timeText = (seconds: number | undefined): string => {
  if (seconds === undefined) return "";
  return seconds % 60 === 0 ? String(seconds / 60) : formatClock(seconds);
};

const rowOf = ({ count = 1, reps, weight, distance, seconds, hr }: SetInput): SetRow => ({
  key: key(),
  count: String(count),
  reps: text(reps),
  weight: text(weight),
  km: distance === undefined ? "" : String(distance / 1000),
  time: timeText(seconds),
  hr,
});

export const emptySet = (before?: SetRow): SetRow =>
  before ? { ...before, key: key() } : { ...rowOf({}), count: "1" };

export const emptyExercise = (): ExerciseRow => ({
  key: key(),
  name: "",
  kind: "strength",
  sets: [emptySet()],
  note: "",
});

export const exerciseRowOf = (exercise: {
  name: string;
  kind?: ExerciseKind | undefined;
  sets: readonly SetInput[];
  note?: string | undefined;
}): ExerciseRow => ({
  key: key(),
  name: exercise.name,
  kind: exercise.kind ?? "strength",
  // neighbouring sets that are the same fold into one row with their count
  sets: groupSets(exercise.sets.flatMap(expanded)).map(({ count, set }) =>
    rowOf({ ...set, count }),
  ),
  note: exercise.note ?? "",
});

const expanded = ({ count = 1, ...set }: SetInput): SetData[] =>
  Array.from({ length: count }, () => set);

export const formOf = (
  fields: WorkoutFields & { program?: ProgramRef | null | undefined },
  today: string,
): WorkoutForm => {
  const date = fields.date ?? today;
  return {
    date,
    time: fields.time ?? "",
    title: fields.title ?? "",
    kind: fields.kind ?? "auto",
    status: fields.status ?? (date > today ? "planned" : "done"),
    minutes: text(fields.minutes),
    effort: text(fields.effort),
    avgHr: text(fields.avgHr),
    note: fields.note ?? "",
    program: fields.program ?? null,
    exercises: (fields.exercises ?? []).map(exerciseRowOf),
  };
};

export function formOfSaved(workout: WorkoutView, today: string): WorkoutForm {
  const form = formOf(
    {
      date: workout.date,
      time: workout.time,
      title: workout.name,
      status: workout.status,
      minutes: workout.minutes,
      effort: workout.effort,
      avgHr: workout.avgHr,
      note: workout.note,
      exercises: workout.exercises,
    },
    today,
  );
  const told = workoutKindOf(workout.exercises.map((exercise) => exercise.kind));
  // a kind that follows from the exercises keeps following them as they change
  return { ...form, kind: workout.kind === told ? "auto" : workout.kind };
}

/** a comma is how a decimal is typed in Russian */
const numberOf = (value: string): number | undefined => {
  const trimmed = value.trim().replace(",", ".");
  return trimmed === "" ? undefined : Number(trimmed);
};

export function secondsOf(value: string): number | undefined {
  const parts = value.trim().split(":");
  if (parts.length === 1) {
    const minutes = numberOf(value);
    return minutes === undefined ? undefined : Math.round(minutes * 60);
  }
  return parts.reduce((sum, part) => sum * 60 + Number(part), 0);
}

function setOf(row: SetRow): SetInput | null {
  const km = numberOf(row.km);
  const values = {
    reps: numberOf(row.reps),
    weight: numberOf(row.weight),
    distance: km === undefined ? undefined : Math.round(km * 1000),
    seconds: secondsOf(row.time),
    hr: row.hr,
  };
  const told = Object.fromEntries(
    Object.entries(values).filter(([, value]) => value !== undefined),
  );
  if (Object.keys(told).every((name) => name === "hr")) return null;
  const count = numberOf(row.count) ?? 1;
  return { ...told, ...(count !== 1 && { count }) };
}

const whole = (value: number | undefined, from: number, to: number): boolean =>
  value === undefined || (Number.isInteger(value) && value >= from && value <= to);

const within = (value: number | undefined, from: number, to: number): boolean =>
  value === undefined || (value >= from && value <= to);

const setFits = (set: SetInput): boolean =>
  whole(set.count, 1, 50) &&
  whole(set.reps, 1, 1000) &&
  within(set.weight, 0, 1000) &&
  within(set.distance, 1, 1_000_000) &&
  within(set.seconds, 1, 86_400);

export type Problem = "date" | "time" | "future" | "numbers" | "exercise" | "set" | "empty";

export function problemOf(form: WorkoutForm, today: string): Problem | null {
  if (!isDay(form.date)) return "date";
  if (form.time !== "" && !isTime(form.time)) return "time";
  if (form.status === "done" && form.date > today) return "future";
  const fits =
    whole(numberOf(form.minutes), 1, 1440) &&
    whole(numberOf(form.effort), 1, 10) &&
    whole(numberOf(form.avgHr), 30, 250);
  if (!fits) return "numbers";
  if (form.exercises.some((exercise) => exercise.name.trim() === "")) return "exercise";
  const sets = form.exercises.flatMap((exercise) =>
    exercise.sets.flatMap((row) => setOf(row) ?? []),
  );
  if (!sets.every(setFits)) return "set";
  const named = form.title.trim() !== "" || form.kind !== "auto" || form.program !== null;
  return form.exercises.length === 0 && !named ? "empty" : null;
}

const exerciseInput = (row: ExerciseRow): ExerciseInput => ({
  name: row.name.trim(),
  kind: row.kind,
  sets: row.sets.flatMap((set) => setOf(set) ?? []),
  ...(row.note && { note: row.note }),
});

/** what `sport.save_workout` takes; a field left empty is cleared */
export const inputOf = (form: WorkoutForm) => ({
  date: form.date,
  time: form.time || null,
  title: form.title.trim(),
  ...(form.kind !== "auto" && { kind: form.kind }),
  status: form.status,
  minutes: numberOf(form.minutes) ?? null,
  effort: numberOf(form.effort) ?? null,
  avgHr: numberOf(form.avgHr) ?? null,
  note: form.note.trim(),
  exercises: form.exercises.map(exerciseInput),
});

/** the form as it was opened, to know whether anything was changed since */
export const isChanged = (base: WorkoutForm, form: WorkoutForm): boolean =>
  JSON.stringify(inputOf(base)) !== JSON.stringify(inputOf(form));

export type Column = "reps" | "weight" | "km" | "time";

const COLUMNS: Record<ExerciseKind, readonly Column[]> = {
  strength: ["reps", "weight"],
  run: ["km", "time"],
  bike: ["km", "time"],
  swim: ["km", "time"],
  walk: ["km", "time"],
  yoga: ["time"],
  cardio: ["km", "time"],
  game: ["time"],
  other: ["reps", "time"],
};

const ALL: readonly Column[] = ["reps", "weight", "km", "time"];

/** the measures of the kind, and any other a set already carries */
export const columnsOf = (exercise: ExerciseRow): Column[] =>
  ALL.filter(
    (column) =>
      COLUMNS[exercise.kind].includes(column) || exercise.sets.some((set) => set[column] !== ""),
  );
