import { addDays, isLocalDateTime, isRealDay, utcToLocal, zonedToUtc } from "@mosaic/sdk";

export const DAY_MS = 86_400_000;

/** `YYYY-MM-DD` or `YYYY-MM-DDTHH:mm` on the owner's wall clock; a day alone means noon */
export function momentOf(value: string, timeZone: string): Date | null {
  const local = value.length === 10 ? `${value}T12:00` : value.replace(" ", "T").slice(0, 16);
  if (!isRealDay(local.slice(0, 10)) || !isLocalDateTime(local)) return null;
  return zonedToUtc(local, timeZone);
}

export const dayOf = (instant: Date, timeZone: string): string =>
  utcToLocal(instant, timeZone).slice(0, 10);

/** a month later than the 31st of January is the end of February, not the start of March */
export function addMonthsToDay(day: string, months: number): string {
  const [year = 0, month = 1, date = 1] = day.split("-").map(Number);
  const first = new Date(Date.UTC(year, month - 1 + months, 1));
  const last = new Date(Date.UTC(first.getUTCFullYear(), first.getUTCMonth() + 1, 0)).getUTCDate();
  first.setUTCDate(Math.min(date, last));
  return first.toISOString().slice(0, 10);
}

export function addMonths(instant: Date, months: number, timeZone: string): Date {
  const local = utcToLocal(instant, timeZone);
  return zonedToUtc(`${addMonthsToDay(local.slice(0, 10), months)}${local.slice(10)}`, timeZone);
}

export const monthKey = (instant: Date, timeZone: string): string =>
  utcToLocal(instant, timeZone).slice(0, 7);

export const startOfDay = (day: string, timeZone: string): Date =>
  zonedToUtc(`${day}T00:00`, timeZone);

/** the first moment of the month `back` months before the one of `now` */
export function startOfMonth(now: Date, timeZone: string, back = 0): Date {
  const first = `${dayOf(now, timeZone).slice(0, 7)}-01`;
  return startOfDay(addMonthsToDay(first, -back), timeZone);
}

/** the first moment after the day */
export const endOfDay = (day: string, timeZone: string): Date =>
  startOfDay(addDays(day, 1), timeZone);

/** whole days from one calendar day to another */
export const daysBetween = (from: string, to: string): number =>
  Math.round((Date.parse(to) - Date.parse(from)) / DAY_MS);
