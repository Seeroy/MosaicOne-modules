import type { Totals } from "./contract.ts";

type Words = (key: string, params?: Readonly<Record<string, string | number>>) => string;

export const numberText = (value: number, locale: string): string =>
  new Intl.NumberFormat(locale, { maximumFractionDigits: 1 }).format(value);

export const kcalText = (kcal: number, t: Words): string =>
  t("unit.kcalOf", { n: Math.round(kcal) });

export const gramsText = (grams: number, t: Words): string =>
  t("unit.gramsOf", { n: Math.round(grams * 10) / 10 });

/** protein, fat and carbs in one short line */
export const macroText = (totals: Pick<Totals, "protein" | "fat" | "carbs">, t: Words): string =>
  t("unit.macros", {
    protein: Math.round(totals.protein),
    fat: Math.round(totals.fat),
    carbs: Math.round(totals.carbs),
  });

const read = (day: string, locale: string, options: Intl.DateTimeFormatOptions): string =>
  new Intl.DateTimeFormat(locale, { timeZone: "UTC", ...options })
    .format(new Date(`${day}T00:00:00Z`))
    // the short month of Russian ends in a full stop that reads as noise in a label
    .replace(/\.$/, "");

export const dayName = (day: string, locale: string): string =>
  read(day, locale, { day: "numeric", month: "long" });

export const dayShort = (day: string, locale: string): string =>
  read(day, locale, { day: "numeric", month: "short" });

export const dayLong = (day: string, locale: string): string =>
  read(day, locale, { weekday: "long", day: "numeric", month: "long" });

export const weekdayShort = (day: string, locale: string): string =>
  read(day, locale, { weekday: "short" });
