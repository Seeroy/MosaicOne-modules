import type { Subscription } from "../contract.ts";
import { daysBetween, dueOn, monthlyCost } from "../dates.ts";

export type Status = "overdue" | "soon" | "later" | "archived";
export const SOON_DAYS = 7;

export const HORIZONS = [
  "overdue",
  "soon",
  "twoWeeks",
  "month",
  "half",
  "far",
  "archived",
] as const;
export type Horizon = (typeof HORIZONS)[number];

/** how far a charge is, for the sections of the list */
export function horizonOf(row: Pick<Row, "left" | "status">): Horizon {
  if (row.status === "archived") return "archived";
  if (row.left < 0) return "overdue";
  if (row.left <= SOON_DAYS) return "soon";
  if (row.left <= 14) return "twoWeeks";
  if (row.left <= 31) return "month";
  if (row.left <= 183) return "half";
  return "far";
}

export interface Row extends Subscription {
  due: string;
  left: number;
  status: Status;
  month: number;
}

export function rowOf(item: Subscription, today: string): Row {
  const due = dueOn(item);
  const left = daysBetween(today, due);
  const status: Status = item.archived
    ? "archived"
    : left < 0
      ? "overdue"
      : left <= SOON_DAYS
        ? "soon"
        : "later";
  return { ...item, due, left, status, month: item.archived ? 0 : monthlyCost(item) };
}

/** a sum for each currency: nobody converts rubles into dollars here */
export function sumBy<Value extends { currency: string }>(
  values: readonly Value[],
  amount: (value: Value) => number,
): Array<[currency: string, total: number]> {
  const totals = new Map<string, number>();
  for (const value of values) {
    totals.set(value.currency, (totals.get(value.currency) ?? 0) + amount(value));
  }
  return [...totals].toSorted((a, b) => b[1] - a[1]);
}

export const categoryLabel = (
  t: (key: string) => string,
  category: string,
  known: readonly string[],
): string => (known.includes(category) ? t(`category.${category}`) : category);

/** a subscription as the form saves it, with some fields changed */
export function saveBody(item: Subscription, patch: Partial<Subscription> = {}) {
  const { anchor_day: _anchor, ...kept } = { ...item, ...patch };
  return kept;
}
