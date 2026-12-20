import type { OwnerContext } from "@mosaic/sdk";
import { consumptionOf, periodRange } from "../../domain/stats.ts";
import type { RecordList } from "../../shared/contract.ts";
import { dayOf } from "../../shared/days.ts";
import type { EntryType, Period } from "../../shared/kinds.ts";
import { fromMinor, round } from "../../shared/units.ts";
import { carView, entryView } from "../present.ts";
import type { Services } from "../services.ts";
import type { EntryFilter } from "../stores/entry-store.ts";
import { type Dates, pickedRange } from "./dates.ts";
import { lineOf } from "./overview.ts";
import { shownCar } from "./screens.ts";

export type RecordQuery = Dates & {
  car?: string | undefined;
  type?: EntryType | undefined;
  q?: string | undefined;
  period?: Period | undefined;
  shown: number;
};

const monthsOf = (costs: readonly { at: Date; cost: number | null }[], timeZone: string) => {
  const sums = new Map<string, number>();
  for (const { at, cost } of costs) {
    const key = dayOf(at, timeZone).slice(0, 7);
    sums.set(key, (sums.get(key) ?? 0) + (cost ?? 0));
  }
  return [...sums]
    .toSorted(([one], [other]) => other.localeCompare(one))
    .map(([key, cost]) => ({ key, cost: fromMinor(cost) }));
};

/** the journal of a car as the history screen reads it */
export async function recordList(
  services: Services,
  owner: OwnerContext,
  query: RecordQuery,
): Promise<RecordList> {
  const car = await shownCar(services, owner.userId, query.car);
  if (!car) return { car: null, entries: [], total: 0, cost: 0, months: [], consumption: {} };
  const range =
    query.from || query.to
      ? pickedRange(query, owner.timeZone)
      : periodRange(query.period ?? "all", owner.timeZone, services.now());
  const filter: EntryFilter = {
    carId: car.id,
    type: query.type,
    query: query.q || undefined,
    from: range.from,
    to: range.to,
  };
  const [costs, entries, journal] = await Promise.all([
    services.entries.costs(owner.userId, filter),
    services.entries.list(owner.userId, filter, query.shown),
    services.entries.journal(owner.userId, car.id),
  ]);
  const { segments } = consumptionOf(journal.map(lineOf));
  return {
    car: await carView(services, owner.userId, car),
    entries: entries.map((entry) => entryView(entry, owner)),
    total: costs.length,
    cost: fromMinor(costs.reduce((sum, item) => sum + (item.cost ?? 0), 0)),
    months: monthsOf(costs, owner.timeZone),
    consumption: Object.fromEntries(
      segments.map((segment) => [segment.toId, round(segment.litersPer100, 1)]),
    ),
  };
}
