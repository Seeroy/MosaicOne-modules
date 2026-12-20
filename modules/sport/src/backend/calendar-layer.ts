import { type CalendarLayer, type CalendarLayerItem, refType, todayIn } from "@mosaic/sdk";
import { durationOf } from "../domain/load.ts";
import type { Workout } from "../domain/model.ts";
import { daysBetween, minutesOf, shiftDay, timeOf } from "../shared/days.ts";
import { changeWorkout, completeWorkout } from "./actions/workouts.ts";
import { MODULE_ID } from "./module.ts";
import { titleOf } from "./present.ts";
import type { Services } from "./services.ts";

const MIN_LENGTH = 10;
const MAX_LENGTH = 24 * 60;
const LAST_MINUTE = MAX_LENGTH - 1;

function itemOf(workout: Workout, locale: string): CalendarLayerItem {
  const { date, time } = workout;
  const end = time ? Math.min(minutesOf(time) + durationOf(workout).minutes, LAST_MINUTE) : 0;
  return {
    id: workout.id,
    title: titleOf(workout, locale),
    start: time ? `${date}T${time}` : date,
    end: time ? `${date}T${timeOf(end)}` : date,
    allDay: time === null,
    done: workout.status === "done",
    // what already happened stays where it happened
    movable: workout.status === "planned",
    ref: { type: refType(MODULE_ID, "workout"), id: workout.id },
  };
}

/** the layer is not told the language, nothing written through it depends on one */
const ownerOf = (userId: string, timeZone: string) => ({ userId, timeZone, locale: "ru" });

function placeOf(change: Parameters<NonNullable<CalendarLayer["move"]>>[0]) {
  const time = change.allDay ? null : change.start.slice(11, 16);
  const date = change.start.slice(0, 10);
  // stretched to midnight, the end is already the next day
  const days = daysBetween(date, change.end.slice(0, 10));
  const length = time
    ? Math.min(
        MAX_LENGTH,
        Math.max(
          MIN_LENGTH,
          days * MAX_LENGTH + minutesOf(change.end.slice(11, 16)) - minutesOf(time),
        ),
      )
    : undefined;
  return {
    who: ownerOf(change.userId, change.timeZone),
    fields: { date, time },
    length,
  };
}

/** The history and the plan on the calendar: planned ones are dragged, stretched and ticked off */
export function workoutLayer(services: Services): CalendarLayer {
  return {
    id: "workouts",
    title: { ru: "Тренировки", en: "Workouts" },
    load: async ({ userId, from, to, timeZone, locale }) => {
      // a day on each side covers every zone, the calendar cuts the rest
      const found = await services.workouts.list(userId, {
        from: shiftDay(todayIn(timeZone, new Date(from)), -1),
        to: shiftDay(todayIn(timeZone, new Date(to)), 1),
      });
      return found
        .filter((workout) => workout.status !== "skipped")
        .map((workout) => itemOf(workout, locale));
    },
    move: async (change) => {
      const { who, fields } = placeOf(change);
      await changeWorkout(services, who, change.itemId, fields);
    },
    resize: async (change) => {
      const { who, fields, length } = placeOf(change);
      await changeWorkout(services, who, change.itemId, {
        ...fields,
        ...(length !== undefined && { minutes: length }),
      });
    },
    complete: async ({ userId, itemId, done, timeZone }) => {
      const who = ownerOf(userId, timeZone);
      if (done) await completeWorkout(services, who, itemId, {});
      else await changeWorkout(services, who, itemId, { status: "planned" });
    },
  };
}
