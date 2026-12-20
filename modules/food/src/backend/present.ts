import type { DayView, MealView, ProductView, Totals } from "../shared/contract.ts";
import { dayName, gramsText, kcalText, macroText } from "../shared/format.ts";
import { wordsOf } from "./words.ts";

export const mealName = (meal: Pick<MealView, "kind" | "date">, locale: string): string =>
  `${wordsOf(locale)(`meal.${meal.kind}`)}, ${dayName(meal.date, locale)}`;

export const macroLine = (
  totals: Pick<Totals, "protein" | "fat" | "carbs">,
  locale: string,
): string => macroText(totals, wordsOf(locale));

export const itemsLine = (meal: Pick<MealView, "items">, locale: string): string =>
  meal.items
    .map((item) =>
      item.grams === null ? item.name : `${item.name} ${gramsText(item.grams, wordsOf(locale))}`,
    )
    .join(", ");

export const kcalLine = (kcal: number, locale: string): string => kcalText(kcal, wordsOf(locale));

/** what is eaten against the goal of the day */
export function eatenLine({ totals, target }: DayView, locale: string): string {
  const t = wordsOf(locale);
  if (target.kcal === null) return t("brief.eaten", { kcal: totals.kcal });
  const left = Math.round(target.kcal - totals.kcal);
  return t(left < 0 ? "brief.eatenOver" : "brief.eatenOf", {
    kcal: totals.kcal,
    goal: target.kcal,
    left: Math.abs(left),
  });
}

/** a meal as the agent reads it */
export const mealFacts = (meal: MealView) => ({
  mealId: meal.id,
  date: meal.date,
  time: meal.time,
  kind: meal.kind,
  ...(meal.note && { note: meal.note }),
  items: meal.items.map(({ id, productId: _link, ...item }) => ({ itemId: id, ...item })),
  totals: meal.totals,
});

export const productFacts = (product: ProductView) => ({
  productId: product.id,
  kind: product.kind,
  name: product.name,
  ...(product.brand && { brand: product.brand }),
  ...(product.barcode && { barcode: product.barcode }),
  per100: {
    kcal: product.kcal,
    protein: product.protein,
    fat: product.fat,
    carbs: product.carbs,
  },
  portionGrams: product.portionGrams,
  favorite: product.favorite,
});
