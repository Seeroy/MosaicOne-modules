import { useLocale, useT } from "@mosaic/sdk/frontend";
import { useState } from "react";
import type { StatsData } from "../../shared/screens-contract.ts";
import { Columns } from "../charts/Columns.tsx";
import { Legend } from "../charts/Legend.tsx";
import { useSpendParts } from "../charts/use-spend-parts.ts";
import { money, monthName, number, wholeMoney } from "../common/format.ts";
import { Section } from "../common/Section.tsx";

export function MonthsCard({
  months,
  currency,
}: {
  months: StatsData["months"];
  currency: string;
}) {
  const t = useT();
  const locale = useLocale();
  const partsOf = useSpendParts();
  const [picked, setPicked] = useState<string>();
  const month = months.find((item) => item.key === picked) ?? months.at(-1);
  const sum = (value: number) => money(value, currency, locale);
  const average = months.reduce((total, item) => total + item.total, 0) / (months.length || 1);
  return (
    <Section title={t("stats.months")} className="lg:col-span-2">
      {!month ? (
        <p className="text-muted-foreground text-sm">{t("stats.nothing")}</p>
      ) : (
        <>
          <Columns
            label={t("stats.months")}
            average={months.length > 1 ? average : undefined}
            selected={month.key}
            onSelect={setPicked}
            columns={months.map((item) => ({
              key: item.key,
              tick: monthName(item.key, locale, "short"),
              said: `${monthName(item.key, locale)}: ${sum(item.total)}`,
              total: item.total,
              segments: partsOf(item.spend),
            }))}
          />
          <div aria-live="polite" className="flex flex-col gap-2">
            <p className="flex flex-wrap items-baseline gap-x-3 text-sm">
              <span className="font-medium first-letter:uppercase">
                {monthName(month.key, locale)}
              </span>
              <span className="font-mono tabular-nums">{sum(month.total)}</span>
              <span className="text-meta text-xs">
                {t("units.km", { n: number(month.distanceKm, locale) })}
              </span>
            </p>
            <Legend parts={partsOf(month.spend)} format={sum} />
          </div>
          {months.length > 1 && (
            <p className="text-meta text-xs">
              {t("stats.average", { sum: wholeMoney(average, currency, locale) })}
            </p>
          )}
        </>
      )}
    </Section>
  );
}
