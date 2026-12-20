import { useLocale, useT } from "@mosaic/sdk/frontend";
import { useState } from "react";
import { useMeal } from "../api/use-food.ts";
import { LoadFailure } from "../common/LoadFailure.tsx";
import { MissingRecord } from "../common/MissingRecord.tsx";
import { MealDialog } from "./MealDialog.tsx";
import { mealForm } from "./meal-form.ts";

/** The window over a meal that is already written down */
export function MealWindow({
  open,
  id,
  today,
  onClose,
}: {
  open: boolean;
  id: string;
  today: string;
  onClose: () => void;
}) {
  const t = useT();
  const locale = useLocale();
  const found = useMeal(id);
  // the first answer fills the form, later ones must not take away what is being typed
  const [meal, setMeal] = useState(found.data?.meal);
  if (meal === undefined && found.data) setMeal(found.data.meal);
  // a failed read in the background must not close a form that is being filled
  if (meal === undefined && found.isError) {
    return open && <LoadFailure error={found.error} onRetry={() => void found.refetch()} />;
  }
  if (meal === undefined) {
    return (
      <p role="status" className="sr-only">
        {t("loading")}
      </p>
    );
  }
  if (meal === null) return <MissingRecord open={open} onClose={onClose} />;
  return (
    <MealDialog
      open={open}
      id={meal.id}
      initial={mealForm(meal, locale)}
      today={today}
      onClose={onClose}
    />
  );
}
