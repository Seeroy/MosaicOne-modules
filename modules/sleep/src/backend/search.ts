import { refType, type SearchProvider } from "@mosaic/sdk";
import type { Night } from "../domain/night.ts";
import { MODULE_ID } from "./module.ts";
import type { Services } from "./services.ts";

// the search tells no language, so the day is written as it is kept
const titleOf = (night: Night): string => `Сон ${night.date}`;

export function sleepSearch(services: Services): SearchProvider {
  return {
    id: "nights",
    title: "Сон",
    search: async ({ userId, query, limit }) => {
      if (query.trim() === "") return [];
      return (await services.nights.find(userId, query, limit)).map((night) => ({
        id: night.id,
        title: titleOf(night),
        ...(night.note && { snippet: night.note.slice(0, 160) }),
        path: `/m/sleep/${night.id}`,
        ref: { type: refType(MODULE_ID, "night"), id: night.id },
      }));
    },
  };
}
