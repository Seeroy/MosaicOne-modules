import { dayOf } from "../../shared/days.ts";
import { kmText, moneyText, numberText, wordsOf } from "../words.ts";
import type { ReportData } from "./data.ts";

/** the words and figures of one report */
export function formatOf({ car, who }: ReportData) {
  const t = wordsOf(who.locale);
  const tag = who.locale === "en" ? "en-GB" : "ru-RU";
  const date = (day: string) =>
    new Intl.DateTimeFormat(tag, { dateStyle: "medium", timeZone: "UTC" }).format(
      new Date(`${day}T00:00:00Z`),
    );
  return {
    t,
    date,
    day: (instant: Date) => date(dayOf(instant, who.timeZone)),
    month: (key: string) =>
      new Intl.DateTimeFormat(tag, { month: "long", year: "numeric", timeZone: "UTC" }).format(
        new Date(`${key}-01T00:00:00Z`),
      ),
    money: (minor: number | null) =>
      minor === null ? "-" : moneyText(minor, car.currency, who.locale),
    km: (value: number | null) => (value === null ? "-" : kmText(value, who.locale)),
    number: (value: number, digits = 0) => numberText(value, who.locale, digits),
    per100: (value: number | null) =>
      value === null ? "-" : t("units.per100", { n: numberText(value, who.locale, 1) }),
  };
}

export type Format = ReturnType<typeof formatOf>;
