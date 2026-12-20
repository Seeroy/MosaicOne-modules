import { useLocale, useT } from "@mosaic/sdk/frontend";
import { Gauge } from "@phosphor-icons/react";
import { ColumnChart } from "../chart/ColumnChart.tsx";
import { dayShort } from "../common/dates.ts";
import { FiguresTable } from "../common/FiguresTable.tsx";
import { SectionCard } from "../common/SectionCard.tsx";
import type { Trends } from "../../shared/contract.ts";
import { chartColumns } from "./columns.ts";

export function ScoreCard({ data }: { data: Trends }) {
  const t = useT();
  const locale = useLocale();
  const columns = chartColumns(data, locale, t, (column) => ({
    segments: [{ key: "score", value: column.score ?? 0, fill: "bg-chart" }],
    said: `${t("score.title")} ${column.score ?? "-"}`,
  }));
  return (
    <SectionCard icon={Gauge} title={t("trends.score")}>
      <ColumnChart label={t("trends.score")} columns={columns} ceiling={100} format={String} />
      <FiguresTable
        head={[t("table.period"), t("score.title")]}
        rows={data.columns.map((column) => [
          dayShort(column.from, locale),
          String(column.score ?? "-"),
        ])}
      />
    </SectionCard>
  );
}
