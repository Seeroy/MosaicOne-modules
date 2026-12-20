import { useLocale, useT } from "@mosaic/sdk/frontend";
import { ChartReadout } from "@mosaic/ui/components/chart-readout";
import { cn } from "@mosaic/ui/lib/utils";
import { ChartBar } from "@phosphor-icons/react";
import { useState } from "react";
import type { MonthTotal } from "../../shared/contract.ts";
import type { Currency } from "../../shared/currencies.ts";
import { money, monthTitle, shortMonth } from "../common/format.ts";
import { SectionCard } from "../common/SectionCard.tsx";
import { TrendLegend } from "./TrendLegend.tsx";

const heightOf = (amount: number, top: number): string =>
  amount <= 0 || top === 0 ? "0%" : `${Math.max(3, (amount / top) * 100)}%`;

/** Six months side by side: spending stands out in the accent, income stays quiet beside it */
export function MonthTrend({
  months,
  currency,
}: {
  months: readonly MonthTotal[];
  currency: Currency;
}) {
  const t = useT();
  const locale = useLocale();
  const [picked, setPicked] = useState<string | null>(null);
  const top = Math.max(0, ...months.flatMap((item) => [item.expense, item.income]));
  const shown = months.find((item) => item.month === picked) ?? months.at(-1);
  const text = (minor: number): string => money(minor, currency, locale);
  const said = (item: MonthTotal): string =>
    `${monthTitle(item.month, locale)}: ${t("trend.pair", {
      expense: text(item.expense),
      income: text(item.income),
    })}`;
  return (
    <SectionCard icon={ChartBar} title={t("trend.title")}>
      {shown && (
        <p className="text-muted-foreground text-xs">
          {monthTitle(shown.month, locale)}:{" "}
          <span className="text-foreground font-mono tabular-nums">
            {t("trend.pair", { expense: text(shown.expense), income: text(shown.income) })}
          </span>
        </p>
      )}
      <ChartReadout
        label={t("trend.title")}
        marks={months.map((item) => ({ key: item.month, said: said(item) }))}
        keys="marks"
        listed={false}
        onActive={setPicked}
        className="flex gap-1"
      >
        {months.map((item) => (
          <button
            key={item.month}
            type="button"
            data-mark={item.month}
            aria-label={said(item)}
            className={cn(
              "focus-visible:ring-ring rounded-small flex flex-1 flex-col gap-1 p-1 outline-none focus-visible:ring-2",
              picked === item.month && "bg-accent-soft",
            )}
          >
            <span className="border-border flex h-28 items-end justify-center gap-0.5 border-b">
              <span
                {...(item.expense >= item.income && { "data-anchor": "" })}
                className="bg-chart w-1/2 max-w-4 rounded-t-[3px]"
                style={{ height: heightOf(item.expense, top) }}
              />
              <span
                {...(item.expense < item.income && { "data-anchor": "" })}
                className="bg-meta/45 w-1/2 max-w-4 rounded-t-[3px]"
                style={{ height: heightOf(item.income, top) }}
              />
            </span>
            <span className="text-meta text-center font-mono text-[11px]">
              {shortMonth(item.month, locale)}
            </span>
          </button>
        ))}
      </ChartReadout>
      <TrendLegend />
    </SectionCard>
  );
}
