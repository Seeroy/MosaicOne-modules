// the frontend may import only types from the root of the SDK, so the few day helpers it shares live here

const at = (day: string): Date => new Date(`${day}T00:00:00Z`);
const iso = (date: Date): string => date.toISOString().slice(0, 10);

export function shiftDay(day: string, days: number): string {
  const date = at(day);
  date.setUTCDate(date.getUTCDate() + days);
  return iso(date);
}

export const isDay = (value: string): boolean =>
  /^\d{4}-\d{2}-\d{2}$/.test(value) &&
  !Number.isNaN(at(value).getTime()) &&
  iso(at(value)) === value;

export const isTime = (value: string): boolean => /^([01]\d|2[0-3]):[0-5]\d$/.test(value);

/** `YYYY-MM` of a day */
export const monthOf = (day: string): string => day.slice(0, 7);

export function shiftMonth(month: string, months: number): string {
  const date = at(`${month}-01`);
  date.setUTCMonth(date.getUTCMonth() + months);
  return iso(date).slice(0, 7);
}

const daysIn = (month: string): number =>
  at(`${shiftMonth(month, 1)}-01`).getTime() / 86_400_000 -
  at(`${month}-01`).getTime() / 86_400_000;

export const firstDay = (month: string): string => `${month}-01`;

export const lastDay = (month: string): string =>
  `${month}-${String(daysIn(month)).padStart(2, "0")}`;

/** every day of a month, in order */
export const daysOfMonth = (month: string): string[] =>
  Array.from({ length: daysIn(month) }, (_, index) => shiftDay(firstDay(month), index));
