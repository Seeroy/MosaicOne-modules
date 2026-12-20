import type { LinkableKind, LinkableRecord } from "@mosaic/sdk";
import type { MealView, ProductView } from "../shared/contract.ts";
import { itemsLine, kcalLine, mealName } from "./present.ts";
import type { Services } from "./services.ts";

const recordOfMeal = (meal: MealView, locale: string): LinkableRecord => ({
  id: meal.id,
  title: mealName(meal, locale),
  subtitle: itemsLine(meal, locale),
});

const recordOfProduct = (product: ProductView, locale: string): LinkableRecord => ({
  id: product.id,
  title: product.name,
  subtitle: kcalLine(product.kcal, locale),
});

/** What the owner may link to records of any module, through the "Linked" block and the agent */
export function linkableFood(services: Services): LinkableKind[] {
  return [
    {
      entity: "meal",
      title: { ru: "Приём пищи", en: "Meal" },
      icon: "heart",
      resolve: async ({ userId, ids, locale }) =>
        (await services.meals.byIds(userId, ids)).map((meal) => recordOfMeal(meal, locale)),
      search: async ({ userId, query, limit, locale }) =>
        (await services.meals.find(userId, query, limit)).map((meal) => recordOfMeal(meal, locale)),
    },
    {
      entity: "product",
      title: { ru: "Продукт", en: "Product" },
      icon: "tag",
      resolve: async ({ userId, ids, locale }) =>
        (await services.products.byIds(userId, ids)).map((item) => recordOfProduct(item, locale)),
      search: async ({ userId, query, limit, locale }) =>
        (await services.products.list(userId, { words: query, limit })).map((item) =>
          recordOfProduct(item, locale),
        ),
    },
  ];
}
