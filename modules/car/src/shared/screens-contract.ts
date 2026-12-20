import { z } from "zod";
import { SPEND_GROUPS } from "../domain/spend.ts";
import { CarView, EntryView, ReminderView, SummaryView } from "./contract.ts";
import { PACE_WINDOWS, POLICY_STATES, SEASONS } from "./kinds.ts";

// what the overview, the statistics and the pace screens read; money is in whole units of the currency

export const SpendView = z.record(z.enum(SPEND_GROUPS), z.number());
export type SpendView = z.output<typeof SpendView>;

const CarName = z.object({ id: z.string(), name: z.string(), currency: z.string() });

export const TrendMonth = z.object({
  key: z.string(),
  total: z.number(),
  kmPerDay: z.number(),
  costPerDay: z.number(),
});
export type TrendMonth = z.output<typeof TrendMonth>;

export const OverviewData = z.object({
  car: CarView,
  summary: SummaryView,
  due: z.array(ReminderView),
  /** reminders that are soon or overdue, and all that are on */
  dueCount: z.number(),
  reminderCount: z.number(),
  scheduleCount: z.number(),
  tires: z
    .object({
      title: z.string(),
      season: z.enum(SEASONS),
      percent: z.number(),
      level: z.enum(["good", "fair", "poor"]),
    })
    .nullable(),
  osago: z
    .object({ endsOn: z.string(), daysLeft: z.number(), state: z.enum(POLICY_STATES) })
    .nullable(),
  month: z.object({ total: z.number(), spend: SpendView, works: z.number() }),
  trend: z.array(TrendMonth),
  consumption: z.array(z.number()),
  recent: z.array(EntryView),
});
export type OverviewData = z.output<typeof OverviewData>;

export const StationView = z.object({
  name: z.string().nullable(),
  fills: z.number(),
  pricePerLiter: z.number().nullable(),
  litersPer100: z.number().nullable(),
  /** what a kilometre costs on the fuel of this chain */
  costPerKm: z.number().nullable(),
});
export type StationView = z.output<typeof StationView>;

export const StatsData = z.object({
  car: CarName.nullable(),
  total: z.number(),
  count: z.number(),
  distanceKm: z.number().nullable(),
  costPerKm: z.number().nullable(),
  consumption: z.object({
    period: z.number().nullable(),
    allTime: z.number().nullable(),
    last: z.number().nullable(),
    lastMonth: z.number().nullable(),
    onboard: z.number().nullable(),
  }),
  spend: SpendView,
  months: z.array(
    z.object({ key: z.string(), total: z.number(), distanceKm: z.number(), spend: SpendView }),
  ),
  segments: z.array(z.object({ date: z.string(), value: z.number() })),
  stations: z.array(StationView),
  fuel: z.object({
    fills: z.number(),
    liters: z.number(),
    cost: z.number(),
    pricePerLiter: z.number().nullable(),
  }),
});
export type StatsData = z.output<typeof StatsData>;

export const PaceData = z.object({
  car: CarName.nullable(),
  window: z.enum([...PACE_WINDOWS, "dates"]),
  kmPerDay: z.number().nullable(),
  costPerDay: z.number().nullable(),
  fuelCostPerDay: z.number().nullable(),
  fuel: SummaryView.shape.fuel,
  months: z.array(z.object({ key: z.string(), kmPerDay: z.number() })),
});
export type PaceData = z.output<typeof PaceData>;

export const ReminderDetail = z.object({
  car: CarName,
  odometer: z.number().nullable(),
  reminder: ReminderView,
});
export type ReminderDetail = z.output<typeof ReminderDetail>;

export const ReportFile = z.object({
  name: z.string(),
  mime: z.string(),
  /** base64 */
  data: z.string(),
});
export type ReportFile = z.output<typeof ReportFile>;
