import type { DataExportProvider, IcsItem } from "@mosaic/sdk";
import { durationOf } from "../domain/load.ts";
import type { Workout } from "../domain/model.ts";
import { minutesOf, timeOf } from "../shared/days.ts";
import { toCsv } from "./csv.ts";
import { titleOf } from "./present.ts";
import type { Services } from "./services.ts";

function eventOf(workout: Workout, locale: string, timeZone: string): IcsItem {
  const { date, time } = workout;
  const end = time ? Math.min(minutesOf(time) + durationOf(workout).minutes, 24 * 60 - 1) : 0;
  return {
    type: "event",
    uid: `sport-${workout.id}`,
    title: titleOf(workout, locale),
    ...(workout.note && { notes: workout.note }),
    timeZone,
    start: time ? `${date}T${time}` : date,
    end: time ? `${date}T${timeOf(end)}` : date,
  };
}

/** the journal as JSON and a table, the plan as events a calendar reads */
export function sportDataExport(services: Services): DataExportProvider {
  return async ({ userId, locale, timeZone }) => {
    const [workouts, exercises, programs] = await Promise.all([
      services.workouts.list(userId),
      services.exercises.list(userId),
      services.programs.list(userId),
    ]);
    return {
      data: JSON.parse(JSON.stringify({ exercises, programs, workouts })),
      files: [{ path: "workouts.csv", content: toCsv(workouts) }],
      calendar: workouts
        .filter((workout) => workout.status === "planned")
        .map((workout) => eventOf(workout, locale, timeZone)),
    };
  };
}
