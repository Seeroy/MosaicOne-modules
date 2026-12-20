import { shiftDay } from "./days.ts";

// a night is read from noon to noon, so 23:30 comes before 01:00 and both before the morning

export const TIME = /^([01]\d|2[0-3]):[0-5]\d$/;
const DAY_MINUTES = 1440;
const NOON = 720;

const wrap = (minutes: number): number => ((minutes % DAY_MINUTES) + DAY_MINUTES) % DAY_MINUTES;

export const minutesOf = (time: string): number =>
  Number(time.slice(0, 2)) * 60 + Number(time.slice(3, 5));

const two = (value: number): string => String(value).padStart(2, "0");

export function timeOf(minutes: number): string {
  const whole = wrap(Math.round(minutes));
  return `${two(Math.floor(whole / 60))}:${two(whole % 60)}`;
}

/** minutes since the noon that began the night */
export const sinceNoon = (time: string): number => wrap(minutesOf(time) - NOON);

export const fromNoon = (offset: number): string => timeOf(offset + NOON);

/** minutes in bed from going to bed until getting up */
export const spanOf = (bed: string, wake: string): number => wrap(minutesOf(wake) - minutesOf(bed));

/** the day the owner went to bed: the one before the morning unless it was already past midnight */
export const bedDay = (date: string, bed: string, wake: string): string =>
  minutesOf(bed) > minutesOf(wake) ? shiftDay(date, -1) : date;

/** `7:05` or `7.05` as `07:05`, null for anything that is not a time of day */
export function clockOf(text: string): string | null {
  const match = /^(\d{1,2})[:.](\d{2})$/.exec(text.trim());
  if (!match) return null;
  const time = `${(match[1] ?? "").padStart(2, "0")}:${match[2] ?? ""}`;
  return TIME.test(time) ? time : null;
}
