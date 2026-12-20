import type { OwnerContext } from "@mosaic/sdk";
import type { z } from "zod";
import { averageConsumption } from "../../domain/consumption.ts";
import { daysOfMonth } from "../../domain/months.ts";
import { periodPace, windowStart } from "../../domain/pace.ts";
import { periodSpend } from "../../domain/spend.ts";
import { inRange, type StationStats } from "../../domain/stations.ts";
import { computeStats, periodRange } from "../../domain/stats.ts";
import { dayOf } from "../../shared/days.ts";
import type { PaceWindow, Period } from "../../shared/kinds.ts";
import type { PaceData, StatsData } from "../../shared/screens-contract.ts";
import { fromMinor, fromMl, round } from "../../shared/units.ts";
import type { Car } from "../model.ts";
import { summaryView } from "../present.ts";
import type { Services } from "../services.ts";
import { type Dates, pickedRange } from "./dates.ts";
import { monthSpend, spendView } from "./overview-screen.ts";
import { lineOf, paceInputOf, preferences, summaryOf } from "./overview.ts";

const rounded = (value: number | null, digits = 1): number | null =>
  value === null ? null : round(value, digits);

const stationView = (station: StationStats) => ({
  name: station.name,
  fills: station.fills,
  pricePerLiter: station.pricePerLiter === null ? null : fromMinor(station.pricePerLiter),
  litersPer100: rounded(station.litersPer100),
  costPerKm:
    station.pricePerLiter === null || station.litersPer100 === null
      ? null
      : round(fromMinor((station.pricePerLiter * station.litersPer100) / 100)),
});

const nameOf = ({ id, name, currency }: Car) => ({ id, name, currency });

const EMPTY: z.input<typeof StatsData> = {
  car: null,
  total: 0,
  count: 0,
  distanceKm: null,
  costPerKm: null,
  consumption: { period: null, allTime: null, last: null, lastMonth: null, onboard: null },
  spend: { fuel: 0, repair: 0, tires: 0, insurance: 0, other: 0 },
  months: [],
  segments: [],
  stations: [],
  fuel: { fills: 0, liters: 0, cost: 0, pricePerLiter: null },
};

export async function statsScreen(
  services: Services,
  who: OwnerContext,
  car: Car | null,
  query: Dates & { period?: Period | undefined },
): Promise<z.input<typeof StatsData>> {
  if (!car) return EMPTY;
  const now = services.now();
  const range =
    query.from || query.to
      ? pickedRange(query, who.timeZone)
      : periodRange(query.period ?? "year", who.timeZone, now);
  const journal = await services.entries.journal(who.userId, car.id);
  const stats = computeStats(journal.map(lineOf), {
    range,
    timeZone: who.timeZone,
    initialOdometer: car.initialOdometer,
  });
  return {
    car: nameOf(car),
    total: fromMinor(stats.total),
    count: stats.count,
    distanceKm: stats.distanceKm,
    costPerKm: stats.costPerKm === null ? null : fromMinor(stats.costPerKm),
    consumption: {
      period: rounded(stats.periodConsumption),
      allTime: rounded(stats.consumption.average),
      last: rounded(stats.consumption.last),
      lastMonth: rounded(averageConsumption(stats.consumption, "last_month", now)),
      onboard: rounded(stats.consumption.onboardAverage),
    },
    spend: spendView(periodSpend(stats)),
    months: stats.months.map((month) => ({
      key: month.key,
      total: fromMinor(month.total),
      distanceKm: month.distanceKm,
      spend: monthSpend(month),
    })),
    segments: stats.consumption.segments
      .filter((segment) => inRange(segment.endedAt, range))
      .map((segment) => ({
        date: dayOf(segment.endedAt, who.timeZone),
        value: round(segment.litersPer100, 1),
      })),
    stations: stats.stations.map(stationView),
    fuel: {
      fills: stats.fuel.fills,
      liters: fromMl(stats.fuel.volumeMl),
      cost: fromMinor(stats.fuel.cost),
      pricePerLiter: stats.fuel.pricePerLiter === null ? null : fromMinor(stats.fuel.pricePerLiter),
    },
  };
}

/** how far the car goes in a day and what a day costs, over a window or over the picked days */
export async function paceScreen(
  services: Services,
  who: OwnerContext,
  car: Car | null,
  query: Dates & { window?: PaceWindow | undefined },
): Promise<z.input<typeof PaceData>> {
  const wanted = query.window ?? (await preferences(services)).pace;
  const window = query.from || query.to ? "dates" : wanted;
  if (!car) {
    const nothing = { kmPerDay: null, costPerDay: null, fuelCostPerDay: null };
    return { car: null, window, ...nothing, fuel: null, months: [] };
  }
  const now = services.now();
  const journal = await services.entries.journal(who.userId, car.id);
  const picked = window === "dates" ? pickedRange(query, who.timeZone) : {};
  const from = window === "dates" ? (picked.from ?? null) : windowStart(wanted, now);
  const to = picked.to && picked.to < now ? picked.to : now;
  const pace = periodPace(paceInputOf(car, journal), from, to);
  const lines = journal.map(lineOf);
  const options = { timeZone: who.timeZone, initialOdometer: car.initialOdometer };
  const { months } = computeStats(lines, { ...options, range: { ...(from && { from }), to } });
  // a window cuts its first month, whose whole distance goes with all of its days
  const whole = computeStats(lines, { ...options, range: {} }).months;
  const distance = new Map(whole.map((month) => [month.key, month.distanceKm]));
  const summary = await summaryOf(services, who, car);
  return {
    car: nameOf(car),
    window,
    kmPerDay: rounded(pace.kmPerDay),
    costPerDay: pace.costPerDay === null ? null : fromMinor(pace.costPerDay),
    fuelCostPerDay: pace.fuelCostPerDay === null ? null : fromMinor(pace.fuelCostPerDay),
    fuel: summaryView(summary).fuel,
    months: months.map(({ key }) => ({
      key,
      kmPerDay: round((distance.get(key) ?? 0) / daysOfMonth(key, now, who.timeZone), 1),
    })),
  };
}
