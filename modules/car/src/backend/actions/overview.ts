import type { OwnerContext } from "@mosaic/sdk";
import { averageConsumption } from "../../domain/consumption.ts";
import {
  type FuelLevel,
  fuelLevel,
  type PaceInput,
  periodPace,
  windowStart,
} from "../../domain/pace.ts";
import { computeStats, type Line, periodRange, type Stats } from "../../domain/stats.ts";
import {
  CONSUMPTION_MODES,
  type ConsumptionMode,
  PACE_WINDOWS,
  type PaceWindow,
  type Period,
} from "../../shared/kinds.ts";
import type { Car, Entry } from "../model.ts";
import type { Services } from "../services.ts";

export async function preferences(
  services: Services,
): Promise<{ consumption: ConsumptionMode; pace: PaceWindow }> {
  const [consumption, pace] = await Promise.all([
    services.ctx.config.get("consumptionMode"),
    services.ctx.config.get("paceWindow"),
  ]);
  return {
    consumption: CONSUMPTION_MODES.find((mode) => mode === consumption) ?? "all",
    pace: PACE_WINDOWS.find((window) => window === pace) ?? "quarter",
  };
}

export const lineOf = (entry: Entry): Line => ({
  id: entry.id,
  type: entry.type,
  at: entry.at,
  odometer: entry.odometer,
  cost: entry.cost,
  place: entry.place,
  category: entry.category,
  fuel:
    entry.volumeMl === null
      ? null
      : {
          volumeMl: entry.volumeMl,
          fullTank: entry.fullTank ?? true,
          missedPrevious: entry.missedPrevious ?? false,
          onboardConsumption: entry.onboardConsumption,
        },
});

export async function statsOf(
  services: Services,
  who: OwnerContext,
  car: Car,
  period: Period,
): Promise<Stats> {
  const journal = await services.entries.journal(who.userId, car.id);
  return computeStats(journal.map(lineOf), {
    range: periodRange(period, who.timeZone, services.now()),
    timeZone: who.timeZone,
    initialOdometer: car.initialOdometer,
  });
}

/** what the pace of a car is counted from; `journal` is oldest first */
export const paceInputOf = (car: Car, journal: readonly Entry[]): PaceInput => ({
  readings: [
    ...(car.initialOdometer > 0 ? [{ at: car.createdAt, odometer: car.initialOdometer }] : []),
    ...journal.flatMap((entry) =>
      entry.odometer === null ? [] : [{ at: entry.at, odometer: entry.odometer }],
    ),
  ],
  costs: journal.flatMap((entry) =>
    entry.cost === null ? [] : [{ at: entry.at, cost: entry.cost, fuel: entry.type === "fuel" }],
  ),
  firstAt: journal[0]?.at ?? null,
});

export interface Summary {
  odometer: number | null;
  count: number;
  month: Stats;
  consumption: number | null;
  consumptionMode: ConsumptionMode;
  kmPerDay: number | null;
  costPerDay: number | null;
  fuel: FuelLevel | null;
}

/** how a car stands today: odometer, spending of the month, consumption, pace and fuel in the tank */
export async function summaryOf(services: Services, who: OwnerContext, car: Car): Promise<Summary> {
  const [journal, wanted] = await Promise.all([
    services.entries.journal(who.userId, car.id),
    preferences(services),
  ]);
  const lines = journal.map(lineOf);
  const now = services.now();
  const options = { timeZone: who.timeZone, initialOdometer: car.initialOdometer };
  const all = computeStats(lines, { ...options, range: {} });
  const month = computeStats(lines, { ...options, range: periodRange("month", who.timeZone, now) });
  const consumption = averageConsumption(all.consumption, wanted.consumption, now);
  const odometer =
    journal.findLast((entry) => entry.odometer !== null)?.odometer ??
    (car.initialOdometer > 0 ? car.initialOdometer : null);
  const pace = periodPace(paceInputOf(car, journal), windowStart(wanted.pace, now), now);
  const fills = journal.flatMap((entry) =>
    entry.volumeMl === null
      ? []
      : [
          {
            at: entry.at,
            volumeMl: entry.volumeMl,
            odometer: entry.odometer,
            fullTank: entry.fullTank ?? true,
          },
        ],
  );
  const level =
    fills.length > 0
      ? fuelLevel(
          {
            fills,
            tankLiters: car.tankLiters,
            // the mode may have nothing to say yet, the average of all time then does
            litersPer100: consumption ?? all.consumption.average,
            currentOdometer: odometer,
          },
          pace.kmPerDay,
        )
      : null;
  return {
    odometer,
    count: journal.length,
    month,
    consumption,
    consumptionMode: wanted.consumption,
    kmPerDay: pace.kmPerDay,
    costPerDay: pace.costPerDay,
    fuel: level && "liters" in level ? level : null,
  };
}
