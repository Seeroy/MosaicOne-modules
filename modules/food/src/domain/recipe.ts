import type { Ingredient } from "../shared/input.ts";
import { MAX_KCAL_PER_100 } from "../shared/limits.ts";
import { type Figures, per100Of, portionOf, totalsOf } from "./nutrition.ts";

export interface Cooked extends Figures {
  /** weight of the ready dish */
  grams: number;
}

const capped = (value: number | null): number | null =>
  value === null ? null : Math.min(100, value);

/** what 100 g of a cooked dish hold; water boiled away or soaked up is what `cookedGrams` tells */
export function cookedOf(ingredients: readonly Ingredient[], cookedGrams: number | null): Cooked {
  const grams = cookedGrams ?? ingredients.reduce((total, item) => total + item.grams, 0);
  const parts = ingredients.map((item) => portionOf(item, item.grams));
  const totals = totalsOf(parts);
  const known = (macro: "protein" | "fat" | "carbs") =>
    parts.some((part) => part[macro] === null) ? null : totals[macro];
  const per100 = per100Of(
    { kcal: totals.kcal, protein: known("protein"), fat: known("fat"), carbs: known("carbs") },
    grams,
  );
  return {
    grams,
    kcal: Math.min(MAX_KCAL_PER_100, per100.kcal),
    protein: capped(per100.protein),
    fat: capped(per100.fat),
    carbs: capped(per100.carbs),
  };
}
