import { addDays } from "@mosaic/sdk/frontend";
import type { Period } from "./work-api.ts";

const utc = (day: string): Date => new Date(`${day}T00:00:00Z`);

/** The same day one period earlier or later; a month keeps to its first day, which every month has */
export function shiftDate(period: Period, date: string, step: 1 | -1): string {
  switch (period) {
    case "day":
      return addDays(date, step);
    case "week":
      return addDays(date, 7 * step);
    case "month": {
      const first = utc(`${date.slice(0, 7)}-01`);
      first.setUTCMonth(first.getUTCMonth() + step);
      return first.toISOString().slice(0, 10);
    }
    default:
      return period satisfies never;
  }
}

export const formatDay = (
  day: string,
  locale: string,
  options: Intl.DateTimeFormatOptions,
): string => new Intl.DateTimeFormat(locale, { ...options, timeZone: "UTC" }).format(utc(day));

export function periodLabel(
  period: Period,
  { first, last }: { first: string; last: string },
  locale: string,
): string {
  switch (period) {
    case "day":
      return formatDay(first, locale, { weekday: "long", day: "numeric", month: "long" });
    case "week":
      return new Intl.DateTimeFormat(locale, {
        day: "numeric",
        month: "long",
        timeZone: "UTC",
      }).formatRange(utc(first), utc(last));
    case "month":
      return formatDay(first, locale, { month: "long", year: "numeric" });
    default:
      return period satisfies never;
  }
}
