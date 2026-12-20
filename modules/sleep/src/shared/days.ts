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

const daysBetween = (from: string, to: string): number =>
  Math.round((timeOf(to) - timeOf(from)) / MS);

/** 0 is Monday */
export const weekdayOf = (day: string): number => (new Date(timeOf(day)).getUTCDay() + 6) % 7;

/** `to` is the day after the last one */
export interface Range {
  from: string;
  to: string;
}

/** the `days` days that end with `last` */
export const lastDays = (last: string, days: number): Range => ({
  from: shiftDay(last, 1 - days),
  to: shiftDay(last, 1),
});

export const daysOf = ({ from, to }: Range): string[] =>
  Array.from({ length: daysBetween(from, to) }, (_, index) => shiftDay(from, index));
