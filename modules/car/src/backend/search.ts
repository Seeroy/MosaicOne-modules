import { clipLine, refType, type SearchProvider } from "@mosaic/sdk";
import { ownerOf } from "./actions/owner.ts";
import { MODULE_ID } from "./module.ts";
import { recordSubtitle, recordTitle } from "./record-words.ts";
import type { Services } from "./services.ts";

// the search names only the owner, who may not have written anything yet
const UNKNOWN = { locale: "ru", timeZone: "UTC" } as const;

export function carSearch(services: Services): SearchProvider {
  return {
    id: "records",
    title: "Машина",
    search: async ({ userId, query, limit }) => {
      const [entries, cars, known] = await Promise.all([
        services.entries.list(userId, { query }, limit),
        services.cars.list(userId),
        ownerOf(services, userId),
      ]);
      const owner = known ?? UNKNOWN;
      return entries.map((entry) => {
        const currency = cars.find((car) => car.id === entry.carId)?.currency ?? "RUB";
        return {
          id: entry.id,
          title: recordTitle(entry, currency, owner.locale),
          snippet: clipLine([recordSubtitle(entry, owner), entry.note].filter(Boolean).join(", ")),
          path: `/m/car/records/${entry.id}`,
          ref: { type: refType(MODULE_ID, "record"), id: entry.id },
        };
      });
    },
  };
}
