import type { Currency } from "../../shared/currencies.ts";
import { formatMoney, type MoneyLook } from "../../shared/money.ts";

const tagOf = (locale: string): string => (locale === "en" ? "en-GB" : "ru-RU");

export const money = (
  minor: number,
  currency: Currency,
  locale: string,
  look?: MoneyLook,
): string => formatMoney(minor, currency, locale === "en" ? "en-US" : "ru-RU", look);

const dated = (day: string, locale: string, options: Intl.DateTimeFormatOptions): string =>
  new Intl.DateTimeFormat(tagOf(locale), { ...options, timeZone: "UTC" }).format(
    new Date(`${day}T00:00:00Z`),
  );

export const shortDay = (day: string, locale: string): string =>
  dated(day, locale, { day: "numeric", month: "short" });

export const longDay = (day: string, locale: string): string =>
  dated(day, locale, { day: "numeric", month: "long", weekday: "short" });

export const monthTitle = (month: string, locale: string): string => {
  const text = dated(`${month}-01`, locale, { month: "long", year: "numeric" });
  return text.charAt(0).toLocaleUpperCase(locale) + text.slice(1).replace(/\s*г\.$/, "");
};

export const shortMonth = (month: string, locale: string): string =>
  dated(`${month}-01`, locale, { month: "short" }).replace(/\.$/, "");
