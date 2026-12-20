import { useLocale, useT } from "@mosaic/sdk/frontend";
import { Segmented } from "@mosaic/ui/components/segmented";
import { UiSchema } from "@mosaic/ui/components/ui-schema/render";
import { ChartBar } from "@phosphor-icons/react";
import { useState } from "react";
import type { Progress } from "../../shared/contract.ts";
import { dayText } from "../common/dates.ts";
import { SectionCard } from "../common/SectionCard.tsx";
import { WEEKLY, WEEKLY_METRICS, type WeeklyMetric } from "./weekly-metric.ts";

/** One figure over the latest weeks; the figures differ in scale, so one at a time */
export function WeeklyChart({ weeks }: { weeks: Progress["weeks"] }) {
  const t = useT();
  const locale = useLocale();
  const [metric, setMetric] = useState<WeeklyMetric>("load");
  const { scale } = WEEKLY[metric];
  const values = weeks.map((week) => Math.round(week[metric] * scale * 10) / 10);
  return (
    <SectionCard icon={ChartBar} title={t("progress.weeks")}>
      <Segmented
        label={t("progress.metric")}
        value={metric}
        onChange={setMetric}
        options={WEEKLY_METRICS.map((value) => ({
          value,
          label: t(`weekly.${value}.name`),
          icon: WEEKLY[value].icon,
        }))}
      />
      {values.every((value) => value === 0) ? (
        <p className="text-muted-foreground py-6 text-center text-sm">{t("progress.nothing")}</p>
      ) : (
        <UiSchema
          key={metric}
          options={{ locale }}
          schema={{
            type: "chart",
            kind: "bar",
            label: t(`weekly.${metric}.label`),
            unit: t(`weekly.${metric}.unit`),
            values,
            labels: weeks.map((week) => dayText(week.from, locale)),
          }}
        />
      )}
      {metric === "load" && <p className="text-meta text-xs">{t("progress.loadHint")}</p>}
    </SectionCard>
  );
}
