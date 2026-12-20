import { useLocale, useT } from "@mosaic/sdk/frontend";
import { ChartReadout } from "@mosaic/ui/components/chart-readout";
import { cn } from "@mosaic/ui/lib/utils";
import { useState } from "react";
import type { DaySpent } from "../../shared/contract.ts";
import type { Currency } from "../../shared/currencies.ts";
import { money, shortDay } from "../common/format.ts";

const MARKS = [1, 8, 15, 22, 29];

const heightOf = (amount: number, top: number): string =>
  amount <= 0 ? "0%" : `${Math.max(3, (amount / top) * 100)}%`;

/** Spending of each day; one series, so the title names it and the line above reads the picked day */
export function DayBars({
  days,
  currency,
  today,
}: {
  days: readonly DaySpent[];
  currency: Currency;
  today: string;
}) {
  const t = useT();
  const locale = useLocale();
  const [picked, setPicked] = useState<string | null>(null);
  const top = Math.max(0, ...days.map((day) => day.amount));
  if (top === 0)
    return <p className="text-muted-foreground text-[13px]">{t("chart.noSpending")}</p>;
  const largest = days.find((day) => day.amount === top);
  const shown = days.find((day) => day.date === picked) ?? largest;
  const said = (day: DaySpent) =>
    `${shortDay(day.date, locale)}: ${money(day.amount, currency, locale)}`;

  return (
    <figure className="flex flex-col gap-2">
      <figcaption className="flex justify-between gap-2 text-xs">
        <span className="text-muted-foreground">
          {picked === null ? t("chart.largestDay") : t("chart.byDay")}
        </span>
        {shown && <span className="font-mono tabular-nums">{said(shown)}</span>}
      </figcaption>
      <ChartReadout
        label={t("chart.dayKeys")}
        marks={days.map((day) => ({ key: day.date, said: said(day) }))}
        listed={false}
        onActive={setPicked}
      >
        {(active) => (
          <div aria-hidden="true" className="border-border flex h-28 items-stretch border-b">
            {days.map((day) => (
              <div
                key={day.date}
                data-mark={day.date}
                className={cn(
                  "flex flex-1 items-end px-px",
                  active === day.date && "bg-accent-soft",
                )}
              >
                <div
                  data-anchor=""
                  style={{ height: heightOf(day.amount, top) }}
                  className={cn(
                    "bg-chart w-full rounded-t-[3px]",
                    active !== null && active !== day.date && "opacity-60",
                  )}
                />
              </div>
            ))}
          </div>
        )}
      </ChartReadout>
      <div aria-hidden="true" className="text-meta flex font-mono text-[10px]">
        {days.map((day, index) => (
          <span
            key={day.date}
            className={cn("flex-1 text-center", day.date === today && "text-foreground font-bold")}
          >
            {MARKS.includes(index + 1) || day.date === today ? index + 1 : ""}
          </span>
        ))}
      </div>
      <table className="sr-only">
        <caption>{t("chart.byDay")}</caption>
        <tbody>
          {days
            .filter((day) => day.amount > 0)
            .map((day) => (
              <tr key={day.date}>
                <th scope="row">{shortDay(day.date, locale)}</th>
                <td>{money(day.amount, currency, locale)}</td>
              </tr>
            ))}
        </tbody>
      </table>
    </figure>
  );
}
