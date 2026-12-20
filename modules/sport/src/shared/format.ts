import { expandSets, groupSets } from "../domain/sets.ts";
import type { SetData, SetInput } from "./input.ts";
import type { RecordType } from "./kinds.ts";

/** numbers of the journal as text; a line it writes is read back by the parser */

const UNITS = {
  ru: { kg: "кг", km: "км", m: "м", min: "мин", sec: "сек", hour: "ч", reps: "раз", in: "за" },
  en: { kg: "kg", km: "km", m: "m", min: "min", sec: "sec", hour: "h", reps: "reps", in: "in" },
} as const;

export const unitsOf = (locale: string) => (locale === "en" ? UNITS.en : UNITS.ru);

export const formatNumber = (value: number, locale: string, digits = 1): string =>
  new Intl.NumberFormat(locale, { maximumFractionDigits: digits, useGrouping: false }).format(
    value,
  );

export function formatClock(seconds: number): string {
  const hours = Math.floor(seconds / 3600);
  const minutes = Math.floor((seconds % 3600) / 60);
  const rest = String(seconds % 60).padStart(2, "0");
  return hours > 0 ? `${hours}:${String(minutes).padStart(2, "0")}:${rest}` : `${minutes}:${rest}`;
}

export function formatMinutes(minutes: number, locale: string): string {
  const units = unitsOf(locale);
  const hours = Math.floor(minutes / 60);
  const rest = Math.round(minutes % 60);
  if (hours === 0) return `${rest} ${units.min}`;
  return rest === 0 ? `${hours} ${units.hour}` : `${hours} ${units.hour} ${rest} ${units.min}`;
}

export function formatDistance(meters: number, locale: string): string {
  const units = unitsOf(locale);
  return meters >= 1000
    ? `${formatNumber(meters / 1000, locale, 2)} ${units.km}`
    : `${meters} ${units.m}`;
}

export const formatWeight = (kilograms: number, locale: string): string =>
  `${formatNumber(kilograms, locale, 2)} ${unitsOf(locale).kg}`;

/** the figure of a record, as large type shows it */
export function recordValue(
  { type, value }: { type: RecordType; value: number },
  locale: string,
): string {
  switch (type) {
    case "weight":
    case "e1rm":
    case "volume":
      return formatWeight(value, locale);
    case "reps":
      return `${value} ${unitsOf(locale).reps}`;
    case "distance":
      return formatDistance(value, locale);
    case "pace":
      return `${formatClock(value)} /${unitsOf(locale).km}`;
    case "duration":
      return value % 60 === 0 ? formatMinutes(value / 60, locale) : formatClock(value);
    default:
      return type satisfies never;
  }
}

function formatGroup(count: number, set: SetData, locale: string): string {
  const units = unitsOf(locale);
  const times = count > 1 ? `${count}x` : "";
  if (set.distance) {
    const timed = set.seconds ? ` ${units.in} ${formatClock(set.seconds)}` : "";
    return `${times}${formatDistance(set.distance, locale)}${timed}`;
  }
  if (set.reps && set.weight) return `${count}x${set.reps} ${formatWeight(set.weight, locale)}`;
  if (set.reps) return count > 1 ? `${count}x${set.reps}` : `${set.reps} ${units.reps}`;
  if (set.weight) return formatWeight(set.weight, locale);
  const seconds = set.seconds ?? 0;
  if (count > 1) return `${times}${seconds} ${units.sec}`;
  return seconds % 60 === 0 ? `${seconds / 60} ${units.min}` : formatClock(seconds);
}

/** sets as the journal keeps them or as a template counts them, `5x5` either way */
export const formatSets = (sets: readonly SetInput[], locale: string): string =>
  groupSets(expandSets(sets))
    .map(({ count, set }) => formatGroup(count, set, locale))
    .join(", ");

export const exerciseLine = (
  exercise: { name: string; sets: readonly SetInput[] },
  locale: string,
): string => [exercise.name, formatSets(exercise.sets, locale)].filter(Boolean).join(" ");
