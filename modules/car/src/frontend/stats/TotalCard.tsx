import { useLocale, useT } from "@mosaic/sdk/frontend";
import { RollingNumber } from "@mosaic/ui/components/rolling-number";
import { Card } from "@mosaic/ui/components/ui/card";
import type { StatsData } from "../../shared/screens-contract.ts";
import { money, number, wholeMoney } from "../common/format.ts";
import { Figure } from "./Figure.tsx";

export function TotalCard({ data, currency }: { data: StatsData; currency: string }) {
  const t = useT();
  const locale = useLocale();
  const { distanceKm, costPerKm, consumption } = data;
  return (
    <Card className="min-w-0 gap-4 p-4 sm:p-5 lg:col-span-2">
      <p className="flex flex-col">
        <span className="text-muted-foreground text-[13px]">{t("stats.spent")}</span>
        <span className="text-4xl font-semibold tracking-tight tabular-nums">
          <RollingNumber
            value={data.total}
            format={(value) => wholeMoney(value, currency, locale)}
          />
        </span>
        <span className="text-meta text-xs">{t("stats.count", { n: data.count })}</span>
      </p>
      <dl className="divide-border grid grid-cols-3 divide-x">
        <Figure
          value={distanceKm === null ? "-" : number(distanceKm, locale)}
          label={t("stats.driven")}
        />
        <Figure
          value={costPerKm === null ? "-" : money(costPerKm, currency, locale)}
          label={t("stats.perKmShort")}
        />
        <Figure
          value={consumption.period === null ? "-" : number(consumption.period, locale, 1)}
          label={t("stats.per100")}
        />
      </dl>
    </Card>
  );
}
