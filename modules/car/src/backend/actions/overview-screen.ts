import type { OwnerContext } from "@mosaic/sdk";
import type { z } from "zod";
import { daysOfMonth, lastMonths } from "../../domain/months.ts";
import { coverState, shownCover } from "../../domain/policy-state.ts";
import { periodSpend, type Spend, spendOf } from "../../domain/spend.ts";
import { computeStats, type MonthBucket, periodRange } from "../../domain/stats.ts";
import type { OverviewData, SpendView } from "../../shared/screens-contract.ts";
import { fromMinor, round } from "../../shared/units.ts";
import type { Car } from "../model.ts";
import { carView, entryView, reminderView, summaryView } from "../present.ts";
import type { Services } from "../services.ts";
import { mustCar, todayOf } from "./cars.ts";
import { lineOf, summaryOf } from "./overview.ts";
import { reminderStates } from "./reminders.ts";
import { tireStates } from "./tire-states.ts";
import { setTitle } from "./tires.ts";

const TREND_MONTHS = 6;
const SEGMENTS = 8;
const RECENT = 4;
const DUE = 2;

export const spendView = (spend: Spend): z.output<typeof SpendView> => ({
  fuel: fromMinor(spend.fuel),
  repair: fromMinor(spend.repair),
  tires: fromMinor(spend.tires),
  insurance: fromMinor(spend.insurance),
  other: fromMinor(spend.other),
});

export const monthSpend = (month: MonthBucket): z.output<typeof SpendView> =>
  spendView(spendOf(month));

async function mountedTires(services: Services, who: OwnerContext, car: Car) {
  const mounted = (await tireStates(services, who, car)).find(
    (state) => state.set.status === "mounted",
  );
  return mounted
    ? {
        title: setTitle(mounted.set, who.locale),
        season: mounted.set.season,
        percent: mounted.condition.percent,
        level: mounted.condition.level,
      }
    : null;
}

async function osagoLeft(services: Services, who: OwnerContext, car: Car) {
  const today = todayOf(services, who);
  const policies = await services.policies.list(who.userId, car.id);
  const shown = shownCover(
    policies.filter((policy) => policy.kind === "osago"),
    today,
  );
  if (!shown) return null;
  const { state, daysLeft } = coverState(shown, today);
  return { endsOn: shown.endsOn, daysLeft, state };
}

/** the first screen of a car: where it stands and what is next */
export async function overviewScreen(
  services: Services,
  who: OwnerContext,
  id: string,
): Promise<z.input<typeof OverviewData>> {
  const car = await mustCar(services, who.userId, id);
  const [journal, summary, schedule, tires, osago] = await Promise.all([
    services.entries.journal(who.userId, car.id),
    summaryOf(services, who, car),
    services.schedule.list(who.userId, car.id),
    mountedTires(services, who, car),
    osagoLeft(services, who, car),
  ]);
  const states = (await reminderStates(services, who, car, summary.kmPerDay)).filter(
    (state) => state.reminder.active,
  );
  const now = services.now();
  const options = { timeZone: who.timeZone, initialOdometer: car.initialOdometer };
  const lines = journal.map(lineOf);
  const all = computeStats(lines, { ...options, range: {} });
  const monthRange = periodRange("month", who.timeZone, now);
  const month = computeStats(lines, { ...options, range: monthRange });
  return {
    car: await carView(services, who.userId, car),
    summary: summaryView(summary),
    due: states.slice(0, DUE).map((state) => reminderView(state, who)),
    dueCount: states.filter((state) => state.status.state !== "ok").length,
    reminderCount: states.length,
    scheduleCount: schedule.length,
    tires,
    osago,
    month: {
      total: fromMinor(month.total),
      spend: spendView(periodSpend(month)),
      works: journal.filter(
        (entry) => entry.type === "repair" && monthRange.from && entry.at >= monthRange.from,
      ).length,
    },
    trend: lastMonths(all.months, TREND_MONTHS, now, who.timeZone).map((bucket) => {
      const days = daysOfMonth(bucket.key, now, who.timeZone);
      return {
        key: bucket.key,
        total: fromMinor(bucket.total),
        kmPerDay: round(bucket.distanceKm / days, 1),
        costPerDay: round(fromMinor(bucket.total) / days),
      };
    }),
    consumption: all.consumption.segments
      .slice(-SEGMENTS)
      .map((segment) => round(segment.litersPer100, 1)),
    recent: journal
      .slice(-RECENT)
      .toReversed()
      .map((entry) => entryView(entry, who)),
  };
}
