import { useLocale, useT } from "@mosaic/sdk/frontend";
import { Timer } from "@phosphor-icons/react";
import { minutesCeiling } from "../chart/ceiling.ts";
import { ColumnChart } from "../chart/ColumnChart.tsx";
import { FiguresTable } from "../common/FiguresTable.tsx";
import { SectionCard } from "../common/SectionCard.tsx";
import type { Trends } from "../../shared/contract.ts";
import { formatMinutes } from "../../shared/duration.ts";
import { dayShort } from "../common/dates.ts";
import { chartColumns } from "./columns.ts";

export function DurationCard({ data }: { data: Trends }) {
  const t = useT();
  const locale = useLocale();
  const time = (minutes: number | null) =>
    minutes === null ? "-" : formatMinutes(minutes, locale);
  const columns = chartColumns(data, locale, t, (column) => ({
    segments: [{ key: "asleep", value: column.asleep ?? 0, fill: "bg-chart" }],
    said: time(column.asleep),
  }));
  const largest = Math.max(data.target, ...data.columns.map((column) => column.asleep ?? 0));
  return (
    <SectionCard
      icon={Timer}
      title={t("trends.duration")}
      meta={t("trends.target", { time: time(data.target) })}
    >
      <ColumnChart
        label={t("trends.duration")}
        columns={columns}
        ceiling={minutesCeiling(largest)}
        format={(value) => formatMinutes(value, locale)}
        target={data.target}
      />
      <FiguresTable
        head={[t("table.period"), t("table.asleep"), t("table.nights")]}
        rows={data.columns.map((column) => [
          dayShort(column.from, locale),
          time(column.asleep),
          String(column.nights),
        ])}
      />
    </SectionCard>
  );
}
