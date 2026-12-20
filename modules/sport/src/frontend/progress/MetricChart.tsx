import { useLocale, useT } from "@mosaic/sdk/frontend";
import { Segmented } from "@mosaic/ui/components/segmented";
import { UiSchema } from "@mosaic/ui/components/ui-schema/render";
import { ChartLineUp } from "@phosphor-icons/react";
import { useState } from "react";
import type { ExerciseDetail } from "../../shared/contract.ts";
import type { Metric } from "../../shared/kinds.ts";
import { dayText } from "../common/dates.ts";
import { SectionCard } from "../common/SectionCard.tsx";
import { METRIC_ICON } from "./metric-look.ts";

/** more points than this no longer read as sessions */
const SHOWN = 24;

export function MetricChart({ series }: { series: ExerciseDetail["series"] }) {
  const t = useT();
  const locale = useLocale();
  const told = series.filter((item) => item.points.length > 0);
  const [picked, setPicked] = useState<Metric>();
  const current = told.find((item) => item.metric === picked) ?? told[0];
  if (!current) return null;
  const points = current.points.slice(-SHOWN);
  const unit = t(`unit.${current.metric}`);
  // a unit written beside the last point would be cut off by the edge of the chart
  const label = [t(`metric.${current.metric}`), unit].filter(Boolean).join(", ");
  return (
    <SectionCard icon={ChartLineUp} title={t("progress.chart")}>
      {told.length > 1 && (
        <Segmented
          label={t("progress.metric")}
          value={current.metric}
          onChange={setPicked}
          options={told.map(({ metric }) => ({
            value: metric,
            label: t(`metric.${metric}`),
            icon: METRIC_ICON[metric],
          }))}
        />
      )}
      {points.length < 2 && (
        <p className="text-muted-foreground text-[13px]">{t("progress.little")}</p>
      )}
      <UiSchema
        key={current.metric}
        options={{ locale }}
        schema={{
          type: "chart",
          kind: points.length < 2 ? "bar" : "line",
          label,
          values: points.map((point) => point.value),
          labels: points.map((point) => dayText(point.date, locale)),
        }}
      />
    </SectionCard>
  );
}
