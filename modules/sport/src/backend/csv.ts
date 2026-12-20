import type { Workout } from "../domain/model.ts";

const HEADER = "date,time,title,status,exercise,set,reps,weight_kg,distance_m,seconds,hr";

// a cell that begins like a formula would run in a spreadsheet
const cell = (value: string | number | null | undefined): string => {
  const text = value === null || value === undefined ? "" : String(value);
  const safe = /^[=+\-@\t\r]/.test(text) ? `'${text}` : text;
  return /[",\n]/.test(safe) ? `"${safe.replaceAll('"', '""')}"` : safe;
};

/** one line a set, a workout without sets keeps a line of its own */
export function toCsv(workouts: readonly Workout[]): string {
  const lines = workouts.toReversed().flatMap((workout) => {
    const head = [workout.date, workout.time, workout.title, workout.status];
    const sets = workout.entries.flatMap((entry) =>
      entry.sets.map((set, index) => [
        entry.name,
        index + 1,
        set.reps,
        set.weight,
        set.distance,
        set.seconds,
        set.hr,
      ]),
    );
    return (sets.length === 0 ? [[]] : sets).map((row) => [...head, ...row].map(cell).join(","));
  });
  return `${[HEADER, ...lines].join("\n")}\n`;
}
