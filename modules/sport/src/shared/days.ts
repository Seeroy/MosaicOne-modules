// the frontend may import only types from the root of the SDK, so the few day helpers it shares live here

const DAY_MS = 86_400_000;

const at = (day: string): Date => new Date(`${day}T00:00:00Z`);

export function shiftDay(day: string, days: number): string {
  return new Date(at(day).getTime() + days * DAY_MS).toISOString().slice(0, 10);
}

export const daysBetween = (from: string, to: string): number =>
  Math.round((at(to).getTime() - at(from).getTime()) / DAY_MS);

/** 1 is Monday, 7 is Sunday */
export const weekdayOf = (day: string): number => at(day).getUTCDay() || 7;

export const weekStart = (day: string): string => shiftDay(day, 1 - weekdayOf(day));

export const isDay = (value: string): boolean =>
  /^\d{4}-\d{2}-\d{2}$/.test(value) &&
  !Number.isNaN(at(value).getTime()) &&
  at(value).toISOString().slice(0, 10) === value;

export const isTime = (value: string): boolean => /^([01]\d|2[0-3]):[0-5]\d$/.test(value);

/** the days from today back, today first */
export const daysBack = (today: string, back: number): string[] =>
  Array.from({ length: back + 1 }, (_, index) => shiftDay(today, -index));

/** a day of the owner written in their language; the zone is fixed so the day never slides */
export const dayText = (
  day: string,
  locale: string,
  options: Intl.DateTimeFormatOptions = { day: "numeric", month: "short" },
): string => new Intl.DateTimeFormat(locale, { timeZone: "UTC", ...options }).format(at(day));

export const minutesOf = (time: string): number =>
  Number(time.slice(0, 2)) * 60 + Number(time.slice(3, 5));

export const timeOf = (minutes: number): string =>
  `${String(Math.floor(minutes / 60)).padStart(2, "0")}:${String(minutes % 60).padStart(2, "0")}`;
