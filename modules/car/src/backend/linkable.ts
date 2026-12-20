import { type LinkableKind, type LinkableRecord, uuidsOf } from "@mosaic/sdk";
import type { Car } from "./model.ts";
import { recordSubtitle, recordTitle } from "./record-words.ts";
import type { Services } from "./services.ts";
import { wordsOf } from "./words.ts";

const carRecord = (car: Car, locale: string): LinkableRecord => ({
  id: car.id,
  title: car.name,
  subtitle: [car.plate, car.year].filter(Boolean).join(", "),
  ...(car.archivedAt && { subtitle: wordsOf(locale)("car.archived"), muted: true }),
});

export const linkableCars = (services: Services): LinkableKind => ({
  entity: "car",
  title: { ru: "Машина", en: "Car" },
  icon: "car",
  resolve: async ({ userId, locale, ids }) => {
    const wanted = new Set(uuidsOf(ids));
    return (await services.cars.list(userId))
      .filter((car) => wanted.has(car.id))
      .map((car) => carRecord(car, locale));
  },
  search: async ({ userId, locale, query, limit }) =>
    (await services.cars.list(userId))
      .filter((car) => car.name.toLocaleLowerCase().includes(query.toLocaleLowerCase()))
      .slice(0, limit)
      .map((car) => carRecord(car, locale)),
});

export function linkableRecords(services: Services): LinkableKind {
  const described = async (
    userId: string,
    owner: { timeZone: string; locale: string },
    entries: Awaited<ReturnType<Services["entries"]["list"]>>,
  ): Promise<LinkableRecord[]> => {
    const cars = new Map((await services.cars.list(userId)).map((car) => [car.id, car]));
    return entries.map((entry) => ({
      id: entry.id,
      title: recordTitle(entry, cars.get(entry.carId)?.currency ?? "RUB", owner.locale),
      subtitle: recordSubtitle(entry, owner),
    }));
  };
  return {
    entity: "record",
    title: { ru: "Запись о машине", en: "Car record" },
    icon: "car",
    resolve: async ({ userId, ids, ...owner }) =>
      described(userId, owner, await services.entries.list(userId, { ids: uuidsOf(ids) })),
    search: async ({ userId, query, limit, ...owner }) =>
      described(
        userId,
        owner,
        await services.entries.list(userId, { query: query || undefined }, limit),
      ),
  };
}
