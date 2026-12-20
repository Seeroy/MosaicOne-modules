import { useLocale, useT } from "@mosaic/sdk/frontend";
import { Fire } from "@phosphor-icons/react";
import type { Report, ReportDay } from "../../shared/contract.ts";
import { dayShort, kcalText, numberText } from "../../shared/format.ts";
import { roundCeiling } from "../chart/ceiling.ts";
import { ColumnChart } from "../chart/ColumnChart.tsx";
import { FiguresTable } from "../common/FiguresTable.tsx";
import { SectionCard } from "../common/SectionCard.tsx";
import { dayColumns } from "./columns.ts";

export function EnergyCard({ report }: { report: Report }) {
  const t = useT();
  const locale = useLocale();
  const goal = report.goals.kcal;
  const said = (day: ReportDay): string =>
    [
      kcalText(day.kcal, t),
      day.target === null ? "" : t("progress.goalOfDay", { n: day.target }),
      day.verdict === null ? "" : t(`verdict.${day.verdict}`),
    ]
      .filter(Boolean)
      .join(", ");
  const columns = dayColumns(report, locale, t, (day) => ({
    value: day.kcal,
    said: said(day),
    logged: day.meals > 0,
  }));
  const largest = Math.max(goal ?? 0, ...report.days.map((day) => day.kcal));
  const figure = (day: ReportDay, value: number) =>
    day.meals > 0 ? numberText(value, locale) : "-";
  return (
    <SectionCard
      icon={Fire}
      title={t("chart.energy")}
      meta={goal === null ? undefined : t("progress.line", { value: kcalText(goal, t) })}
    >
      <ColumnChart
        label={t("chart.energy")}
        columns={columns}
        ceiling={roundCeiling(largest)}
        format={(value) => numberText(value, locale)}
        target={goal ?? undefined}
      />
      <FiguresTable
        head={[
          t("table.day"),
          t("unit.kcal"),
          t("table.goal"),
          t("macro.protein"),
          t("macro.fat"),
          t("macro.carbs"),
          t("water.title"),
        ]}
        rows={report.days
          .toReversed()
          .map((day) => [
            dayShort(day.date, locale),
            figure(day, day.kcal),
            day.target === null ? "-" : numberText(day.target, locale),
            figure(day, day.protein),
            figure(day, day.fat),
            figure(day, day.carbs),
            numberText(day.water, locale),
          ])}
      />
    </SectionCard>
  );
}
