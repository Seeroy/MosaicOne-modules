import { useLocale, useT } from "@mosaic/sdk/frontend";
import { Metric } from "@mosaic/ui/components/metric";
import { Card } from "@mosaic/ui/components/ui/card";
import { Drop, Egg, Fire, Target } from "@phosphor-icons/react";
import type { Averages } from "../../shared/contract.ts";
import { macroText, numberText } from "../../shared/format.ts";

/** Averages over the days something was written, and how those days met the goal */
export function AverageStrip({ averages }: { averages: Averages }) {
  const t = useT();
  const locale = useLocale();
  const judged = averages.under + averages.within + averages.over;
  return (
    <Card className="p-5">
      <dl className="grid gap-5 sm:grid-cols-2 lg:grid-cols-4">
        <Metric
          label={t("progress.averageEnergy")}
          value={numberText(averages.kcal, locale)}
          color="calendar"
          icon={Fire}
          note={t("progress.overDays", { n: averages.days })}
          className="lg:border-l-0 lg:pl-0"
        />
        <Metric
          label={t("progress.within")}
          value={judged === 0 ? "-" : t("unit.of", { done: averages.within, goal: judged })}
          color="calendar"
          icon={Target}
          note={
            judged === 0
              ? t("progress.noGoal")
              : t("progress.misses", { under: averages.under, over: averages.over })
          }
        />
        <Metric
          label={t("progress.averageProtein")}
          value={t("unit.gramsOf", { n: Math.round(averages.protein) })}
          color="calendar"
          icon={Egg}
          note={macroText(averages, t)}
        />
        <Metric
          label={t("progress.averageWater")}
          value={t("unit.mlOf", { n: Math.round(averages.water) })}
          color="calendar"
          icon={Drop}
        />
      </dl>
    </Card>
  );
}
