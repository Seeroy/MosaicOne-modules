import { useT } from "@mosaic/sdk/frontend";
import { Button } from "@mosaic/ui/components/ui/button";
import { ArrowCounterClockwise, Plus } from "@phosphor-icons/react";
import type { MealView } from "../../shared/contract.ts";
import { shiftDay } from "../../shared/days.ts";
import { kcalText } from "../../shared/format.ts";
import type { MealKind } from "../../shared/kinds.ts";
import { useSend } from "../api/use-send.ts";
import { MEAL_ICONS } from "../common/meal-icons.ts";
import { SectionCard } from "../common/SectionCard.tsx";
import { MealRow } from "./MealRow.tsx";

export function MealSection({
  kind,
  date,
  meals,
  onAdd,
  onOpen,
}: {
  kind: MealKind;
  date: string;
  meals: readonly MealView[];
  onAdd: () => void;
  onOpen: (id: string) => void;
}) {
  const t = useT();
  const { send, busy } = useSend();
  const kcal = meals.reduce((total, meal) => total + meal.totals.kcal, 0);
  const name = t(`meal.${kind}`);
  return (
    <SectionCard
      icon={MEAL_ICONS[kind]}
      title={name}
      meta={meals.length > 0 ? kcalText(kcal, t) : undefined}
      actions={
        <>
          {meals.length === 0 && (
            <Button
              variant="ghost"
              size="sm"
              disabled={busy}
              aria-label={t("day.repeatLabel", { meal: name })}
              onClick={() =>
                void send({
                  method: "POST",
                  path: "/repeat",
                  body: { from: shiftDay(date, -1), kind, date },
                  done: "editor.saved",
                })
              }
            >
              <ArrowCounterClockwise weight="bold" aria-hidden="true" />
              {t("day.repeat")}
            </Button>
          )}
          <Button
            variant="ghost"
            size="icon-sm"
            aria-label={t("day.addTo", { meal: name })}
            onClick={onAdd}
          >
            <Plus weight="bold" aria-hidden="true" />
          </Button>
        </>
      }
    >
      {meals.length === 0 ? (
        <p className="text-meta text-xs">{t("day.emptyMeal")}</p>
      ) : (
        <ul className="divide-border -mx-2 divide-y">
          {meals.map((meal) => (
            <MealRow key={meal.id} meal={meal} onOpen={() => onOpen(meal.id)} />
          ))}
        </ul>
      )}
    </SectionCard>
  );
}
