import type { Stats } from "./stats.ts";

/** what the money of a car goes to, as the charts and the report tell it apart */
export const SPEND_GROUPS = ["fuel", "repair", "tires", "insurance", "other"] as const;
export type SpendGroup = (typeof SPEND_GROUPS)[number];

export type Spend = Record<SpendGroup, number>;

type Totals = Pick<Stats, "total" | "byType"> & { insurance: number };

export function spendOf({ total, byType, insurance }: Totals): Spend {
  const fuel = byType.fuel ?? 0;
  const repair = byType.repair ?? 0;
  const tires = byType.tires ?? 0;
  return { fuel, repair, tires, insurance, other: total - fuel - repair - tires - insurance };
}

export const periodSpend = (stats: Stats): Spend =>
  spendOf({ ...stats, insurance: stats.byCategory.insurance ?? 0 });
