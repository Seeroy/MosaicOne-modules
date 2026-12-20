import type { LinkableKind, LinkableRecord } from "@mosaic/sdk";
import type { Night } from "../domain/night.ts";
import { formatMinutes } from "../shared/duration.ts";
import type { Services } from "./services.ts";
import { hoursOf, nightName, wordsOf } from "./words.ts";

const recordOfNight = (night: Night, timeZone: string, locale: string): LinkableRecord => ({
  id: night.id,
  title: `${wordsOf(locale).night}: ${nightName(night.date, timeZone, locale)}`,
  subtitle: [formatMinutes(night.asleep, locale), hoursOf(night)].filter(Boolean).join(", "),
});

/** What the owner may link to records of any module, through the "Linked" block and the agent */
export function linkableNights(services: Services): LinkableKind {
  return {
    entity: "night",
    title: { ru: "Ночь", en: "Night" },
    icon: "moon",
    resolve: async ({ userId, ids, timeZone, locale }) =>
      (await services.nights.byIds(userId, ids)).map((night) =>
        recordOfNight(night, timeZone, locale),
      ),
    search: async ({ userId, query, limit, timeZone, locale }) =>
      (await services.nights.find(userId, query, limit)).map((night) =>
        recordOfNight(night, timeZone, locale),
      ),
  };
}
