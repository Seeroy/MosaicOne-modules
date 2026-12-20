import { addDays, zonedToUtc } from "@mosaic/sdk";

export type Period = "day" | "week" | "month";

export interface Days {
  /** the first and the last day, inclusive, `YYYY-MM-DD` */
  first: string;
  last: string;
}

const MINUTE = 60_000;

export const toMinute = (instant: Date): Date =>
  new Date(Math.floor(instant.getTime() / MINUTE) * MINUTE);

export const minutesBetween = (from: Date, to: Date): number =>
  Math.max(0, Math.round((to.getTime() - from.getTime()) / MINUTE));

/** weeks start on Monday */
export function daysOf(period: Period, date: string): Days {
  switch (period) {
    case "day":
      return { first: date, last: date };
    case "week": {
      const weekday = new Date(`${date}T00:00:00Z`).getUTCDay();
      const first = addDays(date, -((weekday + 6) % 7));
      return { first, last: addDays(first, 6) };
    }
    case "month": {
      const first = `${date.slice(0, 7)}-01`;
      const next = new Date(`${first}T00:00:00Z`);
      next.setUTCMonth(next.getUTCMonth() + 1);
      return { first, last: addDays(next.toISOString().slice(0, 10), -1) };
    }
    default:
      return period satisfies never;
  }
}

export function listDays({ first, last }: Days): string[] {
  const days: string[] = [];
  for (let day = first; day <= last; day = addDays(day, 1)) days.push(day);
  return days;
}

/** the instants `[from, to)` the days cover on the owner's wall clock */
export const boundsOf = ({ first, last }: Days, timeZone: string): [Date, Date] => [
  zonedToUtc(`${first}T00:00`, timeZone),
  zonedToUtc(`${addDays(last, 1)}T00:00`, timeZone),
];
