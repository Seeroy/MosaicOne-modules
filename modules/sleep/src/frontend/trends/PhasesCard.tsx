import { useLocale, useT } from "@mosaic/sdk/frontend";
import { StackSimple } from "@phosphor-icons/react";
import { minutesCeiling } from "../chart/ceiling.ts";
import { ColumnChart } from "../chart/ColumnChart.tsx";
import { dayShort } from "../common/dates.ts";
import { FiguresTable } from "../common/FiguresTable.tsx";
import { Legend } from "../common/Legend.tsx";
import { PHASE_FILL } from "../common/level-look.ts";
import { SectionCard } from "../common/SectionCard.tsx";
import type { ColumnView, Trends } from "../../shared/contract.ts";
import { formatMinutes } from "../../shared/duration.ts";
import { chartColumns } from "./columns.ts";

const PHASES = ["deep", "rem", "light"] as const;

const totalOf = (column: ColumnView): number =>
  PHASES.reduce((sum, phase) => sum + (column[phase] ?? 0), 0);

export function PhasesCard({ data }: { data: Trends }) {
  const t = useT();
  const locale = useLocale();
  const time = (minutes: number | null) =>
    minutes === null ? "-" : formatMinutes(minutes, locale);
  const columns = chartColumns(data, locale, t, (column) => ({
    segments: PHASES.map((phase) => ({
      key: phase,
      value: column[phase] ?? 0,
      fill: PHASE_FILL[phase],
    })),
    said:
      totalOf(column) === 0
        ? t("trends.noPhases")
        : PHASES.map((phase) => `${t(`phase.${phase}`)} ${time(column[phase])}`).join(", "),
  }));
  return (
    <SectionCard icon={StackSimple} title={t("trends.phases")}>
      <ColumnChart
        label={t("trends.phases")}
        columns={columns}
        ceiling={minutesCeiling(Math.max(0, ...data.columns.map(totalOf)))}
        format={(value) => formatMinutes(value, locale)}
      />
      <Legend
        items={PHASES.map((phase) => ({ name: t(`phase.${phase}`), fill: PHASE_FILL[phase] }))}
      />
      <FiguresTable
        head={[t("table.period"), ...PHASES.map((phase) => t(`phase.${phase}`))]}
        rows={data.columns.map((column) => [
          dayShort(column.from, locale),
          ...PHASES.map((phase) => time(column[phase])),
        ])}
      />
    </SectionCard>
  );
}
