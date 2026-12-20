import { useLocale, useT } from "@mosaic/sdk/frontend";
import { Metric } from "@mosaic/ui/components/metric";
import { Card } from "@mosaic/ui/components/ui/card";
import { Bed, Gauge, MoonStars, SunHorizon } from "@phosphor-icons/react";
import type { Trends } from "../../shared/contract.ts";
import { formatChange, formatMinutes } from "../../shared/duration.ts";

/** The averages of the period, each against the same length of time before */
export function AverageStrip({ data }: { data: Trends }) {
  const t = useT();
  const locale = useLocale();
  const { averages, before } = data;
  if (!averages) return null;
  const score = before ? averages.score - before.score : null;
  return (
    <Card className="p-5">
      <dl className="grid gap-5 sm:grid-cols-2 lg:grid-cols-4">
        <Metric
          label={t("trends.averageSleep")}
          value={formatMinutes(averages.asleep, locale)}
          color="notes"
          icon={Bed}
          note={
            before
              ? t("trends.against", {
                  change: formatChange(averages.asleep - before.asleep, locale),
                })
              : t("trends.noBefore")
          }
          className="lg:border-l-0 lg:pl-0"
        />
        <Metric
          label={t("trends.averageScore")}
          value={String(averages.score)}
          color="notes"
          icon={Gauge}
          note={
            score === null
              ? t("trends.noBefore")
              : t("trends.against", { change: `${score > 0 ? "+" : ""}${score}` })
          }
        />
        <Metric
          label={t("trends.usualBed")}
          value={averages.bedTime ?? "-"}
          color="notes"
          icon={MoonStars}
          note={
            averages.bedSpread === null
              ? undefined
              : t("trends.spread", { time: formatMinutes(averages.bedSpread, locale) })
          }
        />
        <Metric
          label={t("trends.usualWake")}
          value={averages.wakeTime ?? "-"}
          color="notes"
          icon={SunHorizon}
          note={
            averages.heartRate === null ? undefined : t("last.heart", { n: averages.heartRate })
          }
        />
      </dl>
    </Card>
  );
}
