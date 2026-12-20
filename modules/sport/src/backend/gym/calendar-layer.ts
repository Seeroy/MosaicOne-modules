import { type CalendarLayer, type CalendarLayerItem, refType, todayIn } from "@mosaic/sdk";
import type { Visit } from "../../domain/gym/model.ts";
import { minutesOf, shiftDay, timeOf } from "../../shared/days.ts";
import { MODULE_ID } from "../module.ts";
import type { Services } from "../services.ts";
import type { Workout } from "../../domain/model.ts";
import { titleOf } from "../present.ts";
import { workoutsOf } from "./present.ts";
import { gymWordsOf } from "./words.ts";

/** how long a visit takes on the grid, the gym does not ask when the owner left */
const LENGTH = 60;
const LAST_MINUTE = 24 * 60 - 1;

const endOf = (time: string): string => timeOf(Math.min(minutesOf(time) + LENGTH, LAST_MINUTE));

function itemOf(visit: Visit, workout: Workout | undefined, locale: string): CalendarLayerItem {
  const { date, time } = visit;
  const words = gymWordsOf(locale);
  return {
    id: visit.id,
    title: workout ? `${words.module}: ${titleOf(workout, locale)}` : words.visit,
    start: time ? `${date}T${time}` : date,
    end: time ? `${date}T${endOf(time)}` : date,
    allDay: time === null,
    ref: { type: refType(MODULE_ID, "visit"), id: visit.id },
  };
}

/** The visits as time already spent: read-only, they are changed in the module */
export function visitLayer(services: Services): CalendarLayer {
  return {
    id: "visits",
    title: { ru: "Посещения зала", en: "Gym visits" },
    hatched: true,
    load: async ({ userId, from, to, timeZone, locale }) => {
      // a day on each side covers every zone, the calendar cuts the rest
      const found = await services.visits.list(userId, {
        from: shiftDay(todayIn(timeZone, new Date(from)), -1),
        to: shiftDay(todayIn(timeZone, new Date(to)), 1),
      });
      const workouts = await workoutsOf(services, userId, found);
      return found.map((visit) =>
        itemOf(
          visit,
          workouts.find((workout) => workout.id === visit.workoutId),
          locale,
        ),
      );
    },
  };
}
