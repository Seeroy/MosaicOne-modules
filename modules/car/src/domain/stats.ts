import { addMonthsToDay, dayOf, monthKey, startOfMonth } from "../shared/days.ts";
import type { EntryType, ExpenseCategory, Period } from "../shared/kinds.ts";
import { calculateConsumption, type Consumption, type Fill, weighted } from "./consumption.ts";
import { emptyMonth } from "./months.ts";
import { compareStations, inRange, type Range, type StationStats } from "./stations.ts";

export function periodRange(period: Period, timeZone: string, now: Date): Range {
  switch (period) {
    case "month":
      return { from: startOfMonth(now, timeZone) };
    case "prev_month":
      return { from: startOfMonth(now, timeZone, 1), to: startOfMonth(now, timeZone) };
    case "quarter":
      return { from: startOfMonth(now, timeZone, 2) };
    case "half":
      return { from: startOfMonth(now, timeZone, 5) };
    case "year":
      return { from: startOfMonth(now, timeZone, 11) };
    case "all":
      return {};
    default:
      return period satisfies never;
  }
}

export interface Line {
  id: string;
  type: EntryType;
  at: Date;
  odometer: number | null;
  cost: number | null;
  place: string | null;
  category: ExpenseCategory | null;
  fuel: Pick<Fill, "volumeMl" | "fullTank" | "missedPrevious" | "onboardConsumption"> | null;
}

export interface MonthBucket {
  /** `YYYY-MM` on the owner's calendar */
  key: string;
  total: number;
  byType: Partial<Record<EntryType, number>>;
  /** the part of the expenses that went to insurers */
  insurance: number;
  distanceKm: number;
}

export interface Stats {
  count: number;
  /** minor units */
  total: number;
  byType: Partial<Record<EntryType, number>>;
  byCategory: Partial<Record<ExpenseCategory, number>>;
  fuel: { fills: number; volumeMl: number; cost: number; pricePerLiter: number | null };
  distanceKm: number | null;
  costPerKm: number | null;
  consumption: Consumption;
  /** over the segments that ended within the period */
  periodConsumption: number | null;
  stations: StationStats[];
  months: MonthBucket[];
}

const add = <Key extends string>(into: Partial<Record<Key, number>>, key: Key, value: number) => {
  into[key] = (into[key] ?? 0) + value;
};

const isFill = (line: Line): line is Line & { fuel: NonNullable<Line["fuel"]> } =>
  line.fuel !== null;

const toFill = (line: Line & { fuel: NonNullable<Line["fuel"]> }): Fill => ({
  id: line.id,
  at: line.at,
  odometer: line.odometer,
  ...line.fuel,
});

export const consumptionOf = (lines: readonly Line[]): Consumption =>
  calculateConsumption(lines.filter(isFill).map(toFill));

function monthsOf(lines: readonly Line[], range: Range, timeZone: string, before: number | null) {
  const months = new Map<string, MonthBucket>();
  const bucket = (key: string): MonthBucket => {
    const found = months.get(key) ?? emptyMonth(key);
    months.set(key, found);
    return found;
  };
  let odometer = before;
  for (const line of lines) {
    const month = bucket(monthKey(line.at, timeZone));
    if (line.cost !== null) {
      month.total += line.cost;
      add(month.byType, line.type, line.cost);
      if (line.category === "insurance") month.insurance += line.cost;
    }
    if (line.odometer === null) continue;
    if (odometer !== null && line.odometer > odometer) month.distanceKm += line.odometer - odometer;
    if (odometer === null || line.odometer > odometer) odometer = line.odometer;
  }
  // months with nothing in them stay on the axis of a chart
  const first = range.from ?? lines[0]?.at;
  const last = lines.at(-1)?.at;
  if (first && last) {
    const end = monthKey(last, timeZone);
    let day = `${dayOf(first, timeZone).slice(0, 7)}-01`;
    while (day.slice(0, 7) <= end) {
      bucket(day.slice(0, 7));
      day = addMonthsToDay(day, 1);
    }
  }
  return [...months.values()].toSorted((a, b) => a.key.localeCompare(b.key));
}

/** `lines` is the whole journal of one car, oldest first */
export function computeStats(
  lines: readonly Line[],
  options: { range: Range; timeZone: string; initialOdometer: number },
): Stats {
  const { range, timeZone, initialOdometer } = options;
  const inside = lines.filter((line) => inRange(line.at, range));
  const byType: Stats["byType"] = {};
  const byCategory: Stats["byCategory"] = {};
  let total = 0;
  const fuel = { fills: 0, volumeMl: 0, cost: 0, pricedMl: 0 };
  for (const line of inside) {
    if (line.cost !== null) {
      total += line.cost;
      add(byType, line.type, line.cost);
      if (line.category) add(byCategory, line.category, line.cost);
    }
    if (!line.fuel) continue;
    fuel.fills += 1;
    fuel.volumeMl += line.fuel.volumeMl;
    if (line.cost !== null) {
      fuel.cost += line.cost;
      fuel.pricedMl += line.fuel.volumeMl;
    }
  }

  const earlier = range.from
    ? lines.findLast((line) => line.odometer !== null && line.at < (range.from ?? line.at))
    : undefined;
  const readings = inside.flatMap((line) => (line.odometer === null ? [] : [line.odometer]));
  const before = earlier?.odometer ?? (initialOdometer > 0 ? initialOdometer : null);
  const start = before ?? (readings.length > 0 ? Math.min(...readings) : null);
  const distanceKm =
    readings.length > 0 && start !== null ? Math.max(0, Math.max(...readings) - start) : null;

  const consumption = consumptionOf(lines);
  return {
    count: inside.length,
    total,
    byType,
    byCategory,
    fuel: {
      fills: fuel.fills,
      volumeMl: fuel.volumeMl,
      cost: fuel.cost,
      pricePerLiter: fuel.pricedMl > 0 ? Math.round(fuel.cost / (fuel.pricedMl / 1000)) : null,
    },
    distanceKm,
    costPerKm: distanceKm && total ? Math.round(total / distanceKm) : null,
    consumption,
    periodConsumption: weighted(
      consumption.segments.filter((segment) => inRange(segment.endedAt, range)),
    ),
    stations: compareStations(
      lines.filter(isFill).map((line) => ({
        id: line.id,
        at: line.at,
        place: line.place,
        cost: line.cost,
        volumeMl: line.fuel.volumeMl,
      })),
      consumption.segments,
      range,
    ),
    months: monthsOf(inside, range, timeZone, before),
  };
}
