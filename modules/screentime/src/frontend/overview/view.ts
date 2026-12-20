import { rangeOf, shiftDay, stepPeriod } from "../../shared/days.ts";
import type { ColumnView, Overview } from "../../shared/contract.ts";
import type { Period } from "../../shared/kinds.ts";
import type { ColumnData } from "../chart/Column.tsx";
import { dayNumber, dayShort, monthName, weekdayShort } from "../common/dates.ts";

export function periodTitle(period: Period, date: string, locale: string): string {
  const { from, to } = rangeOf(period, date);
  switch (period) {
    case "day":
      return dayShort(date, locale);
    case "week":
      return `${dayShort(from, locale)} - ${dayShort(shiftDay(to, -1), locale)}`;
    case "month":
      return monthName(from, locale);
    default:
      return period satisfies never;
  }
}

export const canGoOn = (period: Period, date: string, today: string): boolean =>
  rangeOf(period, stepPeriod(period, date, 1)).from <= today;

/** every how many days of a month is named under its column */
const MONTH_TICKS = 7;

export function chartColumns(found: Overview, locale: string): ColumnData[] {
  const tickOf = (column: ColumnView, index: number): string => {
    if (found.period !== "month") return weekdayShort(column.from, locale);
    return index % MONTH_TICKS === 0 ? dayNumber(column.from) : "";
  };
  const newest = found.columns.findLast((column) => column.total > 0)?.from;
  return found.columns.map((column, index) => ({
    key: column.from,
    title: dayShort(column.from, locale),
    tick: tickOf(column, index),
    total: column.total,
    parts: column.parts,
    latest: column.from === newest,
    ...(found.period === "day" && {
      selected: column.from === found.date,
      dimmed: column.from !== found.date,
    }),
  }));
}
