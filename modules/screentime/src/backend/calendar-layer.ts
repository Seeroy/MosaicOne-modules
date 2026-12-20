import { addDays, type CalendarLayer, refType, todayIn } from "@mosaic/sdk";
import { formatMinutes } from "../shared/duration.ts";
import { readFigures } from "./load.ts";
import { MODULE_ID } from "./module.ts";
import type { Services } from "./services.ts";
import { wordsOf } from "./words.ts";

/** the total of each day as an all-day item, only when the owner switched it on */
export function screenLayer(services: Services): CalendarLayer {
  return {
    id: "days",
    title: { ru: "Экранное время", en: "Screen time" },
    load: async ({ userId, from, to, timeZone, locale }) => {
      if ((await services.ctx.config.get("showInCalendar")) !== true) return [];
      // a day on each side covers every zone, the calendar cuts the rest
      const range = {
        from: addDays(todayIn(timeZone, new Date(from)), -1),
        to: addDays(todayIn(timeZone, new Date(to)), 1),
      };
      const { tallies } = await readFigures(services, { userId, timeZone, locale }, range);
      return tallies.map((day) => ({
        id: day.date,
        title: wordsOf(locale).screen(formatMinutes(day.total, locale)),
        start: day.date,
        end: day.date,
        allDay: true,
        ref: { type: refType(MODULE_ID, "day"), id: day.date },
      }));
    },
  };
}
