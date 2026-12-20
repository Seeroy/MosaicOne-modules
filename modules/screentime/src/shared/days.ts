import type { Period } from "./kinds.ts";

// days are `YYYY-MM-DD` strings, counted in UTC so no zone can shift them

const DAY = /^\d{4}-\d{2}-\d{2}$/;
const MS = 86_400_000;

const timeOf = (day: string): number => Date.parse(`${day}T00:00:00Z`);
const dayOf = (time: number): string => new Date(time).toISOString().slice(0, 10);

export const isDay = (value: string): boolean => {
  if (!DAY.test(value)) return false;
  const time = timeOf(value);
  return !Number.isNaN(time) && dayOf(time) === value;
};

export const shiftDay = (day: string, days: number): string => dayOf(timeOf(day) + days * MS);

export const daysBetween = (from: string, to: string): number =>
  Math.round((timeOf(to) - timeOf(from)) / MS);

/** 0 is Monday */
const weekdayOf = (day: string): number => (new Date(timeOf(day)).getUTCDay() + 6) % 7;

export const weekStart = (day: string): string => shiftDay(day, -weekdayOf(day));

const monthStart = (day: string): string => `${day.slice(0, 7)}-01`;

const shiftMonth = (day: string, months: number): string => {
  const date = new Date(timeOf(monthStart(day)));
  date.setUTCMonth(date.getUTCMonth() + months);
  return dayOf(date.getTime());
};

/** `to` is the day after the last one */
export interface Range {
  from: string;
  to: string;
}

export function rangeOf(period: Period, day: string): Range {
  switch (period) {
    case "day":
      return { from: day, to: shiftDay(day, 1) };
    case "week":
      return { from: weekStart(day), to: shiftDay(weekStart(day), 7) };
    case "month":
      return { from: monthStart(day), to: shiftMonth(day, 1) };
    default:
      return period satisfies never;
  }
}

/** a day inside the neighbouring period, `step` periods away */
export function stepPeriod(period: Period, day: string, step: number): string {
  switch (period) {
    case "day":
      return shiftDay(day, step);
    case "week":
      return shiftDay(weekStart(day), 7 * step);
    case "month":
      return shiftMonth(day, step);
    default:
      return period satisfies never;
  }
}

export const daysOf = ({ from, to }: Range): string[] =>
  Array.from({ length: daysBetween(from, to) }, (_, index) => shiftDay(from, index));
