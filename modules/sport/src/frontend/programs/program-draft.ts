import { parseWorkout } from "../../domain/parse/parse.ts";
import type { ProgramView } from "../../shared/contract.ts";
import { isTime } from "../../shared/days.ts";
import { exerciseLine } from "../../shared/format.ts";
import type { ExerciseInput } from "../../shared/input.ts";
import { MAX_SESSION_MINUTES, MIN_SESSION_MINUTES } from "../../shared/limits.ts";

/** What the form of a programme holds; the exercises of a day are one line each, as one would write them */

export interface DayRow {
  /** the key of a saved session, so the plan made from it stays linked */
  key: string;
  saved: boolean;
  name: string;
  /** "" for no fixed weekday */
  weekday: string;
  time: string;
  minutes: string;
  lines: string;
  /** the saved exercises behind the lines: one left as it was keeps what a line cannot say */
  known: readonly ReadLine[];
}

export interface ProgramForm {
  name: string;
  note: string;
  active: boolean;
  days: DayRow[];
}

export const emptyDay = (name: string): DayRow => ({
  key: crypto.randomUUID(),
  saved: false,
  name,
  weekday: "",
  time: "",
  minutes: "60",
  lines: "",
  known: [],
});

export const programFormOf = (
  program: ProgramView | undefined,
  locale: string,
  first: string,
): ProgramForm =>
  program
    ? {
        name: program.name,
        note: program.note,
        active: program.active,
        days: program.days.map((day) => {
          const known = day.exercises.map((exercise) => ({
            line: exerciseLine(exercise, locale),
            exercise,
          }));
          return {
            key: day.key,
            saved: true,
            name: day.name,
            weekday: day.weekday === null ? "" : String(day.weekday),
            time: day.time ?? "",
            minutes: String(day.minutes),
            lines: known.map(({ line }) => line).join("\n"),
            known,
          };
        }),
      }
    : { name: "", note: "", active: true, days: [emptyDay(first)] };

export interface ReadLine {
  line: string;
  /** undefined when no exercise could be told */
  exercise: ExerciseInput | undefined;
}

/** each line is read by the same code that reads a told workout */
export function readLines(
  { lines, known }: Pick<DayRow, "lines" | "known">,
  today: string,
  locale: string,
): ReadLine[] {
  return lines
    .split("\n")
    .map((line) => line.trim())
    .filter(Boolean)
    .map((line) => {
      const same = known.find((item) => item.line === line);
      if (same) return same;
      const { fields, unparsed } = parseWorkout(line, { today, locale });
      const [exercise, ...rest] = fields.exercises;
      const clear = rest.length === 0 && unparsed.length === 0;
      // a bare name is an exercise whose sets are not decided yet
      if (!exercise && /^[^\d]{2,80}$/.test(line))
        return { line, exercise: { name: line, sets: [] } };
      return { line, exercise: clear ? exercise : undefined };
    });
}

export type ProgramProblem = "name" | "days" | "dayName" | "time" | "minutes" | "lines";

const dayProblem = (day: DayRow, today: string, locale: string): ProgramProblem | null => {
  if (!day.name.trim()) return "dayName";
  if (day.time && !isTime(day.time)) return "time";
  const minutes = Number(day.minutes);
  if (!Number.isInteger(minutes) || minutes < MIN_SESSION_MINUTES || minutes > MAX_SESSION_MINUTES)
    return "minutes";
  const unread = readLines(day, today, locale).some((item) => !item.exercise);
  return unread ? "lines" : null;
};

export function programProblem(
  form: ProgramForm,
  today: string,
  locale: string,
): ProgramProblem | null {
  if (!form.name.trim()) return "name";
  if (form.days.length === 0) return "days";
  for (const day of form.days) {
    const problem = dayProblem(day, today, locale);
    if (problem) return problem;
  }
  return null;
}

export const programInput = (form: ProgramForm, today: string, locale: string) => ({
  name: form.name.trim(),
  note: form.note.trim(),
  active: form.active,
  days: form.days.map((day) => ({
    ...(day.saved && { key: day.key }),
    name: day.name.trim(),
    weekday: day.weekday === "" ? null : Number(day.weekday),
    time: day.time || null,
    minutes: Number(day.minutes),
    exercises: readLines(day, today, locale).flatMap((item) => item.exercise ?? []),
  })),
});
