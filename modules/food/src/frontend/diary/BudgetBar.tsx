import { useLocale, useT } from "@mosaic/sdk/frontend";
import { ChartReadout } from "@mosaic/ui/components/chart-readout";
import { cn } from "@mosaic/ui/lib/utils";
import type { MealView } from "../../shared/contract.ts";
import { kcalText, numberText } from "../../shared/format.ts";
import { Dot } from "../common/Dot.tsx";
import { DAY_ORDER, MEAL_FILL } from "../common/meal-icons.ts";

/** The budget of a day filled meal by meal; past the goal the scale stretches and the goal stays marked */
export function BudgetBar({ meals, goal }: { meals: readonly MealView[]; goal: number | null }) {
  const t = useT();
  const locale = useLocale();
  const parts = DAY_ORDER.flatMap((kind) => {
    const kcal = meals
      .filter((meal) => meal.kind === kind)
      .reduce((total, meal) => total + meal.totals.kcal, 0);
    return kcal > 0 ? [{ kind, kcal }] : [];
  });
  const eaten = parts.reduce((total, part) => total + part.kcal, 0);
  const scale = Math.max(eaten, goal ?? 0, 1);
  const said = (part: (typeof parts)[number]) =>
    `${t(`meal.${part.kind}`)}: ${kcalText(part.kcal, t)}`;
  return (
    <div className="flex flex-col gap-2">
      <div className="relative">
        {/* the padding gives a finger more than the height of the bar */}
        <ChartReadout
          label={t("chart.energy")}
          marks={parts.map((part) => ({ key: part.kind, said: said(part) }))}
          keys="marks"
          listed={false}
          className="-my-2 py-2"
        >
          <ol className="bg-track flex h-4 gap-0.5 overflow-hidden rounded-full">
            {parts.map((part) => (
              <li
                key={part.kind}
                className="min-w-1 transition-[width] duration-300 motion-reduce:transition-none"
                style={{ width: `${(part.kcal / scale) * 100}%` }}
              >
                <button
                  type="button"
                  data-mark={part.kind}
                  aria-label={said(part)}
                  className={cn(
                    "focus-visible:ring-ring block h-full w-full cursor-default outline-none focus-visible:ring-2 focus-visible:ring-inset",
                    MEAL_FILL[part.kind],
                  )}
                />
              </li>
            ))}
          </ol>
        </ChartReadout>
        {goal !== null && eaten > goal && (
          <span
            aria-hidden="true"
            className="bg-foreground absolute -top-1 -bottom-1 w-0.5 rounded-full"
            style={{ left: `${(goal / scale) * 100}%` }}
          />
        )}
      </div>
      {parts.length > 0 && (
        <ul className="text-muted-foreground flex flex-wrap gap-x-4 gap-y-1 text-xs">
          {parts.map(({ kind, kcal }) => (
            <li key={kind} className="flex items-center gap-1.5">
              <Dot fill={MEAL_FILL[kind]} />
              {t(`meal.${kind}`)}
              <span className="text-foreground font-mono tabular-nums">
                {numberText(kcal, locale)}
              </span>
            </li>
          ))}
        </ul>
      )}
    </div>
  );
}
