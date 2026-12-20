import { useT } from "@mosaic/sdk/frontend";
import { TrendUp } from "@phosphor-icons/react";
import type { Trends } from "../../shared/contract.ts";
import { SectionCard } from "../common/SectionCard.tsx";
import { useSeries } from "../common/series.ts";
import { TrendRow } from "./TrendRow.tsx";

/** Each category on its own small scale, so a quiet one is not flattened by a loud one */
export function MoversCard({ trends }: { trends: Trends }) {
  const t = useT();
  const series = useSeries(trends.categories);
  return (
    <SectionCard icon={TrendUp} title={t("trends.categories")}>
      <p className="text-muted-foreground text-xs">{t("trends.categoriesHint")}</p>
      <ul className="divide-border flex flex-col divide-y">
        {trends.rows.map((row) => (
          <TrendRow key={row.key} row={row} series={series(row.key)} weeks={trends.weeks} />
        ))}
      </ul>
    </SectionCard>
  );
}
