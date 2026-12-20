import { addDays, type CalendarLayer, refType, todayIn } from "@mosaic/sdk";
import { bedDay } from "../shared/clock.ts";
import { formatMinutes } from "../shared/duration.ts";
import { scoredNights } from "./actions/nights.ts";
import { MODULE_ID } from "./module.ts";
import type { Services } from "./services.ts";
import { readSettings } from "./settings.ts";
import { wordsOf } from "./words.ts";

/** each night as time that was spent, from going to bed until getting up */
export function sleepLayer(services: Services): CalendarLayer {
  return {
    id: "nights",
    title: { ru: "Сон", en: "Sleep" },
    hatched: true,
    load: async ({ userId, from, to, timeZone, locale }) => {
      if (!(await readSettings(services.ctx)).showInCalendar) return [];
      // a day on each side covers every zone and the evening before the first morning
      const found = await scoredNights(services, userId, {
        from: addDays(todayIn(timeZone, new Date(from)), -1),
        to: addDays(todayIn(timeZone, new Date(to)), 2),
      });
      return found.flatMap((night) => {
        const { bedTime, wakeTime, date } = night;
        if (bedTime === null || wakeTime === null) return [];
        return [
          {
            id: night.id,
            title: wordsOf(locale).calendar(
              formatMinutes(night.asleep, locale),
              night.quality.score,
            ),
            start: `${bedDay(date, bedTime, wakeTime)}T${bedTime}`,
            end: `${date}T${wakeTime}`,
            allDay: false,
            ref: { type: refType(MODULE_ID, "night"), id: night.id },
          },
        ];
      });
    },
  };
}
