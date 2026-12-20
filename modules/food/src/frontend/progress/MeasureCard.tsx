import { useLocale, useT } from "@mosaic/sdk/frontend";
import type { Icon } from "@phosphor-icons/react";
import type { Report, ReportDay } from "../../shared/contract.ts";
import { numberText } from "../../shared/format.ts";
import { roundCeiling } from "../chart/ceiling.ts";
import { ColumnChart } from "../chart/ColumnChart.tsx";
import { SectionCard } from "../common/SectionCard.tsx";
import { dayColumns } from "./columns.ts";

export type Measure = "protein" | "fat" | "carbs" | "water";

/** One small chart of one measure, on its own scale with its own goal */
export function MeasureCard({
  report,
  measure,
  icon,
}: {
  report: Report;
  measure: Measure;
  icon: Icon;
}) {
  const t = useT();
  const locale = useLocale();
  const goal = report.goals[measure];
  const title = t(measure === "water" ? "water.title" : `macro.${measure}`);
  const written = (value: number) =>
    t(measure === "water" ? "unit.mlOf" : "unit.gramsOf", { n: Math.round(value) });
  const columns = dayColumns(report, locale, t, (day: ReportDay) => ({
    value: day[measure],
    said: written(day[measure]),
    logged: measure === "water" ? day.water > 0 : day.meals > 0,
  }));
  const largest = Math.max(goal ?? 0, ...report.days.map((day) => day[measure]));
  return (
    <SectionCard
      icon={icon}
      title={title}
      meta={goal === null ? undefined : t("progress.line", { value: written(goal) })}
    >
      <ColumnChart
        label={title}
        columns={columns}
        ceiling={roundCeiling(largest)}
        format={(value) => numberText(value, locale)}
        target={goal ?? undefined}
      />
    </SectionCard>
  );
}
