import { useLocale, useT } from "@mosaic/sdk/frontend";
import { useMemo } from "react";
import { daysBetween } from "../dates.ts";
import { showMoney } from "../money.ts";

/** money, dates and "in three days" in the language of the owner */
export function useFormat() {
  const locale = useLocale();
  const t = useT();
  return useMemo(() => {
    const long = new Intl.DateTimeFormat(locale, {
      day: "numeric",
      month: "long",
      timeZone: "UTC",
    });
    const longYear = new Intl.DateTimeFormat(locale, {
      day: "numeric",
      month: "long",
      year: "numeric",
      timeZone: "UTC",
    });
    const short = new Intl.DateTimeFormat(locale, {
      day: "numeric",
      month: "short",
      timeZone: "UTC",
    });
    const month = new Intl.DateTimeFormat(locale, { month: "short", timeZone: "UTC" });
    const monthYear = new Intl.DateTimeFormat(locale, {
      month: "long",
      year: "numeric",
      timeZone: "UTC",
    });
    const at = (day: string) => new Date(`${day}T00:00:00Z`);
    return {
      money: (amount: number, currency: string) => showMoney(amount, currency, locale),
      date: (day: string, today?: string) =>
        (today && day.slice(0, 4) === today.slice(0, 4) ? long : longYear).format(at(day)),
      short: (day: string) => short.format(at(day)),
      month: (day: string) => month.format(at(day)),
      monthYear: (day: string) => monthYear.format(at(day)),
      /** "today", "tomorrow", "in 5 days", "3 days ago" */
      when: (day: string, today: string) => {
        const left = daysBetween(today, day);
        if (left === 0) return t("when.today");
        if (left === 1) return t("when.tomorrow");
        if (left === -1) return t("when.yesterday");
        return t(left > 0 ? "when.in" : "when.ago", { n: Math.abs(left) });
      },
    };
  }, [locale, t]);
}
