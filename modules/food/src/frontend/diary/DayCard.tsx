import { useLocale, useNavigate, useT } from "@mosaic/sdk/frontend";
import { Button } from "@mosaic/ui/components/ui/button";
import { Card } from "@mosaic/ui/components/ui/card";
import { Barbell, Target } from "@phosphor-icons/react";
import { MACROS } from "../../domain/nutrition.ts";
import type { DayView } from "../../shared/contract.ts";
import { numberText } from "../../shared/format.ts";
import { BudgetBar } from "./BudgetBar.tsx";
import { MacroMeter } from "./MacroMeter.tsx";
import { WaterRow } from "./WaterRow.tsx";

/** What is left of the day: one large number, the bar of meals, macros and water */
export function DayCard({ day }: { day: DayView }) {
  const t = useT();
  const locale = useLocale();
  const navigate = useNavigate();
  const { totals, target } = day;
  const left = target.kcal === null ? null : Math.round(target.kcal - totals.kcal);
  const over = left !== null && left < 0;
  return (
    <Card className="gap-4 p-5">
      <div className="flex flex-wrap items-end gap-x-4 gap-y-2">
        <p className="flex items-baseline gap-2">
          <span
            className={`font-mono text-[40px] leading-none font-medium tracking-tight whitespace-nowrap tabular-nums ${over ? "text-warn" : ""}`}
          >
            {numberText(left === null ? totals.kcal : Math.abs(left), locale)}
          </span>
          <span className="text-muted-foreground text-sm">
            {t(left === null ? "day.eaten" : over ? "day.over" : "day.left")}
          </span>
        </p>
        {target.kcal !== null && (
          <p className="text-meta ml-auto font-mono text-xs tabular-nums">
            {t("day.ofGoal", {
              eaten: numberText(totals.kcal, locale),
              goal: numberText(target.kcal, locale),
            })}
          </p>
        )}
      </div>
      <BudgetBar meals={day.meals} goal={target.kcal} />
      {target.bonus > 0 && (
        <p className="flex items-center gap-1.5 text-[13px]">
          <Barbell weight="duotone" className="text-success size-4" aria-hidden="true" />
          {t("day.bonus", { n: target.bonus })}
        </p>
      )}
      <div className="grid grid-cols-3 gap-4">
        {MACROS.map((macro) => (
          <MacroMeter
            key={macro}
            name={t(`macro.${macro}`)}
            eaten={totals[macro]}
            goal={target[macro]}
          />
        ))}
      </div>
      {totals.partial && <p className="text-meta text-xs">{t("day.partial")}</p>}
      <WaterRow date={day.date} water={day.water} goal={target.water} />
      {target.kcal === null && (
        <Button
          variant="outline"
          className="self-start"
          onClick={() => navigate("/m/food/progress")}
        >
          <Target weight="duotone" aria-hidden="true" />
          {t("day.setGoal")}
        </Button>
      )}
    </Card>
  );
}
